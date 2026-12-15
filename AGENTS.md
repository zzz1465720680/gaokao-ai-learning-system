# AGENTS.md

面向本仓库（高考 AI 备考系统）AI 代理的核心行动契约。**文档、注释、提交信息与回复一律使用中文**；以长期工程维护者身份工作（**查清根因并根本修复，拒绝敷衍式「最小侵入」表面补丁**；横扫同类隐患，跨模块结构债登记进 `docs/32-工程架构与长期维护台账.md`，先给方案确认后再重构）。

---

## 用户说「备一下明天的课程」时

「备一下明天的课」「明天备课」「帮我备明天的正课和复习课」以及语音输入的「背一下明天的课程」都按**一次完整的次日备课**处理。若明确要求背诵、只看计划、只备某科或只做其中一批，按用户限定范围执行。

1. 从仓库根目录读 [次日备课与考法台账](docs/34-次日备课与考法台账.md) 和 [备课技能](.agents/skills/p3-lesson-authoring/SKILL.md)，按北京时间确定目标日。用最新本机学情、课程源和已有考法记录重新判断，不依赖上次聊天，不要求再贴提示词。
2. 默认做完**复习、正课两个独立批次**。先核实错因和到期轮次，再备可继续推进的正课。逐项查谁讲、怎么考、哪题练、下次怎么验，更新相应学科台账。英语保留新内容和陌生语篇的机会。已够用就复用，缺真凭实据就标待核。
3. 用户要备课时实际完成必要的内容编写、独立审题、构建与检查，最后合并成一份短回报。不要只列计划、只备复习或要求用户发第二条口令。不得改学习记录、偏好、客户端排程或把建议说成已排入。快照异常时按手册继续能核实的部分。

## 一、定位与常用命令

面向 2027 福建高考的六科备考系统 + 语文轨 2 实训工作台：零打包纯静态前端（`index.html`）+ 本机 Python 代理（`server/ai_server.py`）+ Windows WebView2 壳。**Windows 运行 Python 一律加 `-X utf8`。**

| 目的 | 命令 |
|---|---|
| 桌面客户端 / 本地服务 | `python desktop_launcher.py` / `python server/ai_server.py --port 8899 --open-browser` |
| 无 Key 联调 AI 链路 | 先 `python server/mock_ai_server.py --port 8910`，再 `server/ai_server.py --provider-base http://127.0.0.1:8910/v1 --provider-key mock-key --provider-model mock-ok` |
| 架构与卫生必跑门禁 | `python -X utf8 tools/check_architecture.py`（A1–A10）+ `python -X utf8 tools/check_repo_hygiene.py`（H1–H9；资产数变时加 `--sync-facts`） |
| 全量重建离线数据层 | `python -X utf8 tools/build_all.py` |
| 课程 / 题库专项门禁 | `python -X utf8 tools/check_lessons.py` / `python -X utf8 tools/qbank_gate.py` |

> 前端加载序、分层边界、`PageLifecycle` 单源注册、`SCHEMA = 4`、`?v=` 缓存串、无打包/语法红线、安全、`[hidden]`/IME 守卫与 `isConnected`/循环 DOM Mock 防 OOM 棘轮已固化为 `tools/check_architecture.py`（A1–A10）；根目录白名单、`docs/` 登记、事实锚点、禁手写易变数字、禁用词单源、技能登记与链接校验已固化为 `tools/check_repo_hygiene.py`（H1–H9）。两项门禁退出码必须为 `0`。

---

## 二、不可违背的人工判断红线

1. **权威源与生成物隔离**：`js/data/*.js`、`docs/24`、`content/lessons/preview/*` 为生成物，严禁手改（唯一例外：线上旧课紧急科学勘误，按 `docs/legacy/legacy_science_modules_guide.md` 执行并登记 `KNOWN_REVISIONS`）。
2. **稳定身份不可变**：不改 `knowledge_id`、题目 ID、示范 ID、原题题干/选项与顺序；扩题只追加新 ID（`<KID>-P01`），每知识点保持可用题量 ≥2。
3. **禁止越权与伪造**：
   - 不擅自 `commit / push / merge / reset / checkout`，改代码前先查 `git status`；
   - 不凭记忆断言高考政策、分值或真题出处；AI 原创题必标 `origin: "original"`（`"AI 原创"`），绝不冒充真题；
   - 不恢复已暂停的 `docs/collaboration/TASK_BOARD.md` 队列，不改 `docs/reviews/*` 与 `meta.human_reviewed = false`。
4. **P4 前冻结 vs 现行治理**：P4 前不删旧课模块、旧指纹门禁、`KNOWN_REVISIONS`、`docs/reviews` 与 `docs/collaboration`；但鼓励按 `docs/32` 持续理顺现行 `js/core`、`js/ui`、`server/` 与测试脚手架。
5. **客户端热刷新与 8 GB 内存硬件约束**：
   - 改 `js/`、`css/` 或重建数据产物后须递增 `index.html` 对应 `?v=`，提醒用户点 `↻` 或 `Ctrl+F5`；补题后须先核 `server/data/mobile_snapshot.json` 轮次状态再告知是否需「用新题加练一轮」。
   - 本机内存 8 GB：**严禁并发运行多个重型 Node VM 套件**，须逐个串行；依赖 `linkedom`（`*-runtime.cjs`）或 Playwright（`*-browser.cjs`）的测试无法裸跑，勿误报。
6. **结论如实分级（T4）**：严禁越级声称——`L0 未验 / L1 静态 / L2 Node VM / L3 受控 DOM / L4 真机客户端 / L5 逐字人工验收`；结构通过 ≠ 科学正确 ≠ 人工验收，未跑项一律写「未验」。

---

## 三、核心业务边界（B1–B6）与真相判定（T1–T5）

- **B1 客观主线 vs 语文轨 2**：五科 + 语文轨 1 走 `progress / attempts / reviews` 与 `StudyFlow / Remediation / Mastery / StarMap`；语文轨 2 走独立 `chineseWorkbench`，禁污染客观掌握度或补习队列，进入时隐藏 `#statusBadge`。
- **B2 掌握度唯一证据**：仅客观题及六科主课 `fill/open`（AI 批改或 `local-exact`）的**首次独立作答**计入；自评、阅读进度、看提示后答、问 AI/精译、`SpeechOutput`、`chineseWorkbench` 均不计入。
- **B3 新旧课分流**：`isUnifiedV3 === true` 走一页式播放器与必做门禁，错题优先 `retest[]`；旧课保持旧 UI 与自愿练习。
- **B5 真题 vs 原创**：`sourced` 必绑 `raw_paper_id + source_question + answer_source` 且过原文审计；五科构建输出 `questionBank5.js`，绝不覆写英语 `questionBank.js`。
- **B6 四存储域隔离与零明文密钥**：IndexedDB 权威、`file://` / `127.0.0.1:8899` / `localhost:8899` / `desktop_profile` 四域隔离；语文草稿 `500ms` 防抖后调 `Store.save(true)`，导入冲突 `keep-local`；全仓与日志零明文 Key（DPAPI 保管）。
- **T1–T5 真相优先级**：规模数字以 `tools/repo_facts.py` 磁盘现算为准（T1）；运行时行为须 `index.html` 已加载 + 入口可达 + 实跑通过才算生效（T2）；源与构建不一致判漂移（T3）；文档冲突以现行专项规范最新实测为准（T5）。

---

## 四、按需查阅路由（单一权威源）

- **前后端架构治理与技术债**：`docs/32-工程架构与长期维护台账.md`
- **排程与掌握度证据**：`docs/20-轻量学习与每日安排.md`
- **P3 新课写课与扩题**：技能 `p3-lesson-authoring` → 规则原文 `docs/23-课程语言与推导规范手册.md` + `docs/26-写题与好题审定规范.md`（总规划 `docs/22` / 骨架规格 `docs/25`）
- **五科真题采录入库**：技能 `question-bank-intake` → 字段原文 `docs/29-题库扩展操作手册.md` + 计划进度 `docs/28-题库真题重建与入库计划.md`
- **专注动效与纸墨美学**：技能 `focus-ui-aesthetics`
- **AI 接入与安全契约**：`docs/31-AI接入与调用规范.md`
- **语文双轨与黑盒测试契约**：`docs/27-语文学习系统改进与融合方案.md` + `TEST_INFRA.md`
- **全局规模事实表、文档登记表与归档索引**：`docs/README.md`
- **旧理科模块装配与紧急勘误（P4 前受保护）**：`docs/legacy/legacy_science_modules_guide.md`
