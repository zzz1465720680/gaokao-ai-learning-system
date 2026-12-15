"""Exact test-only inverse of the current GRAM-0009 outline expansion."""
from pathlib import Path
import sys,json,hashlib
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import english_future_past as F

def canonical(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def baseline_kb(data):
 from question_tags_scope import baseline_kb as before_tags
 data=before_tags(data)
 if F.target(data['entries'])!=F.knowledge_after():raise ValueError('Future-past KB extension missing or drifted')
 out=F.project_kb(data,False)
 if canonical(out)!=F.B['kb_sha256']:raise ValueError('Unrelated KB drift outside future-past scope')
 return out

def baseline_course(data):
 from question_tags_scope import baseline_course as before_tags
 data=before_tags(data)
 if F.target(data['lessons'])!=F.lesson_after() or data['meta'].get(F.KEY)!=F.VERSION:raise ValueError('Future-past course extension missing or drifted')
 out=F.project_course(data,False)
 if canonical(out)!=F.B['course_sha256']:raise ValueError('Unrelated course drift outside future-past scope')
 return out

def baseline_teaching(data):
 from question_tags_scope import baseline_teaching as before_tags
 data=before_tags(data)
 out=F.teaching_before(data)
 if canonical(out)!=F.B['teaching_sha256']:raise ValueError('Unrelated teaching drift outside future-past scope')
 return out

def baseline_runtime_bytes(path,raw):
 from physics_sensor_scope import baseline_runtime_bytes as before_sensor
 raw=before_sensor(path,raw)
 from question_tags_scope import baseline_runtime_bytes as before_tags
 raw=before_tags(path,raw)
 from natural_candidates_scope import baseline_runtime_bytes as before_candidates
 raw=before_candidates(path,raw)
 if path not in F.B['runtime_before']:return raw
 h=F.B['runtime_hashes'][path]
 if raw!=F.B['runtime_after'][path].encode() or hashlib.sha256(raw).hexdigest()!=h['after']:raise ValueError('Future-past renderer scope drift: '+path)
 before=F.B['runtime_before'][path].encode()
 if hashlib.sha256(before).hexdigest()!=h['before']:raise ValueError('Future-past previous renderer fingerprint drift: '+path)
 return before
