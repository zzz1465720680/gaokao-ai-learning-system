#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""review_briefs_v2.py — 靶向复习讲义 review-briefs-v3 构建器与 check_lessons 题干考场化门禁正负向回归。"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import build_review_briefs as brb  # noqa: E402
import check_lessons  # noqa: E402


def _validate_obj(kid: str, obj: dict):
    errs = []
    spans = []
    tmp_dir = ROOT / 'tmp'
    tmp_dir.mkdir(exist_ok=True)
    tmp_file = tmp_dir / f'_test_{kid}.json'
    # validate_brief_file 要求文件名与 id 一致，故用专用子目录放 <kid>.json
    sub_dir = tmp_dir / '_review_briefs_v3_test'
    sub_dir.mkdir(exist_ok=True)
    real_file = sub_dir / f'{kid}.json'
    try:
        real_file.write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding='utf-8')
        entry = brb.validate_brief_file(real_file, errs, spans)
        return entry, errs, spans
    finally:
        if real_file.exists():
            real_file.unlink()
        if tmp_file.exists():
            tmp_file.unlink()
        try:
            sub_dir.rmdir()
        except OSError:
            pass


def _make_mastery_gap_round(target_round=3):
    return {
        'target_round': target_round,
        'created_at': '2026-11-26',
        'level': 'mastery_gap',
        'headline': '五种基本句型与系动词边界复盘',
        'lead': '集中扫清系表结构与主谓宾的判定边界。',
        'diagnosis': [
            {'kind': 'gap', 'point': '把系动词 remains 后形容词误判为状语', 'evidence': 'P07 错判'}
        ],
        'sections': [
            {
                'title': '系动词替换验身与句型分流',
                'body': '#### 第一步换 is 验身\n只要能换成 **is / are** 且句意不变，后面形容词固定叫**表语**。',
                'figures': [
                    {
                        'asset': 'assets/figures/english/GRAM-0001-pattern-decision.svg',
                        'title': '五种基本句型分流图',
                        'caption': '先看谓语性质，再做 **插 is 检验**',
                        'source': '本系统自绘 SVG 教学图',
                    }
                ],
                'comparison': [
                    {
                        'case': '`The soup stays warm.`',
                        'judgment': '换成 `is` 通顺，后接形容词作**表语（SVP）**。',
                    }
                ],
            }
        ],
        'wrong_walkthroughs': [
            {
                'question_id': 'GRAM-0001-P07',
                'last_mistake': '把 `lent every freshman a guide` 误当成宾补，未验证两个名词间能否插入 **is**。',
                'key_move': '在两个成分中间试插 **is / are**：人等于身份或状态选宾补，表给予选双宾。',
                'takeaway': '遇到双名词紧跟动词时，**先判语义关系再定句型**。',
            }
        ],
        'doubts_addressed': [
            {
                'question': '不认识英文动词时怎么避免猜错？',
                'answer': '直接点击生词查看中文释义，再结合**谓语性质**判断。',
            }
        ],
        'source_wrongs': ['GRAM-0001-P07'],
    }


def test_review_briefs_v3():
    assert brb.VERSION == 'review-briefs-v3', f'VERSION 应为 review-briefs-v3，实际 {brb.VERSION!r}'

    # 1. 正向校验：mastery_gap（含 sections[1..3] + figures + wrong_walkthroughs + doubts_addressed + 短加粗）
    valid_gap = {
        'id': 'GRAM-0001',
        'subject': 'english',
        'rounds': {'3': _make_mastery_gap_round(3)},
    }
    entry, errs, spans = _validate_obj('GRAM-0001', valid_gap)
    assert entry is not None and not errs, f'正向 mastery_gap 讲义不应报错: {errs}'
    assert 'diagnosis' not in entry['rounds']['3'], '课堂产物不得包含备课诊断'

    # 证据保留在源文件。正文保留有教学意义的括号、小问和术语。
    evidence = _make_mastery_gap_round()
    evidence['diagnosis'][0]['evidence'] = '来自第 2 轮 P03 截图批注（doubt-a123-b456）'
    evidence['doubts_addressed'][0]['question'] = '第（2）问里的宾语补足语（宾补）能删掉吗？'
    sample = dict(valid_gap, rounds={'3': evidence})
    clean, errs, _ = _validate_obj('GRAM-0001', sample)
    assert not errs and 'doubt-a123' not in str(clean)
    assert clean['rounds']['3']['doubts_addressed'] == evidence['doubts_addressed']
    for name, branch, value in (
        ('headline', evidence, 'P03 两道小题'),
        ('lead', evidence, 'Gemini 复习课已纳入'),
        ('question', evidence['doubts_addressed'][0], '截图疑惑（doubt-abc-xyz）'),
        ('answer', evidence['doubts_addressed'][0], '已补齐 `zh_chunks` 提示'),
        ('body', evidence['sections'][0], '手写截图中已给出'),
        ('takeaway', evidence['wrong_walkthroughs'][0], '本轮把旧题升级为两空短题'),
    ):
        old = branch[name]
        branch[name] = value
        _, errs, _ = _validate_obj('GRAM-0001', sample)
        assert any('课堂文字含备课痕迹' in s and name in s for s in errs), (name, errs)
        branch[name] = old
    evidence['doubts_addressed'][0]['figures'] = [{'asset': 'assets/missing.svg', 'source': '自绘'}]
    _, errs, _ = _validate_obj('GRAM-0001', sample)
    assert any('doubts_addressed' in s and '配图文件不存在' in s for s in errs), errs

    # 2. 正向校验：mixed（2 个小节 + 可选 reminders + 省略 takeaway 的 wrong_walkthroughs）
    valid_mixed = {
        'id': 'GRAM-0001',
        'subject': 'english',
        'rounds': {
            '4': {
                'target_round': 4,
                'created_at': '2026-11-26',
                'level': 'mixed',
                'headline': '局部重讲：必选状语与宾补分流',
                'lead': '主干句型已稳，本轮只补必选状语与宾补两处易混点。',
                'diagnosis': [
                    {'kind': 'gap', 'point': '必选状语识别不稳', 'evidence': 'P10 误选普通地点状语'},
                    {'kind': 'slip', 'point': '审题漏看选项动词时态', 'evidence': 'P09 误判'},
                ],
                'reminders': ['删去介词短语后若主干残缺，才属于**必选状语**。'],
                'sections': [
                    {'title': '放置类动词与落点要求', 'body': '看到 `put / place / lay / tuck` 必须交代**去向或位置**。'},
                    {'title': '普通活动动词的可选修饰', 'body': '如 `play / read` 删去地点后事件本身仍完整。'},
                ],
                'wrong_walkthroughs': [
                    {
                        'question_id': 'GRAM-0001-P10',
                        'last_mistake': '把 `play` 后的伴随短语当成了不可删成分。',
                        'key_move': '盯住核心动词 `laid`（平放），必须交代**放到哪里**。',
                    }
                ],
            }
        },
    }
    entry, errs, _ = _validate_obj('GRAM-0001', valid_mixed)
    assert entry is not None and not errs, f'正向 mixed 讲义不应报错: {errs}'

    # 3. 正向校验：slip_or_omission（省略 sections + reminders 1..3 条 + wrong_walkthroughs + KaTeX）
    valid_slip = {
        'id': 'MATH-LOGIC-0001',
        'subject': 'math',
        'rounds': {
            '5': {
                'target_round': 5,
                'created_at': '2026-11-26',
                'level': 'slip_or_omission',
                'headline': '精准纠偏：收尾区分参数 $a$ 与方程根 $x$',
                'lead': '分类讨论链路已完全掌握，本轮跳过长篇重讲，仅固化收尾核对动作。',
                'diagnosis': [
                    {
                        'kind': 'slip',
                        'point': '汇总答案时把验证根 $x = \\frac{1}{2}$ 抄进参数集合',
                        'evidence': 'P09 算出 $a = 1$ 与 $a = 4$ 后误写为 $\\{\\frac{1}{2}, 4\\}$',
                    }
                ],
                'reminders': [
                    '写最终集合前核对设问对象：**收参数 $a$ 还是收解集 $x$**。',
                    '含参列举法集合算出多个 $a$ 时，逐个代回检验**元素互异性**。',
                ],
                'wrong_walkthroughs': [
                    {
                        'question_id': 'MATH-LOGIC-0001-P09',
                        'last_mistake': '分支一算出 $a = 1$（验得 $x = \\frac{1}{2}$），写并集时误抄了 **$x = \\frac{1}{2}$**。',
                        'key_move': '每条分支把**目标参数 $a$** 与括号里的验证根 $x$ 分开记录，最后只并 $a$。',
                        'takeaway': '收尾再扫一眼最后一句设问：**求 $a$ 的集合绝不抄 $x$**。',
                    }
                ],
                'source_wrongs': ['MATH-LOGIC-0001-P09'],
            }
        },
    }
    entry, errs, slip_spans = _validate_obj('MATH-LOGIC-0001', valid_slip)
    assert entry is not None and not errs, f'正向 slip_or_omission 讲义不应报错: {errs}'
    katex_errs = check_lessons.verify_katex_spans(slip_spans)
    assert not katex_errs, f'slip_or_omission 合法 KaTeX 不应报错: {katex_errs}'

    # 4. 负向校验：显式拦截已废除旧字段 prerequisite_bridge / recall_prompts / checklist
    bad_deprecated = json.loads(json.dumps(valid_gap))
    r3 = bad_deprecated['rounds']['3']
    r3['prerequisite_bridge'] = [{'title': '旧速补卡', 'body': '已废除'}]
    r3['recall_prompts'] = [{'question': '旧闪回', 'answer': '已废除'}]
    r3['checklist'] = ['旧自检卡']
    _, dep_errs, _ = _validate_obj('GRAM-0001', bad_deprecated)
    dep_joined = '\n'.join(dep_errs)
    assert 'prerequisite_bridge: 已废除' in dep_joined, f'应显式拦截 prerequisite_bridge: {dep_errs}'
    assert 'recall_prompts: 已废除' in dep_joined, f'应显式拦截 recall_prompts: {dep_errs}'
    assert 'checklist: 已废除' in dep_joined, f'应显式拦截 checklist: {dep_errs}'

    # 5. 负向校验：slip_or_omission 禁止提供长篇 sections
    bad_slip_sec = json.loads(json.dumps(valid_slip))
    bad_slip_sec['rounds']['5']['sections'] = [
        {'title': '不应出现的长重讲', 'body': '纯失误轮次不应塞长篇重讲。'}
    ]
    _, slip_sec_errs, _ = _validate_obj('MATH-LOGIC-0001', bad_slip_sec)
    assert any('禁止提供长篇 sections' in e for e in slip_sec_errs), f'应拦截 slip_or_omission 带 sections: {slip_sec_errs}'

    # 6. 负向校验：mastery_gap 缺 sections / mixed 超 3 节 sections
    bad_no_sec = json.loads(json.dumps(valid_gap))
    del bad_no_sec['rounds']['3']['sections']
    _, no_sec_errs, _ = _validate_obj('GRAM-0001', bad_no_sec)
    assert any('必须包含 1~3 个重写正文小节' in e for e in no_sec_errs), f'应拦截 mastery_gap 缺 sections: {no_sec_errs}'

    bad_four_sec = json.loads(json.dumps(valid_mixed))
    bad_four_sec['rounds']['4']['sections'] = [
        {'title': f'小节甲{i}', 'body': f'第 {i} 个小节正文。'} for i in range(4)
    ]
    _, four_sec_errs, _ = _validate_obj('GRAM-0001', bad_four_sec)
    assert any('必须包含 1~3 个重写正文小节' in e for e in four_sec_errs), f'应拦截超过 3 节的 sections: {four_sec_errs}'

    # 7. 负向校验：wrong_walkthroughs 缺必填项 / 重复 question_id / 未知键 / 禁用词 / 空数组
    bad_wt = json.loads(json.dumps(valid_gap))
    bad_wt['rounds']['3']['wrong_walkthroughs'] = [
        {
            'question_id': 'GRAM-0001-P07',
            'last_mistake': '',
            'key_move': '显然直接选对。',
            'extra_key': 'bad',
        },
        {
            'question_id': 'GRAM-0001-P07',
            'last_mistake': '重复题号测试',
            'key_move': '**' + ('超长加粗校验' * 9) + '**',
        },
    ]
    _, wt_errs, _ = _validate_obj('GRAM-0001', bad_wt)
    wt_joined = '\n'.join(wt_errs)
    assert '含未定义字段' in wt_joined, f'应拦截 wrong_walkthroughs 未知字段: {wt_errs}'
    assert 'last_mistake: 不能为空字符串' in wt_joined, f'应拦截空 last_mistake: {wt_errs}'
    assert '命中禁用词「显然」' in wt_joined, f'应拦截 wrong_walkthroughs 禁用词: {wt_errs}'
    assert '重复的 question_id' in wt_joined, f'应拦截重复 question_id: {wt_errs}'
    assert '45 字以内' in wt_joined, f'应拦截 wrong_walkthroughs 超长加粗: {wt_errs}'

    bad_wt_empty = json.loads(json.dumps(valid_gap))
    bad_wt_empty['rounds']['3']['wrong_walkthroughs'] = []
    _, wt_empty_errs, _ = _validate_obj('GRAM-0001', bad_wt_empty)
    assert any('wrong_walkthroughs: 如提供则必须为非空数组' in e for e in wt_empty_errs), f'应拦截空 wrong_walkthroughs: {wt_empty_errs}'

    # 8. 负向校验：reminders 越界（空数组或 >3 条）与禁用词
    bad_rem_empty = json.loads(json.dumps(valid_slip))
    bad_rem_empty['rounds']['5']['reminders'] = []
    _, rem_empty_errs, _ = _validate_obj('MATH-LOGIC-0001', bad_rem_empty)
    assert any('reminders: 如提供则必须为 1~3 条' in e for e in rem_empty_errs), f'应拦截空 reminders: {rem_empty_errs}'

    bad_rem_many = json.loads(json.dumps(valid_slip))
    bad_rem_many['rounds']['5']['reminders'] = ['提醒一', '提醒二', '提醒三', '提醒四']
    _, rem_many_errs, _ = _validate_obj('MATH-LOGIC-0001', bad_rem_many)
    assert any('reminders: 如提供则必须为 1~3 条' in e for e in rem_many_errs), f'应拦截 4 条 reminders: {rem_many_errs}'

    bad_rem_word = json.loads(json.dumps(valid_slip))
    bad_rem_word['rounds']['5']['reminders'] = ['用这招直接秒杀本题。']
    _, rem_word_errs, _ = _validate_obj('MATH-LOGIC-0001', bad_rem_word)
    assert any('命中禁用词「秒杀」' in e for e in rem_word_errs), f'应拦截 reminders 禁用词: {rem_word_errs}'

    # 9. 负向校验：headline 禁加粗、body 超长加粗、不存在的 asset、未知轮次字段
    bad_basic = json.loads(json.dumps(valid_gap))
    b3 = bad_basic['rounds']['3']
    b3['headline'] = '不应允许 **标题加粗**'
    b3['sections'][0]['body'] = '**' + ('超长加粗测试文字' * 7) + '**'
    b3['sections'][0]['figures'][0]['asset'] = 'assets/figures/english/NO-SUCH-FILE.svg'
    b3['unknown_field'] = 123
    _, basic_errs, _ = _validate_obj('GRAM-0001', bad_basic)
    basic_joined = '\n'.join(basic_errs)
    assert '禁止使用 Markdown **加粗**' in basic_joined, f'应拦截标题加粗: {basic_errs}'
    assert '45 字以内' in basic_joined, f'应拦截超长整段加粗: {basic_errs}'
    assert '配图文件不存在' in basic_joined, f'应拦截缺失配图文件: {basic_errs}'
    assert '未定义轮次字段' in basic_joined, f'应拦截未知轮次字段: {basic_errs}'


def test_check_lessons_stem_exam_style():
    # A. 规则 A 负向：公式/符号后紧跟括号中文复述（含带右引号情形）
    bad_rule_a_stems = [
        '已知集合 $A = \\{1, 2\\}$，记 $P = \\{X \\mid X \\subseteq A\\}$（即以 $A$ 的全部子集为元素构成的集合）。',
        '若集合 $S \\subseteq A$ 满足“对任意 $x \\in S$，都有 $-x \\in S$”（即元素成相反数配对出现），则称 $S$ 为对称子集。',
        '已知函数 $f(x) = x^2$（也就是二次函数），求最小值。',
        '若物体末速度 $v = 0$（换言之静止），则位移为多少？',
        '设 $n \\in \\mathbb{N}$（意思是自然数），求表达式取值。',
    ]
    for idx, stem in enumerate(bad_rule_a_stems):
        errs = []
        check_lessons.check_original_stem_exam_style(stem, f'ruleA[{idx}]', errs)
        assert any('规则A' in e for e in errs), f'规则 A 未拦截: {stem!r} -> {errs}'

    # B. 规则 A 正向：正常条件/单位/范围/天文单位定义括号绝不误杀
    good_stems = [
        '一质量为 $m$（$m > 0$）的滑块沿光滑斜面下滑（不计空气阻力），测得速度 $v$（单位 $\\mathrm{m/s}$）。',
        '已知函数 $f(x) = x^2 + ax$（其中 $x$ 为实数），求参数 $a$ 的取值范围。',
        '探测器近日点到太阳中心距离为 $r_1 = 0.50\\,\\mathrm{AU}$（$\\mathrm{AU}$ 为天文单位，即地球公转轨道半长轴）。',
        '下列四句中画引号的介词短语，删去后句意会残缺不全的一项是（　　）',
    ]
    for idx, stem in enumerate(good_stems):
        errs = []
        check_lessons.check_original_stem_exam_style(stem, f'good[{idx}]', errs)
        assert not errs, f'合法考场题干被误杀: {stem!r} -> {errs}'

    # C. 规则 B 负向：剧透本课、方法名/口诀、讨论边界括号、英语考点密码
    bad_rule_b_stems = [
        '请依据本课“子集分步乘法决策原理”写出推导过程。',
        '请根据本课内容判断系统动量是否守恒。',
        '请运用本课所学知识完成下列改写。',
        '对下列四个句子的画引号介词短语做“遮挡删除测试”，选出残缺项。',
        '用“中间插 is 检验法”辨析下列四句中的宾语补足语。',
        '利用插 is 测试或拆箱法（拆一层快递箱）判断下列句子成分。',
        '哪一句删去引号部分后句意残缺（属于 SVOA 必选状语）？',
        '哪一句删去引号部分后句意残缺（即属于 SVA 或 SVOA 必选状语）？',
        '求实数 $a$ 的取值范围（注意讨论空集与互异性）。',
        '求实数 $m$ 的范围（须说明左右端点的取等依据）。',
        '求物块位移大小（提示：先判断刹车停止时间）。',
        '求小球到达最低点的速度（请用动能定理列式）。',
        '对比下面两句“逗号后面有没有连词 and”的细微差别，选择正确答案。',
    ]
    for idx, stem in enumerate(bad_rule_b_stems):
        errs = []
        check_lessons.check_original_stem_exam_style(stem, f'ruleB[{idx}]', errs)
        assert any('规则B' in e for e in errs), f'规则 B 未拦截: {stem!r} -> {errs}'

    # D. 来源隔离验证：仅拦截 origin == 'original' 的 questions[] / retest[]，绝不误杀 origin == 'sourced' 真题
    def _make_q(qid, stem, origin, source):
        return {
            'id': qid,
            'type': 'mcq',
            'stem': stem,
            'options': ['选项甲', '选项乙'],
            'answer': 'A',
            'analysis': ['第一步：分析已知条件。', '第二步：排除干扰得出结论。'],
            'origin': origin,
            'source': source,
        }

    spoiler_stem = '已知 $P = \\{X \\mid X \\subseteq A\\}$（即全部子集），请依据本课判断（注意讨论空集）。'
    orig_errs = []
    check_lessons._validate_new_questions_list(
        [_make_q('MATH-LOGIC-0002-P91', spoiler_stem, 'original', 'AI 原创')],
        'retest',
        'MATH-LOGIC-0002',
        orig_errs,
    )
    assert any('规则A' in e for e in orig_errs) and any('规则B' in e for e in orig_errs), (
        f'original 重测题应同时触发规则 A 与规则 B: {orig_errs}'
    )

    sourced_errs = []
    check_lessons._validate_new_questions_list(
        [_make_q('MATH-LOGIC-0002-P92', spoiler_stem, 'sourced', '2024 新高考Ⅰ卷')],
        'questions',
        'MATH-LOGIC-0002',
        sourced_errs,
    )
    assert not sourced_errs, f'origin == "sourced" 真题绝不能被题干门禁误杀: {sourced_errs}'


def main():
    test_review_briefs_v3()
    test_check_lessons_stem_exam_style()
    print('PASS: review-briefs-v3 校验与 check_lessons 题干考场化门禁正负向回归全部通过')
    return 0


if __name__ == '__main__':
    sys.exit(main())
