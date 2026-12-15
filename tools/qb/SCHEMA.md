# 高考英语题库数据规范（Question Bank Schema）

本文件是题库条目的**唯一格式约定**，对应 V5 协议 §10–§21。
所有模块的题目数据（`tools/qbdata/*.py`）必须严格遵守。

## 0. 定位

| 层 | 职责 | 文件 |
|---|---|---|
| Knowledge Base | 知识内容（教什么） | `js/data/knowledgeBase.js` |
| **Question Bank** | **题目（练什么 / 考什么）** | **`js/data/questionBank.js`** |
| Source Registry | 来源登记（依据是什么） | `js/data/sources.js` |
| Coverage Matrix | 覆盖审计（够不够） | `docs/13-Coverage Matrix.md` |

题库是**独立数据层**，不得硬编码进 UI。UI 只负责展示，Daily Lesson / Question Engine 负责调用。

## 1. Question ID 规则（V5 §11）

```
Q-<DOMAIN>-<TOPIC>-<NNNNNN>
```

| 段 | 取值 | 说明 |
|---|---|---|
| `DOMAIN` | `VOC` `GRAM` `READ` `CLOZE` `FILL` `WRITE` `LISTEN` `STRAT` `COMP` | 与知识点模块前缀一致 |
| `TOPIC` | 2–7 位大写字母，取自 `tools/qb/topics.json` 的 `topic_code` | 见 §2 |
| `NNNNNN` | 6 位数字，**全局唯一**，从 `000001` 起连续编号 | 不复用、不跳号 |

示例：`Q-GRAM-REL-000001`（定语从句第 1 题）、`Q-VOC-CONF-000012`。

**规则**
- ID 一旦被学习记录（`question_attempts`）引用，**不得修改**。
- 题目废弃 → 标 `DEPRECATED`，不删除。

## 2. TOPIC 编码

由知识点的**首个 skillId** 决定，映射表由 `tools/build_qb_topics.py` 从 `tools/kb/bind_*.json` 生成，
写入 `tools/qb/topics.json`。禁止手工随意编造 TOPIC 段。

## 3. 题目必填字段（V5 §11）

| 字段 | 类型 | 说明 |
|---|---|---|
| `question_id` | string | 见 §1 |
| `question_type` | string | `MCQ` / `FILL` / `CLOZE_SET` / `WRITING` / `READING_SET` / `MATCH` / `SHORT_ANSWER` |
| `knowledge_ids` | string[] | 全部相关 Knowledge ID，**不得为空** |
| `primary_knowledge_id` | string | 主考查知识点，必须 ∈ `knowledge_ids` |
| `secondary_knowledge_ids` | string[] | 次要知识点，可为 `[]`；**上限 3 个**（V5 §14 禁止乱绑） |
| `difficulty` | int | 1–5，见 §5 |
| `purpose` | string | 见 §4 |
| `stem` | string | 题干 |
| `options` | object | 选择题为 `{"A": "...", "B": "...", ...}`；非选择题为 `{}` |
| `correct_answer` | string | 选择题为选项字母；填空为答案文本 |
| `explanation` | string | **必须解释「为什么」**，见 §6 |
| `option_explanations` | object | 逐项解析 `{"A": "...", "B": "..."}`，选择题必填 |
| `common_wrong_answers` | string[] | 常见错误答案及原因 |
| `error_types` | string[] | 错误类型标签，取自 `course.js.errorTypes` |
| `estimated_time` | int | 预计用时（秒） |
| `source_type` | string | 见 §7 |
| `source_ref` | string | `source_id`，必须存在于 `tools/kb/sources.json` |
| `verification_status` | string | `VERIFIED` / `UNVERIFIED` / `NEEDS_REVIEW` / `DEPRECATED` |
| `version` | string | 引入版本，如 `QB v1.0` |

**选填（用于质量控制与去重）**

| 字段 | 类型 | 说明 |
|---|---|---|
| `duplicate_group` | string | 同题型模板组 id，可为 `""` |
| `similarity` | number | 与组内基准题的相似度 0–1，可为 `0` |
| `tags` | string[] | 附加标签 |

## 4. purpose 枚举（V5 §15）

| 值 | 含义 | 典型难度 |
|---|---|---|
| `LEARN` | 教学例题（讲解用） | 1–2 |
| `PRACTICE` | 练习 | 2–3 |
| `REVIEW` | 复习（间隔重复） | 2–3 |
| `ASSESSMENT` | 阶段测评 | 3–4 |
| `DIAGNOSTIC` | 诊断（定位薄弱点） | 2–4 |
| `REMEDIATION` | 补救（错题变式） | 2–3 |
| `EXAM_SIMULATION` | 高考仿真 | 3–5 |

## 5. 难度体系（V5 §16）

| Level | 名称 | 判定依据 |
|---|---|---|
| 1 | 基础识别 | 单点规则、干扰项弱、词汇无负担 |
| 2 | 基础应用 | 单点规则 + 语境，需 1 步推理 |
| 3 | 标准高考能力 | 多点综合或需 2 步推理，干扰项有迷惑性 |
| 4 | 复杂应用 | 长难句 / 多知识点交叉 / 强干扰项 |
| 5 | 综合高难度 | 篇章级综合，需 3 步以上推理 |

难度**不主观拍定**：由 `tools/qb_check.py` 结合知识复杂度、句子长度、干扰项数量、推理步数复核，并预留
`student_accuracy` 字段供运行时用实际正确率动态修正。

## 6. 解析标准（V5 §12）

**禁止**「答案是 B，因为 B 正确」。

解析必须包含四要素：
1. **Correct Answer** — 正确答案及**为什么**；
2. **Knowledge** — 考查的 Knowledge ID；
3. **Option A/C/D** — 每个干扰项**为什么错**；
4. **Common Trap** — 学生容易掉进的陷阱。

## 7. source_type 枚举（V5 §18）

`OFFICIAL_PAST_EXAM` / `VERIFIED_PUBLIC_SOURCE` / `TEXTBOOK` / `AI_GENERATED` / `AI_ADAPTED` / `TEACHER_CREATED`

**红线**：AI 生成的题目**绝对不得**标为 `OFFICIAL_PAST_EXAM`。真题必须能给出
`year` / `region` / `question_number` / `source_ref`；无法验证则 `verification_status = UNVERIFIED`。

## 8. 最低覆盖标准（V5 §24）

按知识点 `importance` 分级：

| 等级 | 最低要求 |
|---|---|
| `must`（CORE） | LEARN ≥1、PRACTICE ≥3、REMEDIATION ≥1、**检测/测评 ≥1**、REVIEW ≥1、DIAGNOSTIC ≥1（合计 ≥8） |
| `high`（IMPORTANT） | PRACTICE ≥3、REVIEW ≥1、DIAGNOSTIC ≥1、**检测/测评 ≥1**（合计 ≥6） |
| `normal`（SUPPORTING） | PRACTICE ≥2、DIAGNOSTIC ≥1（合计 ≥3） |

> **口径说明**：「检测/测评」由 `ASSESSMENT`（阶段测评）或 `EXAM_SIMULATION`（高考仿真）**任一**满足。
> 两者同属总结性测量，在覆盖判定中合并计算。判定逻辑见 `tools/build_coverage.py` 的 `SATISFIED_BY`。

不平均分配：核心知识点题目更多，低频简单知识点更少（V5 §23）。

## 9. 质量控制（V5 §17）

`tools/qb_check.py` 检查：答案唯一性 / 题干完整性 / 选项合理性 / 歧义 / 解析与答案一致性 /
知识点映射 / 难度标签 / 语法错误 / 事实错误 / 多解 / 重复 / 超纲 / 语境符合度。
不合格 → `verification_status = NEEDS_REVIEW`，**不进入正式题库**。

## 10. 去重（V5 §21）

检测五类：完全重复 / 近似重复 / 伪重复（只换人名数字）/ 结构重复 / 语义重复。
输出 `duplicate_group` 与 `similarity`，并在覆盖报告中给出「题型模板数」与「题目总数」的比值。

## 11. 完整示例

```python
{
  "question_id": "Q-GRAM-REL-000001",
  "question_type": "MCQ",
  "knowledge_ids": ["GRAM-0110"],
  "primary_knowledge_id": "GRAM-0110",
  "secondary_knowledge_ids": [],
  "difficulty": 2,
  "purpose": "LEARN",
  "stem": "____ from the top of the hill, the town looks like a beautiful painting.",
  "options": {"A": "Seeing", "B": "Seen", "C": "To see", "D": "See"},
  "correct_answer": "B",
  "explanation": "逻辑主语 the town 与 see 是被动关系（镇被看），状语位置用过去分词 Seen。",
  "option_explanations": {
    "A": "Seeing 表主动，逻辑主语就成了 town，镇不能主动看，主谓逻辑不成立。",
    "B": "正确。town 被看，用过去分词表被动。",
    "C": "To see 表目的，句意不通；且不定式作状语通常不与主句逗号隔开表状态。",
    "D": "See 是谓语形式，句中已有谓语 looks，一个句子不能有两个谓语。"
  },
  "common_wrong_answers": ["A：只看到「看」就选主动形式，忽略逻辑主语是被看的一方"],
  "error_types": ["非谓语主动被动误判", "一句两谓语"],
  "estimated_time": 40,
  "source_type": "AI_GENERATED",
  "source_ref": "SR-AI1",
  "verification_status": "VERIFIED",
  "version": "QB v1.0",
  "duplicate_group": "",
  "similarity": 0
}
```
