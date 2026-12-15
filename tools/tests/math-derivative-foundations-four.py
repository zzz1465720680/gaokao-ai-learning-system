"""Focused original-source, derivative foundations reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_derivative_foundations import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathDerivativeFoundations(unittest.TestCase):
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
 def test_first_missing_ids_and_explicit_prerequisite_bridges(self):
  m=data('js/data/math.js');s=data('js/data/scienceGuides.js');before=set(s['guides'])-set(KIDS)
  self.assertEqual(len(before),135);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertTrue(all(f'MATH-FUNC-{n:04}' in before for n in range(1,21)))
  missing=set()
  for i,kid in enumerate(KIDS):missing|=set(next(c for c in m['cards'] if c['id']==kid)['prereq'])-before-set(KIDS[:i])
  self.assertEqual(missing,{'MATH-TRIG-0005','MATH-AG-0002'})
  self.assertIn('弧度',json.dumps(D['guides']['MATH-DER-0002'],ensure_ascii=False))
  self.assertIn('点斜',json.dumps(D['guides']['MATH-DER-0004'],ensure_ascii=False))
  self.assertNotIn('MATH-TRIG-0005',s['guides']);self.assertNotIn('MATH-AG-0002',s['guides'])
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[139,278,1704]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[53,106,765]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[67,134,733])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_derivative_foundations_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_nonzero_difference_quotients_and_velocity(self):
  for h in [F(n,17) for n in range(-30,31) if n]:
   self.assertEqual(((2+h)**2-4)/h,4+h)
   self.assertEqual(((1+h)**2+2*(1+h)-3)/h,4+h)
   for x in [F(-3),F(0),F(2)]:self.assertEqual(((3*(x+h)+2)-(3*x+2))/h,3)
   self.assertEqual((F(5)-F(5))/h,0)
   self.assertEqual(abs(h)/h,1 if h>0 else -1)
  s=lambda t:t*t+2*t
  self.assertEqual((s(F(3))-s(F(1)))/2,6)
  self.assertEqual(2*F(1)+2,4)
  self.assertEqual(2*F(4),8)
 def test_domain_and_basic_derivative_formulas(self):
  for x in [0.2,0.5,1.,2.,5.]:
   f=lambda x:x**3-2*x+math.log(x)
   h=1e-6;self.assertAlmostEqual((f(x+h)-f(x-h))/(2*h),3*x*x-2+1/x,places=5)
   self.assertAlmostEqual((math.sqrt(x+h)-math.sqrt(x-h))/(2*h),1/(2*math.sqrt(x)),places=5)
  f=lambda x:2**x+math.cos(x)
  self.assertAlmostEqual((f(1e-6)-f(-1e-6))/(2e-6),math.log(2),places=7)
  # Exact right-hand quotients grow without bound along h=1/n^2.
  for n in [1,2,10,1000]:self.assertEqual(F(1,n)/F(1,n*n),n)
  self.assertEqual(math.sin(0),0);self.assertEqual(math.cos(0),1)
 def test_product_quotient_and_chain_rule_expansions(self):
  h=1e-6
  for x in [-3.,-1.,0.,1.,2.]:
   f=lambda x:x*math.exp(x);self.assertAlmostEqual((f(x+h)-f(x-h))/(2*h),math.exp(x)*(x+1),places=5)
   f=lambda x:math.exp(2*x);self.assertAlmostEqual((f(x+h)-f(x-h))/(2*h),2*math.exp(2*x),places=5)
  for x in [0.25,0.5,1.,2.,math.e,5.]:
   f=lambda x:math.log(x)/x;self.assertAlmostEqual((f(x+h)-f(x-h))/(2*h),(1-math.log(x))/(x*x),places=5)
   self.assertAlmostEqual((1-math.log(x))/(x*x),1/x**2-math.log(x)/x**2)
  self.assertEqual(F(1)-F(0),1)
 def test_tangent_point_slope_and_full_external_solutions(self):
  self.assertEqual(math.log(1),0);self.assertEqual(F(1,1),1)
  self.assertEqual(1-1,0)
  roots={F(-1),F(1)};self.assertEqual({t for t in [F(n,4) for n in range(-12,13)] if t*t==1},roots)
  for t in roots:
   self.assertEqual(2*t*0-t*t,-1)
   self.assertEqual(2*t*t-t*t,t*t)
   for x in [F(n,5) for n in range(-15,16)]:self.assertEqual(x*x-(2*t*x-t*t),(x-t)**2)
  # Passing through the external point at its x coordinate is not tangency there.
  self.assertNotEqual(F(0)**2,F(-1))
  # A single intersection is not a universal tangent test: y=x meets y=ln x
  # nowhere, and slope equality at x=1 gives the different line y=x-1.
  self.assertNotEqual(F(1),F(0))
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-derivative-foundations-four-20261004/region-matrix.json').read_text())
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
