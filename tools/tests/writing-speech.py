"""Bounded speech process module: source, provenance, exact data scope and serial rebuilds."""
from pathlib import Path
from copy import deepcopy
import hashlib,json,re,subprocess,sys,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import writing_speech as I
from writing_continuation_reading_scope import project as before_continuation, baseline_source as source_before_continuation, baseline_english_bytes as bytes_before_continuation
FILES={'kb':'knowledgeBase.js','course':'courseContent.js','teaching':'teachingGuides.js','bank':'questionBank.js'}
def load(kind):return before_continuation(json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/FILES[kind]).read_text(),maxsplit=1)[1].strip().rstrip(';')),kind)
def inverse(d,kind):
    out=getattr(I,'project_'+kind)(d,False) if kind!='bank' else deepcopy(d)
    if I.canonical(out)!=I.B['sha256'][kind]:raise ValueError('Unrelated speech scope drift: '+kind)
    return out
class SpeechProcess(unittest.TestCase):
    def test_exact_global_inverse_and_existing_inventory(self):
        for kind in FILES:self.assertEqual(I.canonical(inverse(load(kind),kind)),I.B['sha256'][kind])
        self.assertEqual((len(load('kb')['entries']),len(load('course')['questions']),len(load('bank')['questions'])),(244,520,303))
        self.assertEqual((len(load('teaching')['guides']),len(inverse(load('teaching'),'teaching')['guides'])),(112,111))
    def test_source_fields_preserve_short_examples_and_ids(self):
        import subprocess
        code='import sys,json;sys.path.insert(0,"tools");import build_kb;print(json.dumps(build_kb.load_entries()[0],ensure_ascii=False))'
        rows=source_before_continuation(json.loads(subprocess.check_output([sys.executable,'-B','-c',code],cwd=ROOT,text=True)))
        row=I.target(rows);self.assertEqual(row,I.source_after());row.clear();row.update(deepcopy(I.B['source_before']));self.assertEqual(I.canonical(rows),I.B['source_sha256'])
        self.assertEqual(len(I.D['fields']),15);self.assertEqual(I.target(load('kb')['entries']),I.knowledge_after());self.assertEqual(I.target(load('course')['lessons']),I.lesson_after())
        for old,new in zip(I.B['source_before']['examples'],I.source_after()['examples']):
            for key in ('en','zh'):self.assertEqual(old[key],new[key])
    def test_all_original_questions_materials_and_bindings_are_untouched(self):
        c=load('course');b=inverse(c,'course');self.assertEqual(c['questions'],b['questions']);self.assertEqual(c['materials'],b['materials']);self.assertEqual(c['day_bindings'],b['day_bindings']);self.assertEqual(c['materials']['CW-07'],I.B['material'])
        self.assertEqual(I.target(c['lessons'])['question_ids'],list(I.B['questions']))
        for q in I.B['questions'].values():self.assertEqual((q['type'],q['purpose'],q['grading']),('open','PRACTICE','PENDING_REVIEW'))
    def test_guides_are_additive_and_metadata_exact(self):
        t=load('teaching');old=inverse(t,'teaching');self.assertEqual({k:v for k,v in t['guides'].items() if k!=I.KID},old['guides']);self.assertEqual(t['example_supplements'],old['example_supplements']);self.assertEqual(t['guides'][I.KID],I.D['guide'])
        self.assertEqual([t['meta'][k] for k in ('lessons','worked_examples','mapped_sentences','sentence_parts','contextual_glosses')],[112,242,62,324,46])
    def test_process_depth_positions_and_maps(self):
        self.assertEqual(len(I.D['guide']['contrasts']),2)
        e=I.D['guide']['examples'];self.assertEqual([len(x['steps']) for x in e],[7,7,7]);self.assertEqual(sum(len(x['sentence_maps']) for x in e),4)
        for i,old in enumerate(I.B['source_before']['examples']):self.assertTrue(e[i]['problem'].startswith('原短例保留：'+old['en']+'\n原译：'+old['zh']+'\n'))
        for ex in e:
            body=ex['problem']+ex['answer']+''.join(s['body'] for s in ex['steps'])
            for m in ex['sentence_maps']:self.assertEqual(''.join(p['text'] for p in m['parts']),m['sentence']);self.assertIn(m['sentence'],body);self.assertTrue(all(p['role'] and p['note'] for p in m['parts']))
        self.assertEqual(e[2]['answer'],'原CW-07参考全文（非唯一）：\n'+I.B['material']['model'])
    def test_exposure_mapping_is_exact_and_only_third_example_reveals_original_answers(self):
        g=I.D['guide'];self.assertEqual(g['review_question_ids'],list(I.B['questions']));self.assertEqual(g['example_review_question_ids'],[[],[],list(I.B['questions'])]);self.assertEqual(g['material_review_question_ids'],{'CW-07':list(I.B['questions'])})
        for q in I.B['questions'].values():
            self.assertIn(q['answer'],json.dumps(g['examples'][2],ensure_ascii=False).replace('\\n','\n'))
            for e in g['examples'][:2]:self.assertNotIn(q['answer'],json.dumps(e,ensure_ascii=False).replace('\\n','\n'))
    def test_limits_no_new_questions_or_false_certification(self):
        d=I.D;self.assertEqual([d['record'][k] for k in ('new_guides','new_examples','new_questions','new_formal_assessment_questions')],[1,3,0,0]);self.assertFalse(d['record']['human_reviewed']);self.assertIn('not exact recovery',d['source']['use']);self.assertIn('不强制2–3点',json.dumps(I.source_after(),ensure_ascii=False));self.assertNotIn('≥11/15',json.dumps({k:v for k,v in I.source_after().items() if k!=I.KEY},ensure_ascii=False))
    def test_projectors_idempotent_and_do_not_mutate(self):
        for k in ('kb','course','teaching'):
            fn=getattr(I,'project_'+k);d=load(k);saved=deepcopy(d);old=fn(d,False);self.assertEqual(fn(old,True),d);self.assertEqual(fn(d,True),d);self.assertEqual(fn(old,False),old);self.assertEqual(d,saved)
    def test_unknown_partial_states_fail_closed_without_mutation(self):
        for kind in ('kb','course','teaching'):
            for mode in ('body','missing','unrelated'):
                d=load(kind)
                if kind=='teaching':
                    if mode=='body':d['guides'][I.KID]['hook']+=' drift'
                    elif mode=='missing':d['guides'].pop(I.KID)
                    else:d['guides']['WRITE-0003']['hook']+=' drift'
                else:
                    rows=d['entries' if kind=='kb' else 'lessons'];r=I.target(rows)
                    if mode=='body':r['what']+=' drift'
                    elif mode=='missing':rows.remove(r)
                    else:rows[0]['what']+=' drift'
                saved=deepcopy(d)
                with self.assertRaises(ValueError):inverse(d,kind)
                self.assertEqual(d,saved)
    def test_original_question_or_material_drift_blocks_course_projection(self):
        for mode in ('question','material'):
            d=load('course')
            if mode=='question':d['questions']['CW-07-Q01']['answer']+=' drift'
            else:d['materials']['CW-07']['model']+=' drift'
            saved=deepcopy(d)
            with self.assertRaises(ValueError):I.project_course(d,True)
            self.assertEqual(d,saved)
    def test_frozen_byte_serialization_inverse(self):
        for path,f in I.B['english_serialization'].items():
            raw=bytes_before_continuation(path,(ROOT/path).read_bytes()).decode();self.assertTrue(raw.startswith(f['prefix']) and raw.endswith(f['suffix']));data=json.loads(raw[len(f['prefix']):-len(f['suffix'])]);kind={v:k for k,v in FILES.items()}[Path(path).name];old=inverse(data,kind);serialize=lambda d:f['prefix']+json.dumps(d,ensure_ascii=False,**f['format'])+f['suffix'];self.assertEqual(serialize(data),raw);self.assertEqual(hashlib.sha256(serialize(old).encode()).hexdigest(),f['before_sha256'])
    def test_serial_builder_paths_preserve_final_output_bytes(self):
        paths=['js/data/'+f for f in FILES.values()]+['js/data/scienceGuides.js','docs/content/content_manifest.json','docs/content/课程目录.md','tools/qb/id_lock.json'];before={p:(ROOT/p).read_bytes() for p in paths}
        for command in [['tools/build_kb.py'],['tools/build_course_content.py','--refresh-writing-speech-only'],['tools/build_teaching_guides.py']]:
            r=subprocess.run([sys.executable,'-B']+command,cwd=ROOT,capture_output=True,text=True);self.assertEqual(r.returncode,0,r.stderr+r.stdout[-1000:])
        self.assertEqual(before,{p:(ROOT/p).read_bytes() for p in paths})
if __name__=='__main__':unittest.main(verbosity=2)
