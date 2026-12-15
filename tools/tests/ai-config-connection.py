#!/usr/bin/env python3
"""Offline AI config/proxy regression; only fake keys and mocked providers."""
import copy
import importlib.util
import http.client
import io
import json
import os
from pathlib import Path
import socket
import tempfile
import threading
import unittest
from unittest.mock import patch
import urllib.error

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('ai_server_under_test', ROOT / 'server/ai_server.py')
ai = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ai)
KEY = 'unit-test-fake-key-never-valid'


def response(content='OK', finish='stop', **extra):
    return {'model': 'fake-model', 'choices': [{'message': {'content': content}, 'finish_reason': finish}], **extra}


class Response:
    def __init__(self, data):
        self.data = json.dumps(data).encode() if not isinstance(data, bytes) else data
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
        self.calls.append((req.full_url, json.loads(req.data) if req.data else None, timeout, req.headers))
        result = self.results.pop(0)
        if isinstance(result, Exception):
            raise result
        return Response(result)


def error(code, text):
    return urllib.error.HTTPError('https://fake.invalid/v1/chat/completions', code, 'mock', {}, io.BytesIO(text.encode()))


class ConfigTests(unittest.TestCase):
    def setUp(self):
        ai.CFG = ai.AiConfig()
        ai.CFG.mode = 'ai'
        ai.CFG.base_url = 'https://fake.invalid/v1'
        ai.CFG.api_key = KEY
        ai.CFG.model = 'fake-model'
        self.temp = tempfile.TemporaryDirectory()
        self.path_patch = patch.multiple(ai, DATA_DIR=self.temp.name, CONFIG_FILE=os.path.join(self.temp.name, 'ai_config.bin'))
        self.path_patch.start()
        self.handler = ai.Handler.__new__(ai.Handler)
        self.sent = []
        self.handler._send = lambda status, data, *args: self.sent.append((status, data))
    def tearDown(self):
        self.path_patch.stop()
        self.temp.cleanup()
    def run_chat(self, provider, **kwargs):
        with patch.object(ai.urllib.request, 'build_opener', return_value=provider):
            return ai.call_chat([{'role': 'user', 'content': 'mock request'}], **kwargs)
    def assert_no_key(self, value):
        self.assertNotIn(KEY, json.dumps(value))

    def test_static_paths_use_directory_boundaries_and_exclude_private_files(self):
        project=Path(self.temp.name)/'app';project.mkdir()
        sibling=Path(self.temp.name)/'app-sibling';sibling.mkdir();(sibling/'marker.txt').write_text('outside fixture')
        (project/'index.html').write_text('public fixture');(project/'server'/'data').mkdir(parents=True)
        (project/'server'/'data'/'ai_config.bin').write_bytes(b'synthetic private fixture')
        (project/'.git').mkdir();(project/'.git'/'config').write_text('synthetic private fixture')
        (project/'imports').mkdir();(project/'imports'/'sample.pdf').write_bytes(b'%PDF-synthetic')
        with patch.object(ai,'ROOT',str(project)):
            for path in ['/../app-sibling/marker.txt','/%2e%2e/app-sibling/marker.txt','/server/data/ai_config.bin','/.git/config','/Z:/synthetic-marker.txt']:
                self.handler.path=path;self.handler.do_GET();self.assertEqual(self.sent[-1][0],403,path)
            self.handler._static('/');self.assertEqual(self.sent[-1][0],200);self.assertEqual(self.sent[-1][1],b'public fixture')
            self.handler._static('/imports/sample.pdf');self.assertEqual(self.sent[-1][0],200)
            self.handler._static('/missing.js');self.assertEqual(self.sent[-1][0],404)

    def test_static_symlinks_cannot_escape_or_alias_private_files(self):
        project=Path(self.temp.name)/'app';project.mkdir();outside=Path(self.temp.name)/'outside.txt';outside.write_text('synthetic outside')
        (project/'server').mkdir();private=project/'server'/'private.txt';private.write_text('synthetic private')
        try:
            os.symlink(outside,project/'outside-link.txt');os.symlink(private,project/'private-link.txt')
        except OSError as exc:
            self.skipTest('This Windows account cannot create symlink fixtures: '+str(exc))
        with patch.object(ai,'ROOT',str(project)):
            for name in ('outside-link.txt','private-link.txt'):
                self.handler._static('/'+name);self.assertEqual(self.sent[-1][0],403)

    def test_config_validation_is_atomic_and_reports_effective_values(self):
        before = ai.CFG.runtime()
        self.handler._config({'model': 'new-model', 'temperature': 'bad'})
        self.assertEqual(self.sent[-1][0], 400)
        self.assertEqual(ai.CFG.runtime(), before)
        self.handler._config({'model': 'new-model', 'timeout_ms': 240000, 'max_tokens': 4096, 'temperature': 0, 'batch_size': 3})
        self.assertEqual(self.sent[-1][0], 200)
        data = self.sent[-1][1]['data']
        self.assertEqual((data['timeout_ms'], data['max_tokens'], data['temperature'], data['batch_size']), (240000, 4096, 0, 3))
        self.assertEqual(ai.CFG.api_key, KEY)
        self.assert_no_key(data)

    def test_invalid_values_never_partially_mutate(self):
        for body in [{'timeout_ms': 0}, {'max_tokens': 32001}, {'batch_size': 1.5}, {'temperature': float('nan')},
                     {'remember': 'yes'}, {'mode': 'unexpected'}, {'base_url': 'https://user:secret@fake.invalid/v1'},
                     {'base_url': 'https://fake.invalid/v1?api_key=unsafe'}, {'base_url': 'https://fake.invalid:bad/v1'}]:
            before = ai.CFG.runtime()
            self.handler._config({'model': 'should-not-change', **body})
            self.assertEqual(self.sent[-1][0], 400, body)
            self.assertEqual(ai.CFG.runtime(), before)

    def test_cross_origin_never_reuses_saved_key(self):
        before = ai.CFG.runtime()
        for method in [self.handler._config, self.handler._test, self.handler._models]:
            with patch.object(ai.urllib.request, 'build_opener') as network:
                method({'base_url': 'https://different.invalid/v1', 'api_key': ''})
                network.assert_not_called()
            self.assertEqual(self.sent[-1][0], 400)
            self.assertEqual(ai.CFG.runtime(), before)
        candidate = ai.request_config({'base_url': 'https://different.invalid/v1', 'api_key': 'different-fake-key'}, before)
        self.assertEqual(candidate['api_key'], 'different-fake-key')

    def test_persistence_failure_leaves_memory_and_old_disk_unchanged(self):
        Path(ai.CONFIG_FILE).write_bytes(b'existing-encrypted-fixture')
        before = ai.CFG.runtime()
        with patch.object(ai, '_dpapi', side_effect=ai.DpapiUnavailable('not available')):
            self.handler._config({'remember': True, 'model': 'not-committed'})
        self.assertEqual(self.sent[-1][0], 500)
        self.assertEqual(ai.CFG.runtime(), before)
        self.assertEqual(Path(ai.CONFIG_FILE).read_bytes(), b'existing-encrypted-fixture')

    def test_encrypted_persistence_is_atomic_and_remembers_batch(self):
        with patch.object(ai, '_dpapi', return_value=b'fake-encrypted-bytes'):
            self.handler._config({'remember': True, 'batch_size': 3})
        self.assertEqual(Path(ai.CONFIG_FILE).read_bytes(), b'DPAPI1fake-encrypted-bytes')
        self.assertEqual(self.sent[-1][1]['data']['key_store'], 'dpapi')
        self.assertEqual(ai.CFG.batch_size, 3)
        self.assertEqual(len(os.listdir(self.temp.name)), 1)
        self.handler._config({'remember': False})
        self.assertFalse(Path(ai.CONFIG_FILE).exists())
        self.assertEqual(ai.CFG.key_store, 'memory')

    def test_transient_test_uses_current_form_without_saving(self):
        before = ai.CFG.runtime()
        provider = Provider(response())
        with patch.object(ai.urllib.request, 'build_opener', return_value=provider):
            self.handler._test({'base_url': 'https://other.invalid/v1', 'api_key': 'other-fake', 'model': 'current-model',
                                'max_tokens': 8000, 'temperature': 0.4, 'timeout_ms': 240000})
        self.assertTrue(self.sent[-1][1]['ok'])
        url, body, timeout, headers = provider.calls[0]
        self.assertEqual(url, 'https://other.invalid/v1/chat/completions')
        self.assertEqual((body['model'], body['max_tokens'], body['temperature']), ('current-model', 8000, .4))
        self.assertGreater(timeout, 239)
        self.assertLessEqual(timeout, 240)
        self.assertEqual(ai.CFG.runtime(), before)
        self.assertFalse(Path(ai.CONFIG_FILE).exists())
        self.assert_no_key(self.sent)

    def test_models_uses_transient_credentials_and_empty_model(self):
        before = ai.CFG.runtime()
        provider = Provider({'data': [{'id': 'deepseek-v4-flash'}, {'id': 'fake-other'}]})
        with patch.object(ai.urllib.request, 'build_opener', return_value=provider):
            self.handler._models({'base_url': 'https://other.invalid', 'api_key': 'other-fake', 'model': ''})
        self.assertEqual(provider.calls[0][0], 'https://other.invalid/v1/models')
        self.assertEqual(self.sent[-1][1]['data']['models'], ['deepseek-v4-flash', 'fake-other'])
        self.assertEqual(ai.CFG.runtime(), before)

    def test_test_rejects_empty_truncated_refused_or_unconfirmed_completion(self):
        for content, finish in [('', 'stop'), ('  ', 'stop'), (None, 'length'), ('OK', 'length'), ('OK', None), ('OK', 'tool_calls'), ('', 'content_filter')]:
            with patch.object(ai.urllib.request, 'build_opener', return_value=Provider(response(content, finish))):
                self.handler._test({})
            self.assertFalse(self.sent[-1][1]['ok'], (content, finish))
        with patch.object(ai.urllib.request, 'build_opener', return_value=Provider(response([{'type': 'text', 'text': 'OK'}]))):
            self.handler._test({})
        self.assertTrue(self.sent[-1][1]['ok'])

    def test_compatibility_retries_explicit_token_and_temperature_rejection(self):
        provider = Provider(error(400, "Unsupported parameter: max_tokens. Use max_completion_tokens."),
                            error(400, "Unsupported value: temperature. Only the default is supported."), response())
        ok, res = self.run_chat(provider, max_tokens=4096, temperature=0, timeout_ms=210000)
        self.assertTrue(ok, res)
        bodies = [c[1] for c in provider.calls]
        self.assertIn('max_tokens', bodies[0])
        self.assertEqual(bodies[1]['max_completion_tokens'], 4096)
        self.assertNotIn('max_tokens', bodies[1])
        self.assertNotIn('temperature', bodies[2])
        self.assertIn('默认温度', res['note'])
        self.assertEqual(res['effective_parameters']['timeout_ms'], 210000)
        self.assertTrue(all(0 < c[2] <= 210 for c in provider.calls))

    def test_no_retry_for_auth_rate_limit_server_timeout_or_arbitrary_400(self):
        for failure in [error(401, KEY), error(429, 'slow down'), error(503, 'unavailable'),
                        error(400, 'model does not exist'), error(422, 'validation failed'), socket.timeout('timed out')]:
            provider = Provider(failure)
            ok, res = self.run_chat(provider)
            self.assertFalse(ok)
            self.assertEqual(len(provider.calls), 1)
            self.assert_no_key(res)

    def test_bad_json_shape_and_provider_key_echo_are_safe(self):
        for value in [b'<html>upstream error</html>', [], {'choices': [1]}, {'choices': [{'message': []}]}, {'output_text': 'not-chat-completions'}]:
            ok, res = self.run_chat(Provider(value))
            self.assertFalse(ok)
        ok, res = self.run_chat(Provider(response('OK ' + KEY, usage={'debug': KEY})))
        self.assertTrue(ok)
        self.assert_no_key(res)

    def test_generate_forwards_timeout_small_budget_and_truncation(self):
        provider = Provider(response('partial answer', 'length'))
        with patch.object(ai.urllib.request, 'build_opener', return_value=provider):
            self.handler._generate({'messages': [{'role': 'user', 'content': 'a generic question'}],
                                    'max_tokens': 4096, 'temperature': 0, 'timeout_ms': 123000})
        self.assertTrue(self.sent[-1][1]['data']['truncated'])
        self.assertEqual(provider.calls[0][1]['max_tokens'], 4096)
        self.assertGreater(provider.calls[0][2], 122)
        for bad in [{'max_tokens': 0}, {'temperature': 'x'}, {'timeout_ms': 1}]:
            with patch.object(ai.urllib.request, 'build_opener') as network:
                self.handler._generate({'messages': [{'role': 'user', 'content': 'question'}], **bad})
                network.assert_not_called()
            self.assertEqual(self.sent[-1][0], 400)

    def test_generate_omits_max_tokens_when_explicitly_null(self):
        provider = Provider(response('unlimited full answer', 'stop'), response('still truncated', 'length'))
        with patch.object(ai.urllib.request, 'build_opener', return_value=provider):
            self.handler._generate({'messages': [{'role': 'user', 'content': 'explain deeply'}],
                                    'max_tokens': None, 'temperature': 0.2, 'timeout_ms': 120000})
            self.assertEqual(self.sent[-1][0], 200)
            payload = self.sent[-1][1]['data']
            self.assertEqual(payload['content'], 'unlimited full answer')
            self.assertNotIn('max_tokens', provider.calls[0][1])
            self.assertNotIn('max_completion_tokens', provider.calls[0][1])
            self.assertIsNone(payload['effective_parameters']['max_tokens'])
            self.assertIsNone(payload['effective_parameters']['token_field'])

            # Model self-limit truncation note should not tell user to raise configured max_tokens
            self.handler._generate({'messages': [{'role': 'user', 'content': 'very long'}], 'max_tokens': None})
            payload2 = self.sent[-1][1]['data']
            self.assertTrue(payload2['truncated'])
            self.assertIn('自身长度上限', payload2['note'])
            self.assertNotIn('提高输出长度上限', payload2['note'])

    def test_generate_stream_accepts_float_temperature_and_null_max_tokens(self):
        server = ai.ThreadingHTTPServer(('127.0.0.1', 0), ai.Handler)
        server.daemon_threads = True
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        origin = 'http://127.0.0.1:%s' % server.server_port

        def post_stream(body):
            conn = http.client.HTTPConnection('127.0.0.1', server.server_port, timeout=3)
            headers = {'Origin': origin, 'Content-Type': 'application/json'}
            conn.request('POST', '/api/ai/generate/stream', json.dumps(body), headers)
            reply = conn.getresponse()
            raw = reply.read().decode('utf-8', 'replace')
            ctype = reply.getheader('Content-Type') or ''
            status = reply.status
            conn.close()
            return status, ctype, raw

        provider = Provider(response('stream ok', 'stop'), response('stream ok 2', 'stop'))
        try:
            with patch.object(ai.urllib.request, 'build_opener', return_value=provider):
                for temp_val in (0.1, 1.8):
                    status, ctype, raw = post_stream({
                        'messages': [{'role': 'user', 'content': 'follow up question'}],
                        'max_tokens': None,
                        'temperature': temp_val,
                        'timeout_ms': 120000,
                    })
                    self.assertEqual(status, 200)
                    self.assertIn('text/event-stream', ctype)
                    self.assertIn('"type": "done"', raw)
                self.assertAlmostEqual(provider.calls[0][1]['temperature'], 0.1)
                self.assertAlmostEqual(provider.calls[1][1]['temperature'], 1.8)
                self.assertNotIn('max_tokens', provider.calls[0][1])

                for bad_temp in (-0.1, 2.1, 'x'):
                    status, _, raw = post_stream({
                        'messages': [{'role': 'user', 'content': 'bad temp'}],
                        'temperature': bad_temp,
                    })
                    self.assertEqual(status, 400)
                    self.assertIn('temperature', raw)
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=3)

    def test_refuses_cross_host_and_https_downgrade_redirect(self):
        req = ai.urllib.request.Request('https://fake.invalid/v1')
        redirect = ai.NoCrossHostRedirect('fake.invalid')
        for url in ['https://other.invalid/v1', 'http://fake.invalid/v1']:
            with self.assertRaises(urllib.error.HTTPError):
                redirect.redirect_request(req, None, 302, 'redirect', {}, url)

    def test_real_local_http_routes_and_origin_boundary_with_mock_provider(self):
        server = ai.ThreadingHTTPServer(('127.0.0.1', 0), ai.Handler)
        server.daemon_threads = True
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        origin = 'http://127.0.0.1:%s' % server.server_port
        def request(method, route, body=None, source=origin):
            conn = http.client.HTTPConnection('127.0.0.1', server.server_port, timeout=3)
            headers = {'Origin': source, 'Content-Type': 'application/json'}
            conn.request(method, route, json.dumps(body) if body is not None else None, headers)
            reply = conn.getresponse()
            status, payload = reply.status, json.loads(reply.read())
            conn.close()
            return status, payload
        logs = io.StringIO()
        provider = Provider({'data': [{'id': 'actual-flash'}]}, response(), response('A generic answer'))
        try:
            with patch.object(ai.urllib.request, 'build_opener', return_value=provider), patch.object(ai.sys, 'stderr', logs):
                status, payload = request('POST', '/api/ai/config', {'mode': 'local', 'batch_size': 2})
                self.assertEqual(status, 200)
                self.assertTrue(payload['data']['configured'])
                self.assertEqual(request('GET', '/api/ai/status')[1]['data']['batch_size'], 2)
                self.assertEqual(request('POST', '/api/ai/models', {'model': ''})[1]['data']['models'], ['actual-flash'])
                self.assertTrue(request('POST', '/api/ai/test', {})[1]['ok'])
                generated = request('POST', '/api/ai/generate', {'messages': [{'role': 'user', 'content': 'Explain a formula'}], 'max_tokens': 4096, 'timeout_ms': 120000})
                self.assertEqual(generated[1]['data']['content'], 'A generic answer')
                for source in ['https://untrusted.invalid', 'null']:
                    self.assertEqual(request('POST', '/api/ai/test', {}, source)[0], 403)
                    self.assertEqual(request('POST', '/api/ai/config', {'model': 'blocked'}, source)[0], 403)
                self.assertEqual(len(provider.calls), 3)
                with patch.object(ai, 'delete_encrypted_config', side_effect=OSError('mock disk failure')):
                    self.assertEqual(request('POST', '/api/ai/clear', {})[0], 500)
                self.assertEqual(ai.CFG.api_key, KEY)
                cleared = request('POST', '/api/ai/clear', {})
                self.assertFalse(cleared[1]['data']['configured'])
                self.assertFalse(ai.CFG.api_key)
                self.assert_no_key(logs.getvalue())
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=3)


if __name__ == '__main__':
    unittest.main(verbosity=2)
