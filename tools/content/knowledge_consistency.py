"""Keep seven source corrections, their course mirrors and provenance coherent."""
from copy import deepcopy
import json
from pathlib import Path

DOCUMENT=json.loads(Path(__file__).with_name('knowledge_consistency_revision.json').read_text(encoding='utf-8'))
VERSION=DOCUMENT['version']
KEY='knowledge_consistency_revision'
BASE_COURSE_VERSION='content-20260920-v1+english-foundation-conditions-20261001-v1'
COURSE_VERSION=BASE_COURSE_VERSION+'+'+VERSION
MIRROR={'what':'what','why':'why','rules':'rules','conditions':'conditions','formula':'formula',
        'examples':'examples','pitfalls':'pitfalls','vsSimilar':'comparisons',
        'positives':'positive_examples','negatives':'negative_examples'}


def record(spec):
    return {'version':VERSION,'source':spec['source'],
            'previous_fields':{f['field']:deepcopy(f['before']) for f in spec['fields']},
            'reason':'校正知识卡与完整导学的矛盾；按句法、语境和文本证据判断。',
            'human_reviewed':False,'history_policy':'Earlier attempts, scores and started task snapshots are retained, not regraded.'}


def objectives(entry):
    result=[]
    if entry.get('conditions'):
        result.append('能识别：出现「%s」这类情境时，判断该考点是否适用。' % entry['conditions'][0])
    if entry.get('rules'):
        result.append('能运用：准确复述并正确应用 %d 条核心规则（首条：%s）。' % (len(entry['rules']),entry['rules'][0]))
    if entry.get('formula'):
        result.append('能迁移：按「%s」的判断流程独立完成同类题目。' % entry['formula'])
    if entry.get('mastery'):
        result.append('达标线：%s' % entry['mastery'])
    return result


def refresh_active_objectives(entries):
    """Run after final corrections; paused vocabulary/listening stay unchanged."""
    for entry in entries:
        if entry.get('module') not in ('A','G'):
            entry['learning_objectives']=objectives(entry)
    return entries


def carry_revisions(entries):
    ids=[e.get('id') for e in entries]
    if len(set(ids))!=len(ids):raise ValueError('Duplicate knowledge IDs; no consistency metadata applied')
    by_id={e['id']:e for e in entries};pending=[];states=[]
    for spec in DOCUMENT['revisions']:
        entry=by_id.get(spec['id'])
        if entry is None:raise ValueError('Missing consistency target '+spec['id'])
        if any(entry.get(f['field'])!=f['after'] for f in spec['fields']):
            raise ValueError('Corrected source fields drifted '+spec['id'])
        expected=record(spec)
        old=KEY not in entry
        new=entry.get(KEY)==expected
        if not (old or new):raise ValueError('Partial/conflicting consistency identity '+spec['id'])
        states.append('old' if old else 'new');pending.append((entry,expected))
    if len(set(states))!=1:raise ValueError('Mixed source consistency identity; no metadata applied')
    for entry,expected in pending:
        entry[KEY]=expected
    return entries


def _course_index(course,entries):
    source={e['id']:e for e in entries};lessons=course.get('lessons',[])
    ids=[l.get('id') for l in lessons]
    if len(ids)!=len(source) or len(set(ids))!=len(ids) or set(ids)!=set(source):
        raise ValueError('Missing/duplicate course lesson input')
    questions=course.get('questions');materials=course.get('materials');stats=course.get('meta',{}).get('stats',{})
    if not isinstance(questions,dict) or not isinstance(materials,dict) or not isinstance(course.get('day_bindings'),dict):
        raise ValueError('Incomplete course data')
    if (stats.get('lesson_count')!=len(lessons) or stats.get('question_count')!=len(questions)
            or stats.get('material_count')!=len(materials)):
        raise ValueError('Course counts drifted')
    if any(q.get('id')!=qid or q.get('knowledge_id') not in source for qid,q in questions.items()):
        raise ValueError('Question identity/binding drift')
    if any(q not in questions for l in lessons for q in l.get('question_ids',[])):
        raise ValueError('Missing course question reference')
    if any(q not in questions for m in materials.values() for q in m.get('question_ids',[])):
        raise ValueError('Missing course material question reference')
    return source,{l['id']:l for l in lessons}


def refresh_course_lessons(course,entries,fresh=False):
    """Strict narrow mirror refresh; fixed questions, materials and bindings copied.

fresh=True is only for the full builder's newly assembled source-derived course.
It does not invoke that builder's missing/paused audio branch.
"""
    source,lessons=_course_index(course,entries)
    marker=course['meta'].get(KEY)
    if fresh:
        if marker is not None:raise ValueError('Fresh course already has consistency marker')
        updated=False
    else:
        if marker not in (None,VERSION):raise ValueError('Unknown course consistency version')
        updated=marker==VERSION
    expected_global=COURSE_VERSION if updated else BASE_COURSE_VERSION
    if course['meta'].get('version')!=expected_global:
        raise ValueError('Unknown or conflicting global course consistency version')
    edits=[]
    for spec in DOCUMENT['revisions']:
        entry=source[spec['id']];lesson=lessons[spec['id']];expected=record(spec)
        if entry.get(KEY)!=expected:
            raise ValueError('Unproven corrected source identity '+spec['id'])
        fields=[f for f in spec['fields'] if f['field'] in MIRROR]
        wanted='after' if updated or fresh else 'before'
        if any(lesson.get(MIRROR[f['field']])!=f[wanted] for f in fields):
            raise ValueError('Course mirror does not match source revision '+spec['id'])
        old_version='content-20260920-v1';new_version=old_version+'+'+VERSION
        if updated:
            if lesson.get(KEY)!=expected or lesson.get('version')!=new_version:
                raise ValueError('Partial updated course identity '+spec['id'])
        elif KEY in lesson or lesson.get('version')!=old_version:
            raise ValueError('Conflicting original course identity '+spec['id'])
        old_what=next((f['before'] for f in spec['fields'] if f['field']=='what'),entry['what'])
        expected_first=entry['what'] if updated or fresh else old_what
        if not lesson.get('objectives') or lesson['objectives'][0]!=expected_first:
            raise ValueError('Course objective mirror drift '+spec['id'])
        copy=deepcopy(lesson)
        for field in fields:copy[MIRROR[field['field']]]=deepcopy(field['after'])
        copy['objectives'][0]=entry['what'];copy[KEY]=expected;copy['version']=new_version
        edits.append((spec['id'],copy))
    result=deepcopy(course);by_id={l['id']:l for l in result['lessons']}
    for kid,copy in edits:
        by_id[kid].clear();by_id[kid].update(copy)
    result['meta'][KEY]=VERSION;result['meta']['version']=COURSE_VERSION
    return result
