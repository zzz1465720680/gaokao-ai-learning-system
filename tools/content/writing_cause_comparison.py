"""Bounded WRITE-0027 sentence-level teaching and version-2 reference correction.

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
D = json.loads((HERE / 'writing_cause_comparison_revision.json').read_text(encoding='utf-8'))
B = json.loads((HERE / 'writing_cause_comparison_baseline.json').read_text(encoding='utf-8'))
KID = D['knowledge_id']
VERSION = D['version']
KEY = 'writing_cause_comparison_revision'


def canonical(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def target(rows):
    found = [row for row in rows if row.get('id') == KID]
    if len(found) != 1:
        raise ValueError('Missing/duplicate writing-cause-comparison target')
    return found[0]


def amended(before):
    out = deepcopy(before)
    for revision in D['fields']:
        field = revision['field']
        if out.get(field) != revision['before']:
            raise ValueError('Frozen cause/comparison author anchor drift: ' + field)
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
        raise ValueError('Corrected cause/comparison author source drift; no metadata applied')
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
    out['objectives'][2] = '先跟原两短例逐句理解原因、结果和比较，再自愿完成原两句开放题；参考非唯一，提交不自动判分。'
    out['practice_goal'] = '先从题目事实推到完整基础句，再自愿完成原开放题；已看参考后的作答记为复习，不冒充未见独立检测。'
    out['reflection_prompt'] = '说明原因短语与分句的区别，核对比较对象和单位，再说清哪些因果结论尚无依据；不以句式复杂判断掌握。'
    out['version'] += '+' + VERSION
    out[KEY] = deepcopy(D['record'])
    return out


def _frozen(out, kind):
    if canonical(out) != B['sha256'][kind]:
        raise ValueError('Unrelated ' + kind + ' drift outside writing-cause-comparison scope')


def project_kb(data, after):
    out = deepcopy(data)
    row = target(out['entries'])
    if row not in (B['knowledge_before'], knowledge_after()):
        raise ValueError('Unknown/partial writing-cause-comparison knowledge state')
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
                raise ValueError('Unknown/partial cause question: ' + revision['id'])
    if len(states) != 1:
        raise ValueError('Mixed cause question reference versions')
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
        raise ValueError('Unknown/partial writing-cause-comparison lesson/source state')
    if _reference_state(out) != new:
        raise ValueError('Mixed cause lesson and reference versions')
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
    out['recovery_scope'] += ' WRITE-0027 receives three newly authored sentence-level demonstrations retaining its two original examples. The original 8/6 open question receives a reference-only version-2 correction; no new questions, material owners, formal assessment or exact recovery claimed.'
    return out


def project_teaching(data, after):
    out = deepcopy(data)
    present = KID in out['guides']
    if present and out['guides'][KID] != D['guide']:
        raise ValueError('Cause/comparison guide drift')
    if (out.get('version') != B['teaching_version'] + ('+' + VERSION if present else '')
            or out.get('meta') != (teaching_meta() if present else B['teaching_meta'])
            or out.get('sources') != B['teaching_sources'] + ([D['source']] if present else [])):
        raise ValueError('Cause/comparison metadata/source drift')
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
        raise ValueError('Cause/comparison author source baseline drift')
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
            raise ValueError('Cause/comparison author material source drift: ' + revision['id'])
        changes.append((found[0], _author_material(revision, True)))
    material_qids = {qid for r in D['material_revisions'] for qid in r['before']['question_ids']}
    for revision in D['question_revisions']:
        if revision['id'] in material_qids:
            continue
        found = [q for q in questions if q['id'] == revision['id']]
        if len(found) != 1 or found[0] != revision['before']:
            raise ValueError('Cause/comparison author micro-question source drift: ' + revision['id'])
        changes.append((found[0], revision['after']))
    for row, value in changes:
        row.clear()
        row.update(deepcopy(value))
    return materials, questions


def normalize_knowledge_source(data):
    """Reset only the fully validated enriched target before older builder layers."""
    out=deepcopy(data);row=target(out['entries'])
    if row not in (B['knowledge_before'],knowledge_after()):raise ValueError('Cause knowledge source anchor drift')
    row.clear();row.update(deepcopy(B['knowledge_before']));return out

def validate_source():
    if KID!='WRITE-0027' or VERSION!='writing-cause-comparison-20261003-v1':raise ValueError('Unexpected cause identity')
    examples=D['guide']['examples']
    if len(examples)!=3 or sum(len(e['steps']) for e in examples)!=D['record']['worked_steps']:raise ValueError('Cause demonstration scope drift')
    if len(D['question_revisions'])!=1 or D['question_revisions'][0]['id']!='CX-WRITE-0027-01' or D['material_revisions']:raise ValueError('Cause question/material scope drift')
    revision=D['question_revisions'][0]
    if revision['before']!=B['questions'][revision['id']]:raise ValueError('Cause reference anchor drift')
    changed={k for k in set(revision['before'])|set(revision['after']) if revision['before'].get(k)!=revision['after'].get(k)}
    if changed!={'version','answer','accepted','explain','rubric'} or revision['after']['version']!='2' or revision['after']['accepted']!=[revision['after']['answer']]:raise ValueError('Cause reference revision scope drift')
    for i,old in enumerate(B['source_before']['examples']):
        if any(source_after()['examples'][i][k]!=old[k] for k in ('en','zh')):raise ValueError('Original cause short example changed')
        if not examples[i]['problem'].startswith('原短例保留：'+old['en']+'\n原译：'+old['zh']+'\n'):raise ValueError('Original cause example order changed')
    if D['guide']['review_question_ids']!=['CX-WRITE-0027-01'] or D['guide']['example_review_question_ids']!=[[],[],['CX-WRITE-0027-01']] or 'material_review_question_ids' in D['guide']:raise ValueError('Cause example-only mapping drift')
    if D['record']['human_reviewed'] or D['record']['new_formal_assessment_questions']:raise ValueError('Cause review/assessment drift')
validate_source()
