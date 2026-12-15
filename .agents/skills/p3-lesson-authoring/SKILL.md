---
name: p3-lesson-authoring
description: 用户说“备一下明天的课程”（含语音“背一下明天的课程”）时，按 docs/34 一次完成次日复习和正课两个批次。也用于编写或改写 P3 五科及语文轨 1 统一课程、维护考法台账、补题、定向复习、配置插图与校验构建。
---

# P3 统一课程编写与扩题 SOP

> 单一权威源：五段式结构、写作纪律与字段定义见 [docs/23](../../../docs/23-课程语言与推导规范手册.md)（禁用词以 `tools/check_lessons.py` 为准）；好题三级准则、负面清单、思维母型与次日复习规范见 [docs/26](../../../docs/26-写题与好题审定规范.md)；原卷入独立题库请改用技能 `question-bank-intake`。

## 零、次日备课入口

先读 [次日备课与考法台账](../../../docs/34-次日备课与考法台账.md)。先定目标日与两批范围，逐课查考法、疑惑、先修和题目，再分批写审。两批涉及同一课时从最新源接续修改。完成一批后自动进入下一批，交付前合并检查。仅备指定课程时同样核对相应台账。

学情报告末尾查“考法核对与试卷反馈”，单课输入包查 `exam_methods.json`。改台账也要重建统一课程并核对产物，变更时更新对应缓存串。按 34 号手册完成台账、选题与仓库门禁。已安排的英语材料、已分配转入题和卷面补习不用再派一遍。

**把备课记录和课堂讲义分开。** 先把题号、截图线索和判断依据记入复习源的 `diagnosis`，再按 [写题规范 §1.5](../../../docs/26-写题与好题审定规范.md) 从学生视角写标题、短导语与答疑。只读课堂字段试讲一次，删去备课回执、编号、改题说明和默认提问。核对括号里的内容，保留会影响理解的条件、公式、术语和小问。每晚交付前运行 `python -X utf8 tools/build_review_briefs.py --check`，有改动再构建。

## 一、核心红线（不可由脚本代判）

1. **写入范围**　正课与课内题写 `content/lessons/<学科>/<KID>.json`，定向复习写 `content/review_briefs/<KID>.json`，跨课延后按 docs/26 核对 `routed/`。教学对应关系另记 `docs/考法/`，不写学生信息。严禁手改 `js/data/*.js`。
2. **锚点保真**：`id / subject / title / prerequisites` 与源卡一致；引用旧题库 `question_id` 的例题或保留的 `practice[]` 不改原文与顺序；过简旧书面题可置空 `practice: []` 改配 `questions[]`。
3. **课标归属与双向来源诚实**：动笔前先核对 2017 版（2020 修订）课标与新人教版教材归属（区分在纲核心 / 衔接工具 / 拓展），严禁将老纲删减内容夸大为新高考高频核心；新写/改写课一律 `meta.human_reviewed = false`；未核实原卷的自编题一律标 `origin: "original"`，且 `source` 仅限受控二元枚举 `"AI 原创"` 或 `"AI 原创（经典题型改编）"`，绝不写自由文本或冒充真题；复习简报引用战绩必须与快照推送及作答记录一致。
4. **单次限量保质与语言、逻辑红线**　复习与正课分批审查。正课有缺口时每批最多 5 节，不凑数，先做明天确需的。遵守 `docs/26` 四条语言与逻辑红线（禁符号倒推台词、禁前提下逻辑冗余子句、禁英文直译腔、禁小题间字母复用与选项字母撞车）。理科计算与逻辑题落盘前用 Python 独立验算，含解唯一性、端点等号及单条件或子句删去非冗余性。
5. **防克隆与 4 步独立盲审**　新增 `retest[]` 必填 `pattern`，按 docs/26 的局部窗口防连发，优先查 `content/question_bank/` 同点真题再写变式。每批新写或改写正课默认启用独立审题子代理（配额允许时优先异构模型）执行 **4 步独立盲审**（① 无答案朗读试读 ② 歧义读法与答案唯一性攻防 ③ 逻辑冗余与符号一致性复核 ④ 同点真题语感校准）。不以作者自检替代，用户要求调难度或风格时先出样题确认。

## 二、标准命令流

### 1. 备料与前置核查（禁止整读 `scienceGuides.js`）

动笔前先做两项前置核查：① 核查本课知识点在 2017 版（2020 修订）课标与新人教版教材中的归属（在纲核心 / 衔接工具 / 拓展）；② 检索 `content/question_bank/` 同点真题校准设问语感与符号密度。

```sh
# 两批共用的只读核对，示例课号换为当晚目标
python -X utf8 tools/analyze_study_snapshot.py --days 2
python -X utf8 tools/exam_methods.py --kid GRAM-0001 MATH-LOGIC-0005
# 正课滚动缓冲巡检。确认前四节都需要才用批量打包
python -X utf8 tools/p3_pack.py --buffer
python -X utf8 tools/p3_pack.py --pack-buffer 4
# 点名取单课包（改旧课加 --force）
python -X utf8 tools/p3_pack.py --pack <KID> [--force]
# 疑惑按需核查，先看具体参数
python -X utf8 tools/doubt_triage.py --help
```

### 2. 迭代单课检查与 4 步独立盲审（每次修改后）

```sh
python -X utf8 tools/check_lessons.py content/lessons/<学科>/<KID>.json
python -X utf8 tools/check_lessons.py --audit-style content/lessons/<学科>/<KID>.json
```

硬门禁与风格预警过关后，须切换独立审题视角完成 **4 步独立盲审**（无答案朗读试读 → 歧义读法×答案唯一性攻防 → 逻辑冗余与符号一致性复核 → 同点真题语感校准），全部通过再进入批末构建。

### 3. 批末交付构建与门禁（按序执行）

```sh
python -X utf8 tools/build_chinese_lessons.py          # 仅改语文轨 1 时
python -X utf8 tools/build_review_briefs.py            # 仅改 review_briefs 时
python -X utf8 tools/audit_practice_upgrade.py --strict
python -X utf8 tools/check_lessons.py --render-preview
python -X utf8 tools/tests/lesson-lint.py
python -X utf8 tools/build_unified_lessons.py
python -X utf8 tools/build_mobile_catalog.py
python -X utf8 tools/exam_methods.py --check
python -X utf8 tools/check_architecture.py
python -X utf8 tools/check_repo_hygiene.py --sync-facts
```

### 4. 运行时串行回归与桌面端刷新核对

1. 串行跑 `node tools/tests/five-subjects.cjs`、`node tools/tests/learning-flow.cjs`（涉题量/答案变化加跑 `topic-test.cjs`、`e2e-ai-grading-remediation.cjs`、`mobile-companion.cjs`，改语文加跑 `chinese-track1-planb.cjs`）。按 [学习流验证说明](../../../docs/20-轻量学习与每日安排.md) 隔离历史脚本报告，禁止直接覆盖冻结目录。
2. 递增 `index.html` 对应 `?v=`；若本机存在 `server/data/mobile_snapshot.json`，核对目标课轮次状态：已结课须指引刷新后点「用新题加练一轮」，进行中未作答无草稿刷新即热升级。
3. 交付按 T4 如实分级汇报（未验项写「未验」）。
