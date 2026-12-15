"""Focused original-source, stratified sampling, histograms, central tendency, and dispersion reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from itertools import permutations,combinations,product
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_statistics_foundations import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathStatisticsFoundations(unittest.TestCase):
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
  self.assertEqual(len(before),248);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-STAT-0002','MATH-STAT-0003','MATH-STAT-0004','MATH-STAT-0005'])
  self.assertTrue(all(f'MATH-PROB-{n:04}' in before for n in range(1,15)))
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-STAT-0006')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[252,504,3449]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[153,306,2365]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_statistics_foundations_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_stratum_allocation_and_original_weighted_estimates(self):
  N=[600,400];n=50;weights=[F(x,sum(N)) for x in N];allocation=[n*w for w in weights]
  self.assertEqual(allocation,[30,20]);self.assertEqual(sum(allocation),n)
  self.assertEqual(sum(w*x for w,x in zip(weights,[70,80])),74)
  self.assertEqual(sum(w*x for w,x in zip([F(9,10),F(1,10)],[10,30])),12)
  self.assertEqual(F(20*10+20*30,40),20);self.assertNotEqual(12,20)
 def test_equal_weight_bias_and_accidental_agreement(self):
  for w,u,a,b in product([F(1,5),F(1,2),F(9,10)], [F(1,4),F(1,2),F(3,4)],[-3,0,10],[-3,0,10]):
   target=w*a+(1-w)*b;naive=u*a+(1-u)*b
   self.assertEqual(naive-target,(u-w)*(a-b));self.assertTrue(min(a,b)<=target<=max(a,b))
   self.assertEqual(naive==target,u==w or a==b)
 def test_stratified_unbiasedness_is_over_repeated_designs(self):
  A=[0,2,4,6];B=[10,20];truth=F(sum(A+B),len(A+B));estimates=[];naive=[]
  for sa,sb in product(combinations(A,1),combinations(B,1)):
   estimates.append(F(4,6)*sa[0]+F(2,6)*sb[0]);naive.append(F(sa[0]+sb[0],2))
  self.assertEqual(sum(estimates)/len(estimates),truth);self.assertNotEqual(sum(naive)/len(naive),truth)
  self.assertTrue(any(x!=truth for x in estimates));self.assertEqual(F(4,6)+F(2,6),1)
 def test_integer_allocation_nonproportional_after_rounding(self):
  N=[4,3,3];n=4;ideal=[F(n*x,sum(N)) for x in N]
  self.assertEqual(ideal,[F(8,5),F(6,5),F(6,5)]);self.assertEqual(sum(ideal),n)
  quota=[2,1,1];self.assertEqual(sum(quota),n);self.assertNotEqual([F(q,n) for q in quota],[F(x,sum(N)) for x in N])
  self.assertTrue(all(0<q<=Nh for q,Nh in zip(quota,N)))
  self.assertEqual(sum(F(Nh,sum(N))*x for Nh,x in zip(N,[10,20,40])),22)
 def test_histogram_area_original_and_unequal_widths(self):
  h=(1-2*F(1,10)-2*F(1,5))/4;self.assertEqual(h,F(1,10))
  areas=[2*F(1,10),2*F(1,5),4*h];self.assertEqual(areas,[F(1,5),F(2,5),F(2,5)]);self.assertEqual(sum(areas),1)
  self.assertLess(h,F(1,5));self.assertEqual(areas[1],areas[2]);self.assertNotEqual(F(1,10)+F(1,5)+h,1)
 def test_histogram_frequency_counts_and_admissibility(self):
  self.assertEqual(5*F(6,100),F(3,10));self.assertEqual(200*F(15,100),30)
  self.assertEqual(F(4,10)*1+F(2,10)*3,1)
  for n in range(1,10):
   for k in range(n+1):self.assertEqual(n*F(k,n),k)
  self.assertNotEqual(7*F(1,3),int(7*F(1,3)),'a purported exact sample frequency must imply an integer count')
  self.assertFalse(all(x>=0 for x in [F(-1,10),F(11,10)]))
 def test_group_midpoint_mean_is_not_exact_reconstruction(self):
  estimate=5*F(3,10)+15*F(7,10);self.assertEqual(estimate,12)
  samples=[[0]*30+[10]*70,[9]*30+[19]*70]
  means=[F(sum(x),len(x)) for x in samples];self.assertEqual(means,[7,16]);self.assertTrue(all(x!=estimate for x in means))
  for data in samples:
   self.assertEqual(sum(0<=x<10 for x in data),30);self.assertEqual(sum(10<=x<=20 for x in data),70)
  self.assertEqual(F(3,10)*5+F(7,10)*5,5);self.assertTrue(all(abs(x-estimate)<=5 for x in means))
 def test_histogram_endpoints_and_within_bin_information(self):
  bins=[(0,2),(2,4),(4,8)];values=[0,2,4,8]
  belongs=lambda x,i: bins[i][0]<=x and (x<bins[i][1] if i<2 else x<=bins[i][1])
  for x in values:self.assertEqual(sum(belongs(x,i) for i in range(3)),1)
  mean=lambda x:F(sum(x),len(x));var=lambda x:sum((F(t)-mean(x))**2 for t in x)/len(x)
  self.assertEqual([len([x for x in a if 0<=x<10]) for a in [[1,9],[4,6]]],[2,2]);self.assertNotEqual(var([1,9]),var([4,6]))
 def test_original_center_outlier_and_rank(self):
  mean=lambda x:F(sum(x),len(x));median=lambda x: (F(sorted(x)[len(x)//2]) if len(x)%2 else F(sorted(x)[len(x)//2-1]+sorted(x)[len(x)//2],2))
  a=[1,2,3,4,100];b=[1,2,3,4,1000];self.assertEqual((mean(a),median(a)),(22,3));self.assertEqual((mean(b),median(b)),(202,3))
  self.assertEqual(mean(b)-mean(a),F(1000-100,5));self.assertEqual(median([4,1,8,3]),F(7,2));self.assertEqual(median([1,100,3]),3)
 def test_center_translation_negative_scaling_and_collapse(self):
  mean=lambda x:F(sum(x),len(x));median=lambda x: (F(sorted(x)[len(x)//2]) if len(x)%2 else F(sorted(x)[len(x)//2-1]+sorted(x)[len(x)//2],2))
  for x in [[1,2,3,4,100],[4,1,8,3],[5]]:
   for a,b in product([-2,0,3],[-4,0,2]):
    y=[a*t+b for t in x];self.assertEqual(mean(y),a*mean(x)+b);self.assertEqual(median(y),a*median(x)+b)
 def test_pooled_mean_modes_and_median_nonadditivity(self):
  self.assertEqual(F(20*70+30*80,50),76);self.assertNotEqual(F(70+80,2),76)
  from collections import Counter
  modes=lambda x:sorted(t for t,c in Counter(x).items() if c==max(Counter(x).values()))
  self.assertEqual(modes([1,1,2,3,3]),[1,3]);self.assertEqual(modes([2,2,3,5,8]),[2])
  merged=sorted([1,1,100]+[2,2,2]);self.assertEqual(F(merged[2]+merged[3],2),2);self.assertNotEqual(F(1+2,2),2)
 def test_variance_original_definitions_and_singleton(self):
  def stats(x):
   mean=F(sum(x),len(x));v=sum((F(t)-mean)**2 for t in x)/len(x);return mean,v
  self.assertEqual(stats([1,2,3]),(2,F(2,3)));self.assertEqual(stats([0,2,4,6]),(3,5));self.assertEqual(stats([2,4,6]),(4,F(8,3)))
  self.assertEqual(stats([7]),(7,0));self.assertEqual(stats([7]*4),(7,0));self.assertEqual(F(2,3-1),1)
 def test_variance_affine_units_and_zero_nonnegative(self):
  def var(x):
   mean=F(sum(x),len(x));return sum((F(t)-mean)**2 for t in x)/len(x)
  for x in [[1,2,3],[0,2,4,6],[-3,5],[7]]:
   for a,b in product([-2,0,3,100],[-4,0,2]):
    self.assertEqual(var([a*t+b for t in x]),a*a*var(x));self.assertGreaterEqual(var(x),0)
    self.assertAlmostEqual(math.sqrt(var([a*t+b for t in x])),abs(a)*math.sqrt(var(x)))
  self.assertEqual(abs(-2)*3,6);self.assertEqual(100**2,10000)
 def test_pooled_variance_unequal_groups_and_between_component(self):
  def mv(x):
   mean=F(sum(x),len(x));return mean,sum((F(t)-mean)**2 for t in x)/len(x)
  for groups in [[[0,2],[4,6]],[[1,1],[7,10,13]],[[0,2],[1,1,1]],[[0,2],[0,0,2,2]],[[1],[3]],[[7],[7,7]]]:
   values=sum(groups,[]);mu,v=mv(values);within=between=F(0)
   for g in groups:
    m,s=mv(g);w=F(len(g),len(values));within+=w*s;between+=w*(m-mu)**2
   self.assertEqual(v,within+between);self.assertGreaterEqual(v,within)
   if len(groups)==2:
    w=F(len(groups[0]),len(values));self.assertEqual(between,w*(1-w)*(mv(groups[0])[0]-mv(groups[1])[0])**2)
  self.assertEqual(F(1,2)*(1+4)+F(1,2)*(1+4),5)
 def test_n_minus_one_unbiasedness_requires_sampling_model(self):
  population=[0,2];mu=F(1);sigma2=F(1)
  for n in range(2,6):
   samples=list(product(population,repeat=n));ss=[]
   for x in samples:
    m=F(sum(x),n);ss.append(sum((F(t)-m)**2 for t in x))
   self.assertEqual(sum(ss)/len(ss)/(n-1),sigma2);self.assertEqual(sum(ss)/len(ss)/n,F(n-1,n)*sigma2)
  # Sampling the whole two-person finite population has no randomness in its mean;
  # dividing by n-1 gives finite-population S^2=2, not descriptive variance 1.
  self.assertEqual(sum((F(t)-mu)**2 for t in population)/(len(population)-1),2)
  self.assertNotEqual(2,sigma2)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-statistics-foundations-four-20261004/region-matrix.json').read_text())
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
