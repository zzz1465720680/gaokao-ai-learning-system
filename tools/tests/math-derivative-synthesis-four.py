"""Focused original-source, derivative synthesis reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_derivative_synthesis import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathDerivativeSynthesis(unittest.TestCase):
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
  self.assertEqual(len(before),143);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-DER-0011','MATH-DER-0012','MATH-DER-0013','MATH-DER-0014'])
  self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,11)))
  self.assertTrue(all(f'MATH-DER-{n:04}' in s['guides'] for n in range(1,15)))
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[147,294,1832]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[61,122,893]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[67,134,733])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_derivative_synthesis_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_logarithm_gap_sign_and_equality(self):
  g=lambda x:x-1-math.log(x)
  self.assertEqual(g(1),0)
  for x in [.05,.2,.5,.9,1.1,2.,3.,10.]:
   self.assertGreater(g(x),0);self.assertEqual(((x-1)/x>0)-((x-1)/x<0),1 if x>1 else -1)
  self.assertLess(math.log(3),2);self.assertGreater(math.exp(-1),0)
  # The global exponential gap has its unique minimum at zero.
  h=lambda x:math.exp(x)-x-1
  self.assertEqual(h(0),0)
  for x in [-4.,-1.,-.1,.1,1.,4.]:self.assertGreater(h(x),0)
  for a in [F(-2),F(0),F(1),F(2),F(3)]:self.assertEqual(F(1)-a==0,a==1)
 def test_implicit_root_brackets_and_exact_substitution(self):
  p=lambda x:x+math.exp(x)
  self.assertLess(p(-1),0);self.assertGreater(p(0),0)
  for x in [-5.,-1.,0.,2.]:self.assertGreater(1+math.exp(x),0)
  # Arithmetic identities after legal use of the defining root equation.
  for t in [F(n,20) for n in range(-19,0)]:
   self.assertEqual(t*t/2+(-t),t*t/2-t);self.assertGreater(t*t/2-t,0)
   self.assertEqual((-t)**2,t*t)
  q=lambda x:math.log(x)+x-2
  self.assertLess(q(1),0);self.assertGreater(q(2),0)
  for t in [F(n,20) for n in range(21,40)]:
   self.assertGreater(1/t+1,0);self.assertEqual(t*(2-t)+t*t,2*t)
   self.assertEqual(t*t+t*(2-t)-2*t,0)
  # Only numerical corroboration of the analytic proof in the guide.
  lo,hi=-1.,0.
  for _ in range(80):
   mid=(lo+hi)/2
   if p(mid)<0:lo=mid
   else:hi=mid
  t=(lo+hi)/2;self.assertAlmostEqual(t*t/2+math.exp(t),t*t/2-t,places=14)
  for x in [-4.,-1.,0.,1.,3.]:self.assertGreaterEqual(x*x/2+math.exp(x),t*t/2-t-1e-13)
 def test_fence_feasibility_interior_maximum_and_units(self):
  S=lambda x:20*x-2*x*x
  self.assertEqual(S(F(5)),50);self.assertEqual(20-2*F(5),10)
  for x in [F(n,10) for n in range(1,100)]:
   self.assertGreater(x,0);self.assertGreater(20-2*x,0)
   self.assertEqual(S(x),50-2*(x-5)**2);self.assertLessEqual(S(x),50)
   self.assertEqual((20-4*x>0)-(20-4*x<0),(5-x>0)-(5-x<0))
  self.assertEqual(S(0),0);self.assertEqual(S(10),0) # excluded degenerate limits, not feasible rectangles
 def test_integer_profit_neighbours_and_exhaustive_legal_comparison(self):
  P=lambda n:-2*n*n+21*n
  self.assertEqual(F(21,4),F(525,100));self.assertEqual(P(5),55);self.assertEqual(P(6),54)
  vals={n:P(n) for n in range(11)};self.assertEqual([n for n,v in vals.items() if v==max(vals.values())],[5])
  self.assertEqual(P(0),0);self.assertEqual(P(10),10)
  for n in range(11):self.assertEqual(P(F(n)),F(441,8)-2*(F(n)-F(21,4))**2)
  for n in range(10):self.assertEqual(P(n+1)-P(n),19-4*n)
 def test_auxiliary_function_derivative_anchor_and_power_comparison(self):
  h=lambda x:math.log(x)-2*(x-1)/(x+1)
  self.assertEqual(h(1),0)
  for x in [F(1,4),F(1,2),F(2),F(3),F(7)]:
   derivative=1/x-4/(x+1)**2
   self.assertEqual(derivative,(x-1)**2/(x*(x+1)**2));self.assertGreater(derivative,0)
   self.assertEqual((h(float(x))>0)-(h(float(x))<0),1 if x>1 else -1)
  f=lambda x:math.log(x)/x
  self.assertAlmostEqual(f(math.e),1/math.e)
  self.assertLess(f(math.pi),f(math.e));self.assertGreater(math.pi,math.e*math.log(math.pi));self.assertGreater(math.e**math.pi,math.pi**math.e)
  for x in [math.e+.1,math.pi,4.,10.]:self.assertLess((1-math.log(x))/(x*x),0)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-derivative-synthesis-four-20261004/region-matrix.json').read_text())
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
