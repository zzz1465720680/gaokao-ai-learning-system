#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/tests/maintenance_backend.py — 后端服务、桌面启动器与构建管线维护加固验证（零外部依赖）

覆盖：
  1. server/ai_server.py 静态文件 MIME 映射（.woff2 / .webp / .mp3 / .svg）配合 X-Content-Type-Options: nosniff；
  2. desktop_launcher.py COM CoInitializeEx/CoUninitialize 配对、关闭前刷盘脚本与端口健康校验；
  3. tools/build_all.py 子进程显式 -X utf8 + PYTHONUTF8=1 传递及 mobileCatalog / questionBank5 纳入。
"""

import os
import sys
import threading
import unittest
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / 'server'))

import server.ai_server as ai_server  # noqa: E402


class _ForeignHttpHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        body = b'<html><body>unrelated service</body></html>'
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        return


class MaintenanceBackendTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = ai_server.ThreadingHTTPServer(('127.0.0.1', 0), ai_server.Handler)
        cls.srv.daemon_threads = True
        cls.port = cls.srv.server_address[1]
        cls.th = threading.Thread(target=cls.srv.serve_forever, daemon=True)
        cls.th.start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()
        cls.srv.server_close()

    def _find_asset(self, suffix):
        for p in (ROOT / 'assets').rglob('*' + suffix):
            if p.is_file():
                return '/' + p.relative_to(ROOT).as_posix()
        return None

    def test_static_mime_types_for_fonts_webp_audio(self):
        cases = [
            ('.woff2', 'font/woff2'),
            ('.webp', 'image/webp'),
            ('.mp3', 'audio/mpeg'),
            ('.svg', 'image/svg+xml'),
        ]
        for suffix, expected_mime in cases:
            rel_url = self._find_asset(suffix)
            self.assertIsNotNone(rel_url, f'assets/ 下应存在 {suffix} 测试样例')
            url = f'http://127.0.0.1:{self.port}{rel_url}'
            with urllib.request.urlopen(url, timeout=3) as resp:
                self.assertEqual(resp.status, 200)
                self.assertEqual(resp.headers.get('Content-Type'), expected_mime)
                self.assertEqual(resp.headers.get('X-Content-Type-Options'), 'nosniff')

    def test_desktop_launcher_hardening_and_health_check(self):
        src = (ROOT / 'desktop_launcher.py').read_text(encoding='utf-8')
        dw_src = (ROOT / 'js' / 'ui' / 'desktop-window.js').read_text(encoding='utf-8')
        self.assertIn('ole32.CoInitializeEx.restype = ctypes.c_long', src)
        self.assertIn('need_uninit = hr_co in (0, 1)', src)
        self.assertIn('ole32.CoUninitialize()', src)
        self.assertIn('window.DesktopWindow.flushForClose(', src)
        self.assertIn('harden_edgechrome_evaluate_js(', src)
        self.assertIn('cancel_pending_evals(', src)
        self.assertIn('PageLifecycle.flushAllDraftsAsync', dw_src)
        self.assertIn('FocusMode.flushNotes', dw_src)
        self.assertIn('Scratchpad.flushSave', dw_src)
        self.assertIn("Store.flush({ waitMobileSync: true, reason: 'close' })", dw_src)
        self.assertIn('def is_app_server_healthy(', src)

        # 不引入 pywebview 运行时也能独立验证健康检查逻辑
        ns = {'urllib': urllib, 'time': __import__('time')}
        fn_start = src.index('def is_app_server_healthy(')
        fn_end = src.index('\n\nclass _Win32FullscreenController:')
        exec(src[fn_start:fn_end], ns)
        is_healthy = ns['is_app_server_healthy']

        # 1) 真实 ai_server /api/health 应通过
        self.assertTrue(is_healthy(f'http://127.0.0.1:{self.port}/api/health', timeout=2.0))

        # 2) 陌生服务返回 200 HTML 不应误判为本系统服务
        foreign = HTTPServer(('127.0.0.1', 0), _ForeignHttpHandler)
        fport = foreign.server_address[1]
        fth = threading.Thread(target=foreign.serve_forever, daemon=True)
        fth.start()
        try:
            self.assertFalse(is_healthy(f'http://127.0.0.1:{fport}/api/health', timeout=2.0))
        finally:
            foreign.shutdown()
            foreign.server_close()

    def test_build_all_utf8_and_completeness(self):
        src = (ROOT / 'tools' / 'build_all.py').read_text(encoding='utf-8')
        self.assertIn("'-X', 'utf8'", src)
        self.assertIn("PYTHONUTF8='1'", src)
        self.assertIn("'build_mobile_catalog.py'", src)
        self.assertIn("'build_question_bank.py'", src)

    def test_doubt_triage_cli_api_and_snapshot_merge(self):
        import json
        import tempfile
        sys.path.insert(0, str(ROOT / 'tools'))
        import doubt_triage  # noqa: E402
        import analyze_study_snapshot  # noqa: E402

        with tempfile.TemporaryDirectory() as td:
            td_path = Path(td)
            rev_path = td_path / 'doubt_reviews.json'
            snap_path = td_path / 'mobile_snapshot.json'
            snap_obj = {
                '_app': '高考AI备考系统',
                '_kind': 'mobile-snapshot',
                '_schema': 4,
                '_exportedAt': '2026-11-25T21:00:00+08:00',
                'payload': {
                    'studyDoubts': [
                        {
                            'id': 'doubt_t1',
                            'courseKey': 'physics:PHY-MECH-0001',
                            'subject': 'physics',
                            'kid': 'PHY-MECH-0001',
                            'kind': 'region',
                            'quote': '弹簧弹力不突变',
                            'note': '为什么剪绳瞬间弹力不变？',
                            'qa': [{'q': '为什么弹力不变？', 'a': '形变量来不及突变，所以弹力瞬间不变。', 'hadImage': True}],
                            'createdAt': '2026-11-25T20:00:00+08:00',
                            'updatedAt': '2026-11-25T20:05:00+08:00',
                            'resolvedAt': '',
                        },
                        {
                            'id': 'doubt_t2',
                            'courseKey': 'physics:PHY-MECH-0001',
                            'subject': 'physics',
                            'kid': 'PHY-MECH-0001',
                            'kind': 'region',
                            'quote': '受力分析图',
                            'note': '',
                            'createdAt': '2026-11-25T20:10:00+08:00',
                            'updatedAt': '2026-11-25T20:10:00+08:00',
                            'resolvedAt': '',
                        },
                    ]
                },
            }
            snap_path.write_text(json.dumps(snap_obj, ensure_ascii=False), encoding='utf-8')

            # 1) 初始分析：2 条均待处理，且包含当场问 AI 对话
            r0 = analyze_study_snapshot.analyze(snap_path, __import__('datetime').date(2026, 11, 25), 2)
            self.assertEqual(len(r0['pending_doubts']), 2)
            md0 = analyze_study_snapshot.render_markdown(r0)
            self.assertIn('id=`doubt_t1`', md0)
            self.assertIn('当场问 AI #1[附图]', md0)

            # 2) 用 doubt_triage 把 doubt_t1 标为已解决、给 doubt_t2 留言 clarify
            rc1 = doubt_triage.main(['--reviews', str(rev_path), '--snapshot', str(snap_path), 'resolve', 'doubt_t1', '--message', '问AI已讲清'])
            rc2 = doubt_triage.main(['--reviews', str(rev_path), '--snapshot', str(snap_path), 'clarify', 'doubt_t2', '--message', '没看清你想问哪一个力，方便补一句吗？'])
            self.assertEqual(rc1, 0)
            self.assertEqual(rc2, 0)

            # 3) 再次分析：doubt_t1 已移出 pending_doubts，doubt_t2 附带上次 Gemini 留言
            r1 = analyze_study_snapshot.analyze(snap_path, __import__('datetime').date(2026, 11, 25), 2)
            self.assertEqual([x['id'] for x in r1['pending_doubts']], ['doubt_t2'])
            md1 = analyze_study_snapshot.render_markdown(r1)
            self.assertIn('没看清你想问哪一个力', md1)

            # 4) 验证 /api/doubts/reviews HTTP 接口正常返回
            old_dir = ai_server.DATA_DIR
            try:
                ai_server.DATA_DIR = str(td_path)
                req = urllib.request.Request(
                    f'http://127.0.0.1:{self.port}/api/doubts/reviews',
                    headers={'Origin': f'http://127.0.0.1:{self.port}'},
                )
                with urllib.request.urlopen(req, timeout=3) as resp:
                    self.assertEqual(resp.status, 200)
                    body = json.loads(resp.read().decode('utf-8'))
                    self.assertTrue(body['ok'])
                    self.assertEqual(body['data']['items']['doubt_t1']['status'], 'resolved')
                    self.assertEqual(body['data']['items']['doubt_t2']['status'], 'clarify')
            finally:
                ai_server.DATA_DIR = old_dir

    def test_mobile_snapshot_empty_overwrite_guard_and_backup(self):
        import json
        import tempfile

        with tempfile.TemporaryDirectory() as td:
            old_dir = ai_server.DATA_DIR
            try:
                ai_server.DATA_DIR = td
                mature = {
                    '_app': '高考AI备考系统',
                    '_kind': 'mobile-snapshot',
                    '_schema': 4,
                    '_exportedAt': '2026-12-08T07:00:00Z',
                    'payload': {
                        'contentLearning': {'contexts': {'K:GRAM-0001': {'round': 2, 'completedAt': '2026-12-07T08:00:00Z', 'responses': {'GRAM-0001-P01': {'correct': True}}}}},
                        'subjectLearning': {'math': {'contexts': {'MATH-LOGIC-0001': {'round': 2, 'completedAt': '2026-12-07T08:00:00Z', 'responses': {'MATH-LOGIC-0001-P01': {'correct': True}}}}}},
                    },
                }
                r1 = ai_server.save_mobile_snapshot(mature)
                self.assertTrue(r1['saved'])
                # 模拟空白浏览器域尝试覆写 0 课空快照 -> 必须拦截并保留原成熟快照
                empty = {'_app': '高考AI备考系统', '_kind': 'mobile-snapshot', '_schema': 4, '_exportedAt': '2026-12-08T07:05:00Z', 'payload': {}}
                r2 = ai_server.save_mobile_snapshot(empty)
                self.assertFalse(r2['saved'])
                self.assertEqual(r2['blocked'], 'empty_overwrite')
                loaded = ai_server.load_mobile_snapshot()
                self.assertEqual(loaded['_exportedAt'], '2026-12-08T07:00:00Z')
                # 正常更新成熟快照 -> 成功覆写并生成 .bak 留底
                mature2 = json.loads(json.dumps(mature))
                mature2['_exportedAt'] = '2026-12-08T07:10:00Z'
                for idx in range(2, 8):
                    mature2['payload']['subjectLearning']['math']['contexts'][f'MATH-LOGIC-000{idx}'] = {
                        'round': 1, 'completedAt': '2026-12-08T07:00:00Z', 'responses': {'P01': {'correct': True}},
                    }
                r3 = ai_server.save_mobile_snapshot(mature2)
                self.assertTrue(r3['saved'])
                self.assertTrue((Path(td) / 'mobile_snapshot.json.bak').is_file())
                # 模拟仅含 1 节测试课的隔离域尝试覆写成熟大快照 -> 必须拦截 shrink_overwrite
                tiny_test = {
                    '_app': '高考AI备考系统',
                    '_kind': 'mobile-snapshot',
                    '_schema': 4,
                    '_exportedAt': '2026-12-09T14:49:41Z',
                    'payload': {
                        'subjectLearning': {'chinese': {'contexts': {'CHI-ANC-002': {'round': 1, 'completedAt': '2026-11-28T00:00:00Z', 'responses': {'P01': {'correct': True}}}}}},
                    },
                }
                r4 = ai_server.save_mobile_snapshot(tiny_test)
                self.assertFalse(r4['saved'])
                self.assertEqual(r4['blocked'], 'shrink_overwrite')
                self.assertEqual(ai_server.load_mobile_snapshot()['_exportedAt'], '2026-12-08T07:10:00Z')

                # 5) 真实 HTTP 验证：空白快照拦截与旧时间戳乱序拦截均返回 200 结构化 JSON，不抛 NameError 断连
                def _post_snap(payload_obj):
                    req = urllib.request.Request(
                        f'http://127.0.0.1:{self.port}/api/mobile/snapshot',
                        data=json.dumps(payload_obj, ensure_ascii=False).encode('utf-8'),
                        headers={
                            'Content-Type': 'application/json',
                            'Origin': f'http://127.0.0.1:{self.port}',
                        },
                        method='POST',
                    )
                    with urllib.request.urlopen(req, timeout=3) as resp:
                        self.assertEqual(resp.status, 200)
                        return json.loads(resp.read().decode('utf-8'))

                h_empty = _post_snap(empty)
                self.assertTrue(h_empty['ok'])
                self.assertFalse(h_empty['data']['saved'])
                self.assertEqual(h_empty['data']['blocked'], 'empty_overwrite')

                h_shrink = _post_snap(tiny_test)
                self.assertTrue(h_shrink['ok'])
                self.assertFalse(h_shrink['data']['saved'])
                self.assertEqual(h_shrink['data']['blocked'], 'shrink_overwrite')

                stale = json.loads(json.dumps(mature2))
                stale['_exportedAt'] = '2026-12-08T07:05:00Z'
                h_stale = _post_snap(stale)
                self.assertTrue(h_stale['ok'])
                self.assertFalse(h_stale['data']['saved'])
                self.assertEqual(h_stale['data']['blocked'], 'stale_overwrite')
                self.assertEqual(ai_server.load_mobile_snapshot()['_exportedAt'], '2026-12-08T07:10:00Z')
            finally:
                ai_server.DATA_DIR = old_dir

    def test_ai_proxy_total_deadline_stops_slow_drip(self):
        import time
        from server import ai_proxy

        class _SlowDripHandler(BaseHTTPRequestHandler):
            def do_POST(self):
                length = int(self.headers.get('Content-Length') or 0)
                if length:
                    self.rfile.read(length)
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                try:
                    for _ in range(12):
                        self.wfile.write(b' ')
                        self.wfile.flush()
                        time.sleep(0.25)
                    self.wfile.write(b'{"choices":[{"message":{"content":"late"}}]}')
                    self.wfile.flush()
                except OSError:
                    pass

            def log_message(self, fmt, *args):
                return

        slow = HTTPServer(('127.0.0.1', 0), _SlowDripHandler)
        sport = slow.server_address[1]
        sth = threading.Thread(target=slow.serve_forever, daemon=True)
        sth.start()
        try:
            t0 = time.monotonic()
            ok, err = ai_proxy._call_chat_single(
                [{'role': 'user', 'content': 'hi'}],
                max_tokens=64,
                temperature=0.2,
                response_format=None,
                timeout_ms=900,
                config={
                    'base_url': f'http://127.0.0.1:{sport}/v1',
                    'api_key': 'test-key',
                    'model': 'mock-model',
                    'timeout_ms': 900,
                    'max_tokens': 64,
                    'temperature': 0.2,
                },
                retry_compatibility=False,
            )
            elapsed = time.monotonic() - t0
            self.assertFalse(ok)
            self.assertEqual(err.get('kind'), 'timeout')
            self.assertLess(elapsed, 2.2, f'慢速滴流响应必须在总超时内终止，实际耗时 {elapsed:.2f}s')
        finally:
            slow.shutdown()
            slow.server_close()


if __name__ == '__main__':
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(MaintenanceBackendTests)
    res = unittest.TextTestRunner(verbosity=2).run(suite)
    sys.exit(0 if res.wasSuccessful() else 1)
