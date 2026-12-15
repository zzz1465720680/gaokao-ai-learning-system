# -*- coding: utf-8 -*-
"""
build_extracurricular.py — 构建课外拓展微课书架与深度电子书数据层

权威源：
  - content/extracurricular/catalog.json
  - content/extracurricular/<course_id>/course.json
  - content/extracurricular/<course_id>/lessons/<lesson_id>.json

生成物（只读，禁止手改）：
  - js/data/extracurricularData.js  (window.EXTRACURRICULAR_DATA)

用法：
  python -X utf8 tools/build_extracurricular.py
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = os.path.join(ROOT, 'content', 'extracurricular')
OUT_JS = os.path.join(ROOT, 'js', 'data', 'extracurricularData.js')

MIN_HANZI_PER_LESSON = 3000


def count_hanzi(obj, key_name=''):
    """递归统计课程 JSON 中的纯中文汉字数（跳过 svg 源码与图片路径字段以免虚增）。"""
    if key_name in ('svg', 'src'):
        return 0
    if isinstance(obj, str):
        return len(re.findall(r'[\u4e00-\u9fff]', obj))
    if isinstance(obj, list):
        return sum(count_hanzi(item, key_name) for item in obj)
    if isinstance(obj, dict):
        return sum(count_hanzi(v, k) for k, v in obj.items())
    return 0


def load_json(path):
    with open(path, 'r', encoding='utf-8') as f:
        return json.load(f)


def validate_lesson(lesson, expected_id, course_id):
    errs = []
    if not isinstance(lesson, dict):
        return ['课程文件顶层必须是 JSON 对象']
    if lesson.get('id') != expected_id:
        errs.append('id 不匹配：期望 %s，实际 %s' % (expected_id, lesson.get('id')))
    if lesson.get('course_id') != course_id:
        errs.append('course_id 不匹配：期望 %s，实际 %s' % (course_id, lesson.get('course_id')))

    for req in ('title', 'subtitle', 'part_id', 'part_title', 'lead'):
        val = lesson.get(req)
        if not isinstance(val, str) or not val.strip():
            errs.append('缺少必填字符串字段 %s' % req)

    if 'questions' in lesson or 'retest' in lesson or 'quiz' in lesson:
        errs.append('课外微课严禁包含选择题或测验字段（questions/retest/quiz），须保持零做题感')

    sections = lesson.get('sections')
    if not isinstance(sections, list) or len(sections) < 3:
        errs.append('sections 必须为不少于 3 节的列表')
    else:
        diag_count = 0
        for idx, sec in enumerate(sections, 1):
            if not isinstance(sec, dict):
                errs.append('sections[%d] 必须是对象' % idx)
                continue
            if not sec.get('id') or not sec.get('title'):
                errs.append('sections[%d] 缺少 id 或 title' % idx)
            paras = sec.get('paragraphs')
            if not isinstance(paras, list) or not paras:
                errs.append('sections[%d] 缺少 paragraphs 段落数组' % idx)
            diag = sec.get('diagram')
            if diag is not None:
                if not isinstance(diag, dict) or '<svg' not in str(diag.get('svg', '')):
                    errs.append('sections[%d].diagram 必须含合法 <svg> 内容' % idx)
                else:
                    diag_count += 1
            figs = sec.get('figures')
            if figs is not None:
                if not isinstance(figs, list):
                    errs.append('sections[%d].figures 必须是数组' % idx)
                else:
                    for f_idx, fig in enumerate(figs, 1):
                        if not isinstance(fig, dict) or not str(fig.get('src', '')).strip():
                            errs.append('sections[%d].figures[%d] 缺少有效 src' % (idx, f_idx))
                            continue
                        rel_src = str(fig.get('src', '')).strip().lstrip('/')
                        abs_src = os.path.normpath(os.path.join(ROOT, rel_src))
                        if not abs_src.startswith(os.path.normpath(ROOT)) or not os.path.isfile(abs_src):
                            errs.append('sections[%d].figures[%d] 图片文件不存在：%s' % (idx, f_idx, rel_src))
            qb = sec.get('quote_block')
            if qb is not None:
                if not isinstance(qb, dict) or not isinstance(qb.get('lines'), list) or not qb.get('lines'):
                    errs.append('sections[%d].quote_block 必须含非空 lines 数组' % idx)
        if diag_count < 1:
            errs.append('每课至少应包含 1 张 SVG 原理图（diagram）')

    takeaways = lesson.get('takeaways')
    if not isinstance(takeaways, list) or len(takeaways) != 3:
        errs.append('takeaways（本课带走 3 句话）必须恰好为 3 条')

    glossary = lesson.get('glossary')
    if not isinstance(glossary, list) or len(glossary) < 3:
        errs.append('glossary（术语速查卡）至少需包含 3 个术语')

    hanzi = count_hanzi(lesson)
    if hanzi < MIN_HANZI_PER_LESSON:
        errs.append('正文中文字数不足：%d 字（最低要求 %d 字）' % (hanzi, MIN_HANZI_PER_LESSON))

    return errs


def build():
    catalog_path = os.path.join(SRC_DIR, 'catalog.json')
    if not os.path.exists(catalog_path):
        print('[错误] 找不到 %s' % catalog_path, file=sys.stderr)
        return 1

    catalog = load_json(catalog_path)
    courses_out = []
    lessons_map = {}
    all_errors = []
    total_hanzi = 0
    total_lessons = 0

    for c_meta in catalog.get('courses', []):
        cid = c_meta['id']
        c_dir = os.path.join(SRC_DIR, cid)
        c_json_path = os.path.join(c_dir, 'course.json')
        if not os.path.exists(c_json_path):
            all_errors.append('[%s] 缺少 course.json' % cid)
            continue

        course = load_json(c_json_path)
        course_lessons = []
        ordered_ids = []
        for part in course.get('parts', []):
            for lid in part.get('lessons', []):
                ordered_ids.append(lid)

        for lid in ordered_ids:
            l_path = os.path.join(c_dir, 'lessons', '%s.json' % lid)
            if not os.path.exists(l_path):
                all_errors.append('[%s/%s] 缺少课程文件 %s' % (cid, lid, l_path))
                continue
            lesson = load_json(l_path)
            errs = validate_lesson(lesson, lid, cid)
            if errs:
                for e in errs:
                    all_errors.append('[%s/%s] %s' % (cid, lid, e))
            hanzi = count_hanzi(lesson)
            lesson['word_count'] = hanzi
            total_hanzi += hanzi
            total_lessons += 1
            course_lessons.append(lesson)
            lessons_map[lid] = lesson

        courses_out.append({
            'id': cid,
            'title': course.get('title', c_meta.get('title', '')),
            'subtitle': course.get('subtitle', c_meta.get('subtitle', '')),
            'badge': c_meta.get('badge', '课外拓展'),
            'author_note': c_meta.get('author_note', ''),
            'estimated_hours': c_meta.get('estimated_hours', ''),
            'accent': c_meta.get('accent', '#2d7d6f'),
            'description': course.get('description', ''),
            'parts': course.get('parts', []),
            'lesson_ids': ordered_ids,
            'total_lessons': len(ordered_ids),
            'total_words': sum(l.get('word_count', 0) for l in course_lessons),
        })

    if all_errors:
        print('课外拓展微课构建失败，发现 %d 项问题：' % len(all_errors), file=sys.stderr)
        for e in all_errors:
            print('  - ' + e, file=sys.stderr)
        return 1

    payload = {
        'version': catalog.get('version', 1),
        'title': catalog.get('title', '课外拓展微课书架'),
        'subtitle': catalog.get('subtitle', ''),
        'total_courses': len(courses_out),
        'total_lessons': total_lessons,
        'total_words': total_hanzi,
        'courses': courses_out,
        'lessons': lessons_map,
    }

    js_code = (
        '/* ==========================================================================\n'
        '   extracurricularData.js — 课外拓展微课书架与深度电子书数据层\n'
        '   由 tools/build_extracurricular.py 自动生成，禁止手改。\n'
        '   ========================================================================== */\n'
        '(function (global) {\n'
        '  \'use strict\';\n'
        '  global.EXTRACURRICULAR_DATA = '
        + json.dumps(payload, ensure_ascii=False, indent=2)
        + ';\n'
        '})(typeof window !== \'undefined\' ? window : globalThis);\n'
    )

    os.makedirs(os.path.dirname(OUT_JS), exist_ok=True)
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write(js_code)

    print(
        '[build_extracurricular] 构建完成：%d 门专题 / %d 课 / 共 %d 汉字 → %s'
        % (len(courses_out), total_lessons, total_hanzi, os.path.relpath(OUT_JS, ROOT))
    )
    return 0


if __name__ == '__main__':
    sys.exit(build())
