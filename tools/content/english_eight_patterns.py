"""Reviewed source layer for GRAM-0001's eight-pattern outline extension.

Original authored source and older approved revisions remain reproducible.
Only the validated old/new target is projected for older narrow builders; no
student records, runtime state, independent questions or grading are touched.
"""
from pathlib import Path
from copy import deepcopy
import json
from .knowledge_consistency import objectives
HERE=Path(__file__).parent
D=json.loads((HERE/'english_eight_patterns_revision.json').read_text())
B=json.loads((HERE/'english_eight_patterns_baseline.json').read_text())
KEY='eight_pattern_extension';VERSION=D['version'];KID=D['knowledge_id']
BASE_VERSION=B['course_meta_before']['version'];COURSE_VERSION=BASE_VERSION+'+'+VERSION


def record():
    return {'version':VERSION,'source':deepcopy(D['source']),
            'previous_fields':{f['field']:deepcopy(f['before']) for f in D['fields']},
            'human_reviewed':False,'history_policy':D['history_policy']}


def knowledge_after():
    e=deepcopy(B['knowledge_before'])
    for f in D['fields']:
        if e.get(f['field'])!=f['before']:raise ValueError('Eight-pattern frozen field drift')
        e[f['field']]=deepcopy(f['after'])
    e[KEY]=record();e['learning_objectives']=objectives(e)
    return e


def lesson_after():
    l=deepcopy(B['course_before']);k=knowledge_after()
    for f in ['what','why','rules','conditions','formula']:
        l[f]=deepcopy(k[f])
    l['title']=k['nameCn'];l['objectives'][0]=k['what']
    l['reflection_prompt']='回顾“'+k['nameCn']+'”：写出本次理解的一种成分关系，再说明一个下次需要核对的条件；不要只抄句型字母或示范答案。'
    l['version']=l['version']+'+'+VERSION;l[KEY]=record()
    return l


def target(rows):
    matches=[x for x in rows if x.get('id')==KID]
    if len(matches)!=1:raise ValueError('Missing/duplicate eight-pattern target')
    return matches[0]


def project_kb(kb,after):
    result=deepcopy(kb);e=target(result['entries']);before=B['knowledge_before'];new=knowledge_after()
    if e not in (before,new):raise ValueError('Unknown/partial eight-pattern knowledge state')
    e.clear();e.update(deepcopy(new if after else before));return result


def project_course(course,after):
    result=deepcopy(course);l=target(result['lessons']);meta=result.get('meta',{})
    old=l==B['course_before'] and KEY not in meta and meta.get('version')==BASE_VERSION
    new=l==lesson_after() and meta.get(KEY)==VERSION and meta.get('version')==COURSE_VERSION
    if not (old or new):raise ValueError('Unknown/partial eight-pattern course state')
    l.clear();l.update(deepcopy(lesson_after() if after else B['course_before']))
    meta['version']=COURSE_VERSION if after else BASE_VERSION
    if after:meta[KEY]=VERSION
    else:meta.pop(KEY,None)
    return result


def extend_guide(guides):
    result=deepcopy(guides)
    if result.get(KID) not in (B['guide_before'],D['guide_after']):raise ValueError('Unknown eight-pattern guide source')
    result[KID]=deepcopy(D['guide_after']);return result


def teaching_after_meta():
    m=deepcopy(B['teaching_meta_before']);m['worked_examples']+=D['added_examples'];m['mapped_sentences']+=D['added_sentence_maps']
    m['sentence_parts']+=sum(len(s['parts']) for e in D['guide_after']['examples'][D['kept_examples']:] for s in e['sentence_maps'])
    m['outline_extended_ids']=[KID]
    m['recovery_scope']+=' Later outline extension: GRAM-0001 retains its two original examples and adds three authored examples.'
    return m


def source_record():
    return dict(deepcopy(D['source']),supports=[KID],scope='八类句型与记号对齐，印刷第135—136页；例句和讲解为原创，不是课标原题。')


def extend_teaching(data):
    result=deepcopy(data)
    old=result.get('version')==B['teaching_version_before'] and result.get('meta')==B['teaching_meta_before'] and result.get('sources')==B['teaching_sources_before'] and result['guides'].get(KID)==B['guide_before']
    new=result.get('version')==B['teaching_version_before']+'+'+VERSION and result.get('meta')==teaching_after_meta() and result.get('sources')==B['teaching_sources_before']+[source_record()] and result['guides'].get(KID)==D['guide_after']
    if not(old or new):raise ValueError('Unknown/partial eight-pattern teaching state')
    result['guides']=extend_guide(result['guides']);result['version']=B['teaching_version_before']+'+'+VERSION
    result['meta']=teaching_after_meta();result['sources']=B['teaching_sources_before']+[source_record()]
    return result


def teaching_before(data):
    # First validate the complete later identity, then restore only this layer.
    expected=extend_teaching(data)
    if expected!=data:raise ValueError('Eight-pattern teaching layer missing')
    result=deepcopy(data);result['guides'][KID]=deepcopy(B['guide_before']);result['version']=B['teaching_version_before']
    result['meta']=deepcopy(B['teaching_meta_before']);result['sources']=deepcopy(B['teaching_sources_before']);return result
