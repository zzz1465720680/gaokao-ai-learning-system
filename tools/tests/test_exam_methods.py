"""备课台账回归。仅读课程目录与教学材料，负例在内存构造。"""

from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import exam_methods as em  # noqa: E402


class ExamMethodsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cards, cls.owners, cls.merged = em.load_catalog(em.ROOT)
        cls.rows, cls.related = em.index_rows(em.ROOT, cls.owners, cls.merged)

    def test_catalog_and_english_source(self):
        self.assertEqual(set(self.owners.values()), set(em.SUBJECTS))
        self.assertTrue(self.cards["GRAM-0004"]["examHow"])
        self.assertTrue(self.cards["CHI-LOGIC-L02"]["rules"])
        self.assertEqual(set(self.owners[k] for k in self.rows), set(em.SUBJECTS))

    def test_merged_course_once_and_reverse_link(self):
        self.assertEqual(em.resolve("FILL-0008", self.merged), "GRAM-0301")
        self.assertNotIn("FILL-0008", self.rows)
        self.assertTrue(any(r["考法ID"].startswith("GRAM-0001-")
                            for r in self.related["GRAM-0301"]))

    def test_reject_cycle(self):
        with self.assertRaisesRegex(ValueError, "循环"):
            em.resolve("a", {"a": {"into": "b"}, "b": {"into": "a"}})

    def test_missing_mapping_is_unknown(self):
        log = StringIO()
        with redirect_stdout(log), patch.object(em, "show_candidates"):
            em.show_course(em.ROOT, "GRAM-0004", self.cards, self.owners, self.merged, {}, {})
        self.assertIn("尚未拆解", log.getvalue())
        self.assertIn("未关联", log.getvalue())
        self.assertIn("examHow", log.getvalue())

    def test_stage_and_reference_errors(self):
        row = self.rows["GRAM-0004"][0]
        evidence = em.anchors(em.read_json(em.ROOT / "content/lessons/english/GRAM-0004.json"))
        for field, value in [("随堂", "P99999"), ("复测", "P01"), ("示范", "E0"),
                             ("复测", "P10#0"), ("关联课", "GRAM-0004"), ("下一步", "-")]:
            with self.subTest(field=field, value=value), self.assertRaises(ValueError):
                self.check_rows([dict(row, **{field: value})])
        # 缺项应列出待查，不诱导为过门禁而编造引用。
        missing = dict(row, 示范="-", 复测="-", 随堂="P06#1.2")
        em.validate(missing, evidence)
        self.assertEqual(em.gaps(missing), ["示范", "复测"])

    def check_rows(self, rows):
        with patch.object(em, "read_rows", lambda p: rows if p.stem == "english" else []):
            em.index_rows(em.ROOT, self.owners, self.merged)

    def test_duplicate_name_or_id_and_wrong_owner(self):
        row = self.rows["GRAM-0004"][0]
        for other in [dict(row, 考法="重复编号"), dict(row, 考法ID="GRAM-0004-F99"),
                      dict(row, 考法ID="FILL-0008-F01"), dict(row, 考法ID="MATH-LOGIC-0005-F01")]:
            with self.subTest(code=other["考法ID"]), self.assertRaises(ValueError):
                self.check_rows([row, other])

    def test_compiled_matches_generated_data(self):
        compiled = em.compile_methods()
        self.assertEqual(compiled, em.load_js_json(em.ROOT / "js/data/unifiedLessons.js")["exam_methods"])
        self.assertEqual([row["id"] for row in em.matching_methods(compiled, "GRAM-0001", "GRAM-0001-P18")],
                         ["GRAM-0001-F04"])
        self.assertEqual(em.matching_methods(compiled, "GRAM-0002", "GRAM-0001-P18"), [])

    def test_wrong_blank_targets(self):
        rows = em.compile_methods()
        links = em.matching_methods(rows, "GRAM-0001", "GRAM-0001-P17",
                                    [{"index": 1, "correct": True}, {"index": 2, "correct": False}])
        self.assertEqual([m["level"] for m in links], ["后置"])
        self.assertEqual(len(em.matching_methods(rows, "GRAM-0001", "GRAM-0001-P17")), 2)

    def test_broken_markdown(self):
        text = (em.ROOT / "docs/考法/english.md").read_text(encoding="utf-8")
        with patch.object(Path, "read_text", return_value=text + "\n| 断行 |"):
            with self.assertRaisesRegex(ValueError, "表格"):
                list(em.read_rows(Path("示例.md")))


if __name__ == "__main__":
    unittest.main()
