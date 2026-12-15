#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
check_chinese_content.py — 高考语文底层能力重构结构化内容静态质量校验门禁

依据规范：
  - ORIGINAL_REQUEST.md
  - docs/27-语文学习系统改进与融合方案.md
  - .agents/teamwork/orchestrator/PROJECT.md
  - .agents/teamwork/teamwork_explorer_survey_chinese_1/handoff.md (Schema 规范与九重检查契约)

九重校验机制（CHK-01 ～ CHK-09）：
  - CHK-01: 目录结构与篇目齐全度（content/chinese 及其四大板块子目录存在，全量/严格模式下篇目齐全）
  - CHK-02: UTF-8 编码与标准 JSON 语法解析（无 BOM，无语法报错）
  - CHK-03: Schema 白名单与必要字段完整性（顶层及二级嵌套结构严格校验）
  - CHK-04: ID 全局唯一性与命名契约（篇目 ID 正则校验、全库子项 ID 无碰撞）
  - CHK-05: catalog 索引双向一致性（登记文件与磁盘实际数据 100% 对齐）
  - CHK-06: 原文强引证与子串锚定核验（古诗字词、文学潜台词引文、改句对比、学术术语精准子串锚定，防 AI 幻觉）
  - CHK-07: 量化指标与篇幅硬性边界（深度阅读总字数>=1500、费曼概括 140~220 字、800字作文示范>=800、分句数与卡片数底线）
  - CHK-08: 题源真实性与原创标注审查（origin 必为 sourced 或 original，严禁伪造真题）
  - CHK-09: 禁用词、劣质套话与未解析占位符排查（严禁 TODO、TBD、待替换、内部泄露词）

用法：
  python -X utf8 tools/check_chinese_content.py                 # 默认全量检查已存在的文件与目录
  python -X utf8 tools/check_chinese_content.py --path <path>  # 检查指定文件或子目录
  python -X utf8 tools/check_chinese_content.py --catalog-only # 仅校验 catalog.json 及其关联一致性
  python -X utf8 tools/check_chinese_content.py --strict       # 严格模式：强制要求全量 54 份核心资产与 catalog.json 必须完整存在
  python -X utf8 tools/check_chinese_content.py --self-test    # 运行自测套件验证所有规则生效
"""

import argparse
import json
import os
import re
import sys
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple, Any

ROOT = Path(__file__).resolve().parent.parent
CHINESE_DIR = ROOT / 'content' / 'chinese'

SUBDIRS = (
    'deep_reading',
    'logic_writing',
    'classical_poetry',
    'literature_subtext',
)

# ---------------------------------------------------------------------------
# 正则规则与常量定义
# ---------------------------------------------------------------------------

ID_REGEX_TOPIC = re.compile(
    r'^CHI-(DEEP-D(0[1-9]|[1-9][0-9])|LOGIC-L0[1-8]|CLASSIC-C(0[1-9]|[1-9][0-9])|SUBTEXT-S(0[1-9]|[1-9][0-9]))$'
)
ID_REGEX_DEEP = re.compile(r'^CHI-DEEP-D(0[1-9]|[1-9][0-9])$')
ID_REGEX_LOGIC = re.compile(r'^CHI-LOGIC-L0[1-8]$')
ID_REGEX_CLASSIC = re.compile(r'^CHI-CLASSIC-C(0[1-9]|[1-9][0-9])$')
ID_REGEX_SUBTEXT = re.compile(r'^CHI-SUBTEXT-S(0[1-9]|[1-9][0-9])$')

DOMAIN_CODE_REGEX = re.compile(r'^D(0[1-9]|[1-9][0-9])$')
LOGIC_CODE_REGEX = re.compile(r'^L0[1-8]$')
CLASSIC_CODE_REGEX = re.compile(r'^C(0[1-9]|[1-9][0-9])$')
SUBTEXT_CODE_REGEX = re.compile(r'^S(0[1-9]|[1-9][0-9])$')

PLACEHOLDER_REGEX = re.compile(
    r'\b(TODO|TBD|FIXME)\b|【待替换】|待替换|【待补充】|待补充|\[待写\]|【待写】|待写|【审题要点】',
    re.IGNORECASE
)

FORBIDDEN_LEAK_WORDS = (
    'AUTHOR_DRAFT', 'SR-AI', 'SR-CHEM', 'SR-BIO', 'SR-CS', 'MATH-SRC'
)

# ---------------------------------------------------------------------------
# Schema 键白名单与必要字段定义
# ---------------------------------------------------------------------------

CATALOG_ALLOWED_KEYS = frozenset((
    'version', 'updated_at', 'schema_standard', 'title', 'description', 'taxonomy', 'modules'
))

DEEP_READING_ALLOWED_KEYS = frozenset((
    'id', 'domain_code', 'domain_name', 'title', 'author', 'source',
    'word_count', 'difficulty', 'core_competencies', 'reading_guide',
    'text_paragraphs', 'jargon_glossary', 'logic_chain',
    'feynman_summary', 'dialectical_confrontation', 'meta'
))

LOGIC_LESSON_ALLOWED_KEYS = frozenset((
    'id', 'lesson_no', 'code', 'title', 'subheading', 'target_skill',
    'integrated_language_points', 'concept_explanation', 'case_studies',
    'integrated_language_application', 'classroom_practice', 'meta'
))

PROMPTS_800W_ALLOWED_KEYS = frozenset((
    'id', 'version', 'title', 'description', 'prompts'
))

CLASSICAL_POETRY_ALLOWED_KEYS = frozenset((
    'id', 'code', 'series', 'series_name', 'title', 'author', 'source',
    'era', 'intro', 'sentence_pairs', 'keyword_cards', 'comprehension_checks', 'meta'
))

VOCABULARY_INDEX_ALLOWED_KEYS = frozenset((
    'version', 'updated_at', 'description', 'words'
))

LITERATURE_SUBTEXT_ALLOWED_KEYS = frozenset((
    'id', 'code', 'title', 'author', 'source', 'theme', 'reading_guide',
    'paragraphs', 'subtext_annotations', 'contrastive_analyses', 'reading_questions', 'meta'
))


# ---------------------------------------------------------------------------
# 问题记录类与上下文
# ---------------------------------------------------------------------------

class Issue:
    def __init__(self, rule_id: str, file_path: str, field_path: str, message: str, severity: str = "ERROR"):
        self.rule_id = rule_id
        self.file_path = str(file_path)
        self.field_path = field_path
        self.message = message
        self.severity = severity

    def __str__(self) -> str:
        loc = f"{self.file_path} -> {self.field_path}" if self.field_path else self.file_path
        return f"[{self.rule_id} {self.severity}] {loc}: {self.message}"


class ValidationContext:
    def __init__(self, chinese_dir: Path):
        self.chinese_dir = chinese_dir
        self.issues: List[Issue] = []
        self.seen_ids: Dict[str, Tuple[str, str]] = {}  # id -> (file_path, field_location)
        self.checked_files_count = 0

    def add_issue(self, rule_id: str, file_path: Any, field_path: str, message: str, severity: str = "ERROR"):
        self.issues.append(Issue(rule_id, str(file_path), field_path, message, severity))

    def register_id(self, item_id: str, file_path: Any, field_path: str, rule_id: str = "CHK-04") -> bool:
        """注册并检查 ID 全局唯一性"""
        if not item_id or not isinstance(item_id, str):
            self.add_issue(rule_id, file_path, field_path, f"ID 必须为非空字符串，实际得到: {repr(item_id)}")
            return False
        item_id = item_id.strip()
        if item_id in self.seen_ids:
            prev_file, prev_field = self.seen_ids[item_id]
            self.add_issue(
                rule_id, file_path, field_path,
                f"检测到全局重复 ID '{item_id}'！首次出现于: {prev_file} -> {prev_field}"
            )
            return False
        self.seen_ids[item_id] = (str(file_path), field_path)
        return True

    @property
    def error_count(self) -> int:
        return sum(1 for i in self.issues if i.severity == "ERROR")

    @property
    def warning_count(self) -> int:
        return sum(1 for i in self.issues if i.severity == "WARNING")


# ---------------------------------------------------------------------------
# 实用辅助函数
# ---------------------------------------------------------------------------

def count_words(text: str) -> int:
    """统计中文字符、英文单词及数字的核心有效字数（排除空白排版符）"""
    if not text or not isinstance(text, str):
        return 0
    return len(re.findall(r'[\u4e00-\u9fa5a-zA-Z0-9]', text))


def check_placeholders_and_empty(
    val: Any,
    field_path: str,
    file_path: str,
    ctx: ValidationContext,
    allowed_empty_keys: Optional[Set[str]] = None
):
    """CHK-09: 递归排查占位符、系统泄露词及非法空字符串"""
    if allowed_empty_keys is None:
        allowed_empty_keys = {'grammar_note', 'audio', 'asset', 'svg', 'coords'}

    if isinstance(val, str):
        # 1. 占位符排查
        m = PLACEHOLDER_REGEX.search(val)
        if m:
            ctx.add_issue("CHK-09", file_path, field_path, f"包含未解析的占位符/模板标记: '{m.group(0)}'")
        # 2. 系统泄露词排查
        for leak in FORBIDDEN_LEAK_WORDS:
            if leak in val:
                ctx.add_issue("CHK-09", file_path, field_path, f"包含 AGENTS.md 禁止的系统内部泄露词: '{leak}'")
        # 3. 空白串排查
        last_key = field_path.split('.')[-1].split('[')[0]
        if not val.strip() and last_key not in allowed_empty_keys:
            ctx.add_issue("CHK-09", file_path, field_path, "文本内容为空或仅包含空白字符")
    elif isinstance(val, dict):
        for k, v in val.items():
            sub_path = f"{field_path}.{k}" if field_path else k
            check_placeholders_and_empty(v, sub_path, file_path, ctx, allowed_empty_keys)
    elif isinstance(val, list):
        for i, item in enumerate(val):
            sub_path = f"{field_path}[{i}]"
            check_placeholders_and_empty(item, sub_path, file_path, ctx, allowed_empty_keys)


def check_question_origin(q: dict, field_path: str, file_path: str, ctx: ValidationContext):
    """CHK-08: 题源出处与原创标注核验"""
    origin = q.get('origin')
    if origin not in ('sourced', 'original'):
        ctx.add_issue(
            "CHK-08", file_path, f"{field_path}.origin",
            f"题目 origin 必须明确标注为 'sourced' 或 'original'，实际为: {repr(origin)}"
        )
    source = q.get('source')
    if not source or not isinstance(source, str) or not source.strip():
        ctx.add_issue(
            "CHK-08", file_path, f"{field_path}.source",
            "题目 source 不能为空，真题需写明卷别年份，原创需写明 'AI 原创'"
        )
    else:
        if origin == 'original' and not any(k in source for k in ('原创', 'AI 原创', '自研')):
            ctx.add_issue(
                "CHK-08", file_path, f"{field_path}.source",
                f"原创题 source 必须包含 'AI 原创' 或 '原创'，实际为: '{source}'"
            )


# ---------------------------------------------------------------------------
# 板块 1: 跨学科深度阅读（deep_reading）校验
# ---------------------------------------------------------------------------

def validate_deep_reading(data: dict, file_path: Path, ctx: ValidationContext):
    rel_path = file_path.relative_to(ctx.chinese_dir.parent)

    # 1. CHK-03: 顶层键白名单与必填字段
    keys = set(data.keys())
    missing = DEEP_READING_ALLOWED_KEYS - keys
    if missing:
        ctx.add_issue("CHK-03", rel_path, "", f"缺失必要顶层字段: {sorted(missing)}")
    extra = keys - DEEP_READING_ALLOWED_KEYS
    if extra:
        ctx.add_issue("CHK-03", rel_path, "", f"包含未定义的非标准扩展字段: {sorted(extra)}")

    # 2. CHK-04: ID 正则与文件名一致性
    item_id = data.get('id', '')
    if not ID_REGEX_DEEP.match(str(item_id)):
        ctx.add_issue("CHK-04", rel_path, "id", f"篇目 ID '{item_id}' 不符合规范正则 CHI-DEEP-D(01~25)")
    if file_path.stem != item_id:
        ctx.add_issue("CHK-04", rel_path, "id", f"文件名 '{file_path.name}' 与内部 ID '{item_id}' 不一致")
    ctx.register_id(item_id, rel_path, "id")

    domain_code = data.get('domain_code', '')
    if not DOMAIN_CODE_REGEX.match(str(domain_code)):
        ctx.add_issue("CHK-03", rel_path, "domain_code", f"domain_code '{domain_code}' 不符合 D(01~25)")
    elif item_id and f"CHI-DEEP-{domain_code}" != item_id:
        ctx.add_issue("CHK-03", rel_path, "domain_code", f"domain_code '{domain_code}' 与 ID '{item_id}' 编号不匹配")

    # 3. 段落与字数（CHK-07）
    paragraphs = data.get('text_paragraphs', [])
    if not isinstance(paragraphs, list) or len(paragraphs) == 0:
        ctx.add_issue("CHK-03", rel_path, "text_paragraphs", "text_paragraphs 必须为非空段落列表")
        para_map = {}
        total_text = ""
    else:
        para_map = {}
        total_text = ""
        for i, p in enumerate(paragraphs):
            if not isinstance(p, dict):
                ctx.add_issue("CHK-03", rel_path, f"text_paragraphs[{i}]", "段落元素必须为 dict")
                continue
            pid = p.get('id')
            ptext = p.get('text', '')
            if pid is None or not isinstance(pid, int):
                ctx.add_issue("CHK-03", rel_path, f"text_paragraphs[{i}].id", "段落 id 必须为正整数")
            elif pid in para_map:
                ctx.add_issue("CHK-04", rel_path, f"text_paragraphs[{i}].id", f"段落 id {pid} 重复")
            else:
                para_map[pid] = ptext
            total_text += ptext

        total_words = count_words(total_text)
        if total_words < 1500:
            ctx.add_issue(
                "CHK-07", rel_path, "text_paragraphs",
                f"文章正文核心有效字数 ({total_words}) 未达到跨学科深度阅读底线 (>= 1500 字)"
            )

    # 4. CHK-06: 生僻术语与段落子串锚定
    glossary = data.get('jargon_glossary', [])
    if not isinstance(glossary, list) or len(glossary) == 0:
        ctx.add_issue("CHK-03", rel_path, "jargon_glossary", "jargon_glossary 必须为非空列表")
    else:
        for i, g in enumerate(glossary):
            gid = g.get('id', f"J{i+1}")
            ctx.register_id(f"{item_id}-{gid}", rel_path, f"jargon_glossary[{i}].id")
            c_para_id = g.get('context_paragraph')
            term = g.get('term', '')
            if c_para_id not in para_map:
                ctx.add_issue(
                    "CHK-06", rel_path, f"jargon_glossary[{i}].context_paragraph",
                    f"context_paragraph 指向的段落 ID {c_para_id} 不存在于 text_paragraphs"
                )
            else:
                # 提取术语基础词（剔除中英文括号及英文注释）
                base_term = re.sub(r'[（(][^）)]*[）)]', '', term).strip()
                target_para_text = para_map[c_para_id]
                if term not in target_para_text and base_term not in target_para_text:
                    ctx.add_issue(
                        "CHK-06", rel_path, f"jargon_glossary[{i}].term",
                        f"学术术语 '{term}' (核心词 '{base_term}') 未在第 {c_para_id} 段原文中出现，子串锚定失败！"
                    )

    # 5. 核心脉络链结构（CHK-03）
    logic_chain = data.get('logic_chain', {})
    if not isinstance(logic_chain, dict):
        ctx.add_issue("CHK-03", rel_path, "logic_chain", "logic_chain 必须为 dict")
    else:
        for f in ('target_to_overturn', 'core_thesis', 'logical_structure_type', 'reasoning_steps'):
            if f not in logic_chain or not logic_chain[f]:
                ctx.add_issue("CHK-03", rel_path, f"logic_chain.{f}", f"缺失字段 {f}")
        steps = logic_chain.get('reasoning_steps', [])
        if isinstance(steps, list):
            for i, st in enumerate(steps):
                for req in ('step', 'mechanism', 'evidence', 'deduction'):
                    if req not in st:
                        ctx.add_issue("CHK-03", rel_path, f"logic_chain.reasoning_steps[{i}].{req}", "缺失步骤字段")

    # 6. 费曼概括字数约束（CHK-07）
    feynman = data.get('feynman_summary', {})
    if not isinstance(feynman, dict):
        ctx.add_issue("CHK-03", rel_path, "feynman_summary", "feynman_summary 必须为 dict")
    else:
        summary = feynman.get('model_summary', '')
        summary_words = count_words(summary)
        if not (140 <= summary_words <= 220):
            ctx.add_issue(
                "CHK-07", rel_path, "feynman_summary.model_summary",
                f"费曼概括字数 ({summary_words}) 超出 180 字标准容差区间 [140, 220]"
            )

    # 7. 辩证追问与反诘（CHK-03）
    confront = data.get('dialectical_confrontation', {})
    if not isinstance(confront, dict):
        ctx.add_issue("CHK-03", rel_path, "dialectical_confrontation", "dialectical_confrontation 必须为 dict")
    else:
        for f in ('question', 'confrontation_type', 'model_response', 'scoring_criteria'):
            if f not in confront or not confront[f]:
                ctx.add_issue("CHK-03", rel_path, f"dialectical_confrontation.{f}", f"缺失字段 {f}")


# ---------------------------------------------------------------------------
# 板块 2: 非形式逻辑学与深度写作（logic_writing）校验
# ---------------------------------------------------------------------------

def validate_logic_writing_lesson(data: dict, file_path: Path, ctx: ValidationContext):
    rel_path = file_path.relative_to(ctx.chinese_dir.parent)

    keys = set(data.keys())
    missing = LOGIC_LESSON_ALLOWED_KEYS - keys
    if missing:
        ctx.add_issue("CHK-03", rel_path, "", f"缺失必要顶层字段: {sorted(missing)}")
    extra = keys - LOGIC_LESSON_ALLOWED_KEYS
    if extra:
        ctx.add_issue("CHK-03", rel_path, "", f"包含未定义的非标准扩展字段: {sorted(extra)}")

    item_id = data.get('id', '')
    if not ID_REGEX_LOGIC.match(str(item_id)):
        ctx.add_issue("CHK-04", rel_path, "id", f"篇目 ID '{item_id}' 不符合规范正则 CHI-LOGIC-L(01~08)")
    if file_path.stem != item_id:
        ctx.add_issue("CHK-04", rel_path, "id", f"文件名 '{file_path.name}' 与内部 ID '{item_id}' 不一致")
    ctx.register_id(item_id, rel_path, "id")

    lesson_no = data.get('lesson_no')
    code = data.get('code', '')
    if not isinstance(lesson_no, int) or not (1 <= lesson_no <= 8):
        ctx.add_issue("CHK-03", rel_path, "lesson_no", f"lesson_no 必须在 1~8 之间，实际为 {lesson_no}")
    elif code != f"L0{lesson_no}":
        ctx.add_issue("CHK-03", rel_path, "code", f"code '{code}' 与 lesson_no {lesson_no} 不匹配")

    # 概念阐释
    concept = data.get('concept_explanation', {})
    if not isinstance(concept, dict):
        ctx.add_issue("CHK-03", rel_path, "concept_explanation", "concept_explanation 必须为 dict")
    else:
        for f in ('pain_point', 'plain_concept', 'formal_tool'):
            if f not in concept or not concept[f]:
                ctx.add_issue("CHK-03", rel_path, f"concept_explanation.{f}", f"缺失字段 {f}")

    # 正反案例
    cases = data.get('case_studies', [])
    if not isinstance(cases, list) or len(cases) == 0:
        ctx.add_issue("CHK-03", rel_path, "case_studies", "case_studies 必须为非空列表")
    else:
        for i, cs in enumerate(cases):
            cs_id = cs.get('id', f"CASE-{i+1}")
            ctx.register_id(f"{item_id}-{cs_id}", rel_path, f"case_studies[{i}].id")
            for req in ('case_title', 'negative_case', 'flaw_diagnosis', 'positive_case', 'takeaway'):
                if req not in cs or not cs[req]:
                    ctx.add_issue("CHK-03", rel_path, f"case_studies[{i}].{req}", f"缺失案例字段 {req}")

    # 融入语用实战
    lang_apps = data.get('integrated_language_application', [])
    if not isinstance(lang_apps, list) or len(lang_apps) == 0:
        ctx.add_issue("CHK-03", rel_path, "integrated_language_application", "必须包含至少 1 项融合语用实战分析")
    else:
        for i, app in enumerate(lang_apps):
            app_id = app.get('id', f"LANG-{i+1}")
            ctx.register_id(f"{item_id}-{app_id}", rel_path, f"integrated_language_application[{i}].id")
            for req in ('type', 'skill', 'prompt'):
                if req not in app or not app[req]:
                    ctx.add_issue("CHK-03", rel_path, f"integrated_language_application[{i}].{req}", f"缺失语用字段 {req}")

    # 随堂小测练习题（CHK-08 题源审查）
    practice = data.get('classroom_practice', [])
    if not isinstance(practice, list) or len(practice) == 0:
        ctx.add_issue("CHK-03", rel_path, "classroom_practice", "必须包含随堂练习题")
    else:
        for i, q in enumerate(practice):
            qid = q.get('id', f"{item_id}-Q{i+1}")
            ctx.register_id(qid, rel_path, f"classroom_practice[{i}].id")
            if 'stem' not in q or not q['stem']:
                ctx.add_issue("CHK-03", rel_path, f"classroom_practice[{i}].stem", "题目题干不能为空")
            if q.get('type') == 'choice' and (not q.get('options') or len(q['options']) < 2):
                ctx.add_issue("CHK-03", rel_path, f"classroom_practice[{i}].options", "选择题必须包含至少 2 个选项")
            check_question_origin(q, f"classroom_practice[{i}]", rel_path, ctx)


def validate_prompts_800w(data: dict, file_path: Path, ctx: ValidationContext):
    """校验 800 字思辨写作命题库"""
    rel_path = file_path.relative_to(ctx.chinese_dir.parent)

    keys = set(data.keys())
    missing = PROMPTS_800W_ALLOWED_KEYS - keys
    if missing:
        ctx.add_issue("CHK-03", rel_path, "", f"缺失必要顶层字段: {sorted(missing)}")
    extra = keys - PROMPTS_800W_ALLOWED_KEYS
    if extra:
        ctx.add_issue("CHK-03", rel_path, "", f"包含未定义的非标准扩展字段: {sorted(extra)}")

    prompts = data.get('prompts', [])
    if not isinstance(prompts, list) or len(prompts) == 0:
        ctx.add_issue("CHK-03", rel_path, "prompts", "prompts 命题列表必须为非空")
        return

    for i, p in enumerate(prompts):
        pid = p.get('id', f"PROMPT-{i+1}")
        ctx.register_id(pid, rel_path, f"prompts[{i}].id")
        for req in ('title', 'exam_source', 'material', 'task_instruction', 'core_tension',
                    'concept_framing', 'dialectic_angles', 'four_step_scaffold', 'model_essay', 'scoring_rubric'):
            if req not in p or not p[req]:
                ctx.add_issue("CHK-03", rel_path, f"prompts[{i}].{req}", f"缺失命题字段 {req}")

        # 四步脚手架
        scaffold = p.get('four_step_scaffold', {})
        if isinstance(scaffold, dict):
            for step in ('qi_introduction', 'cheng_elaboration', 'zhuan_steelmanning', 'he_resolution'):
                if step not in scaffold or not scaffold[step]:
                    ctx.add_issue("CHK-03", rel_path, f"prompts[{i}].four_step_scaffold.{step}", f"缺失脚手架阶段 {step}")

        # CHK-07: 范文字数 >= 800
        essay = p.get('model_essay', {})
        if isinstance(essay, dict):
            content = essay.get('content', '')
            essay_words = count_words(content)
            if essay_words < 800:
                ctx.add_issue(
                    "CHK-07", rel_path, f"prompts[{i}].model_essay.content",
                    f"高考作文范文字数 ({essay_words}) 未达到高考 800 字硬性基线 (>= 800 字)"
                )


# ---------------------------------------------------------------------------
# 板块 3: 文言文与古诗沉浸伴读（classical_poetry）校验
# ---------------------------------------------------------------------------

def validate_classical_poetry_lesson(data: dict, file_path: Path, ctx: ValidationContext):
    rel_path = file_path.relative_to(ctx.chinese_dir.parent)

    keys = set(data.keys())
    missing = CLASSICAL_POETRY_ALLOWED_KEYS - keys
    if missing:
        ctx.add_issue("CHK-03", rel_path, "", f"缺失必要顶层字段: {sorted(missing)}")
    extra = keys - CLASSICAL_POETRY_ALLOWED_KEYS
    if extra:
        ctx.add_issue("CHK-03", rel_path, "", f"包含未定义的非标准扩展字段: {sorted(extra)}")

    item_id = data.get('id', '')
    if not ID_REGEX_CLASSIC.match(str(item_id)):
        ctx.add_issue("CHK-04", rel_path, "id", f"篇目 ID '{item_id}' 不符合规范正则 CHI-CLASSIC-C(01~99)")
    if file_path.stem != item_id:
        ctx.add_issue("CHK-04", rel_path, "id", f"文件名 '{file_path.name}' 与内部 ID '{item_id}' 不一致")
    ctx.register_id(item_id, rel_path, "id")

    is_poetry = data.get('series') == 'series_poetry'
    min_sentences = 4 if is_poetry else 15
    min_cards = 4 if is_poetry else 8

    # 分句对齐与字数底线（CHK-07: 文言 >= 15 句，古诗鉴赏 >= 4 句）
    sentences = data.get('sentence_pairs', [])
    sent_map = {}
    if not isinstance(sentences, list) or len(sentences) == 0:
        ctx.add_issue("CHK-03", rel_path, "sentence_pairs", "sentence_pairs 必须为非空分句列表")
    else:
        if len(sentences) < min_sentences:
            ctx.add_issue(
                "CHK-07", rel_path, "sentence_pairs",
                f"古诗文伴读分句数 ({len(sentences)}) 未达到底线要求 (>= {min_sentences} 句)"
            )
        for i, s in enumerate(sentences):
            sid = s.get('sentence_id')
            orig = s.get('original', '')
            trans = s.get('translation', '')
            if sid is None or not isinstance(sid, int):
                ctx.add_issue("CHK-03", rel_path, f"sentence_pairs[{i}].sentence_id", "sentence_id 必须为整数")
            elif sid in sent_map:
                ctx.add_issue("CHK-04", rel_path, f"sentence_pairs[{i}].sentence_id", f"sentence_id {sid} 重复")
            else:
                sent_map[sid] = orig
            if not orig.strip():
                ctx.add_issue("CHK-03", rel_path, f"sentence_pairs[{i}].original", "分句原文不能为空")
            if not trans.strip():
                ctx.add_issue("CHK-03", rel_path, f"sentence_pairs[{i}].translation", "分句直译不能为空")

    # 字词卡片与子串锚定（CHK-06 与 CHK-07: 文言 >= 8 张，古诗 >= 4 张）
    cards = data.get('keyword_cards', [])
    if not isinstance(cards, list) or len(cards) == 0:
        ctx.add_issue("CHK-03", rel_path, "keyword_cards", "keyword_cards 必须为非空字词卡片列表")
    else:
        if len(cards) < min_cards:
            ctx.add_issue(
                "CHK-07", rel_path, "keyword_cards",
                f"重点字词卡片数 ({len(cards)}) 未达到底线要求 (>= {min_cards} 张)"
            )
        for i, card in enumerate(cards):
            cid = card.get('card_id', f"KW-{i+1}")
            ctx.register_id(f"{item_id}-{cid}", rel_path, f"keyword_cards[{i}].card_id")
            sid = card.get('sentence_id')
            word = card.get('word', '')

            if not word or not isinstance(word, str):
                ctx.add_issue("CHK-03", rel_path, f"keyword_cards[{i}].word", "卡片字词不能为空")
            elif sid not in sent_map:
                ctx.add_issue(
                    "CHK-06", rel_path, f"keyword_cards[{i}].sentence_id",
                    f"卡片指向的 sentence_id {sid} 不存在于 sentence_pairs"
                )
            else:
                orig_sent = sent_map[sid]
                # CHK-06: 严格子串匹配
                if word not in orig_sent:
                    ctx.add_issue(
                        "CHK-06", rel_path, f"keyword_cards[{i}].word",
                        f"重点字词 '{word}' 不是第 {sid} 句原文 '{orig_sent}' 的严格子串，锚定失败！"
                    )

            if card.get('word_type') not in ('real', 'function'):
                ctx.add_issue(
                    "CHK-03", rel_path, f"keyword_cards[{i}].word_type",
                    f"word_type 必须为 'real'(实词) 或 'function'(虚词)，实际为 {card.get('word_type')}"
                )

    # 读懂检验题目（CHK-08）
    checks = data.get('comprehension_checks', [])
    if not isinstance(checks, list) or len(checks) == 0:
        ctx.add_issue("CHK-03", rel_path, "comprehension_checks", "必须包含读懂检验题目")
    else:
        for i, q in enumerate(checks):
            qid = q.get('id', f"{item_id}-Q{i+1}")
            ctx.register_id(qid, rel_path, f"comprehension_checks[{i}].id")
            if 'stem' not in q or not q['stem']:
                ctx.add_issue("CHK-03", rel_path, f"comprehension_checks[{i}].stem", "题目 stem 不能为空")
            check_question_origin(q, f"comprehension_checks[{i}]", rel_path, ctx)


def validate_vocabulary_index(data: dict, file_path: Path, ctx: ValidationContext):
    """校验文言文高频词汇全篇索引库"""
    rel_path = file_path.relative_to(ctx.chinese_dir.parent)

    keys = set(data.keys())
    missing = VOCABULARY_INDEX_ALLOWED_KEYS - keys
    if missing:
        ctx.add_issue("CHK-03", rel_path, "", f"缺失必要顶层字段: {sorted(missing)}")
    extra = keys - VOCABULARY_INDEX_ALLOWED_KEYS
    if extra:
        ctx.add_issue("CHK-03", rel_path, "", f"包含未定义的非标准扩展字段: {sorted(extra)}")

    words = data.get('words', [])
    if not isinstance(words, list) or len(words) == 0:
        ctx.add_issue("CHK-03", rel_path, "words", "words 必须为非空词汇列表")
        return

    for i, w in enumerate(words):
        if not isinstance(w, dict):
            ctx.add_issue("CHK-03", rel_path, f"words[{i}]", "词汇元素必须为 dict")
            continue
        word_text = w.get('word', '')
        if not word_text:
            ctx.add_issue("CHK-03", rel_path, f"words[{i}].word", "word 不能为空")
        occs = w.get('occurrences', [])
        if not isinstance(occs, list) or len(occs) == 0:
            ctx.add_issue("CHK-03", rel_path, f"words[{i}].occurrences", f"词汇 '{word_text}' 的 occurrences 不能为空")


# ---------------------------------------------------------------------------
# 板块 4: 文学潜台词与细节细读（literature_subtext）校验
# ---------------------------------------------------------------------------

def validate_literature_subtext_lesson(data: dict, file_path: Path, ctx: ValidationContext):
    rel_path = file_path.relative_to(ctx.chinese_dir.parent)

    keys = set(data.keys())
    missing = LITERATURE_SUBTEXT_ALLOWED_KEYS - keys
    if missing:
        ctx.add_issue("CHK-03", rel_path, "", f"缺失必要顶层字段: {sorted(missing)}")
    extra = keys - LITERATURE_SUBTEXT_ALLOWED_KEYS
    if extra:
        ctx.add_issue("CHK-03", rel_path, "", f"包含未定义的非标准扩展字段: {sorted(extra)}")

    item_id = data.get('id', '')
    if not ID_REGEX_SUBTEXT.match(str(item_id)):
        ctx.add_issue("CHK-04", rel_path, "id", f"篇目 ID '{item_id}' 不符合规范正则 CHI-SUBTEXT-S(01~08)")
    if file_path.stem != item_id:
        ctx.add_issue("CHK-04", rel_path, "id", f"文件名 '{file_path.name}' 与内部 ID '{item_id}' 不一致")
    ctx.register_id(item_id, rel_path, "id")

    # 段落
    paragraphs = data.get('paragraphs', [])
    para_map = {}
    full_text = ""
    if not isinstance(paragraphs, list) or len(paragraphs) == 0:
        ctx.add_issue("CHK-03", rel_path, "paragraphs", "paragraphs 必须为非空段落列表")
    else:
        for i, p in enumerate(paragraphs):
            pid = p.get('id')
            ptext = p.get('text', '')
            if pid is None or not isinstance(pid, int):
                ctx.add_issue("CHK-03", rel_path, f"paragraphs[{i}].id", "段落 id 必须为整数")
            elif pid in para_map:
                ctx.add_issue("CHK-04", rel_path, f"paragraphs[{i}].id", f"段落 id {pid} 重复")
            else:
                para_map[pid] = ptext
                full_text += ptext

    # 潜台词批注与子串锚定（CHK-06 与 CHK-07: 批注数 >= 3）
    subtexts = data.get('subtext_annotations', [])
    if not isinstance(subtexts, list) or len(subtexts) == 0:
        ctx.add_issue("CHK-03", rel_path, "subtext_annotations", "subtext_annotations 必须为非空列表")
    else:
        if len(subtexts) < 3:
            ctx.add_issue(
                "CHK-07", rel_path, "subtext_annotations",
                f"潜台词批注数 ({len(subtexts)}) 未达到底线要求 (>= 3 处)"
            )
        for i, sub in enumerate(subtexts):
            sub_id = sub.get('id', f"SUB-{i+1}")
            ctx.register_id(f"{item_id}-{sub_id}", rel_path, f"subtext_annotations[{i}].id")
            pid = sub.get('paragraph_id')
            quote = sub.get('quote', '')

            if not quote:
                ctx.add_issue("CHK-03", rel_path, f"subtext_annotations[{i}].quote", "引文 quote 不能为空")
            elif pid not in para_map:
                ctx.add_issue(
                    "CHK-06", rel_path, f"subtext_annotations[{i}].paragraph_id",
                    f"批注指向的 paragraph_id {pid} 不存在于 paragraphs"
                )
            else:
                para_text = para_map[pid]
                if quote not in para_text:
                    ctx.add_issue(
                        "CHK-06", rel_path, f"subtext_annotations[{i}].quote",
                        f"潜台词引文 '{quote}' 不是第 {pid} 段原文的严格子串，锚定失败！"
                    )

            for req in ('surface_action', 'unspoken_subtext', 'narrative_device'):
                if req not in sub or not sub[req]:
                    ctx.add_issue("CHK-03", rel_path, f"subtext_annotations[{i}].{req}", f"缺失潜台词字段 {req}")

    # 原句 vs 平庸改句对比分析（CHK-06 与 CHK-07: 对比组数 >= 2）
    contrasts = data.get('contrastive_analyses', [])
    if not isinstance(contrasts, list) or len(contrasts) == 0:
        ctx.add_issue("CHK-03", rel_path, "contrastive_analyses", "contrastive_analyses 必须为非空列表")
    else:
        if len(contrasts) < 2:
            ctx.add_issue(
                "CHK-07", rel_path, "contrastive_analyses",
                f"原句vs改句对比组数 ({len(contrasts)}) 未达到底线要求 (>= 2 组)"
            )
        for i, c in enumerate(contrasts):
            cid = c.get('id', f"CONTR-{i+1}")
            ctx.register_id(f"{item_id}-{cid}", rel_path, f"contrastive_analyses[{i}].id")
            master_orig = c.get('master_original', '')
            rewrite = c.get('mediocre_rewrite', '')
            pid = c.get('paragraph_id')

            if not master_orig:
                ctx.add_issue("CHK-03", rel_path, f"contrastive_analyses[{i}].master_original", "master_original 不能为空")
            else:
                # 检查 master_original 是否出现于原文段落中
                if pid is not None and pid in para_map:
                    if master_orig not in para_map[pid]:
                        ctx.add_issue(
                            "CHK-06", rel_path, f"contrastive_analyses[{i}].master_original",
                            f"名家原句 '{master_orig}' 未出现在指定的第 {pid} 段原文中"
                        )
                elif master_orig not in full_text:
                    ctx.add_issue(
                        "CHK-06", rel_path, f"contrastive_analyses[{i}].master_original",
                        f"名家原句 '{master_orig}' 未在文章任何段落中出现"
                    )

            if not rewrite:
                ctx.add_issue("CHK-03", rel_path, f"contrastive_analyses[{i}].mediocre_rewrite", "平庸改句不能为空")
            dims = c.get('dimensional_comparison')
            if not isinstance(dims, dict) or len(dims) == 0:
                ctx.add_issue("CHK-03", rel_path, f"contrastive_analyses[{i}].dimensional_comparison", "必须提供多维度对比分析")

    # 细读思考题（CHK-08）
    questions = data.get('reading_questions', [])
    if not isinstance(questions, list) or len(questions) == 0:
        ctx.add_issue("CHK-03", rel_path, "reading_questions", "必须包含细读思考题")
    else:
        for i, q in enumerate(questions):
            qid = q.get('id', f"{item_id}-Q{i+1}")
            ctx.register_id(qid, rel_path, f"reading_questions[{i}].id")
            if 'stem' not in q or not q['stem']:
                ctx.add_issue("CHK-03", rel_path, f"reading_questions[{i}].stem", "题目 stem 不能为空")
            check_question_origin(q, f"reading_questions[{i}]", rel_path, ctx)


# ---------------------------------------------------------------------------
# 总目录 catalog.json 校验与 CHK-05 双向一致性
# ---------------------------------------------------------------------------

def validate_catalog(data: dict, file_path: Path, ctx: ValidationContext):
    rel_path = file_path.relative_to(ctx.chinese_dir.parent)

    keys = set(data.keys())
    missing = CATALOG_ALLOWED_KEYS - keys
    if missing:
        ctx.add_issue("CHK-03", rel_path, "", f"catalog 缺失必要顶层字段: {sorted(missing)}")
    extra = keys - CATALOG_ALLOWED_KEYS
    if extra:
        ctx.add_issue("CHK-03", rel_path, "", f"catalog 包含未定义字段: {sorted(extra)}")

    # 1. 验证 taxonomy 分类大纲
    tax = data.get('taxonomy', {})
    if not isinstance(tax, dict):
        ctx.add_issue("CHK-03", rel_path, "taxonomy", "taxonomy 必须为 dict")
    else:
        for req_tax in ('deep_reading_domains', 'logic_writing_curriculum', 'classical_poetry_series', 'literature_subtext_themes'):
            if req_tax not in tax or not isinstance(tax[req_tax], list) or len(tax[req_tax]) == 0:
                ctx.add_issue("CHK-03", rel_path, f"taxonomy.{req_tax}", f"缺失分类大纲列表 {req_tax}")

    # 2. 验证 modules
    mods = data.get('modules', {})
    if not isinstance(mods, dict):
        ctx.add_issue("CHK-03", rel_path, "modules", "modules 必须为 dict")
        return

    # 各模块注册清单与磁盘真实文件的双向核验（CHK-05）
    module_specs = [
        ('deep_reading', 'items', 'total_items', False),
        ('logic_writing', 'lessons', 'total_lessons', True),  # 含 prompts_800w.json
        ('classical_poetry', 'items', 'total_items', True),   # 含 vocabulary_index.json
        ('literature_subtext', 'items', 'total_items', False),
    ]

    for mod_name, item_list_key, count_key, has_aux in module_specs:
        if mod_name not in mods or not isinstance(mods[mod_name], dict):
            ctx.add_issue("CHK-03", rel_path, f"modules.{mod_name}", f"缺失模块配置 {mod_name}")
            continue

        mod_cfg = mods[mod_name]
        registered_items = mod_cfg.get(item_list_key, [])
        declared_count = mod_cfg.get(count_key)

        if not isinstance(registered_items, list):
            ctx.add_issue("CHK-03", rel_path, f"modules.{mod_name}.{item_list_key}", "必须为列表")
            continue

        if declared_count != len(registered_items):
            ctx.add_issue(
                "CHK-05", rel_path, f"modules.{mod_name}.{count_key}",
                f"声明的数量 ({declared_count}) 与实际登记项数 ({len(registered_items)}) 不一致"
            )

        # 检查每个登记项在磁盘上是否真实存在，且元数据一致
        registered_files = set()
        for i, itm in enumerate(registered_items):
            if not isinstance(itm, dict):
                ctx.add_issue("CHK-03", rel_path, f"modules.{mod_name}.{item_list_key}[{i}]", "元素必须为 dict")
                continue
            itm_id = itm.get('id', '')
            itm_file = itm.get('file', '')
            if not itm_file:
                ctx.add_issue("CHK-03", rel_path, f"modules.{mod_name}.{item_list_key}[{i}].file", "缺失 file 路径")
                continue

            target_disk_file = ctx.chinese_dir / itm_file
            norm_rel_file = Path(itm_file).as_posix()
            registered_files.add(norm_rel_file)

            if not target_disk_file.exists():
                ctx.add_issue(
                    "CHK-05", rel_path, f"modules.{mod_name}.{item_list_key}[{i}].file",
                    f"登记的文件 '{itm_file}' 在磁盘上不存在！"
                )
            else:
                # 读取实际文件校验 ID 与 title 对齐
                try:
                    with open(target_disk_file, 'r', encoding='utf-8') as f:
                        f_data = json.load(f)
                    if f_data.get('id') != itm_id:
                        ctx.add_issue(
                            "CHK-05", rel_path, f"modules.{mod_name}.{item_list_key}[{i}].id",
                            f"catalog 登记 ID '{itm_id}' 与磁盘文件实际 ID '{f_data.get('id')}' 不一致"
                        )
                    if f_data.get('title') != itm.get('title'):
                        ctx.add_issue(
                            "CHK-05", rel_path, f"modules.{mod_name}.{item_list_key}[{i}].title",
                            f"catalog 登记标题与磁盘文件实际标题不一致"
                        )
                except Exception as e:
                    ctx.add_issue("CHK-02", rel_path, f"modules.{mod_name}.{item_list_key}[{i}].file", f"读取已登记文件失败: {e}")

        # 辅助文件检查
        if mod_name == 'logic_writing':
            prompt_file = mod_cfg.get('prompt_bank_file', '')
            if not prompt_file or not (ctx.chinese_dir / prompt_file).exists():
                ctx.add_issue(
                    "CHK-05", rel_path, f"modules.logic_writing.prompt_bank_file",
                    f"命题库文件 '{prompt_file}' 在磁盘上不存在"
                )
            else:
                registered_files.add(Path(prompt_file).as_posix())
        elif mod_name == 'classical_poetry':
            vocab_file = mod_cfg.get('vocabulary_index_file', '')
            if not vocab_file or not (ctx.chinese_dir / vocab_file).exists():
                ctx.add_issue(
                    "CHK-05", rel_path, f"modules.classical_poetry.vocabulary_index_file",
                    f"字词索引文件 '{vocab_file}' 在磁盘上不存在"
                )
            else:
                registered_files.add(Path(vocab_file).as_posix())

        # 反向检查：磁盘子目录下所有 JSON 文件是否均已在 catalog 中登记
        mod_dir = ctx.chinese_dir / mod_name
        if mod_dir.exists():
            disk_json_files = {p.relative_to(ctx.chinese_dir).as_posix() for p in mod_dir.glob('*.json')}
            unregistered = disk_json_files - registered_files
            if unregistered:
                for uf in sorted(unregistered):
                    ctx.add_issue(
                        "CHK-05", rel_path, f"modules.{mod_name}",
                        f"磁盘文件 '{uf}' 未在 catalog.json 中登记，双向一致性破损！"
                    )


# ---------------------------------------------------------------------------
# 单文件加载与分发路由
# ---------------------------------------------------------------------------

def validate_json_file(file_path: Path, ctx: ValidationContext) -> bool:
    """加载并根据文件所属板块执行相应校验"""
    ctx.checked_files_count += 1
    rel_path = file_path.relative_to(ctx.chinese_dir.parent) if file_path.is_relative_to(ctx.chinese_dir.parent) else file_path

    # CHK-02: 检查 UTF-8 BOM
    try:
        with open(file_path, 'rb') as f:
            raw_start = f.read(3)
            if raw_start == b'\xef\xbb\xbf':
                ctx.add_issue("CHK-02", rel_path, "", "文件包含 UTF-8 BOM 标记，必须使用标准无 BOM UTF-8")
    except Exception as e:
        ctx.add_issue("CHK-02", rel_path, "", f"无法读取文件二进制头: {e}")
        return False

    # CHK-02: JSON 语法解析
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
    except UnicodeDecodeError as e:
        ctx.add_issue("CHK-02", rel_path, "", f"UTF-8 解码失败: {e}")
        return False
    except json.JSONDecodeError as e:
        ctx.add_issue("CHK-02", rel_path, f"line {e.lineno} col {e.colno}", f"JSON 语法解析错误: {e.msg}")
        return False
    except Exception as e:
        ctx.add_issue("CHK-02", rel_path, "", f"读取文件异常: {e}")
        return False

    if not isinstance(data, dict):
        ctx.add_issue("CHK-03", rel_path, "", f"JSON 根节点必须为对象 (dict)，实际为 {type(data).__name__}")
        return False

    # CHK-09: 全局递归扫描占位符与空值
    check_placeholders_and_empty(data, "", str(rel_path), ctx)

    # 模块路由分发
    name = file_path.name
    parent_dir = file_path.parent.name

    if name == 'catalog.json':
        validate_catalog(data, file_path, ctx)
    elif name == 'prompts_800w.json':
        validate_prompts_800w(data, file_path, ctx)
    elif name == 'vocabulary_index.json':
        validate_vocabulary_index(data, file_path, ctx)
    elif parent_dir == 'deep_reading' or name.startswith('CHI-DEEP-'):
        validate_deep_reading(data, file_path, ctx)
    elif parent_dir == 'logic_writing' or name.startswith('CHI-LOGIC-'):
        validate_logic_writing_lesson(data, file_path, ctx)
    elif parent_dir == 'classical_poetry' or name.startswith('CHI-CLASSIC-'):
        validate_classical_poetry_lesson(data, file_path, ctx)
    elif parent_dir == 'literature_subtext' or name.startswith('CHI-SUBTEXT-'):
        validate_literature_subtext_lesson(data, file_path, ctx)
    else:
        ctx.add_issue("CHK-01", rel_path, "", f"未识别的内容文件命名或未知存放目录: {name} ({parent_dir})")
        return False

    return True


# ---------------------------------------------------------------------------
# 高层执行流程
# ---------------------------------------------------------------------------

def check_directory_presence(chinese_dir: Path, ctx: ValidationContext):
    """CHK-01: 校验根目录及四大板块子目录存在性"""
    if not chinese_dir.exists():
        ctx.add_issue("CHK-01", "content/chinese", "", "content/chinese/ 根目录不存在！")
        return

    for sub in SUBDIRS:
        subpath = chinese_dir / sub
        if not subpath.exists() or not subpath.is_dir():
            ctx.add_issue("CHK-01", f"content/chinese/{sub}", "", f"板块子目录 content/chinese/{sub}/ 不存在！")


def run_full_check(chinese_dir: Path, strict: bool, ctx: ValidationContext):
    """默认全量模式：扫描已落盘的文件，并根据 strict 标志或 catalog.json 存在性执行齐全度检查"""
    # 1. 目录结构断言（CHK-01）
    check_directory_presence(chinese_dir, ctx)

    catalog_path = chinese_dir / 'catalog.json'
    catalog_exists = catalog_path.exists()

    # 2. 如果开启 strict 或 catalog.json 存在，执行全量 54 份核心资产及索引文件严格齐全度校验（CHK-01）
    if strict or catalog_exists:
        if not catalog_exists:
            ctx.add_issue("CHK-01", "content/chinese/catalog.json", "", "严格模式下必须存在 catalog.json 总目录索引")

        expected_files = []
        for i in range(1, 26):
            expected_files.append(chinese_dir / 'deep_reading' / f"CHI-DEEP-D{i:02d}.json")
        for i in range(1, 9):
            expected_files.append(chinese_dir / 'logic_writing' / f"CHI-LOGIC-L{i:02d}.json")
        expected_files.append(chinese_dir / 'logic_writing' / 'prompts_800w.json')
        for i in range(1, 11):
            expected_files.append(chinese_dir / 'classical_poetry' / f"CHI-CLASSIC-C{i:02d}.json")
        expected_files.append(chinese_dir / 'classical_poetry' / 'vocabulary_index.json')
        for i in range(1, 9):
            expected_files.append(chinese_dir / 'literature_subtext' / f"CHI-SUBTEXT-S{i:02d}.json")

        for ef in expected_files:
            if not ef.exists():
                ctx.add_issue(
                    "CHK-01", ef.relative_to(chinese_dir.parent), "",
                    f"全量验收篇目文件缺失: {ef.name}"
                )

    # 3. 收集所有存在的 JSON 文件并逐个校验
    all_files: List[Path] = []
    if catalog_exists:
        all_files.append(catalog_path)

    for sub in SUBDIRS:
        sub_dir = chinese_dir / sub
        if sub_dir.exists():
            for p in sorted(sub_dir.glob('*.json')):
                all_files.append(p)

    for fp in all_files:
        validate_json_file(fp, ctx)


def run_catalog_only_check(chinese_dir: Path, ctx: ValidationContext):
    """仅校验 catalog.json"""
    catalog_path = chinese_dir / 'catalog.json'
    if not catalog_path.exists():
        ctx.add_issue("CHK-01", "content/chinese/catalog.json", "", "catalog.json 文件不存在")
        return
    validate_json_file(catalog_path, ctx)


def run_path_check(target_path: Path, ctx: ValidationContext):
    """校验指定的文件或目录"""
    if not target_path.exists():
        ctx.add_issue("CHK-01", target_path, "", f"指定的路径不存在: {target_path}")
        return

    if target_path.resolve() == ctx.chinese_dir.resolve():
        run_full_check(ctx.chinese_dir, strict=False, ctx=ctx)
        return

    if target_path.is_file():
        if target_path.suffix.lower() == '.json':
            validate_json_file(target_path, ctx)
        else:
            ctx.add_issue("CHK-01", target_path, "", "指定的文件不是 .json 文件")
    elif target_path.is_dir():
        json_files = sorted(target_path.glob('**/*.json'))
        if not json_files:
            ctx.add_issue("CHK-01", target_path, "", "指定的目录内未找到任何 .json 文件")
        for jf in json_files:
            validate_json_file(jf, ctx)


# ---------------------------------------------------------------------------
# 自测套件 (--self-test)
# ---------------------------------------------------------------------------

def run_self_test() -> int:
    """运行内部自测套件，验证 CHK-01 到 CHK-09 规则在正负例下的精确拦截与放行"""
    import tempfile
    import shutil

    print("====================================================================")
    print("   CHECK_CHINESE_CONTENT SELF-TEST SUITE (CHK-01 ~ CHK-09)          ")
    print("====================================================================")

    test_passed = 0
    test_failed = 0

    def assert_test(name: str, condition: bool, err_msg: Any = ""):
        nonlocal test_passed, test_failed
        if condition:
            test_passed += 1
            print(f"[PASS] {name}")
        else:
            test_failed += 1
            print(f"[FAIL] {name}: {err_msg}")

    temp_dir = Path(tempfile.mkdtemp(prefix="test_chinese_content_"))
    try:
        # 1. 验证辅助函数 count_words
        assert_test("count_words: 中文文本", count_words("哥特式教堂力学革命") == 9)
        assert_test("count_words: 包含英文字符与空格换行", count_words("飞扶壁 Flying 123\n\t") == 12)

        # 2. 测试 CHK-01 目录检测
        ctx_dir = ValidationContext(temp_dir)
        check_directory_presence(temp_dir, ctx_dir)
        assert_test("CHK-01: 缺失子目录拦截", ctx_dir.error_count > 0)

        for sub in SUBDIRS:
            (temp_dir / sub).mkdir(parents=True, exist_ok=True)
        ctx_dir_ok = ValidationContext(temp_dir)
        check_directory_presence(temp_dir, ctx_dir_ok)
        assert_test("CHK-01: 完整子目录放行", ctx_dir_ok.error_count == 0)

        # 3. 测试 CHK-02 语法与 UTF-8 BOM
        bad_json = temp_dir / 'deep_reading' / 'bad.json'
        with open(bad_json, 'w', encoding='utf-8') as f:
            f.write("{ invalid json")
        ctx_syntax = ValidationContext(temp_dir)
        validate_json_file(bad_json, ctx_syntax)
        assert_test("CHK-02: JSON 语法错误拦截", any(i.rule_id == "CHK-02" for i in ctx_syntax.issues))
        bad_json.unlink(missing_ok=True)

        bom_json = temp_dir / 'deep_reading' / 'bom.json'
        with open(bom_json, 'wb') as f:
            f.write(b'\xef\xbb\xbf{"id": "test"}')
        ctx_bom = ValidationContext(temp_dir)
        validate_json_file(bom_json, ctx_bom)
        assert_test("CHK-02: UTF-8 BOM 拦截", any(i.rule_id == "CHK-02" and "BOM" in i.message for i in ctx_bom.issues))
        bom_json.unlink(missing_ok=True)

        # 4. 测试 CHK-06 & CHK-07 古诗文分句对齐、子串锚定与底线
        cla_file = temp_dir / 'classical_poetry' / 'CHI-CLASSIC-C01.json'
        cla_data = {
            "id": "CHI-CLASSIC-C01",
            "code": "C01",
            "series": "series_1",
            "series_name": "人物传奇与历史博弈",
            "title": "李陵之祸",
            "author": "司马迁",
            "source": "汉书",
            "era": "汉",
            "intro": "背景说明文字，介绍李陵出征与受降前因后果。",
            "sentence_pairs": [
                {"sentence_id": i, "original": f"李陵既生降，武帝怒，族其家句{i}。", "translation": f"李陵投降汉武帝杀全家翻译{i}。"}
                for i in range(1, 16)
            ],
            "keyword_cards": [
                {
                    "card_id": f"KW{i:02d}",
                    "sentence_id": 1,
                    "word": "族",
                    "word_type": "real",
                    "gaokao_frequency": "high",
                    "in_sentence_meaning": "动词诛杀全家",
                    "standard_gaokao_meanings": [{"meaning": "家族", "example": "族秦者秦也"}]
                }
                for i in range(1, 9)
            ],
            "comprehension_checks": [
                {
                    "id": "CHI-CLASSIC-C01-Q01",
                    "type": "translation",
                    "stem": "请翻译画线句子。",
                    "score": 4,
                    "origin": "sourced",
                    "source": "2024新课标I卷"
                }
            ],
            "meta": {"created_at": "2026-11-09", "author_model": "argon", "assistant_model": "flash", "human_reviewed": False}
        }
        with open(cla_file, 'w', encoding='utf-8') as f:
            json.dump(cla_data, f, ensure_ascii=False)

        ctx_cla_ok = ValidationContext(temp_dir)
        validate_json_file(cla_file, ctx_cla_ok)
        assert_test("CHK-06/07: 合法古诗文篇目放行", ctx_cla_ok.error_count == 0)

        # 篡改 keyword_card 出现不存在的字（触发 CHK-06 子串锚定）
        cla_data["keyword_cards"][0]["word"] = "不存在之词"
        with open(cla_file, 'w', encoding='utf-8') as f:
            json.dump(cla_data, f, ensure_ascii=False)
        ctx_cla_bad = ValidationContext(temp_dir)
        validate_json_file(cla_file, ctx_cla_bad)
        assert_test("CHK-06: 古诗字词子串锚定失败拦截", any(i.rule_id == "CHK-06" for i in ctx_cla_bad.issues))

        # 5. 测试 CHK-08 题源审查
        cla_data["keyword_cards"][0]["word"] = "族"
        cla_data["comprehension_checks"][0]["origin"] = "unknown"
        with open(cla_file, 'w', encoding='utf-8') as f:
            json.dump(cla_data, f, ensure_ascii=False)
        ctx_origin = ValidationContext(temp_dir)
        validate_json_file(cla_file, ctx_origin)
        assert_test("CHK-08: 非法 origin 标记拦截", any(i.rule_id == "CHK-08" for i in ctx_origin.issues))

        # 6. 测试 CHK-09 占位符排查
        cla_data["comprehension_checks"][0]["origin"] = "sourced"
        cla_data["intro"] = "这里包含了【待替换】内容"
        with open(cla_file, 'w', encoding='utf-8') as f:
            json.dump(cla_data, f, ensure_ascii=False)
        ctx_placeholder = ValidationContext(temp_dir)
        validate_json_file(cla_file, ctx_placeholder)
        assert_test("CHK-09: 【待替换】占位符拦截", any(i.rule_id == "CHK-09" for i in ctx_placeholder.issues))

        # 7. 测试 CHK-04 ID 全局唯一性
        ctx_dup = ValidationContext(temp_dir)
        ctx_dup.register_id("CHI-DUP-01", "file1.json", "id")
        is_dup = not ctx_dup.register_id("CHI-DUP-01", "file2.json", "id")
        assert_test("CHK-04: 全局重复 ID 拦截", is_dup and any(i.rule_id == "CHK-04" for i in ctx_dup.issues))

        # 8. 测试 CHK-07 费曼概括字数区间 [140, 220]
        deep_file = temp_dir / 'deep_reading' / 'CHI-DEEP-D01.json'
        long_text = "这是深度阅读文章段落正文。" * 150  # 约 1800 字
        deep_data = {
            "id": "CHI-DEEP-D01",
            "domain_code": "D01",
            "domain_name": "建筑与空间美学",
            "title": "哥特式教堂力学革命",
            "author": "学术组",
            "source": "整编",
            "word_count": 1680,
            "difficulty": 4,
            "core_competencies": ["结构推演"],
            "reading_guide": "关注飞扶壁如何分流拱顶侧推力。",
            "text_paragraphs": [
                {"id": 1, "text": "起初罗马风教堂十分阴暗。"},
                {"id": 2, "text": f"破局关键在于对拱顶侧推力的重新导流，飞扶壁起到了至关重要的作用。{long_text}"}
            ],
            "jargon_glossary": [
                {
                    "id": "J01",
                    "term": "飞扶壁（Flying Buttress）",
                    "context_paragraph": 2,
                    "plain_explanation": "斜向外伸手臂传导侧推力",
                    "academic_definition": "哥特式外部拱形支撑构件"
                }
            ],
            "logic_chain": {
                "target_to_overturn": "厚墙幽暗是必然",
                "core_thesis": "神圣光线是力学分流的必然结果",
                "logical_structure_type": "因果推演链",
                "reasoning_steps": [{"step": 1, "mechanism": "肋拱集中", "evidence": "点荷载", "deduction": "墙体解放"}]
            },
            "feynman_summary": {
                "prompt": "初学者复述",
                "target_word_limit": {"min": 140, "max": 220, "ideal": 180},
                "key_logical_nodes": ["拱顶侧推力", "飞扶壁导流", "彩色玻璃"],
                "redundancy_traps": ["不要罗列教堂具体建造年份"],
                "model_summary": "中世纪罗马风教堂受制于拱顶向外的巨大侧推力，只能建造极其厚重的石墙，导致室内幽暗封闭。哥特建筑的革命在于力学分流：先用交叉肋拱将屋顶压力集中到少数柱点，再借由伸出墙外的飞扶壁将侧推力凌空传导给外侧独立墩柱。这一工程突破彻底卸下了主墙的承重负担，实墙得以被大面积彩色玻璃取代，最终让原本冰冷沉重的石构空间蜕变为通透神圣的光线剧场。",
                "model_summary_word_count": 178
            },
            "dialectical_confrontation": {
                "question": "有人认为飞扶壁是补丁，如何反驳？",
                "confrontation_type": "boundary_test",
                "model_response": "这种观点割裂了形式与结构的辩证统一。",
                "scoring_criteria": [{"point": "指出工程与美学生态", "score": 3}]
            },
            "meta": {"created_at": "2026-11-09", "author_model": "argon", "assistant_model": "flash", "human_reviewed": False}
        }
        with open(deep_file, 'w', encoding='utf-8') as f:
            json.dump(deep_data, f, ensure_ascii=False)

        ctx_deep_ok = ValidationContext(temp_dir)
        validate_json_file(deep_file, ctx_deep_ok)
        assert_test("CHK-06/07: 合法深度阅读篇目放行", ctx_deep_ok.error_count == 0, [str(i) for i in ctx_deep_ok.issues])

        # 篡改费曼概括字数太短（<140字）
        deep_data["feynman_summary"]["model_summary"] = "太短的概括只有二十个字不足以说明推演机制。"
        with open(deep_file, 'w', encoding='utf-8') as f:
            json.dump(deep_data, f, ensure_ascii=False)
        ctx_feynman_short = ValidationContext(temp_dir)
        validate_json_file(deep_file, ctx_feynman_short)
        assert_test("CHK-07: 费曼概括过短拦截 (<140字)", any(i.rule_id == "CHK-07" for i in ctx_feynman_short.issues))

        # 9. 测试逻辑写作微课 (logic_writing) 与题源审查 (CHK-08)
        logic_file = temp_dir / 'logic_writing' / 'CHI-LOGIC-L01.json'
        logic_data = {
            "id": "CHI-LOGIC-L01",
            "lesson_no": 1,
            "code": "L01",
            "title": "概念界定",
            "subheading": "动笔前把靶心框死",
            "target_skill": "概念内涵与外延精准界定",
            "integrated_language_points": ["并列不当病句"],
            "concept_explanation": {"pain_point": "学生常偷换概念", "plain_concept": "界定概念如圈草地", "formal_tool": "属加种差法"},
            "case_studies": [{"id": "CASE-01", "case_title": "本手妙手", "negative_case": "俗手", "flaw_diagnosis": "简单化", "positive_case": "严谨践行", "takeaway": "揭示内在机制"}],
            "integrated_language_application": [{"id": "LANG-01", "type": "sentence_correction", "skill": "病句修改", "prompt": "修改并列不当句子"}],
            "classroom_practice": [{
                "id": "CHI-LOGIC-L01-Q01",
                "stem": "下列没有逻辑病句的一项是",
                "type": "choice",
                "options": ["A. 选项一", "B. 选项二"],
                "answer": "A",
                "analysis": "分析步骤",
                "origin": "original",
                "source": "AI 原创"
            }],
            "meta": {"created_at": "2026-11-09", "author_model": "argon", "assistant_model": "flash", "human_reviewed": False}
        }
        with open(logic_file, 'w', encoding='utf-8') as f:
            json.dump(logic_data, f, ensure_ascii=False)
        ctx_logic_ok = ValidationContext(temp_dir)
        validate_json_file(logic_file, ctx_logic_ok)
        assert_test("CHK-03/08: 合法逻辑写作微课放行", ctx_logic_ok.error_count == 0, [str(i) for i in ctx_logic_ok.issues])

        # 篡改题目缺少原创来源标注（CHK-08）
        logic_data["classroom_practice"][0]["source"] = "网络整理"
        with open(logic_file, 'w', encoding='utf-8') as f:
            json.dump(logic_data, f, ensure_ascii=False)
        ctx_logic_source = ValidationContext(temp_dir)
        validate_json_file(logic_file, ctx_logic_source)
        assert_test("CHK-08: 原创题未注明'AI 原创'拦截", any(i.rule_id == "CHK-08" for i in ctx_logic_source.issues))

        # 10. 测试 800 字思辨写作命题库 (prompts_800w.json) 与字数底线 (CHK-07)
        prompt_file = temp_dir / 'logic_writing' / 'prompts_800w.json'
        long_essay = "高考思辨议论文范文正文内容。" * 80  # 约 1120 字
        prompt_data = {
            "id": "CHI-LOGIC-PROMPTS",
            "version": "1.0.0",
            "title": "高考思辨写作命题库",
            "description": "四维评价量表",
            "prompts": [{
                "id": "CHI-ESSAY-01",
                "title": "答案与问题",
                "exam_source": "2024新课标I卷",
                "material": "材料文字",
                "task_instruction": "要求写作",
                "core_tension": "核心矛盾",
                "concept_framing": "概念框定",
                "dialectic_angles": ["角度一"],
                "four_step_scaffold": {"qi_introduction": "起", "cheng_elaboration": "承", "zhuan_steelmanning": "转", "he_resolution": "合"},
                "model_essay": {"title": "范文标题", "word_count": 1120, "content": long_essay},
                "scoring_rubric": {"dimensions": [{"name": "审题立意", "score": 15, "criteria": "标准"}]}
            }]
        }
        with open(prompt_file, 'w', encoding='utf-8') as f:
            json.dump(prompt_data, f, ensure_ascii=False)
        ctx_prompt_ok = ValidationContext(temp_dir)
        validate_json_file(prompt_file, ctx_prompt_ok)
        assert_test("CHK-07: 合法 800 字命题库放行 (>=800字)", ctx_prompt_ok.error_count == 0, [str(i) for i in ctx_prompt_ok.issues])

        # 篡改范文字数低于 800 字
        prompt_data["prompts"][0]["model_essay"]["content"] = "太短的范文不到八百字。"
        with open(prompt_file, 'w', encoding='utf-8') as f:
            json.dump(prompt_data, f, ensure_ascii=False)
        ctx_prompt_short = ValidationContext(temp_dir)
        validate_json_file(prompt_file, ctx_prompt_short)
        assert_test("CHK-07: 范文字数不足 800 字拦截", any(i.rule_id == "CHK-07" for i in ctx_prompt_short.issues))

        # 11. 测试文言文词汇全局索引表 (vocabulary_index.json)
        vocab_file = temp_dir / 'classical_poetry' / 'vocabulary_index.json'
        vocab_data = {
            "version": "1.0.0",
            "updated_at": "2026-11-09",
            "description": "词汇索引",
            "words": [{
                "word": "族",
                "type": "real",
                "total_occurrences": 1,
                "occurrences": [{"item_id": "CHI-CLASSIC-C01", "sentence_id": 1, "card_id": "KW01", "meaning_in_context": "灭族"}]
            }]
        }
        with open(vocab_file, 'w', encoding='utf-8') as f:
            json.dump(vocab_data, f, ensure_ascii=False)
        ctx_vocab_ok = ValidationContext(temp_dir)
        validate_json_file(vocab_file, ctx_vocab_ok)
        assert_test("CHK-03: 合法文言词汇索引放行", ctx_vocab_ok.error_count == 0, [str(i) for i in ctx_vocab_ok.issues])

        # 12. 测试文学潜台词与细节细读 (literature_subtext) 子串锚定与量化底线
        subtext_file = temp_dir / 'literature_subtext' / 'CHI-SUBTEXT-S01.json'
        subtext_data = {
            "id": "CHI-SUBTEXT-S01",
            "code": "S01",
            "title": "放牛记",
            "author": "徐则臣",
            "source": "选段",
            "theme": "成长恐惧",
            "reading_guide": "细节细读",
            "paragraphs": [
                {"id": 1, "text": "起初水只没过牛蹄子，走着走着，水就漫上了牛肚子。"},
                {"id": 2, "text": "天彻底黑下来，水声变大，像一匹野兽在暗处喘气。他把鞭子在水里狠狠甩了一下，水花溅到脸上，他没擦。"}
            ],
            "subtext_annotations": [
                {
                    "id": f"SUB-{i:02d}",
                    "paragraph_id": 2,
                    "quote": "他把鞭子在水里狠狠甩了一下，水花溅到脸上，他没擦。",
                    "surface_action": "挥鞭未擦脸",
                    "unspoken_subtext": "强装镇定维护自尊",
                    "narrative_device": "反常动作"
                }
                for i in range(1, 4)
            ],
            "contrastive_analyses": [
                {
                    "id": f"CONTR-{i:02d}",
                    "paragraph_id": 2,
                    "master_original": "天彻底黑下来，水声变大，像一匹野兽在暗处喘气。",
                    "mediocre_rewrite": "天黑透了心里感到特别害怕周围阴森森。",
                    "dimensional_comparison": {"rhythm": "短促顿挫", "imagery": "具象通感"},
                    "writing_takeaway": "用名词动词营造氛围"
                }
                for i in range(1, 3)
            ],
            "reading_questions": [
                {
                    "id": "CHI-SUBTEXT-S01-Q01",
                    "stem": "简析细节描写作用",
                    "score": 6,
                    "model_answer": "动衬静揭示潜台词",
                    "origin": "sourced",
                    "source": "2024高考全国新课标I卷"
                }
            ],
            "meta": {"created_at": "2026-11-09", "author_model": "argon", "assistant_model": "flash", "human_reviewed": False}
        }
        with open(subtext_file, 'w', encoding='utf-8') as f:
            json.dump(subtext_data, f, ensure_ascii=False)
        ctx_subtext_ok = ValidationContext(temp_dir)
        validate_json_file(subtext_file, ctx_subtext_ok)
        assert_test("CHK-06/07: 合法文学潜台词篇目放行", ctx_subtext_ok.error_count == 0, [str(i) for i in ctx_subtext_ok.issues])

        # 篡改 quote 非段落子串（触发 CHK-06）
        subtext_data["subtext_annotations"][0]["quote"] = "这里是虚构的引文并不在第2段文本中"
        with open(subtext_file, 'w', encoding='utf-8') as f:
            json.dump(subtext_data, f, ensure_ascii=False)
        ctx_subtext_bad = ValidationContext(temp_dir)
        validate_json_file(subtext_file, ctx_subtext_bad)
        assert_test("CHK-06: 潜台词引文非段落子串拦截", any(i.rule_id == "CHK-06" for i in ctx_subtext_bad.issues))

        # 13. 测试 catalog.json 与 CHK-05 双向一致性
        # 恢复合法 subtext_file 与 prompt_file
        subtext_data["subtext_annotations"][0]["quote"] = "他把鞭子在水里狠狠甩了一下，水花溅到脸上，他没擦。"
        with open(subtext_file, 'w', encoding='utf-8') as f:
            json.dump(subtext_data, f, ensure_ascii=False)
        prompt_data["prompts"][0]["model_essay"]["content"] = long_essay
        with open(prompt_file, 'w', encoding='utf-8') as f:
            json.dump(prompt_data, f, ensure_ascii=False)
        logic_data["classroom_practice"][0]["source"] = "AI 原创"
        with open(logic_file, 'w', encoding='utf-8') as f:
            json.dump(logic_data, f, ensure_ascii=False)

        catalog_file = temp_dir / 'catalog.json'
        catalog_data = {
            "version": "1.0.0",
            "updated_at": "2026-11-09",
            "schema_standard": "chinese-content-v1",
            "title": "总目录",
            "description": "四大板块",
            "taxonomy": {
                "deep_reading_domains": [{"code": "D01", "name": "建筑", "focus": "力学"}],
                "logic_writing_curriculum": [{"code": "L01", "title": "概念界定", "integrated_use": "病句"}],
                "classical_poetry_series": [{"series_id": "series_1", "name": "人物传奇", "target_count": 1}],
                "literature_subtext_themes": [{"theme_id": "theme_1", "name": "反常动作", "target_count": 1}]
            },
            "modules": {
                "deep_reading": {
                    "directory": "deep_reading",
                    "total_items": 1,
                    "items": [{"id": "CHI-DEEP-D01", "file": "deep_reading/CHI-DEEP-D01.json", "domain_code": "D01", "domain_name": "建筑与空间美学", "title": "哥特式教堂力学革命"}]
                },
                "logic_writing": {
                    "directory": "logic_writing",
                    "total_lessons": 1,
                    "prompt_bank_file": "logic_writing/prompts_800w.json",
                    "lessons": [{"id": "CHI-LOGIC-L01", "file": "logic_writing/CHI-LOGIC-L01.json", "lesson_no": 1, "code": "L01", "title": "概念界定"}]
                },
                "classical_poetry": {
                    "directory": "classical_poetry",
                    "total_items": 1,
                    "vocabulary_index_file": "classical_poetry/vocabulary_index.json",
                    "items": [{"id": "CHI-CLASSIC-C01", "file": "classical_poetry/CHI-CLASSIC-C01.json", "code": "C01", "title": "李陵之祸"}]
                },
                "literature_subtext": {
                    "directory": "literature_subtext",
                    "total_items": 1,
                    "items": [{"id": "CHI-SUBTEXT-S01", "file": "literature_subtext/CHI-SUBTEXT-S01.json", "code": "S01", "title": "放牛记"}]
                }
            }
        }
        with open(catalog_file, 'w', encoding='utf-8') as f:
            json.dump(catalog_data, f, ensure_ascii=False)

        ctx_cat_ok = ValidationContext(temp_dir)
        validate_json_file(catalog_file, ctx_cat_ok)
        assert_test("CHK-05: catalog 登记与磁盘数据双向一致放行", ctx_cat_ok.error_count == 0, [str(i) for i in ctx_cat_ok.issues])

        # 篡改 catalog 登记了磁盘不存在的文件（CHK-05）
        catalog_data["modules"]["deep_reading"]["items"].append({
            "id": "CHI-DEEP-D02",
            "file": "deep_reading/CHI-DEEP-D02.json",
            "domain_code": "D02",
            "domain_name": "音乐",
            "title": "巴赫赋格"
        })
        catalog_data["modules"]["deep_reading"]["total_items"] = 2
        with open(catalog_file, 'w', encoding='utf-8') as f:
            json.dump(catalog_data, f, ensure_ascii=False)
        ctx_cat_missing = ValidationContext(temp_dir)
        validate_json_file(catalog_file, ctx_cat_missing)
        assert_test("CHK-05: catalog 引用磁盘缺失文件拦截", any(i.rule_id == "CHK-05" for i in ctx_cat_missing.issues))
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)

    print("====================================================================")
    print(f"Self-Test Summary: {test_passed} passed, {test_failed} failed.")
    print("====================================================================")
    return 0 if test_failed == 0 else 1


# ---------------------------------------------------------------------------
# CLI 主入口
# ---------------------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser(
        description="高考语文底层能力重构内容静态校验门禁 (tools/check_chinese_content.py)"
    )
    parser.add_argument(
        'files', nargs='*',
        help="可选待检查的具体文件或目录路径"
    )
    parser.add_argument(
        '--path', dest='target_path', type=str, default=None,
        help="待检查的具体文件或子目录路径"
    )
    parser.add_argument(
        '--catalog-only', action='store_true',
        help="仅检查 content/chinese/catalog.json"
    )
    parser.add_argument(
        '--strict', action='store_true',
        help="严格模式：断言全套 54 份核心资产与 catalog.json 必须完整存在"
    )
    parser.add_argument(
        '--self-test', action='store_true',
        help="执行内部自测验证所有 CHK 规则生效"
    )

    args = parser.parse_args()

    if args.self_test:
        sys.exit(run_self_test())

    ctx = ValidationContext(CHINESE_DIR)

    if args.catalog_only:
        run_catalog_only_check(CHINESE_DIR, ctx)
    elif args.target_path:
        run_path_check(Path(args.target_path).resolve(), ctx)
    elif args.files:
        for f in args.files:
            run_path_check(Path(f).resolve(), ctx)
    else:
        # 默认模式：全量扫描 content/chinese 下已落盘的文件与目录
        run_full_check(CHINESE_DIR, strict=args.strict, ctx=ctx)

    # 结果打印与统计
    print("=" * 70)
    print("        GAOKAO CHINESE CONTENT STATIC VALIDATION REPORT             ")
    print("=" * 70)

    if ctx.issues:
        for issue in ctx.issues:
            print(str(issue))
        print("-" * 70)

    error_count = ctx.error_count
    warning_count = ctx.warning_count
    checked_files = ctx.checked_files_count

    print(f"Checked Files: {checked_files}")
    print(f"Total Errors : {error_count}")
    print(f"Warnings     : {warning_count}")

    if error_count == 0:
        print("[SUCCESS] All chinese content validation checks passed cleanly! (Exit 0)")
        sys.exit(0)
    else:
        print(f"[FAILURE] Found {error_count} error(s). Please fix violations before commit! (Exit 1)")
        sys.exit(1)


if __name__ == '__main__':
    main()
