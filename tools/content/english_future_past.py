"""Reviewed future-in-the-past expansion of an existing English time lesson."""
from pathlib import Path
from copy import deepcopy
import json
from .knowledge_consistency import objectives
HERE=Path(__file__).parent;D=json.loads((HERE/'english_future_past_revision.json').read_text());B=json.loads((HERE/'english_future_past_baseline.json').read_text())
KID=D['knowledge_id'];VERSION=D['version'];KEY='future_past_extension';BASE_VERSION=B['course_meta_before']['version'];COURSE_VERSION=BASE_VERSION+'+'+VERSION

def record():return {'version':VERSION,'source':deepcopy(D['primary_source']),'previous_fields':{f['field']:deepcopy(f['before']) for f in D['fields']},'human_reviewed':False,'independent_ai_content_review':D['independent_ai_content_review'],'history_policy':D['history_policy'],'formal_assessment_for_new_scope':'not supplied; current two course questions cover the earlier scope only'}
def target(rows):
 found=[r for r in rows if r.get('id')==KID]
 if len(found)!=1:raise ValueError('Missing/duplicate future-past target')
 return found[0]

def knowledge_after():
 k=deepcopy(B['knowledge_before'])
 for f in D['fields']:
  if k.get(f['field'])!=f['before']:raise ValueError('Frozen future-past source field drift')
  k[f['field']]=deepcopy(f['after'])
 k[KEY]=record();k['learning_objectives']=objectives(k);return k

def lesson_after():
 l=deepcopy(B['course_before']);k=knowledge_after()
 for f in ['what','why','rules','conditions','formula','pitfalls']:l[f]=deepcopy(k[f])
 l['title']=k['nameCn'];l['objectives'][0]=k['what'];l['objectives'][2]='原有2道课程基础练习可自愿完成；它们不覆盖新增过去将来范围，也不能替代该范围的独立检测。'
 l['practice_goal']='先读懂现成示范和时间关系，再自愿做原有基础练习；新增三例用于学习与巩固，不是未见检测题。'
 l['reflection_prompt']='选一段过去视角的叙述，写清过去参照点、当时预期事件时间和现在；再说明什么证据才能判断事件实际是否发生。'
 l['version']+='+'+VERSION;l[KEY]=record();return l

def project_kb(kb,after):
 out=deepcopy(kb);k=target(out['entries']);before=B['knowledge_before'];new=knowledge_after()
 if k not in (before,new):raise ValueError('Unknown/partial future-past knowledge state')
 k.clear();k.update(deepcopy(new if after else before));return out

def project_course(course,after):
 out=deepcopy(course);l=target(out['lessons']);m=out.get('meta',{});old=l==B['course_before'] and m.get('version')==BASE_VERSION and KEY not in m;new=l==lesson_after() and m.get('version')==COURSE_VERSION and m.get(KEY)==VERSION
 if not(old or new):raise ValueError('Unknown/partial future-past course state')
 l.clear();l.update(deepcopy(lesson_after() if after else B['course_before']));m['version']=COURSE_VERSION if after else BASE_VERSION
 if after:m[KEY]=VERSION
 else:m.pop(KEY,None)
 return out

def source_record():return dict(deepcopy(D['primary_source']),supports=[KID],scope='必修过去将来视角；三例、句块与时间线均原创，非官方试题。')
def teaching_meta():
 m=deepcopy(B['teaching_meta_before']);m['worked_examples']+=3;m['mapped_sentences']+=3;m['contextual_glosses']+=sum(len(e.get('glosses',[])) for e in D['guide_after']['examples'][2:]);m['sentence_parts']+=sum(len(s['parts']) for e in D['guide_after']['examples'][2:] for s in e['sentence_maps']);m['native_timeline_diagrams']=1;m['outline_extended_ids']=m.get('outline_extended_ids',[])+[KID];m['recovery_scope']+=' Later outline extension: GRAM-0009 retains its original two examples and adds three future-in-the-past explanations with a two-context timeline.';return m

def validate_guide():
 g=D['guide_after']
 if g['examples'][:2]!=B['guide_before']['examples'] or len(g['examples'])!=5:raise ValueError('Future-past original example drift')
 if sum(len(e['steps']) for e in g['examples'][2:])!=15:raise ValueError('Future-past step scope drift')
 for e in g['examples'][2:]:
  if len(e.get('sentence_maps',[]))!=1:raise ValueError('Future-past sentence-map scope drift')
  for s in e['sentence_maps']:
   if ''.join(p['text'] for p in s['parts'])!=s['sentence']:raise ValueError('Future-past map does not reconstruct sentence')
 models=g['examples'][2]['diagram']['visual']['models']
 if len(models)!=2 or not(models[0]['anchor']<models[0]['event']<models[0]['now']) or not(models[1]['anchor']<models[1]['now']<models[1]['event']):raise ValueError('Future-past time relation invalid')

def extend_teaching(data):
 validate_guide();out=deepcopy(data);old=out.get('version')==B['teaching_version_before'] and out.get('meta')==B['teaching_meta_before'] and out.get('sources')==B['teaching_sources_before'] and out['guides'].get(KID)==B['guide_before'];new=out.get('version')==B['teaching_version_before']+'+'+VERSION and out.get('meta')==teaching_meta() and out.get('sources')==B['teaching_sources_before']+[source_record()] and out['guides'].get(KID)==D['guide_after']
 if not(old or new):raise ValueError('Unknown/partial future-past teaching state')
 out['guides'][KID]=deepcopy(D['guide_after']);out['version']=B['teaching_version_before']+'+'+VERSION;out['meta']=teaching_meta();out['sources']=B['teaching_sources_before']+[source_record()];return out

def teaching_before(data):
 if extend_teaching(data)!=data:raise ValueError('Future-past extension missing')
 out=deepcopy(data);out['guides'][KID]=deepcopy(B['guide_before']);out['version']=B['teaching_version_before'];out['meta']=deepcopy(B['teaching_meta_before']);out['sources']=deepcopy(B['teaching_sources_before']);return out
