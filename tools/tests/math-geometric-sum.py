from english_plan_scope import baseline_runtime_bytes as english_plan_baseline_bytes
"""Finite cancellation, explicit definition and full unchanged mathematics curriculum."""
from pathlib import Path
from copy import deepcopy
from fractions import Fraction as F
import hashlib,json,re,sys,subprocess,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import math_geometric_sum as G
from math_geometric_scope import baseline_science_guides,baseline_runtime_bytes
from math_weighted_scope import baseline_science_guides as before_weighted
def load(name):
    data=json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/name).read_text(),maxsplit=1)[1].strip().rstrip(';'))
    return before_weighted(data) if name=='scienceGuides.js' else data
from reading_inference_scope import baseline_english_bytes
class FiniteGeometricSum(unittest.TestCase):
    def test_one_guide_two_examples_thirteen_steps_preserve_all_previous_science_guides(self):
        d=load('scienceGuides.js');self.assertEqual(G.canonical(baseline_science_guides(d)),G.B['science_sha256']);self.assertEqual(d['guides'][G.KID],G.D['guide']);self.assertEqual(tuple(d['meta'][k] for k in ['lessons','worked_examples','worked_steps','native_diagrams']),(40,80,426,10));self.assertEqual(len(G.D['guide']['examples']),2);self.assertEqual(sum(len(e['steps']) for e in G.D['guide']['examples']),13)
    def test_all_162_cards_810_questions_and_original_archive_remain_exact(self):
        d=load('math.js');self.assertEqual(G.canonical(d),G.B['math_sha256']);self.assertEqual((len(d['cards']),len(d['lessons']),len(d['questions'])),(162,162,810));self.assertEqual(hashlib.sha256((ROOT/'packages/高考数学核心知识库_工程包.zip').read_bytes()).hexdigest(),G.B['math_source_sha256']);G.validate(G.D['guide'],d)
    def test_direct_rational_sums_check_general_finite_identity_n_one_negative_and_q_one_branches(self):
        for q in map(F,[-3,-1,F(1,2),1,2,3]):
            for n in range(1,13):
                direct=sum(3*q**k for k in range(n));self.assertEqual((q-1)*direct,3*(q**n-1));self.assertEqual(direct,3*n if q==1 else 3*(q**n-1)/(q-1))
        self.assertEqual(sum(3*2**k for k in range(4)),45);self.assertEqual(sum(3*(-1)**k for k in range(4)),0);self.assertEqual(sum(3*(-1)**k for k in range(5)),3);self.assertEqual(sum(3*1**k for k in range(4)),12);self.assertEqual(G.exact_values(),G.D['exact_values'])
    def test_nonzero_definition_finite_scope_n_one_and_reference_boundaries_are_explicit(self):
        g=G.D['guide'];self.assertTrue(g['source_examples_first']);self.assertEqual(g['review_question_ids'],[]);self.assertEqual(g['example_review_question_ids'],[[],[]]);self.assertFalse(g['human_reviewed']);self.assertEqual(G.D['source']['printed_pages'],[36,37]);self.assertEqual(G.D['source']['pdf_pages'],[39,40]);self.assertEqual((G.record()['new_knowledge_points'],G.record()['new_questions']),(0,0));text=json.dumps(g,ensure_ascii=False)
        for term in ['非零项','q≠0','q=1','n=1','无需写0^0','不要求|q|<1','不是S_8','空格表示']:self.assertIn(term,text)
        self.assertIn('公比非零',json.dumps(G.B['definition_card'],ensure_ascii=False))
    def test_known_old_and_new_projection_is_idempotent_without_mutating_inputs(self):
        d=load('scienceGuides.js');saved=deepcopy(d);old=G.project_guides(d,False);self.assertEqual(G.project_guides(d,True,load('math.js')),d);self.assertEqual(G.project_guides(old,True,load('math.js')),d);self.assertEqual(G.project_guides(old,False),old);self.assertEqual(d,saved)
    def test_unknown_partial_or_unrelated_guide_states_fail_atomically(self):
        for mode in ['new-body','old-body','source','meta','record','missing']:
            d=load('scienceGuides.js')
            if mode=='new-body':d['guides'][G.KID]['examples'][0]['answer']+=' drift'
            elif mode=='old-body':d['guides']['CHEM-EXPT-0008']['examples'][0]['answer']+=' drift'
            elif mode=='source':d['sources'][-1]['scope']+=' drift'
            elif mode=='meta':d['meta']['native_diagrams']=99
            elif mode=='record':d.pop(G.KEY)
            else:d['guides'].pop(G.KID)
            before=deepcopy(d)
            with self.assertRaises(ValueError,msg=mode):G.project_guides(d,False)
            self.assertEqual(d,before)
    def test_original_targets_prerequisite_definition_or_unreviewed_models_fail_before_mutation(self):
        for mode in ['card','question','lesson','definition','visual','reference']:
            d=load('math.js');g=deepcopy(G.D['guide'])
            if mode=='card':next(c for c in d['cards'] if c['id']==G.KID)['what']+=' drift'
            elif mode=='question':d['questions']['Q-MATH-SEQ-0005-TE-02']['answer']+=' drift'
            elif mode=='lesson':next(l for l in d['lessons'] if l['id']==G.KID)['minutes']=999
            elif mode=='definition':next(c for c in d['cards'] if c['id']=='MATH-SEQ-0004')['conditions']=[]
            elif mode=='visual':g['diagram']['visual']['ratios']=[0,1,2]
            else:g['review_question_ids']=['Q-MATH-SEQ-0005-TE-02']
            before=deepcopy((g,d))
            with self.assertRaises(ValueError):G.validate(g,d)
            self.assertEqual((g,d),before)
    def test_renderer_is_one_exact_function_and_dispatch_with_other_application_bytes_unchanged(self):
        p='js/ui/teaching-diagrams.js';raw=english_plan_baseline_bytes(p,(ROOT/p).read_bytes());old=baseline_runtime_bytes(p,raw);self.assertEqual(hashlib.sha256(old).hexdigest(),G.B['renderer_before_sha256']);self.assertEqual(baseline_runtime_bytes(p,old),old)
        for bad in [raw+b'\n// unrelated change',raw.replace(b'function ',b'function changed_',1)]:
            with self.assertRaises(ValueError):baseline_runtime_bytes(p,bad)
        for p,h in G.B['unchanged_files'].items():self.assertEqual(hashlib.sha256(baseline_english_bytes(p,english_plan_baseline_bytes(p,(ROOT/p).read_bytes()))).hexdigest(),h,p)
    def test_science_and_repeated_teaching_builds_reproduce_identical_outputs(self):
        files=['js/data/'+s+'.js' for s in ['biology','chemistry','math','physics','scienceGuides','teachingGuides']]+['docs/recovery/teaching-build.json'];before={p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files}
        for cmd in ['tools/build_sciences.py','tools/build_teaching_guides.py','tools/build_teaching_guides.py']:
            r=subprocess.run([sys.executable,'-B',cmd],cwd=ROOT,capture_output=True,text=True);self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(before,{p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files})
    def test_all_eighteen_preview_states_keep_hashes_sums_and_exponent_pair_counts(self):
        folder=ROOT/'docs/reviews/math-geometric-sum-20261002/visual-qa';qa=json.loads((folder/'qa.json').read_text());states=json.loads((folder/'states.json').read_text());self.assertEqual(len(states),18);self.assertEqual(qa['rendered_states'],18)
        for row in states:
            p=folder/(row['name']+'.svg');self.assertEqual(hashlib.sha256(p.read_bytes()).hexdigest(),qa['source_svg_hashes'][p.name]);q=row['q'];n=row['n'];self.assertEqual(row['sum'],sum(3*q**k for k in range(n)));self.assertEqual(row['factor'],q-1);self.assertEqual(row['difference'],3*(q**n-1));self.assertEqual(row['pairs'],n-1);self.assertEqual(row['columns'],n+1)
if __name__=='__main__':unittest.main(verbosity=2)
