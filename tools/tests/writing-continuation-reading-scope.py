"""Only the exact reviewed WRITE-0028 delta may project to frozen prior data."""
from copy import deepcopy
from pathlib import Path
import hashlib,json,re,sys,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import writing_continuation_reading as I
from writing_chart_materials_scope import project as before_chart, baseline_source as source_before_chart, baseline_runtime_bytes as runtime_before_chart
from writing_continuation_reading_scope import project,baseline_source,baseline_english_bytes,baseline_runtime_bytes,runtime_manifest
FILES={'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
def load(kind):return before_chart(json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/FILES[kind]).read_text(),maxsplit=1)[1].strip().rstrip(';')),kind)
class ContinuationReadingScope(unittest.TestCase):
    def test_every_global_inverse_matches_frozen_hash_and_does_not_mutate(self):
        for kind in FILES:
            data=load(kind);saved=deepcopy(data);old=project(data,kind)
            self.assertEqual(I.canonical(old),I.B['sha256'][kind]);self.assertEqual(data,saved)
            self.assertEqual(project(old,kind),old)
            if kind!='bank':self.assertEqual(getattr(I,'project_'+kind)(old,True),data)

    def test_unrelated_global_fields_missing_duplicate_and_partial_cards_rejected(self):
        for kind in FILES:
            data=load(kind);data['unreviewed']=True;saved=deepcopy(data)
            with self.assertRaises(ValueError):project(data,kind)
            self.assertEqual(data,saved)
        for kind,key in [('kb','entries'),('course','lessons')]:
            for mode in ('missing','duplicate','partial','unrelated'):
                data=load(kind);rows=data[key];row=I.target(rows)
                if mode=='missing':rows.remove(row)
                elif mode=='duplicate':rows.append(deepcopy(row))
                elif mode=='partial':row.pop(I.KEY)
                else:rows[0]['what']+=' drift'
                saved=deepcopy(data)
                with self.assertRaises(ValueError):project(data,kind)
                self.assertEqual(data,saved)

    def test_unknown_mixed_or_missing_teaching_states_fail_closed(self):
        for mode in ('guide','missing','meta','version','sources','old_meta','other_guide','supplement'):
            data=load('teaching')
            if mode=='guide':data['guides'][I.KID]['hook']+=' drift'
            elif mode=='missing':data['guides'].pop(I.KID)
            elif mode in ('meta','version','sources'):data.pop(mode)
            elif mode=='old_meta':data['meta']=deepcopy(I.B['teaching_meta'])
            elif mode=='other_guide':data['guides']['WRITE-0036']['hook']+=' drift'
            else:data['example_supplements']['unreviewed']=[]
            saved=deepcopy(data)
            with self.assertRaises(ValueError):project(data,'teaching')
            self.assertEqual(data,saved)

    def test_material_and_question_inverse_changes_only_exact_reviewed_references(self):
        data=load('course');old=project(data,'course');patched=deepcopy(old)
        self.assertEqual(set(data['questions']),set(old['questions']));self.assertEqual(set(data['materials']),set(old['materials']))
        self.assertEqual(data['day_bindings'],old['day_bindings'])
        self.assertEqual({r['id'] for r in I.D['material_revisions']},{'CN-01','CN-02'})
        self.assertEqual({r['id'] for r in I.D['question_revisions']},{'CN-01-Q01','CN-02-Q01'})
        for key,revisions in [('materials',I.D['material_revisions']),('questions',I.D['question_revisions'])]:
            for revision in revisions:
                rid=revision['id'];self.assertEqual(old[key][rid],revision['before']);self.assertEqual(data[key][rid],revision['after'])
                patched[key][rid]=deepcopy(revision['after'])
            self.assertEqual(data[key],patched[key])
        self.assertEqual(data['questions']['CX-WRITE-0028-01'],old['questions']['CX-WRITE-0028-01'])
        for revision in I.D['material_revisions']:self.assertEqual(revision['before']['body'],revision['after']['body'])
        for revision in I.D['question_revisions']:self.assertEqual(revision['before']['prompt'],revision['after']['prompt'])

    def test_partial_material_question_revision_and_unrelated_drift_rejected(self):
        for key,revisions in [('materials',I.D['material_revisions']),('questions',I.D['question_revisions'])]:
            for revision in revisions:
                for mode in ('before','missing','drift'):
                    data=load('course');rid=revision['id']
                    if mode=='before':data[key][rid]=deepcopy(revision['before'])
                    elif mode=='missing':data[key].pop(rid)
                    else:data[key][rid]['unreviewed']=True
                    saved=deepcopy(data)
                    with self.assertRaises(ValueError):project(data,'course')
                    self.assertEqual(data,saved)
        for key,rid,field in [('questions','CW-07-Q01','answer'),('questions','CX-WRITE-0028-01','explain'),('materials','CW-07','model')]:
            data=load('course');data[key][rid][field]+=' drift'
            with self.assertRaises(ValueError):project(data,'course')
        for field in ('meta','sources'):
            data=load('course');data[field]=deepcopy(I.B['course_'+field])
            with self.assertRaises(ValueError):project(data,'course')

    def test_exact_author_inverse_rejects_partial_other_or_duplicate_cards(self):
        import build_kb
        rows=source_before_chart(build_kb.load_entries()[0]);saved=deepcopy(rows);old=baseline_source(rows)
        self.assertEqual(I.canonical(old),I.B['source_sha256']);self.assertEqual(rows,saved);self.assertEqual(baseline_source(old),old)
        for mode in ('partial','other','missing','duplicate'):
            changed=deepcopy(rows);row=I.target(changed)
            if mode=='partial':row.pop(I.KEY)
            elif mode=='other':changed[0]['unreviewed']=True
            elif mode=='missing':changed.remove(row)
            else:changed.append(deepcopy(row))
            saved=deepcopy(changed)
            with self.assertRaises(ValueError):baseline_source(changed)
            self.assertEqual(changed,saved)

    def test_original_112_guides_and_all_metadata_restore_exactly(self):
        data=load('teaching');old=project(data,'teaching')
        self.assertEqual((len(old['guides']),old['meta']['worked_examples']),(112,242))
        self.assertEqual((len(data['guides']),data['meta']['worked_examples']),(113,246))
        self.assertEqual(set(data['guides'])-set(old['guides']),{I.KID})
        self.assertEqual({k:v for k,v in data['guides'].items() if k!=I.KID},old['guides'])
        self.assertEqual(data['example_supplements'],old['example_supplements'])
        self.assertEqual(data['meta'],I.teaching_meta());self.assertEqual(old['meta'],I.B['teaching_meta'])
        self.assertEqual(data['guides'][I.KID],I.D['guide'])

    def test_exact_serialization_and_every_unreviewed_byte_rejected(self):
        for path,fmt in I.B['english_serialization'].items():
            raw=(ROOT/path).read_bytes();old=baseline_english_bytes(path,raw)
            self.assertEqual(hashlib.sha256(old).hexdigest(),fmt['before_sha256']);self.assertEqual(baseline_english_bytes(path,old),old)
            for bad in (raw+b'\n',raw[:-1],raw.replace(b'window.',b'window. ',1)):
                with self.assertRaises((ValueError,KeyError)):baseline_english_bytes(path,bad)
        self.assertEqual(baseline_english_bytes('js/core/store.js',b'unknown'),b'unknown')

    def test_exact_runtime_patch_restores_frozen_speech_bytes_and_rejects_drift(self):
        from writing_speech_scope import runtime_manifest as speech_manifest,baseline_runtime_bytes as before_speech
        from english_plan_scope import baseline_runtime_bytes as before_plan
        manifest=runtime_manifest();self.assertEqual(set(manifest['files']),{'js/core/course_content.js'})
        for path,entry in manifest['files'].items():
            self.assertEqual(entry['before_sha256'],speech_manifest()['files'][path]['after_sha256'])
            self.assertEqual([(len(h['before']),len(h['after'])) for h in entry['hunks']],[(1, 8), (0, 2), (2, 3), (1, 1)])
            raw=runtime_before_chart(path,(ROOT/path).read_bytes());old=baseline_runtime_bytes(path,raw)
            self.assertEqual(hashlib.sha256(raw).hexdigest(),entry['after_sha256']);self.assertEqual(hashlib.sha256(old).hexdigest(),entry['before_sha256'])
            self.assertEqual(baseline_runtime_bytes(path,old),old);self.assertEqual(before_speech(path,raw),before_speech(path,old));self.assertEqual(before_plan(path,raw),before_plan(path,old))
            for bad in (raw+b'\n',raw[:-1],b'!'+raw[1:],old+b'\n'):
                with self.assertRaises(ValueError):baseline_runtime_bytes(path,bad)
        for path in ('js/core/store.js','js/data/courseContent.js','js/ui/pages-teaching.js'):
            self.assertEqual(baseline_runtime_bytes(path,b'unknown'),b'unknown')

    def test_outer_inverse_chains_preserve_each_earlier_frozen_hash(self):
        from writing_speech_scope import project as before_speech
        from writing_closings_scope import project as before_closings
        from content import writing_speech,writing_closings
        for kind in FILES:
            data=load(kind)
            self.assertEqual(I.canonical(before_speech(data,kind)),writing_speech.B['sha256'][kind])
            self.assertEqual(I.canonical(before_closings(data,kind)),writing_closings.B['sha256'][kind])
if __name__=='__main__':unittest.main(verbosity=2)
