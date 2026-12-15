"""Canonical item hashing recovered from the former science coverage auditor.

This module restores hash helpers only. It does not recreate lost review ledgers,
old Git commits, curriculum coverage claims, or a complete inventory build.
"""
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def sha(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True,
                                    separators=(',', ':')).encode()).hexdigest()


def dataset(text):
    match = re.search(r'window\.\w+\s*=\s*', text)
    if not match:
        raise ValueError('Missing generated dataset assignment')
    return json.loads(text[match.end():].strip().rstrip(';'))


def load(name):
    return dataset((ROOT / 'js/data' / (name + '.js')).read_text())


def original_example_payload(card, index):
    return {'example': card['examples'][index], 'definition': card.get('what', ''),
            'rules': card.get('rules', []), 'conditions': card.get('conditions', []),
            'formula': card.get('formula', ''),
            'preceding_example_prompts': [e['zh'] for e in card['examples'][:index]]}


def card_context_payload(card):
    return {key: card.get(key) for key in ('what', 'rules', 'conditions', 'formula')}


def review_entries(subject, questions, examples=False, cards=None):
    path = ROOT / 'tools/content/science_question_reviews' / (subject + '.json')
    data = json.loads(path.read_text())
    assert data['subject'] == subject and data['human_reviewed'] is False
    entries = {}
    id_key, hash_key = ('example_id', 'example_sha256') if examples else ('question_id', 'question_sha256')
    for entry in data.get('worked_example_reviews' if examples else 'reviews', []):
        qid = entry[id_key]
        assert qid in questions and qid not in entries, qid
        assert entry['status'] in ('re_solved_ok', 'needs_correction', 'corrected'), qid
        assert entry['review_level'] in ('author_ai', 'independent_ai'), qid
        assert entry['derivation'].strip() and entry['assumptions'].strip(), qid
        assert entry['conclusion'].strip() and entry['reviewed_at'].strip(), qid
        assert re.fullmatch(r'[0-9a-f]{64}', entry[hash_key]), qid
        if entry['status'] == 'corrected':
            assert entry.get('correction_source') and entry.get('original_' + hash_key), qid
        current = dict(entry, current_hash_matches=entry[hash_key] == sha(questions[qid]))
        if not examples and entry.get('card_context_sha256'):
            assert re.fullmatch(r'[0-9a-f]{64}', entry['card_context_sha256']), qid
            kid = questions[qid]['knowledge_id']
            assert cards is not None and kid in cards, qid
            current['current_context_matches'] = entry['card_context_sha256'] == sha(card_context_payload(cards[kid]))
            current['current_hash_matches'] = current['current_hash_matches'] and current['current_context_matches']
        entries[qid] = current
    return entries

