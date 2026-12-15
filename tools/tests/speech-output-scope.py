from pathlib import Path
import hashlib,json,unittest
from speech_output_scope import manifest,baseline_runtime_bytes
ROOT=Path(__file__).resolve().parents[2]
class Scope(unittest.TestCase):
 def test_only_five_existing_runtime_or_build_files(self):
  self.assertEqual(set(manifest()['files']),{'js/core/store.js','js/ui/pages-teaching.js','js/ui/app.js','index.html','tools/build_all.py'})
 def test_exact_roundtrip_restores_published_input(self):
  frozen=json.loads((ROOT/'docs/reviews/english-independent-output-20261003/input-hashes.json').read_text())['files']
  for name,e in manifest()['files'].items():
   raw=(ROOT/name).read_bytes();self.assertEqual(hashlib.sha256(raw).hexdigest(),e['after_sha256'])
   before=baseline_runtime_bytes(name,raw)
   self.assertEqual(hashlib.sha256(before).hexdigest(),frozen[name])
   self.assertEqual(before,(ROOT/'tools/tests/fixtures/speech-output-before'/name.replace('/','__')).read_bytes())
   self.assertEqual(baseline_runtime_bytes(name,before),before)
 def test_extra_deleted_or_partial_bytes_fail_closed(self):
  for name,e in manifest()['files'].items():
   raw=(ROOT/name).read_bytes()
   for bad in [raw+b'\n',raw[:-1],b'!'+raw[1:]]:
    with self.assertRaises(ValueError):baseline_runtime_bytes(name,bad)
 def test_only_three_exact_new_runtime_data_files(self):
  added=manifest()['additions']
  self.assertEqual(set(added),{'js/core/speech_output.js','js/ui/pages-speech-output.js','js/data/speechOutput.js'})
  for name,h in added.items():self.assertEqual(hashlib.sha256((ROOT/name).read_bytes()).hexdigest(),h)
 def test_unrelated_data_has_no_exception(self):
  for name in ['js/data/courseContent.js','js/data/teachingGuides.js','js/core/storage_db.js']:
   self.assertEqual(baseline_runtime_bytes(name,b'unknown'),b'unknown')
if __name__=='__main__':unittest.main(verbosity=2)
