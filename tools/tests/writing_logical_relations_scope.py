"""Strict test-only inverse for WRITE-0023; reject partial and unrelated drift."""
from copy import deepcopy
from pathlib import Path
import hashlib,json,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import writing_logical_relations as I
ROOT=Path(__file__).resolve().parents[2]

def project(data,kind):
    if I.canonical(data)!=I.B['sha256'][kind]:
        from writing_opinion_suggestion_scope import project as before_opinion
        data=before_opinion(data,kind)
    out=getattr(I,'project_'+kind)(data,False) if kind in ('kb','course','teaching') else deepcopy(data)
    if I.canonical(out)!=I.B['sha256'][kind]:raise ValueError('Unrelated '+kind+' drift outside writing-logical-relations correction')
    return out

def baseline_source(rows):
    if I.canonical(rows)!=I.B['source_sha256']:
        from writing_opinion_suggestion_scope import baseline_source as before_opinion
        rows=before_opinion(rows)
    out=deepcopy(rows);row=I.target(out)
    if row not in (I.B['source_before'],I.source_after()):raise ValueError('Unknown logical-relations author source')
    row.clear();row.update(deepcopy(I.B['source_before']))
    if I.canonical(out)!=I.B['source_sha256']:raise ValueError('Unrelated author source changed with logical-relations')
    return out

def baseline_english_bytes(path,raw):
    fmt=I.B['english_serialization'].get(path)
    if not fmt:return raw
    if hashlib.sha256(raw).hexdigest()==fmt['before_sha256']:return raw
    from writing_opinion_suggestion_scope import baseline_english_bytes as before_opinion
    raw=before_opinion(path,raw)
    text=raw.decode();prefix,suffix=fmt['prefix'],fmt['suffix']
    if not text.startswith(prefix) or not text.endswith(suffix):raise ValueError('Logical-relations serialization outside reviewed scope: '+path)
    data=json.loads(text[len(prefix):-len(suffix)])
    serialize=lambda d:(prefix+json.dumps(d,ensure_ascii=False,**fmt['format'])+suffix).encode()
    if serialize(data)!=raw:raise ValueError('Logical-relations whitespace/serialization drift: '+path)
    kind={'knowledgeBase.js':'kb','courseContent.js':'course','teachingGuides.js':'teaching'}[Path(path).name]
    before=serialize(project(data,kind))
    if hashlib.sha256(before).hexdigest()!=fmt['before_sha256']:raise ValueError('Logical-relations baseline bytes do not match: '+path)
    return before

UI_MANIFEST_SHA256 = '43ec032e1661f085e07ca509dc8095819d79312148e7ff2b8ec22687d8475ab7'
def runtime_manifest():
    raw=(ROOT/'tools/tests/fixtures/writing-logical-relations-ui-scope.json').read_bytes()
    if hashlib.sha256(raw).hexdigest()!=UI_MANIFEST_SHA256:raise ValueError('Reviewed logical-relations runtime manifest changed')
    return json.loads(raw)

def baseline_runtime_bytes(path,raw):
    entry=runtime_manifest()['files'].get(str(path))
    if entry is None:return raw
    digest=hashlib.sha256(raw).hexdigest()
    if digest not in (entry['before_sha256'],entry['after_sha256']):
        from writing_opinion_suggestion_scope import baseline_runtime_bytes as before_opinion
        raw=before_opinion(path,raw);digest=hashlib.sha256(raw).hexdigest()
    if digest==entry['before_sha256']:return raw
    if digest!=entry['after_sha256']:raise ValueError('Runtime drift outside reviewed logical-relations scope: '+str(path))
    lines=raw.decode('utf-8').splitlines(keepends=True)
    for hunk in reversed(entry['hunks']):
        start,end=hunk['after_start'],hunk['after_end']
        if lines[start:end]!=hunk['after']:raise ValueError('Logical-relations runtime inverse hunk mismatch: '+str(path))
        lines[start:end]=hunk['before']
    before=''.join(lines).encode('utf-8')
    if hashlib.sha256(before).hexdigest()!=entry['before_sha256']:raise ValueError('Logical-relations runtime inverse baseline mismatch: '+str(path))
    return before

SOURCE_MANIFEST_SHA256 = '6bfdf364ac59d2177b9fa1be92a41154f85d518810f70e87dc25e9c8f91e789a'
def source_manifest():
    raw=(ROOT/'tools/tests/fixtures/writing-logical-relations-source-scope.json').read_bytes()
    if hashlib.sha256(raw).hexdigest()!=SOURCE_MANIFEST_SHA256:raise ValueError('Logical-relations source manifest drift')
    return json.loads(raw)
def baseline_source_bytes(path,raw):
    entry=source_manifest()['files'].get(str(path))
    if entry is None:return raw
    digest=hashlib.sha256(raw).hexdigest()
    if digest not in (entry['before_sha256'],entry['after_sha256']):
        from writing_opinion_suggestion_scope import baseline_source_bytes as before_opinion
        raw=before_opinion(path,raw);digest=hashlib.sha256(raw).hexdigest()
    if digest==entry['before_sha256']:return raw
    if digest!=entry['after_sha256']:raise ValueError('Logical-relations source file drift: '+str(path))
    lines=raw.decode().splitlines(keepends=True)
    for h in reversed(entry['hunks']):
        if lines[h['after_start']:h['after_end']]!=h['after']:raise ValueError('Logical-relations source hunk drift')
        lines[h['after_start']:h['after_end']]=h['before']
    before=''.join(lines).encode()
    if hashlib.sha256(before).hexdigest()!=entry['before_sha256']:raise ValueError('Logical-relations source inverse mismatch')
    return before
