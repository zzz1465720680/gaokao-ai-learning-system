"""Frozen baseline/delta guards supplement behavioral English plan tests."""
import hashlib
import unittest
from english_plan_scope import ROOT, MANIFEST, baseline_runtime_bytes
from writing_speech_scope import baseline_runtime_bytes as before_speech


class EnglishPlanScope(unittest.TestCase):
    def test_five_runtime_files_restore_exact_verified_git_blobs(self):
        self.assertEqual(MANIFEST['baseline_commit'], '9acdd096bc04bf94689ea6fed88d18693ed4adb6')
        self.assertEqual(MANIFEST['baseline_tree'], '344fee6d0bee9f22a29144a59e81bb270d342244')
        self.assertEqual(set(MANIFEST['files']), {'js/core/engine.js', 'js/core/course_content.js', 'js/core/study_flow.js', 'js/ui/pages-study-flow.js', 'js/ui/pages-learning.js'})
        for path, entry in MANIFEST['files'].items():
            raw = (ROOT / path).read_bytes()
            self.assertEqual(hashlib.sha256(before_speech(path,raw)).hexdigest(), entry['after_sha256'])
            before = baseline_runtime_bytes(path, raw)
            self.assertEqual(hashlib.sha256(before).hexdigest(), entry['before_sha256'])
            self.assertEqual(hashlib.sha1(b'blob ' + str(len(before)).encode() + b'\0' + before).hexdigest(), entry['before_git_blob'])
            self.assertEqual(baseline_runtime_bytes(path, before), before)

    def test_every_unreviewed_byte_change_fails_closed(self):
        for path in MANIFEST['files']:
            raw = (ROOT / path).read_bytes()
            for bad in [raw + b'\n// drift', raw[:-1], b'!' + raw[1:]]:
                with self.assertRaises(ValueError):
                    baseline_runtime_bytes(path, bad)

    def test_later_organic_runtime_scope_is_strictly_composed(self):
        from organic_structure_scope import baseline_runtime_bytes as before_organic
        for path in ['js/core/subjects.js', 'js/ui/pages-physics.js', 'js/ui/teaching-diagrams.js']:
            raw = (ROOT / path).read_bytes()
            self.assertEqual(baseline_runtime_bytes(path, raw), before_organic(path, raw))
            with self.assertRaises(ValueError):
                baseline_runtime_bytes(path, raw + b'drift')

    def test_data_question_and_storage_files_have_no_inverse_exception(self):
        for path in ['js/data/courseContent.js', 'js/data/questionBank.js', 'js/core/storage_db.js']:
            raw = (ROOT / path).read_bytes()
            self.assertEqual(baseline_runtime_bytes(path, raw), raw)
            self.assertEqual(baseline_runtime_bytes(path, raw + b'drift'), raw + b'drift')


    def test_new_speech_store_and_navigation_delta_is_exact_not_a_general_exception(self):
        from speech_output_scope import baseline_runtime_bytes as before_output
        for path in ['js/core/store.js', 'js/ui/app.js', 'index.html', 'tools/build_all.py']:
            raw = (ROOT / path).read_bytes()
            self.assertEqual(baseline_runtime_bytes(path, raw), before_output(path, raw))
            with self.assertRaises(ValueError):
                baseline_runtime_bytes(path, raw + b'drift')


if __name__ == '__main__':
    unittest.main(verbosity=2)
