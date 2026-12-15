#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/tests/qbank_intake_pipeline.py — 五科真题找题入库提效工具链端到端单元测试。

全部测试在 TemporaryDirectory 沙盒内运行（仅对真实原卷做只读测试时也把输出重定向到临时目录），
零修改仓库现有原卷、题库与 index.json。

运行：
    python -X utf8 tools/tests/qbank_intake_pipeline.py
"""

import argparse
import glob
import io
import json
import os
import sys
import tempfile
import unittest
from PIL import Image, ImageDraw
import pymupdf

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TOOLS_DIR = os.path.join(ROOT, 'tools')
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)

import audit_question_sources as aud  # noqa: E402
import check_question_bank as cqb  # noqa: E402
import crop_figure as cf  # noqa: E402
import qbank_scaffold as qbs  # noqa: E402
import raw_papers as rp  # noqa: E402
import sync_transcript as st  # noqa: E402


def _make_text_pdf(path, pages_text):
    doc = pymupdf.open()
    for text in pages_text:
        pg = doc.new_page(width=595, height=842)
        pg.insert_text((50, 60), text, fontsize=11)
    doc.save(path)
    doc.close()


def _make_scan_pdf(path, num_pages=2):
    doc = pymupdf.open()
    for _ in range(num_pages):
        pg = doc.new_page(width=595, height=842)
        im = Image.new('RGB', (400, 560), (255, 255, 255))
        draw = ImageDraw.Draw(im)
        draw.rectangle([40, 60, 200, 180], outline=(0, 0, 0), width=3)
        buf = io.BytesIO()
        im.save(buf, format='PNG')
        pg.insert_image(pg.rect, stream=buf.getvalue())
    doc.save(path)
    doc.close()


class TestQbankIntakePipeline(unittest.TestCase):
    def setUp(self):
        tmp_parent = os.path.join(ROOT, 'tmp')
        os.makedirs(tmp_parent, exist_ok=True)
        self.tmp = tempfile.TemporaryDirectory(prefix='_test_qbank_', dir=tmp_parent)
        self.base = self.tmp.name
        self.raw_dir = os.path.join(self.base, 'raw_papers')
        self.qb_dir = os.path.join(self.base, 'question_bank')
        self.fig_dir = os.path.join(self.base, 'figures')
        self.preview_dir = os.path.join(self.base, 'raw_preview')
        self.crops_dir = os.path.join(self.base, 'crops')
        self.index_file = os.path.join(self.raw_dir, 'index.json')
        for d in (self.raw_dir, os.path.join(self.raw_dir, 'inbox'), self.qb_dir,
                  self.fig_dir, self.preview_dir, self.crops_dir):
            os.makedirs(d, exist_ok=True)

        self._orig = {
            'rp_raw': rp.RAW_DIR, 'rp_idx': rp.INDEX_FILE, 'rp_prev': rp.TMP_PREVIEW_DIR,
            'cf_raw': cf.RAW_DIR, 'cf_fig': cf.FIG_DIR, 'cf_tmp': cf.TMP_DIR,
            'cf_prev': cf.TMP_PREVIEW_DIR, 'cf_crops': cf.TMP_CROPS_DIR,
            'aud_raw': aud.RAW_DIR, 'aud_qb': aud.QB_DIR,
            'cqb_qb': cqb.QB_DIR, 'cqb_idx': cqb.RAW_INDEX, 'cqb_papers': dict(cqb.RAW_PAPERS),
            'st_raw': st.RAW_DIR, 'st_qb': st.QB_DIR,
            'qbs_raw': qbs.RAW_DIR, 'qbs_qb': qbs.QB_DIR, 'qbs_prev': qbs.TMP_PREVIEW_DIR,
        }
        rp.RAW_DIR = self.raw_dir
        rp.INDEX_FILE = self.index_file
        rp.TMP_PREVIEW_DIR = self.preview_dir
        cf.RAW_DIR = self.raw_dir
        cf.FIG_DIR = self.fig_dir
        cf.TMP_DIR = self.base
        cf.TMP_PREVIEW_DIR = self.preview_dir
        cf.TMP_CROPS_DIR = self.crops_dir
        aud.RAW_DIR = self.raw_dir
        aud.QB_DIR = self.qb_dir
        cqb.QB_DIR = self.qb_dir
        cqb.RAW_INDEX = self.index_file
        st.RAW_DIR = self.raw_dir
        st.QB_DIR = self.qb_dir
        qbs.RAW_DIR = self.raw_dir
        qbs.QB_DIR = self.qb_dir
        qbs.TMP_PREVIEW_DIR = self.preview_dir

    def tearDown(self):
        rp.RAW_DIR = self._orig['rp_raw']
        rp.INDEX_FILE = self._orig['rp_idx']
        rp.TMP_PREVIEW_DIR = self._orig['rp_prev']
        cf.RAW_DIR = self._orig['cf_raw']
        cf.FIG_DIR = self._orig['cf_fig']
        cf.TMP_DIR = self._orig['cf_tmp']
        cf.TMP_PREVIEW_DIR = self._orig['cf_prev']
        cf.TMP_CROPS_DIR = self._orig['cf_crops']
        aud.RAW_DIR = self._orig['aud_raw']
        aud.QB_DIR = self._orig['aud_qb']
        cqb.QB_DIR = self._orig['cqb_qb']
        cqb.RAW_INDEX = self._orig['cqb_idx']
        cqb.RAW_PAPERS = self._orig['cqb_papers']
        st.RAW_DIR = self._orig['st_raw']
        st.QB_DIR = self._orig['st_qb']
        qbs.RAW_DIR = self._orig['qbs_raw']
        qbs.QB_DIR = self._orig['qbs_qb']
        qbs.TMP_PREVIEW_DIR = self._orig['qbs_prev']
        self.tmp.cleanup()

    def _ns(self, **kw):
        defaults = {
            'append': False, 'pages': None, 'answer_pages': None, 'dpi': 150,
            'archive_pages': False, 'ocr': False, 'force': False, 'no_index': False,
        }
        defaults.update(kw)
        return argparse.Namespace(**defaults)

    # ------------------------------------------------------------------
    # Test 1: raw_papers 目录投递、扁平双文件配对、--prepare 与双栏 OCR 排序
    # ------------------------------------------------------------------
    def test_1_raw_papers_inbox_and_prepare(self):
        # 1a. 目录投递（文字层 PDF + 答案 PDF + meta.json）
        pid1 = '2025-fuzhou-quality_check-chemistry'
        dir_box = os.path.join(self.raw_dir, 'inbox', pid1)
        os.makedirs(dir_box)
        long_text = '\n'.join(['1. Chemistry test question line %02d for text layer check.' % i for i in range(1, 12)])
        long_text += '\nA. Opt1\nB. Opt2\nC. Opt3\nD. Opt4\n'
        _make_text_pdf(os.path.join(dir_box, 'paper.pdf'), [long_text])
        _make_text_pdf(os.path.join(dir_box, 'answers.pdf'), ['\n'.join(['%d. A' % i for i in range(1, 16)])])
        with open(os.path.join(dir_box, 'meta.json'), 'w', encoding='utf-8') as f:
            json.dump({'title': '福州市质检测试卷'}, f)

        # 1b. 扁平双文件投递（纯扫描 PDF + 答案 PDF）
        pid2 = '2025-xiamen-mock-chemistry'
        _make_scan_pdf(os.path.join(self.raw_dir, 'inbox', pid2 + '__paper.pdf'), num_pages=2)
        _make_scan_pdf(os.path.join(self.raw_dir, 'inbox', pid2 + '__answers.pdf'), num_pages=1)

        rc = rp.cmd_ingest_inbox(self._ns())
        self.assertEqual(rc, 0)

        p1_dir = os.path.join(self.raw_dir, 'chemistry', pid1)
        p2_dir = os.path.join(self.raw_dir, 'chemistry', pid2)
        self.assertTrue(os.path.isfile(os.path.join(p1_dir, 'extracted.txt')))
        self.assertTrue(os.path.isfile(os.path.join(self.preview_dir, pid1, 'answers_extracted.txt')))

        with open(os.path.join(p1_dir, 'manifest.json'), encoding='utf-8') as f:
            m1 = json.load(f)
        roles1 = {it['path']: it['role'] for it in m1['files']}
        self.assertEqual(roles1.get('paper.pdf'), 'paper')
        self.assertEqual(roles1.get('answers.pdf'), 'answer_pdf')
        self.assertEqual(roles1.get('extracted.txt'), 'extracted_text')

        # 扫描 PDF 默认渲染页图到 tmp/raw_preview/，不污染原卷目录
        self.assertFalse(os.path.isfile(os.path.join(p2_dir, 'page-01.png')))
        self.assertTrue(os.path.isfile(os.path.join(self.preview_dir, pid2, 'page-01.png')))
        self.assertTrue(os.path.isfile(os.path.join(self.preview_dir, pid2, 'answer-01.png')))
        self.assertTrue(os.path.isfile(self.index_file))

        # 1c. 双栏 OCR 框排序（A3 横版 3000x2000：右栏 Q4 即使 y 更小也必须排在左栏 Q1 之后）
        fake_res = [
            ([[1600, 100], [2000, 100], [2000, 130], [1600, 130]], '4．右栏第一题', 0.99),
            ([[100, 200], [500, 200], [500, 230], [100, 230]], '1．左栏第一题', 0.99),
            ([[500, 40], [2500, 40], [2500, 80], [500, 80]], '通栏试卷抬头', 0.99),
        ]
        sorted_lines = rp._sort_ocr_boxes(fake_res, 3000, 2000)
        self.assertEqual(sorted_lines, ['通栏试卷抬头', '1．左栏第一题', '4．右栏第一题'])

    # ------------------------------------------------------------------
    # Test 2: crop_figure.py 跨省 ID、PDF:N 渲染、内嵌提图、OpenCV 候选框、批量预览
    # ------------------------------------------------------------------
    def test_2_crop_figure_channels(self):
        # ID 校验支持跨省高考与长前缀模拟卷
        self.assertIsNone(cf._validate_qid('GAOKAO-CHEM-HB-2025-02', 'chemistry'))
        self.assertIsNone(cf._validate_qid('MOCK-FZM2CHEM-2025-01', 'chemistry'))
        self.assertIsNotNone(cf._validate_qid('GAOKAO-PHY-HB-2025-02', 'chemistry'))

        # 只读调用真实仓库原卷，输出仅写 self.crops_dir（临时目录）
        real_raw = self._orig['cf_raw']
        cf.RAW_DIR = real_raw
        try:
            # 2a. paper.pdf:1 实时渲染
            hb_dir = os.path.join(real_raw, 'chemistry', '2025-hubei-gaokao-chemistry')
            im, ref = cf.open_page_image(hb_dir, '2025-hubei-gaokao-chemistry', 'paper.pdf:2', dpi=150)
            self.assertEqual(ref, 'paper.pdf#page=2')
            self.assertGreater(im.size[0], 500)

            # 2b. --extract-embedded（真实 2025-hubei-gaokao-chemistry pages 1-2，验证白底非黑底）
            rc = cf.cmd_extract_embedded(
                argparse.Namespace(paper='2025-hubei-gaokao-chemistry', pages='1-2', pdf='paper.pdf'),
                hb_dir,
            )
            self.assertEqual(rc, 0)
            hb_crops = os.path.join(self.crops_dir, '2025-hubei-gaokao-chemistry')
            self.assertTrue(os.path.isfile(os.path.join(hb_crops, 'embedded_sheet.png')))
            emb04 = os.path.join(hb_crops, 'emb_04.png')
            self.assertTrue(os.path.isfile(emb04))
            with Image.open(emb04) as e4:
                corner = e4.getpixel((0, 0))
                self.assertGreater(sum(corner) / 3.0, 200.0, '内嵌图背景必须为白底而非黑底')

            # 2c. --grid --auto-boxes（真实 2025-fuzhou-mock-chemistry page-01.png）
            fz_dir = os.path.join(real_raw, 'chemistry', '2025-fuzhou-mock-chemistry')
            rc = cf.cmd_grid(
                argparse.Namespace(paper='2025-fuzhou-mock-chemistry', page='page-01.png', dpi=200, auto_boxes=True),
                fz_dir,
            )
            self.assertEqual(rc, 0)
            fz_crops = os.path.join(self.crops_dir, '2025-fuzhou-mock-chemistry')
            boxes_json = os.path.join(fz_crops, 'boxes_page-01.json')
            self.assertTrue(os.path.isfile(boxes_json))
            with open(boxes_json, encoding='utf-8') as f:
                boxes = json.load(f)['boxes']
            self.assertGreaterEqual(len(boxes), 4)

            # 2d. --batch --preview-only（同时测试 embedded 与 auto_box）
            spec_path = os.path.join(self.base, 'batch_spec.json')
            with open(spec_path, 'w', encoding='utf-8') as f:
                json.dump([
                    {'qid': 'MOCK-FZM2CHEM-2025-04', 'page': 'page-01.png', 'auto_box': 1, 'caption': 'test auto'},
                    {'qid': 'MOCK-FZM2CHEM-2025-05', 'page': 'page-01.png', 'box': [100, 100, 300, 260], 'caption': 'test box'},
                ], f)
            rc = cf.cmd_batch(
                argparse.Namespace(
                    paper='2025-fuzhou-mock-chemistry', batch=spec_path,
                    dpi=200, preview_only=True, out_dir=None,
                ),
                'chemistry', fz_dir,
            )
            self.assertEqual(rc, 0)
            self.assertTrue(os.path.isfile(os.path.join(fz_crops, 'review_sheet.png')))
            self.assertTrue(os.path.isfile(os.path.join(fz_crops, 'preview', 'MOCK-FZM2CHEM-2025-04-fig1.png')))
        finally:
            cf.RAW_DIR = self.raw_dir

    # ------------------------------------------------------------------
    # Test 3: qbank_scaffold.py make_id / render_source / hydrate / open
    # ------------------------------------------------------------------
    def test_3_scaffold_ids_source_hydrate_and_open(self):
        cases = [
            ({'paper_id': '2025-fujian-gaokao-physics', 'subject': 'physics', 'year': 2025, 'region': '福建', 'exam_type': 'gaokao'},
             1, 'GAOKAO-PHY-2025-01', '2025年福建省普通高考物理第1题'),
            ({'paper_id': '2025-hubei-gaokao-chemistry', 'subject': 'chemistry', 'year': 2025, 'region': '湖北', 'exam_type': 'gaokao'},
             3, 'GAOKAO-CHEM-HB-2025-03', '2025年湖北省普通高考化学第3题'),
            ({'paper_id': '2025-fujian-quality_check-chemistry', 'subject': 'chemistry', 'year': 2025, 'region': '福建', 'exam_type': 'quality_check'},
             2, 'MOCK-FJQCHEM-2025-02', '2025年福建省高三毕业班质量检查化学第2题'),
            ({'paper_id': '2026-fuzhou-quality_check-chemistry', 'subject': 'chemistry', 'year': 2026, 'region': '福州', 'exam_type': 'quality_check'},
             5, 'MOCK-FZQCHEM-2026-05', '2026年福州市高三毕业班质量检查化学第5题'),
            ({'paper_id': '2025-fujian-mock-physics', 'subject': 'physics', 'year': 2025, 'region': '福建', 'exam_type': 'mock'},
             4, 'MOCK-FJPHY-2025-04', '2025年福建省高三模拟物理第4题'),
            ({'paper_id': '2025-national-gaokao-english', 'subject': 'english', 'year': 2025, 'region': '全国', 'exam_type': 'gaokao'},
             21, 'GAOKAO-ENG-2025-01', '2025年全国新高考I卷英语第21题'),
            ({'paper_id': '2025-fuzhou_sdfz-mock-physics', 'subject': 'physics', 'year': 2025, 'region': '福建师大附中', 'exam_type': 'mock'},
             1, 'MOCK-FZSDFZPHY-2025-01', '2025年福建师大附中高三模拟物理第1题'),
            ({'paper_id': '2025-national_mingxiao-mock-math', 'subject': 'math', 'year': 2025, 'region': '名校联盟', 'exam_type': 'mock'},
             2, 'MOCK-MXLMMATH-2025-02', '2025年名校联盟高三模拟数学第2题'),
            ({'paper_id': '2026-jiangxi_jian-mock-english', 'subject': 'english', 'year': 2026, 'region': '吉安', 'exam_type': 'mock'},
             21, 'MOCK-JAENG-2026-01', '2026年吉安市高三模拟英语第21题'),
        ]
        for mf, qnum, exp_id, exp_src in cases:
            got_id = qbs.make_id(mf, qnum)
            got_src = qbs.render_source(mf, qnum)
            self.assertEqual(got_id, exp_id)
            self.assertEqual(got_src, exp_src)
            self.assertNotIn('福州省', got_src)
            info = aud.parse_source(got_src, mf['subject'])
            self.assertEqual(aud.paper_id_for(info, mf['subject']), mf['paper_id'])

        self.assertEqual(qbs.make_id(cases[3][0], 1, id_prefix='MOCK-FZM2CHEM-2025'), 'MOCK-FZM2CHEM-2025-01')

        # open 大题骨架带 rubric 且无 4 个空选项
        open_q = qbs.skeleton(cases[0][0], 13, qtype='open')
        self.assertEqual(open_q['type'], 'open')
        self.assertEqual(open_q['options'], [])
        self.assertIn('rubric', open_q)

        # hydrate 精简 8 字段自动补全 + 剥离选项前缀 + 拦截控制字符
        minimal = [
            {
                'source_question': '1',
                'type': 'mcq',
                'stem': '下列物质中属于电解质的是',
                'options': ['A. 铜', 'B、氯化钠晶体', 'C．蔗糖', 'D. 二氧化碳'],
                'answer': 'B',
                'answer_source': 'ai_solved',
                'knowledge_id': 'CHEM-BASE-0001',
                'thinking': {'breakthrough': '区分单质、非电解质与强电解质', 'pitfall': '易误选金属单质或二氧化碳'},
                'analysis': ['A 项铜为单质既不是电解质也不是非电解质', 'B 项氯化钠在水溶液中或熔融状态下能导电，属于电解质'],
            }
        ]
        hydrated, ctrl = qbs.hydrate_questions(minimal, cases[3][0])
        self.assertEqual(ctrl, [])
        hq = hydrated[0]
        self.assertEqual(hq['id'], 'MOCK-FZQCHEM-2026-01')
        self.assertEqual(hq['options'], ['铜', '氯化钠晶体', '蔗糖', '二氧化碳'])
        self.assertEqual(hq['option_ids'], ['A', 'B', 'C', 'D'])
        self.assertTrue(bool(hq.get('chapter')))
        self.assertTrue(bool(hq.get('section')))
        self.assertEqual(hq['meta'], {'human_reviewed': False})

        bad_ctrl = [{'source_question': '1', 'stem': '错误公式\x0crac{1}{2}', 'knowledge_id': 'CHEM-BASE-0001'}]
        _h2, ctrl2 = qbs.hydrate_questions(bad_ctrl, cases[3][0])
        self.assertGreater(len(ctrl2), 0)

    # ------------------------------------------------------------------
    # Test 4 & 5: sync_transcript --from-scaffold + --verify-scaffold + --merge-batch
    # ------------------------------------------------------------------
    def _create_sandbox_paper(self, paper_id, q1_num, q2_num):
        subject = 'chemistry'
        pdir = os.path.join(self.raw_dir, subject, paper_id)
        os.makedirs(pdir, exist_ok=True)
        _make_scan_pdf(os.path.join(pdir, 'paper.pdf'), num_pages=1)
        manifest = {
            'schema_version': 'raw-paper-v1',
            'paper_id': paper_id,
            'subject': subject,
            'title': '沙盒测试卷 ' + paper_id,
            'year': 2025,
            'region': '福州',
            'exam_type': 'quality_check',
            'source_pages': [{'url': 'https://example.com/' + paper_id, 'site': 'test', 'retrieved_at': '2026-11-21'}],
            'files': [],
            'status': 'verified_image',
        }
        rp.sync_manifest_files(pdir, manifest)
        with open(os.path.join(pdir, 'manifest.json'), 'w', encoding='utf-8', newline='\n') as f:
            json.dump(manifest, f, ensure_ascii=False, indent=2)
            f.write('\n')

        minimal = [
            {
                'source_question': str(q1_num),
                'type': 'mcq',
                'stem': f'测试化学题目第{q1_num}题：下列关于物质分类的说法正确的是',
                'options': ['氧化钠属于碱性氧化物', '纯碱属于碱类物质', '硫酸钡不属于电解质', '氨水属于纯净物'],
                'answer': 'A',
                'answer_source': 'official',
                'knowledge_id': 'CHEM-BASE-0001',
                'thinking': {'breakthrough': '依据氧化物与电解质定义逐项判定', 'pitfall': '易把纯碱误判为碱'},
                'analysis': ['氧化钠与酸反应只生成盐和水，属于碱性氧化物', '纯碱为碳酸钠属于盐类，因此答案为 A'],
            },
            {
                'source_question': str(q2_num),
                'type': 'mcq',
                'stem': f'测试化学题目第{q2_num}题：下列变化属于物理变化的是',
                'options': ['铁锅生锈', '干冰升华', '煤炭干馏', '食物腐败'],
                'answer': 'B',
                'answer_source': 'ai_solved',
                'knowledge_id': 'CHEM-BASE-0001',
                'thinking': {'breakthrough': '判断变化过程中是否有新物质生成', 'pitfall': '易把干馏误记为物理分馏'},
                'analysis': ['干冰升华只是二氧化碳由固态变为气态，无新物质生成', '其余三项均生成新物质属化学变化，答案为 B'],
            },
        ]
        hydrated, ctrl = qbs.hydrate_questions(minimal, manifest)
        self.assertEqual(ctrl, [])
        scaffold_path = os.path.join(pdir, 'scaffold.json')
        with open(scaffold_path, 'w', encoding='utf-8', newline='\n') as f:
            json.dump({'paper_id': paper_id, 'questions': hydrated}, f, ensure_ascii=False, indent=2)
            f.write('\n')
        return pdir, scaffold_path

    def test_4_and_5_sync_verify_sandbox_and_merge_batch(self):
        pid = '2025-fuzhou-quality_check-chemistry'
        pdir, spath = self._create_sandbox_paper(pid, 1, 2)

        # Test 4a: --verify-scaffold --sync-transcript（不触碰 index.json 与 qb_dir）
        self.assertFalse(os.path.isfile(self.index_file))
        rc = qbs.cmd_verify_scaffold(argparse.Namespace(
            verify_scaffold=pid, sync_transcript=True, allow_existing=False,
        ))
        self.assertEqual(rc, 0)
        self.assertFalse(os.path.isfile(self.index_file), '沙盒校验不得写入共享 index.json')
        self.assertEqual(glob.glob(os.path.join(self.qb_dir, '*', '*.json')), [], '沙盒校验不得写入题库')
        self.assertTrue(os.path.isfile(os.path.join(pdir, 'transcript.txt')))

        with open(os.path.join(pdir, 'manifest.json'), encoding='utf-8') as f:
            mf = json.load(f)
        self.assertIn('transcript.txt', [it['path'] for it in mf['files']], '首次同步必须自动登记 transcript.txt')

        # 幂等再同步一次
        action, _msg, _sum = st.sync_from_scaffold(pid, apply=True)
        self.assertEqual(action, 'apply')
        with open(os.path.join(pdir, 'manifest.json'), encoding='utf-8') as f:
            mf2 = json.load(f)
        self.assertEqual([it['path'] for it in mf2['files']].count('transcript.txt'), 1)

        # Test 5a: 批量原子性拒绝（故意注入一题不合法题）
        pid_bad = '2025-xiamen-quality_check-chemistry'
        _pdir_b, spath_bad = self._create_sandbox_paper(pid_bad, 1, 2)
        with open(spath_bad, encoding='utf-8') as f:
            bad_payload = json.load(f)
        bad_payload['questions'][0]['analysis'] = ['只有一步，违反>=2步规定']
        with open(spath_bad, 'w', encoding='utf-8') as f:
            json.dump(bad_payload, f, ensure_ascii=False, indent=2)

        rc_bad = qbs.cmd_merge_batch(argparse.Namespace(merge_batch=[pid, spath_bad], finalize=False))
        self.assertEqual(rc_bad, 1)
        self.assertEqual(glob.glob(os.path.join(self.qb_dir, '*', '*.json')), [], '前置校验失败不得部分落盘')

        # Test 5b: 修复后批量合入成功并自动生成 index.json
        bad_payload['questions'][0]['analysis'] = ['第一步判定氧化物分类', '第二步得出正确选项为 A']
        with open(spath_bad, 'w', encoding='utf-8') as f:
            json.dump(bad_payload, f, ensure_ascii=False, indent=2)

        rc_ok = qbs.cmd_merge_batch(argparse.Namespace(merge_batch=[pid, spath_bad], finalize=False))
        self.assertEqual(rc_ok, 0)
        out_mod = os.path.join(self.qb_dir, 'chemistry', 'MOCK2025.json')
        self.assertTrue(os.path.isfile(out_mod))
        with open(out_mod, encoding='utf-8') as f:
            merged_qs = json.load(f)['questions']
        self.assertEqual(len(merged_qs), 4)
        self.assertTrue(os.path.isfile(self.index_file))


if __name__ == '__main__':
    unittest.main(verbosity=2)
