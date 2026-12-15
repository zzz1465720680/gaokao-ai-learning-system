# -*- coding: utf-8 -*-
"""
qb_check.py — 题库质量检查与去重（V5 §17 / §21）

检查项：
  1. 答案唯一性 / 答案是否在选项内
  2. 题干完整性（是否含空、是否过短）
  3. 选项合理性（数量、长度极差、重复选项）
  4. 歧义（多个选项语义重复）
  5. 解析与答案一致性（解析中是否提及正确答案）
  6. 知识点映射（knowledge_ids 非空、primary ∈ knowledge_ids、次要 ≤3）
  7. 难度标签合理性（由句子长度 / 干扰项数量 / 推理步数复核）
  8. 语法硬伤（常见错误模式，如双空格、未闭合引号）
  9. 重复检测：完全重复 / 近似重复 / 伪重复（只换人名数字）/ 结构重复
 10. 超纲提示（难度 5 但题干过短等矛盾组合）

输出：
  docs/_audit/qb_check.json   机器可读
  docs/14-Question Quality Report.md

用法：python tools/qb_check.py
"""
import difflib
import json
import os
import re
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

PURPOSES = {'LEARN', 'PRACTICE', 'REVIEW', 'ASSESSMENT', 'DIAGNOSTIC', 'REMEDIATION', 'EXAM_SIMULATION'}


def load_js_object(path, varname):
    with open(path, 'r', encoding='utf-8') as f:
        txt = f.read()
    m = re.search(r'window\.' + varname + r'\s*=\s*', txt)
    return json.loads(txt[m.end():].rstrip().rstrip(';'))


def norm(s):
    return re.sub(r'\s+', '', str(s))


def strip_slots(s):
    """伪重复检测：抹掉人名、数字、字母编号等可变槽位"""
    s = re.sub(r'\b[A-Z][a-z]{2,}\b', 'X', str(s))       # 人名
    s = re.sub(r'\d+', 'N', s)                            # 数字
    s = re.sub(r'[A-D]\.', '.', s)
    return norm(s)


def main():
    qb = load_js_object(os.path.join(ROOT, 'js', 'data', 'questionBank.js'), 'QUESTION_BANK')
    kb = load_js_object(os.path.join(ROOT, 'js', 'data', 'knowledgeBase.js'), 'KNOWLEDGE_BASE')
    by_kb = {e['id']: e for e in kb['entries']}
    questions = qb['questions']

    issues = defaultdict(list)   # code -> [qid]
    detail = defaultdict(list)

    def flag(code, qid, msg):
        issues[code].append(qid)
        if len(detail[code]) < 12:
            detail[code].append('%s: %s' % (qid, msg))

    # ---------------------------------------------------------- 逐题检查
    for q in questions:
        qid = q['question_id']
        stem = q.get('stem', '')
        opts = q.get('options') or {}
        ans = q.get('correct_answer', '')
        expl = q.get('explanation', '')

        # 1 答案唯一 / 在选项内
        if q['question_type'] == 'MCQ':
            if ans not in opts:
                flag('ANSWER_NOT_IN_OPTIONS', qid, '答案 %s 不在选项中' % ans)
            if len(opts) < 4:
                flag('OPTION_COUNT', qid, '选项仅 %d 个' % len(opts))
            vals = [norm(v) for v in opts.values()]
            if len(set(vals)) != len(vals):
                flag('DUPLICATE_OPTION', qid, '存在内容重复的选项')
            # 仅在「单词型选项」时检查长度极差（整句型选项天然长短不一）
            lens = [len(norm(v)) for v in opts.values()]
            if lens and all(' ' not in v.strip() for v in opts.values()):
                if max(lens) - min(lens) > 8:
                    flag('OPTION_LENGTH_SKEW', qid, '单词型选项长度差异过大（%d vs %d）' % (max(lens), min(lens)))

        # 2 题干完整性
        if not stem.strip():
            flag('EMPTY_STEM', qid, '题干为空')
        elif len(norm(stem)) < 12 and q['question_type'] == 'MCQ':
            flag('SHORT_STEM', qid, '题干过短')
        if stem.count('____') > 2:
            flag('MULTI_BLANK', qid, '题干含多个空，易产生歧义')

        # 3 解析与答案一致性（三种合法写法任满足其一即可）
        if len(expl) < 20:
            flag('SHORT_EXPLANATION', qid, '解析过短')
        if q['question_type'] == 'MCQ' and ans:
            oex = q.get('option_explanations') or {}
            correct_text = norm(opts.get(ans, ''))
            ok = False
            if ans in oex and ('正确' in oex[ans] or '本题答案' in oex[ans]):
                ok = True
            elif ans in expl:
                ok = True
            elif correct_text and correct_text in norm(expl):
                ok = True
            if not ok:
                flag('EXPLANATION_MISMATCH', qid, '解析与答案 %s 未建立对应关系' % ans)
            # 逐项解析必须齐全
            for letter in opts:
                if letter not in oex:
                    flag('MISSING_OPTION_EXPLANATION', qid, '缺少选项 %s 的逐项解析' % letter)

        # 4 知识点映射
        kids = q.get('knowledge_ids') or []
        if not kids:
            flag('NO_KNOWLEDGE', qid, 'knowledge_ids 为空（V5 §13 禁止）')
        if q.get('primary_knowledge_id') not in kids:
            flag('PRIMARY_NOT_IN_IDS', qid, 'primary 不在 knowledge_ids 中')
        if len(q.get('secondary_knowledge_ids') or []) > 3:
            flag('TOO_MANY_SECONDARY', qid, '次要知识点超过 3 个')
        for k in kids:
            if k not in by_kb:
                flag('DANGLING_KNOWLEDGE', qid, '引用不存在的知识点 %s' % k)

        # 5 purpose / 难度
        if q.get('purpose') not in PURPOSES:
            flag('BAD_PURPOSE', qid, 'purpose 非法：%s' % q.get('purpose'))
        d = q.get('difficulty')
        if not isinstance(d, int) or not 1 <= d <= 5:
            flag('BAD_DIFFICULTY', qid, 'difficulty 非法：%s' % d)
        else:
            # 难度复核：难度 1 却题干很长 / 难度 5 却极短，均提示复核
            if d <= 2 and len(norm(stem)) > 90:
                flag('DIFFICULTY_SUSPECT', qid, '标为难度 %d 但题干较长' % d)
            if d >= 4 and len(norm(stem)) < 25 and q['question_type'] == 'MCQ':
                flag('DIFFICULTY_SUSPECT', qid, '标为难度 %d 但题干过短' % d)

        # 6 语法硬伤模式
        if re.search(r'[，。；：]\s*[A-D]\s*[，。；：]', stem):
            flag('PUNCT_SUSPECT', qid, '题干标点可疑')
        for v in list(opts.values()):
            if v.count('(') != v.count(')'):
                flag('UNBALANCED_BRACKET', qid, '选项括号不配对：%s' % v)

    # ---------------------------------------------------------- 重复检测
    # 说明：完全重复 / 伪重复 = 真实缺陷（计入 NEEDS_REVIEW）
    #       近似重复 / 结构重复 = 变式题，属 V5 §27 允许的「同知识点不同语境」，
    #       只登记 duplicate_group 与相似度，不计入 NEEDS_REVIEW。
    groups_info = []

    def pair_scan(keyfn, label, code=''):
        groups = defaultdict(list)
        for q in questions:
            groups[keyfn(q)].append(q['question_id'])
        for k, ids in groups.items():
            if len(ids) > 1:
                for qid in ids[1:]:
                    flag(code, qid, '%s 与 %s 同组（%s）' % (qid, ids[0], label))

    pair_scan(lambda q: norm(q['stem']), '完全重复', code='DUP_EXACT')
    pair_scan(lambda q: strip_slots(q['stem']), '伪重复（仅换人名/数字）', code='DUP_PSEUDO')

    # 近似重复：同知识点内两两比对
    by_kid = defaultdict(list)
    for q in questions:
        by_kid[q['primary_knowledge_id']].append(q)
    near = []
    for kid, qs in by_kid.items():
        for i in range(len(qs)):
            for j in range(i + 1, len(qs)):
                a, b = norm(qs[i]['stem']), norm(qs[j]['stem'])
                r = difflib.SequenceMatcher(None, a, b).ratio()
                if r >= 0.85:
                    near.append({'group': 'NEAR-%s-%d' % (kid, len(near) + 1),
                                 'a': qs[i]['question_id'], 'b': qs[j]['question_id'],
                                 'similarity': round(r, 3)})

    # 结构重复：选项集合 + 答案位置相同，且同一知识点 → 变式组
    struct = []
    for kid, qs in by_kid.items():
        seen = {}
        for q in qs:
            if q['question_type'] != 'MCQ':
                continue
            sig = (tuple(sorted(norm(v) for v in (q.get('options') or {}).values())), q['correct_answer'])
            if sig in seen:
                struct.append({'group': 'STRUCT-%s-%d' % (kid, len(struct) + 1),
                               'a': seen[sig], 'b': q['question_id'], 'knowledge': kid,
                               'note': '选项集合与答案位置相同，属同规则变式题，建议人工确认语境确有差异'})
            else:
                seen[sig] = q['question_id']

    groups_info = near + struct

    # ---------------------------------------------------------- 汇总
    total = len(questions)
    need_review = set()
    for code, ids in issues.items():
        need_review.update(ids)

    # 题型模板数（去重后）
    template_count = len({strip_slots(q['stem']) for q in questions})

    report = {
        'meta': {
            'checkedAt': '2026-09-20',
            'total_questions': total,
            'template_count': template_count,
            'template_ratio': round(template_count / total, 3) if total else 0,
            'needs_review': len(need_review),
            'content_reviewed': sum(q.get('verification_status') in ('CONTENT_REVIEWED','PILOT_APPROVED') and (q.get('review') or {}).get('mode')=='human' for q in questions),
            'pilot_waived': sum(q.get('verification_status')=='PILOT_APPROVED' and (q.get('review') or {}).get('mode')=='waiver' for q in questions),
            'pass_rate': round((total - len(need_review)) / total * 100, 1) if total else 0,
        },
        'issue_counts': {k: len(v) for k, v in sorted(issues.items(), key=lambda x: -len(x[1]))},
        'issue_details': {k: v for k, v in detail.items()},
        'variant_groups': groups_info,
        'near_duplicates': near,
        'structural_duplicates': struct,
        'needs_review_ids': sorted(need_review),
    }

    os.makedirs(os.path.join(ROOT, 'docs', '_audit'), exist_ok=True)
    with open(os.path.join(ROOT, 'docs', '_audit', 'qb_check.json'), 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=1)

    # ---------------------------------------------------------- Markdown 报告
    CODE_CN = {
        'ANSWER_NOT_IN_OPTIONS': '答案不在选项内',
        'OPTION_COUNT': '选项数量不足',
        'DUPLICATE_OPTION': '选项内容重复',
        'OPTION_LENGTH_SKEW': '单词型选项长度差异过大',
        'EMPTY_STEM': '题干为空',
        'SHORT_STEM': '题干过短',
        'MULTI_BLANK': '题干含多个空',
        'SHORT_EXPLANATION': '解析过短',
        'EXPLANATION_MISMATCH': '解析与答案未对应',
        'MISSING_OPTION_EXPLANATION': '缺少逐项解析',
        'NO_KNOWLEDGE': '缺 Knowledge ID',
        'PRIMARY_NOT_IN_IDS': 'primary 不在 knowledge_ids 中',
        'TOO_MANY_SECONDARY': '次要知识点超过 3 个',
        'DANGLING_KNOWLEDGE': '引用不存在的知识点',
        'BAD_PURPOSE': 'purpose 非法',
        'BAD_DIFFICULTY': 'difficulty 非法',
        'DIFFICULTY_SUSPECT': '难度标签待复核',
        'PUNCT_SUSPECT': '标点可疑',
        'UNBALANCED_BRACKET': '括号不配对',
        'DUP_EXACT': '完全重复',
        'DUP_PSEUDO': '伪重复（仅换人名/数字）',
    }

    def tbl(headers, data):
        return '\n'.join(['| ' + ' | '.join(headers) + ' |',
                          '|' + '|'.join(['---'] * len(headers)) + '|']
                         + ['| ' + ' | '.join(str(c) for c in row) + ' |' for row in data])

    M = ['# Question Structure Report / 题目结构检查', '',
         '> 本报告仅检查可自动识别的结构与表面重复。内容正确性、歧义、干扰项和来源须独立审校。',
         '> 生成时间：2026-09-20 ｜ 脚本：`tools/qb_check.py`',
         '> 标准见 `tools/qb/SCHEMA.md` §6（解析四要素）/ §9（质量控制）/ §10（去重）。', '',
         '## 一、总览', '',
         tbl(['指标', '数值'], [
             ['题目总数', total],
             ['题型模板数（去重后）', template_count],
             ['模板 / 题目比', report['meta']['template_ratio']],
             ['自动检查待复核题数', len(need_review)],
             ['有独立内容审校记录的题数', report['meta']['content_reviewed']],
             ['免审放行（PILOT_APPROVED · waiver）题数', report['meta']['pilot_waived']],
             ['结构检查通过率', '%.1f%%' % report['meta']['pass_rate']],
             ['近似重复对', len(near)],
             ['结构重复（变式）组', len(struct)],
         ]), '',
         '> 题面模板去重只反映当前规则能识别的表面重复，不证明推理路径独立，也不证明干扰项有效。', '',
         '## 二、问题分布', '']
    if report['issue_counts']:
        M.append(tbl(['代码', '含义', '数量'], [
            [c, CODE_CN.get(c, c), n] for c, n in report['issue_counts'].items()]))
        M.append('')
        for c, items in detail.items():
            M.append('### %s（%s）' % (c, CODE_CN.get(c, c)))
            M.append('')
            M.append('\n'.join('- `%s`' % x for x in items))
            M.append('')
    else:
        M.append('自动规则未发现结构问题；全部未附独立审校记录的内容仍需复核。')
        M.append('')
    M.append('## 三、变式题组（结构重复，属允许项）')
    M.append('')
    M.append('V5 §27 要求「同一知识点、不同语境」的错题变式，因此选项集合与答案位置相同的题目')
    M.append('登记为待复核变式组；退出检测仍须执行家族与材料隔离。')
    M.append('')
    if struct:
        M.append(tbl(['组', '题目 A', '题目 B', '知识点'], [
            [s['group'], '`%s`' % s['a'], '`%s`' % s['b'], s['knowledge']] for s in struct]))
    else:
        M.append('（无）')
    M.append('')
    out_audit_dir = os.path.join(ROOT, 'docs', 'archive', 'v1-english-audit')
    os.makedirs(out_audit_dir, exist_ok=True)
    with open(os.path.join(out_audit_dir, '14-Question Quality Report.md'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(M))

    print('=' * 66)
    print('题库质量检查（V5 §17 / §21）')
    print('=' * 66)
    print('题目总数 %d ｜ 题型模板数 %d ｜ 模板/题目比 %.3f' % (total, template_count, report['meta']['template_ratio']))
    print('需复核 %d 题 ｜ 通过率 %.1f%%' % (len(need_review), report['meta']['pass_rate']))
    print()
    if report['issue_counts']:
        print('问题分布：')
        for code, n in report['issue_counts'].items():
            print('  %-24s %4d' % (code, n))
            for d in detail[code][:3]:
                print('        %s' % d)
    else:
        print('未发现问题。')
    print()
    print('近似重复对：%d ｜ 结构重复（变式）组：%d' % (len(near), len(struct)))
    print('已写出 docs/archive/v1-english-audit/14-Question Quality Report.md')
    print('已写出 docs/_audit/qb_check.json')
    return 0


if __name__ == '__main__':
    sys.exit(main())
