"""Recovery tests: new results only, never aliases for the lost 517-group suite."""
import copy
import importlib.util
import json
import re
import unittest
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
BASE=ROOT.parent/'gaokao-upstream-baseline'
def module(name):
    spec=importlib.util.spec_from_file_location(name,ROOT/'tools/content'/f'{name}.py')
    out=importlib.util.module_from_spec(spec);spec.loader.exec_module(out);return out
CHEM=module('chemistry_example_clarifications')
BIO=module('biology_answer_clarifications')
MICRO=module('biology_microscope_clarifications')
REF=module('reference_model_clarifications')
MATH=module('math_question_clarifications')
AUDIT=module('science_audit_clarifications')
BOUNDARY=module('science_boundary_corrections')
SCIENCE=module('science_corrections')
def data(subject,root=ROOT):
    text=(root/'js/data'/f'{subject}.js').read_text()
    obj=json.loads(re.split(r'window\.\w+\s*=\s*',text,maxsplit=1)[1].strip().rstrip(';'))
    if root==ROOT and subject=='physics':
        from physics_spring_scope import baseline_physics
        obj=baseline_physics(obj)
    if root==ROOT and subject=='chemistry':
        from nucleic_scope import baseline_chemistry
        obj=baseline_chemistry(obj)
    return obj
def original_chem():
    return json.loads((BASE/'packages/高考化学核心知识库.json').read_text())

class RecoverySourceTests(unittest.TestCase):
    def test_source_packages_and_all_ids_preserved(self):
        for path in ['packages/高考数学核心知识库_工程包.zip','packages/高考化学核心知识库.json','packages/福建高考生物核心知识库.json']:
            self.assertEqual((ROOT/path).read_bytes(),(BASE/path).read_bytes())
        for sid,count in [('math',810),('chemistry',384),('biology',336),('physics',392)]:
            old,new=data(sid,BASE),data(sid)
            self.assertEqual(list(old['questions']),list(new['questions']))
            self.assertEqual(len(new['questions']),count)
            self.assertEqual(old['order'],new['order'])
            self.assertEqual([c['id'] for c in old['cards']],[c['id'] for c in new['cards']])
    def test_eight_chemical_models_reach_questions_without_answer_drift(self):
        old,new=data('chemistry',BASE),data('chemistry')
        changed_answers={'CHEM-ELEM-0025-APPLY-2','CHEM-BASE-0002-APPLY-1','CHEM-PRIN-0032-APPLY-1'}
        self.assertEqual({k:q['answer'] for k,q in old['questions'].items() if k not in changed_answers},{k:q['answer'] for k,q in new['questions'].items() if k not in changed_answers})
        cards={c['id']:c for c in new['cards']}
        changed={k for k in new['questions'] if new['questions'][k]['prompt']!=old['questions'][k]['prompt']}
        self.assertEqual(changed,{s['question_id'] for s in CHEM.CLARIFICATIONS}|{'CHEM-PRIN-0032-APPLY-1'})
        for s in CHEM.CLARIFICATIONS:
            q=new['questions'][s['question_id']];e=cards[s['knowledge_id']]['examples'][s['example_index']]
            self.assertEqual(q['prompt'],CHEM.clean(e['zh']))
            self.assertEqual(q['content_revision']['previous_prompt'],old['questions'][q['id']]['prompt'])
            self.assertFalse(q['content_revision']['answers_changed'])
        for qid,q in new['questions'].items():
            if q['context']!=old['questions'][qid]['context']:
                if qid=='CHEM-PRIN-0032-APPLY-2':
                    revision=next(r for r in q['model_condition_revisions'] if r['id']=='PRIN-FIX-001')
                    self.assertEqual(revision['previous_fields']['context'],old['questions'][qid]['context'])
                    self.assertFalse(revision['numerical_answers_changed'])
                else:
                    self.assertEqual(q['content_revision']['previous_context'],old['questions'][qid]['context'])
    def test_late_unrecognized_chemistry_target_is_atomic(self):
        cards=original_chem()
        kid=CHEM.CLARIFICATIONS[-1]['knowledge_id']
        next(c for c in cards if c['id']==kid)['examples'][1]['analysis']='Unrecognized changed answer'
        snapshot=copy.deepcopy(cards)
        with self.assertRaises(ValueError):CHEM.apply_chemistry_example_clarifications('chemistry',cards)
        self.assertEqual(cards,snapshot)
    def test_chemistry_idempotency_and_no_invented_revision(self):
        cards=original_chem();CHEM.apply_chemistry_example_clarifications('chemistry',cards);once=copy.deepcopy(cards)
        again=CHEM.apply_chemistry_example_clarifications('chemistry',cards)
        self.assertEqual(cards,once);self.assertTrue(all(not row['applied'] for row in again))
        already=original_chem()
        for s in CHEM.CLARIFICATIONS:
            next(c for c in already if c['id']==s['knowledge_id'])['examples'][s['example_index']]['zh']=s['source_prompt']
        CHEM.apply_chemistry_example_clarifications('chemistry',already)
        self.assertTrue(all('content_revision' not in e for c in already for e in c['examples']))
    def test_biology_only_authorized_fields_change_with_exact_prior_answers(self):
        old,new=data('biology',BASE),data('biology')
        changed={k for k in old['questions'] if old['questions'][k]!=new['questions'][k]}
        self.assertEqual(changed,{'Q-BIO-TECH-0016-T01','Q-BIO-TECH-0024-T01','Q-BIO-ECO-0003-T01','Q-BIO-EXPT-0001-T01','BIO-EXPT-0001-APPLY','BIO-HOME-0014-APPLY','BIO-HOME-0026-APPLY','BIO-CELL-0011-APPLY','BIO-CELL-0016-APPLY','BIO-CELL-0019-APPLY','BIO-CELL-0025-APPLY','Q-BIO-CELL-0029-T01','BIO-CELL-0030-APPLY'})
        cards={c['id']:c for c in new['cards']}
        for s in BIO.CLARIFICATIONS:
            q=new['questions'][s['question_id']]
            self.assertEqual(q['prompt'],old['questions'][q['id']]['prompt'])
            self.assertEqual(q['answer_revision']['previous_answer'],old['questions'][q['id']]['answer'])
            self.assertEqual(cards[s['knowledge_id']]['testItems'][1],'判分依据：'+q['answer'])
            self.assertFalse(q['answer_revision']['judgment_changed'])
    def test_biology_late_conflict_is_atomic_and_idempotent(self):
        d=data('biology',BASE);last=BIO.CLARIFICATIONS[-1]['question_id']
        d['questions'][last]['answer_revision']={'unknown':'provenance'};snapshot=copy.deepcopy(d)
        with self.assertRaises(ValueError):BIO.apply_biology_answer_clarifications('biology',d['cards'],d['questions'])
        self.assertEqual(d,snapshot)
        d=data('biology');snapshot=copy.deepcopy(d)
        out=BIO.apply_biology_answer_clarifications('biology',d['cards'],d['questions'])
        self.assertEqual(d,snapshot);self.assertTrue(all(not row['applied'] for row in out))
    def test_storage_and_autosave_implementations_unchanged(self):
        # Subject lifecycle and paused-task filtering have their own behavior/history regressions.
        from speech_output_scope import baseline_runtime_bytes as before_output
        for path in ['js/core/storage_db.js','js/core/store.js','js/core/papers.js','desktop_launcher.py','tools/migrate_browser_data.py']:
            self.assertEqual(before_output(path,(ROOT/path).read_bytes()),(BASE/path).read_bytes())
        for sid in ['math','chemistry','biology']:
            old,new=data(sid,BASE),data(sid)
            self.assertEqual([l['question_ids'] for l in old['lessons']],[l['question_ids'] for l in new['lessons']])

    def test_microscope_conditions_reach_example_check_and_inherited_context(self):
        d=data('biology',BASE);before=copy.deepcopy(d)
        MICRO.apply_biology_microscope_clarifications('biology',d['cards'],d['questions'])
        self.assertEqual({k:q['answer'] for k,q in before['questions'].items()},{k:q['answer'] for k,q in d['questions'].items()})
        c=next(c for c in d['cards'] if c['id']=='BIO-EXPT-0001')
        for text in [c['rules'][1],c['examples'][0]['zh'],d['questions']['Q-BIO-EXPT-0001-T01']['prompt'],d['questions']['BIO-EXPT-0001-APPLY']['context']]:
            self.assertIn('同一目镜',text);self.assertIn('视场条件',text);self.assertIn('仅更换物镜',text)
        self.assertEqual(d['questions']['BIO-EXPT-0001-APPLY']['prompt'],before['questions']['BIO-EXPT-0001-APPLY']['prompt'])
        self.assertEqual(d['questions']['BIO-EXPT-0001-APPLY']['content_revision']['previous_context'],before['questions']['BIO-EXPT-0001-APPLY']['context'])
        self.assertEqual(160*(100/400)**2,10)
        self.assertEqual(1*(200/400),0.5);self.assertEqual((200/400)**2,0.25)

    def test_microscope_repeat_and_late_conflict_do_not_rewrite_history(self):
        d=data('biology',BASE);MICRO.apply_biology_microscope_clarifications('biology',d['cards'],d['questions']);snapshot=copy.deepcopy(d)
        self.assertFalse(MICRO.apply_biology_microscope_clarifications('biology',d['cards'],d['questions'])[0]['applied']);self.assertEqual(d,snapshot)
        d=data('biology',BASE);d['questions']['BIO-EXPT-0001-APPLY']['content_revision']={'unexpected':True};snapshot=copy.deepcopy(d)
        with self.assertRaises(ValueError):MICRO.apply_biology_microscope_clarifications('biology',d['cards'],d['questions'])
        self.assertEqual(d,snapshot)

    def test_new_reference_models_preserve_unrelated_data_and_old_answers(self):
        for spec in REF.SPECS:
            sid=spec['subject'];d=data(sid,BASE);before=copy.deepcopy(d);qid=spec['question_id']
            REF.apply_reference_model_clarifications(sid,d['cards'],d['questions'])
            self.assertEqual({k for k in d['questions'] if d['questions'][k]!=before['questions'][k]},{qid})
            self.assertEqual(d['questions'][qid]['answer_revision']['previous_answer'],before['questions'][qid]['answer'])
            self.assertEqual(d['questions'][qid]['prompt'],before['questions'][qid]['prompt']);self.assertEqual(d['questions'][qid]['context'],before['questions'][qid]['context'])
            snapshot=copy.deepcopy(d);REF.apply_reference_model_clarifications(sid,d['cards'],d['questions']);self.assertEqual(d,snapshot)
            d=data(sid,BASE);d['questions'][qid]['answer']='Unrecognized';snapshot=copy.deepcopy(d)
            with self.assertRaises(ValueError):REF.apply_reference_model_clarifications(sid,d['cards'],d['questions'])
            self.assertEqual(d,snapshot)

    def test_integrated_reference_answers_are_built_from_corrected_sources(self):
        for spec in REF.SPECS:
            d=data(spec['subject']);q=d['questions'][spec['question_id']];c=next(c for c in d['cards'] if c['id']==spec['knowledge_id'])
            self.assertEqual(q['answer'],spec['answer']);self.assertEqual(q['answer_revision']['previous_answer'],spec['previous_answer'])
            value=c[spec['location']][spec['index']]
            self.assertEqual(value['analysis'] if isinstance(value,dict) else value,spec['prefix']+q['answer'])

    def test_eight_math_prompts_preserve_all_810_reference_answers(self):
        old,new=data('math',BASE),data('math')
        self.assertEqual({k:q['answer'] for k,q in old['questions'].items()},{k:q['answer'] for k,q in new['questions'].items()})
        expected={'Q-MATH-FUNC-0011-TE-01','Q-MATH-FUNC-0018-TR-03','Q-MATH-GEO-0016-TR-03','Q-MATH-PROB-0004-TR-03','Q-MATH-PROB-0014-TR-02','Q-MATH-VEC-0005-TE-01','Q-MATH-AG-0006-TR-02','Q-MATH-AG-0009-TR-03'}
        self.assertEqual({k for k,q in new['questions'].items() if q!=old['questions'][k]},expected)
        for qid in expected:
            self.assertEqual(new['questions'][qid]['content_revision']['previous_prompt'],old['questions'][qid]['prompt'])
            self.assertFalse(new['questions'][qid]['content_revision']['answers_changed'])

    def test_math_late_target_conflict_and_idempotency(self):
        old=data('math',BASE);old['questions']['Q-MATH-AG-0009-TR-03']['answer']='Unknown';snapshot=copy.deepcopy(old)
        with self.assertRaises(ValueError):MATH.apply_math_question_clarifications('math',old['questions'])
        self.assertEqual(old,snapshot)
        current=data('math');snapshot=copy.deepcopy(current)
        self.assertTrue(all(not x['applied'] for x in MATH.apply_math_question_clarifications('math',current['questions'])))
        self.assertEqual(current,snapshot)

    def test_reclarified_math_model_calculations(self):
        from fractions import Fraction as F
        self.assertEqual(3*(-2)+6,0)
        self.assertFalse(0<=F(-1,2)<=1)
        conditioned=[(a,b) for a in range(1,7) for b in range(1,7) if a+b==4]
        self.assertEqual(F(sum(a==1 for a,b in conditioned),len(conditioned)),F(1,3))
        self.assertEqual(F(2,3)**2,F(4,9))
        scale=F(2*1+0*1,1*1+1*1);self.assertEqual((scale,scale),(1,1))
        self.assertGreater(6**2,25);self.assertEqual(F(10,2),5)

    def test_base_home_clarifications_keep_source_and_practice_in_sync(self):
        for spec in AUDIT.SPECS:
            d=data(spec['subject']);old=data(spec['subject'],BASE);c=next(c for c in d['cards'] if c['id']==spec['knowledge_id'])
            if spec['kind']=='rule':
                self.assertEqual(c['rules'][spec['index']],spec['value']);self.assertEqual(c['rule_revision']['previous_rule'],spec['previous_value'])
                for qid,q in old['questions'].items():
                    if q['knowledge_id']==spec['knowledge_id']:self.assertEqual(q,d['questions'][qid])
            else:
                e=c['examples'][spec['index']];q=d['questions'][spec['question_id']]
                if spec['kind']=='answer':
                    self.assertEqual(e['analysis'],q['answer']);self.assertEqual(q['answer'],spec['value'])
                    self.assertEqual(e['answer_revision'],q['answer_revision']);self.assertEqual(q['answer_revision']['previous_answer'],old['questions'][q['id']]['answer'])
                else:
                    self.assertEqual(q['context'],'同课基础情境：'+e['zh'])
                    self.assertEqual(q['content_revision']['previous_context'],old['questions'][q['id']]['context'])
                    self.assertEqual(q['answer'],old['questions'][q['id']]['answer']);self.assertEqual(q['prompt'],old['questions'][q['id']]['prompt'])

    def test_base_home_late_conflicts_are_atomic_and_valid_repeats_unchanged(self):
        for sid in ['chemistry','biology']:
            d=data(sid,BASE);last=[s for s in AUDIT.SPECS if s['subject']==sid][-1]
            c=next(c for c in d['cards'] if c['id']==last['knowledge_id'])
            if last['kind']=='rule':c['rules'][last['index']]='Unknown source rule'
            else:c['examples'][last['index']]['analysis']='Unknown source answer'
            snapshot=copy.deepcopy(d)
            with self.assertRaises(ValueError):AUDIT.apply_science_audit_clarifications(sid,d['cards'],d['questions'])
            self.assertEqual(d,snapshot)
            d=data(sid);snapshot=copy.deepcopy(d)
            self.assertTrue(all(not x['applied'] for x in AUDIT.apply_science_audit_clarifications(sid,d['cards'],d['questions'])))
            self.assertEqual(d,snapshot)

    def test_recovered_boundary_fields_and_provenance_reach_generated_cards(self):
        for spec in BOUNDARY.CORRECTIONS:
            d=data(spec['subject']);card=next(c for c in d['cards'] if c['id']==spec['card_id'])
            value=card[spec['key']] if spec['index'] is None else card[spec['key']][spec['index']]
            self.assertEqual(value,spec['corrected_value'])
            record=next(x for x in d['boundary_corrections'] if x['id']==spec['id'])
            self.assertEqual(record['original_value'],spec['original_value']);self.assertFalse(record['human_reviewed'])
        d=data('chemistry');card=next(c for c in d['cards'] if c['id']=='CHEM-PRIN-0016')
        self.assertEqual(card['pitfalls'][0],SCIENCE.CORRECTED_PITFALL)
        self.assertEqual(d['source_corrections'][0]['original_value'],SCIENCE.ORIGINAL_PITFALL)

    def test_boundary_late_mismatch_rejects_every_physics_field_atomically(self):
        d=data('physics',BASE);last=BOUNDARY.CORRECTIONS[-1]
        next(c for c in d['cards'] if c['id']==last['card_id'])['formula']='Unknown customized formula';snapshot=copy.deepcopy(d)
        with self.assertRaises(ValueError):BOUNDARY.apply_science_boundary_corrections('physics',d['cards'])
        self.assertEqual(d,snapshot)
        for sid in ['physics','biology']:
            d=data(sid);snapshot=copy.deepcopy(d);result=BOUNDARY.apply_science_boundary_corrections(sid,d['cards'])
            self.assertTrue(all(not x['applied'] for x in result));self.assertEqual(d,snapshot)

    def test_physics_raw_bytes_are_original_git_blob_not_silently_reformatted(self):
        rel='tools/new_subject_kit/高考物理知识库.json'
        self.assertEqual((ROOT/rel).read_bytes(),(BASE/rel).read_bytes())

if __name__=='__main__':
    unittest.main(verbosity=2)
