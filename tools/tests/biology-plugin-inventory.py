"""Data-independent fault tests; not course/runtime acceptance."""
from pathlib import Path
from copy import deepcopy
from unittest.mock import patch
from types import SimpleNamespace
import json,sys,unittest,runpy
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content_plugins import biology as b
class Inventory(unittest.TestCase):
 def test_ordered_inventory_is_exactly_thirteen_reviewed_packages(self):
  rows=b.runtime_inventory();self.assertEqual([r['id'] for r in rows],[b.ID,'biology-enzymes-atp-respiration-five','biology-succession-energy-five','biology-cycles-stability-five','biology-conservation-fermentation-five','biology-microbiology-evidence-five','biology-cell-engineering-five','biology-embryos-dna-tools-five','biology-expression-verification-five','biology-biosafety-microscopy-five','biology-observation-controls-five','biology-quantitative-experiments-five','biology-calibration-evidence-four']);self.assertEqual(sum(len(r['knowledge_ids']) for r in rows),64)
 def test_generated_literals_are_current_without_mutation(self):
  paths=list(b.generated_sections());before={p:(ROOT/p).read_bytes() for p in paths};b.verify_runtime_inventory();self.assertEqual(before,{p:(ROOT/p).read_bytes() for p in paths})
 def test_duplicate_package_adapter_and_cross_package_ids_rejected(self):
  first,second=b.TRUSTED[:2]
  for changed in [{**second,'id':first['id']},{**second,'adapter':first['adapter']},{**second,'legacy':SimpleNamespace(KIDS=first['legacy'].KIDS,AUTHOR=second['legacy'].AUTHOR)}]:
   with patch.object(b,'TRUSTED',(first,changed)):
    with self.assertRaises(ValueError):b.trusted_profiles()
 def test_unknown_identity_and_manifest_capability_rejected_before_data_read(self):
  with self.assertRaises(ValueError):b.trusted_profile('import:evil')
  spec=b.TRUSTED[1];m=b.read(ROOT,'content/packages/'+spec['id']+'/manifest.json')
  for field,value in [('run','evil.py'),('adapter','import:evil'),('id',b.ID),('author_head','0'*40),('knowledge_ids',list(reversed(m['knowledge_ids']))),('packet','../outside')]:
   with self.assertRaises(ValueError):b.compile_package(ROOT,{**m,field:value},spec)
 def test_missing_extra_reordered_registry_rejected_before_data_read(self):
  read=b.read;paths=read(ROOT,'content/biology-registry.json')['packages']
  for wrong in [paths[:1],paths[::-1],paths+paths[:1],['../escape']]:
   with patch.object(b,'read',side_effect=lambda root,p: {'schema':'gaokao-biology-content-registry-1','packages':wrong} if p=='content/biology-registry.json' else read(root,p)):
    with self.assertRaisesRegex(ValueError,'registry'):b.compile_registry()
 def test_marker_duplication_missing_and_stale_inventory_rejected(self):
  original=Path.read_text
  for change in [lambda s:s.replace('// END GENERATED BIOLOGY TRUSTED INVENTORY','// missing'),lambda s:s.replace('// BEGIN GENERATED BIOLOGY TRUSTED INVENTORY','// BEGIN GENERATED BIOLOGY TRUSTED INVENTORY\n// BEGIN GENERATED BIOLOGY TRUSTED INVENTORY'),lambda s:s.replace('var biologyTrustedPackages =','var biologyTrustedPackages = null; //')]:
   with patch.object(Path,'read_text',lambda p,*a,**k:change(original(p,*a,**k)) if str(p).endswith('/js/core/subjects.js') else original(p,*a,**k)):
    with self.assertRaises(ValueError):b.verify_runtime_inventory()
 def test_actual_build_keeps_both_registered_slots_and_twenty_tail_modules(self):
  helper=runpy.run_path(str(ROOT/'tools/tests/content-plugin-build-tail.py'));calls=helper['discover_biology_calls'](ROOT)
  self.assertEqual(len(calls),30);self.assertEqual(calls[:2],[(None,b.ID),(None,'biology-enzymes-atp-respiration-five')]);self.assertEqual(calls[17],('biology_plant_experiments_ecology',None));self.assertEqual(calls[18],('biology_population_community',None));self.assertEqual(calls[19],(None,'biology-succession-energy-five'));self.assertEqual(calls[20],(None,'biology-cycles-stability-five'));self.assertEqual(calls[21],(None,'biology-conservation-fermentation-five'));self.assertEqual(calls[22],(None,'biology-microbiology-evidence-five'));self.assertEqual(calls[23],(None,'biology-cell-engineering-five'));self.assertEqual(calls[24],(None,'biology-embryos-dna-tools-five'));self.assertEqual(calls[25],(None,'biology-expression-verification-five'));self.assertEqual(calls[26],(None,'biology-biosafety-microscopy-five'));self.assertEqual(calls[27],(None,'biology-observation-controls-five'));self.assertEqual(calls[28],(None,'biology-quantitative-experiments-five'));self.assertEqual(calls[-1],(None,'biology-calibration-evidence-four'))
 def test_second_manifest_only_binds_published_enzyme_inputs(self):
  m=b.read(ROOT,'content/packages/biology-enzymes-atp-respiration-five/manifest.json');self.assertEqual(m['author_head'],'736021f9cd2d7fdd72374bb259ef83db452cd6d5');self.assertEqual(len([p for p in m['bindings'] if p.startswith('assets/')]),30)
  import hashlib
  for path,digest in m['bindings'].items():self.assertEqual(hashlib.sha256((ROOT/path).read_bytes()).hexdigest(),digest)
if __name__=='__main__':unittest.main(verbosity=2)
