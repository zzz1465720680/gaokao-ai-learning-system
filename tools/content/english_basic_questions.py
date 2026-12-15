"""Add one English question-forms card and two explicitly ungraded course outputs.

Versioned projections let older narrow builders validate their own records.
All checks finish on copies before any caller writes an output file.
"""
from pathlib import Path
from copy import deepcopy
import json,hashlib
HERE=Path(__file__).parent
D=json.loads((HERE/'english_basic_questions_revision.json').read_text(encoding='utf-8'));B=json.loads((HERE/'english_basic_questions_baseline.json').read_text(encoding='utf-8'))
KID=D['knowledge_id'];VERSION=D['version'];KEY='basic_questions_extension';QIDS=list(D['questions'])
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def kb_meta():
 m=deepcopy(B['kb_meta']);m['version']+='+'+VERSION;m['total']+=1;m['modules']['B']['entries']+=1;m[KEY]=deepcopy(D['record']);return m
def course_meta():
 m=deepcopy(B['course_meta']);m['version']+='+'+VERSION;m['stats']['lesson_count']+=1;m['stats']['lesson_modules']['grammar']+=1;m['stats']['question_count']+=2;m['stats']['question_types']['open']+=2;m[KEY]=deepcopy(D['record']);return m
def teaching_meta():
 m=deepcopy(B['teaching_meta']);m['lessons']+=1;m['newly_enriched_lessons']+=1;m['worked_examples']+=4;m['contextual_glosses']+=sum(len(e.get('glosses',[])) for e in D['guide']['examples']);m['mapped_sentences']+=5;m['sentence_parts']+=sum(len(s['parts']) for e in D['guide']['examples'] for s in e['sentence_maps']);m['outline_added_ids']=m.get('outline_added_ids',[])+[KID];m['recovery_scope']+=' One new foundation lesson on basic question forms; four worked examples and two optional ungraded course outputs, no formal assessment.';return m
def bank_meta():
 m=deepcopy(B['bank_meta']);m['version']+='+'+VERSION;m['totalKnowledge']+=1;m[KEY]=deepcopy(D['record']);return m
def check_rows(rows,ids,expected):
 found=[x for x in rows if x.get('id')==KID]
 if found and found!=[expected]:raise ValueError('Missing/duplicate or changed basic-question entry')
 if [x['id'] for x in rows if x['id']!=KID]!=ids:raise ValueError('Basic-question addition changed original identities/order')
 expected=list(ids);expected.insert(expected.index(D['insert_after'])+1,KID)
 if found and [x['id'] for x in rows]!=expected:raise ValueError('Basic-question insertion position drift')
 return bool(found)
def insert(rows,item):
 positions=[i for i,x in enumerate(rows) if x['id']==D['insert_after']]
 if len(positions)!=1:raise ValueError('Missing/duplicate basic-question insertion anchor')
 out=deepcopy(rows);out.insert(positions[0]+1,deepcopy(item));return out
def project_kb(kb,after):
 out=deepcopy(kb);present=check_rows(out['entries'],B['kb_ids'],D['card'])
 if out.get('meta')!=(kb_meta() if present else B['kb_meta']):raise ValueError('Basic-question KB metadata drift')
 rows=[x for x in out['entries'] if x['id']!=KID];out['entries']=insert(rows,D['card']) if after else rows;out['meta']=kb_meta() if after else deepcopy(B['kb_meta']);return out
def project_course(course,after):
 out=deepcopy(course);present=check_rows(out['lessons'],B['course_ids'],D['lesson'])
 expected_sources=B['course_sources']+([D['source']] if present else [])
 if out.get('meta')!=(course_meta() if present else B['course_meta']) or out.get('sources')!=expected_sources:raise ValueError('Basic-question course metadata/source drift')
 if present:
  if any(out['questions'].get(qid)!=D['questions'][qid] for qid in QIDS):raise ValueError('Basic-question optional output missing or changed')
 elif any(qid in out['questions'] for qid in QIDS):raise ValueError('Basic-question outputs appeared without their lesson')
 if [qid for qid in out['questions'] if qid not in QIDS]!=B['course_question_ids']:raise ValueError('Original course question identities/order changed')
 rows=[x for x in out['lessons'] if x['id']!=KID];out['lessons']=insert(rows,D['lesson']) if after else rows;out['meta']=course_meta() if after else deepcopy(B['course_meta']);out['sources']=deepcopy(B['course_sources']+([D['source']] if after else []))
 for qid in QIDS:out['questions'].pop(qid,None)
 if after:out['questions'].update(deepcopy(D['questions']))
 return out
def project_teaching(data,after):
 out=deepcopy(data);present=KID in out['guides']
 if present and out['guides'][KID]!=D['guide']:raise ValueError('Basic-question guide drift')
 if out['version']!=B['teaching_version']+('+'+VERSION if present else '') or out['meta']!=(teaching_meta() if present else B['teaching_meta']) or out['sources']!=B['teaching_sources']+([D['source']] if present else []):raise ValueError('Basic-question guide metadata/source drift')
 out['guides'].pop(KID,None);out['version']=B['teaching_version'];out['meta']=deepcopy(B['teaching_meta']);out['sources']=deepcopy(B['teaching_sources'])
 if canonical(out)!=B['sha256']['teaching']:raise ValueError('Original guides changed outside basic-question scope')
 if after:
  out['guides'][KID]=deepcopy(D['guide']);out['version']+='+'+VERSION;out['meta']=teaching_meta();out['sources'].append(deepcopy(D['source']))
 return out
def project_bank(bank,after):
 out=deepcopy(bank)
 if out.get('meta') not in [B['bank_meta'],bank_meta()]:raise ValueError('Basic-question bank coverage metadata drift')
 out['meta']=deepcopy(B['bank_meta'])
 if canonical(out)!=B['sha256']['bank']:raise ValueError('Basic-question lesson must not change any bank question/index')
 if after:out['meta']=bank_meta()
 return out
def validate_source():
 if D['card']['id']!=KID or D['lesson']['id']!=KID or D['card']['question_ids'] or D['lesson']['question_ids']!=QIDS or len(QIDS)!=2:raise ValueError('Basic-question identity/output scope drift')
 if D['card']['practice_status']!='OPTIONAL_UNGRADED_OUTPUT' or D['lesson']['practice_status']!='OPTIONAL_UNGRADED_OUTPUT':raise ValueError('Basic-question output readiness must remain explicit')
 for qid,q in D['questions'].items():
  if q['id']!=qid or q['question_id']!=qid or q['knowledge_id']!=KID or q['type']!='open' or q['grading']!='PENDING_REVIEW' or q['review'] is not None or q['verification_status']!='STRUCTURE_OK' or not q['answer'] or not q['rubric']:raise ValueError('Basic-question outputs must stay fully authored and ungraded')
 if len(D['guide']['examples'])!=4 or sum(len(e['steps']) for e in D['guide']['examples'])!=20 or [len(e.get('sentence_maps',[])) for e in D['guide']['examples']]!=[1,2,1,1]:raise ValueError('Basic-question example/map/step scope drift')
 for e in D['guide']['examples']:
  for s in e['sentence_maps']:
   if ''.join(p['text'] for p in s['parts'])!=s['sentence']:raise ValueError('Basic-question map sentence mismatch')
validate_source()
