"""Focused original-source, total probability, discrete distributions, expectation and variance, and hypergeometric sampling reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from itertools import permutations,combinations,product
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_probability_distributions import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathProbabilityDistributions(unittest.TestCase):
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
  self.assertEqual(len(before),240);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],['MATH-PROB-0006','MATH-PROB-0008','MATH-PROB-0009','MATH-PROB-0011']);self.assertIn('MATH-AG-0014',before)
  self.assertEqual(list(KIDS),['MATH-PROB-0006','MATH-PROB-0008','MATH-PROB-0009','MATH-PROB-0011'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-VEC-{n:04}' in before for n in range(1,9)));self.assertIn('MATH-GEO-0001',before);self.assertTrue(all(f'MATH-GEO-{n:04}' in before for n in range(1,19)));self.assertNotIn('MATH-PROB-0006',before);self.assertTrue(all(f'MATH-COUNT-{n:04}' in before for n in range(1,8)));self.assertTrue({'MATH-PROB-0001','MATH-PROB-0002','MATH-PROB-0003','MATH-PROB-0004','MATH-PROB-0005','MATH-PROB-0007','MATH-PROB-0010'}<=before)
  self.assertTrue(all(f'MATH-AG-{n:04}' in before for n in range(1,21)))
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-PROB-0012')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[244,488,3321]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[145,290,2237]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_probability_distributions_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_partition_weighted_mixture_and_bounds(self):
  self.assertEqual(F(7,10)*F(9,10)+F(3,10)*F(4,5),F(87,100));self.assertNotEqual(F(87,100),(F(9,10)+F(4,5))/2)
  self.assertEqual(F(1,5)*F(1,2)+F(4,5)*F(1,4),F(3,10));self.assertEqual(F(1,2)+F(1,3)*F(3,4)+F(1,6)*F(1,2),F(5,6))
  for wi in range(11):
   for ai in range(11):
    for bi in range(11):
     w,a,b=F(wi,10),F(ai,10),F(bi,10);v=w*a+(1-w)*b
     self.assertTrue(min(a,b)<=v<=max(a,b))
     self.assertEqual(v-b,w*(a-b));self.assertEqual(v-a,(1-w)*(b-a))
 def test_general_partition_without_independence_and_zero_source(self):
  omega=set(range(6));weights={i:F(i,15) for i in omega};P=lambda S:sum((weights[i] for i in S),F(0))
  parts=[{0},{1,2},{3,4,5}];B={0,2,4};self.assertEqual(set.union(*parts),omega)
  self.assertEqual(sum((P(A)*P(A&B)/P(A) for A in parts if P(A)>0),F(0)),P(B))
  self.assertEqual(P(parts[0]),0);self.assertEqual(P(parts[0]&B),0)
  self.assertNotEqual(P(parts[1]&B),P(parts[1])*P(B))
 def test_overlapping_and_incomplete_sources_need_repair(self):
  omega=set(range(4));P=lambda S:F(len(S),4);A={0,1,2};C={2,3};B={2}
  self.assertEqual(P(A&B)+P(C&B),F(1,2));self.assertEqual(P(B),F(1,4))
  refined=[A-C,A&C,C-A];self.assertEqual(sum(P(S&B) for S in refined),P(B))
  self.assertEqual(F(9,10)+F(1,10),1);self.assertNotEqual(F(9,10),1)
 def test_bag_first_and_pooled_balls_different_atomic_weights(self):
  weights={**{f'A{i}':F(1,6) for i in range(3)},**{f'B{i}':F(1,8) for i in range(4)}};red={'A0','A1','B0'}
  self.assertEqual(sum(weights.values()),1);self.assertEqual(sum(weights[x] for x in red),F(11,24));self.assertNotEqual(F(11,24),F(3,7))
  self.assertEqual(F(3,7)*F(2,3)+F(4,7)*F(1,4),F(3,7));self.assertNotEqual(weights['A0'],weights['B0'])
 def test_coin_pushforward_distribution_and_event_preimages(self):
  omega=list(product('HT',repeat=2));p={k:F(sum(x.count('H')==k for x in omega),4) for k in range(3)}
  self.assertEqual(p,{0:F(1,4),1:F(1,2),2:F(1,4)});self.assertEqual(sum(p.values()),1);self.assertEqual(sum(v for k,v in p.items() if k>=1),F(3,4))
  self.assertNotEqual(p[0],F(1,3));self.assertEqual(sum(x.count('H')==1 for x in omega),2)
 def test_square_and_indicator_pushforwards_merge_equal_values(self):
  p={-1:F(1,4),0:F(1,2),1:F(1,4)};q={}
  for x,v in p.items():q[x*x]=q.get(x*x,F(0))+v
  self.assertEqual(q,{0:F(1,2),1:F(1,2)});self.assertEqual(sum(q.values()),1)
  p={1:F(1,6),2:F(1,3),3:F(1,2)};q={}
  for x,v in p.items():q[int(x>1)]=q.get(int(x>1),F(0))+v
  self.assertEqual(q,{0:F(1,6),1:F(5,6)})
 def test_probability_normalization_nonnegative_and_model_boundaries(self):
  k=F(1,6);self.assertEqual(k+2*k+3*k,1);self.assertTrue(all(x>=0 for x in [k,2*k,3*k]))
  self.assertNotEqual(sum([F(2,10),F(3,10),F(6,10)]),1)
  self.assertEqual(sum([F(-1,5),F(6,5)]),1);self.assertFalse(all(x>=0 for x in [F(-1,5),F(6,5)]))
  original={0:F(2,5),1:F(1,2),2:F(1,10)};self.assertEqual(sum(original.values()),1)
  listed={0:original[0],1:original[1]};self.assertEqual(sum(listed.values()),F(9,10));self.assertNotEqual(original[0],listed[0]/sum(listed.values()))
 def test_moment_definitions_and_two_variance_forms(self):
  for p in [{0:F(1,4),1:F(1,2),2:F(1,4)},{-1:F(1,2),1:F(1,2)},{1:F(3,4),3:F(1,4)},{7:F(1)}]:
   mu=sum(x*w for x,w in p.items());var=sum((x-mu)**2*w for x,w in p.items());second=sum(x*x*w for x,w in p.items())
   self.assertEqual(var,second-mu*mu);self.assertGreaterEqual(var,0)
  p={0:F(1,4),1:F(1,2),2:F(1,4)};mu=sum(x*w for x,w in p.items());self.assertEqual(mu,1);self.assertEqual(sum(x*x*w for x,w in p.items()),F(3,2));self.assertEqual(sum((x-mu)**2*w for x,w in p.items()),F(1,2))
 def test_affine_transform_negative_zero_and_standard_deviation(self):
  p={-1:F(1,4),1:F(1,2),5:F(1,4)};mu=sum(x*w for x,w in p.items());var=sum((x-mu)**2*w for x,w in p.items())
  for a in range(-3,4):
   for b in range(-3,4):
    muy=sum((a*x+b)*w for x,w in p.items());vary=sum((a*x+b-muy)**2*w for x,w in p.items())
    self.assertEqual(muy,a*mu+b);self.assertEqual(vary,a*a*var);self.assertAlmostEqual(math.sqrt(vary),abs(a)*math.sqrt(var))
  self.assertEqual(-2*4+5,-3);self.assertEqual((-2)**2*9,36);self.assertEqual(math.sqrt(36),6)
 def test_expectation_not_guarantee_and_zero_variance_almost_sure(self):
  p={0:F(1,2),1:F(1,2)};mu=sum(x*w for x,w in p.items());self.assertEqual(mu,F(1,2));self.assertNotIn(mu,p)
  p={-1:F(1,2),1:F(1,2)};self.assertEqual(sum(x*w for x,w in p.items()),0);self.assertEqual(sum(x*x*w for x,w in p.items()),1)
  p={-99:F(0),7:F(1)};mu=sum(x*w for x,w in p.items());self.assertEqual(mu,7);self.assertEqual(sum((x-mu)**2*w for x,w in p.items()),0)
  self.assertEqual(sum(w for x,w in p.items() if x==mu),1)
 def test_hypergeometric_original_example_distributions(self):
  def distribution(N,M,n):
   samples=list(combinations(range(N),n));return {k:F(sum(sum(x<M for x in s)==k for s in samples),len(samples)) for k in range(max(0,n-N+M),min(M,n)+1)}
  d=distribution(8,5,4);self.assertEqual(list(d),[1,2,3,4]);self.assertEqual(d[2],F(3,7));self.assertEqual(sum(k*p for k,p in d.items()),F(5,2));self.assertEqual(math.comb(8,4),70)
  d=distribution(6,2,3);self.assertEqual(d,{0:F(1,5),1:F(3,5),2:F(1,5)});mu=sum(k*p for k,p in d.items());self.assertEqual(mu,1);self.assertEqual(sum((k-mu)**2*p for k,p in d.items()),F(2,5))
  self.assertEqual(distribution(5,3,2),{0:F(1,10),1:F(6,10),2:F(3,10)})
 def test_hypergeometric_support_normalization_and_moments_exhaustive(self):
  for N in range(1,9):
   for M in range(N+1):
    for n in range(N+1):
     samples=list(combinations(range(N),n));support=list(range(max(0,n-N+M),min(M,n)+1));observed={sum(i<M for i in s) for s in samples};self.assertEqual(observed,set(support))
     d={k:F(math.comb(M,k)*math.comb(N-M,n-k),math.comb(N,n)) for k in support};self.assertTrue(all(p>0 for p in d.values()));self.assertEqual(sum(d.values()),1)
     for k,p in d.items():self.assertEqual(p,F(sum(sum(i<M for i in s)==k for s in samples),len(samples)))
     mu=sum(k*p for k,p in d.items());self.assertEqual(mu,F(n*M,N));var=sum((k-mu)**2*p for k,p in d.items())
     if N>1:self.assertEqual(var,n*F(M,N)*(1-F(M,N))*F(N-n,N-1))
     else:self.assertEqual(var,0)
 def test_hypergeometric_degenerate_endpoints_and_bounds(self):
  self.assertEqual((max(0,5-10+8),min(8,5)),(3,5))
  for N in range(1,9):
   for M in range(N+1):
    for n,expected in [(0,0),(N,M)]:
     self.assertEqual((max(0,n-N+M),min(M,n)),(expected,expected));self.assertEqual(F(n*M,N),expected)
    for M0 in [0,N]:
     for n in range(N+1):self.assertEqual(max(0,n-N+M0),min(M0,n))
  with self.assertRaises(ZeroDivisionError):F(1-1,1-1)
 def test_identical_marginals_do_not_make_nonreplacement_independent(self):
  N,M=8,5;omega=list(permutations(range(N),2));A=[s for s in omega if s[0]<M];B=[s for s in omega if s[1]<M];AB=[s for s in A if s[1]<M]
  self.assertEqual(F(len(A),len(omega)),F(M,N));self.assertEqual(F(len(B),len(omega)),F(M,N));self.assertEqual(F(len(AB),len(A)),F(M-1,N-1));self.assertNotEqual(F(len(AB),len(omega)),F(M,N)**2)
  self.assertNotEqual(F(3,7),math.comb(4,2)*F(5,8)**2*F(3,8)**2)
 def test_finite_population_factor_has_non_strict_endpoints(self):
  for N in range(2,10):
   for M in range(N+1):
    for n in range(1,N+1):
     p=F(M,N);bv=n*p*(1-p);hv=bv*F(N-n,N-1);self.assertTrue(0<=hv<=bv)
     if n>1 and 0<M<N:self.assertLess(hv,bv)
     if n==1 or M in [0,N]:self.assertEqual(hv,bv)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-probability-distributions-four-20261004/region-matrix.json').read_text())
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
