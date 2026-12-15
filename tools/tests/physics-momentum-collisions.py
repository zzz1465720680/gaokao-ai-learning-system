"""Bounded PR18 fidelity, append-only projection and staged-asset checks."""
from copy import deepcopy
from fractions import Fraction as Q
from pathlib import Path
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from content.physics_momentum_collisions import B, D, A, KIDS, AUTHOR_HEAD, counts, dataset, validate, extend_guides, extend_figures, build_assets
NS = '{http://www.w3.org/2000/svg}'


def published(path, head=B['base_head']):
    return subprocess.check_output(['git', 'show', head + ':' + path], cwd=ROOT)


def baseline_data(path):
    return json.loads(re.split(r'window\.\w+\s*=\s*', published(path).decode(), 1)[1].strip().rstrip(';'))


class MomentumCollisions(unittest.TestCase):
    def test_original_sources_context_and_revisions_untouched(self):
        validate(dataset(ROOT / 'js/data/physics.js'))
        for path in ('js/data/physics.js', 'js/data/chemistry.js'):
            self.assertEqual((ROOT/path).read_bytes(), published(path))
        snapshot = json.loads((ROOT/'docs/collaboration/sources/physics-momentum-collisions-five/source-snapshot.json').read_text())
        for kid in KIDS:
            self.assertEqual(snapshot['lessons'][kid]['source_object'], {'card':B['source_cards'][kid],'lesson':B['source_lessons'][kid]})
        for qid, original in B['source_questions'].items():
            self.assertEqual(original, snapshot['questions'][qid])

    def test_all_35_author_packet_and_delivery_files_are_retained_exactly(self):
        paths = subprocess.check_output(['git','ls-tree','-r','--name-only',AUTHOR_HEAD,'docs/collaboration'], cwd=ROOT).decode().splitlines()
        paths = [p for p in paths if 'physics-momentum-collisions-five' in p]
        self.assertEqual(len(paths), 35)
        for path in paths:
            self.assertEqual((ROOT/path).read_bytes(), published(path, AUTHOR_HEAD), path)
        author = json.loads((ROOT/'docs/collaboration/submissions/physics-momentum-collisions-five/PHY-MECH-0041/lesson.json').read_text())
        reason = next(r for r in author['exposure']['other_text']['reasons'] if r['question_id']=='PHY-MECH-0041-mother')
        self.assertIn('[core-answer]',reason['reason'])
        self.assertIn('35N',reason['excerpt'])

    def test_append_only_inventory_and_next_order_skip_existing_0044(self):
        physics = dataset(ROOT/'js/data/physics.js')
        before = baseline_data('js/data/scienceGuides.js')
        after = dataset(ROOT/'js/data/scienceGuides.js')
        self.assertEqual(after, extend_guides(before, physics))
        self.assertEqual({k:after['guides'][k] for k in before['guides']}, before['guides'])
        self.assertEqual(counts(D['guides']),[5,10,80])
        self.assertEqual(counts({k:g for k,g in after['guides'].items() if g['subject']=='physics'}),[55,110,834])
        self.assertEqual(sum(g['subject']=='chemistry' for g in after['guides'].values()),144)
        self.assertEqual([k for k in physics['order'] if k not in before['guides']][:5],list(KIDS))
        self.assertIn('PHY-MECH-0044',before['guides'])
        self.assertEqual(after['guides']['PHY-MECH-0044'],before['guides']['PHY-MECH-0044'])
        self.assertEqual(next(k for k in physics['order'] if k not in after['guides']),'PHY-MECH-0046')
        self.assertEqual(json.loads((ROOT/'docs/recovery/teaching-build.json').read_text())['science'],after['meta'])

    def test_unrelated_subject_increment_is_preserved_and_repeat_is_rejected(self):
        current = baseline_data('js/data/scienceGuides.js')
        sentinel = deepcopy(next(g for g in current['guides'].values() if g['subject']=='chemistry'))
        sentinel['knowledge_id']='CONTROLLED-PARALLEL-CHEMISTRY'
        current['guides'][sentinel['knowledge_id']]=sentinel
        for key,n in zip(('lessons','worked_examples','worked_steps'),counts({sentinel['knowledge_id']:sentinel})):
            current['meta'][key]+=n
        out=extend_guides(current,dataset(ROOT/'js/data/physics.js'))
        self.assertEqual(out['guides'][sentinel['knowledge_id']],sentinel)
        with self.assertRaises(ValueError):extend_guides(out,dataset(ROOT/'js/data/physics.js'))
        current['meta']['lessons']-=1
        with self.assertRaises(ValueError):extend_guides(current,dataset(ROOT/'js/data/physics.js'))

    def test_figures_append_without_changing_any_current_mapping(self):
        before=baseline_data('js/data/physicsKinematicsFigures.js')
        after=dataset(ROOT/'js/data/physicsKinematicsFigures.js')
        self.assertEqual(after,extend_figures(before))
        self.assertEqual({k:after['figures'][k] for k in before['figures']},before['figures'])
        for key in ('knowledge_ids','new_knowledge_ids','examples','questions'):
            self.assertEqual(after[key][:len(before[key])],before[key])
        self.assertEqual([len(A[k]) for k in ('examples','questions','figures')],[10,10,20])
        with self.assertRaises(ValueError):extend_figures(after)

    def test_staged_assets_have_exact_selected_geometry_and_no_hidden_solution(self):
        for key,f in A['figures'].items():
            svg=ET.parse(ROOT/f['asset']).getroot()
            self.assertEqual(svg.attrib['data-physics-stage'],f['stage'])
            self.assertEqual(svg.find(NS+'title').text,f['title'])
            self.assertEqual(svg.find(NS+'desc').text,f['description'])
            self.assertEqual([g.attrib['id'] for g in svg.findall(NS+'g')],f['source_stages'])
            original=ET.parse(ROOT/f['source_asset']).getroot()
            for g in svg.findall(NS+'g'):
                expected=deepcopy(original.find(".//"+NS+"g[@id='"+g.attrib['id']+"']"))
                expected.attrib['transform']=g.attrib['transform']
                self.assertEqual(ET.tostring(g),ET.tostring(expected),key)
            if f['stage']=='given':
                self.assertEqual(f['source_stages'],['stage-question-'+key.split('-e')[1][0]])
                self.assertNotRegex(ET.tostring(svg).decode(),r'stage-(analysis|conclusion)|35N|3E/4|E/4|Δp=|N̄=')
            self.assertIsNone(svg.find('.//'+NS+'script'))
            self.assertIsNone(svg.find('.//'+NS+'foreignObject'))
            for element in svg.iter():
                for attr,value in element.attrib.items():
                    self.assertFalse(attr.lower().startswith('on'))
                    self.assertFalse('href' in attr and value.startswith(('http:','https:','data:')))

    def test_assets_rebuild_exactly_from_retained_author_panels(self):
        with tempfile.TemporaryDirectory() as directory:
            temp=Path(directory);(temp/'assets/diagrams').mkdir(parents=True)
            for f in A['figures'].values():
                target=temp/f['source_asset'];target.parent.mkdir(parents=True,exist_ok=True)
                shutil.copyfile(ROOT/f['source_asset'],target)
            build_assets(temp)
            for f in A['figures'].values():self.assertEqual((temp/f['asset']).read_bytes(),(ROOT/f['asset']).read_bytes())

    def test_partial_and_core_scopes_remain_distinct_for_same_and_cross_questions(self):
        g=D['guides']['PHY-MECH-0040']
        self.assertEqual(next(e for e in g['example_same_question_exposures'][1] if e['question_id']=='PHY-MECH-0040-check')['scope'],'partial-answer')
        self.assertEqual(next(e for e in g['concept_same_question_exposures'] if e['question_id']=='PHY-MECH-0040-check')['scope'],'core-answer')
        g=D['guides']['PHY-MECH-0041']
        self.assertEqual(g['concept_reference_examples'][0]['scope'],'core-answer')
        self.assertIn('35N',g['concept_reference_examples'][0]['detail'])
        g=D['guides']['PHY-MECH-0042']
        self.assertEqual(next(e for e in g['example_same_question_exposures'][0] if e['question_id']=='PHY-MECH-0042-practice')['scope'],'partial-answer')
        self.assertEqual(next(e for e in g['example_same_question_exposures'][1] if e['question_id']=='PHY-MECH-0042-practice')['scope'],'core-answer')
        self.assertEqual(next(e for e in g['concept_cross_question_exposures'] if e['question_id']=='PHY-MECH-0044-check')['scope'],'core-answer')
        self.assertEqual(next(e for e in g['example_cross_question_exposures'][0] if e['question_id']=='PHY-MECH-0044-check')['scope'],'partial-answer')

    def test_vector_change_impulse_and_inelastic_energy(self):
        self.assertEqual(Q(1,5)*(Q(-3)-Q(5)),Q(-8,5))
        self.assertEqual(Q(1,2)*(Q(2)-Q(-4)),3)
        gravity_impulse=-Q(1,2)*10*Q(1,10)
        self.assertEqual((Q(3)-gravity_impulse)/Q(1,10),35)
        self.assertEqual(Q(1,2)*Q(1,5)*40,4)
        v=(1*6+2*0)/Q(3)
        self.assertEqual(v,2)
        self.assertEqual(Q(1,2)*1*6**2-Q(1,2)*3*v**2,12)

    def test_elastic_collision_separation_and_compression(self):
        for masses,initial,final in [((1,2),(6,0),(-2,4)),((1,1),(3,-1),(-1,3))]:
            m1,m2=masses;u1,u2=initial;v1,v2=final
            self.assertEqual(m1*u1+m2*u2,m1*v1+m2*v2)
            self.assertEqual(m1*u1*u1+m2*u2*u2,m1*v1*v1+m2*v2*v2)
            self.assertEqual(v2-v1,u1-u2)
            self.assertGreater(v2-v1,0)
            common=Q(m1*u1+m2*u2,m1+m2)
            compressed=Q(1,2)*(m1+m2)*common**2
            initial_k=Q(1,2)*(m1*u1*u1+m2*u2*u2)
            self.assertLess(compressed,initial_k)

    def test_explosion_energy_and_moving_initial_recoil_remain_conditional(self):
        m,E=Q(2),Q(8)
        k1,k2=3*E/4,E/4
        self.assertEqual(k1+k2,E)
        self.assertEqual(2*m*k1,2*3*m*k2)
        M,m,u=Q(4),Q(1),Q(5)
        for V0 in (Q(0),Q(3)):
            V=V0-m*u/(M+m)
            self.assertEqual((M+m)*V0,M*V+m*(V+u))
            self.assertLess(V-V0,0)
            if V0:self.assertGreater(V,0)
        g=D['guides']['PHY-MECH-0045']
        self.assertNotIn('content_revision',g['examples'][1])
        self.assertNotIn('answer_revision',g['examples'][1])
        self.assertIn('仍可向右行',g['examples'][1]['steps'][6]['body'])


if __name__=='__main__':
    result=unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(MomentumCollisions))
    print(json.dumps({'suite':'physics-momentum-collisions','total':result.testsRun,'passed':result.wasSuccessful(),'full_repository_suite':False}))
    sys.exit(not result.wasSuccessful())
