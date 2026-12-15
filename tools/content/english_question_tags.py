"""Add one explain-first English card without inventing practice or mastery.

Versioned projections let older narrow builders validate their own records.
All checks finish on copies before any caller writes an output file.
"""
from pathlib import Path
from copy import deepcopy
import json,hashlib
HERE=Path(__file__).parent
D=json.loads((HERE/'english_question_tags_revision.json').read_text());B=json.loads((HERE/'english_question_tags_baseline.json').read_text())
KID=D['knowledge_id'];VERSION=D['version'];KEY='question_tags_extension'
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def kb_meta():
 m=deepcopy(B['kb_meta']);m['version']+='+'+VERSION;m['total']+=1;m['modules']['B']['entries']+=1;m[KEY]=deepcopy(D['record']);return m
def course_meta():
 m=deepcopy(B['course_meta']);m['version']+='+'+VERSION;m['stats']['lesson_count']+=1;m['stats']['lesson_modules']['grammar']+=1;m['stats']['explanation_only_lessons']=1;m[KEY]=deepcopy(D['record']);return m
def teaching_meta():
 m=deepcopy(B['teaching_meta']);m['lessons']+=1;m['newly_enriched_lessons']+=1;m['worked_examples']+=4;m['mapped_sentences']+=4;m['sentence_parts']+=sum(len(s['parts']) for e in D['guide']['examples'] for s in e['sentence_maps']);m['outline_added_ids']=m.get('outline_added_ids',[])+[KID];m['recovery_scope']+=' One new outline lesson on question tags; four authored worked examples, no new practice or formal assessment.';return m
def bank_meta():
 m=deepcopy(B['bank_meta']);m['version']+='+'+VERSION;m['totalKnowledge']+=1;m[KEY]=deepcopy(D['record']);return m
def check_rows(rows,ids,expected):
 found=[x for x in rows if x.get('id')==KID]
 if found and found!=[expected]:raise ValueError('Missing/duplicate or changed question-tag entry')
 if [x['id'] for x in rows if x['id']!=KID]!=ids:raise ValueError('Question-tag addition changed original identities/order')
 expected=list(ids);expected.insert(expected.index(D['insert_after'])+1,KID)
 if found and [x['id'] for x in rows]!=expected:raise ValueError('Question-tag insertion position drift')
 return bool(found)
def insert(rows,item):
 positions=[i for i,x in enumerate(rows) if x['id']==D['insert_after']]
 if len(positions)!=1:raise ValueError('Missing/duplicate question-tag insertion anchor')
 out=deepcopy(rows);out.insert(positions[0]+1,deepcopy(item));return out
def project_kb(kb,after):
 out=deepcopy(kb);present=check_rows(out['entries'],B['kb_ids'],D['card'])
 if out.get('meta')!=(kb_meta() if present else B['kb_meta']):raise ValueError('Question-tag KB metadata drift')
 rows=[x for x in out['entries'] if x['id']!=KID];out['entries']=insert(rows,D['card']) if after else rows;out['meta']=kb_meta() if after else deepcopy(B['kb_meta']);return out
def project_course(course,after):
 out=deepcopy(course);present=check_rows(out['lessons'],B['course_ids'],D['lesson'])
 expected_sources=B['course_sources']+([D['source']] if present else [])
 if out.get('meta')!=(course_meta() if present else B['course_meta']) or out.get('sources')!=expected_sources:raise ValueError('Question-tag course metadata/source drift')
 rows=[x for x in out['lessons'] if x['id']!=KID];out['lessons']=insert(rows,D['lesson']) if after else rows;out['meta']=course_meta() if after else deepcopy(B['course_meta']);out['sources']=deepcopy(B['course_sources']+([D['source']] if after else []));return out
def project_teaching(data,after):
 out=deepcopy(data);present=KID in out['guides']
 if present and out['guides'][KID]!=D['guide']:raise ValueError('Question-tag guide drift')
 if out['version']!=B['teaching_version']+('+'+VERSION if present else '') or out['meta']!=(teaching_meta() if present else B['teaching_meta']) or out['sources']!=B['teaching_sources']+([D['source']] if present else []):raise ValueError('Question-tag guide metadata/source drift')
 out['guides'].pop(KID,None);out['version']=B['teaching_version'];out['meta']=deepcopy(B['teaching_meta']);out['sources']=deepcopy(B['teaching_sources'])
 if canonical(out)!=B['sha256']['teaching']:raise ValueError('Original guides changed outside question-tag scope')
 if after:
  out['guides'][KID]=deepcopy(D['guide']);out['version']+='+'+VERSION;out['meta']=teaching_meta();out['sources'].append(deepcopy(D['source']))
 return out
def project_bank(bank,after):
 out=deepcopy(bank)
 if out.get('meta') not in [B['bank_meta'],bank_meta()]:raise ValueError('Question-tag bank coverage metadata drift')
 out['meta']=deepcopy(B['bank_meta'])
 if canonical(out)!=B['sha256']['bank']:raise ValueError('Question-tag lesson must not change any bank question/index')
 if after:out['meta']=bank_meta()
 return out
def validate_source():
 if D['card']['id']!=KID or D['lesson']['id']!=KID or D['card']['question_ids'] or D['lesson']['question_ids']:raise ValueError('Question-tag scope/identity drift')
 if D['card']['practice_status']!='EXPLANATION_ONLY' or D['lesson']['practice_status']!='EXPLANATION_ONLY':raise ValueError('Question-tag practice readiness must remain explicit')
 if len(D['guide']['examples'])!=4 or sum(len(e['steps']) for e in D['guide']['examples'])!=20:raise ValueError('Question-tag example/step scope drift')
 for e in D['guide']['examples']:
  if len(e.get('sentence_maps',[]))!=1:raise ValueError('Question-tag sentence-map scope drift')
  for s in e['sentence_maps']:
   if ''.join(p['text'] for p in s['parts'])!=s['sentence']:raise ValueError('Question-tag map sentence mismatch')
validate_source()
