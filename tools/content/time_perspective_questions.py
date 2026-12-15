"""Validate revised QB author source and keep new basic practice out of formal mastery."""
from pathlib import Path
from copy import deepcopy
import json,hashlib
D=json.loads(Path(__file__).with_suffix('.json').read_text());VERSION=D['version'];KEY='time_perspective_revision'

def revision(row):
 old=row['before']
 return {'version':VERSION,'date':'2026-10-02','reason':row['reason'],'previous_question':deepcopy(old),'answers_changed':False,'question_role':'指定表达目的的基础辨析，不是自然语境时态选择的高区分度检测','independent_ai_content_review':'passed','human_reviewed':False,'history_policy':'Retain all previous attempts, material snapshots and scores; never regrade historical records.'}
def expected_question(row):
 q=deepcopy(row['source_after']);q['verification_status']='STRUCTURE_OK';q['review']=None;q['family_id']=row['before']['family_id'];q[KEY]=revision(row);q['correction_note']=row['reason']+' 本版为基础辨析练习，不计正式掌握证据；旧作答和当时材料快照保留。'
 q['content_hash']=hashlib.sha256(json.dumps({k:v for k,v in q.items() if k!='content_hash'},ensure_ascii=False,sort_keys=True).encode()).hexdigest();return q

def carry_revisions(rows):
 pending=[]
 for row in D['rows']:
  found=[q for q in rows if q.get('question_id')==row['question_id']]
  if len(found)!=1:raise ValueError('Time-perspective question missing/duplicate: '+row['question_id'])
  q=found[0];after=expected_question(row)
  if q!=row['source_after'] and q!=after:raise ValueError('Time-perspective source/version/provenance drift: '+row['question_id'])
  pending.append((q,after))
 for q,after in pending:q.clear();q.update(deepcopy(after))
 return rows

def meta_record():return {'version':VERSION,'question_ids':[r['question_id'] for r in D['rows']],'new_formal_assessment_count':0,'new_role':'basic_practice','withdrawn_formal_assessment_ids':['Q-GRAM-TENSE-000051'],'unseen_assessment_gap':{'knowledge_id':'GRAM-0006','remaining_current_bank_assessment_questions':1,'needed_additional_independently_reviewed_unseen_questions':1},'human_reviewed':False}

def annotate_bank(bank):
 expected_version=D['baseline_meta']['version']+'+'+VERSION
 if bank['meta'].get(KEY) is not None and (bank['meta'][KEY]!=meta_record() or bank['meta']['version']!=expected_version):raise ValueError('Time-perspective bank provenance conflict')
 if bank['meta']['version'] not in [D['baseline_meta']['version'],expected_version]:raise ValueError('Unknown time-perspective bank baseline')
 for row in D['rows']:
  qs=[q for q in bank['questions'] if q.get('question_id')==row['question_id']]
  if qs!=[expected_question(row)]:raise ValueError('Bank does not contain fully validated time-perspective question')
 bank['meta']['version']=expected_version;bank['meta'][KEY]=meta_record();return bank
