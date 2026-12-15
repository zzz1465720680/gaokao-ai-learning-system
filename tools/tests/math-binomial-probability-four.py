"""Focused original-source, group allocation, binomial coefficients, coefficient sums and sample spaces reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from itertools import permutations,combinations,product
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_binomial_probability import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathBinomialProbability(unittest.TestCase):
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
  self.assertEqual(len(before),232);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],['MATH-COUNT-0005','MATH-COUNT-0006','MATH-COUNT-0007','MATH-PROB-0001']);self.assertIn('MATH-AG-0014',before)
  self.assertEqual(list(KIDS),['MATH-COUNT-0005','MATH-COUNT-0006','MATH-COUNT-0007','MATH-PROB-0001'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-VEC-{n:04}' in before for n in range(1,9)));self.assertIn('MATH-GEO-0001',before);self.assertTrue(all(f'MATH-GEO-{n:04}' in before for n in range(1,19)));self.assertNotIn('MATH-COUNT-0005',before);self.assertTrue(all(f'MATH-COUNT-{n:04}' in before for n in range(1,5)))
  self.assertTrue(all(f'MATH-AG-{n:04}' in before for n in range(1,21)))
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-PROB-0002')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[236,472,3193]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[137,274,2109]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_binomial_probability_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_equal_group_uniform_multiplicity_and_labels(self):
  U=frozenset(range(6));ordered={(frozenset(S),U-frozenset(S)) for S in combinations(U,3)}
  partitions={frozenset(pair) for pair in ordered}
  self.assertEqual(len(ordered),20);self.assertEqual(len(partitions),10)
  for p in partitions:self.assertEqual(sum(frozenset(x)==p for x in ordered),2)
  for first,second in ordered:self.assertFalse(first&second);self.assertEqual(first|second,U)
 def test_unequal_sizes_identify_group_without_extra_division(self):
  U=frozenset(range(5));pairs={(frozenset(S),U-frozenset(S)) for S in combinations(U,2)}
  partitions={frozenset(pair) for pair in pairs};self.assertEqual(len(partitions),10)
  for p in partitions:self.assertEqual(sum(frozenset(x)==p for x in pairs),1)
  self.assertEqual({next(x for x in p if len(x)==2) for p in partitions},{x[0] for x in pairs})
 def test_three_equal_groups_and_repeated_size_classes(self):
  U=frozenset(range(6));ordered=[]
  for S in combinations(U,2):
   A=frozenset(S)
   for T in combinations(U-A,2):
    B=frozenset(T);ordered.append((A,B,U-A-B))
  partitions={frozenset(p) for p in ordered};self.assertEqual(len(ordered),90);self.assertEqual(len(partitions),15)
  for p in partitions:self.assertEqual(sum(frozenset(x)==p for x in ordered),6)
  U=frozenset(range(5));mixed=[]
  for S in combinations(U,1):
   A=frozenset(S)
   for T in combinations(U-A,2):
    B=frozenset(T);mixed.append((A,B,U-A-B))
  groups={frozenset(p) for p in mixed};self.assertEqual(len(mixed),30);self.assertEqual(len(groups),15)
  for p in groups:self.assertEqual(sum(frozenset(x)==p for x in mixed),2)
 def test_nonempty_and_distinguishable_allocations(self):
  for n in range(1,9):
   assignments=set(product(range(2),repeat=n));nonempty={a for a in assignments if set(a)=={0,1}}
   self.assertEqual(len(assignments),2**n);self.assertEqual(len(nonempty),2**n-2)
   self.assertEqual(len({sum(a) for a in assignments}),n+1)
  self.assertEqual(len({a for a in product(range(2),repeat=4) if set(a)=={0,1}}),14)
  self.assertEqual(list(product(range(2),repeat=0)),[()]);self.assertEqual(len({a for a in product(range(2),repeat=0) if set(a)=={0,1}}),0)
  self.assertNotEqual(2**0-2,0,'subtracting two disjoint all-in-one events fails when no object exists')
 def test_empty_groups_do_not_create_factorial_orbits(self):
  for n in range(6):
   labelled=list(product(range(3),repeat=n));orbits={tuple(sorted(tuple(i for i,dest in enumerate(a) if dest==j) for j in range(3))) for a in labelled}
   full={a for a in labelled if set(a)=={0,1,2}}
   full_orbits={tuple(sorted(tuple(i for i,dest in enumerate(a) if dest==j) for j in range(3))) for a in full}
   self.assertEqual(len(full),math.factorial(3)*len(full_orbits))
   if n==0:self.assertEqual(len(orbits),1);self.assertNotEqual(len(labelled)/6,len(orbits))
   if n==1:self.assertEqual(len(orbits),1);self.assertNotEqual(len(labelled)/6,len(orbits))
 def test_binomial_first_example_coefficients_and_term_index(self):
  coeff={k:math.comb(5,k)*2**k*(-1)**(5-k) for k in range(6)}
  self.assertEqual(coeff,{0:-1,1:10,2:-40,3:80,4:-80,5:32})
  r=5-3;self.assertEqual((r,r+1),(2,3));self.assertEqual(math.comb(5,r)*2**(5-r)*(-1)**r,80)
  for x in range(-3,4):self.assertEqual(sum(a*x**k for k,a in coeff.items()),(2*x-1)**5)
  self.assertEqual(math.comb(4,3)*(-1)**3,-4);self.assertEqual(math.comb(4,2)*3**2*2**2,216)
 def test_laurent_exponents_constant_and_noninteger_rejection(self):
  terms={12-3*r:math.comb(6,r)*(-1)**r for r in range(7)}
  self.assertEqual(list(terms),[12,9,6,3,0,-3,-6]);self.assertEqual(terms[0],15)
  for x in [F(-3,2),F(-1),F(1),F(2),F(3,2)]:self.assertEqual(sum(F(c)*x**power for power,c in terms.items()),(x*x-1/x)**6)
  no_constant={8-3*r:math.comb(4,r) for r in range(5)};self.assertNotIn(0,no_constant)
  self.assertEqual(F(8,3).denominator,3);self.assertNotIn(F(8,3),range(5))
  with self.assertRaises(ZeroDivisionError):F(1,0)
 def test_general_exponent_range_and_coalesced_terms(self):
  for n in range(7):
   for p,q in [(2,-1),(1,0),(0,2),(2,2)]:
    indices=list(range(n+1));exponents=[p*(n-r)+q*r for r in indices]
    self.assertEqual(len(indices),n+1)
    if p!=q:self.assertEqual(len(set(exponents)),n+1)
    else:self.assertEqual(len(set(exponents)),1)
    for target in range(-9,10):
     valid=[r for r in indices if p*(n-r)+q*r==target]
     if p!=q:
      solution=F(target-p*n,q-p);self.assertEqual(valid,[int(solution)] if solution.denominator==1 and 0<=solution<=n else [])
  self.assertEqual(sum(math.comb(4,r)*(-1)**r for r in range(5)),0,'equal x powers may cancel after combining')
 def test_assignment_odd_even_and_signed_sums(self):
  coeff=[math.comb(5,k)*2**k*(-1)**(5-k) for k in range(6)]
  E=sum(coeff[::2]);O=sum(coeff[1::2]);self.assertEqual((sum(coeff),E,O),(1,-121,122))
  self.assertEqual(E-O,-243);self.assertEqual((1-(-243))//2,122)
  self.assertEqual(sum([3,-2,5]),6)
  other=[math.comb(4,k)*(-2)**k for k in range(5)];self.assertEqual(sum(other[::2]),41)
  self.assertEqual(sum(other[::2]),((1-2)**4+(1+2)**4)//2)
 def test_pure_binomial_odd_even_boundary(self):
  for n in range(1,15):
   a=[math.comb(n,k) for k in range(n+1)];self.assertEqual(sum(a[::2]),2**(n-1));self.assertEqual(sum(a[1::2]),2**(n-1))
  n=0;self.assertEqual(sum(math.comb(n,k) for k in range(0,n+1,2)),1);self.assertEqual(sum(math.comb(n,k) for k in range(1,n+1,2)),0)
 def test_weighted_sum_derivative_and_captain_bijection(self):
  for n in range(1,9):
   team_first={(frozenset(S),leader) for size in range(1,n+1) for S in combinations(range(n),size) for leader in S}
   leader_first={(frozenset(S)|{leader},leader) for leader in range(n) for size in range(n) for S in combinations([i for i in range(n) if i!=leader],size)}
   self.assertEqual(team_first,leader_first);self.assertEqual(len(team_first),n*2**(n-1))
   self.assertEqual(sum(k*math.comb(n,k) for k in range(1,n+1)),len(team_first))
  self.assertEqual(sum(k*math.comb(4,k) for k in range(5)),32)
  self.assertEqual(sum(k*math.comb(0,k) for k in range(1)),0)
 def test_binomial_symmetry_and_one_or_two_maxima(self):
  for n in range(1,20):
   a=[math.comb(n,k) for k in range(n+1)];self.assertEqual(a,list(reversed(a)))
   for k in range(n):self.assertEqual(F(a[k+1],a[k]),F(n-k,k+1))
   maxima=[k for k,c in enumerate(a) if c==max(a)];self.assertEqual(maxima,[n//2] if n%2==0 else [n//2,n//2+1])
  self.assertEqual([(k+1,math.comb(7,k)) for k in [3,4]],[(4,35),(5,35)])
 def test_sample_space_union_intersection_without_fairness(self):
  omega=set(range(1,7));A={x for x in omega if x%2==0};B={x for x in omega if x>3}
  self.assertEqual(A,{2,4,6});self.assertEqual(B,{4,5,6});self.assertEqual(A&B,{4,6});self.assertEqual(A|B,{2,4,5,6})
  self.assertEqual(omega-A,{1,3,5});self.assertEqual(A&(omega-A),set());self.assertEqual(A|(omega-A),omega)
  weights={i:F(i,21) for i in omega};self.assertEqual(sum(weights.values()),1)
  self.assertNotEqual(sum(weights[i] for i in A&B),F(len(A&B),len(omega)))
  self.assertEqual(sum(weights[i] for i in A|B),sum(weights[i] for i in A)+sum(weights[i] for i in B)-sum(weights[i] for i in A&B))
 def test_ordered_coin_complement_and_aggregation(self):
  omega={''.join(p) for p in product('HT',repeat=2)};A={s for s in omega if s.count('H')==1}
  self.assertEqual(omega,{'HH','HT','TH','TT'});self.assertEqual(A,{'HT','TH'});self.assertEqual(omega-A,{'HH','TT'})
  fibers={n:{s for s in omega if s.count('H')==n} for n in range(3)}
  self.assertEqual([len(fibers[n]) for n in range(3)],[1,2,1]);self.assertEqual(set.union(*fibers.values()),omega)
  self.assertEqual([F(len(fibers[n]),4) for n in range(3)],[F(1,4),F(1,2),F(1,4)])
  three={''.join(p) for p in product('HT',repeat=3)};self.assertEqual(len(three),8)
  success={s for s in three if 'H' in s};self.assertEqual(three-success,{'TTT'})
 def test_fair_marginals_do_not_imply_independent_paths(self):
  omega=['HH','HT','TH','TT'];weights=dict(zip(omega,[F(2,5),F(1,10),F(1,10),F(2,5)]))
  for i in range(2):self.assertEqual(sum(w for s,w in weights.items() if s[i]=='H'),F(1,2))
  self.assertNotEqual(len(set(weights.values())),1);self.assertNotEqual(weights['HH'],F(1,2)*F(1,2))
  self.assertEqual(sum(w for s,w in weights.items() if s.count('H')==1),F(1,5))
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-binomial-probability-four-20261004/region-matrix.json').read_text())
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
