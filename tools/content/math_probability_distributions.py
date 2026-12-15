"""Four next missing total probability, discrete distributions, expectation and variance, and hypergeometric sampling guides; additive source-preserving adapter.

No new questions, plotter, scoring or storage behavior. This direct internal
content batch does not modify the fixed external content-workflow contracts.
"""
from copy import deepcopy
from pathlib import Path
import json

HERE = Path(__file__).parent
D = json.loads((HERE / 'math_probability_distributions_revision.json').read_text())
B = json.loads((HERE / 'math_probability_distributions_baseline.json').read_text())
KIDS = tuple(D['knowledge_ids'])
VERSION = D['version']


def validate(math):
    if [len(math['cards']), len(math['questions'])] != B['math_counts']:
        raise ValueError('Unexpected mathematics inventory')
    cards = {c['id']: c for c in math['cards']}
    for qid, question in B['source_questions'].items():
        if math['questions'][qid] != question:
            raise ValueError('Original mathematics question changed: ' + qid)
    for kid in KIDS:
        g = D['guides'][kid]
        if g['knowledge_id'] != kid or g['subject'] != 'math' or not g['source_examples_first']:
            raise ValueError('Guide identity or source order changed: ' + kid)
        if len(g['examples']) != 2 or cards[kid]['examples'] != B['original_examples'][kid]:
            raise ValueError('Two original examples must remain intact: ' + kid)
        for i, ex in enumerate(g['examples']):
            if ex['problem'] != cards[kid]['examples'][i]['zh'] or ex['answer'] != cards[kid]['examples'][i]['analysis']:
                raise ValueError('Original problem or analysis changed: ' + kid)
            if len(ex['steps']) != 8 or any(not t['title'].strip() or not t['body'].strip() for t in ex['steps']):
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


def extend_guides(data, math):
    validate(math)
    counts = [len(data['guides']), sum(len(g['examples']) for g in data['guides'].values()),
              sum(len(e['steps']) for g in data['guides'].values() for e in g['examples'])]
    if data['version'] != B['science_version'] or counts != B['science_counts']:
        raise ValueError('Unexpected prior guide inventory; explicit baseline review required')
    if set(KIDS) & set(data['guides']):
        raise ValueError('Do not replace existing guides')
    out = deepcopy(data)
    out['guides'].update(deepcopy(D['guides']))
    steps = sum(len(e['steps']) for g in D['guides'].values() for e in g['examples'])
    out['version'] += '+' + VERSION
    out['meta']['lessons'] += len(KIDS)
    out['meta']['worked_examples'] += 8
    out['meta']['worked_steps'] += steps
    out['meta']['outline_deepened_ids'] += list(KIDS)
    out['meta']['recovery_scope'] += ' Four next missing total probability, discrete distributions, expectation and variance, and hypergeometric sampling guides add 8 unchanged-source worked examples and 64 reasoning steps with exact region contacts. All prior 240 guides and original question/history data are retained.'
    out['math_probability_distributions_extension'] = {'version': VERSION, 'knowledge_ids': list(KIDS),
        'new_knowledge_points': 0, 'new_questions': 0, 'worked_examples': 8, 'worked_steps': steps,
        'comparison_diagrams': 4, 'native_diagrams_added': 0, 'human_reviewed': False,
        'cross_question_exposures': sum(len(g.get('cross_question_exposures', [])) for g in D['guides'].values()),
        'scope': 'concepts, individual examples and fixed text diagrams have separate contact mappings; no function plotter'}
    out['sources'].append({'id': VERSION, 'supports': list(KIDS), 'sources': deepcopy(D['sources']),
        'scope': 'Original mathematics examples with expanded reasoning and boundary checks; reading and self-report are not independent mastery.'})
    return out
