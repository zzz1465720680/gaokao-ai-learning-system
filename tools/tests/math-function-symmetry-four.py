"""Focused original-source, function reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_function_symmetry import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathFunctionSymmetry(unittest.TestCase):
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
  self.assertEqual(len(before),113);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[117,234,1393]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[41,82,573]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[57,114,614])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_function_symmetry_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_parity_rational_domain_and_identity(self):
  domain=lambda x:x*x!=1
  f=lambda x:x/(x*x-1)
  for x in [F(n,d) for d in [1,2,3,5] for n in range(-40,41)]:
   self.assertEqual(domain(x),domain(-x))
   if domain(x):self.assertEqual(f(-x),-f(x))
  self.assertFalse(domain(F(-1)));self.assertFalse(domain(F(1)));self.assertEqual(f(F(0)),0)
  self.assertNotEqual(f(F(2)),f(F(-2)))
 def test_odd_extension_zero_is_separate(self):
  f=lambda x:x*x+1 if x>0 else -x*x-1 if x<0 else F(0)
  for x in [F(n,d) for d in [1,2,5] for n in range(-30,31)]:self.assertEqual(f(-x),-f(x))
  self.assertEqual(f(F(0)),0);self.assertNotEqual(-F(0)**2-1,f(F(0)))
  # Oddness can hold on a symmetric domain that omits zero.
  self.assertEqual(set([-3,-2,-1,1,2,3]),set(-x for x in [-3,-2,-1,1,2,3]))
 def test_antiperiod_iteration_and_shorter_period_counterexample(self):
  self.assertEqual(1+675*3,2026);self.assertEqual((-1)**675*2,-2)
  self.assertEqual(2026-1,337*6+3)
  for n in range(-20,21):self.assertEqual((-1)**(n+2),(-1)**n)
  # A nonzero model satisfies the stated relation yet has a period smaller than 6.
  f=lambda x:-2*math.cos(math.pi*x)
  self.assertAlmostEqual(f(1),2)
  for x in [n/7 for n in range(-20,21)]:
   self.assertAlmostEqual(f(x+3),-f(x));self.assertAlmostEqual(f(x+6),f(x));self.assertAlmostEqual(f(x+2),f(x))
 def test_periodic_representatives_and_half_open_boundaries(self):
  f=lambda x:x-2*(x//2)
  self.assertEqual(f(F(-1,2)),F(3,2))
  for x in [F(n,d) for d in [1,2,3,5] for n in range(-40,41)]:
   r=f(x);self.assertTrue(0<=r<2);self.assertEqual(x-r,2*(x//2))
   for k in range(-5,6):self.assertEqual(f(x+2*k),r)
  for k in range(-10,11):self.assertEqual(f(F(2*k)),0)
  self.assertNotEqual(f(F(2)),2)
 def test_axis_reflections_and_translation(self):
  reflect=lambda x,a:2*a-x
  self.assertEqual(reflect(F(4),F(1)),F(-2))
  for x in [F(n,3) for n in range(-20,21)]:
   self.assertEqual(reflect(reflect(x,F(0)),F(3)),x+6)
   self.assertEqual(reflect(x+6,F(3)),-x)
   for a,b in [(F(1),F(4)),(F(-2),F(1,2))]:self.assertEqual(reflect(reflect(x,a),b),x+2*(b-a))
  # Constant functions satisfy both axes but do not have a least positive period.
  constant=lambda x:F(5)
  for period in [F(6),F(3),F(1),F(1,100)]:
   for x in [F(-2),F(0),F(3,4)]:self.assertEqual(constant(x+period),constant(x))
 def test_point_transform_and_absolute_value_branches(self):
  u,v=F(2),F(3);x=(u+4)/2;y=v+1
  self.assertEqual((x,y),(3,4));self.assertEqual(2*x-4,u)
  for u in [F(n,3) for n in range(-20,21)]:
   self.assertEqual(2*((u+4)/2)-4,u)
   self.assertEqual(u/2+2,(u+4)/2);self.assertNotEqual((u+2)/2,(u+4)/2)
  for x in [F(n,4) for n in range(-20,21)]:
   self.assertEqual(abs(x-1),1-x if x<1 else x-1)
   self.assertEqual(abs(x)-1,-x-1 if x<0 else x-1)
   self.assertGreaterEqual(abs(x-1),0);self.assertGreaterEqual(abs(x)-1,-1)
   self.assertEqual(abs((2-x)-1),abs(x-1));self.assertEqual(abs(-x)-1,abs(x)-1)
  self.assertEqual((abs(F(1)-1),abs(F(0))-1),(0,-1))
  self.assertEqual(abs(F(0)-1),1);self.assertEqual(abs(F(0))-1,-1)
  # An outer absolute value preserves the input domain; inner abs uses only nonnegative inputs.
  domain=lambda t:-1<=t<=2
  for x in [F(n,2) for n in range(-8,9)]:
   self.assertEqual(domain(x-1),0<=x<=3);self.assertEqual(domain(abs(x)),-2<=x<=2)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-function-symmetry-four-20261004/region-matrix.json').read_text())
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
