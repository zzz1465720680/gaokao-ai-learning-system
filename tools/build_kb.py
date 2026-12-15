# -*- coding: utf-8 -*-
"""
build_kb.py — 校验知识库并生成 js/data/knowledgeBase.js

校验（对应 V3 规范）：
  1. Knowledge ID 唯一、格式合规、前缀与模块一致
  2. 必填字段齐全，且满足最低条数要求（rules/examples/trainItems/testItems…）
  3. skillIds 必须是 Knowledge Map 中真实存在的叶子 skill（绑定 Knowledge Map）
  4. unitIds 必须是 Master Plan 中真实存在的 Unit（绑定 Master Plan / Daily Plan）
  5. prereq / related 必须指向知识库中真实存在的 Knowledge ID，且 prereq 不构成环
  6. 覆盖率：Knowledge Map 的每个叶子 skill 至少被 1 个知识点覆盖

用法：python tools/build_kb.py
"""
import os
import re
import sys
import json
import importlib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, 'kbdata'))

import curriculum as C  # noqa: E402

MODULE_FILES = [
    ('grammar',  'B'), ('filling', 'E'), ('cloze', 'D'), ('reading', 'C'),
    ('writing', 'F'), ('vocabulary', 'A'), ('listening', 'G'), ('strategy', 'H'),
    ('comprehensive', 'I'),
    ('supplement', '§'),
    ('supplement2', '§'),
    ('supplement3', '§'),
    ('supplement4', '§'),
]

PREFIX = {b: p for p, b in [('VOC', 'A'), ('GRAM', 'B'), ('READ', 'C'), ('CLOZE', 'D'),
                            ('FILL', 'E'), ('WRITE', 'F'), ('LISTEN', 'G'), ('STRAT', 'H'), ('COMP', 'I')]}
KBNAME = {'A': 'vocabulary', 'B': 'grammar', 'C': 'reading', 'D': 'cloze',
          'E': 'filling', 'F': 'writing', 'G': 'listening', 'H': 'strategy', 'I': 'comprehensive'}

ID_RE = re.compile(r'^(VOC|GRAM|READ|CLOZE|FILL|WRITE|LISTEN|STRAT|COMP)-(\d{4})$')

MIN_COUNT = {
    'rules': 2, 'conditions': 1, 'positives': 1, 'negatives': 1, 'examples': 2,
    'examHow': 2, 'examTraps': 2, 'pitfalls': 2, 'vsSimilar': 1,
    'typicalErrors': 2, 'trainItems': 3, 'testItems': 2,
    'related': 1,
}
STR_FIELDS = ['what', 'why', 'formula', 'mastery', 'reviewRule']


def load_entries():
    """导入存在的 kbdata 模块，返回 (entries, loaded, missing)"""
    entries, loaded, missing = [], [], []
    for name, module in MODULE_FILES:
        path = os.path.join(HERE, 'kbdata', name + '.py')
        if not os.path.exists(path):
            missing.append(name)
            continue
        mod = importlib.import_module(name)
        for e in getattr(mod, 'ENTRIES', []):
            entries.append(e)
        loaded.append((name, module, len(getattr(mod, 'ENTRIES', []))))
    from content.english_foundation_conditions import carry_revisions
    carry_revisions("kb", entries)
    from content.knowledge_consistency import carry_revisions as carry_consistency
    carry_consistency(entries)
    from content.writing_openings import carry_revisions as carry_openings
    carry_openings(entries)
    from content.writing_structure import carry_revisions as carry_structure
    carry_structure(entries)
    from content.reading_sentence_depth import carry_revisions as carry_reading
    carry_reading(entries)
    from content.reading_inference import carry_revisions as carry_inference
    carry_inference(entries)
    from content.writing_body import carry_revisions as carry_body
    carry_body(entries)
    from content.writing_closings import carry_revisions as carry_closings
    carry_closings(entries)
    from content.writing_speech import carry_revisions as carry_speech
    carry_speech(entries)
    from content.writing_continuation_reading import carry_revisions as carry_continuation
    carry_continuation(entries)
    from content.writing_chart_materials import carry_revisions as carry_chart
    carry_chart(entries)
    from content.writing_cause_comparison import carry_revisions as carry_cause
    carry_cause(entries)
    from content.writing_logical_relations import carry_revisions as carry_logical
    carry_logical(entries)
    from content.writing_opinion_suggestion import carry_revisions as carry_opinion
    carry_opinion(entries)
    from content.writing_relative_clauses import carry_revisions as carry_relative
    carry_relative(entries)
    from content.writing_adverbial_clauses import carry_revisions as carry_adverbial
    carry_adverbial(entries)
    from content.writing_noun_clauses import carry_revisions as carry_noun
    carry_noun(entries)
    from content.writing_inversion import carry_revisions as carry_inversion
    carry_inversion(entries)
    from content.writing_emphasis import carry_revisions as carry_emphasis
    carry_emphasis(entries)
    from content.writing_passive import carry_revisions as carry_passive
    carry_passive(entries)
    from content.writing_transitions import carry_revisions as carry_transitions
    carry_transitions(entries)
    from content.writing_opening_closing import carry_revisions as carry_opening_closing
    carry_opening_closing(entries)
    from content.writing_format import carry_revisions as carry_format
    carry_format(entries)
    from content.writing_pitfalls import carry_revisions as carry_pitfalls
    carry_pitfalls(entries)
    from content.writing_suggestion import carry_revisions as carry_suggestion
    carry_suggestion(entries)
    from content.writing_material_bank import carry_revisions as carry_material_bank
    carry_material_bank(entries)
    from content.writing_progression import carry_revisions as carry_progression
    carry_progression(entries)
    from content.strategy_time import carry_revisions as carry_time
    carry_time(entries)
    from content.strategy_order import carry_revisions as carry_order
    carry_order(entries)
    from content.strategy_sheet import carry_revisions as carry_sheet
    carry_sheet(entries)
    from content.strategy_score import carry_revisions as carry_score
    carry_score(entries)
    from content.strategy_schedule import carry_revisions as carry_schedule
    carry_schedule(entries)
    from content.strategy_preexam import carry_revisions as carry_preexam
    carry_preexam(entries)
    from content.comp_timed import carry_revisions as carry_timed
    carry_timed(entries)
    from content.comp_full_paper import carry_revisions as carry_full_paper
    carry_full_paper(entries)
    from content.comp_real_paper import carry_revisions as carry_real_paper
    carry_real_paper(entries)
    from content.comp_milestones import carry_revisions as carry_milestones
    carry_milestones(entries)
    from content.writing_emotion import carry_revisions as carry_emotion
    carry_emotion(entries)
    return entries, loaded, missing


def leaf_skills():
    """Knowledge Map 的全部叶子 skill id"""
    out = {}
    for m, node in C.KNOWLEDGE_MAP.items():
        for cat in node['categories']:
            for tp in cat['topics']:
                for sk in tp['skills']:
                    out[sk['id']] = {'module': m, 'nameCn': sk['nameCn'],
                                     'cat': cat['nameCn'], 'topic': tp['nameCn']}
    return out


def unit_ids():
    return {u['id']: u for u in C.UNITS}


def validate(entries):
    errs, warns = [], []
    skills = leaf_skills()
    units = unit_ids()
    by_id = {}

    # 1/2 基础校验
    for e in entries:
        eid = e.get('id', '?')
        m = ID_RE.match(str(eid))
        if not m:
            errs.append('%s: ID 格式不合规（应为 XXX-0000）' % eid)
            continue
        exp_prefix = PREFIX[e['module']]
        if m.group(1) != exp_prefix:
            errs.append('%s: 前缀 %s 与模块 %s 不符（应为 %s）' % (eid, m.group(1), e['module'], exp_prefix))
        if e.get('kb') != KBNAME[e['module']]:
            errs.append('%s: kb 字段 %s 与模块 %s 不符' % (eid, e.get('kb'), e['module']))
        if eid in by_id:
            errs.append('%s: ID 重复' % eid)
        by_id[eid] = e

        for f in STR_FIELDS:
            if not str(e.get(f, '')).strip():
                errs.append('%s: 字段 %s 为空' % (eid, f))
        for f, n in MIN_COUNT.items():
            v = e.get(f)
            if not isinstance(v, list) or len(v) < n:
                errs.append('%s: 字段 %s 数量 %s < 最少 %d' % (eid, f, len(v) if isinstance(v, list) else type(v).__name__, n))
        if not e.get('nameCn'):
            errs.append('%s: nameCn 为空' % eid)

        # 3 skillIds 必须存在于 Knowledge Map
        if not e.get('skillIds'):
            errs.append('%s: skillIds 为空' % eid)
        for s in e.get('skillIds', []):
            if s not in skills:
                errs.append('%s: skillId %s 不在 Knowledge Map 中' % (eid, s))
        # 4 unitIds 必须存在于 Master Plan
        if not e.get('unitIds'):
            errs.append('%s: unitIds 为空' % eid)
        for u in e.get('unitIds', []):
            if u not in units:
                errs.append('%s: unitId %s 不在 Master Plan 中' % (eid, u))

        # 词汇/写作专属字段
        if e['module'] == 'A':
            for f in ['word', 'pos', 'meaningCn', 'examMeaning', 'forms', 'difficulty']:
                if not str(e.get(f, '')).strip():
                    errs.append('%s: 词汇字段 %s 为空' % (eid, f))
            for f, n in [('collocations', 2), ('contexts', 1), ('confusables', 1)]:
                v = e.get(f)
                if not isinstance(v, list) or len(v) < n:
                    errs.append('%s: 词汇字段 %s 不足 %d 条' % (eid, f, n))
        if e['module'] == 'F':
            if not str(e.get('genre', '')).strip():
                errs.append('%s: genre 为空' % eid)
            t = e.get('tiers') or {}
            for lv in ('basic', 'qualified', 'excellent'):
                if not isinstance(t.get(lv), list) or not t.get(lv):
                    errs.append('%s: tiers.%s 为空（三级进阶体系必填）' % (eid, lv))

    # 5 prereq / related 引用必须存在，prereq 不能成环
    for e in entries:
        eid = e.get('id')
        if eid not in by_id:
            continue
        for f in ('prereq', 'related'):
            for ref in e.get(f) or []:
                if ref not in by_id:
                    errs.append('%s: %s 引用了不存在的 Knowledge ID %s' % (eid, f, ref))
                if ref == eid:
                    errs.append('%s: %s 引用了自己' % (eid, f))

    # 环检测（仅 prereq 图）
    color = {}

    def dfs(n, stack):
        color[n] = 1
        for nxt in (by_id[n].get('prereq') or []):
            if nxt not in by_id:
                continue
            if color.get(nxt) == 1:
                errs.append('%s: prereq 存在环（%s → %s）' % (n, n, ' → '.join(stack + [nxt])))
                return
            if color.get(nxt) is None:
                dfs(nxt, stack + [n])
        color[n] = 2

    for eid in by_id:
        if color.get(eid) is None:
            dfs(eid, [])

    # 6 覆盖率
    covered = set()
    for e in entries:
        covered.update(e.get('skillIds') or [])
    missing_skills = [k for k in skills if k not in covered]

    return errs, warns, by_id, missing_skills, skills


def build_js(entries, missing_skills, skills):
    # 索引：skill → [kb ids]，unit → [kb ids]
    by_skill, by_unit = {}, {}
    for e in entries:
        for s in e.get('skillIds') or []:
            by_skill.setdefault(s, []).append(e['id'])
        for u in e.get('unitIds') or []:
            by_unit.setdefault(u, []).append(e['id'])
    modules = {}
    for e in entries:
        modules.setdefault(e['module'], []).append(e['id'])
    # 每模块覆盖统计
    stats = {}
    for m, ids in modules.items():
        mskills = [k for k, v in skills.items() if v['module'] == m]
        cov = [k for k in mskills if k in by_skill]
        stats[m] = {'entries': len(ids), 'skills': len(mskills), 'covered': len(cov)}
    return {
        'meta': {
            'version': 'KB v2.0',
            'builtAt': '2026-09-15',
            'total': len(entries),
            'skillCoverage': {'total': len(skills), 'covered': len(skills) - len(missing_skills),
                              'missing': missing_skills},
            'modules': stats,
        },
        'entries': entries,
        'index': {'bySkill': by_skill, 'byUnit': by_unit, 'byModule': modules},
    }


# ---------------------------------------------------------------- V5 字段补齐
DOMAIN_NAME = {
    'A': 'Vocabulary', 'B': 'Grammar', 'C': 'Reading', 'D': 'Cloze',
    'E': 'GrammarFilling', 'F': 'Writing', 'G': 'Listening',
    'H': 'ExamStrategy', 'I': 'Comprehensive',
}


def load_json_or(path, default):
    if not os.path.exists(path):
        return default
    with open(path, 'r', encoding='utf-8') as f:
        return json.load(f)


def enrich_v5(entries, skills):
    """补齐 V5 §4 要求的字段：domain / topic / learning_objectives / memory_tips /
    question_ids / source_refs / verification_status（不改动已有字段语义）"""
    tips = load_json_or(os.path.join(HERE, 'kb', 'memory_tips.json'), {'tips': {}}).get('tips', {})
    sr = load_json_or(os.path.join(HERE, 'kb', 'sources.json'), {'sources': []})
    src_ids = {s['source_id'] for s in sr.get('sources', [])}
    default_src = 'SR-AI1' if 'SR-AI1' in src_ids else (sorted(src_ids)[0] if src_ids else '')

    # 题目反向索引
    qb_path = os.path.join(ROOT, 'js', 'data', 'questionBank.js')
    by_knowledge = {}
    if os.path.exists(qb_path):
        with open(qb_path, 'r', encoding='utf-8') as f:
            txt = f.read()
        m = re.search(r'window\.QUESTION_BANK\s*=\s*', txt)
        if m:
            # Pending natural-context candidates stay in the QB trial index;
            # their addition must not silently rewrite published card bindings.
            from content.natural_tense_candidates import published_knowledge_index
            from content.english_question_tags import project_bank as before_tag_bank
            from content.english_basic_questions import project_bank as before_forms_bank
            by_knowledge = published_knowledge_index(before_tag_bank(before_forms_bank(json.loads(txt[m.end():].rstrip().rstrip(';')),False),False))

    from content.knowledge_consistency import objectives
    n_q, n_tip, n_review = 0, 0, 0
    for e in entries:
        # domain / topic
        e['domain'] = DOMAIN_NAME.get(e['module'], e['module'])
        topic = ''
        for s in e.get('skillIds') or []:
            if s in skills and skills[s].get('topic'):
                topic = skills[s]['topic']
                break
        e['topic'] = topic or skills.get(list(e.get('skillIds') or [''])[0], {}).get('cat', '')

        # learning_objectives（由已有字段确定性派生，不编造）
        e['learning_objectives'] = objectives(e)

        # memory_tips（仅在真正有帮助时提供）
        tip = tips.get(e['id'], '')
        e['memory_tips'] = tip
        if tip:
            n_tip += 1

        # question_ids（题库反向映射）
        qids = by_knowledge.get(e['id'], [])
        e['question_ids'] = qids
        if qids:
            n_q += 1

        # source_refs / verification_status
        e['source_refs'] = [default_src]
        blob = json.dumps(e, ensure_ascii=False)
        suspicious = (re.search(r'(高考真题|历年真题|真题原文|20\d{2}\s*年高考)', blob)
                      and '原创模拟' not in blob)
        e['verification_status'] = 'NEEDS_REVIEW' if suspicious else 'STRUCTURE_OK'
        if suspicious:
            n_review += 1

    print('V5 字段补齐：question_ids 已填 %d 张 ｜ memory_tips 已填 %d 张 ｜ NEEDS_REVIEW %d 张'
          % (n_q, n_tip, n_review))
    return entries



def main():
    entries, loaded, missing = load_entries()
    print('=' * 62)
    print('知识库校验')
    print('=' * 62)
    for name, module, n in loaded:
        print('  已载入 %-12s %3d 条' % (name, n))
    if missing:
        print('  未生成：%s' % ', '.join(missing))
    print('  合计 %d 条' % len(entries))
    print()

    errs, warns, by_id, missing_skills, skills = validate(entries)
    if errs:
        print('错误 %d 条：' % len(errs))
        for e in errs[:80]:
            print('  x ' + e)
        if len(errs) > 80:
            print('  ... 另有 %d 条' % (len(errs) - 80))
        print('\n生成中止（先修复错误）。')
        return 1
    print('校验通过。')
    if missing_skills:
        print('注意：Knowledge Map 中以下 %d 个 skill 尚无知识点覆盖：' % len(missing_skills))
        for s in missing_skills:
            print('  - %s %s（%s）' % (s, skills[s]['nameCn'], skills[s]['module']))
    else:
        print('Knowledge Map 叶子 skill 覆盖率 100%%。')

    data = build_js(entries, missing_skills, skills)
    enrich_v5(entries, skills)
    from content.english_foundation_conditions import build_sample_mirrors
    build_sample_mirrors(entries)
    # Apply existing course corrections before projecting the frozen current state.
    from content.corrections import corrected
    from content.knowledge_consistency import refresh_active_objectives
    data['entries'] = corrected(data['entries'])
    refresh_active_objectives(data['entries'])
    from content.writing_cause_comparison import normalize_knowledge_source, project_kb as project_cause_kb
    from content.writing_logical_relations import normalize_knowledge_source as normalize_logical_source, project_kb as project_logical_kb
    from content.writing_opinion_suggestion import normalize_knowledge_source as normalize_opinion_source, project_kb as project_opinion_kb
    from content.writing_relative_clauses import normalize_knowledge_source as normalize_relative_source, project_kb as project_relative_kb
    from content.writing_adverbial_clauses import normalize_knowledge_source as normalize_adverbial_source, project_kb as project_adverbial_kb
    from content.writing_noun_clauses import normalize_knowledge_source as normalize_noun_source, project_kb as project_noun_kb
    from content.writing_inversion import normalize_knowledge_source as normalize_inversion_source, project_kb as project_inversion_kb
    from content.writing_emphasis import normalize_knowledge_source as normalize_emphasis_source, project_kb as project_emphasis_kb
    from content.writing_passive import normalize_knowledge_source as normalize_passive_source, project_kb as project_passive_kb
    from content.writing_transitions import normalize_knowledge_source as normalize_transitions_source, project_kb as project_transitions_kb
    from content.writing_opening_closing import normalize_knowledge_source as normalize_opening_closing_source, project_kb as project_opening_closing_kb
    from content.writing_emotion import normalize_knowledge_source as normalize_emotion_source, project_kb as project_emotion_kb
    from content.writing_format import normalize_knowledge_source as normalize_format_source, project_kb as project_format_kb
    from content.writing_pitfalls import normalize_knowledge_source as normalize_pitfalls_source, project_kb as project_pitfalls_kb
    from content.writing_suggestion import normalize_knowledge_source as normalize_suggestion_source, project_kb as project_suggestion_kb
    from content.writing_material_bank import normalize_knowledge_source as normalize_material_bank_source, project_kb as project_material_bank_kb
    from content.writing_progression import normalize_knowledge_source as normalize_progression_source, project_kb as project_progression_kb
    from content.strategy_time import normalize_knowledge_source as normalize_time_source, project_kb as project_time_kb
    from content.strategy_order import normalize_knowledge_source as normalize_order_source, project_kb as project_order_kb
    from content.strategy_sheet import normalize_knowledge_source as normalize_sheet_source, project_kb as project_sheet_kb
    from content.strategy_score import normalize_knowledge_source as normalize_score_source, project_kb as project_score_kb
    from content.strategy_schedule import normalize_knowledge_source as normalize_schedule_source, project_kb as project_schedule_kb
    from content.strategy_preexam import normalize_knowledge_source as normalize_preexam_source, project_kb as project_preexam_kb
    from content.comp_timed import normalize_knowledge_source as normalize_timed_source, project_kb as project_timed_kb
    from content.comp_full_paper import normalize_knowledge_source as normalize_full_paper_source, project_kb as project_full_paper_kb
    from content.comp_real_paper import normalize_knowledge_source as normalize_real_paper_source, project_kb as project_real_paper_kb
    from content.comp_milestones import normalize_knowledge_source as normalize_milestones_source, project_kb as project_milestones_kb
    data = normalize_milestones_source(data)
    data = normalize_real_paper_source(data)
    data = normalize_full_paper_source(data)
    data = normalize_timed_source(data)
    data = normalize_preexam_source(data)
    data = normalize_schedule_source(data)
    data = normalize_score_source(data)
    data = normalize_sheet_source(data)
    data = normalize_order_source(data)
    data = normalize_time_source(data)
    data = normalize_progression_source(data)
    data = normalize_material_bank_source(data)
    data = normalize_suggestion_source(data)
    data = normalize_pitfalls_source(data)
    data = normalize_format_source(data)
    data = normalize_emotion_source(data)
    data = normalize_opening_closing_source(data)
    data = normalize_transitions_source(data)
    data = normalize_passive_source(data)
    data = normalize_emphasis_source(data)
    data = normalize_inversion_source(data)
    data = normalize_noun_source(data)
    data = normalize_adverbial_source(data)
    data = normalize_relative_source(data)
    data = normalize_opinion_source(data)
    data = normalize_logical_source(data)
    data = normalize_knowledge_source(data)
    from content.english_eight_patterns import project_kb
    data = project_kb(data, True)
    from content.english_future_past import project_kb as project_future_kb
    data = project_future_kb(data, True)
    from content.english_question_tags import project_kb as project_tag_kb
    data = project_tag_kb(data, True)
    from content.english_basic_questions import project_kb as project_forms_kb
    data = project_forms_kb(data, True)
    from content.writing_openings import project_kb as project_openings_kb
    data = project_openings_kb(data, True)
    from content.writing_structure import project_kb as project_structure_kb
    data = project_structure_kb(data, True)
    from content.reading_sentence_depth import project_kb as project_reading_kb
    data = project_reading_kb(data, True)
    from content.reading_inference import project_kb as project_inference_kb
    data = project_inference_kb(data, True)
    from content.writing_body import project_kb as project_body_kb
    data = project_body_kb(data, True)
    from content.writing_closings import project_kb as project_closings_kb
    data = project_closings_kb(data, True)
    from content.writing_speech import project_kb as project_speech_kb
    data = project_speech_kb(data, True)
    from content.writing_continuation_reading import project_kb as project_continuation_kb
    data = project_continuation_kb(data, True)
    from content.writing_chart_materials import project_kb as project_chart_kb
    data = project_chart_kb(data, True)
    data = project_cause_kb(data, True)
    data = project_logical_kb(data, True)
    data = project_opinion_kb(data, True)
    data = project_relative_kb(data, True)
    data = project_adverbial_kb(data, True)
    data = project_noun_kb(data, True)
    data = project_inversion_kb(data, True)
    data = project_emphasis_kb(data, True)
    data = project_passive_kb(data, True)
    data = project_transitions_kb(data, True)
    data = project_opening_closing_kb(data, True)
    data = project_emotion_kb(data, True)
    data = project_format_kb(data, True)
    data = project_pitfalls_kb(data, True)
    data = project_suggestion_kb(data, True)
    data = project_material_bank_kb(data, True)
    data = project_progression_kb(data, True)
    data = project_time_kb(data, True)
    data = project_order_kb(data, True)
    data = project_sheet_kb(data, True)
    data = project_score_kb(data, True)
    data = project_schedule_kb(data, True)
    data = project_preexam_kb(data, True)
    data = project_timed_kb(data, True)
    data = project_full_paper_kb(data, True)
    data = project_real_paper_kb(data, True)
    data = project_milestones_kb(data, True)
    out = os.path.join(ROOT, 'js', 'data', 'knowledgeBase.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// 自动生成，请勿手改；改知识库请编辑 tools/kbdata/*.py 后运行 tools/build_kb.py\n')
        f.write('window.KNOWLEDGE_BASE = %s;\n' % json.dumps(data, ensure_ascii=False, indent=1))
    print('\n已写出 js/data/knowledgeBase.js')
    m = data['meta']
    print('  条目 %d ｜ skill 覆盖 %d/%d ｜ 模块 %s' %
          (m['total'], m['skillCoverage']['covered'], m['skillCoverage']['total'],
           {k: v['entries'] for k, v in sorted(m['modules'].items())}))
    return 0


if __name__ == '__main__':
    sys.exit(main())
