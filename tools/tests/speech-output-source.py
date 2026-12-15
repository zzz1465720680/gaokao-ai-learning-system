"""Source contracts for two voluntary speech scenarios; not teacher certification."""
from pathlib import Path
import copy,hashlib,importlib.util,json,re,subprocess,sys,unittest
ROOT=Path(__file__).resolve().parents[2]
BASE='2a7eab4077b39b8082abbbca08d859606da5c45a'
sys.path.insert(0,str(ROOT/'tools'))
import build_speech_output as B
D=json.loads(B.SOURCE.read_text())
INPUT=json.loads((ROOT/'docs/reviews/english-independent-output-20261003/input-hashes.json').read_text())['files']
from writing_cause_comparison_scope import baseline_english_bytes as cause_english_bytes, baseline_source_bytes as cause_source_bytes
class SpeechOutput(unittest.TestCase):
 def test_extensible_scenarios_preserve_original_two_and_separate_families(self):
  self.assertEqual(B.validate(copy.deepcopy(D)),D)
  self.assertEqual(len({q['family_id'] for q in D['scenarios']}),len(D['scenarios']))
  original=json.loads(subprocess.run(['git','show',BASE+':tools/content/speech_output.json'],cwd=ROOT,check=True,capture_output=True).stdout)
  self.assertEqual(D['scenarios'][:2],original['scenarios'][:2]);self.assertEqual(len(D['scenarios']),4)
 def test_generated_data_is_exact_source_render(self):
  self.assertEqual(B.TARGET.read_text(),B.render(D))
 def test_original_questions_guides_and_bindings_unchanged(self):
  for p in ['js/data/teachingGuides.js','js/data/questionBank.js','tools/content/writing.py']:
   original=subprocess.run(['git','show',BASE+':'+p],cwd=ROOT,check=True,capture_output=True).stdout
   self.assertEqual((ROOT/p).read_bytes(),original,p)
 def test_review_consistency_changes_only_two_cards_and_preserves_all_questions(self):
  def load(raw):
   text=raw.decode('utf-8');match=re.search(r'window\.\w+\s*=\s*',text);return json.loads(text[match.end():].strip().rstrip(';') if match else text)
  for name,kid,groups in [('js/data/knowledgeBase.js','WRITE-0008',['entries']),('js/data/courseContent.js','WRITE-0008',['lessons']),('js/data/chemistry.js','CHEM-BASE-0005',['cards','lessons'])]:
   old=load(subprocess.run(['git','show',BASE+':'+name],cwd=ROOT,check=True,capture_output=True).stdout);new=load((ROOT/name).read_bytes())
   for group in groups:
    rows={x['id']:x for x in old[group]};self.assertEqual([x['id'] for x in new[group]],[x['id'] for x in old[group]])
    for i,x in enumerate(new[group]):
     if x['id']==kid:new[group][i]=rows[kid]
   self.assertEqual(new,old,name)
  source=json.loads((ROOT/'packages/高考化学核心知识库.json').read_text());card=next(x for x in source if x['id']=='CHEM-BASE-0005')
  self.assertNotIn('6道',json.dumps([card['mastery'],card['testItems'],card['learning_objectives']],ensure_ascii=False))
 def test_help_references_match_and_lower_levels_are_distinct(self):
  for q in D['scenarios']:
   for stage in q['stages'].values():
    ref=stage['reference']['text']
    self.assertGreater(len(ref),30)
    self.assertEqual(stage['help'][2]['text'],ref)
    self.assertNotIn(ref,stage['help'][0]['text']);self.assertNotIn(ref,stage['help'][1]['text'])
 def test_no_old_speech_topic_or_question_identity(self):
  text=json.dumps(D['scenarios'],ensure_ascii=False).lower()
  self.assertEqual(D['exposure_contract']['legacy_answer_aliases'],[])
  for old in ['cx-write-0036-01','cw-07-q01','small question','have you ever stayed quiet']:
   self.assertNotIn(old,text)
 def test_reference_word_counts_and_ranges(self):
  pattern=re.compile(D['word_count_policy']['pattern'])
  for q in D['scenarios']:
   for name,stage in q['stages'].items():
    count=len(pattern.findall(stage['reference']['text']))
    self.assertEqual(count,stage['reference']['word_count'])
    low,high=stage['word_range'];self.assertGreaterEqual(count,low);self.assertLessEqual(count,high)
    if name=='micro':self.assertEqual(len(re.findall(r'[.!?](?:\s|$)',stage['reference']['text'])),3)
 def test_schema_rejects_third_or_duplicate_question(self):
  for mode in ['third','family','role','help']:
   bad=copy.deepcopy(D)
   if mode=='third':bad['scenarios'].append(copy.deepcopy(bad['scenarios'][0]))
   elif mode=='family':bad['scenarios'][1]['family_id']=bad['scenarios'][0]['family_id']
   elif mode=='role':bad['scenarios'][1]['role']='unknown'
   else:bad['scenarios'][0]['stages']['full']['help'][2]['text']='not reference'
   with self.assertRaises(AssertionError):B.validate(bad)
 def test_build_is_idempotent(self):
  before=B.TARGET.read_bytes()
  subprocess.run([sys.executable,str(ROOT/'tools/build_speech_output.py')],check=True,cwd=ROOT,capture_output=True)
  self.assertEqual(B.TARGET.read_bytes(),before)
 def test_feedback_criteria_and_revision_prompts_are_present(self):
  for q in D['scenarios']:
   for stage in q['stages'].values():
    self.assertGreaterEqual(len(stage['rubric']),3)
    for r in stage['rubric']:
     self.assertTrue(r['criterion']);self.assertTrue(r['evidence']);self.assertTrue(r['revision_prompt'])
if __name__=='__main__':unittest.main(verbosity=2)
