from english_plan_scope import baseline_runtime_bytes as english_plan_baseline_bytes
"""Independent counts, unchanged source curriculum, atomic guide scope and reproducibility."""
from pathlib import Path
from copy import deepcopy
from fractions import Fraction as F
import hashlib,json,re,sys,subprocess,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import biology_experimental_units as U
from biology_units_scope import baseline_science_guides,baseline_runtime_bytes
from chemistry_solution_scope import baseline_science_guides as before_solution
def load(name):
    data=json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/name).read_text(),maxsplit=1)[1].strip().rstrip(';'))
    return before_solution(data) if name=='scienceGuides.js' else data
from reading_inference_scope import baseline_english_bytes
class BiologyUnits(unittest.TestCase):
    def test_only_one_guide_added_with_two_examples_thirteen_steps(self):
        g=load('scienceGuides.js');self.assertEqual(U.canonical(baseline_science_guides(g)),U.B['science_sha256']);self.assertEqual(g['guides'][U.KID],U.D['guide']);self.assertEqual(tuple(g['meta'][k] for k in ['lessons','worked_examples','worked_steps','native_diagrams']),(38,76,399,8));self.assertEqual(len(U.D['guide']['examples']),2);self.assertEqual(sum(len(e['steps']) for e in U.D['guide']['examples']),13)
    def test_all_original_biology_cards_lessons_questions_and_author_source_are_identical(self):
        b=load('biology.js');self.assertEqual(U.canonical(b),U.B['biology_sha256']);self.assertEqual((len(b['cards']),len(b['lessons']),len(b['questions'])),(168,168,336));self.assertEqual(hashlib.sha256((ROOT/'packages/福建高考生物核心知识库.json').read_bytes()).hexdigest(),U.B['biology_source_sha256']);U.validate(U.D['guide'],b)
    def test_independent_exact_calculations_preserve_experimental_unit_denominators(self):
        v=U.D['guide']['diagram']['visual'];m=[sum(map(F,p['leaf_areas_cm2']))/len(p['leaf_areas_cm2']) for p in v['plants']];self.assertEqual(m,[10,11,12,10,12]);self.assertEqual(sum(m)/5,11);self.assertEqual(sum(sum(p['leaf_areas_cm2']) for p in v['plants'])/F(15),11)
        means=[sum(F(d['germinated'],d['total']) for d in g['dishes'])/len(g['dishes']) for g in v['dish_groups']];self.assertEqual(means,[F(4,5),F(3,5)]);self.assertEqual((means[0]-means[1])*100,20);self.assertEqual([len(g['dishes']) for g in v['dish_groups']],[3,3]);self.assertEqual(U.exact_values(),U.D['exact_values']);self.assertFalse(U.record()['actual_experiment_verified'])
    def test_reused_apply_exposure_and_fictional_data_boundaries_are_explicit(self):
        g=U.D['guide'];self.assertTrue(g['source_examples_first']);self.assertEqual(g['review_question_ids'],[U.KID+'-APPLY']);self.assertEqual(g['example_review_question_ids'],[[U.KID+'-APPLY'],[]]);self.assertEqual(U.D['source']['printed_pages'],[6,51,52,57,75]);self.assertEqual(U.D['source']['pdf_pages'],[9,54,55,60,78]);self.assertFalse(g['human_reviewed']);self.assertEqual((U.record()['new_knowledge_points'],U.record()['new_questions']),(0,0))
        text=json.dumps(g,ensure_ascii=False)
        for term in ['虚构','至少2 mm','不代表实际摆放位置','不保证','不能自动宣布统计显著','不增加独立重复数','不是通用的充分样本量标准']:self.assertIn(term,text)
        self.assertTrue(all(isinstance(n.get('label'),str) and isinstance(n.get('detail'),str) for n in g['diagram']['nodes']))
    def test_known_old_and_new_states_project_idempotently_without_input_mutation(self):
        g=load('scienceGuides.js');saved=deepcopy(g);old=U.project_guides(g,False);self.assertEqual(U.project_guides(g,True,load('biology.js')),g);self.assertEqual(U.project_guides(old,True,load('biology.js')),g);self.assertEqual(U.project_guides(old,False),old);self.assertEqual(g,saved)
    def test_unknown_or_partial_guide_states_fail_atomically(self):
        for mode in ['new-body','old-body','source','meta','record','missing']:
            d=load('scienceGuides.js')
            if mode=='new-body':d['guides'][U.KID]['examples'][0]['answer']+=' drift'
            elif mode=='old-body':d['guides']['PHY-EXP-0023']['examples'][0]['answer']+=' drift'
            elif mode=='source':d['sources'][-1]['scope']+=' drift'
            elif mode=='meta':d['meta']['native_diagrams']=99
            elif mode=='record':d.pop(U.KEY)
            else:d['guides'].pop(U.KID)
            before=deepcopy(d)
            with self.assertRaises(ValueError,msg=mode):U.project_guides(d,False)
            self.assertEqual(d,before)
    def test_original_targets_or_unreviewed_visual_and_reference_changes_fail_before_mutation(self):
        for mode in ['card','question','lesson','visual','reference']:
            b=load('biology.js');g=deepcopy(U.D['guide'])
            if mode=='card':next(c for c in b['cards'] if c['id']==U.KID)['what']+=' drift'
            elif mode=='question':b['questions'][U.KID+'-APPLY']['answer']+=' drift'
            elif mode=='lesson':next(l for l in b['lessons'] if l['id']==U.KID)['minutes']=999
            elif mode=='visual':g['diagram']['visual']['plants'][0]['leaf_areas_cm2'][0]=900
            else:g['review_question_ids']=[]
            before=deepcopy((g,b))
            with self.assertRaises(ValueError):U.validate(g,b)
            self.assertEqual((g,b),before)
    def test_native_addition_and_fallback_edit_are_exact_and_all_other_application_bytes_unchanged(self):
        for p,key in [('js/ui/teaching-diagrams.js','renderer'),('js/ui/pages-teaching.js','fallback')]:
            raw=english_plan_baseline_bytes(p,(ROOT/p).read_bytes());old=baseline_runtime_bytes(p,raw);self.assertEqual(hashlib.sha256(old).hexdigest(),U.B[key+'_before_sha256']);self.assertEqual(baseline_runtime_bytes(p,old),old)
            for bad in [raw+b'\n// unrelated change',raw.replace(b'function ',b'function changed_',1)]:
                with self.assertRaises(ValueError):baseline_runtime_bytes(p,bad)
        for p,h in U.B['unchanged_files'].items():self.assertEqual(hashlib.sha256(baseline_english_bytes(p,english_plan_baseline_bytes(p,(ROOT/p).read_bytes()))).hexdigest(),h,p)
    def test_original_science_build_and_repeated_teaching_build_reproduce_exact_outputs(self):
        files=['js/data/'+s+'.js' for s in ['biology','chemistry','math','physics','scienceGuides','teachingGuides']]+['docs/recovery/teaching-build.json'];before={p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files}
        for cmd in ['tools/build_sciences.py','tools/build_teaching_guides.py','tools/build_teaching_guides.py']:
            r=subprocess.run([sys.executable,'-B',cmd],cwd=ROOT,capture_output=True,text=True);self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(before,{p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files})
    def test_all_four_preview_states_preserve_counts_and_saved_svg_hashes(self):
        folder=ROOT/'docs/reviews/biology-experimental-units-20261002/visual-qa';qa=json.loads((folder/'qa.json').read_text());states=json.loads((folder/'states.json').read_text());self.assertEqual(len(states),4);self.assertEqual(qa['rendered_states'],4)
        for row in states:
            p=folder/(row['name']+'.svg');self.assertEqual(hashlib.sha256(p.read_bytes()).hexdigest(),qa['source_svg_hashes'][p.name]);self.assertEqual((row['units'],row['subsamples']),(5,15) if row['view']=='plants' else (6,60))
if __name__=='__main__':unittest.main(verbosity=2)
