"""Bounded content registry, fidelity, deterministic build and rejection tests."""
from pathlib import Path
from copy import deepcopy
import hashlib
import json
import sys
import unittest
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content_plugins import build as b

def sha(value):return hashlib.sha256(json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
class RegistryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.science=b.dataset(ROOT,'js/data/scienceGuides.js');cls.figures=b.dataset(ROOT,'js/data/physicsKinematicsFigures.js');cls.fixture=b.read(ROOT,'tools/tests/fixtures/content-plugin-baseline.json');cls.plans=b.compile_registry(ROOT);cls.p=cls.plans[0]
    def test_435_old_guides_and_all_old_figures_identical(self):
        self.assertEqual(len(self.fixture['guides']),435)
        for k,h in self.fixture['guides'].items():self.assertEqual(sha(self.science['guides'][k]),h,k)
        for k,h in self.fixture['figures'].items():self.assertEqual(sha(self.figures['figures'][k]),h,k)
    def test_original_subject_data_bytes_unchanged(self):
        for p,h in self.fixture['source_data'].items():self.assertEqual(hashlib.sha256((ROOT/p).read_bytes()).hexdigest(),h,p)
    def test_complete_original_examples_context_and_eight_steps(self):
        physics=b.dataset(ROOT,'js/data/physics.js');cards={c['id']:c for c in physics['cards']}
        for kid,g in self.p['guides'].items():
            a=b.read(ROOT,g['source_refs'][0]);c=cards[kid]
            self.assertEqual(g['concept_review'],a['concepts']);self.assertEqual(g['human_reviewed'],False)
            for i,e in enumerate(g['examples']):
                self.assertEqual(e['problem'],c['examples'][0]['zh'] if i==0 else c['trainItems'][0]);self.assertEqual(e['answer'],c['examples'][0]['analysis'] if i==0 else c['trainItems'][1]);self.assertEqual(len(e['steps']),8)
                for j,step in enumerate(a['examples'][i]['steps']):self.assertIn(step,e['steps'][j]['body'])
            self.assertEqual(g['examples'][1]['original_question_context'],physics['questions'][kid+'-practice']['context'])
    def test_existing_v2_acceptance_still_required(self):
        with patch.object(b.workflow,'evaluate',return_value={'status':'invalid','errors':['controlled failure']}):
            with self.assertRaisesRegex(ValueError,'v2 acceptance'):b.compile_registry(ROOT)
    def test_repeat_build_identical_and_no_input_mutation(self):
        before=deepcopy((self.science,self.figures));a=b.project(ROOT,*before);z=b.project(ROOT,a[0],a[1])
        self.assertEqual(a,z);self.assertEqual(before,(self.science,self.figures));self.assertEqual(a[0],self.science);self.assertEqual(a[1],self.figures)
    def test_full_build_seam_with_preexisting_figures(self):
        s,replay_tail=__import__('runpy').run_path(str(ROOT/'tools/tests/content-plugin-build-tail.py'))['detach_biology'](self.science,ROOT);s.pop('content_plugins')
        for p in reversed(self.plans):
            m=p['manifest']
            for kid in m['knowledge_ids']:s['guides'].pop(kid);s['meta']['outline_deepened_ids'].remove(kid)
            for key,n in zip(['lessons','worked_examples','worked_steps'],b.counts(p['guides'])):s['meta'][key]-=n
            self.assertTrue(s['version'].endswith('+'+m['id']));s['version']=s['version'][:-len(m['id'])-1];s['sources']=[x for x in s['sources'] if x.get('id')!=m['id']]
        rebuilt=b.project(ROOT,s,self.figures);self.assertEqual((replay_tail(rebuilt[0]),rebuilt[1]),(self.science,self.figures))
    def test_registry_rejects_unknown_code_path_duplicates_and_unsupported_adapter(self):
        read=b.read
        def run(change):
            def modified(root,path):
                v=read(root,path)
                return change(path,deepcopy(v))
            with patch.object(b,'read',side_effect=modified):
                with self.assertRaises((ValueError,TypeError)):b.compile_registry(ROOT)
        run(lambda p,v:{**v,'run':'evil.py'} if p.endswith('manifest.json') else v)
        run(lambda p,v:{**v,'adapter':'import:evil'} if p.endswith('manifest.json') else v)
        run(lambda p,v:{**v,'packages':['../outside.json']} if p=='content/registry.json' else v)
        run(lambda p,v:{**v,'packages':v['packages']*2} if p=='content/registry.json' else v)
        run(lambda p,v:{**v,'knowledge_ids':v['knowledge_ids']*2} if p.endswith('manifest.json') else v)
    def test_rejects_guide_figure_registry_and_source_drift(self):
        s=deepcopy(self.science);s['guides']['PHY-EM-0015']['examples'][0]['steps'][0]['body']='changed'
        with self.assertRaisesRegex(ValueError,'guide drift'):b.project(ROOT,s,self.figures)
        f=deepcopy(self.figures);f['figures']['em15-e1-given']['description']='changed'
        with self.assertRaisesRegex(ValueError,'replace figure'):b.project(ROOT,self.science,f)
        s=deepcopy(self.science);s['content_plugins']['packages']={}
        with self.assertRaisesRegex(ValueError,'migration'):b.project(ROOT,s,self.figures)
        physics=b.dataset(ROOT,'js/data/physics.js');physics['questions']['PHY-EM-0015-practice']['context']='changed'
        with self.assertRaisesRegex(ValueError,'question/context'):b.compile_package(ROOT,self.p['manifest'],physics)
    def test_diagram_contact_must_match_the_actual_example_region(self):
        read=b.read;kid='PHY-EM-0015';path=self.p['guides'][kid]['source_refs'][0]
        def modified(root,p):
            value=read(root,p)
            if p==path:
                # This question exists in the packet but not in example 0 contacts.
                value=deepcopy(value);value['exposure']['diagram_svg']['reasons'].append({'question_id':'PHY-MECH-0013-practice','locator':'svg:text','excerpt':'T cosθ = mg','reason':'partial-answer: controlled wrong-region fixture'})
            return value
        with patch.object(b,'read',side_effect=modified):
            with self.assertRaisesRegex(ValueError,'Stage-local diagram contact'):b.compile_registry(ROOT)
    def test_given_hint_is_gated_and_not_mounted_as_free_practice_figure(self):
        g=self.p['guides']['PHY-EM-0017'];self.assertTrue(g['examples'][1]['persist_question_preview'])
        self.assertNotIn('PHY-EM-0017-practice',[r['question_id'] for r in self.p['figures']['questions']])
        self.assertEqual(len(self.p['figures']['questions']),4)
        for kid in self.p['guides']:
            if kid!='PHY-EM-0017':self.assertFalse(self.p['guides'][kid]['examples'][1].get('persist_question_preview',False))
    def test_no_existing_guide_can_be_claimed(self):
        s,replay_tail=__import__('runpy').run_path(str(ROOT/'tools/tests/content-plugin-build-tail.py'))['detach_biology'](self.science,ROOT);s.pop('content_plugins')
        with self.assertRaisesRegex(ValueError,'replace an existing guide'):b.project(ROOT,s,self.figures)
    def test_svg_stage_content_and_fallback_exact(self):
        for key,item in self.p['figures']['figures'].items():
            svg=b.ET.fromstring(self.p['assets'][item['asset']]);self.assertEqual(svg.find(b.NS+'desc').text,item['description']);self.assertEqual(svg.attrib['data-physics-stage'],item['stage'])
            groups=svg.findall(b.NS+'g');self.assertEqual([g.attrib['id'] for g in groups],item['source_stages'])
            self.assertEqual(len(groups),1 if item['stage']=='given' else 2)
            source=b.ET.parse(ROOT/item['source_asset']).getroot()
            for group in groups:
                original=deepcopy(source.find(".//"+b.NS+"g[@id='"+group.attrib['id']+"']"));original.attrib['transform']=group.attrib['transform'];self.assertEqual(b.ET.tostring(group),b.ET.tostring(original))
            self.assertEqual((ROOT/item['asset']).read_bytes(),self.p['assets'][item['asset']])
    def test_exposure_regions_preserve_authored_strength(self):
        physics=b.dataset(ROOT,'js/data/physics.js');cards={c['id']:c for c in physics['cards']}
        for kid,g in self.p['guides'].items():
            a=b.read(ROOT,g['source_refs'][0]);regions=self.p['regions'][kid]
            for i in range(2):
                expected=b.contacts([r for r in a['exposure']['examples']['reasons'] if r['locator'].startswith(f'/examples/{i}/')],cards,physics['questions']);actual=regions['example-'+str(i)]
                self.assertEqual({r['question_id']:r for r in expected},{r['question_id']:r for group in ['same','cross','mothers'] for r in actual[group]})
            self.assertEqual(regions['diagram'],{'question_ids':[],'same':[],'cross':[],'mothers':[]})
if __name__=='__main__':unittest.main(verbosity=2)
