"""Strict inverse for one weighted-sum guide and one additive visual implementation."""
from pathlib import Path
import hashlib,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import math_weighted_geometric as W
ROOT=Path(__file__).resolve().parents[2]
def baseline_science_guides(data):
    if W.canonical(data)!=W.B["science_sha256"]:
        from physics_spring_scope import baseline_science_guides as before_spring
        data=before_spring(data)
    return W.project_guides(data,False)
def baseline_runtime_bytes(path,raw):
    if path!='js/ui/teaching-diagrams.js':return raw
    digest=hashlib.sha256(raw).hexdigest()
    if digest not in [W.B['renderer_before_sha256'],W.B['renderer_after_sha256']]:
        from physics_spring_scope import baseline_runtime_bytes as before_spring
        raw=before_spring(path,raw);digest=hashlib.sha256(raw).hexdigest()
    if digest==W.B['renderer_before_sha256']:return raw
    if digest!=W.B['renderer_after_sha256']:raise ValueError('Weighted renderer changed outside frozen additive scope')
    fragment=(ROOT/'tools/content/math_weighted_visual.js').read_bytes();dispatch=b"if(v.kind==='weighted-geometric-cancellation')return weightedGeometricCancellation(v);"
    if hashlib.sha256(fragment).hexdigest()!=W.B['visual_fragment_sha256'] or raw.count(fragment)!=1 or raw.count(dispatch)!=1:raise ValueError('Weighted visual source/dispatch drift')
    before=raw.replace(fragment,b'',1).replace(dispatch,b'',1)
    if hashlib.sha256(before).hexdigest()!=W.B['renderer_before_sha256']:raise ValueError('Original renderer fingerprint mismatch after weighted inverse')
    return before
