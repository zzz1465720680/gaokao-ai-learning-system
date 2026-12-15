"""Fresh bounded checks for reconstructed satellite lessons; no legacy PASS reuse."""
from pathlib import Path
from copy import deepcopy
from fractions import Fraction as Q
import json,re,sys,math,unittest,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content.physics_satellite_energy import B,D,F,A,KIDS,counts,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
class SatelliteEnergy(unittest.TestCase):
 def test_frozen_card_lesson_question_and_original_fidelity(self):validate(data('js/data/physics.js'))
 def test_actual_order_prerequisites_next_gap(self):
  p=data('js/data/physics.js');s=data('js/data/scienceGuides.js');ready=set(s['guides'])-set(KIDS)-set(s.get('physics_energy_orbits_extension',{}).get('knowledge_ids',[]))
  self.assertEqual([k for k in p['order'] if k not in ready][:4],list(KIDS))
  for kid in KIDS:self.assertTrue(set(B['source_cards'][kid]['prereq'])<=ready);ready.add(kid)
  self.assertEqual(next(k for k in p['order'] if k not in ready),'PHY-MECH-0039')
 def test_counts_schema_source_training_and_substantive_steps(self):
  s=data('js/data/scienceGuides.js');expected=[a+b for a,b in zip(B['science_counts'],counts(D['guides']))]
  for name in ['chemistry_matter_particles_extension','chemistry_molar_concentration_extension','chemistry_solution_ionic_extension','chemistry_conservation_redox_extension','chemistry_composition_sodium_extension','chemistry_carbonate_aluminium_extension','chemistry_iron_copper_extension','chemistry_halogens_sulfur_extension','chemistry_sulfur_nitrogen_extension','chemistry_ammonia_nitric_silicon_extension','chemistry_silica_carbon_metallurgy_extension','chemistry_reaction_energy_extension','chemistry_reaction_rates_extension']:
   if name in s:
    ext=s[name];rows={kid:s['guides'][kid] for kid in ext['knowledge_ids']};self.assertTrue(all(g['subject']=='chemistry' for g in rows.values()));delta=counts(rows);self.assertEqual(delta,[len(ext['knowledge_ids']),ext['worked_examples'],ext['worked_steps']]);expected=[a+b for a,b in zip(expected,delta)]
  physics_expected=[45,90,674]
  if 'physics_energy_orbits_extension' in s:
   ext=s['physics_energy_orbits_extension'];delta=counts({kid:s['guides'][kid] for kid in ext['knowledge_ids']})
   self.assertEqual(delta,[5,10,80]);expected=[a+b for a,b in zip(expected,delta)];physics_expected=[a+b for a,b in zip(physics_expected,delta)]
  self.assertEqual(counts(s['guides']),expected);self.assertEqual(counts({k:g for k,g in s['guides'].items() if g['subject']=='physics'}),physics_expected);self.assertEqual(counts(D['guides']),[4,8,64])
  for k,g in D['guides'].items():
   self.assertIsInstance(g['scope'],list);self.assertEqual(len(g['concept_review']),10);self.assertFalse(g['human_reviewed']);self.assertEqual(s['guides'][k],g)
   for c in g['concept_review']:self.assertGreater(len(c['body']),40);self.assertIn(c['title']+'：'+c['body'],g['scope'])
   for i,e in enumerate(g['examples']):
    self.assertEqual(e['question_preview'],e['problem']);self.assertEqual(e['source_kind'],'original-mother-example' if i==0 else 'original-training-question')
    for step in e['steps']:self.assertGreater(len(step['body']),40)
 def test_prior_energy_guides_remain_identical(self):
  from content.physics_energy_gravitation import D as prior
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in prior['guides']},prior['guides'])
 def test_regions_exact_current_matrix_and_new_contacts(self):
  m=json.loads((ROOT/'docs/reviews/physics-satellite-energy-four-20261005/region-matrix.json').read_text())
  for k,g in D['guides'].items():
   self.assertEqual([g['concept_review_question_ids'],*g['example_review_question_ids'],g['diagram']['review_question_ids']],m[k]['regions']);self.assertEqual([[x['question_id'],x['knowledge_id'],x['scope']] for x in g['cross_question_exposures']],m[k]['cross'])
  self.assertEqual(sum(len(r) for v in m.values() for r in v['regions']),41);self.assertEqual(sum(len(v['cross']) for v in m.values()),14)
  self.assertIn('PHY-SYN-0001-check',m['PHY-MECH-0038']['regions'][2]);self.assertIn('PHY-SYN-0008-check',m['PHY-MECH-0038']['regions'][0]);self.assertIn('PHY-MECH-0014-check',m['PHY-MECH-0038']['regions'][0])
 def test_reject_mutated_source_and_duplicate_application(self):
  for kind in ['question','card','lesson']:
   p=data('js/data/physics.js')
   if kind=='question':p['questions'][KIDS[0]+'-practice']['answer']='changed'
   elif kind=='card':next(c for c in p['cards'] if c['id']==KIDS[0])['examples'][0]['zh']='changed'
   else:next(c for c in p['lessons'] if c['id']==KIDS[0])['title']='changed'
   with self.assertRaises(ValueError):validate(p)
  with self.assertRaises(ValueError):extend_guides(data('js/data/scienceGuides.js'),data('js/data/physics.js'))
 def test_circular_radius_ratios_and_mass_cancellation(self):
  r1,r2=Q(1),Q(4);self.assertEqual(math.sqrt(r2/r1),2);self.assertEqual((r2/r1)**2,16);self.assertEqual(float((r1/r2))**1.5,Q(1,8))
  GM,r=Q(180),Q(5)
  for m in [Q(1),Q(3),Q(7)]:self.assertEqual((GM*m/r**2)*r/m,GM/r)
 def test_near_surface_and_dimension_checks(self):
  G,M,R=Q(1),Q(100),Q(10);g=G*M/R**2;self.assertEqual(g*R,G*M/R)
  for h in [0,1,10]:self.assertLessEqual(G*M/(R+h),g*R)
  add=lambda a,b:tuple(x+y for x,y in zip(a,b));self.assertEqual(add((0,1,-2),(0,1,0)),(0,2,-2))
 def test_kepler_apsides_period_and_curvature(self):
  rp,ra=Q(2),Q(6);a=(rp+ra)/2;self.assertEqual(a,4);self.assertEqual(ra/rp,3);self.assertEqual(a**3,4**3);self.assertAlmostEqual(math.sqrt(Q(1,9)**3),float(Q(1,27)))
  # At ellipse end, rho=b^2/a while focal distance=a-c, distinct for noncircle.
  a,c=Q(4),Q(2);rho=(a*a-c*c)/a;self.assertEqual(rho,3);self.assertNotEqual(rho,a-c)
 def test_geostationary_radius_and_ground_speed(self):
  GM,omega2=Q(1000),Q(1);r=10
  for m in [1,3]:self.assertEqual(GM*m/r**2,m*omega2*r)
  R=Q(2);self.assertGreater(r/R,1);self.assertNotEqual(r/R,1)
 def test_friction_belt_work_heat_and_fixed_surface(self):
  f,sbelt,sblock=Q(3),Q(6),Q(4);wb=f*sblock;wt=-f*sbelt;heat=f*(sbelt-sblock)
  self.assertEqual((wb,wt,heat),(12,-18,6));self.assertEqual(wb+wt,-heat);self.assertNotEqual(abs(wb),heat)
  self.assertEqual(Q(2)*Q(5),10);self.assertEqual(-Q(2)*Q(5),-10)
 def test_friction_reversal_static_pair_and_zero_other_work(self):
  f=3;relative_segments=[2,-1];self.assertEqual(sum(f*abs(x) for x in relative_segments),9);self.assertNotEqual(sum(f*abs(x) for x in relative_segments),f*abs(sum(relative_segments)))
  # Ideal non-slipping contact shares contact-point velocity, so pair powers cancel.
  self.assertEqual(4*5+(-4)*5,0);self.assertGreater(4*5,0)
 def test_registry_staging_exact_original_and_svg_safety(self):
  self.assertEqual(len(A['figures']),16);self.assertEqual(len(A['examples']),8);self.assertEqual(len(A['questions']),8)
  ns='{http://www.w3.org/2000/svg}'
  for k,f in A['figures'].items():
   p=ROOT/f['asset'];x=ET.parse(p).getroot();self.assertEqual(x.attrib['role'],'img');self.assertEqual(f['stage'],k.rsplit('-',1)[1]);self.assertEqual(int(x.attrib['width']),800)
   self.assertIsNotNone(x.find(ns+'title'));self.assertIsNotNone(x.find(ns+'desc'));self.assertIsNone(x.find('.//'+ns+'script'));self.assertIsNone(x.find('.//'+ns+'foreignObject'))
   for el in x.iter():
    for attr,val in el.attrib.items():self.assertFalse(attr.lower().startswith('on'));self.assertFalse(('href' in attr) and val.startswith(('http:','https:','data:')))
  for q in A['questions']:self.assertEqual(q['given'],None if q['question_id'].endswith('-check') else f"m{int(q['question_id'].split('-')[2])}-e2-given")
 def test_registry_preserves_all_previous_figure_objects(self):
  from content.physics_energy_gravitation import F as old
  self.assertEqual({k:F['figures'][k] for k in old['figures']},old['figures'])
  for name in ['examples','questions','knowledge_ids','new_knowledge_ids']:self.assertEqual(F[name][:len(old[name])],old[name])
 def test_module_generator_integration_and_narrow_allowlist(self):
  s=(ROOT/'tools/build_teaching_guides.py').read_text();self.assertEqual(s.count('science_out=extend_physics_satellite_energy('),1);self.assertEqual(s.count('    build_physics_satellite_energy_figures(ROOT)'),1)
  for k in KIDS:self.assertIn(k,(ROOT/'js/core/subjects.js').read_text())
 def test_teaching_build_inventory_mirrors_science_meta(self):
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());s=data('js/data/scienceGuides.js');self.assertEqual(b['science'],s['meta'])
if __name__=='__main__':unittest.main(verbosity=2)
