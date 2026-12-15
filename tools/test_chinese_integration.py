"""Preserve the existing image opt-in while routing Chinese requests. No network."""
import importlib.util
from pathlib import Path
import unittest
spec=importlib.util.spec_from_file_location('integration_server',Path(__file__).resolve().parents[1]/'server/ai_server.py')
s=importlib.util.module_from_spec(spec);spec.loader.exec_module(s)
class Compatibility(unittest.TestCase):
    def test_official_deepseek_image_opt_in(self):
        self.assertTrue(s.image_capabilities({'base_url':'https://api.deepseek.com/v1','model':'deepseek-flash'})['image_input'])
        for base in ['http://api.deepseek.com/v1','https://api.deepseek.com.evil/v1','https://x@api.deepseek.com/v1','https://api.deepseek.com/v1?x=1','https://gateway.example/v1']:
            self.assertFalse(s.image_capabilities({'base_url':base,'model':'deepseek-flash'})['image_input'])
        self.assertFalse(s.image_capabilities({'base_url':'https://api.deepseek.com/v1','model':'deepseek-v4-pro-0813'})['image_input'])
    def test_real_pro_has_no_unverified_thinking_parameter(self):
        self.assertIsNone(s.chinese_thinking({'base_url':'https://api.deepseek.com/v1','model':'deepseek-v4-pro-0813'}))
        self.assertIsNone(s.chinese_thinking({'base_url':'https://gateway.example/v1','model':'deepseek-flash'}))
