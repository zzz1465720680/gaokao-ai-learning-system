# -*- coding: utf-8 -*-
"""
audit_kb.py — 对照 V3《高考英语核心知识库建设协议》逐条审计知识库，找出遗漏项。

协议中明确枚举的清单：
  四、Vocabulary Knowledge Base  —— 24 个字段
  五/七、Grammar 知识树 —— 14 个一级分支；非谓语必须细分
  六、Grammar Knowledge Card —— 23 个必填字段
  八、Reading Knowledge Base —— 20 个能力项
  九、Cloze / Grammar Filling —— 15 个知识点
  十、Writing Knowledge Base —— 句型/结构/12 类文体/三级进阶
  十一、Listening Knowledge Base —— 17 个知识点
另检查：前置知识是否空缺、字段完整性、ID 规范、绑定完整性。

用法：python tools/audit_kb.py
"""
import io
import os
import re
import sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, 'kbdata'))

import build_kb as B  # noqa: E402

# ---------------------------------------------------------------- 协议清单
# 四、Vocabulary 必填字段（24 项）
VOCAB_FIELDS = {
    'Word ID': 'id', '单词': 'word', '词性': 'pos', '音标': 'phonetic',
    '核心中文释义': 'meaningCn', '英文释义': 'meaningEn', '高考常见释义': 'examMeaning',
    '熟词生义': 'unfamiliarMeaning', '常见搭配': 'collocations', '固定短语': 'phrases',
    '派生词': 'derivatives', '同义词': 'synonyms', '反义词': 'antonyms',
    '常见词形变化': 'forms', '例句': 'examples', '高考语境': 'contexts',
    '常见错误': 'typicalErrors', '易混淆词': 'confusables', '词汇难度': 'difficulty',
    '重要程度': 'importance', '出现频率': 'frequency', '所属主题': 'theme',
    '关联语法': 'relatedGrammar', '关联阅读技能': 'relatedReadingSkill',
}

# 五、Grammar 知识树一级分支（14）
GRAMMAR_BRANCHES = [
    ('Sentence Structure', ['句子结构', '基本句型', '句子成分']),
    ('Tenses', ['时态']),
    ('Non-finite Verbs', ['非谓语']),
    ('Clauses', ['从句']),
    ('Modal Verbs', ['情态']),
    ('Passive Voice', ['被动', '语态']),
    ('Subjunctive / Hypothetical', ['虚拟']),
    ('Inversion', ['倒装']),
    ('Emphasis', ['强调']),
    ('Agreement', ['主谓一致', '一致']),
    ('Articles', ['冠词']),
    ('Prepositions', ['介词']),
    ('Conjunctions', ['连词', '并列']),
    ('Word Formation', ['构词', '词性转换', '后缀', '前缀', '派生']),
]

# 六、Grammar Knowledge Card 必填字段（23）
GRAM_CARD_FIELDS = [
    'Knowledge ID', '知识点名称', '知识点层级', '前置知识', '核心概念', '核心规则',
    '使用条件', '结构公式', '正例', '反例', '例句', '句子分析', '高考常见考法',
    '高考常见陷阱', '易错点', '与相似知识点的区别', '典型错误', '训练题', '检测题',
    '掌握标准', '关联知识点', '复习规则',
]

# 八、Reading 能力项（20）
READING_ITEMS = {
    '词义理解': ['语词理解', '词义猜测', '词义理解'],
    '指代关系': ['指代'],
    '句子理解': ['句子理解', '句子成分'],
    '长难句': ['长难句'],
    '段落主旨': ['段落主旨'],
    '文章主旨': ['文章主旨', '中心思想'],
    '细节定位': ['细节定位', '不可替换词'],
    '推理判断': ['推理判断', '合法推理'],
    '作者态度': ['作者态度', '态度'],
    '文章结构': ['文章结构', '篇章结构'],
    '逻辑关系': ['逻辑关系'],
    '因果': ['因果'],
    '转折': ['转折'],
    '对比': ['对比'],
    '举例': ['举例'],
    '观点与事实': ['观点与事实'],
    '标题': ['标题'],
    '选项干扰': ['选项干扰', '干扰'],
    '上下文预测': ['上下文预测', '信息预测', '预判'],
    '篇章结构': ['篇章结构', '结构图'],
}

# 九、Cloze / Grammar Filling 知识点（15）
CF_ITEMS = {
    '词汇判断': ['词汇判断', '词汇复现', '词汇选择'],
    '上下文逻辑': ['上下文逻辑', '逻辑关系线索', '逻辑衔接'],
    '词性判断': ['词性判断', '词性转换', '位置职能'],
    '固定搭配': ['固定搭配', '熟词生义'],
    '语法判断': ['语法判断', '语法填空总览', '判断流程'],
    '篇章衔接': ['篇章衔接', '篇章主题', '主题把握'],
    '时态': ['时态'],
    '语态': ['语态', '被动'],
    '非谓语': ['非谓语'],
    '从句': ['从句'],
    '代词': ['代词'],
    '冠词': ['冠词'],
    '介词': ['介词'],
    '连词': ['连词', '并列'],
    '词形变化': ['词形变化', '单复数', '所有格', '派生'],
}

# 十、Writing
WRITE_STRUCT = {
    '五种基本句型': ['五种基本句型', '基本句型'],
    '并列结构': ['并列'],
    '复合句': ['复合句'],
    '定语从句': ['定语从句'],
    '状语从句': ['状语从句'],
    '名词性从句': ['名词性从句'],
    '非谓语': ['非谓语', '分词'],
    '倒装': ['倒装'],
    '强调': ['强调'],
    '被动': ['被动'],
    '高级连接词': ['连接词', '衔接'],
    '逻辑关系': ['逻辑关系', '逻辑'],
    '段落结构': ['段落结构', '段落'],
    '开头': ['开头'],
    '结尾': ['结尾'],
    '主题句': ['主题句'],
    '细节展开': ['细节展开', '细节'],
    '观点表达': ['观点'],
    '建议表达': ['建议'],
    '原因表达': ['原因'],
    '结果表达': ['结果'],
    '比较表达': ['比较'],
    '三级进阶': ['三级进阶', '基础', '合格', '优秀'],
}
WRITE_GENRES = ['申请类', '邀请类', '道歉类', '感谢类', '通知类', '演讲类',
                '活动介绍类', '图表', '材料']
GENRE_KEYS = {
    '申请类': ['申请信', '申请'], '邀请类': ['邀请信', '邀请'], '道歉类': ['道歉', '致歉'],
    '感谢类': ['感谢信', '感谢'], '通知类': ['通知'], '演讲类': ['演讲', '发言'],
    '活动介绍类': ['活动介绍', '介绍活动', '文化节', '活动'], '图表': ['图表'], '材料': ['材料'],
}

# 十一、Listening 知识点（17）
LISTEN_ITEMS = [
    '关键词识别', '数字', '时间', '地点', '人物关系', '态度', '意图', '转折',
    '同义替换', '信息预测', '干扰项识别', '长对话', '独白', '篇章理解',
    '精听', '跟读', '复述',
]


def text_of(e):
    """把一条卡片全部文字拼起来用于关键词匹配"""
    parts = [e.get('id', ''), e.get('nameCn', ''), e.get('nameEn', ''),
             e.get('what', ''), e.get('why', ''), e.get('formula', ''),
             e.get('genre', ''), e.get('mastery', ''), e.get('word', ''),
             e.get('meaningCn', '') or '']
    for k in ('rules', 'conditions', 'examHow', 'examTraps', 'pitfalls',
              'trainItems', 'testItems', 'positives', 'negatives', 'typicalErrors'):
        parts += [str(x) for x in (e.get(k) or [])]
    for k in ('examples', 'vsSimilar'):
        for x in (e.get(k) or []):
            parts += [str(v) for v in x.values()]
    for k in ('collocations', 'phrases', 'derivatives', 'synonyms', 'antonyms',
              'contexts', 'confusables'):
        parts += [str(x) for x in (e.get(k) or [])]
    if e.get('tiers'):
        for v in e['tiers'].values():
            parts += [str(x) for x in v]
    return ' '.join(parts)


def hit(entries, keys):
    """返回命中的条目数"""
    n = 0
    for e in entries:
        t = text_of(e)
        if any(k in t for k in keys):
            n += 1
    return n


def main():
    entries, loaded, missing_files = B.load_entries()
    errs, warns, by_id, missing_skills, skills = B.validate(entries)
    by_module = {}
    for e in entries:
        by_module.setdefault(e['module'], []).append(e)

    def line(s=''):
        print(s)

    line('=' * 70)
    line('V3 协议符合性审计')
    line('=' * 70)
    line('卡片总数：%d　模块：%s' % (len(entries), {k: len(v) for k, v in sorted(by_module.items())}))
    line('校验错误：%d　Map 覆盖率：%d/%d' % (len(errs), len(skills) - len(missing_skills), len(skills)))
    line()

    gaps = []

    # ---------- 四、词汇字段 ----------
    line('【四】Vocabulary 必填字段（协议 24 项）')
    voc = by_module.get('A', [])
    miss_fields = []
    for cn, key in VOCAB_FIELDS.items():
        n = sum(1 for e in voc if e.get(key) not in (None, '', [], {}))
        if n == 0:
            miss_fields.append(cn)
    line('  词汇条目 %d 条；协议字段 %d 项，全部存在：%s' %
         (len(voc), len(VOCAB_FIELDS), '是' if not miss_fields else '否 → 缺 ' + '、'.join(miss_fields)))
    empty_freq = sum(1 for e in voc if not e.get('frequency'))
    line('  frequency 为空：%d/%d 条（无可靠数据时留空，不编造——协议允许）' % (empty_freq, len(voc)))
    # 高频词覆盖量
    unfam = [e for e in voc if e.get('unfamiliarMeaning')]
    line('  熟词生义条目：%d 条（协议示例提到约 60 组熟词生义）' % len(unfam))
    if len(unfam) < 60:
        line('  → 协议 Knowledge Map 提到「常见熟词生义 60 组」，当前 %d 条，仍有缺口（已知未完成项）' % len(unfam))
    else:
        line('  → 已达到协议「常见熟词生义 60 组」的要求')
    groups = [e for e in voc if any(k in (e.get('skillIds') or []) for k in ('A1.2.1', 'A1.2.2')) or '辨析' in e['nameCn']]
    line('  辨析组（词义 + 短语）：%d 组（协议示例 20 组）' % len(groups))
    if len(groups) < 20:
        gaps.append('词汇：词义辨析组仅 %d 组，协议示例为 20 组' % len(groups))
    phrasal = [e for e in voc if '短语' in e['nameCn'] or '短语' in str(e.get('word', ''))]
    core = [v0 for v0 in ('take', 'come', 'turn', 'put', 'go', 'hold') if hit(voc, [v0])]
    line('  动词短语归组：%d 条卡片，覆盖核心动词 %d/6（%s）' % (len(phrasal), len(core), '/'.join(core)))
    if len(core) < 6:
        gaps.append('词汇：动词短语归组缺核心动词 %s' % '/'.join(v0 for v0 in ('take', 'come', 'turn', 'put', 'go', 'hold') if v0 not in core))
    line()

    # ---------- 五、语法知识树 ----------
    line('【五】Grammar 知识树一级分支（协议 14 支）')
    gram = by_module.get('B', [])
    for name, keys in GRAMMAR_BRANCHES:
        n = hit(gram, keys)
        flag = 'OK' if n else '缺失'
        line('  %-28s 命中 %2d 条  %s' % (name, n, flag))
        if not n:
            gaps.append('语法：知识树分支「%s」无对应卡片' % name)
    line()

    # ---------- 六、语法卡片字段 ----------
    line('【六】Grammar Knowledge Card 必填字段（协议 23 项）')
    gm = by_id.get('GRAM-0018') or (gram[0] if gram else None)
    field_map = {
        'Knowledge ID': 'id', '知识点名称': 'nameCn', '知识点层级': 'level',
        '前置知识': 'prereq', '核心概念': 'what', '核心规则': 'rules',
        '使用条件': 'conditions', '结构公式': 'formula', '正例': 'positives',
        '反例': 'negatives', '例句': 'examples', '句子分析': 'examples',
        '高考常见考法': 'examHow', '高考常见陷阱': 'examTraps', '易错点': 'pitfalls',
        '与相似知识点的区别': 'vsSimilar', '典型错误': 'typicalErrors',
        '训练题': 'trainItems', '检测题': 'testItems', '掌握标准': 'mastery',
        '关联知识点': 'related', '复习规则': 'reviewRule',
    }
    missing_field_names = [cn for cn in GRAM_CARD_FIELDS
                           if field_map.get(cn) and not all(
                               e.get(field_map[cn]) not in (None, '', [], {}) for e in gram)]
    line('  可映射字段：%d/%d　结构上缺失：%s' %
         (len(GRAM_CARD_FIELDS) - len(missing_field_names), len(GRAM_CARD_FIELDS),
          '、'.join(missing_field_names) if missing_field_names else '无'))
    no_prereq = [e['id'] for e in gram if not e.get('prereq')]
    line('  前置知识为空的语法卡片：%d/%d 条' % (len(no_prereq), len(gram)))
    if len(no_prereq) > len(gram) * 0.5:
        gaps.append('语法：%d/%d 条卡片「前置知识」为空，知识点依赖图基本没建立' % (len(no_prereq), len(gram)))
    line()

    # ---------- 八、阅读能力项 ----------
    line('【八】Reading 能力项（协议 20 项）')
    rd = by_module.get('C', [])
    for it, keys in READING_ITEMS.items():
        n = hit(rd, keys)
        line('  %-12s 命中 %2d 条  %s' % (it, n, 'OK' if n else '缺失'))
        if not n:
            gaps.append('阅读：能力项「%s」无对应卡片' % it)
    line()

    # ---------- 九、完形 / 语法填空 ----------
    line('【九】Cloze / Grammar Filling 知识点（协议 15 项）')
    cf = by_module.get('D', []) + by_module.get('E', [])
    for it, keys in CF_ITEMS.items():
        n = hit(cf, keys)
        line('  %-10s 命中 %2d 条  %s' % (it, n, 'OK' if n else '缺失'))
        if not n:
            gaps.append('完形/语法填空：知识点「%s」无对应卡片' % it)
    line()

    # ---------- 十、写作 ----------
    line('【十】Writing 结构与文体（协议清单）')
    wr = by_module.get('F', [])
    miss_struct = [it for it, keys in WRITE_STRUCT.items() if not hit(wr, keys)]
    for it in miss_struct:
        line('  结构项缺失：%s' % it)
        gaps.append('写作：结构/表达项「%s」无对应卡片' % it)
    line('  结构/表达项 %d 项中缺失 %d 项' % (len(WRITE_STRUCT), len(miss_struct)))
    line('  文体覆盖：')
    for g in WRITE_GENRES:
        n = hit(wr, GENRE_KEYS[g])
        line('    %-10s 命中 %2d 条  %s' % (g, n, 'OK' if n else '缺失'))
        if not n:
            gaps.append('写作：文体「%s」无对应卡片' % g)
    tiers_ok = all(e.get('tiers') and all(e['tiers'].get(k) for k in ('basic', 'qualified', 'excellent')) for e in wr)
    line('  三级进阶体系（基础→合格→优秀）齐全：%s' % ('是' if tiers_ok else '否'))
    line()

    # ---------- 十一、听力 ----------
    line('【十一】Listening 知识点（协议 17 项）')
    ls = by_module.get('G', [])
    for it in LISTEN_ITEMS:
        n = hit(ls, [it])
        line('  %-12s 命中 %2d 条  %s' % (it, n, 'OK' if n else '缺失'))
        if not n:
            gaps.append('听力：知识点「%s」无对应卡片' % it)
    line()

    # ---------- 其他结构性问题 ----------
    line('【附加】结构与一致性问题')
    lv = Counter(e['level'] for e in entries)
    line('  层级分布：%s' % dict(sorted(lv.items())))
    imp = Counter(e['importance'] for e in entries)
    line('  重要度分布：%s' % dict(imp))
    ex_short = [e['id'] for e in entries if len(e.get('examples') or []) < 2]
    line('  例句少于 2 条的卡片：%d 条 %s' % (len(ex_short), ex_short[:5]))
    tr_short = [e['id'] for e in entries if len(e.get('trainItems') or []) < 3]
    line('  训练题少于 3 条的卡片：%d 条' % len(tr_short))
    no_rel = [e['id'] for e in entries if not e.get('related')]
    line('  无关联知识点的卡片：%d 条' % len(no_rel))
    no_pre = [e['id'] for e in entries if not e.get('prereq')]
    line('  无前置知识的卡片：%d/%d 条' % (len(no_pre), len(entries)))
    # 词汇词性字段是否被当成长文本用
    POS_RE = re.compile(r'^(n|v|adj|adv|prep|conj|pron|num|phr|suffix|prefix|affix)'
                        r'(\.)?(/(n|v|adj|adv|prep|conj|pron|num|phr)(\.)?)*$')
    odd_pos = [e['id'] + ':' + str(e.get('pos', '')) for e in voc if not POS_RE.match(str(e.get('pos', '')))]
    line('  词汇 pos 不符词性白名单的条目：%d 条 %s' % (len(odd_pos), odd_pos[:5]))
    line()

    # ---------- 结论 ----------
    line('=' * 70)
    if gaps:
        line('发现遗漏 %d 项：' % len(gaps))
        for i, g in enumerate(gaps, 1):
            line('  %2d. %s' % (i, g))
    else:
        line('未发现遗漏项。')
    line('=' * 70)
    return 0


if __name__ == '__main__':
    sys.exit(main())
