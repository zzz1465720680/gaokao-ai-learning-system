"""Bounded integration checks, not a repeat science audit or a browser claim."""
from pathlib import Path
import json,sys,unittest,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content.biology_expression_verification import B,KIDS,AUTHOR,dataset,validate,converted_guide,extend_guides,counts
class BiologyFoundations(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.b=dataset(ROOT/'js/data/biology.js');cls.s=dataset(ROOT/'js/data/scienceGuides.js');cls.r=json.loads((ROOT/'tools/content/biology_expression_verification_regions.json').read_text())
 def test_frozen_scope_and_original_ten(self):
  validate(self.b)
  for kid in KIDS:
   author=json.loads((ROOT/f'{AUTHOR}/{kid}/lesson.json').read_text());g=self.s['guides'][kid]
   self.assertEqual(len(author['original_questions']),2)
   for i,q in enumerate(author['original_questions']):
    self.assertEqual(self.b['questions'][q['id']],q);self.assertEqual(g['examples'][i]['problem'],q['prompt'])
    self.assertEqual(g['examples'][i]['original_question_context'],q.get('context',''))
    self.assertEqual(g['examples'][i]['steps'][1:],[{'title':'步骤 '+str(j+1),'body':s} for j,s in enumerate(author['examples'][i]['steps'])])
 def test_projection_and_regions(self):
  for kid in KIDS:
   g,r=converted_guide(kid,self.b);self.assertEqual(self.s['guides'][kid],g);self.assertEqual(self.r['lessons'][kid]['regions'],r)
   self.assertEqual(set(g['review_question_ids']),{q for row in r.values() for q in row['question_ids']})
   for name,row in r.items():
    self.assertEqual(set(row['question_ids']),{x['question_id'] for typ in ('same','cross') for x in row[typ+'_question_exposures']})
    for edge in row['cross_question_exposures']:
     self.assertEqual(edge['scope'],'core-answer' if kid=='BIO-TECH-0019' and name=='example1' and edge['question_id']=='BIO-TECH-0022-APPLY' else 'partial-answer')
 def test_thirty_stage_resources(self):
  ns='{http://www.w3.org/2000/svg}';n=0
  for kid in KIDS:
   original=ET.parse(ROOT/f'{AUTHOR}/{kid}/diagram.svg').getroot()
   for ex in self.s['guides'][kid]['examples']:
    for stage in ('question','analysis','conclusion'):
     v=ex['biology_'+stage+'_diagram'];svg=ET.parse(ROOT/v['asset']).getroot();n+=1
     groups=svg.findall(ns+'g');self.assertEqual(len(groups),1);self.assertEqual(groups[0].attrib['id'],v['source_stage'])
     self.assertEqual(ET.tostring(groups[0]),ET.tostring(original.find(".//"+ns+"g[@id='"+v['source_stage']+"']")))
     self.assertEqual(svg.find(ns+'title').text,v['title']);self.assertEqual(svg.find(ns+'desc').text,v['description']);self.assertEqual(svg.attrib['data-biology-stage'],stage)
     if stage=='question':self.assertFalse(any(g.attrib.get('id','').endswith(('analysis','conclusion')) for g in svg.iter(ns+'g')))
  self.assertEqual(n,30)
 def test_metadata_and_previous_source_status(self):
  self.assertEqual(counts(self.s['guides']),[self.s['meta'][k] for k in ('lessons','worked_examples','worked_steps')])
  self.assertEqual(self.s['biology_expression_verification_extension']['worked_steps'],60)
  for kid in KIDS:
   g=self.s['guides'][kid];self.assertFalse(g['human_reviewed']);self.assertEqual(g['status'],'AUTHOR_DRAFT');self.assertTrue(g['persist_source_concepts']);self.assertFalse(g['diagram']['review_question_ids'])
 def test_original_boundary_proposals_preserved(self):
  review=json.loads((ROOT/(AUTHOR+'/review.json')).read_text())
  for kid in KIDS:self.assertEqual(self.s['guides'][kid]['source_boundary_proposals'],review['lessons'][kid]['correction_proposals'])

 def test_duplicate_integration_rejected(self):
  with self.assertRaisesRegex(ValueError,'Never replace'):extend_guides(self.s,self.b)
 def test_accepted_stage_contacts_preserved(self):
  manifest=json.loads((ROOT/B['stage_manifest']).read_text())['lessons']
  for kid in KIDS:
   for i in range(2):
    ids={r['question_id'] for stage in manifest[kid][i*3+1:i*3+3] for r in stage['exposures']}
    self.assertTrue(ids<=set(self.s['guides'][kid]['example_review_question_ids'][i]))
if __name__=='__main__':unittest.main()
