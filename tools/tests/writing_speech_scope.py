"""Strict test-only inverse for WRITE-0036; reject partial and unrelated drift."""
from copy import deepcopy
from pathlib import Path
import hashlib,json,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import writing_speech as I
ROOT=Path(__file__).resolve().parents[2]

def project(data,kind):
    if I.canonical(data)!=I.B['sha256'][kind]:
        from writing_continuation_reading_scope import project as before_continuation
        data=before_continuation(data,kind)
    out=getattr(I,'project_'+kind)(data,False) if kind in ('kb','course','teaching') else deepcopy(data)
    if I.canonical(out)!=I.B['sha256'][kind]:raise ValueError('Unrelated '+kind+' drift outside writing-speech correction')
    return out

def baseline_source(rows):
    if I.canonical(rows)!=I.B['source_sha256']:
        from writing_continuation_reading_scope import baseline_source as before_continuation
        rows=before_continuation(rows)
    out=deepcopy(rows);row=I.target(out)
    if row not in (I.B['source_before'],I.source_after()):raise ValueError('Unknown writing-speech author source')
    row.clear();row.update(deepcopy(I.B['source_before']))
    if I.canonical(out)!=I.B['source_sha256']:raise ValueError('Unrelated author source changed with writing speech')
    return out

def baseline_english_bytes(path,raw):
    fmt=I.B['english_serialization'].get(path)
    if not fmt:return raw
    if hashlib.sha256(raw).hexdigest()==fmt['before_sha256']:return raw
    from writing_continuation_reading_scope import baseline_english_bytes as before_continuation
    raw=before_continuation(path,raw)
    text=raw.decode();prefix,suffix=fmt['prefix'],fmt['suffix']
    if not text.startswith(prefix) or not text.endswith(suffix):raise ValueError('Speech serialization outside reviewed scope: '+path)
    data=json.loads(text[len(prefix):-len(suffix)])
    serialize=lambda d:(prefix+json.dumps(d,ensure_ascii=False,**fmt['format'])+suffix).encode()
    if serialize(data)!=raw:raise ValueError('Speech whitespace/serialization drift: '+path)
    kind={'knowledgeBase.js':'kb','courseContent.js':'course','teachingGuides.js':'teaching'}[Path(path).name]
    before=serialize(project(data,kind))
    if hashlib.sha256(before).hexdigest()!=fmt['before_sha256']:raise ValueError('Speech baseline bytes do not match: '+path)
    return before

UI_MANIFEST_SHA256 = '23bd744c41ef7cd39174b5873012625f25c977d9aca7543f895d4d6a75927b1a'
def runtime_manifest():
    raw=(ROOT/'tools/tests/fixtures/writing-speech-ui-scope.json').read_bytes()
    if hashlib.sha256(raw).hexdigest()!=UI_MANIFEST_SHA256:raise ValueError('Reviewed speech UI manifest changed')
    manifest=json.loads(raw)
    initial=(ROOT/'tools/tests/fixtures/writing-speech-ui-initial-scope.json').read_bytes()
    if hashlib.sha256(initial).hexdigest()!=manifest['initial_scope_sha256']:raise ValueError('Initial reviewed speech UI scope changed')
    for path,entry in json.loads(initial)['files'].items():
        if entry!=manifest['files'].get(path):raise ValueError('Initial reviewed speech UI hunks changed')
    return manifest

def baseline_runtime_bytes(path,raw):
    entry=runtime_manifest()['files'].get(str(path))
    if entry is None:return raw
    digest=hashlib.sha256(raw).hexdigest()
    if digest==entry['before_sha256']:return raw
    from writing_chart_materials_scope import baseline_runtime_bytes as before_chart
    from writing_continuation_reading_scope import baseline_runtime_bytes as before_continuation
    if digest!=entry['after_sha256']:
        raw=before_continuation(path,before_chart(path,raw));digest=hashlib.sha256(raw).hexdigest()
    if digest!=entry['after_sha256']:raise ValueError('Runtime drift outside reviewed speech scope: '+str(path))
    lines=raw.decode('utf-8').splitlines(keepends=True)
    for hunk in reversed(entry['hunks']):
        start,end=hunk['after_start'],hunk['after_end']
        if lines[start:end]!=hunk['after']:raise ValueError('Speech UI inverse hunk mismatch: '+str(path))
        lines[start:end]=hunk['before']
    before=''.join(lines).encode('utf-8')
    if hashlib.sha256(before).hexdigest()!=entry['before_sha256']:raise ValueError('Speech UI inverse baseline mismatch: '+str(path))
    return before
