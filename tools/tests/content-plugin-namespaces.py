"""Bounded physics card namespace and append-only regression checks."""
from pathlib import Path
import sys, unittest
from copy import deepcopy
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content_plugins import build as b
class NamespaceTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.s=b.dataset(ROOT,'js/data/scienceGuides.js');cls.f=b.dataset(ROOT,'js/data/physicsKinematicsFigures.js');cls.plans=b.compile_registry(ROOT)
 def test_canonical_modules_and_no_numeric_collision(self):
  modules=['EM','THERM','WAVE','OPT','MOD','EXP','SYN']
  for n in [1,9,10,52,99,100,9999]:
   keys=[b.figure_namespace(f'PHY-{module}-{n:04}') for module in modules]
   self.assertEqual(len(set(keys)),len(modules))
   self.assertEqual(keys,[module.lower()+str(n).zfill(2) for module in modules])
 def test_unknown_and_alias_formats_rejected(self):
  for kid in [None,12,'PHY-UNK-0001','CHEM-EM-0001','PHY-em-0001','PHY-EM-1','PHY-EM-001','PHY-EM-00001','PHY-EM-0000','PHY-EM-０００１','PHY-EM-0001\n',' PHY-EM-0001','PHY-EM--001','PHY-EM-0001-practice']:
   with self.subTest(kid=kid),self.assertRaisesRegex(ValueError,'Unsupported physics card identity'):b.figure_namespace(kid)
 def test_noncanonical_manifest_rejected_before_workflow(self):
  m=deepcopy(self.plans[0]['manifest']);m['knowledge_ids'][0]='PHY-UNKNOWN-0001'
  read=b.read
  def modified(root,path):
   value=read(root,path)
   if path==m['packet']+'/config.json':
    value=deepcopy(value);value['lessons'][0]['id']=m['knowledge_ids'][0]
   return value
  with patch.object(b,'read',side_effect=modified),patch.object(b.workflow,'evaluate') as evaluate:
   with self.assertRaisesRegex(ValueError,'Unsupported physics card identity'):b.compile_package(ROOT,m,b.dataset(ROOT,'js/data/physics.js'))
   evaluate.assert_not_called()
 def test_all_legacy_em_keys_exact(self):
  for n in range(1,10000):self.assertEqual(b.figure_namespace(f'PHY-EM-{n:04}'),'em'+str(n).zfill(2))
 def test_existing_projection_is_identical_and_assets_exact(self):
  s,f,assets,_=b.project(ROOT,self.s,self.f)
  self.assertEqual(s,self.s);self.assertEqual(f,self.f)
  for path,raw in assets.items():self.assertEqual(raw,(ROOT/path).read_bytes())
  s2,f2,a2,_=b.project(ROOT,s,f)
  self.assertEqual((s2,f2,a2),(s,f,assets))
 def test_registered_same_id_changed_data_rejected(self):
  plans=deepcopy(self.plans);plans[0]['guides'][plans[0]['manifest']['knowledge_ids'][0]]['intro']='changed'
  with patch.object(b,'compile_registry',return_value=plans),self.assertRaisesRegex(ValueError,'removed or changed'):b.project(ROOT,self.s,self.f)
 def test_existing_figure_collision_still_rejected(self):
  p=deepcopy(self.plans[-1]);s=deepcopy(self.s);del s['content_plugins']['packages'][p['manifest']['id']]
  for kid in p['guides']:s['guides'].pop(kid);s['meta']['outline_deepened_ids'].remove(kid)
  for k,n in zip(['lessons','worked_examples','worked_steps'],b.counts(p['guides'])):s['meta'][k]-=n
  figures=deepcopy(self.f);key=next(iter(p['figures']['figures']));figures['figures'][key]['title']='unrelated figure'
  with self.assertRaisesRegex(ValueError,'Package would replace figure'):b.project(ROOT,s,figures)
if __name__=='__main__':unittest.main(verbosity=2)
