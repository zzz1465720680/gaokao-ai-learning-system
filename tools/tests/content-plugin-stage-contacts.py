"""Explicit diagram-only contact localization; ambiguous declarations fail closed."""
from pathlib import Path
from copy import deepcopy
from unittest.mock import patch
import unittest,sys
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'));from content_plugins import build as b
PATH='content/packages/physics-magnetic-motion-applications-five/manifest.json'
class StageContacts(unittest.TestCase):
 @classmethod
 def setUpClass(cls):cls.manifest=b.read(ROOT,PATH);cls.physics=b.dataset(ROOT,'js/data/physics.js')
 def build(self,mutate):
  m=deepcopy(self.manifest);mutate(m);return b.compile_package(ROOT,m,self.physics)
 def test_only_second_example_receives_svg_only_partial(self):
  p=self.build(lambda m:None);g=p['guides']['PHY-EM-0034'];target='PHY-EM-0035-practice'
  self.assertNotIn(target,[r['question_id'] for r in g['example_cross_question_exposures'][0]])
  edge=next(r for r in g['example_cross_question_exposures'][1] if r['question_id']==target);self.assertEqual(edge['scope'],'partial-answer');self.assertIn('#stage-conclusion-2',edge['detail'])
  author=b.read(ROOT,g['source_refs'][0]);cards={c['id']:c for c in self.physics['cards']};concept=b.contacts(author['exposure']['concepts']['reasons']+author['exposure']['other_text']['reasons'],cards,self.physics['questions']);self.assertEqual(g['concept_cross_question_exposures'],[r for r in concept if r['question_id'] in self.physics['questions'] and r['knowledge_id']!='PHY-EM-0034'])
  self.assertIn('不是磁力做功，能量来自缝隙电场',p['figures']['figures']['em34-e2-solution']['description'])
  self.assertNotIn('不是磁力做功，能量来自缝隙电场',p['figures']['figures']['em34-e1-solution']['description'])
 def test_missing_mapping_is_not_silently_spread_or_dropped(self):
  with self.assertRaisesRegex(ValueError,'Diagram-only'):self.build(lambda m:m.pop('diagram_stage_contacts'))
 def test_ambiguous_excerpt_rejected(self):
  with self.assertRaisesRegex(ValueError,'ambiguous'):self.build(lambda m:m['diagram_stage_contacts'][0].update(excerpt='本组只包含本阶段信息'))
 def test_wrong_stage_and_unmatched_text_rejected(self):
  for change in [{'stage_id':'stage-conclusion-1'},{'excerpt':'not in the real SVG'}]:
   with self.subTest(change=change),self.assertRaisesRegex(ValueError,'wrong stage'):self.build(lambda m:m['diagram_stage_contacts'][0].update(change))
 def test_undeclared_target_or_upgraded_strength_rejected(self):
  for change in [{'question_id':'PHY-EM-0032-check'},{'scope':'core-answer'}]:
   with self.subTest(change=change),self.assertRaisesRegex(ValueError,'author SVG'):self.build(lambda m:m['diagram_stage_contacts'][0].update(change))
 def test_unknown_fields_ids_stages_duplicates_rejected(self):
  for mutate in [lambda m:m['diagram_stage_contacts'][0].update(callback='bad'),lambda m:m['diagram_stage_contacts'][0].update(knowledge_id='PHY-EM-0031'),lambda m:m['diagram_stage_contacts'][0].update(stage_id='all'),lambda m:m['diagram_stage_contacts'].append(deepcopy(m['diagram_stage_contacts'][0]))]:
   with self.assertRaises(ValueError):self.build(mutate)
 def test_mapping_excerpt_must_be_in_author_target_declaration(self):
  read=b.read
  def changed(root,path):
   value=read(root,path)
   if path.endswith('PHY-EM-0034/lesson.json'):
    value=deepcopy(value)
    for r in value['exposure']['diagram_svg']['reasons']:
     if r['question_id']=='PHY-EM-0035-practice':r['excerpt']='vmax = |q|BR/m'
   return value
  with patch.object(b,'read',side_effect=changed),self.assertRaisesRegex(ValueError,'author SVG'):self.build(lambda m:None)
 def test_old_package_fingerprints_and_guides_unchanged(self):
  old=b.dataset(ROOT,'js/data/scienceGuides.js')
  for p in b.compile_registry(ROOT):
   if p['manifest']['id']==self.manifest['id']:continue
   self.assertEqual(old['content_plugins']['packages'][p['manifest']['id']],b.runtime_manifest(p))
   for k,g in p['guides'].items():self.assertEqual(old['guides'][k],g)
if __name__=='__main__':unittest.main(verbosity=2)
