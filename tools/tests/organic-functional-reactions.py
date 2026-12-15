"""Frozen accepted packet, exact eight-guide delta, safe assets and strict inverse."""
from pathlib import Path
from copy import deepcopy
import hashlib,json,re,sys,unittest,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content import organic_functional_reactions as O
from organic_functional_scope import baseline_runtime_bytes,runtime_manifest

def load(f): return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/f).read_text(),maxsplit=1)[1].strip().rstrip(';'))
class Functional(unittest.TestCase):
 def test_exact_addition_and_inverse(self):
  current=load('scienceGuides.js');before=O.project_guides(current,False)
  self.assertEqual(len(before['guides']),50);self.assertEqual(len(current['guides']),58)
  self.assertEqual({k:O.canonical(v) for k,v in before['guides'].items()},O.B['original_guide_sha256'])
  self.assertEqual({k:current['guides'][k] for k in before['guides']},before['guides'])
  self.assertEqual([current['meta'][k] for k in ('lessons','worked_examples','worked_steps','static_svg_diagrams')],[58,116,616,15])
  self.assertEqual(O.project_guides(before,True),current);self.assertEqual(O.project_guides(current,True),current)
  self.assertEqual(O.project_guides(before,False),before)
 def test_original_corpus_and_frozen_examples(self):
  chemistry=load('chemistry.js');O.validate(O.D['guides'],chemistry)
  self.assertEqual([len(chemistry[k]) for k in ('cards','lessons','questions')],[193,193,386])
  for kid,g in O.D['guides'].items():
   raw=json.loads((O.SUBMISSION/kid/'lesson.json').read_text())
   self.assertEqual(g['diagram']['description'],raw['diagram']['description']);self.assertEqual(g['diagram']['nodes'],raw['diagram']['nodes'])
   for i,e in enumerate(g['examples']):
    q=chemistry['questions'][kid+'-APPLY-'+str(i+1)];self.assertTrue(e['problem'].startswith(q['prompt']+'\n'))
    self.assertEqual(e['steps'],raw['examples'][i]['steps']);self.assertEqual(e['question_preview'],'展开后查看原题、前提与完整推导。')
    for text in raw['examples'][i]['assumptions']:self.assertIn(text,e['problem'])
    for text in raw['examples'][i]['checks']:self.assertIn(text,e['answer'])
   for concept in raw['concept_review']:self.assertIn(concept['title']+'：'+concept['body'],g['scope'])
 def test_precise_scoped_exposure(self):
  expected=[[1,2],[2],[2],[2],[1,2],[1,2],[2],[1,2]]
  for kid,numbers in zip(O.KIDS,expected):
   self.assertEqual(O.D['guides'][kid]['concept_review_question_ids'],[kid+'-APPLY-'+str(n) for n in numbers]+(['CHEM-ORGC-0001-APPLY-2'] if kid.endswith('0020') else []))
  edges=[e for g in O.D['guides'].values() for e in g.get('cross_question_exposures',[])]
  self.assertEqual(len(edges),5);self.assertEqual(sum(e['scope']=='partial-answer' for e in edges),2)
  g=O.D['guides']['CHEM-ORGC-0020'];qid='CHEM-ORGC-0001-APPLY-2';other='CHEM-PRIN-0021-APPLY-1'
  self.assertIn(qid,g['concept_review_question_ids']);self.assertIn(qid,g['diagram']['review_question_ids']);self.assertNotIn(qid,g['example_review_question_ids'][0]);self.assertIn(qid,g['example_review_question_ids'][1])
  self.assertNotIn(other,g['concept_review_question_ids']);self.assertNotIn(other,g['diagram']['review_question_ids']);self.assertIn(other,g['example_review_question_ids'][0])
  for kid,g in O.D['guides'].items():
   rows=[g['concept_review_question_ids'],g['diagram']['review_question_ids']]+g['example_review_question_ids']
   self.assertEqual(set(g['review_question_ids']),{q for row in rows for q in row})
 def test_fixed_safe_assets_full_text_fallback(self):
  for kid,b in O.B['submissions'].items():
   raw=(ROOT/b['asset']).read_bytes();self.assertEqual(hashlib.sha256(raw).hexdigest(),b['svg_sha256'])
   self.assertEqual(raw,(O.SUBMISSION/kid/'diagram.svg').read_bytes());svg=ET.fromstring(raw)
   fallback=json.dumps(O.D['guides'][kid]['diagram'],ensure_ascii=False)
   for node in svg.iter():
    self.assertNotIn(node.tag.split('}')[-1],['script','image','foreignObject','a'])
    for k,v in node.attrib.items():self.assertFalse(k.lower().startswith('on'));self.assertNotIn('href',k.lower());self.assertNotIn('url(',v.lower())
    if node.tag.endswith('}text') and kid != 'CHEM-ORGC-0016':self.assertIn(re.sub(r'\s','', ''.join(node.itertext())),re.sub(r'\s','',fallback))
   if kid == 'CHEM-ORGC-0016':
    for token in ('H–O_A–H','CH3–O_B–CH3','箭头只表示氧原子对应','A/B在同种甲醇中可任意互换','不证明唯一可辨氧来源','不是真实同位素实验','不声称无氧交换'):self.assertIn(token,fallback)
 def test_mutations_fail_strict_without_input_changes(self):
  for mutation in ['concept','example','other','version','record','partial']:
   data=load('scienceGuides.js');g=data['guides'][O.KIDS[-1]]
   if mutation=='concept':g['concept_review_question_ids'].pop()
   elif mutation=='example':g['examples'][0]['answer']+='drift'
   elif mutation=='other':data['guides']['CHEM-ORGC-0001']['title']+='drift'
   elif mutation=='version':data['version']+='drift'
   elif mutation=='record':data.pop(O.KEY)
   else:data['guides'].pop(O.KIDS[0])
   saved=deepcopy(data)
   with self.assertRaises(ValueError):O.project_guides(data,False)
   self.assertEqual(data,saved)
 def test_runtime_exact_inverse(self):
  for p,e in runtime_manifest()['files'].items():
   raw=(ROOT/p).read_bytes();self.assertEqual(hashlib.sha256(raw).hexdigest(),e['after_sha256'])
   before=baseline_runtime_bytes(p,raw);self.assertEqual(hashlib.sha256(before).hexdigest(),e['before_sha256']);self.assertEqual(baseline_runtime_bytes(p,before),before)
   with self.assertRaises(ValueError):baseline_runtime_bytes(p,raw+b'drift')
 def test_build_reproducibility(self):
  import build_teaching_guides
  from unittest.mock import patch
  from contextlib import redirect_stdout
  from io import StringIO
  expected={str(ROOT/p):(ROOT/p).read_bytes() for p in ('js/data/teachingGuides.js','js/data/scienceGuides.js','docs/recovery/teaching-build.json')}
  got={}
  def capture(path,text,encoding=None,**kwargs):got[str(path)]=text.encode(encoding or 'utf-8');return len(text)
  with patch.object(Path,'write_text',capture),redirect_stdout(StringIO()):build_teaching_guides.build()
  self.assertEqual(got,expected)
if __name__=='__main__':unittest.main(verbosity=2)
