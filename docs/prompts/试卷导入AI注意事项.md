# 试卷库导入 Prompt（仅供处理试卷的 AI 使用）

你负责把用户提供的英语或物理试卷整理为本系统可导入的 JSON。请严格遵守下面的字段、类型和限制，先校验再交付。本文是项目内的 AI 工作说明，不在前台展示；目前导入是本地 JSON 解析，不会自动调用 AI 或自动发送本文。

实现依据：`js/core/papers.js` 的 `Papers.validate`、`Papers.import` 与 `js/ui/pages-papers.js` 的 `importJSON`。代码变化时应重新核对本文。试卷导入格式与每日课程、知识库、题库和全量备份格式不同，不得混用。

## 1. 输出与真实性

- 一份试卷对应一个 UTF-8 **无 BOM** 的 `.json` 文件。推荐根结构为 `{"schema":1,"paper":{...}}`。系统也接受单个裸 `paper` 对象，但不接受数组、`papers` 列表、JSONL、JavaScript 赋值或压缩包。`schema` 是本说明约定的版本标记，当前运行时没有依据它自动转换字段的功能。
- Markdown 试卷、HTML 自测网页、README 或管理台账都不是可导入试卷数据；不能只改扩展名为 `.json`。先提取题目、材料、答案和分值，转换为下述结构。把文件放进“试卷与练习”文件夹、写上“试卷库编号”或“系统对接”不代表完成系统收录，系统不会自动扫描该目录。
- 独立 HTML 网页的 `localStorage` 成绩记录不会自动进入本应用的 `paperLibrary`。仅完成格式转换或校验时，应明确称为“已生成待导入文件”或“校验通过”；只有实际导入返回成功，并在应用试卷库中读回对应标题、学科和题目数量后，才能报告“已收录”。不要用说明文档中的声明代替实际验证。
- 交付文件必须是纯 JSON：双引号、无注释、无尾逗号、无 Markdown 围栏、无前后解释、无重复键；字符串内的换行写成 `\n`，双引号写成 `\"`，反斜杠写成 `\\`。若只能在聊天中输出，也只输出 JSON 正文。
- 每个文件最多 150 道题。前台限制 `text.length <= 10000000`（字符数，并非严格的文件字节数）；建议同时保持文件小于 10MB，PDF 原文件不超过 5MiB。
- 忠实保留原卷题干、选项、文章、数字、单位、符号、题序和答案；不擅自改题或猜测 OCR 模糊内容。不把原创练习标为真题，不虚构来源或可访问链接。缺题干、答案、年份、时长或分值等必要信息时先列出缺项，不输出看似完整的占位文件。用户明确同意补定时长或分值时，在 `description` 标明。
- 若题目缺必要信息，但已有真实 PDF 或来源链接，可输出附件模式：`questions: []`，提供 `url` 或 `pdf`，其余试卷必填项仍须齐全。这种模式支持成绩补录，不会自动解析 PDF 生成在线题目。

## 2. paper 字段

所有数值按 JSON number 输出，不要附加“分”“分钟”，不要使用 `NaN`、`Infinity`、空字符串或 `null`。

| 字段 | 类型与约束 |
| --- | --- |
| `subject` | 必填字符串：`english`（英语）、`physics`（物理）、`math`（数学）、`chemistry`（化学）或 `biology`（生物），区分大小写；一份卷只属于一个学科。 |
| `title` | 必填非空字符串，最长 120 字符。 |
| `year` | 必填整数，2000–2100。 |
| `kind` | 必填：`original` 原创练习、`past` 历年真题、`mock` 模拟卷、`school` 校内卷。不能填中文或 `exam`。 |
| `source` | 必填非空字符串，最长 500 字符，说明学校、出版社、试卷名称或真实出处。 |
| `minutes` | 必填有限数，1–300，建议用整数。 |
| `total` | 必填有限数，0 < 总分 <= 1000。有在线题目时，必须等于所有 `points` 之和（校验误差容许 0.001，输出应准确相等）。 |
| `region` | 可选字符串，最长 80 字符；不详可省略，系统显示“未注明”。 |
| `description` | 可选字符串，最长 1500 字符；注明分卷范围、改编情况或自定评分等信息。 |
| `questions` | 题目对象数组，最多 150 项。在线模式至少 1 项；附件模式明确写 `[]`。 |
| `url` | 可选，完整的 `http://` 或 `https://` 链接；不能含用户名、密码。禁止 `file://`、`javascript:`、本地路径、网盘提取码代替链接。程序检查 URL 格式，不验证网络可达性，AI 应核实来源。 |
| `pdf` | 可选，真实 PDF 的 Data URL：`data:application/pdf;base64,` 后接文件的 Base64，编码须以 `JVBERi0` 开头；整串最长 8000000 字符。不能写文件路径、下载链接、图片 Base64、伪造或截断内容。正常优先通过前台附件入口选择 PDF。 |

不要设置试卷 `id`、学习状态、草稿、成绩或作答记录；系统收录时生成 ID。`subject + title + year` 相同会拒绝重复收录，改变 `source`、`kind` 或题目 ID 无法绕过。确为不同分卷时，用真实、有区别的标题，如“阅读部分”“写作部分”，并重算该分卷总分；不要随意改名制造副本。

## 3. 每道题的字段

| 字段 | 类型与约束 |
| --- | --- |
| `id` | 必填非空字符串，最长 100 字符，匹配 `^[A-Za-z0-9][A-Za-z0-9_-]*$`；一卷内唯一。推荐 `Q1`、`Q21-1`。禁止中文、空格、点号、`constructor`、`prototype`，也不能使用 `__proto__`。 |
| `type` | 必填，只有 `mcq`（单选）、`fill`（字符串填空）、`open`（开放题）。 |
| `points` | 必填有限数，0 < 分值 <= 150，可为小数。 |
| `prompt` | 必填非空字符串，最长 20000 字符；实际题干和作答要求。 |
| `answer` | **所有题型均必填字符串**，非空，最长 20000 字符。数值也写成字符串；选择题填选项编号。 |
| `context` | 可选字符串，最长 40000 字符；完整文章、题组材料或背景。不能用材料 ID 或“见上文”代替必须读取的材料。 |
| `explanation` | 可选字符串，最长 20000 字符；推荐提供推理与依据，不是 `explain`。 |
| `knowledge_id` | 可选字符串；只填本系统对应学科中实际存在且内容相符的单个知识点 ID。未核对时省略或填 `""`。不要虚构、不跨学科、不用数组。 |
| `options` | `mcq` 必填，2–8 个非空字符串，每项最多 5000 字符；不是对象数组。其余题型省略。 |
| `option_ids` | `mcq` 推荐显式填写，与 `options` 同序同长度；每项是唯一的大写 `A`–`H`。省略时默认按 A、B、C…生成。 |
| `accepted` | 可选字符串数组，最多 30 项，每项非空且最多 1000 字符；用于 `fill` 的等价答案。主答案仍须写在 `answer`。 |
| `rubric` | 可选字符串数组，最多 20 项，每项非空且最多 2000 字符。开放题应提供真实评价要点，不是对象或分值映射。 |
| `audio` | 可选字符串，听力音频的**本地相对路径**，形如 `assets/audio/xxx.mp3`；只接受 `assets/audio/` 目录下的 `mp3`、`m4a`、`wav`、`ogg` 文件，文件必须真实存在（随程序分发）。不能填网络 URL、`file://`、绝对路径或伪造文件名。仅用于听力题；同一小节的多道题填同一个路径。 |
| `transcript` | 可选字符串，最长 20000 字符；听力原文，交卷后才显示，作答前不可见。建议只写在该小节第一题，避免重复；不要放进 `context`，否则会提前泄露。 |

核对知识点可查看 `js/data/knowledgeBase.js`、`js/data/physics.js`、`js/data/math.js`、`js/data/chemistry.js`、`js/data/biology.js`，或在应用运行环境中只读调用 `Subjects.card(subject, knowledge_id)`。例如 `GRAM-0001` 属于英语、`PHY-MECH-0003` 属于物理、`MATH-LOGIC-0001` 属于数学、`CHEM-BASE-0001` 属于化学、`BIO-CELL-0001` 属于生物；不能仅凭编号形状判断有效性。

## 4. 题型与材料转换中的常见错误

- **单选**：`answer: "B"`，不能写选项全文、`"B. ..."`、数字 `1`、数组或 `answer_id`。`options: ["文本一", "文本二"]` 与 `option_ids: ["A", "B"]` 对齐；不要重排选项后忘记改答案。选项文本无需再次加编号，界面会显示编号。
- **填空**：每空尽量拆为独立题目，保留原卷题号与分值。判分只对 `answer` 和 `accepted` 作字符串比较，支持 Unicode NFKC、大小写、首尾空白、连续空白和弯单引号归一化；不做语义判断、计算式等价或单位换算。`"2"` 与 `"2.0"`、`"2 m/s"` 默认不同；有明确等价答案才列进 `accepted`。
- **多选、推导、作文、翻译**：用 `open`，保留选择列表在 `prompt` 中，并写参考答案和 `rubric`。不要发明 `multiple_choice`、`multi`、`essay`、`number` 类型；试卷库不支持独立检测模块的 `number` 题型。多选也不能伪装成 `mcq` 再把 `answer` 写成 `"AC"`。
- **开放题**：交卷后显示参考并由用户自评，不自动赋分。`total` 仍包括开放题分值，界面自动统计的是客观题部分。
- **阅读、完形、七选五题组**：当前格式无 `sections`、`passages` 或共享 `material_id` 引用机制。将每道小题平铺到 `questions`，每题 `context` 携带完整必要材料。七选五每空可用 `mcq`，列出 A–G 七个选项并给单个正确编号；系统不会约束不同空的选项互斥。
- **图片、图表**：试卷 JSON 无图片渲染字段。必要图表应准确转成文字且不改变含义；无法无损转写时保留附件／来源模式，不伪称可完整在线作答。
- **听力**：已支持本地音频。把音频文件放进程序目录 `assets/audio/`，在听力题上填 `audio`（同一小节共用一个文件），在该小节第一题填 `transcript`（听力原文，交卷后才显示）。界面会在题组顶部显示播放器（含倍速），交卷后显示原文对照，听力选择题与其他客观题一样自动判分。音频必须是本地文件，`node tools/validate_paper.cjs` 会检查文件是否存在；不使用网络音频地址。若只有听力原文而拿不到录音，可在 `assets/audio/` 下按原文合成朗读音频（项目既有 `CL-*.mp3` 即为 eSpeak+FFmpeg 合成，清单里标 `is_synthetic: true`），并在 `description` 与音频清单中如实注明“合成音频”，不得冒充播音录音。
- **公式**：内容用纯文本或当前页面支持的 LaTeX（JSON 内反斜杠须双写）；不要注入 HTML。英语页面不要依赖公式自动排版。题干、材料和选项不得夹带答案与解析，答案单独放在 `answer` / `explanation`，交卷后才显示。
- **部分试卷**：如果只收录 10 道题，就用这 10 道题的总分；不能沿用原完整试卷 150 分。超 150 道题需按真实范围分卷，每卷独立标题、题目与总分。

## 5. 可直接通过校验的完整示例

以下仅为原创格式示范，不是真题。实际输出时替换为用户的真实内容，删除示例外围 Markdown。

```json
{
  "schema": 1,
  "paper": {
    "subject": "english",
    "title": "英语导入格式示例（原创）",
    "year": 2026,
    "region": "通用",
    "kind": "original",
    "source": "用于演示导入格式的原创练习",
    "minutes": 10,
    "total": 10,
    "description": "展示单选、填空与开放题，非高考真题。",
    "questions": [
      {
        "id": "Q1",
        "type": "mcq",
        "points": 2,
        "prompt": "When does the library open on Sundays?",
        "context": "The library opens at nine on weekdays and at ten on Sundays.",
        "options": ["At nine.", "At ten.", "At eleven.", "At twelve."],
        "option_ids": ["A", "B", "C", "D"],
        "answer": "B",
        "explanation": "原文明确说明周日十点开门。"
      },
      {
        "id": "Q2",
        "type": "fill",
        "points": 3,
        "prompt": "She ____ (go) to school by bus every day.",
        "answer": "goes",
        "accepted": [],
        "explanation": "一般现在时，主语为第三人称单数，go 用 goes。"
      },
      {
        "id": "Q3",
        "type": "open",
        "points": 5,
        "prompt": "用英语写两句话，邀请朋友周六去图书馆，并说明集合时间。",
        "answer": "Would you like to go to the library with me on Saturday? Let's meet at ten in the morning.",
        "explanation": "表达邀请，说明周六和明确的集合时间；其他合理表达也可。",
        "rubric": ["清楚表达邀请与地点", "说明周六及集合时间", "语法与表达基本正确"]
      }
    ]
  }
}
```

听力题示例（音频文件须真实存在于 `assets/audio/`，同一小节多题共用同一 `audio`，`transcript` 只写在该小节第一题）：

```json
{
  "id": "Q1",
  "type": "mcq",
  "points": 1.5,
  "audio": "assets/audio/E2026GK-L01.mp3",
  "transcript": "Text 1\nM: Are you going to the library this afternoon?\nW: I planned to, but the reading room is closed today.",
  "prompt": "What does the woman mean?",
  "options": ["She will go to the library.", "The library is closed today.", "She has finished her reading."],
  "option_ids": ["A", "B", "C"],
  "answer": "B",
  "explanation": "女士说 reading room is closed today，说明今天不开放。"
}
```

## 6. 输出前必须执行的检查

1. 能够 `JSON.parse`；根结构是单个对象；无 BOM、围栏或额外文字。
2. 所有必填字段有值且类型正确，枚举和字符串长度合法；不是其他模块的格式。
3. 逐题核对原卷和答案，不缺文章、选项、图示条件或小题；题号唯一且合法。
4. 选择题编号和答案一致；填空等价答案明确；开放题有参考和评价要点。
5. `knowledge_id` 确实存在且同学科；拿不准就留空。
6. 在线卷所有分值相加等于 `total`。附件卷的 `questions` 为空且至少有有效 `url` 或真实 `pdf`。听力题的 `audio` 必须是 `assets/audio/` 下真实存在的本地音频文件，不能写网络地址。
7. 在项目根目录运行 `node tools/validate_paper.cjs "待导入试卷.json"`。多个独立文件可一起传入；任何“未通过”都要先修复。这个工具调用实际 `Papers.validate`，只读取文件并使用隔离的内存状态，不写入用户试卷库。
8. 工具仅检查结构、知识点及内置/本地目录/本批文件的重复；不代表题目内容、答案或网络可达性正确。还须检查与本机用户已收录试卷的重复；不要为了测试直接改用户的存储或覆盖备份。
9. 只有校验通过且内容核对完成才交付。无执行环境时明确说明“尚未运行本地导入校验”，不能声称已通过。手动收录走试卷库“导入试卷JSON → 预览 → 收录到试卷库”，不要当成设置页的全量备份导入。

## 7. AI 直接收录到程序本地目录

用户已要求实际导入时，可使用项目内的受控收录工具。仅要求转换/检查时只运行 `--check`，不写入。

```text
node tools/import_paper.cjs --check "试卷.json"
node tools/import_paper.cjs "试卷.json"
node tools/import_paper.cjs --verify "试卷.json"
```

工具把通过当前 `Papers.validate` 校验的试卷写入 `js/data/importedPapers.js`。应用入口实际加载这个目录，`Papers.all()` 和试卷库界面可读取；不是仅把 JSON 放在任意文件夹。写入前自动备份旧目录，写入后用真实注册表重新加载核对。相同内容重复执行不重复收录；同学科、同标题、同年份但内容不同会拒绝覆盖，保留既有题目与作答的关联。

本地目录随程序文件持久化，独立于个人作答记录；学习记录备份不包含目录本身，迁移程序时也要携带 `js/data/importedPapers.js` 或保留可导入 JSON。如果本机个人试卷库已有同学科、同标题、同年份的试卷，列表优先显示个人版本，不能据目录写入成功推断界面内容已替换。

收录后重新加载应用，并在“英语/物理 → 试卷库”核对标题、题数、总分及材料。验证交卷功能请使用隔离的测试资料目录，不能在用户真实学习记录中自动答题。已打开的旧客户端需刷新或重开才能加载新目录；未实际核对时要说明验证停在哪一步。
