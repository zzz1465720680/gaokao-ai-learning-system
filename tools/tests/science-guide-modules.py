"""Necessary checks for immutable baseline + fixed additive module IO."""
from pathlib import Path
import sys,json,hashlib,unittest
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content_plugins import science_modules as m
EXPECTED='536bdbd2ed861d62e0d2efde66ba31919cf8224c55607284de2e52018a0fedf1'
def digest(data):return hashlib.sha256(json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
def outputs():
 paths=['js/data/scienceGuides.js','js/data/scienceModuleManifest.js']+[r['path'] for r in m.registry(ROOT)['modules']]
 return {p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths}
class Modules(unittest.TestCase):
 def test_effective_object_is_exact_accepted_719(self):
  value=m.read_science(ROOT);self.assertEqual(digest(value),EXPECTED);self.assertEqual(len(value['guides']),719)
  self.assertEqual(len(m.baseline(ROOT)['guides']),680)
 def test_build_twice_deterministic_and_never_writes_baseline(self):
  before=outputs()
  for _ in range(2):self.assertEqual(digest(m.build_modules(ROOT)),EXPECTED);self.assertEqual(outputs(),before)
 def test_registered_current_entrypoints_keep_modules_and_old_file(self):
  from content_plugins.biology import trusted_profile,verify_current
  before=outputs()
  for pid in ['biology-organelles-transport-five','biology-calibration-evidence-four']:
   self.assertEqual(digest(trusted_profile(pid)['legacy'].apply_current(ROOT)),EXPECTED)
  verify_current(ROOT);self.assertEqual(outputs(),before)
 def test_intermediate_physics_build_does_not_write_science(self):
  from content_plugins import build
  with patch.object(build,'project',return_value=({}, {}, {}, {})),patch.object(build,'dataset',return_value={}),patch.object(build,'write_outputs') as write:
   build.extend_build(ROOT,{})
   self.assertIs(write.call_args.kwargs['include_science'],False)
if __name__=='__main__':unittest.main(verbosity=2)
