#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
tools/p3_pack.py — P3 批量写课输入包打包器（docs/22 §7「每次只给一节课的输入包」）。

功能：
1. --list [--subject S]：按 UNIFIED_LESSONS.curriculum.order 列出尚未重写的旧课
   （knowledge_id 不在 content/lessons/ 中），附标题与模块，供按学习顺序挑课。
2. --pack <knowledge_id> [--force]：把单课输入包打包到 tmp/p3_pack/<kid>/：
   card.json（知识卡）+ questions.json（基线题）+ legacy_module.js（旧 guide 所在模块，
   按需参考）+ exemplar.json（同科 P1 样板课）+ docs23.md（写作规范）+ docs26.md（写题规范）
   + PACK_README.md。已重写课程默认拒绝打包；改写场景加 --force（源 JSON 仍在
   content/lessons/ 直接编辑，输入包只提供基线锚点对照）。
   只读仓库业务文件，输出全部在 tmp/（唯一合法临时去向）。

用法：
    python -X utf8 tools/p3_pack.py --list --subject physics
    python -X utf8 tools/p3_pack.py --pack PHY-MECH-0024
    python -X utf8 tools/p3_pack.py --pack PHY-BASE-0001 --force   # 改写已重写课
"""

import argparse
import glob
import json
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LESSONS_DIR = os.path.join(ROOT, 'content', 'lessons')
TMP_DIR = os.path.join(ROOT, 'tmp', 'p3_pack')
PHY_MAP_PATH = os.path.join(ROOT, 'content', 'physics_tiaotiao_map.json')
# 注：公开版已移除本机第三方参考库硬编码路径，按需通过环境变量指定外部物理参考目录。
TIAOTIAO_REF_DIR = os.environ.get('GAOKAO_PHYSICS_REF_DIR', '')
SUBJECTS = ['english', 'math', 'physics', 'chemistry', 'biology', 'chinese']
SCIENCE_SUBJECTS = ('math', 'physics', 'chemistry', 'biology')
ENGLISH_PREFIXES = ('CLOZE', 'COMP', 'FILL', 'GRAM', 'LISTEN', 'READ', 'STRAT', 'VOC', 'WRITE')
EXEMPLARS = {
    'english': 'GRAM-0001', 'math': 'MATH-LOGIC-0001', 'physics': 'PHY-BASE-0001',
    'chemistry': 'CHEM-BASE-0001', 'biology': 'BIO-CELL-0001', 'chinese': 'CHI-ANC-001',
}
SUBJECT_CN = {
    'english': '英语', 'math': '数学', 'physics': '物理',
    'chemistry': '化学', 'biology': '生物', 'chinese': '语文',
}
# 按每日 8–12 小时高强度（权重 数3:英3:物3:化2:生2:语2）估算的日均新课推进速度（节/天）
DAILY_NEW_PACE = {
    'english': 2.0,
    'math': 2.0,
    'physics': 2.0,
    'chemistry': 1.4,
    'biology': 1.4,
    'chinese': 1.4,
}
DEFAULT_SNAPSHOT = os.path.join(ROOT, 'server', 'data', 'mobile_snapshot.json')


def load_unified():
    text = open(os.path.join(ROOT, 'js', 'data', 'unifiedLessons.js'), encoding='utf-8').read()
    m = re.search(r'window\.UNIFIED_LESSONS\s*=\s*(\{.*\});', text, re.DOTALL)
    return json.loads(m.group(1))


def load_subject_data(subject):
    if subject == 'english':
        text = open(os.path.join(ROOT, 'js', 'data', 'courseContent.js'), encoding='utf-8').read()
        m = re.search(r'COURSE_CONTENT\s*=\s*(\{.*\});', text, re.DOTALL)
        data = json.loads(m.group(1))
        cards = {item['id']: item for item in data.get('lessons', [])}
        qs = data.get('questions', [])
        questions = list(qs.values()) if isinstance(qs, dict) else qs
        return cards, questions
    text = open(os.path.join(ROOT, 'js', 'data', '%s.js' % subject), encoding='utf-8').read()
    m = re.search(r'=\s*(\{.*\});', text, re.DOTALL)
    data = json.loads(m.group(1))
    cards = {c['id']: c for c in data.get('cards', [])}
    qs = data.get('questions', [])
    questions = list(qs.values()) if isinstance(qs, dict) else qs
    return cards, questions


def subject_of(kid):
    for sid in SUBJECTS:
        if sid == 'english':
            if kid.startswith(ENGLISH_PREFIXES):
                return sid
        elif kid.startswith({'math': 'MATH', 'physics': 'PHY', 'chemistry': 'CHEM', 'biology': 'BIO', 'chinese': 'CHI'}[sid] + '-'):
            return sid
    return None


def rewritten_status():
    """返回 {kid: {'subject', 'practice_version', 'is_v2', 'is_v4', 'has_bench_examples', 'full_section_coverage', 'title'}}。"""
    info = {}
    for path in glob.glob(os.path.join(LESSONS_DIR, '*', '*.json')):
        try:
            with open(path, encoding='utf-8') as f:
                d = json.load(f)
            kid = d.get('id')
            if kid:
                pv = d.get('practice_version') or ''
                exs = d.get('examples') or []
                has_bench_ex = bool(exs) and all(
                    isinstance(e, dict) and bool(e.get('title')) and bool(e.get('origin'))
                    for e in exs
                )
                secs = d.get('sections') or []
                covered_secs = set()
                all_have_covers = bool(exs)
                for e in exs:
                    cs = e.get('covers_sections') if isinstance(e, dict) else None
                    if isinstance(cs, list) and cs and all(isinstance(x, int) and not isinstance(x, bool) for x in cs):
                        covered_secs.update(cs)
                    else:
                        all_have_covers = False
                full_sec_cov = bool(secs) and all_have_covers and set(range(len(secs))).issubset(covered_secs)
                info[kid] = {
                    'subject': d.get('subject') or os.path.basename(os.path.dirname(path)),
                    'practice_version': pv,
                    'is_v2': pv == 'v2',
                    'is_v4': pv == 'v4',
                    'has_bench_examples': has_bench_ex,
                    'full_section_coverage': full_sec_cov,
                    'title': d.get('title') or kid,
                }
        except Exception:
            pass
    return info


def rewritten_ids():
    return set(rewritten_status().keys())


def load_snapshot_progress(snapshot_path=DEFAULT_SNAPSHOT):
    """读取本地学情快照中的已完成课集合与背词/听力开关；缺失快照时安全回退为空进度。"""
    learned = {s: set() for s in SUBJECTS}
    daily_vocab = False
    daily_listen = False
    stale_note = ''
    if not os.path.isfile(snapshot_path):
        return learned, daily_vocab, daily_listen, '未找到 mobile_snapshot.json，按零已学进度估算'
    try:
        with open(snapshot_path, encoding='utf-8') as f:
            snap = json.load(f)
        payload = snap.get('payload') or {}
        settings = payload.get('settings') or {}
        daily_vocab = bool(settings.get('dailyVocabulary'))
        daily_listen = bool(settings.get('dailyListening'))

        en_ctxs = ((payload.get('contentLearning') or {}).get('contexts') or {})
        for key, c in en_ctxs.items():
            if not isinstance(key, str) or not key.startswith('K:') or not isinstance(c, dict):
                continue
            kid = key[2:]
            rounds = [c] + (c.get('history') or [])
            if any(isinstance(r, dict) and (r.get('completedAt') or (r.get('teaching') or {}).get('selfCheckedAt')) for r in rounds):
                learned['english'].add(kid)

        sci_learning = payload.get('subjectLearning') or {}
        for sid in ('math', 'physics', 'chemistry', 'biology', 'chinese'):
            ctxs = ((sci_learning.get(sid) or {}).get('contexts') or {})
            for kid, c in ctxs.items():
                if not isinstance(c, dict):
                    continue
                rounds = [c] + (c.get('history') or [])
                if any(isinstance(r, dict) and r.get('completedAt') for r in rounds):
                    learned[sid].add(kid)

        idb_dir = os.path.join(ROOT, 'server', 'data', 'desktop_profile', 'EBWebView', 'Default', 'IndexedDB')
        if os.path.isdir(idb_dir):
            snap_mtime = os.path.getmtime(snapshot_path)
            idb_mtimes = [
                os.path.getmtime(os.path.join(r, fn))
                for r, _, fns in os.walk(idb_dir) for fn in fns
            ]
            if idb_mtimes and max(idb_mtimes) - snap_mtime > 300:
                stale_note = '桌面端 IndexedDB 晚于 mobile_snapshot.json 超过 5 分钟，建议先打开并退出客户端同步最新进度'
    except Exception as exc:
        stale_note = '读取快照异常（%s），按已解析部分估算' % exc
    return learned, daily_vocab, daily_listen, stale_note


def compute_rolling_buffer(unified, days=5.0, subject_filter=None):
    """计算五科前方 days 天滚动窗口内的 v2 连续存粮与待补/待升队列。"""
    status_map = rewritten_status()
    learned, daily_vocab, daily_listen, stale_note = load_snapshot_progress()
    targets = [subject_filter] if subject_filter else SUBJECTS
    summaries = []
    gaps = []

    for sid in targets:
        cur = unified.get('curriculum', {}).get(sid, {})
        order = cur.get('order') or []
        skipped = cur.get('skipped') or {}
        ess_vocab = set(cur.get('essential_vocab') or [])
        planned_by_anchor = {}
        for pl in (cur.get('planned') or []):
            if isinstance(pl, dict) and pl.get('insert_after'):
                planned_by_anchor.setdefault(pl['insert_after'], []).append(pl)

        cards, _ = load_subject_data(sid)
        pace = DAILY_NEW_PACE.get(sid, 1.5)
        window_count = max(1, int(round(pace * days)))

        unstudied_seq = []
        for kid in order:
            if kid in learned[sid]:
                continue
            if kid in skipped:
                continue
            if sid == 'english':
                if kid.startswith(('LISTEN-', 'LIS-')) and not daily_listen:
                    continue
                if kid.startswith('VOC-') and not daily_vocab and kid not in ess_vocab:
                    continue
            unstudied_seq.append(('course', kid, cards.get(kid, {})))
            for pl in planned_by_anchor.get(kid, []):
                unstudied_seq.append(('planned', pl['id'], pl))

        def _is_buffer_ready(st_item):
            if not st_item:
                return False
            if not (st_item.get('is_v4') or st_item.get('is_v2')):
                return False
            if not st_item.get('has_bench_examples'):
                return False
            return True

        contiguous_v2 = 0
        for kind, kid, _meta in unstudied_seq:
            if kind == 'course' and _is_buffer_ready(status_map.get(kid)):
                contiguous_v2 += 1
            else:
                break

        window_slice = unstudied_seq[:window_count]
        v2_in_window = 0
        v4_in_window = 0
        for idx, (kind, kid, meta) in enumerate(window_slice):
            eta_days = round(idx / pace, 2)
            if kind == 'planned':
                gaps.append({
                    'eta_days': eta_days,
                    'offset': idx + 1,
                    'subject': sid,
                    'kid': kid,
                    'title': meta.get('title') or kid,
                    'action': 'PLANNED_GAP',
                    'action_cn': '新教材占位节点（需先补知识卡锚点再写课）',
                })
                continue
            st = status_map.get(kid)
            if _is_buffer_ready(st):
                v2_in_window += 1
                if st.get('is_v4'):
                    v4_in_window += 1
            elif st and (st.get('is_v4') or st.get('is_v2')):
                gaps.append({
                    'eta_days': eta_days,
                    'offset': idx + 1,
                    'subject': sid,
                    'kid': kid,
                    'title': st.get('title') or card_title(meta) or kid,
                    'action': 'UPGRADE_EXAMPLES',
                    'action_cn': '已有 v2/v4 课 → 补齐全部标杆例题与 covers_sections 并升标 v4',
                })
            elif st:
                gaps.append({
                    'eta_days': eta_days,
                    'offset': idx + 1,
                    'subject': sid,
                    'kid': kid,
                    'title': st.get('title') or card_title(meta) or kid,
                    'action': 'UPGRADE_V2',
                    'action_cn': '已有 v3.1 课 → 精修标杆例题（全小节覆盖）/好题/hints 并升标 v4',
                })
            else:
                gaps.append({
                    'eta_days': eta_days,
                    'offset': idx + 1,
                    'subject': sid,
                    'kid': kid,
                    'title': card_title(meta) or kid,
                    'action': 'NEW_V2',
                    'action_cn': '未改写老课 → 从零新写 v4 标杆课（含全小节标杆例题）',
                })

        v4_total = sum(1 for row in status_map.values() if row.get('subject') == sid and row.get('is_v4'))
        summaries.append({
            'subject': sid,
            'learned': len(learned[sid]),
            'remaining_total': len(unstudied_seq),
            'pace': pace,
            'window_count': window_count,
            'contiguous_v2': contiguous_v2,
            'runway_days': round(contiguous_v2 / pace, 1),
            'v2_in_window': v2_in_window,
            'v4_in_window': v4_in_window,
            'v4_total': v4_total,
            'gap_in_window': len(window_slice) - v2_in_window,
        })

    # 同等天数下优先补「完全未改写老课 NEW_V2」，再补「已有 v2 待升标杆例题」，避免学生撞上旧界面或过简例题
    action_rank = {'NEW_V2': 0, 'UPGRADE_EXAMPLES': 1, 'UPGRADE_V2': 2, 'PLANNED_GAP': 3}
    gaps.sort(key=lambda g: (g['eta_days'], action_rank.get(g['action'], 9), SUBJECTS.index(g['subject']), g['offset']))
    return summaries, gaps, stale_note


def card_title(card):
    return card.get('nameCn') or card.get('title') or ''


def cmd_list(args):
    unified = load_unified()
    done = rewritten_ids()
    targets = [args.subject] if args.subject else SUBJECTS
    total = 0
    for sid in targets:
        cur = unified.get('curriculum', {}).get(sid, {})
        order = cur.get('order', [])
        cards, _ = load_subject_data(sid)
        pending = [kid for kid in order if kid not in done]
        print('== %s：未重写 %d / 顺序总 %d ==' % (sid, len(pending), len(order)))
        for idx, kid in enumerate(pending):
            card = cards.get(kid, {})
            print('  %3d  %-22s %-12s %s' % (idx + 1, kid, card.get('module', ''), card_title(card)))
        total += len(pending)
    print('-' * 60)
    print('五科未重写合计 %d 课。挑课后：python -X utf8 tools/p3_pack.py --pack <kid>' % total)
    return 0


def _load_manifest_modules(path):
    if not os.path.isfile(path):
        return []
    text = open(path, encoding='utf-8').read()
    m = re.search(r'=\s*(\{.*\});', text, re.DOTALL)
    if not m:
        return []
    return json.loads(m.group(1)).get('modules', [])


def find_legacy_module(kid, subject):
    if subject == 'english':
        path = os.path.join(ROOT, 'js', 'data', 'teachingGuides.js')
        if os.path.isfile(path):
            with open(path, encoding='utf-8') as f:
                if kid in f.read():
                    return path
        return None
    # 按模块清单的 knowledge_ids 定位（权威源）。裸子串匹配会误中其他模块的
    # 跨学科引用 ID 表与 question_exposures 等交叉引用结构。
    # 增量模块优先于基线模块（装配顺序靠后覆盖靠前）。
    for manifest in ('scienceModuleManifest.js', 'scienceBaseModuleManifest.js'):
        for mod in _load_manifest_modules(os.path.join(ROOT, 'js', 'data', manifest)):
            if kid in mod.get('knowledge_ids', []):
                return os.path.join(ROOT, mod['path'])
    return None


def pack_physics_tiaotiao_extras(kid, out):
    if not os.path.isfile(PHY_MAP_PATH):
        return ''
    with open(PHY_MAP_PATH, encoding='utf-8') as f:
        phy_map = json.load(f).get('entries', {})
    entry = phy_map.get(kid)
    if not entry:
        return ''

    # 1. 写入可直接粘贴进对应最贴合小节 sections[k].figures 的配图/交互模型 JSON 片段
    rec_fig = entry.get('recommended_figure')
    target_sec = entry.get('target_section')
    sec_hint = 'sections[%d].figures' % target_sec if target_sec is not None else '最贴合小节的 figures'
    visual_mode = entry.get('visual_mode') or ('interactive' if entry.get('interactive_model') else 'static')
    if rec_fig:
        fig_snippet_path = os.path.join(out, 'figure_snippets.json')
        with open(fig_snippet_path, 'w', encoding='utf-8', newline='\n') as f:
            json.dump([rec_fig], f, ensure_ascii=False, indent=2)

    # 2. 写入外部物理参考素材简报（优先读取外部参考目录正文，缺失时回退到映射摘要）
    im = entry.get('interactive_model') or {}
    lines = [
        '# %s 物理写课参考素材（%s）' % (kid, entry.get('name', '')),
        '',
        '- 配图策略：`%s`（按知识点最贴合的小节末尾放置，建议位置：`%s`）' % (visual_mode, sec_hint),
        '- 预置静态教学 SVG：`%s`' % (entry.get('figure_asset') or '无（动态交互课或纯推导课不挂静态模板图）'),
        '- 匹配交互模型：`%s` (variant=`%s`)' % (im.get('model') or '无', im.get('variant') or '无'),
        '- 用法：' + (
            '已生成 `figure_snippets.json`，请按知识点最贴合的小节末尾放置（建议 `%s`），不要强塞进 `sections[0].figures`。' % sec_hint
            if rec_fig else
            '本课属纯概念/公式推导课，按 196 课全量方案不强配图（各小节 `figures` 留空即可）。'
        ),
        '',
        '> 写作合规提示：外部素材中若出现口语化词（如「秒杀/秒判/排雷/大招/套路/口诀/显然/易知」），写作时必须依据 `docs23.md` 第三节改写为完整条件与逐步因果推导。',
        '',
        '## 一、跨章节概念梳理（concepts）',
        '',
    ]
    for c in entry.get('concepts', []):
        slug = c.get('slug', '')
        lines.append('### concepts/%s.md — %s (score=%s)' % (slug, c.get('title', ''), c.get('score', '')))
        cpath = os.path.join(TIAOTIAO_REF_DIR, 'concepts', slug + '.md') if TIAOTIAO_REF_DIR else ''
        if cpath and os.path.isfile(cpath):
            raw = open(cpath, encoding='utf-8').read()
            # 截取前 2800 字以控制上下文大小，同时保留完整推理骨架
            if len(raw) > 2800:
                raw = raw[:2800] + '\n\n...（完整原文见外部 concepts/%s.md）' % slug
            lines.append('')
            lines.append(raw.strip())
        else:
            lines.append('')
            lines.append(c.get('summary', ''))
        lines.append('')

    lines.append('## 二、同步讲义卡片与易错提示（lessons）')
    lines.append('')
    for l in entry.get('lessons', []):
        lid = l.get('lesson_id', '')
        lines.append('### lessons/%s.md — %s (score=%s)' % (lid, l.get('title', ''), l.get('score', '')))
        for kc in l.get('cards_preview', []):
            lines.append('- **[%s] %s**：%s' % (kc.get('type', ''), kc.get('title', ''), kc.get('excerpt', '')))
        caps = l.get('img_captions', [])
        if caps:
            lines.append('- 配图文字描述参考：')
            for cap in caps:
                lines.append('  - %s' % cap)
        lines.append('')

    ref_path = os.path.join(out, 'tiaotiao_reference.md')
    with open(ref_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(lines) + '\n')

    if rec_fig:
        snippet_desc = (
            '   - `figure_snippets.json`：已配好的精准静态图或 21 大动态交互模型 `coords`，'
            '请按知识点最贴合的小节末尾放置（建议 `%s`），切勿强塞首节。' % sec_hint
        )
    else:
        snippet_desc = '   - 本课按全量方案不强配图，无 `figure_snippets.json`。'

    return (
        '7. 物理专项增强素材（已自动附带）：\n'
        '   - `tiaotiao_reference.md`：匹配到的外部物理概念文章、讲义方法卡、易错卡与配图文字描述。\n'
        '%s\n'
        % snippet_desc
    )


def pack_one(kid, unified, cards_cache, force=False):
    subject = subject_of(kid)
    if not subject:
        print('❌ 无法识别学科：%s' % kid)
        return 1
    if kid in unified.get('lessons', {}):
        if not force:
            print('⚠️ %s 已是重写新课（content/lessons 有源），无需打包；改写请加 --force 或直接编辑源 JSON。' % kid)
            return 1
        print('⚠️ %s 已是重写新课，--force 改写模式：直接编辑 content/lessons/%s/%s.json，输入包仅供基线锚点对照。' % (kid, subject, kid))
    if subject not in cards_cache:
        cards_cache[subject] = load_subject_data(subject)
    cards, questions = cards_cache[subject]
    card = cards.get(kid)
    if not card:
        print('❌ 基线中无此知识卡：%s' % kid)
        return 1
    out = os.path.join(TMP_DIR, kid)
    os.makedirs(out, exist_ok=True)

    # 英语打包用课程摘要保留旧锚点，同时带上原知识卡的考法、易错点和承接去向。
    import exam_methods as em
    if '_exam_catalog' not in cards_cache:
        catalog, owners, merged = em.load_catalog(em.ROOT)
        rows, reverse = em.index_rows(em.ROOT, owners, merged)
        cards_cache['_exam_catalog'] = (catalog, merged, rows, reverse)
    catalog, merged, rows, reverse = cards_cache['_exam_catalog']
    main_kid = em.resolve(kid, merged)
    card = dict(card)
    for key in ('examHow', 'examTraps'):
        if catalog.get(kid, {}).get(key):
            card[key] = catalog[kid][key]
    method_pack = {
        '主课': main_kid, '本课考法': rows.get(main_kid, []),
        '其他课关联': reverse.get(main_kid, []),
        '并入保留点': {k: v.get('preserved_points', '') for k, v in merged.items()
                     if em.resolve(k, merged) == main_kid},
        '未登记说明': '尚未拆解不代表缺课。逐问核对原卡、示范、试卷及实际曝光。',
    }
    with open(os.path.join(out, 'exam_methods.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(method_pack, f, ensure_ascii=False, indent=2)
    with open(os.path.join(out, 'card.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(card, f, ensure_ascii=False, indent=2)
    kid_questions = [q for q in questions if isinstance(q, dict) and q.get('knowledge_id') == kid]
    with open(os.path.join(out, 'questions.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(kid_questions, f, ensure_ascii=False, indent=2)

    legacy = find_legacy_module(kid, subject)
    if legacy:
        shutil.copyfile(legacy, os.path.join(out, 'legacy_module.js'))

    exemplar_id = EXEMPLARS[subject]
    exemplar_path = os.path.join(LESSONS_DIR, subject, exemplar_id + '.json')
    if os.path.isfile(exemplar_path):
        shutil.copyfile(exemplar_path, os.path.join(out, 'exemplar.json'))
    shutil.copyfile(os.path.join(ROOT, 'docs', '23-课程语言与推导规范手册.md'),
                    os.path.join(out, 'docs23.md'))
    shutil.copyfile(os.path.join(ROOT, 'docs', '26-写题与好题审定规范.md'),
                    os.path.join(out, 'docs26.md'))

    extra_note = ''
    if subject == 'physics':
        extra_note = pack_physics_tiaotiao_extras(kid, out)

    readme = """# P3 单课输入包：%s（%s）

编写 SOP、红线与交付门禁的唯一权威源是技能卡
`.agents/skills/p3-lesson-authoring/SKILL.md`；写作规则见包内 docs23.md，
写题规则（必做 questions[] 与重测 retest[]）见包内 docs26.md。本 README 只列包内容。

先按 docs/34 核对 exam_methods.json 的本课考法、反向关联和并入保留点。更新仓库台账，勿改包内副本。

## 包内容

1. card.json — 源知识卡（what/why/rules/conditions/formula/pitfalls/prereq）。
2. questions.json — 基线题（锚点：题目 ID、题干、选项、顺序不可改）。
3. legacy_module.js — 旧 guide 所在模块，只作参考素材（可能缺失）。
4. exemplar.json — 同科已验收 P1 样板课，对照结构与讲法。
5. docs23.md — 课程写作规范 v3.1（五段式/八条规则/禁用词/JSON 字段）。
6. docs26.md — 写题与好题审定规范（三级准则/负面清单/设问梯度/评分规范）。
%s
## 输出位置

content/lessons/%s/%s.json（唯一写入位置；meta.human_reviewed 保持 false）。
""" % (kid, subject, extra_note, subject, kid)
    with open(os.path.join(out, 'PACK_README.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(readme)

    print('✅ 输入包 → %s' % os.path.relpath(out, ROOT))
    print('   知识卡 %s | 基线题 %d 道 | 旧模块 %s | 样板课 %s' % (
        card_title(card), len(kid_questions),
        os.path.basename(legacy) if legacy else '未找到', exemplar_id))
    return 0


def cmd_pack(args):
    unified = load_unified()
    return pack_one(args.pack, unified, {}, force=args.force)


def cmd_pack_next(args):
    sid = args.subject or 'physics'
    unified = load_unified()
    done = rewritten_ids()
    order = unified.get('curriculum', {}).get(sid, {}).get('order', [])
    pending = [kid for kid in order if kid not in done]
    targets = pending[:max(1, args.pack_next)]
    if not targets:
        print('🎉 %s 已无待重写课程！' % sid)
        return 0
    cache = {}
    rc = 0
    for kid in targets:
        if pack_one(kid, unified, cache) != 0:
            rc = 1
    print('已批量打包 %s 接下来 %d 课 → tmp/p3_pack/' % (sid, len(targets)))
    return rc


def cmd_buffer(args):
    unified = load_unified()
    days = max(1.0, float(args.days or 5.0))
    summaries, gaps, stale_note = compute_rolling_buffer(unified, days=days, subject_filter=args.subject)
    print('== 六科 %.1f 天 v2/v4 滚动缓冲池体检（全六科均核验全标杆例题） ==' % days)
    if stale_note:
        print('⚠️ 提示：%s' % stale_note)
    print('%-6s  %6s  %8s  %12s  %6s  %10s  %8s' % ('学科', '已学', '目标窗口', '连续达标存粮', '含v4', '可撑天数', '窗口缺口'))
    print('-' * 74)
    for s in summaries:
        flag = '✅ 充足' if s['gap_in_window'] == 0 else ('🚨 告急' if s['runway_days'] < 2.0 else '📝 待补')
        print('%-6s  %4d节  前%3d节     %4d节      %3d节     %4.1f天    缺%2d节 %s' % (
            SUBJECT_CN[s['subject']], s['learned'], s['window_count'],
            s['contiguous_v2'], s.get('v4_total', 0), s['runway_days'], s['gap_in_window'], flag))
    print('-' * 74)
    if not gaps:
        print('🎉 当前 %.1f 天滚动窗口内全部课程均已达 v2 标杆标准，无需补课！' % days)
        return 0
    print('按紧迫度排序的待处理清单（共 %d 节；建议单次写课会话精修前 3～5 节）：' % len(gaps))
    for i, g in enumerate(gaps, 1):
        print('  %2d. [预计 +%.1f天 | %s第%d顺位] %-18s %-20s → %s' % (
            i, g['eta_days'], SUBJECT_CN[g['subject']], g['offset'],
            g['kid'], g['title'][:18], g['action_cn']))
    print('\n一键打包前 N 节最急课程输入包：python -X utf8 tools/p3_pack.py --pack-buffer 4')
    return 0


def cmd_pack_buffer(args):
    unified = load_unified()
    days = max(1.0, float(args.days or 5.0))
    _, gaps, stale_note = compute_rolling_buffer(unified, days=days, subject_filter=args.subject)
    if stale_note:
        print('⚠️ 提示：%s' % stale_note)
    actionable = [g for g in gaps if g['action'] in ('NEW_V2', 'UPGRADE_EXAMPLES', 'UPGRADE_V2')]
    if not actionable:
        print('🎉 当前 %.1f 天滚动缓冲池内无可直接打包的待写/待升课程！' % days)
        return 0
    limit = max(1, int(args.pack_buffer))
    picked = actionable[:limit]
    cache = {}
    rc = 0
    for g in picked:
        is_upgrade = g['action'] in ('UPGRADE_V2', 'UPGRADE_EXAMPLES')
        print('\n[%s] %s (%s) — %s' % (g['action'], g['kid'], g['title'], g['action_cn']))
        if pack_one(g['kid'], unified, cache, force=is_upgrade) != 0:
            rc = 1
    print('\n已按紧迫度打包 %d 节课输入包 → tmp/p3_pack/（完成后请全部标明 "practice_version": "v4" 并跑门禁）' % len(picked))
    return rc


def main():
    parser = argparse.ArgumentParser(description='P3 写课输入包与 4~5 天 v2 滚动缓冲池工具（只读业务文件，输出到 tmp/）')
    parser.add_argument('--buffer', action='store_true', help='巡检六科前方 4~5 天滚动窗口内的 v2 课程存粮与紧迫度队列')
    parser.add_argument('--pack-buffer', type=int, help='按紧迫度自动打包最急的前 N 节待写/待升 v2 课程到 tmp/p3_pack/')
    parser.add_argument('--days', type=float, default=5.0, help='配合 --buffer / --pack-buffer 指定滚动缓冲天数（默认 5.0 天）')
    parser.add_argument('--list', action='store_true', help='按统一课程顺序列出未重写旧课')
    parser.add_argument('--subject', choices=SUBJECTS, help='配合 --buffer / --pack-buffer / --list / --pack-next 过滤学科')
    parser.add_argument('--pack', help='打包指定 knowledge_id 的单课输入包到 tmp/p3_pack/')
    parser.add_argument('--force', action='store_true', help='允许打包已重写课程（改写/升 v2 场景：源 JSON 仍在 content/lessons/ 直接编辑）')
    parser.add_argument('--pack-next', type=int, help='按顺序打包接下来 N 节未重写课程到 tmp/p3_pack/（缺省 --subject 时为 physics）')
    args = parser.parse_args()
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    if args.buffer:
        return cmd_buffer(args)
    if args.pack_buffer is not None:
        return cmd_pack_buffer(args)
    if args.list:
        return cmd_list(args)
    if args.pack:
        return cmd_pack(args)
    if args.pack_next:
        return cmd_pack_next(args)
    parser.error('需要 --buffer、--pack-buffer <N>、--list、--pack <kid> 或 --pack-next <N>')


if __name__ == '__main__':
    sys.exit(main())
