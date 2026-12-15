"""Strict test-only inverse for the reviewed biology guide and two bounded UI edits."""
from pathlib import Path
import hashlib,json,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import biology_experimental_units as U
ROOT=Path(__file__).resolve().parents[2]
def baseline_science_guides(data):
    if U.canonical(data)!=U.B['science_sha256']:
        from chemistry_solution_scope import baseline_science_guides as before_solution
        data=before_solution(data)
    return U.project_guides(data,False)
def baseline_runtime_bytes(path,raw):
    if path=="js/data/physics.js":
        from physics_spring_scope import baseline_runtime_bytes as before_spring
        return before_spring(path,raw)
    if path not in ['js/ui/teaching-diagrams.js','js/ui/pages-teaching.js']:return raw
    native=path.endswith('/teaching-diagrams.js');key='renderer' if native else 'fallback';digest=hashlib.sha256(raw).hexdigest()
    if not native and digest not in [U.B['fallback_before_sha256'],U.B['fallback_after_sha256']]:
        from writing_speech_scope import baseline_runtime_bytes as before_speech_ui
        raw=before_speech_ui(path,raw);digest=hashlib.sha256(raw).hexdigest()
    if native and digest not in [U.B['renderer_before_sha256'],U.B['renderer_after_sha256']]:
        from chemistry_solution_scope import baseline_runtime_bytes as before_solution_ui
        raw=before_solution_ui(path,raw);digest=hashlib.sha256(raw).hexdigest()
    if digest==U.B[key+'_before_sha256']:return raw
    if digest!=U.B[key+'_after_sha256']:raise ValueError('Biology unit UI changed outside frozen scope: '+path)
    if native:
        fragment=(ROOT/'tools/content/biology_units_visual.js').read_bytes();dispatch=b"if(v.kind==='biology-experimental-units')return biologyExperimentalUnits(v);"
        if hashlib.sha256(fragment).hexdigest()!=U.B['visual_fragment_sha256'] or raw.count(fragment)!=1 or raw.count(dispatch)!=1:raise ValueError('Biology visual source/dispatch drift')
        before=raw.replace(fragment,b'',1).replace(dispatch,b'',1)
    else:
        old=U.B['fallback_before_text'].encode();new=U.B['fallback_after_text'].encode()
        if raw.count(new)!=1:raise ValueError('Diagram text compatibility edit drift')
        before=raw.replace(new,old,1)
    if hashlib.sha256(before).hexdigest()!=U.B[key+'_before_sha256']:raise ValueError('Original UI fingerprint mismatch after biology inverse')
    return before
