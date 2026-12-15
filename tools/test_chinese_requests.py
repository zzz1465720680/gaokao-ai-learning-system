import concurrent.futures
import importlib.util
import json
from pathlib import Path
import sqlite3
import sys
import tempfile
import threading
import time
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'server'))
from chinese_requests import RequestJournal
import chinese_requests as cr

class JournalTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = str(Path(self.tmp.name) / 'private' / 'requests.sqlite3')
        self.j = RequestJournal(self.path)
    def tearDown(self):
        self.j.close()
        self.tmp.cleanup()
    def test_concurrent_and_alias(self):
        count = [0]
        gate = threading.Event()
        def invoke(): count[0] += 1; gate.wait(2); return {'ok': True, 'data': {'content': 'answer', 'usage': {'total_tokens': 10}}}
        with concurrent.futures.ThreadPoolExecutor(2) as pool:
            a = pool.submit(self.j.run, 'session', 'request', 'fp', invoke)
            while count[0] == 0: time.sleep(.005)
            b = pool.submit(self.j.run, 'session', 'alias', 'fp', invoke)
            gate.set()
            self.assertTrue(a.result()['ok']); self.assertTrue(b.result()['ok'])
        self.assertEqual(count[0], 1)
        self.assertEqual(self.j.run('session', 'request', 'changed', invoke)['error']['kind'], 'request_conflict')
        self.assertEqual(self.j.run('other', 'request', 'fp', invoke)['error']['kind'], 'request_conflict')
    def test_restart_unknown_and_done(self):
        with self.j.db() as db: db.execute('INSERT INTO requests VALUES(?,?,?,?,?,?,?)', ('lost','s','fp','running',None,time.time(),time.time()))
        self.j.close()
        fresh = self.j = RequestJournal(self.path)
        self.assertEqual(fresh.run('s','lost','fp',lambda: self.fail('must not resend'))['error']['kind'],'request_unknown')
        self.j.run('s','done','fp2',lambda: {'ok':True,'data':{'content':'saved'}})
        self.j.close()
        self.j = RequestJournal(self.path)
        self.assertEqual(self.j.status('s','done')['data']['content'],'saved')
    def test_clear_expire_and_failure(self):
        self.j.run('s','r','fp',lambda: {'ok':False,'error':{'kind':'timeout','message':'unknown fee'}})
        self.assertEqual(self.j.run('s','r','fp',lambda: self.fail('no retry'))['error']['kind'],'timeout')
        self.assertTrue(self.j.clear('s')['ok'])
        self.assertEqual(self.j.run('s','r','fp',lambda: self.fail('cleared replay'))['error']['kind'],'request_cleared')
        self.j.run('s','r2','fp2',lambda: {'ok':True,'data':{'content':'private reply'}})
        with self.j.db() as db: db.execute('UPDATE requests SET updated=0 WHERE request_id="r2"')
        self.assertEqual(self.j.status('s','r2')['error']['kind'],'request_expired')
    def test_exception_and_disk_privacy(self):
        def fail(): raise OSError('provider disconnected after accepting')
        self.assertEqual(self.j.run('s','r','fp',fail)['error']['kind'],'request_unknown')
        self.assertEqual(self.j.run('s','r','fp',lambda:self.fail('unknown replay'))['error']['kind'],'request_unknown')
        self.assertNotIn(b'provider disconnected',Path(self.path).read_bytes())
    def test_single_instance_and_connections_close(self):
        with self.assertRaises(RuntimeError): RequestJournal(self.path)
        import os
        before = len(os.listdir('/proc/self/fd')) if os.path.isdir('/proc/self/fd') else None
        for _ in range(300): self.j.status('missing', 'missing')
        if before is not None: self.assertLessEqual(len(os.listdir('/proc/self/fd')), before + 1)

    def test_dispatch_fixed_config_and_once(self):
        cr._JOURNAL=self.j; calls=[]
        secret='fixture-key-not-a-real-secret'; text='sensitive original prompt unique'
        body={'session_id':'s','request_id':'r','operation':'feedback:1','messages':[{'role':'user','content':text}]}
        cfg={'api_key':secret,'base_url':'https://fixture.invalid/v1','model':'fixture'}
        def call(*args,**kw): calls.append(kw); return True, {'content':'reply','model':'fixture'}
        def number(v,*args): return v
        def validate(*args): pass
        a=cr.dispatch('/api/ai/chinese/generate',body,cfg,call,number,validate)
        b=cr.dispatch('/api/ai/chinese/generate',body,cfg,call,number,validate)
        self.assertTrue(a['ok'] and b['ok']);self.assertEqual(len(calls),1);self.assertFalse(calls[0]['retry_compatibility'])
        raw=Path(self.path).read_bytes();self.assertNotIn(secret.encode(),raw);self.assertNotIn(text.encode(),raw)
        changed=dict(body,messages=[{'role':'user','content':'different'}]);self.assertEqual(cr.dispatch('/api/ai/chinese/generate',changed,cfg,call,number,validate)['error']['kind'],'request_conflict')
        self.assertEqual(cr.dispatch('/api/ai/chinese/status',{'session_id':'s','request_id':'r'},{},call,number,validate)['data']['content'],'reply')
        invalid=dict(body,request_id='x',messages=[{'role':'user','content':text*6000}]);self.assertEqual(cr.dispatch('/api/ai/chinese/generate',invalid,cfg,call,number,validate)['error']['kind'],'context_budget');self.assertEqual(len(calls),1)

    def test_thinking_profile_changes_identity_without_resending_old_request(self):
        cr._JOURNAL=self.j; calls=[]
        cfg={'api_key':'fixture-not-valid','base_url':'https://fixture.invalid/v1','model':'deepseek-flash'}
        body={'session_id':'s','request_id':'old','operation':'feedback:1','messages':[{'role':'user','content':'synthetic'}],'max_tokens':3000}
        def call(*args,**kw): calls.append(kw); return True, {'content':'saved','model':'deepseek-flash'}
        def number(v,*args): return v
        def validate(*args): pass
        self.assertTrue(cr.dispatch('/api/ai/chinese/generate',body,cfg,call,number,validate)['ok'])
        changed=cr.dispatch('/api/ai/chinese/generate',body,cfg,call,number,validate,thinking={'type':'disabled'})
        self.assertEqual(changed['error']['kind'],'request_conflict')
        self.assertEqual(len(calls),1)
        saved=cr.dispatch('/api/ai/chinese/status',body,cfg,call,number,validate,thinking={'type':'disabled'})
        self.assertEqual(saved['data']['content'],'saved')
        new=dict(body,request_id='new')
        self.assertTrue(cr.dispatch('/api/ai/chinese/generate',new,cfg,call,number,validate,thinking={'type':'disabled'})['ok'])
        self.assertEqual(len(calls),2)
        self.assertEqual(calls[-1]['thinking'],{'type':'disabled'})
        self.assertEqual(calls[-1]['max_tokens'],3000)
        self.assertFalse(calls[-1]['retry_compatibility'])

    def test_truncation_metadata_is_durable_and_budget_change_cannot_replay_old_id(self):
        cr._JOURNAL=self.j
        calls=[]
        cfg={'api_key':'synthetic-no-real-key','base_url':'https://fixture.invalid/v1','model':'synthetic-output-fixture'}
        body={'session_id':'cap-session','request_id':'old-cap-request','operation':'dispute:1:1:0:issue-0',
              'messages':[{'role':'user','content':'synthetic counterevidence'}],'max_tokens':3000}
        def call(*args,**kwargs):
            calls.append(kwargs)
            cap=kwargs['max_tokens']
            return False, {'kind':'truncated','message':'synthetic output exhaustion',
                'model':cfg['model'],'usage':{'prompt_tokens':10,'completion_tokens':cap,'total_tokens':10+cap,
                    'completion_tokens_details':{'reasoning_tokens':cap}},
                'finish_reason':'length','effective_parameters':{'max_tokens':cap},'elapsed_ms':123}
        def dispatch(value):
            return cr.dispatch('/api/ai/chinese/generate',value,cfg,call,lambda v,*a:v,lambda *a:None)
        original=dispatch(body)
        self.assertFalse(original['ok']);self.assertEqual(original['error']['usage']['completion_tokens'],3000)
        changed=dict(body,max_tokens=4096)
        self.assertEqual(dispatch(changed)['error']['kind'],'request_conflict')
        self.assertEqual(len(calls),1)
        restored=cr.dispatch('/api/ai/chinese/status',body,{},call,lambda v,*a:v,lambda *a:None)
        self.assertTrue(restored['cached']);self.assertEqual(restored['error'],original['error'])
        self.assertEqual(restored['error']['effective_parameters']['max_tokens'],3000)
        newer=dispatch(dict(changed,request_id='new-cap-request'))
        self.assertEqual(newer['error']['effective_parameters']['max_tokens'],4096)
        self.assertEqual(len(calls),2)
        self.assertEqual(dispatch(dict(changed,request_id='new-cap-request'))['error'],newer['error'])
        self.assertEqual(len(calls),2)
        self.assertTrue(all(not c['retry_compatibility'] for c in calls))

    def test_single_dispute_target_and_revision_share_existing_journal(self):
        cr._JOURNAL = self.j
        calls = []
        config = {'api_key': 'offline-fixture', 'base_url': 'https://fixture.invalid/v1', 'model': 'offline-fixture'}
        def call(messages, **kwargs):
            calls.append((messages, kwargs))
            target = json.loads(messages[-1]['content'])['targetIssue']['id']
            return True, {'content': json.dumps({'issue_id': target, 'decision': 'uncertain'}), 'model': 'offline-fixture'}
        def body(request_id, target, revision):
            payload = {'targetIssue': {'id': target}, 'userCounterevidence': [{'reason': 'synthetic', 'revision': revision}]}
            return {'session_id': 'scope-session', 'request_id': request_id,
                    'operation': f'dispute:1:{revision}:0:issue-{target}',
                    'messages': [{'role': 'user', 'content': json.dumps(payload)}], 'max_tokens': 3000}
        def dispatch(request):
            return cr.dispatch('/api/ai/chinese/generate', request, config, call, lambda value, *args: value, lambda *args: None)
        first = body('review-a', 'a', 1)
        self.assertTrue(dispatch(first)['ok'])
        self.assertTrue(dispatch(dict(first, request_id='same-target-alias'))['cached'])
        self.assertEqual(len(calls), 1)
        self.assertEqual(dispatch(body('review-a', 'b', 1))['error']['kind'], 'request_conflict')
        self.assertTrue(dispatch(body('review-b', 'b', 1))['ok'])
        self.assertTrue(dispatch(body('review-a-revised', 'a', 2))['ok'])
        self.assertEqual(len(calls), 3)
        restored = cr.dispatch('/api/ai/chinese/status', first, {}, call, lambda *args: None, lambda *args: None)
        self.assertEqual(json.loads(restored['data']['content'])['decision'], 'uncertain')
        self.assertEqual(len(calls), 3)
        self.assertTrue(self.j.clear('scope-session')['ok'])
        self.assertEqual(dispatch(first)['error']['kind'], 'request_cleared')
        self.assertEqual(len(calls), 3)
        self.assertTrue(all(kwargs['retry_compatibility'] is False for _, kwargs in calls))

if __name__=='__main__': unittest.main()
