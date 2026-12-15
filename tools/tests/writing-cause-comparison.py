"""WRITE-0027 authored content, exact additive scope and serial generation."""
from pathlib import Path
from copy import deepcopy
import hashlib,json,re,subprocess,sys,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import writing_cause_comparison as I
from writing_cause_comparison_scope import project,baseline_source
from writing_logical_relations_scope import project as before_logical, baseline_runtime_bytes as runtime_before_logical, baseline_source_bytes as source_before_logical
FILES={'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
def load(kind):return before_logical(json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/FILES[kind]).read_text(),maxsplit=1)[1].strip().rstrip(';')),kind)
class CauseContent(unittest.TestCase):
 def test_exact_frozen_global_scope(self):
  for kind in FILES:self.assertEqual(I.canonical(project(load(kind),kind)),I.B['sha256'][kind])
  self.assertEqual((len(load('teaching')['guides']),load('teaching')['meta']['worked_examples']), (115,252))
  self.assertEqual((len(load('course')['questions']),len(load('bank')['questions'])),(520,303))
 def test_authored_source_matches_generated_card_and_lesson(self):
  import build_kb
  rows=build_kb.load_entries()[0];self.assertEqual(I.target(rows),I.source_after());self.assertEqual(I.canonical(baseline_source(rows)),I.B['source_sha256'])
  self.assertEqual(I.target(load('kb')['entries']),I.knowledge_after());self.assertEqual(I.target(load('course')['lessons']),I.lesson_after())
  self.assertEqual(len(I.D['fields']),16);self.assertNotIn('better equipped',str(I.source_after()['tiers']))
 def test_original_short_examples_and_order(self):
  for i,old in enumerate(I.B['source_before']['examples']):
   for k in ('en','zh'):self.assertEqual(I.source_after()['examples'][i][k],old[k])
   self.assertTrue(I.D['guide']['examples'][i]['problem'].startswith('原短例保留：'+old['en']+'\n原译：'+old['zh']+'\n'))
 def test_three_actual_demonstrations_have_complete_steps(self):
  examples=I.D['guide']['examples'];self.assertEqual([len(x['steps']) for x in examples],[8,7,9]);self.assertEqual(sum(len(e['steps']) for e in examples),I.D['record']['worked_steps'])
  for e in examples:
   for f in ['title','problem','answer','transfer']:self.assertTrue(e[f])
   for s in e['steps']:self.assertTrue(s['title']);self.assertTrue(s['body'])
 def test_one_reference_only_version_two(self):
  c=load('course');old=project(c,'course');qid='CX-WRITE-0027-01';q=c['questions'][qid];before=old['questions'][qid]
  self.assertEqual({k for k in q if q[k]!=before[k]},{'version','answer','accepted','explain','rubric'});self.assertEqual(q['version'],'2')
  self.assertEqual(q['prompt'],'根据虚构结果写两句：安静条件正确8题，有音乐正确6题；不可推出音乐总有害。')
  self.assertEqual(q['accepted'],[q['answer']]);self.assertEqual((q['type'],q['grading'],q['purpose']),('open','PENDING_REVIEW','PRACTICE'))
  self.assertNotIn('short trial',q['answer']);self.assertNotIn('I answered',q['answer']);self.assertIn('eight in silence and six with music',q['answer'])
  for k in ['materials','day_bindings']:self.assertEqual(c[k],old[k])
  self.assertEqual({k:v for k,v in c['questions'].items() if k!=qid},{k:v for k,v in old['questions'].items() if k!=qid})
 def test_same_author_question_no_new_material_or_owner(self):
  from content.writing import QUESTIONS,MATERIALS
  qid='CX-WRITE-0027-01';self.assertEqual(next(q for q in QUESTIONS if q['id']==qid),load('course')['questions'][qid]);self.assertEqual(I.D['material_revisions'],[])
  self.assertNotIn('material_review_question_ids',I.D['guide']);self.assertEqual(I.lesson_after()['extension_material_ids'],['CW-09']);self.assertEqual(I.lesson_after()['material_ids'],[])
 def test_unrelated_guides_and_independent_output_unchanged(self):
  current=load('teaching');old=project(current,'teaching');self.assertEqual({k:v for k,v in current['guides'].items() if k!=I.KID},old['guides']);self.assertEqual(current['example_supplements'],old['example_supplements'])
  self.assertNotIn('WRITE-0023',current['guides']);manifest=json.loads((ROOT/'docs/reviews/english-cause-comparison-20261003/input-manifest.json').read_text())['files']
  for p in ['js/data/speechOutput.js','js/core/speech_output.js','js/ui/pages-speech-output.js','js/data/questionBank.js']:
   self.assertEqual(hashlib.sha256((ROOT/p).read_bytes()).hexdigest(),manifest[p])
 def test_evidence_units_and_simple_language_boundaries(self):
  g=I.D['guide'];text=json.dumps(g,ensure_ascii=False)
  for required in ['名词短语','主语','谓语','比较级','正确率','总题数','因果','非唯一','待评价','自愿']:self.assertIn(required,text)
  q=load('course')['questions']['CX-WRITE-0027-01'];self.assertIn('do not show that music caused the difference',q['answer']);self.assertIn('or that it always harms learning',q['answer'])
  for forbidden in ['80%','60%','I answered','short trial']:self.assertNotIn(forbidden,q['answer'])
 def test_exact_example_mapping_and_no_general_answer_leak(self):
  g=I.D['guide'];q=load('course')['questions']['CX-WRITE-0027-01'];self.assertEqual(g['review_question_ids'],[q['id']]);self.assertEqual(g['example_review_question_ids'],[[],[],[q['id']]])
  general={k:v for k,v in g.items() if k not in ['examples','review_question_ids','example_review_question_ids']};general['examples']=g['examples'][:2];text=json.dumps(general,ensure_ascii=False)
  self.assertNotIn(q['answer'],text);self.assertNotIn('eight in silence',text);self.assertNotIn('正确8题',text)
  self.assertIn(q['answer'],g['examples'][2]['answer']);self.assertIn(q['prompt'],g['examples'][2]['problem'])
 def test_serial_rebuild_is_byte_identical(self):
  paths=['js/data/'+f for f in FILES.values()]+['js/data/scienceGuides.js','js/data/speechOutput.js','docs/content/content_manifest.json','docs/content/课程目录.md'];before={p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths}
  for args in [['tools/build_kb.py'],['tools/build_course_content.py','--refresh-cause-comparison-only'],['tools/build_teaching_guides.py']]:subprocess.run([sys.executable,'-B',*args],cwd=ROOT,check=True,stdout=subprocess.DEVNULL)
  self.assertEqual(before,{p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths})
if __name__=='__main__':unittest.main(verbosity=2)
