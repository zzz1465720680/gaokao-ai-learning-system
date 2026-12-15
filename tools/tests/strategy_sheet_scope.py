"""Strict test-only inverse for STRAT-0003; reject partial and unrelated drift."""
from copy import deepcopy
from pathlib import Path
import hashlib,json,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import strategy_sheet as I
ROOT=Path(__file__).resolve().parents[2]

def project(data,kind):
    if I.canonical(data)!=I.B['sha256'][kind]:
        from strategy_score_scope import project as before_score
        data=before_score(data,kind)
    out=getattr(I,'project_'+kind)(data,False) if kind in ('kb','course','teaching') else deepcopy(data)
    if I.canonical(out)!=I.B['sha256'][kind]:raise ValueError('Unrelated '+kind+' drift outside strategy-sheet correction')
    return out

def baseline_source(rows):
    if I.canonical(rows)!=I.B['source_sha256']:
        from strategy_score_scope import baseline_source as before_score
        rows=before_score(rows)
    out=deepcopy(rows);row=I.target(out)
    if row not in (I.B['source_before'],I.source_after()):raise ValueError('Unknown sheet author source')
    row.clear();row.update(deepcopy(I.B['source_before']))
    if I.canonical(out)!=I.B['source_sha256']:raise ValueError('Unrelated author source changed with sheet')
    return out

def baseline_english_bytes(path,raw):
    fmt=I.B['english_serialization'].get(path)
    if not fmt:return raw
    if hashlib.sha256(raw).hexdigest()==fmt['before_sha256']:return raw
    from strategy_score_scope import baseline_english_bytes as before_score
    raw=before_score(path,raw)
    text=raw.decode();prefix,suffix=fmt['prefix'],fmt['suffix']
    if not text.startswith(prefix) or not text.endswith(suffix):raise ValueError('Sheet serialization outside reviewed scope: '+path)
    data=json.loads(text[len(prefix):-len(suffix)])
    serialize=lambda d:(prefix+json.dumps(d,ensure_ascii=False,**fmt['format'])+suffix).encode()
    if serialize(data)!=raw:raise ValueError('Sheet whitespace/serialization drift: '+path)
    kind={'knowledgeBase.js':'kb','courseContent.js':'course','teachingGuides.js':'teaching'}[Path(path).name]
    before=serialize(project(data,kind))
    if hashlib.sha256(before).hexdigest()!=fmt['before_sha256']:raise ValueError('Sheet baseline bytes do not match: '+path)
    return before

UI_MANIFEST_SHA256 = '740c1875d7f059176fabda85e07440616884dde805c596ef24c688dabd39d292'
def runtime_manifest():
    raw=(ROOT/'tools/tests/fixtures/strategy-sheet-ui-scope.json').read_bytes()
    if hashlib.sha256(raw).hexdigest()!=UI_MANIFEST_SHA256:raise ValueError('Reviewed sheet runtime manifest changed')
    return json.loads(raw)

def baseline_runtime_bytes(path,raw):
    entry=runtime_manifest()['files'].get(str(path))
    if entry is None:return raw
    digest=hashlib.sha256(raw).hexdigest()
    if digest==entry['before_sha256']:return raw
    if digest!=entry['after_sha256']:
        from strategy_score_scope import baseline_runtime_bytes as before_score
        raw=before_score(path,raw);digest=hashlib.sha256(raw).hexdigest()
    if digest!=entry['after_sha256']:raise ValueError('Runsheet drift outside reviewed sheet scope: '+str(path))
    lines=raw.decode('utf-8').splitlines(keepends=True)
    for hunk in reversed(entry['hunks']):
        start,end=hunk['after_start'],hunk['after_end']
        if lines[start:end]!=hunk['after']:raise ValueError('Sheet runtime inverse hunk mismatch: '+str(path))
        lines[start:end]=hunk['before']
    before=''.join(lines).encode('utf-8')
    if hashlib.sha256(before).hexdigest()!=entry['before_sha256']:raise ValueError('Sheet runtime inverse baseline mismatch: '+str(path))
    return before

SOURCE_MANIFEST_SHA256 = 'df23085b2b870c6e9aaa535b4fa87679a06467c62d805ac6f61a45bfe85c3a4c'
def source_manifest():
    raw=(ROOT/'tools/tests/fixtures/strategy-sheet-source-scope.json').read_bytes()
    if hashlib.sha256(raw).hexdigest()!=SOURCE_MANIFEST_SHA256:raise ValueError('Sheet source manifest drift')
    return json.loads(raw)
def baseline_source_bytes(path,raw):
    entry=source_manifest()['files'].get(str(path))
    if entry is None:return raw
    digest=hashlib.sha256(raw).hexdigest()
    if digest==entry['before_sha256']:return raw
    if digest!=entry['after_sha256']:
        from strategy_score_scope import baseline_source_bytes as before_score
        raw=before_score(path,raw);digest=hashlib.sha256(raw).hexdigest()
    if digest!=entry['after_sha256']:raise ValueError('Sheet source file drift: '+str(path))
    lines=raw.decode().splitlines(keepends=True)
    for h in reversed(entry['hunks']):
        if lines[h['after_start']:h['after_end']]!=h['after']:raise ValueError('Sheet source hunk drift')
        lines[h['after_start']:h['after_end']]=h['before']
    before=''.join(lines).encode()
    if hashlib.sha256(before).hexdigest()!=entry['before_sha256']:raise ValueError('Sheet source inverse mismatch')
    return before
