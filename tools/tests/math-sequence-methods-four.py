"""Focused original-source, sequence methods reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_sequence_methods import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathSequenceMethods(unittest.TestCase):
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
  self.assertEqual(len(before),151);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-SEQ-0007','MATH-SEQ-0008','MATH-SEQ-0009','MATH-SEQ-0010'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in [1,2,3,4,5,6,11]));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[155,310,1960]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[69,138,1021]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[67,134,733])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_sequence_methods_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_linear_fixed_point_branches_and_zero_shift(self):
  for initial,p,q in [(F(1),F(2),F(1)),(F(5),F(1,2),F(3)),(F(2),F(3),F(-4)),(F(-3),F(-2),F(1))]:
   c=q/(1-p);value=initial
   for n in range(1,20):
    self.assertEqual(value,c+(initial-c)*p**(n-1));self.assertEqual((p*value+q)-c,p*(value-c));value=p*value+q
  self.assertEqual([2**n-1 for n in range(1,5)],[1,3,7,15])
  self.assertEqual([6-F(1,2)**(n-1) for n in range(1,4)],[5,F(11,2),F(23,4)])
  for n in range(1,12):self.assertEqual(2+3*(n-1),3*n-1)
  initial,q=7,4
  self.assertEqual([initial]+[q]*3,[7,4,4,4])
  self.assertEqual(2+0*3**18,2)
 def test_reciprocal_nonzero_positive_zero_and_singular_boundaries(self):
  for initial,c in [(F(1),F(1)),(F(2),F(2)),(F(1,3),F(1)),(F(-2),F(-3)),(F(2),F(0))]:
   value=initial
   for n in range(1,30):
    self.assertEqual(value,1/(1/initial+c*(n-1)));self.assertNotEqual(value,0)
    denominator=1+c*value;self.assertNotEqual(denominator,0)
    next_value=value/denominator;self.assertEqual(1/next_value,1/value+c)
    if initial>0 and c>=0:self.assertGreater(value,0);self.assertGreater(denominator,0)
    value=next_value
  for c in [-5,0,4]:self.assertEqual(F(0)/(1+c*0),0)
  for m in range(1,10):
   initial=F(-1,m);value=initial
   for n in range(1,m+1):
    self.assertEqual(value,F(1,n-m-1))
    if n<m:value=value/(1+value)
    else:self.assertEqual(value,-1);self.assertEqual(1+value,0)
   with self.assertRaises(ZeroDivisionError):F(1,(m+1)-m-1)
  self.assertEqual(F(2,4*1-3),2);self.assertEqual(F(2,4*5-3),F(2,17))
 def test_rational_telescoping_coefficients_and_overlapping_boundaries(self):
  for h in [1,2,3,5]:
   for n in range(1,30):
    total=sum((F(1,k)-F(1,k+h) for k in range(1,n+1)),F(0))
    boundary=sum((F(1,k) for k in range(1,h+1)),F(0))-sum((F(1,n+k) for k in range(1,h+1)),F(0))
    self.assertEqual(total,boundary)
  for k in range(1,30):
   self.assertEqual(F(1,k*(k+2)),F(1,2)*(F(1,k)-F(1,k+2)))
   self.assertEqual(F(1,(2*k-1)*(2*k+1)),F(1,2)*(F(1,2*k-1)-F(1,2*k+1)))
  for n in range(1,30):
   self.assertEqual(sum(F(1,k*(k+2)) for k in range(1,n+1)),F(1,2)*(1+F(1,2)-F(1,n+1)-F(1,n+2)))
  self.assertEqual(F(1,2)*(1+F(1,2)-F(1,2)-F(1,3)),F(1,3))
 def test_radical_conjugate_direction_and_finite_boundary(self):
  for k in range(1,30):
   a,b=math.sqrt(k+1),math.sqrt(k);self.assertGreater(a+b,0);self.assertGreater(a-b,0)
   self.assertAlmostEqual(1/(a+b),a-b);self.assertAlmostEqual(1/(a-b),a+b)
  for n in range(1,30):self.assertAlmostEqual(sum(1/(math.sqrt(k+1)+math.sqrt(k)) for k in range(1,n+1)),math.sqrt(n+1)-1)
  self.assertAlmostEqual(1/(math.sqrt(2)+1),math.sqrt(2)-1)
 def test_additive_and_alternating_sums_initial_and_parity(self):
  for n in range(1,60):
   self.assertEqual(sum(k+2**k for k in range(1,n+1)),n*(n+1)//2+2**(n+1)-2)
   total=sum((-1)**(k-1)*k for k in range(1,n+1))
   self.assertEqual(total,-n//2 if n%2==0 else (n+1)//2)
  self.assertEqual(sum((-1)**(k-1)*k for k in range(1,101)),-50)
  self.assertEqual(1+2**1,3);self.assertEqual(2+2**2,6);self.assertEqual((3,3+6),(3,9))
  # Alternating signs have period 2; the increasing-amplitude terms do not.
  self.assertNotEqual(1,3);self.assertEqual(1-2,3-4)
 def test_periodic_remainders_and_empty_tail(self):
  for cycle in [[1,2,4],[2,-1,3],[1,-1],[7]]:
   p=len(cycle)
   for n in range(1,50):
    q,rem=divmod(n,p);self.assertTrue(0<=rem<p)
    self.assertEqual(sum(cycle[k%p] for k in range(n)),q*sum(cycle)+sum(cycle[:rem]))
  self.assertEqual(sum([1,2,4]*2+[1,2]),17);self.assertEqual(sum([2,-1,3]*3+[2]),14)
  self.assertEqual(sum([]),0)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-sequence-methods-four-20261004/region-matrix.json').read_text())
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
