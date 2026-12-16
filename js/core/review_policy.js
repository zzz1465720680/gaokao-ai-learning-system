/* ==========================================================================
   review_policy.js — 复习间隔退避、防死循环熔断与跨考点错题归属分流核心策略
   纯逻辑层（无 DOM/UI 依赖），严格 ES5 IIFE，零外部依赖，兼容 SCHEMA = 4。
   由 subjects.js / course_content.js / study_flow.js / mastery.js / wrongbook.js
   与 review_selector.js 共同消费，确保英语与五科双端 100% 对称。
   ========================================================================== */
(function (global) {
  'use strict';

  var UNIFIED_REVIEW_INTERVALS = [2, 5, 12, 25, 45];
  var LEGACY_REVIEW_INTERVALS = [1, 3, 7, 14, 30];
  var CONSOLIDATE_CIRCUIT_BREAKER_STREAK = 3;
  var SINGLE_QUESTION_RETIRE_STREAK = 2;
  var COOLDOWN_DAYS_FIRST = 5;
  var COOLDOWN_DAYS_REPEAT = 7;
  var REVIEW_POLICY_VERSION = 1;

  function clonePlain(val) {
    try { return JSON.parse(JSON.stringify(val)); } catch (_) { return null; }
  }

  function defaultDayKey(offset) {
    if (global.Physics && typeof global.Physics.dayKey === 'function') {
      return global.Physics.dayKey(offset || 0);
    }
    var d = new Date();
    d.setDate(d.getDate() + (offset || 0));
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function addDaysIso(baseDay, days) {
    if (global.Engine && typeof global.Engine.addDays === 'function' && baseDay) {
      return global.Engine.addDays(baseDay, days);
    }
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(baseDay || ''));
    if (!m) return defaultDayKey(days);
    var dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    dt.setDate(dt.getDate() + (Number(days) || 0));
    return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  }

  function daysBetweenIso(fromIso, toIso) {
    if (!fromIso || !toIso) return 0;
    var a = Date.parse(String(fromIso).slice(0, 10) + 'T00:00:00Z');
    var b = Date.parse(String(toIso).slice(0, 10) + 'T00:00:00Z');
    if (!isFinite(a) || !isFinite(b)) return 0;
    return Math.round((b - a) / 86400000);
  }

  function isResponseWrong(r) {
    return !!(r && (r.correct === false || r.review === 'again' || r.review === 'teacher' || r.review === 'uncertain'));
  }

  function isResponseHintUsed(r) {
    return !!(r && (r.hint_used === true || r.hintUsed === true || r.usedHint === true || Number(r.help_level) > 0 || Number(r.hint_level) > 0));
  }

  function isRoundCompleted(r) {
    return !!(r && (r.completedAt || (r.teaching && r.teaching.selfCheckedAt)));
  }

  function isUnifiedLesson(kid) {
    var u = global.UNIFIED_LESSONS;
    return !!(u && u.lessons && kid && u.lessons[kid]);
  }

  function lookupQuestionById(sid, qid) {
    if (!qid) return null;
    var u = global.UNIFIED_LESSONS;
    if (u && u.question_index && u.question_index[qid]) return u.question_index[qid];
    if (u && u.routed_questions && u.routed_questions[qid]) return u.routed_questions[qid];
    var qb = global.QUESTION_BANK5;
    if (qb && qb.by_id && qb.by_id[qid]) return qb.by_id[qid];
    var scoped = global.StudyPacks && StudyPacks.bankQuestion(qid);
    if (scoped) return scoped;
    if (sid === 'english' && global.COURSE_CONTENT && global.COURSE_CONTENT.questions && global.COURSE_CONTENT.questions[qid]) {
      return global.COURSE_CONTENT.questions[qid];
    }
    if (global.Subjects && typeof global.Subjects.data === 'function' && sid && sid !== 'english') {
      var ds = global.Subjects.data(sid);
      if (ds && ds.questions && ds.questions[qid]) return ds.questions[qid];
    }
    return null;
  }

  function resolveQuestionMeta(sid, qid, roundObj, ctx) {
    if (!qid) return null;
    if (roundObj && Array.isArray(roundObj.reviewQuestions)) {
      for (var i = 0; i < roundObj.reviewQuestions.length; i++) {
        var rq = roundObj.reviewQuestions[i];
        if (rq && (rq.id === qid || rq.question_id === qid)) return rq;
      }
    }
    var resp = roundObj && roundObj.responses && roundObj.responses[qid];
    if (resp && resp.snapshot && typeof resp.snapshot === 'object') return resp.snapshot;
    var fromBank = lookupQuestionById(sid, qid);
    if (fromBank) return fromBank;
    if (ctx && Array.isArray(ctx.history)) {
      for (var hi = ctx.history.length - 1; hi >= 0; hi--) {
        var hr = ctx.history[hi];
        if (!hr) continue;
        if (Array.isArray(hr.reviewQuestions)) {
          for (var j = 0; j < hr.reviewQuestions.length; j++) {
            var hrq = hr.reviewQuestions[j];
            if (hrq && (hrq.id === qid || hrq.question_id === qid)) return hrq;
          }
        }
        if (hr.responses && hr.responses[qid] && hr.responses[qid].snapshot) {
          return hr.responses[qid].snapshot;
        }
      }
    }
    return null;
  }

  function isLessonLearned(sid, kid, stateObj) {
    if (!sid || !kid) return false;
    var s = stateObj || (global.Store && typeof global.Store.get === 'function' ? global.Store.get() : null);
    if (!s) return false;
    if (sid === 'english') {
      var ec = s.contentLearning && s.contentLearning.contexts && s.contentLearning.contexts['K:' + kid];
      if (!ec) return false;
      if (isRoundCompleted(ec)) return true;
      return Array.isArray(ec.history) && ec.history.some(isRoundCompleted);
    }
    var sc = s.subjectLearning && s.subjectLearning[sid] && s.subjectLearning[sid].contexts && s.subjectLearning[sid].contexts[kid];
    if (!sc || sc.referenceOnly === true) return false;
    if (isRoundCompleted(sc)) return true;
    return Array.isArray(sc.history) && sc.history.some(isRoundCompleted);
  }

  function isValidCard(sid, kid) {
    if (!sid || !kid) return false;
    if (global.Subjects && typeof global.Subjects.card === 'function') {
      return !!global.Subjects.card(sid, kid);
    }
    return isUnifiedLesson(kid);
  }

  function lessonTitle(sid, kid) {
    if (!kid) return '';
    var u = global.UNIFIED_LESSONS;
    if (u && u.lessons && u.lessons[kid] && u.lessons[kid].title) return u.lessons[kid].title;
    if (global.Subjects && typeof global.Subjects.card === 'function') {
      var card = global.Subjects.card(sid, kid);
      if (card && (card.nameCn || card.title)) return card.nameCn || card.title;
    }
    return kid;
  }

  /* ---------------- 模块 2：主考点归属解析 ---------------- */
  function resolveOwnerKid(sid, currentKid, q) {
    var fallback = currentKid || '';
    if (!q || typeof q !== 'object') return fallback;
    var rawOwner = String(q.knowledge_id || q.primary_knowledge_id || '').trim();
    if (!rawOwner || rawOwner === fallback) return fallback;
    if (sid && !isValidCard(sid, rawOwner)) return fallback;
    if (sid && global.Subjects && typeof global.Subjects.skippedInfo === 'function') {
      var sk = global.Subjects.skippedInfo(sid, rawOwner);
      if (sk && sk.into && !isLessonLearned(sid, rawOwner) && isValidCard(sid, sk.into)) {
        rawOwner = sk.into;
      }
    }
    return rawOwner || fallback;
  }

  function resolveQuestionOwner(sid, qObj, fallbackKid) {
    return resolveOwnerKid(sid, fallbackKid || '', qObj);
  }

  function isCrossLessonQuestion(sid, currentKid, q) {
    if (!sid || !currentKid || !q) return false;
    var owner = resolveOwnerKid(sid, currentKid, q);
    return !!(owner && owner !== currentKid);
  }

  /* 供 mastery.js 与 wrongbook.js 共用的只读主考点归位 helper（不改写历史原始记录） */
  function resolveAttemptKnowledgeId(attempt) {
    if (!attempt || typeof attempt !== 'object') return '';
    var fallbackKid = String(attempt.knowledgeId || attempt.knowledge_id || '').replace(/^K:/, '').trim();
    var qid = String(attempt.questionId || attempt.question_id || '').trim();
    var sid = String(attempt.subject || '').trim();
    if (!qid) return fallbackKid;
    var q = lookupQuestionById(sid, qid);
    if (!q) return fallbackKid;
    var qSubj = sid || String(q.subject || '').trim();
    var owner = resolveOwnerKid(qSubj, fallbackKid, q);
    return owner || fallbackKid;
  }

  /* ---------------- 单题 2 错熔断退役（模块 1 + 模块 3 对齐） ---------------- */
  function getChronoRounds(ctx, includeCurrent) {
    var out = [];
    if (!ctx || typeof ctx !== 'object') return out;
    var hist = Array.isArray(ctx.history) ? ctx.history : [];
    for (var i = 0; i < hist.length; i++) {
      if (hist[i] && typeof hist[i] === 'object') out.push(hist[i]);
    }
    if (includeCurrent !== false) out.push(ctx);
    return out;
  }

  function getQuestionConsecutiveFailCount(sid, kid, ctx, qid, opts) {
    if (!ctx || !qid) return 0;
    var includeCur = !(opts && opts.excludeCurrent === true);
    var rounds = getChronoRounds(ctx, includeCur);
    var streak = 0;
    for (var i = 0; i < rounds.length; i++) {
      var r = rounds[i];
      if (!r || !r.responses || !Object.prototype.hasOwnProperty.call(r.responses, qid)) continue;
      var resp = r.responses[qid];
      if (!resp) continue;
      if (isResponseWrong(resp)) {
        streak += 1;
      } else if (resp.correct === true) {
        streak = 0;
      }
    }
    return streak;
  }

  function getRetiredRetryQids(sid, kid, ctx, opts) {
    var retired = Object.create(null);
    if (!ctx || typeof ctx !== 'object') return retired;
    var includeCur = !(opts && opts.excludeCurrent === true);
    var rounds = getChronoRounds(ctx, includeCur);
    var failStreaks = Object.create(null);
    for (var i = 0; i < rounds.length; i++) {
      var r = rounds[i];
      var resps = r && r.responses;
      if (!resps) continue;
      var qids = Object.keys(resps);
      for (var j = 0; j < qids.length; j++) {
        var qid = qids[j];
        var resp = resps[qid];
        if (!resp) continue;
        if (isResponseWrong(resp)) {
          failStreaks[qid] = (failStreaks[qid] || 0) + 1;
        } else if (resp.correct === true) {
          failStreaks[qid] = 0;
        }
      }
    }
    Object.keys(failStreaks).forEach(function (qid) {
      if (failStreaks[qid] >= SINGLE_QUESTION_RETIRE_STREAK) {
        retired[qid] = true;
        return;
      }
      var q = lookupQuestionById(sid, qid);
      if (q && typeof q.retire_retry_to === 'string' && q.retire_retry_to.trim() && q.retire_retry_to.trim() !== qid) {
        retired[qid] = true;
      }
    });
    return retired;
  }

  function isRetiredQuestion(sid, kid, ctx, qid) {
    if (!qid) return false;
    var q = lookupQuestionById(sid, qid);
    if (q && typeof q.retire_retry_to === 'string' && q.retire_retry_to.trim() && q.retire_retry_to.trim() !== qid) {
      return true;
    }
    if (!ctx) return false;
    var retired = getRetiredRetryQids(sid, kid, ctx);
    return !!retired[qid];
  }

  /* ---------------- 单轮深度诊断：S0–S5 状态判定 ---------------- */
  function isRetryQuestionInRound(roundObj, qid, prevCompletedRound) {
    if (!roundObj || !qid) return false;
    if (Array.isArray(roundObj.reviewQuestions)) {
      for (var i = 0; i < roundObj.reviewQuestions.length; i++) {
        var rq = roundObj.reviewQuestions[i];
        if (rq && (rq.id === qid || rq.question_id === qid)) {
          return rq.reviewSource === 'wrong-retry';
        }
      }
    }
    var resp = roundObj.responses && roundObj.responses[qid];
    if (resp && resp.snapshot && resp.snapshot.reviewSource) {
      return resp.snapshot.reviewSource === 'wrong-retry';
    }
    // 兼容精简快照或历史无 reviewSource 的记录：若上一轮有同 qid 错题则视为回炉题
    if ((Number(roundObj.round) || 1) > 1 && prevCompletedRound && prevCompletedRound.responses && prevCompletedRound.responses[qid]) {
      return isResponseWrong(prevCompletedRound.responses[qid]);
    }
    return false;
  }

  function findPreviousCompletedRound(ctx, beforeRound) {
    if (!ctx) return null;
    var hist = Array.isArray(ctx.history) ? ctx.history : [];
    var target = Number(beforeRound) || Number(ctx.round) || 1;
    for (var i = hist.length - 1; i >= 0; i--) {
      var hr = hist[i];
      if (!hr) continue;
      if ((Number(hr.round) || (i + 1)) < target && (isRoundCompleted(hr) || Object.keys(hr.responses || {}).length > 0)) {
        return hr;
      }
    }
    return null;
  }

  // 旧版正在进行的题单也在首次提交前取证。重判沿用原值，历史缺字段不补造首见。
  function captureExposure(q, existing, ctx) {
    if (existing) return existing.reviewExposure || (existing.snapshot || {}).reviewExposure || 'unknown';
    if (q.reviewSource === 'wrong-retry') return 'retry';
    if (q.reviewExposure === 'seen' || q.reviewExposure === 'unknown') return q.reviewExposure;
    var evidence = global.LearningEvidence;
    if (!evidence || !evidence.seen) return q.reviewExposure || 'unknown';
    return evidence.seen(q, null, ctx) ? 'seen' : 'unseen';
  }

  function evaluateRound(sid, kid, roundObj, fullCtx, opts) {
    opts = opts || {};
    var isUni = opts.isUnified != null ? !!opts.isUnified : isUnifiedLesson(kid);
    var resps = (roundObj && roundObj.responses) || {};
    var qids = Object.keys(resps);
    var prevDone = opts.prevRound || (fullCtx ? findPreviousCompletedRound(fullCtx, roundObj && roundObj.round) : null);

    var freshWrongIds = [];
    var retryWrongIds = [];
    var unretiredRetryWrongIds = [];
    var newlyRetiredRetryIds = [];
    var hintedCorrectIds = [];
    var routedOutItems = [];
    var ownTotal = 0;
    var freshCorrectIds = [], repeatedIds = [], unverifiedIds = [];
    var review = isUni && Number(roundObj && roundObj.round) > 1;
    var totalCount = qids.length;

    for (var i = 0; i < qids.length; i++) {
      var qid = qids[i];
      var r = resps[qid];
      if (!r) continue;
      var qObj = resolveQuestionMeta(sid, qid, roundObj, fullCtx);
      var ownerKid = qObj && qObj.reviewOwner || ((sid && kid && qObj) ? resolveOwnerKid(sid, kid, qObj) : (kid || ''));
      var isCross = !!(sid && kid && ownerKid && ownerKid !== kid);

      if (isCross) {
        if (isResponseWrong(r)) {
          routedOutItems.push({
            qid: qid,
            ownerKid: ownerKid,
            ownerTitle: lessonTitle(sid, ownerKid),
            fromLesson: kid,
            fromRound: Number(roundObj && roundObj.round) || 1
          });
        }
        continue;
      }

      ownTotal += 1;
      if (review && ((!isResponseWrong(r) && r.correct !== true) ||
          (global.ExamMethods && global.ExamMethods.held(kid, qObj)))) {
        unverifiedIds.push(qid);
        continue;
      }
      if (isResponseWrong(r)) {
        var isRetry = isRetryQuestionInRound(roundObj, qid, prevDone);
        if (isRetry) {
          retryWrongIds.push(qid);
          var failCnt = fullCtx ? getQuestionConsecutiveFailCount(sid, kid, fullCtx, qid) : 2;
          if (failCnt >= SINGLE_QUESTION_RETIRE_STREAK) {
            newlyRetiredRetryIds.push(qid);
          } else {
            unretiredRetryWrongIds.push(qid);
          }
        } else {
          freshWrongIds.push(qid);
        }
      } else if (r.correct === true && isResponseHintUsed(r)) {
        hintedCorrectIds.push(qid);
      } else if (r.correct === true) {
        var exposure = r.reviewExposure || (qObj && qObj.reviewExposure) || '';
        if (review && (isRetryQuestionInRound(roundObj, qid, prevDone) || exposure === 'seen' || exposure === 'retry')) {
          repeatedIds.push(qid);
        } else if (review && (exposure !== 'unseen' || !qObj || r.graded === false || r.selfReported || r.fallback)) {
          unverifiedIds.push(qid);
        } else {
          freshCorrectIds.push(qid);
        }
      }
    }

    var manualConceptDoubt = false;
    if (!isUni && roundObj) {
      if (opts.explicitConceptValue != null) {
        manualConceptDoubt = opts.explicitConceptValue === 'again' || opts.explicitConceptValue === 'uncertain';
      } else {
        manualConceptDoubt = !!(roundObj.conceptReview && roundObj.conceptReview.value === 'again') ||
          !!(roundObj.teaching && roundObj.teaching.selfCheck === 'uncertain');
      }
    }

    var effectiveWrongCount = freshWrongIds.length + unretiredRetryWrongIds.length;
    var hasEffectiveWrong = effectiveWrongCount > 0 || manualConceptDoubt;
    var hasAnyOwnWrong = freshWrongIds.length > 0 || retryWrongIds.length > 0 || manualConceptDoubt;
    var retryOnlyWrong = freshWrongIds.length === 0 && retryWrongIds.length > 0 && !manualConceptDoubt;
    var hintOnly = !hasAnyOwnWrong && hintedCorrectIds.length > 0;
    var isClean = ownTotal > 0 && !hasAnyOwnWrong && hintedCorrectIds.length === 0 &&
      (!review || (freshCorrectIds.length > 0 && !unverifiedIds.length));
    var verification = hasAnyOwnWrong ? 'wrong' : hintOnly ? 'assisted' :
      isClean ? 'correct' : repeatedIds.length && !unverifiedIds.length ? 'retained' : 'pending';

    return {
      isUnified: isUni,
      totalCount: totalCount,
      ownTotal: ownTotal,
      verification: verification,
      freshCorrectIds: freshCorrectIds,
      repeatedIds: repeatedIds,
      unverifiedIds: unverifiedIds,
      freshWrongIds: freshWrongIds,
      retryWrongIds: retryWrongIds,
      unretiredRetryWrongIds: unretiredRetryWrongIds,
      newlyRetiredRetryIds: newlyRetiredRetryIds,
      hintedCorrectIds: hintedCorrectIds,
      routedOutItems: routedOutItems,
      manualConceptDoubt: manualConceptDoubt,
      effectiveWrongCount: effectiveWrongCount,
      hasEffectiveWrong: hasEffectiveWrong,
      hasAnyOwnWrong: hasAnyOwnWrong,
      retryOnlyWrong: retryOnlyWrong,
      hintOnly: hintOnly,
      isClean: isClean
    };
  }

  function isCleanRoundRecord(r, sid, kid, ctx) {
    if (!r || typeof r !== 'object') return false;
    if (sid && kid) {
      var ev = evaluateRound(sid, kid, r, ctx || null);
      return ev.isClean;
    }
    if ((r.conceptReview && r.conceptReview.value === 'again') || (r.teaching && r.teaching.selfCheck === 'uncertain')) return false;
    var resps = r.responses || {}, ks = Object.keys(resps);
    if (!ks.length) return false;
    for (var i = 0; i < ks.length; i++) {
      var rv = resps[ks[i]];
      if (rv && (isResponseWrong(rv) || isResponseHintUsed(rv))) return false;
    }
    return true;
  }

  function cleanStreakForContext(c, sid, kid) {
    if (!c || !isCleanRoundRecord(c, sid, kid, c)) return 0;
    var streak = 1;
    var hist = Array.isArray(c.history) ? c.history : [];
    for (var i = hist.length - 1; i >= 0; i--) {
      if (!hist[i] || !isRoundCompleted(hist[i])) continue;
      if (isCleanRoundRecord(hist[i], sid, kid, c)) streak += 1;
      else break;
    }
    return streak;
  }

  /* 从最近轮次往前统计连续未通过本课巩固的轮数（遇干净轮或已冷却轮即截断） */
  function failStreakForContext(sid, kid, ctx, opts) {
    opts = opts || {};
    if (!ctx || typeof ctx !== 'object') return { streak: 0, priorCooldownCount: 0 };
    var includeCur = opts.includeCurrent !== false;
    var hist = Array.isArray(ctx.history) ? ctx.history : [];
    var completed = [];
    for (var i = 0; i < hist.length; i++) {
      if (hist[i] && isRoundCompleted(hist[i])) completed.push(hist[i]);
    }
    if (includeCur && (isRoundCompleted(ctx) || opts.treatCurrentAsCompleting === true)) {
      completed.push(ctx);
    }
    var streak = 0;
    var priorCooldownCount = 0;
    var hitBoundary = false;
    for (var k = completed.length - 1; k >= 0; k--) {
      var row = completed[k];
      var isCurrentTail = (k === completed.length - 1) && (row === ctx);
      // 上一轮如果已经触发过熔断冷却，本轮起算新的连续计数，但记录此前曾熔断过
      if (!isCurrentTail && row.cooldownMeta) {
        priorCooldownCount += 1;
        hitBoundary = true;
        break;
      }
      var prevRow = k > 0 ? completed[k - 1] : null;
      var ev = evaluateRound(sid, kid, row, ctx, { prevRound: prevRow });
      // 历史轮次不得被未来轮次的累计退役反推截断：凡存在本课答错（新题或回炉题）或旧课手标疑惑均延续连续未通过计数，仅干净轮/已冷却轮截断
      if (ev.freshWrongIds.length > 0 || ev.retryWrongIds.length > 0 || ev.manualConceptDoubt) {
        streak += 1;
      } else {
        break;
      }
    }
    if (!hitBoundary && completed.length > 0) {
      // 检查更早紧邻一轮是否也曾冷却（连续二次熔断判定）
      var checkIdx = completed.length - 1 - streak;
      if (checkIdx >= 0 && completed[checkIdx] && completed[checkIdx].cooldownMeta) {
        priorCooldownCount += 1;
      }
    }
    return { streak: streak, priorCooldownCount: priorCooldownCount };
  }

  /* ---------------- 间隔推算公式（向后兼容旧签名） ---------------- */
  function nextReviewInterval(round, hasWrongOrDoubt, isUnified, opts) {
    opts = opts || {};
    var r = Math.max(1, Number(round) || 1);
    if (!isUnified) {
      if (hasWrongOrDoubt || opts.hasHintedCorrect) return 1;
      return LEGACY_REVIEW_INTERVALS[Math.min(r - 1, LEGACY_REVIEW_INTERVALS.length - 1)];
    }

    // S4 连续巩固熔断冷却（连续 >=3 轮未全对 → 5 天；连续二次熔断 → 7 天）
    if (opts.circuitBreaker === true || (hasWrongOrDoubt && Number(opts.failStreak) >= CONSOLIDATE_CIRCUIT_BREAKER_STREAK)) {
      return opts.repeatCooldown ? COOLDOWN_DAYS_REPEAT : COOLDOWN_DAYS_FIRST;
    }

    // S2 仅 2B 回炉错、新实战题全对（2B 与新题解耦 → +3 天）
    if (opts.retryOnlyWrong === true) {
      return 3;
    }

    // S3 本课新实战题有错（未熔断）：第 1 轮 +1 天，连续第 2 轮退避 +2 天
    if (hasWrongOrDoubt) {
      return Number(opts.failStreak) >= 2 ? 2 : 1;
    }

    // S1 仅看提示答对（零答错）：R1 首学 +1 天，R2+ 退避 +2 天（上轮干净全对则 +3 天）
    if (opts.hasHintedCorrect) {
      if (r <= 1) return 1;
      return Number(opts.prevCleanStreak) >= 1 ? 3 : 2;
    }

    // S0 干净全对：沿用 [2, 5, 12, 25, 45] + cleanStreak 保护
    var table = UNIFIED_REVIEW_INTERVALS;
    if (typeof opts.cleanStreak === 'number' && opts.cleanStreak >= 1 && r >= 3 && opts.cleanStreak < r) {
      r = Math.min(r, opts.cleanStreak + 1);
    }
    return table[Math.min(r - 1, table.length - 1)];
  }

  function computeNextSchedule(sid, kid, ctx, opts) {
    opts = opts || {};
    var isUni = opts.isUnified != null ? !!opts.isUnified : isUnifiedLesson(kid);
    var round = Math.max(1, Number(ctx && ctx.round) || 1);
    var baseDay = opts.baseDay || defaultDayKey(0);
    var nowIso = opts.now || new Date().toISOString();
    var ev = evaluateRound(sid, kid, ctx, ctx, {
      isUnified: isUni,
      explicitConceptValue: opts.explicitConceptValue
    });

    var failInfo = isUni
      ? failStreakForContext(sid, kid, ctx, { includeCurrent: true, treatCurrentAsCompleting: true })
      : { streak: ev.hasEffectiveWrong ? 1 : 0, priorCooldownCount: 0 };

    // 计算上一已完成轮次的 cleanStreak（用于 S1 R2+ 仅提示答对判定是否给 +3 天）
    var prevCleanStreak = 0;
    if (ctx && Array.isArray(ctx.history) && ctx.history.length) {
      for (var hi = ctx.history.length - 1; hi >= 0; hi--) {
        var hrow = ctx.history[hi];
        if (!hrow || !isRoundCompleted(hrow)) continue;
        if (isCleanRoundRecord(hrow, sid, kid, ctx)) prevCleanStreak += 1;
        else break;
      }
    }

    var triggerCooldown = !!(isUni && ev.hasEffectiveWrong && !ev.retryOnlyWrong && failInfo.streak >= CONSOLIDATE_CIRCUIT_BREAKER_STREAK);
    var repeatCooldown = triggerCooldown && failInfo.priorCooldownCount >= 1;
    var cleanStreak = ev.isClean ? cleanStreakForContext(ctx, sid, kid) : 0;

    var days = nextReviewInterval(round, ev.hasEffectiveWrong, isUni, {
      hasHintedCorrect: ev.hintOnly,
      cleanStreak: cleanStreak,
      prevCleanStreak: prevCleanStreak,
      failStreak: failInfo.streak,
      retryOnlyWrong: isUni && ev.retryOnlyWrong,
      circuitBreaker: triggerCooldown,
      repeatCooldown: repeatCooldown
    });

    // 只验到别课、旧题或不确定样本时不按轮次升级，也不计作本课失利。
    if (isUni && round > 1 && !ev.isClean && !ev.hasAnyOwnWrong && !ev.hintOnly) {
      days = ev.verification === 'retained' ? 5 : 2;
    }
    if (isUni && ev.retryOnlyWrong && (!ev.freshCorrectIds.length || ev.hintedCorrectIds.length)) days = 2;
    if (isUni && !triggerCooldown && getIncomingWrongs(sid, kid, ctx).length) days = Math.min(days, 2);
    var cooldownMeta = triggerCooldown ? {
      reason: 'consolidate-circuit-breaker',
      failStreak: failInfo.streak,
      days: days,
      cooledAt: nowIso,
      retiredQids: ev.newlyRetiredRetryIds.slice()
    } : null;

    var dueDate = addDaysIso(baseDay, days);
    var shouldMarkDoubt = isUni
      ? (ev.hasEffectiveWrong && !triggerCooldown)
      : ev.hasEffectiveWrong;
    var autoConceptValue = sid === 'english'
      ? (shouldMarkDoubt ? 'uncertain' : 'understood')
      : (shouldMarkDoubt ? 'again' : 'understood');

    return {
      days: days,
      dueDate: dueDate,
      evaluation: ev,
      failStreak: failInfo.streak,
      cleanStreak: cleanStreak,
      triggerCooldown: triggerCooldown,
      cooldownMeta: cooldownMeta,
      autoConceptValue: autoConceptValue,
      shouldResolveReviews: !!(isUni && round > 1 && ev.isClean)
    };
  }

  /* ---------------- 跨考点错题三态接盘与撤销（模块 2 核心） ---------------- */
  function pendingStoreMap(createIfMissing) {
    var s = global.Store && typeof global.Store.get === 'function' ? global.Store.get() : null;
    if (!s || !s.studyFlow) return null;
    if (!s.studyFlow.pendingIncomingWrongs || typeof s.studyFlow.pendingIncomingWrongs !== 'object' || Array.isArray(s.studyFlow.pendingIncomingWrongs)) {
      if (!createIfMissing) return null;
      s.studyFlow.pendingIncomingWrongs = {};
    }
    return s.studyFlow.pendingIncomingWrongs;
  }

  function getTargetContextRaw(sid, targetKid) {
    var s = global.Store && typeof global.Store.get === 'function' ? global.Store.get() : null;
    if (!s || !sid || !targetKid) return null;
    if (sid === 'english') {
      return (s.contentLearning && s.contentLearning.contexts && s.contentLearning.contexts['K:' + targetKid]) || null;
    }
    return (s.subjectLearning && s.subjectLearning[sid] && s.subjectLearning[sid].contexts && s.subjectLearning[sid].contexts[targetKid]) || null;
  }

  function targetHasStartedWork(c) {
    if (!c || typeof c !== 'object' || c.referenceOnly === true) return false;
    if (isRoundCompleted(c)) return true;
    if (Array.isArray(c.history) && c.history.length > 0) return true;
    return !!(c.readDone || c.conceptReview || Object.keys(c.responses || {}).length > 0 || (c.teaching && (c.teaching.selfCheckedAt || c.teaching.updatedAt)));
  }

  function slimIncomingSnapshot(q) {
    if (!q || typeof q !== 'object') return null;
    var out = clonePlain(q);
    if (!out) return null;
    out.reviewSource = 'wrong-retry';
    return out;
  }

  function routeCrossLessonWrong(sid, fromKid, q, fromRound, opts) {
    opts = opts || {};
    var qid = q && (q.id || q.question_id);
    if (!sid || !fromKid || !qid) return { routed: false, ownerKid: fromKid || '' };
    var ownerKid = resolveOwnerKid(sid, fromKid, q);
    if (!ownerKid || ownerKid === fromKid) return { routed: false, ownerKid: fromKid };

    var now = opts.now || new Date().toISOString();
    var today = opts.today || defaultDayKey(0);
    var entry = {
      qid: qid,
      fromLesson: fromKid,
      fromRound: Number(fromRound) || 1,
      at: now,
      snapshot: slimIncomingSnapshot(q)
    };

    var targetCtx = getTargetContextRaw(sid, ownerKid);
    var targetState = 'unlearned';
    if (targetCtx && targetHasStartedWork(targetCtx)) {
      targetState = isRoundCompleted(targetCtx) ? 'completed' : 'in_progress';
    }

    if (targetState === 'unlearned') {
      // 状态 ③：从未学过 B 课 → 存入 studyFlow.pendingIncomingWrongs，绝不创建 context 污染 progress 或伪造 dueDate
      var pmap = pendingStoreMap(true);
      if (pmap) {
        var pkey = sid + ':' + ownerKid;
        var list = Array.isArray(pmap[pkey]) ? pmap[pkey] : (pmap[pkey] = []);
        var exists = list.some(function (it) { return it && it.qid === qid; });
        if (!exists) list.push(entry);
      }
    } else {
      // 状态 ①（已结课）或状态 ②（进行中未结课）：写入目标上下文 incomingWrongs[]，严禁篡改进行中 reviewQuestions
      if (!Array.isArray(targetCtx.incomingWrongs)) targetCtx.incomingWrongs = [];
      var already = targetCtx.incomingWrongs.some(function (it) { return it && it.qid === qid; });
      if (!already) targetCtx.incomingWrongs.push(entry);

      if (targetState === 'completed' && !targetCtx.cooldownMeta && targetCtx.dueDate && targetCtx.dueDate > today) {
        var targetDue = addDaysIso(today, 1);
        var curRoundNum = Number(targetCtx.round) || 1;
        var existingRestore = (targetCtx.routedDueRestore && typeof targetCtx.routedDueRestore === 'object' && targetCtx.routedDueRestore.round === curRoundNum)
          ? targetCtx.routedDueRestore
          : null;
        if (targetDue < targetCtx.dueDate || (existingRestore && targetDue <= targetCtx.dueDate)) {
          if (!existingRestore) {
            targetCtx.routedDueRestore = {
              prevDueDate: targetCtx.dueDate,
              appliedDueDate: targetDue,
              round: curRoundNum,
              pulledByQids: []
            };
          }
          if (!Array.isArray(targetCtx.routedDueRestore.pulledByQids)) {
            targetCtx.routedDueRestore.pulledByQids = [];
          }
          if (targetCtx.routedDueRestore.pulledByQids.indexOf(qid) < 0) {
            targetCtx.routedDueRestore.pulledByQids.push(qid);
          }
          if (targetDue < targetCtx.dueDate) {
            targetCtx.dueDate = targetDue;
            targetCtx.routedDueRestore.appliedDueDate = targetDue;
          }
        }
      }
    }

    // reviews[] 记到目标主考点 B 课名下，不污染 A 课
    var s = global.Store && typeof global.Store.get === 'function' ? global.Store.get() : null;
    if (s && Array.isArray(s.reviews)) {
      var revDue = targetState === 'completed' && targetCtx && targetCtx.dueDate ? targetCtx.dueDate : '';
      var hasRev = s.reviews.some(function (rev) {
        return rev && rev.subject === sid && rev.knowledgeId === ownerKid &&
          rev.triggerQuestionId === qid && rev.status === 'pending';
      });
      if (!hasRev) {
        s.reviews.push({
          knowledgeId: ownerKid,
          subject: sid,
          status: 'pending',
          triggerQuestionId: qid,
          scheduledFor: revDue,
          retestQuestionId: null,
          completedAt: null,
          mode: 'cross-routed',
          fromLesson: fromKid,
          deferUntilLearned: targetState === 'unlearned'
        });
      }
    }

    return {
      routed: true,
      ownerKid: ownerKid,
      ownerTitle: lessonTitle(sid, ownerKid),
      targetState: targetState
    };
  }

  function revokeCrossLessonWrong(sid, fromKid, q, opts) {
    opts = opts || {};
    var qid = typeof q === 'string' ? q : (q && (q.id || q.question_id));
    if (!sid || !fromKid || !qid) return { revoked: false };
    var qObj = typeof q === 'object' ? q : lookupQuestionById(sid, qid);
    var ownerKid = resolveOwnerKid(sid, fromKid, qObj);
    if (!ownerKid || ownerKid === fromKid) return { revoked: false };

    var removed = false;
    var pmap = pendingStoreMap(false);
    var pkey = sid + ':' + ownerKid;
    if (pmap && Array.isArray(pmap[pkey])) {
      var beforeLen = pmap[pkey].length;
      pmap[pkey] = pmap[pkey].filter(function (it) { return !(it && it.qid === qid); });
      if (pmap[pkey].length !== beforeLen) removed = true;
      if (!pmap[pkey].length) delete pmap[pkey];
    }

    var targetCtx = getTargetContextRaw(sid, ownerKid);
    if (targetCtx) {
      if (Array.isArray(targetCtx.incomingWrongs)) {
        var oldLen = targetCtx.incomingWrongs.length;
        targetCtx.incomingWrongs = targetCtx.incomingWrongs.filter(function (it) { return !(it && it.qid === qid); });
        if (targetCtx.incomingWrongs.length !== oldLen) removed = true;
      }
      var rest = targetCtx.routedDueRestore;
      if (rest && Array.isArray(rest.pulledByQids)) {
        var idx = rest.pulledByQids.indexOf(qid);
        if (idx >= 0) rest.pulledByQids.splice(idx, 1);
        // 仅当全部拉近项清空，且 B 课未开启新轮且 dueDate 未被他处改写时才还原 prevDueDate
        if (rest.pulledByQids.length === 0) {
          if (Number(targetCtx.round || 1) === Number(rest.round || 1) &&
              targetCtx.dueDate === rest.appliedDueDate &&
              rest.prevDueDate) {
            targetCtx.dueDate = rest.prevDueDate;
          }
          delete targetCtx.routedDueRestore;
        }
      }
    }

    var s = global.Store && typeof global.Store.get === 'function' ? global.Store.get() : null;
    if (s && Array.isArray(s.reviews)) {
      var now = opts.now || new Date().toISOString();
      s.reviews.forEach(function (rev) {
        if (rev && rev.subject === sid && rev.knowledgeId === ownerKid &&
            rev.triggerQuestionId === qid && rev.status === 'pending' && rev.mode === 'cross-routed') {
          rev.status = 'completed';
          rev.completedAt = now;
          rev.closeReason = 'regraded-correct';
        }
      });
    }

    return { revoked: removed, ownerKid: ownerKid };
  }

  function getIncomingWrongs(sid, kid, ctx) {
    var out = [];
    var seen = Object.create(null);
    function pushList(list) {
      if (!Array.isArray(list)) return;
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        if (!it || !it.qid || seen[it.qid]) continue;
        seen[it.qid] = true;
        out.push(it);
      }
    }
    if (ctx) {
      pushList(ctx.incomingWrongs);
      if (!ctx.incomingReconciled && Array.isArray(ctx.history) && ctx.history.length) {
        var lastHist = ctx.history[ctx.history.length - 1];
        if (lastHist && Array.isArray(lastHist.incomingWrongs)) pushList(lastHist.incomingWrongs);
      }
    }
    var pmap = pendingStoreMap(false);
    if (pmap && sid && kid) {
      pushList(pmap[sid + ':' + kid]);
    }
    return out;
  }

  function consumeIncomingWrongs(sid, kid, nextCtx) {
    var items = getIncomingWrongs(sid, kid, nextCtx);
    if (!nextCtx || nextCtx.incomingReconciled) return items;
    // 只把真正入选的项目从待安排移到已分配。冷却和容量溢出留在新上下文。
    var assigned = [], later = [];
    items.forEach(function (it) {
      var q = (nextCtx.reviewQuestions || []).find(function (x) {
        return x && x.reviewSource === 'wrong-retry' && (x.id === it.qid || x.replacedRetryFrom === it.qid);
      });
      if (q) assigned.push(Object.assign({}, it, { assignedQid: q.id }));
      else later.push(it);
    });
    nextCtx.assignedIncomingWrongs = assigned;
    nextCtx.incomingWrongs = later;
    nextCtx.incomingReconciled = true;
    delete nextCtx.routedDueRestore;
    var pmap = pendingStoreMap(false);
    if (pmap && sid && kid && Object.prototype.hasOwnProperty.call(pmap, sid + ':' + kid)) {
      delete pmap[sid + ':' + kid];
    }
    return items;
  }

  /* ---------------- 四态轮次画像（供模块 3 review_selector.js 与 UI 消费） ---------------- */
  function getReviewRoundProfile(sid, kid, ctx) {
    var round = Math.max(2, Number(ctx && ctx.round) || 2);
    var prev = null;
    if (ctx && Array.isArray(ctx.history)) {
      for (var i = ctx.history.length - 1; i >= 0; i--) {
        var hr = ctx.history[i];
        if (hr && (isRoundCompleted(hr) || Object.keys(hr.responses || {}).length > 0)) {
          prev = hr;
          break;
        }
      }
    }
    if (!prev && ctx && isRoundCompleted(ctx)) prev = ctx;

    // 1) 上一轮触发熔断冷却 → 本轮清爽重启（0 道 2B 回炉 + 硬锁 core）
    if (prev && prev.cooldownMeta) {
      return {
        mode: 'cooldown-reset',
        incomingOnly: false,
        allowRetry: false,
        lockCore: true,
        hideHints: false,
        cooldownMeta: prev.cooldownMeta
      };
    }

    var incoming = getIncomingWrongs(sid, kid, ctx);
    var prevEval = prev ? evaluateRound(sid, kid, prev, ctx) : null;

    // 2) 本课上轮有有效错题 → 巩固轮（2B + 硬锁 core）
    if (prevEval && (prevEval.hasEffectiveWrong || (prevEval.retryOnlyWrong && prevEval.unretiredRetryWrongIds.length > 0))) {
      return {
        mode: 'consolidate',
        incomingOnly: false,
        allowRetry: true,
        lockCore: true,
        hideHints: false
      };
    }

    // 3) 本课原本稳固但收到他课转入跨考点错题 → 归入 consolidate（incomingOnly: true，2B 放转入题 + 硬锁 core）
    if (incoming.length > 0 || (ctx && (ctx.assignedIncomingWrongs || []).length)) {
      return {
        mode: 'consolidate',
        incomingOnly: true,
        allowRetry: true,
        lockCore: true,
        hideHints: false
      };
    }

    // 4) 上轮零答错但借助提示 → 独立核验轮（0 道 2B + 硬锁 core，保留柔和提示不硬删）
    if (prevEval && (prevEval.hintOnly || prevEval.verification === 'pending' || prevEval.verification === 'retained')) {
      return {
        mode: 'hint-verify',
        incomingOnly: false,
        allowRetry: false,
        lockCore: true,
        hideHints: false
      };
    }

    // 5) 上轮干净全对且无转入错题 → 稳固轮（全开放）
    return {
      mode: 'steady',
      incomingOnly: false,
      allowRetry: false,
      lockCore: false,
      hideHints: round >= 3
    };
  }

  /* ---------------- 排程诊断与复习时长校准（供 StudyFlow / NavigationUI 消费） ---------------- */
  function summarizeRoundForSchedule(sid, kid, ctx) {
    if (!ctx || typeof ctx !== 'object') {
      return {
        hasWrong: false,
        wrongCount: 0,
        incomingWrongCount: 0,
        failStreak: 0,
        circuitBroken: false,
        hasHintOnly: false,
        reviewKind: 'light',
        cooldownMeta: null
      };
    }
    var isUni = isUnifiedLesson(kid);
    var incoming = (sid && kid) ? getIncomingWrongs(sid, kid, ctx) : [];
    var incomingCnt = incoming.length;

    // 兼容仅传单参 ctx 的历史调用（无 sid/kid）
    if (!sid || !kid) {
      var legacyWrong = 0;
      Object.keys(ctx.responses || {}).forEach(function (qid) {
        if (isResponseWrong(ctx.responses[qid])) legacyWrong += 1;
      });
      var legacyDoubt = !!(ctx.conceptReview && ctx.conceptReview.value === 'again') ||
        !!(ctx.teaching && ctx.teaching.selfCheck === 'uncertain') ||
        legacyWrong > 0;
      return {
        hasWrong: legacyDoubt,
        wrongCount: legacyWrong,
        incomingWrongCount: 0,
        failStreak: legacyDoubt ? 1 : 0,
        circuitBroken: !!ctx.cooldownMeta,
        hasHintOnly: false,
        reviewKind: ctx.cooldownMeta ? 'cooldown' : (legacyDoubt ? 'consolidate' : 'light'),
        cooldownMeta: ctx.cooldownMeta || null
      };
    }

    if (ctx.cooldownMeta) {
      return {
        hasWrong: false,
        wrongCount: 0,
        incomingWrongCount: incomingCnt,
        failStreak: 0,
        circuitBroken: true,
        hasHintOnly: false,
        reviewKind: isUni ? 'cooldown' : 'legacy',
        cooldownMeta: ctx.cooldownMeta
      };
    }

    var ev = evaluateRound(sid, kid, ctx, ctx, { isUnified: isUni });
    var failInfo = failStreakForContext(sid, kid, ctx, { includeCurrent: true });
    var totalWrong = ev.effectiveWrongCount + incomingCnt;
    var needConsolidate = isUni && (ev.hasEffectiveWrong || incomingCnt > 0);
    return {
      hasWrong: needConsolidate || (!isUni && ev.hasEffectiveWrong),
      wrongCount: totalWrong,
      incomingWrongCount: incomingCnt,
      failStreak: needConsolidate ? Math.max(1, failInfo.streak) : 0,
      circuitBroken: false,
      hasHintOnly: ev.hintOnly,
      reviewKind: !isUni ? 'legacy' : (needConsolidate ? 'consolidate' : 'light'),
      cooldownMeta: null
    };
  }

  function estimateReviewMinutes(sid, kid, ctx, diag) {
    var isHardStem = (sid === 'math' || sid === 'physics');
    var info = diag || summarizeRoundForSchedule(sid, kid, ctx);
    var isUni = isUnifiedLesson(kid);
    if (!isUni) return sid === 'english' ? 10 : 8;

    // 若复习轮已开启且已有具体题单，按题型精确估算
    if (ctx && !isRoundCompleted(ctx) && Array.isArray(ctx.reviewQuestions) && ctx.reviewQuestions.length) {
      var sum = info.reviewKind === 'consolidate' ? 3 : 1;
      for (var i = 0; i < ctx.reviewQuestions.length; i++) {
        var q = ctx.reviewQuestions[i];
        if (!q) continue;
        var t = String(q.type || '').toLowerCase();
        if (t === 'mcq' || (Array.isArray(q.options) && q.options.length)) {
          sum += isHardStem ? 2.5 : 1.5;
        } else if (t === 'fill' || t === 'number') {
          sum += isHardStem ? 3 : 2;
        } else {
          var isPartial = false;
          if (q.reviewSource === 'wrong-retry' && global.Subjects && typeof global.Subjects.getPartialRetryPlan === 'function') {
            try {
              var plan = global.Subjects.getPartialRetryPlan(sid, kid, ctx, q);
              isPartial = !!(plan && plan.eligible);
            } catch (_) {}
          }
          sum += isPartial ? 2.5 : 4.5;
        }
      }
      return Math.max(5, Math.min(20, Math.round(sum)));
    }

    // 预算排程期轻量估算
    if (info.reviewKind === 'consolidate') {
      var wc = Math.max(1, Math.min(4, Number(info.wrongCount) || 1));
      var perWrong = isHardStem ? 3 : 2;
      return Math.max(6, Math.min(18, 6 + wc * perWrong));
    }
    return isHardStem ? 8 : 6;
  }

  /* ---------------- 存量积压幂等平滑迁移（零改写历史作答/轮次） ---------------- */
  function reconcileBacklog(stateObj, opts) {
    opts = opts || {};
    var s = stateObj || (global.Store && typeof global.Store.get === 'function' ? global.Store.get() : null);
    if (!s || typeof s !== 'object') return { ok: true, migrated: 0, skipped: true };
    s.studyFlow = s.studyFlow || { days: {}, preferences: {} };
    if (!opts.force && Number(s.studyFlow.reviewPolicyVersion || 0) >= REVIEW_POLICY_VERSION) {
      return { ok: true, migrated: 0, already: true };
    }
    var today = opts.today || defaultDayKey(0);
    var tomorrow = addDaysIso(today, 1);
    var now = opts.now || new Date().toISOString();
    var candidates = [];

    // 收集英语死循环课
    var enCtxs = (s.contentLearning && s.contentLearning.contexts) || {};
    Object.keys(enCtxs).forEach(function (key) {
      if (key.indexOf('K:') !== 0) return;
      var kid = key.slice(2);
      var c = enCtxs[key];
      if (!c || !isUnifiedLesson(kid) || !isRoundCompleted(c) || !c.dueDate || c.dueDate > tomorrow || c.cooldownMeta) return;
      var fInfo = failStreakForContext('english', kid, c, { includeCurrent: true });
      if (fInfo.streak >= CONSOLIDATE_CIRCUIT_BREAKER_STREAK) {
        candidates.push({ subject: 'english', kid: kid, ctx: c, failStreak: fInfo.streak });
      }
    });

    // 收集五科死循环课
    var sci = s.subjectLearning || {};
    ['math', 'physics', 'chemistry', 'biology', 'chinese'].forEach(function (sid) {
      var ctxs = (sci[sid] && sci[sid].contexts) || {};
      Object.keys(ctxs).forEach(function (kid) {
        var c = ctxs[kid];
        if (!c || c.referenceOnly === true || !isUnifiedLesson(kid) || !isRoundCompleted(c) || !c.dueDate || c.dueDate > tomorrow || c.cooldownMeta) return;
        var fInfo = failStreakForContext(sid, kid, c, { includeCurrent: true });
        if (fInfo.streak >= CONSOLIDATE_CIRCUIT_BREAKER_STREAK) {
          candidates.push({ subject: sid, kid: kid, ctx: c, failStreak: fInfo.streak });
        }
      });
    });

    // 按学科与课号稳定排序后错峰至 +3 / +4 / +5 天（防同日撞车）
    candidates.sort(function (a, b) {
      return String(a.subject).localeCompare(String(b.subject)) || String(a.kid).localeCompare(String(b.kid));
    });
    var stagger = [3, 4, 5];
    var touched = [];
    for (var i = 0; i < candidates.length; i++) {
      var item = candidates[i];
      var offset = stagger[i % stagger.length];
      var newDue = addDaysIso(today, offset);
      item.ctx.cooldownMeta = {
        reason: 'migrated-circuit-breaker',
        failStreak: item.failStreak,
        days: offset,
        cooledAt: now,
        previousDueDate: item.ctx.dueDate
      };
      item.ctx.dueDate = newDue;
      touched.push({ subject: item.subject, kid: item.kid, failStreak: item.failStreak, newDue: newDue });
    }
    s.studyFlow.reviewPolicyVersion = REVIEW_POLICY_VERSION;
    return { ok: true, migrated: touched.length, items: touched };
  }

  /* ---------------- 供 UI 层消费的纯数据投影（零 DOM，与 TransitionScenes 签名对齐） ---------------- */
  function buildCrossLessonNoticeInfo(sid, currentKid, q, resp) {
    if (!sid || !currentKid || !q || !resp || !isResponseWrong(resp)) return null;
    var ownerKid = resolveOwnerKid(sid, currentKid, q);
    if (!ownerKid || ownerKid === currentKid) return null;
    return {
      targetSubject: sid,
      targetKid: ownerKid,
      targetTitle: lessonTitle(sid, ownerKid),
      targetLearned: isLessonLearned(sid, ownerKid)
    };
  }

  function buildCompletionPolicyMeta(sid, kid, roundRow, fullCtx) {
    var ev = evaluateRound(sid, kid, roundRow, fullCtx || roundRow);
    var byTarget = Object.create(null);
    var routedOut = [];
    for (var i = 0; i < ev.routedOutItems.length; i++) {
      var it = ev.routedOutItems[i];
      if (!it || !it.ownerKid) continue;
      var slot = byTarget[it.ownerKid];
      if (!slot) {
        slot = {
          subject: sid,
          kid: it.ownerKid,
          title: it.ownerTitle || lessonTitle(sid, it.ownerKid),
          count: 0,
          learned: isLessonLearned(sid, it.ownerKid)
        };
        byTarget[it.ownerKid] = slot;
        routedOut.push(slot);
      }
      slot.count += 1;
    }
    var cm = roundRow && roundRow.cooldownMeta;
    var cooldownNotice = (cm && typeof cm === 'object') ? {
      days: Number(cm.days) || COOLDOWN_DAYS_FIRST,
      failStreak: Number(cm.failStreak) || CONSOLIDATE_CIRCUIT_BREAKER_STREAK,
      text: '本课已连续巩固 ' + (Number(cm.failStreak) || CONSOLIDATE_CIRCUIT_BREAKER_STREAK) + ' 轮，先进入 ' + (Number(cm.days) || COOLDOWN_DAYS_FIRST) + ' 天冷却期；到期后清空旧错题包袱，用核心题清爽复核。'
    } : null;
    return {
      evaluation: ev,
      effectiveWrongCount: ev.effectiveWrongCount,
      hasEffectiveWrong: ev.hasEffectiveWrong,
      routedOut: routedOut,
      cooldownNotice: cooldownNotice
    };
  }

  var ReviewPolicy = {
    VERSION: REVIEW_POLICY_VERSION,
    UNIFIED_REVIEW_INTERVALS: UNIFIED_REVIEW_INTERVALS,
    LEGACY_REVIEW_INTERVALS: LEGACY_REVIEW_INTERVALS,
    CONSOLIDATE_CIRCUIT_BREAKER_STREAK: CONSOLIDATE_CIRCUIT_BREAKER_STREAK,
    SINGLE_QUESTION_RETIRE_STREAK: SINGLE_QUESTION_RETIRE_STREAK,
    COOLDOWN_DAYS_FIRST: COOLDOWN_DAYS_FIRST,
    COOLDOWN_DAYS_REPEAT: COOLDOWN_DAYS_REPEAT,
    daysBetweenIso: daysBetweenIso,
    isResponseWrong: isResponseWrong,
    isResponseHintUsed: isResponseHintUsed,
    captureExposure: captureExposure,
    isRoundCompleted: isRoundCompleted,
    resolveQuestionMeta: resolveQuestionMeta,
    resolveOwnerKid: resolveOwnerKid,
    resolveQuestionOwner: resolveQuestionOwner,
    isCrossLessonQuestion: isCrossLessonQuestion,
    resolveAttemptKnowledgeId: resolveAttemptKnowledgeId,
    lessonTitle: lessonTitle,
    getQuestionConsecutiveFailCount: getQuestionConsecutiveFailCount,
    getRetiredRetryQids: getRetiredRetryQids,
    isRetiredQuestion: isRetiredQuestion,
    evaluateRound: evaluateRound,
    isCleanRoundRecord: isCleanRoundRecord,
    cleanStreakForContext: cleanStreakForContext,
    failStreakForContext: failStreakForContext,
    nextReviewInterval: nextReviewInterval,
    computeNextSchedule: computeNextSchedule,
    routeCrossLessonWrong: routeCrossLessonWrong,
    revokeCrossLessonWrong: revokeCrossLessonWrong,
    getIncomingWrongs: getIncomingWrongs,
    consumeIncomingWrongs: consumeIncomingWrongs,
    getReviewRoundProfile: getReviewRoundProfile,
    summarizeRoundForSchedule: summarizeRoundForSchedule,
    estimateReviewMinutes: estimateReviewMinutes,
    reconcileBacklog: reconcileBacklog,
    buildCrossLessonNoticeInfo: buildCrossLessonNoticeInfo,
    buildCompletionPolicyMeta: buildCompletionPolicyMeta
  };

  global.ReviewPolicy = ReviewPolicy;
  if (typeof module !== 'undefined' && module.exports) { module.exports = ReviewPolicy; }
})(typeof window !== 'undefined' ? window : this);
