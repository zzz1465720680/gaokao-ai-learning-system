#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/repo_facts.py — 仓库「易变统计数字」的唯一事实源（Single Source of Facts）。

文档里凡是会随磁盘变化的规模数字（课数、题数、原卷数、冻结目录文件数……），
一律由本模块从磁盘现算，文档只通过锚点引用，禁止手写：

    行内锚点：<!--fact:lessons.total-->88<!--/fact-->
    区块锚点：<!--facts:paper_stats--> ……自动生成的表格…… <!--/facts:paper_stats-->

锚点内容由 `python -X utf8 tools/check_repo_hygiene.py --sync-facts` 自动重写；
不带 --sync-facts 时只比对，不一致即报错（见 docs/README.md「文档自治与完工门禁」）。

新增一个事实：在下面 compute_facts() 里加一行「键 → 现算值」即可，不要在文档里另写常量。
纯标准库，零外部依赖。

用法：
    python -X utf8 tools/repo_facts.py            # 打印全部事实（键 = 值）
    python -X utf8 tools/repo_facts.py --json     # 输出 JSON
    python -X utf8 tools/repo_facts.py --block paper_stats   # 预览某个区块
"""

import argparse
import glob
import json
import os
import re
import sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SUBJECTS = ('english', 'math', 'physics', 'chemistry', 'biology', 'chinese')
SUBJECT_CN = {'english': '英语', 'math': '数学', 'physics': '物理', 'chemistry': '化学', 'biology': '生物', 'chinese': '语文'}

# 历史冻结基线常量（science-base-migration.cjs 永不改动的 680 课归档快照）
SCIENCE_FROZEN_BASELINE = 680

FROZEN_DIRS = ('reviews', 'collaboration', 'curriculum', 'recovery', 'content', 'review', 'subjects', 'teamwork')


def _p(*parts):
    return os.path.join(ROOT, *parts)


def _read(rel):
    with open(_p(rel), encoding='utf-8') as f:
        return f.read()


def _load_window_json(rel):
    """读取 `window.X = {...};` 形式的生成物。"""
    text = _read(rel)
    body = re.split(r'window\.\w+\s*=\s*', text, maxsplit=1)[1]
    return json.loads(body.strip().rstrip(';'))


def _load_assign_json(rel):
    text = _read(rel)
    return json.loads(re.search(r'=\s*(\{.*\});', text, re.S).group(1))


def _questions_of(path):
    with open(path, encoding='utf-8') as f:
        data = json.load(f)
    if isinstance(data, list):
        return data
    qs = data.get('questions', [])
    return qs if isinstance(qs, list) else []


def _count_files(rel_dir):
    n = 0
    for _root, _dirs, files in os.walk(_p(rel_dir)):
        n += len(files)
    return n


# ---------------------------------------------------------------------------
# 事实计算
# ---------------------------------------------------------------------------
def lesson_facts():
    facts = {}
    total = questions = retest = reviewed = 0
    for sid in SUBJECTS:
        files = sorted(glob.glob(_p('content', 'lessons', sid, '*.json')))
        facts['lessons.%s' % sid] = len(files)
        total += len(files)
        for f in files:
            with open(f, encoding='utf-8') as fh:
                data = json.load(fh)
            questions += len(data.get('questions') or [])
            retest += len(data.get('retest') or [])
            if (data.get('meta') or {}).get('human_reviewed') is True:
                reviewed += 1
    facts['lessons.total'] = total
    facts['lessons.questions'] = questions
    facts['lessons.retest'] = retest
    facts['lessons.human_reviewed'] = reviewed
    return facts


def raw_paper_manifests():
    out = []
    for m in sorted(glob.glob(_p('content', 'raw_papers', '*', '*', 'manifest.json'))):
        with open(m, encoding='utf-8') as f:
            out.append(json.load(f))
    return out


def qbank_items():
    items = []
    for f in sorted(glob.glob(_p('content', 'question_bank', '*', '*.json'))):
        for q in _questions_of(f):
            if isinstance(q, dict):
                items.append(q)
    return items


def qbank_facts(with_audit=True):
    facts = {}
    files = glob.glob(_p('content', 'question_bank', '*', '*.json'))
    items = qbank_items()
    facts['qbank.modules'] = len(files)
    facts['qbank.total'] = len(items)
    facts['qbank.sourced'] = sum(1 for q in items if q.get('origin') == 'sourced')
    facts['qbank.original'] = sum(1 for q in items if q.get('origin') == 'original')
    facts['qbank.figures'] = sum(len(q.get('figures') or []) for q in items)
    archived = 0
    for f in glob.glob(_p('content', '_archive', 'question_bank_pools', '**', '*.json'), recursive=True):
        try:
            archived += len(_questions_of(f))
        except (ValueError, OSError):
            pass
    facts['qbank.archived_ai'] = archived
    facts['raw_papers.total'] = len(raw_paper_manifests())
    if with_audit:
        sys.path.insert(0, os.path.join(ROOT, 'tools'))
        try:
            import audit_question_sources as aqs  # noqa: E402
            import contextlib
            import io
            with contextlib.redirect_stdout(io.StringIO()):
                counter = aqs.summarize(aqs.audit(list(aqs.SUBJECTS)))
            facts['qbank.audit_verbatim'] = counter.get('verbatim', 0)
            facts['qbank.audit_paraphrased'] = counter.get('paraphrased', 0)
            facts['qbank.audit_mismatch'] = counter.get('mismatch', 0)
        finally:
            sys.path.pop(0)
    return facts


def legacy_facts():
    facts = {}
    total = 0
    for sid in ('math', 'physics', 'chemistry', 'biology'):
        n = len(_load_assign_json('js/data/%s.js' % sid)['cards'])
        facts['legacy.%s' % sid] = n
        total += n
    facts['legacy.science_total'] = total
    kb = _load_window_json('js/data/knowledgeBase.js')
    facts['legacy.english_kps'] = len(kb['entries'])
    facts['legacy.all_total'] = total + facts['legacy.english_kps']
    facts['legacy.english_guides'] = len(_load_window_json('js/data/teachingGuides.js')['guides'])
    facts['legacy.english_qbank'] = len(_load_window_json('js/data/questionBank.js')['questions'])
    mig = _read('tools/tests/science-base-migration.cjs')
    block = mig[mig.index('const KNOWN_REVISIONS = {'):]
    block = block[:block.index('};')]
    revisions = len(re.findall(r"^\s*'[A-Z]+-[A-Z]+-\d{4}'\s*:", block, re.M))
    facts['legacy.science_baseline'] = SCIENCE_FROZEN_BASELINE
    facts['legacy.science_incremental'] = total - SCIENCE_FROZEN_BASELINE
    facts['legacy.science_revisions'] = revisions
    facts['legacy.science_identical'] = SCIENCE_FROZEN_BASELINE - revisions
    return facts


def frontend_facts():
    html = _read('index.html')
    return {
        'frontend.scripts': len(re.findall(r'<script[^>]+src=', html)),
        'frontend.stylesheets': len(re.findall(r'<link[^>]+stylesheet', html)),
        'frontend.css_files': len(glob.glob(_p('css', '*.css'))),
    }


def frozen_facts():
    return {'frozen.%s' % d: _count_files(os.path.join('docs', d)) for d in FROZEN_DIRS}


def compute_facts(with_audit=True):
    facts = {}
    facts.update(lesson_facts())
    facts.update(qbank_facts(with_audit=with_audit))
    facts.update(legacy_facts())
    facts.update(frontend_facts())
    facts.update(frozen_facts())
    return facts


# ---------------------------------------------------------------------------
# 区块（多行自动生成内容）
# ---------------------------------------------------------------------------
def block_paper_stats():
    """docs/28 §5：按原卷统计题库入库数、配图数与 verbatim=false 数（全部现算）。"""
    per = defaultdict(Counter)
    for q in qbank_items():
        pid = q.get('raw_paper_id')
        if q.get('origin') != 'sourced' or not pid:
            continue
        per[pid]['questions'] += 1
        per[pid]['figures'] += len(q.get('figures') or [])
        if q.get('verbatim') is False:
            per[pid]['not_verbatim'] += 1
        per[pid]['ans_' + str(q.get('answer_source'))] += 1
    rows = []
    for m in raw_paper_manifests():
        pid = m.get('paper_id')
        c = per.get(pid, Counter())
        rows.append((SUBJECTS.index(m.get('subject')) if m.get('subject') in SUBJECTS else 9,
                     -(m.get('year') or 0), pid, m, c))
    rows.sort()
    lines = [
        '| paper_id | 学科 | 年份 | 题库入库 | 配图 | verbatim=false | 答案来源（official/unofficial/ai_solved） |',
        '|---|---|---:|---:|---:|---:|---|',
    ]
    tq = tf = 0
    for _s, _y, pid, m, c in rows:
        tq += c['questions']
        tf += c['figures']
        lines.append('| `%s` | %s | %s | %d | %d | %d | %d / %d / %d |' % (
            pid, SUBJECT_CN.get(m.get('subject'), m.get('subject')), m.get('year'),
            c['questions'], c['figures'], c['not_verbatim'],
            c['ans_official'], c['ans_unofficial'], c['ans_ai_solved']))
    lines.append('| **合计** | — | — | **%d** | **%d** | — | — |' % (tq, tf))
    return '\n'.join(lines)


def block_lessons_by_subject():
    f = lesson_facts()
    lines = ['| 学科 | 新课（content/lessons） |', '|---|---:|']
    for sid in SUBJECTS:
        lines.append('| %s | %d |' % (SUBJECT_CN[sid], f['lessons.%s' % sid]))
    lines.append('| **合计** | **%d** |' % f['lessons.total'])
    return '\n'.join(lines)


BLOCKS = {
    'paper_stats': block_paper_stats,
    'lessons_by_subject': block_lessons_by_subject,
}


def main(argv=None):
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(description='仓库易变统计数字的唯一事实源')
    ap.add_argument('--json', action='store_true', help='输出 JSON')
    ap.add_argument('--block', choices=sorted(BLOCKS), help='预览某个自动生成区块')
    ap.add_argument('--no-audit', action='store_true', help='跳过来源审计统计（更快）')
    args = ap.parse_args(argv)
    if args.block:
        print(BLOCKS[args.block]())
        return 0
    facts = compute_facts(with_audit=not args.no_audit)
    if args.json:
        print(json.dumps(facts, ensure_ascii=False, indent=2, sort_keys=True))
    else:
        for k in sorted(facts):
            print('%-28s = %s' % (k, facts[k]))
    return 0


if __name__ == '__main__':
    sys.exit(main())
