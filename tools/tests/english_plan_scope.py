"""Exact test-only inverse of the bounded English agenda change against verified 9ac blobs.

Historical byte guards keep their original hashes. Only five reviewed files can
be projected; any extra byte in those files or any changed manifest is rejected.
"""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MANIFEST_SHA256 = 'ff436e8408e1543482b97b1c6453321b2291fcd5ed6def956f0ae34de00f9795'
_raw = (ROOT / 'tools/tests/fixtures/english-plan-scope.json').read_bytes()
if hashlib.sha256(_raw).hexdigest() != MANIFEST_SHA256:
    raise ValueError('English plan reviewed scope manifest changed')
MANIFEST = json.loads(_raw)


def baseline_runtime_bytes(path, raw):
    # The later independent-output feature owns only these exact new deltas.
    if str(path) in ('js/core/store.js', 'js/ui/app.js', 'index.html', 'tools/build_all.py'):
        from speech_output_scope import baseline_runtime_bytes as before_output
        raw = before_output(path, raw)
    # New bounded science changes project first; original English hashes stay fixed.
    if str(path) in ('js/core/subjects.js', 'js/ui/pages-physics.js', 'js/ui/teaching-diagrams.js'):
        from organic_structure_scope import baseline_runtime_bytes as before_organic
        raw = before_organic(path, raw)
    entry = MANIFEST['files'].get(str(path))
    if entry is None:
        from writing_speech_scope import baseline_runtime_bytes as before_speech
        return before_speech(path, raw)
    digest = hashlib.sha256(raw).hexdigest()
    if digest == entry['before_sha256']:
        return raw
    from writing_speech_scope import baseline_runtime_bytes as before_speech
    raw = before_speech(path, raw)
    digest = hashlib.sha256(raw).hexdigest()
    if digest != entry['after_sha256']:
        raise ValueError('Runtime drift outside reviewed English plan scope: ' + str(path))
    lines = raw.decode('utf-8').splitlines(keepends=True)
    for hunk in reversed(entry['hunks']):
        start, end = hunk['after_start'], hunk['after_end']
        if lines[start:end] != hunk['after']:
            raise ValueError('English plan inverse hunk mismatch: ' + str(path))
        lines[start:end] = hunk['before']
    before = ''.join(lines).encode('utf-8')
    git_blob = hashlib.sha1(b'blob ' + str(len(before)).encode() + b'\0' + before).hexdigest()
    if hashlib.sha256(before).hexdigest() != entry['before_sha256'] or git_blob != entry['before_git_blob']:
        raise ValueError('English plan inverse does not restore verified 9ac bytes: ' + str(path))
    return before
