"""Clarify one writing-closings card with its first complete guide while preserving its question."""
from copy import deepcopy
from pathlib import Path
import hashlib,json
from .knowledge_consistency import objectives,MIRROR
HERE=Path(__file__).parent
D=json.loads((HERE/'writing_closings_revision.json').read_text(encoding='utf-8'))
B=json.loads((HERE/'writing_closings_baseline.json').read_text(encoding='utf-8'))
KID=D['knowledge_id'];VERSION=D['version'];KEY='writing_closings_revision'
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def target(rows):
    found=[x for x in rows if x.get('id')==KID]
    if len(found)!=1:raise ValueError('Missing/duplicate writing-closings target')
    return found[0]
def amended(before):
    out=deepcopy(before)
    for f in D['fields']:
        if out.get(f['field'])!=f['before']:raise ValueError('Frozen writing-closings anchor drift '+f['field'])
        out[f['field']]=deepcopy(f['after'])
    out[KEY]=deepcopy(D['record']);return out

def source_after():return amended(B['source_before'])
def carry_revisions(entries):
    entry=target(entries);new=source_after();plain=deepcopy(new);plain.pop(KEY)
    if entry not in (plain,new):raise ValueError('Corrected writing-closings author source drift; no metadata applied')
    entry[KEY]=deepcopy(D['record']);return entries

def knowledge_after():
    out=amended(B['knowledge_before']);out['learning_objectives']=objectives(out);return out

def lesson_after():
    out=deepcopy(B['course_before']);card=knowledge_after()
    for src,dest in MIRROR.items():out[dest]=deepcopy(card[src])
    out['objectives'][0]=card['what']
    out['objectives'][2]='先跟三种完整情境分清回应事项、期限与对象，再自愿完成原邀请结尾题；参考非唯一，提交不自动判分。'
    out['practice_goal']='先说明每种情境为什么需要或不需要回复，再自愿完成原题的周三期限与期待见面要求；保留题设条件，参考非唯一。'
    out['reflection_prompt']='说明本结尾请谁回应什么、期限来自哪里；如果无需回复，解释为什么能自然结束。再核语法与题设格式，不以背句数量自判掌握。'
    out['version']+='+'+VERSION;out[KEY]=deepcopy(D['record']);return out

def project_kb(data,after):
    out=deepcopy(data);row=target(out['entries']);new=knowledge_after()
    if row not in (B['knowledge_before'],new):raise ValueError('Unknown/partial writing-closings knowledge state')
    row.clear();row.update(deepcopy(new if after else B['knowledge_before']));return out

def course_meta():
    out=deepcopy(B['course_meta']);out['version']+='+'+VERSION;out[KEY]=VERSION;return out

def project_course(data,after):
    out=deepcopy(data);row=target(out['lessons'])
    old=row==B['course_before'] and out.get('meta')==B['course_meta'] and out.get('sources')==B['course_sources']
    new=row==lesson_after() and out.get('meta')==course_meta() and out.get('sources')==B['course_sources']+[D['source']]
    if not(old or new):raise ValueError('Unknown/partial writing-closings lesson/source state')
    if any(out.get('questions',{}).get(qid)!=q for qid,q in B['questions'].items()):raise ValueError('Existing writing-closings question changed')
    row.clear();row.update(deepcopy(lesson_after() if after else B['course_before']));out['meta']=course_meta() if after else deepcopy(B['course_meta']);out['sources']=deepcopy(B['course_sources']+([D['source']] if after else []));return out

def teaching_meta():
    out=deepcopy(B['teaching_meta']);examples=D['guide']['examples']
    out['lessons']+=1;out['newly_enriched_lessons']+=1;out['worked_examples']+=len(examples)
    out['mapped_sentences']+=sum(len(e.get('sentence_maps',[])) for e in examples)
    out['sentence_parts']+=sum(len(m['parts']) for e in examples for m in e.get('sentence_maps',[]))
    out['contextual_glosses']+=sum(len(e.get('glosses',[])) for e in examples)
    out['outline_extended_ids']=out.get('outline_extended_ids',[])+[KID]
    out['recovery_scope']+=' WRITE-0004 receives its first complete guide: three context-sensitive closing examples preserve the first two original short-example texts and the existing ungraded open output; no new formal assessment.'
    return out

def project_teaching(data,after):
    out=deepcopy(data);present=KID in out['guides']
    if present and out['guides'][KID]!=D['guide']:raise ValueError('Writing-closing guide drift')
    if out.get('version')!=B['teaching_version']+('+'+VERSION if present else '') or out.get('meta')!=(teaching_meta() if present else B['teaching_meta']) or out.get('sources')!=B['teaching_sources']+([D['source']] if present else []):raise ValueError('Writing-closing metadata/source drift')
    out['guides'].pop(KID,None);out['version']=B['teaching_version'];out['meta']=deepcopy(B['teaching_meta']);out['sources']=deepcopy(B['teaching_sources'])
    if canonical(out)!=B['sha256']['teaching']:raise ValueError('Previous guides changed outside writing-closing scope')
    if after:
        out['guides'][KID]=deepcopy(D['guide']);out['version']+='+'+VERSION;out['meta']=teaching_meta();out['sources'].append(deepcopy(D['source']))
    return out

def validate_source():
    examples=D['guide']['examples'];maps=[m for e in examples for m in e.get('sentence_maps',[])]
    if len(D['fields'])!=15 or len(examples)!=3 or sum(len(e['steps']) for e in examples)!=15 or len(maps)!=4 or sum(len(m['parts']) for m in maps)!=16:raise ValueError('Writing-closing source scope drift')
    for i,old in enumerate(B['source_before']['examples']):
        if not examples[i]['problem'].startswith('原短例保留：'+old['en']+'\n原译：'+old['zh']+'\n'):raise ValueError('Original closing example order/text drift')
    for e in examples:
        text=e['problem']+'\n'+e['answer']+'\n'+'\n'.join(s['body'] for s in e['steps'])
        for m in e.get('sentence_maps',[]):
            if ''.join(p['text'] for p in m['parts'])!=m['sentence'] or m['sentence'] not in text:raise ValueError('Closing map reconstruction or source text drift')
    if '你叫Li Hua' not in examples[2]['problem'] or '你作为读书会组织者' not in examples[1]['problem']:raise ValueError('Closing sender/role condition drift')
    if D['record']['human_reviewed'] or D['record']['new_formal_assessment_questions'] or len(B['questions'])!=1 or next(iter(B['questions'].values()))['grading']!='PENDING_REVIEW':raise ValueError('Closing question/review scope drift')
validate_source()
