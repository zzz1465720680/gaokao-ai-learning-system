"""Bounded WRITE-0026 opinion relation teaching; original v1 question is unchanged.

Every projection accepts only a complete frozen before or reviewed after state.
Unknown, mixed and unrelated changes fail before returning any modified data.
"""
from copy import deepcopy
from pathlib import Path
import hashlib
import json
from .knowledge_consistency import objectives, MIRROR

HERE = Path(__file__).parent
D = json.loads((HERE / 'writing_opinion_suggestion_revision.json').read_text(encoding='utf-8'))
B = json.loads((HERE / 'writing_opinion_suggestion_baseline.json').read_text(encoding='utf-8'))
KID = D['knowledge_id']
VERSION = D['version']
KEY = 'writing_opinion_suggestion_revision'


def canonical(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def target(rows):
    found = [row for row in rows if row.get('id') == KID]
    if len(found) != 1:
        raise ValueError('Missing/duplicate writing-opinion-suggestion target')
    return found[0]


def amended(before):
    out = deepcopy(before)
    for revision in D['fields']:
        field = revision['field']
        if out.get(field) != revision['before']:
            raise ValueError('Frozen opinion-suggestion author anchor drift: ' + field)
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
        raise ValueError('Corrected opinion-suggestion author source drift; no metadata applied')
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
    out['objectives'][2] = '先跟原两短例理解立场、具体行动与建议语气，再自愿完成原开放题；参考非唯一，提交不自动判分。'
    out['practice_goal'] = '先从题目事实推到完整基础句，再自愿完成原开放题；已看参考后的作答记为复习，不冒充未见独立检测。'
    out['reflection_prompt'] = '说清立场对象、建议行动与适用条件，检查完整主干和语气；不以套语或句式复杂判断掌握。'
    out['version'] += '+' + VERSION
    out[KEY] = deepcopy(D['record'])
    return out


def _frozen(out, kind):
    if canonical(out) != B['sha256'][kind]:
        raise ValueError('Unrelated ' + kind + ' drift outside writing-opinion-suggestion scope')


def project_kb(data, after):
    out = deepcopy(data)
    row = target(out['entries'])
    if row not in (B['knowledge_before'], knowledge_after()):
        raise ValueError('Unknown/partial writing-opinion-suggestion knowledge state')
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


def project_course(data, after):
    out = deepcopy(data)
    row = target(out['lessons'])
    old = row == B['course_before'] and out.get('meta') == B['course_meta'] and out.get('sources') == B['course_sources']
    new = row == lesson_after() and out.get('meta') == course_meta() and out.get('sources') == B['course_sources'] + [D['source']]
    if not (old or new):
        raise ValueError('Unknown/partial writing-opinion-suggestion lesson/source state')
    row = target(out['lessons'])
    row.clear()
    row.update(deepcopy(B['course_before']))
    out['meta'] = deepcopy(B['course_meta'])
    out['sources'] = deepcopy(B['course_sources'])
    _frozen(out, 'course')
    if after:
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
    out['recovery_scope'] += ' WRITE-0026 receives three newly authored opinion/suggestion demonstrations retaining its two original examples. The original bounded-suggestion open question remains version 1 and unchanged; no new questions, material owners, formal assessment or exact recovery claimed.'
    return out


def project_teaching(data, after):
    out = deepcopy(data)
    present = KID in out['guides']
    if present and out['guides'][KID] != D['guide']:
        raise ValueError('Opinion-suggestion guide drift')
    if (out.get('version') != B['teaching_version'] + ('+' + VERSION if present else '')
            or out.get('meta') != (teaching_meta() if present else B['teaching_meta'])
            or out.get('sources') != B['teaching_sources'] + ([D['source']] if present else [])):
        raise ValueError('Opinion-suggestion metadata/source drift')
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
        raise ValueError('Opinion-suggestion author source baseline drift')
    row.clear()
    row.update(source_after())
    return entries


def normalize_knowledge_source(data):
    """Reset only the fully validated enriched target before older builder layers."""
    out=deepcopy(data);row=target(out['entries'])
    if row not in (B['knowledge_before'],knowledge_after()):raise ValueError('Opinion knowledge source anchor drift')
    row.clear();row.update(deepcopy(B['knowledge_before']));return out

def validate_source():
    if KID!='WRITE-0026' or VERSION!='writing-opinion-suggestion-20261003-v1':raise ValueError('Unexpected opinion suggestion identity')
    examples=D['guide']['examples']
    if len(examples)!=3 or sum(len(e['steps']) for e in examples)!=D['record']['worked_steps']:raise ValueError('Opinion demonstration scope drift')
    if D['question_revisions'] or D['material_revisions']:raise ValueError('Opinion question/material scope drift')
    for i,old in enumerate(B['source_before']['examples']):
        if any(source_after()['examples'][i][k]!=old[k] for k in ('en','zh')):raise ValueError('Original opinion short example changed')
        if not examples[i]['problem'].startswith('原短例保留：'+old['en']+'\n原译：'+old['zh']+'\n'):raise ValueError('Original opinion example order changed')
    if D['guide']['review_question_ids']!=['CX-WRITE-0026-01'] or D['guide']['example_review_question_ids']!=[[],[],['CX-WRITE-0026-01']] or 'material_review_question_ids' in D['guide']:raise ValueError('Opinion example-only mapping drift')
    if D['record']['human_reviewed'] or D['record']['new_formal_assessment_questions']:raise ValueError('Opinion review/assessment drift')
validate_source()
