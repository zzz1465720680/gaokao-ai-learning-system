"""Guarded, independently content-reviewed corrections to five source-model statements.

Apply to loaded cards before question generation; never rewrite raw packages.
Every applicable target is validated before any mutation. The second phase only
attaches provenance after checking that builders propagated the corrected words.
Neither phase changes IDs, numerical answers, or prior revision fields.
"""
from copy import deepcopy
import json
from pathlib import Path

DOCUMENT = json.loads(Path(__file__).with_suffix('.json').read_text(encoding='utf-8'))
SPECS = tuple(DOCUMENT['corrections'])
REVISION_KEY = 'model_condition_revisions'
REVIEW_STATUS = DOCUMENT.get('independent_review', {}).get('status', 'pending')


def _value(owner, path):
    try:
        for key in path:
            if isinstance(key, int):
                if not isinstance(owner, list) or not 0 <= key < len(owner):
                    raise ValueError('Missing list target')
            elif not isinstance(owner, dict) or key not in owner:
                raise ValueError('Missing field target')
            owner = owner[key]
        return owner
    except (KeyError, TypeError, IndexError) as error:
        raise ValueError('Missing correction target') from error


def _owner(cards, card_id):
    owners = [c for c in cards if isinstance(c, dict) and c.get('id') == card_id]
    if len(owners) != 1:
        raise ValueError(card_id + ': missing or duplicate card')
    return owners[0]


def _records(owner):
    records = owner.get(REVISION_KEY, [])
    if not isinstance(records, list) or any(not isinstance(r, dict) or not r.get('id') for r in records):
        raise ValueError('Malformed model-condition provenance')
    if len({r['id'] for r in records}) != len(records):
        raise ValueError('Duplicate model-condition provenance')
    return records


def revision(spec):
    return {
        'id': spec['id'], 'version': DOCUMENT['version'], 'date': DOCUMENT['date'],
        'classification': spec['classification'], 'method': 'post_load_exact_match',
        'card_id': spec['card_id'], 'fields': deepcopy(spec['fields']),
        'reason': spec['reason'], 'references': list(spec['references']),
        'audit_source': deepcopy(spec['audit_source']),
        'numerical_answers_changed': False, 'calculation_error': False,
        'review_level': 'author_ai', 'human_reviewed': False,
        'independent_review_status': REVIEW_STATUS,
    }


def apply_model_condition_clarifications(subject, cards):
    """Atomic across all matching source edits, strictly idempotent with history."""
    pending = []
    for spec in SPECS:
        if spec['subject'] != subject:
            continue
        card = _owner(cards, spec['card_id'])
        for anchor in spec['anchors']:
            if _value(card, anchor['path']) != anchor['value']:
                raise ValueError(spec['id'] + ': source anchor drift; no edits applied')
        values = [_value(card, f['path']) for f in spec['fields']]
        old = values == [f['before'] for f in spec['fields']]
        new = values == [f['after'] for f in spec['fields']]
        expected = revision(spec)
        existing = [r for r in _records(card) if r['id'] == spec['id']]
        if not ((old and not existing) or (new and existing == [expected])):
            raise ValueError(spec['id'] + ': unknown, partial, or unproven content; no edits applied')
        for field in spec['fields']:
            if len(field['path']) == 3 and field['path'][0] == 'examples':
                example = _value(card, field['path'][:-1])
                kind = 'content_revision' if field['path'][2] == 'zh' else 'answer_revision'
                key = 'prompt' if kind == 'content_revision' else 'answer'
                native = _native_revision(spec, {key: field['before']}, {key: field['after']}, kind)
                if kind in example and (old or example[kind] != native):
                    raise ValueError(spec['id'] + ': conflicting source history; no edits applied')
        pending.append((card, spec, expected, old))
    audit = []
    for card, spec, expected, changed in pending:
        if changed:
            for field in spec['fields']:
                owner = _value(card, field['path'][:-1])
                owner[field['path'][-1]] = field['after']
            card.setdefault(REVISION_KEY, []).append(deepcopy(expected))
        audit.append(dict(deepcopy(expected), applied=changed))
    return audit



def _native_revision(spec, before, after, kind):
    record = {'version': DOCUMENT['version'], 'date': DOCUMENT['date'],
              'issue_id': spec['id'], 'reason': spec['reason'],
              'classification': spec['classification'], 'human_reviewed': False,
              'independent_review_status': REVIEW_STATUS, 'numerical_answers_changed': False}
    if kind == 'answer_revision':
        record.update(previous_answer=before['answer'], explanation_changed=True,
                      judgment_changed=False)
    else:
        record.update(previous_prompt=before['prompt'], answers_changed=False)
        if before.get('context') != after.get('context'):
            record['previous_context'] = before['context']
    return record


def _pending_native(pending, owner, key, expected, label):
    if key in owner and owner[key] != expected:
        raise ValueError(label + ': conflicting native revision; no metadata changed')
    pending.append((owner, key, expected, key not in owner))


def carry_model_condition_revisions(subject, cards, questions):
    """Validate source/question propagation, then atomically add question history.

There are no text replacements here: questions must already have been generated
from corrected source. A late question mismatch leaves all question metadata intact.
"""
    pending = []
    native_pending = []
    for spec in SPECS:
        if spec['subject'] != subject:
            continue
        card = _owner(cards, spec['card_id'])
        if [r for r in _records(card) if r['id'] == spec['id']] != [revision(spec)]:
            raise ValueError(spec['id'] + ': source revision missing or conflicting')
        if any(_value(card, f['path']) != f['after'] for f in spec['fields']):
            raise ValueError(spec['id'] + ': corrected source drift')
        if any(_value(card, a['path']) != a['value'] for a in spec['anchors']):
            raise ValueError(spec['id'] + ': source anchor drift')
        for field in spec['fields']:
            if len(field['path']) == 3 and field['path'][0] == 'examples':
                example = _value(card, field['path'][:-1])
                kind = 'content_revision' if field['path'][2] == 'zh' else 'answer_revision'
                key = 'prompt' if kind == 'content_revision' else 'answer'
                expected = _native_revision(spec, {key: field['before']}, {key: field['after']}, kind)
                _pending_native(native_pending, example, kind, expected, spec['id'])
        for target in spec['questions']:
            qid = target['question_id']
            question = questions.get(qid)
            if (not isinstance(question, dict) or question.get('id') != qid
                    or question.get('knowledge_id') != spec['card_id']):
                raise ValueError(qid + ': missing question or changed identity')
            if any(question.get(k) != value for k, value in target['expected_after'].items()):
                raise ValueError(qid + ': corrected words did not propagate')
            expected = {
                'id': spec['id'], 'version': DOCUMENT['version'], 'date': DOCUMENT['date'],
                'card_id': spec['card_id'], 'question_id': qid,
                'previous_fields': deepcopy(target['expected_before']),
                'corrected_fields': deepcopy(target['expected_after']),
                'shared_card_context_changed': spec['classification'] == 'optical_path_wavelength_convention_correction',
                'classification': spec['classification'], 'reason': spec['reason'],
                'numerical_answers_changed': False, 'calculation_error': False,
                'human_reviewed': False, 'independent_review_status': REVIEW_STATUS,
            }
            if not expected['shared_card_context_changed']:
                before, after = target['expected_before'], target['expected_after']
                for key in ['content_revision', 'answer_revision']:
                    changed = (before['answer'] != after['answer'] if key == 'answer_revision'
                               else any(before[k] != after[k] for k in ['prompt','context']))
                    if changed:
                        _pending_native(native_pending, question, key,
                                        _native_revision(spec, before, after, key), qid)
            existing = [r for r in _records(question) if r['id'] == spec['id']]
            if existing and existing != [expected]:
                raise ValueError(qid + ': conflicting question provenance')
            pending.append((question, expected, not existing))
    for owner, key, expected, changed in native_pending:
        if changed:
            owner[key] = deepcopy(expected)
    for question, expected, changed in pending:
        if changed:
            question.setdefault(REVISION_KEY, []).append(deepcopy(expected))
