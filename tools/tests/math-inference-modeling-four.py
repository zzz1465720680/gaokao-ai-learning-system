"""Focused original-source, inference and modeling reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from itertools import permutations,combinations,product
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_inference_modeling import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def chi(a,b,c,d):
 values=list(map(F,(a,b,c,d)))
 if any(x<0 or x.denominator!=1 for x in values):raise ValueError('counts must be nonnegative integers')
 a,b,c,d=values;n=a+b+c+d;rows=[a+b,c+d];cols=[a+c,b+d]
 if not n or not all(rows+cols):raise ValueError('nonzero margins required')
 expected=[u*v/n for u in rows for v in cols]
 statistic=n*(a*d-b*c)**2/(rows[0]*rows[1]*cols[0]*cols[1])
 pearson=sum((o-e)**2/e for o,e in zip(values,expected))
 return statistic,expected,pearson
def star(a,b):return a+b+a*b
def capacity(d,c):
 if d<0 or c<=0:raise ValueError('nonnegative demand and positive capacity')
 return math.ceil(F(d)/F(c))
def rational_solution(a,x):
 if x==1:return False
 if a<1:return x<=a or x>1
 if a==1:return True
 return x<1 or x>=a
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathInferenceModeling(unittest.TestCase):
 def test_original_source_and_guide_structure(self):
  m=data('js/data/math.js');validate(m);self.assertEqual([len(m['cards']),len(m['questions'])],[162,810])
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  for kid,g in D['guides'].items():
   self.assertEqual(len(g['concept_review']),8);self.assertEqual(len(g['diagram']['nodes']),8);self.assertFalse(g['human_reviewed'])
   self.assertTrue(all(len(section['body'])>45 for section in g['concept_review']))
   self.assertTrue(all(len(node['detail'])>30 for node in g['diagram']['nodes']))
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
  self.assertEqual(len(before),256);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-STAT-0010','MATH-MODEL-0001','MATH-MODEL-0002','MATH-MODEL-0003'])
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before],list(KIDS)+['MATH-MODEL-0004'])
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-MODEL-0004')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[260,520,3577]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[161,322,2493]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_inference_modeling_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_contingency_original_tables_and_expectations(self):
  k,e,p=chi(30,20,20,30);self.assertEqual((k,e,p),(4,[25]*4,4));self.assertGreater(k,F(3841,1000))
  k,e,p=chi(10,20,20,40);self.assertEqual(k,0);self.assertEqual(e,[10,20,20,40]);self.assertEqual(k,p)
  self.assertEqual(F(40*30,100),12);self.assertEqual(chi(40,10,10,40)[0],36)
 def test_contingency_pearson_formula_and_swapping_categories(self):
  for a,b,c,d in [(30,20,20,30),(10,20,20,40),(4,7,6,3),(0,10,10,0)]:
   k,e,p=chi(a,b,c,d);self.assertEqual(k,p);self.assertGreaterEqual(k,0)
   self.assertEqual(k,chi(c,d,a,b)[0]);self.assertEqual(k,chi(b,a,d,c)[0]);self.assertEqual(k,chi(a,c,b,d)[0])
   self.assertEqual(sum(e),a+b+c+d);self.assertEqual(e[0]+e[1],a+b);self.assertEqual(e[0]+e[2],a+c)
 def test_contingency_zero_margins_and_valid_zero_cells(self):
  for values in [(0,0,1,2),(1,2,0,0),(0,1,0,2),(1,0,2,0),(0,0,0,0),(-1,2,3,4),(F(1,2),2,3,4)]:
   with self.assertRaises(ValueError):chi(*values)
  k,e,p=chi(0,20,20,0);self.assertEqual(k,40);self.assertTrue(all(v==10 for v in e));self.assertEqual(k,p)
 def test_contingency_size_changes_evidence_and_sparse_expected_cells(self):
  a=(3,2,2,3);k,e,p=chi(*a);self.assertEqual(k,F(2,5));self.assertEqual(e,[F(5,2)]*4)
  k10,e10,_=chi(*(10*x for x in a));self.assertEqual(k10,10*k);self.assertGreater(k10,F(3841,1000));self.assertLess(k,F(3841,1000))
  self.assertEqual(F(a[0],a[0]+a[1]),F(30,50));self.assertTrue(any(x<5 for x in e));self.assertTrue(all(x>=5 for x in e10))
 def test_rational_parameter_classification_with_exact_values(self):
  values=[F(i,2) for i in range(-6,9)]
  for a,x in product(values,repeat=2):
   actual=x!=1 and (x-a)/(x-1)>=0
   self.assertEqual(actual,rational_solution(a,x),(a,x))
 def test_rational_parameter_endpoints_and_original_domain(self):
  for a in [F(-2),F(0),F(1),F(2),F(5)]:
   self.assertFalse(rational_solution(a,F(1)))
   if a!=1:self.assertTrue(rational_solution(a,a))
  for x in [F(-3),F(0),F(2),F(5)]:self.assertEqual((x-1)/(x-1),1);self.assertTrue(rational_solution(1,x))
  self.assertFalse(rational_solution(2,F(3,2)));self.assertTrue(rational_solution(2,F(2)));self.assertTrue(rational_solution(2,F(0)))
 def test_linear_parameter_inequality_and_degenerate_case(self):
  for a,x in product([F(i,2) for i in range(-4,9)],repeat=2):
   expected=x<=F(a+1,a-1) if a>1 else x>=F(a+1,a-1) if a<1 else True
   self.assertEqual((a-1)*x<=a+1,expected)
  self.assertTrue(all(0*x<=2 for x in [-100,0,100]));self.assertFalse(0==3)
 def test_parameter_equations_cover_zero_without_illegal_division(self):
  for a,x in product([F(-2),F(0),F(1),F(2)],repeat=2):self.assertEqual(a*x==a,a==0 or x==1)
  for a in [-1,0,1,3]:self.assertEqual((a-2)*F(3,a-2),3)
  self.assertFalse(0==3)
  for a in range(-3,4):self.assertEqual(sum([a<2,a==2,a>2]),1)
 def test_new_operation_conjugacy_associativity_and_identity(self):
  for a,b,c in product([F(-2),F(-1),F(0),F(1),F(3,2)],repeat=3):
   self.assertEqual(1+star(a,b),(1+a)*(1+b));self.assertEqual(star(star(a,b),c),star(a,star(b,c)))
   self.assertEqual(star(a,b),star(b,a));self.assertEqual(star(a,0),a)
  for e in [-2,-1,0,1,2]:self.assertEqual(star(0,e)==0,e==0)
 def test_new_operation_absorber_inverse_and_cancel_condition(self):
  for a in [F(-3),F(-1),F(0),F(1,2),F(2)]:
   self.assertEqual(star(-1,a),-1)
   if a!=-1:self.assertEqual(star(a,-a/(1+a)),0)
  self.assertEqual(star(2,F(-2,3)),0);self.assertEqual(star(-1,5),-1)
  self.assertEqual(star(-1,0),star(-1,2));self.assertNotEqual(0,2)
 def test_new_operation_recurrence_closed_form_and_initial_index(self):
  a=1
  for n in range(1,12):
   self.assertEqual(a,2**n-1);self.assertEqual(a+1,2**n);self.assertEqual(star(a,1),2*a+1);a=star(a,1)
  self.assertEqual(2**1-1,1);self.assertNotEqual(2**0-1,1)
 def test_new_operation_cannot_transfer_associativity_by_symbol(self):
  diamond=lambda a,b:a-b
  self.assertEqual(diamond(diamond(1,2),3),-4);self.assertEqual(diamond(1,diamond(2,3)),2)
  self.assertNotEqual(diamond(diamond(1,2),3),diamond(1,diamond(2,3)))
 def test_capacity_original_minimum_and_zero_boundary(self):
  self.assertEqual(capacity(137,24),6);self.assertEqual((24*5,24*6),(120,144));self.assertEqual(capacity(0,24),0)
  self.assertEqual(capacity(101,20),6);self.assertEqual(capacity(65,8),9)
  for d,c in product(range(0,35),range(1,9)):
   n=capacity(d,c);self.assertGreaterEqual(n*c,d)
   if n>0:self.assertLess((n-1)*c,d)
  for d,c in [(-1,2),(1,0),(1,-2)]:
   with self.assertRaises(ValueError):capacity(d,c)
 def test_floor_maximum_and_objective_determine_rounding(self):
  self.assertEqual(math.floor(F(50,6)),8);self.assertLessEqual(6*8,50);self.assertGreater(6*9,50)
  self.assertEqual(round(F(101,20)),5);self.assertLess(5*20,101)
  # A unimodal objective can have asymmetric sides; nearest integer need not win.
  cost=lambda x:4*(F(37,5)-x) if x<F(37,5) else x-F(37,5)
  self.assertGreater(cost(7),cost(8));self.assertLess(abs(7-F(37,5)),abs(8-F(37,5)))
 def test_doubling_first_complete_period_and_time_origin(self):
  values=[3*2**t for t in range(7)];self.assertEqual(values[0],3);self.assertEqual(values[5],96);self.assertEqual(values[6],192)
  self.assertEqual(next(t for t,n in enumerate(values) if n>=100),6);self.assertTrue(all(n<100 for n in values[:6]))
  for threshold in [1,3,4,6,7,12,100,192]:
   t=next(i for i in range(10) if 3*2**i>=threshold);self.assertGreaterEqual(3*2**t,threshold)
   if t>0:self.assertLess(3*2**(t-1),threshold)
 def test_growth_retention_and_period_conversion(self):
  for q in [F(1,2),F(1),F(2)]:self.assertTrue(all(0*q**t==0 for t in range(6)))
  self.assertEqual(F(100)*F(4,5)**2,64);self.assertNotEqual(F(100)*(1-2*F(1,5)),64)
  for t in range(5):self.assertEqual(F(3)*2**(t+1),2*(F(3)*2**t))
  rate=F(12);seconds=F(150);minutes=seconds/60;self.assertEqual(rate*minutes,(rate/60)*seconds);self.assertNotEqual(rate*seconds,rate*minutes)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-inference-modeling-four-20261004/region-matrix.json').read_text())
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
