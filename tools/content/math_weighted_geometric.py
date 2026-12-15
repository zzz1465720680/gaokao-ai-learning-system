"""Add weighted finite-sum reasoning with explicit exposure of three existing practice answers."""
from copy import deepcopy
from pathlib import Path
import json,hashlib
HERE=Path(__file__).parent
D=json.loads((HERE/'math_weighted_geometric_revision.json').read_text(encoding='utf-8'))
B=json.loads((HERE/'math_weighted_geometric_baseline.json').read_text(encoding='utf-8'))
KID=D['knowledge_id'];VERSION=D['version'];KEY='math_weighted_geometric_extension'
QIDS=['Q-MATH-SEQ-0011-TR-01','Q-MATH-SEQ-0011-TR-02','Q-MATH-SEQ-0011-TR-03']
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def exact_values():
    out=[]
    for key,a,b,q in [('linear-double',1,0,2),('odd-alternating',2,-1,-1)]:
        for n in [1,4,5]:
            terms=[(a*k+b)*q**(k-1) for k in range(1,n+1)];shifted=[None]+[q*t for t in terms];original=terms+[None];difference=[(y if y is not None else 0)-(x if x is not None else 0) for x,y in zip(original,shifted)]
            out.append({'key':key,'a':a,'b':b,'q':q,'n':n,'terms':terms,'sum':sum(terms),'original_row':original,'shifted_row':shifted,'difference_row':difference,'difference_sum':sum(difference),'factor':q-1})
    return out
def record():return {'version':VERSION,'knowledge_id':KID,'new_knowledge_points':0,'new_questions':0,'worked_examples':2,'worked_steps':14,'native_diagrams':1,'original_source_example_positions':[0,1],'human_reviewed':False,'independent_ai_content_review':'passed','worked_practice_question_ids':QIDS,'preserved_assessment_question_ids':['Q-MATH-SEQ-0011-TE-01','Q-MATH-SEQ-0011-TE-02'],'exact_model_values':exact_values()}
def validate(guide,math):
    if guide!=D['guide'] or guide.get('subject')!='math' or guide.get('source_examples_first') is not True:raise ValueError('Weighted guide/body/order drift')
    if guide.get('review_question_ids')!=QIDS or guide.get('example_review_question_ids')!=[QIDS,[]]:raise ValueError('Weighted reference scope changed')
    if len(guide['examples'])!=2 or sum(len(e['steps']) for e in guide['examples'])!=14:raise ValueError('Weighted example/step scope changed')
    if [c for c in math['cards'] if c['id']==KID]!=[B['math_card']] or [l for l in math['lessons'] if l['id']==KID]!=[B['math_lesson']] or {k:q for k,q in math['questions'].items() if q['knowledge_id']==KID}!=B['math_questions'] or [c for c in math['cards'] if c['id']=='MATH-SEQ-0004']!=[B['definition_card']]:raise ValueError('Original weighted target, definition or questions changed')
    v=guide['diagram']['visual'];models=[(m['key'],m['symbol'],m['coefficient_slope'],m['coefficient_intercept'],m['ratio']) for m in v['models']]
    if v.get('kind')!='weighted-geometric-cancellation' or v.get('source')!='fixed-linear-coefficient-finite-models' or v.get('difference_order')!='qS-minus-S' or v.get('lengths')!=[1,4,5] or models!=[('linear-double','S',1,0,2),('odd-alternating','T',2,-1,-1)]:raise ValueError('Only reviewed finite weighted models are supported')
    if D['exact_values']!=exact_values():raise ValueError('Weighted integer calculation drift')
def extended_meta():
    out=deepcopy(B['science_meta']);out['lessons']+=1;out['worked_examples']+=2;out['worked_steps']+=14;out['native_diagrams']+=1;out['outline_deepened_ids']=out.get('outline_deepened_ids',[])+[KID];out['recovery_scope']+=' Existing weighted geometric-sum topic gains one deepened source example and one signed boundary-transfer example with aligned coefficient/value rows; three worked practice answers are reference-gated, while original questions and history remain unchanged.';return out
def project_guides(data,after,math=None):
    if math is not None:validate(D['guide'],math)
    out=deepcopy(data);old=KID not in out['guides'] and KEY not in out and out.get('version')==B['science_version'] and out.get('meta')==B['science_meta'] and out.get('sources')==B['science_sources']
    new=out['guides'].get(KID)==D['guide'] and out.get(KEY)==record() and out.get('version')==B['science_version']+'+'+VERSION and out.get('meta')==extended_meta() and out.get('sources')==B['science_sources']+[D['source']]
    if not(old or new):raise ValueError('Unknown/partial weighted teaching or provenance state')
    out['guides'].pop(KID,None);out.pop(KEY,None);out['version']=B['science_version'];out['meta']=deepcopy(B['science_meta']);out['sources']=deepcopy(B['science_sources'])
    if canonical(out)!=B['science_sha256']:raise ValueError('Unrelated science guides changed outside weighted scope')
    if after:
        out['guides'][KID]=deepcopy(D['guide']);out[KEY]=record();out['version']+='+'+VERSION;out['meta']=extended_meta();out['sources'].append(deepcopy(D['source']))
    return out
def extend_guides(data,math):return project_guides(data,True,math)
