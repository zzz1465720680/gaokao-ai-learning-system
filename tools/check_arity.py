# -*- coding: utf-8 -*-
"""
check_arity.py — 检查知识库源文件中每条卡片的「位置参数个数」是否正确。

_common.py 的构造器签名固定，位置参数多一个或少一个都会导致字段错位
（例如 mastery 落到 related 槽位），必须逐条核对。

期望位置参数个数：
  simp / s                 → 24（含 module）
  gram / w / v / writing / vocabulary → 23（不含 module）

用法：python tools/check_arity.py
"""
import ast
import glob
import io
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
KB = os.path.join(HERE, 'kbdata')

EXPECT = {'simp': 24, 's': 24, 'w': 23, 'v': 23, 'gram': 23, 'writing': 23, 'vocabulary': 23}
ALLOWED = ('prereq', 'nameEn', 'genre', 'tiers', 'word', 'pos', 'phonetic', 'meaningCn',
           'meaningEn', 'examMeaning', 'unfamiliarMeaning', 'collocations', 'phrases',
           'derivatives', 'synonyms', 'antonyms', 'forms', 'contexts', 'confusables',
           'difficulty', 'frequency', 'theme', 'relatedGrammar', 'relatedReadingSkill')


def entry_id(call):
    """取出该调用的 Knowledge ID：第一个字符串常量，或第二个（s 的形态）"""
    for a in call.args:
        if isinstance(a, ast.Constant) and isinstance(a.value, str):
            v = a.value
            if '-' in v and v.split('-')[0].isupper() and len(v.split('-')[1]) == 4:
                return v
    # s('D', 'CLOZE-0001', ...) 已在上面覆盖；若有 nameEn 关键字也可忽略
    return '<unknown>'


def main():
    bad = []
    total = 0
    for path in sorted(glob.glob(os.path.join(KB, '*.py'))):
        name = os.path.basename(path)
        if name.startswith('_'):
            continue
        tree = ast.parse(io.open(path, encoding='utf-8').read())
        for node in ast.walk(tree):
            if not isinstance(node, ast.Call):
                continue
            fn = node.func
            fname = fn.id if isinstance(fn, ast.Name) else (fn.attr if isinstance(fn, ast.Attribute) else None)
            if fname not in EXPECT:
                continue
            total += 1
            exp = EXPECT[fname]
            got = len(node.args)
            kws = [k.arg for k in node.keywords if k.arg]
            unknown = [k for k in kws if k not in ALLOWED]
            if got != exp or unknown:
                bad.append((name, node.lineno, entry_id(node), fname, got, exp, unknown))
    print('检查卡片 %d 条' % total)
    if not bad:
        print('全部位置参数个数正确。')
        return 0
    print('发现问题 %d 条：' % len(bad))
    for name, ln, kid, fname, got, exp, unknown in bad:
        print('  %-20s L%-5s %-12s %s() 位置参数 %d（应 %d）%s' %
              (name, ln, kid, fname, got, exp,
               '  未知关键字: ' + ','.join(unknown) if unknown else ''))
    return 1


if __name__ == '__main__':
    sys.exit(main())
