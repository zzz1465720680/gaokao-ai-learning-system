"""Focused original-source, classical probability, event operations, conditional probability and independence reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from itertools import permutations,combinations,product
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_probability_foundations import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathProbabilityFoundations(unittest.TestCase):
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
  self.assertEqual(len(before),236);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],['MATH-PROB-0002','MATH-PROB-0003','MATH-PROB-0004','MATH-PROB-0005']);self.assertIn('MATH-AG-0014',before)
  self.assertEqual(list(KIDS),['MATH-PROB-0002','MATH-PROB-0003','MATH-PROB-0004','MATH-PROB-0005'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-VEC-{n:04}' in before for n in range(1,9)));self.assertIn('MATH-GEO-0001',before);self.assertTrue(all(f'MATH-GEO-{n:04}' in before for n in range(1,19)));self.assertNotIn('MATH-PROB-0002',before);self.assertTrue(all(f'MATH-COUNT-{n:04}' in before for n in range(1,8)));self.assertTrue({'MATH-PROB-0001','MATH-PROB-0007','MATH-PROB-0010'}<=before)
  self.assertTrue(all(f'MATH-AG-{n:04}' in before for n in range(1,21)))
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-PROB-0006')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[240,480,3257]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[141,282,2173]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_probability_foundations_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_fair_independent_dice_atoms_sums_and_condition(self):
  omega=set(product(range(1,7),repeat=2));self.assertEqual(len(omega),36)
  sums={n:{p for p in omega if sum(p)==n} for n in range(2,13)}
  self.assertEqual([len(sums[n]) for n in sums],[1,2,3,4,5,6,5,4,3,2,1]);self.assertEqual(F(len(sums[7]),36),F(1,6))
  self.assertEqual(sums[7],{(1,6),(2,5),(3,4),(4,3),(5,2),(6,1)});self.assertEqual(F(len(sums[2]),36),F(1,36))
  condition=sums[4];self.assertEqual(condition,{(1,3),(2,2),(3,1)});self.assertEqual(F(sum(p[0]==1 for p in condition),len(condition)),F(1,3))
 def test_fair_marginals_do_not_make_uniform_pairs(self):
  joint={(i,i):F(1,6) for i in range(1,7)}
  for i in range(1,7):
   self.assertEqual(sum(v for (a,b),v in joint.items() if a==i),F(1,6));self.assertEqual(sum(v for (a,b),v in joint.items() if b==i),F(1,6))
  self.assertEqual(sum(v for (a,b),v in joint.items() if a+b==7),0)
  self.assertNotEqual(joint[(1,1)],F(1,36))
 def test_balls_ordered_unordered_same_denominator_and_complement(self):
  balls=['R1','R2','R3','W1','W2'];u=set(combinations(balls,2));o=set(permutations(balls,2))
  goodu={p for p in u if p[0][0]!=p[1][0]};goodo={p for p in o if p[0][0]!=p[1][0]}
  self.assertEqual((len(u),len(o),len(goodu),len(goodo)),(10,20,6,12));self.assertEqual(F(len(goodu),len(u)),F(3,5));self.assertEqual(F(len(goodu),len(u)),F(len(goodo),len(o)))
  for p in u:self.assertEqual(sum(set(q)==set(p) for q in o),2)
  counts={k:sum(sum(b[0]=='R' for b in p)==k for p in u) for k in range(3)};self.assertEqual(counts,{0:1,1:6,2:3})
  self.assertEqual(F(counts[1]+counts[2],len(u)),F(9,10));self.assertEqual(F(3,5)*F(2,4)+F(2,5)*F(3,4),F(3,5))
 def test_required_member_and_biased_atom_boundary(self):
  pairs=set(combinations(range(4),2));included={p for p in pairs if 0 in p}
  self.assertEqual(F(len(included),len(pairs)),F(1,2));self.assertEqual(F(7,10)+F(3,10),1);self.assertNotEqual(F(7,10),F(1,2))
  die=set(range(1,7));self.assertEqual(F(len(die&{2,3,5}),len(die)),F(1,2))
 def test_four_cells_union_exactly_one_and_feasible_bounds(self):
  a,b,c=F(6,10),F(5,10),F(3,10);cells=[c,a-c,b-c,1-a-b+c]
  self.assertEqual(cells,[F(3,10),F(3,10),F(2,10),F(2,10)]);self.assertEqual(sum(cells),1)
  self.assertEqual(a+b-c,F(4,5));self.assertEqual(a+b-2*c,F(1,2))
  for ai in range(11):
   for bi in range(11):
    for ci in range(11):
     a,b,c=F(ai,10),F(bi,10),F(ci,10)
     feasible=all(x>=0 for x in [c,a-c,b-c,1-a-b+c])
     self.assertEqual(feasible,max(0,a+b-1)<=c<=min(a,b))
  self.assertEqual(max(0,F(7,10)+F(6,10)-1),F(3,10));self.assertEqual(F(1,2)+F(2,5)-F(7,10),F(1,5))
 def test_set_union_and_nested_event_without_equal_atoms(self):
  omega=set(range(1,7));weights={i:F(i,21) for i in omega};P=lambda A:sum(weights[i] for i in A)
  A={1,2};B={2,3};self.assertEqual(P(A|B),P(A)+P(B)-P(A&B));self.assertEqual(P(A^B),P(A)+P(B)-2*P(A&B))
  A={2,4};B={2,4,6};self.assertTrue(A<=B);self.assertEqual(P(A|B),P(B));self.assertEqual(P(A&B),P(A))
 def test_mutex_is_not_necessarily_complement(self):
  omega=set(range(1,7));A={1};B={2};self.assertFalse(A&B);self.assertNotEqual(A|B,omega)
  even={2,4,6};odd=omega-even;self.assertFalse(even&odd);self.assertEqual(even|odd,omega)
  self.assertEqual(F(len(even),6)+F(len(odd),6),1)
 def test_complement_known_joint_needs_no_independence(self):
  w={s:F(2,25) if s=='FFF' else F(23,175) for s in map(''.join,product('SF',repeat=3))}
  self.assertEqual(sum(w.values()),1);self.assertEqual(1-w['FFF'],F(23,25))
  marginals=[sum(p for s,p in w.items() if s[i]=='F') for i in range(3)]
  self.assertNotEqual(math.prod(marginals),w['FFF']);self.assertEqual(1-F(2,5),F(3,5))
 def test_conditional_dice_and_asymmetric_denominators(self):
  omega=set(range(1,7));B={2,4,6};A={4,5,6};self.assertEqual(F(len(A&B),len(B)),F(2,3));self.assertEqual(F(len(A),len(omega)),F(1,2))
  D={4,6};self.assertEqual(F(len(D&B),len(B)),F(2,3));self.assertEqual(F(len(B&D),len(D)),1)
  self.assertEqual(F(12,100)/F(3,10),F(2,5))
 def test_conditioning_nonuniform_weights_and_zero_event(self):
  weights={i:F(i,21) for i in range(1,7)};B={2,4,6};A={4,5,6};PB=sum(weights[i] for i in B)
  result=sum(weights[i] for i in A&B)/PB;self.assertEqual(result,F(5,6));self.assertNotEqual(result,F(len(A&B),len(B)))
  with self.assertRaises(ZeroDivisionError):F(0)/F(0)
  with self.assertRaises(ZeroDivisionError):F(1)/F(0)
 def test_nonreplacement_red_conditional_joint_and_unconditional(self):
  omega=set(permutations(['R1','R2','R3','W1','W2'],2));A={p for p in omega if p[0][0]=='R'};B={p for p in omega if p[1][0]=='R'}
  self.assertEqual((len(omega),len(A),len(B),len(A&B)),(20,12,12,6));self.assertEqual(F(len(A&B),len(A)),F(1,2));self.assertEqual(F(len(A&B),len(omega)),F(3,10))
  self.assertEqual(F(len(A),20)*F(len(A&B),len(A)),F(3,10));self.assertNotEqual(F(len(A&B),len(A)),F(len(B),20))
  self.assertEqual(F(2,5)*F(3,4)+F(3,5)*F(2,4),F(3,5))
 def test_specified_member_condition_and_general_multiplication(self):
  omega=set(combinations(range(5),2));B={p for p in omega if 0 in p};A={p for p in omega if 1 in p}
  self.assertEqual(F(len(A&B),len(B)),F(1,4));self.assertEqual(F(2,5)*F(7,10),F(7,25))
  for weights in [(F(1,10),F(2,10),F(3,10),F(4,10)),(F(0),F(1,3),F(2,3),F(0))]:
   both,aonly,bonly,neither=weights;PA=both+aonly;PB=both+bonly
   if PB:self.assertEqual(PB*(both/PB),both)
   if PA:self.assertEqual(PA*(both/PA),both)
 def test_independent_complements_union_and_exactly_one(self):
  for ai in range(11):
   for bi in range(11):
    a,b=F(ai,10),F(bi,10);both=a*b;aonly=a-both;bonly=b-both;neither=1-a-b+both
    self.assertEqual(neither,(1-a)*(1-b));self.assertEqual(aonly,a*(1-b));self.assertEqual(bonly,(1-a)*b)
    self.assertEqual(1-neither,a+b-a*b);self.assertEqual(aonly+bonly,a*(1-b)+(1-a)*b)
  self.assertEqual(1-(1-F(3,5))*(1-F(1,2)),F(4,5));self.assertEqual(F(1,5)*F(3,10)+F(4,5)*F(7,10),F(31,50))
  self.assertEqual(1-F(1,5)*F(1,10),F(49,50));self.assertEqual(F(3,10)*F(4,10),F(12,100))
 def test_zero_and_one_events_and_positive_mutex(self):
  omega={0,1,2,3};w={0:F(0),1:F(1,6),2:F(1,3),3:F(1,2)};P=lambda A:sum(w[i] for i in A)
  for size in range(5):
   for subset in combinations(omega,size):
    B=set(subset)
    for A in [{0},{1,2,3}]:self.assertEqual(P(A&B),P(A)*P(B))
  A={1};B={2};self.assertFalse(A&B);self.assertGreater(P(A)*P(B),0);self.assertNotEqual(P(A&B),P(A)*P(B))
 def test_pairwise_independent_not_mutual_and_degenerate_triple(self):
  omega={''.join(p) for p in product('HT',repeat=2)};A={s for s in omega if s[0]=='H'};B={s for s in omega if s[1]=='H'};C={s for s in omega if s[0]==s[1]};P=lambda S:F(len(S),4)
  for S in [A,B,C]:self.assertEqual(P(S),F(1,2))
  for X,Y in combinations([A,B,C],2):self.assertEqual(P(X&Y),P(X)*P(Y));self.assertEqual(P(X&Y),F(1,4))
  self.assertEqual(A&B&C,{'HH'});self.assertEqual(P(A&B&C),F(1,4));self.assertNotEqual(P(A&B&C),P(A)*P(B)*P(C))
  self.assertEqual(P(C&(A&B))/P(A&B),1)
  D=set();self.assertEqual(P(A&A&D),P(A)*P(A)*P(D));self.assertNotEqual(P(A&A),P(A)*P(A),'a triple equality alone does not establish all pair conditions')
 def test_nonreplacement_two_red_one_white_is_not_independent(self):
  omega=set(permutations(['R1','R2','W1'],2));A={p for p in omega if p[0][0]=='R'};B={p for p in omega if p[1][0]=='R'};P=lambda S:F(len(S),len(omega))
  self.assertEqual(P(A),F(2,3));self.assertEqual(P(B),F(2,3));self.assertEqual(P(A&B)/P(A),F(1,2));self.assertNotEqual(P(A&B),P(A)*P(B))
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-probability-foundations-four-20261004/region-matrix.json').read_text())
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
