"""Layered reading examples and one versioned, ungraded reference clarification."""
from copy import deepcopy
from pathlib import Path
import hashlib,json
from .knowledge_consistency import objectives,MIRROR
HERE=Path(__file__).parent
D=json.loads((HERE/'reading_sentence_depth_revision.json').read_text(encoding='utf-8'))
B=json.loads((HERE/'reading_sentence_depth_baseline.json').read_text(encoding='utf-8'))
KID=D['knowledge_id'];QID=D['question_id'];VERSION=D['version'];KEY='reading_sentence_revision'
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def target(rows,kid=KID):
    found=[x for x in rows if x.get('id')==kid]
    if len(found)!=1:raise ValueError('Missing/duplicate reading-depth target '+kid)
    return found[0]
def amended(before):
    out=deepcopy(before)
    for f in D['fields']:
        if out.get(f['field'])!=f['before']:raise ValueError('Frozen reading source anchor drift '+f['field'])
        out[f['field']]=deepcopy(f['after'])
    out[KEY]=deepcopy(D['record']);return out
def source_after():return amended(B['source_before'])
def carry_revisions(entries):
    entry=target(entries);new=source_after();plain=deepcopy(new);plain.pop(KEY)
    if entry not in (plain,new):raise ValueError('Corrected reading author source drift; no metadata applied')
    entry[KEY]=deepcopy(D['record']);return entries
def source_question_plain():
    out=deepcopy(B['question_before'])
    for field in ['explain','rubric']:out[field]=deepcopy(D['question_after'][field])
    return out
def revise_source_question(questions):
    q=target(questions,QID)
    if q not in (source_question_plain(),D['question_after']):raise ValueError('Corrected reading question source drift; no version applied')
    q.clear();q.update(deepcopy(D['question_after']));return questions
def knowledge_after():
    out=amended(B['knowledge_before']);out['learning_objectives']=objectives(out);return out
def lesson_after():
    out=deepcopy(B['course_before']);card=knowledge_after()
    for src,dest in MIRROR.items():out[dest]=deepcopy(card[src])
    out['objectives']=[card['what'],'跟着原有两例及新增两篇短文，说明各层级的作用，保留否定与证据范围。','原有一道开放分析题可自愿完成；参考与自查要求已澄清，仍待评价，不自动证明正式掌握。']
    out['practice_goal']='先看完整拆句图和上下文示范，再自愿分析原有句子；保留必要内容、否定和范围，记录待评价的解释。'
    out['reflection_prompt']='指出一句里哪个部分是必要内容、哪个部分是修饰，并说明漏掉哪处否定或范围会改变原意；不要只记录用了多少秒。'
    out['version']+='+'+VERSION;out[KEY]=deepcopy(D['record']);return out
def project_kb(data,after):
    out=deepcopy(data);row=target(out['entries']);new=knowledge_after()
    if row not in (B['knowledge_before'],new):raise ValueError('Unknown/partial reading knowledge state')
    row.clear();row.update(deepcopy(new if after else B['knowledge_before']));return out
def course_meta():
    out=deepcopy(B['course_meta']);out['version']+='+'+VERSION;out[KEY]=VERSION;return out
def project_course(data,after):
    out=deepcopy(data);row=target(out['lessons']);q=out.get('questions',{}).get(QID)
    old=row==B['course_before'] and q==B['question_before'] and out.get('meta')==B['course_meta'] and out.get('sources')==B['course_sources']
    new=row==lesson_after() and q==D['question_after'] and out.get('meta')==course_meta() and out.get('sources')==B['course_sources']+[D['source']]
    if not(old or new):raise ValueError('Unknown/partial reading lesson, question or source state')
    row.clear();row.update(deepcopy(lesson_after() if after else B['course_before']));out['questions'][QID]=deepcopy(D['question_after'] if after else B['question_before']);out['meta']=course_meta() if after else deepcopy(B['course_meta']);out['sources']=deepcopy(B['course_sources']+([D['source']] if after else []));return out
def teaching_meta():
    out=deepcopy(B['teaching_meta']);examples=D['guide_after']['examples']
    out['worked_examples']+=2;out['mapped_sentences']+=4;out['sentence_parts']+=sum(len(m['parts']) for e in examples for m in e.get('sentence_maps',[]));out['contextual_glosses']+=sum(len(e.get('glosses',[])) for e in examples[2:])
    out['outline_extended_ids']=out.get('outline_extended_ids',[])+[KID]
    out['recovery_scope']+=' READ-0004 keeps its original two worked explanations, adds sentence maps and two contextual examples for clause layers and evidence boundaries; its existing open answer is preserved with a versioned explanation/rubric clarification.'
    return out
def project_teaching(data,after):
    out=deepcopy(data);guide=out['guides'].get(KID)
    old=guide==B['guide_before'] and out.get('version')==B['teaching_version'] and out.get('meta')==B['teaching_meta'] and out.get('sources')==B['teaching_sources']
    new=guide==D['guide_after'] and out.get('version')==B['teaching_version']+'+'+VERSION and out.get('meta')==teaching_meta() and out.get('sources')==B['teaching_sources']+[D['source']]
    if not(old or new):raise ValueError('Unknown/partial reading guide or source state')
    out['guides'][KID]=deepcopy(B['guide_before']);out['version']=B['teaching_version'];out['meta']=deepcopy(B['teaching_meta']);out['sources']=deepcopy(B['teaching_sources'])
    if canonical(out)!=B['sha256']['teaching']:raise ValueError('Unrelated guide changed outside reading-depth scope')
    if after:
        out['guides'][KID]=deepcopy(D['guide_after']);out['version']+='+'+VERSION;out['meta']=teaching_meta();out['sources'].append(deepcopy(D['source']))
    return out
def validate_source():
    examples=D['guide_after']['examples']
    if len(examples)!=4 or sum(len(e['steps']) for e in examples)!=16:raise ValueError('Reading example/step scope drift')
    for i,old in enumerate(B['guide_before']['examples']):
        row=deepcopy(examples[i]);row.pop('sentence_maps',None)
        if row!=old:raise ValueError('Original reading example body/order changed')
    for e in examples:
        if len(e.get('sentence_maps',[]))!=1:raise ValueError('Reading map scope drift')
        for m in e['sentence_maps']:
            if ''.join(p['text'] for p in m['parts'])!=m['sentence']:raise ValueError('Reading map reconstruction failed')
    q=deepcopy(D['question_after'])
    if q.pop(KEY)['previous_question']!=B['question_before']:raise ValueError('Reading old question snapshot mismatch')
    q.pop('correction_note');q['version']=B['question_before']['version']
    for k in ['explain','rubric']:q[k]=deepcopy(B['question_before'][k])
    if q!=B['question_before']:raise ValueError('Reading question changes exceeded clarification scope')
validate_source()
