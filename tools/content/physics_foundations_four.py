"""Four earliest missing physics foundations, additive and source preserving.

Each physics card has one mother example. The second demonstration is its
existing training question, not an invented second mother example. Runtime
region contacts are explicit; no card, formal question or old guide changes.
"""
from copy import deepcopy
from pathlib import Path
import json
HERE = Path(__file__).parent
D = json.loads((HERE / 'physics_foundations_four_revision.json').read_text())
B = json.loads((HERE / 'physics_foundations_four_baseline.json').read_text())
KIDS = tuple(D['knowledge_ids'])
VERSION = D['version']

def validate(physics):
    if [len(physics['cards']), len(physics['lessons']), len(physics['questions'])] != B['physics_counts']:
        raise ValueError('Unexpected physics source inventory')
    cards = {c['id']: c for c in physics['cards']}
    lessons = {l['id']: l for l in physics['lessons']}
    for kid in KIDS:
        if cards[kid] != B['source_cards'][kid] or lessons[kid] != B['source_lessons'][kid]:
            raise ValueError('Source card or lesson changed: ' + kid)
        g = D['guides'][kid]
        if g['knowledge_id'] != kid or g['subject'] != 'physics' or g['source_examples_first'] is not True:
            raise ValueError('Guide identity/source order changed: ' + kid)
        if len(g['examples']) != 2 or len(cards[kid]['examples']) != 1:
            raise ValueError('Expected one mother example and one training demonstration: ' + kid)
        source = cards[kid]
        for ex, problem, answer in [(g['examples'][0], source['examples'][0]['zh'], source['examples'][0]['analysis']),
                                     (g['examples'][1], source['trainItems'][0], source['trainItems'][1])]:
            if ex['problem'] != problem or ex['answer'] != answer:
                raise ValueError('Original question or answer changed: ' + kid)
            if not 6 <= len(ex['steps']) <= 8 or any(not x['title'].strip() or not x['body'].strip() for x in ex['steps']):
                raise ValueError('Missing substantive worked steps: ' + kid)
        if len(g['concept_review']) < 6 or any(x['title']+'：'+x['body'] not in g['scope'] for x in g['concept_review']):
            raise ValueError('Concept text must render in existing scope: ' + kid)
        rows = [g['concept_review_question_ids'], *g['example_review_question_ids'], g['diagram']['review_question_ids']]
        if len(rows) != 4 or set(g['review_question_ids']) != {q for row in rows for q in row}:
            raise ValueError('Region union differs from declared references: ' + kid)
        if any(not isinstance(row, list) or len(row) != len(set(row)) for row in rows):
            raise ValueError('Malformed or duplicate region references: ' + kid)
        cross = {x['question_id']: x for x in g.get('cross_question_exposures', [])}
        actual_cross = {q for row in rows for q in row if q in physics['questions'] and physics['questions'][q]['knowledge_id'] != kid}
        if actual_cross != set(cross) or any(q not in physics['questions'] for row in rows for q in row):
            raise ValueError('Undeclared physics reference: ' + kid)
        for qid, edge in cross.items():
            if edge['knowledge_id'] != physics['questions'][qid]['knowledge_id'] or edge['scope'] != 'partial-answer' or not edge['detail'].strip():
                raise ValueError('Invalid bounded cross-course contact: ' + kid)
        if g['example_review_question_ids'][1] != [kid+'-practice']:
            raise ValueError('Training demonstration must map to its original question: ' + kid)
    for qid, q in B['source_questions'].items():
        if physics['questions'][qid] != q:
            raise ValueError('Original physics question changed: ' + qid)

def extend_guides(data, physics):
    validate(physics)
    counts = [len(data['guides']), sum(len(g['examples']) for g in data['guides'].values()),
              sum(len(e['steps']) for g in data['guides'].values() for e in g['examples'])]
    if data['version'] != B['science_version'] or counts != B['science_counts']:
        raise ValueError('Unexpected prior guide baseline; review current integration before applying')
    if set(KIDS) & set(data['guides']):
        raise ValueError('Do not replace existing guides')
    out = deepcopy(data)
    out['guides'].update(deepcopy(D['guides']))
    n = sum(len(e['steps']) for g in D['guides'].values() for e in g['examples'])
    out['version'] += '+' + VERSION
    out['meta']['lessons'] += 4
    out['meta']['worked_examples'] += 8
    out['meta']['worked_steps'] += n
    out['meta']['outline_deepened_ids'] += list(KIDS)
    out['meta']['recovery_scope'] += ' Four earliest missing physics foundations add four unchanged mother examples and four unchanged training-question demonstrations, with exact region contacts and four fixed SVGs with simultaneous readable fallback. Original physics cards/questions and all prior 261 guides are retained.'
    out['physics_foundations_four_extension'] = {'version': VERSION, 'knowledge_ids': list(KIDS),
        'new_knowledge_points': 0, 'new_questions': 0, 'worked_examples': 8, 'worked_steps': n,
        'original_mother_examples': 4, 'original_training_demonstrations': 4,
        'static_svg_diagrams': 4, 'native_diagrams_added': 0, 'human_reviewed': False,
        'cross_question_exposures': 2,
        'scope': 'Fixed content only; exact concept/example/diagram contacts and two bounded physics partial-answer edges; no new plotter or mastery credit.'}
    out['sources'].append({'id': VERSION, 'supports': list(KIDS), 'sources': deepcopy(D['sources']),
        'scope': 'Existing source wording expanded into explanations; exposure to reference is not independent mastery.'})
    return out
