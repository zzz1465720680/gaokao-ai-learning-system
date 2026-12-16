/* 五科真题储备库只读适配器（P2.5 任务 7a，docs/25 §7）。
 * 数据源 js/data/questionBank5.js（全局 QUESTION_BANK5，与英语 QUESTION_BANK 隔离）。
 * 纯函数、不碰 DOM、不写 Store；校验由入库门禁负责，这里只做查询与标签。
 * 默认不接入补习换题池（E.pool），接入与否另行决定（docs/25 §7a 边界）。 */
(function (global) {
  'use strict';

  function bank() { return global.QUESTION_BANK5 || null; }
  function questions() { var b = bank(); return (b && b.questions) || []; }

  function normalizeLearnedSet(learned) {
    var set = {};
    if (!learned) return set;
    if (Array.isArray(learned)) {
      learned.forEach(function (k) { if (typeof k === 'string' && k) set[k] = true; });
      return set;
    }
    if (typeof learned === 'object') {
      Object.keys(learned).forEach(function (k) { if (learned[k]) set[k] = true; });
    }
    return set;
  }

  function testedKnowledgeIds(q) {
    if (!q || typeof q !== 'object') return [];
    var raw = [];
    if (Array.isArray(q.tested_knowledge_ids) && q.tested_knowledge_ids.length) {
      raw = q.tested_knowledge_ids;
    } else {
      if (q.knowledge_id) raw.push(q.knowledge_id);
      if (Array.isArray(q.secondary_ids)) raw = raw.concat(q.secondary_ids);
      if (Array.isArray(q.secondary_knowledge_ids)) raw = raw.concat(q.secondary_knowledge_ids);
    }
    var seen = {}, out = [];
    raw.forEach(function (k) {
      if (typeof k === 'string' && k && !seen[k]) { seen[k] = true; out.push(k); }
    });
    return out;
  }

  function unlockProgress(q, learned) {
    var tested = testedKnowledgeIds(q);
    var set = normalizeLearnedSet(learned);
    var missing = tested.filter(function (k) { return !set[k]; });
    return {
      unlocked: tested.length > 0 && missing.length === 0,
      total: tested.length,
      learnedCount: tested.length - missing.length,
      tested: tested,
      missing: missing,
      unlockKid: (q && q.unlock_kid) || (tested[tested.length - 1] || ''),
      unlockOrder: (q && typeof q.unlock_order === 'number') ? q.unlock_order : -1
    };
  }

  var QBank5 = {
    available: function () { return !!bank(); },
    version: function () { var b = bank(); return b ? b.version : ''; },
    count: function () { return questions().length; },
    all: function () { return questions().slice(); },

    bySubject: function (sid) {
      return questions().filter(function (q) { return q.subject === sid; });
    },

    /* 优先走构建器倒排索引（含副知识点 secondary_ids）；索引缺失时回退全扫描。 */
    byKnowledge: function (sid, kid) {
      var b = bank();
      if (!b && global.StudyPacks) return StudyPacks.bankFor(kid, 'linked', sid);
      var idx = b && b.indexes && b.indexes.by_knowledge;
      var byId = b && b.by_id;
      if (idx && byId) {
        var ids = Object.prototype.hasOwnProperty.call(idx, kid) ? idx[kid] : null;
        return Array.isArray(ids)
          ? ids.map(function (id) { return byId[id]; })
              .filter(function (q) { return q && (!sid || q.subject === sid); })
          : [];
      }
      return questions().filter(function (q) {
        if (sid && q.subject !== sid) { return false; }
        if (q.knowledge_id === kid) { return true; }
        return (q.secondary_ids || []).indexOf(kid) >= 0 ||
          (q.secondary_knowledge_ids || []).indexOf(kid) >= 0;
      });
    },

    /* 按最晚解锁课（unlock_kid）查询：所有考察知识点在课表中均不晚于 unlockKid 的题目。 */
    byUnlock: function (sid, unlockKid) {
      var b = bank();
      if (!b && global.StudyPacks) return StudyPacks.bankFor(unlockKid, 'unlocked', sid);
      var idx = b && b.indexes && b.indexes.by_unlock;
      var byId = b && b.by_id;
      if (idx && byId) {
        var ids = Object.prototype.hasOwnProperty.call(idx, unlockKid) ? idx[unlockKid] : null;
        return Array.isArray(ids)
          ? ids.map(function (id) { return byId[id]; })
              .filter(function (q) { return q && (!sid || q.subject === sid); })
          : [];
      }
      return questions().filter(function (q) {
        if (sid && q.subject !== sid) { return false; }
        return q.unlock_kid === unlockKid;
      });
    },

    testedKnowledgeIds: testedKnowledgeIds,
    unlockProgress: unlockProgress,

    /* 动态解锁查询：仅返回全部考察知识点都包含在 learnedSet 内的题目。 */
    unlocked: function (sid, learned) {
      var set = normalizeLearnedSet(learned);
      return questions().filter(function (q) {
        if (sid && q.subject !== sid) { return false; }
        return unlockProgress(q, set).unlocked;
      });
    },

    /* 即将解锁的跨考点题目：已学至少 1 个考点、且还差 1..maxMissing 课即可解锁。 */
    lockedNear: function (sid, learned, maxMissing) {
      var set = normalizeLearnedSet(learned);
      var cap = typeof maxMissing === 'number' && maxMissing > 0 ? maxMissing : 3;
      var out = [];
      questions().forEach(function (q) {
        if (sid && q.subject !== sid) return;
        var info = unlockProgress(q, set);
        if (!info.unlocked && info.learnedCount > 0 && info.missing.length <= cap) {
          out.push({ question: q, progress: info });
        }
      });
      out.sort(function (a, b) {
        if (a.progress.missing.length !== b.progress.missing.length) {
          return a.progress.missing.length - b.progress.missing.length;
        }
        return String(a.question.id).localeCompare(String(b.question.id));
      });
      return out;
    },

    byPaper: function (rawPaperId) {
      return questions().filter(function (q) { return q.raw_paper_id === rawPaperId; });
    },

    /* origin 标签：sourced → 真题；original → 原创（严禁混淆，docs/28 红线）。 */
    originOf: function (q) { return q && q.origin === 'sourced' ? '真题' : '原创'; },
    answerSourceOf: function (q) {
      if (!q || q.origin !== 'sourced') { return ''; }
      return q.answer_source === 'official' ? '官方答案' : '非官方答案（已复核）';
    },

    stats: function () {
      var out = { total: 0, sourced: 0, original: 0, bySubject: {} };
      questions().forEach(function (q) {
        out.total += 1;
        if (q.origin === 'sourced') { out.sourced += 1; } else { out.original += 1; }
        out.bySubject[q.subject] = (out.bySubject[q.subject] || 0) + 1;
      });
      return out;
    }
  };

  global.QBank5 = QBank5;
  if (typeof module !== 'undefined' && module.exports) { module.exports = QBank5; }
})(typeof window !== 'undefined' ? window : this);