#!/usr/bin/env python3
"""Offline tests for ai_server.py upgrade: allow_unverified_vision, request_id idempotency, GET /api/ai/usage, and copy cleanup."""
import base64
import http.client
import importlib.util
import io
import json
import os
from pathlib import Path
import tempfile
import threading
import time
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('ai_server_upgrade_under_test', ROOT / 'server' / 'ai_server.py')
ai = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ai)

KEY = 'unit-test-fake-key-never-valid'
PNG_B64 = base64.b64encode(b'\x89PNG\r\n\x1a\nmock').decode()
PNG_URL = 'data:image/png;base64,' + PNG_B64


def response(content='OK', finish='stop', usage=None, model='fake-model'):
    out = {'model': model, 'choices': [{'message': {'content': content}, 'finish_reason': finish}]}
    if usage is not None:
        out['usage'] = usage
    return out


class FakeResp:
    def __init__(self, data, delay=0.0):
        self.data = json.dumps(data).encode('utf-8') if not isinstance(data, bytes) else data
        self.delay = delay

    def read(self):
        if self.delay:
            time.sleep(self.delay)
        return self.data

    def __enter__(self):
        return self

    def __exit__(self, *args):
        pass


class Provider:
    def __init__(self, *results, delay=0.0):
        self.results = list(results)
        self.delay = delay
        self.calls = []
        self.lock = threading.Lock()

    def open(self, req, timeout):
        with self.lock:
            self.calls.append((req.full_url, json.loads(req.data) if req.data else None, timeout))
            result = self.results.pop(0) if self.results else response()
        if isinstance(result, Exception):
            raise result
        return FakeResp(result, delay=self.delay)


class FakeStream:
    def __init__(self, data=b''):
        self.data = data

    def read(self, n):
        return self.data[:n]


class AiServerUpgradeTests(unittest.TestCase):
    def setUp(self):
        ai.CFG = ai.AiConfig()
        ai.CFG.mode = 'local'
        ai.CFG.base_url = 'https://thirdparty.invalid/v1'
        ai.CFG.api_key = KEY
        ai.CFG.model = 'custom-vision-model'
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

    # 1. allow_unverified_vision & image_capabilities
    def test_allow_unverified_vision_default_false_and_config_roundtrip(self):
        self.assertFalse(ai.CFG.allow_unverified_vision)
        self.assertFalse(ai.CFG.snapshot()['allow_unverified_vision'])
        self.assertFalse(ai.CFG.runtime()['allow_unverified_vision'])
        caps = ai.CFG.snapshot()['capabilities']
        self.assertFalse(caps['image_input'])
        self.assertEqual(caps['image_source'], 'disabled')

        # Non-bool must fail atomically
        self.handler._config({'allow_unverified_vision': 'true'})
        self.assertEqual(self.sent[-1][0], 400)
        self.assertFalse(ai.CFG.allow_unverified_vision)

        # Valid bool persists with DPAPI mock and reloads
        with patch.object(ai, '_dpapi', side_effect=lambda protect, d: d):
            self.handler._config({'remember': True, 'allow_unverified_vision': True})
            self.assertEqual(self.sent[-1][0], 200)
            self.assertTrue(self.sent[-1][1]['data']['allow_unverified_vision'])
            self.assertTrue(self.sent[-1][1]['data']['capabilities']['image_input'])
            self.assertEqual(self.sent[-1][1]['data']['capabilities']['image_source'], 'user_opt_in')

            cfg2 = ai.AiConfig()
            self.assertTrue(cfg2.load_saved())
            self.assertTrue(cfg2.allow_unverified_vision)
            self.assertEqual(cfg2.snapshot()['capabilities']['image_source'], 'user_opt_in')

    def test_image_capabilities_sources_and_safety_boundaries(self):
        # Verified whitelist takes precedence over opt-in
        verified_caps = ai.image_capabilities({
            'base_url': 'https://api.deepseek.com/v1',
            'model': 'deepseek-flash',
            'allow_unverified_vision': True,
        })
        self.assertTrue(verified_caps['image_input'])
        self.assertEqual(verified_caps['image_source'], 'verified')
        self.assertEqual(verified_caps['image_reason'], '')

        # Unverified disabled by default
        disabled_caps = ai.image_capabilities({
            'base_url': 'https://other.invalid/v1',
            'model': 'qwen-vl',
            'allow_unverified_vision': False,
        })
        self.assertFalse(disabled_caps['image_input'])
        self.assertEqual(disabled_caps['image_source'], 'disabled')
        self.assertIn('尚未核验', disabled_caps['image_reason'])

        # Opt-in requires valid http/https base_url + non-empty model
        for bad_cfg in [
            {'base_url': '', 'model': 'qwen-vl', 'allow_unverified_vision': True},
            {'base_url': 'ftp://other.invalid/v1', 'model': 'qwen-vl', 'allow_unverified_vision': True},
            {'base_url': 'https://other.invalid/v1?k=1', 'model': 'qwen-vl', 'allow_unverified_vision': True},
            {'base_url': 'https://u:p@other.invalid/v1', 'model': 'qwen-vl', 'allow_unverified_vision': True},
            {'base_url': 'https://other.invalid:0/v1', 'model': 'qwen-vl', 'allow_unverified_vision': True},
            {'base_url': 'https://other.invalid/v1', 'model': '   ', 'allow_unverified_vision': True},
        ]:
            c = ai.image_capabilities(bad_cfg)
            self.assertFalse(c['image_input'], bad_cfg)
            self.assertEqual(c['image_source'], 'disabled', bad_cfg)

        # Valid opt-in enables image_input but still enforces single image / inline / magic / size
        opt_cfg = {'base_url': 'http://127.0.0.1:8080/v1', 'model': 'qwen-vl', 'allow_unverified_vision': True}
        self.assertEqual(ai.image_capabilities(opt_cfg)['image_source'], 'user_opt_in')
        valid_msg = [{'role': 'user', 'content': [{'type': 'image_url', 'image_url': {'url': PNG_URL}}]}]
        ai.validate_message_content(valid_msg, opt_cfg)
        for bad_msg in [
            [{'role': 'system', 'content': [{'type': 'image_url', 'image_url': {'url': PNG_URL}}]}],
            [{'role': 'user', 'content': [{'type': 'image_url', 'image_url': {'url': 'https://remote.invalid/a.png'}}]}],
            [{'role': 'user', 'content': [
                {'type': 'image_url', 'image_url': {'url': PNG_URL}},
                {'type': 'image_url', 'image_url': {'url': PNG_URL}},
            ]}],
            [{'role': 'user', 'content': [{'type': 'image_url', 'image_url': {'url': 'data:image/png;base64,eA=='}}]}],
        ]:
            with self.assertRaises(ValueError):
                ai.validate_message_content(bad_msg, opt_cfg)

        # Unverified local gateway is NOT pre-verified in public edition; official api.deepseek.com + deepseek-flash is verified (single image, no cross-turn)
        local_cfg = {'base_url': 'http://127.0.0.1:9999/v1', 'model': 'glm-5.4', 'allow_unverified_vision': False}
        self.assertFalse(ai.image_capabilities(local_cfg)['image_input'])
        ds_cfg = {'base_url': 'https://api.deepseek.com/v1', 'model': 'deepseek-flash', 'allow_unverified_vision': False}
        ds_caps = ai.image_capabilities(ds_cfg)
        self.assertTrue(ds_caps['image_input'])
        self.assertEqual(ds_caps['image_source'], 'verified')
        self.assertEqual(ds_caps['max_images'], 1)
        cross_turn = [
            {'role': 'user', 'content': [{'type': 'image_url', 'image_url': {'url': PNG_URL}}]},
            {'role': 'user', 'content': [{'type': 'image_url', 'image_url': {'url': PNG_URL}}]},
        ]
        with self.assertRaises(ValueError):
            ai.validate_message_content(cross_turn, ds_cfg)

    # 2. /api/ai/generate request_id idempotency
    def test_generate_request_id_validation_cache_conflict_and_no_plaintext_prompt(self):
        # Invalid request_ids rejected before upstream
        for bad_id in ('', 'bad id', 'a' * 121, 123, '中文'):
            with patch.object(ai.urllib.request, 'build_opener') as net:
                self.handler._generate({'messages': [{'role': 'user', 'content': 'hi'}], 'request_id': bad_id})
                net.assert_not_called()
            self.assertEqual(self.sent[-1][0], 400)
            self.assertEqual(self.sent[-1][1]['error']['kind'], 'bad_request')

        secret_prompt = 'SECRET_STUDENT_ESSAY_TEXT_DO_NOT_CACHE_PLAINTEXT'
        provider = Provider(
            response('first reply', usage={'prompt_tokens': 10, 'completion_tokens': 5, 'total_tokens': 15}),
            response('second reply', usage={'prompt_tokens': 10, 'completion_tokens': 5, 'total_tokens': 15}),
        )
        req_body = {
            'messages': [{'role': 'user', 'content': secret_prompt}],
            'max_tokens': 4000,
            'request_id': 'req_abc-01',
        }
        with patch.object(ai.urllib.request, 'build_opener', return_value=provider):
            self.handler._generate(req_body)
            self.assertEqual(self.sent[-1][0], 200)
            self.assertTrue(self.sent[-1][1]['ok'])
            self.assertNotIn('cached', self.sent[-1][1])
            self.assertEqual(self.sent[-1][1]['data']['content'], 'first reply')

            # Repeat with identical request_id + payload -> cached: True, no extra upstream call
            self.handler._generate(req_body)
            self.assertEqual(self.sent[-1][0], 200)
            self.assertTrue(self.sent[-1][1]['ok'])
            self.assertTrue(self.sent[-1][1]['cached'])
            self.assertTrue(self.sent[-1][1]['data']['cached'])
            self.assertEqual(self.sent[-1][1]['data']['content'], 'first reply')
            self.assertEqual(len(provider.calls), 1)

            # Conflict with different prompt or max_tokens -> 400 request_conflict
            self.handler._generate({
                'messages': [{'role': 'user', 'content': 'different prompt'}],
                'max_tokens': 4000,
                'request_id': 'req_abc-01',
            })
            self.assertEqual(self.sent[-1][0], 400)
            self.assertEqual(self.sent[-1][1]['error']['kind'], 'request_conflict')

            self.handler._generate({
                'messages': [{'role': 'user', 'content': secret_prompt}],
                'max_tokens': 8000,
                'request_id': 'req_abc-01',
            })
            self.assertEqual(self.sent[-1][0], 400)
            self.assertEqual(self.sent[-1][1]['error']['kind'], 'request_conflict')
            self.assertEqual(len(provider.calls), 1)

            # Without request_id -> calls upstream normally every time
            self.handler._generate({'messages': [{'role': 'user', 'content': secret_prompt}], 'max_tokens': 4000})
            self.assertEqual(len(provider.calls), 2)
            self.assertNotIn('cached', self.sent[-1][1])

        # Verify dedup table does not store plaintext prompt, student answer, or API key
        with ai._DEDUP_LOCK:
            dumped = json.dumps(
                {k: {ek: ev for ek, ev in v.items() if ek != 'event'} for k, v in ai._DEDUP_TABLE.items()},
                ensure_ascii=False,
            )
        self.assertNotIn(secret_prompt, dumped)
        self.assertNotIn(KEY, dumped)

    def test_generate_request_id_concurrent_coalescing_and_ttl_and_cap(self):
        server = ai.ThreadingHTTPServer(('127.0.0.1', 0), ai.Handler)
        server.daemon_threads = True
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        origin = 'http://127.0.0.1:%s' % server.server_port

        def post_generate(body):
            conn = http.client.HTTPConnection('127.0.0.1', server.server_port, timeout=5)
            conn.request('POST', '/api/ai/generate', json.dumps(body), {'Origin': origin, 'Content-Type': 'application/json'})
            resp = conn.getresponse()
            st, data = resp.status, json.loads(resp.read())
            conn.close()
            return st, data

        provider = Provider(response('coalesced reply'), response('after ttl'), delay=0.15)
        results = []
        try:
            with patch.object(ai.urllib.request, 'build_opener', return_value=provider):
                body = {'messages': [{'role': 'user', 'content': 'concurrent question'}], 'request_id': 'concurrent-1'}
                t1 = threading.Thread(target=lambda: results.append(post_generate(body)))
                t2 = threading.Thread(target=lambda: results.append(post_generate(body)))
                t1.start()
                time.sleep(0.03)
                t2.start()
                t1.join()
                t2.join()

                self.assertEqual(len(results), 2)
                self.assertEqual(len(provider.calls), 1)
                self.assertTrue(all(st == 200 and payload['ok'] for st, payload in results))
                self.assertEqual({payload['data']['content'] for _, payload in results}, {'coalesced reply'})
                cached_flags = [bool(payload.get('cached')) for _, payload in results]
                self.assertEqual(sorted(cached_flags), [False, True])

                # Expire TTL manually and confirm next call hits provider again
                with ai._DEDUP_LOCK:
                    ai._DEDUP_TABLE['concurrent-1']['ts'] -= (ai.DEDUP_TTL_SECONDS + 5)
                st3, p3 = post_generate(body)
                self.assertEqual(st3, 200)
                self.assertEqual(p3['data']['content'], 'after ttl')
                self.assertNotIn('cached', p3)
                self.assertEqual(len(provider.calls), 2)
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=3)

        # Max 200 entries cap
        with patch.object(ai.urllib.request, 'build_opener', return_value=Provider(*[response('ok') for _ in range(210)])):
            for idx in range(205):
                self.handler._generate({
                    'messages': [{'role': 'user', 'content': f'msg {idx}'}],
                    'request_id': f'cap-{idx}',
                })
        with ai._DEDUP_LOCK:
            self.assertLessEqual(len(ai._DEDUP_TABLE), ai.DEDUP_MAX_ENTRIES)

    def test_generate_request_id_failure_does_not_poison_retry(self):
        provider = Provider(RuntimeError('transient boom'), response('recovered'))
        body = {'messages': [{'role': 'user', 'content': 'retry me'}], 'request_id': 'retry-1'}
        with patch.object(ai.urllib.request, 'build_opener', return_value=provider):
            self.handler._generate(body)
            self.assertEqual(self.sent[-1][0], 200)
            self.assertFalse(self.sent[-1][1]['ok'])
            self.handler._generate(body)
            self.assertEqual(self.sent[-1][0], 200)
            self.assertTrue(self.sent[-1][1]['ok'])
            self.assertEqual(self.sent[-1][1]['data']['content'], 'recovered')
            self.assertEqual(len(provider.calls), 2)

    # 3. GET /api/ai/usage & sanitization & access control
    def test_usage_endpoint_summary_ring_buffer_sanitization_and_access_control(self):
        secret_prompt = 'PROMPT_MUST_NOT_APPEAR_IN_USAGE'
        secret_reply = 'REPLY_MUST_NOT_APPEAR_IN_USAGE'
        provider = Provider(
            response(secret_reply, finish='stop', usage={'prompt_tokens': 12, 'completion_tokens': 8, 'total_tokens': 20, 'debug': KEY}),
            RuntimeError('conn err ' + KEY),
        )
        with patch.object(ai.urllib.request, 'build_opener', return_value=provider):
            ai.call_chat([{'role': 'user', 'content': secret_prompt}])
            ai.call_chat([{'role': 'user', 'content': secret_prompt}])

        # Loopback + valid origin -> 200
        self.handler.path = '/api/ai/usage'
        self.handler.do_GET()
        status, payload, _ = self.sent[-1]
        self.assertEqual(status, 200)
        self.assertTrue(payload['ok'])
        summary = payload['data']['summary']
        recent = payload['data']['recent']
        self.assertEqual(summary, {
            'total_calls': 2,
            'ok_calls': 1,
            'failed_calls': 1,
            'prompt_tokens': 12,
            'completion_tokens': 8,
            'total_tokens': 20,
        })
        self.assertEqual(len(recent), 2)
        # Newest first
        self.assertFalse(recent[0]['ok'])
        self.assertEqual(recent[0]['error_kind'], 'connection')
        self.assertIsNone(recent[0]['usage'])
        self.assertTrue(recent[1]['ok'])
        self.assertEqual(recent[1]['error_kind'], '')
        self.assertEqual(recent[1]['finish_reason'], 'stop')
        self.assertEqual(recent[1]['usage'], {'prompt_tokens': 12, 'completion_tokens': 8, 'total_tokens': 20})

        serialized = json.dumps(payload, ensure_ascii=False)
        self.assertNotIn(secret_prompt, serialized)
        self.assertNotIn(secret_reply, serialized)
        self.assertNotIn(KEY, serialized)
        self.assertNotIn('debug', serialized)

        # Untrusted origin -> 403
        for bad_origin in ('https://evil.invalid', 'null'):
            h = ai.Handler.__new__(ai.Handler)
            h.client_address = ('127.0.0.1', 50001)
            h.headers = {'Origin': bad_origin}
            h.path = '/api/ai/usage'
            sent = []
            h._send = lambda code, data, *args, **kwargs: sent.append((code, data))
            h.do_GET()
            self.assertEqual(sent[-1][0], 403, bad_origin)

        # LAN client -> 403
        lan = ai.Handler.__new__(ai.Handler)
        lan.client_address = ('192.168.1.50', 50002)
        lan.headers = {}
        lan.path = '/api/ai/usage'
        lan_sent = []
        lan._send = lambda code, data, *args, **kwargs: lan_sent.append((code, data))
        lan.do_GET()
        self.assertEqual(lan_sent[-1][0], 403)

        # Ring buffer max 100
        ai.reset_usage_stats()
        with patch.object(ai.urllib.request, 'build_opener', return_value=Provider(*[response('ok') for _ in range(105)])):
            for _ in range(105):
                ai.call_chat([{'role': 'user', 'content': 'x'}])
        snap = ai.get_usage_snapshot()
        self.assertEqual(snap['summary']['total_calls'], 105)
        self.assertEqual(len(snap['recent']), 100)

    # 4. Copy cleanup check
    def test_copy_cleanup_and_service_version_unchanged(self):
        src = (ROOT / 'server' / 'ai_server.py').read_text(encoding='utf-8')
        self.assertEqual(ai.SERVICE_VERSION, '1.1')
        self.assertNotIn('高考英语学习系统 · 本地 AI 课程', src)
        self.assertIn('高考 AI 备考系统 · 本地 AI 服务', src)


if __name__ == '__main__':
    unittest.main(verbosity=2)
