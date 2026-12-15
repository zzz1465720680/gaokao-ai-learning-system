"""Pinned, reversible integration of six accepted organic-chemistry lessons.

The original chemistry corpus is read-only. Cross-topic answer exposures are
explicitly bounded by target knowledge ID and core/partial-answer scope.
"""
from copy import deepcopy
from pathlib import Path
import hashlib
import json

HERE = Path(__file__).parent
ROOT = HERE.parents[1]
SUBMISSION = ROOT / 'docs/collaboration/submissions/organic-structure-evidence'
B = json.loads((HERE / 'organic_structure_evidence_baseline.json').read_text(encoding='utf-8'))
KIDS = tuple('CHEM-ORGC-' + suffix for suffix in ('0001', '0003', '0004', '0005', '0029', '0030'))
VERSION = 'organic-structure-evidence-20261003-v1'
KEY = 'organic_structure_evidence_extension'
VISUAL_SOURCE = 'fixed-collaborator-organic-structure-evidence'
SUBMISSION_COMMIT = '6bcb086e667a293fc2cc6c6560869fc6253b1e02'
MAPPING_CORRECTIONS = [{
    'knowledge_id': 'CHEM-ORGC-0030', 'example_index': 1,
    'question_id': 'CHEM-ORGC-0030-APPLY-1', 'scope': 'core-answer',
    'detail': '第二个深讲示范的前提与正文明确给出上一题分子式 C₂H₆O，因此同步登记本课第一题的答案接触；不改原投稿或增加跨课边。',
    'source': 'maintainer-integration-review-20261003',
}]


def canonical(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def cross_exposures(kid):
    edges = {
        'CHEM-ORGC-0001': [
            ('CHEM-ORGC-0030', 2, 'core-answer', '已讲解乙醇与二甲醚同为 C₂H₆O 而连接不同的反例，透露分子式不能唯一确定结构的核心答案。')],
        'CHEM-ORGC-0029': [
            ('CHEM-ORGC-0001', 1, 'core-answer', '已直接给出乙醇与二甲醚的连接、相同分子式及醇/醚官能团区别，透露该题核心答案。'),
            ('CHEM-ORGC-0030', 2, 'partial-answer', '已接触乙醇与二甲醚同式异连接这一关键反例；未完整讲解燃烧求式与结构非唯一性的论证，属于部分答案接触。')],
        'CHEM-ORGC-0030': [
            ('CHEM-ORGC-0001', 1, 'core-answer', '已直接展示乙醇与二甲醚的连接及官能团区别，透露该题同式异连接的核心答案。')],
    }
    return [{'question_id': target + '-APPLY-' + str(number), 'knowledge_id': target, 'scope': scope, 'detail': detail}
            for target, number, scope, detail in edges.get(kid, [])]


def converted_guide(kid):
    path = SUBMISSION / kid / 'lesson.json'
    if hashlib.sha256(path.read_bytes()).hexdigest() != B['submissions'][kid]['lesson_sha256']:
        raise ValueError('Organic submission changed; review and mapping required: ' + kid)
    guide = json.loads(path.read_text(encoding='utf-8'))
    # Project retained rich fields into the renderer's visible, accessible text.
    guide['scope'] += [concept['title'] + '：' + concept['body'] for concept in guide['concept_review']]
    for example in guide['examples']:
        # Only the original question stem is safe before the exposure save.
        example['question_preview'] = example['problem']
        example['problem'] += '\n前提与模型：\n' + '\n'.join(example['assumptions'])
        example['answer'] += '\n自查：\n' + '\n'.join(example['checks'])
    guide['diagram']['visual'] = {'kind': 'organic-structure-evidence', 'source': VISUAL_SOURCE,
                                  'knowledge_id': kid, 'asset': B['submissions'][kid]['asset']}
    guide['source'] = '原创协作稿，经集成核验；未经独立教师审校。来源：' + '；'.join(
        source['title'] + ' ' + source['url'] for source in guide['sources'])
    # The second combustion example reveals Q1's molecular formula. Preserve the
    # submission and record this one bounded, local mapping correction separately.
    for correction in MAPPING_CORRECTIONS:
        if correction['knowledge_id'] == kid:
            guide['example_review_question_ids'][correction['example_index']].append(correction['question_id'])
    edges = cross_exposures(kid)
    if edges:
        guide['cross_question_exposures'] = edges
    return guide


D = {'guides': {kid: converted_guide(kid) for kid in KIDS}, 'source': {
    'id': 'organic-structure-evidence-collaborator-6bcb086', 'commit': SUBMISSION_COMMIT,
    'supports': list(KIDS),
    'maintainer_edits': 'docs/reviews/organic-structure-evidence-20261003/maintainer-edits.json',
    'scope': 'Six existing organic chemistry topics, twelve original examples, 59 worked steps, six fixed SVGs and full text fallback. Two recorded wording corrections; one explicit local exposure correction for the second combustion example; four bounded cross-question exposure edges. No new questions or teacher certification.'}}


def record():
    return {'version': VERSION, 'knowledge_ids': list(KIDS), 'new_knowledge_points': 0,
            'new_questions': 0, 'worked_examples': 12, 'worked_steps': 59,
            'native_diagrams': 0, 'static_svg_diagrams': 6,
            'original_source_example_positions': [0, 1], 'human_reviewed': False,
            'submission_commit': SUBMISSION_COMMIT, 'cross_question_exposures': 4,
            'partial_answer_exposures': 1, 'mapping_corrections': deepcopy(MAPPING_CORRECTIONS)}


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
        rows = [guide['review_question_ids'], guide['diagram']['review_question_ids']] + guide['example_review_question_ids']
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
    if sum(len(example['steps']) for guide in guides.values() for example in guide['examples']) != 59:
        raise ValueError('Organic worked-step scope changed')


def extended_meta():
    meta = deepcopy(B['science_meta'])
    meta['lessons'] += 6
    meta['worked_examples'] += 12
    meta['worked_steps'] += 59
    meta['static_svg_diagrams'] = B['static_svg_diagrams'] + 6
    meta['outline_deepened_ids'] = meta.get('outline_deepened_ids', []) + list(KIDS)
    meta['recovery_scope'] += ' Six existing organic structure/evidence topics gain twelve complete original-question demonstrations and six fixed SVGs with full text fallback; four bounded cross-topic answer exposures include one partial-answer case. All original chemistry cards, lessons, questions and the prior 44 science guides remain unchanged.'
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
        raise ValueError('Unknown/partial organic structure/evidence guide or version')
    for kid in KIDS:
        out['guides'].pop(kid, None)
    out.pop(KEY, None)
    out['version'] = B['science_version']
    out['meta'] = deepcopy(B['science_meta'])
    out['sources'] = deepcopy(B['science_sources'])
    if canonical(out) != B['science_sha256']:
        raise ValueError('Science guides changed outside six organic lessons')
    if after:
        out['guides'].update(deepcopy(D['guides']))
        out[KEY] = record()
        out['version'] += '+' + VERSION
        out['meta'] = extended_meta()
        out['sources'].append(deepcopy(D['source']))
    return out


def extend_guides(data, chemistry):
    return project_guides(data, True, chemistry)
