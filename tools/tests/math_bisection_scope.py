"""Strict test-only inverse of the reviewed bisection teaching addition."""
from pathlib import Path
from copy import deepcopy
import sys,json,hashlib
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import math_bisection as B
def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def baseline_science_guides(data):
 from physics_sensor_scope import baseline_science_guides as before_sensor
 data=before_sensor(data)
 if data.get(B.KEY)!=B.record() or data.get('guides',{}).get(B.KID)!=B.D['guide']:raise ValueError('Bisection guide/record drift')
 if data.get('version')!=B.B['science_version']+'+'+B.VERSION or data.get('meta')!=B.extended_meta() or data.get('sources')!=B.B['science_sources']+[B.source_record()]:raise ValueError('Bisection metadata/source drift')
 out=deepcopy(data);del out['guides'][B.KID];del out[B.KEY];out['meta']=deepcopy(B.B['science_meta']);out['version']=B.B['science_version'];out['sources']=deepcopy(B.B['science_sources'])
 if canonical(out)!=B.B['science_sha256']:raise ValueError('Other science teaching changed outside bisection scope')
 return out

def baseline_runtime_bytes(path,raw):
 from future_past_scope import baseline_runtime_bytes as before_future
 raw=before_future(path,raw)
 if path!=B.B['ui_path']:return raw
 if raw!=B.B['ui_after_text'].encode() or hashlib.sha256(raw).hexdigest()!=B.B['ui_after_sha256']:raise ValueError('Bisection renderer scope drift')
 before=B.B['ui_before_text'].encode()
 if hashlib.sha256(before).hexdigest()!=B.B['ui_before_sha256']:raise ValueError('Original renderer fingerprint mismatch')
 return before
