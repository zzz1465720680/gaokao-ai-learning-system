# 语文训练工作台 · 测试基础设施规范 (TEST_INFRA.md)

- **基准规范**：[`docs/27-语文学习系统改进与融合方案.md`](docs/27-语文学习系统改进与融合方案.md)（L1，需求编号 R1–R5）
- **核心套件**：`tools/tests/e2e-chinese-workbench.cjs`（Node.js CommonJS + `vm` 沙箱，零外部依赖）
- **运行**：`node tools/tests/e2e-chinese-workbench.cjs`；收口门禁加 `--strict`（`PENDING` 必须归零）
- 2026-11-08 首版的测试哲学、分层架构图与 M1–M5 并行里程碑探针说明已随工作台落地删除，历史口径见 git 记录。

---

## 1. 测试纪律

1. **黑盒契约断言**：只断言对外契约（API 签名、DOM 结构与状态机、IndexedDB 数据拓扑、HTTP 输入输出），不断言内部私有变量。
2. **权威预期**：语篇与设问来自全国新课标卷或福建质检真题，不自拟；AI 批改预期以 docs/27 的 JSON Schema 与 `verifyCitations` 为准。
3. **零副作用沙箱**：草稿、批改会话、导入导出均在 `vm.createContext` 内流转，不碰宿主真实存储与五科进度。
4. **反门面测试**：必须覆盖引文幻觉、脏 JSON（代码块围栏 / 前后闲聊 / 截断）、高频输入防抖与 `beforeunload`、导入冲突 Keep-Local 等对抗场景。
5. **防 OOM 与串行约束**：Mock DOM 树循环指针（`ownerDocument` / `parentNode` / `parentElement` / `children` / `childNodes` / `style` 等）必须设为 `enumerable: false`，阻断 Node `assert/strict` 失败递归爆内存；8 GB 内存环境下重型 Node VM 套件严格逐个串行，并优先复用静态数据缓存（详见 [`docs/32-工程架构与长期维护台账.md`](docs/32-工程架构与长期维护台账.md)）。

## 2. 需求 → 断言映射表

| 编号 | 特性 | 契约对象 | 核心断言 |
|---|---|---|---|
| R1.1 | 五大考查板块全覆盖 | `ChineseWorkbenchData` / `Pages.chineseWorkbench` | 现代文 I/II、古代诗文、语用、作文可切换展示 |
| R1.2 | 自拟作文标题 | `#cwbEssayTitle` / `Store` | 标题双向绑定草稿，随一二稿注入批改 Prompt |
| R1.3 | 三阶字数统计 | `#cwbWordCountV1` / `#cwbWordCountV2` | `<800` 未达标、`800–999` 达标、`≥1000` 充实；非作文显示字符数 |
| R1.4 | 只读解题支架 | `SCAFFOLDS` / `.cwb-scaffold-box` | ≥4 步、可折叠；**不得存在一键填入控件**（docs/27 反剧透） |
| R1.5 | 一稿冻结 / 二稿复评 | `Pages.chineseWorkbench` / `ChineseEvaluator` | 一稿诊断后只读；二稿携带一稿对比提示词复评 |
| R2.1 | 真题来源 | `ChineseWorkbenchData.getSlices()` | 全部来自全国新课标卷或福建质检，无自拟改编 |
| R2.2 | 长文完整与段标 | `slice.materialParagraphs` / `meta.wordCount` | 现代文 1,400–2,000+ 字，段落带 `[1]` `[2]` 标号 |
| R2.3 | 采分细则 | `slice.rubric` / `question.rubric` | 参考答案、采分点、分值拆解齐全 |
| R2.4 | 分类筛选 | `getSlices(cat)` | `modern_info / modern_lit / classical / poetry / language_use / writing` |
| R2.5 | 支架绑定 | `getScaffoldForSlice()` | 稳定映射，缺失时回退保底模板 |
| R3.1 | 分模块提示词路由 | `ChineseEvaluator` / `PROMPTS` | 文言、现代文、诗歌、语用、作文五类按题型路由 |
| R3.2 | 8899 代理与预算 | `AI.generate` / `ai_server.py` | `maxTokens ≥ 8000`，要求 `json_object` 输出（通用契约见 docs/31） |
| R3.3 | 引文抗幻觉 | `ChineseEvaluator.verifyCitations()` | `student_quote` / `text_evidence` 非真实子串时标 `*_unverified: true` |
| R3.4 | 靶向诊断 | `EvaluationResult` Schema | `hit / partial / miss` 分解，追问而不代写 |
| R3.5 | 二稿增量复评 | `evaluate(opts.version=2)` | 携带一稿答卷与诊断，给出漏洞消除判定与增量分 |
| R4.1 | 存储拓扑 | `Store.defaultState().chineseWorkbench` | `version / activeSliceId / drafts / sessions / documents / essays` |
| R4.2 | 防抖落盘与恢复 | `Store.save(true)` / `drafts[sliceId]` | 输入 500ms 防抖落盘、`beforeunload` 强刷，切换与刷新零丢稿 |
| R4.3 | 与五科隔离（B1） | `Store.get().progress` / `wrongQuestions` | 语文主观记录不进五科错题本、掌握度与排程 |
| R4.4 | 导入白名单 | `Store.validateImportShape()` | `chineseWorkbench` 在顶层白名单，`drafts` 为对象、`sessions` 为数组 |
| R4.5 | 冲突 Keep-Local | `Store.mergeEntities()` | 导入时 `drafts` / `sessions` 原子保护，不静默覆盖 |
| R5.1 | 侧栏主导航 | `index.html` `#nav` / `app.js` | 5 项平列「今天 / 课程库 / 学习记录 / 语文训练 / 设置」；进入语文训练隐藏 `#statusBadge` |
| R5.2 | 顶栏无常驻语文入口 | `.topbar-right` | 不存在 `#chineseWorkbenchTopBtn` |
| R5.3 | 问 AI 按钮内嵌 | `.study-assist-inner-actions` | 发送/取消内嵌输入框，无独立 `.study-assist-actions` 横条 |
| R5.4 | 语文提交按钮内嵌 | `#cwbSubmitBtn` / `.cwb-input-box` | 无 `.cwb-input-foot` 独立底栏 |
| R5.5 | 拖拽磁吸 | `study-assist.js` / `.study-assist-resizer` | `<240px` 磁吸收起；课程面板 `<260px` 磁吸全屏 |

## 3. 必测边界值

- **字数临界**：799 / 800 / 999 / 1000 字分别落在未达标 / 达标起点 / 达标终点 / 充实起点。
- **磁吸临界**：面板 241px 保持、239px 收起；课程剩余宽 261px 保持、259px 全屏。
- **标题异常**：空标题、全空格、超过 50 字符。
- **AI 异常**：虚构引语 / 材料外依据 → `unverified`；脏 JSON 三级提取；8899 不可用时友好降级且输入框内容完整保留。
- **存储冲突**：同切片本地与导入草稿不一致 → 保留本地并记入 `conflicts`。

## 4. 跨模块与真实负荷用例

- **跨模块**：切片 A/B 往返草稿与字数回显；一稿 → 诊断 → 二稿（一稿只读、二稿克隆）→ 复评全链路；导入含 `chineseWorkbench` 的备份后五科 `progress` / 掌握度不变；进出语文训练时 `#statusBadge` 隐藏与复原。
- **真实负荷**（2024 新课标 I 卷）：现代文 I《论持久战》、现代文 II《放牛记》、文言《资治通鉴·汉纪》+《读通鉴论》、古诗《宿千岁庵听泉》、语用「睡眠负债」语段、作文「AI 与问题」一稿→二稿提分。

## 5. 准出门槛

| 项 | 要求 |
|---|---|
| 用例规模 | 每个 R 特性 ≥5 个功能用例，另含边界 ≥12、跨模块 ≥6、真实负荷 ≥6 |
| 需求追溯 | R1–R5 追溯覆盖 100% |
| 日常门禁 | `node tools/tests/e2e-chinese-workbench.cjs` 退出码 0，零未捕获异常 |
| 收口门禁 | 加 `--strict`：100% PASS、`PENDING` 归零，并同步通过 `five-subjects.cjs` 与既有语文测试 |
| 验证等级 | 以上属 L2/L3（Node VM / 受控 DOM）；真实浏览器与 WebView2 未跑时写「未验」（AGENTS.md T4） |
