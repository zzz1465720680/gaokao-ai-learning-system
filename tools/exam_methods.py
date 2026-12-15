#!/usr/bin/env python3
"""六科备课只读核对。关联知识卡、课程源、题库线索和考法台账，不读学生档案。"""

import argparse
from collections import defaultdict
import json
from pathlib import Path
import re
import sys

from analyze_study_snapshot import load_js_json

ROOT = Path(__file__).resolve().parents[1]
SUBJECTS = dict(chinese="语文", math="数学", english="英语", physics="物理",
                chemistry="化学", biology="生物")
FIELDS = "考法ID 考法 层级 题面信号 第一步与依据 边界 示范 随堂 复测 关联课 下一步".split()
STAGES = {"示范": "examples", "随堂": "questions", "复测": "retest"}


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def refs(text):
    return [] if text == "-" else [x.strip() for x in text.split(",")]


def read_rows(path):
    """每科一张 Markdown 表。残缺行须报错，避免误当成尚未整理。"""
    lines = path.read_text(encoding="utf-8-sig").splitlines()
    table = [(i, line.strip()) for i, line in enumerate(lines, 1)
             if line.strip() and not line.lstrip().startswith("# ")]
    if len(table) < 2:
        raise ValueError(f"{path} 缺表头")
    for index, (num, line) in enumerate(table):
        parts = [s.strip() for s in line[1:-1].split("|")]
        if not (line.startswith("|") and line.endswith("|") and
                len(parts) == len(FIELDS) and all(parts)):
            raise ValueError(f"{path}:{num} 表格须为 {len(FIELDS)} 列，空缺填 -")
        if index == 0:
            if parts != FIELDS:
                raise ValueError(f"{path}:{num} 表头与手册不符")
        elif index == 1:
            if not all(re.fullmatch(r":?-{3,}:?", p) for p in parts):
                raise ValueError(f"{path}:{num} 缺分隔行")
        else:
            yield dict(zip(FIELDS, parts))


def load_catalog(root):
    plan = read_json(root / "content/curriculum_plan.json")
    cards, owners, merged = {}, {}, {}
    for sid in SUBJECTS:
        filename, key = ("knowledgeBase", "entries") if sid == "english" else (sid, "cards")
        source = load_js_json(root / f"js/data/{filename}.js")[key]
        index = {item["id"]: item for item in source}
        order = plan["custom_orders"][sid]
        if (len(index) != len(source) or len(order) != len(set(order)) or
                set(index) != set(order) or cards.keys() & index.keys()):
            raise ValueError(f"{sid} 知识卡与课程顺序不一致或存在重复 ID，请先核查源与构建")
        for kid in order:
            cards[kid], owners[kid] = index[kid], sid
        for old, rule in plan["skipped_lessons"].get(sid, {}).items():
            if old not in index or rule["into"] not in index:
                raise ValueError(f"{sid} 归并目标无效 {old}")
            merged[old] = rule
    return cards, owners, merged


def resolve(kid, merged):
    seen = set()
    while kid in merged:
        if kid in seen:
            raise ValueError(f"{kid} 归并循环")
        seen.add(kid)
        kid = merged[kid]["into"]
    return kid


def anchors(lesson):
    out = {"示范": {f"E{i}": q for i, q in enumerate(lesson.get("examples", []), 1)}}
    for stage in ("随堂", "复测"):
        out[stage] = {q["id"].removeprefix(lesson["id"] + "-"): q
                      for q in lesson.get(STAGES[stage], [])}
    return out


def validate(row, evidence):
    code = row["考法ID"]
    if row["层级"] not in ("核心", "迁移", "后置", "待核"):
        raise ValueError(f"{code} 层级无效")
    for field in ("考法", "题面信号", "第一步与依据", "边界", "下一步"):
        if row[field] == "-":
            raise ValueError(f"{code} 缺{field}")
    for stage in STAGES:
        items = refs(row[stage])
        if len(set(items)) != len(items):
            raise ValueError(f"{code} {stage}引用重复")
        for item in items:
            ref = item.split("#")[0]
            if (not re.fullmatch(r"(E[1-9]\d*|P\d+)(#[1-9]\d*(\.[1-9]\d*)*)?", item)
                    or ref not in evidence[stage]):
                raise ValueError(f"{code} {stage}找不到 {item}，请查课程源与题目去向")


def index_rows(root, owners, merged):
    rows, lessons, related = defaultdict(list), {}, defaultdict(list)
    names, ids = set(), set()
    for sid in SUBJECTS:
        path = root / "docs" / "考法" / (sid + ".md")
        for row in read_rows(path):
            code = row["考法ID"]
            kid, _, number = code.rpartition("-F")
            if (not re.fullmatch(r"\d{2,}", number) or not int(number)
                    or owners.get(kid) != sid or kid in merged):
                raise ValueError(f"{path.name} 考法 ID 或主课归属不符 {code}")
            name = (kid, "".join(row["考法"].split()).casefold())
            if code in ids or name in names:
                raise ValueError(f"{code} 考法 ID 或同课考法名重复")
            ids.add(code)
            names.add(name)
            if kid not in lessons:
                lessons[kid] = read_json(root / f"content/lessons/{sid}/{kid}.json")
            if lessons[kid]["id"] != kid or lessons[kid]["subject"] != sid:
                raise ValueError(f"{kid} 课程源归属不符")
            validate(row, anchors(lessons[kid]))
            for other in refs(row["关联课"]):
                if owners.get(other) != sid or other == kid or other in merged:
                    raise ValueError(f"{code} 关联课无效 {other}，应指向同学科归并后的其他课")
                related[other].append(row)
            rows[kid].append(row)
    return rows, related


def compile_methods(root=ROOT):
    """导出教学关系。判据只用于结课复盘，不放进作答题单。"""
    _, owners, merged = load_catalog(root)
    rows, _ = index_rows(root, owners, merged)
    return {kid: [{
        "id": row["考法ID"], "name": row["考法"], "level": row["层级"],
        "signal": row["题面信号"], "first": row["第一步与依据"], "boundary": row["边界"],
        "examples": refs(row["示范"]), "practice": refs(row["随堂"]),
        "retest": refs(row["复测"]), "related": refs(row["关联课"]),
    } for row in group] for kid, group in rows.items()}


def matching_methods(methods, kid, qid, blanks=()):
    """精确到题。仅对明确的一层空序作筛选，复合小问保留待核。"""
    prefix = kid + "-"
    if not qid.startswith(prefix):
        return []
    tag = qid[len(prefix):]
    targets = {str(b.get("index")) for b in blanks if isinstance(b, dict) and b.get("index") and b.get("correct") is not True}
    result = []
    for row in methods.get(kid, []):
        for ref in row["practice"] + row["retest"]:
            question, _, part = ref.partition("#")
            if question == tag and (not targets or not part or "." in part or part in targets):
                result.append(row)
                break
    return result


def gaps(row):
    return [stage for stage in STAGES if row[stage] == "-"]


def show_candidates(root, sid, kids):
    # 主课、关联课和原卷题源只作检索线索。完整性、解锁和实际曝光另核。
    bank = root / "content/question_bank" / sid
    routed = root / f"content/lessons/routed/{sid}.json"
    for path in sorted(bank.glob("*.json")) + ([routed] if routed.exists() else []):
        for q in read_json(path).get("questions", []):
            tags = q.get("knowledge_ids") or [q.get("knowledge_id")]
            if not kids.intersection(tags):
                continue
            if path == routed:
                label = "跨课"
            elif q.get("origin") == "sourced":
                label = "原卷待核 " + " / ".join(str(q.get(k) or "缺") for k in
                                              ("raw_paper_id", "source_question", "answer_source"))
            else:
                label = "题库其他"
            print(f"  {label} {q['id']} 主 {tags[0]}  {path.relative_to(root)}")


def show_course(root, kid, cards, owners, merged, rows, related):
    target = resolve(kid, merged)
    sid = owners[target]
    print(f"\n{target} {cards[target]['nameCn']}  {SUBJECTS[sid]}")
    group = [target] + [k for k in merged if resolve(k, merged) == target]
    for key in group:
        card = cards[key]
        if key != target:
            print(f"  并入 {key}  {merged[key].get('preserved_points', '')}")
        for field in (("rules", "pitfalls") if sid == "chinese" else ("examHow", "examTraps")):
            print(f"  {field}  {card.get(field) or '待查'}")
    print("  先修线索", cards[target].get("prereq") or "无")
    if not rows.get(target):
        print("  台账尚未拆解，不能据此断言课程缺失。")
    for row in rows.get(target, []):
        missing = "、".join(gaps(row))
        print("  " + " | ".join(row.values()) + ("  缺引用 " + missing if missing else ""))
    for row in related.get(target, []):
        print("  其他课关联", row["考法ID"], row["考法"], row["下一步"])
    path = root / f"content/lessons/{sid}/{target}.json"
    if path.exists():
        lesson = read_json(path)
        print(f"  课程源 {path.relative_to(root)}  {lesson.get('practice_version', '未标版本')}")
        for stage, items in anchors(lesson).items():
            used = {ref.split("#")[0] for row in rows.get(target, []) for ref in refs(row[stage])}
            for code, q in items.items():
                label = q.get("title") or q.get("pattern") or q.get("problem") or q.get("stem") or ""
                print("  ", stage, code, "有引用" if code in used else "未关联",
                      q.get("tier", ""), " ".join(label.split())[:72])
    else:
        print("  未找到统一课源，核对旧课和滚动备课窗口。")
    print("  题源线索（列出匹配项，未核验可用性与曝光）")
    show_candidates(root, sid, set(group))


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="全库结构检查与整理进度（默认）")
    mode.add_argument("--kid", nargs="+", help="展开指定知识点及归并、反向关联和题源")
    mode.add_argument("--list", choices=SUBJECTS, help="按本学科目录列出主课与整理缺口")
    args = ap.parse_args()
    cards, owners, merged = load_catalog(ROOT)
    for key in merged:
        resolve(key, merged)
    rows, related = index_rows(ROOT, owners, merged)
    if args.kid:
        unknown = [k for k in args.kid if k not in cards]
        if unknown:
            ap.error("未知知识点 " + "、".join(unknown))
        for k in dict.fromkeys(resolve(i, merged) for i in args.kid):
            show_course(ROOT, k, cards, owners, merged, rows, related)
        return
    for sid, name in SUBJECTS.items():
        if args.list and args.list != sid:
            continue
        active = [k for k in cards if owners[k] == sid and k not in merged]
        items = [r for k in active for r in rows.get(k, [])]
        todo = sum(r["层级"] == "核心" and bool(gaps(r)) for r in items)
        print(f"{name} 目录主课 {len(active)}  已拆至少一项 {sum(k in rows for k in active)}"
              f"  考法记录 {len(items)}  核心缺引用 {todo}  待核 {sum(r['层级']=='待核' for r in items)}")
        if args.list:
            for k in active:
                summary = [r["考法ID"] + (" 缺" + "、".join(gaps(r)) if gaps(r) else "")
                           for r in rows.get(k, [])]
                print(k, cards[k]["nameCn"], " / ".join(summary) or "待拆解")
    print("结构核对通过。归并课不重复计，目录含未启用课程。引用不证明教全、已出题或已掌握。")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError) as exc:
        sys.exit(f"考法核对未通过，{exc}")
