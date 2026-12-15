"""Fail-closed local layer inverses plus a single COMP-0002 adjacency check."""
from pathlib import Path
from copy import deepcopy
from unittest.mock import patch
import json,re,sys,hashlib,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import comp_real_paper as R,comp_milestones as M
import comp_real_paper_scope as RS,comp_milestones_scope as MS
FILES={'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
def load(k):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/FILES[k]).read_text(),maxsplit=1)[1].strip().rstrip(';'))
class ScopeChecks:
    def stage(self,k):return MS.project(load(k),k) if self.I is R else load(k)
    def rejects(self,fn,d):
        before=deepcopy(d)
        with self.assertRaises((ValueError,KeyError)):fn(d)
        self.assertEqual(d,before)
    def test_exact_roundtrip_pure_and_idempotent(self):
        I=self.I;S=self.S
        for k in FILES:
            data=self.stage(k);saved=deepcopy(data);old=S.project(load(k),k)
            self.assertEqual(I.canonical(old),I.B['sha256'][k]);self.assertEqual(S.project(old,k),old)
            if k!='bank':
                fn=getattr(I,'project_'+k);self.assertEqual(fn(old,True),data);self.assertEqual(fn(data,True),data);self.assertEqual(fn(data,False),old)
            self.assertEqual(data,saved)
    def test_unknown_global_drift_and_partial_layers_rejected(self):
        for k in FILES:
            d=load(k);d['unreviewed']=True;self.rejects(lambda x:self.S.project(x,k),d)
            if k!='bank':
                for after in [False,True]:self.rejects(lambda x:getattr(self.I,'project_'+k)(x,after),d)
        for k,field in [('kb','entries'),('course','lessons')]:
            for mode in ['missing','duplicate','partial','other']:
                d=self.stage(k);r=self.I.target(d[field])
                if mode=='missing':d[field].remove(r)
                elif mode=='duplicate':d[field].append(deepcopy(r))
                elif mode=='partial':r.pop(self.I.KEY)
                else:d[field][0]['what']+=' drift'
                for after in [False,True]:self.rejects(lambda x:getattr(self.I,'project_'+k)(x,after),d)
    def test_guide_and_metadata_maps_fail_closed(self):
        I=self.I
        for mode in ['guide','missing','meta','version','sources','map','owner','other','supplement']:
            d=self.stage('teaching')
            if mode=='guide':d['guides'][I.KID]['hook']+=' drift'
            elif mode=='missing':d['guides'].pop(I.KID)
            elif mode in ['meta','version','sources']:d.pop(mode)
            elif mode=='map':d['guides'][I.KID]['example_review_question_ids']=[[],[],[]]
            elif mode=='owner':d['guides'][I.KID]['material_review_question_ids']={'CW-09':['CX-'+I.KID+'-01']}
            elif mode=='other':d['guides']['COMP-0002']['hook']+=' drift'
            else:d['example_supplements']['unexpected']=[]
            for after in [False,True]:self.rejects(lambda x:I.project_teaching(x,after),d)
    def test_original_questions_and_materials_reject_drift(self):
        for qid in ['CX-COMP-0002-01','CX-COMP-0003-01','CX-COMP-0004-01','CW-09-Q01']:
            for field in ['answer','accepted','prompt','version','rubric','knowledge_id','grading']:
                d=self.stage('course');d['questions'][qid][field]='drift'
                for after in [False,True]:self.rejects(lambda x:self.I.project_course(x,after),d)
        d=load('course');d['materials']['CW-09']['model']+=' drift';self.rejects(lambda x:self.S.project(x,'course'),d)
    def test_author_source_inverse_and_invalid_states(self):
        import build_kb
        I=self.I;rows=build_kb.load_entries()[0];saved=deepcopy(rows);old=self.S.baseline_source(rows)
        self.assertEqual(I.canonical(old),I.B['source_sha256']);self.assertEqual(self.S.baseline_source(old),old);self.assertEqual(rows,saved)
        for mode in ['partial','unknown','duplicate','missing','other']:
            d=deepcopy(rows);r=I.target(d)
            if mode=='partial':r.pop(I.KEY)
            elif mode=='unknown':r['what']+=' drift'
            elif mode=='duplicate':d.append(deepcopy(r))
            elif mode=='missing':d.remove(r)
            else:d[0]['what']+=' drift'
            self.rejects(self.S.baseline_source,d)
    def test_exact_source_and_runtime_inverse_bytes(self):
        for fn,manifest in [(self.S.baseline_source_bytes,self.S.source_manifest()),(self.S.baseline_runtime_bytes,self.S.runtime_manifest())]:
            for p,e in manifest['files'].items():
                raw=(ROOT/p).read_bytes();old=fn(p,raw)
                self.assertEqual(hashlib.sha256(old).hexdigest(),e['before_sha256']);self.assertEqual(fn(p,old),old)
                for bad in [raw+b'\n',raw[:-1],old+b'\n']:
                    with self.assertRaises(ValueError):fn(p,bad)
        ui=self.S.runtime_manifest();self.assertEqual(set(ui['files']),{'js/core/course_content.js'})
        self.assertEqual(len(ui['files']['js/core/course_content.js']['hunks']),1)
        self.assertIn(self.I.KID,''.join(ui['files']['js/core/course_content.js']['hunks'][0]['after']))
    def test_serialization_whitespace_and_manifest_tampering(self):
        for p,fmt in self.I.B['english_serialization'].items():
            raw=(ROOT/p).read_bytes();old=self.S.baseline_english_bytes(p,raw)
            self.assertEqual(hashlib.sha256(old).hexdigest(),fmt['before_sha256'])
            for bad in [raw+b'\n',old+b'\n',raw.replace(b' = ',b'  = ',1)]:
                with self.assertRaises(ValueError):self.S.baseline_english_bytes(p,bad)
        original=Path.read_bytes
        for typ,reader in [('source',self.S.source_manifest),('ui',self.S.runtime_manifest)]:
            target=ROOT/f'tools/tests/fixtures/{self.I.KID and self.I.VERSION.rsplit("-20261003",1)[0]}-{typ}-scope.json'
            def changed(p):return original(p)+(b' ' if p==target else b'')
            with patch.object(Path,'read_bytes',changed),self.assertRaises(ValueError):reader()
    def test_normalization_accepts_only_exact_correction_intermediate(self):
        I=self.I
        from content.corrections import corrected
        from content.knowledge_consistency import objectives
        row=corrected([I.knowledge_after()])[0];row['learning_objectives']=objectives(row)
        self.assertEqual(row,I.builder_intermediate())
        for state in [I.B['knowledge_before'],I.knowledge_after(),I.builder_intermediate()]:
            d=self.stage('kb');r=I.target(d['entries']);r.clear();r.update(deepcopy(state));saved=deepcopy(d)
            self.assertEqual(I.target(I.normalize_knowledge_source(d)['entries']),I.B['knowledge_before']);self.assertEqual(d,saved)
            for field in ['what','rules','examples','mastery','learning_objectives']:
                bad=deepcopy(d);I.target(bad['entries'])[field]='unknown';self.rejects(I.normalize_knowledge_source,bad)
class RealPaperScope(ScopeChecks,unittest.TestCase):I=R;S=RS
class MilestonesScope(ScopeChecks,unittest.TestCase):I=M;S=MS
class BatchAdjacent(unittest.TestCase):
    def test_comp0002_complete_adjacent_inverse_preserves_historical_hashes(self):
        import build_kb,comp_full_paper_scope as S
        from content import comp_full_paper as I
        for k in FILES:self.assertEqual(I.canonical(S.project(load(k),k)),I.B['sha256'][k])
        self.assertEqual(I.canonical(S.baseline_source(build_kb.load_entries()[0])),I.B['source_sha256'])
        for p,f in I.B['english_serialization'].items():self.assertEqual(hashlib.sha256(S.baseline_english_bytes(p,(ROOT/p).read_bytes())).hexdigest(),f['before_sha256'])
        for fn,m in [(S.baseline_source_bytes,S.source_manifest()),(S.baseline_runtime_bytes,S.runtime_manifest())]:
            for p,e in m['files'].items():
                self.assertEqual(hashlib.sha256(fn(p,(ROOT/p).read_bytes())).hexdigest(),e['before_sha256'])
                with self.assertRaises(ValueError):fn(p,(ROOT/p).read_bytes()+b'\n')
if __name__=='__main__':unittest.main(verbosity=2)
