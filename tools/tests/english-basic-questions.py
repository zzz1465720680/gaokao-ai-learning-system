from english_plan_scope import baseline_runtime_bytes as english_plan_baseline_bytes
from pathlib import Path
from copy import deepcopy
import json,re,sys,subprocess,hashlib,unittest,tempfile
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import english_basic_questions as F
from basic_questions_scope import project
FILES={'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
from writing_openings_scope import project as before_openings
def load(kind):return before_openings(json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/FILES[kind]).read_text(),maxsplit=1)[1].strip().rstrip(';')),kind)
class BasicQuestions(unittest.TestCase):
 def test_one_card_and_two_local_outputs_preserve_every_previous_object(self):
  for kind in FILES:self.assertEqual(F.canonical(project(load(kind),kind)),F.B['sha256'][kind])
  self.assertEqual(F.KID,'GRAM-0017');self.assertEqual(len(load('kb')['entries']),244);self.assertEqual(len(load('course')['lessons']),244);self.assertEqual(len(load('course')['questions']),520);self.assertEqual(len(load('bank')['questions']),303);self.assertEqual(load('bank')['index'],F.B['bank_index']);self.assertEqual(load('bank')['meta']['totalKnowledge'],244)
 def test_two_outputs_are_complete_optional_open_tasks_without_auto_score_or_human_review(self):
  self.assertEqual(F.QIDS,['CX-GRAM-0017-01','CX-GRAM-0017-02']);self.assertEqual(F.D['lesson']['question_ids'],F.QIDS);self.assertEqual(F.D['card']['question_ids'],[])
  for qid in F.QIDS:
   q=load('course')['questions'][qid];self.assertEqual(q,F.D['questions'][qid]);self.assertEqual(q['type'],'open');self.assertEqual(q['grading'],'PENDING_REVIEW');self.assertIsNone(q['review']);self.assertEqual(q['accepted'],[]);self.assertEqual(q['verification_status'],'STRUCTURE_OK');self.assertIn('非唯一',q['explain']);self.assertIn('不',q['scope_note']);self.assertTrue(q['rubric']);self.assertFalse(q['material_id']);self.assertFalse(q.get('answer_id'))
  self.assertEqual(F.D['record']['new_formal_assessment_questions'],0);self.assertEqual(F.D['record']['new_authored_bank_questions'],0)
 def test_source_card_schema_and_preceding_tag_lesson_remain_valid(self):
  import build_kb
  from content import english_question_tags as Q
  entries,_,_=build_kb.load_entries();errors,*_=build_kb.validate(entries+[deepcopy(Q.D['card']),deepcopy(F.D['card'])]);self.assertEqual(errors,[])
  tag=next(l for l in load('course')['lessons'] if l['id']=='GRAM-0016');self.assertEqual(tag,Q.D['lesson']);self.assertEqual(tag['question_ids'],[]);self.assertEqual(tag['practice_status'],'EXPLANATION_ONLY');self.assertEqual(F.D['card']['prereq'],['GRAM-0001','GRAM-0002','GRAM-0005'])
 def test_four_examples_twenty_steps_five_maps_and_roles_are_complete(self):
  g=load('teaching')['guides'][F.KID];self.assertEqual(g,F.D['guide']);self.assertEqual(len(g['examples']),4);self.assertEqual(sum(len(e['steps']) for e in g['examples']),20);self.assertEqual([len(e['sentence_maps']) for e in g['examples']],[1,2,1,1])
  for e in g['examples']:
   self.assertTrue(e['problem'] and e['answer'] and e['transfer'])
   for m in e['sentence_maps']:self.assertEqual(''.join(p['text'] for p in m['parts']),m['sentence']);self.assertTrue(all(p['role'] and p['note'] for p in m['parts']))
  self.assertEqual(load('teaching')['meta']['contextual_glosses'],sum(len(e.get('glosses',[])) for g in load('teaching')['guides'].values() for e in g['examples']))
  self.assertEqual((load('teaching')['meta']['lessons'],load('teaching')['meta']['worked_examples'],load('teaching')['meta']['mapped_sentences'],load('teaching')['meta']['sentence_parts']),(109,229,45,246))
 def test_contextual_boundaries_and_primary_scope_are_explicit(self):
  text=json.dumps(F.D['guide'],ensure_ascii=False)
  for term in ['补出did并放在','普通中性肯定','who本身就是主语','不是只移动最前面一个词','No, we don’t have either.','不能只凭or','GRAM-0204','GRAM-0016']:self.assertIn(term,text)
  self.assertEqual((F.D['source']['printed_page'],F.D['source']['pdf_page']),(134,137));self.assertIn('不带星',F.D['source']['scope']);self.assertFalse(F.D['guide']['human_reviewed']);self.assertEqual(F.D['record']['independent_ai_content_review'],'passed')
 def test_known_old_and_new_states_repeat_without_mutating_input(self):
  for kind in FILES:
   fn=getattr(F,'project_'+kind);d=load(kind);before=deepcopy(d);old=fn(d,False);self.assertEqual(fn(d,True),d);self.assertEqual(fn(old,True),d);self.assertEqual(fn(old,False),old);self.assertEqual(before,d)
 def test_partial_or_changed_outputs_and_provenance_fail_atomically(self):
  for mode in ['answer','rubric','missing','extra','type','meta','lesson']:
   d=load('course');q=d['questions'][F.QIDS[-1]]
   if mode=='answer':q['answer']='drift'
   elif mode=='rubric':q['rubric']=[]
   elif mode=='missing':del d['questions'][F.QIDS[-1]]
   elif mode=='extra':d['questions']['unexpected']=deepcopy(q)
   elif mode=='type':q['type']='mcq'
   elif mode=='meta':d['meta']['stats']['question_count']=519
   else:next(l for l in d['lessons'] if l['id']==F.KID)['version']='unknown'
   before=deepcopy(d)
   with self.assertRaises(ValueError,msg=mode):F.project_course(d,True)
   self.assertEqual(d,before)
 def test_id_lock_runtime_code_and_existing_question_body_cannot_drift(self):
  self.assertEqual(hashlib.sha256((ROOT/'tools/qb/id_lock.json').read_bytes()).hexdigest(),F.B['id_lock_sha256'])
  from physics_sensor_scope import baseline_runtime_bytes
  for path,expected in F.B['runtime_sha256'].items():self.assertEqual(hashlib.sha256(baseline_runtime_bytes(path,english_plan_baseline_bytes(path,(ROOT/path).read_bytes()))).hexdigest(),expected,path)
  for kind in FILES:
   d=load(kind)
   if kind=='kb':d['entries'][0]['what']+=' drift'
   elif kind=='course':d['questions'][F.B['course_question_ids'][0]]['answer']+=' drift'
   elif kind=='teaching':d['guides']['GRAM-0001']['hook']+=' drift'
   else:d['questions'][0]['stem']+=' drift'
   with self.assertRaises(ValueError):project(d,kind)
 def test_all_six_narrow_refreshes_and_generators_repeat_byte_identically(self):
  files=['js/data/'+f for f in FILES.values()]+['js/data/scienceGuides.js','docs/content/content_manifest.json','docs/content/课程目录.md','tools/qb/id_lock.json'];before={f:hashlib.sha256((ROOT/f).read_bytes()).hexdigest() for f in files}
  commands=[['tools/build_kb.py'],['tools/build_qb.py']]+[['tools/build_course_content.py',mode] for mode in ['--refresh-basic-questions-only','--refresh-question-tags-only','--refresh-future-past-only','--refresh-eight-patterns-only','--refresh-foundation-lessons-only','--refresh-knowledge-consistency-only']]+[['tools/build_teaching_guides.py']]
  for args in commands:
   r=subprocess.run([sys.executable,'-B']+args,cwd=ROOT,capture_output=True,text=True);self.assertEqual(r.returncode,0,r.stderr)
  self.assertEqual(before,{f:hashlib.sha256((ROOT/f).read_bytes()).hexdigest() for f in files})
 def test_bad_second_output_prevents_all_narrow_output_writes(self):
  import build_course_content as C
  with tempfile.TemporaryDirectory() as tmp:
   r=Path(tmp);(r/'js/data').mkdir(parents=True);(r/'docs/content').mkdir(parents=True)
   for kind,var in [('kb','KNOWLEDGE_BASE'),('course','COURSE_CONTENT')]:
    d=load(kind)
    if kind=='course':d['questions'][F.QIDS[-1]]['rubric']=[]
    (r/'js/data'/FILES[kind]).write_text('window.'+var+' = '+json.dumps(d,ensure_ascii=False)+';\n')
   before={str(p):p.read_bytes() for p in r.rglob('*') if p.is_file()};oldroot,oldargs=C.ROOT,sys.argv
   try:
    C.ROOT=r;sys.argv=['build_course_content.py','--refresh-basic-questions-only']
    with self.assertRaises(ValueError):C.main()
   finally:C.ROOT,sys.argv=oldroot,oldargs
   self.assertEqual(before,{str(p):p.read_bytes() for p in r.rglob('*') if p.is_file()})
if __name__=='__main__':unittest.main(verbosity=2)
