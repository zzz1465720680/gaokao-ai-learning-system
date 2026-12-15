"""Atomic refresh and scope checks for exact recovered local practice sources."""
import json,re,sys,subprocess,tempfile,unittest
from copy import deepcopy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import restored_practice_clarifications as C

def data():return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data/courseContent.js').read_text(),maxsplit=1)[1].strip().rstrip(';'))
def js(d):return 'window.COURSE_CONTENT = '+json.dumps(d,ensure_ascii=False)+';\n'
class RestoredPractice(unittest.TestCase):
    def setUp(self):self.current=data();self.before=C.baseline_view(self.current);self.after=C.refresh(self.before)
    def test_exact_32_revisions_and_canonical_ids_answers_unchanged(self):
        self.assertEqual(len(C.DOCUMENT['questions']),32);self.assertEqual(sum(k.startswith('CX-') for k in C.DOCUMENT['questions']),19)
        self.assertEqual(list(self.after['questions']),list(self.before['questions']))
        self.assertEqual({k:q['answer'] for k,q in self.after['questions'].items()},{k:q['answer'] for k,q in self.before['questions'].items()})
        changed={k for k in self.after['questions'] if self.after['questions'][k]!=self.before['questions'][k]}
        self.assertEqual(changed,set(C.DOCUMENT['questions']))
    def test_source_and_package_agree_without_changing_common_version(self):
        expected,material=C.targets();self.assertEqual(C.digest(expected),C.DOCUMENT['expected_revised_questions_sha256']);self.assertEqual(C.digest(material),C.DOCUMENT['expected_revised_material_sha256'])
        from content.common import VERSION
        self.assertEqual(VERSION,'content-20260920-v1')
    def test_only_target_questions_and_cf02_change_all_other_content_preserved(self):
        normalized=C.baseline_view(self.after);self.assertEqual(normalized,self.before)
        for k in set(self.after)-{'questions','materials'}:self.assertEqual(self.after[k],self.before[k],k)
        for k,m in self.after['materials'].items():
            if k!='CF-02':self.assertEqual(m,self.before['materials'][k])
        changed={k for k in set(self.after['materials']['CF-02'])|set(self.before['materials']['CF-02']) if self.after['materials']['CF-02'].get(k)!=self.before['materials']['CF-02'].get(k)}
        self.assertEqual(changed,{'body','context_revision','word_count'})
    def test_input_is_never_mutated_and_second_refresh_is_identical(self):
        prior=deepcopy(self.before);self.assertEqual(C.refresh(self.before),self.after);self.assertEqual(self.before,prior);self.assertEqual(C.refresh(self.after),self.after)
    def test_each_partial_question_and_material_state_is_rejected_atomically(self):
        for qid in C.DOCUMENT['questions']:
            x=deepcopy(self.before);x['questions'][qid]=deepcopy(self.after['questions'][qid]);saved=deepcopy(x)
            with self.assertRaisesRegex(ValueError,'Mixed'):C.refresh(x)
            self.assertEqual(x,saved)
        x=deepcopy(self.before);x['materials']['CF-02']=deepcopy(self.after['materials']['CF-02']);saved=deepcopy(x)
        with self.assertRaisesRegex(ValueError,'Mixed'):C.refresh(x)
        self.assertEqual(x,saved)
    def test_late_drift_missing_target_unknown_version_and_material_fail(self):
        qid=list(C.DOCUMENT['questions'])[-1]
        for kind in ['drift','missing','unknown_version','extra_field','material','missing_material']:
            x=deepcopy(self.before)
            if kind=='drift':x['questions'][qid]['explain']+=' changed'
            elif kind=='missing':del x['questions'][qid]
            elif kind=='unknown_version':x['questions'][qid]['version']='future'
            elif kind=='extra_field':x['questions'][qid]['unreviewed']='new'
            elif kind=='material':x['materials']['CF-02']['body']+=' changed'
            else:del x['materials']['CF-02']
            saved=deepcopy(x)
            with self.assertRaises(ValueError):C.refresh(x)
            self.assertEqual(x,saved)
    def test_file_refresh_writes_once_and_failed_preflight_never_writes(self):
        with tempfile.TemporaryDirectory() as td:
            p=Path(td)/'course.js';p.write_text(js(self.before));cmd=[sys.executable,'-B',str(ROOT/'tools/refresh_restored_practice.py'),'--file',str(p)]
            check=subprocess.run(cmd+['--check'],capture_output=True);self.assertEqual(check.returncode,0);self.assertEqual(p.read_text(),js(self.before))
            run=subprocess.run(cmd,capture_output=True);self.assertEqual(run.returncode,0,run.stderr);once=p.read_bytes();run=subprocess.run(cmd,capture_output=True);self.assertEqual(run.returncode,0);self.assertEqual(p.read_bytes(),once)
            bad=deepcopy(self.before);bad['materials']['CF-02']['word_count']=-1;p.write_text(js(bad));prior=p.read_bytes();run=subprocess.run(cmd,capture_output=True);self.assertNotEqual(run.returncode,0);self.assertEqual(p.read_bytes(),prior);self.assertEqual(sorted(x.name for x in Path(td).iterdir()),['course.js'])
    def test_explicit_scope_and_valid_single_word_and_nonfinite_alternatives(self):
        q=self.after['questions'];self.assertIn('following',q['CF-02-Q08']['accepted']);self.assertIn('having locked',q['CX-GRAM-0107-01']['accepted']);self.assertIn('Having been encouraged',q['CX-GRAM-0111-01']['accepted']);self.assertIn('have reached',q['CX-GRAM-0205-02']['accepted']);self.assertIn('表示“是否”',q['CX-GRAM-0204-01']['prompt']);self.assertIn('填冠词',q['CX-GRAM-0301-02']['prompt'])
if __name__=='__main__':unittest.main(verbosity=2)
