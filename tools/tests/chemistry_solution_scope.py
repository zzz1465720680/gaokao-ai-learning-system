"""Strict test-only inverse for one preparation guide and one additive native visual."""
from pathlib import Path
import hashlib,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import chemistry_solution_preparation as C
ROOT=Path(__file__).resolve().parents[2]
def baseline_science_guides(data):
    if C.canonical(data)!=C.B['science_sha256']:
        from math_geometric_scope import baseline_science_guides as before_geometric
        data=before_geometric(data)
    return C.project_guides(data,False)
def baseline_runtime_bytes(path,raw):
    if path!='js/ui/teaching-diagrams.js':return raw
    digest=hashlib.sha256(raw).hexdigest()
    if digest not in [C.B['renderer_before_sha256'],C.B['renderer_after_sha256']]:
        from math_geometric_scope import baseline_runtime_bytes as before_geometric_ui
        raw=before_geometric_ui(path,raw);digest=hashlib.sha256(raw).hexdigest()
    if digest==C.B['renderer_before_sha256']:return raw
    if digest!=C.B['renderer_after_sha256']:raise ValueError('Preparation renderer changed outside frozen additive scope')
    fragment=(ROOT/'tools/content/chemistry_solution_visual.js').read_bytes();dispatch=b"if(v.kind==='solution-preparation-ledger')return solutionPreparationLedger(v);"
    if hashlib.sha256(fragment).hexdigest()!=C.B['visual_fragment_sha256'] or raw.count(fragment)!=1 or raw.count(dispatch)!=1:raise ValueError('Preparation visual source/dispatch drift')
    before=raw.replace(fragment,b'',1).replace(dispatch,b'',1)
    if hashlib.sha256(before).hexdigest()!=C.B['renderer_before_sha256']:raise ValueError('Original renderer fingerprint mismatch after preparation inverse')
    return before
