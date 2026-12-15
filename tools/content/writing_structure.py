"""Clarify an existing writing card without replacing its guide or questions."""
from copy import deepcopy
from pathlib import Path
import hashlib,json
from .knowledge_consistency import objectives,MIRROR
HERE=Path(__file__).parent
D=json.loads((HERE/'writing_structure_revision.json').read_text(encoding='utf-8'))
B=json.loads((HERE/'writing_structure_baseline.json').read_text(encoding='utf-8'))
KID=D['knowledge_id'];VERSION=D['version'];KEY='writing_structure_revision'
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def target(rows):
    found=[x for x in rows if x.get('id')==KID]
    if len(found)!=1:raise ValueError('Missing/duplicate writing-structure target')
    return found[0]
def amended(before):
    out=deepcopy(before)
    for f in D['fields']:
        if out.get(f['field'])!=f['before']:raise ValueError('Frozen writing-structure anchor drift '+f['field'])
        out[f['field']]=deepcopy(f['after'])
    out[KEY]=deepcopy(D['record']);return out
def source_after():return amended(B['source_before'])
def carry_revisions(entries):
    entry=target(entries);new=source_after();plain=deepcopy(new);plain.pop(KEY)
    if entry not in (plain,new):raise ValueError('Corrected writing-structure source drift; no metadata applied')
    entry[KEY]=deepcopy(D['record']);return entries
def knowledge_after():
    out=amended(B['knowledge_before']);out['learning_objectives']=objectives(out);return out
def lesson_after():
    out=deepcopy(B['course_before']);card=knowledge_after()
    for src,dest in MIRROR.items():out[dest]=deepcopy(card[src])
    out['objectives'][0]=card['what'];out['objectives'][2]='本课已有两道开放输出可自愿完成；按各自任务核对信息，参考非唯一，完成与自评不代表正式掌握。'
    out['practice_goal']='先跟现有示范理清事由、必要信息和下一步，再自愿完成已有开放任务；按具体要求自查，不按三段或自评分数直接判定掌握。'
    out['reflection_prompt']='写出本任务的必要信息清单，说明自己的分段如何帮助读者理解；再核对篇幅、格式与语言，不把三段式当作统一评分细则。'
    out['version']+='+'+VERSION;out[KEY]=deepcopy(D['record']);return out
def project_kb(data,after):
    out=deepcopy(data);row=target(out['entries']);new=knowledge_after()
    if row not in (B['knowledge_before'],new):raise ValueError('Unknown/partial writing-structure knowledge state')
    row.clear();row.update(deepcopy(new if after else B['knowledge_before']));return out
def course_meta():
    out=deepcopy(B['course_meta']);out['version']+='+'+VERSION;out[KEY]=VERSION;return out
def project_course(data,after):
    out=deepcopy(data);row=target(out['lessons'])
    old=row==B['course_before'] and out.get('meta')==B['course_meta'] and out.get('sources')==B['course_sources']
    new=row==lesson_after() and out.get('meta')==course_meta() and out.get('sources')==B['course_sources']+[D['source']]
    if not(old or new):raise ValueError('Unknown/partial writing-structure lesson/source state')
    if any(out.get('questions',{}).get(qid)!=q for qid,q in B['questions'].items()):raise ValueError('Existing writing-structure open question changed')
    row.clear();row.update(deepcopy(lesson_after() if after else B['course_before']));out['meta']=course_meta() if after else deepcopy(B['course_meta']);out['sources']=deepcopy(B['course_sources']+([D['source']] if after else []));return out
