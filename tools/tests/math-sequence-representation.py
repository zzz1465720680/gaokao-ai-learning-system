from writing_speech_scope import baseline_english_bytes as before_speech_data
from english_plan_scope import baseline_runtime_bytes as english_plan_baseline_bytes
"""Sequence representation scope, algebra, source identity and reversible integration."""
from copy import deepcopy
from pathlib import Path
import hashlib,json,re,subprocess,sys,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import math_sequence_representation as Q
from math_sequence_scope import baseline_science_guides,baseline_runtime_bytes
def load(f):
    d=json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/f).read_text(),maxsplit=1)[1].strip().rstrip(';'))
    if f=='scienceGuides.js':
        from chemistry_ester_scope import baseline_science_guides as before_ester
        return before_ester(d)
    return d
class SequenceRepresentations(unittest.TestCase):
    def test_two_complete_examples_preserve_all_previous_science_guides(self):
        d=load('scienceGuides.js');self.assertEqual(Q.canonical(baseline_science_guides(d)),Q.B['science_sha256']);self.assertEqual(d['guides'][Q.KID],Q.D['guide']);self.assertEqual(tuple(d['meta'][k] for k in ['lessons','worked_examples','worked_steps','native_diagrams']),(43,86,470,13));self.assertEqual([len(e['steps']) for e in Q.D['guide']['examples']],[7,8])
    def test_all_mathematics_cards_lessons_and_questions_are_unchanged(self):
        m=load('math.js');Q.validate(Q.D['guide'],m);self.assertEqual(Q.canonical(m),Q.B['math_sha256']);self.assertEqual((len(m['cards']),len(m['lessons']),len(m['questions'])),(162,162,810));self.assertEqual(len(Q.B['math_questions']),5)
        self.assertEqual(hashlib.sha256((ROOT/'packages/高考数学核心知识库_工程包.zip').read_bytes()).hexdigest(),Q.B['math_source_sha256'])
    def test_finite_pairing_and_first_term_boundary_hold_beyond_the_five_displayed_points(self):
        for n in range(1,26):
            odd=[2*k-1 for k in range(1,n+1)];self.assertTrue(all(a+b==2*n for a,b in zip(odd,reversed(odd))));self.assertEqual(sum(odd),n*n)
            terms=[3]+[2**(k-1) for k in range(2,n+1)];self.assertEqual(sum(terms),2**n+1);self.assertEqual(terms[-1],3 if n==1 else (2**n+1)-(2**(n-1)+1))
        self.assertEqual(sum([]),0);self.assertNotEqual(2**0+1,0);self.assertNotEqual(2**(1-1),3)
        for model in Q.exact_models():self.assertEqual(model['prefix_sums'],[sum(model['terms'][:i]) for i in range(1,6)])
    def test_source_pages_domain_reference_scope_and_old_example_order_are_explicit(self):
        g=Q.D['guide'];self.assertTrue(g['source_examples_first']);self.assertEqual(g['review_question_ids'],[]);self.assertEqual(g['example_review_question_ids'],[[],[]]);self.assertFalse(Q.record()['human_reviewed']);self.assertEqual((Q.record()['new_knowledge_points'],Q.record()['new_questions']),(0,0));self.assertEqual(Q.D['source']['printed_pages'],[36,37]);self.assertEqual(Q.D['source']['pdf_pages'],[39,40]);self.assertEqual(g['diagram']['visual']['domain'],'positive-integers')
        txt=json.dumps(g,ensure_ascii=False)
        for token in ['正整数','首项','空和','下标','累计','配对']:self.assertIn(token,txt)
    def test_latex_and_all_authored_text_are_free_of_accidental_control_characters(self):
        def visit(x):
            if isinstance(x,str):self.assertFalse(any(ord(c)<32 and c not in '\n\t' for c in x),repr(x))
            elif isinstance(x,dict):
                for y in x.values():visit(y)
            elif isinstance(x,list):
                for y in x:visit(y)
        visit(Q.D);txt=json.dumps(Q.D['guide'],ensure_ascii=False);self.assertIn('\\\\begin{cases}',txt);self.assertIn('\\\\end{cases}',txt)
    def test_old_new_projection_is_idempotent_without_mutating_inputs(self):
        d=load('scienceGuides.js');saved=deepcopy(d);old=Q.project_guides(d,False);self.assertEqual(Q.project_guides(d,True,load('math.js')),d);self.assertEqual(Q.project_guides(old,True,load('math.js')),d);self.assertEqual(Q.project_guides(old,False),old);self.assertEqual(d,saved)
    def test_partial_or_unrelated_guide_changes_are_rejected_before_mutation(self):
        for mode in ['guide','other','record','meta','source','missing']:
            d=load('scienceGuides.js')
            if mode=='guide':d['guides'][Q.KID]['examples'][0]['answer']+=' drift'
            elif mode=='other':d['guides']['PHY-EXP-0005']['examples'][0]['answer']+=' drift'
            elif mode=='record':d.pop(Q.KEY)
            elif mode=='meta':d['meta']['worked_steps']+=1
            elif mode=='source':d['sources'][-1]['printed_pages']=[]
            else:d['guides'].pop(Q.KID)
            saved=deepcopy(d)
            with self.assertRaises(ValueError):Q.project_guides(d,True)
            self.assertEqual(d,saved)
    def test_changed_question_card_or_model_cannot_pass_target_validation(self):
        for mode in ['card','question','other','version','domain','model','references']:
            m=load('math.js');g=deepcopy(Q.D['guide'])
            if mode=='card':next(c for c in m['cards'] if c['id']==Q.KID)['what']+=' drift'
            elif mode=='question':m['questions'][next(iter(Q.B['math_questions']))]['answer']='0'
            elif mode=='other':m['cards'][0]['what']+=' drift'
            elif mode=='version':m['version']='unknown'
            elif mode=='domain':g['diagram']['visual']['indices']=[0,1,2,3,4]
            elif mode=='model':g['diagram']['visual']['models'][1]['terms'][0]=1
            else:g['example_review_question_ids']=[[next(iter(Q.B['math_questions']))],[]]
            saved=deepcopy((g,m))
            with self.assertRaises(ValueError):Q.validate(g,m)
            self.assertEqual((g,m),saved)
    def test_exact_additive_renderer_and_all_other_application_files_are_preserved(self):
        p='js/ui/teaching-diagrams.js';raw=english_plan_baseline_bytes(p,(ROOT/p).read_bytes());from chemistry_ester_scope import baseline_runtime_bytes as before_ester;raw=before_ester(p,raw);before=baseline_runtime_bytes(p,raw);self.assertEqual(hashlib.sha256(before).hexdigest(),Q.B['renderer_before_sha256']);self.assertEqual(baseline_runtime_bytes(p,before),before)
        for bad in [raw+b'\n// drift',raw.replace(b'return sequenceDiscreteRepresentations(v)',b'return null',1)]:
            with self.assertRaises(ValueError):baseline_runtime_bytes(p,bad)
        for p,h in Q.B['unchanged_files'].items():self.assertEqual(hashlib.sha256(before_speech_data(p,english_plan_baseline_bytes(p,(ROOT/p).read_bytes()))).hexdigest(),h,p)
    def test_guide_builder_repeats_without_changing_any_generated_result(self):
        files=['js/data/math.js','js/data/scienceGuides.js','js/data/teachingGuides.js','docs/recovery/teaching-build.json'];before={p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files}
        for _ in range(2):
            r=subprocess.run([sys.executable,'-B','tools/build_teaching_guides.py'],cwd=ROOT,capture_output=True,text=True);self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(before,{p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files})
    def test_twenty_exported_visual_states_match_exact_tables_and_only_integer_data_points(self):
        folder=ROOT/'docs/reviews/math-sequence-representation-20261002/visual-qa';states=json.loads((folder/'states.json').read_text());qa=json.loads((folder/'qa.json').read_text());self.assertEqual(len(states),20);self.assertEqual(qa['rendered_states'],20);models={m['key']:m for m in Q.exact_models()}
        for s in states:
            raw=(folder/(s['name']+'.svg')).read_bytes();self.assertEqual(hashlib.sha256(raw).hexdigest(),qa['source_svg_hashes'][s['name']+'.svg']);m=models[s['model']];self.assertEqual(s['term'],m['terms'][s['n']-1]);self.assertEqual(s['sum'],sum(m['terms'][:s['n']]));self.assertEqual(len(s['points']),10)
            for p in s['points']:self.assertIn(p['n'],range(1,6));self.assertEqual(p['value'],m['terms' if p['kind']=='term' else 'prefix_sums'][p['n']-1])
            self.assertNotIn('<polyline',raw.decode());self.assertIn('不填a₁.₅',raw.decode())
if __name__=='__main__':unittest.main(verbosity=2)
