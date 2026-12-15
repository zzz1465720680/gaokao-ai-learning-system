"""Strict test-only inverse for WRITE-0027; reject partial and unrelated drift."""
from copy import deepcopy
from pathlib import Path
import hashlib,json,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import writing_cause_comparison as I
ROOT=Path(__file__).resolve().parents[2]

def project(data,kind):
    if I.canonical(data)!=I.B['sha256'][kind]:
        from writing_logical_relations_scope import project as before_logical
        data=before_logical(data,kind)
    out=getattr(I,'project_'+kind)(data,False) if kind in ('kb','course','teaching') else deepcopy(data)
    if I.canonical(out)!=I.B['sha256'][kind]:raise ValueError('Unrelated '+kind+' drift outside writing-cause-comparison correction')
    return out

def baseline_source(rows):
    if I.canonical(rows)!=I.B['source_sha256']:
        from writing_logical_relations_scope import baseline_source as before_logical
        rows=before_logical(rows)
    out=deepcopy(rows);row=I.target(out)
    if row not in (I.B['source_before'],I.source_after()):raise ValueError('Unknown cause/comparison author source')
    row.clear();row.update(deepcopy(I.B['source_before']))
    if I.canonical(out)!=I.B['source_sha256']:raise ValueError('Unrelated author source changed with cause/comparison')
    return out

def baseline_english_bytes(path,raw):
    fmt=I.B['english_serialization'].get(path)
    if not fmt:return raw
    if hashlib.sha256(raw).hexdigest()==fmt['before_sha256']:return raw
    from writing_logical_relations_scope import baseline_english_bytes as before_logical
    raw=before_logical(path,raw)
    text=raw.decode();prefix,suffix=fmt['prefix'],fmt['suffix']
    if not text.startswith(prefix) or not text.endswith(suffix):raise ValueError('Cause/comparison serialization outside reviewed scope: '+path)
    data=json.loads(text[len(prefix):-len(suffix)])
    serialize=lambda d:(prefix+json.dumps(d,ensure_ascii=False,**fmt['format'])+suffix).encode()
    if serialize(data)!=raw:raise ValueError('Cause/comparison whitespace/serialization drift: '+path)
    kind={'knowledgeBase.js':'kb','courseContent.js':'course','teachingGuides.js':'teaching'}[Path(path).name]
    before=serialize(project(data,kind))
    if hashlib.sha256(before).hexdigest()!=fmt['before_sha256']:raise ValueError('Cause/comparison baseline bytes do not match: '+path)
    return before

UI_MANIFEST_SHA256 = 'a7eef82ddda46ebb8458e8b807908260829e5f2e7b7dcad81c7ce6d5b35e3ce7'
def runtime_manifest():
    raw=(ROOT/'tools/tests/fixtures/writing-cause-comparison-ui-scope.json').read_bytes()
    if hashlib.sha256(raw).hexdigest()!=UI_MANIFEST_SHA256:raise ValueError('Reviewed cause/comparison runtime manifest changed')
    return json.loads(raw)

def baseline_runtime_bytes(path,raw):
    entry=runtime_manifest()['files'].get(str(path))
    if entry is None:return raw
    digest=hashlib.sha256(raw).hexdigest()
    if digest not in (entry['before_sha256'],entry['after_sha256']):
        from writing_logical_relations_scope import baseline_runtime_bytes as before_logical
        raw=before_logical(path,raw);digest=hashlib.sha256(raw).hexdigest()
    if digest==entry['before_sha256']:return raw
    if digest!=entry['after_sha256']:raise ValueError('Runtime drift outside reviewed cause/comparison scope: '+str(path))
    lines=raw.decode('utf-8').splitlines(keepends=True)
    for hunk in reversed(entry['hunks']):
        start,end=hunk['after_start'],hunk['after_end']
        if lines[start:end]!=hunk['after']:raise ValueError('Cause/comparison runtime inverse hunk mismatch: '+str(path))
        lines[start:end]=hunk['before']
    before=''.join(lines).encode('utf-8')
    if hashlib.sha256(before).hexdigest()!=entry['before_sha256']:raise ValueError('Cause/comparison runtime inverse baseline mismatch: '+str(path))
    return before

SOURCE_MANIFEST_SHA256 = "115decc271b494a76288aced00d7eb9906bbcdf8973804fd35b4292a2bd2cc6d"
def source_manifest():
    raw=(ROOT/'tools/tests/fixtures/writing-cause-comparison-source-scope.json').read_bytes()
    if hashlib.sha256(raw).hexdigest()!=SOURCE_MANIFEST_SHA256:raise ValueError('Cause source manifest drift')
    return json.loads(raw)
def baseline_source_bytes(path,raw):
    entry=source_manifest()['files'].get(str(path))
    if entry is None:return raw
    digest=hashlib.sha256(raw).hexdigest()
    if digest not in (entry['before_sha256'],entry['after_sha256']):
        from writing_logical_relations_scope import baseline_source_bytes as before_logical
        raw=before_logical(path,raw);digest=hashlib.sha256(raw).hexdigest()
    if digest==entry['before_sha256']:return raw
    if digest!=entry['after_sha256']:raise ValueError('Cause source file drift: '+str(path))
    lines=raw.decode().splitlines(keepends=True)
    for h in reversed(entry['hunks']):
        if lines[h['after_start']:h['after_end']]!=h['after']:raise ValueError('Cause source hunk drift')
        lines[h['after_start']:h['after_end']]=h['before']
    before=''.join(lines).encode()
    if hashlib.sha256(before).hexdigest()!=entry['before_sha256']:raise ValueError('Cause source inverse mismatch')
    return before
