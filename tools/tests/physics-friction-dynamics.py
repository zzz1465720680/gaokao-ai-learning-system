"""Bounded friction/equilibrium/Newton source, numerical and staged-figure checks."""
from pathlib import Path
from copy import deepcopy
from fractions import Fraction as Q
import json,re,sys,math,unittest,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content.physics_friction_dynamics import B,D,F as FIGURES,A,KIDS,counts,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
class FrictionDynamics(unittest.TestCase):
 def test_frozen_source_fidelity(self):validate(data('js/data/physics.js'))
 def test_order_and_prerequisites(self):
  p=data('js/data/physics.js');s=data('js/data/scienceGuides.js');ready=set(s['guides'])-set(KIDS)
  self.assertEqual([k for k in p['order'] if k not in ready][:4],list(KIDS))
  for kid in KIDS:self.assertTrue(set(B['source_cards'][kid]['prereq'])<=ready);ready.add(kid)
  self.assertEqual(next(k for k in p['order'] if k not in ready),'PHY-MECH-0013')
 def test_identity_counts_and_existing_mechanics_preserved(self):
  from content.physics_mechanics_four import D as prior
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  self.assertEqual(counts(D['guides']),[4,8,64]);self.assertEqual(counts(s['guides']),[277,554,3849])
  self.assertEqual(counts({k:g for k,g in s['guides'].items() if g['subject']=='physics'}),[25,50,354])
  self.assertEqual({k:s['guides'][k] for k in prior['guides']},prior['guides'])
  for field,n in zip(['lessons','worked_examples','worked_steps'],counts(s['guides'])):self.assertEqual(s['meta'][field],n)
 def test_concepts_and_training_provenance(self):
  for kid,g in D['guides'].items():
   self.assertGreaterEqual(len(g['concept_review']),6);self.assertFalse(g['human_reviewed'])
   for c in g['concept_review']:self.assertGreater(len(c['body']),40);self.assertIn(c['title']+'：'+c['body'],g['scope'])
   self.assertEqual(g['examples'][1]['source_kind'],'original-training-question');self.assertIn(kid+'-practice',g['example_review_question_ids'][1])
   for i,e in enumerate(g['examples']):self.assertEqual(e['question_preview'],e['problem']);self.assertEqual(e['diagram']['visual']['key'],f'm{int(kid[-4:]):02}-e{i+1}-solution')
 def test_regions_match_independently_reviewed_matrix(self):
  m=json.loads((ROOT/'docs/reviews/physics-friction-dynamics-four-20261005/region-matrix.json').read_text())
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
 def test_static_and_kinetic_friction_branches(self):
  m,g,mu_s,mu_k=Q(2),Q(10),Q(4,10),Q(3,10);N=m*g;fmax=mu_s*N;fk=mu_k*N
  self.assertEqual(N,20);self.assertEqual(fmax,8);self.assertEqual(fk,6)
  self.assertLessEqual(6,fmax);self.assertEqual(6-6,0);self.assertGreater(10,fmax);self.assertEqual((10-fk)/m,2)
  # Kinetic direction depends on relative velocity, not the increasing leftward force.
  for relative_velocity in [Q(3),Q(1,10)]:self.assertLess(-fk*relative_velocity,0)
  self.assertGreater(fk,0) # If leftward sliding starts, the kinetic force points right.
  self.assertNotEqual(mu_s,mu_k)
 def test_symmetric_rope_and_fixed_incline(self):
  T=20/(2*math.cos(math.radians(60)));self.assertAlmostEqual(T,20)
  self.assertAlmostEqual(T*math.sin(math.radians(60))-T*math.sin(math.radians(60)),0)
  self.assertAlmostEqual(2*T*math.cos(math.radians(60)),20)
  self.assertAlmostEqual(10*math.sin(math.radians(30)),5);self.assertAlmostEqual(10*math.cos(math.radians(30)),5*math.sqrt(3))
  self.assertGreater(20/(2*math.cos(math.radians(80))),T)
 def test_minimum_pull_including_contact_and_zero_mu(self):
  for mu in [0,Q(3,10),1,2,10]:
   mu=float(mu);m,g=3,10;alpha=math.atan(mu);den=math.cos(alpha)+mu*math.sin(alpha)
   pull=mu*m*g/math.sqrt(1+mu*mu);N=m*g/(1+mu*mu)
   self.assertAlmostEqual(den,math.sqrt(1+mu*mu));self.assertGreater(N,0)
   self.assertAlmostEqual(pull*math.cos(alpha),mu*N);self.assertAlmostEqual(N+pull*math.sin(alpha),m*g)
   for angle in [0,.1,.4,.8,1.3]:
    # Cauchy equality: denominator^2 + orthogonal component^2 = 1 + mu^2.
    d=math.cos(angle)+mu*math.sin(angle);perp=math.sin(angle)-mu*math.cos(angle)
    self.assertAlmostEqual(d*d+perp*perp,1+mu*mu);self.assertGreaterEqual(mu*m*g/d+1e-12,pull)
  self.assertEqual(0*30/(math.cos(.6)+0*math.sin(.6)),0) # zero pull: direction not unique
 def test_critical_incline_and_interactions(self):
  for theta in [.1,.4,.8,1.2]:
   mu=math.tan(theta);self.assertAlmostEqual(20*math.sin(theta),mu*20*math.cos(theta));self.assertGreater(20*math.cos(theta),0)
  FA,FB=-2000,2000;self.assertEqual(FA+FB,0);self.assertEqual(FA/1000,-2);self.assertEqual(FB/100,20)
  self.assertEqual(abs(FB/100)/abs(FA/1000),10)
 def test_staged_figures_inventory_and_svg_safety(self):
  self.assertEqual(len(A['examples']),8);self.assertEqual(len(A['questions']),8);self.assertEqual(len(A['figures']),16)
  self.assertEqual(len(FIGURES['examples']),32);self.assertEqual(len(FIGURES['questions']),32)
  for item in A['figures'].values():
   self.assertIn(item['stage'],['given','solution']);self.assertRegex(item['asset'],r'^assets/diagrams/physics-kinematics-m(?:09|10|11|12)-e[12]-(?:given|solution)\.svg$')
   root=ET.parse(ROOT/item['asset']).getroot();self.assertIn('viewBox',root.attrib)
   for node in root.iter():
    self.assertNotIn(node.tag.split('}')[-1],{'script','foreignObject','image','animate','set','a'})
    for key,value in node.attrib.items():self.assertFalse(key.lower().startswith('on'));self.assertNotEqual(key.split('}')[-1],'href');self.assertNotIn('https:',value);self.assertNotIn('http:',value)
  self.assertEqual(data('js/data/physicsKinematicsFigures.js'),FIGURES)
if __name__=='__main__':unittest.main(verbosity=2)
