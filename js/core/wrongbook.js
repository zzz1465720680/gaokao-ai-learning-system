/* ==========================================================================
   wrongbook.js — 统一错题本派生视图（P2.5 任务 7b，docs/25 §7b）
   三源聚合：自动错题（attempts / question_attempts 客观答错）+ 补习中
   （Remediation.items）+ 手动收录（wrongQuestions），按 questionId 去重，
   手动条目保留不删。纯派生只读，不写新存储容器。
   间隔复习委托 Engine 现有规则（reviewIntervals [0,1,3,7,14,30,60] 与
   intervalIdx 推进），不发明第二套算法；错题次日重测走 Remediation retest。
   语文训练（chineseWorkbench）永不进入本视图（B1 隔离）。
   ========================================================================== */
(function (global) {
  'use strict';

  function collect() {
    var S = global.Store.get();
    var byId = Object.create(null);
    function merge(e) {
      if (!e.questionId) return;
      var cur = byId[e.questionId];
      if (!cur) { byId[e.questionId] = e; return; }
      if (cur.sources.indexOf(e.source) < 0) cur.sources.push(e.source);
      if (e.status) cur.status = e.status;
      if (!cur.knowledgeId && e.knowledgeId) cur.knowledgeId = e.knowledgeId;
      if (String(e.at || '') > String(cur.at || '')) cur.at = e.at;
      if (e.manual) cur.manual = e.manual;
      if (e.stem && !cur.stem) cur.stem = e.stem;
    }
    (S.attempts || []).forEach(function (a) {
      if (!a || a.correct !== false) return;
      var resolvedKid = (global.ReviewPolicy && typeof global.ReviewPolicy.resolveAttemptKnowledgeId === 'function')
        ? global.ReviewPolicy.resolveAttemptKnowledgeId(a)
        : (a.knowledgeId || a.knowledge_id);
      merge({ questionId: a.questionId || a.question_id, knowledgeId: resolvedKid,
              subject: a.subject, at: a.at, source: 'auto', sources: ['auto'], answer: a.answer });
    });
    (S.question_attempts || []).forEach(function (a) {
      if (!a || a.correct !== false) return;
      var q = a.snapshot || {};
      merge({ questionId: a.question_id, knowledgeId: q.knowledge_id, subject: 'english',
              at: a.at, source: 'auto', sources: ['auto'], answer: a.answer });
    });
    if (global.Remediation && typeof global.Remediation.list === 'function') {
      global.Remediation.list().forEach(function (r) {
        if (!r) return;
        var sq = r.sourceQuestion || {};
        // 按「原题 ID」键控（而非补习任务 ID）：补习 ID 带 paper:/check:/topic: 前缀，
        // 用 r.id 会让同一道错题在「自动错题」与「补习中」各记一条（7d 联调修复）。
        merge({ questionId: sq.id || sq.question_id || r.id, knowledgeId: r.knowledge_id, subject: r.subject, at: r.updatedAt,
                source: 'remediation', sources: ['remediation'], status: r.status, stem: sq.stem || sq.prompt });
      });
    }
    (S.wrongQuestions || []).forEach(function (w) {
      if (!w) return;
      merge({ questionId: w.id, knowledgeId: w.kbId, subject: w.subject || 'english', at: w.date,
              source: 'manual', sources: ['manual'], manual: w });
    });
    var list = Object.keys(byId).map(function (k) { return byId[k]; });
    list.sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
    return list;
  }

  var Wrongbook = {
    collect: collect,
    filter: function (opts) {
      opts = opts || {};
      return collect().filter(function (e) {
        if (opts.subject && e.subject !== opts.subject) return false;
        if (opts.knowledgeId && e.knowledgeId !== opts.knowledgeId) return false;
        if (opts.source && e.sources.indexOf(opts.source) < 0) return false;
        return true;
      });
    },
    counts: function () {
      var out = { total: 0, auto: 0, remediation: 0, manual: 0 };
      collect().forEach(function (e) {
        out.total += 1;
        e.sources.forEach(function (s) { out[s] = (out[s] || 0) + 1; });
      });
      return out;
    },
    dueReviews: function () { return global.Engine.dueReviews(); },
    intervals: function () { return (global.COURSE && global.COURSE.reviewIntervals) || []; }
  };

  global.Wrongbook = Wrongbook;
  if (typeof module !== 'undefined' && module.exports) { module.exports = Wrongbook; }
})(typeof window !== 'undefined' ? window : this);