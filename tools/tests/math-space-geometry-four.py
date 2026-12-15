"""Focused original-source, volume, skew-line and plane-parallelism reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_space_geometry import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathSpaceGeometry(unittest.TestCase):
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
  self.assertEqual(len(before),192);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-GEO-0002','MATH-GEO-0003','MATH-GEO-0004','MATH-GEO-0005'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-VEC-{n:04}' in before for n in range(1,9)));self.assertIn('MATH-GEO-0001',before);self.assertNotIn('MATH-GEO-0002',before)
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-GEO-0006')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[196,392,2553]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[97,194,1469]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_space_geometry_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_pyramid_volume_and_uniform_similarity(self):
  self.assertEqual(F(12*5,3),20);self.assertEqual(20*2**3,160)
  for k in [F(1,3),F(1,2),F(2),F(3)]:
   self.assertEqual(F(12*k*k*5*k,3),20*k**3)
  self.assertEqual(F(1,3)**3,F(1,27));self.assertEqual(1-F(1,2)**3,F(7,8))
  # Equal volume does not imply similarity: rectangular solids 1x1x8 and 2x2x2.
  self.assertEqual(1*1*8,2*2*2);self.assertNotEqual(F(1,2),F(8,2))
  # Scaling height only by 2 changes volume by 2, not by 8.
  self.assertEqual(F(12*10,3),40);self.assertNotEqual(40,160)
 def test_frustum_formula_and_cone_difference(self):
  # Coefficients of pi for r=1,R=2,h=3: small/full heights 3/6.
  r,R,h=F(1),F(2),F(3);small=h*r/(R-r);full=h*R/(R-r)
  self.assertEqual((small,full),(3,6));self.assertEqual((R*R*full-r*r*small)/3,7)
  self.assertEqual(h*(r*r+R*R+r*R)/3,7)
  # Square frustum with areas 4,9 and height 6 uses similar lengths 2,3.
  self.assertEqual(F(6*(4+9+6),3),38)
  for a,b,h in [(1,2,3),(2,3,6),(3,5,4)]:
   H=F(h*b,b-a);small=F(h*a,b-a)
   self.assertEqual((b*b*H-a*a*small)/3,F(h*(a*a+b*b+a*b),3))
  self.assertEqual(F(3*(0+4+0),3),4) # zero upper base gives cone limit
 def test_vertical_height_is_not_a_side_edge(self):
  # P=(3,0,5) is 5 above the base z=0, while PA to A=(0,0,0) has length sqrt(34).
  P=(3,0,5);self.assertEqual(abs(P[2]),5);self.assertEqual(sum(x*x for x in P),34)
  self.assertNotEqual(math.sqrt(34),5);self.assertEqual(F(12*abs(P[2]),3),20)
  # Shearing the apex horizontally does not alter the same base and vertical height.
  for x,y in [(-7,3),(0,0),(3,0),(10,-6)]:self.assertEqual(F(12*abs((x,y,5)[2]),3),20)
 def test_distinct_parallel_skew_and_projection_branches(self):
  cross=lambda u,v:(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])
  self.assertNotEqual(cross((1,0,0),(0,0,1)),(0,0,0))
  for t in [-2,0,1,4]:
   for s in [-2,0,1,4]:self.assertNotEqual((t,0,0),(1,1,s))
  # Their xz-projections intersect at (1,0), but spatial points differ in y.
  self.assertEqual(((1,0,0)[0],(1,0,0)[2]),((1,1,0)[0],(1,1,0)[2]))
  self.assertEqual(cross((1,2,3),(2,4,6)),(0,0,0))
  # Same directions do not distinguish equal and distinct parallel lines.
  for t in [-2,0,3]:self.assertEqual((2*t,4*t,6*t),tuple(t*x for x in (2,4,6)))
  self.assertNotEqual(cross((0,1,0),(1,2,3)),(0,0,0))
 def test_midpoint_theorem_and_nondegenerate_faces(self):
  sub=lambda u,v:tuple(x-y for x,y in zip(u,v));mid=lambda u,v:tuple(F(x+y,2) for x,y in zip(u,v))
  P,A,B,C=(0,0,2),(0,0,0),(2,0,0),(0,2,0)
  M,N,K=mid(P,A),mid(P,B),mid(P,C)
  self.assertEqual((M,N,K),((0,0,1),(1,0,1),(0,1,1)))
  self.assertEqual(sub(N,M),tuple(F(x,2) for x in sub(B,A)))
  self.assertEqual(sub(K,M),tuple(F(x,2) for x in sub(C,A)))
  for t in [-3,0,1,5]:
   X=tuple(x+t*y for x,y in zip(M,sub(N,M)));self.assertEqual(X[2],1)
  # Collinear P,A,B can make midpoint and base lines coincide, not strictly parallel.
  P,A,B=(0,0,0),(2,0,0),(4,0,0);M,N=mid(P,A),mid(P,B)
  self.assertEqual((M[1:],N[1:],A[1:],B[1:]),((0,0),)*4)
 def test_line_plane_parallelism_and_section_conditions(self):
  # The same horizontal direction allows an exterior parallel line or a contained line.
  for t in [-2,0,3]:
   self.assertEqual((t,0,1)[2],1);self.assertEqual((t,0,0)[2],0)
  # In beta:y=0, exterior l=(t,0,1) and intersection m=(s,0,0) are coplanar, disjoint, same direction.
  self.assertEqual((1,0,0),(1,0,0))
  for t in [-2,0,3]:
   for s in [-2,0,3]:self.assertNotEqual((t,0,1),(s,0,0))
  # Not every line in alpha is parallel to l: (0,s,0) is skew to it.
  self.assertNotEqual((1,0,0),(0,1,0))
  # A line through a plane can parallel a different line but not one contained in that plane.
  self.assertEqual((0,0,0)[2],0);self.assertNotEqual((0,0,1)[2],0)
 def test_plane_parallelism_two_directions_and_counterexample(self):
  # z=1 and z=3 have no common point; every line in either remains at its fixed height.
  for s,t in [(-2,3),(0,0),(3,-1)]:
   self.assertEqual((s,t,1)[2],1);self.assertNotEqual((s,t,1)[2],3)
  # x=0 and y=0 share the z-axis, despite each containing a vertical direction.
  for t in [-3,0,4]:self.assertEqual((0,0,t)[:2],(0,0))
  # Stronger counterexample: two parallel lines in x=0, y=+/-1 each parallel y=0;
  # their plane still intersects y=0 along the z-axis.
  for y in [-1,1]:
   for t in [-3,0,4]:self.assertNotEqual((0,y,t)[1],0)
  # Plane MNK:z=1 is determined by independent horizontal midpoint directions.
  cross=lambda u,v:(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])
  self.assertEqual(cross((1,0,0),(0,1,0)),(0,0,1))
  # A common section y=0 meets z=1,z=3 in parallel, distinct x-directed lines.
  for t in [-1,0,4]:self.assertNotEqual((t,0,1),(t,0,3))
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-space-geometry-four-20261004/region-matrix.json').read_text())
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
