"""Ten-lesson integration checks only; accepted science and pixels are not re-reviewed."""
from pathlib import Path
from copy import deepcopy
import hashlib
import json
import re
import sys
import unittest
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.chemistry_ten import B,KIDS,converted_guide,read_source,canonical
from content.chemistry_washing_answer_clarification import project_chemistry,QID,D

def data(path):
 return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/path).read_text(),maxsplit=1)[1].strip().rstrip(';'))
def counts(gs):return (len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples']))
def q(k,n=1):return 'CHEM-'+k+'-APPLY-'+str(n)

class ChemistryTen(unittest.TestCase):
 def test_all_frozen_packets_author_evidence_and_unaffected_subjects_unchanged(self):
  for path,digest in B['protected_files'].items():
   with self.subTest(path=path):self.assertEqual(hashlib.sha256((ROOT/path).read_bytes()).hexdigest(),digest)

 def test_exact_original_corpus_and_single_documented_answer_change(self):
  current=data('js/data/chemistry.js');old=project_chemistry(current,after=False)
  self.assertEqual(canonical(old),B['chemistry_sha256'])
  self.assertEqual((len(current['cards']),len(current['questions'])),(193,386))
  self.assertEqual(set(current['questions']),set(old['questions']))
  self.assertEqual([k for k in current['questions'] if current['questions'][k]!=old['questions'][k]],[QID])
  self.assertEqual([c['id'] for c in current['cards'] if c!=next(x for x in old['cards'] if x['id']==c['id'])],['CHEM-EXPT-0015'])
  self.assertEqual(current['questions'][QID]['answer_revision']['previous_answer'],old['questions'][QID]['answer'])
  self.assertEqual(project_chemistry(old,after=True),current)

 def test_all_prior_121_guides_unchanged(self):
  s=data('js/data/scienceGuides.js');old={k:g for k,g in s['guides'].items() if k not in KIDS}
  self.assertEqual(len(old),121);self.assertEqual(canonical(old),B['prior_guides_sha256'])
  self.assertEqual(set(s['guides'])-set(old),set(KIDS))

 def test_projection_preserves_original_problem_source_and_accepted_review_status(self):
  gs=data('js/data/scienceGuides.js')['guides'];old=project_chemistry(data('js/data/chemistry.js'),after=False)
  for kid in KIDS:
   with self.subTest(kid=kid):
    source=read_source(kid);g=gs[kid];self.assertEqual(g,converted_guide(kid))
    self.assertIs(g['human_reviewed'],False);self.assertEqual(g['status'],'AUTHOR_DRAFT')
    self.assertEqual(g['scope'],source['scope']+[c['title']+'：'+c['body'] for c in source['concepts']])
    for field in ('sources','recap','pitfalls'):self.assertEqual(g[field],source[field])
    for i,e in enumerate(source['examples']):
     original=old['questions'][kid+'-APPLY-'+str(i+1)]
     self.assertEqual(source['original_questions'][i],original)
     self.assertEqual(source['original_examples'][i],{'problem':original['prompt'],'question_id':original['id']})
     self.assertEqual(e['problem'],original['prompt'])
     self.assertEqual(g['examples'][i]['problem'],e['problem']+'\n前提与模型：\n'+'\n'.join(e['assumptions']))
     self.assertEqual(g['examples'][i]['answer'],e['answer']+'\n自查：\n'+'\n'.join(e['checks']))
     self.assertEqual([r['body'] for r in g['examples'][i]['steps']],e['steps'])
     for field in ('checks','assumptions','transfer'):self.assertEqual(g['examples'][i][field],e[field])
    self.assertEqual(g['diagram']['description'],source['diagram']['fallback'])

 def test_exact_region_membership_independent_of_adapter(self):
  # Each tuple is concept extra, example0 extra, example1 extra, diagram extra.
  expected={
   'EXPT-0001':([],[],[],[]),'EXPT-0002':([],[],[],[]),
   'EXPT-0003':([q('EXPT-0001')],[],[q('EXPT-0003'),q('ELEM-0023',2)],[q('EXPT-0001')]),
   'EXPT-0004':([q('EXPT-0006',2),q('EXPT-0001')],[q('EXPT-0001')],[q('EXPT-0006',2)],[q('EXPT-0006',2),q('EXPT-0001')]),
   'EXPT-0005':([q('EXPT-0006',2)],[q('EXPT-0006',2)],[],[q('EXPT-0006',2)]),
   'EXPT-0006':([q('ELEM-0023')],[q('ELEM-0023')],[],[q('ELEM-0023')]),
   'EXPT-0007':([q('EXPT-0022',2),q('EXPT-0006',2),q('EXPT-0005'),q('ELEM-0029',2)],[q('EXPT-0022',2),q('EXPT-0005'),q('ELEM-0029',2)],[q('EXPT-0006',2),q('EXPT-0022',2)],[q('EXPT-0022',2),q('EXPT-0006',2),q('EXPT-0005'),q('ELEM-0029',2)]),
   'EXPT-0015':([q('EXPT-0022',2)],[q('EXPT-0022',2)],[],[q('EXPT-0022',2)]),
   'EXPT-0016':([q('FLOW-0005')],[],[q('FLOW-0005'),q('EXPT-0016')],[q('FLOW-0005')]),
   'FLOW-0005':([q('EXPT-0015',2),q('EXPT-0016',2),q('EXPT-0014',2),q('FLOW-0007',2)],[q('EXPT-0016',2),q('EXPT-0015',2),q('FLOW-0007',2)],[q('EXPT-0014',2),q('FLOW-0005'),q('FLOW-0007',2)],[q('EXPT-0016',2),q('EXPT-0014',2),q('FLOW-0007',2)])}
  gs=data('js/data/scienceGuides.js')['guides']
  for suffix,(concept,e0,e1,diagram) in expected.items():
   kid='CHEM-'+suffix;g=gs[kid];own=[q(suffix),q(suffix,2)]
   self.assertEqual(set(g['concept_review_question_ids']),set(own+concept),kid)
   self.assertEqual([set(r) for r in g['example_review_question_ids']],[set([own[0]]+e0),set([own[1]]+e1)],kid)
   self.assertEqual(set(g['diagram']['review_question_ids']),set(own+diagram),kid)
   self.assertEqual(set(g['review_question_ids']),set(own+concept+e0+e1+diagram),kid)

 def test_region_specific_strength_and_partial_does_not_become_core(self):
  gs=data('js/data/scienceGuides.js')['guides']
  core_pairs={('CHEM-EXPT-0003',q('EXPT-0001')),('CHEM-EXPT-0004',q('EXPT-0006',2)),('CHEM-EXPT-0007',q('EXPT-0022',2)),('CHEM-EXPT-0015',q('EXPT-0022',2)),('CHEM-FLOW-0005',q('EXPT-0015',2)),('CHEM-FLOW-0005',q('EXPT-0014',2))}
  partial_overrides={('CHEM-EXPT-0015','diagram',q('EXPT-0022',2)),('CHEM-FLOW-0005','diagram',q('EXPT-0014',2)),('CHEM-FLOW-0005','example0',q('EXPT-0015',2))}
  for kid in KIDS:
   g=gs[kid]
   self.assertEqual({(kid,r['question_id']) for r in g['cross_question_exposures'] if r['scope']=='core-answer'},{pair for pair in core_pairs if pair[0]==kid})
   for name,refs,rows in [('concept',g['concept_review_question_ids'],g['concept_cross_question_exposures']),('diagram',g['diagram']['review_question_ids'],g['diagram_cross_question_exposures'])]+[('example'+str(i),g['example_review_question_ids'][i],g['example_cross_question_exposures'][i]) for i in range(2)]:
    self.assertEqual({r['question_id'] for r in rows},{qid for qid in refs if not qid.startswith(kid+'-APPLY-')})
    for r in rows:
     expected='core-answer' if (kid,r['question_id']) in core_pairs and (kid,name,r['question_id']) not in partial_overrides else 'partial-answer'
     self.assertEqual(r['scope'],expected,(kid,name,r['question_id']))

 def test_repeated_example_contacts_have_actual_accepted_text(self):
  self.assertIn('第一题主要跟踪$T$下降',read_source('CHEM-EXPT-0003')['examples'][1]['checks'][2])
  self.assertIn('已知阳性对照核检测有效性',read_source('CHEM-EXPT-0007')['examples'][1]['steps'][4])
  self.assertIn('30 g来自',read_source('CHEM-EXPT-0016')['examples'][1]['steps'][0])
  flow=read_source('CHEM-FLOW-0005')['examples'][1]
  self.assertIn('25.0 g理论值',flow['assumptions'][0]);self.assertIn('按纯产品计算就偏高',flow['steps'][2])

 def test_static_registry_exact_bytes_and_narrow_shared_changes(self):
  snippet=(ROOT/'tools/content/chemistry_ten_visual.js').read_text();current=(ROOT/'js/ui/teaching-diagrams.js').read_text()
  self.assertEqual(current.count(snippet),1)
  restored=current.replace(snippet,'').replace("if(v.kind==='chemistry-ten')return chemistryTen(v);",'')
  self.assertEqual(hashlib.sha256(restored.encode()).hexdigest(),B['diagrams_before_sha256'])
  registry=json.loads(re.search(r'var registry=(.*);',snippet).group(1));self.assertEqual(set(registry),set(KIDS))
  for kid in KIDS:self.assertEqual(registry[kid]['asset'],B['submissions'][kid]['asset']);read_source(kid)
  text=(ROOT/'js/core/subjects.js').read_text()
  for row in reversed(B['subjects_replacements']):self.assertEqual(text.count(row['after']),1);text=text.replace(row['after'],row['before'])
  self.assertEqual(hashlib.sha256(text.encode()).hexdigest(),B['subjects_before_sha256'])

 def test_build_preserves_legacy_chemistry_inputs_with_one_new_adapter(self):
  current=(ROOT/'tools/build_teaching_guides.py').read_text()
  addition="    from content.chemistry_ten import extend_guides as extend_chemistry_ten\n    science_out=extend_chemistry_ten(science_out,current_chemistry)\n"
  loading="    from content.chemistry_washing_answer_clarification import project_chemistry\n    current_chemistry=dataset(ROOT/'js/data/chemistry.js')\n    legacy_chemistry=project_chemistry(current_chemistry,after=False)\n"
  self.assertEqual(current.count(addition),1);self.assertEqual(current.count(loading),1)
  restored=current.replace(addition,'').replace(loading,'').replace('legacy_chemistry)',"dataset(ROOT/'js/data/chemistry.js'))")
  self.assertEqual(hashlib.sha256(restored.encode()).hexdigest(),B['build_before_sha256'])

 def test_totals_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values())
  self.assertEqual(counts([s['guides'][k] for k in KIDS]),(10,20,119));self.assertEqual(counts(gs),(131,262,1576))
  self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),(67,134,733))
  self.assertEqual(counts([g for g in gs if g['subject']=='math']),(45,90,637))
  self.assertEqual(tuple(s['meta'][k] for k in ('lessons','worked_examples','worked_steps')),counts(gs))
  self.assertEqual(s['meta']['static_svg_diagrams'],56)
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),(141,331,1582))
  mirror=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(mirror['science'],s['meta']);self.assertEqual(mirror['english'],e['meta'])

if __name__=='__main__':unittest.main(verbosity=2)
