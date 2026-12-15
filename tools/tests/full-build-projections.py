"""Exercise the real full builder with frozen historical audio metadata only.

No audio/PDF asset validation is implied. All builder writes are captured in
memory and all subprocess entry points are forbidden during main().
"""
from contextlib import redirect_stdout
from copy import deepcopy
from io import StringIO
from pathlib import Path
from unittest.mock import patch
import hashlib, json, re, sys, unittest
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
import build_course_content as C

def load(path):
    return json.loads(re.split(r'window\.\w+\s*=\s*', (ROOT/path).read_text(), maxsplit=1)[1].strip().rstrip(';'))

class FullBuild(unittest.TestCase):
    def setUp(self):
        self.kb = load('js/data/knowledgeBase.js')
        self.course = load('js/data/courseContent.js')
        self.writes = {}
        self.audio_calls = []

    def run_full(self):
        def historical_audio(material, force=False):
            original = self.course['materials'][material['id']]
            self.assertEqual(material['transcript'], original['transcript'])
            self.assertEqual(material['audio'], original['audio'])
            self.audio_calls.append((material['id'], force))
            return deepcopy(original['audio_meta'])
        def capture(path, text, *args, **kwargs):
            self.assertTrue(path.is_relative_to(ROOT))
            self.assertNotIn(path, self.writes)
            self.writes[path] = text
            return len(text)
        def forbidden(*args, **kwargs):
            raise AssertionError('External command attempted during controlled full build')
        with patch.object(sys, 'argv', ['build_course_content.py']), \
             patch.object(C, 'generate_audio', historical_audio), \
             patch.object(C.subprocess, 'run', forbidden), \
             patch.object(C.subprocess, 'check_output', forbidden), \
             patch.object(C.subprocess, 'Popen', forbidden), \
             patch.object(Path, 'write_text', capture), \
             patch.object(Path, 'mkdir'), redirect_stdout(StringIO()):
            C.main()

    def output(self, path):
        text = self.writes[ROOT/path]
        return json.loads(re.split(r'window\.\w+\s*=\s*', text, maxsplit=1)[1].strip().rstrip(';'))

    def test_real_full_main_retains_complete_current_objects(self):
        self.run_full()
        self.assertEqual(self.output('js/data/knowledgeBase.js'), self.kb)
        self.assertEqual(self.output('js/data/courseContent.js'), self.course)
        self.assertEqual(len(self.audio_calls), 40)
        self.assertTrue(all(force is False for _,force in self.audio_calls))


    def test_all_integrated_layers_and_question_versions_are_retained(self):
        self.run_full()
        kb = self.output('js/data/knowledgeBase.js')
        course = self.output('js/data/courseContent.js')
        for path in sorted((ROOT/'tools/content').glob('*_revision.json')):
            spec = json.loads(path.read_text())
            kid = spec.get('knowledge_id')
            if not kid or kid not in {x['id'] for x in course['lessons']}:
                continue
            self.assertEqual(next(x for x in kb['entries'] if x['id']==kid), next(x for x in self.kb['entries'] if x['id']==kid), path.name)
            self.assertEqual(next(x for x in course['lessons'] if x['id']==kid), next(x for x in self.course['lessons'] if x['id']==kid), path.name)
        for key in ['questions', 'materials', 'day_bindings', 'meta', 'sources']:
            self.assertEqual(course[key], self.course[key], key)
        for qid in ['CX-WRITE-0015-01','CX-WRITE-0016-01','CX-WRITE-0017-01','CX-WRITE-0019-01','CX-STRAT-0003-01','CX-COMP-0001-01']:
            self.assertEqual(course['questions'][qid]['version'], '1')
        self.assertEqual(len(course['questions']),520)
        self.assertEqual(len(course['lessons']),244)
        self.assertEqual(json.loads(self.writes[ROOT/'docs/content/content_manifest.json']), course['meta'])
        self.assertEqual(set(str(p.relative_to(ROOT)) for p in self.writes), {
            'js/data/knowledgeBase.js','js/data/courseContent.js',
            'docs/content/content_manifest.json','docs/content/课程目录.md','docs/content/原创材料与答案.md'})

    def test_full_build_is_repeatable_and_does_not_mutate_sources(self):
        before = deepcopy(C.strategy.QUESTIONS)
        self.run_full()
        first = deepcopy(self.writes)
        self.writes = {}; self.audio_calls = []
        self.run_full()
        self.assertEqual(first, self.writes)
        self.assertEqual(C.strategy.QUESTIONS, before)

    def test_exact_reviewed_reading_source_is_required(self):
        from content import reading_sentence_depth as R
        for mode in ['unknown_version','partial','unrelated_field','old_version','missing']:
            with self.subTest(mode=mode):
                questions = deepcopy(C.strategy.QUESTIONS)
                q = next(x for x in questions if x['id']==R.QID)
                if mode=='unknown_version': q['version']='unknown'
                elif mode=='partial': q.pop(R.KEY)
                elif mode=='unrelated_field': q['prompt']+=' drift'
                elif mode=='old_version': q.clear(); q.update(deepcopy(R.B['question_before']))
                else: questions.remove(q)
                self.writes={};self.audio_calls=[]
                with patch.object(C.strategy, 'QUESTIONS', questions), self.assertRaises((ValueError,AssertionError)):
                    self.run_full()
                self.assertEqual(self.writes,{})

    def test_real_final_inversion_projection_failure_leaves_zero_outputs(self):
        from content import writing_inversion as P
        bad = deepcopy(P.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(P.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'inversion lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_full_outputs_preserve_complete_frozen_pre_inversion_objects(self):
        from content import writing_inversion as P
        from writing_inversion_scope import project
        from content import writing_emphasis as E
        from writing_emphasis_scope import project as before_emphasis
        self.run_full()
        for kind,path in [('kb','js/data/knowledgeBase.js'),('course','js/data/courseContent.js')]:
            current=self.output(path);old=project(current,kind)
            self.assertEqual(P.canonical(old),P.B['sha256'][kind])
            inversion=getattr(P,'project_'+kind)(old,True)
            self.assertEqual(inversion,before_emphasis(current,kind))
            from writing_passive_scope import project as before_passive
            from content import writing_passive as V
            emphasis=getattr(E,'project_'+kind)(inversion,True)
            self.assertEqual(emphasis,before_passive(current,kind))
            from content import writing_transitions as T
            from writing_transitions_scope import project as before_transitions
            passive=getattr(V,'project_'+kind)(emphasis,True)
            self.assertEqual(passive,before_transitions(current,kind))
            from writing_opening_closing_scope import project as before_opening_closing
            from content import writing_opening_closing as O
            transitions=getattr(T,'project_'+kind)(passive,True)
            self.assertEqual(transitions,before_opening_closing(current,kind))
            from writing_emotion_scope import project as before_emotion
            from content import writing_emotion as M
            opening_closing=getattr(O,'project_'+kind)(transitions,True)
            self.assertEqual(opening_closing,before_emotion(current,kind))
            from writing_format_scope import project as before_format
            from content import writing_format as F
            emotion=getattr(M,'project_'+kind)(opening_closing,True)
            self.assertEqual(emotion,before_format(current,kind))
            from writing_pitfalls_scope import project as before_pitfalls
            from content import writing_pitfalls as T
            formatted=getattr(F,'project_'+kind)(emotion,True)
            self.assertEqual(formatted,before_pitfalls(current,kind))
            from writing_suggestion_scope import project as before_suggestion
            from content import writing_suggestion as S
            pitfalls=getattr(T,'project_'+kind)(formatted,True)
            self.assertEqual(pitfalls,before_suggestion(current,kind))
            from writing_material_bank_scope import project as before_material_bank
            from content import writing_material_bank as B
            suggestion=getattr(S,'project_'+kind)(pitfalls,True)
            self.assertEqual(suggestion,before_material_bank(current,kind))
            material_bank=getattr(B,'project_'+kind)(suggestion,True)
            from writing_progression_scope import project as before_progression
            from content import writing_progression as G
            self.assertEqual(material_bank,before_progression(current,kind))
            progression=getattr(G,'project_'+kind)(material_bank,True)
            from strategy_time_scope import project as before_time
            from content import strategy_time as Z
            self.assertEqual(progression,before_time(current,kind))
            time=getattr(Z,'project_'+kind)(progression,True)
            from strategy_order_scope import project as before_order
            from content import strategy_order as Q
            self.assertEqual(time,before_order(current,kind))
            order=getattr(Q,'project_'+kind)(time,True)
            from strategy_sheet_scope import project as before_sheet
            from content import strategy_sheet as H
            self.assertEqual(order,before_sheet(current,kind))
            self.assertEqual(H.canonical(order),H.B['sha256'][kind])
            sheet=getattr(H,'project_'+kind)(order,True)
            from strategy_score_scope import project as before_score
            from content import strategy_score as J
            self.assertEqual(sheet,before_score(current,kind))
            score=getattr(J,'project_'+kind)(sheet,True)
            from strategy_schedule_scope import project as before_schedule
            from content import strategy_schedule as S
            self.assertEqual(score,before_schedule(current,kind))
            schedule=getattr(S,'project_'+kind)(score,True)
            from strategy_preexam_scope import project as before_preexam
            from content import strategy_preexam as N
            self.assertEqual(schedule,before_preexam(current,kind))
            preexam=getattr(N,'project_'+kind)(schedule,True)
            from comp_timed_scope import project as before_timed
            from content import comp_timed as T
            from comp_full_paper_scope import project as before_full_paper
            from content import comp_full_paper as F
            timed=before_full_paper(current,kind)
            self.assertEqual(preexam,before_timed(timed,kind))
            self.assertEqual(getattr(T,'project_'+kind)(preexam,True),timed)
            full_paper=getattr(F,'project_'+kind)(timed,True)
            from comp_real_paper_scope import project as before_real_paper
            from content import comp_real_paper as R
            from comp_milestones_scope import project as before_milestones
            from content import comp_milestones as M
            self.assertEqual(full_paper,before_real_paper(current,kind))
            real_paper=getattr(R,'project_'+kind)(full_paper,True)
            self.assertEqual(real_paper,before_milestones(current,kind))
            self.assertEqual(getattr(M,'project_'+kind)(real_paper,True),current)
        self.assertEqual(self.output('js/data/courseContent.js')['questions'],P.B['questions'])

    def test_real_final_transitions_projection_failure_leaves_zero_outputs(self):
        from content import writing_transitions as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'transitions lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_format_projection_failure_leaves_zero_outputs(self):
        from content import writing_format as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'format lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_pitfalls_projection_failure_leaves_zero_outputs(self):
        from content import writing_pitfalls as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'pitfalls lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_suggestion_projection_failure_leaves_zero_outputs(self):
        from content import writing_suggestion as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'suggestion lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_material_bank_projection_failure_leaves_zero_outputs(self):
        from content import writing_material_bank as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'material-bank lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})
    def test_real_final_strategy_time_projection_failure_leaves_zero_outputs(self):
        from content import strategy_time as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'time lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_strategy_order_projection_failure_leaves_zero_outputs(self):
        from content import strategy_order as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'order lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_strategy_sheet_projection_failure_leaves_zero_outputs(self):
        from content import strategy_sheet as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'sheet lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_strategy_score_projection_failure_leaves_zero_outputs(self):
        from content import strategy_score as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'score lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_strategy_schedule_projection_failure_leaves_zero_outputs(self):
        from content import strategy_schedule as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'schedule lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_strategy_preexam_projection_failure_leaves_zero_outputs(self):
        from content import strategy_preexam as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'preexam lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_comp_timed_projection_failure_leaves_zero_outputs(self):
        from content import comp_timed as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'comp-timed lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_comp_full_paper_projection_failure_leaves_zero_outputs(self):
        from content import comp_full_paper as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'comp-full-paper lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_progression_projection_failure_leaves_zero_outputs(self):
        from content import writing_progression as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'progression lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_emotion_projection_failure_leaves_zero_outputs(self):
        from content import writing_emotion as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'emotion lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_opening_closing_projection_failure_leaves_zero_outputs(self):
        from content import writing_opening_closing as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'opening-closing lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_passive_projection_failure_leaves_zero_outputs(self):
        from content import writing_passive as V
        bad = deepcopy(V.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(V.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'passive lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_emphasis_projection_failure_leaves_zero_outputs(self):
        from content import writing_emphasis as E
        bad = deepcopy(E.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(E.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'emphasis lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_final_noun_projection_failure_leaves_zero_outputs(self):
        from content import writing_noun_clauses as N
        bad = deepcopy(N.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(N.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'noun-clauses lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_full_outputs_preserve_complete_frozen_pre_noun_objects(self):
        from content import writing_noun_clauses as N
        from writing_noun_clauses_scope import project
        self.run_full()
        # The independent frozen hashes cover the entire old objects, not a
        # hand-picked subset of lesson fields or new counts.
        for kind,path in [('kb','js/data/knowledgeBase.js'),('course','js/data/courseContent.js')]:
            from writing_inversion_scope import project as before_inversion
            current=before_inversion(self.output(path),kind);old=project(current,kind)
            self.assertEqual(N.canonical(old),N.B['sha256'][kind])
            self.assertEqual(getattr(N,'project_'+kind)(old,True),current)
        course=self.output('js/data/courseContent.js')
        self.assertEqual(course['questions'],N.B['questions'])
        self.assertEqual(course['questions']['CX-WRITE-0017-01'],N.B['questions']['CX-WRITE-0017-01'])

    def test_real_final_adverbial_projection_failure_leaves_zero_outputs(self):
        from content import writing_adverbial_clauses as A
        bad = deepcopy(A.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(A.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'adverbial-clauses lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_real_relative_projection_failure_leaves_zero_outputs(self):
        from content import writing_relative_clauses as R
        bad = deepcopy(R.B['course_before']);bad['what']+=' injected unknown lesson'
        with patch.dict(R.B, {'course_before':bad}), self.assertRaisesRegex(ValueError,'relative-clauses lesson/source'):
            self.run_full()
        self.assertEqual(len(self.audio_calls),40)
        self.assertEqual(self.writes,{})

    def test_unrelated_source_question_drift_is_not_normalized_away(self):
        questions=deepcopy(C.grammar.QUESTIONS)
        questions[0]['explain']+=' unrelated drift'
        with patch.object(C.grammar,'QUESTIONS',questions), self.assertRaises(ValueError):
            self.run_full()
        self.assertEqual(self.writes,{})

    def test_failing_audio_fixture_does_not_partially_write_kb(self):
        materials=deepcopy(C.listening.MATERIALS)
        materials[-1]['transcript']+=' unreviewed'
        with patch.object(C.listening,'MATERIALS',materials), self.assertRaises(AssertionError):
            self.run_full()
        self.assertEqual(self.writes,{})

    def test_narrow_refresh_preserves_current_outputs_without_audio(self):
        for flag in ['--refresh-adverbial-clauses-only','--refresh-noun-clauses-only','--refresh-inversion-only','--refresh-emphasis-only','--refresh-passive-only','--refresh-transitions-only','--refresh-opening-closing-only','--refresh-emotion-only','--refresh-format-only','--refresh-pitfalls-only','--refresh-suggestion-only','--refresh-material-bank-only','--refresh-progression-only','--refresh-strategy-time-only','--refresh-strategy-order-only','--refresh-strategy-sheet-only','--refresh-strategy-score-only','--refresh-strategy-schedule-only','--refresh-strategy-preexam-only','--refresh-comp-timed-only','--refresh-comp-full-paper-only','--refresh-comp-real-paper-only','--refresh-comp-milestones-only']:
            with self.subTest(flag=flag):
                self.writes={}
                def capture(path,text,*args,**kwargs):
                    self.assertNotIn(path,self.writes)
                    self.writes[path]=text
                    return len(text)
                def forbidden(*args,**kwargs):raise AssertionError('Narrow refresh attempted audio or external command')
                with patch.object(sys,'argv',['build_course_content.py',flag]), \
                     patch.object(C,'generate_audio',forbidden), \
                     patch.object(C.subprocess,'run',forbidden), \
                     patch.object(C.subprocess,'check_output',forbidden), \
                     patch.object(C.subprocess,'Popen',forbidden), \
                     patch.object(Path,'write_text',capture), redirect_stdout(StringIO()):
                    C.main()
                self.assertEqual(self.output('js/data/knowledgeBase.js'),self.kb)
                self.assertEqual(self.output('js/data/courseContent.js'),self.course)
                self.assertEqual(json.loads(self.writes[ROOT/'docs/content/content_manifest.json']),self.course['meta'])
                self.assertEqual(set(str(p.relative_to(ROOT)) for p in self.writes),{
                    'js/data/knowledgeBase.js','js/data/courseContent.js',
                    'docs/content/content_manifest.json','docs/content/课程目录.md'})

    def test_repair_byte_inverse_is_exact_and_idempotent(self):
        from full_build_projections_scope import baseline_source_bytes, source_manifest
        from writing_adverbial_clauses_scope import baseline_source_bytes as before_adverbial, source_manifest as adverbial_manifest
        from writing_noun_clauses_scope import baseline_source_bytes as before_noun
        manifest=source_manifest()
        self.assertEqual(set(manifest['files']),{'tools/build_course_content.py'})
        for path,entry in manifest['files'].items():
            current=(ROOT/path).read_bytes();raw=before_noun(path,current);old=baseline_source_bytes(path,current)
            self.assertEqual(baseline_source_bytes(path,raw),old)
            self.assertEqual(hashlib.sha256(raw).hexdigest(),entry['after_sha256'])
            self.assertEqual(hashlib.sha256(old).hexdigest(),entry['before_sha256'])
            self.assertEqual(baseline_source_bytes(path,old),old)
            self.assertEqual(before_adverbial(path,raw),before_adverbial(path,old))
            self.assertEqual(hashlib.sha256(before_adverbial(path,raw)).hexdigest(),adverbial_manifest()['files'][path]['before_sha256'])

    def test_repair_inverse_rejects_unknown_partial_and_unrelated_bytes(self):
        from full_build_projections_scope import baseline_source_bytes, source_manifest
        from writing_adverbial_clauses_scope import baseline_source_bytes as before_adverbial
        from writing_noun_clauses_scope import baseline_source_bytes as before_noun
        for path,entry in source_manifest()['files'].items():
            current=(ROOT/path).read_bytes();raw=before_noun(path,current);old=baseline_source_bytes(path,current)
            bads=[current+b'\n',current[:-1],b'!'+current[1:],raw+b'\n',raw[:-1],b'!'+raw[1:],old+b'\n']
            lines=raw.decode().splitlines(keepends=True)
            for h in entry['hunks']:
                partial=list(lines);partial[h['after_start']:h['after_end']]=h['before']
                bads.append(''.join(partial).encode())
            for bad in bads:
                for inverse in [baseline_source_bytes,before_adverbial]:
                    with self.assertRaises(ValueError):inverse(path,bad)
        self.assertEqual(baseline_source_bytes('js/core/store.js',b'unknown'),b'unknown')

    def test_repair_manifest_tampering_is_rejected(self):
        from full_build_projections_scope import source_manifest
        path=ROOT/'tools/tests/fixtures/full-build-projections-source-scope.json'
        original=Path.read_bytes
        def changed(p):return original(p)+(b' ' if p==path else b'')
        with patch.object(Path,'read_bytes',changed),self.assertRaisesRegex(ValueError,'manifest drift'):
            source_manifest()

    def test_two_final_layers_fail_before_any_write(self):
        from content import comp_real_paper as R,comp_milestones as M
        for module in [R,M]:
            self.writes={};self.audio_calls=[]
            bad=deepcopy(module.B['course_before']);bad['what']+=' unknown final lesson'
            with patch.dict(module.B,{'course_before':bad}),self.assertRaises(ValueError):
                self.run_full()
            self.assertEqual(self.writes,{})
            self.assertEqual(len(self.audio_calls),40)

if __name__ == '__main__':
    unittest.main(verbosity=2)
