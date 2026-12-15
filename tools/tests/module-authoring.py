"""Focused offline tests. All IDs and content below are synthetic."""
import contextlib
import io
import json
import shutil
import subprocess
from pathlib import Path
import sys
import tempfile
import types
import unittest
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from content_plugins import author


class AuthorTests(unittest.TestCase):
    def test_template_has_existing_contract_and_deliberate_unfilled_guide(self):
        value = author.scaffold('synthetic-only', ['BIO-EXPT-9999', 'PHY-EM-9999'])
        self.assertEqual(value['schema'], 'science-guide-author-module-1')
        self.assertEqual(list(value['guides']), ['BIO-EXPT-9999', 'PHY-EM-9999'])
        self.assertTrue(all(item is None for item in value['guides'].values()))
        self.assertEqual(value['version'], 'synthetic-only-v1')
        self.assertEqual(len(value['sources']), 1)

    def test_bad_and_duplicate_identity_rejected(self):
        for ids in ([], ['BIO-EXPT-9999'] * 2, ['BIO-EXPT-0000'], ['BIO-EXPT-１２３４'], ['../x']):
            with self.subTest(ids=ids), self.assertRaises(ValueError):
                author.scaffold('synthetic-only', ids)
        with self.assertRaises(ValueError):
            author.scaffold('../escape', ['BIO-EXPT-9999'])

    def test_draft_never_overwrites(self):
        with tempfile.TemporaryDirectory() as temporary:
            path = Path(temporary) / 'module.json'
            author.write_draft(path, {'synthetic': True})
            with self.assertRaises(FileExistsError):
                author.write_draft(path, {'synthetic': False})
            self.assertEqual(json.loads(path.read_text()), {'synthetic': True})

    def test_duplicate_json_ids_not_silently_discarded(self):
        with tempfile.TemporaryDirectory() as temporary:
            path = Path(temporary) / 'module.json'
            path.write_text('{"guides":{"BIO-EXPT-9999":{},"BIO-EXPT-9999":{}}}')
            with self.assertRaisesRegex(ValueError, 'duplicate JSON key'):
                author.load_source(path)

    def test_commands_delegate_once_to_shared_service(self):
        # CLI routing test only; real service behavior is tested by module service.
        with tempfile.TemporaryDirectory() as temporary:
            path = Path(temporary) / 'module.json'
            value = author.scaffold('synthetic-only', ['BIO-EXPT-9999'])
            path.write_text(json.dumps(value))
            calls = []
            service = types.ModuleType('content_plugins.science_modules')
            def invoke(kind):
                def action(root, source):
                    calls.append((kind, root, source))
                    return {'guides': source['guides']}
                return action
            service.check_author_module = invoke('check')
            service.apply_author_module = invoke('apply')
            with patch.dict(sys.modules, {'content_plugins.science_modules': service}):
                for command in ('check', 'apply'):
                    with contextlib.redirect_stdout(io.StringIO()) as output:
                        self.assertEqual(author.main(['--root', temporary, command, '--module', str(path)]), 0)
                    self.assertFalse(json.loads(output.getvalue())['deployed'])
            self.assertEqual([call[0] for call in calls], ['check', 'apply'])
            self.assertEqual(calls[0][2], value)


class AuthorServiceTests(unittest.TestCase):
    def test_actual_cli_adds_once_in_temporary_repository(self):
        repository = Path(__file__).resolve().parents[2]
        if not (repository / 'content/science-base-module-registry.json').exists():
            self.skipTest('modular data fixture is unavailable in this partial checkout')
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary) / 'repo'
            root.mkdir()
            for relative in ('index.html', 'content/science-module-registry.json',
                             'content/science-base-module-registry.json',
                             'js/data/scienceGuideSeed.js', 'js/data/scienceBaseModuleManifest.js',
                             'js/data/scienceModuleManifest.js', 'js/core/science-guide-modules.js',
                             'js/core/science-guide-modules-finish.js'):
                target = root / relative
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(repository / relative, target)
            shutil.copytree(repository / 'js/data/science-modules', root / 'js/data/science-modules')
            from content_plugins.science_modules import read_science
            original_count = len(read_science(root)['guides'])
            def files():
                return {str(p.relative_to(root)): p.read_bytes() for p in root.rglob('*') if p.is_file()}
            (root / 'js/data/biology.js').write_text('window.BIOLOGY_CONTENT = ' + json.dumps({
                'cards': {'BIO-EXPT-9999': {'id': 'BIO-EXPT-9999', 'title': 'Synthetic card'}},
                'lessons': {'BIO-EXPT-9999': {'knowledge_id': 'BIO-EXPT-9999'}},
                'order': ['BIO-EXPT-9999']}) + ';', encoding='utf-8')
            before = files()
            source = Path(temporary) / 'synthetic.json'
            value = author.scaffold('synthetic-author-cli', ['BIO-EXPT-9999'])
            value['guides']['BIO-EXPT-9999'] = {
                'knowledge_id': 'BIO-EXPT-9999', 'title': 'Synthetic CLI fixture only',
                'subject': 'biology', 'examples': [{'title': 'Synthetic example',
                    'problem': 'Synthetic problem', 'answer': 'Synthetic answer',
                    'steps': [{'title': 'Synthetic step', 'body': 'Synthetic explanation'}]}]}
            value['sources'] = [{'id': 'synthetic-only', 'title': 'Offline fixture, not a course'}]
            value['recovery_scope'] = ' Synthetic CLI fixture only.'
            source.write_text(json.dumps(value), encoding='utf-8')
            with contextlib.redirect_stdout(io.StringIO()):
                author.main(['--root', str(root), 'check', '--module', str(source)])
            self.assertEqual(before, files())
            with contextlib.redirect_stdout(io.StringIO()):
                author.main(['--root', str(root), 'apply', '--module', str(source)])
            self.assertEqual(len(read_science(root)['guides']), original_count + 1)
            # Execute the actual generated HTML inventory, including the newly
            # registered synthetic module, through the browser-side loader.
            node = shutil.which('node')
            self.assertIsNotNone(node, 'Node is required for the module loader smoke test')
            script = r"""
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = process.argv[1], expected = Number(process.argv[2]);
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script[^>]+src=["']([^"']+)["']/g)].map(m => m[1].split('?')[0]);
const start = scripts.indexOf('js/data/scienceGuideSeed.js');
const end = scripts.indexOf('js/core/science-guide-modules-finish.js');
if (start < 0 || end <= start) throw new Error('missing module script inventory');
const context = {window: {}}; vm.createContext(context);
for (const file of scripts.slice(start, end + 1)) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, {filename: file});
}
if (context.window.SCIENCE_GUIDE_MODULE_STATUS.state !== 'ready') throw new Error('loader not ready');
if (Object.keys(context.window.SCIENCE_GUIDES.guides).length !== expected) throw new Error('guide count');
if (!context.window.SCIENCE_GUIDES.guides['BIO-EXPT-9999']) throw new Error('synthetic guide missing');
"""
            loaded = subprocess.run([node, '-e', script, str(root), str(original_count + 1)],
                                    capture_output=True, text=True)
            self.assertEqual(loaded.returncode, 0, loaded.stderr)
            after = files()
            self.assertEqual({p for p in before.keys() | after.keys() if before.get(p) != after.get(p)},
                             {'index.html', 'content/science-module-registry.json',
                              'content/science-modules/synthetic-author-cli.json',
                              'js/data/scienceModuleManifest.js',
                              'js/data/science-modules/synthetic-author-cli.js'})
            with contextlib.redirect_stderr(io.StringIO()), self.assertRaises(SystemExit) as failure:
                author.main(['--root', str(root), 'apply', '--module', str(source)])
            self.assertEqual(failure.exception.code, 2)
            self.assertEqual(after, files())


if __name__ == '__main__':
    unittest.main()
