#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/tests/architecture-guards.py — tools/check_architecture.py（A1–A9）正负向单测。

验证新迁入代码门禁的架构红线能真实拦截违规，且当前仓库全部通过：
  1. 实时仓库运行 check_architecture.main() 返回 0；
  2. A6 正负向：允许合法 ES5 + async function + 正则里的 =>；拦截 const/let/class/import/export/箭头函数/eval/package.json；
  3. A7 负向：拦截 SCHEMA != 4 与 index.html 漏写 ?v=；
  4. A8 负向：拦截缺失 _origin_ok / NoCrossHostRedirect / ProxyHandler({}) / AI.isConfigured；
  5. A9 负向：拦截缺失 [hidden] 守卫与 IME isComposing/229 守卫。
"""

import os
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import check_architecture as arch  # noqa: E402


def _write(base, rel, content):
    full = os.path.join(base, rel)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, 'w', encoding='utf-8') as f:
        f.write(content)


class ArchitectureGuardsTest(unittest.TestCase):
    def test_live_repo_passes_all_guards(self):
        self.assertEqual(arch.check_a1_index_order(), [])
        self.assertEqual(arch.check_a2_core_layering(), [])
        self.assertEqual(arch.check_a3_lifecycle_sot(), [])
        self.assertEqual(arch.check_a4_security_and_hygiene(), [])
        a5_errs, _ = arch.check_a5_size_ratchet()
        self.assertEqual(a5_errs, [])
        self.assertEqual(arch.check_a6_zero_dep_and_syntax(), [])
        self.assertEqual(arch.check_a7_storage_and_cache(), [])
        self.assertEqual(arch.check_a8_backend_security(), [])
        self.assertEqual(arch.check_a9_ui_guards(), [])
        self.assertEqual(arch.check_a10_recurring_defect_ratchets(), [])

    def test_a6_allows_valid_es5_async_and_regex_arrow(self):
        good = """
        (function () {
          'use strict';
          // const comment_ignored = () => 1;
          var s = "let x = 1; =>";
          var r = /<=>|=>/g;
          async function load() { return s.replace(r, ''); }
          window.Demo = { load: load };
        })();
        """
        self.assertEqual(arch.check_js_syntax_source('js/ui/good.js', good), [])

    def test_a6_blocks_es6_esm_eval_and_package_json(self):
        bad_cases = [
            ('const a = 1;', 'const/let'),
            ('let b = 2;', 'const/let'),
            ('class Foo {}', 'class'),
            ('import x from "./x.js";', 'ESM'),
            ('export function f() {}', 'ESM'),
            ('var f = function(x) { return [1].map(y => y + 1); };', '箭头函数'),
            ('eval("1+1");', 'eval'),
            ('new Function("return 1");', 'eval'),
        ]
        for code, needle in bad_cases:
            errs = arch.check_js_syntax_source('js/ui/bad.js', code)
            self.assertTrue(errs, '应拦截: %s' % code)
            self.assertTrue(any(needle in e for e in errs), '错误消息应含 %s: %r' % (needle, errs))

        with tempfile.TemporaryDirectory() as td:
            _write(td, 'package.json', '{}')
            errs = arch.check_a6_zero_dep_and_syntax(root=td)
            self.assertTrue(any('package.json' in e for e in errs))

    def test_a7_blocks_schema_drift_and_missing_cache_bust(self):
        with tempfile.TemporaryDirectory() as td:
            _write(td, 'js/core/store.js', 'var SCHEMA = 5;\n')
            _write(td, 'index.html', '<script src="js/core/store.js"></script><link rel="stylesheet" href="css/style.css?v=1">')
            errs = arch.check_a7_storage_and_cache(root=td)
            self.assertTrue(any('SCHEMA = 4' in e for e in errs))
            self.assertTrue(any('?v=' in e and 'store.js' in e for e in errs))

    def test_a8_blocks_missing_backend_security_guards(self):
        with tempfile.TemporaryDirectory() as td:
            _write(td, 'server/ai_server.py', 'def serve(): pass\n')
            _write(td, 'desktop_launcher.py', 'import urllib.request\n')
            _write(td, 'js/core/ai.js', 'window.AI = {};\n')
            errs = arch.check_a8_backend_security(root=td)
            self.assertEqual(len(errs), 5, '应检出全部 5 项安全/容错缺失: %r' % errs)

    def test_a9_blocks_missing_hidden_and_ime_guards(self):
        with tempfile.TemporaryDirectory() as td:
            _write(td, 'css/focus-mode.css', '.focus-pause-mask { display: flex; }\n')
            _write(td, 'css/study-assist.css', '.study-assist[hidden] { display: none !important; }\n')
            _write(td, 'css/word-lookup.css', '.wl[hidden] { display: none !important; }\n')
            _write(td, 'js/ui/study-assist.js', 'el.addEventListener("keydown", function(e){});\n')
            errs = arch.check_a9_ui_guards(root=td)
            self.assertTrue(any('focus-mode.css' in e for e in errs))
            self.assertTrue(any('study-assist.js' in e for e in errs))

    def test_a10_blocks_missing_isconnected_and_unsafe_cyclic_mock(self):
        with tempfile.TemporaryDirectory() as td:
            _write(td, 'js/ui/new-overlay.js', 'PageLifecycle.registerDraftFlusher("x", fn); document.addEventListener("keydown", fn);\n')
            _write(td, 'tools/tests/new-test.cjs', 'var n = { parentNode: null, children: [] };\n')
            errs = arch.check_a10_recurring_defect_ratchets(root=td)
            self.assertTrue(any('new-overlay.js' in e and 'isConnected' in e for e in errs))
            self.assertTrue(any('new-test.cjs' in e and 'enumerable: false' in e for e in errs))


if __name__ == '__main__':
    unittest.main(verbosity=2)
