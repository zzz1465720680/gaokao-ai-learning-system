"""WRITE-0023 authored teaching, unchanged practice, and serial generation."""
from pathlib import Path
from copy import deepcopy
import hashlib, json, re, subprocess, sys, unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import writing_logical_relations as I
from writing_logical_relations_scope import project, baseline_source
from writing_opinion_suggestion_scope import project as before_opinion, baseline_runtime_bytes as runtime_before_opinion
FILES={'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
def load(kind):
    return before_opinion(json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/FILES[kind]).read_text(),maxsplit=1)[1].strip().rstrip(';')),kind)
class LogicalContent(unittest.TestCase):
    def test_exact_frozen_global_scope(self):
        for kind in FILES:self.assertEqual(I.canonical(project(load(kind),kind)),I.B['sha256'][kind])
        g=load('teaching');self.assertEqual((len(g['guides']),g['meta']['worked_examples']),(116,256))
        self.assertEqual((len(load('course')['questions']),len(load('bank')['questions'])),(520,303))
    def test_author_source_card_and_lesson_mirror(self):
        import build_kb
        rows=build_kb.load_entries()[0];self.assertEqual(I.target(rows),I.source_after())
        self.assertEqual(I.canonical(baseline_source(rows)),I.B['source_sha256'])
        self.assertEqual(I.target(load('kb')['entries']),I.knowledge_after())
        self.assertEqual(I.target(load('course')['lessons']),I.lesson_after())
        self.assertEqual(len(I.D['fields']),15)
    def test_original_short_examples_order_and_wording_retained(self):
        for i,old in enumerate(I.B['source_before']['examples']):
            for key in ['en','zh']:self.assertEqual(I.source_after()['examples'][i][key],old[key])
            self.assertTrue(I.D['guide']['examples'][i]['problem'].startswith('原短例保留：'+old['en']+'\n原译：'+old['zh']+'\n'))
        self.assertIn('新编',I.D['guide']['examples'][2]['problem'])
        self.assertIn('不是题库题或官方真题',I.D['guide']['examples'][2]['problem'])
    def test_four_complete_demonstrations_and_thirty_one_steps(self):
        examples=I.D['guide']['examples'];self.assertEqual([len(e['steps']) for e in examples],[7,8,8,8])
        self.assertEqual(sum(len(e['steps']) for e in examples),I.D['record']['worked_steps'])
        for example in examples:
            for field in ['title','problem','answer','transfer']:self.assertTrue(example[field])
            for step in example['steps']:self.assertTrue(step['title']);self.assertTrue(step['body'])
    def test_all_questions_materials_and_bindings_are_exactly_unchanged(self):
        c=load('course');old=project(c,'course')
        for key in ['questions','materials','day_bindings']:self.assertEqual(c[key],old[key])
        q=c['questions']['CX-WRITE-0023-01'];self.assertEqual(q,I.B['questions'][q['id']])
        self.assertEqual((q['version'],q['type'],q['grading'],q['purpose']),('1','open','PENDING_REVIEW','PRACTICE'))
        self.assertEqual(q['prompt'],'用because合并，不再加so：The room was being painted. We moved the meeting online.')
        self.assertEqual(I.D['question_revisions'],[]);self.assertEqual(I.D['material_revisions'],[])
    def test_author_question_and_extension_owner_unchanged(self):
        from content.writing import QUESTIONS
        qid='CX-WRITE-0023-01';self.assertEqual(next(q for q in QUESTIONS if q['id']==qid),load('course')['questions'][qid])
        self.assertNotIn('material_review_question_ids',I.D['guide'])
        self.assertEqual(I.lesson_after()['extension_material_ids'],['CW-01']);self.assertEqual(I.lesson_after()['material_ids'],[])
        current=load('teaching');old=project(current,'teaching')
        self.assertEqual({k:v for k,v in current['guides'].items() if k!=I.KID},old['guides'])
        self.assertEqual(current['example_supplements'],old['example_supplements'])
    def test_no_original_question_reference_before_its_exact_example(self):
        g=I.D['guide'];qid='CX-WRITE-0023-01';q=load('course')['questions'][qid]
        self.assertEqual(g['review_question_ids'],[qid]);self.assertEqual(g['example_review_question_ids'],[[],[],[],[qid]])
        general={k:v for k,v in g.items() if k not in ['examples','review_question_ids','example_review_question_ids']};general['examples']=g['examples'][:3]
        text=json.dumps(general,ensure_ascii=False)
        for forbidden in [q['answer'],'room was being painted','moved the meeting online']:self.assertNotIn(forbidden,text)
        self.assertIn(q['answer'],g['examples'][3]['answer']);self.assertIn(q['prompt'],g['examples'][3]['problem'])
    def test_semantic_boundaries_and_basic_sentences_are_explicit(self):
        g=I.D['guide'];text=json.dumps(g,ensure_ascii=False)
        for required in ['because','however','also','furthermore','although','主语','谓语','同现不是因果证据','非唯一','待评价','自愿','不以复杂']:self.assertIn(required,text)
        self.assertIn('两种顺序都可',str(g['examples'][3]['steps']))
        self.assertIn('giving up',str(g['examples'][1]['steps']))
        self.assertIn('不等于已经完成任务',str(g['examples'][1]['steps']))
        self.assertIn('不宣称这条一定更重要',str(g['examples'][2]['steps']))
    def test_provenance_does_not_claim_review_or_new_assessment(self):
        self.assertFalse(I.D['record']['human_reviewed']);self.assertFalse(I.D['guide']['human_reviewed'])
        self.assertEqual(I.D['record']['new_formal_assessment_questions'],0)
        self.assertEqual(I.D['source']['supports'],['WRITE-0023'])
        self.assertIn('未经教师审校',I.D['guide']['source'])
    def test_serial_rebuild_is_byte_identical(self):
        paths=['js/data/'+f for f in FILES.values()]+['js/data/scienceGuides.js','js/data/speechOutput.js','docs/content/content_manifest.json','docs/content/课程目录.md']
        before={p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths}
        for args in [['tools/build_kb.py'],['tools/build_course_content.py','--refresh-logical-relations-only'],['tools/build_teaching_guides.py']]:
            subprocess.run([sys.executable,'-B',*args],cwd=ROOT,check=True,stdout=subprocess.DEVNULL)
        self.assertEqual(before,{p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths})
if __name__=='__main__':unittest.main(verbosity=2)
