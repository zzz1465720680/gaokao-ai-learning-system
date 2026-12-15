"""Focused original-source, double-angle, auxiliary-angle, sinusoid and equation reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_trig_transformations import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathTrigTransformations(unittest.TestCase):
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
  self.assertEqual(len(before),163);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-TRIG-0008','MATH-TRIG-0009','MATH-TRIG-0010','MATH-TRIG-0011'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,8)))
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[167,334,2152]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[81,162,1213]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[67,134,733])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_trig_transformations_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_half_angle_range_sign_and_rational_identity(self):
  x=math.acos(-3/5);self.assertTrue(math.pi/2<x<math.pi);self.assertTrue(math.pi/4<x/2<math.pi/2)
  self.assertEqual((1+F(-3,5))/2,F(1,5));self.assertAlmostEqual(math.cos(x/2),math.sqrt(5)/5)
  self.assertNotAlmostEqual(math.cos(x/2),-math.sqrt(5)/5)
  x=2*math.pi+math.acos(1/3);self.assertTrue(2*math.pi<x<3*math.pi);self.assertTrue(math.pi<x/2<3*math.pi/2)
  self.assertAlmostEqual(math.sin(x/2),-math.sqrt(3)/3)
  # An angle's representative modulo 2pi cannot replace its half-angle range.
  self.assertAlmostEqual(math.sin((x-2*math.pi)/2),math.sqrt(3)/3)
 def test_double_angle_reduction_range_and_attainment(self):
  for x in [-8,-math.pi,-.3,0,.2,math.pi/4,math.pi/2,4]:
   self.assertAlmostEqual(math.sin(2*x),2*math.sin(x)*math.cos(x))
   self.assertAlmostEqual(math.cos(2*x),1-2*math.sin(x)**2);self.assertAlmostEqual(math.cos(2*x),2*math.cos(x)**2-1)
   y=3*math.sin(x)**2+math.cos(x)**2
   self.assertAlmostEqual(y,1+2*math.sin(x)**2);self.assertAlmostEqual(y,2-math.cos(2*x));self.assertTrue(1-1e-12<=y<=3+1e-12)
  for k in range(-3,4):
   self.assertAlmostEqual(2-math.cos(2*k*math.pi),1);self.assertAlmostEqual(2-math.cos(2*(math.pi/2+k*math.pi)),3)
  self.assertEqual(1-2*F(9,25),F(7,25));self.assertAlmostEqual(1-2*math.sin(math.pi/8)**2,math.sqrt(2)/2)
 def test_auxiliary_coefficients_quadrants_and_full_range(self):
  for A,B in [(3,4),(1,1),(math.sqrt(3),1),(2,-2),(-3,4),(-3,-4),(0,-1)]:
   R=math.hypot(A,B);phase=math.atan2(B,A)
   self.assertAlmostEqual(math.cos(phase),A/R);self.assertAlmostEqual(math.sin(phase),B/R)
   for x in [-2,-.7,0,.2,1,5]:self.assertAlmostEqual(A*math.sin(x)+B*math.cos(x),R*math.sin(x+phase))
   x=math.pi/2-phase;self.assertAlmostEqual(A*math.sin(x)+B*math.cos(x),R)
  self.assertEqual(F(3)*F(3,5)+F(4)*F(4,5),5)
  self.assertEqual(F(3,5)**2+F(4,5)**2,1)
  # Identity zero has both coefficients zero, not merely A+B=0.
  self.assertNotEqual(2*math.sin(0)-2*math.cos(0),0)
 def test_auxiliary_restricted_interval_checks_actual_extrema(self):
  left,right=math.pi/4,5*math.pi/12;self.assertLess(right,math.pi/2)
  xs=[i*math.pi/600 for i in range(101)];ys=[math.sin(x)+math.cos(x) for x in xs]
  self.assertTrue(all(ys[i]<ys[i+1] for i in range(100)));self.assertAlmostEqual(max(ys),(1+math.sqrt(3))/2)
  self.assertLess(max(ys),math.sqrt(2));self.assertAlmostEqual(min(ys),1)
  self.assertAlmostEqual(math.sin(math.pi/4)+math.cos(math.pi/4),math.sqrt(2));self.assertFalse(0<=math.pi/4<=math.pi/6)
  self.assertEqual((0+F(1,6))+F(1,4),F(5,12))
 def test_sinusoid_parameters_period_shift_and_nonuniqueness(self):
  top,bottom,T=3,-1,math.pi;A=(top-bottom)/2;b=(top+bottom)/2;omega=2*math.pi/T
  self.assertEqual((A,b,omega),(2,1,2));self.assertAlmostEqual(b+A,top);self.assertAlmostEqual(b-A,bottom)
  for x in [-1,0,.3,2]:
   self.assertAlmostEqual(2*math.sin(2*x-math.pi/3),2*math.sin(2*(x-math.pi/6)))
   self.assertAlmostEqual(2*math.sin(2*(x+math.pi)-math.pi/3),2*math.sin(2*x-math.pi/3))
  self.assertAlmostEqual(2*math.sin(-math.pi/3),-math.sqrt(3))
  # Peaks fix A,b,omega but leave phase free when no peak coordinate is supplied.
  for phase in [0,.4,math.pi/3]:
   peak=(math.pi/2-phase)/2;self.assertAlmostEqual(2*math.sin(2*peak+phase)+1,3)
   self.assertAlmostEqual(2*math.sin(2*(peak+math.pi)+phase)+1,3)
  self.assertAlmostEqual(2*math.sin(2*(math.pi/6)-math.pi/3),0)
 def test_midline_direction_degeneracy_and_shift_scale(self):
  # Midline crossings and zeros are different when b is nonzero.
  self.assertEqual(2*math.sin(0)+1,1);self.assertNotEqual(2*math.sin(0)+1,0)
  eps=1e-5;self.assertLess(math.sin(-eps),0);self.assertGreater(math.sin(eps),0)
  self.assertGreater(math.sin(math.pi-eps),0);self.assertLess(math.sin(math.pi+eps),0)
  for x in [-1,0,1,2]:
   self.assertEqual(0*math.sin(4*x+.3)+2,2);self.assertAlmostEqual(2*math.sin(0*x+.3)+1,2*math.sin(.3)+1)
  # Constant functions have every positive period, so no least positive one.
  self.assertGreater(1/2,0);self.assertLess(1/2,1)
  self.assertAlmostEqual(2*math.sin(2*(math.pi/6)-math.pi/3),0)
  self.assertNotAlmostEqual(2*math.sin(2*(math.pi/3)-math.pi/3),0)
 def test_trig_equations_branches_and_original_endpoints(self):
  roots=[math.pi/12,5*math.pi/12]
  for x in roots:self.assertTrue(0<=x<math.pi);self.assertAlmostEqual(math.sin(2*x),.5)
  found=[]
  for k in range(-2,3):
   for angle in [math.pi/6+2*k*math.pi,5*math.pi/6+2*k*math.pi]:
    x=angle/2
    if 0<=x<math.pi:found.append(x)
  self.assertEqual(found,roots)
  for i in range(721):
   x=i*math.pi/360
   expected=(0<=x<=math.pi/3+1e-12 or 5*math.pi/3-1e-12<=x<2*math.pi)
   actual=0<=x<2*math.pi and math.cos(x)>=.5-1e-12
   self.assertEqual(actual,expected)
  self.assertAlmostEqual(math.cos(2*math.pi),1);self.assertFalse(0<=2*math.pi<2*math.pi)
  self.assertAlmostEqual(math.sin(math.pi/3+math.pi/6),1)
  for k in range(-3,4):self.assertAlmostEqual(math.cos(math.pi/2+k*math.pi),0)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-trig-transformations-four-20261004/region-matrix.json').read_text())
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
