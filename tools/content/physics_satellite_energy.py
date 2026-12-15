"""Next four satellite, Kepler, geostationary and friction-energy guides, preserving original cards, questions and first batch.

Known-condition figures have no exposure side effects; solution figures are
inside the corresponding existing guarded reference regions. No new questions.
"""
from copy import deepcopy
from pathlib import Path
import json
HERE = Path(__file__).parent
D = json.loads((HERE / 'physics_satellite_energy_revision.json').read_text())
B = json.loads((HERE / 'physics_satellite_energy_baseline.json').read_text())
A = json.loads((HERE / 'physics_satellite_energy_figures.json').read_text())
from content.physics_energy_gravitation import F as PREVIOUS_FIGURES
F = deepcopy(PREVIOUS_FIGURES)
F['version'] = str(F['version']) + '+' + D['version']
for key in ['knowledge_ids', 'new_knowledge_ids', 'examples', 'questions']:
    F[key] += deepcopy(A[key])
if set(F['figures']) & set(A['figures']):
    raise ValueError('Do not replace existing figure keys')
F['figures'].update(deepcopy(A['figures']))
KIDS = tuple(D['knowledge_ids'])
VERSION = D['version']

def counts(guides):
    return [len(guides), sum(len(g['examples']) for g in guides.values()),
            sum(len(e['steps']) for g in guides.values() for e in g['examples'])]

def validate(physics):
    if [len(physics['cards']),len(physics['lessons']),len(physics['questions'])] != B['physics_counts']:
        raise ValueError('Unexpected physics source inventory')
    cards = {c['id']:c for c in physics['cards']}; lessons={l['id']:l for l in physics['lessons']}
    for kid in KIDS:
        if cards[kid] != B['source_cards'][kid] or lessons[kid] != B['source_lessons'][kid]:
            raise ValueError('Source card or lesson changed: '+kid)
        g = D['guides'][kid]
        if g['knowledge_id'] != kid or g['subject'] != 'physics' or g['source_examples_first'] is not True:
            raise ValueError('Guide identity/source order changed: '+kid)
        if len(g['examples']) != 2 or len(cards[kid]['examples']) != 1:
            raise ValueError('Expected one mother and one training demonstration: '+kid)
        c=cards[kid]
        for e,problem,answer in [(g['examples'][0],c['examples'][0]['zh'],c['examples'][0]['analysis']),
                                  (g['examples'][1],c['trainItems'][0],c['trainItems'][1])]:
            if e['problem'] != problem or e['answer'] != answer:
                raise ValueError('Original problem or answer changed: '+kid)
            if len(e['steps']) != 8 or any(not s['title'].strip() or not s['body'].strip() for s in e['steps']):
                raise ValueError('Incomplete worked steps: '+kid)
        if len(g['concept_review']) < 8 or any(c['title']+'：'+c['body'] not in g['scope'] for c in g['concept_review']):
            raise ValueError('Concept text must render in scope: '+kid)
        rows=[g['concept_review_question_ids'],*g['example_review_question_ids'],g['diagram']['review_question_ids']]
        if len(rows)!=4 or any(not isinstance(r,list) or len(r)!=len(set(r)) for r in rows):
            raise ValueError('Malformed region rows: '+kid)
        if len(g['review_question_ids'])!=len(set(g['review_question_ids'])) or set(g['review_question_ids'])!={q for row in rows for q in row}:
            raise ValueError('Region union differs: '+kid)
        if any(q not in physics['questions'] for row in rows for q in row):
            raise ValueError('Unknown question reference: '+kid)
        cross={x['question_id']:x for x in g.get('cross_question_exposures',[])}
        actual={q for row in rows for q in row if physics['questions'][q]['knowledge_id']!=kid}
        if actual!=set(cross):raise ValueError('Undeclared cross-course reference: '+kid)
        for q,edge in cross.items():
            if edge['knowledge_id']!=physics['questions'][q]['knowledge_id'] or edge['scope'] not in ['partial-answer','core-answer'] or not edge['detail'].strip():
                raise ValueError('Invalid bounded cross-course contact: '+kid)
        if kid+'-practice' not in g['example_review_question_ids'][1]:
            raise ValueError('Training demonstration must reference its original question: '+kid)
    for qid,q in B['source_questions'].items():
        if physics['questions'][qid]!=q:raise ValueError('Original question changed: '+qid)
    for row in F['examples']:
        c=cards[row['knowledge_id']]
        if row['problem'] not in [c['examples'][0]['zh'],c['trainItems'][0]]:
            raise ValueError('Figure source problem changed: '+row['knowledge_id'])
        for key in ['given','solution']:
            if row.get(key) and F['figures'][row[key]]['stage']!=key:
                raise ValueError('Figure stage mismatch')
    for row in F['questions']:
        q=physics['questions'][row['question_id']]
        if row['prompt']!=q['prompt'] or row.get('context','')!=q.get('context',''):
            raise ValueError('Figure question text changed: '+q['id'])
        if row.get('given') and F['figures'][row['given']]['stage']!='given':
            raise ValueError('Solution image cannot enter question preview')

def extend_guides(data,physics):
    validate(physics)
    if data['version']!=B['science_version'] or counts(data['guides'])!=B['science_counts']:
        raise ValueError('Prior guide baseline changed; merge current sources before applying')
    if set(KIDS)&set(data['guides']):raise ValueError('Do not replace existing guides')
    ready=set(data['guides'])
    if [k for k in physics['order'] if k not in ready][:4]!=list(KIDS):
        raise ValueError('These are no longer the first four missing physics guides')
    for kid in KIDS:
        if not set(B['source_cards'][kid]['prereq'])<=ready:raise ValueError('Prerequisite not ready: '+kid)
        ready.add(kid)
    out=deepcopy(data);out['guides'].update(deepcopy(D['guides']));out['version']+='+'+VERSION
    n=counts(D['guides'])
    for key,delta in zip(['lessons','worked_examples','worked_steps'],n):out['meta'][key]+=delta
    out['meta']['outline_deepened_ids']+=list(KIDS)
    out['meta']['recovery_scope']+=' Four next prerequisite-ready physics circular satellites, elliptical Kepler orbits, geostationary conditions and friction-energy accounting lessons add unchanged mother and training demonstrations with precise reference contacts. Known-condition diagrams appear at reading time; all previous 293 guides remain unchanged.'
    out['physics_satellite_energy_extension']={'version':VERSION,'knowledge_ids':list(KIDS),
        'new_knowledge_points':0,'new_questions':0,'worked_examples':n[1],'worked_steps':n[2],
        'original_mother_examples':4,'original_training_demonstrations':4,
        'static_svg_diagrams':len(A['figures']),'native_diagrams_added':0,'human_reviewed':False,
        'scope':'Bounded original content and local staged figures only; reference exposure is not independent mastery.'}
    out['sources'].append({'id':VERSION,'supports':list(KIDS),'sources':deepcopy(D['sources']),
        'scope':'Original cards/questions retained; reading original training demonstrations removes independent first-attempt eligibility.'})
    return out

def build_figures(root):
    (root/'js/data/physicsKinematicsFigures.js').write_text('/* Generated by tools/build_teaching_guides.py; fixed physics figures. */\nwindow.PHYSICS_KINEMATICS_FIGURES = '+json.dumps(F,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
