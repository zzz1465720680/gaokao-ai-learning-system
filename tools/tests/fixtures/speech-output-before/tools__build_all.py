# -*- coding: utf-8 -*-
"""
build_all.py — 一键重建全部数据层与报告（V5 §34 扩充循环的执行入口）

执行顺序（Audit → Gap → Batch → Quality Check → Integration → Coverage Audit）：
  1. build_plan.py       课程 / Daily Plan（未改动，仅校验）
  2. build_kb_topics.py  题库 TOPIC 编码表
  3. build_sources.py    Source Registry 数据层
  4. build_qb.py         题库构建 + 校验 + 生成 questionBank.js
  5. build_kb.py         知识库重建 + 补齐 V5 字段（读取题库反向索引）
  6. qb_check.py         题目质量检查与去重
  7. build_coverage.py   覆盖矩阵 + 优先级清单
  8. v5_audit.py         Current Content Audit

注意：build_kb.py 依赖 build_qb.py 的输出（question_ids），顺序不可颠倒。

用法：python tools/build_all.py
"""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PY = sys.executable

STEPS = [
    ('build_plan.py', '课程 / Daily Plan 校验与生成', False),
    ('build_qb_topics.py', '题库 TOPIC 编码表', True),
    ('build_sources.py', 'Source Registry 数据层', True),
    ('build_qb.py', '题库构建与校验', True),
    ('build_kb.py', '知识库重建 + V5 字段补齐', True),
    ('qb_check.py', '题目质量检查与去重', True),
    ('build_coverage.py', '覆盖矩阵与优先级清单', True),
    ('build_learning_materials.py', '首批原创试用材料', True),
    ('build_wordlist.py', '实际词表词义对象', True),
    ('build_task_contracts.py', '明确任务契约与缺口', True),
    ('v5_audit.py', 'Current Content Audit', True),
    ('build_course_content.py', '完整本地课程、原创题与离线音频（最后应用教学纠错）', True),
    ('build_physics.py', '物理课程、前置关系与原题上下文', True),
    ('build_sciences.py', '数学、化学、生物课程与知识联系', True),
    ('build_physics_checks.py', '物理独立检测与隔天变式（数值核验）', True),
]


def main():
    only = sys.argv[1:] or None
    print('=' * 70)
    print('高考英语 AI 学习系统 · 数据层一键重建')
    print('=' * 70)
    failed = []
    for name, desc, required in STEPS:
        if only and name not in only:
            continue
        path = os.path.join(HERE, name)
        if not os.path.exists(path):
            print('\n[跳过] %-22s %s（文件不存在）' % (name, desc))
            continue
        print('\n' + '-' * 70)
        print('[执行] %-22s %s' % (name, desc))
        print('-' * 70)
        r = subprocess.run([PY, path], cwd=os.path.dirname(HERE))
        if r.returncode != 0:
            failed.append(name)
            print('\n!! %s 执行失败（返回码 %d）' % (name, r.returncode))
            if required:
                print('   后续步骤依赖本步输出，已中止。')
                break
    print('\n' + '=' * 70)
    if failed:
        print('完成，但有失败步骤：%s' % ', '.join(failed))
        return 1
    print('全部步骤执行成功。')
    return 0


if __name__ == '__main__':
    sys.exit(main())
