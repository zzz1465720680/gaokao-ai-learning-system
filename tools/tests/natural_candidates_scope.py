"""Strict test-only removal of exactly two fully validated appended records.

Legacy suites retain their earlier proof boundary; unrelated changes fail.
"""
from pathlib import Path
from copy import deepcopy
import json,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import natural_tense_candidates as N
def baseline_questions(rows):
 # Accept the actual previous 301 records for older layers that already projected.
 if N.canonical(rows)==N.D['baseline_questions_sha256']:return deepcopy(rows)
 return N.original_questions(rows)
def baseline_bank(bank):
 if N.canonical(bank)==N.D['baseline_bank_sha256']:return deepcopy(bank)
 from question_tags_scope import baseline_bank as before_tags
 bank=before_tags(bank)
 if N.canonical(bank)==N.D['baseline_bank_sha256']:return deepcopy(bank)
 old=N.original_questions(bank['questions'])
 if bank.get('meta')!=N.expected_meta() or bank.get('index')!=N.D['generated_index']:raise ValueError('Candidate metadata/index drift')
 out=deepcopy(bank);out['questions']=old;out['meta']=deepcopy(N.D['baseline_meta']);out['index']=deepcopy(N.D['baseline_index'])
 if N.canonical(out)!=N.D['baseline_bank_sha256']:raise ValueError('Unrelated bank fields changed')
 return out
def baseline_lock_bytes(raw):
 lock=json.loads(raw)
 if lock not in [N.D['baseline_id_lock'],N.D['expected_id_lock']]:raise ValueError('Unrelated ID-lock drift')
 return json.dumps(N.D['baseline_id_lock'],ensure_ascii=False,indent=1).encode()
def baseline_runtime_bytes(path,raw):
 additions={
  'js/core/curriculum_runtime.js':'    if(q.candidate_notice)out.candidate_notice=q.candidate_notice;\n    if(q.candidate_review)out.candidate_review=clone(q.candidate_review);\n',
  'js/ui/pages-learning.js':"      q.candidate_notice?h('p.hint.candidate-notice',{text:q.candidate_notice}):null,\n",
 }
 if path not in additions:return raw
 text=raw.decode();addition=additions[path]
 if text.count(addition)!=1:raise ValueError('Candidate UI/adapter drift: '+path)
 return text.replace(addition,'',1).encode()
