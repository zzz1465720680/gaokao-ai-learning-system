"""Frozen historical baselines survive only the exact reviewed speech delta."""
from copy import deepcopy
from pathlib import Path
import hashlib,json,re,sys,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import writing_speech as I
from writing_speech_scope import project,baseline_source,baseline_english_bytes
from writing_continuation_reading_scope import project as before_continuation, baseline_runtime_bytes as runtime_before_continuation
FILES={'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
def load(kind):return before_continuation(json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/FILES[kind]).read_text(),maxsplit=1)[1].strip().rstrip(';')),kind)
class SpeechScope(unittest.TestCase):
    def test_exact_global_inverse_and_immutable_input(self):
        for kind in FILES:
            data=load(kind);saved=deepcopy(data);old=project(data,kind)
            self.assertEqual(I.canonical(old),I.B['sha256'][kind]);self.assertEqual(data,saved)
            self.assertEqual(project(old,kind),old)
    def test_unrelated_or_partial_changes_rejected(self):
        for kind in FILES:
            data=load(kind);data['unreviewed']=True;saved=deepcopy(data)
            with self.assertRaises(ValueError):project(data,kind)
            self.assertEqual(data,saved)
        for kind,field in [('kb','entries'),('course','lessons')]:
            for mode in ('missing','duplicate','partial'):
                data=load(kind);rows=data[field];row=I.target(rows)
                if mode=='missing':rows.remove(row)
                elif mode=='duplicate':rows.append(deepcopy(row))
                else:row.pop(I.KEY)
                with self.assertRaises(ValueError):project(data,kind)
        for field in ('meta','version','sources'):
            data=load('teaching');data.pop(field)
            with self.assertRaises(ValueError):project(data,'teaching')
    def test_original_questions_and_materials_exact(self):
        data=load('course');old=project(data,'course')
        self.assertEqual(data['questions'],old['questions']);self.assertEqual(data['materials'],old['materials']);self.assertEqual(data['day_bindings'],old['day_bindings'])
        for qid in I.B['questions']:
            data=load('course');data['questions'][qid]['prompt']+=' drift'
            with self.assertRaises(ValueError):project(data,'course')
    def test_source_inverse_is_exact_and_rejects_unrelated_or_partial_source(self):
        import build_kb
        rows=build_kb.load_entries()[0];saved=deepcopy(rows)
        self.assertEqual(I.canonical(baseline_source(rows)),I.B['source_sha256']);self.assertEqual(rows,saved)
        for mode in ('partial','unrelated'):
            changed=deepcopy(rows)
            if mode=='partial':I.target(changed).pop(I.KEY)
            else:changed[0]['unreviewed']=True
            with self.assertRaises(ValueError):baseline_source(changed)
    def test_original_counts_projected_and_current_delta_measured(self):
        data=load('teaching');old=project(data,'teaching')
        self.assertEqual((len(old['guides']),old['meta']['worked_examples']),(111,239))
        self.assertEqual(set(data['guides'])-set(old['guides']),{I.KID})
        for key,delta in [('lessons',1),('worked_examples',3),('mapped_sentences',4),('sentence_parts',13)]:self.assertEqual(data['meta'][key]-old['meta'][key],delta)
        self.assertEqual(sum(len(e['steps']) for e in data['guides'][I.KID]['examples']),21)
    def test_exact_serialization_and_rejection_of_every_unreviewed_byte(self):
        for path,fmt in I.B['english_serialization'].items():
            raw=(ROOT/path).read_bytes();old=baseline_english_bytes(path,raw)
            self.assertEqual(hashlib.sha256(old).hexdigest(),fmt['before_sha256']);self.assertEqual(baseline_english_bytes(path,old),old)
            for bad in (raw+b'\n',raw[:-1],raw.replace(b'window.',b'window. ',1)):
                with self.assertRaises((ValueError,KeyError)):baseline_english_bytes(path,bad)
        self.assertEqual(baseline_english_bytes('js/core/store.js',b'unknown'),b'unknown')
    def test_reviewed_runtime_delta_restores_exact_bytes_and_rejects_drift(self):
        from writing_speech_scope import runtime_manifest,baseline_runtime_bytes
        from english_plan_scope import baseline_runtime_bytes as before_plan
        from writing_chart_materials_scope import baseline_runtime_bytes as before_chart
        manifest=runtime_manifest()
        self.assertEqual(set(manifest['files']),{'js/ui/pages-teaching.js','js/ui/pages-learning.js','js/core/course_content.js','js/ui/pages-courses.js'})
        for path,entry in manifest['files'].items():
            raw=(ROOT/path).read_bytes();old=baseline_runtime_bytes(path,raw)
            self.assertEqual(hashlib.sha256(runtime_before_continuation(path,before_chart(path,raw))).hexdigest(),entry['after_sha256'])
            self.assertEqual(hashlib.sha256(old).hexdigest(),entry['before_sha256'])
            self.assertEqual(baseline_runtime_bytes(path,old),old)
            self.assertEqual(before_plan(path,raw),before_plan(path,old))
            for bad in (raw+b'\n',raw[:-1],b'!'+raw[1:]):
                with self.assertRaises(ValueError):baseline_runtime_bytes(path,bad)
        self.assertEqual(baseline_runtime_bytes('js/core/store.js',b'unknown'),b'unknown')
if __name__=='__main__':unittest.main(verbosity=2)
