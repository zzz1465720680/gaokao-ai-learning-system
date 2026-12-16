#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_unified_lessons.py — P2 模块 1：编译统一课程数据层 js/data/unifiedLessons.js。

依据：
  - docs/25-P2新系统骨架实施计划.md 模块 1（1.1 输入与校验 / 1.2 零跳变专题顺序 /
    1.3 输出格式）
  - docs/23-课程语言与推导规范手册.md（v3.1 课程结构）
  - AGENTS.md 第一、二、三、十三节（Windows 编码、生成物纪律、P2 边界）

职责：
  1. 调用 tools/check_lessons.py 的 load_authority_sources / discover_lesson_files /
     check_lesson_dict / verify_katex_spans，对 content/lessons/ 下全部 v3.1 课程
     做完整校验，任一不通过立即中止并返回非零退出码。
  2. 为五科生成「高考一轮复习专题」零跳变课程顺序：先按 docs/25 1.2 给出的
     模块顺序与子专题顺序排种子，再执行保持专题连续性的稳定拓扑排序
     （Kahn / 优先队列，优先同模块同专题就近出队）。逐学科断言集合与长度不变，
     且每节课所有 prereq 在新 order 中位置更靠前。
  3. 输出 window.UNIFIED_LESSONS（剥离 meta 内部审校字段），curriculum 五科各有
     order 与 chapters 树。

只写 js/data/unifiedLessons.js 这一个生成物；不改动任何基线数据或学习状态。

用法（仓库根目录，Windows 一律加 -X utf8）：
  python -X utf8 tools/build_unified_lessons.py
"""

import heapq
import json
import sys
from collections import defaultdict
from pathlib import Path

# 复用权威检查模块的四个函数（不复制其校验逻辑）。
import check_lessons

ROOT = check_lessons.ROOT
OUTPUT_PATH = ROOT / 'js' / 'data' / 'unifiedLessons.js'
PLAN_PATH = ROOT / 'content' / 'curriculum_plan.json'
VERSION = 'v3.1-20261125'
SUBJECT_ORDER = check_lessons.SUBJECT_ORDER  # english / math / physics / chemistry / biology / chinese


def _load_curriculum_plan():
    if not PLAN_PATH.is_file():
        return {}
    return json.loads(PLAN_PATH.read_text(encoding='utf-8'))

# ---------------------------------------------------------------------------
# docs/25 1.2：五科「高考一轮复习专题」模块顺序（权威种子）
# ---------------------------------------------------------------------------
# 说明：文档中的个别模块名与实际数据集的 module id 不完全一致（物理 AC / SYN，
# 生物 EVOL / REG / BIOTECH 对应数据中的 HOME / ECO / TECH / EXPT）。脚本按
# 1.2 给出的顺序做种子，并把数据集中出现但文档未列出的模块按数据集原有次序
# 追加，保证断言 set(new_order)==set(old_order) 成立（963 课一个不少）。
MODULE_SEED = {
    'english': ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'],
    'math': ['LOGIC', 'ALG', 'FUNC', 'TRIG', 'VEC', 'CPLX', 'SEQ',
             'GEO', 'AG', 'DER', 'COUNT', 'PROB', 'STAT', 'MODEL'],
    'physics': ['BASE', 'MECH', 'EM', 'AC', 'THERM', 'WAVE', 'OPT', 'MOD', 'EXP'],
    'chemistry': ['BASE', 'ELEM', 'STRC', 'PRIN', 'ORGC', 'EXPT', 'FLOW'],
    'biology': ['CELL', 'GENE', 'EVOL', 'REG', 'ECO', 'BIOTECH'],
    'chinese': ['LOGIC', 'READ', 'LANG', 'ANCIENT', 'POETRY', 'WRITE'],
}

# docs/25 1.2 用的是概念模块名，个别与实际数据集的 module id 不同名，做等价映射：
#   生物 EVOL（进化）已并入数据中的 GENE「遗传与进化」，无独立 id，跳过；
#         REG（调节）对应 HOME「稳态与调节」；BIOTECH 对应 TECH「生物技术与工程」；
#         EXPT「实验与探究」文档未单列，按数据集原有次序追加在末尾。
#   物理 AC「交变电流」是 EM 下的子专题、非模块，跳过；SYN「综合建模」文档
#        未单列，按数据集原有次序追加在末尾。
MODULE_ALIAS = {
    'biology': {'REG': 'HOME', 'BIOTECH': 'TECH'},
}

# docs/25 1.2：部分模块内部的子专题（topic）顺序。
SECTION_SEED = {
    'physics': {
        'MECH': ['运动学', '相互作用', '牛顿运动定律', '功与能', '曲线运动',
                 '抛体运动', '圆周运动', '万有引力与航天', '动量', '碰撞与反冲'],
    },
    'biology': {
        'CELL': ['生命层次与细胞类型', '细胞的化学组成', '细胞结构与协作',
                 '酶与能量耦联', '物质跨膜运输', '细胞呼吸',
                 '光合作用与代谢分析', '细胞增殖与生命历程'],
    },
    'chinese': {
        'LOGIC': ['概念与前提', '因果与论证', '思辨破局'],
        'READ': ['信息类阅读方法', '文学类阅读方法'],
        'LANG': ['语用精度', '成语与病句', '衔接、标点与表达效果', '篇章架构'],
        'ANCIENT': ['实词与活用', '虚词与句式', '虚词与断句', '常识与综合翻译'],
        'POETRY': ['古代诗歌鉴赏', '情境默写攻坚'],
        'WRITE': ['审题立意与素材升格'],
    },
}

# docs/25 1.2：模块内显式前置调整（a 必须排在 b 之前）。
#  数学 AG：0015 排在 0013 之前（0013 依赖 0015）
#  化学 BASE：0012 排在 0011 之前（0011 依赖 0012）
FORCE_BEFORE = {
    'math': [('MATH-AG-0015', 'MATH-AG-0013')],
    'chemistry': [('CHEM-BASE-0012', 'CHEM-BASE-0011')],
}

# 显式后置定位特例：(node, anchor) 将 node 在种子序列中紧接排在 anchor 之后。
#  - 生物：BIO-EXPT-0001（显微镜成像、倍率与视野换算）仅依赖 BIO-CELL-0002，
#    属必修一第 1 章前置实验基础，从 EXPT 末尾前移至 BIO-CELL-0002 后（第 3 课）。
#  - 化学：CHEM-BASE-0004（化合价与氧化还原本质）仅依赖 CHEM-BASE-0001，前移至
#    CHEM-BASE-0003 后（第 4 课），恢复必修一「分类→胶体→电解质→氧化还原→物质的量」顺序；
#    CHEM-ORGC-0033（核酸的化学结构）依赖氢键 CHEM-STRC-0015，紧接其后出现（docs/25 1.2）。
#  - 物理：PHY-EXP-0001（测量误差、有效数字与不确定度意识）仅依赖 PHY-BASE-0003/0004，
#    从 EXP 末尾前移至 PHY-BASE-0005 后（第 6 课），作为力学与实验数据前置基础。
FORCE_AFTER = {
    'biology': [('BIO-EXPT-0001', 'BIO-CELL-0002')],
    'chemistry': [
        ('CHEM-BASE-0004', 'CHEM-BASE-0003'),
        ('CHEM-ORGC-0033', 'CHEM-STRC-0015'),
    ],
    'physics': [('PHY-EXP-0001', 'PHY-BASE-0005')],
}

ROUTED_DIR = ROOT / 'content' / 'lessons' / 'routed'
FALLBACK_TOPIC = '综合应用'


def compute_question_unlock(tested_kids, pos_map, fallback_kid=None):
    """基于课表位置表 pos_map，计算一道题的全部考察知识点与最晚解锁位置。"""
    seen = set()
    norm = []
    for k in (tested_kids or []):
        if isinstance(k, str) and k.strip() and k not in seen:
            seen.add(k)
            norm.append(k)
    if not norm and isinstance(fallback_kid, str) and fallback_kid.strip():
        norm = [fallback_kid.strip()]
    best_kid = fallback_kid or (norm[0] if norm else '')
    best_order = pos_map.get(best_kid, -1) if pos_map else -1
    if pos_map:
        for k in norm:
            if k in pos_map and pos_map[k] >= best_order:
                best_order = pos_map[k]
                best_kid = k
    return norm, best_kid, best_order


# ---------------------------------------------------------------------------
# 1.1 输入与校验
# ---------------------------------------------------------------------------
def validate_lessons(sources, curriculum=None):
    """对 content/lessons 下全部课程与静态编排综合池做完整校验，返回 (files, data_by_id, routed_items)。"""
    files = check_lessons.discover_lesson_files()
    if not files:
        print('[失败] 未找到任何 v3.1 课程文件（content/lessons/<学科>/<id>.json）')
        sys.exit(1)

    curriculum_orders = {
        sid: cur['order'] for sid, cur in (curriculum or {}).items()
    } if curriculum else None

    errors = []
    all_spans = []
    data_by_id = {}
    active_qids = set()
    for fpath in files:
        try:
            data = json.loads(fpath.read_text(encoding='utf-8'))
        except Exception as exc:
            errors.append('[%s] JSON 解析失败: %s' % (fpath.name, exc))
            continue
        errs, spans = check_lessons.check_lesson_dict(
            data, path_hint=fpath, sources=sources,
            curriculum_orders=curriculum_orders,
        )
        for e in errs:
            errors.append('[%s] %s' % (fpath.name, e))
        for expr, is_disp, flabel in spans:
            all_spans.append((expr, is_disp, '%s:%s' % (fpath.name, flabel)))
        kid = data.get('id')
        if isinstance(kid, str):
            if kid in data_by_id:
                errors.append('重复的课程 id: %s' % kid)
            data_by_id[kid] = data
        for fn in ('questions', 'retest'):
            for q in (data.get(fn) or []):
                if isinstance(q, dict) and isinstance(q.get('id'), str):
                    active_qids.add(q['id'])

    routed_items, routed_errs, routed_spans = check_lessons.check_routed_files(
        sources=sources,
        curriculum_orders=curriculum_orders,
        active_qids=active_qids,
    )
    errors.extend(routed_errs)
    all_spans.extend(routed_spans)

    katex_errs = check_lessons.verify_katex_spans(all_spans)
    errors.extend(katex_errs)

    if errors:
        print('[失败] v3.1 课程校验未通过，共 %d 处问题；构建已中止，不写产物：'
              % len(errors))
        for idx, err in enumerate(errors, start=1):
            print('  %d. %s' % (idx, err))
        sys.exit(1)

    print('[校验通过] %d 节 v3.1 课程 / %d 道编排综合题 / %d 处 KaTeX 公式全部通过检查'
          % (len(files), len(routed_items), len(all_spans)))
    return files, data_by_id, routed_items


# ---------------------------------------------------------------------------
# 数据读取：理科四科用 data.order，英语用 KNOWLEDGE_BASE.entries / COURSE_CONTENT.lessons
# ---------------------------------------------------------------------------
def _english_source(sources):
    """英语没有 data.order；用 KNOWLEDGE_BASE.entries 的顺序作为旧 order。

    entries 与 COURSE_CONTENT.lessons 顺序一致（已在开发环境核对），模块 A..I
    来自 course.js 的 modules（由 load_authority_sources 载入 sources['english']
    ['modules']）。不凭空造不存在的 order 字段。
    """
    eng = sources['english']
    cards = eng['cards']  # {id: card}
    # courses.js 的 modules 提供 A..I 模块标题；entries 顺序即旧课程顺序。
    kb = check_lessons._load_js_object(ROOT / 'js' / 'data' / 'knowledgeBase.js')
    old_order = [e['id'] for e in kb['entries']]
    return cards, old_order


def _science_source(sid, sources):
    src = sources[sid]
    cards = src['cards']
    d = check_lessons._load_js_object(ROOT / 'js' / 'data' / ('%s.js' % sid))
    old_order = list(d['order'])
    return cards, old_order


def _subject_source(sid, sources):
    if sid == 'english':
        return _english_source(sources)
    return _science_source(sid, sources)


# ---------------------------------------------------------------------------
# 1.2 零跳变专题顺序：种子 + 保持专题连续性的稳定拓扑排序
# ---------------------------------------------------------------------------
def _topic(card):
    return card.get('topic') or FALLBACK_TOPIC


def _module_order(sid, cards, old_order):
    """解析 docs/25 1.2 模块种子为实际数据集 module id 的有序列表。"""
    data_modules = list(dict.fromkeys(cards[k]['module'] for k in old_order))
    alias = MODULE_ALIAS.get(sid, {})
    resolved = []
    for m in MODULE_SEED[sid]:
        actual = alias.get(m, m)
        # 概念名（无对应数据 id，如 EVOL/AC）跳过；同一 id 只保留一次。
        if actual in data_modules and actual not in resolved:
            resolved.append(actual)
    for m in data_modules:
        if m not in resolved:
            resolved.append(m)
    return resolved


def _topic_order(sid, module, cards, old_order):
    """单个模块内的子专题顺序：docs 显式种子 + 子专题级依赖拓扑。"""
    topics = []
    for k in old_order:
        t = _topic(cards[k])
        if cards[k]['module'] == module and t not in topics:
            topics.append(t)
    doc_section = SECTION_SEED.get(sid, {}).get(module)
    if doc_section:
        topics = [t for t in doc_section if t in topics] + \
                 [t for t in topics if t not in doc_section]

    # 子专题级依赖：t2 的某课依赖 t1 的某课 => t1 必须排在 t2 之前。
    # 化学 STRC 依赖 ORGC 等跨模块的情形不在此处处理（交给全局 Kahn）。
    succ = defaultdict(set)
    indeg = {t: 0 for t in topics}
    members = defaultdict(list)
    for k in old_order:
        if cards[k]['module'] == module:
            members[_topic(cards[k])].append(k)
    for t, ks in members.items():
        for k in ks:
            for p in cards[k].get('prereq') or []:
                if p in cards and cards[p]['module'] == module:
                    pt = _topic(cards[p])
                    if pt != t and pt in indeg and t not in succ[pt]:
                        succ[pt].add(t)
                        indeg[t] += 1

    seed_rank = {t: i for i, t in enumerate(topics)}
    heap = [(seed_rank[t], t) for t in topics if indeg[t] == 0]
    heapq.heapify(heap)
    ordered = []
    while heap:
        _, t = heapq.heappop(heap)
        ordered.append(t)
        for nxt in sorted(succ[t], key=lambda x: seed_rank[x]):
            indeg[nxt] -= 1
            if indeg[nxt] == 0:
                heapq.heappush(heap, (seed_rank[nxt], nxt))
    # 若子专题依赖图有环（数据事实），退化为保留种子顺序，全局 Kahn 仍保证
    # 逐课 prereq 成立。
    for t in topics:
        if t not in ordered:
            ordered.append(t)
    return ordered


def _seed_order(sid, cards, old_order, module_order):
    """按「模块顺序 → 子专题顺序 → 旧 order 位置」排种子（稳定保序）。"""
    topic_ranks = {}
    for module in module_order:
        topic_ranks[module] = {
            t: i for i, t in enumerate(_topic_order(sid, module, cards, old_order))
        }
    module_rank = {m: i for i, m in enumerate(module_order)}
    old_pos = {k: i for i, k in enumerate(old_order)}

    def key(k):
        c = cards[k]
        m = c['module']
        t_rank = topic_ranks.get(m, {}).get(_topic(c), 999)
        return (module_rank.get(m, 999), t_rank, old_pos[k])

    seed = sorted(old_order, key=key)

    # 模块内显式前置 / 后置调整（仅重排种子，不改变数量）
    for before, after in FORCE_BEFORE.get(sid, []):
        if before in seed and after in seed:
            seed.remove(before)
            seed.insert(seed.index(after), before)
    for node, anchor in FORCE_AFTER.get(sid, []):
        if node in seed and anchor in seed:
            seed.remove(node)
            seed.insert(seed.index(anchor) + 1, node)
    return seed


def _stable_topological_order(cards, old_order, seed, soft_edges=None):
    """保持专题连续性的稳定拓扑排序（Kahn + 优先队列）。

    用 heapq 实现优先队列：每节课 indeg 归零时推入「全局就绪队列」与「所属专题
    就绪队列」各一次（种子顺序为优先级）。每轮优先从「当前专题（模块 + 子专题）
    队列」就近出队，队列取空后回退到全局队列。两个队列里的条目用 taken 集合做
    惰性失效：已出队或 indeg 未归零的条目直接跳过。这样在不违反任何硬 prereq 的
    前提下尽量保持专题连续，且是严格的 Kahn 拓扑排序。
    """
    soft = soft_edges or set()
    rank = {k: i for i, k in enumerate(seed)}
    dependents = defaultdict(list)
    indeg = {}
    for k in old_order:
        prereqs = set(
            p for p in (cards[k].get('prereq') or [])
            if p in rank and (k, p) not in soft
        )
        indeg[k] = len(prereqs)
        for p in prereqs:
            dependents[p].append(k)

    def group_of(k):
        return (cards[k]['module'], _topic(cards[k]))

    global_heap = []            # 全局就绪队列 (rank, id)
    group_heaps = defaultdict(list)  # 每个专题的就绪队列 (rank, id)
    taken = set()
    current_group = None
    result = []

    def push_ready(k):
        heapq.heappush(global_heap, (rank[k], k))
        heapq.heappush(group_heaps[group_of(k)], (rank[k], k))

    for k in old_order:
        if indeg[k] == 0:
            push_ready(k)

    def pop_valid(heap):
        """从优先队列弹出一个仍有效的就绪节点；惰性丢弃失效条目。"""
        while heap:
            _, k = heapq.heappop(heap)
            if k not in taken and indeg[k] == 0:
                return k
        return None

    while True:
        pick = None
        # 1) 优先同模块同子专题就近出队
        if current_group is not None:
            pick = pop_valid(group_heaps[current_group])
        # 2) 当前专题队列取空则回退到全局队列
        if pick is None:
            pick = pop_valid(global_heap)
        if pick is None:
            break
        taken.add(pick)
        result.append(pick)
        current_group = group_of(pick)
        for nxt in dependents[pick]:
            indeg[nxt] -= 1
            if indeg[nxt] == 0:
                push_ready(nxt)

    assert len(result) == len(old_order), \
        '拓扑排序未完成（存在先修环）：出队 %d / 共 %d 课' % (
            len(result), len(old_order))
    return result


def build_curriculum(sources, quiet=False):
    """构建各科 curriculum（order + chapters + 一轮精简与占位编排），并做逐学科硬性断言。"""
    plan = _load_curriculum_plan()
    custom_orders = plan.get('custom_orders') or {}
    soft_prereqs_cfg = plan.get('soft_cross_module_prereqs') or {}
    skipped_cfg = plan.get('skipped_lessons') or {}
    planned_cfg = plan.get('planned_lessons') or []
    essential_en_vocab = list(plan.get('essential_english_vocab') or [])

    curriculum = {}
    total = 0
    for sid in SUBJECT_ORDER:
        if sid not in sources:
            if sid == 'chinese' and (ROOT / 'js' / 'data' / 'chinese.js').is_file():
                d = check_lessons._load_js_object(ROOT / 'js' / 'data' / 'chinese.js')
                qs = d['questions']
                ls = d['lessons']
                sources = dict(sources)
                sources['chinese'] = {
                    'cards': {c['id']: c for c in d['cards']},
                    'questions': qs if isinstance(qs, dict) else {q['id']: q for q in qs},
                    'lessons': {x.get('id') or x.get('knowledge_id'): x for x in ls}
                    if isinstance(ls, list) else ls,
                    'modules': {m['id']: m.get('name', '') for m in d['modules']},
                }
            else:
                continue
        cards, old_order = _subject_source(sid, sources)

        # 前置条件：旧 order 本身必须是 cards 的一个排列，且所有 prereq 都在集合内。
        if len(old_order) != len(set(old_order)):
            print('[失败] %s 旧 order 存在重复 id' % sid)
            sys.exit(1)
        if set(old_order) != set(cards.keys()):
            print('[失败] %s 旧 order 与 cards 的 id 集合不一致' % sid)
            sys.exit(1)
        for k, c in cards.items():
            for p in c.get('prereq') or []:
                if p not in cards:
                    print('[失败] %s 课程 %s 的 prereq %s 不在学科课程集合内'
                          % (sid, k, p))
                    sys.exit(1)

        soft_pairs = {
            (pair[0], pair[1])
            for pair in (soft_prereqs_cfg.get(sid) or [])
            if isinstance(pair, (list, tuple)) and len(pair) == 2
        }
        module_order = _module_order(sid, cards, old_order)
        custom_list = custom_orders.get(sid)
        if isinstance(custom_list, list) and set(custom_list) == set(old_order) and len(custom_list) == len(old_order):
            new_order = list(custom_list)
        else:
            seed = _seed_order(sid, cards, old_order, module_order)
            new_order = _stable_topological_order(cards, old_order, seed, soft_edges=soft_pairs)

        # --- 硬性断言 1：集合与长度不变 ---
        assert set(new_order) == set(old_order), \
            '%s: new_order 与 old_order 的 id 集合不一致' % sid
        assert len(new_order) == len(old_order), \
            '%s: new_order 长度 %d != old_order 长度 %d' % (
                sid, len(new_order), len(old_order))
        # --- 硬性断言 2：每节课所有生效硬 prereq 位置更靠前 ---
        pos = {k: i for i, k in enumerate(new_order)}
        for k in new_order:
            for p in cards[k].get('prereq') or []:
                if (k, p) in soft_pairs:
                    continue
                assert pos[p] < pos[k], \
                    '%s: %s 的先修 %s 未排在前面（%d >= %d）' % (
                        sid, k, p, pos[p], pos[k])

        subj_skipped_raw = skipped_cfg.get(sid) or {}
        subj_skipped = {}
        merged_into = defaultdict(list)
        for skid, sinfo in subj_skipped_raw.items():
            if skid not in pos or not isinstance(sinfo, dict):
                continue
            host = sinfo.get('into') or ''
            assert host in pos and host not in subj_skipped_raw, \
                '%s: 归并课 %s 的宿主 %s 无效或自身也被跳过' % (sid, skid, host)
            scard = cards.get(skid) or {}
            stitle = scard.get('nameCn') or scard.get('title') or skid
            entry = {
                'into': host,
                'reason': sinfo.get('reason') or '',
                'preserved_points': sinfo.get('preserved_points') or '',
            }
            subj_skipped[skid] = entry
            merged_into[host].append({
                'id': skid,
                'title': stitle,
                'reason': entry['reason'],
                'preserved_points': entry['preserved_points'],
            })

        subj_planned = [
            dict(pl) for pl in planned_cfg
            if isinstance(pl, dict) and pl.get('subject') == sid and pl.get('insert_after') in pos
        ]
        subj_planned.sort(key=lambda pl: pos[pl['insert_after']])

        soft_map = defaultdict(list)
        for k_from, p_to in sorted(soft_pairs):
            soft_map[k_from].append(p_to)

        chapters = _build_chapters(sid, cards, new_order, module_order, planned_list=subj_planned)
        cur_entry = {
            'order': new_order,
            'chapters': chapters,
            'skipped': subj_skipped,
            'merged_into': dict(merged_into),
            'planned': subj_planned,
        }
        if soft_map:
            cur_entry['soft_prereqs'] = dict(soft_map)
        if sid == 'english' and essential_en_vocab:
            cur_entry['essential_vocab'] = essential_en_vocab
        curriculum[sid] = cur_entry
        total += len(new_order)
        if not quiet:
            print('[顺序] %-9s %3d 课（精简归并 %2d 课，新考点占位 %2d 课）/ %d 专题 / %d 节子专题，'
                  '拓扑断言全部通过' % (
                      sid, len(new_order), len(subj_skipped), len(subj_planned),
                      len(chapters),
                      sum(len(ch['sections']) for ch in chapters)))
    if not quiet:
        print('[顺序] %d 科合计 %d 课，set/len 与逐课 prereq 断言全部通过' % (len(curriculum), total))
    return curriculum


def compute_curriculum_orders(sources=None):
    """静默计算各科统一课表拓扑序 {sid: [kid, ...]}，供校验器与题库构建器复用单一事实源。"""
    if sources is None:
        sources = check_lessons.load_authority_sources(ROOT)
    cur = build_curriculum(sources, quiet=True)
    return {sid: info['order'] for sid, info in cur.items()}


def _build_chapters(sid, cards, order, module_order, planned_list=None):
    """按模块顺序与子专题顺序生成干净的 chapters 树：专题（章） → 子专题（节） → 课。

    每个模块（module）合并为唯一的一章，章内每个子专题（topic）合并为一节，
    节内课程按拓扑排序后的 order 先后顺序排列，避免跨模块先修边把同一专题拆成多个同名碎片章。
    新教材/新高考占位课按 insert_after 挂载于对应节的 planned 数组中，保持 lessonIds 基线集合不变。
    """
    if sid == 'english':
        course = check_lessons._load_js_object(ROOT / 'js' / 'data' / 'course.js')
        module_titles = {m['id']: m.get('nameCn', m['id']) for m in course['modules']}
    else:
        d = check_lessons._load_js_object(ROOT / 'js' / 'data' / ('%s.js' % sid))
        module_titles = {m['id']: m.get('name', m['id']) for m in d['modules']}

    planned_by_anchor = defaultdict(list)
    for pl in (planned_list or []):
        if isinstance(pl, dict) and pl.get('insert_after'):
            planned_by_anchor[pl['insert_after']].append(pl)

    chapters = []
    for module in module_order:
        mod_lessons = [k for k in order if cards[k]['module'] == module]
        if not mod_lessons:
            continue
        sections_map = {}
        sections = []
        for k in mod_lessons:
            t = _topic(cards[k])
            if t not in sections_map:
                sec_obj = {'title': t, 'lessonIds': []}
                sections_map[t] = sec_obj
                sections.append(sec_obj)
            sections_map[t]['lessonIds'].append(k)
            if k in planned_by_anchor:
                sections_map[t].setdefault('planned', []).extend(planned_by_anchor[k])
        chapters.append({
            'id': module,
            'title': module_titles.get(module, module),
            'sections': sections,
        })
    return chapters


# ---------------------------------------------------------------------------
# 1.3 输出与占位题自动合成（不污染 content/lessons/*.json 源文件）
# ---------------------------------------------------------------------------
def _make_placeholder_question(kid, title, subject, seq, role, label_num):
    """生成一道【待替换占位题】标准单选题（MCQ），含 4 选项（无 A. 前缀）、分步解析。"""
    qid = '%s-P%02d' % (kid, seq)
    role_label = ('必做练习占位题 %d' % label_num) if role == 'required' else ('隔天重测占位题 %d' % label_num)
    return {
        'id': qid,
        'knowledge_id': kid,
        'subject': subject,
        'role': role,
        'placeholder': True,
        'stem': '【待替换占位题 · %s】围绕「%s」（%s）的核心概念与适用条件，下列关于基本判据与推导步骤的表述最准确的一项是？' % (role_label, title, kid),
        'options': [
            '先核对本课核心规律的适用条件，再按标准步骤逐步推导并检验结论（待替换正确项）',
            '跳过适用条件直接套用公式结论（待替换干扰项 1）',
            '混淆研究对象或关键限制条件（待替换干扰项 2）',
            '仅凭直觉猜测而未核对题干条件（待替换干扰项 3）',
        ],
        'answer': 'A',
        'analysis': [
            '第一步：审读题干与「%s」的适用条件，确认研究对象与限制范围。' % title,
            '第二步：对照本课核心推导步骤排除常见易错干扰项，选出 A（正式题目补充后将自动替换本占位题）。',
        ],
        'origin': 'original',
        'source': '占位题（待替换）',
    }


def _next_placeholder_seq(existing_ids, kid):
    prefix = kid + '-P'
    max_seq = 0
    for qid in existing_ids:
        if isinstance(qid, str) and qid.startswith(prefix):
            tail = qid[len(prefix):]
            if tail.isdigit():
                max_seq = max(max_seq, int(tail))
    return max_seq + 1


def _clean_v4_question_fields(out):
    """规范化并透传 v4 可选题目字段（hints / zh_instruction / zh_chunks），向后兼容。"""
    if 'hints' in out:
        raw_hints = out.get('hints')
        if isinstance(raw_hints, list):
            cleaned_hints = [h.strip() for h in raw_hints if isinstance(h, str) and h.strip()]
            if cleaned_hints:
                out['hints'] = cleaned_hints
            else:
                out.pop('hints', None)
        else:
            out.pop('hints', None)
    if 'zh_instruction' in out:
        zhi = out.get('zh_instruction')
        if isinstance(zhi, str) and zhi.strip():
            out['zh_instruction'] = zhi.strip()
        else:
            out.pop('zh_instruction', None)
    if 'zh_chunks' in out:
        raw_chunks = out.get('zh_chunks')
        if isinstance(raw_chunks, list):
            cleaned_chunks = []
            for ch in raw_chunks:
                if (
                    isinstance(ch, dict)
                    and isinstance(ch.get('en'), str) and ch['en'].strip()
                    and isinstance(ch.get('zh'), str) and ch['zh'].strip()
                ):
                    cleaned_chunks.append({'en': ch['en'].strip(), 'zh': ch['zh'].strip()})
            if cleaned_chunks:
                out['zh_chunks'] = cleaned_chunks
            else:
                out.pop('zh_chunks', None)
        else:
            out.pop('zh_chunks', None)
    if 'retire_retry_to' in out:
        rrt = out.get('retire_retry_to')
        if isinstance(rrt, str) and rrt.strip():
            out['retire_retry_to'] = rrt.strip()
        else:
            out.pop('retire_retry_to', None)
    if 'tier' in out:
        tv = str(out.get('tier') or '').strip().lower()
        if tv in ('core', 'extension'):
            out['tier'] = tv
        else:
            out.pop('tier', None)
    if 'difficulty' in out:
        dv = str(out.get('difficulty') or '').strip().lower()
        if dv in ('easy', 'medium', 'hard'):
            out['difficulty'] = dv
        else:
            out.pop('difficulty', None)
    return out


def enrich_lesson_with_placeholders(data):
    """返回完整 v3.1 / v4 课程对象的浅拷贝（剥离 meta），透传 practice_version/covers_sections 并按需补占位题。"""
    out = {k: v for k, v in data.items() if k != 'meta'}
    if isinstance(out.get('examples'), list):
        norm_examples = []
        for ex in out['examples']:
            if not isinstance(ex, dict):
                continue
            ex_copy = dict(ex)
            if 'covers_sections' in ex_copy:
                cs = ex_copy.get('covers_sections')
                if isinstance(cs, list):
                    norm_cs = [int(x) for x in cs if isinstance(x, int) and not isinstance(x, bool)]
                    if norm_cs:
                        ex_copy['covers_sections'] = norm_cs
                    else:
                        ex_copy.pop('covers_sections', None)
                else:
                    ex_copy.pop('covers_sections', None)
            norm_examples.append(ex_copy)
        out['examples'] = norm_examples
    kid = out.get('id') or ''
    title = out.get('title') or kid
    subject = out.get('subject') or ''
    practice = out.get('practice') if isinstance(out.get('practice'), list) else []

    raw_questions = out.get('questions')
    has_formal_questions = isinstance(raw_questions, list) and len(raw_questions) > 0
    questions = [dict(q) for q in raw_questions if isinstance(q, dict)] if has_formal_questions else []

    raw_retest = out.get('retest')
    retest = [dict(q) for q in raw_retest if isinstance(q, dict)] if isinstance(raw_retest, list) else []

    existing_ids = set(practice)
    for q in questions:
        if isinstance(q.get('id'), str):
            existing_ids.add(q['id'])
    for q in retest:
        if isinstance(q.get('id'), str):
            existing_ids.add(q['id'])

    seq = _next_placeholder_seq(existing_ids, kid)

    # 当尚未提供正式 questions[] 且原题 practice 少于 4 道时，自动补齐必做占位题至 4 道
    if not has_formal_questions and len(practice) + len(questions) < 4:
        needed_req = 4 - (len(practice) + len(questions))
        for i in range(needed_req):
            pq = _make_placeholder_question(kid, title, subject, seq, 'required', i + 1)
            seq += 1
            questions.append(pq)

    # 当尚未提供正式 retest[] 或不足 2 道时，自动补齐重测占位题至至少 2 道
    if len(retest) < 2:
        needed_ret = 2 - len(retest)
        for i in range(needed_ret):
            pq = _make_placeholder_question(kid, title, subject, seq, 'retest', len(retest) + 1)
            seq += 1
            retest.append(pq)

    out['questions'] = questions
    out['retest'] = retest
    return out


def strip_meta(data):
    """返回完整 v3.1 课程对象的浅拷贝，剥离 meta 并补齐占位题（若未提供正式题）。"""
    return enrich_lesson_with_placeholders(data)


def _normalize_new_question(q, kid, subject, role, pos_map=None):
    """把一道新增题登记成可被按 ID 读取的纯新对象；源题对象不被修改。"""
    if not isinstance(q, dict):
        return None
    out = {k: v for k, v in q.items()}
    out.setdefault('id', '')
    out.setdefault('knowledge_id', kid)
    out.setdefault('role', role)
    out.setdefault('subject', subject)
    raw_kids = out.get('knowledge_ids') if isinstance(out.get('knowledge_ids'), list) else [kid]
    tested, unlock_kid, unlock_order = compute_question_unlock(raw_kids, pos_map, fallback_kid=kid)
    out['tested_knowledge_ids'] = tested
    out['unlock_kid'] = unlock_kid
    out['unlock_order'] = unlock_order
    if isinstance(out.get('pattern'), str):
        pat = out['pattern'].strip()
        if pat:
            out['pattern'] = pat
        else:
            out.pop('pattern', None)
    _clean_v4_question_fields(out)
    return out


def build_question_index(lessons_by_id, curriculum=None, routed_items=None):
    """从全部课程（含自动合成的占位题）与静态编排综合池编译索引。"""
    pos_by_subject = {
        sid: {k: i for i, k in enumerate(info.get('order') or [])}
        for sid, info in (curriculum or {}).items()
    }
    index = {}
    order = {}
    routed_questions = {}
    routed_by_unlock = {}
    count = 0
    for kid in sorted(lessons_by_id.keys()):
        lesson = lessons_by_id[kid]
        subject = lesson.get('subject')
        pos_map = pos_by_subject.get(subject, {})
        order[kid] = []
        for field, role in (('questions', 'required'), ('retest', 'retest')):
            rows = lesson.get(field)
            if not isinstance(rows, list):
                continue
            enriched_rows = []
            for q in rows:
                item = _normalize_new_question(q, kid, subject, role, pos_map=pos_map)
                if item is None:
                    continue
                qid = item.get('id')
                if not isinstance(qid, str) or not qid:
                    continue
                index[qid] = item
                order[kid].append(qid)
                enriched_rows.append(item)
                count += 1
            lesson[field] = enriched_rows

    for raw in (routed_items or []):
        if not isinstance(raw, dict):
            continue
        qid = raw.get('id')
        subject = raw.get('subject')
        origin_kid = raw.get('origin_lesson_id') or raw.get('knowledge_id') or ''
        if not isinstance(qid, str) or not qid or not subject:
            continue
        pos_map = pos_by_subject.get(subject, {})
        raw_kids = raw.get('knowledge_ids') if isinstance(raw.get('knowledge_ids'), list) else [origin_kid]
        tested, unlock_kid, unlock_order = compute_question_unlock(
            raw_kids, pos_map, fallback_kid=origin_kid
        )
        item = {k: v for k, v in raw.items()}
        item['subject'] = subject
        item['knowledge_id'] = origin_kid or unlock_kid
        item['origin_lesson_id'] = origin_kid
        item['role'] = 'routed'
        item['routed'] = True
        item['tested_knowledge_ids'] = tested
        item['unlock_kid'] = unlock_kid
        item['unlock_order'] = unlock_order
        _clean_v4_question_fields(item)
        # 保留在 question_index 中确保老作答/错题记录不断链，但不加入原课 question_order。
        index[qid] = item
        routed_questions[qid] = item
        if unlock_kid:
            routed_by_unlock.setdefault(unlock_kid, []).append(qid)
        count += 1

    return index, order, routed_questions, routed_by_unlock, count


def write_output(data_by_id, curriculum, routed_items=None):
    from exam_methods import compile_methods
    plan = _load_curriculum_plan()
    planned_by_id = {
        pl['id']: pl for pl in (plan.get('planned_lessons') or [])
        if isinstance(pl, dict) and pl.get('id')
    }
    lessons_out = {kid: strip_meta(d) for kid, d in sorted(data_by_id.items())}
    question_index, question_order, routed_questions, routed_by_unlock, q_count = build_question_index(
        lessons_out, curriculum=curriculum, routed_items=routed_items
    )
    payload = {
        'version': VERSION,
        'plan_version': plan.get('version') or '',
        'recommended_weights': plan.get('recommended_weights') or {},
        'planned_lessons': planned_by_id,
        'exam_methods': compile_methods(ROOT),
        'lessons': lessons_out,
        'curriculum': {sid: curriculum[sid] for sid in SUBJECT_ORDER if sid in curriculum},
        'question_index': question_index,
        'question_order': question_order,
        'routed_questions': routed_questions,
        'routed_by_unlock': routed_by_unlock,
    }
    body = json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
    text = (
        '/* Generated by tools/build_unified_lessons.py. '
        'v3.1 课程与五科专题顺序；请勿手改。 */\n'
        'window.UNIFIED_LESSONS = ' + body + ';\n'
    )
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(text, encoding='utf-8')
    print('[输出] %s（%d 节课程，%d 道新增/编排题索引，其中编排综合题 %d 道，%d 字节）'
          % (OUTPUT_PATH.relative_to(ROOT), len(payload['lessons']),
             q_count, len(routed_questions), len(text.encode('utf-8'))))


def main(argv=None):
    print('=' * 70)
    print('P2 模块 1 · 编译统一课程数据层')
    print('=' * 70)
    sources = check_lessons.load_authority_sources(ROOT)
    curriculum = build_curriculum(sources)
    _, data_by_id, routed_items = validate_lessons(sources, curriculum=curriculum)
    write_output(data_by_id, curriculum, routed_items=routed_items)
    if OUTPUT_PATH == ROOT / 'js' / 'data' / 'unifiedLessons.js':
        from build_study_packs import main as refresh_study_packs
        refresh_study_packs([])
    print('[完成] 统一课程数据层构建成功。')
    return 0


if __name__ == '__main__':
    sys.exit(main())
