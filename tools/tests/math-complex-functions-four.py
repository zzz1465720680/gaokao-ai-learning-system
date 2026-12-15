"""Focused source, mathematical, additive-build and exact-region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_complex_functions import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
def mul(z,w):a,b=z;c,d=w;return a*c-b*d,a*d+b*c
class MathComplexFunctions(unittest.TestCase):
 def test_original_source_and_guide_structure(self):
  m=data('js/data/math.js');validate(m);self.assertEqual([len(m['cards']),len(m['questions'])],[162,810])
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  for kid,g in D['guides'].items():
   for i,e in enumerate(g['examples']):
    self.assertEqual(e['problem'],B['original_examples'][kid][i]['zh']);self.assertEqual(e['answer'],B['original_examples'][kid][i]['analysis'])
    self.assertEqual(len(e['steps']),8);self.assertTrue(all(len(st['body'])>30 for st in e['steps']))
   for c in g['concept_review']:self.assertIn(c['title']+'：'+c['body'],g['scope'])
   self.assertTrue(g['pitfalls']);self.assertTrue(g['recap']);self.assertTrue(g['diagram']['nodes']);self.assertNotIn('visual',g['diagram'])
 def test_first_missing_ids_and_ready_prerequisites(self):
  m=data('js/data/math.js');s=data('js/data/scienceGuides.js');before=set(s['guides'])-set(KIDS)
  self.assertEqual(len(before),105);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[109,218,1265]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[33,66,445]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[57,114,614])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_complex_functions_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_conjugate_identities_and_two_solutions(self):
  for a in range(-6,7):
   for b in range(-6,7):
    self.assertEqual(mul((a,b),(a,-b)),(a*a+b*b,0))
    self.assertEqual(2*a==4 and a*a+b*b==13,(a,b) in [(2,3),(2,-3)])
    if a or b:
     norm=F(a*a+b*b);self.assertEqual(mul((a,b),(F(a)/norm,F(-b)/norm)),(1,0))
  self.assertEqual(3**2,(-3)**2);self.assertNotEqual(3,-3)
 def test_unit_modulus_inverse_and_sum_counterexample(self):
  for t in [F(n,d) for n in range(-12,13) for d in [1,2,5]]:
   a=(1-t*t)/(1+t*t);b=2*t/(1+t*t)
   self.assertEqual(a*a+b*b,1);self.assertEqual(mul((a,b),(a,-b)),(1,0))
  self.assertEqual(mul((-1,0),(-1,0)),(1,0))
  for x in range(1,10):self.assertEqual(abs(x+(-x)),0);self.assertGreater(abs(x)+abs(-x),0)
 def test_circle_endpoints_and_equal_distance_locus(self):
  d=math.sqrt(2)
  for sign in [-1,1]:
   x=y=1+sign*d;self.assertAlmostEqual((x-1)**2+(y-1)**2,4)
   self.assertAlmostEqual(math.hypot(x,y),2+sign*d)
  # Rational points cover many directions, with exact circle and bound checks.
  for t in [F(n,d) for n in range(-20,21) for d in [1,2,3]]:
   u,v=(1-t*t)/(1+t*t),2*t/(1+t*t);x,y=1+2*u,1+2*v
   self.assertEqual((x-1)**2+(y-1)**2,4);self.assertEqual(x*x+y*y,6+4*(u+v));self.assertLessEqual((u+v)**2,2)
  for x in range(-7,8):
   for y in range(-7,8):self.assertEqual((x-2)**2+y*y==(x+2)**2+y*y,x==0)
 def test_rotation_and_same_function_with_a_missing_input(self):
  for a in range(-7,8):
   for b in range(-7,8):self.assertEqual(mul((0,1),(a,b)),(-b,a));self.assertEqual((-b)**2+a*a,a*a+b*b)
  for x in [F(n,d) for n in range(-15,16) for d in [1,2,3]]:
   if x!=1:self.assertEqual((x*x-1)/(x-1),x+1)
   self.assertEqual(x>0 and 6-x>0,0<x<6)
   if 0<x<6:self.assertEqual(2*(x+6-x),12);self.assertGreater(x*(6-x),0)
 def test_simultaneous_log_root_denominator_and_base_constraints(self):
  for x in [F(n,d) for n in range(-30,31) for d in [1,2,3,5]]:
   self.assertEqual(2-x>=0 and x+1>0 and x+1!=1,(-1<x<0 or 0<x<=2))
   self.assertEqual(x-1>0 and x-1!=1 and x+2>0,(1<x<2 or x>2))
  for boundary,ok in [(F(-1),False),(F(0),False),(F(2),True)]:self.assertEqual(2-boundary>=0 and boundary+1>0 and boundary!=0,ok)
  for boundary in [F(1),F(2)]:self.assertFalse(boundary-1>0 and boundary-1!=1 and boundary+2>0)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-complex-functions-four-20261004/region-matrix.json').read_text())
  for kid,g in D['guides'].items():
   self.assertEqual([g['concept_review_question_ids'],*g['example_review_question_ids'],g['diagram']['review_question_ids']],matrix[kid]['regions'])
   self.assertEqual([[e['question_id'],e['knowledge_id'],e['scope']] for e in g['cross_question_exposures']],matrix[kid]['cross'])
  def check(v):
   if isinstance(v,str):self.assertEqual(v.count('$')%2,0,v);self.assertFalse(any(ord(c)<32 and c not in '\n\t\r' for c in v))
   elif isinstance(v,list):
    for x in v:check(x)
   elif isinstance(v,dict):
    for x in v.values():check(x)
  check(D['guides'])
if __name__=='__main__':unittest.main(verbosity=2)
