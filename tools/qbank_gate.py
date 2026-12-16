#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/qbank_gate.py — 五科真题库与原卷入库「一步到位」门禁闭环。

对应技能 `.agents/skills/question-bank-intake/SKILL.md` 与 `docs/29-题库扩展操作手册.md` §7。
一条命令串行跑完全部 5 道真题与题库门禁（任一步失败立即退出码 1）：
  1. raw_papers.py --check --check-index   （原卷 manifest、文件 sha256、防重复、index.json 同步）
  2. check_question_bank.py                （字段、原卷溯源、防伪真题、好题规范、配图命名、知识点 >=2 题不变量）
  3. audit_question_sources.py --strict    （逐题回溯原文，0 mismatch / 0 duplicate / 0 qnum_not_found / 0 no_raw_paper）
  4. build_question_bank.py --check-only   （构建器 Schema 与输出预检）
  5. js/data/questionBank.js 保护校验      （确认英语单科题库未被覆写或篡改）

公开版不包含完整原卷。显式使用 --public 只运行公开检查，原卷索引和逐题原文必须显示「未核对」。
默认命令仍要求完整的原卷材料，不会自动退回公开模式。

用法：
    python -X utf8 tools/qbank_gate.py --public   # 公开仓结构、构建、课包
    python -X utf8 tools/qbank_gate.py
    python -X utf8 tools/qbank_gate.py --subject physics   # 调试快车道：题库校验与审计只跑该学科
"""

import argparse
import hashlib
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PY = sys.executable
EN_QBANK = os.path.join(ROOT, 'js', 'data', 'questionBank.js')

SUBJECTS = ['physics', 'chemistry', 'biology', 'math', 'english']


def build_steps(subject=None, public=False):
    scope = ['--subject', subject] if subject else []
    if public:
        return [
            ('公开题库结构、来源字段、配图、公式与题量', ['tools/check_question_bank.py', '--public-schema'] + scope),
            ('五科题库构建预检', ['tools/build_question_bank.py', '--check-only']),
            ('按课离线分包一致性', ['tools/build_study_packs.py', '--check']),
        ]
    return [
        ('原卷校验与索引同步', ['tools/raw_papers.py', '--check', '--check-index']),
        ('题库强校验（溯源+好题+不变量）', ['tools/check_question_bank.py', '--require-provenance'] + scope),
        ('原文逐题回溯审计（strict）', ['tools/audit_question_sources.py', '--strict'] + scope),
        ('五科题库构建预检', ['tools/build_question_bank.py', '--check-only']),
    ]


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for blk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(blk)
    return h.hexdigest()


def main():
    parser = argparse.ArgumentParser(description='五科真题库入库一键门禁')
    parser.add_argument('--subject', choices=SUBJECTS,
                        help='调试快车道：题库强校验与来源审计只跑指定学科（原卷校验与构建预检仍全量）；收口必须跑全量')
    parser.add_argument('--public', action='store_true', help='仅公开资料自检（原卷及逐题回溯未核对）')
    args = parser.parse_args()
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    before_sha = sha256(EN_QBANK) if os.path.isfile(EN_QBANK) else None
    print('=' * 72)
    mode = '公开资料自检' if args.public else '完整原卷验收'
    print('五科真题库 · %s (tools/qbank_gate.py)' % mode)
    if args.public:
        print('原卷索引、文件哈希及逐题原文回溯：未核对。公开检查不能代替完整原卷验收。')
    if args.subject:
        print('⚠️  学科快车道：%s（收口请跑不带 --subject 的全量门禁）' % args.subject)
    print('=' * 72)
    steps = build_steps(args.subject, public=args.public)
    failed = False
    for idx, (title, cmd) in enumerate(steps, 1):
        print('\n[%d/%d] %s: python -X utf8 %s' % (idx, len(steps) + 1, title, ' '.join(cmd)))
        print('-' * 72)
        r = subprocess.run([PY, '-X', 'utf8'] + cmd, cwd=ROOT)
        if r.returncode != 0:
            print('\n❌ 门禁失败于步骤 [%d] %s（退出码 %d）' % (idx, title, r.returncode))
            if not args.public:
                return 1
            failed = True
    after_sha = sha256(EN_QBANK) if os.path.isfile(EN_QBANK) else None
    print('\n[%d/%d] 英语单科题库隔离保护 (js/data/questionBank.js)' % (len(steps) + 1, len(steps) + 1))
    print('-' * 72)
    if before_sha != after_sha or not after_sha:
        print('❌ js/data/questionBank.js 缺失或哈希发生变化！')
        return 1
    print('✅ js/data/questionBank.js 未被触碰（sha256=%s…）' % after_sha[:16])
    print('\n' + '=' * 72)
    if args.public:
        print('❌ 公开资料自检未通过。' if failed else '✅ 公开资料自检通过。')
        print('原卷索引、文件哈希及逐题原文回溯：未核对。')
        return 1 if failed else 0
    print('✅ 真题入库一键门禁全部通过！')
    return 0


if __name__ == '__main__':
    sys.exit(main())
