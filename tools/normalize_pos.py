# -*- coding: utf-8 -*-
"""
normalize_pos.py — 规范词汇卡片的 `pos`（词性）字段。

此前部分卡片把说明文字写进了 pos（如 `n./v./adj.（词块）`、`suffix（后缀）`），
也有 `n. / v.` 这类空格不统一的写法。本脚本统一为受控词性标记：
  n. v. adj. adv. prep. conj. pron. num.  →  单/多词性，多词性用 "/" 连接且不留空格
  phr.    → 短语、词块类条目
  suffix / prefix / affix → 构词法类条目

用法：python tools/normalize_pos.py
"""
import io
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
PATH = os.path.join(HERE, 'kbdata', 'vocabulary.py')
SUPP2 = os.path.join(HERE, 'kbdata', 'supplement2.py')

# 精确替换表
EXACT = {
    'n./v./adj.（词块）': 'phr.',
    'n./v./adj.(词块)': 'phr.',
    'suffix（后缀）': 'suffix',
    'suffix / prefix（构词）': 'affix',
    'v. phrase': 'phr.',
    'prep. phrase': 'phr.',
    'chunk': 'phr.',
    'phrase': 'phr.',
}
WHITELIST = re.compile(r'^(n|v|adj|adv|prep|conj|pron|num|phr|suffix|prefix|affix)'
                       r'(\.)?(/(n|v|adj|adv|prep|conj|pron|num|phr)(\.)?)*$')


def norm(val):
    v0 = val.strip()
    if v0 in EXACT:
        return EXACT[v0]
    # 去掉全角/半角括号内的说明
    v0 = re.sub(r'[（(].*?[)）]', '', v0).strip()
    # 统一斜杠两侧空格
    v0 = re.sub(r'\s*/\s*', '/', v0)
    # 多词性时保证每项带点（n./v. 形式）
    parts = [p.strip() for p in v0.split('/') if p.strip()]
    out = []
    for p in parts:
        if p in ('n', 'v', 'adj', 'adv', 'prep', 'conj', 'pron', 'num', 'phr'):
            out.append(p + '.')
        else:
            out.append(p)
    return '/'.join(out) if out else v0


def patch(path):
    src = io.open(path, encoding='utf-8').read()
    n = 0

    def repl(m):
        nonlocal n
        old = m.group(1)
        new = norm(old)
        if new != old:
            n += 1
        return "pos='%s'" % new

    src = re.sub(r"pos='([^']*)'", repl, src)
    io.open(path, 'w', encoding='utf-8').write(src)
    return n


def main():
    total = 0
    for p in (PATH, SUPP2):
        if os.path.exists(p):
            c = patch(p)
            total += c
            print('  %-24s 规范化 %d 处' % (os.path.basename(p), c))
    print('合计 %d 处' % total)

    # 校验：全部 pos 必须落在白名单内
    import sys
    sys.path.insert(0, HERE)
    sys.path.insert(0, os.path.join(HERE, 'kbdata'))
    import importlib
    for m in ('vocabulary', 'supplement2'):
        mod = importlib.import_module(m)
        bad = [e['id'] + ':' + repr(e['pos']) for e in mod.ENTRIES
               if not WHITELIST.match(str(e.get('pos', '')))]
        print('  %-14s 不合规 pos：%s' % (m, bad if bad else '无'))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
