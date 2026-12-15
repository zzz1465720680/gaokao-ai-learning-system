"""Strict test-only inverse; restore one reviewed card/lesson after validation."""
from pathlib import Path
from copy import deepcopy
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import writing_openings as W
def project(data,kind):
    if W.canonical(data)!=W.B['sha256'][kind]:
        from writing_structure_scope import project as before_structure
        data=before_structure(data,kind)
    out=deepcopy(data) if kind=='bank' else getattr(W,'project_'+kind)(data,False)
    if W.canonical(out)!=W.B['sha256'][kind]:raise ValueError('Unrelated '+kind+' drift outside writing-opening scope')
    return out
def baseline_source(rows):
    if W.canonical(rows)!=W.B['source_sha256']:
        from writing_structure_scope import baseline_source as before_structure
        rows=before_structure(rows)
    out=deepcopy(rows);row=W.target(out)
    if row not in (W.B['source_before'],W.source_after()):raise ValueError('Unknown writing author source cannot be normalized')
    row.clear();row.update(deepcopy(W.B['source_before']))
    if W.canonical(out)!=W.B['source_sha256']:raise ValueError('Unrelated author source drift outside writing-opening scope')
    return out
