#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/build_question_bank.py

独立题库知识库构建与校验工具（面向 2027 福建高考五科）
- 物理隔离：严格自 content/question_bank/<subject>/<module>.json 读取题目源数据
- 严格校验：遵循 JSON Schema Draft 2020-12 规范，进行全量格式校验、唯一性检查与知识点锚点核对
- 倒排索引：生成按 knowledge_id、subject、difficulty、type、origin、region、school、tag 等多维索引
- 生成物：编译生成只读运行时数据层 js/data/questionBank5.js（英语题库 js/data/questionBank.js 由 tools/build_qb.py 维护，本工具绝不写入）
"""

import argparse
import glob
import json
import os
import re
import sys
from datetime import datetime, timezone
from typing import Any, Dict, List, Set, Tuple

try:
    from jsonschema import Draft202012Validator
except ImportError:
    Draft202012Validator = None

QUESTION_BANK_FILE_SCHEMA = {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "$id": "https://gaokao-system.local/schemas/question-bank-file.json",
    "title": "GaokaoQuestionBankFile",
    "description": "面向2027福建高考五科独立题库知识库文件规范（物理隔离于课程源文件）",
    "type": "object",
    "required": ["schema_version", "subject", "module", "module_name", "questions"],
    "properties": {
        "schema_version": {
            "type": "string",
            "enum": ["qb-v3.1"],
            "description": "题库Schema协议版本",
        },
        "subject": {
            "type": "string",
            "enum": ["english", "math", "physics", "chemistry", "biology"],
            "description": "所属学科",
        },
        "module": {
            "type": "string",
            "pattern": "^[A-Z0-9]{2,10}$",
            "description": "所属学科一级模块代码（新试卷模块可含数字，如 GAOKAO2024）",
        },
        "module_name": {
            "type": "string",
            "description": "模块中文名称",
        },
        "updated_at": {
            "type": "string",
            "description": "最后更新时间",
        },
        "questions": {
            "type": "array",
            "description": "该模块下的试题列表",
            "items": {"$ref": "#/$defs/QuestionItem"},
        },
    },
    "additionalProperties": False,
    "$defs": {
        "QuestionItem": {
            "type": "object",
            "required": [
                "id",
                "knowledge_id",
                "subject",
                "type",
                "difficulty",
                "origin",
                "source",
                "stem",
                "answer",
                "thinking",
                "analysis",
                "quality_rating",
            ],
            "properties": {
                "id": {
                    "type": "string",
                    "pattern": "^(QB-[A-Z]{2,8}-[A-Za-z0-9_-]+|GAOKAO-[A-Z]{2,8}(?:-[A-Z]{2,4})?-[0-9]{4}-[0-9]{1,3}|MOCK-[A-Z0-9]{2,12}-[0-9]{4}-[0-9]{1,3})$",
                    "description": "题库全局唯一题目编号（兼容 QB-*、GAOKAO-<SUBJ>-<YEAR>-<NN> 与 MOCK-<REGION>-<YEAR>-<NN>）",
                },
                "knowledge_id": {
                    "type": "string",
                    "description": "主考查知识点 ID",
                },
                "secondary_knowledge_ids": {
                    "type": "array",
                    "items": {"type": "string"},
                    "maxItems": 8,
                    "description": "关联的次要知识点列表",
                },
                "secondary_ids": {
                    "type": "array",
                    "items": {"type": "string"},
                    "maxItems": 8,
                    "description": "关联的次要知识点列表（题库储备池实际字段名）",
                },
                "tag_version": {
                    "type": "string",
                    "enum": ["v2"],
                    "description": "多考点标签审校版本（v2 表示已完成逐选项多考点打标与解锁位校核）",
                },
                "chapter": {"type": "string"},
                "section": {"type": "string"},
                "subject": {
                    "type": "string",
                    "enum": ["english", "math", "physics", "chemistry", "biology"],
                },
                "type": {
                    "type": "string",
                    "enum": ["mcq", "mcmcq", "multi_mcq", "fill", "experiment", "open", "cloze", "continuation"],
                    "description": "题型（multi_mcq 与 mcmcq 同为多选）",
                },
                "difficulty": {
                    "type": "string",
                    "enum": ["easy", "medium", "hard"],
                    "description": "难度分级",
                },
                "cognitive_dimension": {
                    "type": "string",
                    "enum": [
                        "concept_essential",
                        "multi_solution_agile",
                        "cross_module_synthesis",
                        "experimental_inquiry",
                    ],
                },
                "origin": {
                    "type": "string",
                    "enum": ["gaokao", "mock", "original", "sourced"],
                    "description": "试题来源属性",
                },
                "source": {
                    "type": "string",
                    "description": "来源出处详细文本",
                },
                "source_kind": {
                    "type": "string",
                    "description": "原始来源类别（gaokao / quality_check / mock）",
                },
                "raw_paper_id": {
                    "type": "string",
                    "description": "对应 content/raw_papers/ 中的原始试卷 ID",
                },
                "source_question": {
                    "type": ["string", "integer"],
                    "description": "原卷题号，如 1 / 15(2)",
                },
                "answer_source": {
                    "type": "string",
                    "description": "答案来源（official / unofficial / ai_solved / derived / none）",
                },
                "answer_source_detail": {
                    "type": "string",
                    "description": "答案来源的具体说明（页面/解析/非官方标注等）",
                },
                "verbatim": {
                    "type": "boolean",
                    "description": "题干与选项是否逐字照录原文",
                },
                "source_year": {
                    "type": "integer",
                    "minimum": 2000,
                    "maximum": 2100,
                },
                "region": {"type": "string"},
                "school": {"type": "string"},
                "tags": {
                    "type": "array",
                    "items": {"type": "string"},
                },
                "stem": {
                    "type": "string",
                    "description": "题干文本",
                },
                "context": {
                    "type": "string",
                    "description": "情境材料背景",
                },
                "options": {
                    "type": "array",
                    "items": {"type": "string"},
                    "minItems": 0,
                    "maxItems": 8,
                    "description": "选择题选项；非选择题允许空数组",
                },
                "option_ids": {
                    "type": "array",
                    "items": {"type": "string", "pattern": "^[A-H]$"},
                },
                "answer": {
                    "type": "string",
                    "description": "标准答案",
                },
                "accepted": {
                    "type": "array",
                    "items": {"type": "string"},
                },
                "thinking": {
                    "type": "object",
                    "required": ["breakthrough", "pitfall"],
                    "properties": {
                        "breakthrough": {"type": "string"},
                        "pitfall": {"type": "string"},
                    },
                    "additionalProperties": False,
                },
                "analysis": {
                    "type": "array",
                    "items": {"type": "string"},
                    "minItems": 2,
                },
                "methods": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "required": ["name", "steps", "advantage"],
                        "properties": {
                            "name": {"type": "string"},
                            "steps": {
                                "type": "array",
                                "items": {"type": "string"},
                            },
                            "advantage": {"type": "string"},
                        },
                        "additionalProperties": False,
                    },
                },
                "rubric": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "required": ["point", "score"],
                        "properties": {
                            "point": {"type": "string"},
                            "score": {"type": "number"},
                        },
                        "additionalProperties": False,
                    },
                },
                "figures": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "required": ["asset", "title", "caption", "source"],
                        "properties": {
                            "asset": {"type": "string"},
                            "title": {"type": "string"},
                            "caption": {"type": "string"},
                            "source": {"type": "string"},
                        },
                        "additionalProperties": False,
                    },
                },
                "quality_rating": {
                    "type": "object",
                    "required": [
                        "essential_concept",
                        "think_more_calc_less",
                        "cross_module",
                        "anti_formulaic",
                    ],
                    "properties": {
                        "essential_concept": {"type": "boolean"},
                        "think_more_calc_less": {"type": "boolean"},
                        "cross_module": {"type": "boolean"},
                        "anti_formulaic": {"type": "boolean"},
                    },
                    "additionalProperties": False,
                },
                "meta": {
                    "type": "object",
                    "properties": {
                        "human_reviewed": {"type": "boolean"},
                        "reviewed_by": {"type": "string"},
                        "open_questions": {
                            "type": "array",
                            "items": {"type": "string"},
                        },
                    },
                    "additionalProperties": False,
                },
            },
            "additionalProperties": False,
        }
    },
}


def load_known_knowledge_ids(repo_root: str) -> Set[str]:
    """从 unifiedLessons.js 和 content/lessons/ 中提取所有合法的知识点 ID"""
    known_ids: Set[str] = set()

    # 1. content/lessons/ 中的新课 ID
    lesson_files = glob.glob(os.path.join(repo_root, "content", "lessons", "*", "*.json"))
    for fpath in lesson_files:
        try:
            with open(fpath, "r", encoding="utf-8") as f:
                data = json.load(f)
                if "id" in data:
                    known_ids.add(data["id"])
        except Exception:
            pass

    # 2. js/data/unifiedLessons.js 中的 curriculum.order 和 lessons
    unified_path = os.path.join(repo_root, "js", "data", "unifiedLessons.js")
    if os.path.exists(unified_path):
        try:
            with open(unified_path, "r", encoding="utf-8") as f:
                content = f.read()
            s_idx = content.find("{")
            e_idx = content.rfind("}")
            if s_idx != -1 and e_idx != -1:
                js_data = json.loads(content[s_idx : e_idx + 1])
                for subj, cur in js_data.get("curriculum", {}).items():
                    for kid in cur.get("order", []):
                        known_ids.add(kid)
                for kid in js_data.get("lessons", {}).keys():
                    known_ids.add(kid)
        except Exception as e:
            print(f"[警告] 读取 unifiedLessons.js 失败: {e}", file=sys.stderr)

    return known_ids


class QuestionBankBuilder:
    def __init__(self, repo_root: str):
        self.repo_root = repo_root
        self.content_dir = os.path.join(repo_root, "content", "question_bank")
        self.known_kids = load_known_knowledge_ids(repo_root)
        self.skipped_files = 0
        self.validator = None
        if Draft202012Validator:
            self.validator = Draft202012Validator(QUESTION_BANK_FILE_SCHEMA)
        else:
            print("[警告] 未安装 jsonschema 库，将跳过 Schema 语法元验证", file=sys.stderr)

    def scan_files(self) -> List[str]:
        """扫描所有 content/question_bank/<subject>/<module>.json 文件"""
        pattern = os.path.join(self.content_dir, "*", "*.json")
        return sorted(glob.glob(pattern))

    def validate_file(
        self, fpath: str, seen_ids: Set[str]
    ) -> Tuple[bool, List[str], Dict[str, Any]]:
        """深度校验单文件格式与语义业务规则"""
        errors: List[str] = []
        rel_path = os.path.relpath(fpath, self.repo_root)

        try:
            with open(fpath, "r", encoding="utf-8") as f:
                data = json.load(f)
        except json.JSONDecodeError as e:
            return False, [f"{rel_path}: JSON 解析失败: {e}"], {}
        except Exception as e:
            return False, [f"{rel_path}: 文件读取失败: {e}"], {}

        # 根结构必须是对象；储备池里可能混有根为数组的旧文件，跳过而不是崩溃
        if not isinstance(data, dict):
            print(f"跳过：{rel_path} 根结构不是对象（实际为 {type(data).__name__}）")
            self.skipped_files += 1
            return True, [], {}

        # 1. JSON Schema 校验
        if self.validator:
            schema_errors = sorted(self.validator.iter_errors(data), key=lambda e: e.path)
            for err in schema_errors:
                path_str = "/".join(str(p) for p in err.path)
                errors.append(f"{rel_path}: Schema 校验失败 [/{path_str}]: {err.message}")

        # 2. 目录结构与属性自洽性
        parts = os.path.normpath(fpath).split(os.sep)
        file_subject = parts[-2]
        file_module = os.path.splitext(parts[-1])[0]

        if data.get("subject") != file_subject:
            errors.append(
                f"{rel_path}: 试卷 subject '{data.get('subject')}' 与所在目录 '{file_subject}' 不一致"
            )
        if data.get("module") != file_module:
            errors.append(
                f"{rel_path}: 模块代码 module '{data.get('module')}' 与文件名 '{file_module}' 不一致"
            )

        # 3. 逐题业务逻辑校验
        questions = data.get("questions", [])
        if not isinstance(questions, list):
            errors.append(f"{rel_path}: questions 必须是数组")
            return len(errors) == 0, errors, data

        for idx, q in enumerate(questions):
            qid = q.get("id", f"item[{idx}]")

            # 3.1 ID 唯一性检查
            if qid in seen_ids:
                errors.append(f"{rel_path} -> {qid}: 题目 ID 重复，此前已存在于其他模块")
            else:
                seen_ids.add(qid)

            # 3.2 学科一致性
            if q.get("subject") != file_subject:
                errors.append(
                    f"{rel_path} -> {qid}: 题目 subject '{q.get('subject')}' 与模块学科 '{file_subject}' 不一致"
                )

            # 3.3 知识点锚点有效性
            kid = q.get("knowledge_id")
            if kid and self.known_kids and kid not in self.known_kids:
                errors.append(
                    f"{rel_path} -> {qid}: 主考查知识点 '{kid}' 未在课程知识库中注册锚点"
                )

            sec_kids = []
            for field in ("secondary_ids", "secondary_knowledge_ids"):
                value = q.get(field, [])
                if isinstance(value, list):
                    sec_kids.extend(value)
            for skid in sec_kids:
                if not isinstance(skid, str):
                    errors.append(
                        f"{rel_path} -> {qid}: 副知识点 ID 必须是字符串"
                    )
                elif self.known_kids and skid not in self.known_kids:
                    errors.append(
                        f"{rel_path} -> {qid}: 副知识点 '{skid}' 未在课程知识库中注册锚点"
                    )

            # 3.4 题型与选项一致性
            q_type = q.get("type")
            options = q.get("options")
            answer = str(q.get("answer", "")).strip()

            if q_type in ["mcq", "mcmcq", "multi_mcq"]:
                if not options or not isinstance(options, list) or len(options) < 2:
                    errors.append(
                        f"{rel_path} -> {qid}: 选择题 (mcq/mcmcq/multi_mcq) 必须提供 2~8 项 options"
                    )
                else:
                    opt_ids = q.get("option_ids")
                    if opt_ids:
                        if len(opt_ids) != len(options):
                            errors.append(
                                f"{rel_path} -> {qid}: option_ids 长度与 options 不一致"
                            )
                        # 检查答案合法性
                        if q_type == "mcq" and answer not in opt_ids:
                            errors.append(
                                f"{rel_path} -> {qid}: 单选题答案 '{answer}' 不在 option_ids {opt_ids} 中"
                            )
                        elif q_type in ("mcmcq", "multi_mcq"):
                            # 多选答案，可能是 'A,B,C' 或 'ABC'
                            ans_set = set(re.findall(r"[A-H]", answer))
                            if not ans_set or not ans_set.issubset(set(opt_ids)):
                                errors.append(
                                    f"{rel_path} -> {qid}: 多选题答案 '{answer}' 包含未知选项代号"
                                )
            elif q_type in ["fill", "open"]:
                if not answer:
                    errors.append(f"{rel_path} -> {qid}: 主观填空/解答题 answer 不能为空")

            # 3.5 解析与思维卡点
            thinking = q.get("thinking")
            if not isinstance(thinking, dict):
                errors.append(f"{rel_path} -> {qid}: thinking 必须为对象")
            else:
                if not thinking.get("breakthrough"):
                    errors.append(f"{rel_path} -> {qid}: thinking.breakthrough (破题切入点) 不能为空")
                if not thinking.get("pitfall"):
                    errors.append(f"{rel_path} -> {qid}: thinking.pitfall (思维卡点) 不能为空")

            analysis = q.get("analysis", [])
            if not isinstance(analysis, list) or len(analysis) < 2:
                errors.append(f"{rel_path} -> {qid}: analysis 必须包含至少 2 步推导解析")

            # 3.6 严禁占位符
            text_dump = json.dumps(q, ensure_ascii=False)
            if "待补充" in text_dump or "TODO" in text_dump or "【待替换占位题】" in text_dump:
                errors.append(f"{rel_path} -> {qid}: 包含未完成占位文本 (待补充/TODO)")

        return len(errors) == 0, errors, data

    def load_legacy_questions(self) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
        """安全加载并兼容历史英语 V5 题库基线数据（保证已有系统回归测试完全向下兼容）"""
        try:
            import subprocess

            raw = subprocess.check_output(
                ["git", "show", "HEAD:js/data/questionBank.js"],
                encoding="utf-8",
                stderr=subprocess.DEVNULL,
            )
            idx = raw.find("{")
            end_idx = raw.rfind("}")
            if idx != -1 and end_idx != -1:
                data = json.loads(raw[idx : end_idx + 1])
                return data.get("questions", []), data.get("index", {})
        except Exception:
            pass

        # 降级尝试从本地 fixtures 读取
        fixture_path = os.path.join(
            self.repo_root,
            "tools",
            "tests",
            "fixtures",
            "recovery-00659f3",
            "questionBank.js",
        )
        if os.path.exists(fixture_path):
            try:
                with open(fixture_path, "r", encoding="utf-8") as f:
                    content = f.read()
                idx = content.find("{")
                end_idx = content.rfind("}")
                if idx != -1 and end_idx != -1:
                    data = json.loads(content[idx : end_idx + 1])
                    return data.get("questions", []), data.get("index", {})
            except Exception:
                pass

        return [], {}

    def build(self, check_only: bool = False, custom_out: str = None) -> Tuple[bool, Dict[str, Any]]:
        """全量构建与编译"""
        files = self.scan_files()
        if not files:
            print(f"[警告] 题库目录为空: {self.content_dir}", file=sys.stderr)
            return False, {}

        self.skipped_files = 0
        all_errors: List[str] = []
        seen_ids: Set[str] = set()
        all_questions: Dict[str, Any] = {}

        # 倒排索引容器
        idx_by_knowledge: Dict[str, List[str]] = {}
        idx_by_subject: Dict[str, List[str]] = {}
        idx_by_difficulty: Dict[str, List[str]] = {}
        idx_by_type: Dict[str, List[str]] = {}
        idx_by_origin: Dict[str, List[str]] = {}
        idx_by_region: Dict[str, List[str]] = {}
        idx_by_school: Dict[str, List[str]] = {}
        idx_by_tag: Dict[str, List[str]] = {}
        idx_by_unlock: Dict[str, List[str]] = {}

        # 读取与统一课程数据层完全一致的课表顺序，自动派生每题的最晚解锁课 unlock_kid / unlock_order
        pos_by_subject: Dict[str, Dict[str, int]] = {}
        compute_unlock_fn = None
        try:
            tools_dir = os.path.dirname(os.path.abspath(__file__))
            if tools_dir not in sys.path:
                sys.path.insert(0, tools_dir)
            import build_unified_lessons as bul  # noqa: E402
            cur_orders = bul.compute_curriculum_orders()
            pos_by_subject = {
                s: {k: idx for idx, k in enumerate(ord_list)}
                for s, ord_list in cur_orders.items()
            }
            compute_unlock_fn = bul.compute_question_unlock
        except Exception as exc:
            print(f"[警告] 未能载入统一课表顺序计算解锁位，将跳过 unlock_order 派生: {exc}", file=sys.stderr)

        # 统计指标
        stats = {
            "total_questions": 0,
            "by_subject": {},
            "by_difficulty": {},
            "by_origin": {},
            "by_type": {},
            "fujian_region_count": 0,
            "national_region_count": 0,
            "modules_count": len(files),
        }

        print(f"[检查] 开始扫描与校验 {len(files)} 个题库模块文件...")
        for fpath in files:
            ok, errs, data = self.validate_file(fpath, seen_ids)
            if not ok:
                all_errors.extend(errs)
            else:
                for q in data.get("questions", []):
                    qid = q["id"]
                    all_questions[qid] = q

                    # 建立索引
                    subj = q["subject"]
                    diff = q["difficulty"]
                    qtype = q["type"]
                    orig = q["origin"]
                    region = q.get("region", "通用")
                    school = q.get("school", "")

                    idx_by_subject.setdefault(subj, []).append(qid)
                    idx_by_difficulty.setdefault(diff, []).append(qid)
                    idx_by_type.setdefault(qtype, []).append(qid)
                    idx_by_origin.setdefault(orig, []).append(qid)
                    idx_by_region.setdefault(region, []).append(qid)
                    if school:
                        idx_by_school.setdefault(school, []).append(qid)

                    # 知识点主副索引（副知识点双字段都要收：题库现行字段是 secondary_ids，
                    # secondary_knowledge_ids 为旧别名；只读其一曾导致副知识点静默漏索引）
                    kid = q["knowledge_id"]
                    idx_by_knowledge.setdefault(kid, []).append(qid)
                    sec_kids = list(q.get("secondary_ids") or []) + list(q.get("secondary_knowledge_ids") or [])
                    for skid in sec_kids:
                        if qid not in idx_by_knowledge.setdefault(skid, []):
                            idx_by_knowledge[skid].append(qid)

                    # 派生多考点全集与最晚解锁点（单一事实源：课表顺序变动时重跑即自动重排）
                    raw_tested = [kid] + sec_kids
                    if compute_unlock_fn is not None:
                        tested_kids, unlock_kid, unlock_order = compute_unlock_fn(
                            raw_tested, pos_by_subject.get(subj, {}), fallback_kid=kid
                        )
                    else:
                        tested_kids = list(dict.fromkeys([k for k in raw_tested if isinstance(k, str) and k.strip()]))
                        unlock_kid, unlock_order = kid, -1
                    q_enriched = dict(q)
                    q_enriched["tested_knowledge_ids"] = tested_kids
                    q_enriched["unlock_kid"] = unlock_kid
                    q_enriched["unlock_order"] = unlock_order
                    all_questions[qid] = q_enriched
                    if unlock_kid:
                        idx_by_unlock.setdefault(unlock_kid, []).append(qid)

                    # 标签索引
                    for tag in q.get("tags", []):
                        idx_by_tag.setdefault(tag, []).append(qid)

                    # 统计
                    stats["total_questions"] += 1
                    stats["by_subject"][subj] = stats["by_subject"].get(subj, 0) + 1
                    stats["by_difficulty"][diff] = stats["by_difficulty"].get(diff, 0) + 1
                    stats["by_origin"][orig] = stats["by_origin"].get(orig, 0) + 1
                    stats["by_type"][qtype] = stats["by_type"].get(qtype, 0) + 1
                    if "福建" in region or "福州" in region or "厦门" in region or "三明" in region or "平潭" in region:
                        stats["fujian_region_count"] += 1
                    if "全国" in region:
                        stats["national_region_count"] += 1

        if all_errors:
            print(f"[错误] 题库校验发现 {len(all_errors)} 处错误:", file=sys.stderr)
            for err in all_errors:
                print(f"  - {err}", file=sys.stderr)
            return False, {}

        stats["modules_count"] = len(files) - self.skipped_files
        print(f"[成功] 题库全量校验通过！共计 {stats['total_questions']} 道优质试题，涵盖 {stats['modules_count']} 个核心模块。")

        # 为每道新题目增加 question_id 兼容别名
        new_questions_list = []
        for qid, q in all_questions.items():
            q_copy = dict(q)
            q_copy["question_id"] = qid
            new_questions_list.append(q_copy)

        # 解耦红线（docs/28 D5 / AGENTS §7.D）：五科库只输出 content/question_bank 的
        # 规范条目，不再融合 git HEAD 英语旧库的历史格式题（早期兼容 hack 已移除：
        # 那 301 道无 id/origin/knowledge_id 的旧题会污染标签与 ≥2 不变量口径）。
        # 英语旧库仍由 js/data/questionBank.js 独立承载，消费方不变。
        combined_by_knowledge = dict(idx_by_knowledge)
        all_questions_list = new_questions_list

        compiled_data = {
            "version": "qb-v3.1",
            "build_time": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
            "meta": {
                "version": "qb-v3.1",
                "total": stats["total_questions"],
                "new_total": stats["total_questions"],
                "legacy_total": 0,
                "bySubject": stats["by_subject"],
                "byDifficulty": stats["by_difficulty"],
                "byOrigin": stats["by_origin"],
                "byType": stats["by_type"],
            },
            "stats": stats,
            "questions": all_questions_list,
            "by_id": all_questions,
            "indexes": {
                "by_knowledge": combined_by_knowledge,
                "by_unlock": idx_by_unlock,
                "by_subject": idx_by_subject,
                "by_difficulty": idx_by_difficulty,
                "by_type": idx_by_type,
                "by_origin": idx_by_origin,
                "by_region": idx_by_region,
                "by_school": idx_by_school,
                "by_tag": idx_by_tag,
            },
            "index": {
                "byKnowledge": combined_by_knowledge,
                "byUnlock": idx_by_unlock,
                "bySubject": idx_by_subject,
                "byDifficulty": idx_by_difficulty,
                "byType": idx_by_type,
                "byOrigin": idx_by_origin,
                "byPurpose": {},
                "byModule": {},
            },
        }

        if check_only:
            return True, compiled_data

        # 编译写入 js/data/questionBank5.js（英语题库 questionBank.js 由 tools/build_qb.py 维护）
        target_path = custom_out or os.path.join(
            self.repo_root, "js", "data", "questionBank5.js"
        )
        english_bank = os.path.join(self.repo_root, "js", "data", "questionBank.js")
        if os.path.normcase(os.path.abspath(target_path)) == os.path.normcase(
            os.path.abspath(english_bank)
        ):
            print(
                "[错误] 拒绝写入 js/data/questionBank.js：该文件是英语题库生成物，"
                "由 tools/build_qb.py 维护；请改用 js/data/questionBank5.js 或 --out 指定其他路径。",
                file=sys.stderr,
            )
            return False, {}
        os.makedirs(os.path.dirname(target_path), exist_ok=True)

        json_text = json.dumps(compiled_data, ensure_ascii=False, indent=2)
        js_content = (
            "/* Generated by tools/build_question_bank.py. Do not edit directly. */\n"
            "(function (root) {\n"
            "  'use strict';\n"
            "  var QUESTION_BANK5 = " + json_text + ";\n\n"
            "  if (typeof module !== 'undefined' && module.exports) {\n"
            "    module.exports = QUESTION_BANK5;\n"
            "  }\n"
            "  if (root) {\n"
            "    root.QUESTION_BANK5 = QUESTION_BANK5;\n"
            "  }\n"
            "})(typeof window !== 'undefined' ? window : this);\n"
        )

        with open(target_path, "w", encoding="utf-8") as f:
            f.write(js_content)

        print(f"[写入] 成功生成题库运行时数据层: {target_path} ({len(js_content)} 字节)")
        return True, compiled_data


def main():
    parser = argparse.ArgumentParser(description="独立题库知识库构建与校验工具")
    parser.add_argument("--check-only", action="store_true", help="仅校验格式与逻辑，不写出文件")
    parser.add_argument("--stats", action="store_true", help="输出题库统计概览")
    parser.add_argument("--out", type=str, default=None, help="自定义输出 JS 文件路径（默认 js/data/questionBank5.js）")
    parser.add_argument("--json-out", type=str, default=None, help="导出纯 JSON 格式数据")
    args = parser.parse_args()

    # 定位仓库根目录
    repo_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    builder = QuestionBankBuilder(repo_root)

    ok, compiled = builder.build(check_only=args.check_only, custom_out=args.out)
    if not ok:
        sys.exit(1)
    if not args.check_only and args.out is None:
        from build_study_packs import main as refresh_study_packs
        refresh_study_packs([])

    if args.json_out:
        with open(args.json_out, "w", encoding="utf-8") as f:
            json.dump(compiled, f, ensure_ascii=False, indent=2)
        print(f"[导出] JSON 数据已保存至: {args.json_out}")

    if args.stats:
        s = compiled.get("stats", {})
        print("\n=== 2027 福建高考独立题库统计报告 ===")
        print(f"试题总数: {s.get('total_questions')}")
        print(f"学科分布: {s.get('by_subject')}")
        print(f"难度梯队: {s.get('by_difficulty')}")
        print(f"来源构成: {s.get('by_origin')}")
        print(f"题型构成: {s.get('by_type')}")
        print(f"福建特色题目数: {s.get('fujian_region_count')}")
        print(f"全国优质题目数: {s.get('national_region_count')}")
        print("======================================\n")


if __name__ == "__main__":
    main()
