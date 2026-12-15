"""Focused fidelity, prerequisite, numeric, dimensional and static-asset checks.
Not an all-curriculum audit or proof of scientific correctness.
"""
from copy import deepcopy
from fractions import Fraction as F
from pathlib import Path
import json, math, re, sys, unittest, xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.physics_foundations_four import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class PhysicsFoundations(unittest.TestCase):
 def test_source_fidelity(self):
  p=data('js/data/physics.js');validate(p)
  for kid in KIDS:
   self.assertEqual(len(B['source_cards'][kid]['examples']),1)
   for i,e in enumerate(D['guides'][kid]['examples']):self.assertTrue(e['problem']);self.assertTrue(e['answer']);self.assertGreaterEqual(len(e['steps']),6)
 def test_real_order_and_prerequisites(self):
  p=data('js/data/physics.js');s=data('js/data/scienceGuides.js');prior=set(s['guides'])-set(KIDS)
  self.assertEqual([k for k in p['order'] if k not in prior][:4],list(KIDS))
  ready=set(prior)
  for kid in KIDS:self.assertTrue(set(B['source_cards'][kid]['prereq'])<=ready);ready.add(kid)
  self.assertEqual(len([g for k,g in s['guides'].items() if g['subject']=='physics' and k not in KIDS]),9)
 def test_generated_identity_and_counts(self):
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  new=counts(list(D['guides'].values()));self.assertEqual(new[:2],[4,8]);self.assertGreaterEqual(new[2],48)
  self.assertEqual(counts(list(s['guides'].values())),[265,530,3593+new[2]])
  self.assertEqual(counts([g for g in s['guides'].values() if g['subject']=='physics']),[13,26,98+new[2]])
  for key,value in zip(['lessons','worked_examples','worked_steps'],counts(list(s['guides'].values()))):self.assertEqual(s['meta'][key],value)
  self.assertEqual(counts([g for g in s['guides'].values() if g['subject']=='math']),[162,324,2509])
 def test_regions_and_training_contact(self):
  matrix=json.loads((ROOT/'docs/reviews/physics-foundations-four-20261004/region-matrix.json').read_text())
  for kid,g in D['guides'].items():
   rows=[g['concept_review_question_ids'],*g['example_review_question_ids'],g['diagram']['review_question_ids']]
   self.assertEqual(rows,matrix[kid]['regions']);self.assertEqual(rows[2],[kid+'-practice'])
   self.assertEqual(set(g['review_question_ids']),set(q for row in rows for q in row));self.assertEqual([[x['question_id'],x['knowledge_id'],x['scope']] for x in g.get('cross_question_exposures',[])],matrix[kid]['cross'])
 def test_rendered_concepts(self):
  for g in D['guides'].values():
   self.assertGreaterEqual(len(g['concept_review']),6)
   for b in g['concept_review']:self.assertIn(b['title']+'：'+b['body'],g['scope']);self.assertGreater(len(b['body']),35)
   self.assertGreaterEqual(len(g['diagram']['nodes']),5);self.assertFalse(g['human_reviewed'])
 def test_reject_changed_source_question(self):
  p=data('js/data/physics.js');p['questions'][KIDS[0]+'-practice']['answer']='changed'
  with self.assertRaises(ValueError):validate(p)
 def test_reject_changed_source_card(self):
  p=data('js/data/physics.js');p['cards'][0]['examples'][0]['analysis']='changed'
  with self.assertRaises(ValueError):validate(p)
 def test_reject_wrong_baseline_and_duplicate(self):
  p=data('js/data/physics.js');s=data('js/data/scienceGuides.js')
  with self.assertRaises(ValueError):extend_guides(s,p)
  s['version']='unknown'
  with self.assertRaises(ValueError):extend_guides(s,p)
 def test_train_end_events_and_relative_speed(self):
  bridge=F(800);length=F(200);speed=F(20)
  self.assertEqual((bridge+length)/speed,50);self.assertEqual(bridge/speed,40)
  self.assertEqual(F(12)-F(8),4);self.assertEqual(F(8)-F(12),-4)
 def test_vector_result_and_change(self):
  self.assertAlmostEqual(2*100*(1+math.cos(math.radians(120))),100)
  self.assertAlmostEqual(2*10*math.cos(math.radians(60)),10)
  self.assertEqual(F(-3)-F(5),-8);self.assertEqual(abs(5-3),2);self.assertEqual(5+3,8)
 def test_unit_conversion_and_powers(self):
  self.assertEqual(F(72)*1000/3600,20);self.assertEqual(F(20)*5,100)
  self.assertEqual(F(1,100)**2,F(1,10000));self.assertEqual(F(1,100)**3,F(1,1000000))
 def test_dimensions_and_undetermined_factor(self):
  # Exponent vectors (M,L,T); coefficients cannot affect dimension.
  add=lambda a,b:tuple(x+y for x,y in zip(a,b));v=(0,1,-1);a=(0,1,-2);t=(0,0,1);length=(0,1,0)
  self.assertEqual(add(v,t),length);self.assertNotEqual(add(a,t),length);self.assertEqual(add(add(a,t),t),length)
  m=(1,0,0);k=(1,0,-2);ratio=tuple(x-y for x,y in zip(m,k));self.assertEqual(tuple(x/2 for x in ratio),t)
  for factor in [F(1,2),1,2]:self.assertEqual(add(add(a,t),t),length)
 def test_voltage_line_and_units(self):
  slope=(F(25,10)-3)/(1-0);self.assertEqual(slope,F(-1,2));self.assertEqual(3+slope*1,F(5,2));self.assertEqual(-slope,F(1,2));self.assertNotEqual(F(5,2)/1,slope)
 def test_piecewise_signed_area(self):
  dx1=F(3)*2;dx2=F(-1)*2;self.assertEqual(dx1+dx2,4);self.assertEqual(abs(dx1)+abs(dx2),8);self.assertLessEqual(abs(dx1+dx2),abs(dx1)+abs(dx2))
  self.assertEqual((3+(-1))/2*4,4) # Coincident area does not make the erroneous sloping graph valid.
  self.assertNotEqual(3+(-1-3)/4*1,3)
 def test_static_assets_safe_and_fixed(self):
  for kid,g in D['guides'].items():
   v=g['diagram']['visual'];self.assertEqual(v['kind'],'physics-foundations-four');self.assertEqual(v['source'],'fixed-physics-foundations-four');self.assertEqual(v['knowledge_id'],kid)
   self.assertEqual(v['asset'],'assets/diagrams/physics-foundations-'+kid+'.svg');root=ET.parse(ROOT/v['asset']).getroot();self.assertIn('viewBox',root.attrib)
   for node in root.iter():
    tag=node.tag.split('}')[-1];self.assertNotIn(tag,{'script','foreignObject','image','style','animate','set','a'})
    for attr,val in node.attrib.items():self.assertFalse(attr.lower().startswith('on'));self.assertNotIn(attr.split('}')[-1],{'href'});self.assertNotIn('https:',val);self.assertNotIn('http:',val)
   txt=''.join(root.itertext());self.assertGreater(len(txt.strip()),100)
if __name__=='__main__':unittest.main(verbosity=2)
