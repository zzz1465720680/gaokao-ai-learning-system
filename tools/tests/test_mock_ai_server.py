#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
test_mock_ai_server.py — 验证本地 AI 服务的 response_format 支持与 mock_ai_server 判题分支。
"""
import io
import json
import unittest
import urllib.error
import urllib.parse
from http.server import HTTPServer
from unittest.mock import patch, MagicMock

import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

import server.ai_server as ai_server
import server.mock_ai_server as mock_server


class TestAiServerProxy(unittest.TestCase):
    def test_compatibility_adjustment_removes_response_format(self):
        body = {'model': 'test', 'response_format': {'type': 'json_object'}}
        note = ai_server.compatibility_adjustment(body, 400, 'unsupported parameter: response_format')
        self.assertIn('response_format', note)
        self.assertNotIn('response_format', body)

    def test_generate_rejects_non_dict_response_format(self):
        handler = ai_server.Handler
        inst = MagicMock(spec=handler)
        inst._send = MagicMock()
        inst.headers = {'Origin': 'http://127.0.0.1:8899'}

        # response_format 不是字典
        ai_server.Handler._generate(inst, {
            'messages': [{'role': 'user', 'content': 'test'}],
            'response_format': 'invalid_string'
        })
        inst._send.assert_called_once()
        args, kwargs = inst._send.call_args
        self.assertEqual(args[0], 400)
        self.assertIn('response_format 必须是字典对象', args[1]['error']['message'])


class TestMockAiServerGrading(unittest.TestCase):
    def _call_mock_do_post(self, body_data, model='mock-ok', auth_key='mock-key'):
        inst = MagicMock(spec=mock_server.Handler)
        inst.path = '/v1/chat/completions'
        inst.headers = {
            'Authorization': f'Bearer {auth_key}',
            'Content-Length': str(len(body_data))
        }
        inst.rfile = io.BytesIO(body_data)
        sent = {}
        def mock_send(code, payload):
            sent['code'] = code
            sent['payload'] = payload
        inst._send = mock_send

        mock_server.Handler.do_POST(inst)
        return sent

    def test_mock_grading_intelligent_correct(self):
        payload = {
            'model': 'mock-ok',
            'messages': [
                {'role': 'system', 'content': '你是一名面向中国高考的资深高考阅卷组长。'},
                {'role': 'user', 'content': '【学科】：物理\n【题型】：填空题\n【题干】：求加速度。\n【标准答案】：2 m/s²\n【学生作答】：2 m/s²'}
            ],
            'response_format': {'type': 'json_object'}
        }
        res = self._call_mock_do_post(json.dumps(payload).encode('utf-8'))
        self.assertEqual(res['code'], 200)
        content = res['payload']['choices'][0]['message']['content']
        data = json.loads(content)
        self.assertEqual(data['correct'], True)
        self.assertIn('thought', data)
        self.assertIn('solution', data)
        self.assertEqual(data['standard_answer'], '2 m/s²')

    def test_mock_grading_intelligent_wrong(self):
        payload = {
            'model': 'mock-ok',
            'messages': [
                {'role': 'system', 'content': '你是一名面向中国高考的资深高考阅卷组长。'},
                {'role': 'user', 'content': '【学科】：物理\n【题型】：简答题\n【题干】：平衡摩擦力判据。\n【标准答案】：轻推后拖着纸带匀速运动\n【学生作答】：挂上钩码后加速下滑'}
            ],
            'response_format': {'type': 'json_object'}
        }
        res = self._call_mock_do_post(json.dumps(payload).encode('utf-8'))
        self.assertEqual(res['code'], 200)
        content = res['payload']['choices'][0]['message']['content']
        data = json.loads(content)
        self.assertEqual(data['correct'], False)
        self.assertIn('thought', data)
        self.assertIn('solution', data)

    def test_mock_grading_model_override_wrong(self):
        payload = {
            'model': 'mock-grade-wrong',
            'messages': [
                {'role': 'system', 'content': '资深高考阅卷组长与教学诊断专家'},
                {'role': 'user', 'content': '【学生作答】：答案'}
            ]
        }
        res = self._call_mock_do_post(json.dumps(payload).encode('utf-8'), model='mock-grade-wrong')
        self.assertEqual(res['code'], 200)
        content = res['payload']['choices'][0]['message']['content']
        data = json.loads(content)
        self.assertEqual(data['correct'], False)

    def test_mock_grading_model_override_correct(self):
        payload = {
            'model': 'mock-grade-correct',
            'messages': [
                {'role': 'system', 'content': '资深高考阅卷组长与教学诊断专家'},
                {'role': 'user', 'content': '【学生作答】：答案'}
            ]
        }
        res = self._call_mock_do_post(json.dumps(payload).encode('utf-8'), model='mock-grade-correct')
        self.assertEqual(res['code'], 200)
        content = res['payload']['choices'][0]['message']['content']
        data = json.loads(content)
        self.assertEqual(data['correct'], True)

    def test_mock_grading_fault_injection_bad_json(self):
        payload = {
            'model': 'mock-bad-json',
            'messages': [
                {'role': 'system', 'content': '资深高考阅卷组长与教学诊断专家'},
                {'role': 'user', 'content': '【学生作答】：答案'}
            ]
        }
        res = self._call_mock_do_post(json.dumps(payload).encode('utf-8'), model='mock-bad-json')
        self.assertEqual(res['code'], 200)
        content = res['payload']['choices'][0]['message']['content']
        with self.assertRaises(json.JSONDecodeError):
            json.loads(content)

    def test_mock_grading_fault_injection_missing_task(self):
        payload = {
            'model': 'mock-missing-task',
            'messages': [
                {'role': 'system', 'content': '资深高考阅卷组长与教学诊断专家'},
                {'role': 'user', 'content': '【学生作答】：答案'}
            ]
        }
        res = self._call_mock_do_post(json.dumps(payload).encode('utf-8'), model='mock-missing-task')
        self.assertEqual(res['code'], 200)
        content = res['payload']['choices'][0]['message']['content']
        data = json.loads(content)
        self.assertNotIn('correct', data)


if __name__ == '__main__':
    unittest.main()
