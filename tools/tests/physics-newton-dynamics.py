"""Bounded Newton/apparent-weight/instantaneous-state/curved-motion checks.
These deterministic calculations and contracts are not a full-curriculum audit.
"""
from pathlib import Path
from fractions import Fraction as Q
import json,re,sys,math,unittest,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content.physics_newton_dynamics import B,D,F as FIGURES,A,KIDS,counts,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
class NewtonDynamics(unittest.TestCase):
 def test_frozen_source_fidelity(self):validate(data('js/data/physics.js'))
 def test_order_and_prerequisites(self):
  p=data('js/data/physics.js');s=data('js/data/scienceGuides.js');ready=set(s['guides'])-set(KIDS)
  self.assertEqual([k for k in p['order'] if k not in ready][:4],list(KIDS))
  self.assertIn('PHY-MECH-0014',ready)
  for kid in KIDS:self.assertTrue(set(B['source_cards'][kid]['prereq'])<=ready);ready.add(kid)
  self.assertEqual(next(k for k in p['order'] if k not in ready),'PHY-MECH-0018')
 def test_identity_counts_and_previous_friction_preserved(self):
  from content.physics_friction_dynamics import D as prior
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  self.assertEqual(counts(D['guides']),[4,8,64]);self.assertEqual(counts(s['guides']),[281,562,3913])
  self.assertEqual(counts({k:g for k,g in s['guides'].items() if g['subject']=='physics'}),[29,58,418])
  self.assertEqual({k:s['guides'][k] for k in prior['guides']},prior['guides'])
  for field,n in zip(['lessons','worked_examples','worked_steps'],counts(s['guides'])):self.assertEqual(s['meta'][field],n)
 def test_concepts_and_training_provenance(self):
  for kid,g in D['guides'].items():
   self.assertGreaterEqual(len(g['concept_review']),8);self.assertFalse(g['human_reviewed'])
   for c in g['concept_review']:self.assertGreater(len(c['body']),40);self.assertIn(c['title']+'：'+c['body'],g['scope'])
   self.assertEqual(g['examples'][1]['source_kind'],'original-training-question');self.assertIn(kid+'-practice',g['example_review_question_ids'][1])
   for i,e in enumerate(g['examples']):self.assertEqual(e['question_preview'],e['problem']);self.assertEqual(e['diagram']['visual']['key'],f'm{int(kid[-4:]):02}-e{i+1}-solution')
 def test_regions_match_independently_reviewed_matrix(self):
  m=json.loads((ROOT/'docs/reviews/physics-newton-dynamics-four-20261005/region-matrix.json').read_text())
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
 def test_newton_force_motion_and_initial_state(self):
  m,g,force,mu=Q(2),Q(10),Q(10),Q(1,5);N=m*g;f=mu*N;a=(force-f)/m;t=Q(3)
  self.assertEqual(N,20);self.assertEqual(f,4);self.assertEqual(a,3);self.assertEqual(a*t,9);self.assertEqual(a*t*t/2,Q(27,2))
  self.assertEqual((8-3)/1,5)
  # v=0 does not imply a=0, and unknown static friction cannot determine start.
  self.assertEqual(Q(0)+a*0,0);self.assertNotEqual(force-f,0)
  self.assertLess(force,Q(3,5)*N);self.assertGreater(force,Q(2,5)*N)
 def test_apparent_weight_and_unilateral_contact(self):
  m,g=Q(60),Q(10)
  downward_velocity,upward_accel=-4,2;self.assertLess(downward_velocity*upward_accel,0)
  N=m*(g+upward_accel);self.assertEqual(N,720);self.assertEqual(N/g,72);self.assertEqual(m,60)
  upward_velocity,downward_accel=4,-3;self.assertLess(upward_velocity*downward_accel,0)
  self.assertEqual(m*(g+downward_accel),420);self.assertEqual(m*(g-g),0);self.assertNotEqual(m*g,0)
  self.assertLess(m*(g-11),0) # impossible for passive nonadhesive floor; contact assumption fails.
 def test_spring_cut_and_impulse_boundary(self):
  m,g,k=Q(3),Q(10),Q(30);spring=m*g/3;extension=spring/k;rope=m*g-spring
  self.assertEqual(rope,2*m*g/3);self.assertEqual(k*extension,spring)
  self.assertEqual((spring-m*g)/m,-2*g/3);self.assertEqual(-m*g/m,-g)
  # Bounded force produces vanishing speed change as dt->0; fixed impulse need not.
  for dt in [Q(1,10),Q(1,100),Q(1,1000)]:self.assertEqual((-2*m*g/3)*dt/m,(-2*g/3)*dt)
  J=Q(12);self.assertEqual(J/m,4)
 def test_vector_composition_and_instantaneous_perpendicularity(self):
  vx,vy=3,4;self.assertEqual(math.hypot(vx,vy),5);self.assertAlmostEqual(math.degrees(math.atan2(vy,vx)),53.13010235415598)
  v0,g=Q(3),Q(10)
  for t in [Q(0),Q(1,2),Q(1)]:
   x=v0*t;y=-g*t*t/2;self.assertEqual(y,-g*x*x/(2*v0*v0))
  self.assertEqual(v0*0+Q(0)*(-g),0) # v dot a at t=0.
  t=Q(1);self.assertGreater(v0*v0+(g*t)**2,v0*v0);self.assertGreater((-g*t)*(-g),0)
 def test_staged_figures_inventory_and_svg_safety(self):
  self.assertEqual(len(A['examples']),8);self.assertEqual(len(A['questions']),8);self.assertEqual(len(A['figures']),16)
  self.assertEqual(len(FIGURES['examples']),40);self.assertEqual(len(FIGURES['questions']),40)
  for item in A['figures'].values():
   self.assertIn(item['stage'],['given','solution']);self.assertRegex(item['asset'],r'^assets/diagrams/physics-kinematics-m(?:13|15|16|17)-e[12]-(?:given|solution)\.svg$')
   root=ET.parse(ROOT/item['asset']).getroot();self.assertIn('viewBox',root.attrib)
   for node in root.iter():
    self.assertNotIn(node.tag.split('}')[-1],{'script','foreignObject','image','animate','set','a'})
    for key,value in node.attrib.items():self.assertFalse(key.lower().startswith('on'));self.assertNotEqual(key.split('}')[-1],'href');self.assertNotIn('https:',value);self.assertNotIn('http:',value)
  self.assertEqual(data('js/data/physicsKinematicsFigures.js'),FIGURES)
if __name__=='__main__':unittest.main(verbosity=2)
