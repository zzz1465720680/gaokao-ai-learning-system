"""Bounded STRAT-0005 schedule verification and adjustable training teaching; original v1 question is unchanged.

Every projection accepts only a complete frozen before or reviewed after state.
Unknown, mixed and unrelated changes fail before returning any modified data.
"""
from copy import deepcopy
from pathlib import Path
import hashlib
import json
from .knowledge_consistency import objectives, MIRROR

HERE = Path(__file__).parent
D = json.loads((HERE / 'strategy_schedule_revision.json').read_text(encoding='utf-8'))
B = json.loads((HERE / 'strategy_schedule_baseline.json').read_text(encoding='utf-8'))
KID = D['knowledge_id']
VERSION = D['version']
KEY = 'strategy_schedule_revision'


def canonical(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def target(rows):
    found = [row for row in rows if row.get('id') == KID]
    if len(found) != 1:
        raise ValueError('Missing/duplicate strategy-schedule target')
    return found[0]


def amended(before):
    out = deepcopy(before)
    for revision in D['fields']:
        field = revision['field']
        if out.get(field) != revision['before']:
            raise ValueError('Frozen schedule author anchor drift: ' + field)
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
        raise ValueError('Corrected schedule author source drift; no metadata applied')
    entry[KEY] = deepcopy(D['record'])
    return entries


def knowledge_after():
    out = deepcopy(B['knowledge_before'])
    for revision in D['fields']:
        out[revision['field']] = deepcopy(revision['after'])
    out[KEY] = deepcopy(D['record'])
    out['learning_objectives'] = objectives(out)
    return out


def lesson_after():
    out = deepcopy(B['course_before'])
    card = knowledge_after()
    for src, dest in MIRROR.items():
        out[dest] = deepcopy(card[src])
    out['title'] = card['nameCn']
    out['objectives'][0] = card['what']
    out['objectives'][2] = '先读原两短例的核验顺序与课程休息约束，区分旧作者源的训练设定与正式事实，核来源适用范围与时间更新，再自愿完成原准备步骤开放题；提交不自动判分。'
    out['practice_goal'] = '先核来源与适用范围、时间和更新，再写不冲突的暂行训练；已看参考后的作答记为复习，不冒充未见独立检测。'
    out['reflection_prompt'] = '说明正式安排哪些字段已核、哪些待核；暂行训练如何避开课程并据新证据调整，不保证生物钟适应或提分。'
    out['version'] += '+' + VERSION
    out[KEY] = deepcopy(D['record'])
    return out


def _frozen(out, kind):
    if canonical(out) != B['sha256'][kind]:
        raise ValueError('Unrelated ' + kind + ' drift outside strategy-schedule scope')


def project_kb(data, after):
    out = deepcopy(data)
    row = target(out['entries'])
    if row not in (B['knowledge_before'], knowledge_after()):
        raise ValueError('Unknown/partial strategy-schedule knowledge state')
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
        raise ValueError('Unknown/partial strategy-schedule lesson/source state')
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
    out['recovery_scope'] += ' STRAT-0005 receives three newly authored source verification, pending schedule and adjustable training demonstrations retaining both original examples. The original preparation open question remains version 1 unchanged; no scanner, timer, planner, listening training, questions, material owners, formal assessment or exact recovery claimed.'
    return out


def project_teaching(data, after):
    out = deepcopy(data)
    present = KID in out['guides']
    if present and out['guides'][KID] != D['guide']:
        raise ValueError('Schedule guide drift')
    if (out.get('version') != B['teaching_version'] + ('+' + VERSION if present else '')
            or out.get('meta') != (teaching_meta() if present else B['teaching_meta'])
            or out.get('sources') != B['teaching_sources'] + ([D['source']] if present else [])):
        raise ValueError('Schedule metadata/source drift')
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
        raise ValueError('Schedule author source baseline drift')
    row.clear()
    row.update(source_after())
    return entries


def builder_intermediate():
    """Exact author-derived state after the unchanged earlier correction overlay."""
    out = knowledge_after()
    for field in ('nameCn', 'what', 'rules', 'conditions', 'formula', 'examples', 'mastery'):
        out[field] = deepcopy(B['knowledge_before'][field])
    out['learning_objectives'] = objectives(out)
    return out


def normalize_knowledge_source(data):
    """Reset only the fully validated enriched target before older builder layers."""
    out=deepcopy(data);row=target(out['entries'])
    if row not in (B['knowledge_before'],knowledge_after(),builder_intermediate()):raise ValueError('Schedule knowledge source anchor drift')
    row.clear();row.update(deepcopy(B['knowledge_before']));return out

def validate_source():
    if KID!='STRAT-0005' or VERSION!='strategy-schedule-20261003-v1':raise ValueError('Unexpected schedule identity')
    examples=D['guide']['examples']
    if len(examples)!=3 or sum(len(e['steps']) for e in examples)!=D['record']['worked_steps']:raise ValueError('Schedule demonstration scope drift')
    if D['question_revisions'] or D['material_revisions']:raise ValueError('Schedule question/material scope drift')
    for i,old in enumerate(B['knowledge_before']['examples']):
        if any(source_after()['examples'][i][k]!=old[k] for k in ('en','zh')):raise ValueError('Original schedule short example changed')
        if not examples[i]['problem'].startswith('原短例保留：'+old['en']+'\n原译：'+old['zh']+'\n'):raise ValueError('Original production schedule example changed')
    if D['guide']['review_question_ids']!=['CX-STRAT-0005-01'] or D['guide']['example_review_question_ids']!=[[],[],['CX-STRAT-0005-01']] or 'material_review_question_ids' in D['guide']:raise ValueError('Schedule example-only mapping drift')
    if D['record']['human_reviewed'] or D['record']['new_formal_assessment_questions']:raise ValueError('Schedule review/assessment drift')
validate_source()
