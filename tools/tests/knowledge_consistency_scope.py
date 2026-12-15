"""Test-only inverse, validating complete expected records before substitution.

This never changes app records or weakens unrelated baseline fingerprints.
"""
from copy import deepcopy
import json
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import knowledge_consistency as C
F=json.loads((Path(__file__).parent/'fixtures/knowledge_consistency_baseline.json').read_text())
SPECS={s['id']:s for s in C.DOCUMENT['revisions']}

def expected_card(before,generated=False):
    e=deepcopy(before);spec=SPECS.get(e['id'])
    if spec:
        for f in spec['fields']:
            if e.get(f['field'])!=f['before']:raise ValueError('Frozen source anchor drift '+e['id'])
            e[f['field']]=deepcopy(f['after'])
        e[C.KEY]=C.record(spec)
    if generated:
        tip=C.DOCUMENT['memory_tip']
        if e['id']==tip['id']:
            if e['memory_tips']!=tip['before']:raise ValueError('Frozen memory tip drift')
            e['memory_tips']=tip['after']
        e['learning_objectives']=C.objectives(e)
    return e

def expected_lesson(before):
    l=deepcopy(before);s=SPECS[l['id']]
    for f in s['fields']:
        k=C.MIRROR.get(f['field'])
        if k:
            if l.get(k)!=f['before']:raise ValueError('Frozen mirror anchor drift '+l['id'])
            l[k]=deepcopy(f['after'])
    l['objectives'][0]=l['what'];l[C.KEY]=C.record(s)
    l['version']='content-20260920-v1+'+C.VERSION
    return l

def normalize_rows(rows,before_rows,expected):
    replacements={}
    for before in before_rows:
        kid=before['id'];matches=[e for e in rows if e.get('id')==kid]
        if len(matches)!=1 or matches[0]!=expected(before):raise ValueError('Missing, duplicate or drifted consistency record '+kid)
        replacements[kid]=before
    return [deepcopy(replacements.get(e.get('id'),e)) for e in rows]

def baseline_source(rows):
    from writing_openings_scope import baseline_source as before_openings
    return normalize_rows(before_openings(rows),F['source_before'],expected_card)
def baseline_kb(kb):
    from eight_pattern_scope import baseline_kb as before_eight
    out=before_eight(kb);out['entries']=normalize_rows(out['entries'],F['kb_before'],lambda e:expected_card(e,True));return out

def baseline_course(course):
    from eight_pattern_scope import baseline_course as before_eight
    out=before_eight(course);meta=deepcopy(F['course_meta_before']);meta[C.KEY]=C.VERSION;meta['version']=C.COURSE_VERSION
    if out.get('meta')!=meta:raise ValueError('Drifted consistency course metadata')
    out['lessons']=normalize_rows(out['lessons'],F['course_before'],expected_lesson)
    out['meta']=deepcopy(F['course_meta_before']);return out
