"""Bounded source, incremental projection, numerical and staged-asset checks."""
from copy import deepcopy
from fractions import Fraction as Q
from pathlib import Path
import json
import math
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from content.physics_energy_orbits import B, D, A, KIDS, counts, dataset, validate, extend_guides, extend_figures, build_assets
NS = '{http://www.w3.org/2000/svg}'


def published(path, head=B['base_head']):
    return subprocess.check_output(['git', 'show', head + ':' + path], cwd=ROOT)


def published_data(path):
    return json.loads(re.split(r'window\.\w+\s*=\s*', published(path).decode(), 1)[1].strip().rstrip(';'))


class EnergyOrbits(unittest.TestCase):
    def test_original_cards_lessons_questions_contexts_revisions(self):
        validate(dataset(ROOT / 'js/data/physics.js'))
        for path in ['js/data/physics.js', 'js/data/chemistry.js']:
            self.assertEqual((ROOT / path).read_bytes(), published(path))

    def test_all_author_and_fixed_packet_files_are_exact(self):
        paths = subprocess.check_output(['git','ls-tree','-r','--name-only','b800e3599355bd2d05a37608b5db075fd763eca7','docs/collaboration'], cwd=ROOT).decode().splitlines()
        paths = [p for p in paths if 'physics-energy-orbits-power-five' in p]
        self.assertEqual(len(paths), 35)
        for path in paths:
            self.assertEqual((ROOT / path).read_bytes(), published(path, 'b800e3599355bd2d05a37608b5db075fd763eca7'), path)

    def test_actual_next_order_and_prerequisites(self):
        p = dataset(ROOT / 'js/data/physics.js'); ready = set(B['prior_physics_ids'])
        self.assertEqual([p['order'].index(k) + 1 for k in KIDS], [40,41,42,43,44])
        self.assertEqual([k for k in p['order'] if k not in ready][:5], list(KIDS))
        for kid in KIDS:
            self.assertTrue(set(B['source_cards'][kid]['prereq']) <= ready)
            ready.add(kid)
        self.assertEqual(next(k for k in p['order'] if k not in ready), 'PHY-MECH-0040')

    def test_fresh_deterministic_incremental_projection_preserves_all_current_guides(self):
        before = published_data('js/data/scienceGuides.js')
        actual = dataset(ROOT / 'js/data/scienceGuides.js')
        expected = extend_guides(before, dataset(ROOT / 'js/data/physics.js'))
        self.assertEqual(actual, expected)
        self.assertEqual({k:actual['guides'][k] for k in before['guides']}, before['guides'])
        self.assertEqual(counts(actual['guides']), [a+b for a,b in zip(B['science_counts'],counts(D['guides']))])
        self.assertEqual(counts({k:g for k,g in actual['guides'].items() if g['subject']=='physics'}), [50,100,754])
        self.assertEqual(len([g for g in actual['guides'].values() if g['subject']=='chemistry']),B['base_inventory']['chemistry'])
        self.assertEqual(counts(D['guides']), [5,10,80])

    def test_unrelated_parallel_subject_addition_survives(self):
        current = published_data('js/data/scienceGuides.js')
        sentinel = deepcopy(next(g for g in current['guides'].values() if g['subject']=='chemistry'))
        sentinel['knowledge_id'] = 'CONTROLLED-PARALLEL-CHEMISTRY'
        current['guides'][sentinel['knowledge_id']] = sentinel
        current['version'] += '+controlled-unrelated-addition'
        delta = counts({sentinel['knowledge_id']:sentinel})
        for key,n in zip(('lessons','worked_examples','worked_steps'),delta):current['meta'][key]+=n
        out = extend_guides(current,dataset(ROOT/'js/data/physics.js'))
        self.assertEqual(out['guides'][sentinel['knowledge_id']],sentinel)
        self.assertEqual(counts(out['guides']),[a+b+c for a,b,c in zip(B['science_counts'],counts(D['guides']),delta)])
        self.assertTrue(out['version'].startswith(current['version']))

    def test_current_figures_are_appended_without_replacement(self):
        current = published_data('js/data/physicsKinematicsFigures.js')
        actual = dataset(ROOT/'js/data/physicsKinematicsFigures.js')
        self.assertEqual(actual,extend_figures(current))
        self.assertEqual({k:actual['figures'][k] for k in current['figures']},current['figures'])
        for name in ['examples','questions','knowledge_ids','new_knowledge_ids']:
            self.assertEqual(actual[name][:len(current[name])],current[name])
        self.assertEqual([len(A[k]) for k in ['examples','questions','figures']],[10,10,20])

    def test_reject_source_change_duplicate_application_and_bad_current_metadata(self):
        p = dataset(ROOT/'js/data/physics.js')
        p['questions'][KIDS[0]+'-practice']['answer'] += ' changed'
        with self.assertRaises(ValueError):validate(p)
        p = dataset(ROOT/'js/data/physics.js')
        with self.assertRaises(ValueError):extend_guides(dataset(ROOT/'js/data/scienceGuides.js'),p)
        current=published_data('js/data/scienceGuides.js');current['meta']['lessons']-=1
        with self.assertRaises(ValueError):extend_guides(current,p)
        with self.assertRaises(ValueError):extend_figures(dataset(ROOT/'js/data/physicsKinematicsFigures.js'))

    def test_staged_assets_have_only_selected_source_groups_and_accessible_text(self):
        for key,f in A['figures'].items():
            root=ET.parse(ROOT/f['asset']).getroot()
            self.assertEqual(root.attrib['role'],'img');self.assertEqual(root.attrib['data-physics-stage'],f['stage'])
            self.assertEqual(root.find(NS+'title').text,f['title']);self.assertEqual(root.find(NS+'desc').text,f['description'])
            self.assertEqual([el.attrib['id'] for el in root.findall(NS+'g')],f['source_stages'])
            self.assertEqual(root.attrib['viewBox'],f"0 0 900 {f['height']}")
            original=ET.parse(ROOT/f['source_asset']).getroot()
            for actual in root.findall(NS+'g'):
                expected=deepcopy(original.find(".//"+NS+"g[@id='"+actual.attrib['id']+"']"))
                expected.attrib['transform']=actual.attrib['transform']
                self.assertEqual(ET.tostring(actual),ET.tostring(expected),'All selected scientific geometry/text retained: '+key)
            if f['stage']=='given':
                self.assertEqual(len(f['source_stages']),1)
                self.assertTrue(f['source_stages'][0].startswith('stage-question-'))
                self.assertNotRegex(f['description'],r'stage-(analysis|conclusion)')
            self.assertIsNone(root.find('.//'+NS+'script'));self.assertIsNone(root.find('.//'+NS+'foreignObject'))
            for el in root.iter():
                for attr,value in el.attrib.items():
                    self.assertFalse(attr.lower().startswith('on'))
                    self.assertFalse('href' in attr and value.startswith(('http:','https:','data:')))

    def test_svg_derivation_is_reproducible(self):
        with tempfile.TemporaryDirectory() as directory:
            temp=Path(directory);(temp/'assets/diagrams').mkdir(parents=True)
            for f in A['figures'].values():
                target=temp/f['source_asset'];target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/f['source_asset'],target)
            build_assets(temp)
            for f in A['figures'].values():self.assertEqual((temp/f['asset']).read_bytes(),(ROOT/f['asset']).read_bytes())

    def test_energy_dissipation_and_no_double_gravity_work(self):
        input_work,mass,distance,friction=Q(50),Q(2),Q(5),Q(4)
        dissipation=friction*distance;kinetic=input_work-dissipation
        self.assertEqual((dissipation,kinetic),(20,30));self.assertEqual(2*kinetic/mass,30)
        self.assertEqual(Q(30)-Q(22),8)
        self.assertIn('温差',D['guides'][KIDS[0]]['concept_review'][2]['body'])

    def test_orbit_state_energy_and_same_point_escape(self):
        gm,mass,r=Q(72),Q(5),Q(3)
        ei=-gm*mass/(2*r);ef=-gm*mass/(4*r)
        self.assertEqual(ef-ei,gm*mass/(4*r))
        dk=-gm*mass/(4*r);dep=gm*mass/(2*r);self.assertEqual(dk+dep,ef-ei)
        self.assertAlmostEqual(math.sqrt(gm/(2*r))/math.sqrt(gm/r),1/math.sqrt(2))
        self.assertAlmostEqual(math.sqrt(2*gm/r)/math.sqrt(gm/r),math.sqrt(2))

    def test_binary_center_to_center_and_common_period(self):
        gm,mass,d=Q(2),Q(3),Q(8);r1=3*d/4;r2=d/4
        self.assertEqual(r1+r2,d);self.assertEqual(mass*r1,3*mass*r2)
        force=3*gm*mass**2/d**2
        self.assertEqual(force/(mass*r1),force/(3*mass*r2))
        self.assertEqual(force/(mass*r1),4*gm*mass/d**3)
        self.assertEqual(r1/r2,3);self.assertEqual(math.sqrt(4**3),8)

    def test_specified_pull_power_and_stable_efficiency(self):
        mass,a,g,t=Q(2),Q(2),Q(10),Q(3);force=mass*(g+a);v=a*t;distance=a*t*t/2
        self.assertEqual((force,force*v,force*distance/t),(24,144,72))
        self.assertEqual(force*distance,mass*v*v/2+mass*g*distance)
        self.assertEqual(Q(400,500),Q(4,5))

    def test_constant_power_positive_speed_and_asymptotic_limit(self):
        power,friction,mass=Q(20000),Q(1000),Q(1000);limit=power/friction
        self.assertEqual((power/Q(10)-friction)/mass,1);self.assertEqual(limit,20)
        # Integrating dt=m*v/[f*(v*-v)]dv yields unbounded time as v approaches v*.
        time=lambda speed:(mass/friction)*(-float(speed-Q(10))-float(limit)*math.log(float((limit-speed)/(limit-Q(10)))))
        self.assertLess(time(Q(19)),time(Q(1999,100)))
        self.assertLess(time(Q(1999,100)),time(Q(1999999,100000)))
        self.assertIn('P/0',D['guides']['PHY-MECH-0033']['examples'][0]['steps'][-1]['body'])

    def test_actual_builder_order_and_current_metadata(self):
        code=(ROOT/'tools/build_teaching_guides.py').read_text()
        self.assertEqual(code.count('science_out=extend_physics_energy_orbits('),1)
        self.assertLess(code.index('science_out=extend_chemistry_silica_carbon_metallurgy('),code.index('science_out=extend_physics_energy_orbits('))
        own="    from content.physics_energy_orbits import extend_guides as extend_physics_energy_orbits, build_figures as build_physics_energy_orbits_figures\n    science_out=extend_physics_energy_orbits(science_out,dataset(ROOT/'js/data/physics.js'))\n    build_physics_energy_orbits_figures(ROOT)\n"
        self.assertEqual(code.replace(own,''),published('tools/build_teaching_guides.py').decode())
        self.assertEqual(code.count('    build_physics_energy_orbits_figures(ROOT)'),1)
        s=dataset(ROOT/'js/data/scienceGuides.js');report=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text())
        self.assertEqual(report['science'],s['meta'])
        before=json.loads(published('docs/recovery/teaching-build.json'))
        self.assertEqual({k:v for k,v in report.items() if k!='science'},{k:v for k,v in before.items() if k!='science'})


if __name__=='__main__':unittest.main(verbosity=2)
