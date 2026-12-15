"""Strict inverse for one source-card correction; all other data must match."""
from copy import deepcopy
from pathlib import Path
import sys,hashlib,json
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import writing_closings as I
def project(data,kind):
    if I.canonical(data)!=I.B['sha256'][kind]:
        from writing_speech_scope import project as before_speech
        data=before_speech(data,kind)
    out=getattr(I,'project_'+kind)(data,False) if kind in ('kb','course','teaching') else deepcopy(data)
    if I.canonical(out)!=I.B['sha256'][kind]:raise ValueError('Unrelated '+kind+' drift outside writing-closings correction')
    return out

def baseline_source(rows):
    if I.canonical(rows)!=I.B['source_sha256']:
        from writing_speech_scope import baseline_source as before_speech
        rows=before_speech(rows)
    out=deepcopy(rows);row=I.target(out)
    if row not in (I.B['source_before'],I.source_after()):raise ValueError('Unknown writing-closings author source')
    row.clear();row.update(deepcopy(I.B['source_before']))
    if I.canonical(out)!=I.B['source_sha256']:raise ValueError('Unrelated author source changed with writing closings')
    return out

def baseline_english_bytes(path,raw):
    """Undo only this approved data layer; preserve exact old serialization checks."""
    fmt=I.B['english_serialization'].get(path)
    if not fmt:
        from physics_spring_scope import baseline_runtime_bytes as before_spring
        return before_spring(path,raw)
    if hashlib.sha256(raw).hexdigest()==fmt['before_sha256']:return raw
    from writing_speech_scope import baseline_english_bytes as before_speech_bytes
    raw=before_speech_bytes(path,raw)
    text=raw.decode();prefix,suffix=fmt['prefix'],fmt['suffix']
    if not text.startswith(prefix) or not text.endswith(suffix):raise ValueError('English serialization outside reviewed scope: '+path)
    data=json.loads(text[len(prefix):-len(suffix)])
    serialize=lambda d:(prefix+json.dumps(d,ensure_ascii=False,**fmt['format'])+suffix).encode()
    if serialize(data)!=raw:raise ValueError('English whitespace/serialization drift: '+path)
    kind={'knowledgeBase.js':'kb','courseContent.js':'course','teachingGuides.js':'teaching'}[Path(path).name]
    before=serialize(project(data,kind))
    if hashlib.sha256(before).hexdigest()!=fmt['before_sha256']:raise ValueError('English baseline bytes do not match: '+path)
    return before
