"""Test-only inverse of the exact eight recovered e92460d question records.

Validate each complete recovered record before substituting its 859b291 snapshot.
Do not hide drift, remove records, normalize other questions, or migrate history.
"""
from copy import deepcopy
import json
from pathlib import Path

IDS = ('Q-GRAM-PART-000006', 'Q-GRAM-NFIN-000017') + tuple(
    'Q-GRAM-GER-%06d' % i for i in range(13, 19))
FIXTURE = json.loads((Path(__file__).parent / 'fixtures/nonfinite_recovery_baseline.json').read_text(encoding='utf-8'))


def baseline_question_view(rows):
    records = FIXTURE['records']
    if tuple(r['question_id'] for r in records) != IDS:
        raise ValueError('Nonfinite fixture must contain exactly the eight approved IDs')
    replacements = {}
    for record in records:
        qid, before, after = record['question_id'], record['before'], record['after']
        if before.get('question_id') != qid or after.get('question_id') != qid:
            raise ValueError(qid + ': fixture identity mismatch')
        matches = [q for q in rows if q.get('question_id') == qid]
        if len(matches) != 1 or matches[0] != after:
            raise ValueError(qid + ': missing, duplicate or drifted recovered record')
        replacements[qid] = before
    return [deepcopy(replacements.get(q.get('question_id'), q)) for q in rows]


def baseline_bank_bytes(bank):
    """Restore only those records, then use the current builder's exact format."""
    from time_perspective_scope import baseline_bank as before_time
    normalized = before_time(bank)
    normalized['questions'] = baseline_question_view(normalized['questions'])
    return ('// 自动生成，请勿手改；改题库请编辑 tools/qbdata/*.py 后运行 tools/build_qb.py\n'
            'window.QUESTION_BANK = ' + json.dumps(normalized, ensure_ascii=False, indent=1) + ';\n').encode('utf-8')
