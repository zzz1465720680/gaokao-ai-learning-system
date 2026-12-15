"""Bounded source, next-order, figures, dimensions and content checks."""
from pathlib import Path
from copy import deepcopy
from fractions import Fraction as F
import json,re,sys,unittest,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content.physics_kinematics_four import B,D,F as FIGURES,KIDS,counts,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
class Kinematics(unittest.TestCase):
 def test_source_fidelity(self):validate(data('js/data/physics.js'))
 def test_order_and_prerequisites(self):
  p=data('js/data/physics.js');s=data('js/data/scienceGuides.js');ready=set(s['guides'])-set(KIDS)
  self.assertEqual([k for k in p['order'] if k not in ready][:4],list(KIDS))
  for kid in KIDS:self.assertTrue(set(B['source_cards'][kid]['prereq'])<=ready);ready.add(kid)
 def test_generated_identity_inventory(self):
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  n=counts(D['guides']);self.assertEqual(n[:2],[4,8]);self.assertEqual(n[2],64)
  self.assertEqual(counts(s['guides']),[269,538,3721]);self.assertEqual(counts({k:g for k,g in s['guides'].items() if g['subject']=='physics'}),[17,34,226])
  self.assertEqual(counts({k:g for k,g in s['guides'].items() if g['subject']=='math'}),[162,324,2509])
  for key,value in zip(['lessons','worked_examples','worked_steps'],counts(s['guides'])):self.assertEqual(s['meta'][key],value)
 def test_regions_match_frozen_review(self):
  m=json.loads((ROOT/'docs/reviews/physics-kinematics-four-20261005/region-matrix.json').read_text())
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
 def test_position_averages(self):
  dx=60-20;distance=60+20;t=30+10;self.assertEqual(F(dx,t),1);self.assertEqual(F(distance,t),2)
  self.assertEqual(F(2,1)/(F(1,3)+F(1,6)),4);self.assertEqual(F(0,1),0)
 def test_velocity_change_and_direction(self):
  self.assertEqual(-6+2*2,-2);self.assertLess((-6)*2,0);self.assertEqual(F(-2-4,3),-2)
  self.assertEqual(F(4-4,2),0) # Same endpoint velocity alone does not constrain intermediate acceleration.
 def test_stop_event_then_stationary(self):
  ts=F(20,5);self.assertEqual(ts,4);self.assertEqual(20*ts-F(5,2)*ts**2,40);self.assertEqual(F(20**2,2*5),40)
  self.assertEqual(F(20,2)*4,40);self.assertNotEqual(20*6-F(5,2)*6**2,40)
  self.assertEqual(2+3*4,14);self.assertEqual(2*4+F(3,2)*16,32);self.assertEqual(F(2+14,2)*4,32)
 def test_momentum_endpoint_condition(self):
  # Opposite external impulses cancel over an interval; intermediate momentum differs.
  initial=F(2);middle=initial+3;final=middle-3;self.assertEqual(final,initial);self.assertNotEqual(middle,initial)
 def test_staged_assets_and_safety(self):
  self.assertEqual(set(FIGURES['new_knowledge_ids']),set(KIDS));self.assertEqual(len(FIGURES['examples']),16);self.assertEqual(len(FIGURES['questions']),16)
  for key,item in FIGURES['figures'].items():
   self.assertIn(item['stage'],['given','solution']);self.assertRegex(item['asset'],r'^assets/diagrams/physics-kinematics-[A-Za-z0-9_-]+\.svg$');self.assertGreater(len(item['description']),15)
   root=ET.parse(ROOT/item['asset']).getroot();self.assertIn('viewBox',root.attrib)
   for node in root.iter():
    self.assertNotIn(node.tag.split('}')[-1],{'script','foreignObject','image','animate','set','a'})
    for a,v in node.attrib.items():self.assertFalse(a.lower().startswith('on'));self.assertNotEqual(a.split('}')[-1],'href');self.assertNotIn('https:',v);self.assertNotIn('http:',v)
  self.assertEqual(data('js/data/physicsKinematicsFigures.js'),FIGURES)
if __name__=='__main__':unittest.main(verbosity=2)
