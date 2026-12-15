#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/build_chinese_lessons.py — 编译轨 1 语文基础微课数据层 js/data/chinese.js。

扫描 content/lessons/chinese/*.json（v3.1 课程 JSON），按拓扑与章节顺序
（LOGIC -> LANG -> ANCIENT）构建与理化生数同款的数据结构：
  window.CHINESE_CONTENT = { version, subject, modules, cards, lessons, questions: {}, order };

注意：
  - 剥离内部审校字段 meta，保留 check_lessons 锚点校验所需的 examples[i].zh。
  - 若 content/lessons/chinese/ 尚无课程文件，安全输出空表骨架，不报错退出。

用法（仓库根目录，Windows 一律加 -X utf8）：
  python -X utf8 tools/build_chinese_lessons.py
"""

import argparse
import heapq
import json
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LESSONS_DIR = ROOT / 'content' / 'lessons' / 'chinese'
OUTPUT_PATH = ROOT / 'js' / 'data' / 'chinese.js'
VERSION = 'chinese-v3.1-20261118'

MODULES = [
    {
        'id': 'LOGIC',
        'name': '非形式逻辑与思辨论证',
        'goal': '掌握概念界定、隐含前提、因果机制链与常见谬误辨析',
    },
    {
        'id': 'READ',
        'name': '现代文阅读解题方法',
        'goal': '打通信息类选项设误辨析、双文本互证与小说散文潜台词细读切口',
    },
    {
        'id': 'LANG',
        'name': '语用规律与篇章架构',
        'goal': '攻克情境成语、六大病句、逻辑补写、标点修辞改句与议论文骨架',
    },
    {
        'id': 'ANCIENT',
        'name': '文言实虚词与句式通法',
        'goal': '掌握实词推断、词类活用、高频虚词、断句标志、文化常识与采点翻译',
    },
    {
        'id': 'POETRY',
        'name': '古代诗歌鉴赏与情境默写',
        'goal': '构建古诗意象—手法—情感四阶鉴赏链与必背篇目情境默写防错网',
    },
    {
        'id': 'WRITE',
        'name': '高考思辨写作审题与升格',
        'goal': '掌握四类材料审题立意、论据机理分析与考场全篇破题收束升格',
    },
]

ROADMAP = {
    'version': '2027-fujian-v1',
    'title': '2027 福建新高考语文双轨总路线（6 专题 · 4 阶段）',
    'total_weeks': 28,
    'planned_lessons': 36,
    'daily_rhythm': '每周推进 2–3 节轨 1 微课（每课 20–25 分钟，错题次日换题重测），日常另配 1–2 篇「语文训练」长文/古诗文或 1 次写作骨架/二稿精改。',
    'stages': [
        {
            'id': 'stage1',
            'order': 1,
            'title': '阶段一 · 思维筑基期',
            'weeks': '第 1–5 周（11 月下–12 月）',
            'modules': ['LOGIC', 'READ'],
            'goal': '立起概念界定、隐含前提与因果链思维，打通信息类阅读选项辨误与简答正交分点。',
            'track2_pace': '每周 2 篇信息类深度阅读（D01–D10）+ 1 次作文骨架微练',
            'target_section': 'deep_reading',
            'target_items': ['CHI-DEEP-D01', 'CHI-DEEP-D02', 'CHI-DEEP-D03', 'CHI-DEEP-D04', 'CHI-DEEP-D05', 'CHI-DEEP-D06'],
        },
        {
            'id': 'stage2',
            'order': 2,
            'title': '阶段二 · 读写与语用攻坚期',
            'weeks': '第 6–13 周（1 月–2 月）',
            'modules': ['READ', 'LANG'],
            'goal': '攻克小说散文潜台词细读（16 分）与语言文字运用（20 分：成语、病句、补写、标点、修辞改句）。',
            'track2_pace': '每周 1 篇文学细读（S01–S08）+ 1 篇深度阅读（D11–D18）+ 1 次骨架微练',
            'target_section': 'literature_subtext',
            'target_items': ['CHI-SUBTEXT-S01', 'CHI-SUBTEXT-S02', 'CHI-SUBTEXT-S03', 'CHI-SUBTEXT-S04', 'CHI-SUBTEXT-S05', 'CHI-SUBTEXT-S06', 'CHI-SUBTEXT-S07', 'CHI-SUBTEXT-S08'],
        },
        {
            'id': 'stage3',
            'order': 3,
            'title': '阶段三 · 古诗文与默写定型期',
            'weeks': '第 14–21 周（3 月–4 月）',
            'modules': ['ANCIENT', 'POETRY'],
            'goal': '拿下古诗文 35 分基本盘：文言断句/虚词/文化常识/采点翻译、古诗四阶鉴赏与情境默写零错字。',
            'track2_pace': '每周 1–2 篇文言伴读（C01–C10）+ 古诗鉴赏精读 + 每日 10 分钟默写巩固',
            'target_section': 'classical_poetry',
            'target_items': ['CHI-CLASSIC-C01', 'CHI-CLASSIC-C02', 'CHI-CLASSIC-C03', 'CHI-CLASSIC-C04', 'CHI-CLASSIC-C05', 'CHI-CLASSIC-C06', 'CHI-CLASSIC-C07', 'CHI-CLASSIC-C08', 'CHI-CLASSIC-C09', 'CHI-CLASSIC-C10'],
        },
        {
            'id': 'stage4',
            'order': 4,
            'title': '阶段四 · 思辨写作与全卷冲刺期',
            'weeks': '第 22–28 周（5 月–高考）',
            'modules': ['WRITE'],
            'goal': '打通 60 分思辨写作四维升格，结合语文星图补盲错题与 150 分钟整卷节奏模拟。',
            'track2_pace': '每周 1 篇 800 字考场全篇作文（一二稿复评）+ 1 篇高难深度阅读（D19–D25）',
            'target_section': 'writing',
            'target_granularity': 'full',
            'target_items': ['CHI-ESSAY-01', 'CHI-ESSAY-02', 'CHI-ESSAY-03', 'CHI-ESSAY-04'],
        },
    ],
    'by_module': {
        'LOGIC': {
            'stage_id': 'stage1',
            'stage_label': '阶段一 · 思维筑基',
            'exam_weight': '贯通全卷（信息类 19 分 + 作文 60 分底座）',
            'planned_count': 6,
            'pair': {
                'section': 'writing',
                'granularity': 'skeleton',
                'label': '思辨写作 · 15 分钟骨架与核心段微练（250 字）',
                'cta': '去练写作骨架微练 →',
                'item_ids': ['CHI-ESSAY-01', 'CHI-ESSAY-02', 'CHI-ESSAY-03', 'CHI-ESSAY-04'],
                'secondary': {
                    'section': 'deep_reading',
                    'label': '信息类深度阅读（D01–D06）',
                    'cta': '去练信息类深读 →',
                    'item_ids': ['CHI-DEEP-D01', 'CHI-DEEP-D02', 'CHI-DEEP-D03', 'CHI-DEEP-D04', 'CHI-DEEP-D05', 'CHI-DEEP-D06'],
                },
                'note': '学完逻辑论证课立刻花 15 分钟在双栏工作台写一段骨架与核心说理段，走 AI 一二稿诊断才真正长功夫。',
            },
        },
        'READ': {
            'stage_id': 'stage1',
            'stage_label': '阶段一至二 · 现代文阅读',
            'exam_weight': '现代文阅读 I + II（共 35 分）',
            'planned_count': 6,
            'pair': {
                'section': 'deep_reading',
                'label': '信息类深读（D07–D25）与文学细读（S01–S08）',
                'cta': '去练深度阅读 →',
                'item_ids': ['CHI-DEEP-D07', 'CHI-DEEP-D08', 'CHI-DEEP-D09', 'CHI-DEEP-D10', 'CHI-DEEP-D11', 'CHI-DEEP-D12', 'CHI-DEEP-D13', 'CHI-DEEP-D14', 'CHI-DEEP-D15'],
                'secondary': {
                    'section': 'literature_subtext',
                    'label': '文学细读（S01–S08）',
                    'cta': '去练文学细读 →',
                    'item_ids': ['CHI-SUBTEXT-S01', 'CHI-SUBTEXT-S02', 'CHI-SUBTEXT-S03', 'CHI-SUBTEXT-S04', 'CHI-SUBTEXT-S05', 'CHI-SUBTEXT-S06', 'CHI-SUBTEXT-S07', 'CHI-SUBTEXT-S08'],
                },
                'note': '先掌握信息类设误规律与文学细读切口，再去工作台实战完整长文并做一二稿精改。',
            },
        },
        'LANG': {
            'stage_id': 'stage2',
            'stage_label': '阶段二 · 语用与表达',
            'exam_weight': '语言文字运用（20 分）+ 表达效率',
            'planned_count': 8,
            'pair': {
                'section': 'writing',
                'granularity': 'skeleton',
                'label': '综合进阶 · 思辨写作骨架与表达精度微练',
                'cta': '前往语文训练工坊 →',
                'item_ids': ['CHI-ESSAY-01', 'CHI-ESSAY-02', 'CHI-ESSAY-03', 'CHI-ESSAY-04'],
                'note': '成语、病句与补写均在正课「左阅右写」课堂内紧扣专属语段当场改准；周末可赴工坊做综合写作骨架进阶。',
            },
        },
        'ANCIENT': {
            'stage_id': 'stage3',
            'stage_label': '阶段三 · 文言文攻坚',
            'exam_weight': '文言文阅读（20–22 分）',
            'planned_count': 8,
            'pair': {
                'section': 'classical_poetry',
                'label': '综合进阶 · 长篇史传文言沉浸伴读（C01–C10）',
                'cta': '前往长篇文言伴读 →',
                'item_ids': ['CHI-CLASSIC-C01', 'CHI-CLASSIC-C02', 'CHI-CLASSIC-C03', 'CHI-CLASSIC-C04', 'CHI-CLASSIC-C05', 'CHI-CLASSIC-C06', 'CHI-CLASSIC-C07', 'CHI-CLASSIC-C08', 'CHI-CLASSIC-C09', 'CHI-CLASSIC-C10'],
                'note': '单课实词、活用、虚词与句式在正课左栏微传中直接闭环；阶段复盘时可进工坊通读长篇史传。',
            },
        },
        'POETRY': {
            'stage_id': 'stage3',
            'stage_label': '阶段三 · 古诗与默写',
            'exam_weight': '古代诗歌鉴赏（9 分）+ 情境默写（6 分）',
            'planned_count': 5,
            'pair': {
                'section': 'classical_poetry',
                'label': '综合进阶 · 古代诗歌真题精读（C13–C14）',
                'cta': '前往古诗真题微练 →',
                'item_ids': ['CHI-CLASSIC-C13', 'CHI-CLASSIC-C14'],
                'note': '古诗原诗鉴赏与情境默写先在正课「左阅右写」完成采点，结课可直达 2025 福建陆游《燕堂春夜》等古诗真题微练。',
            },
        },
        'WRITE': {
            'stage_id': 'stage4',
            'stage_label': '阶段四 · 思辨写作升格',
            'exam_weight': '高考思辨写作（60 分）',
            'planned_count': 3,
            'pair': {
                'section': 'writing',
                'granularity': 'skeleton',
                'label': '思辨写作（先骨架微练，再写 800 字考场全篇）',
                'cta': '去练写作骨架 →',
                'item_ids': ['CHI-ESSAY-01', 'CHI-ESSAY-02', 'CHI-ESSAY-03', 'CHI-ESSAY-04'],
                'secondary': {
                    'section': 'writing',
                    'granularity': 'full',
                    'label': '800 字考场全篇',
                    'cta': '去写 800 字全篇 →',
                    'item_ids': ['CHI-ESSAY-01', 'CHI-ESSAY-02', 'CHI-ESSAY-03', 'CHI-ESSAY-04'],
                },
                'note': '平时 15 分钟优先用骨架微练打磨审题立意与核心说理段，周末写 800 字全篇走 AI 四维二稿升格。',
            },
        },
    },
}
CHAPTER_TO_MODULE = {m['name']: m['id'] for m in MODULES}
MODULE_RANK = {m['id']: i for i, m in enumerate(MODULES)}


def _topological_order(by_id, module_of):
    """按 LOGIC -> LANG -> ANCIENT 及 ID 稳定顺序执行先修拓扑排序。"""
    base_ids = sorted(
        by_id.keys(),
        key=lambda kid: (MODULE_RANK[module_of[kid]], kid),
    )
    rank = {kid: idx for idx, kid in enumerate(base_ids)}
    dependents = defaultdict(list)
    indeg = {}
    for kid in base_ids:
        prereqs = list(by_id[kid].get('prerequisites') or [])
        seen_p = set()
        for p in prereqs:
            if p not in by_id:
                raise ValueError(f'{kid} 缺少前置课程 {p!r}')
            if p == kid:
                raise ValueError(f'{kid} 不能将自身设为前置课程')
            if p not in seen_p:
                seen_p.add(p)
                dependents[p].append(kid)
        indeg[kid] = len(seen_p)

    heap = [
        (MODULE_RANK[module_of[kid]], rank[kid], kid)
        for kid in base_ids
        if indeg[kid] == 0
    ]
    heapq.heapify(heap)
    order = []
    while heap:
        _, _, kid = heapq.heappop(heap)
        order.append(kid)
        for nxt in dependents[kid]:
            indeg[nxt] -= 1
            if indeg[nxt] == 0:
                heapq.heappush(heap, (MODULE_RANK[module_of[nxt]], rank[nxt], nxt))

    if len(order) != len(base_ids):
        stuck = [kid for kid in base_ids if kid not in set(order)]
        raise ValueError(f'课程先修关系存在环: {stuck}')

    pos = {kid: i for i, kid in enumerate(order)}
    for kid in order:
        for p in by_id[kid].get('prerequisites') or []:
            if pos[p] >= pos[kid]:
                raise ValueError(f'拓扑顺序校验失败: {p} 应排在 {kid} 之前')
    return order


def _rel(path):
    try:
        return path.relative_to(ROOT)
    except ValueError:
        return path


def _write_output(modules, cards, lessons, order):
    output = {
        'version': VERSION,
        'subject': 'chinese',
        'modules': modules,
        'cards': cards,
        'lessons': lessons,
        'questions': {},
        'order': order,
        'roadmap': ROADMAP,
    }
    body = json.dumps(output, ensure_ascii=False, separators=(',', ':'))
    body = body.replace('</script>', '<\\/script>')
    text = '/* Generated by tools/build_chinese_lessons.py. */\nwindow.CHINESE_CONTENT = ' + body + ';\n'
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(text, encoding='utf-8')


def build(argv=None):
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')

    parser = argparse.ArgumentParser(description='编译轨 1 语文基础微课数据层 js/data/chinese.js')
    parser.add_argument('--strict', action='store_true', help='严格模式：缺失文件或前置课程未齐备时返回非零退出码')
    args = parser.parse_args(argv)

    files = sorted(LESSONS_DIR.glob('*.json')) if LESSONS_DIR.is_dir() else []
    by_id = {}
    module_of = {}

    for fpath in files:
        data = json.loads(fpath.read_text(encoding='utf-8'))
        if not isinstance(data, dict):
            raise ValueError(f'{fpath.name}: 顶层必须是 JSON 对象')
        kid = data.get('id')
        if not isinstance(kid, str) or not kid.strip():
            raise ValueError(f'{fpath.name}: 缺少有效 id')
        if kid in by_id:
            raise ValueError(f'{fpath.name}: 重复的课程 id {kid!r}')
        subject = data.get('subject')
        if subject != 'chinese':
            raise ValueError(f'{fpath.name}: subject 必须为 "chinese"，实际为 {subject!r}')
        chapter = data.get('chapter')
        mod_id = CHAPTER_TO_MODULE.get(chapter)
        if mod_id is None:
            raise ValueError(
                f'{fpath.name}: 未知 chapter {chapter!r}（允许：{list(CHAPTER_TO_MODULE.keys())}）'
            )
        by_id[kid] = data
        module_of[kid] = mod_id

    missing_prereqs = [
        (kid, p)
        for kid in sorted(by_id)
        for p in (by_id[kid].get('prerequisites') or [])
        if p not in by_id
    ]
    if missing_prereqs:
        msg = ', '.join(f'{kid}->{p}' for kid, p in missing_prereqs)
        if args.strict:
            raise ValueError(f'前置课程尚未齐备: {msg}')
        _write_output(MODULES, [], [], [])
        print(f'[提示] 语文课程前置依赖尚未齐备（{msg}），已输出空骨架 {_rel(OUTPUT_PATH)}。')
        return 0

    order = _topological_order(by_id, module_of) if by_id else []
    cards = []
    lessons = []

    for kid in order:
        data = by_id[kid]
        mod_id = module_of[kid]
        topic = data.get('section') or ''
        title = data.get('title') or kid
        prereq = list(data.get('prerequisites') or [])
        positioning = data.get('positioning') or ''
        summary = [s for s in (data.get('summary') or []) if isinstance(s, str)]
        pitfalls = [p for p in (data.get('pitfalls') or []) if isinstance(p, str)]
        est_min = data.get('estimated_minutes')
        minutes = est_min if isinstance(est_min, int) and not isinstance(est_min, bool) else 20
        examples = [
            {'zh': ex['problem']}
            for ex in (data.get('examples') or [])
            if isinstance(ex, dict) and isinstance(ex.get('problem'), str)
        ]
        objectives = summary[:3] if summary else ([positioning] if positioning else [title])

        cards.append({
            'id': kid,
            'subject': 'chinese',
            'module': mod_id,
            'topic': topic,
            'nameCn': title,
            'level': 2,
            'prereq': prereq,
            'related': [],
            'what': positioning,
            'rules': summary,
            'conditions': [],
            'formula': '',
            'pitfalls': pitfalls,
            'typicalErrors': [],
            'vsSimilar': [],
            'examples': examples,
            'question_ids': [],
        })
        lessons.append({
            'id': kid,
            'subject': 'chinese',
            'module': mod_id,
            'topic': topic,
            'title': title,
            'prerequisites': prereq,
            'minutes': minutes,
            'objectives': objectives,
            'tasks': [
                {
                    'title': '精读概念与例题拆解',
                    'goal': positioning,
                    'minutes': minutes,
                }
            ],
            'question_ids': [],
        })

    _write_output(MODULES, cards, lessons, order)

    if not files:
        if args.strict:
            raise ValueError(f'未在 {_rel(LESSONS_DIR)} 发现课程文件')
        print(f'[提示] 未在 {_rel(LESSONS_DIR)} 发现课程文件，已生成空骨架 {_rel(OUTPUT_PATH)}。')
    else:
        print(
            f'[完成] Chinese: {len(cards)} cards, {len(lessons)} lessons, '
            f'{len(MODULES)} modules -> {_rel(OUTPUT_PATH)}'
        )
    return 0


if __name__ == '__main__':
    sys.exit(build())
