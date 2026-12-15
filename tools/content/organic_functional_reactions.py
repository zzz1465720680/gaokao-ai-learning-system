"""Pinned, reversible integration of eight accepted organic-chemistry lessons.

The original chemistry corpus is read-only. Cross-topic answer exposures are
explicitly bounded by target knowledge ID and core/partial-answer scope.
"""
from copy import deepcopy
from pathlib import Path
import hashlib
import json

HERE = Path(__file__).parent
ROOT = HERE.parents[1]
SUBMISSION = ROOT / 'docs/collaboration/submissions/organic-functional-reactions'
B = json.loads((HERE / 'organic_functional_reactions_baseline.json').read_text(encoding='utf-8'))
KIDS = tuple('CHEM-ORGC-' + suffix for suffix in tuple(f'{n:04}' for n in range(13, 21)))
VERSION = 'organic-functional-reactions-20261003-v1'
KEY = 'organic_functional_reactions_extension'
VISUAL_SOURCE = 'fixed-collaborator-organic-functional-reactions'
SUBMISSION_COMMIT = '9b32fe79ac48db42732d9eb875c2f592afa221d5'
# Scoped concept events include scope, recap, pitfalls and concept_review together.
# General shared vocabulary alone is not a contact with every numerical example.
CONCEPT_EXPOSURES = {
    'CHEM-ORGC-0013': ([1, 2], '易错点点名CH3Br；概念解释水解、残碱与不引入卤离子的酸化。'),
    'CHEM-ORGC-0014': ([2], '明确含水乙醇气量不能直接反推；未讲乙二醇两个羟基的特定计数。'),
    'CHEM-ORGC-0015': ([2], '明确三级醇本碳无H不能题定氧化；未给两种例1底物的具体产物。'),
    'CHEM-ORGC-0016': ([2], '直接给乙醇成醚2:1:1关键比例；未给甲醇无邻碳与二甲醚具体结论。'),
    'CHEM-ORGC-0017': ([1, 2], '范围给苯酚三取代模型；易错点明确排除对位甲基占位。'),
    'CHEM-ORGC-0018': ([1, 2], '复述特指乙醛2Ag比例，并给出甲酸酯干扰判断。'),
    'CHEM-ORGC-0019': ([2], '明确选择性保留C=C及1羰基1H2；未给丙酮到2-丙醇的具体产物。'),
    'CHEM-ORGC-0020': ([1, 2], '易错点给0.100mol总容量，并给普通醇OH不计NaOH以及羧基分类判据。'),
}
MAPPING_CORRECTIONS = []


def canonical(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def cross_exposures(kid):
    edges = {
        'CHEM-ORGC-0014': [('CHEM-ORGC-0020', 2, 'core-answer', '迁移给出一个羧基和一个普通醇羟基在NaOH水溶液中消耗一当量的结论。')],
        'CHEM-ORGC-0016': [('CHEM-ORGC-0013', 1, 'core-answer', '迁移指出溴甲烷没有相邻碳，不能按常见相邻脱卤化氢生成烯烃。')],
        'CHEM-ORGC-0019': [('CHEM-ORGC-0015', 1, 'partial-answer', '反向核查只给出2-丙醇氧化为丙酮这一半答案，未给出该题另一底物的产物。')],
        'CHEM-ORGC-0020': [
            ('CHEM-PRIN-0021', 1, 'partial-answer', '迁移给出可比Ka和浓度的判断方法，未展开目标题具体数值比较。'),
            ('CHEM-ORGC-0001', 2, 'core-answer', '完整羧基与普通醇羟基的连接分类已给出该题关键判据。')],
    }
    return [{'question_id': target + '-APPLY-' + str(number), 'knowledge_id': target, 'scope': scope, 'detail': detail}
            for target, number, scope, detail in edges.get(kid, [])]


def converted_guide(kid):
    path = SUBMISSION / kid / 'lesson.json'
    if hashlib.sha256(path.read_bytes()).hexdigest() != B['submissions'][kid]['lesson_sha256']:
        raise ValueError('Organic submission changed; review and mapping required: ' + kid)
    guide = json.loads(path.read_text(encoding='utf-8'))
    # Project retained rich fields into the renderer's visible, accessible text.
    guide['concept_review_question_ids'] = [kid + '-APPLY-' + str(number) for number in CONCEPT_EXPOSURES[kid][0]] + (['CHEM-ORGC-0001-APPLY-2'] if kid == 'CHEM-ORGC-0020' else [])
    guide['scope'] += [concept['title'] + '：' + concept['body'] for concept in guide['concept_review']]
    for example in guide['examples']:
        # The unopened preview is deliberately neutral across every lesson.
        example['question_preview'] = '展开后查看原题、前提与完整推导。'
        example['problem'] += '\n前提与模型：\n' + '\n'.join(example['assumptions'])
        example['answer'] += '\n自查：\n' + '\n'.join(example['checks'])
    guide['diagram']['visual'] = {'kind': 'organic-functional-reactions', 'source': VISUAL_SOURCE,
                                  'knowledge_id': kid, 'asset': B['submissions'][kid]['asset']}
    guide['source'] = '原创协作稿，经集成核验；未经独立教师审校。来源：' + '；'.join(
        source['title'] + ' ' + source['url'] for source in guide['sources'])
    edges = cross_exposures(kid)
    if edges:
        guide['cross_question_exposures'] = edges
    return guide


STEPS = sum(len(e['steps']) for kid in KIDS for e in json.loads((SUBMISSION / kid / 'lesson.json').read_text())['examples'])

D = {'guides': {kid: converted_guide(kid) for kid in KIDS}, 'source': {
    'id': 'organic-functional-reactions-collaborator-9b32fe7', 'commit': SUBMISSION_COMMIT,
    'supports': list(KIDS),
    'maintainer_edits': 'docs/reviews/organic-functional-reactions-20261003/maintainer-edits.json',
    'scope': 'Eight existing organic chemistry topics, sixteen original examples, complete worked steps, eight fixed SVGs and full text fallback. Maintainer-reviewed oxygen diagram and concept exposure mapping; five bounded cross-question exposure edges. No new questions or teacher certification.'}}


def record():
    return {'version': VERSION, 'knowledge_ids': list(KIDS), 'new_knowledge_points': 0,
            'new_questions': 0, 'worked_examples': 16, 'worked_steps': STEPS,
            'native_diagrams': 0, 'static_svg_diagrams': 8,
            'original_source_example_positions': [0, 1], 'human_reviewed': False,
            'submission_commit': SUBMISSION_COMMIT, 'cross_question_exposures': 5,
            'partial_answer_exposures': 2, 'mapping_corrections': deepcopy(MAPPING_CORRECTIONS)}


def validate(guides, chemistry):
    if guides != D['guides']:
        raise ValueError('Organic guide or exposure definition changed')
    if canonical(chemistry) != B['chemistry_sha256']:
        raise ValueError('Original chemistry corpus changed')
    questions = chemistry['questions']
    for kid in KIDS:
        guide = guides[kid]
        source = json.loads((SUBMISSION / kid / 'lesson.json').read_text(encoding='utf-8'))
        if guide['knowledge_id'] != kid or guide['subject'] != 'chemistry' or guide['source_examples_first'] is not True:
            raise ValueError('Organic guide identity/order changed: ' + kid)
        if len(guide['examples']) != 2 or guide['human_reviewed'] is not False:
            raise ValueError('Organic lesson scope/review status changed: ' + kid)
        if [example['problem'] for example in source['examples']] != [questions[kid + '-APPLY-' + str(i)]['prompt'] for i in (1, 2)]:
            raise ValueError('Organic original question wording/order changed: ' + kid)
        exposures = {edge['question_id']: edge for edge in cross_exposures(kid)}
        rows = [guide['review_question_ids'], guide['concept_review_question_ids'], guide['diagram']['review_question_ids']] + guide['example_review_question_ids']
        if len(guide['example_review_question_ids']) != 2:
            raise ValueError('Organic example mapping length changed: ' + kid)
        for row in rows:
            if not isinstance(row, list) or len(row) != len(set(row)):
                raise ValueError('Organic exposure mapping malformed: ' + kid)
            for qid in row:
                if qid not in questions:
                    raise ValueError('Organic exposure target missing: ' + qid)
                target = questions[qid]['knowledge_id']
                if target != kid and (qid not in exposures or exposures[qid]['knowledge_id'] != target):
                    raise ValueError('Unapproved cross-topic exposure: ' + qid)
        cross = {qid for row in rows for qid in row if questions[qid]['knowledge_id'] != kid}
        if cross != set(exposures):
            raise ValueError('Organic cross-topic mapping incomplete: ' + kid)
        for path in (SUBMISSION / kid / 'diagram.svg', ROOT / B['submissions'][kid]['asset']):
            if hashlib.sha256(path.read_bytes()).hexdigest() != B['submissions'][kid]['svg_sha256']:
                raise ValueError('Reviewed organic SVG changed: ' + kid)
    if sum(len(example['steps']) for guide in guides.values() for example in guide['examples']) != STEPS:
        raise ValueError('Organic worked-step scope changed')


def extended_meta():
    meta = deepcopy(B['science_meta'])
    meta['lessons'] += 8
    meta['worked_examples'] += 16
    meta['worked_steps'] += STEPS
    meta['static_svg_diagrams'] = B['static_svg_diagrams'] + 8
    meta['outline_deepened_ids'] = meta.get('outline_deepened_ids', []) + list(KIDS)
    meta['recovery_scope'] += ' Eight existing organic functional-reaction topics gain sixteen complete original-question demonstrations and eight fixed SVGs with full text fallback; five bounded cross-topic answer exposures include two partial-answer cases. All original chemistry cards, lessons, questions and the prior 50 science guides remain unchanged.'
    return meta


def project_guides(data, after, chemistry=None):
    if chemistry is not None:
        validate(D['guides'], chemistry)
    out = deepcopy(data)
    old = (not any(kid in out['guides'] for kid in KIDS) and KEY not in out
           and out.get('version') == B['science_version'] and out.get('meta') == B['science_meta']
           and out.get('sources') == B['science_sources'])
    new = (all(out['guides'].get(kid) == D['guides'][kid] for kid in KIDS) and out.get(KEY) == record()
           and out.get('version') == B['science_version'] + '+' + VERSION
           and out.get('meta') == extended_meta() and out.get('sources') == B['science_sources'] + [D['source']])
    if not (old or new):
        raise ValueError('Unknown/partial organic functional-reaction guide or version')
    for kid in KIDS:
        out['guides'].pop(kid, None)
    out.pop(KEY, None)
    out['version'] = B['science_version']
    out['meta'] = deepcopy(B['science_meta'])
    out['sources'] = deepcopy(B['science_sources'])
    if canonical(out) != B['science_sha256']:
        raise ValueError('Science guides changed outside eight organic lessons')
    if after:
        out['guides'].update(deepcopy(D['guides']))
        out[KEY] = record()
        out['version'] += '+' + VERSION
        out['meta'] = extended_meta()
        out['sources'].append(deepcopy(D['source']))
    return out


def extend_guides(data, chemistry):
    return project_guides(data, True, chemistry)
