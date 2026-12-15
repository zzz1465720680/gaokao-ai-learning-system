"""Add table/discrete-point/formula reading to an unchanged sequence knowledge card."""
from copy import deepcopy
from pathlib import Path
import hashlib,json
HERE=Path(__file__).parent
D=json.loads((HERE/'math_sequence_representation_revision.json').read_text(encoding='utf-8'))
B=json.loads((HERE/'math_sequence_representation_baseline.json').read_text(encoding='utf-8'))
KID=D['knowledge_id'];VERSION=D['version'];KEY='sequence_representation_extension'
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def exact_models():
    ns=[1,2,3,4,5]
    return [{'key':'odd','label':'奇数项：aₙ = 2n−1','indices':ns,'terms':[2*n-1 for n in ns],'prefix_sums':[n*n for n in ns]}, {'key':'first-special','label':'给定Sₙ = 2^n+1','indices':ns,'terms':[3]+[2**(n-1) for n in ns[1:]],'prefix_sums':[2**n+1 for n in ns]}]
def record():return {'version':VERSION,'knowledge_id':KID,'new_knowledge_points':0,'new_questions':0,'worked_examples':2,'worked_steps':15,'native_diagrams':1,'original_source_example_positions':[0,1],'human_reviewed':False,'independent_ai_content_review':'passed','domain':'positive-integers; display first five only','exact_models':exact_models()}
def validate(guide,math):
    if guide!=D['guide'] or guide.get('subject')!='math' or guide.get('source_examples_first') is not True:raise ValueError('Sequence representation guide/body/order drift')
    if guide.get('review_question_ids')!=[] or guide.get('example_review_question_ids')!=[[],[]]:raise ValueError('Sequence representation exposure changed')
    if len(guide['examples'])!=2 or sum(len(e['steps']) for e in guide['examples'])!=15:raise ValueError('Sequence representation example scope changed')
    if [c for c in math['cards'] if c['id']==KID]!=[B['math_card']] or [l for l in math['lessons'] if l['id']==KID]!=[B['math_lesson']] or {k:q for k,q in math['questions'].items() if q['knowledge_id']==KID}!=B['math_questions'] or canonical(math)!=B['math_sha256']:raise ValueError('Original mathematics source, lesson or questions changed')
    v=guide['diagram']['visual']
    if v!={'kind':'sequence-discrete-representations','source':'fixed-positive-integer-sequence-models','domain':'positive-integers','indices':[1,2,3,4,5],'initial_index':4,'models':exact_models()} or D['exact_models']!=exact_models():raise ValueError('Sequence tables, domain or model changed')
    for m in exact_models():
        if any(sum(m['terms'][:i+1])!=s for i,s in enumerate(m['prefix_sums'])):raise ValueError('Sequence term/prefix table mismatch')
def extended_meta():
    m=deepcopy(B['science_meta']);m['lessons']+=1;m['worked_examples']+=2;m['worked_steps']+=15;m['native_diagrams']+=1;m['outline_deepened_ids']=m.get('outline_deepened_ids',[])+[KID];m['recovery_scope']+=' Existing sequence definition topic gains table/discrete-point/formula reading for two existing models, with explicit first-term and empty-sum boundaries; all mathematics cards and questions remain unchanged.';return m

def project_guides(data,after,math=None):
    if math is not None:validate(D['guide'],math)
    out=deepcopy(data)
    old=KID not in out['guides'] and KEY not in out and out.get('version')==B['science_version'] and out.get('meta')==B['science_meta'] and out.get('sources')==B['science_sources']
    new=out['guides'].get(KID)==D['guide'] and out.get(KEY)==record() and out.get('version')==B['science_version']+'+'+VERSION and out.get('meta')==extended_meta() and out.get('sources')==B['science_sources']+[D['source']]
    if not(old or new):raise ValueError('Unknown/partial sequence representation guide or version')
    out['guides'].pop(KID,None);out.pop(KEY,None);out['version']=B['science_version'];out['meta']=deepcopy(B['science_meta']);out['sources']=deepcopy(B['science_sources'])
    if canonical(out)!=B['science_sha256']:raise ValueError('Science guides changed outside sequence representation scope')
    if after:out['guides'][KID]=deepcopy(D['guide']);out[KEY]=record();out['version']+='+'+VERSION;out['meta']=extended_meta();out['sources'].append(deepcopy(D['source']))
    return out

def extend_guides(data,math):return project_guides(data,True,math)
