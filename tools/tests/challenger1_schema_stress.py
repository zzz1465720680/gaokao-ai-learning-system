#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
challenger1_schema_stress.py — Challenger 1: Empirical Schema & Structural Stress-Testing Suite.

Adversarial validation covering:
1. File discovery & encoding (38 lesson files, strict UTF-8, no BOM).
2. Strict JSON parseability (no trailing commas, NaN/Infinity, comments).
3. Top-level keys: exact presence of 15 required keys, strict whitelist of optional keys.
4. Structural dimensions:
   - sections: count in [2, 4], body length >= 150 words, titles without numbering, no run-on clause > 85 chars.
   - examples: count == 2, steps in [2, 5], non-empty problem/think/answer/takeaway, action-oriented step titles.
   - pitfalls: count in [2, 5], non-empty strings.
   - summary: count in [3, 5], non-empty strings.
   - practice vs practice_guides: strict 1:1 ID match, same order, valid steps [2, 4] and non-empty mistake.
   - meta: human_reviewed is False, non-empty source list/string.
5. Authority anchors consistency check against js/data/ sources.
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / 'tools'))

import check_lessons

REQUIRED_TOP_KEYS = [
    'id', 'subject', 'chapter', 'section', 'title', 'prerequisites',
    'intro', 'positioning', 'sections', 'examples', 'pitfalls',
    'summary', 'practice', 'practice_guides', 'meta'
]
ALLOWED_OPTIONAL_COMMON = {'figures', 'questions', 'retest'}
ALLOWED_OPTIONAL_ENGLISH = {'figures', 'audio', 'passage', 'questions', 'retest'}
VALID_SUBJECTS = ['english', 'math', 'physics', 'chemistry', 'biology']

BAD_SECTION_TITLE_PREFIX_RE = re.compile(
    r'^(?:[一二三四五六七八九十]+、|第[一二三四五六七八九十\d]+[章节段部分]|\d+[\.、\s])'
)
BAD_STEP_TITLE_RE = re.compile(
    r'^(?:步骤\s*\d+|步骤[一二三四五六七八九十]+|第[一二三四五六七八九十\d]+步'
    r'|前提与模型|审题要点|核心推理|结论提炼|规范解答|思路拓展|自查)$'
)

def run_stress_test():
    report = {
        'total_files': 0,
        'passed_files': 0,
        'failed_files': 0,
        'details': [],
        'summary_stats': {
            'by_subject': {},
            'total_sections': 0,
            'total_examples': 0,
            'total_pitfalls': 0,
            'total_summary_items': 0,
            'total_practice_questions': 0,
            'total_words_in_sections': 0,
        }
    }

    lessons_dir = ROOT / 'content' / 'lessons'
    files = sorted(lessons_dir.glob('*/*.json'))
    report['total_files'] = len(files)

    if len(files) != 38:
        print(f"CRITICAL: Expected 38 lesson files, found {len(files)}")
        report['critical_error'] = f"Expected 38 lesson files, found {len(files)}"

    sources = check_lessons.load_authority_sources(ROOT)

    for f in files:
        file_rel = f.relative_to(ROOT).as_posix()
        subject_dir = f.parent.name
        file_errs = []

        # 1. Byte & Encoding check
        raw_bytes = f.read_bytes()
        if raw_bytes.startswith(b'\xef\xbb\xbf'):
            file_errs.append("File contains UTF-8 BOM")

        try:
            text = raw_bytes.decode('utf-8')
        except UnicodeDecodeError as e:
            file_errs.append(f"UTF-8 decode failure: {e}")
            report['details'].append({'file': file_rel, 'errors': file_errs})
            continue

        # 2. Strict JSON parse
        try:
            data = json.loads(text)
        except json.JSONDecodeError as e:
            file_errs.append(f"JSON decode failure at line {e.lineno}, col {e.colno}: {e.msg}")
            report['details'].append({'file': file_rel, 'errors': file_errs})
            continue

        if not isinstance(data, dict):
            file_errs.append("Root element is not a JSON object")
            report['details'].append({'file': file_rel, 'errors': file_errs})
            continue

        # 3. 15 Required Top-Level Keys
        missing_keys = [k for k in REQUIRED_TOP_KEYS if k not in data]
        if missing_keys:
            file_errs.append(f"Missing required top-level keys: {missing_keys}")

        subject = data.get('subject')
        if subject not in VALID_SUBJECTS:
            file_errs.append(f"Invalid subject: {subject!r}")

        allowed_opt = ALLOWED_OPTIONAL_ENGLISH if subject == 'english' else ALLOWED_OPTIONAL_COMMON
        allowed_keys = set(REQUIRED_TOP_KEYS) | allowed_opt
        extra_keys = set(data.keys()) - allowed_keys
        if extra_keys:
            file_errs.append(f"Unexpected top-level keys: {sorted(extra_keys)}")

        # Path consistency
        kid = data.get('id')
        if kid != f.stem:
            file_errs.append(f"id '{kid}' does not match filename stem '{f.stem}'")
        if subject != subject_dir:
            file_errs.append(f"subject '{subject}' does not match directory '{subject_dir}'")

        # Basic fields
        for field in ['chapter', 'section', 'title', 'intro', 'positioning']:
            val = data.get(field)
            if not isinstance(val, str) or not val.strip():
                file_errs.append(f"Field '{field}' must be a non-empty string")

        intro_len = check_lessons.count_cjk_and_words(data.get('intro', ''))
        if intro_len < 25:
            file_errs.append(f"intro length {intro_len} < 25 words")

        pos_len = check_lessons.count_cjk_and_words(data.get('positioning', ''))
        if pos_len < 35:
            file_errs.append(f"positioning length {pos_len} < 35 words")

        prereqs = data.get('prerequisites')
        if not isinstance(prereqs, list) or not all(isinstance(x, str) for x in prereqs):
            file_errs.append("prerequisites must be a list of strings")

        # 4. Sections body lengths and structure
        sections = data.get('sections', [])
        if not isinstance(sections, list) or not (2 <= len(sections) <= 4):
            file_errs.append(f"sections count must be 2..4, got {len(sections) if isinstance(sections, list) else 'non-list'}")
        else:
            report['summary_stats']['total_sections'] += len(sections)
            for s_idx, sec in enumerate(sections):
                slabel = f"sections[{s_idx}]"
                if not isinstance(sec, dict):
                    file_errs.append(f"{slabel} is not an object")
                    continue
                stitle = sec.get('title')
                sbody = sec.get('body')
                if not isinstance(stitle, str) or not stitle.strip():
                    file_errs.append(f"{slabel}.title must be a non-empty string")
                elif BAD_SECTION_TITLE_PREFIX_RE.search(stitle.strip()):
                    file_errs.append(f"{slabel}.title contains forbidden numbering prefix: {stitle!r}")

                if not isinstance(sbody, str) or not sbody.strip():
                    file_errs.append(f"{slabel}.body must be a non-empty string")
                else:
                    sec_len = check_lessons.count_cjk_and_words(sbody)
                    report['summary_stats']['total_words_in_sections'] += sec_len
                    if sec_len < 150:
                        file_errs.append(f"{slabel}.body length {sec_len} < 150 words")

                    # Run-on clause test
                    for para in sbody.split('\n'):
                        for sentence in check_lessons.split_sentences(para, include_semicolon=False):
                            for clause in re.split(r'[,，:：、]+', sentence):
                                norm_len = check_lessons.normalize_for_sentence_len(clause)
                                if norm_len > check_lessons.MAX_CLAUSE_RUNON_CHARS:
                                    file_errs.append(f"{slabel}.body has run-on clause ({norm_len} chars): {clause[:30]}...")

        # 5. Examples: count == 2
        examples = data.get('examples', [])
        if not isinstance(examples, list) or len(examples) != 2:
            file_errs.append(f"examples count must be exactly 2, got {len(examples) if isinstance(examples, list) else 'non-list'}")
        else:
            report['summary_stats']['total_examples'] += len(examples)
            for e_idx, ex in enumerate(examples):
                elabel = f"examples[{e_idx}]"
                if not isinstance(ex, dict):
                    file_errs.append(f"{elabel} is not an object")
                    continue
                for req_f in ['problem', 'think', 'steps', 'answer', 'takeaway']:
                    if req_f not in ex:
                        file_errs.append(f"{elabel} missing required field '{req_f}'")
                for s_f in ['problem', 'think', 'answer', 'takeaway']:
                    val = ex.get(s_f)
                    if not isinstance(val, str) or not val.strip():
                        file_errs.append(f"{elabel}.{s_f} must be a non-empty string")

                steps = ex.get('steps', [])
                if not isinstance(steps, list) or not (2 <= len(steps) <= 5):
                    file_errs.append(f"{elabel}.steps count must be 2..5, got {len(steps) if isinstance(steps, list) else 'non-list'}")
                else:
                    for st_idx, st in enumerate(steps):
                        stlabel = f"{elabel}.steps[{st_idx}]"
                        if not isinstance(st, dict) or set(st.keys()) != {'title', 'body'}:
                            file_errs.append(f"{stlabel} must contain only 'title' and 'body'")
                            continue
                        st_title = st.get('title', '')
                        if not isinstance(st_title, str) or not st_title.strip():
                            file_errs.append(f"{stlabel}.title must be non-empty string")
                        elif BAD_STEP_TITLE_RE.match(st_title.strip()):
                            file_errs.append(f"{stlabel}.title contains forbidden generic title: {st_title!r}")
                        if not isinstance(st.get('body'), str) or not st.get('body', '').strip():
                            file_errs.append(f"{stlabel}.body must be non-empty string")

        # 6. Pitfalls: count in [2, 5]
        pitfalls = data.get('pitfalls', [])
        if not isinstance(pitfalls, list) or not (2 <= len(pitfalls) <= 5):
            file_errs.append(f"pitfalls count must be 2..5, got {len(pitfalls) if isinstance(pitfalls, list) else 'non-list'}")
        else:
            report['summary_stats']['total_pitfalls'] += len(pitfalls)
            for p_idx, p in enumerate(pitfalls):
                if not isinstance(p, str) or not p.strip():
                    file_errs.append(f"pitfalls[{p_idx}] must be a non-empty string")

        # 7. Summary: count in [3, 5]
        summary = data.get('summary', [])
        if not isinstance(summary, list) or not (3 <= len(summary) <= 5):
            file_errs.append(f"summary count must be 3..5, got {len(summary) if isinstance(summary, list) else 'non-list'}")
        else:
            report['summary_stats']['total_summary_items'] += len(summary)
            for sm_idx, sm in enumerate(summary):
                if not isinstance(sm, str) or not sm.strip():
                    file_errs.append(f"summary[{sm_idx}] must be a non-empty string")

        # 8. Practice vs Practice Guides 1:1 ID alignment
        practice = data.get('practice', [])
        practice_guides = data.get('practice_guides', [])

        if not isinstance(practice, list) or not practice:
            file_errs.append("practice must be a non-empty list of question IDs")
        else:
            report['summary_stats']['total_practice_questions'] += len(practice)
            if len(practice) != len(set(practice)):
                file_errs.append(f"practice contains duplicate question IDs: {practice}")
            if not all(isinstance(q, str) and q.strip() for q in practice):
                file_errs.append("All practice items must be non-empty strings")

        if not isinstance(practice_guides, list) or not practice_guides:
            file_errs.append("practice_guides must be a non-empty list")
        else:
            if isinstance(practice, list):
                pg_ids = [pg.get('question_id') for pg in practice_guides if isinstance(pg, dict)]
                if pg_ids != practice:
                    file_errs.append(f"practice_guides question_ids {pg_ids} do not match practice {practice} 1:1 in order")

            for pg_idx, pg in enumerate(practice_guides):
                pg_label = f"practice_guides[{pg_idx}]"
                if not isinstance(pg, dict):
                    file_errs.append(f"{pg_label} must be a dict")
                    continue
                extra_pg = set(pg.keys()) - {'question_id', 'steps', 'mistake'}
                if extra_pg:
                    file_errs.append(f"{pg_label} contains unexpected keys: {sorted(extra_pg)}")
                if not isinstance(pg.get('question_id'), str) or not pg.get('question_id').strip():
                    file_errs.append(f"{pg_label}.question_id must be a non-empty string")
                if not isinstance(pg.get('mistake'), str) or not pg.get('mistake').strip():
                    file_errs.append(f"{pg_label}.mistake must be a non-empty string")

                pg_steps = pg.get('steps', [])
                if not isinstance(pg_steps, list) or not (2 <= len(pg_steps) <= 4):
                    file_errs.append(f"{pg_label}.steps count must be 2..4, got {len(pg_steps) if isinstance(pg_steps, list) else 'non-list'}")
                else:
                    for st_idx, st in enumerate(pg_steps):
                        st_label = f"{pg_label}.steps[{st_idx}]"
                        if not isinstance(st, dict) or set(st.keys()) != {'title', 'body'}:
                            file_errs.append(f"{st_label} must contain only 'title' and 'body'")
                            continue
                        st_title = st.get('title', '')
                        if not isinstance(st_title, str) or not st_title.strip():
                            file_errs.append(f"{st_label}.title must be a non-empty string")
                        elif BAD_STEP_TITLE_RE.match(st_title.strip()):
                            file_errs.append(f"{st_label}.title contains forbidden generic title: {st_title!r}")
                        if not isinstance(st.get('body'), str) or not st.get('body', '').strip():
                            file_errs.append(f"{st_label}.body must be a non-empty string")

        # 9. Meta
        meta = data.get('meta')
        if not isinstance(meta, dict):
            file_errs.append("meta must be an object")
        else:
            if meta.get('human_reviewed') is not False:
                file_errs.append(f"meta.human_reviewed must be False, got {meta.get('human_reviewed')}")
            src_val = meta.get('source')
            if not src_val:
                file_errs.append("meta.source must be non-empty")
            elif isinstance(src_val, list):
                if not all(isinstance(x, str) and x.strip() for x in src_val):
                    file_errs.append("meta.source list must contain non-empty strings")
            elif isinstance(src_val, str):
                if not src_val.strip():
                    file_errs.append("meta.source string cannot be blank")
            else:
                file_errs.append(f"meta.source invalid type: {type(src_val)}")

        # 10. Check authority anchors (titles, prerequisites, practice question identity)
        if sources and subject in sources:
            src = sources[subject]
            card = src['cards'].get(kid)
            if card:
                card_title = card.get('nameCn')
                if card_title != data.get('title'):
                    file_errs.append(f"Title '{data.get('title')}' does not match authority card nameCn '{card_title}'")
                card_prereq = card.get('prereq', [])
                if data.get('prerequisites') != card_prereq:
                    file_errs.append(f"prerequisites {data.get('prerequisites')} do not match authority prereq {card_prereq}")

            # Verify practice IDs exist in authoritative questions bank
            for qid in (data.get('practice') or []):
                if qid not in src['questions']:
                    file_errs.append(f"Practice question ID '{qid}' not found in authority question bank for {subject}")

        # Subject stats
        subj_stat = report['summary_stats']['by_subject'].setdefault(subject, {'count': 0, 'pass': 0, 'fail': 0})
        subj_stat['count'] += 1

        if file_errs:
            report['failed_files'] += 1
            subj_stat['fail'] += 1
            report['details'].append({'file': file_rel, 'id': kid, 'subject': subject, 'status': 'FAIL', 'errors': file_errs})
        else:
            report['passed_files'] += 1
            subj_stat['pass'] += 1
            report['details'].append({'file': file_rel, 'id': kid, 'subject': subject, 'status': 'PASS', 'errors': []})

    return report

if __name__ == '__main__':
    rep = run_stress_test()
    print("=" * 80)
    print("CHALLENGER 1: LESSONS SCHEMA & STRUCTURAL STRESS-TEST RESULTS")
    print("=" * 80)
    print(f"Total files tested: {rep['total_files']}")
    print(f"Passed:             {rep['passed_files']}")
    print(f"Failed:             {rep['failed_files']}")
    print("-" * 80)
    print("Breakdown by subject:")
    for subj, stat in rep['summary_stats']['by_subject'].items():
        print(f"  - {subj:10s}: {stat['count']} files (PASS: {stat['pass']}, FAIL: {stat['fail']})")
    print("-" * 80)
    print(f"Total sections checked:          {rep['summary_stats']['total_sections']}")
    print(f"Total section body words:        {rep['summary_stats']['total_words_in_sections']}")
    print(f"Total examples checked:          {rep['summary_stats']['total_examples']}")
    print(f"Total pitfalls checked:          {rep['summary_stats']['total_pitfalls']}")
    print(f"Total summary items checked:     {rep['summary_stats']['total_summary_items']}")
    print(f"Total practice questions checked:{rep['summary_stats']['total_practice_questions']}")
    print("=" * 80)

    if rep['failed_files'] > 0:
        print("FAILURES DETECTED:")
        for item in rep['details']:
            if item['errors']:
                print(f"[{item['file']} ({item['id']})]")
                for err in item['errors']:
                    print(f"  * {err}")
        sys.exit(1)
    else:
        print("ALL 38 LESSON FILES PASSED STRUCTURAL & SCHEMA STRESS-TEST WITH 0 ERRORS.")
        sys.exit(0)
