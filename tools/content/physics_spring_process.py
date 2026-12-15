"""Deepen an existing spring experiment after its bounded condition clarification."""
from copy import deepcopy
from fractions import Fraction as F
from pathlib import Path
import hashlib,json
HERE=Path(__file__).parent
D=json.loads((HERE/'physics_spring_process_revision.json').read_text(encoding='utf-8'))
B=json.loads((HERE/'physics_spring_process_baseline.json').read_text(encoding='utf-8'))
KID=D['knowledge_id'];VERSION=D['version'];KEY='spring_process_extension'
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def exact_values():
    a=(F(3)-1)/(F('.16')-F('.12'));b=F('2.4')/(F('.15')-F('.09'))
    return {'spring_a':{'slope_N_per_m':str(a),'length0_m':str(F('.12')-1/a),'intercept_N':str(-a*F('.10'))},'spring_b':{'slope_N_per_m':str(b),'length0_m':str(F('.09')),'intercept_N':str(-b*F('.09')),'after_shift_m':str(F('.114')-F('.110'))},'original_separate_practice':{'slope_N_per_m':'100','intercept_N':'-8','length0_m':str(F(8)/100)}}
def record():return {'version':VERSION,'knowledge_id':KID,'new_knowledge_points':0,'new_questions':0,'worked_examples':2,'worked_steps':15,'native_diagrams':1,'original_source_example_position':0,'human_reviewed':False,'independent_ai_content_review':'passed','actual_experiment_verified':False,'exact_values':exact_values()}
def validate(guide,physics):
    if guide!=D['guide'] or guide.get('subject')!='physics' or guide.get('source_examples_first') is not True:raise ValueError('Spring guide/body/order drift')
    if guide.get('review_question_ids')!=[KID+'-check'] or guide.get('example_review_question_ids')!=[[],[KID+'-check']]:raise ValueError('Spring reference scope drift')
    if len(guide['examples'])!=2 or sum(len(e['steps']) for e in guide['examples'])!=15:raise ValueError('Spring example/step scope drift')
    if [c for c in physics['cards'] if c['id']==KID]!=[B['physics_card']] or [l for l in physics['lessons'] if l['id']==KID]!=[B['physics_lesson']] or {k:q for k,q in physics['questions'].items() if q['knowledge_id']==KID}!=B['physics_questions']:raise ValueError('Spring source clarification or original identity mismatch')
    if canonical(physics)!=B['physics_sha256_after_clarification']:raise ValueError('Physics changed beyond the reviewed spring source layer')
    if D['exact_values']!=exact_values():raise ValueError('Spring exact calculation drift')
    v=guide['diagram']['visual']
    if v['source']!='fixed-authored-teaching-model' or v['kind']!='spring-force-length':raise ValueError('Unknown spring visual model')
    for c in v['cases']:
        k=F(str(c['stiffness_N_m']));l0=F(str(c['zero_length_cm']))/100
        if len(c['forces_N'])!=len(c['lengths_cm']):raise ValueError('Spring data pairs mismatch')
        for force,L in zip(c['forces_N'],c['lengths_cm']):
            if F(str(force))!=k*(F(str(L))/100-l0):raise ValueError('Spring points do not match reviewed first-cycle model')
    if v['cases'][0]['key']!='a' or v['cases'][1]['key']!='b' or v['followup']!={'forces_N':[0,0.8],'lengths_cm':[9.4,11.4],'previous_peak_N':4,'observed_repeat_range_cm':0.1}:raise ValueError('Followup spring records drift')
def extended_meta():
    m=deepcopy(B['science_meta']);m['lessons']+=1;m['worked_examples']+=2;m['worked_steps']+=15;m['native_diagrams']+=1;m['outline_deepened_ids']=m.get('outline_deepened_ids',[])+[KID];m['recovery_scope']+=' Existing spring experiment gains two worked examples and a fixed-data coordinate visual; original source conditions are separately versioned, numerical answers and IDs stay unchanged, and fictional records are not real experiment completion.';return m

def project_guides(data,after,physics=None):
    if physics is not None:validate(D['guide'],physics)
    out=deepcopy(data)
    old=KID not in out['guides'] and KEY not in out and out.get('version')==B['science_version'] and out.get('meta')==B['science_meta'] and out.get('sources')==B['science_sources']
    new=out['guides'].get(KID)==D['guide'] and out.get(KEY)==record() and out.get('version')==B['science_version']+'+'+VERSION and out.get('meta')==extended_meta() and out.get('sources')==B['science_sources']+[D['source']]
    if not(old or new):raise ValueError('Unknown/partial spring guide or provenance state')
    out['guides'].pop(KID,None);out.pop(KEY,None);out['version']=B['science_version'];out['meta']=deepcopy(B['science_meta']);out['sources']=deepcopy(B['science_sources'])
    if canonical(out)!=B['science_sha256']:raise ValueError('Other science guides changed beyond spring scope')
    if after:out['guides'][KID]=deepcopy(D['guide']);out[KEY]=record();out['version']+='+'+VERSION;out['meta']=extended_meta();out['sources'].append(deepcopy(D['source']))
    return out

def extend_guides(data,physics):return project_guides(data,True,physics)
