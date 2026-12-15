"""Build three offline curricula from the supplied, unchanged source packages.

Source exercises are open-response work with reference solutions, never invented
automatic assessment keys. Fail before publishing if the learning graph is broken.
"""
import hashlib
import json
import re
import zipfile
from pathlib import Path
from content.chemistry_example_clarifications import apply_chemistry_example_clarifications, carry_chemistry_revision
from content.chemistry_washing_answer_clarification import project_chemistry
from content.biology_answer_clarifications import apply_biology_answer_clarifications
from content.biology_microscope_clarifications import apply_biology_microscope_clarifications
from content.biology_cell_model_clarifications import apply_biology_cell_model_clarifications, carry_biology_cell_revision
from content.reference_model_clarifications import apply_reference_model_clarifications
from content.math_question_clarifications import apply_math_question_clarifications
from content.science_audit_clarifications import apply_science_audit_clarifications
from content.science_corrections import apply_science_corrections
from content.science_boundary_corrections import apply_science_boundary_corrections
from content.model_condition_clarifications import apply_model_condition_clarifications, carry_model_condition_revisions

ROOT = Path(__file__).resolve().parents[1]
MODULES = {
    'math': [
        ('LOGIC', '集合与常用逻辑', '区分元素与集合，用充分必要条件和量词准确表达命题。'),
        ('ALG', '代数与不等式', '检查定义域与等价条件，求解方程、不等式和参数范围。'),
        ('CPLX', '复数', '联系代数运算与复平面，处理模、共轭和几何意义。'),
        ('FUNC', '函数', '从定义域出发，联系图象、性质、零点与实际模型。'),
        ('DER', '导数及其应用', '用变化率与导数符号解释单调、极值和参数问题。'),
        ('SEQ', '数列', '从递推或规律建立通项与前项和，检查首项和整数边界。'),
        ('TRIG', '三角函数与解三角形', '联系单位圆、图象和恒等变换，求解边角关系。'),
        ('VEC', '平面向量', '把方向与长度转化为向量关系，连接坐标和几何。'),
        ('GEO', '立体几何与空间向量', '先证明位置关系，再用几何或向量求角与距离。'),
        ('AG', '平面解析几何', '把几何条件翻译成方程，检查交点、轨迹和退化情况。'),
        ('COUNT', '计数原理与二项式定理', '辨别分类和分步，处理排列组合与二项式系数。'),
        ('PROB', '概率与随机变量', '明确样本空间与条件，建立分布并解释数字的意义。'),
        ('STAT', '统计与统计推断', '从抽样和图表提取证据，说明估计与推断的条件。'),
        ('MODEL', '数学思想与建模', '综合分类讨论、函数与数量关系，检验模型及结论。'),
    ],
    'chemistry': [
        ('BASE', '基本概念与计量', '辨清物质和反应，用物质的量、离子与守恒关系列式。'),
        ('STRC', '物质结构与性质', '从原子、化学键到晶体，解释结构如何影响性质。'),
        ('ELEM', '元素及其化合物', '沿价态和类别梳理转化，把现象、方程式与条件联系起来。'),
        ('PRIN', '化学反应原理', '用能量、速率和平衡解释反应过程，联系溶液与电化学。'),
        ('ORGC', '有机化学基础', '识别结构与官能团，按反应条件推导转化和合成路线。'),
        ('EXPT', '化学实验', '围绕实验目的选择操作、控制变量，用现象与数据支持结论。'),
        ('FLOW', '化工流程与综合应用', '追踪物流、价态和元素守恒，解释操作目的并核算产率。'),
    ],
    'biology': [
        ('CELL', '分子与细胞', '从组成、结构到代谢和分裂，解释结构与功能的联系。'),
        ('GENE', '遗传与进化', '从染色体行为到遗传规律和分子机制，用证据推理。'),
        ('HOME', '稳态与调节', '区分信号、靶细胞与反馈，解释机体和植物的调节过程。'),
        ('ECO', '生物与环境', '连接种群、群落与生态系统，用数量、能量和物质关系分析。'),
        ('TECH', '生物技术与工程', '由原理推导技术流程，辨清关键条件、筛选与检测。'),
        ('EXPT', '实验与探究', '明确自变量、因变量与对照，用实验结果检验假设。'),
    ],
}
PATHS = {
    'math': ['集合与逻辑 → 代数 → 函数 → 导数 / 数列', '三角 → 向量 → 几何；计数 → 概率 → 统计；数学建模贯穿各模块'],
    'chemistry': ['概念与计量 → 结构与性质 → 元素转化 / 反应原理', '结构 → 有机反应；实验与守恒 → 化工流程综合'],
    'biology': ['分子与细胞 → 遗传与进化 / 稳态与调节 → 生物与环境', '细胞与遗传原理 → 生物技术；实验设计与证据推理贯穿各模块'],
}
BIO_TOPICS = {
    'CELL': [(2, '生命层次与细胞类型'), (10, '细胞的化学组成'), (14, '细胞结构与协作'), (17, '物质跨膜运输'), (20, '酶与能量耦联'), (23, '细胞呼吸'), (30, '光合作用与代谢分析'), (36, '细胞增殖与生命历程')],
    'GENE': [(4, '减数分裂与配子'), (10, '遗传定律与概率'), (15, '连锁、伴性与遗传推断'), (20, '遗传物质与DNA复制'), (25, '基因表达与调控'), (31, '变异、育种与遗传病'), (37, '种群遗传与进化'), (38, '遗传实验与模型验证')],
    'HOME': [(3, '内环境与稳态'), (9, '神经调节'), (15, '体液调节与协调'), (20, '免疫调节'), (28, '植物生命活动调节')],
    'ECO': [(6, '种群数量与调节'), (9, '群落与演替'), (14, '生态系统与能量流动'), (17, '物质循环与污染传递'), (19, '信息传递与稳定性'), (22, '多样性保护与生态工程')],
    'TECH': [(3, '传统发酵'), (9, '微生物培养与工业发酵'), (14, '细胞工程'), (16, '胚胎工程'), (26, '基因工程与检测'), (28, '技术评价与伦理')],
    'EXPT': [(3, '显微观察'), (7, '变量、对照与实验设计'), (14, '测量、调查与数据推理'), (16, '综合探究与证据表达')],
}
CROSS_LINKS = [
    ('math', 'MATH-DER-0001', 'physics', 'PHY-MECH-0002', '变化率与运动', '用导数理解瞬时速度；再用速度的变化理解加速度，注意各量的单位。'),
    ('math', 'MATH-VEC-0001', 'physics', 'PHY-BASE-0002', '向量与物理量', '把向量的方向、模与加法迁移到位移和力，分量需使用同一坐标系。'),
    ('math', 'MATH-PROB-0004', 'biology', 'BIO-GENE-0006', '条件概率与遗传', '已知表型会改变样本空间，遗传概率计算应先写清条件和分母。'),
    ('physics', 'PHY-EM-0021', 'chemistry', 'CHEM-PRIN-0033', '电路与原电池', '联系外电路电流、电功与化学能转化，同时区分电子和离子的运动路径。'),
    ('physics', 'PHY-BASE-0003', 'chemistry', 'CHEM-BASE-0013', '计量与单位检查', '列守恒关系后统一单位，用量纲和数量级检查计算结果。'),
    ('chemistry', 'CHEM-EXPT-0021', 'biology', 'BIO-EXPT-0005', '实验中的对照', '明确自变量、观测结果和无关变量，区分空白对照与其他对照的作用。'),
    ('chemistry', 'CHEM-PRIN-0011', 'biology', 'BIO-HOME-0003', '动态平衡与稳态的边界', '都要分析动态变化，但化学平衡的正逆速率关系不能直接替代生命系统的反馈调节。'),
]


def clean(text):
    return re.sub(r'^【[^】]+】', '', text).strip()


def graph(cards):
    by_id = {c['id']: c for c in cards}
    assert len(by_id) == len(cards), 'Duplicate knowledge ID'
    order, visiting, visited = [], set(), set()

    def visit(kid):
        assert kid in by_id, f'Missing prerequisite: {kid}'
        assert kid not in visiting, f'Cycle: {kid}'
        if kid in visited:
            return
        visiting.add(kid)
        for previous in by_id[kid]['prereq']:
            visit(previous)
        visiting.remove(kid)
        visited.add(kid)
        order.append(kid)

    for card in cards:
        visit(card['id'])
        assert all(k in by_id and k != card['id'] for k in card['related']), card['id']
    return order


def build():
    package = ROOT / 'packages'
    sources = {'math': package / '高考数学核心知识库_工程包.zip',
               'chemistry': package / '高考化学核心知识库.json',
               'biology': package / '福建高考生物核心知识库.json'}
    with zipfile.ZipFile(sources['math']) as archive:
        math_cards = json.loads(archive.read('高考数学核心知识库.json'))
        question_files = [name for name in archive.namelist() if name.startswith('questions/') and name.endswith('.json')]
        assert len(question_files) == 1, 'Expected one supplied mathematics question bank'
        math_questions = json.loads(archive.read(question_files[0]))
    raw = {'math': math_cards, **{sid: json.loads(sources[sid].read_text(encoding='utf-8-sig')) for sid in ['chemistry', 'biology']}}
    from content.nucleic_chemistry import append_card, finish_output
    raw['chemistry']=append_card(raw['chemistry'])
    all_cards = dict(raw, physics=json.loads((ROOT / 'tools/new_subject_kit/高考物理知识库.json').read_text(encoding='utf-8-sig')))
    links = []
    for a, ak, b, bk, title, reason in CROSS_LINKS:
        assert any(c['id'] == ak for c in all_cards[a]), ak
        assert any(c['id'] == bk for c in all_cards[b]), bk
        links.append({'from': {'subject': a, 'id': ak}, 'to': {'subject': b, 'id': bk}, 'title': title, 'reason': reason})
    outputs, report = {}, {}
    for sid, cards in raw.items():
        model_condition_clarifications = apply_model_condition_clarifications(sid, cards)
        source_corrections = apply_science_corrections(sid, cards)
        boundary_corrections = apply_science_boundary_corrections(sid, cards)
        content_corrections = apply_chemistry_example_clarifications(sid, cards)
        cell_model_clarifications = apply_biology_cell_model_clarifications(sid, cards)
        order = graph(cards)
        questions, lessons = {}, []
        module_ids = {m[0] for m in MODULES[sid]}
        for c in cards:
            kid = c['id']
            if sid == 'biology':
                # Source topics repeat the module name; make the browsing layer
                # reflect the conceptual steps while preserving stable IDs/edges.
                c['source_topic'] = c['topic']
                number = int(kid.rsplit('-', 1)[1])
                c['topic'] = next(topic for end, topic in BIO_TOPICS[c['module']] if number <= end)
            assert c['module'] in module_ids and c['learning_objectives'] and c['topic'], kid
            assert len(c['examples']) >= 2 and all(e['zh'] and e['analysis'] for e in c['examples']), kid
            qs, worked = [], c['examples']

            def question(qid, prompt, answer, stage, source, context=''):
                assert prompt.strip() and answer.strip(), qid
                return {'id': qid, 'knowledge_id': kid, 'subject': sid, 'type': 'open', 'stage': stage,
                        'prompt': clean(prompt), 'context': context, 'answer': answer,
                        'rubric': ['说明依据与适用条件，再对照参考过程检查。'], 'source': source,
                        'review_status': c['verification_status']}

            if sid == 'math':
                for q in math_questions:
                    if kid in q['knowledgeIds']:
                        qs.append(question(q['id'], q['stem'], q['answer'], q['purpose'], '数学工程包原创题库'))
                assert len(qs) == 5, kid
                core = [next(q['id'] for q in qs if q['stage'] == stage) for stage in ['practice', 'assessment']]
            elif sid == 'chemistry':
                # testItems contains instructions/criteria, not answer keys. Use the
                # two actual worked problems with their solutions initially hidden.
                for i, e in enumerate(c['examples']):
                    context = '同课基础情境：' + clean(c['examples'][0]['zh']) if i else ''
                    if '上述' in e['zh'] and not i:
                        context = '本题涉及的反应或关系：' + c['formula']
                    item = question(kid + '-APPLY-' + str(i + 1), e['zh'], e['analysis'], 'practice', '化学知识库原创例题转练习', context)
                    carry_chemistry_revision(item, e, c['examples'][0], i)
                    qs.append(item)
                worked, core = [], [q['id'] for q in qs]
            else:
                e = c['examples'][1]
                qs.append(question(kid + '-APPLY', e['zh'], e['analysis'], 'practice', '生物知识库原创例题转练习', '同课基础情境：' + c['examples'][0]['zh']))
                prompt, answer = c['testItems']
                assert answer.startswith('判分依据：'), kid
                qid, prompt = prompt.split('：', 1)
                qs.append(question(qid, prompt, answer.removeprefix('判分依据：'), 'check', '生物知识库原创检测题（开放题自评）'))
                worked, core = c['examples'][:1], [q['id'] for q in qs]
                carry_biology_cell_revision(c, qs)
            for q in qs:
                assert q['id'] not in questions, q['id']
                questions[q['id']] = q
            minutes = 25 if c['level'] == 1 else 30 if c['level'] == 2 else 35
            objectives = list(c['learning_objectives'])
            if sid == 'chemistry':
                # The source's third goal can require 5-8 unseen questions. This
                # lesson supplies two, so its goal must describe the actual work.
                objectives = objectives[:2] + ['完成本课两道核心题，对照解析说明依据；指出一处易错点，并标记仍有疑惑的题目。']
                if kid == 'CHEM-BASE-0005':
                    objectives = list(c['learning_objectives'])
            lessons.append({'id': kid, 'subject': sid, 'title': c['nameCn'], 'module': c['module'], 'topic': c['topic'],
                'objectives': objectives, 'prerequisites': c['prereq'], 'related': c['related'],
                'question_ids': core, 'extension_ids': [q['id'] for q in qs if q['id'] not in core], 'worked_examples': worked,
                'minutes': minutes, 'completion': '两道核心题各标记“学会了”或“有疑惑”，自动保存本课进度并安排复习。',
                'tasks': [
                    {'title': '理解概念与条件', 'minutes': 7, 'goal': c['learning_objectives'][0]},
                    {'title': '完成两道核心题', 'minutes': minutes - 10, 'goal': c['testItems'][0] if kid == 'CHEM-BASE-0005' else '先独立思考，再展开参考；解释所用规律，并逐题标记学会或疑惑。'},
                    {'title': '检查易错点与知识联系', 'minutes': 3, 'goal': '用一条易错点检查思路；有疑惑的内容留在记录中，按到期日期复习。'},
                ]})
        answer_clarifications = apply_biology_answer_clarifications(sid, cards, questions)
        model_clarifications = apply_biology_microscope_clarifications(sid, cards, questions)
        reference_clarifications = apply_reference_model_clarifications(sid, cards, questions)
        math_clarifications = apply_math_question_clarifications(sid, questions)
        audit_clarifications = apply_science_audit_clarifications(sid, cards, questions)
        carry_model_condition_revisions(sid, cards, questions)
        output = {'version': 'recovery-20261001-source-clarifications-v2', 'subject': sid,
            'source': sources[sid].relative_to(ROOT).as_posix(), 'source_sha256': hashlib.sha256(sources[sid].read_bytes()).hexdigest(),
            'notice': '使用本机提供的原创知识库。开放题以参考解析和自评记录学习进度，不自动判分；来源材料尚未完成独立教师审校。',
            'modules': [{'id': k, 'name': n, 'goal': g} for k, n, g in MODULES[sid]], 'path': PATHS[sid],
            'cards': cards, 'lessons': lessons, 'questions': questions, 'order': order,
            'content_corrections': content_corrections, 'answer_clarifications': answer_clarifications,
            'model_clarifications': model_clarifications, 'reference_clarifications': reference_clarifications,
            'math_clarifications': math_clarifications, 'audit_clarifications': audit_clarifications,
            'source_corrections': source_corrections, 'boundary_corrections': boundary_corrections}
        if model_condition_clarifications:
            output['model_condition_clarifications'] = model_condition_clarifications
        if sid == 'biology':
            output['cell_model_clarifications'] = cell_model_clarifications
        if sid=='chemistry':output=project_chemistry(finish_output(output), after=True)
        if sid=='math':
            from content.math_question_mirrors import finish_output as sync_math_mirrors
            output=sync_math_mirrors(output)
        outputs[sid] = output
        report[sid] = {'cards': len(cards), 'lessons': len(lessons), 'questions': len(questions),
            'core_questions': sum(len(l['question_ids']) for l in lessons), 'modules': len(MODULES[sid]),
            'prerequisite_edges': sum(len(c['prereq']) for c in cards), 'related_edges': sum(len(c['related']) for c in cards),
            'dag_valid': True, 'source': output['source'], 'source_sha256': output['source_sha256']}
    for sid, output in outputs.items():
        (ROOT / 'js/data' / (sid + '.js')).write_text('/* Generated by tools/build_sciences.py. */\nwindow.' + sid.upper() + '_CONTENT = ' + json.dumps(output, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    (ROOT / 'js/data/subjectConnections.js').write_text('/* Generated by tools/build_sciences.py. Optional transfer links, not prerequisites. */\nwindow.SUBJECT_CONNECTIONS = ' + json.dumps(links, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    out = ROOT / 'docs/subjects'
    out.mkdir(exist_ok=True)
    (out / 'five-subject-build.json').write_text(json.dumps({'subjects': report, 'cross_subject_links': len(links)}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    build()
