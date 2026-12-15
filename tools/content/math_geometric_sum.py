"""Add complete finite geometric cancellation reasoning to an existing unchanged math card."""
from copy import deepcopy
from pathlib import Path
import json,hashlib
HERE=Path(__file__).parent
D=json.loads((HERE/'math_geometric_sum_revision.json').read_text(encoding='utf-8'))
B=json.loads((HERE/'math_geometric_sum_baseline.json').read_text(encoding='utf-8'))
KID=D['knowledge_id'];VERSION=D['version'];KEY='math_geometric_sum_extension'
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def exact_values():
    out=[]
    for q in [2,1,-1]:
        for n in [1,4,5]:
            terms=[3*q**k for k in range(n)];shifted=[None]+[q*t for t in terms];original=terms+[None];difference=[(b if b is not None else 0)-(a if a is not None else 0) for a,b in zip(original,shifted)]
            out.append({'q':q,'n':n,'terms':terms,'sum':sum(terms),'shifted_row':shifted,'original_row':original,'difference_row':difference,'difference_sum':sum(difference),'factor':q-1})
    return out
def record():return {'version':VERSION,'knowledge_id':KID,'new_knowledge_points':0,'new_questions':0,'worked_examples':2,'worked_steps':13,'native_diagrams':1,'original_source_example_positions':[0,1],'human_reviewed':False,'independent_ai_content_review':'passed','definition':'nonzero terms and nonzero real ratio; positive integer finite n','exact_model_values':exact_values()}
def validate(guide,math):
    if guide!=D['guide'] or guide.get('subject')!='math' or guide.get('source_examples_first') is not True:raise ValueError('Geometric guide/body/order drift')
    if guide.get('review_question_ids')!=[] or guide.get('example_review_question_ids')!=[[],[]]:raise ValueError('Geometric reference scope changed')
    if len(guide['examples'])!=2 or sum(len(e['steps']) for e in guide['examples'])!=13:raise ValueError('Geometric example/step scope changed')
    if [c for c in math['cards'] if c['id']==KID]!=[B['math_card']] or [l for l in math['lessons'] if l['id']==KID]!=[B['math_lesson']] or {k:q for k,q in math['questions'].items() if q['knowledge_id']==KID}!=B['math_questions'] or [c for c in math['cards'] if c['id']=='MATH-SEQ-0004']!=[B['definition_card']]:raise ValueError('Original geometric target, prerequisite definition or questions changed')
    v=guide['diagram']['visual']
    if v!={'kind':'finite-geometric-cancellation','source':'fixed-finite-nonzero-geometric-model','first_term':3,'ratios':[2,1,-1],'lengths':[1,4,5],'definition':'nonzero-terms-and-nonzero-real-ratio','difference_order':'qS-minus-S'}:raise ValueError('Only reviewed finite geometric models are supported')
    if D['exact_values']!=exact_values():raise ValueError('Geometric integer calculation drift')
def extended_meta():
    out=deepcopy(B['science_meta']);out['lessons']+=1;out['worked_examples']+=2;out['worked_steps']+=13;out['native_diagrams']+=1;out['outline_deepened_ids']=out.get('outline_deepened_ids',[])+[KID];out['recovery_scope']+=' Existing finite geometric-sum topic gains two fully explained examples and one exponent-aligned visual; original card, definition prerequisite and questions remain unchanged. Finite-sum branches do not certify the entire sequence unit.';return out
def project_guides(data,after,math=None):
    if math is not None:validate(D['guide'],math)
    out=deepcopy(data);old=KID not in out['guides'] and KEY not in out and out.get('version')==B['science_version'] and out.get('meta')==B['science_meta'] and out.get('sources')==B['science_sources']
    new=out['guides'].get(KID)==D['guide'] and out.get(KEY)==record() and out.get('version')==B['science_version']+'+'+VERSION and out.get('meta')==extended_meta() and out.get('sources')==B['science_sources']+[D['source']]
    if not(old or new):raise ValueError('Unknown/partial geometric teaching or provenance state')
    out['guides'].pop(KID,None);out.pop(KEY,None);out['version']=B['science_version'];out['meta']=deepcopy(B['science_meta']);out['sources']=deepcopy(B['science_sources'])
    if canonical(out)!=B['science_sha256']:raise ValueError('Unrelated science guides changed outside geometric scope')
    if after:
        out['guides'][KID]=deepcopy(D['guide']);out[KEY]=record();out['version']+='+'+VERSION;out['meta']=extended_meta();out['sources'].append(deepcopy(D['source']))
    return out
def extend_guides(data,math):return project_guides(data,True,math)
