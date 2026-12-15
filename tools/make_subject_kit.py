import os
import json
import zipfile

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pack_dir = os.path.join(root, 'tools', 'new_subject_kit')
os.makedirs(pack_dir, exist_ok=True)

# 1. 空白模板
blank_template = {
  "id": "学科缩写-模块-编号四位（例如 PHY-MECH-0001）",
  "subject": "physics",
  "module": "模块字母代码（如 A, B, C...）",
  "kb": "分类英文标识（如 mechanics, electromagnetism）",
  "nameCn": "知识点/模型/定理中文名（例如：动能定理）",
  "level": 1,
  "importance": "must",
  "prereq": ["前置知识点ID列表"],
  "unitIds": ["所属单元代码"],
  "what": "物理定义/物理意义/定理陈述（一句话讲清本质）",
  "why": "为什么重要（在高考中的分值、地位、解题优势）",
  "rules": [
    "核心规则/判断法则/定律要点1（公式支持LaTeX，如 $F=ma$）",
    "核心规则/判断法则/定律要点2"
  ],
  "conditions": [
    "适用条件/成立前提/临界状态1",
    "适用条件/成立前提/临界状态2"
  ],
  "formula": "标准数学/物理公式（LaTeX 格式，如 $E_k = \\frac{1}{2}mv^2$）",
  "positives": [
    "正确列式/正确分析正例"
  ],
  "negatives": [
    "典型错误列式/受力分析误区反例"
  ],
  "examples": [
    {
      "title": "典型例题/模型名称",
      "process": "解题四步法：1.选对象 2.分析状态过程 3.列方程 4.求解",
      "analysis": "考点提炼与解题心法"
    }
  ],
  "examHow": [
    "高考常见出题考法1（如选择题图像考查）",
    "高考常见出题考法2（如大题多过程计算）"
  ],
  "examTraps": [
    "高考高频失分陷阱1",
    "高考高频失分陷阱2"
  ],
  "pitfalls": [
    "学生常见思维误区/易错概念"
  ],
  "vsSimilar": [
    {
      "name": "相似知识点/模型名（如动量定理）",
      "diff": "核心区别与选用时机"
    }
  ],
  "typicalErrors": [
    "学生常见错误列式及纠正（格式：错误列式 → 正确列式（原因））"
  ],
  "trainItems": [
    "针对性训练任务1",
    "针对性训练任务2"
  ],
  "testItems": [
    "达标检测考核标准1",
    "达标检测考核标准2"
  ],
  "mastery": "具体的掌握判定标准（如能在几分钟内独立列出方程且达标率≥90%）",
  "related": ["相关联的其他知识点ID"],
  "reviewRule": "进入复习队列，按 0/1/3/7/14/30/60 天间隔复习。",
  "topic": "知识点所属章/专题中文名"
}

with open(os.path.join(pack_dir, 'knowledge_card_template.json'), 'w', encoding='utf-8') as f:
    json.dump(blank_template, f, ensure_ascii=False, indent=2)

# 2. SCHEMA 规范文档
spec_md = """# 高考学科知识库 Schema 规范说明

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
- 分式：`\\frac{a}{b}`
- 下标：`v_0`，上标：`t^2`
- 希腊字母：`\\mu`, `\\theta`, `\\Delta` 等
- 矢量与加和：`\\sum F`, `\\vec{F}`
- 在 JSON 字符串中，反斜杠必须转义为双反斜杠：`\\\\frac`，`\\\\Delta`。
"""

with open(os.path.join(pack_dir, 'SCHEMA_SPEC.md'), 'w', encoding='utf-8') as f:
    f.write(spec_md)

# 3. 提示词 Markdown 文件
prompt_md = """# 高考学科知识库生成提示词（直接发给其他 AI）

```text
你是一位资深的高考教研专家与 AI 智能辅导知识工程师。
你的任务是为「高考智能学习系统」生成标准化的学科核心知识卡片库。本次的目标学科是：【高考物理】。

【输出格式严格要求】
1. 只输出纯 JSON 数组：以 [ 开头，以 ] 结尾，不要输出任何多余的解释、问候或 Markdown 格式包裹（便于程序自动化解析）。
2. 严格遵循下方给出的 24 个标准字段，字段名与类型不得擅自删改。
3. 所有数学与物理公式，统一采用 LaTeX 语法并置于 $...$ 中。例如：$F=ma$、$\\Delta E_k = \\frac{1}{2}mv_2^2 - \\frac{1}{2}mv_1^2$（注意在 JSON 字符串中反斜杠需转义为 \\\\）。

【物理学科模块代码 (module)】
- A: 必修一（直线运动、相互作用与受力分析、牛顿运动定律）
- B: 必修二（抛体运动、圆周运动、万有引力与天体、功和机械能守恒）
- C: 选必一（动量守恒定律与碰撞、机械振动与机械波、光的折射与全反射）
- D: 选必二（静电场、恒定电流与闭合电路、磁场与洛伦兹力）
- E: 选必二（电磁感应定律与楞次定律、交变电流与变压器）
- F: 实验专题（力学基础实验、电学测量实验）
- G: 选必三与综合大题模型（分子热力学、近代物理与原子能、滑块木板/传送带模型）

【知识点 ID 命名规范】
统一格式：PHY-{模块英文}-{4位编号}
例如：
- 力学：PHY-MECH-0001 起
- 电磁：PHY-ELEC-0001 起
- 实验：PHY-EXP-0001 起
- 模型：PHY-MOD-0001 起

【卡片教学质量标准】
1. what：讲透物理量/定律本质，标明是矢量还是标量，方向如何判定。
2. conditions：极其关键！写明该定律适用的边界条件与临界状态（如机械能守恒仅重力弹力做功；相对滑动临界加速度等）。
3. formula：给出最标准的高考答题书写方程式。
4. examples：提供一个高考真题级别的母题模型，解题过程（process）体现规范的“四步法”：选对象 → 画受力与过程图 → 选正方向列方程 → 联立求解。
5. examTraps：总结 2~3 个高考命题人常设的思维陷阱或丢分点。
6. typicalErrors：按「错误写法 → 正确写法（错因分析）」列出 2 条真实阅卷常见错误。
7. mastery：明确量化的掌握判定标准（如“能在 3 分钟内画出过程受力并列出全过程方程，正确率达 90%”）。

【标准参考卡片 (Sample)】
{
  "id": "PHY-MECH-0015",
  "subject": "physics",
  "module": "B",
  "kb": "energy_momentum",
  "nameCn": "动能定理与做功过程综合应用",
  "level": 2,
  "importance": "must",
  "prereq": ["PHY-MECH-0012", "PHY-MECH-0014"],
  "unitIds": ["U-PHY-015"],
  "what": "合外力对物体所做的总功，等于物体动能的变化量。动能定理是标量式，只涉及初末状态和全过程做功，不涉及运动细节和瞬时加速度。",
  "why": "高考力学与电磁大题压轴高频母题。相比牛二律，它能直接绕过复杂的过程细节和矢量合成求解变力做功及曲线运动的末速度。",
  "rules": [
    "合外力做功等于各分力做功的代数和：$W_{合} = W_1 + W_2 + \\dots$",
    "动能变化量严格用末动能减初动能：$\\Delta E_k = E_{k2} - E_{k1}$，严禁颠倒。",
    "重力、电场力做功仅与初末位置有关，摩擦力做功与相对滑动路程有关。"
  ],
  "conditions": [
    "适用于惯性参考系（通常以地面为参考系）。",
    "质点或可视为质点的物体系统（系统应用时需计入所有内力做功）。",
    "变力做功、曲线运动全过程均可直接应用。"
  ],
  "formula": "W_{合} = \\Delta E_k = \\frac{1}{2}m v_2^2 - \\frac{1}{2}m v_1^2",
  "positives": [
    "正确列式：$mgh - \\mu mg L = \\frac{1}{2}mv^2 - 0$",
    "重力做正功代正号，摩擦力做负功代负号"
  ],
  "negatives": [
    "错误：$mgh + \\mu mg L = \\dots$（阻力漏代负号）",
    "错误：$\\Delta E_k = \\frac{1}{2}mv_1^2 - \\frac{1}{2}mv_2^2$（初减末）"
  ],
  "examples": [
    {
      "title": "滑块滑过粗糙圆弧与水平轨道的复合过程",
      "process": "1. 明确研究对象为滑块；2. 分析各力做功：重力做正功 $mgh$，支持力不做功，摩擦力做负功 $-f s$；3. 列方程：$mgh - \\mu mg s = \\frac{1}{2}mv^2 - 0$；4. 求解未知量。",
      "analysis": "圆弧段支持力处处垂直速度不做功，利用动能定理避免复杂的微元积分。"
    }
  ],
  "examHow": [
    "选择题：功能关系图像分析（W-x 图像、Ek-x 图像）",
    "解答题：力学与电磁复合场多过程拼接计算第一问/第二问"
  ],
  "examTraps": [
    "摩擦力做功时把相对滑动的对地位移与相对位移混淆；",
    "弹簧弹力做功与弹性势能改变的正负号弄反；",
    "漏算电场力做功的电荷正负号。"
  ],
  "pitfalls": [
    "把动能定理标量式当矢量分解",
    "初末状态选错导致位移计算错误"
  ],
  "vsSimilar": [
    {
      "name": "动量定理 ($F t = \\Delta p$)",
      "diff": "动量定理是矢量式（求时间累积效应）；动能定理是标量式（求空间位移累积效应）。涉及位移优先动能定理，涉及时间优先动量定理。"
    }
  ],
  "typicalErrors": [
    "阻力做负功写成正功导致能量不守恒；",
    "系统动能定理漏算滑动摩擦力内力做的总功 $-f \\Delta x_{相对}$。"
  ],
  "trainItems": [
    "分析 5 个典型多过程模型的做功正负号与大小",
    "独立推导变力做功转化为动能变化的 3 道经典母题"
  ],
  "testItems": [
    "能在 3 分钟内画出过程受力并正确列出动能定理全过程标量方程",
    "正负号与初末动能计算 100% 无失误"
  ],
  "mastery": "能在包含曲线、变力和多阶段运动中，准确列出动能定理方程并求解未知物理量，测试达标率 ≥90%。",
  "related": ["PHY-MECH-0016", "PHY-MECH-0020"],
  "reviewRule": "进入复习队列，按 0/1/3/7/14/30/60 天间隔复习。",
  "topic": "功和能"
}

【请立即执行】
请首先为【模块 A：必修一 运动的描述与匀变速直线运动】生成前 8 张核心知识卡片。
直接输出 JSON 数组格式。
```
"""

with open(os.path.join(pack_dir, 'PROMPT_FOR_AI.md'), 'w', encoding='utf-8') as f:
    f.write(prompt_md)

# 4. 开发与接入说明
readme_md = """# 新学科知识库接入与打包说明

本压缩包提取自「高考 AI 学习系统」，包含新学科（以物理为例）知识库建设的标准 Schema、模板与示例。

## 文件列表
1. `PROMPT_FOR_AI.md`：专门写给其他大模型的提示词，直接复制粘贴即可获得格式完全规范的 JSON。
2. `SCHEMA_SPEC.md`：详细的 24 字段定义与约束说明表。
3. `knowledge_card_template.json`：单张知识卡片的空白/注释模板。
4. `sample_physics_card.json`：物理标准知识卡参考示例（含 LaTeX 公式）。
5. `sample_english_card.json`：源系统运行中的真实英语卡片示例。

## 如何接入系统？
1. 将其他 AI 生成的 JSON 保存为文件，例如 `js/data/physicsKnowledgeBase.js`（格式为 `window.PHYSICS_KB = { "entries": [...] }`）。
2. 在系统界面中通过学科切换器直接载入即可。
"""

with open(os.path.join(pack_dir, 'README_接入说明.md'), 'w', encoding='utf-8') as f:
    f.write(readme_md)

# 打包为 zip
packages_dir = os.path.join(root, 'packages')
os.makedirs(packages_dir, exist_ok=True)
zip_name = os.path.join(packages_dir, '高考新学科知识库标准规范与开发模板包.zip')
with zipfile.ZipFile(zip_name, 'w', zipfile.ZIP_DEFLATED) as zf:
    for item in os.listdir(pack_dir):
        fp = os.path.join(pack_dir, item)
        zf.write(fp, arcname=item)

print(f"ZIP package created successfully: {zip_name}")

