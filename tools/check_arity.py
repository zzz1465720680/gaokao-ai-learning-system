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
import inspect
import io
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
KB = os.path.join(HERE, 'kbdata')
if HERE not in sys.path:
    sys.path.insert(0, HERE)

from kbdata import _common as _kb_common

SIGNATURES = {
    'simp': inspect.signature(_kb_common.simp),
    's': inspect.signature(_kb_common.simp),
    'gram': inspect.signature(_kb_common.gram),
    'w': inspect.signature(_kb_common.writing),
    'writing': inspect.signature(_kb_common.writing),
    'v': inspect.signature(_kb_common.vocabulary),
    'vocabulary': inspect.signature(_kb_common.vocabulary),
}


def entry_id(call):
    """取出该调用的 Knowledge ID：先查位置参数，再查关键字参数 id"""
    for a in call.args:
        if isinstance(a, ast.Constant) and isinstance(a.value, str):
            v = a.value
            if '-' in v and v.split('-')[0].isupper() and len(v.split('-')[1]) == 4:
                return v
    for kw in call.keywords:
        if kw.arg == 'id' and isinstance(kw.value, ast.Constant) and isinstance(kw.value.value, str):
            return kw.value.value
    return '<unknown>'


def check_call_binding(fname, node):
    """按 _common.py 真实函数签名绑定位置参数与具名参数，拦截缺参、重名与未知关键字。"""
    sig = SIGNATURES[fname]
    pos_args = [object()] * len(node.args)
    kw_args = {}
    dup_kws = []
    for kw in node.keywords:
        if kw.arg is None:
            continue
        if kw.arg in kw_args:
            dup_kws.append(kw.arg)
        kw_args[kw.arg] = object()
    if dup_kws:
        return '重复关键字参数: ' + ', '.join(dup_kws)
    try:
        sig.bind(*pos_args, **kw_args)
    except TypeError as exc:
        return str(exc)
    return None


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
            if fname not in SIGNATURES:
                continue
            total += 1
            err = check_call_binding(fname, node)
            if err:
                bad.append((name, node.lineno, entry_id(node), fname, err))
    print('检查卡片 %d 条' % total)
    if not bad:
        print('全部卡片参数绑定正确。')
        return 0
    print('发现问题 %d 条：' % len(bad))
    for name, ln, kid, fname, err in bad:
        print('  %-20s L%-5s %-12s %s() %s' % (name, ln, kid, fname, err))
    return 1


if __name__ == '__main__':
    sys.exit(main())
