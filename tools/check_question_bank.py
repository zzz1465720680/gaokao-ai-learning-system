#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
tools/check_question_bank.py

独立题库储备池（content/question_bank/）专用强校验工具（依据 docs/26、docs/28、docs/29）。
校验项：
1. 模式与字段规范（ID 唯一性、学科匹配、题型类型）
2. knowledge_id 与 secondary_ids 必须存在于对应学科核心大纲中，且满足「每个知识点至少 2 道题」核心不变量
3. 严禁 AI 原创题冒充真题：
   - origin=sourced 必须带可回溯的 raw_paper_id + source_question + source_kind + answer_source + verbatim
   - origin=sourced 的 ID 必须符合 GAOKAO-<SUBJ>-<YEAR>-<NN> 或 MOCK-<REGION>-<YEAR>-<NN>，与原卷年份/学科一致
   - source 字符串必须含年份、地区词（福建/全国）与「第N题」，且题号与 source_question 一致
   - verbatim=false 时必须挂非空 figures[]
   - origin=original 严禁带 raw_paper_id，ID 必须含 ORIG，source 必须含「原创」，tags 禁含「真题」
4. 选择题选项规范（无 A./B. 前缀、单选题与多选题答案合法、option_ids 一致）
5. 好题审定规范（docs/26）：thinking.breakthrough + pitfall、analysis>=2 步、quality_rating 四布尔齐全，
   解析禁现「显然/易知/不难看出/同理可得」跳步词与 .50 缩写小数
6. KaTeX 数学符号闭合性与配图命名规范（assets/figures/<subject>/<qid>-fig<N>.<ext>）
"""

import os
import sys
import glob
import json
import re
import argparse
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)
import check_lessons

QB_DIR = os.path.join(ROOT, 'content', 'question_bank')
RAW_INDEX = os.path.join(ROOT, 'content', 'raw_papers', 'index.json')

VALID_SUBJECTS = ['physics', 'chemistry', 'biology', 'math', 'english']
SUBJ_CODE = {'physics': 'PHY', 'chemistry': 'CHEM', 'biology': 'BIO', 'math': 'MATH', 'english': 'ENG'}
VALID_TYPES = {'mcq', 'multi_mcq', 'fill', 'experiment', 'calc', 'open', 'continuation', 'writing'}
VALID_SOURCE_KINDS = {'gaokao', 'quality_check', 'mock'}
VALID_ANSWER_SOURCES = {'official', 'unofficial', 'ai_solved'}
QUALITY_KEYS = {'essential_concept', 'think_more_calc_less', 'cross_module', 'anti_formulaic'}
FORBIDDEN_EMPTY_ADVERBS = ('显然', '易知', '不难看出', '由此可知', '众所周知', '显而易见', '不言而喻', '同理可得')
ABBREV_DECIMAL_RE = re.compile(r'(?:^|[^\d.])\.\d+')

# 默认强制开启溯源校验（保留 --require-provenance 命令行兼容）
REQUIRE_PROVENANCE = True
RAW_PAPERS = {}


def load_raw_papers():
    """读取原始试卷库索引中的 paper_id -> 元数据映射。"""
    if not os.path.exists(RAW_INDEX):
        return {}
    try:
        with open(RAW_INDEX, encoding='utf-8') as f:
            data = json.load(f)
        return {p.get('paper_id'): p for p in data.get('papers', []) if p.get('paper_id')}
    except Exception:
        return {}


def load_subject_kids_and_counts():
    """从基础数据层 + P3 统一课程加载五科合法 knowledge_id 集合及已有题数（用于校验每个知识点 >=2 题不变量）。"""
    kids_map = {}
    base_counts = Counter()

    for sid, rel_path in [
        ('math', 'js/data/math.js'),
        ('physics', 'js/data/physics.js'),
        ('chemistry', 'js/data/chemistry.js'),
        ('biology', 'js/data/biology.js'),
    ]:
        full_path = os.path.join(ROOT, rel_path)
        if not os.path.exists(full_path):
            continue
        text = open(full_path, encoding='utf-8').read()
        m = re.search(r'=\s*(\{.*\});', text, re.DOTALL)
        if m:
            data = json.loads(m.group(1))
            kids_map[sid] = {c['id'] for c in data.get('cards', [])}
            qs = data.get('questions', [])
            qs_iter = qs.values() if isinstance(qs, dict) else qs
            for q in qs_iter:
                if isinstance(q, dict) and q.get('knowledge_id'):
                    base_counts[q['knowledge_id']] += 1

    en_path = os.path.join(ROOT, 'js/data/courseContent.js')
    if os.path.exists(en_path):
        text = open(en_path, encoding='utf-8').read()
        m = re.search(r'COURSE_CONTENT\s*=\s*(\{.*\});', text, re.DOTALL)
        if m:
            data = json.loads(m.group(1))
            kids_map['english'] = {item['id'] for item in data.get('lessons', [])}
            qs = data.get('questions', [])
            qs_iter = qs.values() if isinstance(qs, dict) else qs
            for q in qs_iter:
                if isinstance(q, dict) and q.get('knowledge_id'):
                    base_counts[q['knowledge_id']] += 1

    for f in glob.glob(os.path.join(ROOT, 'content', 'lessons', '*', '*.json')):
        try:
            with open(f, encoding='utf-8') as fh:
                ldata = json.load(fh)
            kid = ldata.get('id')
            if kid:
                base_counts[kid] += len(ldata.get('questions') or []) + len(ldata.get('retest') or [])
        except Exception:
            pass

    return kids_map, base_counts


def check_katex_delimiters(text, qid, field_name, katex_spans=None):
    errors = []
    label = f'[{qid}] {field_name}'
    _, spans = check_lessons.extract_math_spans(text, label, errors)
    if katex_spans is not None:
        katex_spans.extend(spans)
    for expr, _, _ in spans:
        if check_lessons.MISSING_BS_CMD_RE.search(expr) or check_lessons.MISSING_BS_SIM_RE.search(expr):
            errors.append(
                f'{label}: 公式内存在漏写反斜杠的 LaTeX 命令（如 mathrm{{...}} 或 sim），请补全反斜杠: {expr[:60]!r}'
            )
    return errors, spans


def check_author_text_quality(text, qid, field_name, subject='', is_analysis=False, katex_spans=None):
    errors, spans = check_katex_delimiters(text, qid, field_name, katex_spans=katex_spans)
    for w in FORBIDDEN_EMPTY_ADVERBS:
        if w in text:
            errors.append(f'[{qid}] {field_name} 含禁用跳步空洞词 "{w}"（违反 docs/26 §1.3 逻辑严密无跳步红线）')
    if ABBREV_DECIMAL_RE.search(text):
        errors.append(f'[{qid}] {field_name} 含缩写小数（如 .50），应写完整为 0.50')
    if is_analysis:
        if '**' in text:
            errors.append(f'[{qid}] {field_name} 含裸露的 Markdown 星号 **（analysis 解析请用纯文本与公式，勿塞入 **）')
        check_lessons.check_math_formatting(
            subject,
            text,
            spans,
            f'[{qid}] {field_name}',
            errors,
            is_verbatim=False,
            check_mcq_lines=True,
        )
    return errors


def validate_question(q, sid, valid_kids, seen_ids, seen_stems, katex_spans=None):
    errs = []
    qid = q.get('id')
    if not qid or not isinstance(qid, str):
        return [f'缺少合法题目 id 或 id 非字符串: {q}']

    if qid in seen_ids:
        errs.append(f'[{qid}] 题目 ID 重复，已被定义在 {seen_ids[qid]}')

    q_subj = q.get('subject')
    if q_subj != sid:
        errs.append(f'[{qid}] subject 字段为 {q_subj}，但存放在 {sid} 目录')

    kid = q.get('knowledge_id')
    if not kid:
        errs.append(f'[{qid}] 缺少主考点 knowledge_id')
    elif valid_kids and kid not in valid_kids:
        errs.append(f'[{qid}] knowledge_id {kid} 不在 {sid} 的合法知识点列表中')

    for s_kid in q.get('secondary_ids', []):
        if valid_kids and s_kid not in valid_kids:
            errs.append(f'[{qid}] secondary_id {s_kid} 不在 {sid} 的合法知识点列表中')

    q_type = q.get('type')
    if q_type not in VALID_TYPES:
        errs.append(f'[{qid}] 未知题型 type={q_type} (允许: {VALID_TYPES})')

    stem = q.get('stem', '')
    if not stem or not isinstance(stem, str):
        errs.append(f'[{qid}] 题干 stem 为空或非字符串')
    else:
        k_errs, _ = check_katex_delimiters(stem, qid, 'stem', katex_spans=katex_spans)
        errs.extend(k_errs)
        stem_key = re.sub(r'\s+', '', stem)[:40]
        seen_stems[stem_key] = qid

    if q_type in ('mcq', 'multi_mcq'):
        opts = q.get('options')
        if not isinstance(opts, list) or len(opts) < 2:
            errs.append(f'[{qid}] 选择题选项 options 必须为列表且至少 2 项')
        else:
            letters = 'ABCDEFGH'[:len(opts)]
            for idx, opt in enumerate(opts):
                if not isinstance(opt, str) or not opt.strip():
                    errs.append(f'[{qid}] 选项 {idx} 为空')
                elif re.match(r'^[A-D]\s*[\.、．]\s*', opt.strip()):
                    errs.append(f'[{qid}] 选项包含冗余字母前缀: "{opt[:10]}" (规范要求无 A./B. 前缀)')
                k_errs, _ = check_katex_delimiters(opt, qid, f'options[{idx}]', katex_spans=katex_spans)
                errs.extend(k_errs)

            if 'option_ids' in q and q['option_ids'] != list(letters):
                errs.append(f'[{qid}] option_ids {q["option_ids"]} 与选项数量 {len(opts)} 不一致')

            ans = q.get('answer')
            if not ans or not isinstance(ans, str):
                errs.append(f'[{qid}] 选择题答案 answer 缺失或非字符串')
            elif q_type == 'mcq' and ans not in set(letters):
                errs.append(f'[{qid}] 单选题答案应属于 {list(letters)}，当前为: "{ans}"')
            elif q_type == 'multi_mcq':
                if any(c not in set(letters) for c in ans) or len(set(ans)) != len(ans):
                    errs.append(f'[{qid}] 多选题答案 "{ans}" 含非法或重复选项字母')

    # 好题审定字段（docs/26 & docs/29 §6.1）：thinking / analysis / quality_rating
    thinking = q.get('thinking')
    if not isinstance(thinking, dict) or not str(thinking.get('breakthrough') or '').strip() or not str(thinking.get('pitfall') or '').strip():
        errs.append(f'[{qid}] thinking 必须包含非空的 breakthrough 与 pitfall（docs/26 §5.3 & docs/29 §6.1）')
    else:
        errs.extend(check_author_text_quality(thinking['breakthrough'], qid, 'thinking.breakthrough', subject=sid, katex_spans=katex_spans))
        errs.extend(check_author_text_quality(thinking['pitfall'], qid, 'thinking.pitfall', subject=sid, katex_spans=katex_spans))

    analysis = q.get('analysis')
    if not isinstance(analysis, list) or len(analysis) < 2:
        errs.append(f'[{qid}] analysis 必须为至少 2 步的分步解析字符串数组（docs/29 §6.1）')
    else:
        for idx, step in enumerate(analysis):
            if not isinstance(step, str) or not step.strip():
                errs.append(f'[{qid}] analysis[{idx}] 必须为非空字符串')
            else:
                errs.extend(check_author_text_quality(step, qid, f'analysis[{idx}]', subject=sid, is_analysis=True, katex_spans=katex_spans))

    qr = q.get('quality_rating')
    if not isinstance(qr, dict) or set(qr.keys()) != QUALITY_KEYS or not all(isinstance(v, bool) for v in qr.values()):
        errs.append(f'[{qid}] quality_rating 必须包含四个布尔字段 {sorted(QUALITY_KEYS)}（docs/29 §6.1）')

    # 配图规范（docs/29 §6.3）：figures[].asset 必须为 assets/figures/<subject>/<qid>-fig<N>.<ext> 且文件真实非空
    figures = q.get('figures')
    if figures is not None:
        if not isinstance(figures, list) or not figures:
            errs.append(f'[{qid}] figures 若出现必须为非空数组')
        else:
            fig_re = re.compile(r'^assets/figures/%s/%s-fig\d+\.(png|jpg|jpeg|svg|webp)$' % (re.escape(sid), re.escape(qid)))
            for idx, fig in enumerate(figures):
                if not isinstance(fig, dict):
                    errs.append(f'[{qid}] figures[{idx}] 必须为对象')
                    continue
                asset = fig.get('asset')
                if not asset or not isinstance(asset, str):
                    errs.append(f'[{qid}] figures[{idx}].asset 缺失')
                elif not fig_re.match(asset):
                    errs.append(
                        f'[{qid}] figures[{idx}].asset "{asset}" 不符合规范命名 '
                        f'assets/figures/{sid}/{qid}-fig<N>.<ext>（docs/29 §6.3）'
                    )
                else:
                    full_asset = os.path.join(ROOT, asset.replace('/', os.sep))
                    if not os.path.isfile(full_asset) or os.path.getsize(full_asset) == 0:
                        errs.append(f'[{qid}] figures[{idx}].asset 指向的文件不存在或为空: "{asset}"')
                for key in ('title', 'caption', 'source'):
                    if not isinstance(fig.get(key), str) or not fig.get(key).strip():
                        errs.append(f'[{qid}] figures[{idx}].{key} 不能为空')

    # origin 与 source 强隔离校验（严禁 AI 题冒充真题）
    orig = q.get('origin')
    if orig not in ('sourced', 'original'):
        errs.append(f'[{qid}] origin 必须为 "sourced" 或 "original"，当前为: "{orig}"')

    src = q.get('source')
    if not src or not isinstance(src, str) or not src.strip():
        errs.append(f'[{qid}] source 来源描述缺失')

    if orig == 'sourced':
        id_m = re.fullmatch(r'(?:GAOKAO-(PHY|CHEM|BIO|MATH|ENG)(?:-[A-Z]{2,4})?-(\d{4})-\d{2,3}|MOCK-[A-Z0-9]{2,12}-(\d{4})-\d{2,3})', qid)
        if not id_m:
            errs.append(f'[{qid}] origin=sourced 的题目 ID 必须符合 GAOKAO-<学科码>[-<省码>]-<年份>-NN 或 MOCK-<地区>-<年份>-NN（禁止复用旧 REAL-*/QB-*）')
        elif id_m.group(1) and id_m.group(1) != SUBJ_CODE.get(sid):
            errs.append(f'[{qid}] ID 学科码 {id_m.group(1)} 与学科 {sid} 不匹配')

        raw_id = q.get('raw_paper_id')
        sq = q.get('source_question')
        if not raw_id:
            if REQUIRE_PROVENANCE:
                errs.append(f'[{qid}] origin=sourced 缺少 raw_paper_id（严禁无原卷真题入库）')
        elif RAW_PAPERS and raw_id not in RAW_PAPERS:
            errs.append(f'[{qid}] raw_paper_id "{raw_id}" 不在 content/raw_papers/index.json 中')
        else:
            rp = RAW_PAPERS.get(raw_id, {})
            if rp.get('subject') and rp.get('subject') != sid:
                errs.append(f'[{qid}] raw_paper_id "{raw_id}" 学科为 {rp.get("subject")}，与题目学科 {sid} 不一致')
            rp_year = rp.get('year')
            id_year = int(id_m.group(2) or id_m.group(3)) if id_m else None
            if rp_year and id_year and rp_year != id_year:
                errs.append(f'[{qid}] ID 年份 {id_year} 与原卷年份 {rp_year} 不一致')
            if q.get('source_year') and rp_year and q.get('source_year') != rp_year:
                errs.append(f'[{qid}] source_year {q.get("source_year")} 与原卷年份 {rp_year} 不一致')
            if isinstance(src, str) and rp_year and str(rp_year) not in src:
                errs.append(f'[{qid}] source "{src}" 未包含原卷年份 {rp_year}')

        if not sq or not str(sq).strip():
            errs.append(f'[{qid}] origin=sourced 缺少 source_question（原卷题号）')
        if q.get('source_kind') not in VALID_SOURCE_KINDS:
            errs.append(f'[{qid}] origin=sourced 的 source_kind 必须属于 {sorted(VALID_SOURCE_KINDS)}')
        if q.get('answer_source') not in VALID_ANSWER_SOURCES:
            errs.append(f'[{qid}] origin=sourced 的 answer_source 必须为 official / unofficial / ai_solved（严禁矛盾或未复核 derived 答案入库）')
        if not isinstance(q.get('verbatim'), bool):
            errs.append(f'[{qid}] origin=sourced 的 verbatim 必须为布尔值 true/false')
        elif q.get('verbatim') is False and not figures:
            errs.append(f'[{qid}] verbatim=false（如图片选项）时必须挂载 figures 配图（docs/29 §6.1）')

        if isinstance(src, str):
            if not re.search(r'福建师大附中|师大附中|名校联盟|黑吉辽蒙|陕晋青宁|福建|全国|新课标|福州|厦门|泉州|三明|莆田|漳州|南平|龙岩|宁德|温州|浙江|吉安|江西|湖北|湖南|广东|山东|江苏|北京|上海|河北|河南|重庆|辽宁|天津|四川|山西|陕西|安徽|广西|海南|云南|贵州|甘肃|吉林|黑龙江|内蒙古|青海|宁夏|新疆|西藏', src):
                errs.append(f'[{qid}] source "{src}" 必须包含已登记的地区词以便来源审计解析（docs/29 §6.2）')
            sm = re.search(r'第\s*(\d+)\s*题', src)
            sq_m = re.match(r'\d+', str(sq or ''))
            if not sm:
                errs.append(f'[{qid}] source "{src}" 必须包含「第N题」（docs/29 §6.2）')
            elif sq_m and sm.group(1) != sq_m.group(0):
                errs.append(f'[{qid}] source 中的题号（第{sm.group(1)}题）与 source_question "{sq}" 不一致')

    elif orig == 'original':
        if q.get('raw_paper_id') or q.get('source_question'):
            errs.append(f'[{qid}] origin=original 严禁携带 raw_paper_id 或 source_question')
        if re.match(r'^(GAOKAO|MOCK|REAL)-', qid) or 'ORIG' not in qid:
            errs.append(f'[{qid}] origin=original 的 ID 必须包含 ORIG 且不得以 GAOKAO-/MOCK-/REAL- 开头')
        if isinstance(src, str) and '原创' not in src:
            errs.append(f'[{qid}] origin=original 的 source 必须明确标注「原创」')
        if any('真题' in str(t) for t in (q.get('tags') or [])):
            errs.append(f'[{qid}] origin=original 的 tags 严禁包含「真题」标签')

    return errs


def main():
    parser = argparse.ArgumentParser(description='独立题库储备池校验工具')
    parser.add_argument('--subject', choices=VALID_SUBJECTS, help='仅校验指定学科')
    parser.add_argument('--build-index', action='store_true', help='生成 content/question_bank/index.json 索引表')
    parser.add_argument('--require-provenance', action='store_true', default=True,
                        help='origin=sourced 必须带完整原卷溯源字段（默认已开启）')
    parser.add_argument('--public-schema', action='store_true',
                        help='只验公开材料和来源字段，不读取原卷索引，不写入任何文件')
    args = parser.parse_args()
    if args.public_schema and args.build_index:
        parser.error('--public-schema 不能与 --build-index 同时使用')

    global REQUIRE_PROVENANCE, RAW_PAPERS
    REQUIRE_PROVENANCE = True
    RAW_PAPERS = {} if args.public_schema else load_raw_papers()

    targets = [args.subject] if args.subject else VALID_SUBJECTS
    subject_kids, base_kid_counts = load_subject_kids_and_counts()

    all_errors = []
    all_katex_spans = []
    seen_ids = {}
    seen_stems = {}
    seen_refs = {}
    seen_full_stems = {}
    duplicate_stem_groups = []
    index_by_kid = defaultdict(list)
    qb_kid_counts = Counter()

    stats = defaultdict(lambda: {'total': 0, 'sourced': 0, 'original': 0, 'types': Counter(), 'files': 0})

    print('=' * 65)
    print('  五科独立真题题库储备池校验检查 (tools/check_question_bank.py)')
    print('=' * 65)

    for sid in targets:
        s_dir = os.path.join(QB_DIR, sid)
        if not os.path.exists(s_dir):
            continue

        valid_kids = subject_kids.get(sid, set())
        files = [f for f in os.listdir(s_dir) if f.endswith('.json')]
        stats[sid]['files'] = len(files)

        for fn in sorted(files):
            fp = os.path.join(s_dir, fn)
            try:
                with open(fp, encoding='utf-8') as jf:
                    data = json.load(jf)
            except Exception as e:
                all_errors.append(f'[{sid}/{fn}] JSON 解析错误: {e}')
                continue

            q_list = data if isinstance(data, list) else data.get('questions', [])
            if not isinstance(q_list, list):
                all_errors.append(f'[{sid}/{fn}] 根结构必须为题目数组或包含 questions 数组的对象')
                continue

            for q in q_list:
                stats[sid]['total'] += 1
                orig = q.get('origin')
                if orig == 'sourced':
                    stats[sid]['sourced'] += 1
                else:
                    stats[sid]['original'] += 1
                stats[sid]['types'][q.get('type', 'unknown')] += 1

                if q.get('knowledge_id'):
                    qb_kid_counts[q['knowledge_id']] += 1

                errs = validate_question(q, sid, valid_kids, seen_ids, seen_stems, katex_spans=all_katex_spans)

                raw_id = q.get('raw_paper_id')
                sq = q.get('source_question')
                if raw_id and sq is not None and str(sq).strip() != '':
                    ref = (raw_id, str(sq))
                    prev = seen_refs.get(ref)
                    if prev and prev != q.get('id'):
                        errs.append(
                            f'[{q.get("id")}] 与 {prev} 重复引用同一原卷题号 {ref[1]}（raw_paper_id={ref[0]}）'
                        )
                    else:
                        seen_refs[ref] = q.get('id')

                stem_key = re.sub(r'\s+', '', q.get('stem', ''))
                if stem_key:
                    prev_stem = seen_full_stems.get(stem_key)
                    if prev_stem and prev_stem != q.get('id'):
                        duplicate_stem_groups.append((prev_stem, q.get('id')))
                    else:
                        seen_full_stems[stem_key] = q.get('id')

                if errs:
                    all_errors.extend(errs)
                else:
                    seen_ids[q.get('id')] = f'{sid}/{fn}'
                    kid = q.get('knowledge_id')
                    index_by_kid[kid].append({
                        'id': q.get('id'),
                        'subject': sid,
                        'file': f'{sid}/{fn}',
                        'source': q.get('source'),
                        'origin': q.get('origin'),
                        'type': q.get('type'),
                        'difficulty': q.get('difficulty', 'medium'),
                        'tags': q.get('tags', []),
                    })

    # 真实 KaTeX 排版校验（全量题库所有公式一次性交由内置 KaTeX 验证）
    if all_katex_spans:
        katex_errs = check_lessons.verify_katex_spans(all_katex_spans)
        all_errors.extend(katex_errs)

    # 核心不变量检查：每个被绑定知识点的全库可用题量（基线题库 + P3 课程题 + 独立题库）至少要有 2 道题
    for kid, qb_cnt in sorted(qb_kid_counts.items()):
        total_avail = qb_cnt + base_kid_counts.get(kid, 0)
        if total_avail < 2:
            all_errors.append(
                f'[不变量违背] 知识点 {kid} 在全库仅有 {total_avail} 道题（必须至少 2 道以支撑错题换题补习）'
            )

    print(f"{'学科':<10} | {'文件数':<6} | {'总题量':<6} | {'标记来源 (sourced)':<18} | {'题型分布'}")
    print('-' * 65)
    for sid in targets:
        st = stats[sid]
        type_str = ', '.join([f'{k}:{v}' for k, v in st['types'].items()])
        print(f"{sid:<10} | {st['files']:<6} | {st['total']:<6} | {st['sourced']:<18} | {type_str}")

    if duplicate_stem_groups:
        print(f'⚠️  发现 {len(duplicate_stem_groups)} 组题干完全相同的题（可能是完形同段多空，请人工确认）：')
        for a, b in duplicate_stem_groups[:10]:
            print(f'  - {a} / {b}')

    print('=' * 65)
    if all_errors:
        print(f'❌ 发现 {len(all_errors)} 项错误：')
        for err in all_errors[:20]:
            print(f'  - {err}')
        if len(all_errors) > 20:
            print(f'  ... 以及另外 {len(all_errors) - 20} 项错误')
        sys.exit(1)
    else:
        print('✅ 题库储备池校验全部通过（结构、来源字段、好题规范、配图命名、知识点至少 2 题不变量）。')
        if RAW_PAPERS:
            print('原卷索引：已比对元数据；逐题原文仍需单独审计。')
        else:
            print('原卷索引与逐题原文：未核对。')
        if args.build_index:
            idx_file = os.path.join(QB_DIR, 'index.json')
            payload = {
                'total_questions': len(seen_ids),
                'indexed_knowledge_points': len(index_by_kid),
                'by_knowledge_id': index_by_kid,
            }
            with open(idx_file, 'w', encoding='utf-8') as out:
                json.dump(payload, out, ensure_ascii=False, indent=2)
            print(f'📦 已生成总索引: {idx_file} (索引 {len(seen_ids)} 道题, 覆盖 {len(index_by_kid)} 个考点)')
        sys.exit(0)


if __name__ == '__main__':
    main()
