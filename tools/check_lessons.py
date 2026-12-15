#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
check_lessons.py — 课程写作规范（v3.1）自动检查与 Markdown 汇总预览生成工具。

本工具按学科扫描 content/lessons/<学科>/*.json 下的全部课程（不是固定的 P1 样板集）；
课数与 P3 课清单以脚本扫描为准、会随 P3 新增变化（全仓实时数字见 docs/README.md §6.4 事实锚点表）。
汇总预览 docs/24-P1五科样板课预览.md 是「P1 样板与 P3 改写课程汇总」，路径保持稳定以便引用，
但汇总本身不等于全部人工验收，各课 meta.human_reviewed 仍保持 false，且本汇总不是固定的 8 节 P1 样板集。

依据：
  - docs/22-课程教学语言与可读性改造计划.md（第四节统一课程模型、第六节阶段完成标准）
  - docs/23-课程语言与推导规范手册.md（v3.1 五段式深度编排、八条写作规则、禁用词边界、交付前自检）
  - docs/26-写题与好题审定规范.md（好题三级准则、选项与分步解析规范）
  - AGENTS.md 第五节与第九节

七项检查（全部通过才返回 0）：
  1. 结构检查：五段式完整结构（intro + positioning、sections[2-4] 含可选 extension/comparison、
               examples[1-6]、pitfalls[2-5]、summary[3-5]、practice + practice_guides、meta）；
               P2.5 任务 2 起，若课程出现 questions[] / retest[]（可选字段），一并校验本课新增题
               与重测题池的元素结构、必做 2–6 题、重测 ≥2 且不重叠、题干/选项去重、禁冗余选项前缀、
               分步解析与原创标注。字段缺失时按旧行为放行。
  2. 禁用词检查：系统内部用语、营销口号、空洞跳步副词、方括号标签【...】、感叹号、Emoji、机械步骤编号标题
  3. 术语边界检查：允许并鼓励合理拓展（量纲/无量纲、三羧酸循环、解离度、分压活度等），拦截脱离高中求解的纯大学高阶词
  4. 引入与可读性检查：先举例子后讲规律、开头不堆叠辨析、防止超长病句
  5. 数字与符号格式：禁 .50 缩写小数、禁公式外裸露 LaTeX 命令、禁无下标裸露化学式
  6. 锚点不变检查：与 js/data/ 权威源核对 id / subject / title / prerequisites / practice 顺序；
                   examples 中显式引用 question_id 的旧题保持题干与选项一字不改，未绑定 question_id
                   的例题允许自编或选用高三标杆例题（禁与本课 questions[] / retest[] 撞题）
  7. KaTeX 真实排版：调用 node + assets/vendor/katex/katex.min.js 实跑 renderToString(throwOnError=true)

用法（仓库根目录，Windows 一律加 -X utf8）：
  python -X utf8 tools/check_lessons.py                  # 检查全部课程 + 校验预览同步
  python -X utf8 tools/check_lessons.py --render-preview # 检查全部课程 + 生成/更新单课预览与 docs/24 汇总
  python -X utf8 tools/check_lessons.py <file.json ...>  # 检查指定课程文件

--render-preview 会按扫描到的全部课程重写 docs/24 汇总，故如需保留固定 P1 样板集，
必须另建显式清单，不能依赖本脚本的全目录扫描。
"""

import argparse
import difflib
import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LESSONS_DIR = ROOT / 'content' / 'lessons'
PREVIEW_DIR = LESSONS_DIR / 'preview'
SUMMARY_PREVIEW_PATH = ROOT / 'docs' / '24-P1五科样板课预览.md'
KATEX_JS = ROOT / 'assets' / 'vendor' / 'katex' / 'katex.min.js'

SUBJECT_ORDER = ['english', 'math', 'physics', 'chemistry', 'biology', 'chinese']
SUBJECT_NAMES = {
    'english': '英语',
    'math': '数学',
    'physics': '物理',
    'chemistry': '化学',
    'biology': '生物',
    'chinese': '语文',
}

REQUIRED_TOP_KEYS = (
    'id', 'subject', 'chapter', 'section', 'title', 'prerequisites',
    'estimated_minutes',
    'intro', 'positioning', 'sections', 'examples', 'pitfalls',
    'summary', 'practice', 'practice_guides', 'meta',
)
OPTIONAL_TOP_KEYS_COMMON = ('figures', 'tips', 'distinctions', 'questions', 'retest', 'practice_version')
OPTIONAL_TOP_KEYS_ENGLISH = ('figures', 'tips', 'distinctions', 'audio', 'passage', 'questions', 'retest', 'practice_version')
OPTIONAL_TOP_KEYS_CHINESE = ('figures', 'tips', 'distinctions', 'reading_material', 'questions', 'retest', 'practice_version')
ALLOWED_PRACTICE_VERSIONS = ('v2', 'v4')

READING_MATERIAL_ALLOWED_KEYS = frozenset(('tag', 'title', 'source', 'guide', 'paragraphs', 'notes'))

SECTION_ALLOWED_KEYS = frozenset(('title', 'body', 'extension', 'comparison', 'figures'))
EXAMPLE_ALLOWED_KEYS = frozenset((
    'question_id', 'title', 'problem', 'options', 'think', 'steps', 'answer', 'takeaway', 'figures',
    'origin', 'source', 'covers_sections',
))
PRACTICE_GUIDE_ALLOWED_KEYS = frozenset(('question_id', 'steps', 'mistake'))
FIGURE_ALLOWED_KEYS = frozenset(('asset', 'svg', 'coords', 'title', 'caption', 'source'))
TIP_ALLOWED_KEYS = frozenset(('title', 'body'))
DISTINCTION_ALLOWED_KEYS = frozenset(('title', 'intro', 'dimension_label', 'concepts', 'rows', 'takeaway'))
DISTINCTION_ROW_ALLOWED_KEYS = frozenset(('dimension', 'values'))

# P2.5 任务 2 & 一轮复习随堂练习升级契约（docs/23 第四节）& 题库 v2/v4 契约：
# questions[] 为本课必做题、retest[] 为换题复测池，两者元素结构相同。
# 支持显式 type（mcq / fill / open）、填空容错集 accepted[]、评分细则 rubric[]、满分 max_score、
# 多考点标签数组 knowledge_ids[]（v2/v4 必填）、思维母型 pattern、难题分步提示 hints[]、
# 以及英语独立中文设问 zh_instruction 与词块辅助 zh_chunks[]。
QUESTION_ALLOWED_KEYS = frozenset((
    'id', 'type', 'stem', 'options', 'answer', 'accepted', 'rubric',
    'max_score', 'analysis', 'origin', 'source', 'knowledge_ids', 'pattern',
    'hints', 'zh_instruction', 'zh_chunks', 'retire_retry_to',
    'tier', 'difficulty',
))
QUESTION_TIERS = ('core', 'extension')
QUESTION_DIFFICULTIES = ('easy', 'medium', 'hard')
# 历史已作答遗留长文/捆绑型 open 题只读白名单（不可扩充；须通过 retire_retry_to 无损退役，严禁新写同类伪简答）
LEGACY_ESSAY_OPEN_EXEMPT_IDS = frozenset((
    'CHEM-BASE-0002-P06',
    'GRAM-0001-P13',
    'GRAM-0002-P12',
))
ZH_CHUNK_ALLOWED_KEYS = frozenset(('en', 'zh'))
ROUTED_QUESTION_ALLOWED_KEYS = QUESTION_ALLOWED_KEYS | frozenset((
    'subject', 'origin_lesson_id', 'origin_role', 'qbank_ref', 'route_reason', 'figures',
))
ROUTED_DIR = LESSONS_DIR / 'routed'
QUESTION_TYPES = ('mcq', 'fill', 'open')
# 新增题 / 重测题 ID 形如 <KID>-P01：两位序号、从 01 起。
# KID 本身含连字符，故校验时按具体课程的 knowledge_id 用 re.escape 动态拼正则。
QUESTION_ID_SUFFIX_RE = r'-P\d{2}$'

# ---------------------------------------------------------------------------
# 禁用词与脱离高中求解的纯大学高阶词表（依据 docs/23 v3.1 第三节）
# ---------------------------------------------------------------------------
FORBIDDEN_SYSTEM_WORDS = (
    '接触', '证据', '独立能力', '来源边界', '练习自愿', '先解释', '题定模型',
    '保真', '冻结', '先修契约', '自足先修', '原题完整示范', '指纹', '门禁',
    'AUTHOR_DRAFT', '不承诺', '不声称', '未经审校', '协作者', '未见题',
    '独立掌握', '闭卷检测', '原创母题', '原创变式', '原创训练题',
    '作答后显示', '工程配置', '启发式安排', 'SR-AI', 'SR-CHEM', 'SR-BIO',
    'SR-CS', 'MATH-SRC',
)

FORBIDDEN_MARKETING_WORDS = (
    '名师', '秒杀', '秒判', '排雷', '防坑', '大坑', '绝杀', '必考', '送分',
    '出场即巅峰', '老司机', '黄金母本', '降维打击', '满分秘籍', '直击高考',
)

FORBIDDEN_EMPTY_ADVERBS = (
    '显然', '易知', '不难看出', '由此可知', '众所周知', '显而易见', '不言而喻', '同理可得',
)

# 注：量纲、无量纲、三羧酸循环、柠檬酸循环、解离度、活度、标准态、基数、容斥原理、配价等
# 属于允许并鼓励讲透的合理拓展概念，不列入拦截表。
OUT_OF_SYLLABUS_COMMON = (
    '相变阈值', '热力学极限', '算符本征值', '张量代数', '微分流形',
)

OUT_OF_SYLLABUS_BY_SUBJECT = {
    'english': (
        '转换生成语法', '深层表层结构', '语用预设理论',
    ),
    'math': (
        '阿贝尔群', '群同构', '商集', '一致连续', '勒贝格测度', '拉格朗日中值定理',
    ),
    'physics': (
        '科里奥利力', '坡印廷矢量', '麦克斯韦张量', '拉格朗日量', '哈密顿量',
    ),
    'chemistry': (
        '逸度系数', '化学势梯度', '反键分子轨道', '简并轨道分裂',
    ),
    'biology': (
        '冈崎片段', '乳糖操纵子', '转座子',
    ),
}

# 禁止用作 section.title 或 step.title 的机械编号/标签
BAD_STEP_TITLE_RE = re.compile(
    r'^(?:步骤\s*\d+|步骤[一二三四五六七八九十]+|第[一二三四五六七八九十\d]+步'
    r'|前提与模型|审题要点|核心推理|结论提炼|规范解答|思路拓展|自查)$'
)
BAD_SECTION_TITLE_PREFIX_RE = re.compile(
    r'^(?:[一二三四五六七八九十]+、|第[一二三四五六七八九十\d]+[章节段部分]|\d+[\.、\s])'
)
BRACKET_TAG_RE = re.compile(r'【[^】]*】')
EMOJI_RE = re.compile(
    r'[\U0001F300-\U0001FAFF\u2600-\u26FF\u2700-\u27BF]'
)
ABBREV_DECIMAL_RE = re.compile(r'(?:^|[^\d.])\.\d+')
BARE_LATEX_RE = re.compile(
    r'\\(?:frac|in|notin|subseteq|subset|varnothing|mathbb|mathrm|text'
    r'|le|ge|ne|pm|times|div|to|rightleftharpoons|alpha|beta|Delta|left|right)\b'
)
BARE_CHEM_RE = re.compile(
    r'(?<![A-Za-z0-9_\\])(?:H2O|O2|O3|CO2|N2O4|NO2|SO2|SO3|NH3|CH4'
    r'|H2SO4|HNO3|Na2CO3|NaHCO3|CaCO3|Fe2O3|Fe3O4|Al2O3|BaSO4)(?![A-Za-z0-9_])'
)
MISSING_BS_CMD_RE = re.compile(
    r'(?<!\\)(?<![A-Za-z])(?:mathrm|dfrac|frac|rightleftharpoons|xlongequal)\{'
)
MISSING_BS_SIM_RE = re.compile(r'(?<!\\)\dsim\s*\d')
INLINE_MULTILINE_ENV_RE = re.compile(r'\\begin\{(?:cases|aligned|gathered)\}')
CASES_BLOCK_RE = re.compile(r'\\begin\{cases\}([\s\S]*?)\\end\{cases\}')
CASES_CHEM_FORBIDDEN_RE = re.compile(
    r'[\u4e00-\u9fff]|\\text\s*\{|\\mathrm\s*\{|\\to(?![a-zA-Z])|\\rightarrow|\\rightleftharpoons|\\xlongequal'
)
CASES_BRANCH_PROSE_RE = re.compile(r'分支[一二三四\d]|反应[ⅠⅡⅢⅣ①②③④]|\\text\{(?:当|若)\s')
MCQ_SAME_LINE_RE = re.compile(
    r'(?:A\s*项|选项\s*A)[^。\n]{6,}[；;。]\s*(?:B\s*项|选项\s*B)'
)


def check_math_formatting(subject, text, spans, flabel, errors, is_verbatim=False, check_mcq_lines=False):
    """校验公式反斜杠完整性、多行环境独立成块、\\begin{cases} 学科与语义红线及选择题选项换行。"""
    subj = str(subject or '').strip().lower()
    for expr, is_display, _ in spans:
        if MISSING_BS_CMD_RE.search(expr) or MISSING_BS_SIM_RE.search(expr):
            errors.append(
                f'{flabel}: 公式内存在漏写反斜杠的 LaTeX 命令（如 mathrm{{...}} 或 sim），请补全反斜杠: {expr[:60]!r}'
            )
        if not is_verbatim and not is_display and INLINE_MULTILINE_ENV_RE.search(expr):
            errors.append(
                f'{flabel}: 多行环境（cases/aligned/gathered）必须放入独立公式块 $$...$$，禁止塞在行内 $...$ 中'
            )

    if not is_verbatim and '\\begin{cases}' in text:
        if subj in ('biology', 'english', 'chinese'):
            errors.append(
                f'{flabel}: {subj} 学科禁止使用 \\begin{{cases}} 左花括号（含中文并列条目请用 \\n 换行分条，多步计算请用 \\begin{{aligned}}）'
            )
        elif subj == 'chemistry':
            for m in CASES_BLOCK_RE.finditer(text):
                blk = m.group(1)
                rows = [r.strip() for r in re.split(r'\\\\(?:\[[^\]]*\])?', blk) if r.strip()]
                has_chained_eq = any(r.count('=') >= 2 for r in rows)
                if CASES_CHEM_FORBIDDEN_RE.search(blk) or has_chained_eq:
                    errors.append(
                        f'{flabel}: 化学禁止用 \\begin{{cases}} 包裹反应/电离式、化合价标注、中文说明或顺次计算'
                        '（请按 docs/26 §2.1 四分法改用 \\n 换行分条、\\begin{gathered} 或 \\begin{aligned}）'
                    )
                    break
        elif subj in ('math', 'physics'):
            for m in CASES_BLOCK_RE.finditer(text):
                blk = m.group(1)
                after = text[m.end():m.end() + 40]
                if '取并集' in blk or '取并集' in after:
                    errors.append(
                        f'{flabel}: 分类讨论取并集禁止使用 \\begin{{cases}} 左花括号'
                        '（左花括号仅表联立交集或分段函数，取并集请换行分条列示）'
                    )
                    break
                if CASES_BRANCH_PROSE_RE.search(blk):
                    errors.append(
                        f'{flabel}: \\begin{{cases}} 仅用于联立方程/不等式组或分段函数，禁止用于中文分支/情形列举（请换行分条）'
                    )
                    break
                rows = [r.strip() for r in re.split(r'\\\\(?:\[[^\]]*\])?', blk) if r.strip()]
                if any(len(re.findall(r'[\u4e00-\u9fff]', r)) > 12 for r in rows):
                    errors.append(
                        f'{flabel}: \\begin{{cases}} 单行含过多中文说明（>12 字），请改用正文 \\n 换行分条或 - 列表'
                    )
                    break

    if check_mcq_lines and not is_verbatim:
        for line in text.splitlines():
            if MCQ_SAME_LINE_RE.search(line):
                errors.append(
                    f'{flabel}: 选择题 A/B/C/D 选项解析挤在同一行，请逐项独立换行（docs/26 §2.1）'
                )
                break
DEFINITION_START_RE = re.compile(
    r'^(?:[一-龥A-Za-z]{2,12}(?:是指|定义为|的定义是)|定义[：:]|公式[：:])'
)

# 题干/选项考场化门禁（仅校验 origin == 'original' 的 questions[] / retest[]，绝不误杀 sourced 真题）：
# 规则 A：严禁在题干或选项（无论公式后还是中文词句后）紧跟括号中文复述（不误杀正常条件/单位/范围说明）
ORIGINAL_PAREN_RESTATE_RE = re.compile(
    r'[（(]\s*(?:即|也就是|意思是|换言之|换句话说)[^）)\n]{0,80}[）)]?'
)
# 兼容旧名称导出
STEM_FORMULA_PAREN_RESTATE_RE = ORIGINAL_PAREN_RESTATE_RE

# 规则 B：严禁题干剧透课堂方法名、口诀、隐含讨论边界或直接点破考点密码
STEM_SPOILER_RULES = (
    (
        re.compile(r'(?:请|可)?(?:依据|根据|运用|使用|利用|按照|按|结合|用)本课'),
        '引用“本课”方法或内容（考场真题不会提及“本课”，请改为纯考场设问）',
    ),
    (
        re.compile(
            r'遮挡删除测试|中间插\s*is(?:\s*(?:测试|检验法?|法))?|插\s*is\s*(?:测试|检验法?|法)'
            r'|拆箱法|拆一层快递箱|括号缩句法|子集分步乘法决策原理'
        ),
        '直接泄露课堂口诀或自创方法名（应留给学生独立调用）',
    ),
    (
        re.compile(
            r'[（(]\s*(?:(?:即)?属于\s*(?:SVO[A-Z]*|SVA|SVP|SV\b|必选状语|双宾|宾补)'
            r'|即属于|注意讨论|须说明|提示|请用)'
        ),
        '在括号内剧透讨论边界、语法标签或解题提示',
    ),
    (
        re.compile(
            r'对比(?:下面|下列)两句.{0,12}(?:逗号后(?:面)?有没有|有没有连词|连词\s*(?:and|but|or|so))'
            r'|逗号后面有没有连词'
        ),
        '直接点破英语考点密码（如“逗号后面有没有连词 and”），请改为纯语境考场设问',
    ),
)

# 规则 B 扩展：严禁题干直接指令学生使用标准解题方法名（排除“用反证法/数学归纳法证明…时第一步应假设…”类方法步骤概念考题）
STEM_METHOD_SPOILER_RE = re.compile(
    r'(?:请|可)?(?:运用|利用|使用|借助|用)(?:数学中的|逻辑)?'
    r'(?:德摩根(?:定)?律|逆否命题|容斥原理|抽屉原理'
    r'|配方法|换元法|分离参数法|数形结合法|待定系数法|整体法|隔离法|微元法|十字交叉法|差量法'
    r'|反证法(?!证明[^。！？\n]{0,120}(?:第一步|假设|反设))'
    r'|数学归纳法(?!证明[^。！？\n]{0,120}(?:第一步|奠基|假设)))'
)
# 解法辨析题干主语叙述（如“某同学用整体法分析受力……其错误在于”），不视为剧透解题方法
STUDENT_WORK_PREFIX_RE = re.compile(
    r'(?:某(?:位)?(?:同学|学生)|小[明红华李刚强]|(?:甲|乙|丙|丁)同学)'
    r'(?:尝试|试图|在[^，。；\n]{0,6})?\s*$'
)

# 原创题（origin == 'original'）受控 source 白名单（兼顾双向来源诚实与防冒充真题）
ORIGINAL_ALLOWED_SOURCES = ('AI 原创', 'AI 原创（经典题型改编）')

# 只减不增存量棘轮基线（2026-12-11 修复 is_verbatim 与规则 A/B 覆盖盲区时锁定；严禁扩充，修完即删）：
LEGACY_LONG_STEM_IDS = frozenset((
    'BIO-CELL-0007-P03',
    'BIO-CELL-0021-P05',
    'PHY-EM-0046-P02',
    'PHY-EM-0051-P01',
    'PHY-EM-0051-P03',
    'PHY-EM-0052-P05',
    'PHY-EXP-0002-P02',
    'PHY-EXP-0002-P04',
    'PHY-EXP-0004-P01',
    'PHY-EXP-0004-P05',
    'PHY-EXP-0009-P03',
    'PHY-EXP-0017-P05',
    'PHY-EXP-0017-P06',
    'PHY-EXP-0020-P05',
    'PHY-EXP-0023-P05',
    'PHY-EXP-0025-P02',
    'PHY-EXP-0026-P04',
    'PHY-MECH-0016-P03',
    'PHY-MECH-0016-P07',
    'PHY-MECH-0019-P07',
    'PHY-MECH-0020-P03',
    'PHY-MECH-0028-P03',
    'PHY-MECH-0029-P07',
    'PHY-MECH-0030-P07',
    'PHY-MECH-0043-P03',
    'PHY-MOD-0004-P05',
    'PHY-MOD-0011-P05',
    'PHY-MOD-0013-P02',
    'PHY-MOD-0013-P05',
    'PHY-OPT-0006-P04',
    'PHY-OPT-0006-P06',
    'PHY-SYN-0006-P06',
    'PHY-SYN-0007-P06',
    'PHY-THERM-0010-P05',
    'PHY-THERM-0013-P05',
    'PHY-WAVE-0005-P05',
))
LEGACY_RULE_A_STEM_IDS = frozenset()
LEGACY_RULE_A_OPT_IDS = frozenset((
    'PHY-EXP-0020-P05',
    'PHY-EXP-0023-P01',
))
LEGACY_RULE_B_METHOD_IDS = frozenset((
    'MATH-LOGIC-0003-P07',
))

# 隐式超纲考点指纹表（供 check_lessons 硬门禁与 analyze_study_snapshot 预警共用单一真源）
IMPLICIT_SYLLABUS_RULES = {
    'english': (
        ('GRAM-0301', re.compile(r'不定冠词|定冠词|零冠词|单数可数名词[^。\n]{0,16}(?:缺|漏)[^。\n]{0,8}(?:限定词|冠词)|须填不定冠词'), '冠词/限定词（GRAM-0301）'),
        ('GRAM-0201', re.compile(r'是定语从句|定语从句修饰[^。\n]{0,20}主句谓语'), '定语从句定性（GRAM-0201）'),
        ('GRAM-0204', re.compile(r'if[^。\n]{0,16}引导[^。\n]{0,8}宾语从句|宾语从句[^。\n]{0,12}whether|是否[^。\n]{0,8}宾语从句'), 'whether/if 宾语从句（GRAM-0204）'),
        ('GRAM-0205', re.compile(r'主将从现|条件状语从句[^。\n]{0,16}(?:一般现在|主将)'), '时间/条件状语从句主将从现（GRAM-0205）'),
    ),
    'math': (
        ('MATH-COUNT-0001', re.compile(r'分步乘法|分类加法|斐波那契|不相邻[^。\n]{0,12}子集|独立链[^。\n]{0,16}(?:乘|选法)'), '分步/分类组合计数（MATH-COUNT-0001）'),
        ('MATH-ALG-0002', re.compile(r'韦达定理|根与系数的关系|两根均大于|两不等实根[^。\n]{0,12}大于'), '二次方程韦达定理/根分布（MATH-ALG-0002）'),
        ('MATH-ALG-0003', re.compile(r'一元二次不等式|解二次不等式|x\^2\s*[-+]\s*\d*x\s*[-+]\s*\d+\s*(?:\\ge|\\le|>|<)\s*0'), '一元二次不等式求解（MATH-ALG-0003）'),
        ('MATH-ALG-0006', re.compile(r'基本不等式|均值不等式'), '基本不等式（MATH-ALG-0006）'),
    ),
    'biology': (
        ('BIO-EXPT-0001', re.compile(r'(?:移动装片|移至视野中央|换用?高倍物?镜|细准焦螺旋|粗准焦螺旋|显微镜成[^。\n]{0,10}倒像)'), '光学显微镜操作与倒像规律（BIO-EXPT-0001）'),
    ),
}

# 只减不增存量隐式超纲棘轮基线（2026-12-11 锁定：仅存量已作答或远期未治历史题；严禁扩充，修完即删）
LEGACY_IMPLICIT_SYLLABUS_IDS = frozenset((
    'GRAM-0004-P08',
    'GRAM-0005-P02',
    'GRAM-0109-P05',
    'GRAM-0113-P04',
    'GRAM-0204-P05',
    'MATH-ALG-0003-P06',
    'MATH-LOGIC-0001-P01',
    'MATH-LOGIC-0002-P03',
    'MATH-LOGIC-0002-P14',
    'MATH-LOGIC-0002-P16',
    'MATH-LOGIC-0003-P05',
    'MATH-LOGIC-0005-P04',
    'MATH-LOGIC-0007-P08',
    'MATH-LOGIC-0008-P07',
))


def detect_implicit_syllabus_issues(subject, kid, q, pos_map):
    """检测单道题是否隐式考查晚于本课排位的知识点且未标入 knowledge_ids[]。返回 [(req_kid, label, req_pos, cur_pos)]。"""
    if not isinstance(q, dict) or not pos_map:
        return []
    cur_pos = pos_map.get(kid, -1)
    if cur_pos < 0:
        return []
    rules = IMPLICIT_SYLLABUS_RULES.get(subject) or ()
    if not rules:
        return []
    kids = q.get('knowledge_ids') if isinstance(q.get('knowledge_ids'), list) else []
    blob = ' '.join([
        str(q.get('stem') or q.get('prompt') or ''),
        ' '.join(str(x) for x in (q.get('options') or [])),
        ' '.join(str(x) for x in (q.get('analysis') or [])),
    ])
    found = []
    for req_kid, rx, desc in rules:
        req_pos = pos_map.get(req_kid, -1)
        if req_pos > cur_pos and req_kid not in kids and rx.search(blob):
            found.append((req_kid, desc, req_pos, cur_pos))
    return found


def question_effective_tier(q):
    """统一归一化题目难度层级（core / extension），与前端 ReviewSelector.questionTier 同构。"""
    if not isinstance(q, dict):
        return 'core'
    t = str(q.get('tier') or '').strip().lower()
    if t == 'extension':
        return 'extension'
    if t == 'core':
        return 'core'
    diff = str(q.get('difficulty') or '').strip().lower()
    if diff == 'hard':
        return 'extension'
    return 'core'


def retest_capacity_limit(est_minutes):
    """单课 retest[] 防膨胀容量上限（基础课 <=25m 上限 8 题，常规课 10 题，大课 12 题）。"""
    if isinstance(est_minutes, (int, float)) and est_minutes <= 25:
        return 8
    if isinstance(est_minutes, (int, float)) and est_minutes >= 35:
        return 12
    return 10

# 高信噪比风格预警规则（仅用于 --audit-style 只读预警报告，不阻断正常构建）
STYLE_AUDIT_RULES = (
    (
        'mid_iff_douyou',
        re.compile(r'都有[^。！？\n]{1,40}当且仅当'),
        '疑似英文直译腔“都有……当且仅当……”（建议改为“……的充要条件是……”或前置“当且仅当……时，……才……”）',
        True,  # 在剥离公式占位后的文本上检测，防止长公式撑破 40 字窗口漏报
    ),
    (
        'mid_iff_no_shi',
        re.compile(r'当且仅当(?![^。！？；\n]{1,60}(?<![同此及实小耗有临暂随瞬])时(?![间候期刻长速段域钟分秒代空]))'),
        '疑似无“时”的中置“当且仅当”（建议统一为中文前置“当且仅当……时”或“等价于/充要条件是”）',
        True,  # 在剥离公式占位后的文本上检测，排除“同时/此时/时间”等复合词里的“时”，放行“当且仅当…时取等/时等号成立”
    ),
    (
        'neg_or_quote',
        re.compile(r'[“"][^”"\n]{0,30}不是[^，。！？；”"\n]{1,8}[，,]?(?:或者|或)[^”"\n]{0,30}[”"]'),
        '引号台词内出现“不是……或/或者……”（存在否定作用域歧义与逻辑冗余高危，请改写为自然母语陈述并做歧义攻防）',
        False,
    ),
    (
        'awkward_calque',
        re.compile(r'各作了一条陈述|如果且仅如果|并非如此'),
        '存在生硬机翻或反口语逻辑套话（如“各作了一条陈述 / 如果且仅如果 / 并非如此”），请改为自然中文考场表述',
        False,
    ),
)

# 难题分步提示（hints[]）防终答剧透门禁（docs/26 §1.7）：
CJK_RE = re.compile(r'[\u4e00-\u9fff]')
ENGLISH_EXAMPLE_ZH_HINT_RE = re.compile(r'(?:句意|译文|中文意思|翻译|意为)\s*[：:“"（(]')
HINT_SPOILER_RULES = (
    (
        re.compile(r'(?<![筛挑候备])选\s*[A-H](?![A-Za-z0-9])'),
        '在提示中直接点明选项字母（如“选A/选B/选C/选D”）',
    ),
    (
        re.compile(r'答案\s*(?:是|为|即|选|填)'),
        '在提示中直接泄露最终答案（“答案是/答案为……”）',
    ),
    (
        re.compile(
            r'(?:应|该|须|直接)填(?:入|写|上)?\s*'
            r'(?:[:：]\s*\S|[`"“‘\'「『《\[]|\$|[+-]?\d|[A-Za-z])'
        ),
        '在提示中以“应填……”直接给出最终答案词、符号或数值',
    ),
    (
        re.compile(r'(?:应|该|须|直接|最终|正确)?(?:填|选)为\s*[:：]?\s*\S'),
        '在提示中直接给出最终填选结果',
    ),
)

# 取消旧 30 字机械上限，仅拦截超过 85 字不标点断句的超长病句
MAX_CLAUSE_RUNON_CHARS = 85

# ---------------------------------------------------------------------------
# 题干结构骨架与同课 AI 原创题换皮克隆检测（单一真相源，供 analyze_study_snapshot 复用）
# ---------------------------------------------------------------------------
_SKELETON_BOILERPLATE_RES = (
    re.compile(r'[（(][\s\u3000]*[）)]'),
    re.compile(
        r'(?:关于[^，。！？；\n]{0,20}[，,]?\s*)?下列(?:说法|判断|分析|叙述|表述|选项|推断|解释|结论|结论中|各组|有关[^，。\n]{0,12})'
        r'中?(?:最)?(?:准确|正确|不正确|错误|合理|不合理|恰当|不恰当|成立|不成立|符合[^，。\n]{0,10})的(?:一项)?是[？?：:]*'
    ),
    re.compile(r'其中(?:全部)?(?:正确|不正确|错误)的(?:全部)?(?:序号|选项|一项)?(?:是|为)?[？?：:]*'),
    re.compile(r'则(?:实数|参数|该|此)?[^，。！？；\n]{0,16}的(?:取值范围|取值集合|值|大小|个数|结果)(?:分别)?(?:为|是)[？?：:]*'),
    re.compile(r'依次填入(?:空格|横线|空白)处(?:最)?(?:恰当|正确|合适)的一项是[？?：:]*'),
    re.compile(r'[（(](?:不计空气阻力|忽略空气阻力|重力加速度[^）)]*)[）)]'),
)
_SKELETON_SUB_SUP_TRANS = str.maketrans('₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻−', '01234567890123456789+--')

# 实测 311 课分布后确定的硬门禁阈值：骨架长度 >= 28（防短公式对照题误伤）且相似度 >= 0.80
CLONE_MIN_SKELETON_LEN = 28
CLONE_HARD_THRESHOLD = 0.80

# 历史已作答遗留克隆对冻结豁免表（2026-11-27 前学生已作答，按锚点保真原则不得篡改旧题干，
# 严禁扩充本表；任何新增题与这些旧题撞壳仍会被硬拦截）
LEGACY_CLONE_EXEMPT_PAIRS = frozenset((
    ('MATH-LOGIC-0001-P08', 'MATH-LOGIC-0001-P09'),
    ('MATH-LOGIC-0002-P02', 'MATH-LOGIC-0002-P06'),
    ('MATH-LOGIC-0002-P07', 'MATH-LOGIC-0002-P10'),
))


def _normalize_math_for_skeleton(match):
    s = match.group(0).strip('$')
    s = re.sub(r'\\(?:mathrm|text|textbf|textit|rm|bf|left|right|displaystyle|limits)\b', '', s)
    s = re.sub(r'\\[,;!]|\\q?quad\b', '', s)
    s = re.sub(r'\d+(?:\.\d+)?', '#', s)
    # 保护 LaTeX 命令与多字母英文/化学词，仅把独立单字母变量归一为 v
    s = re.sub(r'(?<![\\A-Za-z])[A-Za-z](?![A-Za-z])', 'v', s)
    return s


def stem_skeleton(text):
    """提取题干结构骨架：去通用考卷尾缀、数字归一为 #、独立单字母变量归一为 v、去空白与标点。"""
    s = str(text or '')
    s = s.translate(_SKELETON_SUB_SUP_TRANS)
    s = re.sub(r'_{2,}|＿{2,}', '_', s)
    for bp in _SKELETON_BOILERPLATE_RES:
        s = bp.sub('', s)
    s = re.sub(r'\$\$[\s\S]*?\$\$|\$[^$\n]+?\$', _normalize_math_for_skeleton, s)
    s = re.sub(r'\d+(?:\.\d+)?', '#', s)
    s = re.sub(r'(?<![A-Za-z\\])[A-Za-z](?![A-Za-z])', 'v', s)
    s = re.sub(r'[\s\u3000，。！？；：、“”‘’（）()【】\[\]《》〈〉—…·,.:;\'"?!`~{}\^$]+', '', s)
    return s.lower()


def _skeleton_pair_similarity(sa, sb):
    if not sa or not sb:
        return 0.0
    if sa == sb:
        return 1.0
    n = 3
    if len(sa) < n or len(sb) < n:
        return round(difflib.SequenceMatcher(None, sa, sb).ratio(), 4)
    ca = Counter(sa[i:i + n] for i in range(len(sa) - n + 1))
    cb = Counter(sb[i:i + n] for i in range(len(sb) - n + 1))
    inter = sum((ca & cb).values())
    ngram_dice = (2.0 * inter) / (sum(ca.values()) + sum(cb.values()))
    seq_ratio = difflib.SequenceMatcher(None, sa, sb).ratio()
    return round(0.5 * ngram_dice + 0.5 * seq_ratio, 4)


def skeleton_similarity(a, b):
    """计算两道题干的结构骨架相似度（0.0–1.0），融合字符 3-gram Dice 与序列比对。"""
    return _skeleton_pair_similarity(stem_skeleton(a), stem_skeleton(b))


# ---------------------------------------------------------------------------
# 权威源数据加载（只读 js/data/）
# ---------------------------------------------------------------------------
def _load_js_object(path):
    text = path.read_text(encoding='utf-8')
    parts = re.split(r'window\.\w+\s*=\s*', text, maxsplit=1)
    if len(parts) != 2:
        raise ValueError(f'{path.name}: 找不到 window.X = 赋值')
    return json.loads(parts[1].strip().rstrip(';'))


def load_authority_sources(root=ROOT):
    data_dir = root / 'js' / 'data'
    kb = _load_js_object(data_dir / 'knowledgeBase.js')
    course = _load_js_object(data_dir / 'course.js')
    cc = _load_js_object(data_dir / 'courseContent.js')

    sources = {
        'english': {
            'cards': {c['id']: c for c in kb['entries']},
            'questions': cc['questions'] if isinstance(cc['questions'], dict)
            else {q['id']: q for q in cc['questions']},
            'lessons': {x['id']: x for x in cc['lessons']} if isinstance(cc['lessons'], list)
            else cc['lessons'],
            'modules': {m['id']: m.get('nameCn', '') for m in course['modules']},
        }
    }
    sci_sids = ['math', 'physics', 'chemistry', 'biology']
    if (data_dir / 'chinese.js').is_file():
        sci_sids.append('chinese')
    for sid in sci_sids:
        d = _load_js_object(data_dir / f'{sid}.js')
        qs = d['questions']
        ls = d['lessons']
        sources[sid] = {
            'cards': {c['id']: c for c in d['cards']},
            'questions': qs if isinstance(qs, dict) else {q['id']: q for q in qs},
            'lessons': {x.get('id') or x.get('knowledge_id'): x for x in ls}
            if isinstance(ls, list) else ls,
            'modules': {m['id']: m.get('name', '') for m in d['modules']},
        }
    return sources


# ---------------------------------------------------------------------------
# 辅助：公式提取、可读字数计算
# ---------------------------------------------------------------------------
def extract_math_spans(text, field_label, errors):
    """提取文本中的 $...$ 公式，检查 $ 是否成对、是否为空。返回 (剥离公式后的文本, [(expr, is_display, label)])。"""
    spans = []
    out = []
    i = 0
    n = len(text)
    while i < n:
        if text[i] == '\\' and i + 1 < n and text[i + 1] == '$':
            out.append('$')
            i += 2
            continue
        if text[i] == '$':
            is_display = (i + 1 < n and text[i + 1] == '$')
            delim = '$$' if is_display else '$'
            start = i + len(delim)
            end = text.find(delim, start)
            if end == -1:
                errors.append(f'{field_label}: 存在未闭合的公式定界符 {delim}')
                break
            expr = text[start:end].strip()
            if not expr:
                errors.append(f'{field_label}: 存在空公式 {delim}{delim}')
            else:
                spans.append((expr, is_display, field_label))
            out.append('公式')
            i = end + len(delim)
        else:
            out.append(text[i])
            i += 1
    return ''.join(out), spans


def normalize_for_sentence_len(text):
    """把 $...$ 公式和反引号英文短语折算为短占位符后计算中文单句字数。"""
    s = re.sub(r'^\s*(?:#{3,4}\s+|>\s?|[-•·]\s+)', '', text)
    s = s.replace('**', '')
    s = re.sub(r'\$\$[^$]+\$\$', '公式', s)
    s = re.sub(r'\$[^$]+\$', '公式', s)
    s = re.sub(r'`[^`]+`', '例句', s)
    s = re.sub(r'（[A-Za-z\s/+]+）|\([A-Za-z\s/+]+\)', '', s)
    s = re.sub(r'[A-Za-z0-9_.\-+]+', '词', s)
    s = re.sub(r'[\s，、：“”‘’（）()《》〈〉—…·,.:;\'"?!？！。；]', '', s)
    return len(s)


def split_sentences(paragraph, include_semicolon=True):
    """按句号、问号、感叹号（及可选分号）切分句子。"""
    protected = []

    def _save(m):
        protected.append(m.group(0))
        return f'__PROT_{len(protected) - 1}__'

    temp = re.sub(r'`[^`]+`|\$\$[^$]+\$\$|\$[^$]+\$', _save, paragraph)
    pattern = r'[。！？；\n]+' if include_semicolon else r'[。！？\n]+'
    parts = [p.strip() for p in re.split(pattern, temp) if p.strip()]
    restored = []
    for p in parts:
        for idx, val in enumerate(protected):
            p = p.replace(f'__PROT_{idx}__', val)
        restored.append(p)
    return restored


def count_cjk_and_words(text):
    """统计一段文本的可读字数（将公式折算为 2 字，英文单词折算为 1 字，汉字 1 字）。"""
    s = re.sub(r'\$\$[^$]+\$\$|\$[^$]+\$', '公式', text)
    cjk = len(re.findall(r'[\u4e00-\u9fff]', s))
    en_words = len(re.findall(r'[A-Za-z0-9]+', s))
    return cjk + en_words


def _validate_figures_list(figs, label_prefix, errors, visible_fields):
    """校验 figures 数组（可用于顶层、sections[i] 或 examples[i]），并检查本地 asset 文件真实存在。"""
    if not isinstance(figs, list) or not figs:
        errors.append(f'{label_prefix} 若出现必须是非空数组（无图请省略该字段，禁止放空数组或占位说明）')
        return
    for idx, fg in enumerate(figs):
        flabel = f'{label_prefix}[{idx}]'
        if not isinstance(fg, dict):
            errors.append(f'{flabel} 必须是对象')
            continue
        extra_fg = set(fg.keys()) - FIGURE_ALLOWED_KEYS
        if extra_fg:
            errors.append(f'{flabel} 含未定义字段: {sorted(extra_fg)}')
        if not fg.get('svg') and not fg.get('coords') and not fg.get('asset'):
            errors.append(f'{flabel} 必须包含真实图形数据（asset / svg / coords），禁止文字占位')
        if 'asset' in fg:
            asset_rel = fg['asset']
            if not isinstance(asset_rel, str) or not asset_rel.strip():
                errors.append(f'{flabel}.asset 必须是非空相对路径字符串')
            else:
                asset_path = ROOT / asset_rel
                if not asset_path.is_file() or asset_path.stat().st_size == 0:
                    errors.append(f'{flabel}.asset 指向的本地图片文件不存在或为空: {asset_rel!r}')
        for req_fg in ('title', 'caption'):
            val = fg.get(req_fg)
            if not isinstance(val, str) or not val.strip():
                errors.append(f'{flabel}.{req_fg} 必须是非空字符串（须提供图题与读图说明）')
            else:
                visible_fields.append((f'{flabel}.{req_fg}', val, False))


def check_original_stem_exam_style(stem, label, errors, qid=None):
    """题干考场化门禁：仅用于 origin == 'original' 的 questions[] / retest[] 题干。"""
    if not isinstance(stem, str) or not stem.strip():
        return
    if qid not in LEGACY_RULE_A_STEM_IDS:
        m_restate = ORIGINAL_PAREN_RESTATE_RE.search(stem)
        if m_restate:
            errors.append(
                f'{label}: 题干考场化门禁（规则A）——严禁在题干中紧跟括号中文复述'
                f'（命中 {m_restate.group(0)!r}），请删除重复翻译括号，保留纯符号或自然考场表述'
            )
    for pat, reason in STEM_SPOILER_RULES:
        m_spoil = pat.search(stem)
        if m_spoil:
            errors.append(
                f'{label}: 题干考场化门禁（规则B）——{reason}（命中 {m_spoil.group(0)!r}）'
            )
    if qid not in LEGACY_RULE_B_METHOD_IDS:
        for m_method in STEM_METHOD_SPOILER_RE.finditer(stem):
            prefix = stem[max(0, m_method.start() - 16):m_method.start()]
            if STUDENT_WORK_PREFIX_RE.search(prefix):
                continue
            errors.append(
                f'{label}: 题干考场化门禁（规则B）——直接剧透标准解题方法名'
                f'（命中 {m_method.group(0)!r}），选择何种方法应留给学生独立判断'
            )
            break


def check_original_option_exam_style(opt_text, label, errors, qid=None):
    """选项考场化门禁（规则A）：仅用于 origin == 'original' 的 questions[] / retest[] 选项。"""
    if not isinstance(opt_text, str) or not opt_text.strip():
        return
    if qid in LEGACY_RULE_A_OPT_IDS:
        return
    m_restate = ORIGINAL_PAREN_RESTATE_RE.search(opt_text)
    if m_restate:
        errors.append(
            f'{label}: 选项考场化门禁（规则A）——严禁在选项中紧跟括号中文复述'
            f'（命中 {m_restate.group(0)!r}），请删除重复翻译括号，保留简洁考场选项'
        )


def _has_cjk(text):
    return isinstance(text, str) and bool(CJK_RE.search(text))


def check_hint_no_spoiler(hint_text, q_answer, qtype, label, errors):
    """难题分步提示防终答剧透校验（docs/26 §1.7）。"""
    if not isinstance(hint_text, str) or not hint_text.strip():
        return
    for pat, reason in HINT_SPOILER_RULES:
        m = pat.search(hint_text)
        if m:
            errors.append(f'{label}: 分步提示防剧透门禁——{reason}（命中 {m.group(0)!r}）')
    if qtype == 'fill' and isinstance(q_answer, str):
        ans_clean = q_answer.strip()
        if len(ans_clean) >= 2:
            m_ans = re.search(
                r'(?:应|该|须|直接)?填(?:入|写|上|为)?\s*[:：]?\s*' + re.escape(ans_clean),
                hint_text,
            )
            if m_ans:
                errors.append(
                    f'{label}: 分步提示防剧透门禁——直接泄露填空最终答案（命中 {m_ans.group(0)!r}）'
                )


# ---------------------------------------------------------------------------
# P2.5 任务 2：questions[] / retest[] 元素结构校验（仅字段出现时调用）
# ---------------------------------------------------------------------------
def _validate_new_questions_list(items, label, kid, errors):
    """校验本课新增题 / 重测题数组，返回其中的题目 ID 列表（未去重，供调用方判重）。

    依据 docs/22:184 与 docs/23 第四节契约：元素为对象，含 id / stem / options /
    answer / analysis / origin / source；id 形如 <KID>-P01；analysis 为按推导步骤
    逐条的分步解析；origin 取 original 或 sourced，原创题 source 写「AI 原创」。
    本函数只负责单元素结构，不判重、不管必做总量与重叠（由 check_lesson_dict 处理）。
    """
    found_ids = []
    if not isinstance(items, list) or not items:
        errors.append(f'{label} 若出现必须是非空数组（无题请省略该字段，禁止放空数组）')
        return found_ids

    id_re = re.compile(re.escape(kid) + QUESTION_ID_SUFFIX_RE) if isinstance(kid, str) else None
    for i, q in enumerate(items):
        qlabel = f'{label}[{i}]'
        if not isinstance(q, dict):
            errors.append(f'{qlabel} 必须是对象')
            continue

        extra_q = set(q.keys()) - QUESTION_ALLOWED_KEYS
        if extra_q:
            errors.append(f'{qlabel} 含未定义字段: {sorted(extra_q)}')

        qid = q.get('id')
        if not isinstance(qid, str) or not qid.strip():
            errors.append(f'{qlabel}.id 必须是非空字符串')
        else:
            found_ids.append(qid)
            if id_re is not None and not id_re.match(qid):
                errors.append(
                    f'{qlabel}.id {qid!r} 不符合 <KID>-P01 格式（应形如 {kid}-P01，序号两位）'
                )

        if not isinstance(q.get('stem'), str) or not q['stem'].strip():
            errors.append(f'{qlabel}.stem 必须是非空字符串')
        if 'answer' not in q or q.get('answer') in (None, '', [], {}):
            errors.append(f'{qlabel}.answer 必须提供答案')

        qtype = q.get('type')
        if 'type' in q and qtype not in QUESTION_TYPES:
            errors.append(f'{qlabel}.type 必须是 {QUESTION_TYPES} 之一，实际为 {qtype!r}')

        if 'options' in q:
            if 'type' in q and qtype != 'mcq':
                errors.append(f'{qlabel}.options 只允许在选择题中使用（type 应为 mcq 或省略）')
            opts = q['options']
            if not isinstance(opts, list) or not (2 <= len(opts) <= 8) or not all(
                isinstance(o, str) and o.strip() for o in opts
            ):
                errors.append(f'{qlabel}.options 必须是 2–8 个非空字符串组成的数组')
            else:
                for oi, opt_text in enumerate(opts):
                    if re.match(r'^[A-H]\s*[\.、．]\s*', opt_text.strip()):
                        errors.append(
                            f'{qlabel}.options[{oi}] 禁止自带选项字母前缀（如 "A. "，字母由前端自动渲染）: {opt_text!r}'
                        )
                if len(set(o.strip() for o in opts)) != len(opts):
                    errors.append(f'{qlabel}.options 中存在完全重复的选项文本')
        elif qtype == 'mcq':
            errors.append(f'{qlabel}.type 为 mcq 时必须提供 options 选项数组')

        if 'accepted' in q:
            acc = q['accepted']
            if not isinstance(acc, list) or not acc or not all(isinstance(x, str) and x.strip() for x in acc):
                errors.append(f'{qlabel}.accepted 若出现必须是非空字符串数组')

        if 'rubric' in q:
            rub = q['rubric']
            if not isinstance(rub, list) or not rub or not all(isinstance(x, str) and x.strip() for x in rub):
                errors.append(f'{qlabel}.rubric 若出现必须是非空字符串数组（逐条采分点）')

        effective_type = qtype if 'type' in q else ('mcq' if 'options' in q else 'fill')
        if 'max_score' in q:
            ms = q['max_score']
            if not (isinstance(ms, int) and not isinstance(ms, bool)) or not (1 <= ms <= 100):
                errors.append(f'{qlabel}.max_score 若出现必须是 1–100 之间的正整数，实际为 {ms!r}')
            if effective_type != 'open':
                errors.append(f'{qlabel}.max_score 仅允许在综合大题（type="open"）中设置，选择题与填空题不得标分')
            if effective_type == 'open' and not q.get('rubric'):
                errors.append(f'{qlabel} 设置了 max_score 时必须提供非空 rubric[] 采分细则')

        analysis = q.get('analysis')
        if not isinstance(analysis, list) or len(analysis) < 2:
            errors.append(f'{qlabel}.analysis 必须是按推导步骤逐条的分步解析数组（至少 2 步）')
        else:
            for j, st in enumerate(analysis):
                if not isinstance(st, str) or not st.strip():
                    errors.append(f'{qlabel}.analysis[{j}] 必须是非空字符串（逐条推导步骤）')

        origin = q.get('origin')
        if origin not in ('original', 'sourced'):
            errors.append(f'{qlabel}.origin 必须是 original 或 sourced')
        if not isinstance(q.get('source'), str) or not q['source'].strip():
            errors.append(f'{qlabel}.source 必须是非空字符串（原创写「AI 原创」，引用写核实过的来源）')
        elif origin == 'original' and q['source'] not in ORIGINAL_ALLOWED_SOURCES:
            errors.append(
                f'{qlabel}.origin 为 original 时 source 必须标注「AI 原创」或「AI 原创（经典题型改编）」'
            )
        elif origin == 'sourced' and q['source'] in ORIGINAL_ALLOWED_SOURCES:
            errors.append(f'{qlabel}.origin 为 sourced 时 source 必须写核实过的来源，不能写「AI 原创」')

        if origin == 'original':
            qid_str = qid.strip() if isinstance(qid, str) and qid.strip() else None
            if isinstance(q.get('stem'), str) and q['stem'].strip():
                stem_tag = f'{qlabel}.stem ({qid_str})' if qid_str else f'{qlabel}.stem'
                check_original_stem_exam_style(q['stem'], stem_tag, errors, qid=qid_str)
            if isinstance(q.get('options'), list):
                for oi, opt_text in enumerate(q['options']):
                    if isinstance(opt_text, str) and opt_text.strip():
                        opt_tag = f'{qlabel}.options[{oi}] ({qid_str})' if qid_str else f'{qlabel}.options[{oi}]'
                        check_original_option_exam_style(opt_text, opt_tag, errors, qid=qid_str)

        if 'knowledge_ids' in q:
            kids_val = q['knowledge_ids']
            if (
                not isinstance(kids_val, list)
                or not kids_val
                or not all(isinstance(x, str) and x.strip() for x in kids_val)
            ):
                errors.append(f'{qlabel}.knowledge_ids 若出现必须是非空字符串数组')
            elif len(kids_val) != len(set(kids_val)):
                errors.append(f'{qlabel}.knowledge_ids 中存在重复的知识点 ID: {kids_val!r}')

        if 'pattern' in q:
            pat = q.get('pattern')
            if not isinstance(pat, str) or not pat.strip():
                errors.append(f'{qlabel}.pattern 若出现必须为 2–48 字的非空思维母型标签字符串')
            else:
                pat_trimmed = pat.strip()
                if not (2 <= len(pat_trimmed) <= 48):
                    errors.append(
                        f'{qlabel}.pattern 长度须在 2–48 字之间（当前 {len(pat_trimmed)} 字）: {pat!r}'
                    )

        if 'hints' in q:
            hints_val = q.get('hints')
            if not isinstance(hints_val, list) or not (1 <= len(hints_val) <= 2):
                errors.append(f'{qlabel}.hints 若出现必须是 1–2 条非空字符串列表（无提示请省略该字段）')
            else:
                for hi, h_item in enumerate(hints_val):
                    hlabel = f'{qlabel}.hints[{hi}]'
                    if not isinstance(h_item, str) or not h_item.strip():
                        errors.append(f'{hlabel} 必须是非空字符串')
                        continue
                    h_trim = h_item.strip()
                    h_vis_len = len(re.sub(r'\$\$[^$]+\$\$|\$[^$]+\$', '公式', h_trim))
                    if not (6 <= h_vis_len <= 180):
                        errors.append(
                            f'{hlabel} 长度须在 6–180 字之间（当前折算 {h_vis_len} 字）'
                        )
                    check_hint_no_spoiler(h_trim, q.get('answer'), effective_type, hlabel, errors)

        if 'zh_instruction' in q:
            zhi = q.get('zh_instruction')
            if not isinstance(zhi, str) or not zhi.strip():
                errors.append(f'{qlabel}.zh_instruction 若出现必须是非空字符串（至少 2 个汉字、≤ 120 字）')
            else:
                zhi_trim = zhi.strip()
                if len(zhi_trim) > 120:
                    errors.append(f'{qlabel}.zh_instruction 长度超过 120 字上限（当前 {len(zhi_trim)} 字）')
                if len(CJK_RE.findall(zhi_trim)) < 2:
                    errors.append(f'{qlabel}.zh_instruction 必须包含至少 2 个汉字: {zhi!r}')

        if 'zh_chunks' in q:
            chunks = q.get('zh_chunks')
            if not isinstance(chunks, list) or not (1 <= len(chunks) <= 10):
                errors.append(f'{qlabel}.zh_chunks 若出现必须是 1–10 项的对象列表（每项含 en 与 zh）')
            else:
                for ci, ch in enumerate(chunks):
                    clabel = f'{qlabel}.zh_chunks[{ci}]'
                    if not isinstance(ch, dict):
                        errors.append(f'{clabel} 必须是对象（含 en 与 zh）')
                        continue
                    extra_ch = set(ch.keys()) - ZH_CHUNK_ALLOWED_KEYS
                    if extra_ch:
                        errors.append(f'{clabel} 含未定义字段: {sorted(extra_ch)}')
                    for ck in ('en', 'zh'):
                        if not isinstance(ch.get(ck), str) or not ch[ck].strip():
                            errors.append(f'{clabel}.{ck} 必须是非空字符串')

        if 'retire_retry_to' in q:
            rrt = q.get('retire_retry_to')
            if not isinstance(rrt, str) or not rrt.strip():
                errors.append(f'{qlabel}.retire_retry_to 若出现必须是非空题目 ID 字符串')
            elif isinstance(qid, str) and rrt.strip() == qid.strip():
                errors.append(f'{qlabel}.retire_retry_to 不可指向自身 {qid!r}')

        if 'tier' in q:
            tv = q.get('tier')
            if tv not in QUESTION_TIERS:
                errors.append(f'{qlabel}.tier 若出现必须是 {QUESTION_TIERS} 之一，实际为 {tv!r}')

        if 'difficulty' in q:
            dv = q.get('difficulty')
            if dv not in QUESTION_DIFFICULTIES:
                errors.append(f'{qlabel}.difficulty 若出现必须是 {QUESTION_DIFFICULTIES} 之一，实际为 {dv!r}')

    return found_ids


_CACHED_CURRICULUM_ORDERS = None


def _get_curriculum_orders(sources, curriculum_orders=None):
    global _CACHED_CURRICULUM_ORDERS
    if curriculum_orders is not None:
        return curriculum_orders
    if _CACHED_CURRICULUM_ORDERS is None:
        import build_unified_lessons
        _CACHED_CURRICULUM_ORDERS = build_unified_lessons.compute_curriculum_orders(sources)
    return _CACHED_CURRICULUM_ORDERS


def check_routed_files(sources=None, curriculum_orders=None, active_qids=None):
    """校验静态编排综合题池 content/lessons/routed/<subject>.json，返回 (items, errors, math_spans)。"""
    items = []
    errors = []
    math_spans = []
    if not ROUTED_DIR.is_dir():
        return items, errors, math_spans

    active_set = set(active_qids or ())
    seen_routed_ids = set()
    orders = _get_curriculum_orders(sources, curriculum_orders) if sources else (curriculum_orders or {})

    for fpath in sorted(ROUTED_DIR.glob('*.json')):
        sid = fpath.stem
        if sid not in SUBJECT_ORDER:
            errors.append(f'[routed/{fpath.name}] 文件名须对应有效学科 {SUBJECT_ORDER}')
            continue
        try:
            payload = json.loads(fpath.read_text(encoding='utf-8'))
        except Exception as exc:
            errors.append(f'[routed/{fpath.name}] JSON 解析失败: {exc}')
            continue
        if not isinstance(payload, dict) or payload.get('subject') != sid or not isinstance(payload.get('questions'), list):
            errors.append(f'[routed/{fpath.name}] 须为对象且含匹配 subject={sid!r} 与 questions[] 数组')
            continue

        valid_cards = set((sources or {}).get(sid, {}).get('cards', {}).keys())
        order_list = orders.get(sid) or []
        pos_map = {k: idx for idx, k in enumerate(order_list)}

        for idx, q in enumerate(payload['questions']):
            qlabel = f'routed/{fpath.name}:questions[{idx}]'
            if not isinstance(q, dict):
                errors.append(f'{qlabel} 必须是对象')
                continue
            extra = set(q.keys()) - ROUTED_QUESTION_ALLOWED_KEYS
            if extra:
                errors.append(f'{qlabel} 含未定义字段: {sorted(extra)}')
            qid = q.get('id')
            if not isinstance(qid, str) or not qid.strip():
                errors.append(f'{qlabel}.id 必须是非空字符串')
            else:
                if qid in seen_routed_ids:
                    errors.append(f'{qlabel}.id {qid!r} 在 routed 池中重复')
                if qid in active_set:
                    errors.append(f'{qlabel}.id {qid!r} 仍存在于活跃课程题中（不可重复保留）')
                seen_routed_ids.add(qid)
            if q.get('subject') not in (None, sid):
                errors.append(f'{qlabel}.subject {q.get("subject")!r} 与文件学科 {sid!r} 不一致')
            origin_kid = q.get('origin_lesson_id')
            if not isinstance(origin_kid, str) or not origin_kid.strip():
                errors.append(f'{qlabel}.origin_lesson_id 必须是非空字符串')
            elif valid_cards and origin_kid not in valid_cards:
                errors.append(f'{qlabel}.origin_lesson_id {origin_kid!r} 不在 {sid} 知识点词表中')
            if q.get('origin_role') not in ('required', 'retest'):
                errors.append(f'{qlabel}.origin_role 必须是 required 或 retest')

            kids_val = q.get('knowledge_ids')
            if not isinstance(kids_val, list) or not kids_val or not all(isinstance(x, str) and x.strip() for x in kids_val):
                errors.append(f'{qlabel}.knowledge_ids 必须是非空知识点 ID 字符串数组')
            else:
                if len(kids_val) != len(set(kids_val)):
                    errors.append(f'{qlabel}.knowledge_ids 存在重复项: {kids_val!r}')
                if valid_cards:
                    unknown = [k for k in kids_val if k not in valid_cards]
                    if unknown:
                        errors.append(f'{qlabel}.knowledge_ids 含无效知识点: {unknown}')
                if isinstance(origin_kid, str) and origin_kid.strip() and origin_kid not in kids_val:
                    errors.append(f'{qlabel}.knowledge_ids ({qid}) 必须包含原课主考点 {origin_kid!r}')
                if origin_kid in pos_map and pos_map:
                    max_pos = max((pos_map.get(k, -1) for k in kids_val), default=-1)
                    if max_pos <= pos_map[origin_kid]:
                        errors.append(
                            f'{qlabel} ({qid}) 的 knowledge_ids 最晚位置 ({max_pos + 1}) 未晚于原课 {origin_kid} ({pos_map[origin_kid] + 1})，不应移出'
                        )
            if 'tier' in q and q.get('tier') not in QUESTION_TIERS:
                errors.append(f'{qlabel}.tier 若出现必须是 {QUESTION_TIERS} 之一')
            if 'difficulty' in q and q.get('difficulty') not in QUESTION_DIFFICULTIES:
                errors.append(f'{qlabel}.difficulty 若出现必须是 {QUESTION_DIFFICULTIES} 之一')

            if not isinstance(q.get('stem'), str) or not q['stem'].strip():
                errors.append(f'{qlabel}.stem 必须是非空字符串')
            if 'answer' not in q or q.get('answer') in (None, '', [], {}):
                errors.append(f'{qlabel}.answer 必须提供答案')
            qtype = q.get('type')
            if 'type' in q and qtype not in QUESTION_TYPES:
                errors.append(f'{qlabel}.type 必须是 {QUESTION_TYPES} 之一')
            if qtype == 'mcq':
                opts = q.get('options')
                if not isinstance(opts, list) or not (2 <= len(opts) <= 8):
                    errors.append(f'{qlabel}.options 必须是 2–8 个非空字符串数组')
            analysis = q.get('analysis')
            if not isinstance(analysis, list) or len(analysis) < 2:
                errors.append(f'{qlabel}.analysis 必须是至少 2 步的分步解析数组')
            origin = q.get('origin')
            if origin not in ('original', 'sourced'):
                errors.append(f'{qlabel}.origin 必须是 original 或 sourced')
            if not isinstance(q.get('source'), str) or not q['source'].strip():
                errors.append(f'{qlabel}.source 必须是非空字符串')

            for k in ('stem', 'answer'):
                if isinstance(q.get(k), str):
                    _, spans = extract_math_spans(q[k], f'{qlabel}.{k}', errors)
                    math_spans.extend(spans)
            for oi, opt in enumerate(q.get('options') or []):
                if isinstance(opt, str):
                    _, spans = extract_math_spans(opt, f'{qlabel}.options[{oi}]', errors)
                    math_spans.extend(spans)
            for j, st in enumerate(q.get('analysis') or []):
                if isinstance(st, str):
                    _, spans = extract_math_spans(st, f'{qlabel}.analysis[{j}]', errors)
                    math_spans.extend(spans)
            for hi, h_txt in enumerate(q.get('hints') or []):
                if isinstance(h_txt, str):
                    _, spans = extract_math_spans(h_txt, f'{qlabel}.hints[{hi}]', errors)
                    math_spans.extend(spans)
            if isinstance(q.get('zh_instruction'), str):
                _, spans = extract_math_spans(q['zh_instruction'], f'{qlabel}.zh_instruction', errors)
                math_spans.extend(spans)

            item = dict(q)
            item['subject'] = sid
            items.append(item)

    return items, errors, math_spans


def _resolve_expected_qids(sources, subject, kid):
    """从权威源查询课程应配套的旧题 ID 列表；权威源缺失或无对应知识卡时返回 None。"""
    if sources is None or subject not in sources or not isinstance(kid, str):
        return None
    subj_src = sources[subject]
    if subj_src['cards'].get(kid) is None:
        return None
    qbank = subj_src['questions']
    lesson_src = subj_src['lessons'].get(kid, {})
    expected_qids = list(lesson_src.get('question_ids') or [])
    for ext_id in (lesson_src.get('extension_ids') or []):
        if ext_id not in expected_qids:
            expected_qids.append(ext_id)
    if not expected_qids:
        expected_qids = [
            qid for qid, q in qbank.items() if q.get('knowledge_id') == kid
        ]
    return expected_qids


# ---------------------------------------------------------------------------
# 单课校验（7 项 + v2 多考点零超纲门禁）
# ---------------------------------------------------------------------------
def check_lesson_dict(data, path_hint=None, sources=None, curriculum_orders=None):
    """校验单节课程 dict，返回 (errors: list[str], math_spans: list[tuple])。"""
    errors = []
    math_spans = []
    fig_visible_fields = []

    if not isinstance(data, dict):
        return ['顶层必须是 JSON 对象'], []

    # --- 1. 结构检查 ---
    for req in REQUIRED_TOP_KEYS:
        if req not in data:
            errors.append(f'缺少顶层必填字段: {req}')

    subject = data.get('subject')
    if subject not in SUBJECT_ORDER:
        errors.append(f'subject 非法: {subject!r}，必须属于 {SUBJECT_ORDER}')
    if subject == 'english':
        allowed_opt = OPTIONAL_TOP_KEYS_ENGLISH
    elif subject == 'chinese':
        allowed_opt = OPTIONAL_TOP_KEYS_CHINESE
    else:
        allowed_opt = OPTIONAL_TOP_KEYS_COMMON
    allowed_top = set(REQUIRED_TOP_KEYS) | set(allowed_opt)
    extra_top = sorted(set(data.keys()) - allowed_top)
    if extra_top:
        errors.append(f'存在未定义的顶层字段（禁止混入旧 guide 字段）: {extra_top}')

    practice_version = data.get('practice_version')
    if 'practice_version' in data and practice_version not in ALLOWED_PRACTICE_VERSIONS:
        errors.append(
            f'practice_version 若出现必须属于 {ALLOWED_PRACTICE_VERSIONS}，实际为 {practice_version!r}'
        )

    kid = data.get('id')
    if not isinstance(kid, str) or not kid.strip():
        errors.append('id 必须是非空字符串')

    if path_hint is not None:
        if path_hint.stem != kid:
            errors.append(f'文件名 {path_hint.name} 与 id {kid!r} 不一致')
        if path_hint.parent.name != subject:
            errors.append(f'父目录 {path_hint.parent.name!r} 与 subject {subject!r} 不一致')

    for str_key in ('chapter', 'section', 'title', 'intro', 'positioning'):
        if not isinstance(data.get(str_key), str) or not data.get(str_key).strip():
            errors.append(f'{str_key} 必须是非空字符串')

    prereq = data.get('prerequisites')
    if not isinstance(prereq, list) or not all(isinstance(x, str) for x in prereq):
        errors.append('prerequisites 必须是字符串数组')

    if 'estimated_minutes' in data:
        est_min = data.get('estimated_minutes')
        if not (isinstance(est_min, int) and not isinstance(est_min, bool)):
            errors.append(
                f'estimated_minutes 必须是整数（禁止布尔值、小数或字符串），实际为 {est_min!r}'
            )
        elif not (15 <= est_min <= 50) or est_min % 5 != 0:
            errors.append(
                f'estimated_minutes 必须是 15–50 之间且末位为 0 或 5 的整数，实际为 {est_min}'
            )

    if 'figures' in data:
        _validate_figures_list(data['figures'], 'figures', errors, fig_visible_fields)

    if 'reading_material' in data:
        rm = data['reading_material']
        if not isinstance(rm, dict):
            errors.append('reading_material 必须是对象（禁止放空字符串或数组）')
        else:
            extra_rm = sorted(set(rm.keys()) - READING_MATERIAL_ALLOWED_KEYS)
            if extra_rm:
                errors.append(f'reading_material 含未定义字段: {extra_rm}')
            for req_rm in ('title', 'source', 'paragraphs'):
                if req_rm not in rm:
                    errors.append(f'reading_material 缺少必填字段: {req_rm}')
            for str_rm in ('title', 'source'):
                if str_rm in rm and (not isinstance(rm.get(str_rm), str) or not rm.get(str_rm).strip()):
                    errors.append(f'reading_material.{str_rm} 必须是非空字符串')
            for opt_rm in ('tag', 'guide'):
                if opt_rm in rm and (not isinstance(rm.get(opt_rm), str) or not rm.get(opt_rm).strip()):
                    errors.append(f'reading_material.{opt_rm} 若出现必须是非空字符串')
            paras = rm.get('paragraphs')
            if 'paragraphs' in rm:
                if not isinstance(paras, list) or not (1 <= len(paras) <= 12) or not all(isinstance(p, str) and p.strip() for p in paras):
                    errors.append('reading_material.paragraphs 必须是长度为 1–12 的非空字符串数组')
            if 'notes' in rm:
                notes = rm.get('notes')
                if not isinstance(notes, list) or not (1 <= len(notes) <= 12) or not all(isinstance(n, str) and n.strip() for n in notes):
                    errors.append('reading_material.notes 若出现必须是长度为 1–12 的非空字符串数组（无注释请省略）')

    intro = data.get('intro', '')
    if isinstance(intro, str) and intro.strip():
        intro_len = count_cjk_and_words(intro)
        if intro_len < 25:
            errors.append(f'intro 字数 {intro_len} 过短（至少 25 字，须把引入情境讲清楚）')

    positioning = data.get('positioning', '')
    if isinstance(positioning, str) and positioning.strip():
        pos_len = count_cjk_and_words(positioning)
        if pos_len < 35:
            errors.append(f'positioning 字数 {pos_len} 过短（至少 35 字，须交代专题位置与核心问题）')

    # sections 检查（2-4 节，支持 title, body, extension, comparison）
    sections = data.get('sections')
    if not isinstance(sections, list) or not (2 <= len(sections) <= 4):
        errors.append('sections 必须是长度为 2–4 的数组')
    else:
        for i, sec in enumerate(sections):
            label = f'sections[{i}]'
            if not isinstance(sec, dict):
                errors.append(f'{label} 必须是对象')
                continue
            extra_sec = set(sec.keys()) - SECTION_ALLOWED_KEYS
            if extra_sec:
                errors.append(f'{label} 含未定义字段: {sorted(extra_sec)}')
            for req_sec in ('title', 'body'):
                if req_sec not in sec:
                    errors.append(f'{label} 缺少必填字段: {req_sec}')
            stitle = sec.get('title')
            sbody = sec.get('body')
            if not isinstance(stitle, str) or not stitle.strip():
                errors.append(f'{label}.title 必须是非空字符串')
            elif BAD_SECTION_TITLE_PREFIX_RE.search(stitle.strip()):
                errors.append(f'{label}.title 禁止自带编号（编号由页面加）: {stitle!r}')
            if not isinstance(sbody, str) or not sbody.strip():
                errors.append(f'{label}.body 必须是非空字符串')
            else:
                sec_len = count_cjk_and_words(sbody)
                if sec_len < 150:
                    errors.append(f'{label}.body 字数 {sec_len} 过短（至少 150 字，需把底层机制与推导讲透）')
            if 'extension' in sec:
                ext = sec['extension']
                if not isinstance(ext, str) or not ext.strip():
                    errors.append(f'{label}.extension 若出现必须是非空字符串')
            if 'comparison' in sec:
                comp = sec['comparison']
                if not isinstance(comp, list) or not (2 <= len(comp) <= 6):
                    errors.append(f'{label}.comparison 若出现必须是长度为 2–6 的对比项数组')
                else:
                    for c_i, c_item in enumerate(comp):
                        if not isinstance(c_item, dict) or set(c_item.keys()) != {'case', 'judgment'}:
                            errors.append(f'{label}.comparison[{c_i}] 必须仅含 case 和 judgment 两个字段')
                        elif not all(isinstance(c_item[k], str) and c_item[k].strip() for k in ('case', 'judgment')):
                            errors.append(f'{label}.comparison[{c_i}] 的 case 和 judgment 必须是非空字符串')
            if 'figures' in sec:
                _validate_figures_list(sec['figures'], f'{label}.figures', errors, fig_visible_fields)

    # examples 检查（按知识点密度弹性配置 1–6 道；可选 title / origin / source；禁与课后题撞题）
    examples = data.get('examples')
    if not isinstance(examples, list) or not (1 <= len(examples) <= 6):
        errors.append('examples 必须是长度为 1–6 的数组（按本课知识点密度灵活配置，建议 1–5 道）')
    else:
        def _ex_sig(stem_txt, opts_list):
            ns = re.sub(r'\s+', '', stem_txt) if isinstance(stem_txt, str) else ''
            no = tuple(re.sub(r'\s+', '', o) for o in (opts_list or []) if isinstance(o, str))
            return (ns, no)

        seen_ex_sigs = set()
        for i, ex in enumerate(examples):
            label = f'examples[{i}]'
            if not isinstance(ex, dict):
                errors.append(f'{label} 必须是对象')
                continue
            extra_ex = set(ex.keys()) - EXAMPLE_ALLOWED_KEYS
            if extra_ex:
                errors.append(f'{label} 含未定义字段: {sorted(extra_ex)}')
            if 'title' in ex:
                etitle = ex.get('title')
                if not isinstance(etitle, str) or not etitle.strip():
                    errors.append(f'{label}.title 若出现必须是非空字符串')
                elif BAD_SECTION_TITLE_PREFIX_RE.search(etitle.strip()) or BAD_STEP_TITLE_RE.match(etitle.strip()):
                    errors.append(f'{label}.title 禁止自带编号或机械标签: {etitle!r}')
            for req_ex in ('problem', 'think', 'steps', 'answer', 'takeaway'):
                if req_ex not in ex:
                    errors.append(f'{label} 缺少必填字段: {req_ex}')
            for str_ex in ('problem', 'think', 'answer', 'takeaway'):
                if not isinstance(ex.get(str_ex), str) or not ex.get(str_ex).strip():
                    errors.append(f'{label}.{str_ex} 必须是非空字符串')
            if 'options' in ex:
                opts = ex['options']
                if not isinstance(opts, list) or not (2 <= len(opts) <= 8) or not all(
                    isinstance(o, str) and o.strip() for o in opts
                ):
                    errors.append(f'{label}.options 必须是 2–8 个非空字符串组成的数组')
                else:
                    if not ex.get('question_id'):
                        for oi, opt_text in enumerate(opts):
                            if re.match(r'^[A-H]\s*[\.．]\s*', opt_text.strip()):
                                errors.append(
                                    f'{label}.options[{oi}] 禁止自带选项字母前缀（如 "A. "，字母由前端自动渲染）: {opt_text!r}'
                                )
                    if len(set(o.strip() for o in opts)) != len(opts):
                        errors.append(f'{label}.options 中存在完全重复的选项文本')
            if 'origin' in ex or 'source' in ex:
                ex_origin = ex.get('origin')
                ex_source = ex.get('source')
                if 'origin' in ex and ex_origin not in ('original', 'sourced'):
                    errors.append(f'{label}.origin 若出现必须是 original 或 sourced')
                if 'source' in ex and (not isinstance(ex_source, str) or not ex_source.strip()):
                    errors.append(f'{label}.source 若出现必须是非空字符串')
                if ex_origin == 'original' and ex_source is not None and ex_source not in ORIGINAL_ALLOWED_SOURCES:
                    errors.append(
                        f'{label}.origin 为 original 时 source 必须标注「AI 原创」或「AI 原创（经典题型改编）」'
                    )
                elif ex_origin == 'sourced' and (
                    not isinstance(ex_source, str) or not ex_source.strip() or ex_source in ORIGINAL_ALLOWED_SOURCES
                ):
                    errors.append(f'{label}.origin 为 sourced 时 source 必须写核实过的来源，不能写「AI 原创」')
            if 'covers_sections' in ex:
                cs = ex.get('covers_sections')
                if (
                    not isinstance(cs, list)
                    or not cs
                    or not all(isinstance(x, int) and not isinstance(x, bool) for x in cs)
                ):
                    errors.append(f'{label}.covers_sections 若出现必须是非空整数列表（对应 sections 0 基索引）')
                else:
                    if len(cs) != len(set(cs)):
                        errors.append(f'{label}.covers_sections 中存在重复的小节索引: {cs!r}')
                    if isinstance(sections, list):
                        sec_n = len(sections)
                        oob = [x for x in cs if not (0 <= x < sec_n)]
                        if oob:
                            errors.append(
                                f'{label}.covers_sections 存在越界索引 {oob}（有效范围 0..{sec_n - 1}）'
                            )
            steps = ex.get('steps')
            if not isinstance(steps, list) or not (2 <= len(steps) <= 5):
                errors.append(f'{label}.steps 必须是长度为 2–5 的数组')
            else:
                for j, st in enumerate(steps):
                    slabel = f'{label}.steps[{j}]'
                    if not isinstance(st, dict) or set(st.keys()) != {'title', 'body'}:
                        errors.append(f'{slabel} 必须仅含 title 和 body')
                        continue
                    if not isinstance(st['title'], str) or not st['title'].strip():
                        errors.append(f'{slabel}.title 必须是非空字符串')
                    elif BAD_STEP_TITLE_RE.match(st['title'].strip()):
                        errors.append(
                            f'{slabel}.title 必须写具体动作，禁止写机械编号或空标签: {st["title"]!r}'
                        )
                    if not isinstance(st['body'], str) or not st['body'].strip():
                        errors.append(f'{slabel}.body 必须是非空字符串')
            if 'figures' in ex:
                _validate_figures_list(ex['figures'], f'{label}.figures', errors, fig_visible_fields)
            if isinstance(ex.get('problem'), str) and ex['problem'].strip():
                sig = _ex_sig(ex['problem'], ex.get('options') if isinstance(ex.get('options'), list) else None)
                if sig in seen_ex_sigs:
                    errors.append(f'{label} 与本课其他例题重复（题干与选项完全一致）')
                seen_ex_sigs.add(sig)

        # 防剧透：例题不得与本课 questions[] / retest[] 撞题（题干 + 选项联合比对）
        q_sigs = set()
        for fn in ('questions', 'retest'):
            for q in (data.get(fn) or []):
                if isinstance(q, dict) and isinstance(q.get('stem'), str) and q['stem'].strip():
                    q_sigs.add(_ex_sig(q['stem'], q.get('options') if isinstance(q.get('options'), list) else None))
        for i, ex in enumerate(examples):
            if isinstance(ex, dict) and isinstance(ex.get('problem'), str) and ex['problem'].strip():
                sig = _ex_sig(ex['problem'], ex.get('options') if isinstance(ex.get('options'), list) else None)
                if sig in q_sigs:
                    errors.append(f'examples[{i}] 与本课 questions[] / retest[] 撞题（禁止将随堂或重测题直接搬入例题剧透答案）')

    # pitfalls 检查
    pitfalls = data.get('pitfalls')
    if not isinstance(pitfalls, list) or not (2 <= len(pitfalls) <= 5):
        errors.append('pitfalls 必须是长度为 2–5 的字符串数组')
    else:
        for i, p in enumerate(pitfalls):
            if not isinstance(p, str) or not p.strip():
                errors.append(f'pitfalls[{i}] 必须是非空字符串')

    # summary 检查
    summary = data.get('summary')
    if not isinstance(summary, list) or not (3 <= len(summary) <= 5):
        errors.append('summary 必须是长度为 3–5 的字符串数组')
    else:
        for i, s in enumerate(summary):
            if not isinstance(s, str) or not s.strip():
                errors.append(f'summary[{i}] 必须是非空字符串')

    # tips 检查（可选：实用技巧与考场速查，1–4 条，每项仅含 title 与 body）
    if 'tips' in data:
        tips = data.get('tips')
        if not isinstance(tips, list) or not (1 <= len(tips) <= 4):
            errors.append('tips 若出现必须是长度为 1–4 的数组（无实用技巧请省略该字段，禁止放空数组）')
        else:
            for i, tip in enumerate(tips):
                tlabel = f'tips[{i}]'
                if not isinstance(tip, dict):
                    errors.append(f'{tlabel} 必须是对象')
                    continue
                extra_tip = set(tip.keys()) - TIP_ALLOWED_KEYS
                if extra_tip:
                    errors.append(f'{tlabel} 含未定义字段: {sorted(extra_tip)}')
                for req_tip in ('title', 'body'):
                    if req_tip not in tip or not isinstance(tip.get(req_tip), str) or not tip[req_tip].strip():
                        errors.append(f'{tlabel}.{req_tip} 必须是非空字符串')
                ttitle = tip.get('title')
                if isinstance(ttitle, str) and ttitle.strip():
                    if BAD_SECTION_TITLE_PREFIX_RE.search(ttitle.strip()) or BAD_STEP_TITLE_RE.match(ttitle.strip()):
                        errors.append(f'{tlabel}.title 禁止自带编号或机械标签: {ttitle!r}')

    # distinctions 检查（可选：整课易混概念辨析矩阵，按课所需设计，不需要辨析的课直接省略）
    if 'distinctions' in data:
        dists = data.get('distinctions')
        if not isinstance(dists, list) or len(dists) < 1:
            errors.append('distinctions 若出现必须是非空数组（本课无需概念辨析请直接省略该字段，禁止放空数组）')
        else:
            for i, dist in enumerate(dists):
                dlabel = f'distinctions[{i}]'
                if not isinstance(dist, dict):
                    errors.append(f'{dlabel} 必须是对象')
                    continue
                extra_dist = set(dist.keys()) - DISTINCTION_ALLOWED_KEYS
                if extra_dist:
                    errors.append(f'{dlabel} 含未定义字段: {sorted(extra_dist)}')
                dtitle = dist.get('title')
                if not isinstance(dtitle, str) or not dtitle.strip():
                    errors.append(f'{dlabel}.title 必须是非空字符串')
                elif BAD_SECTION_TITLE_PREFIX_RE.search(dtitle.strip()) or BAD_STEP_TITLE_RE.match(dtitle.strip()):
                    errors.append(f'{dlabel}.title 禁止自带编号或机械标签: {dtitle!r}')
                for opt_str_k in ('intro', 'dimension_label', 'takeaway'):
                    if opt_str_k in dist:
                        val = dist.get(opt_str_k)
                        if not isinstance(val, str) or not val.strip():
                            errors.append(f'{dlabel}.{opt_str_k} 若出现必须是非空字符串')
                concepts = dist.get('concepts')
                concepts_ok = (
                    isinstance(concepts, list)
                    and len(concepts) >= 2
                    and all(isinstance(c, str) and c.strip() for c in concepts)
                )
                if not concepts_ok:
                    errors.append(f'{dlabel}.concepts 必须是长度至少为 2 的非空字符串数组')
                rows = dist.get('rows')
                if not isinstance(rows, list) or len(rows) < 2:
                    errors.append(f'{dlabel}.rows 必须是长度至少为 2 的对比行数组')
                else:
                    for r_i, row in enumerate(rows):
                        rlabel = f'{dlabel}.rows[{r_i}]'
                        if not isinstance(row, dict):
                            errors.append(f'{rlabel} 必须是对象')
                            continue
                        extra_row = set(row.keys()) - DISTINCTION_ROW_ALLOWED_KEYS
                        if extra_row:
                            errors.append(f'{rlabel} 含未定义字段: {sorted(extra_row)}')
                        if not isinstance(row.get('dimension'), str) or not row['dimension'].strip():
                            errors.append(f'{rlabel}.dimension 必须是非空字符串')
                        vals = row.get('values')
                        if (
                            not isinstance(vals, list)
                            or not vals
                            or not all(isinstance(v, str) and v.strip() for v in vals)
                        ):
                            errors.append(f'{rlabel}.values 必须是非空字符串数组')
                        elif concepts_ok and len(vals) != len(concepts):
                            errors.append(
                                f'{rlabel}.values 长度（{len(vals)}）必须与 concepts 数量（{len(concepts)}）一致'
                            )

    expected_qids = _resolve_expected_qids(sources, subject, kid)
    questions_val = data.get('questions')
    # 一轮复习新课若替换过简的旧 practice[] 书面问答（docs/23 §1.5 & §4.4），
    # 或源知识卡无旧题，且本课 questions[] 已配齐 2–6 道正式必做题时，
    # 允许 practice 与 practice_guides 保持为空数组；否则一律拦截。
    allow_empty_practice = (
        isinstance(questions_val, list)
        and (2 <= len(questions_val) <= 6)
    )

    # practice 与 practice_guides 检查
    practice = data.get('practice')
    if (
        not isinstance(practice, list)
        or not all(isinstance(x, str) and x.strip() for x in practice)
        or (not practice and not allow_empty_practice)
    ):
        errors.append('practice 必须是非空题目 ID 字符串数组')
    elif len(practice) != len(set(practice)):
        errors.append('practice 中存在重复的题目 ID')

    practice_guides = data.get('practice_guides')
    if not isinstance(practice_guides, list) or (
        not practice_guides and not (allow_empty_practice and practice == [])
    ):
        errors.append('practice_guides 必须是非空数组，为每道随堂练习提供分步解析')
    else:
        if isinstance(practice, list) and [pg.get('question_id') for pg in practice_guides if isinstance(pg, dict)] != practice:
            errors.append('practice_guides 的 question_id 列表必须与 practice 完全一致且顺序相同')
        for i, pg in enumerate(practice_guides):
            pg_label = f'practice_guides[{i}]'
            if not isinstance(pg, dict):
                errors.append(f'{pg_label} 必须是对象')
                continue
            extra_pg = set(pg.keys()) - PRACTICE_GUIDE_ALLOWED_KEYS
            if extra_pg:
                errors.append(f'{pg_label} 含未定义字段: {sorted(extra_pg)}')
            if not isinstance(pg.get('question_id'), str) or not pg.get('question_id').strip():
                errors.append(f'{pg_label}.question_id 必须是非空字符串')
            if not isinstance(pg.get('mistake'), str) or not pg.get('mistake').strip():
                errors.append(f'{pg_label}.mistake 必须是非空字符串')
            pg_steps = pg.get('steps')
            if not isinstance(pg_steps, list) or not (2 <= len(pg_steps) <= 4):
                errors.append(f'{pg_label}.steps 必须是长度为 2–4 的分步数组')
            else:
                for j, st in enumerate(pg_steps):
                    slabel = f'{pg_label}.steps[{j}]'
                    if not isinstance(st, dict) or set(st.keys()) != {'title', 'body'}:
                        errors.append(f'{slabel} 必须仅含 title 和 body')
                        continue
                    if not isinstance(st['title'], str) or not st['title'].strip():
                        errors.append(f'{slabel}.title 必须是非空字符串')
                    elif BAD_STEP_TITLE_RE.match(st['title'].strip()):
                        errors.append(
                            f'{slabel}.title 必须写具体动作，禁止写机械编号或空标签: {st["title"]!r}'
                        )
                    if not isinstance(st['body'], str) or not st['body'].strip():
                        errors.append(f'{slabel}.body 必须是非空字符串')

    # questions[] / retest[] 检查：仅当字段出现时才强制校验（P2.5 任务 2 & 难易分级 2–6 题契约）。
    if 'questions' in data or 'retest' in data:
        # 必做题总量 = practice[] 保留引用 + questions[]，须为 2–6 道（按课难易分级）。
        practice_count = len(practice) if isinstance(practice, list) else 0
        question_ids = []
        if 'questions' in data:
            question_ids = _validate_new_questions_list(data['questions'], 'questions', kid, errors)

        required_total = practice_count + (len(data['questions']) if isinstance(data.get('questions'), list) else 0)
        if 'questions' not in data and practice_count > 6:
            pass
        elif not (2 <= required_total <= 6):
            errors.append(
                f'必做题总量（practice {practice_count} + questions '
                f'{len(data["questions"]) if isinstance(data.get("questions"), list) else 0}）'
                f'为 {required_total} 道，须为 2–6 道'
            )

        retest_ids = []
        if 'retest' in data:
            retest_ids = _validate_new_questions_list(data['retest'], 'retest', kid, errors)
            if isinstance(data['retest'], list) and len(data['retest']) < 2:
                errors.append(f'retest 重测题池至少 2 道，实际 {len(data["retest"])} 道')
        else:
            errors.append('出现 questions[] 时必须同时提供 retest[] 重测题池（至少 2 道）')

        # ID 不重复：questions[] 内、retest[] 内各自不重复；重测题不得与必做题重叠。
        if len(question_ids) != len(set(question_ids)):
            errors.append('questions[] 中存在重复的新增题 ID')
        if len(retest_ids) != len(set(retest_ids)):
            errors.append('retest[] 中存在重复的重测题 ID')
        mandatory_ids = set(question_ids)
        if isinstance(practice, list):
            mandatory_ids.update(x for x in practice if isinstance(x, str))
        overlap = sorted(set(retest_ids) & mandatory_ids)
        if overlap:
            errors.append(f'retest[] 题目 ID 与必做题重叠: {overlap}')

        # 题干不重复：本课 questions[] + retest[] 内严禁把同一题干换 ID 充当重测题（docs/26 §四）
        all_new_qs = [
            q for fn in ('questions', 'retest')
            for q in (data.get(fn) or [])
            if isinstance(q, dict) and isinstance(q.get('stem'), str) and q['stem'].strip()
        ]
        seen_stems = set()
        for q in all_new_qs:
            norm_stem = re.sub(r'\s+', '', q['stem'])
            if norm_stem in seen_stems:
                errors.append(f'questions[] / retest[] 中存在重复题干（禁止同题换 ID 充数）: {q.get("id")!r}')
            seen_stems.add(norm_stem)

        # 防出题漂移硬门禁 1：局部窗口 pattern 防连发 + 同母型上限（docs/26 §1.5 修订）
        # - retest[] 相邻 3 题窗口内（连续 2 轮范围）严禁重复同一 pattern；
        # - 全课（questions[] + retest[]）同一 pattern 最多 2 道独立变式（骨架相似度 >=80% 仍终身硬拦截）。
        pattern_total_hits = {}
        for q in (data.get('questions') or []):
            if isinstance(q, dict) and isinstance(q.get('pattern'), str) and q['pattern'].strip():
                pkey = q['pattern'].strip().casefold()
                pattern_total_hits.setdefault(pkey, []).append(q.get('id') or 'questions')
        retest_list = data.get('retest') or []
        retest_pat_positions = {}
        for ri, q in enumerate(retest_list):
            if not isinstance(q, dict):
                continue
            pat_raw = q.get('pattern')
            if not isinstance(pat_raw, str) or not pat_raw.strip():
                continue
            pat_raw = pat_raw.strip()
            pkey = pat_raw.casefold()
            qid_cur = q.get('id') or f'retest[{ri}]'
            if pkey in retest_pat_positions:
                prev_ri, prev_qid = retest_pat_positions[pkey]
                if ri - prev_ri <= 2:
                    errors.append(
                        f'retest[] 局部窗口防连发门禁：{qid_cur} 与近邻题 {prev_qid} 共用同一 pattern {pat_raw!r}'
                        '（相邻 3 题窗口内严禁连发同一思维母型）'
                    )
            retest_pat_positions[pkey] = (ri, qid_cur)
            hit_list = pattern_total_hits.setdefault(pkey, [])
            hit_list.append(qid_cur)
            if len(hit_list) > 2:
                errors.append(
                    f'retest[] 母型复频门禁：{qid_cur} 使本课 pattern {pat_raw!r} 累计达 {len(hit_list)} 次'
                    f'（{hit_list}，同课同一核心母型最多允许 2 道不同题型/视角变式）'
                )

        # retest[] 核心题（tier == "core"）保底守卫：确保巩固轮有足够核心题可抽，不断粮不越级
        if isinstance(retest_list, list) and len(retest_list) >= 2:
            core_retest_cnt = sum(
                1 for q in retest_list if isinstance(q, dict) and question_effective_tier(q) == 'core'
            )
            if core_retest_cnt < 2:
                errors.append(
                    f'retest[] 核心题保底门禁：本课 retest[] 中 core 题仅 {core_retest_cnt} 道（至少须保留 2 道 core 题供巩固轮使用）'
                )

        # 防出题漂移硬门禁 2：同课 AI 原创题换皮克隆拦截（仅检 origin == "original"，绝不误杀 sourced 真题）
        orig_qs_with_sk = []
        for fn in ('questions', 'retest'):
            for q in (data.get(fn) or []):
                if (
                    isinstance(q, dict)
                    and q.get('origin') == 'original'
                    and isinstance(q.get('stem'), str)
                    and q['stem'].strip()
                ):
                    sk = stem_skeleton(q['stem'])
                    orig_qs_with_sk.append((fn, q.get('id') or fn, sk))
        for i in range(len(orig_qs_with_sk)):
            fn1, qid1, sk1 = orig_qs_with_sk[i]
            if len(sk1) < CLONE_MIN_SKELETON_LEN:
                continue
            for j in range(i + 1, len(orig_qs_with_sk)):
                fn2, qid2, sk2 = orig_qs_with_sk[j]
                if len(sk2) < CLONE_MIN_SKELETON_LEN:
                    continue
                if tuple(sorted((str(qid1), str(qid2)))) in LEGACY_CLONE_EXEMPT_PAIRS:
                    continue
                sim = _skeleton_pair_similarity(sk1, sk2)
                if sim >= CLONE_HARD_THRESHOLD:
                    errors.append(
                        f'同课 AI 原创题换皮克隆门禁：{qid1}（{fn1}）与 {qid2}（{fn2}）'
                        f'题干骨架相似度达 {int(round(sim * 100))}%（阈值 {int(CLONE_HARD_THRESHOLD * 100)}%），'
                        '严禁换数字/换字母克隆原题，请改为新视角高思维母型'
                    )

        # retire_retry_to 闭环校验 + 基础概念/英语语法课 retest 伪简答防复发护栏
        retest_by_id = {
            q.get('id'): q for q in (data.get('retest') or [])
            if isinstance(q, dict) and isinstance(q.get('id'), str)
        }
        for fn in ('questions', 'retest'):
            for qi, q in enumerate(data.get(fn) or []):
                if not isinstance(q, dict):
                    continue
                qid_cur = q.get('id') or ''
                qlabel = f'{fn}[{qi}] ({qid_cur})'
                rrt = q.get('retire_retry_to')
                if isinstance(rrt, str) and rrt.strip():
                    target_id = rrt.strip()
                    target_q = retest_by_id.get(target_id)
                    if not target_q:
                        errors.append(
                            f'{qlabel}.retire_retry_to 指向 {target_id!r}，但该题不存在于本课 retest[] 中'
                        )
                    else:
                        t_eff = target_q.get('type') or ('mcq' if target_q.get('options') else 'fill')
                        if t_eff == 'open':
                            errors.append(
                                f'{qlabel}.retire_retry_to 目标题 {target_id!r} 不可为 open 题（须替换为 mcq 或 fill 短题）'
                            )
                        if target_q.get('retire_retry_to'):
                            errors.append(
                                f'{qlabel}.retire_retry_to 目标题 {target_id!r} 不可再次链式重定向'
                            )
                # 防伪简答复发护栏：化生基础概念课（<=25m）与英语语法课的 retest[] 禁新增 open 简答题
                est_mins = data.get('estimated_minutes')
                eff_type = q.get('type') or ('mcq' if q.get('options') else 'fill')
                is_concept_or_eng_retest = (
                    fn == 'retest'
                    and eff_type == 'open'
                    and qid_cur not in LEGACY_ESSAY_OPEN_EXEMPT_IDS
                    and (
                        (subject == 'english' and isinstance(kid, str) and kid.startswith('GRAM-'))
                        or (subject in ('chemistry', 'biology') and isinstance(est_mins, (int, float)) and est_mins <= 25)
                    )
                )
                if is_concept_or_eng_retest:
                    errors.append(
                        f'{qlabel} 命中防伪简答门禁：化生基础概念课（<=25min）与英语语法课的 retest[] '
                        '严禁新增大段文字 open 简答题，请改写为高考风选择题（mcq）或精炼短空题（fill）'
                    )

        # 多考点主归属与防超纲静态门禁：
        # 1) 任何带 knowledge_ids 的题，其知识点必须全部存在于本学科词表、knowledge_ids[0] 必须等于本课主考点 id，
        #    且所有考查知识点排位均不得晚于本课；
        # 2) practice_version in ('v2', 'v4') 的课程，questions[] 与 retest[] 每道题必须提供 knowledge_ids；
        # 3) 隐式超纲考点指纹扫描：拦截漏标晚位考点的未作答/新编题（历史存量走只减不增基线 LEGACY_IMPLICIT_SYLLABUS_IDS）。
        is_v2_plus = practice_version in ('v2', 'v4')
        valid_cards = set(sources[subject]['cards'].keys()) if (sources and subject in sources) else set()
        pos_map = {}
        if sources and subject in sources:
            orders = _get_curriculum_orders(sources, curriculum_orders)
            order_list = orders.get(subject) or []
            pos_map = {k: idx for idx, k in enumerate(order_list)}
        for fn in ('questions', 'retest'):
            for qi, q in enumerate(data.get(fn) or []):
                if not isinstance(q, dict):
                    continue
                qlabel = f'{fn}[{qi}]'
                qid_cur = q.get('id') or ''
                kids_val = q.get('knowledge_ids')
                if is_v2_plus and not isinstance(kids_val, list):
                    errors.append(f'{qlabel} ({qid_cur}) 在 practice_version="{practice_version}" 课程中必须提供 knowledge_ids[] 多考点标签')
                elif isinstance(kids_val, list) and kids_val:
                    if valid_cards:
                        unknown = [k for k in kids_val if k not in valid_cards]
                        if unknown:
                            errors.append(f'{qlabel}.knowledge_ids 含无效知识点: {unknown}')
                    if isinstance(kid, str):
                        if kid not in kids_val:
                            errors.append(f'{qlabel}.knowledge_ids ({qid_cur}) 必须包含本课 id {kid!r}')
                        elif kids_val[0] != kid:
                            errors.append(
                                f'{qlabel}.knowledge_ids ({qid_cur}) 首位元素必须为本课主考点 {kid!r}（当前为 {kids_val[0]!r}，保证与跨考点错题归属同源）'
                            )
                        if kid in pos_map:
                            cur_pos = pos_map[kid]
                            for k in kids_val:
                                if k in pos_map and pos_map[k] > cur_pos:
                                    errors.append(
                                        f'{qlabel} ({qid_cur}) 超前考查未学知识点 {k}'
                                        f'（课表第 {pos_map[k] + 1} 课 > 本课 {kid} 第 {cur_pos + 1} 课），'
                                        f'请移入 content/lessons/routed/{subject}.json 并补纯本课新题'
                                    )
                if pos_map and isinstance(kid, str) and qid_cur not in LEGACY_IMPLICIT_SYLLABUS_IDS:
                    for req_kid, desc, req_pos, cur_pos in detect_implicit_syllabus_issues(subject, kid, q, pos_map):
                        errors.append(
                            f'{qlabel} ({qid_cur}) 命中隐式超纲防漏标门禁：疑似考查晚位考点 {req_kid}（{desc}，第 {req_pos + 1} 课 > 本课第 {cur_pos + 1} 课），'
                            f'请补全 knowledge_ids[] 移入 content/lessons/routed/{subject}.json 或改写为纯本课 core 题'
                        )
    elif practice_version in ('v2', 'v4'):
        errors.append(f'practice_version="{practice_version}" 课程必须同时提供 questions[] 与 retest[]')

    # v4 硬门禁（仅当 practice_version == 'v4' 时激活；对存量 311 课零破坏）：
    if practice_version == 'v4':
        if isinstance(examples, list) and examples:
            covered_secs = set()
            for ei, ex in enumerate(examples):
                if not isinstance(ex, dict):
                    continue
                elabel = f'examples[{ei}]'
                if not isinstance(ex.get('title'), str) or not ex['title'].strip():
                    errors.append(f'practice_version="v4" 标杆例题门禁：{elabel} 必须提供非空 title')
                if ex.get('origin') not in ('original', 'sourced'):
                    errors.append(f'practice_version="v4" 标杆例题门禁：{elabel} 必须提供合法 origin（original 或 sourced）')
                if not isinstance(ex.get('source'), str) or not ex['source'].strip():
                    errors.append(f'practice_version="v4" 标杆例题门禁：{elabel} 必须提供非空 source')
                cs = ex.get('covers_sections')
                if (
                    not isinstance(cs, list)
                    or not cs
                    or not all(isinstance(x, int) and not isinstance(x, bool) for x in cs)
                ):
                    errors.append(f'practice_version="v4" 标杆例题门禁：{elabel} 必须提供非空 covers_sections[]')
                else:
                    covered_secs.update(cs)
                if subject == 'english':
                    has_zh_prob = _has_cjk(ex.get('problem'))
                    has_zh_gloss = isinstance(ex.get('think'), str) and bool(
                        ENGLISH_EXAMPLE_ZH_HINT_RE.search(ex['think'])
                    )
                    if not (has_zh_prob or has_zh_gloss):
                        errors.append(
                            f'practice_version="v4" 英语例题语义辅助门禁：{elabel} 的 problem 或译文区须含中文语义辅助'
                        )
            if isinstance(sections, list) and sections:
                expected_secs = set(range(len(sections)))
                missing_secs = sorted(expected_secs - covered_secs)
                if missing_secs:
                    errors.append(
                        f'practice_version="v4" 例题全小节覆盖门禁：examples[].covers_sections 并集漏盖正文小节 '
                        f'{missing_secs}（须完整覆盖 0..{len(sections) - 1} 全部小节）'
                    )
        if subject == 'english':
            for qi, q in enumerate(data.get('questions') or []):
                if not isinstance(q, dict):
                    continue
                if not (_has_cjk(q.get('stem')) or _has_cjk(q.get('zh_instruction'))):
                    errors.append(
                        f'practice_version="v4" 英语中文设问门禁：questions[{qi}] ({q.get("id")}) 的 '
                        'stem 或 zh_instruction 至少其一须含中文（老题保 stem 锚点、中文设问挂 zh_instruction）'
                    )

    # meta 检查
    meta = data.get('meta')
    if not isinstance(meta, dict):
        errors.append('meta 必须是对象')
    else:
        if meta.get('human_reviewed') is not False:
            errors.append('meta.human_reviewed 在未经人工审校前必须为 false')
        if not meta.get('source'):
            errors.append('meta.source 必须非空')
        if 'open_questions' in meta and not isinstance(meta['open_questions'], list):
            errors.append('meta.open_questions 必须是数组')
        if 'issues' in meta and not isinstance(meta['issues'], list):
            errors.append('meta.issues 必须是数组')

    # 收集所有学生可见文本字段以进行规则 2 / 3 / 4 / 5 / 7 检查
    # (field_label, text, is_verbatim_problem)
    visible_fields = list(fig_visible_fields)
    for k in ('intro', 'positioning'):
        if isinstance(data.get(k), str):
            visible_fields.append((k, data[k], False))
    if isinstance(data.get('reading_material'), dict):
        rm_obj = data['reading_material']
        for rmk in ('tag', 'title', 'source', 'guide'):
            if isinstance(rm_obj.get(rmk), str):
                visible_fields.append((f'reading_material.{rmk}', rm_obj[rmk], False))
        for p_i, p_txt in enumerate(rm_obj.get('paragraphs') or []):
            if isinstance(p_txt, str):
                visible_fields.append((f'reading_material.paragraphs[{p_i}]', p_txt, True))
        for n_i, n_txt in enumerate(rm_obj.get('notes') or []):
            if isinstance(n_txt, str):
                visible_fields.append((f'reading_material.notes[{n_i}]', n_txt, True))
    for i, sec in enumerate(data.get('sections') or []):
        if isinstance(sec, dict):
            for k in ('title', 'body', 'extension'):
                if isinstance(sec.get(k), str):
                    visible_fields.append((f'sections[{i}].{k}', sec[k], False))
            for c_i, c_item in enumerate(sec.get('comparison') or []):
                if isinstance(c_item, dict):
                    for ck in ('case', 'judgment'):
                        if isinstance(c_item.get(ck), str):
                            visible_fields.append((f'sections[{i}].comparison[{c_i}].{ck}', c_item[ck], False))
    # 预收集旧知识卡母题题干，用于区分旧卡逐字母题（豁免历史系统词误伤）与新编标杆例题
    legacy_card_ex_prompts = set()
    if sources is not None and subject in sources and isinstance(kid, str):
        _src_card = sources[subject]['cards'].get(kid)
        if isinstance(_src_card, dict):
            for _cex in (_src_card.get('examples') or []):
                _zh = (_cex.get('zh') or '').strip()
                _zh_clean = re.sub(r'^【[^】]+】\s*', '', _zh)
                if _zh:
                    legacy_card_ex_prompts.add(_zh)
                if _zh_clean:
                    legacy_card_ex_prompts.add(_zh_clean)
        for _qid, _qobj in sources[subject]['questions'].items():
            if _qobj.get('knowledge_id') == kid and _qobj.get('context'):
                legacy_card_ex_prompts.add(re.sub(r'^【[^】]+】\s*', '', _qobj['context'].strip()))

    legacy_example_indices = set()
    for i, ex in enumerate(data.get('examples') or []):
        if isinstance(ex, dict):
            is_legacy_anchor_ex = bool(ex.get('question_id')) or (
                isinstance(ex.get('problem'), str) and ex['problem'] in legacy_card_ex_prompts
            )
            if is_legacy_anchor_ex:
                legacy_example_indices.add(i)
            if isinstance(ex.get('title'), str):
                visible_fields.append((f'examples[{i}].title', ex['title'], False))
            if isinstance(ex.get('problem'), str):
                visible_fields.append((f'examples[{i}].problem', ex['problem'], True))
            for opt_i, opt in enumerate(ex.get('options') or []):
                if isinstance(opt, str):
                    visible_fields.append((f'examples[{i}].options[{opt_i}]', opt, True))
            for k in ('think', 'answer', 'takeaway'):
                if isinstance(ex.get(k), str):
                    visible_fields.append((f'examples[{i}].{k}', ex[k], False))
            for j, st in enumerate(ex.get('steps') or []):
                if isinstance(st, dict):
                    if isinstance(st.get('title'), str):
                        visible_fields.append((f'examples[{i}].steps[{j}].title', st['title'], False))
                    if isinstance(st.get('body'), str):
                        visible_fields.append((f'examples[{i}].steps[{j}].body', st['body'], False))
    for i, p in enumerate(data.get('pitfalls') or []):
        if isinstance(p, str):
            visible_fields.append((f'pitfalls[{i}]', p, False))
    for i, s in enumerate(data.get('summary') or []):
        if isinstance(s, str):
            visible_fields.append((f'summary[{i}]', s, False))
    for i, tip in enumerate(data.get('tips') or []):
        if isinstance(tip, dict):
            if isinstance(tip.get('title'), str):
                visible_fields.append((f'tips[{i}].title', tip['title'], False))
            if isinstance(tip.get('body'), str):
                visible_fields.append((f'tips[{i}].body', tip['body'], False))
    for i, dist in enumerate(data.get('distinctions') or []):
        if isinstance(dist, dict):
            for dk in ('title', 'intro', 'dimension_label', 'takeaway'):
                if isinstance(dist.get(dk), str):
                    visible_fields.append((f'distinctions[{i}].{dk}', dist[dk], False))
            for ci, cname in enumerate(dist.get('concepts') or []):
                if isinstance(cname, str):
                    visible_fields.append((f'distinctions[{i}].concepts[{ci}]', cname, False))
            for ri, row in enumerate(dist.get('rows') or []):
                if isinstance(row, dict):
                    if isinstance(row.get('dimension'), str):
                        visible_fields.append((f'distinctions[{i}].rows[{ri}].dimension', row['dimension'], False))
                    for vi, vtxt in enumerate(row.get('values') or []):
                        if isinstance(vtxt, str):
                            visible_fields.append((f'distinctions[{i}].rows[{ri}].values[{vi}]', vtxt, False))
    for i, pg in enumerate(data.get('practice_guides') or []):
        if isinstance(pg, dict):
            if isinstance(pg.get('mistake'), str):
                visible_fields.append((f'practice_guides[{i}].mistake', pg['mistake'], False))
            for j, st in enumerate(pg.get('steps') or []):
                if isinstance(st, dict):
                    if isinstance(st.get('title'), str):
                        visible_fields.append((f'practice_guides[{i}].steps[{j}].title', st['title'], False))
                    if isinstance(st.get('body'), str):
                        visible_fields.append((f'practice_guides[{i}].steps[{j}].body', st['body'], False))
    # 新增题 / 重测题的题干、选项、分步解析与来源标注同样走禁用词 / 术语 / 格式 / KaTeX 检查；
    # 仅 origin == 'sourced' 真题原文按逐字题目对待（is_verbatim=True），
    # AI 原创题（origin == 'original'）的题干与选项正式纳入超长病句与公式排版守卫（存量超长题干走只减不增棘轮基线）。
    long_stem_exempt_labels = set()
    for field_name in ('questions', 'retest'):
        for i, q in enumerate(data.get(field_name) or []):
            if not isinstance(q, dict):
                continue
            qlabel = f'{field_name}[{i}]'
            qid_cur = q.get('id') if isinstance(q.get('id'), str) else ''
            is_sourced_q = (q.get('origin') == 'sourced')
            if not is_sourced_q and qid_cur in LEGACY_LONG_STEM_IDS:
                long_stem_exempt_labels.add(f'{qlabel}.stem')
            for k in ('stem', 'answer'):
                if isinstance(q.get(k), str):
                    visible_fields.append((f'{qlabel}.{k}', q[k], is_sourced_q if k == 'stem' else False))
            for oi, opt in enumerate(q.get('options') or []):
                if isinstance(opt, str):
                    visible_fields.append((f'{qlabel}.options[{oi}]', opt, is_sourced_q))
            for j, st in enumerate(q.get('analysis') or []):
                if isinstance(st, str):
                    visible_fields.append((f'{qlabel}.analysis[{j}]', st, False))
            for r_i, rub in enumerate(q.get('rubric') or []):
                if isinstance(rub, str):
                    visible_fields.append((f'{qlabel}.rubric[{r_i}]', rub, False))
            for a_i, acc in enumerate(q.get('accepted') or []):
                if isinstance(acc, str):
                    visible_fields.append((f'{qlabel}.accepted[{a_i}]', acc, True))
            if isinstance(q.get('pattern'), str) and q['pattern'].strip():
                visible_fields.append((f'{qlabel}.pattern', q['pattern'], False))
            for hi, h_txt in enumerate(q.get('hints') or []):
                if isinstance(h_txt, str):
                    visible_fields.append((f'{qlabel}.hints[{hi}]', h_txt, False))
            if isinstance(q.get('zh_instruction'), str) and q['zh_instruction'].strip():
                visible_fields.append((f'{qlabel}.zh_instruction', q['zh_instruction'], False))
            for ci, ch in enumerate(q.get('zh_chunks') or []):
                if isinstance(ch, dict) and isinstance(ch.get('zh'), str) and ch['zh'].strip():
                    visible_fields.append((f'{qlabel}.zh_chunks[{ci}].zh', ch['zh'], False))

    # --- 2 & 3 & 5. 禁用词、术语边界、数字与符号格式、公式提取 ---
    subj_oos = OUT_OF_SYLLABUS_BY_SUBJECT.get(subject, ())
    all_oos = OUT_OF_SYLLABUS_COMMON + subj_oos
    documented_issues = ' '.join((meta or {}).get('issues') or []) if isinstance(meta, dict) else ''

    for flabel, text, is_verbatim in visible_fields:
        stripped_text, spans = extract_math_spans(text, flabel, errors)
        math_spans.extend(spans)
        check_math_formatting(
            subject,
            text,
            spans,
            flabel,
            errors,
            is_verbatim=is_verbatim,
            check_mcq_lines=('.analysis[' in flabel),
        )

        # 方括号标签
        if BRACKET_TAG_RE.search(text):
            errors.append(f'{flabel}: 含禁用方括号标签 {BRACKET_TAG_RE.findall(text)}')

        # Markdown 加粗星号 **：仅允许 sections[].body 与 reading_material.paragraphs[] 使用单行、45 字以内的成对 **重点** 强调
        if '**' in stripped_text:
            if re.match(r'^(?:sections\[\d+\]\.body|reading_material\.paragraphs\[\d+\])$', flabel):
                rem = re.sub(
                    r'\*\*([^*\n]{1,45})\*\*',
                    lambda m: m.group(1) if m.group(1).strip() else m.group(0),
                    stripped_text,
                )
                if '**' in rem:
                    errors.append(
                        f'{flabel}: 含未闭合、空内容或超过 45 字的 Markdown 星号 **'
                        '（仅允许单行、45 字以内的成对 **重点** 强调）'
                    )
            else:
                errors.append(f'{flabel}: 含裸露的 Markdown 星号 **（课程 JSON 正文请用纯文本与公式，勿塞入 **）')

        # 感叹号（检查中文感叹号及公式外英文感叹号）
        if '！' in stripped_text or '!' in stripped_text:
            errors.append(f'{flabel}: 含有感叹号（违反语气平和规则）')

        # Emoji
        if EMOJI_RE.search(text):
            errors.append(f'{flabel}: 含有 Emoji 符号')

        # 系统内部用语、营销口号、空洞副词（仅逐字保真的旧锚点例题原题干/选项豁免系统词误伤；新编标杆例题照常严检）
        ex_m = re.match(r'^examples\[(\d+)\]\.(?:problem|options\[\d+\])$', flabel)
        exempt_sys_word = bool(is_verbatim and ex_m and int(ex_m.group(1)) in legacy_example_indices)
        if not exempt_sys_word:
            for w in FORBIDDEN_SYSTEM_WORDS:
                if w in text:
                    errors.append(f'{flabel}: 含禁用系统内部用语 {w!r}')
        for w in FORBIDDEN_MARKETING_WORDS:
            if w in text:
                errors.append(f'{flabel}: 含禁用营销口号 {w!r}')
        for w in FORBIDDEN_EMPTY_ADVERBS:
            if w in text:
                errors.append(f'{flabel}: 含禁用空洞副词 {w!r}')

        # 脱离高中求解的纯大学高阶术语
        for w in all_oos:
            if w in text:
                if is_verbatim and w in documented_issues:
                    continue
                errors.append(f'{flabel}: 含超纲或禁用术语 {w!r}')

        # 缩写小数（如 .50）
        if ABBREV_DECIMAL_RE.search(text):
            errors.append(f'{flabel}: 存在缩写小数（如 .50），应写完整为 0.50')

        # 公式外裸露 LaTeX 命令
        no_code_text = re.sub(r'`[^`]+`', '', stripped_text)
        if BARE_LATEX_RE.search(no_code_text):
            errors.append(
                f'{flabel}: 公式 $...$ 之外存在裸露的 LaTeX 命令 {BARE_LATEX_RE.findall(no_code_text)}'
            )

        # 公式外无下标的裸露化学式
        if BARE_CHEM_RE.search(no_code_text):
            errors.append(
                f'{flabel}: 存在未加下标或未放入公式的裸露化学式 {BARE_CHEM_RE.findall(no_code_text)}'
            )

        # --- 4. 防超长不喘气病句检查（针对非逐字题干的作者正文与 AI 原创题干/选项） ---
        if not is_verbatim and not flabel.endswith('.title') and flabel not in long_stem_exempt_labels:
            for sent in split_sentences(text):
                slen = normalize_for_sentence_len(sent)
                if slen > MAX_CLAUSE_RUNON_CHARS:
                    errors.append(
                        f'{flabel}: 单句字数 {slen} 超过防病句上限 {MAX_CLAUSE_RUNON_CHARS} 字，请用分号或句号自然断开: {sent!r}'
                    )

    # 先举例子再讲规律：检查 intro 与 sections[0].body 开头
    if isinstance(intro, str) and DEFINITION_START_RE.search(intro.strip()):
        errors.append('intro 一开头直接给出定义或公式，违反“先举例子，再讲规律”')
    if isinstance(sections, list) and sections and isinstance(sections[0], dict):
        first_body = sections[0].get('body', '').strip()
        if DEFINITION_START_RE.search(first_body):
            errors.append('sections[0].body 一开头直接给出定义或公式，违反“先举例子，再讲规律”')
        opening_text = (intro or '') + ' ' + first_body
        if opening_text.count('不等于') > 1:
            errors.append('intro 与 sections[0] 开头出现多次“不等于”辨析，应移到 comparison 或 pitfalls')

    # --- 6. 锚点不变检查 ---
    if sources is not None and subject in sources and isinstance(kid, str):
        subj_src = sources[subject]
        card = subj_src['cards'].get(kid)
        if card is None:
            errors.append(f'锚点错误: {subject} 知识卡中不存在 id {kid!r}')
        else:
            if data.get('title') != card.get('nameCn'):
                errors.append(
                    f'锚点错误: title {data.get("title")!r} 与源知识卡 nameCn {card.get("nameCn")!r} 不一致'
                )
            card_prereq = card.get('prereq', [])
            if data.get('prerequisites') != card_prereq:
                errors.append(
                    f'锚点错误: prerequisites {data.get("prerequisites")!r} 与源知识卡 prereq {card_prereq!r} 不一致'
                )

            # 校验 practice 题目 ID 与顺序
            qbank = subj_src['questions']
            if isinstance(practice, list):
                for qid in practice:
                    qobj = qbank.get(qid)
                    if qobj is None:
                        errors.append(f'锚点错误: practice 题目 ID {qid!r} 在题库中不存在')
                    elif qobj.get('knowledge_id') != kid:
                        errors.append(
                            f'锚点错误: practice 题目 {qid!r} 的 knowledge_id 为 {qobj.get("knowledge_id")!r}，不等于 {kid!r}'
                        )
                if expected_qids is not None and practice != expected_qids:
                    q_list = data.get('questions')
                    required_total = len(practice) + (len(q_list) if isinstance(q_list, list) else 0)
                    has_replacement_questions = isinstance(q_list, list) and len(q_list) >= 1 and 2 <= required_total <= 6
                    if has_replacement_questions:
                        expected_iter = iter(expected_qids)
                        if not all(qid in expected_iter for qid in practice):
                            errors.append(
                                f'锚点错误: practice 题目列表/顺序 {practice!r} 不是源课程题目列表 {expected_qids!r} 的有序子序列'
                            )
                    else:
                        errors.append(
                            f'锚点错误: practice 题目列表/顺序 {practice!r} 与源课程题目顺序 {expected_qids!r} 不一致'
                        )

            # 校验 examples 中显式引用旧题库锚点（question_id）的题干与选项一字不改；
            # 未绑定 question_id 的例题允许按高三一轮水准自编或改编，不再锁死早期旧知识卡母题。
            for i, ex in enumerate(data.get('examples') or []):
                if not isinstance(ex, dict):
                    continue
                prob = ex.get('problem', '')
                qid = ex.get('question_id')
                if qid:
                    qobj = qbank.get(qid)
                    if qobj is None:
                        errors.append(f'examples[{i}].question_id {qid!r} 在题库中不存在')
                    else:
                        if qobj.get('knowledge_id') != kid:
                            errors.append(
                                f'examples[{i}].question_id {qid!r} 属于 {qobj.get("knowledge_id")!r}，不属于本课 {kid!r}'
                            )
                        if prob != qobj.get('prompt'):
                            errors.append(
                                f'锚点错误: examples[{i}].problem 与题库 {qid} 的 prompt 不一致（必须一字不改）'
                            )
                        if qobj.get('type') == 'mcq':
                            if ex.get('options') != qobj.get('options'):
                                errors.append(
                                    f'锚点错误: examples[{i}].options 与题库 {qid} 的 options 不一致（必须一字不改）'
                                )

    return errors, math_spans


# ---------------------------------------------------------------------------
# 7. KaTeX 真实排版验证（Node + assets/vendor/katex/katex.min.js）
# ---------------------------------------------------------------------------
def verify_katex_spans(spans):
    """调用 node 与仓库内置 katex.min.js 对所有提取出的公式做真实排版检查。"""
    if not spans:
        return []
    if not KATEX_JS.is_file():
        return [f'找不到仓库内置 KaTeX 引擎: {KATEX_JS}']

    payload = [
        {'expr': expr, 'display': bool(is_disp), 'label': label}
        for expr, is_disp, label in spans
    ]
    node_script = (
        'const fs = require("fs");\n'
        'const katex = require(process.argv[1]);\n'
        'const items = JSON.parse(fs.readFileSync(0, "utf8"));\n'
        'const errs = [];\n'
        'for (const it of items) {\n'
        '  try {\n'
        '    katex.renderToString(it.expr, { throwOnError: true, displayMode: it.display, strict: false });\n'
        '  } catch (e) {\n'
        '    errs.push(it.label + " 公式排版失败 [" + it.expr + "]: " + e.message);\n'
        '  }\n'
        '}\n'
        'console.log(JSON.stringify(errs));\n'
    )
    proc = subprocess.run(
        ['node', '-e', node_script, str(KATEX_JS)],
        input=json.dumps(payload, ensure_ascii=False),
        capture_output=True,
        text=True,
        encoding='utf-8',
        check=False,
    )
    if proc.returncode != 0:
        return [f'调用 Node 执行 KaTeX 检查失败: {proc.stderr.strip()}']
    return json.loads(proc.stdout.strip() or '[]')


# ---------------------------------------------------------------------------
# Markdown 预览渲染（完整呈现五段式深度讲义）
# ---------------------------------------------------------------------------
def _render_figures_md(figs, asset_prefix, lines):
    """在 Markdown 预览的对应位置渲染内嵌配图与读图说明。"""
    if not figs:
        return
    for fg in figs:
        title = fg.get('title', '课程配图')
        caption = fg.get('caption', '')
        if fg.get('asset'):
            rel_url = asset_prefix + fg['asset'].replace('\\', '/')
            lines.append(f'![{title}]({rel_url})')
            lines.append('')
        lines.append(f'> **{title}**：{caption}')
        lines.append('')


def render_lesson_markdown(data, sources=None, include_top_heading=True, asset_prefix='../../../'):
    """将单节课程 JSON 渲染为供学生/用户阅读的完整五段式 Markdown 讲义（不含 meta 内部字段）。"""
    lines = []
    subj_cn = SUBJECT_NAMES.get(data['subject'], data['subject'])
    if include_top_heading:
        lines.append(f'# [{subj_cn}] {data["id"]} {data["title"]}')
    else:
        lines.append(f'## [{subj_cn}] {data["id"]} {data["title"]}')
    lines.append('')
    prereq_str = '、'.join(data['prerequisites']) if data['prerequisites'] else '无（本课为专题起点课）'
    pv = data.get('practice_version')
    if pv == 'v4':
        ver_str = ' ｜ **习题版本**：v4（全小节例题覆盖 + 多考点零超纲）'
    elif pv:
        ver_str = f' ｜ **习题版本**：{pv}（多考点零超纲）'
    else:
        ver_str = ''
    lines.append(f'> **所属专题**：{data["chapter"]} · {data["section"]} ｜ **前置知识**：{prereq_str}{ver_str}')
    lines.append('')

    lines.append('### 一、本课定位与核心问题')
    lines.append('')
    lines.append(data['intro'])
    lines.append('')
    lines.append(f'**专题定位与学习目标**：{data["positioning"]}')
    lines.append('')
    _render_figures_md(data.get('figures'), asset_prefix, lines)

    lines.append('### 二、核心原理与深度推导')
    lines.append('')
    for idx, sec in enumerate(data['sections'], start=1):
        lines.append(f'#### 2.{idx} {sec["title"]}')
        lines.append('')
        lines.append(sec['body'])
        lines.append('')
        _render_figures_md(sec.get('figures'), asset_prefix, lines)
        if sec.get('extension'):
            lines.append(f'> **拓展与深层理解**：{sec["extension"]}')
            lines.append('')
        if sec.get('comparison'):
            lines.append('| 典型情形 / 例子 | 判断结果与底层原因 |')
            lines.append('|---|---|')
            for c_item in sec['comparison']:
                lines.append(f'| {c_item["case"]} | {c_item["judgment"]} |')
            lines.append('')

    if data.get('distinctions'):
        lines.append('#### 易混概念辨析')
        lines.append('')
        for dist in data['distinctions']:
            if not isinstance(dist, dict):
                continue
            lines.append(f'##### {dist.get("title", "")}')
            lines.append('')
            if dist.get('intro'):
                lines.append(dist['intro'])
                lines.append('')
            dim_head = dist.get('dimension_label') or '对比维度'
            concepts = [str(c).replace('|', r'\|') for c in (dist.get('concepts') or [])]
            if concepts:
                lines.append('| ' + dim_head.replace('|', r'\|') + ' | ' + ' | '.join(concepts) + ' |')
                lines.append('|' + '---|' * (len(concepts) + 1))
                for row in (dist.get('rows') or []):
                    if not isinstance(row, dict):
                        continue
                    dim_txt = str(row.get('dimension', '')).replace('|', r'\|').replace('\n', '<br>')
                    vals = [str(v).replace('|', r'\|').replace('\n', '<br>') for v in (row.get('values') or [])]
                    lines.append('| ' + dim_txt + ' | ' + ' | '.join(vals) + ' |')
                lines.append('')
            if dist.get('takeaway'):
                lines.append(f'> **核心判据**：{dist["takeaway"]}')
                lines.append('')

    lines.append('### 三、典型例题完整拆解')
    lines.append('')
    for idx, ex in enumerate(data['examples'], start=1):
        if ex.get('question_id'):
            qid_tag = f'（题库锚点：`{ex["question_id"]}`）'
        elif ex.get('source') or ex.get('origin'):
            src_txt = ex.get('source') or ('AI 原创' if ex.get('origin') == 'original' else '标杆例题')
            qid_tag = f'（{src_txt}）'
        else:
            qid_tag = '（知识卡母题）'
        title_part = f'：{ex["title"]}' if ex.get('title') else ''
        lines.append(f'#### 例题 {idx}{title_part} {qid_tag}')
        lines.append('')
        if ex.get('covers_sections'):
            sec_tags = '、'.join(f'2.{int(s) + 1}' for s in ex['covers_sections'])
            lines.append(f'> **覆盖正文小节**：{sec_tags}')
            lines.append('')
        lines.append(f'**原题**：{ex["problem"]}')
        if ex.get('options'):
            lines.append('')
            for opt_i, opt in enumerate(ex['options']):
                letter = chr(ord('A') + opt_i)
                lines.append(f'- {letter}. {opt}')
        lines.append('')
        _render_figures_md(ex.get('figures'), asset_prefix, lines)
        lines.append(f'**审题与破题**：{ex["think"]}')
        lines.append('')
        for st_i, st in enumerate(ex['steps'], start=1):
            lines.append(f'{st_i}. **{st["title"]}**：{st["body"]}')
        lines.append('')
        lines.append(f'**规范结论**：{ex["answer"]}')
        lines.append('')
        lines.append(f'**通法小结与变式提醒**：{ex["takeaway"]}')
        lines.append('')

    lines.append('### 四、高频易错清单与本课小结')
    lines.append('')
    lines.append('#### 4.1 易错清单')
    lines.append('')
    for p in data['pitfalls']:
        lines.append(f'- {p}')
    lines.append('')
    lines.append('#### 4.2 核心小结')
    lines.append('')
    for s in data['summary']:
        lines.append(f'- {s}')
    lines.append('')
    if data.get('tips'):
        lines.append('#### 4.3 实用技巧与速查')
        lines.append('')
        for tip in data['tips']:
            if isinstance(tip, dict) and tip.get('title') and tip.get('body'):
                lines.append(f'- **{tip["title"]}**：{tip["body"]}')
        lines.append('')

    if isinstance(data.get('reading_material'), dict):
        rm = data['reading_material']
        tag_str = f'（{rm["tag"]}）' if rm.get('tag') else ''
        lines.append(f'#### 4.4 本课专属实战材料{tag_str}：{rm["title"]}')
        lines.append('')
        lines.append(f'> **出处**：{rm["source"]}')
        if rm.get('guide'):
            lines.append(f'> **对照导引**：{rm["guide"]}')
        lines.append('')
        for para in (rm.get('paragraphs') or []):
            lines.append(para)
            lines.append('')
        if rm.get('notes'):
            lines.append('**字词注释**：')
            lines.append('')
            for note in rm['notes']:
                lines.append(f'- {note}')
            lines.append('')

    lines.append('### 五、随堂练习与分步解析')
    lines.append('')
    if not data['practice_guides'] and data.get('questions'):
        lines.append('（本课已采用统一命题 `questions[]` 替换旧随堂练习，以下展示必做题与次日重测题。）')
        lines.append('')
    qbank = (sources or {}).get(data['subject'], {}).get('questions', {})
    for idx, pg in enumerate(data['practice_guides'], start=1):
        qid = pg['question_id']
        qobj = qbank.get(qid, {})
        lines.append(f'#### 随堂练习 {idx}（`{qid}`）')
        lines.append('')
        if qobj.get('prompt'):
            lines.append(f'**原题**：{qobj["prompt"]}')
            if qobj.get('options'):
                lines.append('')
                for opt_i, opt in enumerate(qobj['options']):
                    letter = chr(ord('A') + opt_i)
                    lines.append(f'- {letter}. {opt}')
            lines.append('')
        for st_i, st in enumerate(pg['steps'], start=1):
            lines.append(f'{st_i}. **{st["title"]}**：{st["body"]}')
        lines.append('')
        if qobj.get('answer'):
            lines.append(f'**参考答案**：{qobj["answer"]}')
            lines.append('')
        lines.append(f'**易错提醒**：{pg["mistake"]}')
        lines.append('')

    def _append_new_q_block(heading, q_items):
        if not q_items:
            return
        lines.append(f'#### {heading}')
        lines.append('')
        for q_idx, q in enumerate(q_items, start=1):
            q_type = q.get('type') or ('mcq' if q.get('options') else 'fill')
            type_label = {'mcq': '选择题', 'fill': '填空题', 'open': '综合解答题'}.get(q_type, q_type)
            origin_label = q.get('origin') or 'original'
            source_label = f' · {q["source"]}' if q.get('source') else ''
            lines.append(f'**{q_idx}. [{type_label}] {q.get("id", "")}**（`{origin_label}`{source_label}）')
            lines.append('')
            if q.get('zh_instruction'):
                lines.append(f'> **作答要求**：{q["zh_instruction"]}')
                lines.append('')
            if q.get('stem'):
                lines.append(str(q['stem']))
                lines.append('')
            if q.get('zh_chunks'):
                chunk_str = '；'.join(
                    f'`{c["en"]}`（{c["zh"]}）'
                    for c in q['zh_chunks']
                    if isinstance(c, dict) and c.get('en') and c.get('zh')
                )
                if chunk_str:
                    lines.append(f'- **词块辅助**：{chunk_str}')
            for opt_i, opt in enumerate(q.get('options') or []):
                lines.append(f'- {chr(65 + opt_i)}. {opt}')
            if q.get('options'):
                lines.append('')
            if q.get('hints'):
                lines.append('- **分步提示**：')
                for h_i, h_item in enumerate(q['hints'], start=1):
                    lines.append(f'  - 提示 {h_i}：{h_item}')
            if q.get('answer') is not None:
                lines.append(f'- **参考答案**：{q.get("answer")}')
            if q.get('accepted'):
                lines.append(f'- **等效答案**：{" / ".join(str(x) for x in q["accepted"])}')
            if q.get('max_score') is not None:
                lines.append(f'- **满分值**：{q.get("max_score")} 分')
            if q.get('rubric'):
                lines.append('- **评分细则**：')
                for r_item in q['rubric']:
                    lines.append(f'  - {r_item}')
            if q.get('analysis'):
                lines.append('- **解析推导**：')
                for a_item in q['analysis']:
                    lines.append(f'  - {a_item}')
            lines.append('')

    _append_new_q_block('必做新题（questions[]）', data.get('questions') or [])
    _append_new_q_block('次日重测题（retest[]）', data.get('retest') or [])

    return '\n'.join(lines)


def render_summary_markdown(lessons_by_subject, sources=None):
    """渲染课程汇总索引 docs/24-P1五科样板课预览.md（路径沿用旧名以保持引用稳定）。

    2026-11-21 起只输出「按学科分组的目录 + 单课预览链接」，不再把全部单课正文
    拼接进来（旧版约 6.8 MB，与 content/lessons/preview/*.md 完全重复，拖慢检索与 diff）。
    单课正文以 content/lessons/preview/<学科>-<KID>.md 为准；human_reviewed 状态
    完全来自源 JSON，本函数不改动、不推断人工验收结论。
    """
    total_count = sum(len(v) for v in lessons_by_subject.values())
    reviewed = sum(
        1 for v in lessons_by_subject.values() for item in v
        if isinstance(item.get('meta'), dict) and item['meta'].get('human_reviewed') is True
    )
    lines = [
        f'# 24 · v3.1 统一课程汇总索引（共 {total_count} 节）',
        '',
        '> **生成物，禁止手改**：由 `python -X utf8 tools/check_lessons.py --render-preview` 从 `content/lessons/<学科>/<knowledge_id>.json` 自动生成。',
        '> 本页只列目录；单课完整正文见各行链接的 `content/lessons/preview/<学科>-<KID>.md`。'
        f'已人工审阅（`meta.human_reviewed=true`）{reviewed} 节，其余均未人工验收。',
        '',
    ]
    for sid in SUBJECT_ORDER:
        items = lessons_by_subject.get(sid, [])
        if not items:
            continue
        subj_cn = SUBJECT_NAMES[sid]
        lines.append(f'## {subj_cn}（{len(items)} 节）')
        lines.append('')
        for item in items:
            lines.append(
                f'- [`{item["id"]}`](../content/lessons/preview/{sid}-{item["id"]}.md) {item["title"]}'
            )
        lines.append('')
    return '\n'.join(lines).rstrip() + '\n'


def discover_lesson_files():
    if not LESSONS_DIR.is_dir():
        return []
    files = []
    for sid in SUBJECT_ORDER:
        sdir = LESSONS_DIR / sid
        if sdir.is_dir():
            files.extend(sorted(sdir.glob('*.json')))
    return files


def print_coverage_report(target_files):
    """只读报告：统计全仓课程例题对 sections[] 的覆盖率、旧 2 例占比与 v4 进度。"""
    stats = {
        sid: {
            'total': 0, 'v4': 0, 'v2': 0, 'legacy_v31': 0,
            'exact_2_ex': 0, 'ge_3_ex': 0, 'ex_lt_sec': 0,
            'all_bench': 0, 'has_covers': 0, 'full_cov': 0,
            'v4_ids': [],
        }
        for sid in SUBJECT_ORDER
    }
    for fpath in target_files:
        if not fpath.is_file():
            continue
        try:
            data = json.loads(fpath.read_text(encoding='utf-8'))
        except Exception:
            continue
        sid = data.get('subject')
        if sid not in stats:
            continue
        row = stats[sid]
        row['total'] += 1
        pv = data.get('practice_version')
        if pv == 'v4':
            row['v4'] += 1
        elif pv == 'v2':
            row['v2'] += 1
        else:
            row['legacy_v31'] += 1

        secs = data.get('sections') or []
        exs = data.get('examples') or []
        if len(exs) == 2:
            row['exact_2_ex'] += 1
        if len(exs) >= 3:
            row['ge_3_ex'] += 1
        if len(exs) < len(secs):
            row['ex_lt_sec'] += 1

        all_bench = bool(exs) and all(
            isinstance(e, dict) and bool(e.get('title')) and bool(e.get('origin'))
            for e in exs
        )
        if all_bench:
            row['all_bench'] += 1

        covered = set()
        any_cov = False
        all_cov = bool(exs)
        for e in exs:
            cs = e.get('covers_sections') if isinstance(e, dict) else None
            if isinstance(cs, list) and cs and all(isinstance(x, int) and not isinstance(x, bool) for x in cs):
                any_cov = True
                covered.update(cs)
            else:
                all_cov = False
        if any_cov:
            row['has_covers'] += 1
        is_full_cov = bool(secs) and all_cov and set(range(len(secs))).issubset(covered)
        if is_full_cov:
            row['full_cov'] += 1
        if pv == 'v4':
            row['v4_ids'].append((data.get('id') or fpath.stem, len(exs), len(secs), is_full_cov))

    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    print('=' * 96)
    print('全仓课程例题对正文小节（sections[]）覆盖率与旧 2 例统计报告（只读）')
    print('=' * 96)
    print('%-6s %5s %4s %4s %6s %9s %9s %8s %9s %9s' % (
        '学科', '总课', 'v4', 'v2', '旧v3.1', '恰好2例', '例题<小节', '≥3例课', '全标杆例', '全小节覆盖'
    ))
    print('-' * 96)
    tot = {k: 0 for k in ('total', 'v4', 'v2', 'legacy_v31', 'exact_2_ex', 'ex_lt_sec', 'ge_3_ex', 'all_bench', 'full_cov')}
    all_v4 = []
    for sid in SUBJECT_ORDER:
        r = stats[sid]
        if r['total'] == 0:
            continue
        for k in tot:
            tot[k] += r[k]
        all_v4.extend((sid, *item) for item in r['v4_ids'])
        print('%-6s %5d %4d %4d %6d %9d %9d %8d %9d %9d' % (
            SUBJECT_NAMES[sid], r['total'], r['v4'], r['v2'], r['legacy_v31'],
            r['exact_2_ex'], r['ex_lt_sec'], r['ge_3_ex'], r['all_bench'], r['full_cov'],
        ))
    print('-' * 96)
    t = tot['total'] or 1
    print('%-6s %5d %4d %4d %6d %9d %9d %8d %9d %9d' % (
        '合计', tot['total'], tot['v4'], tot['v2'], tot['legacy_v31'],
        tot['exact_2_ex'], tot['ex_lt_sec'], tot['ge_3_ex'], tot['all_bench'], tot['full_cov'],
    ))
    print(
        '占比摘要：恰好 2 例 %.1f%% (%d/%d) ｜ 例题数 < 小节数 %.1f%% (%d/%d) ｜ '
        '全标杆例题(all) %.1f%% (%d/%d) ｜ covers_sections 全小节覆盖 %.1f%% (%d/%d)'
        % (
            100.0 * tot['exact_2_ex'] / t, tot['exact_2_ex'], tot['total'],
            100.0 * tot['ex_lt_sec'] / t, tot['ex_lt_sec'], tot['total'],
            100.0 * tot['all_bench'] / t, tot['all_bench'], tot['total'],
            100.0 * tot['full_cov'] / t, tot['full_cov'], tot['total'],
        )
    )
    if all_v4:
        print('\n已标定 v4 课程明细（共 %d 节）：' % len(all_v4))
        for sid, kid, ex_n, sec_n, ok in all_v4:
            print('  - [%s] %-18s 例题 %d / 小节 %d ｜ 全小节覆盖: %s' % (
                SUBJECT_NAMES[sid], kid, ex_n, sec_n, '✅' if ok else '❌'
            ))
    else:
        print('\n已标定 v4 课程：0 节（基础设施就绪，待 Wave C 升级前沿课）。')
    print('=' * 96)
    return 0


def audit_lesson_style(data, path_hint=None):
    """高信噪比风格预警（只读，不阻断构建）：检测英式直译腔、否定作用域歧义台词与机翻套话。"""
    warnings = []
    if not isinstance(data, dict):
        return warnings
    kid = data.get('id') or (path_hint.stem if path_hint else 'UNKNOWN')
    targets = []
    for ei, ex in enumerate(data.get('examples') or []):
        if not isinstance(ex, dict):
            continue
        if ex.get('origin') == 'sourced':
            continue
        if isinstance(ex.get('problem'), str):
            targets.append((f'examples[{ei}].problem', ex['problem']))
        for oi, opt in enumerate(ex.get('options') or []):
            if isinstance(opt, str):
                targets.append((f'examples[{ei}].options[{oi}]', opt))
    for fn in ('questions', 'retest'):
        for qi, q in enumerate(data.get(fn) or []):
            if not isinstance(q, dict) or q.get('origin') == 'sourced':
                continue
            qid = q.get('id') or f'{fn}[{qi}]'
            if isinstance(q.get('stem'), str):
                targets.append((f'{fn}[{qi}].stem ({qid})', q['stem']))
            for oi, opt in enumerate(q.get('options') or []):
                if isinstance(opt, str):
                    targets.append((f'{fn}[{qi}].options[{oi}] ({qid})', opt))
            for ai, ana in enumerate(q.get('analysis') or []):
                if isinstance(ana, str):
                    targets.append((f'{fn}[{qi}].analysis[{ai}] ({qid})', ana))

    for flabel, raw_text in targets:
        seen_in_field = set()
        # 1) 句级规则（mid_iff_douyou / mid_iff_no_shi）：按句扫描，同句内去重、跨句/跨小问互不短路
        for sent in split_sentences(raw_text, include_semicolon=True):
            stripped_sent = re.sub(r'\$\$[\s\S]*?\$\$|\$[^$\n]+\$', '公式', sent)
            sent_matched_douyou = False
            for rule_id, pat, msg, use_stripped in STYLE_AUDIT_RULES:
                if rule_id not in ('mid_iff_douyou', 'mid_iff_no_shi'):
                    continue
                if rule_id == 'mid_iff_no_shi' and sent_matched_douyou:
                    continue
                src = stripped_sent if use_stripped else sent
                m = pat.search(src)
                if m:
                    if rule_id == 'mid_iff_douyou':
                        sent_matched_douyou = True
                    dedup_key = (rule_id, m.group(0))
                    if dedup_key in seen_in_field:
                        continue
                    seen_in_field.add(dedup_key)
                    warnings.append({
                        'lesson_id': kid,
                        'field': flabel,
                        'rule': rule_id,
                        'match': m.group(0),
                        'message': msg,
                    })
        # 2) 整段规则（neg_or_quote / awkward_calque）：保留完整中文引号闭合（避免句号在引号内被切句拆断）
        for rule_id, pat, msg, use_stripped in STYLE_AUDIT_RULES:
            if rule_id in ('mid_iff_douyou', 'mid_iff_no_shi'):
                continue
            src = re.sub(r'\$\$[\s\S]*?\$\$|\$[^$\n]+\$', '公式', raw_text) if use_stripped else raw_text
            for m in pat.finditer(src):
                dedup_key = (rule_id, m.group(0))
                if dedup_key in seen_in_field:
                    continue
                seen_in_field.add(dedup_key)
                warnings.append({
                    'lesson_id': kid,
                    'field': flabel,
                    'rule': rule_id,
                    'match': m.group(0),
                    'message': msg,
                })
    return warnings


def print_style_audit_report(target_files):
    """打印风格预警报告（--audit-style，只读，恒返回 0）。"""
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    all_warnings = []
    for fpath in target_files:
        if not fpath.is_file():
            continue
        try:
            data = json.loads(fpath.read_text(encoding='utf-8'))
        except Exception:
            continue
        all_warnings.extend(audit_lesson_style(data, path_hint=fpath))
    print('=' * 80)
    print(f'课程语言与逻辑风格预警报告（--audit-style，只读，共扫描 {len(target_files)} 节课程）')
    print('=' * 80)
    if not all_warnings:
        print('[风格预警通过] 0 条高危风格预警（英式当且仅当直译腔 / 引号否定或歧义 / 机翻套话均未命中）。')
    else:
        print(f'[风格预警] 共发现 {len(all_warnings)} 条建议人工复核项（不阻断构建）：')
        for idx, w in enumerate(all_warnings, start=1):
            print(f'  {idx}. [{w["lesson_id"]}] {w["field"]} ({w["rule"]}): 命中 {w["match"]!r} — {w["message"]}')
    print('=' * 80)
    return 0


def print_syllabus_audit_report(target_files):
    """打印全仓隐式超纲、retest 容量膨胀与 core/extension 配比只读报告（--audit-syllabus，恒返回 0）。"""
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    sources = load_authority_sources(ROOT)
    orders = _get_curriculum_orders(sources)
    pos_by_sid = {sid: {k: i for i, k in enumerate(lst)} for sid, lst in orders.items()}
    implicit_rows = []
    cap_rows = []
    for fpath in target_files:
        if not fpath.is_file():
            continue
        try:
            data = json.loads(fpath.read_text(encoding='utf-8'))
        except Exception:
            continue
        sid = data.get('subject')
        kid = data.get('id') or fpath.stem
        pos_map = pos_by_sid.get(sid, {})
        for fn in ('questions', 'retest'):
            for q in (data.get(fn) or []):
                if not isinstance(q, dict):
                    continue
                qid = q.get('id') or ''
                for req_kid, desc, req_pos, cur_pos in detect_implicit_syllabus_issues(sid, kid, q, pos_map):
                    implicit_rows.append((sid, kid, qid, req_kid, desc, req_pos + 1, cur_pos + 1, qid in LEGACY_IMPLICIT_SYLLABUS_IDS))
        retest = data.get('retest') or []
        est = data.get('estimated_minutes')
        cap = retest_capacity_limit(est)
        if len(retest) > cap:
            core_cnt = sum(1 for q in retest if isinstance(q, dict) and question_effective_tier(q) == 'core')
            ext_cnt = len(retest) - core_cnt
            cap_rows.append((sid, kid, len(retest), cap, core_cnt, ext_cnt, est))
    print('=' * 84)
    print(f'防超纲与重测题池容量审计报告（--audit-syllabus，只读，共扫描 {len(target_files)} 课）')
    print('=' * 84)
    active_imp = [r for r in implicit_rows if not r[7]]
    legacy_imp = [r for r in implicit_rows if r[7]]
    print(f'1) 隐式超纲漏标：活跃拦截 {len(active_imp)} 条 / 历史棘轮托管 {len(legacy_imp)} 条')
    for r in active_imp:
        print(f'   [拦截] [{r[0]}] {r[1]} {r[2]} -> 疑似漏标 {r[3]} ({r[4]}，#{r[5]} > #{r[6]})')
    for r in legacy_imp:
        print(f'   [存量棘轮] [{r[0]}] {r[1]} {r[2]} -> {r[3]} ({r[4]}，#{r[5]} > #{r[6]})')
    print(f'2) 单课 retest[] 容量超上限告警：共 {len(cap_rows)} 课')
    for r in cap_rows:
        print(f'   [超限] [{r[0]}] {r[1]} (est={r[6]}m): retest={r[2]} > 上限 {r[3]} (core={r[4]}, ext={r[5]})')
    print('=' * 84)
    return 0


def main(argv=None):
    parser = argparse.ArgumentParser(description='课程写作规范 v3.1 / v4 自动检查与课程汇总预览生成')
    parser.add_argument('files', nargs='*', help='指定要检查的课程 JSON 文件（默认检查全部）')
    parser.add_argument('--render-preview', action='store_true', help='生成或更新 Markdown 预览文件')
    parser.add_argument('--coverage-report', action='store_true', help='打印全仓例题对 sections[] 的覆盖率与旧 2 例统计报告（只读）')
    parser.add_argument('--audit-style', action='store_true', help='打印高信噪比语言/逻辑风格预警报告（只读，不阻断构建）')
    parser.add_argument('--audit-syllabus', action='store_true', help='打印隐式超纲指纹与 retest 容量/难度配比只读报告')
    args = parser.parse_args(argv)

    target_files = [Path(f).resolve() for f in args.files] if args.files else discover_lesson_files()

    if not target_files:
        print('[失败] 未找到任何课程 JSON 文件（content/lessons/<学科>/<knowledge_id>.json）')
        return 1

    if args.coverage_report:
        return print_coverage_report(target_files)

    if args.audit_style:
        return print_style_audit_report(target_files)

    if args.audit_syllabus:
        return print_syllabus_audit_report(target_files)

    sources = load_authority_sources(ROOT)

    all_errors = []
    all_spans = []
    lessons_by_subject = {sid: [] for sid in SUBJECT_ORDER}
    active_qids = set()
    curriculum_orders = _get_curriculum_orders(sources)

    for fpath in target_files:
        if not fpath.is_file():
            all_errors.append(f'{fpath}: 文件不存在')
            continue
        try:
            data = json.loads(fpath.read_text(encoding='utf-8'))
        except Exception as exc:
            all_errors.append(f'{fpath.name}: JSON 解析失败: {exc}')
            continue

        errs, spans = check_lesson_dict(
            data, path_hint=fpath, sources=sources, curriculum_orders=curriculum_orders
        )
        for e in errs:
            all_errors.append(f'[{fpath.name}] {e}')
        for expr, is_disp, flabel in spans:
            all_spans.append((expr, is_disp, f'{fpath.name}:{flabel}'))

        sid = data.get('subject')
        if sid in lessons_by_subject:
            lessons_by_subject[sid].append(data)
        for fn in ('questions', 'retest'):
            for q in (data.get(fn) or []):
                if isinstance(q, dict) and isinstance(q.get('id'), str):
                    active_qids.add(q['id'])

    if not args.files:
        _, routed_errs, routed_spans = check_routed_files(
            sources=sources, curriculum_orders=curriculum_orders, active_qids=active_qids
        )
        all_errors.extend(routed_errs)
        all_spans.extend(routed_spans)

    # 第 7 项：KaTeX 真实排版检查
    katex_errs = verify_katex_spans(all_spans)
    all_errors.extend(katex_errs)

    # 预览生成或同步检查
    if not all_errors and not args.files:
        PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
        for sid in SUBJECT_ORDER:
            for item in lessons_by_subject[sid]:
                md_path = PREVIEW_DIR / f'{sid}-{item["id"]}.md'
                md_text = render_lesson_markdown(item, sources=sources, include_top_heading=True)
                if args.render_preview:
                    md_path.write_text(md_text, encoding='utf-8')
                elif not md_path.is_file() or md_path.read_text(encoding='utf-8') != md_text:
                    all_errors.append(
                        f'预览文件未同步: {md_path.relative_to(ROOT)}（请运行 --render-preview 更新）'
                    )

        summary_md = render_summary_markdown(lessons_by_subject, sources=sources)
        if args.render_preview:
            SUMMARY_PREVIEW_PATH.write_text(summary_md, encoding='utf-8')
        elif not SUMMARY_PREVIEW_PATH.is_file() or SUMMARY_PREVIEW_PATH.read_text(encoding='utf-8') != summary_md:
            all_errors.append(
                f'汇总预览文件未同步: {SUMMARY_PREVIEW_PATH.relative_to(ROOT)}（请运行 --render-preview 更新）'
            )

    if all_errors:
        print(f'[检查未通过] 共发现 {len(all_errors)} 处问题：')
        for idx, err in enumerate(all_errors, start=1):
            print(f'  {idx}. {err}')
        return 1

    print(
        f'[检查通过] 共校验 {len(target_files)} 节课程，{len(all_spans)} 处 KaTeX 公式全部渲染成功，'
        f'7 项检查（结构含可选 questions[]/retest[] 校验/禁用词/术语边界/句法可读性/'
        f'数字符号/锚点一致/KaTeX排版）全部通过。'
    )
    return 0


if __name__ == '__main__':
    sys.exit(main())
