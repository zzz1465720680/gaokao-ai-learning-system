# -*- coding: utf-8 -*-
"""
qbdata/_common.py — 题库条目构造器

设计原则（对应 tools/qb/SCHEMA.md）：
  - 每个 qbdata 模块导出 QUESTIONS = { knowledge_id: [题, 题, ...] }
  - 题目**不写死 question_id**：由 tools/build_qb.py 按 (domain, topic) 顺序统一编号，
    并用 tools/qb/id_lock.json 锁定，保证「追加不位移」。
  - 解析强制四要素：为什么对 / 考查哪个知识点 / 每个干扰项为什么错 / 常见陷阱。
"""
import hashlib

VERSION = 'QB v1.0'
DEFAULT_SRC = 'SR-AI1'
DEFAULT_STYPE = 'AI_GENERATED'

# purpose 枚举
LEARN, PRACTICE, REVIEW, ASSESSMENT, DIAGNOSTIC, REMEDIATION, EXAM_SIM = (
    'LEARN', 'PRACTICE', 'REVIEW', 'ASSESSMENT', 'DIAGNOSTIC', 'REMEDIATION', 'EXAM_SIMULATION')

# question_type 枚举
MCQ, FILL, CLOZE_SET, WRITING, READING_SET, MATCH, SHORT_ANSWER = (
    'MCQ', 'FILL', 'CLOZE_SET', 'WRITING', 'READING_SET', 'MATCH', 'SHORT_ANSWER')


def _norm_options(options):
    """接受 dict 或 list，统一成 {'A':..,'B':..}"""
    if isinstance(options, dict):
        return {str(k): str(v) for k, v in options.items()}
    letters = 'ABCDEFGH'
    return {letters[i]: str(v) for i, v in enumerate(options)}


def q(question_type, stem, correct_answer, explanation, difficulty, purpose,
      options=None, option_explanations=None, common_wrong_answers=(),
      error_types=(), estimated_time=40, source_type=DEFAULT_STYPE, source_ref=DEFAULT_SRC,
      secondary=(), tags=(), duplicate_group='', similarity=0.0, verification='STRUCTURE_OK'):
    """构造一道题（不含 question_id / primary_knowledge_id，由 build 阶段注入）"""
    opts = _norm_options(options) if options else {}
    oex = {str(k): str(v) for k, v in (option_explanations or {}).items()}
    d = {
        'question_type': question_type,
        'stem': stem,
        'options': opts,
        'correct_answer': str(correct_answer),
        'explanation': explanation,
        'option_explanations': oex,
        'common_wrong_answers': list(common_wrong_answers),
        'error_types': list(error_types),
        'estimated_time': estimated_time,
        'difficulty': difficulty,
        'purpose': purpose,
        'secondary_knowledge_ids': list(secondary),
        'source_type': source_type,
        'source_ref': source_ref,
        'verification_status': verification,
        'version': VERSION,
        'tags': list(tags),
        'duplicate_group': duplicate_group,
        'similarity': similarity,
    }
    return d


def mcq(stem, options, answer, explanation, option_explanations, difficulty, purpose,
        secondary=(), common_wrong_answers=(), error_types=(), estimated_time=40,
        source_type=DEFAULT_STYPE, source_ref=DEFAULT_SRC, tags=(),
        duplicate_group='', similarity=0.0, verification='STRUCTURE_OK'):
    """四选一选择题"""
    return q(MCQ, stem, answer, explanation, difficulty, purpose,
             options=options, option_explanations=option_explanations,
             common_wrong_answers=common_wrong_answers, error_types=error_types,
             estimated_time=estimated_time, source_type=source_type, source_ref=source_ref,
             secondary=secondary, tags=tags, duplicate_group=duplicate_group,
             similarity=similarity, verification=verification)


def fill(stem, answer, explanation, difficulty, purpose, secondary=(),
         common_wrong_answers=(), error_types=(), estimated_time=45,
         source_type=DEFAULT_STYPE, source_ref=DEFAULT_SRC, tags=(),
         duplicate_group='', similarity=0.0, verification='STRUCTURE_OK'):
    """语法填空 / 单空填空"""
    return q(FILL, stem, answer, explanation, difficulty, purpose,
             common_wrong_answers=common_wrong_answers, error_types=error_types,
             estimated_time=estimated_time, source_type=source_type, source_ref=source_ref,
             secondary=secondary, tags=tags, duplicate_group=duplicate_group,
             similarity=similarity, verification=verification)


def judge(stem, answer, explanation, difficulty, purpose, secondary=(),
          common_wrong_answers=(), error_types=(), estimated_time=30, **kw):
    """正误判断（用于易错辨析）"""
    return q(MATCH, stem, answer, explanation, difficulty, purpose,
             options={'A': '正确', 'B': '错误'}, common_wrong_answers=common_wrong_answers,
             error_types=error_types, estimated_time=estimated_time, secondary=secondary, **kw)


def writing_task(stem, answer, explanation, difficulty, purpose, secondary=(),
                 error_types=(), estimated_time=600, **kw):
    """写作任务（答案 = 评分要点 / 参考表达）"""
    return q(WRITING, stem, answer, explanation, difficulty, purpose,
             error_types=error_types, estimated_time=estimated_time, secondary=secondary, **kw)


def stem_hash(text):
    return hashlib.md5(text.strip().encode('utf-8')).hexdigest()[:10]
