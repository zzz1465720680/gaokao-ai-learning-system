"""Focused original-source, function reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_function_properties import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
def piecewise(x):return x+1 if x<0 else x*x
class MathFunctionProperties(unittest.TestCase):
 def test_original_source_and_guide_structure(self):
  m=data('js/data/math.js');validate(m);self.assertEqual([len(m['cards']),len(m['questions'])],[162,810])
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  for kid,g in D['guides'].items():
   for i,e in enumerate(g['examples']):
    self.assertEqual(e['problem'],B['original_examples'][kid][i]['zh']);self.assertEqual(e['answer'],B['original_examples'][kid][i]['analysis'])
    self.assertEqual(len(e['steps']),8);self.assertTrue(all(len(st['body'])>30 for st in e['steps']))
   for c in g['concept_review']:self.assertIn(c['title']+'：'+c['body'],g['scope'])
   for node in g['diagram']['nodes']:self.assertNotIn('\\\\',node['detail'],'diagram TeX must use single command backslashes')
   self.assertTrue(g['pitfalls']);self.assertTrue(g['recap']);self.assertTrue(g['diagram']['nodes']);self.assertNotIn('visual',g['diagram'])
 def test_first_missing_ids_and_ready_prerequisites(self):
  m=data('js/data/math.js');s=data('js/data/scienceGuides.js');before=set(s['guides'])-set(KIDS)
  self.assertEqual(len(before),109);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[113,226,1329]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[37,74,509]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[57,114,614])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_function_properties_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_piecewise_reselection_and_filtered_candidates(self):
  self.assertEqual(piecewise(-2),-1);self.assertEqual(piecewise(piecewise(-2)),0)
  self.assertEqual(piecewise(0),0);self.assertNotEqual(piecewise(0),0+1)
  candidates=[F(0),F(-1),F(1)]
  self.assertEqual([x for x in candidates if piecewise(x)==1],[F(1)])
  for x in [F(n,d) for d in [1,2,3,5] for n in range(-30,31)]:
   self.assertEqual(piecewise(x)==1,x==1)
   expected=x+2 if x<-1 else (x+1)**2 if x<0 else x**4
   self.assertEqual(piecewise(piecewise(x)),expected)
 def test_invertible_substitution_range_and_identity(self):
  formula=lambda t:(t+1)**2/F(4)+1
  for x in [F(n,d) for d in [1,2,5] for n in range(-25,26)]:
   t=2*x-1;self.assertEqual((t+1)/2,x);self.assertEqual(formula(t),x*x+1)
  # Equal data on square inputs cannot determine values at a negative input.
  f=lambda t:t+1 if t>=0 else 0
  h=lambda t:t+1 if t>=0 else 7
  for x in range(-10,11):self.assertEqual(f(x*x),h(x*x))
  self.assertNotEqual(f(-1),h(-1))
 def test_function_equation_solution_and_elimination(self):
  f=lambda x:-3*x+F(1,3)
  for x in [F(n,d) for d in [1,2,3,5] for n in range(-20,21)]:
   self.assertEqual(f(x)+2*f(-x),3*x+1)
   self.assertEqual(f(-x)+2*f(x),-3*x+1)
   self.assertEqual(2*(-3*x+1)-(3*x+1),3*f(x))
  self.assertEqual(f(0),F(1,3))
  # The coefficient determinant -3 guarantees one pair, no linear-type assumption.
  self.assertEqual(1*1-2*2,-3)
 def test_quadratic_restricted_range_and_every_output_attained(self):
  f=lambda x:x*x-2*x+3
  self.assertEqual(f(2),3);self.assertEqual(f(4),11);self.assertFalse(2<=1<=4)
  grid=[F(n,10) for n in range(20,41)]
  for x in grid:self.assertEqual(f(x),(x-1)**2+2);self.assertTrue(3<=f(x)<=11)
  for x1 in grid:
   for x2 in grid:
    if x1<x2:self.assertEqual(f(x2)-f(x1),(x2-x1)*(x1+x2-2));self.assertGreater(f(x2)-f(x1),0)
  for n in range(81):
   y=3+n/10;x=1+math.sqrt(y-2);self.assertTrue(2<=x<=4);self.assertAlmostEqual(f(x),y)
 def test_reciprocal_square_range_and_unattainable_zero(self):
  f=lambda x:1/(x*x+1)
  for x in [F(n,d) for d in [1,2,3] for n in range(-30,31)]:self.assertTrue(0<f(x)<=1);self.assertEqual(f(x)==1,x==0)
  for n in range(1,101):
   y=n/100;x=math.sqrt(1/y-1);self.assertAlmostEqual(f(x),y)
  for epsilon in [F(1),F(1,10),F(1,1000)]:
   x=1/epsilon;self.assertTrue(0<f(x)<epsilon)
 def test_monotonicity_signs_endpoints_and_cross_interval_counterexample(self):
  grid=[F(n,5) for n in range(-25,46)]
  for x1 in grid:
   for x2 in grid:
    if x1>=x2:continue
    if x1>=0:self.assertGreater(x1+x2,0);self.assertGreater(x2*x2-x1*x1,0)
    delta=(x2-2)**2-(x1-2)**2;self.assertEqual(delta,(x2-x1)*(x1+x2-4))
    if x2<=2:self.assertLess(x1+x2-4,0);self.assertLess(delta,0)
    if x1>=2:self.assertGreater(x1+x2-4,0);self.assertGreater(delta,0)
  self.assertEqual((1-2)**2,(3-2)**2)
  self.assertLess(F(1,-1),F(1,1))
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-function-properties-four-20261004/region-matrix.json').read_text())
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
