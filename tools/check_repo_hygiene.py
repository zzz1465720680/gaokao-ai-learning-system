#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/check_repo_hygiene.py — 仓库卫生与文档自治「完工门禁」（Definition of Done）。

任何改动了文档、课程、题库或在仓库里新建过文件的任务，交付前必须跑：

    python -X utf8 tools/check_repo_hygiene.py              # 只检查，违规即退出码 1
    python -X utf8 tools/check_repo_hygiene.py --sync-facts # 先把文档里的事实锚点同步为磁盘真值，再检查

检查项（对应 AGENTS.md「文档创建与变更契约」与 docs/README.md「文档自治与完工门禁」）：
  H1 根目录白名单：根目录只允许 ROOT_FILES / ROOT_DIRS 中登记的条目；临时文件唯一去向是 tmp/
  H2 docs/ 顶层登记：docs/ 顶层每个文件都必须登记在 docs/README.md「顶层文档登记表」，
     且生命周期只能是现行状态；「已完成」的阶段文档必须移入 docs/archive/
  H3 docs/ 子目录登记：docs/ 下每个子目录都必须登记在 docs/README.md「子目录登记表」
  H4 临时文件名：仓库受管目录里不得出现 *.bak / *.orig / tmp_* / *_old.* / *.log 等临时文件
  H5 事实锚点：文档中 <!--fact:KEY-->值<!--/fact--> 与 <!--facts:BLOCK-->…<!--/facts:BLOCK-->
     必须等于 tools/repo_facts.py 现算值（--sync-facts 自动改写）
  H6 禁止手写易变数字：受管文档中「两位以上数字 + 课/题/道/份/篇/文件/PASS…」必须放进事实锚点；
     确属历史快照的行，在行内加 <!-- fact-ok: 原因 --> 显式豁免
  H7 规则单一权威源：docs/23 §三 列出的禁用词必须全部包含在 tools/check_lessons.py 的拦截表里；
     受管文档不得手写「N 个禁用词」这类会漂移的计数
  H8 技能登记：.agents/skills/<名>/SKILL.md 的 frontmatter name 必须等于目录名，且在 AGENTS.md 中登记
  H9 文档链接：调用 tools/check_doc_links.py --strict，零死链、零坏锚点

纯标准库，零外部依赖；只读（--sync-facts 只改写锚点内部文字）。
"""

import argparse
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import repo_facts  # noqa: E402

# ---------------------------------------------------------------------------
# H1 根目录白名单（新增根目录条目 = 改这里 + 在 AGENTS.md 说明理由，刻意保留摩擦）
# ---------------------------------------------------------------------------
ROOT_FILES = {
    '.git', '.gitignore', '.zcodeignore',
    'AGENTS.md', 'README.md', 'TEST_INFRA.md',
    'index.html', 'build_app.py', 'desktop_launcher.py',
    '停止AI服务.bat', '发送桌面快捷方式.bat', '启动AI课程生成.bat',
    '启动桌面客户端(无控制台黑框).vbs', '启动桌面程序.bat', '打包独立程序.bat',
}
ROOT_DIRS = {
    '.agents', '.git', 'assets', 'content', 'css', 'docs', 'imports', 'js',
    'mobile',
    'packages', 'server', 'tools',
    'tmp',  # 临时文件唯一合法去向（已在 .gitignore）
}
# 外部工具自建且已被 .gitignore 忽略的缓存目录：允许存在，但不得放项目文件
TOOL_CACHE_DIRS = {'.dsh-tmp', '.zcode', 'build', 'dist', '__pycache__', '.venv', 'venv', 'node_modules'}

# ---------------------------------------------------------------------------
# H2/H3 docs 登记
# ---------------------------------------------------------------------------
DOCS_README = os.path.join(ROOT, 'docs', 'README.md')
ALLOWED_DOC_STATUS = {'现行规范', '现行计划', '现行手册', '审计台账', '生成物', '索引'}
ALLOWED_SUBDIR_TYPES = {'冻结', '归档', '生成物', '测试输出', '现行', '受保护'}

# ---------------------------------------------------------------------------
# H4 临时文件名
# ---------------------------------------------------------------------------
TEMP_NAME_RE = re.compile(
    r'(\.bak|\.orig|\.swp|\.tmp|~|\.log)$|^(tmp_|temp_|scratch_)|_old\.|副本|- Copy',
    re.IGNORECASE,
)
TEMP_SCAN_DIRS = ('docs', 'tools', 'content', 'js', 'css', 'server', 'assets')
FROZEN_PREFIXES = tuple('docs/%s/' % d for d in repo_facts.FROZEN_DIRS) + (
    'docs/archive/', 'content/raw_papers/inbox/', 'server/data/',
)

# ---------------------------------------------------------------------------
# H5/H6 受管文档（描述「当前状态」的活文档；历史文档 README.md 变更日志、docs/archive 不受管）
# ---------------------------------------------------------------------------
GOVERNED_DOCS = (
    'AGENTS.md',
    'docs/README.md',
    'docs/20-轻量学习与每日安排.md',
    'docs/22-课程教学语言与可读性改造计划.md',
    'docs/25-P2新系统骨架实施计划.md',
    'docs/28-题库真题重建与入库计划.md',
    'docs/29-题库扩展操作手册.md',
)
FACT_INLINE_RE = re.compile(r'<!--fact:([a-z0-9_.]+)-->(.*?)<!--/fact-->')
FACT_BLOCK_RE = re.compile(r'(<!--facts:([a-z0-9_]+)-->)(.*?)(<!--/facts:\2-->)', re.S)
FACT_OK_RE = re.compile(r'<!--\s*fact-ok')
UNANCHORED_NUM_RE = re.compile(
    r'(?<![\d.\-–~～≥>A-Za-z/#第])(?<!第 )(?!20\d\d\b)'
    r'(\d{2,}|\d{1,3}(?:,\d{3})+)\s*(?:个|节|道|份|篇|张|项)?\s*(?:已入库)?'
    r'(课|题|道|份|篇|知识点|文件|PASS|张|卷|模块)'
)
FORBIDDEN_COUNT_RE = re.compile(r'\d+\s*个禁用词')


def rel(path):
    return os.path.relpath(path, ROOT).replace('\\', '/')


def read(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


class Report:
    def __init__(self):
        self.sections = []  # (code, title, errors, notes)

    def add(self, code, title, errors, notes=None):
        self.sections.append((code, title, list(errors), list(notes or [])))

    @property
    def failed(self):
        return any(errs for _c, _t, errs, _n in self.sections)

    def print(self):
        print('=' * 72)
        print('仓库卫生与文档自治完工门禁 (tools/check_repo_hygiene.py)')
        print('=' * 72)
        for code, title, errs, notes in self.sections:
            mark = '❌' if errs else '✅'
            print('%s %s %s%s' % (mark, code, title, '（%d 处问题）' % len(errs) if errs else ''))
            for e in errs[:40]:
                print('     - %s' % e)
            if len(errs) > 40:
                print('     ... 另有 %d 处' % (len(errs) - 40))
            for n in notes:
                print('     · %s' % n)
        print('-' * 72)
        if self.failed:
            print('门禁未通过：按上面的提示修正；文档事实漂移可先运行 --sync-facts。')
        else:
            print('门禁通过：根目录、docs 登记、事实锚点、规则单源、技能登记与链接全部合规。')


# ---------------------------------------------------------------------------
# H1
# ---------------------------------------------------------------------------
def check_root():
    errs = []
    for name in sorted(os.listdir(ROOT)):
        full = os.path.join(ROOT, name)
        if os.path.isdir(full):
            if name in ROOT_DIRS or name in TOOL_CACHE_DIRS:
                continue
            errs.append('根目录出现未登记目录 %s/（临时产物请放 tmp/，正式目录需在 ROOT_DIRS 登记并写进 AGENTS.md）' % name)
        else:
            if name in ROOT_FILES:
                continue
            errs.append('根目录出现未登记文件 %s（临时文件放 tmp/；阶段文档完成后移入 docs/archive/）' % name)
    return errs


# ---------------------------------------------------------------------------
# H2/H3
# ---------------------------------------------------------------------------
def _section(text, keyword):
    """返回标题含 keyword 的小节正文（到下一个同级或更高级标题为止）。"""
    lines = text.splitlines()
    out, level = [], None
    for line in lines:
        m = re.match(r'^(#{1,6})\s+(.*)$', line)
        if m:
            if level is not None and len(m.group(1)) <= level:
                break
            if level is None and keyword in m.group(2):
                level = len(m.group(1))
                continue
        if level is not None:
            out.append(line)
    return '\n'.join(out) if level is not None else None


def _table_rows(section_text):
    rows = []
    for line in (section_text or '').splitlines():
        s = line.strip()
        if not s.startswith('|') or re.match(r'^\|\s*-', s):
            continue
        cells = [c.strip() for c in s.strip('|').split('|')]
        m = re.search(r'`([^`]+)`', cells[0]) if cells else None
        if m:
            rows.append((m.group(1), cells))
    return rows


def check_docs_registry():
    errs_top, errs_sub = [], []
    text = read(DOCS_README)
    top = _section(text, '顶层文档登记表')
    sub = _section(text, '子目录登记表')
    if top is None:
        errs_top.append('docs/README.md 缺少「顶层文档登记表」小节')
    if sub is None:
        errs_sub.append('docs/README.md 缺少「子目录登记表」小节')

    registered = {}
    for name, cells in _table_rows(top):
        status = cells[2] if len(cells) > 2 else ''
        rule = cells[3] if len(cells) > 3 else ''
        registered[name] = status
        if status not in ALLOWED_DOC_STATUS:
            errs_top.append('登记表中 %s 的生命周期「%s」不合法（允许：%s；已完成的阶段文档必须归档）'
                            % (name, status, '/'.join(sorted(ALLOWED_DOC_STATUS))))
        if not rule or rule in ('-', '—'):
            errs_top.append('登记表中 %s 缺少「维护方式 / 归档条件」' % name)
    docs_dir = os.path.join(ROOT, 'docs')
    actual_files = sorted(n for n in os.listdir(docs_dir) if os.path.isfile(os.path.join(docs_dir, n)))
    for name in actual_files:
        if not name.endswith('.md'):
            errs_top.append('docs/ 顶层出现非 Markdown 文件 %s（二进制/草稿素材移入 docs/archive/raw_imports/ 或 tmp/）' % name)
        elif name not in registered:
            errs_top.append('docs/%s 未在 docs/README.md「顶层文档登记表」登记（禁止随意新增顶层文档，优先并入现有权威文档）' % name)
    for name in registered:
        if name not in actual_files:
            errs_top.append('登记表登记了不存在的 docs/%s（已归档请从登记表删除并在归档索引补记）' % name)

    reg_sub = {}
    for name, cells in _table_rows(sub):
        key = name.strip('/').replace('docs/', '', 1)
        typ = cells[1] if len(cells) > 1 else ''
        reg_sub[key] = typ
        if typ not in ALLOWED_SUBDIR_TYPES:
            errs_sub.append('子目录登记表中 docs/%s/ 的类型「%s」不合法（允许：%s）'
                            % (key, typ, '/'.join(sorted(ALLOWED_SUBDIR_TYPES))))
    actual_dirs = sorted(n for n in os.listdir(docs_dir) if os.path.isdir(os.path.join(docs_dir, n)))
    for d in actual_dirs:
        if d not in reg_sub:
            errs_sub.append('docs/%s/ 未在 docs/README.md「子目录登记表」登记' % d)
    for d in reg_sub:
        if d not in actual_dirs:
            errs_sub.append('子目录登记表登记了不存在的 docs/%s/' % d)
    return errs_top, errs_sub


# ---------------------------------------------------------------------------
# H4
# ---------------------------------------------------------------------------
def check_temp_names():
    errs = []
    for base in TEMP_SCAN_DIRS:
        for dirpath, dirnames, filenames in os.walk(os.path.join(ROOT, base)):
            r = rel(dirpath) + '/'
            if r.startswith(FROZEN_PREFIXES) or '/__pycache__/' in '/' + r or '/_work/' in r:
                dirnames[:] = []
                continue
            for fn in filenames:
                if TEMP_NAME_RE.search(fn):
                    errs.append('%s%s 疑似临时文件（移入 tmp/ 或删除）' % (r, fn))
    return errs


# ---------------------------------------------------------------------------
# H5/H6
# ---------------------------------------------------------------------------
def _fmt(value):
    return str(value)


def sync_or_check_facts(facts, write):
    errs, changed = [], []
    targets = list(GOVERNED_DOCS)
    skills_dir = os.path.join(ROOT, '.agents', 'skills')
    for d in sorted(os.listdir(skills_dir)) if os.path.isdir(skills_dir) else []:
        p = os.path.join('.agents', 'skills', d, 'SKILL.md')
        if os.path.isfile(os.path.join(ROOT, p)):
            targets.append(p.replace('\\', '/'))
    for relpath in targets:
        path = os.path.join(ROOT, relpath)
        if not os.path.isfile(path):
            errs.append('受管文档不存在：%s（改名或归档后请同步 GOVERNED_DOCS）' % relpath)
            continue
        text = read(path)
        new_text = text

        def _inline(m):
            key, cur = m.group(1), m.group(2)
            if key not in facts:
                errs.append('%s: 未知事实键 %r（可用键见 python -X utf8 tools/repo_facts.py）' % (relpath, key))
                return m.group(0)
            want = _fmt(facts[key])
            if cur != want:
                if write:
                    return '<!--fact:%s-->%s<!--/fact-->' % (key, want)
                errs.append('%s: 事实漂移 %s 文档写 %r，磁盘为 %r（运行 --sync-facts）' % (relpath, key, cur, want))
            return m.group(0)

        new_text = FACT_INLINE_RE.sub(_inline, new_text)

        def _block(m):
            open_tag, name, cur, close_tag = m.group(1), m.group(2), m.group(3), m.group(4)
            fn = repo_facts.BLOCKS.get(name)
            if fn is None:
                errs.append('%s: 未知事实区块 %r' % (relpath, name))
                return m.group(0)
            want = '\n' + fn() + '\n'
            if cur != want:
                if write:
                    return open_tag + want + close_tag
                errs.append('%s: 事实区块 %s 与磁盘不一致（运行 --sync-facts）' % (relpath, name))
            return m.group(0)

        new_text = FACT_BLOCK_RE.sub(_block, new_text)
        if write and new_text != text:
            with open(path, 'w', encoding='utf-8', newline='') as f:
                f.write(new_text)
            changed.append(relpath)
    return errs, changed, targets


def _strip_for_lint(text):
    """去掉事实锚点、区块、行内代码与围栏代码，返回 [(行号, 行文本)]。"""
    text = FACT_BLOCK_RE.sub(lambda m: m.group(1) + '\n' * m.group(3).count('\n') + m.group(4), text)
    out, fence = [], False
    for i, line in enumerate(text.splitlines(), 1):
        if line.lstrip().startswith('```'):
            fence = not fence
            continue
        if fence or FACT_OK_RE.search(line):
            continue
        line = FACT_INLINE_RE.sub('', line)
        line = re.sub(r'`[^`]*`', '', line)
        line = re.sub(r'<!--.*?-->', '', line)
        out.append((i, line))
    return out


def lint_unanchored_numbers(targets):
    errs = []
    for relpath in targets:
        path = os.path.join(ROOT, relpath)
        if not os.path.isfile(path):
            continue
        for lineno, line in _strip_for_lint(read(path)):
            for m in UNANCHORED_NUM_RE.finditer(line):
                errs.append('%s:%d 手写易变数字「%s」——改用 <!--fact:键-->值<!--/fact--> 锚点；'
                            '确属历史快照则在行内加 <!-- fact-ok: 原因 -->' % (relpath, lineno, m.group(0)))
            if FORBIDDEN_COUNT_RE.search(line):
                errs.append('%s:%d 不要手写禁用词个数（清单以 tools/check_lessons.py 为准）' % (relpath, lineno))
    return errs


# ---------------------------------------------------------------------------
# H7
# ---------------------------------------------------------------------------
def check_rule_single_source():
    errs = []
    import check_lessons  # noqa: E402
    code_words = set(check_lessons.FORBIDDEN_SYSTEM_WORDS) | set(check_lessons.FORBIDDEN_MARKETING_WORDS) \
        | set(check_lessons.FORBIDDEN_EMPTY_ADVERBS)
    doc23 = os.path.join(ROOT, 'docs', '23-课程语言与推导规范手册.md')
    sec = _section(read(doc23), '禁用词')
    if sec is None:
        return ['docs/23 缺少「禁用词」小节，无法比对规则单源']
    for line in sec.splitlines():
        s = line.strip()
        if not s.startswith('|') or re.match(r'^\|\s*-', s) or '词语举例' in s:
            continue
        cells = [c.strip() for c in s.strip('|').split('|')]
        if len(cells) < 2:
            continue
        for w in re.split(r'[、，,]', cells[1]):
            w = w.strip()
            if not w or '（' in w or '/' in w or ' ' in w:
                continue
            # 代码按子串拦截：文档词只要包含任一拦截词（如「协作者代号」含「协作者」）即视为已覆盖
            if not any(cw in w for cw in code_words):
                errs.append('docs/23 §三 列出禁用词「%s」，但 tools/check_lessons.py 拦截表里没有（规则以代码为准，二者必须同步）' % w)
    return errs


# ---------------------------------------------------------------------------
# H8
# ---------------------------------------------------------------------------
def check_skills():
    errs = []
    agents = read(os.path.join(ROOT, 'AGENTS.md'))
    skills_dir = os.path.join(ROOT, '.agents', 'skills')
    if not os.path.isdir(skills_dir):
        return errs
    for d in sorted(os.listdir(skills_dir)):
        full = os.path.join(skills_dir, d)
        if not os.path.isdir(full):
            errs.append('.agents/skills/ 下出现非目录条目 %s' % d)
            continue
        sk = os.path.join(full, 'SKILL.md')
        if not os.path.isfile(sk):
            errs.append('.agents/skills/%s/ 缺少 SKILL.md' % d)
            continue
        text = read(sk)
        m = re.match(r'^---\s*\n(.*?)\n---', text, re.S)
        if not m:
            errs.append('.agents/skills/%s/SKILL.md 缺少 YAML frontmatter' % d)
            continue
        fm = m.group(1)
        name = re.search(r'^name:\s*(.+)$', fm, re.M)
        desc = re.search(r'^description:\s*(.+)$', fm, re.M)
        if not name or name.group(1).strip() != d:
            errs.append('.agents/skills/%s/SKILL.md 的 name 必须等于目录名 %s' % (d, d))
        if not desc or len(desc.group(1).strip()) < 10:
            errs.append('.agents/skills/%s/SKILL.md 缺少有效 description' % d)
        if d not in agents:
            errs.append('技能 %s 未在 AGENTS.md 登记（新增技能必须写进 AGENTS.md 目录地图）' % d)
    return errs


# ---------------------------------------------------------------------------
# H9
# ---------------------------------------------------------------------------
def check_links():
    cmd = [sys.executable, '-X', 'utf8', os.path.join(ROOT, 'tools', 'check_doc_links.py'), '--strict']
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace')
    if r.returncode == 0:
        summary = [ln.strip() for ln in r.stdout.splitlines() if '扫描完成' in ln]
        return [], summary
    lines = [ln.rstrip() for ln in r.stdout.splitlines() if '[ERROR]' in ln or '->' in ln]
    return lines or ['check_doc_links.py --strict 返回 %d' % r.returncode], []


def main(argv=None):
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(description='仓库卫生与文档自治完工门禁')
    ap.add_argument('--sync-facts', action='store_true', help='把受管文档中的事实锚点改写为磁盘真值后再检查')
    ap.add_argument('--skip-links', action='store_true', help='跳过 check_doc_links（仅调试用，交付前不得跳过）')
    ap.add_argument('--json', dest='json_out', help='把检查结果写入 JSON 文件（建议放 tmp/）')
    args = ap.parse_args(argv)

    rep = Report()
    rep.add('H1', '根目录白名单', check_root())
    top, sub = check_docs_registry()
    rep.add('H2', 'docs/ 顶层文档登记与生命周期', top)
    rep.add('H3', 'docs/ 子目录登记', sub)
    rep.add('H4', '临时文件名', check_temp_names())

    facts = repo_facts.compute_facts(with_audit=True)
    ferrs, changed, targets = sync_or_check_facts(facts, write=args.sync_facts)
    notes = ['已同步：%s' % ', '.join(changed)] if changed else []
    notes.append('事实键 %d 个，受管文档 %d 份' % (len(facts), len(targets)))
    rep.add('H5', '事实锚点与磁盘一致', ferrs, notes)
    rep.add('H6', '受管文档禁止手写易变数字', lint_unanchored_numbers(targets))
    rep.add('H7', '规则单一权威源（docs/23 禁用词 ⊆ check_lessons.py）', check_rule_single_source())
    rep.add('H8', '技能目录登记', check_skills())
    if args.skip_links:
        rep.add('H9', '文档链接（已跳过，交付前必须补跑）', [])
    else:
        lerrs, lnotes = check_links()
        rep.add('H9', '文档链接与锚点（check_doc_links --strict）', lerrs, lnotes)

    rep.print()
    if args.json_out:
        payload = [{'code': c, 'title': t, 'errors': e, 'notes': n} for c, t, e, n in rep.sections]
        with open(args.json_out, 'w', encoding='utf-8') as f:
            json.dump({'passed': not rep.failed, 'sections': payload}, f, ensure_ascii=False, indent=2)
    return 1 if rep.failed else 0


if __name__ == '__main__':
    sys.exit(main())
