"""Bounded evidence-reading source and versioned material correction checks."""
from pathlib import Path
import sys,json,re,copy,subprocess,unittest,hashlib
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import writing_continuation_reading as I
from writing_chart_materials_scope import project as before_chart, baseline_source as source_before_chart, baseline_runtime_bytes as runtime_before_chart
FILES={'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
def load(k):return before_chart(json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/FILES[k]).read_text(),maxsplit=1)[1].strip().rstrip(';')),k)
class ContinuationReading(unittest.TestCase):
 def test_exact_additive_scope(self):
  for k in FILES:
   d=load(k);b=getattr(I,'project_'+k)(d,False) if k!='bank' else d
   self.assertEqual(I.canonical(b),I.B['sha256'][k])
  self.assertEqual(len(load('teaching')['guides']),113)
  self.assertEqual(len(load('course')['questions']),520)
  self.assertEqual(len(load('bank')['questions']),303)
 def test_author_entry_exact_and_others_unchanged(self):
  import build_kb
  rows=source_before_chart(build_kb.load_entries()[0]);r=I.target(rows);self.assertEqual(r,I.source_after());r.clear();r.update(copy.deepcopy(I.B['source_before']));self.assertEqual(I.canonical(rows),I.B['source_sha256'])
 def test_all_112_previous_guides_and_examples_unchanged(self):
  t=load('teaching');b=I.project_teaching(t,False);self.assertEqual(len(b['guides']),112);self.assertEqual({k:v for k,v in t['guides'].items() if k!=I.KID},b['guides']);self.assertEqual(t['example_supplements'],b['example_supplements'])
  self.assertEqual(t['guides'][I.KID],I.D['guide'])
 def test_source_complete_and_optional(self):
  g=I.D['guide'];self.assertEqual([len(e['steps']) for e in g['examples']],[7,7,8,8]);self.assertEqual(len(g['contrasts']),3)
  for e in g['examples']:self.assertTrue(all(e[k] for k in ('title','problem','answer','transfer')))
  for i,e in enumerate(I.B['source_before']['examples']):self.assertTrue(g['examples'][i]['problem'].startswith('原短例保留：'+e['en']+'\n原译：'+e['zh']+'\n'))
  for i,mid in enumerate(['CN-01','CN-02'],2):self.assertIn(I.B['questions'][mid+'-Q01']['prompt'],g['examples'][i]['problem'])
  self.assertIn('愿意时再练原三题',g['concepts'][-1]['body']);self.assertFalse(g['human_reviewed']);self.assertEqual(I.D['record']['new_questions'],0)
 def test_original_stories_prompts_ids_and_grading_preserved(self):
  c=load('course');old=I.project_course(c,False)
  for k in ('day_bindings',):self.assertEqual(c[k],old[k])
  self.assertEqual(c['questions']['CX-WRITE-0028-01'],old['questions']['CX-WRITE-0028-01'])
  for r in I.D['question_revisions']:
   for k in ('id','question_id','family_id','prompt','knowledge_id','type','purpose','grading','material_id'):self.assertEqual(r['before'][k],r['after'][k])
   self.assertEqual(r['after']['version'],'2');self.assertEqual(c['questions'][r['id']],r['after'])
  for r in I.D['material_revisions']:
   self.assertEqual(r['before']['body'],r['after']['body']);self.assertEqual(r['before']['question_ids'],r['after']['question_ids']);self.assertEqual(c['materials'][r['id']],r['after'])
 def test_minimal_outcome_corrections(self):
  r=I.D['material_revisions'][0];old='A few careful minutes had helped someone keep a plan that mattered to him.';new='Now he could explain what had happened and ask whether the form could still be accepted.'
  self.assertEqual(r['before']['model'].replace(old,new),r['after']['model'])
  self.assertIn('不预设逾期获准',r['after']['scaffold'][1]);self.assertIn('不无依据保证',r['after']['rubric'][-1])
  cn2=I.D['material_revisions'][1];self.assertEqual(cn2['before']['model'],cn2['after']['model']);self.assertIn('可行路线之一',cn2['after']['scaffold'][1]);self.assertIn('不强制',cn2['after']['rubric'][0])
  for r in I.D['material_revisions']:self.assertEqual(r['after']['model_word_count'],len(re.findall(r"\b[A-Za-z]+(?:['’-][A-Za-z]+)*\b",r['after']['model'])))
 def test_source_materials_match_projections(self):
  from content import writing
  for r in I.D['material_revisions']:
   m=copy.deepcopy(next(x for x in writing.MATERIALS if x['id']==r['id']));qs=m.pop('questions');self.assertEqual(qs,[next(q['after'] for q in I.D['question_revisions'] if q['id']==r['id']+'-Q01')]);m['question_ids']=[q['id'] for q in qs];m['word_count']=len(re.findall(r"\b[A-Za-z]+(?:['’-][A-Za-z]+)*\b",m['body']));m['model_word_count']=len(re.findall(r"\b[A-Za-z]+(?:['’-][A-Za-z]+)*\b",m['model']));self.assertEqual(m,r['after'])
 def test_precise_reference_maps(self):
  g=I.D['guide'];self.assertEqual(g['example_review_question_ids'],[[],[],['CX-WRITE-0028-01','CN-01-Q01'],['CN-02-Q01']]);self.assertEqual(g['material_review_question_ids'],{'CN-01':['CX-WRITE-0028-01','CN-01-Q01'],'CN-02':['CN-02-Q01']})
  for i,r in enumerate(I.D['material_revisions'],2):self.assertTrue(g['examples'][i]['answer'].endswith(r['after']['model']))
 def test_idempotence_and_fail_closed(self):
  for k in ('kb','course','teaching'):
   d=load(k);saved=copy.deepcopy(d);fn=getattr(I,'project_'+k);self.assertEqual(fn(fn(d,False),True),d);self.assertEqual(fn(d,True),d);self.assertEqual(d,saved)
  for r in I.D['material_revisions']:
   d=load('course');d['materials'][r['id']]['body']+='drift'
   with self.assertRaises(ValueError):I.project_course(d,False)
 def test_serial_builder_byte_identity(self):
  paths=['js/data/'+x for x in FILES.values()]+['js/data/scienceGuides.js','docs/content/content_manifest.json','docs/content/课程目录.md'];before={p:(ROOT/p).read_bytes() for p in paths}
  for args in [['tools/build_kb.py'],['tools/build_course_content.py','--refresh-continuation-reading-only'],['tools/build_teaching_guides.py']]:subprocess.run([sys.executable,*args],cwd=ROOT,check=True,stdout=subprocess.DEVNULL)
  self.assertEqual(before,{p:(ROOT/p).read_bytes() for p in paths})
if __name__=='__main__':unittest.main()
