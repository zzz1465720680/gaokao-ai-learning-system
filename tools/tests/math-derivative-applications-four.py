"""Focused original-source, derivative applications reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_derivative_applications import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathDerivativeApplications(unittest.TestCase):
 def test_original_source_and_guide_structure(self):
  m=data('js/data/math.js');validate(m);self.assertEqual([len(m['cards']),len(m['questions'])],[162,810])
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  for kid,g in D['guides'].items():
   for i,e in enumerate(g['examples']):
    self.assertEqual(e['problem'],B['original_examples'][kid][i]['zh']);self.assertEqual(e['answer'],B['original_examples'][kid][i]['analysis'])
    self.assertEqual(len(e['steps']),8);self.assertTrue(all(len(st['body'])>30 for st in e['steps']))
   for c in g['concept_review']:self.assertIn(c['title']+'：'+c['body'],g['scope'])
   regions=[g['concept_review_question_ids'],*g['example_review_question_ids'],g['diagram']['review_question_ids']]
   for row in regions:self.assertEqual(len(row),len(set(row)));self.assertTrue(set(row)<=set(m['questions']))
   self.assertEqual(set(g['review_question_ids']),set(q for row in regions for q in row))
   self.assertEqual(len(g['review_question_ids']),len(set(g['review_question_ids'])))
   for node in g['diagram']['nodes']:self.assertNotIn('\\\\',node['detail'],'diagram TeX must use single command backslashes')
   self.assertTrue(g['pitfalls']);self.assertTrue(g['recap']);self.assertTrue(g['diagram']['nodes']);self.assertNotIn('visual',g['diagram'])
 def test_first_missing_ids_and_ready_prerequisites(self):
  m=data('js/data/math.js');s=data('js/data/scienceGuides.js');before=set(s['guides'])-set(KIDS)
  self.assertEqual(len(before),139);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-DER-0005','MATH-DER-0006','MATH-DER-0007','MATH-DER-0009'])
  self.assertIn('MATH-DER-0008',before);self.assertIn('MATH-DER-0010',before)
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[143,286,1768]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[57,114,829]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[67,134,733])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_derivative_applications_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_sign_table_and_strict_cubic_difference(self):
  for x,expected in [(F(-2),1),(F(0),-1),(F(2),1)]:
   derivative=3*(x-1)*(x+1);self.assertEqual((derivative>0)-(derivative<0),expected)
  self.assertEqual(3*((-1)**2-1),0);self.assertEqual(3*(1**2-1),0)
  values=[F(n,7) for n in range(-20,21)]
  for u in values:
   for v in values:
    if u<v:
     self.assertEqual(v**3-u**3,(v-u)*(v*v+u*v+u*u))
     self.assertEqual(v*v+u*v+u*u,(u+v/2)**2+3*v*v/4)
     self.assertGreater(v**3-u**3,0)
  self.assertEqual(3*0**2,0) # Strict increase does not require strictly positive derivative everywhere.
 def test_local_extrema_and_nondifferentiable_counterexample(self):
  f=lambda x:x**3-3*x
  self.assertEqual(f(F(-1)),2);self.assertEqual(f(F(1)),-2)
  for h in [F(n,31) for n in range(-30,31) if n]:
   self.assertEqual(f(-1+h)-f(F(-1)),h*h*(h-3));self.assertLess(f(-1+h),f(F(-1)))
   self.assertEqual(f(1+h)-f(F(1)),h*h*(h+3));self.assertGreater(f(1+h),f(F(1)))
   self.assertGreater(h**4,0);self.assertEqual((h**3>0)-(h**3<0),(h>0)-(h<0))
   self.assertGreater(abs(h),0);self.assertEqual(abs(h)/h,1 if h>0 else -1)
 def test_closed_interval_candidates_ties_and_open_attainment(self):
  f=lambda x:x**3-3*x;xs=[F(-2),F(-1),F(1),F(2)];ys=[f(x) for x in xs]
  self.assertEqual(ys,[-2,2,-2,2]);self.assertEqual([x for x in xs if f(x)==max(ys)],[-1,2]);self.assertEqual([x for x in xs if f(x)==min(ys)],[-2,1])
  for n in range(-100,101):self.assertTrue(-2<=f(F(n,50))<=2)
  g=lambda x:math.log(x)/x
  self.assertEqual(g(1),0);self.assertAlmostEqual(g(math.e),1/math.e);self.assertAlmostEqual(g(math.e**2),2/math.e**2)
  self.assertGreater(g(math.e),g(math.e**2));self.assertGreater(g(math.e**2),0)
  for x in [1.,1.2,2.,math.e,4.,math.e**2]:self.assertTrue(-1e-12<=g(x)<=1/math.e+1e-12)
  for n in range(2,50):
   x=F(n-1,n);self.assertTrue(0<x<1);self.assertTrue(x<(x+1)/2<1)
 def test_parameter_cubic_real_roots_and_boundary(self):
  for a in [F(-3),F(-1),F(-1,5)]:
   for x in [F(n,7) for n in range(-30,31)]:self.assertGreater(3*(x*x-a),0)
  for r in [F(1,2),F(1),F(2),F(3)]:
   a=r*r;d=lambda x:3*(x*x-a)
   self.assertEqual(d(-r),0);self.assertEqual(d(r),0)
   self.assertGreater(d(-2*r),0);self.assertLess(d(F(0)),0);self.assertGreater(d(2*r),0)
   f=lambda x:x**3-3*a*x;self.assertEqual(f(-r),2*a*r);self.assertEqual(f(r),-2*a*r)
   self.assertTrue(-r<0<r) # A positive-half-line restriction excludes the negative root.
  for x in [F(n,7) for n in range(-30,31)]:self.assertGreaterEqual(3*x*x,0)
 def test_parameter_root_order_and_coefficient_degeneracy(self):
  for a in [F(-2),F(0),F(1,2),F(2),F(7)]:
   u,v=min(F(1),a),max(F(1),a);d=lambda x:(x-1)*(x-a)
   self.assertLess(u,v);self.assertEqual(d(u),0);self.assertEqual(d(v),0)
   self.assertGreater(d(u-1),0);self.assertLess(d((u+v)/2),0);self.assertGreater(d(v+1),0)
  for x in [F(n,7) for n in range(-30,31)]:
   self.assertGreaterEqual((x-1)**2,0)
   self.assertEqual(0*(x-1),0) # Vanishing leading coefficient gives no unique sign-changing root.
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-derivative-applications-four-20261004/region-matrix.json').read_text())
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
