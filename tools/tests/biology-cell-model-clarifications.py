"""Focused guard, propagation and conservation tests for the six CELL clarifications."""
import copy
import hashlib
import importlib.util
import json
import re
import subprocess
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
BASE_COMMIT = '00659f3ddb20a2b82134bb8d5be4b46a2df1e708'
spec = importlib.util.spec_from_file_location('cell', ROOT / 'tools/content/biology_cell_model_clarifications.py')
CELL = importlib.util.module_from_spec(spec)
spec.loader.exec_module(CELL)


def source():
    return json.loads((ROOT / 'packages/福建高考生物核心知识库.json').read_text(encoding='utf-8-sig'))


FIXTURE = ROOT / 'tools/tests/fixtures/recovery-00659f3'
BASELINE_HASHES = json.loads((FIXTURE / 'manifest.json').read_text())['sha256']
def git_bytes(path):
    if path != 'js/data/biology.js':
        raise ValueError('Only biology contents are materialized; use pinned hashes for other files')
    content = (FIXTURE / 'biology.js').read_bytes()
    if hashlib.sha256(content).hexdigest() != BASELINE_HASHES[path]:
        raise ValueError('Historical fixture hash mismatch')
    return content



def data(raw):
    return json.loads(re.split(r'window\.\w+\s*=\s*', raw, maxsplit=1)[1].strip().rstrip(';'))


def runtime():
    return data((ROOT / 'js/data/biology.js').read_text())


def changes(before, after, path=()):
    if isinstance(before, dict) and isinstance(after, dict):
        result = set()
        for key in before.keys() | after.keys():
            result |= ({path + (key,)} if key not in before or key not in after else changes(before[key], after[key], path + (key,)))
        return result
    if isinstance(before, list) and isinstance(after, list) and len(before) == len(after):
        return set().union(*(changes(a, b, path + (i,)) for i, (a, b) in enumerate(zip(before, after))))
    return set() if before == after else {path}


class CellModelClarificationTests(unittest.TestCase):
    def test_six_precise_source_edits_preserve_all_unrelated_card_data(self):
        before = source(); after = copy.deepcopy(before)
        rows = CELL.apply_biology_cell_model_clarifications('biology', after)
        self.assertEqual(len(rows), 6); self.assertTrue(all(r['applied'] for r in rows))
        expected = set()
        for s in CELL.SPECS:
            i = next(i for i, c in enumerate(before) if c['id'] == s['card_id'])
            expected.add((i, CELL.REVISION_KEY))
            if s['slot'] == 'T01':
                expected.update({(i, 'testItems', 0), (i, 'testItems', 1)})
            else:
                j = int(s['slot'][-1]) - 1
                expected.update({(i, 'examples', j, 'zh'), (i, 'examples', j, 'content_revision')})
        self.assertEqual(changes(before, after), expected)

    def test_late_unrecognized_prompt_or_answer_fails_atomically(self):
        for key in ('zh', 'analysis'):
            with self.subTest(key=key):
                cards = source(); cards[29]['examples'][1][key] = 'Unrecognized custom content'
                before = copy.deepcopy(cards)
                with self.assertRaises(ValueError): CELL.apply_biology_cell_model_clarifications('biology', cards)
                self.assertEqual(cards, before)

    def test_missing_duplicate_or_malformed_last_card_fails_atomically(self):
        for kind in ('missing', 'duplicate', 'identity', 'shape'):
            with self.subTest(kind=kind):
                cards = source(); card = next(c for c in cards if c['id'] == 'BIO-CELL-0030')
                if kind == 'missing': cards.remove(card)
                elif kind == 'duplicate': cards.append(copy.deepcopy(card))
                elif kind == 'identity': card['module'] = 'GENE'
                else: card['examples'] = None
                before = copy.deepcopy(cards)
                with self.assertRaises(ValueError): CELL.apply_biology_cell_model_clarifications('biology', cards)
                self.assertEqual(cards, before)

    def test_old_new_mixture_inside_one_card_and_unknown_provenance_fail_atomically(self):
        for kind in ('mixed', 'unknown', 'null'):
            with self.subTest(kind=kind):
                cards = source(); card = next(c for c in cards if c['id'] == 'BIO-CELL-0029')
                s = CELL.SPECS[4]
                if kind == 'mixed': card['testItems'][0] = s['fields'][0]['replacement_value']
                else: card[CELL.REVISION_KEY] = {'unexpected': True} if kind == 'unknown' else None
                before = copy.deepcopy(cards)
                with self.assertRaises(ValueError): CELL.apply_biology_cell_model_clarifications('biology', cards)
                self.assertEqual(cards, before)

    def test_repeat_is_idempotent_and_missing_new_provenance_is_rejected(self):
        cards = source(); CELL.apply_biology_cell_model_clarifications('biology', cards)
        once = copy.deepcopy(cards)
        self.assertTrue(all(not r['applied'] for r in CELL.apply_biology_cell_model_clarifications('biology', cards)))
        self.assertEqual(cards, once)
        next(c for c in cards if c['id'] == 'BIO-CELL-0030').pop(CELL.REVISION_KEY)
        before = copy.deepcopy(cards)
        with self.assertRaises(ValueError): CELL.apply_biology_cell_model_clarifications('biology', cards)
        self.assertEqual(cards, before)

    def test_other_subjects_are_exact_noops(self):
        for subject in ('math', 'chemistry', 'physics', 'english'):
            cards = source(); before = copy.deepcopy(cards)
            self.assertEqual(CELL.apply_biology_cell_model_clarifications(subject, cards), [])
            self.assertEqual(cards, before)

    def test_generated_cards_lessons_questions_and_old_wording_are_synchronized(self):
        d = runtime(); cards = {c['id']: c for c in d['cards']}; lessons = {c['id']: c for c in d['lessons']}
        for s in CELL.SPECS:
            card = cards[s['card_id']]
            self.assertEqual((card['examples'], card['testItems']), CELL.expected_source(s))
            self.assertEqual(lessons[card['id']]['worked_examples'], card['examples'][:1])
            check = s['slot'] == 'T01'
            qid = 'Q-' + card['id'] + '-T01' if check else card['id'] + '-APPLY'
            q = d['questions'][qid]
            self.assertEqual(q['prompt'], card['testItems'][0].split('：', 1)[1] if check else card['examples'][1]['zh'])
            self.assertEqual(q['answer'], card['testItems'][1].removeprefix('判分依据：') if check else card['examples'][1]['analysis'])
            self.assertEqual(q['context'], '' if check else '同课基础情境：' + card['examples'][0]['zh'])
            before = data(git_bytes('js/data/biology.js').decode())['questions'][qid]
            self.assertEqual(q['content_revision']['previous_prompt'], before['prompt'])
            self.assertEqual(q['content_revision']['previous_context'], before['context'])
            self.assertFalse(q['content_revision']['human_reviewed'])
            self.assertEqual(q['review_status'], before['review_status'])
            if check: self.assertEqual(q['answer_revision']['previous_answer'], before['answer'])

    def test_derived_provenance_is_idempotent_and_conflicts_are_atomic(self):
        d = runtime(); card = next(c for c in d['cards'] if c['id'] == 'BIO-CELL-0029')
        questions = [copy.deepcopy(q) for q in d['questions'].values() if q['knowledge_id'] == card['id']]
        before = copy.deepcopy(questions); CELL.carry_biology_cell_revision(card, questions)
        self.assertEqual(questions, before)
        q = next(q for q in questions if q['stage'] == 'check')
        q.pop('content_revision'); q['answer_revision'] = {'conflict': True}
        before = copy.deepcopy(questions)
        with self.assertRaises(ValueError): CELL.carry_biology_cell_revision(card, questions)
        self.assertEqual(questions, before)

    def test_derived_identity_and_unsynchronized_answer_are_rejected(self):
        for kind in ('duplicate', 'subject', 'answer', 'source_not_applied'):
            with self.subTest(kind=kind):
                d = runtime(); card = next(c for c in d['cards'] if c['id'] == 'BIO-CELL-0030')
                q = copy.deepcopy(d['questions']['BIO-CELL-0030-APPLY']); questions = [q]
                if kind == 'duplicate': questions.append(copy.deepcopy(q))
                elif kind == 'subject': q['subject'] = 'chemistry'
                elif kind == 'answer': q['answer'] = 'Changed custom answer'
                else: card = next(c for c in source() if c['id'] == card['id'])
                before = copy.deepcopy(questions)
                with self.assertRaises(ValueError): CELL.carry_biology_cell_revision(card, questions)
                self.assertEqual(questions, before)

    def test_runtime_change_whitelist_is_exact(self):
        old = data(git_bytes('js/data/biology.js').decode()); new = runtime()
        expected = {('cell_model_clarifications',)}
        for s in CELL.SPECS:
            i = next(i for i, c in enumerate(old['cards']) if c['id'] == s['card_id'])
            expected.add(('cards', i, CELL.REVISION_KEY))
            check = s['slot'] == 'T01'
            qid = 'Q-' + s['card_id'] + '-T01' if check else s['card_id'] + '-APPLY'
            expected.add(('questions', qid, 'content_revision'))
            if check:
                expected.update({('cards', i, 'testItems', 0), ('cards', i, 'testItems', 1), ('questions', qid, 'prompt'), ('questions', qid, 'answer'), ('questions', qid, 'answer_revision')})
            else:
                j = int(s['slot'][-1]) - 1
                expected.update({('cards', i, 'examples', j, 'zh'), ('cards', i, 'examples', j, 'content_revision'), ('questions', qid, 'context' if j == 0 else 'prompt')})
                if j == 0:
                    li = next(i for i, l in enumerate(old['lessons']) if l['id'] == s['card_id'])
                    expected.update({('lessons', li, 'worked_examples', 0, 'zh'), ('lessons', li, 'worked_examples', 0, 'content_revision')})
        self.assertEqual(changes(old, new), expected)

    def test_original_answers_numeric_results_ids_and_history_code_are_preserved(self):
        old = data(git_bytes('js/data/biology.js').decode()); new = runtime()
        self.assertEqual(list(old['questions']), list(new['questions']))
        self.assertEqual(old['order'], new['order'])
        self.assertEqual([l['question_ids'] for l in old['lessons']], [l['question_ids'] for l in new['lessons']])
        changed = {qid for qid in old['questions'] if old['questions'][qid]['answer'] != new['questions'][qid]['answer']}
        self.assertEqual(changed, {'Q-BIO-CELL-0029-T01'})
        self.assertEqual([[e['analysis'] for e in c['examples']] for c in old['cards']], [[e['analysis'] for e in c['examples']] for c in new['cards']])
        for path in ('js/core/subjects.js', 'js/core/storage_db.js', 'js/core/store.js', 'js/core/papers.js', 'js/ui/pages-physics.js'):
            from math_venn_scope import baseline_runtime_bytes
            from speech_output_scope import baseline_runtime_bytes as before_output
            self.assertEqual(hashlib.sha256(baseline_runtime_bytes(path,before_output(path,(ROOT / path).read_bytes()))).hexdigest(), BASELINE_HASHES[path], path)

    def test_raw_packages_and_graph_report_are_byte_identical(self):
        # Other approved subject corrections may be integrated independently.
        # The CELL helper's subject no-op and rebuild-stability tests cover isolation;
        # the frozen packet separately records the isolated candidate's byte diff.
        for path in ('packages/高考数学核心知识库_工程包.zip', 'packages/高考化学核心知识库.json', 'packages/福建高考生物核心知识库.json', 'js/data/subjectConnections.js', 'docs/subjects/five-subject-build.json'):
            raw=(ROOT / path).read_bytes()
            if path=='docs/subjects/five-subject-build.json':
                from nucleic_scope import baseline_graph_report_bytes
                raw=baseline_graph_report_bytes(raw)
            self.assertEqual(hashlib.sha256(raw).hexdigest(), BASELINE_HASHES[path], path)

    def test_enzyme_ratio_and_compensation_countermodels(self):
        # Mathematical illustrations of the stated models, not replacements for source answers.
        kcat, enzyme = 10, 1
        self.assertEqual(kcat * enzyme, 10); self.assertEqual(kcat * (2 * enzyme), 20)
        self.assertEqual(kcat * (enzyme + 2 * enzyme), 30)  # ambiguity removed by "final 2x"
        alpha, r_light = 0.5, 5
        old_compensation = r_light / alpha
        self.assertGreater((r_light + 2) / alpha, old_compensation)
        # A dark-rate increase leaves Ic unchanged if the light rate stays fixed.
        self.assertEqual(r_light / alpha, old_compensation)
        # Or Ic can fall if the (unspecified) light rate falls.
        self.assertLess((r_light - 1) / alpha, old_compensation)

    def test_rebuild_is_deterministic(self):
        paths = ('js/data/biology.js', 'js/data/math.js', 'js/data/chemistry.js', 'js/data/subjectConnections.js', 'docs/subjects/five-subject-build.json')
        before = {p: (ROOT / p).read_bytes() for p in paths}
        subprocess.run(['python', '-X', 'utf8', 'tools/build_sciences.py'], cwd=ROOT, capture_output=True, check=True)
        self.assertEqual(before, {p: (ROOT / p).read_bytes() for p in paths})

    def test_late_biology_build_failure_publishes_no_partial_subject_outputs(self):
        sys.path.insert(0, str(ROOT / 'tools'))
        import build_sciences
        paths = ('js/data/biology.js', 'js/data/math.js', 'js/data/chemistry.js', 'js/data/subjectConnections.js', 'docs/subjects/five-subject-build.json')
        before = {p: (ROOT / p).read_bytes() for p in paths}

        def reject_late(subject, cards):
            if subject == 'biology':
                next(c for c in cards if c['id'] == 'BIO-CELL-0030')['examples'][1]['zh'] = 'Unknown input'
            return CELL.apply_biology_cell_model_clarifications(subject, cards)

        with patch.object(build_sciences, 'apply_biology_cell_model_clarifications', reject_late):
            with self.assertRaises(ValueError): build_sciences.build()
        self.assertEqual(before, {p: (ROOT / p).read_bytes() for p in paths})


if __name__ == '__main__':
    unittest.main(verbosity=2)
