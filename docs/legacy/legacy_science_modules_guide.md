# 旧理科 719 课 Guide 模块化装配与维护手册 (Legacy Science Modules Maintenance Manual)

> **效力等级**：L4 P4 前受保护旧模块技术手册  
> **适用范围**：理科 719 课旧版 guide 运行时模块化装配、内容插件门禁与紧急科学错误勘误  
> **前置说明**：本文由原 `docs/course-modules.md`、`docs/science-legacy-modules.md`、`docs/content-plugins.md` 与 `docs/biology-content-plugins.md` 四份碎片化维护说明系统合并收敛而成。在系统完成 P4 全量改造与旧模块退役前，本手册为 719 课理科旧导学案的唯一权威维护手册。

---

## 一、概述与核心不变量 (Overview & Core Invariants)

理科旧版课程体系共收录 **719 门有效旧课**（数学 162、物理 196、化学 193、生物 168）。为彻底解决历史单体大文件 `js/data/scienceGuides.js`（16MB）加载缓慢与协同冲突问题，系统于 2026-10 实施了模块化解耦：将已接纳的 680 课基础快照按学科和顺序拆分为 34 个 Legacy 数据模块，配合 8 个增量模块（39 课），组成 719 课运行时体系。

### 核心纪律与稳定身份
1. **身份锚点不变量**：
   - `knowledge_id` 是既有课程与学习记录的稳定身份。修订讲解不能换 ID，也不能把修订伪装成新课。
   - guide 中的题目 ID、示范 ID、原题题干、上下文及已有来源快照保持原身份。模块只是这些 guide 的数据容器。
   - 内容模块不包含执行脚本、动态导入、评分、掌握判断、存储或解锁规则。讲解和自愿练习继续走原有学习服务，答案接触仍先保存再展示。
2. **生成物保护红线**：
   - 历史单体大文件 `js/data/scienceGuides.js` 仅保留作只读归档比对基准，运行时**绝不加载**。
   - 严禁手改 `js/data/scienceGuides.js` 或绕过清单机制注入未注册模块。
3. **分代边界**：
   - P3 统一新课程请直接编写 `content/lessons/<学科>/<knowledge_id>.json`，经由 `tools/build_unified_lessons.py` 编译入 `js/data/unifiedLessons.js`。
   - 本手册仅规范 719 课旧理科 guide 在 P4 整体退役前的装配、插件门禁与紧急科学勘误。

---

## 二、34 个 Legacy 基础模块装配体系 (34 Legacy Base Modules)

已接纳的 680 课基础快照被机械无损拆分为 **34 个有序数据模块**，每个模块包含至多 20 门课程：

### 1. 装配链路与文件结构
- `content/science-base-module-registry.json`：定义元数据种子及 34 个模块的严格有序清单。
- `js/data/scienceGuideSeed.js`：保留已接纳 legacy 对象的所有非 guide 顶层字段（如元数据、全局设置），初始 `guides` 对象为空字典。
- `js/data/science-modules/legacy-science-*.js`：34 个独立模块文件，通过 `ScienceGuideModules.registerBase` 注册该分块的课程数据。
- `js/data/scienceBaseModuleManifest.js`：向浏览器/WebView2 运行时暴露完全一致的有序模块清单。
- `js/core/science-guide-modules.js`：运行时装配控制器，严格比对模块顺序、数量与重复 ID，构建只读 `window.SCIENCE_GUIDES`。

### 2. 机械拆分的保真约束
- 拆分严格保留 guide ID、所有属性字段、题目顺序、参考答案、来源快照、扩展元数据以及 JavaScript 对象的键插入顺序。
- 拆分不修改题库数据与浏览器持久化结构。
- 运行时必须在应用主入口前完成 `seed -> legacy-science-* (1..34) -> base-manifest -> registerBase` 的契约装配。

---

## 三、8 个增量模块与 Manifest 注册 (8 Incremental Modules)

在 680 课基础快照之上，系统通过 8 个增量模块接入了 39 门课程，使有效旧课总数达到 719 课：

### 1. 增量模块构成
- 增量模块物理存放于 `js/data/science-modules/science-module-*.js`。
- 登记入口为 `content/science-module-registry.json`，运行时清单为 `js/data/scienceModuleManifest.js`。
- 模块通过 `ScienceGuideModules.register` 向运行时注册。

### 2. 增量接入约束
- 增量模块只增不改，不得抢占或覆盖 680 基础课已占用的 `knowledge_id`。
- `index.html` 必须严格在理科旧模块区间（`scienceGuideSeed.js ... science-guide-modules-finish.js`）内按顺序引入增量脚本。
- 插错顺序、ID 冲突或指纹不符会导致整批增量模块回退，并在 `window.SCIENCE_GUIDE_MODULE_STATUS.firstError` 记录详细错误。

---

## 四、物理与生物内容插件门禁机制 (Content Plugins & Fingerprint Gates)

为支持精细化的富媒体（分阶段 SVG 图表）与曝光受控教学，系统为物理和生物学科建立了构建期数据插件与运行时指纹门禁机制：

### 1. 物理插件机制 (`content/registry.json`)
- **适配器契约**：`physics-v2-original-pair` 适配器仅支持规范物理课：每课包含一个原母题、一个原练习、各八步推导讲解，以及 question/analysis/conclusion × 两例的六组分阶段 SVG。
- **卡 ID 规范命名空间**：
  - 仅接受规范卡 ID：`PHY-(EM|THERM|WAVE|OPT|MOD|EXP|SYN)-NNNN`（NNNN 为 4 位十进制数，如 0001–9999）。
  - 图键（figure key）格式：模块名小写 + 至少两位整数编号 + 例题与阶段后缀（例如 `em01-e1-given`、`therm01-e1-given`）。
- **指纹门禁**：
  - 绑定每课 guide 与其 figure 数据的稳定长度 + FNV-1a 校验值。
  - 部署混版、缺包、错 head、错 adapter、讲解或图数据篡改将直接触发闭锁（lockout），阻断展示。
- **曝光与接触门禁**：
  - 分阶段 SVG 严格映射例题讲解，题设 preview 若包含后续题目答案，必须走持久保存门控。
  - 阅读或答案接触不产生独立掌握证据。

### 2. 生物插件机制 (`content/biology-registry.json`)
- **静态适配层**：维护者控制的 `tools/content_plugins/biology_adapters.py` 静态适配器清单，统一调用细胞器与酶/ATP/呼吸等转换器。
- **已登记试点包**：
  - `biology-organelles-transport-five`：BIO-CELL-0012、0013、0014、0015、0017（共 5 课，30 张 SVG）。
  - `biology-enzymes-atp-respiration-five`：BIO-CELL-0018、0019、0020、0016、0021（共 5 课，30 张 SVG）。
- **生成物与闭锁机制**：
  - 编译生成独立数据层 `js/data/biologyContentPlugins.js`。
  - 闭锁机制覆盖概念、题设预览、示范、recap、练习等所有接触入口；当检测到 registry 缺失、guide 漂移或 adapter 不匹配时，自动安全闭锁。

### 3. 构建与插件验证命令
```sh
# 物理插件验证与构建
PYTHONPATH=tools python -m content_plugins.build
PYTHONPATH=tools python -m content_plugins.build --apply
python tools/tests/content-plugin-pilot.py

# 生物插件验证与构建
PYTHONPATH=tools python -m content_plugins.biology
PYTHONPATH=tools python -m content_plugins.biology --apply
python tools/tests/biology-content-plugin.py
```

---

## 五、课程模块 Author 模式与工具链 (Content Author Mode & CLI)

在旧模块维护体系中，维护者可通过 `content_plugins.author` 工具进行模块草稿初始化、结构检查与合入：

### 1. 核心流程与 CLI 命令
在仓库根目录下执行：
```sh
# 1. 初始化模块草稿（传入模块唯一标识与知识点 ID）
PYTHONPATH=tools python -m content_plugins.author init --id accepted-topic --knowledge-id BIO-EXPT-9999 --out /tmp/accepted-topic.json

# 2. 检查模块数据结构、元数据与知识点存在性（只读规划）
PYTHONPATH=tools python -m content_plugins.author check --module /tmp/accepted-topic.json

# 3. 校验并正式写入登记、归档源并生成运行时模块文件
PYTHONPATH=tools python -m content_plugins.author apply --module /tmp/accepted-topic.json
```

### 2. 模块源 JSON 规范字段
- `schema`：固定为 `science-guide-author-module-1`。
- `id`：模块唯一标识（小写字母、数字、短横线）；`version` 为本模块独立版本号。
- `guides`：按 `knowledge_id` 索引的完整 guide 字典；`subject` 必须与 ID 前缀匹配。
- `sources`：本包溯源元数据，注明已接纳来源。
- `recovery_scope`：文字说明本次新增或调整的范围与限制。
- `static_svg_diagrams`：声明本包新增的静态 SVG 数量。

### 3. 工具自检测试
```sh
python tools/tests/module-authoring.py
```
覆盖模板合法性、重复 ID 拒绝、草稿覆盖保护、重复 JSON 键检测与 CLI 路由。

---

## 六、线上旧课紧急科学勘误 SOP (Emergency Scientific Error Revision SOP)

> **重要红线**：仅当线上既有 719 课存在**必须立即修正的真实科学错误**时，方允许按本节规程修改旧模块。  
> 任何教学语言重构、推导展开或可读性优化，**严禁**修改旧模块，必须按 P3 规范编写 `content/lessons/` 下的新课程！

### 四步标准作业程序 (SOP)
1. **定位并微调出错语句**：
   - 使用 `grep` 在 `js/data/science-modules/` 中定位目标课所在的 `.js` 文件。
   - **仅修改出错的具体文字或公式**，严禁更改 `knowledge_id`、题目 ID、题干内容或示范结构（以保护 `Subjects.physicsReferencesValid` 等测试锚点）。
2. **在该课 guide 中登记修订标记**：
   - 在该课 guide 对象中添加或更新 `content_revision` 字段：
   ```javascript
   content_revision: {
     version: '<学科>-<模块>-fix-<日期>-vN',
     reason: '修正具体的科学表述错误：...',
     human_reviewed: false
   }
   ```
3. **在回归测试中登记修订版本**：
   - 打开 `tools/tests/science-base-migration.cjs`。
   - 在 `KNOWN_REVISIONS` 字典中登记该课 ID、受检字段与确切版本号。
   - 目前系统中已登记 **12 节课**（9 节物理 + 3 节生物 `BIO-CELL-0001～0003`），未经登记的任何字节变动都将导致测试失败。
4. **递增缓存版本并执行回归验证**：
   - 在 `index.html` 中找到修改模块对应的 `<script src="...">`，递增其 `?v=` 版本号。
   - 运行以下回归测试，确认 100% 通过：
   ```sh
   node tools/tests/science-base-migration.cjs
   node tools/tests/five-subjects.cjs
   node tools/tests/subjects.cjs
   ```

---

## 七、验证与回归测试清单 (Verification Commands)

修改旧模块配置或完成紧急勘误后，必须执行以下测试闭环：

| 命令 | 校验目标 | 预期结果 |
|---|---|---|
| `node tools/tests/science-base-migration.cjs` | 680 基础课无损比对、12 节 KNOWN_REVISIONS 与 719 课组装完整性 | PASS（668 课逐字节一致，12 节已登记修订） |
| `node tools/tests/five-subjects.cjs` | 五科课程依赖、排程与学习证据边界 | PASS（13/13 项全绿） |
| `node tools/tests/subjects.cjs` | 学科目录、题库与试卷完整性 | PASS（10/10 项全绿） |
| `python -X utf8 tools/tests/module-authoring.py` | 模块 author 工具与 CLI 检查逻辑 | PASS（5 项功能通过，Windows 路径基线已知） |
