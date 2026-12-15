#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/doubt_triage.py — 晚间复习课疑惑三态复核回写工具（写入 server/data/doubt_reviews.json）。

供每晚排复习课的 Gemini 代理在审查 `analyze_study_snapshot.py` 报告后调用，
客户端下次启动或刷新时自动拉取 `/api/doubts/reviews` 并应用到本机疑惑列表：
  1. resolve : 结合当场问 AI 对话或后续作答确认已解决 -> 客户端自动移出未解疑惑并归档
  2. brief   : 记录复习课回应了哪个问题及对应轮次，仅供晚间备课核对，课堂不显示回执
  3. clarify : 圈画或提问意图不明时写一句具体追问，学生展开“本课疑惑”即可补充说明

用法（Windows 一律加 -X utf8）：
  python -X utf8 tools/doubt_triage.py resolve <doubt_id> --message "说明"
  python -X utf8 tools/doubt_triage.py brief   <doubt_id> --round 2 --message "用服务站选址对比两个量词的先后顺序"
  python -X utf8 tools/doubt_triage.py clarify <doubt_id> --message "没看清你想问哪一步，方便补充吗？"
  python -X utf8 tools/doubt_triage.py list
  python -X utf8 tools/doubt_triage.py remove  <doubt_id>
"""

import argparse
import datetime
import json
import os
import re
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / 'server' / 'data'
DEFAULT_REVIEWS = DATA_DIR / 'doubt_reviews.json'
DEFAULT_SNAPSHOT = DATA_DIR / 'mobile_snapshot.json'
VALID_ID_RE = re.compile(r'^[A-Za-z0-9_-]{3,80}$')


def now_iso() -> str:
    return datetime.datetime.now(datetime.timezone.utc).astimezone().isoformat(timespec='seconds')


def load_reviews(path: Path) -> dict:
    if not path.is_file():
        return {'version': 1, 'updatedAt': '', 'items': {}}
    try:
        raw = json.loads(path.read_text(encoding='utf-8'))
    except Exception:
        return {'version': 1, 'updatedAt': '', 'items': {}}
    if not isinstance(raw, dict):
        return {'version': 1, 'updatedAt': '', 'items': {}}
    items = raw.get('items') if isinstance(raw.get('items'), dict) else {}
    return {
        'version': int(raw.get('version') or 1),
        'updatedAt': str(raw.get('updatedAt') or ''),
        'items': dict(items),
    }


def save_reviews(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    data['version'] = 1
    data['updatedAt'] = now_iso()
    raw = json.dumps(data, ensure_ascii=False, indent=2) + '\n'
    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=str(path.parent), delete=False, newline='\n') as f:
            temp_path = f.name
            f.write(raw)
            f.flush()
            os.fsync(f.fileno())
        os.replace(temp_path, str(path))
    finally:
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except OSError:
                pass


def lookup_course_key_from_snapshot(snapshot_path: Path, doubt_id: str) -> str:
    if not snapshot_path.is_file():
        return ''
    try:
        snap = json.loads(snapshot_path.read_text(encoding='utf-8'))
    except Exception:
        return ''
    payload = snap.get('payload') if isinstance(snap, dict) else None
    doubts = (payload or {}).get('studyDoubts') if isinstance(payload, dict) else None
    if not isinstance(doubts, list):
        return ''
    for item in doubts:
        if isinstance(item, dict) and str(item.get('id') or '') == doubt_id:
            return str(item.get('courseKey') or '').strip()
    return ''


def set_triage(reviews_path: Path, snapshot_path: Path, doubt_id: str, status: str, message: str,
               course_key: str = '', target_round: int = 0) -> dict:
    did = str(doubt_id or '').strip()
    if not VALID_ID_RE.match(did):
        raise ValueError(f'无效的疑惑 ID: {doubt_id!r}')
    if status not in ('resolved', 'review_brief', 'clarify'):
        raise ValueError(f'无效的状态: {status!r}')
    msg = str(message or '').strip()[:800]
    if status == 'clarify' and not msg:
        raise ValueError('clarify 留言必须提供非空 --message 说明你想追问的内容。')
    ck = str(course_key or '').strip()[:180] or lookup_course_key_from_snapshot(snapshot_path, did)
    data = load_reviews(reviews_path)
    entry = {
        'id': did,
        'courseKey': ck,
        'status': status,
        'message': msg,
        'reviewedAt': now_iso(),
    }
    if target_round and int(target_round) > 0:
        entry['targetRound'] = int(target_round)
    data['items'][did] = entry
    save_reviews(reviews_path, data)
    return entry


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description='晚间复习课疑惑三态复核回写工具（server/data/doubt_reviews.json）')
    ap.add_argument('--reviews', default=str(DEFAULT_REVIEWS), help='复核结果 JSON 路径')
    ap.add_argument('--snapshot', default=str(DEFAULT_SNAPSHOT), help='学情快照路径（用于自动反查 courseKey）')
    sub = ap.add_subparsers(dest='cmd', required=True)

    p_res = sub.add_parser('resolve', help='确认疑惑已解决，客户端下次同步自动移出未解疑惑')
    p_res.add_argument('doubt_id')
    p_res.add_argument('--course-key', default='')
    p_res.add_argument('--message', default='已结合问 AI 对话确认弄懂，自动归档。')

    p_brf = sub.add_parser('brief', help='登记疑惑对应的复习讲义，课堂不显示此回执')
    p_brf.add_argument('doubt_id')
    p_brf.add_argument('--course-key', default='')
    p_brf.add_argument('--round', type=int, default=0, help='目标复习轮次号')
    p_brf.add_argument('--message', required=True, help='供备课核对的简明说明')

    p_clr = sub.add_parser('clarify', help='未看懂学生提问，直接在疑惑里留言追问')
    p_clr.add_argument('doubt_id')
    p_clr.add_argument('--course-key', default='')
    p_clr.add_argument('--message', required=True, help='留给学生的清晰追问留言')

    sub.add_parser('list', help='查看当前全部复核/留言记录')

    p_rm = sub.add_parser('remove', help='移除一条复核记录')
    p_rm.add_argument('doubt_id')

    args = ap.parse_args(argv)
    reviews_path = Path(args.reviews)
    snapshot_path = Path(args.snapshot)

    if args.cmd == 'list':
        data = load_reviews(reviews_path)
        items = data.get('items') or {}
        if not items:
            print('暂无疑惑复核记录。')
            return 0
        for did, row in items.items():
            st = row.get('status', '')
            ck = row.get('courseKey', '')
            msg = row.get('message', '')
            at = row.get('reviewedAt', '')
            print(f'- {did} [{st}] ({ck or "auto"}) @ {at}: {msg}')
        return 0

    if args.cmd == 'remove':
        data = load_reviews(reviews_path)
        removed = data['items'].pop(args.doubt_id, None)
        if removed is None:
            print(f'未找到记录：{args.doubt_id}', file=sys.stderr)
            return 1
        save_reviews(reviews_path, data)
        print(f'已移除复核记录：{args.doubt_id}')
        return 0

    status_map = {'resolve': 'resolved', 'brief': 'review_brief', 'clarify': 'clarify'}
    try:
        entry = set_triage(
            reviews_path=reviews_path,
            snapshot_path=snapshot_path,
            doubt_id=args.doubt_id,
            status=status_map[args.cmd],
            message=args.message,
            course_key=getattr(args, 'course_key', ''),
            target_round=getattr(args, 'round', 0),
        )
    except ValueError as exc:
        print(f'[错误] {exc}', file=sys.stderr)
        return 2

    print(f'[已写入] {entry["id"]} -> {entry["status"]} (courseKey={entry["courseKey"] or "scan"})')
    if entry.get('message'):
        print(f'  留言：{entry["message"]}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
