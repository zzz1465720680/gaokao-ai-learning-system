#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_mobile_catalog.py — 构建手机端只读伴侣轻量课程目录 mobile/www/js/mobileCatalog.js。

只提取五科课程的目录结构与元信息（不含课程讲义正文、例题推导、题干与解析），
保证手机 APK 轻量离线浏览五科专题章节树并精确计算每课练习进度与状态。

用法（仓库根目录，Windows 一律加 -X utf8）：
  python -X utf8 tools/build_mobile_catalog.py
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))

import check_lessons  # noqa: E402

SUBJECT_NAMES = {
    'english': '英语',
    'math': '数学',
    'physics': '物理',
    'chemistry': '化学',
    'biology': '生物',
}
SUBJECT_ORDER = ['english', 'math', 'physics', 'chemistry', 'biology']
UNIFIED_PATH = ROOT / 'js' / 'data' / 'unifiedLessons.js'
OUTPUT_PATH = ROOT / 'mobile' / 'www' / 'js' / 'mobileCatalog.js'


def _load_unified_lessons():
    if not UNIFIED_PATH.is_file():
        raise FileNotFoundError('未找到 %s，请先运行 build_unified_lessons.py' % UNIFIED_PATH)
    return check_lessons._load_js_object(UNIFIED_PATH)


def build_catalog():
    sources = check_lessons.load_authority_sources(ROOT)
    unified = _load_unified_lessons()
    u_lessons = unified.get('lessons') or {}
    u_curriculum = unified.get('curriculum') or {}

    course_js = check_lessons._load_js_object(ROOT / 'js' / 'data' / 'course.js')
    skill_topics = {}
    for mod in (course_js.get('knowledgeMap') or {}).values():
        for cat in mod.get('categories') or []:
            for t in cat.get('topics') or []:
                t_name = t.get('nameCn') or ''
                for sk in t.get('skills') or []:
                    if sk.get('id'):
                        skill_topics[sk['id']] = t_name

    # Map lessonId -> section title from curriculum chapters as authoritative fallback
    chapter_topic_by_id = {}
    curriculum_out = {}
    for sid in SUBJECT_ORDER:
        cur = u_curriculum.get(sid) or {}
        chapters = cur.get('chapters') or []
        order = cur.get('order') or []
        clean_chapters = []
        for ch in chapters:
            clean_secs = []
            for sec in ch.get('sections') or []:
                sec_title = sec.get('title') or ''
                lids = [str(x) for x in (sec.get('lessonIds') or []) if x]
                for kid in lids:
                    chapter_topic_by_id[kid] = sec_title
                lc_sec = {'title': sec_title, 'lessonIds': lids}
                if sec.get('planned'):
                    lc_sec['planned'] = sec['planned']
                clean_secs.append(lc_sec)
            clean_chapters.append({
                'id': str(ch.get('id') or ''),
                'title': str(ch.get('title') or ''),
                'sections': clean_secs,
            })
        curriculum_out[sid] = {
            'order': [str(x) for x in order],
            'chapters': clean_chapters,
            'skipped': cur.get('skipped') or {},
            'planned': cur.get('planned') or [],
        }

    lessons_out = {}
    for sid in SUBJECT_ORDER:
        src = sources[sid]
        cards = src['cards']
        base_lessons = src['lessons']
        modules = src['modules']
        for kid in curriculum_out[sid]['order']:
            card = cards.get(kid) or {}
            base = base_lessons.get(kid) or {}
            u = u_lessons.get(kid)
            is_v3 = isinstance(u, dict)

            title = (
                (u.get('title') if is_v3 else None)
                or base.get('title')
                or card.get('nameCn')
                or kid
            )
            mod_id = card.get('module') or base.get('module') or ''
            mod_name = modules.get(mod_id) or mod_id
            topic = (
                card.get('topic')
                or (
                    next((skill_topics[sk] for sk in (card.get('skillIds') or []) if sk in skill_topics), None)
                    if sid == 'english' else None
                )
                or chapter_topic_by_id.get(kid)
                or '综合应用'
            )

            est = None
            if is_v3 and isinstance(u.get('estimated_minutes'), (int, float)) and u['estimated_minutes'] > 0:
                est = int(round(u['estimated_minutes']))
            elif sid != 'english' and isinstance(base.get('minutes'), (int, float)) and base['minutes'] > 0:
                est = int(round(base['minutes']))

            req_ids = []
            seen_q = set()
            if is_v3:
                base_prac = u['practice'] if isinstance(u.get('practice'), list) else (base.get('question_ids') or [])
                for qid in base_prac:
                    if qid and qid not in seen_q:
                        seen_q.add(qid)
                        req_ids.append(qid)
                for q in u.get('questions') or []:
                    qid = q.get('id') if isinstance(q, dict) else None
                    if qid and qid not in seen_q:
                        seen_q.add(qid)
                        req_ids.append(qid)
            else:
                for qid in base.get('question_ids') or []:
                    if qid and qid not in seen_q:
                        seen_q.add(qid)
                        req_ids.append(qid)

            row = {
                'id': kid,
                'subject': sid,
                'title': title,
                'module': mod_id,
                'moduleName': mod_name,
                'topic': topic,
                'isUnifiedV3': is_v3,
                'requiredQuestionIds': req_ids,
            }
            if is_v3 and isinstance(u.get('practice_version'), str) and u['practice_version'].strip():
                row['practiceVersion'] = u['practice_version'].strip()
            if est is not None:
                row['estimatedMinutes'] = est
            lessons_out[kid] = row

    return {
        'version': unified.get('version') or 'v3.1',
        'subjects': [{'id': sid, 'name': SUBJECT_NAMES[sid]} for sid in SUBJECT_ORDER],
        'curriculum': curriculum_out,
        'lessons': lessons_out,
    }


def main():
    payload = build_catalog()
    body = json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
    text = (
        '/* Generated by tools/build_mobile_catalog.py. 手机端轻量课程目录（不含讲义正文与题干）；请勿手改。 */\n'
        '(function (global) {\n'
        '  global.MOBILE_CATALOG = ' + body + ';\n'
        '})(typeof window !== "undefined" ? window : globalThis);\n'
    )
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(text, encoding='utf-8')
    size_kb = len(text.encode('utf-8')) / 1024.0
    v4_cnt = sum(1 for row in payload['lessons'].values() if row.get('practiceVersion') == 'v4')
    v2_cnt = sum(1 for row in payload['lessons'].values() if row.get('practiceVersion') == 'v2')
    print('[输出] %s（%d 门课程，其中 v4=%d / v2=%d，%.1f KB）' % (
        OUTPUT_PATH.relative_to(ROOT), len(payload['lessons']), v4_cnt, v2_cnt, size_kb
    ))
    return 0


if __name__ == '__main__':
    sys.exit(main())
