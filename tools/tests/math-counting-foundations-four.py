"""Focused original-source, counting principles, permutations, combinations and adjacency restrictions reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from itertools import permutations,combinations,product
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_counting_foundations import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathCountingFoundations(unittest.TestCase):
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
  self.assertEqual(len(before),228);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],['MATH-COUNT-0001','MATH-COUNT-0002','MATH-COUNT-0003','MATH-COUNT-0004']);self.assertIn('MATH-AG-0014',before)
  self.assertEqual(list(KIDS),['MATH-COUNT-0001','MATH-COUNT-0002','MATH-COUNT-0003','MATH-COUNT-0004'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-VEC-{n:04}' in before for n in range(1,9)));self.assertIn('MATH-GEO-0001',before);self.assertTrue(all(f'MATH-GEO-{n:04}' in before for n in range(1,19)));self.assertNotIn('MATH-COUNT-0001',before)
  self.assertTrue(all(f'MATH-AG-{n:04}' in before for n in range(1,21)))
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-COUNT-0005')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[232,464,3129]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[133,266,2045]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_counting_foundations_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_disjoint_categories_then_steps_are_bijective(self):
  books=[('math',i) for i in range(4)]+[('physics',i) for i in range(3)]
  results=list(product(books,range(2)))
  self.assertEqual(len(results),(4+3)*2);self.assertEqual(len(set(results)),14)
  groups=[set(x for x in results if x[0][0]==subject) for subject in ['math','physics']]
  self.assertFalse(groups[0]&groups[1]);self.assertEqual(groups[0]|groups[1],set(results))
  a={1,2,3};b={3,4};self.assertEqual(len(a|b),len(a)+len(b)-len(a&b));self.assertNotEqual(len(a|b),len(a)+len(b))
 def test_variable_branch_even_digits_and_repetition(self):
  legal={10*a+b for a,b in permutations(range(4),2) if a!=0 and b%2==0}
  self.assertEqual(legal,{10,20,30,12,32});self.assertEqual(len(legal),3+2)
  counts={b:sum(a!=0 and a!=b for a in range(4)) for b in [0,2]};self.assertEqual(counts,{0:3,2:2})
  odd={10*a+b for a,b in permutations(range(4),2) if a!=0 and b%2==1};self.assertEqual(odd,{13,21,23,31})
  repeated={10*a+b for a,b in product(range(3),repeat=2) if a!=0};self.assertEqual(len(repeated),2*3);self.assertTrue({11,22}<=repeated)
 def test_permutation_domains_empty_selection_and_roles(self):
  for n in range(7):
   for m in range(n+1):
    self.assertEqual(len(list(permutations(range(n),m))),math.factorial(n)//math.factorial(n-m))
   self.assertEqual(list(permutations(range(n),0)),[()])
   self.assertEqual(len(list(permutations(range(n),n+1))),0)
  self.assertEqual(len(list(permutations(range(5),2))),20)
  self.assertEqual(len(list(permutations(range(4),2))),12)
  with self.assertRaises(ValueError):math.factorial(-1)
 def test_leading_zero_restriction_and_complement(self):
  for n in range(3,7):
   legal={p for p in permutations(range(n),3) if p[0]!=0}
   self.assertEqual(len(legal),(n-1)*(n-1)*(n-2))
   self.assertEqual(len(legal),math.perm(n,3)-math.perm(n-1,2))
  self.assertEqual(len({p for p in permutations(range(5),3) if p[0]!=0}),48)
  all_rows=set(permutations('ABCD'));bad={p for p in all_rows if p[0]=='A'}
  legal=all_rows-bad;self.assertEqual(len(all_rows),24);self.assertEqual(len(bad),6);self.assertEqual(len(legal),18)
  self.assertEqual(len(legal),3*math.factorial(3))
 def test_identical_objects_and_circular_rotation_conventions(self):
  strings={''.join(p) for p in permutations('AAB')};self.assertEqual(strings,{'AAB','ABA','BAA'})
  self.assertEqual(len(strings),math.factorial(3)//math.factorial(2))
  rows=list(permutations('ABCDE'))
  def canonical(p):
   i=p.index('A');return p[i:]+p[:i]
  classes={canonical(p) for p in rows}
  self.assertEqual(len(rows),120);self.assertEqual(len(classes),24)
  for representative in classes:self.assertEqual(sum(canonical(p)==representative for p in rows),5)
  self.assertNotEqual(canonical(tuple('ABCDE')),canonical(tuple('AEDCB')))
 def test_combination_uniform_multiplicity_and_required_member(self):
  for n in range(7):
   for m in range(n+1):
    groups=list(combinations(range(n),m));self.assertEqual(len(groups),math.comb(n,m))
    self.assertEqual(math.perm(n,m),len(groups)*math.factorial(m))
    self.assertEqual({tuple(sorted(p)) for p in permutations(range(n),m)},set(groups))
   self.assertEqual(list(combinations(range(n),0)),[()])
  teams={p for p in combinations(range(6),3) if 0 in p};self.assertEqual(len(teams),10)
  inverse={tuple(x for x in p if x!=0) for p in teams};self.assertEqual(inverse,set(combinations(range(1,6),2)))
  self.assertEqual(len(list(combinations(range(4),5))),0)
 def test_pascal_partition_and_complement_bijection(self):
  total=set(combinations(range(7),3));yes={p for p in total if 0 in p};no={p for p in total if 0 not in p}
  self.assertFalse(yes&no);self.assertEqual(yes|no,total)
  self.assertEqual((len(yes),len(no),len(total)),(15,20,35))
  for n in range(1,8):
   whole=set(range(n))
   for m in range(n+1):
    self.assertEqual({tuple(sorted(whole-set(p))) for p in combinations(range(n),m)},set(combinations(range(n),n-m)))
   for m in range(n):self.assertEqual(math.comb(n,m)+math.comb(n,m+1),math.comb(n+1,m+1))
  self.assertEqual(math.comb(8,6),math.comb(8,2));self.assertEqual(math.comb(8,2),28)
 def test_at_least_one_and_select_then_assign_role(self):
  teams=set(combinations(range(7),2));a={p for p in teams if 0 in p};b={p for p in teams if 1 in p}
  self.assertEqual(len(a|b),11);self.assertEqual(len(a&b),1);self.assertEqual(len(a|b),math.comb(7,2)-math.comb(5,2))
  self.assertEqual(len(a)+len(b),12)
  outcomes={(team,captain) for team in combinations(range(5),3) for captain in team}
  self.assertEqual(len(outcomes),math.comb(5,3)*3);self.assertEqual(len(outcomes),5*math.comb(4,2))
 def test_block_inverse_map_and_fixed_internal_order(self):
  legal={p for p in permutations('ABCDE') if abs(p.index('A')-p.index('B'))==1}
  encoded=set()
  for p in legal:
   row=''.join(p);order='AB' if 'AB' in row else 'BA';outer=row.replace(order,'X');encoded.add((outer,order))
  self.assertEqual(len(legal),48);self.assertEqual(len(encoded),48)
  self.assertEqual(encoded,{(''.join(p),order) for p in permutations('XCDE') for order in ['AB','BA']})
  fixed={p for p in permutations('ABCDEF') if p.index('B')==p.index('A')+1};self.assertEqual(len(fixed),math.factorial(5))
 def test_gap_bijection_capacity_and_complement(self):
  for n in range(5):
   for m in range(5):
    if n+m>7:continue
    ordinary=tuple(range(n));special=tuple(range(n,n+m))
    rows={p for p in permutations(ordinary+special) if all(not(p[i] in special and p[i+1] in special) for i in range(len(p)-1))}
    formula=math.factorial(n)*math.comb(n+1,m)*math.factorial(m) if m<=n+1 else 0
    self.assertEqual(len(rows),formula)
    encoded=set()
    for p in rows:
     core=tuple(x for x in p if x in ordinary);gaps=[];order=[];gap=0
     for x in p:
      if x in ordinary:gap+=1
      else:gaps.append(gap);order.append(x)
     self.assertEqual(len(gaps),len(set(gaps)));encoded.add((core,tuple(gaps),tuple(order)))
    self.assertEqual(len(encoded),len(rows))
  self.assertEqual(math.factorial(3)*math.comb(4,2)*math.factorial(2),72)
  self.assertEqual(math.factorial(5)-math.factorial(4)*math.factorial(2),72)
  self.assertEqual(math.factorial(4)-math.factorial(3)*2,12)
 def test_overlapping_bad_events_require_intersection(self):
  total=set(permutations('ABCD'))
  a={p for p in total if abs(p.index('A')-p.index('B'))==1}
  b={p for p in total if abs(p.index('B')-p.index('C'))==1}
  self.assertEqual(len(a&b),4)
  self.assertEqual(len(total-(a|b)),len(total)-len(a)-len(b)+len(a&b))
  self.assertNotEqual(len(total-(a|b)),len(total)-len(a)-len(b))
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-counting-foundations-four-20261004/region-matrix.json').read_text())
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
