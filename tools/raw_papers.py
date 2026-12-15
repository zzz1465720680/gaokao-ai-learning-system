#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
tools/raw_papers.py

原始试卷库（content/raw_papers/）的入库、校验与索引工具。

设计原则：
1. 原始试卷与题库分离：content/raw_papers/ 只存原文与来源清单，不直接进题库；
2. 每份试卷一个目录，目录内 manifest.json 记录来源 URL、抓取时间、文件哈希与抽取状态；
3. 题库条目若标 origin=sourced，必须能通过 raw_paper_id + 题号回溯到这里的原文；
4. 本工具不联网，只做本地校验与文本抽取，保证可复现。

用法：
    python -X utf8 tools/raw_papers.py --check
    python -X utf8 tools/raw_papers.py --index
    python -X utf8 tools/raw_papers.py --extract --write
"""

import argparse
import datetime
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import zipfile
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(ROOT, "content", "raw_papers")
INDEX_FILE = os.path.join(RAW_DIR, "index.json")
TMP_PREVIEW_DIR = os.path.join(ROOT, "tmp", "raw_preview")

SCHEMA_VERSION = "raw-paper-v1"
VALID_SUBJECTS = {"physics", "chemistry", "biology", "math", "english"}
VALID_EXAM_TYPES = {"gaokao", "mock", "quality_check", "school", "other"}
VALID_STATUS = {"verified_text", "verified_image", "partial", "unverified"}
PAPER_ID_RE = re.compile(
    r"(\d{4})-([a-z0-9_]+)-(gaokao|mock|quality_check|school|other)-(physics|chemistry|biology|math|english)"
)
CONTENT_TYPES = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".txt": "text/plain",
    ".html": "text/html",
    ".htm": "text/html",
    ".json": "application/json",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}
SKIP_SYNC_FILES = {"manifest.json", "scaffold.json", "pending.json"}

REQUIRED_FIELDS = [
    "schema_version",
    "paper_id",
    "subject",
    "title",
    "year",
    "region",
    "exam_type",
    "source_pages",
    "files",
    "status",
]

BLOCK_TAGS = {
    "p", "div", "br", "li", "tr", "h1", "h2", "h3", "h4", "h5", "h6",
    "section", "article", "blockquote", "table", "ul", "ol", "dt", "dd",
}


class _HTMLTextExtractor(HTMLParser):
    """把 HTML 主体转成按块分行的纯文本，避免把每个 span 拆成一行。"""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self._skip = 0
        self._chunks = []
        self._buf = []

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "noscript"):
            self._skip += 1
            return
        if tag in BLOCK_TAGS:
            self._flush()

    def handle_endtag(self, tag):
        if tag in ("script", "style", "noscript") and self._skip:
            self._skip -= 1
            return
        if tag in BLOCK_TAGS:
            self._flush()

    def handle_data(self, data):
        if self._skip:
            return
        text = data.replace("\r", "").replace("\n", " ").strip()
        if text:
            self._buf.append(text)

    def _flush(self):
        if self._buf:
            line = re.sub(r"[ \t\u3000]+", " ", "".join(self._buf)).strip()
            if line:
                self._chunks.append(line)
            self._buf = []

    def get_text(self):
        self._flush()
        return "\n".join(self._chunks)


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def html_to_text(path):
    with open(path, "rb") as f:
        raw = f.read()
    head = raw[:4000].lower()
    enc = "utf-8"
    m = re.search(rb"charset=[\"']?(gb2312|gbk|gb18030)", head)
    if m:
        enc = "gb18030"
    parser = _HTMLTextExtractor()
    parser.feed(raw.decode(enc, errors="ignore"))
    text = parser.get_text()
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip() + "\n"


def pdf_to_text(path):
    try:
        out = subprocess.run(
            ["pdftotext", "-enc", "UTF-8", path, "-"],
            capture_output=True,
            check=False,
        )
        if out.returncode == 0 and out.stdout.strip():
            return out.stdout.decode("utf-8", errors="ignore").strip() + "\n"
    except FileNotFoundError:
        pass
    try:
        import pymupdf  # type: ignore
    except ImportError:
        try:
            import fitz as pymupdf  # type: ignore
        except ImportError:
            raise RuntimeError("缺少 PDF 抽取工具：请安装 pdftotext 或 pymupdf")
    doc = pymupdf.open(path)
    return "\n".join(page.get_text() for page in doc).strip() + "\n"


def load_manifest(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def iter_manifests():
    if not os.path.isdir(RAW_DIR):
        return
    for subject in sorted(os.listdir(RAW_DIR)):
        subject_dir = os.path.join(RAW_DIR, subject)
        if not os.path.isdir(subject_dir) or subject.startswith("."):
            continue
        for paper in sorted(os.listdir(subject_dir)):
            paper_dir = os.path.join(subject_dir, paper)
            manifest = os.path.join(paper_dir, "manifest.json")
            if os.path.isfile(manifest):
                yield subject, paper, paper_dir, load_manifest(manifest)


def check_manifest(subject, paper, paper_dir, manifest):
    errors = []
    for field in REQUIRED_FIELDS:
        if field not in manifest:
            errors.append("缺少字段 %s" % field)
    if manifest.get("schema_version") != SCHEMA_VERSION:
        errors.append("schema_version 必须为 %s" % SCHEMA_VERSION)
    if manifest.get("paper_id") != paper:
        errors.append("paper_id 与目录名不一致：%r != %r" % (manifest.get("paper_id"), paper))
    if manifest.get("subject") != subject:
        errors.append("subject 与学科目录不一致：%r != %r" % (manifest.get("subject"), subject))
    if manifest.get("subject") not in VALID_SUBJECTS:
        errors.append("subject 非法：%r" % manifest.get("subject"))
    if manifest.get("exam_type") not in VALID_EXAM_TYPES:
        errors.append("exam_type 非法：%r" % manifest.get("exam_type"))
    if manifest.get("status") not in VALID_STATUS:
        errors.append("status 非法：%r" % manifest.get("status"))
    year = manifest.get("year")
    if not isinstance(year, int) or not (2000 <= year <= 2100):
        errors.append("year 非法：%r" % year)
    pid_match = re.fullmatch(
        r"(\d{4})-([a-z0-9_]+)-(gaokao|mock|quality_check|school|other)-(physics|chemistry|biology|math|english)",
        str(manifest.get("paper_id") or ""),
    )
    if not pid_match:
        errors.append("paper_id 命名不符合 <年份>-<地区>-<考试类型>-<学科> 规范：%r" % manifest.get("paper_id"))
    else:
        if isinstance(year, int) and int(pid_match.group(1)) != year:
            errors.append("paper_id 年份 %s 与 year %s 不一致" % (pid_match.group(1), year))
        if pid_match.group(3) != manifest.get("exam_type"):
            errors.append("paper_id 考试类型 %s 与 exam_type %r 不一致" % (pid_match.group(3), manifest.get("exam_type")))
        if pid_match.group(4) != subject:
            errors.append("paper_id 学科 %s 与 subject %r 不一致" % (pid_match.group(4), subject))
    pages = manifest.get("source_pages")
    if not isinstance(pages, list) or not pages:
        errors.append("source_pages 必须为非空数组")
    else:
        for idx, page in enumerate(pages):
            if not isinstance(page, dict) or not page.get("url"):
                errors.append("source_pages[%d] 缺少 url" % idx)
    files = manifest.get("files")
    if not isinstance(files, list) or not files:
        errors.append("files 必须为非空数组")
        return errors
    for item in files:
        rel = item.get("path") if isinstance(item, dict) else None
        if not rel:
            errors.append("files 条目缺少 path")
            continue
        full = os.path.join(paper_dir, rel)
        if not os.path.isfile(full):
            errors.append("文件不存在：%s" % rel)
            continue
        if os.path.getsize(full) == 0:
            errors.append("文件为空（0 字节）：%s" % rel)
        expect = item.get("sha256")
        if not expect or not isinstance(expect, str):
            errors.append("files 条目缺少 sha256：%s" % rel)
        else:
            actual = sha256_file(full)
            if actual != expect:
                errors.append("哈希不一致：%s（manifest=%s… actual=%s…）" % (rel, expect[:12], actual[:12]))
        size = item.get("bytes")
        if isinstance(size, int) and os.path.getsize(full) != size:
            errors.append("文件大小不一致：%s" % rel)
    return errors


def _build_index_payload():
    papers = []
    for subject, paper, paper_dir, manifest in iter_manifests():
        papers.append({
            "paper_id": manifest.get("paper_id"),
            "subject": manifest.get("subject"),
            "title": manifest.get("title"),
            "year": manifest.get("year"),
            "region": manifest.get("region"),
            "exam_type": manifest.get("exam_type"),
            "status": manifest.get("status"),
            "dir": os.path.relpath(paper_dir, ROOT).replace("\\", "/"),
            "has_answers": bool(manifest.get("extraction", {}).get("has_answers")),
            "question_count": manifest.get("extraction", {}).get("question_count"),
            "source_urls": [p.get("url") for p in manifest.get("source_pages", []) if isinstance(p, dict)],
        })
    papers.sort(key=lambda p: (p["subject"], -(p["year"] or 0), p["paper_id"] or ""))
    return {
        "schema_version": SCHEMA_VERSION,
        "generated_by": "tools/raw_papers.py --index",
        "total": len(papers),
        "papers": papers,
    }


def cmd_check(args):
    total = 0
    failures = 0
    seen = {}
    seen_key = {}
    seen_sha = {}
    # 扫描未建 manifest.json 的残留目录（如尚未核验完答案的预览目录）
    if os.path.isdir(RAW_DIR):
        for subject in sorted(os.listdir(RAW_DIR)):
            subject_dir = os.path.join(RAW_DIR, subject)
            if not os.path.isdir(subject_dir) or subject.startswith(".") or subject == "inbox":
                continue
            for paper in sorted(os.listdir(subject_dir)):
                paper_dir = os.path.join(subject_dir, paper)
                if os.path.isdir(paper_dir) and not os.path.isfile(os.path.join(paper_dir, "manifest.json")):
                    print("⚠️  未建 manifest.json（未入库草稿目录）：%s/%s" % (subject, paper))
    for subject, paper, paper_dir, manifest in iter_manifests():
        total += 1
        pid = manifest.get("paper_id")
        if pid in seen:
            print("❌ paper_id 重复：%s（%s 与 %s）" % (pid, seen[pid], paper_dir))
            failures += 1
        else:
            seen[pid] = paper_dir

        # 同一「年份 + 地区 + 考试类型 + 学科」只允许一份卷，防止同一份卷换个 ID 重复入库
        dup_key = (
            manifest.get("year"),
            manifest.get("region"),
            manifest.get("exam_type"),
            subject,
        )
        if dup_key in seen_key and seen_key[dup_key] != pid:
            print("❌ 疑似重复试卷：%s 与 %s 的（年份/地区/考试类型/学科）相同：%r"
                  % (seen_key[dup_key], pid, dup_key))
            failures += 1
        else:
            seen_key[dup_key] = pid

        # 原文主文件 sha256 相同，视为同一份卷的重复归档
        for item in manifest.get("files", []):
            if not isinstance(item, dict) or item.get("role") != "paper":
                continue
            sha = item.get("sha256")
            if not sha:
                continue
            if sha in seen_sha and seen_sha[sha] != pid:
                print("❌ 疑似重复原文：%s 与 %s 的 paper 文件 sha256 相同：%s…"
                      % (seen_sha[sha], pid, sha[:12]))
                failures += 1
            else:
                seen_sha[sha] = pid

        errors = check_manifest(subject, paper, paper_dir, manifest)
        if errors:
            failures += 1
            print("❌ %s/%s" % (subject, paper))
            for err in errors:
                print("   - %s" % err)
        else:
            print("✅ %s/%s  %s" % (subject, paper, manifest.get("title", "")))
    if getattr(args, "check_index", False):
        expected = _build_index_payload()
        if not os.path.isfile(INDEX_FILE):
            print("❌ 缺少 %s（请运行 tools/raw_papers.py --index）" % os.path.relpath(INDEX_FILE, ROOT))
            failures += 1
        else:
            actual = load_manifest(INDEX_FILE)
            if actual != expected:
                print("❌ %s 与当前 manifest 不同步（请运行 tools/raw_papers.py --index）" % os.path.relpath(INDEX_FILE, ROOT))
                failures += 1
            else:
                print("✅ index.json 已与全部 %d 份 manifest 严格同步" % expected["total"])
    print("-" * 60)
    print("共检查 %d 份原始试卷，%d 份存在问题。" % (total, failures))
    return 1 if failures else 0


def cmd_index(args):
    payload = _build_index_payload()
    with open(INDEX_FILE, "w", encoding="utf-8", newline="\n") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("已写入 %s（%d 份）" % (os.path.relpath(INDEX_FILE, ROOT), len(payload["papers"])))
    return 0


def cmd_extract(args):
    changed = 0
    for subject, paper, paper_dir, manifest in iter_manifests():
        if args.paper and paper != args.paper:
            continue
        target = os.path.join(paper_dir, "extracted.txt")
        source = None
        for item in manifest.get("files", []):
            rel = item.get("path", "")
            if rel.lower().endswith(".pdf"):
                source = os.path.join(paper_dir, rel)
                break
        if source is None:
            for item in manifest.get("files", []):
                rel = item.get("path", "")
                if rel.lower().endswith((".html", ".htm")):
                    source = os.path.join(paper_dir, rel)
                    break
        if source is None:
            continue
        if os.path.exists(target) and not args.force:
            print("跳过（已存在）：%s" % os.path.relpath(target, ROOT))
            continue
        text = pdf_to_text(source) if source.lower().endswith(".pdf") else html_to_text(source)
        with open(target, "w", encoding="utf-8", newline="\n") as f:
            f.write(text)
        changed += 1
        print("已抽取：%s -> %s（%d 字符）" % (
            os.path.relpath(source, ROOT), os.path.relpath(target, ROOT), len(text)))
        if args.write:
            rel = "extracted.txt"
            entry = {
                "path": rel,
                "role": "extracted_text",
                "content_type": "text/plain",
                "sha256": sha256_file(target),
                "bytes": os.path.getsize(target),
            }
            files = [x for x in manifest.get("files", []) if x.get("path") != rel]
            files.append(entry)
            manifest["files"] = files
            manifest.setdefault("extraction", {})["method"] = (
                "pdftotext/pymupdf" if source.lower().endswith(".pdf") else "html.parser"
            )
            with open(os.path.join(paper_dir, "manifest.json"), "w", encoding="utf-8", newline="\n") as f:
                json.dump(manifest, f, ensure_ascii=False, indent=2)
                f.write("\n")
    print("共抽取 %d 份。" % changed)
    return 0


REGION_CN = {
    "fujian": "福建", "national": "全国", "fuzhou": "福州", "xiamen": "厦门",
    "quanzhou": "泉州", "sanming": "三明", "putian": "莆田", "zhangzhou": "漳州",
    "nanping": "南平", "longyan": "龙岩", "ningde": "宁德",
    "fuzhou_sdfz": "福建师大附中", "national_mingxiao": "名校联盟",
    "jiangxi_jian": "吉安", "jiangxi": "江西",
    "wenzhou": "温州", "zhejiang": "浙江", "hubei": "湖北", "hunan": "湖南",
    "guangdong": "广东", "shandong": "山东", "jiangsu": "江苏", "beijing": "北京",
    "shanghai": "上海", "hebei": "河北", "henan": "河南", "chongqing": "重庆", "liaoning": "辽宁",
}


def docx_to_text(path):
    """stdlib 解 DOCX：word/document.xml 去标签，段落换行（不引入 python-docx 依赖）。"""
    with zipfile.ZipFile(path) as z:
        xml = z.read("word/document.xml").decode("utf-8")
    xml = re.sub(r"</w:p>", "\n", xml)
    xml = re.sub(r"<w:tab[^>]*/>", "\t", xml)
    text = re.sub(r"<[^>]+>", "", xml)
    import html as _html
    return _html.unescape(text).strip() + "\n"


def infer_file_role(filename):
    """根据文件名与扩展名推断 role 与 content_type。"""
    low = filename.lower()
    ext = os.path.splitext(low)[1]
    ctype = CONTENT_TYPES.get(ext, "application/octet-stream")
    if low == "extracted.txt":
        return "extracted_text", "text/plain"
    if low == "transcript.txt":
        return "transcript", "text/plain"
    if low == "answers.txt":
        return "answers", "text/plain"
    if low.startswith("gaokao-detail-") and ext == ".json":
        return "source", "application/json"
    is_ans = any(k in low for k in ("answer", "ans", "答案", "评分"))
    if is_ans:
        if ext == ".pdf":
            return "answer_pdf", ctype
        if ext in (".png", ".jpg", ".jpeg", ".webp"):
            return "answer_image", ctype
        if ext == ".txt":
            return "answers", ctype
        return "answer_key", ctype
    if ext in (".pdf", ".docx", ".html", ".htm"):
        return "paper", ctype
    if ext in (".png", ".jpg", ".jpeg", ".webp"):
        return "page_image", ctype
    if ext == ".txt":
        return "source", ctype
    return "source", ctype


def parse_page_spec(spec, max_pages):
    """解析 '1-8,10' 为去重有序的 1-based 页码列表。"""
    if not spec:
        return []
    pages = []
    for part in str(spec).split(","):
        part = part.strip()
        if not part:
            continue
        if "-" in part:
            a, b = part.split("-", 1)
            lo, hi = int(a), int(b)
            if lo > hi:
                lo, hi = hi, lo
            for p in range(lo, hi + 1):
                if 1 <= p <= max_pages:
                    pages.append(p)
        else:
            p = int(part)
            if 1 <= p <= max_pages:
                pages.append(p)
    return sorted(set(pages))


def sync_manifest_files(paper_dir, manifest):
    """扫描目录中已有文件，补全/刷新 manifest['files']（保留已有 role 与 source_url）。"""
    existing = {}
    for item in manifest.get("files", []):
        if isinstance(item, dict) and item.get("path"):
            existing[item["path"]] = dict(item)
    synced = []
    seen = set()
    for fn in sorted(os.listdir(paper_dir)):
        if fn in SKIP_SYNC_FILES or fn.startswith("."):
            continue
        full = os.path.join(paper_dir, fn)
        if not os.path.isfile(full):
            continue
        role, ctype = infer_file_role(fn)
        entry = existing.get(fn, {})
        entry["path"] = fn
        entry.setdefault("role", role)
        entry.setdefault("content_type", ctype)
        entry["sha256"] = sha256_file(full)
        entry["bytes"] = os.path.getsize(full)
        synced.append(entry)
        seen.add(fn)
    # 保留仍存在但位于子目录中的条目（如 figs/fig-01.webp）
    for item in manifest.get("files", []):
        if isinstance(item, dict):
            rel = item.get("path")
            if rel and rel not in seen and os.path.isfile(os.path.join(paper_dir, rel)):
                full = os.path.join(paper_dir, rel)
                entry = dict(item)
                entry["sha256"] = sha256_file(full)
                entry["bytes"] = os.path.getsize(full)
                synced.append(entry)
                seen.add(rel)
    manifest["files"] = synced
    return manifest


def count_embedded_figs(doc):
    """统计 PDF 中非整页内嵌插图数量（按 xref 去重）。"""
    seen_xref = set()
    count = 0
    for pg in doc:
        pw = max(1.0, float(pg.rect.width))
        ph = max(1.0, float(pg.rect.height))
        for info in pg.get_image_info(xrefs=True):
            xref = info.get("xref")
            bx0, by0, bx1, by1 = info.get("bbox", (0, 0, 0, 0))
            ratio = ((bx1 - bx0) * (by1 - by0)) / (pw * ph)
            w_px = info.get("width", 0)
            h_px = info.get("height", 0)
            if 0.002 < ratio < 0.65 and w_px >= 40 and h_px >= 40:
                key = xref or (pg.number, round(bx0), round(by0))
                if key not in seen_xref:
                    seen_xref.add(key)
                    count += 1
    return count


def _sort_ocr_boxes(res, img_width, img_height):
    """按单/双栏版面顺序排列 OCR 框（A3 横版双栏先左栏后右栏，避免两栏交错）。"""
    items = []
    two_col = img_width > img_height * 1.15
    mid = img_width * 0.5
    for item in (res or []):
        if not item or len(item) < 2 or not item[1]:
            continue
        box, text = item[0], str(item[1]).strip()
        if not text:
            continue
        xs = [float(p[0]) for p in box]
        ys = [float(p[1]) for p in box]
        cx = sum(xs) / float(len(xs))
        cy = sum(ys) / float(len(ys))
        x_min, x_max = min(xs), max(xs)
        if two_col:
            if x_min < mid * 0.85 and x_max > mid * 1.15:
                col = -1
            else:
                col = 0 if cx < mid else 1
        else:
            col = 0
        items.append((col, int(cy // 18), x_min, text))
    items.sort(key=lambda t: (t[0], t[1], t[2]))
    return [t[3] for t in items]


def prepare_paper(paper_dir, manifest, pages=None, answer_pages=None, dpi=200,
                  archive_pages=False, ocr=False, force=False, update_index=True):
    """一站式预处理：同步 files[] 哈希、检测文字层/渲染扫描页、可选 OCR 草稿。"""
    import pymupdf

    paper_id = manifest["paper_id"]
    sync_manifest_files(paper_dir, manifest)

    files = manifest.get("files", [])
    paper_pdf = None
    answer_pdf = None
    for item in files:
        p = item.get("path", "")
        if not p.lower().endswith(".pdf"):
            continue
        if item.get("role") == "answer_pdf":
            answer_pdf = os.path.join(paper_dir, p)
        elif paper_pdf is None:
            paper_pdf = os.path.join(paper_dir, p)

    preview_dir = os.path.join(TMP_PREVIEW_DIR, paper_id)
    rendered_exam = []
    rendered_ans = []

    if paper_pdf and os.path.isfile(paper_pdf):
        with pymupdf.open(paper_pdf) as doc:
            total_chars = sum(len(pg.get_text().strip()) for pg in doc)
            emb_count = count_embedded_figs(doc)

            if total_chars >= 300:
                ext_path = os.path.join(paper_dir, "extracted.txt")
                if not os.path.isfile(ext_path) or force:
                    text = "\n".join(pg.get_text() for pg in doc).strip() + "\n"
                    with open(ext_path, "w", encoding="utf-8", newline="\n") as f:
                        f.write(text)
                    print("  📄 文字层 PDF（%d 字符）→ extracted.txt" % len(text))
                manifest.setdefault("extraction", {}).setdefault("method", "pymupdf/text")
            else:
                print("  🖼️  纯扫描 PDF（文字层 %d 字符），准备按 %d DPI 渲染页图…" % (total_chars, dpi))

            need_exam_render = (total_chars < 300) or bool(pages)
            if need_exam_render:
                exam_nums = parse_page_spec(pages, len(doc)) if pages else list(range(1, len(doc) + 1))
                out_dir = paper_dir if archive_pages else preview_dir
                os.makedirs(out_dir, exist_ok=True)
                for idx, pno in enumerate(exam_nums, 1):
                    fname = "page-%02d.png" % idx
                    out_path = os.path.join(out_dir, fname)
                    if not os.path.isfile(out_path) or force:
                        doc[pno - 1].get_pixmap(dpi=dpi).save(out_path)
                    rendered_exam.append(out_path)
                if rendered_exam:
                    print("  🖼️  已渲染试题页图 %d 张 → %s" % (
                        len(rendered_exam), os.path.relpath(out_dir, ROOT)))

            if answer_pdf and os.path.isfile(answer_pdf):
                with pymupdf.open(answer_pdf) as ans_doc:
                    ans_chars = sum(len(pg.get_text().strip()) for pg in ans_doc)
                    if ans_chars >= 50 and not answer_pages:
                        os.makedirs(preview_dir, exist_ok=True)
                        ans_ext = os.path.join(preview_dir, "answers_extracted.txt")
                        ans_text = "\n".join(pg.get_text() for pg in ans_doc).strip() + "\n"
                        with open(ans_ext, "w", encoding="utf-8", newline="\n") as f:
                            f.write(ans_text)
                        print("  📄 答案 PDF 文字层（%d 字符）→ %s" % (
                            len(ans_text), os.path.relpath(ans_ext, ROOT)))
                    elif answer_pages or ans_chars < 50:
                        ans_nums = parse_page_spec(answer_pages, len(ans_doc)) if answer_pages else list(range(1, len(ans_doc) + 1))
                        out_dir = paper_dir if archive_pages else preview_dir
                        os.makedirs(out_dir, exist_ok=True)
                        for idx, pno in enumerate(ans_nums, 1):
                            fname = "answer-%02d.png" % idx
                            out_path = os.path.join(out_dir, fname)
                            if not os.path.isfile(out_path) or force:
                                ans_doc[pno - 1].get_pixmap(dpi=dpi).save(out_path)
                            rendered_ans.append(out_path)
                        if rendered_ans:
                            print("  🖼️  已渲染答案页图 %d 张 → %s" % (
                                len(rendered_ans), os.path.relpath(out_dir, ROOT)))
            elif answer_pages:
                ans_nums = parse_page_spec(answer_pages, len(doc))
                out_dir = paper_dir if archive_pages else preview_dir
                os.makedirs(out_dir, exist_ok=True)
                for idx, pno in enumerate(ans_nums, 1):
                    fname = "answer-%02d.png" % idx
                    out_path = os.path.join(out_dir, fname)
                    if not os.path.isfile(out_path) or force:
                        doc[pno - 1].get_pixmap(dpi=dpi).save(out_path)
                    rendered_ans.append(out_path)
                if rendered_ans:
                    print("  🖼️  已从合订本渲染答案页图 %d 张 → %s" % (
                        len(rendered_ans), os.path.relpath(out_dir, ROOT)))

            if emb_count > 0:
                print("  💡 检测到 %d 处 PDF 内嵌插图，可用零坐标提图：python -X utf8 tools/crop_figure.py --paper %s --extract-embedded" % (
                    emb_count, paper_id))
    else:
        # DOCX / HTML 文字抽取兜底
        ext_path = os.path.join(paper_dir, "extracted.txt")
        if not os.path.isfile(ext_path) or force:
            for item in files:
                fn = item.get("path", "")
                low = fn.lower()
                src_full = os.path.join(paper_dir, fn)
                text = None
                if low.endswith(".docx"):
                    text = docx_to_text(src_full)
                    manifest.setdefault("extraction", {}).setdefault("method", "docx/xml")
                    with zipfile.ZipFile(src_full) as zf:
                        media_cnt = sum(1 for n in zf.namelist() if n.startswith("word/media/"))
                    if media_cnt:
                        print("  💡 检测到 %d 个 DOCX 内嵌媒体（含公式/插图），请确保 tmp/raw_preview/%s/ 已生成页面预览图" % (
                            media_cnt, paper_id))
                elif low.endswith((".html", ".htm")):
                    text = html_to_text(src_full)
                    manifest.setdefault("extraction", {}).setdefault("method", "html.parser")
                if text:
                    with open(ext_path, "w", encoding="utf-8", newline="\n") as f:
                        f.write(text)
                    print("  📄 已抽取文本 → extracted.txt（%d 字符）" % len(text))
                    break

    if ocr:
        ocr_pages = list(rendered_exam)
        if not ocr_pages:
            for search_dir in (preview_dir, paper_dir):
                if os.path.isdir(search_dir):
                    found = sorted(
                        os.path.join(search_dir, fn)
                        for fn in os.listdir(search_dir)
                        if re.match(r"^page-\d+\.(png|jpg|jpeg|webp)$", fn, re.I)
                    )
                    if found:
                        ocr_pages = found
                        break
        if ocr_pages:
            try:
                from rapidocr_onnxruntime import RapidOCR  # type: ignore
                from PIL import Image
                engine = RapidOCR()
                os.makedirs(preview_dir, exist_ok=True)
                ocr_out = os.path.join(preview_dir, "ocr_draft.txt")
                chunks = []
                for img_path in ocr_pages:
                    with Image.open(img_path) as im:
                        w, h = im.size
                    res, _ = engine(img_path)
                    lines = _sort_ocr_boxes(res, w, h)
                    chunks.append("=== %s ===" % os.path.basename(img_path))
                    chunks.extend(lines)
                    chunks.append("")
                with open(ocr_out, "w", encoding="utf-8", newline="\n") as f:
                    f.write("\n".join(chunks))
                print("  🔤 OCR 预转录草稿已写入 %s（仅作预填参考，不进原文审计）" % os.path.relpath(ocr_out, ROOT))
            except ImportError:
                print("  ⚠️  未安装 rapidocr_onnxruntime，已跳过 --ocr（可选安装：python -X utf8 -m pip install rapidocr-onnxruntime）")

    # 再次同步目录内新产生的 extracted.txt / archived pages 到 manifest.files[]
    sync_manifest_files(paper_dir, manifest)
    with open(os.path.join(paper_dir, "manifest.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write("\n")

    if update_index:
        payload = _build_index_payload()
        with open(INDEX_FILE, "w", encoding="utf-8", newline="\n") as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)
            f.write("\n")
    return manifest


def _create_or_load_manifest(paper_id, subject, year, region_slug, exam_type, meta, today, source_hint):
    paper_dir = os.path.join(RAW_DIR, subject, paper_id)
    manifest_path = os.path.join(paper_dir, "manifest.json")
    if os.path.isfile(manifest_path):
        with open(manifest_path, encoding="utf-8") as f:
            return paper_dir, json.load(f), False
    manifest = {
        "schema_version": SCHEMA_VERSION,
        "paper_id": paper_id,
        "subject": subject,
        "title": meta.get("title") or paper_id,
        "year": int(year),
        "region": meta.get("region") or REGION_CN.get(region_slug, region_slug),
        "exam_type": exam_type,
        "source_pages": [{
            "url": meta.get("url") or source_hint,
            "site": meta.get("site") or "用户自备（content/raw_papers/inbox/）",
            "retrieved_at": today,
            "note": meta.get("note") or "用户自有权限下载，执行者只做解析入库，不碰账号与登录",
        }],
        "files": [],
        "status": "unverified",
    }
    return paper_dir, manifest, True


def cmd_ingest_inbox(args):
    """扫描 inbox/ 的自备文件，支持目录投递（inbox/<paper_id>/）与扁平多文件（<paper_id>__<原名>）。"""
    inbox = os.path.join(RAW_DIR, "inbox")
    if not os.path.isdir(inbox):
        print("inbox 目录不存在：%s" % os.path.relpath(inbox, ROOT))
        return 0
    today = datetime.date.today().isoformat()
    batches = {}  # paper_id -> {"files": [(src_path, dst_name)], "meta": dict, "hint": str, "cleanup_dir": str|None}
    skipped = 0

    for name in sorted(os.listdir(inbox)):
        full = os.path.join(inbox, name)
        if os.path.isdir(full):
            m = PAPER_ID_RE.fullmatch(name)
            if not m:
                print("⏭️  跳过目录（命名不符合 <paper_id>）：%s" % name)
                skipped += 1
                continue
            meta = {}
            meta_file = os.path.join(full, "meta.json")
            if os.path.isfile(meta_file):
                with open(meta_file, encoding="utf-8") as f:
                    meta = json.load(f)
            dir_files = []
            for fn in sorted(os.listdir(full)):
                fp = os.path.join(full, fn)
                if os.path.isfile(fp) and fn != "meta.json":
                    dir_files.append((fp, fn))
            if not dir_files:
                print("⏭️  跳过空目录：%s" % name)
                skipped += 1
                continue
            batches[name] = {
                "match": m, "files": dir_files, "meta": meta,
                "hint": "inbox://" + name + "/", "cleanup_dir": full,
            }
            continue

        if not os.path.isfile(full) or name.endswith((".json", ".md")):
            continue
        if "__" not in name:
            print("⏭️  跳过（缺命名约定）：%s → 请放到 inbox/<paper_id>/ 或改名为 <paper_id>__<原名>" % name)
            skipped += 1
            continue
        paper_id, original = name.split("__", 1)
        m = PAPER_ID_RE.fullmatch(paper_id)
        if not m:
            print("⏭️  跳过（paper_id 不合规）：%s" % name)
            skipped += 1
            continue
        b = batches.setdefault(paper_id, {
            "match": m, "files": [], "meta": {}, "hint": "inbox://" + name, "cleanup_dir": None,
        })
        b["files"].append((full, original))
        sidecar = os.path.join(inbox, paper_id + ".json")
        if os.path.isfile(sidecar) and not b["meta"]:
            with open(sidecar, encoding="utf-8") as f:
                b["meta"] = json.load(f)
            b["sidecar"] = sidecar

    moved = 0
    for paper_id, b in sorted(batches.items()):
        m = b["match"]
        year, region_slug, exam_type, subject = m.group(1), m.group(2), m.group(3), m.group(4)
        paper_dir = os.path.join(RAW_DIR, subject, paper_id)
        if os.path.isdir(paper_dir) and not getattr(args, "append", False):
            print("⏭️  跳过（目录已存在，加 --append 可追加缺失文件）：%s" % paper_id)
            skipped += len(b["files"])
            continue
        os.makedirs(paper_dir, exist_ok=True)
        meta = b["meta"]
        paper_dir, manifest, _created = _create_or_load_manifest(
            paper_id, subject, year, region_slug, exam_type, meta, today, b["hint"]
        )
        added_names = []
        for src_path, dst_name in b["files"]:
            dst_path = os.path.join(paper_dir, dst_name)
            if os.path.isfile(dst_path):
                print("  ⏭️  目标已存在保留原文件：%s/%s" % (paper_id, dst_name))
                continue
            shutil.move(src_path, dst_path)
            added_names.append(dst_name)
        if b.get("sidecar") and os.path.isfile(b["sidecar"]):
            os.remove(b["sidecar"])
        if b["cleanup_dir"] and os.path.isdir(b["cleanup_dir"]):
            meta_file = os.path.join(b["cleanup_dir"], "meta.json")
            if os.path.isfile(meta_file) and len(os.listdir(b["cleanup_dir"])) == 1:
                os.remove(meta_file)
            if not os.listdir(b["cleanup_dir"]):
                os.rmdir(b["cleanup_dir"])

        page_ranges = meta.get("page_ranges") if isinstance(meta.get("page_ranges"), dict) else {}
        pages_arg = getattr(args, "pages", None) or meta.get("pages") or page_ranges.get("pages")
        ans_pages_arg = getattr(args, "answer_pages", None) or meta.get("answer_pages") or page_ranges.get("answer_pages")
        print("📦 %s：%s" % (paper_id, ", ".join(added_names) if added_names else "仅刷新预处理"))
        manifest = prepare_paper(
            paper_dir, manifest,
            pages=pages_arg,
            answer_pages=ans_pages_arg,
            dpi=getattr(args, "dpi", 200),
            archive_pages=getattr(args, "archive_pages", False),
            ocr=getattr(args, "ocr", False),
            force=getattr(args, "force", False),
            update_index=False,
        )
        errs = check_manifest(subject, paper_id, paper_dir, manifest)
        if errs:
            print("❌ 已归档但校验有问题：%s" % paper_id)
            for e in errs:
                print("   - %s" % e)
        else:
            print("✅ 已归档并完成预处理：%s（共 %d 个文件）" % (paper_id, len(manifest.get("files", []))))
        moved += 1

    if moved and not getattr(args, "no_index", False):
        cmd_index(args)
    print("共处理 %d 份，跳过 %d 项。下一步：核对 status 与题块定位，再按 docs/29 流程入库。" % (moved, skipped))
    return 0


def cmd_prepare(args):
    """对已归档原卷执行一站式预处理（哈希补全、PDF 文字层/渲染页图、可选 OCR）。"""
    if not args.paper:
        print("❌ --prepare 需要指定 --paper <paper_id>")
        return 1
    found = None
    for subject, paper, paper_dir, manifest in iter_manifests():
        if paper == args.paper:
            found = (subject, paper_dir, manifest)
            break
    if not found:
        print("❌ 未找到已建 manifest 的原卷：%s" % args.paper)
        return 1
    subject, paper_dir, manifest = found
    print("🔧 预处理原卷：%s" % args.paper)
    manifest = prepare_paper(
        paper_dir, manifest,
        pages=args.pages,
        answer_pages=args.answer_pages,
        dpi=args.dpi,
        archive_pages=args.archive_pages,
        ocr=args.ocr,
        force=args.force,
        update_index=not args.no_index,
    )
    errs = check_manifest(subject, args.paper, paper_dir, manifest)
    if errs:
        print("❌ manifest 校验未通过：")
        for e in errs:
            print("   - %s" % e)
        return 1
    print("✅ 预处理完成：%s（manifest files=%d）" % (args.paper, len(manifest.get("files", []))))
    return 0


def main():
    parser = argparse.ArgumentParser(description="原始试卷库校验与抽取工具")
    parser.add_argument("--check", action="store_true", help="校验全部 manifest 与文件哈希")
    parser.add_argument("--check-index", action="store_true", help="配合 --check，校验 content/raw_papers/index.json 是否已同步")
    parser.add_argument("--index", action="store_true", help="生成 content/raw_papers/index.json")
    parser.add_argument("--extract", action="store_true", help="从 PDF/HTML 抽取 extracted.txt")
    parser.add_argument("--prepare", action="store_true", help="一站式预处理指定原卷（补全哈希 + 文字层检测/渲染页图 + 可选 OCR）")
    parser.add_argument("--paper", help="指定 paper_id（配合 --extract 或 --prepare）")
    parser.add_argument("--pages", help="配合 --prepare/--ingest-inbox，指定试题页码范围如 1-8")
    parser.add_argument("--answer-pages", help="配合 --prepare/--ingest-inbox，指定答案页码范围如 9-12")
    parser.add_argument("--dpi", type=int, default=200, help="PDF 渲染 DPI（默认 200）")
    parser.add_argument("--archive-pages", action="store_true", help="将渲染页图直接写入原卷目录并登记 manifest（默认放 tmp/raw_preview/）")
    parser.add_argument("--ocr", action="store_true", help="配合 --prepare/--ingest-inbox，调用 rapidocr_onnxruntime 输出 ocr_draft.txt 到 tmp/")
    parser.add_argument("--force", action="store_true", help="配合 --extract/--prepare，覆盖已存在的产物")
    parser.add_argument("--write", action="store_true", help="配合 --extract，把抽取结果登记回 manifest")
    parser.add_argument("--ingest-inbox", action="store_true",
                        help="扫描 inbox/ 自备文件（目录 <paper_id>/ 或扁平 <paper_id>__<原名>），自动归档、预处理并更新索引")
    parser.add_argument("--append", action="store_true", help="配合 --ingest-inbox，向已有原卷目录补充新文件")
    parser.add_argument("--no-index", action="store_true", help="不刷新共享 content/raw_papers/index.json（供并发 Worker 使用）")
    args = parser.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    if args.check:
        sys.exit(cmd_check(args))
    if args.index:
        sys.exit(cmd_index(args))
    if args.extract:
        sys.exit(cmd_extract(args))
    if args.prepare:
        sys.exit(cmd_prepare(args))
    if args.ingest_inbox:
        sys.exit(cmd_ingest_inbox(args))
    parser.print_help()
    return 0


if __name__ == "__main__":
    main()
