# -*- coding: utf-8 -*-
"""
build_kb_docs.py — 导出知识库的人读文档

输出：
  docs/06-知识库.md          全部知识卡片（按模块分组，含全部字段）
  docs/07-知识库总览.md      覆盖统计 + Knowledge ID 索引 + 绑定关系

用法：python tools/build_kb_docs.py
"""
import io
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DOCS = os.path.join(ROOT, 'docs', 'archive', 'v1-english-kb')
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, 'kbdata'))

import curriculum as C  # noqa: E402
import build_kb as B  # noqa: E402

MOD_NAME = {m['id']: m['nameCn'] for m in C.MODULES}
LEVEL = {1: '基础', 2: '核心', 3: '进阶', 4: '拔高'}
IMP = {'must': '★★★ 必备', 'high': '★★ 常考', 'normal': '★ 低频'}


def sec(L, title, v):
    if isinstance(v, list):
        if not v:
            return
        L.append('**%s**' % title)
        L.append('')
        for x in v:
            if isinstance(x, dict):
                if 'en' in x:
                    L.append('- *%s*' % x['en'])
                    L.append('  - %s' % x.get('zh', ''))
                    L.append('  - 分析：%s' % x.get('analysis', ''))
                elif 'name' in x:
                    L.append('- **%s**：%s' % (x['name'], x.get('diff', '')))
            else:
                L.append('- %s' % x)
        L.append('')
    elif v:
        L.append('**%s**：%s' % (title, v))
        L.append('')


def card_md(e):
    L = []
    L.append('### %s　%s' % (e['id'], e['nameCn']))
    L.append('')
    meta = ['模块 %s %s' % (e['module'], MOD_NAME[e['module']]),
            '层级 %s' % LEVEL.get(e['level'], e['level']),
            '重要度 %s' % IMP.get(e['importance'], e['importance']),
            '类型 %s' % e['kb']]
    if e.get('nameEn'):
        meta.append('英文 %s' % e['nameEn'])
    L.append('`' + '`　`'.join(meta) + '`')
    L.append('')
    L.append('| 绑定 | 值 |')
    L.append('|---|---|')
    L.append('| Knowledge Map skill | %s |' % ('、'.join(e.get('skillIds') or []) or '—'))
    L.append('| Master Plan Unit | %s |' % ('、'.join(e.get('unitIds') or []) or '—'))
    L.append('| 前置知识 | %s |' % ('、'.join(e.get('prereq') or []) or '—'))
    L.append('| 关联知识点 | %s |' % ('、'.join(e.get('related') or []) or '—'))
    L.append('')
    sec(L, '是什么', e.get('what'))
    sec(L, '为什么重要', e.get('why'))
    sec(L, '核心规则', e.get('rules'))
    sec(L, '使用条件 / 识别条件', e.get('conditions'))
    sec(L, '结构公式 / 解题步骤', e.get('formula'))
    sec(L, '正例', e.get('positives'))
    sec(L, '反例', e.get('negatives'))
    sec(L, '例句与句子分析', e.get('examples'))
    sec(L, '高考常见考法', e.get('examHow'))
    sec(L, '高考常见陷阱', e.get('examTraps'))
    sec(L, '易错点', e.get('pitfalls'))
    sec(L, '与相似知识点的区别', e.get('vsSimilar'))
    sec(L, '典型错误', e.get('typicalErrors'))
    sec(L, '训练题', e.get('trainItems'))
    sec(L, '检测题', e.get('testItems'))
    sec(L, '掌握标准', e.get('mastery'))
    sec(L, '复习规则', e.get('reviewRule'))

    if e.get('tiers'):
        L.append('**三级进阶（基础 → 合格 → 优秀）**')
        L.append('')
        for k, cn in (('basic', '基础'), ('qualified', '合格'), ('excellent', '优秀')):
            for t in (e['tiers'].get(k) or []):
                L.append('- **%s**：%s' % (cn, t))
        L.append('')

    if e['kb'] == 'vocabulary':
        L.append('**词汇卡片**')
        L.append('')
        for k, cn in (('word', '单词'), ('pos', '词性'), ('phonetic', '音标'),
                      ('meaningCn', '核心释义'), ('meaningEn', '英文释义'),
                      ('examMeaning', '高考常见释义'), ('unfamiliarMeaning', '熟词生义'),
                      ('forms', '词形变化'), ('difficulty', '难度'), ('theme', '主题'),
                      ('frequency', '出现频率')):
            if e.get(k):
                L.append('- %s：%s' % (cn, e[k]))
        for k, cn in (('collocations', '常见搭配'), ('phrases', '固定短语'),
                      ('derivatives', '派生词'), ('synonyms', '同义词'), ('antonyms', '反义词'),
                      ('contexts', '高考语境'), ('confusables', '易混淆词')):
            if e.get(k):
                L.append('- %s：%s' % (cn, '；'.join(e[k])))
        L.append('')
    L.append('---')
    L.append('')
    return '\n'.join(L)


def main():
    entries, loaded, missing = B.load_entries()
    errs, warns, by_id, missing_skills, skills = B.validate(entries)
    os.makedirs(DOCS, exist_ok=True)

    # ---- 06 全部卡片 ----
    L = ['# 06 · 高考英语核心知识库（Knowledge Base）', '',
         '> 与 Knowledge Map 的区别：Knowledge Map 只有层级与名称；知识库是**可真正用于教学的知识卡片**。',
         '> 每条卡片通过 **Knowledge ID** 与 Knowledge Map、Master Plan、Daily Plan、错题、复习队列、测试系统关联。',
         '']
    L.append('共 **%d** 条知识卡片。Knowledge Map 叶子 skill 覆盖 **%d/%d**。' %
             (len(entries), len(skills) - len(missing_skills), len(skills)))
    L.append('')
    for m in C.MODULES:
        sub = [e for e in entries if e['module'] == m['id']]
        if not sub:
            continue
        L.append('## %s · %s（%s）— %d 条' % (m['id'], m['nameCn'], m['name'], len(sub)))
        L.append('')
        for e in sorted(sub, key=lambda x: x['id']):
            L.append(card_md(e))
    io.open(os.path.join(DOCS, '06-知识库.md'), 'w', encoding='utf-8').write('\n'.join(L))
    print('  docs/archive/v1-english-kb/06-知识库.md')

    # ---- 07 总览与索引 ----
    T = ['# 07 · 知识库总览与 Knowledge ID 索引', '',
         '## 一、覆盖统计', '',
         '| 模块 | 名称 | 卡片数 | Knowledge Map skill | 已覆盖 |', '|---|---|---|---|---|']
    for m in C.MODULES:
        sub = [e for e in entries if e['module'] == m['id']]
        mskills = [k for k, v in skills.items() if v['module'] == m['id']]
        cov = [k for k in mskills if any(k in (e.get('skillIds') or []) for e in entries)]
        if not sub and not mskills:
            continue
        T.append('| %s | %s | %d | %d | %d |' % (m['id'], m['nameCn'], len(sub), len(mskills), len(cov)))
    T.append('| **合计** | | **%d** | **%d** | **%d** |' % (len(entries), len(skills), len(skills) - len(missing_skills)))
    T += ['', '## 二、Knowledge ID 索引（全部 %d 条）' % len(entries), '',
          '| Knowledge ID | 名称 | 模块 | 层级 | 重要度 | Map skill | Unit |', '|---|---|---|---|---|---|---|']
    for e in sorted(entries, key=lambda x: x['id']):
        T.append('| `%s` | %s | %s | %s | %s | %s | %s |' %
                 (e['id'], e['nameCn'], e['module'], LEVEL.get(e['level'], e['level']),
                  IMP.get(e['importance'], e['importance']),
                  '、'.join(e.get('skillIds') or []), '、'.join(e.get('unitIds') or [])))
    T += ['', '## 三、未覆盖的 Knowledge Map skill', '']
    if missing_skills:
        for s in missing_skills:
            T.append('- `%s` %s（模块 %s）' % (s, skills[s]['nameCn'], skills[s]['module']))
    else:
        T.append('无。Knowledge Map 的 %d 个叶子 skill 已 100%% 覆盖。' % len(skills))
    T.append('')
    io.open(os.path.join(DOCS, '07-知识库总览.md'), 'w', encoding='utf-8').write('\n'.join(T))
    print('  docs/archive/v1-english-kb/07-知识库总览.md')
    return 0


if __name__ == '__main__':
    sys.exit(main())
