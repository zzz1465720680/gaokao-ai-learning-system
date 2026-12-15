#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
tools/sync_transcript.py — 单遍录入：从题库 JSON 反向生成 transcript.txt 并自动计算题号锚点。

背景（docs/29 §4/§5）：
图片/扫描卷过去要求「transcript.txt 与题库条目使用同一份文本」，两处手工维护容易漂移
（2025 福建物理 Q11 转录错误曾连带弃掉可用答案），且 question_anchors 的行号要按
extracted.txt + transcript.txt 拼接后手算。本工具把方向反过来：

    题库 JSON（唯一手写文本） → transcript.txt（生成物） + question_anchors（自动计算）

审计强度不变：audit_question_sources.py 的 verbatim 本来就只证明「题库 == transcript」，
不证明「transcript == 原图」；原图抽查仍是人工责任。对题目块落在 extracted.txt（PDF/HTML
文字层）的卷，本工具不动其锚点——那才是与真实原文的比对，不能退化成自证。

安全口径：
- 默认 dry-run，只报告不写盘；--apply 才写 transcript.txt 与 manifest.json。
- 逐题模拟同步前后的审计判定；判定发生变化的卷默认跳过（保持事实锚点稳定），
  确需接受变化时加 --allow-verdict-change。
- transcript 中不在题库里的题号行（全角「N．」）视为额外内容，需 --force 才覆盖。

用法：
    python -X utf8 tools/sync_transcript.py --all                 # 全卷 dry-run 报告
    python -X utf8 tools/sync_transcript.py --paper 2024-fujian-gaokao-physics --apply
    python -X utf8 tools/sync_transcript.py --all --apply         # 批量应用（判定不变的卷）
"""

import argparse
import datetime
import glob
import hashlib
import json
import os
import re
import sys

import audit_question_sources as aud

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(ROOT, 'content', 'raw_papers')
QB_DIR = os.path.join(ROOT, 'content', 'question_bank')
SUBJECTS = aud.SUBJECTS
LETTERS = 'ABCDEFGH'
QNUM_LINE_RE = re.compile(r'^\d{1,2}．')


def load_bank_by_paper():
    """raw_paper_id -> [题目完整 dict]，保持题库文件顺序。"""
    by_paper = {}
    for subject in SUBJECTS:
        for path in sorted(glob.glob(os.path.join(QB_DIR, subject, '*.json'))):
            with open(path, encoding='utf-8') as f:
                data = json.load(f)
            questions = data.get('questions', data) if isinstance(data, dict) else data
            if not isinstance(questions, list):
                continue
            for q in questions:
                if q.get('origin') != 'sourced' or not q.get('raw_paper_id'):
                    continue
                by_paper.setdefault(q['raw_paper_id'], []).append(q)
    return by_paper


def qnum_of(q):
    m = re.match(r'\d+', str(q.get('source_question', '')))
    return int(m.group(0)) if m else None


def read_text(path):
    if not os.path.isfile(path):
        return None
    with open(path, encoding='utf-8') as f:
        return f.read()


def default_anchor_line(text, qnum):
    """复制 audit 的默认全文锚点扫描，返回题号首次出现的 1-based 行号。"""
    for m in re.finditer(r'(?<!\d)(\d{1,2})\s*[．.]', text):
        if int(m.group(1)) == qnum:
            return text[:m.start()].count('\n') + 1
    return None


def classify_questions(paper, questions, ext_text, tr_text, offset):
    """逐题判定题目块来源：transcript / extracted / missing。"""
    anchors = paper['question_anchors']
    section = paper['question_section']
    text = paper['text']
    kinds = {}
    for q in questions:
        n = qnum_of(q)
        key = str(n)
        if n is None:
            kinds[q['id']] = 'missing'
        elif key in anchors:
            max_end = max(e for _s, e in anchors[key])
            kinds[q['id']] = 'transcript' if max_end > offset else 'extracted'
        elif section:
            kinds[q['id']] = 'transcript' if section[0] > offset else 'extracted'
        else:
            line = default_anchor_line(text, n)
            if line is None:
                kinds[q['id']] = 'missing'
            else:
                kinds[q['id']] = 'transcript' if line > offset else 'extracted'
    return kinds


def first_transcript_line(paper, questions, kinds, offset, tr_text):
    """transcript 中第一个题目块所在的本地行号（用于保留前言）。"""
    candidates = []
    anchors = paper['question_anchors']
    section = paper['question_section']
    for q in questions:
        if kinds[q['id']] != 'transcript':
            continue
        n = qnum_of(q)
        key = str(n)
        if key in anchors:
            candidates.append(min(s for s, _e in anchors[key]) - offset)
        elif section and section[0] > offset:
            candidates.append(section[0] - offset)
        else:
            line = default_anchor_line(paper['text'], n)
            if line:
                candidates.append(line - offset)
    if candidates:
        return max(1, min(candidates))
    if tr_text:
        for idx, line in enumerate(tr_text.split('\n'), 1):
            if QNUM_LINE_RE.match(line):
                return idx
    return 1


def _strip_rendered_blocks(lines, rendered_qnums):
    """从 preamble/tail 中剔除已包含在本次渲染题号集合内的旧题块，防止重复追加与误报。"""
    out = []
    skipping = False
    for line in lines:
        m = re.match(r'^(?:###\s*第\s*(\d{1,2})\s*题|(\d{1,2})．)', line)
        if m:
            n = int(m.group(1) or m.group(2))
            if n in rendered_qnums:
                skipping = True
                continue
            skipping = False
        elif skipping and line.startswith('#'):
            skipping = False
        if not skipping:
            out.append(line)
    while out and not out[0].strip():
        out.pop(0)
    while out and not out[-1].strip():
        out.pop()
    return out


def render_transcript(preamble, tail, questions, offset):
    """渲染新 transcript，并返回 (文本, 题号 -> 全局锚点区间)。"""
    lines = list(preamble)
    if lines and lines[-1].strip():
        lines.append('')
    anchors = {}
    for q in questions:
        start = offset + len(lines) + 1
        sq = str(q.get('source_question', qnum_of(q)))
        stem = (q.get('stem') or '').rstrip('\n')
        lines.append('%s．%s' % (sq, stem.split('\n')[0]))
        lines.extend(stem.split('\n')[1:])
        for idx, opt in enumerate(q.get('options') or []):
            lines.append('%s．%s' % (LETTERS[idx], opt))
        end = offset + len(lines)
        anchors[str(qnum_of(q))] = [[start, end]]
        lines.append('')
    lines.extend(tail)
    return '\n'.join(lines) + '\n', anchors


def simulate_audit(papers, paper_id, new_text, new_section, new_anchors):
    """monkeypatch load_papers，在内存里跑同步后的审计，返回 id -> status。"""
    original = aud.load_papers
    modified = dict(papers)
    entry = dict(modified[paper_id])
    entry['text'] = new_text
    entry['norm'] = aud.norm(new_text)
    entry['question_section'] = new_section
    entry['question_anchors'] = new_anchors
    modified[paper_id] = entry
    aud.load_papers = lambda: modified
    try:
        results = aud.audit(SUBJECTS)
    finally:
        aud.load_papers = original
    return {r['id']: r['status'] for r in results}


def process_paper(paper_id, papers, bank_by_paper, args):
    """返回 (action, message)：action ∈ skip/ok/apply/blocked。"""
    paper = papers.get(paper_id)
    if not paper:
        return 'skip', '原卷未入库'
    questions = bank_by_paper.get(paper_id, [])
    if not questions:
        return 'skip', '题库无该卷条目'
    manifest = paper['manifest']
    paper_dir = None
    for path in glob.glob(os.path.join(RAW_DIR, '*', '*', 'manifest.json')):
        if os.path.basename(os.path.dirname(path)) == paper_id:
            paper_dir = os.path.dirname(path)
            break
    ext_text = read_text(os.path.join(paper_dir, 'extracted.txt'))
    tr_text = read_text(os.path.join(paper_dir, 'transcript.txt'))
    offset = ext_text.count('\n') + 1 if ext_text is not None else 0

    kinds = classify_questions(paper, questions, ext_text, tr_text, offset)
    tr_questions = [q for q in questions if kinds[q['id']] in ('transcript', 'missing')]
    if not tr_questions:
        return 'skip', '题目块全部落在 extracted.txt（真实原文比对），不动'
    tr_questions.sort(key=lambda q: (qnum_of(q) or 0, str(q.get('source_question'))))
    if len({str(qnum_of(q)) for q in tr_questions}) != len(tr_questions):
        return 'blocked', '存在同题号多条条目，先处理 duplicate_source'

    # 保留前言与尾部说明；检测不在题库里的题号行
    tr_lines = (tr_text or '').split('\n')
    first = first_transcript_line(paper, questions, kinds, offset, tr_text)
    preamble = tr_lines[:first - 1]
    last_end = 0
    for q in questions:
        if kinds[q['id']] != 'transcript':
            continue
        key = str(qnum_of(q))
        if key in paper['question_anchors']:
            last_end = max(last_end, max(e for _s, e in paper['question_anchors'][key]) - offset)
    tail = tr_lines[last_end:] if last_end else []
    # 渲染器已在每题后加分隔空行、结尾统一补一个换行；尾部两端空行须剥离，
    # 否则 split('\n') 的末尾空元素会随应用次数累积（幂等性）
    while tail and not tail[0].strip():
        tail.pop(0)
    while tail and not tail[-1].strip():
        tail.pop()
    rendered_qnums = {qnum_of(q) for q in tr_questions if qnum_of(q) is not None}
    preamble = _strip_rendered_blocks(preamble, rendered_qnums)
    tail = _strip_rendered_blocks(tail, rendered_qnums)
    extra = [l for l in preamble + tail if QNUM_LINE_RE.match(l)]
    if extra and not args.force:
        return 'blocked', 'transcript 含题库外的题号行 %d 行（--force 才覆盖）' % len(extra)

    new_tr, new_tr_anchors = render_transcript(preamble, tail, tr_questions, offset)
    # 合并锚点：extracted 区锚点原样保留
    merged = {}
    for q in questions:
        key = str(qnum_of(q))
        if kinds[q['id']] == 'extracted' and key in paper['question_anchors']:
            merged[key] = [list(r) for r in paper['question_anchors'][key]]
    merged.update(new_tr_anchors)
    # section 处理：所有题都有锚点则移除；否则仅保留指向 extracted 区的窗口
    anchorless = [q for q in questions if str(qnum_of(q)) not in merged]
    old_section = paper['question_section']
    if not anchorless or old_section is None:
        # 无锚点题走默认全文扫描；extracted 永远拼在 transcript 之前，首次命中不受重写影响
        new_section = None
    elif old_section[0] <= offset:
        new_section = list(old_section)
    else:
        return 'blocked', '仍有无锚点题目且 section 指向 transcript 区，同步会破坏其定位'

    new_text = (ext_text + '\n' if ext_text is not None else '') + new_tr + '\n'
    before = {r['id']: r['status'] for r in aud.audit(SUBJECTS)} if not args._before else args._before
    after = simulate_audit(papers, paper_id, new_text, new_section, merged)
    flips = [(q['id'], before.get(q['id']), after.get(q['id']))
             for q in questions if before.get(q['id']) != after.get(q['id'])]
    if flips and not args.allow_verdict_change:
        return 'blocked', '审计判定将变化 %d 题（%s），默认跳过；--allow-verdict-change 可接受' % (
            len(flips), '、'.join('%s:%s→%s' % f for f in flips[:3]))

    if not args.apply:
        return 'ok', '可应用：%d 题 transcript 区，锚点自动计算%s' % (
            len(tr_questions), '，section 将移除' if old_section and not new_section else '')

    tr_path = os.path.join(paper_dir, 'transcript.txt')
    with open(tr_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(new_tr)
    # manifest.files[] 登记了 transcript.txt 的哈希与大小，必须同步更新（不存在时自动追加）
    _upsert_transcript_file_entry(manifest, tr_path)
    extraction = manifest.setdefault('extraction', {})
    extraction['question_anchors'] = merged
    if new_section:
        extraction['question_section'] = new_section
    else:
        extraction.pop('question_section', None)
    extraction['transcript_generated'] = {
        'by': 'tools/sync_transcript.py',
        'date': datetime.date.today().isoformat(),
        'questions': len(tr_questions),
    }
    with open(os.path.join(paper_dir, 'manifest.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write('\n')
    return 'apply', '已写入 transcript.txt 与 manifest 锚点（%d 题）' % len(tr_questions)


def _upsert_transcript_file_entry(manifest, tr_path):
    """更新或追加 manifest['files'] 中的 transcript.txt 登记条目。"""
    tr_bytes = os.path.getsize(tr_path)
    with open(tr_path, 'rb') as f:
        tr_sha = hashlib.sha256(f.read()).hexdigest()
    files = manifest.setdefault('files', [])
    for item in files:
        if isinstance(item, dict) and item.get('path') == 'transcript.txt':
            item['sha256'] = tr_sha
            item['bytes'] = tr_bytes
            item.setdefault('role', 'transcript')
            item.setdefault('content_type', 'text/plain')
            return
    files.append({
        'path': 'transcript.txt',
        'role': 'transcript',
        'content_type': 'text/plain',
        'sha256': tr_sha,
        'bytes': tr_bytes,
    })


def _find_paper_dir(paper_id):
    for path in glob.glob(os.path.join(RAW_DIR, '*', '*', 'manifest.json')):
        if os.path.basename(os.path.dirname(path)) == paper_id:
            return os.path.dirname(path)
    return None


def simulate_audit_scaffold(papers, paper_id, subject, scaffold_questions, new_text, new_section, new_anchors):
    """只针对 scaffold.json 中的题目在内存里跑一次回溯审计。"""
    orig_load_papers = aud.load_papers
    orig_load_questions = aud.load_questions
    modified = dict(papers)
    entry = dict(modified[paper_id])
    entry['text'] = new_text
    entry['norm'] = aud.norm(new_text)
    entry['question_section'] = new_section
    entry['question_anchors'] = new_anchors
    modified[paper_id] = entry

    rows = [
        {
            'id': q.get('id'),
            'subject': q.get('subject') or subject,
            'file': 'scaffold:%s' % paper_id,
            'source': q.get('source', ''),
            'raw_paper_id': q.get('raw_paper_id') or paper_id,
            'source_question': q.get('source_question'),
            'stem': q.get('stem', ''),
            'options': q.get('options') or [],
        }
        for q in scaffold_questions if q.get('origin') == 'sourced'
    ]
    aud.load_papers = lambda: modified
    aud.load_questions = lambda _subjects: rows
    try:
        return aud.audit([subject])
    finally:
        aud.load_papers = orig_load_papers
        aud.load_questions = orig_load_questions


def sync_from_scaffold(paper_id, apply=False, force=False):
    """直接从原卷目录 scaffold.json 同步生成 transcript.txt 与 manifest 锚点（自动合并已入库同卷题，防止破坏性覆盖）。"""
    paper_dir = _find_paper_dir(paper_id)
    if not paper_dir:
        return 'blocked', '原卷未入库：%s' % paper_id, {}
    scaffold_path = os.path.join(paper_dir, 'scaffold.json')
    if not os.path.isfile(scaffold_path):
        return 'blocked', '缺少 scaffold.json：%s' % scaffold_path, {}
    with open(scaffold_path, encoding='utf-8') as f:
        payload = json.load(f)
    raw_qs = payload.get('questions', payload) if isinstance(payload, dict) else payload
    scaffold_questions = [{k: v for k, v in q.items() if not k.startswith('_')}
                          for q in (raw_qs or []) if isinstance(q, dict) and q.get('origin') == 'sourced']
    if not scaffold_questions:
        return 'skip', 'scaffold.json 无 origin=sourced 题目', {}

    # 合并本卷已在 content/question_bank/ 入库的题目，避免补录新题时把旧题从 transcript.txt 抹掉
    bank_by_paper = load_bank_by_paper()
    existing_qs = [q for q in bank_by_paper.get(paper_id, []) if q.get('origin') == 'sourced']
    scaffold_ids = {q.get('id') for q in scaffold_questions if q.get('id')}
    scaffold_qnums = {str(qnum_of(q)) for q in scaffold_questions if qnum_of(q) is not None}
    kept_existing = [
        eq for eq in existing_qs
        if eq.get('id') not in scaffold_ids and str(qnum_of(eq)) not in scaffold_qnums
    ]
    questions = kept_existing + scaffold_questions

    papers = aud.load_papers()
    paper = papers.get(paper_id)
    if not paper:
        return 'blocked', 'aud.load_papers 未加载到 %s' % paper_id, {}
    manifest = paper['manifest']
    subject = manifest['subject']
    ext_text = read_text(os.path.join(paper_dir, 'extracted.txt'))
    tr_text = read_text(os.path.join(paper_dir, 'transcript.txt'))
    offset = ext_text.count('\n') + 1 if ext_text is not None else 0

    kinds = classify_questions(paper, questions, ext_text, tr_text, offset)
    # 若存在 extracted.txt，仅对 extracted 无法达到 verbatim 的题（或已在 transcript 区的题）生成 transcript
    if ext_text is not None:
        ext_res = simulate_audit_scaffold(papers, paper_id, subject, questions,
                                          paper['text'], paper['question_section'], paper['question_anchors'])
        res_by_id = {r['id']: r['status'] for r in ext_res}
        for q in questions:
            if kinds[q['id']] == 'extracted' and res_by_id.get(q['id']) != 'verbatim':
                kinds[q['id']] = 'transcript'

    tr_questions = [q for q in questions if kinds[q['id']] in ('transcript', 'missing')]
    if not tr_questions:
        return 'skip', '全部题目已由 extracted.txt 逐字命中（无需生成 transcript）', {}

    tr_questions.sort(key=lambda q: (qnum_of(q) or 0, str(q.get('source_question'))))
    if len({str(qnum_of(q)) for q in tr_questions}) != len(tr_questions):
        return 'blocked', '同卷待同步题目存在重复题号', {}

    tr_lines = (tr_text or '').split('\n')
    first = first_transcript_line(paper, tr_questions, kinds, offset, tr_text)
    preamble = tr_lines[:first - 1]
    last_end = 0
    for q in tr_questions:
        key = str(qnum_of(q))
        if key in paper['question_anchors']:
            last_end = max(last_end, max(e for _s, e in paper['question_anchors'][key]) - offset)
    tail = tr_lines[last_end:] if last_end else []
    while tail and not tail[0].strip():
        tail.pop(0)
    while tail and not tail[-1].strip():
        tail.pop()
    rendered_qnums = {qnum_of(q) for q in tr_questions if qnum_of(q) is not None}
    preamble = _strip_rendered_blocks(preamble, rendered_qnums)
    tail = _strip_rendered_blocks(tail, rendered_qnums)
    extra = [l for l in preamble + tail if QNUM_LINE_RE.match(l)]
    if extra and not force:
        return 'blocked', 'transcript 含题库/scaffold 外的题号行 %d 行（加 --force 覆盖）' % len(extra), {}

    new_tr, new_tr_anchors = render_transcript(preamble, tail, tr_questions, offset)
    merged = {}
    for q in questions:
        key = str(qnum_of(q))
        if kinds[q['id']] == 'extracted' and key in paper['question_anchors']:
            merged[key] = [list(r) for r in paper['question_anchors'][key]]
    merged.update(new_tr_anchors)

    anchorless = [q for q in questions if str(qnum_of(q)) not in merged]
    old_section = paper['question_section']
    if not anchorless or old_section is None:
        new_section = None
    elif old_section[0] <= offset:
        new_section = list(old_section)
    else:
        return 'blocked', '仍有无锚点题目且 section 指向 transcript 区', {}

    new_text = (ext_text + '\n' if ext_text is not None else '') + new_tr + '\n'
    audit_rows = simulate_audit_scaffold(papers, paper_id, subject, questions, new_text, new_section, merged)
    summary = aud.summarize(audit_rows)
    bad = [r for r in audit_rows if r['status'] in ('mismatch', 'qnum_not_found', 'no_raw_paper') or r['duplicate']]
    if bad:
        first_err = '%s:%s (%s)' % (bad[0]['id'], bad[0]['status'], bad[0]['detail'])
        return 'blocked', '内存审计未通过 %d 题（首错 %s）' % (len(bad), first_err), dict(summary)

    if not apply:
        return 'ok', '可同步 %d 题（含保留已入库 %d 题；模拟审计：%s）' % (
            len(tr_questions), len(kept_existing), dict(summary)), dict(summary)

    tr_path = os.path.join(paper_dir, 'transcript.txt')
    with open(tr_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(new_tr)
    _upsert_transcript_file_entry(manifest, tr_path)
    extraction = manifest.setdefault('extraction', {})
    extraction['question_anchors'] = merged
    if new_section:
        extraction['question_section'] = new_section
    else:
        extraction.pop('question_section', None)
    extraction['transcript_generated'] = {
        'by': 'tools/sync_transcript.py --from-scaffold',
        'date': datetime.date.today().isoformat(),
        'questions': len(tr_questions),
    }
    with open(os.path.join(paper_dir, 'manifest.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write('\n')
    return 'apply', '已同步 transcript.txt 与 manifest 锚点（%d 题，保留既有 %d 题；审计 %s）' % (
        len(tr_questions), len(kept_existing), dict(summary)), dict(summary)


def main():
    parser = argparse.ArgumentParser(description='从题库 JSON 或 scaffold.json 反向生成 transcript 与锚点（单遍录入）')
    parser.add_argument('--paper', help='只处理指定 paper_id')
    parser.add_argument('--all', action='store_true', help='处理全部原卷')
    parser.add_argument('--from-scaffold', action='store_true', help='直接从原卷目录 scaffold.json 同步（不要求先 --merge 入题库）')
    parser.add_argument('--apply', action='store_true', help='写盘（默认 dry-run）')
    parser.add_argument('--allow-verdict-change', action='store_true',
                        help='接受同步前后审计判定变化（默认跳过此类卷以保持事实稳定）')
    parser.add_argument('--force', action='store_true', help='覆盖 transcript 中题库外的题号行')
    args = parser.parse_args()
    if not args.paper and not args.all:
        parser.error('需要 --paper <id> 或 --all')
    if args.from_scaffold and not args.paper:
        parser.error('--from-scaffold 需配合 --paper <id> 使用')
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')

    if args.from_scaffold:
        action, message, _summary = sync_from_scaffold(args.paper, apply=args.apply, force=args.force)
        mark = {'apply': '✅', 'ok': '🔍', 'skip': '⏭️', 'blocked': '⚠️'}[action]
        print('%s %-40s %s' % (mark, args.paper, message))
        return 1 if action == 'blocked' else 0

    papers = aud.load_papers()
    bank_by_paper = load_bank_by_paper()
    targets = [args.paper] if args.paper else sorted(papers.keys())
    args._before = {r['id']: r['status'] for r in aud.audit(SUBJECTS)}

    counts = {'apply': 0, 'ok': 0, 'skip': 0, 'blocked': 0}
    for paper_id in targets:
        action, message = process_paper(paper_id, papers, bank_by_paper, args)
        counts[action] += 1
        mark = {'apply': '✅', 'ok': '🔍', 'skip': '⏭️', 'blocked': '⚠️'}[action]
        print('%s %-40s %s' % (mark, paper_id, message))
    print('-' * 72)
    print('合计：可应用/已应用 %d，跳过 %d，受阻 %d（%s）' % (
        counts['apply'] + counts['ok'], counts['skip'], counts['blocked'],
        '已写盘' if args.apply else 'dry-run，加 --apply 写盘'))
    return 0


if __name__ == '__main__':
    sys.exit(main())