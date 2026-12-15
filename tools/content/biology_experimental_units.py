"""Deepen an unchanged biology topic with experimental-unit reasoning and fictional data."""
from copy import deepcopy
from fractions import Fraction
from pathlib import Path
import json,hashlib
HERE=Path(__file__).parent
D=json.loads((HERE/'biology_experimental_units_revision.json').read_text(encoding='utf-8'))
B=json.loads((HERE/'biology_experimental_units_baseline.json').read_text(encoding='utf-8'))
KID=D['knowledge_id'];VERSION=D['version'];KEY='biology_experimental_units_extension'
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def exact_values():
    v=D['guide']['diagram']['visual'];means=[sum(map(Fraction,p['leaf_areas_cm2']))/3 for p in v['plants']];groups=[sum(Fraction(d['germinated'],d['total']) for d in g['dishes'])/3 for g in v['dish_groups']]
    return {'plant_means_cm2':[str(x) for x in means],'mean_of_plant_means_cm2':str(sum(means)/5),'pooled_leaf_mean_cm2':str(sum(sum(p['leaf_areas_cm2']) for p in v['plants'])/Fraction(15)),'plant_units_per_group':5,'leaf_subsamples_per_group':15,'dish_units_per_group':3,'seeds_per_dish':10,'control_mean_fraction':str(groups[0]),'salt_mean_fraction':str(groups[1]),'difference_percentage_points':int((groups[0]-groups[1])*100),'actual_data':False}
def record():return {'version':VERSION,'knowledge_id':KID,'new_knowledge_points':0,'new_questions':0,'worked_examples':2,'worked_steps':13,'native_diagrams':1,'original_source_example_positions':[0,1],'human_reviewed':False,'independent_ai_content_review':'passed','actual_experiment_verified':False,'exact_model_values':exact_values()}
def validate(guide,biology):
    if guide!=D['guide'] or guide.get('subject')!='biology' or guide.get('source_examples_first') is not True:raise ValueError('Biology unit guide/body/order drift')
    if guide.get('review_question_ids')!=[KID+'-APPLY'] or guide.get('example_review_question_ids')!=[[KID+'-APPLY'],[]]:raise ValueError('Biology unit reference scope changed')
    if len(guide['examples'])!=2 or sum(len(e['steps']) for e in guide['examples'])!=13:raise ValueError('Biology unit example/step scope changed')
    if [c for c in biology['cards'] if c['id']==KID]!=[B['biology_card']] or [l for l in biology['lessons'] if l['id']==KID]!=[B['biology_lesson']] or {k:q for k,q in biology['questions'].items() if q['knowledge_id']==KID}!=B['biology_questions']:raise ValueError('Original biology card, lesson or questions changed')
    v=guide['diagram']['visual']
    if v.get('kind')!='biology-experimental-units' or v.get('source')!='fixed-fictional-teaching-data' or [p['leaf_areas_cm2'] for p in v['plants']]!=[[8,10,12],[9,11,13],[10,12,14],[9,10,11],[11,12,13]] or [[d['germinated'] for d in g['dishes']] for g in v['dish_groups']]!=[[8,9,7],[5,7,6]]:raise ValueError('Only fixed reviewed biology data are supported')
    if D['exact_values']!=exact_values():raise ValueError('Biology rational calculation drift')
def extended_meta():
    out=deepcopy(B['science_meta']);out['lessons']+=1;out['worked_examples']+=2;out['worked_steps']+=13;out['native_diagrams']+=1;out['outline_deepened_ids']=out.get('outline_deepened_ids',[])+[KID];out['recovery_scope']+=' Existing biology experimental-unit topic gains two worked design/data examples and one fixed fictional hierarchy visual; original cards and questions remain unchanged, and diagram use is not evidence of actual experimentation.';return out
def project_guides(data,after,biology=None):
    if biology is not None:validate(D['guide'],biology)
    out=deepcopy(data);old=KID not in out['guides'] and KEY not in out and out.get('version')==B['science_version'] and out.get('meta')==B['science_meta'] and out.get('sources')==B['science_sources']
    new=out['guides'].get(KID)==D['guide'] and out.get(KEY)==record() and out.get('version')==B['science_version']+'+'+VERSION and out.get('meta')==extended_meta() and out.get('sources')==B['science_sources']+[D['source']]
    if not(old or new):raise ValueError('Unknown/partial experimental-unit teaching or provenance state')
    out['guides'].pop(KID,None);out.pop(KEY,None);out['version']=B['science_version'];out['meta']=deepcopy(B['science_meta']);out['sources']=deepcopy(B['science_sources'])
    if canonical(out)!=B['science_sha256']:raise ValueError('Unrelated science guides changed outside biology unit scope')
    if after:
        out['guides'][KID]=deepcopy(D['guide']);out[KEY]=record();out['version']+='+'+VERSION;out['meta']=extended_meta();out['sources'].append(deepcopy(D['source']))
    return out
def extend_guides(data,biology):return project_guides(data,True,biology)
