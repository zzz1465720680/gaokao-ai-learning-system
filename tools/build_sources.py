# -*- coding: utf-8 -*-
"""
build_sources.py — 由 tools/kb/sources.json 生成 js/data/sources.js（Source Registry 数据层）

V5 §32：来源统一登记，知识点与题目只保存 source_id。

用法：python tools/build_sources.py
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(HERE, 'kb', 'sources.json')
OUT = os.path.join(ROOT, 'js', 'data', 'sources.js')


def main():
    with open(SRC, 'r', encoding='utf-8') as f:
        reg = json.load(f)
    data = {
        'meta': reg['meta'],
        'sources': reg['sources'],
        'index': {s['source_id']: s for s in reg['sources']},
        'typeEnum': reg['type_enum'],
    }
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('// 自动生成，请勿手改；改来源登记请编辑 tools/kb/sources.json 后运行 tools/build_sources.py\n')
        f.write('window.SOURCE_REGISTRY = %s;\n' % json.dumps(data, ensure_ascii=False, indent=1))
    print('已写出 js/data/sources.js')
    print('  来源 %d 条：%s' % (len(reg['sources']),
                              ', '.join('%s(%s)' % (s['source_id'], s['type']) for s in reg['sources'])))


if __name__ == '__main__':
    main()
