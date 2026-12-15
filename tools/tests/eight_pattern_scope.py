"""Strict test-only projection of the reviewed eight-pattern extension."""
from pathlib import Path
from copy import deepcopy
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import english_eight_patterns as E

def baseline_kb(data):
    from future_past_scope import baseline_kb as before_future
    data=before_future(data)
    if E.target(data['entries'])!=E.knowledge_after():raise ValueError('Eight-pattern knowledge extension missing or drifted')
    return E.project_kb(data,False)

def baseline_course(data):
    from future_past_scope import baseline_course as before_future
    data=before_future(data)
    if E.target(data['lessons'])!=E.lesson_after() or data['meta'].get(E.KEY)!=E.VERSION:raise ValueError('Eight-pattern course extension missing or drifted')
    return E.project_course(data,False)

def baseline_teaching(data):
    from future_past_scope import baseline_teaching as before_future
    return E.teaching_before(before_future(data))


def baseline_ui_bytes(path,raw):
    import hashlib
    from nucleic_scope import baseline_ui_bytes as before_nucleic
    raw=before_nucleic(path,raw)
    fix=E.D['ui_label_revision']
    if path!=fix['path']:return raw
    if hashlib.sha256(raw).hexdigest()!=fix['after_sha256']:
        raise ValueError('Eight-pattern dynamic label drift')
    before=raw
    for hunk in fix['hunks']:
        if before.count(hunk['after'].encode())!=1:raise ValueError('Dynamic label hunk drift')
        before=before.replace(hunk['after'].encode(),hunk['before'].encode(),1)
    if hashlib.sha256(before).hexdigest()!=fix['before_sha256']:raise ValueError('Original UI fingerprint mismatch')
    return before
