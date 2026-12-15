"""Focused original-source, ellipse definition/properties and hyperbola definition/asymptotes reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_conic_definitions import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathConicDefinitions(unittest.TestCase):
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
  self.assertEqual(len(before),216);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-AG-0008','MATH-AG-0009','MATH-AG-0010','MATH-AG-0011'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-VEC-{n:04}' in before for n in range(1,9)));self.assertIn('MATH-GEO-0001',before);self.assertTrue(all(f'MATH-GEO-{n:04}' in before for n in range(1,19)));self.assertNotIn('MATH-AG-0008',before)
  self.assertTrue(all(f'MATH-AG-{n:04}' in before for n in range(1,8)))
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-AG-0012')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[220,440,2937]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[121,242,1853]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_conic_definitions_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_ellipse_sum_conditions_and_degenerate_segment(self):
  def classify(c,total):
   if c<0:return 'invalid'
   if total<2*c:return 'empty'
   if c==0:return 'circle' if total>0 else 'point'
   if total==2*c:return 'segment'
   return 'ellipse'
  for c,total,want in [(2,6,'ellipse'),(3,10,'ellipse'),(2,4,'segment'),(2,3,'empty'),(0,4,'circle'),(0,0,'point'),(0,-1,'empty')]:self.assertEqual(classify(c,total),want)
  for x in [-4,-2,-1,0,2,3]:self.assertEqual(abs(x+2)+abs(x-2)==4,-2<=x<=2)
  for x,y in [(0,1),(1,1),(2,-1)]:self.assertGreater(math.hypot(x+2,y)+math.hypot(x-2,y),4)
 def test_ellipse_standard_equation_and_reverse_distance_identity(self):
  for a,c,vertical in [(3,2,False),(5,3,True),(2,1,False)]:
   b=math.sqrt(a*a-c*c)
   for t in [0,0.3,math.pi/2,2.6,math.pi,4.8]:
    u,v=a*math.cos(t),b*math.sin(t);x,y=(v,u) if vertical else (u,v)
    self.assertAlmostEqual(u*u/(a*a)+v*v/(b*b),1)
    left,right=math.hypot(u+c,v),math.hypot(u-c,v)
    self.assertAlmostEqual(left+right,2*a);self.assertAlmostEqual(left,a+c*u/a);self.assertAlmostEqual(right,a-c*u/a)
    self.assertGreater(a-c,0);self.assertGreaterEqual(a+c*u/a,a-c-1e-12);self.assertGreaterEqual(a-c*u/a,a-c-1e-12)
    self.assertLessEqual(abs(x),(b if vertical else a)+1e-12);self.assertLessEqual(abs(y),(a if vertical else b)+1e-12)
  self.assertEqual(3**2-2**2,5);self.assertEqual(5**2-3**2,16)
 def test_ellipse_geometry_eccentricity_and_scale(self):
  for a,b,c in [(5,3,4),(3,math.sqrt(5),2),(4,2,2*math.sqrt(3))]:
   self.assertAlmostEqual(a*a,b*b+c*c);e=c/a;self.assertGreater(e,0);self.assertLess(e,1)
   self.assertAlmostEqual(e,math.sqrt(1-b*b/(a*a)))
   for scale in [0.25,3,7]:self.assertAlmostEqual((scale*c)/(scale*a),e)
  a=8/2;e=math.sqrt(3)/2;c=e*a;self.assertAlmostEqual(a*a-c*c,4)
  self.assertIn('原题写',D['guides']['MATH-AG-0009']['examples'][1]['steps'][0]['body'])
  self.assertIn('原题未单列中心',D['guides']['MATH-AG-0009']['diagram']['nodes'][5]['detail'])
  # The frozen inverse example uses the lesson's origin-centered convention.
  # Its isolated wording also allows arbitrary horizontal center translation.
  for h in [-5,0,7]:
   x,y=h+4,0;self.assertAlmostEqual((x-h)**2/16+y*y/4,1)
   self.assertAlmostEqual(abs(x-(h-c))+abs(x-(h+c)),8)
  # Same shape may have any positive scale; circle and segment are limiting boundaries only.
  for ratio in [0.001,0.25,0.8,0.999]:
   e=math.sqrt(1-ratio*ratio);self.assertAlmostEqual(ratio*ratio+e*e,1)
  self.assertEqual(math.sqrt(1-1),0);self.assertEqual(math.sqrt(1-0),1)
 def test_hyperbola_absolute_difference_and_degenerate_rays(self):
  def classify(c,delta):
   if c<=0:return 'invalid-distinct-foci'
   if delta<0 or delta>2*c:return 'empty'
   if delta==0:return 'perpendicular-bisector'
   if delta==2*c:return 'exterior-rays'
   return 'hyperbola'
  for c,delta,want in [(5,6,'hyperbola'),(2,0,'perpendicular-bisector'),(2,4,'exterior-rays'),(2,5,'empty'),(2,-1,'empty')]:self.assertEqual(classify(c,delta),want)
  for x in [-5,-2,-1,0,1,2,5]:self.assertEqual(abs(abs(x+2)-abs(x-2))==4,abs(x)>=2)
  for y in [-3,0,2]:self.assertAlmostEqual(math.hypot(2,y)-math.hypot(-2,y),0)
  for x,y in [(0,2),(2,1),(3,-2),(-4,1)]:self.assertLess(abs(math.hypot(x+2,y)-math.hypot(x-2,y)),4)
 def test_hyperbola_equation_orientation_and_signed_branches(self):
  for a,b,vertical in [(3,4,False),(2,3,True),(1,1,False)]:
   c=math.hypot(a,b)
   for sign in [-1,1]:
    for t in [-2,-0.5,0,0.7,2]:
     u=sign*a*math.cosh(t);v=b*math.sinh(t);x,y=(v,u) if vertical else (u,v)
     dleft,dright=math.hypot(u+c,v),math.hypot(u-c,v)
     self.assertAlmostEqual(u*u/(a*a)-v*v/(b*b),1)
     self.assertAlmostEqual(dleft-dright,sign*2*a);self.assertAlmostEqual(abs(dleft-dright),2*a)
     self.assertGreaterEqual(abs(y if vertical else x),a)
   self.assertGreater(c,a)
  self.assertEqual(5**2-3**2,16);self.assertEqual(2**2+3**2,13)
 def test_hyperbola_asymptotes_nonintersection_and_approach(self):
  for a,b in [(3,4),(2,3),(1,1)]:
   for x in [-4,0,5]:
    for sign in [-1,1]:
     yh=sign*b*x/a;yv=sign*a*x/b
     self.assertAlmostEqual(x*x/(a*a)-yh*yh/(b*b),0)
     self.assertAlmostEqual(yv*yv/(a*a)-x*x/(b*b),0)
   errors=[]
   for x in [2*a,10*a,100*a]:
    y=b*math.sqrt(x*x/(a*a)-1)
    rationalized=(b/a)*a*a/(x+math.sqrt(x*x-a*a))
    self.assertAlmostEqual((b/a)*x-y,rationalized);errors.append(rationalized)
   self.assertGreater(errors[0],errors[1]);self.assertGreater(errors[1],errors[2])
   # Translation changes both line intercepts and the curve center together.
   h,k=2,-3;x=7;y=k+(b/a)*(x-h)
   self.assertAlmostEqual((x-h)**2/a**2-(y-k)**2/b**2,0)
 def test_hyperbola_eccentricity_family_scale_and_direction(self):
  for a,b in [(3,4),(2,math.sqrt(12)),(2,3),(1,1)]:
   c=math.hypot(a,b);self.assertGreater(c/a,1);self.assertAlmostEqual(c/a,math.sqrt(1+(b/a)**2))
   m=b/a;self.assertAlmostEqual(c/a,math.sqrt(1+m*m))
   mv=a/b;self.assertAlmostEqual(c/a,math.sqrt(1+1/(mv*mv)))
   for scale in [0.5,3]:self.assertAlmostEqual((scale*b)/(scale*a),m);self.assertAlmostEqual((scale*c)/(scale*a),c/a)
  # Right hand side zero gives intersecting lines; negative lambda swaps the positive term.
  for lam in [1,4,-1,-4]:
   if lam>0:a2,b2=lam,4*lam;orientation='horizontal'
   else:a2,b2=-4*lam,-lam;orientation='vertical'
   m=math.sqrt(b2/a2) if orientation=='horizontal' else math.sqrt(a2/b2)
   e=math.sqrt(1+b2/a2);self.assertAlmostEqual(m,2)
   self.assertAlmostEqual(e,math.sqrt(5) if lam>0 else math.sqrt(5)/2)
  self.assertAlmostEqual(16/(1+3),4)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-conic-definitions-four-20261004/region-matrix.json').read_text())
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
