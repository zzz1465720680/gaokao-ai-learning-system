import importlib.util
import os
from pathlib import Path
from queue import Queue
import sys
import tempfile
import threading
import time
import unittest
import uuid
from unittest.mock import patch

root = Path(__file__).resolve().parents[2]
stage = Path(sys.argv.pop(1)) if len(sys.argv) > 1 else root
sys.path.insert(0, str(root))
sys.dont_write_bytecode = True

def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

m = load('migration_test', stage / 'tools/migrate_browser_data.py')
d = load('launcher_test', stage / 'desktop_launcher.py')

class MigrationTests(unittest.TestCase):
    def setUp(self):
        self.base = root / 'tmp' / 'autosave-migration-fixtures' / uuid.uuid4().hex
        self.base.mkdir(parents=True)
        self.profile = self.base / 'desktop_profile'
        self.backup = self.base / 'browser_backup'
        self.browser = self.base / 'browser'
        self.browser.mkdir()
        (self.browser / 'CURRENT').write_text('old browser progress')
        self.source = {'browser': 'Test', 'idb_leveldb': str(self.browser), 'idb_blob': None, 'local_storage': None}
        self.patches = [patch.object(m, 'BACKUP_DIR', str(self.backup)), patch.object(m, 'find_browser_sources', return_value=[self.source])]
        for p in self.patches: p.start()

    def tearDown(self):
        for p in self.patches: p.stop()

    def db(self, relative='EBWebView/Default/IndexedDB/http_127.0.0.1_8899.indexeddb.leveldb'):
        path = self.profile / relative
        path.mkdir(parents=True)
        (path / 'CURRENT').write_text('new desktop progress')
        return path

    def test_existing_progress_is_never_overwritten(self):
        path = self.db()
        with patch.object(m, 'backup_browser_data') as backup:
            self.assertFalse(m.migrate_to_desktop_profile(str(self.profile)))
            backup.assert_not_called()
        self.assertEqual((path / 'CURRENT').read_text(), 'new desktop progress')

    def test_first_migration_then_next_launch_keeps_new_progress(self):
        self.assertTrue(m.migrate_to_desktop_profile(str(self.profile)))
        path = self.profile / 'EBWebView/Default/IndexedDB/http_127.0.0.1_8899.indexeddb.leveldb/CURRENT'
        self.assertEqual(path.read_text(), 'old browser progress')
        path.write_text('new desktop progress')
        self.assertFalse(m.migrate_to_desktop_profile(str(self.profile)))
        self.assertEqual(path.read_text(), 'new desktop progress')

    def test_partial_migration_and_local_storage_are_protected(self):
        self.db('Default/Local Storage/leveldb')
        self.assertFalse(m.migrate_to_desktop_profile(str(self.profile)))

    def test_no_sources_does_not_mark_migrated(self):
        with patch.object(m, 'find_browser_sources', return_value=[]):
            self.assertFalse(m.migrate_to_desktop_profile(str(self.profile)))
        self.assertFalse((self.profile / '.learning-data-migrated').exists())

class Window:
    def __init__(self, response):
        self.events = type('Events', (), {'loaded': threading.Event()})()
        self.events.loaded.set()
        self.response = response
        self.callbacks = Queue()
        self.destroyed = False
        self.messages = []

    def evaluate_js(self, script, callback=None):
        if callback:
            self.callbacks.put(callback)
            if self.response is not None: callback(self.response)
        else: self.messages.append(script)

    def destroy(self): self.destroyed = True

class CloseTests(unittest.TestCase):
    def wait(self, guard):
        deadline = time.monotonic() + 1
        while guard.saving and time.monotonic() < deadline: time.sleep(.005)
        self.assertFalse(guard.saving)

    def test_close_waits_for_database_completion(self):
        w = Window(None)
        g = d.CloseSaveGuard(w, timeout=.5)
        self.assertFalse(g.on_closing())
        complete = w.callbacks.get(timeout=1)
        self.assertFalse(w.destroyed)
        self.assertFalse(g.on_closing())
        complete({'ok': True, 'pending': False})
        self.wait(g)
        self.assertTrue(w.destroyed)
        self.assertTrue(w.callbacks.empty(), '连续关窗只能发起一次保存')
        self.assertFalse(w.messages)
        self.assertTrue(g.on_closing())

    def test_failed_close_keeps_window_and_allows_retry(self):
        w = Window({'ok': False, 'error': 'quota'})
        g = d.CloseSaveGuard(w)
        self.assertFalse(g.on_closing())
        self.wait(g)
        self.assertFalse(w.destroyed)
        self.assertTrue(w.messages)
        w.response = {'ok': True}
        self.assertFalse(g.on_closing())
        self.wait(g)
        self.assertTrue(w.destroyed)

    def test_pending_write_blocks_close_until_retry(self):
        w = Window({'ok': True, 'pending': True})
        g = d.CloseSaveGuard(w)
        self.assertFalse(g.on_closing())
        self.wait(g)
        self.assertFalse(w.destroyed)
        self.assertFalse(g.ready)
        w.response = {'ok': True, 'pending': False}
        self.assertFalse(g.on_closing())
        self.wait(g)
        self.assertTrue(w.destroyed)

    def test_late_success_after_timeout_cannot_authorize_retry(self):
        w = Window(None)
        g = d.CloseSaveGuard(w, timeout=.03)
        self.assertFalse(g.on_closing())
        old_complete = w.callbacks.get(timeout=1)
        self.wait(g)
        self.assertFalse(w.destroyed)
        g.timeout = .5
        self.assertFalse(g.on_closing())
        retry_complete = w.callbacks.get(timeout=1)
        old_complete({'ok': True, 'pending': False})
        old_complete({'ok': True, 'pending': False})
        retry_complete({'ok': False, 'pending': True})
        self.wait(g)
        self.assertFalse(g.ready)
        self.assertFalse(w.destroyed)

    def test_failed_window_destroy_requires_fresh_save(self):
        w = Window({'ok': True, 'pending': False})
        g = d.CloseSaveGuard(w)
        with patch.object(w, 'destroy', side_effect=RuntimeError('模拟系统关窗失败')):
            self.assertFalse(g.on_closing())
            self.wait(g)
        self.assertFalse(g.ready, '系统关窗失败后，下次退出必须重新保存')
        w.response = {'ok': False, 'pending': True}
        self.assertFalse(g.on_closing())
        self.wait(g)
        self.assertFalse(w.destroyed)

    def test_unloaded_window_can_close(self):
        w = Window(None)
        w.events.loaded.clear()
        self.assertTrue(d.CloseSaveGuard(w).on_closing())

if __name__ == '__main__': unittest.main(verbosity=2)
