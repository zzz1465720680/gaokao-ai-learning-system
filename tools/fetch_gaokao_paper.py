#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
tools/fetch_gaokao_paper.py — 掌上高考按题 detail JSON 采集器（docs/28 §3 优先通道）。

公开静态 JSON 与 CDN 图片，无需登录；不绕过任何权限（红线见 docs/28 §3）。
通道边界：仅部分高考卷存在 detail JSON；列表无质检/模拟分类；答案为第三方提供，
入库时 answer_source 只能标 unofficial，且须逐题独立复核（docs/29 §6.1）。

功能：
1. --list：列出真题库卷目（data 按年份分组），--province 35 过滤福建适用卷。
2. --id <detail_id> --paper <paper_id>：下载按题 JSON，逐题落盘原卷图 qNN.png、
   汇总 answers.txt、保存原始 JSON 存证，并创建/更新 manifest.json（真实 URL、
   sha256、bytes）。已有文件默认跳过，--force 重下。

下载后仍需人工：逐题转录题干/选项（图片文字不能自动入库）、裁图、绑定 knowledge_id、
独立复核答案。接 qbank_scaffold.py → sync_transcript.py → qbank_gate.py。

用法：
    python -X utf8 tools/fetch_gaokao_paper.py --list --year 2025 --province 35
    python -X utf8 tools/fetch_gaokao_paper.py --id 641 --paper 2025-fujian-gaokao-physics
"""

import argparse
import datetime
import glob
import hashlib
import html
import json
import os
import re
import sys
import time
import urllib.request

from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(ROOT, 'content', 'raw_papers')
CACHE_DIR = os.path.join(ROOT, 'tmp', 'gkcx_cache')
BASE = 'https://static-gkcx.gaokao.cn/www/2.0/json/paper'
SUBJECT_BY_NAME = {
    '物理': 'physics', '化学': 'chemistry', '生物': 'biology', '生物学': 'biology',
    '数学': 'math', '数学（理）': 'math', '数学（文）': 'math', '理科数学': 'math', '文科数学': 'math',
    '英语': 'english',
}
UA = {'User-Agent': 'Mozilla/5.0 (gaokao-study-system; local-only)'}
PROVINCE_CATALOGS = [
    '11', '12', '13', '14', '15', '21', '22', '23', '31', '32', '33', '34', '35', '36', '37',
    '41', '42', '43', '44', '45', '46', '50', '51', '52', '53', '54', '61', '62', '63', '64', '65',
]
SLUG_TO_REGION = {
    'fujian': '福建', 'national': '全国',
    'national_1': '全国卷I', 'national_2': '全国卷II', 'national_3': '全国卷III',
    'national_1_wen': '全国卷I(文)', 'national_2_wen': '全国卷II(文)', 'national_3_wen': '全国卷III(文)',
    'national_jia': '全国甲卷', 'national_yi': '全国乙卷',
    'national_jia_wen': '全国甲卷(文)', 'national_yi_wen': '全国乙卷(文)',
    'national_xkb': '新课标卷', 'national_xkb1': '全国新高考I卷', 'national_xkb2': '全国新高考II卷',
    'beijing': '北京', 'tianjin': '天津', 'shanghai': '上海', 'chongqing': '重庆',
    'zhejiang': '浙江', 'jiangsu': '江苏', 'guangdong': '广东', 'shandong': '山东',
    'hebei': '河北', 'henan': '河南', 'hubei': '湖北', 'hunan': '湖南',
    'liaoning': '辽宁', 'jiangxi': '江西', 'sichuan': '四川', 'shanxi': '山西',
    'shaanxi': '陕西', 'anhui': '安徽', 'guangxi': '广西', 'hainan': '海南',
    'yunnan': '云南', 'guizhou': '贵州', 'gansu': '甘肃', 'jilin': '吉林',
    'heilongjiang': '黑龙江', 'neimenggu': '内蒙古', 'qinghai': '青海',
    'ningxia': '宁夏', 'xinjiang': '新疆', 'xizang': '西藏',
    'heijiliaomeng': '黑吉辽蒙', 'shanjinqingning': '陕晋青宁',
}
PAPER_TYPE_TO_SLUG = [
    ('全国新高考II卷', 'national_xkb2'), ('新课标II卷', 'national_xkb2'),
    ('全国新高考I卷', 'national_xkb1'), ('新课标I卷', 'national_xkb1'),
    ('新课标卷', 'national_xkb'),
    ('全国甲卷', 'national_jia'), ('全国乙卷', 'national_yi'),
    ('全国卷III', 'national_3'), ('全国卷II', 'national_2'), ('全国二卷', 'national_2'),
    ('全国卷I', 'national_1'), ('全国一卷', 'national_1'),
    ('黑吉辽蒙', 'heijiliaomeng'), ('陕晋青宁', 'shanjinqingning'),
    ('黑龙江', 'heilongjiang'), ('内蒙古', 'neimenggu'),
    ('福建', 'fujian'), ('北京', 'beijing'), ('天津', 'tianjin'), ('上海', 'shanghai'),
    ('重庆', 'chongqing'), ('浙江', 'zhejiang'), ('江苏', 'jiangsu'), ('广东', 'guangdong'),
    ('山东', 'shandong'), ('河北', 'hebei'), ('河南', 'henan'), ('湖北', 'hubei'),
    ('湖南', 'hunan'), ('辽宁', 'liaoning'), ('江西', 'jiangxi'), ('四川', 'sichuan'),
    ('山西', 'shanxi'), ('陕西', 'shaanxi'), ('安徽', 'anhui'), ('广西', 'guangxi'),
    ('海南', 'hainan'), ('云南', 'yunnan'), ('贵州', 'guizhou'), ('甘肃', 'gansu'),
    ('吉林', 'jilin'), ('青海', 'qinghai'), ('宁夏', 'ningxia'), ('新疆', 'xinjiang'),
    ('西藏', 'xizang'),
]


def suggest_paper_id(year, paper_type_name, subject, subject_name=''):
    pt = paper_type_name or ''
    slug = 'national'
    for key, s in PAPER_TYPE_TO_SLUG:
        if key in pt:
            slug = s
            break
    if subject == 'math' and ('文' in (subject_name or '')):
        slug = slug + '_wen'
    return '%s-%s-gaokao-%s' % (year, slug, subject)


def infer_region(paper_id, paper_type_name=''):
    """优先从 paper_id 地区段或 paper_type_name 精确识别中文地区名，避免误填「全国」。"""
    parts = (paper_id or '').split('-')
    slug = parts[1] if len(parts) >= 4 else ''
    if slug in SLUG_TO_REGION:
        return SLUG_TO_REGION[slug]
    if slug.endswith('_wen') and slug[:-4] in SLUG_TO_REGION:
        return SLUG_TO_REGION[slug[:-4]] + '(文)'
    pt = paper_type_name or ''
    for key, s in PAPER_TYPE_TO_SLUG:
        if key in pt and s in SLUG_TO_REGION:
            return SLUG_TO_REGION[s]
    return '全国'


def parse_qnum_filter(spec):
    if not spec:
        return None
    nums = set()
    for part in str(spec).split(','):
        part = part.strip()
        if not part:
            continue
        if '-' in part:
            a, b = part.split('-', 1)
            nums.update(range(int(a), int(b) + 1))
        else:
            nums.add(int(part))
    return nums


def build_inspect_sheet(paper_dir, paper_id, rel_paths):
    """把本批抓到的 PNG/JPG 统一铺到白底看图板上（解决透明底变黑问题）。"""
    if not rel_paths:
        return None
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        return None
    loaded = []
    for rel in rel_paths:
        p = os.path.join(paper_dir, rel)
        if not os.path.isfile(p):
            continue
        try:
            im = Image.open(p).convert('RGBA')
            bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
            bg.paste(im, (0, 0), im)
            rgb = bg.convert('RGB')
            if rgb.width > 960:
                nh = int(rgb.height * 960 / rgb.width)
                rgb = rgb.resize((960, nh), Image.Resampling.LANCZOS)
            loaded.append((rel, im.size, rgb))
        except Exception:
            continue
    if not loaded:
        return None
    w = max(im.width for _, _, im in loaded) + 170
    h = sum(im.height + 20 for _, _, im in loaded) + 20
    canvas = Image.new('RGB', (w, h), (255, 255, 255))
    draw = ImageDraw.Draw(canvas)
    y = 10
    for rel, (ow, oh), im in loaded:
        kind = 'formula' if (ow <= 130 and oh <= 55) else 'fig'
        draw.text((8, y), '%s\n(%dx%d %s)' % (rel, ow, oh, kind), fill=(180, 0, 0))
        canvas.paste(im, (155, y))
        y += im.height + 20
    out_dir = os.path.join(ROOT, 'tmp', 'raw_preview', paper_id)
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, 'inspect_sheet.png')
    canvas.save(out_path)
    return out_path


def http_get(url, timeout=40):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def get_json(url):
    data = json.loads(http_get(url).decode('utf-8'))
    if data.get('code') != '0000':
        raise RuntimeError('接口返回非 0000：%s' % data.get('message'))
    return data['data']


def strip_html(fragment):
    return html.unescape(re.sub(r'<[^>]+>', '', fragment or '')).strip()


def sha256_bytes(payload):
    return hashlib.sha256(payload).hexdigest()


def find_paper_dir(paper_id):
    for path in glob.glob(os.path.join(RAW_DIR, '*', '*', 'manifest.json')):
        if os.path.basename(os.path.dirname(path)) == paper_id:
            return os.path.dirname(path)
    return None


def file_entry(paper_dir, rel, payload):
    return {'path': rel, 'sha256': sha256_bytes(payload), 'bytes': len(payload), 'role': 'source'}


def cmd_list(args):
    prov = args.province or '35'
    codes = PROVINCE_CATALOGS if prov == 'all' else [prov]
    seen = {}
    for code in codes:
        try:
            data = get_json('%s/%s_rehearsal.json' % (BASE, code))
        except Exception:
            continue
        for yr, arr in data.items():
            for item in arr:
                seen.setdefault(item.get('id'), (yr, item))
    years = [args.year] if args.year else sorted({yr for yr, _ in seen.values()}, reverse=True)
    print('id\tyear\tsubject\tpaper_type\tprovince_count')
    total = 0
    for year in years:
        for pid, (yr, item) in sorted(seen.items()):
            if yr != year:
                continue
            provinces = item.get('province') or []
            if prov != 'all' and args.province and int(args.province) not in provinces:
                continue
            print('%s\t%s\t%s\t%s\t%d' % (pid, year, item.get('subject_name'),
                                          item.get('paper_type_name'), len(provinces)))
            total += 1
    print('-' * 60)
    print('共 %d 份（--province all 可查全国15+考区；含理综需抓取时配合 --subject）' % total)
    return 0


def cmd_probe(args):
    """批量探测列表候选的 detail JSON 可用性，输出可抓取清单（默认跳过已入库同学科同年卷）。"""
    prov = args.province or '35'
    data = get_json('%s/%s_rehearsal.json' % (BASE, '35' if prov == 'all' else prov))
    ingested = set()
    idx_path = os.path.join(RAW_DIR, 'index.json')
    if os.path.isfile(idx_path):
        with open(idx_path, encoding='utf-8') as f:
            for p in json.load(f).get('papers', []):
                ingested.add((p.get('subject'), p.get('year')))
    years = [args.year] if args.year else sorted(data.keys(), reverse=True)
    print('id\tyear\tsubject\t题数\t图数\t有答案\t判定\t建议paper_id')
    fetchable = 0
    for year in years:
        for item in data.get(year, []):
            sname = item.get('subject_name') or ''
            subject = SUBJECT_BY_NAME.get(sname)
            if not subject and args.include_lizong and ('综合（理）' in sname or '理综' in sname):
                subject = args.subject or 'physics'
            if not subject:
                continue
            if args.subject and subject != args.subject:
                continue
            provinces = item.get('province') or []
            if args.province and args.province != 'all' and int(args.province) not in provinces:
                continue
            if not args.all and (subject, int(year)) in ingested:
                continue
            pid = item.get('id')
            pt = item.get('paper_type_name') or ''
            region_slug = next((k for k, v in SLUG_TO_REGION.items() if v != '全国' and v in pt), 'national')
            suggest = '%s-%s-gaokao-%s' % (year, region_slug, subject)
            try:
                d = get_json('%s/detail/%s.json' % (BASE, pid))
                qs = d.get('paper') or []
                n_img = sum(len(re.findall(r'<img', q.get('question') or '')) for q in qs)
                n_ans = sum(1 for q in qs if strip_html(q.get('answer')))
                verdict = '可抓取' if qs and n_img else ('部分（无图）' if qs else '空/不存在')
                if verdict == '可抓取':
                    fetchable += 1
                print('%s\t%s\t%s\t%d\t%d\t%d\t%s\t%s' % (
                    pid, year, sname, len(qs), n_img, n_ans, verdict, suggest))
            except Exception as exc:
                print('%s\t%s\t%s\t-\t-\t-\t探测失败:%s\t%s' % (
                    pid, year, sname, str(exc)[:40], suggest))
            time.sleep(0.2)
    print('-' * 70)
    print('可抓取 %d 份；抓取：python -X utf8 tools/fetch_gaokao_paper.py --id <id> --paper <建议paper_id>' % fetchable)
    return 0


def cmd_fetch(args):
    url = '%s/detail/%s.json' % (BASE, args.id)
    print('下载按题 JSON：%s' % url)
    data = get_json(url)
    questions = data.get('paper') or []
    if not questions:
        print('❌ 该卷 detail JSON 无题目（可能不存在或为空），换渠道（docs/28 §3）')
        return 1
    sname = data.get('subject_name') or ''
    subject = SUBJECT_BY_NAME.get(sname)
    if not subject and ('理' in sname or '综合' in sname):
        # 理综卷允许从 --subject 或 --paper 末尾学科段推导归档学科
        m_sub = re.search(r'-(physics|chemistry|biology|math|english)$', args.paper)
        subject = args.subject or (m_sub.group(1) if m_sub else None)
    if args.subject:
        subject = args.subject
    if not subject:
        print('❌ 无法识别学科：%r（若为理综请通过 --paper ...-<学科> 或 --subject 指定）' % sname)
        return 1

    paper_dir = find_paper_dir(args.paper)
    if paper_dir is None:
        paper_dir = os.path.join(RAW_DIR, subject, args.paper)
        os.makedirs(paper_dir, exist_ok=True)
        print('新建原卷目录：%s' % os.path.relpath(paper_dir, ROOT))
    today = datetime.date.today().isoformat()
    new_files = []

    def save(rel, payload):
        full = os.path.join(paper_dir, rel)
        if os.path.isfile(full) and not args.force:
            with open(full, 'rb') as f:
                payload = f.read()
            print('  ⏭️  已存在跳过：%s' % rel)
        else:
            with open(full, 'wb') as f:
                f.write(payload)
        new_files.append(file_entry(paper_dir, rel, payload))

    raw_rel = 'gaokao-detail-%s.json' % args.id
    save(raw_rel, json.dumps(data, ensure_ascii=False, indent=2).encode('utf-8'))

    answer_lines = [
        '%s年%s%s 参考答案（掌上高考按题 JSON id=%s，第三方答案，非官方）' % (
            data.get('year'), data.get('paper_type_name'), data.get('subject_name'), args.id),
        '来源：%s' % url,
        '抓取日期：%s' % today,
        '说明：答案仅供独立复核参考，入库 answer_source=unofficial；空答案写「未获取」，不得补写。',
        '',
    ]
    q_filter = parse_qnum_filter(args.questions)
    downloaded_imgs = []
    n_img, n_ans = 0, 0
    for idx, q in enumerate(questions, 1):
        want_img = (not args.no_images) and (q_filter is None or idx in q_filter)
        if want_img:
            imgs = re.findall(r'<img[^>]+src="([^"]+)"', q.get('question') or '')
            for k, img_url in enumerate(imgs, 1):
                rel = 'q%02d.png' % idx if len(imgs) == 1 else 'q%02d-%d.png' % (idx, k)
                try:
                    save(rel, http_get(img_url))
                    downloaded_imgs.append(rel)
                    n_img += 1
                except Exception as exc:
                    print('  ❌ 图片下载失败 q%02d：%s' % (idx, exc))
        ans = strip_html(q.get('answer'))
        checked = ''.join(o.get('label', '') for o in (q.get('answer_options') or [])
                          if o.get('is_checked') == 1)
        if ans and checked and ans != checked:
            ans += '（选项标记：%s，与答案文本不一致，须复核）' % checked
        if ans:
            n_ans += 1
        answer_lines.append('%d. %s' % (idx, ans or '未获取'))
    answers_rel = 'answers.txt'
    save(answers_rel, ('\n'.join(answer_lines) + '\n').encode('utf-8'))

    # manifest：更新或创建
    manifest_path = os.path.join(paper_dir, 'manifest.json')
    if os.path.isfile(manifest_path):
        with open(manifest_path, encoding='utf-8') as f:
            manifest = json.load(f)
    else:
        region = infer_region(args.paper, data.get('paper_type_name') or '')
        manifest = {
            'schema_version': 'raw-paper-v1',
            'paper_id': args.paper,
            'subject': subject,
            'title': '%s年%s%s' % (data.get('year'), data.get('paper_type_name'), data.get('subject_name')),
            'year': int(data.get('year')),
            'region': region,
            'exam_type': 'gaokao',
            'source_pages': [],
            'files': [],
            'status': 'unverified',
        }
    pages = manifest.setdefault('source_pages', [])
    if not any(p.get('url') == url for p in pages):
        pages.append({'url': url, 'site': '掌上高考按题 JSON（static-gkcx.gaokao.cn）',
                      'retrieved_at': today,
                      'note': '按题数据 id=%s：题干为原卷图直链，答案为第三方；空答案见 answers.txt' % args.id})
    files = manifest.setdefault('files', [])
    by_path = {f.get('path'): f for f in files if isinstance(f, dict)}
    for entry in new_files:
        if entry['path'] in by_path:
            # 保留已有条目的 role（role=paper 主文件参与跨卷查重，不能被覆盖）
            by_path[entry['path']].update({k: v for k, v in entry.items() if k != 'role'})
        else:
            files.append(entry)
    extraction = manifest.setdefault('extraction', {})
    extraction['question_count'] = len(questions)
    extraction['has_answers'] = n_ans > 0
    with open(manifest_path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write('\n')

    print('-' * 60)
    print('✅ %s（region=%s）：%d 题，下载图片 %d 张，有答案 %d 题（空答案 %d 题）' % (
        args.paper, manifest.get('region'), len(questions), n_img, n_ans, len(questions) - n_ans))
    if args.sheet and downloaded_imgs:
        sheet = build_inspect_sheet(paper_dir, args.paper, downloaded_imgs)
        if sheet:
            print('🖼️  白底看图拼板已生成：%s' % os.path.relpath(sheet, ROOT))
    print('下一步：qbank_scaffold.py --paper %s --questions …（已自动支持从 detail JSON 预填文本与选项）' % args.paper)
    print('        → 选 knowledge_id 补解析 → --verify-scaffold --sync-transcript → --merge-batch --finalize')
    print('⚠️  图片为缩略图直链，上下标易误读：看图板核对后再正式合并（docs/29 §8）。')
    return 0


GAP_PRECISION_KEYWORDS = {
    # Physics
    'PHY-MECH-0018': ['小船', '渡河', '河宽', '船速', '水流速度', '静水'],
    'PHY-EM-0034': ['回旋加速器', 'D形盒', 'D型盒', '高频交流'],
    'PHY-THERM-0001': ['阿伏加德罗', '摩尔质量', '摩尔体积', '分子数', '分子体积', 'NA'],
    'PHY-WAVE-0012': ['驻波', '波节', '波腹'],
    'PHY-WAVE-0013': ['衍射', '障碍物', '缝宽', '明显衍射'],
    'PHY-WAVE-0015': ['机械波', '反射', '折射', '介质分界', '波速比', '浅水', '深水'],
    'PHY-MOD-0016': ['红移', '哈勃', '大爆炸', '宇宙微波背景', '宇宙膨胀'],
    'PHY-EXP-0019': ['注射器', '压强传感器', '等温变化', '玻意耳', '软管', '封闭气体'],
    'PHY-SYN-0008': ['斜面', '静摩擦', '最大静摩擦', '推力', '刚好不滑动', '恰好下滑'],
    'PHY-EM-0001': ['起电', '元电荷', '静电感应', '电荷守恒', '验电器', '摩擦起电'],
    'PHY-EM-0047': ['自感', '闪亮', '断电', '线圈', '闭合瞬间', '断开瞬间'],
    'PHY-THERM-0015': ['热力学第二定律', '第二类永动机', '热机', '不可逆', '效率不可能', '熵'],
    'PHY-OPT-0010': ['激光', '全息', '单色性', '相干性', '平行度'],
    'PHY-MOD-0006': ['卢瑟福', '金箔', '核式结构', '粒子散射', 'α粒子'],
    'PHY-EXP-0006': ['平行四边形定则', '弹簧测力计', '橡皮条', '橡皮筋', '合力'],
    'PHY-EXP-0020': ['油膜', '油酸', '分子直径', '爽身粉', '痱子粉'],
    'PHY-EXP-0022': ['楞次定律', '螺线管', '灵敏电流计', '插入', '拔出', '磁铁'],
    'PHY-EXP-0025': ['向心力演示器', '塔轮', '标尺', '控制变量', '向心力'],
    # Chemistry
    'CHEM-BASE-0010': ['质量分数', '物质的量浓度', '密度', 'mol·L', 'mol/L', '配制', '浓硫酸', '浓盐酸'],
    'CHEM-PRIN-0023': ['pH', '稀释', '强酸', '强碱', '等体积混合', '稀释10倍', '混合后溶液'],
    # Biology
    'BIO-EXPT-0015': ['生态瓶', '生态缸', '封闭', '生态系统的稳定性', '小鱼', '水草'],
    'BIO-EXPT-0013': ['标准曲线', '空白对照', '吸光度', '比色', 'OD值', '标准品'],
    # Math
    'MATH-LOGIC-0006': ['空集', '子集', '包含', '真子集', '⊆', '取值范围'],
    'MATH-FUNC-0018': ['二分法', '零点所在区间', '近似解', '精确度'],
    'MATH-SEQ-0008': ['倒数', '分式递推', 'an+1', '1/a'],
    'MATH-GEO-0018': ['斜二测', '直观图', '水平放置', '平面图形'],
    'MATH-VEC-0005': ['投影向量', '投影数量', '上的投影', '方向上的投影'],
    'MATH-PROB-0011': ['超几何', '不放回', '从中任取', '随机抽取', '分布列'],
    'MATH-STAT-0008': ['回归方程', '最小二乘', '残差', '相关系数', '线性回归', '经验回归'],
    # English special grammar/writing
    'GRAM-0016': ["doesn't he", "isn't it", "didn't", "aren't", "won't", "can't", "haven't", "hasn't", "shall we", "will you"],
    'GRAM-0017': ['how long', 'how soon', 'how often', 'how far', 'what makes', 'which one', 'whether'],
    'GRAM-0107': ['regret', 'remember', 'forget', 'stop', 'try', 'mean'],
    'WRITE-0011': ['notice', '通知', '改期', '推迟', 'postpone', 'reschedule', '调整', '变更'],
    'WRITE-0017': ['what ', 'that ', 'whether ', 'why ', '名词性从句', '宾语从句', '主语从句'],
    'WRITE-0019': ['only ', 'never ', 'not only', 'seldom', 'hardly', '倒装'],
    'WRITE-0038': ['图表', '柱状图', '饼图', '折线图', '表格', '调查', 'chart', 'graph', 'survey', '%'],
    'VOC-0035': ['made of', 'made from', 'made into', 'made up of'],
}

LIZONG_OTHER_HINTS = {
    'physics': ['化学方程式', '物质的量', '元素周期', '有机', '反应热', '离子方程式', '细胞', '基因', '染色体', '生态', '光合作用', 'DNA', 'RNA', '种群', '激素'],
    'chemistry': ['匀变速', '电场', '磁场', '安培力', '洛伦兹力', '光电效应', '牛顿第二', '万有引力', '细胞', '基因', '染色体', '光合作用', 'DNA', 'RNA', '种群', '神经递质'],
    'biology': ['化学方程式', '离子方程式', '元素周期', '有机合成', '匀变速', '电场', '磁场', '安培力', '洛伦兹力', '光电效应', '万有引力'],
}


def fetch_31prov_catalog(refresh=False):
    os.makedirs(CACHE_DIR, exist_ok=True)
    cache_path = os.path.join(CACHE_DIR, 'catalog_31prov.json')
    if not refresh and os.path.isfile(cache_path):
        age = time.time() - os.path.getmtime(cache_path)
        if age < 86400:
            with open(cache_path, encoding='utf-8') as f:
                return json.load(f)

    def _one(code):
        try:
            return code, get_json('%s/%s_rehearsal.json' % (BASE, code))
        except Exception:
            return code, {}

    seen = {}
    with ThreadPoolExecutor(max_workers=12) as ex:
        for _code, data in ex.map(_one, PROVINCE_CATALOGS):
            if not isinstance(data, dict):
                continue
            for yr, arr in data.items():
                if not isinstance(arr, list):
                    continue
                for it in arr:
                    eid = str(it.get('id') or '')
                    if eid and eid not in seen:
                        seen[eid] = {
                            'id': eid,
                            'year': str(yr),
                            'subject_name': it.get('subject_name') or '',
                            'paper_type_name': it.get('paper_type_name') or '',
                            'provinces': it.get('province') or [],
                        }
    rows = sorted(seen.values(), key=lambda x: (x['year'], x['id']), reverse=True)
    with open(cache_path, 'w', encoding='utf-8') as f:
        json.dump(rows, f, ensure_ascii=False, indent=2)
    return rows


def load_or_fetch_detail(gkcx_id, local_detail_map=None, refresh=False):
    eid = str(gkcx_id)
    if local_detail_map and eid in local_detail_map:
        try:
            with open(local_detail_map[eid][1], encoding='utf-8') as f:
                return json.load(f)
        except Exception:
            pass
    os.makedirs(CACHE_DIR, exist_ok=True)
    cpath = os.path.join(CACHE_DIR, 'detail_%s.json' % eid)
    if not refresh and os.path.isfile(cpath):
        try:
            with open(cpath, encoding='utf-8') as f:
                return json.load(f)
        except Exception:
            pass
    try:
        data = get_json('%s/detail/%s.json' % (BASE, eid))
        with open(cpath, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False)
        return data
    except Exception:
        return None


def _extract_gap_terms(subject, kid, title):
    if kid in GAP_PRECISION_KEYWORDS:
        return GAP_PRECISION_KEYWORDS[kid]
    if subject == 'english' and kid.startswith('VOC-'):
        words = [w.lower() for w in re.findall(r'[A-Za-z][A-Za-z\-]{1,}', title)
                 if w.lower() not in ('of', 'be', 'in', 'to', 'a', 'the', 'and', 'or')]
        return words
    # 中文标题按标点切核心词组
    parts = [p.strip() for p in re.split(r'[·、，,：:（）()与和及的/；;\s]+', title) if len(p.strip()) >= 2]
    return parts


def score_remote_question(subject, kid, title, terms, stem, opts_text, ans_text, bigram_fn=None):
    """对单道远端/本地题打分（精确关键词 + 英语选项/下划线命中 + bigram 兜底）。"""
    full = '%s %s %s' % (stem, opts_text, ans_text)
    full_lo = full.lower()
    opts_lo = (opts_text or '').lower()
    score = 0.0
    matched = []
    if subject == 'english' and kid.startswith('VOC-'):
        for w in terms:
            pat = r'\b' + re.escape(w) + r'(?:s|es|ed|ing)?\b' if re.match(r'^[a-z]+$', w) else re.escape(w)
            in_opt = bool(re.search(pat, opts_lo))
            in_quoted = bool(re.search(r'["“\']' + pat + r'["”\']', full_lo)) or (
                ('underlined' in full_lo or 'mean' in full_lo or 'closest' in full_lo) and bool(re.search(pat, full_lo))
            )
            if in_opt:
                score += 0.65
                matched.append(w + '(opt)')
            elif in_quoted:
                score += 0.50
                matched.append(w + '(stem)')
        return round(score, 3), matched

    for t in terms:
        if not t:
            continue
        if re.match(r'^[A-Za-z\'\s\-]+$', t):
            pat = r'\b' + re.escape(t.lower()) + r'\b' if ' ' not in t and "'" not in t else re.escape(t.lower())
            if re.search(pat, full_lo):
                score += 0.45
                matched.append(t)
        else:
            if t in full:
                score += 0.42 if len(t) >= 3 else 0.25
                matched.append(t)
    if bigram_fn and score == 0.0:
        s_bg = bigram_fn(stem + ' ' + opts_text)
        t_bg = bigram_fn(title)
        if s_bg and t_bg:
            ov = len(s_bg & t_bg)
            if ov >= 2:
                score = round(ov / ((len(s_bg) * len(t_bg)) ** 0.5), 3)
    return round(score, 3), matched


def cmd_scan_remote(args):
    """并发缓存并扫描全国31省掌上高考 detail JSON，精准命中当前缺口知识点。"""
    if not args.subject:
        print('❌ --scan-remote 必须指定 --subject <physics|chemistry|biology|math|english>')
        return 1
    subject = args.subject
    sys.path.insert(0, os.path.join(ROOT, 'tools'))
    import qbank_scaffold as qs_mod

    gap_info = qs_mod.compute_qbank_gaps([subject])[subject]
    target_gaps = []
    for c in gap_info['zeros']:
        kid, imp, title = c['id'], c['importance'], c['title']
        if subject == 'english' and kid.startswith(('STRAT-', 'COMP-', 'FILL-0014', 'CLOZE-0010', 'READ-0022', 'WRITE-0033')):
            continue
        target_gaps.append((0, kid, imp, title, _extract_gap_terms(subject, kid, title)))
    for c in gap_info['must1']:
        kid, imp, title = c['id'], c['importance'], c['title']
        target_gaps.append((1, kid, imp, title, _extract_gap_terms(subject, kid, title)))

    if not target_gaps:
        print('🎉 %s 已无剩余缺口！' % subject)
        return 0

    # 收集本地已有 gkcx detail：同科归属 local_pid，跨科（如理综）仅复用本地 JSON 缓存不混用 paper_id
    local_same_subj = {}
    local_any_cache = {}
    for path in glob.glob(os.path.join(RAW_DIR, '*', '*', 'gaokao-detail-*.json')):
        m = re.search(r'gaokao-detail-(\d+)\.json$', path)
        if m:
            pid = os.path.basename(os.path.dirname(path))
            subj_dir = os.path.basename(os.path.dirname(os.path.dirname(path)))
            local_any_cache[m.group(1)] = (pid, path)
            if subj_dir == subject:
                local_same_subj[m.group(1)] = (pid, path)
    ingested_refs = set()
    for path in glob.glob(os.path.join(ROOT, 'content', 'question_bank', subject, '*.json')):
        if os.path.basename(path).startswith('_'):
            continue
        try:
            d = json.load(open(path, encoding='utf-8'))
            for q in (d.get('questions', d) if isinstance(d, dict) else d):
                if isinstance(q, dict) and q.get('raw_paper_id') and q.get('source_question') is not None:
                    ingested_refs.add((q['raw_paper_id'], str(q['source_question'])))
        except Exception:
            continue

    catalog = fetch_31prov_catalog(refresh=args.refresh)
    wanted_papers = []
    for item in catalog:
        sn = item.get('subject_name') or ''
        mapped = SUBJECT_BY_NAME.get(sn)
        is_lizong = ('综合（理）' in sn or '理综' in sn)
        if mapped == subject or (is_lizong and subject in ('physics', 'chemistry', 'biology')):
            if args.year and str(item.get('year')) != str(args.year):
                continue
            wanted_papers.append(item)

    print('🌐 扫描全国31省掌上高考 %s 候选卷：%d 份（含理综=%s），目标缺口 %d 个（[0]:%d, [1]must:%d）...' % (
        subject, len(wanted_papers), subject in ('physics', 'chemistry', 'biology'),
        len(target_gaps), sum(1 for x in target_gaps if x[0] == 0), sum(1 for x in target_gaps if x[0] == 1)))

    # 并发加载/缓存 detail JSON（不下载图片）
    details = {}
    def _load(it):
        return it['id'], load_or_fetch_detail(it['id'], local_any_cache, refresh=args.refresh)

    with ThreadPoolExecutor(max_workers=12) as ex:
        for eid, data in ex.map(_load, wanted_papers):
            if data and (data.get('paper') or []):
                details[eid] = data

    print('📦 成功读取 %d/%d 份有效 detail JSON（缓存于 tmp/gkcx_cache/）' % (len(details), len(wanted_papers)))

    other_hints = LIZONG_OTHER_HINTS.get(subject, [])
    hits_by_gap = {kid: [] for _, kid, _, _, _ in target_gaps}
    min_score = args.min_score

    for item in wanted_papers:
        eid = item['id']
        data = details.get(eid)
        if not data:
            continue
        sn = item.get('subject_name') or ''
        is_lizong = ('综合（理）' in sn or '理综' in sn)
        local_pid = local_same_subj[eid][0] if eid in local_same_subj else None
        suggested_pid = local_pid or suggest_paper_id(item['year'], item['paper_type_name'], subject, sn)
        for idx, q in enumerate(data.get('paper') or [], 1):
            if local_pid and (local_pid, str(idx)) in ingested_refs:
                continue
            raw_q = q.get('question') or ''
            stem = strip_html(raw_q)
            opts_list = []
            for opt in (q.get('answer_options') or []):
                lbl = opt.get('label') or ''
                val = strip_html(opt.get('content') or '')
                if lbl or val:
                    opts_list.append('%s. %s' % (lbl, val))
            opts_text = ' '.join(opts_list)
            ans_text = strip_html(q.get('answer') or '')
            if len(stem) + len(opts_text) < 12:
                continue
            # 理综跨学科快速过滤
            if is_lizong and other_hints:
                probe_txt = stem[:240] + ' ' + opts_text[:120]
                if sum(1 for h in other_hints if h in probe_txt) >= 2:
                    continue
            n_img = len(re.findall(r'<img', raw_q))
            for cnt, kid, imp, title, terms in target_gaps:
                sc, matched = score_remote_question(
                    subject, kid, title, terms, stem, opts_text, ans_text, bigram_fn=qs_mod.bigrams)
                if sc >= min_score:
                    hits_by_gap[kid].append({
                        'score': sc,
                        'matched': matched,
                        'gkcx_id': eid,
                        'year': item['year'],
                        'paper_type': item['paper_type_name'],
                        'subject_name': sn,
                        'paper_id': suggested_pid,
                        'is_local': bool(local_pid),
                        'qnum': idx,
                        'has_answer': bool(ans_text),
                        'answer': ans_text[:60],
                        'n_img': n_img,
                        'snippet': re.sub(r'\s+', ' ', (stem + ' ' + opts_text).strip())[:140],
                    })

    # 输出每个缺口 Top N 候选 + 高产出卷聚合命令
    hit_gaps = 0
    paper_cover = {}
    out_report = {}
    for cnt, kid, imp, title, _terms in target_gaps:
        cands = hits_by_gap[kid]
        cands.sort(key=lambda x: (-x['score'], -int(x['has_answer']), -int(x['is_local']), -int(x['year'])))
        top_cands = cands[:args.top]
        out_report[kid] = {'count': cnt, 'importance': imp, 'title': title, 'candidates': top_cands}
        if not top_cands:
            continue
        hit_gaps += 1
        print('\n[%d] %-16s (%-6s) | %s' % (cnt, kid, imp, title))
        for c in top_cands:
            tag = '本地' if c['is_local'] else '远端'
            print('  sc=%.2f | %s id=%-4s %-32s Q%-2d | img=%d ans=%s | hit=%s | %s' % (
                c['score'], tag, c['gkcx_id'], c['paper_id'], c['qnum'], c['n_img'],
                (c['answer'] or '空')[:18], ','.join(c['matched'][:4]), c['snippet'][:85]))
        best = top_cands[0]
        key = (best['gkcx_id'], best['paper_id'], best['is_local'])
        paper_cover.setdefault(key, []).append((kid, best['qnum']))

    report_path = os.path.join(ROOT, 'tmp', 'gkcx_scan_%s.json' % subject)
    os.makedirs(os.path.dirname(report_path), exist_ok=True)
    with open(report_path, 'w', encoding='utf-8') as f:
        json.dump(out_report, f, ensure_ascii=False, indent=2)

    print('\n' + '=' * 72)
    print('🎯 命中汇总：%d / %d 个缺口找到候选（完整报告：%s）' % (
        hit_gaps, len(target_gaps), os.path.relpath(report_path, ROOT)))
    if paper_cover:
        print('⚡ 高产出单卷抓取建议（按命中缺口数降序）：')
        ranked = sorted(paper_cover.items(), key=lambda x: (-len(x[1]), x[0][2], x[0][1]))
        for (eid, pid, is_loc), pairs in ranked[:12]:
            qnums = ','.join(str(q) for _, q in sorted(set((k, q) for k, q in pairs), key=lambda x: x[1]))
            kids_str = ','.join(sorted(set(k for k, _ in pairs)))
            if is_loc:
                print('  [已本地] %-34s Q%s -> %s' % (pid, qnums, kids_str))
            else:
                print('  python -X utf8 tools/fetch_gaokao_paper.py --id %s --paper %s --questions %s --sheet  # %s' % (
                    eid, pid, qnums, kids_str))
    return 0


def main():
    parser = argparse.ArgumentParser(description='掌上高考按题 JSON 采集器（公开静态资源）')
    parser.add_argument('--list', action='store_true', help='列出真题库卷目')
    parser.add_argument('--probe', action='store_true', help='批量探测候选 detail JSON 可用性，输出可抓取清单')
    parser.add_argument('--scan-remote', action='store_true', help='并发缓存全国31省 detail JSON 并定向扫描剩余缺口知识点')
    parser.add_argument('--refresh', action='store_true', help='配合 --scan-remote 忽略本地缓存重新拉取')
    parser.add_argument('--min-score', type=float, default=0.24, help='配合 --scan-remote 的最低命中分（默认 0.24）')
    parser.add_argument('--top', type=int, default=4, help='配合 --scan-remote 每个缺口输出的候选上限（默认 4）')
    parser.add_argument('--all', action='store_true', help='配合 --probe，已入库卷也探测')
    parser.add_argument('--include-lizong', action='store_true', help='配合 --probe，纳入综合（理）试卷')
    parser.add_argument('--year', help='列表/探测/扫描过滤年份')
    parser.add_argument('--province', help='列表/探测过滤省份代码（35=福建，all=全国31省）')
    parser.add_argument('--subject', choices=sorted(set(SUBJECT_BY_NAME.values())),
                        help='指定归档学科（抓取理综、--probe 或 --scan-remote 时使用）')
    parser.add_argument('--id', help='按题 detail JSON 的卷 id')
    parser.add_argument('--paper', help='目标 paper_id（<年份>-<地区>-gaokao-<学科>）')
    parser.add_argument('--questions', help='仅下载指定题号图片（如 14,23,33），跳过无关题目公式碎图')
    parser.add_argument('--no-images', action='store_true', help='只存 JSON 与 answers.txt，不抓图片')
    parser.add_argument('--sheet', action='store_true', help='抓取后自动合成白底看图拼板到 tmp/raw_preview/')
    parser.add_argument('--force', action='store_true', help='已存在文件也重新下载')
    args = parser.parse_args()
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    if args.list:
        return cmd_list(args)
    if args.probe:
        return cmd_probe(args)
    if args.scan_remote:
        return cmd_scan_remote(args)
    if args.id and args.paper:
        if not re.fullmatch(r'\d{4}-[a-z0-9_]+-gaokao-(physics|chemistry|biology|math|english)', args.paper):
            print('❌ paper_id 须为 <年份>-<地区>-gaokao-<学科>（本通道只收高考卷）')
            return 1
        return cmd_fetch(args)
    parser.error('需要 --list、--probe、--scan-remote，或 --id 与 --paper 同时给出')


if __name__ == '__main__':
    sys.exit(main())