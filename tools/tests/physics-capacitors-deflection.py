"""Bounded runtime projection/source fidelity tests, not a second scientific review."""
from copy import deepcopy
from pathlib import Path
import json
import os
import re
import subprocess
import sys
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from content.physics_capacitors_deflection import B, D, A, KIDS, counts, dataset, validate, extend_guides, extend_figures
NS = '{http://www.w3.org/2000/svg}'
BASELINE = Path(os.environ.get('QA_BASELINE_DIR', str(ROOT / '.baseline')))


def original(path):
    fixture = BASELINE / path
    if not fixture.is_file():
        fixture = ROOT / '.qa/capacitors-runtime/baseline' / path
    if fixture.is_file():
        return fixture.read_bytes()
    return subprocess.check_output(['git', 'show', B['base_head'] + ':' + path], cwd=ROOT)


def old_data(path):
    return json.loads(re.split(r'window\.\w+\s*=\s*', original(path).decode(), 1)[1].strip().rstrip(';'))


class PotentialConductors(unittest.TestCase):
    def test_original_source_data_unchanged(self):
        for path in ['js/data/physics.js', 'js/data/chemistry.js']:
            self.assertEqual((ROOT / path).read_bytes(), original(path), path)
        validate(dataset(ROOT / 'js/data/physics.js'))

    def test_exact_next_order_prerequisites_and_old_guides_preserved(self):
        before = old_data('js/data/scienceGuides.js')
        after = dataset(ROOT / 'js/data/scienceGuides.js')
        physics = dataset(ROOT / 'js/data/physics.js')
        ready = set(before['guides'])
        self.assertEqual([kid for kid in physics['order'] if kid not in ready][:len(KIDS)], list(KIDS))
        for kid in KIDS:
            self.assertLessEqual(set(B['source_cards'][kid]['prereq']), ready)
            ready.add(kid)
        for kid, guide in before['guides'].items():
            self.assertEqual(after['guides'][kid], guide, kid)
        expected = extend_guides(before, physics)
        for kid in KIDS:
            self.assertEqual(after['guides'][kid], expected['guides'][kid], kid)
        # Other subjects may publish after the fixed physics baseline. They
        # may append guides, but cannot replace any old guide or add physics.
        parallel = {kid: guide for kid, guide in after['guides'].items() if kid not in expected['guides']}
        self.assertTrue(all(guide['subject'] != 'physics' and not kid.startswith('PHY-') for kid, guide in parallel.items()))
        self.assertEqual(counts(after['guides']), [a+b for a,b in zip(counts(expected['guides']), counts(parallel))])
        self.assertEqual([after['meta'][key] for key in ('lessons', 'worked_examples', 'worked_steps')], counts(after['guides']))
        self.assertEqual(len([g for g in after['guides'].values() if g['subject']=='physics']), 69)
        extension = 'physics_capacitors_deflection_extension'
        self.assertEqual(after[extension], expected[extension])
        if not parallel:
            self.assertEqual(after, expected)

    def test_unrelated_parallel_chemistry_append_and_duplicate_guard(self):
        before = old_data('js/data/scienceGuides.js')
        before['guides']['CHEM-SYNTHETIC-PARALLEL'] = {'subject':'chemistry','examples':[{'steps':[{'body':'SYNTHETIC'}]}],'unknown_keep':True}
        for key, n in zip(['lessons','worked_examples','worked_steps'], counts(before['guides'])):
            before['meta'][key] = n
        out = extend_guides(before, dataset(ROOT / 'js/data/physics.js'))
        for kid, guide in before['guides'].items():
            self.assertEqual(out['guides'][kid], guide, kid)
        with self.assertRaises(ValueError):
            extend_guides(out, dataset(ROOT / 'js/data/physics.js'))

    def test_authored_steps_original_questions_and_region_contract(self):
        physics = dataset(ROOT / 'js/data/physics.js')
        matrix = json.loads((ROOT / 'docs/reviews/physics-capacitors-deflection-runtime-four-20261006/region-matrix.json').read_text())['lessons']
        for kid in KIDS:
            guide = D['guides'][kid]
            author = json.loads((ROOT / guide['source_refs'][0]).read_text())
            self.assertFalse(guide['human_reviewed'])
            self.assertNotIn(kid+'-mother', physics['questions'])
            for index, (example, raw) in enumerate(zip(guide['examples'], author['examples'])):
                self.assertEqual(example['problem'], raw['problem'] if index==0 else '【原创训练题】'+raw['problem'])
                card = B['source_cards'][kid]
                self.assertEqual(example['answer'], card['examples'][0]['analysis'] if index == 0 else card['trainItems'][1])
                self.assertIn(raw['answer'], example['steps'][-1]['body'])
                self.assertEqual(len(example['steps']), 8)
                for step_index, step in enumerate(raw['steps']):
                    self.assertIn(step, example['steps'][step_index]['body'])
                self.assertEqual(example['reference_examples_contract'], 'physics-capacitors-deflection-four-v1')
                self.assertEqual(example['same_question_exposures'], matrix[kid]['example-'+str(index)]['same'])
                self.assertEqual(example['reference_examples'], matrix[kid]['example-'+str(index)]['mothers'])
                self.assertEqual(guide['example_cross_question_exposures'][index], matrix[kid]['example-'+str(index)]['cross'])

    def test_all_twenty_assets_are_exact_separate_stages_with_accessible_text(self):
        self.assertEqual(len(A['figures']), 17)
        for key, figure in A['figures'].items():
            source = ET.parse(ROOT / figure['source_asset']).getroot()
            svg = ET.parse(ROOT / figure['asset']).getroot()
            self.assertEqual([n.attrib['id'] for n in svg.findall(NS+'g')], figure['source_stages'])
            for node in svg.findall(NS+'g'):
                raw = deepcopy(source.find('.//'+NS+"g[@id='"+node.attrib['id']+"']"))
                shown = deepcopy(node)
                raw.attrib.pop('transform', None)
                shown.attrib.pop('transform', None)
                self.assertEqual(ET.tostring(raw), ET.tostring(shown), key)
            self.assertEqual(svg.find(NS+'title').text, figure['title'])
            self.assertEqual(svg.find(NS+'desc').text, figure['description'])
            if figure['stage']=='given':
                self.assertTrue(all('stage-question-' in stage for stage in figure['source_stages']))
                self.assertNotIn('stage-conclusion-', figure['description'])
        before = old_data('js/data/physicsKinematicsFigures.js')
        after = dataset(ROOT / 'js/data/physicsKinematicsFigures.js')
        self.assertEqual(after, extend_figures(before))
        for key, figure in before['figures'].items():
            self.assertEqual(after['figures'][key], figure, key)
        self.assertEqual(sorted(q['question_id'] for q in A['questions']), sorted(kid+'-practice' for kid in KIDS))
        for question in A['questions']:
            self.assertEqual(question['given'], 'em'+question['question_id'].split('-')[2][-2:]+'-e2-given')
            raw = dataset(ROOT / 'js/data/physics.js')['questions'][question['question_id']]
            self.assertEqual((question['prompt'],question['context']), (raw['prompt'],raw.get('context','')))

    def test_previous_em4_em5_partial_contact_is_exactly_preserved(self):
        before = old_data('js/data/scienceGuides.js')['guides']['PHY-EM-0004']
        after = dataset(ROOT / 'js/data/scienceGuides.js')['guides']['PHY-EM-0004']
        self.assertEqual(after, before)
        edge = next(edge for edge in after['example_cross_question_exposures'][1] if edge['question_id']=='PHY-EM-0005-practice')
        self.assertEqual(edge['scope'], 'partial-answer')


if __name__ == '__main__':
    unittest.main()
