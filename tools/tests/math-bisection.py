from pathlib import Path
from copy import deepcopy
from fractions import Fraction as F
import json,re,sys,subprocess,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import math_bisection as B
from math_bisection_scope import canonical,baseline_science_guides,baseline_runtime_bytes

def load(n):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/n).read_text(),maxsplit=1)[1].strip().rstrip(';'))
from physics_sensor_scope import baseline_science_guides as before_sensor
M=load('math.js');G=before_sensor(load('scienceGuides.js'));guide=B.D['guide']
class Bisection(unittest.TestCase):
 def test_all_original_math_cards_questions_lessons_and_order_stay_exact(self):
  self.assertEqual(canonical(M),B.B['math_sha256']);self.assertEqual((len(M['cards']),len(M['questions'])),(162,810));self.assertEqual({k:q for k,q in M['questions'].items() if q['knowledge_id']==B.KID},B.B['math_questions'])
 def test_only_one_existing_topic_is_deepened_and_all_previous_guides_preserved(self):
  self.assertEqual(canonical(baseline_science_guides(G)),B.B['science_sha256']);self.assertEqual(tuple(G['meta'][k] for k in ['lessons','worked_examples','worked_steps','native_diagrams']),(36,72,373,6))
  self.assertEqual([e['origin'] for e in guide['examples']],['existing_card_example_expanded']*2);self.assertEqual(sum(len(e['steps']) for e in guide['examples']),13);self.assertEqual((B.record()['new_knowledge_points'],B.record()['new_questions']),(0,0))
 def test_actual_standard_page_and_reference_boundaries_are_explicit(self):
  s=B.D['source'];self.assertEqual(s['printed_pages'],[22]);self.assertEqual(s['pdf_pages'],[25]);self.assertTrue(s['url'].startswith('https://www.scmlzx.net/uploadfile/2025/1110/'))
  self.assertTrue(guide['source_examples_first']);self.assertEqual(guide['example_review_question_ids'],[[B.QIDS[0]],[]]);self.assertEqual(guide['review_question_ids'],B.QIDS);self.assertFalse(guide['human_reviewed'])
 def test_independent_rational_trace_preserves_bracket_and_width_invariant(self):
  rows=B.record()['fixed_exact_trace'];expected=[(F(1),F(2)),(F(1),F(3,2)),(F(5,4),F(3,2)),(F(11,8),F(3,2)),(F(11,8),F(23,16))]
  self.assertEqual(len(rows),5)
  for i,(row,(a,b)) in enumerate(zip(rows,expected)):
   self.assertEqual((F(row['a']),F(row['b'])),(a,b));self.assertEqual(F(row['c']),(a+b)/2);self.assertLess((a*a-2)*(b*b-2),0);self.assertEqual(b-a,F(1,2**i));self.assertEqual(F(row['error']),F(1,2**(i+1)));self.assertEqual(F(row['fc']),F(row['c'])**2-2)
  self.assertEqual(rows[-1]['stop'],'width');self.assertNotEqual(F(rows[-1]['fc']),0);self.assertEqual(F(rows[-1]['c']),F(45,32));self.assertEqual(F(rows[-1]['error']),F(1,32))
 def test_iteration_counts_depend_on_the_requested_quantity_and_countermodels_hold(self):
  eps=F(1,100);length=F(2)
  self.assertGreater(length/F(2**6)/2,eps);self.assertLessEqual(length/F(2**7)/2,eps);self.assertGreater(length/F(2**7),eps);self.assertLessEqual(length/F(2**8),eps)
  self.assertLess(abs(F(1,10**6)*(0-2)),eps);self.assertGreater(abs(0-2),eps)
  self.assertEqual((-1)**2,1);self.assertEqual(1**2,1);self.assertEqual(0**2,0)
  with self.assertRaises(ZeroDivisionError):F(1,0)
 def test_source_preflight_rejects_changed_card_question_mapping_and_unvalidated_model(self):
  for mode in ['card','question','references','visual','count','order']:
   g=deepcopy(guide);m=deepcopy(M)
   if mode=='card':next(c for c in m['cards'] if c['id']==B.KID)['what']+=' drift'
   elif mode=='question':m['questions'][B.QIDS[0]]['answer']+=' drift'
   elif mode=='references':g['example_review_question_ids']=[[],[]]
   elif mode=='visual':g['diagram']['visual']['epsilon']=0
   elif mode=='count':g['examples'][0]['steps'].pop()
   else:g['source_examples_first']=False
   before=deepcopy((g,m))
   with self.assertRaises(ValueError):B.validate(g,m)
   self.assertEqual((g,m),before)
 def test_strict_inverse_rejects_changed_current_prior_or_unrelated_data(self):
  for mode in ['new','old','meta','source','record']:
   x=deepcopy(G)
   if mode=='new':x['guides'][B.KID]['hook']+=' drift'
   elif mode=='old':next(g for k,g in x['guides'].items() if k!=B.KID)['hook']='drift'
   elif mode=='meta':x['meta']['lessons']+=1
   elif mode=='source':x['sources'][-1]['url']='unknown'
   else:x[B.KEY]['new_questions']=1
   with self.assertRaises(ValueError):baseline_science_guides(x)
 def test_renderer_scope_and_repeated_builder_preserve_all_other_files(self):
  p=B.B['ui_path'];raw=(ROOT/p).read_bytes();self.assertEqual(baseline_runtime_bytes(p,raw),B.B['ui_before_text'].encode())
  with self.assertRaises(ValueError):baseline_runtime_bytes(p,raw+b'\n// drift')
  paths=['js/data/math.js','js/data/physics.js','js/data/chemistry.js','js/data/biology.js','js/data/scienceGuides.js','js/data/teachingGuides.js','docs/recovery/teaching-build.json'];before={p:(ROOT/p).read_bytes() for p in paths};subprocess.run([sys.executable,'-B','tools/build_teaching_guides.py'],cwd=ROOT,check=True,capture_output=True);self.assertEqual(before,{p:(ROOT/p).read_bytes() for p in paths})
if __name__=='__main__':unittest.main(verbosity=2)
