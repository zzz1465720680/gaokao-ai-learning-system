"""Strict inverse of the exact six-guide addition and reviewed runtime delta.

The inverse never accepts a partly integrated guide or an arbitrary runtime
change. Original data/runtime hashes remain the historical test authorities.
"""
from pathlib import Path
import hashlib
import json
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from content import organic_structure_evidence as O

UI_MANIFEST_SHA256 = '6cd435ab1af5a612e05daec8bb9b8277dddace6b5fc028ae51bbd26080e602d6'


def baseline_science_guides(data):
    if 'organic_functional_reactions_extension' in data:
        from organic_functional_scope import baseline_science_guides as before_functional
        data = before_functional(data)
    return O.project_guides(data, False)


def runtime_manifest():
    raw = (ROOT / 'tools/tests/fixtures/organic-structure-ui-scope.json').read_bytes()
    if hashlib.sha256(raw).hexdigest() != UI_MANIFEST_SHA256:
        raise ValueError('Reviewed organic structure runtime manifest changed')
    return json.loads(raw)


def baseline_runtime_bytes(path, raw):
    entry = runtime_manifest()['files'].get(str(path))
    if entry is None:
        return raw
    digest = hashlib.sha256(raw).hexdigest()
    if digest == entry['before_sha256']:
        return raw
    if digest != entry['after_sha256']:
        from organic_functional_scope import baseline_runtime_bytes as before_functional
        raw = before_functional(path, raw)
        digest = hashlib.sha256(raw).hexdigest()
    if digest != entry['after_sha256']:
        raise ValueError('Runtime drift outside reviewed organic structure scope: ' + str(path))
    lines = raw.decode('utf-8').splitlines(keepends=True)
    for hunk in reversed(entry['hunks']):
        start, end = hunk['after_start'], hunk['after_end']
        if lines[start:end] != hunk['after']:
            raise ValueError('Organic structure runtime inverse hunk mismatch: ' + str(path))
        lines[start:end] = hunk['before']
    before = ''.join(lines).encode('utf-8')
    if hashlib.sha256(before).hexdigest() != entry['before_sha256']:
        raise ValueError('Organic structure runtime inverse baseline mismatch: ' + str(path))
    return before
