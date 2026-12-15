"""Venn: preserve all original mathematics, validate region models and bounded UI."""
from pathlib import Path
from copy import deepcopy
import json,re,sys,subprocess,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import math_venn as V
from math_venn_scope import canonical,baseline_science_guides,baseline_runtime_bytes

def load(n):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/n).read_text(),maxsplit=1)[1].strip().rstrip(';'))
M=load('math.js');G=load('scienceGuides.js');D=V.D['guide'];vis=D['diagram']['visual']
class Venn(unittest.TestCase):
 def test_all_original_math_data_and_five_questions_preserved(self):
  from math_mirror_scope import baseline_math
  self.assertEqual(canonical(baseline_math(M)),V.B['math_data_sha256']);self.assertEqual((len(M['cards']),len(M['questions'])),(162,810))
  self.assertEqual(next(c for c in M['cards'] if c['id']==V.KID),V.B['math_card'])
  self.assertEqual({k:q for k,q in M['questions'].items() if q['knowledge_id']==V.KID},V.B['math_questions'])
 def test_one_deepened_topic_has_two_examples_twelve_steps_and_no_new_questions(self):
  self.assertEqual(canonical(baseline_science_guides(G)),V.B['science_guides_sha256'])
  from math_bisection_scope import baseline_science_guides as before_bisection
  previous=before_bisection(G)['meta']
  self.assertEqual(tuple(previous[k] for k in ['lessons','worked_examples','worked_steps','native_diagrams']),(35,70,360,5))
  self.assertEqual([e['origin'] for e in D['examples']],['existing_card_example_expanded','new_author_case'])
  self.assertEqual(sum(len(e['steps']) for e in D['examples']),12);self.assertEqual(V.metadata()['new_question_count'],0)
 def test_page_evidence_and_per_example_references_are_explicit(self):
  self.assertEqual(V.D['source']['printed_pages'],[15]);self.assertEqual(V.D['source']['pdf_pages'],[18])
  self.assertTrue(V.D['source']['url'].startswith('https://www.scmlzx.net/uploadfile/2025/1110/'))
  self.assertTrue(D['source_examples_first']);self.assertEqual(D['example_review_question_ids'],[['Q-MATH-LOGIC-0003-TE-02'],[]])
  self.assertEqual(D['review_question_ids'],['Q-MATH-LOGIC-0003-TE-02']);self.assertFalse(V.metadata()['human_reviewed'])
 def test_finite_set_regions_and_all_operations_independently_recompute(self):
  u,a,b=set(range(1,6)),{1,3,5},{2,3};regions=[a-b,a&b,b-a,u-(a|b)]
  self.assertEqual(list(map(set,vis['models'][0]['regions'])),regions)
  answers=[set(),a&b,a|b,a-b,u-a,u-(a|b),u-(a&b),a^b]
  for op,expected in zip(vis['operations'],answers):self.assertEqual(set().union(*(region for region,on in zip(regions,op['mask']) if on)),expected)
  self.assertEqual((u|{6})-a,{2,4,6});self.assertEqual(a&b,{3})
 def test_population_example_and_impossible_input_check(self):
  total,a,b,neither=80,50,45,10;both=a+b-(total-neither);regions=[a-both,both,b-both,neither]
  self.assertEqual(regions,vis['models'][1]['regions']);self.assertEqual(regions,[25,25,20,10]);self.assertEqual(regions[0]+regions[2],45)
  self.assertLess(total-40,a)
 def test_source_preflight_rejects_incorrect_models_mapping_or_old_card_before_mutation(self):
  for mode in ['counts','mask','mapping','foreign','order','old_card']:
   guide=deepcopy(D);math=deepcopy(M)
   if mode=='counts':guide['diagram']['visual']['models'][1]['regions'][0]+=1
   elif mode=='mask':guide['diagram']['visual']['operations'][1]['mask']=[True]*4
   elif mode=='mapping':guide['example_review_question_ids']=[[]]
   elif mode=='foreign':guide['review_question_ids']=['foreign']
   elif mode=='order':guide['source_examples_first']=False
   else:next(c for c in math['cards'] if c['id']==V.KID)['what']+=' drift'
   before=deepcopy((guide,math))
   with self.assertRaises(ValueError,msg=mode):V.validate_guide(guide,math)
   self.assertEqual((guide,math),before)
 def test_strict_inverse_rejects_new_or_old_guide_metadata_source_drift(self):
  for mode in ['new','old','missing','version','meta','source','extension']:
   x=deepcopy(G)
   if mode=='new':x['guides'][V.KID]['hook']='drift'
   elif mode=='old':next(g for k,g in x['guides'].items() if k!=V.KID)['hook']='drift'
   elif mode=='missing':del x['guides'][V.KID]
   elif mode=='version':x['version']='drift'
   elif mode=='meta':x['meta']['lessons']+=1
   elif mode=='source':x['sources'][-1]['url']='drift'
   else:x[V.KEY]['new_question_count']=1
   before=deepcopy(x)
   with self.assertRaises(ValueError,msg=mode):baseline_science_guides(x)
   self.assertEqual(x,before)
 def test_runtime_changes_restore_exact_prevenn_bytes_and_reject_unrelated_changes(self):
  for path,r in V.B['runtime'].items():
   raw=(ROOT/path).read_bytes();self.assertEqual(baseline_runtime_bytes(path,raw),r['before_text'].encode())
   with self.assertRaises(ValueError):baseline_runtime_bytes(path,raw+b'\n// drift')
  self.assertNotIn(V.KID,(ROOT/'js/core/subjects.js').read_text())
 def test_builder_repeat_is_byte_identical_and_other_subjects_unchanged(self):
  paths=['js/data/math.js','js/data/physics.js','js/data/chemistry.js','js/data/biology.js','js/data/scienceGuides.js','js/data/teachingGuides.js','docs/recovery/teaching-build.json'];before={p:(ROOT/p).read_bytes() for p in paths}
  subprocess.run([sys.executable,'-B','tools/build_teaching_guides.py'],cwd=ROOT,check=True,capture_output=True)
  self.assertEqual(before,{p:(ROOT/p).read_bytes() for p in paths})
if __name__=='__main__':unittest.main(verbosity=2)
