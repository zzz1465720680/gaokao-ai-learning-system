#!/usr/bin/env python3
"""针对本轮快通道参数（fast_thinking / reasoning_effort / compatibility_adjustment）与 DesktopApi 的回归测试。"""
import importlib.util
import io
import json
import os
from pathlib import Path
import tempfile
import threading
import time
import unittest
import urllib.error
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]

ai_spec = importlib.util.spec_from_file_location('ai_server_ux_under_test', ROOT / 'server' / 'ai_server.py')
ai = importlib.util.module_from_spec(ai_spec)
ai_spec.loader.exec_module(ai)

dl_spec = importlib.util.spec_from_file_location('desktop_launcher_ux_under_test', ROOT / 'desktop_launcher.py')
dl = importlib.util.module_from_spec(dl_spec)
dl_spec.loader.exec_module(dl)


class FakeResp:
    def __init__(self, data):
        self.data = json.dumps(data).encode('utf-8') if not isinstance(data, bytes) else data

    def read(self):
        return self.data

    def __enter__(self):
        return self

    def __exit__(self, *args):
        pass


class Provider:
    def __init__(self, *results):
        self.results = list(results)
        self.calls = []

    def open(self, req, timeout):
        self.calls.append((req.full_url, json.loads(req.data) if req.data else None, timeout))
        result = self.results.pop(0) if self.results else {'model': 'm', 'choices': [{'message': {'content': 'OK'}, 'finish_reason': 'stop'}]}
        if isinstance(result, Exception):
            raise result
        return FakeResp(result)


def make_http_err(code, body_dict):
    raw = json.dumps(body_dict).encode('utf-8')
    return urllib.error.HTTPError('https://thirdparty.invalid/v1/chat/completions', code, 'Bad Request', {}, io.BytesIO(raw))


class FastThinkingBackendTests(unittest.TestCase):
    def setUp(self):
        ai.CFG = ai.AiConfig()
        ai.CFG.mode = 'local'
        ai.CFG.base_url = 'https://thirdparty.invalid/v1'
        ai.CFG.api_key = 'unit-test-key'
        ai.CFG.model = 'gpt-4o-mini'
        ai.reset_usage_stats()
        ai.reset_dedup_cache()
        self.temp = tempfile.TemporaryDirectory()
        self.path_patch = patch.multiple(
            ai,
            DATA_DIR=self.temp.name,
            CONFIG_FILE=os.path.join(self.temp.name, 'ai_config.bin'),
        )
        self.path_patch.start()
        self.sent = []
        self.handler = ai.Handler.__new__(ai.Handler)
        self.handler.client_address = ('127.0.0.1', 50000)
        self.handler.headers = {'Origin': 'http://127.0.0.1:8899'}
        self.handler._send = lambda status, data, *args, **kwargs: self.sent.append((status, data, kwargs))

    def tearDown(self):
        self.path_patch.stop()
        self.temp.cleanup()

    def test_reasoning_effort_and_fast_thinking_validation(self):
        for bad_effort in ('ultra', '', 123, ['low']):
            with patch.object(ai.urllib.request, 'build_opener') as net:
                self.handler._generate({'messages': [{'role': 'user', 'content': 'hi'}], 'reasoning_effort': bad_effort})
                net.assert_not_called()
            self.assertEqual(self.sent[-1][0], 400)
            self.assertEqual(self.sent[-1][1]['error']['kind'], 'bad_request')

        for bad_fast in ('true', 1, 0, ['yes']):
            with patch.object(ai.urllib.request, 'build_opener') as net:
                self.handler._generate({'messages': [{'role': 'user', 'content': 'hi'}], 'fast_thinking': bad_fast})
                net.assert_not_called()
            self.assertEqual(self.sent[-1][0], 400)
            self.assertEqual(self.sent[-1][1]['error']['kind'], 'bad_request')

        ok, err = ai._call_chat_impl([{'role': 'user', 'content': 'hi'}], reasoning_effort='bad', config=ai.CFG.runtime())
        self.assertFalse(ok)
        self.assertEqual(err['kind'], 'bad_request')

        ok2, err2 = ai._call_chat_impl([{'role': 'user', 'content': 'hi'}], fast_thinking='yes', config=ai.CFG.runtime())
        self.assertFalse(ok2)
        self.assertEqual(err2['kind'], 'bad_request')

    def test_fast_thinking_verified_vs_generic_provider(self):
        # 1) When a verified non-thinking profile is active, fast_thinking=True sends thinking: {'type': 'disabled'}
        ai.CFG.base_url = 'https://api.deepseek.com/v1'
        ai.CFG.model = 'deepseek-flash'
        provider = Provider({'model': 'deepseek-flash', 'choices': [{'message': {'content': '{"translation":"你好"}'}, 'finish_reason': 'stop'}]})
        with patch.object(ai._ai_proxy, 'chinese_thinking', return_value={'type': 'disabled'}), \
             patch.object(ai.urllib.request, 'build_opener', return_value=provider):
            self.handler._generate({'messages': [{'role': 'user', 'content': 'Hello'}], 'fast_thinking': True})
        self.assertEqual(self.sent[-1][0], 200)
        sent_body = provider.calls[0][1]
        self.assertEqual(sent_body.get('thinking'), {'type': 'disabled'})
        self.assertNotIn('reasoning_effort', sent_body)
        eff = self.sent[-1][1]['data']['effective_parameters']
        self.assertEqual(eff.get('thinking'), {'type': 'disabled'})

        # 2) Generic provider defaults reasoning_effort to 'low' when fast_thinking=True
        ai.CFG.base_url = 'https://thirdparty.invalid/v1'
        ai.CFG.model = 'generic-model'
        provider2 = Provider(
            {'model': 'generic-model', 'choices': [{'message': {'content': 'OK'}, 'finish_reason': 'stop'}]},
            {'model': 'generic-model', 'choices': [{'message': {'content': 'OK'}, 'finish_reason': 'stop'}]},
        )
        with patch.object(ai.urllib.request, 'build_opener', return_value=provider2):
            self.handler._generate({'messages': [{'role': 'user', 'content': 'Hello'}], 'fast_thinking': True})
            self.handler._generate({'messages': [{'role': 'user', 'content': 'Hello'}], 'fast_thinking': True, 'reasoning_effort': 'minimal'})
        self.assertEqual(provider2.calls[0][1].get('reasoning_effort'), 'low')
        self.assertNotIn('thinking', provider2.calls[0][1])
        self.assertEqual(self.sent[-2][1]['data']['effective_parameters'].get('reasoning_effort'), 'low')
        self.assertEqual(provider2.calls[1][1].get('reasoning_effort'), 'minimal')
        self.assertEqual(self.sent[-1][1]['data']['effective_parameters'].get('reasoning_effort'), 'minimal')

    def test_compatibility_adjustment_strips_reasoning_effort_and_thinking(self):
        provider = Provider(
            make_http_err(400, {'error': {'message': "Unknown parameter: 'reasoning_effort' is not supported"}}),
            {'model': 'gpt-4o-mini', 'choices': [{'message': {'content': 'retried ok'}, 'finish_reason': 'stop'}]},
        )
        with patch.object(ai.urllib.request, 'build_opener', return_value=provider):
            ok, res = ai.call_chat([{'role': 'user', 'content': 'hi'}], reasoning_effort='low', fast_thinking=True, config=ai.CFG.runtime())
        self.assertTrue(ok)
        self.assertEqual(res['content'], 'retried ok')
        self.assertEqual(len(provider.calls), 2)
        self.assertEqual(provider.calls[0][1].get('reasoning_effort'), 'low')
        self.assertNotIn('reasoning_effort', provider.calls[1][1])
        self.assertNotIn('reasoning_effort', res['effective_parameters'])

        # Also verify thinking stripping when upstream rejects thinking
        ai.CFG.base_url = 'https://api.deepseek.com/v1'
        ai.CFG.model = 'deepseek-flash'
        provider_t = Provider(
            make_http_err(422, {'error': {'message': 'thinking parameter is unsupported on this endpoint'}}),
            {'model': 'deepseek-flash', 'choices': [{'message': {'content': 'retried thinking ok'}, 'finish_reason': 'stop'}]},
        )
        with patch.object(ai._ai_proxy, 'chinese_thinking', return_value={'type': 'disabled'}), \
             patch.object(ai.urllib.request, 'build_opener', return_value=provider_t):
            ok_t, res_t = ai.call_chat([{'role': 'user', 'content': 'hi'}], fast_thinking=True, config=ai.CFG.runtime())
        self.assertTrue(ok_t)
        self.assertEqual(provider_t.calls[0][1].get('thinking'), {'type': 'disabled'})
        self.assertNotIn('thinking', provider_t.calls[1][1])
        self.assertNotIn('thinking', res_t['effective_parameters'])

        # Existing strict call_chat(thinking=...) rejection must remain untouched
        ok_bad, err_bad = ai.call_chat([{'role': 'user', 'content': 'hi'}], thinking={'type': 'enabled'}, config=ai.CFG.runtime())
        self.assertFalse(ok_bad)
        self.assertEqual(err_bad['kind'], 'bad_request')

    def test_dedup_fingerprint_includes_fast_thinking_and_reasoning_effort(self):
        provider = Provider(
            {'model': 'gpt-4o-mini', 'choices': [{'message': {'content': 'cached reply'}, 'finish_reason': 'stop'}]},
        )
        base_req = {
            'messages': [{'role': 'user', 'content': 'Translate this'}],
            'request_id': 'tr_dedup_01',
            'fast_thinking': True,
            'reasoning_effort': 'low',
        }
        with patch.object(ai.urllib.request, 'build_opener', return_value=provider):
            self.handler._generate(dict(base_req))
            self.assertEqual(self.sent[-1][0], 200)
            self.assertFalse(self.sent[-1][1]['data'].get('cached'))

            # Same fingerprint -> cached=True, no extra upstream call
            self.handler._generate(dict(base_req))
            self.assertEqual(self.sent[-1][0], 200)
            self.assertTrue(self.sent[-1][1]['data'].get('cached'))
            self.assertEqual(len(provider.calls), 1)

            # Different reasoning_effort or fast_thinking with same request_id -> 400 request_conflict
            conflict_req = dict(base_req, reasoning_effort='high')
            self.handler._generate(conflict_req)
            self.assertEqual(self.sent[-1][0], 400)
            self.assertEqual(self.sent[-1][1]['error']['kind'], 'request_conflict')

            conflict_req2 = dict(base_req, fast_thinking=False)
            self.handler._generate(conflict_req2)
            self.assertEqual(self.sent[-1][0], 400)
            self.assertEqual(self.sent[-1][1]['error']['kind'], 'request_conflict')


class FakeWindow:
    def __init__(self):
        self.toggle_calls = 0
        self.destroy_calls = 0
        self.eval_scripts = []
        self.events = type('Events', (), {'loaded': threading.Event()})()
        self.events.loaded.set()

    def toggle_fullscreen(self):
        self.toggle_calls += 1

    def evaluate_js(self, script, callback=None):
        self.eval_scripts.append(script)
        if callback:
            callback({'ok': True, 'pending': False})

    def destroy(self):
        self.destroy_calls += 1


class DesktopApiTests(unittest.TestCase):
    def test_fullscreen_init_idempotent_and_close_app(self):
        api = dl.DesktopApi(fullscreen=True)
        self.assertEqual(api.get_system_info().get('fullscreen'), True)
        self.assertEqual(api.set_fullscreen(True)['ok'], False)  # no window attached yet
        self.assertEqual(api.close_app()['ok'], False)

        win = FakeWindow()
        api._window = win
        # Idempotent True -> no toggle_fullscreen call
        res_same = api.set_fullscreen(True)
        self.assertEqual(res_same, {'ok': True, 'fullscreen': True})
        self.assertEqual(win.toggle_calls, 0)

        # Change to False -> 1 toggle call
        res_off = api.set_fullscreen(False)
        self.assertEqual(res_off, {'ok': True, 'fullscreen': False})
        self.assertEqual(win.toggle_calls, 1)
        self.assertEqual(api.get_system_info().get('fullscreen'), False)

        # Idempotent False -> still 1 toggle call
        res_off_again = api.set_fullscreen(False)
        self.assertEqual(res_off_again, {'ok': True, 'fullscreen': False})
        self.assertEqual(win.toggle_calls, 1)

        # Without CloseSaveGuard bound, close_app must refuse instead of bypassing save protection
        self.assertEqual(api.close_app()['ok'], False)
        self.assertEqual(win.destroy_calls, 0)

        # With CloseSaveGuard bound, close_app routes through unified single-transaction save & destroy
        guard = dl.CloseSaveGuard(win, timeout=0.5)
        api._close_guard = guard
        res_close = api.close_app()
        self.assertEqual(res_close, {'ok': True, 'pending': True})
        deadline = time.monotonic() + 1.0
        while (guard.saving or win.destroy_calls == 0) and time.monotonic() < deadline:
            time.sleep(0.005)
        self.assertFalse(guard.saving)
        self.assertEqual(win.destroy_calls, 1)
        self.assertTrue(any('DesktopWindow.flushForClose' in s for s in win.eval_scripts))

        # Verify main() configures create_window(..., fullscreen=True)
        src = (ROOT / 'desktop_launcher.py').read_text(encoding='utf-8')
        self.assertIn('fullscreen=True', src)


if __name__ == '__main__':
    unittest.main(verbosity=2)
