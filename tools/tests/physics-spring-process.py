from writing_speech_scope import baseline_english_bytes as before_speech_data
from english_plan_scope import baseline_runtime_bytes as english_plan_baseline_bytes
"""Fixed spring process, coordinate models, and exact preservation outside scope."""
from copy import deepcopy
from fractions import Fraction as F
from pathlib import Path
import hashlib,json,re,subprocess,sys,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import physics_spring_process as P
from content import physics_spring_clarifications as C
from physics_spring_scope import baseline_science_guides,baseline_physics,baseline_runtime_bytes
def load(f):
    d=json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/f).read_text(),maxsplit=1)[1].strip().rstrip(';'))
    if f=='scienceGuides.js':
        from math_sequence_scope import baseline_science_guides as before_sequence
        return before_sequence(d)
    return d
class SpringProcess(unittest.TestCase):
    def test_one_guide_two_examples_fifteen_steps_with_all_previous_guides_preserved(self):
        d=load('scienceGuides.js');self.assertEqual(P.canonical(baseline_science_guides(d)),P.B['science_sha256']);self.assertEqual(d['guides'][P.KID],P.D['guide']);self.assertEqual(tuple(d['meta'][k] for k in ['lessons','worked_examples','worked_steps','native_diagrams']),(42,84,455,12))
        self.assertEqual(len(P.D['guide']['examples']),2);self.assertEqual(sum(len(e['steps']) for e in P.D['guide']['examples']),15)
    def test_physics_contains_only_approved_source_clarification_without_new_questions(self):
        d=load('physics.js');self.assertEqual(P.canonical(d),P.B['physics_sha256_after_clarification']);self.assertEqual(C.canonical(baseline_physics(d)),C.B['physics_sha256']);self.assertEqual((len(d['cards']),len(d['lessons']),len(d['questions'])),(196,196,392));self.assertEqual(hashlib.sha256((ROOT/C.B['source_file']).read_bytes()).hexdigest(),C.B['source_file_sha256']);P.validate(P.D['guide'],d)
        for qid,q in C.B['questions_before'].items():self.assertEqual(d['questions'][qid]['answer'],q['answer']);self.assertEqual(d['questions'][qid]['context'],q['context'])
    def test_independent_exact_calculation_checks_units_intercepts_and_followup_residuals(self):
        self.assertEqual(P.exact_values(),P.D['exact_values']);v=P.D['guide']['diagram']['visual']
        for model in v['cases']:
            k=F(str(model['stiffness_N_m']));l0=F(str(model['zero_length_cm']))/100
            for f,L in zip(model['forces_N'],model['lengths_cm']):self.assertEqual(F(str(f)),k*(F(str(L))/100-l0))
            self.assertEqual((k/100)*100,k);self.assertEqual(1/(k/100),100/k)
        for f,L in zip(v['followup']['forces_N'],v['followup']['lengths_cm']):self.assertEqual(F(str(L))-(F(str(f))/40+F('.09'))*100,F('.4'));self.assertEqual(40*(F(str(L))/100-F('.09'))-F(str(f)),F('.16'))
        self.assertEqual(F(8)/100,F('.08'));self.assertEqual(F('.4')/100,F(1,250))
    def test_reference_scope_original_position_and_fictional_data_boundary_are_explicit(self):
        g=P.D['guide'];self.assertTrue(g['source_examples_first']);self.assertEqual(g['review_question_ids'],[P.KID+'-check']);self.assertEqual(g['example_review_question_ids'],[[],[P.KID+'-check']]);self.assertFalse(g['human_reviewed']);self.assertFalse(P.record()['actual_experiment_verified']);self.assertEqual((P.record()['new_knowledge_points'],P.record()['new_questions']),(0,0));self.assertEqual(P.D['source']['printed_pages'],[11,12,13,41])
        text=json.dumps(g,ensure_ascii=False)
        for term in ['两个点证明','负重砝码','虚构记录','不重新归零','不据此作统计显著性检验','0.1 cm','100 N/m','1/k']:self.assertIn(term,text)
    def test_old_new_projection_is_idempotent_without_input_mutation(self):
        d=load('scienceGuides.js');saved=deepcopy(d);old=P.project_guides(d,False);self.assertEqual(P.project_guides(d,True,load('physics.js')),d);self.assertEqual(P.project_guides(old,True,load('physics.js')),d);self.assertEqual(P.project_guides(old,False),old);self.assertEqual(d,saved)
    def test_partial_or_unrelated_guide_metadata_is_rejected_atomically(self):
        for mode in ['guide','other-guide','record','meta','source','missing']:
            d=load('scienceGuides.js')
            if mode=='guide':d['guides'][P.KID]['examples'][1]['answer']+=' drift'
            elif mode=='other-guide':d['guides']['MATH-SEQ-0011']['examples'][0]['answer']+=' drift'
            elif mode=='record':d.pop(P.KEY)
            elif mode=='meta':d['meta']['worked_examples']+=1
            elif mode=='source':d['sources'][-1]['printed_pages']=[]
            else:d['guides'].pop(P.KID)
            saved=deepcopy(d)
            with self.assertRaises(ValueError):P.project_guides(d,True)
            self.assertEqual(d,saved)
    def test_unknown_question_parameters_model_or_source_layer_blocks_validation(self):
        for mode in ['card','question','version','other-card','visual','reference']:
            d=load('physics.js');g=deepcopy(P.D['guide'])
            if mode=='card':next(c for c in d['cards'] if c['id']==P.KID)['what']+=' drift'
            elif mode=='question':d['questions'][P.KID+'-practice']['prompt']='old without independent context'
            elif mode=='version':d['version']='unknown'
            elif mode=='other-card':d['cards'][0]['what']+=' drift'
            elif mode=='visual':g['diagram']['visual']['followup']['lengths_cm']=[9,11]
            else:g['example_review_question_ids']=[[P.KID+'-practice'],[]]
            saved=deepcopy((g,d))
            with self.assertRaises(ValueError):P.validate(g,d)
            self.assertEqual((g,d),saved)
    def test_exact_additive_renderer_and_other_application_files_are_preserved(self):
        p='js/ui/teaching-diagrams.js';raw=english_plan_baseline_bytes(p,(ROOT/p).read_bytes());old=baseline_runtime_bytes(p,raw);self.assertEqual(hashlib.sha256(old).hexdigest(),P.B['renderer_before_sha256']);self.assertEqual(baseline_runtime_bytes(p,old),old)
        for bad in [raw+b'\n// unreviewed',raw.replace(b'return springForceLength(v)',b'return null',1)]:
            with self.assertRaises(ValueError):baseline_runtime_bytes(p,bad)
        for p,h in P.B['unchanged_files'].items():self.assertEqual(hashlib.sha256(before_speech_data(p,english_plan_baseline_bytes(p,(ROOT/p).read_bytes()))).hexdigest(),h,p)
        for p in ['js/data/physics.js','js/data/scienceGuides.js']:
            raw=english_plan_baseline_bytes(p,(ROOT/p).read_bytes());before=baseline_runtime_bytes(p,raw);self.assertEqual(baseline_runtime_bytes(p,before),before)
            with self.assertRaises(ValueError):baseline_runtime_bytes(p,raw+b'\n')
    def test_physics_and_guide_builds_repeat_without_changing_output(self):
        files=['js/data/physics.js','js/data/scienceGuides.js','js/data/teachingGuides.js','docs/recovery/teaching-build.json'];before={p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files}
        for _ in range(2):
            for cmd in ['tools/build_physics.py','tools/build_teaching_guides.py']:
                r=subprocess.run([sys.executable,'-B',cmd],cwd=ROOT,capture_output=True,text=True);self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(before,{p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files})
    def test_all_twelve_native_previews_keep_positive_records_and_dashed_model_extrapolation(self):
        folder=ROOT/'docs/reviews/physics-spring-20261002/visual-qa';states=json.loads((folder/'states.json').read_text());qa=json.loads((folder/'qa.json').read_text());self.assertEqual(len(states),12);self.assertEqual(qa['rendered_states'],12)
        for s in states:
            raw=(folder/(s['name']+'.svg')).read_bytes();self.assertEqual(hashlib.sha256(raw).hexdigest(),qa['source_svg_hashes'][s['name']+'.svg']);self.assertEqual(s['intercept_N'],0 if s['axis']=='extension' else -5 if s['scenario']==0 else -3.6);self.assertEqual(len(s['records']),[2,4,6][s['scenario']]);self.assertTrue(all(r['force_N']>=0 for r in s['records']))
            for row in s['records']:self.assertEqual(F(str(row['extension_cm'])),F(str(row['length_cm']))-F(str(s['zero_cm'])))
            text=raw.decode();self.assertIn('data-not-observed="true"',text);self.assertIn('stroke-dasharray="8 6"',text);self.assertIn('没有实测负力',text)
            if s['scenario']==2:self.assertIn('第一轮参考',text);self.assertIn('不新增第二条拟合线',text)
if __name__=='__main__':unittest.main(verbosity=2)
