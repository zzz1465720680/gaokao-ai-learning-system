import importlib.util
import io
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch
import urllib.error
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'server'))
spec=importlib.util.spec_from_file_location('training_server', ROOT/'server/ai_server.py')
server=importlib.util.module_from_spec(spec);spec.loader.exec_module(server)
import chinese_requests
class RouteTests(unittest.TestCase):
    def fake(self,path):
        h=server.Handler.__new__(server.Handler);h.path=path;h._origin_ok=lambda:True;h._read_json=lambda:{'session_id':'s','request_id':'r'};h._send=lambda code,data:(code,data);h._deny=lambda message:(403,message);return h
    def test_origin_gate_and_dispatch(self):
        h=self.fake('/api/ai/chinese/generate')
        with patch.object(chinese_requests,'dispatch',return_value={'ok':True}) as dispatch,patch.object(server.CFG,'runtime',return_value={'model':'fixture'}):
            self.assertEqual(h.do_POST(),(200,{'ok':True}));self.assertEqual(dispatch.call_args.args[2],{'model':'fixture'})
            h._origin_ok=lambda:False;self.assertEqual(h.do_POST()[0],403);self.assertEqual(dispatch.call_count,1)
    def test_old_generate_unchanged(self):
        h=self.fake('/api/ai/generate');h._generate=lambda body:('old',body)
        self.assertEqual(h.do_POST()[0],'old')
    def test_verified_profile_sent_only_on_chinese_route(self):
        cfg={'base_url':'https://api.deepseek.com/v1','model':'deepseek-flash'}
        self.assertIsNone(server.chinese_thinking(cfg))
        h=self.fake('/api/ai/chinese/generate')
        with patch.object(server,'chinese_thinking',return_value={'type':'disabled'}),patch.object(chinese_requests,'dispatch',return_value={'ok':True}) as dispatch,patch.object(server.CFG,'runtime',return_value=cfg):
            self.assertEqual(h.do_POST(),(200,{'ok':True}))
            self.assertEqual(dispatch.call_args.kwargs['thinking'],{'type':'disabled'})
        general=self.fake('/api/ai/generate');general._generate=lambda body:body
        self.assertNotIn('thinking',general.do_POST())
    def test_training_disables_compatibility_retry(self):
        class Opener:
            def __init__(self):self.count=0
            def open(self,*a,**kw):self.count+=1;raise urllib.error.HTTPError('https://fixture.invalid',400,'bad',{},io.BytesIO(b'unsupported temperature'))
        cfg={'base_url':'https://fixture.invalid/v1','api_key':'fixture-not-real','model':'fixture','timeout_ms':10000,'max_tokens':100,'temperature':.3}
        op=Opener()
        with patch.object(server.urllib.request,'build_opener',return_value=op),patch.object(server,'compatibility_adjustment',return_value='retry'):
            ok,res=server.call_chat([{'role':'user','content':'text'}],config=cfg,retry_compatibility=False)
        self.assertFalse(ok);self.assertEqual(op.count,1)
        op=Opener()
        with patch.object(server.urllib.request,'build_opener',return_value=op),patch.object(server,'compatibility_adjustment',return_value='retry'):
            server.call_chat([{'role':'user','content':'text'}],config=cfg)
        self.assertEqual(op.count,3)
    def test_empty_truncated_answer_keeps_returned_usage_without_reasoning_text(self):
        usage={'prompt_tokens':17,'completion_tokens':4096,'total_tokens':4113,
               'completion_tokens_details':{'reasoning_tokens':4096}}
        payload={'model':'synthetic-output-fixture','usage':usage,
                 'choices':[{'finish_reason':'length','message':{
                     'content':None,'reasoning_content':'HIDDEN_REASONING_MUST_NOT_BE_RETAINED'}}]}
        class Response:
            def __enter__(self):return self
            def __exit__(self,*args):pass
            def read(self):return json.dumps(payload).encode()
        class Opener:
            def __init__(self):self.count=0
            def open(self,*args,**kwargs):self.count+=1;return Response()
        cfg={'base_url':'https://fixture.invalid/v1','api_key':'synthetic-no-real-key',
             'model':'synthetic-output-fixture','timeout_ms':10000,'max_tokens':3000,'temperature':.3}
        opener=Opener()
        with patch.object(server.urllib.request,'build_opener',return_value=opener):
            ok,result=server.call_chat([{'role':'user','content':'synthetic'}],
                max_tokens=4096,config=cfg,retry_compatibility=False)
        self.assertFalse(ok);self.assertEqual(result['kind'],'truncated')
        self.assertEqual(result['model'],payload['model']);self.assertEqual(result['usage'],usage)
        self.assertEqual(result['finish_reason'],'length')
        self.assertEqual(result['effective_parameters']['max_tokens'],4096)
        self.assertEqual(opener.count,1)
        self.assertNotIn('HIDDEN_REASONING_MUST_NOT_BE_RETAINED',json.dumps(result))
        self.assertNotIn(cfg['api_key'],json.dumps(result))
        payload.pop('usage');payload['choices'][0]['finish_reason']='stop'
        with patch.object(server.urllib.request,'build_opener',return_value=opener):
            ok,result=server.call_chat([{'role':'user','content':'synthetic'}],config=cfg,retry_compatibility=False)
        self.assertFalse(ok);self.assertIsNone(result['usage'])
        self.assertEqual(result['kind'],'empty_response')
if __name__=='__main__':unittest.main()
