from english_plan_scope import baseline_runtime_bytes as english_plan_baseline_bytes
"""Fixed sensor model, immutable physics curriculum, and additive visual scope."""
from pathlib import Path
from copy import deepcopy
from fractions import Fraction as F
import hashlib,json,re,sys,subprocess,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import physics_sensor_control as S
from physics_sensor_scope import baseline_science_guides,baseline_runtime_bytes
from biology_units_scope import baseline_science_guides as before_units,baseline_runtime_bytes as before_units_ui
def load(name):
    data=json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/name).read_text(),maxsplit=1)[1].strip().rstrip(';'))
    if name=='physics.js':
        from physics_spring_scope import baseline_physics
        data=baseline_physics(data)
    return before_units(data) if name=='scienceGuides.js' else data
from reading_inference_scope import baseline_english_bytes
class SensorControl(unittest.TestCase):
    def test_one_new_guide_preserves_every_previous_science_guide(self):
        g=load('scienceGuides.js');self.assertEqual(S.canonical(baseline_science_guides(g)),S.B['science_sha256']);self.assertEqual(g['guides'][S.KID],S.D['guide']);self.assertEqual(tuple(g['meta'][k] for k in ['lessons','worked_examples','worked_steps','native_diagrams']),(37,74,386,7));self.assertEqual(len(S.D['guide']['examples']),2);self.assertEqual(sum(len(e['steps']) for e in S.D['guide']['examples']),13)
    def test_original_196_cards_392_questions_and_author_json_remain_exact(self):
        p=load('physics.js');self.assertEqual(S.canonical(p),S.B['physics_sha256']);self.assertEqual((len(p['cards']),len(p['lessons']),len(p['questions'])),(196,196,392));self.assertEqual(hashlib.sha256((ROOT/'tools/new_subject_kit/高考物理知识库.json').read_bytes()).hexdigest(),S.B['physics_source_sha256']);S.validate(S.D['guide'],p)
    def test_independent_fraction_calculation_covers_four_states_threshold_and_loaded_limit(self):
        v=S.D['guide']['diagram']['visual'];self.assertEqual((v['supply_volts'],v['fixed_ohms'],v['threshold_volts']),(6,2000,3.5));expected=[]
        for rin in [None,F(2)]:
            for rs in [F(4),F(2)]:
                low=rs if rin is None else 1/(1/rs+1/rin);u=F(6)*low/(2+low);expected.append((u,u>=F(7,2)))
        self.assertEqual(expected,[(F(4),True),(F(3),False),(F(12,5),False),(F(2),False)]);self.assertEqual(S.exact_values(),S.D['exact_values']);self.assertEqual(F(6)*F(14,5)/(2+F(14,5)),F(7,2))
        for rs in [F(1,10),F(2),F(4),F(100),F(1000000)]:
            low=1/(1/rs+F(1,2));self.assertLess(low,2);self.assertLess(F(6)*low/(2+low),3)
        self.assertLess(F(3),F(7,2))
    def test_source_range_original_example_order_and_actual_experiment_limit_are_explicit(self):
        g=S.D['guide'];self.assertTrue(g['source_examples_first']);self.assertEqual(g['review_question_ids'],[]);self.assertEqual(g['example_review_question_ids'],[[],[]]);self.assertEqual(S.D['source']['printed_pages'],[29,42]);self.assertEqual(S.D['source']['pdf_pages'],[32,45]);self.assertFalse(g['human_reviewed']);self.assertFalse(S.record()['actual_experiment_verified']);self.assertEqual((S.record()['new_knowledge_points'],S.record()['new_questions']),(0,0))
        text=json.dumps(g,ensure_ascii=False)
        for term in ['信号箭头不是','预测表','实际Uₒ','输入阻抗','不能把2.8 kΩ直接说成某个照度值','没有滞回']:
            if term=='没有滞回':self.assertIn('不声称理想单阈值图具有该功能',text)
            else:self.assertIn(term,text)
    def test_known_old_new_guide_states_are_idempotent_without_mutating_inputs(self):
        g=load('scienceGuides.js');saved=deepcopy(g);old=S.project_guides(g,False);self.assertEqual(S.project_guides(g,True,load('physics.js')),g);self.assertEqual(S.project_guides(old,True,load('physics.js')),g);self.assertEqual(S.project_guides(old,False),old);self.assertEqual(g,saved)
    def test_unknown_partial_or_unrelated_guide_states_fail_atomically(self):
        for mode in ['new-body','old-body','source','meta','record','missing']:
            d=load('scienceGuides.js')
            if mode=='new-body':d['guides'][S.KID]['examples'][0]['answer']+=' drift'
            elif mode=='old-body':d['guides']['PHY-MECH-0004']['examples'][0]['answer']+=' drift'
            elif mode=='source':d['sources'][-1]['scope']+=' drift'
            elif mode=='meta':d['meta']['native_diagrams']=99
            elif mode=='record':d.pop(S.KEY)
            else:d['guides'].pop(S.KID)
            before=deepcopy(d)
            with self.assertRaises(ValueError,msg=mode):S.project_guides(d,False)
            self.assertEqual(d,before)
    def test_original_target_and_unknown_model_changes_are_rejected_before_update(self):
        for mode in ['card','question','lesson','visual','reference']:
            p=load('physics.js');g=deepcopy(S.D['guide'])
            if mode=='card':next(c for c in p['cards'] if c['id']==S.KID)['what']+=' drift'
            elif mode=='question':p['questions'][S.KID+'-check']['answer']+=' drift'
            elif mode=='lesson':next(l for l in p['lessons'] if l['id']==S.KID)['minutes']=999
            elif mode=='visual':g['diagram']['visual']['threshold_volts']=2
            else:g['review_question_ids']=[S.KID+'-check']
            before=deepcopy((g,p))
            with self.assertRaises(ValueError):S.validate(g,p)
            self.assertEqual((g,p),before)
    def test_renderer_is_exactly_one_validated_function_and_dispatch_addition(self):
        p='js/ui/teaching-diagrams.js';raw=english_plan_baseline_bytes(p,(ROOT/p).read_bytes());before=baseline_runtime_bytes(p,raw);self.assertEqual(hashlib.sha256(before).hexdigest(),S.B['renderer_before_sha256']);self.assertEqual(baseline_runtime_bytes(p,before),before)
        for bad in [raw+b'\n// unexpected change',raw.replace(b"'weak'",b"'changed'",1),raw.replace(b'return sensorDividerControl(v)',b'return null',1)]:
            with self.assertRaises(ValueError):baseline_runtime_bytes(p,bad)
        for file,h in S.B['unchanged_files'].items():self.assertEqual(hashlib.sha256(before_units_ui(file,baseline_english_bytes(file,english_plan_baseline_bytes(file,(ROOT/file).read_bytes())))).hexdigest(),h,file)
    def test_physics_and_teaching_builds_reproduce_identical_outputs(self):
        files=['js/data/physics.js','js/data/scienceGuides.js','js/data/teachingGuides.js','docs/recovery/teaching-build.json'];before={p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files}
        for _ in range(2):
            for cmd in [['tools/build_physics.py'],['tools/build_teaching_guides.py']]:
                r=subprocess.run([sys.executable,'-B']+cmd,cwd=ROOT,capture_output=True,text=True);self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(before,{p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files})
    def test_all_sixteen_preview_states_match_saved_svg_checksums_and_model(self):
        folder=ROOT/'docs/reviews/physics-sensor-control-20261002/visual-qa';qa=json.loads((folder/'qa.json').read_text());states=json.loads((folder/'states.json').read_text());self.assertEqual(len(states),16);self.assertEqual(qa['rendered_states'],16)
        for state in states:
            file=folder/(state['name']+'.svg');self.assertEqual(hashlib.sha256(file.read_bytes()).hexdigest(),qa['source_svg_hashes'][file.name]);loaded='-loaded-' in state['name'];strong='-strong-' in state['name'];expected=2 if loaded and strong else 2.4 if loaded else 3 if strong else 4;self.assertAlmostEqual(state['output'],expected,places=12);self.assertEqual(state['indicator'],'on' if expected>=3.5 else 'off')
if __name__=='__main__':unittest.main(verbosity=2)
