"""Validate complete candidate records, prior questions and append-only IDs.

All validation finishes before metadata mutation or builder output writes.
NEEDS_REVIEW/review:null intentionally preserve the existing formal-pool gate.
"""
from pathlib import Path
from copy import deepcopy
import json,hashlib
D=json.loads(Path(__file__).with_suffix('.json').read_text());VERSION=D['version'];KEY='natural_tense_candidates'
IDS=tuple(row['expected_question']['question_id'] for row in D['rows'])
def canonical(value):return hashlib.sha256(json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def original_questions(rows):
 for row in D['rows']:
  q=row['expected_question'];found=[item for item in rows if item.get('question_id')==q['question_id']]
  if found!=[q]:raise ValueError('Candidate missing, duplicated or changed: '+q['question_id'])
 old=[deepcopy(q) for q in rows if q.get('question_id') not in IDS]
 if canonical(old)!=D['baseline_questions_sha256']:raise ValueError('Existing question content/order changed outside candidate scope')
 return old
def meta_record():return {'version':VERSION,'question_ids':list(IDS),'candidate_count':2,'new_formal_assessment_count':0,'human_reviewed':False,'admission':'NEEDS_REVIEW; allowTrial paths only; no owner waiver','gram_0006_formal_eligible_count':1,'gram_0006_formal_gap_remaining':1,'candidate_role':'basic comprehension, not full tense production or whole-point mastery','transfer_draft_not_admitted':'DRAFT-GRAM-0009-CENTRE-NOTES'}
def expected_meta():
 m=deepcopy(D['generated_meta_before_annotation']);m['version']+='+'+VERSION;m[KEY]=meta_record();return m
def annotate_bank(bank,lock):
 original_questions(bank['questions'])
 if lock!=D['expected_id_lock']:raise ValueError('Candidate ID lock is not the exact approved append')
 if bank.get('index')!=D['generated_index']:raise ValueError('Candidate question index drift')
 if bank.get('meta') not in [D['generated_meta_before_annotation'],expected_meta()]:raise ValueError('Candidate bank metadata drift')
 bank['meta']=expected_meta();return bank

def published_knowledge_index(bank):
 """Keep pending candidates out of the existing published card bindings.

 The complete QB index still includes both candidates for allowTrial calls.
 Existing card bindings are not silently revised by adding a pending item.
 """
 if canonical(bank)==D['baseline_bank_sha256']:return deepcopy(D['baseline_index']['byKnowledge'])
 old=original_questions(bank['questions'])
 if bank.get('meta')!=expected_meta() or bank.get('index')!=D['generated_index']:raise ValueError('Unvalidated candidate bank cannot change published card bindings')
 previous=deepcopy(bank);previous['questions']=old;previous['meta']=deepcopy(D['baseline_meta']);previous['index']=deepcopy(D['baseline_index'])
 if canonical(previous)!=D['baseline_bank_sha256']:raise ValueError('Unknown bank fields outside candidate scope')
 return deepcopy(D['baseline_index']['byKnowledge'])
