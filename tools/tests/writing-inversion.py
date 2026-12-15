"""WRITE-0019 authored teaching, exact v1 practice preservation and serial generation."""
from pathlib import Path
from copy import deepcopy
import hashlib, json, re, subprocess, sys, unittest
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from content import writing_inversion as I
from writing_inversion_scope import project, baseline_source
FILES = {'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
QID = 'CX-WRITE-0019-01'
def load(kind):
    return json.loads(re.split(r'window\.\w+\s*=\s*', (ROOT/'js/data'/FILES[kind]).read_text(), maxsplit=1)[1].strip().rstrip(';'))

class InversionContent(unittest.TestCase):
    def test_exact_frozen_global_additive_scope(self):
        for kind in FILES:
            self.assertEqual(I.canonical(project(load(kind), kind)), I.B['sha256'][kind])
        g = load('teaching')
        self.assertEqual(sum(len(e['steps']) for guide in g['guides'].values() for e in guide.get('examples',[])),1222)
        self.assertEqual((len(g['guides']), g['meta']['worked_examples']), (121,271))
        writing=[guide for kid,guide in g['guides'].items() if kid.startswith('WRITE-')]
        self.assertEqual((len(writing),sum(len(x['examples']) for x in writing),sum(len(e['steps']) for x in writing for e in x['examples'])),(29,74,441))
        self.assertEqual((len(load('course')['lessons']), len(load('course')['questions']), len(load('bank')['questions'])), (244,520,303))

    def test_author_source_card_and_lesson_mirror(self):
        import build_kb
        rows = build_kb.load_entries()[0]
        self.assertEqual(I.target(rows), I.source_after())
        self.assertEqual(I.canonical(baseline_source(rows)), I.B['source_sha256'])
        self.assertEqual(I.target(load('kb')['entries']), I.knowledge_after())
        self.assertEqual(I.target(load('course')['lessons']), I.lesson_after())
        self.assertEqual(I.VERSION, 'writing-inversion-20261003-v1')
        fields=[item['field'] for item in I.D['fields']]
        self.assertEqual(len(fields),len(set(fields)))
        self.assertEqual(set(fields),{'what','why','rules','conditions','formula','examples','examHow','examTraps','pitfalls','vsSimilar','typicalErrors','trainItems','testItems','mastery','tiers'})
        self.assertEqual(set(fields),{k for k in I.B['source_before'] if I.B['source_before'][k]!=I.source_after()[k]})

    def test_original_two_short_examples_order_and_wording_retained(self):
        self.assertEqual(len(I.B['source_before']['examples']), 2)
        for i, old in enumerate(I.B['source_before']['examples']):
            for key in ['en','zh']:
                self.assertEqual(I.source_after()['examples'][i][key], old[key])
            self.assertTrue(I.D['guide']['examples'][i]['problem'].startswith('原短例保留：'+old['en']+'\n原译：'+old['zh']+'\n'))

    def test_three_complete_demonstrations_and_eighteen_steps(self):
        examples = I.D['guide']['examples']
        self.assertEqual([len(e['steps']) for e in examples], [6,6,6])
        self.assertEqual(sum(len(e['steps']) for e in examples), 18)
        self.assertEqual(I.D['record']['worked_steps'], 18)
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
        self.assertEqual(q['prompt'], '将“Only then”放句首：I understood the importance of checking the source only then.')
        self.assertEqual(I.D['question_revisions'], []); self.assertEqual(I.D['material_revisions'], [])

    def test_author_question_and_cw01_extension_owner_unchanged(self):
        from content.writing import QUESTIONS
        self.assertEqual(next(q for q in QUESTIONS if q['id']==QID), load('course')['questions'][QID])
        self.assertNotIn('material_review_question_ids', I.D['guide'])
        self.assertEqual(I.lesson_after()['extension_material_ids'], ['CW-01'])
        self.assertEqual(I.lesson_after()['material_ids'], [])
        current = load('teaching'); old = project(current, 'teaching')
        self.assertEqual({k:v for k,v in current['guides'].items() if k!=I.KID}, old['guides'])
        self.assertEqual(current['example_supplements'], old['example_supplements'])
        for material in ['CW-02','CW-07','CW-09']:
            owners = lambda data: {k:g['material_review_question_ids'][material] for k,g in data['guides'].items() if material in g.get('material_review_question_ids', {})}
            self.assertEqual(owners(current), owners(old))
        self.assertEqual([k for k,g in current['guides'].items() if 'CW-09' in g.get('material_review_question_ids', {})], ['WRITE-0038'])

    def test_original_reference_is_confined_to_exact_gated_example(self):
        g = I.D['guide']; q = load('course')['questions'][QID]
        self.assertEqual(g['review_question_ids'], [QID])
        self.assertEqual(g['example_review_question_ids'], [[],[],[QID]])
        general = {k:v for k,v in g.items() if k not in ['examples','review_question_ids','example_review_question_ids']}
        general['examples'] = g['examples'][:2]
        general['card'] = I.source_after(); general['lesson'] = I.lesson_after()
        text = json.dumps(general, ensure_ascii=False).lower()
        for forbidden in [q['answer'], 'I understood the importance of checking the source only then', 'did I understand the importance of checking the source']:
            self.assertNotIn(forbidden.lower(), text)
        self.assertIn(q['answer'], g['examples'][2]['answer'])
        self.assertIn(q['prompt'], g['examples'][2]['problem'])

    def test_inversion_writing_boundaries_and_no_invented_facts(self):
        guide=I.D['guide'];text=json.dumps(guide,ensure_ascii=False)
        for required in ['Only','Never','主语','助动词','原形','原意','非唯一']:
            self.assertIn(required,text)
        self.assertRegex(text,r'only.*主语|Only.*主语')
        self.assertRegex(text,r'不倒装|不.*倒装')
        first=json.dumps(guide['examples'][0],ensure_ascii=False)
        for required in ['Only then did I realize how much my parents had done for me.','did','realize','how much','my parents had done']:
            self.assertIn(required,first)
        self.assertRegex(first,r'主句.*倒装|倒装.*主句')
        self.assertRegex(first,r'原形')
        self.assertRegex(first,r'从句.*不.*倒装|从句.*陈述|宾语.*陈述')
        second=json.dumps(guide['examples'][1],ensure_ascii=False)
        for required in ['Never had she felt so proud of herself.','had','felt','过去完成']:
            self.assertIn(required,second)
        self.assertRegex(second,r'不.*did|无需.*did|不.*另.*助动词')
        original=json.dumps(guide['examples'][2],ensure_ascii=False)
        for required in ['Only then did I understand the importance of checking the source.','understood','understand','did','原形']:
            self.assertIn(required,original)
        self.assertRegex(original,r'不.*增加|不.*添加|保留')
        source=json.dumps(I.source_after(),ensure_ascii=False)
        for unsupported in ['是升华句的高分句式','能显著提升语言档次','记住就能用','评分：语言分显著提升','默写 5 个升华用倒装句','续写结尾使用 1 处倒装','10 句改写全对']:
            self.assertNotIn(unsupported,source)
        self.assertEqual(I.source_after()['prereq'], ['GRAM-0401'])
        self.assertEqual(I.lesson_after()['prerequisites'], I.B['course_before']['prerequisites'])

    def test_provenance_is_new_authored_unreviewed_and_no_formal_assessment(self):
        self.assertFalse(I.D['record']['human_reviewed']); self.assertFalse(I.D['guide']['human_reviewed'])
        self.assertEqual(I.D['record']['new_formal_assessment_questions'], 0)
        self.assertEqual(I.D['source']['supports'], ['WRITE-0019'])
        self.assertRegex(I.D['guide']['source'], r'未经.*教师审校')
        self.assertIn('新编', I.D['source']['note'])
        self.assertIn('原题版本1', I.D['record']['history_policy'])

    def test_speech_assets_bank_and_existing_120_guides_unchanged(self):
        current = load('teaching'); old = project(current, 'teaching')
        self.assertEqual((len(old['guides']), old['meta']['worked_examples']), (120,268))
        self.assertNotIn('WRITE-0019',old['guides'])
        self.assertIn('WRITE-0019',current['guides'])
        self.assertIn('WRITE-0018',old['guides'])
        self.assertEqual(current['guides']['WRITE-0036'], old['guides']['WRITE-0036'])
        self.assertEqual(current['guides']['WRITE-0018'], old['guides']['WRITE-0018'])
        self.assertEqual((len(old['guides']['WRITE-0018']['examples']),sum(len(e['steps']) for e in old['guides']['WRITE-0018']['examples'])),(2,10))
        manifest = json.loads((ROOT/'docs/reviews/english-logical-relations-20261003/input-manifest.json').read_text())['files']
        for path in ['js/data/speechOutput.js','js/core/speech_output.js','js/ui/pages-speech-output.js','js/data/questionBank.js']:
            self.assertEqual(hashlib.sha256((ROOT/path).read_bytes()).hexdigest(), manifest[path])

    def test_serial_rebuild_is_byte_identical(self):
        paths = ['js/data/'+f for f in FILES.values()]+['js/data/scienceGuides.js','js/data/speechOutput.js','docs/content/content_manifest.json','docs/content/课程目录.md']
        paths += [str(p.relative_to(ROOT)) for p in (ROOT/'tools/kb_sample_pack').glob('*.json')]
        before = {p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths}
        for args in [['tools/build_kb.py'],['tools/build_course_content.py','--refresh-inversion-only'],['tools/build_teaching_guides.py']]:
            subprocess.run([sys.executable,'-B',*args], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
        self.assertEqual(before, {p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths})

if __name__ == '__main__':
    unittest.main(verbosity=2)
