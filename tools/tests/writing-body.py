from english_plan_scope import baseline_runtime_bytes as english_plan_baseline_bytes
"""Bounded source consistency, exact previous data, and serial rebuild contracts."""
from copy import deepcopy
from pathlib import Path
import hashlib,json,re,subprocess,sys,tempfile,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import writing_body as I
from writing_body_scope import project,baseline_source,baseline_english_bytes
FILES={'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
from writing_closings_scope import project as before_closings, baseline_english_bytes as before_closings_bytes
def load(kind):return before_closings(json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/FILES[kind]).read_text(),maxsplit=1)[1].strip().rstrip(';')),kind)
class WritingBodyConsistency(unittest.TestCase):
    def test_thirteen_fields_and_course_mirror_with_exact_previous_global_data(self):
        self.assertEqual(len(I.D['fields']),13)
        for kind in FILES:self.assertEqual(I.canonical(project(load(kind),kind)),I.B['sha256'][kind])
        self.assertEqual(I.target(load('kb')['entries']),I.knowledge_after());self.assertEqual(I.target(load('course')['lessons']),I.lesson_after())
        self.assertEqual(I.lesson_after()['title'],I.knowledge_after()['nameCn']);self.assertEqual(I.lesson_after()['title'],I.B['course_before']['title'])
        self.assertIn('|WRITE-0003|'+I.knowledge_after()['nameCn']+'|1|',(ROOT/'docs/content/课程目录.md').read_text())
        self.assertEqual((len(load('kb')['entries']),len(load('course')['questions']),len(load('bank')['questions'])),(244,520,303))
    def test_original_author_file_is_corrected_and_unrelated_authored_cards_unchanged(self):
        code='import sys,json;sys.path.insert(0,"tools");import build_kb;print(json.dumps(build_kb.load_entries()[0],ensure_ascii=False))'
        rows=json.loads(subprocess.check_output([sys.executable,'-B','-c',code],cwd=ROOT,text=True));self.assertEqual(I.target(rows),I.source_after());self.assertEqual(I.canonical(baseline_source(rows)),I.B['source_sha256'])
        for f in I.D['fields']:self.assertEqual(I.D['record']['previous_fields'][f['field']],f['before'])
        for a,b in zip(I.B['source_before']['examples'],I.source_after()['examples']):
            for k in ['en','zh']:self.assertEqual(a[k],b[k])
    def test_original_open_question_materials_complete_guide_and_app_code_preserved(self):
        course=load('course');self.assertEqual(I.target(course['lessons'])['question_ids'],list(I.B['questions']));self.assertEqual(len(I.B['questions']),1)
        for qid,q in I.B['questions'].items():self.assertEqual(course['questions'][qid],q);self.assertEqual(q['type'],'open');self.assertEqual(q['purpose'],'PRACTICE');self.assertEqual(q['grading'],'PENDING_REVIEW')
        old=project(course,'course');self.assertEqual(course['materials'],old['materials']);self.assertEqual(course['day_bindings'],old['day_bindings'])
        self.assertEqual(load('teaching')['guides'][I.KID],I.B['guide_before']);self.assertEqual((load('teaching')['meta']['lessons'],load('teaching')['meta']['worked_examples']),(110,236))
        for p,h in I.B['unchanged_files'].items():self.assertEqual(hashlib.sha256(before_closings_bytes(p,english_plan_baseline_bytes(p,(ROOT/p).read_bytes()))).hexdigest(),h,p)
    def test_task_specific_sentence_count_and_cohesion_do_not_become_universal_score_rules(self):
        s=json.dumps(I.source_after(),ensure_ascii=False)
        for term in ['不必句句加连接词','不等于正文必须机械按题干顺序','不擅自添加奖品','两句仅','固定11/15']:
            self.assertIn(term,s+I.lesson_after()['practice_goal'])
        self.assertEqual(I.D['source']['printed_pages'],[25,26,62]);self.assertEqual(I.D['source']['pdf_pages'],[28,29,65]);self.assertFalse(I.D['record']['human_reviewed'])
        self.assertEqual([I.D['record'][k] for k in ['new_guides','new_examples','new_questions']],[0,0,0])
        self.assertIn('写两句',I.B['questions']['CX-WRITE-0003-01']['prompt']);self.assertIn('每点套两句',I.B['guide_before']['concepts'][2]['title'])
    def test_projection_repeats_and_does_not_mutate_inputs(self):
        for kind in ['kb','course']:
            fn=getattr(I,'project_'+kind);d=load(kind);saved=deepcopy(d);old=fn(d,False);self.assertEqual(fn(d,True),d);self.assertEqual(fn(old,True),d);self.assertEqual(fn(old,False),old);self.assertEqual(d,saved)
        rows=[I.source_after()];self.assertEqual(I.carry_revisions(rows),[I.source_after()])
    def test_partial_revisions_fail_without_mutation(self):
        for kind in ['kb','course']:
            for mode in ['body','record','missing','duplicate']:
                d=load(kind);rows=d['entries' if kind=='kb' else 'lessons'];row=I.target(rows)
                if mode=='body':row['rules']=['unreviewed']
                elif mode=='record':row.pop(I.KEY)
                elif mode=='missing':rows.remove(row)
                else:rows.append(deepcopy(row))
                saved=deepcopy(d)
                with self.assertRaises(ValueError,msg=kind+mode):getattr(I,'project_'+kind)(d,True)
                self.assertEqual(d,saved)
        rows=[I.source_after()];rows[0]['nameCn']='other';saved=deepcopy(rows)
        with self.assertRaises(ValueError):I.carry_revisions(rows)
        self.assertEqual(rows,saved)
    def test_strict_inverse_rejects_unrelated_changes_not_just_count_drift(self):
        for kind in FILES:
            d=load(kind)
            if kind=='kb':d['entries'][0]['what']+=' drift'
            elif kind=='course':d['questions']['CX-WRITE-0002-01']['answer']+=' drift'
            elif kind=='teaching':d['guides'][I.KID]['examples'][0]['answer']+=' drift'
            else:d['questions'][0]['stem']+=' drift'
            saved=deepcopy(d)
            with self.assertRaises(ValueError):project(d,kind)
            self.assertEqual(saved,d)
    def test_exact_byte_inverse_keeps_old_science_fingerprints_and_rejects_other_edits(self):
        for p,f in I.B['english_serialization'].items():
            raw=english_plan_baseline_bytes(p,(ROOT/p).read_bytes());old=baseline_english_bytes(p,raw);self.assertEqual(hashlib.sha256(old).hexdigest(),f['before_sha256']);self.assertEqual(baseline_english_bytes(p,old),old)
            for bad in [raw+b'\n',raw.replace('window.'.encode(),b'window. ',1),raw.replace(b'"id": "',b'"id": "DRIFT-',1)]:
                with self.assertRaises((ValueError,KeyError)):baseline_english_bytes(p,bad)
        self.assertEqual(baseline_english_bytes('js/core/store.js',b'unrelated'),b'unrelated')
    def test_eleven_narrow_paths_and_builders_preserve_current_output_bytes(self):
        paths=['js/data/'+f for f in FILES.values()]+['js/data/scienceGuides.js','docs/content/content_manifest.json','docs/content/课程目录.md','tools/qb/id_lock.json'];before={p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in paths}
        flags=['writing-body','reading-inference','reading-sentences','writing-structure','writing-openings','basic-questions','question-tags','future-past','eight-patterns','foundation-lessons','knowledge-consistency']
        commands=[['tools/build_kb.py'],['tools/build_qb.py']]+[['tools/build_course_content.py','--refresh-'+f+'-only'] for f in flags]+[['tools/build_teaching_guides.py'],['tools/refresh_restored_practice.py','--check'],['tools/refresh_restored_practice.py']]
        for args in commands:
            r=subprocess.run([sys.executable,'-B']+args,cwd=ROOT,capture_output=True,text=True);self.assertEqual(r.returncode,0,' '.join(args)+'\n'+r.stderr)
        self.assertEqual(before,{p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in paths})
    def test_original_question_or_partial_metadata_blocks_all_output_writes(self):
        import build_course_content as C
        for mode in ['question','meta','title']:
            with tempfile.TemporaryDirectory() as tmp:
                root=Path(tmp);(root/'js/data').mkdir(parents=True);(root/'docs/content').mkdir(parents=True)
                for kind,var in [('kb','KNOWLEDGE_BASE'),('course','COURSE_CONTENT')]:
                    d=load(kind)
                    if kind=='course':
                        if mode=='question':d['questions'][list(I.B['questions'])[-1]]['explain']='unreviewed'
                        elif mode=='meta':d['meta']=deepcopy(I.B['course_meta'])
                        else:I.target(d['lessons'])['title']='Unreviewed title'
                    (root/'js/data'/FILES[kind]).write_text('window.'+var+' = '+json.dumps(d,ensure_ascii=False)+';')
                before={str(p):p.read_bytes() for p in root.rglob('*') if p.is_file()};oldroot,oldargs=C.ROOT,sys.argv
                try:
                    C.ROOT=root;sys.argv=['build_course_content.py','--refresh-writing-body-only']
                    with self.assertRaises(ValueError):C.main()
                finally:C.ROOT,sys.argv=oldroot,oldargs
                self.assertEqual(before,{str(p):p.read_bytes() for p in root.rglob('*') if p.is_file()})
if __name__=='__main__':unittest.main(verbosity=2)
