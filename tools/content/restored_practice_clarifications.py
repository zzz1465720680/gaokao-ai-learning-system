"""Source-driven recovery of 32 dated local-practice revisions from e92460d.

No historical attempt is regraded. Unknown or partial generated states fail
before mutation. The full course builder uses the same grammar/filling sources;
this narrow refresh preserves all unrelated content and missing-asset checks.
"""
from copy import deepcopy
import hashlib,json,re
from pathlib import Path
from .grammar import QUESTIONS
from .filling import MATERIALS
BASE=Path(__file__).resolve().parent
DOCUMENT=json.loads((BASE/'restored_practice_baseline.json').read_text(encoding='utf-8'))

def digest(value):
    return hashlib.sha256(json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()

def targets():
    for name,expected in DOCUMENT['source_sha256'].items():
        if hashlib.sha256((BASE/name).read_bytes()).hexdigest()!=expected:
            raise ValueError('Recovered practice source changed; review before refreshing: '+name)
    rows=QUESTIONS+[q for m in MATERIALS for q in m['questions']]
    by_id={q['id']:q for q in rows}
    if len(by_id)!=len(rows):raise ValueError('Duplicate restored source question identity')
    after={qid:deepcopy(by_id[qid]) for qid in DOCUMENT['questions']}
    if digest(after)!=DOCUMENT['expected_revised_questions_sha256']:
        raise ValueError('Recovered question source does not reproduce the verified package')
    source=next(m for m in MATERIALS if m['id']=='CF-02')
    material=deepcopy(DOCUMENT['material_before'])
    material.update(body=source['body'],context_revision=deepcopy(source['context_revision']),word_count=len(re.findall(r"\b[A-Za-z]+(?:['’-][A-Za-z]+)*\b",source['body'])))
    if digest(material)!=DOCUMENT['expected_revised_material_sha256']:
        raise ValueError('Recovered material does not reproduce the verified package')
    for qid,before in DOCUMENT['questions'].items():
        current=after[qid]
        if current['id']!=before['id'] or current['answer']!=before['answer']:
            raise ValueError('Recovery must preserve canonical question IDs and answers')
        allowed={'prompt','explain','accepted','version','revised_at','correction_note'}
        if any(current.get(k)!=before.get(k) for k in (set(current)|set(before))-allowed):
            raise ValueError('Unexpected question field change: '+qid)
    return after,material

def state(data):
    after,material=targets();states=[]
    for qid,before in DOCUMENT['questions'].items():
        actual=data.get('questions',{}).get(qid)
        if actual==before:states.append('old')
        elif actual==after[qid]:states.append('new')
        else:raise ValueError('Unknown local question revision: '+qid)
    actual=data.get('materials',{}).get('CF-02')
    if actual==DOCUMENT['material_before']:states.append('old')
    elif actual==material:states.append('new')
    else:raise ValueError('Unknown CF-02 material revision')
    if len(set(states))!=1:raise ValueError('Mixed recovered practice state; no changes made')
    return states[0],after,material

def refresh(data):
    status,after,material=state(data)
    out=deepcopy(data)
    if status=='old':
        for qid,q in after.items():out['questions'][qid]=deepcopy(q)
        out['materials']['CF-02']=deepcopy(material)
    return out

def baseline_view(data):
    """Normalize only this exact, validated recovery for older invariant suites."""
    status,_,_=state(data);out=deepcopy(data)
    if status=='new':
        for qid,q in DOCUMENT['questions'].items():out['questions'][qid]=deepcopy(q)
        out['materials']['CF-02']=deepcopy(DOCUMENT['material_before'])
    return out
