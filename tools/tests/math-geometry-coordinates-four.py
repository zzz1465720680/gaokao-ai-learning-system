"""Focused original-source, oblique-projection, slope, line-equation and point-line-distance reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_geometry_coordinates import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathGeometryCoordinates(unittest.TestCase):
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
  self.assertEqual(len(before),208);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-GEO-0018','MATH-AG-0001','MATH-AG-0002','MATH-AG-0003'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-VEC-{n:04}' in before for n in range(1,9)));self.assertIn('MATH-GEO-0001',before);self.assertTrue(all(f'MATH-GEO-{n:04}' in before for n in range(1,18)));self.assertNotIn('MATH-GEO-0018',before)
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-AG-0004')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[212,424,2809]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[113,226,1725]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_geometry_coordinates_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_oblique_map_determinant_area_and_inverse(self):
  c=math.sqrt(2)/4
  T=lambda x,y:(x+c*y,c*y)
  det=lambda u,v:u[0]*v[1]-u[1]*v[0]
  self.assertAlmostEqual(det(T(1,0),T(0,1)),c)
  self.assertAlmostEqual(math.hypot(*T(0,6)),3);self.assertEqual(T(6,0),(6,0))
  self.assertAlmostEqual(det(T(4,0),T(0,4)),4*math.sqrt(2))
  self.assertAlmostEqual(3*math.sqrt(2)/c,12)
  self.assertAlmostEqual(det(T(6,0),T(0,2)),3*math.sqrt(2))
  for x,y in [(1,2),(-3,4),(0,0),(5,-7)]:
   X,Y=T(x,y);self.assertAlmostEqual(X-Y,x);self.assertAlmostEqual(2*math.sqrt(2)*Y,y)
  for u,v in [((2,3),(-4,1)),((0,2),(3,0)),((1,1),(2,2))]:
   self.assertAlmostEqual(det(T(*u),T(*v)),c*det(u,v))
 def test_affine_ratio_preserved_metrics_not_preserved(self):
  c=math.sqrt(2)/4;T=lambda v:(v[0]+c*v[1],c*v[1]);A=(-2,3);B=(4,-1)
  for t in [0,F(1,2),F(2,3),1,2,-1]:
   P=tuple((1-t)*a+t*b for a,b in zip(A,B));P1=T(P);P2=tuple((1-t)*a+t*b for a,b in zip(T(A),T(B)))
   for x,y in zip(P1,P2):self.assertAlmostEqual(x,y)
  u,v=T((1,0)),T((0,1));self.assertNotEqual(sum(x*y for x,y in zip(u,v)),0)
  self.assertAlmostEqual(math.hypot(*T((1,0))),math.hypot(*T((0,2))))
  self.assertNotEqual(math.hypot(1,0),math.hypot(0,2))
  # Invertible oblique map is not an orthogonal projection, which can collapse a direction.
  self.assertGreater(c,0)
  orthogonal=lambda v:(v[0],0)
  self.assertEqual(orthogonal((0,1)),orthogonal((0,2)));self.assertNotEqual(T((0,1)),T((0,2)))
 def test_slope_distinct_points_vertical_and_angle_branches(self):
  def slope(A,B):
   dx,dy=B[0]-A[0],B[1]-A[1]
   if dx==dy==0:raise ValueError('distinct points required')
   return None if dx==0 else F(dy,dx)
  self.assertEqual(slope((1,2),(4,8)),2);self.assertIsNone(slope((2,1),(2,5)))
  self.assertEqual(slope((3,7),(-2,7)),0);self.assertEqual(slope((0,0),(2,3)),F(3,2))
  with self.assertRaises(ValueError):slope((1,1),(1,1))
  self.assertAlmostEqual(math.tan(3*math.pi/4),-1);self.assertAlmostEqual(math.tan(0),0)
  self.assertGreater(math.tan(math.pi/6),math.tan(2*math.pi/3))
  for t in [-1,0,1,2,3]:self.assertEqual(slope((1,1),(t,3)),None if t==1 else F(2,t-1))
  for u,v in [(2,3),(-2,-3),(0,1),(0,-2),(1,0),(-1,0)]:
   alpha=math.atan2(v,u)%math.pi;self.assertTrue(0<=alpha<math.pi)
   if u:self.assertAlmostEqual(math.tan(alpha),v/u)
   else:self.assertAlmostEqual(alpha,math.pi/2)
 def test_equations_normals_intercepts_and_original_answers(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v))
  n=(2,-1);P=(1,2);self.assertEqual(dot(n,P),0);self.assertEqual(dot(n,(1,2)),0)
  self.assertEqual(2*P[0]-P[1],0)
  for x,y in [(2,0),(0,-3),(4,3)]:self.assertEqual(3*x-2*y-6,0)
  self.assertEqual(F(2,2)+F(0,-3),1);self.assertEqual(F(0,2)+F(-3,-3),1)
  self.assertEqual(1+0,1);self.assertEqual(0+1,1)
  # Nonzero coefficients are needed; zero intercept or infinite intercept cannot use x/a+y/b=1.
  with self.assertRaises(ZeroDivisionError):F(1,0)
  self.assertEqual(0*2+0*3+1,1);self.assertEqual(0*2+0*3+0,0)
 def test_complete_line_pencil_and_degenerate_parameters(self):
  P=(1,2)
  for A,B in [(1,0),(0,1),(2,-1),(-3,4)]:
   C=-A*P[0]-B*P[1];self.assertEqual(A*P[0]+B*P[1]+C,0)
   self.assertGreater(A*A+B*B,0);self.assertEqual(A*(-B)+B*A,0)
  # Point-slope family has fixed nonzero y coefficient; it misses the vertical x=1.
  for k in [-3,0,5]:
   A,B,C=k,-1,2-k;self.assertEqual(A*P[0]+B*P[1]+C,0)
   self.assertNotEqual(B,0);self.assertNotEqual(A*1+B*5+C,0)
  # Homogeneous coefficients (v,-u) represent every nonzero direction (u,v).
  for u,v in [(1,0),(0,1),(2,-3),(-4,-1)]:
   A,B=v,-u;C=-A*P[0]-B*P[1]
   self.assertEqual(A*u+B*v,0)
   for t in [-2,0,3]:self.assertEqual(A*(P[0]+t*u)+B*(P[1]+t*v)+C,0)
  def kind(A,B,C):return 'line' if A*A+B*B>0 else 'plane' if C==0 else 'empty'
  self.assertEqual(kind(0,0,1),'empty');self.assertEqual(kind(0,0,0),'plane');self.assertEqual(kind(0,2,0),'line')
  for t in [-1,0,1,2]:self.assertEqual(kind(t-1,2*(t-1),t+1),'empty' if t==1 else 'line')
 def test_parallel_coincident_perpendicular_including_vertical(self):
  def relation(l,m):
   A,B,C=l;a,b,c=m
   if A*A+B*B==0 or a*a+b*b==0:raise ValueError('nonzero normals required')
   if A*b-a*B==0:return 'coincident' if A*c-a*C==0 and B*c-b*C==0 else 'parallel'
   return 'perpendicular' if A*a+B*b==0 else 'intersecting'
  self.assertEqual(relation((1,1,-1),(2,2,-2)),'coincident')
  self.assertEqual(relation((1,1,-1),(1,1,-3)),'parallel')
  self.assertEqual(relation((1,0,-1),(0,1,-2)),'perpendicular')
  self.assertEqual(relation((2,-1,3),(1,2,0)),'perpendicular')
  self.assertEqual(relation((1,0,1),(2,0,3)),'parallel')
  self.assertEqual(relation((1,0,1),(-2,0,-2)),'coincident')
  self.assertEqual(relation((1,1,0),(1,2,0)),'intersecting')
  with self.assertRaises(ValueError):relation((0,0,1),(1,1,1))
 def test_distance_projection_foot_sign_scale_and_zero(self):
  def foot_distance(P,line):
   x,y=P;A,B,C=line;q=A*A+B*B
   if not q:raise ValueError('nonzero normal required')
   t=F(A*x+B*y+C,q);H=(x-t*A,y-t*B);return H,abs(A*x+B*y+C)/math.sqrt(q)
  H,d=foot_distance((1,2),(3,4,-6));self.assertEqual(H,(F(2,5),F(6,5)));self.assertEqual(d,1)
  self.assertEqual(3*H[0]+4*H[1]-6,0)
  for scale in [-7,-1,1,3]:self.assertEqual(foot_distance((1,2),tuple(scale*v for v in (3,4,-6))),(H,1))
  self.assertEqual(foot_distance((0,0),(1,0,-3)),((3,0),3))
  self.assertEqual(foot_distance((0,0),(0,1,-2)),((0,2),2))
  self.assertEqual(foot_distance((1,2),(2,-1,0)),((1,2),0))
  self.assertAlmostEqual(foot_distance((1,0),(1,1,-3))[1],math.sqrt(2))
  for s in [-2,-1,0,1,3]:
   Q=(H[0]+4*s,H[1]-3*s);self.assertEqual(3*Q[0]+4*Q[1]-6,0)
   self.assertEqual((1-Q[0])**2+(2-Q[1])**2,F(1)+25*s*s)
  with self.assertRaises(ValueError):foot_distance((0,0),(0,0,1))
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-geometry-coordinates-four-20261004/region-matrix.json').read_text())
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
