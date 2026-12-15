"""Evidence-reading guide plus bounded, versioned correction of two material references; three stable question IDs."""
from copy import deepcopy
from pathlib import Path
import hashlib,json
from .knowledge_consistency import objectives,MIRROR
HERE=Path(__file__).parent
D=json.loads((HERE/'writing_continuation_reading_revision.json').read_text(encoding='utf-8'))
B=json.loads((HERE/'writing_continuation_reading_baseline.json').read_text(encoding='utf-8'))
KID=D['knowledge_id'];VERSION=D['version'];KEY='writing_continuation_reading_revision'
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def target(rows):
    found=[x for x in rows if x.get('id')==KID]
    if len(found)!=1:raise ValueError('Missing/duplicate writing-continuation-reading target')
    return found[0]
def amended(before):
    out=deepcopy(before)
    for f in D['fields']:
        if out.get(f['field'])!=f['before']:raise ValueError('Frozen writing-continuation-reading anchor drift '+f['field'])
        out[f['field']]=deepcopy(f['after'])
    out[KEY]=deepcopy(D['record']);return out

def source_after():return amended(B['source_before'])
def carry_revisions(entries):
    entry=target(entries);new=source_after();plain=deepcopy(new);plain.pop(KEY)
    if entry not in (plain,new):raise ValueError('Corrected writing-continuation-reading author source drift; no metadata applied')
    entry[KEY]=deepcopy(D['record']);return entries

def knowledge_after():
    out=amended(B['knowledge_before']);out['learning_objectives']=objectives(out);return out

def lesson_after():
    out=deepcopy(B['course_before']);card=knowledge_after()
    for src,dest in MIRROR.items():out[dest]=deepcopy(card[src])
    out['objectives'][0]=card['what']
    out['objectives'][2]='先跟两个短例辨析和两篇完整原材料学习提取证据，再自愿完成原三道开放练习；参考非唯一，提交不自动判分。'
    out['practice_goal']='先说明原文证据、推断和拟补写的区别，再自愿完成原开放练习；已看参考后的作答记为复习，不冒充未见独立检测。'
    out['reflection_prompt']='说明一个事实、一项推断和一处段首约束，各指出依据；不要把参考新增内容当作原文。'
    out['version']+='+'+VERSION;out[KEY]=deepcopy(D['record']);return out

def project_kb(data,after):
    out=deepcopy(data);row=target(out['entries']);new=knowledge_after()
    if row not in (B['knowledge_before'],new):raise ValueError('Unknown/partial writing-continuation-reading knowledge state')
    row.clear();row.update(deepcopy(new if after else B['knowledge_before']));return out

def course_meta():
    out=deepcopy(B['course_meta']);out['version']+='+'+VERSION;out[KEY]=VERSION;return out

def project_course(data,after):
    out=deepcopy(data);row=target(out['lessons'])
    old=row==B['course_before'] and out.get('meta')==B['course_meta'] and out.get('sources')==B['course_sources']
    new=row==lesson_after() and out.get('meta')==course_meta() and out.get('sources')==B['course_sources']+[D['source']]
    if not(old or new):raise ValueError('Unknown/partial writing-continuation-reading lesson/source state')
    for qid,q in B['questions'].items():
        rev=next((r for r in D['question_revisions'] if r['id']==qid),None)
        expected=rev['after'] if rev and new else q
        if out['questions'].get(qid)!=expected:raise ValueError('Question drift '+qid)
    for mid,m in B['materials'].items():
        rev=next(r for r in D['material_revisions'] if r['id']==mid)
        if out['materials'].get(mid)!=(rev['after'] if new else m):raise ValueError('Material drift '+mid)
    project_materials(out,after)
    row.clear();row.update(deepcopy(lesson_after() if after else B['course_before']))
    out['meta']=course_meta() if after else deepcopy(B['course_meta']);out['sources']=deepcopy(B['course_sources']+([D['source']] if after else []));return out

def project_materials(data,after):
    for key,revisions in [('materials',D['material_revisions']),('questions',D['question_revisions'])]:
        for r in revisions:
            if data[key].get(r['id']) not in (r['before'],r['after']):raise ValueError('Partial material/question state '+r['id'])
            data[key][r['id']]=deepcopy(r['after' if after else 'before'])
    return data

def teaching_meta():
    out=deepcopy(B['teaching_meta']);examples=D['guide']['examples']
    out['lessons']+=1;out['newly_enriched_lessons']+=1;out['worked_examples']+=len(examples)
    out['mapped_sentences']+=sum(len(e.get('sentence_maps',[])) for e in examples)
    out['sentence_parts']+=sum(len(m['parts']) for e in examples for m in e.get('sentence_maps',[]))
    out['contextual_glosses']+=sum(len(e.get('glosses',[])) for e in examples)
    out['outline_extended_ids']=out.get('outline_extended_ids',[])+[KID]
    out['recovery_scope']+=' WRITE-0028 receives a newly authored evidence-reading guide with original short-example positions preserved. CN-01 late-form outcome and CN-02 nonmandatory-repair criteria are narrowly version-corrected; no new questions, formal assessment or exact recovery claimed.'
    return out

def project_teaching(data,after):
    out=deepcopy(data);present=KID in out['guides']
    if present and out['guides'][KID]!=D['guide']:raise ValueError('Continuation-reading guide drift')
    if out.get('version')!=B['teaching_version']+('+'+VERSION if present else '') or out.get('meta')!=(teaching_meta() if present else B['teaching_meta']) or out.get('sources')!=B['teaching_sources']+([D['source']] if present else []):raise ValueError('Continuation-reading metadata/source drift')
    out['guides'].pop(KID,None);out['version']=B['teaching_version'];out['meta']=deepcopy(B['teaching_meta']);out['sources']=deepcopy(B['teaching_sources'])
    if canonical(out)!=B['sha256']['teaching']:raise ValueError('Previous guides changed outside writing-continuation-reading scope')
    if after:
        out['guides'][KID]=deepcopy(D['guide']);out['version']+='+'+VERSION;out['meta']=teaching_meta();out['sources'].append(deepcopy(D['source']))
    return out


def amend_author_entries(entries):
    row=target(entries)
    if row!=B['source_before']:raise ValueError('Author source baseline drift')
    row.clear();row.update(source_after());return entries

def amend_writing_materials(materials):
    for rev in D['material_revisions']:
        row=next(x for x in materials if x['id']==rev['id'])
        before=deepcopy(rev['before']);after=deepcopy(rev['after'])
        for m in (before,after):
            for key in ('word_count','model_word_count','question_ids'):m.pop(key,None)
        qr=next(r for r in D['question_revisions'] if r['id']==rev['id']+'-Q01')
        before['questions']=[qr['before']];after['questions']=[qr['after']]
        if row!=before:raise ValueError('Author material source drift '+rev['id'])
        row.clear();row.update(after)
    return materials

def validate_source():
    g=D['guide']
    assert len(g['examples'])==4 and all(all(c.get(k) for k in ('left','right','rule')) for c in g['contrasts'])
    assert g['example_review_question_ids']==[[],[],['CX-WRITE-0028-01','CN-01-Q01'],['CN-02-Q01']]
    assert g['material_review_question_ids']=={'CN-01':['CX-WRITE-0028-01','CN-01-Q01'],'CN-02':['CN-02-Q01']}
    for i,e in enumerate(B['source_before']['examples']):assert g['examples'][i]['problem'].startswith('原短例保留：'+e['en']+'\n原译：'+e['zh']+'\n')
    for r in D['material_revisions']:assert r['after']['body']==r['before']['body']
    for r in D['question_revisions']:assert r['after']['prompt']==r['before']['prompt']
validate_source()
