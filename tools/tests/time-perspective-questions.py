from pathlib import Path
from copy import deepcopy
import hashlib,json,re,sys,subprocess,unittest
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import time_perspective_questions as T
from time_perspective_scope import canonical,baseline_questions,baseline_bank

from natural_candidates_scope import baseline_bank as before_candidates, baseline_lock_bytes
def load():return before_candidates(json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data/questionBank.js').read_text(),maxsplit=1)[1].strip().rstrip(';')))
class TimePerspective(unittest.TestCase):
 def test_exact_scope_preserves_all_ids_options_answers_and_other_299_questions(self):
  current=load();old=baseline_bank(current);self.assertEqual(canonical(old),T.D['baseline_bank_sha256']);self.assertEqual(len(current['questions']),301)
  for a,b in zip(current['questions'],old['questions']):
   for key in ['question_id','knowledge_ids','primary_knowledge_id','family_id','options','correct_answer','source_type','source_ref']:self.assertEqual(a.get(key),b.get(key),(a['question_id'],key))
  self.assertEqual(hashlib.sha256(baseline_lock_bytes((ROOT/'tools/qb/id_lock.json').read_bytes())).hexdigest(),T.D['id_lock_sha256'])
 def test_both_new_versions_are_basic_practice_without_inheriting_old_owner_waiver(self):
  b=load();qs={q['question_id']:q for q in b['questions']}
  for r in T.D['rows']:
   q=qs[r['question_id']];self.assertEqual(q['purpose'],'PRACTICE');self.assertEqual(q['verification_status'],'STRUCTURE_OK');self.assertIsNone(q['review']);self.assertEqual(q[T.KEY]['previous_question'],r['before']);self.assertFalse(q[T.KEY]['human_reviewed']);self.assertIn('基础辨析',q['correction_note']);self.assertNotEqual(q['version'],r['before']['version'])
  formal=[q for q in b['questions'] if q['primary_knowledge_id']=='GRAM-0006' and q['purpose'] in ['ASSESSMENT','EXAM_SIMULATION']];self.assertEqual([q['question_id'] for q in formal],['Q-GRAM-TENSE-000042']);self.assertEqual(b['meta'][T.KEY]['unseen_assessment_gap']['needed_additional_independently_reviewed_unseen_questions'],1)
 def test_all_revised_source_fields_and_new_hashes_are_validated(self):
  for r in T.D['rows']:
   after=T.expected_question(r)
   for k,v in r['proposed_content'].items():self.assertEqual(after[k],v)
   h=hashlib.sha256(json.dumps({k:v for k,v in after.items() if k!='content_hash'},ensure_ascii=False,sort_keys=True).encode()).hexdigest();self.assertEqual(after['content_hash'],h);self.assertNotEqual(h,r['before']['content_hash'])
  for path,s in T.D['sources'].items():self.assertEqual(hashlib.sha256((ROOT/path).read_bytes()).hexdigest(),s['after_sha256'])
 def test_source_annotation_is_atomic_idempotent_and_rejects_late_drift(self):
  raw=[deepcopy(r['source_after']) for r in T.D['rows']];T.carry_revisions(raw);once=deepcopy(raw);T.carry_revisions(raw);self.assertEqual(raw,once)
  for mode in ['stem','answer','version','review','missing','duplicate']:
   rows=[deepcopy(r['source_after']) for r in T.D['rows']]
   if mode=='stem':rows[-1]['stem']+=' drift'
   elif mode=='answer':rows[-1]['correct_answer']='A'
   elif mode=='version':rows[-1]['version']='new'
   elif mode=='review':rows[-1]['review']={'reviewer':'unknown'}
   elif mode=='missing':rows.pop()
   else:rows.append(deepcopy(rows[-1]))
   before=deepcopy(rows)
   with self.assertRaises(ValueError):T.carry_revisions(rows)
   self.assertEqual(rows,before)
 def test_strict_inverse_rejects_changed_metadata_index_targets_or_unrelated_question(self):
  for mode in ['meta','index','target','missing','unrelated']:
   b=load()
   if mode=='meta':b['meta']['version']='unknown'
   elif mode=='index':b['index']['byPurpose']['ASSESSMENT'].append('Q-GRAM-TENSE-000051')
   elif mode=='target':next(q for q in b['questions'] if q['question_id']==T.D['rows'][0]['question_id'])['review']={'reviewer':'unknown'}
   elif mode=='missing':b['questions']=[q for q in b['questions'] if q['question_id']!=T.D['rows'][1]['question_id']]
   else:b['questions'][0]['stem']+=' drift'
   with self.assertRaises(ValueError):baseline_bank(b)
 def test_late_source_failure_does_not_write_bank_or_id_lock(self):
  import build_qb
  files=['js/data/questionBank.js','tools/qb/id_lock.json'];before={p:(ROOT/p).read_bytes() for p in files}
  with patch.object(T,'carry_revisions',side_effect=ValueError('Injected late source validation failure')):
   with self.assertRaises(ValueError):build_qb.main()
  self.assertEqual(before,{p:(ROOT/p).read_bytes() for p in files})
 def test_generator_repeat_is_byte_identical(self):
  paths=['js/data/questionBank.js','tools/qb/id_lock.json','js/data/courseContent.js','js/data/teachingGuides.js'];before={p:(ROOT/p).read_bytes() for p in paths};subprocess.run([sys.executable,'-B','tools/build_qb.py'],cwd=ROOT,check=True,capture_output=True);self.assertEqual(before,{p:(ROOT/p).read_bytes() for p in paths})
if __name__=='__main__':unittest.main(verbosity=2)
