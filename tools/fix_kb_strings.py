# -*- coding: utf-8 -*-
"""tools/fix_kb_strings.py — 修复 KB 数据文件中「字符串跨行截断」的书写错误。

症状：某个列表元素写成
    ['规则一。', '规则二。
     '规则三'],
即第二行的字符串被换行截断，导致 SyntaxError: unterminated string literal。
修复：在换行处补上收尾引号与逗号，使其成为两个独立元素。
"""
import io
import glob
import os
import ast

HERE = os.path.dirname(os.path.abspath(__file__))
BACKSLASH = chr(92)
QUOTE = chr(39)


def unescaped_quotes(line):
    n, i = 0, 0
    while i < len(line):
        if line[i] == BACKSLASH:
            i += 2
            continue
        if line[i] == QUOTE:
            n += 1
        i += 1
    return n


def fix(path):
    lines = io.open(path, encoding='utf-8').read().split('\n')
    out, changed, pending = [], 0, 0
    for ln in lines:
        if pending % 2 == 1:
            if ln.lstrip().startswith(QUOTE):
                # 下一行是新的字符串元素：为上一行补上收尾引号与逗号
                prev = out[-1].rstrip()
                if not prev.endswith(','):
                    out[-1] = prev + QUOTE + ','
                    changed += 1
                    pending = 0
            elif ln.strip():
                # 纯粹的文字换行：把本行并回上一行，构成同一个字符串
                out[-1] = out[-1].rstrip() + ' ' + ln.strip()
                changed += 1
                pending = (unescaped_quotes(out[-1])) % 2
                continue
        out.append(ln)
        pending = (pending + unescaped_quotes(ln)) % 2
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
            print('%-12s 修复 %d 处  → 语法 OK' % (f, n))
        except SyntaxError as e:
            bad += 1
            print('%-12s 修复 %d 处  → 仍失败 line %s: %s' % (f, n, e.lineno, (e.text or '').strip()[:70]))
    return 1 if bad else 0


if __name__ == '__main__':
    raise SystemExit(main())
