"""Pinned data-only integration of the accepted synthesis/separation five-lesson packet.

Author input is never executed. Exposure rows follow the rendered concept,
individual example and diagram regions, preserving the original corpus/history.
"""
from copy import deepcopy
from pathlib import Path
import hashlib
import json

ROOT = Path(__file__).resolve().parents[2]
B = json.loads(Path(__file__).with_name('organic_synthesis_separation_five_baseline.json').read_text())
KIDS = tuple(B['submissions'])
VERSION = 'organic-synthesis-separation-five-20261004-v1'
CROSS = {
    'CHEM-ORGC-0015-APPLY-1': ('partial-answer', '仅披露乙醇温和氧化为乙醛的小问；未披露同题2-丙醇氧化产物。'),
    'CHEM-ORGC-0032-APPLY-1': ('partial-answer', '只给出乙酸乙酯这一确定候选的名称或连接；未给出受限枚举的四种总数与其余候选。'),
    'CHEM-ORGC-0004-APPLY-1': ('partial-answer', '明确给出2-丙醇这一C3H8O候选；未列全该题三种构造异构体。'),
}
# The accepted examples area is aggregate. Its representative reason locators
# do not imply that no other example in that same area repeats an answer.
# These three additions preserve source bytes and match the complete rendered
# problem/assumptions/steps/checks/answer/transfer, not just one reason excerpt.
EXAMPLE_CONTACT_SUPPLEMENTS = {
    'CHEM-ORGC-0032': {1: ['CHEM-ORGC-0032-APPLY-1']},
    'CHEM-EXPT-0017': {1: ['CHEM-EXPT-0017-APPLY-1']},
    'CHEM-EXPT-0019': {0: ['CHEM-ORGC-0032-APPLY-1']},
}


def canonical(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def union(*rows):
    return list(dict.fromkeys(q for row in rows for q in row))


def read_source(kid):
    entry = B['submissions'][kid]
    directory = ROOT / 'docs/collaboration/submissions/organic-synthesis-separation-five' / kid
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
    # The current guarded concept panel renders scope, recap and pitfalls together.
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
            raise ValueError('Example supplement exceeds the accepted aggregate exposure: ' + kid)
        g['example_review_question_ids'][index] = union(g['example_review_question_ids'][index], qids)
    g['diagram'] = {'title': s['title'] + '：结构与证据图', 'description': s['diagram']['fallback'], 'nodes': [],
        'review_question_ids': union(exposure['diagram_svg']['question_ids'], exposure['diagram_fallback']['question_ids']),
        'visual': {'kind': 'organic-synthesis-separation-five', 'source': 'fixed-accepted-synthesis-separation-five',
                   'knowledge_id': kid, 'asset': B['submissions'][kid]['asset']}}
    g['review_question_ids'] = union(g['concept_review_question_ids'], *g['example_review_question_ids'], g['diagram']['review_question_ids'])
    external = [q for q in g['review_question_ids'] if not q.startswith(kid + '-APPLY-')]
    if any(q not in CROSS for q in external):
        raise ValueError('Unaccepted cross-topic contact: ' + kid)
    if external:
        g['cross_question_exposures'] = [{'question_id': q, 'knowledge_id': q.split('-APPLY-')[0],
            'scope': CROSS[q][0], 'detail': CROSS[q][1]} for q in external]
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
        declared = {e['question_id']: e for e in g.get('cross_question_exposures', [])}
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
    out['meta']['static_svg_diagrams'] = out['meta'].get('static_svg_diagrams', 0) + len(KIDS)
    out['meta']['outline_deepened_ids'] += list(KIDS)
    out['meta']['recovery_scope'] += ' Five accepted synthesis/separation lessons add 10 source-question demonstrations and 5 fixed SVGs with simultaneous readable text; four partial-answer cross-lesson contacts use region-scoped references. Prior 73 science guides and all original questions remain unchanged.'
    out['organic_synthesis_separation_five_extension'] = {'version': VERSION, 'knowledge_ids': list(KIDS),
        'new_questions': 0, 'new_knowledge_points': 0, 'worked_examples': examples, 'worked_steps': steps,
        'static_svg_diagrams': len(KIDS), 'human_reviewed': False,
        'author_submission_commit': '66c04dc1b563a3790ea65662d50696e0d4bb5750',
        'accepted_content_commit': B['accepted_content_commit'],
        'cross_question_exposures': 4, 'partial_answer_exposures': 4, 'core_answer_exposures': 0}
    out['sources'].append({'id': VERSION, 'supports': list(KIDS), 'scope': 'Previously accepted synthesis/separation five-lesson packet, pinned data-only conversion; original human_reviewed=false is non-blocking provenance.'})
    return out
