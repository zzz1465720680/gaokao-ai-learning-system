"""Three spring source conditions, unchanged answers, and atomic build propagation."""
from copy import deepcopy
from fractions import Fraction as F
from pathlib import Path
import hashlib,json,re,subprocess,sys,tempfile,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import physics_spring_clarifications as S

def load():return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data/physics.js').read_text(),maxsplit=1)[1].strip().rstrip(';'))
class SpringClarifications(unittest.TestCase):
    def test_exact_three_source_fields_two_prompts_and_whole_previous_physics(self):
        current=load();old=S.project_physics(current,False);self.assertEqual(S.canonical(old),S.B['physics_sha256']);self.assertEqual(len(S.D['fields']),3)
        self.assertEqual([c['id'] for c in current['cards']],S.B['all_card_ids']);self.assertEqual(list(current['questions']),S.B['all_question_ids']);self.assertEqual(S.canonical(current['lessons']),S.B['lessons_sha256']);self.assertEqual((len(current['cards']),len(current['questions'])),(196,392))
        self.assertEqual(S.target(current['cards']),S.card_after());self.assertEqual([qid for qid in current['questions'] if current['questions'][qid]!=old['questions'][qid]],list(S.B['questions_before']))
        for qid,q in S.B['questions_before'].items():
            new=current['questions'][qid]
            for k,v in q.items():
                if k!='prompt':self.assertEqual(new[k],v)
            self.assertEqual(new['content_revision']['previous_prompt'],q['prompt']);self.assertFalse(new['content_revision']['answers_changed']);self.assertFalse(new['content_revision']['human_reviewed'])
    def test_raw_source_kit_and_original_worked_example_remain_exact(self):
        self.assertEqual(hashlib.sha256((ROOT/S.B['source_file']).read_bytes()).hexdigest(),S.B['source_file_sha256']);self.assertEqual(S.card_after()['examples'],S.B['card_before']['examples']);self.assertEqual(S.card_after()['learning_objectives'],S.B['card_before']['learning_objectives'])
        source=json.loads((ROOT/S.B['source_file']).read_text(encoding='utf-8-sig'));before=deepcopy(source);out=S.apply_source(source);self.assertEqual(source,before);self.assertEqual(S.target(out),S.card_after());self.assertEqual(S.apply_source(out),out)
    def test_numeric_references_keep_independent_parameters_and_units(self):
        k=(F(3)-F(1))/(F('0.16')-F('0.12'));self.assertEqual(k,50);self.assertEqual(F('0.12')-F(1)/k,F('0.10'));self.assertEqual(F(8)/100,F('.08'))
        self.assertIn('另一根弹簧',S.plain_questions()[S.KID+'-practice']['prompt']);self.assertIn('尚未验证',S.plain_questions()[S.KID+'-check']['prompt']);self.assertIn('不是同一物理量',S.card_after()['what'])
    def test_known_old_new_compiled_states_are_idempotent(self):
        d=load();saved=deepcopy(d);old=S.project_physics(d,False);self.assertEqual(S.project_physics(old,True),d);self.assertEqual(S.project_physics(d,True),d);self.assertEqual(S.project_physics(old,False),old);self.assertEqual(d,saved)
    def test_partial_or_missing_source_target_fails_without_touching_input(self):
        for mode in ['what','last-field','record','missing','duplicate']:
            rows=[deepcopy(S.B['card_before'])];c=rows[0]
            if mode=='what':c['what']='unknown'
            elif mode=='last-field':c['testItems'][0]='unknown'
            elif mode=='record':c[S.KEY]={'unknown':True}
            elif mode=='missing':rows=[]
            else:rows.append(deepcopy(c))
            saved=deepcopy(rows)
            with self.assertRaises(ValueError,msg=mode):S.apply_source(rows)
            self.assertEqual(rows,saved)
    def test_late_question_metadata_and_unrelated_data_drift_are_rejected(self):
        for mode in ['prompt','answer','revision','version','unrelated-card','unrelated-question','missing']:
            d=load();q=d['questions'][S.KID+'-check']
            if mode in ['prompt','answer']:q[mode]+=' unknown'
            elif mode=='revision':q['content_revision']['previous_prompt']='unknown'
            elif mode=='version':d['version']='unknown'
            elif mode=='unrelated-card':d['cards'][0]['what']+=' unknown'
            elif mode=='unrelated-question':d['questions'][next(iter(d['questions']))]['answer']+=' unknown'
            else:d['questions'].pop(S.KID+'-practice')
            saved=deepcopy(d)
            with self.assertRaises(ValueError,msg=mode):S.project_physics(d,False)
            self.assertEqual(d,saved)
    def test_finalizer_requires_matching_source_and_both_generated_questions(self):
        d=S.project_physics(load(),False)
        with self.assertRaises(ValueError):S.finish_physics(d)
        d['cards']=S.apply_source(d['cards']);d['questions'].update(S.plain_questions());saved=deepcopy(d);self.assertEqual(S.finish_physics(d),load());self.assertEqual(d,saved)
        d['questions'][S.KID+'-check']['answer']+=' drift';saved=deepcopy(d)
        with self.assertRaises(ValueError):S.finish_physics(d)
        self.assertEqual(d,saved)
    def test_builder_is_reproducible_and_late_propagation_failure_preserves_output(self):
        p=ROOT/'js/data/physics.js';before=p.read_bytes()
        for _ in range(2):subprocess.run([sys.executable,'-B','tools/build_physics.py'],cwd=ROOT,check=True,stdout=subprocess.DEVNULL)
        self.assertEqual(p.read_bytes(),before)
        import build_physics as G
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);source=root/S.B['source_file'];source.parent.mkdir(parents=True);source.write_bytes((ROOT/S.B['source_file']).read_bytes());target=root/'js/data/physics.js';target.parent.mkdir(parents=True);target.write_bytes(b'original sentinel output')
            oldroot,oldsource,oldstrip=G.ROOT,G.SOURCE,G.strip_label
            def bad_strip(value):
                out=oldstrip(value)
                if out==S.B['questions_before'][S.KID+'-check']['answer']:out+=' injected drift'
                return out
            try:
                G.ROOT=root;G.SOURCE=source;G.strip_label=bad_strip
                with self.assertRaises(ValueError):G.build()
            finally:G.ROOT,G.SOURCE,G.strip_label=oldroot,oldsource,oldstrip
            self.assertEqual(target.read_bytes(),b'original sentinel output')
if __name__=='__main__':unittest.main(verbosity=2)
