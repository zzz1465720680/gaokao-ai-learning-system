from english_plan_scope import baseline_runtime_bytes as english_plan_baseline_bytes
"""Exact content-only merge provenance and immutable current-subset invariants."""
import hashlib
import json
import re
import subprocess
import sys
import unittest
from copy import deepcopy
from unittest.mock import patch
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from content.recovered_archive_adapter import read_archive, canonical_sha
MANIFEST_SHA = '5ff8b7cfc796c705eb9303fc904a69e3846006561bbb88f6aaa7907b2507ccb0'
def load(name):
    return json.loads(re.split(r'window\.\w+\s*=\s*', (ROOT / 'js/data' / name).read_text(), maxsplit=1)[1].strip().rstrip(';'))
class SourceMerge(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.old, cls.sources, cls.origins, cls.m = read_archive()
        from eight_pattern_scope import baseline_teaching
        from nucleic_scope import baseline_science_guides
        cls.en, cls.sc = baseline_teaching(load('teachingGuides.js')), baseline_science_guides(load('scienceGuides.js'))
    def test_immutable_manifest_and_seventeen_exact_source_files(self):
        self.assertEqual(hashlib.sha256((ROOT/'tools/content/archive_e92460d/manifest.json').read_bytes()).hexdigest(), MANIFEST_SHA)
        self.assertEqual(len(self.m['modules']), 17)
        self.assertEqual([sum(m['kind']==k for m in self.m['modules']) for k in ('english','science')], [12,5])
        for m in self.m['modules']:
            self.assertEqual(hashlib.sha256((ROOT/m['archive_path']).read_bytes()).hexdigest(), m['sha256'])
        self.assertEqual({p.name for p in (ROOT/'tools/content/archive_e92460d').glob('*.py')}, {Path(m['archive_path']).name for m in self.m['modules']})
    def test_archived_delivery_objects_match_frozen_hashes(self):
        for kind, expected in self.m['archived_guides'].items():
            self.assertEqual(len(self.old[kind]), expected['count'])
            self.assertEqual(canonical_sha(self.old[kind]), expected['canonical_sha256'])
    def test_exact_active_ids_and_examples_without_paused_listening(self):
        self.assertEqual(set(self.en['guides']), set(self.old['english'])-set(self.m['inactive_english_ids']))
        self.assertEqual((len(self.en['guides']),sum(len(g['examples']) for g in self.en['guides'].values())),(107,215))
        self.assertEqual(self.en['example_supplements'], {})
        self.assertNotIn('listening_materials', self.en)
        self.assertFalse(any(k.startswith('LISTEN-') for k in self.en['guides']))
        self.assertEqual(set(self.sc['guides']), set(self.old['science'])|set(self.m['baseline']['science']['guide_sha256']))
        self.assertEqual((len(self.sc['guides']),sum(len(g['examples']) for g in self.sc['guides'].values())),(33,66))
    def test_current_thirteen_and_three_supplements_preserved_with_only_read_anatomy_schema_exception(self):
        baseline=self.m['baseline']['english']
        self.assertEqual(len(baseline['guide_sha256']),13)
        for kid, expected in baseline['guide_sha256'].items():
            g=deepcopy(self.en['guides'][kid])
            if kid=='READ-0016':
                self.assertEqual(list(g['anatomy'][0]), ['parts'])
                g['anatomy']=g['anatomy'][0]['parts']
            self.assertEqual(canonical_sha(g), expected, kid)
        for kid, expected in baseline['example_supplement_sha256'].items():
            self.assertEqual(canonical_sha(self.en['guides'][kid]['examples']), expected, kid)
        self.assertEqual(set(baseline['example_supplement_sha256']),{'FILL-0008','FILL-0009','FILL-0010'})
    def test_new_english_is_exact_archived_content_except_documented_schema_and_supplement_promotions(self):
        kept=self.m['baseline']['english']['guide_sha256']; supplements=self.m['baseline']['english']['example_supplement_sha256']
        for kid,g in self.en['guides'].items():
            if kid in kept:continue
            expected=deepcopy(self.old['english'][kid]); actual=deepcopy(g)
            if kid in supplements:actual['examples']=expected['examples']
            if kid in self.en['recovery']['anatomy_adapter_ids']:
                self.assertEqual(actual['anatomy'],[{'parts':expected['anatomy']}],kid)
                actual['anatomy']=actual['anatomy'][0]['parts']
            self.assertEqual(actual,expected,kid)
    def test_nine_current_science_guides_are_exact_immutable_subset(self):
        baseline=self.m['baseline']['science']; subset={kid:self.sc['guides'][kid] for kid in baseline['guide_sha256']}
        self.assertEqual(len(subset),9)
        self.assertEqual(canonical_sha(subset),'88288e3d60be26e05796f1efd1e55ae6017e7a20c13cdb7eb5720b39901c6ef2')
    def test_restored_science_scope_reuses_exact_original_words_and_preserves_diagram_data(self):
        for kid,old in self.old['science'].items():
            actual=deepcopy(self.sc['guides'][kid]); self.assertEqual(actual['diagram'],old['diagram'],kid)
            actual.pop('review_question_ids',None)
            if 'scope' not in old:
                record=self.sc['recovery']['scope_adapters'][kid]
                values=([s['scope'] for s in self.sources['science'] if kid in s.get('supports',[]) and s.get('scope')]
                        if record['field']=='source.scope' else [old['diagram']['description']])
                self.assertEqual(actual.pop('scope'),values,kid)
            self.assertEqual(actual,old,kid)
        self.assertEqual(len([g for g in self.old['science'].values() if 'scope' not in g]),8)
    def test_four_unsupported_native_visuals_are_explicit_and_three_supported_diagrams_remain(self):
        expected={'PHY-MECH-0024':'vertical-circle-forces','BIO-GENE-0002':'meiosis-count-sequence','MATH-DER-0010':'cubic-intersections','MATH-PROB-0010':'sampling-tree'}
        self.assertEqual(self.sc['recovery']['unsupported_native_visuals'],expected)
        self.assertEqual(self.sc['recovery']['native_diagram_ids'],['BIO-GENE-0011','MATH-AG-0014','PHY-MECH-0004'])
    def test_all_other_data_and_app_guards_remain_byte_exact(self):
        for name,expected in self.m['protected_sha256'].items():
            from eight_pattern_scope import baseline_ui_bytes
            raw=baseline_ui_bytes(name,english_plan_baseline_bytes(name,(ROOT/name).read_bytes()))
            if name=='js/data/math.js':
                from math_mirror_scope import math_bytes
                raw=math_bytes(load('math.js'))
            elif name=='js/data/chemistry.js':
                from nucleic_scope import chemistry_bytes
                raw=chemistry_bytes(load('chemistry.js'))
            elif name=='js/data/courseContent.js':
                # Only the separately validated exact32-question/CF02 recovery
                # may differ; normalize it to the immutable859 protected bytes.
                from content.restored_practice_clarifications import baseline_view
                from knowledge_consistency_scope import baseline_course
                normalized=baseline_view(baseline_course(load('courseContent.js')))
                raw=('/* Generated by tools/build_course_content.py. Edit tools/content sources. */\nwindow.COURSE_CONTENT = '+json.dumps(normalized,ensure_ascii=False,indent=2)+';\n').encode('utf-8')
            elif name=='js/data/knowledgeBase.js':
                from knowledge_consistency_scope import baseline_kb
                normalized=baseline_kb(load('knowledgeBase.js'))
                raw=('/* Generated by tools/build_course_content.py. Edit tools/content sources. */\nwindow.KNOWLEDGE_BASE = '+json.dumps(normalized,ensure_ascii=False,indent=2)+';\n').encode('utf-8')
            elif name=='js/data/questionBank.js':
                from nonfinite_recovery_scope import baseline_bank_bytes
                raw=baseline_bank_bytes(load('questionBank.js'))
            self.assertEqual(hashlib.sha256(raw).hexdigest(),expected,name)
    def test_exact_review_mapping_has_evidence_and_preserves_unlinked_questions(self):
        links=json.loads((ROOT/'tools/content/recovered_science_review_links.json').read_text())['guides']
        self.assertEqual(set(links),set(self.old['science']))
        self.assertEqual(sum(bool(v['review_question_ids']) for v in links.values()),11)
        self.assertEqual(sum(len(v['review_question_ids']) for v in links.values()),14)
        for kid, record in links.items():
            self.assertEqual(canonical_sha(self.old['science'][kid]),record['guide_sha256'])
            self.assertEqual(self.sc['guides'][kid].get('review_question_ids',[]),record['review_question_ids'])
            self.assertEqual([e['question_id'] for e in record['evidence']],record['review_question_ids'])
            for e in record['evidence']:
                q=load(self.old['science'][kid]['subject']+'.js')['questions'][e['question_id']]
                self.assertEqual(canonical_sha(q),e['question_sha256'])
                self.assertEqual((q['knowledge_id'],q['prompt'],q['answer']),(kid,e['question_prompt'],e['question_answer']))
                for p in e['passages']:
                    value=self.old['science'][kid]
                    for field in p['field'].split('.'):
                        value=value[int(field)] if isinstance(value,list) else value[field]
                    self.assertIn(p['quote'],value)
    def test_stale_review_mapping_fails_before_writing_either_output(self):
        import build_teaching_guides
        path=ROOT/'tools/content/recovered_science_review_links.json'
        original=json.loads(path.read_text()); kid='PHY-MECH-0014'
        variants=[]
        v=deepcopy(original);del v['guides']['PHY-MECH-0004'];variants.append(v)
        v=deepcopy(original);v['guides']['foreign']={};variants.append(v)
        for field in ['question_prompt','question_answer','question_sha256']:
            v=deepcopy(original);v['guides'][kid]['evidence'][0][field]+=' changed';variants.append(v)
        v=deepcopy(original);v['guides'][kid]['guide_sha256']='changed';variants.append(v)
        v=deepcopy(original);v['guides'][kid]['evidence'][0]['passages'][0]['quote']+=' changed';variants.append(v)
        v=deepcopy(original);v['guides'][kid]['evidence'][0]['passages'][0]['source']='tools/content/foreign.py';variants.append(v)
        v=deepcopy(original);v['guides'][kid]['review_question_ids'].append(v['guides'][kid]['review_question_ids'][0]);variants.append(v)
        outputs=['js/data/teachingGuides.js','js/data/scienceGuides.js','docs/recovery/teaching-build.json']
        before={p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in outputs};read=Path.read_text
        for variant in variants:
            def changed(p,*a,**kw):
                return json.dumps(variant,ensure_ascii=False) if p==path else read(p,*a,**kw)
            with patch.object(Path,'read_text',changed), self.assertRaises(ValueError):
                build_teaching_guides.build()
            self.assertEqual({p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in outputs},before)
    def test_rebuild_preserves_output_bytes(self):
        paths=['js/data/teachingGuides.js','js/data/scienceGuides.js','docs/recovery/teaching-build.json']
        before={p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in paths}
        subprocess.run([sys.executable,'tools/build_teaching_guides.py'],cwd=ROOT,check=True,capture_output=True)
        self.assertEqual({p:english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in paths},before)
if __name__=='__main__':unittest.main(verbosity=2)
