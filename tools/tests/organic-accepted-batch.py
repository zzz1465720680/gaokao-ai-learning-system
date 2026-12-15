"""Focused data fidelity and exact shared-code scope; no browser/science certification."""
import hashlib
import json
from pathlib import Path
import re
import sys
import unittest
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from content.organic_accepted_batch import B, KIDS, converted_guide, canonical, read_source

def data(name):
    return json.loads(re.split(r'window\.\w+\s*=\s*', (ROOT / name).read_text(), maxsplit=1)[1].strip().rstrip(';'))

class AcceptedBatch(unittest.TestCase):
    def test_frozen_corpus_and_other_production_files(self):
        for name, digest in B['protected_files'].items():
            with self.subTest(file=name):
                self.assertEqual(hashlib.sha256((ROOT / name).read_bytes()).hexdigest(), digest)
        self.assertEqual(canonical(data('js/data/chemistry.js')), B['chemistry_sha256'])

    def test_only_scoped_whitelist_changes_shared_core(self):
        text = (ROOT / 'js/core/subjects.js').read_text()
        self.assertEqual(text.count(B['subjects_updated_predicate']), 1)
        restored = text.replace(B['subjects_updated_predicate'], B['subjects_original_predicate'])
        self.assertEqual(hashlib.sha256(restored.encode()).hexdigest(), B['subjects_before_sha256'])

    def test_prior_58_science_guides_unchanged(self):
        s = data('js/data/scienceGuides.js')
        self.assertEqual(set(s['guides']), set(B['prior_guide_hashes']) | set(KIDS))
        self.assertEqual(len(B['prior_guide_hashes']), 58)
        for kid, digest in B['prior_guide_hashes'].items():
            self.assertEqual(canonical(s['guides'][kid]), digest)

    def test_exact_converted_sources_and_original_questions(self):
        s = data('js/data/scienceGuides.js'); c = data('js/data/chemistry.js')
        for kid in KIDS:
            with self.subTest(kid=kid):
                g = s['guides'][kid]; source = read_source(kid)
                self.assertEqual(g, converted_guide(kid))
                self.assertFalse(g['human_reviewed']); self.assertEqual(g['status'], 'AUTHOR_DRAFT')
                for i, e in enumerate(source['examples']):
                    self.assertEqual(e['problem'], c['questions'][kid + '-APPLY-' + str(i + 1)]['prompt'])
                    actual = g['examples'][i]
                    self.assertEqual(actual['problem'], e['problem'] + '\n前提与模型：\n' + '\n'.join(e['assumptions']))
                    self.assertEqual(actual['answer'], e['answer'] + '\n自查：\n' + '\n'.join(e['checks']))
                    self.assertEqual([x['body'] for x in actual['steps']], [x['body'] if isinstance(x, dict) else x for x in e['steps']])
                    for key in ('assumptions', 'checks', 'transfer'):
                        self.assertEqual(actual[key], e[key])
                if 'concepts' in source:
                    self.assertEqual(g['diagram']['description'], source['diagram']['fallback'])
                else:
                    for key in ('description', 'nodes'):
                        self.assertEqual(g['diagram'][key], source['diagram'][key])

    def test_exact_exposure_edges_and_biomolecule_regions(self):
        s = data('js/data/scienceGuides.js')['guides']
        expected = {'0006': ['0004-1'], '0008': ['0004-1','0006-2'], '0011':['0003-1'], '0023':['0018-1','0018-2'], '0024':['0023-2']}
        for kid in KIDS:
            g=s[kid]; edges=g.get('cross_question_exposures', [])
            self.assertEqual(sorted(e['question_id'].replace('CHEM-ORGC-', '').replace('-APPLY-', '-') for e in edges), sorted(expected.get(kid[-4:], [])))
            self.assertTrue(all(e['scope']=='partial-answer' for e in edges))
        g=s['CHEM-ORGC-0023'];q='CHEM-ORGC-0018-APPLY-2'
        self.assertIn(q,g['concept_review_question_ids']);self.assertIn(q,g['diagram']['review_question_ids'])
        self.assertNotIn(q,g['example_review_question_ids'][0]);self.assertIn(q,g['example_review_question_ids'][1])
        self.assertNotIn('CHEM-ORGC-0018-APPLY-1',g['example_review_question_ids'][1])

    def test_actual_counts_and_current_meta_mirror(self):
        s=data('js/data/scienceGuides.js'); gs=list(s['guides'].values()); new=[s['guides'][k] for k in KIDS]
        counts=lambda gs:(len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples']))
        self.assertEqual(counts(new),(12,24,134));self.assertEqual(counts(gs),(70,140,750))
        self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),(38,76,398))
        self.assertEqual(tuple(s['meta'][k] for k in ('lessons','worked_examples','worked_steps')),counts(gs))
        mirror=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text())
        self.assertEqual(mirror['science'],s['meta']);self.assertEqual(mirror['english'],data('js/data/teachingGuides.js')['meta'])
        self.assertEqual(len(data('js/data/teachingGuides.js')['guides']),141)

if __name__=='__main__':unittest.main(verbosity=2)
