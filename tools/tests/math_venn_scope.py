"""Strict, test-only inverse of the bounded Venn deepening and metadata reader."""
from pathlib import Path
from copy import deepcopy
import sys,hashlib,json
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import math_venn as V

def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def baseline_science_guides(data):
 from math_bisection_scope import baseline_science_guides as before_bisection
 data=before_bisection(data)
 if data.get(V.KEY)!=V.metadata() or data.get('guides',{}).get(V.KID)!=V.D['guide']:raise ValueError('Venn teaching extension drift')
 if data.get('version')!=V.B['science_guides_version']+'+'+V.VERSION or data.get('meta')!=V.extended_meta() or data.get('sources')!=V.B['science_sources']+[V.source_record()]:raise ValueError('Venn metadata/source drift')
 out=deepcopy(data);del out['guides'][V.KID];del out[V.KEY];out['version']=V.B['science_guides_version'];out['meta']=deepcopy(V.B['science_meta']);out['sources']=deepcopy(V.B['science_sources'])
 if canonical(out)!=V.B['science_guides_sha256']:raise ValueError('Previous science guides changed outside Venn scope')
 return out

def baseline_runtime_bytes(path,raw):
 # Normalize only the exact later organic runtime delta before historical guards.
 if path in ('js/core/subjects.js','js/ui/pages-physics.js','js/ui/teaching-diagrams.js'):
  from organic_structure_scope import baseline_runtime_bytes as before_organic
  raw=before_organic(path,raw)
 from math_bisection_scope import baseline_runtime_bytes as before_bisection
 raw=before_bisection(path,raw)
 if path not in V.B['runtime']:return raw
 r=V.B['runtime'][path]
 if raw!=r['after_text'].encode() or hashlib.sha256(raw).hexdigest()!=r['after_sha256']:raise ValueError('Venn runtime scope drift: '+path)
 old=r['before_text'].encode()
 if hashlib.sha256(old).hexdigest()!=r['before_sha256']:raise ValueError('Venn baseline fingerprint drift: '+path)
 return old
