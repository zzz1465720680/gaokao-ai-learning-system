#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
challenger1_mutation_stress.py — Challenger 1: Adversarial Mutation & Oracle Verification.

Verifies that the schema validator and challenger test harness reliably REJECT
corrupted, degraded, or boundary-violating lessons across all stress dimensions.
"""

import copy
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / 'tools'))

import check_lessons
from tests.challenger1_schema_stress import run_stress_test

def test_mutations():
    print("=" * 80)
    print("CHALLENGER 1: ADVERSARIAL MUTATION & ORACLE STRESS-TEST")
    print("=" * 80)

    sources = check_lessons.load_authority_sources(ROOT)
    sample_file = ROOT / 'content/lessons/chemistry/CHEM-BASE-0001.json'
    base_lesson = json.loads(sample_file.read_text(encoding='utf-8'))

    mutations = [
        # (name, mutator_fn, expected_substring)
        (
            "Missing required top-level key 'positioning'",
            lambda d: d.pop('positioning', None),
            "缺少顶层必填字段: positioning"
        ),
        (
            "Missing required top-level key 'practice_guides'",
            lambda d: d.pop('practice_guides', None),
            "缺少顶层必填字段: practice_guides"
        ),
        (
            "Unexpected top-level key injected ('rogue_metadata')",
            lambda d: d.update({'rogue_metadata': 'unauthorized'}),
            "存在未定义的顶层字段"
        ),
        (
            "Section body too short (< 150 words)",
            lambda d: d['sections'][0].update({'body': '这是一个很短的段落，明显没有讲透底层机理。'}),
            "过短（至少 150 字"
        ),
        (
            "Section title with prohibited numbering ('1. 概念引入')",
            lambda d: d['sections'][0].update({'title': '1. 概念引入'}),
            "禁止自带编号"
        ),
        (
            "Examples count = 1 (violates count == 2)",
            lambda d: d.update({'examples': d['examples'][:1]}),
            "examples 必须是长度恰好为 2 的数组"
        ),
        (
            "Examples count = 3 (violates count == 2)",
            lambda d: d['examples'].append(copy.deepcopy(d['examples'][0])),
            "examples 必须是长度恰好为 2 的数组"
        ),
        (
            "Generic step title in example ('步骤 1')",
            lambda d: d['examples'][0]['steps'][0].update({'title': '步骤 1'}),
            "必须写具体动作"
        ),
        (
            "Pitfalls count = 1 (violates 2..5)",
            lambda d: d.update({'pitfalls': ['单一陷阱']}),
            "pitfalls 必须是长度为 2–5 的字符串数组"
        ),
        (
            "Pitfalls count = 6 (violates 2..5)",
            lambda d: d.update({'pitfalls': ['陷阱1', '陷阱2', '陷阱3', '陷阱4', '陷阱5', '陷阱6']}),
            "pitfalls 必须是长度为 2–5 的字符串数组"
        ),
        (
            "Summary count = 2 (violates 3..5)",
            lambda d: d.update({'summary': ['总结1', '总结2']}),
            "summary 必须是长度为 3–5 的字符串数组"
        ),
        (
            "Summary count = 6 (violates 3..5)",
            lambda d: d.update({'summary': ['条目1', '条目2', '条目3', '条目4', '条目5', '条目6']}),
            "summary 必须是长度为 3–5 的字符串数组"
        ),
        (
            "Practice guides count mismatch (practice has 2, guides has 1)",
            lambda d: d.update({'practice_guides': d['practice_guides'][:1]}),
            "practice_guides 的 question_id 列表必须与 practice 完全一致"
        ),
        (
            "Practice guides reversed question_id order",
            lambda d: d.update({'practice_guides': list(reversed(d['practice_guides']))}),
            "practice_guides 的 question_id 列表必须与 practice 完全一致"
        ),
        (
            "Empty mistake in practice guide",
            lambda d: d['practice_guides'][0].update({'mistake': '   '}),
            "mistake 必须是非空字符串"
        ),
        (
            "Generic step title in practice guide ('前提与模型')",
            lambda d: d['practice_guides'][0]['steps'][0].update({'title': '前提与模型'}),
            "必须写具体动作"
        ),
        (
            "meta.human_reviewed set to True without human review signoff",
            lambda d: d['meta'].update({'human_reviewed': True}),
            "meta.human_reviewed 在未经人工审校前必须为 false"
        ),
        (
            "Duplicate question IDs in practice",
            lambda d: d.update({'practice': [d['practice'][0], d['practice'][0]]}),
            "practice 中存在重复的题目 ID"
        ),
        (
            "Unclosed KaTeX formula delimiter in intro",
            lambda d: d.update({'intro': d['intro'] + ' 这是一个未闭合公式 $x + y'}),
            "未闭合的公式定界符"
        ),
    ]

    passed_mutations = 0
    total_mutations = len(mutations)

    for idx, (m_name, m_func, expected_err) in enumerate(mutations, 1):
        mutated = copy.deepcopy(base_lesson)
        m_func(mutated)
        errs, _ = check_lessons.check_lesson_dict(mutated, sources=sources)
        matched = any(expected_err in e for e in errs)
        if matched:
            passed_mutations += 1
            print(f"[{idx:02d}/{total_mutations}] PASS: Mutation '{m_name}' correctly rejected.")
        else:
            print(f"[{idx:02d}/{total_mutations}] FAIL: Mutation '{m_name}' NOT rejected as expected! (Errors: {errs})")

    print("-" * 80)
    print(f"Adversarial mutation test: {passed_mutations}/{total_mutations} mutations caught.")
    print("=" * 80)

    if passed_mutations != total_mutations:
        sys.exit(1)
    else:
        print("ALL ADVERSARIAL MUTATIONS SUCCESSFULLY DETECTED AND REJECTED.")
        sys.exit(0)

if __name__ == '__main__':
    test_mutations()
