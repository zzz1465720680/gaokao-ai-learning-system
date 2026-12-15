"""Scoped migration tests: fixed trusted adapter, legacy output, safe inputs."""
from pathlib import Path
from copy import deepcopy
from unittest.mock import patch
import unittest,sys,json,hashlib,runpy
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content_plugins import biology as b
from content_plugins import build as physics
class BiologyPlugin(unittest.TestCase):
 def test_fixed_registry_matches_runtime(self):
  self.assertEqual(b.verify_current(),b.dataset(ROOT,'js/data/biologyContentPlugins.js'))
 def test_unknown_capabilities_and_ids_fail_closed(self):
  read=b.read
  for field,value in [('run','evil.py'),('adapter','import:evil'),('author_head','0'*40),('knowledge_ids',list(b.KIDS)[::-1]),('packet','../outside')]:
   def changed(root,path):
    m=read(root,path)
    return {**m,field:value} if path==b.PATH else m
   with patch.object(b,'read',side_effect=changed):
    with self.assertRaises(ValueError):b.compile_registry()
 def test_missing_duplicate_and_unknown_registry_fail_closed(self):
  read=b.read
  for paths in [[],[b.PATH,b.PATH],['../outside.json']]:
   with patch.object(b,'read',side_effect=lambda root,p: {'schema':'gaokao-biology-content-registry-1','packages':paths} if p=='content/biology-registry.json' else read(root,p)):
    with self.assertRaises(ValueError):b.compile_registry()
 def test_changed_asset_or_source_binding_fail_closed(self):
  read=b.read
  for path in [next(p for p in read(ROOT,b.PATH)['bindings'] if p.startswith('assets/')),b.legacy.B['stage_manifest']]:
   def changed(root,p):
    m=read(root,p)
    if p==b.PATH:m['bindings'][path]='0'*64
    return m
   with patch.object(b,'read',side_effect=changed):
    with self.assertRaisesRegex(ValueError,'Frozen biology input changed'):b.compile_registry()
 def test_existing_acceptance_failure_is_not_bypassed(self):
  with patch.object(b.workflow,'evaluate',return_value={'status':'rejected','errors':['controlled failure']}):
   with self.assertRaisesRegex(ValueError,'v2 acceptance'):b.compile_registry()
 def test_other_root_rejected(self):
  with self.assertRaisesRegex(ValueError,'repository root'):b.compile_registry(ROOT.parent)
 def test_actual_build_tail_keeps_full_object_and_serialization(self):
  actual=b.dataset(ROOT,'js/data/scienceGuides.js');tail=runpy.run_path(str(ROOT/'tools/tests/content-plugin-build-tail.py'))
  modules=tail['biology_modules'](ROOT);self.assertEqual(modules[0],('biology_organelles_transport',b))
  before,replay=tail['detach_biology'](actual,ROOT)
  legacy=b.legacy.extend_guides(deepcopy(before),b.dataset(ROOT,'js/data/biology.js'))
  migrated=b.extend_guides(deepcopy(before),b.dataset(ROOT,'js/data/biology.js'))
  self.assertEqual(json.dumps(legacy,ensure_ascii=False),json.dumps(migrated,ensure_ascii=False))
  self.assertEqual(json.dumps(actual,ensure_ascii=False),json.dumps(replay(before),ensure_ascii=False))
  with self.assertRaisesRegex(ValueError,'Never replace'):b.extend_guides(actual,b.dataset(ROOT,'js/data/biology.js'))
 def test_registry_generation_is_idempotent_and_nonmutating(self):
  paths=['js/data/scienceGuides.js','js/data/physicsKinematicsFigures.js','content/registry.json','tools/content_plugins/build.py']
  before={p:(ROOT/p).read_bytes() for p in paths};reg=b.runtime_registry()
  self.assertEqual(reg,b.runtime_registry());self.assertEqual(before,{p:(ROOT/p).read_bytes() for p in paths})
 def test_exact_stage_assets_and_fingerprints(self):
  m=b.compile_registry()[0];biology=b.dataset(ROOT,'js/data/biology.js');s=b.dataset(ROOT,'js/data/scienceGuides.js');r=b.runtime_registry()['packages'][b.ID]
  assets=[]
  for kid in b.KIDS:
   g=s['guides'][kid];self.assertEqual(r['guide_fingerprints'][kid],physics.fingerprint(g))
   for e in g['examples']:
    for stage in ['question','analysis','conclusion']:
     p=e['biology_'+stage+'_diagram']['asset'];assets.append(p);self.assertEqual(m['bindings'][p],hashlib.sha256((ROOT/p).read_bytes()).hexdigest())
  self.assertEqual(len(set(assets)),30)
if __name__=='__main__':unittest.main(verbosity=2)
