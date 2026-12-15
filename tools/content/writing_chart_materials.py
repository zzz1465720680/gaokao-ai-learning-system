"""Bounded WRITE-0038 chart/material teaching and version-2 reference correction.

Every projection accepts only a complete frozen before or reviewed after state.
Unknown, mixed and unrelated changes fail before returning any modified data.
"""
from copy import deepcopy
from pathlib import Path
import hashlib
import json
import re
from .knowledge_consistency import objectives, MIRROR

HERE = Path(__file__).parent
D = json.loads((HERE / 'writing_chart_materials_revision.json').read_text(encoding='utf-8'))
B = json.loads((HERE / 'writing_chart_materials_baseline.json').read_text(encoding='utf-8'))
KID = D['knowledge_id']
VERSION = D['version']
KEY = 'writing_chart_materials_revision'


def canonical(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def target(rows):
    found = [row for row in rows if row.get('id') == KID]
    if len(found) != 1:
        raise ValueError('Missing/duplicate writing-chart-materials target')
    return found[0]


def amended(before):
    out = deepcopy(before)
    for revision in D['fields']:
        field = revision['field']
        if out.get(field) != revision['before']:
            raise ValueError('Frozen chart/material author anchor drift: ' + field)
        out[field] = deepcopy(revision['after'])
    out[KEY] = deepcopy(D['record'])
    return out


def source_after():
    return amended(B['source_before'])


def carry_revisions(entries):
    entry = target(entries)
    new = source_after()
    plain = deepcopy(new)
    plain.pop(KEY)
    if entry not in (plain, new):
        raise ValueError('Corrected chart/material author source drift; no metadata applied')
    entry[KEY] = deepcopy(D['record'])
    return entries


def knowledge_after():
    out = amended(B['knowledge_before'])
    out['learning_objectives'] = objectives(out)
    return out


def lesson_after():
    out = deepcopy(B['course_before'])
    card = knowledge_after()
    for src, dest in MIRROR.items():
        out[dest] = deepcopy(card[src])
    out['objectives'][0] = card['what']
    out['objectives'][2] = '先跟原短例和CW-09完整材料学习核对单位、比较基准与证据边界，再自愿完成原两道开放练习；参考非唯一，提交不自动判分。'
    out['practice_goal'] = '先分清数据事实、比较计算、可能解释与建议，再自愿完成原开放练习；已看参考后的作答记为复习，不冒充未见独立检测。'
    out['reflection_prompt'] = '说清一处数据的对象、单位和范围，并区分事实与推测；比较时检查基准，不把横截面差异写成时间变化。'
    out['version'] += '+' + VERSION
    out[KEY] = deepcopy(D['record'])
    return out


def _frozen(out, kind):
    if canonical(out) != B['sha256'][kind]:
        raise ValueError('Unrelated ' + kind + ' drift outside writing-chart-materials scope')


def project_kb(data, after):
    out = deepcopy(data)
    row = target(out['entries'])
    if row not in (B['knowledge_before'], knowledge_after()):
        raise ValueError('Unknown/partial writing-chart-materials knowledge state')
    row.clear()
    row.update(deepcopy(B['knowledge_before']))
    _frozen(out, 'kb')
    if after:
        row.clear()
        row.update(knowledge_after())
    return out


def course_meta():
    out = deepcopy(B['course_meta'])
    out['version'] += '+' + VERSION
    out[KEY] = VERSION
    return out


def _reference_state(data):
    states = set()
    for key, revisions in [('materials', D['material_revisions']), ('questions', D['question_revisions'])]:
        for revision in revisions:
            value = data[key].get(revision['id'])
            if value == revision['before']:
                states.add(False)
            elif value == revision['after']:
                states.add(True)
            else:
                raise ValueError('Unknown/partial chart material/question: ' + revision['id'])
    if len(states) != 1:
        raise ValueError('Mixed chart material/question reference versions')
    return states.pop()


def project_materials(data, after):
    """Normalize author-built references before the older projection chain."""
    _reference_state(data)
    out = deepcopy(data)
    for key, revisions in [('materials', D['material_revisions']), ('questions', D['question_revisions'])]:
        for revision in revisions:
            out[key][revision['id']] = deepcopy(revision['after' if after else 'before'])
    return out


def project_course(data, after):
    out = deepcopy(data)
    row = target(out['lessons'])
    old = row == B['course_before'] and out.get('meta') == B['course_meta'] and out.get('sources') == B['course_sources']
    new = row == lesson_after() and out.get('meta') == course_meta() and out.get('sources') == B['course_sources'] + [D['source']]
    if not (old or new):
        raise ValueError('Unknown/partial writing-chart-materials lesson/source state')
    if _reference_state(out) != new:
        raise ValueError('Mixed chart lesson and reference versions')
    out = project_materials(out, False)
    row = target(out['lessons'])
    row.clear()
    row.update(deepcopy(B['course_before']))
    out['meta'] = deepcopy(B['course_meta'])
    out['sources'] = deepcopy(B['course_sources'])
    _frozen(out, 'course')
    if after:
        out = project_materials(out, True)
        row = target(out['lessons'])
        row.clear()
        row.update(lesson_after())
        out['meta'] = course_meta()
        out['sources'].append(deepcopy(D['source']))
    return out


def teaching_meta():
    out = deepcopy(B['teaching_meta'])
    examples = D['guide']['examples']
    out['lessons'] += 1
    out['newly_enriched_lessons'] += 1
    out['worked_examples'] += len(examples)
    out['mapped_sentences'] += sum(len(e.get('sentence_maps', [])) for e in examples)
    out['sentence_parts'] += sum(len(m['parts']) for e in examples for m in e.get('sentence_maps', []))
    out['contextual_glosses'] += sum(len(e.get('glosses', [])) for e in examples)
    out['outline_extended_ids'] = out.get('outline_extended_ids', []) + [KID]
    out['recovery_scope'] += ' WRITE-0038 receives three newly authored chart/material demonstrations with original short-example positions preserved. CX-WRITE-0038-01 and CW-09-Q01 reference-only version-2 corrections preserve prompts, source data, question IDs and history; no new questions, formal assessment or exact recovery claimed.'
    return out


def project_teaching(data, after):
    out = deepcopy(data)
    present = KID in out['guides']
    if present and out['guides'][KID] != D['guide']:
        raise ValueError('Chart/material guide drift')
    if (out.get('version') != B['teaching_version'] + ('+' + VERSION if present else '')
            or out.get('meta') != (teaching_meta() if present else B['teaching_meta'])
            or out.get('sources') != B['teaching_sources'] + ([D['source']] if present else [])):
        raise ValueError('Chart/material metadata/source drift')
    out['guides'].pop(KID, None)
    out['version'] = B['teaching_version']
    out['meta'] = deepcopy(B['teaching_meta'])
    out['sources'] = deepcopy(B['teaching_sources'])
    _frozen(out, 'teaching')
    if after:
        out['guides'][KID] = deepcopy(D['guide'])
        out['version'] += '+' + VERSION
        out['meta'] = teaching_meta()
        out['sources'].append(deepcopy(D['source']))
    return out


def amend_author_entries(entries):
    row = target(entries)
    if row != B['source_before']:
        raise ValueError('Chart/material author source baseline drift')
    row.clear()
    row.update(source_after())
    return entries


def _author_material(revision, after):
    out = deepcopy(revision['after' if after else 'before'])
    for key in ('word_count', 'model_word_count', 'question_ids'):
        out.pop(key, None)
    questions = [r['after' if after else 'before'] for r in D['question_revisions'] if r['id'] in revision['before']['question_ids']]
    out['questions'] = deepcopy(questions)
    return out


def amend_writing_sources(materials, questions):
    """Validate all source anchors before applying either reference correction."""
    changes = []
    for revision in D['material_revisions']:
        found = [m for m in materials if m['id'] == revision['id']]
        if len(found) != 1 or found[0] != _author_material(revision, False):
            raise ValueError('Chart/material author material source drift: ' + revision['id'])
        changes.append((found[0], _author_material(revision, True)))
    material_qids = {qid for r in D['material_revisions'] for qid in r['before']['question_ids']}
    for revision in D['question_revisions']:
        if revision['id'] in material_qids:
            continue
        found = [q for q in questions if q['id'] == revision['id']]
        if len(found) != 1 or found[0] != revision['before']:
            raise ValueError('Chart/material author micro-question source drift: ' + revision['id'])
        changes.append((found[0], revision['after']))
    for row, value in changes:
        row.clear()
        row.update(deepcopy(value))
    return materials, questions


def validate_source():
    if KID != 'WRITE-0038' or VERSION != 'writing-chart-materials-20261003-v1':
        raise ValueError('Unexpected chart/material revision identity')
    if len(D['guide']['examples']) != 3:
        raise ValueError('Expected three chart/material worked examples')
    if {r['id'] for r in D['question_revisions']} != {'CX-WRITE-0038-01', 'CW-09-Q01'}:
        raise ValueError('Unexpected chart question revision scope')
    if {r['id'] for r in D['material_revisions']} != {'CW-09'}:
        raise ValueError('Unexpected chart material revision scope')
    for revision in D['question_revisions']:
        if revision['before'] != B['questions'][revision['id']]:
            raise ValueError('Chart question baseline anchor drift')
        permitted = {'answer', 'accepted', 'explain', 'rubric', 'version'}
        changed = {k for k in set(revision['before']) | set(revision['after']) if revision['before'].get(k) != revision['after'].get(k)}
        if (not changed <= permitted or revision['after']['version'] != '2'
                or revision['after']['accepted'] != [revision['after']['answer']]):
            raise ValueError('Chart question revision exceeds reference-only version-2 scope')
    for revision in D['material_revisions']:
        if revision['before'] != B['materials'][revision['id']]:
            raise ValueError('Chart material baseline anchor drift')
        permitted = {'model', 'model_word_count', 'scaffold', 'rubric', 'version'}
        changed = {k for k in set(revision['before']) | set(revision['after']) if revision['before'].get(k) != revision['after'].get(k)}
        if not changed <= permitted or revision['after']['version'] != '2':
            raise ValueError('Chart material revision exceeds reference-only scope')
        question = next(r['after'] for r in D['question_revisions'] if r['id'] == revision['id'] + '-Q01')
        if revision['after']['model'] != question['answer'] or revision['after']['rubric'] != question['rubric']:
            raise ValueError('Chart material and question reference drift')
        count = len(re.findall(r"\b[A-Za-z]+(?:['’-][A-Za-z]+)*\b", revision['after']['model']))
        if revision['after']['model_word_count'] != count:
            raise ValueError('Chart model word count drift')
    examples = source_after()['examples']
    if len(examples) != len(B['source_before']['examples']):
        raise ValueError('Original chart short-example positions changed')
    for before, after in zip(B['source_before']['examples'], examples):
        if any(before[field] != after[field] for field in ('en', 'zh')):
            raise ValueError('Original chart short-example wording changed')
    if D['guide']['review_question_ids'] != ['CX-WRITE-0038-01', 'CW-09-Q01']:
        raise ValueError('Chart review question IDs drift')
    if D['guide']['example_review_question_ids'] != [[], [], ['CX-WRITE-0038-01', 'CW-09-Q01']]:
        raise ValueError('Chart example exposure map drift')
    if D['guide']['material_review_question_ids'] != {'CW-09': ['CX-WRITE-0038-01', 'CW-09-Q01']}:
        raise ValueError('Chart material exposure map drift')


validate_source()
