"""Actual baseline-data acceptance. Missing data is an error, never a skipped pass."""
from pathlib import Path
from copy import deepcopy
import json,hashlib,sys,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content_plugins import biology as b
from content_plugins.build import counts
FIXTURE=json.loads((ROOT/'tools/tests/fixtures/biology-enzyme-baseline-integrity.json').read_text())
def blob(raw):return hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
def serial(value):return json.dumps(value,ensure_ascii=False,separators=(',',':'))
class Preservation(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.science=b.dataset(ROOT,'js/data/scienceGuides.js');cls.biology=b.dataset(ROOT,'js/data/biology.js')
  if b.dataset(ROOT,'js/data/biologyContentPlugins.js')!=b.verify_current():raise AssertionError('Generate and verify the two-package registry explicitly before acceptance; tests will not repair it')
 def test_exact_baseline_artifacts_and_all_existing_guides(self):
  for path,sha in FIXTURE['files'].items():self.assertEqual(blob((ROOT/path).read_bytes()),sha,path)
  self.assertEqual(len(self.science['guides']),FIXTURE.get('science_guides',632))
 def test_old_registry_row_and_order_preserved(self):
  path='tools/tests/fixtures/biology-first-plugin-registry.js';self.assertEqual(blob((ROOT/path).read_bytes()),FIXTURE['first_registry_blob'])
  old=b.dataset(ROOT,path);new=b.runtime_registry();self.assertEqual(list(new['packages']),[b.ID,'biology-enzymes-atp-respiration-five'])
  self.assertEqual(serial(old['packages'][b.ID]),serial(new['packages'][b.ID]));self.assertEqual(new,b.dataset(ROOT,'js/data/biologyContentPlugins.js'))
  self.assertEqual(len(self.science['content_plugins']['packages']),22)
 def test_both_registered_guides_match_legacy_serialization(self):
  for spec in b.trusted_profiles():
   for kid in spec['legacy'].KIDS:self.assertEqual(serial(self.science['guides'][kid]),serial(spec['legacy'].converted_guide(kid,self.biology)[0]))
 def test_both_wrappers_are_exact_legacy_projections(self):
  for spec in b.trusted_profiles():
   module=spec['legacy'];seed=deepcopy(self.science);selected={kid:seed['guides'].pop(kid) for kid in module.KIDS}
   for key,n in zip(['lessons','worked_examples','worked_steps'],counts(selected)):seed['meta'][key]-=n
   # Identical valid input is sent independently through the old projection and
   # the new registration wrapper. This is scoped equivalence, not a full build.
   before=serial(seed);old=module.extend_guides(seed,self.biology);new=b.extend_package(seed,self.biology,spec['id'])
   self.assertEqual(serial(old),serial(new));self.assertEqual(serial(seed),before)
 def test_repeat_registry_generation_leaves_science_and_all_sixty_assets_exact(self):
  paths=['js/data/scienceGuides.js','js/data/biologyContentPlugins.js','js/data/physicsKinematicsFigures.js']
  for spec in b.trusted_profiles():
   paths.extend(p for p in b.read(ROOT,'content/packages/'+spec['id']+'/manifest.json')['bindings'] if p.startswith('assets/'))
  before={p:(ROOT/p).read_bytes() for p in paths}
  for spec in b.trusted_profiles():b.build_package_assets(ROOT,spec['id'])
  self.assertEqual(before,{p:(ROOT/p).read_bytes() for p in paths})
if __name__=='__main__':unittest.main(verbosity=2)
