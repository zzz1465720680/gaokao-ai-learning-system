"""Keep recovery limited to eight proven records without masking baseline drift."""
from copy import deepcopy
import hashlib
import json
from pathlib import Path
import re
import unittest
from nonfinite_recovery_scope import FIXTURE, IDS, baseline_question_view, baseline_bank_bytes

ROOT = Path(__file__).resolve().parents[2]
ACTUAL_BANK = json.loads(re.split(r'window\.\w+\s*=\s*', (ROOT / 'js/data/questionBank.js').read_text(), maxsplit=1)[1].strip().rstrip(';'))

from time_perspective_scope import baseline_bank as before_time
BANK=before_time(ACTUAL_BANK)


def sha(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


class RecoveryScope(unittest.TestCase):
    def test_author_source_is_exact_recovered_source(self):
        self.assertEqual(hashlib.sha256((ROOT / 'tools/qbdata/grammar_nonfinite.py').read_bytes()).hexdigest(), FIXTURE['source_sha256'])

    def test_only_eight_records_change_and_all_foundation_metadata_survives(self):
        bank = deepcopy(BANK)
        before = deepcopy(bank)
        bank['questions'] = baseline_question_view(bank['questions'])
        self.assertEqual(BANK, before)
        self.assertEqual(sha(bank), FIXTURE['baseline_bank_canonical_sha256'])
        self.assertEqual(hashlib.sha256(baseline_bank_bytes(ACTUAL_BANK)).hexdigest(), FIXTURE['baseline_bank_sha256'])
        changed = [a['question_id'] for a, b in zip(BANK['questions'], bank['questions']) if a != b]
        self.assertEqual(set(changed), set(IDS))

    def test_every_recovered_field_is_checked_before_normalizing(self):
        for qid in IDS:
            original = next(q for q in BANK['questions'] if q['question_id'] == qid)
            for key in list(original) + ['unexpected_metadata']:
                rows = deepcopy(BANK['questions'])
                next(q for q in rows if q['question_id'] == qid)[key] = {'unexpected': 'drift'}
                before = deepcopy(rows)
                with self.assertRaises(ValueError, msg=(qid, key)):
                    baseline_question_view(rows)
                self.assertEqual(rows, before)

    def test_missing_duplicate_and_partial_restorations_are_rejected(self):
        for record in FIXTURE['records']:
            qid = record['question_id']
            for kind in ['missing', 'duplicate', 'old_record']:
                rows = deepcopy(BANK['questions'])
                target = next(q for q in rows if q['question_id'] == qid)
                if kind == 'missing':
                    rows.remove(target)
                elif kind == 'duplicate':
                    rows.append(deepcopy(target))
                else:
                    target.clear()
                    target.update(deepcopy(record['before']))
                with self.assertRaises(ValueError, msg=(qid, kind)):
                    baseline_question_view(rows)

    def test_unrelated_drift_is_preserved_for_existing_hash_checks(self):
        rows = deepcopy(BANK['questions'])
        unrelated = next(q for q in rows if q['question_id'] not in IDS)
        unrelated['new_revision'] = {'version': 2, 'must_survive': True}
        normalized = baseline_question_view(rows)
        self.assertEqual(next(q for q in normalized if q['question_id'] == unrelated['question_id']), unrelated)

    def test_canonical_answers_sources_and_stable_ids_are_preserved(self):
        for record in FIXTURE['records']:
            for key in ['question_id', 'primary_knowledge_id', 'knowledge_ids', 'family_id', 'material_id', 'correct_answer', 'source_ref', 'source_type']:
                self.assertEqual(record['before'][key], record['after'][key], (record['question_id'], key))
            self.assertEqual(record['after']['version'], 'QB v1.1-explain-first')
            self.assertEqual(record['after']['verification_status'], 'NEEDS_REVIEW')
            self.assertNotIn('review', record['after'])


if __name__ == '__main__':
    unittest.main(verbosity=2)
