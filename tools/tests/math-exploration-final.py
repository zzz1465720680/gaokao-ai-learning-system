"""Focused source fidelity, construction/invariant boundaries and existing-outline ID coverage."""
from copy import deepcopy
from collections import Counter,deque
from itertools import combinations,product
import json,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_exploration_final import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
def toggle(state,i,j):
 if i==j or i not in range(len(state)) or j not in range(len(state)):raise ValueError('two distinct valid indices')
 if any(x not in (0,1) for x in state):raise ValueError('binary state required')
 out=list(state);out[i]=1-out[i];out[j]=1-out[j];return tuple(out)
def reachable(start,pairs=None):
 pairs=list(combinations(range(len(start)),2)) if pairs is None else pairs
 seen={start};pending=deque([start])
 while pending:
  s=pending.popleft()
  for i,j in pairs:
   t=toggle(s,i,j)
   if t not in seen:seen.add(t);pending.append(t)
 return seen
def pair_construct(n,target):
 if n<2 or len(target)!=n or any(x not in (0,1) for x in target):raise ValueError('n>=2 binary target')
 positions=[i for i,x in enumerate(target) if x]
 if len(positions)%2:raise ValueError('odd target')
 current=(0,)*n;path=[current]
 for i in range(0,len(positions),2):
  current=toggle(current,positions[i],positions[i+1]);path.append(current)
 return path
def coverage():
 m=data('js/data/math.js');s=data('js/data/scienceGuides.js');card_ids=[c['id'] for c in m['cards']];gs={k:g for k,g in s['guides'].items() if g['subject']=='math'};guide_ids=list(gs)
 return {'math_cards':len(card_ids),'unique_card_ids':len(set(card_ids)),'math_guides':len(gs),'unique_guide_knowledge_ids':len({g.get('knowledge_id',k) for k,g in gs.items()}),'duplicate_card_ids':[k for k,n in Counter(card_ids).items() if n>1],'missing_guide_ids':sorted(set(card_ids)-set(guide_ids)),'extra_guide_ids':sorted(set(guide_ids)-set(card_ids)),'guide_key_identity_mismatches':[k for k,g in gs.items() if 'knowledge_id' in g and k!=g['knowledge_id']],'card_matched_to_nonmath_guide_ids':[k for k in card_ids if k in s['guides'] and s['guides'][k]['subject']!='math'],'guide_identity_basis':'Guide dictionary keys are canonical. Optional knowledge_id metadata is checked when present; legacy omissions are not missing guides.','scope':'ID-set correspondence for the existing 162-card mathematics outline only; not a full-system audit or a claim of complete Gaokao content.'}
class MathExplorationFinal(unittest.TestCase):
 def test_original_source_and_structure(self):
  m=data('js/data/math.js');validate(m);self.assertEqual([len(m['cards']),len(m['questions'])],[162,810]);s=data('js/data/scienceGuides.js')
  self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  for kid,g in D['guides'].items():
   self.assertEqual(len(g['concept_review']),8);self.assertEqual(len(g['diagram']['nodes']),8);self.assertFalse(g['human_reviewed'])
   self.assertTrue(all(len(x['body'])>45 for x in g['concept_review']));self.assertTrue(all(len(x['detail'])>30 for x in g['diagram']['nodes']))
   for i,e in enumerate(g['examples']):
    self.assertEqual(e['problem'],B['original_examples'][kid][i]['zh']);self.assertEqual(e['answer'],B['original_examples'][kid][i]['analysis']);self.assertEqual(len(e['steps']),8);self.assertTrue(all(len(x['body'])>30 for x in e['steps']))
   for x in g['concept_review']:self.assertIn(x['title']+'：'+x['body'],g['scope'])
   self.assertNotIn('visual',g['diagram']);self.assertEqual(g['diagram']['kind'],'comparison')
 def test_unique_final_gap_and_ready_prerequisites(self):
  m=data('js/data/math.js');s=data('js/data/scienceGuides.js');prior=set(s['guides'])-set(KIDS)
  self.assertEqual(len(prior),260);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in prior],['MATH-MODEL-0004']);self.assertEqual(list(KIDS),['MATH-MODEL-0004'])
  card=next(c for c in m['cards'] if c['id']==KIDS[0]);self.assertEqual(card['prereq'],['MATH-SEQ-0010','MATH-LOGIC-0008','MATH-COUNT-0001']);self.assertTrue(set(card['prereq'])<=prior)
 def test_existing_outline_one_to_one_id_coverage(self):
  report=coverage();self.assertEqual([report[k] for k in ['math_cards','unique_card_ids','math_guides','unique_guide_knowledge_ids']],[162]*4)
  for k in ['duplicate_card_ids','missing_guide_ids','extra_guide_ids','guide_key_identity_mismatches','card_matched_to_nonmath_guide_ids']:self.assertEqual(report[k],[])
  stored=json.loads((ROOT/'docs/reviews/math-exploration-final-20261004/outline-coverage.json').read_text());self.assertEqual(stored,report)
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[1,2,16]);self.assertEqual(counts(gs),[261,522,3593]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[162,324,2509]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs));e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582]);b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_and_260_prior_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for k in KIDS:del prior['guides'][k]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_exploration_final_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before);self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_binary_transition_complete_cases_and_involution(self):
  for n in range(2,7):
   for state in product((0,1),repeat=n):
    for i,j in combinations(range(n),2):
     target=toggle(state,i,j);delta=sum(target)-sum(state);self.assertEqual(delta,2-2*(state[i]+state[j]));self.assertIn(delta,[-2,0,2]);self.assertEqual(sum(state)%2,sum(target)%2);self.assertEqual(toggle(target,i,j),state)
 def test_transition_rule_rejects_same_index_invalid_index_nonbinary(self):
  for state,i,j in [((0,0,0),1,1),((0,0,0),-1,2),((0,0,0),0,3),((0,2,0),0,1)]:
   with self.assertRaises(ValueError):toggle(state,i,j)
 def test_three_switch_complete_reachable_set_and_impossibility(self):
  even={(0,0,0),(1,1,0),(1,0,1),(0,1,1)};self.assertEqual(reachable((0,0,0)),even)
  for single in [(1,0,0),(0,1,0),(0,0,1)]:self.assertNotIn(single,even);self.assertNotIn((0,0,0),reachable(single))
  self.assertNotIn((1,1,1),even);self.assertEqual(len(list(product((0,1),repeat=3))),8)
 def test_zero_steps_positive_steps_and_exactly_one_are_distinct(self):
  start=(0,0,0);one={toggle(start,i,j) for i,j in combinations(range(3),2)};self.assertNotIn(start,one);self.assertEqual(len(one),3)
  self.assertEqual(toggle(toggle(start,0,1),0,1),start);self.assertEqual(pair_construct(3,start),[start])
 def test_general_pairing_constructs_every_even_target(self):
  for n in range(2,8):
   for target in product((0,1),repeat=n):
    if sum(target)%2:
     with self.assertRaises(ValueError):pair_construct(n,target)
    else:
     path=pair_construct(n,target);self.assertEqual(path[-1],target);self.assertEqual(len(path)-1,sum(target)//2)
     for a,b in zip(path,path[1:]):self.assertEqual(sum(x!=y for x,y in zip(a,b)),2)
  self.assertEqual(pair_construct(4,(1,1,1,1)),[(0,0,0,0),(1,1,0,0),(1,1,1,1)])
 def test_reachability_depends_on_allowed_pairs(self):
  restricted=reachable((0,0,0),[(0,1)]);self.assertEqual(restricted,{(0,0,0),(1,1,0)});self.assertNotIn((1,0,1),restricted);self.assertEqual(sum((1,0,1))%2,0)
 def test_arbitrary_initial_state_even_hamming_difference_condition(self):
  for n in range(2,5):
   states=list(product((0,1),repeat=n))
   for start in states:
    self.assertEqual(reachable(start),{target for target in states if sum(x!=y for x,y in zip(start,target))%2==0})
 def test_integer_simultaneous_increment_difference_parity_and_direction(self):
  for a,b in product(range(-4,5),repeat=2):
   self.assertEqual((a+1)-(b+1),a-b);self.assertEqual((a+b+2)%2,(a+b)%2)
  path=[(t,t) for t in range(20)];self.assertNotIn((2,4),path);self.assertEqual((2+4)%2,0);self.assertNotEqual(2-4,0)
  self.assertEqual((-1)-(-1),0);self.assertEqual((-1-1)%2,0);self.assertNotIn((-1,-1),path)
  for t in range(20):
   state=(0,0)
   for _ in range(t):state=tuple(x+1 for x in state)
   self.assertEqual(state,(t,t))
 def test_odd_total_stays_odd_under_arbitrary_even_increments(self):
  for initial in [-5,-1,1,3]:
   for increments in product([-4,-2,0,2,4],repeat=4):
    total=initial
    for delta in increments:total+=delta;self.assertEqual(total%2,1)
 def test_same_light_count_is_not_complete_state(self):
  a=(1,1,0);b=(1,0,1);self.assertEqual(sum(a),sum(b));self.assertNotEqual(a,b);self.assertNotEqual(toggle(a,0,1),toggle(b,0,1))
 def test_deterministic_finite_system_repeats_and_has_eventual_period(self):
  for n in range(1,5):
   for mapping in product(range(n),repeat=n):
    for start in range(n):
     states=[start]
     for _ in range(4*n+1):states.append(mapping[states[-1]])
     first={};repeat=None
     for j,s in enumerate(states[:n+1]):
      if s in first:repeat=(first[s],j);break
      first[s]=j
     self.assertIsNotNone(repeat);i,j=repeat;p=j-i
     for k in range(i,len(states)-p):self.assertEqual(states[k],states[k+p])
  # A transient shows that final periodicity need not begin at the initial state.
  mapping=(1,2,2);self.assertEqual([0,mapping[0],mapping[mapping[0]]],[0,1,2]);self.assertNotEqual(0,2)
 def test_free_choice_repetition_does_not_force_same_future(self):
  a=(0,0,0);b=toggle(a,0,1);same=toggle(b,0,1);d=toggle(same,0,2)
  self.assertEqual(a,same);self.assertNotEqual(b,d)
  # Time-dependent transitions require time/phase in the complete state.
  step=lambda state,phase:state if phase==0 else 1-state
  self.assertNotEqual(step(0,0),step(0,1))
 def test_reviewed_region_matrix_and_formula_text(self):
  m=data('js/data/math.js');matrix=json.loads((ROOT/'docs/reviews/math-exploration-final-20261004/region-matrix.json').read_text())
  for kid,g in D['guides'].items():
   regions=[g['concept_review_question_ids'],*g['example_review_question_ids'],g['diagram']['review_question_ids']];self.assertEqual(regions,matrix[kid]['regions']);self.assertEqual(g['cross_question_exposures'],matrix[kid]['cross']);self.assertEqual(set(g['review_question_ids']),set(q for row in regions for q in row))
   for row in regions:self.assertEqual(len(row),len(set(row)));self.assertTrue(set(row)<=set(m['questions']))
  def check(v):
   if isinstance(v,str):self.assertEqual(v.count('$')%2,0,v);self.assertFalse(any(ord(c)<32 and c not in '\n\t\r' for c in v));self.assertNotIn('\\\\',v)
   elif isinstance(v,list):
    for x in v:check(x)
   elif isinstance(v,dict):
    for x in v.values():check(x)
  check(D['guides'])
if __name__=='__main__':unittest.main(verbosity=2)
