# 高考学习系统 · 文档权威索引与导航中心 (docs/README.md)

面向 2027 福建新高考的高考学习系统技术架构、课程规范与数据资产文档库。  
为了消除历史演进造成的口径漂移与代际冲突，本仓库所有文档严格按**效力级别（L1～L5）**与**历史演进代际（G1～G4）**进行分级管理与维护。

> **核心纪律与红线约束**：
> 1. **权威准绳**：现行一切新课编写、排程、题库建设与功能演进，一律以 **L1 现行最高规范**与 **L2 现行规划**为唯一准绳；
> 2. **生成物禁手改**：`js/data/*.js` 为离线构建生成物，严禁手动修改；新课统一修改 `content/lessons/`，线上旧课紧急勘误严格执行 L4 SOP；
> 3. **身份不可变性**：`knowledge_id`、题目 ID、示范 ID、原题题干与选项均为学习记录与测试校验锚点，扩题只追加新 ID，严禁擅自删改；
> 4. **只读保护冻结测试资产**：`docs/content/`、`docs/subjects/` 等目录承载回归测试基线与比对快照，严禁擅自修改、重命名或删除；
> 5. **公开版裁剪说明**：本公开导出版本已省略体积较大的历史审校、协作、归档日志目录（`docs/archive/`、`docs/reviews/`、`docs/collaboration/`、`docs/curriculum/`、`docs/recovery/`、`docs/review/`、`docs/teamwork/`、`docs/_audit/`）以及原始试卷扫描件（`content/raw_papers/`）；下方历史索引仅作脉络说明，严禁用于现行排程、开发或命题；
> 6. **文档自治**：易变统计数字只能用事实锚点引用、新文档必须先登记、交付前必须跑完工门禁（见[第六节](#六文档自治与完工门禁)）。

---

## 一、系统演进代际图谱 (G1～G4)

| 代际 | 时间 | 内容 | 现行状态 |
|---|---|---|---|
| G1 英语单科 | 2026-09 早期 | 269 天备考计划、241 卡片知识库、DailyLesson 旧备课系统 | 已退役，归档 `docs/archive/v1-english-*/` |
| G2 五科模块化 | 2026-09 下旬 | 理科旧基线（34 legacy + 8 增量模块）、物理与试卷库初版 | 快照归档 `v2-rollout-snapshots/`；维护手册见 `docs/legacy/` |
| G3 统一课程 v3.1 | 2026-11 上旬 | 五段式课程、好题三级准则、`unifiedLessons.js`、必做练习与 `retest[]` 重测 | 现行 |
| G4 语文双轨与五科真题库 | 2026-11 现行 | 语文方案 C、8899 AI 批改与引文核验、`questionBank5.js`、事实锚点 + 完工门禁 | 现行 |

当前规模一律以[第六节「全局规模事实表」](#64-全局规模事实表自动同步)为准（由脚本从磁盘现算，不手写）。

---

## 二、任务速查：想查 X，直接读 Y

| 您的任务 / 关注领域 | 权威依据文档 (唯一指定) | 核心要点 / 约束红线 |
|---|---|---|
| **改写或新写统一课程 (P3)** | 技能 [`p3-lesson-authoring`](../.agents/skills/p3-lesson-authoring/SKILL.md) → 规则原文 [`docs/23`](23-课程语言与推导规范手册.md) | 技能只给流程与门禁；五段式结构、八条写作纪律、字段与数量约束以 docs/23 为准，禁用词完整清单以 `tools/check_lessons.py` 为准 |
| **找真题、录原卷、拆题入库、扩题** | 技能 [`question-bank-intake`](../.agents/skills/question-bank-intake/SKILL.md) → 字段原文 [`docs/29`](29-题库扩展操作手册.md) | 一卷一流水线，`tools/qbank_gate.py` 一条命令跑完全部门禁；严禁 AI 题冒充真题 |
| **题目编写、好题审定与命题** | [`docs/26-写题与好题审定规范.md`](26-写题与好题审定规范.md) | GK-SPEC-2027-QB01：三级好题准则、五大负面清单、真题溯源与防套路 |
| **前后端长期维护、架构理顺与技术债治理** | [`docs/32-工程架构与长期维护台账.md`](32-工程架构与长期维护台账.md) | 现行通用工程契约（离页清理/草稿强刷/异步竞态/安全/8GB 串行防 OOM）、B7 边界澄清与按优先级排序的跨会话技术债看板 |
| **AI 服务接入、批改/助教调用与安全红线** | [`docs/31-AI接入与调用规范.md`](31-AI接入与调用规范.md) | GK-SPEC-2027-AI-ARCH：本机代理端点、DPAPI 安全红线、`AI.isConfigured()`、预算/截断重试、防注入与证据边界 |
| **题库建设规划、来源策略与进度** | [`docs/28-题库真题重建与入库计划.md`](28-题库真题重建与入库计划.md) | 隔离旧 AI 改写题（<!--fact:qbank.archived_ai-->488<!--/fact--> 道），按卷进度表自动统计 |
| **语文实训工作台与在线 AI 批改** | [`docs/27-语文学习系统改进与融合方案.md`](27-语文学习系统改进与融合方案.md) → 通用 AI 接入规范见 [`docs/31`](31-AI接入与调用规范.md) | 双轨方案 C（轨 1 基础微课并轨主课 + 轨 2 工作台「思辨写作」双模式）、在线 AI 采意批改与引文抗幻觉 |
| **六科排程、复习与掌握度证据** | [`docs/20-轻量学习与每日安排.md`](20-轻量学习与每日安排.md) | 六科主线含语文轨 1，区分排入、完成、独立首答和错题结清 |
| **今晚给明天备课** | [`docs/34-次日备课与考法台账.md`](34-次日备课与考法台账.md) | 一句“备一下明天的课程”完成复习、正课两批，按六科考法查漏去重 |
| **六科推进和多轮迁移方案** | [`docs/33-六科排程与学习闭环改进方案.md`](33-六科排程与学习闭环改进方案.md) | 个人备考改进、改造前后对照和后续试验。现行学习流查 docs/20 |
| **课程播放器与统一构建规格** | [`docs/25-P2新系统骨架实施计划.md`](25-P2新系统骨架实施计划.md) | 统一课程源 JSON 格式、curriculum 专题顺序生成、一页式播放器规格及 P2.5 任务 7 实施规格 |
| **课程改造总规划与技术路线 (P0~P4)** | [`docs/22-课程教学语言与可读性改造计划.md`](22-课程教学语言与可读性改造计划.md) | D1~D15 核心技术决定、P2.5 与 P3 阶段划分与完成标准 |
| **全仓架构真伪核验与事实判定** | [`AGENTS.md` 第十节](../AGENTS.md) | 业务边界 B1~B7、真相判定规则 T1~T5（T1 已由 `tools/repo_facts.py` 机械化；原 docs/30 已吸收归档） |
| **新建/修改/归档文档、数字口径** | [`AGENTS.md` 文档创建与变更契约](../AGENTS.md) + 本文[第六节](#六文档自治与完工门禁) | 先登记再新建；易变数字只用事实锚点；交付前跑 `check_repo_hygiene.py` |
| **旧理科 guide 组装与紧急勘误** | [`docs/legacy/legacy_science_modules_guide.md`](legacy/legacy_science_modules_guide.md) | 旧理科 <!--fact:legacy.science_total-->719<!--/fact--> 课，34 legacy + 8 增量模块指纹门禁、紧急科学错误勘误流程 (P4 前受保护) |
| **AI 代理总行动指南** | [`AGENTS.md`](../AGENTS.md) | 仓库红线纪律、环境运行命令、目录地图与核心测试指南 |
| **项目全景与演进里程碑** | [`README.md`](../README.md) | 项目总览、快速启动命令、核心文档导航与阶段性重大里程碑摘要 |

---

## 三、全仓文档效力分级矩阵 (L1～L5)

### 3.1 L1: 现行最高规范 (Active Normative)
全仓业务开发与审校的最高准绳，具有最高效力：
- [`docs/23-课程语言与推导规范手册.md`](23-课程语言与推导规范手册.md)：v3.1 统一课程写作唯一规范，定义五段式结构、八条写作规则与禁用词分类（完整拦截表在 `tools/check_lessons.py`）。
- [`docs/26-写题与好题审定规范.md`](26-写题与好题审定规范.md)：GK-SPEC-2027-QB01 五科命题审定规范，定义好题三级准则与五大负面清单。
- [`docs/27-语文学习系统改进与融合方案.md`](27-语文学习系统改进与融合方案.md)：GK-SPEC-2027-CHI-ARCH 语文双轨方案 C（轨 1 基础微课 + 轨 2 实训工作台）最高技术规范。
- [`docs/20-轻量学习与每日安排.md`](20-轻量学习与每日安排.md) 规定六科统一排程、客观掌握证据边界和错题补习生命周期。
- [`docs/31-AI接入与调用规范.md`](31-AI接入与调用规范.md)：GK-SPEC-2027-AI-ARCH 全系统现行 AI 接入、代理接口、安全红线、调用契约与证据边界最高规范（替代已归档的 `09-AI接入.md`）。

### 3.2 L2: 现行实施规划与架构 (Active Plans & Architecture)
现阶段正在执行的系统改造与扩建工程规划：
- [`docs/22-课程教学语言与可读性改造计划.md`](22-课程教学语言与可读性改造计划.md)：课程改造主规划（D1～D15 核心决定、P0～P4 阶段目标）。
- [`docs/25-P2新系统骨架实施计划.md`](25-P2新系统骨架实施计划.md)：统一数据层构建、课程读取适配与一页式播放器实施规格。
- [`docs/28-题库真题重建与入库计划.md`](28-题库真题重建与入库计划.md)：真题重建总计划、来源策略与按卷进度（统计列自动生成）。
- [`docs/29-题库扩展操作手册.md`](29-题库扩展操作手册.md)：真题录入字段、配图与判定口径的唯一权威手册（流程入口为 `question-bank-intake` 技能）。
- [`docs/32-工程架构与长期维护台账.md`](32-工程架构与长期维护台账.md)：跨会话工程活文档，维护现行前后端通用工程契约、B7 边界划分与按优先级排序的结构性技术债看板。
- [`docs/34-次日备课与考法台账.md`](34-次日备课与考法台账.md) 是每晚备课入口。[`docs/33-六科排程与学习闭环改进方案.md`](33-六科排程与学习闭环改进方案.md) 区分已接入的规则、改前实验和后续建议。

### 3.3 L3: 专项审计台账与生成物 (Audit & Generated)
随数据构建或审计动态生成的机器/半自动化记录：
- [`docs/24-P1五科样板课预览.md`](24-P1五科样板课预览.md)：全部 v3.1 新课的汇总索引（链接到 `content/lessons/preview/` 单课预览；由 `check_lessons.py --render-preview` 生成，**禁止手动修改**）。
- `docs/_audit/*`：构建管线生成的机器可读覆盖率与审计 JSON。

### 3.4 L4: P4 前受保护旧模块维护手册 (Legacy Science Guide)
在 P4 旧模块彻底退役前，受回归测试严格保护的技术维护手册：
- [`docs/legacy/legacy_science_modules_guide.md`](legacy/legacy_science_modules_guide.md)：由原 `course-modules.md`、`science-legacy-modules.md`、`content-plugins.md`、`biology-content-plugins.md` 合并而成的完整指南（包含 34 legacy + 8 增量模块装配、FNV-1a 指纹门禁、Author 工具及线上旧课紧急科学勘误 SOP）。

### 3.5 L5: 历史归档专区 (Historical Archives)
已完成历史使命并彻底物理隔离的早期演进记录，**严禁用于现行排程或开发**：
- 存放于 `docs/archive/` 细分子目录中（详见下节）。

---

## 四、历史归档专区透明索引 (`docs/archive/`)

`docs/archive/` 集中收拢了仓库演进期间产生的历史文档，提供透明可查的历史脉络：

| 归档子目录 | 包含历史文件 / 资产 | 归档原因与当前替代依据 |
|---|---|---|
| **`v1-english-269days/`** | `01-考点研究.md`<br/>`02-知识地图.md`<br/>`03-MasterPlan-v1.0.md`<br/>`04-计划校验报告.md`<br/>`05-每日计划明细.md` | G1 英语单科 269 天备考旧计划。<br/>现行课程顺序和六科日计划见 [`docs/20`](20-轻量学习与每日安排.md)。 |
| **`v1-english-kb/`** | `06-知识库.md` (829 KB)<br/>`07-知识库总览.md` | G1 英语 241 卡片核心知识库与总览。<br/>**现行替代**：由 `content/lessons/english/` 统一课程取代。 |
| **`v1-english-lessons/`** | `08-DailyLesson系统.md`<br/>`09-AI接入.md`<br/>`11-AI课程生成流程与规范.md` | G1 英语早期备课系统、AI 提示词与旧规范（含作废的“高校学者口吻”）。<br/>**现行替代**：由 [`docs/23`](23-课程语言与推导规范手册.md) 与 [`docs/25`](25-P2新系统骨架实施计划.md) 取代。 |
| **`v1-english-architecture/`** | `10-技术架构文档.md` | G1 早期英语单科架构文档（文内“唯一持久化是 localStorage”已失效）。<br/>**现行替代**：由 `storage_db.js` (Schema 4) 与 [`docs/27`](27-语文学习系统改进与融合方案.md) 取代。 |
| **`v1-english-audit/`** | `12-Current Content Audit.md`～`18-内容就绪与缺口.md` | 2026-09 英语 V5 题库覆盖率、质检与交付报告历史快照。<br/>**现行替代**：仅供历史交付溯源，不代表当前五科题库就绪度。 |
| **`v2-rollout-snapshots/`** | `19-多学科改造与使用.md`<br/>`21-五科学习系统.md` | 2026-09-21 多学科与物理首版接入历史快照。<br/>**现行替代**：由 [`docs/20`](20-轻量学习与每日安排.md) 与 [`docs/22`](22-课程教学语言与可读性改造计划.md) 取代。 |
| **`project-snapshots/`** | `PROJECT-2026-11-docs-reorg.md`<br/>`TEST_READY-2026-11-08-chinese-e2e.md`<br/>`30-全仓文档与架构梳理核对方案.md`<br/>`question_bank_source_audit.md`<br/>`question_bank_blocked_resources.md` | 已完成的阶段性项目台账、测试战报快照与真题建库启动期审计/阻断台账（文内数字为当时口径）；docs/30 的 B1–B7/T1–T5 已吸收进 `AGENTS.md` 第十节，真题溯源审计由 `tools/audit_question_sources.py` 与 `docs/_audit/question_source_audit.json` 常态化替代，待补下载试卷已并入 [`docs/28`](28-题库真题重建与入库计划.md) §5.3。<br/>**现行替代**：规模以[第六节事实表](#64-全局规模事实表自动同步)为准；语文测试规范见 `TEST_INFRA.md`；边界与判定规则见 `AGENTS.md` 第十节。 |
| **`raw_imports/`** | 历史 Word (`.docx`) 需求、外部审计 PDF 及草稿素材 | 外部原始导入素材清理归档，保持 `docs/` 顶级整洁。 |
| **`legacy_tests/`** | `autosave-browser-tests.json` 等 | 历史测试单次运行残留文件清理归档。 |
| **`recovery/`** | `RECOVERY_STATUS.md` | 2026-10-02 历史合并恢复状态快照。 |

---

## 五、历史冻结测试基础设施目录 (只读资产)

本仓库 `tools/tests/` 下包含多组核心回归测试，部分测试直接校验历史模块的目录清单与回归基线。**以下目录在公开导出版本中保留为历史冻结只读资产，严禁重命名、改写或删除**（文件数由脚本现算）：

1. **`docs/content/`**（<!--fact:frozen.content-->18<!--/fact--> 个文件）：旧课程目录与 content manifest 基线。
2. **`docs/subjects/`**（<!--fact:frozen.subjects-->17<!--/fact--> 个文件）：理科回归测试 JSON 输出与截图（`five-subjects.cjs` 依赖此目录）。

> 注：完整内网开发仓库中体积较大的历史审校、协作与归档快照目录（`docs/reviews/`、`docs/collaboration/`、`docs/curriculum/`、`docs/recovery/`、`docs/review/`、`docs/teamwork/`、`docs/archive/`、`docs/_audit/`）以及原始试卷扫描件（`content/raw_papers/`）在公开导出版本中已裁剪。

---

## 六、文档自治与完工门禁

> [仓库行动契约](../AGENTS.md) 规定维护边界和完工门禁。下方登记表由 [仓库卫生检查](../tools/check_repo_hygiene.py) 读取。文档效力分级与运行验证等级分别使用，L2 规划不代表已经通过 Node VM 验证。

### 6.1 完工门禁命令

```powershell
# 先核对架构与资源加载，再检查文档与仓库卫生
python -X utf8 tools/check_architecture.py
# 交付前必跑：根目录白名单 / docs 登记 / 临时文件名 / 事实锚点 / 手写数字 / 规则单源 / 技能登记 / 死链
python -X utf8 tools/check_repo_hygiene.py

# 资产变化后（新增课、入库新卷……）先把文档事实锚点同步为磁盘真值，再检查
python -X utf8 tools/check_repo_hygiene.py --sync-facts

# 查看全部可引用的事实键
python -X utf8 tools/repo_facts.py

# 单独跑链接校验（门禁内已包含）
python -X utf8 tools/check_doc_links.py --strict
```

**事实锚点写法**：行内 `<!--fact:<键>-->值<!--/fact-->`；多行表格 `<!--facts:<表名>-->...<!--/facts:<表名>-->`。受管文档里「两位以上数字 + 课/题/道/份/篇/文件/PASS…」如果不在锚点里，门禁直接报错；确属历史快照的行，在行内写 `<!-- fact-ok: 原因 -->` 显式豁免。

### 6.2 顶层文档登记表（机器校验）

`docs/` 顶层只允许出现下表登记的 Markdown 文件。生命周期只能是 `现行规范 / 现行计划 / 现行手册 / 审计台账 / 生成物 / 索引`。阶段计划完成后按各行归档条件把有效结论并入权威文档，再归档并移除登记。

| 文件 | 效力 | 生命周期 | 维护方式 / 归档条件 |
|---|---|---|---|
| `README.md` | 索引 | 索引 | 新增/归档任何文档时同步本表与第四节归档索引 |
| `20-轻量学习与每日安排.md` | L1 | 现行规范 | 排程或掌握度证据规则变化时原位修订 |
| `22-课程教学语言与可读性改造计划.md` | L2 | 现行计划 | P4 完成后把仍有效的 D1–D15 决定吸收进 docs/23、docs/25，整份归档 |
| `23-课程语言与推导规范手册.md` | L1 | 现行规范 | 写课规则唯一原文；改规则时同步 `tools/check_lessons.py` 与技能卡 |
| `24-P1五科样板课预览.md` | L3 | 生成物 | 只由 `check_lessons.py --render-preview` 重写，禁止手改 |
| `25-P2新系统骨架实施计划.md` | L2 | 现行计划 | 播放器与旧课迁移（P4）完成后吸收进架构说明并归档 |
| `26-写题与好题审定规范.md` | L1 | 现行规范 | 写题/审题规则唯一原文；机器可查部分同步到检查脚本 |
| `27-语文学习系统改进与融合方案.md` | L1 | 现行规范 | 语文轨 1 全部目录落地后拆出已完成的实施部分归档 |
| `28-题库真题重建与入库计划.md` | L2 | 现行计划 | 高考客观真题基线已落地；待现存原卷大题补录与质检卷（2025–2026）收口、来源策略与进度表吸收进 docs/29 后归档 |
| `29-题库扩展操作手册.md` | L2 | 现行手册 | 题库字段/判定口径唯一原文；改口径时同步 `check_question_bank.py` |
| `31-AI接入与调用规范.md` | L1 | 现行规范 | 全仓 AI 接入端点、安全红线、调用契约与证据边界唯一权威；随 `ai_server.py` / `ai.js` / 能力矩阵演进原位修订 |
| `32-工程架构与长期维护台账.md` | L2 | 现行计划 | 跨会话工程契约、结构性技术债看板与中长期架构理顺路线；每清掉一项债原位移除，新发现跨模块共性债原位补录，随 P4 完成后收敛或归档 |
| `33-六科排程与学习闭环改进方案.md` | L2 | 现行计划 | 待确认，按批验收后将生效规则并入 docs/20 或相应专项规范，完成或取消后归档 |
| `34-次日备课与考法台账.md` | L1 | 现行手册 | 次日备课入口及六科考法记录契约，随写课、复习和核对工具同步维护 |

### 6.3 子目录登记表（机器校验）

`docs/` 下只允许出现下表登记的子目录；类型只能是 `冻结 / 受保护 / 归档 / 生成物 / 测试输出 / 现行`。

| 子目录 | 类型 | 说明 |
|---|---|---|
| `docs/考法/` | 现行 | 每科一张考法表，按 docs/34 逐课维护，教学引用与个人学情隔离 |
| `docs/legacy/` | 受保护 | L4 旧理科 guide 维护手册（P4 前保留） |
| `docs/content/` | 冻结 | 旧课程目录与 manifest 基线 |
| `docs/subjects/` | 冻结 | 理科回归 JSON 与截图（`five-subjects.cjs` 依赖） |
| `docs/content-revisions/` | 受保护 | 旧课紧急勘误说明，与 `KNOWN_REVISIONS` 版本号对应，只追加 |
| `docs/prompts/` | 受保护 | 试卷导入 AI 注意事项（工具引用） |
| `docs/learning-flow/` | 测试输出 | 学习流浏览器测试结果与截图 |
| `docs/generated/` | 生成物 | 内容插件区域矩阵等构建产物 |

> 注：公开版已裁剪 `docs/archive/`、`docs/reviews/`、`docs/collaboration/`、`docs/curriculum/`、`docs/recovery/`、`docs/review/`、`docs/teamwork/` 与 `docs/_audit/`，以及原始试卷扫描目录 `content/raw_papers/`。

### 6.4 全局规模事实表（自动同步）

以下数字全部由 `tools/repo_facts.py` 从磁盘现算，`--sync-facts` 自动改写；其他受管文档需要引用规模时，复用同名事实键，不要另写数字。

<!--facts:lessons_by_subject-->
| 学科 | 新课（content/lessons） |
|---|---:|
| 英语 | 45 |
| 数学 | 16 |
| 物理 | 196 |
| 化学 | 17 |
| 生物 | 18 |
| 语文 | 19 |
| **合计** | **311** |
<!--/facts:lessons_by_subject-->

| 资产 | 当前值 | 事实键 |
|---|---:|---|
| 新课正式必做题 `questions[]` | <!--fact:lessons.questions-->1173<!--/fact--> | `lessons.questions` |
| 新课重测题 `retest[]` | <!--fact:lessons.retest-->781<!--/fact--> | `lessons.retest` |
| 新课已人工审阅（`human_reviewed=true`） | <!--fact:lessons.human_reviewed-->0<!--/fact--> | `lessons.human_reviewed` |
| 原始试卷（`content/raw_papers/`） | <!--fact:raw_papers.total-->0<!--/fact--> | `raw_papers.total` |
| 五科题库总题量 / 模块文件 | <!--fact:qbank.total-->1900<!--/fact--> / <!--fact:qbank.modules-->69<!--/fact--> | `qbank.total` / `qbank.modules` |
| 真实来源题 / AI 原创题 | <!--fact:qbank.sourced-->1883<!--/fact--> / <!--fact:qbank.original-->17<!--/fact--> | `qbank.sourced` / `qbank.original` |
| 来源审计 verbatim / paraphrased / mismatch | <!--fact:qbank.audit_verbatim-->0<!--/fact--> / <!--fact:qbank.audit_paraphrased-->0<!--/fact--> / <!--fact:qbank.audit_mismatch-->0<!--/fact--> | `qbank.audit_*` |
| 题库配图 | <!--fact:qbank.figures-->656<!--/fact--> | `qbank.figures` |
| 已隔离旧 AI 改写题 | <!--fact:qbank.archived_ai-->488<!--/fact--> | `qbank.archived_ai` |
| 旧理科课程（数/物/化/生） | <!--fact:legacy.math-->162<!--/fact--> / <!--fact:legacy.physics-->196<!--/fact--> / <!--fact:legacy.chemistry-->193<!--/fact--> / <!--fact:legacy.biology-->168<!--/fact-->，合计 <!--fact:legacy.science_total-->719<!--/fact--> | `legacy.*` |
| 英语旧版知识点 / 精讲 / 单科题库 | <!--fact:legacy.english_kps-->244<!--/fact--> / <!--fact:legacy.english_guides-->141<!--/fact--> / <!--fact:legacy.english_qbank-->303<!--/fact--> | `legacy.english_*` |
| `index.html` 脚本 / 样式表 | <!--fact:frontend.scripts-->112<!--/fact--> / <!--fact:frontend.stylesheets-->23<!--/fact--> | `frontend.*` |
