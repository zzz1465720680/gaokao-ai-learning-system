#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
tools/qbank_scaffold.py — 题库条目脚手架：机械字段预填 + 原文自动切题 + 知识点推荐 + 校验合并。

单卷入库（docs/29 §3、技能 question-bank-intake）中，每道题约 26 个字段里
id / raw_paper_id / source_question / source / source_kind / source_year / region /
subject / origin / verbatim 等十余个可从原卷 manifest 直接推出。本工具把它们预填成
草稿，并进一步：

1. **原文自动切题**：文字层卷（extracted.txt / transcript.txt）复用审计工具的
   question_block() 按题号切块，自动拆出题干与 A/B/C/D 选项；answers.txt 按
   「N. 答案」行预填参考答案。图片卷无文字可切，只预填答案，题干仍需逐题转录。
   预填文本必须人工核对公式/上下标后才能合并（审计只证明题库==transcript）。
2. **Top-5 知识点推荐**：按字符二元组重叠度 + 名称命中加权，从本学科知识卡
   （nameCn/what/rules/topic）推荐最匹配的 5 个 knowledge_id，附当前全库题量与
   ≥2 题安全标记。推荐只是候选，绑定由录入者决定。
3. **≥2 不变量前置预检**：--merge 合并前预演合并后的全库知识点题量，
   不合规直接指明哪道题需要换绑或补齐，不等门禁才报错。

辅助字段（_prefill / _candidates）在 --merge 时自动剥离，不进题库与构建器。

子功能：
- 生成草稿：--paper <id> --questions 1-10,12（或 --from-pending 读暂存区）
- 知识点索引：--cards <subject> [--filter 关键词]
- 校验合并：--merge <draft.json>（强校验 + ≥2 预检 + 剥离辅助字段）

用法：
    python -X utf8 tools/qbank_scaffold.py --paper 2024-fujian-gaokao-chemistry --questions 1-10
    python -X utf8 tools/qbank_scaffold.py --cards physics --filter 牛顿
    python -X utf8 tools/qbank_scaffold.py --merge content/raw_papers/chemistry/2024-fujian-gaokao-chemistry/scaffold.json
"""

import argparse
import datetime
import glob
import html
import json
import os
import re
import subprocess
import sys

import check_question_bank as cqb
import audit_question_sources as aud

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(ROOT, 'content', 'raw_papers')
QB_DIR = os.path.join(ROOT, 'content', 'question_bank')
INVENTORY = os.path.join(ROOT, 'docs', 'curriculum', 'knowledge-inventory.json')
TMP_PREVIEW_DIR = os.path.join(ROOT, 'tmp', 'raw_preview')

SUBJ_CODE = cqb.SUBJ_CODE
SUBJ_CN = {'physics': '物理', 'chemistry': '化学', 'biology': '生物', 'math': '数学', 'english': '英语'}
ENGLISH_PREFIXES = ('CLOZE', 'COMP', 'FILL', 'GRAM', 'LISTEN', 'READ', 'STRAT', 'VOC', 'WRITE')
REGION_CODE = {
    'fujian': 'FJ', 'national': 'NAT',
    'fuzhou': 'FZ', 'xiamen': 'XM', 'quanzhou': 'QZ', 'sanming': 'SM',
    'putian': 'PT', 'zhangzhou': 'ZZ', 'nanping': 'NP', 'longyan': 'LY', 'ningde': 'ND',
    'fuzhou_sdfz': 'FZSDFZ', 'national_mingxiao': 'MXLM',
    'jiangxi_jian': 'JA', 'jiangxi': 'JX',
    'wenzhou': 'WZ', 'zhejiang': 'ZJ', 'hubei': 'HB', 'hunan': 'HN',
    'guangdong': 'GD', 'shandong': 'SD', 'jiangsu': 'JS', 'beijing': 'BJ',
    'shanghai': 'SH', 'hebei': 'HE', 'henan': 'HA', 'chongqing': 'CQ', 'liaoning': 'LN',
}
CITIES_AND_MUNICIPALITIES = {
    '北京', '上海', '重庆',
    '福州', '厦门', '泉州', '三明', '莆田', '漳州', '南平', '龙岩', '宁德', '温州', '吉安',
}
LETTERS = 'ABCDEFGH'
QUALITY_KEYS = sorted(cqb.QUALITY_KEYS)
OPTION_LINE_RE = re.compile(r'^([A-H])\s*[.、．]\s*(.*)$')
OPTION_PREFIX_RE = re.compile(r'^[A-H]\s*[.、．]\s*')
ANSWER_LINE_RE = re.compile(r'^\s*(\d{1,2})\s*[.、．:：]\s*(.+?)\s*$')
HELPER_PREFIX = '_'


def find_paper(paper_id):
    for path in glob.glob(os.path.join(RAW_DIR, '*', '*', 'manifest.json')):
        if os.path.basename(os.path.dirname(path)) == paper_id:
            with open(path, encoding='utf-8') as f:
                return os.path.dirname(path), json.load(f)
    return None, None


def parse_questions_arg(spec):
    nums = []
    for part in spec.split(','):
        part = part.strip()
        if not part:
            continue
        if '-' in part:
            a, b = part.split('-', 1)
            nums.extend(range(int(a), int(b) + 1))
        else:
            nums.append(int(part))
    return sorted(set(nums))


def render_source(manifest, n):
    """按 docs/29 §6.2 渲染审计可解析的 source 字符串（区分省份、直辖市与设区市）。"""
    year = manifest['year']
    subj = SUBJ_CN[manifest['subject']]
    region = manifest.get('region') or '福建'
    exam = manifest['exam_type']
    if region in ('全国', '福建师大附中', '名校联盟'):
        region_cn = region
    elif region.endswith(('省', '市')):
        region_cn = region
    elif region in CITIES_AND_MUNICIPALITIES:
        region_cn = region + '市'
    else:
        region_cn = region + '省'
    if exam == 'gaokao':
        if region == '全国':
            return '%d年全国新高考I卷%s第%d题' % (year, subj, n)
        return '%d年%s普通高考%s第%d题' % (year, region_cn, subj, n)
    if exam == 'quality_check':
        return '%d年%s高三毕业班质量检查%s第%d题' % (year, region_cn, subj, n)
    return '%d年%s高三模拟%s第%d题' % (year, region_cn, subj, n)


def make_id(manifest, n, id_prefix=None, raw_qnum_id=False):
    """生成全局唯一的 GAOKAO-*/MOCK-* 题目 ID（支持跨省、质检/模拟与英语 Q21→01 编号）。"""
    seq = (n - 20) if (manifest['subject'] == 'english' and n >= 21 and not raw_qnum_id) else n
    if id_prefix:
        return '%s-%02d' % (id_prefix, seq)
    year = manifest['year']
    subj_code = SUBJ_CODE[manifest['subject']]
    slug = manifest['paper_id'].split('-')[1]
    reg = REGION_CODE.get(slug, slug.upper()[:4])
    exam = manifest['exam_type']
    if exam == 'gaokao':
        if slug in ('fujian', 'national'):
            return 'GAOKAO-%s-%d-%02d' % (subj_code, year, seq)
        return 'GAOKAO-%s-%s-%d-%02d' % (subj_code, reg, year, seq)
    if exam == 'quality_check':
        code = '%sQ%s' % (reg, subj_code)
        if len(code) > 8:
            code = '%s%s' % (reg, subj_code)
        return 'MOCK-%s-%d-%02d' % (code, year, seq)
    return 'MOCK-%s%s-%d-%02d' % (reg, subj_code, year, seq)


def skeleton(manifest, n, prefill=None, qtype='mcq', id_prefix=None, raw_qnum_id=False):
    prefill = prefill or {}
    eff_type = prefill.get('type') or qtype or 'mcq'
    if 'options' in prefill:
        opts = list(prefill['options'])
    elif eff_type in ('open', 'fill'):
        opts = []
    else:
        opts = ['', '', '', '']
    q = {
        'id': prefill.get('id') or make_id(manifest, n, id_prefix=id_prefix, raw_qnum_id=raw_qnum_id),
        'subject': manifest['subject'],
        'origin': 'sourced',
        'type': eff_type,
        'raw_paper_id': manifest['paper_id'],
        'source_question': str(n),
        'source_kind': manifest['exam_type'] if manifest['exam_type'] in cqb.VALID_SOURCE_KINDS else 'mock',
        'source': render_source(manifest, n),
        'source_year': manifest['year'],
        'region': manifest.get('region'),
        'answer_source': prefill.get('answer_source') or '',
        'verbatim': prefill.get('verbatim', True),
        'stem': prefill.get('stem', ''),
        'options': opts,
        'answer': prefill.get('answer') or '',
        'knowledge_id': prefill.get('knowledge_id', ''),
        'secondary_ids': prefill.get('secondary_ids', []),
        'thinking': prefill.get('thinking') or {'breakthrough': '', 'pitfall': ''},
        'analysis': prefill.get('analysis') or [],
        'quality_rating': prefill.get('quality_rating') or {k: False for k in QUALITY_KEYS},
        'difficulty': prefill.get('difficulty') or 'medium',
        'tags': prefill.get('tags') or [],
        'meta': prefill.get('meta') or {'human_reviewed': False},
    }
    if eff_type in ('mcq', 'multi_mcq') and opts:
        q['option_ids'] = list(LETTERS[:len(opts)])
    if eff_type == 'open':
        q['rubric'] = prefill.get('rubric') or [{'point': '', 'score': 0}]
    if prefill.get('figures'):
        q['figures'] = prefill['figures']
    return q


# ---------------------------------------------------------------------------
# 原文自动切题与答案预填
# ---------------------------------------------------------------------------

def parse_block(block):
    """把 audit.question_block 切出的题块拆成 (stem, options)。"""
    stem_lines, options = [], []
    for line in block.split('\n'):
        s = line.strip()
        if not s:
            continue
        m = OPTION_LINE_RE.match(s)
        if m:
            options.append(m.group(2).strip())
        elif not options:
            # 去掉行首印刷题号（1．/ 1. / 第1题）
            s = re.sub(r'^(?:第\s*\d{1,2}\s*题|\d{1,2}\s*[.．、])\s*', '', s)
            stem_lines.append(s)
    return '\n'.join(stem_lines), options


def parse_answers(paper_dir):
    """answers.txt → {题号: 答案文本}；宽容解析「N. / N、/ N．/ N:」行。"""
    path = os.path.join(paper_dir, 'answers.txt')
    answers = {}
    if not os.path.isfile(path):
        return answers
    with open(path, encoding='utf-8') as f:
        for line in f:
            m = ANSWER_LINE_RE.match(line)
            if m:
                answers.setdefault(int(m.group(1)), m.group(2).strip())
    return answers


def _html_to_lines(fragment):
    s = re.sub(r'(?i)<\s*(?:br|/p|/div|/li)\b[^>]*>', '\n', fragment or '')
    s = re.sub(r'<[^>]+>', '', s)
    return html.unescape(s)


def _prefill_from_gkcx_detail(paper_dir, nums):
    """从目录中的 gaokao-detail-*.json 自动提取可读题干、选项、答案及图片数量。"""
    jsons = sorted(glob.glob(os.path.join(paper_dir, 'gaokao-detail-*.json')))
    if not jsons:
        return {}
    try:
        with open(jsons[0], encoding='utf-8') as f:
            raw = json.load(f)
    except Exception:
        return {}
    data = raw.get('data') if isinstance(raw.get('data'), dict) else raw
    qs = data.get('paper') or []
    if not isinstance(qs, list) or not qs:
        return {}

    by_qnum = {}
    for idx, q in enumerate(qs, 1):
        plain = _html_to_lines(q.get('question') or '').strip()
        m_num = re.match(r'^(\d{1,2})\s*[.．、]', plain)
        if m_num:
            by_qnum.setdefault(int(m_num.group(1)), q)
        by_qnum.setdefault(idx, q)

    out = {}
    for n in nums:
        q = by_qnum.get(n)
        if not q:
            continue
        raw_html = q.get('question') or ''
        img_cnt = len(re.findall(r'<img\b', raw_html, re.I))
        plain = _html_to_lines(raw_html).strip()
        if not plain and img_cnt == 0:
            continue
        item = {}
        if plain:
            # 将单行粘连选项（如 "... A. ... B. ... C. ... D. ..."）拆分换行便于 parse_block
            norm_blk = re.sub(r'\s+([A-D]\s*[.．、])', r'\n\1', plain)
            stem, options = parse_block(norm_blk)
            if stem:
                item['stem'] = stem
            if len(options) >= 2:
                item['options'] = options
                item['type'] = 'mcq'
        ans_plain = re.sub(r'\s+', ' ', _html_to_lines(q.get('answer') or '')).strip()
        checked = ''.join(o.get('label', '') for o in (q.get('answer_options') or []) if o.get('is_checked') == 1)
        if checked and (not ans_plain or len(ans_plain) <= 4):
            item['answer'] = ','.join(checked) if len(checked) > 1 and not item.get('answer') else checked
        elif ans_plain:
            item['answer'] = ans_plain
        if img_cnt:
            item['_img_count'] = img_cnt
        if item.get('stem'):
            item['_prefill'] = 'detail JSON 自动预填' + ('（含 %d 张图，须看图板核对公式/附图）' % img_cnt if img_cnt else '（无图，核对上下标即可）')
            out[n] = item
    return out


def prefill_from_text(paper_dir, manifest, nums):
    """返回 {题号: {stem, options, answer, _prefill}}；依次尝试原文文字层 → detail JSON → ocr_draft.txt。"""
    paper_id = manifest['paper_id']
    papers = aud.load_papers()
    paper = papers.get(paper_id)
    answers = parse_answers(paper_dir)
    detail_prefill = _prefill_from_gkcx_detail(paper_dir, nums)
    ocr_text = None
    ocr_path = os.path.join(TMP_PREVIEW_DIR, paper_id, 'ocr_draft.txt')
    if os.path.isfile(ocr_path):
        with open(ocr_path, encoding='utf-8') as f:
            ocr_text = f.read()
    out = {}
    for n in nums:
        item = {}
        if answers.get(n):
            item['answer'] = answers[n]
        if paper and paper.get('text'):
            block = aud.question_block(paper['text'], n,
                                       window=paper['question_section'],
                                       anchors=paper['question_anchors'])
            if block.strip():
                stem, options = parse_block(block)
                if stem:
                    item['stem'] = stem
                if len(options) >= 2:
                    item['options'] = options
                    item['type'] = 'mcq'
                item['_prefill'] = '原文切块自动预填（须人工核对公式/上下标/选项完整性）'
        if not item.get('stem') and n in detail_prefill:
            dp = detail_prefill[n]
            for k, v in dp.items():
                if k == 'answer' and item.get('answer'):
                    continue
                item[k] = v
        if not item.get('stem') and ocr_text:
            block = aud.question_block(ocr_text, n)
            if block.strip():
                stem, options = parse_block(block)
                if stem:
                    item['stem'] = stem
                if len(options) >= 2:
                    item['options'] = options
                    item['type'] = 'mcq'
                item['_prefill'] = '本地 OCR 预填（须对照原卷页图逐字核对公式/上下标）'
        if not item.get('_prefill'):
            item['_prefill'] = '图片卷或无文字层：题干需逐题转录' + ('；答案已预填' if item.get('answer') else '')
        out[n] = item
    return out


# ---------------------------------------------------------------------------
# 知识卡元数据、控制字符校验、精简补全（--hydrate）与并发沙盒校验
# ---------------------------------------------------------------------------

def load_card_meta(subject):
    """返回 {knowledge_id: {'chapter': ..., 'section': ...}}。"""
    meta = {}
    if subject == 'english':
        path = os.path.join(ROOT, 'js', 'data', 'courseContent.js')
        if os.path.isfile(path):
            with open(path, encoding='utf-8') as f:
                text = f.read()
            m = re.search(r'COURSE_CONTENT\s*=\s*(\{.*\});', text, re.DOTALL)
            if m:
                data = json.loads(m.group(1))
                for item in data.get('lessons', []):
                    meta[item['id']] = {
                        'chapter': '',
                        'section': item.get('title') or item.get('nameCn') or '',
                    }
        return meta
    path = os.path.join(ROOT, 'js', 'data', '%s.js' % subject)
    if os.path.isfile(path):
        with open(path, encoding='utf-8') as f:
            text = f.read()
        m = re.search(r'=\s*(\{.*\});', text, re.DOTALL)
        if m:
            data = json.loads(m.group(1))
            mod_names = {mod['id']: mod.get('name', '') for mod in data.get('modules', []) if mod.get('id')}
            for c in data.get('cards', []):
                mod_id = c.get('module') or (c['id'].split('-')[1] if '-' in c['id'] else '')
                meta[c['id']] = {
                    'chapter': mod_names.get(mod_id) or c.get('domain') or c.get('topic') or '',
                    'section': c.get('nameCn') or c.get('title') or c.get('topic') or '',
                }
    return meta


def find_control_chars(obj, path=''):
    """递归检测非 \\n 的 ASCII 控制字符（常见于 \\frac/\\beta 漏转义）。"""
    hits = []
    if isinstance(obj, str):
        for idx, ch in enumerate(obj):
            if ord(ch) < 32 and ch != '\n':
                snippet = obj[max(0, idx - 8):idx + 12]
                hits.append((path, ord(ch), repr(snippet)))
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            hits.extend(find_control_chars(v, '%s[%d]' % (path, i)))
    elif isinstance(obj, dict):
        for k, v in obj.items():
            sub = '%s.%s' % (path, k) if path else str(k)
            hits.extend(find_control_chars(v, sub))
    return hits


def validate_build_schema(questions, subject, module_name='MOCK2025'):
    """用 build_question_bank.py 同款 Schema 校验每道题（含 additionalProperties 检查）。"""
    import build_question_bank as bqb

    errs = []
    item_schema = bqb.QUESTION_BANK_FILE_SCHEMA['$defs']['QuestionItem']
    allowed_keys = set(item_schema['properties'].keys())
    required_keys = set(item_schema['required'])
    if bqb.Draft202012Validator is not None:
        validator = bqb.Draft202012Validator(bqb.QUESTION_BANK_FILE_SCHEMA)
        doc = {
            'schema_version': 'qb-v3.1',
            'subject': subject,
            'module': module_name,
            'module_name': module_name,
            'questions': questions,
        }
        for e in sorted(validator.iter_errors(doc), key=lambda x: list(x.path)):
            p = '/'.join(str(x) for x in e.path)
            errs.append('[build-schema %s] %s' % (p, e.message))
        return errs

    for q in questions:
        qid = q.get('id', '?')
        unknown = sorted(set(q.keys()) - allowed_keys)
        if unknown:
            errs.append('[%s] build-schema 禁止未知字段：%s' % (qid, ', '.join(unknown)))
        missing = sorted(k for k in required_keys if k not in q)
        if missing:
            errs.append('[%s] build-schema 缺少必填字段：%s' % (qid, ', '.join(missing)))
    return errs


def hydrate_questions(questions, manifest, id_prefix=None, raw_qnum_id=False):
    """对精简草稿自动补全机械字段（chapter/section/option_ids/source/id/meta 等）。"""
    subject = manifest['subject']
    card_meta = load_card_meta(subject)
    ctrl_errors = []
    out = []

    for idx, raw_q in enumerate(questions):
        q = dict(raw_q)
        hits = find_control_chars(q, path='questions[%d]' % idx)
        for p, code, snip in hits:
            ctrl_errors.append('%s 含控制字符 0x%02x（疑似漏双反斜杠）附近：%s' % (p, code, snip))

        sq = str(q.get('source_question') or '').strip()
        m_num = re.match(r'\d+', sq)
        n = int(m_num.group(0)) if m_num else (idx + 1)
        if not sq:
            q['source_question'] = str(n)

        q.setdefault('subject', subject)
        q.setdefault('origin', 'sourced')
        q.setdefault('raw_paper_id', manifest['paper_id'])
        q.setdefault('source_kind', manifest['exam_type'] if manifest['exam_type'] in cqb.VALID_SOURCE_KINDS else 'mock')
        q.setdefault('source_year', manifest['year'])
        if not q.get('region'):
            q['region'] = manifest.get('region')
        if not q.get('id'):
            q['id'] = make_id(manifest, n, id_prefix=id_prefix, raw_qnum_id=raw_qnum_id)
        if not q.get('source'):
            q['source'] = render_source(manifest, n)
        if 'verbatim' not in q:
            q['verbatim'] = True
        if 'secondary_ids' not in q:
            q['secondary_ids'] = []
        if not q.get('difficulty'):
            q['difficulty'] = 'medium'
        elif isinstance(q.get('difficulty'), int):
            q['difficulty'] = {1: 'easy', 2: 'medium', 3: 'hard'}.get(q['difficulty'], 'medium')
        if 'figures' in q and not q.get('figures'):
            q.pop('figures', None)
        if 'tags' not in q:
            q['tags'] = []
        if not q.get('type'):
            q['type'] = 'mcq' if q.get('options') else 'fill'

        # 剥离选项冗余 A./B、前缀并自动补全 option_ids
        if q.get('type') in ('mcq', 'multi_mcq') and isinstance(q.get('options'), list):
            cleaned_opts = [OPTION_PREFIX_RE.sub('', o.strip()) if isinstance(o, str) else o for o in q['options']]
            q['options'] = cleaned_opts
            if not q.get('option_ids') and cleaned_opts:
                q['option_ids'] = list(LETTERS[:len(cleaned_opts)])

        if q.get('type') == 'open' and 'rubric' not in q:
            q['rubric'] = [{'point': '', 'score': 0}]

        # quality_rating 与 meta 补全
        qr = q.get('quality_rating')
        if not isinstance(qr, dict):
            qr = {}
        for k in QUALITY_KEYS:
            qr.setdefault(k, False)
        q['quality_rating'] = qr

        if not isinstance(q.get('meta'), dict):
            q['meta'] = {'human_reviewed': False}
        else:
            q['meta'].setdefault('human_reviewed', False)

        # 由 knowledge_id 自动推导 chapter / section
        kid = q.get('knowledge_id')
        if kid and kid in card_meta:
            cm = card_meta[kid]
            if not q.get('chapter'):
                q['chapter'] = cm['chapter'] or (manifest.get('title', '') if subject == 'english' else '')
            if not q.get('section') and cm['section']:
                q['section'] = cm['section']
        elif subject == 'english' and not q.get('chapter'):
            q['chapter'] = manifest.get('title', '')

        out.append(q)
    return out, ctrl_errors


# ---------------------------------------------------------------------------
# 知识点推荐（字符二元组重叠 + 名称命中加权）
# ---------------------------------------------------------------------------

def load_cards(subject):
    """从 js/data 基础层加载知识卡语料：[{id, name, text}]。"""
    cards = []
    if subject == 'english':
        path = os.path.join(ROOT, 'js', 'data', 'courseContent.js')
        if os.path.isfile(path):
            text = open(path, encoding='utf-8').read()
            m = re.search(r'COURSE_CONTENT\s*=\s*(\{.*\});', text, re.DOTALL)
            if m:
                data = json.loads(m.group(1))
                for item in data.get('lessons', []):
                    name = item.get('title') or item.get('nameCn') or ''
                    body = ' '.join(str(item.get(k) or '') for k in ('title', 'nameCn', 'what', 'summary'))
                    cards.append({'id': item['id'], 'name': name, 'text': body})
        return cards
    path = os.path.join(ROOT, 'js', 'data', '%s.js' % subject)
    if os.path.isfile(path):
        text = open(path, encoding='utf-8').read()
        m = re.search(r'=\s*(\{.*\});', text, re.DOTALL)
        if m:
            data = json.loads(m.group(1))
            for c in data.get('cards', []):
                name = c.get('nameCn') or c.get('title') or ''
                body = ' '.join(str(c.get(k) or '') for k in ('nameCn', 'what', 'rules', 'topic', 'examHow'))
                cards.append({'id': c['id'], 'name': name, 'text': body})
    return cards


def bigrams(text):
    text = re.sub(r'[\s$\\（）()【】\[\]“”"\'，,。.；;：:、·—\-_/A-Za-z0-9]', '', text or '')
    return {text[i:i + 2] for i in range(len(text) - 1)}


def recommend_kids(stem, cards, counts, top=5):
    stem_bg = bigrams(stem)
    if not stem_bg:
        return []
    scored = []
    for card in cards:
        card_bg = bigrams(card['text'])
        if not card_bg:
            continue
        overlap = len(stem_bg & card_bg)
        score = overlap / ((len(stem_bg) * len(card_bg)) ** 0.5)
        name = card['name']
        if name and len(name) >= 2 and name in stem:
            score += 0.15  # 名称直接命中题干加权
        scored.append((score, card))
    scored.sort(key=lambda x: -x[0])
    out = []
    for score, card in scored[:top]:
        cnt = counts.get(card['id'], 0)
        out.append({'id': card['id'], 'name': card['name'], 'score': round(score, 4),
                    'count': cnt, 'safe': cnt >= 2})
    return out


def kid_counts_all():
    """全库知识点题量 = 基础层 + P3 课程题 + 独立题库（与 checker 同口径）。"""
    _kids, base = cqb.load_subject_kids_and_counts()
    counts = dict(base)
    for path in glob.glob(os.path.join(QB_DIR, '*', '*.json')):
        try:
            with open(path, encoding='utf-8') as f:
                data = json.load(f)
        except Exception:
            continue
        qs = data.get('questions', data) if isinstance(data, dict) else data
        if not isinstance(qs, list):
            continue
        for q in qs:
            if isinstance(q, dict) and q.get('knowledge_id'):
                counts[q['knowledge_id']] = counts.get(q['knowledge_id'], 0) + 1
    return counts


def existing_bank(subject):
    entries = []
    for path in sorted(glob.glob(os.path.join(QB_DIR, subject, '*.json'))):
        with open(path, encoding='utf-8') as f:
            data = json.load(f)
        qs = data.get('questions', data) if isinstance(data, dict) else data
        if isinstance(qs, list):
            entries.extend(qs)
    return entries


# ---------------------------------------------------------------------------
# 子命令
# ---------------------------------------------------------------------------

def cmd_generate(args):
    paper_dir, manifest = find_paper(args.paper)
    if not manifest:
        print('❌ 未找到原卷：%s' % args.paper)
        return 1
    prefill_by_num = {}
    if args.from_pending:
        pending_path = os.path.join(paper_dir, 'pending.json')
        if not os.path.isfile(pending_path):
            print('❌ 无暂存区文件：%s（格式见 docs/29 §11）' % pending_path)
            return 1
        with open(pending_path, encoding='utf-8') as f:
            pending = json.load(f)
        for item in pending.get('questions', []):
            m = re.match(r'\d+', str(item.get('source_question', '')))
            if m:
                prefill_by_num[int(m.group(0))] = item
        nums = sorted(prefill_by_num)
    else:
        if not args.questions:
            print('❌ 需要 --questions 1-10,12 或 --from-pending')
            return 1
        nums = parse_questions_arg(args.questions)

    # 原文自动切题 + 答案预填（pending 已有文本的题不覆盖）
    text_prefill = prefill_from_text(paper_dir, manifest, nums) if not args.no_prefill else {}
    for n, item in text_prefill.items():
        base = prefill_by_num.setdefault(n, {})
        for k, v in item.items():
            base.setdefault(k, v)

    existing = {q.get('source_question') for q in existing_bank(manifest['subject'])
                if q.get('raw_paper_id') == args.paper}
    drafts, skipped = [], []
    cards = load_cards(manifest['subject']) if not args.no_candidates else []
    counts = kid_counts_all() if cards else {}
    for n in nums:
        if str(n) in existing:
            skipped.append(n)
            continue
        pf = prefill_by_num.get(n, {})
        q = skeleton(manifest, n, pf, qtype=args.type, id_prefix=args.id_prefix,
                     raw_qnum_id=args.raw_qnum_id)
        if pf.get('_prefill'):
            q['_prefill'] = pf['_prefill']
        if cards and q.get('stem'):
            q['_candidates'] = recommend_kids(q['stem'], cards, counts)
        drafts.append(q)
    out = os.path.join(paper_dir, 'scaffold.json')
    payload = {
        'paper_id': args.paper,
        'generated_by': 'tools/qbank_scaffold.py',
        'generated_at': datetime.date.today().isoformat(),
        'note': '草稿在题库扫描路径外；核对预填文本、选定 knowledge_id（参考 _candidates）、'
                '填齐 answer_source/thinking/analysis/quality_rating 后用 --verify-scaffold 校验或 --merge 入库；'
                '_prefill/_candidates 为辅助字段，合并时自动剥离',
        'questions': drafts,
    }
    with open(out, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write('\n')
    n_stem = sum(1 for q in drafts if q.get('stem'))
    n_ans = sum(1 for q in drafts if q.get('answer'))
    print('✅ 草稿 %d 题 → %s' % (len(drafts), os.path.relpath(out, ROOT)))
    print('   自动预填：题干 %d 题、答案 %d 题、知识点候选 %d 题' % (
        n_stem, n_ans, sum(1 for q in drafts if q.get('_candidates'))))
    if skipped:
        print('⏭️  已入库题号跳过：%s' % ', '.join(str(n) for n in skipped))
    print('下一步：核对预填 → 选 knowledge_id → 补解析 → --verify-scaffold --sync-transcript → --merge-batch')
    return 0


EXEMPT_ENGLISH_GAP_IDS = frozenset({
    'STRAT-0001', 'STRAT-0002', 'STRAT-0003', 'STRAT-0004', 'STRAT-0005', 'STRAT-0006',
    'COMP-0001', 'COMP-0002', 'COMP-0003', 'COMP-0004',
    'FILL-0014', 'CLOZE-0010', 'READ-0022', 'WRITE-0033',
    'VOC-0027',  # 听力场景词（同 LISTEN-* 无音频豁免）
})


def _load_syllabus_cards_for_gaps(subject):
    """按 recompute_coverage.js 同口径加载学科知识点卡片列表（英语排除 LISTEN-* 及用户确认豁免的非考题策略卡）。"""
    if subject == 'english':
        path = os.path.join(ROOT, 'js', 'data', 'knowledgeBase.js')
        with open(path, encoding='utf-8') as f:
            text = f.read()
        data = json.loads(text[text.index('{'):text.rindex('}') + 1])
        return [
            {
                'id': e['id'],
                'importance': e.get('importance') or '',
                'title': e.get('title') or e.get('nameCn') or e.get('name') or '',
                'body': ' '.join(str(e.get(k) or '') for k in ('title', 'nameCn', 'what', 'summary', 'desc')),
            }
            for e in data.get('entries', [])
            if not str(e.get('id', '')).startswith('LISTEN-') and e.get('id') not in EXEMPT_ENGLISH_GAP_IDS
        ]
    path = os.path.join(ROOT, 'js', 'data', '%s.js' % subject)
    with open(path, encoding='utf-8') as f:
        text = f.read()
    data = json.loads(text[text.index('{'):text.rindex('}') + 1])
    return [
        {
            'id': c['id'],
            'importance': c.get('importance') or '',
            'title': c.get('title') or c.get('nameCn') or c.get('name') or '',
            'body': ' '.join(str(c.get(k) or '') for k in ('title', 'nameCn', 'what', 'rules', 'topic', 'examHow')),
        }
        for c in data.get('cards', [])
    ]


def compute_qbank_gaps(subjects=None):
    """返回 {subject: {'total_qs', 'zeros', 'must1', 'cards'}}（只读 content/question_bank，含 secondary_ids）。"""
    out = {}
    for subj in (subjects or cqb.VALID_SUBJECTS):
        cards = _load_syllabus_cards_for_gaps(subj)
        counts = {c['id']: 0 for c in cards}
        bank = existing_bank(subj)
        for q in bank:
            kid = q.get('knowledge_id')
            if kid in counts:
                counts[kid] += 1
            for sid in (q.get('secondary_ids') or []):
                if sid in counts:
                    counts[sid] += 1
        zeros = [c for c in cards if counts[c['id']] == 0]
        must1 = [c for c in cards if counts[c['id']] == 1 and c['importance'] == 'must']
        out[subj] = {'total_qs': len(bank), 'zeros': zeros, 'must1': must1, 'cards': cards}
    return out


def cmd_gaps(args):
    subjs = [args.subject] if args.subject else list(cqb.VALID_SUBJECTS)
    res = compute_qbank_gaps(subjs)
    print('=== 五科储备库知识点覆盖缺口汇总（排除 LISTEN-*；含 secondary_ids）===')
    for subj in subjs:
        info = res[subj]
        print('%-10s total_qs=%d | ==0: %d | must_at_1: %d' % (
            subj, info['total_qs'], len(info['zeros']), len(info['must1'])))
        if args.subject or args.detail:
            for c in info['zeros']:
                print('  [0] %-16s | %-6s | %s' % (c['id'], c['importance'] or '-', c['title']))
            for c in info['must1']:
                print('  [1] %-16s | %-6s | %s' % (c['id'], c['importance'] or '-', c['title']))
    return 0


def cmd_scan_local(args):
    """扫描本地 raw_papers/<subject>/* 未入库题目，匹配 [0] 与 [1] must 缺口知识点。"""
    subj = args.scan_local
    info = compute_qbank_gaps([subj])[subj]
    gap_cards = info['zeros'] + info['must1']
    if not gap_cards:
        print('🎉 %s 已无 [0] 与 [1] must 缺口！' % subj)
        return 0
    print('🔍 扫描本地 %s 未入库原卷，目标缺口 %d 个（[0]:%d, [1]must:%d）...' % (
        subj, len(gap_cards), len(info['zeros']), len(info['must1'])))

    ingested = {
        (q.get('raw_paper_id'), str(q.get('source_question')))
        for q in existing_bank(subj) if q.get('raw_paper_id')
    }
    gap_meta = []
    for c in gap_cards:
        tag = '[0]' if c in info['zeros'] else '[1]'
        c_bg = bigrams(c['body'])
        if c_bg:
            gap_meta.append((tag, c, c_bg))

    matches = {c['id']: [] for c in gap_cards}
    subj_dir = os.path.join(RAW_DIR, subj)
    for mpath in sorted(glob.glob(os.path.join(subj_dir, '*', 'manifest.json'))):
        pdir = os.path.dirname(mpath)
        pid = os.path.basename(pdir)
        # 1) 读 gaokao-detail-*.json；2) 若无则退回 extracted.txt / transcript.txt
        blocks = []
        details = sorted(glob.glob(os.path.join(pdir, 'gaokao-detail-*.json')))
        if details:
            try:
                raw = json.load(open(details[0], encoding='utf-8'))
                d = raw.get('data') if isinstance(raw.get('data'), dict) else raw
                for idx, q in enumerate(d.get('paper') or [], 1):
                    plain = re.sub(r'\s+', ' ', _html_to_lines(q.get('question') or '')).strip()
                    m_num = re.match(r'^(\d{1,2})\s*[.．、]', plain)
                    qn = int(m_num.group(1)) if m_num else idx
                    ans = re.sub(r'\s+', ' ', _html_to_lines(q.get('answer') or '')).strip()
                    if len(plain) > 12:
                        blocks.append((qn, plain, ans))
            except Exception:
                pass
        else:
            for fname in ('extracted.txt', 'transcript.txt'):
                fpath = os.path.join(pdir, fname)
                if os.path.isfile(fpath):
                    txt = open(fpath, encoding='utf-8').read()
                    for m_q in re.finditer(r'(?m)^(?:###\s*第\s*(\d{1,2})\s*题|(\d{1,2})\s*[.．])\s*(.*)$', txt):
                        qn = int(m_q.group(1) or m_q.group(2))
                        blk = aud.question_block(txt, qn)
                        if blk.strip():
                            blocks.append((qn, re.sub(r'\s+', ' ', blk).strip(), ''))

        for qn, text, ans in blocks:
            if (pid, str(qn)) in ingested:
                continue
            if subj == 'physics' and re.search(r'(?:化学小组|化学方程式|结构简式|官能团|同分异构体|晶胞|物质结构与性质|选修5|基因工程|染色体|核糖体|光合作用|细胞呼吸)', text):
                continue
            q_bg = bigrams(text)
            if not q_bg:
                continue
            for tag, c, c_bg in gap_meta:
                score = len(q_bg & c_bg) / ((len(q_bg) * len(c_bg)) ** 0.5)
                if c['title'] and c['title'][:4] in text:
                    score += 0.2
                if score >= args.min_score:
                    matches[c['id']].append((score, tag, pid, qn, text[:110], ans[:25]))

    hit_count = 0
    for c in gap_cards:
        rows = sorted(matches[c['id']], key=lambda x: -x[0])[:args.top]
        if not rows:
            continue
        hit_count += 1
        tag = rows[0][1]
        print('\n%s %s | %s' % (tag, c['id'], c['title']))
        for sc, _t, pid, qn, sn, ans in rows:
            print('  score=%.3f | %s Q%02d | ans=%s | %s' % (sc, pid, qn, ans or '-', sn))
    print('\n共命中 %d/%d 个缺口知识点。' % (hit_count, len(gap_cards)))
    return 0


def cmd_cards(args):
    if not os.path.isfile(INVENTORY):
        print('❌ 缺少知识点总表：%s（先跑 tools/build_knowledge_inventory.py）' % INVENTORY)
        return 1
    with open(INVENTORY, encoding='utf-8') as f:
        rows = json.load(f)['rows']
    prefix = SUBJ_CODE.get(args.cards)
    counts = kid_counts_all()
    print('id\ttitle\tmodule\t全库题量\t≥2安全')
    count = 0
    for row in rows:
        kid = row['id']
        if args.cards == 'english':
            if not kid.startswith(ENGLISH_PREFIXES):
                continue
        elif not kid.startswith(prefix + '-'):
            continue
        if args.filter and args.filter not in kid and args.filter not in (row.get('title') or ''):
            continue
        cnt = counts.get(kid, 0)
        print('%s\t%s\t%s\t%d\t%s' % (kid, row.get('title', ''), row.get('module', ''), cnt,
                                      '✅' if cnt >= 2 else '⚠️需补齐'))
        count += 1
    print('-' * 60)
    print('共 %d 个知识点（全库题量 = 基础层 + P3 课程题 + 独立题库，与 checker 同口径）' % count)
    return 0


def _strip_helpers(questions):
    return [{k: v for k, v in q.items() if not k.startswith(HELPER_PREFIX)} for q in questions]


def _resolve_scaffold_target(target):
    """接受 scaffold.json 路径或 paper_id，返回 (scaffold_path, paper_id)。"""
    if os.path.isfile(target):
        with open(target, encoding='utf-8') as f:
            data = json.load(f)
        pid = data.get('paper_id') if isinstance(data, dict) else None
        if not pid:
            qs = data if isinstance(data, list) else (data.get('questions') or [])
            pid = qs[0].get('raw_paper_id') if qs else None
        if not pid:
            pid = os.path.basename(os.path.dirname(os.path.abspath(target)))
        return os.path.abspath(target), pid
    paper_dir, _manifest = find_paper(target)
    if paper_dir:
        return os.path.join(paper_dir, 'scaffold.json'), target
    return None, target


def _inject_manifest_for_paper(paper_id):
    paper_dir, manifest = find_paper(paper_id)
    if not manifest:
        return None, None
    cqb.RAW_PAPERS[paper_id] = {
        'paper_id': paper_id,
        'subject': manifest.get('subject'),
        'year': manifest.get('year'),
        'region': manifest.get('region'),
        'exam_type': manifest.get('exam_type'),
        'status': manifest.get('status'),
    }
    return paper_dir, manifest


def cmd_hydrate(args):
    with open(args.hydrate, encoding='utf-8') as f:
        payload = json.load(f)
    is_dict = isinstance(payload, dict)
    raw_qs = payload.get('questions', []) if is_dict else payload
    if not isinstance(raw_qs, list) or not raw_qs:
        print('❌ 草稿为空：%s' % args.hydrate)
        return 1
    paper_id = args.paper or (payload.get('paper_id') if is_dict else None) or raw_qs[0].get('raw_paper_id')
    if not paper_id:
        paper_id = os.path.basename(os.path.dirname(os.path.abspath(args.hydrate)))
    _pdir, manifest = find_paper(paper_id)
    if not manifest:
        print('❌ 未找到原卷：%s（可用 --paper 指定）' % paper_id)
        return 1
    hydrated, ctrl_errors = hydrate_questions(
        raw_qs, manifest, id_prefix=args.id_prefix, raw_qnum_id=args.raw_qnum_id
    )
    if ctrl_errors:
        print('❌ 发现非法控制字符（请用双反斜杠转义 LaTeX 命令）：')
        for e in ctrl_errors[:20]:
            print('   - %s' % e)
        return 1
    out_path = args.out or args.hydrate
    if is_dict:
        payload['paper_id'] = paper_id
        payload['questions'] = hydrated
        out_obj = payload
    else:
        out_obj = {
            'paper_id': paper_id,
            'generated_by': 'tools/qbank_scaffold.py --hydrate',
            'generated_at': datetime.date.today().isoformat(),
            'questions': hydrated,
        }
    with open(out_path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(out_obj, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print('✅ 已补全 %d 题机械字段与元数据 → %s' % (len(hydrated), os.path.relpath(out_path, ROOT)))
    return 0


def cmd_verify_scaffold(args):
    """并发 Worker 沙盒只读校验（不碰共享题库与 index.json）。"""
    scaffold_path, paper_id = _resolve_scaffold_target(args.verify_scaffold)
    if not scaffold_path or not os.path.isfile(scaffold_path):
        print('❌ 未找到 scaffold.json：%s' % args.verify_scaffold)
        return 1

    if args.sync_transcript:
        import sync_transcript as st
        action, msg, _summary = st.sync_from_scaffold(paper_id, apply=True)
        mark = {'apply': '✅', 'ok': '🔍', 'skip': '⏭️', 'blocked': '❌'}[action]
        print('%s [sync-transcript] %s: %s' % (mark, paper_id, msg))
        if action == 'blocked':
            return 1

    with open(scaffold_path, encoding='utf-8') as f:
        payload = json.load(f)
    raw_qs = payload.get('questions', payload) if isinstance(payload, dict) else payload
    if not isinstance(raw_qs, list) or not raw_qs:
        print('❌ scaffold 为空：%s' % scaffold_path)
        return 1
    drafts = _strip_helpers(raw_qs)

    cqb.RAW_PAPERS = cqb.load_raw_papers()
    paper_dir, manifest = _inject_manifest_for_paper(paper_id)
    if not manifest:
        print('❌ 原卷目录缺少 manifest.json：%s' % paper_id)
        return 1
    subject = manifest['subject']
    kids_map, _base = cqb.load_subject_kids_and_counts()
    valid_kids = kids_map.get(subject, set())

    errors = []
    for idx, q in enumerate(drafts):
        for p, code, snip in find_control_chars(q, 'questions[%d]' % idx):
            errors.append('%s 含控制字符 0x%02x（%s）' % (p, code, snip))

    existing = existing_bank(subject)
    if args.allow_existing:
        existing_filtered = [eq for eq in existing if eq.get('raw_paper_id') != paper_id]
    else:
        existing_filtered = existing
    seen_ids = {eq.get('id'): 'existing_bank' for eq in existing_filtered if eq.get('id')}
    seen_refs = {(eq.get('raw_paper_id'), str(eq.get('source_question'))): eq.get('id')
                 for eq in existing_filtered if eq.get('raw_paper_id') and eq.get('source_question') is not None}
    seen_stems = {}

    for q in drafts:
        errs = cqb.validate_question(q, subject, valid_kids, seen_ids, seen_stems)
        ref = (q.get('raw_paper_id'), str(q.get('source_question')))
        if ref in seen_refs:
            errs.append('[%s] 原卷题号 %s 已被 %s 引用' % (q.get('id'), ref[1], seen_refs[ref]))
        if errs:
            errors.extend(errs)
        else:
            seen_ids[q['id']] = scaffold_path
            seen_refs[ref] = q['id']

    # build_question_bank Schema 校验
    errors.extend(validate_build_schema(drafts, subject))

    # ≥2 知识点不变量预检
    counts = kid_counts_all()
    if args.allow_existing:
        for eq in existing:
            if eq.get('raw_paper_id') == paper_id and eq.get('knowledge_id'):
                counts[eq['knowledge_id']] = max(0, counts.get(eq['knowledge_id'], 0) - 1)
    batch_add = {}
    for q in drafts:
        kid = q.get('knowledge_id')
        if kid:
            batch_add[kid] = batch_add.get(kid, 0) + 1
    for q in drafts:
        kid = q.get('knowledge_id')
        if kid and counts.get(kid, 0) + batch_add.get(kid, 0) < 2:
            errors.append('[≥2不变量] %s 绑定 %s（合并后全库 %d 题 < 2）' % (
                q.get('id'), kid, counts.get(kid, 0) + batch_add.get(kid, 0)))

    # 内存模拟 audit_question_sources
    papers = aud.load_papers()
    orig_load_papers = aud.load_papers
    orig_load_questions = aud.load_questions

    def mocked_load_questions(subjects):
        rows = [r for r in orig_load_questions(subjects)
                if not (args.allow_existing and r.get('id') in {eq.get('id') for eq in existing if eq.get('raw_paper_id') == paper_id})]
        for q in drafts:
            rows.append({
                'id': q.get('id'),
                'subject': q.get('subject') or subject,
                'file': 'scaffold:%s' % paper_id,
                'source': q.get('source', ''),
                'raw_paper_id': q.get('raw_paper_id') or paper_id,
                'source_question': q.get('source_question'),
                'stem': q.get('stem', ''),
                'options': q.get('options') or [],
            })
        return rows

    aud.load_papers = lambda: papers
    aud.load_questions = mocked_load_questions
    try:
        audit_rows = aud.audit([subject])
    finally:
        aud.load_papers = orig_load_papers
        aud.load_questions = orig_load_questions

    draft_ids = {q.get('id') for q in drafts}
    paper_audit = [r for r in audit_rows if r['id'] in draft_ids]
    audit_counts = {}
    for r in paper_audit:
        st = r['status']
        audit_counts[st] = audit_counts.get(st, 0) + 1
        if st in ('mismatch', 'qnum_not_found', 'no_raw_paper') or r['duplicate']:
            errors.append('[audit:%s] %s (%s)' % (st, r['id'], r['detail']))

    print('=' * 64)
    print('沙盒校验：%s（%d 题）' % (paper_id, len(drafts)))
    print('回溯审计：%s' % audit_counts)
    if errors:
        print('❌ 发现 %d 项错误：' % len(errors))
        for e in errors[:25]:
            print('   - %s' % e)
        if len(errors) > 25:
            print('   ... 另有 %d 项' % (len(errors) - 25))
        return 1
    print('✅ 沙盒校验全部通过（控制字符 / 强校验 / build-schema / ≥2不变量 / 回溯审计 0 错）！')
    return 0


def _merge_validated_drafts(drafts):
    """按 (subject, module) 分组写入 content/question_bank/。"""
    today = datetime.date.today().isoformat()
    groups = {}
    for q in drafts:
        sid = q.get('subject')
        year = q.get('source_year')
        prefix = 'GAOKAO' if str(q.get('id', '')).startswith('GAOKAO-') else 'MOCK'
        module = '%s%s' % (prefix, year)
        groups.setdefault((sid, module), []).append(q)

    for (sid, module), qs in sorted(groups.items()):
        path = os.path.join(QB_DIR, sid, module + '.json')
        if os.path.isfile(path):
            with open(path, encoding='utf-8') as f:
                shell = json.load(f)
        else:
            shell = {'schema_version': 'qb-v3.1', 'subject': sid, 'module': module,
                     'module_name': module, 'updated_at': today, 'questions': []}
        bank = shell.get('questions', [])
        bank.extend(qs)
        shell['questions'] = bank
        shell['updated_at'] = today
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(shell, f, ensure_ascii=False, indent=2)
            f.write('\n')
        print('✅ %s/%s.json 追加 %d 题：%s' % (sid, module, len(qs), ', '.join(q['id'] for q in qs)))


def cmd_merge(args):
    with open(args.merge, encoding='utf-8') as f:
        payload = json.load(f)
    raw = payload.get('questions', payload) if isinstance(payload, dict) else payload
    if not isinstance(raw, list) or not raw:
        print('❌ 草稿为空')
        return 1
    drafts = _strip_helpers(raw)

    cqb.RAW_PAPERS = cqb.load_raw_papers()
    kids_map, _base = cqb.load_subject_kids_and_counts()

    # ≥2 不变量前置预检：预演合并后的全库题量
    counts = kid_counts_all()
    batch_add = {}
    for q in drafts:
        kid = q.get('knowledge_id')
        if kid:
            batch_add[kid] = batch_add.get(kid, 0) + 1
    deadlock = []
    for q in drafts:
        kid = q.get('knowledge_id')
        if kid and counts.get(kid, 0) + batch_add.get(kid, 0) < 2:
            deadlock.append((q.get('id'), kid, counts.get(kid, 0)))
    if deadlock:
        print('❌ ≥2 题不变量预检不通过（合并后这些知识点仍不足 2 题，补习会死锁）：')
        for qid, kid, cnt in deadlock:
            print('   - %s 绑定 %s（当前全库 %d 题）：换绑到 ≥2 题的知识点，或先为该知识点补齐题目' % (qid, kid, cnt))
        return 1

    errors = []
    seen_by_subj = {}
    for q in drafts:
        sid = q.get('subject')
        if sid not in cqb.VALID_SUBJECTS:
            errors.append('[%s] subject 非法：%r' % (q.get('id'), sid))
            continue
        if sid not in seen_by_subj:
            bank = existing_bank(sid)
            seen_by_subj[sid] = (
                {eq.get('id'): sid for eq in bank if eq.get('id')},
                {(eq.get('raw_paper_id'), str(eq.get('source_question'))): eq.get('id')
                 for eq in bank if eq.get('raw_paper_id') and eq.get('source_question') is not None},
                {},
            )
        seen_ids, seen_refs, seen_stems = seen_by_subj[sid]
        errs = cqb.validate_question(q, sid, kids_map.get(sid, set()), seen_ids, seen_stems)
        ref = (q.get('raw_paper_id'), str(q.get('source_question')))
        if ref in seen_refs:
            errs.append('[%s] 原卷题号 %s 已被 %s 引用' % (q.get('id'), ref[1], seen_refs[ref]))
        if errs:
            errors.extend(errs)
        else:
            seen_ids[q['id']] = 'merge'
            seen_refs[ref] = q['id']
    if errors:
        for e in errors:
            print('❌ %s' % e)
        return 1

    _merge_validated_drafts(drafts)
    print('下一步：python -X utf8 tools/sync_transcript.py --paper <id> --apply，再跑 qbank_gate.py')
    return 0


def cmd_merge_batch(args):
    """Coordinator 批量原子预检与合入多个 scaffold.json / paper_id。"""
    tokens = []
    for raw_arg in args.merge_batch:
        for part in str(raw_arg).split(','):
            part = part.strip()
            if part:
                tokens.append(part)
    if not tokens:
        print('❌ --merge-batch 至少需要一个 paper_id 或 scaffold.json 路径')
        return 1

    # 自动刷新 raw_papers/index.json（防止新归档卷尚未进索引）
    import raw_papers as rp
    expected_idx = rp._build_index_payload()
    need_idx = not os.path.isfile(rp.INDEX_FILE)
    if not need_idx:
        with open(rp.INDEX_FILE, encoding='utf-8') as f:
            need_idx = json.load(f) != expected_idx
    if need_idx:
        rp.cmd_index(args)

    cqb.RAW_PAPERS = cqb.load_raw_papers()
    kids_map, _base = cqb.load_subject_kids_and_counts()

    all_drafts = []
    for tok in tokens:
        spath, pid = _resolve_scaffold_target(tok)
        if not spath or not os.path.isfile(spath):
            print('❌ 未找到 scaffold.json：%s' % tok)
            return 1
        with open(spath, encoding='utf-8') as f:
            payload = json.load(f)
        raw = payload.get('questions', payload) if isinstance(payload, dict) else payload
        if not isinstance(raw, list) or not raw:
            print('❌ scaffold 为空：%s' % spath)
            return 1
        print('📄 载入 %s：%d 题' % (pid, len(raw)))
        all_drafts.extend(_strip_helpers(raw))

    # 全批次原子前置校验
    errors = []
    for idx, q in enumerate(all_drafts):
        for p, code, snip in find_control_chars(q, 'batch[%d]' % idx):
            errors.append('%s 含控制字符 0x%02x（%s）' % (p, code, snip))

    seen_by_subj = {}
    by_subj_drafts = {}
    for q in all_drafts:
        sid = q.get('subject')
        if sid not in cqb.VALID_SUBJECTS:
            errors.append('[%s] subject 非法：%r' % (q.get('id'), sid))
            continue
        by_subj_drafts.setdefault(sid, []).append(q)
        if sid not in seen_by_subj:
            bank = existing_bank(sid)
            seen_by_subj[sid] = (
                {eq.get('id'): sid for eq in bank if eq.get('id')},
                {(eq.get('raw_paper_id'), str(eq.get('source_question'))): eq.get('id')
                 for eq in bank if eq.get('raw_paper_id') and eq.get('source_question') is not None},
                {},
            )
        seen_ids, seen_refs, seen_stems = seen_by_subj[sid]
        errs = cqb.validate_question(q, sid, kids_map.get(sid, set()), seen_ids, seen_stems)
        ref = (q.get('raw_paper_id'), str(q.get('source_question')))
        if ref in seen_refs:
            errs.append('[%s] 原卷题号 %s 已被 %s 引用' % (q.get('id'), ref[1], seen_refs[ref]))
        if errs:
            errors.extend(errs)
        else:
            seen_ids[q['id']] = 'batch'
            seen_refs[ref] = q['id']

    for sid, qs in by_subj_drafts.items():
        errors.extend(validate_build_schema(qs, sid))

    counts = kid_counts_all()
    batch_add = {}
    for q in all_drafts:
        kid = q.get('knowledge_id')
        if kid:
            batch_add[kid] = batch_add.get(kid, 0) + 1
    for q in all_drafts:
        kid = q.get('knowledge_id')
        if kid and counts.get(kid, 0) + batch_add.get(kid, 0) < 2:
            errors.append('[≥2不变量] %s 绑定 %s（合入后全库 %d 题 < 2）' % (
                q.get('id'), kid, counts.get(kid, 0) + batch_add.get(kid, 0)))

    if errors:
        print('❌ 批量预检未通过（共 %d 处错误，已中止写入题库）：' % len(errors))
        for e in errors[:30]:
            print('   - %s' % e)
        return 1

    _merge_validated_drafts(all_drafts)
    print('✅ 批量合入完成（共 %d 题）' % len(all_drafts))

    if args.finalize:
        touched_papers = []
        for tok in tokens:
            _sp, tpid = _resolve_scaffold_target(tok)
            if tpid and tpid not in touched_papers:
                touched_papers.append(tpid)
        for tpid in touched_papers:
            r_sync = subprocess.run(
                [sys.executable, '-X', 'utf8', 'tools/sync_transcript.py', '--paper', tpid, '--apply', '--allow-verdict-change'],
                cwd=ROOT,
            )
            if r_sync.returncode != 0:
                print('⚠️  [sync-transcript] %s 未完成自动同步（退出码 %d），交由门禁检查' % (tpid, r_sync.returncode))
        for title, cmd in [
            ('真题一键门禁', [sys.executable, '-X', 'utf8', 'tools/qbank_gate.py']),
            ('构建 questionBank5.js', [sys.executable, '-X', 'utf8', 'tools/build_question_bank.py']),
            ('同步文档事实锚点', [sys.executable, '-X', 'utf8', 'tools/check_repo_hygiene.py', '--sync-facts']),
        ]:
            print('\n▶ %s: %s' % (title, ' '.join(cmd[2:])))
            r = subprocess.run(cmd, cwd=ROOT)
            if r.returncode != 0:
                print('❌ %s 失败（退出码 %d）' % (title, r.returncode))
                return 1
        print('\n▶ 最新覆盖度缺口摘要:')
        cmd_gaps(argparse.Namespace(subject=None, detail=False))
        print('🎉 批量收口与构建同步全部通过！')
    return 0


def cmd_import_batch(args):
    """单文件批量直通入库：一个紧凑 JSON 跨卷自动补全 → 预检 → 同步 transcript → 原子合入（支持 --dry-run / --finalize）。"""
    with open(args.import_batch, encoding='utf-8') as f:
        payload = json.load(f)
    raw_items = payload.get('questions', payload) if isinstance(payload, dict) else payload
    if not isinstance(raw_items, list) or not raw_items:
        print('❌ 批量文件为空：%s' % args.import_batch)
        return 1

    # 按 paper_id 分组并自动补全机械字段
    grouped = {}
    errors = []
    for idx, item in enumerate(raw_items):
        if not isinstance(item, dict):
            errors.append('batch[%d] 不是对象' % idx)
            continue
        q = dict(item)
        pid = q.pop('paper_id', None) or q.get('raw_paper_id')
        if not pid:
            errors.append('batch[%d] 缺少 paper_id / raw_paper_id' % idx)
            continue
        q['raw_paper_id'] = pid
        grouped.setdefault(pid, []).append(q)

    if errors:
        print('❌ 批量文件格式错误：')
        for e in errors[:20]:
            print('   - %s' % e)
        return 1

    import raw_papers as rp
    expected_idx = rp._build_index_payload()
    need_idx = not os.path.isfile(rp.INDEX_FILE)
    if not need_idx:
        with open(rp.INDEX_FILE, encoding='utf-8') as f:
            need_idx = json.load(f) != expected_idx
    if need_idx and not args.dry_run:
        rp.cmd_index(args)

    cqb.RAW_PAPERS = cqb.load_raw_papers()
    kids_map, _base = cqb.load_subject_kids_and_counts()

    hydrated_by_paper = {}
    all_drafts = []
    for pid, items in grouped.items():
        pdir, manifest = _inject_manifest_for_paper(pid)
        if not manifest:
            errors.append('[%s] 未找到已归档原卷 manifest.json' % pid)
            continue
        use_raw_qnum = args.raw_qnum_id or any(x.get('_raw_qnum_id') for x in items)
        use_prefix = args.id_prefix or next((x.get('_id_prefix') for x in items if x.get('_id_prefix')), None)
        hydrated, ctrl_errs = hydrate_questions(items, manifest, id_prefix=use_prefix, raw_qnum_id=use_raw_qnum)
        for ce in ctrl_errs:
            errors.append('[%s] %s' % (pid, ce))
        cleaned = _strip_helpers(hydrated)
        hydrated_by_paper[pid] = (pdir, manifest, cleaned)
        all_drafts.extend(cleaned)

    # 原子强校验 + Schema 校验 + 查重 + ≥2 预检
    seen_by_subj = {}
    by_subj_drafts = {}
    for q in all_drafts:
        sid = q.get('subject')
        if sid not in cqb.VALID_SUBJECTS:
            errors.append('[%s] subject 非法：%r' % (q.get('id'), sid))
            continue
        by_subj_drafts.setdefault(sid, []).append(q)
        if sid not in seen_by_subj:
            bank = existing_bank(sid)
            seen_by_subj[sid] = (
                {eq.get('id'): sid for eq in bank if eq.get('id')},
                {(eq.get('raw_paper_id'), str(eq.get('source_question'))): eq.get('id')
                 for eq in bank if eq.get('raw_paper_id') and eq.get('source_question') is not None},
                {},
            )
        seen_ids, seen_refs, seen_stems = seen_by_subj[sid]
        errs = cqb.validate_question(q, sid, kids_map.get(sid, set()), seen_ids, seen_stems)
        ref = (q.get('raw_paper_id'), str(q.get('source_question')))
        if ref in seen_refs:
            errs.append('[%s] 原卷题号 %s 已被 %s 引用' % (q.get('id'), ref[1], seen_refs[ref]))
        if errs:
            errors.extend(errs)
        else:
            seen_ids[q['id']] = 'import_batch'
            seen_refs[ref] = q['id']

    for sid, qs in by_subj_drafts.items():
        errors.extend(validate_build_schema(qs, sid))

    counts = kid_counts_all()
    batch_add = {}
    for q in all_drafts:
        kid = q.get('knowledge_id')
        if kid:
            batch_add[kid] = batch_add.get(kid, 0) + 1
    for q in all_drafts:
        kid = q.get('knowledge_id')
        if kid and counts.get(kid, 0) + batch_add.get(kid, 0) < 2:
            errors.append('[≥2不变量] %s 绑定 %s（合入后全库 %d 题 < 2）' % (
                q.get('id'), kid, counts.get(kid, 0) + batch_add.get(kid, 0)))

    if errors:
        print('❌ --import-batch 预检未通过（共 %d 处错误，已中止写入）：' % len(errors))
        for e in errors[:30]:
            print('   - %s' % e)
        return 1

    if args.dry_run:
        print('✅ [--import-batch --dry-run] 预检通过：%d 份原卷共 %d 题（未写盘）' % (
            len(hydrated_by_paper), len(all_drafts)))
        for pid, (_pdir, _m, qs) in hydrated_by_paper.items():
            print('   · %-38s %d 题：%s' % (pid, len(qs), ', '.join(q['id'] for q in qs)))
        return 0

    import sync_transcript as st
    today = datetime.date.today().isoformat()
    for pid, (pdir, _manifest, qs) in hydrated_by_paper.items():
        spath = os.path.join(pdir, 'scaffold.json')
        with open(spath, 'w', encoding='utf-8', newline='\n') as f:
            json.dump({
                'paper_id': pid,
                'generated_by': 'tools/qbank_scaffold.py --import-batch',
                'generated_at': today,
                'questions': qs,
            }, f, ensure_ascii=False, indent=2)
            f.write('\n')
        action, msg, _summary = st.sync_from_scaffold(pid, apply=True)
        mark = {'apply': '✅', 'ok': '🔍', 'skip': '⏭️', 'blocked': '❌'}[action]
        print('%s [sync-transcript] %s: %s' % (mark, pid, msg))
        if action == 'blocked':
            return 1

    _merge_validated_drafts(all_drafts)
    print('✅ --import-batch 原子合入完成（%d 卷 %d 题）' % (len(hydrated_by_paper), len(all_drafts)))

    if args.finalize:
        for title, cmd in [
            ('同步原卷索引', [sys.executable, '-X', 'utf8', 'tools/raw_papers.py', '--index']),
            ('真题一键门禁', [sys.executable, '-X', 'utf8', 'tools/qbank_gate.py']),
            ('构建 questionBank5.js', [sys.executable, '-X', 'utf8', 'tools/build_question_bank.py']),
            ('同步文档事实锚点', [sys.executable, '-X', 'utf8', 'tools/check_repo_hygiene.py', '--sync-facts']),
        ]:
            print('\n▶ %s: %s' % (title, ' '.join(cmd[2:])))
            r = subprocess.run(cmd, cwd=ROOT)
            if r.returncode != 0:
                print('❌ %s 失败（退出码 %d）' % (title, r.returncode))
                return 1
        print('\n▶ 最新覆盖度缺口摘要:')
        cmd_gaps(argparse.Namespace(subject=None, detail=False))
        print('🎉 --import-batch 全链路收口通过！')
    return 0


def main():
    parser = argparse.ArgumentParser(description='题库条目脚手架（预填 + 补全 + 沙盒校验 + 批量合并）')
    parser.add_argument('--paper', help='原卷 paper_id（生成草稿用，或配合 --hydrate）')
    parser.add_argument('--questions', help='题号范围，如 1-10,12')
    parser.add_argument('--type', choices=['mcq', 'multi_mcq', 'fill', 'open'], default='mcq', help='默认题型（默认 mcq）')
    parser.add_argument('--id-prefix', help='覆盖自动生成的题目 ID 前缀，如 MOCK-FZM2CHEM-2025')
    parser.add_argument('--raw-qnum-id', action='store_true', help='英语不减 20 直接按原题号编号')
    parser.add_argument('--from-pending', action='store_true', help='从原卷目录 pending.json 暂存区生成（保留已转录文本）')
    parser.add_argument('--no-prefill', action='store_true', help='关闭原文自动切题与答案预填')
    parser.add_argument('--no-candidates', action='store_true', help='关闭知识点候选推荐')
    parser.add_argument('--cards', choices=cqb.VALID_SUBJECTS, help='输出该学科紧凑知识点索引（含全库题量与安全标记）')
    parser.add_argument('--gaps', action='store_true', help='输出五科（或 --subject 指定学科）当前 [0] 与 [1] must 缺口')
    parser.add_argument('--subject', choices=cqb.VALID_SUBJECTS, help='配合 --gaps 过滤单个学科')
    parser.add_argument('--detail', action='store_true', help='配合 --gaps 展开输出全部缺口卡片明细')
    parser.add_argument('--scan-local', choices=cqb.VALID_SUBJECTS, help='扫描本地未入库原卷并匹配缺口知识点')
    parser.add_argument('--min-score', type=float, default=0.16, help='配合 --scan-local 的最小匹配分阈值（默认 0.16）')
    parser.add_argument('--top', type=int, default=3, help='配合 --scan-local 每个缺口展示前 N 条（默认 3）')
    parser.add_argument('--filter', help='知识点索引过滤关键词')
    parser.add_argument('--hydrate', help='精简草稿自动补全机械字段（chapter/section/option_ids/source/id/meta）')
    parser.add_argument('--out', help='配合 --hydrate，输出到指定文件（默认原地更新）')
    parser.add_argument('--verify-scaffold', help='并发 Worker 沙盒只读校验（scaffold.json 路径或 paper_id）')
    parser.add_argument('--sync-transcript', action='store_true', help='配合 --verify-scaffold，先同步本卷 transcript.txt 与锚点')
    parser.add_argument('--allow-existing', action='store_true', help='配合 --verify-scaffold，忽略与本卷已入库题目的重复检查')
    parser.add_argument('--merge', help='把填齐的草稿 JSON 校验后追加进题库模块（含 ≥2 预检）')
    parser.add_argument('--merge-batch', nargs='+', help='Coordinator 批量原子合并多个 scaffold.json 或 paper_id')
    parser.add_argument('--import-batch', help='单文件跨卷直通入库（自动补全 + 强校验 + 同步 transcript + 原子合入）')
    parser.add_argument('--dry-run', action='store_true', help='配合 --import-batch，只跑全套预检不写盘')
    parser.add_argument('--finalize', action='store_true', help='配合 --merge-batch / --import-batch，合并后自动跑门禁 + 构建 + --sync-facts + 缺口摘要')
    args = parser.parse_args()
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    if args.gaps:
        return cmd_gaps(args)
    if args.scan_local:
        return cmd_scan_local(args)
    if args.cards:
        return cmd_cards(args)
    if args.import_batch:
        return cmd_import_batch(args)
    if args.hydrate:
        return cmd_hydrate(args)
    if args.verify_scaffold:
        return cmd_verify_scaffold(args)
    if args.merge_batch:
        return cmd_merge_batch(args)
    if args.merge:
        return cmd_merge(args)
    if args.paper:
        return cmd_generate(args)
    parser.error('需要 --paper / --cards / --hydrate / --verify-scaffold / --merge / --merge-batch 之一')


if __name__ == '__main__':
    sys.exit(main())