#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Regression tests for workflow speedups in fetch_gaokao_paper, sync_transcript, and qbank_scaffold."""

import argparse
import json
import os
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools'))

import fetch_gaokao_paper as fgp
import qbank_scaffold as qs
import sync_transcript as st


class TestQBankWorkflowSpeedups(unittest.TestCase):
    def test_infer_region_accurate(self):
        self.assertEqual(fgp.infer_region('2019-beijing-gaokao-physics', '全国卷'), '北京')
        self.assertEqual(fgp.infer_region('2019-zhejiang-gaokao-english', ''), '浙江')
        self.assertEqual(fgp.infer_region('2023-henan-gaokao-physics', '全国乙卷'), '河南')
        self.assertEqual(fgp.infer_region('2020-national-gaokao-physics', '全国卷II'), '全国')
        self.assertEqual(fgp.infer_region('2018-custom-gaokao-math', '湖北省卷'), '湖北')

    def test_parse_qnum_filter(self):
        self.assertEqual(fgp.parse_qnum_filter('14,23-25'), {14, 23, 24, 25})
        self.assertIsNone(fgp.parse_qnum_filter(None))

    def test_prefill_from_gkcx_detail_and_hydrate(self):
        pdir, manifest = qs.find_paper('2018-beijing-gaokao-physics')
        self.assertIsNotNone(pdir)
        dp = qs._prefill_from_gkcx_detail(pdir, [14])
        self.assertIn(14, dp)
        self.assertIn('分子动理论', dp[14]['stem'])
        self.assertEqual(len(dp[14]['options']), 4)

        hydrated, ctrl = qs.hydrate_questions([
            {
                'source_question': '14',
                'knowledge_id': 'PHY-THERM-0002',
                'stem': dp[14]['stem'],
                'options': ['A. foo', 'B. bar'],
                'answer': 'A',
                'difficulty': 1,
                'figures': [],
            }
        ], manifest)
        self.assertEqual(ctrl, [])
        q = hydrated[0]
        self.assertEqual(q['difficulty'], 'easy')
        self.assertNotIn('figures', q)
        self.assertEqual(q['options'], ['foo', 'bar'])
        self.assertEqual(q['option_ids'], ['A', 'B'])

    def test_sync_from_scaffold_non_destructive_dry_run(self):
        # 2018-beijing-gaokao-physics already has Q14 & Q23 in question_bank while scaffold only holds Q23
        action, msg, summary = st.sync_from_scaffold('2018-beijing-gaokao-physics', apply=False)
        self.assertIn(action, ('ok', 'apply'))
        self.assertIn('保留已入库', msg)
        self.assertEqual(summary.get('mismatch', 0), 0)
        self.assertEqual(summary.get('qnum_not_found', 0), 0)

    def test_compute_qbank_gaps_excludes_listen(self):
        res = qs.compute_qbank_gaps(['english', 'chemistry'])
        self.assertIn('english', res)
        self.assertTrue(all(not c['id'].startswith('LISTEN-') for c in res['english']['cards']))
        self.assertEqual(len(res['chemistry']['must1']), 0)

    def test_import_batch_dry_run_validates_cleanly(self):
        sample = [{
            'paper_id': '2018-beijing-gaokao-physics',
            'source_question': '18',
            'type': 'mcq',
            'knowledge_id': 'PHY-EM-0032',
            'difficulty': 2,
            'cognitive_dimension': 'concept_essential',
            'stem': '某空间存在匀强磁场和匀强电场。一个带电粒子（不计重力）以一定初速度射入该空间后，做匀速直线运动；若仅撤除电场，则该粒子做匀速圆周运动，下列因素与完成上述两类运动无关的是（　　）',
            'options': ['A. 磁场和电场的方向', 'B. 磁场和电场的强弱', 'C. 粒子的电性和电量', 'D. 粒子入射时的速度'],
            'answer': 'C',
            'answer_source': 'unofficial',
            'figures': [],
            'thinking': {
                'breakthrough': '速度选择器条件 qE = qvB 与电性电量 q 无关，仅撤去电场后在匀强磁场中垂直入射必做匀速圆周运动。',
                'pitfall': '误以为电性改变会破坏匀速直线运动平衡，实际电场力与洛伦兹力同时反向仍相互抵消。',
            },
            'analysis': [
                '步骤1（平衡条件分析）：带电粒子在正交匀强电磁场中做匀速直线运动，满足电场力与洛伦兹力等大反向，即 qE = qvB，消去电荷量 q 得 v = E/B，该条件仅依赖电场与磁场的方向、强弱以及粒子入射速度。',
                '步骤2（撤电场后运动分析）：无论粒子带正电还是负电、电量多大，只要撤去电场且初速度垂直于磁场，洛伦兹力总提供向心力使其做匀速圆周运动，故与粒子的电性和电量无关，选 C。',
            ],
        }]
        fd, path = tempfile.mkstemp(suffix='.json', prefix='qbank_batch_test_')
        os.close(fd)
        try:
            with open(path, 'w', encoding='utf-8') as f:
                json.dump(sample, f, ensure_ascii=False)
            args = argparse.Namespace(
                import_batch=path, dry_run=True, finalize=False,
                id_prefix=None, raw_qnum_id=False,
            )
            rc = qs.cmd_import_batch(args)
            self.assertEqual(rc, 0)
        finally:
            if os.path.exists(path):
                os.remove(path)


    def test_suggest_paper_id_and_remote_scorer(self):
        self.assertEqual(fgp.suggest_paper_id('2021', '全国甲卷', 'math', '数学（理）'), '2021-national_jia-gaokao-math')
        self.assertEqual(fgp.suggest_paper_id('2021', '全国甲卷', 'math', '数学（文）'), '2021-national_jia_wen-gaokao-math')
        self.assertEqual(fgp.suggest_paper_id('2025', '黑吉辽蒙卷', 'physics', '物理'), '2025-heijiliaomeng-gaokao-physics')
        self.assertEqual(fgp.infer_region('2021-national_jia_wen-gaokao-math', ''), '全国甲卷(文)')

        sc1, m1 = fgp.score_remote_question(
            'physics', 'PHY-EXP-0020', '油膜法估测分子尺寸',
            fgp._extract_gap_terms('physics', 'PHY-EXP-0020', '油膜法估测分子尺寸'),
            '某同学用油膜法估测油酸分子直径，先在水面撒上爽身粉。', '', 'A')
        self.assertGreaterEqual(sc1, 0.8)
        self.assertIn('油膜', m1)

        sc2, m2 = fgp.score_remote_question(
            'english', 'VOC-0004', 'adapt / adopt / adjust 辨析',
            fgp._extract_gap_terms('english', 'VOC-0004', 'adapt / adopt / adjust 辨析'),
            'It took her months to ____ to the new school.', 'A. adapt B. adopt C. adjust D. admit', 'A')
        self.assertGreaterEqual(sc2, 1.5)
        self.assertTrue(any('adapt(opt)' in x for x in m2))


if __name__ == '__main__':
    unittest.main()
