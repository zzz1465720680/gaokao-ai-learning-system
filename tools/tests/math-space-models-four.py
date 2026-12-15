"""Focused original-source, sphere, volume, folding and unfolded-surface reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_space_models import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathSpaceModels(unittest.TestCase):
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
  self.assertEqual(len(before),204);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-GEO-0014','MATH-GEO-0015','MATH-GEO-0016','MATH-GEO-0017'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-VEC-{n:04}' in before for n in range(1,9)));self.assertIn('MATH-GEO-0001',before);self.assertTrue(all(f'MATH-GEO-{n:04}' in before for n in range(1,14)));self.assertNotIn('MATH-GEO-0014',before)
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-GEO-0018')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[208,416,2745]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[109,218,1661]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_space_models_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_sphere_section_projection_and_all_boundaries(self):
  # Orthogonal center projection makes every section radius perpendicular to OH.
  R,d=F(5),F(3);r2=R*R-d*d;self.assertEqual(r2,16)
  for H,P in [((0,0,3),(4,0,3)),((0,0,3),(0,-4,3))]:
   self.assertEqual(sum(x*x for x in P),25)
   self.assertEqual(sum(x*(y-x) for x,y in zip(H,P)),0)
   self.assertEqual(sum((y-x)**2 for x,y in zip(H,P)),16)
  self.assertEqual(25-9,16);self.assertEqual(math.sqrt(25-9),4)
  def section(radius,distance):
   if radius<=0 or distance<0:raise ValueError('positive radius, nonnegative distance required')
   return 'circle' if distance<radius else 'point' if distance==radius else 'empty'
  self.assertEqual(section(5,0),'circle');self.assertEqual(section(5,5),'point');self.assertEqual(section(2,3),'empty')
  self.assertEqual(5*5-0*0,5*5)
  with self.assertRaises(ValueError):section(0,0)
  with self.assertRaises(ValueError):section(5,-3)
 def test_box_circumsphere_and_six_face_insphere(self):
  from itertools import product
  a,b,c=F(2),F(3),F(6);center=(a/2,b/2,c/2)
  distances={sum((x-o)**2 for x,o in zip(v,center)) for v in product((0,a),(0,b),(0,c))}
  self.assertEqual(distances,{F(49,4)});self.assertEqual(4*F(49,4),49)
  # Equidistance to every opposing face fixes center and radius simultaneously.
  self.assertEqual(center,(1,F(3,2),3));self.assertEqual(len(set(center)),3)
  self.assertFalse(a==b==c);self.assertEqual(F(2,2),1)
  side=4;R=side*math.sqrt(3)/2
  self.assertAlmostEqual(4*R**3/3,32*math.sqrt(3))
  self.assertAlmostEqual(4*3**3/3,36)
 def test_volume_selects_matching_base_and_perpendicular_height(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v))
  OA,OB,OC=(3,0,0),(0,4,0),(0,0,6)
  self.assertEqual([dot(OA,OB),dot(OA,OC),dot(OB,OC)],[0,0,0])
  bases=[(F(3*4,2),6),(F(3*6,2),4),(F(4*6,2),3)]
  self.assertEqual([S*h/3 for S,h in bases],[12,12,12])
  self.assertEqual(F(3*10,6),5);self.assertEqual(F(4*6,8),3)
  # Plane ABC: x/3+y/4+z/6=1, normal (4,3,2). Base area sqrt(261), height 12/sqrt(29).
  cross=(24,18,12);area=math.sqrt(sum(x*x for x in cross))/2;height=12/math.sqrt(29)
  self.assertAlmostEqual(area*height/3,12)
  self.assertEqual(F(9*4,3),12)
 def test_same_base_similarity_and_unsigned_distance(self):
  self.assertEqual(F(2,5),F(6*2,3)/F(6*5,3))
  self.assertEqual(F(3,4),F(3*7,3)/F(4*7,3))
  k=F(2,3);self.assertEqual(k*k,F(4,9));self.assertEqual(k**3,F(8,27))
  self.assertEqual(F(1,2)**3,F(1,8));self.assertEqual(1-F(1,2)**3,F(7,8))
  for t in [F(-2),F(-1,2),F(0),F(3)]:
   self.assertGreaterEqual(abs(t),0);self.assertEqual(F(6,3)*abs(t),abs(F(6,3)*t))
  self.assertEqual(abs(-2),abs(2));self.assertEqual(F(6,3)*abs(0),0)
  # Parallel cut scale is measured from the same apex, not upward from the base.
  self.assertEqual((1-F(1,3))**3,F(8,27))
 def test_folding_rotation_and_unique_original_solution(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v))
  for theta in [0,math.pi/6,math.pi/2,3*math.pi/4,math.pi]:
   P=(0,math.cos(theta),math.sin(theta));self.assertAlmostEqual(dot(P,P),1)
   self.assertAlmostEqual(dot(P,(-1,1,1)),math.cos(theta)+math.sin(theta))
   self.assertAlmostEqual(math.cos(theta)+math.sin(theta),math.sqrt(2)*math.sin(theta+math.pi/4))
  roots=[k*math.pi-math.pi/4 for k in range(-2,4) if 0<k*math.pi-math.pi/4<math.pi]
  self.assertEqual(roots,[3*math.pi/4]);self.assertAlmostEqual(math.cos(roots[0])+math.sin(roots[0]),0)
  self.assertAlmostEqual(math.sin(math.pi/2),1);self.assertAlmostEqual(dot((0,0,1),(1,1,0)),0)
  # A cross-face relation changes; rotation is not a rigid motion of the fixed point Q.
  f=lambda t:math.cos(t)+math.sin(t)
  self.assertNotAlmostEqual(f(0),f(3*math.pi/4))
 def test_moving_point_open_segment_and_nondegeneracy(self):
  dot=lambda u,v:sum(x*y for x,y in zip(u,v))
  for t in [F(0),F(1,4),F(1,2),F(1),F(2)]:
   u=(1,t,-1);self.assertEqual(dot(u,(-1,1,0)),t-1);self.assertGreater(dot(u,u),0)
  root=F(1);self.assertFalse(0<root<1);self.assertTrue(0<=root<=1)
  self.assertFalse(0<=F(-1,2)<=1);self.assertFalse(0<=F(2)<=1)
  # Distinct endpoints are needed before identifying the affine parameter with a position.
  A,B=(1,2,3),(1,2,3);self.assertEqual(tuple(b-a for a,b in zip(A,B)),(0,0,0))
  self.assertAlmostEqual(math.sin(0),0);self.assertAlmostEqual(math.sin(math.pi),0)
 def test_surface_motherline_and_legal_cone_path_global_minimum(self):
  r,h=3,4;ell=math.hypot(r,h);self.assertEqual(ell,5)
  self.assertEqual(r*ell+r*r,24);self.assertNotEqual(r*h+r*r,24)
  self.assertEqual(2*2*5+2*2**2,28);self.assertEqual(6+6-2,10)
  self.assertAlmostEqual(math.sqrt(5+(3-1)**2),3);self.assertEqual((1+3)*3,12)
  self.assertEqual(4*(2*math.sqrt(3+1)/2),8)
  r,ell=3,6;alpha=2*math.pi*r/ell;delta=math.pi*r/ell
  self.assertAlmostEqual(alpha,math.pi);self.assertAlmostEqual(delta,math.pi/2)
  length=math.sqrt(ell**2+ell**2-2*ell**2*math.cos(delta));self.assertAlmostEqual(length,6*math.sqrt(2))
  # Convex quarter disk contains the chord (6(1-t),6t); it never reaches the apex.
  for t in [0,.1,.25,.5,.9,1]:
   x,y=6*(1-t),6*t;self.assertGreaterEqual(x,0);self.assertGreaterEqual(y,0)
   self.assertLessEqual(x*x+y*y,36);self.assertGreaterEqual(x*x+y*y,18)
  self.assertLess(length,2*ell)
  # Surface angle differences lift to odd multiples of pi/2. Extra winding has abs angle >=3pi/2.
  for k in range(-3,4):
   lifted=(2*k+1)*math.pi/2
   if k not in (-1,0):self.assertGreaterEqual(abs(lifted),3*math.pi/2)
  # Such a continuous path crosses the opposite ray: endpoint triangle lower bound >= 2 ell.
  for rho in [0,.1,1,3,6]:self.assertGreaterEqual(ell+rho+abs(ell-rho),2*ell)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-space-models-four-20261004/region-matrix.json').read_text())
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
