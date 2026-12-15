#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
analyze_study_snapshot.py — 只读学情摘要与复习题池体检工具。

用途：
  读取本地客户端自动同步的 server/data/mobile_snapshot.json（不含密钥），
  对照 js/data/unifiedLessons.js、js/data/questionBank5.js 与 js/data/physicsChecks.js，
  精准输出：
    1. 近期答错 / 标疑题目明细（含学生错误作答与 AI 诊断摘要）
    2. 已逾期及未来 N 天到期复习课的剩余未做新题数与「急需补题」清单
    3. 六科当前推进前沿课程的 retest[] 储备情况

  供人工查看或 /schedule 每日收工定时任务直接调用，只读不写任何状态或课程文件。

用法（仓库根目录，Windows 一律加 -X utf8）：
  python -X utf8 tools/analyze_study_snapshot.py
  python -X utf8 tools/analyze_study_snapshot.py --days 3 --json
"""

import argparse
import datetime
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))
import check_lessons  # noqa: E402

DEFAULT_SNAPSHOT = ROOT / 'server' / 'data' / 'mobile_snapshot.json'
CLONE_WARN_THRESHOLD = 0.70
CLONE_WARN_MIN_SKELETON_LEN = 18
DEFAULT_DOUBT_REVIEWS = ROOT / 'server' / 'data' / 'doubt_reviews.json'
SUBJECTS = ['english', 'math', 'physics', 'chemistry', 'biology', 'chinese']
SUBJECT_NAMES = {
    'english': '英语',
    'math': '数学',
    'physics': '物理',
    'chemistry': '化学',
    'biology': '生物',
    'chinese': '语文',
}


def load_js_json(path: Path):
    """从 `window.XXX = {...};` 或 IIFE `var XXX = {...};` 数据文件中提取首个赋值的 JSON 对象。"""
    text = path.read_text(encoding='utf-8')
    decoder = json.JSONDecoder()
    for match in re.finditer(r'=\s*\{', text):
        start = match.end() - 1
        try:
            obj, _ = decoder.raw_decode(text, start)
            if isinstance(obj, dict):
                return obj
        except json.JSONDecodeError:
            continue
    raise ValueError(f'无法在 {path} 中解析 JSON 对象')


SUB_SUP_TRANS = str.maketrans('₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻−', '01234567890123456789+--')


def norm_text(val):
    s = str(val or '')
    s = re.sub(r'_{2,}|＿{2,}', '___blank___', s)
    s = s.translate(SUB_SUP_TRANS)
    s = s.replace('’', "'").replace('‘', "'").replace('“', '"').replace('”', '"')
    s = re.sub(r'[（(]\s*[）)]\s*$', '', s)
    s = re.sub(r'\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}', r'\1/\2', s)
    s = re.sub(r'\\(?:mathrm|text|textbf|textit|rm|bf)\b', '', s)
    s = re.sub(r'\\(?:xlongequal|xrightarrow)\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}', r'=\1=', s)
    s = re.sub(r'\\(?:rightleftharpoons|leftharpoons)', '⇌', s)
    s = s.replace('\\uparrow', '↑').replace('\\downarrow', '↓')
    s = s.replace('\\cdot', '·').replace('\\times', '×').replace('\\sim', '~').replace('\\mid', '|')
    s = re.sub(r'\\[,;!{}]|\\q?quad\b', '', s)
    s = re.sub(r'[\$\{\}\^_]', '', s)
    s = s.replace('。', '.').replace('．', '.')
    return re.sub(r'\s+', '', s).lower()


def q_sig(q):
    if not isinstance(q, dict):
        return ''
    p = norm_text(q.get('prompt') or q.get('stem'))
    if not p:
        return ''
    opts = q.get('options') or []
    if isinstance(opts, dict):
        opts = [opts[k] for k in sorted(opts.keys())]
    norm_opts = sorted(norm_text(re.sub(r'^[A-H]\s*[·.、:：]\s*', '', str(o))) for o in opts)
    return json.dumps([p, q.get('type') or '', norm_opts], ensure_ascii=False)


def parse_day(s):
    if not s or not re.match(r'^\d{4}-\d{2}-\d{2}$', str(s)):
        return None
    try:
        return datetime.date.fromisoformat(str(s))
    except ValueError:
        return None


def is_self_contained_qb(raw, sid):
    if not isinstance(raw, dict):
        return False
    qtype = str(raw.get('type') or '').lower()
    if qtype not in ('mcq', 'fill', 'open'):
        return False
    stem = str(raw.get('stem') or raw.get('prompt') or '').strip()
    ans = str(raw.get('answer') or '').strip()
    if not stem or not ans:
        return False
    if qtype == 'mcq' and (not isinstance(raw.get('options'), list) or len(raw.get('options')) < 2):
        return False
    if sid == 'english':
        ctx = str(raw.get('context') or '').strip()
        kid = str(raw.get('knowledge_id') or '')
        if re.match(r'^(READ|CLOZE|LISTEN|GAPFILL)-', kid) and len(ctx) < 60:
            return False
    return True


def tested_kids(q, fallback=''):
    raw = []
    if isinstance(q.get('tested_knowledge_ids'), list) and q['tested_knowledge_ids']:
        raw = q['tested_knowledge_ids']
    elif isinstance(q.get('knowledge_ids'), list) and q['knowledge_ids']:
        raw = q['knowledge_ids']
    else:
        if q.get('knowledge_id'):
            raw.append(q['knowledge_id'])
        for k in ('secondary_ids', 'secondary_knowledge_ids'):
            if isinstance(q.get(k), list):
                raw.extend(q[k])
    if not raw and fallback:
        raw = [fallback]
    seen = set()
    out = []
    for k in raw:
        if isinstance(k, str) and k and k not in seen:
            seen.add(k)
            out.append(k)
    return out


def analyze(snapshot_path: Path, today: datetime.date, horizon_days: int):
    if not snapshot_path.is_file():
        return {
            'ok': False,
            'error': f'未找到学情快照文件：{snapshot_path}（请先打开客户端完成一次学习或保存以自动生成）',
        }

    snap = json.loads(snapshot_path.read_text(encoding='utf-8'))
    payload = snap.get('payload') or {}
    unified = load_js_json(ROOT / 'js' / 'data' / 'unifiedLessons.js')
    from exam_methods import compile_methods, matching_methods
    methods = compile_methods()
    settings = payload.get('settings') or {}
    paper_targets = []
    for rid, item in ((payload.get('remediation') or {}).get('items') or {}).items():
        if not isinstance(item, dict) or not rid.startswith(('paper:', 'topic:')):
            continue
        if item.get('status') in ('resolved', 'reviewed', 'parked'):
            continue
        target = item.get('knowledge_id') or ''
        rows = methods.get(target, [])
        selected = next((r for r in rows if r['id'] == item.get('examMethodId') and r['level'] not in ('后置', '待核')), None)
        paper_targets.append({'source': rid, 'kid': target, 'method': selected,
                              'cause': item.get('cause') or 'unsure', 'status': item.get('status'), 'due_date': item.get('dueDate')})
    qbank5 = load_js_json(ROOT / 'js' / 'data' / 'questionBank5.js')
    phy_checks = load_js_json(ROOT / 'js' / 'data' / 'physicsChecks.js')

    lessons = unified.get('lessons') or {}
    q_index = unified.get('question_index') or {}
    q_order = unified.get('question_order') or {}
    routed_map = unified.get('routed_questions') or {}
    routed_by_unlock = unified.get('routed_by_unlock') or {}
    curriculum = unified.get('curriculum') or {}

    qb_by_id = qbank5.get('by_id') or {q['id']: q for q in (qbank5.get('questions') or []) if isinstance(q, dict) and q.get('id')}
    qb_idx_k = (qbank5.get('indexes') or {}).get('by_knowledge') or {}
    qb_idx_u = (qbank5.get('indexes') or {}).get('by_unlock') or {}

    pc_by_kid = {}
    pc_by_id = {}
    for q in (phy_checks.get('questions') or []):
        if isinstance(q, dict) and q.get('id'):
            pc_by_id[q['id']] = q
            pc_by_kid.setdefault(q.get('knowledge_id') or '', []).append(q)

    def resolve_q(qid):
        return q_index.get(qid) or routed_map.get(qid) or qb_by_id.get(qid) or pc_by_id.get(qid)

    # 汇总六科上下文与已学集合
    contexts_by_subj = {s: {} for s in SUBJECTS}
    learned_by_subj = {s: set() for s in SUBJECTS}

    def is_round_done(sid, r):
        if not isinstance(r, dict):
            return False
        if r.get('completedAt'):
            return True
        if sid == 'english' and (r.get('teaching') or {}).get('selfCheckedAt'):
            return True
        return False

    en_ctxs = ((payload.get('contentLearning') or {}).get('contexts') or {})
    for key, c in en_ctxs.items():
        if not isinstance(key, str) or not key.startswith('K:') or not isinstance(c, dict):
            continue
        kid = key[2:]
        contexts_by_subj['english'][kid] = c
        rounds = [c] + (c.get('history') or [])
        if any(is_round_done('english', r) for r in rounds):
            learned_by_subj['english'].add(kid)

    sci_learning = payload.get('subjectLearning') or {}
    for sid in ('math', 'physics', 'chemistry', 'biology', 'chinese'):
        ctxs = ((sci_learning.get(sid) or {}).get('contexts') or {})
        for kid, c in ctxs.items():
            if not isinstance(c, dict):
                continue
            contexts_by_subj[sid][kid] = c
            rounds = [c] + (c.get('history') or [])
            if any(is_round_done(sid, r) for r in rounds):
                learned_by_subj[sid].add(kid)

    # 收集全历史已做题目 ID 与内容签名
    seen_ids = {qid for qid in payload.get('otherExposureIds') or [] if isinstance(qid, str) and qid}
    seen_sigs = set()
    for qid in seen_ids:
        observed = resolve_q(qid)
        if observed and q_sig(observed):
            seen_sigs.add(q_sig(observed))
    for sid in SUBJECTS:
        for kid, c in contexts_by_subj[sid].items():
            for r in [c] + (c.get('history') or []):
                if not isinstance(r, dict):
                    continue
                for qid in (r.get('responses') or {}).keys():
                    seen_ids.add(qid)
                    qobj = resolve_q(qid)
                    if qobj:
                        sig = q_sig(qobj)
                        if sig:
                            seen_sigs.add(sig)
    for a in (payload.get('attempts') or []):
        if isinstance(a, dict) and (a.get('questionId') or a.get('question_id')):
            qid = a.get('questionId') or a.get('question_id')
            seen_ids.add(qid)
            qobj = resolve_q(qid)
            if qobj:
                sig = q_sig(qobj)
                if sig:
                    seen_sigs.add(sig)

    def is_seen(q):
        qid = q.get('id') or ''
        if qid in seen_ids:
            return True
        qref = q.get('qbank_ref') or ''
        if qref and qref in seen_ids:
            return True
        sig = q_sig(q)
        return bool(sig and sig in seen_sigs)

    pos_by_subj = {
        s: {k: idx for idx, k in enumerate((curriculum.get(s) or {}).get('order') or [])}
        for s in SUBJECTS
    }
    skipped_by_subj = {
        s: ((curriculum.get(s) or {}).get('skipped') or {})
        for s in SUBJECTS
    }
    merged_by_subj = {
        s: ((curriculum.get(s) or {}).get('merged_into') or {})
        for s in SUBJECTS
    }

    def resolve_owner_kid(sid, qobj, fallback_kid):
        raw_kid = str((qobj or {}).get('knowledge_id') or '').strip()
        if not raw_kid:
            raw_kids = (qobj or {}).get('knowledge_ids')
            if isinstance(raw_kids, list) and raw_kids:
                raw_kid = str(raw_kids[0] or '').strip()
        owner = raw_kid or fallback_kid
        sk = skipped_by_subj.get(sid) or {}
        seen_hop = set()
        while owner in sk and owner not in seen_hop:
            seen_hop.add(owner)
            into = (sk[owner] or {}).get('into') if isinstance(sk[owner], dict) else ''
            if into:
                owner = into
            else:
                break
        return owner or fallback_kid

    def build_allowed_set(sid, kid):
        allowed = set(learned_by_subj[sid]) | {kid}
        merged_map = merged_by_subj.get(sid) or {}
        sk_map = skipped_by_subj.get(sid) or {}
        extra = set()
        for k in list(allowed):
            for entry in (merged_map.get(k) or []):
                mid = entry if isinstance(entry, str) else (entry.get('id') if isinstance(entry, dict) else '')
                if mid:
                    extra.add(mid)
            if k in sk_map and isinstance(sk_map[k], dict) and sk_map[k].get('into'):
                extra.add(sk_map[k]['into'])
        allowed |= extra
        return allowed

    def is_unlocked_q(sid, qobj, allowed, fallback_kid, allow_prereq_by_order=False):
        sk_map = skipped_by_subj.get(sid) or {}
        pos_map = pos_by_subj.get(sid) or {}
        cur_pos = pos_map.get(fallback_kid)
        tk = tested_kids(qobj, fallback_kid)
        if not tk:
            return False
        for k in tk:
            if k in allowed:
                continue
            sk_info = sk_map.get(k)
            if isinstance(sk_info, dict) and sk_info.get('into') in allowed:
                continue
            if allow_prereq_by_order and cur_pos is not None:
                k_pos = pos_map.get(k)
                if k_pos is None or k_pos <= cur_pos:
                    continue
            return False
        return True

    def count_unseen_pool(sid, kid):
        ids = q_order.get(kid) or []
        req_qs = [q_index[i] for i in ids if i in q_index and q_index[i].get('role') != 'retest']
        ret_qs = [q_index[i] for i in ids if i in q_index and q_index[i].get('role') == 'retest']
        lesson_sigs = {q_sig(q) for q in (req_qs + ret_qs) if q_sig(q)}
        lesson_ids = {q.get('id') for q in (req_qs + ret_qs)}
        allowed = build_allowed_set(sid, kid)

        held_retest = []
        unseen_retest = []
        unseen_core_retest = []
        unseen_ext_retest = []
        for q in ret_qs:
            if is_seen(q) or not is_unlocked_q(sid, q, allowed, kid, allow_prereq_by_order=True):
                continue
            qid = q['id']
            if any(m['level'] in ('后置', '待核') for m in matching_methods(methods, kid, qid)):
                held_retest.append(qid)
                continue
            unseen_retest.append(qid)
            if check_lessons.question_effective_tier(q) == 'extension':
                unseen_ext_retest.append(qid)
            else:
                unseen_core_retest.append(qid)

        unseen_qb = []
        unseen_qb_core = []
        unseen_qb_ext = []
        qb_ids_seen = set()
        for qid in list(qb_idx_k.get(kid) or []) + list(qb_idx_u.get(kid) or []):
            if qid in qb_ids_seen or qid in lesson_ids:
                continue
            qb_ids_seen.add(qid)
            raw = qb_by_id.get(qid)
            if not raw or raw.get('subject') != sid or not is_self_contained_qb(raw, sid):
                continue
            if q_sig(raw) in lesson_sigs:
                continue
            if is_unlocked_q(sid, raw, allowed, kid) and not is_seen(raw):
                unseen_qb.append(qid)
                is_primary = resolve_owner_kid(sid, raw, kid) == kid
                if is_primary and check_lessons.question_effective_tier(raw) == 'core':
                    unseen_qb_core.append(qid)
                else:
                    unseen_qb_ext.append(qid)

        unseen_routed = []
        for qid in (routed_by_unlock.get(kid) or []):
            rq = routed_map.get(qid)
            if not rq or rq.get('subject') != sid:
                continue
            if rq.get('qbank_ref') in qb_ids_seen or q_sig(rq) in lesson_sigs:
                continue
            if is_unlocked_q(sid, rq, allowed, kid) and not is_seen(rq):
                unseen_routed.append(qid)

        # 物理旧版 48 道基础独立检测题（PHYSICS_CHECKS）已从复习抽题池屏蔽，不计入可用新题储备
        unseen_phy_checks = []

        est_min = (lessons.get(kid) or {}).get('estimated_minutes')
        retest_cap = check_lessons.retest_capacity_limit(est_min)
        core_fresh_all = len(unseen_retest) + len(unseen_qb) + len(unseen_routed)
        consolidate_core_fresh = len(unseen_core_retest) + len(unseen_qb_core)
        return {
            'required_total': len(req_qs),
            'retest_total': len(ret_qs),
            'retest_cap': retest_cap,
            'retest_over_cap': len(ret_qs) >= retest_cap,
            'held_retest': held_retest,
            'unseen_retest': unseen_retest,
            'unseen_core_retest': unseen_core_retest,
            'unseen_ext_retest': unseen_ext_retest,
            'unseen_qbank5': unseen_qb,
            'unseen_qbank5_core': unseen_qb_core,
            'unseen_qbank5_ext': unseen_qb_ext,
            'unseen_routed': unseen_routed,
            'unseen_physics_checks': unseen_phy_checks,
            'unseen_consolidate_core_total': consolidate_core_fresh,
            'unseen_core_fresh_total': core_fresh_all,
            'unseen_fresh_total': core_fresh_all + len(unseen_phy_checks),
        }

    # 1) 收集近期（近 7 天）错题/标疑（融合 studySupport.mistakeAttributions 与阅卷顺带归因）
    raw_attrs = payload.get('mistakeAttributions') or {}
    if not isinstance(raw_attrs, dict):
        raw_attrs = {}
    attr_by_tuple = {}
    for _ak, _av in raw_attrs.items():
        if not isinstance(_av, dict):
            continue
        _note = str(_av.get('note') or '').strip()
        if not _note:
            continue
        _tup = (str(_av.get('subject') or ''), str(_av.get('kid') or '').replace('K:', ''), str(_av.get('qid') or ''))
        if all(_tup):
            prev = attr_by_tuple.get(_tup)
            if not prev or str(_av.get('updatedAt') or '') >= str(prev.get('updatedAt') or ''):
                attr_by_tuple[_tup] = _av

    def lookup_attribution(sid, kid, round_no, qid, resp):
        cand_keys = [
            f'lesson:{sid}:{kid}:r{round_no}:{qid}',
            f'lesson:{sid}:K:{kid}:r{round_no}:{qid}',
        ]
        for ck in cand_keys:
            row = raw_attrs.get(ck)
            if isinstance(row, dict) and str(row.get('note') or '').strip():
                return {'note': str(row.get('note')).strip(), 'source': str(row.get('source') or 'user')}
        row2 = attr_by_tuple.get((sid, kid, qid))
        if isinstance(row2, dict) and str(row2.get('note') or '').strip():
            # 仅当归因轮次一致（或未标轮次）时回退匹配，避免把第3轮归因误贴到第2轮历史记录上
            r_attr = row2.get('round')
            if not r_attr or int(r_attr) == int(round_no):
                return {'note': str(row2.get('note')).strip(), 'source': str(row2.get('source') or 'user')}
        fallback = str((resp or {}).get('errorAttribution') or '').strip()
        if fallback:
            return {'note': fallback, 'source': 'ai'}
        return None

    recent_cutoff = (today - datetime.timedelta(days=7)).isoformat()
    recent_wrongs = []
    for sid in SUBJECTS:
        for kid, c in contexts_by_subj[sid].items():
            lesson_title = (lessons.get(kid) or {}).get('title') or kid
            for r in [c] + (c.get('history') or []):
                if not isinstance(r, dict):
                    continue
                round_no = r.get('round') or 1
                for qid, resp in (r.get('responses') or {}).items():
                    if not isinstance(resp, dict):
                        continue
                    is_wrong = resp.get('correct') is False or resp.get('review') in ('again', 'teacher', 'uncertain')
                    if not is_wrong:
                        continue
                    at = resp.get('submittedAt') or resp.get('at') or resp.get('markedAt') or r.get('completedAt') or r.get('startedAt') or ''
                    if at and at[:10] < recent_cutoff:
                        continue
                    qobj = resolve_q(qid) or resp.get('snapshot') or {}
                    attr_info = lookup_attribution(sid, kid, round_no, qid, resp)
                    # 错因复核证据：选择题把所选字母映射为选项原文（干扰项对应的误区是独立于 AI/学生归因的一手证据）
                    qtype = str(qobj.get('type') or ('mcq' if qobj.get('options') else '')).lower()
                    chosen_opt = ''
                    correct_opt = ''
                    opts = qobj.get('options') if isinstance(qobj.get('options'), list) else []
                    if qtype == 'mcq' and opts:
                        def _opt_text(letter):
                            letter = str(letter or '').strip().upper()[:1]
                            if letter and 'A' <= letter <= 'H':
                                idx = ord(letter) - ord('A')
                                if idx < len(opts):
                                    return f'{letter}. {str(opts[idx])[:80]}'
                            return ''
                        chosen_opt = _opt_text(resp.get('wrongValue') or resp.get('value') or resp.get('answer'))
                        correct_opt = _opt_text(qobj.get('answer'))
                    recent_wrongs.append({
                        'subject': sid,
                        'kid': kid,
                        'lesson_title': lesson_title,
                        'round': round_no,
                        'qid': qid,
                        'at': at,
                        'stem': str(qobj.get('stem') or qobj.get('prompt') or '')[:80],
                        'standard_answer': str(qobj.get('answer') or '')[:60],
                        'wrong_value': resp.get('wrongValue') or '',
                        'wrong_note': resp.get('wrongNote') or '',
                        'wrong_blanks': resp.get('wrongBlanks') if isinstance(resp.get('wrongBlanks'), list) else [],
                        'mistake_spans': resp.get('mistakeSpans') if isinstance(resp.get('mistakeSpans'), list) else [],
                        'missing_steps': resp.get('missingSteps') if isinstance(resp.get('missingSteps'), list) else [],
                        'rubric_statuses': resp.get('rubricStatuses') if isinstance(resp.get('rubricStatuses'), list) else [],
                        'partial_retry': bool(resp.get('partialRetry')),
                        'hint_used': bool(resp.get('hintUsed') or resp.get('hint_used') or resp.get('helpLevel')),
                        'help_level': int(resp.get('helpLevel') or 0),
                        'attribution': attr_info,
                        'qtype': qtype,
                        'chosen_option': chosen_opt,
                        'correct_option': correct_opt,
                        'marked_wrong_manually': bool(resp.get('markedWrongManually')),
                    })
    recent_wrongs.sort(key=lambda x: x.get('at') or '', reverse=True)
    # 同课近 7 天错题复发计数与出错轮次数：区分「失误/遗漏」与「未掌握」
    kid_wrong_counts = {}
    kid_wrong_rounds = {}
    for w in recent_wrongs:
        kid_wrong_counts[w['kid']] = kid_wrong_counts.get(w['kid'], 0) + 1
        kid_wrong_rounds.setdefault(w['kid'], set()).add(w['round'])
    for w in recent_wrongs:
        w['kid_recent_wrong_count'] = kid_wrong_counts.get(w['kid'], 0)

    # 1.2) 钉子户错题雷达（全历史累计错 >=2 次且在最近已完成轮次仍未通关，或已被标为建议拆解退役）
    persistent_wrongs = []
    for sid in SUBJECTS:
        for kid, c in contexts_by_subj[sid].items():
            if kid not in lessons:
                continue
            rounds_all = [r for r in (c.get('history') or []) if isinstance(r, dict)]
            if isinstance(c, dict):
                rounds_all.append(c)
            q_wrong_rounds = {}
            q_last_correct = {}
            q_last_rubric = {}
            for r in rounds_all:
                rno = int(r.get('round') or 1)
                for qid, rv in (r.get('responses') or {}).items():
                    if not isinstance(rv, dict):
                        continue
                    is_w = rv.get('correct') is False or rv.get('review') in ('again', 'teacher', 'uncertain')
                    if is_w:
                        q_wrong_rounds.setdefault(qid, []).append(rno)
                        q_last_correct[qid] = False
                    elif rv.get('correct') is True:
                        q_last_correct[qid] = True
                    if isinstance(rv.get('rubricStatuses'), list) and rv['rubricStatuses']:
                        q_last_rubric[qid] = rv['rubricStatuses']
            for qid, rlist in q_wrong_rounds.items():
                if len(rlist) < 2:
                    continue
                if q_last_correct.get(qid) is True:
                    continue
                qobj = resolve_q(qid) or {}
                qtype = str(qobj.get('type') or ('mcq' if qobj.get('options') else '')).lower()
                retired_to = str(qobj.get('retire_retry_to') or '').strip()
                persistent_wrongs.append({
                    'subject': sid,
                    'kid': kid,
                    'lesson_title': (lessons.get(kid) or {}).get('title') or kid,
                    'qid': qid,
                    'qtype': qtype,
                    'wrong_times': len(rlist),
                    'wrong_rounds': sorted(set(rlist)),
                    'retire_retry_to': retired_to,
                    'last_rubric_statuses': q_last_rubric.get(qid) or [],
                    'suggest_retire': (qtype == 'open' or len(rlist) >= 3) and not retired_to,
                    'stem': _one_line(str(qobj.get('stem') or qobj.get('prompt') or ''))[:64],
                })
    persistent_wrongs.sort(key=lambda x: (-x['wrong_times'], x['subject'], x['kid'], x['qid']))

    # 1.3) 跨课共性错因聚类（按学科聚合近 7 天错题高频模式，识别跨课反复丢分的微技能）
    CROSS_PATTERNS = {
        'english': [
            ('形容词宾补 / 副词与词形转换', r'宾补|宾语补足语|词形转换|副词误|形容词|peaceful|energetic|clean'),
            ('主谓一致（单复数 / has vs have）', r'主谓一致|第三人称单数|单数.*has|has\s*而非\s*have|就近一致|就近原则'),
            ('可数名词单数漏限定词 / 冠词', r'限定词|冠词|可数名词单数|desk'),
            ('并列连词逻辑（for 原因 vs or 选择）', r'因果|原因分句|并列连词\s*for|误判.*选择|套用\s*or'),
            ('时态路标与过去进行 / 过去完成', r'过去进行|过去完成|过去的过去|时间路标|since|when'),
        ],
        'math': [
            ('端点开闭与取等边界', r'端点|取等|开区间|闭区间|外虚内实'),
            ('空集与分类讨论漏支', r'空集|分类讨论|两根大小|翻转|漏掉'),
            ('集合元素与包含层级（∈ vs ⊆）', r'层级|集合的集合|属于|包含'),
            ('逻辑真值与交并集混淆', r'交集.*并集|或全假|德摩根|量词'),
        ],
        'chemistry': [
            ('化合物/混合物前提与电解质判据', r'纯净化合物|混合物|稀盐酸|自身电离|非电解质'),
            ('胶体孔径（渗析 vs 过滤）与聚沉电荷', r'渗析|过滤|半透膜|滤纸|孔径|聚沉|电荷'),
            ('氧化还原升降价比值顺序与电子计数', r'比值顺序|写反|电子总数|双元素|变价|化合价'),
        ],
        'physics': [
            ('量纲展开消元与指数符号', r'量纲|单位换算|指数|无量纲'),
            ('矢量正负号与参考系方向', r'矢量|正方向|参考系|方向'),
        ],
        'biology': [
            ('原核/真核/病毒结构与对照逻辑', r'原核|真核|病毒|细胞壁|核糖体|对照'),
        ],
        'chinese': [
            ('概念范围/种属交叉与隐含前提', r'偷换概念|种属|属加种差|隐含前提'),
        ],
    }
    cross_lesson_clusters = []
    for sid, pats in CROSS_PATTERNS.items():
        subj_wrongs = [w for w in recent_wrongs if w['subject'] == sid]
        if not subj_wrongs:
            continue
        for label, regex in pats:
            rx = re.compile(regex, re.IGNORECASE)
            hits = []
            hit_kids = set()
            for w in subj_wrongs:
                blob = ' '.join([
                    str(w.get('wrong_note') or ''),
                    str((w.get('attribution') or {}).get('note') or ''),
                ])
                if rx.search(blob):
                    hits.append(f'{w["kid"]}/{w["qid"]}')
                    hit_kids.add(w['kid'])
            if len(hits) >= 2:
                cross_lesson_clusters.append({
                    'subject': sid,
                    'pattern_label': label,
                    'hit_count': len(hits),
                    'lesson_count': len(hit_kids),
                    'cross_lesson': len(hit_kids) >= 2,
                    'examples': hits[:6],
                })
    cross_lesson_clusters.sort(key=lambda x: (not x['cross_lesson'], -x['hit_count'], x['subject']))

    # 1.5) 收集课程疑惑笔记与圈选批注（studyDoubts）与单题追问原文（questionPrompts），并合并本地 doubt_reviews.json
    disk_reviews = {}
    reviews_file = snapshot_path.parent / 'doubt_reviews.json'
    if not reviews_file.is_file() and DEFAULT_DOUBT_REVIEWS.is_file():
        reviews_file = DEFAULT_DOUBT_REVIEWS
    if reviews_file.is_file():
        try:
            rev_raw = json.loads(reviews_file.read_text(encoding='utf-8'))
            if isinstance(rev_raw, dict) and isinstance(rev_raw.get('items'), dict):
                disk_reviews = rev_raw['items']
        except Exception:
            disk_reviews = {}

    doubts_by_kid = {}
    pending_doubts = []
    for d in (payload.get('studyDoubts') or []):
        if not isinstance(d, dict):
            continue
        did = str(d.get('id') or '').strip()
        dkid = str(d.get('kid') or '').replace('K:', '').strip()
        quote = str(d.get('quote') or '').strip()
        note = str(d.get('note') or '').strip()
        if not dkid or (not quote and not note):
            continue
        resolved = bool(d.get('resolvedAt'))
        reopened_at = str(d.get('reopenedAt') or '')
        snap_gr = d.get('geminiReview') if isinstance(d.get('geminiReview'), dict) else None
        disk_gr = disk_reviews.get(did) if (did and isinstance(disk_reviews.get(did), dict)) else None
        effective_gr = snap_gr
        if disk_gr and (not snap_gr or str(disk_gr.get('reviewedAt') or '') > str(snap_gr.get('reviewedAt') or '')):
            effective_gr = disk_gr
        if not resolved and effective_gr and effective_gr.get('status') == 'resolved':
            rev_at = str(effective_gr.get('reviewedAt') or '')
            if not (reopened_at and rev_at and reopened_at > rev_at):
                resolved = True
        cap_rel = str(d.get('capturePath') or '').strip()
        cap_exists = bool(cap_rel and (ROOT / cap_rel).is_file())
        qa_rows = []
        for t in (d.get('qa') or []):
            if isinstance(t, dict) and (t.get('q') or t.get('a')):
                qa_rows.append({
                    'q': str(t.get('q') or '').strip(),
                    'a': str(t.get('a') or '').strip(),
                    'at': str(t.get('at') or ''),
                    'had_image': bool(t.get('hadImage')),
                })
        item = {
            'id': did,
            'course_key': str(d.get('courseKey') or ''),
            'subject': str(d.get('subject') or ''),
            'kid': dkid,
            'lesson_title': str(d.get('pageTitle') or (lessons.get(dkid) or {}).get('title') or dkid),
            'page_kind': str(d.get('pageKind') or ''),
            'kind': str(d.get('kind') or 'selection'),
            'quote': quote,
            'note': note,
            'context': str(d.get('context') or '').strip(),
            'section_title': str(d.get('sectionTitle') or '').strip(),
            'question_id': str(d.get('questionId') or '').strip(),
            'figure_src': str(d.get('figureSrc') or '').strip(),
            'capture_path': cap_rel,
            'capture_exists': cap_exists,
            'qa': qa_rows,
            'gemini_review': effective_gr,
            'round': d.get('round') or 1,
            'resolved': resolved,
            'created_at': str(d.get('createdAt') or ''),
            'updated_at': str(d.get('updatedAt') or ''),
        }
        if not resolved:
            pending_doubts.append(item)
        if resolved and str(d.get('resolvedAt') or (effective_gr or {}).get('reviewedAt') or '')[:10] < recent_cutoff:
            continue
        doubts_by_kid.setdefault(dkid, []).append(item)

    qprompts_by_kid = {}
    raw_qprompts = payload.get('questionPrompts') or {}
    if isinstance(raw_qprompts, dict):
        for qk, qv in raw_qprompts.items():
            if not isinstance(qv, dict):
                continue
            prompts = [str(x).strip() for x in (qv.get('prompts') or []) if str(x).strip()]
            if not prompts:
                continue
            at = str(qv.get('at') or '')
            if at and at[:10] < recent_cutoff:
                continue
            parts = str(qk).split(':')
            # 格式示例: lesson:math:MATH-LOGIC-0002:r2:MATH-LOGIC-0002-P03 或 lesson:english:K:GRAM-0002:r3:GRAM-0002-P10
            qkid = ''
            qqid = parts[-1] if parts else ''
            for seg in parts:
                if re.match(r'^[A-Z]{2,6}-[A-Z0-9-]+$', seg) and seg != qqid:
                    qkid = seg
                    break
            if qkid:
                qprompts_by_kid.setdefault(qkid, []).append({
                    'qid': qqid,
                    'prompts': prompts,
                    'at': at,
                })

    # 读取已有靶向复习讲义（content/review_briefs/*.json）
    review_brief_rounds = {}
    briefs_dir = ROOT / 'content' / 'review_briefs'
    if briefs_dir.is_dir():
        for bf in briefs_dir.glob('*.json'):
            try:
                bdata = json.loads(bf.read_text(encoding='utf-8'))
                bkid = str(bdata.get('id') or bf.stem)
                brounds = bdata.get('rounds') or {}
                if isinstance(brounds, dict):
                    review_brief_rounds[bkid] = {str(k): (v.get('level') or 'custom') for k, v in brounds.items() if isinstance(v, dict)}
            except Exception:
                pass

    # 2) 今/明/后天到期（含已逾期）复习课体检
    pending_incoming_map = ((payload.get('studyFlow') or {}).get('pendingIncomingWrongs') or {})
    if not isinstance(pending_incoming_map, dict):
        pending_incoming_map = {}
    horizon_end = today + datetime.timedelta(days=horizon_days)
    due_reviews = []
    for sid in SUBJECTS:
        for kid, c in contexts_by_subj[sid].items():
            if kid not in lessons:
                continue
            due_str = c.get('dueDate') or ''
            due_day = parse_day(due_str)
            in_active_review = (c.get('round') or 1) > 1 and not is_round_done(sid, c)
            is_due_soon = bool(due_day and due_day <= horizon_end)
            if not (in_active_review or is_due_soon):
                continue
            pool = count_unseen_pool(sid, kid)
            cooldown_meta = c.get('cooldownMeta') if isinstance(c.get('cooldownMeta'), dict) else None
            is_cooldown = bool(cooldown_meta and cooldown_meta.get('active', True))
            incoming_wrongs = [
                x for x in (c.get('incomingWrongs') or []) if isinstance(x, dict) and x.get('qid')
            ]
            pending_incoming = [
                x for x in (pending_incoming_map.get(f'{sid}:{kid}') or [])
                if isinstance(x, dict) and x.get('qid')
            ]
            # 统计最近已完成轮次的错题数（按模块 2 区分本课主考点错题 vs 跨考点归他课错题）
            prev_wrong_ids = []
            method_links = {}
            previous_exposure = {}
            cross_lesson_wrongs = []
            prev_wrong_attrs = []
            completed_rounds = ([c] if is_round_done(sid, c) else []) + list(reversed(c.get('history') or []))
            for r in completed_rounds:
                if not isinstance(r, dict):
                    continue
                resps = r.get('responses') or {}
                if resps:
                    r_no = r.get('round') or 1
                    for qid, rv in resps.items():
                        if isinstance(rv, dict):
                            previous_exposure[qid] = rv.get('reviewExposure') or 'unknown'
                            if rv.get('hintUsed') and resolve_owner_kid(sid, resolve_q(qid) or {}, kid) == kid:
                                method_links[qid] = matching_methods(methods, kid, qid)
                        if isinstance(rv, dict) and (rv.get('correct') is False or rv.get('review') in ('again', 'teacher', 'uncertain')):
                            qobj_w = resolve_q(qid) or rv.get('snapshot') or {}
                            owner_kid = resolve_owner_kid(sid, qobj_w, kid)
                            if owner_kid and owner_kid != kid:
                                cross_lesson_wrongs.append({'qid': qid, 'owner_kid': owner_kid})
                                continue
                            prev_wrong_ids.append(qid)
                            method_links[qid] = matching_methods(methods, kid, qid, rv.get('wrongBlanks') or [])
                            ai_attr = lookup_attribution(sid, kid, r_no, qid, rv)
                            if ai_attr:
                                prev_wrong_attrs.append({'qid': qid, 'note': ai_attr['note'], 'source': ai_attr['source']})
                    break
            # 按巩固/冷却重启/稳固分流核查真实可用新题池，且受容量上限保护防无限扩偏题
            has_consolidate_need = bool(prev_wrong_ids or incoming_wrongs or pending_incoming or is_cooldown)
            consolidate_core_fresh = pool['unseen_consolidate_core_total']
            core_fresh = pool['unseen_core_fresh_total']
            retest_over_cap = bool(pool.get('retest_over_cap'))
            if has_consolidate_need:
                need_more = (consolidate_core_fresh < 2) and (not retest_over_cap)
                suggested_add = 0 if retest_over_cap else max(0, 2 - consolidate_core_fresh)
            else:
                need_more = (core_fresh < 2) and (not retest_over_cap)
                suggested_add = 0 if retest_over_cap else max(0, 2 - core_fresh)
            cur_round = c.get('round') or 1
            target_round = cur_round if in_active_review else (cur_round + 1)
            kid_doubts = doubts_by_kid.get(kid, [])
            unresolved_doubts = [d for d in kid_doubts if not d.get('resolved')]
            kid_qprompts = qprompts_by_kid.get(kid, [])
            recent_cnt = kid_wrong_counts.get(kid, 0)
            multi_round_wrong = len(kid_wrong_rounds.get(kid, set())) >= 2
            if not prev_wrong_ids and not unresolved_doubts and not kid_qprompts:
                brief_signal = 'steady'
            elif len(prev_wrong_ids) > 0 and (recent_cnt >= 3 or multi_round_wrong):
                brief_signal = 'mastery_gap'
            elif len(prev_wrong_ids) >= 2:
                brief_signal = 'mixed'
            else:
                brief_signal = 'slip_or_omission'
            existing_brief_level = (review_brief_rounds.get(kid) or {}).get(str(target_round)) or ''
            need_brief = brief_signal != 'steady' and not existing_brief_level
            # 本课历史已出题账本（所有已作答过的 questions[] 与历史 retest[] / 复习题，供每晚 AI 对照防撞母型）
            all_rounds_chrono = [r for r in (c.get('history') or []) if isinstance(r, dict)]
            if isinstance(c, dict):
                all_rounds_chrono.append(c)
            nonempty_round_nos = sorted({
                int(r.get('round') or 1)
                for r in all_rounds_chrono
                if isinstance(r.get('responses'), dict) and r['responses']
            })
            recent_two_round_nos = set(nonempty_round_nos[-2:])
            history_ledger = []
            ledger_by_qid = {}
            recent_two_patterns = {}
            for r in all_rounds_chrono:
                r_no = int(r.get('round') or 1)
                for hqid in (r.get('responses') or {}).keys():
                    hq = resolve_q(hqid) or ((r.get('responses') or {}).get(hqid) or {}).get('snapshot') or {}
                    h_stem = str(hq.get('stem') or hq.get('prompt') or '')
                    h_pat = str(hq.get('pattern') or '').strip()
                    if hqid not in ledger_by_qid:
                        row = {
                            'id': hqid,
                            'type': str(hq.get('type') or ('mcq' if hq.get('options') else '')),
                            'origin': str(hq.get('origin') or ''),
                            'role': str(hq.get('role') or ''),
                            'pattern': h_pat,
                            'rounds': [r_no],
                            'stem_full': h_stem,
                            'stem_preview': _one_line(h_stem)[:42],
                        }
                        ledger_by_qid[hqid] = row
                        history_ledger.append(row)
                    else:
                        if r_no not in ledger_by_qid[hqid]['rounds']:
                            ledger_by_qid[hqid]['rounds'].append(r_no)
                    if r_no in recent_two_round_nos and h_pat:
                        recent_two_patterns.setdefault(h_pat.casefold(), hqid)
            # 补充仅出现在 attempts[] 中且属于本课的已作答题
            lesson_qids_set = set(q_order.get(kid) or [])
            for att in (payload.get('attempts') or []):
                if not isinstance(att, dict):
                    continue
                aqid = att.get('questionId') or att.get('question_id') or ''
                akid = str(att.get('knowledgeId') or att.get('knowledge_id') or '').replace('K:', '')
                if not aqid or aqid in ledger_by_qid:
                    continue
                if akid != kid and aqid not in lesson_qids_set:
                    continue
                hq = resolve_q(aqid) or {}
                h_stem = str(hq.get('stem') or hq.get('prompt') or '')
                h_pat = str(hq.get('pattern') or '').strip()
                row = {
                    'id': aqid,
                    'type': str(hq.get('type') or ('mcq' if hq.get('options') else '')),
                    'origin': str(hq.get('origin') or ''),
                    'role': str(hq.get('role') or ''),
                    'pattern': h_pat,
                    'rounds': [1],
                    'stem_full': h_stem,
                    'stem_preview': _one_line(h_stem)[:42],
                }
                ledger_by_qid[aqid] = row
                history_ledger.append(row)
                if 1 in recent_two_round_nos and h_pat:
                    recent_two_patterns.setdefault(h_pat.casefold(), aqid)

            # 预览下轮优先抽到的前 3 道新题题干、tier、克隆与隐式超纲预警（与前端 review_selector 分流同构）
            if has_consolidate_need:
                ordered_qids = pool['unseen_core_retest'] + pool['unseen_qbank5_core']
            else:
                ordered_qids = (
                    pool['unseen_routed']
                    + pool['unseen_qbank5_ext']
                    + pool['unseen_qbank5_core']
                    + pool['unseen_core_retest']
                    + pool['unseen_ext_retest']
                )
            next_candidates = []
            pos_map_cur = pos_by_subj.get(sid) or {}
            for cqid in ordered_qids[:3]:
                cq = resolve_q(cqid) or {}
                c_origin = str(cq.get('origin') or '')
                c_pat = str(cq.get('pattern') or '').strip()
                c_tier = check_lessons.question_effective_tier(cq)
                c_stem_full = str(cq.get('stem') or cq.get('prompt') or '')
                max_sim = 0.0
                max_sim_qid = ''
                dup_pat_qid = ''
                clone_alert = ''
                syllabus_hits = check_lessons.detect_implicit_syllabus_issues(sid, kid, cq, pos_map_cur)
                syllabus_alert = ''
                if syllabus_hits:
                    hit_tags = '、'.join(f'{rk}({desc})' for rk, desc, _, _ in syllabus_hits)
                    syllabus_alert = f'⚠️ 疑似隐式超纲漏标：{hit_tags}'
                if c_origin == 'original':
                    c_sk = check_lessons.stem_skeleton(c_stem_full)
                    if len(c_sk) >= CLONE_WARN_MIN_SKELETON_LEN:
                        for hrow in history_ledger:
                            h_sk = check_lessons.stem_skeleton(hrow.get('stem_full') or '')
                            if len(h_sk) < CLONE_WARN_MIN_SKELETON_LEN:
                                continue
                            sim = check_lessons.skeleton_similarity(c_stem_full, hrow.get('stem_full') or '')
                            if sim > max_sim:
                                max_sim = sim
                                max_sim_qid = hrow['id']
                    if c_pat and c_pat.casefold() in recent_two_patterns:
                        dup_pat_qid = recent_two_patterns[c_pat.casefold()]
                    hit_sim = max_sim >= CLONE_WARN_THRESHOLD
                    hit_pat = bool(dup_pat_qid)
                    if hit_sim or hit_pat:
                        sim_pct = int(round(max_sim * 100))
                        if hit_sim and hit_pat:
                            if max_sim_qid == dup_pat_qid:
                                clone_alert = f'🚨 疑似换皮克隆（与 {max_sim_qid} 相似度 {sim_pct}% / 同母型），强制原地重写！'
                            else:
                                clone_alert = f'🚨 疑似换皮克隆（与 {max_sim_qid} 相似度 {sim_pct}% / 与 {dup_pat_qid} 同母型），强制原地重写！'
                        elif hit_sim:
                            clone_alert = f'🚨 疑似换皮克隆（与 {max_sim_qid} 相似度 {sim_pct}%），强制原地重写！'
                        else:
                            clone_alert = f'🚨 疑似换皮克隆（与 {dup_pat_qid} 同母型），强制原地重写！'
                linked = matching_methods(methods, kid, cqid)
                next_candidates.append({
                    'id': cqid,
                    'methods': [m['id'] for m in linked],
                    'method_hold': any(m['level'] in ('后置', '待核') for m in linked),
                    'type': str(cq.get('type') or ''),
                    'origin': c_origin,
                    'tier': c_tier,
                    'difficulty': str(cq.get('difficulty') or ''),
                    'pattern': c_pat,
                    'stem': _one_line(c_stem_full)[:72],
                    'max_sim': max_sim,
                    'max_sim_qid': max_sim_qid,
                    'dup_pattern_qid': dup_pat_qid,
                    'suspected_clone': bool(clone_alert),
                    'clone_alert': clone_alert,
                    'syllabus_alert': syllabus_alert,
                })
            # 清理历史账本 JSON 中的超长原文，保留简明预览供输出
            ledger_out = [
                {
                    'id': x['id'],
                    'type': x['type'],
                    'origin': x['origin'],
                    'role': x['role'],
                    'pattern': x['pattern'],
                    'rounds': x['rounds'],
                    'stem_preview': x['stem_preview'],
                }
                for x in history_ledger
            ]
            due_reviews.append({
                'subject': sid,
                'kid': kid,
                'title': lessons[kid].get('title') or kid,
                'round': cur_round,
                'target_round': target_round,
                'in_active_review': in_active_review,
                'due_date': due_str or '(进行中)',
                'is_cooldown': is_cooldown,
                'cooldown_meta': cooldown_meta,
                'incoming_wrongs': incoming_wrongs,
                'assigned_incoming': [x['qid'] for x in c.get('assignedIncomingWrongs') or [] if isinstance(x, dict) and x.get('qid')],
                'previous_exposure': previous_exposure,
                'pending_incoming_wrongs': pending_incoming,
                'cross_lesson_wrongs': cross_lesson_wrongs,
                'prev_wrong_ids': prev_wrong_ids,
                'method_links': method_links,
                'method_targets': sorted({m['id'] for links in method_links.values() for m in links if m['level'] not in ('后置', '待核')}
                                         | {p['method']['id'] for p in paper_targets if p['kid'] == kid and p['method']}),
                'prev_wrong_attributions': prev_wrong_attrs,
                'recent_wrong_count': recent_cnt,
                'doubts': kid_doubts,
                'question_prompts': kid_qprompts,
                'brief_signal': brief_signal,
                'existing_brief_level': existing_brief_level,
                'need_brief': need_brief,
                'history_ledger': ledger_out,
                'next_candidates': next_candidates,
                'pool': pool,
                'need_more': need_more,
                'retest_over_cap': retest_over_cap,
                'suggested_add': suggested_add,
            })
    due_reviews.sort(key=lambda x: (not x['need_more'], not x['need_brief'], x['due_date'], x['subject'], x['kid']))

    # 2.5) 快照新鲜度守卫：仅在使用默认快照路径时对比 desktop_profile IndexedDB 修改时间
    stale_warning = ''
    try:
        if snapshot_path.resolve() == DEFAULT_SNAPSHOT.resolve():
            snap_mtime = snapshot_path.stat().st_mtime
            idb_dir = ROOT / 'server' / 'data' / 'desktop_profile' / 'EBWebView' / 'Default' / 'IndexedDB'
            if idb_dir.is_dir():
                latest_idb_mtime = max(
                    (f.stat().st_mtime for f in idb_dir.rglob('*') if f.is_file()),
                    default=0.0,
                )
                if latest_idb_mtime - snap_mtime > 300:
                    snap_ts = datetime.datetime.fromtimestamp(snap_mtime).strftime('%Y-%m-%d %H:%M:%S')
                    idb_ts = datetime.datetime.fromtimestamp(latest_idb_mtime).strftime('%Y-%m-%d %H:%M:%S')
                    stale_warning = (
                        f'桌面端 IndexedDB 最近更新于 {idb_ts}，晚于 mobile_snapshot.json ({snap_ts})，'
                        '快照可能滞后（请打开并正常退出桌面客户端刷新同步）。'
                    )
    except OSError:
        pass

    # 3) 六科当前推进前沿（每科下 2 节尚未完成的 v3.1 课）
    frontier = []
    for sid in SUBJECTS:
        order = (curriculum.get(sid) or {}).get('order') or []
        picked = 0
        for kid in order:
            cur = curriculum.get(sid) or {}
            if kid in (cur.get('skipped') or {}):
                continue
            if sid == 'english' and (
                (kid.startswith('LISTEN-') and not settings.get('dailyListening')) or
                (kid.startswith('VOC-') and not settings.get('dailyVocabulary') and kid not in (cur.get('essential_vocab') or []))
            ):
                continue
            if kid not in lessons:
                continue
            if kid in learned_by_subj[sid]:
                continue
            pool = count_unseen_pool(sid, kid)
            frontier.append({
                'subject': sid,
                'kid': kid,
                'title': lessons[kid].get('title') or kid,
                'retest_total': pool['retest_total'],
                'unseen_fresh_total': pool['unseen_fresh_total'],
                'thin_retest': pool['unseen_fresh_total'] <= 2,
                'exam_methods': methods.get(kid, []),
            })
            picked += 1
            if picked >= 2:
                break

    # 同一课做到高轮次不会增加正课推进数。材料只读与真正提交分开，不能从计划估时推断投入。
    english_progress = {'first': [], 'review_count': 0, 'materials': [], 'planned': []}
    for key, c in en_ctxs.items():
        if not isinstance(c, dict) or not key.startswith(('K:', 'M:')):
            continue
        for row in [c] + (c.get('history') or []):
            if not isinstance(row, dict):
                continue
            at = row.get('completedAt') or (row.get('teaching') or {}).get('selfCheckedAt') or ''
            responses = row.get('responses') or {}
            last = max([at] + [r.get('at') or r.get('submittedAt') or '' for r in responses.values() if isinstance(r, dict)])
            if not last or last[:10] < recent_cutoff:
                continue
            if key.startswith('M:'):
                english_progress['materials'].append({'id': key[2:], 'submitted': len(responses), 'completed': bool(at)})
            elif at and at[:10] >= recent_cutoff:
                if int(row.get('round') or 1) > 1:
                    english_progress['review_count'] += 1
                elif key[2:] not in english_progress['first']:
                    english_progress['first'].append(key[2:])
    for day, plan in ((payload.get('studyFlow') or {}).get('days') or {}).items():
        if isinstance(plan, dict) and today.isoformat() <= day <= horizon_end.isoformat():
            for task in plan.get('items') or []:
                if isinstance(task, dict) and task.get('kind') == 'english-material' and task.get('ref'):
                    english_progress['planned'].append({'day': day, 'id': task['ref']})
    suspected_clone_count = sum(
        1 for r in due_reviews for nc in (r.get('next_candidates') or []) if nc.get('suspected_clone')
    )
    return {
        'ok': True,
        'snapshot_path': str(snapshot_path),
        'exported_at': snap.get('_exportedAt') or '',
        'stale_warning': stale_warning,
        'today': today.isoformat(),
        'horizon_end': horizon_end.isoformat(),
        'learned_counts': {s: len(learned_by_subj[s]) for s in SUBJECTS},
        'suspected_clone_count': suspected_clone_count,
        'recent_wrongs': recent_wrongs,
        'persistent_wrongs': persistent_wrongs,
        'cross_lesson_clusters': cross_lesson_clusters,
        'due_reviews': due_reviews,
        'frontier': frontier,
        'method_map_current': unified.get('exam_methods') == methods,
        'english_progress': english_progress,
        'paper_targets': paper_targets,
        'pending_doubts': pending_doubts,
    }


def _one_line(text: str) -> str:
    return re.sub(r'\s*\r?\n\s*', ' / ', str(text or '')).strip()


def render_markdown(report: dict) -> str:
    if not report.get('ok'):
        return f'[错误] {report.get("error")}'
    suspected_clone_count = report.get('suspected_clone_count', 0)
    clone_overview_mark = f'🚨 疑似克隆候选 {suspected_clone_count} 题' if suspected_clone_count else '✅ 疑似克隆候选 0 题'
    pw_list = report.get('persistent_wrongs') or []
    pw_mark = f'🔥 钉子户错题 {len(pw_list)} 题（建议拆解退役 {sum(1 for x in pw_list if x.get("suggest_retire"))} 题）' if pw_list else '✅ 钉子户错题 0 题'
    lines = [
        '# 每日学情与复习题池体检报告',
        f'- 快照导出时间：`{report["exported_at"] or "未知"}`',
        f'- 统计区间：`{report["today"]}` 至 `{report["horizon_end"]}`（含已逾期及进行中的复习课）',
        '- 各科已学课程数：' + ' / '.join(
            f'{SUBJECT_NAMES[s]} {report["learned_counts"][s]}' for s in SUBJECTS
        ),
        f'- 防漂移克隆体检：**{clone_overview_mark}** | 钉子户体检：**{pw_mark}**',
    ]
    if report.get('stale_warning'):
        lines.append(f'- ⚠️ 快照滞后提醒：{report["stale_warning"]}')
    lines.append('')

    need_list = [r for r in report['due_reviews'] if r['need_more']]
    need_brief_list = [r for r in report['due_reviews'] if r.get('need_brief')]
    lines.append(
        f'## 一、到期/进行中复习课题池与复习正文体检（共 {len(report["due_reviews"])} 课，'
        f'急需补题 {len(need_list)} 课，待编复习正文 {len(need_brief_list)} 课，'
        f'疑似克隆候选 {suspected_clone_count} 题）'
    )
    attr_src_labels = {
        'user': '学生调整',
        'ai-from-followup': 'AI结合追问',
        'ai': 'AI初归',
    }
    brief_labels = {
        'mastery_gap': '未掌握(建议核心重讲)',
        'mixed': '局部重讲+补漏',
        'slip_or_omission': '失误/遗漏(精准补漏)',
        'steady': '稳固(走轻量速览)',
    }
    if not report['due_reviews']:
        lines.append('- 近期无到期复习课。')
    else:
        for r in report['due_reviews']:
            p = r['pool']
            if r.get('retest_over_cap'):
                flag = f'🛑 retest 已达容量上限({p.get("retest_total")}/{p.get("retest_cap")})，勿盲目扩偏题'
            elif r['need_more']:
                flag = f'⚠️ 建议补 {r["suggested_add"]} 道 core 变式题'
            else:
                flag = '✅ 题池充足'
            sig_lbl = brief_labels.get(r.get('brief_signal'), r.get('brief_signal') or '')
            if r.get('existing_brief_level'):
                brief_tag = f'✅ 第{r["target_round"]}轮讲义已备({r["existing_brief_level"]})'
            elif r.get('need_brief'):
                brief_tag = f'📝 待编第{r["target_round"]}轮复习正文[{sig_lbl}]'
            else:
                brief_tag = f'· 复习正文[{sig_lbl}]'
            detail = (
                f'retest-core:{len(p.get("unseen_core_retest") or [])}, '
                f'retest-ext:{len(p.get("unseen_ext_retest") or [])}, '
                f'qb-core:{len(p.get("unseen_qbank5_core") or [])}, '
                f'qb-ext:{len(p.get("unseen_qbank5_ext") or [])}, '
                f'routed:{len(p["unseen_routed"])}'
            )
            wrong_tag = f' · 上轮本课错 {len(r["prev_wrong_ids"])} 题({",".join(r["prev_wrong_ids"])})' if r['prev_wrong_ids'] else ''
            extra_tags = ''
            if r.get('is_cooldown'):
                extra_tags += ' · ❄️冷却重启(锁core)'
            if r.get('incoming_wrongs'):
                extra_tags += f' · 📥转入错题 {len(r["incoming_wrongs"])} 题'
            if r.get('cross_lesson_wrongs'):
                extra_tags += f' · ↗️归他课错题 {len(r["cross_lesson_wrongs"])} 题(不打回本课)'
            lines.append(
                f'- [{SUBJECT_NAMES[r["subject"]]}] `{r["kid"]}` {r["title"]} '
                f'(第{r["round"]}轮→下轮第{r["target_round"]}轮 / 到期 {r["due_date"]}{wrong_tag}{extra_tags}) → '
                f'巩固可用core **{p.get("unseen_consolidate_core_total", 0)}** / 总新题 **{p["unseen_core_fresh_total"]}**（{detail}） · {flag} · {brief_tag}'
            )
            for pa in (r.get('prev_wrong_attributions') or []):
                src_lbl = attr_src_labels.get(pa.get('source'), pa.get('source') or '归因')
                lines.append(f'  - 错题归因 `{pa["qid"]}` [{src_lbl}]：{_one_line(pa["note"])}')
            for db in (r.get('doubts') or [])[:5]:
                st_lbl = '已解' if db.get('resolved') else ('框选疑惑' if db.get('kind') == 'region' else ('问AI疑惑' if db.get('kind') == 'ask' else '未解疑惑'))
                parts = []
                if db.get('id'):
                    parts.append(f'id=`{db["id"]}`')
                if db.get('note'):
                    parts.append(f'批注={_one_line(db["note"])}')
                if db.get('quote'):
                    parts.append(f'摘录={_one_line(db["quote"])}')
                if db.get('capture_path'):
                    parts.append(f'截图=`{db["capture_path"]}`')
                if db.get('qa'):
                    last_qa = db['qa'][-1]
                    parts.append(f'问AI({len(db["qa"])}轮)={_one_line(last_qa.get("q"))} -> {_one_line(last_qa.get("a")[:120])}')
                lines.append(f'  - 疑惑笔记 [{st_lbl}]：{" | ".join(parts)}')
            for qp in (r.get('question_prompts') or [])[:5]:
                lines.append(f'  - 单题追问 `{qp["qid"]}`：{" / ".join(_one_line(x) for x in qp["prompts"])}')
            ledger = r.get('history_ledger') or []
            if ledger:
                lines.append(f'  - 本课历史已出题账本（共 {len(ledger)} 题）：')
                for hrow in ledger:
                    r_tag = ','.join(f'r{x}' for x in (hrow.get('rounds') or []))
                    pat_tag = f'/pattern={hrow["pattern"]}' if hrow.get('pattern') else ''
                    t_tag = hrow.get('type') or '?'
                    lines.append(
                        f'    - `{hrow["id"]}` [{r_tag}/{t_tag}{pat_tag}]：{hrow.get("stem_preview") or ""}'
                    )
            for nc in (r.get('next_candidates') or []):
                tier_s = f'/{nc["tier"]}' if nc.get('tier') else ''
                diff_s = f'/{nc["difficulty"]}' if nc.get('difficulty') else ''
                pat_s = f'/pattern={nc["pattern"]}' if nc.get('pattern') else ''
                alert_s = f' {nc["clone_alert"]}' if nc.get('clone_alert') else ''
                syl_s = f' {nc["syllabus_alert"]}' if nc.get('syllabus_alert') else ''
                lines.append(f'  - 下轮候选 `{nc["id"]}` [{nc["type"]}/{nc["origin"]}{tier_s}{diff_s}{pat_s}]：{nc["stem"]}{alert_s}{syl_s}')

    lines.append('')
    lines.append(f'## 二、近 7 天错题与标疑明细（共 {len(report["recent_wrongs"])} 条）')
    if not report['recent_wrongs']:
        lines.append('- 近 7 天暂无错题/标疑记录。')
    else:
        for w in report['recent_wrongs'][:20]:
            extra = []
            if w.get('attribution') and w['attribution'].get('note'):
                src_lbl = attr_src_labels.get(w['attribution'].get('source'), w['attribution'].get('source') or '归因')
                extra.append(f'错题归因[{src_lbl}]={_one_line(w["attribution"]["note"])}')
            if w.get('marked_wrong_manually'):
                extra.append('学生自报误触/蒙对（原判对，手动改错）')
            if w.get('hint_used'):
                extra.append(f'使用提示(L{w.get("help_level") or 1})')
            if w.get('rubric_statuses'):
                extra.append(f'得分点状态=[{",".join(w["rubric_statuses"])}]' + ('(定向补答)' if w.get('partial_retry') else ''))
            if w.get('chosen_option'):
                extra.append(f'所选项=`{_one_line(w["chosen_option"])}`')
            elif w['wrong_value']:
                extra.append(f'我的作答=`{_one_line(w["wrong_value"])}`')
            if w.get('wrong_blanks'):
                wb_str = '；'.join(
                    f'第{b.get("index")}空=`{_one_line(b.get("answer") or "留空")}`'
                    for b in w['wrong_blanks'] if isinstance(b, dict)
                )
                if wb_str:
                    extra.append(f'错空={wb_str}')
            if w.get('mistake_spans'):
                ms_str = '；'.join(
                    f'[{"偏" if sp.get("level") == "partial" else "错"}{":" + _one_line(sp.get("tag")) if sp.get("tag") else ""}]`{_one_line(sp.get("quote"))}`'
                    for sp in w['mistake_spans'] if isinstance(sp, dict) and sp.get('quote')
                )
                if ms_str:
                    extra.append(f'错处定位={ms_str}')
            if w.get('missing_steps'):
                miss_str = '；'.join(_one_line(x) for x in w['missing_steps'] if x)
                if miss_str:
                    extra.append(f'漏写={miss_str}')
            if w.get('correct_option'):
                extra.append(f'正确项=`{_one_line(w["correct_option"])}`')
            elif w['standard_answer']:
                extra.append(f'标答=`{_one_line(w["standard_answer"])}`')
            if w['wrong_note']:
                extra.append(f'AI诊断={_one_line(w["wrong_note"])}')
            if w.get('kid_recent_wrong_count', 0) >= 2:
                extra.append(f'本课近7天共错{w["kid_recent_wrong_count"]}次')
            extra_str = (' | ' + '；'.join(extra)) if extra else ''
            lines.append(
                f'- [{SUBJECT_NAMES[w["subject"]]}] `{w["kid"]}` `{w["qid"]}` ({w["at"][:10] or "无日期"}): '
                f'{_one_line(w["stem"])}{extra_str}'
            )

    lines.append('')
    lines.append('## 三、各科下一阶段前沿课程（未学前 2 课）题池储备')
    for f in report['frontier']:
        mark = '（重测池偏薄，建议备题）' if f['thin_retest'] else ''
        lines.append(
            f'- [{SUBJECT_NAMES[f["subject"]]}] `{f["kid"]}` {f["title"]}: '
            f'retest={f["retest_total"]} / 可用新题={f["unseen_fresh_total"]} {mark}'
        )

    pending_doubts = report.get('pending_doubts') or []
    lines.append('')
    lines.append(f'## 四、待处理疑惑与课程改课批注清单（共 {len(pending_doubts)} 条，供 Gemini 直接读图改课）')
    if not pending_doubts:
        lines.append('- 暂无待处理的疑惑批注。')
    else:
        extra_subj = {'extracurricular': '课外拓展', 'general': '学习页'}
        for db in pending_doubts:
            sname = SUBJECT_NAMES.get(db.get('subject') or '') or extra_subj.get(db.get('subject') or '') or (db.get('subject') or '学习')
            kind_lbl = '框选批注' if db.get('kind') == 'region' else ('问AI提问' if db.get('kind') == 'ask' else '划词批注')
            loc_bits = []
            if db.get('id'):
                loc_bits.append(f'id=`{db["id"]}`')
            if db.get('section_title'):
                loc_bits.append(f'章节={_one_line(db["section_title"])}')
            if db.get('question_id'):
                loc_bits.append(f'题号=`{db["question_id"]}`')
            if db.get('figure_src'):
                loc_bits.append(f'插图=`{db["figure_src"]}`')
            loc_str = (' · ' + ' / '.join(loc_bits)) if loc_bits else ''
            lines.append(f'- [{sname}] `{db["kid"]}` {db["lesson_title"]} ({kind_lbl}{loc_str})')
            if db.get('note'):
                lines.append(f'  - 学生批注/提问：{_one_line(db["note"])}')
            if db.get('quote'):
                lines.append(f'  - 原文摘录：{_one_line(db["quote"])}')
            if db.get('capture_path'):
                ex_mark = '✅ 磁盘已就绪' if db.get('capture_exists') else '⚠️ 仅记录路径'
                lines.append(f'  - 手绘截图路径：`{db["capture_path"]}`（{ex_mark}）')
            for qa_i, qa in enumerate((db.get('qa') or [])[-3:], 1):
                q_s = _one_line(qa.get('q'))
                a_s = _one_line(qa.get('a'))
                img_s = '[附图]' if qa.get('had_image') else ''
                lines.append(f'  - 当场问 AI #{qa_i}{img_s}：问={q_s}' + (f' → 答={a_s}' if a_s else '（待回答/未返回）'))
            gr = db.get('gemini_review')
            if isinstance(gr, dict) and gr.get('status'):
                replied_tag = '（学生已补充回复）' if gr.get('repliedAt') else '（等待学生回复）'
                lines.append(f'  - 上次 Gemini 复核 [{gr["status"]}]{replied_tag}：{_one_line(gr.get("message"))}')

    lines.append('')
    lines.append(f'## 五、钉子户错题雷达（全历史错 ≥2 次且未通关，共 {len(pw_list)} 题）')
    if not pw_list:
        lines.append('- 暂无连错 2 轮以上的钉子户错题。')
    else:
        for pw in pw_list:
            r_str = ','.join(f'r{x}' for x in pw['wrong_rounds'])
            rub_str = f' · 得分点[{",".join(pw["last_rubric_statuses"])}]' if pw.get('last_rubric_statuses') else ''
            act_str = (
                f' · ✅ 已配置退役替身 `{pw["retire_retry_to"]}`' if pw.get('retire_retry_to')
                else (' · 🔧 建议用 `retire_retry_to` 拆解退役为单点短题' if pw.get('suggest_retire') else '')
            )
            lines.append(
                f'- [{SUBJECT_NAMES[pw["subject"]]}] `{pw["kid"]}` `{pw["qid"]}` '
                f'({pw["qtype"]} · 累计错 **{pw["wrong_times"]}** 次 @ {r_str}{rub_str}{act_str})：{pw["stem"]}'
            )

    clusters = report.get('cross_lesson_clusters') or []
    lines.append('')
    lines.append(f'## 六、跨课/高频共性错因聚类（近 7 天命中 ≥2 次，共 {len(clusters)} 类）')
    if not clusters:
        lines.append('- 近 7 天未发现高频重复错因模式。')
    else:
        for cl in clusters:
            scope = f'跨 {cl["lesson_count"]} 课' if cl['cross_lesson'] else '单课复发'
            lines.append(
                f'- [{SUBJECT_NAMES[cl["subject"]]}] **{cl["pattern_label"]}**'
                f'（{scope} · 命中 {cl["hit_count"]} 题：{", ".join(cl["examples"])}）'
            )
    english = report['english_progress']
    lines.extend(['', '## 英语推进与材料', '近期完成首学 ' + ('、'.join(english['first']) or '暂无记录') +
                  f" · 完成复习 {english['review_count']} 轮 · 材料只读不算作答。"])
    for m in english['materials']:
        lines.append(f"- {m['id']} · 提交 {m['submitted']} 题 · " + ('已记录学习' if m['completed'] else '进行中'))
    for m in english['planned']:
        lines.append(f"- {m['day']} 计划已有 {m['id']}，核对后再安排，勿重复加量。")
    lines.extend(['', '## 考法核对与试卷反馈', '按题号关联，须复核原题版本和小问。未关联不代表没教过。'])
    if not report.get('method_map_current'):
        lines.append('台账与客户端产物尚未同步，交付前重建统一课程。')
    for p in report.get('paper_targets', []):
        m = p['method']
        lines.append(f"- 卷面补习 {p['kid'] or '知识点待核'} · " +
                     (m['id'] + ' ' + m['name'] if m else '具体考法待核') +
                     f" · {p['status']} · 错因 {p['cause']} · {p['source']}")
    for row in report.get('due_reviews', []):
        held = row['pool']['held_retest']
        if held:
            lines.append(f"- {row['kid']} 后置或待核，不计可用新题 " + '、'.join(held))
        if row['assigned_incoming']:
            lines.append(f"- {row['kid']} 本轮已分配转入题 " + '、'.join(row['assigned_incoming']) + '，另查是否作答，不重复派发')
        familiar = [qid for qid, v in row['previous_exposure'].items() if v in ('retry', 'seen')]
        if familiar:
            lines.append(f"- {row['kid']} 上轮回炉或熟题 " + '、'.join(familiar) + '，不能据此判定陌生题通过')
        for qid, links in row['method_links'].items():
            label = '、'.join(m['id'] + ' ' + m['name'] + '（' + m['level'] + '）' for m in links)
            lines.append(f"- {qid} 可能涉及 {label or '未关联，查原题'}")
        for target in row['method_targets']:
            matches = [c['id'] for c in row['next_candidates'] if target in c['methods'] and not c['method_hold']]
            lines.append(f"- {target} 同一步候选 {', '.join(matches) or '本次候选中未找到，另查可用题'}")
    for f in report.get('frontier', []):
        rows = f['exam_methods']
        gaps = [m['id'] for m in rows if m['level'] == '核心' and not all(m[k] for k in ('examples','practice','retest'))]
        note = '待拆解' if not rows else f"已登记 {len(rows)} 项"
        lines.append(f"- 正课 {f['kid']} · {note}" + (' · 核心缺引用 ' + '、'.join(gaps) if gaps else ''))
    return '\n'.join(lines)


def main():
    ap = argparse.ArgumentParser(description='读取本地学情快照并生成复习题池与错因体检报告')
    ap.add_argument('--snapshot', default=str(DEFAULT_SNAPSHOT), help='学情快照 JSON 路径')
    ap.add_argument('--date', default='', help='基准日期 YYYY-MM-DD（默认今天）')
    ap.add_argument('--days', type=int, default=2, help='向前/向后扫描未来几天到期的复习课（默认 2）')
    ap.add_argument('--json', action='store_true', help='输出机器可读 JSON')
    args = ap.parse_args()

    today = parse_day(args.date) if args.date else datetime.date.today()
    if today is None:
        print(f'[错误] 无效日期格式: {args.date}', file=sys.stderr)
        sys.exit(2)

    report = analyze(Path(args.snapshot), today, max(0, args.days))
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print(render_markdown(report))
    if not report.get('ok'):
        sys.exit(1)


if __name__ == '__main__':
    main()
