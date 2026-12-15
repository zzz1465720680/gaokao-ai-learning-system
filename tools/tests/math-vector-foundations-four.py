"""Focused original-source, basis, coordinates, dot-product and projection reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_vector_foundations import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathVectorFoundations(unittest.TestCase):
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
  self.assertEqual(len(before),184);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-VEC-0002','MATH-VEC-0003','MATH-VEC-0004','MATH-VEC-0005'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,15)))
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[188,376,2425]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[89,178,1341]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_vector_foundations_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_basis_independence_and_coefficient_comparison(self):
  add=lambda a,b:tuple(x+y for x,y in zip(a,b));mul=lambda k,a:tuple(k*x for x in a)
  a,b=(1,0),(1,2) # Valid nonorthogonal, nonunit basis.
  lhs=add(mul(3,a),mul(2,b));rhs=add(mul(3,a),mul(2,b));self.assertEqual(lhs,rhs)
  p=add(a,mul(2,b));q=add(mul(3,a),mul(6,b));self.assertEqual(q,mul(3,p));self.assertNotEqual(p,(0,0))
  self.assertEqual(a[0]*b[1]-a[1]*b[0],2)
  # Collinear nonzero vectors do not give unique coefficient pairs.
  b=mul(2,a);self.assertEqual(add(mul(2,a),mul(0,b)),add(mul(0,a),mul(1,b)))
  self.assertEqual(a[0]*b[1]-a[1]*b[0],0)
 def test_zero_scalar_and_collinearity_boundaries(self):
  det=lambda a,b:a[0]*b[1]-a[1]*b[0]
  for a,b in [((0,0),(1,2)),((0,1),(0,3)),((1,2),(-2,-4)),((0,0),(0,0))]:self.assertEqual(det(a,b),0)
  # If the proposed reference is zero, b=lambda*a cannot produce a nonzero b.
  self.assertTrue(all(tuple(k*x for x in (0,0))!=(1,2) for k in [-3,-1,0,1,5]))
  self.assertNotEqual(det((1,0),(1,2)),0)
  self.assertLess(sum(x*y for x,y in zip((1,2),(-2,-4))),0)
 def test_coordinates_point_difference_norm_and_affine_cases(self):
  sub=lambda b,a:tuple(x-y for x,y in zip(b,a));add=lambda a,b:tuple(x+y for x,y in zip(a,b))
  A=(1,-2);B=(4,2);u=sub(B,A);self.assertEqual(u,(3,4));self.assertEqual(math.hypot(*u),5)
  self.assertEqual(sub(A,B),(-3,-4));self.assertEqual(math.hypot(*sub(A,B)),5)
  for shift in [(0,0),(9,-4),(-7,3)]:self.assertEqual(sub(add(B,shift),add(A,shift)),u)
  self.assertEqual(sub((2,5),(2,1)),(0,4));self.assertEqual(sub(A,A),(0,0))
  self.assertEqual(2*6-3*4,0);self.assertEqual((4,6),(2*2,2*3))
  self.assertEqual(2*4-2*4,0) # A(0,1),B(2,3),C(4,5).
 def test_standard_orthonormal_condition_for_norm_and_dot(self):
  # Coefficients (1,1) on basis e1=(1,0),e2=(1,1) describe vector (2,1).
  actual=(2,1);self.assertEqual(sum(x*x for x in actual),5);self.assertNotEqual(sum(x*x for x in actual),1*1+1*1)
  # Coefficient-wise dot product on that oblique basis would miss e1.e2=1.
  self.assertEqual(1*1+0*1,1);self.assertNotEqual(1*0+0*1,1)
 def test_dot_angle_range_and_nonzero_requirements(self):
  dot=lambda a,b:sum(x*y for x,y in zip(a,b))
  def angle(a,b):
   na,nb=math.hypot(*a),math.hypot(*b)
   if na==0 or nb==0:return None
   return math.acos(max(-1,min(1,dot(a,b)/(na*nb))))
  a=(1,math.sqrt(3));b=(2,0);self.assertAlmostEqual(dot(a,b),2);self.assertAlmostEqual(math.hypot(*a),2)
  self.assertAlmostEqual(angle(a,b),math.pi/3);self.assertAlmostEqual(angle((2,0),(3,0)),0)
  self.assertAlmostEqual(angle((2,0),(-3,0)),math.pi);self.assertAlmostEqual(angle((1,0),(0,2)),math.pi/2)
  self.assertEqual(dot((0,0),(1,2)),0);self.assertIsNone(angle((0,0),(1,2)))
  self.assertGreater(angle((1,0),(-1,1)),math.pi/2);self.assertLess(angle((1,0),(1,1)),math.pi/2)
 def test_perpendicular_parameter_and_dot_scalar_type(self):
  dot=lambda a,b:sum(x*y for x,y in zip(a,b))
  a,b=(2,1),(-2,4);self.assertEqual(dot(a,b),0);self.assertGreater(math.hypot(*a)*math.hypot(*b),0)
  self.assertEqual(dot((3,4),(1,-2)),-5);self.assertIsInstance(dot(a,b),int)
  self.assertEqual(dot(a,a),5)
  for u,v,z in [((1,2),(3,-1),(2,4)),((0,0),(-1,3),(2,1))]:
   self.assertEqual(dot(u,tuple(x+y for x,y in zip(v,z))),dot(u,v)+dot(u,z))
 def test_projection_signed_scalar_vector_length_and_residual(self):
  dot=lambda a,b:sum(F(x)*F(y) for x,y in zip(a,b))
  def projection(a,b):
   n2=dot(b,b)
   if n2==0:return None
   k=dot(a,b)/n2;v=tuple(k*x for x in b);s=float(dot(a,b))/math.sqrt(float(n2))
   return s,v,math.hypot(*v)
  self.assertEqual(projection((3,4),(1,0)),(3,(3,0),3))
  self.assertEqual(projection((1,2),(-2,0)),(-1,(1,0),1))
  self.assertEqual(projection((2,0),(1,1))[1],(1,1));self.assertIsNone(projection((1,2),(0,0)))
  self.assertEqual(projection((0,0),(2,3)),(0,(0,0),0));self.assertEqual(projection((0,4),(2,0)),(0,(0,0),0))
  for a,b in [((3,4),(1,0)),((1,2),(-2,0)),((2,0),(1,1)),((1,3),(2,-1))]:
   s,v,L=projection(a,b);self.assertAlmostEqual(abs(s),L)
   self.assertEqual(dot(tuple(F(x)-y for x,y in zip(a,v)),b),0)
   rev=projection(a,tuple(-x for x in b));self.assertAlmostEqual(rev[0],-s);self.assertEqual(rev[1],v)
   scaled=projection(a,tuple(3*x for x in b));self.assertAlmostEqual(scaled[0],s);self.assertEqual(scaled[1],v)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-vector-foundations-four-20261004/region-matrix.json').read_text())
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
