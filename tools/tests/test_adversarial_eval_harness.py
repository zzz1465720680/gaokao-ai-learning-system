#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
test_adversarial_eval_harness.py
针对 tools/eval_ai_grading.py 及其 JSON 校验器与评测流程执行对抗性压测：
1. 校验器对抗性输入：畸形 JSON、Markdown 嵌套、空字段、类型混淆、布尔缺失
2. 评测样本数据集完整性与四象限覆盖度检验
3. 模拟异常网络响应（402 余额不足、500 崩溃、非 JSON 内容）时的自动降级与容错能力
"""

import sys
import os
import json
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))
from tools.eval_ai_grading import parse_and_validate_json, mock_grade_sample, compute_metrics, build_user_prompt

class TestAdversarialEvalHarness(unittest.TestCase):

    def test_parse_valid_json(self):
        valid = json.dumps({
            "correct": True,
            "thought": "诊断分析：步骤严密",
            "solution": "规范步骤解答",
            "standard_answer": "15 s"
        })
        ok, data, err = parse_and_validate_json(valid)
        self.assertTrue(ok)
        self.assertIsNotNone(data)
        self.assertEqual(data["correct"], True)
        self.assertEqual(err, "")

    def test_parse_markdown_wrapped_json(self):
        wrapped = "```json\n{\n  \"correct\": false,\n  \"thought\": \"有逻辑漏洞\",\n  \"solution\": \"标准解答\",\n  \"standard_answer\": \"20 m\"\n}\n```"
        ok, data, err = parse_and_validate_json(wrapped)
        self.assertTrue(ok)
        self.assertEqual(data["correct"], False)

    def test_adversarial_non_boolean_correct(self):
        cases = [
            '{"correct": "true", "thought": "t", "solution": "s", "standard_answer": "a"}',
            '{"correct": 1, "thought": "t", "solution": "s", "standard_answer": "a"}',
            '{"correct": null, "thought": "t", "solution": "s", "standard_answer": "a"}',
            '{"thought": "t", "solution": "s", "standard_answer": "a"}' # missing correct
        ]
        for c in cases:
            ok, data, err = parse_and_validate_json(c)
            self.assertFalse(ok, f"Should reject invalid correct field: {c}")
            self.assertIn("correct", err)

    def test_adversarial_empty_string_fields(self):
        cases = [
            '{"correct": true, "thought": "", "solution": "s", "standard_answer": "a"}',
            '{"correct": true, "thought": "   \\n  ", "solution": "s", "standard_answer": "a"}',
            '{"correct": true, "thought": "t", "solution": "", "standard_answer": "a"}',
            '{"correct": true, "thought": "t", "solution": "s", "standard_answer": "   "}'
        ]
        for c in cases:
            ok, data, err = parse_and_validate_json(c)
            self.assertFalse(ok, f"Should reject empty/whitespace field in: {c}")
            self.assertIn("非空字符串", err)

    def test_adversarial_malformed_json_and_payloads(self):
        malformed = [
            "",
            "   ",
            None,
            12345,
            "Internal Server Error 500",
            "<html><body>502 Bad Gateway</body></html>",
            '{"correct": true, "thought": "unclosed string...',
            '{"correct": true, "thought": "ok", "solution": "ok", "standard_answer": "ok",,,}',
            '[{"correct": true, "thought": "t", "solution": "s", "standard_answer": "a"}]' # array not dict
        ]
        for m in malformed:
            ok, data, err = parse_and_validate_json(m)
            self.assertFalse(ok, f"Should reject malformed payload: {m}")

    def test_benchmark_samples_quadrant_coverage(self):
        samples_path = os.path.join(os.path.dirname(__file__), '..', 'eval', 'grading_benchmark_samples.json')
        self.assertTrue(os.path.exists(samples_path), "Benchmark samples file must exist")
        with open(samples_path, 'r', encoding='utf-8') as f:
            samples = json.load(f)

        self.assertGreaterEqual(len(samples), 20, "At least 20 benchmark samples required")

        subjects = set(s['subject'] for s in samples)
        expected_subjects = {'physics', 'math', 'chemistry', 'biology', 'english'}
        self.assertEqual(subjects, expected_subjects, "All 5 subjects must be covered")

        quadrants = set(s['quadrant'] for s in samples)
        expected_quadrants = {'fully_correct', 'partially_correct', 'typical_error', 'boundary_format'}
        self.assertEqual(quadrants, expected_quadrants, "All 4 quadrants must be covered")

        # Every sample must have valid expected_correct boolean
        for s in samples:
            self.assertIsInstance(s['expected_correct'], bool, f"Sample {s.get('id')} expected_correct must be bool")
            self.assertTrue(s.get('stem'), f"Sample {s.get('id')} stem must be non-empty")
            self.assertTrue(s.get('standard_answer'), f"Sample {s.get('id')} standard_answer must be non-empty")

    def test_build_user_prompt_robustness(self):
        # 1. 缺失键场景（完全不含 student_answer 键）
        sample_missing = {
            'subject': 'physics'
        }
        prompt_missing = build_user_prompt(sample_missing)
        self.assertIn("【学生作答】：\n（学生未作答或留空）", prompt_missing)

        # 2. 空字符串场景
        sample_empty_str = {
            'subject': 'physics',
            'student_answer': '   '
        }
        prompt_empty_str = build_user_prompt(sample_empty_str)
        self.assertIn("【学生作答】：\n（学生未作答或留空）", prompt_empty_str)

        # 3. Rubric and analysis as list vs string
        sample_list = {
            'subject': 'physics',
            'rubric': ['点1', '点2'],
            'analysis': ['步1', '步2'],
            'student_answer': '作答内容'
        }
        prompt_list = build_user_prompt(sample_list)
        self.assertIn("1. 点1\n2. 点2", prompt_list)
        self.assertIn("步骤1：步1\n步骤2：步2", prompt_list)

    def test_metrics_computation_empty_and_normal(self):
        empty_metrics = compute_metrics([])
        self.assertEqual(empty_metrics, {})

        dummy_results = [
            {'compliant': True, 'accuracy_match': True, 'duration_ms': 100, 'tokens': 500, 'quadrant': 'fully_correct', 'subject': 'physics'},
            {'compliant': True, 'accuracy_match': False, 'duration_ms': 200, 'tokens': 600, 'quadrant': 'typical_error', 'subject': 'physics'},
            {'compliant': False, 'accuracy_match': False, 'duration_ms': 0, 'tokens': 0, 'quadrant': 'boundary_format', 'subject': 'math'}
        ]
        m = compute_metrics(dummy_results)
        self.assertEqual(m['total'], 3)
        self.assertAlmostEqual(m['compliant_rate'], 66.67, places=1)
        self.assertAlmostEqual(m['accuracy_rate'], 33.33, places=1)

if __name__ == '__main__':
    unittest.main()
