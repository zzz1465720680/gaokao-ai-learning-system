#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
tools/check_doc_links.py - 自动化文档链接与索引完整性校验器

用于扫描 Markdown 文档中的相对路径链接、图片引用、HTML 超链接及锚点，
确保全仓现行文档无断链或死链接。

用法:
  python -X utf8 tools/check_doc_links.py [--strict] [--json <output_path>] [<target_paths>...]

退出码:
  0: 无死链 (在 --strict 模式下亦无未匹配锚点)
  1: 检测到死链或未匹配锚点
"""

import argparse
import datetime
import json
import os
import pathlib
import re
import sys
import unicodedata
import urllib.parse
from collections import defaultdict
from typing import Dict, List, Optional, Set, Tuple

ROOT = pathlib.Path(__file__).resolve().parent.parent

# 匹配 ATX 标题: # 标题内容
HEADING_RE = re.compile(r'^(#{1,6})\s+(.*?)(?:\s+#+)?$')

# 匹配 Markdown 图片与内联链接
IMG_RE = re.compile(r'!\[(?P<alt>[^\]]*)\]\((?P<target>[^)]+)\)')
LINK_RE = re.compile(r'(?<!!)\[(?P<text>[^\]]+)\]\((?P<target>[^)]+)\)')

# 匹配 HTML 超链接与图片标签
HTML_A_RE = re.compile(r'<a\s+[^>]*href=["\'](?P<target>[^"\']+)["\'][^>]*>', re.IGNORECASE)
HTML_IMG_RE = re.compile(r'<img\s+[^>]*src=["\'](?P<target>[^"\']+)["\'][^>]*>', re.IGNORECASE)

# 匹配 Markdown 引用链接定义: [ref]: target [optional title]
REF_DEF_RE = re.compile(r'^\s*\[(?P<ref>[^\]]+)\]:\s*(?P<target>\S+)', re.IGNORECASE)

# 忽略的历史/冻结目录模式 (黑名单: 承载历史测试基线与比对快照，不作为现行文档校验)
DEFAULT_IGNORE_PATTERNS = [
    'docs/reviews/',
    'docs/collaboration/',
    'docs/curriculum/',
    'docs/recovery/',
    'docs/content/',
    'docs/review/',
    'docs/subjects/',
    'docs/teamwork/',
    '.git/',
    '.agents/teamwork/',
    'node_modules/',
    '__pycache__/',
    '.tmp/',
    '.dsh-tmp/',
    'scratch/',
    '.zcode/',
]

# 外链与伪协议白名单
EXTERNAL_PROTOCOLS = (
    'http://',
    'https://',
    'mailto:',
    'ftp://',
    'javascript:',
    'data:',
    'file://',
    'tel:',
)


def slugify(text: str) -> str:
    """
    GitHub / CommonMark 兼容的 Unicode 标题 Slugify 算法。
    保留汉字等非标点 Unicode 字符，去除标点并将空白转换为 '-'。
    """
    text = text.strip().lower()
    # 移除 HTML 标签
    text = re.sub(r'<[^>]+>', '', text)
    # 将 Markdown 链接 [text](url) 替换为 text
    text = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', text)
    # 移除行内代码与加粗斜体符号
    text = re.sub(r'[`*_~]', '', text)

    chars = []
    for c in text:
        if c.isspace():
            chars.append('-')
        elif c.isalnum() or c in ('-', '_') or (ord(c) > 127 and not unicodedata.category(c).startswith('P')):
            chars.append(c)
    return ''.join(chars)


def extract_anchors(file_path: pathlib.Path) -> Set[str]:
    """
    从 Markdown 文件中提取所有有效锚点（ATX 标题 Slug、原标题名、HTML id/name，以及同名标题序号后缀）。
    """
    anchors: Set[str] = set()
    if not file_path.is_file() or file_path.suffix.lower() not in ('.md', '.markdown'):
        return anchors

    try:
        content = file_path.read_text(encoding='utf-8', errors='ignore')
    except Exception:
        return anchors

    slug_counts: Dict[str, int] = defaultdict(int)
    in_code_fence = False

    for line in content.splitlines():
        trimmed = line.strip()
        if trimmed.startswith('```') or trimmed.startswith('~~~'):
            in_code_fence = not in_code_fence
            continue
        if in_code_fence:
            continue

        # ATX 标题
        m = HEADING_RE.match(line)
        if m:
            raw_title = m.group(2).strip()
            anchors.add(raw_title)
            slug = slugify(raw_title)
            if slug:
                anchors.add(slug)
                if slug in slug_counts:
                    slug_counts[slug] += 1
                    anchors.add(f"{slug}-{slug_counts[slug]}")
                else:
                    slug_counts[slug] = 0

        # HTML id / name 属性
        for am in re.finditer(r'<(?:[a-zA-Z0-9]+)\s+[^>]*(?:id|name)=["\']([^"\']+)["\']', line, re.IGNORECASE):
            anchors.add(am.group(1))

    return anchors


def is_path_ignored(path: pathlib.Path) -> bool:
    """检查路径是否属于历史冻结黑名单。"""
    try:
        rel_posix = path.resolve().relative_to(ROOT).as_posix()
    except Exception:
        rel_posix = path.as_posix()

    for pattern in DEFAULT_IGNORE_PATTERNS:
        clean_pat = pattern.rstrip('/')
        if clean_pat in rel_posix.split('/'):
            return True
        if pattern in rel_posix or rel_posix.startswith(pattern):
            return True
    return False


def resolve_target(src_file: pathlib.Path, path_part: str) -> pathlib.Path:
    """根据相对路径或根相对路径定位目标文件。"""
    if path_part.startswith('/'):
        return ROOT / path_part.lstrip('/')

    cand1 = (src_file.parent / path_part).resolve()
    cand2 = (ROOT / path_part).resolve()

    if cand1.exists():
        return cand1
    if cand2.exists():
        return cand2
    return cand1


def check_target(
    src_file: pathlib.Path,
    line_idx: int,
    link_text: str,
    target: str,
    anchors_cache: Dict[pathlib.Path, Set[str]],
    strict: bool,
) -> Optional[Dict]:
    """校验单个链接或引用的有效性。"""
    clean_target = target.strip()
    if clean_target.startswith('<') and clean_target.endswith('>'):
        clean_target = clean_target[1:-1].strip()

    # 剥离 Markdown 标题参数: [text](path "title")
    parts = clean_target.split(None, 1)
    if len(parts) > 1 and parts[1].startswith(('"', "'", '(')):
        clean_target = parts[0]

    # 忽略外部网络链接与伪协议
    if clean_target.lower().startswith(EXTERNAL_PROTOCOLS):
        return None

    path_part, has_hash, anchor_part = clean_target.partition('#')
    path_part = path_part.strip()
    anchor_part = urllib.parse.unquote(anchor_part.strip())

    if '?' in path_part:
        path_part = path_part.split('?')[0]
    path_part = urllib.parse.unquote(path_part)

    # 同一文件内部锚点
    if not path_part:
        target_file = src_file
    else:
        target_file = resolve_target(src_file, path_part)

    rel_src = str(src_file.relative_to(ROOT)) if src_file.is_relative_to(ROOT) else str(src_file)

    # 检查目标文件是否存在
    if not target_file.exists():
        try:
            rel_target = str(target_file.relative_to(ROOT))
        except Exception:
            rel_target = str(target_file)
        return {
            'file': rel_src,
            'line': line_idx,
            'text': link_text,
            'target': clean_target,
            'type': 'dead_link',
            'reason': f"Target file not found: {path_part} (resolved: {rel_target})"
        }

    # 锚点检查
    if has_hash and anchor_part and target_file.suffix.lower() in ('.md', '.markdown'):
        if target_file not in anchors_cache:
            anchors_cache[target_file] = extract_anchors(target_file)
        anchors = anchors_cache[target_file]
        slug_anchor = slugify(anchor_part)

        match = (anchor_part in anchors or slug_anchor in anchors)
        if not match:
            # 宽容比对
            norm_anchors = {slugify(a) for a in anchors}
            if slug_anchor in norm_anchors:
                match = True

        if not match:
            try:
                rel_target = str(target_file.relative_to(ROOT))
            except Exception:
                rel_target = str(target_file)
            return {
                'file': rel_src,
                'line': line_idx,
                'text': link_text,
                'target': clean_target,
                'type': 'dead_anchor',
                'reason': f"Anchor '#{anchor_part}' (slug: '#{slug_anchor}') not found in {rel_target}"
            }

    return None


def scan_file(
    file_path: pathlib.Path,
    anchors_cache: Dict[pathlib.Path, Set[str]],
    strict: bool,
) -> Tuple[int, List[Dict]]:
    """扫描单个 Markdown 文件中的所有链接与引用。"""
    try:
        content = file_path.read_text(encoding='utf-8', errors='ignore')
    except Exception as e:
        rel_src = str(file_path.relative_to(ROOT)) if file_path.is_relative_to(ROOT) else str(file_path)
        return 0, [{
            'file': rel_src,
            'line': 0,
            'text': '[read_error]',
            'target': '',
            'type': 'read_error',
            'reason': f"Cannot read file: {e}"
        }]

    issues: List[Dict] = []
    total_links = 0
    lines = content.splitlines()
    in_code_fence = False

    for line_idx, line in enumerate(lines, start=1):
        trimmed = line.strip()
        if trimmed.startswith('```') or trimmed.startswith('~~~'):
            in_code_fence = not in_code_fence
            continue
        if in_code_fence:
            continue

        # 剥离行内代码块: ``...`` 或 `...`
        line_clean = re.sub(r'``.*?``|`[^`\n]+`', '`code`', line)

        # 1. 引用链接定义: [ref]: target
        ref_m = REF_DEF_RE.match(line_clean)
        if ref_m:
            total_links += 1
            issue = check_target(file_path, line_idx, ref_m.group('ref'), ref_m.group('target'), anchors_cache, strict)
            if issue:
                issues.append(issue)

        # 2. Markdown 图片: ![alt](target)
        for m in IMG_RE.finditer(line_clean):
            total_links += 1
            issue = check_target(file_path, line_idx, m.group('alt') or '[image]', m.group('target'), anchors_cache, strict)
            if issue:
                issues.append(issue)

        # 3. Markdown 内联链接: [text](target) - 先清除图片避免误匹配
        line_no_img = IMG_RE.sub('', line_clean)
        for m in LINK_RE.finditer(line_no_img):
            total_links += 1
            issue = check_target(file_path, line_idx, m.group('text'), m.group('target'), anchors_cache, strict)
            if issue:
                issues.append(issue)

        # 4. HTML 超链接: <a ... href="...">
        for m in HTML_A_RE.finditer(line_clean):
            total_links += 1
            issue = check_target(file_path, line_idx, '[HTML a]', m.group('target'), anchors_cache, strict)
            if issue:
                issues.append(issue)

        # 5. HTML 图片: <img ... src="...">
        for m in HTML_IMG_RE.finditer(line_clean):
            total_links += 1
            issue = check_target(file_path, line_idx, '[HTML img]', m.group('target'), anchors_cache, strict)
            if issue:
                issues.append(issue)

    return total_links, issues


def discover_files(targets: Optional[List[str]] = None) -> List[pathlib.Path]:
    """发现并筛选待扫描的目标 Markdown 文件列表。"""
    found_files: Set[pathlib.Path] = set()

    if targets:
        for t in targets:
            tp = pathlib.Path(t)
            if not tp.is_absolute():
                tp = (ROOT / tp).resolve()
            if tp.is_file():
                if tp.suffix.lower() in ('.md', '.markdown') and not is_path_ignored(tp):
                    found_files.add(tp)
            elif tp.is_dir():
                for p in tp.rglob('*.md'):
                    if p.is_file() and not is_path_ignored(p):
                        found_files.add(p)
    else:
        # 默认扫描范围: 根目录核心 Markdown, docs/*.md, docs/archive/**/*.md, docs/legacy/**/*.md, .agents/skills/**/*.md
        for p in ROOT.glob('*.md'):
            if p.is_file() and not is_path_ignored(p):
                found_files.add(p)

        docs_dir = ROOT / 'docs'
        if docs_dir.is_dir():
            for p in docs_dir.glob('*.md'):
                if p.is_file() and not is_path_ignored(p):
                    found_files.add(p)

            for sub in ('archive', 'legacy', 'generated', 'features'):
                subdir = docs_dir / sub
                if subdir.is_dir():
                    for p in subdir.rglob('*.md'):
                        if p.is_file() and not is_path_ignored(p):
                            found_files.add(p)

        skills_dir = ROOT / '.agents' / 'skills'
        if skills_dir.is_dir():
            for p in skills_dir.rglob('*.md'):
                if p.is_file() and not is_path_ignored(p):
                    found_files.add(p)

    return sorted(found_files)


def main() -> int:
    parser = argparse.ArgumentParser(description="Markdown 链接与索引完整性校验器")
    parser.add_argument(
        '--strict',
        action='store_true',
        help="严格模式: 不仅校验文件存在性，且将未匹配锚点视为错误 (exit 1)",
    )
    parser.add_argument(
        '--json',
        dest='json_output',
        type=str,
        default=None,
        help="输出结果至指定的 JSON 文件路径",
    )
    parser.add_argument(
        'targets',
        nargs='*',
        help="指定待扫描的文件或目录路径 (未指定时使用默认现行范围)",
    )

    args = parser.parse_args()

    files_to_check = discover_files(args.targets)
    if not files_to_check:
        print("[check_doc_links] 未发现符合扫描条件的 Markdown 文件。")
        return 0

    mode_str = "STRICT (校验链接与锚点)" if args.strict else "STANDARD (仅校验死链)"
    print(f"[check_doc_links] 启动文档完整性校验 - 模式: {mode_str}")
    print(f"[check_doc_links] 待扫描有效文档数: {len(files_to_check)}")

    anchors_cache: Dict[pathlib.Path, Set[str]] = {}
    all_issues: List[Dict] = []
    total_links_count = 0

    for file_path in files_to_check:
        link_cnt, issues = scan_file(file_path, anchors_cache, args.strict)
        total_links_count += link_cnt
        all_issues.extend(issues)

    dead_links = [iss for iss in all_issues if iss['type'] in ('dead_link', 'read_error')]
    dead_anchors = [iss for iss in all_issues if iss['type'] == 'dead_anchor']

    # 打印汇总
    print("-" * 70)
    print(f"[check_doc_links] 扫描完成: 共检查 {len(files_to_check)} 份文档, {total_links_count} 处链接与引用。")
    print(f"[check_doc_links] 死链数量 (Dead Links):   {len(dead_links)}")
    print(f"[check_doc_links] 坏锚点数 (Dead Anchors): {len(dead_anchors)}")

    if all_issues:
        print("\n详细问题列表:")
        for iss in all_issues:
            severity = "ERROR" if (iss['type'] in ('dead_link', 'read_error') or args.strict) else "WARN"
            print(f"  [{severity}] {iss['file']}:{iss['line']} [{iss['text']}]({iss['target']})")
            print(f"          -> {iss['reason']}")

    # JSON 报告生成
    if args.json_output:
        json_path = pathlib.Path(args.json_output)
        if not json_path.is_absolute():
            json_path = (ROOT / json_path).resolve()
        json_path.parent.mkdir(parents=True, exist_ok=True)
        report_data = {
            'timestamp': datetime.datetime.now().isoformat(),
            'strict': args.strict,
            'files_scanned': len(files_to_check),
            'total_links': total_links_count,
            'dead_links_count': len(dead_links),
            'dead_anchors_count': len(dead_anchors),
            'issues': all_issues,
        }
        json_path.write_text(json.dumps(report_data, ensure_ascii=False, indent=2), encoding='utf-8')
        print(f"\n[check_doc_links] 结构化报告已保存至: {json_path}")

    # 判断退出状态
    if len(dead_links) > 0:
        return 1
    if args.strict and len(dead_anchors) > 0:
        return 1

    print("\n[check_doc_links] 校验通过！零死链，文档引用网络健康。")
    return 0


if __name__ == '__main__':
    sys.exit(main())
