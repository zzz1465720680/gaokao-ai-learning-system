"""WRITE-0026 authored teaching, exact v1 practice preservation and serial generation."""
from pathlib import Path
from copy import deepcopy
import hashlib, json, re, subprocess, sys, unittest
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from content import writing_opinion_suggestion as I
from writing_opinion_suggestion_scope import project, baseline_source
from writing_relative_clauses_scope import project as before_relative, baseline_source as source_before_relative, baseline_runtime_bytes as runtime_before_relative
FILES = {'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
QID = 'CX-WRITE-0026-01'
def load(kind):
    return before_relative(json.loads(re.split(r'window\.\w+\s*=\s*', (ROOT/'js/data'/FILES[kind]).read_text(), maxsplit=1)[1].strip().rstrip(';')),kind)

class OpinionContent(unittest.TestCase):
    def test_exact_frozen_global_additive_scope(self):
        for kind in FILES:
            self.assertEqual(I.canonical(project(load(kind), kind)), I.B['sha256'][kind])
        g = load('teaching')
        self.assertEqual((len(g['guides']), g['meta']['worked_examples']), (117,259))
        self.assertEqual((len(load('course')['lessons']), len(load('course')['questions']), len(load('bank')['questions'])), (244,520,303))

    def test_author_source_card_and_lesson_mirror(self):
        import build_kb
        rows = source_before_relative(build_kb.load_entries()[0])
        self.assertEqual(I.target(rows), I.source_after())
        self.assertEqual(I.canonical(baseline_source(rows)), I.B['source_sha256'])
        self.assertEqual(I.target(load('kb')['entries']), I.knowledge_after())
        self.assertEqual(I.target(load('course')['lessons']), I.lesson_after())
        self.assertEqual(len(I.D['fields']), 17)

    def test_original_two_short_examples_order_and_wording_retained(self):
        self.assertEqual(len(I.B['source_before']['examples']), 2)
        for i, old in enumerate(I.B['source_before']['examples']):
            for key in ['en','zh']:
                self.assertEqual(I.source_after()['examples'][i][key], old[key])
            self.assertTrue(I.D['guide']['examples'][i]['problem'].startswith('原短例保留：'+old['en']+'\n原译：'+old['zh']+'\n'))

    def test_three_complete_demonstrations_and_twenty_four_steps(self):
        examples = I.D['guide']['examples']
        self.assertEqual([len(e['steps']) for e in examples], [7,8,9])
        self.assertEqual(sum(len(e['steps']) for e in examples), 24)
        self.assertEqual(I.D['record']['worked_steps'], 24)
        self.assertEqual(I.D['record']['new_worked_examples'], 3)
        for example in examples:
            for field in ['title','problem','answer','transfer']:
                self.assertTrue(example[field])
            for step in example['steps']:
                self.assertTrue(step['title']); self.assertTrue(step['body'])

    def test_all_questions_materials_bindings_and_original_v1_are_exactly_unchanged(self):
        data = load('course'); old = project(data, 'course')
        for key in ['questions','materials','day_bindings']:
            self.assertEqual(data[key], old[key])
        self.assertEqual(data['questions'], I.B['questions'])
        q = data['questions'][QID]
        self.assertEqual((q['version'],q['type'],q['grading'],q['purpose']), ('1','open','PENDING_REVIEW','PRACTICE'))
        self.assertEqual(q['prompt'], '把绝对说法“Everyone should study with music”改为有边界的建议，并给出自测办法。')
        self.assertEqual(I.D['question_revisions'], []); self.assertEqual(I.D['material_revisions'], [])

    def test_author_question_and_cw02_extension_owner_unchanged(self):
        from content.writing import QUESTIONS
        self.assertEqual(next(q for q in QUESTIONS if q['id']==QID), load('course')['questions'][QID])
        self.assertNotIn('material_review_question_ids', I.D['guide'])
        self.assertEqual(I.lesson_after()['extension_material_ids'], ['CW-02'])
        self.assertEqual(I.lesson_after()['material_ids'], [])
        current = load('teaching'); old = project(current, 'teaching')
        self.assertEqual({k:v for k,v in current['guides'].items() if k!=I.KID}, old['guides'])
        self.assertEqual(current['example_supplements'], old['example_supplements'])
        for material in ['CW-02','CW-07','CW-09']:
            owners = lambda data: {k:g['material_review_question_ids'][material] for k,g in data['guides'].items() if material in g.get('material_review_question_ids', {})}
            self.assertEqual(owners(current), owners(old))
        self.assertEqual([k for k,g in current['guides'].items() if 'CW-09' in g.get('material_review_question_ids', {})], ['WRITE-0038'])

    def test_no_music_solution_in_general_fields_or_first_two_examples(self):
        g = I.D['guide']; q = load('course')['questions'][QID]
        self.assertEqual(g['review_question_ids'], [QID])
        self.assertEqual(g['example_review_question_ids'], [[],[],[QID]])
        general = {k:v for k,v in g.items() if k not in ['examples','review_question_ids','example_review_question_ids']}
        general['examples'] = g['examples'][:2]
        general['card'] = I.source_after(); general['lesson'] = I.lesson_after()
        text = json.dumps(general, ensure_ascii=False).lower()
        for forbidden in [q['answer'], 'Everyone should study with music', 'Music may help', 'with and without music', 'over several sessions', '音乐', 'accuracy']:
            self.assertNotIn(forbidden.lower(), text)
        self.assertIn(q['answer'], g['examples'][2]['answer'])
        self.assertIn(q['prompt'], g['examples'][2]['problem'])

    def test_twenty_words_are_retained_language_example_not_learning_assignment(self):
        ex = I.D['guide']['examples'][1]; text = json.dumps(ex, ensure_ascii=False)
        self.assertIn('It would be better if you could set a daily goal of 20 words.', ex['problem'])
        for required in ['只是保留的语言示例','不是给每位学习者安排的任务','不能转成强制指标','不新增背词安排','不要把示例数量变成统一任务']:
            self.assertIn(required, text)
        self.assertIn('不新增背词任务', str(I.source_after()['trainItems']))
        self.assertNotIn('默写 8 个观点句式', str(I.source_after()))

    def test_basic_sentences_politeness_and_measurement_boundaries_are_explicit(self):
        g = I.D['guide']; text = json.dumps(g, ensure_ascii=False)
        for required in ['主语','谓语','should','could','may','perhaps','if','套语不是内容','不是说事情发生在过去','正确率','正确数和总题数','难度、时长','不自动排除','非唯一','待评价','自愿']:
            self.assertIn(required, text)
        original = g['examples'][2]
        self.assertIn('Compare your accuracy with and without music over several sessions before choosing.', str(original['steps']))
        self.assertIn('You could compare your accuracy with and without music over several sessions before choosing.', original['answer'])
        self.assertIn('不是题目已发生的结果', str(original['steps']))
        self.assertNotIn('80%', str(original)); self.assertNotIn('60%', str(original))

    def test_provenance_is_new_authored_unreviewed_and_no_formal_assessment(self):
        self.assertFalse(I.D['record']['human_reviewed']); self.assertFalse(I.D['guide']['human_reviewed'])
        self.assertEqual(I.D['record']['new_formal_assessment_questions'], 0)
        self.assertEqual(I.D['source']['supports'], ['WRITE-0026'])
        self.assertIn('未经教师审校', I.D['guide']['source'])
        self.assertIn('新增示范', I.D['source']['note'])
        self.assertIn('原题版本1', I.D['record']['history_policy'])

    def test_speech_assets_bank_and_existing_116_guides_unchanged(self):
        current = load('teaching'); old = project(current, 'teaching')
        self.assertEqual((len(old['guides']), old['meta']['worked_examples']), (116,256))
        self.assertEqual(current['guides']['WRITE-0036'], old['guides']['WRITE-0036'])
        manifest = json.loads((ROOT/'docs/reviews/english-logical-relations-20261003/input-manifest.json').read_text())['files']
        for path in ['js/data/speechOutput.js','js/core/speech_output.js','js/ui/pages-speech-output.js','js/data/questionBank.js']:
            self.assertEqual(hashlib.sha256((ROOT/path).read_bytes()).hexdigest(), manifest[path])

    def test_serial_rebuild_is_byte_identical(self):
        paths = ['js/data/'+f for f in FILES.values()]+['js/data/scienceGuides.js','js/data/speechOutput.js','docs/content/content_manifest.json','docs/content/课程目录.md']
        paths += [str(p.relative_to(ROOT)) for p in (ROOT/'tools/kb_sample_pack').glob('*.json')]
        before = {p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths}
        for args in [['tools/build_kb.py'],['tools/build_course_content.py','--refresh-opinion-suggestion-only'],['tools/build_teaching_guides.py']]:
            subprocess.run([sys.executable,'-B',*args], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
        self.assertEqual(before, {p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths})

if __name__ == '__main__':
    unittest.main(verbosity=2)
