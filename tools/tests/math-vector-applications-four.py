"""Focused original-source, modulus, affine-point, locus and spatial-incidence reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_vector_applications import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathVectorApplications(unittest.TestCase):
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
  self.assertEqual(len(before),188);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-VEC-0006','MATH-VEC-0007','MATH-VEC-0008','MATH-GEO-0001'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-VEC-{n:04}' in before for n in range(1,6)));self.assertNotIn('MATH-GEO-0002',before)
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-GEO-0002')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[192,384,2489]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[93,186,1405]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_vector_applications_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_modulus_expansion_sign_and_triangle_equality(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v));add=lambda u,v:tuple(x+y for x,y in zip(u,v));sub=lambda u,v:tuple(x-y for x,y in zip(u,v))
  # The source lengths and dot product can coexist: a=(3,0),b=(2,sqrt(12)).
  u,v=(3,0),(2,math.sqrt(12));self.assertAlmostEqual(dot(v,v),16);self.assertEqual(dot(u,v),6)
  self.assertAlmostEqual(dot(sub(u,v),sub(u,v)),13);self.assertAlmostEqual(math.hypot(*sub(u,v)),math.sqrt(13))
  for u,v in [((2,3),(-1,4)),((0,0),(1,2)),((3,0),(4,0)),((3,0),(-4,0))]:
   self.assertEqual(dot(add(u,v),add(u,v)),dot(u,u)+dot(v,v)+2*dot(u,v))
   self.assertEqual(dot(sub(u,v),sub(u,v)),dot(u,u)+dot(v,v)-2*dot(u,v))
   self.assertLessEqual(abs(math.hypot(*u)-math.hypot(*v)),math.hypot(*add(u,v))+1e-12)
   self.assertLessEqual(math.hypot(*add(u,v)),math.hypot(*u)+math.hypot(*v)+1e-12)
  self.assertEqual(math.hypot(3-4,0),1);self.assertEqual(math.hypot(3+4,0),7)
  self.assertEqual(math.hypot(2-5,0),3);self.assertEqual(math.sqrt(9),3)
 def test_parameter_minimum_feasible_domain_and_zero_direction(self):
  dot=lambda u,v:sum(F(x)*F(y) for x,y in zip(u,v));sub=lambda u,v:tuple(x-y for x,y in zip(u,v))
  def f(a,b,t):return dot(sub(a,tuple(t*x for x in b)),sub(a,tuple(t*x for x in b)))
  a,b=(1,2),(1,0);t0=dot(a,b)/dot(b,b);self.assertEqual(t0,1);self.assertEqual(f(a,b,t0),4)
  self.assertEqual(dot(sub(a,tuple(t0*x for x in b)),b),0)
  for t in [-5,-1,0,1,2,3,8]:self.assertGreaterEqual(f(a,b,t),4)
  self.assertEqual(f(a,b,3),8);self.assertAlmostEqual(math.sqrt(f(a,b,3)),2*math.sqrt(2))
  for t in [3,4,5,9]:self.assertGreaterEqual(f(a,b,t),8)
  for t in [0,1,2,F(1,2)]:self.assertGreaterEqual(f(a,b,t),4)
  for t in [-3,0,3]:self.assertEqual(f(a,(0,0),t),5)
  # A free minimizer outside an open parameter interval need not give an attained minimum.
  self.assertEqual(f(a,b,3),8)
  for t in [F(31,10),F(301,100),F(3001,1000)]:self.assertGreater(f(a,b,t),8)
 def test_affine_weights_ratio_directed_branch_and_translation(self):
  def affine(A,B,t):return tuple((1-t)*x+t*y for x,y in zip(A,B))
  A,B=(0,0),(6,3);P=affine(A,B,F(1,3));self.assertEqual(P,(2,1))
  self.assertEqual(affine(A,B,0),A);self.assertEqual(affine(A,B,1),B)
  self.assertEqual(affine((1,2),(5,6),F(1,2)),(3,4))
  self.assertEqual(affine((1,0),(4,3),-1),(-2,-3));self.assertEqual(affine(A,B,2),(12,6))
  self.assertEqual(affine(A,B,F(2,3)),(4,2));self.assertNotEqual(P,(4,2))
  # The same unsigned 1:2 ratio also has an exterior solution t=-1.
  self.assertEqual(abs(F(1,3))/abs(1-F(1,3)),F(1,2));self.assertEqual(abs(-1)/abs(1-(-1)),F(1,2))
  for shift in [(3,-7),(-4,5)]:
   AA=tuple(x+y for x,y in zip(A,shift));BB=tuple(x+y for x,y in zip(B,shift))
   self.assertEqual(affine(AA,BB,F(1,3)),tuple(x+y for x,y in zip(P,shift)))
  self.assertEqual(affine((2,3),(2,3),7),(2,3))
 def test_centroid_average_median_and_zero_sum(self):
  A,B,C=(0,0),(6,0),(0,3);G=tuple(F(x+y+z,3) for x,y,z in zip(A,B,C));M=tuple(F(x+y,2) for x,y in zip(B,C))
  self.assertEqual(G,(2,1));self.assertEqual(M,(3,F(3,2)))
  AG=tuple(x-y for x,y in zip(G,A));AM=tuple(x-y for x,y in zip(M,A));GM=tuple(x-y for x,y in zip(M,G))
  self.assertEqual(AG,tuple(F(2,3)*x for x in AM));self.assertEqual(AG,tuple(2*x for x in GM))
  self.assertEqual(tuple(sum(Q[i]-G[i] for Q in [A,B,C]) for i in [0,1]),(0,0))
  # Collinear triples still have an arithmetic average, but not a nondegenerate triangle's centroid theorem.
  col=[(0,0),(2,0),(4,0)];self.assertEqual(tuple(sum(Q[i] for Q in col)/3 for i in [0,1]),(2,0))
  self.assertEqual((B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]),18)
 def test_locus_equivalence_and_endpoint_angle_exclusion(self):
  def dot_at(P):
   x,y=P;return (-1-x)*(1-x)+y*y
  for P in [(1,0),(-1,0),(0,1),(0,-1),(F(3,5),F(4,5)),(0,0),(2,1)]:
   x,y=P;self.assertEqual(dot_at(P),x*x+y*y-1)
   self.assertEqual(dot_at(P)==0,x*x+y*y==1)
  self.assertEqual(dot_at((-1,0)),0);self.assertEqual(dot_at((1,0)),0)
  def right_angle_legal(P):return P not in [(-1,0),(1,0)] and dot_at(P)==0
  self.assertFalse(right_angle_legal((-1,0)));self.assertFalse(right_angle_legal((1,0)));self.assertTrue(right_angle_legal((0,1)))
  # Equidistance from two distinct symmetric endpoints is a line, not the dot-product circle.
  for x,y in [(0,3),(0,0),(1,2),(-3,4)]:self.assertEqual((x+2)**2+y*y-((x-2)**2+y*y),8*x)
 def test_midpoint_identity_and_locus_threshold(self):
  norm2=lambda v:sum(x*x for x in v);sub=lambda u,v:tuple(x-y for x,y in zip(u,v))
  for A,B,P in [((-1,0),(1,0),(0,1)),((1,2),(5,4),(-3,7)),((2,3),(2,3),(5,9))]:
   M=tuple(F(x+y,2) for x,y in zip(A,B))
   self.assertEqual(norm2(sub(P,A))+norm2(sub(P,B)),2*norm2(sub(P,M))+norm2(sub(B,A))/2)
  self.assertEqual(2*4**2+6**2/2,50)
  self.assertEqual(F(26-18,2),4);self.assertEqual(F(18-18,2),0);self.assertLess(F(17-18,2),0)
  # The minimum sum occurs only at the midpoint even when A=B.
  for P in [(0,0),(0,1),(2,3)]:
   total=norm2(sub(P,(-3,0)))+norm2(sub(P,(3,0)))
   self.assertGreaterEqual(total,18);self.assertEqual(total==18,P==(0,0))
 def test_spatial_incidence_distinctness_collinearity_and_projection(self):
  sub=lambda u,v:tuple(x-y for x,y in zip(u,v))
  cross=lambda u,v:(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])
  dot=lambda u,v:sum(x*y for x,y in zip(u,v))
  A,B,C=(0,0,0),(1,0,0),(0,1,0);self.assertEqual(cross(sub(B,A),sub(C,A)),(0,0,1))
  self.assertEqual(cross(sub(B,A),sub((2,0,0),A)),(0,0,0));self.assertEqual(cross(sub(A,A),sub(C,A)),(0,0,0))
  # Distinct planes z=0 and y=0 meet along the x-axis; two distinct common points select it.
  for t in [-2,0,1,5]:
   X=(t,0,0);self.assertEqual(dot((0,0,1),X),0);self.assertEqual(dot((0,1,0),X),0)
  self.assertEqual(sub(B,A),(1,0,0));self.assertNotEqual(A,B)
  # Distinct planes can share only a line, but coincident planes share all their points.
  self.assertNotEqual((0,0,1),(0,1,0))
  # Skew lines (t,0,0),(0,s,1) project to crossing axes without a common spatial point.
  for t in [-2,0,2]:
   for s in [-2,0,2]:self.assertNotEqual((t,0,0),(0,s,1))
  self.assertEqual((0,0,0)[:2],(0,0,1)[:2])
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-vector-applications-four-20261004/region-matrix.json').read_text())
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
