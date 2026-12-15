"""Bounded STRAT-0002 dependency-aware answer-order teaching; original v1 question is unchanged.

Every projection accepts only a complete frozen before or reviewed after state.
Unknown, mixed and unrelated changes fail before returning any modified data.
"""
from copy import deepcopy
from pathlib import Path
import hashlib
import json
from .knowledge_consistency import objectives, MIRROR

HERE = Path(__file__).parent
D = json.loads((HERE / 'strategy_order_revision.json').read_text(encoding='utf-8'))
B = json.loads((HERE / 'strategy_order_baseline.json').read_text(encoding='utf-8'))
KID = D['knowledge_id']
VERSION = D['version']
KEY = 'strategy_order_revision'


def canonical(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def target(rows):
    found = [row for row in rows if row.get('id') == KID]
    if len(found) != 1:
        raise ValueError('Missing/duplicate strategy-order target')
    return found[0]


def amended(before):
    out = deepcopy(before)
    for revision in D['fields']:
        field = revision['field']
        if out.get(field) != revision['before']:
            raise ValueError('Frozen order author anchor drift: ' + field)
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
        raise ValueError('Corrected order author source drift; no metadata applied')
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
    out['objectives'][0] = card['what']
    out['objectives'][2] = '先跟原两短例识别依赖、保存卡点并解释跳题回看，再自愿完成原开放题；多解需说明依据，提交不自动判分。'
    out['practice_goal'] = '先按题目依赖、已知信息和剩余时间说明顺序与取舍；已看参考后的作答记为复习，不冒充未见独立检测。'
    out['reflection_prompt'] = '说明跳题标记、回看条件及题号核对；示例顺序与分钟不代表人人最优或官方规定。'
    out['version'] += '+' + VERSION
    out[KEY] = deepcopy(D['record'])
    return out


def _frozen(out, kind):
    if canonical(out) != B['sha256'][kind]:
        raise ValueError('Unrelated ' + kind + ' drift outside strategy-order scope')


def project_kb(data, after):
    out = deepcopy(data)
    row = target(out['entries'])
    if row not in (B['knowledge_before'], knowledge_after()):
        raise ValueError('Unknown/partial strategy-order knowledge state')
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
        raise ValueError('Unknown/partial strategy-order lesson/source state')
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
    out['recovery_scope'] += ' STRAT-0002 receives three newly authored dependency-aware triage demonstrations retaining both original examples. The original triage open question remains version 1 unchanged; no timer, planner, listening training, questions, material owners, formal assessment or exact recovery claimed.'
    return out


def project_teaching(data, after):
    out = deepcopy(data)
    present = KID in out['guides']
    if present and out['guides'][KID] != D['guide']:
        raise ValueError('Order guide drift')
    if (out.get('version') != B['teaching_version'] + ('+' + VERSION if present else '')
            or out.get('meta') != (teaching_meta() if present else B['teaching_meta'])
            or out.get('sources') != B['teaching_sources'] + ([D['source']] if present else [])):
        raise ValueError('Order metadata/source drift')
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
        raise ValueError('Order author source baseline drift')
    row.clear()
    row.update(source_after())
    return entries


def builder_intermediate():
    """Exact author-derived state after the unchanged earlier correction overlay."""
    return knowledge_after()


def normalize_knowledge_source(data):
    """Reset only the fully validated enriched target before older builder layers."""
    out=deepcopy(data);row=target(out['entries'])
    if row not in (B['knowledge_before'],knowledge_after(),builder_intermediate()):raise ValueError('Order knowledge source anchor drift')
    row.clear();row.update(deepcopy(B['knowledge_before']));return out

def validate_source():
    if KID!='STRAT-0002' or VERSION!='strategy-order-20261003-v1':raise ValueError('Unexpected order identity')
    examples=D['guide']['examples']
    if len(examples)!=3 or sum(len(e['steps']) for e in examples)!=D['record']['worked_steps']:raise ValueError('Order demonstration scope drift')
    if D['question_revisions'] or D['material_revisions']:raise ValueError('Order question/material scope drift')
    for i,old in enumerate(B['source_before']['examples']):
        if any(source_after()['examples'][i][k]!=old[k] for k in ('en','zh')):raise ValueError('Original order short example changed')
        if not examples[i]['problem'].startswith('原短例保留：'+old['en']+'\n原译：'+old['zh']+'\n'):raise ValueError('Original order example order changed')
    if D['guide']['review_question_ids']!=['CX-STRAT-0002-01'] or D['guide']['example_review_question_ids']!=[[],[],['CX-STRAT-0002-01']] or 'material_review_question_ids' in D['guide']:raise ValueError('Order example-only mapping drift')
    if D['record']['human_reviewed'] or D['record']['new_formal_assessment_questions']:raise ValueError('Order review/assessment drift')
validate_source()
