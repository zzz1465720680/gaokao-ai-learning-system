# 高考英语核心知识库 · 数据规范（Knowledge Base Schema）

本文件是知识库条目的**唯一格式约定**。所有模块的 JSON 文件必须严格遵守。

## 0. 目标

区分两件东西：

- **Knowledge Map（知识地图）**：只有层级和名称，例如 `Grammar → Non-finite Verbs → Infinitive`。已存在于 `js/data/course.js`。
- **Knowledge Base（知识库）**：**可真正用于教学的知识卡片**，回答：这个知识点是什么、为什么重要、学生要掌握什么、核心规则、例句与分析、常见错误、高考怎么考、怎么练、怎么测、怎么复习、掌握标准、和谁相关。

知识库通过 **Knowledge ID** 与 Master Plan / Daily Plan / 错题 / Review / 测试 / 能力评分关联。

## 1. Knowledge ID 规则

| 模块 | 前缀 | 号段 |
|---|---|---|
| A 词汇 | `VOC` | `VOC-0001` 起 |
| B 语法 | `GRAM` | `GRAM-0001` 起（非谓语用 `GRAM-0101`–`GRAM-0199`） |
| C 阅读 | `READ` | `READ-0001` 起 |
| D 完形 | `CLOZE` | `CLOZE-0001` 起 |
| E 语法填空 | `FILL` | `FILL-0001` 起 |
| F 写作 | `WRITE` | `WRITE-0001` 起 |
| G 听力 | `LISTEN` | `LISTEN-0001` 起 |
| H 考试策略 | `STRAT` | `STRAT-0001` 起 |

- ID 全局唯一，**四位数字，从 0001 连续编号**，不得跳号或复用。
- **禁止**「一个大章节 = 一个知识点」。例：`非谓语动词` 必须拆成 `GRAM-0101 非谓语动词总览`、`GRAM-0102 不定式作主语` …… 一个个独立 ID。

## 2. 通用字段（**所有**条目必填，除非标注"可为空"）

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | string | Knowledge ID，如 `GRAM-0109` |
| `module` | string | `A`–`H` 之一 |
| `kb` | string | `vocabulary` / `grammar` / `reading` / `cloze` / `filling` / `writing` / `listening` / `strategy` |
| `nameCn` | string | 中文知识点名称（要具体，如"过去分词作状语"，不要写"非谓语"） |
| `nameEn` | string | 英文名称，可为 `""` |
| `level` | int | 1=基础 2=核心 3=进阶 4=拔高 |
| `importance` | string | `must`（★★★必备）/ `high`（★★常考）/ `normal`（★低频） |
| `prereq` | string[] | 前置知识点的 **Knowledge ID**，没有就 `[]`。必须指向本知识库中真实存在的条目 |
| `skillIds` | string[] | **必须**取自 `bind_<模块>.json` 的 `skillIds[].id`，至少 1 个。这是与 Knowledge Map 的绑定 |
| `unitIds` | string[] | **必须**取自 `bind_<模块>.json` 的 `allUnits[].id`（可跨模块），至少 1 个。这是与 Master Plan / Daily Plan 的绑定 |
| `what` | string | 这个知识点**是什么**（定义，1–3 句） |
| `why` | string | **为什么重要 / 为什么是高考重点**（要联系新课标 I 卷实际考法） |
| `rules` | string[] | 核心规则，≥2 条。每条是一个可执行的判断规则 |
| `conditions` | string[] | 使用条件 / 识别条件（"看到什么用它"），≥1 条 |
| `formula` | string | 结构公式或判断流程，可为 `""`。例：`状语位置 + 逻辑主语被动 → done` |
| `positives` | string[] | 正例（正确用法），≥1 条 |
| `negatives` | string[] | 反例（错误用法），≥1 条 |
| `examples` | object[] | 例句，**≥2 条**，每条 `{"en": "英文句", "zh": "中文翻译", "analysis": "句子分析/为什么这样用"}` |
| `examHow` | string[] | 高考常见考法（在哪个题型、以什么形式出现），≥2 条 |
| `examTraps` | string[] | 高考常见陷阱 / 命题人怎么设坑，≥2 条 |
| `pitfalls` | string[] | 易错点，≥2 条 |
| `vsSimilar` | object[] | 与相似知识点的区别，≥1 条，每条 `{"name": "对比对象", "diff": "区别在哪、怎么快速分辨"}` |
| `typicalErrors` | string[] | 典型错误（写成"错误句 → 改正 + 原因"的形式），≥2 条 |
| `trainItems` | string[] | **训练题**，≥3 条。要具体到可直接练（可给题干要点 + 要求） |
| `testItems` | string[] | **检测题**，≥2 条。用于判定是否达标 |
| `mastery` | string | **掌握标准**（可观测、可判定），如"10 题正确率 ≥80%，且能口述三选一流程" |
| `related` | string[] | 关联知识点（Knowledge ID），≥1 条 |
| `reviewRule` | string | 复习规则，如"进入复习队列，0/1/3/7/14/30/60；连续 2 次错误转 REINFORCEMENT" |

### 2.1 词汇条目的额外必填字段（`kb = vocabulary`）

| 字段 | 类型 | 说明 |
|---|---|---|
| `word` | string | 单词或短语 |
| `pos` | string | 词性，如 `v.` / `n.` / `adj.` |
| `phonetic` | string | 音标，可为 `""` |
| `meaningCn` | string | 核心中文释义 |
| `meaningEn` | string | 英文释义，可为 `""` |
| `examMeaning` | string | 高考常见释义/语境 |
| `unfamiliarMeaning` | string | 熟词生义（没有就 `""`） |
| `collocations` | string[] | 常见搭配，≥2 条 |
| `phrases` | string[] | 固定短语 |
| `derivatives` | string[] | 派生词 |
| `synonyms` | string[] | 同义词 |
| `antonyms` | string[] | 反义词 |
| `forms` | string | 常见词形变化 |
| `contexts` | string[] | 高考语境示例 |
| `confusables` | string[] | 易混淆词及区别 |
| `difficulty` | string | `Basic` / `Intermediate` / `Advanced` |
| `frequency` | string | 出现频率，无可靠数据填 `""`（**禁止编造**） |
| `theme` | string | 所属主题，如"环境 / 科技 / 校园" |
| `relatedGrammar` | string[] | 关联语法（Knowledge ID） |
| `relatedReadingSkill` | string[] | 关联阅读技能（Knowledge ID） |

### 2.2 写作条目的额外必填字段（`kb = writing`）

| 字段 | 类型 | 说明 |
|---|---|---|
| `genre` | string | 文体/板块，如 `建议信` / `通知` / `读后续写·情节设计` |
| `tiers` | object | **三级进阶体系**：`{"basic": ["基础表达"], "qualified": ["合格表达"], "excellent": ["优秀表达"]}`，每级 ≥1 条 |

### 2.3 听力 / 阅读 / 完形 / 语法填空

用通用字段即可；`formula` 放"解题步骤"，`examHow` 放"高考怎么考"。

## 3. 覆盖要求（校验会检查）

1. 每个条目的 `skillIds` 必须来自 `bind_<模块>.json`。
2. `bind_<模块>.json` 里列出的**每一个 skill id 至少被本模块知识库中 1 个条目引用**（覆盖率 100%）。
3. 每个条目的 `unitIds` 必须来自 `allUnits`。
4. `prereq` 与 `related` 只能引用**本知识库中真实存在的 Knowledge ID**（跨模块可以，但要确认该 ID 存在）。
5. 同一模块内 `related` 与 `prereq` 引用的 ID 必须小于等于自己的编号，或指向其他模块——避免形成环；**不要**让 `prereq` 指向编号更大的条目，除非确实需要且不构成环。

## 4. 完整示例（语法，照此格式）

```json
{
  "id": "GRAM-0110",
  "module": "B",
  "kb": "grammar",
  "nameCn": "过去分词作状语",
  "nameEn": "Past Participle as Adverbial",
  "level": 3,
  "importance": "must",
  "prereq": ["GRAM-0101"],
  "skillIds": ["B3.3.1", "B3.4.1"],
  "unitIds": ["B-003", "E-002"],
  "what": "用过去分词（短语）在句中作状语，表示与主句主语构成被动或完成关系的动作或状态。",
  "why": "新课标 I 卷语法填空每年必考非谓语，状语位置的空格常年占比最高；同时是读后续写句式升级的关键手段。",
  "rules": [
    "句中已有谓语动词时，状语位置不能再填谓语形式。",
    "逻辑主语与分词是被动关系（被……）或动作已完成，用 done。",
    "逻辑主语与分词是主动关系且动作与谓语同时进行，用 doing。",
    "表目的或将来，用 to do。"
  ],
  "conditions": ["空格在句首或句尾、有逗号与主句隔开", "括号给出动词原形且句中已有谓语"],
  "formula": "状语位置 + 逻辑主语被动/完成 → done；主动且同时 → doing；目的/将来 → to do",
  "positives": ["Seen from the hill, the town looks like a painting.", "Deeply moved, she thanked him again and again."],
  "negatives": ["Seeing from the hill, the town looks like a painting.", "Moved deeply, the story made her cry."],
  "examples": [
    { "en": "Seen from the hill, the town looks like a painting.", "zh": "从山上看，小镇像一幅画。", "analysis": "逻辑主语是 the town，镇"被看"，故用过去分词 Seen；这不是谓语，主句谓语是 looks。" },
    { "en": "Faced with the difficulty, he refused to give up.", "zh": "面对困难，他拒绝放弃。", "analysis": "be faced with 为固定搭配，逻辑主语 he 与 face 是被动关系，用 Faced。" }
  ],
  "examHow": ["语法填空：句首或句尾状语位置，括号给动词", "读后续写：分词作状语合并两个短句，提升句式分"],
  "examTraps": ["空格前有逗号就误填谓语形式（一句两谓语）", "把被动关系误判为主动，错填 doing"],
  "pitfalls": ["分词悬垂：分词逻辑主语与主句主语不一致", "与不定式作目的状语混淆"],
  "vsSimilar": [{ "name": "现在分词作状语", "diff": "主动且与谓语同时进行用 doing；被动或完成用 done。检验办法：把状语还原成从句，看主语与动词是主动还是被动。" }],
  "typicalErrors": ["Seeing from the hill, the town looks like a painting. → Seen（town 被看）", "Moved deeply, the story made her cry. → 悬垂，改为 Moved deeply, she cried."],
  "trainItems": ["真题风格语法填空 10 空专项：判 done/doing/to do", "把 5 个含 when 状语从句的句子改写为分词作状语", "读后续写练习：用 3 处分词作状语改写一段动作描写"],
  "testItems": ["限时 10 题：非谓语状语位置全部正确", "口述三选一判断流程并各举 1 例"],
  "mastery": "10 题正确率 ≥80%，能对任一状语位置空说明"为什么用 done 而不是 doing"，且读后续写中至少正确使用 2 处。",
  "related": ["GRAM-0109", "GRAM-0101"],
  "reviewRule": "进入复习队列，按 0/1/3/7/14/30/60 天；连续 2 次错误 → REINFORCEMENT 强化训练。"
}
```

## 5. 完整示例（词汇）

```json
{
  "id": "VOC-0001",
  "module": "A",
  "kb": "vocabulary",
  "nameCn": "abandon",
  "nameEn": "abandon",
  "level": 2,
  "importance": "high",
  "prereq": [],
  "skillIds": ["A1.1.1"],
  "unitIds": ["P0-003", "T-018"],
  "what": "动词，意为"放弃、抛弃"，指彻底放弃某种行为、计划或尝试。",
  "why": "高考完形与阅读高频动词，完形中常作为情感线索（"从打算放弃到坚持"）的关键词。",
  "rules": ["及物动词，后接名词或动名词：abandon doing sth.", "与 give up 语义接近，但 abandon 更强调"彻底、永久"。"],
  "conditions": ["完形中与 plan / hope / attempt / attempt 等词同现"],
  "formula": "abandon + n. / abandon doing",
  "positives": ["They abandoned the plan because of the storm.", "He never abandoned hope of finding his brother."],
  "negatives": ["They abandoned to carry out the plan.", "He abandoned to hope."],
  "examples": [
    { "en": "The crew had to abandon the sinking ship.", "zh": "船员们不得不弃船逃生。", "analysis": "abandon 后直接接宾语 the ship，表彻底离开、抛弃。" },
    { "en": "She abandoned her attempt to break the record.", "zh": "她放弃了打破纪录的尝试。", "analysis": "abandon + 名词 attempt；若换成动名词则用 abandon trying，不能接 to do。" }
  ],
  "examHow": ["完形填空动词题：与 give up / quit 辨析", "阅读理解词义猜测题的考查对象"],
  "examTraps": ["误接不定式 to do", "与 abundant（丰富的）形近混淆"],
  "pitfalls": ["拼写漏结尾 -on", "把形容词 abundant 当动词用"],
  "vsSimilar": [{ "name": "give up", "diff": "give up 更口语、可指放弃习惯；abandon 更正式，强调彻底永久放弃，且 abandon 可指"抛弃人/物"。" }],
  "typicalErrors": ["He abandoned to smoke. → He abandoned smoking.", "abandon 拼成 abandon 之外的形式，如 abandonned → abandoned"],
  "trainItems": ["用 abandon 造 3 句（分别接名词、动名词、人）", "辨析 6 题：abandon / give up / quit / desert", "在完形中标注 abandon 所在句的情感方向"],
  "testItems": ["完形 1 篇：正确选出 abandon 并说明线索", "默写 abandon 的 3 种搭配"],
  "mastery": "能在语境中正确理解并主动使用 abandon，搭配题正确率 ≥80%。",
  "related": ["VOC-0002"],
  "reviewRule": "进入复习队列，按 0/1/3/7/14/30/60 天；连续 2 次错误 → 强化。",
  "word": "abandon",
  "pos": "v.",
  "phonetic": "/əˈbændən/",
  "meaningCn": "放弃；抛弃",
  "meaningEn": "to leave or give up completely",
  "examMeaning": "放弃某种行为 / 计划 / 尝试；抛弃",
  "unfamiliarMeaning": "",
  "collocations": ["abandon a plan", "abandon hope", "abandon an attempt", "abandon oneself to"],
  "phrases": ["abandon oneself to despair 陷入绝望"],
  "derivatives": ["abandoned adj. 被抛弃的", "abandonment n. 抛弃"],
  "synonyms": ["give up", "quit", "desert", "forsake"],
  "antonyms": ["continue", "maintain", "persist in"],
  "forms": "abandon – abandoned – abandoned – abandoning",
  "contexts": ["完形叙事：主人公一度想放弃梦想", "阅读：公司放弃某项计划"],
  "confusables": ["abundant adj. 丰富的（形近，词性不同）", "abandoned adj. 被遗弃的（形容词，不接宾语）"],
  "difficulty": "Intermediate",
  "frequency": "",
  "theme": "行为与态度",
  "relatedGrammar": ["GRAM-0105"],
  "relatedReadingSkill": ["READ-0001"]
}
```

## 6. 输出要求

- 每个模块一个 JSON 文件：`tools/kb/<name>.json`（UTF-8，`ensure_ascii=False`，缩进 1）。
- 顶层就是**数组**，不要把数组包在对象里。
- 写完后**必须用 Python 校验一次**：
  ```bash
  python -c "import json;d=json.load(open('tools/kb/xxx.json',encoding='utf-8'));print(len(d))"
  ```
- 语言：中文讲解 + 英文例句。术语准确，例子要真实可用。
- **禁止编造**：不要编造真题年份、题号、官方数据、频率数字。无法确认的一律留空或写"需核对"。例句可用真题风格的自拟句。
