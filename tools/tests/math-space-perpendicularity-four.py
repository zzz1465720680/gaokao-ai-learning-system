"""Focused original-source, perpendicularity, spatial-coordinate and normal-vector reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_space_perpendicularity import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathSpacePerpendicularity(unittest.TestCase):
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
  self.assertEqual(len(before),196);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-GEO-0006','MATH-GEO-0007','MATH-GEO-0008','MATH-GEO-0009'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-VEC-{n:04}' in before for n in range(1,9)));self.assertIn('MATH-GEO-0001',before);self.assertTrue(all(f'MATH-GEO-{n:04}' in before for n in range(1,6)));self.assertNotIn('MATH-GEO-0006',before)
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-GEO-0010')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[200,400,2617]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[101,202,1533]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_space_perpendicularity_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_two_independent_in_plane_directions_are_essential(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v))
  u,v,n=(1,0,0),(0,1,0),(0,0,1)
  for x,y in [(-2,3),(0,0),(4,-7)]:self.assertEqual(dot(n,tuple(x*a+y*b for a,b in zip(u,v))),0)
  # One direction or two parallel directions cannot determine the plane's normal.
  bad=(0,1,0);self.assertEqual(dot(bad,u),0);self.assertEqual(dot(bad,(2,0,0)),0);self.assertNotEqual(dot(bad,v),0)
  # Two perpendicular directions outside the target plane also do not suffice.
  self.assertEqual(dot((1,0,0),(0,1,0)),0);self.assertEqual(dot((1,0,0),(0,0,1)),0)
  self.assertNotEqual(dot((1,0,0),u),0)
 def test_skew_perpendicularity_and_unique_normal_direction(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v))
  # AA1 and BD in the unit cube have orthogonal directions but no common point.
  vertical=(0,0,1);diagonal=(-1,1,0);self.assertEqual(dot(vertical,diagonal),0)
  # (0,0,t)=(1-s,s,0) would require s=0 and 1-s=0 simultaneously.
  s=F(0);self.assertNotEqual(1-s,0)
  for h in [1,2,5]:
   for x,y in [(2,0),(1,3),(-2,4)]:self.assertEqual(dot((0,0,h),(x,y,0)),0)
  # Common normal direction forces parallel/coincident, while common perpendicular line does not.
  self.assertEqual(dot((1,0,0),vertical),0);self.assertEqual(dot((0,1,0),vertical),0)
  self.assertEqual(dot((1,0,0),(0,1,0)),0)
 def test_perpendicular_planes_require_in_plane_intersection_normal(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v))
  # alpha:x=0, beta:z=0, intersection l is the y-axis.
  na,nb,l=(1,0,0),(0,0,1),(0,1,0);self.assertEqual(dot(na,nb),0)
  # All alpha directions are (0,s,t); perpendicular to l forces s=0.
  for t in [-3,1,5]:self.assertEqual(dot((0,0,t),l),0);self.assertEqual(dot((0,0,t),(2,-7,0)),0)
  # Omit m subset alpha: x-axis is perpendicular to l but belongs to beta.
  wrong=(1,0,0);self.assertEqual(dot(wrong,l),0);self.assertNotEqual(dot(wrong,(1,0,0)),0)
  # Arbitrary alpha line: intersection direction itself is not perpendicular to beta.
  self.assertNotEqual(dot(l,(0,1,0)),0)
 def test_common_perpendicular_plane_does_not_fix_pair_relation(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v))
  # x=0,x=1 are distinct parallel planes, both perpendicular to z=0.
  nz=(0,0,1);self.assertEqual(dot((1,0,0),nz),0)
  # x=0 and x+y=0 also both perpendicular to z=0, but meet at 45 degrees, not 90.
  self.assertEqual(dot((1,1,0),nz),0);self.assertEqual(dot((1,0,0),(1,1,0)),1)
  # A plane containing a nonzero normal to beta is perpendicular to beta.
  P,A,B=(0,0,2),(0,0,0),(2,0,0);self.assertEqual(P[1],A[1]);self.assertEqual(B[1],0)
  self.assertEqual(dot((0,1,0),(0,0,1)),0)
 def test_standard_coordinates_and_oblique_basis_boundary(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v));sub=lambda u,v:tuple(x-y for x,y in zip(u,v))
  AB=sub((3,-1,5),(1,0,2));self.assertEqual(AB,(2,-1,3));self.assertEqual(dot(AB,AB),14)
  a,b=(1,2,-1),(2,0,2);self.assertEqual(dot(a,b),0);self.assertEqual((dot(a,a),dot(b,b)),(6,8))
  self.assertEqual(dot((1,0,2),(2,1,-1)),0)
  # Positive dot includes zero angle, not only acute angles; negative includes pi.
  self.assertEqual(dot((1,0,0),(2,0,0)),2);self.assertEqual(dot((1,0,0),(-2,0,0)),-2)
  self.assertEqual(dot((0,0,0),(2,0,0)),0) # no angle can be assigned to zero
  # Independent oblique basis e1=(1,0,0), e2=(1,1,0), e3=(0,0,1).
  # Coefficients (1,1,0) yield physical vector (2,1,0), squared length 5 rather than 2.
  self.assertEqual(dot((2,1,0),(2,1,0)),5);self.assertNotEqual(5,1+1)
  self.assertEqual(dot((1,0,0),(1,1,0)),1)
  self.assertEqual(dot((1,1,0),(1,1,0)),2) # e2 coefficients (0,1,0) are not standard coordinates
  self.assertIn('零角',D['guides']['MATH-GEO-0008']['concept_review'][5]['body'])
  self.assertIn('零角',D['guides']['MATH-GEO-0008']['diagram']['nodes'][4]['detail'])
  # Perpendicular but non-unit basis also needs metric scale factors.
  self.assertEqual(dot((2,0,0),(2,0,0)),4);self.assertNotEqual(4,1)
 def test_nonzero_normal_and_two_independent_constraints(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v))
  AB,AC,n=(-1,1,0),(-1,0,1),(1,1,1)
  self.assertEqual(dot(n,AB),0);self.assertEqual(dot(n,AC),0)
  for t in [-3,1,5]:
   scaled=(t,t,t);self.assertNotEqual(scaled,(0,0,0));self.assertEqual(dot(scaled,AB),0);self.assertEqual(dot(scaled,AC),0)
  self.assertEqual(dot((0,0,0),AB),0) # algebraic solution without a normal direction
  for P in [(1,0,0),(0,1,0),(0,0,1)]:self.assertEqual(dot(n,P),1)
  # If only one independent constraint is available, an extra direction may wrongly be accepted.
  bad=(0,0,1);self.assertEqual(dot(bad,AB),0);self.assertNotEqual(dot(bad,AC),0)
 def test_line_plane_full_affine_incidence_trichotomy(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v));n=(1,1,1);d=(1,-1,0)
  self.assertEqual(dot(n,d),0)
  for t in [F(-3),F(-1,2),F(0),F(4)]:
   self.assertEqual(sum((t,-t,0)),0);self.assertEqual(sum((1+t,-t,0)),1)
  # n dot d nonzero gives exactly one intersection parameter.
  P0,d2=(0,0,0),(1,0,0);t=F(1-dot(n,P0),dot(n,d2));self.assertEqual(t,1)
  self.assertEqual(dot(n,tuple(x+t*y for x,y in zip(P0,d2))),1)
  # Direction parallel to n produces a perpendicular line and a unique intersection.
  t=F(1,3);self.assertEqual(sum((t,t,t)),1)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-space-perpendicularity-four-20261004/region-matrix.json').read_text())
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
