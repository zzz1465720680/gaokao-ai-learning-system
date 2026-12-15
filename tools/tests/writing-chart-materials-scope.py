"""Strict positive/negative projection tests for the reviewed WRITE-0038 delta."""
from copy import deepcopy
from pathlib import Path
import hashlib
import json
import re
import sys
import unittest
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from content import writing_chart_materials as I
from writing_chart_materials_scope import project, baseline_source, baseline_english_bytes, baseline_runtime_bytes, runtime_manifest
FILES = {'kb': 'knowledgeBase.js', 'course': 'courseContent.js', 'teaching': 'teachingGuides.js', 'bank': 'questionBank.js'}

from writing_cause_comparison_scope import project as before_cause, baseline_runtime_bytes as runtime_before_cause
def load(kind):
    return before_cause(json.loads(re.split(r'window\.\w+\s*=\s*', (ROOT / 'js/data' / FILES[kind]).read_text(), maxsplit=1)[1].strip().rstrip(';')), kind)

class ChartMaterialsScope(unittest.TestCase):
    def rejects_without_mutation(self, operation, value):
        saved = deepcopy(value)
        with self.assertRaises((ValueError, KeyError)):
            operation(value)
        self.assertEqual(value, saved)

    def test_complete_before_after_roundtrips_and_idempotence(self):
        for kind in FILES:
            data = load(kind); saved = deepcopy(data); old = project(data, kind)
            self.assertEqual(I.canonical(old), I.B['sha256'][kind])
            self.assertEqual(data, saved)
            self.assertEqual(project(old, kind), old)
            if kind != 'bank':
                fn = getattr(I, 'project_' + kind)
                self.assertEqual(fn(old, False), old)
                self.assertEqual(fn(data, True), data)
                self.assertEqual(fn(old, True), data)
                self.assertEqual(fn(fn(data, False), True), data)
                self.assertEqual(fn(fn(old, True), False), old)

    def test_unknown_and_unrelated_global_fields_rejected_in_both_directions(self):
        for kind in FILES:
            for state in [load(kind), project(load(kind), kind)]:
                state['unreviewed'] = True
                self.rejects_without_mutation(lambda d: project(d, kind), state)
                if kind != 'bank':
                    for after in (True, False):
                        self.rejects_without_mutation(lambda d: getattr(I, 'project_' + kind)(d, after), state)

    def test_missing_duplicate_partial_and_unrelated_cards_fail_closed(self):
        for kind, key in [('kb', 'entries'), ('course', 'lessons')]:
            for mode in ('missing', 'duplicate', 'partial', 'unrelated'):
                data = load(kind); row = I.target(data[key])
                if mode == 'missing': data[key].remove(row)
                elif mode == 'duplicate': data[key].append(deepcopy(row))
                elif mode == 'partial': row.pop(I.KEY)
                else: data[key][0]['what'] += ' drift'
                for after in (True, False):
                    self.rejects_without_mutation(lambda d: getattr(I, 'project_' + kind)(d, after), data)

    def test_mixed_teaching_metadata_and_guides_fail_closed(self):
        for mode in ('guide', 'missing', 'meta', 'version', 'sources', 'old_meta', 'old_version', 'other_guide', 'supplement'):
            data = load('teaching')
            if mode == 'guide': data['guides'][I.KID]['hook'] += ' drift'
            elif mode == 'missing': data['guides'].pop(I.KID)
            elif mode in ('meta', 'version', 'sources'): data.pop(mode)
            elif mode == 'old_meta': data['meta'] = deepcopy(I.B['teaching_meta'])
            elif mode == 'old_version': data['version'] = I.B['teaching_version']
            elif mode == 'other_guide': data['guides']['WRITE-0028']['hook'] += ' drift'
            else: data['example_supplements']['unreviewed'] = []
            for after in (True, False):
                self.rejects_without_mutation(lambda d: I.project_teaching(d, after), data)
        data = project(load('teaching'), 'teaching'); data['guides'][I.KID] = deepcopy(I.D['guide'])
        self.rejects_without_mutation(lambda d: I.project_teaching(d, True), data)

    def test_exact_two_reference_revisions_and_one_material_only(self):
        data = load('course'); old = project(data, 'course'); patched = deepcopy(old)
        self.assertEqual({r['id'] for r in I.D['question_revisions']}, {'CX-WRITE-0038-01', 'CW-09-Q01'})
        self.assertEqual({r['id'] for r in I.D['material_revisions']}, {'CW-09'})
        for key, revisions in [('materials', I.D['material_revisions']), ('questions', I.D['question_revisions'])]:
            for revision in revisions:
                self.assertEqual(old[key][revision['id']], revision['before'])
                self.assertEqual(data[key][revision['id']], revision['after'])
                patched[key][revision['id']] = deepcopy(revision['after'])
            self.assertEqual(data[key], patched[key])
        self.assertEqual(data['day_bindings'], old['day_bindings'])
        self.assertEqual(set(data['questions']), set(old['questions']))
        self.assertEqual(set(data['materials']), set(old['materials']))

    def test_every_mixed_material_and_question_revision_rejected(self):
        for key, revisions in [('materials', I.D['material_revisions']), ('questions', I.D['question_revisions'])]:
            for revision in revisions:
                for state_after in (True, False):
                    for mode in ('opposite', 'missing', 'drift'):
                        data = load('course') if state_after else project(load('course'), 'course')
                        if mode == 'opposite': data[key][revision['id']] = deepcopy(revision['before' if state_after else 'after'])
                        elif mode == 'missing': data[key].pop(revision['id'])
                        else: data[key][revision['id']]['unreviewed'] = True
                        for after in (True, False):
                            self.rejects_without_mutation(lambda d: I.project_course(d, after), data)
                            self.rejects_without_mutation(lambda d: I.project_materials(d, after), data)
        for field in ('meta', 'sources'):
            data = load('course'); data[field] = deepcopy(I.B['course_' + field])
            self.rejects_without_mutation(lambda d: I.project_course(d, False), data)

    def test_original_prompt_body_and_unrelated_references_rejected_if_changed(self):
        for key, rid, field in [('questions', 'CW-09-Q01', 'prompt'), ('questions', 'CX-WRITE-0038-01', 'prompt'), ('materials', 'CW-09', 'body'), ('questions', 'CW-07-Q01', 'answer'), ('questions', 'CX-WRITE-0028-01', 'explain'), ('materials', 'CN-01', 'model')]:
            for after in (True, False):
                data = load('course'); data[key][rid][field] += ' drift'
                self.rejects_without_mutation(lambda d: I.project_course(d, after), data)

    def test_material_projection_is_pure_roundtrip_and_atomic_on_late_failure(self):
        data = load('course'); saved = deepcopy(data)
        old = I.project_materials(data, False)
        self.assertEqual(data, saved)
        self.assertEqual(I.project_materials(old, True), data)
        self.assertEqual(I.project_materials(data, True), data)
        bad = deepcopy(data); bad['questions']['CW-09-Q01']['answer'] += ' drift'
        self.rejects_without_mutation(lambda d: I.project_materials(d, False), bad)

    def test_source_inverse_roundtrip_and_unknown_states_rejected(self):
        import build_kb
        rows = build_kb.load_entries()[0]; saved = deepcopy(rows); old = baseline_source(rows)
        self.assertEqual(I.canonical(old), I.B['source_sha256'])
        self.assertEqual(rows, saved); self.assertEqual(baseline_source(old), old)
        for mode in ('partial', 'other', 'missing', 'duplicate'):
            data = deepcopy(rows); row = I.target(data)
            if mode == 'partial': row.pop(I.KEY)
            elif mode == 'other': data[0]['unreviewed'] = True
            elif mode == 'missing': data.remove(row)
            else: data.append(deepcopy(row))
            self.rejects_without_mutation(baseline_source, data)

    def test_author_amendment_validates_all_anchors_before_any_write(self):
        materials = [I._author_material(r, False) for r in I.D['material_revisions']]
        questions = [deepcopy(I.B['questions']['CX-WRITE-0038-01'])]
        broken = deepcopy(questions); broken[0]['answer'] += ' drift'
        saved_materials, saved_questions = deepcopy(materials), deepcopy(broken)
        with self.assertRaises(ValueError): I.amend_writing_sources(materials, broken)
        self.assertEqual(materials, saved_materials); self.assertEqual(broken, saved_questions)
        I.amend_writing_sources(materials, questions)
        self.assertEqual(materials, [I._author_material(r, True) for r in I.D['material_revisions']])
        self.assertEqual(questions, [next(r['after'] for r in I.D['question_revisions'] if r['id'] == 'CX-WRITE-0038-01')])

    def test_exact_bytes_and_unreviewed_whitespace_fail_closed(self):
        for path, fmt in I.B['english_serialization'].items():
            raw = runtime_before_cause(path, (ROOT / path).read_bytes()); old = baseline_english_bytes(path, raw)
            self.assertEqual(hashlib.sha256(old).hexdigest(), fmt['before_sha256'])
            self.assertEqual(baseline_english_bytes(path, old), old)
            for bad in (raw + b'\n', raw[:-1], raw.replace(b'window.', b'window. ', 1), old + b'\n'):
                with self.assertRaises((ValueError, KeyError)): baseline_english_bytes(path, bad)
        self.assertEqual(baseline_english_bytes('js/core/store.js', b'unknown'), b'unknown')

    def test_exact_runtime_hunk_restores_continuation_bytes(self):
        from writing_continuation_reading_scope import runtime_manifest as previous_manifest, baseline_runtime_bytes as before_continuation
        from writing_speech_scope import runtime_manifest as speech_manifest, baseline_runtime_bytes as before_speech
        manifest = runtime_manifest(); self.assertEqual(set(manifest['files']), {'js/core/course_content.js', 'js/ui/pages-teaching.js', 'js/ui/pages-courses.js'})
        for path, entry in manifest['files'].items():
            previous = previous_manifest()['files'].get(path) or speech_manifest()['files'][path]
            self.assertEqual(entry['before_sha256'], previous['after_sha256'])
            expected = {'js/core/course_content.js': [(3, 4), (0, 9), (1, 1)], 'js/ui/pages-teaching.js': [(0, 2), (0, 1)], 'js/ui/pages-courses.js': [(1, 2), (1, 5)]}[path]
            self.assertEqual([(len(h['before']), len(h['after'])) for h in entry['hunks']], expected)
            from speech_output_scope import baseline_runtime_bytes as before_output
            raw = before_output(path, runtime_before_cause(path, (ROOT / path).read_bytes())); old = baseline_runtime_bytes(path, raw)
            self.assertEqual(hashlib.sha256(raw).hexdigest(), entry['after_sha256'])
            self.assertEqual(hashlib.sha256(old).hexdigest(), entry['before_sha256'])
            self.assertEqual(baseline_runtime_bytes(path, old), old)
            self.assertEqual(before_speech(path, raw), before_speech(path, old))
            if path in previous_manifest()['files']:
                self.assertEqual(before_continuation(path, raw), before_continuation(path, old))
            for bad in (raw + b'\n', raw[:-1], b'!' + raw[1:], old + b'\n'):
                with self.assertRaises(ValueError): baseline_runtime_bytes(path, bad)
        self.assertEqual(baseline_runtime_bytes('js/core/store.js', b'unknown'), b'unknown')

    def test_all_prior_projection_chains_preserve_their_original_frozen_hashes(self):
        from writing_continuation_reading_scope import project as before_continuation, baseline_source as source_before_continuation
        from writing_speech_scope import project as before_speech, baseline_source as source_before_speech
        from writing_closings_scope import project as before_closings
        from content import writing_continuation_reading, writing_speech, writing_closings
        for kind in FILES:
            data = load(kind)
            for operation, module in [(before_continuation, writing_continuation_reading), (before_speech, writing_speech), (before_closings, writing_closings)]:
                self.assertEqual(I.canonical(operation(data, kind)), module.B['sha256'][kind])
        import build_kb
        rows = build_kb.load_entries()[0]
        self.assertEqual(I.canonical(source_before_continuation(rows)), writing_continuation_reading.B['source_sha256'])
        self.assertEqual(I.canonical(source_before_speech(rows)), writing_speech.B['source_sha256'])

if __name__ == '__main__':
    unittest.main(verbosity=2)
