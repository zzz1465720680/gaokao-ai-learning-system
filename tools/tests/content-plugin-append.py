"""Append-only registry and preview-region receipt regression checks."""
from pathlib import Path
import sys,unittest,tempfile,subprocess,shutil,json
from copy import deepcopy
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content_plugins import build as b
class AppendTests(unittest.TestCase):
 @classmethod
 def setUpClass(c):
  c.s=b.dataset(ROOT,'js/data/scienceGuides.js');c.f=b.dataset(ROOT,'js/data/physicsKinematicsFigures.js');c.plans=b.compile_registry(ROOT)
 def test_cli_apply_preserves_historical_matrix_and_writes_generated_report(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=Path(tmp)/'repo';shutil.copytree(ROOT,root,ignore=shutil.ignore_patterns('__pycache__','.delivery'))
   historical='docs/reviews/content-plugin-pilot-20261006/region-matrix.json';before=(root/historical).read_bytes()
   subprocess.run([sys.executable,str(root/'tools/content_plugins/build.py'),'--root',str(root),'--apply'],check=True,capture_output=True,env={**__import__('os').environ,'PYTHONPATH':str(root/'tools')})
   self.assertEqual((root/historical).read_bytes(),before)
   report=json.loads((root/'docs/generated/content-plugins/region-matrix.json').read_text())
   self.assertEqual(set(report['lessons']),{k for p in self.plans for k in p['guides']})
   self.assertEqual(report['lessons']['PHY-EM-0024']['example-1']['mothers'][0]['scope'],'partial-answer')
 def test_old_package_deletion_rejected(self):
  with patch.object(b,'compile_registry',return_value=self.plans[1:]):
   with self.assertRaisesRegex(ValueError,'removed or changed'):b.project(ROOT,self.s,self.f)
 def test_old_manifest_change_rejected(self):
  plans=deepcopy(self.plans);plans[0]['manifest']['author_head']='a'*40
  with patch.object(b,'compile_registry',return_value=plans):
   with self.assertRaisesRegex(ValueError,'removed or changed'):b.project(ROOT,self.s,self.f)
 def test_append_preserves_every_old_guide_and_figure(self):
  p=self.plans[-1];s,replay_tail=__import__('runpy').run_path(str(ROOT/'tools/tests/content-plugin-build-tail.py'))['detach_biology'](self.s,ROOT);f=deepcopy(self.f);m=p['manifest'];del s['content_plugins']['packages'][m['id']]
  for kid in m['knowledge_ids']:s['guides'].pop(kid);s['meta']['outline_deepened_ids'].remove(kid)
  for key,n in zip(['lessons','worked_examples','worked_steps'],b.counts(p['guides'])):s['meta'][key]-=n
  s['version']=s['version'][:-len(m['id'])-1];s['sources']=[x for x in s['sources'] if x.get('id')!=m['id']]
  out=b.project(ROOT,s,f)
  for k,v in s['guides'].items():self.assertEqual(v,out[0]['guides'][k])
  self.assertEqual(f,out[1]);self.assertEqual(replay_tail(out[0]),self.s)
 def test_em24_actual_given_partial_receipt_and_no_free_question_mount(self):
  p=next(p for p in self.plans if 'PHY-EM-0024' in p['guides']);g=p['guides']['PHY-EM-0024'];e=g['examples'][1]
  self.assertTrue(e['persist_question_preview']);r=next(r for r in e['reference_examples'] if r['question_id']=='PHY-EM-0024-mother');self.assertEqual(r['scope'],'partial-answer');self.assertIn('初UAB=+8 V',r['detail'])
  self.assertNotIn('PHY-EM-0024-practice',[r['question_id'] for r in p['figures']['questions']])
  self.assertIn('stage-question-2',p['figures']['figures']['em24-e2-given']['source_stages'])
 def test_given_contact_unknown_target_rejected(self):
  read=b.read
  def modified(root,path):
   v=read(root,path)
   if path.endswith('PHY-EM-0024/lesson.json'):
    v=deepcopy(v)
    for r in v['exposure']['diagram_svg']['reasons']:
     if '继承C=3' in r['excerpt']:r['question_id']='PHY-EM-9999-mother'
   return v
  with patch.object(b,'read',side_effect=modified):
   with self.assertRaises((ValueError,KeyError)):b.compile_registry(ROOT)
if __name__=='__main__':unittest.main(verbosity=2)
