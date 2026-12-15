"""Exact source extension, reproducibility, historical identity and failure checks."""
from pathlib import Path
from copy import deepcopy
import hashlib,json,re,sys,subprocess,tempfile,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import english_eight_patterns as E
from eight_pattern_scope import baseline_kb,baseline_course,baseline_teaching

def load(name):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/name).read_text(),maxsplit=1)[1].strip().rstrip(';'))
def sha(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
ACTUAL_KB,ACTUAL_COURSE,ACTUAL_GUIDES=map(load,['knowledgeBase.js','courseContent.js','teachingGuides.js'])
from future_past_scope import baseline_kb as before_future_kb, baseline_course as before_future_course, baseline_teaching as before_future_teaching
KB,COURSE,GUIDES=before_future_kb(ACTUAL_KB),before_future_course(ACTUAL_COURSE),before_future_teaching(ACTUAL_GUIDES)
class EightPatterns(unittest.TestCase):
 def test_exact_one_card_one_mirror_one_guide_delta(self):
  for current,fn,key in [(ACTUAL_KB,baseline_kb,'kb_sha256'),(ACTUAL_COURSE,baseline_course,'course_sha256'),(ACTUAL_GUIDES,baseline_teaching,'teaching_sha256')]:self.assertEqual(sha(fn(current)),E.B[key])
  self.assertEqual(len(KB['entries']),242);self.assertEqual(len(GUIDES['guides']),107)
  self.assertEqual(GUIDES['meta']['worked_examples'],218)
 def test_old_examples_are_complete_identical_prefix_and_new_examples_are_three(self):
  old=E.B['guide_before']['examples'];new=GUIDES['guides'][E.KID]['examples']
  self.assertEqual(new[:2],old);self.assertEqual(len(new),5)
  self.assertEqual(sum(len(e['steps']) for e in new[2:]),15)
  self.assertEqual(sum(len(e['sentence_maps']) for e in new[2:]),3)
  for e in new[2:]:
   for m in e['sentence_maps']:
    self.assertEqual(''.join(p['text'] for p in m['parts']),m['sentence']);self.assertEqual(m['sentence'],e['problem'])
    self.assertTrue(all(p['role'] and p['note'] for p in m['parts']))
 def test_eight_roles_primary_pages_and_no_teacher_claim(self):
  source=E.D['source'];self.assertEqual(source['printed_pages'],[135,136]);self.assertEqual(source['pdf_pages'],[138,139]);self.assertTrue(source['url'].startswith('https://www.scmlzx.net/uploadfile/2025/1110/'))
  g=GUIDES['guides'][E.KID];text=json.dumps(g,ensure_ascii=False)
  for label in ['SV','SP','SVO','SVOO','SVOC','SVA','SVOA','存现句','语境','辅助词']:self.assertIn(label,text)
  self.assertFalse(g['human_reviewed']);self.assertFalse(E.record()['human_reviewed'])
  self.assertEqual(g['examples'][2]['sentence_maps'][0]['parts'][-1]['role'],'地点状语A')
  self.assertEqual(g['examples'][3]['sentence_maps'][0]['parts'][2]['role'],'宾语O')
  self.assertEqual(g['examples'][4]['sentence_maps'][0]['parts'][0]['role'],'存现引导成分')
 def test_existing_revisions_questions_materials_and_old_scores_not_rewritten(self):
  k=E.target(KB['entries']);l=E.target(COURSE['lessons'])
  for key in ['foundation_condition_revisions','foundation_condition_version','question_ids','skillIds','unitIds','related','prereq']:
   self.assertEqual(k[key],E.B['knowledge_before'][key])
  for key in ['foundation_condition_revisions','foundation_condition_version','question_ids','material_ids','prerequisites']:
   self.assertEqual(l[key],E.B['course_before'][key])
  self.assertEqual(COURSE['questions'],E.project_course(COURSE,False)['questions'])
  self.assertEqual(COURSE['materials'],E.project_course(COURSE,False)['materials'])
 def test_whole_state_projection_is_idempotent_and_never_mutates_input(self):
  for obj,fn in [(KB,E.project_kb),(COURSE,E.project_course)]:
   before=deepcopy(obj);self.assertEqual(fn(obj,True),obj);self.assertEqual(fn(fn(obj,False),True),obj);self.assertEqual(obj,before)
  before=deepcopy(GUIDES);self.assertEqual(E.extend_teaching(GUIDES),GUIDES);self.assertEqual(E.extend_teaching(E.teaching_before(GUIDES)),GUIDES);self.assertEqual(before,GUIDES)
 def test_unknown_partial_and_duplicate_knowledge_course_states_are_rejected(self):
  for data,fn,rows in [(KB,E.project_kb,'entries'),(COURSE,E.project_course,'lessons')]:
   for mode in ['missing','duplicate','field','record']:
    x=deepcopy(data);e=E.target(x[rows])
    if mode=='missing':x[rows].remove(e)
    elif mode=='duplicate':x[rows].append(deepcopy(e))
    elif mode=='field':e['what']+=' drift'
    else:e.pop(E.KEY)
    before=deepcopy(x)
    with self.assertRaises(ValueError,msg=(rows,mode)):fn(x,False)
    self.assertEqual(x,before)
  for key,value in [('version','future'),(E.KEY,'future'),(E.KEY,None)]:
   x=deepcopy(COURSE)
   if value is None:x['meta'].pop(key)
   else:x['meta'][key]=value
   before=deepcopy(x)
   with self.assertRaises(ValueError):E.project_course(x,True)
   self.assertEqual(x,before)
 def test_unknown_guide_or_metadata_drift_is_not_hidden_by_inverse(self):
  for kind in ['concept','old_example','new_map','source','count','version']:
   x=deepcopy(GUIDES)
   if kind=='concept':x['guides'][E.KID]['concepts'][0]['body']+=' drift'
   elif kind=='old_example':x['guides'][E.KID]['examples'][0]['answer']+=' drift'
   elif kind=='new_map':x['guides'][E.KID]['examples'][4]['sentence_maps'][0]['parts'][0]['role']='drift'
   elif kind=='source':x['sources'][-1]['url']='https://example.invalid'
   elif kind=='count':x['meta']['worked_examples']+=1
   else:x['version']='future'
   before=deepcopy(x)
   with self.assertRaises(ValueError,msg=kind):E.teaching_before(x)
   self.assertEqual(x,before)
 def test_failed_narrow_preflight_never_writes_four_output_files(self):
  import build_course_content as C
  for mode in ['knowledge','course','global']:
   with tempfile.TemporaryDirectory() as td:
    p=Path(td);(p/'js/data').mkdir(parents=True);(p/'docs/content').mkdir(parents=True);k=deepcopy(KB);c=deepcopy(COURSE)
    if mode=='knowledge':E.target(k['entries'])['rules']=['late drift']
    elif mode=='course':E.target(c['lessons'])['title']='late drift'
    else:c['meta']['version']='future'
    for f,n,o in [('knowledgeBase.js','KNOWLEDGE_BASE',k),('courseContent.js','COURSE_CONTENT',c)]:
     (p/'js/data'/f).write_text('window.'+n+' = '+json.dumps(o,ensure_ascii=False)+';')
    for f in ['content_manifest.json','课程目录.md']:(p/'docs/content'/f).write_text('keep original')
    before={str(f):f.read_bytes() for f in p.rglob('*') if f.is_file()};oldroot,oldargs=C.ROOT,sys.argv
    try:
     C.ROOT=p;sys.argv=['build_course_content.py','--refresh-eight-patterns-only']
     with self.assertRaises(ValueError,msg=mode):C.main()
    finally:C.ROOT,sys.argv=oldroot,oldargs
    self.assertEqual(before,{str(f):f.read_bytes() for f in p.rglob('*') if f.is_file()})
 def test_rebuild_and_all_narrow_refresh_paths_retain_identical_outputs(self):
  files=['js/data/knowledgeBase.js','js/data/courseContent.js','js/data/teachingGuides.js','js/data/scienceGuides.js','docs/content/content_manifest.json','docs/content/课程目录.md','docs/recovery/teaching-build.json'];before={f:(ROOT/f).read_bytes() for f in files}
  commands=[['tools/build_kb.py']]+[['tools/build_course_content.py',mode] for mode in ['--refresh-eight-patterns-only','--refresh-foundation-lessons-only','--refresh-knowledge-consistency-only']]+[['tools/build_teaching_guides.py']]
  for args in commands:subprocess.run([sys.executable,'-B']+args,cwd=ROOT,check=True,capture_output=True)
  self.assertEqual(before,{f:(ROOT/f).read_bytes() for f in files})
 def test_catalog_and_card_match_and_existing_writing_intro_is_scoped(self):
  title=E.target(KB['entries'])['nameCn'];self.assertEqual(E.target(COURSE['lessons'])['title'],title)
  self.assertIn('|GRAM-0001|'+title+'|2|',(ROOT/'docs/content/课程目录.md').read_text())
  write=next(e for e in KB['entries'] if e['id']=='WRITE-0013');self.assertIn('入门框架',write['what']);self.assertNotIn('只有五',write['what'])
if __name__=='__main__':unittest.main(verbosity=2)
