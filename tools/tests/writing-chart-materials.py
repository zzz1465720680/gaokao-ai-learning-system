"""WRITE-0038 source, bounded reference revisions and reproducible generation."""
from copy import deepcopy
from pathlib import Path
import hashlib
import json
import re
import subprocess
import sys
import unittest
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from content import writing_chart_materials as I
from writing_chart_materials_scope import project, baseline_source
FILES = {'kb': 'knowledgeBase.js', 'course': 'courseContent.js', 'teaching': 'teachingGuides.js', 'bank': 'questionBank.js'}

from writing_cause_comparison_scope import project as before_cause, baseline_runtime_bytes as runtime_before_cause
def load(kind):
    return before_cause(json.loads(re.split(r'window\.\w+\s*=\s*', (ROOT / 'js/data' / FILES[kind]).read_text(), maxsplit=1)[1].strip().rstrip(';')), kind)

class ChartMaterials(unittest.TestCase):
    def test_exact_global_additive_scope(self):
        for kind in FILES:
            self.assertEqual(I.canonical(project(load(kind), kind)), I.B['sha256'][kind])
        self.assertEqual((len(load('teaching')['guides']), load('teaching')['meta']['worked_examples']), (114, 249))
        self.assertEqual((len(load('course')['lessons']), len(load('course')['questions']), len(load('bank')['questions'])), (244, 520, 303))

    def test_author_source_and_existing_rows_are_exact(self):
        import build_kb
        rows = build_kb.load_entries()[0]
        self.assertEqual(I.target(rows), I.source_after())
        self.assertEqual(I.canonical(baseline_source(rows)), I.B['source_sha256'])
        self.assertEqual(I.target(load('kb')['entries']), I.knowledge_after())
        self.assertEqual(I.target(load('course')['lessons']), I.lesson_after())

    def test_old_113_guides_and_supplements_are_unchanged(self):
        data = load('teaching'); old = project(data, 'teaching')
        self.assertEqual((len(old['guides']), old['meta']['worked_examples']), (113, 246))
        self.assertEqual({k: v for k, v in data['guides'].items() if k != I.KID}, old['guides'])
        self.assertEqual(data['example_supplements'], old['example_supplements'])
        self.assertEqual(data['guides'][I.KID], I.D['guide'])

    def test_complete_stepwise_original_examples_preserve_anchors(self):
        guide = I.D['guide']
        self.assertEqual(len(guide['examples']), 3)
        self.assertEqual(sum(len(e['steps']) for e in guide['examples']), 33)
        for example in guide['examples']:
            for field in ('title', 'problem', 'answer', 'transfer'):
                self.assertTrue(example[field])
            self.assertGreaterEqual(len(example['steps']), 7)
        for index, original in enumerate(I.B['source_before']['examples']):
            self.assertIn(original['en'], guide['examples'][index]['problem'])
            self.assertIn(original['zh'], guide['examples'][index]['problem'])
        self.assertIn(I.B['materials']['CW-09']['body'], guide['examples'][2]['problem'])
        self.assertTrue(all(all(contrast.get(k) for k in ('left', 'right', 'rule')) for contrast in guide['contrasts']))

    def test_no_new_questions_or_formal_mastery_claim(self):
        guide = I.D['guide']
        self.assertFalse(guide['human_reviewed'])
        self.assertEqual(I.D['record']['new_questions'], 0)
        self.assertEqual(I.D['record']['new_formal_assessment_questions'], 0)
        lesson = load('course')['lessons']
        self.assertEqual(I.target(lesson)['question_ids'], I.B['course_before']['question_ids'])
        self.assertIn('自愿', I.target(lesson)['practice_goal'])
        self.assertIn('复习', I.target(lesson)['practice_goal'])

    def test_reference_only_versions_preserve_identity_prompt_grading(self):
        data = load('course'); old = project(data, 'course')
        self.assertEqual(data['day_bindings'], old['day_bindings'])
        self.assertEqual(set(data['questions']), set(old['questions']))
        allowed = {'answer', 'accepted', 'explain', 'rubric', 'version'}
        for revision in I.D['question_revisions']:
            before, after = revision['before'], revision['after']
            self.assertEqual(before, I.B['questions'][revision['id']])
            self.assertEqual(data['questions'][revision['id']], after)
            self.assertEqual(after['version'], '2')
            changed = {key for key in set(before) | set(after) if before.get(key) != after.get(key)}
            self.assertLessEqual(changed, allowed)
            self.assertEqual(after['accepted'], [after['answer']])
            for key in ('id', 'question_id', 'family_id', 'prompt', 'knowledge_id', 'type', 'purpose', 'grading', 'material_id'):
                self.assertEqual(before.get(key), after.get(key))
        revised = {r['id'] for r in I.D['question_revisions']}
        self.assertEqual({k: v for k, v in data['questions'].items() if k not in revised}, {k: v for k, v in old['questions'].items() if k not in revised})

    def test_material_model_reference_and_author_sources_stay_in_sync(self):
        from content import writing
        revision = I.D['material_revisions'][0]
        material = deepcopy(next(m for m in writing.MATERIALS if m['id'] == 'CW-09'))
        questions = material.pop('questions')
        qr = next(r for r in I.D['question_revisions'] if r['id'] == 'CW-09-Q01')
        self.assertEqual(questions, [qr['after']])
        material['question_ids'] = [q['id'] for q in questions]
        for source, target in [('body', 'word_count'), ('model', 'model_word_count')]:
            material[target] = len(re.findall(r"\b[A-Za-z]+(?:['’-][A-Za-z]+)*\b", material[source]))
        self.assertEqual(material, revision['after'])
        self.assertEqual(material['body'], revision['before']['body'])
        self.assertEqual(material['model'], qr['after']['answer'])
        self.assertEqual(material['rubric'], qr['after']['rubric'])
        micro = next(r for r in I.D['question_revisions'] if r['id'] == 'CX-WRITE-0038-01')
        self.assertEqual(next(q for q in writing.QUESTIONS if q['id'] == micro['id']), micro['after'])

    def test_corrections_do_not_import_unstated_conditions(self):
        micro = next(r['after'] for r in I.D['question_revisions'] if r['id'] == 'CX-WRITE-0038-01')
        full = next(r['after'] for r in I.D['question_revisions'] if r['id'] == 'CW-09-Q01')
        self.assertNotIn('usual study place', micro['answer'])
        self.assertNotIn('did not ask respondents', full['answer'])
        self.assertIn('provided information does not establish causes', full['answer'])
        self.assertNotIn('majority', full['answer'])
        self.assertIn('100 first-year students', micro['answer'])
        self.assertIn('One possible explanation', full['answer'])

    def test_exact_exposure_links(self):
        guide = I.D['guide']; ids = ['CX-WRITE-0038-01', 'CW-09-Q01']
        self.assertEqual(guide['review_question_ids'], ids)
        self.assertEqual(guide['example_review_question_ids'], [[], [], ids])
        self.assertEqual(guide['material_review_question_ids'], {'CW-09': ids})
        self.assertIn(I.D['material_revisions'][0]['after']['model'], guide['examples'][2]['answer'])

    def test_serial_rebuild_is_byte_identical(self):
        paths = ['js/data/' + f for f in FILES.values()] + ['js/data/scienceGuides.js', 'docs/content/content_manifest.json', 'docs/content/课程目录.md']
        paths += [str(p.relative_to(ROOT)) for p in (ROOT / 'tools/kb_sample_pack').glob('*.json')]
        before = {p: hashlib.sha256((ROOT / p).read_bytes()).hexdigest() for p in paths}
        for arguments in [['tools/build_kb.py'], ['tools/build_course_content.py', '--refresh-chart-materials-only'], ['tools/build_teaching_guides.py']]:
            subprocess.run([sys.executable, *arguments], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
        self.assertEqual(before, {p: hashlib.sha256((ROOT / p).read_bytes()).hexdigest() for p in paths})

if __name__ == '__main__':
    unittest.main(verbosity=2)
