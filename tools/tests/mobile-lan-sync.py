#!/usr/bin/env python3
"""Tests for mobile LAN sync endpoints and strict non-loopback isolation in ai_server.py."""
import importlib.util
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('ai_server_mobile_test', ROOT / 'server' / 'ai_server.py')
ai = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ai)


class FakeStream:
    def __init__(self, data=b''):
        self.data = data

    def read(self, n):
        return self.data[:n]


class MobileSyncServerTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.patch = patch.multiple(ai, DATA_DIR=self.temp.name)
        self.patch.start()
        self.sent = []

    def tearDown(self):
        self.patch.stop()
        self.temp.cleanup()

    def make_handler(self, client_ip='127.0.0.1', origin='http://127.0.0.1:8899', body=None):
        h = ai.Handler.__new__(ai.Handler)
        h.client_address = (client_ip, 54321)
        h.headers = {'Origin': origin} if origin else {}
        if body is not None:
            raw = json.dumps(body).encode('utf-8')
            h.headers['Content-Length'] = str(len(raw))
            h.rfile = FakeStream(raw)
        h._send = lambda code, data, *args, **kwargs: self.sent.append((code, data, kwargs))
        return h

    def test_loopback_snapshot_save_and_lan_read_only_sync(self):
        # 1. Before snapshot exists, LAN /api/mobile/sync reports no_snapshot gracefully
        lan = self.make_handler(client_ip='192.168.1.42', origin=None)
        lan.path = '/api/mobile/sync'
        lan.do_GET()
        self.assertEqual(self.sent[-1][0], 200)
        self.assertEqual(self.sent[-1][1]['ok'], False)
        self.assertEqual(self.sent[-1][1]['error']['kind'], 'no_snapshot')

        # 2. Loopback posts snapshot (even if accidental secret key appears, strip_secrets removes it)
        loop = self.make_handler(
            client_ip='127.0.0.1',
            origin='http://127.0.0.1:8899',
            body={
                '_kind': 'mobile-snapshot',
                '_exportedAt': '2026-11-16T12:00:00Z',
                'payload': {
                    'meta': {'updatedAt': '2026-11-16T12:00:00Z'},
                    'settings': {'dailyMinutes': 360, 'api_key': 'leak-test'},
                    'progress': {'english': {}, 'math': {}, 'physics': {}, 'chemistry': {}, 'biology': {}}
                }
            }
        )
        loop.path = '/api/mobile/snapshot'
        loop.do_POST()
        self.assertEqual(self.sent[-1][0], 200)
        self.assertTrue(self.sent[-1][1]['ok'])

        # 3. LAN client can read ping & sync with secret stripped
        lan.path = '/api/mobile/ping'
        lan.do_GET()
        self.assertEqual(self.sent[-1][0], 200)
        self.assertTrue(self.sent[-1][1]['data']['has_snapshot'])

        lan.path = '/api/mobile/sync'
        lan.do_GET()
        self.assertEqual(self.sent[-1][0], 200)
        self.assertTrue(self.sent[-1][1]['ok'])
        self.assertNotIn('api_key', json.dumps(self.sent[-1][1]))
        self.assertEqual(self.sent[-1][2].get('cors'), True)

    def test_lan_client_cannot_access_ai_static_or_post_endpoints(self):
        lan = self.make_handler(client_ip='192.168.1.99', origin=None, body={'messages': []})
        for path in ('/', '/index.html', '/api/ai/status', '/api/ai/models', '/api/mobile/info'):
            lan.path = path
            lan.do_GET()
            self.assertEqual(self.sent[-1][0], 403, f'LAN GET {path} must be denied')

        for path in ('/api/ai/generate', '/api/ai/config', '/api/mobile/snapshot'):
            lan.path = path
            lan.do_POST()
            self.assertEqual(self.sent[-1][0], 403, f'LAN POST {path} must be denied')


if __name__ == '__main__':
    unittest.main(verbosity=2)
