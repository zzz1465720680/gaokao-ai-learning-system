#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
lesson-lint.py — P1 自动检查脚本 (tools/check_lessons.py, v3.1) 的正负向回归测试。

运行方式：
  python -X utf8 tools/tests/lesson-lint.py
"""

import copy
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / 'tools'))

import check_lessons  # noqa: E402


def assert_true(cond, msg):
    if not cond:
        raise AssertionError(msg)


def run_tests():
    sources = check_lessons.load_authority_sources(ROOT)
    files = check_lessons.discover_lesson_files()
    assert_true(len(files) >= 8, f'期望至少 8 节 v3.1 课程，实际发现 {len(files)} 节')

    # 1. 正向测试：8 节样板课（含 5 科起点课 + 3 节高阶推导拓展课）全部零错误通过
    all_spans = []
    for f in files:
        data = json.loads(f.read_text(encoding='utf-8'))
        errs, spans = check_lessons.check_lesson_dict(data, path_hint=f, sources=sources)
        assert_true(not errs, f'{f.name} 应当零错误通过，实际报错: {errs}')
        all_spans.extend(spans)
    katex_errs = check_lessons.verify_katex_spans(all_spans)
    assert_true(not katex_errs, f'KaTeX 排版应全部通过，实际报错: {katex_errs}')

    # 2. 正向测试：合理拓展词（量纲/无量纲、三羧酸循环/柠檬酸循环、解离度/分压活度）正常放行
    phy_dim = json.loads((ROOT / 'content/lessons/physics/PHY-BASE-0003.json').read_text(encoding='utf-8'))
    chem_eq = json.loads((ROOT / 'content/lessons/chemistry/CHEM-PRIN-0018.json').read_text(encoding='utf-8'))
    bio_resp = json.loads((ROOT / 'content/lessons/biology/BIO-CELL-0021.json').read_text(encoding='utf-8'))
    assert_true('无量纲' in json.dumps(phy_dim, ensure_ascii=False), 'PHY-BASE-0003 应包含无量纲讲解')
    assert_true('解离度' in json.dumps(chem_eq, ensure_ascii=False), 'CHEM-PRIN-0018 应包含解离度讲解')
    assert_true('三羧酸循环' in json.dumps(bio_resp, ensure_ascii=False), 'BIO-CELL-0021 应包含三羧酸循环拓展讲解')

    base = json.loads((ROOT / 'content/lessons/chemistry/CHEM-BASE-0001.json').read_text(encoding='utf-8'))
    # 为保证自检基线为纯净旧课模板，若磁盘上该课已清空旧 practice[] 或补齐新字段，自检时在内存中还原为旧基线结构
    base.pop('questions', None)
    base.pop('retest', None)
    base.pop('practice_version', None)
    base.setdefault('estimated_minutes', 25)
    if not base.get('practice'):
        expected_base_qids = list(sources['chemistry']['lessons'][base['id']]['question_ids'])
        base['practice'] = expected_base_qids
        base['practice_guides'] = [
            {
                'question_id': qid,
                'steps': [
                    {'title': '识别核心反应或物质类别', 'body': '对照物质组成与化学变化判据逐步核对给定条件。'},
                    {'title': '依据化学概念给出判定结论', 'body': '结合纯净物与混合物及电解质定义写出严谨依据。'},
                ],
                'mistake': '勿把单一物理分散过程误判为生成新物质的化学变化。',
            }
            for qid in expected_base_qids
        ]

    # 以下用例针对 P2.5 任务 2 契约的可选字段 questions[] / retest[]。
    # 仅在内存中合成题目，绝不写入任何 content/lessons/*.json；题干为自检占位文本，
    # 不是具体题目，也不改动 practice[] 引用与顺序。
    base_kid = base['id']

    def make_new_question(seq, origin='original', source='AI 原创', kid=base_kid):
        distinct_stems = (
            '某实验室将氯化钠固体溶于蒸馏水制成透明液体，判断该分散系的类别并选择正确项。',
            '在标准状况下向烧杯中通入二氧化碳气体至澄清石灰水变浑浊，分析反应产物变化。',
            '已知金属钠投入滴有酚酞的冷水中剧烈游动并熔成小球，下列实验现象解释正确的是？',
            '将铁丝在纯氧中点燃生成黑色固体氧化物，试判断该固体成分与价态特征。',
            '用半透膜袋盛装氢氧化铁胶体置于流动清水中渗析，观察烧杯中离子透过规律。',
            '把干燥氯气通入盛有鲜花的广口瓶后花瓣褪色，解释真正起漂白作用的微粒种类。',
            '向硫酸铜溶液中逐滴加入氨水先产生沉淀后溶解，分析配离子形成过程中的颜色改变。',
            '称取碳酸氢钠粉末加热分解并通入澄清石灰水，据此推导残留固体的化学组成。',
            '电解饱和食盐水时阴极与阳极分别逸出气体，判断两极产物及其检验方法。',
            '将二氧化硫通入品红溶液褪色后再次加热恢复红色，对比其与次氯酸漂白的本质区别。',
        )
        stem_txt = distinct_stems[(seq - 1) % len(distinct_stems)]
        if seq > len(distinct_stems):
            stem_txt = f'延伸实验情境第 {seq} 组：' + stem_txt
        return {
            'id': '%s-P%02d' % (kid, seq),
            'stem': stem_txt,
            'options': ['甲', '乙'],
            'answer': '选甲',
            'analysis': ['先把题目给出的已知结构逐项识别出来。', '再结合学科规律逐项排除干扰得到结论。'],
            'origin': origin,
            'source': source,
        }

    def with_new_fields():
        d = copy.deepcopy(base)
        d['questions'] = [make_new_question(1), make_new_question(2), make_new_question(3)]
        d['retest'] = [make_new_question(4), make_new_question(5)]
        return d

    # 3. 负向测试：系统内部禁用词
    bad = copy.deepcopy(base)
    bad['pitfalls'][0] = '本题接触后不作为独立能力证据。'
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('系统内部用语' in e for e in errs), f'未拦截系统内部用语: {errs}')

    # 4. 负向测试：营销口号与感叹号
    bad = copy.deepcopy(base)
    bad['sections'][0]['title'] = '名师秒杀与排雷！'
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('营销口号' in e for e in errs), f'未拦截营销口号: {errs}')
    assert_true(any('感叹号' in e for e in errs), f'未拦截感叹号: {errs}')

    # 5. 负向测试：空洞跳步副词、方括号标签与裸露 **
    bad = copy.deepcopy(base)
    bad['examples'][0]['think'] = '【审题要点】**重点**显然第一个容器是混合物，同理可得第二个是纯净物。'
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('方括号标签' in e for e in errs), f'未拦截方括号标签: {errs}')
    assert_true(any('Markdown 星号 **' in e for e in errs), f'未拦截裸露 **: {errs}')
    assert_true(any('空洞副词' in e for e in errs), f'未拦截空洞副词: {errs}')

    # 6. 负向测试：脱离高中求解的纯大学高阶术语（如热力学极限 / 反键分子轨道）
    bad = copy.deepcopy(base)
    bad['summary'][0] = '在热力学极限下需要计算反键分子轨道的相变阈值。'
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('超纲或禁用术语' in e for e in errs), f'未拦截纯大学高阶词: {errs}')

    # 7. 负向测试：缩写小数 (.50) 与裸露化学式 (H2O)
    bad = copy.deepcopy(base)
    bad['examples'][0]['steps'][0]['body'] = '假设反应了 .50 mol H2O。'
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('缩写小数' in e for e in errs), f'未拦截缩写小数 .50: {errs}')
    assert_true(any('裸露化学式' in e for e in errs), f'未拦截裸露化学式 H2O: {errs}')

    # 8. 负向测试：机械步骤编号标题 ("步骤 1")
    bad = copy.deepcopy(base)
    bad['examples'][0]['steps'][0]['title'] = '步骤 1'
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('必须写具体动作' in e for e in errs), f'未拦截机械步骤标题: {errs}')

    # 9. 负向测试：五段式结构缺失（缺少 positioning 或 practice_guides 与 practice 不匹配）
    bad = copy.deepcopy(base)
    del bad['positioning']
    bad['practice_guides'] = bad['practice_guides'][:1]
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('positioning' in e for e in errs), f'未拦截缺失 positioning: {errs}')
    assert_true(any('practice_guides' in e for e in errs), f'未拦截 practice_guides 顺序/数量不匹配: {errs}')

    # 10. 负向测试：篡改锚点（title / prerequisites / practice 顺序 / 题干文字）
    bad = copy.deepcopy(base)
    bad['title'] = '被篡改的课程标题'
    bad['prerequisites'] = ['CHEM-BASE-0002']
    bad['practice'] = ['CHEM-BASE-0001-APPLY-2', 'CHEM-BASE-0001-APPLY-1']
    bad['examples'][0]['problem'] = '改掉一个字的原题干'
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(sum(1 for e in errs if '锚点错误' in e) >= 4, f'未完整拦截 4 处锚点篡改: {errs}')

    # 11. 负向测试：human_reviewed 伪造为 true
    bad = copy.deepcopy(base)
    bad['meta']['human_reviewed'] = True
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('human_reviewed' in e for e in errs), f'未拦截 human_reviewed=True: {errs}')

    # 12. 负向测试：KaTeX 坏公式拦截
    bad_katex = check_lessons.verify_katex_spans([(r'\frac{1}{', False, 'test.field')])
    assert_true(len(bad_katex) == 1 and '公式排版失败' in bad_katex[0], f'未拦截坏 KaTeX 公式: {bad_katex}')

    # 13. 正向测试：旧课不带 questions[] / retest[] 时按旧行为零错误通过（38 课现状）
    errs, _ = check_lessons.check_lesson_dict(copy.deepcopy(base), sources=sources)
    assert_true('questions' not in base and 'retest' not in base, 'CHEM-BASE-0001 应为不带新字段的旧课')
    assert_true(not errs, f'旧课无新字段应零错误通过，实际报错: {errs}')

    # 14. 正向测试：注入合法 questions[] / retest[] 的合成课程仍零错误
    #     practice 原有 2 道 + questions 3 道 = 必做 5 道（4–6），retest 2 道且不重叠。
    good_new = with_new_fields()
    errs, _ = check_lessons.check_lesson_dict(good_new, sources=sources)
    assert_true(not errs, f'合法合成课应零错误通过，实际报错: {errs}')

    # 15. 负向测试：必做题总量越界（不足 2 道或超过 6 道）
    bad = with_new_fields()
    bad['practice'] = []
    bad['practice_guides'] = []
    bad['questions'] = [make_new_question(1)]
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('必做题总量' in e for e in errs), f'未拦截必做题不足 2 道: {errs}')

    bad = with_new_fields()
    bad['questions'] = [make_new_question(i) for i in range(1, 6)]
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('必做题总量' in e for e in errs), f'未拦截必做题超过 6 道: {errs}')

    # 16. 负向测试：retest 重测题池不足 2 道
    bad = with_new_fields()
    bad['retest'] = [make_new_question(4)]
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('至少 2 道' in e for e in errs), f'未拦截重测题不足: {errs}')

    # 17. 负向测试：retest 题目 ID 与必做题重叠
    bad = with_new_fields()
    bad['retest'] = [make_new_question(4), make_new_question(1)]
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('与必做题重叠' in e for e in errs), f'未拦截重测与必做重叠: {errs}')

    # 18. 负向测试：出现 questions[] 却缺 retest[]
    bad = with_new_fields()
    del bad['retest']
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('必须同时提供 retest' in e for e in errs), f'未拦截缺 retest: {errs}')

    # 19. 负向测试：缺分步解析（analysis 为空数组）
    bad = with_new_fields()
    bad['questions'][0]['analysis'] = []
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('分步解析' in e for e in errs), f'未拦截缺分步解析: {errs}')

    # 20. 负向测试：原创题未标注 origin / source
    bad = with_new_fields()
    del bad['questions'][0]['origin']
    del bad['questions'][0]['source']
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('origin 必须是' in e for e in errs), f'未拦截缺 origin: {errs}')
    assert_true(any('source 必须是非空字符串' in e for e in errs), f'未拦截缺 source: {errs}')

    # 21. 负向测试：origin=sourced 却把 source 写成「AI 原创」
    bad = with_new_fields()
    bad['questions'][0]['origin'] = 'sourced'
    bad['questions'][0]['source'] = 'AI 原创'
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('sourced 时 source' in e for e in errs), f'未拦截引用题误标原创: {errs}')

    # 22. 负向测试：新增题 ID 不符合 <KID>-P01 格式，以及 questions[] 内 ID 重复
    bad = with_new_fields()
    bad['questions'][1]['id'] = 'BAD-ID'
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('不符合 <KID>-P01 格式' in e for e in errs), f'未拦截非法新增题 ID: {errs}')
    bad = with_new_fields()
    bad['questions'][1]['id'] = bad['questions'][0]['id']
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('存在重复的新增题 ID' in e for e in errs), f'未拦截重复新增题 ID: {errs}')

    # 23. 负向测试：选项自带冗余字母前缀（如 "A. 甲"）、重复选项文本、questions 与 retest 重复题干
    bad = with_new_fields()
    bad['questions'][0]['options'] = ['A. 甲', '乙']
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('禁止自带选项字母前缀' in e for e in errs), f'未拦截冗余选项字母前缀: {errs}')

    bad = with_new_fields()
    bad['questions'][0]['options'] = ['相同选项', '相同选项']
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('完全重复的选项文本' in e for e in errs), f'未拦截重复选项文本: {errs}')

    bad = with_new_fields()
    bad['retest'][0]['stem'] = bad['questions'][0]['stem']
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('存在重复题干' in e for e in errs), f'未拦截 questions/retest 重复题干: {errs}')

    # 以下用例针对权威源 expected_qids == []（如 GRAM-0016）的兼容边界（仅内存构造，不落盘）。
    gram_template = json.loads((ROOT / 'content/lessons/english/GRAM-0001.json').read_text(encoding='utf-8'))
    gram_template.pop('practice_version', None)
    gram16_card = sources['english']['cards']['GRAM-0016']

    def make_empty_expected_lesson():
        d = copy.deepcopy(gram_template)
        d['id'] = 'GRAM-0016'
        d['title'] = gram16_card['nameCn']
        d['prerequisites'] = list(gram16_card.get('prereq') or [])
        d.setdefault('estimated_minutes', 25)
        exs = copy.deepcopy(d['examples'][:2])
        for idx, ex in enumerate(exs):
            ex.pop('question_id', None)
            ex.pop('options', None)
            ex['problem'] = gram16_card['examples'][idx]['zh']
        d['examples'] = exs
        d['practice'] = []
        d['practice_guides'] = []
        d['questions'] = [make_new_question(i, kid='GRAM-0016') for i in range(1, 5)]
        d['retest'] = [make_new_question(5, kid='GRAM-0016'), make_new_question(6, kid='GRAM-0016')]
        return d

    # 24. 正向测试：expected_qids == []（GRAM-0016）且 questions 4–6 道 + retest ≥ 2 道时允许空 practice / practice_guides
    good_empty = make_empty_expected_lesson()
    errs, _ = check_lessons.check_lesson_dict(good_empty, sources=sources)
    assert_true(not errs, f'expected_qids==[] 且 questions 满 4 道时应零错误通过，实际报错: {errs}')
    rendered_empty = check_lessons.render_lesson_markdown(good_empty, sources=sources)
    assert_true('### 五、随堂练习与分步解析' in rendered_empty, '空 practice_guides 预览渲染异常')

    # 25. 正负向测试：按难易分级 2–6 题（questions=2/3 合法，questions=1 或 7 报错，缺 questions 拒绝空 practice）
    good_simple = make_empty_expected_lesson()
    good_simple['questions'] = [make_new_question(1, kid='GRAM-0016'), make_new_question(2, kid='GRAM-0016')]
    errs, _ = check_lessons.check_lesson_dict(good_simple, sources=sources)
    assert_true(not errs, f'questions=2（简单课边界）应零错误通过，实际报错: {errs}')

    bad = make_empty_expected_lesson()
    del bad['questions']
    del bad['retest']
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('practice 必须是非空' in e for e in errs), f'缺 questions 时未拦截空 practice: {errs}')
    assert_true(any('practice_guides 必须是非空' in e for e in errs), f'缺 questions 时未拦截空 practice_guides: {errs}')

    bad = make_empty_expected_lesson()
    bad['questions'] = [make_new_question(1, kid='GRAM-0016')]
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('practice 必须是非空' in e for e in errs), f'questions=1 时未拦截空 practice: {errs}')
    assert_true(any('必做题总量' in e for e in errs), f'questions=1 时未拦截必做题总量不足: {errs}')

    bad = make_empty_expected_lesson()
    bad['questions'] = [make_new_question(i, kid='GRAM-0016') for i in range(1, 8)]
    bad['retest'] = [make_new_question(8, kid='GRAM-0016'), make_new_question(9, kid='GRAM-0016')]
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('practice 必须是非空' in e for e in errs), f'questions=7 时未拦截空 practice: {errs}')
    assert_true(any('必做题总量' in e for e in errs), f'questions=7 时未拦截必做题总量超限: {errs}')

    # 26. 正向测试：非空源课（CHEM-BASE-0001）配齐 2–6 道 questions + >=2 道 retest 时，允许置空或子序列精简旧 practice[]
    replaced = copy.deepcopy(base)
    replaced['practice'] = []
    replaced['practice_guides'] = []
    replaced['questions'] = [
        {
            'id': f'{base_kid}-P01',
            'type': 'fill',
            'stem': '这是一道化学填空合成题（序号 1），请写出关键化学式。',
            'answer': r'$\mathrm{H_2O}$',
            'accepted': ['水', r'$\mathrm{H_2O}$'],
            'rubric': ['写出水分子式及化学式配平关键'],
            'analysis': ['先确定物质组成元素。', '再按原子个数比写出分子式。'],
            'origin': 'original',
            'source': 'AI 原创',
        },
        {
            'id': f'{base_kid}-P02',
            'type': 'open',
            'stem': '这是一道综合分析计算题（序号 2），请写出推导过程与结果。',
            'answer': '结论为 2 mol',
            'rubric': ['写出守恒关系（2分）', '算出最终物质的量（2分）'],
            'max_score': 4,
            'analysis': ['先根据质量与摩尔质量列出关系式。', '再代入数据算出物质的量。'],
            'origin': 'original',
            'source': 'AI 原创',
        },
    ]
    replaced['retest'] = [make_new_question(3, kid=base_kid), make_new_question(4, kid=base_kid)]
    errs, _ = check_lessons.check_lesson_dict(replaced, sources=sources)
    assert_true(not errs, f'带 2–6 道 questions（含 fill/open 评分细则）替换旧 practice[] 应通过，实际报错: {errs}')
    rendered_rep = check_lessons.render_lesson_markdown(replaced, sources=sources)
    assert_true('必做新题（questions[]）' in rendered_rep and '评分细则' in rendered_rep, '预览 Markdown 未渲染 questions[] 与评分细则')

    # 27. 负向测试：practice[] 打乱源顺序仍被锚点拦截；合法有序子序列保留 1 题应放行
    if len(base.get('practice') or []) >= 2:
        subseq_ok = copy.deepcopy(base)
        subseq_ok['practice'] = [base['practice'][1]]
        subseq_ok['practice_guides'] = [base['practice_guides'][1]]
        subseq_ok['questions'] = [make_new_question(1, kid=base_kid)]
        subseq_ok['retest'] = [make_new_question(2, kid=base_kid), make_new_question(3, kid=base_kid)]
        errs, _ = check_lessons.check_lesson_dict(subseq_ok, sources=sources)
        assert_true(not errs, f'有序子序列精简 practice[] 应放行，实际报错: {errs}')

        bad_order = copy.deepcopy(base)
        bad_order['practice'] = list(reversed(base['practice']))
        bad_order['practice_guides'] = list(reversed(base['practice_guides']))
        bad_order['questions'] = [make_new_question(1, kid=base_kid)]
        bad_order['retest'] = [make_new_question(2, kid=base_kid), make_new_question(3, kid=base_kid)]
        errs, _ = check_lessons.check_lesson_dict(bad_order, sources=sources)
        assert_true(any('有序子序列' in e for e in errs), f'未拦截打乱顺序的 practice[] 子序列: {errs}')

    # 27b. 负向测试：新字段 type/accepted/rubric/max_score 类型校验
    bad_meta_q = copy.deepcopy(replaced)
    bad_meta_q['questions'][0]['type'] = 'essay'
    bad_meta_q['questions'][0]['accepted'] = 'not-a-list'
    bad_meta_q['questions'][0]['rubric'] = []
    bad_meta_q['questions'][0]['max_score'] = -1
    errs, _ = check_lessons.check_lesson_dict(bad_meta_q, sources=sources)
    assert_true(any('type 必须是' in e for e in errs), f'未拦截非法题型 type: {errs}')
    assert_true(any('accepted 若出现必须是' in e for e in errs), f'未拦截非法 accepted: {errs}')
    assert_true(any('rubric 若出现必须是' in e for e in errs), f'未拦截空 rubric: {errs}')
    assert_true(any('max_score 若出现必须是' in e for e in errs), f'未拦截非法 max_score: {errs}')

    # 27c. 负向测试：禁止给 mcq/fill 设 max_score；open 设 max_score 时必配 rubric[]
    bad_non_open_score = copy.deepcopy(replaced)
    bad_non_open_score['questions'][0]['max_score'] = 2
    errs, _ = check_lessons.check_lesson_dict(bad_non_open_score, sources=sources)
    assert_true(any('仅允许在综合大题' in e for e in errs), f'未拦截填空题设置 max_score: {errs}')

    bad_open_no_rubric = copy.deepcopy(replaced)
    del bad_open_no_rubric['questions'][1]['rubric']
    errs, _ = check_lessons.check_lesson_dict(bad_open_no_rubric, sources=sources)
    assert_true(any('必须提供非空 rubric[]' in e for e in errs), f'未拦截带分大题缺 rubric: {errs}')

    run_estimated_minutes_tests(base, sources)
    run_tips_tests(base, sources)
    run_distinctions_tests(base, sources)
    run_practice_v2_tests(base, sources, make_new_question)
    run_section_markdown_tests(base, sources)
    run_chinese_reading_material_tests(sources)
    run_examples_flex_tests(base, sources, make_new_question)
    run_anti_drift_clone_and_pattern_tests(base, sources, make_new_question)
    run_math_formatting_guard_tests(base, sources, make_new_question)
    run_exam_style_and_ratchet_tests(base, sources, make_new_question)

    print('PASS: lesson-lint (v3.1 + 概念辨析 + v2 多考点门禁 + 长推导排布 + 语文实战选段 + 弹性标杆例题 + pattern 去重与克隆门禁 + 公式与花括号学科守卫 + 考场化规则A/B与风格预警) 全部正负向检查通过')
    return 0


def run_examples_flex_tests(base, sources, make_new_question):
    """examples[] 弹性数量（1–6 道）、自编标杆例题、可选 title/origin/source 与防撞题校验。"""
    def make_custom_ex(idx, with_opts=False):
        ex = {
            'title': f'标杆考法示范甲{idx}',
            'problem': f'这是一道高三一轮自编标杆例题（编号 {idx}），要求根据物质组成与变化判据完成推导。',
            'think': '先明确研究对象是纯净物还是混合物，再核对变化过程中是否生成新物质。',
            'steps': [
                {'title': '识别研究对象与前提条件', 'body': '对照题干描述确认体系中实际包含的化学物种数量与存在状态。'},
                {'title': '依据核心判据得出结论', 'body': '结合是否有新物质生成给出严谨判断并排除常见表面干扰。'},
            ],
            'answer': '按上述两步即可确定唯一正确结论。',
            'takeaway': '遇到同类辨析题时，先核对物质种类再判断是否生成新物质。',
            'origin': 'original',
            'source': 'AI 原创',
        }
        if with_opts:
            ex['options'] = [f'选项甲{idx}', f'选项乙{idx}', f'选项丙{idx}', f'选项丁{idx}']
        return ex

    # 正向 1：轻量课仅保留 1 道例题通过
    good_one = copy.deepcopy(base)
    good_one['examples'] = [base['examples'][0]]
    errs, _ = check_lessons.check_lesson_dict(good_one, sources=sources)
    assert_true(not errs, f'1 道例题应零错误通过，实际报错: {errs}')

    # 正向 2：密集课安排 3 道自编标杆例题（含 title / options / origin / source）通过并正确渲染预览
    good_three = copy.deepcopy(base)
    good_three['examples'] = [make_custom_ex(1), make_custom_ex(2, with_opts=True), make_custom_ex(3)]
    errs, _ = check_lessons.check_lesson_dict(good_three, sources=sources)
    assert_true(not errs, f'3 道自编标杆例题应零错误通过，实际报错: {errs}')
    rendered = check_lessons.render_lesson_markdown(good_three, sources=sources)
    assert_true('#### 例题 1：标杆考法示范甲1 （AI 原创）' in rendered, '预览 Markdown 未渲染新例题 title 与来源标记')

    # 负向 1：0 道或超过 6 道例题拦截
    bad_empty = copy.deepcopy(base)
    bad_empty['examples'] = []
    errs, _ = check_lessons.check_lesson_dict(bad_empty, sources=sources)
    assert_true(any('examples 必须是长度为 1–6' in e for e in errs), f'未拦截空 examples: {errs}')

    bad_many = copy.deepcopy(base)
    bad_many['examples'] = [make_custom_ex(i) for i in range(1, 8)]
    errs, _ = check_lessons.check_lesson_dict(bad_many, sources=sources)
    assert_true(any('examples 必须是长度为 1–6' in e for e in errs), f'未拦截 7 道 examples: {errs}')

    # 负向 2：title 带编号、自编例题选项带字母前缀/重复、origin 与 source 冲突、自编题含系统禁用词
    bad_meta = copy.deepcopy(good_three)
    bad_meta['examples'][1]['title'] = '1. 错误编号标题'
    bad_meta['examples'][1]['options'] = ['A. 带前缀项', '重复项', '重复项', '正常项']
    bad_meta['examples'][1]['origin'] = 'sourced'
    bad_meta['examples'][1]['source'] = 'AI 原创'
    bad_meta['examples'][0]['problem'] = '本题用于验证独立能力证据与来源边界。'
    errs, _ = check_lessons.check_lesson_dict(bad_meta, sources=sources)
    assert_true(any('examples[1].title 禁止自带编号' in e for e in errs), f'未拦截 examples.title 自带编号: {errs}')
    assert_true(any('禁止自带选项字母前缀' in e for e in errs), f'未拦截自编例题选项字母前缀: {errs}')
    assert_true(any('完全重复的选项文本' in e for e in errs), f'未拦截例题重复选项: {errs}')
    assert_true(any('sourced 时 source' in e for e in errs), f'未拦截例题 sourced 误标 AI 原创: {errs}')
    assert_true(any('系统内部用语' in e for e in errs), f'未拦截自编例题题干禁用系统词: {errs}')

    # 负向 3：同课例题重复，以及例题与本课 questions[] 撞题防剧透
    bad_dup = copy.deepcopy(good_three)
    bad_dup['examples'][2] = copy.deepcopy(bad_dup['examples'][0])
    errs, _ = check_lessons.check_lesson_dict(bad_dup, sources=sources)
    assert_true(any('与本课其他例题重复' in e for e in errs), f'未拦截同课重复例题: {errs}')

    bad_leak = copy.deepcopy(base)
    q1 = make_new_question(1, kid=base['id'])
    bad_leak['questions'] = [q1, make_new_question(2, kid=base['id'])]
    bad_leak['retest'] = [make_new_question(3, kid=base['id']), make_new_question(4, kid=base['id'])]
    leak_ex = make_custom_ex(9)
    leak_ex['problem'] = q1['stem']
    leak_ex['options'] = list(q1['options'])
    bad_leak['examples'] = [leak_ex]
    errs, _ = check_lessons.check_lesson_dict(bad_leak, sources=sources)
    assert_true(any('撞题' in e for e in errs), f'未拦截例题与课后题撞题: {errs}')


def run_chinese_reading_material_tests(sources):
    """语文专属 reading_material 左栏实战选段字段的正负向校验。"""
    chi_path = check_lessons.LESSONS_DIR / 'chinese' / 'CHI-ANC-001.json'
    if not chi_path.is_file():
        return
    chi_base = json.loads(chi_path.read_text(encoding='utf-8'))
    chi_good = copy.deepcopy(chi_base)
    chi_good['reading_material'] = {
        'tag': '文言传记实战选段',
        'title': '《宋史·范仲淹传》选段',
        'source': '节选自《宋史·范仲淹传》',
        'guide': '先通读左侧选段，再完成右侧实词推断与采点翻译。',
        'paragraphs': [
            '仲淹内刚外和，性至孝。而好施予，置义庄里中，以**赡**族人。',
        ],
        'notes': [
            '义庄：宗族救济贫困族人的公田庄园。',
        ],
    }
    errs, _ = check_lessons.check_lesson_dict(chi_good, sources=sources)
    assert_true(not errs, f'合法语文 reading_material 应零报错通过，实际: {errs}')

    chi_bad = copy.deepcopy(chi_good)
    chi_bad['reading_material'] = {'title': '', 'paragraphs': []}
    errs_bad, _ = check_lessons.check_lesson_dict(chi_bad, sources=sources)
    assert_true(any('reading_material 缺少必填字段: source' in e for e in errs_bad), f'未拦截缺 source: {errs_bad}')
    assert_true(any('reading_material.paragraphs' in e for e in errs_bad), f'未拦截空 paragraphs: {errs_bad}')


def run_distinctions_tests(base, sources):
    """distinctions[] 可选整课易混概念辨析矩阵的正负向单元测试。"""
    # 正向 1：完整字段（含 intro / dimension_label / takeaway 与 KaTeX 公式，3 概念列）
    good_full = copy.deepcopy(base)
    good_full['distinctions'] = [
        {
            'title': '电解质、非电解质与非化合物的核心辨析',
            'intro': '三类对象在选择题中常混在一起考查，判断时必须先确认是不是纯净物中的化合物。',
            'dimension_label': '比较项目',
            'concepts': ['电解质', '非电解质', '单质与混合物'],
            'rows': [
                {
                    'dimension': '物质类别前提',
                    'values': ['纯净物中的化合物', '纯净物中的化合物', '不属于化合物，既不是电解质也不是非电解质'],
                },
                {
                    'dimension': '典型代表',
                    'values': [r'$\mathrm{NaCl}$、$\mathrm{HCl}$、$\mathrm{BaSO_4}$', r'蔗糖、$\mathrm{CO_2}$、$\mathrm{NH_3}$', '铜丝、石墨、盐酸、氨水'],
                },
            ],
            'takeaway': r'先判是不是化合物，再看导电微粒是否源于自身电离；$\mathrm{CO_2}$ 溶于水导电是因为生成了 $\mathrm{H_2CO_3}$。',
        }
    ]
    errs, spans = check_lessons.check_lesson_dict(good_full, sources=sources)
    assert_true(not errs, f'合法完整 distinctions[] 应零错误通过，实际报错: {errs}')
    assert_true(any('distinctions[0].rows[1].values[0]' in s[2] for s in spans), 'distinctions 单元格公式必须提取做 KaTeX 校验')
    assert_true(any('distinctions[0].takeaway' in s[2] for s in spans), 'distinctions.takeaway 公式必须提取做 KaTeX 校验')
    katex_errs = check_lessons.verify_katex_spans([s for s in spans if 'distinctions[0]' in s[2]])
    assert_true(not katex_errs, f'distinctions[] 合法公式应通过 KaTeX 渲染，实际报错: {katex_errs}')
    rendered = check_lessons.render_lesson_markdown(good_full, sources=sources)
    assert_true('#### 易混概念辨析' in rendered and '| 比较项目 | 电解质 | 非电解质 | 单质与混合物 |' in rendered and '> **核心判据**' in rendered, '预览 Markdown 未正确渲染 distinctions[]')

    # 正向 2：极简字段（省略 intro / dimension_label / takeaway，2 概念列）
    good_min = copy.deepcopy(base)
    good_min['distinctions'] = [
        {
            'title': '强电解质与弱电解质辨析',
            'concepts': ['强电解质', '弱电解质'],
            'rows': [
                {'dimension': '电离程度', 'values': ['溶于水部分完全电离', '溶于水部分仅部分电离']},
                {'dimension': '水溶液中微粒', 'values': ['只有水合阴、阳离子', '分子与少量离子共存']},
            ],
        }
    ]
    errs, _ = check_lessons.check_lesson_dict(good_min, sources=sources)
    assert_true(not errs, f'极简 distinctions[] 应零错误通过，实际报错: {errs}')

    # 负向 1：空数组拦截
    bad_empty = copy.deepcopy(base)
    bad_empty['distinctions'] = []
    errs, _ = check_lessons.check_lesson_dict(bad_empty, sources=sources)
    assert_true(any('distinctions 若出现必须是非空数组' in e for e in errs), f'未拦截空 distinctions 数组: {errs}')

    # 负向 2：概念数不足、行数不足、列数不对齐、未定义字段、标题带编号
    bad_shape = copy.deepcopy(base)
    bad_shape['distinctions'] = [
        {
            'title': '1. 错误辨析',
            'concepts': ['只有一个概念'],
            'rows': [{'dimension': '维度甲', 'values': ['值一', '多余列'], 'extra': 1}],
            'unknown_key': 'x',
        }
    ]
    errs, _ = check_lessons.check_lesson_dict(bad_shape, sources=sources)
    assert_true(any('含未定义字段' in e for e in errs), f'未拦截 distinctions 未定义字段: {errs}')
    assert_true(any('禁止自带编号' in e for e in errs), f'未拦截 distinctions.title 自带编号: {errs}')
    assert_true(any('concepts 必须是长度至少为 2' in e for e in errs), f'未拦截 concepts 少于 2 个: {errs}')
    assert_true(any('rows 必须是长度至少为 2' in e for e in errs), f'未拦截 rows 少于 2 行: {errs}')

    bad_align = copy.deepcopy(good_min)
    bad_align['distinctions'][0]['rows'][0]['values'] = ['只给了一列']
    errs, _ = check_lessons.check_lesson_dict(bad_align, sources=sources)
    assert_true(any('必须与 concepts 数量' in e for e in errs), f'未拦截 values 与 concepts 列数不对齐: {errs}')

    # 负向 3：禁用词与未闭合公式同样在 distinctions 生效
    bad_text = copy.deepcopy(good_min)
    bad_text['distinctions'][0]['takeaway'] = '记住这张表直接秒杀选择题！公式 $H_2O 未闭合。'
    errs, _ = check_lessons.check_lesson_dict(bad_text, sources=sources)
    assert_true(any('营销口号' in e for e in errs), f'未拦截 distinctions 中禁用营销词: {errs}')
    assert_true(any('感叹号' in e for e in errs), f'未拦截 distinctions 中感叹号: {errs}')
    assert_true(any('未闭合的公式定界符' in e for e in errs), f'未拦截 distinctions 未闭合公式: {errs}')


def run_section_markdown_tests(base, sources):
    """sections[].body 轻量结构化排布（成对 **重点** / #### / - / >）正负向检查。"""
    # 44. 正向测试：sections[].body 中允许单行、45 字以内的成对 **重点** 以及 #### / - / > 排布
    good = copy.deepcopy(base)
    good['sections'][0]['body'] = (
        good['sections'][0]['body']
        + '\n\n#### 关键推导拆解\n\n'
        + '- **第一步**：先确认物质组成是否单一。\n'
        + '- **第二步**：再根据是否生成新物质作出判断。\n\n'
        + '> **边界留意**：只发生状态变化而不生成新物质的过程属于物理变化。'
    )
    errs, _ = check_lessons.check_lesson_dict(good, sources=sources)
    assert_true(not errs, f'合法 sections[].body 结构化排布应零错误通过，实际报错: {errs}')

    # 45. 负向测试：sections[].body 中未闭合 ** 或超过 45 字的整段加粗必须拦截
    bad_unclosed = copy.deepcopy(base)
    bad_unclosed['sections'][0]['body'] += '\n\n这里出现了一个**未闭合星号。'
    errs, _ = check_lessons.check_lesson_dict(bad_unclosed, sources=sources)
    assert_true(any('Markdown 星号 **' in e for e in errs), f'未拦截 sections[].body 未闭合 **: {errs}')

    bad_long = copy.deepcopy(base)
    bad_long['sections'][0]['body'] += '\n\n**' + '这段加粗文字刻意超过四十五个汉字上限，用来验证绝不能把整段推导通篇加粗导致视觉完全失去扫描锚点与阅读层次' + '**。'
    errs, _ = check_lessons.check_lesson_dict(bad_long, sources=sources)
    assert_true(any('Markdown 星号 **' in e for e in errs), f'未拦截 sections[].body 过长加粗 **: {errs}')


def run_practice_v2_tests(base, sources, make_new_question):
    """practice_version='v2' 多考点标签与防超纲静态门禁正负向测试。"""
    base_kid = base['id']

    def make_v2_lesson():
        d = copy.deepcopy(base)
        d['practice'] = []
        d['practice_guides'] = []
        d['practice_version'] = 'v2'
        q1 = make_new_question(1, kid=base_kid)
        q2 = make_new_question(2, kid=base_kid)
        r1 = make_new_question(3, kid=base_kid)
        r2 = make_new_question(4, kid=base_kid)
        for q in (q1, q2, r1, r2):
            q['knowledge_ids'] = [base_kid]
        d['questions'] = [q1, q2]
        d['retest'] = [r1, r2]
        return d

    # 38. 正向测试：合法 v2 课程（所有 knowledge_ids 均 <= 本课排位）零错误通过并渲染版本标记
    good_v2 = make_v2_lesson()
    errs, _ = check_lessons.check_lesson_dict(good_v2, sources=sources)
    assert_true(not errs, f'合法 practice_version="v2" 课程应零错误通过，实际报错: {errs}')
    rendered_v2 = check_lessons.render_lesson_markdown(good_v2, sources=sources)
    assert_true('**习题版本**：v2（多考点零超纲）' in rendered_v2, '预览 Markdown 未渲染 v2 习题版本标记')

    # 39. 负向测试：非法 practice_version 枚举值被拦截
    bad_ver = make_v2_lesson()
    bad_ver['practice_version'] = 'v9'
    errs, _ = check_lessons.check_lesson_dict(bad_ver, sources=sources)
    assert_true(any('practice_version' in e for e in errs), f'未拦截非法 practice_version: {errs}')

    # 40. 负向测试：v2 课程题目缺 knowledge_ids 被拦截
    bad_missing = make_v2_lesson()
    del bad_missing['questions'][0]['knowledge_ids']
    errs, _ = check_lessons.check_lesson_dict(bad_missing, sources=sources)
    assert_true(any('必须提供 knowledge_ids' in e for e in errs), f'未拦截 v2 缺失 knowledge_ids: {errs}')

    # 41. 负向测试：knowledge_ids 含无效知识点或缺少本课 id 被拦截
    bad_invalid = make_v2_lesson()
    bad_invalid['questions'][0]['knowledge_ids'] = ['CHEM-NOT-EXIST']
    errs, _ = check_lessons.check_lesson_dict(bad_invalid, sources=sources)
    assert_true(any('无效知识点' in e for e in errs), f'未拦截无效知识点: {errs}')
    assert_true(any('必须包含本课 id' in e for e in errs), f'未拦截缺少本课 id: {errs}')

    # 42. 负向测试：v2 课程题目超前考查未学知识点（如 CHEM-BASE-0001 考 CHEM-ORGC-0006）必须被拦截
    bad_future = make_v2_lesson()
    bad_future['questions'][0]['knowledge_ids'] = [base_kid, 'CHEM-ORGC-0006']
    errs, _ = check_lessons.check_lesson_dict(bad_future, sources=sources)
    assert_true(any('超前考查未学知识点' in e for e in errs), f'未拦截超前考查未学知识点: {errs}')

    # 43. 正向测试：静态编排跨点综合池 content/lessons/routed/*.json 零错误通过
    routed_qs, routed_errs, routed_spans = check_lessons.check_routed_files(sources=sources)
    assert_true(not routed_errs, f'routed/*.json 校验应零错误通过，实际报错: {routed_errs}')
    assert_true(len(routed_qs) >= 30, f'期望至少 30 道跨点综合迁移题，实际 {len(routed_qs)}')
    routed_katex_errs = check_lessons.verify_katex_spans(routed_spans)
    assert_true(not routed_katex_errs, f'routed/*.json KaTeX 应全部通过，实际报错: {routed_katex_errs}')


def run_tips_tests(base, sources):
    """tips[] 可选实用技巧与速查字段的正负向单元测试。"""
    # 33. 正向测试：合法 tips[]（含 KaTeX 公式）通过校验并在预览 Markdown 中渲染
    good = copy.deepcopy(base)
    good['tips'] = [
        {
            'title': '速度单位快捷换算',
            'body': r'把 $\mathrm{km/h}$ 换算为 $\mathrm{m/s}$ 可直接除以 $3.6$，因为 $1\,\mathrm{km/h} = \frac{1000\,\mathrm{m}}{3600\,\mathrm{s}} = \frac{1}{3.6}\,\mathrm{m/s}$；常见对应值为 $36\leftrightarrow 10$、$72\leftrightarrow 20$、$108\leftrightarrow 30$。',
        }
    ]
    errs, spans = check_lessons.check_lesson_dict(good, sources=sources)
    assert_true(not errs, f'合法 tips[] 应零错误通过，实际报错: {errs}')
    assert_true(any('tips[0].body' in s[2] for s in spans), 'tips[0].body 中的公式必须被提取做 KaTeX 校验')
    katex_errs = check_lessons.verify_katex_spans([s for s in spans if 'tips[0]' in s[2]])
    assert_true(not katex_errs, f'tips[] 合法公式应通过 KaTeX 渲染，实际报错: {katex_errs}')
    rendered = check_lessons.render_lesson_markdown(good, sources=sources)
    assert_true('#### 4.3 实用技巧与速查' in rendered and '速度单位快捷换算' in rendered, '预览 Markdown 未渲染 tips[]')

    # 34. 负向测试：空数组与超过 4 条均被拦截
    bad_empty = copy.deepcopy(base)
    bad_empty['tips'] = []
    errs, _ = check_lessons.check_lesson_dict(bad_empty, sources=sources)
    assert_true(any('tips 若出现必须是长度为 1–4' in e for e in errs), f'未拦截空 tips 数组: {errs}')

    bad_too_many = copy.deepcopy(base)
    bad_too_many['tips'] = [{'title': f'技巧甲{i}', 'body': '用守恒关系直接消去中间量即可。'} for i in range(5)]
    errs, _ = check_lessons.check_lesson_dict(bad_too_many, sources=sources)
    assert_true(any('tips 若出现必须是长度为 1–4' in e for e in errs), f'未拦截超过 4 条的 tips: {errs}')

    # 35. 负向测试：未定义字段与自带编号标题被拦截
    bad_shape = copy.deepcopy(base)
    bad_shape['tips'] = [{'title': '1. 快捷换算', 'body': '直接除以 3.6 即可。', 'extra': 1}]
    errs, _ = check_lessons.check_lesson_dict(bad_shape, sources=sources)
    assert_true(any('含未定义字段' in e for e in errs), f'未拦截 tips 未定义字段: {errs}')
    assert_true(any('禁止自带编号' in e for e in errs), f'未拦截 tips.title 自带编号: {errs}')

    # 36. 负向测试：tips 内容同样受禁用营销词与感叹号约束
    bad_words = copy.deepcopy(base)
    bad_words['tips'] = [{'title': '速判技巧', 'body': '用这招直接秒杀选择题！'}]
    errs, _ = check_lessons.check_lesson_dict(bad_words, sources=sources)
    assert_true(any('营销口号' in e for e in errs), f'未拦截 tips 中禁用营销词: {errs}')
    assert_true(any('感叹号' in e for e in errs), f'未拦截 tips 中感叹号: {errs}')

    # 37. 负向测试：tips 含未闭合公式报错
    bad_math = copy.deepcopy(base)
    bad_math['tips'] = [{'title': '公式速记', 'body': '注意公式 $v = v_0 + at 未闭合。'}]
    errs, _ = check_lessons.check_lesson_dict(bad_math, sources=sources)
    assert_true(any('未闭合的公式定界符' in e for e in errs), f'未拦截 tips 未闭合公式: {errs}')


def run_estimated_minutes_tests(base, sources):
    """estimated_minutes 顶层必填整数（15–50、末位 0 或 5）的正负向单元测试。"""
    # 28. 负向测试：缺失 estimated_minutes 报错
    bad = copy.deepcopy(base)
    bad.pop('estimated_minutes', None)
    errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
    assert_true(any('缺少顶层必填字段: estimated_minutes' in e for e in errs), f'未拦截缺失 estimated_minutes: {errs}')

    # 29. 负向测试：非整数 / 布尔值 / 字符串 / 小数 / None 报错
    for val in (True, False, 25.0, 25.5, '25', None):
        bad = copy.deepcopy(base)
        bad['estimated_minutes'] = val
        errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
        assert_true(any('estimated_minutes 必须是整数' in e for e in errs), f'未拦截非法类型 {val!r}: {errs}')

    # 30. 负向测试：超出 15–50 范围报错
    for val in (10, 55, 0, -5):
        bad = copy.deepcopy(base)
        bad['estimated_minutes'] = val
        errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
        assert_true(any('estimated_minutes 必须是 15–50' in e for e in errs), f'未拦截越界值 {val!r}: {errs}')

    # 31. 负向测试：非 5 的倍数报错
    for val in (23, 17, 48):
        bad = copy.deepcopy(base)
        bad['estimated_minutes'] = val
        errs, _ = check_lessons.check_lesson_dict(bad, sources=sources)
        assert_true(any('estimated_minutes 必须是 15–50' in e for e in errs), f'未拦截非 5 倍数值 {val!r}: {errs}')

    # 32. 正向测试：合法边界值（15 / 30 / 50）零错误通过
    for val in (15, 30, 50):
        good = copy.deepcopy(base)
        good['estimated_minutes'] = val
        errs, _ = check_lessons.check_lesson_dict(good, sources=sources)
        assert_true(not errs, f'合法 estimated_minutes={val} 应当零错误通过，实际报错: {errs}')


def run_anti_drift_clone_and_pattern_tests(base, sources, make_new_question):
    """防出题漂移门禁：pattern 母型标签校验与去重、题干骨架相似度与换皮克隆拦截正负向测试。"""
    base_kid = base['id']

    def make_pair_lesson(q_list, r_list):
        d = copy.deepcopy(base)
        d['practice'] = []
        d['practice_guides'] = []
        d['questions'] = q_list
        d['retest'] = r_list
        return d

    # 1. 骨架提取与相似度工具函数单测
    clone_a = '已知集合 $A = \\{x \\in \\mathbb{R} \\mid ax^2 - 4x + 2 = 0\\}$ 中仅含有 $1$ 个元素，则实数 $a$ 的所有可能取值构成的集合为 ______。'
    clone_b = '已知集合 $A = \\{x \\in \\mathbb{R} \\mid (m - 1)x^2 - 6x + 3 = 0\\}$ 中仅含有 $1$ 个元素，则实数 $m$ 的所有可能取值构成的集合为 ______。'
    diff_c = '设全集 $U = \\{1, 2, 3, 4, 5, 6, 7\\}$，在所有子集中，元素之和为偶数的子集共有 ______ 个。'
    assert_true(check_lessons.skeleton_similarity(clone_a, clone_b) >= 0.85, '换参数换数字克隆应测出高骨架相似度')
    assert_true(check_lessons.skeleton_similarity(clone_a, diff_c) < 0.45, '不同母型题干骨架相似度应较低')

    # 2. 正向测试：合法且互不重复的 pattern（含中英文标签）零报错通过
    q1 = make_new_question(1, kid=base_kid)
    q2 = make_new_question(2, kid=base_kid)
    r1 = make_new_question(3, kid=base_kid)
    r2 = make_new_question(4, kid=base_kid)
    q1['pattern'] = 'dispersion-classification'
    q2['pattern'] = 'ionic-reaction-precipitate'
    r1['pattern'] = 'dialysis-size-coagulation'
    r2['pattern'] = '双量词顺序对抗'
    errs, _ = check_lessons.check_lesson_dict(make_pair_lesson([q1, q2], [r1, r2]), sources=sources)
    assert_true(not errs, f'合法且不重复的 pattern 应零错误通过，实际报错: {errs}')

    # 3. 负向测试：pattern 为空、过短(<2)、过长(>48)、含禁用词均被拦截
    bad_pat = make_pair_lesson([copy.deepcopy(q1), copy.deepcopy(q2)], [copy.deepcopy(r1), copy.deepcopy(r2)])
    bad_pat['questions'][0]['pattern'] = '   '
    bad_pat['questions'][1]['pattern'] = 'a'
    bad_pat['retest'][0]['pattern'] = '超长母型标签' * 10
    bad_pat['retest'][1]['pattern'] = '秒杀套路母型'
    errs, _ = check_lessons.check_lesson_dict(bad_pat, sources=sources)
    assert_true(any('pattern 若出现必须为 2–48 字的非空' in e for e in errs), f'未拦截空 pattern: {errs}')
    assert_true(any('pattern 长度须在 2–48 字之间' in e for e in errs), f'未拦截过短/过长 pattern: {errs}')
    assert_true(any('营销口号' in e for e in errs), f'未拦截 pattern 含禁用词: {errs}')

    # 4. 负向与边界测试：硬门禁 1 — retest[] 相邻 3 题窗口防连发 + 同课同一母型总频次上限（最多 2 次）
    bad_dup_retest = make_pair_lesson([copy.deepcopy(q1), copy.deepcopy(q2)], [copy.deepcopy(r1), copy.deepcopy(r2)])
    bad_dup_retest['retest'][1]['pattern'] = '  DIALYSIS-SIZE-COAGULATION  '
    errs, _ = check_lessons.check_lesson_dict(bad_dup_retest, sources=sources)
    assert_true(any('局部窗口防连发门禁' in e for e in errs), f'未拦截 retest[] 相邻窗口连发 pattern: {errs}')

    # 允许跨题型/视角在 retest[] 中对正课核心母型温和复用 1 次（总计 2 次）
    ok_reuse_once = make_pair_lesson([copy.deepcopy(q1), copy.deepcopy(q2)], [copy.deepcopy(r1), copy.deepcopy(r2)])
    ok_reuse_once['retest'][0]['pattern'] = 'DISPERSION-CLASSIFICATION'
    errs, _ = check_lessons.check_lesson_dict(ok_reuse_once, sources=sources)
    assert_true(not any('母型' in e for e in errs), f'同课核心母型温和复用至 2 次应允许通过，实际报错: {errs}')

    # 同一母型在同课累计达 3 次（即使隔开超过 3 题窗口）仍须硬拦截
    r3 = make_new_question(5, kid=base_kid)
    r4 = make_new_question(6, kid=base_kid)
    r5 = make_new_question(7, kid=base_kid)
    r3['pattern'] = 'alpha-pattern'
    r4['pattern'] = 'beta-pattern'
    r5['pattern'] = 'dispersion-classification'
    bad_over_cap = make_pair_lesson(
        [copy.deepcopy(q1), copy.deepcopy(q2)],
        [copy.deepcopy(ok_reuse_once['retest'][0]), copy.deepcopy(r2), r3, r4, r5],
    )
    errs, _ = check_lessons.check_lesson_dict(bad_over_cap, sources=sources)
    assert_true(any('母型复频门禁' in e for e in errs), f'未拦截同课同一 pattern 超出 2 次上限: {errs}')

    # 5. 负向测试：硬门禁 2 — 同课 AI 原创题换数字/换字母克隆被硬拦截
    bad_clone = make_pair_lesson([copy.deepcopy(q1), copy.deepcopy(q2)], [copy.deepcopy(r1), copy.deepcopy(r2)])
    bad_clone['questions'][0]['stem'] = clone_a
    bad_clone['retest'][0]['stem'] = clone_b
    errs, _ = check_lessons.check_lesson_dict(bad_clone, sources=sources)
    assert_true(any('同课 AI 原创题换皮克隆门禁' in e for e in errs), f'未拦截同课 AI 原创换皮克隆: {errs}')

    # 6. 正向隔离测试：origin == "sourced" 真题绝不被克隆门禁误杀；短骨架公式对照（<28）绝不误杀
    sourced_ok = make_pair_lesson([copy.deepcopy(q1), copy.deepcopy(q2)], [copy.deepcopy(r1), copy.deepcopy(r2)])
    sourced_ok['questions'][0]['stem'] = clone_a
    sourced_ok['retest'][0]['stem'] = clone_b
    sourced_ok['retest'][0]['origin'] = 'sourced'
    sourced_ok['retest'][0]['source'] = '2024 新高考Ⅰ卷'
    errs, _ = check_lessons.check_lesson_dict(sourced_ok, sources=sources)
    assert_true(not any('换皮克隆门禁' in e for e in errs), f'sourced 真题绝不能被克隆门禁误杀: {errs}')

    short_contrast_ok = make_pair_lesson([copy.deepcopy(q1), copy.deepcopy(q2)], [copy.deepcopy(r1), copy.deepcopy(r2)])
    short_contrast_ok['questions'][0]['stem'] = '已知实数 $x > 0$，则代数式 $x + \\frac{16}{x}$ 的最小值为（　　）'
    short_contrast_ok['questions'][1]['stem'] = '已知实数 $x < 0$，则代数式 $x + \\frac{9}{x}$ 的最大值为（　　）'
    errs, _ = check_lessons.check_lesson_dict(short_contrast_ok, sources=sources)
    assert_true(not any('换皮克隆门禁' in e for e in errs), f'短骨架符号正负对照题不应被误杀: {errs}')


def run_math_formatting_guard_tests(base, sources, make_new_question):
    """docs/26 §2.1 四分法：\\begin{cases} 学科与语义守卫、行内多行块、漏反斜杠与选项换行单测。"""
    # 1. 负向：化学滥用 \begin{cases} 装反应式/中文标注/顺次计算均拦截
    bad_chem = copy.deepcopy(base)
    bad_chem['examples'][0]['steps'][0]['body'] = (
        '核对化合价升降：\n'
        '$$\\begin{cases} \\text{反应Ⅰ：} \\mathrm{Cl}: +5 \\to +4 \\\\ \\text{反应Ⅱ：} \\mathrm{S}: +4 \\to +6 \\end{cases}$$'
    )
    errs, _ = check_lessons.check_lesson_dict(bad_chem, sources=sources)
    assert_true(any('化学禁止用 \\begin{cases}' in e for e in errs), f'未拦截化学滥用 cases: {errs}')

    # 2. 正向：化学改用 \begin{aligned} 与 \begin{gathered} 零报错通过
    good_chem = copy.deepcopy(base)
    good_chem['examples'][0]['steps'][0]['body'] = (
        '依次换算物质的量：\n'
        '$$\\begin{aligned} n(\\mathrm{CuSO_4}) &= 0.10\\,\\mathrm{mol} \\\\ n(\\mathrm{H_2O}) &= 0.30\\,\\mathrm{mol} \\end{aligned}$$\n'
        '电离方程式如下：\n'
        '$$\\begin{gathered} \\mathrm{NaHSO_4(\\text{熔融}) = Na^+ + HSO_4^-} \\\\ \\mathrm{NaHCO_3(\\text{水溶液}) = Na^+ + HCO_3^-} \\end{gathered}$$'
    )
    errs, spans = check_lessons.check_lesson_dict(good_chem, sources=sources)
    assert_true(not errs, f'化学合法 aligned/gathered 应通过，实际: {errs}')
    assert_true(not check_lessons.verify_katex_spans(spans), '化学 aligned/gathered 应通过 KaTeX 渲染')

    # 3. 负向：生物彻底禁止 \begin{cases}
    bio_errs = []
    bio_text = '$$\\begin{cases} a = 1 \\\\ b = 2 \\end{cases}$$'
    _, bio_spans = check_lessons.extract_math_spans(bio_text, 'bio.step', bio_errs)
    check_lessons.check_math_formatting('biology', bio_text, bio_spans, 'bio.step', bio_errs)
    assert_true(any('biology 学科禁止使用 \\begin{cases}' in e for e in bio_errs), f'未拦截生物 cases: {bio_errs}')

    # 4. 负向：数学取并集花括号、长中文花括号、行内 cases、漏反斜杠、选择题选项挤同行均拦截
    m_union_errs = []
    m_union = '$$\\begin{cases} A = \\varnothing: m \\le 1 \\\\ A \\ne \\varnothing: 1 < m \\le 2 \\end{cases} \\xrightarrow{\\text{取并集}} m \\le 2$$'
    _, s1 = check_lessons.extract_math_spans(m_union, 'm.union', m_union_errs)
    check_lessons.check_math_formatting('math', m_union, s1, 'm.union', m_union_errs)
    assert_true(any('分类讨论取并集禁止使用' in e for e in m_union_errs), f'未拦截数学取并集 cases: {m_union_errs}')

    m_inline_errs = []
    m_inline = '联立 $\\begin{cases} x > 0 \\\\ x < 2 \\end{cases}$ 得结果。'
    _, s2 = check_lessons.extract_math_spans(m_inline, 'm.inline', m_inline_errs)
    check_lessons.check_math_formatting('math', m_inline, s2, 'm.inline', m_inline_errs)
    assert_true(any('禁止塞在行内' in e for e in m_inline_errs), f'未拦截行内 cases: {m_inline_errs}')

    bs_errs = []
    bs_txt = '溶液含 $mathrm{CO_2}$ 且直径为 $1sim 100\\text{ nm}$。'
    _, s3 = check_lessons.extract_math_spans(bs_txt, 'chem.bs', bs_errs)
    check_lessons.check_math_formatting('chemistry', bs_txt, s3, 'chem.bs', bs_errs)
    assert_true(any('漏写反斜杠' in e for e in bs_errs), f'未拦截漏反斜杠命令: {bs_errs}')

    mcq_errs = []
    mcq_txt = 'A 项把物质类别判断完全颠倒，错误；B 项符合电解质定义，正确。'
    check_lessons.check_math_formatting('chemistry', mcq_txt, [], 'q.analysis[0]', mcq_errs, check_mcq_lines=True)
    assert_true(any('挤在同一行' in e for e in mcq_errs), f'未拦截选择题选项挤同行: {mcq_errs}')

    # 5. 正向：数学标准联立不等式组与物理守恒方程组正常通过
    ok_math_errs = []
    ok_math = '$$\\begin{cases} m > 1 \\\\ 2m - 1 \\le 4 \\end{cases}$$'
    _, s4 = check_lessons.extract_math_spans(ok_math, 'm.ok', ok_math_errs)
    check_lessons.check_math_formatting('math', ok_math, s4, 'm.ok', ok_math_errs)
    assert_true(not ok_math_errs, f'数学标准联立不等式组不应报错: {ok_math_errs}')

    ok_phy_errs = []
    ok_phy = '$$\\begin{cases} m_1 v_1 + m_2 v_2 = 0 \\\\ \\frac{1}{2}m_1 v_1^2 + \\frac{1}{2}m_2 v_2^2 = E_p \\end{cases}$$'
    _, s5 = check_lessons.extract_math_spans(ok_phy, 'p.ok', ok_phy_errs)
    check_lessons.check_math_formatting('physics', ok_phy, s5, 'p.ok', ok_phy_errs)
    assert_true(not ok_phy_errs, f'物理守恒联立方程组不应报错: {ok_phy_errs}')


def run_exam_style_and_ratchet_tests(base, sources, make_new_question):
    """is_verbatim 修复、规则 A/B 升级、双向来源白名单及 --audit-style 高信噪比风格预警正负向测试。"""
    base_kid = base['id']

    def make_lesson_with(q_override, r_override=None):
        d = copy.deepcopy(base)
        d['practice'] = []
        d['practice_guides'] = []
        q1 = make_new_question(1, kid=base_kid)
        q2 = make_new_question(2, kid=base_kid)
        r1 = make_new_question(3, kid=base_kid)
        r2 = make_new_question(4, kid=base_kid)
        q1.update(q_override)
        if r_override:
            r1.update(r_override)
        d['questions'] = [q1, q2]
        d['retest'] = [r1, r2]
        return d

    long_sentence = (
        '某实验小组在室温常压条件下连续称取多份不同浓度的氯化钠与碳酸钠混合水溶液并依次进行过滤蒸发结晶与焰色试验测定以记录析出晶体质量随温度升高的连续变化规律并且进一步比较两组平行样品的相对误差大小从而确定最终实验结论'
    )

    # 1. is_verbatim 修复：original 超长题干 / 超长选项 / 选项行内 cases 必须拦截；sourced 真题放行
    bad_long_stem = make_lesson_with({'stem': long_sentence})
    errs, _ = check_lessons.check_lesson_dict(bad_long_stem, sources=sources)
    assert_true(any('超过防病句上限' in e for e in errs), f'未拦截 original 超长题干: {errs}')

    bad_long_opt = make_lesson_with({'options': [long_sentence, '乙']})
    errs, _ = check_lessons.check_lesson_dict(bad_long_opt, sources=sources)
    assert_true(any('超过防病句上限' in e for e in errs), f'未拦截 original 超长选项: {errs}')

    bad_inline_opt = make_lesson_with({'options': ['联立 $\\begin{cases} a=1 \\\\ b=2 \\end{cases}$', '乙']})
    errs, _ = check_lessons.check_lesson_dict(bad_inline_opt, sources=sources)
    assert_true(any('禁止塞在行内' in e for e in errs), f'未拦截 original 选项行内 cases: {errs}')

    ok_sourced_long = make_lesson_with({
        'origin': 'sourced',
        'source': '2024 福建高考化学卷',
        'stem': long_sentence,
        'options': [long_sentence, '乙'],
    })
    errs, _ = check_lessons.check_lesson_dict(ok_sourced_long, sources=sources)
    assert_true(not any('超过防病句上限' in e for e in errs), f'sourced 真题长题干/选项不应被误杀: {errs}')

    # 2. 规则 A 升级：original 中文后括号复述与 options[] 括号复述必须拦截；正常条件限定与 sourced 放行
    bad_rule_a_stem = make_lesson_with({'stem': '求不等式恒成立的充要条件（即实数 $a$ 的取值范围）。'})
    errs, _ = check_lessons.check_lesson_dict(bad_rule_a_stem, sources=sources)
    assert_true(any('规则A' in e and '.stem' in e for e in errs), f'未拦截 original 题干中文后括号复述: {errs}')

    bad_rule_a_opt = make_lesson_with({'options': ['测量值偏小（即误差达到 $20\\%$）', '测量值偏大']})
    errs, _ = check_lessons.check_lesson_dict(bad_rule_a_opt, sources=sources)
    assert_true(any('规则A' in e and '.options[0]' in e for e in errs), f'未拦截 original 选项括号复述: {errs}')

    ok_normal_paren = make_lesson_with({
        'stem': '已知溶液中含溶质质量分数为 $10\\%$（其中温度保持 $25\\,^{\\circ}\\mathrm{C}$），判断其性质。',
        'options': ['浓度不变（单位 $\\mathrm{mol/L}$）', '浓度增大'],
    })
    errs, _ = check_lessons.check_lesson_dict(ok_normal_paren, sources=sources)
    assert_true(not any('规则A' in e for e in errs), f'正常条件/单位括号不应被规则 A 误杀: {errs}')

    ok_sourced_rule_a = make_lesson_with({
        'origin': 'sourced',
        'source': '2024 福建质检',
        'stem': '求不等式恒成立的充要条件（即实数 $a$ 的取值范围）。',
        'options': ['测量值偏小（即误差达到 $20\\%$）', '测量值偏大'],
    })
    errs, _ = check_lessons.check_lesson_dict(ok_sourced_rule_a, sources=sources)
    assert_true(not any('规则A' in e for e in errs), f'sourced 真题不应被规则 A 误杀: {errs}')

    # 3. 规则 B 升级：题干直接剧透标准解题方法名拦截；反证法首步概念题与实验操作描述放行
    for spoiler_stem in (
        '运用德摩根律证明集合恒等式成立。',
        '请利用配方法求该二次函数的最小值。',
        '用反证法证明两个方程中至少有一个有实数根。',
    ):
        bad_b = make_lesson_with({'stem': spoiler_stem})
        errs, _ = check_lessons.check_lesson_dict(bad_b, sources=sources)
        assert_true(any('规则B' in e and '标准解题方法名' in e for e in errs), f'未拦截方法名剧透 {spoiler_stem!r}: {errs}')

    ok_proof_step = make_lesson_with({
        'stem': '用反证法证明“若 $xy = 0$，则 $x = 0$ 或 $y = 0$”时，第一步应作出的假设是（　　）',
    })
    errs, _ = check_lessons.check_lesson_dict(ok_proof_step, sources=sources)
    assert_true(not any('标准解题方法名' in e for e in errs), f'反证法第一步假设概念题不应被误杀: {errs}')

    ok_exp_method = make_lesson_with({
        'stem': '在探究影响反应速率因素的实验中，实验小组采用控制变量法，先固定溶液浓度再改变温度。',
    })
    errs, _ = check_lessons.check_lesson_dict(ok_exp_method, sources=sources)
    assert_true(not any('标准解题方法名' in e for e in errs), f'实验情境“采用控制变量法”不应被误杀: {errs}')

    for student_diag_stem in (
        '某同学利用配方法对代数式变形如下，指出该解法中出现错误的第一步。',
        '小明用反证法尝试证明该命题，其推导过程中存在逻辑漏洞的环节是（　　）',
    ):
        ok_diag = make_lesson_with({'stem': student_diag_stem})
        errs, _ = check_lessons.check_lesson_dict(ok_diag, sources=sources)
        assert_true(not any('标准解题方法名' in e for e in errs), f'诊断某同学解法叙述不应被误杀 {student_diag_stem!r}: {errs}')

    bad_diag_plus_spoiler = make_lesson_with({
        'stem': '某同学利用配方法变形出现错误；请运用德摩根律直接完成本题证明。',
    })
    errs, _ = check_lessons.check_lesson_dict(bad_diag_plus_spoiler, sources=sources)
    assert_true(any('标准解题方法名' in e for e in errs), f'前句为某同学叙述但后句仍直接剧透方法名时必须拦截: {errs}')

    # 4. 双向来源诚实受控白名单：允许「AI 原创（经典题型改编）」，禁止 original 冒充真题或 sourced 写改编
    ok_adapted = make_lesson_with({'origin': 'original', 'source': 'AI 原创（经典题型改编）'})
    errs, _ = check_lessons.check_lesson_dict(ok_adapted, sources=sources)
    assert_true(not errs, f'original 标「AI 原创（经典题型改编）」应放行，实际报错: {errs}')

    bad_fake_sourced = make_lesson_with({'origin': 'original', 'source': '2024 新高考Ⅰ卷'})
    errs, _ = check_lessons.check_lesson_dict(bad_fake_sourced, sources=sources)
    assert_true(any('origin 为 original 时 source' in e for e in errs), f'未拦截 original 冒充真题来源: {errs}')

    bad_sourced_adapted = make_lesson_with({'origin': 'sourced', 'source': 'AI 原创（经典题型改编）'})
    errs, _ = check_lessons.check_lesson_dict(bad_sourced_adapted, sources=sources)
    assert_true(any('origin 为 sourced 时 source' in e for e in errs), f'未拦截 sourced 误写经典改编: {errs}')

    # 5. --audit-style 高信噪比风格预警：精准命中 4 类反模式，不阻断构建，且不误报标准中文前置「当且仅当…时」
    style_bad = make_lesson_with(
        {
            'stem': (
                '赛后四人各作了一条陈述：\n'
                '乙：“获奖的不是甲，或者是丙。”\n'
                '证明：对任意两个集合 $A, B$，都有 $A \\triangle B = \\varnothing$ 当且仅当 $A = B$。'
            ),
            'analysis': [
                '该式为真当且仅当两变量满足约束。',
                '结合条件即可完成推演。',
            ],
        }
    )
    errs, _ = check_lessons.check_lesson_dict(style_bad, sources=sources)
    assert_true(not errs, f'风格预警项不应阻断主门禁构建，实际报错: {errs}')
    warns = check_lessons.audit_lesson_style(style_bad)
    hit_rules = {w['rule'] for w in warns}
    for expected_rule in ('mid_iff_douyou', 'mid_iff_no_shi', 'neg_or_quote', 'awkward_calque'):
        assert_true(expected_rule in hit_rules, f'audit_lesson_style 未检出 {expected_rule}: {warns}')

    style_good = make_lesson_with(
        {
            'stem': (
                '赛后四人各说了一句话：乙：“获奖的是丙或丁。”\n'
                '当且仅当 $R_0$ 两端的输出电压 $U_{\\text{出}}$ 达到或超过固定阈值电压 $U_{\\text{阈}}$ 时，报警器发出警报。'
            ),
            'analysis': [
                '当且仅当两个集合同时为空集时，它们的并集才为空集；当且仅当 $a = b$ 时等号成立。',
                '逐项检验即可锁定唯一答案。',
            ],
        }
    )
    warns_good = check_lessons.audit_lesson_style(style_good)
    assert_true(not warns_good, f'标准中文前置“当且仅当…时”与自然台词不应触发风格预警: {warns_good}')

    # 6. 回归补测（#23 Bug 1 & Bug 2）：
    #    - “同时/此时”不得吞掉 mid_iff_no_shi 预警；
    #    - 长公式不得穿透 mid_iff_douyou 的 40 字窗口；
    #    - 同字段不同小问分别踩 mid_iff_douyou 与 mid_iff_no_shi 均须检出（不跨句短路）
    style_edge = make_lesson_with(
        {
            'stem': (
                '（1）证明：对任意两个集合 $A, B \\subseteq \\mathbb{R}$，都有 '
                '$(A \\cap \\complement_{\\mathbb{R}} B) \\cup (\\complement_{\\mathbb{R}} A \\cap B) = \\varnothing$ 当且仅当 $A = B$。\n'
                '（2）对任意实数 $x$，有 $f(x) = 0$ 当且仅当 $x = 0$，此时 $g(x) = 1$。'
            ),
            'analysis': [
                '两个集合的并集为空集，当且仅当这两个集合同时为空集。',
                '结合集合包含定义即可得出结论。',
            ],
        }
    )
    warns_edge = check_lessons.audit_lesson_style(style_edge)
    stem_edge_rules = {w['rule'] for w in warns_edge if '.stem' in w['field']}
    ana_edge_rules = {w['rule'] for w in warns_edge if '.analysis[0]' in w['field']}
    assert_true(
        'mid_iff_douyou' in stem_edge_rules and 'mid_iff_no_shi' in stem_edge_rules,
        f'长公式穿透都有…当且仅当 或 跨小问 mid_iff_no_shi 存在漏报: {warns_edge}',
    )
    assert_true(
        'mid_iff_no_shi' in ana_edge_rules,
        f'含“同时”的原 P08 解析句必须被 mid_iff_no_shi 检出: {warns_edge}',
    )


if __name__ == '__main__':
    sys.exit(run_tests())
