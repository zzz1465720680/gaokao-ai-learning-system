"""Context-sensitive opening paragraphs, preserving the original open question.

The author card is edited in kbdata/writing.py. This layer validates its complete
new value, carries previous wording, and updates only its mirrors and guide.
"""
from copy import deepcopy
from pathlib import Path
import hashlib,json
from .knowledge_consistency import objectives,MIRROR
HERE=Path(__file__).parent
D=json.loads((HERE/'writing_openings_revision.json').read_text(encoding='utf-8'))
B=json.loads((HERE/'writing_openings_baseline.json').read_text(encoding='utf-8'))
KID=D['knowledge_id'];VERSION=D['version'];KEY='writing_openings_revision'

def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def target(rows):
    found=[x for x in rows if x.get('id')==KID]
    if len(found)!=1:raise ValueError('Missing/duplicate writing-opening target')
    return found[0]
def amended(before):
    out=deepcopy(before)
    for f in D['fields']:
        if out.get(f['field'])!=f['before']:raise ValueError('Frozen writing source anchor drift '+f['field'])
        out[f['field']]=deepcopy(f['after'])
    return out
def source_after():
    out=amended(B['source_before']);out[KEY]=deepcopy(D['record']);return out
def carry_revisions(entries):
    entry=target(entries);expected=source_after();plain=deepcopy(expected);plain.pop(KEY)
    if entry not in (plain,expected):raise ValueError('Corrected writing author source drift; no provenance applied')
    entry[KEY]=deepcopy(D['record']);return entries
def knowledge_after():
    out=amended(B['knowledge_before']);out[KEY]=deepcopy(D['record']);out['learning_objectives']=objectives(out);return out
def lesson_after():
    out=deepcopy(B['course_before']);card=knowledge_after()
    for src,dest in MIRROR.items():out[dest]=deepcopy(card[src])
    out['objectives']=[card['what'],'能结合收件人已有信息解释身份、目的和细节的取舍；参考表达不是唯一模板。','原有一道开放练习可自愿提交，按信息与语气自查；不自动判分，也不代表正式掌握。']
    out['practice_goal']='先看完整情境示范，说明身份和目的表达的选择，再自愿完成原有邀请开头练习；参考非唯一，记录待评价作品。'
    out['reflection_prompt']='从读者已知信息、写信目的与关系三个角度，说明自己保留或省略哪些信息；再指出一处仍需核对的语言表达。'
    out['version']+='+'+VERSION;out[KEY]=deepcopy(D['record']);return out
def project_kb(data,after):
    out=deepcopy(data);row=target(out['entries']);new=knowledge_after()
    if row not in (B['knowledge_before'],new):raise ValueError('Unknown/partial writing knowledge state')
    row.clear();row.update(deepcopy(new if after else B['knowledge_before']));return out
def course_meta():
    out=deepcopy(B['course_meta']);out['version']+='+'+VERSION;out[KEY]=VERSION;return out
def project_course(data,after):
    out=deepcopy(data);row=target(out['lessons'])
    old=row==B['course_before'] and out.get('meta')==B['course_meta'] and out.get('sources')==B['course_sources']
    new=row==lesson_after() and out.get('meta')==course_meta() and out.get('sources')==B['course_sources']+[D['source']]
    if not (old or new):raise ValueError('Unknown/partial writing lesson or source state')
    if out.get('questions',{}).get(B['question']['id'])!=B['question']:raise ValueError('Original writing open question changed')
    row.clear();row.update(deepcopy(lesson_after() if after else B['course_before']));out['meta']=course_meta() if after else deepcopy(B['course_meta']);out['sources']=deepcopy(B['course_sources']+([D['source']] if after else []));return out
def teaching_meta():
    out=deepcopy(B['teaching_meta']);examples=D['guide']['examples']
    out['lessons']+=1;out['newly_enriched_lessons']+=1;out['worked_examples']+=len(examples)
    out['mapped_sentences']+=sum(len(e.get('sentence_maps',[])) for e in examples)
    out['sentence_parts']+=sum(len(m['parts']) for e in examples for m in e.get('sentence_maps',[]))
    out['contextual_glosses']+=sum(len(e.get('glosses',[])) for e in examples)
    out['outline_extended_ids']=out.get('outline_extended_ids',[])+[KID]
    out['recovery_scope']+=' WRITE-0002 source rules are clarified; its two original examples are expanded in place and followed by three new writing situations. The original open question is preserved, with no new formal assessment.'
    return out
def project_teaching(data,after):
    out=deepcopy(data);present=KID in out['guides']
    if present and out['guides'][KID]!=D['guide']:raise ValueError('Writing guide drift')
    if out.get('version')!=B['teaching_version']+('+'+VERSION if present else '') or out.get('meta')!=(teaching_meta() if present else B['teaching_meta']) or out.get('sources')!=B['teaching_sources']+([D['source']] if present else []):raise ValueError('Writing guide metadata/source drift')
    out['guides'].pop(KID,None);out['version']=B['teaching_version'];out['meta']=deepcopy(B['teaching_meta']);out['sources']=deepcopy(B['teaching_sources'])
    if canonical(out)!=B['sha256']['teaching']:raise ValueError('Previous guides changed outside writing scope')
    if after:
        out['guides'][KID]=deepcopy(D['guide']);out['version']+='+'+VERSION;out['meta']=teaching_meta();out['sources'].append(deepcopy(D['source']))
    return out
def validate_source():
    examples=D['guide']['examples']
    if len(examples)!=5 or sum(len(e['steps']) for e in examples)!=21:raise ValueError('Writing example/step scope drift')
    for i,old in enumerate(B['source_before']['examples']):
        if examples[i]['problem']!=old['en']+'\n'+old['zh']:raise ValueError('Original writing example order/text drift')
    for e in examples:
        if len(e.get('sentence_maps',[]))!=1:raise ValueError('Writing sentence-map scope drift')
        for m in e['sentence_maps']:
            if ''.join(p['text'] for p in m['parts'])!=m['sentence']:raise ValueError('Writing sentence-map reconstruction failed')
    if D['record']['human_reviewed'] or D['record']['new_formal_assessment_questions'] or B['question']['type']!='open':raise ValueError('Writing review/assessment scope drift')
validate_source()
