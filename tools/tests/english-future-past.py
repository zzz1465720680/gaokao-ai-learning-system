from pathlib import Path
from copy import deepcopy
import sys,json,re,hashlib,tempfile,subprocess,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import english_future_past as F
from future_past_scope import canonical,baseline_kb,baseline_course,baseline_teaching,baseline_runtime_bytes

def load(n):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/n).read_text(),maxsplit=1)[1].strip().rstrip(';'))
from question_tags_scope import baseline_kb as before_tag_kb, baseline_course as before_tag_course, baseline_teaching as before_tag_teaching
K=before_tag_kb(load('knowledgeBase.js'));C=before_tag_course(load('courseContent.js'));G=before_tag_teaching(load('teachingGuides.js'))
class FuturePast(unittest.TestCase):
 def test_one_existing_card_course_and_guide_changed_with_full_other_data_preservation(self):
  for data,fn,key in [(K,baseline_kb,'kb_sha256'),(C,baseline_course,'course_sha256'),(G,baseline_teaching,'teaching_sha256')]:self.assertEqual(canonical(fn(data)),F.B[key])
  self.assertEqual(len(K['entries']),242);self.assertEqual(len(G['guides']),107);self.assertEqual(G['meta']['contextual_glosses'],sum(len(e.get('glosses',[])) for g in G['guides'].values() for e in g['examples']));self.assertEqual((G['meta']['worked_examples'],G['meta']['mapped_sentences'],G['meta']['sentence_parts'],G['meta']['native_timeline_diagrams']),(221,36,202,1))
 def test_original_examples_are_exact_prefix_and_three_new_maps_reconstruct_full_sentences(self):
  g=G['guides'][F.KID];self.assertEqual(g['examples'][:2],F.B['guide_before']['examples']);self.assertEqual(len(g['examples']),5);self.assertEqual(sum(len(e['steps']) for e in g['examples'][2:]),15)
  for e in g['examples'][2:]:
   self.assertEqual(len(e['sentence_maps']),1)
   for s in e['sentence_maps']:
    self.assertEqual(''.join(p['text'] for p in s['parts']),s['sentence']);self.assertIn(s['sentence'],e['problem']);self.assertTrue(all(p['role'] and p['note'] for p in s['parts']))
 def test_primary_pages_and_now_position_are_explicit_without_actual_event_claim(self):
  self.assertEqual(F.D['primary_source']['printed_pages'],[20,136]);self.assertEqual(F.D['primary_source']['pdf_pages'],[23,139]);self.assertTrue(F.D['primary_source']['url'].startswith('https://www.scmlzx.net/uploadfile/2025/1110/'))
  models=F.D['guide_after']['examples'][2]['diagram']['visual']['models'];self.assertEqual([(m['anchor'],m['event'],m['now']) for m in models],[(0,1,2),(0,4,1)]);self.assertTrue(all(m['event']>m['anchor'] for m in models));self.assertLess(models[0]['event'],models[0]['now']);self.assertGreater(models[1]['event'],models[1]['now']);self.assertIn('实际是否发生另看上下文',F.D['guide_after']['examples'][2]['diagram']['description']);self.assertFalse(F.record()['human_reviewed'])
 def test_catalog_objectives_and_current_practice_truthfully_describe_extended_scope(self):
  k=F.target(K['entries']);l=F.target(C['lessons']);self.assertEqual(l['title'],k['nameCn']);self.assertIn('过去将来',l['title']);self.assertIn(l['title'],(ROOT/'docs/content/课程目录.md').read_text())
  for key in ['question_ids','material_ids','extension_material_ids','examples','prerequisites']:self.assertEqual(l[key],F.B['course_before'][key])
  self.assertEqual(len(l['question_ids']),2);self.assertIn('不覆盖新增过去将来',l['objectives'][2]);self.assertIn('未见检测尚待',k['testItems'][0]);self.assertNotIn('通知中误用过去时',k['pitfalls']);self.assertEqual(C['meta']['version'],F.COURSE_VERSION)
 def test_whole_state_projection_is_idempotent_and_rejects_unknown_target_or_version(self):
  for data,fn,key in [(K,F.project_kb,'entries'),(C,F.project_course,'lessons')]:
   before=deepcopy(data);self.assertEqual(fn(data,True),data);self.assertEqual(fn(fn(data,False),True),data);self.assertEqual(data,before)
   for mode in ['missing','duplicate','field','record']:
    x=deepcopy(data);r=F.target(x[key])
    if mode=='missing':x[key].remove(r)
    elif mode=='duplicate':x[key].append(deepcopy(r))
    elif mode=='field':r['what']+=' drift'
    else:del r[F.KEY]
    before=deepcopy(x)
    with self.assertRaises(ValueError):fn(x,False)
    self.assertEqual(x,before)
  for v in ['unknown',F.BASE_VERSION]:
   x=deepcopy(C);x['meta']['version']=v
   with self.assertRaises(ValueError):F.project_course(x,True)
 def test_strict_inverse_does_not_mask_unrelated_or_guide_map_drift(self):
  for mode in ['old_example','new_map','other_guide','meta','source']:
   x=deepcopy(G)
   if mode=='old_example':x['guides'][F.KID]['examples'][0]['answer']+=' drift'
   elif mode=='new_map':x['guides'][F.KID]['examples'][2]['sentence_maps'][0]['parts'][0]['text']='wrong '
   elif mode=='other_guide':x['guides']['READ-0001']['hook']+=' drift'
   elif mode=='meta':x['meta']['worked_examples']+=1
   else:x['sources'][-1]['url']='unknown'
   with self.assertRaises(ValueError):baseline_teaching(x)
 def test_failed_narrow_source_refresh_does_not_publish_any_current_output(self):
  import build_course_content as B
  for mode in ['knowledge','course','global']:
   with tempfile.TemporaryDirectory() as tmp:
    p=Path(tmp);(p/'js/data').mkdir(parents=True);(p/'docs/content').mkdir(parents=True);kb=deepcopy(K);course=deepcopy(C)
    if mode=='knowledge':F.target(kb['entries'])['mastery']='drift'
    elif mode=='course':F.target(course['lessons'])['title']='drift'
    else:course['meta']['version']='unknown'
    for name,var,value in [('knowledgeBase.js','KNOWLEDGE_BASE',kb),('courseContent.js','COURSE_CONTENT',course)]:(p/'js/data'/name).write_text('window.'+var+'='+json.dumps(value,ensure_ascii=False)+';')
    for name in ['content_manifest.json','课程目录.md']:(p/'docs/content'/name).write_text('untouched')
    oldroot,oldargs=B.ROOT,sys.argv;before={str(f):f.read_bytes() for f in p.rglob('*') if f.is_file()}
    try:
     B.ROOT=p;sys.argv=['build_course_content.py','--refresh-future-past-only']
     with self.assertRaises(ValueError):B.main()
    finally:B.ROOT,sys.argv=oldroot,oldargs
    self.assertEqual(before,{str(f):f.read_bytes() for f in p.rglob('*') if f.is_file()})
 def test_renderer_changes_are_exact_bounded_additions_and_rebuild_paths_repeat(self):
  for path in F.B['runtime_before']:
   raw=(ROOT/path).read_bytes();self.assertEqual(baseline_runtime_bytes(path,raw),F.B['runtime_before'][path].encode())
   with self.assertRaises(ValueError):baseline_runtime_bytes(path,raw+b'\n// drift')
  files=['js/data/knowledgeBase.js','js/data/courseContent.js','js/data/teachingGuides.js','js/data/scienceGuides.js','js/data/questionBank.js','docs/content/content_manifest.json','docs/content/课程目录.md','docs/recovery/teaching-build.json'];before={f:(ROOT/f).read_bytes() for f in files}
  cmds=[['tools/build_kb.py']]+[['tools/build_course_content.py',mode] for mode in ['--refresh-future-past-only','--refresh-eight-patterns-only','--refresh-foundation-lessons-only','--refresh-knowledge-consistency-only']]+[['tools/build_teaching_guides.py']]
  for args in cmds:subprocess.run([sys.executable,'-B']+args,cwd=ROOT,check=True,capture_output=True)
  self.assertEqual(before,{f:(ROOT/f).read_bytes() for f in files})
if __name__=='__main__':unittest.main(verbosity=2)
