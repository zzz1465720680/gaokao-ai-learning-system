"""Two lesson-local content contracts, evaluated from the same final batch candidate."""
from pathlib import Path
import json,re,sys,hashlib,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import comp_real_paper as R,comp_milestones as M
FILES={'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
def load(k):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/FILES[k]).read_text(),maxsplit=1)[1].strip().rstrip(';'))
class ContentChecks:
    def test_generated_card_lesson_and_author_mirrors(self):
        import build_kb
        I=self.I
        self.assertEqual(I.target(load('kb')['entries']),I.knowledge_after())
        self.assertEqual(I.target(load('course')['lessons']),I.lesson_after())
        self.assertEqual(I.target(build_kb.load_entries()[0]),I.source_after())
        self.assertEqual(load('teaching')['guides'][I.KID],I.D['guide'])
    def test_original_two_examples_exact_and_ordered(self):
        I=self.I;old=I.B['knowledge_before']['examples'];self.assertEqual(len(old),2)
        for i,e in enumerate(old):
            for k in ['en','zh']:self.assertEqual(I.source_after()['examples'][i][k],e[k])
            self.assertTrue(I.D['guide']['examples'][i]['problem'].startswith('原短例保留：'+e['en']+'\n原译：'+e['zh']+'\n'))
    def test_three_substantive_demonstrations(self):
        I=self.I;I.validate_source();self.assertEqual([len(e['steps']) for e in I.D['guide']['examples']],[6,6,6])
        for e in I.D['guide']['examples']:
            for f in ['title','problem','answer','transfer']:self.assertTrue(e[f])
            for s in e['steps']:self.assertGreater(len(s['body']),35)
        self.assertEqual((I.D['record']['new_worked_examples'],I.D['record']['worked_steps']),(3,18))
    def test_original_question_complete_v1_preserved(self):
        I=self.I;qid='CX-'+I.KID+'-01';q=load('course')['questions'][qid]
        from content.strategy import QUESTIONS
        self.assertEqual(q,I.B['questions'][qid]);self.assertEqual(q,next(x for x in QUESTIONS if x['id']==qid))
        self.assertEqual((q['version'],q['type'],q['grading'],q['purpose']),('1','open','PENDING_REVIEW','PRACTICE'))
        self.assertEqual(I.D['question_revisions'],[]);self.assertEqual(I.D['material_revisions'],[])
    def test_exact_lazy_third_example_mapping_and_no_leaks(self):
        I=self.I;g=I.D['guide'];qid='CX-'+I.KID+'-01';q=load('course')['questions'][qid]
        self.assertEqual(g['review_question_ids'],[qid]);self.assertEqual(g['example_review_question_ids'],[[],[],[qid]])
        public=json.dumps({**g,'examples':g['examples'][:2],'card':I.source_after(),'lesson':I.lesson_after()},ensure_ascii=False)
        for val in [q['prompt'],q['answer']]:self.assertNotIn(val,public)
        self.assertIn(q['prompt'],g['examples'][2]['problem']);self.assertEqual(q['answer'],g['examples'][2]['answer'])
        self.assertNotIn('material_review_question_ids',g)
    def test_material_ownership_and_assessment_claims_unchanged(self):
        I=self.I
        for key in ['material_ids','extension_material_ids']:self.assertEqual(I.lesson_after()[key],I.B['course_before'][key])
        self.assertFalse(I.D['record']['human_reviewed']);self.assertFalse(I.D['guide']['human_reviewed'])
        self.assertEqual(I.D['record']['new_formal_assessment_questions'],0)
        self.assertEqual(I.D['source']['supports'],[I.KID]);self.assertNotRegex(json.dumps(I.D['guide'],ensure_ascii=False),r'https?://')
    def test_contextual_boundaries_are_explicit(self):
        text=json.dumps(self.I.D,ensure_ascii=False)
        for word in ['曝光','中断','提示','PDF','音频','PENDING_REVIEW','掌握']:self.assertIn(word,text)
        if self.I is R:
            for word in ['分母','版本','年份','卷','样本','错因','未来']:self.assertIn(word,text)
            self.assertEqual((4/20,3/6),(.2,.5))
        else:
            for word in ['±3','30','计划','保证','6','同','评分']:self.assertIn(word,text)
            self.assertEqual((90+27,120-117,108-85),(117,3,23))
    def test_declared_scope_cannot_be_mutated_together(self):
        from unittest.mock import patch
        from copy import deepcopy
        I=self.I;d=deepcopy(I.D);d['guide']['examples'][0]['steps'].pop();d['record']['worked_steps']=17
        with patch.object(I,'D',d),self.assertRaises(ValueError):I.validate_source()
class RealPaperContent(ContentChecks,unittest.TestCase):I=R
class MilestonesContent(ContentChecks,unittest.TestCase):I=M
class BatchPreservation(unittest.TestCase):
    def test_final_inventory_and_original_139_guides(self):
        from comp_real_paper_scope import project
        g=load('teaching');c=load('course');old=project(g,'teaching')
        self.assertEqual((len(g['guides']),g['meta']['worked_examples'],sum(len(e['steps']) for x in g['guides'].values() for e in x['examples'])),(141,331,1582))
        self.assertEqual(len(old['guides']),139)
        self.assertEqual({k:v for k,v in g['guides'].items() if k not in [R.KID,M.KID]},old['guides'])
        self.assertEqual(g['example_supplements'],old['example_supplements'])
        self.assertEqual((len(c['lessons']),len(c['questions']),len(c['materials']),len(c['day_bindings']),len(load('bank')['questions'])),(244,520,77,143,303))
        before=project(c,'course')
        for k in ['questions','materials','day_bindings']:self.assertEqual(c[k],before[k])
        self.assertEqual([x['id'] for x in c['lessons'] if x['module']=='comprehensive' and x['id'] not in g['guides']],[])
    def test_current_content_manifest_matches_course_metadata(self):
        expected=load('course')['meta']
        self.assertEqual(json.loads((ROOT/'docs/content/content_manifest.json').read_text()),expected)
        self.assertEqual(json.loads((ROOT/'docs/curriculum/final-comprehensive-20261003/generator-output/content/content_manifest.json').read_text()),expected)
    def test_old_reports_fixtures_and_unrelated_files_are_byte_preserved(self):
        frozen=json.loads((ROOT/'docs/curriculum/final-comprehensive-20261003/input-hashes.json').read_text())['files']
        paths=[p for p in frozen if p.startswith(('tools/tests/fixtures/','docs/')) and p!='docs/content/content_manifest.json']
        paths += ['README.md','RECOVERY_STATUS.md','js/data/questionBank.js','js/data/scienceGuides.js','js/data/speechOutput.js','js/core/speech_output.js','js/ui/pages-speech-output.js']
        for p in paths:self.assertEqual(hashlib.sha256((ROOT/p).read_bytes()).hexdigest(),frozen[p],p)
if __name__=='__main__':unittest.main(verbosity=2)
