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
    ('build_speech_output.py', '发言稿两情境自愿输出（独立数据，不改原题）', True),
    ('build_chinese_lessons.py', '语文轨 1 基础微课数据层', True),
    ('build_unified_lessons.py', 'P2 统一课程数据层（v3.1 校验 + 六科专题顺序）', True),
    ('build_review_briefs.py', '靶向复习讲义数据层（js/data/reviewBriefs.js）', True),
    ('build_mobile_catalog.py', '手机端只读伴侣轻量课程目录', True),
    ('build_question_bank.py', '五科独立真题库（js/data/questionBank5.js）', True),
    ('build_study_packs.py', '首屏课程索引和按课分包（保留题库及旧课）', True),
    ('build_chinese_data.py', '语文四大板块运行时数据层（跨学科阅读/逻辑/文言/潜台词）', True),
    ('build_extracurricular.py', '课外拓展微课书架与深度电子书数据层（js/data/extracurricularData.js）', True),
    ('check_repo_hygiene.py', '仓库卫生与文档事实锚点完工门禁', True),
]


def main():
    only = sys.argv[1:] or None
    known_names = {name for name, _, _ in STEPS}
    if only:
        unknown = [arg for arg in only if arg not in known_names]
        if unknown:
            print('错误：未知构建目标：%s' % ', '.join(unknown))
            print('可用目标：%s' % ', '.join(name for name, _, _ in STEPS))
            return 1
    print('=' * 70)
    print('高考英语 AI 学习系统 · 数据层一键重建')
    print('=' * 70)
    failed = []
    executed = 0
    skipped_optional = []
    child_env = dict(os.environ, PYTHONUTF8='1')
    for name, desc, required in STEPS:
        if only and name not in only:
            continue
        path = os.path.join(HERE, name)
        if not os.path.exists(path):
            if required:
                failed.append(name)
                print('\n!! 必需构建脚本缺失：%-22s %s' % (name, desc))
                break
            skipped_optional.append(name)
            print('\n[跳过] %-22s %s（可选脚本不存在）' % (name, desc))
            continue
        print('\n' + '-' * 70)
        print('[执行] %-22s %s' % (name, desc))
        print('-' * 70)
        executed += 1
        r = subprocess.run([PY, '-X', 'utf8', path], cwd=os.path.dirname(HERE), env=child_env)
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
    if executed == 0:
        print('错误：未执行任何构建步骤。')
        return 1
    if skipped_optional:
        print('注意：已跳过 %d 个可选缺失步骤：%s' % (len(skipped_optional), ', '.join(skipped_optional)))
    print('全部 %d 个步骤执行成功。' % executed)
    return 0


if __name__ == '__main__':
    sys.exit(main())
