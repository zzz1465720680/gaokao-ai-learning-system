# -*- coding: utf-8 -*-
"""
build_coverage.py — Knowledge Coverage Matrix 与覆盖缺口优先级排序（V5 §22 / §24 / §35）

输出：
  docs/13-Coverage Matrix.md        人读矩阵
  docs/_audit/coverage.json         机器可读
  docs/15-Expansion Priority.md     按 P0/P1/P2 排序的扩充清单

最低覆盖标准（tools/qb/SCHEMA.md §8）：
  must   (CORE)      : LEARN≥1 PRACTICE≥3 REMEDIATION≥1 ASSESSMENT≥1 REVIEW≥1 DIAGNOSTIC≥1（合计≥8）
  high   (IMPORTANT) : PRACTICE≥3 REVIEW≥1 DIAGNOSTIC≥1 ASSESSMENT≥1（合计≥6）
  normal (SUPPORTING): PRACTICE≥2 DIAGNOSTIC≥1（合计≥3）

用法：python tools/build_coverage.py
"""
import json
import os
import re
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

MIN_STD = {
    'must':   {'LEARN': 1, 'PRACTICE': 3, 'REMEDIATION': 1, 'ASSESSMENT': 1, 'REVIEW': 1, 'DIAGNOSTIC': 1},
    'high':   {'PRACTICE': 3, 'REVIEW': 1, 'DIAGNOSTIC': 1, 'ASSESSMENT': 1},
    'normal': {'PRACTICE': 2, 'DIAGNOSTIC': 1},
}
# 口径说明：「检测/测评」可由 ASSESSMENT（阶段测评）或 EXAM_SIMULATION（高考仿真）任一满足，
# 两者同属总结性测量，在覆盖判定中合并计算。
SATISFIED_BY = {'ASSESSMENT': ['ASSESSMENT', 'EXAM_SIMULATION']}
PURPOSES = ['LEARN', 'PRACTICE', 'REVIEW', 'ASSESSMENT', 'DIAGNOSTIC', 'REMEDIATION', 'EXAM_SIMULATION']
MODNAME = {'A': '词汇', 'B': '语法', 'C': '阅读', 'D': '完形', 'E': '语法填空',
           'F': '写作', 'G': '听力', 'H': '考试策略', 'I': '综合训练'}
IMPORTANCE_CN = {'must': 'CORE', 'high': 'IMPORTANT', 'normal': 'SUPPORTING'}


def load_js_object(path, varname):
    with open(path, 'r', encoding='utf-8') as f:
        txt = f.read()
    m = re.search(r'window\.' + varname + r'\s*=\s*', txt)
    return json.loads(txt[m.end():].rstrip().rstrip(';'))


def completeness(e):
    fields = ('what', 'why', 'rules', 'conditions', 'positives', 'negatives', 'examples',
              'examHow', 'examTraps', 'pitfalls', 'vsSimilar', 'typicalErrors',
              'trainItems', 'testItems', 'mastery', 'related')
    filled = sum(1 for k in fields if e.get(k) not in (None, '', [], {}))
    return round(filled / len(fields) * 100, 1)


def main():
    kb = load_js_object(os.path.join(ROOT, 'js', 'data', 'knowledgeBase.js'), 'KNOWLEDGE_BASE')
    qb = load_js_object(os.path.join(ROOT, 'js', 'data', 'questionBank.js'), 'QUESTION_BANK')
    plans = load_js_object(os.path.join(ROOT, 'js', 'data', 'dailyPlans.js'), 'DAILY_PLANS')
    course = load_js_object(os.path.join(ROOT, 'js', 'data', 'course.js'), 'COURSE')

    # 知识点 → 未来 30 天是否被计划引用（P1 优先级依据）
    soon_units = set()
    for d in plans['days']:
        if d['day'] <= 30 and d.get('unitId'):
            soon_units.add(d['unitId'])
    skill_to_units = defaultdict(set)
    for u in course['units']:
        for s in u.get('skills', []) or []:
            skill_to_units[s].add(u['id'])

    by_knowledge = defaultdict(list)
    for q in qb['questions']:
        by_knowledge[q['primary_knowledge_id']].append(q)

    rows = []
    for e in kb['entries']:
        qs = by_knowledge.get(e['id'], [])
        pc = Counter(q['purpose'] for q in qs)
        total = len(qs)
        std = MIN_STD[e['importance']]
        # 合并口径：ASSESSMENT 可由 ASSESSMENT + EXAM_SIMULATION 共同满足
        eff = dict(pc)
        for key, alts in SATISFIED_BY.items():
            if key != alts[0]:
                continue
            eff[key] = sum(pc.get(a, 0) for a in alts)
        missing = {p: n - eff.get(p, 0) for p, n in std.items() if eff.get(p, 0) < n}
        if total == 0:
            status = 'NONE'
        elif not missing:
            status = 'GOOD'
        else:
            status = 'PARTIAL'
        soon = bool((set(e.get('skillIds') or []) & set(skill_to_units))
                    and (skill_to_units and any(u in soon_units
                                                for s in (e.get('skillIds') or [])
                                                for u in skill_to_units[s])))
        rows.append({
            'knowledge_id': e['id'],
            'name_cn': e['nameCn'],
            'module': e['module'],
            'importance': e['importance'],
            'level': e['level'],
            'completeness_pct': completeness(e),
            'counts': {p: pc.get(p, 0) for p in PURPOSES},
            'total_questions': total,
            'coverage': status,
            'missing_purposes': missing,
            'soon_referenced': soon,
        })

    rows.sort(key=lambda r: (r['module'], r['knowledge_id']))

    # ---------------------------------------------------------- 优先级排序（V5 §35）
    def priority(r):
        if r['importance'] == 'must' and r['coverage'] != 'GOOD':
            return 'P0'
        if r['importance'] == 'high' and r['coverage'] != 'GOOD':
            return 'P1'
        if r['importance'] == 'normal' and r['coverage'] == 'NONE':
            return 'P2'
        return 'P3'

    for r in rows:
        r['priority'] = priority(r)

    # ---------------------------------------------------------- 汇总
    status_c = Counter(r['coverage'] for r in rows)
    prio_c = Counter(r['priority'] for r in rows)
    by_mod = defaultdict(lambda: {'total': 0, 'good': 0, 'partial': 0, 'none': 0, 'questions': 0})
    for r in rows:
        m = by_mod[r['module']]
        m['total'] += 1
        m[r['coverage'].lower()] += 1
        m['questions'] += r['total_questions']

    out = {
        'meta': {
            'builtAt': '2026-09-20',
            'total_knowledge': len(rows),
            'covered_knowledge': sum(1 for r in rows if r['total_questions'] > 0),
            'coverage_rate': round(sum(1 for r in rows if r['total_questions'] > 0) / len(rows) * 100, 1),
            'total_questions': sum(r['total_questions'] for r in rows),
            'status': dict(status_c),
            'priority': dict(prio_c),
            'by_module': {k: v for k, v in sorted(by_mod.items())},
        },
        'matrix': rows,
    }
    os.makedirs(os.path.join(ROOT, 'docs', '_audit'), exist_ok=True)
    with open(os.path.join(ROOT, 'docs', '_audit', 'coverage.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)

    # ---------------------------------------------------------- Markdown
    def tbl(headers, data):
        return '\n'.join(['| ' + ' | '.join(headers) + ' |',
                          '|' + '|'.join(['---'] * len(headers)) + '|']
                         + ['| ' + ' | '.join(str(c) for c in row) + ' |' for row in data])

    M = ['# Knowledge Coverage Matrix', '',
         '> 生成时间：2026-09-20 ｜ 脚本：`tools/build_coverage.py`',
         '> 标准见 `tools/qb/SCHEMA.md` §8：CORE 需 ≥8 题且覆盖 6 类 purpose，IMPORTANT ≥6，SUPPORTING ≥3。', '',
         '## 一、总览', '',
         tbl(['指标', '数值'], [
             ['知识点总数', out['meta']['total_knowledge']],
             ['已有题目的知识点', out['meta']['covered_knowledge']],
             ['知识点覆盖率', '%.1f%%' % out['meta']['coverage_rate']],
             ['题目总数', out['meta']['total_questions']],
             ['GOOD（达标）', status_c.get('GOOD', 0)],
             ['PARTIAL（不足）', status_c.get('PARTIAL', 0)],
             ['NONE（无题）', status_c.get('NONE', 0)],
         ]), '',
         '## 二、各模块覆盖', '',
         tbl(['模块', '名称', '知识点', 'GOOD', 'PARTIAL', 'NONE', '题目数'],
             [[m, MODNAME[m], v['total'], v['good'], v['partial'], v['none'], v['questions']]
              for m, v in sorted(by_mod.items())]), '',
         '## 三、优先级分布（V5 §35）', '',
         tbl(['优先级', '含义', '数量'], [
             ['P0', 'CORE 知识点但覆盖未达标（必须先做）', prio_c.get('P0', 0)],
             ['P1', 'IMPORTANT 知识点覆盖未达标', prio_c.get('P1', 0)],
             ['P2', 'SUPPORTING 知识点完全无题', prio_c.get('P2', 0)],
             ['P3', '已达标，无需扩充', prio_c.get('P3', 0)],
         ]), '',
         '## 四、完整矩阵（按模块）', '',
         tbl(['Knowledge ID', '名称', '重要度', '完整度', 'Basic/LEARN', 'PRACTICE', 'REVIEW',
              'ASSESS', 'DIAG', 'REMED', 'EXAM', '合计', '状态', '优先级'],
             [[r['knowledge_id'], r['name_cn'], IMPORTANCE_CN[r['importance']],
               '%.0f%%' % r['completeness_pct'], r['counts']['LEARN'], r['counts']['PRACTICE'],
               r['counts']['REVIEW'], r['counts']['ASSESSMENT'], r['counts']['DIAGNOSTIC'],
               r['counts']['REMEDIATION'], r['counts']['EXAM_SIMULATION'],
               r['total_questions'], r['coverage'], r['priority']] for r in rows]), '']
    out_audit_dir = os.path.join(ROOT, 'docs', 'archive', 'v1-english-audit')
    os.makedirs(out_audit_dir, exist_ok=True)
    with open(os.path.join(out_audit_dir, '13-Coverage Matrix.md'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(M))

    # ---------------------------------------------------------- 优先级清单
    P = ['# Expansion Priority（扩充优先级清单）', '',
         '> 生成时间：2026-09-20 ｜ 依据 V5 §35：P0 = CORE 但覆盖未达标，P1 = IMPORTANT 未达标，P2 = SUPPORTING 无题。',
         '> 排序规则：优先级 → 近期（Day 1-30）是否被计划引用 → 模块 → Knowledge ID。', '']
    for p in ('P0', 'P1', 'P2'):
        sub = [r for r in rows if r['priority'] == p]
        sub.sort(key=lambda r: (not r['soon_referenced'], r['module'], r['knowledge_id']))
        P.append('## %s（%d 个）' % (p, len(sub)))
        P.append('')
        if not sub:
            P.append('（无）')
            P.append('')
            continue
        P.append(tbl(['Knowledge ID', '名称', '重要度', '完整度', '现有题目', '缺口',
                      '近期引用', '建议'],
                     [[r['knowledge_id'], r['name_cn'], IMPORTANCE_CN[r['importance']],
                       '%.0f%%' % r['completeness_pct'], r['total_questions'],
                       '、'.join('%s×%d' % (k, v) for k, v in r['missing_purposes'].items()) or '—',
                       '是' if r['soon_referenced'] else '否',
                       '需新增 %d 题' % sum(r['missing_purposes'].values())]
                      for r in sub]))
        P.append('')
    with open(os.path.join(out_audit_dir, '15-Expansion Priority.md'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(P))

    print('=' * 66)
    print('Knowledge Coverage Matrix')
    print('=' * 66)
    print('知识点 %d ｜ 已覆盖 %d（%.1f%%）｜ 题目 %d'
          % (len(rows), out['meta']['covered_knowledge'], out['meta']['coverage_rate'],
             out['meta']['total_questions']))
    print('状态：%s' % dict(status_c))
    print('优先级：%s' % dict(prio_c))
    print()
    for m, v in sorted(by_mod.items()):
        print('  %s %-6s 知识点 %3d ｜ GOOD %3d ｜ PARTIAL %3d ｜ NONE %3d ｜ 题目 %4d'
              % (m, MODNAME[m], v['total'], v['good'], v['partial'], v['none'], v['questions']))
    print()
    print('已写出 docs/archive/v1-english-audit/13-Coverage Matrix.md')
    print('已写出 docs/archive/v1-english-audit/15-Expansion Priority.md')
    print('已写出 docs/_audit/coverage.json')
    return 0


if __name__ == '__main__':
    main()
