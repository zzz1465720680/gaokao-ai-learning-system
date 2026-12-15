"""Focused original-source, sine-law, cosine-law, area and vector-foundation reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_triangle_vectors import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathTriangleVectors(unittest.TestCase):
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
  self.assertEqual(len(before),167);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-TRIG-0012','MATH-TRIG-0013','MATH-TRIG-0014','MATH-VEC-0001'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,12)))
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[171,342,2216]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[85,170,1277]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[67,134,733])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_triangle_vectors_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_sine_law_both_candidates_and_strict_angle_sum(self):
  def candidates(A,a,b):
   v=b*math.sin(math.radians(A))/a
   if v<=0 or v>1+1e-12:return []
   B=90.0 if abs(v-1)<1e-12 else math.degrees(math.asin(v))
   return [(x,180-A-x) for x in sorted({round(B,10),round(180-B,10)}) if A+x<180-1e-9]
  self.assertEqual(candidates(30,1,math.sqrt(3)),[(60,90),(120,30)])
  self.assertEqual(candidates(120,math.sqrt(3),1),[(30,30)])
  self.assertEqual(candidates(30,1,2),[(90,60)])
  self.assertEqual(candidates(30,1,3),[])
  # sin B in (0,1] is necessary but not sufficient; a supplementary candidate can leave C=0.
  self.assertEqual(candidates(30,1,1),[(30,120)])
  self.assertEqual(candidates(120,1,1),[])
  for B,C in candidates(30,1,math.sqrt(3)):
   self.assertAlmostEqual(math.sqrt(3)/math.sin(math.radians(B)),2)
   c=2*math.sin(math.radians(C));self.assertGreater(c,0);self.assertTrue(abs(1-math.sqrt(3))<c<1+math.sqrt(3))
  self.assertEqual(F(4)/F(1,2)/2,4)
 def test_cosine_law_included_angle_sign_and_root(self):
  a2=F(3)**2+F(4)**2-2*3*4*F(1,2);self.assertEqual(a2,13)
  a=math.sqrt(a2);self.assertTrue(1<a<7);self.assertGreater(a,0)
  self.assertAlmostEqual((3**2+4**2-a*a)/(2*3*4),.5)
  # An obtuse included angle contributes a positive correction only after subtracting its negative cosine.
  self.assertEqual(1+1-2*F(-1,2),3)
  self.assertEqual((F(1)+F(1)-F(3))/2,F(-1,2))
  for angle in [30,60,90,120,150]:
   A=math.radians(angle);c=math.sqrt(3**2+4**2-2*3*4*math.cos(A))
   self.assertTrue(1<c<7);self.assertAlmostEqual((3**2+4**2-c*c)/(2*3*4),math.cos(A))
 def test_triangle_existence_precedes_longest_side_classification(self):
  def kind(sides):
   b,c,a=sorted(sides)
   if b<=0 or b+c<=a:return 'invalid'
   delta=a*a-b*b-c*c
   return 'obtuse' if delta>0 else 'right' if delta==0 else 'acute'
  self.assertEqual(kind([2,3,4]),'obtuse');self.assertEqual(F(4+9-16,12),F(-1,4))
  self.assertEqual(kind([3,4,5]),'right');self.assertEqual(kind([4,5,6]),'acute')
  self.assertEqual(kind([1,2,3]),'invalid');self.assertEqual(kind([1,2,4]),'invalid')
  self.assertEqual(kind([0,2,2]),'invalid');self.assertEqual(kind([-1,3,3]),'invalid')
  self.assertLess(2**2,3**2+4**2);self.assertNotEqual(kind([2,3,4]),'acute')
  for sides in [(2,3,4),(4,3,2),(3,2,4)]:self.assertEqual(kind(sides),'obtuse')
 def test_area_inradius_circumradius_roles_and_dimensions(self):
  a,b,c=F(3),F(4),F(5);S=a*b/2;s=(a+b+c)/2;r=S/s;R=a*b*c/(4*S)
  self.assertEqual((S,s,r,R),(6,6,1,F(5,2)))
  self.assertEqual(S,r*(a+b+c)/2);self.assertNotEqual(S,r*(a+b+c))
  self.assertEqual(S,a*b*c/(4*R));self.assertEqual(R,c/2)
  # Similarity provides an independent dimensional check of all three expressions.
  for k in [F(1,2),F(2),F(3)]:
   self.assertEqual((k*a)*(k*b)/2,k*k*S)
   self.assertEqual((k*r)*(k*s),k*k*S)
   self.assertEqual((k*a)*(k*b)*(k*c)/(4*k*R),k*k*S)
 def test_area_bound_requires_attainable_included_angle(self):
  S=lambda A:15*math.sin(A)/2
  self.assertAlmostEqual(S(math.pi/2),7.5)
  for i in range(1,1000):self.assertTrue(0<S(i*math.pi/1000)<=7.5)
  # Full open (0,pi) still contains pi/2 but neither zero-area boundary.
  self.assertTrue(0<math.pi/2<math.pi);self.assertAlmostEqual(S(0),0);self.assertFalse(0<0<math.pi)
  restricted=lambda A:6*math.sin(A)
  self.assertAlmostEqual(restricted(math.pi/6),3);self.assertLess(restricted(math.pi/6),6)
  self.assertFalse(0<math.pi/2<=math.pi/6)
  self.assertAlmostEqual(math.sqrt(3**2+5**2-2*3*5*math.cos(math.pi/2)),math.sqrt(34))
  self.assertTrue(abs(5-3)<math.sqrt(34)<5+3)
 def test_vector_paths_subtraction_and_free_translation(self):
  add=lambda u,v:tuple(x+y for x,y in zip(u,v));sub=lambda u,v:tuple(x-y for x,y in zip(u,v));neg=lambda u:tuple(-x for x in u)
  A=(1,2);a=(3,1);b=(-1,4);B=add(A,a);D=add(A,b);C=add(B,b)
  self.assertEqual(sub(D,B),sub(b,a));self.assertEqual(sub(D,B),add(neg(a),b))
  self.assertEqual(add(sub(A,B),sub(D,A)),sub(D,B))
  self.assertEqual(sub(C,B),b);self.assertEqual(sub(C,D),a)
  self.assertEqual(sub(sub(B,A),sub(C,A)),sub(B,C))
  for u,v in [(A,B),(B,C),(C,D),(D,A)]:
   t=(5,-7);self.assertEqual(sub(add(v,t),add(u,t)),sub(v,u))
  self.assertNotEqual(sub(D,B),sub(B,D))
 def test_vector_scalar_direction_norm_and_zero_boundary(self):
  a=(3,0);scaled=(-6,0);self.assertEqual(math.hypot(*scaled),6)
  self.assertEqual(sum(u*v for u,v in zip(a,scaled)),-18)
  for lam in [-3,-2,0,F(1,2),2]:self.assertEqual(math.hypot(*(lam*x for x in a)),abs(lam)*3)
  self.assertEqual(math.hypot(0,0),0);self.assertEqual(tuple(0*x for x in a),(0,0))
  # Equal norms do not imply equal vectors; the sum-of-norms bound is not an identity.
  self.assertEqual(math.hypot(3,0),math.hypot(-3,0));self.assertNotEqual((3,0),(-3,0))
  self.assertLess(math.hypot(3,4),math.hypot(3,0)+math.hypot(0,4))
  self.assertEqual(math.hypot(3+6,0),math.hypot(3,0)+math.hypot(6,0))
  self.assertEqual(math.hypot(3+0,0),math.hypot(3,0)+math.hypot(0,0))
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-triangle-vectors-four-20261004/region-matrix.json').read_text())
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
