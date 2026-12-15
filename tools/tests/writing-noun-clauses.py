"""WRITE-0017 authored teaching, exact v1 practice preservation and serial generation."""
from pathlib import Path
from copy import deepcopy
import hashlib, json, re, subprocess, sys, unittest
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from content import writing_noun_clauses as I
from writing_noun_clauses_scope import project, baseline_source
from writing_inversion_scope import project as before_inversion, baseline_source as source_before_inversion, baseline_runtime_bytes as runtime_before_inversion, baseline_source_bytes as source_bytes_before_inversion, baseline_english_bytes as english_before_inversion
FILES = {'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
QID = 'CX-WRITE-0017-01'
def load(kind):
    return before_inversion(json.loads(re.split(r'window\.\w+\s*=\s*', (ROOT/'js/data'/FILES[kind]).read_text(), maxsplit=1)[1].strip().rstrip(';')),kind)

class NounContent(unittest.TestCase):
    def test_exact_frozen_global_additive_scope(self):
        for kind in FILES:
            self.assertEqual(I.canonical(project(load(kind), kind)), I.B['sha256'][kind])
        g = load('teaching')
        self.assertEqual(sum(len(e['steps']) for guide in g['guides'].values() for e in guide.get('examples',[])),1204)
        self.assertEqual((len(g['guides']), g['meta']['worked_examples']), (120,268))
        writing=[guide for kid,guide in g['guides'].items() if kid.startswith('WRITE-')]
        self.assertEqual((len(writing),sum(len(x['examples']) for x in writing),sum(len(e['steps']) for x in writing for e in x['examples'])),(28,71,423))
        self.assertEqual((len(load('course')['lessons']), len(load('course')['questions']), len(load('bank')['questions'])), (244,520,303))

    def test_author_source_card_and_lesson_mirror(self):
        import build_kb
        rows = source_before_inversion(build_kb.load_entries()[0])
        self.assertEqual(I.target(rows), I.source_after())
        self.assertEqual(I.canonical(baseline_source(rows)), I.B['source_sha256'])
        self.assertEqual(I.target(load('kb')['entries']), I.knowledge_after())
        self.assertEqual(I.target(load('course')['lessons']), I.lesson_after())
        self.assertEqual(I.VERSION, 'writing-noun-clauses-20261003-v1')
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
        self.assertEqual(q['prompt'], '用what主语从句表达“让我最惊讶的是她的耐心”。')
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
        for forbidden in [q['answer'], 'What surprised me most', '让我最惊讶的是她的耐心']:
            self.assertNotIn(forbidden.lower(), text)
        self.assertIn(q['answer'], g['examples'][2]['answer'])
        self.assertIn(q['prompt'], g['examples'][2]['problem'])

    def test_noun_writing_boundaries_and_no_invented_facts(self):
        guide=I.D['guide'];text=json.dumps(guide,ensure_ascii=False)
        for required in ['主语','宾语','表语','what','that','believe','if','非唯一']:
            self.assertIn(required,text)
        first=json.dumps(guide['examples'][0],ensure_ascii=False)
        for required in ['What matters most','not the result but the effort','what']:
            self.assertIn(required,first)
        self.assertRegex(first,r'主语|主语位置')
        second=json.dumps(guide['examples'][1],ensure_ascii=False)
        for required in ['I believe','everyone can make a difference','if they try','that']:
            self.assertIn(required,second)
        self.assertRegex(second,r'信念|观点|相信')
        self.assertRegex(second,r'不能.*保证|不是.*保证|不保证|不.*客观事实|不是.*事实|不能.*事实')
        original=json.dumps(guide['examples'][2],ensure_ascii=False)
        for required in ['What surprised me most was her patience.','what','主语']:
            self.assertIn(required,original)
        self.assertRegex(original,r'不.*添|不.*增加|不.*改|保留')
        source=json.dumps(I.source_after(),ensure_ascii=False)
        for unsupported in ['适合做升华句','主语从句缺主语用 what','表语从句用 that：','that 从句中再套一个谓语']:
            self.assertNotIn(unsupported,source)

    def test_provenance_is_new_authored_unreviewed_and_no_formal_assessment(self):
        self.assertFalse(I.D['record']['human_reviewed']); self.assertFalse(I.D['guide']['human_reviewed'])
        self.assertEqual(I.D['record']['new_formal_assessment_questions'], 0)
        self.assertEqual(I.D['source']['supports'], ['WRITE-0017'])
        self.assertRegex(I.D['guide']['source'], r'未经.*教师审校')
        self.assertIn('新编', I.D['source']['note'])
        self.assertIn('原题版本1', I.D['record']['history_policy'])

    def test_speech_assets_bank_and_existing_119_guides_unchanged(self):
        current = load('teaching'); old = project(current, 'teaching')
        self.assertEqual((len(old['guides']), old['meta']['worked_examples']), (119,265))
        self.assertEqual(current['guides']['WRITE-0036'], old['guides']['WRITE-0036'])
        manifest = json.loads((ROOT/'docs/reviews/english-logical-relations-20261003/input-manifest.json').read_text())['files']
        for path in ['js/data/speechOutput.js','js/core/speech_output.js','js/ui/pages-speech-output.js','js/data/questionBank.js']:
            self.assertEqual(hashlib.sha256((ROOT/path).read_bytes()).hexdigest(), manifest[path])

    def test_serial_rebuild_is_byte_identical(self):
        paths = ['js/data/'+f for f in FILES.values()]+['js/data/scienceGuides.js','js/data/speechOutput.js','docs/content/content_manifest.json','docs/content/课程目录.md']
        paths += [str(p.relative_to(ROOT)) for p in (ROOT/'tools/kb_sample_pack').glob('*.json')]
        before = {p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths}
        for args in [['tools/build_kb.py'],['tools/build_course_content.py','--refresh-noun-clauses-only'],['tools/build_teaching_guides.py']]:
            subprocess.run([sys.executable,'-B',*args], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
        self.assertEqual(before, {p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths})

if __name__ == '__main__':
    unittest.main(verbosity=2)
