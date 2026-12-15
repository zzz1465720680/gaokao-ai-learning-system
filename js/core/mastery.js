/* ==========================================================================
   mastery.js — 掌握度地图证据聚合（P2.5 任务 7c，docs/25 §7c）
   口径与 StudyFlow.metrics()（study_flow.js）一致：只有客观题首次独立作答
   计入证据；自评、阅读进度、看提示后作答、重测一律不计（docs/20 B2）。
   与 metrics 的差异：不做 7 天窗口，全历史按知识点聚合。
   纯派生只读，不写任何存储容器；学习状态（未学/学习中/待复习/已学完）是
   另一维度，不得与客观证据混为一谈。
   ========================================================================== */
(function (global) {
  'use strict';
  var E = global.LearningEvidence; /* same/exposureRecords/exposureQuestion/dateOf 均在 LearningEvidence（learning_checks.js），与 study_flow.metrics 同源 */

  /* 曝光事件收集（与 metrics 同源）：用于判定「首次」——同题此前被曝光过则不算独立首答。 */
  function sigOf(q) {
    return (q && E && typeof E.signature === 'function') ? E.signature(q) : '';
  }
  function idKey(v) { return (typeof v) + ':' + v; }

  function exposureEvents(S) {
    var events = [];
    function event(q, at, key) { if (q && at) events.push({ q: q, time: Date.parse(at), key: key, sig: sigOf(q) }); }
    (S.question_attempts || []).forEach(function (a, i) { if (a) event(a.snapshot || { id: a.question_id }, a.at, 'english:' + i); });
    if (E && typeof E.exposureRecords === 'function') {
      E.exposureRecords().forEach(function (v, i) {
        if (!v) return;
        Object.keys(v.exposures || {}).forEach(function (qid) { event(E.exposureQuestion(v, qid), v.exposures[qid], 'english-view:' + i + ':' + qid); });
      });
    }
    Object.values((S.physicsChecks && S.physicsChecks.attempts) || {}).forEach(function (a) {
      if (!a) return;
      (a.questions || []).forEach(function (q) { if (q) event(q, a.startedAt, 'check:' + a.id + ':' + q.id); });
    });
    if (global.Papers && typeof global.Papers.attempts === 'function') {
      global.Papers.attempts().forEach(function (a) {
        if (!a || !a.snapshot) return;
        (a.snapshot.questions || []).forEach(function (q) { if (q) event(q, a.startedAt, 'paper:' + a.id + ':' + q.id); });
      });
    }
    if (global.Remediation && typeof global.Remediation.list === 'function') {
      global.Remediation.list().forEach(function (r) {
        if (!r) return;
        (r.history || []).concat(r.active ? [r.active] : []).forEach(function (a) { if (a) event(a.question, a.startedAt, 'remedy:' + r.id + ':' + a.startedAt); });
      });
    }
    /* 7d 专题综合测 / 限时模拟：开卷即曝光。本卷已作答的题走 attempts[] 首答口径
       （不重复计曝光，避免把自己的开卷曝光当成「此前曝光」而否掉自己的首答）；
       跳过未答的题保留曝光，使后续别处作答不再算首次独立证据（B2）。 */
    Object.values((S.topicTests && S.topicTests.attempts) || {}).forEach(function (r) {
      if (!r) return;
      (r.questions || []).forEach(function (q) {
        if (!q) return;
        var resp = r.responses && r.responses[q.id];
        if (resp && typeof resp.correct === 'boolean') return; // 已判分作答走 attempts[] 首答口径
        event(q, r.startedAt, 'topic:' + r.id + ':' + q.id);   // 跳过/未答保留开卷曝光
      });
    });
    (S.attempts || []).forEach(function (a) {
      if (!a || typeof a !== 'object') return;
      var qid = a.questionId || a.question_id;
      var kid = (global.ReviewPolicy && typeof global.ReviewPolicy.resolveAttemptKnowledgeId === 'function')
        ? global.ReviewPolicy.resolveAttemptKnowledgeId(a)
        : (a.knowledgeId || a.knowledge_id);
      if (qid && a.at) event({ id: qid, knowledge_id: kid }, a.at, 'attempt:' + qid);
    });
    if (global.SubjectLearning && typeof global.SubjectLearning.all === 'function') {
      global.SubjectLearning.all().forEach(function (api) {
        Object.values((api.state() && api.state().contexts) || {}).forEach(function (c) {
          if (!c) return;
          [c].concat(c.history || []).forEach(function (v) {
            if (!v) return;
            Object.keys(v.exposures || {}).forEach(function (qid) { event(api.data && api.data.questions && api.data.questions[qid], v.exposures[qid], 'view:' + c.id + ':' + v.round + ':' + qid); });
          });
        });
      });
    }
    return events;
  }

  function buildEventIndex(events) {
    var byId = Object.create(null);
    var bySig = Object.create(null);
    function addKey(map, k, time, key) {
      if (!k || !(time === time)) return;
      var slot = map[k];
      if (!slot) { map[k] = { t1: time, k1: key, t2: Infinity }; return; }
      if (time < slot.t1) {
        if (slot.k1 !== key) slot.t2 = slot.t1;
        slot.t1 = time;
        slot.k1 = key;
      } else if (slot.k1 !== key && time < slot.t2) {
        slot.t2 = time;
      }
    }
    for (var i = 0; i < events.length; i++) {
      var e = events[i], q = e.q;
      if (!q) continue;
      if (q.id) addKey(byId, idKey(q.id), e.time, e.key);
      if (q.question_id && q.question_id !== q.id) addKey(byId, idKey(q.question_id), e.time, e.key);
      if (e.sig) addKey(bySig, e.sig, e.time, e.key);
    }
    function hasPrior(slot, t, key) {
      if (!slot) return false;
      if (slot.t1 < t && slot.k1 !== key) return true;
      return slot.t2 < t;
    }
    return function (q, sig, key, t) {
      if (!q || !(t === t)) return false;
      if (q.id && hasPrior(byId[idKey(q.id)], t, key)) return true;
      if (q.question_id && q.question_id !== q.id && hasPrior(byId[idKey(q.question_id)], t, key)) return true;
      if (sig && hasPrior(bySig[sig], t, key)) return true;
      return false;
    };
  }

  var _evCache = { state: null, stamp: '', rows: null };
  function evidenceStamp(S) {
    var rev = (global.Store && typeof global.Store.revision === 'function') ? global.Store.revision() : 0;
    var qa = S.question_attempts || [], att = S.attempts || [];
    var qaLast = qa.length ? qa[qa.length - 1] : null;
    var attLast = att.length ? att[att.length - 1] : null;
    var qaTail = qaLast ? (String(qaLast.at || '') + ':' + String(qaLast.question_id || '')) : '';
    var attTail = attLast ? (String(attLast.at || '') + ':' + String(attLast.questionId || attLast.question_id || '')) : '';
    var attHintCnt = 0;
    for (var ai = 0; ai < att.length; ai++) {
      var aItem = att[ai];
      if (aItem && (aItem.hint_used === true || aItem.usedHint === true || Number(aItem.help_level) > 0 || Number(aItem.hint_level) > 0)) {
        attHintCnt++;
      }
    }
    var pa = (S.physicsChecks && S.physicsChecks.attempts) || {};
    var paKeys = Object.keys(pa), paSub = 0;
    for (var i = 0; i < paKeys.length; i++) if (pa[paKeys[i]] && pa[paKeys[i]].submittedAt) paSub++;
    var pap = (S.paperLibrary && S.paperLibrary.attempts) || {};
    var papKeys = Object.keys(pap), papSub = 0;
    for (var j = 0; j < papKeys.length; j++) if (pap[papKeys[j]] && pap[papKeys[j]].submittedAt) papSub++;
    var rem = (S.remediation && S.remediation.items) || {};
    var remKeys = Object.keys(rem), remHist = 0, remAct = 0;
    for (var k = 0; k < remKeys.length; k++) {
      var r = rem[remKeys[k]];
      if (r) { remHist += (r.history && r.history.length) || 0; if (r.active) remAct++; }
    }
    var tt = (S.topicTests && S.topicTests.attempts) || {};
    var ttKeys = Object.keys(tt), ttResp = 0;
    for (var m = 0; m < ttKeys.length; m++) {
      var t = tt[ttKeys[m]];
      if (t && t.responses) ttResp += Object.keys(t.responses).length;
    }
    var expCnt = 0;
    var enCtx = (S.contentLearning && S.contentLearning.contexts) || {};
    var enKeys = Object.keys(enCtx);
    for (var e = 0; e < enKeys.length; e++) {
      var ec = enCtx[enKeys[e]];
      if (ec && ec.exposures) expCnt += Object.keys(ec.exposures).length;
    }
    var subL = S.subjectLearning || {};
    var subKeys = Object.keys(subL);
    for (var s = 0; s < subKeys.length; s++) {
      var sc = subL[subKeys[s]] && subL[subKeys[s]].contexts;
      if (!sc) continue;
      var cKeys = Object.keys(sc);
      for (var c = 0; c < cKeys.length; c++) {
        var ctx = sc[cKeys[c]];
        if (!ctx) continue;
        if (ctx.exposures) expCnt += Object.keys(ctx.exposures).length;
        if (ctx.history) {
          for (var h = 0; h < ctx.history.length; h++) {
            if (ctx.history[h] && ctx.history[h].exposures) expCnt += Object.keys(ctx.history[h].exposures).length;
          }
        }
      }
    }
    return rev + '|' + qa.length + '|' + qaTail + '|' + att.length + '|' + attTail + ':' + attHintCnt + '|' +
      paKeys.length + ':' + paSub + '|' + papKeys.length + ':' + papSub + '|' +
      remKeys.length + ':' + remHist + ':' + remAct + '|' + ttKeys.length + ':' + ttResp + '|' + expCnt;
  }

  function isAttemptIndependent(a) {
    if (!a || typeof a !== 'object') return false;
    if (a.independent === false) return false;
    if (a.reviewExposure && a.reviewExposure !== 'unseen') return false;
    return a.hint_used !== true && a.usedHint !== true && !(Number(a.help_level) > 0) && !(Number(a.hint_level) > 0);
  }

  function evidenceRows() {
    var S = global.Store.get();
    var stamp = evidenceStamp(S);
    if (_evCache.state === S && _evCache.stamp === stamp && _evCache.rows) {
      return _evCache.rows.slice();
    }
    var events = exposureEvents(S);
    var hasPriorExposure = buildEventIndex(events);
    var rows = [];
    function result(at, q, correct, independent, key, startedAt, kid, subject) {
      if (!q || typeof correct !== 'boolean' || !independent || !kid) return;
      var sig = sigOf(q);
      if (hasPriorExposure(q, sig, key, Date.parse(startedAt || at))) return;
      rows.push({ at: at, q: q, sig: sig, correct: correct, kid: kid, subject: subject });
    }
    /* 英语旧链：无提示 + 非复习 + 该题首次出现 */
    var seenQaIds = Object.create(null);
    var seenQaSigs = Object.create(null);
    (S.question_attempts || []).forEach(function (a, i) {
      if (!a) return;
      var q = a.snapshot || { id: a.question_id };
      var snapSig = a.snapshot ? sigOf(a.snapshot) : '';
      var qidK = a.question_id ? idKey(a.question_id) : '';
      var snapIdK = a.snapshot && a.snapshot.id ? idKey(a.snapshot.id) : '';
      var snapQidK = a.snapshot && a.snapshot.question_id ? idKey(a.snapshot.question_id) : '';
      var dup = !!(
        (qidK && seenQaIds[qidK]) ||
        (a.snapshot && (
          (snapIdK && seenQaIds[snapIdK]) ||
          (snapQidK && seenQaIds[snapQidK]) ||
          (snapSig && seenQaSigs[snapSig])
        ))
      );
      if (qidK) seenQaIds[qidK] = true;
      if (snapIdK) seenQaIds[snapIdK] = true;
      if (snapQidK) seenQaIds[snapQidK] = true;
      if (snapSig) seenQaSigs[snapSig] = true;
      result(a.at, q, a.correct, a.hint_used === false && !(Number(a.help_level) > 0) && !(Number(a.hint_level) > 0) && a.purpose !== 'REVIEW' && !dup,
        'english:' + i, a.at, q.knowledge_id, 'english');
    });
    /* 物理独立检测 / 试卷 / 补习：显式 independent 标记 */
    Object.values((S.physicsChecks && S.physicsChecks.attempts) || {}).filter(function (a) { return a && a.submittedAt; }).forEach(function (a) {
      (a.questions || []).forEach(function (q) {
        if (!q) return;
        var r = a.responses && a.responses[q.id];
        if (r) result(a.submittedAt, q, r.correct, !!r.independent && isAttemptIndependent(r), 'check:' + a.id + ':' + q.id, a.startedAt, q.knowledge_id, 'physics');
      });
    });
    if (global.Papers && typeof global.Papers.attempts === 'function') {
      global.Papers.attempts().filter(function (a) { return a && a.submittedAt && a.snapshot; }).forEach(function (a) {
        (a.snapshot.questions || []).forEach(function (q) {
          if (!q) return;
          var r = a.responses && a.responses[q.id];
          if (r) result(a.submittedAt, q, r.correct, !!r.independent && isAttemptIndependent(r), 'paper:' + a.id + ':' + q.id, a.startedAt, q.knowledge_id, a.subject || q.subject);
        });
      });
    }
    if (global.Remediation && typeof global.Remediation.list === 'function') {
      global.Remediation.list().forEach(function (r) {
        if (!r) return;
        (r.history || []).forEach(function (a) {
          if (!a) return;
          result(a.submittedAt, a.question, a.correct, !!a.independent && isAttemptIndependent(a), 'remedy:' + r.id + ':' + a.startedAt, a.startedAt, r.knowledge_id, r.subject);
        });
      });
    }
    /* Schema 4 统一作答：必做练习先答后看解析，但看过提示/句意（hint_used / help_level > 0）不计首次独立证据（B2）；按题去重取最早 */
    var seen = {};
    (S.attempts || []).filter(function (a) { return a && typeof a === 'object'; }).sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); }).forEach(function (a) {
      var qid = a.questionId || a.question_id;
      if (!qid || seen[qid]) return;
      seen[qid] = true;
      var kid = (global.ReviewPolicy && typeof global.ReviewPolicy.resolveAttemptKnowledgeId === 'function')
        ? global.ReviewPolicy.resolveAttemptKnowledgeId(a)
        : (a.knowledgeId || a.knowledge_id);
      var independent = isAttemptIndependent(a);
      result(a.at, { id: qid, knowledge_id: kid }, a.correct, independent, 'attempt:' + qid, a.at, kid, a.subject);
    });
    /* 按题去重保留最早（与 metrics counted 口径一致） */
    rows.sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); });
    var counted = [];
    var seenRowIds = Object.create(null);
    var seenRowSigs = Object.create(null);
    rows.forEach(function (r) {
      var q = r.q;
      var k1 = q && q.id ? idKey(q.id) : '';
      var k2 = q && q.question_id ? idKey(q.question_id) : '';
      if ((k1 && seenRowIds[k1]) || (k2 && seenRowIds[k2]) || (r.sig && seenRowSigs[r.sig])) return;
      if (k1) seenRowIds[k1] = true;
      if (k2) seenRowIds[k2] = true;
      if (r.sig) seenRowSigs[r.sig] = true;
      counted.push({ at: r.at, q: r.q, correct: r.correct, kid: r.kid, subject: r.subject });
    });
    _evCache.state = S;
    _evCache.stamp = stamp;
    _evCache.rows = counted;
    return counted.slice();
  }

  function tierOf(samples) { return samples === 0 ? 'none' : (samples < 2 ? 'insufficient' : 'evidence'); }
  function summarize(rows) {
    var samples = rows.length;
    var correct = rows.filter(function (r) { return r.correct; }).length;
    return { samples: samples, correct: correct, accuracy: samples ? Math.round(correct / samples * 100) : null, tier: tierOf(samples) };
  }

  var Mastery = {
    evidence: evidenceRows,
    /* 7e 星图复用同一汇总公式（star_map.js），保证星图与列表口径逐字一致 */
    summarize: summarize,
    byKnowledge: function (sid, kid) {
      return summarize(evidenceRows().filter(function (r) { return r.subject === sid && r.kid === kid; }));
    },
    subjectMap: function (sid) {
      var map = {};
      evidenceRows().forEach(function (r) { if (r.subject === sid) (map[r.kid] = map[r.kid] || []).push(r); });
      var out = {};
      Object.keys(map).forEach(function (kid) { out[kid] = summarize(map[kid]); });
      return out;
    },
    chapterSummary: function (sid) {
      var map = Mastery.subjectMap(sid);
      return (global.Subjects.chapters(sid) || []).map(function (ch) {
        var kids = [];
        (ch.sections || []).forEach(function (sec) { kids = kids.concat(sec.lessonIds || []); });
        var samples = 0, correct = 0, covered = 0;
        kids.forEach(function (kid) {
          var s = map[kid];
          if (s) { samples += s.samples; correct += s.correct; covered += 1; }
        });
        return { id: ch.id, title: ch.title, kids: kids.length, covered: covered, samples: samples, correct: correct,
                 accuracy: samples ? Math.round(correct / samples * 100) : null, tier: tierOf(samples) };
      });
    },
    /* 学习状态（另一维度，来自进度与复习队列），文案刻意避开「已掌握」防与证据混淆 */
    learningState: function (sid, kid) {
      if (global.Engine && typeof global.Engine.dueReviews === 'function' && global.Engine.dueReviews().some(function (r) { return r && r.kbId === kid; })) return '待复习';
      if (sid === 'english') {
        var S = global.Store && typeof global.Store.get === 'function' ? global.Store.get() : null;
        var ec = S && S.contentLearning && S.contentLearning.contexts && S.contentLearning.contexts['K:' + kid];
        if (!ec) return '未学';
        if (ec.completedAt || (Array.isArray(ec.history) && ec.history.some(function (h) { return h && h.completedAt; }))) return '已学完';
        if (Object.keys(ec.responses || {}).length || (Array.isArray(ec.history) && ec.history.length)) return '学习中';
        return '未学';
      }
      var api = global.SubjectLearning && global.SubjectLearning.get(sid);
      if (api && api.completed(kid)) return '已学完';
      var c = api && api.state().contexts[kid];
      if (c && (c.completedAt || Object.keys(c.responses || {}).length)) return '学习中';
      return '未学';
    }
  };

  global.Mastery = Mastery;
  if (typeof module !== 'undefined' && module.exports) { module.exports = Mastery; }
})(typeof window !== 'undefined' ? window : this);
