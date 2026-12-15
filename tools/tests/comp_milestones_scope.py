"""Strict test-only inverse for COMP-0004; reject partial and unrelated drift."""
from copy import deepcopy
from pathlib import Path
import hashlib,json,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import comp_milestones as I
ROOT=Path(__file__).resolve().parents[2]

def project(data,kind):
    out=getattr(I,'project_'+kind)(data,False) if kind in ('kb','course','teaching') else deepcopy(data)
    if I.canonical(out)!=I.B['sha256'][kind]:raise ValueError('Unrelated '+kind+' drift outside comp-milestones correction')
    return out

def baseline_source(rows):
    out=deepcopy(rows);row=I.target(out)
    if row not in (I.B['source_before'],I.source_after()):raise ValueError('Unknown comp_milestones author source')
    row.clear();row.update(deepcopy(I.B['source_before']))
    if I.canonical(out)!=I.B['source_sha256']:raise ValueError('Unrelated author source changed with comp_milestones')
    return out

def baseline_english_bytes(path,raw):
    fmt=I.B['english_serialization'].get(path)
    if not fmt:return raw
    if hashlib.sha256(raw).hexdigest()==fmt['before_sha256']:return raw
    text=raw.decode();prefix,suffix=fmt['prefix'],fmt['suffix']
    if not text.startswith(prefix) or not text.endswith(suffix):raise ValueError('Milestones serialization outside reviewed scope: '+path)
    data=json.loads(text[len(prefix):-len(suffix)])
    serialize=lambda d:(prefix+json.dumps(d,ensure_ascii=False,**fmt['format'])+suffix).encode()
    if serialize(data)!=raw:raise ValueError('Milestones whitespace/serialization drift: '+path)
    kind={'knowledgeBase.js':'kb','courseContent.js':'course','teachingGuides.js':'teaching'}[Path(path).name]
    before=serialize(project(data,kind))
    if hashlib.sha256(before).hexdigest()!=fmt['before_sha256']:raise ValueError('Milestones baseline bytes do not match: '+path)
    return before

UI_MANIFEST_SHA256 = 'a922b2d18fbbdbfc0809459afe3e0a7f2918a10a5efd137ee96b5b635edd7887'
def runtime_manifest():
    raw=(ROOT/'tools/tests/fixtures/comp-milestones-ui-scope.json').read_bytes()
    if hashlib.sha256(raw).hexdigest()!=UI_MANIFEST_SHA256:raise ValueError('Reviewed comp_milestones runtime manifest changed')
    return json.loads(raw)

def baseline_runtime_bytes(path,raw):
    entry=runtime_manifest()['files'].get(str(path))
    if entry is None:return raw
    digest=hashlib.sha256(raw).hexdigest()
    if digest==entry['before_sha256']:return raw
    if digest!=entry['after_sha256']:raise ValueError('Runcomp_milestones drift outside reviewed comp_milestones scope: '+str(path))
    lines=raw.decode('utf-8').splitlines(keepends=True)
    for hunk in reversed(entry['hunks']):
        start,end=hunk['after_start'],hunk['after_end']
        if lines[start:end]!=hunk['after']:raise ValueError('Milestones runtime inverse hunk mismatch: '+str(path))
        lines[start:end]=hunk['before']
    before=''.join(lines).encode('utf-8')
    if hashlib.sha256(before).hexdigest()!=entry['before_sha256']:raise ValueError('Milestones runtime inverse baseline mismatch: '+str(path))
    return before

SOURCE_MANIFEST_SHA256 = 'efe3ffa0996d519ef40de919846c3319cabada7daab2bf7e806ba98de5857d77'
def source_manifest():
    raw=(ROOT/'tools/tests/fixtures/comp-milestones-source-scope.json').read_bytes()
    if hashlib.sha256(raw).hexdigest()!=SOURCE_MANIFEST_SHA256:raise ValueError('Milestones source manifest drift')
    return json.loads(raw)
def baseline_source_bytes(path,raw):
    entry=source_manifest()['files'].get(str(path))
    if entry is None:return raw
    digest=hashlib.sha256(raw).hexdigest()
    if digest==entry['before_sha256']:return raw
    if digest!=entry['after_sha256']:raise ValueError('Milestones source file drift: '+str(path))
    lines=raw.decode().splitlines(keepends=True)
    for h in reversed(entry['hunks']):
        if lines[h['after_start']:h['after_end']]!=h['after']:raise ValueError('Milestones source hunk drift')
        lines[h['after_start']:h['after_end']]=h['before']
    before=''.join(lines).encode()
    if hashlib.sha256(before).hexdigest()!=entry['before_sha256']:raise ValueError('Milestones source inverse mismatch')
    return before
