"""Deterministic adapter for the reviewed collaborator ester lesson; no question edits."""
from copy import deepcopy
from pathlib import Path
import hashlib,json
HERE=Path(__file__).parent
ROOT=HERE.parents[1]
SUBMISSION=ROOT/'docs/collaboration/submissions/chem-ester-hydrolysis/lesson.json'
B=json.loads((HERE/'chemistry_ester_hydrolysis_baseline.json').read_text(encoding='utf-8'))
KID='CHEM-ORGC-0022';VERSION='ester-hydrolysis-20261003';KEY='chemistry_ester_hydrolysis_extension'
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def converted_guide():
    if hashlib.sha256(SUBMISSION.read_bytes()).hexdigest()!=B['submission_sha256']:raise ValueError('Ester submission changed; review and mapping required')
    g=json.loads(SUBMISSION.read_text(encoding='utf-8'))
    # Runtime scope and worked examples are the maintained renderer's visible text fields.
    g['scope'] += [c['title']+'：'+c['body'] for c in g['concept_review']]
    for e in g['examples']:
        e['problem'] += '\n前提与模型：\n'+'\n'.join(e['assumptions'])
        e['answer'] += '\n自查：\n'+'\n'.join(e['checks'])
    g['diagram']['visual']={'kind':'ester-hydrolysis-structure','source':'fixed-collaborator-svg-86856ab','asset':'assets/diagrams/chem-ester-hydrolysis.svg'}
    g['source']='原创协作稿，经集成核验；未经独立教师审校。来源：'+'；'.join(s['title']+' '+s['url'] for s in g['sources'])
    return g
D={'guide':converted_guide(),'source':{'id':'chem-ester-collaborator-86856ab','commit':'86856abeb9da8302d73b4b3f5bf290cb0d1aa911','scope':'Two existing ester examples, exact original question exposure mapping, fixed SVG and full text fallback; no new questions or teacher certification.'}}
def record():return {'version':VERSION,'knowledge_id':KID,'new_knowledge_points':0,'new_questions':0,'worked_examples':2,'worked_steps':14,'native_diagrams':0,'static_svg_diagrams':1,'original_source_example_positions':[0,1],'human_reviewed':False,'submission_commit':D['source']['commit']}
def validate(guide,chemistry):
    if guide!=D['guide'] or guide.get('source_examples_first') is not True:raise ValueError('Ester guide/order drift')
    qids=[KID+'-APPLY-1',KID+'-APPLY-2']
    if guide['review_question_ids']!=qids or guide['example_review_question_ids']!=[[qids[0]],[qids[1]]] or guide['diagram']['review_question_ids']!=qids:raise ValueError('Ester exposure mapping changed')
    if canonical(chemistry)!=B['chemistry_sha256']:raise ValueError('Original chemistry data changed')
    if len(guide['examples'])!=2 or [len(e['steps']) for e in guide['examples']]!=[7,7]:raise ValueError('Ester example scope changed')
    for p in [ROOT/'assets/diagrams/chem-ester-hydrolysis.svg',SUBMISSION.with_name('diagram.svg')]:
        if hashlib.sha256(p.read_bytes()).hexdigest()!=B['svg_sha256']:raise ValueError('Reviewed ester SVG changed')
def extended_meta():
    m=deepcopy(B['science_meta']);m['lessons']+=1;m['worked_examples']+=2;m['worked_steps']+=14;m['outline_deepened_ids']=m.get('outline_deepened_ids',[])+[KID];m['recovery_scope']+=' Existing ester-hydrolysis topic gains two complete worked examples and a fixed SVG with full text fallback; original chemistry cards and questions remain unchanged.';return m

def project_guides(data,after,chemistry=None):
    if chemistry is not None:validate(D['guide'],chemistry)
    out=deepcopy(data)
    old=KID not in out['guides'] and KEY not in out and out.get('version')==B['science_version'] and out.get('meta')==B['science_meta'] and out.get('sources')==B['science_sources']
    new=out['guides'].get(KID)==D['guide'] and out.get(KEY)==record() and out.get('version')==B['science_version']+'+'+VERSION and out.get('meta')==extended_meta() and out.get('sources')==B['science_sources']+[D['source']]
    if not(old or new):raise ValueError('Unknown/partial ester hydrolysis guide or version')
    out['guides'].pop(KID,None);out.pop(KEY,None);out['version']=B['science_version'];out['meta']=deepcopy(B['science_meta']);out['sources']=deepcopy(B['science_sources'])
    if canonical(out)!=B['science_sha256']:raise ValueError('Science guides changed outside ester hydrolysis scope')
    if after:out['guides'][KID]=deepcopy(D['guide']);out[KEY]=record();out['version']+='+'+VERSION;out['meta']=extended_meta();out['sources'].append(deepcopy(D['source']))
    return out

def extend_guides(data,chemistry):return project_guides(data,True,chemistry)
