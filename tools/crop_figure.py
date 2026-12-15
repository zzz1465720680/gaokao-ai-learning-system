#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
tools/crop_figure.py — 原卷配图定位与批量裁剪（内嵌图直提 + OpenCV 候选框 + 拼版一次验收）。

四条提效通道：
1. --extract-embedded：对含内嵌图的 PDF 直接导出全部非整页图块，生成编号拼版图 embedded_sheet.png；
2. --grid / --grid-pages（可加 --auto-boxes）：输出 100px 网格图到 tmp/crops/<paper_id>/，
   开启 --auto-boxes 时用 OpenCV 标出 #1, #2... 候选图框供直接引用或微调；
3. --batch <spec.json>：一次裁剪整卷配图（支持 embedded / page+box / page+auto_box），
   写回 scaffold.json 并生成 1 张 review_sheet.png 供一次性目视验收；
4. 单题 --box x0,y0,x1,y1 --qid <id>（支持 --page paper.pdf:N 实时渲染单页）。

依赖 Pillow（必选）、pymupdf（PDF 通道）、opencv-python + numpy（--auto-boxes）。
"""

import argparse
import hashlib
import io
import json
import math
import os
import re
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(ROOT, 'content', 'raw_papers')
FIG_DIR = os.path.join(ROOT, 'assets', 'figures')
TMP_DIR = os.path.join(ROOT, 'tmp')
TMP_PREVIEW_DIR = os.path.join(TMP_DIR, 'raw_preview')
TMP_CROPS_DIR = os.path.join(TMP_DIR, 'crops')
SUBJ_CODE = {'physics': 'PHY', 'chemistry': 'CHEM', 'biology': 'BIO', 'math': 'MATH', 'english': 'ENG'}
GRID_STEP = 100
QID_RE = re.compile(r'(?:GAOKAO-(?:PHY|CHEM|BIO|MATH|ENG)(?:-[A-Z]{2,4})?-\d{4}-\d{2,3}|MOCK-[A-Z0-9]{2,12}-\d{4}-\d{2,3})')
PDF_PAGE_RE = re.compile(r'^(.+\.pdf):(\d+)$', re.I)


def find_paper(paper_id):
    for subject in sorted(os.listdir(RAW_DIR)):
        candidate = os.path.join(RAW_DIR, subject, paper_id)
        if os.path.isfile(os.path.join(candidate, 'manifest.json')):
            return subject, candidate
    return None, None


def load_font(size):
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()


def parse_page_spec(spec, max_pages):
    if not spec:
        return list(range(1, max_pages + 1))
    pages = []
    for part in str(spec).split(','):
        part = part.strip()
        if not part:
            continue
        if '-' in part:
            a, b = part.split('-', 1)
            lo, hi = int(a), int(b)
            if lo > hi:
                lo, hi = hi, lo
            for p in range(lo, hi + 1):
                if 1 <= p <= max_pages:
                    pages.append(p)
        else:
            p = int(part)
            if 1 <= p <= max_pages:
                pages.append(p)
    return sorted(set(pages))


def open_page_image(paper_dir, paper_id, page_spec, dpi=200):
    """加载页面图，支持 'paper.pdf:N' 实时渲染与 tmp/raw_preview/<id>/ 兜底。"""
    m = PDF_PAGE_RE.match(page_spec.strip())
    if m:
        pdf_name, pno = m.group(1), int(m.group(2))
        pdf_path = os.path.join(paper_dir, pdf_name)
        if not os.path.isfile(pdf_path):
            raise FileNotFoundError('PDF 不存在：%s' % pdf_path)
        import pymupdf
        with pymupdf.open(pdf_path) as doc:
            if not (1 <= pno <= len(doc)):
                raise ValueError('PDF 页码越界：%d（共 %d 页）' % (pno, len(doc)))
            pix = doc[pno - 1].get_pixmap(dpi=dpi)
            img = Image.open(io.BytesIO(pix.tobytes('png'))).convert('RGB')
        return img, '%s#page=%d' % (pdf_name, pno)

    candidates = [
        os.path.join(paper_dir, page_spec),
        os.path.join(TMP_PREVIEW_DIR, paper_id, page_spec),
        os.path.join(TMP_CROPS_DIR, paper_id, page_spec),
    ]
    for cand in candidates:
        if os.path.isfile(cand):
            return Image.open(cand).convert('RGB'), page_spec
    raise FileNotFoundError('页面图不存在：%s（已查原卷目录与 tmp/raw_preview）' % page_spec)


def _page_stem(page_spec):
    m = PDF_PAGE_RE.match(page_spec.strip())
    if m:
        return '%s_p%02d' % (os.path.splitext(os.path.basename(m.group(1)))[0], int(m.group(2)))
    return os.path.splitext(os.path.basename(page_spec))[0]


def make_contact_sheet(entries, out_path, cols=4, cell_w=380, cell_h=280):
    """将 [(img_or_path, label), ...] 拼为一张总览图并落盘。"""
    if not entries:
        return None
    cols = max(1, min(cols, len(entries)))
    rows = math.ceil(len(entries) / float(cols))
    pad = 12
    header_h = 34
    canvas = Image.new('RGB', (cols * cell_w + pad, rows * cell_h + pad), (244, 246, 248))
    draw = ImageDraw.Draw(canvas)
    font = load_font(16)
    for idx, (src, label) in enumerate(entries):
        r, c = divmod(idx, cols)
        x0 = pad + c * cell_w
        y0 = pad + r * cell_h
        x1 = x0 + cell_w - pad
        y1 = y0 + cell_h - pad
        draw.rectangle([x0, y0, x1, y1], fill=(255, 255, 255), outline=(200, 206, 214), width=1)
        draw.rectangle([x0, y0, x1, y0 + header_h], fill=(235, 241, 248), outline=(200, 206, 214), width=1)
        draw.text((x0 + 6, y0 + 7), str(label)[:42], fill=(20, 40, 70), font=font)
        im = Image.open(src).convert('RGB') if isinstance(src, str) else src.convert('RGB')
        max_w = (x1 - x0) - 12
        max_h = (y1 - (y0 + header_h)) - 12
        im.thumbnail((max_w, max_h), Image.Resampling.LANCZOS)
        px = x0 + 6 + (max_w - im.size[0]) // 2
        py = y0 + header_h + 6 + (max_h - im.size[1]) // 2
        canvas.paste(im, (px, py))
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    canvas.save(out_path)
    return out_path


def detect_figure_boxes(pil_img):
    """使用 OpenCV 检测扫描页中的图形连通域候选框，返回 [(x0, y0, x1, y1), ...]。"""
    import cv2
    import numpy as np

    arr = np.array(pil_img.convert('L'))
    h, w = arr.shape
    _, bw = cv2.threshold(arr, 0, 255, cv2.THRESH_BINARY_INV | cv2.THRESH_OTSU)
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (13, 9))
    closed = cv2.morphologyEx(bw, cv2.MORPH_CLOSE, kernel)
    num_labels, _labels, stats, _ = cv2.connectedComponentsWithStats(closed, connectivity=8)

    raw_boxes = []
    for i in range(1, num_labels):
        x = int(stats[i, cv2.CC_STAT_LEFT])
        y = int(stats[i, cv2.CC_STAT_TOP])
        bw_box = int(stats[i, cv2.CC_STAT_WIDTH])
        bh_box = int(stats[i, cv2.CC_STAT_HEIGHT])
        if bw_box < 70 or bh_box < 60:
            continue
        if bw_box > w * 0.92 or bh_box > h * 0.92:
            continue
        if (bw_box / max(1.0, float(bh_box))) > 8.0 and bh_box < 55:
            continue
        raw_boxes.append([x, y, x + bw_box, y + bh_box])

    # 合并高度重叠或互相包含的框
    merged = True
    while merged:
        merged = False
        out = []
        used = [False] * len(raw_boxes)
        for i in range(len(raw_boxes)):
            if used[i]:
                continue
            a = list(raw_boxes[i])
            for j in range(i + 1, len(raw_boxes)):
                if used[j]:
                    continue
                b = raw_boxes[j]
                ix0, iy0 = max(a[0], b[0]), max(a[1], b[1])
                ix1, iy1 = min(a[2], b[2]), min(a[3], b[3])
                if ix1 > ix0 and iy1 > iy0:
                    inter = (ix1 - ix0) * (iy1 - iy0)
                    area_a = (a[2] - a[0]) * (a[3] - a[1])
                    area_b = (b[2] - b[0]) * (b[3] - b[1])
                    if inter / max(1, min(area_a, area_b)) > 0.25:
                        a = [min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3])]
                        used[j] = True
                        merged = True
            out.append(a)
        raw_boxes = out

    pad = 12
    padded = []
    for x0, y0, x1, y1 in raw_boxes:
        padded.append((max(0, x0 - pad), max(0, y0 - pad), min(w, x1 + pad), min(h, y1 + pad)))
    padded.sort(key=lambda b: (b[1] // 80, b[0]))
    return padded


def _render_grid_image(img, paper_id, stem, auto_boxes=False):
    out_dir = os.path.join(TMP_CROPS_DIR, paper_id)
    os.makedirs(out_dir, exist_ok=True)
    canvas = img.convert('RGB')
    draw = ImageDraw.Draw(canvas)
    font = load_font(22)
    w, h = canvas.size
    for x in range(0, w, GRID_STEP):
        draw.line([(x, 0), (x, h)], fill=(255, 0, 0), width=1)
        draw.text((x + 2, 2), str(x), fill=(255, 0, 0), font=font)
    for y in range(0, h, GRID_STEP):
        draw.line([(0, y), (w, y)], fill=(255, 0, 0), width=1)
        draw.text((2, y + 2), str(y), fill=(255, 0, 0), font=font)

    boxes = []
    if auto_boxes:
        boxes = detect_figure_boxes(img)
        badge_font = load_font(24)
        for idx, (x0, y0, x1, y1) in enumerate(boxes, 1):
            draw.rectangle([x0, y0, x1, y1], outline=(0, 90, 220), width=3)
            tag = '#%d' % idx
            draw.rectangle([x0, y0, x0 + 54, y0 + 30], fill=(0, 90, 220))
            draw.text((x0 + 5, y0 + 2), tag, fill=(255, 255, 255), font=badge_font)
        boxes_path = os.path.join(out_dir, 'boxes_%s.json' % stem)
        with open(boxes_path, 'w', encoding='utf-8', newline='\n') as f:
            json.dump({'stem': stem, 'size': [w, h], 'boxes': [list(b) for b in boxes]},
                      f, ensure_ascii=False, indent=2)
            f.write('\n')

    out = os.path.join(out_dir, '%s_%s_grid.png' % (paper_id, stem))
    canvas.save(out)
    return out, boxes, w, h


def cmd_grid(args, paper_dir):
    if not args.page:
        print('❌ --grid 需要指定 --page（如 page-03.png 或 paper.pdf:3）')
        return 1
    img, _ref = open_page_image(paper_dir, args.paper, args.page, dpi=args.dpi)
    stem = _page_stem(args.page)
    out, boxes, w, h = _render_grid_image(img, args.paper, stem, auto_boxes=args.auto_boxes)
    extra = ('，OpenCV 检出 %d 个候选框' % len(boxes)) if args.auto_boxes else ''
    print('✅ 网格预览（%dx%d，格距 %dpx%s）→ %s' % (w, h, GRID_STEP, extra, os.path.relpath(out, ROOT)))
    print('下一步：读图报出图区坐标 --box x0,y0,x1,y1（或 --batch spec.json 引用 auto_box 编号）')
    return 0


def cmd_grid_pages(args, paper_dir):
    pdf_name = args.pdf
    if not pdf_name:
        if os.path.isfile(os.path.join(paper_dir, 'paper.pdf')):
            pdf_name = 'paper.pdf'
    specs = []
    if pdf_name and os.path.isfile(os.path.join(paper_dir, pdf_name)):
        import pymupdf
        with pymupdf.open(os.path.join(paper_dir, pdf_name)) as doc:
            page_nums = parse_page_spec(args.grid_pages, len(doc))
        for pno in page_nums:
            specs.append('%s:%d' % (pdf_name, pno))
    else:
        # 从原卷目录或 tmp/raw_preview 的 page-NN.png 解析页码
        avail = {}
        for d in (paper_dir, os.path.join(TMP_PREVIEW_DIR, args.paper)):
            if not os.path.isdir(d):
                continue
            for fn in sorted(os.listdir(d)):
                m = re.match(r'^page-(\d+)\.(png|jpg|jpeg|webp)$', fn, re.I)
                if m and int(m.group(1)) not in avail:
                    avail[int(m.group(1))] = fn
        if not avail:
            print('❌ 未找到 paper.pdf 或 page-NN.png')
            return 1
        max_p = max(avail)
        for pno in parse_page_spec(args.grid_pages, max_p):
            if pno in avail:
                specs.append(avail[pno])

    if not specs:
        print('❌ --grid-pages 未匹配到有效页码')
        return 1
    for sp in specs:
        img, _ref = open_page_image(paper_dir, args.paper, sp, dpi=args.dpi)
        stem = _page_stem(sp)
        out, boxes, w, h = _render_grid_image(img, args.paper, stem, auto_boxes=args.auto_boxes)
        extra = '，候选框 %d 个' % len(boxes) if args.auto_boxes else ''
        print('  ✅ %s（%dx%d%s）→ %s' % (sp, w, h, extra, os.path.relpath(out, ROOT)))
    return 0


def cmd_extract_embedded(args, paper_dir):
    import pymupdf

    pdf_name = args.pdf or 'paper.pdf'
    pdf_path = os.path.join(paper_dir, pdf_name)
    if not os.path.isfile(pdf_path):
        pdfs = [f for f in sorted(os.listdir(paper_dir)) if f.lower().endswith('.pdf')]
        if not pdfs:
            print('❌ 原卷目录无 PDF 文件：%s' % paper_dir)
            return 1
        pdf_name = pdfs[0]
        pdf_path = os.path.join(paper_dir, pdf_name)

    with pymupdf.open(pdf_path) as doc:
        target_pages = set(parse_page_spec(args.pages, len(doc)))
        out_dir = os.path.join(TMP_CROPS_DIR, args.paper)
        os.makedirs(out_dir, exist_ok=True)

        seen_sha = set()
        raw_items = []
        for pno in sorted(target_pages):
            pg = doc[pno - 1]
            pw = max(1.0, float(pg.rect.width))
            ph = max(1.0, float(pg.rect.height))
            for info in pg.get_image_info(xrefs=True):
                bx0, by0, bx1, by1 = info.get('bbox', (0, 0, 0, 0))
                ratio = ((bx1 - bx0) * (by1 - by0)) / (pw * ph)
                if not (0.002 < ratio < 0.65):
                    continue
                if info.get('width', 0) < 40 or info.get('height', 0) < 40:
                    continue
                xref = info.get('xref')
                if not xref:
                    continue
                raw = doc.extract_image(xref)
                img_bytes = raw.get('image')
                if not img_bytes:
                    continue
                sha = hashlib.sha256(img_bytes).hexdigest()
                if sha in seen_sha:
                    continue
                seen_sha.add(sha)
                # 用页面级 clip 渲染（自动处理 PDF smask/blend mode 与叠加矢量标注，避免直接 extract 出现黑底）
                pt_w = max(1.0, float(bx1 - bx0))
                native_dpi = int(round(info.get('width', 0) * 72.0 / pt_w))
                render_dpi = max(250, min(400, native_dpi))
                pix = pg.get_pixmap(clip=pymupdf.Rect(bx0, by0, bx1, by1), dpi=render_dpi, alpha=False)
                im = Image.open(io.BytesIO(pix.tobytes('png'))).convert('RGB')
                raw_items.append((pno, round(by0, 1), round(bx0, 1), [round(bx0, 1), round(by0, 1), round(bx1, 1), round(by1, 1)], im))

    raw_items.sort(key=lambda x: (x[0], x[1], x[2]))
    manifest_entries = []
    sheet_entries = []
    for idx, (pno, _y, _x, bbox, im) in enumerate(raw_items, 1):
        fname = 'emb_%02d.png' % idx
        fpath = os.path.join(out_dir, fname)
        im.save(fpath)
        w, h = im.size
        manifest_entries.append({
            'name': fname, 'page': pno, 'pdf': pdf_name, 'bbox': bbox, 'width': w, 'height': h,
        })
        sheet_entries.append((fpath, '#%02d p%d %dx%d' % (idx, pno, w, h)))

    manifest_out = os.path.join(out_dir, 'emb_manifest.json')
    with open(manifest_out, 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'paper_id': args.paper, 'pdf': pdf_name, 'items': manifest_entries},
                  f, ensure_ascii=False, indent=2)
        f.write('\n')

    sheet_path = os.path.join(out_dir, 'embedded_sheet.png')
    if sheet_entries:
        make_contact_sheet(sheet_entries, sheet_path)
        print('✅ 提取内嵌图 %d 张 → %s' % (len(manifest_entries), os.path.relpath(out_dir, ROOT)))
        print('   拼版总览图（看图一次报编号）：%s' % os.path.relpath(sheet_path, ROOT))
    else:
        print('⚠️  未检出符合条件的内嵌图（可能是整页扫描 PDF，请改用 --grid-pages --auto-boxes）')
    return 0


def next_fig_num(subject, qid):
    d = os.path.join(FIG_DIR, subject)
    n = 0
    if os.path.isdir(d):
        for f in os.listdir(d):
            m = re.match(r'%s-fig(\d+)\.' % re.escape(qid), f)
            if m:
                n = max(n, int(m.group(1)))
    return n + 1


def _validate_qid(qid, subject):
    if not QID_RE.fullmatch(qid or ''):
        return 'qid 不符合 GAOKAO-*/MOCK-* 规范：%r' % qid
    code = qid.split('-')[1]
    if code != SUBJ_CODE.get(subject) and not qid.startswith('MOCK-'):
        return 'qid 学科码 %s 与原卷学科 %s 不一致' % (code, subject)
    return None


def _update_scaffold_figures(paper_dir, updates):
    """updates: [(qid, entry_dict), ...]。写回 scaffold.json 并返回未命中的条目。"""
    scaffold = os.path.join(paper_dir, 'scaffold.json')
    if not os.path.isfile(scaffold):
        return list(updates), False
    with open(scaffold, encoding='utf-8') as f:
        payload = json.load(f)
    by_qid = {q.get('id'): q for q in payload.get('questions', []) if q.get('id')}
    missed = []
    changed = False
    for qid, entry in updates:
        q = by_qid.get(qid)
        if not q:
            missed.append((qid, entry))
            continue
        figs = q.setdefault('figures', [])
        existing = next((g for g in figs if g.get('asset') == entry['asset']), None)
        if existing:
            existing.update(entry)
        else:
            figs.append(entry)
        changed = True
    if changed:
        with open(scaffold, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)
            f.write('\n')
    return missed, True


def cmd_crop(args, subject, paper_dir):
    if not args.page:
        print('❌ 单图裁剪需要指定 --page')
        return 1
    err = _validate_qid(args.qid, subject)
    if err:
        print('❌ ' + err)
        return 1
    try:
        x0, y0, x1, y1 = [int(v) for v in args.box.split(',')]
    except ValueError:
        print('❌ --box 须为 x0,y0,x1,y1 四个整数')
        return 1
    img, src_ref = open_page_image(paper_dir, args.paper, args.page, dpi=args.dpi)
    w, h = img.size
    if not (0 <= x0 < x1 <= w and 0 <= y0 < y1 <= h):
        print('❌ 坐标越界：图尺寸 %dx%d，box=(%d,%d,%d,%d)' % (w, h, x0, y0, x1, y1))
        return 1
    crop = img.crop((x0, y0, x1, y1))
    if crop.size[0] < 20 or crop.size[1] < 20:
        print('❌ 裁剪区域过小（%dx%d），请核对坐标' % crop.size)
        return 1

    if args.out:
        out = args.out if os.path.isabs(args.out) else os.path.join(ROOT, args.out)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        crop.save(out)
        print('✅ 裁剪预览（%dx%d）→ %s（未落正式资产、未写 scaffold）' % (crop.size[0], crop.size[1], os.path.relpath(out, ROOT)))
        return 0

    fig_n = args.fig or next_fig_num(subject, args.qid)
    rel = 'assets/figures/%s/%s-fig%d.png' % (subject, args.qid, fig_n)
    out = os.path.join(ROOT, rel.replace('/', os.sep))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    crop.save(out)
    print('✅ 配图落盘（%dx%d）→ %s' % (crop.size[0], crop.size[1], rel))

    qnum_str = re.search(r'-(\d{2,3})$', args.qid).group(1).lstrip('0') or '0'
    entry = {
        'asset': rel,
        'title': '原卷第%s题配图' % qnum_str,
        'caption': args.caption or '（待补图注：描述图像内容与关键标注）',
        'source': '%s；content/raw_papers/%s/%s/%s' % (args.qid, subject, args.paper, src_ref),
    }
    missed, has_scaffold = _update_scaffold_figures(paper_dir, [(args.qid, entry)])
    if has_scaffold and not missed:
        print('✅ figures 已写回 scaffold.json（caption 记得补实）')
    else:
        print('⚠️ %s，figures 条目如下，请手工挂载：' % ('scaffold.json 无此 qid' if has_scaffold else '无 scaffold.json'))
        print(json.dumps(entry, ensure_ascii=False, indent=2))
    print('⚠️ 必须目视确认：不是空白、不是别题、上下标清晰（docs/29 §6.3）')
    return 0


def cmd_batch(args, subject, paper_dir):
    with open(args.batch, encoding='utf-8') as f:
        spec = json.load(f)
    if not isinstance(spec, list) or not spec:
        print('❌ --batch 规格文件必须为非空 JSON 数组')
        return 1

    crops_dir = os.path.join(TMP_CROPS_DIR, args.paper)
    emb_manifest = {}
    emb_manifest_path = os.path.join(crops_dir, 'emb_manifest.json')
    if os.path.isfile(emb_manifest_path):
        with open(emb_manifest_path, encoding='utf-8') as f:
            for item in json.load(f).get('items', []):
                emb_manifest[item['name']] = item

    preview_dir = os.path.join(crops_dir, 'preview')
    out_root_dir = args.out_dir if args.out_dir else (preview_dir if args.preview_only else None)

    updates = []
    sheet_entries = []
    planned_figs = {}  # qid -> next fig num in batch

    for idx, item in enumerate(spec, 1):
        qid = item.get('qid')
        err = _validate_qid(qid, subject)
        if err:
            print('❌ 第 %d 项：%s' % (idx, err))
            return 1
        fig_n = item.get('fig')
        if not fig_n:
            fig_n = max(next_fig_num(subject, qid), planned_figs.get(qid, 0) + 1)
        planned_figs[qid] = max(planned_figs.get(qid, 0), int(fig_n))

        if item.get('embedded'):
            emb_name = item['embedded']
            emb_path = os.path.join(crops_dir, emb_name)
            if not os.path.isfile(emb_path):
                print('❌ 第 %d 项：内嵌图不存在 %s' % (idx, emb_path))
                return 1
            crop = Image.open(emb_path).convert('RGB')
            meta = emb_manifest.get(emb_name, {})
            src_ref = '%s#page=%s' % (meta.get('pdf', 'paper.pdf'), meta.get('page', '?')) if meta else emb_name
        elif item.get('page'):
            img, src_ref = open_page_image(paper_dir, args.paper, item['page'], dpi=args.dpi)
            w, h = img.size
            if item.get('auto_box') is not None:
                box_idx = int(item['auto_box'])
                stem = _page_stem(item['page'])
                bpath = os.path.join(crops_dir, 'boxes_%s.json' % stem)
                if not os.path.isfile(bpath):
                    print('❌ 第 %d 项：缺少 %s（先运行 --grid-pages --auto-boxes）' % (idx, bpath))
                    return 1
                with open(bpath, encoding='utf-8') as bf:
                    boxes = json.load(bf).get('boxes', [])
                if not (1 <= box_idx <= len(boxes)):
                    print('❌ 第 %d 项：auto_box=#%d 越界（共 %d 框）' % (idx, box_idx, len(boxes)))
                    return 1
                x0, y0, x1, y1 = [int(v) for v in boxes[box_idx - 1]]
                pad = int(item.get('pad', 0))
                x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
                x1, y1 = min(w, x1 + pad), min(h, y1 + pad)
            elif item.get('box') is not None:
                raw_box = item['box']
                coords = [int(v) for v in raw_box.split(',')] if isinstance(raw_box, str) else [int(v) for v in raw_box]
                if len(coords) != 4:
                    print('❌ 第 %d 项：box 必须有 4 个整数' % idx)
                    return 1
                x0, y0, x1, y1 = coords
            else:
                print('❌ 第 %d 项：必须提供 embedded、box 或 auto_box' % idx)
                return 1
            if not (0 <= x0 < x1 <= w and 0 <= y0 < y1 <= h):
                print('❌ 第 %d 项坐标越界：图 %dx%d，box=(%d,%d,%d,%d)' % (idx, w, h, x0, y0, x1, y1))
                return 1
            crop = img.crop((x0, y0, x1, y1))
            if crop.size[0] < 20 or crop.size[1] < 20:
                print('❌ 第 %d 项裁剪过小：%dx%d' % (idx, crop.size[0], crop.size[1]))
                return 1
        else:
            print('❌ 第 %d 项缺少 embedded 或 page' % idx)
            return 1

        rel = 'assets/figures/%s/%s-fig%d.png' % (subject, qid, fig_n)
        if out_root_dir:
            base = out_root_dir if os.path.isabs(out_root_dir) else os.path.join(ROOT, out_root_dir)
            out_path = os.path.join(base, '%s-fig%d.png' % (qid, fig_n))
        else:
            out_path = os.path.join(ROOT, rel.replace('/', os.sep))
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        crop.save(out_path)
        sheet_entries.append((out_path, '%s-fig%d %dx%d' % (qid, fig_n, crop.size[0], crop.size[1])))

        if not args.preview_only and not args.out_dir:
            qnum_str = re.search(r'-(\d{2,3})$', qid).group(1).lstrip('0') or '0'
            entry = {
                'asset': rel,
                'title': item.get('title') or ('原卷第%s题配图' % qnum_str),
                'caption': item.get('caption') or '（待补图注：描述图像内容与关键标注）',
                'source': '%s；content/raw_papers/%s/%s/%s' % (qid, subject, args.paper, src_ref),
            }
            updates.append((qid, entry))

    review_sheet = os.path.join(crops_dir, 'review_sheet.png')
    make_contact_sheet(sheet_entries, review_sheet)
    print('✅ 批量裁剪 %d 张完成%s' % (
        len(sheet_entries), '（仅预览未落正式资产）' if (args.preview_only or args.out_dir) else ''))
    print('   验收拼版图：%s' % os.path.relpath(review_sheet, ROOT))
    if updates:
        missed, has_scaffold = _update_scaffold_figures(paper_dir, updates)
        if has_scaffold:
            print('✅ 已写回 scaffold.json（命中 %d 项，未命中 %d 项）' % (len(updates) - len(missed), len(missed)))
        else:
            print('⚠️ 未找到 scaffold.json，已跳过写回（入库或 hydrate 后补挂）')
    return 0


def main():
    parser = argparse.ArgumentParser(description='原卷配图定位与批量裁剪（内嵌图直提 + OpenCV 候选框 + 拼版验收）')
    parser.add_argument('--paper', required=True, help='原卷 paper_id')
    parser.add_argument('--page', help='页面图文件名（如 page-03.png）或 PDF 页码（如 paper.pdf:3）')
    parser.add_argument('--grid', action='store_true', help='输出 100px 坐标网格预览到 tmp/crops/<paper_id>/')
    parser.add_argument('--grid-pages', help='批量生成网格图页码范围（如 1-5，支持 PDF 或 page-NN.png）')
    parser.add_argument('--auto-boxes', action='store_true', help='配合 --grid/--grid-pages，用 OpenCV 标出候选图框 #1, #2...')
    parser.add_argument('--extract-embedded', action='store_true', help='直接提取 PDF 内嵌非整页插图并生成 embedded_sheet.png')
    parser.add_argument('--pages', help='配合 --extract-embedded，指定页码范围如 1-6')
    parser.add_argument('--pdf', help='指定 PDF 文件名（默认 paper.pdf）')
    parser.add_argument('--dpi', type=int, default=200, help='PDF 实时渲染 DPI（默认 200）')
    parser.add_argument('--batch', help='批量裁剪规格 JSON 路径')
    parser.add_argument('--preview-only', action='store_true', help='配合 --batch，仅输出到 tmp/crops/<id>/preview/ 不落正式资产')
    parser.add_argument('--out-dir', help='配合 --batch，自定义输出目录（不写正式目录与 scaffold）')
    parser.add_argument('--box', help='单图裁剪坐标 x0,y0,x1,y1')
    parser.add_argument('--qid', help='题目 ID（GAOKAO-*/MOCK-*）')
    parser.add_argument('--fig', type=int, help='图序号（默认自动取下一个）')
    parser.add_argument('--caption', help='图注（描述图像内容与关键标注）')
    parser.add_argument('--out', help='单图裁剪预览输出路径（不落正式资产、不写 scaffold）')
    args = parser.parse_args()
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    subject, paper_dir = find_paper(args.paper)
    if not paper_dir:
        print('❌ 未找到原卷：%s' % args.paper)
        return 1
    if args.extract_embedded:
        return cmd_extract_embedded(args, paper_dir)
    if args.grid_pages:
        return cmd_grid_pages(args, paper_dir)
    if args.grid:
        return cmd_grid(args, paper_dir)
    if args.batch:
        return cmd_batch(args, subject, paper_dir)
    if args.box and args.qid:
        return cmd_crop(args, subject, paper_dir)
    parser.error('需要 --extract-embedded / --grid-pages / --grid / --batch / (--box + --qid) 之一')


if __name__ == '__main__':
    sys.exit(main())