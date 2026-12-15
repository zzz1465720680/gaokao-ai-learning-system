#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
tools/audit_question_sources.py

题库来源回溯审计：检查 content/question_bank/ 中标 origin=sourced 的题目，
能否在 content/raw_papers/ 的原文里找到对应题号与题干。

判定口径：
1. 只有原文可查、题干前缀能对上，才算 verbatim（逐字/近逐字）；
2. 原文缺失 → no_raw_paper（不等于造假，但不能声称已核对）；
3. 原文存在但题干对不上 → mismatch（说明来源标注不可信）；
4. source 含“改编” → adapted（本就不应逐字匹配）；
5. 同一份试卷同一题号被多道题引用 → duplicate_source（至少有一道标错）。

本工具只读，不改题库。默认输出人类可读报告；--json 输出机器可读结果；
--strict 在出现 mismatch / duplicate_source 时返回非零退出码，便于接入 CI。

用法：
    python -X utf8 tools/audit_question_sources.py
    python -X utf8 tools/audit_question_sources.py --subject physics --json .tmp/audit.json
    python -X utf8 tools/audit_question_sources.py --strict
"""

import argparse
import difflib
import glob
import json
import os
import re
import sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QB_DIR = os.path.join(ROOT, "content", "question_bank")
RAW_DIR = os.path.join(ROOT, "content", "raw_papers")

SUBJECTS = ["physics", "chemistry", "biology", "math", "english"]


# pdftotext 会把 Symbol 字体的符号输出到 Unicode 私用区（U+F0xx），
# 这里映射回常见符号，避免「原文是私用区、题库是正常符号」被误判为改写。
PUA_SYMBOL_MAP = {
    "\uf02b": "+", "\uf02d": "−", "\uf03c": "<", "\uf03d": "=", "\uf03e": ">",
    "\uf0b4": "×", "\uf0b7": "·", "\uf0b0": "°", "\uf0a3": "≤", "\uf0b3": "≥",
    "\uf0b9": "≠", "\uf0a5": "∞", "\uf0ae": "→", "\uf0c7": "÷", "\uf0d6": "√",
    "\uf061": "α", "\uf062": "β", "\uf063": "γ", "\uf064": "δ", "\uf071": "θ",
    "\uf06c": "λ", "\uf06d": "μ", "\uf070": "π", "\uf072": "ρ", "\uf077": "ω",
}
PUA_SYMBOL_RE = re.compile("[" + "".join(PUA_SYMBOL_MAP.keys()) + "]")

# 题库用 Unicode 上下标（N₈、10⁻³、²⁺），原文多为 ASCII 数字；比对前统一映射。
SUBSUP_MAP = str.maketrans({
    "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4",
    "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
    "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
    "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
    "⁺": "+", "⁻": "−",
})


def norm(text):
    """去掉空白、LaTeX 定界符与常见标点，只保留可比较的字符。"""
    text = PUA_SYMBOL_RE.sub(lambda m: PUA_SYMBOL_MAP[m.group(0)], text or "")
    text = text.translate(SUBSUP_MAP)
    text = re.sub(r"\s+", "", text)
    text = text.replace("$", "").replace("\\", "")
    text = re.sub(r"[（）()【】\[\]“”\"'，,。.；;：:、·—\-_/]", "", text)
    return text


def load_papers():
    papers = {}
    if not os.path.isdir(RAW_DIR):
        return papers
    for path in glob.glob(os.path.join(RAW_DIR, "*", "*", "manifest.json")):
        with open(path, encoding="utf-8") as f:
            manifest = json.load(f)
        paper_id = manifest.get("paper_id")
        text = ""
        for name in ("extracted.txt", "transcript.txt"):
            candidate = os.path.join(os.path.dirname(path), name)
            if os.path.isfile(candidate):
                with open(candidate, encoding="utf-8") as f:
                    text += f.read() + "\n"
        extraction = manifest.get("extraction")
        section = None
        anchors = {}
        if isinstance(extraction, dict):
            candidate = extraction.get("question_section")
            # 只接受 [起始行, 结束行]（1-based、含端点）的显式声明，格式不对就忽略
            if (
                isinstance(candidate, (list, tuple))
                and len(candidate) == 2
                and all(isinstance(x, int) and not isinstance(x, bool) for x in candidate)
                and candidate[0] >= 1
                and candidate[1] >= candidate[0]
            ):
                section = (candidate[0], candidate[1])

            # question_anchors: 题号 -> [[起始行, 结束行], ...]，用于原文没有
            # 内联题号（<ol> 列表、完形/七选五空位、语法填空）的试卷。
            raw_anchors = extraction.get("question_anchors")
            if isinstance(raw_anchors, dict):
                for key, value in raw_anchors.items():
                    if isinstance(value, (list, tuple)) and len(value) == 2 and all(
                        isinstance(x, int) and not isinstance(x, bool) for x in value
                    ):
                        value = [value]
                    if not isinstance(value, (list, tuple)):
                        continue
                    ranges = []
                    for item in value:
                        if (
                            isinstance(item, (list, tuple))
                            and len(item) == 2
                            and all(isinstance(x, int) and not isinstance(x, bool) for x in item)
                            and item[0] >= 1
                            and item[1] >= item[0]
                        ):
                            ranges.append((item[0], item[1]))
                    if ranges:
                        anchors[str(key)] = ranges
        papers[paper_id] = {
            "manifest": manifest,
            "text": text,
            "norm": norm(text),
            "question_section": section,
            "question_anchors": anchors,
        }
    return papers


NON_GAOKAO_MARKERS = (
    "质检", "质量检查", "期末", "期中", "开学", "模拟", "调研",
    "联考", "适应性", "诊断", "毕业班", "月考", "一模", "二模",
)

# 质检/诊断类标记 → source_kind=quality_check；其余 NON_GAOKAO_MARKERS → mock。
QUALITY_CHECK_MARKERS = ("质检", "质量检查", "毕业班", "诊断", "调研")

# 地区词 → paper_id 地区段。设区市排在「福建」之前，
# 使「福建省福州市质检」一类来源归到市级卷而不是省卷。
REGION_SLUGS = (
    ("福建师大附中", "fuzhou_sdfz"), ("师大附中", "fuzhou_sdfz"),
    ("名校联盟", "national_mingxiao"),
    ("全国新高考II卷", "national_xkb2"), ("新课标II卷", "national_xkb2"),
    ("全国新高考I卷", "national_xkb1"), ("新课标I卷", "national_xkb1"),
    ("新课标卷", "national_xkb"),
    ("全国甲卷(文)", "national_jia_wen"), ("全国乙卷(文)", "national_yi_wen"),
    ("全国甲卷", "national_jia"), ("全国乙卷", "national_yi"),
    ("全国卷III(文)", "national_3_wen"), ("全国卷II(文)", "national_2_wen"), ("全国卷I(文)", "national_1_wen"),
    ("全国卷III", "national_3"), ("全国卷II", "national_2"), ("全国卷I", "national_1"),
    ("黑吉辽蒙", "heijiliaomeng"), ("陕晋青宁", "shanjinqingning"),
    ("吉安", "jiangxi_jian"), ("江西", "jiangxi"),
    ("福州", "fuzhou"), ("厦门", "xiamen"), ("泉州", "quanzhou"), ("三明", "sanming"),
    ("莆田", "putian"), ("漳州", "zhangzhou"), ("南平", "nanping"), ("龙岩", "longyan"),
    ("宁德", "ningde"), ("福建", "fujian"), ("全国", "national"), ("新课标", "national"),
    ("温州", "wenzhou"), ("浙江", "zhejiang"), ("湖北", "hubei"), ("湖南", "hunan"),
    ("北京", "beijing"), ("上海", "shanghai"), ("山东", "shandong"), ("广东", "guangdong"),
    ("江苏", "jiangsu"), ("河北", "hebei"), ("河南", "henan"), ("重庆", "chongqing"),
    ("辽宁", "liaoning"), ("天津", "tianjin"), ("四川", "sichuan"), ("山西", "shanxi"),
    ("陕西", "shaanxi"), ("安徽", "anhui"), ("广西", "guangxi"), ("海南", "hainan"),
    ("云南", "yunnan"), ("贵州", "guizhou"), ("甘肃", "gansu"), ("吉林", "jilin"),
    ("黑龙江", "heilongjiang"), ("内蒙古", "neimenggu"), ("青海", "qinghai"),
    ("宁夏", "ningxia"), ("新疆", "xinjiang"), ("西藏", "xizang"),
)
REGION_SLUG_MAP = dict(REGION_SLUGS)


def parse_source(source, subject):
    """从来源描述里解析年份、地区、题号与考试类型。"""
    info = {"year": None, "region": None, "qnum": None, "adapted": False,
            "exam": "other", "raw": source}
    if not source:
        return info
    if "改编" in source:
        info["adapted"] = True
    m = re.search(r"(20\d{2})", source)
    if m:
        info["year"] = int(m.group(1))
    for region, _slug in REGION_SLUGS:
        if region in source:
            info["region"] = region
            break
    m = re.search(r"第\s*(\d{1,2})\s*题", source)
    if m:
        info["qnum"] = int(m.group(1))
    if "普通高考" in source or (
        "高考" in source and not any(k in source for k in NON_GAOKAO_MARKERS)
    ):
        info["exam"] = "gaokao"
    elif any(k in source for k in NON_GAOKAO_MARKERS):
        info["exam"] = (
            "quality_check"
            if any(k in source for k in QUALITY_CHECK_MARKERS)
            else "mock"
        )
    return info


def paper_id_for(info, subject):
    if info["year"] is None:
        return None
    if info["exam"] == "gaokao":
        if info["region"] == "福建":
            return "%d-fujian-gaokao-%s" % (info["year"], subject)
        if info["region"] in ("全国", "新课标"):
            return "%d-national-gaokao-%s" % (info["year"], subject)
        slug = REGION_SLUG_MAP.get(info["region"])
        if slug:
            return "%d-%s-gaokao-%s" % (info["year"], slug, subject)
        return None
    if info["exam"] in ("quality_check", "mock"):
        slug = REGION_SLUG_MAP.get(info["region"])
        if slug:
            return "%d-%s-%s-%s" % (info["year"], slug, info["exam"], subject)
    return None


def _slice_lines(text, window):
    """按 1-based 含端点的行号窗口切出文本片段。"""
    start, end = window
    lines = text.split("\n")
    start = max(1, start)
    end = min(len(lines), end)
    if end < start:
        return ""
    return "\n".join(lines[start - 1:end])


def question_block(text, qnum, window=None, anchors=None):
    """截取第 qnum 题到下一题之间的原文。

    anchors 非空时优先按 manifest 的 extraction.question_anchors 取块：
    题号 -> [[起始行, 结束行], ...]，多段按顺序拼接，用于原文没有内联
    题号的试卷（<ol> 列表、完形/七选五空位、语法填空）。
    window 为 None 时保持原有取块逻辑不变（全文第一个「N.」锚点）；
    只有 manifest 显式声明了 extraction.question_section 时才传入
    (起始行, 结束行)，先按行切出试题窗口，再在窗口内用「第N题」与
    「N．/N.」两种锚点定位（后者排除小数）。
    """
    if anchors:
        ranges = anchors.get(str(qnum))
        if ranges:
            lines = text.split("\n")
            parts = []
            for start, end in ranges:
                start = max(1, start)
                end = min(len(lines), end)
                if end >= start:
                    parts.append("\n".join(lines[start - 1:end]))
            block = "\n".join(parts)
            if block.strip():
                return block

    if window is None:
        starts = []
        for m in re.finditer(r"(?<!\d)(\d{1,2})\s*[．.]", text):
            starts.append((int(m.group(1)), m.start()))
        for idx, (num, pos) in enumerate(starts):
            if num != qnum:
                continue
            end = len(text)
            for next_num, next_pos in starts[idx + 1:]:
                if next_num == qnum + 1 or next_num > qnum:
                    end = next_pos
                    break
            return text[pos:end]
        return ""

    text = _slice_lines(text, window)
    anchors = []
    for m in re.finditer(r"第\s*(\d{1,2})\s*题", text):
        anchors.append((int(m.group(1)), m.start()))
    for m in re.finditer(r"(?<!\d)(\d{1,2})\s*[．.](?!\d)", text):
        anchors.append((int(m.group(1)), m.start()))
    anchors.sort(key=lambda item: item[1])

    for idx, (num, pos) in enumerate(anchors):
        if num != qnum:
            continue
        end = len(text)
        for next_num, next_pos in anchors[idx + 1:]:
            if next_num > qnum:
                end = next_pos
                break
        return text[pos:end]
    return ""


def load_questions(subjects):
    rows = []
    for subject in subjects:
        for path in sorted(glob.glob(os.path.join(QB_DIR, subject, "*.json"))):
            with open(path, encoding="utf-8") as f:
                data = json.load(f)
            questions = data.get("questions", data) if isinstance(data, dict) else data
            if not isinstance(questions, list):
                continue
            for q in questions:
                if q.get("origin") != "sourced":
                    continue
                rows.append({
                    "id": q.get("id"),
                    "subject": subject,
                    "file": os.path.relpath(path, ROOT).replace("\\", "/"),
                    "source": q.get("source", ""),
                    "raw_paper_id": q.get("raw_paper_id"),
                    "source_question": q.get("source_question"),
                    "stem": q.get("stem", ""),
                    "options": q.get("options") or [],
                })
    return rows


def audit(subjects):
    papers = load_papers()
    rows = load_questions(subjects)
    results = []
    claimed = defaultdict(list)

    for row in rows:
        info = parse_source(row["source"], row["subject"])
        explicit_pid = row.get("raw_paper_id")
        paper_id = explicit_pid if (explicit_pid and explicit_pid in papers) else paper_id_for(info, row["subject"])
        if info["qnum"] is None and row.get("source_question") is not None:
            m_sq = re.match(r"(\d+)", str(row.get("source_question")))
            if m_sq:
                info["qnum"] = int(m_sq.group(1))
        status = "no_raw_paper"
        detail = ""
        matched_prefix = ""

        option_ratio = None
        similarity = None

        if info["adapted"]:
            status = "adapted"
            detail = "来源标注含“改编”，不要求逐字匹配"
        elif paper_id and paper_id in papers and info["qnum"]:
            block = question_block(
                papers[paper_id]["text"],
                info["qnum"],
                window=papers[paper_id].get("question_section"),
                anchors=papers[paper_id].get("question_anchors"),
            )
            stem_norm = norm(row["stem"])
            block_norm = norm(block)
            if not block_norm:
                status = "qnum_not_found"
                detail = "原文中未定位到第 %d 题" % info["qnum"]
            else:
                probe = stem_norm[:20] if len(stem_norm) >= 20 else stem_norm
                matched_prefix = probe
                prefix_ok = bool(probe) and probe in block_norm
                if not prefix_ok and re.search(r"_{2,}", row["stem"]):
                    # 完形/语法填空把原卷印刷题号替换成了空位（______），
                    # 题干前 20 字会因此在空位处分叉；比对时去掉数字再试一次。
                    probe_digits = re.sub(r"[_\d]", "", probe)
                    block_digits = re.sub(r"\d", "", block_norm)
                    prefix_ok = bool(probe_digits) and probe_digits in block_digits
                window = block_norm[:max(len(stem_norm), 40)]
                similarity = difflib.SequenceMatcher(None, stem_norm, window).ratio()

                opts = [norm(o) for o in row["options"] if norm(o)]
                if opts:
                    hit = sum(1 for o in opts if o in block_norm)
                    option_ratio = hit / float(len(opts))

                if prefix_ok and (option_ratio is None or option_ratio >= 0.75):
                    status = "verbatim"
                    detail = "题干前缀与选项均可在原文第 %d 题中匹配" % info["qnum"]
                elif prefix_ok or similarity >= 0.55 or (option_ratio or 0) >= 0.5:
                    status = "paraphrased"
                    detail = "同一题被改写：题干相似度 %.2f，选项命中率 %s" % (
                        similarity, "%.2f" % option_ratio if option_ratio is not None else "无选项")
                else:
                    status = "mismatch"
                    detail = "原文第 %d 题对不上：题干相似度 %.2f，题干前缀：%s" % (
                        info["qnum"], similarity, probe[:24])
            if paper_id and info["qnum"]:
                claimed[(paper_id, info["qnum"])].append(row["id"])
        elif paper_id and paper_id not in papers:
            status = "no_raw_paper"
            detail = "原始试卷 %s 尚未入库" % paper_id
        elif info["exam"] != "gaokao" or info["region"] != "福建":
            status = "no_raw_paper"
            detail = "来源未解析为已支持的高考/质检/模拟卷（地区或考试类型缺失），未做自动回溯"
        elif info["qnum"] is None:
            status = "no_raw_paper"
            detail = "来源缺少可解析的题号"
        else:
            status = "no_raw_paper"
            detail = "来源无法匹配到已入库试卷"

        results.append({
            "id": row["id"],
            "subject": row["subject"],
            "file": row["file"],
            "source": row["source"],
            "paper_id": paper_id,
            "qnum": info["qnum"],
            "status": status,
            "detail": detail,
            "stem_prefix": matched_prefix,
            "similarity": round(similarity, 4) if similarity is not None else None,
            "option_match": round(option_ratio, 4) if option_ratio is not None else None,
            "duplicate": False,
        })

    for (paper_id, qnum), ids in claimed.items():
        if len(ids) > 1:
            for row in results:
                if row["id"] in ids:
                    row["duplicate"] = True
                    row["detail"] += "；同一题号被 %d 道题同时引用：%s" % (
                        len(ids), "、".join(ids))

    return results


def summarize(results):
    counter = Counter(r["status"] for r in results)
    counter["duplicate_source"] = sum(1 for r in results if r["duplicate"])
    return counter


def main():
    parser = argparse.ArgumentParser(description="题库来源回溯审计")
    parser.add_argument("--subject", choices=SUBJECTS, help="只审计指定学科")
    parser.add_argument("--json", help="把完整结果写入指定 JSON 文件")
    parser.add_argument("--strict", action="store_true", help="出现 mismatch/duplicate_source 时返回非零")
    parser.add_argument("--show", type=int, default=20, help="最多展示多少条问题记录")
    args = parser.parse_args()

    subjects = [args.subject] if args.subject else SUBJECTS
    results = audit(subjects)
    counter = summarize(results)

    print("=" * 78)
    print("题库来源回溯审计（origin=sourced）")
    print("=" * 78)
    print("总条目：%d" % len(results))
    for status in ("verbatim", "paraphrased", "mismatch", "adapted", "qnum_not_found", "no_raw_paper", "duplicate_source"):
        print("  %-16s %d" % (status, counter.get(status, 0)))

    problems = [r for r in results if r["status"] in ("mismatch", "qnum_not_found") or r["duplicate"]]
    if problems:
        print("-" * 78)
        print("问题条目（最多 %d 条）：" % args.show)
        for row in problems[:args.show]:
            print("  [%s] %s" % (row["status"], row["id"]))
            print("      来源：%s" % row["source"])
            print("      说明：%s" % row["detail"])

    if args.json:
        payload = {
            "summary": dict(counter),
            "total": len(results),
            "results": results,
        }
        with open(args.json, "w", encoding="utf-8", newline="\n") as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)
            f.write("\n")
        print("-" * 78)
        print("完整结果已写入 %s" % args.json)

    if args.strict and (counter.get("mismatch") or counter.get("duplicate_source") or counter.get("qnum_not_found")):
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
