"""Strict test-only inverse of two revised basic-practice records and their indexes."""
from pathlib import Path
from copy import deepcopy
import json,sys,hashlib
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import time_perspective_questions as T

def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def baseline_questions(rows):
 from natural_candidates_scope import baseline_questions as before_candidates
 rows=before_candidates(rows)
 replacements={}
 for r in T.D['rows']:
  matches=[q for q in rows if q.get('question_id')==r['question_id']]
  if matches!=[T.expected_question(r)]:raise ValueError('Missing,duplicate or drifted time-perspective record: '+r['question_id'])
  replacements[r['question_id']]=r['before']
 return [deepcopy(replacements.get(q.get('question_id'),q)) for q in rows]

def baseline_bank(bank):
 from natural_candidates_scope import baseline_bank as before_candidates
 bank=before_candidates(bank)
 m=deepcopy(T.D['baseline_meta']);m['version']+='+'+T.VERSION;m['byPurpose']['PRACTICE']+=1;m['byPurpose']['ASSESSMENT']-=1;m[T.KEY]=T.meta_record()
 index=deepcopy(T.D['baseline_index'])
 for purpose in ['PRACTICE','ASSESSMENT']:index['byPurpose'][purpose]=[q['question_id'] for q in bank['questions'] if q['purpose']==purpose]
 if bank.get('meta')!=m or bank.get('index')!=index:raise ValueError('Time-perspective metadata/index drift')
 out=deepcopy(bank);out['questions']=baseline_questions(bank['questions']);out['meta']=deepcopy(T.D['baseline_meta']);out['index']=deepcopy(T.D['baseline_index'])
 if canonical(out)!=T.D['baseline_bank_sha256']:raise ValueError('Unrelated bank content changed outside time-perspective scope')
 return out

def bank_bytes(bank):return ('// 自动生成，请勿手改；改题库请编辑 tools/qbdata/*.py 后运行 tools/build_qb.py\nwindow.QUESTION_BANK = '+json.dumps(baseline_bank(bank),ensure_ascii=False,indent=1)+';\n').encode()
