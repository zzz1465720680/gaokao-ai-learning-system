"""Focused contract tests for the five model corrections, against frozen input.
No new review counts, user-history migration, or content certification is implied.
"""
import copy
import hashlib
import importlib.util
import json
import math
import re
import unittest
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PACKET = ROOT / 'docs/review/model-clarifications-next'
BASE = PACKET / 'baseline'
spec = importlib.util.spec_from_file_location('model_condition_clarifications', ROOT / 'tools/content/model_condition_clarifications.py')
M = importlib.util.module_from_spec(spec)
spec.loader.exec_module(M)

def data(sid, root=ROOT):
    text = (root / 'js/data' / (sid + '.js')).read_text()
    obj=json.loads(re.split(r'window\.\w+\s*=\s*', text, maxsplit=1)[1].strip().rstrip(';'))
    if root==ROOT and sid=='physics':
        from physics_spring_scope import baseline_physics
        obj=baseline_physics(obj)
    if root==ROOT and sid=='chemistry':
        from nucleic_scope import baseline_chemistry
        obj=baseline_chemistry(obj)
    if root==ROOT and sid=='math':
        from math_mirror_scope import baseline_math
        obj=baseline_math(obj)
    return obj

def card(d, kid):
    return next(c for c in d['cards'] if c['id'] == kid)

def put(owner, path, value):
    for k in path[:-1]: owner = owner[k]
    owner[path[-1]] = value

def example_payload(c, i):
    return {'example': c['examples'][i], **{k: c[k] for k in ['what','rules','conditions','formula']},
            'preceding_example_prompts': [e['zh'] for e in c['examples'][:i]]}

class ModelConditionTests(unittest.TestCase):
    def test_raw_packages_hashes_unchanged(self):
        hashes = json.loads((PACKET / 'baseline-sha256.json').read_text())
        for path, expected in hashes.items():
            if path.startswith('packages/') or path.startswith('tools/new_subject_kit/'):
                self.assertEqual(hashlib.sha256((ROOT / path).read_bytes()).hexdigest(), expected, path)

    def test_source_late_drift_is_atomic(self):
        d = data('physics', BASE)
        card(d, 'PHY-OPT-0006')['formula'] = 'Changed outside this correction'
        before = copy.deepcopy(d)
        with self.assertRaises(ValueError): M.apply_model_condition_clarifications('physics', d['cards'])
        self.assertEqual(d, before)

    def test_duplicate_and_missing_cards_fail_before_mutation(self):
        for duplicate in [False, True]:
            d = data('physics', BASE)
            c = card(d, 'PHY-OPT-0006')
            if duplicate: d['cards'].append(copy.deepcopy(c))
            else: d['cards'].remove(c)
            before = copy.deepcopy(d)
            with self.assertRaises(ValueError): M.apply_model_condition_clarifications('physics', d['cards'])
            self.assertEqual(d, before)

    def test_unknown_partial_and_unproven_new_wording_is_rejected(self):
        for mode in ['unknown','partial','all_new_without_history','conflicting_history']:
            d = data('physics', BASE); c = card(d, 'PHY-OPT-0006')
            s = next(s for s in M.SPECS if s['id'] == 'OPT-MUST-03')
            if mode == 'unknown': c['rules'][0] = 'Unknown'
            elif mode == 'partial': put(c, s['fields'][0]['path'], s['fields'][0]['after'])
            elif mode == 'all_new_without_history':
                for f in s['fields']: put(c, f['path'], f['after'])
            else: c[M.REVISION_KEY] = [{'id': s['id'], 'version':'foreign'}]
            before = copy.deepcopy(d)
            with self.assertRaises(ValueError): M.apply_model_condition_clarifications('physics', d['cards'])
            self.assertEqual(d, before, mode)

    def test_native_source_history_conflict_is_rejected_atomically(self):
        d=data('math',BASE);card(d,'MATH-LOGIC-0008')['examples'][0]['content_revision']={'old':'history'}
        before=copy.deepcopy(d)
        with self.assertRaises(ValueError):M.apply_model_condition_clarifications('math',d['cards'])
        self.assertEqual(d,before)

    def test_native_question_history_conflict_leaves_source_metadata_untouched(self):
        d=data('chemistry')
        c=card(d,'CHEM-PRIN-0032');c['examples'][0].pop('content_revision');c['examples'][0].pop('answer_revision')
        d['questions']['CHEM-PRIN-0032-APPLY-2']['content_revision']={'old':'history'}
        before=copy.deepcopy(d)
        with self.assertRaises(ValueError):M.carry_model_condition_revisions('chemistry',d['cards'],d['questions'])
        self.assertEqual(d,before)

    def test_unchanged_math_proof_is_guarded(self):
        d = data('math', BASE); card(d,'MATH-LOGIC-0008')['examples'][0]['analysis'] = 'Other proof'
        before = copy.deepcopy(d)
        with self.assertRaises(ValueError): M.apply_model_condition_clarifications('math', d['cards'])
        self.assertEqual(d, before)

    def test_source_and_question_idempotence_preserves_provenance(self):
        for sid in ['math','physics','chemistry']:
            d = data(sid); before = copy.deepcopy(d)
            audit = M.apply_model_condition_clarifications(sid, d['cards'])
            M.carry_model_condition_revisions(sid, d['cards'], d['questions'])
            self.assertTrue(all(not r['applied'] for r in audit))
            self.assertEqual(d, before)
            for r in audit:
                self.assertFalse(r['human_reviewed']); self.assertFalse(r['calculation_error'])
                self.assertEqual(r['independent_review_status'], 'content_reviewed_by_independent_ai')

    def test_source_revision_retains_unrelated_history(self):
        d = data('math', BASE); c = card(d, 'MATH-LOGIC-0008')
        c['answer_revision'] = {'historical':'retained'}
        c[M.REVISION_KEY] = [{'id':'older-unrelated-correction','original':'retained'}]
        M.apply_model_condition_clarifications('math', d['cards'])
        self.assertEqual(c['answer_revision'], {'historical':'retained'})
        self.assertEqual(c[M.REVISION_KEY][0], {'id':'older-unrelated-correction','original':'retained'})

    def test_late_question_mismatch_and_conflicting_history_are_atomic(self):
        for mode in ['context','identity','provenance']:
            d = data('chemistry')
            for q in d['questions'].values(): q.pop(M.REVISION_KEY,None)
            q = d['questions']['CHEM-PRIN-0032-APPLY-2']
            if mode == 'context': q['context'] = 'Old or unrelated source'
            elif mode == 'identity': q['knowledge_id'] = 'wrong'
            else: q[M.REVISION_KEY] = [{'id':'PRIN-FIX-001','version':'foreign'}]
            before = copy.deepcopy(d)
            with self.assertRaises(ValueError): M.carry_model_condition_revisions('chemistry',d['cards'],d['questions'])
            self.assertEqual(d,before)

    def test_generated_question_mirrors_and_previous_fields(self):
        for sid,kid in [('physics','PHY-OPT-0003'),('physics','PHY-OPT-0006')]:
            d=data(sid); c=card(d,kid); q=d['questions'][kid+'-check']
            self.assertEqual(c['testItems'][0], '【闭卷检测题】'+q['prompt'])
            self.assertEqual(c['testItems'][1], '【答案与解析；作答后显示】'+q['answer'])
        d=data('chemistry'); c=card(d,'CHEM-PRIN-0032'); q=d['questions']['CHEM-PRIN-0032-APPLY-1']
        self.assertEqual(c['examples'][0]['zh'],'【原创母题】'+q['prompt'])
        self.assertEqual(c['examples'][0]['analysis'],q['answer'])
        self.assertEqual(d['questions']['CHEM-PRIN-0032-APPLY-2']['context'],'同课基础情境：'+q['prompt'])
        for sid in ['physics','chemistry']:
            before=data(sid,BASE)
            for q in data(sid)['questions'].values():
                for r in q.get(M.REVISION_KEY,[]):
                    self.assertEqual(r['previous_fields'],{k:before['questions'][q['id']][k] for k in ['prompt','answer','context']})

    def test_math_example_reaches_worked_lesson_and_positive_mirror(self):
        d=data('math'); c=card(d,'MATH-LOGIC-0008'); old=card(data('math',BASE),c['id'])
        lesson=next(l for l in d['lessons'] if l['id']==c['id'])
        self.assertIn(r'n\in\mathbb Z',c['examples'][0]['zh'])
        self.assertIn(r'n\in\mathbb Z',c['positives'][0])
        self.assertEqual(c['examples'],lesson['worked_examples'])
        self.assertEqual(c['examples'][0]['analysis'],old['examples'][0]['analysis'])
        self.assertEqual(c['examples'][1],old['examples'][1])
        self.assertNotEqual(example_payload(c,1),example_payload(old,1))

    def test_ids_links_history_fields_and_unrelated_data_preserved(self):
        expected_cards={'math':{'MATH-LOGIC-0008'},'physics':{'PHY-OPT-0003','PHY-OPT-0006'},'chemistry':{'CHEM-PRIN-0032'}}
        expected_questions={'math':set(),'physics':{'PHY-OPT-0003-check','PHY-OPT-0006-check','PHY-OPT-0006-practice'},'chemistry':{'CHEM-PRIN-0032-APPLY-1','CHEM-PRIN-0032-APPLY-2'}}
        for sid in expected_cards:
            old,new=data(sid,BASE),data(sid)
            self.assertEqual(old['order'],new['order']);self.assertEqual(list(old['questions']),list(new['questions']))
            self.assertEqual([c['id'] for c in old['cards']],[c['id'] for c in new['cards']])
            self.assertEqual({c['id'] for c in new['cards'] if c!=card(old,c['id'])},expected_cards[sid])
            self.assertEqual({k for k,q in new['questions'].items() if q!=old['questions'][k]},expected_questions[sid])
            for c in new['cards']:
                if c['id'] not in expected_cards[sid]: continue
                restored=copy.deepcopy(c);restored.pop(M.REVISION_KEY)
                for s in M.SPECS:
                    if s['card_id']==c['id']:
                        for f in s['fields']:
                            put(restored,f['path'],f['before'])
                            if len(f['path'])==3 and f['path'][0]=='examples':
                                restored['examples'][f['path'][1]].pop('content_revision',None)
                                restored['examples'][f['path'][1]].pop('answer_revision',None)
                self.assertEqual(restored,card(old,c['id']))
            for qid in expected_questions[sid]:
                q=copy.deepcopy(new['questions'][qid]);q.pop(M.REVISION_KEY)
                q.pop('content_revision',None);q.pop('answer_revision',None)
                for k in ['prompt','answer','context']:q[k]=old['questions'][qid][k]
                self.assertEqual(q,old['questions'][qid])
            for before,after in zip(old['lessons'],new['lessons']):
                if before['id']=='MATH-LOGIC-0008':
                    after=copy.deepcopy(after);after['worked_examples']=before['worked_examples']
                self.assertEqual(before,after)
        # Separately reviewed CELL edits may coexist; this helper must remain a no-op
        # on their exact current records instead of pinning unrelated output to an old build.
        biology=data('biology');before=copy.deepcopy(biology)
        self.assertEqual(M.apply_model_condition_clarifications('biology',biology['cards']),[])
        M.carry_model_condition_revisions('biology',biology['cards'],biology['questions'])
        self.assertEqual(biology,before)

    def test_optics_context_hash_changes_without_numerical_answer_drift(self):
        old,new=card(data('physics',BASE),'PHY-OPT-0006'),card(data('physics'),'PHY-OPT-0006')
        for key in ['rules','conditions','formula']:self.assertNotEqual(old[key],new[key])
        self.assertEqual(old['examples'],new['examples']);self.assertEqual(old['trainItems'],new['trainItems'])
        self.assertNotEqual(example_payload(old,0),example_payload(new,0))
        c=card(data('chemistry'),'CHEM-PRIN-0032');before=card(data('chemistry',BASE),c['id'])
        self.assertEqual(c['examples'][1],before['examples'][1])
        self.assertNotEqual(example_payload(c,1),example_payload(before,1))

    def test_independent_integer_and_fiber_counterexamples(self):
        self.assertAlmostEqual(math.sqrt(3)**2,3);self.assertFalse(math.sqrt(3).is_integer())
        for n in range(-100,101):
            if n*n%2: self.assertEqual(n%2,1)
        incident=lambda a,b:math.degrees(math.acos(math.sin(math.radians(a))*abs(math.cos(math.radians(b)))))
        self.assertAlmostEqual(incident(30,0),60)
        self.assertLess(incident(40,0),incident(30,0))
        self.assertGreater(incident(40,60),incident(30,0))

    def test_independent_visibility_and_wavelength_calculations(self):
        visibility=lambda a,b:2*math.sqrt(a*b)/(a+b)
        minimum=lambda a,b:(math.sqrt(a)-math.sqrt(b))**2
        self.assertEqual(visibility(1,1),1);self.assertLess(visibility(Fraction(1,4),1),1)
        self.assertGreater(minimum(Fraction(1,4),1),0)
        self.assertLess(visibility(9,1),visibility(4,1));self.assertGreater(minimum(9,1),minimum(4,1))
        self.assertEqual(visibility(0,1),0)
        n=Fraction(3,2);vacuum=Fraction(600,1);medium=vacuum/n
        self.assertEqual(medium,400);self.assertEqual(n*medium/vacuum,1)
        self.assertNotEqual(n*medium/medium,1)
        self.assertEqual(Fraction(3,10000)*Fraction(15,1000)/5/Fraction(3,2),Fraction(6,10**7))

    def test_independent_saturation_counterexample_and_original_numeric_result(self):
        ksp=Fraction(18,10**11);chloride=Fraction(1,100)
        self.assertEqual(ksp/chloride,Fraction(18,10**9))
        for silver in [Fraction(0),Fraction(1,10**9)]:self.assertLess(silver*chloride,ksp)
        self.assertIn(r'1.8\times10^{-8}',data('chemistry')['questions']['CHEM-PRIN-0032-APPLY-1']['answer'])

if __name__=='__main__':unittest.main(verbosity=2)
