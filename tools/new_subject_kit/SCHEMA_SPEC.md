# 高考学科知识库 Schema 规范说明

本文档定义了「高考 AI 学习系统」通用的知识库数据规范。新学科（如物理、数学、化学）的知识库生成需严格遵守本规范，以便直接导入系统并与复习队列、做题系统无缝打通。

## 1. 字段说明表

| 字段名 | 类型 | 必填 | 物理学科释义与填写规范 |
| :--- | :--- | :---: | :--- |
| `id` | string | 是 | 唯一全局ID。规范：`学科前缀-模块代码-4位编号`，如 `PHY-MECH-0001` |
| `subject` | string | 是 | 学科代码（小写）：`physics`, `math`, `chemistry` |
| `module` | string | 是 | 单字符大写模块编号（`A` ~ `G`） |
| `kb` | string | 是 | 知识库分类英文标识，如 `mechanics`, `electromagnetism` |
| `nameCn` | string | 是 | 知识点/物理规律/经典模型中文名 |
| `level` | number | 是 | 难度认知层级：`1`（概念识记/公式）, `2`（综合运用/分析）, `3`（压轴综合/多模型） |
| `importance` | string | 是 | 重要程度：`must`（必考核心）, `high`（高频主干）, `normal`（常考） |
| `prereq` | array | 否 | 前置知识点 ID 列表（必须先学完才能学本卡） |
| `unitIds` | array | 是 | 对应单元ID列表，如 `["U-PHY-001"]` |
| `what` | string | 是 | 物理概念本质、物理定律内容、矢量/标量特征定义 |
| `why` | string | 是 | 为什么重要：在高考中的分值、大题地位、解题优势 |
| `rules` | array | 是 | 核心定律/判定规则列表。数学公式统一用 LaTeX：`$F=ma$` |
| `conditions` | array | 是 | **极其关键**：适用条件、成立边界与临界状态 |
| `formula` | string | 是 | 核心方程/解题公式（LaTeX 表达） |
| `positives` | array | 是 | 正确分析与列式正例 |
| `negatives` | array | 是 | 典型错误受力/错误列式反例 |
| `examples` | array | 是 | 典型例题与解题过程（包含 title, process, analysis） |
| `examHow` | array | 是 | 高考常见考法（选择题形式、解答题第几问考点） |
| `examTraps` | array | 是 | 高考命题高频陷阱与误导点 |
| `pitfalls` | array | 是 | 学生常见思维盲区与概念混淆 |
| `vsSimilar` | array | 否 | 相似模型对比（包含 name 与 diff） |
| `typicalErrors`| array | 是 | 典型错误对比，格式：`错误列式 → 正确列式（原因）` |
| `trainItems` | array | 是 | 专项训练动作清单 |
| `testItems` | array | 是 | 验收检测标准清单 |
| `mastery` | string | 是 | 具体的掌握判定标准 |
| `related` | array | 否 | 关联知识点 ID 列表 |
| `reviewRule` | string | 是 | 固定填写：`进入复习队列，按 0/1/3/7/14/30/60 天间隔复习。` |
| `topic` | string | 是 | 所属专题/章节名称 |

## 2. 数学公式（LaTeX）规范
- 行内公式：必须使用单个美元符号包裹，如 `$v = v_0 + at$`
- 分式：`\frac{a}{b}`
- 下标：`v_0`，上标：`t^2`
- 希腊字母：`\mu`, `\theta`, `\Delta` 等
- 矢量与加和：`\sum F`, `\vec{F}`
- 在 JSON 字符串中，反斜杠必须转义为双反斜杠：`\\frac`，`\\Delta`。
