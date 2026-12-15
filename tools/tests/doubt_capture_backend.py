#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/tests/doubt_capture_backend.py

后端自动化回归测试：
1. server/ai_server.py：批注截图保存、魔数校验、路径穿越拦截、读取与删除清理；
2. tools/analyze_study_snapshot.py：解析新版 studyDoubts（note / kind / questionId / sectionTitle / capturePath）
   并生成章节四「待处理疑惑与课程改课批注清单」供 Gemini 直接读图改课。
"""

import base64
import datetime
import json
import os
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / 'server'))

import server.ai_server as ai_server
import tools.analyze_study_snapshot as analyzer

TINY_PNG = base64.b64decode(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
)
TINY_PNG_URL = 'data:image/png;base64,' + base64.b64encode(TINY_PNG).decode('ascii')


def test_doubt_capture_storage():
    orig_data_dir = ai_server.DATA_DIR
    with tempfile.TemporaryDirectory() as tmpdir:
        ai_server.DATA_DIR = tmpdir
        try:
            # 1) 合法保存与读取
            saved = ai_server.save_doubt_capture('doubt_test_01', TINY_PNG_URL)
            assert saved['id'] == 'doubt_test_01'
            assert saved['url'] == '/api/doubts/capture/doubt_test_01.png'
            assert saved['path'] == 'server/data/doubt_captures/doubt_test_01.png'
            assert saved['bytes'] == len(TINY_PNG)

            raw, ctype = ai_server.read_doubt_capture('doubt_test_01')
            assert raw == TINY_PNG
            assert ctype == 'image/png'

            # 2) 非法 ID / 路径穿越必须拒绝
            for bad_id in ('../escape', 'a/b', 'x', 'bad id!', '..\\win'):
                try:
                    ai_server.save_doubt_capture(bad_id, TINY_PNG_URL)
                    raise AssertionError(f'should reject invalid id: {bad_id}')
                except ValueError:
                    pass

            # 3) 伪造非图片魔数必须拒绝
            fake_b64 = 'data:image/png;base64,' + base64.b64encode(b'not-a-real-png-file').decode('ascii')
            try:
                ai_server.save_doubt_capture('doubt_test_badmagic', fake_b64)
                raise AssertionError('should reject invalid PNG magic header')
            except ValueError:
                pass

            # 4) 删除清理
            assert ai_server.delete_doubt_capture('doubt_test_01') is True
            assert ai_server.delete_doubt_capture('doubt_test_01') is False
            raw2, _ = ai_server.read_doubt_capture('doubt_test_01')
            assert raw2 is None
        finally:
            ai_server.DATA_DIR = orig_data_dir
    print('  PASS: ai_server 批注截图存盘、防路径穿越、魔数校验与删除清理')


def test_snapshot_analyzer_pending_doubts():
    with tempfile.TemporaryDirectory() as tmpdir:
        snap_path = Path(tmpdir) / 'snap.json'
        snap = {
            '_exportedAt': '2026-11-24T21:00:00Z',
            'payload': {
                'contentLearning': {'contexts': {}},
                'subjectLearning': {},
                'attempts': [],
                'mistakeAttributions': {},
                'questionPrompts': {},
                'studyDoubts': [
                    {
                        'id': 'doubt_phy_1',
                        'subject': 'physics',
                        'kid': 'PHY-MECH-0001',
                        'round': 1,
                        'kind': 'region',
                        'quote': '剪断细绳瞬间加速度满足 \\(a = F/m\\)',
                        'note': '这一步推导跳太快，建议补一张受力对比图',
                        'sectionTitle': '二、牛顿第二定律瞬时性',
                        'questionId': 'PHY-MECH-0001-P02',
                        'capturePath': 'server/data/doubt_captures/doubt_phy_1.png',
                        'createdAt': '2026-11-24T20:30:00Z',
                        'resolvedAt': '',
                    },
                    {
                        'id': 'doubt_done_2',
                        'subject': 'english',
                        'kid': 'GRAM-0001',
                        'round': 1,
                        'kind': 'selection',
                        'quote': '已解决的历史疑惑',
                        'note': '',
                        'createdAt': '2026-11-20T10:00:00Z',
                        'resolvedAt': '2026-11-21T10:00:00Z',
                    },
                ],
            },
        }
        snap_path.write_text(json.dumps(snap, ensure_ascii=False), encoding='utf-8')
        report = analyzer.analyze(snap_path, datetime.date(2026, 11, 24), 2)
        assert report['ok'] is True
        pending = report.get('pending_doubts') or []
        assert len(pending) == 1, f'expected 1 pending doubt, got {len(pending)}'
        assert pending[0]['kid'] == 'PHY-MECH-0001'
        assert pending[0]['question_id'] == 'PHY-MECH-0001-P02'
        assert pending[0]['capture_path'] == 'server/data/doubt_captures/doubt_phy_1.png'

        md = analyzer.render_markdown(report)
        assert '待处理疑惑与课程改课批注清单' in md
        assert '这一步推导跳太快，建议补一张受力对比图' in md
        assert 'server/data/doubt_captures/doubt_phy_1.png' in md
        assert '已解决的历史疑惑' not in md
    print('  PASS: analyze_study_snapshot 正确汇总待处理疑惑批注与截图路径清单')


if __name__ == '__main__':
    print('Running doubt capture & snapshot analyzer backend checks...')
    test_doubt_capture_storage()
    test_snapshot_analyzer_pending_doubts()
    print('\nALL doubt_capture_backend checks PASSED.')
