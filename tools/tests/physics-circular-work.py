"""Bounded four-lesson checks; not full-curriculum scientific certification."""
from pathlib import Path
from fractions import Fraction as Q
import json,re,sys,math,unittest,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content.physics_circular_work import B,D,F as FIGURES,A,KIDS,counts,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
class CircularWork(unittest.TestCase):
 def test_frozen_source_fidelity(self):validate(data('js/data/physics.js'))
 def test_actual_order_and_prerequisites(self):
  p=data('js/data/physics.js');s=data('js/data/scienceGuides.js');ready=set(s['guides'])-set(KIDS)
  self.assertEqual([k for k in p['order'] if k not in ready][:4],list(KIDS));self.assertIn('PHY-MECH-0024',ready)
  for kid in KIDS:self.assertTrue(set(B['source_cards'][kid]['prereq'])<=ready);ready.add(kid)
  self.assertEqual(next(k for k in p['order'] if k not in ready),'PHY-MECH-0035')
 def test_counts_and_prior_projectile_guides_preserved(self):
  from content.physics_projectile_motion import D as prior
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  self.assertEqual(counts(D['guides']),[4,8,64]);self.assertEqual(counts(s['guides']),[289,578,4041])
  self.assertEqual(counts({k:g for k,g in s['guides'].items() if g['subject']=='physics'}),[37,74,546])
  self.assertEqual({k:s['guides'][k] for k in prior['guides']},prior['guides'])
  for field,n in zip(['lessons','worked_examples','worked_steps'],counts(s['guides'])):self.assertEqual(s['meta'][field],n)
 def test_substantive_concepts_steps_and_training_provenance(self):
  for kid,g in D['guides'].items():
   self.assertEqual(len(g['concept_review']),10);self.assertFalse(g['human_reviewed'])
   for c in g['concept_review']:self.assertGreater(len(c['body']),40);self.assertIn(c['title']+'：'+c['body'],g['scope'])
   self.assertEqual(g['examples'][1]['source_kind'],'original-training-question');self.assertIn(kid+'-practice',g['example_review_question_ids'][1])
   for i,e in enumerate(g['examples']):
    self.assertEqual(e['question_preview'],e['problem']);self.assertEqual(e['diagram']['visual']['key'],f'm{int(kid[-4:]):02}-e{i+1}-solution')
    for step in e['steps']:self.assertGreater(len(step['body']),40)
 def test_regions_match_reviewed_matrix(self):
  m=json.loads((ROOT/'docs/reviews/physics-circular-work-four-20261005/region-matrix.json').read_text())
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
 def test_no_slip_belt_and_coaxial_constraints(self):
  rs,rl,ws=Q(1,10),Q(1,4),Q(10);v=rs*ws;wl=v/rl
  self.assertEqual(v,1);self.assertEqual(wl,4);self.assertNotEqual(ws,wl)
  self.assertEqual((1/ws)/(1/wl),Q(2,5)) # period small:large
  for r in [Q(1,10),Q(1),Q(7)]:self.assertEqual((ws*r)/(ws*3*r),Q(1,3))
  self.assertEqual(ws/ws,1)
 def test_turns_frequency_and_radians_units(self):
  rpm=120;f=rpm/60;omega=2*math.pi*f;T=1/f
  self.assertEqual(f,2);self.assertEqual(T,.5);self.assertAlmostEqual(omega,4*math.pi)
  r=.3;self.assertAlmostEqual(omega*r,2*math.pi*r/T)
  self.assertAlmostEqual(math.radians(60),math.pi/3)
 def test_circular_velocity_radial_acceleration(self):
  for phi in [0,.3,1.2,math.pi]:
   r,w=20,.5;position=(r*math.cos(phi),r*math.sin(phi));v=(-w*position[1],w*position[0]);a=(-w*w*position[0],-w*w*position[1])
   self.assertAlmostEqual(sum(x*y for x,y in zip(v,a)),0);self.assertLess(sum(x*y for x,y in zip(position,a)),0)
   self.assertAlmostEqual(math.hypot(*v),10);self.assertAlmostEqual(math.hypot(*a),5)
 def test_conical_pendulum_real_forces_and_radius(self):
  for m,l,g in [(2.,3.,9.8),(.5,2.,10.)]:
   th=math.pi/3;r=l*math.sin(th);Ft=m*g/math.cos(th);w=math.sqrt(g/(l*math.cos(th)))
   self.assertAlmostEqual(r,math.sqrt(3)*l/2);self.assertAlmostEqual(Ft,2*m*g);self.assertAlmostEqual(w,math.sqrt(2*g/l))
   self.assertAlmostEqual(Ft*math.cos(th)-m*g,0);self.assertAlmostEqual(Ft*math.sin(th),m*w*w*r)
  # theta=0 degenerates to zero-radius equilibrium and cannot divide by sin(theta).
  self.assertEqual(math.sin(0),0)
 def test_work_force_displacement_and_signed_area(self):
  W=10*4*math.cos(math.pi/3);self.assertAlmostEqual(W,20)
  self.assertAlmostEqual(10*math.sin(math.pi/3)*0,0)
  self.assertEqual(Q(1,2)*2*6,6)
  # F_x=3x: forward work positive; same force over reverse path has negative work.
  primitive=lambda x:1.5*x*x
  self.assertEqual(primitive(2)-primitive(0),6);self.assertEqual(primitive(0)-primitive(2),-6)
  # Signed areas are subtracted, not absolute-valued.
  self.assertEqual(Q(1,2)*2*6-Q(1,2)*1*4,4)
 def test_work_energy_originals_and_zero_work(self):
  m,v0,s,f,Wpull=Q(2),Q(3),Q(4),Q(3),Q(30)
  K0=m*v0*v0/2;Wfriction=-f*s;Wnet=Wpull+Wfriction;K1=K0+Wnet
  self.assertEqual(K0,9);self.assertEqual(Wfriction,-12);self.assertEqual(Wnet,18);self.assertEqual(K1,27)
  v=math.sqrt(2*K1/m);self.assertAlmostEqual(v,3*math.sqrt(3))
  self.assertEqual(Q(1,2)*(6*6-2*2),16);self.assertNotEqual(Q(1,2)*(6-2)**2,16)
  # A nonzero perpendicular force has zero power and need not be zero net force.
  self.assertEqual(sum(a*b for a,b in zip((0,5),(10,0))),0)
 def test_multistage_cancellation_and_stopping_boundary(self):
  m=Q(2);v0=Q(3);initial=m*v0*v0/2;friction=Q(3);stopping=initial/friction
  self.assertEqual(stopping,3);self.assertEqual(initial-friction*stopping,0)
  self.assertLess(initial-friction*4,0) # impossible continuation under same motion-only assumption
  Kmid=initial+30;Kfinal=Kmid-12;self.assertEqual(Kfinal,27);self.assertEqual((Kmid-initial)+(Kfinal-Kmid),Kfinal-initial)
 def test_staged_figures_inventory_source_identity_svg_safety(self):
  self.assertEqual(len(A['examples']),8);self.assertEqual(len(A['questions']),8);self.assertEqual(len(A['figures']),16)
  self.assertEqual(len(FIGURES['examples']),56);self.assertEqual(len(FIGURES['questions']),56)
  for item in A['figures'].values():
   self.assertIn(item['stage'],['given','solution']);self.assertRegex(item['asset'],r'^assets/diagrams/physics-kinematics-m(?:22|23|31|34)-e[12]-(?:given|solution)\.svg$')
   root=ET.parse(ROOT/item['asset']).getroot();self.assertIn('viewBox',root.attrib)
   for node in root.iter():
    self.assertNotIn(node.tag.split('}')[-1],{'script','foreignObject','image','animate','set','a'})
    for key,value in node.attrib.items():self.assertFalse(key.lower().startswith('on'));self.assertNotEqual(key.split('}')[-1],'href');self.assertNotIn('https:',value);self.assertNotIn('http:',value)
  self.assertEqual(data('js/data/physicsKinematicsFigures.js'),FIGURES)
if __name__=='__main__':unittest.main(verbosity=2)
