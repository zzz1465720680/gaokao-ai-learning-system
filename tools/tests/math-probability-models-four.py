"""Focused original-source, finite sums, normal distribution, stopping rules, and sampling models reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from itertools import permutations,combinations,product
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_probability_models import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathProbabilityModels(unittest.TestCase):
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
  self.assertEqual(len(before),244);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-PROB-0012','MATH-PROB-0013','MATH-PROB-0014','MATH-STAT-0001'])
  self.assertTrue(all(f'MATH-PROB-{n:04}' in before for n in range(1,12)))
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-STAT-0002')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[248,496,3385]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[149,298,2301]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_probability_models_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_independent_unequal_bernoulli_sum_complete_distribution(self):
  joint={(x,y): (F(1,2) if x else F(1,2))*(F(1,3) if y else F(2,3)) for x,y in product([0,1],repeat=2)}
  dist={k:sum(p for (x,y),p in joint.items() if x+y==k) for k in range(3)}
  self.assertEqual(dist,{0:F(1,3),1:F(1,2),2:F(1,6)});self.assertEqual(sum(dist.values()),1)
  mu=sum(k*p for k,p in dist.items());self.assertEqual(mu,F(5,6));self.assertEqual(sum((k-mu)**2*p for k,p in dist.items()),F(17,36))
  self.assertNotEqual(dist[2],F(5,12)**2)
  self.assertEqual(F(1,4)+F(3,4),1);self.assertEqual(F(1,4)*F(3,4)*2,F(3,8))
 def test_convolution_support_and_probability_endpoints(self):
  for p in [F(0),F(1,4),F(1,2),F(1)]:
   for q in [F(0),F(1,3),F(1)]:
    dist={0:(1-p)*(1-q),1:p*(1-q)+(1-p)*q,2:p*q}
    self.assertEqual(sum(dist.values()),1);self.assertTrue(all(v>=0 for v in dist.values()))
    mu=sum(k*v for k,v in dist.items());self.assertEqual(mu,p+q)
    self.assertEqual(sum((k-mu)**2*v for k,v in dist.items()),p*(1-p)+q*(1-q))
    self.assertEqual(((p+q)/2)**2-p*q,(p-q)**2/4)
  px={-2:F(1,3),1:F(2,3)};py={0:F(1,4),3:F(3,4)};d={}
  for x,y in product(px,py):d[x+y]=d.get(x+y,F(0))+px[x]*py[y]
  self.assertEqual(d,{-2:F(1,12),1:F(5,12),4:F(1,2)})
 def test_joint_marginals_linearity_without_independence(self):
  joint={(-1,0):F(1,6),(-1,2):F(1,3),(2,0):F(1,2)}
  ex=sum(x*p for (x,y),p in joint.items());ey=sum(y*p for (x,y),p in joint.items())
  self.assertNotEqual(joint[(-1,0)],F(1,2)*F(2,3))
  for a in [-2,0,3]:
   for b in [-3,0,2]:
    self.assertEqual(sum((a*x+b*y)*p for (x,y),p in joint.items()),a*ex+b*ey)
  vx=sum((x-ex)**2*p for (x,y),p in joint.items());vy=sum((y-ey)**2*p for (x,y),p in joint.items());cov=sum((x-ex)*(y-ey)*p for (x,y),p in joint.items())
  for a,b in product([-2,0,3],repeat=2):
   self.assertEqual(sum((a*(x-ex)+b*(y-ey))**2*p for (x,y),p in joint.items()),a*a*vx+b*b*vy+2*a*b*cov)
  self.assertEqual(3*2-5,1);self.assertEqual(4*2+3,11)
 def test_same_marginals_different_dependence_and_constant_limits(self):
  for sign in [-1,1]:
   joint={(x,sign*x):F(1,2) for x in [-1,1]};ex=ey=0
   vx=sum(x*x*p for (x,y),p in joint.items());vy=sum(y*y*p for (x,y),p in joint.items())
   self.assertEqual((vx,vy),(1,1));self.assertEqual(sum((x+y)**2*p for (x,y),p in joint.items()),(1+sign)**2)
  independent={(x,y):F(1,4) for x,y in product([-1,1],repeat=2)}
  self.assertEqual(sum((x+y)**2*p for (x,y),p in independent.items()),2)
  self.assertEqual(sum((0+0)**2*p for p in independent.values()),0)
 def test_normal_parameters_standardization_and_order(self):
  self.assertEqual(math.sqrt(16),4);self.assertEqual([(x-10)/math.sqrt(4) for x in [8,14]],[-1,2])
  self.assertEqual((30-20)/math.sqrt(25),2)
  for mu in [-4,0,10]:
   for sigma in [F(1,2),F(1),F(3)]:
    for a,b in [(-2,1),(-1,2),(0,3)]:
     lo=mu+sigma*a;hi=mu+sigma*b;self.assertLess(lo,hi)
     self.assertEqual((lo-mu)/sigma,a);self.assertEqual((hi-mu)/sigma,b)
  with self.assertRaises(ZeroDivisionError):F(1,0)
 def test_normal_symmetric_area_and_given_approximation(self):
  Phi=lambda z:0.5*math.erfc(-z/math.sqrt(2))
  self.assertEqual(Phi(0),0.5)
  for z in [0,0.5,1,2,3]:self.assertAlmostEqual(Phi(-z),1-Phi(z),places=14)
  self.assertEqual((1-F(6827,10000))/2,F(15865,100000));self.assertEqual((1-F(9545,10000))/2,F(2275,100000))
  self.assertNotEqual(F(15865,100000),Phi(-1),'rounded premise is not an exact distribution identity')
  for z,rounded in [(1,.6827),(2,.9545),(3,.9973)]:self.assertLess(abs((Phi(z)-Phi(-z))-rounded),.00005)
  self.assertEqual(Phi(2)-Phi(2),0);self.assertGreater(Phi(2.01)-Phi(1.99),0)
 def test_normal_scale_density_and_equal_standardized_intervals(self):
  density=lambda x,mu,sigma:math.exp(-.5*((x-mu)/sigma)**2)/(sigma*math.sqrt(2*math.pi))
  for sigma in [.5,1,2,4]:
   self.assertAlmostEqual(density(0,0,sigma)*sigma,1/math.sqrt(2*math.pi))
   self.assertAlmostEqual(density(sigma,0,sigma),density(-sigma,0,sigma))
  self.assertGreater(density(0,0,1),density(0,0,2));self.assertGreater(2*2,1*1)
  Phi=lambda z:.5*math.erfc(-z/math.sqrt(2))
  for mu,sigma in [(0,1),(10,2),(-3,.5)]:self.assertAlmostEqual(Phi(((mu+2*sigma)-mu)/sigma)-Phi(((mu-sigma)-mu)/sigma),Phi(2)-Phi(-1))
 def test_stopping_original_tree_and_final_failure_leaf(self):
  paths={'S':F(1,2),'FS':F(1,4),'FFS':F(1,8),'FFF':F(1,8)}
  d={k:sum(p for s,p in paths.items() if len(s)==k) for k in range(1,4)}
  self.assertEqual(d,{1:F(1,2),2:F(1,4),3:F(1,4)});self.assertEqual(sum(paths.values()),1)
  self.assertEqual(sum(k*p for k,p in d.items()),F(7,4));self.assertEqual(sum(p for s,p in paths.items() if s.endswith('S')),F(7,8))
  self.assertNotEqual(d[3],paths['FFS']);self.assertEqual(paths['FFF'],F(1,8))
 def test_stopping_finite_distribution_and_tail_sum_exhaustive(self):
  for n in range(1,7):
   for p in [F(0),F(1,4),F(1,2),F(1)]:
    observed={k:F(0) for k in range(1,n+1)};success=F(0)
    for bits in product([0,1],repeat=n):
     weight=p**sum(bits)*(1-p)**(n-sum(bits));t=next((i+1 for i,b in enumerate(bits) if b),n)
     observed[t]+=weight
     if any(bits):success+=weight
    expected={k:(1-p)**(k-1)*p for k in range(1,n)};expected[n]=(1-p)**(n-1)
    self.assertEqual(observed,expected);self.assertEqual(sum(expected.values()),1)
    self.assertEqual(sum(k*w for k,w in observed.items()),sum((1-p)**i for i in range(n)))
    self.assertEqual(success,1-(1-p)**n)
    self.assertTrue(1<=sum(k*w for k,w in observed.items())<=n)
 def test_stopping_conditional_rates_and_reached_branch(self):
  rates=[F(1,4),F(1,2),F(3,4)];reach=F(1);leaf={}
  for i,p in enumerate(rates):leaf['F'*i+'S']=reach*p;reach*=1-p
  leaf['FFF']=reach;self.assertEqual(sum(leaf.values()),1)
  self.assertEqual(leaf,{'S':F(1,4),'FS':F(3,8),'FFS':F(9,32),'FFF':F(3,32)})
  self.assertEqual(leaf['FFS']+leaf['FFF'],F(3,8));self.assertNotEqual(leaf['FFS'],F(3,8))
  self.assertEqual(F(4,5)+2*F(1,5),F(6,5));self.assertEqual((1-F(1,3))**2,F(4,9))
 def test_decision_metrics_do_not_imply_single_trial_dominance(self):
  a={4:F(1)};b={0:F(1,2),10:F(1,2)}
  mu=lambda d:sum(x*p for x,p in d.items());var=lambda d:sum((x-mu(d))**2*p for x,p in d.items())
  self.assertEqual((mu(a),var(a)),(4,0));self.assertEqual((mu(b),var(b)),(5,25))
  self.assertGreater(mu(b),mu(a));self.assertGreater(var(b),var(a));self.assertEqual(sum(p for x,p in b.items() if x<4),F(1,2))
  self.assertEqual(1-F(1,2)**2,F(3,4));self.assertEqual(1+F(1,2),F(3,2))
 def test_simple_random_subsets_and_inclusion_exhaustive(self):
  for N in range(1,9):
   for n in range(N+1):
    samples=list(combinations(range(N),n));self.assertEqual(len(samples),math.comb(N,n));w=F(1,len(samples))
    self.assertEqual(w*len(samples),1)
    for j in range(N):self.assertEqual(sum(w for sample in samples if j in sample),F(n,N))
  self.assertEqual(F(math.comb(99,9),math.comb(100,10)),F(1,10));self.assertEqual(math.comb(20,5),15504)
  self.assertNotEqual(F(5,20),F(1,math.comb(20,5)))
 def test_equal_individual_inclusion_does_not_imply_simple_random_sample(self):
  chosen={(1,2):F(1,2),(3,4):F(1,2)}
  for j in range(1,5):self.assertEqual(sum(p for s,p in chosen.items() if j in s),F(1,2))
  all_samples=list(combinations(range(1,5),2));self.assertEqual(len(all_samples),6)
  self.assertEqual(chosen.get((1,3),0),0);self.assertNotEqual(chosen[(1,2)],F(1,6))
  self.assertEqual(sum(chosen.values()),1)
 def test_sampling_inclusion_dependence_and_boundaries(self):
  for N in range(2,9):
   for n in range(N+1):
    samples=list(combinations(range(N),n));inc=F(n,N);both=F(sum(0 in s and 1 in s for s in samples),len(samples))
    self.assertEqual(both,F(n*(n-1),N*(N-1)))
    if 0<n<N:self.assertLess(both,inc*inc);self.assertEqual(both/inc,F(n-1,N-1))
    else:self.assertEqual(both,inc*inc)
  self.assertEqual(math.comb(8,0),1);self.assertEqual(math.comb(8,8),1)
 def test_frame_bias_and_sampling_error_are_different(self):
  population=[0]*20+[10]*80;frame=list(range(20));self.assertEqual(sum(population)/len(population),8)
  self.assertEqual(sum(population[i] for i in frame)/len(frame),0)
  for n in [1,10,20]:self.assertEqual(sum(population[i] for i in frame[:n])/n,0)
  samples=list(combinations(range(4),2));vals=[0,0,10,10];means=[F(sum(vals[i] for i in s),2) for s in samples]
  self.assertEqual(sum(means)/len(means),5);self.assertGreater(max(means)-min(means),0)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-probability-models-four-20261004/region-matrix.json').read_text())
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
