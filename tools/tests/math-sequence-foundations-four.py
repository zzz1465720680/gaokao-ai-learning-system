"""Focused original-source, sequence foundations reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_sequence_foundations import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathSequenceFoundations(unittest.TestCase):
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
  self.assertEqual(len(before),147);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-SEQ-0002','MATH-SEQ-0003','MATH-SEQ-0004','MATH-SEQ-0006'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in [1,5,11]));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[151,302,1896]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[65,130,957]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[67,134,733])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_sequence_foundations_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_arithmetic_intervals_symmetry_and_nonuniqueness(self):
  a=lambda n:3*n-2
  self.assertEqual(a(3),7);self.assertEqual(a(8),22);self.assertEqual(F(a(8)-a(3),8-3),3);self.assertEqual(a(1),1)
  for n in range(1,50):self.assertEqual(a(n+1)-a(n),3)
  for d in [F(-3),F(0),F(1),F(2,3)]:
   b=lambda n:10+(n-5)*d
   self.assertEqual(b(2)+b(8),20);self.assertEqual(b(5),10)
   for i in range(1,10):
    for j in range(1,10):self.assertEqual(b(i)+b(j),2*b(1)+(i+j-2)*d)
  self.assertNotEqual((2**2-1**2),(3**2-2**2))
 def test_prefix_sum_integer_maxima_zero_plateau_and_endpoints(self):
  for n in range(1,101):
   s=sum(11-2*k for k in range(1,n+1));t=sum(10-2*k for k in range(1,n+1))
   self.assertEqual(s,10*n-n*n);self.assertEqual(s,25-(n-5)**2);self.assertLessEqual(s,25);self.assertEqual(s==25,n==5)
   self.assertEqual(t,9*n-n*n);self.assertEqual(t,F(81,4)-(F(n)-F(9,2))**2);self.assertLessEqual(t,20);self.assertEqual(t==20,n in [4,5])
  self.assertEqual(10-2*5,0);self.assertEqual(9*4-4*4,9*5-5*5)
  self.assertEqual([n for n in range(1,5) if 25-(n-5)**2==max(25-(k-5)**2 for k in range(1,5))],[4])
  # A zero first term does not make n=0 a legal maximizer.
  vals={n:sum(-2*(k-1) for k in range(1,n+1)) for n in range(1,20)}
  self.assertEqual([n for n,v in vals.items() if v==max(vals.values())],[1])
  for n in range(1,30):self.assertEqual(sum(range(1,n+1)),n*(n+1)//2)
 def test_geometric_even_odd_gap_and_sign_branches(self):
  for q in [-2,2]:
   a=lambda n:3*q**(n-1)
   self.assertEqual(a(1),3);self.assertEqual(a(3),12);self.assertNotEqual(a(2),0)
   for n in range(1,12):self.assertEqual(F(a(n+1),a(n)),q)
  self.assertEqual((-2)**3,-8);self.assertNotEqual(2**3,-8)
  b=lambda n:-3*(-2)**(n-1)
  self.assertEqual(b(2),6);self.assertEqual(b(5),-48);self.assertEqual(b(1),-3)
  for n in range(1,12):self.assertEqual((b(n)>0),n%2==0);self.assertEqual(F(b(n+1),b(n)),-2)
  for n in range(1,8):self.assertEqual(b(n)*b(n+2),b(n+1)**2)
  for c in [-4,3]:self.assertEqual(F(c,c),1)
 def test_additive_recurrence_limits_initial_value_and_single_terms(self):
  a=lambda n:n*n-n+2
  self.assertEqual(a(1),2);self.assertEqual([a(n) for n in range(1,5)],[2,4,8,14]);self.assertEqual(sum(a(n) for n in range(1,5)),28)
  for n in range(1,100):
   self.assertEqual(a(n),2+sum(2*k for k in range(1,n)));self.assertEqual(a(n+1)-a(n),2*n)
   self.assertEqual(sum(2*k for k in range(1,n+1)),a(n+1)-2)
  self.assertEqual(sum([]),0)
 def test_multiplicative_recurrence_nonzero_empty_product_and_sum_distinction(self):
  self.assertEqual(math.prod([]),1)
  for n in range(1,100):
   product=math.prod(F(k+1,k) for k in range(1,n))
   self.assertEqual(product,n);self.assertEqual(3*product,3*n);self.assertNotEqual(3*n,0)
   self.assertEqual(F(3*(n+1),3*n),F(n+1,n));self.assertEqual(3*(n+1)-3*n,3)
  self.assertNotEqual(F(2,1),F(3,2))
  # Same expression with different symbol identity describes different sequences.
  term_from_prefix=lambda n:3 if n==1 else 3*n-3*(n-1)
  self.assertEqual([term_from_prefix(n) for n in range(1,5)],[3,3,3,3])
  self.assertEqual([3*n for n in range(1,5)],[3,6,9,12])
  with self.assertRaises(ZeroDivisionError):F(1,0)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-sequence-foundations-four-20261004/region-matrix.json').read_text())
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
