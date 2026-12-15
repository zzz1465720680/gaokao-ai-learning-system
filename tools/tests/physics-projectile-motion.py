"""Bounded River/rope/projectile/boundary checks.
These deterministic calculations and contracts are not a full-curriculum audit.
"""
from pathlib import Path
from fractions import Fraction as Q
import json,re,sys,math,unittest,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content.physics_projectile_motion import B,D,F as FIGURES,A,KIDS,counts,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
class ProjectileMotion(unittest.TestCase):
 def test_frozen_source_fidelity(self):validate(data('js/data/physics.js'))
 def test_order_and_prerequisites(self):
  p=data('js/data/physics.js');s=data('js/data/scienceGuides.js');ready=set(s['guides'])-set(KIDS)
  self.assertEqual([k for k in p['order'] if k not in ready][:4],list(KIDS))
  self.assertIn('PHY-MECH-0014',ready)
  for kid in KIDS:self.assertTrue(set(B['source_cards'][kid]['prereq'])<=ready);ready.add(kid)
  self.assertEqual(next(k for k in p['order'] if k not in ready),'PHY-MECH-0022')
 def test_identity_counts_and_previous_newton_preserved(self):
  from content.physics_newton_dynamics import D as prior
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  self.assertEqual(counts(D['guides']),[4,8,64]);self.assertEqual(counts(s['guides']),[285,570,3977])
  self.assertEqual(counts({k:g for k,g in s['guides'].items() if g['subject']=='physics'}),[33,66,482])
  self.assertEqual({k:s['guides'][k] for k in prior['guides']},prior['guides'])
  for field,n in zip(['lessons','worked_examples','worked_steps'],counts(s['guides'])):self.assertEqual(s['meta'][field],n)
 def test_concepts_and_training_provenance(self):
  for kid,g in D['guides'].items():
   self.assertGreaterEqual(len(g['concept_review']),8);self.assertFalse(g['human_reviewed'])
   for c in g['concept_review']:self.assertGreater(len(c['body']),40);self.assertIn(c['title']+'：'+c['body'],g['scope'])
   self.assertEqual(g['examples'][1]['source_kind'],'original-training-question');self.assertIn(kid+'-practice',g['example_review_question_ids'][1])
   for i,e in enumerate(g['examples']):self.assertEqual(e['question_preview'],e['problem']);self.assertEqual(e['diagram']['visual']['key'],f'm{int(kid[-4:]):02}-e{i+1}-solution')
 def test_regions_match_independently_reviewed_matrix(self):
  m=json.loads((ROOT/'docs/reviews/physics-projectile-motion-four-20261005/region-matrix.json').read_text())
  for kid,g in D['guides'].items():
   self.assertEqual([g['concept_review_question_ids'],*g['example_review_question_ids'],g['diagram']['review_question_ids']],m[kid]['regions'])
   self.assertEqual([[x['question_id'],x['knowledge_id'],x['scope']] for x in g.get('cross_question_exposures',[])],m[kid]['cross'])
 def test_reject_mutated_source_and_duplicate_extension(self):
  for kind in ['question','card','lesson']:
   p=data('js/data/physics.js')
   if kind=='question':p['questions'][KIDS[0]+'-practice']['answer']='changed'
   elif kind=='card':next(c for c in p['cards'] if c['id']==KIDS[0])['examples'][0]['zh']='changed'
   else:next(c for c in p['lessons'] if c['id']==KIDS[0])['title']='changed'
   with self.assertRaises(ValueError):validate(p)
  with self.assertRaises(ValueError):extend_guides(data('js/data/scienceGuides.js'),data('js/data/physics.js'))
 def test_river_targets_and_finite_crossing_boundary(self):
  d,u,v=Q(120),Q(5),Q(3)
  t=d/u;self.assertEqual(t,24);self.assertEqual(v*t,72)
  across=math.sqrt(u*u-v*v);self.assertEqual(across,4);self.assertEqual(d/across,30)
  # alpha is upstream from bank-normal. Equal speeds can cancel downstream
  # only with zero across component, so no finite-time opposite-bank arrival.
  for u,v in [(4,5),(5,5)]:self.assertLessEqual(u-v,0)
  self.assertGreater(math.sqrt(5**2-3**2),0)
 def test_river_slow_boat_shortest_shore_path(self):
  u,v,d=4.,5.,120.;alpha=math.asin(u/v)
  vx=v-u*math.sin(alpha);vy=u*math.cos(alpha)
  self.assertAlmostEqual(vx,1.8);self.assertAlmostEqual(vy,2.4)
  self.assertAlmostEqual(d*math.hypot(vx,vy)/vy,d*v/u)
  # The minimum is a tangent construction; u vector is perpendicular to resultant.
  self.assertAlmostEqual((-u*math.sin(alpha))*vx+(u*math.cos(alpha))*vy,0)
  for i in range(-890,891):
   a=math.radians(i/10);x=v-u*math.sin(a);y=u*math.cos(a)
   self.assertGreaterEqual(d*math.hypot(x,y)/y+1e-9,d*v/u)
  # u=v: d is an unattained infimum; getting closer requires unbounded time.
  u=v=5.
  for a in [0,1.0,1.5]:
   self.assertGreater(d*math.hypot(v-u*math.sin(a),u*math.cos(a))/(u*math.cos(a)),d)
 def test_rope_projected_speed_and_acceleration(self):
  theta=math.radians(60);u=2.;v=u/math.cos(theta);self.assertAlmostEqual(v,4)
  # cart-to-pulley horizontal gap X, fixed height h, l^2=X^2+h^2.
  X,h=3.,3.*math.sqrt(3);l=math.hypot(X,h)
  self.assertAlmostEqual(v*X/l,u)
  # Constant shortening rate u gives v=u*l/X; nonconstant angle implies a != 0.
  a=u*u*h*h/(X**3);self.assertGreater(a,0)
  dt=1e-5;lp=l-u*dt;Xp=math.sqrt(lp*lp-h*h);vp=u*lp/Xp
  # x points toward pulley: differentiating v gives positive acceleration.
  self.assertAlmostEqual((vp-v)/dt,a,places=3)
 def test_moving_pulley_reference_segments(self):
  x,s=Q(1,10),Q(1,5);self.assertEqual(s,2*x)
  # Actual lengths: fixed-side change -x; moving-end-side change s-x.
  self.assertEqual(-x+(s-x),0);self.assertEqual(s-x,x)
  # Two lengths below a fixed upper reference each shorten x; extracted amount is s.
  self.assertEqual(-x-x+s,0)
 def test_horizontal_projectile_time_speed_and_angles(self):
  g,v0,h=Q(10),Q(10),Q(20);t=Q(2);self.assertEqual(g*t*t/2,h)
  x=v0*t;vy=g*t;self.assertEqual(x,20);self.assertEqual(vy,20)
  self.assertEqual(v0*v0+vy*vy,500);self.assertEqual(h/x,1);self.assertEqual(vy/v0,2*h/x)
  self.assertAlmostEqual(math.degrees(math.atan(vy/v0)),63.43494882292201)
  x,y=Q(8),Q(4);self.assertEqual(2*y/x,1)
  self.assertAlmostEqual(math.degrees(math.atan(2*y/x)),45)
  self.assertNotEqual(y/x,2*y/x)
 def test_inclined_boundary_and_equal_height_projectile(self):
  v0,g,theta=10.,10.,math.radians(30);t=2*v0*math.tan(theta)/g
  x,y=v0*t,g*t*t/2;self.assertGreater(t,0);self.assertAlmostEqual(y,x*math.tan(theta))
  self.assertAlmostEqual((g*t/v0),2*math.tan(theta))
  for fraction in [0.1,0.25,0.5,0.9]:
   tau=t*fraction;self.assertLess(g*tau*tau/2,v0*tau*math.tan(theta))
  initial=20.;angle=math.radians(30);vy0=initial*math.sin(angle);T=2*vy0/g
  self.assertAlmostEqual(vy0,10);self.assertAlmostEqual(T,2)
  self.assertAlmostEqual(vy0*T-g*T*T/2,0)
  self.assertAlmostEqual(initial*math.cos(angle)*T,20*math.sqrt(3))
  # A lower landing level extends time and invalidates same-height range shortcut.
  H=5.;longer=(vy0+math.sqrt(vy0*vy0+2*g*H))/g
  self.assertGreater(longer,T);self.assertAlmostEqual(vy0*longer-g*longer*longer/2,-H)
 def test_staged_figures_inventory_and_svg_safety(self):
  self.assertEqual(len(A['examples']),8);self.assertEqual(len(A['questions']),8);self.assertEqual(len(A['figures']),16)
  self.assertEqual(len(FIGURES['examples']),48);self.assertEqual(len(FIGURES['questions']),48)
  for item in A['figures'].values():
   self.assertIn(item['stage'],['given','solution']);self.assertRegex(item['asset'],r'^assets/diagrams/physics-kinematics-m(?:18|19|20|21)-e[12]-(?:given|solution)\.svg$')
   root=ET.parse(ROOT/item['asset']).getroot();self.assertIn('viewBox',root.attrib)
   for node in root.iter():
    self.assertNotIn(node.tag.split('}')[-1],{'script','foreignObject','image','animate','set','a'})
    for key,value in node.attrib.items():self.assertFalse(key.lower().startswith('on'));self.assertNotEqual(key.split('}')[-1],'href');self.assertNotIn('https:',value);self.assertNotIn('http:',value)
  self.assertEqual(data('js/data/physicsKinematicsFigures.js'),FIGURES)
if __name__=='__main__':unittest.main(verbosity=2)
