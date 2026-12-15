"""Extend an existing solution-preparation card with complete reasoning, not new testing."""
from copy import deepcopy
from fractions import Fraction as F
from pathlib import Path
import json,hashlib
HERE=Path(__file__).parent
D=json.loads((HERE/'chemistry_solution_preparation_revision.json').read_text(encoding='utf-8'))
B=json.loads((HERE/'chemistry_solution_preparation_baseline.json').read_text(encoding='utf-8'))
KID=D['knowledge_id'];VERSION=D['version'];KEY='chemistry_solution_preparation_extension'
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def exact_values():return {'original_n_mol':str(F('0.2000')*F('.2500')),'original_mass_g':str(F('0.2000')*F('.2500')*F('58.50')),'hydrate_target_n_mol':str(F('.1')*F('.1')),'hydrate_mass_g':str(F('.01')*250),'wrong_hydrate_moles':str(F('1.6')/250),'wrong_hydrate_concentration':str((F('1.6')/250)/F('.1')),'overshoot_concentration':str(F('.01')/F('.102')),'remaining_n_after_2ml_removal':str(F('.01')*F('.100')/F('.102')),'remaining_concentration':str(F('.01')*F('.100')/F('.102')/F('.100'))}
def record():return {'version':VERSION,'knowledge_id':KID,'new_knowledge_points':0,'new_questions':0,'worked_examples':2,'worked_steps':14,'native_diagrams':1,'original_source_example_positions':[0,1],'human_reviewed':False,'independent_ai_content_review':'passed','actual_experiment_verified':False,'exact_model_values':exact_values()}
def validate(guide,chemistry):
    if guide!=D['guide'] or guide.get('subject')!='chemistry' or guide.get('source_examples_first') is not True:raise ValueError('Preparation guide/body/order drift')
    qids=[KID+'-APPLY-1',KID+'-APPLY-2']
    if guide.get('review_question_ids')!=qids or guide.get('example_review_question_ids')!=[qids,[]]:raise ValueError('Preparation reference scope changed')
    if len(guide['examples'])!=2 or sum(len(e['steps']) for e in guide['examples'])!=14:raise ValueError('Preparation example/step scope changed')
    if [c for c in chemistry['cards'] if c['id']==KID]!=[B['chemistry_card']] or [l for l in chemistry['lessons'] if l['id']==KID]!=[B['chemistry_lesson']] or {k:q for k,q in chemistry['questions'].items() if q['knowledge_id']==KID}!=B['chemistry_questions']:raise ValueError('Original chemistry card, lesson or questions changed')
    v=guide['diagram']['visual'];expected=[(F(1,100),F(1,10),F(1,10)),(F(4,625),F(1,10),F(8,125)),(F(1,100),F(51,500),F(5,51)),(F(1,102),F(1,10),F(5,51))]
    if v.get('kind')!='solution-preparation-ledger' or v.get('source')!='fixed-teaching-model-not-measurement' or len(v['procedure']['steps'])!=7 or [(F(s['moles']),F(s['litres']),F(s['concentration'])) for s in v['states']]!=expected:raise ValueError('Only reviewed fixed preparation models are supported')
    if D['exact_values']!=exact_values():raise ValueError('Preparation rational calculation drift')
def extended_meta():
    out=deepcopy(B['science_meta']);out['lessons']+=1;out['worked_examples']+=2;out['worked_steps']+=14;out['native_diagrams']+=1;out['outline_deepened_ids']=out.get('outline_deepened_ids',[])+[KID];out['recovery_scope']+=' Existing chemistry solution-preparation topic gains two complete examples and a fixed procedure/n-over-V visual; original card and questions remain unchanged. Models do not certify an actual solution or completion of the required experiment.';return out
def project_guides(data,after,chemistry=None):
    if chemistry is not None:validate(D['guide'],chemistry)
    out=deepcopy(data);old=KID not in out['guides'] and KEY not in out and out.get('version')==B['science_version'] and out.get('meta')==B['science_meta'] and out.get('sources')==B['science_sources']
    new=out['guides'].get(KID)==D['guide'] and out.get(KEY)==record() and out.get('version')==B['science_version']+'+'+VERSION and out.get('meta')==extended_meta() and out.get('sources')==B['science_sources']+[D['source']]
    if not(old or new):raise ValueError('Unknown/partial preparation teaching or provenance state')
    out['guides'].pop(KID,None);out.pop(KEY,None);out['version']=B['science_version'];out['meta']=deepcopy(B['science_meta']);out['sources']=deepcopy(B['science_sources'])
    if canonical(out)!=B['science_sha256']:raise ValueError('Unrelated science guides changed outside preparation scope')
    if after:
        out['guides'][KID]=deepcopy(D['guide']);out[KEY]=record();out['version']+='+'+VERSION;out['meta']=extended_meta();out['sources'].append(deepcopy(D['source']))
    return out
def extend_guides(data,chemistry):return project_guides(data,True,chemistry)
