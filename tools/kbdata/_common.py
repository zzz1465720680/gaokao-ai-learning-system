# -*- coding: utf-8 -*-
"""
kbdata/_common.py — 知识库条目构造器（所有模块共用）

目的：把 SCHEMA.md 里 20+ 个字段压成位置参数，减少重复、避免漏字段，
      同时保证每条都满足 schema 的最低要求。

字段顺序（各模块 builder 一致）：
  id, nameCn, level, importance, skillIds, unitIds,
  what, why, rules, conditions, formula, positives, negatives, examples,
  examHow, examTraps, pitfalls, vsSimilar, typicalErrors,
  trainItems, testItems, mastery, related
"""

REVIEW_DEFAULT = ('进入复习队列，按 0/1/3/7/14/30/60 天间隔复习；'
                  '掌握则延长间隔，不稳定保持，错误缩短；连续 2 次错误 → REINFORCEMENT 强化训练。')

# 模块前缀
PREFIX = {'A': 'VOC', 'B': 'GRAM', 'C': 'READ', 'D': 'CLOZE',
          'E': 'FILL', 'F': 'WRITE', 'G': 'LISTEN', 'H': 'STRAT', 'I': 'COMP'}
KBNAME = {'A': 'vocabulary', 'B': 'grammar', 'C': 'reading', 'D': 'cloze',
          'E': 'filling', 'F': 'writing', 'G': 'listening', 'H': 'strategy',
          'I': 'comprehensive'}


def ex(en, zh, analysis):
    """例句：英文 + 中文 + 句子分析"""
    return {'en': en, 'zh': zh, 'analysis': analysis}


def vs(name, diff):
    """与相似知识点的区别"""
    return {'name': name, 'diff': diff}


def _base(module, id, nameCn, level, importance, skillIds, unitIds, what, why,
          rules, conditions, formula, positives, negatives, examples, examHow,
          examTraps, pitfalls, vsSimilar, typicalErrors, trainItems, testItems,
          mastery, related, prereq, nameEn='', **extra):
    d = {
        'id': id, 'module': module, 'kb': KBNAME[module], 'nameCn': nameCn, 'nameEn': nameEn,
        'level': level, 'importance': importance,
        'prereq': list(prereq or []), 'skillIds': list(skillIds), 'unitIds': list(unitIds),
        'what': what, 'why': why, 'rules': list(rules), 'conditions': list(conditions),
        'formula': formula, 'positives': list(positives), 'negatives': list(negatives),
        'examples': list(examples), 'examHow': list(examHow), 'examTraps': list(examTraps),
        'pitfalls': list(pitfalls), 'vsSimilar': list(vsSimilar),
        'typicalErrors': list(typicalErrors), 'trainItems': list(trainItems),
        'testItems': list(testItems), 'mastery': mastery, 'related': list(related),
        'reviewRule': REVIEW_DEFAULT,
    }
    d.update(extra)
    return d


def simp(module, id, nameCn, level, importance, skillIds, unitIds, what, why,
         rules, conditions, formula, positives, negatives, examples, examHow,
         examTraps, pitfalls, vsSimilar, typicalErrors, trainItems, testItems,
         mastery, related, prereq=(), nameEn=''):
    """阅读 / 完形 / 语法填空 / 听力 / 策略 等通用条目"""
    return _base(module, id, nameCn, level, importance, skillIds, unitIds, what, why,
                 rules, conditions, formula, positives, negatives, examples, examHow,
                 examTraps, pitfalls, vsSimilar, typicalErrors, trainItems, testItems,
                 mastery, related, prereq, nameEn)


def gram(id, nameCn, level, importance, skillIds, unitIds, what, why,
         rules, conditions, formula, positives, negatives, examples, examHow,
         examTraps, pitfalls, vsSimilar, typicalErrors, trainItems, testItems,
         mastery, related, prereq=(), nameEn=''):
    return simp('B', id, nameCn, level, importance, skillIds, unitIds, what, why,
                rules, conditions, formula, positives, negatives, examples, examHow,
                examTraps, pitfalls, vsSimilar, typicalErrors, trainItems, testItems,
                mastery, related, prereq, nameEn)


def vocabulary(id, nameCn, level, importance, skillIds, unitIds, what, why,
               rules, conditions, formula, positives, negatives, examples, examHow,
               examTraps, pitfalls, vsSimilar, typicalErrors, trainItems, testItems,
               mastery, related, prereq=(), nameEn='',
               word='', pos='', phonetic='', meaningCn='', meaningEn='',
               examMeaning='', unfamiliarMeaning='', collocations=(), phrases=(),
               derivatives=(), synonyms=(), antonyms=(), forms='', contexts=(),
               confusables=(), difficulty='Intermediate', frequency='', theme='',
               relatedGrammar=(), relatedReadingSkill=()):
    return _base('A', id, nameCn, level, importance, skillIds, unitIds, what, why,
                 rules, conditions, formula, positives, negatives, examples, examHow,
                 examTraps, pitfalls, vsSimilar, typicalErrors, trainItems, testItems,
                 mastery, related, prereq, nameEn,
                 word=word or nameCn, pos=pos, phonetic=phonetic, meaningCn=meaningCn,
                 meaningEn=meaningEn, examMeaning=examMeaning,
                 unfamiliarMeaning=unfamiliarMeaning, collocations=list(collocations),
                 phrases=list(phrases), derivatives=list(derivatives),
                 synonyms=list(synonyms), antonyms=list(antonyms), forms=forms,
                 contexts=list(contexts), confusables=list(confusables),
                 difficulty=difficulty, frequency=frequency, theme=theme,
                 relatedGrammar=list(relatedGrammar),
                 relatedReadingSkill=list(relatedReadingSkill))


def writing(id, nameCn, level, importance, skillIds, unitIds, what, why,
            rules, conditions, formula, positives, negatives, examples, examHow,
            examTraps, pitfalls, vsSimilar, typicalErrors, trainItems, testItems,
            mastery, related, prereq=(), nameEn='', genre='', tiers=None):
    return _base('F', id, nameCn, level, importance, skillIds, unitIds, what, why,
                 rules, conditions, formula, positives, negatives, examples, examHow,
                 examTraps, pitfalls, vsSimilar, typicalErrors, trainItems, testItems,
                 mastery, related, prereq, nameEn,
                 genre=genre, tiers=tiers or {'basic': [], 'qualified': [], 'excellent': []})
