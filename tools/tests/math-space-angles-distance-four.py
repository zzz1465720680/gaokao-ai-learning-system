"""Focused original-source, line-line, line-plane, dihedral-angle and point-plane-distance reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_space_angles_distance import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathSpaceAnglesDistance(unittest.TestCase):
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
  self.assertEqual(len(before),200);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-GEO-0010','MATH-GEO-0011','MATH-GEO-0012','MATH-GEO-0013'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-VEC-{n:04}' in before for n in range(1,9)));self.assertIn('MATH-GEO-0001',before);self.assertTrue(all(f'MATH-GEO-{n:04}' in before for n in range(1,10)));self.assertNotIn('MATH-GEO-0010',before)
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-GEO-0014')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[204,408,2681]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[105,210,1597]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_space_angles_distance_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_line_angle_abs_orientation_and_original_values(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v));norm=lambda u:math.sqrt(dot(u,u))
  angle=lambda u,v:abs(dot(u,v))/(norm(u)*norm(v))
  self.assertAlmostEqual(angle((1,0,0),(1,1,1)),1/math.sqrt(3))
  u,v=(1,1,0),(-1,0,1);self.assertEqual(dot(u,v),-1)
  self.assertAlmostEqual(angle(u,v),0.5);self.assertAlmostEqual(dot(u,v)/(norm(u)*norm(v)),-0.5)
  for a,b in [(-3,2),(4,-7),(-2,-5),(1,1)]:
   self.assertAlmostEqual(angle(tuple(a*x for x in u),tuple(b*x for x in v)),0.5)
  self.assertEqual(angle((1,0,0),(0,1,0)),0)
  self.assertAlmostEqual(angle((1,2,3),(-1,-2,-3)),1)
  with self.assertRaises(ZeroDivisionError):angle((0,0,0),v)
 def test_skew_angle_uses_directions_but_excludes_parallel(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v))
  # x-axis and (0,1,t) never meet but perpendicular directions give 90 degrees.
  self.assertEqual(dot((1,0,0),(0,0,1)),0)
  for t,s in [(-3,7),(0,0),(2,-5)]:
   first,second=(t,0,0),(0,1,s)
   self.assertNotEqual(first[1],second[1]) # no parameter can change either y coordinate
  # Parallel directions always lie in a plane spanned by direction and offset.
  # Hence distinct skew lines cannot have line angle zero.
  u,offset,n=(1,0,0),(0,1,1),(0,-1,1)
  self.assertEqual(dot(u,n),0);self.assertEqual(dot(offset,n),0)
  for t in [-3,0,4]:self.assertEqual(dot((t,1,1),n),0)
 def test_line_plane_projection_derivation_and_examples(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v));norm=lambda u:math.sqrt(dot(u,u))
  for u,n,want in [((1,1,1),(0,0,1),1/math.sqrt(3)),((1,1,0),(1,1,1),2/math.sqrt(6))]:
   q=F(dot(u,n),dot(n,n));p=tuple(F(x)-q*y for x,y in zip(u,n))
   normal=tuple(q*y for y in n)
   self.assertEqual(dot(p,n),0);self.assertEqual(dot(u,u),dot(p,p)+dot(normal,normal))
   self.assertAlmostEqual(abs(dot(u,n))/(norm(u)*norm(n)),want)
   self.assertAlmostEqual(norm(normal)/norm(u),want)
   self.assertAlmostEqual(dot(u,p)/(norm(u)*norm(p)),norm(p)/norm(u))
  self.assertEqual(tuple(F(x)-F(2,3)*y for x,y in zip((1,1,0),(1,1,1))),(F(1,3),F(1,3),F(-2,3)))
 def test_line_plane_endpoints_and_affine_position(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v));n=(0,0,1)
  self.assertEqual(dot((1,2,0),n),0)
  for t in [-3,0,4]:
   self.assertEqual((t,2*t,0)[2],0) # contained in z=0
   self.assertNotEqual((t,2*t,1)[2],0) # strictly parallel to z=0
  # Perpendicular direction has zero in-plane projection; angle is defined as pi/2.
  u=(0,0,-2);q=F(dot(u,n),dot(n,n));self.assertEqual(tuple(F(x)-q*y for x,y in zip(u,n)),(0,0,0))
  self.assertEqual(abs(dot(u,n))/math.sqrt(dot(u,u)*dot(n,n)),1)
  self.assertAlmostEqual(math.asin(math.cos(math.pi/6)),math.pi/3)
 def test_dihedral_retains_halfplane_orientation(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v));edge=(1,0,0)
  u,v=(0,1,0),(0,-0.5,math.sqrt(3)/2)
  self.assertEqual(dot(u,edge),0);self.assertEqual(dot(v,edge),0)
  self.assertAlmostEqual(dot(v,v),1);self.assertEqual(dot(u,v),-0.5)
  self.assertAlmostEqual(math.acos(dot(u,v)),2*math.pi/3)
  opposite=tuple(-x for x in v);self.assertAlmostEqual(math.acos(dot(u,opposite)),math.pi/3)
  # Both v and -v span the same second plane but select opposite halfplanes.
  n1,n2=(0,0,1),(0,math.sqrt(3)/2,0.5)
  self.assertEqual(dot(n1,u),0);self.assertAlmostEqual(dot(n2,v),0);self.assertEqual(dot(n1,n2),0.5)
  self.assertAlmostEqual(dot(n2,opposite),0)
  self.assertEqual(dot(n1,tuple(-x for x in n2)),-0.5)
  # Arbitrary rays in the faces fail perpendicular-to-edge condition.
  self.assertNotEqual(dot((1,1,0),edge),0)
 def test_point_plane_projection_foot_minimum_and_reference_independence(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v));sub=lambda u,v:tuple(x-y for x,y in zip(u,v))
  P,n,D=(F(1),F(1),F(1)),(F(1),F(2),F(2)),F(-9)
  numerator=dot(n,P)+D;self.assertEqual(numerator,-4)
  q=numerator/dot(n,n);H=tuple(x-q*y for x,y in zip(P,n))
  self.assertEqual(H,(F(13,9),F(17,9),F(17,9)));self.assertEqual(dot(n,H)+D,0)
  PH=sub(P,H);self.assertEqual(dot(PH,PH),F(16,9))
  for Q in [(F(9),F(0),F(0)),(F(1),F(4),F(0)),H]:
   self.assertEqual(dot(n,Q)+D,0);self.assertEqual(dot(n,sub(P,Q)),numerator)
   HQ=sub(H,Q);PQ=sub(P,Q);self.assertEqual(dot(PQ,PQ),dot(PH,PH)+dot(HQ,HQ))
   self.assertGreaterEqual(dot(PQ,PQ),dot(PH,PH))
  # On-plane case: the foot equals P, and its zero displacement has no direction.
  on=(F(9),F(0),F(0));q0=(dot(n,on)+D)/dot(n,n)
  self.assertEqual(q0,0);self.assertEqual(tuple(x-q0*y for x,y in zip(on,n)),on)
  self.assertIn('零位移没有方向',globals()['D']['guides']['MATH-GEO-0013']['concept_review'][1]['body'])
  for factor in [F(-3),F(1,2),F(7)]:
   self.assertAlmostEqual(abs(factor*numerator)/math.sqrt(dot(tuple(factor*x for x in n),tuple(factor*x for x in n))),4/3)
 def test_parallel_plane_normalization_and_degenerate_boundaries(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v));n=(1,1,1)
  self.assertEqual(F(8,2),4);self.assertAlmostEqual(abs(4-1)/math.sqrt(dot(n,n)),math.sqrt(3))
  self.assertNotAlmostEqual(abs(8-1)/math.sqrt(dot(n,n)),math.sqrt(3))
  # A common negative scaling changes neither plane nor distance.
  self.assertEqual(F(-12,-3),4)
  self.assertEqual(abs(1-1),0) # normalized equal constants mean coincident planes
  # x=0 and y=1 intersect: a shared point makes their set distance zero.
  intersection=(0,1,7);self.assertEqual(intersection[0],0);self.assertEqual(intersection[1],1)
  # With all three normal coefficients zero no plane exists for distance formula.
  with self.assertRaises(ZeroDivisionError):F(2,dot((0,0,0),(0,0,0)))
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-space-angles-distance-four-20261004/region-matrix.json').read_text())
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
