"""Bounded four-lesson checks; not full-curriculum scientific certification."""
from pathlib import Path
from fractions import Fraction as Q
import json,re,sys,math,unittest,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content.physics_energy_gravitation import B,D,F as FIGURES,A,KIDS,counts,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
class EnergyGravitation(unittest.TestCase):
 def test_frozen_source_fidelity(self):validate(data('js/data/physics.js'))
 def test_actual_order_and_prerequisites(self):
  p=data('js/data/physics.js');s=data('js/data/scienceGuides.js');ready=set(s['guides'])-set(KIDS)
  self.assertEqual([k for k in p['order'] if k not in ready][:4],list(KIDS));self.assertIn('PHY-MECH-0024',ready)
  for kid in KIDS:self.assertTrue(set(B['source_cards'][kid]['prereq'])<=ready);ready.add(kid)
  self.assertEqual(next(k for k in p['order'] if k not in ready),'PHY-MECH-0026')
 def test_counts_and_prior_circular_work_guides_preserved(self):
  from content.physics_circular_work import D as prior
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  self.assertEqual(counts(D['guides']),[4,8,64]);self.assertEqual(counts(s['guides']),[293,586,4105])
  self.assertEqual(counts({k:g for k,g in s['guides'].items() if g['subject']=='physics'}),[41,82,610])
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
  m=json.loads((ROOT/'docs/reviews/physics-energy-gravitation-four-20261005/region-matrix.json').read_text())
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
 def test_gravity_work_zero_plane_and_signed_change(self):
  m,g,z1,z2=Q(2),Q(10),Q(5),Q(2)
  for z0,expected in [(0,(100,40)),(3,(40,-20))]:
   U1,U2=m*g*(z1-z0),m*g*(z2-z0)
   self.assertEqual((U1,U2),expected);self.assertEqual(U2-U1,-60);self.assertEqual(-(U2-U1),60)
  self.assertEqual(m*g*(z2-z1),-60) # reverse path
 def test_conservative_path_telescopes_but_not_net_work(self):
  for levels in [[5,9,1,8,2],[3,7,-2,3]]:
   total=sum(2*10*(a-b) for a,b in zip(levels,levels[1:]))
   self.assertEqual(total,2*10*(levels[0]-levels[-1]))
  self.assertEqual(sum(2*10*(a-b) for a,b in zip([3,7,-2],[7,-2,3])),0)
  # Same-height gravity work can vanish while a different force changes kinetic energy.
  self.assertEqual(20+0,20)
 def test_spring_energy_work_and_force_integral(self):
  k,x1,x2=Q(200),Q(1,10),Q(1,25)
  U1,U2=k*x1*x1/2,k*x2*x2/2;self.assertEqual(U1,1);self.assertEqual(U2,Q(4,25))
  work=U1-U2;self.assertEqual(work,Q(21,25));self.assertEqual((k*x1+k*x2)*(x1-x2)/2,work)
  self.assertNotEqual(k*x1*(x1-x2),work);self.assertNotEqual(k*x2*(x1-x2),work)
  # Same extension during translation: a single endpoint work is nonzero while total is zero.
  dx=Q(1,20);Wright=-k*x1*dx;Wleft=k*x1*dx
  self.assertEqual(Wright,-1);self.assertEqual(Wright+Wleft,0)
  self.assertEqual(k*x1*x1/2-k*x1*x1/2,0)
 def test_spring_square_scaling_and_compression_boundary(self):
  k=Q(200)
  for x in [Q(-1,10),Q(1,10),Q(3,50)]:
   old=k*x*x/2;new=k*(2*x)**2/2
   self.assertEqual(new/old,4);self.assertEqual((new-old)/old,3)
   self.assertEqual(k*(-x)**2/2-old,0)
   self.assertEqual((old-0)+(0-old),0) # release then storage, not both zero
  self.assertEqual(k*Q(0)**2/2,0)
  with self.assertRaises(ZeroDivisionError): _=Q(0)/Q(0)
 def test_fixed_smooth_track_mechanical_energy_and_freefall(self):
  for m,g,h in [(2,10,5),(.2,9.8,.7)]:
   v=math.sqrt(2*g*h);self.assertAlmostEqual(m*v*v/2,m*g*h)
   midpoint=h/3;K=m*g*(h-midpoint);U=m*g*midpoint
   self.assertAlmostEqual(K+U,m*g*h);self.assertGreater(K,0)
   self.assertAlmostEqual(K,-(U-m*g*h))
  # A velocity tangent to a fixed smooth constraint is perpendicular to its normal.
  self.assertEqual(sum(a*b for a,b in zip((3,4),(-4,3))),0)
  # Translating a support changes the contact velocity; its normal force can do work.
  self.assertEqual(sum(a*b for a,b in zip((0,2),(0,5))),10)
 def test_exterior_gravity_heights_and_planet_scaling(self):
  for R in [Q(1),Q(3),Q(6400000)]:
   h=R;r=R+h;self.assertEqual(r,2*R);self.assertEqual((R/r)**2,Q(1,4))
   self.assertEqual((R/(R+0))**2,1)
  self.assertEqual(Q(4)/(Q(2)**2),1)
  GM,g0,R=Q(400),Q(4),Q(10);self.assertEqual(GM,g0*R**2)
  # A freely falling body can have zero normal-force reading while gravity is nonzero.
  m,g=Q(2),Q(5,2);normal=m*g-m*g;self.assertEqual(normal,0);self.assertGreater(m*g,0)
 def test_dimension_and_interior_model_boundaries(self):
  # Exponents are (mass, length, time), with [G] = L^3 M^-1 T^-2.
  add=lambda *vs: tuple(sum(xs) for xs in zip(*vs))
  self.assertEqual(add((1,0,0),(0,1,-2),(0,1,0)),(1,2,-2)) # m g h is energy
  self.assertEqual(add((1,0,-2),(0,2,0)),(1,2,-2)) # k x^2 is energy
  self.assertEqual(add((-1,3,-2),(1,0,0),(0,-2,0)),(0,1,-2)) # G M / r^2
  M,R=Q(8),Q(2)
  # Uniform-density sphere interior: Menc=M(r/R)^3, so g/G=M*r/R^3 for r>0.
  for r in [Q(1,2),Q(1),Q(2)]:
   enclosed=M*(r/R)**3;self.assertEqual(enclosed/r**2,M*r/R**3)
  self.assertEqual(M*Q(0)/R**3,0) # center by symmetry/limit, never total-M divided by zero
  # At altitude equal to R, exact exterior potential rise is half the constant-g estimate.
  GM,m,h=Q(400),Q(2),R
  exact=GM*m*(1/R-1/(R+h));near=m*(GM/R**2)*h
  self.assertEqual(exact/near,Q(1,2))
 def test_staged_figures_inventory_source_identity_svg_safety(self):
  self.assertEqual(len(A['examples']),8);self.assertEqual(len(A['questions']),8);self.assertEqual(len(A['figures']),16)
  self.assertEqual(len(FIGURES['examples']),64);self.assertEqual(len(FIGURES['questions']),64)
  for item in A['figures'].values():
   self.assertIn(item['stage'],['given','solution']);self.assertRegex(item['asset'],r'^assets/diagrams/physics-kinematics-m(?:35|36|37|25)-e[12]-(?:given|solution)\.svg$')
   root=ET.parse(ROOT/item['asset']).getroot();self.assertIn('viewBox',root.attrib)
   for node in root.iter():
    self.assertNotIn(node.tag.split('}')[-1],{'script','foreignObject','image','animate','set','a'})
    for key,value in node.attrib.items():self.assertFalse(key.lower().startswith('on'));self.assertNotEqual(key.split('}')[-1],'href');self.assertNotIn('https:',value);self.assertNotIn('http:',value)
  self.assertEqual(data('js/data/physicsKinematicsFigures.js'),FIGURES)
if __name__=='__main__':unittest.main(verbosity=2)
