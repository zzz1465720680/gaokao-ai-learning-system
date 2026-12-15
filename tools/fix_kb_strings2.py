# -*- coding: utf-8 -*-
"""tools/fix_kb_strings2.py — 清理上一轮修复产生的「行首多余引号逗号」。

症状：修复后出现
       ', 'keep 是延续动词…'
即行首多出 `', `，应改为 `'`。
"""
import io
import glob
import os
import re
import ast

HERE = os.path.dirname(os.path.abspath(__file__))
QUOTE = chr(39)


def fix(path):
    lines = io.open(path, encoding='utf-8').read().split('\n')
    out, changed = [], 0
    pat = re.compile(r'^(\s*)' + QUOTE + r',\s*' + QUOTE)
    for ln in lines:
        m = pat.match(ln)
        if m:
            ln = m.group(1) + QUOTE + ln[m.end():]
            changed += 1
        out.append(ln)
    if changed:
        io.open(path, 'w', encoding='utf-8').write('\n'.join(out))
    return changed


def main():
    names = sorted(os.path.basename(p)[:-3] for p in glob.glob(os.path.join(HERE, 'kbdata', '*.py'))
                   if not os.path.basename(p).startswith('_'))
    bad = 0
    for f in names:
        p = os.path.join(HERE, 'kbdata', f + '.py')
        if not os.path.exists(p):
            continue
        n = fix(p)
        try:
            ast.parse(io.open(p, encoding='utf-8').read())
            print('%-12s 清理 %d 处 → 语法 OK' % (f, n))
        except SyntaxError as e:
            bad += 1
            print('%-12s 清理 %d 处 → 仍失败 line %s: %s' % (f, n, e.lineno, (e.text or '').strip()[:70]))
    return 1 if bad else 0


if __name__ == '__main__':
    raise SystemExit(main())
