"""Exact test-only inverse of approved speech-output runtime delta."""
from pathlib import Path
import hashlib,json
ROOT=Path(__file__).resolve().parents[2]
MANIFEST_SHA256='abd7f14f0286c720f13fa39db5a56b25ed8b4ecefd120e4aa4db8399f023b7c0'
def manifest():
 raw=(ROOT/'tools/tests/fixtures/speech-output-scope.json').read_bytes()
 if hashlib.sha256(raw).hexdigest()!=MANIFEST_SHA256:raise ValueError('Speech output scope manifest changed')
 return json.loads(raw)
def baseline_runtime_bytes(path,raw):
 entry=manifest()['files'].get(str(path))
 if entry is None:return raw
 digest=hashlib.sha256(raw).hexdigest()
 if digest==entry['before_sha256']:return raw
 if digest!=entry['after_sha256']:raise ValueError('Runtime drift outside speech output scope: '+str(path))
 lines=raw.decode().splitlines(keepends=True)
 for h in reversed(entry['hunks']):
  start,end=h['after_start'],h['after_end']
  if lines[start:end]!=h['after']:raise ValueError('Speech output inverse hunk mismatch')
  lines[start:end]=h['before']
 result=''.join(lines).encode()
 if hashlib.sha256(result).hexdigest()!=entry['before_sha256']:raise ValueError('Speech output baseline mismatch')
 return result
