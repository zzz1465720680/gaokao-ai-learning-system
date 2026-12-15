"""Focused runtime-data projection checks; accepted chemistry is not re-reviewed."""
import hashlib
import json
from pathlib import Path
import re
import sys
import unittest
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from content.experiment_eleven import B, KIDS, converted_guide, canonical, read_source


def data(name):
    return json.loads(re.split(r'window\.\w+\s*=\s*', (ROOT / name).read_text(), maxsplit=1)[1].strip().rstrip(';'))


def counts(guides):
    return (len(guides), sum(len(g['examples']) for g in guides), sum(len(e['steps']) for g in guides for e in g['examples']))


class ExperimentEleven(unittest.TestCase):
    def test_protected_sources_original_questions_and_fixed_workflow(self):
        for name, digest in B['protected_files'].items():
            with self.subTest(file=name):
                self.assertEqual(hashlib.sha256((ROOT / name).read_bytes()).hexdigest(), digest)
        c = data('js/data/chemistry.js')
        self.assertEqual(canonical(c), B['chemistry_sha256'])
        self.assertEqual((len(c['cards']), len(c['questions'])), (193, 386))

    def test_shared_core_has_only_explicit_batch_scope_changes(self):
        text = (ROOT / 'js/core/subjects.js').read_text()
        for row in reversed(B['subjects_replacements']):
            self.assertEqual(text.count(row['after']), 1)
            text = text.replace(row['after'], row['before'])
        self.assertEqual(hashlib.sha256(text.encode()).hexdigest(), B['subjects_before_sha256'])

    def test_all_prior_90_science_guides_unchanged(self):
        guides = data('js/data/scienceGuides.js')['guides']
        prior = {k: g for k, g in guides.items() if k not in KIDS}
        self.assertEqual(len(prior), 90)
        self.assertEqual(canonical(prior), B['prior_guides_sha256'])
        self.assertEqual(set(guides) - set(prior), set(KIDS))

    def test_exact_projection_and_original_question_fidelity(self):
        s = data('js/data/scienceGuides.js'); c = data('js/data/chemistry.js')
        for kid in KIDS:
            with self.subTest(kid=kid):
                g = s['guides'][kid]; source = read_source(kid)
                self.assertEqual(g, converted_guide(kid))
                self.assertIs(g['human_reviewed'], False); self.assertEqual(g['status'], 'AUTHOR_DRAFT')
                self.assertEqual(g['scope'], source['scope'] + [x['title'] + '：' + x['body'] for x in source['concepts']])
                for key in ('pitfalls', 'recap', 'sources'):
                    self.assertEqual(g[key], source[key])
                for i, e in enumerate(source['examples']):
                    q = c['questions'][kid + '-APPLY-' + str(i + 1)]
                    self.assertEqual(source['original_questions'][i], q)
                    self.assertEqual(source['original_examples'][i], {'problem': q['prompt'], 'question_id': q['id']})
                    self.assertEqual(e['problem'], q['prompt'])
                    actual = g['examples'][i]
                    self.assertEqual(actual['problem'], e['problem'] + '\n前提与模型：\n' + '\n'.join(e['assumptions']))
                    self.assertEqual(actual['answer'], e['answer'] + '\n自查：\n' + '\n'.join(e['checks']))
                    self.assertEqual([x['body'] for x in actual['steps']], e['steps'])
                    for key in ('assumptions', 'checks', 'transfer'):
                        self.assertEqual(actual[key], e[key])
                self.assertEqual(g['diagram']['description'], source['diagram']['fallback'])
        self.assertIn('content_revision', c['questions']['CHEM-EXPT-0012-APPLY-1'])

    def test_independent_exact_rendered_region_mapping(self):
        guides = data('js/data/scienceGuides.js')['guides']
        # Explicit expectations, independent of adapter extraction and supplements.
        cross = {
            'CHEM-EXPT-0011': ['CHEM-EXPT-0009-APPLY-2'],
            'CHEM-EXPT-0012': ['CHEM-BASE-0018-APPLY-1'],
            'CHEM-EXPT-0022': ['CHEM-PRIN-0008-APPLY-2', 'CHEM-EXPT-0021-APPLY-2'],
        }
        supplement = {'0010', '0012', '0013', '0014', '0021', '0023'}
        for kid in KIDS:
            g = guides[kid]; local = [kid + '-APPLY-1', kid + '-APPLY-2']; extras = cross.get(kid, [])
            self.assertEqual(set(g['concept_review_question_ids']), set(local + extras))
            diagram_extras = extras[:1] if kid.endswith('0022') else extras
            self.assertEqual(set(g['diagram']['review_question_ids']), set(local + diagram_extras))
            row0 = [local[0]] + (extras[:1] if kid.endswith(('0012', '0022')) else [])
            row1 = [local[1]] + ([local[0]] if kid[-4:] in supplement else []) + (extras if kid.endswith(('0011', '0012')) else [])
            self.assertEqual([set(x) for x in g['example_review_question_ids']], [set(row0), set(row1)])
            self.assertEqual(set(g['review_question_ids']), set(local + extras))
            self.assertEqual({row['question_id']: row['scope'] for row in g['cross_question_exposures']}, {qid: 'core-answer' for qid in extras})
            for index in range(2):
                expected = {qid: ('partial-answer' if index == 1 else 'core-answer') for qid in extras if qid in [row0, row1][index]}
                self.assertEqual({row['question_id']: row['scope'] for row in g['example_cross_question_exposures'][index]}, expected)

    def test_supplements_are_grounded_in_accepted_example_text(self):
        locations = [
            ('0010', 'checks', 1, '少量纯水不改变'),
            ('0012', 'steps', 2, 'n剩余Fe2+/5'),
            ('0012', 'steps', 3, 'n算=5'),
            ('0013', 'steps', 2, 'n(S2O3'),
            ('0014', 'steps', 3, '96.00/233.0'),
            ('0021', 'steps', 3, '相同的温度或浓度混杂'),
            ('0023', 'steps', 4, '再扣水蒸气分压'),
        ]
        for suffix, field, index, token in locations:
            self.assertIn(token, read_source('CHEM-EXPT-' + suffix)['examples'][1][field][index])
        s = read_source('CHEM-EXPT-0022')
        self.assertIn('三次结果接近不能替代不加催化剂的对照', s['concepts'][4]['body'])

    def test_static_registry_preserves_prior_code_and_accepted_svg_bytes(self):
        snippet = (ROOT / 'tools/content/experiment_eleven_visual.js').read_text()
        current = (ROOT / 'js/ui/teaching-diagrams.js').read_text()
        self.assertEqual(current.count(snippet), 1)
        restored = current.replace(snippet, '').replace("if(v.kind==='experiment-eleven')return experimentEleven(v);", '')
        self.assertEqual(hashlib.sha256(restored.encode()).hexdigest(), B['diagrams_before_sha256'])
        registry = json.loads(re.search(r'var registry=(.*);', snippet).group(1))
        self.assertEqual(set(registry), set(KIDS))
        for kid in KIDS:
            self.assertEqual(registry[kid]['asset'], B['submissions'][kid]['asset'])
            read_source(kid)

    def test_build_has_only_one_new_adapter(self):
        addition = "    from content.experiment_eleven import extend_guides as extend_experiment_eleven\n    science_out=extend_experiment_eleven(science_out,dataset(ROOT/'js/data/chemistry.js'))\n"
        current = (ROOT / 'tools/build_teaching_guides.py').read_text()
        self.assertEqual(current.count(addition), 1)
        self.assertEqual(hashlib.sha256(current.replace(addition, '').encode()).hexdigest(), B['build_before_sha256'])

    def test_totals_and_current_build_metadata(self):
        s = data('js/data/scienceGuides.js'); gs = list(s['guides'].values())
        self.assertEqual(counts([s['guides'][k] for k in KIDS]), (11, 22, 121))
        self.assertEqual(counts(gs), (101, 202, 1137))
        self.assertEqual(counts([g for g in gs if g['subject'] == 'chemistry']), (57, 114, 614))
        self.assertEqual(counts([g for g in gs if g['subject'] == 'math']), (25, 50, 317))
        self.assertEqual(tuple(s['meta'][k] for k in ('lessons', 'worked_examples', 'worked_steps')), counts(gs))
        self.assertEqual(s['meta']['static_svg_diagrams'], 46)
        e = data('js/data/teachingGuides.js')
        self.assertEqual(counts(list(e['guides'].values())), (141, 331, 1582))
        mirror = json.loads((ROOT / 'docs/recovery/teaching-build.json').read_text())
        self.assertEqual(mirror['science'], s['meta']); self.assertEqual(mirror['english'], e['meta'])


if __name__ == '__main__':
    unittest.main(verbosity=2)
