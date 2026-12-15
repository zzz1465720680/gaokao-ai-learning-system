#!/usr/bin/env python3
"""只读盘点 303 节课程的随堂练习重构进度与真题库复用机会（Wave 0 工具）。

用法：
  python -X utf8 tools/audit_practice_upgrade.py
  python -X utf8 tools/audit_practice_upgrade.py --subject physics --tier deep --limit 10
  python -X utf8 tools/audit_practice_upgrade.py --strict
"""

import argparse
import collections
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
LESSONS_ROOT = ROOT / 'content' / 'lessons'
QBANK_ROOT = ROOT / 'content' / 'question_bank'
SUBJECTS = ('english', 'math', 'physics', 'chemistry', 'biology', 'chinese')


def tier_of(est_minutes):
    if not isinstance(est_minutes, (int, float)) or est_minutes <= 20:
        return 'simple'
    if est_minutes <= 30:
        return 'medium'
    return 'deep'


def load_clean_qbank_by_kid():
    by_kid = collections.defaultdict(list)
    if not QBANK_ROOT.exists():
        return by_kid
    for jf in sorted(QBANK_ROOT.glob('*/*.json')):
        data = json.loads(jf.read_text(encoding='utf-8'))
        qs = data.get('questions') if isinstance(data, dict) else (data if isinstance(data, list) else [])
        for q in qs or []:
            if not isinstance(q, dict) or q.get('origin') == 'ai_archived':
                continue
            kid = q.get('knowledge_id') or q.get('kid')
            if kid:
                by_kid[kid].append({
                    'id': q.get('id', ''),
                    'type': q.get('type', ''),
                    'source': q.get('source', ''),
                    'file': str(jf.relative_to(ROOT)),
                })
    return by_kid


def audit_all():
    qbank = load_clean_qbank_by_kid()
    records = []
    for subj in SUBJECTS:
        sdir = LESSONS_ROOT / subj
        if not sdir.exists():
            continue
        for p in sorted(sdir.glob('*.json')):
            d = json.loads(p.read_text(encoding='utf-8'))
            kid = d.get('id', p.stem)
            est = d.get('estimated_minutes', 0)
            tier = tier_of(est)
            prac = d.get('practice') or []
            qs = d.get('questions') or []
            ret = d.get('retest') or []

            untyped_non_mcq = []
            open_in_req = []
            open_in_ret = []
            invalid_max_score = []

            for fn, items in (('questions', qs), ('retest', ret)):
                for q in items:
                    if not isinstance(q, dict):
                        continue
                    qid = q.get('id', '')
                    has_opts = isinstance(q.get('options'), list) and len(q['options']) > 0
                    explicit_t = q.get('type')
                    eff_t = explicit_t or ('mcq' if has_opts else 'fill')
                    if not has_opts and not explicit_t:
                        untyped_non_mcq.append(f'{fn}:{qid}')
                    if eff_t == 'open':
                        (open_in_req if fn == 'questions' else open_in_ret).append(qid)
                    if 'max_score' in q:
                        if eff_t != 'open':
                            invalid_max_score.append(f'{qid}:non-open-max_score')
                        elif not q.get('rubric'):
                            invalid_max_score.append(f'{qid}:open-scored-no-rubric')

            has_legacy = len(prac) > 0
            # 英语语法课（GRAM-*）与语文不强制配 open 大题（贴合全国新高考Ⅰ卷客观+语法填空形态，避免硬造捆绑式伪简答）
            require_open_for_deep = (
                subj in ('math', 'physics', 'chemistry', 'biology')
                and tier == 'deep'
            )
            deep_missing_open = (require_open_for_deep and len(open_in_req) == 0)
            needs_upgrade = has_legacy or bool(untyped_non_mcq) or deep_missing_open or bool(invalid_max_score)

            records.append({
                'subject': subj,
                'id': kid,
                'title': d.get('title', ''),
                'tier': tier,
                'estimated_minutes': est,
                'legacy_practice_count': len(prac),
                'questions_count': len(qs),
                'retest_count': len(ret),
                'open_in_questions': open_in_req,
                'open_in_retest': open_in_ret,
                'untyped_non_mcq': untyped_non_mcq,
                'invalid_max_score': invalid_max_score,
                'deep_missing_open': deep_missing_open,
                'qbank_matches': qbank.get(kid, []),
                'needs_upgrade': needs_upgrade,
                'path': str(p.relative_to(ROOT)),
            })
    return records


def main():
    parser = argparse.ArgumentParser(description='盘点课程随堂练习升级状态')
    parser.add_argument('--subject', choices=SUBJECTS, help='仅输出指定学科待改清单')
    parser.add_argument('--tier', choices=('simple', 'medium', 'deep'), help='按难易档位过滤')
    parser.add_argument('--limit', type=int, default=20, help='清单最大展示条数（默认 20，0 为全部）')
    parser.add_argument('--pending-only', action='store_true', help='仅显示待改课程')
    parser.add_argument('--strict', action='store_true', help='存在待改课程时返回退出码 1')
    parser.add_argument('--json', action='store_true', help='输出 JSON 格式')
    args = parser.parse_args()

    records = audit_all()
    if args.json:
        filtered = [
            r for r in records
            if (not args.subject or r['subject'] == args.subject)
            and (not args.tier or r['tier'] == args.tier)
            and (not args.pending_only or r['needs_upgrade'])
        ]
        if args.limit > 0:
            filtered = filtered[:args.limit]
        print(json.dumps(filtered, ensure_ascii=False, indent=2))
        return 1 if (args.strict and any(r['needs_upgrade'] for r in records)) else 0

    print('======================================================================')
    print('一轮复习随堂练习重构盘点报告 (audit_practice_upgrade.py)')
    print('======================================================================')
    print(f'{"学科":<10} {"总课":>4} {"已完成":>6} {"含旧practice":>12} {"无type题":>8} {"深入缺open":>10} {"分值异常":>8} {"有真题":>6}')
    print('-' * 70)
    totals = collections.Counter()
    for subj in SUBJECTS:
        rows = [r for r in records if r['subject'] == subj]
        if not rows:
            continue
        done = sum(1 for r in rows if not r['needs_upgrade'])
        leg = sum(1 for r in rows if r['legacy_practice_count'] > 0)
        unt = sum(len(r['untyped_non_mcq']) for r in rows)
        dmo = sum(1 for r in rows if r['deep_missing_open'])
        ims = sum(len(r['invalid_max_score']) for r in rows)
        qbm = sum(1 for r in rows if r['qbank_matches'])
        totals['total'] += len(rows)
        totals['done'] += done
        totals['leg'] += leg
        totals['unt'] += unt
        totals['dmo'] += dmo
        totals['ims'] += ims
        totals['qbm'] += qbm
        print(f'{subj:<10} {len(rows):>4} {done:>6} {leg:>12} {unt:>8} {dmo:>10} {ims:>8} {qbm:>6}')
    print('-' * 70)
    print(f'{"合计":<8} {totals["total"]:>4} {totals["done"]:>6} {totals["leg"]:>12} {totals["unt"]:>8} {totals["dmo"]:>10} {totals["ims"]:>8} {totals["qbm"]:>6}')

    filtered = [
        r for r in records
        if (not args.subject or r['subject'] == args.subject)
        and (not args.tier or r['tier'] == args.tier)
        and (not args.pending_only or r['needs_upgrade'])
    ]
    if args.subject or args.tier or args.pending_only:
        shown = filtered if args.limit == 0 else filtered[:args.limit]
        print(f'\n筛选清单（共 {len(filtered)} 课，展示 {len(shown)} 课）：')
        for r in shown:
            flags = []
            if r['legacy_practice_count']:
                flags.append(f'旧practice={r["legacy_practice_count"]}')
            if r['untyped_non_mcq']:
                flags.append(f'缺type={len(r["untyped_non_mcq"])}')
            if r['deep_missing_open']:
                flags.append('深入缺open')
            if r['invalid_max_score']:
                flags.append(f'分值异常={r["invalid_max_score"]}')
            qb_tag = f' | 真题x{len(r["qbank_matches"])}' if r['qbank_matches'] else ''
            status = ', '.join(flags) if flags else '已合规'
            print(f'  - {r["id"]:<16} [{r["tier"]:<6} {r["estimated_minutes"]:>2}m] {r["title"]} :: {status}{qb_tag}')

    has_pending = any(r['needs_upgrade'] for r in records)
    return 1 if (args.strict and has_pending) else 0


if __name__ == '__main__':
    sys.exit(main())
