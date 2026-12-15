"""Strict inverse of one reading expansion, including its versioned reference."""
from copy import deepcopy
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import reading_sentence_depth as R
def project(data,kind):
    if R.canonical(data)!=R.B["sha256"][kind]:
        from reading_inference_scope import project as before_inference
        data=before_inference(data,kind)
    out=deepcopy(data) if kind=='bank' else getattr(R,'project_'+kind)(data,False)
    if R.canonical(out)!=R.B['sha256'][kind]:raise ValueError('Unrelated '+kind+' drift outside reading-depth scope')
    return out
def baseline_source(rows):
    if R.canonical(rows)!=R.B["source_sha256"]:
        from reading_inference_scope import baseline_source as before_inference
        rows=before_inference(rows)
    out=deepcopy(rows);row=R.target(out)
    if row not in (R.B['source_before'],R.source_after()):raise ValueError('Unknown reading author source')
    row.clear();row.update(deepcopy(R.B['source_before']))
    if R.canonical(out)!=R.B['source_sha256']:raise ValueError('Unrelated knowledge author source drift')
    return out
def baseline_strategy(rows):
    out=deepcopy(rows);q=R.target(out,R.QID)
    if q not in (R.B['question_before'],R.D['question_after']):raise ValueError('Unknown reading question source')
    q.clear();q.update(deepcopy(R.B['question_before']))
    if R.canonical(out)!=R.B['strategy_source_sha256']:raise ValueError('Unrelated strategy question source drift')
    return out
