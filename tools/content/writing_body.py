"""Clarify one writing-body card while preserving its complete guide and questions."""
from copy import deepcopy
from pathlib import Path
import hashlib,json
from .knowledge_consistency import objectives,MIRROR
HERE=Path(__file__).parent
D=json.loads((HERE/'writing_body_revision.json').read_text(encoding='utf-8'))
B=json.loads((HERE/'writing_body_baseline.json').read_text(encoding='utf-8'))
KID=D['knowledge_id'];VERSION=D['version'];KEY='writing_body_revision'
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def target(rows):
    found=[x for x in rows if x.get('id')==KID]
    if len(found)!=1:raise ValueError('Missing/duplicate writing-body target')
    return found[0]
def amended(before):
    out=deepcopy(before)
    for f in D['fields']:
        if out.get(f['field'])!=f['before']:raise ValueError('Frozen writing-body anchor drift '+f['field'])
        out[f['field']]=deepcopy(f['after'])
    out[KEY]=deepcopy(D['record']);return out

def source_after():return amended(B['source_before'])
def carry_revisions(entries):
    entry=target(entries);new=source_after();plain=deepcopy(new);plain.pop(KEY)
    if entry not in (plain,new):raise ValueError('Corrected writing-body author source drift; no metadata applied')
    entry[KEY]=deepcopy(D['record']);return entries

def knowledge_after():
    out=amended(B['knowledge_before']);out['learning_objectives']=objectives(out);return out

def lesson_after():
    out=deepcopy(B['course_before']);card=knowledge_after()
    for src,dest in MIRROR.items():out[dest]=deepcopy(card[src])
    out['objectives'][0]=card['what']
    out['objectives'][2]='先跟已有两篇完整修改示范理解要点展开，再自愿完成本课明确要求两句的开放题；参考非唯一，提交不自动判分。'
    out['practice_goal']='先从具体任务列信息、补有用细节、理顺联系，再自愿完成已有两句扩写题；两句仅是该题要求，不作为所有主体段的固定格式。'
    out['reflection_prompt']='说明每一处信息或细节如何回应题目、帮助读者；核查是否重复、编造或漏掉限制，不以句数与连接词数量自判掌握。'
    out['version']+='+'+VERSION;out[KEY]=deepcopy(D['record']);return out

def project_kb(data,after):
    out=deepcopy(data);row=target(out['entries']);new=knowledge_after()
    if row not in (B['knowledge_before'],new):raise ValueError('Unknown/partial writing-body knowledge state')
    row.clear();row.update(deepcopy(new if after else B['knowledge_before']));return out

def course_meta():
    out=deepcopy(B['course_meta']);out['version']+='+'+VERSION;out[KEY]=VERSION;return out

def project_course(data,after):
    out=deepcopy(data);row=target(out['lessons'])
    old=row==B['course_before'] and out.get('meta')==B['course_meta'] and out.get('sources')==B['course_sources']
    new=row==lesson_after() and out.get('meta')==course_meta() and out.get('sources')==B['course_sources']+[D['source']]
    if not(old or new):raise ValueError('Unknown/partial writing-body lesson/source state')
    if any(out.get('questions',{}).get(qid)!=q for qid,q in B['questions'].items()):raise ValueError('Existing writing-body question changed')
    row.clear();row.update(deepcopy(lesson_after() if after else B['course_before']));out['meta']=course_meta() if after else deepcopy(B['course_meta']);out['sources']=deepcopy(B['course_sources']+([D['source']] if after else []));return out
