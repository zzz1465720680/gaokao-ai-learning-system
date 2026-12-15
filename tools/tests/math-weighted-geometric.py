from english_plan_scope import baseline_runtime_bytes as english_plan_baseline_bytes
"""Finite cancellation, explicit definition and full unchanged mathematics curriculum."""
from pathlib import Path
from copy import deepcopy
from fractions import Fraction as F
import hashlib,json,re,sys,subprocess,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import math_weighted_geometric as G
from math_weighted_scope import baseline_science_guides,baseline_runtime_bytes
from physics_spring_scope import baseline_science_guides as before_spring
def load(name):
    data=json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/name).read_text(),maxsplit=1)[1].strip().rstrip(';'))
    return before_spring(data) if name=='scienceGuides.js' else data
from reading_inference_scope import baseline_english_bytes
class WeightedGeometricSum(unittest.TestCase):
    def test_one_guide_two_examples_fourteen_steps_preserve_all_previous_science_guides(self):
        d=load('scienceGuides.js');self.assertEqual(G.canonical(baseline_science_guides(d)),G.B['science_sha256']);self.assertEqual(d['guides'][G.KID],G.D['guide']);self.assertEqual(tuple(d['meta'][k] for k in ['lessons','worked_examples','worked_steps','native_diagrams']),(41,82,440,11));self.assertEqual(len(G.D['guide']['examples']),2);self.assertEqual(sum(len(e['steps']) for e in G.D['guide']['examples']),14)
    def test_all_162_cards_810_questions_and_original_archive_remain_exact(self):
        d=load('math.js');self.assertEqual(G.canonical(d),G.B['math_sha256']);self.assertEqual((len(d['cards']),len(d['lessons']),len(d['questions'])),(162,162,810));self.assertEqual(hashlib.sha256((ROOT/'packages/高考数学核心知识库_工程包.zip').read_bytes()).hexdigest(),G.B['math_source_sha256']);G.validate(G.D['guide'],d)
    def test_direct_rational_sums_and_coefficients_check_middle_terms_endpoints_and_closed_forms(self):
        for a,b in [(1,0),(2,-1)]:
            for q in map(F,[-3,-1,F(1,2),1,2]):
                for n in range(1,11):
                    terms=[(a*k+b)*q**(k-1) for k in range(1,n+1)];direct=sum(terms);remaining=-(a+b)-a*sum(q**j for j in range(1,n))+(a*n+b)*q**n;self.assertEqual((q-1)*direct,remaining)
        for n in range(1,13):
            self.assertEqual(sum(k*2**(k-1) for k in range(1,n+1)),(n-1)*2**n+1);self.assertEqual(sum((2*k-1)*(-1)**(k-1) for k in range(1,n+1)),n*(-1)**(n-1));self.assertEqual(sum(range(1,n+1)),n*(n+1)//2)
        self.assertEqual(G.exact_values(),G.D['exact_values']);self.assertEqual(G.D['exact_values'][1]['difference_row'],[-1,-2,-4,-8,64]);self.assertEqual(G.D['exact_values'][4]['difference_row'],[-1,2,-2,2,7]);self.assertEqual(G.D['exact_values'][5]['difference_row'],[-1,2,-2,2,-2,-9])
    def test_three_worked_practice_ids_and_untouched_assessment_ids_are_explicit(self):
        g=G.D['guide'];self.assertTrue(g['source_examples_first']);self.assertEqual(g['review_question_ids'],G.QIDS);self.assertEqual(g['example_review_question_ids'],[G.QIDS,[]]);self.assertTrue(all(x.endswith(('TR-01','TR-02','TR-03')) for x in G.QIDS));self.assertEqual(G.record()['preserved_assessment_question_ids'],['Q-MATH-SEQ-0011-TE-01','Q-MATH-SEQ-0011-TE-02']);self.assertFalse(g['human_reviewed']);self.assertEqual(G.D['source']['printed_pages'],[36,37]);self.assertEqual(G.D['source']['pdf_pages'],[39,40]);self.assertEqual((G.record()['new_knowledge_points'],G.record()['new_questions']),(0,0));text=json.dumps(g,ensure_ascii=False)
        for term in ['n=1','q=1','在同一k=1到n','系数之差','n为偶数','空和0','不是前八项和']:self.assertIn(term,text)
    def test_known_old_and_new_projection_is_idempotent_without_mutating_inputs(self):
        d=load('scienceGuides.js');saved=deepcopy(d);old=G.project_guides(d,False);self.assertEqual(G.project_guides(d,True,load('math.js')),d);self.assertEqual(G.project_guides(old,True,load('math.js')),d);self.assertEqual(G.project_guides(old,False),old);self.assertEqual(d,saved)
    def test_unknown_partial_or_unrelated_guide_states_fail_atomically(self):
        for mode in ['new-body','old-body','source','meta','record','missing']:
            d=load('scienceGuides.js')
            if mode=='new-body':d['guides'][G.KID]['examples'][0]['answer']+=' drift'
            elif mode=='old-body':d['guides']['MATH-SEQ-0005']['examples'][0]['answer']+=' drift'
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
            elif mode=='question':d['questions']['Q-MATH-SEQ-0011-TE-02']['answer']+=' drift'
            elif mode=='lesson':next(l for l in d['lessons'] if l['id']==G.KID)['minutes']=999
            elif mode=='definition':next(c for c in d['cards'] if c['id']=='MATH-SEQ-0004')['conditions']=[]
            elif mode=='visual':g['diagram']['visual']['models'][0]['ratio']=0
            else:g['review_question_ids']=['Q-MATH-SEQ-0011-TE-02']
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
    def test_all_twelve_preview_states_keep_hashes_weighted_sums_and_exponent_pair_counts(self):
        folder=ROOT/'docs/reviews/math-weighted-geometric-20261002/visual-qa';qa=json.loads((folder/'qa.json').read_text());states=json.loads((folder/'states.json').read_text());self.assertEqual(len(states),12);self.assertEqual(qa['rendered_states'],12);models={m['key']:m for m in G.D['guide']['diagram']['visual']['models']}
        for row in states:
            p=folder/(row['name']+'.svg');self.assertEqual(hashlib.sha256(p.read_bytes()).hexdigest(),qa['source_svg_hashes'][p.name]);m=models[row['model']];q=m['ratio'];n=row['n'];direct=sum((m['coefficient_slope']*k+m['coefficient_intercept'])*q**(k-1) for k in range(1,n+1));self.assertEqual(row['sum'],direct);self.assertEqual(row['factor'],q-1);self.assertEqual(row['difference'],(q-1)*direct);self.assertEqual(row['pairs'],n-1);self.assertEqual(row['columns'],n+1)
if __name__=='__main__':unittest.main(verbosity=2)
