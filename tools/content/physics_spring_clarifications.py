"""Version three bounded spring-source clarifications; keep the raw kit immutable."""
from copy import deepcopy
from pathlib import Path
import hashlib,json
HERE=Path(__file__).parent
D=json.loads((HERE/'physics_spring_clarifications.json').read_text(encoding='utf-8'))
B=json.loads((HERE/'physics_spring_clarifications_baseline.json').read_text(encoding='utf-8'))
KID=D['knowledge_id'];VERSION=D['version'];KEY='spring_source_revision'
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def target(rows):
    found=[c for c in rows if c.get('id')==KID]
    if len(found)!=1:raise ValueError('Missing/duplicate spring source target')
    return found[0]
def record():
    return {'version':VERSION,'knowledge_id':KID,'date':D['date'],'reason':D['reason'],'method':'post_load_exact_match','fields':deepcopy(D['fields']),'source':deepcopy(D['source']),'human_reviewed':False,'independent_ai_content_review':'passed','numerical_answers_changed':False}
def card_after():
    c=deepcopy(B['card_before'])
    for f in D['fields']:
        owner=c
        for key in f['path'][:-1]:owner=owner[key]
        if owner[f['path'][-1]]!=f['before']:raise ValueError('Frozen spring source anchor mismatch')
        owner[f['path'][-1]]=deepcopy(f['after'])
    c[KEY]=record();return c

def apply_source(cards):
    """All three source fields and the whole card validate before a copied update."""
    out=deepcopy(cards);c=target(out);new=card_after()
    if c not in (B['card_before'],new):raise ValueError('Unknown/partial spring author card; no source edits applied')
    c.clear();c.update(new);return out

def plain_questions():
    out=deepcopy(B['questions_before'])
    if set(D['question_prompts'])!=set(out):raise ValueError('Spring question identity drift')
    for qid,prompt in D['question_prompts'].items():out[qid]['prompt']=prompt
    return out

def questions_after():
    out=plain_questions()
    for qid,q in out.items():
        old=B['questions_before'][qid]
        if 'content_revision' in old:raise ValueError('Original spring question already has a revision; merge explicitly')
        q['content_revision']={'version':VERSION,'date':D['date'],'reason':D['reason'],'classification':'independent_experiment_context_clarification','previous_prompt':old['prompt'],'answers_changed':False,'human_reviewed':False,'independent_review_status':'passed'}
    return out

def _baseline(data,allow_plain=False):
    out=deepcopy(data);c=target(out['cards']);qs={qid:out.get('questions',{}).get(qid) for qid in B['questions_before']}
    old=c==B['card_before'] and qs==B['questions_before'] and out.get('version')==B['physics_version'] and KEY not in out
    plain=c==card_after() and qs==plain_questions() and out.get('version')==B['physics_version'] and KEY not in out
    new=c==card_after() and qs==questions_after() and out.get('version')==B['physics_version']+'+'+VERSION and out.get(KEY)==record()
    if not(old or new or allow_plain and plain):raise ValueError('Unknown/partial spring physics record or question propagation')
    c.clear();c.update(deepcopy(B['card_before']));out['questions'].update(deepcopy(B['questions_before']));out['version']=B['physics_version'];out.pop(KEY,None)
    if canonical(out)!=B['physics_sha256']:raise ValueError('Physics changed outside the reviewed spring clarification')
    return out,'old' if old else 'new' if new else 'plain'

def project_physics(data,after):
    out,_=_baseline(data)
    if after:
        c=target(out['cards']);c.clear();c.update(card_after());out['questions'].update(questions_after());out['version']+='+'+VERSION;out[KEY]=record()
    return out

def finish_physics(data):
    """Validate all propagated questions before attaching any output provenance."""
    out,phase=_baseline(data,True)
    if phase=='old':raise ValueError('Spring source layer did not run before question generation')
    return project_physics(out,True)
