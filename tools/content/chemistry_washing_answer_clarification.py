"""Version one reviewed washing-test answer without rewriting frozen sources.

The inverse is only a compatibility input for pinned, older guide adapters. It
validates the entire restored chemistry record, so it cannot conceal other drift.
"""
from copy import deepcopy
from pathlib import Path
import hashlib
import json

D = json.loads(Path(__file__).with_name('chemistry_washing_answer_clarification_revision.json').read_text(encoding='utf-8'))
KID = D['knowledge_id']
QID = D['question_id']
VERSION = D['version']
KEY = 'washing_answer_clarification'


def canonical(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def target(cards):
    matches = [card for card in cards if card.get('id') == KID]
    if len(matches) != 1:
        raise ValueError('Missing or duplicate washing-answer source card')
    return matches[0]


def revision():
    return {'version': VERSION, 'date': D['date'],
            'previous_answer': D['previous_answer'], 'reason': D['reason'],
            'explanation_changed': True, 'prompt_changed': False,
            'context_changed': False, 'human_reviewed': False}


def record():
    return {'version': VERSION, 'date': D['date'], 'card_id': KID,
            'question_id': QID, 'method': 'post_load_exact_match',
            'field': 'examples[0].analysis / question.answer',
            'previous_answer': D['previous_answer'], 'corrected_answer': D['answer'],
            'reason': D['reason'], 'review_source': D['review_source'],
            'original_package_and_frozen_submissions_preserved': True,
            'human_reviewed': False}


def card_after():
    out = deepcopy(D['card_before'])
    example = out['examples'][0]
    if example['analysis'] != D['previous_answer'] or 'answer_revision' in example:
        raise ValueError('Washing source revision anchor mismatch')
    example['analysis'] = D['answer']
    example['answer_revision'] = revision()
    return out


def question_after():
    out = deepcopy(D['question_before'])
    if out['answer'] != D['previous_answer'] or 'answer_revision' in out:
        raise ValueError('Washing question revision anchor mismatch')
    out['answer'] = D['answer']
    out['answer_revision'] = revision()
    return out


def project_chemistry(data, after=False):
    """Return a validated deep copy of the exact old or corrected chemistry.

    Accept only the complete old state or complete versioned new state. Partial
    changes, lost history, prompt/context changes and unrelated content changes
    fail closed. No caller-owned object or historical learner record is mutated.
    Older guide adapters must receive after=False; the learner uses after=True.
    """
    out = deepcopy(data)
    card = target(out.get('cards', []))
    question = out.get('questions', {}).get(QID)
    old = (card == D['card_before'] and question == D['question_before']
           and out.get('version') == D['chemistry_version_before'] and KEY not in out)
    new = (card == card_after() and question == question_after()
           and out.get('version') == D['chemistry_version_before'] + '+' + VERSION
           and out.get(KEY) == record())
    if not (old or new):
        raise ValueError('Unknown or partial washing-answer revision; no changes applied')
    card.clear()
    card.update(deepcopy(D['card_before']))
    out['questions'][QID] = deepcopy(D['question_before'])
    out['version'] = D['chemistry_version_before']
    out.pop(KEY, None)
    if canonical(out) != D['chemistry_sha256_before']:
        raise ValueError('Chemistry changed outside the reviewed washing-answer correction')
    if after:
        card.clear()
        card.update(card_after())
        out['questions'][QID] = question_after()
        out['version'] += '+' + VERSION
        out[KEY] = record()
    return out
