from pathlib import Path
from copy import deepcopy
import json,re,sys,subprocess,hashlib,unittest,tempfile
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import english_question_tags as Q
from question_tags_scope import project,baseline_runtime_bytes
FILES={'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
from basic_questions_scope import project as before_forms
def load(kind):return before_forms(json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/FILES[kind]).read_text(),maxsplit=1)[1].strip().rstrip(';')),kind)
class QuestionTags(unittest.TestCase):
 def test_exactly_one_new_card_and_lesson_preserve_all_previous_full_objects(self):
  for kind in FILES:self.assertEqual(Q.canonical(project(load(kind),kind)),Q.B['sha256'][kind])
  self.assertEqual(Q.KID,'GRAM-0016');self.assertEqual(len(load('kb')['entries']),243);self.assertEqual(load('kb')['meta']['modules']['B']['entries'],44);self.assertEqual(len(load('course')['lessons']),243)
  self.assertEqual(len(load('bank')['questions']),303);self.assertEqual(load('bank')['index'],Q.B['bank_index']);self.assertEqual(load('bank')['meta']['totalKnowledge'],243)
 def test_source_card_validates_prerequisites_and_has_substantive_explanation_without_fake_practice(self):
  import build_kb
  source,_,_=build_kb.load_entries();errors,*_=build_kb.validate(source+[deepcopy(Q.D['card'])]);self.assertEqual(errors,[])
  card=Q.D['card'];lesson=Q.D['lesson'];self.assertEqual(card['prereq'],['GRAM-0001','GRAM-0005']);self.assertEqual(card['question_ids'],[]);self.assertEqual(lesson['question_ids'],[]);self.assertEqual(lesson['practice_status'],'EXPLANATION_ONLY');self.assertIn('尚待补充',lesson['practice_goal']);self.assertEqual(len(lesson['examples']),4);self.assertEqual(Q.D['record']['new_formal_assessment_questions'],0)
  self.assertTrue(all('自检' in s and '自评' in s for s in card['testItems']));self.assertIn('非独立检测',card['testItems'][0])
 def test_four_examples_and_maps_preserve_every_character_and_reasoning_step(self):
  guide=load('teaching')['guides'][Q.KID];self.assertEqual(guide,Q.D['guide']);self.assertEqual(len(guide['examples']),4);self.assertEqual(sum(len(e['steps']) for e in guide['examples']),20)
  for e in guide['examples']:
   self.assertTrue(e['problem'] and e['answer'] and e['transfer']);self.assertEqual(len(e['sentence_maps']),1)
   for s in e['sentence_maps']:
    self.assertEqual(''.join(p['text'] for p in s['parts']),s['sentence']);self.assertTrue(all(p['role'] and p['note'] for p in s['parts']))
  self.assertEqual(load('teaching')['meta']['lessons'],108);self.assertEqual(load('teaching')['meta']['worked_examples'],225);self.assertEqual(load('teaching')['meta']['mapped_sentences'],40)
 def test_content_boundary_and_source_are_explicit(self):
  text=json.dumps(Q.D['guide'],ensure_ascii=False);self.assertIn('句法上是否否定',text);self.assertIn('不等于句法否定',text);self.assertIn('No, she hasn’t.',text);self.assertIn('Yes, she has.',text);self.assertIn('并不是赞同',text);self.assertIn('不是完成时变成别的时态',text);self.assertIn('肯定陈述接肯定tag',text);self.assertIn('aren’t I',text);self.assertIn('am I?',text)
  self.assertEqual(Q.D['source']['printed_page'],134);self.assertEqual(Q.D['source']['pdf_page'],137);self.assertFalse(Q.D['guide']['human_reviewed']);self.assertEqual(Q.D['record']['independent_ai_content_review'],'passed')
 def test_old_and_new_known_states_are_idempotent_and_do_not_mutate_inputs(self):
  fns={'kb':Q.project_kb,'course':Q.project_course,'teaching':Q.project_teaching,'bank':Q.project_bank}
  for kind,fn in fns.items():
   current=load(kind);saved=deepcopy(current);old=fn(current,False);self.assertEqual(current,saved);self.assertEqual(fn(current,True),current);self.assertEqual(fn(old,True),current);self.assertEqual(fn(old,False),old)
 def test_partial_unknown_or_duplicate_extension_is_rejected_without_mutation(self):
  for kind,fn in [('kb',Q.project_kb),('course',Q.project_course),('teaching',Q.project_teaching),('bank',Q.project_bank)]:
   for mode in ['meta','entry','extra']:
    data=load(kind)
    if mode=='meta':data['meta']['unknown']='drift'
    elif kind in ['kb','course']:
     field='entries' if kind=='kb' else 'lessons';entry=next(x for x in data[field] if x['id']==Q.KID)
     if mode=='entry':entry['question_ids']=['invented']
     else:data[field].append(deepcopy(entry))
    elif kind=='teaching':
     if mode=='entry':data['guides'][Q.KID]['examples'][0]['answer']='drift'
     else:data['guides']['GRAM-0001']['hook']+=' drift'
    elif mode=='entry':data['questions'][0]['stem']+=' drift'
    else:data['index']['byKnowledge']['GRAM-0016']=['invented']
    before=deepcopy(data)
    with self.assertRaises(ValueError,msg=kind+mode):fn(data,True)
    self.assertEqual(before,data)
 def test_strict_legacy_inverse_still_rejects_unrelated_card_or_lesson_text(self):
  for kind,key in [('kb','entries'),('course','lessons')]:
   data=load(kind);data[key][0]['what']+=' drift'
   with self.assertRaises(ValueError):project(data,kind)
 def test_only_explicit_zero_practice_metadata_adds_one_small_ui_branch(self):
  path='js/ui/pages-teaching.js';raw=(ROOT/path).read_bytes();self.assertEqual(baseline_runtime_bytes(path,raw),Q.B['runtime_before'][path].encode())
  with self.assertRaises(ValueError):baseline_runtime_bytes(path,raw+b'\n// unexpected change')
 def test_all_narrow_refreshes_and_bank_rebuild_repeat_without_changing_outputs(self):
  files=['js/data/'+f for f in FILES.values()]+['js/data/scienceGuides.js','docs/content/content_manifest.json','docs/content/课程目录.md','tools/qb/id_lock.json'];before={f:hashlib.sha256((ROOT/f).read_bytes()).hexdigest() for f in files}
  commands=[['tools/build_kb.py'],['tools/build_qb.py']]+[['tools/build_course_content.py',mode] for mode in ['--refresh-question-tags-only','--refresh-future-past-only','--refresh-eight-patterns-only','--refresh-foundation-lessons-only','--refresh-knowledge-consistency-only']]+[['tools/build_teaching_guides.py']]
  for args in commands:
   run=subprocess.run([sys.executable,'-B']+args,cwd=ROOT,capture_output=True,text=True);self.assertEqual(run.returncode,0,run.stderr)
  self.assertEqual(before,{f:hashlib.sha256((ROOT/f).read_bytes()).hexdigest() for f in files})
 def test_invalid_new_course_stops_all_narrow_refresh_outputs_before_writing(self):
  import build_course_content as C
  for mode in ['card','lesson']:
   with tempfile.TemporaryDirectory() as tmp:
    r=Path(tmp);(r/'js/data').mkdir(parents=True);(r/'docs/content').mkdir(parents=True)
    for kind in ['kb','course']:
     data=load(kind)
     if (mode=='card' and kind=='kb') or (mode=='lesson' and kind=='course'):
      field='entries' if kind=='kb' else 'lessons';next(x for x in data[field] if x['id']==Q.KID)['what']+=' drift'
     var='KNOWLEDGE_BASE' if kind=='kb' else 'COURSE_CONTENT';(r/'js/data'/FILES[kind]).write_text('window.'+var+' = '+json.dumps(data,ensure_ascii=False)+';\n')
    before={str(p):p.read_bytes() for p in r.rglob('*') if p.is_file()};oldroot,oldargs=C.ROOT,sys.argv
    try:
     C.ROOT=r;sys.argv=['build_course_content.py','--refresh-question-tags-only']
     with self.assertRaises(ValueError):C.main()
    finally:C.ROOT,sys.argv=oldroot,oldargs
    self.assertEqual(before,{str(p):p.read_bytes() for p in r.rglob('*') if p.is_file()})
if __name__=='__main__':unittest.main(verbosity=2)
