"""Offline capability and payload validation. Never reads credentials or makes requests."""
import base64
import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('ask_ai_server', ROOT / 'server/ai_server.py')
server = importlib.util.module_from_spec(spec)
spec.loader.exec_module(server)
PNG = 'data:image/png;base64,' + base64.b64encode(b'\x89PNG\r\n\x1a\nmock').decode()
CFG = {'base_url': 'https://api.deepseek.com', 'model': 'deepseek-flash'}

def message(url=PNG, role='user'):
    return [{'role': role, 'content': [{'type': 'text', 'text': '解释这一步'}, {'type': 'image_url', 'image_url': {'url': url}}]}]

class Images(unittest.TestCase):
    def test_verified_exact_provider_model(self):
        for path in ('', '/', '/v1', '/v1/', '/chat/completions', '/v1/chat/completions'):
            self.assertTrue(server.image_capabilities(dict(CFG, base_url='https://api.deepseek.com' + path))['image_input'])
        for url in ('https://gateway.example/v1', 'https://api.deepseek.com.evil.test', 'http://api.deepseek.com', 'https://api.deepseek.com:444', 'https://x@api.deepseek.com', 'https://api.deepseek.com?x=1', 'https://api.deepseek.com/other'):
            self.assertFalse(server.image_capabilities(dict(CFG, base_url=url))['image_input'])
        for model in ('deepseek-v4-flash', 'deepseek-chat', '', 'DeepSeek Flash'):
            self.assertFalse(server.image_capabilities(dict(CFG, model=model))['image_input'])
    def test_text_preserved(self):
        server.validate_message_content([{'role':'system', 'content':'答疑'}, {'role':'user','content':'问题'}], {})
    def test_supported_image(self):
        server.validate_message_content(message(), CFG)
    def test_unknown_provider_stops_before_network(self):
        with patch.object(server.urllib.request, 'build_opener', side_effect=AssertionError('network forbidden')):
            ok, result = server.call_chat(message(), config={'base_url':'https://gateway.example', 'model':'deepseek-flash'})
        self.assertFalse(ok); self.assertIn('尚未核验', result['message'])
    def test_invalid_parts(self):
        invalid = [message(role='system'), message(role='assistant'), message('https://example.org/image.png'), message('data:image/svg+xml;base64,PHN2Zz4='), message('data:image/png;base64,eA=='), message('data:image/png;base64,===='), message(42), message({'url':'nested'}), message()+message()]
        invalid += [[{'role':'user','content':[{'type':'file','file_id':'file-example'}]}], [{'role':'user','content':[None]}], [{'role':'user','content':[]}]]
        for messages in invalid:
            with self.subTest(messages=str(messages)[:120]), self.assertRaises(ValueError):
                server.validate_message_content(messages, CFG)
    def test_size_boundary(self):
        raw = b'\x89PNG\r\n\x1a\n' + b'0' * (server.MAX_IMAGE_BYTES - 8)
        server.validate_message_content(message('data:image/png;base64,'+base64.b64encode(raw).decode()), CFG)
        with self.assertRaises(ValueError):
            server.validate_message_content(message('data:image/png;base64,'+base64.b64encode(raw+b'0').decode()), CFG)
    def test_snapshot_has_no_credential(self):
        cfg = server.AiConfig(); cfg.base_url=CFG['base_url']; cfg.model=CFG['model']
        self.assertTrue(cfg.snapshot()['capabilities']['image_input'])
        self.assertNotIn('api_key', cfg.snapshot())

if __name__ == '__main__': unittest.main()
