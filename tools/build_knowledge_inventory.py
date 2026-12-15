#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
P0 ④ 知识点总表生成器（只读盘点；不写 js/data，不调用 git，无第三方依赖）。

运行方式（仓库根目录；Windows 上 Python 一律加 -X utf8）：
    python -X utf8 tools/build_knowledge_inventory.py                 # 生成两份产物
    python -X utf8 tools/build_knowledge_inventory.py --check         # 重算 + 断言 + 核对已有产物
    python -X utf8 tools/build_knowledge_inventory.py --check --recompute-only
        # 干净克隆里只验证「可重新生成」：不要求产物存在，跳过成品字节核对。
        # 这不是产物验收；默认 --check 在产物缺失时会 CHECK=FAILED / 非零退出。

产物（目录 docs/curriculum/）：
    knowledge-inventory.csv   人读，7 列；UTF-8、无 BOM、LF 换行
    knowledge-inventory.json  机器可读，顶层 = meta（含口径说明）/ caveats / rows

数据来源（全部只读，均为 js/data 下的生成物；主路径按 window.X = {...}; 切分后 json.loads，
与 tools/build_development_checklist.py:15-17 的既有手法一致；--check 另用花括号配对的
独立解析路径重算一次，见 independent_recompute）：
  - 英语知识点：js/data/knowledgeBase.js 的 window.KNOWLEDGE_BASE.entries
  - 四科知识点：js/data/{math,physics,chemistry,biology}.js 的 window.<X>_CONTENT.cards
  - 英语模块中文名：js/data/course.js 的 modules[].nameCn
  - 四科模块中文名：各自 <subject>.js 的 modules[].name
  - 英语题目：js/data/courseContent.js 的 questions（按每题 knowledge_id 归集）
  - 四科题目：各自 <subject>.js 的 questions（按每题 knowledge_id 归集）
  - 英语精讲：js/data/teachingGuides.js 的 guides 键
  - 理科精讲：js/data/scienceBaseModuleManifest.js 与 js/data/scienceModuleManifest.js
              两份 modules[].knowledge_ids 的并集（不读 16MB 的 scienceGuides.js 归档正文）
  - js/data/questionBank.js 仅作 caveats / meta 的背景数字，可选读取，解析失败不中止整表

列定义（7 列，顺序固定；本 ask 硬性要求每行恰好 7 列、顺序固定，故不新增列、不改列名）：
  id / title / module / prerequisites / question_count / has_guide / textbook_chapter
  - id = card.id；title = card.nameCn；module = card.module 短码（中文名见 meta.module_names）
  - prerequisites = card.prereq 用 ';' 连接成字符串（只取 prereq，不混入 related；空数组为空串）
  - question_count = 下面「题目数口径」计数
  - has_guide = 精讲判定口径；CSV 写「有 / 无」，JSON 写布尔
  - textbook_chapter = 一律空字符串（教材章节待填，见下）

题目数口径（单一口径，本次明确取舍；下游务必读 meta.question_count_scope 与 caveats）：
  英语只按 js/data/courseContent.js 的 questions 的 knowledge_id 归集；
  四科按各自 <subject>.js 的 questions 的 knowledge_id 归集。不做 material_id 过滤，
  不按 lesson.question_ids / extension_ids 计，不并入 QUESTION_BANK，不计物理独立检测题。
  每题必须有非空字符串 knowledge_id，且必须命中五科 card ID 全集（否则报错，不静默漏计）。
  question_count 是该知识点在本次所选题库中的题目条数；英语采用 courseContent.js，
  与 questionBank.js 是两套独立题库，本列不采用后者；某知识点计数为 0 或 1 时，
  不代表该点有不少于 2 道可用于换题复测的题，也不代表题目内容已核对正确。

英语两套题库的歧义与本次选择：
  运行时（js/core/learning_checks.js:128-133 的补习换题池、js/core/course_content.js:179-181
  把课程题注册进 QuestionEngine、js/core/question_engine.js:18,90-94 以 QUESTION_BANK 为源）
  是 COURSE_CONTENT.questions(!material_id) + QUESTION_BANK.questions(!material_id) 两套 concat，
  严格说不是单一来源。本表选 courseContent 全量作单一口径，因为它承载课程页练习、
  lesson.question_ids 与精讲例题；QUESTION_BANK 是覆盖面较窄的另一套题库。
  代价：不能把 question_count 误读成「每点都有可换的题」。为缓释下游误读，JSON 的
  meta.question_count_scope、meta.english_runtime_pool 给出逐知识点运行时池计数与差异，
  caveats 逐条写明口径；CSV 经口径负责人书面确认保持 7 列裸数字不变（见 caveats 的
  「仅看 CSV 的已知局限」条）。产物中所有数字均由 recompute 从当前 js/data 实算并渲染，
  不得硬编码；下文及本 docstring 里出现的示例数字仅用于说明 P0 冻结期基线，
  以 EXPECTED_BASELINE 为准，不随产物输出。若确需逐行第二列计数，需另开一份表或
  先修改本 ask 的列契约，本脚本不自作主张加第 8 列。

精讲判定口径（只判结构存在，不判内容验收；按科分源，禁止交叉污染）：
  英语 = id 在 teachingGuides.guides 键中；理科 = id 在两份 manifest 的 knowledge_ids 并集中。
  英语 guides 键与理科 manifest ID 各自必须完全落在本科 card ID 集合内，且两组来源互不重叠；
  任一越界 / 交叉即报错，不再用「并集按科相交」静默翻转 has_guide。
  不读 guide 正文，不判 human_reviewed / 科学正确性 / 图示渲染 / 独立审校；
  content_correctness_verified、deployed、真机验收一律未声称。

GRAM-0016 的 brief 笔误（书面确认，供后续维护者）：
  本 ask 的 brief.caveats 第 2 条称「GRAM-0016 也没有 guides 键（属 103 个无精讲之一）」，
  与源不符。实读 js/data/teachingGuides.js：GRAM-0016 在 guides 中，且含 hook / concepts /
  examples / contrasts / pitfalls / recap / anatomy / human_reviewed / source，是一篇真实精讲。
  英语 103 个无精讲精确为 VOC-(89) + LISTEN-(14)，GRAM-0016 不在其中。
  本脚本按「guides 键是否存在」规则判定，GRAM-0016 has_guide = 有 / true、question_count = 0；
  brief 该句是笔误，切勿照它把正确的「有」改成「无」。产物与 caveats 均不采纳该错误说法。

教材章节待填：
  现行五科数据无教材章节字段，docs/curriculum/development-checklist.json 的
  target.textbooks='unresolved'；教材版本、考哪套卷、题型、分值须先与用户确认并查到
  当年官方文件后才能写，本表 963 行该列一律空字符串，严禁推断或编造（AGENTS.md §九）。

独立基准（fail-closed，回答「系统性算错时 --check 仍绿」）：
  EXPECTED_BASELINE 把本 ask 的 expectedCounts 与实读核对值写成硬断言常量。它是 --check
  真正唯一的外部锚；--check 除 verify_recomputed 的内部一致性外，还会用
  independent_recompute 逐行重算 question_count / has_guide 与逐字段值，再与硬断言常量比对。
  注意：independent_recompute 只是「换一种提取策略（花括号配对）+ 独立计数循环」，仍复用
  同一 json 库、CORE_FILES / SCIENCE_SUBJECTS / SUBJECT_ORDER / PREREQ_SEP 等模块级常量，
  因此两路径在当前数据下同解并不构成独立证据；只有「两路径一致 + 同时命中硬基线常量」
  才能抓解析逻辑写错 / 漏一科 / guides 读错字段 / 源被改动，切勿把脚本自身的 --check
  说成独立验证。代价：源数据合法变更后必须同步更新 EXPECTED_BASELINE 并复核，否则 --check
  主动报 CHECK=FAILED；这是刻意的冻结期行为，不是 bug。为降低维护成本，基线附
  baseline_version 与 EXPECTED_BASELINE 的 sha256（见 meta.baseline），并新增
  --print-baseline 打印当前实算值供更新基线时对照；不放宽任何断言来变绿。

确定性与边界：
  按 (学科, id) 排序，学科序固定 english / math / physics / chemistry / biology；
  产物不含生成时间、随机数、绝对路径；连续两次运行字节完全相同，可重复、幂等。
  --check 不写任何文件；产物缺失即 CHECK=FAILED / 非零退出（除非显式 --recompute-only）。
  本脚本只对应 P0 第 ④ 项，不代做 ② 导出学习记录备份 / ③ 用户授权后打 git tag，
  不声称 P0 整体已完成。不改 knowledge_id / 题目 ID / 题干 / 选项 / 题目顺序，
  不写 js/data，不改既有台账，不调用 git，不跑测试 / 构建 / 浏览器 / 真机验证。
"""

import argparse
import collections
import csv
import hashlib
import io
import json
import re
import sys
import tempfile
from pathlib import Path

# ---------------------------------------------------------------------------
# 固定配置（全部为相对路径 / 固定常量，输出中绝不出现绝对路径）
# ---------------------------------------------------------------------------
SUBJECT_ORDER = ['english', 'math', 'physics', 'chemistry', 'biology']
SUBJECT_INDEX = {sid: i for i, sid in enumerate(SUBJECT_ORDER)}
SCIENCE_SUBJECTS = ['math', 'physics', 'chemistry', 'biology']

# 学科 -> (数据文件名, 知识点数组所在键)
CARD_FILE = {
    'english': ('knowledgeBase', 'entries'),
    'math': ('math', 'cards'),
    'physics': ('physics', 'cards'),
    'chemistry': ('chemistry', 'cards'),
    'biology': ('biology', 'cards'),
}

# 参与题目数 / 精讲 / 行生成的核心数据源（缺一不可）
CORE_FILES = [
    'knowledgeBase', 'math', 'physics', 'chemistry', 'biology',
    'course', 'courseContent', 'teachingGuides',
    'scienceBaseModuleManifest', 'scienceModuleManifest',
]
# 仅用于口径说明与 caveats 背景数字的可选数据源；解析失败不中止整表
OPTIONAL_FILES = ['questionBank']
NEEDED_FILES = CORE_FILES + OPTIONAL_FILES  # meta.sources 展示用

COLUMNS = [
    'id', 'title', 'module', 'prerequisites',
    'question_count', 'has_guide', 'textbook_chapter',
]
PREREQ_SEP = ';'

CSV_PATH = Path('docs/curriculum/knowledge-inventory.csv')
JSON_PATH = Path('docs/curriculum/knowledge-inventory.json')

# P0 冻结期独立基准：来自本 ask 的 expectedCounts 与本会话对 js/data 的实读核对。
# 源数据合法变更后必须同步更新并复核；否则 --check / 生成会主动失败（fail-closed）。
# baseline_version：每次合法更新基线时手工递增，便于维护者识别「基线被改过」而非源码损坏。
BASELINE_VERSION = 'p0-freeze-v1'
EXPECTED_BASELINE = {
    'total_rows': 963,
    'per_subject': {
        'english': 244, 'math': 162, 'physics': 196,
        'chemistry': 193, 'biology': 168,
    },
    'with_guide': 860,
    'without_guide': 103,
    'per_subject_with_guide': {
        'english': 141, 'math': 162, 'physics': 196,
        'chemistry': 193, 'biology': 168,
    },
    'en_guide_count': 141,
    'sci_guide_union': 719,
    'base_manifest_modules': 34,
    'base_manifest_ids': 680,
    'inc_manifest_modules': 8,
    'inc_manifest_ids': 39,
    'cc_questions': 520,
    'cc_kid_count': 243,
    'cc_with_material': 287,
    'cc_no_material_kid_count': 189,
    'gram0016_cc_count': 0,
    'zero_question_cards': ['GRAM-0016'],
    'question_count_sum': {
        'english': 520, 'math': 810, 'physics': 392,
        'chemistry': 386, 'biology': 336,
    },
    'science_questions': {
        'math': 810, 'physics': 392, 'chemistry': 386, 'biology': 336,
    },
    'english_script_total': 520,
    'english_runtime_pool_total': 536,
    'english_runtime_diff_kids': 100,
    'english_runtime_gt_script_kids': 35,
    'english_script_gt_runtime_kids': 65,
    # 可选源（questionBank.js）可用时的背景锚点；不可用时跳过这几项
    'qb_questions': 303,
    'qb_kid_count': 35,
}


def require(cond, msg):
    """显式断言（不用 assert，避免 -O 被禁用）。"""
    if not cond:
        raise ValueError(msg)


def disp(v):
    """中文行文里的统一显示：None -> 未验证；bool -> 是/否；其余 str。
    仅用于人类可读文案，绝不用于 JSON 数值字段（避免类型混用）。"""
    if v is None:
        return '未验证'
    if isinstance(v, bool):
        return '是' if v else '否'
    return str(v)


def baseline_sha256():
    """EXPECTED_BASELINE 的确定性指纹（键排序、无空白），供维护者核对基线是否被改过。"""
    return hashlib.sha256(
        json.dumps(EXPECTED_BASELINE, sort_keys=True, ensure_ascii=False,
                   separators=(',', ':')).encode('utf-8')).hexdigest()


def qb_numbers_available(c):
    """QB 可选源是否可用（决定是否渲染 QB 相关确定数字）。"""
    return bool(c['qb_available'])


# ---------------------------------------------------------------------------
# 两条互相独立的解析路径
# ---------------------------------------------------------------------------
def load_js_data(root, name):
    """主路径：window.X = {...}; 正则切分后 json.loads（沿用既有生成器手法）。"""
    p = root / 'js/data' / (name + '.js')
    text = p.read_text(encoding='utf-8')
    parts = re.split(r'window\.\w+\s*=\s*', text, maxsplit=1)
    require(len(parts) == 2, '%s.js: 找不到 window.X = 赋值' % name)
    data = json.loads(parts[1].strip().rstrip(';'))
    require(isinstance(data, dict), '%s.js: 顶层不是对象' % name)
    return data


def parse_brace_object(text):
    """独立路径：字符串感知的花括号配对，不依赖 window.X = 正则。"""
    start = text.find('{')
    require(start >= 0, '找不到对象起始 {')
    depth = 0
    in_str = False
    esc = False
    for i in range(start, len(text)):
        ch = text[i]
        if in_str:
            if esc:
                esc = False
            elif ch == chr(92):  # 反斜杠
                esc = True
            elif ch == '"':
                in_str = False
            continue
        if ch == '"':
            in_str = True
        elif ch == '{':
            depth += 1
        elif ch == '}':
            depth -= 1
            if depth == 0:
                return json.loads(text[start:i + 1])
    raise ValueError('花括号不匹配')


def load_independent(root, name):
    """独立路径：读同一文件但用 parse_brace_object 解析。"""
    p = root / 'js/data' / (name + '.js')
    data = parse_brace_object(p.read_text(encoding='utf-8'))
    require(isinstance(data, dict), '%s.js(独立路径): 顶层不是对象' % name)
    return data


def iter_questions(qs):
    """questions 可能是 dict（键为题目 ID）或 list；统一返回值迭代器。"""
    if isinstance(qs, dict):
        return qs.values()
    if isinstance(qs, list):
        return iter(qs)
    raise ValueError('questions 字段类型异常：%s' % type(qs).__name__)


def _card_fields(c, label):
    """显式校验 card 必备字段，避免裸下标抛 KeyError。"""
    require(isinstance(c, dict), '%s: card 不是对象' % label)
    kid = c.get('id')
    require(isinstance(kid, str) and kid, '%s: card 缺 id' % label)
    title = c.get('nameCn')
    require(isinstance(title, str), '%s (%s): 缺 nameCn 或非字符串' % (label, kid))
    module = c.get('module')
    require(isinstance(module, str) and module, '%s (%s): 缺 module 或非字符串' % (label, kid))
    prereq = c.get('prereq', [])
    require(isinstance(prereq, list), '%s (%s): prereq 不是数组' % (label, kid))
    return kid, title, module, prereq


# ---------------------------------------------------------------------------
# 主重算：从 js/data 源文件计算所有结果（纯函数，不写任何文件）
# ---------------------------------------------------------------------------
def recompute(root):
    loaded = {}
    for name in CORE_FILES:
        loaded[name] = load_js_data(root, name)
    # 可选源：解析失败只降级背景数字，不中止整表
    qb_available = True
    try:
        loaded['questionBank'] = load_js_data(root, 'questionBank')
    except Exception as e:  # noqa: BLE001 - 可选源，失败即降级
        loaded['questionBank'] = None
        qb_available = False
        qb_error = '%s: %s' % (type(e).__name__, e)
    else:
        qb_error = None

    # 1) 知识点条目（cards / entries）
    cards_by_subject = {}
    source_ids_by_subject = {}
    card_counts_by_subject = {}
    card_by_id = {}
    id_to_subject = {}
    for sid in SUBJECT_ORDER:
        fname, key = CARD_FILE[sid]
        cards = loaded[fname].get(key)
        require(isinstance(cards, list) and cards, '%s.js: 缺少 %s 数组' % (fname, key))
        ids = []
        for c in cards:
            kid, _t, _m, _p = _card_fields(c, sid)
            ids.append(kid)
        require(len(ids) == len(set(ids)), '%s: card id 重复' % sid)
        cards_by_subject[sid] = cards
        source_ids_by_subject[sid] = set(ids)
        card_counts_by_subject[sid] = len(cards)
        for c in cards:
            card_by_id[c['id']] = c
            id_to_subject[c['id']] = sid

    all_card_ids = set()
    for sid in SUBJECT_ORDER:
        all_card_ids |= source_ids_by_subject[sid]
    sci_ids = set()
    for sid in SCIENCE_SUBJECTS:
        sci_ids |= source_ids_by_subject[sid]

    # 2) 模块中文名（英语取 course.js 的 nameCn；四科取各自 modules[].name）
    module_names = {}
    course_mods = loaded['course'].get('modules')
    require(isinstance(course_mods, list), 'course.js: modules 不是数组')
    module_names['english'] = {m['id']: m.get('nameCn', '') for m in course_mods}
    for sid in SCIENCE_SUBJECTS:
        fname = CARD_FILE[sid][0]
        mods = loaded[fname].get('modules')
        require(isinstance(mods, list), '%s.js: modules 不是数组' % fname)
        module_names[sid] = {m['id']: m.get('name', '') for m in mods}
        miss = [c['module'] for c in cards_by_subject[sid] if c['module'] not in module_names[sid]]
        require(not miss, '%s: card.module 在 modules 中找不到：%s' % (sid, sorted(set(miss))[:3]))
    en_miss = [c['module'] for c in cards_by_subject['english']
               if c['module'] not in module_names['english']]
    require(not en_miss, 'english: card.module 在 course.js modules 中找不到：%s'
            % sorted(set(en_miss))[:3])

    # 3) 题目数口径：英语只用 courseContent.questions；四科用各自 questions。
    #    每题必须有非空字符串 knowledge_id 且命中五科 ID 全集（不静默漏计）。
    qcounts = collections.Counter()
    question_totals = {}

    def count_source(qs, label):
        require(isinstance(qs, (dict, list)), '%s: questions 异常' % label)
        n = 0
        for q in iter_questions(qs):
            require(isinstance(q, dict), '%s: 题目不是对象' % label)
            kid = q.get('knowledge_id')
            require(isinstance(kid, str) and kid,
                    '%s: 存在缺 knowledge_id 或空值的题（旧口径 if kid 会静默漏计）' % label)
            require(kid in all_card_ids, '%s: 孤儿 knowledge_id %r' % (label, kid))
            qcounts[kid] += 1
            n += 1
        return n

    cc_questions = loaded['courseContent'].get('questions')
    question_totals['english'] = count_source(cc_questions, 'courseContent')
    for sid in SCIENCE_SUBJECTS:
        fname = CARD_FILE[sid][0]
        question_totals[sid] = count_source(loaded[fname].get('questions'), fname)

    # 4) 精讲来源：按科分源，禁止把英语 / 理科来源混成并集后按科相交。
    en_guides = loaded['teachingGuides'].get('guides')
    require(isinstance(en_guides, dict), 'teachingGuides.js: guides 不是对象')
    en_guide_ids = set(en_guides.keys())
    sci_guide_ids = set()
    manifest_counts = {}
    for name in ('scienceBaseModuleManifest', 'scienceModuleManifest'):
        mods = loaded[name].get('modules')
        require(isinstance(mods, list), '%s.js: modules 不是数组' % name)
        manifest_counts[name] = {
            'modules': len(mods),
            'ids': sum(len(m.get('knowledge_ids', [])) for m in mods),
        }
        for m in mods:
            for kid in m.get('knowledge_ids', []):
                require(isinstance(kid, str) and kid,
                        '%s.js: knowledge_ids 含非字符串 / 空值' % name)
                sci_guide_ids.add(kid)

    require(en_guide_ids <= source_ids_by_subject['english'],
            'teachingGuides.guides 含非英语知识点 ID：%s'
            % sorted(en_guide_ids - source_ids_by_subject['english'])[:3])
    require(sci_guide_ids <= sci_ids,
            '理科 manifest 含非理科知识点 ID：%s' % sorted(sci_guide_ids - sci_ids)[:3])
    require(not (en_guide_ids & sci_ids),
            '英语 guides 与理科 cards 交叉污染：%s' % sorted(en_guide_ids & sci_ids)[:3])
    require(not (sci_guide_ids & source_ids_by_subject['english']),
            '理科 manifest 与英语 cards 交叉污染：%s'
            % sorted(sci_guide_ids & source_ids_by_subject['english'])[:3])
    require(sci_guide_ids == sci_ids,
            '理科 manifest 并集 != 理科 cards 集合（多 %d / 少 %d）'
            % (len(sci_guide_ids - sci_ids), len(sci_ids - sci_guide_ids)))

    guide_ids_by_subject = {}
    guide_ids_by_subject['english'] = en_guide_ids
    for sid in SCIENCE_SUBJECTS:
        guide_ids_by_subject[sid] = sci_guide_ids & source_ids_by_subject[sid]
        require(guide_ids_by_subject[sid] == source_ids_by_subject[sid],
                '%s: manifest 未覆盖全部 cards（缺 %d）'
                % (sid, len(source_ids_by_subject[sid] - guide_ids_by_subject[sid])))

    # 5) 生成 7 列规范行，按 (学科序, id) 排序
    triples = []
    for sid in SUBJECT_ORDER:
        for c in cards_by_subject[sid]:
            kid, title, module, prereq = _card_fields(c, sid)
            for p in prereq:
                require(isinstance(p, str) and PREREQ_SEP not in p,
                        '%s: prereq 含分隔符或非字符串：%r' % (kid, p))
                require(p in all_card_ids,
                        '%s: prereq 指向不存在的知识点 ID：%r' % (kid, p))
            row = {
                'id': kid,
                'title': title,
                'module': module,
                'prerequisites': PREREQ_SEP.join(prereq),
                'question_count': int(qcounts.get(kid, 0)),
                'has_guide': bool(kid in guide_ids_by_subject[sid]),
                'textbook_chapter': '',
            }
            triples.append((SUBJECT_INDEX[sid], kid, row))
    triples.sort(key=lambda t: (t[0], t[1]))
    rows = [t[2] for t in triples]

    per_subject_rows = {
        sid: sum(1 for r in rows if id_to_subject[r['id']] == sid)
        for sid in SUBJECT_ORDER
    }
    per_subject_with_guide = {
        sid: sum(1 for r in rows if id_to_subject[r['id']] == sid and r['has_guide'])
        for sid in SUBJECT_ORDER
    }
    with_guide = sum(1 for r in rows if r['has_guide'])
    counts = {
        'total': len(rows),
        'english': per_subject_rows['english'],
        'math': per_subject_rows['math'],
        'physics': per_subject_rows['physics'],
        'chemistry': per_subject_rows['chemistry'],
        'biology': per_subject_rows['biology'],
        'with_guide': with_guide,
        'without_guide': len(rows) - with_guide,
    }

    # 6) 口径说明 / caveats 用到的背景数字（只读，不并入题目数计数）
    cc_q = list(iter_questions(cc_questions))
    cc_kid_set = set(q.get('knowledge_id') for q in cc_q if q.get('knowledge_id'))
    runtime_pool = collections.Counter()
    for q in cc_q:
        if not q.get('material_id') and q.get('knowledge_id'):
            runtime_pool[q['knowledge_id']] += 1
    qb_q = []
    qb_kid_set = set()
    if qb_available:
        qb_questions = loaded['questionBank'].get('questions')
        require(isinstance(qb_questions, (dict, list)),
                'questionBank.js(可选源): questions 异常')
        qb_q = list(iter_questions(qb_questions))
        qb_kid_set = set(q.get('primary_knowledge_id') for q in qb_q
                         if q.get('primary_knowledge_id'))
        for q in qb_q:
            if not q.get('material_id') and q.get('primary_knowledge_id'):
                runtime_pool[q['primary_knowledge_id']] += 1

    en_ids = source_ids_by_subject['english']
    en_script = collections.Counter(q.get('knowledge_id') for q in cc_q
                                    if q.get('knowledge_id'))
    # 逐知识点运行时池计数（英语；所有英语 id 都给值，确定性按 id 排序）
    runtime_by_id = {kid: int(runtime_pool.get(kid, 0)) for kid in sorted(en_ids)}
    diff_ids = [kid for kid in sorted(en_ids)
                if en_script.get(kid, 0) != runtime_pool.get(kid, 0)]
    runtime_gt = [kid for kid in sorted(en_ids)
                  if runtime_pool.get(kid, 0) > en_script.get(kid, 0)]
    script_gt = [kid for kid in sorted(en_ids)
                 if en_script.get(kid, 0) > runtime_pool.get(kid, 0)]

    context = {
        'qb_available': qb_available,
        'qb_error': qb_error,
        'cc_question_count': len(cc_q),
        'cc_kid_count': len(cc_kid_set),
        'cc_with_material': sum(1 for q in cc_q if q.get('material_id')),
        'cc_no_material': sum(1 for q in cc_q if not q.get('material_id')),
        'cc_no_material_kid_count': len(set(
            q.get('knowledge_id') for q in cc_q
            if not q.get('material_id') and q.get('knowledge_id'))),
        'qb_question_count': len(qb_q) if qb_available else None,
        'qb_kid_count': len(qb_kid_set) if qb_available else None,
        'qb_kids_subset_of_cc': bool(qb_kid_set <= cc_kid_set) if qb_available else None,
        'english_card_count': card_counts_by_subject['english'],
        'gram0016_cc_count': int(qcounts.get('GRAM-0016', 0)),
        'science_manifest_union_count': len(sci_guide_ids),
        'science_card_count': len(sci_ids),
        'science_manifest_equals_cards': bool(sci_guide_ids == sci_ids),
        'manifest_counts': manifest_counts,
        'question_totals': question_totals,
        # QB 可用才算得出完整的运行时补习池口径；不可用则降级为 None（未验证），
        # 但题目数 / 精讲 / 行生成不依赖 QB，整表照常生成（可选源解耦）
        'runtime_pool_total': sum(runtime_pool.values()) if qb_available else None,
        'runtime_pool_kid_count': len(runtime_pool) if qb_available else None,
        'english_script_total': sum(en_script.values()),
        'english_runtime_diff_kids': len(diff_ids) if qb_available else None,
        'english_runtime_gt_script_kids': len(runtime_gt) if qb_available else None,
        'english_script_gt_runtime_kids': len(script_gt) if qb_available else None,
        'runtime_by_id': runtime_by_id if qb_available else None,
        'runtime_diff_ids': diff_ids if qb_available else None,
        'zero_question_cards': [r['id'] for r in rows if r['question_count'] == 0],
        'english_no_guide_prefixes': {
            'VOC': sum(1 for r in rows if not r['has_guide']
                       and id_to_subject[r['id']] == 'english'
                       and r['id'].startswith('VOC-')),
            'LISTEN': sum(1 for r in rows if not r['has_guide']
                          and id_to_subject[r['id']] == 'english'
                          and r['id'].startswith('LISTEN-')),
        },
    }

    return {
        'rows': rows,
        'counts': counts,
        'per_subject_rows': per_subject_rows,
        'per_subject_with_guide': per_subject_with_guide,
        'source_ids_by_subject': source_ids_by_subject,
        'card_counts_by_subject': card_counts_by_subject,
        'cards_by_subject': cards_by_subject,
        'card_by_id': card_by_id,
        'id_to_subject': id_to_subject,
        'module_names': module_names,
        'guide_ids_by_subject': guide_ids_by_subject,
        'en_guide_ids': en_guide_ids,
        'sci_guide_ids': sci_guide_ids,
        'qcounts': qcounts,
        'context': context,
    }


# ---------------------------------------------------------------------------
# 独立重算路径（--check 用）：不同解析器 + 不同计数循环 + 字面文件名
# ---------------------------------------------------------------------------
def independent_recompute(root):
    d = {name: load_independent(root, name) for name in CORE_FILES}
    en_cards = d['knowledgeBase']['entries']
    sci_cards = {}
    for sid in SCIENCE_SUBJECTS:
        sci_cards[sid] = d[sid]['cards']
    all_ids = set(c['id'] for c in en_cards)
    for sid in SCIENCE_SUBJECTS:
        all_ids |= set(c['id'] for c in sci_cards[sid])

    # 独立计数循环：不复用 recompute 的 count_source / CARD_FILE
    qc = collections.defaultdict(int)
    cc_total = 0
    for q in d['courseContent']['questions'].values():
        kid = q.get('knowledge_id')
        require(isinstance(kid, str) and kid and kid in all_ids,
                '独立路径: courseContent 孤儿 / 缺失 knowledge_id：%r' % kid)
        qc[kid] += 1
        cc_total += 1
    sci_q_total = {}
    for sid in SCIENCE_SUBJECTS:
        n = 0
        for q in d[sid]['questions'].values():
            kid = q.get('knowledge_id')
            require(isinstance(kid, str) and kid and kid in all_ids,
                    '独立路径: %s 孤儿 / 缺失 knowledge_id：%r' % (sid, kid))
            qc[kid] += 1
            n += 1
        sci_q_total[sid] = n

    # 独立精讲集合：字面文件名，不复用 guide_ids_by_subject
    en_guides = set(d['teachingGuides']['guides'].keys())
    sci_guides = set()
    base_n = inc_n = 0
    for m in d['scienceBaseModuleManifest']['modules']:
        for kid in m.get('knowledge_ids', []):
            sci_guides.add(kid)
            base_n += 1
    for m in d['scienceModuleManifest']['modules']:
        for kid in m.get('knowledge_ids', []):
            sci_guides.add(kid)
            inc_n += 1
    sci_ids = set()
    for sid in SCIENCE_SUBJECTS:
        sci_ids |= set(c['id'] for c in sci_cards[sid])
    require(en_guides <= set(c['id'] for c in en_cards),
            '独立路径: 英语 guides 含越界 ID')
    require(sci_guides == sci_ids, '独立路径: 理科 manifest 并集 != 理科 cards')

    by_id = {}
    for sid, cards in [('english', en_cards)] + [(s, sci_cards[s]) for s in SCIENCE_SUBJECTS]:
        guide_set = en_guides if sid == 'english' else sci_guides
        for c in cards:
            kid = c['id']
            by_id[kid] = {
                'subject': sid,
                'title': c['nameCn'],
                'module': c['module'],
                'prerequisites': PREREQ_SEP.join(c.get('prereq', [])),
                'question_count': int(qc.get(kid, 0)),
                'has_guide': bool(kid in guide_set),
            }
    return {
        'by_id': by_id,
        'cc_total': cc_total,
        'sci_q_total': sci_q_total,
        'en_guide_count': len(en_guides),
        'sci_guide_union': len(sci_guides),
        'base_manifest_ids': base_n,
        'inc_manifest_ids': inc_n,
        'base_manifest_modules': len(d['scienceBaseModuleManifest']['modules']),
        'inc_manifest_modules': len(d['scienceModuleManifest']['modules']),
    }


def verify_baseline(r, ind):
    """硬断言常量 + 独立路径逐行交叉核对（回答『解析逻辑算错仍绿』）。"""
    b = EXPECTED_BASELINE
    rows = r['rows']
    c = r['counts']
    ctx = r['context']

    # (a) 独立路径逐行：ID 集合、逐字段、逐题目数、逐精讲标记
    out_ids = set(x['id'] for x in rows)
    require(out_ids == set(ind['by_id']),
            '独立路径 ID 集合不一致（多 %s / 少 %s）'
            % (sorted(out_ids - set(ind['by_id']))[:3],
               sorted(set(ind['by_id']) - out_ids)[:3]))
    for x in rows:
        e = ind['by_id'][x['id']]
        for f in ('title', 'module', 'prerequisites', 'question_count', 'has_guide'):
            require(x[f] == e[f],
                    '独立路径逐行不一致：%s.%s 主=%r 独立=%r'
                    % (x['id'], f, x[f], e[f]))

    # (b) 硬断言：总表规模
    require(c['total'] == b['total_rows'], '基线 TOTAL 不符：%s != %s' % (c['total'], b['total_rows']))
    for sid in SUBJECT_ORDER:
        require(r['per_subject_rows'][sid] == b['per_subject'][sid],
                '基线 %s 行数不符：%s != %s'
                % (sid, r['per_subject_rows'][sid], b['per_subject'][sid]))
        require(r['per_subject_with_guide'][sid] == b['per_subject_with_guide'][sid],
                '基线 %s 有精讲数不符：%s != %s'
                % (sid, r['per_subject_with_guide'][sid], b['per_subject_with_guide'][sid]))
    require(c['with_guide'] == b['with_guide'], '基线 WITH_GUIDE 不符')
    require(c['without_guide'] == b['without_guide'], '基线 WITHOUT_GUIDE 不符')

    # (c) 硬断言：精讲来源规模（漏读字段 / 少一份 manifest 都会挂）
    require(len(r['en_guide_ids']) == b['en_guide_count'], '基线 英语 guides 键数不符')
    require(len(r['sci_guide_ids']) == b['sci_guide_union'], '基线 理科 manifest 并集不符')
    require(ctx['manifest_counts']['scienceBaseModuleManifest']['modules'] == b['base_manifest_modules'],
            '基线 base manifest 模块数不符')
    require(ctx['manifest_counts']['scienceBaseModuleManifest']['ids'] == b['base_manifest_ids'],
            '基线 base manifest ID 数不符')
    require(ctx['manifest_counts']['scienceModuleManifest']['modules'] == b['inc_manifest_modules'],
            '基线 inc manifest 模块数不符')
    require(ctx['manifest_counts']['scienceModuleManifest']['ids'] == b['inc_manifest_ids'],
            '基线 inc manifest ID 数不符')
    require(ind['en_guide_count'] == b['en_guide_count'], '独立路径 英语 guides 数不符')
    require(ind['sci_guide_union'] == b['sci_guide_union'], '独立路径 理科 manifest 并集不符')
    require(ind['base_manifest_ids'] == b['base_manifest_ids'], '独立路径 base manifest ID 数不符')
    require(ind['inc_manifest_ids'] == b['inc_manifest_ids'], '独立路径 inc manifest ID 数不符')

    # (d) 硬断言：题目来源规模与逐科求和
    require(ctx['question_totals']['english'] == b['cc_questions'], '基线 courseContent 题数不符')
    require(ind['cc_total'] == b['cc_questions'], '独立路径 courseContent 题数不符')
    for sid in SCIENCE_SUBJECTS:
        require(ctx['question_totals'][sid] == b['science_questions'][sid],
                '基线 %s 题数不符' % sid)
        require(ind['sci_q_total'][sid] == b['science_questions'][sid],
                '独立路径 %s 题数不符' % sid)
    for sid in SUBJECT_ORDER:
        s = sum(x['question_count'] for x in rows if r['id_to_subject'][x['id']] == sid)
        require(s == b['question_count_sum'][sid],
                '基线 %s question_count 求和不符：%s != %s'
                % (sid, s, b['question_count_sum'][sid]))
    require(sorted(ctx['zero_question_cards']) == sorted(b['zero_question_cards']),
            '基线 0 题知识点集合不符：%s' % ctx['zero_question_cards'])
    require(ctx['gram0016_cc_count'] == b['gram0016_cc_count'], '基线 GRAM-0016 题数不符')

    # (e) 硬断言：英语两套题库口径差异
    require(ctx['cc_kid_count'] == b['cc_kid_count'], '基线 cc 覆盖知识点数不符')
    require(ctx['cc_with_material'] == b['cc_with_material'], '基线 cc 带 material_id 题数不符')
    require(ctx['cc_no_material_kid_count'] == b['cc_no_material_kid_count'],
            '基线 cc 无 material_id 覆盖知识点数不符')
    require(ctx['english_script_total'] == b['english_script_total'], '基线 英语本表口径总题数不符')
    # QB 是可选背景源：不可用时运行时补习池 / 差异数字降级为『未验证』，跳过这几项硬断言，
    # 但题目数、精讲、行生成与其余全部基线断言照常执行（可选源解耦，不中止整表）。
    if ctx['qb_available']:
        require(ctx['runtime_pool_total'] == b['english_runtime_pool_total'], '基线 运行时补习池总题数不符')
        require(ctx['english_runtime_diff_kids'] == b['english_runtime_diff_kids'],
                '基线 英语两者不等的知识点数不符')
        require(ctx['english_runtime_gt_script_kids'] == b['english_runtime_gt_script_kids'],
                '基线 运行时>本表 知识点数不符')
        require(ctx['english_script_gt_runtime_kids'] == b['english_script_gt_runtime_kids'],
                '基线 本表>运行时 知识点数不符')
        require(ctx['qb_question_count'] == b['qb_questions'], '基线 QB 题数不符')
        require(ctx['qb_kid_count'] == b['qb_kid_count'], '基线 QB 知识点数不符')
    else:
        for k in ('runtime_pool_total', 'english_runtime_diff_kids',
                  'english_runtime_gt_script_kids', 'english_script_gt_runtime_kids'):
            require(ctx[k] is None, 'QB 不可用时 %s 应降级为 None' % k)


# ---------------------------------------------------------------------------
# 产物渲染（确定性：固定顺序、无时间、无随机、无绝对路径、LF 换行）
# ---------------------------------------------------------------------------
def build_meta(r):
    c = r['context']
    qb_ok = qb_numbers_available(c)
    # 全部数字由 context 实算值渲染，不写死；QB 降级时明确标未验证，不把 None 当事实
    if qb_ok:
        pool_sentence = (
            '这不是运行时补习换题池题数：该池为 COURSE_CONTENT.questions(!material_id) '
            '+ QUESTION_BANK.questions(!material_id)，实测 %d 题，%d 个英语知识点中 '
            '%d 个与本列不等（%d 个池更多 / %d 个本列更多）。'
            % (c['runtime_pool_total'], c['english_card_count'],
               c['english_runtime_diff_kids'], c['english_runtime_gt_script_kids'],
               c['english_script_gt_runtime_kids'])
        )
        qb_excluded = (
            'js/data/questionBank.js 的 %d 题（primary_knowledge_id，%d 个知识点，'
            '是 courseContent %d 个 kid 的子集：%s）'
            % (c['qb_question_count'], c['qb_kid_count'], c['cc_kid_count'],
               disp(c['qb_kids_subset_of_cc']))
        )
    else:
        pool_sentence = (
            '这不是运行时补习换题池题数：该池为 COURSE_CONTENT.questions(!material_id) '
            '+ QUESTION_BANK.questions(!material_id)；本次 js/data/questionBank.js '
            '不可用（可选源降级），补习池题数与差异均为未验证，未写入确定数字。'
        )
        qb_excluded = (
            'js/data/questionBank.js 的题目（primary_knowledge_id）；本次该可选源不可用，'
            '题数与知识点数为未验证，不在本表口径内'
        )
    # 口径负责人书面确认（Option A）要求的显式句子
    qcount_plain = (
        'question_count 是该知识点在本次所选题库中的题目条数；英语采用 courseContent.js，'
        '与 questionBank.js 是两套独立题库，本列不采用后者；某知识点计数为 0 或 1 时，'
        '不代表该点有不少于 2 道可用于换题复测的题，也不代表题目内容已核对正确。'
    )
    return {
        'schema_version': 'knowledge-inventory-p0-v3',
        'stage': 'P0-④ 知识点总表（冻结与盘点）',
        'generated_by': 'tools/build_knowledge_inventory.py',
        'purpose': '只读盘点当前源码中的知识点元数据；不改写任何课程数据，不做内容验收',
        'columns': list(COLUMNS),
        'column_definitions': {
            'id': '知识点 ID（card.id / entry.id，原样抄录，不改）',
            'title': '知识点中文标题（card.nameCn）',
            'module': '所属模块标识（card.module 短码）；中文名见 meta.module_names',
            'prerequisites': "前置知识点 ID（card.prereq，不含 related），以 ';' 连接成字符串；空数组为空串",
            'question_count': (
                '题目数 = 英语 courseContent.questions 按 knowledge_id 全量计数（本次实算 %d 题），'
                '四科各自 <subject>.js 的 questions 按 knowledge_id 计数；'
                '不做 material_id 过滤、不并入 QUESTION_BANK、不计物理独立检测题。'
                % c['english_script_total']
                + pool_sentence + qcount_plain +
                '详见 meta.question_count_scope、meta.english_runtime_pool 与 caveats。'
                '严禁把本列误读为『每点都有可换的题』。'
            ),
            'has_guide': '有没有精讲（结构存在性）；CSV 写 有/无，JSON 写布尔；按科分源判定，详见 meta.methodology.guide',
            'textbook_chapter': '教材章节，一律空字符串（待填，不推断、不编造）',
        },
        'sort_order': '按 (学科, id) 排序；学科序固定 english, math, physics, chemistry, biology；id 字符串升序',
        'prerequisites_separator': PREREQ_SEP,
        'has_guide_encoding': {'csv': {'有': True, '无': False}, 'json': 'boolean'},
        'methodology': {
            'card_sources': {
                'english': 'js/data/knowledgeBase.js 的 entries',
                'math': 'js/data/math.js 的 cards',
                'physics': 'js/data/physics.js 的 cards',
                'chemistry': 'js/data/chemistry.js 的 cards',
                'biology': 'js/data/biology.js 的 cards',
            },
            'module_name_sources': {
                'english': 'js/data/course.js 的 modules[].nameCn（与 tools/build_development_checklist.py 的硬编码映射不一致，择此并注明）',
                'science': '各自 <subject>.js 的 modules[].name',
            },
            'question_count': (
                '英语=js/data/courseContent.js 的 questions 按 knowledge_id 归集；'
                '四科=各自 <subject>.js 的 questions 按 knowledge_id 归集；'
                '不做 material_id 过滤；不并入 QUESTION_BANK；不计物理独立检测题；'
                '不按 lesson.question_ids / extension_ids 计；'
                '每题必须有非空字符串 knowledge_id 且命中五科 card ID 全集，否则报错'
            ),
            'guide': (
                '英语=js/data/teachingGuides.js 的 guides 键（必须全落在英语 cards 内）；'
                '理科=js/data/scienceBaseModuleManifest.js 与 js/data/scienceModuleManifest.js '
                '的 modules[].knowledge_ids 并集（必须全落在理科 cards 内，并集恒等于理科 cards 集合）；'
                '两组来源互不重叠；任一越界 / 交叉即报错。不读 js/data/scienceGuides.js 归档正文'
            ),
            'english_two_question_banks_choice': (
                '运行时 COURSE_CONTENT.questions 与 QUESTION_BANK.questions 两套并用；'
                '本表选 courseContent 作单一口径，QUESTION_BANK 仅作背景、不并入计数'
            ),
            'textbook_chapter': (
                '全 %d 行留空；现行数据无教材章节字段，教材版本/考卷/题型/分值须先与用户确认'
                '并查当年官方文件后才能写，本表不预设' % r['counts']['total']
            ),
            'check': (
                'verify_recomputed（内部一致性）+ independent_recompute（换解析策略与计数循环的逐行重算，'
                '注意两路径共用同一 json 库与模块级常量，本身不构成独立证据）'
                '+ EXPECTED_BASELINE（P0 冻结期硬断言常量，是唯一外部锚）+ 已有产物字节级核对；'
                '三者一致且命中硬基线才算通过。产物缺失默认 CHECK=FAILED / 非零退出，'
                '仅 --recompute-only 跳过成品核对；另有 --self-test 与 --print-baseline 辅助核查'
            ),
        },
        'question_count_scope': {
            'fixed_7_column_contract': (
                '本 ask 硬性要求每行恰好 7 列且顺序固定，故不新增第 8 列 runtime_pool_count、'
                '不改列名；口径以本字段、meta.column_definitions.question_count、'
                'meta.english_runtime_pool 与 caveats 机器可读地标注，供下游自行比对。'
                '口径负责人已书面确认：CSV 保持 7 列裸数字、JSON 标注足够，'
                '「仅看 CSV 看不到口径」是已知局限（见 caveats 对应条），不要求 CSV 内解决'
            ),
            'question_count_plain_statement': qcount_plain,
            'english': {
                'source': 'js/data/courseContent.js 的 questions（全量，不过滤 material_id）',
                'script_total': c['english_script_total'],
                'kids_covered': c['cc_kid_count'],
                'cards_total': c['english_card_count'],
                'questions_with_material_id': c['cc_with_material'],
                'questions_without_material_id': c['cc_no_material'],
                'runtime_pool_kids_covered_without_material_id': c['cc_no_material_kid_count'],
            },
            'science': {
                'source': '各自 <subject>.js 的 questions',
                'totals': {s: c['question_totals'][s] for s in SCIENCE_SUBJECTS},
                'note': '不含 js/data/physicsChecks.js 的独立检测题（未读、未验证）',
            },
            'excluded': [
                qb_excluded,
                'js/data/physicsChecks.js 的独立检测题',
                'lesson.question_ids / extension_ids 口径',
            ],
        },
        'english_runtime_pool': {
            'definition': (
                'js/core/learning_checks.js:132-133 的英语补习换题池 per knowledge_id 计数：'
                'COURSE_CONTENT.questions 中 !material_id 且 knowledge_id 命中 + '
                'QUESTION_BANK.questions 中 !material_id 且 primary_knowledge_id 命中'
            ),
            'available': c['qb_available'],
            'total': c['runtime_pool_total'],
            'kids_covered': c['runtime_pool_kid_count'],
            'difference_knowledge_ids': c['english_runtime_diff_kids'],
            'runtime_gt_script_knowledge_ids': c['english_runtime_gt_script_kids'],
            'script_gt_runtime_knowledge_ids': c['english_script_gt_runtime_kids'],
            'by_id': c['runtime_by_id'],
            'note': (
                'by_id 覆盖全部英语知识点（含池计数为 0 的点），按 id 排序；供下游逐点比对 '
                'question_count。若 js/data/questionBank.js 不可解析（可选源降级），本组数字为 '
                'null（未验证），但题目数、精讲、行生成不依赖它，整表照常生成。'
                '所有非 null 数字均为 int，不混用字符串类型'
            ),
        },
        'module_names': r['module_names'],
        'counts': r['counts'],
        'per_subject_rows': r['per_subject_rows'],
        'per_subject_with_guide': r['per_subject_with_guide'],
        'sources': ['js/data/%s.js' % n for n in NEEDED_FILES],
        'sources_note': (
            'questionBank.js 为可选源，仅提供口径说明与 caveats 背景数字，解析失败不中止整表；'
            '未读取 js/data/scienceGuides.js 归档与 js/data/physicsChecks.js'
        ),
        'english_question_bank_context': {
            # 数值字段一律 int；QB 不可用时用 null 表达未验证，不用字符串，避免类型混用
            'course_content_questions': int(c['cc_question_count']),
            'course_content_kid_count': int(c['cc_kid_count']),
            'course_content_with_material': int(c['cc_with_material']),
            'course_content_no_material_kid_count': int(c['cc_no_material_kid_count']),
            'question_bank_questions': (int(c['qb_question_count']) if qb_ok else None),
            'question_bank_kid_count': (int(c['qb_kid_count']) if qb_ok else None),
            'question_bank_kids_subset_of_course_content': c['qb_kids_subset_of_cc'],
            'question_bank_available': bool(c['qb_available']),
            'question_bank_error': c['qb_error'],
            'question_bank_note': (
                'question_bank_questions / question_bank_kid_count 为 int；'
                '可选源不可用时为 null（未验证），不输出字符串'
            ),
            'GRAM-0016_course_content_count': int(c['gram0016_cc_count']),
            'english_no_guide_prefixes': c['english_no_guide_prefixes'],
            'GRAM-0016_brief_typo': (
                '本 ask 的 brief.caveats 第 2 条误称 GRAM-0016 无 guides 键；实读 '
                'js/data/teachingGuides.js 确认它在 guides 中（有 hook/concepts/examples/'
                'contrasts/pitfalls/recap/anatomy/human_reviewed/source），'
                '本表 has_guide=有。brief 该句为笔误，切勿据此把「有」改成「无」。'
            ),
        },
        'science_manifest_context': {
            'manifest_union_count': c['science_manifest_union_count'],
            'science_card_count': c['science_card_count'],
            'union_equals_science_cards': c['science_manifest_equals_cards'],
        },
        'baseline': {
            'note': (
                'EXPECTED_BASELINE 是 P0 冻结期硬断言常量（唯一外部锚）；源数据合法变更后'
                '必须递增 baseline_version、同步更新常量并复核，否则 --check / 生成会主动'
                'CHECK=FAILED（fail-closed，不是 bug）。可用 --print-baseline 打印当前实算值'
                '与硬基线对照，用 --self-test 验证 fail-closed 守卫；不要放宽断言来变绿'
            ),
            'baseline_version': BASELINE_VERSION,
            'sha256': baseline_sha256(),
            'expected': EXPECTED_BASELINE,
        },
        'verification_boundary': (
            '脚本跑通 / --check 通过 ≠ 内容已核对 ≠ 真机验收 ≠ 已部署；'
            'content_correctness_verified / deployed / 浏览器 / 真机一律未声称'
        ),
    }


def qcount_plain_caveat(sentence):
    """把口径负责人要求的显式句子包成一条独立 caveat。"""
    return '【question_count 口径声明】' + sentence


def build_caveats(r):
    c = r['context']
    qb_ok = qb_numbers_available(c)
    # 口径负责人书面确认（Option A）要求的显式句子，原样写入 caveats 与 question_count_scope
    qcount_plain = (
        'question_count 是该知识点在本次所选题库中的题目条数；英语采用 courseContent.js，'
        '与 questionBank.js 是两套独立题库，本列不采用后者；某知识点计数为 0 或 1 时，'
        '不代表该点有不少于 2 道可用于换题复测的题，也不代表题目内容已核对正确。'
    )
    # QB 可用与降级两种口径说明，全部由 context 实算值渲染，绝不把 None 当事实
    if qb_ok:
        caveat1 = (
            f"【英语两套题库都被运行时使用，单一口径是取舍】补习换题池"
            f"（js/core/learning_checks.js:132-133）concat 了 js/data/courseContent.js 的 "
            f"questions（knowledge_id，{c['cc_question_count']} 题 / 覆盖 {c['cc_kid_count']} "
            f"个知识点）与 js/data/questionBank.js 的 questions（primary_knowledge_id，"
            f"{c['qb_question_count']} 题 / 覆盖 {c['qb_kid_count']} 个知识点），"
            f"两者都过滤 !material_id；js/core/course_content.js:179-181 又把课程题注册进 "
            f"QuestionEngine。本表题目数只按 courseContent.questions 全量 knowledge_id 计数，"
            f"不并入 QUESTION_BANK（QB 知识点是 cc 的子集：{disp(c['qb_kids_subset_of_cc'])}）。"
            f"实测：本表英语合计 {c['english_script_total']} 题，运行时补习池合计 "
            f"{c['runtime_pool_total']} 题；{c['english_card_count']} 个英语知识点中 "
            f"{c['english_runtime_diff_kids']} 个两者不等"
            f"（{c['english_runtime_gt_script_kids']} 个池更多 / "
            f"{c['english_script_gt_runtime_kids']} 个本表更多）。代价：这 "
            f"{c['english_runtime_gt_script_kids']} 个知识点题目数被低估、"
            f"{c['qb_question_count']} 道 QB 题完全不计入。"
        )
        caveat_zerokid = (
            f"【题目数为 0 的知识点】courseContent.questions 只覆盖 {c['cc_kid_count']} / "
            f"{c['english_card_count']} 个英语知识点；GRAM-0016 在 courseContent 里为 "
            f"{c['gram0016_cc_count']} 题，本表如实写 0（QUESTION_BANK 里也没有题："
            f"{disp(c['qb_kids_subset_of_cc'])} 为 QB 知识点是 cc 子集的实测结论，"
            f"GRAM-0016 不在 QB 的 {c['qb_kid_count']} 个知识点内）。"
            f"{c['cc_kid_count']} ≠ {c['english_card_count']} 的差额必须点明。"
        )
        qb_degrade = (
            "【可选源降级约定】js/data/questionBank.js 仅是背景数字源，题目数 / 精讲 / "
            "行生成不依赖它；若它不可解析，QB 题数、知识点数、运行时补习池题数与差异"
            "一律写 null / 未验证，绝不写成确定事实，相关硬断言也条件跳过，整表照常生成。"
        )
    else:
        caveat1 = (
            f"【英语两套题库都被运行时使用，单一口径是取舍】补习换题池"
            f"（js/core/learning_checks.js:132-133）concat 了 js/data/courseContent.js 的 "
            f"questions（knowledge_id，{c['cc_question_count']} 题 / 覆盖 {c['cc_kid_count']} "
            f"个知识点）与 js/data/questionBank.js 的 questions（primary_knowledge_id），"
            f"两者都过滤 !material_id；js/core/course_content.js:179-181 又把课程题注册进 "
            f"QuestionEngine。本表题目数只按 courseContent.questions 全量 knowledge_id 计数，"
            f"不并入 QUESTION_BANK。本次 js/data/questionBank.js 不可用（可选源降级："
            f"{disp(c['qb_error'])}），故 QB 题数 / 知识点数、运行时补习池题数与两者差异"
            f"均为未验证，未写入任何确定数字；本表英语合计 {c['english_script_total']} 题"
            f"来自 courseContent，与 QB 无关。"
        )
        caveat_zerokid = (
            f"【题目数为 0 的知识点】courseContent.questions 只覆盖 {c['cc_kid_count']} / "
            f"{c['english_card_count']} 个英语知识点；GRAM-0016 在 courseContent 里为 "
            f"{c['gram0016_cc_count']} 题，本表如实写 0。本次 QUESTION_BANK 可选源不可用，"
            f"『GRAM-0016 在 QB 里也没有题』未验证，不作为结论。"
            f"{c['cc_kid_count']} ≠ {c['english_card_count']} 的差额必须点明。"
        )
        qb_degrade = (
            "【本次为可选源降级模式】js/data/questionBank.js 不可解析，QB 题数、知识点数、"
            "运行时补习池题数与差异全部为未验证（meta 中相应数值字段为 null），"
            "不写成确定事实；题目数、精讲、行生成不依赖它，963 行照常生成。"
        )
    return [
        caveat1,
        qcount_plain_caveat(qcount_plain),
        "【仅看 CSV 的已知局限（口径负责人书面确认）】本 ask 硬性要求 CSV 每行恰好 7 列、"
        "顺序固定且两次运行字节一致，故 CSV 不加注释行 / 尾注行 / 第 8 列，"
        "question_count 在 CSV 中是裸数字；题目数口径的权威说明只在 JSON 的 "
        "meta.column_definitions.question_count、meta.question_count_scope、"
        "meta.english_runtime_pool 与本 caveats。仅看 CSV 看不到口径是已知局限，"
        "不要求也不可能在 CSV 内解决，由 run owner 在验收汇报的『口径与已知歧义』"
        "『未验 / 未做』与最终结论中如实披露；不构成本脚本的缺陷。",
        "【为何不加第 8 列 runtime_pool_count】本 ask 硬性要求每行恰好 7 列且顺序固定，"
        "加列 / 改列名会破坏契约，故改为在 JSON 的 meta.question_count_scope、"
        "meta.english_runtime_pool（含逐知识点 by_id 池计数）、"
        "meta.column_definitions.question_count 与下列 caveats 机器可读地标注口径。"
        "口径负责人已书面确认 JSON 标注足够、CSV 保持 7 列裸数字。"
        "下游可据此逐点比对，若确需逐行第二列计数须先修改列契约或另开一份表。",
        qb_degrade,
        f"【与运行时补习池的过滤差异】补习换题池对两套英语题都加了 !q.material_id 过滤；"
        f"courseContent {c['cc_question_count']} 题中 {c['cc_with_material']} 题带 material_id，"
        f"不带 material_id 的 {c['cc_no_material']} 题只覆盖 {c['cc_no_material_kid_count']} 个知识点。"
        f"本表按全量题库统计、不做 material_id 过滤，口径与补习换题池不同，"
        f"question_count 不是『每点都有可换的题』，严禁误读。",
        caveat_zerokid,
        "【GRAM-0016 的 brief 笔误，书面确认】本 ask 的 brief.caveats 第 2 条称『GRAM-0016 "
        "也没有 guides 键（属 103 个无精讲之一）』，与源不符：实读 "
        "js/data/teachingGuides.js 确认 GRAM-0016 在 guides 中（含 hook / concepts / examples / "
        "contrasts / pitfalls / recap / anatomy / human_reviewed / source），是一篇真实精讲。"
        f"英语 {r['counts']['without_guide']} 个无精讲实测精确为 "
        f"VOC-({c['english_no_guide_prefixes']['VOC']}) + LISTEN-({c['english_no_guide_prefixes']['LISTEN']})，"
        "GRAM-0016 不在其中。本脚本按『guides 键是否存在』规则判定，其 has_guide=有 / true；"
        "brief 该句是笔误，后续维护者切勿照它把正确的『有』改成『无』。",
        "【若日后要并入 QB 的注意点】两套题的 question ID 不重叠，可安全相加；但字段不同："
        "QB 用 primary_knowledge_id（另有 knowledge_ids / secondary_knowledge_ids / material_id），"
        "courseContent 用 knowledge_id。本表不采 QB，也不用 knowledge_ids / "
        "secondary_knowledge_ids 做多归属归集。",
        "【物理独立检测题未计入】js/core/learning_checks.js:129-130 显示 physics 的 pool 还 "
        "concat 了 PHYSICS_CHECKS.questions；本表题目数只按 js/data/physics.js 的 questions 字典，"
        "不含 js/data/physicsChecks.js 的独立检测题。本脚本未读取 physicsChecks.js，"
        "其题数与知识点覆盖『未验证』。",
        f"【精讲=结构存在，不等于内容验收；按科分源】『有没有精讲』只判 "
        f"teachingGuides.guides 键是否存在、两份 manifest 的 knowledge_ids 是否收录"
        f"（理科并集 {c['science_manifest_union_count']} 与理科 cards "
        f"{c['science_card_count']} 相等：{c['science_manifest_equals_cards']}）。"
        "英语 guides 键与理科 manifest 各自必须完全落在本科 cards 内、两组来源互不重叠，"
        "越界 / 交叉即报错，不再用『并集按科相交』静默翻转 has_guide。"
        "本脚本未读 js/data/scienceGuides.js（16MB 归档，运行时禁加载），也未读任何 "
        "js/data/science-modules/ 模块正文；guide 正文存在性、正确性、human_reviewed、"
        "图示渲染、独立审校均『未验证』。",
        f"【教材章节必须留空，不得推断】现行五科数据无教材章节字段，"
        f"docs/curriculum/development-checklist.json 的 target.textbooks='unresolved'。"
        f"docs/22 §A『课程按现行教材章节编排』是 P0 之后的计划，不能据此填列；"
        f"AGENTS.md §九禁止编造，故 {r['counts']['total']} 行该列一律空字符串。",
        "【英语模块中文名有两种来源且不一致】card.module 是 A–I 短码；本表在 meta.module_names "
        "取 js/data/course.js 的 modules[].nameCn（如 A='词汇'），而 "
        "tools/build_development_checklist.py:101 的硬编码映射给 A='独立词汇'。"
        "CSV / rows 的 module 列只写短码标识，中文名仅作 meta 附注，避免歧义。",
        "【前置与相关不要混淆】prerequisites 只取 card.prereq，不并入 related；"
        "每个 prereq 必须指向五科现存的知识点 ID（否则报错），实测当前无悬空引用。"
        "四科 lessons[].prerequisites 与 card.prereq 一致，但既有生成器 "
        "tools/build_development_checklist.py:112 用 lesson.question_ids+extension_ids 计题，"
        "与本表题目数口径不同，未照搬。",
        "【逐题完整性守卫】参与计数的每题必须有非空字符串 knowledge_id 且命中五科 card ID "
        "全集；缺字段 / 孤儿 ID 一律报错而非静默漏计（旧口径 if kid 会跳过）。"
        "实测当前五科 0 缺失、0 孤儿；GRAM-0016 允许 0 题（基线显式登记）。"
        "js/data/questionBank.js 为可选背景源，解析失败只降级背景数字、不中止整表；"
        "降级时所有 QB / 池数字写 null（未验证），中文文案不出现原始 Python None。",
        "【硬编码基线锚点，措辞收敛】EXPECTED_BASELINE 把本 ask 的 expectedCounts 与实读"
        "核对值写成硬断言常量，它是 --check 真正唯一的外部锚。independent_recompute 只是"
        "换一种提取策略（花括号配对）与独立计数循环，仍复用同一 json 库与 CORE_FILES / "
        "SCIENCE_SUBJECTS / SUBJECT_ORDER / PREREQ_SEP 等模块级常量，两路径在当前数据下同解"
        "不构成独立证据；只有「两路径一致 + 同时命中硬基线常量」才能抓解析逻辑写错 / "
        "漏一科 / guides 读错字段 / 源被改动，切勿把脚本自身 --check 说成独立验证。"
        "代价：源数据合法变更后必须递增 baseline_version、同步更新 EXPECTED_BASELINE 并复核，"
        "否则 --check 主动失败（fail-closed，刻意行为）；可用 --print-baseline 对照实算值、"
        "--self-test 验证 fail-closed 守卫，不放宽任何断言来变绿。",
        "【--check 缺产物即失败】默认 --check 要求两份产物存在且与重算字节一致；产物缺失报 "
        "CHECK=FAILED / 非零退出，避免在干净克隆 / CI 里根本没有总表却报核对成功。"
        "干净克隆里要验证『可重新生成』，用 --check --recompute-only（跳过成品核对，"
        "仍做全部重算断言）——那不是产物验收；生成产物请直接不带 --check 运行。",
        "【本表与既有台账、与 P0 边界】本表是独立新建的 P0 ④ 总表，不改动 "
        "docs/curriculum/development-checklist*.json 等历史台账（不复用、不写回、不覆盖、"
        "不追加）；台账的 paused_points 是外部学习暂停口径，与本表『无精讲』是 "
        "guides 键缺失口径，数值相同但语义不同。本表只对应 P0 第 ④ 项，不代做 "
        "② 导出学习记录备份 / ③ 用户授权后打 git tag，不声称 P0 整体已完成；"
        "tools/build_all.py 未登记本脚本，是否接入由后续决定。",
        "【汇报分级】脚本跑通 / --check 通过 ≠ 内容已核对 ≠ 真机验收 ≠ 已部署；"
        "本脚本不运行任何测试 / 构建 / 浏览器 / 真机验证，不调用 git，不写 js/data，"
        "不改 knowledge_id / 题目 ID / 题干 / 选项 / 题目顺序，不修改 docs/curriculum 下既有台账。",
    ]


def build_json_doc(r):
    # 顶层固定顺序：meta（含口径说明）/ caveats / rows
    return {
        'meta': build_meta(r),
        'caveats': build_caveats(r),
        'rows': r['rows'],
    }


def render_csv(r):
    buf = io.StringIO(newline='')
    writer = csv.writer(buf, lineterminator='\n', quoting=csv.QUOTE_MINIMAL)
    writer.writerow(COLUMNS)
    for row in r['rows']:
        writer.writerow([
            row['id'],
            row['title'],
            row['module'],
            row['prerequisites'],
            str(row['question_count']),
            '有' if row['has_guide'] else '无',
            row['textbook_chapter'],
        ])
    return buf.getvalue()


def render_json(r):
    return json.dumps(build_json_doc(r), ensure_ascii=False, indent=2) + '\n'


def _write_text(path, text):
    # 显式 encoding='utf-8'；newline='' 保证 LF 不被平台翻译成 CRLF
    with open(path, 'w', encoding='utf-8', newline='') as f:
        f.write(text)


# ---------------------------------------------------------------------------
# 断言 1：内部一致性（rows 与主重算结果互证）
# ---------------------------------------------------------------------------
def verify_recomputed(r):
    rows = r['rows']
    out_ids = [x['id'] for x in rows]

    require(len(rows) == sum(r['card_counts_by_subject'].values()), '总行数 != 各源知识点数之和')
    src_ids = set()
    for sid in SUBJECT_ORDER:
        src_ids |= r['source_ids_by_subject'][sid]
    require(set(out_ids) == src_ids, 'ID 集合与源不一致（有增 / 减 / 改名）')
    require(len(out_ids) == len(set(out_ids)), 'ID 重复')

    bad = [x['id'] for x in rows if x['textbook_chapter'] != '']
    require(not bad, 'textbook_chapter 非空：%s' % bad[:3])

    for x in rows:
        sid = r['id_to_subject'][x['id']]
        exp = x['id'] in r['guide_ids_by_subject'][sid]
        require(bool(x['has_guide']) == exp, 'has_guide 与精讲来源不一致：%s' % x['id'])
        exp = int(r['qcounts'].get(x['id'], 0))
        require(x['question_count'] == exp,
                'question_count 与题目来源重算不一致：%s %s != %s'
                % (x['id'], x['question_count'], exp))

    sorted_rows = sorted(
        rows, key=lambda x: (SUBJECT_INDEX[r['id_to_subject'][x['id']]], x['id']))
    require(rows == sorted_rows, '未按 (学科, id) 排序')

    for x in rows:
        c = r['card_by_id'][x['id']]
        require(x['title'] == c['nameCn'], 'title 与源不一致：%s' % x['id'])
        require(x['module'] == c['module'], 'module 与源不一致：%s' % x['id'])
        require(x['prerequisites'] == PREREQ_SEP.join(c.get('prereq', [])),
                'prerequisites 与源不一致：%s' % x['id'])

    wg = sum(1 for x in rows if x['has_guide'])
    require(r['counts']['with_guide'] == wg
            and r['counts']['without_guide'] == len(rows) - wg,
            '有 / 无精讲计数不一致')
    pc = collections.Counter(r['id_to_subject'][x['id']] for x in rows)
    for sid in SUBJECT_ORDER:
        require(pc[sid] == r['card_counts_by_subject'][sid], '%s 行数与源不一致' % sid)
    # 精讲来源按科分源后，越界已在 recompute 里 fail-closed；这里再核对覆盖完整性
    for sid in SUBJECT_ORDER:
        require(r['guide_ids_by_subject'][sid] <= r['source_ids_by_subject'][sid],
                '%s 精讲来源含越界 ID' % sid)


def full_verify(root):
    """生成与 --check 共用的全部重算 + 断言，返回 (r, expected_csv, expected_json)。"""
    r = recompute(root)
    verify_recomputed(r)
    ind = independent_recompute(root)
    verify_baseline(r, ind)
    return r, render_csv(r).encode('utf-8'), render_json(r).encode('utf-8')


# ---------------------------------------------------------------------------
# 两种运行模式
# ---------------------------------------------------------------------------
def do_build(root):
    r, expected_csv, expected_json = full_verify(root)  # 生成前先自检，避免写出坏表
    out_dir = root / 'docs/curriculum'
    out_dir.mkdir(parents=True, exist_ok=True)
    _write_text(root / CSV_PATH, expected_csv.decode('utf-8'))
    _write_text(root / JSON_PATH, expected_json.decode('utf-8'))
    c = r['counts']
    print('生成完成：docs/curriculum/knowledge-inventory.csv / knowledge-inventory.json'
          '（共 %d 行，有精讲 %d，无精讲 %d）'
          % (c['total'], c['with_guide'], c['without_guide']))
    return 0


def _print_stats(c):
    print('TOTAL=%d' % c['total'])
    print('ENGLISH=%d' % c['english'])
    print('MATH=%d' % c['math'])
    print('PHYSICS=%d' % c['physics'])
    print('CHEMISTRY=%d' % c['chemistry'])
    print('BIOLOGY=%d' % c['biology'])
    print('WITH_GUIDE=%d' % c['with_guide'])
    print('WITHOUT_GUIDE=%d' % c['without_guide'])


def do_check(root, recompute_only=False):
    r = None
    try:
        r, expected_csv, expected_json = full_verify(root)
        if not recompute_only:
            # 产物缺失即失败：干净克隆 / CI 里没有总表时不能报告核对成功
            missing = [rel.name for rel in (CSV_PATH, JSON_PATH)
                       if not (root / rel).exists()]
            require(not missing,
                    '产物缺失，--check 要求产物存在并与重算一致（先运行不带 --check 生成，'
                    '或用 --check --recompute-only 只验证可重新生成）：%s' % ', '.join(missing))
            for rel, expected in ((CSV_PATH, expected_csv), (JSON_PATH, expected_json)):
                with open(root / rel, 'rb') as f:
                    actual = f.read()
                require(actual == expected, '产物与重算不一致：%s' % rel.name)
            print('ARTIFACT=OK', file=sys.stderr)
        else:
            print('NOTE: --recompute-only 已跳过成品字节核对；这不是产物验收', file=sys.stderr)
    except Exception as e:  # noqa: BLE001 - 源异常也必须 CHECK=FAILED 而非 traceback
        print('ERROR: %s: %s' % (type(e).__name__, e), file=sys.stderr)
        print('CHECK=FAILED', file=sys.stderr)
        print('CHECK=FAILED')
        return 1

    # stdout 仅输出规定的机器可读行
    _print_stats(r['counts'])
    print('CHECK=OK')
    return 0


def do_print_baseline(root):
    """打印本次实算值与硬基线常量对照（辅助维护者更新 EXPECTED_BASELINE）。不写文件。"""
    r = recompute(root)
    ind = independent_recompute(root)
    c = r['context']
    b = EXPECTED_BASELINE
    actual = {
        'total_rows': r['counts']['total'],
        'per_subject': r['per_subject_rows'],
        'with_guide': r['counts']['with_guide'],
        'without_guide': r['counts']['without_guide'],
        'per_subject_with_guide': r['per_subject_with_guide'],
        'en_guide_count': len(r['en_guide_ids']),
        'sci_guide_union': len(r['sci_guide_ids']),
        'base_manifest_modules': c['manifest_counts']['scienceBaseModuleManifest']['modules'],
        'base_manifest_ids': c['manifest_counts']['scienceBaseModuleManifest']['ids'],
        'inc_manifest_modules': c['manifest_counts']['scienceModuleManifest']['modules'],
        'inc_manifest_ids': c['manifest_counts']['scienceModuleManifest']['ids'],
        'cc_questions': c['question_totals']['english'],
        'cc_kid_count': c['cc_kid_count'],
        'cc_with_material': c['cc_with_material'],
        'cc_no_material_kid_count': c['cc_no_material_kid_count'],
        'gram0016_cc_count': c['gram0016_cc_count'],
        'zero_question_cards': c['zero_question_cards'],
        'question_count_sum': {
            s: sum(x['question_count'] for x in r['rows']
                   if r['id_to_subject'][x['id']] == s) for s in SUBJECT_ORDER},
        'science_questions': {s: c['question_totals'][s] for s in SCIENCE_SUBJECTS},
        'english_script_total': c['english_script_total'],
    }
    if qb_numbers_available(c):
        actual.update({
            'english_runtime_pool_total': c['runtime_pool_total'],
            'english_runtime_diff_kids': c['english_runtime_diff_kids'],
            'english_runtime_gt_script_kids': c['english_runtime_gt_script_kids'],
            'english_script_gt_runtime_kids': c['english_script_gt_runtime_kids'],
            'qb_questions': c['qb_question_count'],
            'qb_kid_count': c['qb_kid_count'],
        })
    print('BASELINE_VERSION=%s' % BASELINE_VERSION)
    print('BASELINE_SHA256=%s' % baseline_sha256())
    print('QB_AVAILABLE=%s' % qb_numbers_available(c))
    print('INDEPENDENT_ID_COUNT=%d' % len(ind['by_id']))
    print('ACTUAL=' + json.dumps(actual, sort_keys=True, ensure_ascii=False))
    print('EXPECTED=' + json.dumps(b, sort_keys=True, ensure_ascii=False))
    print('MATCH=' + ('OK' if all(actual.get(k) == b.get(k) for k in actual) else 'DIFF'))
    return 0


def _self_test_case(name, mutate, expect_fail, root):
    """单个 fail-closed 场景：临时 monkeypatch load_js_data / 模块常量，跑一次 full_verify。
    不改任何磁盘文件；用 try/finally 恢复全局状态。"""
    g = globals()
    saved = {k: g[k] for k in ('load_js_data', 'CARD_FILE', 'SUBJECT_ORDER')}
    try:
        if mutate is not None:
            mutate(root)
        full_verify(root)
        failed = False
        detail = 'no-error'
    except Exception as e:  # noqa: BLE001
        failed = True
        detail = '%s: %s' % (type(e).__name__, e)
    finally:
        for k, v in saved.items():
            g[k] = v
    ok = (failed == expect_fail)
    return {'name': name, 'expect_fail': expect_fail, 'failed': failed,
            'detail': detail, 'ok': ok}


def do_self_test(root):
    """脚本内自包含的 fail-closed 自检（--self-test）。无外部测试文件、无第三方依赖、
    不写 js/data、不写产物、不注册任何项目级测试入口。覆盖第 1/2 轮评审指出的守卫。
    stdout 仅打印 SELFTEST 行；任一场景不符打印 SELFTEST=FAILED 并返回非零。"""
    orig_load, orig_cf, orig_order, orig_csv, orig_json = (
        load_js_data, CARD_FILE, SUBJECT_ORDER, CSV_PATH, JSON_PATH)

    def patched(fn):
        """返回一个包装：核心文件走原加载，可选 QB 可能被 fn 拦截。"""
        def wrap(r, name):
            d = orig_load(r, name)
            return fn(name, d)
        return wrap

    cases = []

    # S0 正常源：必须成功
    cases.append(_self_test_case('S0_normal_source', None, False, root))

    # S1 精讲交叉污染：把理科 ID 注入英语 guides -> recompute 必须报错
    def s1_mutate(r):
        def fn(name, d):
            if name == 'teachingGuides':
                d = json.loads(json.dumps(d, ensure_ascii=False))
                d['guides']['MATH-LOGIC-0001'] = {'hook': 'x'}
            return d
        globals()['load_js_data'] = patched(fn)
    cases.append(_self_test_case('S1_guide_cross_contamination', s1_mutate, True, root))

    # S2 card 缺 nameCn：_card_fields 必须显式报错（不是裸 KeyError traceback）
    def s2_mutate(r):
        def fn(name, d):
            if name == 'math':
                d = json.loads(json.dumps(d, ensure_ascii=False))
                del d['cards'][0]['nameCn']
            return d
        globals()['load_js_data'] = patched(fn)
    cases.append(_self_test_case('S2_missing_nameCn', s2_mutate, True, root))

    # S3 孤儿 knowledge_id：count_source 必须报错
    def s3_mutate(r):
        def fn(name, d):
            if name == 'physics':
                d = json.loads(json.dumps(d, ensure_ascii=False))
                next(iter(d['questions'].values()))['knowledge_id'] = 'PHYS-GHOST-9999'
            return d
        globals()['load_js_data'] = patched(fn)
    cases.append(_self_test_case('S3_orphan_knowledge_id', s3_mutate, True, root))

    # S4 题缺 knowledge_id：count_source 必须报错（旧 if kid 会静默漏计）
    def s4_mutate(r):
        def fn(name, d):
            if name == 'chemistry':
                d = json.loads(json.dumps(d, ensure_ascii=False))
                next(iter(d['questions'].values())).pop('knowledge_id', None)
            return d
        globals()['load_js_data'] = patched(fn)
    cases.append(_self_test_case('S4_missing_knowledge_id', s4_mutate, True, root))

    # S5 CARD_FILE 键写错：基线/独立路径必须报错
    def s5_mutate(r):
        globals()['CARD_FILE'] = dict(CARD_FILE)
        globals()['CARD_FILE']['physics'] = ('physics', 'wrong_key')
    cases.append(_self_test_case('S5_wrong_card_key', s5_mutate, True, root))

    # S6 漏一科：硬基线必须报错
    def s6_mutate(r):
        globals()['SUBJECT_ORDER'] = [s for s in SUBJECT_ORDER if s != 'biology']
    cases.append(_self_test_case('S6_missing_subject', s6_mutate, True, root))

    # S7 QB 可选源损坏：不得中止整表（题目数/精讲/行生成照常）
    def s7_mutate(r):
        def fn(name, d):
            return d
        def broken(r2, name):
            if name == 'questionBank':
                raise ValueError('simulated QB corruption')
            return orig_load(r2, name)
        globals()['load_js_data'] = broken
    cases.append(_self_test_case('S7_qb_optional_degrade', s7_mutate, False, root))

    # S8 缺产物：do_check 必须 CHECK=FAILED / 非零退出（用 temp dir 重定向）
    try:
        with tempfile.TemporaryDirectory() as td:
            globals()['CSV_PATH'] = Path(td) / 'no.csv'
            globals()['JSON_PATH'] = Path(td) / 'no.json'
            out, err = io.StringIO(), io.StringIO()
            with _redirect(out, err):
                rc = do_check(root, recompute_only=False)
            ok8 = (rc != 0 and 'CHECK=FAILED' in out.getvalue()
                   and '产物缺失' in err.getvalue())
    finally:
        globals()['CSV_PATH'], globals()['JSON_PATH'] = orig_csv, orig_json
    cases.append({'name': 'S8_missing_artifacts', 'expect_fail': True,
                  'failed': ok8, 'detail': 'do_check rc/CHECK=FAILED/产物缺失',
                  'ok': ok8})

    # S9 降级模式渲染：不得出现原始 None / 静态 QB 确定数字
    def s9_mutate(r):
        def broken(r2, name):
            if name == 'questionBank':
                raise ValueError('simulated QB corruption')
            return orig_load(r2, name)
        globals()['load_js_data'] = broken
    try:
        globals()['load_js_data'] = lambda r2, name: (
            (_ for _ in ()).throw(ValueError('simulated QB corruption'))
            if name == 'questionBank' else orig_load(r2, name))
        r9 = recompute(root)
        doc9 = build_json_doc(r9)
        text9 = json.dumps(doc9, ensure_ascii=False)
        bad = []
        # 检查是否有 Python None 作为 JSON 值泄漏（": None" / "[None" 之类），
        # 而不是把解释性中文文案里出现的 "Python None" 字样误判
        if re.search(r'[:\[,]\s*None\b', text9):
            bad.append('raw None value')
        if '303 题' in text9 or '303题' in text9 or '303 个知识点' in text9:
            bad.append('static 303')
        if '未验证 个' in text9 or '未验证 道' in text9 or '未验证 题' in text9:
            bad.append('未验证 as number')
        if not qb_numbers_available(r9['context']):
            e9 = doc9['meta']['english_question_bank_context']
            if e9['question_bank_questions'] is not None:
                bad.append('qb_questions not null')
            if e9['question_bank_available'] is not False:
                bad.append('qb_available not false')
        ok9 = not bad
        detail9 = 'clean' if ok9 else ','.join(bad)
    except Exception as e:  # noqa: BLE001
        ok9, detail9 = False, '%s: %s' % (type(e).__name__, e)
    finally:
        globals()['load_js_data'] = orig_load
    cases.append({'name': 'S9_degraded_render_no_none', 'expect_fail': False,
                  'failed': not ok9, 'detail': detail9, 'ok': ok9})

    # S10 QB 数值类型：正常模式必须为 int（不是字符串），无类型混用
    try:
        r10 = recompute(root)
        e10 = build_meta(r10)['english_question_bank_context']
        ok10 = isinstance(e10['question_bank_questions'], int) and \
               isinstance(e10['question_bank_kid_count'], int) and \
               isinstance(e10['course_content_questions'], int)
        detail10 = 'types=%s,%s' % (type(e10['question_bank_questions']).__name__,
                                    type(e10['course_content_questions']).__name__)
    except Exception as e:  # noqa: BLE001
        ok10, detail10 = False, '%s: %s' % (type(e).__name__, e)
    cases.append({'name': 'S10_qb_numbers_int_type', 'expect_fail': False,
                  'failed': not ok10, 'detail': detail10, 'ok': ok10})

    all_ok = all(x['ok'] for x in cases)
    for x in cases:
        print('SELFTEST_CASE=%s EXPECT_FAIL=%s FAILED=%s OK=%s DETAIL=%s'
              % (x['name'], x['expect_fail'], x['failed'], x['ok'], x['detail']))
    print('SELFTEST=%s' % ('OK' if all_ok else 'FAILED'))
    return 0 if all_ok else 1


class _redirect:
    """轻量 stdout/stderr 重定向上下文（仅 --self-test 内用，不引入第三方依赖）。"""
    def __init__(self, out, err):
        self.out, self.err = out, err
        self._o, self._e = None, None

    def __enter__(self):
        self._o, self._e = sys.stdout, sys.stderr
        sys.stdout, sys.stderr = self.out, self.err
        return self

    def __exit__(self, *a):
        sys.stdout, sys.stderr = self._o, self._e
        return False


def main():
    ap = argparse.ArgumentParser(
        description='P0 ④ 知识点总表生成器（只读 js/data，输出到 docs/curriculum/）')
    ap.add_argument('--check', action='store_true',
                    help='重新从源文件计算并断言 + 核对已有产物，不写任何文件；产物缺失即失败')
    ap.add_argument('--recompute-only', action='store_true',
                    help='仅与 --check 合用：干净克隆里只验证可重新生成，跳过产物存在/字节核对')
    ap.add_argument('--self-test', action='store_true',
                    help='脚本内自包含的 fail-closed 守卫自检，不写任何文件、不依赖外部测试脚本')
    ap.add_argument('--print-baseline', action='store_true',
                    help='打印当前实算值与 EXPECTED_BASELINE 对照，辅助更新基线，不写任何文件')
    args = ap.parse_args()
    root = Path(__file__).resolve().parent.parent
    modes = sum(bool(x) for x in (args.check, args.self_test, args.print_baseline))
    if modes > 1:
        ap.error('--check / --self-test / --print-baseline 只能选其一')
    if args.recompute_only and not args.check:
        ap.error('--recompute-only 只能与 --check 合用')
    if args.self_test:
        return do_self_test(root)
    if args.print_baseline:
        return do_print_baseline(root)
    return do_check(root, args.recompute_only) if args.check else do_build(root)


if __name__ == '__main__':
    sys.exit(main())
