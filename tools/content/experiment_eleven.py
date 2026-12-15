"""Pinned data-only classroom integration of two previously accepted packets.

Reuses accepted source bytes and SVGs. Region maps describe the actual concept
panel, each complete example and the combined diagram/fallback panel.
"""
from copy import deepcopy
from pathlib import Path
import hashlib
import json

ROOT = Path(__file__).resolve().parents[2]
B = json.loads(Path(__file__).with_name('experiment_eleven_baseline.json').read_text())
KIDS = tuple(B['submissions'])
VERSION = 'experiment-eleven-20261004-v1'
CROSS = {
    'CHEM-EXPT-0009-APPLY-2': ('core-answer', '概念与图解明确给出取样液被残水稀释、同体积少带溶质、定容浓度偏低；例2另按部分答案记录。'),
    'CHEM-BASE-0018-APPLY-1': ('core-answer', '概念、例1及图解给出酸性高锰酸根与Fe2+的完整配平式及1:5关系；例2仅按部分答案记录。'),
    'CHEM-PRIN-0008-APPLY-2': ('core-answer', '明确给出催化剂可参与中间步骤、随后再生、在总反应中不净消耗的完整判断。'),
    'CHEM-EXPT-0021-APPLY-2': ('core-answer', '仅概念面板明确给出三次结果接近不能替代不加催化剂对照的判断；不扩散到例题或图解。'),
}
# Aggregate reason locators are representative rather than exhaustive. These
# accepted sentences repeat concrete answer information in the second example.
# The unchanged renderer also appends each mapped own question's full current
# reference, so those own-question contacts become full reference views.
EXAMPLE_CONTACT_SUPPLEMENTS = {
    'CHEM-EXPT-0010': {1: ['CHEM-EXPT-0010-APPLY-1']},
    'CHEM-EXPT-0012': {1: ['CHEM-EXPT-0012-APPLY-1', 'CHEM-BASE-0018-APPLY-1']},
    'CHEM-EXPT-0013': {1: ['CHEM-EXPT-0013-APPLY-1']},
    'CHEM-EXPT-0014': {1: ['CHEM-EXPT-0014-APPLY-1']},
    'CHEM-EXPT-0021': {1: ['CHEM-EXPT-0021-APPLY-1']},
    'CHEM-EXPT-0023': {1: ['CHEM-EXPT-0023-APPLY-1']},
}
EXAMPLE_PARTIAL_CROSS = {
    'CHEM-EXPT-0011': {1: {'CHEM-EXPT-0009-APPLY-2': '本例核对仅对照0009的取样液稀释与滴定管标准液稀释的对象差异，未在本区域完整展开少带溶质到定容偏低的判断。'}},
    'CHEM-EXPT-0012': {1: {'CHEM-BASE-0018-APPLY-1': '本例仅复用n(MnO4−)=n剩余Fe2+/5及n算=5n(MnO4−)的1:5关系，未呈现原题完整离子配平式。'}},
}


def canonical(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def union(*rows):
    return list(dict.fromkeys(q for row in rows for q in row))


def read_source(kid):
    entry = B['submissions'][kid]
    directory = ROOT / 'docs/collaboration/submissions' / entry['batch'] / kid
    for name, key in [('lesson.json', 'lesson_sha256'), ('diagram.svg', 'svg_sha256')]:
        if hashlib.sha256((directory / name).read_bytes()).hexdigest() != entry[key]:
            raise ValueError('Accepted source changed: ' + kid + '/' + name)
    if hashlib.sha256((ROOT / entry['asset']).read_bytes()).hexdigest() != entry['svg_sha256']:
        raise ValueError('Runtime SVG differs from accepted source: ' + kid)
    return json.loads((directory / 'lesson.json').read_text())


def converted_guide(kid):
    s = read_source(kid)
    if (s['knowledge_id'], s['schema'], s['status'], s['human_reviewed']) != (kid, 'content-workflow-1', 'AUTHOR_DRAFT', False):
        raise ValueError('Identity, accepted schema or review status changed: ' + kid)
    g = {key: deepcopy(s[key]) for key in ('knowledge_id', 'status', 'human_reviewed', 'title', 'scope', 'pitfalls', 'recap')}
    g.update(subject='chemistry', source_examples_first=True)
    g['concept_review'] = [{key: c[key] for key in ('title', 'body')} for c in s['concepts']]
    g['scope'] += [c['title'] + '：' + c['body'] for c in g['concept_review']]
    g['examples'] = []
    for i, e in enumerate(s['examples']):
        ex = {key: deepcopy(e[key]) for key in ('problem', 'answer', 'assumptions', 'checks', 'transfer')}
        ex.update(id=kid + '-worked-' + str(i + 1), title='原题完整示范 ' + str(i + 1),
                  question_preview='展开后查看原题、前提与完整推导。')
        ex['steps'] = [{'title': '步骤 ' + str(j + 1), 'body': st} for j, st in enumerate(e['steps'])]
        ex['problem'] += '\n前提与模型：\n' + '\n'.join(ex['assumptions'])
        ex['answer'] += '\n自查：\n' + '\n'.join(ex['checks'])
        g['examples'].append(ex)
    if len(g['examples']) != 2:
        raise ValueError('Only the two accepted frozen examples are allowed')
    exposure = s['exposure']
    g['concept_review_question_ids'] = union(exposure['concepts']['question_ids'], exposure['other_text']['question_ids'])
    g['example_review_question_ids'] = [union([r['question_id'] for r in exposure['examples']['reasons']
        if r['locator'].startswith('/examples/' + str(i) + '/')]) for i in range(2)]
    if set(union(*g['example_review_question_ids'])) != set(exposure['examples']['question_ids']):
        raise ValueError('Example reason cannot be located: ' + kid)
    for index, qids in EXAMPLE_CONTACT_SUPPLEMENTS.get(kid, {}).items():
        if not set(qids) <= set(exposure['examples']['question_ids']):
            raise ValueError('Example supplement exceeds accepted aggregate exposure: ' + kid)
        g['example_review_question_ids'][index] = union(g['example_review_question_ids'][index], qids)
    g['diagram'] = {'title': s['title'] + '：实验与推导图', 'description': s['diagram']['fallback'], 'nodes': [],
        'review_question_ids': union(exposure['diagram_svg']['question_ids'], exposure['diagram_fallback']['question_ids']),
        'visual': {'kind': 'experiment-eleven', 'source': 'fixed-accepted-experiment-eleven',
                   'knowledge_id': kid, 'asset': B['submissions'][kid]['asset']}}
    g['review_question_ids'] = union(g['concept_review_question_ids'], *g['example_review_question_ids'], g['diagram']['review_question_ids'])
    external = [q for q in g['review_question_ids'] if not q.startswith(kid + '-APPLY-')]
    if any(q not in CROSS for q in external):
        raise ValueError('Unaccepted cross-topic contact: ' + kid)
    g['cross_question_exposures'] = [{'question_id': q, 'knowledge_id': q.split('-APPLY-')[0],
        'scope': CROSS[q][0], 'detail': CROSS[q][1]} for q in external]
    g['example_cross_question_exposures'] = []
    for i, qids in enumerate(g['example_review_question_ids']):
        rows = [deepcopy(row) for row in g['cross_question_exposures'] if row['question_id'] in qids]
        for row in rows:
            detail = EXAMPLE_PARTIAL_CROSS.get(kid, {}).get(i, {}).get(row['question_id'])
            if detail:
                row.update(scope='partial-answer', detail=detail)
        g['example_cross_question_exposures'].append(rows)
    g['sources'] = deepcopy(s['sources'])
    g['source'] = '原创协作稿，经内容接纳与集成核验；未经独立教师审校。来源：' + '；'.join(
        row.get('title', row.get('id', '来源')) + ' ' + row['url'] for row in s['sources'])
    return g


def extend_guides(data, chemistry):
    if canonical(data) != B['science_sha256'] or canonical(chemistry) != B['chemistry_sha256']:
        raise ValueError('Baseline corpus changed; explicit integration review required')
    guides = {kid: converted_guide(kid) for kid in KIDS}
    for kid, g in guides.items():
        s = read_source(kid)
        for i, e in enumerate(s['examples']):
            q = chemistry['questions'][kid + '-APPLY-' + str(i + 1)]
            if e['problem'] != q['prompt'] or s['original_questions'][i] != q:
                raise ValueError('Original question changed: ' + q['id'])
        declared = {e['question_id']: e for e in g['cross_question_exposures']}
        actual = {q for q in g['review_question_ids'] if chemistry['questions'][q]['knowledge_id'] != kid}
        if actual != set(declared) or any(declared[q]['knowledge_id'] != chemistry['questions'][q]['knowledge_id'] for q in actual):
            raise ValueError('Invalid cross-question declaration: ' + kid)
    out = deepcopy(data)
    if set(guides) & set(out['guides']):
        raise ValueError('Cannot replace an existing guide')
    out['guides'].update(guides)
    examples = sum(len(g['examples']) for g in guides.values())
    steps = sum(len(e['steps']) for g in guides.values() for e in g['examples'])
    out['version'] += '+' + VERSION
    out['meta']['lessons'] += len(KIDS)
    out['meta']['worked_examples'] += examples
    out['meta']['worked_steps'] += steps
    out['meta']['static_svg_diagrams'] += len(KIDS)
    out['meta']['outline_deepened_ids'] += list(KIDS)
    out['meta']['recovery_scope'] += ' Eleven accepted experiment/quantitative lessons add 22 original-question demonstrations, 121 steps and 11 fixed SVGs with simultaneous readable fallback. Four bounded cross-lesson contacts include one concept-only edge and two example-specific partial-answer views. The previous 90 science guides, original question corpus and history remain unchanged.'
    out['experiment_eleven_extension'] = {'version': VERSION, 'knowledge_ids': list(KIDS),
        'new_questions': 0, 'new_knowledge_points': 0, 'worked_examples': examples, 'worked_steps': steps,
        'static_svg_diagrams': len(KIDS), 'human_reviewed': False,
        'accepted_baseline_commit': B['baseline_commit'],
        'author_submission_commits': ['472018a589e83e0ff9ce52c6ed241a0db88e3767', 'b36116b02488005261bd31b1019371a4c0988f22'],
        'quantitative_input': 'Accepted maintainer-completed bytes, not the original author WIP',
        'cross_question_exposures': 4, 'core_answer_edges': 4, 'partial_answer_example_views': 2,
        'same_lesson_example_mapping_supplements': 6, 'concept_only_cross_edges': 1}
    out['sources'].append({'id': VERSION, 'supports': list(KIDS), 'scope': 'Two previously accepted packets, pinned data-only conversion; original review/provenance fields are preserved without a teacher-review completion gate.'})
    return out
