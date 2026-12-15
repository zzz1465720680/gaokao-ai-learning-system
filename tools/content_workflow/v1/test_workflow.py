#!/usr/bin/env python3
"""Stdlib, offline workflow tests using fictional content and temporary repos only.

Run: python3 -m unittest discover -s tools/content_workflow/v1 -v
No real repository commits, external lookups, installations or teaching content.
"""
import copy
import json
import os
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile
import unittest
from unittest import mock

import workflow
from synthetic_fixture import dump, make_fixture


class WorkflowTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix='content-workflow-test-')
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.f = make_fixture(self.root / 'fixture')
        self.serial = 0

    def output(self, label='check'):
        self.serial += 1
        return self.root / ('%s-%02d' % (label, self.serial))

    def check(self, **kwargs):
        return workflow.check(self.f['packet'], self.f['author'], self.f['pin'], self.output(), **kwargs)

    def final_report(self, **kwargs):
        out = self.output()
        result = workflow.check(self.f['packet'], self.f['author'], self.f['pin'], out, **kwargs)
        self.assertEqual('final_candidate', result['status'], result.get('errors'))
        return out / 'check.json'

    def deliver(self, report, **kwargs):
        return workflow.deliver(self.f['packet'], self.f['author'], self.f['pin'], report,
                                self.output('bundle'), **kwargs)

    def lesson_path(self):
        return self.f['author'] / self.f['ids'][0] / 'lesson.json'

    def change_lesson(self, change):
        path = self.lesson_path()
        obj = workflow.load(path)
        change(obj)
        dump(path, obj)

    def assert_checkpoint(self, text=None, **kwargs):
        result = self.check(**kwargs)
        self.assertEqual('checkpoint', result['status'])
        self.assertEqual('failed', result['mechanical_checks'])
        self.assertTrue(result['errors'])
        if text:
            self.assertIn(text, '\n'.join(result['errors']))
        return result

    def compare(self):
        path = self.output('compare').with_suffix('.json')
        prefix = self.f['config']['submission_prefix'] + '/'
        dump(path, {'base_commit': self.f['config']['base_commit'], 'head_commit': '2' * 40,
                    'changed': {prefix + p: h for p, h in workflow.scan(self.f['author']).items()}})
        return path

    def test_sensitive_source_refs_rejected_before_any_source_read(self):
        # Invented names only. No credential files are created or opened.
        paths = ['.git/config', '.Git/config', '.ssh/id_rsa', '.aws/credentials',
                 '.gnupg/private.key', '.config/account.json', '.env',
                 'docs/.env.production', 'docs/id_ed25519', 'docs/private.pem',
                 'docs/credentials.json', 'docs/account.p12']
        for name in paths:
            with self.subTest(name=name):
                config=copy.deepcopy(self.f['config'])
                config['source_refs'][name]='0'*64
                config_path=self.output('config').with_suffix('.json')
                dump(config_path,config)
                with mock.patch.object(workflow,'read',wraps=workflow.read) as reader:
                    with self.assertRaisesRegex(workflow.Invalid,'sensitive'):
                        workflow.prepare(config_path,self.f['source'],self.output('packet'))
                    self.assertEqual([mock.call(config_path)],reader.call_args_list)

    def test_prepare_is_explicitly_not_content_validation(self):
        self.assertEqual('prepared', self.f['prepared']['status'])
        self.assertEqual('not_run', self.f['prepared']['content_validation'])
        self.assertEqual('checkpoint', self.f['incomplete']['status'])
        self.assertEqual('failed', self.f['incomplete']['mechanical_checks'])
        self.assertEqual('not_run', self.f['incomplete']['render']['status'])
        self.assertTrue(self.f['incomplete']['errors'])
        self.assertIn('TODO', (self.f['packet'] / 'templates/review.json').read_text())

    def test_three_lesson_offline_end_to_end_and_bundle_recheck(self):
        report = self.final_report()
        result = workflow.load(report)
        self.assertEqual(7, len(result['author_sha256']))
        self.assertEqual('scope_unverified', result['scope']['status'])
        self.assertEqual('not_run', result['render']['status'])
        self.assertTrue(result['synthetic'])
        for field in ('independent_scientific_review', 'independent_exposure_semantics',
                      'teacher_review', 'human_visual_review'):
            self.assertEqual('not_verified', result[field])
        self.assertEqual('not_run', result['runtime_device_qa'])
        delivered = self.deliver(report)
        self.assertEqual('final_candidate', delivered['status'])
        self.assertEqual(9, len(delivered['files']))
        prefix = self.f['config']['submission_prefix']
        bundle_author = Path(delivered['bundle']) / prefix
        for name, expected in result['author_sha256'].items():
            self.assertEqual(expected, workflow.digest((bundle_author / name).read_bytes()))
        handoff = (bundle_author / 'evidence/handoff.md').read_text()
        self.assertIn('SYNTHETIC', handoff)
        self.assertIn('scope_unverified', handoff)
        self.assertIn('remain unverified', handoff)
        verified = workflow.check(self.f['packet'], bundle_author, self.f['pin'], self.output())
        self.assertEqual('final_candidate', verified['status'], verified['errors'])
        self.assertEqual(result['author_sha256'], verified['author_sha256'])

    def test_five_lesson_end_to_end(self):
        f = make_fixture(self.root / 'five', count=5)
        out = self.output()
        checked = workflow.check(f['packet'], f['author'], f['pin'], out)
        delivered = workflow.deliver(f['packet'], f['author'], f['pin'], out / 'check.json', self.output('five-bundle'))
        self.assertEqual(11, len(checked['author_sha256']))
        self.assertEqual(13, len(delivered['files']))
        self.assertEqual('final_candidate', delivered['status'])

    def test_original_question_objects_and_examples_are_preserved(self):
        snapshot = workflow.load(self.f['snapshot_path'])
        for kid in self.f['ids']:
            authored = workflow.load(self.f['author'] / kid / 'lesson.json')
            examples = snapshot['lessons'][kid]['original_examples']
            self.assertEqual(examples, authored['original_examples'])
            self.assertEqual([snapshot['questions'][e['question_id']] for e in examples], authored['original_questions'])
            self.assertEqual('AUTHOR_DRAFT', authored['status'])
            self.assertIs(False, authored['human_reviewed'])

    def test_no_renderer_remains_not_run_and_does_not_imply_visual_pass(self):
        with mock.patch.object(workflow.shutil, 'which', return_value=None):
            report = self.final_report(render_images=True)
        result = workflow.load(report)
        self.assertEqual('not_run', result['render']['status'])
        self.assertIn('no installed', result['render']['reason'])
        self.assertEqual('not_verified', result['human_visual_review'])
        self.assertEqual('final_candidate', self.deliver(report)['status'])

    def test_no_git_is_needed_in_explicit_offline_mode(self):
        with mock.patch.object(workflow.shutil, 'which', return_value=None), \
             mock.patch.object(workflow.subprocess, 'run', side_effect=AssertionError('must stay offline')):
            result = self.check()
        self.assertEqual('final_candidate', result['status'])
        self.assertEqual('scope_unverified', result['scope']['status'])
        self.assertIn('not independently verified', result['source_provenance'])

    def test_missing_and_extra_author_files(self):
        target = self.f['author'] / self.f['ids'][0] / 'diagram.svg'
        contents = target.read_bytes()
        target.unlink()
        self.assert_checkpoint('missing=')
        target.write_bytes(contents)
        (self.f['author'] / 'check_content.py').write_text('raise RuntimeError("must never execute")')
        with mock.patch.object(workflow.subprocess, 'run', side_effect=AssertionError('author code executed')):
            self.assert_checkpoint('extra=')

    def test_extra_lesson_directory_is_rejected(self):
        extra = self.f['author'] / 'unknown-lesson'
        extra.mkdir()
        (extra / 'lesson.json').write_text('{}')
        self.assert_checkpoint('unknown-lesson/lesson.json')

    def test_unexpected_evidence_is_not_implicitly_allowed(self):
        path = self.f['author'] / 'evidence/fabricated-pass.json'
        dump(path, {'pass': True})
        self.assert_checkpoint('evidence/fabricated-pass.json')

    def test_known_generated_evidence_does_not_certify_author_content(self):
        dump(self.f['author'] / 'evidence/check.json', {'status': 'accepted', 'teacher_review': 'passed'})
        (self.f['author'] / 'evidence/handoff.md').write_text('Fabricated acceptance is untrusted prose.')
        result = self.check()
        self.assertEqual('final_candidate', result['status'])
        self.assertEqual('not_verified', result['teacher_review'])
        self.assertNotIn('evidence/check.json', result['author_sha256'])

    def test_unknown_missing_and_extra_lesson_ids_or_fields(self):
        original = workflow.load(self.lesson_path())
        changes = [lambda d: d.update(knowledge_id='unknown-id'),
                   lambda d: d.pop('knowledge_id'),
                   lambda d: d.update(unsupported_field='extra'),
                   lambda d: d.pop('scope')]
        for change in changes:
            with self.subTest(change=change):
                dump(self.lesson_path(), copy.deepcopy(original))
                self.change_lesson(change)
                self.assert_checkpoint()

    def test_review_requires_exact_ids_and_completed_self_review(self):
        path = self.f['author'] / 'review.json'
        original = workflow.load(path)
        kid = self.f['ids'][0]
        changes = [lambda d: d['lessons'].pop(kid),
                   lambda d: d['lessons'].update(unknown=copy.deepcopy(d['lessons'][kid])),
                   lambda d: d['lessons'][kid].update(self_review_complete=False),
                   lambda d: d['lessons'][kid].update(evidence_refs=['unknown-source']),
                   lambda d: d.update(unverified=[]),
                   lambda d: d.update(extra='unsupported')]
        for change in changes:
            with self.subTest(change=change):
                obj = copy.deepcopy(original)
                change(obj)
                dump(path, obj)
                self.assert_checkpoint('review:')

    def test_author_cannot_claim_human_review_or_accepted_status(self):
        for field, value in [('human_reviewed', True), ('status', 'ACCEPTED')]:
            with self.subTest(field=field):
                original = workflow.load(self.lesson_path())
                self.change_lesson(lambda d: d.update({field: value}))
                self.assert_checkpoint('author status')
                dump(self.lesson_path(), original)

    def test_frozen_example_question_and_problem_drift(self):
        original = workflow.load(self.lesson_path())
        changes = [lambda d: d['original_questions'][0]['metadata'].update(fixture=False),
                   lambda d: d['original_examples'][0].update(problem='Changed original.'),
                   lambda d: d['examples'][0].update(question_id='unknown-question'),
                   lambda d: d['examples'][0].update(problem='Changed original.'),
                   lambda d: d['examples'].clear()]
        for change in changes:
            with self.subTest(change=change):
                dump(self.lesson_path(), copy.deepcopy(original))
                self.change_lesson(change)
                self.assert_checkpoint()

    def test_example_depth_sources_and_placeholders_are_checked(self):
        original = workflow.load(self.lesson_path())
        changes = [lambda d: d['examples'][0].update(steps=['Only one step.']),
                   lambda d: d['sources'][0].update(read=False),
                   lambda d: d['sources'][0].update(url='file:///untrusted'),
                   lambda d: d['sources'].append(copy.deepcopy(d['sources'][0])),
                   lambda d: d.update(title='TODO'),
                   lambda d: d['diagram'].update(fallback=''),
                   lambda d: d['diagram'].update(file='../diagram.svg')]
        for change in changes:
            with self.subTest(change=change):
                dump(self.lesson_path(), copy.deepcopy(original))
                self.change_lesson(change)
                self.assert_checkpoint()

    def test_exposure_unknown_duplicate_missing_ids_and_invalid_evidence(self):
        original = workflow.load(self.lesson_path())
        qid = original['examples'][0]['question_id']
        changes = [lambda d: d['exposure'].pop('concepts'),
                   lambda d: d['exposure'].update(unknown_area={}),
                   lambda d: d['exposure']['examples'].update(question_ids=['unknown-question']),
                   lambda d: d['exposure']['examples'].update(question_ids=[qid, qid]),
                   lambda d: d['exposure']['diagram_svg'].update(question_ids=[], reasons=[]),
                   lambda d: d['exposure']['examples'].update(reasons=[]),
                   lambda d: d['exposure']['examples']['reasons'][0].update(locator='/concepts/0/body'),
                   lambda d: d['exposure']['examples']['reasons'][0].update(locator='/examples/99/answer'),
                   lambda d: d['exposure']['examples']['reasons'][0].update(excerpt='Absent quotation'),
                   lambda d: d['exposure']['diagram_svg']['reasons'][0].update(locator='/examples/0/answer')]
        for change in changes:
            with self.subTest(change=change):
                dump(self.lesson_path(), copy.deepcopy(original))
                self.change_lesson(change)
                self.assert_checkpoint()

    def test_source_drift_prevents_prepare(self):
        self.f['snapshot_path'].write_bytes(self.f['snapshot_path'].read_bytes() + b'\n')
        out = self.output('packet')
        with self.assertRaisesRegex(workflow.Invalid, 'source drift'):
            workflow.prepare(self.f['config_path'], self.f['source'], out)
        self.assertFalse(out.exists())

    def test_packet_missing_extra_and_changed_files(self):
        for kind in ('extra', 'missing', 'changed'):
            with self.subTest(kind=kind):
                packet = self.output('packet-copy')
                shutil.copytree(self.f['packet'], packet)
                if kind == 'extra':
                    (packet / 'unlisted.txt').write_text('extra')
                elif kind == 'missing':
                    (packet / 'TASK.md').unlink()
                else:
                    (packet / 'TASK.md').write_text('modified')
                with self.assertRaisesRegex(workflow.Invalid, 'packet missing/extra/drifted files'):
                    workflow.check(packet, self.f['author'], self.f['pin'], self.output())

    def test_manifest_pin_and_tool_hash_mismatch(self):
        with self.assertRaisesRegex(workflow.Invalid, 'manifest hash mismatch'):
            workflow.check(self.f['packet'], self.f['author'], 'f' * 64, self.output())
        with mock.patch.object(workflow, 'tools_hashes', return_value={'workflow.py': '0' * 64}):
            with self.assertRaisesRegex(workflow.Invalid, 'tool version/hash mismatch'):
                self.check()

    def test_duplicate_json_keys_and_nonfinite_numbers(self):
        path = self.lesson_path()
        path.write_text('{"schema":"content-workflow-1","schema":"content-workflow-1"}')
        self.assert_checkpoint('duplicate JSON key')
        path.write_text('{"value":NaN}')
        self.assert_checkpoint('nonfinite JSON')

    def test_strict_config_schema_ids_batch_size_and_paths(self):
        original = self.f['config']
        changes = [lambda d: d.update(unrecognized=True),
                   lambda d: d.update(schema='unknown-version'),
                   lambda d: d.update(base_commit='short'),
                   lambda d: d['lessons'].append(copy.deepcopy(d['lessons'][0])),
                   lambda d: d['lessons'][0].update(id='../escape'),
                   lambda d: d['lessons'][0].update(extra='unexpected'),
                   lambda d: d.update(lessons=[dict(d['lessons'][0], id='over-%d' % i) for i in range(6)]),
                   lambda d: d.update(source_refs={}),
                   lambda d: d.update(snapshot='missing.json'),
                   lambda d: d.update(submission_prefix='../escape'),
                   lambda d: d.update(submission_prefix='src/runtime'),
                   lambda d: d.update(extra_allowlist=['nested/note.md']),
                   lambda d: d.update(extra_allowlist=['run.py'])]
        for change in changes:
            with self.subTest(change=change):
                config = copy.deepcopy(original)
                change(config)
                with self.assertRaises((workflow.Invalid, KeyError, TypeError)):
                    workflow.config_check(config)

    def test_casefold_aliases_in_config_ids_sources_and_notes_are_rejected(self):
        changes = [lambda d: (d['lessons'][0].update(id='A'), d['lessons'][1].update(id='a')),
                   lambda d: d['source_refs'].update({'Foo/source.json': '0' * 64,
                                                      'foo/other.json': '1' * 64}),
                   lambda d: d.update(extra_allowlist=['NOTE.md', 'note.md'])]
        for change in changes:
            with self.subTest(change=change):
                config = copy.deepcopy(self.f['config'])
                change(config)
                with self.assertRaisesRegex(workflow.Invalid, 'casefold path collision'):
                    workflow.config_check(config)

    def test_scan_rejects_casefold_directory_component_aliases(self):
        folder = self.output('aliases')
        (folder / 'Folder').mkdir(parents=True)
        (folder / 'folder').mkdir(exist_ok=True)
        if (folder / 'Folder').samefile(folder / 'folder'):
            self.skipTest('case-insensitive filesystem cannot create distinct directory aliases')
        (folder / 'Folder/first.txt').write_text('first')
        (folder / 'folder/second.txt').write_text('second')
        with self.assertRaisesRegex(workflow.Invalid, 'casefold path collision'):
            workflow.scan(folder)

    def test_extra_allowlisted_notes_require_real_nonplaceholder_text(self):
        config = copy.deepcopy(self.f['config'])
        config['extra_allowlist'] = ['notes.md']
        config_path = self.root / 'notes-config.json'
        dump(config_path, config)
        packet = self.output('notes-packet')
        prepared = workflow.prepare(config_path, self.f['source'], packet)
        self.f.update(config=config, packet=packet, pin=prepared['packet_sha256'])
        note = self.f['author'] / 'notes.md'
        for content in ('', '  ', 'TODO', 'TBD', '待填写', '请填写', 'TODO: explain later'):
            with self.subTest(content=content):
                note.write_text(content, encoding='utf-8')
                self.assert_checkpoint('extra note empty or placeholder')
        note.write_text('A TODO list is discussed as ordinary fictional prose.', encoding='utf-8')
        result = self.check()
        self.assertEqual('final_candidate', result['status'], result['errors'])
        self.assertIn('notes.md', result['author_sha256'])

    def test_placeholder_detection_does_not_reject_normal_prose(self):
        for value in ('TODO', 'tbd', '待填写', '请填写', ' TODO: missing section ', 'TBD：later'):
            with self.subTest(value=value):
                self.assertFalse(workflow.text(value))
        for value in ('A TODO list is an ordinary phrase.', 'TODO list', 'Discuss TBD as a literal token.',
                      'The word 请填写 appears in this synthetic explanation.'):
            with self.subTest(value=value):
                self.assertTrue(workflow.text(value))
        self.change_lesson(lambda d: d.update(title='TODO list as an ordinary fixture title'))
        self.assertEqual('final_candidate', self.check()['status'])

    def test_explicit_batch_exception_and_top_level_notes(self):
        c = copy.deepcopy(self.f['config'])
        c['lessons'] = c['lessons'][:1]
        self.assertEqual(1, len(workflow.config_check(c)))
        c['lessons'] = copy.deepcopy(self.f['config']['lessons'][:2])
        c['extra_allowlist'] = ['notes.md']
        self.assertEqual(2, len(workflow.config_check(c)))
        self.assertIn('notes.md', workflow.author_files(c))
        c['lessons'] = [dict(c['lessons'][0], id='exception-%d' % i) for i in range(6)]
        c['batch_exception'] = 'Synthetic compatibility test of explicit exception.'
        self.assertEqual(6, len(workflow.config_check(c)))

    def test_strict_snapshot_question_ids_sources_and_baseline(self):
        original = workflow.load(self.f['snapshot_path'])
        kid = self.f['ids'][0]
        qid = next(iter(original['questions']))
        changes = [lambda d: d.update(base_commit='9' * 40),
                   lambda d: d['lessons'].pop(kid),
                   lambda d: d['questions'][qid].update(id='changed-id'),
                   lambda d: d['lessons'][kid].update(original_examples=[]),
                   lambda d: d['lessons'][kid]['original_examples'][0].update(question_id='unknown'),
                   lambda d: d['lessons'][kid].pop('source_object')]
        for change in changes:
            with self.subTest(change=change):
                obj = copy.deepcopy(original)
                change(obj)
                with self.assertRaises((workflow.Invalid, KeyError, TypeError)):
                    workflow.snapshot_check(obj, self.f['config'])

    def test_unsafe_static_svg_forms_are_rejected(self):
        safe_svg = (self.f['author'] / self.f['ids'][0] / 'diagram.svg').read_text()
        bad = {
            'script': safe_svg.replace('</svg>', '<script>alert(1)</script></svg>'),
            'foreign_object': safe_svg.replace('</svg>', '<foreignObject/></svg>'),
            'image': safe_svg.replace('</svg>', '<image href="https://example.invalid/x.png"/></svg>'),
            'event_handler': safe_svg.replace('<svg ', '<svg onload="alert(1)" '),
            'style': safe_svg.replace('<svg ', '<svg style="fill:red" '),
            'external_url': safe_svg.replace('fill="none"', 'fill="url(https://example.invalid/x)"'),
            'data_uri': safe_svg.replace('fill="none"', 'fill="data:text/html,test"'),
            'processing_instruction': '<?xml version="1.0"?>' + safe_svg,
            'entity': '<!DOCTYPE svg [<!ENTITY x "bad">]>' + safe_svg,
            'foreign_namespace': safe_svg.replace('</svg>', '<x:node xmlns:x="https://example.invalid/"/></svg>'),
            'animation': safe_svg.replace('</svg>', '<animate/></svg>'),
            'nonfinite_viewbox': safe_svg.replace('0 0 900 400', '0 0 inf 400'),
            'negative_viewbox': safe_svg.replace('0 0 900 400', '0 0 -900 400'),
            'placeholder': safe_svg.replace('SYNTHETIC TEST ONLY', 'TODO'),
            'extreme_viewbox': safe_svg.replace('0 0 900 400', '0 0 9000000 400'),
            'extreme_origin': safe_svg.replace('0 0 900 400', '99999999 0 900 400'),
            'tiny_aspect': safe_svg.replace('0 0 900 400', '0 0 1 900'),
            'huge_aspect': safe_svg.replace('0 0 900 400', '0 0 900 1'),
            'intrinsic_huge': safe_svg.replace('<svg ', '<svg width="99999999" height="400" '),
            'intrinsic_small_aspect': safe_svg.replace('<svg ', '<svg width="1" height="900" '),
            'intrinsic_units': safe_svg.replace('<svg ', '<svg width="90%" height="40cm" '),
            'intrinsic_negative': safe_svg.replace('<svg ', '<svg width="-90" '),
            'intrinsic_nonfinite': safe_svg.replace('<svg ', '<svg width="inf" '),
            'css_escape': safe_svg.replace('fill="none"', r'fill="u\72l(\66ile\3a///tmp/synthetic-never-read)"'),
            'css_escape_plain_color': safe_svg.replace('fill="none"', r'fill="\72 ed"'),
            'css_comment': safe_svg.replace('fill="none"', 'fill="u/**/rl(#x)"'),
        }
        for kind, svg in bad.items():
            with self.subTest(kind=kind):
                with self.assertRaises(workflow.Invalid):
                    workflow.svg_check(svg.encode())
        self.assertIn('SYNTHETIC', workflow.svg_check(safe_svg.encode()))

    def test_missing_svg_accessibility_text_is_rejected(self):
        for raw in (b'<svg viewBox="0 0 10 10"><text>Label</text></svg>',
                    b'<svg viewBox="0 0 10 10"><title/><desc/></svg>'):
            with self.subTest(raw=raw):
                with self.assertRaises(workflow.Invalid):
                    workflow.svg_check(raw)

    def test_path_traversal_is_rejected(self):
        for path in ('../secret', '/etc/passwd', 'a/../b', 'a//b', 'a/./b', 'a\\b', 'C:drive', 'a\x00b'):
            with self.subTest(path=path):
                with self.assertRaises(workflow.Invalid):
                    workflow.rel(path)

    def test_symlink_file_directory_and_source_are_rejected(self):
        target = self.lesson_path()
        external = self.root / 'outside.json'
        external.write_bytes(target.read_bytes())
        target.unlink()
        target.symlink_to(external)
        with self.assertRaisesRegex(workflow.Invalid, 'symlink forbidden'):
            self.check()
        target.unlink()
        target.write_bytes(external.read_bytes())
        link = self.root / 'author-link'
        link.symlink_to(self.f['author'], target_is_directory=True)
        with self.assertRaisesRegex(workflow.Invalid, 'symlink forbidden'):
            workflow.check(self.f['packet'], link, self.f['pin'], self.output())
        source_link = self.root / 'source-link'
        source_link.symlink_to(self.f['source'], target_is_directory=True)
        with self.assertRaisesRegex(workflow.Invalid, 'symlink forbidden'):
            workflow.prepare(self.f['config_path'], source_link, self.output('packet'))

    def test_existing_output_is_never_overwritten(self):
        out = self.output()
        out.mkdir()
        sentinel = out / 'sentinel.txt'
        sentinel.write_text('keep')
        with self.assertRaisesRegex(workflow.Invalid, 'output already exists'):
            workflow.check(self.f['packet'], self.f['author'], self.f['pin'], out)
        self.assertEqual('keep', sentinel.read_text())
        self.assertEqual(['sentinel.txt'], [p.name for p in out.iterdir()])

    def test_output_cannot_contaminate_input_directories(self):
        for out in (self.f['author'] / 'nested', self.f['packet'] / 'nested'):
            with self.subTest(out=out):
                with self.assertRaisesRegex(workflow.Invalid, 'outside input'):
                    workflow.check(self.f['packet'], self.f['author'], self.f['pin'], out)
                self.assertFalse(out.exists())
        with self.assertRaisesRegex(workflow.Invalid, 'outside input'):
            workflow.prepare(self.f['config_path'], self.f['source'], self.f['source'] / 'nested')

    def test_output_cannot_be_created_in_pinned_tools_directory(self):
        out = workflow.HERE / 'synthetic-test-output-must-not-exist'
        self.assertFalse(out.exists())
        with self.assertRaisesRegex(workflow.Invalid, 'outside pinned tool directory'):
            workflow.check(self.f['packet'], self.f['author'], self.f['pin'], out)
        self.assertFalse(out.exists())

    def test_deliver_rejects_incomplete_checkpoint(self):
        with self.assertRaisesRegex(workflow.Invalid, 'stale or fabricated'):
            self.deliver(self.f['root'] / 'incomplete-check/check.json')
        self.change_lesson(lambda d: d.update(title='TODO'))
        with self.assertRaisesRegex(workflow.Invalid, 'cannot deliver'):
            self.deliver(self.f['root'] / 'incomplete-check/check.json')

    def test_deliver_rejects_stale_author_bytes_even_if_still_valid(self):
        report = self.final_report()
        self.change_lesson(lambda d: d.update(title='Another valid fictional title.'))
        with self.assertRaisesRegex(workflow.Invalid, 'stale or fabricated'):
            self.deliver(report)
        self.assertEqual('final_candidate', self.deliver(self.final_report())['status'])

    def test_deliver_rejects_fabricated_hashes_and_review_claims(self):
        report = self.final_report()
        original = workflow.load(report)
        changes = [lambda d: d['author_sha256'].update({'review.json': '0' * 64}),
                   lambda d: d.update(packet_sha256='0' * 64),
                   lambda d: d['tool_hashes'].update({'workflow.py': '0' * 64}),
                   lambda d: d['source_sha256'].update({next(iter(d['source_sha256'])): '0' * 64}),
                   lambda d: d.update(teacher_review='passed'),
                   lambda d: d.update(status='accepted')]
        for change in changes:
            with self.subTest(change=change):
                obj = copy.deepcopy(original)
                change(obj)
                dump(report, obj)
                with self.assertRaisesRegex(workflow.Invalid, 'stale or fabricated'):
                    self.deliver(report)

    def test_deliver_rejects_empty_fabricated_render_success(self):
        report = self.final_report()
        obj = workflow.load(report)
        obj['render'] = {'status': 'exported', 'tool': 'rsvg-convert', 'files': [], 'human_visual_review': 'not_verified'}
        dump(report, obj)
        with self.assertRaisesRegex(workflow.Invalid, 'render'):
            self.deliver(report)

    def test_deliver_rejects_missing_render_bytes_and_invalid_status(self):
        report = self.final_report()
        original = workflow.load(report)
        records = [{'lesson': kid, 'width': width, 'status': 'exported', 'sha256': '0' * 64}
                   for kid in self.f['ids'] for width in (360, 900)]
        for render in ({'status': 'passed'},
                       {'status': 'exported', 'tool': 'rsvg-convert', 'files': records,
                        'human_visual_review': 'not_verified'}):
            with self.subTest(status=render['status']):
                obj = copy.deepcopy(original)
                obj['render'] = render
                dump(report, obj)
                with self.assertRaises(workflow.Invalid):
                    self.deliver(report)

    def test_png_artifact_header_dimensions_are_bounded(self):
        def header(width, height):
            return b'\x89PNG\r\n\x1a\n' + struct.pack('>I', 13) + b'IHDR' + struct.pack('>II', width, height)
        for raw, expected_width in ((b'not-png', 360), (header(900, 400), 360),
                                    (header(360, 0), 360), (header(360, 7201), 360),
                                    (header(900, 99999999), 900)):
            with self.subTest(raw=raw, width=expected_width):
                self.assertFalse(workflow.png_valid(raw, expected_width))

    def test_deliver_rejects_fabricated_non_png_render_artifacts(self):
        report = self.final_report()
        previews = report.parent / 'previews'
        previews.mkdir()
        records = []
        for kid in self.f['ids']:
            for width in (360, 900):
                raw = b'This is not a PNG image.'
                (previews / ('%s-%d.png' % (kid, width))).write_bytes(raw)
                records.append({'lesson': kid, 'width': width, 'status': 'exported',
                                'sha256': workflow.digest(raw)})
        obj = workflow.load(report)
        obj['render'] = {'status': 'exported', 'tool': 'rsvg-convert', 'files': records,
                         'human_visual_review': 'not_verified'}
        dump(report, obj)
        with self.assertRaises(workflow.Invalid):
            self.deliver(report)

    def test_compare_consistency_never_authenticates_remote_origin(self):
        compare = self.compare()
        report = self.final_report(compare=compare)
        result = workflow.load(report)
        self.assertEqual('offline_compare_consistent_origin_unverified', result['scope']['status'])
        self.assertEqual('maintainer_must_verify_independently', result['scope']['remote_origin'])
        self.assertEqual(workflow.digest(compare.read_bytes()), result['scope']['compare_sha256'])
        delivered = self.deliver(report, compare=compare)
        self.assertEqual(result['scope'], delivered['scope'])

    def test_compare_rejects_forbidden_missing_extra_paths_and_wrong_hashes(self):
        path = self.compare()
        original = workflow.load(path)
        first = next(iter(original['changed']))
        changes = [lambda d: d.update(base_commit='3' * 40),
                   lambda d: d.update(head_commit='short'),
                   lambda d: d.update(extra='unsupported'),
                   lambda d: d['changed'].pop(first),
                   lambda d: d['changed'].update({first: '0' * 64}),
                   lambda d: d['changed'].update({'src/runtime.py': '0' * 64}),
                   lambda d: d['changed'].update({'../escape': '0' * 64})]
        for change in changes:
            with self.subTest(change=change):
                obj = copy.deepcopy(original)
                change(obj)
                dump(path, obj)
                self.assert_checkpoint('scope:', compare=path)

    def test_compare_scope_base_is_separate_from_frozen_source_base(self):
        compare = self.compare()
        obj = workflow.load(compare)
        obj['base_commit'] = '4' * 40
        dump(compare, obj)
        self.assert_checkpoint('compare base/head/schema', compare=compare)
        report = self.final_report(compare=compare, scope_base='4' * 40)
        checked = workflow.load(report)
        self.assertEqual('4' * 40, checked['scope']['base'])
        self.assertEqual(self.f['config']['base_commit'], workflow.load(self.f['packet'] / 'config.json')['base_commit'])
        self.assertEqual(self.f['config']['source_refs'], checked['source_sha256'])
        self.assertEqual('final_candidate', self.deliver(report, compare=compare, scope_base='4' * 40)['status'])
        obj['base_commit'] = '5' * 40
        dump(compare, obj)
        with self.assertRaisesRegex(workflow.Invalid, 'stale or fabricated'):
            self.deliver(report, compare=compare, scope_base='5' * 40)

    def test_scope_base_requires_full_commit_sha(self):
        self.assert_checkpoint('scope base must be full SHA', scope_base='short')

    def test_compare_changes_invalidate_existing_report(self):
        compare = self.compare()
        report = self.final_report(compare=compare)
        obj = workflow.load(compare)
        obj['head_commit'] = '3' * 40
        dump(compare, obj)
        with self.assertRaisesRegex(workflow.Invalid, 'stale or fabricated'):
            self.deliver(report, compare=compare)

    def test_cli_checkpoint_blocked_and_success_exit_codes(self):
        common = [sys.executable, str(workflow.HERE / 'workflow.py'), 'check',
                  '--packet', str(self.f['packet']), '--submission', str(self.f['author']),
                  '--packet-sha', self.f['pin']]
        run = subprocess.run(common + ['--out', str(self.output())], capture_output=True, text=True)
        self.assertEqual(0, run.returncode, run.stderr)
        self.assertEqual('final_candidate', json.loads(run.stdout)['status'])
        self.change_lesson(lambda d: d.update(title='TODO'))
        run = subprocess.run(common + ['--out', str(self.output())], capture_output=True, text=True)
        self.assertEqual(1, run.returncode, run.stderr)
        self.assertEqual('checkpoint', json.loads(run.stdout)['status'])
        blocked = common[:]
        blocked[-1] = '0' * 64
        run = subprocess.run(blocked + ['--out', str(self.output())], capture_output=True, text=True)
        self.assertEqual(2, run.returncode)
        self.assertEqual('blocked', json.loads(run.stderr)['status'])
        self.assertNotIn('Traceback', run.stderr)


@unittest.skipUnless(shutil.which('git'), 'Git is optional; installed Git needed for synthetic repository tests')
class GitScopeTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix='content-workflow-git-test-')
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.repo = self.root / 'synthetic-repo'
        self.repo.mkdir()
        self.env = dict(os.environ, GIT_CONFIG_NOSYSTEM='1', GIT_CONFIG_GLOBAL=os.devnull,
                        GIT_AUTHOR_NAME='Synthetic Fixture', GIT_AUTHOR_EMAIL='fixture@example.invalid',
                        GIT_COMMITTER_NAME='Synthetic Fixture', GIT_COMMITTER_EMAIL='fixture@example.invalid')
        self.run_git('init', '-q')
        for name in ('README.md', 'src/runtime.txt', 'public/index.txt', 'docs/collaboration/legacy.txt'):
            p = self.repo / name
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text('Synthetic baseline only.\n')
        self.run_git('add', '.')
        self.run_git('-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'Synthetic test baseline')
        self.base = self.run_git('rev-parse', 'HEAD').strip()
        self.f = make_fixture(self.root / 'fixture', base_commit=self.base)
        self.author = self.repo / self.f['config']['submission_prefix']
        self.author.parent.mkdir(parents=True, exist_ok=True)
        shutil.copytree(self.f['author'], self.author)
        self.serial = 0

    def run_git(self, *args):
        result = subprocess.run(['git', '-C', str(self.repo), *args], capture_output=True,
                                text=True, env=self.env, check=True)
        return result.stdout

    def check(self):
        self.serial += 1
        return workflow.check(self.f['packet'], self.author, self.f['pin'],
                              self.root / ('check-%d' % self.serial), repo=self.repo)

    def test_scope_includes_untracked_allowed_submission(self):
        result = self.check()
        self.assertEqual('final_candidate', result['status'], result['errors'])
        self.assertEqual('local_git_scope_checked', result['scope']['status'])
        self.assertEqual('not_verified', result['scope']['remote_origin'])
        self.assertEqual(7, len(result['scope']['changed']))
        self.assertEqual(self.base, self.run_git('rev-parse', 'HEAD').strip())

    def test_forbidden_runtime_public_old_package_and_untracked_paths(self):
        for name in ('src/runtime.txt', 'public/index.txt', 'docs/collaboration/legacy.txt', 'rogue.txt'):
            with self.subTest(path=name):
                target = self.repo / name
                old = target.read_bytes() if target.exists() else None
                target.write_text('Unauthorized synthetic change.\n')
                result = self.check()
                self.assertEqual('checkpoint', result['status'])
                self.assertIn('git changed path outside allowlist', '\n'.join(result['errors']))
                if old is None:
                    target.unlink()
                else:
                    target.write_bytes(old)

    def test_git_read_invocations_disable_hooks_fsmonitor_and_diff_helpers(self):
        def git_result(command, **kwargs):
            stdout = (self.base + '\n').encode() if 'rev-parse' in command else b''
            return subprocess.CompletedProcess(command, 0, stdout=stdout, stderr=b'')
        with mock.patch.object(workflow.subprocess, 'run', side_effect=git_result) as run:
            result = self.check()
        self.assertEqual('final_candidate', result['status'], result['errors'])
        commands = [args.args[0] for args in run.call_args_list]
        self.assertEqual(3, len(commands))
        self.assertEqual(self.base, result['scope']['checked_head'])
        for command in commands:
            self.assertIn('core.fsmonitor=false', command)
            self.assertIn('core.hooksPath=/dev/null', command)
        diff = next(command for command in commands if 'diff' in command)
        self.assertIn('--no-ext-diff', diff)
        self.assertIn('--no-textconv', diff)

    def test_staged_forbidden_change_is_rejected(self):
        (self.repo / 'src/runtime.txt').write_text('Changed staged synthetic content.')
        self.run_git('add', 'src/runtime.txt')
        result = self.check()
        self.assertEqual('checkpoint', result['status'])
        self.assertIn('git changed path outside allowlist', '\n'.join(result['errors']))

    def test_wrong_submission_location_is_rejected(self):
        result = workflow.check(self.f['packet'], self.f['author'], self.f['pin'],
                                self.root / 'wrong-location', repo=self.repo)
        self.assertEqual('checkpoint', result['status'])
        self.assertIn('git submission path mismatch', '\n'.join(result['errors']))

    def test_data_task_and_author_commits_use_explicit_scope_base(self):
        # A freezes fictional source data without a self-referential base field.
        snapshot = workflow.load(self.f['snapshot_path'])
        snapshot.pop('base_commit')
        dump(self.f['snapshot_path'], snapshot)
        for name in self.f['config']['source_refs']:
            destination = self.repo / name
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(self.f['source'] / name, destination)
        self.run_git('add', '--', *self.f['config']['source_refs'])
        self.run_git('-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'A: synthetic frozen data')
        data_base = self.run_git('rev-parse', 'HEAD').strip()
        config = copy.deepcopy(self.f['config'])
        config['base_commit'] = data_base
        config['source_refs'] = {name: workflow.digest((self.f['source'] / name).read_bytes())
                                 for name in config['source_refs']}
        config_path = self.root / 'data-config.json'
        dump(config_path, config)
        packet = self.root / 'prepared-data-packet'
        prepared = workflow.prepare(config_path, self.f['source'], packet, repo=self.repo)
        pin = prepared['packet_sha256']

        # B records the prepared task separately. This is not an ignored path.
        task_path = 'docs/collaboration/tasks/synthetic-task'
        shutil.copytree(packet, self.repo / task_path)
        self.run_git('add', '--', task_path)
        self.run_git('-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'B: synthetic prepared task')
        scope_base = self.run_git('rev-parse', 'HEAD').strip()

        # C contains the fictional completed author batch only.
        self.run_git('add', '--', config['submission_prefix'])
        self.run_git('-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'C: synthetic author content')
        author_head = self.run_git('rev-parse', 'HEAD').strip()
        default = workflow.check(packet, self.author, pin, self.root / 'default-scope', repo=self.repo)
        self.assertEqual('checkpoint', default['status'])
        self.assertIn('git changed path outside allowlist', '\n'.join(default['errors']))

        report_dir = self.root / 'explicit-scope'
        checked = workflow.check(packet, self.author, pin, report_dir,
                                 repo=self.repo, scope_base=scope_base)
        self.assertEqual('final_candidate', checked['status'], checked['errors'])
        self.assertEqual(scope_base, checked['scope']['base'])
        self.assertEqual(data_base, workflow.load(packet / 'config.json')['base_commit'])
        self.assertEqual(config['source_refs'], checked['source_sha256'])
        self.assertEqual(7, len(checked['scope']['changed']))
        report = report_dir / 'check.json'
        delivered = workflow.deliver(packet, self.author, pin, report, self.root / 'explicit-bundle',
                                     repo=self.repo, scope_base=scope_base)
        self.assertEqual('final_candidate', delivered['status'])
        with self.assertRaisesRegex(workflow.Invalid, 'stale or fabricated'):
            workflow.deliver(packet, self.author, pin, report, self.root / 'stale-scope-bundle',
                             repo=self.repo, scope_base=author_head)
        cli = subprocess.run([sys.executable, str(workflow.HERE / 'workflow.py'), 'check',
                              '--packet', str(packet), '--submission', str(self.author),
                              '--packet-sha', pin, '--out', str(self.root / 'cli-scope'),
                              '--repo', str(self.repo), '--scope-base', scope_base],
                             capture_output=True, text=True)
        self.assertEqual(0, cli.returncode, cli.stderr)
        self.assertEqual(scope_base, json.loads(cli.stdout)['scope']['base'])
        self.assertEqual(author_head, self.run_git('rev-parse', 'HEAD').strip())
        self.assertEqual(author_head, checked['scope']['checked_head'])

        # D commits the two generated evidence files without rewriting their
        # pre-delivery observation into a self-referential final-commit claim.
        bundle_author = Path(delivered['bundle']) / config['submission_prefix']
        shutil.copytree(bundle_author / 'evidence', self.author / 'evidence')
        saved_evidence = (self.author / 'evidence/check.json').read_bytes()
        self.assertEqual(author_head, json.loads(saved_evidence)['scope']['checked_head'])
        self.run_git('add', '--', config['submission_prefix'] + '/evidence')
        self.run_git('-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'D: synthetic delivery evidence')
        final_head = self.run_git('rev-parse', 'HEAD').strip()
        final_check = workflow.check(packet, self.author, pin, self.root / 'post-commit-check',
                                     repo=self.repo, scope_base=scope_base)
        self.assertEqual('final_candidate', final_check['status'], final_check['errors'])
        self.assertEqual(scope_base, final_check['scope']['base'])
        self.assertEqual(final_head, final_check['scope']['checked_head'])
        self.assertEqual(9, len(final_check['scope']['changed']))
        expected_changed = {config['submission_prefix'] + '/' + name
                            for name in workflow.author_files(config)}
        expected_changed.update({config['submission_prefix'] + '/evidence/check.json',
                                 config['submission_prefix'] + '/evidence/handoff.md'})
        self.assertEqual(expected_changed, set(final_check['scope']['changed']))
        self.assertEqual(checked['author_sha256'], final_check['author_sha256'])
        self.assertEqual(saved_evidence, (self.author / 'evidence/check.json').read_bytes())
        self.assertEqual(final_head, self.run_git('rev-parse', 'HEAD').strip())
        self.assertEqual('', self.run_git('status', '--porcelain'))

    def test_git_backed_prepare_has_non_circular_snapshot_provenance(self):
        source = self.f['source']
        snapshot = workflow.load(self.f['snapshot_path'])
        snapshot.pop('base_commit')
        dump(self.f['snapshot_path'], snapshot)
        # Commit only fictional source files into this isolated temporary repo.
        for name in self.f['config']['source_refs']:
            target = self.repo / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source / name, target)
        self.run_git('add', '--', *self.f['config']['source_refs'])
        self.run_git('-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'Synthetic frozen source objects')
        base = self.run_git('rev-parse', 'HEAD').strip()
        c = copy.deepcopy(self.f['config'])
        c['base_commit'] = base
        c['source_refs'] = {name: workflow.digest((source / name).read_bytes()) for name in c['source_refs']}
        config_path = self.root / 'git-config.json'
        dump(config_path, c)
        packet = self.root / 'git-packet'
        result = workflow.prepare(config_path, source, packet, repo=self.repo)
        self.assertEqual('prepared', result['status'])
        manifest = workflow.load(packet / 'manifest.json')
        self.assertEqual('local_git_object_matches_base; remote origin not verified', manifest['source_provenance'])
        self.assertEqual(base, self.run_git('rev-parse', 'HEAD').strip())


if __name__ == '__main__':
    unittest.main()
