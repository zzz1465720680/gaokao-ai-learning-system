"""Validate revised author sources and carry exact prior text into generated mirrors.

This module never repairs generated prose. kbdata/qbdata remain authoritative.
Every applicable entity is checked before any metadata/version mutation; unknown,
partially propagated, duplicate or conflicting provenance fails closed.
"""
from copy import deepcopy
import hashlib
import json
from pathlib import Path

DOCUMENT = json.loads(Path(__file__).with_suffix('.json').read_text(encoding='utf-8'))
RECOVERED = json.loads(Path(__file__).with_name('english_foundation_recovered_revisions.json').read_text(encoding='utf-8'))
VERSION = DOCUMENT['version']
KEY = 'foundation_condition_revisions'
ROOT = Path(__file__).resolve().parents[2]


def value(owner, path):
    for key in path:
        if isinstance(key, int):
            if not isinstance(owner, list) or not 0 <= key < len(owner):
                raise ValueError('Missing list target')
        elif not isinstance(owner, dict) or key not in owner:
            raise ValueError('Missing field target')
        owner = owner[key]
    return owner


def record(spec, document=DOCUMENT):
    return dict(deepcopy(spec), version=document['version'], date=document['date'],
                method='verified_source_edit', human_reviewed=False,
                independent_review_status=document['independent_review_status'],
                history_policy='Earlier attempts and scores are not regraded or rewritten.')


def _check_record(owner, expected):
    records = owner.get(KEY, [])
    if (not isinstance(records, list)
            or any(not isinstance(r, dict) or not r.get('id') for r in records)
            or len({r['id'] for r in records}) != len(records)):
        raise ValueError('Malformed or duplicate foundation revision provenance')
    matches = [r for r in records if r['id'] == expected['id']]
    if matches and matches != [expected]:
        raise ValueError(expected['id'] + ': conflicting provenance; no changes applied')
    return bool(matches)


def carry_revisions(kind, owners):
    """Atomic metadata attachment across the complete revised KB/question set."""
    pending = []
    key = 'id' if kind == 'kb' else 'question_id'
    tips = json.loads((ROOT/'tools/kb/memory_tips.json').read_text())['tips'] if kind == 'kb' else {}
    for spec in DOCUMENT['revisions']:
        if spec['kind'] != kind:
            continue
        matches = [o for o in owners if o.get(key) == spec['entity_id']]
        if len(matches) != 1:
            raise ValueError(spec['entity_id'] + ': missing or duplicate identity')
        owner = matches[0]
        if any(owner.get(k) != v for k, v in spec['anchors'].items()):
            raise ValueError(spec['entity_id'] + ': ID, answer or source anchor drift')
        if any(value(owner, f['path']) != f['after'] for f in spec['fields']):
            raise ValueError(spec['entity_id'] + ': revised source not fully propagated')
        if kind == 'kb' and tips.get(spec['entity_id']) != spec['memory_tip']['after']:
            raise ValueError(spec['entity_id'] + ': memory tip source drift')
        expected = record(spec)
        existing = _check_record(owner, expected)
        target_version = (spec['previous_version'] + '+' + VERSION) if kind == 'question' else None
        if kind == 'question' and owner.get('version') != (target_version if existing else spec['previous_version']):
            raise ValueError(spec['entity_id'] + ': unproven or conflicting version')
        note = spec['reason'] + ' 原题文本、作答和当时评分保留；本次未改答案键。'
        if kind == 'question' and owner.get('correction_note') not in ([note] if existing else [None]):
            raise ValueError(spec['entity_id'] + ': correction note/provenance mismatch')
        if owner.get('foundation_condition_version') not in ([VERSION] if existing else [None]):
            raise ValueError(spec['entity_id'] + ': version/provenance mismatch')
        pending.append((owner, expected, existing, target_version))
    for owner, expected, existing, target_version in pending:
        if existing:
            continue
        owner.setdefault(KEY, []).append(deepcopy(expected))
        owner['foundation_condition_version'] = VERSION
        if target_version:
            owner['version'] = target_version
            owner['correction_note'] = expected['reason'] + ' 原题文本、作答和当时评分保留；本次未改答案键。'
            # Only revised items get a new hash; original questions are untouched.
            payload = {k: v for k, v in owner.items() if k != 'content_hash'}
            owner['content_hash'] = hashlib.sha256(json.dumps(payload, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    return owners


def carry_recovered_revisions(examples_by_knowledge):
    pending = []
    for spec in RECOVERED['revisions']:
        owner = examples_by_knowledge.get(spec['entity_id'])
        if not isinstance(owner, dict):
            raise ValueError(spec['entity_id'] + ': recovered examples absent')
        for field in spec['fields']:
            if value(owner, field['path']) != field['after']:
                raise ValueError(spec['id'] + ': recovered source correction missing')
        example = value(owner, spec['fields'][0]['path'][:2])
        if example.get('problem') != spec['anchors']['problem']:
            raise ValueError(spec['id'] + ': recovered example identity drift')
        expected = record(spec, RECOVERED)
        pending.append((example, expected, _check_record(example, expected)))
    for example, expected, existing in pending:
        if not existing:
            example.setdefault(KEY, []).append(deepcopy(expected))
    return examples_by_knowledge


def build_sample_mirrors(entries):
    """Rebuild only the matching legacy sample fields from validated KB sources."""
    source = {e['id']: e for e in entries}
    pending = []
    for filename in ['英语知识库_前20条真实数据.json', '英语知识库_精选卡片样例.json']:
        path = ROOT/'tools/kb_sample_pack'/filename
        data = json.loads(path.read_text(encoding='utf-8'))
        rows = data.get('entries', data.get('sample_entries'))
        for spec in DOCUMENT['revisions']:
            if spec['kind'] != 'kb':
                continue
            matches = [e for e in rows if e.get('id') == spec['entity_id']]
            if not matches:
                continue
            if len(matches) != 1:
                raise ValueError(filename + ': duplicate sample identity')
            sample = matches[0]
            before = [f['before'] for f in spec['fields']]
            after = [f['after'] for f in spec['fields']]
            actual = [value(sample, f['path']) for f in spec['fields']]
            existing = _check_record(sample, record(spec))
            if not ((actual == before and not existing) or (actual == after and existing)):
                raise ValueError(filename + ': partial or unproven sample contents')
            for field in spec['fields']:
                sample[field['path'][0]] = deepcopy(source[spec['entity_id']][field['path'][0]])
            sample[KEY] = deepcopy(source[spec['entity_id']][KEY])
            sample['foundation_condition_version'] = VERSION
            if 'memory_tips' in sample:
                sample['memory_tips'] = spec['memory_tip']['after']
        data['meta']['foundation_condition_version'] = VERSION
        pending.append((path, json.dumps(data, ensure_ascii=False, indent=2)+'\n'))
    for path, text in pending:
        path.write_text(text, encoding='utf-8')


def refresh_course_lessons(course, entries):
    """Refresh the three source-derived lessons while paused assets stay untouched.

The existing full course builder requires missing legacy listening files in the
recovery checkout. This narrow mode carries source edits only; it does not claim
that missing audio was rebuilt, verified, or recovered.
"""
    old_version = 'content-20260920-v1'
    new_version = old_version + '+' + VERSION
    course_version = course.get('meta', {}).get('version')
    if course_version not in (old_version, new_version):
        raise ValueError('Unknown course content version; no changes applied')
    already_updated = course_version == new_version
    source = {e['id']: e for e in entries}
    lesson_ids = [l.get('id') for l in course.get('lessons', [])]
    stats = course.get('meta', {}).get('stats', {})
    if (len(lesson_ids) != len(source) or set(lesson_ids) != set(source)
            or stats.get('lesson_count') != len(lesson_ids)):
        raise ValueError('Incomplete or duplicate course lesson input')
    questions, materials = course.get('questions'), course.get('materials')
    if (not isinstance(questions, dict) or stats.get('question_count') != len(questions)
            or not isinstance(materials, dict) or stats.get('material_count') != len(materials)
            or not isinstance(course.get('day_bindings'), dict)):
        raise ValueError('Incomplete course questions, materials or day bindings')
    if any(q.get('id') != qid or q.get('knowledge_id') not in source for qid, q in questions.items()):
        raise ValueError('Course question identity or knowledge binding drift')
    if any(qid not in questions for lesson in course['lessons'] for qid in lesson.get('question_ids', [])):
        raise ValueError('Course lesson references missing question')
    if any(qid not in questions for material in materials.values() for qid in material.get('question_ids', [])):
        raise ValueError('Course material references missing question')
    mapping = {'rules':'rules', 'conditions':'conditions', 'formula':'formula',
               'vsSimilar':'comparisons', 'negatives':'negative_examples'}
    pending = []
    for spec in DOCUMENT['revisions']:
        if spec['kind'] != 'kb':
            continue
        matches = [l for l in course['lessons'] if l.get('id') == spec['entity_id']]
        if len(matches) != 1:
            raise ValueError(spec['entity_id'] + ': missing/duplicate course lesson')
        lesson = matches[0]
        revised = deepcopy(lesson)
        fields = [f for f in spec['fields'] if f['path'][0] in mapping]
        actual = [lesson.get(mapping[f['path'][0]]) for f in fields]
        before = [f['before'] for f in fields]
        after = [f['after'] for f in fields]
        expected_record = record(spec)
        existing = _check_record(lesson, expected_record)
        expected_version = new_version if already_updated else old_version
        if lesson.get('version') != expected_version:
            raise ValueError(spec['entity_id'] + ': lesson/course version mismatch; no changes applied')
        if already_updated:
            provenance_matches = (lesson.get(KEY) == [expected_record]
                                  and lesson.get('foundation_condition_version') == VERSION)
            if not (actual == after and existing and provenance_matches):
                raise ValueError(spec['entity_id'] + ': partial or conflicting updated lesson identity')
        elif (actual != before or existing or KEY in lesson
              or 'foundation_condition_version' in lesson):
            raise ValueError(spec['entity_id'] + ': partial or unproven original lesson identity')
        if (source[spec['entity_id']].get(KEY) != [expected_record]
                or source[spec['entity_id']].get('foundation_condition_version') != VERSION):
            raise ValueError(spec['entity_id'] + ': conflicting source revision identity')
        for field in fields:
            name = field['path'][0]
            if source[spec['entity_id']][name] != field['after']:
                raise ValueError(spec['entity_id'] + ': lesson source drift')
            revised[mapping[name]] = deepcopy(source[spec['entity_id']][name])
        revised[KEY] = deepcopy(source[spec['entity_id']][KEY])
        revised['foundation_condition_version'] = VERSION
        revised['version'] = new_version
        pending.append((lesson, revised))
    for lesson, revised in pending:
        lesson.clear()
        lesson.update(revised)
    course['meta']['version'] = new_version
    return course
