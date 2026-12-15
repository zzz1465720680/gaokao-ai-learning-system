"""Four next missing powers, logarithms, root-location and complex guides, preserving all prior source objects.

The fixed content-workflow v1 and external author packets are not involved.
This adapter adds guides only; it does not rewrite math questions or history.
"""
from copy import deepcopy
from pathlib import Path
import hashlib
import json

HERE = Path(__file__).parent
D = json.loads((HERE / 'math_powers_roots_complex_revision.json').read_text())
B = json.loads((HERE / 'math_powers_roots_complex_baseline.json').read_text())
KIDS = tuple(D['knowledge_ids'])
VERSION = D['version']


def canonical(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def validate(math):
    if canonical(math) != B['math_sha256']:
        raise ValueError('Original mathematics corpus changed; explicit review required')
    cards = {c['id']: c for c in math['cards']}
    for kid in KIDS:
        g = D['guides'][kid]
        if g['knowledge_id'] != kid or g['subject'] != 'math' or not g['source_examples_first']:
            raise ValueError('Guide identity or source order changed: ' + kid)
        if len(g['examples']) != 2 or cards[kid]['examples'] != B['original_examples'][kid]:
            raise ValueError('Two original examples must remain intact: ' + kid)
        for i, ex in enumerate(g['examples']):
            if ex['problem'] != cards[kid]['examples'][i]['zh'] or ex['answer'] != cards[kid]['examples'][i]['analysis']:
                raise ValueError('Original problem or analysis changed: ' + kid)
            if len(ex['steps']) < 6 or any(not t['title'].strip() or not t['body'].strip() for t in ex['steps']):
                raise ValueError('Substantive step sequence missing: ' + kid)
        rows = [g['concept_review_question_ids'], *g['example_review_question_ids'], g['diagram']['review_question_ids']]
        if set(g['review_question_ids']) != set(q for row in rows for q in row):
            raise ValueError('Region union differs from declared references: ' + kid)
        cross = {e['question_id']: e for e in g.get('cross_question_exposures', [])}
        actual = {q for q in g['review_question_ids'] if math['questions'][q]['knowledge_id'] != kid}
        if actual != set(cross):
            raise ValueError('Cross-course reference mismatch: ' + kid)
        for qid, edge in cross.items():
            if edge['knowledge_id'] != math['questions'][qid]['knowledge_id'] or edge['scope'] not in ('core-answer', 'partial-answer') or not edge['detail'].strip():
                raise ValueError('Invalid cross-course scope: ' + kid)
            if not any(qid in row for row in rows):
                raise ValueError('Cross-course link lacks an actual rendered region: ' + kid)


def extend_guides(data, math):
    validate(math)
    if canonical(data) != B['science_sha256']:
        raise ValueError('Prior science content changed; explicit baseline review required')
    if set(KIDS) & set(data['guides']):
        raise ValueError('Do not replace any existing guide')
    out = deepcopy(data)
    out['guides'].update(deepcopy(D['guides']))
    steps = sum(len(e['steps']) for g in D['guides'].values() for e in g['examples'])
    out['version'] += '+' + VERSION
    out['meta']['lessons'] += len(KIDS)
    out['meta']['worked_examples'] += 8
    out['meta']['worked_steps'] += steps
    out['meta']['outline_deepened_ids'] += list(KIDS)
    out['meta']['recovery_scope'] += ' Four next missing mathematics guides add 8 unchanged-source worked examples and 64 reasoning steps, with exact rendered-region contacts. All prior 101 guides and original question/history data are retained.'
    out['math_powers_roots_complex_extension'] = {'version': VERSION, 'knowledge_ids': list(KIDS),
        'new_knowledge_points': 0, 'new_questions': 0, 'worked_examples': 8, 'worked_steps': steps,
        'comparison_diagrams': 4, 'native_diagrams_added': 0, 'human_reviewed': False,
        'cross_question_exposures': sum(len(g.get('cross_question_exposures', [])) for g in D['guides'].values()),
        'scope': 'concepts, each example, and fixed text diagrams are separately mapped; no function plotter'}
    out['sources'].append({'id': VERSION, 'supports': list(KIDS), 'sources': deepcopy(D['sources']),
        'scope': 'Original production mathematics examples with expanded proofs and boundary checks; reading and self-report are not independent mastery.'})
    return out
