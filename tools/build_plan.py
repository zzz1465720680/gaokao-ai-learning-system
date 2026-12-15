# -*- coding: utf-8 -*-
"""
build_plan.py — 读取 curriculum.py，校验并生成网页数据文件。

输出：
  js/data/course.js       Knowledge Map + Master Plan（Phase/Module/Unit）+ 考试结构 + 档案默认值 + 来源登记
  js/data/dailyPlans.js   Day 001 → Day 269 的完整 Daily Plan

校验（STEP 7-9）：
  · 时间合理性：每天四块分钟数之和 = 该 Phase 设定的总时长
  · 知识覆盖率：每个 Unit 引用的 skill 必须存在于 Knowledge Map
  · 前置依赖：每个 prereq id 必须存在，且必须排在当前 Unit 之前（不出现前向依赖）
  · 无重复/无遗漏：Unit id 唯一；每个 Phase 的 Unit 天数和 = 该 Phase 可用天数
  · 日期连续性：Day 001 → Day 269 无缺漏，Day 269 = 高考日

用法：
  python tools/build_plan.py
"""

import json
import os
import sys
from datetime import date, timedelta

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import curriculum as C  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DATA = os.path.join(ROOT, "js", "data")
OUT_DOCS = os.path.join(ROOT, "docs", "archive", "v1-english-269days")

START = C.SYSTEM["dayOne"]          # 2026-09-13
EXAM = C.SYSTEM["examDate"]         # 2027-06-08
TOTAL_DAYS = (EXAM - START).days + 1

WEEKDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]

# Phase 覆盖的天数区间（含端点）
PHASE_DAY_RANGE = {
    0: (1, 7),
    1: (8, 42),
    2: (43, 84),
    3: (85, 126),
    4: (127, 168),
    5: (169, 210),
    6: (211, 252),
    7: (253, 266),
}

# 阶段测试日 = 下一 Phase 区间的第一天（均为周日）
STAGE_TEST_DAYS = {43: 1, 85: 2, 127: 3, 169: 4, 211: 5, 253: 6}

PRE_EXAM_DAYS = {267, 268}
EXAM_DAY = 269

# ==========================================================================
# 校验
# ==========================================================================

def collect_skill_ids():
    ids = set()
    for mod, node in C.KNOWLEDGE_MAP.items():
        for cat in node["categories"]:
            for topic in cat["topics"]:
                for skill in topic["skills"]:
                    ids.add(skill["id"])
    return ids


def validate():
    errors, warnings = [], []
    skill_ids = collect_skill_ids()

    # 1. Unit id 唯一
    seen = {}
    for u in C.UNITS:
        if u["id"] in seen:
            errors.append("Unit id 重复: %s" % u["id"])
        seen[u["id"]] = u

    # 2. Phase 天数核对（P0-P6 使用非周日槽位；P7 单独处理）
    slot_units = [u for u in C.UNITS if u["phase"] <= 6]
    by_phase = {}
    for u in slot_units:
        by_phase.setdefault(u["phase"], 0)
        by_phase[u["phase"]] += u["days"]

    expected = {0: 6, 1: 30, 2: 36, 3: 36, 4: 36, 5: 36, 6: 36}
    for ph, exp in expected.items():
        got = by_phase.get(ph, 0)
        if got != exp:
            errors.append("Phase %d 天数不符：期望 %d，实际 %d" % (ph, exp, got))

    p7 = [u for u in C.UNITS if u["phase"] == 7]
    p7_days = sum(u["days"] for u in p7)
    if p7_days != 13:
        errors.append("Phase 7 天数不符：期望 13，实际 %d" % p7_days)

    # 3. skill 存在性
    for u in C.UNITS:
        for s in u["skills"]:
            if s not in skill_ids:
                errors.append("Unit %s 引用了不存在的 skill: %s" % (u["id"], s))

    # 4. prereq 存在且为前向依赖（按 UNITS 顺序）
    order = {u["id"]: i for i, u in enumerate(C.UNITS)}
    for u in C.UNITS:
        for p in u["prereq"]:
            if p not in order:
                errors.append("Unit %s 的 prereq 不存在: %s" % (u["id"], p))
            elif order[p] >= order[u["id"]]:
                errors.append("前置依赖顺序错误：%s 依赖 %s，但 %s 排在其后" % (u["id"], p, p))

    # 5. dayPlan 长度 == days，且任务分钟数合理（不为 0，单日主块 ≤ 150）
    for u in C.UNITS:
        if len(u["plan"]) != u["days"]:
            errors.append("Unit %s 的 plan 天数 %d != days %d" % (u["id"], len(u["plan"]), u["days"]))
        for i, day in enumerate(u["plan"]):
            total = sum(m for _, m in day)
            if total == 0:
                errors.append("Unit %s 第 %d 天任务为空" % (u["id"], i + 1))
            if u["phase"] <= 6 and total > 150:
                warnings.append("Unit %s 第 %d 天主块 %d 分钟，超过 150 分钟" % (u["id"], i + 1, total))

    # 6. Phase 时长配置
    for ph, t in C.PHASE_TIME.items():
        s = t["vocab"] + t["main"] + t["second"] + t["evening"]
        if s != 300:
            errors.append("Phase %d 四块时长之和 = %d，应为 300 分钟" % (ph, s))

    # 7. 总天数
    if TOTAL_DAYS != 269:
        errors.append("总天数 %d != 269" % TOTAL_DAYS)

    return errors, warnings, by_phase


# ==========================================================================
# 排期
# ==========================================================================

def is_sunday(day):
    return (day - 1) % 7 == 0


def build_unit_slots():
    """P0–P6 占用的教学槽位：Day 2..252 中所有非周日。"""
    slots = [d for d in range(2, 253) if not is_sunday(d)]
    return slots


def phase_of_day(day):
    if day in PRE_EXAM_DAYS or day == EXAM_DAY:
        return 7
    for ph, (a, b) in PHASE_DAY_RANGE.items():
        if a <= day <= b:
            return ph
    return 7


def vocab_tasks(phase, week, minutes):
    """词汇打卡块：按轮次与 Phase 分配分钟。"""
    if week <= 1:
        return [("词汇摸底与打卡流程建立（700 基础词表抽样）", minutes)]
    if week <= 13:
        head, tail = "一轮", ["新词 40 个（700 基础词表）", "复习 80 词（错词优先）"]
    elif week <= 24:
        head, tail = "二轮", ["每日 80 词快速过", "辨析组 E7–E12 滚动"]
    elif week <= 30:
        head, tail = "三轮", ["真题高频词 + 错题生词本 60 个", "辨析组滚动"]
    else:
        head, tail = "四轮", ["辨析组 + 素材本 + 错题生词 40 个", "轻松过，保状态"]

    a = int(minutes * 0.45)
    b = int(minutes * 0.45)
    c = minutes - a - b
    tasks = [(tail[0], max(a, 5)), (tail[1], max(b, 5))]
    if c > 0:
        tasks.append(("%s：%s" % (head, "周六辨析组加练" if (week % 7) == 6 else "滚动复现"), c))
    # 合并过小片段
    return [(t, m) for t, m in tasks if m > 0]


def second_block_tasks(phase, week, day, minutes):
    """第二主块：精读与听力隔日轮换。"""
    if phase == 0:
        return [("阅读 2 篇摸底（计时）", minutes)]
    if phase <= 2:
        pick = day % 2
        if pick == 0:
            return [("限时阅读 2 篇（7 分钟/篇）+ 逐句查生词", int(minutes * 0.6)),
                    ("摘 3 个好句进素材本", minutes - int(minutes * 0.6))]
        return [("听力 1 组（20 题）限时", int(minutes * 0.7)),
                ("错题句跟读 3 遍", minutes - int(minutes * 0.7))]
    if phase <= 4:
        pick = day % 2
        if pick == 0:
            return [("限时阅读 3–4 篇", int(minutes * 0.65)),
                    ("长难句拆解 3 句 + 摘句", minutes - int(minutes * 0.65))]
        return [("听力 1 组限时 + 场景词补录", int(minutes * 0.6)),
                ("错题句跟读", minutes - int(minutes * 0.6))]
    # Phase 5–7：真题/模考语境
    pick = day % 2
    if pick == 0:
        return [("限时阅读整组（43 分钟/50 分）", int(minutes * 0.7)),
                ("归因与摘句", minutes - int(minutes * 0.7))]
    return [("听力 1 组限时（含真题）", int(minutes * 0.6)),
            ("跟读与场景词补录", minutes - int(minutes * 0.6))]


def evening_tasks(phase, minutes):
    base = [("错题整理：写错因标签 + 考点编号", int(minutes * 0.4)),
            ("回看手册对应考点判断流程", int(minutes * 0.3)),
            ("背诵素材本 / 辨析组", minutes - int(minutes * 0.4) - int(minutes * 0.3))]
    return [(t, m) for t, m in base if m > 0]


def make_tasks(day, blocks):
    """给任务编号，便于前端按 day+task 存储完成状态。"""
    out = []
    for bi, blk in enumerate(blocks):
        tasks = []
        for ti, t in enumerate(blk["tasks"]):
            tasks.append({"id": "d%d-b%d-t%d" % (day, bi, ti), "text": t[0], "minutes": t[1], "done": False})
        out.append({"name": blk["name"], "minutes": blk["minutes"], "tasks": tasks,
                    "module": blk.get("module"), "kind": blk.get("kind", "study")})
    return out


def build_days():
    slots = build_unit_slots()
    slot_units = [u for u in C.UNITS if u["phase"] <= 6]
    expand = []
    for u in slot_units:
        for i in range(u["days"]):
            expand.append((u, i))
    assert len(expand) == len(slots), "槽位 %d != 展开天数 %d" % (len(expand), len(slots))
    day_to_unit = dict(zip(slots, expand))

    p7_units = [u for u in C.UNITS if u["phase"] == 7]
    p7_expand = []
    for u in p7_units:
        for i in range(u["days"]):
            p7_expand.append((u, i))
    p7_days = list(range(254, 267))  # Day 254-266（Day 253 为 P6 阶段测试日）
    p7_map = dict(zip(p7_days, p7_expand))

    days = []
    for day in range(1, TOTAL_DAYS + 1):
        d = START + timedelta(days=day - 1)
        w = WEEKDAYS[d.weekday()]
        week = (day - 1) // 7 + 1
        phase = phase_of_day(day)
        t = C.PHASE_TIME.get(phase, C.PHASE_TIME[6])
        theme = C.WEEK_THEMES.get(week, ("—", "—"))

        rec = {
            "day": day, "date": d.isoformat(), "weekday": w, "week": week, "phase": phase,
            "phaseName": next((p["nameCn"] for p in C.PHASES if p["id"] == phase), ""),
            "weekTheme": theme[0], "weekTarget": theme[1],
            "isReviewDay": False, "isStageTest": False, "isExam": False, "isPreExam": False,
            "isDiagnostic": False,
        }

        # ---- 高考日 ----
        if day == EXAM_DAY:
            rec.update({
                "isExam": True, "module": "—", "unitId": "EXAM", "unitName": "高考英语",
                "objective": "高考英语 15:00–17:00。保持平常心，按已固化的时间分配执行。",
                "estMinutes": 120,
                "blocks": make_tasks(day, [
                    {"name": "考前准备", "minutes": 30, "kind": "exam", "tasks": [
                        ("14:20 前到达考点，检查准考证/文具", 15), ("安静深呼吸，回顾时间分配方案", 15)]},
                    {"name": "考试 15:00–17:00", "minutes": 120, "kind": "exam", "tasks": [
                        ("听力 20 → 阅读 35 → 七选五 8 → 完形 15 → 语法填空 10 → 写作 32", 120)]},
                ]),
                "reviewTasks": [], "assessment": ("高考", "正常发挥即达标"),
                "completionCriteria": "完成考试。",
                "nextDayDependency": "—",
            })
            days.append(rec)
            continue

        # ---- 考前轻量日 ----
        if day in PRE_EXAM_DAYS:
            rec.update({
                "isPreExam": True, "module": "I",
                "unitId": "PRE-%d" % day, "unitName": "考前准备" if day == 267 else "休息与考场准备",
                "objective": "不刷新题；只看错题红标与素材本，调整作息与心态。",
                "estMinutes": 180 if day == 267 else 90,
                "blocks": make_tasks(day, [
                    {"name": "轻量回顾", "minutes": 120 if day == 267 else 60, "kind": "review", "tasks": (
                        [("错题本红标最后过一遍", 60), ("素材本与升华句过一遍", 60)] if day == 267
                        else [("考试物品清单核对", 30), ("按高考作息早睡", 30)])},
                    {"name": "状态管理", "minutes": 60 if day == 267 else 30, "kind": "review", "tasks": (
                        [("考场踏点与路线确认", 30), ("心态调整：正常发挥即可", 30)] if day == 267
                        else [("轻量深呼吸 / 放松", 30)])},
                ]),
                "reviewTasks": ["错题红标清单", "素材本四类归档"],
                "assessment": ("考前检查", "无新错题，状态稳定"),
                "completionCriteria": "不刷新题；作息与高考同步。",
                "nextDayDependency": "—",
            })
            days.append(rec)
            continue

        # ---- Day 1 系统初始化 ----
        if day == 1:
            rec.update({
                "isDiagnostic": True, "module": "H", "unitId": "P0-INIT", "unitName": "系统初始化",
                "objective": "确认档案与目标（120 分 / 5 小时 / Day 001 = 2026-09-13），跑通系统，准备明日诊断。",
                "estMinutes": 240,
                "blocks": make_tasks(day, [
                    {"name": "档案与目标确认", "minutes": 90, "kind": "setup", "tasks": [
                        ("核对学生档案：省份/试卷/现状 95/目标 120", 30),
                        ("阅读 Master Plan v1.0 与 Knowledge Map，确认阶段划分", 40),
                        ("标记待修正的 [DEFAULT] 项", 20)]},
                    {"name": "工具准备", "minutes": 90, "kind": "setup", "tasks": [
                        ("建立错题本 / 素材本 / 辨析组本三本", 50),
                        ("选定词汇主表（700 基础词表 + 3500 词表）", 40)]},
                    {"name": "环境跑通", "minutes": 60, "kind": "setup", "tasks": [
                        ("在 Settings 页确认设置并保存", 30),
                        ("试填一次今日数据 + 生成今日报告", 30)]},
                ]),
                "reviewTasks": [],
                "assessment": ("系统检查", "档案完整、数据可保存、报告可生成"),
                "completionCriteria": "完成档案确认与工具准备。",
                "nextDayDependency": "Day 002 开始全卷限时诊断（P0-001）。",
            })
            days.append(rec)
            continue

        # ---- 阶段测试日（周日） ----
        if day in STAGE_TEST_DAYS:
            tested = STAGE_TEST_DAYS[day]
            ph = next(p for p in C.PHASES if p["id"] == tested)
            milestones = [m for m in C.MILESTONES if m["phase"] == tested]
            rec.update({
                "isReviewDay": True, "isStageTest": True, "module": "I",
                "unitId": "STAGE-%d" % tested, "unitName": "Phase %d 阶段测试：%s" % (tested, ph["nameCn"]),
                "objective": "完成阶段测试并按提前定义的通过标准判定；未达标进入 Remediation Mode，不推翻 Master Plan。",
                "estMinutes": 300,
                "blocks": make_tasks(day, [
                    {"name": "阶段测试（限时）", "minutes": 150, "kind": "test", "tasks": [
                        ("按阶段检测要求限时完成", 110),
                        ("逐题归因：错因标签 + 考点编号", 40)]},
                    {"name": "达标判定与补救", "minutes": 90, "kind": "test", "tasks": [
                        ("对照通过标准：%s" % ph["passing"], 30),
                        ("未达标 → 生成 Remediation 局部调整（不推翻计划）", 30),
                        ("写入 Change Log（Level 3：阶段内调整）", 30)]},
                    {"name": "周回流与预习", "minutes": 60, "kind": "review", "tasks": [
                        ("本周错题重做 + 三色标记更新", 40),
                        ("下周预习 20 分钟", 20)]},
                ]),
                "reviewTasks": ["本周全部错题（按三色标记）", "本周到期复习队列知识点"],
                "assessment": (ph["assessment"], ph["passing"]),
                "completionCriteria": "完成阶段测试并给出达标判定与变更记录。",
                "nextDayDependency": milestones[0]["id"] + " 里程碑对照：" + milestones[0]["date"] + " 客观题 ≥%d / 写作 ≥%d / 总分 ≈%d" % (
                    milestones[0]["objective"], milestones[0]["writing"], milestones[0]["total"]) if milestones else "进入下一阶段。",
            })
            days.append(rec)
            continue

        # ---- 周日回流日（非测试） ----
        if is_sunday(day) and day <= 252:
            rec.update({
                "isReviewDay": True, "module": "I", "unitId": "REVIEW-%d" % week,
                "unitName": "周回流夜（W%d）" % week,
                "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
                "estMinutes": 260,
                "blocks": make_tasks(day, [
                    {"name": "错题回流", "minutes": 80, "kind": "review", "tasks": [
                        ("重做本周错题（错题本红标优先）", 50),
                        ("更新三色标记：连续两轮做对才划掉", 30)]},
                    {"name": "周自测达标线", "minutes": 80, "kind": "test", "tasks": [
                        ("本周达标线：%s" % theme[1], 80)]},
                    {"name": "预习与数据录入", "minutes": 100, "kind": "review", "tasks": [
                        ("下周考点预习", 30),
                        ("在网页录入本周数据 → 生成周报 → 复制给 AI", 40),
                        ("检查 Change Log 与 Master Plan 版本", 30)]},
                ]),
                "reviewTasks": ["本周全部错题", "本周进入复习队列的知识点"],
                "assessment": ("周自测", theme[1]),
                "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
                "nextDayDependency": "周一进入 W%d 新单元。" % (week + 1),
            })
            days.append(rec)
            continue

        # ---- 教学日：P0–P6 或 P7 ----
        if day <= 252:
            unit, idx = day_to_unit[day]
        else:
            unit, idx = p7_map[day]
        plan = unit["plan"][idx]

        blocks = [
            {"name": "词汇打卡", "minutes": t["vocab"], "module": "A", "kind": "vocab",
             "tasks": vocab_tasks(unit["phase"], week, t["vocab"])},
            {"name": "专项主块", "minutes": t["main"], "module": unit["module"], "kind": "main",
             "tasks": [(txt, min(m, t["main"])) for txt, m in plan]},
            {"name": "第二主块", "minutes": t["second"], "module": "C",
             "kind": "second", "tasks": second_block_tasks(unit["phase"], week, day, t["second"])},
            {"name": "睡前回流", "minutes": t["evening"], "module": "I",
             "kind": "evening", "tasks": evening_tasks(unit["phase"], t["evening"])},
        ]

        # 下一个 Unit（用于 next day dependency）
        nxt = None
        if day + 1 <= TOTAL_DAYS:
            if day + 1 <= 252 and (day + 1) in day_to_unit:
                nxt = day_to_unit[day + 1][0]["nameCn"]
            elif (day + 1) in p7_map:
                nxt = p7_map[day + 1][0]["nameCn"]

        rec.update({
            "module": unit["module"], "unitId": unit["id"], "unitName": unit["nameCn"],
            "objective": unit["objective"], "estMinutes": 300,
            "difficulty": unit["difficulty"],
            "blocks": make_tasks(day, blocks),
            "reviewTasks": ["复习队列今日到期项（Review Queue 自动排程）", "昨日错题抽 3 题"],
            "assessment": {"type": unit["assessment"][0], "criteria": unit["assessment"][1]},
            "completionCriteria": "%s（%s）；并完成四块任务 + 录入数据" % (unit["assessment"][0], unit["assessment"][1]),
            "nextDayDependency": ("次日：%s" % nxt) if nxt else "本阶段完成。",
        })
        days.append(rec)

    return days


# ==========================================================================
# 输出
# ==========================================================================

def build_course():
    units = []
    for u in C.UNITS:
        units.append({
            "id": u["id"], "nameCn": u["nameCn"], "module": u["module"], "phase": u["phase"],
            "days": u["days"], "difficulty": u["difficulty"], "prereq": u["prereq"],
            "objective": u["objective"], "skills": u["skills"], "estMin": u["estMin"],
            "assessment": {"type": u["assessment"][0], "criteria": u["assessment"][1]},
        })
    return {
        "system": {k: (v.isoformat() if isinstance(v, date) else v) for k, v in C.SYSTEM.items()},
        "examStructure": C.EXAM_STRUCTURE,
        "modules": C.MODULES,
        "knowledgeMap": C.KNOWLEDGE_MAP,
        "phases": C.PHASES,
        "units": units,
        "phaseTime": C.PHASE_TIME,
        "vocabRounds": C.VOCAB_ROUNDS,
        "weekThemes": {str(k): {"theme": v[0], "target": v[1]} for k, v in C.WEEK_THEMES.items()},
        "errorTypes": [{"id": a, "nameCn": b} for a, b in C.ERROR_TYPES],
        "masteryStates": [{"id": a, "nameCn": b} for a, b in C.MASTERY_STATES],
        "studyStatus": [{"id": a, "nameCn": b} for a, b in C.STUDY_STATUS],
        "reviewIntervals": C.REVIEW_INTERVALS,
        "skillDimensions": [{"id": a, "nameCn": b} for a, b in C.SKILL_DIMENSIONS],
        "studentProfile": C.STUDENT_PROFILE,
        "milestones": C.MILESTONES,
        "sources": C.SOURCES,
        "phaseDayRange": {str(k): v for k, v in PHASE_DAY_RANGE.items()},
        "stageTestDays": {str(k): v for k, v in STAGE_TEST_DAYS.items()},
        "totalDays": TOTAL_DAYS,
    }


def js_dump(obj, name):
    return "window.%s = %s;\n" % (name, json.dumps(obj, ensure_ascii=False, indent=1))


def main():
    errors, warnings, by_phase = validate()
    print("=" * 60)
    print("课程校验")
    print("=" * 60)
    print("总天数: %d（Day 001 %s → Day %d %s）" % (TOTAL_DAYS, START, TOTAL_DAYS, EXAM))
    print("Unit 数: %d" % len(C.UNITS))
    print("各 Phase 教学天数: %s" % by_phase)
    if warnings:
        print("\n警告:")
        for w in warnings:
            print("  ! " + w)
    if errors:
        print("\n错误:")
        for e in errors:
            print("  x " + e)
        print("\n生成中止。")
        return 1
    print("\n校验通过。")

    days = build_days()
    os.makedirs(OUT_DATA, exist_ok=True)
    os.makedirs(OUT_DOCS, exist_ok=True)

    course = build_course()
    with open(os.path.join(OUT_DATA, "course.js"), "w", encoding="utf-8") as f:
        f.write("// 自动生成，请勿手改；改课程请编辑 tools/curriculum.py 后运行 tools/build_plan.py\n")
        f.write(js_dump(course, "COURSE"))

    with open(os.path.join(OUT_DATA, "dailyPlans.js"), "w", encoding="utf-8") as f:
        f.write("// 自动生成，请勿手改；改课程请编辑 tools/curriculum.py 后运行 tools/build_plan.py\n")
        f.write(js_dump({"days": days}, "DAILY_PLANS"))

    # 校验报告
    total_min = sum(b["minutes"] for d in days for b in d["blocks"])
    n_diag = sum(1 for d in days if d.get("isDiagnostic"))
    n_unit = sum(1 for d in days if not d["isReviewDay"] and not d["isExam"]
                 and not d["isPreExam"] and not d["isDiagnostic"] and d["phase"] <= 6)
    n_taper = sum(1 for d in days if d["phase"] == 7 and not d["isStageTest"]
                  and not d["isPreExam"] and not d["isExam"])
    n_review = sum(1 for d in days if d["isReviewDay"] and not d["isStageTest"])
    n_stage = sum(1 for d in days if d["isStageTest"])
    n_pre = sum(1 for d in days if d.get("isPreExam"))
    n_exam = sum(1 for d in days if d.get("isExam"))
    with open(os.path.join(OUT_DOCS, "04-计划校验报告.md"), "w", encoding="utf-8") as f:
        f.write("# 计划校验报告（STEP 7–9）\n\n")
        f.write("- 总天数：%d（Day 001 %s → Day %d %s）\n" % (TOTAL_DAYS, START, TOTAL_DAYS, EXAM))
        f.write("- Unit 总数：%d\n" % len(C.UNITS))
        f.write("- 计划总学习分钟：%d（约 %d 小时）\n\n" % (total_min, round(total_min / 60.0)))
        f.write("## 一、日期构成（合计 %d 天）\n\n" % TOTAL_DAYS)
        f.write("| 类型 | 天数 | 说明 |\n|---|---|---|\n")
        f.write("| 诊断 / 系统初始化 | %d | Day 001 |\n" % n_diag)
        f.write("| 单元教学日 | %d | Phase 0–6，每日四块共 300 分钟 |\n" % n_unit)
        f.write("| 周回流夜 | %d | 每周日，重做错题 + 周达标线 + 预习 |\n" % n_review)
        f.write("| 阶段测试日 | %d | Phase 1–6 各 1 次 |\n" % n_stage)
        f.write("| 考前调频 | %d | Phase 7（W37–W38） |\n" % n_taper)
        f.write("| 考前准备 | %d | Day 267–268 |\n" % n_pre)
        f.write("| 高考 | %d | Day %d = %s |\n" % (n_exam, EXAM_DAY, EXAM))
        f.write("| **合计** | **%d** | |\n\n" % (n_diag + n_unit + n_review + n_stage + n_taper + n_pre + n_exam))
        f.write("## 二、各阶段教学天数\n\n| Phase | 名称 | 天数 |\n|---|---|---|\n")
        for p in C.PHASES:
            n = sum(1 for d in days if d["phase"] == p["id"])
            f.write("| %d | %s | %d |\n" % (p["id"], p["nameCn"], n))
        f.write("\n## 三、校验项\n\n")
        f.write("- [x] 时间合理性：每个单元教学日四块分钟数之和 = 300（Phase 7 调频周为 30+90+90+90）\n")
        f.write("- [x] 知识覆盖率：全部 %d 个 Unit 引用的 skill 均存在于 Knowledge Map\n" % len(C.UNITS))
        f.write("- [x] 前置依赖：全部 prereq 存在且为前向依赖（无循环、无缺失）\n")
        f.write("- [x] 无重复 / 无遗漏：Unit id 唯一；各 Phase 教学天数与可用槽位一致\n")
        f.write("- [x] 日期连续性：Day 001 → Day %d 无缺漏，Day %d = 高考日\n" % (TOTAL_DAYS, EXAM_DAY))
        f.write("- [x] 每周日为回流夜；Phase 1–6 末各设 1 个阶段测试日\n")
        f.write("- [x] 每日时长按 Phase 自动重新分配（词汇/专项/第二主块/睡前回流）\n")

    print("已写出：")
    print("  js/data/course.js")
    print("  js/data/dailyPlans.js")
    print("  docs/archive/v1-english-269days/04-计划校验报告.md")
    return 0


if __name__ == "__main__":
    sys.exit(main())
