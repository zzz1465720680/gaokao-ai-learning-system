# 高考 AI 备考系统（2027 福建高考六科备考与语文双轨工作台）

面向 2027 福建新高考的本地化 AI 备考系统：纯静态原生 ES5 前端（**运行时零依赖、无打包步骤**）+ 本机 Python AI 代理服务（`server/ai_server.py`，Windows DPAPI 加密存储密钥）+ Windows WebView2 全屏桌面客户端。

- **六科客观主线（英 / 数 / 物 / 化 / 生 + 语文轨 1 基础微课）**：按 v3.1 五段式精讲规范（`isUnifiedV3 === true`）提供「本课定位 → 逐节精讲 → 典型例题 → 易错小结与实用技巧 `tips[]` → 必做随堂练习」，配套换题重测（`retest[]` / `QUESTION_BANK5`）、统一错题本、专题综合测、限时模拟与 Canvas 掌握度星图。
- **语文轨 2「语文训练」实训工作台**：覆盖信息类阅读、文学类细读、文言文、古诗鉴赏与 60 分思辨写作（800 字考场全篇 / 骨架微练双模式），提供只读思维支架、本机 8899 在线 AI 采意赋分、`verifyCitations` 原文抗幻觉核验与一二稿对比复评，数据存储于 `chineseWorkbench` 并与客观掌握度物理隔离。

---

## 一、快速启动与常用命令

> Windows 运行 Python 脚本一律加 `-X utf8`（或设置环境变量 `PYTHONUTF8=1`）。

| 目的 | 命令 |
|---|---|
| 启动桌面客户端（默认全屏） | `python desktop_launcher.py`（或双击 `启动桌面客户端(无控制台黑框).vbs`） |
| 仅启动本地服务（浏览器调试） | `python server/ai_server.py --port 8899 --open-browser` |
| 纯离线打开（客观题与阅读可用） | 直接用浏览器打开 [`index.html`](index.html) |
| 全量重建离线数据层 | `python -X utf8 tools/build_all.py` |
| 公开仓题库、构建与课包自检 | `python -X utf8 tools/qbank_gate.py --public`（原卷未核对） |
| 完整题库入库验收 | `python -X utf8 tools/qbank_gate.py`（需要本机持有完整原卷资料） |
| 浏览器启动、续读和保存自检 | `node tools/tests/recovery-app-boot.cjs` |
| 课程规范检查与预览索引同步 | `python -X utf8 tools/check_lessons.py --render-preview` |
| 仓库卫生与文档事实同步门禁 | `python -X utf8 tools/check_repo_hygiene.py --sync-facts` |
| 全仓架构规范自动门禁（A1–A10） | `python -X utf8 tools/check_architecture.py` |

浏览器自检需要测试环境里可用的 `playwright-core`，不增加应用运行依赖。Windows 默认用已安装的 Edge；其他系统可将 `GAOKAO_CHROMIUM` 指向本机 Chromium 可执行文件，或使用 Playwright 已安装的 Chromium。每次从隔离空档案启动，用合成记录验证「首页 → 课程库 → 正课 → 保存 → 关闭重开」，不访问日用浏览器档案或线上 AI。该自检不等同于 Windows WebView2 原生关窗验收。

> **在线 AI 配置说明**：系统支持任意兼容 **OpenAI Chat Completions** 协议的模型服务。启动本地服务或桌面客户端后，在「设置」页填写服务商的 `Base URL`、`API Key` 与 `Model` 即可启用划词问 AI、填空/大题批改与语文轨 2 诊断（勾选「记住密钥」时经 Windows DPAPI 加密保存在本机 `server/data/ai_config.bin`，绝不写入前端源码或仓库）。

---

## 公开版脱敏与裁剪说明

本仓库为面向公开分享整理的**脱敏导出版本**，保留了完整的前端应用、本地 Python 代理、桌面客户端、离线课程/题库数据层与工程文档，同时裁剪了以下私密、版权受限或体积过大的个人资产：

- **本机运行时数据与密钥（`server/data/`）**：仅保留空目录占位（`.gitkeep`），不含本机加密密钥文件（`ai_config.bin`）、学习状态快照（`mobile_snapshot.json`）或运行日志。
- **原始试卷扫描件（`content/raw_papers/`）**：省略原始试卷 PDF/图片扫描归档；预构建的五科题库离线数据层（`js/data/questionBank5.js`）与题库源码（`content/question_bank/`）仍完整可用。
- **超大历史审校与归档日志（`docs/` 历史子目录）**：省略 `docs/archive/`、`docs/reviews/`、`docs/collaboration/`、`docs/curriculum/`、`docs/recovery/`、`docs/review/`、`docs/teamwork/` 与 `docs/_audit/`，仅保留现行规范、考法台账、维护手册与必要回归夹具。
- **个人学习记录与定向复习简报（`content/review_briefs/`）**：已清空个人轮次错题与疑惑日志，仅保留空桩 `js/data/reviewBriefs.js` 确保前端与测试正常加载。
- **私有本地网关与私有中转站预设**：已移除私有本地网关服务集成及私有 AI 中转站预设/白名单，仅保留标准 OpenAI Chat Completions 自定义配置与官方 DeepSeek 视觉能力白名单。
- **外部第三方教辅映射缓存**：已移除原 `content/` 下的外部第三方物理题解映射缓存文件（浏览器应用不依赖该文件）。

---

## 二、核心文档与导航入口

- **AI 代理与开发者总指南**：[`AGENTS.md`](AGENTS.md)（架构红线、目录地图、业务边界 B1–B7、真相判定 T1–T5 与回归测试清单）
- **文档权威索引与全局规模事实表**：[`docs/README.md`](docs/README.md)（任务速查表、L1–L5 效力矩阵、磁盘实时规模统计表）
- **现行核心规范与计划**：
  - 课程与写题：[`docs/23-课程语言与推导规范手册.md`](docs/23-课程语言与推导规范手册.md)、[`docs/26-写题与好题审定规范.md`](docs/26-写题与好题审定规范.md)、[`docs/22-课程教学语言与可读性改造计划.md`](docs/22-课程教学语言与可读性改造计划.md)、[`docs/25-P2新系统骨架实施计划.md`](docs/25-P2新系统骨架实施计划.md)
  - 排程、AI 与长期工程维护：[`docs/20-轻量学习与每日安排.md`](docs/20-轻量学习与每日安排.md)、[`docs/31-AI接入与调用规范.md`](docs/31-AI接入与调用规范.md)、[`docs/32-工程架构与长期维护台账.md`](docs/32-工程架构与长期维护台账.md)
  - 语文双轨与测试：[`docs/27-语文学习系统改进与融合方案.md`](docs/27-语文学习系统改进与融合方案.md)、[`TEST_INFRA.md`](TEST_INFRA.md)
  - 五科真题库建设：[`docs/28-题库真题重建与入库计划.md`](docs/28-题库真题重建与入库计划.md)、[`docs/29-题库扩展操作手册.md`](docs/29-题库扩展操作手册.md)

---

## 三、近期重大演进里程碑

> 详细历史提交记录请直接通过 `git log` 查看；此处仅保留阶段性架构里程碑摘要，不再堆叠单次会话或单批课程/试卷流水账。

- **2026-11-21 真题库历史跳题复核、质检扩充与全仓文档瘦身**：复核纠偏早期误判真题并补录入库，批量扩充福建及各地市高三质检/联考卷真题；梳理现存本地原卷非选择大题分批入库计划；将 `docs/24` 从 6.8 MB 全文拼接改为轻量目录索引，全面精简 `docs/20/22/25/27/28/29`、`TEST_INFRA.md` 与本文件。
- **2026-11-19 第 2 轮+ 轻量化复习播放器、实用技巧 `tips[]` 与桌面沉浸专注模式**：v3.1 新课全对复习间隔升级为 `[2, 5, 12, 25, 45]`，随堂错题并入次日巩固复习并优先从 `retest[]` / `QUESTION_BANK5` 换题重测；新增课程顶层可选 `tips[]` 速查卡；落地桌面全屏入座仪式、ESC 专注暂停遮罩、英语低思考划词精译快通道、侧栏 5 项主导航与设置页「开发看板」。
- **2026-11-17 语文方案 C 双轨落地**：轨 1 基础微课（逻辑与语用 + 文言通法）编译接入 `unifiedLessons.js`、每日排程与掌握度星图；轨 2「语文训练」独立「思辨写作（`writing`）」全篇/骨架双模式。
- **2026-11-13 ~ 11-14 P2.5 任务 7（7a–7e）与真题入库工具链落地**：上线五科真题库 `QUESTION_BANK5` 与 `QBank5` 适配器（7a）、五科统一错题本（7b）、掌握度地图（7c）、专题综合测与限时模拟（7d）、Canvas 掌握度星图（7e）；落地 `fetch_gaokao_paper.py`、`qbank_scaffold.py`、`crop_figure.py`、`sync_transcript.py` 与 `qbank_gate.py` 真题入库门禁。
- **2026-11-04 ~ 11-10 v3.1 统一课程骨架、必做练习门禁与文档自治体系**：确立 v3.1 五段式写课规范（`docs/23`）、好题三级准则（`docs/26`）、IndexedDB `SCHEMA = 4` 权威存储、新课必做练习门禁，以及 `repo_facts.py` + `check_repo_hygiene.py` 文档事实锚点门禁。
