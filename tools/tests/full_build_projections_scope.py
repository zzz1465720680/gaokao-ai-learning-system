"""Exact test-only byte inverse for the bounded full-builder repair."""
from pathlib import Path
import hashlib,json
ROOT=Path(__file__).resolve().parents[2]
MANIFEST_SHA256 = '0e57506047f4c7b2f77ac2f3058072843baf4720be35dc574456f2f2de47d98a'
def source_manifest():
    raw=(ROOT/'tools/tests/fixtures/full-build-projections-source-scope.json').read_bytes()
    if hashlib.sha256(raw).hexdigest()!=MANIFEST_SHA256:
        raise ValueError('Full-build repair manifest drift')
    return json.loads(raw)
def baseline_source_bytes(path,raw):
    entry=source_manifest()['files'].get(str(path))
    if entry is None:return raw
    digest=hashlib.sha256(raw).hexdigest()
    if digest not in (entry['before_sha256'],entry['after_sha256']):
        from writing_noun_clauses_scope import baseline_source_bytes as before_noun
        raw=before_noun(path,raw);digest=hashlib.sha256(raw).hexdigest()
    if digest==entry['before_sha256']:return raw
    if digest!=entry['after_sha256']:raise ValueError('Unknown full-build repair source bytes: '+str(path))
    lines=raw.decode('utf-8').splitlines(keepends=True)
    for h in reversed(entry['hunks']):
        if lines[h['after_start']:h['after_end']]!=h['after']:
            raise ValueError('Full-build repair inverse hunk drift')
        lines[h['after_start']:h['after_end']]=h['before']
    before=''.join(lines).encode('utf-8')
    if hashlib.sha256(before).hexdigest()!=entry['before_sha256']:
        raise ValueError('Full-build repair inverse baseline mismatch')
    return before
