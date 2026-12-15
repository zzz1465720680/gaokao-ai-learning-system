#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/tests/handwriting_backend.py — 本机离线手写识别引擎与代理接口回归测试
覆盖：
  1. GET /api/handwriting/status（同源放行、跨源/Origin:null 403 门禁）；
  2. POST /api/handwriting/recognize（跨源门禁、空/非法/超限笔画 400 校验）；
  3. 当本机具备 Windows Microsoft Ink 引擎时，实测中文笔画离线识别返回 text 与 candidates。
"""

import json
import os
import sys
import threading
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERVER_DIR = os.path.join(ROOT, 'server')
if SERVER_DIR not in sys.path:
    sys.path.insert(0, SERVER_DIR)

import ai_server
import handwriting_recognizer as hwr


class HandwritingBackendTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.httpd = ThreadingHTTPServer(('127.0.0.1', 0), ai_server.Handler)
        cls.port = cls.httpd.server_address[1]
        cls.base = 'http://127.0.0.1:%d' % cls.port
        cls.thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()

    def _req(self, method, path, body=None, origin=None):
        data = json.dumps(body, ensure_ascii=False).encode('utf-8') if body is not None else None
        req = urllib.request.Request(self.base + path, data=data, method=method)
        if data is not None:
            req.add_header('Content-Type', 'application/json')
        if origin is not None:
            req.add_header('Origin', origin)
        try:
            with urllib.request.urlopen(req, timeout=10) as resp:
                return resp.status, json.loads(resp.read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            raw = e.read().decode('utf-8', 'replace')
            try:
                return e.code, json.loads(raw)
            except Exception:
                return e.code, {'raw': raw}

    def test_status_and_origin_gate(self):
        code, payload = self._req('GET', '/api/handwriting/status', origin=self.base)
        self.assertEqual(code, 200)
        self.assertTrue(payload.get('ok'))
        self.assertIn('available', payload.get('data') or {})

        code_bad, bad = self._req('GET', '/api/handwriting/status', origin='https://evil.example')
        self.assertEqual(code_bad, 403)
        self.assertFalse(bad.get('ok'))

        code_null, bad_null = self._req('POST', '/api/handwriting/recognize', body={'strokes': [[[10, 10], [50, 10]]]}, origin='null')
        self.assertEqual(code_null, 403)
        self.assertFalse(bad_null.get('ok'))

    def test_validation_rejects_bad_strokes(self):
        code, res = self._req('POST', '/api/handwriting/recognize', body={'strokes': []}, origin=self.base)
        self.assertEqual(code, 400)
        self.assertEqual((res.get('error') or {}).get('kind'), 'bad_request')

        code2, res2 = self._req('POST', '/api/handwriting/recognize', body={'strokes': [[['bad', 10]]]}, origin=self.base)
        self.assertEqual(code2, 400)
        self.assertEqual((res2.get('error') or {}).get('kind'), 'bad_request')

        too_many = [[[i, i], [i + 1, i + 1]] for i in range(hwr.MAX_STROKES + 5)]
        code3, res3 = self._req('POST', '/api/handwriting/recognize', body={'strokes': too_many}, origin=self.base)
        self.assertEqual(code3, 400)
        self.assertEqual((res3.get('error') or {}).get('kind'), 'bad_request')

    def test_recognize_chinese_strokes_when_available(self):
        st = hwr.get_status()
        if not st.get('available'):
            self.skipTest('Windows Microsoft Ink 引擎在当前环境不可用，已验证优雅降级。')
        # 绘制“大”字三笔
        da_strokes = [
            [[40, 60], [160, 60]],
            [[100, 15], [95, 65], [45, 130]],
            [[100, 65], [155, 130]],
        ]
        code, payload = self._req('POST', '/api/handwriting/recognize', body={
            'strokes': da_strokes,
            'lang': 'zh-CN',
            'max_alternates': 6,
        }, origin=self.base)
        self.assertEqual(code, 200)
        self.assertTrue(payload.get('ok'), payload)
        data = payload.get('data') or {}
        self.assertEqual(data.get('engine'), 'windows-ink')
        self.assertTrue(data.get('text'))
        self.assertIn('大', data.get('candidates') or [])

    def test_multiline_segmentation_and_recognition(self):
        # 纯几何切行验证（跨平台必跑）：2x2 两行、3x3 三行应按行切分，单一大字与上下结构「三」不被误切
        def line_pts(x1, y1, x2, y2, n=8):
            return [[x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n] for i in range(n + 1)]

        def char_da(x, y, s):
            return [line_pts(x, y + s * 0.4, x + s, y + s * 0.4), line_pts(x + s * 0.5, y, x + s * 0.1, y + s), line_pts(x + s * 0.5, y + s * 0.4, x + s * 0.95, y + s)]

        def char_shi(x, y, s):
            return [line_pts(x, y + s * 0.48, x + s, y + s * 0.48), line_pts(x + s * 0.5, y, x + s * 0.5, y + s)]

        def char_er(x, y, s):
            return [line_pts(x + s * 0.15, y + s * 0.25, x + s * 0.85, y + s * 0.25), line_pts(x, y + s * 0.82, x + s, y + s * 0.82)]

        def char_san(x, y, s):
            return [line_pts(x + s * 0.1, y + s * 0.15, x + s * 0.9, y + s * 0.15), line_pts(x + s * 0.15, y + s * 0.5, x + s * 0.85, y + s * 0.5), line_pts(x, y + s * 0.88, x + s, y + s * 0.88)]

        self.assertEqual(len(hwr.segment_stroke_lines(char_da(40, 15, 115), line_height=66)), 1)
        self.assertEqual(len(hwr.segment_stroke_lines(char_san(10, 10, 50), line_height=None)), 1)

        two_lines = char_shi(10, 8, 42) + char_er(65, 8, 42) + char_san(10, 74, 42) + char_da(65, 74, 42)
        self.assertEqual(len(hwr.segment_stroke_lines(two_lines, line_height=66)), 2)
        self.assertEqual(len(hwr.segment_stroke_lines(two_lines, line_height=None)), 2)

        three_lines = (
            char_shi(10, 8, 42) + char_er(65, 8, 42) + char_san(120, 8, 42)
            + char_da(10, 74, 42) + char_shi(65, 74, 42) + char_er(120, 74, 42)
            + char_san(10, 140, 42) + char_er(65, 140, 42) + char_shi(120, 140, 42)
        )
        self.assertEqual(len(hwr.segment_stroke_lines(three_lines, line_height=66)), 3)

        st = hwr.get_status()
        if not st.get('available'):
            return
        code, payload = self._req('POST', '/api/handwriting/recognize', body={
            'strokes': two_lines,
            'lang': 'zh-CN',
            'max_alternates': 6,
            'line_height': 66,
        }, origin=self.base)
        self.assertEqual(code, 200)
        self.assertTrue(payload.get('ok'), payload)
        data = payload.get('data') or {}
        self.assertEqual(data.get('lines'), 2)
        self.assertGreaterEqual(len(data.get('text') or ''), 4, data)


if __name__ == '__main__':
    unittest.main(verbosity=2)
