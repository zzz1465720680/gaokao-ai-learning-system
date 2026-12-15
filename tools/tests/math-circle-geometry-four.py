"""Focused original-source, symmetry, circle-equation, line-circle and circle-circle reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_circle_geometry import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathCircleGeometry(unittest.TestCase):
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
  self.assertEqual(len(before),212);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-AG-0004','MATH-AG-0005','MATH-AG-0006','MATH-AG-0007'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-VEC-{n:04}' in before for n in range(1,9)));self.assertIn('MATH-GEO-0001',before);self.assertTrue(all(f'MATH-GEO-{n:04}' in before for n in range(1,19)));self.assertNotIn('MATH-AG-0004',before)
  self.assertTrue(all(f'MATH-AG-{n:04}' in before for n in range(1,4)))
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-AG-0008')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[216,432,2873]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[117,234,1789]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_circle_geometry_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_line_reflection_foot_midpoint_involution_and_scale(self):
  def reflect(P,line):
   x,y=P;A,B,C=line;q=A*A+B*B
   if not q:raise ValueError('genuine line required')
   t=F(A*x+B*y+C,q);H=(x-t*A,y-t*B);return (2*H[0]-x,2*H[1]-y),H
  R,H=reflect((2,1),(1,1,-1));self.assertEqual(R,(0,-1));self.assertEqual(H,(1,0))
  for P,line in [((2,1),(1,1,-1)),((3,4),(1,0,-1)),((2,3),(0,1,-2)),((1,0),(1,1,-1))]:
   R,H=reflect(P,line);A,B,C=line
   self.assertEqual(reflect(R,line)[0],P);self.assertEqual(A*H[0]+B*H[1]+C,0)
   self.assertEqual(tuple(F(a+b,2) for a,b in zip(P,R)),H)
   self.assertEqual((R[0]-P[0])*(-B)+(R[1]-P[1])*A,0)
   self.assertEqual(A*R[0]+B*R[1]+C,-(A*P[0]+B*P[1]+C))
   for k in [-3,2]:self.assertEqual(reflect(P,tuple(k*z for z in line)),(R,H))
  self.assertEqual(reflect((1,0),(1,1,-1))[0],(1,0))
  with self.assertRaises(ValueError):reflect((1,1),(0,0,2))
 def test_center_reflection_and_equidistance_locus(self):
  reflect=lambda P,C:tuple(2*c-p for p,c in zip(P,C))
  self.assertEqual(reflect((3,-2),(1,1)),(-1,4))
  for P,C in [((3,-2),(1,1)),((1,1),(1,1)),((-2,4),(0,0))]:
   R=reflect(P,C);self.assertEqual(reflect(R,C),P);self.assertEqual(tuple(F(a+b,2) for a,b in zip(P,R)),C)
  # The squared-distance difference is affine, and vanishes identically iff A=B.
  for A,B in [((0,0),(2,0)),((-1,2),(3,4)),((1,1),(1,1))]:
   coeff=(2*(B[0]-A[0]),2*(B[1]-A[1]),A[0]**2+A[1]**2-B[0]**2-B[1]**2)
   self.assertEqual(coeff[:2]==(0,0),A==B)
   for P in [(0,0),(1,2),(-3,5)]:
    diff=sum((p-a)**2-(p-b)**2 for p,a,b in zip(P,A,B))
    self.assertEqual(diff,coeff[0]*P[0]+coeff[1]*P[1]+coeff[2])
 def test_circle_completion_normalization_and_degeneracy(self):
  def circle(a,D,E,F0):
   if a==0:return 'not-quadratic',None,None
   D,E,F0=F(D,a),F(E,a),F(F0,a);C=(-D/2,-E/2);r2=(D*D+E*E)/4-F0
   return 'circle' if r2>0 else 'point' if r2==0 else 'empty',C,r2
  self.assertEqual(circle(1,-4,6,-3),('circle',(2,-3),16))
  for scale in [-5,1,3]:self.assertEqual(circle(scale,-4*scale,6*scale,-3*scale),('circle',(2,-3),16))
  for m in [-1,4,5,6]:self.assertEqual(circle(1,-2,4,m),('circle' if m<5 else 'point' if m==5 else 'empty',(1,-2),5-m))
  self.assertEqual(circle(0,2,4,1)[0],'not-quadratic')
  # Unequal x²,y² coefficients or a nonzero xy coefficient cannot use the circle formula.
  eligible=lambda a,b,c:a==c and a!=0 and b==0
  self.assertTrue(eligible(-3,0,-3));self.assertFalse(eligible(1,0,2));self.assertFalse(eligible(1,1,1));self.assertFalse(eligible(0,0,0))
 def test_line_circle_distance_chord_and_discriminant(self):
  # Parametrize every genuine line with a foot plus t times a unit direction.
  def line_circle(C,r,line):
   A,B,E=line;q=A*A+B*B
   if not q or r<=0:raise ValueError('genuine line and circle required')
   d2=F((A*C[0]+B*C[1]+E)**2,q)
   return d2,4*(r*r-d2)
  d2,L2=line_circle((0,0),5,(3,4,-15));self.assertEqual(d2,9);self.assertEqual(L2,64)
  for x in [0,3,5,6]:
   d2,L2=line_circle((0,0),5,(1,0,-x));self.assertEqual(L2,4*(25-x*x))
   self.assertEqual((L2>0)-(L2<0),(25-d2>0)-(25-d2<0))
  # y=kx+b in origin circle gives A=1+k² >0 and Δ=4[(1+k²)r²-b²].
  for k,b,r in [(0,5,5),(2,3,5),(-3,20,5),(1,0,2)]:
   A=1+k*k;B=2*k*b;C=b*b-r*r;delta=B*B-4*A*C
   d2,L2=line_circle((0,0),r,(k,-1,b));self.assertEqual(delta,A*L2)
  for C,r,line in [((0,0),0,(1,0,0)),((0,0),1,(0,0,2))]:
   with self.assertRaises(ValueError):line_circle(C,r,line)
 def test_circle_tangent_normal_and_external_counts(self):
  # At T on the circle, tangent normal is T-C. The tangent foot must equal T.
  C=(0,0);T=(3,4);r=5;n=tuple(t-c for t,c in zip(T,C));self.assertEqual(sum(v*v for v in n),r*r)
  for t in [-2,0,3]:
   X=(3-4*t,4+3*t);self.assertEqual(3*X[0]+4*X[1],25);self.assertEqual(sum(z*z for z in X),25+25*t*t)
  for P in [(0,0),(3,4),(6,0)]:
   power=sum((p-c)**2 for p,c in zip(P,C))-r*r
   self.assertEqual(0 if power<0 else 1 if power==0 else 2,{(0,0):0,(3,4):1,(6,0):2}[P])
  # From (2,0) to unit circle, slopes ±1/√3; vertical x=2 is not tangent.
  for sign in [-1,1]:
   k=sign/math.sqrt(3);self.assertAlmostEqual(abs(2*k)/math.sqrt(k*k+1),1)
  self.assertGreater(2,1)
 def test_two_circles_all_position_boundaries(self):
  def position(r,s,d):
   if r<=0 or s<=0 or d<0:raise ValueError('positive radii and nonnegative distance required')
   if d==0:return 'coincident' if r==s else 'concentric-disjoint'
   if d>r+s:return 'outside'
   if d==r+s:return 'external-tangent'
   if d>abs(r-s):return 'two-points'
   if d==abs(r-s):return 'internal-tangent'
   return 'inside'
  for r,s,d,want in [(2,5,8,'outside'),(2,5,7,'external-tangent'),(2,5,4,'two-points'),(2,5,3,'internal-tangent'),(2,5,1,'inside'),(2,5,0,'concentric-disjoint'),(5,5,0,'coincident'),(5,5,6,'two-points')]:self.assertEqual(position(r,s,d),want)
  with self.assertRaises(ValueError):position(0,1,1)
 def test_radical_axis_chord_and_no_real_chord(self):
  # First center (0,0), second (d,0); subtract only normalized circle equations.
  def chord(r,s,d):
   if d==0:raise ValueError('concentric case requires separate treatment')
   x=F(d*d+r*r-s*s,2*d);return x,r*r-x*x
  self.assertEqual(chord(5,5,6),(3,16))
  for y in [-4,4]:self.assertEqual(3**2+y*y,25);self.assertEqual((3-6)**2+y*y,25)
  self.assertEqual(chord(2,5,3),(-2,0));self.assertEqual(chord(2,5,7),(2,0))
  self.assertLess(chord(1,1,3)[1],0)
  for r,s,d in [(5,5,6),(2,5,3),(2,5,7),(1,1,3),(2,5,1)]:
   x,h2=chord(r,s,d);self.assertEqual(4*d*d*h2,((r+s)**2-d*d)*(d*d-(r-s)**2))
  with self.assertRaises(ValueError):chord(5,5,0)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-circle-geometry-four-20261004/region-matrix.json').read_text())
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
