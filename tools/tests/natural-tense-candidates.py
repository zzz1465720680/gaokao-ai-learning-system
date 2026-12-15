from english_plan_scope import baseline_runtime_bytes as english_plan_baseline_bytes
from pathlib import Path
from copy import deepcopy
import json,re,sys,subprocess,unittest,hashlib
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import natural_tense_candidates as N
from natural_candidates_scope import baseline_bank,baseline_lock_bytes,baseline_runtime_bytes
from question_tags_scope import baseline_bank as before_tags
def load():return before_tags(json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data/questionBank.js').read_text(),maxsplit=1)[1].strip().rstrip(';')))
class Candidates(unittest.TestCase):
 def test_exactly_two_new_records_keep_all_301_old_records_and_fields(self):
  b=load();self.assertEqual(len(b['questions']),303);old=baseline_bank(b);self.assertEqual(N.canonical(old),N.D['baseline_bank_sha256']);self.assertEqual(len(old['questions']),301)
  self.assertEqual(b['meta']['coveredKnowledge'],35);self.assertEqual(len(set(q['question_id'] for q in b['questions'])),303)
 def test_id_lock_only_appends_two_keys_and_advances_one_counter(self):
  actual=json.loads((ROOT/'tools/qb/id_lock.json').read_text());old=N.D['baseline_id_lock'];self.assertEqual(actual,N.D['expected_id_lock']);self.assertEqual(json.loads(baseline_lock_bytes(json.dumps(actual))),old)
  self.assertEqual({k:v for k,v in actual['keys'].items() if k in old['keys']},old['keys']);self.assertEqual(set(actual['keys'])-set(old['keys']),{'GRAM-0006#8','GRAM-0009#1'})
  self.assertEqual(actual['keys']['GRAM-0006#8'],'Q-GRAM-TENSE-000055');self.assertEqual(actual['keys']['GRAM-0009#1'],'Q-GRAM-TENSE-000056')
  counters=deepcopy(actual['counters']);counters['Q-GRAM-TENSE-']-=2;self.assertEqual(counters,old['counters'])
 def test_candidate_status_provenance_and_complete_context_are_honest(self):
  qs=[r['expected_question'] for r in N.D['rows']]
  for q in qs:
   self.assertEqual(q['verification_status'],'NEEDS_REVIEW');self.assertIsNone(q['review']);self.assertEqual(q['source_type'],'AI_GENERATED');self.assertEqual(q['source_ref'],'SR-AI1');self.assertFalse(q['candidate_review']['human_reviewed']);self.assertFalse(q['candidate_review']['formal_admission']);self.assertIn('不计正式掌握分',q['candidate_notice']);self.assertEqual(set(q['options']),set(q['option_explanations']));self.assertIn(q['correct_answer'],q['options']);self.assertFalse(q['material_id'])
  self.assertIn('Halfway through',qs[0]['stem']);self.assertIn('then continued',qs[0]['stem']);self.assertIn('expected',qs[1]['stem']);self.assertIn('不证明',qs[1]['explanation']);self.assertNotIn('过去进行时',qs[0]['stem']);self.assertEqual(len(set(q['family_id'] for q in qs)),2)
 def test_annotation_validates_before_mutating_even_on_late_failure(self):
  for mode in ['stem','review','missing','duplicate','old','index','meta','lock']:
   b=load();lock=deepcopy(N.D['expected_id_lock']);last=next(q for q in b['questions'] if q['question_id']==N.IDS[-1])
   if mode=='stem':last['stem']+=' drift'
   elif mode=='review':last['review']={'mode':'human'}
   elif mode=='missing':b['questions'].remove(last)
   elif mode=='duplicate':b['questions'].append(deepcopy(last))
   elif mode=='old':b['questions'][0]['correct_answer']='drift'
   elif mode=='index':b['index']['byKnowledge']['GRAM-0009']=[]
   elif mode=='meta':b['meta']['total']=999
   else:lock['keys']['GRAM-0006#1']='changed'
   before=deepcopy(b)
   with self.assertRaises(ValueError):N.annotate_bank(b,lock)
   self.assertEqual(b,before)
 def test_strict_inverse_cannot_hide_unrelated_records_or_metadata(self):
  for mode in ['extra','meta','top','candidate','unrelated']:
   b=load()
   if mode=='extra':b['questions'].append(deepcopy(b['questions'][0]))
   elif mode=='meta':b['meta']['total']=302
   elif mode=='top':b['unexpected']='drift'
   elif mode=='candidate':next(q for q in b['questions'] if q['question_id']==N.IDS[0])['options']['C']='changed'
   else:b['questions'][0]['explanation']+=' drift'
   with self.assertRaises(ValueError):baseline_bank(b)
 def test_failed_builder_validation_writes_neither_bank_nor_lock(self):
  import build_qb
  files=['js/data/questionBank.js','tools/qb/id_lock.json'];before={p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files}
  with patch.object(N,'annotate_bank',side_effect=ValueError('Injected candidate rejection')):
   with self.assertRaises(ValueError):build_qb.main()
  self.assertEqual(before,{p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files})
 def test_ui_changes_only_copy_provenance_and_render_plain_candidate_notice(self):
  for path in ['js/core/curriculum_runtime.js','js/ui/pages-learning.js']:
   self.assertEqual(hashlib.sha256(baseline_runtime_bytes(path,english_plan_baseline_bytes(path,(ROOT/path).read_bytes()))).hexdigest(),N.D['baseline_runtime_sha256'][path])
  self.assertEqual(load()['meta'][N.KEY]['new_formal_assessment_count'],0);self.assertEqual(load()['meta'][N.KEY]['gram_0006_formal_gap_remaining'],1)
 def test_rebuild_is_deterministic_and_does_not_touch_lessons_or_guides(self):
  files=['js/data/questionBank.js','tools/qb/id_lock.json','js/data/courseContent.js','js/data/teachingGuides.js','js/data/scienceGuides.js'];before={p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files}
  subprocess.run([sys.executable,'-B','tools/build_qb.py'],cwd=ROOT,check=True,capture_output=True);self.assertEqual(before,{p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files})
 def test_published_kb_bindings_stay_exact_while_trial_bank_retains_both_new_ids(self):
  b=load();published=N.published_knowledge_index(b);self.assertEqual(published,N.D['baseline_index']['byKnowledge']);self.assertEqual(N.published_knowledge_index(baseline_bank(b)),published)
  for row in N.D['rows']:
   kid=row['knowledge_id'];qid=row['expected_question']['question_id'];self.assertIn(qid,b['index']['byKnowledge'][kid]);self.assertNotIn(qid,published.get(kid,[]))
  files=['js/data/knowledgeBase.js','js/data/courseContent.js','js/data/teachingGuides.js','js/data/questionBank.js'];before={p:hashlib.sha256(english_plan_baseline_bytes(p,(ROOT/p).read_bytes())).hexdigest() for p in files}
  commands=[['tools/build_kb.py']]+[['tools/build_course_content.py',mode] for mode in ['--refresh-future-past-only','--refresh-eight-patterns-only','--refresh-foundation-lessons-only','--refresh-knowledge-consistency-only']]+[['tools/build_teaching_guides.py']]
  for args in commands:subprocess.run([sys.executable,'-B']+args,cwd=ROOT,check=True,capture_output=True)
  self.assertEqual(before,{p:hashlib.sha256(english_plan_baseline_bytes(p,(ROOT/p).read_bytes())).hexdigest() for p in files})
 def test_unknown_or_partial_candidate_bank_cannot_change_published_bindings(self):
  for mode in ['old','index','candidate','meta','extra']:
   b=load()
   if mode=='old':b['questions'][0]['stem']+=' drift'
   elif mode=='index':b['index']['byKnowledge']['GRAM-0009']=[]
   elif mode=='candidate':next(q for q in b['questions'] if q['question_id']==N.IDS[-1])['review']={'mode':'human'}
   elif mode=='meta':b['meta'].pop(N.KEY)
   else:b['extra']='drift'
   before=deepcopy(b)
   with self.assertRaises(ValueError):N.published_knowledge_index(b)
   self.assertEqual(b,before)
if __name__=='__main__':unittest.main(verbosity=2)
