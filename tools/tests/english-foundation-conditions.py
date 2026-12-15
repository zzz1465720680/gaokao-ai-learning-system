"""Scope, history, semantic-boundary and atomic provenance checks for this packet."""
from pathlib import Path
from copy import deepcopy
import hashlib
import json
import re
import subprocess
import sys
import unittest
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content import english_foundation_conditions as C
from nonfinite_recovery_scope import baseline_question_view
from natural_candidates_scope import baseline_lock_bytes
FIX=json.loads((Path(__file__).parent/'fixtures/english_foundation_baseline.json').read_text())

def sha(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def data(name):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/name).read_text(),maxsplit=1)[1].strip().rstrip(';'))
def sources(kind):
    code=('import build_kb as b; rows,_,_=b.load_entries(); print(json.dumps(rows,ensure_ascii=False))' if kind=='kb' else 'import build_qb as b; qs,_,_=b.load_questions(); k=json.loads(Path("tools/qb/topics.json").read_text())["knowledge_to_topic"]; lock=json.loads(Path("tools/qb/id_lock.json").read_text()); print(json.dumps(b.assign_ids(qs,k,lock),ensure_ascii=False))')
    return json.loads(subprocess.check_output([sys.executable,'-B','-c','import sys,json;from pathlib import Path;sys.path.insert(0,"tools");'+code],cwd=ROOT,text=True))
from knowledge_consistency_scope import baseline_source, baseline_course
from eight_pattern_scope import baseline_kb as before_eight_kb
from time_perspective_scope import baseline_questions as before_time_questions, baseline_bank as before_time_bank
BK=baseline_source(sources('kb'));BQ=before_time_questions(sources('question'));KB=before_eight_kb(data('knowledgeBase.js'));QB=before_time_bank(data('questionBank.js'));COURSE=baseline_course(data('courseContent.js'))
KIDS={'GRAM-0001','GRAM-0002','GRAM-0004'}
QIDS={s['entity_id'] for s in C.DOCUMENT['revisions'] if s['kind']=='question'}

def unannotated(rows,kind):
    out=deepcopy(rows)
    for owner in out:
        if C.KEY in owner:
            if kind=='question':
                owner['version']=owner[C.KEY][0]['previous_version'];owner.pop('correction_note',None)
            del owner[C.KEY];del owner['foundation_condition_version']
    return out

def original_course():
    out=deepcopy(COURSE)
    out['meta']['version']='content-20260920-v1'
    mapping={'rules':'rules','conditions':'conditions','formula':'formula','vsSimilar':'comparisons','negatives':'negative_examples'}
    for spec in C.DOCUMENT['revisions']:
        if spec['kind']!='kb':continue
        lesson=next(l for l in out['lessons'] if l['id']==spec['entity_id'])
        for field in spec['fields']:
            if field['path'][0] in mapping:lesson[mapping[field['path'][0]]]=deepcopy(field['before'])
        lesson['version']='content-20260920-v1'
        del lesson[C.KEY];del lesson['foundation_condition_version']
    return out


def invalid_version_inputs():
    cases=[
        ('updated_unknown_late_version',False,'version','unrecognized-future-content-version'),
        ('updated_unknown_late_revision',False,'foundation_condition_version','unrecognized-other-revision'),
        ('updated_missing_late_version',False,'version',None),
        ('updated_missing_late_revision',False,'foundation_condition_version',None),
        ('updated_old_late_version',False,'version','content-20260920-v1'),
        ('old_unknown_late_version',True,'version','unrecognized-future-content-version'),
        ('old_missing_late_version',True,'version',None),
        ('old_unknown_late_revision',True,'foundation_condition_version','unrecognized-other-revision'),
        ('old_unproven_known_revision',True,'foundation_condition_version',C.VERSION),
        ('old_empty_revision_list',True,C.KEY,[]),
        ('updated_missing_provenance',False,C.KEY,None),
        ('updated_empty_provenance',False,C.KEY,[]),
    ]
    for name,old,key,value in cases:
        out=original_course() if old else deepcopy(COURSE)
        lesson=next(l for l in out['lessons'] if l['id']=='GRAM-0004')
        if value is None:lesson.pop(key,None)
        else:lesson[key]=deepcopy(value)
        yield name,out
    for old in [False,True]:
        for version in ['unrecognized-future-content-version',None]:
            out=original_course() if old else deepcopy(COURSE)
            if version is None:out['meta'].pop('version')
            else:out['meta']['version']=version
            yield ('old' if old else 'updated')+'_global_'+str(version),out
    for name in ['old_meta_updated_lessons','updated_meta_old_lessons','conflicting_late_record','extra_late_record']:
        out=original_course() if name=='updated_meta_old_lessons' else deepcopy(COURSE)
        lesson=next(l for l in out['lessons'] if l['id']=='GRAM-0004')
        if name=='old_meta_updated_lessons':out['meta']['version']='content-20260920-v1'
        elif name=='updated_meta_old_lessons':out['meta']['version']=COURSE['meta']['version']
        elif name=='conflicting_late_record':lesson[C.KEY][0]['version']='unrecognized-other-revision'
        else:lesson[C.KEY].append({'id':'unrecognized-other-revision','version':'future'})
        yield name,out


class FoundationConditions(unittest.TestCase):
    def test_original_ids_order_options_and_answers_preserved(self):
        self.assertEqual([e['id'] for e in BK],FIX['knowledge_ids'])
        self.assertEqual([q['question_id'] for q in BQ],FIX['question_ids'])
        self.assertEqual(sha([[q['question_id'],q['correct_answer'],q['options']] for q in baseline_question_view(BQ)]),FIX['answer_options_sha256'])
        self.assertEqual(hashlib.sha256(baseline_lock_bytes((ROOT/'tools/qb/id_lock.json').read_bytes())).hexdigest(),FIX['id_lock_sha256'])
    def test_unrelated_sources_and_course_objects_identical(self):
        self.assertEqual(sha([q for q in baseline_question_view(BQ) if q['question_id'] not in QIDS]),FIX['unchanged_question_sha256'])
        self.assertEqual(sha([e for e in BK if e['id'] not in KIDS]),FIX['unchanged_source_kb_sha256'])
        self.assertEqual(sha([e for e in COURSE['lessons'] if e['id'] not in KIDS]),FIX['unchanged_course_lesson_sha256'])
        from content.restored_practice_clarifications import baseline_view
        normalized_course=baseline_view(COURSE)
        for key in ['questions','materials','day_bindings']:self.assertEqual(sha(normalized_course[key]),FIX['course_'+key+'_sha256'])
    def test_source_changes_propagate_to_kb_qb_and_all_legacy_samples(self):
        self.assertEqual(BQ,QB['questions'])
        kb={e['id']:e for e in KB['entries']}
        for spec in C.DOCUMENT['revisions']:
            if spec['kind']!='kb':continue
            e=kb[spec['entity_id']]
            for f in spec['fields']:self.assertEqual(C.value(e,f['path']),f['after'])
            self.assertEqual(e['memory_tips'],spec['memory_tip']['after'])
            self.assertEqual(e[C.KEY],[C.record(spec)])
        for p in (ROOT/'tools/kb_sample_pack').glob('*.json'):
            d=json.loads(p.read_text())
            for e in d.get('entries',d.get('sample_entries',[])):
                if e['id'] not in KIDS:continue
                s=next(s for s in C.DOCUMENT['revisions'] if s['entity_id']==e['id'])
                for f in s['fields']:self.assertEqual(C.value(e,f['path']),f['after'])
                self.assertEqual(e[C.KEY],[C.record(s)])
    def test_course_mirror_content_and_provenance(self):
        kb={e['id']:e for e in KB['entries']};lessons={l['id']:l for l in COURSE['lessons']}
        mapping={'rules':'rules','conditions':'conditions','formula':'formula','vsSimilar':'comparisons','negatives':'negative_examples'}
        for kid in KIDS:
            for a,b in mapping.items():self.assertEqual(lessons[kid][b],kb[kid][a])
            self.assertEqual(lessons[kid][C.KEY],kb[kid][C.KEY]);self.assertIn(C.VERSION,lessons[kid]['version'])
    def test_atomic_source_drift_missing_duplicate_anchor_and_history_rejection(self):
        for kind,rows in [('kb',BK),('question',BQ)]:
            specs=[s for s in C.DOCUMENT['revisions'] if s['kind']==kind];last=specs[-1];key='id' if kind=='kb' else 'question_id'
            base=unannotated(rows,kind)
            for mutation in ['late_text','missing','duplicate','anchor','conflicting_history','unknown_version','partial_provenance']:
                x=deepcopy(base);owner=next(e for e in x if e[key]==last['entity_id'])
                if mutation=='late_text':owner[last['fields'][0]['path'][0]]='drift'
                elif mutation=='missing':x.remove(owner)
                elif mutation=='duplicate':x.append(deepcopy(owner))
                elif mutation=='anchor':owner[next(k for k in last['anchors'] if k!=key)]='drift'
                elif mutation=='conflicting_history':owner[C.KEY]=[dict(C.record(last),reason='altered')]
                elif mutation=='unknown_version':owner['foundation_condition_version']='unproven'
                else:owner[C.KEY]=[C.record(last)]
                before=deepcopy(x)
                with self.assertRaises(ValueError,msg=(kind,mutation)):C.carry_revisions(kind,x)
                self.assertEqual(x,before,(kind,mutation))
    def test_idempotence_preserves_other_history(self):
        for kind,rows in [('kb',BK),('question',BQ)]:
            x=deepcopy(rows);x[0]['unrelated_revision']={'note':'keep old audit'};before=deepcopy(x)
            C.carry_revisions(kind,x);self.assertEqual(x,before)
        x=deepcopy(COURSE);before=deepcopy(x);C.refresh_course_lessons(x,KB['entries']);self.assertEqual(x,before)
    def test_exact_old_version_upgrades_and_exact_new_version_is_idempotent(self):
        x=original_course();C.refresh_course_lessons(x,KB['entries']);self.assertEqual(x,COURSE)
        before=deepcopy(x);C.refresh_course_lessons(x,KB['entries']);self.assertEqual(x,before)

    def test_unknown_partial_or_conflicting_course_versions_are_atomic(self):
        for name,x in invalid_version_inputs():
            before=deepcopy(x)
            with self.assertRaises(ValueError,msg=name):C.refresh_course_lessons(x,KB['entries'])
            self.assertEqual(x,before,name)

    def test_conflicting_source_revision_identity_is_atomic(self):
        entries=deepcopy(KB['entries']);next(e for e in entries if e['id']=='GRAM-0004')['foundation_condition_version']='future'
        x=original_course();before=deepcopy(x)
        with self.assertRaises(ValueError):C.refresh_course_lessons(x,entries)
        self.assertEqual(x,before)

    def test_failed_late_course_mirror_does_not_mutate_earlier_lesson(self):
        x=deepcopy(COURSE);next(l for l in x['lessons'] if l['id']=='GRAM-0004')['negative_examples'][0]='drift';before=deepcopy(x)
        with self.assertRaises(ValueError):C.refresh_course_lessons(x,KB['entries'])
        self.assertEqual(x,before)
    def test_incomplete_existing_course_input_fails_before_mutation(self):
        for kind in ['lesson','question','material','binding']:
            x=deepcopy(COURSE)
            if kind=='lesson':x['lessons'].pop()
            elif kind=='question':x['questions'].pop(next(iter(x['questions'])))
            elif kind=='material':x['materials'].pop(next(iter(x['materials'])))
            else:x.pop('day_bindings')
            before=deepcopy(x)
            with self.assertRaises(ValueError):C.refresh_course_lessons(x,KB['entries'])
            self.assertEqual(x,before)

    def test_invalid_narrow_course_input_performs_no_file_writes(self):
        import tempfile
        import build_course_content as builder
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);(root/'js/data').mkdir(parents=True);(root/'docs/content').mkdir(parents=True)
            bad=deepcopy(COURSE);next(l for l in bad['lessons'] if l['id']=='GRAM-0004')['negative_examples'][0]='late drift'
            for filename,name,obj in [('knowledgeBase.js','KNOWLEDGE_BASE',KB),('courseContent.js','COURSE_CONTENT',bad)]:
                (root/'js/data'/filename).write_text('window.'+name+' = '+json.dumps(obj,ensure_ascii=False)+';')
            (root/'docs/content/content_manifest.json').write_text('preserve original manifest')
            before={str(p.relative_to(root)):p.read_bytes() for p in root.rglob('*') if p.is_file()}
            oldroot,oldargv=builder.ROOT,sys.argv
            try:
                builder.ROOT=root;sys.argv=['build_course_content.py','--refresh-foundation-lessons-only']
                with self.assertRaises(ValueError):builder.main()
            finally:builder.ROOT,sys.argv=oldroot,oldargv
            self.assertEqual(before,{str(p.relative_to(root)):p.read_bytes() for p in root.rglob('*') if p.is_file()})

    def test_every_invalid_version_input_preserves_all_three_output_files(self):
        import tempfile
        import build_course_content as builder
        for name,bad in invalid_version_inputs():
            with tempfile.TemporaryDirectory() as directory:
                root=Path(directory);(root/'js/data').mkdir(parents=True);(root/'docs/content').mkdir(parents=True)
                for filename,var,obj in [('knowledgeBase.js','KNOWLEDGE_BASE',KB),('courseContent.js','COURSE_CONTENT',bad)]:
                    (root/'js/data'/filename).write_text('window.'+var+' = '+json.dumps(obj,ensure_ascii=False)+';')
                (root/'docs/content/content_manifest.json').write_text('preserve original manifest')
                before={str(p.relative_to(root)):p.read_bytes() for p in root.rglob('*') if p.is_file()}
                oldroot,oldargv=builder.ROOT,sys.argv
                try:
                    builder.ROOT=root;sys.argv=['build_course_content.py','--refresh-foundation-lessons-only']
                    with self.assertRaises(ValueError,msg=name):builder.main()
                finally:builder.ROOT,sys.argv=oldroot,oldargv
                self.assertEqual(before,{str(p.relative_to(root)):p.read_bytes() for p in root.rglob('*') if p.is_file()},name)

    def test_corrected_boundaries_explicitly_allow_counterexamples(self):
        k={e['id']:e for e in KB['entries']};q={e['question_id']:e for e in BQ}
        self.assertIn('间接问句读法可成立',k['GRAM-0004']['negatives'][1])
        self.assertIn('graduated',k['GRAM-0004']['examTraps'][1]);self.assertIn('正确用法',q['Q-GRAM-TENSE-000049']['explanation'])
        self.assertIn('不能只见 by',k['GRAM-0004']['rules'][2]);self.assertIn('名词短语',k['GRAM-0001']['rules'][1])
        self.assertIn('宾补',k['GRAM-0002']['formula']);self.assertIn('作主语、宾语或表语',k['GRAM-0001']['conditions'][0])
        self.assertIn('He runs fast.',q['Q-GRAM-SENT-000001']['option_explanations']['A'])
        for qid in ['Q-GRAM-SENT-000012','Q-GRAM-SENT-000015','Q-GRAM-SENT-000018']:self.assertIn('从句',q[qid]['explanation'])
        self.assertIn('明确呈现',q['Q-GRAM-TENSE-000005']['stem']);self.assertIn('不能笼统判为语法错误',q['Q-GRAM-TENSE-000005']['option_explanations']['B'])
        self.assertIn('用现在完成时',q['Q-GRAM-TENSE-000006']['stem']);self.assertIn('saw 也可成立',q['Q-GRAM-TENSE-000006']['explanation'])
    def test_recovered_two_fields_provenance_and_atomicity(self):
        from content.teaching_guides_foundation_fragments import FOUNDATION_EXAMPLE_FRAGMENTS as F
        x=deepcopy(F);C.carry_recovered_revisions(x);before=deepcopy(x);C.carry_recovered_revisions(x);self.assertEqual(x,before)
        out=data('teachingGuides.js')
        for s in C.RECOVERED['revisions']:
            examples=out.get('guides',{}).get(s['entity_id'],{}).get('examples') or out['example_supplements'][s['entity_id']]
            for f in s['fields']:self.assertEqual(C.value({'examples':examples},f['path']),f['after'])
            example=C.value({'examples':examples},s['fields'][0]['path'][:2]);self.assertEqual(example[C.KEY],[C.record(s,C.RECOVERED)])
        x=deepcopy(F);x['GRAM-0002']['examples'][1]['steps'][0]['body']='drift';before=deepcopy(x)
        with self.assertRaises(ValueError):C.carry_recovered_revisions(x)
        self.assertEqual(x,before)
    def test_revision_sources_primary_references_and_old_answers_recorded(self):
        for s in C.DOCUMENT['revisions']:
            self.assertTrue((ROOT/s['source']).exists());self.assertFalse(s['answers_changed']);self.assertTrue(s['references'])
            self.assertTrue(all(u.startswith('https://dictionary.cambridge.org/') for u in s['references']))
            self.assertTrue(all(f['before']!=f['after'] for f in s['fields']))
            self.assertFalse(C.record(s)['human_reviewed']);self.assertEqual(C.record(s)['independent_review_status'],'pending')
            if s['kind']=='question':self.assertIn('correct_answer',s['anchors'])

if __name__=='__main__':unittest.main(verbosity=2)
