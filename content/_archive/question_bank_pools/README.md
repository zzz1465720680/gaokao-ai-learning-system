# 题库储备池归档说明（question_bank_pools）

归档日期：2026-11-10。依据：`docs/28-题库真题重建与入库计划.md` 第 4.1 节（P0 隔离旧题）与
`docs/question_bank_source_audit.md`（逐题来源审计）。

**一句话：本目录全部是 AI 改写或来源未核实的“真题”草稿，不是真题，不得当作高考真题使用；
隔离在此只为保留数据与历史，禁止原样搬回 `content/question_bank/`。**

---

## 一、这批文件是什么

五科题库的“储备池”，条目全部为 `origin: "sourced"`，合计 **488 条**：

| 学科 | 条数 |
|---|---:|
| 物理 physics | 87 |
| 化学 chemistry | 94 |
| 生物 biology | 97 |
| 数学 math | 101 |
| 英语 english | 109 |
| **合计** | **488** |

按文件类型分四类：

- `real_exam_pool.json`：各科早年批量生成的“高考真题/模拟题”池，覆盖 2020–2024 年
  （物理/化学/生物以福建高考卷、福建校级质检及 2021 八省联考为主；数学/英语以新高考全国Ⅰ卷为主，
  另含八省/九省联考与全国Ⅱ卷等）；
- `fujian_real_papers.json`（仅物理）：福建高考物理 2021–2024 年精选池，12 条，
  与 `physics/real_exam_pool.json` 存在同题号重复；
- `legacy_sourced.json`：从 P3 课程源 JSON（`content/lessons/<学科>/*.json`）的
  `questions[]` / `retest[]` 中复制出来的 `origin: "sourced"` 条目；
- `module_sourced.json`：从题库模块文件（`content/question_bank/<学科>/<模块>.json`）中
  抽出的 `QB-*-2024-GK*`、`QB-*-2023-*` 等 sourced 题，共 36 条。

这些条目都带 `knowledge_id`、`answer`、`analysis`，表面看可直接使用，这正是必须隔离的原因。

## 二、从哪来（原路径）

| 归档文件 | 原路径 |
|---|---|
| `<学科>/real_exam_pool.json` | `content/question_bank/<学科>/real_exam_pool.json` |
| `physics/fujian_real_papers.json` | `content/question_bank/physics/fujian_real_papers.json` |
| `<学科>/legacy_sourced.json` | `content/lessons/<学科>/*.json` 的 `questions[]` / `retest[]` 中 `origin: "sourced"` 的条目（复制归档） |
| `<学科>/module_sourced.json` | `content/question_bank/<学科>/<模块>.json` 中 `origin` 为 sourced/gaokao 的 `QB-*` 题（抽离归档） |

补充说明：

- `module_sourced.json` 涉及的模块文件共 17 个：物理 `BASE/EM/MECH`，化学 `BASE/ELEM/PRIN`，
  生物 `CELL/GENE/HOME`，数学 `AG/FUNC/LOGIC/SEQ`，英语 `FILL/GRAM/READ/WRITE`。抽离后这些
  模块文件只保留 `origin: "original"` 的原创题（每文件 1 条），外壳字段
  `schema_version / subject / module / module_name` 保留，避免构建器报空文件。
- `legacy_sourced.json` 是**复制**归档：经逐条比对，77 条全部能在对应学科课程源 JSON 中找到同 ID
  条目，截至归档时课程源里的这些 sourced 条目尚未删除。清理课程源需另开任务，不属于本次归档。
- 池文件原为未纳入构建扫描的储备数据；`content/question_bank/index.json` 仍可能引用旧路径，
  该索引是生成物，不代表这些题仍在题库扫描范围内。

## 三、为什么隔离：来源失真，不能标真题

2026-11-10 用已入库的 5 份福建高考原文逐题回溯（`tools/audit_question_sources.py`，只读），
物理/化学/生物三科共 278 道 sourced 题的结论是：

| 判定 | 条数 | 含义 |
|---|---:|---|
| `verbatim` | 1 | 题干前缀命中且 ≥75% 选项能在原文该题找到 |
| `mismatch` | 66 | 原文该题号是另一道题，来源标注不可信 |
| `no_raw_paper` | 188 | 原文未入库，无法核对（**不等于已核对**） |
| `paraphrased` | 2 | 同一道题被改写 |
| `qnum_not_found` | 13 | 原文已入库，但该题号未被抽取到 |
| `adapted` | 8 | 来源本身标注“改编” |
| **合计** | **278** | 另有 19 处同一 `paper_id + 题号` 被多题引用的 `duplicate` |

典型例证：

- `REAL-PHY-2024-FJ-01` 写的是“神舟十八号/质点模型”，2024 福建物理第 1 题实际是
  `⁶³₂₈Ni → ⁶³₂₉Cu + X` 的核反应方程，题干相似度 0.04、选项命中率 0；
- `REAL-CHEM-2024-FJ-02` 写的是“靶向抗病毒药物中间体 X”，原卷第 2 题是“药物 X 与病毒蛋白对接”，
  题干相似度 0.20、选项命中率 0；
- `REAL-BIO-2024-FJ-01` 写的是“细胞学说”，原卷第 1 题是“戊肝诊断试剂盒/单克隆抗体”，
  题干相似度 0.05、选项命中率 0。

结论与边界：

- 这 278 道是 **AI 改写题**，不能标为“福建高考真题”或任何真题；一旦按真题展示，会污染学习记录、
  误导学生和家长。审计明确建议：重新按原文核对前，不得在 UI、文档或试卷中引用其“真题”标签。
- 278 只是审计覆盖范围（物理/化学/生物），**不是本目录全部 488 条**；数学、英语两科尚未做原文回溯，
  其池文件同样未经核实，不能因为“没审计出问题”就当作可用数据。
- 审计还确认：五科 488 道 sourced 题没有一条带 `raw_paper_id`，无法通过
  `tools/check_question_bank.py --require-provenance` 的来源门禁。

## 四、使用规则

1. **不得原样搬回** `content/question_bank/`，也不得改名后混入任何 `*/*.json` 扫描路径。
2. 如需复用，必须按 `docs/28` 第 8 节重新核对原文，并为每条补齐：
   - `raw_paper_id`：必须存在于 `content/raw_papers/index.json`；
   - `source_question`：原卷题号，如 `"1"` / `"15(2)"`；
   - `source_kind`：`gaokao` / `quality_check` / `mock`；
   - `answer_source`：`official` / `unofficial` / `derived`；
   - `verbatim`：`true` 表示题干/选项逐字照录；
   - 同时保留 `origin: "sourced"`、`knowledge_id`、`quality_rating`。
3. ID 按 `docs/28` 第 8.2 节重编：高考 `GAOKAO-<SUBJ>-<YEAR>-<NN>`，质检
   `MOCK-<REGION>-<YEAR>-<NN>`；**不复用旧 `REAL-*`、`QB-*-2024-GK*` 等 ID**，旧 ID 随本目录归档。
4. 答案来源分级：`official` 可直接入库；`unofficial` 入库但标“非官方”，人工复核后可用；
   `derived` 只进草稿，必须双人复核后才能转为 `official` / `unofficial`。
5. 入库前跑 `python -X utf8 tools/audit_question_sources.py --strict` 与
   `python -X utf8 tools/check_question_bank.py --require-provenance`，未通过不得收录。
6. 只改 `source` 文案、保留原题干冒充真题的做法同样禁止；核对不上的条目继续留在本目录。

## 五、目录结构

```text
content/_archive/question_bank_pools/
├── README.md                       本说明
├── physics/                        87 条
│   ├── real_exam_pool.json         52
│   ├── fujian_real_papers.json     12
│   ├── legacy_sourced.json         15
│   └── module_sourced.json          8
├── chemistry/                      94 条
│   ├── real_exam_pool.json         72
│   ├── legacy_sourced.json         14
│   └── module_sourced.json          8
├── biology/                        97 条
│   ├── real_exam_pool.json         76
│   ├── legacy_sourced.json         14
│   └── module_sourced.json          7
├── math/                          101 条
│   ├── real_exam_pool.json         82
│   ├── legacy_sourced.json         12
│   └── module_sourced.json          7
└── english/                       109 条
    ├── real_exam_pool.json         81
    ├── legacy_sourced.json         22
    └── module_sourced.json          6
```

## 六、保留原则：不删除、不改写

- 本目录文件只做归档，**不删除、不改写、不重命名**；旧 ID、旧 `source` 文案与已有 git 历史一并保留。
- 如需彻底删除，按 `docs/28` 第 4.1 节另开提交并说明理由，不在清理任务中顺手删除。
- 本目录位于 `content/_archive/`，不在 `content/question_bank/*/*.json` 的构建扫描路径内。

## 七、生成脚本：不要再运行

以下脚本会向旧路径重新生成这批未验收数据，**禁止运行**：

| 脚本 | 会重新生成 |
|---|---|
| `tools/build_physics_real_pool.py` | `content/question_bank/physics/real_exam_pool.json` |
| `tools/build_chem_real_exam_pool.py` | `content/question_bank/chemistry/real_exam_pool.json` |
| `tools/generate_real_exam_english.py` | `content/question_bank/english/real_exam_pool.json` |

- 重新运行会在 `content/question_bank/` 下再次写出未经原文核对的 sourced 题，破坏本次隔离。
- `biology/real_exam_pool.json`、`math/real_exam_pool.json` 与 `physics/fujian_real_papers.json`
  截至 2026-11-10 在 `tools/` 下未找到对应生成脚本；它们同样是未验收数据，规则相同。
- `legacy_sourced.json` / `module_sourced.json` 由 P0 隔离过程产生，不是上述生成脚本的产物；
  不要用任何脚本“重建”这两个文件。

## 八、相关文档与工具

- `docs/28-题库真题重建与入库计划.md`：第 4.1 节隔离规则、第 8 节入库规范与 ID 规则；
- `docs/question_bank_source_audit.md`：278 道 sourced 题的逐题审计数据、判定口径与局限；
- `docs/question_bank_blocked_resources.md`：未获取原文清单与“不能当真题使用”的结论；
- `tools/audit_question_sources.py`：只读来源审计；`tools/check_question_bank.py`：来源门禁；
- `content/raw_papers/`：重建真题唯一可依据的原文归档（`raw-paper-v1` manifest）。
