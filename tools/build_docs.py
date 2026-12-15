# -*- coding: utf-8 -*-
"""
build_docs.py — 从 curriculum.py + 生成的 Daily Plan 导出人读文档。

输出（docs/，均为旧版「英语单科 269 天」备考计划的历史文档）：
  01-考点研究.md       考试结构与来源（Evidence）
  02-知识地图.md       Knowledge Map 全树
  03-MasterPlan-v1.0.md Master Plan：阶段 / Unit / 日程节奏 / 里程碑 / 原则
  05-每日计划明细.md     Day 001 → Day 269 完整 Daily Plan（人读版）

当前处于 P3（内容批量改写），这组文档已不用于 P3 排程或课程内容写作；
每份生成文档在 H1 标题后统一插入 LEGACY_269_BANNER 范围说明。
现行系统与课程改造以 docs/22、docs/23 为准，但知识卡 / 考点 / 知识地图等
源数据仍按各自原有权威范围参考使用，并非整体作废（见横幅）。

用法：python tools/build_docs.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import curriculum as C  # noqa: E402
import build_plan as B  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, "docs", "archive", "v1-english-269days")

MOD_NAME = {m["id"]: m["nameCn"] for m in C.MODULES}

# 旧「英语单科 269 天」计划的范围横幅：插入在每份生成文档的 H1 之后。
# 当前为 P3（内容批量改写），这套计划不用于 P3 排程与内容写作；但 02 知识地图
# 等知识卡源数据仍按各自原有权威范围参考，不能据此把整组文档判为无用。
LEGACY_269_BANNER = (
    "> **历史范围说明**：本文件属于旧版「英语单科 269 天」备考计划（Day 001 → "
    "Day 269）的历史文档。当前已进入 P3（内容批量改写），该计划**不用于 P3 排程或"
    "课程内容写作**；现行系统与课程改造以 `docs/22`、`docs/23` 为准。但本文件所含"
    "知识卡 / 考点 / 知识地图等源数据仍按各自原有权威范围参考使用，并非整体作废。"
)


def with_banner(text):
    """在生成文档的 H1 标题行之后插入统一横幅；找不到 H1 则原样返回。"""
    lines = text.split("\n")
    for i, line in enumerate(lines):
        if line.startswith("# "):
            lines[i + 1:i + 1] = ["", LEGACY_269_BANNER]
            return "\n".join(lines)
    return text


def w(name, text):
    text = with_banner(text)
    # 显式固定为 LF：Windows 下 open 默认会把 \n 转成 \r\n，导致整份历史文档
    # 因换行符变化被重写；保持与仓库既有 LF 一致，使差异仅限横幅一处。
    with open(os.path.join(DOCS, name), "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    print("  " + os.path.relpath(os.path.join(DOCS, name), ROOT).replace("\\", "/"))


def doc_exam():
    L = ["# 01 · 考点研究（STEP 2）", "",
         "> 原则：重要考试信息必须注明来源与年份；无法确认的一律标 UNVERIFIED，不猜测。", "",
         "## 一、基本信息", "",
         "| 项目 | 内容 | 来源 |", "|---|---|---|",
         "| 试卷 | %s | [E1][E2] |" % C.SYSTEM["paper"],
         "| 地区 / 模式 | %s · %s | [E1] |" % (C.SYSTEM["province"], C.SYSTEM["examMode"]),
         "| 总分 / 时长 | %d 分 / %d 分钟 | [E1] 试卷本体核验 |" % (C.SYSTEM["totalScore"], C.SYSTEM["durationMin"]),
         "| 高考时间 | %s | [E2] |" % C.SYSTEM["examTime"],
         "| 现状 → 目标 | 95 → 120 分 | [E3] + 用户确认 |",
         "| 起点 | Day 001 = %s | 用户确认 |" % C.SYSTEM["dayOne"],
         "", "## 二、试卷结构与分值", "",
         "| 部分 | 小节 | 题量 | 每题分 | 分值 | 模块 | 依据 |", "|---|---|---|---|---|---|---|"]
    total = 0
    for e in C.EXAM_STRUCTURE:
        total += e["score"]
        L.append("| %s | %s | %d | %s | **%s** | %s | %s |" %
                 (e["part"], e["section"], e["items"], e["perItem"], e["score"], MOD_NAME[e["module"]], e["evidence"]))
    L.append("| **合计** | | | | **%s** | | |" % (int(total) if float(total).is_integer() else total))
    L += ["", "> 2027 年是否有政策性变化（官方文件）：**UNVERIFIED** —— 本机无法联网核实官方文件。"
              "若官方发布新政，按 Level 4 变更流程调整 Master Plan，并提升版本号。", "",
          "## 三、来源登记", "",
          "| ID | 标题 | 日期 | 地区 | 主题 | 适用 | 备注 |", "|---|---|---|---|---|---|---|"]
    for s in C.SOURCES:
        L.append("| %s | %s | %s | %s | %s | %s | %s |" %
                 (s["id"], s["title"], s["date"], s["region"], s["topic"],
                  "✔" if s["applicable"] else "UNVERIFIED", s["note"]))
    L += ["", "## 四、95 分典型失分诊断（为什么这样排课）", "",
          "1. **词汇不牢是第一瓶颈**：3500 词掌握率不足 → 直接压住阅读（50 分）、完形（15 分）与续写表达。",
          "2. **完形错 6–8/15**：不是语感差，而是没有「找线索」的纪律 → 线索体系专章。",
          "3. **读后续写 12–15/25**：情节跑偏、描写干瘪、时态错误 → 五步情节链 + 动作/情感专项。",
          "4. **语法填空与应用文是规律题**：性价比最高，应先吃满（12+/15、11+/15）。",
          "5. **听力与投入成正比**：每天保持即可稳定到 24+/30。", ""]
    return "\n".join(L)


def doc_km():
    L = ["# 02 · 知识地图（Knowledge Map，STEP 3）", "",
         "结构：**Module → Category → Topic → Skill → Sub-skill**", "",
         "| 模块 | 名称 | 权重 |", "|---|---|---|"]
    for m in C.MODULES:
        node = C.KNOWLEDGE_MAP.get(m["id"], {})
        L.append("| %s | %s / %s | %s%% |" % (m["id"], m["nameCn"], m["name"], int(node.get("weight", 0) * 100)))
    L.append("")
    for m in C.MODULES:
        node = C.KNOWLEDGE_MAP.get(m["id"])
        if not node:
            continue
        L.append("## %s · %s（%s）" % (m["id"], m["nameCn"], m["name"]))
        L.append("")
        for cat in node["categories"]:
            L.append("### %s %s" % (cat["id"], cat["nameCn"]))
            L.append("")
            for tp in cat["topics"]:
                L.append("**%s %s**" % (tp["id"], tp["nameCn"]))
                L.append("")
                for sk in tp["skills"]:
                    L.append("- `%s` %s" % (sk["id"], sk["nameCn"]))
                    for sub in sk["subskills"]:
                        L.append("  - %s" % sub)
                L.append("")
    L += ["## 知识点掌握状态（§33）", "",
          "| 状态 | 含义 |", "|---|---|"]
    for a, b in C.MASTERY_STATES:
        L.append("| `%s` | %s |" % (a, b))
    L += ["", "状态根据数据自动变化；网页 Knowledge Map 页可手动修正。", ""]
    L += ["## 错误类型（§12）", "", "| ID | 类型 |", "|---|---|"]
    for a, b in C.ERROR_TYPES:
        L.append("| `%s` | %s |" % (a, b))
    return "\n".join(L + [""])


def doc_master(days):
    L = ["# 03 · Master Plan v%s（STEP 4–5）" % C.SYSTEM["masterPlanVersion"], "",
         "> **第一原则：Master Plan 优先级最高。** 建立后不允许随意推翻。",
         "> 已完成的内容不删除；已掌握的内容不重复大量安排；未来课程不每天随机变化；课程顺序不无理由改变。", "",
         "## 一、总览", "",
         "| 项目 | 内容 |", "|---|---|",
         "| 起点 | Day 001 = %s |" % C.SYSTEM["dayOne"],
         "| 终点 | Day %d = %s（高考） |" % (B.TOTAL_DAYS, C.SYSTEM["examDate"]),
         "| 总天数 | %d 天 |" % B.TOTAL_DAYS,
         "| 每日投入 | 300 分钟（5 小时），每周 6 天教学 + 1 天回流 |",
         "| 单元数 | %d 个 Unit |" % len(C.UNITS),
         "", "## 二、阶段（Phase）", "",
         "| Phase | 名称 | 周次 | 天 | 目标 | 检测 | 通过标准 | 补救机制 |",
         "|---|---|---|---|---|---|---|---|"]
    for p in C.PHASES:
        L.append("| %d | %s | %s | %s | %s | %s | %s | %s |" %
                 (p["id"], p["nameCn"], p["weeks"], p["days"], p["goal"],
                  p["assessment"], p["passing"], p["remediation"]))
    L += ["", "## 三、课程单元（Unit）与依赖关系（§8）", ""]
    for p in C.PHASES:
        us = [u for u in C.UNITS if u["phase"] == p["id"]]
        if not us:
            continue
        L += ["### Phase %d · %s" % (p["id"], p["nameCn"]), "",
              "| Unit ID | 名称 | 模块 | 天数 | 难度 | 前置 | 学习目标 | 检测 |",
              "|---|---|---|---|---|---|---|---|"]
        for u in us:
            L.append("| `%s` | %s | %s | %d | %s | %s | %s | %s（%s） |" %
                     (u["id"], u["nameCn"], MOD_NAME[u["module"]], u["days"], u["difficulty"],
                      "、".join(u["prereq"]) or "—", u["objective"],
                      u["assessment"][0], u["assessment"][1]))
        L.append("")
    L += ["## 四、每日固定四块（按阶段自动调整，§10）", "",
          "| Phase | 词汇打卡 | 专项主块 | 第二主块 | 睡前回流 | 合计 |", "|---|---|---|---|---|---|"]
    for ph in sorted(C.PHASE_TIME):
        t = C.PHASE_TIME[ph]
        L.append("| %d | %d | %d | %d | %d | %d |" %
                 (ph, t["vocab"], t["main"], t["second"], t["evening"],
                  t["vocab"] + t["main"] + t["second"] + t["evening"]))
    L += ["", "第二主块：精读与听力隔日轮换；睡前回流：错题整理 + 手册考点回看 + 背诵素材本。", "",
          "## 五、词汇轮次", "", "| 轮次 | 周次 | 安排 |", "|---|---|---|"]
    for v in C.VOCAB_ROUNDS:
        L.append("| 第 %d 轮 | %s | %s |" % (v["round"], v["weeks"], v["desc"]))
    L += ["", "## 六、间隔复习引擎（§11）", "",
          "默认间隔：**%s 天**。不死板：掌握 → 延长；不稳定 → 保持；错误 → 缩短；连续错误 → REINFORCEMENT 强化。"
          % " / ".join(str(x) for x in C.REVIEW_INTERVALS), "",
          "## 七、阶段里程碑", "",
          "| 里程碑 | Phase | 日期 | Day | 客观题 /110 | 写作 /40 | 总分预期 |", "|---|---|---|---|---|---|---|"]
    for m in C.MILESTONES:
        L.append("| %s | %d | %s | %d | ≥%d | ≥%d | ≈%d |" %
                 (m["id"], m["phase"], m["date"], m["day"], m["objective"], m["writing"], m["total"]))
    L += ["| 高考 | — | 2027-06-08 | 269 | 100+ | 31+ | 冲 130 |", "",
          "允许 ±3 分浮动；连续两个里程碑未达标 → 弱项模块每日加 30 分钟（从精读块调拨）。", "",
          "## 八、调整分级（§21）与变更日志（§22）", "",
          "| Level | 范围 |", "|---|---|",
          "| 1 | 当天任务调整（无需改变 Master Plan） |",
          "| 2 | 未来 7 天局部调整（记录原因） |",
          "| 3 | 阶段内部调整（需生成变更记录） |",
          "| 4 | Master Plan 重大调整（必须说明为什么必须调整，版本 v1.0 → v1.1） |",
          "", "## 九、产品原则（§41）", "",
          "| 优先级 | 说明 |", "|---|---|",
          "| 长期规划 > 每日计划 | 先有 Master Plan，再有 Daily Plan |",
          "| Master Plan > AI 临时建议 | AI 不得随意推翻 |",
          "| 学习效果 > 完成任务数量 | 看能力曲线，不只看打卡 |",
          "| 能力提升 > 打卡数量 | Progress 页看的是能力变化 |",
          "| 错题分析 > 单纯刷题 | 错误模式识别驱动加练 |",
          "| 知识掌握 > 学习时长 | 掌握状态与 Confidence |",
          "| 数据驱动 > 主观猜测 | 评分必须有数据来源 |",
          "| 稳定迭代 > 每天推翻重来 | 调整必须分级并留痕 |", ""]
    return "\n".join(L)


def doc_daily(days):
    L = ["# 05 · 完整 Daily Plan（Day 001 → Day %d）" % len(days), "",
         "每一天都属于 Master Plan 中明确的 Unit。格式：块 → 任务（分钟）。", ""]
    cur_w = None
    for d in days:
        if d["week"] != cur_w:
            cur_w = d["week"]
            theme = C.WEEK_THEMES.get(cur_w, ("—", "—"))
            L += ["", "---", "", "## W%d（Day %d–%d）· %s" %
                  (cur_w, d["day"], min(B.TOTAL_DAYS, d["day"] + 6), theme[0]),
                  "", "**本周达标线**：%s" % theme[1], ""]
        tag = []
        if d.get("isStageTest"):
            tag.append("阶段测试")
        if d.get("isReviewDay"):
            tag.append("回流夜")
        if d.get("isExam"):
            tag.append("高考")
        if d.get("isDiagnostic"):
            tag.append("诊断/初始化")
        L.append("### Day %03d · %s %s%s" % (d["day"], d["date"], d["weekday"],
                                            ("　【" + " / ".join(tag) + "】") if tag else ""))
        L.append("")
        L.append("- **Unit**：`%s` %s" % (d["unitId"], d["unitName"]))
        L.append("- **目标**：%s" % d["objective"])
        if d.get("isStageTest"):
            L.append("- **说明**：阶段测试日 —— 按通过标准判定；未达标进入 Remediation Mode（局部调整，不推翻计划）。")
        L.append("- **任务**：")
        for b in d["blocks"]:
            L.append("  - %s（%d 分钟）" % (b["name"], b["minutes"]))
            for t in b["tasks"]:
                L.append("    - [ ] %s（%dm）" % (t["text"], t["minutes"]))
        a = d.get("assessment")
        if isinstance(a, dict):
            L.append("- **检测**：%s　%s" % (a["type"], a["criteria"]))
        elif isinstance(a, (list, tuple)) and len(a) == 2:
            L.append("- **检测**：%s　%s" % (a[0], a[1]))
        L.append("- **完成标准**：%s" % d.get("completionCriteria", "—"))
        L.append("- **次日依赖**：%s" % d.get("nextDayDependency", "—"))
        L.append("")
    return "\n".join(L)


def main():
    os.makedirs(DOCS, exist_ok=True)
    days = B.build_days()
    print("生成文档：")
    w("01-考点研究.md", doc_exam())
    w("02-知识地图.md", doc_km())
    w("03-MasterPlan-v1.0.md", doc_master(days))
    w("05-每日计划明细.md", doc_daily(days))
    return 0


if __name__ == "__main__":
    sys.exit(main())
