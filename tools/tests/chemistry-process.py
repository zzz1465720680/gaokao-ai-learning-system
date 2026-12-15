"""Focused 13-lesson integration checks; accepted science and pixels are not re-reviewed."""
from pathlib import Path
from copy import deepcopy
import hashlib
import json
import re
import sys
import unittest
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from content.chemistry_process import B, R, KIDS, REGIONS, converted_guide, read_source, canonical, extend_guides


def data(path):
    return json.loads(re.split(r'window\.\w+\s*=\s*', (ROOT / path).read_text(), maxsplit=1)[1].strip().rstrip(';'))


def counts(gs):
    return (len(gs), sum(len(g['examples']) for g in gs), sum(len(e['steps']) for g in gs for e in g['examples']))


class ChemistryProcess(unittest.TestCase):
    def test_frozen_packets_accepted_evidence_repair_reports_and_unaffected_data_unchanged(self):
        for path, digest in B['protected_files'].items():
            with self.subTest(path=path):
                self.assertEqual(hashlib.sha256((ROOT / path).read_bytes()).hexdigest(), digest)

    def test_entire_original_chemistry_corpus_and_existing_answer_revisions_unchanged(self):
        current = data('js/data/chemistry.js')
        self.assertEqual(canonical(current), B['chemistry_sha256'])
        self.assertEqual((len(current['cards']), len(current['questions'])), (193, 386))

    def test_all_prior_171_guides_unchanged(self):
        s = data('js/data/scienceGuides.js')
        old = {k: g for k, g in s['guides'].items() if k not in KIDS}
        self.assertEqual(len(old), 171)
        self.assertEqual(canonical(old), B['prior_guides_sha256'])
        self.assertEqual(set(s['guides']) - set(old), set(KIDS))

    def test_projection_preserves_exact_originals_accepted_content_sources_and_review_status(self):
        gs = data('js/data/scienceGuides.js')['guides']
        chemistry = data('js/data/chemistry.js')
        for kid in KIDS:
            with self.subTest(kid=kid):
                s = read_source(kid); g = gs[kid]
                self.assertEqual(g, converted_guide(kid))
                self.assertIs(g['human_reviewed'], False)
                self.assertEqual(g['status'], 'AUTHOR_DRAFT')
                self.assertTrue(g['source_examples_first'])
                self.assertEqual(g['scope'], s['scope'] + [c['title'] + '：' + c['body'] for c in s['concepts']])
                for field in ('sources', 'recap', 'pitfalls'):
                    self.assertEqual(g[field], s[field])
                for i, e in enumerate(s['examples']):
                    q = chemistry['questions'][kid + '-APPLY-' + str(i + 1)]
                    self.assertEqual(s['original_questions'][i], q)
                    self.assertEqual(s['original_examples'][i], {'problem': q['prompt'], 'question_id': q['id']})
                    self.assertEqual(e['problem'], q['prompt'])
                    self.assertEqual(g['examples'][i]['problem'], e['problem'] + '\n前提与模型：\n' + '\n'.join(e['assumptions']))
                    self.assertEqual(g['examples'][i]['answer'], e['answer'] + '\n自查：\n' + '\n'.join(e['checks']))
                    self.assertEqual([r['body'] for r in g['examples'][i]['steps']], e['steps'])
                    for field in ('checks', 'assumptions', 'transfer'):
                        self.assertEqual(g['examples'][i][field], e[field])
                self.assertEqual(g['diagram']['description'], s['diagram']['fallback'])

    def test_exact_region_membership_and_cross_scope_fixture(self):
        gs = data('js/data/scienceGuides.js')['guides']
        for kid in KIDS:
            g = gs[kid]
            ids = [g['concept_review_question_ids'], *g['example_review_question_ids'], g['diagram']['review_question_ids']]
            edges = [g['concept_cross_question_exposures'], *g['example_cross_question_exposures'], g['diagram_cross_question_exposures']]
            for name, qids, rows in zip(REGIONS, ids, edges):
                expected = R['lessons'][kid]['regions'][name]
                self.assertEqual(qids, expected['question_ids'], (kid, name))
                self.assertEqual(rows, expected['cross_question_exposures'], (kid, name))
                self.assertEqual(len(qids), len(set(qids)))
                self.assertEqual({r['question_id'] for r in rows}, {q for q in qids if not q.startswith(kid + '-APPLY-')})
                self.assertTrue(all(r['scope'] in ('core-answer', 'partial-answer') and r['detail'].strip() for r in rows))

    def test_distinct_regions_do_not_inherit_whole_lesson_contact(self):
        gs = data('js/data/scienceGuides.js')['guides']
        self.assertNotIn('CHEM-FLOW-0001-APPLY-2', gs['CHEM-FLOW-0001']['example_review_question_ids'][0])
        self.assertNotIn('CHEM-FLOW-0001-APPLY-1', gs['CHEM-FLOW-0001']['example_review_question_ids'][1])
        self.assertNotIn('CHEM-PRIN-0015-APPLY-2', gs['CHEM-FLOW-0008']['example_review_question_ids'][0])
        self.assertNotIn('CHEM-ELEM-0014-APPLY-1', gs['CHEM-FLOW-0011']['example_review_question_ids'][1])
        self.assertNotIn('CHEM-FLOW-0011-APPLY-2', gs['CHEM-PRIN-0036']['diagram']['review_question_ids'])
        self.assertIn('CHEM-FLOW-0005-APPLY-2', gs['CHEM-FLOW-0007']['example_review_question_ids'][0])
        for kid, target, core_region, partial_region in [
            ('CHEM-FLOW-0001', 'CHEM-EXPT-0015-APPLY-2', 'concept', 'example0'),
            ('CHEM-FLOW-0008', 'CHEM-PRIN-0015-APPLY-2', 'concept', 'example1'),
            ('CHEM-FLOW-0009', 'CHEM-PRIN-0040-APPLY-1', 'example0', 'concept'),
            ('CHEM-FLOW-0011', 'CHEM-ELEM-0014-APPLY-1', 'diagram', 'concept')]:
            for region, expected in [(core_region, 'core-answer'), (partial_region, 'partial-answer')]:
                rows = R['lessons'][kid]['regions'][region]['cross_question_exposures']
                self.assertEqual(next(r['scope'] for r in rows if r['question_id'] == target), expected)

    def test_region_union_has_no_unmapped_targets_or_invented_core_contact(self):
        chemistry = data('js/data/chemistry.js'); gs = data('js/data/scienceGuides.js')['guides']
        for kid in KIDS:
            g = gs[kid]
            ids = [g['concept_review_question_ids'], *g['example_review_question_ids'], g['diagram']['review_question_ids']]
            rows = g['concept_cross_question_exposures'] + sum(g['example_cross_question_exposures'], []) + g['diagram_cross_question_exposures']
            self.assertEqual(set(g['review_question_ids']), {q for row in ids for q in row})
            self.assertTrue(set(g['review_question_ids']) <= set(chemistry['questions']))
            self.assertEqual({r['question_id'] for r in g['cross_question_exposures']}, {r['question_id'] for r in rows})
            for edge in g['cross_question_exposures']:
                strengths = {r['scope'] for r in rows if r['question_id'] == edge['question_id']}
                self.assertEqual(edge['scope'], 'core-answer' if 'core-answer' in strengths else 'partial-answer')
                self.assertEqual(edge['knowledge_id'], chemistry['questions'][edge['question_id']]['knowledge_id'])

    def test_accepted_aggregate_contacts_are_retained_without_rewriting_source(self):
        gs = data('js/data/scienceGuides.js')['guides']
        for kid in KIDS:
            s = read_source(kid); g = gs[kid]
            accepted = {q for region in s['exposure'].values() if isinstance(region, dict) for q in region.get('question_ids', [])}
            self.assertTrue(accepted <= set(g['review_question_ids']), kid)
            self.assertTrue(set(s['exposure']['examples']['question_ids']) <= set(sum(g['example_review_question_ids'], [])), kid)

    def test_static_registry_uses_exact_source_bytes_and_narrow_renderer_hook(self):
        snippet = (ROOT / 'tools/content/chemistry_process_visual.js').read_text()
        current = (ROOT / 'js/ui/teaching-diagrams.js').read_text()
        self.assertEqual(current.count(snippet), 1)
        restored = current.replace(snippet, '').replace("if(v.kind==='chemistry-process')return chemistryProcess(v);", '')
        self.assertEqual(hashlib.sha256(restored.encode()).hexdigest(), B['diagrams_before_sha256'])
        registry = json.loads(re.search(r'var registry=(.*);', snippet).group(1))
        self.assertEqual(set(registry), set(KIDS))
        for kid in KIDS:
            self.assertEqual(registry[kid]['asset'], B['submissions'][kid]['asset'])
            read_source(kid)

    def test_existing_runtime_changes_are_only_explicit_allowlist_extension(self):
        current = (ROOT / 'js/core/subjects.js').read_text()
        self.assertEqual(current.count(B['subjects_addition']), 1)
        restored = current.replace(B['subjects_addition'], '').replace('chemistryFullyScoped(id)', 'chemistryTenScoped(id)')
        restored = restored.replace('// These accepted fixed-SVG packets declare strength separately for every displayed', '// This ten-lesson packet declares strength separately for every displayed')
        self.assertEqual(hashlib.sha256(restored.encode()).hexdigest(), B['subjects_before_sha256'])

    def test_build_changes_are_only_one_additive_adapter(self):
        current = (ROOT / 'tools/build_teaching_guides.py').read_text()
        addition = "    from content.chemistry_process import extend_guides as extend_chemistry_process\n    science_out=extend_chemistry_process(science_out,current_chemistry)\n"
        self.assertEqual(current.count(addition), 1)
        self.assertEqual(hashlib.sha256(current.replace(addition, '').encode()).hexdigest(), B['build_before_sha256'])

    def test_totals_match_generated_metadata_without_new_questions_or_corrections(self):
        s = data('js/data/scienceGuides.js'); gs = list(s['guides'].values())
        self.assertEqual(counts([s['guides'][k] for k in KIDS]), (13, 26, 145))
        self.assertEqual(counts(gs), (184, 368, 2361))
        self.assertEqual(counts([g for g in gs if g['subject'] == 'chemistry']), (80, 160, 878))
        self.assertEqual(counts([g for g in gs if g['subject'] == 'math']), (85, 170, 1277))
        self.assertEqual(tuple(s['meta'][k] for k in ('lessons', 'worked_examples', 'worked_steps')), counts(gs))
        self.assertEqual(s['meta']['static_svg_diagrams'], 69)
        ext = s['chemistry_process_extension']
        self.assertEqual((ext['new_questions'], ext['new_knowledge_points'], ext['question_answer_corrections']), (0, 0, []))
        e = data('js/data/teachingGuides.js')
        self.assertEqual(counts(list(e['guides'].values())), (141, 331, 1582))
        mirror = json.loads((ROOT / 'docs/recovery/teaching-build.json').read_text())
        self.assertEqual(mirror['science'], s['meta']); self.assertEqual(mirror['english'], e['meta'])

    def test_adapter_fails_on_changed_baseline_without_modifying_input(self):
        s = data('js/data/scienceGuides.js'); c = data('js/data/chemistry.js')
        before = deepcopy(s)
        with self.assertRaisesRegex(ValueError, 'baseline'):
            extend_guides(s, c)
        self.assertEqual(s, before)


if __name__ == '__main__':
    unittest.main(verbosity=2)
