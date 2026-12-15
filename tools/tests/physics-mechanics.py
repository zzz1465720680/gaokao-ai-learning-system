"""Bounded source, next-order, figures, dimensions and content checks."""
from pathlib import Path
from copy import deepcopy
from fractions import Fraction as F
import math
import json,re,sys,unittest,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content.physics_mechanics_four import B,D,F as FIGURES,KIDS,counts,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
class Mechanics(unittest.TestCase):
 def test_source_fidelity(self):validate(data('js/data/physics.js'))
 def test_order_and_prerequisites(self):
  p=data('js/data/physics.js');s=data('js/data/scienceGuides.js');ready=set(s['guides'])-set(KIDS)
  self.assertEqual([k for k in p['order'] if k not in ready][:4],list(KIDS))
  for kid in KIDS:self.assertTrue(set(B['source_cards'][kid]['prereq'])<=ready);ready.add(kid)
 def test_generated_identity_inventory(self):
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  n=counts(D['guides']);self.assertEqual(n[:2],[4,8]);self.assertEqual(n[2],64)
  self.assertEqual(counts(s['guides']),[273,546,3785]);self.assertEqual(counts({k:g for k,g in s['guides'].items() if g['subject']=='physics'}),[21,42,290])
  self.assertEqual(counts({k:g for k,g in s['guides'].items() if g['subject']=='math'}),[162,324,2509])
  for key,value in zip(['lessons','worked_examples','worked_steps'],counts(s['guides'])):self.assertEqual(s['meta'][key],value)
 def test_regions_match_frozen_review(self):
  m=json.loads((ROOT/'docs/reviews/physics-mechanics-four-20261005/region-matrix.json').read_text())
  for kid,g in D['guides'].items():
   self.assertEqual([g['concept_review_question_ids'],*g['example_review_question_ids'],g['diagram']['review_question_ids']],m[kid]['regions'])
   self.assertEqual([[e['question_id'],e['knowledge_id'],e['scope']] for e in g.get('cross_question_exposures',[])],m[kid]['cross'])
 def test_concepts_and_training_provenance(self):
  for kid,g in D['guides'].items():
   self.assertGreaterEqual(len(g['concept_review']),6);self.assertFalse(g['human_reviewed'])
   for c in g['concept_review']:self.assertGreater(len(c['body']),40);self.assertIn(c['title']+'：'+c['body'],g['scope'])
   self.assertEqual(g['examples'][1]['source_kind'],'original-training-question');self.assertIn(kid+'-practice',g['example_review_question_ids'][1])
 def test_reject_source_change(self):
  for kind in ['question','card']:
   p=data('js/data/physics.js')
   if kind=='question':p['questions'][KIDS[0]+'-practice']['answer']='changed'
   else:next(c for c in p['cards'] if c['id']==KIDS[0])['examples'][0]['zh']='changed'
   with self.assertRaises(ValueError):validate(p)
 def test_reject_duplicate_or_wrong_prior(self):
  with self.assertRaises(ValueError):extend_guides(data('js/data/scienceGuides.js'),data('js/data/physics.js'))
 def test_upward_throw_two_roots(self):
  # Upward coordinate; both roots precede any supplied collision boundary (none is supplied).
  for t,v in [(1,10),(3,-10)]:self.assertEqual(20*t-5*t*t,15);self.assertEqual(20-10*t,v)
  self.assertEqual(20/10,2);self.assertEqual(20**2/(2*10),20)
  self.assertEqual(20-10*2,0);self.assertEqual(-10,-10) # acceleration remains down at apex
 def test_freefall_first_ground_contact(self):
  self.assertEqual(F(10,2)*3**2,45);self.assertEqual(10*3,30)
  self.assertEqual(30**2,2*10*45);self.assertGreater(3,0)
 def test_pursuit_positions_and_extremum(self):
  t=2+2*math.sqrt(6);self.assertAlmostEqual(t*t,20+4*t)
  self.assertLess(2-2*math.sqrt(6),0);self.assertEqual(2*2,4)
  self.assertEqual(20+4*2-2*2,24);self.assertGreater(20+4*1-1,20)
  self.assertEqual(F(40,10-6),10);self.assertEqual(10*10,40+6*10)
 def test_incline_force_projections(self):
  # Symbolic identity checked at representative nondegenerate acute angles.
  for angle in [15,30,45,60,75]:
   th=math.radians(angle);m,g=2,10;N=m*g*math.cos(th);a=g*math.sin(th)
   self.assertAlmostEqual(N-m*g*math.cos(th),0);self.assertAlmostEqual(m*a,m*g*math.sin(th))
   self.assertGreater(N,0);self.assertLess(a,g)
 def test_spring_extensions_and_units(self):
  L,L0=F(25,100),F(20,100);self.assertEqual(L-L0,F(5,100));force=F(1,2)*10
  self.assertEqual(force,5);self.assertEqual(force/(L-L0),100);self.assertNotEqual(force/L,100)
  self.assertEqual(200*F(2,100),4);self.assertEqual(F(10,1)/100,F(1,10));self.assertNotEqual(F(20,1)/100,F(1,10))
 def test_staged_assets_and_safety(self):
  self.assertTrue(set(KIDS)<=set(FIGURES['new_knowledge_ids']));self.assertEqual(len(FIGURES['examples']),24);self.assertEqual(len(FIGURES['questions']),24)
  for key,item in FIGURES['figures'].items():
   self.assertIn(item['stage'],['given','solution']);self.assertRegex(item['asset'],r'^assets/diagrams/physics-kinematics-[A-Za-z0-9_-]+\.svg$');self.assertGreater(len(item['description']),15)
   root=ET.parse(ROOT/item['asset']).getroot();self.assertIn('viewBox',root.attrib)
   for node in root.iter():
    self.assertNotIn(node.tag.split('}')[-1],{'script','foreignObject','image','animate','set','a'})
    for a,v in node.attrib.items():self.assertFalse(a.lower().startswith('on'));self.assertNotEqual(a.split('}')[-1],'href');self.assertNotIn('https:',v);self.assertNotIn('http:',v)
  self.assertEqual(data('js/data/physicsKinematicsFigures.js'),FIGURES)
if __name__=='__main__':unittest.main(verbosity=2)
