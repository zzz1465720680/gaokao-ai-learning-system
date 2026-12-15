"""Strict inverse for one finite-geometric guide and an additive native renderer."""
from pathlib import Path
import hashlib,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import math_geometric_sum as G
ROOT=Path(__file__).resolve().parents[2]
def baseline_science_guides(data):
    if G.canonical(data)!=G.B['science_sha256']:
        from math_weighted_scope import baseline_science_guides as before_weighted
        data=before_weighted(data)
    return G.project_guides(data,False)
def baseline_runtime_bytes(path,raw):
    if path!='js/ui/teaching-diagrams.js':return raw
    digest=hashlib.sha256(raw).hexdigest()
    if digest not in [G.B['renderer_before_sha256'],G.B['renderer_after_sha256']]:
        from math_weighted_scope import baseline_runtime_bytes as before_weighted_ui
        raw=before_weighted_ui(path,raw);digest=hashlib.sha256(raw).hexdigest()
    if digest==G.B['renderer_before_sha256']:return raw
    if digest!=G.B['renderer_after_sha256']:raise ValueError('Geometric renderer changed outside frozen additive scope')
    fragment=(ROOT/'tools/content/math_geometric_visual.js').read_bytes();dispatch=b"if(v.kind==='finite-geometric-cancellation')return finiteGeometricCancellation(v);"
    if hashlib.sha256(fragment).hexdigest()!=G.B['visual_fragment_sha256'] or raw.count(fragment)!=1 or raw.count(dispatch)!=1:raise ValueError('Geometric visual source/dispatch drift')
    before=raw.replace(fragment,b'',1).replace(dispatch,b'',1)
    if hashlib.sha256(before).hexdigest()!=G.B['renderer_before_sha256']:raise ValueError('Original renderer fingerprint mismatch after geometric inverse')
    return before
