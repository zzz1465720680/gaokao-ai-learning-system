"""Clarify one inference card while preserving its complete guide and questions."""
from copy import deepcopy
from pathlib import Path
import hashlib,json
from .knowledge_consistency import objectives,MIRROR
HERE=Path(__file__).parent
D=json.loads((HERE/'reading_inference_revision.json').read_text(encoding='utf-8'))
B=json.loads((HERE/'reading_inference_baseline.json').read_text(encoding='utf-8'))
KID=D['knowledge_id'];VERSION=D['version'];KEY='reading_inference_revision'
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def target(rows):
    found=[x for x in rows if x.get('id')==KID]
    if len(found)!=1:raise ValueError('Missing/duplicate reading-inference target')
    return found[0]
def amended(before):
    out=deepcopy(before)
    for f in D['fields']:
        if out.get(f['field'])!=f['before']:raise ValueError('Frozen reading-inference anchor drift '+f['field'])
        out[f['field']]=deepcopy(f['after'])
    out[KEY]=deepcopy(D['record']);return out

def source_after():return amended(B['source_before'])
def carry_revisions(entries):
    entry=target(entries);new=source_after();plain=deepcopy(new);plain.pop(KEY)
    if entry not in (plain,new):raise ValueError('Corrected reading-inference author source drift; no metadata applied')
    entry[KEY]=deepcopy(D['record']);return entries

def knowledge_after():
    out=amended(B['knowledge_before']);out['learning_objectives']=objectives(out);return out

def lesson_after():
    out=deepcopy(B['course_before']);card=knowledge_after()
    for src,dest in MIRROR.items():out[dest]=deepcopy(card[src])
    out['title']=card['nameCn']
    out['objectives'][0]=card['what']
    out['objectives'][2]='先理解事实、推断关系与结论边界，再自愿完成已有练习；看过材料或参考后不把正确率当作未见题的独立表现。'
    out['practice_goal']='先跟完整示范找证据、说明联系、核范围和语气，再自愿做已有练习；原题可自动核对选项，但本课完成或自评不等于正式掌握。'
    out['reflection_prompt']='选择一个结论，说清原文事实、语境支持的联系和不能扩大之处；区分严格推出、较有支持的解释与证据不足的猜想。'
    out['version']+='+'+VERSION;out[KEY]=deepcopy(D['record']);return out

def project_kb(data,after):
    out=deepcopy(data);row=target(out['entries']);new=knowledge_after()
    if row not in (B['knowledge_before'],new):raise ValueError('Unknown/partial reading-inference knowledge state')
    row.clear();row.update(deepcopy(new if after else B['knowledge_before']));return out

def course_meta():
    out=deepcopy(B['course_meta']);out['version']+='+'+VERSION;out[KEY]=VERSION;return out

def project_course(data,after):
    out=deepcopy(data);row=target(out['lessons'])
    old=row==B['course_before'] and out.get('meta')==B['course_meta'] and out.get('sources')==B['course_sources']
    new=row==lesson_after() and out.get('meta')==course_meta() and out.get('sources')==B['course_sources']+[D['source']]
    if not(old or new):raise ValueError('Unknown/partial reading-inference lesson/source state')
    if any(out.get('questions',{}).get(qid)!=q for qid,q in B['questions'].items()):raise ValueError('Existing reading-inference question changed')
    row.clear();row.update(deepcopy(lesson_after() if after else B['course_before']));out['meta']=course_meta() if after else deepcopy(B['course_meta']);out['sources']=deepcopy(B['course_sources']+([D['source']] if after else []));return out
