# -*- coding: utf-8 -*-
"""
build_qb.py — 校验题库并生成 js/data/questionBank.js

流程（V5 §34：Batch → Quality Check → Integration）：
  1. 载入 tools/qbdata/*.py 的 QUESTIONS（{knowledge_id: [题,...]}）
  2. 载入 Knowledge Base / topics.json / sources.json 做交叉校验
  3. 分配 Question ID（Q-<DOMAIN>-<TOPIC>-<NNNNNN>），用 tools/qb/id_lock.json 锁定，追加不位移
  4. 校验：必填字段 / 知识点存在 / source_ref 存在 / 解析四要素 / 答案在选项内 / 重复题
  5. 生成 js/data/questionBank.js（独立数据层，含 byKnowledge / byPurpose / byModule 索引）

用法：python tools/build_qb.py
"""
import hashlib
import importlib
import json
import os
import re
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, 'qbdata'))

QB_MODULES = [
    'grammar_nonfinite', 'grammar_clause', 'grammar_tense', 'grammar_misc',
    'grammar_remediation',
    'vocabulary_core', 'reading_core', 'writing_core',
    # 追加模块必须放在末尾：同知识点的题按模块顺序拼接，新模块排在最后，
    # 已有题目的 kid#序号 不变，锁定题号不会位移。
    'grammar_assessment',
    'grammar_natural_candidates',
]
QB_MODULE_ORDER = {n: i for i, n in enumerate(QB_MODULES)}

REQUIRED = ['question_type', 'stem', 'correct_answer', 'explanation', 'difficulty',
            'purpose', 'source_type', 'source_ref', 'verification_status', 'version']

PURPOSES = {'LEARN', 'PRACTICE', 'REVIEW', 'ASSESSMENT', 'DIAGNOSTIC', 'REMEDIATION', 'EXAM_SIMULATION'}
QTYPES = {'MCQ', 'FILL', 'CLOZE_SET', 'WRITING', 'READING_SET', 'MATCH', 'SHORT_ANSWER'}
STYPES = {'OFFICIAL_PAST_EXAM', 'VERIFIED_PUBLIC_SOURCE', 'TEXTBOOK',
          'AI_GENERATED', 'AI_ADAPTED', 'TEACHER_CREATED'}


def load_json(p):
    with open(p, 'r', encoding='utf-8') as f:
        return json.load(f)


def load_js_object(path, varname):
    with open(path, 'r', encoding='utf-8') as f:
        txt = f.read()
    m = re.search(r'window\.' + varname + r'\s*=\s*', txt)
    return json.loads(txt[m.end():].rstrip().rstrip(';'))


def load_questions():
    grouped, loaded, missing = {}, [], []
    for name in QB_MODULES:
        path = os.path.join(HERE, 'qbdata', name + '.py')
        if not os.path.exists(path):
            missing.append(name)
            continue
        mod = importlib.import_module(name)
        qs = getattr(mod, 'QUESTIONS', {})
        loaded.append((name, sum(len(v) for v in qs.values())))
        for kid, lst in qs.items():
            grouped.setdefault(kid, []).extend(lst)
    return grouped, loaded, missing


def assign_ids(grouped, k2t, lock):
    """按 (domain, topic) 顺序编号，用 lock 保证稳定"""
    keys, counters = lock.get('keys', {}), lock.get('counters', {})
    out = []
    # 稳定顺序：知识点 id 排序（模块序 → id）
    def kid_sort(kid):
        return (kid.split('-')[0], int(kid.split('-')[1]))
    for kid in sorted(grouped, key=kid_sort):
        info = k2t.get(kid)
        if not info:
            raise RuntimeError('知识点 %s 不在 topics.json 中' % kid)
        prefix = info['question_prefix']
        for i, item in enumerate(grouped[kid], start=1):
            key = '%s#%d' % (kid, i)
            if key in keys:
                qid = keys[key]
            else:
                counters[prefix] = counters.get(prefix, 0) + 1
                qid = '%s%06d' % (prefix, counters[prefix])
                keys[key] = qid
            item = dict(item)
            item['question_id'] = qid
            item['primary_knowledge_id'] = kid
            item['knowledge_ids'] = [kid] + [s for s in item.get('secondary_knowledge_ids', []) if s != kid]
            item['family_id'] = item.get('duplicate_group') or (kid + ':' + item['question_type'])
            # 退出检测题（ASSESSMENT / EXAM_SIMULATION）：家族标记唯一化。
            # 曝光隔离要排除的是「练习过的题目家族」，而 kid:type 这个默认家族会把
            # 同知识点的练习题与测评题混为一族，导致退出检测永远取不到题；同时同一任务
            # 需要两道彼此独立的测评题，家族相同也会被判为「测评材料已曝光」。
            if item['purpose'] in ('ASSESSMENT', 'EXAM_SIMULATION'):
                item['family_id'] = '%s-EXIT-%d' % (kid, i)
            item['material_id'] = item.get('material_id', '')
            item['content_hash'] = hashlib.sha256(json.dumps(item, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
            item['difficulty_source'] = 'EDITOR_ESTIMATE'
            # 2026-09-20 用户指示免审放行：STRUCTURE_OK 统一升为 PILOT_APPROVED，
            # review 记录如实标注 waiver（免审），不冒充独立人工审校。
            if item['verification_status'] == 'STRUCTURE_OK':
                item['verification_status'] = 'PILOT_APPROVED'
                item['review'] = {'reviewer': 'owner', 'mode': 'waiver', 'date': '2026-09-20',
                                  'verdict': 'PILOT_APPROVED', 'note': '用户指示免审放行；未经独立人工审校'}
            out.append(item)
    from content.english_foundation_conditions import carry_revisions
    carry_revisions('question', out)
    from content.time_perspective_questions import carry_revisions as carry_time_perspective
    carry_time_perspective(out)
    lock['keys'], lock['counters'] = keys, counters
    return out


def validate(questions, by_kb, sources):
    errs, warns = [], []
    seen_id, seen_stem = {}, {}
    for q in questions:
        qid = q['question_id']
        if qid in seen_id:
            errs.append('%s: Question ID 重复' % qid)
        seen_id[qid] = q

        for f in REQUIRED:
            v = q.get(f)
            if v is None or (isinstance(v, str) and not v.strip()):
                errs.append('%s: 必填字段 %s 为空' % (qid, f))
        if q['question_type'] not in QTYPES:
            errs.append('%s: question_type %s 不合法' % (qid, q['question_type']))
        if q['purpose'] not in PURPOSES:
            errs.append('%s: purpose %s 不合法' % (qid, q['purpose']))
        if q['source_type'] not in STYPES:
            errs.append('%s: source_type %s 不合法' % (qid, q['source_type']))
        if not isinstance(q.get('difficulty'), int) or not (1 <= q['difficulty'] <= 5):
            errs.append('%s: difficulty 必须是 1-5 整数' % qid)
        if len(q.get('secondary_knowledge_ids', [])) > 3:
            errs.append('%s: 次要知识点超过 3 个（V5 §14）' % qid)

        # 知识点存在性
        for k in q.get('knowledge_ids', []):
            if k not in by_kb:
                errs.append('%s: 引用了不存在的 Knowledge ID %s' % (qid, k))
        if not q.get('knowledge_ids'):
            errs.append('%s: knowledge_ids 为空（V5 §13 禁止）' % qid)
        if q['primary_knowledge_id'] not in q.get('knowledge_ids', []):
            errs.append('%s: primary_knowledge_id 不在 knowledge_ids 中' % qid)

        # 来源存在性
        if q['source_ref'] not in sources:
            errs.append('%s: source_ref %s 不在 Source Registry 中' % (qid, q['source_ref']))

        # 答案与选项一致性
        if q['question_type'] == 'MCQ':
            opts = q.get('options') or {}
            if len(opts) < 2:
                errs.append('%s: MCQ 选项不足 2 个' % qid)
            if q['correct_answer'] not in opts:
                errs.append('%s: correct_answer %s 不在 options 中' % (qid, q['correct_answer']))
            oex = q.get('option_explanations') or {}
            for letter in opts:
                if letter not in oex:
                    errs.append('%s: 缺少选项 %s 的逐项解析（V5 §12）' % (qid, letter))

        # 解析四要素
        ex = q.get('explanation', '')
        if len(ex) < 20:
            warns.append('%s: 解析过短（<%d 字）' % (qid, 20))

        # 真题红线（V5 §18/§19）
        if q['source_type'] == 'OFFICIAL_PAST_EXAM':
            for f in ('year', 'region', 'source_ref'):
                if not q.get(f):
                    errs.append('%s: 标为真题但缺 %s' % (qid, f))

        # 重复检测
        key = re.sub(r'\s+', '', q['stem'])
        if key in seen_stem:
            errs.append('%s: 题干与 %s 完全重复' % (qid, seen_stem[key]))
        seen_stem[key] = qid

    return errs, warns


def build_js(questions, by_kb, sources):
    by_knowledge, by_purpose, by_module, by_diff = defaultdict(list), defaultdict(list), defaultdict(list), defaultdict(list)
    for q in questions:
        for k in q['knowledge_ids']:
            by_knowledge[k].append(q['question_id'])
        by_purpose[q['purpose']].append(q['question_id'])
        by_diff[q['difficulty']].append(q['question_id'])
        mod = by_kb[q['primary_knowledge_id']]['module']
        by_module[mod].append(q['question_id'])

    # 反向写回：知识点 → question_ids
    kb_index = {k: sorted(v) for k, v in by_knowledge.items()}

    meta = {
        'version': 'QB v1.0+english-foundation-conditions-20261001-v1',
        'builtAt': '2026-09-20',
        'total': len(questions),
        'byModule': {m: len(v) for m, v in sorted(by_module.items())},
        'byPurpose': {p: len(v) for p, v in sorted(by_purpose.items())},
        'byDifficulty': {str(d): len(v) for d, v in sorted(by_diff.items())},
        'coveredKnowledge': len(by_knowledge),
        'totalKnowledge': len(by_kb),
    }
    return {
        'meta': meta,
        'questions': questions,
        'index': {
            'byKnowledge': kb_index,
            'byPurpose': {k: v for k, v in by_purpose.items()},
            'byModule': {k: v for k, v in by_module.items()},
            'byDifficulty': {str(k): v for k, v in by_diff.items()},
        },
    }


def main():
    from content.english_question_tags import project_kb as before_tag_kb, project_bank as project_tag_bank
    from content.english_basic_questions import project_kb as before_forms_kb, project_bank as project_forms_bank
    by_kb = {e['id']: e for e in before_tag_kb(before_forms_kb(load_js_object(
        os.path.join(ROOT, 'js', 'data', 'knowledgeBase.js'), 'KNOWLEDGE_BASE'),False),False)['entries']}
    k2t = load_json(os.path.join(HERE, 'qb', 'topics.json'))['knowledge_to_topic']
    src_reg = load_json(os.path.join(HERE, 'kb', 'sources.json'))
    sources = {s['source_id'] for s in src_reg['sources']}

    grouped, loaded, missing = load_questions()
    print('=' * 66)
    print('题库构建')
    print('=' * 66)
    for name, n in loaded:
        print('  已载入 %-20s %4d 题' % (name, n))
    if missing:
        print('  尚未创建：%s' % ', '.join(missing))
    print('  合计 %d 题，覆盖 %d 个知识点' % (sum(len(v) for v in grouped.values()), len(grouped)))
    print()

    lock_path = os.path.join(HERE, 'qb', 'id_lock.json')
    lock = load_json(lock_path) if os.path.exists(lock_path) else {'keys': {}, 'counters': {}}
    questions = assign_ids(grouped, k2t, lock)

    errs, warns = validate(questions, by_kb, sources)
    if errs:
        print('校验错误 %d 条：' % len(errs))
        for e in errs[:60]:
            print('  x ' + e)
        if len(errs) > 60:
            print('  ... 另有 %d 条' % (len(errs) - 60))
        print('\n生成中止（先修复错误）。')
        return 1
    print('校验通过。')
    if warns:
        print('提示 %d 条（不阻断）：' % len(warns))
        for w in warns[:10]:
            print('  ! ' + w)

    data = build_js(questions, by_kb, sources)
    from content.time_perspective_questions import annotate_bank
    data = annotate_bank(data)
    from content.natural_tense_candidates import annotate_bank as annotate_candidates
    data = annotate_candidates(data, lock)
    data = project_forms_bank(project_tag_bank(data, True), True)
    out = os.path.join(ROOT, 'js', 'data', 'questionBank.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// 自动生成，请勿手改；改题库请编辑 tools/qbdata/*.py 后运行 tools/build_qb.py\n')
        f.write('window.QUESTION_BANK = %s;\n' % json.dumps(data, ensure_ascii=False, indent=1))
    with open(lock_path, 'w', encoding='utf-8') as f:
        json.dump(lock, f, ensure_ascii=False, indent=1)

    m = data['meta']
    print('\n已写出 js/data/questionBank.js')
    print('  题目 %d ｜ 覆盖知识点 %d/%d ｜ 模块 %s' %
          (m['total'], m['coveredKnowledge'], m['totalKnowledge'], m['byModule']))
    print('  purpose 分布 %s' % m['byPurpose'])
    print('  难度分布 %s' % m['byDifficulty'])
    return 0


if __name__ == '__main__':
    sys.exit(main())
