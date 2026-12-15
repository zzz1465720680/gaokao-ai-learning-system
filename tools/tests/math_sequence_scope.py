"""Strict inverse for the approved sequence representations and additive native SVG."""
from pathlib import Path
import hashlib,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import math_sequence_representation as Q
ROOT=Path(__file__).resolve().parents[2]
def baseline_science_guides(data):
    if 'chemistry_ester_hydrolysis_extension' in data:
        from chemistry_ester_scope import baseline_science_guides as before_ester
        data=before_ester(data)
    return Q.project_guides(data,False)
def baseline_runtime_bytes(path,raw):
    if path!='js/ui/teaching-diagrams.js':return raw
    digest=hashlib.sha256(raw).hexdigest()
    if digest not in [Q.B['renderer_before_sha256'],Q.B['renderer_after_sha256']]:
        from chemistry_ester_scope import baseline_runtime_bytes as before_ester
        raw=before_ester(path,raw);digest=hashlib.sha256(raw).hexdigest()
    if digest==Q.B['renderer_before_sha256']:return raw
    if digest!=Q.B['renderer_after_sha256']:raise ValueError('Sequence renderer outside reviewed additive scope')
    fragment=(ROOT/'tools/content/math_sequence_visual.js').read_bytes();dispatch=b"if(v.kind==='sequence-discrete-representations')return sequenceDiscreteRepresentations(v);"
    if hashlib.sha256(fragment).hexdigest()!=Q.B['visual_fragment_sha256'] or raw.count(fragment)!=1 or raw.count(dispatch)!=1:raise ValueError('Sequence visual fragment or dispatch changed')
    before=raw.replace(fragment,b'',1).replace(dispatch,b'',1)
    if hashlib.sha256(before).hexdigest()!=Q.B['renderer_before_sha256']:raise ValueError('Sequence previous renderer fingerprint mismatch')
    return before
