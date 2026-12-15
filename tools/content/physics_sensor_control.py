"""Add a worked sensor-control process to an existing, unchanged physics topic."""
from copy import deepcopy
from fractions import Fraction
from pathlib import Path
import json,hashlib
HERE=Path(__file__).parent
D=json.loads((HERE/'physics_sensor_control_revision.json').read_text(encoding='utf-8'))
B=json.loads((HERE/'physics_sensor_control_baseline.json').read_text(encoding='utf-8'))
KID=D['knowledge_id'];VERSION=D['version'];KEY='physics_sensor_control_extension'
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def exact_values():
    rows=[]
    for rin in [None,Fraction(2)]:
        for rs in [Fraction(4),Fraction(2)]:
            low=rs if rin is None else rs*rin/(rs+rin);u=6*low/(2+low)
            rows.append({'input_kohms':None if rin is None else str(rin),'sensor_kohms':str(rs),'lower_equivalent_kohms':str(low),'output_volts':str(u),'on':u>=Fraction(7,2)})
    return {'threshold_sensor_kohms':'14/5','cases':rows,'loaded_output_supremum_volts':'3'}
def record():return {'version':VERSION,'knowledge_id':KID,'new_knowledge_points':0,'new_questions':0,'worked_examples':2,'worked_steps':13,'native_diagrams':1,'original_source_example_position':0,'human_reviewed':False,'independent_ai_content_review':'passed','actual_experiment_verified':False,'exact_model_values':exact_values()}
def validate(guide,physics):
    if guide!=D['guide'] or guide.get('subject')!='physics' or guide.get('source_examples_first') is not True:raise ValueError('Sensor guide/body/order drift')
    if guide.get('review_question_ids')!=[] or guide.get('example_review_question_ids')!=[[],[]]:raise ValueError('Sensor guide reference scope changed')
    if len(guide['examples'])!=2 or sum(len(e['steps']) for e in guide['examples'])!=13:raise ValueError('Sensor example/step scope changed')
    if [c for c in physics['cards'] if c['id']==KID]!=[B['physics_card']] or [l for l in physics['lessons'] if l['id']==KID]!=[B['physics_lesson']] or {k:q for k,q in physics['questions'].items() if q['knowledge_id']==KID}!=B['physics_questions']:raise ValueError('Original sensor card, lesson or questions changed')
    v=guide['diagram']['visual']
    if v.get('kind')!='sensor-divider-control' or v.get('supply_volts')!=6 or v.get('fixed_ohms')!=2000 or v.get('threshold_volts')!=3.5 or [s['sensor_ohms'] for s in v.get('states',[])]!=[4000,2000] or [i['input_ohms'] for i in v.get('inputs',[])]!=[None,2000]:raise ValueError('Only the reviewed fixed sensor model is supported')
    if D['exact_values']!=exact_values():raise ValueError('Sensor rational calculation drift')
def extended_meta():
    out=deepcopy(B['science_meta']);out['lessons']+=1;out['worked_examples']+=2;out['worked_steps']+=13;out['native_diagrams']+=1;out['outline_deepened_ids']=out.get('outline_deepened_ids',[])+[KID];out['recovery_scope']+=' Existing physics sensor topic gains two worked control/verification examples and one fixed circuit/flow visual; original card and questions are unchanged, and real experiment completion is not inferred from simulation.';return out
def project_guides(data,after,physics=None):
    if physics is not None:validate(D['guide'],physics)
    out=deepcopy(data);old=KID not in out['guides'] and KEY not in out and out.get('version')==B['science_version'] and out.get('meta')==B['science_meta'] and out.get('sources')==B['science_sources']
    new=out['guides'].get(KID)==D['guide'] and out.get(KEY)==record() and out.get('version')==B['science_version']+'+'+VERSION and out.get('meta')==extended_meta() and out.get('sources')==B['science_sources']+[D['source']]
    if not(old or new):raise ValueError('Unknown/partial sensor teaching or provenance state')
    out['guides'].pop(KID,None);out.pop(KEY,None);out['version']=B['science_version'];out['meta']=deepcopy(B['science_meta']);out['sources']=deepcopy(B['science_sources'])
    if canonical(out)!=B['science_sha256']:raise ValueError('Unrelated science guides changed outside sensor scope')
    if after:
        out['guides'][KID]=deepcopy(D['guide']);out[KEY]=record();out['version']+='+'+VERSION;out['meta']=extended_meta();out['sources'].append(deepcopy(D['source']))
    return out
def extend_guides(data,physics):return project_guides(data,True,physics)
