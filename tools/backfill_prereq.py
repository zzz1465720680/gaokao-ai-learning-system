# -*- coding: utf-8 -*-
"""
backfill_prereq.py — 补齐知识卡的「前置知识」（协议第六条必填字段）。

此前 40/40 张语法卡片与 168/169 张总卡片的 prereq 为空，知识点依赖图没有真正建立。
本脚本按教学顺序为语法卡片写入前置知识，并顺带修正 3 条词汇卡片的 pos 字段。

用法：python tools/backfill_prereq.py
"""
import io
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))

# 语法卡片前置知识（按教学顺序）
PREREQ = {
    'GRAM-0001': [],
    'GRAM-0002': ['GRAM-0001'],
    'GRAM-0003': ['GRAM-0001'],
    'GRAM-0004': ['GRAM-0001'],
    'GRAM-0005': ['GRAM-0004'],
    'GRAM-0006': ['GRAM-0005'],
    'GRAM-0007': ['GRAM-0005'],
    'GRAM-0008': ['GRAM-0007'],
    'GRAM-0009': ['GRAM-0005'],
    'GRAM-0010': ['GRAM-0004', 'GRAM-0007'],
    'GRAM-0011': ['GRAM-0004', 'GRAM-0002'],
    'GRAM-0012': ['GRAM-0011', 'GRAM-0007'],
    'GRAM-0013': ['GRAM-0001'],
    'GRAM-0014': ['GRAM-0004'],
    'GRAM-0015': ['GRAM-0004', 'GRAM-0014'],
    'GRAM-0101': ['GRAM-0001', 'GRAM-0002'],
    'GRAM-0102': ['GRAM-0101'],
    'GRAM-0103': ['GRAM-0101'],
    'GRAM-0104': ['GRAM-0103'],
    'GRAM-0105': ['GRAM-0101'],
    'GRAM-0106': ['GRAM-0101'],
    'GRAM-0107': ['GRAM-0103', 'GRAM-0106'],
    'GRAM-0108': ['GRAM-0101', 'GRAM-0002'],
    'GRAM-0109': ['GRAM-0108'],
    'GRAM-0110': ['GRAM-0101', 'GRAM-0002'],
    'GRAM-0111': ['GRAM-0110'],
    'GRAM-0112': ['GRAM-0101', 'GRAM-0110', 'GRAM-0111'],
    'GRAM-0113': ['GRAM-0112'],
    'GRAM-0201': ['GRAM-0001', 'GRAM-0002'],
    'GRAM-0202': ['GRAM-0201'],
    'GRAM-0203': ['GRAM-0001', 'GRAM-0002'],
    'GRAM-0204': ['GRAM-0203'],
    'GRAM-0205': ['GRAM-0001'],
    'GRAM-0206': ['GRAM-0205'],
    'GRAM-0301': ['GRAM-0002'],
    'GRAM-0302': ['GRAM-0001'],
    'GRAM-0303': ['GRAM-0001'],
    'GRAM-0304': ['GRAM-0001'],
    'GRAM-0401': ['GRAM-0003', 'GRAM-0004'],
    'GRAM-0402': ['GRAM-0001'],
    'GRAM-0403': ['GRAM-0110'],
    'GRAM-0501': ['GRAM-0002'],
}

# 其他模块的高价值补充前置关系
CROSS = {
    'E': {  # 语法填空依赖对应语法卡片
        'FILL-0001': ['GRAM-0004'],
        'FILL-0002': ['GRAM-0004'],
        'FILL-0003': ['GRAM-0011'],
        'FILL-0004': ['GRAM-0112'],
        'FILL-0005': ['GRAM-0002'],
        'FILL-0006': ['GRAM-0303'],
        'FILL-0007': ['GRAM-0013'],
        'FILL-0008': ['GRAM-0301'],
        'FILL-0010': ['GRAM-0302'],
        'FILL-0011': ['GRAM-0201', 'GRAM-0203'],
        'FILL-0012': ['GRAM-0003'],
        'FILL-0013': ['GRAM-0013'],
    },
    'D': {
        'CLOZE-0002': ['CLOZE-0001'],
        'CLOZE-0003': ['CLOZE-0002'],
        'CLOZE-0004': ['CLOZE-0001'],
        'CLOZE-0005': ['CLOZE-0004'],
        'CLOZE-0006': ['CLOZE-0004'],
        'CLOZE-0007': ['CLOZE-0001'],
        'CLOZE-0008': ['CLOZE-0001'],
        'CLOZE-0009': ['CLOZE-0002'],
        'CLOZE-0010': ['CLOZE-0001'],
    },
    'C': {
        'READ-0003': ['READ-0001'],
        'READ-0004': ['READ-0003'],
        'READ-0006': ['READ-0005'],
        'READ-0007': ['READ-0006'],
        'READ-0009': ['READ-0001'],
        'READ-0010': ['READ-0009'],
        'READ-0011': ['READ-0010'],
        'READ-0013': ['READ-0012'],
        'READ-0015': ['READ-0005'],
        'READ-0016': ['READ-0015'],
        'READ-0017': ['READ-0016'],
        'READ-0018': ['READ-0017'],
        'READ-0019': ['READ-0012'],
        'READ-0021': ['READ-0020'],
        'READ-0022': ['READ-0004'],
    },
    'F': {
        'WRITE-0002': ['WRITE-0001'],
        'WRITE-0003': ['WRITE-0001'],
        'WRITE-0004': ['WRITE-0001'],
        'WRITE-0005': ['WRITE-0001'],
        'WRITE-0006': ['WRITE-0005'],
        'WRITE-0007': ['WRITE-0003'],
        'WRITE-0008': ['WRITE-0003'],
        'WRITE-0009': ['WRITE-0003'],
        'WRITE-0010': ['WRITE-0003'],
        'WRITE-0011': ['WRITE-0003'],
        'WRITE-0012': ['WRITE-0001'],
        'WRITE-0013': ['WRITE-0001'],
        'WRITE-0014': ['GRAM-0015'],
        'WRITE-0015': ['GRAM-0201'],
        'WRITE-0016': ['GRAM-0205'],
        'WRITE-0017': ['GRAM-0203'],
        'WRITE-0018': ['GRAM-0110'],
        'WRITE-0019': ['GRAM-0401'],
        'WRITE-0020': ['GRAM-0402'],
        'WRITE-0021': ['GRAM-0011'],
        'WRITE-0022': ['WRITE-0012'],
        'WRITE-0023': ['WRITE-0022'],
        'WRITE-0024': ['WRITE-0001'],
        'WRITE-0025': ['WRITE-0002'],
        'WRITE-0026': ['WRITE-0014'],
        'WRITE-0027': ['WRITE-0023'],
        'WRITE-0028': [],
        'WRITE-0029': ['WRITE-0028'],
        'WRITE-0030': ['WRITE-0029'],
        'WRITE-0031': ['WRITE-0030'],
        'WRITE-0032': ['WRITE-0029'],
        'WRITE-0033': ['WRITE-0028'],
        'WRITE-0034': ['WRITE-0012', 'WRITE-0032'],
    },
    'G': {
        'LISTEN-0002': ['LISTEN-0001'],
        'LISTEN-0003': ['LISTEN-0001'],
        'LISTEN-0004': ['LISTEN-0003'],
        'LISTEN-0005': ['LISTEN-0001'],
        'LISTEN-0006': ['LISTEN-0005'],
        'LISTEN-0007': ['LISTEN-0001'],
        'LISTEN-0008': ['LISTEN-0001'],
        'LISTEN-0009': ['LISTEN-0005'],
        'LISTEN-0010': ['LISTEN-0002', 'LISTEN-0003'],
    },
    'I': {
        'COMP-0002': ['COMP-0001'],
        'COMP-0003': ['COMP-0001'],
        'COMP-0004': ['COMP-0002', 'STRAT-0004'],
    },
    'H': {
        'STRAT-0002': ['STRAT-0001'],
        'STRAT-0003': ['STRAT-0002'],
        'STRAT-0004': ['STRAT-0001'],
        'STRAT-0005': ['STRAT-0001'],
        'STRAT-0006': ['STRAT-0005'],
    },
}

FILES = {
    'grammar': list(PREREQ.items()),
    'filling': list(CROSS['E'].items()),
    'cloze': list(CROSS['D'].items()),
    'reading': list(CROSS['C'].items()),
    'writing': list(CROSS['F'].items()),
    'listening': list(CROSS['G'].items()),
    'comprehensive': list(CROSS['I'].items()),
    'strategy': list(CROSS['H'].items()),
}


def patch_file(name, pairs):
    path = os.path.join(HERE, 'kbdata', name + '.py')
    src = io.open(path, encoding='utf-8').read()
    n = 0
    for kid, pre in pairs:
        pre_s = '[' + ', '.join("'%s'" % p for p in pre) + ']' if pre else '[]'
        # 定位该条目的调用块：从 "<fn>('MOD', 'ID'" 或 "<fn>('ID'" 开始，到下一个条目或文件结尾
        m = re.search(
            r"(\n    [a-z]+\(\s*(?:'[A-Z]',\s*)?'%s'.*?)(\n    [a-z]+\(|\n\])" % re.escape(kid),
            src, re.S)
        if not m:
            print('  ! 未找到 %s' % kid)
            continue
        block = m.group(1)
        if 'prereq=' in block:
            new_block = re.sub(r'prereq=\[[^\]]*\]', 'prereq=' + pre_s, block)
        else:
            # 在调用自身的收尾 ")" 前插入 prereq（最后一个 ")" 必为调用收尾）
            i = block.rfind(')')
            if i < 0:
                print('  ! 无收尾括号 %s' % kid)
                continue
            new_block = block[:i] + ', prereq=' + pre_s + block[i:]
        if new_block == block:
            print('  ! 未改动 %s' % kid)
            continue
        src = src[:m.start(1)] + new_block + src[m.end(1):]
        n += 1
    io.open(path, 'w', encoding='utf-8').write(src)
    return n


def fix_vocab_pos():
    """把 3 条非标准词性的词汇卡片 pos 改为规范写法（原值移入 forms 说明）"""
    path = os.path.join(HERE, 'kbdata', 'vocabulary.py')
    src = io.open(path, encoding='utf-8').read()
    fixes = [("pos='chunk'", "pos='n./v./adj.（词块）'"),
             ("pos='suffix'", "pos='suffix（后缀）'"),
             ("pos='suffix / prefix'", "pos='suffix / prefix（构词）'")]
    n = 0
    for a, b in fixes:
        c = src.count(a)
        src = src.replace(a, b)
        n += c
    io.open(path, 'w', encoding='utf-8').write(src)
    return n


def main():
    total = 0
    for name, pairs in FILES.items():
        p = os.path.join(HERE, 'kbdata', name + '.py')
        if not os.path.exists(p):
            continue
        n = patch_file(name, pairs)
        total += n
        print('  %-14s 补齐前置知识 %d 条' % (name, n))
    print('  vocabulary     修正 pos 字段 %d 处' % fix_vocab_pos())
    print('合计处理 %d 条' % total)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
