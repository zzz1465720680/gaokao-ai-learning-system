"""Strict inverse for one source-card correction; all other data must match."""
from copy import deepcopy
from pathlib import Path
import sys,hashlib,json
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import writing_body as I
def project(data,kind):
    if I.canonical(data)!=I.B["sha256"][kind]:
        from writing_closings_scope import project as before_closings
        data=before_closings(data,kind)
    out=getattr(I,'project_'+kind)(data,False) if kind in ('kb','course') else deepcopy(data)
    if I.canonical(out)!=I.B['sha256'][kind]:raise ValueError('Unrelated '+kind+' drift outside writing-body correction')
    return out

def baseline_source(rows):
    if I.canonical(rows)!=I.B["source_sha256"]:
        from writing_closings_scope import baseline_source as before_closings
        rows=before_closings(rows)
    out=deepcopy(rows);row=I.target(out)
    if row not in (I.B['source_before'],I.source_after()):raise ValueError('Unknown writing-body author source')
    row.clear();row.update(deepcopy(I.B['source_before']))
    if I.canonical(out)!=I.B['source_sha256']:raise ValueError('Unrelated author source changed with writing body')
    return out

def baseline_english_bytes(path,raw):
    """Undo only this approved data layer; preserve exact old serialization checks."""
    fmt=I.B['english_serialization'].get(path)
    if fmt and hashlib.sha256(raw).hexdigest()==fmt['before_sha256']:return raw
    from writing_closings_scope import baseline_english_bytes as before_closings_bytes
    raw=before_closings_bytes(path,raw)
    if not fmt:return raw
    text=raw.decode();prefix,suffix=fmt['prefix'],fmt['suffix']
    if not text.startswith(prefix) or not text.endswith(suffix):raise ValueError('English serialization outside reviewed scope: '+path)
    data=json.loads(text[len(prefix):-len(suffix)])
    serialize=lambda d:(prefix+json.dumps(d,ensure_ascii=False,indent=fmt['indent'])+suffix).encode()
    if serialize(data)!=raw:raise ValueError('English whitespace/serialization drift: '+path)
    kind='kb' if path.endswith('knowledgeBase.js') else 'course'
    before=serialize(project(data,kind))
    if hashlib.sha256(before).hexdigest()!=fmt['before_sha256']:raise ValueError('English baseline bytes do not match: '+path)
    return before
