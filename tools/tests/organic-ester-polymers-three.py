"""Focused integration checks for the already accepted three-lesson source."""
import hashlib
import json
from pathlib import Path
import re
import sys
import unittest
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from content.organic_ester_polymers_three import B, KIDS, converted_guide, canonical, read_source

def data(name):
    return json.loads(re.split(r'window\.\w+\s*=\s*', (ROOT / name).read_text(), maxsplit=1)[1].strip().rstrip(';'))

def counts(guides):
    return (len(guides), sum(len(g['examples']) for g in guides), sum(len(e['steps']) for g in guides for e in g['examples']))

class EsterPolymersThree(unittest.TestCase):
    def test_protected_production_and_chemistry_corpus(self):
        for name, digest in B['protected_files'].items():
            with self.subTest(file=name):
                self.assertEqual(hashlib.sha256((ROOT / name).read_bytes()).hexdigest(), digest)
        c = data('js/data/chemistry.js')
        self.assertEqual(canonical(c), B['chemistry_sha256'])
        self.assertEqual((len(c['cards']), len(c['questions'])), (193, 386))

    def test_only_three_scoped_ids_change_shared_core(self):
        text = (ROOT / 'js/core/subjects.js').read_text()
        self.assertEqual(text.count(B['subjects_updated_predicate']), 1)
        restored = text.replace(B['subjects_updated_predicate'], B['subjects_original_predicate'])
        self.assertEqual(hashlib.sha256(restored.encode()).hexdigest(), B['subjects_before_sha256'])

    def test_all_prior_70_guides_unchanged(self):
        guides = data('js/data/scienceGuides.js')['guides']
        prior = {k: g for k, g in guides.items() if k not in KIDS}
        self.assertEqual(len(prior), 70)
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

    def test_explicit_independent_region_expectations(self):
        s = data('js/data/scienceGuides.js')['guides']
        own = lambda kid, n: kid + '-APPLY-' + str(n)
        external = ['CHEM-PRIN-0008-APPLY-1', 'CHEM-ORGC-0031-APPLY-1']
        for kid in KIDS:
            g = s[kid]; local = [own(kid, 1), own(kid, 2)]
            expected = local + (external if kid.endswith('0021') else [])
            for actual in [g['concept_review_question_ids'], g['diagram']['review_question_ids'], g['review_question_ids']]:
                self.assertEqual(set(actual), set(expected))
            rows = ([[local[0], external[1]], [local[1], external[0]]] if kid.endswith('0021') else
                    [[local[0]], [local[1]]] if kid.endswith('0027') else [local, local])
            self.assertEqual([set(x) for x in g['example_review_question_ids']], [set(x) for x in rows])
        edges = s['CHEM-ORGC-0021']['cross_question_exposures']
        self.assertEqual({e['question_id']: e['scope'] for e in edges}, {external[0]: 'core-answer', external[1]: 'partial-answer'})
        for kid in ['CHEM-ORGC-0027', 'CHEM-ORGC-0028']:
            self.assertNotIn('cross_question_exposures', s[kid])

    def test_svg_registry_is_fixed_and_embedded_exactly(self):
        snippet = (ROOT / 'tools/content/organic_ester_polymers_three_visual.js').read_text()
        self.assertEqual((ROOT / 'js/ui/teaching-diagrams.js').read_text().count(snippet), 1)
        registry = json.loads(re.search(r'var registry=(.*);', snippet).group(1))
        self.assertEqual(set(registry), set(KIDS))
        for kid in KIDS:
            self.assertEqual(registry[kid]['asset'], B['submissions'][kid]['asset'])
            read_source(kid)  # Includes accepted SVG byte identity with runtime asset.

    def test_runtime_totals_and_current_build_metadata(self):
        s = data('js/data/scienceGuides.js'); gs = list(s['guides'].values())
        self.assertEqual(counts([s['guides'][k] for k in KIDS]), (3, 6, 36))
        self.assertEqual(counts(gs), (73, 146, 786))
        self.assertEqual(counts([g for g in gs if g['subject'] == 'chemistry']), (41, 82, 434))
        self.assertEqual(tuple(s['meta'][k] for k in ('lessons', 'worked_examples', 'worked_steps')), counts(gs))
        e = data('js/data/teachingGuides.js')
        self.assertEqual(counts(list(e['guides'].values())), (141, 331, 1582))
        mirror = json.loads((ROOT / 'docs/recovery/teaching-build.json').read_text())
        self.assertEqual(mirror['science'], s['meta']); self.assertEqual(mirror['english'], e['meta'])

if __name__ == '__main__':
    unittest.main(verbosity=2)
