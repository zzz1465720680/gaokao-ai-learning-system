from english_plan_scope import baseline_runtime_bytes as english_plan_baseline_bytes
"""Check actual n/V, unchanged curriculum, atomic guide scope, and reproducible generation."""
from pathlib import Path
from copy import deepcopy
from fractions import Fraction as F
import hashlib,json,re,sys,subprocess,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import chemistry_solution_preparation as C
from chemistry_solution_scope import baseline_science_guides,baseline_runtime_bytes
from math_geometric_scope import baseline_science_guides as before_geometric
def load(name):
    data=json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/name).read_text(),maxsplit=1)[1].strip().rstrip(';'))
    return before_geometric(data) if name=='scienceGuides.js' else data
from reading_inference_scope import baseline_english_bytes
class SolutionPreparation(unittest.TestCase):
    def test_one_guide_added_with_two_examples_fourteen_steps_and_one_native_diagram(self):
        g=load('scienceGuides.js');self.assertEqual(C.canonical(baseline_science_guides(g)),C.B['science_sha256']);self.assertEqual(g['guides'][C.KID],C.D['guide']);self.assertEqual(tuple(g['meta'][k] for k in ['lessons','worked_examples','worked_steps','native_diagrams']),(39,78,413,9));self.assertEqual(len(C.D['guide']['examples']),2);self.assertEqual(sum(len(e['steps']) for e in C.D['guide']['examples']),14)
    def test_all_193_cards_386_questions_including_new_nucleic_course_and_author_source_are_exact(self):
        d=load('chemistry.js');self.assertEqual(C.canonical(d),C.B['chemistry_sha256']);self.assertEqual((len(d['cards']),len(d['lessons']),len(d['questions'])),(193,193,386));self.assertEqual(hashlib.sha256((ROOT/'packages/高考化学核心知识库.json').read_bytes()).hexdigest(),C.B['chemistry_source_sha256']);C.validate(C.D['guide'],d)
    def test_independent_fraction_calculation_checks_formula_identity_and_homogeneous_withdrawal(self):
        self.assertEqual(F('.2000')*F('.2500')*F('58.50'),F('2.925'));n=F('.1000')*F('.1000');self.assertEqual(n*250,F('2.500'));self.assertEqual(F('1.600')/250/F('.1000'),F('.06400'));before=n/F('.1020');self.assertEqual(before,F(5,51));removed=before*F('.0020');remaining=n-removed;self.assertEqual(remaining,F(1,102));self.assertEqual(remaining/F('.1000'),before)
        for s in C.D['guide']['diagram']['visual']['states']:self.assertEqual(F(s['moles'])/F(s['litres']),F(s['concentration']))
        self.assertEqual(C.exact_values(),C.D['exact_values']);self.assertFalse(C.record()['actual_experiment_verified'])
    def test_reference_scope_practical_work_limits_and_standard_pages_are_explicit(self):
        g=C.D['guide'];qids=[C.KID+'-APPLY-1',C.KID+'-APPLY-2'];self.assertTrue(g['source_examples_first']);self.assertEqual(g['review_question_ids'],qids);self.assertEqual(g['example_review_question_ids'],[qids,[]]);self.assertEqual(C.D['source']['printed_pages'],[12,104]);self.assertEqual(C.D['source']['pdf_pages'],[15,107]);self.assertFalse(g['human_reviewed']);self.assertEqual((C.record()['new_knowledge_points'],C.record()['new_questions']),(0,0))
        text=json.dumps(g,ensure_ascii=False)
        for term in ['教师指导','最终溶液体积','不能从单刻度容量瓶','充分混匀','不把所有盐的溶解都说成放热','同一参考温度','支持所需称量精度']:self.assertIn(term,text)
    def test_known_old_and_new_states_are_idempotent_and_do_not_mutate_inputs(self):
        g=load('scienceGuides.js');saved=deepcopy(g);old=C.project_guides(g,False);self.assertEqual(C.project_guides(g,True,load('chemistry.js')),g);self.assertEqual(C.project_guides(old,True,load('chemistry.js')),g);self.assertEqual(C.project_guides(old,False),old);self.assertEqual(g,saved)
    def test_unknown_partial_or_unrelated_guide_states_fail_atomically(self):
        for mode in ['new-body','old-body','source','meta','record','missing']:
            d=load('scienceGuides.js')
            if mode=='new-body':d['guides'][C.KID]['examples'][0]['answer']+=' drift'
            elif mode=='old-body':d['guides']['BIO-EXPT-0007']['examples'][0]['answer']+=' drift'
            elif mode=='source':d['sources'][-1]['scope']+=' drift'
            elif mode=='meta':d['meta']['native_diagrams']=99
            elif mode=='record':d.pop(C.KEY)
            else:d['guides'].pop(C.KID)
            before=deepcopy(d)
            with self.assertRaises(ValueError,msg=mode):C.project_guides(d,False)
            self.assertEqual(d,before)
    def test_original_targets_or_unreviewed_model_and_reference_changes_fail_before_mutation(self):
        for mode in ['card','question','lesson','visual','reference']:
            d=load('chemistry.js');g=deepcopy(C.D['guide'])
            if mode=='card':next(c for c in d['cards'] if c['id']==C.KID)['what']+=' drift'
            elif mode=='question':d['questions'][C.KID+'-APPLY-1']['answer']+=' drift'
            elif mode=='lesson':next(l for l in d['lessons'] if l['id']==C.KID)['minutes']=999
            elif mode=='visual':g['diagram']['visual']['states'][0]['moles']='1/10'
            else:g['review_question_ids']=[]
            before=deepcopy((g,d))
            with self.assertRaises(ValueError):C.validate(g,d)
            self.assertEqual((g,d),before)
    def test_renderer_is_one_exact_function_and_dispatch_addition_with_all_other_runtime_bytes_preserved(self):
        p='js/ui/teaching-diagrams.js';raw=english_plan_baseline_bytes(p,(ROOT/p).read_bytes());old=baseline_runtime_bytes(p,raw);self.assertEqual(hashlib.sha256(old).hexdigest(),C.B['renderer_before_sha256']);self.assertEqual(baseline_runtime_bytes(p,old),old)
        for bad in [raw+b'\n// unrelated change',raw.replace(b'function ',b'function changed_',1)]:
            with self.assertRaises(ValueError):baseline_runtime_bytes(p,bad)
        for p,h in C.B['unchanged_files'].items():self.assertEqual(hashlib.sha256(baseline_english_bytes(p,english_plan_baseline_bytes(p,(ROOT/p).read_bytes()))).hexdigest(),h,p)
    def test_science_and_repeated_teaching_builds_reproduce_identical_outputs(self):
        files=['js/data/'+s+'.js' for s in ['biology','chemistry','math','physics','scienceGuides','teachingGuides']]+['docs/recovery/teaching-build.json'];before={p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files}
        for cmd in ['tools/build_sciences.py','tools/build_teaching_guides.py','tools/build_teaching_guides.py']:
            r=subprocess.run([sys.executable,'-B',cmd],cwd=ROOT,capture_output=True,text=True);self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(before,{p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files})
    def test_all_ten_preview_states_keep_exact_svg_hashes_and_n_over_v_values(self):
        folder=ROOT/'docs/reviews/chemistry-solution-preparation-20261002/visual-qa';qa=json.loads((folder/'qa.json').read_text());states=json.loads((folder/'states.json').read_text());self.assertEqual(len(states),10);self.assertEqual(qa['rendered_states'],10);models={s['key']:s for s in C.D['guide']['diagram']['visual']['states']}
        for row in states:
            p=folder/(row['name']+'.svg');self.assertEqual(hashlib.sha256(p.read_bytes()).hexdigest(),qa['source_svg_hashes'][p.name])
            if row['view']=='procedure':self.assertEqual(row['steps'],7);self.assertIsNone(row['concentration'])
            else:
                m=models[row['state']];self.assertAlmostEqual(float(row['moles']),float(F(m['moles'])),places=12);self.assertAlmostEqual(float(row['litres']),float(F(m['litres'])),places=12);self.assertAlmostEqual(float(row['concentration']),float(F(m['concentration'])),places=12)
if __name__=='__main__':unittest.main(verbosity=2)
