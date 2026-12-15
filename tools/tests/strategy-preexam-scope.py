"""Fail-closed, pure inverses for the exact new STRAT-0006 teaching delta."""
from pathlib import Path
from copy import deepcopy
from unittest.mock import patch
import hashlib,json,re,sys,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import strategy_preexam as I
from strategy_preexam_scope import project,baseline_source,baseline_english_bytes,baseline_runtime_bytes,runtime_manifest,baseline_source_bytes,source_manifest
FILES={'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
def load(k):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/FILES[k]).read_text(),maxsplit=1)[1].strip().rstrip(';'))
class PreexamScope(unittest.TestCase):
    def rejects(self,fn,value):
        saved=deepcopy(value)
        with self.assertRaises((ValueError,KeyError)):fn(value)
        self.assertEqual(value,saved)
    def test_complete_roundtrip_and_idempotence_without_mutation(self):
        for kind in FILES:
            data=load(kind);saved=deepcopy(data);old=project(data,kind)
            self.assertEqual(I.canonical(old),I.B['sha256'][kind]);self.assertEqual(project(old,kind),old);self.assertEqual(data,saved)
            if kind!='bank':
                fn=getattr(I,'project_'+kind)
                self.assertEqual(fn(old,True),data);self.assertEqual(fn(data,True),data);self.assertEqual(fn(data,False),old)
    def test_unrelated_global_changes_rejected_in_both_directions(self):
        for kind in FILES:
            for data in [load(kind),project(load(kind),kind)]:
                data['unreviewed']=True;self.rejects(lambda x:project(x,kind),data)
                if kind!='bank':
                    for after in [True,False]:self.rejects(lambda x:getattr(I,'project_'+kind)(x,after),data)
    def test_missing_duplicate_partial_and_unrelated_cards_rejected(self):
        for kind,field in [('kb','entries'),('course','lessons')]:
            for mode in ['missing','duplicate','partial','unrelated']:
                data=load(kind);row=I.target(data[field])
                if mode=='missing':data[field].remove(row)
                elif mode=='duplicate':data[field].append(deepcopy(row))
                elif mode=='partial':row.pop(I.KEY)
                else:data[field][0]['what']+=' drift'
                for after in [True,False]:self.rejects(lambda x:getattr(I,'project_'+kind)(x,after),data)
    def test_original_question_versions_and_any_reference_change_rejected(self):
        for qid in ['CX-WRITE-0016-01','CX-WRITE-0015-01','CX-WRITE-0026-01','CX-WRITE-0028-01','CX-WRITE-0017-01','CX-WRITE-0025-01','CX-STRAT-0006-01','CX-STRAT-0004-01','CX-WRITE-0023-01','CX-WRITE-0027-01','CX-WRITE-0038-01','CX-WRITE-0036-01','CW-02-Q01','CW-07-Q01']:
            for field in ['answer','accepted','prompt','version','rubric','knowledge_id']:
                data=load('course');data['questions'][qid][field]='drift'
                for after in [False,True]:self.rejects(lambda x:I.project_course(x,after),data)
        for key,rid,field in [('materials','CW-02','body'),('materials','CW-09','model')]:
            data=load('course');data[key][rid][field]+=' drift';self.rejects(lambda x:project(x,'course'),data)
    def test_teaching_guide_metadata_version_source_and_maps_fail_closed(self):
        for mode in ['guide','missing','meta','version','sources','old-meta','old-version','old-sources','maps','owner','other','supplement']:
            data=load('teaching')
            if mode=='guide':data['guides'][I.KID]['hook']+=' drift'
            elif mode=='missing':data['guides'].pop(I.KID)
            elif mode in ['meta','version','sources']:data.pop(mode)
            elif mode=='old-meta':data['meta']=deepcopy(I.B['teaching_meta'])
            elif mode=='old-version':data['version']=I.B['teaching_version']
            elif mode=='old-sources':data['sources']=deepcopy(I.B['teaching_sources'])
            elif mode=='maps':data['guides'][I.KID]['example_review_question_ids']=[[],[],[]]
            elif mode=='owner':data['guides'][I.KID]['material_review_question_ids']={'CW-02':['CX-STRAT-0006-01']}
            elif mode=='other':data['guides']['WRITE-0027']['hook']+=' drift'
            else:data['example_supplements']['unreviewed']=[]
            for after in [False,True]:self.rejects(lambda x:I.project_teaching(x,after),data)
    def test_source_inverse_rejects_partial_missing_duplicate_and_unrelated(self):
        import build_kb
        rows=build_kb.load_entries()[0];saved=deepcopy(rows);old=baseline_source(rows)
        self.assertEqual(rows,saved);self.assertEqual(baseline_source(old),old);self.assertEqual(I.canonical(old),I.B['source_sha256'])
        for mode in ['target','unrelated','duplicate','missing','partial']:
            data=deepcopy(rows);row=I.target(data)
            if mode=='target':row['what']+=' drift'
            elif mode=='duplicate':data.append(deepcopy(row))
            elif mode=='missing':data.remove(row)
            elif mode=='partial':row.pop(I.KEY)
            else:data[0]['what']+=' drift'
            self.rejects(baseline_source,data)
    def test_exact_one_registry_hunk_runtime_and_unknown_bytes(self):
        manifest=runtime_manifest();self.assertEqual(set(manifest['files']),{'js/core/course_content.js'})
        for name,entry in manifest['files'].items():
            self.assertEqual(len(entry['hunks']),1)
            raw=(ROOT/name).read_bytes();self.assertEqual(hashlib.sha256(raw).hexdigest(),entry['after_sha256'])
            old=baseline_runtime_bytes(name,raw);self.assertEqual(hashlib.sha256(old).hexdigest(),entry['before_sha256']);self.assertEqual(baseline_runtime_bytes(name,old),old)
            self.assertEqual(b'STRAT-0006' in ''.join(entry['hunks'][0]['after']).encode(),True)
            for bad in [raw+b'\n',raw[:-1],b'!'+raw[1:],old+b'\n']:
                with self.assertRaises(ValueError):baseline_runtime_bytes(name,bad)
        self.assertEqual(baseline_runtime_bytes('js/core/store.js',b'unknown'),b'unknown')
    def test_exact_source_byte_inverses_and_rejection(self):
        self.assertEqual(set(source_manifest()['files']),{'tools/kbdata/strategy.py','tools/build_kb.py','tools/build_course_content.py','tools/build_teaching_guides.py'})
        for path,entry in source_manifest()['files'].items():
            raw=(ROOT/path).read_bytes();old=baseline_source_bytes(path,raw)
            self.assertEqual(hashlib.sha256(old).hexdigest(),entry['before_sha256']);self.assertEqual(baseline_source_bytes(path,old),old)
            for bad in [raw+b'\n',raw[:-1],old+b'\n']:
                with self.assertRaises(ValueError):baseline_source_bytes(path,bad)
    def test_reviewed_byte_manifests_reject_tampering(self):
        original=Path.read_bytes
        for kind,reader in [('source',source_manifest),('ui',runtime_manifest)]:
            path=ROOT/f'tools/tests/fixtures/strategy-preexam-{kind}-scope.json'
            def changed(p):return original(p)+(b' ' if p==path else b'')
            with patch.object(Path,'read_bytes',changed),self.assertRaises(ValueError):reader()

    def test_before_hashes_match_the_independent_input_manifest(self):
        frozen=json.loads((ROOT/'docs/curriculum/strategy-preexam-20261003/input-hashes.json').read_text())['files']
        for manifest in [source_manifest(),runtime_manifest()]:
            for path,entry in manifest['files'].items():self.assertEqual(entry['before_sha256'],frozen[path],path)
        for path,fmt in I.B['english_serialization'].items():self.assertEqual(fmt['before_sha256'],frozen[path],path)

    def test_partial_source_hunks_fail_closed(self):
        for path,entry in source_manifest()['files'].items():
            raw=(ROOT/path).read_bytes();lines=raw.decode().splitlines(keepends=True)
            for h in entry['hunks']:
                partial=list(lines);partial[h['after_start']:h['after_end']]=h['before'];candidate=''.join(partial).encode()
                if hashlib.sha256(candidate).hexdigest()==entry['before_sha256']:continue
                with self.assertRaises(ValueError):baseline_source_bytes(path,candidate)

    def test_exact_english_serialization_and_whitespace_rejection(self):
        for path,fmt in I.B['english_serialization'].items():
            raw=(ROOT/path).read_bytes();old=baseline_english_bytes(path,raw)
            self.assertEqual(hashlib.sha256(old).hexdigest(),fmt['before_sha256']);self.assertEqual(baseline_english_bytes(path,old),old)
            for bad in [raw+b'\n',raw.replace(b' = ',b'  = ',1),old+b'\n']:
                with self.assertRaises(ValueError):baseline_english_bytes(path,bad)
    def test_normalization_validates_before_reset(self):
        data=load('kb');self.assertEqual(I.target(I.normalize_knowledge_source(data)['entries']),I.B['knowledge_before'])
        I.target(data['entries'])['what']+=' drift';self.rejects(I.normalize_knowledge_source,data)
    def test_exact_correction_intermediate_and_partial_states_fail_closed(self):
        from content.corrections import corrected
        from content.knowledge_consistency import objectives
        row=I.knowledge_after()
        overlaid=corrected([row])[0]
        overlaid['learning_objectives']=objectives(overlaid)
        self.assertEqual(overlaid,I.builder_intermediate())
        states=[I.B['knowledge_before'],I.knowledge_after(),I.builder_intermediate()]
        for state in states:
            data=load('kb');target=I.target(data['entries']);target.clear();target.update(deepcopy(state));saved=deepcopy(data)
            normalized=I.normalize_knowledge_source(data)
            self.assertEqual(I.target(normalized['entries']),I.B['knowledge_before'])
            self.assertEqual(data,saved)
            self.assertEqual(I.normalize_knowledge_source(normalized),normalized)
            for field in ['nameCn','what','rules','conditions','formula','examples','mastery','learning_objectives']:
                bad=deepcopy(data);I.target(bad['entries'])[field]='unknown correction drift'
                self.rejects(I.normalize_knowledge_source,bad)
        mixed=load('kb');target=I.target(mixed['entries']);target.clear();target.update(I.builder_intermediate())
        target['what']=I.B['knowledge_before']['what']
        self.rejects(I.normalize_knowledge_source,mixed)
        partial=load('kb');target=I.target(partial['entries']);target.clear();target.update(I.builder_intermediate());target.pop(I.KEY)
        self.rejects(I.normalize_knowledge_source,partial)
        # The intermediate is accepted only at the source-normalization boundary,
        # never as a globally approved current or frozen knowledge state.
        intermediate=load('kb');target=I.target(intermediate['entries']);target.clear();target.update(I.builder_intermediate())
        self.assertEqual(I.project_kb(intermediate,True),load('kb'))
        self.assertEqual(I.builder_intermediate(),I.knowledge_after())  # No old correction overlay for 0006.

    def test_adjacent_schedule_inverse_preserves_all_frozen_hashes(self):
        import strategy_schedule_scope as previous
        from content import strategy_schedule as old
        import build_kb
        for kind in FILES:self.assertEqual(I.canonical(previous.project(load(kind),kind)),old.B['sha256'][kind])
        self.assertEqual(I.canonical(previous.baseline_source(build_kb.load_entries()[0])),old.B['source_sha256'])
        for path,fmt in old.B['english_serialization'].items():
            self.assertEqual(hashlib.sha256(previous.baseline_english_bytes(path,(ROOT/path).read_bytes())).hexdigest(),fmt['before_sha256'])
        for inverse,manifest in [(previous.baseline_runtime_bytes,previous.runtime_manifest()),(previous.baseline_source_bytes,previous.source_manifest())]:
            for path,entry in manifest['files'].items():
                raw=(ROOT/path).read_bytes();self.assertEqual(hashlib.sha256(inverse(path,raw)).hexdigest(),entry['before_sha256'])
                with self.assertRaises(ValueError):inverse(path,raw+b'\n')
if __name__=='__main__':unittest.main(verbosity=2)
