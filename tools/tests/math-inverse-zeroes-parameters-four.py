"""Focused original-source, inverse/zero/parameter reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_inverse_zeroes_parameters import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathInverseZeroesParameters(unittest.TestCase):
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
  self.assertEqual(len(before),131);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertIn("MATH-FUNC-0018",before)
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[135,270,1640]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[49,98,701]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[67,134,733])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_inverse_zeroes_parameters_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_linear_inverse_bijection_and_nonmonotone_counterexample(self):
  f=lambda x:2*x-3;g=lambda y:(y+3)/2
  for u in [F(n,7) for n in range(-100,101)]:
   self.assertEqual(g(f(u)),u);self.assertEqual(f(g(u)),u)
  self.assertEqual(g(F(-3)),0);self.assertEqual(f(F(3,2)),0)
  vals=[0,2,1];self.assertEqual(len(vals),len(set(vals)));self.assertFalse(vals[0]<vals[1]<vals[2]);self.assertFalse(vals[0]>vals[1]>vals[2])
  for x in [F(n,3) for n in range(1,20)]:self.assertEqual(1/(1/x),x)
 def test_negative_branch_inverse_range_and_roundtrips(self):
  for u in [F(-n,d) for n in range(31) for d in (1,2,7)]:
   v=u*u+1;self.assertGreaterEqual(v,1);self.assertEqual(abs(u),-u)
   self.assertAlmostEqual(-math.sqrt(float(v-1)),float(u))
  for v in [F(1)+F(n,7) for n in range(61)]:
   u=-math.sqrt(float(v-1));self.assertLessEqual(u,0);self.assertAlmostEqual(u*u+1,float(v))
  self.assertEqual(-math.sqrt(0),0);self.assertEqual(-math.sqrt(5-1),-2)
  for u in range(-12,0):
   for v in range(u+1,1):self.assertLess((v-u)*(v+u),0)
 def test_zero_existence_uniqueness_and_counterexamples(self):
  a=math.exp(-1);f=lambda x:x+math.log(x)
  self.assertTrue(0<a<1);self.assertAlmostEqual(f(a),a-1);self.assertLess(f(a),0);self.assertEqual(f(1),1)
  # The authored proof uses the exact monotonic inequalities, not sampled roots.
  for u,v in [(F(1,100),F(1,20)),(F(1,2),F(3,4)),(F(1),F(2))]:self.assertLess(f(float(u)),f(float(v)))
  p=lambda x:(x-1)*(x-2)*(x-3)
  self.assertEqual(p(0),-6);self.assertEqual(p(4),6);self.assertEqual(p(0)*p(4),-36)
  self.assertEqual([x for x in range(-10,11) if p(x)==0],[1,2,3])
  self.assertEqual([1 if p(F(x))>0 else -1 for x in (0,F(3,2),F(5,2),4)],[-1,1,-1,1])
  self.assertEqual(F(-1)**2*F(1)**2,1);self.assertEqual(F(0)**2,0)
  for x in range(-10,11):self.assertGreater(x*x+1,0);self.assertGreater(math.exp(x),0)
 def test_absolute_parameter_all_cases_and_distinct_roots(self):
  def roots(m):
   if m<0:return set()
   out=set()
   for t in {1+m,1-m}:
    if t==0:out.add(0.)
    elif t>0:out.update([math.sqrt(float(t)),-math.sqrt(float(t))])
   return out
  for m in [F(-3),F(-1,100),F(0),F(1,100),F(1,4),F(999,1000),F(1),F(1001,1000),F(4)]:
   rs=roots(m);expected=0 if m<0 else 2 if m==0 else 4 if m<1 else 3 if m==1 else 2
   self.assertEqual(len(rs),expected)
   for x in rs:self.assertAlmostEqual(abs(x*x-1),float(m))
  self.assertEqual(roots(F(0)),{-1.,1.});self.assertEqual(len(roots(F(1))),3)
  for m in [F(n,5) for n in range(-15,16)]:
   rs={F(0),m};self.assertEqual(len(rs),1 if m==0 else 2)
   for x in rs:self.assertEqual(x*x,m*x)
  self.assertEqual(F(2)*F(0),0)
 def test_quadratic_universal_non_strict_and_strict_boundaries(self):
  for x in [F(n,9) for n in range(-45,46)]:
   value=x*x-2*x+3;self.assertEqual(value,(x-1)**2+2);self.assertGreaterEqual(value,2)
   for a in [F(-10),F(0),F(199,100),F(2)]:self.assertGreaterEqual(value,a)
   for a in [F(-10),F(0),F(199,100)]:self.assertGreater(value,a)
  at_min=F(1)**2-2*F(1)+3;self.assertEqual(at_min,2)
  self.assertFalse(at_min>2);self.assertFalse(at_min>=F(201,100))
 def test_open_interval_constructive_witnesses_and_division_zero(self):
  values=[F(n,19) for n in range(-60,61)]+[F(1,10**12),F(10**12-1,10**12),F(10**12),F(-10**12)]
  for a in values:
   if a>0:
    x=min(a/2,F(1,2));self.assertTrue(0<x<1);self.assertLess(x,a)
   if a<1:
    x=(max(a,F(0))+1)/2;self.assertTrue(0<x<1);self.assertGreater(x,a)
   else:
    for x in [F(1,10**12),F(1,2),F(10**12-1,10**12)]:self.assertLessEqual(x,a)
   if a<=0:
    for x in [F(1,10**12),F(1,2),F(10**12-1,10**12)]:self.assertGreater(x,a)
  for a in values:
   self.assertEqual(a*0**2<=0**2,True)
   self.assertEqual(a*1**2<=1**2,a<=1)
   if a<=1:
    for x in [F(n,3) for n in range(-20,21)]:self.assertLessEqual(a*x*x,x*x)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-inverse-zeroes-parameters-four-20261004/region-matrix.json').read_text())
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
