from english_plan_scope import baseline_runtime_bytes as english_plan_baseline_bytes
"""Whole-baseline preservation, source coherence and safe writing-guide refresh."""
from pathlib import Path
from copy import deepcopy
import hashlib,json,re,subprocess,sys,tempfile,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import writing_openings as W
from writing_openings_scope import project,baseline_source
FILES={'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
from writing_structure_scope import project as before_structure
def load(kind):return before_structure(json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/FILES[kind]).read_text(),maxsplit=1)[1].strip().rstrip(';')),kind)
class WritingOpenings(unittest.TestCase):
    def test_only_one_card_and_mirror_change_and_one_guide_is_added(self):
        for kind in FILES:self.assertEqual(W.canonical(project(load(kind),kind)),W.B['sha256'][kind])
        self.assertEqual(len(W.D['fields']),15);self.assertEqual(len(load('kb')['entries']),244)
        self.assertEqual(len(load('course')['lessons']),244);self.assertEqual(len(load('course')['questions']),520)
        self.assertEqual(len(load('bank')['questions']),303)
    def test_actual_author_source_matches_all_revisions_and_all_other_cards_survive(self):
        code='import sys,json;sys.path.insert(0,"tools");import build_kb;print(json.dumps(build_kb.load_entries()[0],ensure_ascii=False))'
        rows=json.loads(subprocess.check_output([sys.executable,'-B','-c',code],cwd=ROOT,text=True))
        self.assertEqual(W.target(rows),W.source_after());self.assertEqual(W.canonical(baseline_source(rows)),W.B['source_sha256'])
        self.assertEqual(W.target(load('kb')['entries']),W.knowledge_after());self.assertEqual(W.target(load('course')['lessons']),W.lesson_after())
    def test_original_two_examples_keep_text_and_positions_then_three_new_situations_follow(self):
        g=load('teaching')['guides'][W.KID];self.assertEqual(g,W.D['guide'])
        self.assertEqual((len(g['examples']),sum(len(e['steps']) for e in g['examples'])),(5,21))
        for i,old in enumerate(W.B['source_before']['examples']):
            self.assertEqual(g['examples'][i]['problem'],old['en']+'\n'+old['zh'])
            for k in ['en','zh']:self.assertEqual(W.knowledge_after()['examples'][i][k],old[k])
        for e in g['examples']:
            self.assertTrue(e['problem'] and e['answer'] and e['transfer']);self.assertEqual(len(e['sentence_maps']),1)
            for m in e['sentence_maps']:
                self.assertEqual(''.join(p['text'] for p in m['parts']),m['sentence']);self.assertTrue(all(p['role'] and p['note'] for p in m['parts']))
        self.assertEqual((load('teaching')['meta']['lessons'],load('teaching')['meta']['worked_examples'],load('teaching')['meta']['mapped_sentences'],load('teaching')['meta']['sentence_parts'],load('teaching')['meta']['contextual_glosses']),(110,234,50,264,44))
    def test_given_information_and_nonunique_register_choices_are_explicit(self):
        g=W.D['guide'];text=json.dumps(g,ensure_ascii=False)
        self.assertIn('本周五下午',g['examples'][4]['problem']);self.assertIn('同一时间',g['examples'][4]['problem']);self.assertIn('校内活动中心负责人',g['examples'][3]['problem'])
        for term in ['不自行','非唯一','I want to','I am a student who','正式掌握']:self.assertIn(term,text)
        self.assertIsInstance(g['source'],str);self.assertFalse(g['human_reviewed']);self.assertEqual(W.D['source']['printed_pages'],[25,26,62]);self.assertEqual(W.D['source']['pdf_pages'],[28,29,65])
    def test_original_open_question_and_all_questions_materials_bindings_are_unchanged(self):
        c=load('course');old=project(c,'course');self.assertEqual(c['questions'],old['questions']);self.assertEqual(c['materials'],old['materials']);self.assertEqual(c['day_bindings'],old['day_bindings'])
        self.assertEqual(c['questions']['CX-WRITE-0002-01'],W.B['question']);self.assertEqual(W.B['question']['type'],'open');self.assertEqual(W.B['question']['grading'],'PENDING_REVIEW')
        self.assertEqual(W.lesson_after()['question_ids'],['CX-WRITE-0002-01']);self.assertEqual(W.D['record']['new_formal_assessment_questions'],0)
        self.assertEqual(hashlib.sha256((ROOT/'tools/qb/id_lock.json').read_bytes()).hexdigest(),W.B['id_lock_sha256'])
        from physics_sensor_scope import baseline_runtime_bytes
        for path,h in W.B['runtime_sha256'].items():self.assertEqual(hashlib.sha256(baseline_runtime_bytes(path,english_plan_baseline_bytes(path,(ROOT/path).read_bytes()))).hexdigest(),h,path)
    def test_known_old_and_new_states_are_repeatable_and_do_not_mutate_inputs(self):
        for kind in ['kb','course','teaching']:
            fn=getattr(W,'project_'+kind);current=load(kind);saved=deepcopy(current);old=fn(current,False)
            self.assertEqual(fn(current,True),current);self.assertEqual(fn(old,True),current);self.assertEqual(fn(old,False),old);self.assertEqual(current,saved)
        rows=[W.source_after()];self.assertEqual(W.carry_revisions(rows),rows)
    def test_partial_or_duplicate_source_mirror_and_guide_fail_atomically(self):
        for kind in ['kb','course','teaching']:
            for mode in ['field','record','missing','duplicate']:
                d=load(kind)
                if kind=='teaching':
                    if mode=='field':d['guides'][W.KID]['examples'][4]['answer']+=' drift'
                    elif mode=='record':d['sources'][-1]['scope']+=' drift'
                    elif mode=='missing':d['guides'].pop(W.KID)
                    else:d['guides']['unexpected']=deepcopy(W.D['guide'])
                else:
                    rows=d['entries' if kind=='kb' else 'lessons'];r=W.target(rows)
                    if mode=='field':r['rules']=['drift']
                    elif mode=='record':r.pop(W.KEY)
                    elif mode=='missing':rows.remove(r)
                    else:rows.append(deepcopy(r))
                saved=deepcopy(d)
                with self.assertRaises(ValueError,msg=kind+mode):getattr(W,'project_'+kind)(d,True)
                self.assertEqual(d,saved)
        rows=[W.source_after()];rows[0]['rules']=['drift'];saved=deepcopy(rows)
        with self.assertRaises(ValueError):W.carry_revisions(rows)
        self.assertEqual(rows,saved)
    def test_strict_inverse_rejects_any_unrelated_source_or_data_drift(self):
        for kind in FILES:
            d=load(kind)
            if kind=='kb':d['entries'][0]['what']+=' drift'
            elif kind=='course':next(iter(d['questions'].values()))['answer']+=' drift'
            elif kind=='teaching':d['guides']['GRAM-0001']['hook']+=' drift'
            else:d['questions'][0]['stem']+=' drift'
            saved=deepcopy(d)
            with self.assertRaises(ValueError):project(d,kind)
            self.assertEqual(d,saved)
    def test_seven_narrow_refresh_paths_and_all_generators_reproduce_identical_outputs(self):
        files=['js/data/'+f for f in FILES.values()]+['js/data/scienceGuides.js','docs/content/content_manifest.json','docs/content/课程目录.md','docs/recovery/teaching-build.json','tools/qb/id_lock.json'];before={f:(ROOT/f).read_bytes() for f in files}
        flags=['writing-openings','basic-questions','question-tags','future-past','eight-patterns','foundation-lessons','knowledge-consistency']
        commands=[['tools/build_kb.py'],['tools/build_qb.py']]+[['tools/build_course_content.py','--refresh-'+f+'-only'] for f in flags]+[['tools/build_teaching_guides.py']]
        for args in commands:
            r=subprocess.run([sys.executable,'-B']+args,cwd=ROOT,capture_output=True,text=True);self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(before,{f:(ROOT/f).read_bytes() for f in files})
    def test_bad_original_question_blocks_every_narrow_output_before_any_write(self):
        import build_course_content as C
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);(root/'js/data').mkdir(parents=True);(root/'docs/content').mkdir(parents=True)
            for kind,var in [('kb','KNOWLEDGE_BASE'),('course','COURSE_CONTENT')]:
                d=load(kind)
                if kind=='course':d['questions']['CX-WRITE-0002-01']['answer']='unexpected rewrite'
                (root/'js/data'/FILES[kind]).write_text('window.'+var+' = '+json.dumps(d,ensure_ascii=False)+';')
            before={str(p):p.read_bytes() for p in root.rglob('*') if p.is_file()};oldroot,oldargs=C.ROOT,sys.argv
            try:
                C.ROOT=root;sys.argv=['build_course_content.py','--refresh-writing-openings-only']
                with self.assertRaises(ValueError):C.main()
            finally:C.ROOT,sys.argv=oldroot,oldargs
            self.assertEqual(before,{str(p):p.read_bytes() for p in root.rglob('*') if p.is_file()})
if __name__=='__main__':unittest.main(verbosity=2)
