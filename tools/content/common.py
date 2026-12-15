"""Original content helpers. No paid service, external request, or human-review claim."""
import hashlib
VERSION='content-20260920-v1'
SOURCE={'type':'AI_ORIGINAL','created':'2026-09-20','review':'AI_SELF_CHECKED','human_reviewed':False,'is_official_exam':False}
def mcq(qid,kid,prompt,options,answer,explain,material=None,difficulty=3):
    options=list(options)
    assert answer in options and len(options)==len(set(options)),qid
    # Stable rotation, to avoid an all-A answer key. Identity is never based on display index.
    n=int(hashlib.sha256(qid.encode()).hexdigest()[:6],16)%len(options)
    options=options[n:]+options[:n]
    labels=[chr(65+i) for i in range(len(options))]
    return dict(id=qid,question_id=qid,version='1',family_id=qid,knowledge_id=kid,primary_knowledge_id=kid,
        knowledge_ids=[kid],type='mcq',prompt=prompt,options=options,option_ids=labels,
        answer_id=labels[options.index(answer)],answer=answer,explain=explain,
        material_id=material or '',purpose='PRACTICE',difficulty=difficulty,
        source='AI_ORIGINAL:2026-09-20',verification_status='STRUCTURE_OK')
def fill(qid,kid,prompt,answer,explain,accepted=None,material=None):
    return dict(id=qid,question_id=qid,version='1',family_id=qid,knowledge_id=kid,primary_knowledge_id=kid,
        knowledge_ids=[kid],type='fill',prompt=prompt,answer=answer,accepted=accepted or [answer],
        explain=explain,material_id=material or '',purpose='PRACTICE',difficulty=3,
        source='AI_ORIGINAL:2026-09-20',verification_status='STRUCTURE_OK')
def opened(qid,kid,prompt,answer,explain,rubric,material=None):
    q=fill(qid,kid,prompt,answer,explain,material=material);q.update(type='open',rubric=rubric,grading='PENDING_REVIEW');return q
def material(mid,title,kind,body,kids,questions,**extra):
    return dict(id=mid,title=title,type=kind,body=body,knowledge_ids=kids,questions=questions,source=SOURCE,**extra)
