from english_plan_scope import baseline_runtime_bytes as english_plan_baseline_bytes
"""Reading source, original-reference history and complete prior-data invariants."""
from copy import deepcopy
from pathlib import Path
import hashlib,json,re,subprocess,sys,tempfile,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import reading_sentence_depth as R
from reading_sentence_scope import project,baseline_source,baseline_strategy
FILES={'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
from reading_inference_scope import project as before_inference
def load(kind):return before_inference(json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/FILES[kind]).read_text(),maxsplit=1)[1].strip().rstrip(';')),kind)
def source(code):return json.loads(subprocess.check_output([sys.executable,'-B','-c','import sys,json;sys.path.insert(0,"tools");'+code],cwd=ROOT,text=True))
class ReadingSentences(unittest.TestCase):
    def test_whole_previous_data_preserved_outside_one_card_guide_and_reference(self):
        for kind in FILES:self.assertEqual(R.canonical(project(load(kind),kind)),R.B['sha256'][kind])
        self.assertEqual(len(R.D['fields']),12);self.assertEqual(len(load('kb')['entries']),244);self.assertEqual(len(load('course')['questions']),520);self.assertEqual(len(load('bank')['questions']),303)
        c=load('course');old=project(c,'course');self.assertEqual(c['materials'],old['materials']);self.assertEqual(c['day_bindings'],old['day_bindings'])
        self.assertEqual([qid for qid in c['questions'] if c['questions'][qid]!=old['questions'][qid]],[R.QID])
    def test_actual_author_card_and_strategy_question_reproduce_reviewed_bodies(self):
        rows=source('import build_kb;print(json.dumps(build_kb.load_entries()[0],ensure_ascii=False))');self.assertEqual(R.target(rows),R.source_after());self.assertEqual(R.canonical(baseline_source(rows)),R.B['source_sha256'])
        qs=source('from content.strategy import QUESTIONS;print(json.dumps(QUESTIONS,ensure_ascii=False))');self.assertEqual(R.target(qs,R.QID),R.D['question_after']);self.assertEqual(R.canonical(baseline_strategy(qs)),R.B['strategy_source_sha256'])
        self.assertEqual(R.target(load('kb')['entries']),R.knowledge_after());self.assertEqual(R.target(load('course')['lessons']),R.lesson_after())
    def test_reference_keeps_id_prompt_answer_role_and_full_old_explanation_snapshot(self):
        old=R.B['question_before'];new=load('course')['questions'][R.QID];self.assertEqual(new,R.D['question_after'])
        for k in ['id','question_id','family_id','knowledge_ids','prompt','answer','accepted','type','grading','purpose','material_id','verification_status']:self.assertEqual(new[k],old[k],k)
        self.assertNotEqual(new['version'],old['version']);self.assertEqual(new[R.KEY]['previous_question'],old);self.assertFalse(new[R.KEY]['human_reviewed']);self.assertFalse(new.get('review'));self.assertEqual(new['type'],'open');self.assertEqual(new['grading'],'PENDING_REVIEW')
        self.assertIn('no longer',new['rubric'][0]);self.assertIn('钻孔工具',new['explain']);self.assertIn('禁止购买',new['explain'])
    def test_original_two_examples_remain_complete_while_four_maps_reconstruct_every_character(self):
        g=load('teaching')['guides'][R.KID];self.assertEqual(g,R.D['guide_after']);self.assertEqual((len(g['examples']),sum(len(e['steps']) for e in g['examples'])),(4,16))
        for i,old in enumerate(R.B['guide_before']['examples']):
            now=deepcopy(g['examples'][i]);now.pop('sentence_maps');self.assertEqual(now,old)
        for e in g['examples']:
            self.assertEqual(len(e['sentence_maps']),1)
            for m in e['sentence_maps']:self.assertEqual(''.join(p['text'] for p in m['parts']),m['sentence']);self.assertTrue(all(p['role'] and p['note'] for p in m['parts']))
        m=load('teaching')['meta'];self.assertEqual((m['lessons'],m['worked_examples'],m['mapped_sentences'],m['sentence_parts'],m['contextual_glosses']),(110,236,54,295,46))
    def test_homepage_concept_and_new_examples_preserve_scope_without_blanket_clause_deletion(self):
        g=R.D['guide_after'];self.assertIn('先辨认各个主从层级',g['concepts'][0]['body']);self.assertIn('占位',g['concepts'][0]['body']);self.assertNotIn('把从句、插入语、较长的介词短语暂时括起来',g['concepts'][0]['body'])
        for term in ['Five knew','three still thought','不是只从not all','没有测用电量','不是已经证明新灯更费电']:self.assertIn(term,json.dumps(g,ensure_ascii=False))
        self.assertEqual(R.D['source']['printed_pages'],[20,21,22,33]);self.assertEqual(R.D['source']['pdf_pages'],[23,24,25,36]);self.assertFalse(g['human_reviewed']);self.assertEqual(g['extension_scope']['new_formal_questions'],0)
    def test_old_and_new_states_repeat_without_mutating_input(self):
        for kind in ['kb','course','teaching']:
            fn=getattr(R,'project_'+kind);d=load(kind);saved=deepcopy(d);old=fn(d,False);self.assertEqual(fn(d,True),d);self.assertEqual(fn(old,True),d);self.assertEqual(fn(old,False),old);self.assertEqual(d,saved)
        q=[deepcopy(R.D['question_after'])];self.assertEqual(R.revise_source_question(q),q)
    def test_partial_question_card_or_guide_revisions_fail_before_mutation(self):
        for kind in ['kb','course','teaching']:
            for mode in ['body','version','missing','duplicate']:
                d=load(kind)
                if kind=='course':
                    q=d['questions'][R.QID]
                    if mode=='body':q['rubric']=[]
                    elif mode=='version':q['version']='1'
                    elif mode=='missing':d['questions'].pop(R.QID)
                    else:d['lessons'].append(deepcopy(R.lesson_after()))
                elif kind=='kb':
                    row=R.target(d['entries'])
                    if mode=='body':row['rules']=['drift']
                    elif mode=='version':row.pop(R.KEY)
                    elif mode=='missing':d['entries'].remove(row)
                    else:d['entries'].append(deepcopy(row))
                else:
                    if mode=='body':d['guides'][R.KID]['examples'][2]['answer']+=' drift'
                    elif mode=='version':d['version']='unknown'
                    elif mode=='missing':d['guides'].pop(R.KID)
                    else:d['guides']['unexpected']=deepcopy(R.D['guide_after'])
                before=deepcopy(d)
                with self.assertRaises(ValueError,msg=kind+mode):getattr(R,'project_'+kind)(d,True)
                self.assertEqual(d,before)
        q=[R.source_question_plain()];q[0]['answer']='drift';before=deepcopy(q)
        with self.assertRaises(ValueError):R.revise_source_question(q)
        self.assertEqual(q,before)
    def test_unrelated_data_drift_is_not_hidden_and_app_code_is_unchanged(self):
        from physics_sensor_scope import baseline_runtime_bytes
        for p,h in R.B['unchanged_files'].items():self.assertEqual(hashlib.sha256(baseline_runtime_bytes(p,english_plan_baseline_bytes(p,(ROOT/p).read_bytes()))).hexdigest(),h,p)
        for kind in FILES:
            d=load(kind)
            if kind=='kb':d['entries'][0]['what']+=' drift'
            elif kind=='course':d['questions']['CX-WRITE-0002-01']['answer']+=' drift'
            elif kind=='teaching':d['guides']['WRITE-0002']['hook']+=' drift'
            else:d['questions'][0]['stem']+=' drift'
            with self.assertRaises(ValueError):project(d,kind)
    def test_nine_narrow_refresh_paths_builders_and_restored_reference_refresh_are_idempotent(self):
        paths=['js/data/'+f for f in FILES.values()]+['js/data/scienceGuides.js','docs/content/content_manifest.json','docs/content/课程目录.md','tools/qb/id_lock.json'];before={p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in paths}
        flags=['reading-sentences','writing-structure','writing-openings','basic-questions','question-tags','future-past','eight-patterns','foundation-lessons','knowledge-consistency'];commands=[['tools/build_kb.py'],['tools/build_qb.py']]+[['tools/build_course_content.py','--refresh-'+f+'-only'] for f in flags]+[['tools/build_teaching_guides.py'],['tools/refresh_restored_practice.py','--check'],['tools/refresh_restored_practice.py']]
        for args in commands:
            r=subprocess.run([sys.executable,'-B']+args,cwd=ROOT,capture_output=True,text=True);self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(before,{p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in paths})
    def test_changed_reference_or_old_lesson_with_new_question_blocks_all_output_writes(self):
        import build_course_content as C
        for mode in ['explain','partial']:
            with tempfile.TemporaryDirectory() as tmp:
                root=Path(tmp);(root/'js/data').mkdir(parents=True);(root/'docs/content').mkdir(parents=True)
                for kind,var in [('kb','KNOWLEDGE_BASE'),('course','COURSE_CONTENT')]:
                    d=load(kind)
                    if kind=='course':
                        if mode=='explain':d['questions'][R.QID]['explain']='unexpected change'
                        else:d['questions'][R.QID]=deepcopy(R.B['question_before'])
                    (root/'js/data'/FILES[kind]).write_text('window.'+var+' = '+json.dumps(d,ensure_ascii=False)+';')
                before={str(p):p.read_bytes() for p in root.rglob('*') if p.is_file()};oldroot,oldargs=C.ROOT,sys.argv
                try:
                    C.ROOT=root;sys.argv=['build_course_content.py','--refresh-reading-sentences-only']
                    with self.assertRaises(ValueError):C.main()
                finally:C.ROOT,sys.argv=oldroot,oldargs
                self.assertEqual(before,{str(p):p.read_bytes() for p in root.rglob('*') if p.is_file()})
if __name__=='__main__':unittest.main(verbosity=2)
