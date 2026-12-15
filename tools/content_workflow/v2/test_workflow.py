#!/usr/bin/env python3
"""Focused v2 checks: fictional lessons, temporary files/Git only; no network."""
import copy
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile
import unittest
from unittest import mock

import workflow
from synthetic_fixture import dump, make_fixture


class WorkflowV2Tests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(prefix='content-workflow-v2-test-')
        self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)
        self.f=make_fixture(self.root/'fixture')
        self.serial=0

    def output(self):
        self.serial+=1
        return self.root/('out-%02d'%self.serial)

    def check(self,**kwargs):
        out=self.output()
        result=workflow.check(self.f['packet'],self.f['author'],self.f['packet_url'],out,**kwargs)
        return result,out/'check.json'

    def deliver(self,report,**kwargs):
        return workflow.deliver(self.f['packet'],self.f['author'],self.f['packet_url'],report,self.output(),**kwargs)

    def edit(self,relative,change):
        p=self.f['author']/relative;data=workflow.load(p);change(data);dump(p,data)

    def lesson_edit(self,change):
        self.edit(self.f['ids'][0]+'/lesson.json',change)

    def assert_checkpoint(self,part):
        result,_=self.check()
        self.assertEqual('checkpoint',result['status'])
        self.assertIn(part,'\n'.join(result['errors']))

    def assert_no_checksum_fields(self,value):
        if isinstance(value,dict):
            for k,v in value.items():
                self.assertNotIn('sha256',k);self.assertNotIn('hash',k)
                self.assert_no_checksum_fields(v)
        elif isinstance(value,list):
            for v in value:self.assert_no_checksum_fields(v)

    def test_three_lesson_check_delivery_and_bundle_recheck(self):
        result,report=self.check();self.assertEqual('final_candidate',result['status'])
        self.assertEqual('checkpoint',self.f['incomplete']['status'])
        self.assertEqual('scope_unverified',result['scope']['status'])
        self.assertEqual('fixed_link_supplied_origin_unverified',result['packet_provenance'])
        self.assertEqual(7,len(result['author_files']))
        bundle=self.deliver(report);self.assertEqual(9,len(bundle['files']))
        self.assert_no_checksum_fields(self.f['prepared']);self.assert_no_checksum_fields(result);self.assert_no_checksum_fields(bundle)
        for name in result['author_files']:
            self.assertEqual(workflow.read(self.f['author']/name),workflow.read(Path(bundle['bundle'])/self.f['config']['submission_prefix']/name))
        recheck=workflow.check(self.f['packet'],Path(bundle['bundle'])/self.f['config']['submission_prefix'],self.f['packet_url'],self.output())
        self.assertEqual('final_candidate',recheck['status'])
        self.assertEqual('not_verified',result['independent_scientific_review'])
        self.assertEqual('not_verified',result['independent_exposure_semantics'])
        self.assertEqual('not_verified',result['human_visual_review'])
        self.assertNotIn('teacher_review',result)

    def test_five_lesson_keeps_thirteen_file_bundle(self):
        f=make_fixture(self.root/'five',count=5);out=self.output()
        result=workflow.check(f['packet'],f['author'],f['packet_url'],out)
        bundle=workflow.deliver(f['packet'],f['author'],f['packet_url'],out/'check.json',self.output())
        self.assertEqual(11,len(result['author_files']));self.assertEqual(13,len(bundle['files']))

    def test_cli_no_packet_sha_or_scope_base_needed(self):
        out=self.output()
        common=[sys.executable,str(workflow.HERE/'workflow.py')]
        args=['--packet',str(self.f['packet']),'--packet-url',self.f['packet_url'],'--submission',str(self.f['author'])]
        checked=subprocess.run(common+['check',*args,'--out',str(out)],capture_output=True,text=True)
        self.assertEqual(0,checked.returncode,checked.stderr)
        delivered=subprocess.run(common+['deliver',*args,'--report',str(out/'check.json'),'--out',str(self.output())],capture_output=True,text=True)
        self.assertEqual(0,delivered.returncode,delivered.stderr)
        helptext=subprocess.run(common+['check','--help'],capture_output=True,text=True).stdout
        self.assertNotIn('--packet-sha',helptext);self.assertNotIn('--scope-base',helptext);self.assertNotIn('--compare',helptext)

    def test_fixed_commit_link_required(self):
        for url in [self.f['packet_url'].replace('1'*40,'main'),self.f['packet_url'].replace('1'*40,'1111111'),self.f['packet_url'].replace('https:','http:'),self.f['packet_url'].replace('github.com','example.com'),self.f['packet_url']+'/../other']:
            with self.subTest(url=url),self.assertRaises(workflow.Invalid):
                workflow.check(self.f['packet'],self.f['author'],url,self.output())

    def test_sources_are_plain_paths_not_old_hash_map(self):
        c=copy.deepcopy(self.f['config']);c['source_refs']={p:'0'*64 for p in c['source_refs']}
        with self.assertRaisesRegex(workflow.Invalid,'file list'):workflow.config_check(c)
        c=copy.deepcopy(self.f['config']);c['source_refs'].append(c['source_refs'][0])
        with self.assertRaisesRegex(workflow.Invalid,'duplicate source'):workflow.config_check(c)

    def test_v1_packet_is_not_silently_migrated(self):
        m=workflow.load(self.f['packet']/'manifest.json');m['schema']='content-workflow-1';dump(self.f['packet']/'manifest.json',m)
        with self.assertRaisesRegex(workflow.Invalid,'v1'):self.check()

    def test_source_provenance_does_not_certify_packet_declarations(self):
        result,_=self.check()
        self.assertEqual('not_run',result['source_provenance']['independent_verification'])
        m=workflow.load(self.f['packet']/'manifest.json');m['source_provenance']='remote_source_verified';dump(self.f['packet']/'manifest.json',m)
        with self.assertRaisesRegex(workflow.Invalid,'source provenance declaration'):self.check()

    def test_source_guard_rejects_before_reading_source(self):
        for name in ['.git/config','.aws/credentials','docs/.env.production','docs/id_ed25519','docs/private.pem','docs/../private.json']:
            c=copy.deepcopy(self.f['config']);c['source_refs'].append(name);path=self.output().with_suffix('.json');dump(path,c)
            with self.subTest(name=name),mock.patch.object(workflow,'read',wraps=workflow.read) as reader:
                with self.assertRaises(workflow.Invalid):workflow.prepare(path,self.f['source'],self.output())
                self.assertEqual([mock.call(path)],reader.call_args_list)

    def test_prepared_packet_missing_extra_and_modified_template_rejected(self):
        p=self.f['packet']/'templates'/self.f['ids'][0]/'lesson.json';raw=p.read_bytes();p.write_bytes(raw+b' ')
        with self.assertRaisesRegex(workflow.Invalid,'drifted'):self.check()
        p.write_bytes(raw);extra=self.f['packet']/'extra.md';extra.write_text('Unlisted')
        with self.assertRaisesRegex(workflow.Invalid,'drifted'):self.check()
        extra.unlink();p.unlink()
        with self.assertRaisesRegex(workflow.Invalid,'drifted'):self.check()

    def test_required_files_and_unknown_author_scripts_rejected(self):
        p=self.f['author']/'arbitrary.py';p.write_text('raise RuntimeError("must never execute")')
        self.assert_checkpoint('extra=');p.unlink()
        (self.f['author']/self.f['ids'][0]/'diagram.svg').unlink();self.assert_checkpoint('missing=')

    def test_extra_evidence_is_rejected(self):
        p=self.f['author']/'evidence';p.mkdir();(p/'invented.json').write_text('{}')
        self.assert_checkpoint('extra=')

    def test_original_objects_and_example_text_are_immutable(self):
        self.lesson_edit(lambda d:d['original_questions'][0]['metadata'].update({'original_order':99}))
        self.assert_checkpoint('original question object drift')

    def test_original_json_types_are_immutable(self):
        self.lesson_edit(lambda d:d['original_questions'][0]['metadata'].update({'fixture':1}))
        self.assert_checkpoint('original question object drift')

    def test_original_example_order_and_wording_are_immutable(self):
        self.lesson_edit(lambda d:d['original_examples'][0].update({'problem':'Changed original'}))
        self.assert_checkpoint('original example drift/order')

    def test_lesson_schema_and_source_read_declarations_required(self):
        self.lesson_edit(lambda d:d['sources'][0].update({'read':False}));self.assert_checkpoint('source reading declaration')
        self.lesson_edit(lambda d:d['sources'][0].update({'read':True}));self.lesson_edit(lambda d:d.update({'extra_field':'No'}));self.assert_checkpoint('unknown/missing lesson fields')

    def test_exposure_requires_real_locators_and_excerpts(self):
        self.lesson_edit(lambda d:d['exposure']['examples']['reasons'][0].update({'excerpt':'Not in the example'}))
        self.assert_checkpoint('exposure excerpt not present')

    def test_unsafe_svg_stays_rejected(self):
        p=self.f['author']/self.f['ids'][0]/'diagram.svg';raw=p.read_text()
        for injected in ['<script>alert(1)</script>','<image href="https://example.invalid/a.png"/>','<foreignObject/>','<rect onclick="alert(1)"/>','<style>text{fill:red}</style>']:
            with self.subTest(injected=injected):
                p.write_text(raw.replace('</svg>',injected+'</svg>'));self.assert_checkpoint('unsafe SVG')

    def test_review_is_never_inferred_from_valid_lesson(self):
        self.edit('review.json',lambda d:d['lessons'][self.f['ids'][0]].update({'self_review_complete':False}))
        self.assert_checkpoint('self-review must be declared complete')

    def test_no_claim_of_human_review_allowed(self):
        self.lesson_edit(lambda d:d.update({'human_reviewed':True}));self.assert_checkpoint('author status')

    def test_valid_author_edit_requires_new_check(self):
        _,report=self.check();self.lesson_edit(lambda d:d.update({'title':'Different valid title'}))
        self.assertEqual('final_candidate',self.check()[0]['status'])
        with self.assertRaisesRegex(workflow.Invalid,'checked inputs changed'):self.deliver(report)

    def test_source_byte_edit_requires_new_check(self):
        _,report=self.check();p=self.f['packet']/'frozen'/self.f['config']['source_refs'][1];p.write_text('Changed frozen note.\n')
        with self.assertRaisesRegex(workflow.Invalid,'checked inputs changed'):self.deliver(report)

    def test_tool_byte_edit_requires_new_check(self):
        _,report=self.check();new=self.root/'tool-copy';shutil.copytree(workflow.HERE,new)
        (new/'protocol.md').write_text((new/'protocol.md').read_text()+'\nChanged tool protocol.\n')
        with mock.patch.object(workflow,'HERE',new),self.assertRaisesRegex(workflow.Invalid,'checked inputs changed'):self.deliver(report)

    def test_missing_check_directory_and_fabricated_reports_rejected(self):
        _,report=self.check();r=workflow.load(report);r['independent_scientific_review']='passed';dump(report,r)
        with self.assertRaisesRegex(workflow.Invalid,'fabricated'):self.deliver(report)
        _,report=self.check();shutil.rmtree(report.parent/'checked-inputs')
        with self.assertRaisesRegex(workflow.Invalid,'missing directory'):self.deliver(report)

    def test_render_not_run_is_honest(self):
        with mock.patch.object(workflow.shutil,'which',return_value=None):result,report=self.check(render_images=True)
        self.assertEqual('not_run',result['render']['status']);self.deliver(report)

    def test_fabricated_render_claim_and_changed_preview_rejected(self):
        _,report=self.check();r=workflow.load(report);r['render']={'status':'exported','tool':'rsvg-convert','files':[],'human_visual_review':'not_verified'};dump(report,r)
        with self.assertRaisesRegex(workflow.Invalid,'incomplete render'):self.deliver(report)
        def fake_render(submission,out,c,enabled):
            files=[]
            for item in c['lessons']:
                for width in (360,900):
                    # Header-only fixture. Tool checks structure, not image semantics.
                    (out/f'{item["id"]}-{width}.png').write_bytes(b'\x89PNG\r\n\x1a\n'+b'\x00\x00\x00\rIHDR'+struct.pack('>II',width,100))
                    files.append({'lesson':item['id'],'width':width,'status':'exported'})
            return {'status':'exported','tool':'rsvg-convert','files':files,'human_visual_review':'not_verified'}
        with mock.patch.object(workflow,'render',side_effect=fake_render):_,report=self.check(render_images=True)
        self.deliver(report)
        p=next((report.parent/'previews').glob('*.png'));p.write_bytes(p.read_bytes()+b'changed')
        with self.assertRaisesRegex(workflow.Invalid,'checked inputs changed'):self.deliver(report)

    def test_symlink_and_reused_or_input_output_paths_rejected(self):
        (self.f['author']/'linked').symlink_to(self.f['author']/self.f['ids'][0]/'lesson.json')
        with self.assertRaisesRegex(workflow.Invalid,'symlink'):self.check()
        (self.f['author']/'linked').unlink()
        with self.assertRaisesRegex(workflow.Invalid,'outside input'):workflow.check(self.f['packet'],self.f['author'],self.f['packet_url'],self.f['author']/'out')
        _,report=self.check()
        with self.assertRaisesRegex(workflow.Invalid,'outside input'):workflow.deliver(self.f['packet'],self.f['author'],self.f['packet_url'],report,report.parent/'bundle')

    def make_git_fixture(self):
        repo=self.root/'repo';shutil.copytree(self.f['source'],repo)
        p=repo/self.f['config']['snapshot'];s=workflow.load(p);s.pop('base_commit');dump(p,s)
        for n in workflow.SHARED_FILES:
            target=repo/'tools/content_workflow/v2'/n;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(workflow.read(workflow.HERE/n))
        def command(*args):
            result=subprocess.run(['git','-C',str(repo),*args],capture_output=True,text=True)
            self.assertEqual(0,result.returncode,result.stderr);return result.stdout.strip()
        command('init');command('config','user.email','synthetic@example.invalid');command('config','user.name','Synthetic fixture')
        command('add','.');command('commit','-m','Synthetic source and v2 tool')
        base=command('rev-parse','HEAD');c=copy.deepcopy(self.f['config']);c['base_commit']=base;cp=self.root/'git-config.json';dump(cp,c)
        packet=self.output();prepared=workflow.prepare(cp,repo,packet,repo=repo)
        packet_path='docs/collaboration/packets/synthetic';shutil.copytree(packet,repo/packet_path)
        command('add','.');command('commit','-m','Synthetic packet')
        packet_commit=command('rev-parse','HEAD');url='https://github.com/example/synthetic/tree/'+packet_commit+'/'+packet_path
        author=repo/c['submission_prefix'];shutil.copytree(self.f['author'],author)
        return repo,packet,author,url,command

    @unittest.skipUnless(shutil.which('git'),'Git unavailable')
    def test_git_checks_fixed_packet_tool_and_actual_diff(self):
        repo,packet,author,url,command=self.make_git_fixture();out=self.output()
        result=workflow.check(packet,author,url,out,repo=repo)
        self.assertEqual('final_candidate',result['status']);self.assertEqual('local_git_scope_checked',result['scope']['status'])
        self.assertTrue(result['packet_provenance'].startswith('local_git_packet_and_tool_match'))
        workflow.deliver(packet,author,url,out/'check.json',self.output(),repo=repo)
        (repo/'unexpected.txt').write_text('outside allowlist')
        self.assertEqual('checkpoint',workflow.check(packet,author,url,self.output(),repo=repo)['status'])
        (repo/'unexpected.txt').unlink()
        frozen=packet/'frozen'/self.f['config']['source_refs'][1];frozen.write_text('Changed note')
        with self.assertRaisesRegex(workflow.Invalid,'packet differs'):workflow.check(packet,author,url,self.output(),repo=repo)

    @unittest.skipUnless(shutil.which('git'),'Git unavailable')
    def test_git_rename_cannot_hide_out_of_scope_deletion(self):
        repo,packet,author,url,command=self.make_git_fixture()
        c=workflow.load(packet/'config.json');outside=repo/'outside-review.json'
        outside.write_bytes((author/'review.json').read_bytes());shutil.rmtree(author)
        command('add','.');command('commit','-m','Synthetic outside file')
        reference=workflow.packet_reference(url);reference['commit']=command('rev-parse','HEAD')
        author.mkdir(parents=True);outside.rename(author/'review.json');command('add','-A')
        with self.assertRaisesRegex(workflow.Invalid,'outside allowlist'):
            workflow.scope_check(c,author,reference,repo)

    @unittest.skipUnless(shutil.which('git'),'Git unavailable')
    def test_git_baseline_source_drift_rejected(self):
        repo,packet,author,url,command=self.make_git_fixture()
        p=repo/self.f['config']['source_refs'][1];p.write_text('Changed source')
        with self.assertRaisesRegex(workflow.Invalid,'Git baseline source mismatch'):
            workflow.prepare(self.root/'git-config.json',repo,self.output(),repo=repo)


if __name__=='__main__':unittest.main(verbosity=2)
