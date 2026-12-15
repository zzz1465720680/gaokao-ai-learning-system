"""Positive and adversarial scope checks for the exact WRITE-0027 delta."""
from pathlib import Path
from copy import deepcopy
import hashlib,json,re,sys,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import writing_cause_comparison as I
from writing_cause_comparison_scope import project,baseline_source,baseline_english_bytes,baseline_runtime_bytes,runtime_manifest,baseline_source_bytes,source_manifest
from writing_logical_relations_scope import project as before_logical, baseline_runtime_bytes as runtime_before_logical, baseline_source_bytes as source_before_logical
FILES={'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
def load(k):return before_logical(json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/FILES[k]).read_text(),maxsplit=1)[1].strip().rstrip(';')),k)
class CauseScope(unittest.TestCase):
 def rejects(self,fn,value):
  before=deepcopy(value)
  with self.assertRaises((ValueError,KeyError)):fn(value)
  self.assertEqual(value,before)
 def test_roundtrip_and_idempotence(self):
  for kind in FILES:
   data=load(kind);saved=deepcopy(data);old=project(data,kind);self.assertEqual(project(old,kind),old);self.assertEqual(I.canonical(old),I.B['sha256'][kind]);self.assertEqual(data,saved)
   if kind!='bank':
    fn=getattr(I,'project_'+kind);self.assertEqual(fn(old,True),data);self.assertEqual(fn(data,True),data);self.assertEqual(fn(data,False),old)
 def test_unrelated_global_changes_rejected(self):
  for k in FILES:
   for d in [load(k),project(load(k),k)]:
    d['unreviewed']=True;self.rejects(lambda x:project(x,k),d)
    if k!='bank':
     for after in [True,False]:self.rejects(lambda x:getattr(I,'project_'+k)(x,after),d)
 def test_missing_duplicate_partial_card_or_lesson(self):
  for k,field in [('kb','entries'),('course','lessons')]:
   for mode in ['missing','duplicate','partial','other']:
    d=load(k);row=I.target(d[field])
    if mode=='missing':d[field].remove(row)
    elif mode=='duplicate':d[field].append(deepcopy(row))
    elif mode=='partial':row.pop(I.KEY)
    else:d[field][0]['what']+=' drift'
    for after in [True,False]:self.rejects(lambda x:getattr(I,'project_'+k)(x,after),d)
 def test_mixed_or_changed_references_fail(self):
  for field in ['answer','accepted','prompt','version','rubric','knowledge_id']:
   d=load('course');q=d['questions']['CX-WRITE-0027-01'];q[field]=I.B['questions'][q['id']][field] if field in ['answer','accepted','version','rubric'] else 'drift'
   for after in [False,True]:self.rejects(lambda x:I.project_course(x,after),d)
  for key,id,field in [('materials','CW-09','body'),('questions','CX-WRITE-0023-01','answer')]:
   d=load('course');d[key][id][field]+=' drift';self.rejects(lambda x:project(x,'course'),d)
 def test_teaching_map_and_metadata_fail_closed(self):
  for mode in ['guide','missing','meta','version','sources','maps','owner','other']:
   d=load('teaching')
   if mode=='guide':d['guides'][I.KID]['hook']+=' drift'
   elif mode=='missing':d['guides'].pop(I.KID)
   elif mode in ['meta','version','sources']:d.pop(mode)
   elif mode=='maps':d['guides'][I.KID]['example_review_question_ids']=[[],[],[]]
   elif mode=='owner':d['guides'][I.KID]['material_review_question_ids']={'CW-09':['CX-WRITE-0027-01']}
   else:d['guides']['WRITE-0038']['hook']+=' drift'
   for after in [False,True]:self.rejects(lambda x:I.project_teaching(x,after),d)
 def test_source_inverse_rejects_unrelated_and_partial(self):
  import build_kb
  rows=build_kb.load_entries()[0];old=baseline_source(rows);self.assertEqual(baseline_source(old),old);self.assertEqual(I.canonical(old),I.B['source_sha256'])
  for mode in ['target','unrelated','duplicate']:
   d=deepcopy(rows)
   if mode=='target':I.target(d)['what']+=' drift'
   elif mode=='duplicate':d.append(deepcopy(I.target(d)))
   else:d[0]['what']+=' drift'
   self.rejects(baseline_source,d)
 def test_exact_runtime_manifest_and_unknown_bytes(self):
  self.assertEqual(set(runtime_manifest()['files']),{'js/core/course_content.js'})
  for name,entry in runtime_manifest()['files'].items():
   raw=runtime_before_logical(name,(ROOT/name).read_bytes());self.assertEqual(hashlib.sha256(raw).hexdigest(),entry['after_sha256']);old=baseline_runtime_bytes(name,raw);self.assertEqual(hashlib.sha256(old).hexdigest(),entry['before_sha256']);self.assertEqual(baseline_runtime_bytes(name,old),old)
   for bad in [raw+b'\n',raw[:-1],b'!'+raw[1:]]:
    with self.assertRaises(ValueError):baseline_runtime_bytes(name,bad)
  self.assertEqual(baseline_runtime_bytes('js/core/store.js',b'unknown'),b'unknown')
 def test_source_file_byte_inverse_and_rejection(self):
  self.assertEqual(set(source_manifest()['files']),{'tools/content/writing.py','tools/kbdata/writing.py','tools/build_kb.py','tools/build_course_content.py','tools/build_teaching_guides.py'})
  for path,e in source_manifest()['files'].items():
   raw=source_before_logical(path,(ROOT/path).read_bytes());old=baseline_source_bytes(path,raw);self.assertEqual(hashlib.sha256(old).hexdigest(),e['before_sha256']);self.assertEqual(baseline_source_bytes(path,old),old)
   for bad in [raw+b'\n',raw[:-1]]:
    with self.assertRaises(ValueError):baseline_source_bytes(path,bad)
 def test_exact_english_serialization(self):
  for path,fmt in I.B['english_serialization'].items():
   raw=(ROOT/path).read_bytes();old=baseline_english_bytes(path,raw);self.assertEqual(hashlib.sha256(old).hexdigest(),fmt['before_sha256']);self.assertEqual(baseline_english_bytes(path,old),old)
   for bad in [raw+b'\n',raw.replace(b' = ',b'  = ',1)]:
    with self.assertRaises(ValueError):baseline_english_bytes(path,bad)
 def test_normalization_validates_target_before_reset(self):
  d=load('kb');self.assertEqual(I.target(I.normalize_knowledge_source(d)['entries']),I.B['knowledge_before']);saved=deepcopy(d);I.target(d['entries'])['what']+=' drift';self.rejects(I.normalize_knowledge_source,d)
 def test_frozen_prior_projection_chain_still_works(self):
  from writing_chart_materials_scope import project as chart
  from content import writing_chart_materials as old
  for k in FILES:self.assertEqual(I.canonical(chart(load(k),k)),old.B['sha256'][k])
if __name__=='__main__':unittest.main(verbosity=2)
