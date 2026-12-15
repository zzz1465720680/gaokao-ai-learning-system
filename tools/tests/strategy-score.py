"""STRAT-0004 exact answer-score teaching and original practice preservation."""
from pathlib import Path
from copy import deepcopy
import hashlib,json,re,sys,subprocess,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import strategy_score as I
from strategy_score_scope import project,baseline_source
FILES={'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
QID='CX-STRAT-0004-01'
def load(k):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/FILES[k]).read_text(),maxsplit=1)[1].strip().rstrip(';'))
class ScoreContent(unittest.TestCase):
    def test_exact_global_scope_and_inventory(self):
        for k in FILES:self.assertEqual(I.canonical(project(load(k),k)),I.B['sha256'][k])
        g=load('teaching');c=load('course')
        self.assertEqual((len(g['guides']),g['meta']['worked_examples'],sum(len(e['steps']) for x in g['guides'].values() for e in x['examples'])),(135,313,1474))
        self.assertEqual((len(c['lessons']),len(c['questions']),len(c['materials']),len(c['day_bindings']),len(load('bank')['questions'])),(244,520,77,143,303))
        self.assertEqual([x['id'] for x in c['lessons'] if x['module']=='strategy' and x['id'] not in g['guides']],['STRAT-0005','STRAT-0006'])
        self.assertEqual(sum(x['module']=='comprehensive' and x['id'] not in g['guides'] for x in c['lessons']),4)
    def test_author_and_generated_mirrors(self):
        import build_kb
        rows=build_kb.load_entries()[0]
        self.assertEqual(I.target(rows),I.source_after());self.assertEqual(I.canonical(baseline_source(rows)),I.B['source_sha256'])
        self.assertEqual(I.target(load('kb')['entries']),I.knowledge_after());self.assertEqual(I.target(load('course')['lessons']),I.lesson_after())
        self.assertEqual(I.VERSION,'strategy-score-20261003-v1')
    def test_original_two_examples_score_and_text(self):
        self.assertEqual(len(I.B['source_before']['examples']),2)
        for index,old in enumerate(I.B['source_before']['examples']):
            for field in ['en','zh']:self.assertEqual(I.source_after()['examples'][index][field],old[field])
            self.assertTrue(I.D['guide']['examples'][index]['problem'].startswith('原短例保留：'+old['en']+'\n原译：'+old['zh']+'\n'))
    def test_three_substantive_six_step_examples(self):
        self.assertEqual([len(x['steps']) for x in I.D['guide']['examples']],[6,6,6])
        for e in I.D['guide']['examples']:
            for f in ['title','problem','answer','transfer']:self.assertTrue(e[f])
            for step in e['steps']:self.assertGreater(len(step['body']),35)
        self.assertEqual((I.D['record']['new_worked_examples'],I.D['record']['worked_steps']),(3,18))
    def test_all_old_objects_and_material_owners_unchanged(self):
        c=load('course');old=project(c,'course')
        for key in ['questions','materials','day_bindings']:self.assertEqual(c[key],old[key])
        self.assertEqual(c['questions'],I.B['questions']);g=load('teaching');old=project(g,'teaching')
        self.assertEqual({k:v for k,v in g['guides'].items() if k!=I.KID},old['guides']);self.assertEqual(len(old['guides']),134)
        self.assertEqual(g['example_supplements'],old['example_supplements']);self.assertNotIn('material_review_question_ids',I.D['guide'])
        self.assertEqual(I.lesson_after()['material_ids'],[]);self.assertEqual(I.lesson_after()['extension_material_ids'],I.B['course_before']['extension_material_ids'])
    def test_original_v1_open_question_and_source_exact(self):
        from content.strategy import QUESTIONS
        q=load('course')['questions'][QID]
        self.assertEqual(next(x for x in QUESTIONS if x['id']==QID),q)
        self.assertEqual((q['version'],q['type'],q['grading'],q['purpose']),('1','open','PENDING_REVIEW','PRACTICE'))
        self.assertEqual(I.D['question_revisions'],[]);self.assertEqual(I.D['material_revisions'],[])
    def test_reference_only_in_exact_third_example(self):
        g=I.D['guide'];q=load('course')['questions'][QID]
        self.assertEqual(g['review_question_ids'],[QID]);self.assertEqual(g['example_review_question_ids'],[[],[],[QID]])
        public={**g,'examples':g['examples'][:2],'card':I.source_after(),'lesson':I.lesson_after()}
        text=json.dumps(public,ensure_ascii=False)
        for value in [q['prompt'],q['answer']]:self.assertNotIn(value,text)
        self.assertIn(q['prompt'],g['examples'][2]['problem']);self.assertEqual(q['answer'],g['examples'][2]['answer'])
    def test_score_arithmetic_actions_and_model_boundaries(self):
        text=json.dumps(I.D['guide'],ensure_ascii=False)
        for phrase in ['求和','错因','目标','复习','PENDING_REVIEW','92+28=120','82+25=107','3、4、2、1、1、2','95+28实际等于123','24÷40=0.60','12÷15=0.80','15/25和14/25','不保证','满分40属于这道原题']:
            self.assertIn(phrase,text)
        for phrase in ['客观题 ≈95','连续两次不达标即触发强化']:
            self.assertNotIn(phrase,json.dumps(I.source_after(),ensure_ascii=False))
        self.assertEqual(sum([22,38,10,12,11,14]),107)
        self.assertEqual(sum([25,42,12,13,12,16]),120)
        self.assertEqual([a-b for a,b in zip([25,42,12,13,12,16],[22,38,10,12,11,14])],[3,4,2,1,1,2])
        self.assertFalse(I.D['record']['human_reviewed']);self.assertFalse(I.D['guide']['human_reviewed'])
        self.assertEqual(I.D['record']['new_formal_assessment_questions'],0)
        self.assertEqual(I.D['source']['supports'],[I.KID]);self.assertIn('未经独立教师审校',I.D['guide']['source'])
    def test_frozen_old_fixtures_reports_and_unrelated_assets(self):
        frozen=json.loads((ROOT/'docs/curriculum/strategy-score-20261003/input-hashes.json').read_text())['files']
        paths=[p for p in frozen if p.startswith(('tools/tests/fixtures/','docs/curriculum/','docs/recovery/')) and p not in ['docs/recovery/teaching-build.json','docs/recovery/merged-teaching-dom.json']]
        paths+=['README.md','js/data/questionBank.js','js/data/scienceGuides.js','js/data/speechOutput.js','js/core/speech_output.js','js/ui/pages-speech-output.js']
        self.assertTrue(paths)
        for p in paths:self.assertEqual(hashlib.sha256((ROOT/p).read_bytes()).hexdigest(),frozen[p],p)
    def test_serial_generation_byte_identical(self):
        paths=['js/data/'+p for p in FILES.values()]+['js/data/scienceGuides.js','js/data/speechOutput.js','docs/content/content_manifest.json','docs/content/课程目录.md']
        paths += [str(p.relative_to(ROOT)) for p in (ROOT/'tools/kb_sample_pack').glob('*.json')]
        before={p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths}
        for args in [['tools/build_kb.py'],['tools/build_course_content.py','--refresh-strategy-score-only'],['tools/build_teaching_guides.py']]:subprocess.run([sys.executable,'-B',*args],cwd=ROOT,check=True,stdout=subprocess.DEVNULL)
        self.assertEqual(before,{p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths})
if __name__=='__main__':unittest.main(verbosity=2)
