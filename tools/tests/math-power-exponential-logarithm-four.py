"""Focused original-source, power/exponential/logarithm reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_power_exponential_logarithm import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathPowerExponentialLogarithm(unittest.TestCase):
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
  self.assertEqual(len(before),117);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[121,242,1457]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[45,90,637]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[57,114,614])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_power_exponential_logarithm_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_power_comparison_domain_and_order(self):
  a=F(1,5);self.assertEqual(a*a,F(1,25));self.assertLess(a*a,a)
  # On nonnegative inputs squaring preserves and reflects strict order.
  self.assertLess((a*a)**2,a);self.assertGreater(a,0)
  for n in range(1,51):
   x=F(n,10)
   if x<1:self.assertLess(x**3,x**2)
   elif x>1:self.assertGreater(x**3,x**2)
   else:self.assertEqual(x**3,x**2)
  self.assertGreater(F(-3)**2,F(-2)**2)
  self.assertLess(F(-3)**3,F(-2)**3)
 def test_sqrt_domain_range_parity_and_inverse_check(self):
  domain=lambda x:x>=0
  self.assertTrue(domain(F(1)));self.assertFalse(domain(F(-1)))
  # Every y>=0 is attained by input y², and the principal square root is nonnegative.
  for y in [F(n,d) for d in [1,2,5] for n in range(31)]:
   x=y*y;self.assertTrue(domain(x));self.assertAlmostEqual(math.sqrt(float(x)),float(y))
  self.assertEqual(math.sqrt(0),0);self.assertNotEqual(math.sqrt(4),-2)
 def test_decreasing_exponential_inequality_and_boundary(self):
  base=F(1,2);self.assertEqual(base**3,F(1,8))
  for x in [F(n,4) for n in range(-20,29)]:
   self.assertEqual(2*x-1<3,x<2)
   self.assertEqual(math.pow(.5,float(2*x-1))>.125,x<2)
  self.assertEqual(base**(2*2-1),F(1,8))
  self.assertGreater(base**(2*1-1),F(1,8));self.assertLess(base**(2*3-1),F(1,8))
  for x in range(-10,11):self.assertGreater(base**x,0)
 def test_growth_recurrence_units_and_non_linear_model(self):
  rate=F(6,5);values=[F(100)]
  for _ in range(3):values.append(values[-1]*rate)
  self.assertEqual(values,[100,120,144,F(864,5)]);self.assertEqual(F(100)*rate**3,F(864,5))
  self.assertNotEqual(F(100)*(1+3*F(1,5)),values[-1])
  for n in range(1,4):self.assertEqual(values[n]/values[n-1],rate)
  self.assertEqual(F(11,10)**2,F(121,100));self.assertEqual(F(4,5)**3,F(64,125))
 def test_log_inequalities_and_open_closed_endpoints(self):
  # log base .5 (x-1)>=-1: x>1 and x-1<=2, hence (1,3].
  first=lambda x:x>1 and x-1<=2
  second=lambda x:x+1>0 and 3-x>0 and x+1>3-x
  for x in [F(n,8) for n in range(-24,49)]:
   self.assertEqual(first(x),1<x<=3);self.assertEqual(second(x),1<x<3)
   if x>1:self.assertEqual(math.log(float(x-1),.5)>=-1,first(x))
   if -1<x<3:self.assertEqual(math.log2(float(x+1))>math.log2(float(3-x)),second(x))
  self.assertFalse(first(F(1)));self.assertTrue(first(F(3)));self.assertFalse(first(F(4)))
  self.assertFalse(second(F(-1)));self.assertFalse(second(F(1)));self.assertFalse(second(F(3)));self.assertTrue(second(F(2)))
 def test_comparison_partitions_and_sixth_power_conditions(self):
  a=math.log2(3);b=math.pow(.8,.2);c=math.log(.5,3)
  self.assertGreater(a,1);self.assertTrue(0<b<1);self.assertLess(c,0);self.assertTrue(c<b<a)
  self.assertEqual(F(2)**2,4);self.assertEqual(F(3)**3,27);self.assertLess(4,27)
  for u in [F(n,5) for n in range(1,31)]:
   for v in [F(n,5) for n in range(1,31)]:self.assertEqual(u<v,u**6<v**6)
  # Even powers cannot be used as order embeddings on all real numbers.
  self.assertLess(F(-2),F(-1));self.assertGreater(F(-2)**6,F(-1)**6)
  self.assertTrue(F(1)<F(9,5)<2);self.assertTrue(F(1)<F(6,5)<3);self.assertGreater(F(9,5),F(6,5))
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-power-exponential-logarithm-four-20261004/region-matrix.json').read_text())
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
