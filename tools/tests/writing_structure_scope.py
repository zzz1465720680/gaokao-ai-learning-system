"""Exact inverse of the one-card consistency correction; no guide replacement."""
from pathlib import Path
from copy import deepcopy
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import writing_structure as S
def project(data,kind):
    if S.canonical(data)!=S.B['sha256'][kind]:
        from reading_sentence_scope import project as before_reading
        data=before_reading(data,kind)
    out=getattr(S,'project_'+kind)(data,False) if kind in ('kb','course') else deepcopy(data)
    if S.canonical(out)!=S.B['sha256'][kind]:raise ValueError('Unrelated '+kind+' drift outside writing-structure correction')
    return out
def baseline_source(rows):
    if S.canonical(rows)!=S.B['source_sha256']:
        from reading_sentence_scope import baseline_source as before_reading
        rows=before_reading(rows)
    out=deepcopy(rows);row=S.target(out)
    if row not in (S.B['source_before'],S.source_after()):raise ValueError('Unknown writing-structure author source')
    row.clear();row.update(deepcopy(S.B['source_before']))
    if S.canonical(out)!=S.B['source_sha256']:raise ValueError('Unrelated author source changed with writing structure')
    return out
