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

    def test_toolbar_and_native_close_share_one_save_attempt(self):
        w = Window(None)
        g = d.CloseSaveGuard(w, timeout=.5)
        api = d.DesktopApi(fullscreen=False)
        api._window, api._close_guard = w, g
        self.assertEqual(api.request_close_app(), {'ok': True, 'pending': True})
        complete = w.callbacks.get(timeout=1)
        self.assertFalse(w.destroyed)
        self.assertFalse(g.on_closing())
        self.assertEqual(api.close_app(), {'ok': True, 'pending': True})
        self.assertTrue(w.callbacks.empty())
        complete({'ok': True, 'pending': False})
        self.wait(g)
        self.assertTrue(w.destroyed)

    def test_timeout_also_covers_a_blocked_webview_dispatch(self):
        w = Window(None)
        g = d.CloseSaveGuard(w, timeout=.03)
        release = threading.Event()
        def block(script, callback=None):
            if callback:
                w.callbacks.put(callback)
                release.wait(timeout=2)
            else:
                w.messages.append(script)
        with patch.object(w, 'evaluate_js', side_effect=block):
            self.assertTrue(g.request_close()['ok'])
            late = w.callbacks.get(timeout=.5)
            self.wait(g)
            self.assertFalse(w.destroyed)
            self.assertFalse(g.request_close()['ok'], '派发未退回时禁止重开等待链')
            late({'ok': True, 'pending': False})
            self.assertFalse(w.destroyed, '超时之后的正确回执也不能关窗')
            release.set()
        deadline = time.monotonic() + .5
        while g._dispatching and time.monotonic() < deadline: time.sleep(.005)
        self.assertFalse(g._dispatching)
        w.response = {'ok': True, 'pending': False}
        self.assertTrue(g.request_close()['ok'])
        self.wait(g)
        self.assertTrue(w.destroyed)

    def test_native_close_cancellation_resets_permission(self):
        w = Window({'ok': True, 'pending': False})
        w.events.closed = threading.Event()
        w.events.closed.wait = lambda timeout: False
        g = d.CloseSaveGuard(w, timeout=.5)
        with patch.object(w, 'destroy', return_value=None):
            self.assertFalse(g.on_closing())
            self.wait(g)
        self.assertFalse(g.ready)
        self.assertFalse(w.destroyed)
        self.assertTrue(w.messages)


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


class _FakeEvent:
    def __init__(self, log, name):
        self._log = log
        self._name = name
        self.handlers = []

    def __iadd__(self, fn):
        self.handlers.append(fn)
        self._log.append(('+', self._name))
        return self

    def __isub__(self, fn):
        self._log.append(('-', self._name))
        if fn in self.handlers:
            self.handlers.remove(fn)
        return self


class ShortcutGuardAndFullscreenShutdownTests(unittest.TestCase):
    def _make_attached_guard(self, invoke_required=False):
        log = []
        controller = type('FakeController', (), {
            'AcceleratorKeyPressed': _FakeEvent(log, 'AcceleratorKeyPressed'),
        })()
        settings = type('FakeSettings', (), {
            'AreBrowserAcceleratorKeysEnabled': True,
            'IsZoomControlEnabled': False,
            'IsSwipeNavigationEnabled': True,
            'AreDefaultContextMenusEnabled': True,
            'AreDevToolsEnabled': False,
        })()
        core = type('FakeCore', (), {
            'Settings': settings,
            'ContextMenuRequested': _FakeEvent(log, 'ContextMenuRequested'),
        })()
        control = type('FakeControl', (), {
            'CoreWebView2': core,
            'CoreWebView2Controller': controller,
            'KeyDown': _FakeEvent(log, 'KeyDown'),
            'CoreWebView2InitializationCompleted': _FakeEvent(log, 'CoreWebView2InitializationCompleted'),
            'InvokeRequired': invoke_required,
        })()
        browser = type('FakeBrowser', (), {'webview': control})()
        native = type('FakeNative', (), {
            'browser': browser,
            'Disposed': _FakeEvent(log, 'Disposed'),
            'InvokeRequired': invoke_required,
            'IsDisposed': False,
            'Disposing': False,
        })()
        win = type('FakeWindow', (), {'native': native})()
        guard = d._WebView2ShortcutGuard(win)
        with d._SHORTCUT_GUARDS_LOCK:
            d._SHORTCUT_GUARDS[id(win)] = guard
        # Attach runs on UI thread (InvokeRequired=False)
        native.InvokeRequired = False
        control.InvokeRequired = False
        self.assertTrue(guard.attach())
        native.InvokeRequired = invoke_required
        control.InvokeRequired = invoke_required
        return win, native, control, core, controller, guard, log

    def test_shortcut_guard_detach_on_background_thread_skips_com_unsubscribe(self):
        win, _native, _control, _core, _controller, guard, log = self._make_attached_guard(invoke_required=True)
        before_len = len(log)
        guard.detach()
        # Cross-thread detach must never invoke COM/WinForms `-=` (which deadlocks GIL + STA on close)
        self.assertEqual(log[before_len:], [])
        self.assertIsNone(guard._accel_bound_controller)
        self.assertIsNone(guard._ctx_bound_core)
        self.assertIsNone(guard._disposed_bound_native)
        self.assertIsNone(guard._native)
        self.assertIsNone(guard._window)
        with d._SHORTCUT_GUARDS_LOCK:
            self.assertNotIn(id(win), d._SHORTCUT_GUARDS)

    def test_shortcut_guard_on_disposed_on_ui_thread_unsubscribes_all(self):
        win, _native, _control, _core, _controller, guard, log = self._make_attached_guard(invoke_required=False)
        before_len = len(log)
        guard._on_disposed(None, None)
        removed = [entry for entry in log[before_len:] if entry[0] == '-']
        self.assertIn(('-', 'AcceleratorKeyPressed'), removed)
        self.assertIn(('-', 'ContextMenuRequested'), removed)
        self.assertIn(('-', 'Disposed'), removed)
        with d._SHORTCUT_GUARDS_LOCK:
            self.assertNotIn(id(win), d._SHORTCUT_GUARDS)

    def test_win32_fullscreen_controller_skips_invoke_when_disposing_or_disposed(self):
        invoked = []
        native = type('FakeNative', (), {
            'IsDisposed': False,
            'Disposing': True,
            'InvokeRequired': True,
            'Invoke': lambda self, _action: invoked.append('Invoke'),
        })()
        win = type('FakeWindow', (), {'native': native})()
        ctrl = d._Win32FullscreenController(win, initial_fullscreen=True)
        with patch.object(d.sys, 'platform', 'win32'):
            self.assertFalse(ctrl.attach())
            self.assertFalse(ctrl.set_fullscreen(False, force=True))
            self.assertEqual(ctrl.is_actually_fullscreen(), False)
        self.assertEqual(invoked, [])

    def test_shortcut_guard_detach_from_other_thread_after_dispose_skips_com_unsubscribe(self):
        # 复现 WinForms Dispose 销毁句柄后，InvokeRequired 在任意线程返回 False 的陷阱
        win, native, control, _core, _controller, guard, log = self._make_attached_guard(invoke_required=False)
        native.IsDisposed = True
        native.InvokeRequired = False
        control.InvokeRequired = False
        before_len = len(log)
        err = []
        def _bg():
            try:
                self.assertFalse(guard._can_touch_ui_objects())
                guard.detach()
            except Exception as exc:
                err.append(exc)
        t = threading.Thread(target=_bg)
        t.start()
        t.join(timeout=2.0)
        self.assertFalse(err)
        self.assertEqual(log[before_len:], [])
        self.assertIsNone(guard._accel_bound_controller)
        self.assertIsNone(guard._ctx_bound_core)
        with d._SHORTCUT_GUARDS_LOCK:
            self.assertNotIn(id(win), d._SHORTCUT_GUARDS)

    def test_desktop_api_fullscreen_never_falls_back_when_native_disposing(self):
        fallback_calls = []
        native = type('FakeNative', (), {
            'IsDisposed': False,
            'Disposing': True,
            'InvokeRequired': True,
        })()
        win = type('FakeWindow', (), {
            'native': native,
            'toggle_fullscreen': lambda self: fallback_calls.append('fallback'),
        })()
        api = d.DesktopApi(fullscreen=True)
        api._window = win
        with patch.object(d.sys, 'platform', 'win32'):
            r1 = api.toggle_fullscreen()
            r2 = api.set_fullscreen(False)
        self.assertFalse(r1['ok'])
        self.assertFalse(r2['ok'])
        self.assertTrue(api._fullscreen)
        self.assertEqual(fallback_calls, [])

    def test_edgechrome_eval_guard_wakes_waiters_and_short_circuits_when_closed(self):
        native = type('FakeForm', (), {'IsDisposed': False, 'Disposing': False})()
        wv_ctrl = type('FakeWV2', (), {
            'IsDisposed': False,
            'Disposing': False,
            'ExecuteScriptAsync': lambda self, s: None,
        })()
        browser = type('FakeBrowser', (), {
            'webview': wv_ctrl,
            'evaluate_js': lambda self, s, p: 'orig',
        })()
        native.browser = browser
        win = type('FakeWindow', (), {'native': native})()
        with patch.object(d.sys, 'platform', 'win32'):
            eg = d.harden_edgechrome_evaluate_js(win)
        self.assertIsNotNone(eg)
        # 注册一个模拟在途等待者，cancel_pending_evals 必须立即唤醒并注销登记
        waiter = threading.Event()
        with eg._lock:
            eg._pending.add(waiter)
        d.cancel_pending_evals(win)
        self.assertTrue(waiter.is_set())
        self.assertIsNone(browser.evaluate_js('1+1', True))
        with d._EVAL_GUARDS_LOCK:
            self.assertNotIn(id(win), d._EVAL_GUARDS)

    def test_edgechrome_eval_guard_polls_task_without_continue_with_delegate(self):
        continue_called = []

        class _FakeTask:
            def __init__(self):
                self.IsCompleted = False
                self.IsFaulted = False
                self.IsCanceled = False
                self.Result = '"{\\"ok\\":true}"'

            def ContinueWith(self, *args, **kwargs):
                continue_called.append((args, kwargs))
                raise AssertionError('must not pass Python delegate to Task.ContinueWith')

        task = _FakeTask()
        native = type('FakeForm', (), {'IsDisposed': False, 'Disposing': False})()
        wv_ctrl = type('FakeWV2', (), {
            'IsDisposed': False,
            'Disposing': False,
            'InvokeRequired': False,
            'IsHandleCreated': True,
            'CoreWebView2': object(),
            'ExecuteScriptAsync': lambda self, s: task,
        })()
        browser = type('FakeBrowser', (), {
            'webview': wv_ctrl,
            'evaluate_js': lambda self, s, p: 'orig',
        })()
        native.browser = browser
        win = type('FakeWindow', (), {'native': native})()
        with patch.object(d.sys, 'platform', 'win32'):
            eg = d.harden_edgechrome_evaluate_js(win)

        def _complete_soon():
            time.sleep(0.02)
            task.IsCompleted = True

        threading.Thread(target=_complete_soon, daemon=True).start()
        res = browser.evaluate_js('1+1', True)
        self.assertEqual(res, {'ok': True})
        self.assertEqual(continue_called, [])

        # In-flight task must return None immediately on cancel_pending without blocking
        task2 = _FakeTask()
        wv_ctrl.ExecuteScriptAsync = lambda self, s: task2
        out = []

        def _run_eval():
            out.append(browser.evaluate_js('slow()', True))

        t = threading.Thread(target=_run_eval, daemon=True)
        t.start()
        time.sleep(0.02)
        d.cancel_pending_evals(win)
        t.join(timeout=1.0)
        self.assertFalse(t.is_alive())
        self.assertEqual(out, [None])
        self.assertEqual(continue_called, [])

    def test_win32_fullscreen_set_returns_false_if_disposing_or_wrong_thread(self):
        # 1) Handle destroyed on background thread -> InvokeRequired=False, IsHandleCreated=False -> must return False
        native = type('FakeNative', (), {
            'IsDisposed': False,
            'Disposing': False,
            'InvokeRequired': False,
            'IsHandleCreated': False,
        })()
        win = type('FakeWindow', (), {'native': native})()
        ctrl = d._Win32FullscreenController(win, initial_fullscreen=True)
        with patch.object(d.sys, 'platform', 'win32'):
            self.assertFalse(ctrl.set_fullscreen(False, force=True))

        # 2) Disposing flips True inside UI thread before _apply_ui -> must return False (not stale True)
        native2 = type('FakeNative2', (), {
            'IsDisposed': False,
            'Disposing': False,
            'InvokeRequired': False,
            'IsHandleCreated': True,
        })()
        win2 = type('FakeWindow2', (), {'native': native2})()
        ctrl2 = d._Win32FullscreenController(win2, initial_fullscreen=True)
        with patch.object(d.sys, 'platform', 'win32'), patch.object(ctrl2, '_apply_ui', return_value=False):
            self.assertFalse(ctrl2.set_fullscreen(False, force=True))

    def test_desktop_api_blocks_fullscreen_and_capture_while_close_guard_active(self):
        fallback_calls = []
        win = type('FakeWindow', (), {
            'native': None,
            'toggle_fullscreen': lambda self: fallback_calls.append('toggle'),
            'events': type('Events', (), {'loaded': threading.Event()})(),
        })()
        win.events.loaded.set()
        api = d.DesktopApi(fullscreen=True)
        api._window = win
        guard = d.CloseSaveGuard(win)
        guard.saving = True
        api._close_guard = guard

        self.assertFalse(api.toggle_fullscreen()['ok'])
        self.assertFalse(api.set_fullscreen(False)['ok'])
        self.assertEqual(fallback_calls, [])
        self.assertTrue(api._fullscreen)

        # If close failed and guard resets saving/ready, fullscreen works again
        guard.saving = False
        guard.ready = False
        res = api.set_fullscreen(False)
        self.assertEqual(res, {'ok': True, 'fullscreen': False})
        self.assertEqual(fallback_calls, ['toggle'])

if __name__ == '__main__': unittest.main(verbosity=2)
