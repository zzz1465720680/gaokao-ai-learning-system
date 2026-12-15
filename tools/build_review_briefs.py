#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_review_briefs.py — 校验并编译靶向复习讲义数据层 js/data/reviewBriefs.js（review-briefs-v3）。

权威源：content/review_briefs/<KID>.json
生成物：js/data/reviewBriefs.js（挂 window.REVIEW_BRIEFS）

依据：
  - docs/26-写题与好题审定规范.md §1.5（review-briefs-v3 极简三段式分级复习规范）
  - docs/23-课程语言与推导规范手册.md（禁用词与 KaTeX 排版红线）

用法（仓库根目录，Windows 加 -X utf8）：
  python -X utf8 tools/build_review_briefs.py          # 校验并构建
  python -X utf8 tools/build_review_briefs.py --check  # 仅校验不写文件
"""

import argparse
import datetime
import json
import re
import sys
from pathlib import Path

import check_lessons

ROOT = check_lessons.ROOT
BRIEFS_DIR = ROOT / 'content' / 'review_briefs'
LESSONS_DIR = ROOT / 'content' / 'lessons'
OUTPUT_PATH = ROOT / 'js' / 'data' / 'reviewBriefs.js'
VERSION = 'review-briefs-v3'

ALLOWED_SUBJECTS = {'english', 'math', 'physics', 'chemistry', 'biology', 'chinese'}
ALLOWED_LEVELS = {'mastery_gap', 'mixed', 'slip_or_omission'}
ALLOWED_DIAG_KINDS = {'gap', 'omission', 'slip', 'doubt'}
ROUND_ALLOWED_KEYS = frozenset((
    'target_round', 'created_at', 'level', 'headline', 'lead',
    'diagnosis', 'reminders', 'figures', 'sections',
    'wrong_walkthroughs', 'doubts_addressed', 'source_wrongs',
))
DEPRECATED_ROUND_KEYS = {
    'prerequisite_bridge': '已废除（review-briefs-v3 取消穿插速补卡；必要背景请自然融入对应小节或正课）',
    'recall_prompts': '已废除（review-briefs-v3 取消前置闪回卡）',
    'checklist': '已废除（review-briefs-v3 取消独立做题前自检卡；纯失误/遗漏轮次请改用 reminders[]）',
}
SECTION_ALLOWED_KEYS = frozenset(('title', 'body', 'comparison', 'figures'))
WALKTHROUGH_ALLOWED_KEYS = frozenset(('question_id', 'last_mistake', 'key_move', 'takeaway'))
DATE_RE = re.compile(r'^\d{4}-\d{2}-\d{2}$')
BARE_STAR_RE = re.compile(r'\*\*[^*]+\*\*')
SHORT_BOLD_PAIR_RE = re.compile(r'\*\*([^*\r\n]+)\*\*')
# 核对凭据只留在备课源。仅拦截可识别的内部标记，不按括号或普通的“第（2）问”删文。
PREP_TRACE_RE = re.compile(
    r'doubt-[a-zA-Z0-9_-]+|(?:MATH|PHY|CHEM|BIO|GRAM|CHI)(?:-[A-Z]+)*-\d{4}'
    r'|(?<![A-Za-z0-9_])P\d{2,3}(?![A-Za-z0-9_])'
    r'|Gemini|review_brief|zh_chunks|capture_path|server[/\\]data[/\\]'
    r'|截图(?:批注|疑惑|圈注|手写)|(?:手写|框选)截图|手绘批注|我的批注[：:]'
    r'|(?:来自|看到).{0,18}(?:截图|归因|留言|批注)|已(?:纳入|编入|写入).{0,12}复习'
    r'|(?:旧题|原题|本轮|大题).{0,16}(?:升级为|退役|已替换)|冷却重启策略|底层单调锁定'
    r'|请结合截图和我在图中|请帮我讲清楚这一步的推导理由和适用条件'
)

ALL_FORBIDDEN = (
    check_lessons.FORBIDDEN_SYSTEM_WORDS
    + check_lessons.FORBIDDEN_MARKETING_WORDS
    + check_lessons.FORBIDDEN_EMPTY_ADVERBS
)


def _strip_math_and_code(text: str, strip_bold: bool = False) -> str:
    s = re.sub(r'\$\$[\s\S]*?\$\$', ' ', text)
    s = re.sub(r'(?<!\\)\$[^$\n]+?\$', ' ', s)
    s = re.sub(r'`[^`]+`', ' ', s)
    if strip_bold:
        s = SHORT_BOLD_PAIR_RE.sub(r'\1', s)
    return s


def _check_short_bold(text: str, label: str, errors: list):
    """允许受控单行短强调 **关键词**（<=45 字，与 docs/23 正课 sections[].body 口径一致）。"""
    scrubbed = re.sub(r'\$\$[\s\S]*?\$\$', '公式', text)
    scrubbed = re.sub(r'(?<!\\)\$[^$\n]+?\$', '公式', scrubbed)
    scrubbed = re.sub(r'`[^`]+`', '代码', scrubbed)
    matches = list(SHORT_BOLD_PAIR_RE.finditer(scrubbed))
    for m in matches:
        inner = m.group(1).strip()
        if not inner:
            errors.append(f'{label}: 禁止空加粗 ****')
        elif len(inner) > 45:
            errors.append(f'{label}: 单处 **加粗** 须控制在 45 字以内（当前 {len(inner)} 字），禁整段加粗')
    leftover = SHORT_BOLD_PAIR_RE.sub('', scrubbed)
    if '**' in leftover:
        errors.append(f'{label}: 存在未闭合或跨行的 ** 加粗标记')


def _infer_subject_from_label(label: str) -> str:
    head = str(label or '').upper()
    if 'CHEM-' in head:
        return 'chemistry'
    if 'BIO-' in head:
        return 'biology'
    if 'PHY-' in head:
        return 'physics'
    if 'MATH-' in head:
        return 'math'
    if 'GRAM-' in head or 'ENG-' in head or 'READ-' in head:
        return 'english'
    if 'CHI-' in head:
        return 'chinese'
    return ''


def _check_prose(text: str, label: str, errors: list, spans: list, allow_short_bold: bool = False,
                 subject: str = '', *, classroom: bool = True):
    if not isinstance(text, str) or not text.strip():
        errors.append(f'{label}: 不能为空字符串')
        return
    if classroom:
        trace = PREP_TRACE_RE.search(text)
        if trace:
            errors.append(f'{label}: 课堂文字含备课痕迹「{trace.group()}」，请把出处留在 diagnosis，正文只写问题与解法')
    if allow_short_bold:
        _check_short_bold(text, label, errors)
    elif BARE_STAR_RE.search(text) or '**' in _strip_math_and_code(text):
        errors.append(f'{label}: 该字段禁止使用 Markdown **加粗** 语法（仅正文 body / 解答字段支持短强调）')
    if check_lessons.BRACKET_TAG_RE.search(text):
        errors.append(f'{label}: 禁止出现方括号标签【...】')
    if check_lessons.EMOJI_RE.search(text):
        errors.append(f'{label}: 禁止出现 Emoji 符号')
    _, extracted = check_lessons.extract_math_spans(text, label, errors)
    spans.extend(extracted)
    subj = subject or _infer_subject_from_label(label)
    check_lessons.check_math_formatting(subj, text, extracted, label, errors, is_verbatim=False)
    plain = _strip_math_and_code(text, strip_bold=allow_short_bold)
    for w in ALL_FORBIDDEN:
        if w in plain:
            errors.append(f'{label}: 命中禁用词「{w}」')
    m_latex = check_lessons.BARE_LATEX_RE.search(plain)
    if m_latex:
        errors.append(f'{label}: 数学公式外出现裸露 LaTeX 命令 {m_latex.group(0)}')
    m_chem = check_lessons.BARE_CHEM_RE.search(plain)
    if m_chem:
        errors.append(f'{label}: 出现裸露化学式 {m_chem.group(0)}（请用 $\\mathrm{{...}}$ 包裹）')


def _check_figures(figs, label: str, errors: list, spans: list):
    if not isinstance(figs, list) or not figs:
        errors.append(f'{label}: 如提供 figures 则必须为非空数组（无配图时请省略该字段）')
        return
    for idx, fig in enumerate(figs):
        flabel = f'{label}[{idx}]'
        if not isinstance(fig, dict):
            errors.append(f'{flabel}: 必须为对象')
            continue
        extra = sorted(set(fig.keys()) - check_lessons.FIGURE_ALLOWED_KEYS)
        if extra:
            errors.append(f'{flabel}: 含未定义字段 {extra}')
        has_visual = any(fig.get(k) for k in ('asset', 'svg', 'coords'))
        if not has_visual:
            errors.append(f'{flabel}: 必须提供 asset / svg / coords 之一')
        asset = fig.get('asset')
        if asset is not None:
            if not isinstance(asset, str) or not asset.strip():
                errors.append(f'{flabel}.asset: 必须为非空路径字符串')
            else:
                ap = ROOT / asset.strip().lstrip('/')
                if not ap.is_file() or ap.stat().st_size == 0:
                    errors.append(f'{flabel}.asset: 配图文件不存在或为空 {asset!r}')
        if fig.get('title') is not None:
            _check_prose(fig.get('title'), f'{flabel}.title', errors, spans, allow_short_bold=False)
        if fig.get('caption') is not None:
            _check_prose(fig.get('caption'), f'{flabel}.caption', errors, spans, allow_short_bold=True)
        src = fig.get('source')
        if not isinstance(src, str) or not src.strip():
            errors.append(f'{flabel}.source: 必须标明配图来源（如“本系统自绘 SVG 教学图”）')


def validate_brief_file(path: Path, errors: list, spans: list):
    rel = str(path.relative_to(ROOT)).replace('\\', '/')
    try:
        data = json.loads(path.read_text(encoding='utf-8'))
    except Exception as exc:
        errors.append(f'{rel}: JSON 解析失败: {exc}')
        return None
    if not isinstance(data, dict):
        errors.append(f'{rel}: 顶层必须是 JSON 对象')
        return None

    kid = data.get('id')
    subj = data.get('subject')
    if not isinstance(kid, str) or not kid.strip():
        errors.append(f'{rel}: 缺少合法 id')
        return None
    if kid != path.stem:
        errors.append(f'{rel}: 文件名 {path.stem} 与 id {kid} 不一致')
    if subj not in ALLOWED_SUBJECTS:
        errors.append(f'{rel}: 非法 subject={subj!r}')
        return None
    lesson_path = LESSONS_DIR / subj / f'{kid}.json'
    if not lesson_path.is_file():
        errors.append(f'{rel}: 找不到对应 v3.1 课程源 {lesson_path.relative_to(ROOT)}')

    rounds = data.get('rounds')
    if not isinstance(rounds, dict) or not rounds:
        errors.append(f'{rel}: rounds 必须为非空对象（键为目标轮次号如 "3" / "4"）')
        return None

    clean_rounds = {}
    for rk, rv in sorted(rounds.items(), key=lambda kv: int(kv[0]) if str(kv[0]).isdigit() else 0):
        rlabel = f'{rel}#rounds[{rk}]'
        if not str(rk).isdigit() or int(rk) < 2:
            errors.append(f'{rlabel}: 轮次键必须为 >=2 的整数字符串')
            continue
        if not isinstance(rv, dict):
            errors.append(f'{rlabel}: 轮次内容必须为对象')
            continue
        for dep_key, dep_msg in DEPRECATED_ROUND_KEYS.items():
            if dep_key in rv:
                errors.append(f'{rlabel}.{dep_key}: {dep_msg}')
        extra_rkeys = sorted(set(rv.keys()) - ROUND_ALLOWED_KEYS - set(DEPRECATED_ROUND_KEYS.keys()))
        if extra_rkeys:
            errors.append(f'{rlabel}: 含未定义轮次字段 {extra_rkeys}')
        t_round = rv.get('target_round')
        if t_round != int(rk):
            errors.append(f'{rlabel}: target_round({t_round!r}) 必须等于键 {int(rk)}')
        level = rv.get('level')
        if level not in ALLOWED_LEVELS:
            errors.append(f'{rlabel}: level 必须是 {sorted(ALLOWED_LEVELS)} 之一，当前 {level!r}')
        created = str(rv.get('created_at') or '')
        if not DATE_RE.match(created):
            errors.append(f'{rlabel}: created_at 必须为 YYYY-MM-DD，当前 {created!r}')

        headline = rv.get('headline')
        _check_prose(headline, f'{rlabel}.headline', errors, spans)
        if isinstance(headline, str) and check_lessons.BAD_SECTION_TITLE_PREFIX_RE.match(headline.strip()):
            errors.append(f'{rlabel}.headline: 不应自带「一、/1.」等前缀编号')
        _check_prose(rv.get('lead'), f'{rlabel}.lead', errors, spans)

        diag = rv.get('diagnosis')
        if not isinstance(diag, list) or not diag:
            errors.append(f'{rlabel}.diagnosis: 必须为非空数组')
        else:
            for i, d in enumerate(diag):
                dlabel = f'{rlabel}.diagnosis[{i}]'
                if not isinstance(d, dict):
                    errors.append(f'{dlabel}: 必须为对象')
                    continue
                if d.get('kind') not in ALLOWED_DIAG_KINDS:
                    errors.append(f'{dlabel}.kind: 必须是 {sorted(ALLOWED_DIAG_KINDS)} 之一')
                _check_prose(d.get('point'), f'{dlabel}.point', errors, spans, classroom=False)
                _check_prose(d.get('evidence'), f'{dlabel}.evidence', errors, spans, classroom=False)

        if rv.get('reminders') is not None:
            rems = rv.get('reminders')
            if not isinstance(rems, list) or not (1 <= len(rems) <= 3):
                errors.append(f'{rlabel}.reminders: 如提供则必须为 1~3 条非空字符串数组')
            else:
                for i, item in enumerate(rems):
                    _check_prose(item, f'{rlabel}.reminders[{i}]', errors, spans, allow_short_bold=True)

        if rv.get('figures') is not None:
            _check_figures(rv.get('figures'), f'{rlabel}.figures', errors, spans)

        secs = rv.get('sections')
        if level == 'slip_or_omission':
            if secs is not None and (not isinstance(secs, list) or len(secs) > 0):
                errors.append(
                    f'{rlabel}.sections: level="slip_or_omission" 禁止提供长篇 sections 重讲'
                    '（纯失误/遗漏轮次应跳过长重讲，改用 reminders[] + wrong_walkthroughs[]）'
                )
        elif level in ('mastery_gap', 'mixed'):
            if not isinstance(secs, list) or not (1 <= len(secs) <= 3):
                errors.append(f'{rlabel}.sections: level={level!r} 轮次必须包含 1~3 个重写正文小节')
            else:
                for i, sec in enumerate(secs):
                    slabel = f'{rlabel}.sections[{i}]'
                    if not isinstance(sec, dict):
                        errors.append(f'{slabel}: 必须为对象')
                        continue
                    extra_s = sorted(set(sec.keys()) - SECTION_ALLOWED_KEYS)
                    if extra_s:
                        errors.append(f'{slabel}: 含未定义小节字段 {extra_s}')
                    stitle = sec.get('title')
                    _check_prose(stitle, f'{slabel}.title', errors, spans)
                    if isinstance(stitle, str) and check_lessons.BAD_SECTION_TITLE_PREFIX_RE.match(stitle.strip()):
                        errors.append(f'{slabel}.title: 不应自带「一、/1.」等前缀编号')
                    _check_prose(sec.get('body'), f'{slabel}.body', errors, spans, allow_short_bold=True)
                    if sec.get('figures') is not None:
                        _check_figures(sec.get('figures'), f'{slabel}.figures', errors, spans)
                    if sec.get('comparison') is not None:
                        comp = sec.get('comparison')
                        if not isinstance(comp, list) or not comp:
                            errors.append(f'{slabel}.comparison: 如提供则必须为非空数组')
                        else:
                            for j, crow in enumerate(comp):
                                clabel = f'{slabel}.comparison[{j}]'
                                if not isinstance(crow, dict):
                                    errors.append(f'{clabel}: 必须为对象')
                                    continue
                                _check_prose(crow.get('case'), f'{clabel}.case', errors, spans)
                                _check_prose(crow.get('judgment'), f'{clabel}.judgment', errors, spans, allow_short_bold=True)

        if rv.get('wrong_walkthroughs') is not None:
            wts = rv.get('wrong_walkthroughs')
            if not isinstance(wts, list) or not wts:
                errors.append(f'{rlabel}.wrong_walkthroughs: 如提供则必须为非空数组')
            else:
                seen_wt_qids = set()
                for i, wt in enumerate(wts):
                    wlabel = f'{rlabel}.wrong_walkthroughs[{i}]'
                    if not isinstance(wt, dict):
                        errors.append(f'{wlabel}: 必须为对象')
                        continue
                    extra_w = sorted(set(wt.keys()) - WALKTHROUGH_ALLOWED_KEYS)
                    if extra_w:
                        errors.append(f'{wlabel}: 含未定义字段 {extra_w}')
                    wt_qid = wt.get('question_id')
                    if not isinstance(wt_qid, str) or not wt_qid.strip():
                        errors.append(f'{wlabel}.question_id: 必须为非空字符串')
                    else:
                        wt_qid_norm = wt_qid.strip()
                        if wt_qid_norm in seen_wt_qids:
                            errors.append(f'{wlabel}.question_id: 同轮次中存在重复的 question_id {wt_qid_norm!r}')
                        seen_wt_qids.add(wt_qid_norm)
                    _check_prose(wt.get('last_mistake'), f'{wlabel}.last_mistake', errors, spans, allow_short_bold=True)
                    _check_prose(wt.get('key_move'), f'{wlabel}.key_move', errors, spans, allow_short_bold=True)
                    if wt.get('takeaway') is not None:
                        _check_prose(wt.get('takeaway'), f'{wlabel}.takeaway', errors, spans, allow_short_bold=True)

        doubts = rv.get('doubts_addressed')
        if doubts is not None:
            if not isinstance(doubts, list):
                errors.append(f'{rlabel}.doubts_addressed: 必须为数组')
            else:
                for i, db in enumerate(doubts):
                    dblabel = f'{rlabel}.doubts_addressed[{i}]'
                    if not isinstance(db, dict):
                        errors.append(f'{dblabel}: 必须为对象')
                        continue
                    _check_prose(db.get('question'), f'{dblabel}.question', errors, spans)
                    _check_prose(db.get('answer'), f'{dblabel}.answer', errors, spans, allow_short_bold=True)
                    if db.get('figures') is not None:
                        _check_figures(db.get('figures'), f'{dblabel}.figures', errors, spans)

        source_wrongs = rv.get('source_wrongs')
        if source_wrongs is not None:
            if not isinstance(source_wrongs, list) or not all(isinstance(x, str) and x.strip() for x in source_wrongs):
                errors.append(f'{rlabel}.source_wrongs: 如提供则必须为非空题目 ID 字符串数组')

        # 原始错因与逐条证据仍必填、仍校验，不随离线课堂发布。
        clean_rounds[str(rk)] = {k: v for k, v in rv.items() if k != 'diagnosis'}

    return {
        'id': kid,
        'subject': subj,
        'rounds': clean_rounds,
    }


def main(argv=None):
    ap = argparse.ArgumentParser(description='校验并编译靶向复习讲义数据层 js/data/reviewBriefs.js')
    ap.add_argument('--check', action='store_true', help='仅校验不输出 js/data/reviewBriefs.js')
    args = ap.parse_args(argv)

    errors = []
    spans = []
    by_lesson = {}

    files = sorted(BRIEFS_DIR.glob('*.json')) if BRIEFS_DIR.is_dir() else []
    for path in files:
        entry = validate_brief_file(path, errors, spans)
        if entry:
            by_lesson[entry['id']] = entry

    if spans:
        katex_errs = check_lessons.verify_katex_spans(spans)
        errors.extend(katex_errs)

    if errors:
        print(f'[校验失败] 靶向复习讲义发现 {len(errors)} 处问题：', file=sys.stderr)
        for err in errors:
            print('  - ' + err, file=sys.stderr)
        return 1

    round_count = sum(len(v['rounds']) for v in by_lesson.values())
    print(f'[校验通过] {len(by_lesson)} 节课程 / {round_count} 轮靶向复习讲义 / {len(spans)} 处 KaTeX 公式全部通过。')
    if args.check:
        return 0

    payload = {
        'version': VERSION,
        'generated_at': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'by_lesson': by_lesson,
    }
    js = (
        '/* Auto-generated by tools/build_review_briefs.py from content/review_briefs/*.json. Do not edit manually. */\n'
        'window.REVIEW_BRIEFS = '
        + json.dumps(payload, ensure_ascii=False, indent=2)
        + ';\n'
    )
    OUTPUT_PATH.write_text(js, encoding='utf-8', newline='\n')
    print(f'[输出] {OUTPUT_PATH.relative_to(ROOT)}（{len(by_lesson)} 课 / {round_count} 轮，{len(js.encode("utf-8"))} 字节）')
    return 0


if __name__ == '__main__':
    sys.exit(main())
