"""Focused original-source, parabola definition, chord length, focal radii and midpoint chords reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_parabola_chords import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathParabolaChords(unittest.TestCase):
 def test_original_source_and_guide_structure(self):
  m=data('js/data/math.js');validate(m);self.assertEqual([len(m['cards']),len(m['questions'])],[162,810])
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  for kid,g in D['guides'].items():
   self.assertEqual(len(g['concept_review']),8);self.assertEqual(len(g['diagram']['nodes']),8);self.assertFalse(g['human_reviewed'])
   self.assertTrue(all(len(section['body'])>45 for section in g['concept_review']))
   self.assertTrue(all(len(node['detail'])>30 for node in g['diagram']['nodes']))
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
  self.assertEqual(len(before),220);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],['MATH-AG-0012','MATH-AG-0013','MATH-AG-0015','MATH-AG-0016']);self.assertIn('MATH-AG-0014',before)
  self.assertEqual(list(KIDS),['MATH-AG-0012','MATH-AG-0015','MATH-AG-0013','MATH-AG-0016'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-VEC-{n:04}' in before for n in range(1,9)));self.assertIn('MATH-GEO-0001',before);self.assertTrue(all(f'MATH-GEO-{n:04}' in before for n in range(1,19)));self.assertNotIn('MATH-AG-0012',before)
  self.assertTrue(all(f'MATH-AG-{n:04}' in before for n in range(1,12)))
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-AG-0017')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[224,448,3001]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[125,250,1917]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_parabola_chords_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_parabola_four_forms_focus_directrix_and_range(self):
  for p in [0.5,2,4,6]:
   for vertical in [False,True]:
    for sign in [-1,1]:
     for transverse in [-5,-1,0,2,7]:
      axial=sign*transverse**2/(2*p)
      x,y=(transverse,axial) if vertical else (axial,transverse)
      fx,fy=(0,sign*p/2) if vertical else (sign*p/2,0)
      self.assertAlmostEqual(math.hypot(x-fx,y-fy),abs(axial+sign*p/2))
      self.assertGreaterEqual(sign*axial,0)
      self.assertAlmostEqual(math.hypot(x-fx,y-fy),sign*axial+p/2)
  self.assertEqual((8/2)/2,2);self.assertEqual(-2*6,-12)
  self.assertAlmostEqual(math.hypot(3-2,2*math.sqrt(6)),5)
  # Focus on directrix y=0 gives x=0, a line, not a true parabola.
  for x,y in [(0,-4),(0,0),(0,7),(2,0),(-3,4)]:self.assertEqual(math.isclose(math.hypot(x,y),abs(y)),x==0)
 def test_focus_distance_feasibility_and_two_original_examples(self):
  p=4
  for d,count in [(1,0),(2,1),(5,2)]:
   x=d-p/2
   actual=0 if x<0 else 1 if x==0 else 2
   self.assertEqual(actual,count)
   if count:
    ys=[0] if count==1 else [-math.sqrt(2*p*x),math.sqrt(2*p*x)]
    for y in ys:self.assertAlmostEqual(math.hypot(x-p/2,y),d)
  for x in [-8,-3,0,2,7]:
   y=-x*x/12
   self.assertAlmostEqual(math.hypot(x,y+3),abs(y-3));self.assertLessEqual(y,0)
 def test_chord_root_difference_metric_and_absolute_coefficient(self):
  for A,B,C,k in [(5,0,-4,1),(1,-2,-3,2),(-2,0,4.5,1),(3,-6,-9,0)]:
   delta=B*B-4*A*C;self.assertGreater(delta,0)
   x1=(-B-math.sqrt(delta))/(2*A);x2=(-B+math.sqrt(delta))/(2*A)
   D=abs(x1-x2);self.assertAlmostEqual(D,math.sqrt(delta)/abs(A))
   self.assertAlmostEqual(D*D,(-B/A)**2-4*C/A)
   self.assertAlmostEqual(math.hypot(x1-x2,k*(x1-x2)),math.sqrt(1+k*k)*D)
  self.assertAlmostEqual(math.sqrt(2)*4/math.sqrt(5),4*math.sqrt(10)/5)
  self.assertAlmostEqual(math.sqrt(5)*math.sqrt(2**2-4*(-3)),4*math.sqrt(5))
  self.assertAlmostEqual(2*math.sqrt(1-1/4),math.sqrt(3))
  self.assertAlmostEqual(math.sqrt(5)*2/math.sqrt(5),2)
 def test_degree_discriminant_and_vertical_boundary_branches(self):
  def roots(A,B,C):
   if A==0:return ('one-linear' if B!=0 else 'all' if C==0 else 'none')
   d=B*B-4*A*C
   return 'two' if d>0 else 'one-double' if d==0 else 'none'
  for args,want in [((1,0,-1),'two'),((1,-2,1),'one-double'),((1,0,1),'none'),((0,2,3),'one-linear'),((0,0,0),'all'),((0,0,1),'none')]:self.assertEqual(roots(*args),want)
  for b in [-2,0,3]:
   if b:
    x=-(1+b*b)/(2*b);y=x+b;self.assertAlmostEqual(x*x-y*y,1)
   else:self.assertEqual(roots(0,0,-1),'none')
  for h,expected in [(-3,0),(-2,1),(0,2),(1,2),(2,1),(3,0)]:
   value=1-h*h/4;count=2 if value>0 else 1 if value==0 else 0;self.assertEqual(count,expected)
 def test_ellipse_focal_radii_and_underdetermined_focal_distance(self):
  for a,b in [(5,4),(4,math.sqrt(12)),(3,math.sqrt(5))]:
   c=math.sqrt(a*a-b*b);e=c/a
   for t in [0,0.5,math.pi/2,2.4,math.pi]:
    x,y=a*math.cos(t),b*math.sin(t)
    self.assertAlmostEqual(math.hypot(x+c,y),a+e*x);self.assertAlmostEqual(math.hypot(x-c,y),a-e*x)
  self.assertEqual(F(5)+F(3,5)*2,F(31,5));self.assertEqual(F(5)-F(3,5)*2,F(19,5))
  # Radii 8 and 2 give a=5 but c varies from 3 (a vertex) up to, not including, 5.
  for c in [3,3.5,4,4.9]:
   a=5;b=math.sqrt(a*a-c*c);x=15/c;y=b*math.sqrt(max(0,1-x*x/(a*a)))
   self.assertAlmostEqual(math.hypot(x+c,y),8);self.assertAlmostEqual(math.hypot(x-c,y),2)
 def test_focal_chord_two_finite_points_focus_between_and_axis_exception(self):
  for p in [1,2,4]:
   # x=m*y+p/2 covers vertical chords (m=0) and all non-axis focal lines.
   for m in [-3,-1,0,0.5,2]:
    D=4*p*p*(m*m+1);y1=p*m-math.sqrt(D)/2;y2=p*m+math.sqrt(D)/2
    x1=m*y1+p/2;x2=m*y2+p/2
    self.assertLess(y1,0);self.assertGreater(y2,0);self.assertAlmostEqual(y1*y2,-p*p)
    self.assertAlmostEqual(y1*y1,2*p*x1);self.assertAlmostEqual(y2*y2,2*p*x2)
    length=math.hypot(x1-x2,y1-y2)
    self.assertAlmostEqual(length,x1+x2+p);self.assertAlmostEqual(length,2*p*(1+m*m))
  # Original y=x-1, y²=4x has roots 3±2sqrt2, straddling focus x=1.
  x1,x2=3-2*math.sqrt(2),3+2*math.sqrt(2)
  self.assertLess(x1,1);self.assertGreater(x2,1);self.assertAlmostEqual(math.sqrt(2)*(x2-x1),8)
  self.assertEqual(0**2,4*0) # y=0 supplies only vertex, not two endpoints.
 def test_ellipse_midpoint_condition_converse_and_center(self):
  a,b=2,1
  self.assertEqual((-78)**2-4*13*153,-1872);self.assertEqual(F(3*3,4)+1,F(13,4))
  for x,y in [(0,1),(2,0)]:self.assertEqual(F(x*x,4)+y*y,1);self.assertEqual(y,1-F(x,2))
  self.assertEqual((F(0+2,2),F(1+0,2)),(1,F(1,2)))
  for x0,y0 in [(1,0.5),(0.5,0.5),(1,0),(0,0.5),(-0.6,0.2)]:
   h=x0*x0/(a*a)+y0*y0/(b*b);self.assertLess(h,1)
   dx,dy=y0/(b*b),-x0/(a*a)
   denom=dx*dx/(a*a)+dy*dy/(b*b);t=math.sqrt((1-h)/denom)
   ends=[(x0+q*t*dx,y0+q*t*dy) for q in [-1,1]]
   self.assertNotEqual(ends[0],ends[1])
   for x,y in ends:self.assertAlmostEqual(x*x/(a*a)+y*y/(b*b),1)
   self.assertAlmostEqual((ends[0][0]+ends[1][0])/2,x0);self.assertAlmostEqual((ends[0][1]+ends[1][1])/2,y0)
  for theta in [0,0.3,1,math.pi/2]:
   dx,dy=math.cos(theta),math.sin(theta);t=1/math.sqrt(dx*dx/(a*a)+dy*dy/(b*b))
   self.assertAlmostEqual((t*dx)**2/(a*a)+(t*dy)**2/(b*b),1)
  for h,nondegenerate in [(0.5,True),(1,False),(1.1,False)]:self.assertEqual(1-h>0,nondegenerate)
 def test_parabola_midpoint_condition_existence_and_vertical(self):
  for p in [1,2,4]:
   for y0 in [-3,0,2]:
    for spread in [0,1,3]:
     x0=(y0*y0+spread*spread)/(2*p)
     ys=[y0-spread,y0+spread];xs=[y*y/(2*p) for y in ys]
     self.assertAlmostEqual(sum(xs)/2,x0);self.assertAlmostEqual(sum(ys)/2,y0)
     self.assertAlmostEqual(2*p*x0-y0*y0,spread*spread)
     if spread and y0:self.assertAlmostEqual((ys[1]-ys[0])/(xs[1]-xs[0]),p/y0)
     if spread and not y0:self.assertAlmostEqual(xs[0],xs[1]);self.assertNotEqual(ys[0],ys[1])
     if not spread:self.assertEqual((xs[0],ys[0]),(xs[1],ys[1]))
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-parabola-chords-four-20261004/region-matrix.json').read_text())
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
