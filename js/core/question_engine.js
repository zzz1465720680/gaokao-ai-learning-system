/* ============================================================================
 * question_engine.js — 题库选题引擎（V5 §25 / §26 / §27）
 * ----------------------------------------------------------------------------
 * 职责：给定「知识点 + 掌握分 + 近期错题 + 复习历史」，从 QUESTION_BANK 中选出
 *       最适合当前学生的题目，而不是随机抽题。
 *
 * 数据来源：
 *   window.QUESTION_BANK   （tools/build_qb.py 生成）
 *   window.SOURCE_REGISTRY （tools/build_sources.py 生成）
 *   window.KNOWLEDGE_BASE  （tools/build_kb.py 生成）
 *
 * 本文件为**纯新增数据/算法层**：不修改任何已有页面、课程或存储结构，
 * 只对外暴露 window.QuestionEngine，供 Daily Lesson / 错题本按需调用。
 * ========================================================================== */
(function (global) {
  'use strict';

  var QB = global.QUESTION_BANK || { meta: {}, questions: [], index: {} };
  var KB = global.KNOWLEDGE_BASE || { entries: [], index: {} };

  var BY_ID = {};
  (QB.questions || []).forEach(function (q) { BY_ID[q.question_id] = q; });

  var KB_BY_ID = {};
  (KB.entries || []).forEach(function (e) { KB_BY_ID[e.id] = e; });

  /* ---------------------------------------------------------------- 掌握分档
   * V5 §25 明确的分档：
   *   <40      优先基础理解题
   *   40–70    基础 + 应用
   *   70–85    高考标准题 + 易错题
   *   >85      综合题 + 间隔复习题
   */
  function bandOf(mastery) {
    var m = typeof mastery === 'number' ? mastery : 0;
    if (m < 40) return 'LOW';
    if (m < 70) return 'MID';
    if (m <= 85) return 'HIGH';
    return 'EXPERT';
  }

  var BAND_PLAN = {
    LOW: {
      purposes: ['LEARN', 'PRACTICE', 'REMEDIATION'],
      difficulties: [1, 2, 3],
      label: '基础理解为主'
    },
    MID: {
      purposes: ['PRACTICE', 'LEARN', 'REMEDIATION', 'DIAGNOSTIC'],
      difficulties: [2, 3],
      label: '基础 + 应用'
    },
    HIGH: {
      purposes: ['EXAM_SIMULATION', 'DIAGNOSTIC', 'ASSESSMENT', 'PRACTICE'],
      difficulties: [3, 4],
      label: '高考标准题 + 易错辨析'
    },
    EXPERT: {
      purposes: ['ASSESSMENT', 'EXAM_SIMULATION', 'REVIEW'],
      difficulties: [4, 5],
      label: '综合题 + 间隔复习'
    }
  };

  /* ---------------------------------------------------------------- 答题记录
   * V5 §26 question_attempts 结构（由 UI 层写入 Store，本引擎只读）
   */
  var ATTEMPT_FIELDS = [
    'question_id', 'date', 'answer', 'correct', 'time_spent',
    'error_type', 'mastery_before', 'mastery_after'
  ];

  function makeAttempt(qid, answer, correct, timeSpent, errorType, mBefore, mAfter) {
    return {
      question_id: qid,
      date: new Date().toISOString().slice(0, 10),
      answer: answer,
      correct: !!correct,
      time_spent: timeSpent || 0,
      error_type: errorType || '',
      mastery_before: typeof mBefore === 'number' ? mBefore : null,
      mastery_after: typeof mAfter === 'number' ? mAfter : null
    };
  }

  /* ---------------------------------------------------------------- 候选筛选 */
  function candidatesFor(knowledgeIds, opts) {
    opts = opts || {};
    var ids = knowledgeIds || [];
    var pool = (QB.questions || []).filter(function (q) {
      // 题目必须至少关联一个目标知识点
      var hit = ids.indexOf(q.primary_knowledge_id) >= 0 || (opts.wordIds || []).indexOf(q.word_id)>=0;
      if (!hit) return false;
      if (q.verification_status === 'DEPRECATED') return false;
      if (q.verification_status === 'NEEDS_REVIEW' && !opts.allowNeedsReview) return false;
      if (opts.maxDifficulty && q.difficulty > opts.maxDifficulty) return false;
      if (opts.minDifficulty && q.difficulty < opts.minDifficulty) return false;
      if (opts.excludePurposes && opts.excludePurposes.indexOf(q.purpose) >= 0) return false;
      return true;
    });
    return pool;
  }

  /**
   * 选题主入口
   * @param {Object} input
   *   knowledgeIds  {string[]} 目标知识点
   *   mastery       {number}   该知识点掌握分 0-100（可为对象：{kid: score}）
   *   recentErrors  {string[]} 近期做错的知识点 id
   *   attempts      {Object[]} question_attempts 记录
   *   count         {number}   需要几道题
   *   purpose       {string}   指定用途（可选）
   *   difficulty    {number}   指定难度（可选）
   *   now           {Date}     当前时间（用于间隔复习判定）
   * @returns {Object[]} 按推荐度降序的题目数组
   */
  function pick(input) {
    input = input || {};
    var ids = input.knowledgeIds || [];
    var count = input.count == null ? 5 : input.count;
    var diffs = input.difficulty == null ? null : (Array.isArray(input.difficulty) ? input.difficulty : [input.difficulty]);
    if (diffs && (!diffs.length || diffs.some(function(d) { return !Number.isInteger(d) || d < 1 || d > 5; }))) throw new Error('difficulty 必须为 1—5 的整数或整数数组');
    var now = input.now || new Date();

    // 掌握分：支持单值或按知识点分别给出
    var masteryOf = function (kid) {
      if (typeof input.mastery === 'object' && input.mastery !== null) {
        return typeof input.mastery[kid] === 'number' ? input.mastery[kid] : 0;
      }
      return typeof input.mastery === 'number' ? input.mastery : 0;
    };

    // 近期做题记录索引
    var attemptsByQ = {};
    (input.attempts || []).forEach(function (a) {
      if (!a || !a.question_id) return;
      (attemptsByQ[a.question_id] = attemptsByQ[a.question_id] || []).push(a);
    });
    var daysSince = function (qid) {
      var list = attemptsByQ[qid];
      if (!list || !list.length) return null;
      var last = list.reduce(function (mx, a) {
        var dt = a && a.date ? String(a.date) : '';
        return dt && (!mx || dt > mx) ? dt : mx;
      }, '');
      if (!last) return null;
      var d = (now - new Date(last)) / 86400000;
      return isNaN(d) ? null : d;
    };

    // 用途与难度偏好：显式指定优先，否则按掌握分档
    var band = bandOf(ids.length ? masteryOf(ids[0]) : (typeof input.mastery === 'number' ? input.mastery : 0));
    var plan = BAND_PLAN[band];

    var pool = candidatesFor(ids, {allowNeedsReview:input.allowTrial,wordIds:input.wordIds}).filter(function(q) {
      if (diffs && diffs.indexOf(q.difficulty) < 0) return false;
      if (input.includeIds && input.includeIds.indexOf(q.question_id) < 0) return false;
      if ((input.excludeIds || []).indexOf(q.question_id) >= 0) return false;
      if ((input.excludeFamilies || []).indexOf(q.family_id || q.duplicate_group || q.question_id) >= 0) return false;
      if (q.material_id && (input.excludeMaterials || []).indexOf(q.material_id) >= 0) return false;
      if (input.purpose && q.purpose !== input.purpose) return false;
      if (input.purposes && input.purposes.indexOf(q.purpose) < 0) return false;
      if (!input.allowTrial && ['CONTENT_REVIEWED','PILOT_APPROVED'].indexOf(q.verification_status) < 0) return false;
      return true;
    });

    var recentErrorSet = {};
    (input.recentErrors || []).forEach(function (k) { recentErrorSet[k] = true; });

    // 打分：分数越高越该给学生
    var scored = pool.map(function (q) {
      var score = 0;
      var kid = q.primary_knowledge_id;
      var m = masteryOf(kid);

      // 1) 用途匹配（掌握分档的核心诉求）
      var wanted = input.purpose ? [input.purpose] : (input.purposes || plan.purposes);
      var pi = wanted.indexOf(q.purpose);
      if (pi === 0) score += 40;
      else if (pi > 0) score += 40 - pi * 8;

      // 2) 难度匹配（掌握分低给简单题，高给难题）
      var wantedDiff = diffs || plan.difficulties;
      var di = wantedDiff.indexOf(q.difficulty);
      if (di === 0) score += 30;
      else if (di > 0) score += 30 - di * 7;

      // 3) 近期错题优先（V5 §27 错题变式）
      if (recentErrorSet[kid]) {
        if (q.purpose === 'REMEDIATION') score += 45;
        else score += 18;
      }

      // 4) 避免短时间内重复给同一道题（V5 §26）
      var ds = daysSince(q.question_id);
      if (ds === null) score += 12;                 // 从未做过 → 略优先
      else if (ds < 1) score -= 60;                 // 今天刚做过 → 强烈抑制
      else if (ds < 3) score -= 30;
      else if (ds < 7) score -= 10;
      else score += 8;                              // 间隔足够 → 适合复习

      // 5) 间隔复习：做过且已错过的题，到期后权重回升
      var list = attemptsByQ[q.question_id] || [];
      var wrongTimes = list.filter(function (a) { return !a.correct; }).length;
      if (wrongTimes > 0 && ds !== null && ds >= 3) score += 15 + Math.min(wrongTimes, 3) * 5;

      // 6) 掌握分与难度不匹配时的惩罚
      if (m < 40 && q.difficulty >= 4) score -= 25;
      if (m > 85 && q.difficulty <= 2) score -= 15;

      // 7) 知识点缺口加权（该知识点题目越少，越应补）
      var cov = (KB_BY_ID[kid] && KB_BY_ID[kid].question_ids || []).length;
      if (cov && cov < 6) score += 6;

      return { q: q, score: score };
    });

    scored.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.q.question_id < b.q.question_id ? -1 : 1;   // 稳定排序
    });

    // 同一知识点不要连续给太多同类题：做一轮轻量去重
    var out = [];
    var perKid = {};
    var perPurpose = {};
    for (var i = 0; i < scored.length && out.length < count; i++) {
      var q = scored[i].q;
      var kid = q.primary_knowledge_id;
      perKid[kid] = perKid[kid] || 0;
      perPurpose[q.purpose] = perPurpose[q.purpose] || 0;
      if (!input.includeIds && perKid[kid] >= Math.ceil(count / Math.max(1, ids.length)) + 1) continue;
      if (!input.includeIds && perPurpose[q.purpose] >= Math.ceil(count * 0.6) + 1) continue;
      if (out.some(function(x) { return fingerprint(x) === fingerprint(q); })) continue;
      perKid[kid]++;
      perPurpose[q.purpose]++;
      out.push(q);
    }
    return out;
  }

  /** 错题变式：针对某错题，找「同知识点、不同语境」的另一道题（V5 §27） */
  function variantFor(questionId, attempts) {
    var src = BY_ID[questionId];
    if (!src) return null;
    var pool = (QB.questions || []).filter(function (q) {
      return q.question_id !== questionId
        && q.primary_knowledge_id === src.primary_knowledge_id
        && q.purpose === 'REMEDIATION';
    });
    if (!pool.length) {
      pool = (QB.questions || []).filter(function (q) {
        return q.question_id !== questionId
          && q.primary_knowledge_id === src.primary_knowledge_id;
      });
    }
    if (!pool.length) return null;
    var done = {};
    (attempts || []).forEach(function (a) { done[a.question_id] = true; });
    var fresh = pool.filter(function (q) { return !done[q.question_id]; });
    return (fresh.length ? fresh : pool)[0];
  }

  /** 统计：题库概览（供页面显示） */
  function stats() {
    return {
      total: QB.meta.total || 0,
      byModule: QB.meta.byModule || {},
      byPurpose: QB.meta.byPurpose || {},
      byDifficulty: QB.meta.byDifficulty || {},
      coveredKnowledge: QB.meta.coveredKnowledge || 0,
      totalKnowledge: QB.meta.totalKnowledge || 0,
      version: QB.meta.version || ''
    };
  }

  function fingerprint(q) {
    function n(v) { return String(v || '').trim().toLowerCase().replace(/\s+/g,' '); }
    var options = Array.isArray(q.options) ? q.options : Object.values(q.options || {});
    var answer = q.correct_answer || q.answer;
    if(q.option_ids && q.option_ids.length){
      options=options.map(function(v){return String(v).replace(/^[A-Z] · /,'');});
      var answerIndex=q.option_ids.indexOf(q.answer_id || q.answer);
      if(answerIndex>=0)answer=options[answerIndex];
    }
    if (q.options && !Array.isArray(q.options)) answer = q.options[answer] || answer;
    return JSON.stringify([n(q.stem || q.prompt), options.map(n).sort(), n(answer),q.material_id || '']);
  }
  global.QuestionEngine = {
    fingerprint:fingerprint,
    registerCandidates:function(list) {
      (list || []).forEach(function(q) {
        if (!q.question_id || BY_ID[q.question_id]) return;
        if (!q.stem || !q.correct_answer || (!q.primary_knowledge_id && !q.word_id)) throw new Error('候选题缺少题干、答案或目标');
        q.verification_status='STRUCTURE_OK';q.review=null;
        QB.questions.push(q);BY_ID[q.question_id]=q;
      });
    },
    VERSION: 'QE v1.0',
    BAND_PLAN: BAND_PLAN,
    ATTEMPT_FIELDS: ATTEMPT_FIELDS,
    bandOf: bandOf,
    makeAttempt: makeAttempt,
    candidatesFor: candidatesFor,
    pick: pick,
    variantFor: variantFor,
    stats: stats,
    byId: function (qid) { return BY_ID[qid] || null; },
    all: function () { return (QB.questions || []).slice(); }
  };
})(typeof window !== 'undefined' ? window : this);
