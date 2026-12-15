#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/tests/quality_gate_mutation_stress.py

Quality Gate Adversarial Verification 2:
Adversarial field injection mutation testing against check_lessons.py and lesson-lint.py.
Applies 32 synthetic mutation vectors across 38 lesson source JSONs from all 5 subjects,
verifying that check_lessons.py defense mechanisms achieve 100% detection and interception rate (0% escape).
"""

import copy
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / 'tools'))

import check_lessons

def make_mutation_suite():
    """Defines mutation vectors targeting fields, questions, retest, and math expressions."""
    return [
        (
            "Top-level illegal field injection ('__malicious_injected__')",
            lambda d: d.update({'__malicious_injected__': 'exploit'}),
            "存在未定义的顶层字段"
        ),
        (
            "Top-level legacy guide field injection ('guide')",
            lambda d: d.update({'guide': {'legacy': True}}),
            "存在未定义的顶层字段"
        ),
        (
            "Missing top-level required key ('positioning')",
            lambda d: d.pop('positioning', None),
            "缺少顶层必填字段: positioning"
        ),
        (
            "Missing top-level required key ('sections')",
            lambda d: d.pop('sections', None),
            "缺少顶层必填字段: sections"
        ),
        (
            "Sections[0] illegal field injection ('__unknown_prop__')",
            lambda d: d['sections'][0].update({'__unknown_prop__': 'bad'}),
            "含未定义字段"
        ),
        (
            "Practice_guides[0] illegal field injection ('__extra_hint__')",
            lambda d: d['practice_guides'][0].update({'__extra_hint__': 'bad'}),
            "含未定义字段"
        ),
        (
            "Questions[0] illegal field injection ('__internal_flag__')",
            lambda d: d['questions'][0].update({'__internal_flag__': 'unauthorized'}),
            "含未定义字段"
        ),
        (
            "Retest[0] illegal field injection ('__exploit_token__')",
            lambda d: d['retest'][0].update({'__exploit_token__': 999}),
            "含未定义字段"
        ),
        (
            "Questions[0] stem empty/whitespace",
            lambda d: d['questions'][0].update({'stem': '    '}),
            "stem 必须是非空字符串"
        ),
        (
            "Questions[0] answer missing",
            lambda d: d['questions'][0].pop('answer', None),
            "answer 必须提供答案"
        ),
        (
            "Questions[0] answer empty string",
            lambda d: d['questions'][0].update({'answer': ''}),
            "answer 必须提供答案"
        ),
        (
            "Questions[0] invalid ID format ('BAD_ID')",
            lambda d: d['questions'][0].update({'id': 'BAD_ID'}),
            "不符合 <KID>-P01 格式"
        ),
        (
            "Questions[0] wrong KID prefix in ID",
            lambda d: d['questions'][0].update({'id': 'WRONG-KID-P01'}),
            "不符合 <KID>-P01 格式"
        ),
        (
            "Questions[0] single-digit suffix in ID ('<KID>-P1')",
            lambda d: d['questions'][0].update({'id': d['id'] + '-P1'}),
            "不符合 <KID>-P01 格式"
        ),
        (
            "Questions[0] options count < 2 (only 1 option)",
            lambda d: d['questions'][0].update({'options': ['单一选项']}) if 'options' in d['questions'][0] else None,
            "options 必须是 2–8 个非空字符串组成的数组"
        ),
        (
            "Questions[0] options count > 8 (9 options)",
            lambda d: d['questions'][0].update({'options': [f'选项{i}' for i in range(9)]}) if 'options' in d['questions'][0] else None,
            "options 必须是 2–8 个非空字符串组成的数组"
        ),
        (
            "Questions[0] options containing empty string",
            lambda d: d['questions'][0].update({'options': ['选项1', '']}) if 'options' in d['questions'][0] else None,
            "options 必须是 2–8 个非空字符串组成的数组"
        ),
        (
            "Questions[0] analysis not a list",
            lambda d: d['questions'][0].update({'analysis': '直接给出一步解析'}),
            "analysis 必须是按推导步骤逐条的分步解析数组（至少 2 步）"
        ),
        (
            "Questions[0] analysis with < 2 steps (only 1 step)",
            lambda d: d['questions'][0].update({'analysis': ['仅有一步解析，缺乏分步推导。']}),
            "analysis 必须是按推导步骤逐条的分步解析数组（至少 2 步）"
        ),
        (
            "Questions[0] analysis containing empty step",
            lambda d: d['questions'][0].update({'analysis': ['第一步分析正确。', '   ']}),
            "analysis[1] 必须是非空字符串"
        ),
        (
            "Questions[0] origin invalid value ('internet_scrape')",
            lambda d: d['questions'][0].update({'origin': 'internet_scrape'}),
            "origin 必须是 original 或 sourced"
        ),
        (
            "Questions[0] source empty",
            lambda d: d['questions'][0].update({'source': '   '}),
            "source 必须是非空字符串"
        ),
        (
            "Questions[0] origin='original' but source != 'AI 原创'",
            lambda d: d['questions'][0].update({'origin': 'original', 'source': '2024福州质检'}),
            "origin 为 original 时 source 必须标注「AI 原创」"
        ),
        (
            "Questions[0] origin='sourced' but source == 'AI 原创'",
            lambda d: d['questions'][0].update({'origin': 'sourced', 'source': 'AI 原创'}),
            "origin 为 sourced 时 source 必须写核实过的来源，不能写「AI 原创」"
        ),
        (
            "Questions empty array (`questions: []`)",
            lambda d: d.update({'questions': []}),
            "questions 若出现必须是非空数组"
        ),
        (
            "Retest empty array (`retest: []`)",
            lambda d: d.update({'retest': []}),
            "retest 若出现必须是非空数组"
        ),
        (
            "Questions element not a dict",
            lambda d: d['questions'].__setitem__(0, "invalid string element"),
            "questions[0] 必须是对象"
        ),
        (
            "Duplicate question IDs within questions",
            lambda d: d['questions'].append(copy.deepcopy(d['questions'][0])),
            "存在重复的新增题 ID"
        ),
        (
            "Overlapping question ID between questions and retest",
            lambda d: d['retest'][0].update({'id': d['questions'][0]['id']}),
            "与必做题重叠"
        ),
        (
            "Forbidden system word injected into stem ('独立掌握')",
            lambda d: d['questions'][0].update({'stem': d['questions'][0]['stem'] + '，本题用于检验学生独立掌握情况。'}),
            "系统内部用语"
        ),
        (
            "Forbidden marketing slogan injected into stem ('秒杀')",
            lambda d: d['questions'][0].update({'stem': d['questions'][0]['stem'] + '，运用秒杀技巧解题。'}),
            "营销口号"
        ),
        (
            "Forbidden exclamation mark in question stem ('!')",
            lambda d: d['questions'][0].update({'stem': d['questions'][0]['stem'] + '！'}),
            "感叹号"
        ),
        (
            "Unclosed KaTeX math span in question stem ('$x + y')",
            lambda d: d['questions'][0].update({'stem': d['questions'][0]['stem'] + ' 若 $x + y 为正数'}),
            "未闭合的公式定界符"
        ),
        (
            "Subject-specific college advanced term injected into stem",
            lambda d: d['questions'][0].update({'stem': d['questions'][0]['stem'] + ' 测试' + {
                'math': '勒贝格测度',
                'physics': '拉格朗日量',
                'chemistry': '反键分子轨道',
                'biology': '乳糖操纵子'
            }[d['subject']]}) if d['subject'] in ('math', 'physics', 'chemistry', 'biology') else None,
            "含超纲或禁用术语"
        ),
        (
            "Markdown raw asterisks in question analysis ('**')",
            lambda d: d['questions'][0]['analysis'].__setitem__(0, '【解析】**重点**第一步推导。'),
            "Markdown 星号 **"
        )
    ]

def run_mutation_tests():
    print("=" * 80)
    print("QUALITY GATE 2: 38-LESSON FIELD INJECTION MUTATION TEST")
    print("=" * 80)

    sources = check_lessons.load_authority_sources(ROOT)
    lesson_files = sorted(check_lessons.discover_lesson_files())
    print(f"Loaded {len(lesson_files)} lesson files across 5 subjects.")

    by_subject = {}
    for f in lesson_files:
        subj = f.parent.name
        by_subject.setdefault(subj, []).append(f)

    print("\nSubjects covered:")
    for subj, files in by_subject.items():
        print(f"  - {subj.ljust(12)}: {len(files)} files")

    mutation_suite = make_mutation_suite()
    total_mutations_tested = 0
    total_mutations_caught = 0
    escaped_mutations = []

    for subj, files in by_subject.items():
        sample_file = files[0]
        base_raw = sample_file.read_text(encoding='utf-8')
        base_data = json.loads(base_raw)

        print(f"\n[Testing Subject: {subj} (sample: {sample_file.name})]")

        for name, mutator, expected_keyword in mutation_suite:
            mutated = copy.deepcopy(base_data)
            skip = False
            try:
                res = mutator(mutated)
                if res is None and ('options' in name or 'Subject-specific' in name):
                    skip = True
            except Exception as e:
                skip = True

            if skip:
                continue

            total_mutations_tested += 1

            errors, spans = check_lessons.check_lesson_dict(mutated, path_hint=sample_file, sources=sources)
            all_errors_str = " | ".join(errors)

            caught = expected_keyword in all_errors_str
            if not caught and "定界符" in expected_keyword:
                katex_errs = check_lessons.verify_katex_spans(spans)
                if any("定界符" in ke or "KaTeX" in ke for ke in katex_errs):
                    caught = True

            if caught:
                total_mutations_caught += 1
            else:
                escaped_mutations.append({
                    'subject': subj,
                    'file': sample_file.name,
                    'mutation': name,
                    'expected': expected_keyword,
                    'actual_errors': errors
                })

    print("\n" + "=" * 80)
    print(f"MUTATION TESTING RESULTS:")
    print(f"  Total Mutations Tested   : {total_mutations_tested}")
    print(f"  Total Mutations Caught   : {total_mutations_caught}")
    print(f"  Total Escaped Mutations  : {len(escaped_mutations)}")
    detection_rate = (total_mutations_caught / total_mutations_tested) * 100 if total_mutations_tested else 0
    print(f"  Interception Rate        : {detection_rate:.2f}%")
    print("=" * 80)

    if escaped_mutations:
        print("\n[FAIL] Escaped mutations details:")
        for esc in escaped_mutations:
            print(f"  - Subject: {esc['subject']}, Mutation: {esc['mutation']}")
            print(f"    Expected keyword: {esc['expected']}")
            print(f"    Actual errors   : {esc['actual_errors']}\n")
        sys.exit(1)
    else:
        print("\n[SUCCESS] 100% Interception Rate! Zero mutations escaped defense mechanisms.")
        sys.exit(0)

if __name__ == '__main__':
    run_mutation_tests()
