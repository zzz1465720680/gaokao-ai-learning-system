# -*- coding: utf-8 -*-
"""
build_qb_topics.py — 生成 tools/qb/topics.json（Question ID 的 TOPIC 段映射）

规则：每个知识点的 TOPIC 由它**首个可识别的 skillId** 决定；无法识别时回退到模块默认码。
输出：tools/qb/topics.json
  {
    "skill_to_topic": { "B3.3.1": "PART", ... },
    "knowledge_to_topic": { "GRAM-0110": {"domain":"GRAM","topic":"PART","question_prefix":"Q-GRAM-PART-"}, ... },
    "module_default": {...}
  }
用法：python tools/build_qb_topics.py
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

# ---- skill id → TOPIC 编码（人工审定，语义化、稳定、不复用）----
SKILL_TOPIC = {
    # A 词汇
    'A1.1.1': 'POLY', 'A1.1.2': 'POLY',
    'A1.2.1': 'CONF', 'A1.2.2': 'CONF',
    'A1.3.1': 'COLL', 'A1.3.2': 'COLL',
    'A1.4.1': 'DERIV', 'A1.4.2': 'DERIV',
    'A2.1.1': 'RWVOC',
    'A3.1.1': 'WCHNK', 'A3.2.1': 'APFNC',
    'A4.1.1': 'LSCENE',
    # B 语法
    'B1.1.1': 'SENT', 'B1.1.2': 'SENT',
    'B1.2.1': 'CLAU', 'B1.2.2': 'CLAU', 'B1.2.3': 'CLAU',
    'B1.3.1': 'CONJ',
    'B2.1.1': 'TENSE', 'B2.1.2': 'TENSE',
    'B2.2.1': 'VOICE',
    'B2.3.1': 'AGRE',
    'B2.4.1': 'MODAL',
    'B3.1.1': 'INF',
    'B3.2.1': 'GER',
    'B3.3.1': 'PART',
    'B3.4.1': 'NFIN', 'B3.4.2': 'NFIN',
    'B4.1.1': 'ARTP',
    'B4.2.1': 'PRON',
    'B4.3.1': 'ADJA',
    'B4.4.1': 'SPEC',
    # C 阅读
    'C1.1.1': 'DET', 'C1.1.2': 'DET',
    'C1.2.1': 'TRAP',
    'C2.1.1': 'INFER', 'C2.1.2': 'INFER',
    'C3.1.1': 'MAIN',
    'C3.2.1': 'TITLE',
    'C4.1.1': 'WGUESS',
    'C5.1.1': 'ATT',
    'C6.1.1': 'SEVEN', 'C6.1.2': 'SEVEN',
    'C7.1.1': 'SPEED', 'C7.1.2': 'STRUC',
    # D 完形
    'D1.1.1': 'LEXREP',
    'D1.2.1': 'LOGIC',
    'D1.3.1': 'EMOT',
    'D1.4.1': 'COLLO',
    'D2.1.1': 'METHOD',
    'D2.2.1': 'ATTR',
    # E 语法填空
    'E1.1.1': 'TENSEV',
    'E1.2.1': 'NONFIN',
    'E1.3.1': 'WFORM',
    'E2.1.1': 'ARTP',
    'E2.2.1': 'PRONC',
    'E2.3.1': 'LOGC',
    # F 写作
    'F1.1.1': 'STR3', 'F1.2.1': 'FMT', 'F1.3.1': 'UPG', 'F1.4.1': 'LETT',
    'F2.1.1': 'RSRC', 'F2.2.1': 'PLOT', 'F2.3.1': 'ACT', 'F2.4.1': 'EMO',
    'F2.5.1': 'LANG', 'F2.6.1': 'IMIT',
    # G 听力
    'G1.1.1': 'NUM', 'G1.2.1': 'SCENE', 'G1.3.1': 'ATTI',
    'G1.4.1': 'TOPIC', 'G1.5.1': 'MONO', 'G2.1.1': 'PHON',
    # H 策略
    'H1.1.1': 'TIME', 'H1.2.1': 'ORDER', 'H2.1.1': 'MIND',
    # I 综合
    'I1.1.1': 'LIMIT', 'I2.1.1': 'FULL', 'I3.1.1': 'PATTERN', 'I3.2.1': 'MOCK',
}

# 模块默认 TOPIC（回退用）
MODULE_DEFAULT = {
    'A': ('VOC', 'GEN'), 'B': ('GRAM', 'GEN'), 'C': ('READ', 'GEN'),
    'D': ('CLOZE', 'GEN'), 'E': ('FILL', 'GEN'), 'F': ('WRITE', 'GEN'),
    'G': ('LISTEN', 'GEN'), 'H': ('STRAT', 'GEN'), 'I': ('COMP', 'GEN'),
}


def load_js_object(path, varname):
    with open(path, 'r', encoding='utf-8') as f:
        txt = f.read()
    m = re.search(r'window\.' + varname + r'\s*=\s*', txt)
    body = txt[m.end():].rstrip().rstrip(';')
    return json.loads(body)


def main():
    kb = load_js_object(os.path.join(ROOT, 'js', 'data', 'knowledgeBase.js'), 'KNOWLEDGE_BASE')
    entries = kb['entries']

    k2t, unresolved = {}, []
    for e in entries:
        domain, topic = MODULE_DEFAULT[e['module']]
        for s in e.get('skillIds', []):
            if s in SKILL_TOPIC:
                topic = SKILL_TOPIC[s]
                break
        else:
            unresolved.append(e['id'])
        k2t[e['id']] = {
            'domain': domain,
            'topic': topic,
            'question_prefix': 'Q-%s-%s-' % (domain, topic),
        }

    out = {
        'meta': {
            'version': 'QB-TOPIC v1.0',
            'builtAt': '2026-09-15',
            'total_knowledge': len(entries),
            'topic_codes': sorted(set(v['topic'] for v in k2t.values())),
            'fallback_count': len(unresolved),
        },
        'skill_to_topic': SKILL_TOPIC,
        'module_default': {k: {'domain': v[0], 'topic': v[1]} for k, v in MODULE_DEFAULT.items()},
        'knowledge_to_topic': k2t,
    }
    dst = os.path.join(HERE, 'qb', 'topics.json')
    with open(dst, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)

    from collections import Counter
    c = Counter(v['topic'] for v in k2t.values())
    print('知识点 %d 个 → TOPIC 码 %d 种' % (len(entries), len(c)))
    print('  回退到模块默认码的知识点：%d 个 %s' % (len(unresolved), unresolved[:10]))
    for t, n in sorted(c.items()):
        print('  %-8s %3d' % (t, n))
    print('\n已写出 tools/qb/topics.json')


if __name__ == '__main__':
    main()
