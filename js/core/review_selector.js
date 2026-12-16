/* Review question selection, unlock gating, difficulty tiering and round sanitization.
 * Pure ES5 IIFE core module (zero DOM or view-layer dependency).
 * Loaded after js/core/subjects.js and before js/core/qbank5.js.
 */
(function (global) {
  'use strict';

  var _deps = {};

  function clonePlain(value) {
    try { return JSON.parse(JSON.stringify(value)); } catch (_) { return null; }
  }

  function asArray(v) {
    return Array.isArray(v) ? v : (v == null || v === '' ? [] : [v]);
  }

  function uniqueStrings(list) {
    var out = [], seen = Object.create(null);
    asArray(list).forEach(function (v) {
      var s = v == null ? '' : String(v).trim();
      if (!s || seen[s]) return;
      seen[s] = true;
      out.push(s);
    });
    return out;
  }

  function getSubjects() {
    return _deps.Subjects || global.Subjects || null;
  }

  function unifiedData() {
    var u = global.UNIFIED_LESSONS;
    return u && typeof u === 'object' ? u : null;
  }

  function unifiedCurriculum(sid) {
    var u = unifiedData(), c = u && u.curriculum;
    return c && c[sid] && typeof c[sid] === 'object' ? c[sid] : null;
  }

  function unifiedLesson(id) {
    var u = unifiedData(), ls = u && u.lessons;
    return ls && ls[id] && typeof ls[id] === 'object' ? ls[id] : null;
  }

  function getCurriculumOrder(sid) {
    if (typeof _deps.curriculumOrder === 'function') return _deps.curriculumOrder(sid);
    var S = getSubjects();
    if (S && typeof S.curriculumOrder === 'function') return S.curriculumOrder(sid);
    var cur = unifiedCurriculum(sid);
    if (cur && Array.isArray(cur.order)) return cur.order.slice();
    return [];
  }

  function getLearnedSet(sid) {
    if (typeof _deps.learnedKnowledgeSet === 'function') return _deps.learnedKnowledgeSet(sid);
    var S = getSubjects();
    if (S && typeof S.learnedKnowledgeSet === 'function') return S.learnedKnowledgeSet(sid);
    return {};
  }

  function getMergedInto(sid, id) {
    if (typeof _deps.mergedInto === 'function') return _deps.mergedInto(sid, id) || [];
    var cur = unifiedCurriculum(sid);
    var m = cur && cur.merged_into;
    return (m && id && Array.isArray(m[id])) ? m[id].slice() : [];
  }

  function getSkippedInfo(sid, id) {
    if (typeof _deps.skippedInfo === 'function') return _deps.skippedInfo(sid, id);
    var cur = unifiedCurriculum(sid);
    var sk = cur && cur.skipped;
    return (sk && id && Object.prototype.hasOwnProperty.call(sk, id)) ? sk[id] : null;
  }

  function getProjectNewQuestion(raw) {
    if (typeof _deps.projectNewQuestion === 'function') return _deps.projectNewQuestion(raw);
    var S = getSubjects();
    if (S && typeof S.projectNewQuestion === 'function') return S.projectNewQuestion(raw);
    return raw ? clonePlain(raw) : null;
  }

  function getNewQuestionById(qid) {
    if (typeof _deps.newQuestionById === 'function') return _deps.newQuestionById(qid);
    var S = getSubjects();
    if (S && typeof S.newQuestionById === 'function') return S.newQuestionById(qid);
    return null;
  }

  function getRetestForLesson(sid, kid) {
    if (typeof _deps.retestQuestionsForLesson === 'function') return _deps.retestQuestionsForLesson(sid, kid);
    var S = getSubjects();
    if (S && typeof S.retestQuestionsForLesson === 'function') return S.retestQuestionsForLesson(sid, kid);
    return [];
  }

  function getRequiredForLesson(sid, kid) {
    if (typeof _deps.requiredQuestionsForLesson === 'function') return _deps.requiredQuestionsForLesson(sid, kid);
    var S = getSubjects();
    if (S && typeof S.requiredQuestionsForLesson === 'function') return S.requiredQuestionsForLesson(sid, kid);
    return [];
  }

  function getRoutedForUnlock(sid, kid) {
    if (typeof _deps.routedQuestionsForUnlock === 'function') return _deps.routedQuestionsForUnlock(sid, kid);
    var S = getSubjects();
    if (S && typeof S.routedQuestionsForUnlock === 'function') return S.routedQuestionsForUnlock(sid, kid);
    return [];
  }

  function getRoutedBySubject(sid) {
    if (typeof _deps.routedQuestionsBySubject === 'function') return _deps.routedQuestionsBySubject(sid);
    var S = getSubjects();
    if (S && typeof S.routedQuestionsBySubject === 'function') return S.routedQuestionsBySubject(sid);
    return [];
  }

  function getDataset(sid) {
    if (_deps.datasets && _deps.datasets[sid]) return _deps.datasets[sid];
    var S = getSubjects();
    if (S && typeof S.data === 'function') return S.data(sid);
    return null;
  }

  function questionKnowledgeIds(q, fallbackKid) {
    if (typeof _deps.questionKnowledgeIds === 'function') return _deps.questionKnowledgeIds(q, fallbackKid);
    if (!q || typeof q !== 'object') return fallbackKid ? [fallbackKid] : [];
    var raw = [];
    if (Array.isArray(q.tested_knowledge_ids) && q.tested_knowledge_ids.length) {
      raw = q.tested_knowledge_ids;
    } else if (Array.isArray(q.knowledge_ids) && q.knowledge_ids.length) {
      raw = q.knowledge_ids;
    } else {
      if (q.knowledge_id) raw.push(q.knowledge_id);
      if (Array.isArray(q.secondary_ids)) raw = raw.concat(q.secondary_ids);
      if (Array.isArray(q.secondary_knowledge_ids)) raw = raw.concat(q.secondary_knowledge_ids);
    }
    if (!raw.length && fallbackKid) raw = [fallbackKid];
    return uniqueStrings(raw);
  }

  function buildPosMap(sid) {
    var order = getCurriculumOrder(sid);
    var map = Object.create(null);
    for (var i = 0; i < order.length; i++) map[order[i]] = i;
    return map;
  }

  function expandAllowedWithMerged(sid, allowed) {
    var keys = Object.keys(allowed);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (!allowed[k]) continue;
      var merged = getMergedInto(sid, k);
      for (var j = 0; j < merged.length; j++) {
        var entry = merged[j];
        var mid = typeof entry === 'string' ? entry : (entry && entry.id);
        if (mid) allowed[mid] = true;
      }
      var sk = getSkippedInfo(sid, k);
      if (sk && sk.into) allowed[sk.into] = true;
    }
    return allowed;
  }

  function questionTier(q) {
    if (!q || typeof q !== 'object') return 'core';
    var t = String(q.tier || '').trim().toLowerCase();
    if (t === 'extension') return 'extension';
    if (t === 'core') return 'core';
    var diff = String(q.difficulty || '').trim().toLowerCase();
    if (diff === 'hard') return 'extension';
    return 'core';
  }

  function isCoreQuestion(q) {
    return questionTier(q) === 'core';
  }

  function questionUnlockInfo(sid, q, opts) {
    opts = opts || {};
    var tested = questionKnowledgeIds(q, opts.fallbackKid || '');
    var unlockKid = (q && q.unlock_kid) || '';
    var unlockOrder = (q && typeof q.unlock_order === 'number' && q.unlock_order >= 0) ? q.unlock_order : -1;
    var posMap = opts.posMap || null;
    if (!unlockKid || unlockOrder < 0 || opts.mode === 'curriculum') {
      if (!posMap) posMap = buildPosMap(sid);
    }
    if (!unlockKid || unlockOrder < 0) {
      tested.forEach(function (k) {
        if (posMap[k] !== undefined && posMap[k] >= unlockOrder) {
          unlockOrder = posMap[k];
          unlockKid = k;
        }
      });
      if (!unlockKid && tested.length) unlockKid = tested[tested.length - 1];
    }
    if (opts.mode === 'curriculum') {
      var maxOrder = typeof opts.maxOrder === 'number' ? opts.maxOrder : (opts.atKid && posMap[opts.atKid] !== undefined ? posMap[opts.atKid] : Infinity);
      var beyond = tested.filter(function (k) { return posMap[k] !== undefined && posMap[k] > maxOrder; });
      return {
        unlocked: beyond.length === 0,
        tested: tested,
        missing: beyond,
        total: tested.length,
        learnedCount: tested.length - beyond.length,
        unlockKid: unlockKid,
        unlockOrder: unlockOrder,
        mode: 'curriculum'
      };
    }
    var allowed = opts.allowedSet || null;
    if (!allowed) {
      allowed = Object.create(null);
      var srcSet = opts.learnedSet || getLearnedSet(sid);
      if (Array.isArray(srcSet)) {
        for (var ai = 0; ai < srcSet.length; ai++) if (srcSet[ai]) allowed[srcSet[ai]] = true;
      } else if (srcSet && typeof srcSet === 'object') {
        var sk = Object.keys(srcSet);
        for (var aj = 0; aj < sk.length; aj++) if (srcSet[sk[aj]]) allowed[sk[aj]] = true;
      }
      if (opts.currentKid) allowed[opts.currentKid] = true;
      if (Array.isArray(opts.extraAllowed)) {
        for (var ak = 0; ak < opts.extraAllowed.length; ak++) if (opts.extraAllowed[ak]) allowed[opts.extraAllowed[ak]] = true;
      }
      expandAllowedWithMerged(sid, allowed);
    }
    var missing = tested.filter(function (k) {
      if (allowed[k]) return false;
      var skInfo = getSkippedInfo(sid, k);
      if (skInfo && skInfo.into && allowed[skInfo.into]) return false;
      return true;
    });
    return {
      unlocked: tested.length > 0 && missing.length === 0,
      tested: tested,
      missing: missing,
      total: tested.length,
      learnedCount: tested.length - missing.length,
      unlockKid: unlockKid,
      unlockOrder: unlockOrder,
      mode: 'learned'
    };
  }

  function isSelfContainedQBank5Question(raw, sid) {
    if (!raw || typeof raw !== 'object') return false;
    var qType = String(raw.type || '').toLowerCase();
    if (qType !== 'mcq' && qType !== 'fill' && qType !== 'open') return false;
    var stem = String(raw.stem || raw.prompt || '').trim();
    var ans = raw.answer != null ? String(raw.answer).trim() : '';
    if (!stem || !ans) return false;
    if (qType === 'mcq') {
      if (!Array.isArray(raw.options) || raw.options.length < 2) return false;
    }
    if (sid === 'english') {
      var ctx = String(raw.context || '').trim();
      var kid = String(raw.knowledge_id || '');
      var looksPassageBound = /^(READ|CLOZE|LISTEN|GAPFILL)-/.test(kid) ||
        /\b(this text|the text|the passage|the author|paragraph\s*\d+|the dialogue|the speaker)\b/i.test(stem);
      if (looksPassageBound && ctx.length < 60) return false;
    }
    return true;
  }

  function projectQBank5Question(raw, sid, kid) {
    if (!isSelfContainedQBank5Question(raw, sid)) return null;
    if (sid && raw.subject && raw.subject !== sid) return null;
    if (kid && raw.knowledge_id !== kid) return null;
    var projected = getProjectNewQuestion(clonePlain(raw));
    if (!projected) return null;
    projected.role = 'retest';
    projected.stage = 'delayed';
    projected.reviewSource = 'qbank5';
    projected.origin = raw.origin || 'sourced';
    projected.source = raw.source || '';
    if (raw.source_year) projected.source_year = raw.source_year;
    if (raw.region) projected.region = raw.region;
    if (raw.difficulty) projected.difficulty = raw.difficulty;
    projected.tier = questionTier(raw);
    return projected;
  }

  function isFujianPaperQuestion(raw) {
    if (!raw || typeof raw !== 'object') return 0;
    var pid = String(raw.raw_paper_id || '').toLowerCase();
    var reg = String(raw.region || '').toLowerCase();
    var src = String(raw.source || '');
    if (/(?:fujian|fuzhou|xiamen|quanzhou|longyan|zhangzhou|sanming|putian|nanping|ningde)/.test(pid)) return 1;
    if (/(?:fujian|福建|福州|厦门|泉州|龙岩|漳州|三明|莆田|南平|宁德)/.test(reg)) return 1;
    if (/(?:福建|福州|厦门|泉州|龙岩|漳州|三明|莆田|南平|宁德)/.test(src)) return 1;
    return 0;
  }

  function unlockedSynthesisPool(sid, opts) {
    opts = opts || {};
    var learned = opts.learnedSet || getLearnedSet(sid);
    var maxMissing = typeof opts.maxMissing === 'number' && opts.maxMissing > 0 ? opts.maxMissing : 3;
    var E = global.LearningEvidence;
    var posMap = opts.posMap || buildPosMap(sid);
    var allowedSet = Object.create(null);
    if (Array.isArray(learned)) {
      for (var li = 0; li < learned.length; li++) if (learned[li]) allowedSet[learned[li]] = true;
    } else if (learned && typeof learned === 'object') {
      Object.keys(learned).forEach(function (k) { if (learned[k]) allowedSet[k] = true; });
    }
    if (opts.currentKid) allowedSet[opts.currentKid] = true;
    if (Array.isArray(opts.extraAllowed)) {
      for (var ei = 0; ei < opts.extraAllowed.length; ei++) if (opts.extraAllowed[ei]) allowedSet[opts.extraAllowed[ei]] = true;
    }
    expandAllowedWithMerged(sid, allowedSet);
    var unlocked = [], locked = [], nearLocked = [];
    var seenAnyId = Object.create(null), seenSigs = Object.create(null), sourcedByKey = Object.create(null);
    function normSrcKey(q) {
      if (!q || q.origin !== 'sourced' || !q.source) return '';
      var s = String(q.source).normalize('NFKC').replace(/Ⅰ/g, 'I').replace(/Ⅱ/g, 'II').replace(/Ⅲ/g, 'III').replace(/\s+/g, '').trim();
      return /第\d+题/.test(s) ? s : '';
    }
    function pushItem(q, sourceKind) {
      if (!q || !q.id) return;
      if (seenAnyId[q.id] || (q.question_id && seenAnyId[q.question_id]) || (q.qbank_ref && seenAnyId[q.qbank_ref])) return;
      var sig = (E && typeof E.signature === 'function') ? E.signature(q) : '';
      if (sig && seenSigs[sig]) return;
      var srcKey = normSrcKey(q);
      if (srcKey && sourcedByKey[srcKey] && E && typeof E.same === 'function') {
        if (sourcedByKey[srcKey].some(function (x) { return E.same(x, q); })) return;
      }
      seenAnyId[q.id] = true;
      if (q.question_id) seenAnyId[q.question_id] = true;
      if (q.qbank_ref) seenAnyId[q.qbank_ref] = true;
      if (sig) seenSigs[sig] = true;
      if (srcKey) (sourcedByKey[srcKey] = sourcedByKey[srcKey] || []).push(q);
      var info = questionUnlockInfo(sid, q, { mode: 'learned', allowedSet: allowedSet, posMap: posMap });
      var entry = { question: q, sourceKind: sourceKind, progress: info };
      if (info.unlocked) unlocked.push(entry);
      else {
        locked.push(entry);
        if (info.learnedCount > 0 && info.missing.length <= maxMissing) nearLocked.push(entry);
      }
    }
    if (global.QBank5 && typeof QBank5.bySubject === 'function') {
      (QBank5.bySubject(sid) || []).forEach(function (raw) {
        if (!isSelfContainedQBank5Question(raw, sid)) return;
        var pq = projectQBank5Question(raw, sid, '');
        if (pq) pushItem(pq, 'qbank5');
      });
    }
    getRoutedBySubject(sid).forEach(function (rq) {
      pushItem(rq, 'routed');
    });
    nearLocked.sort(function (a, b) {
      if (a.progress.missing.length !== b.progress.missing.length) {
        return a.progress.missing.length - b.progress.missing.length;
      }
      return (a.progress.unlockOrder || 0) - (b.progress.unlockOrder || 0);
    });
    return { unlocked: unlocked, locked: locked, nearLocked: nearLocked, learnedCount: Object.keys(learned).length };
  }

  function resolveQuestionInHistory(ctx, qid) {
    if (!ctx || !qid) return null;
    var rounds = [ctx].concat(Array.isArray(ctx.history) ? ctx.history : []);
    for (var i = 0; i < rounds.length; i++) {
      var r = rounds[i];
      if (!r) continue;
      if (Array.isArray(r.reviewQuestions)) {
        for (var j = 0; j < r.reviewQuestions.length; j++) {
          var rq = r.reviewQuestions[j];
          if (rq && (rq.id === qid || rq.question_id === qid)) return rq;
        }
      }
      if (r.responses && r.responses[qid] && r.responses[qid].snapshot) {
        return r.responses[qid].snapshot;
      }
    }
    return null;
  }

  function normalizeRetryQuestion(qObj, qid, sid, kid) {
    var copy = clonePlain(qObj) || {};
    copy.id = copy.id || qid;
    copy.question_id = copy.question_id || copy.id;
    copy.knowledge_id = copy.knowledge_id || kid;
    copy.subject = copy.subject || sid;
    if (!copy.prompt && copy.stem) copy.prompt = copy.stem;
    if (!copy.stem && copy.prompt) copy.stem = copy.prompt;
    if (copy.type === 'mcq') {
      if (copy.options && !Array.isArray(copy.options) && typeof copy.options === 'object') {
        var optKeys = Object.keys(copy.options).sort();
        copy.option_ids = optKeys.slice();
        copy.options = optKeys.map(function (k) { return copy.options[k]; });
      } else if (Array.isArray(copy.options) && (!Array.isArray(copy.option_ids) || copy.option_ids.length < copy.options.length)) {
        copy.option_ids = copy.options.map(function (_, idx) {
          return (Array.isArray(copy.option_ids) && copy.option_ids[idx]) || String.fromCharCode(65 + idx);
        });
      }
      if (!copy.answer_id && copy.answer != null && String(copy.answer).trim()) {
        copy.answer_id = String(copy.answer).trim();
      }
    }
    copy.reviewSource = 'wrong-retry';
    return copy;
  }

  function resolveRetiredRetryQuestion(qObj, qid, sid, kid) {
    var latest = qid ? getNewQuestionById(qid) : null;
    var rrt = (latest && typeof latest.retire_retry_to === 'string' && latest.retire_retry_to.trim())
      || (qObj && typeof qObj.retire_retry_to === 'string' && qObj.retire_retry_to.trim())
      || '';
    if (!rrt || rrt === qid) return null;
    var target = getNewQuestionById(rrt);
    if (!target || !(target.stem || target.prompt)) return null;
    var rep = normalizeRetryQuestion(target, rrt, sid, kid);
    rep.replacedRetryFrom = qid;
    return rep;
  }

  function isSameReviewQuestion(a, b) {
    if (!a || !b) return false;
    var aid = a.id || a.question_id || '', bid = b.id || b.question_id || '';
    if (aid && bid && aid === bid) return true;
    var refA = a.qbank_ref || '', refB = b.qbank_ref || '';
    if (refA && (refA === bid || refA === refB)) return true;
    if (refB && refB === aid) return true;
    var E = global.LearningEvidence;
    if (E && typeof E.same === 'function') return E.same(a, b);
    var pa = String(a.prompt || a.stem || '').normalize('NFKC').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[（(]\s*[）)]\s*$/g, '').replace(/\s+/g, '').toLowerCase();
    var pb = String(b.prompt || b.stem || '').normalize('NFKC').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[（(]\s*[）)]\s*$/g, '').replace(/\s+/g, '').toLowerCase();
    return !!(pa && pa === pb);
  }

  function projectPhysicsCheckQuestion(raw) {
    if (!raw || typeof raw !== 'object' || !raw.id) return null;
    var stemBase = String(raw.prompt || raw.stem || '').trim();
    if (!stemBase) return null;
    var isMcq = raw.type === 'mcq' && Array.isArray(raw.options) && raw.options.length >= 2;
    var unit = String(raw.unit || '').trim();
    var expText = String(raw.explanation || raw.explain || '').trim();
    if (isMcq) {
      var optIds = Array.isArray(raw.option_ids) && raw.option_ids.length >= raw.options.length
        ? raw.option_ids.slice(0, raw.options.length)
        : raw.options.map(function (_, i) { return String.fromCharCode(65 + i); });
      var ansKey = String(raw.answer_id || raw.answer || 'A').trim();
      return {
        id: raw.id,
        question_id: raw.id,
        knowledge_id: raw.knowledge_id || '',
        subject: 'physics',
        role: 'retest',
        stage: 'delayed',
        type: 'mcq',
        prompt: stemBase,
        stem: stemBase,
        context: '',
        options: raw.options.slice(),
        option_ids: optIds,
        answer: ansKey,
        answer_id: ansKey,
        accepted: [],
        rubric: [],
        explain: expText,
        explanation: expText,
        plain_explanation: expText,
        analysis: expText ? [expText] : [],
        origin: 'original',
        source: '独立检测题库',
        reviewSource: 'physics-check'
      };
    }
    if (raw.type !== 'number' && raw.type !== 'fill') return null;
    var numStr = raw.answer != null ? String(raw.answer).trim() : '';
    if (!numStr) return null;
    var promptText = unit ? (stemBase + '（填写数值，单位：' + unit + '）') : stemBase;
    var stdAnswer = unit ? (numStr + ' ' + unit) : numStr;
    var accMap = {};
    var accepted = [];
    function addAcc(v) {
      var s = String(v || '').trim();
      if (!s || accMap[s]) return;
      accMap[s] = true;
      accepted.push(s);
    }
    addAcc(numStr);
    if (numStr.indexOf('-') === 0) addAcc('−' + numStr.slice(1));
    if (/^\d+$/.test(numStr) && Number(numStr) > 0) addAcc('+' + numStr);
    if (/^-?\d+$/.test(numStr)) addAcc(numStr + '.0');
    if (unit) {
      addAcc(numStr + ' ' + unit);
      addAcc(numStr + unit);
      if (/^\d+$/.test(numStr) && Number(numStr) > 0) {
        addAcc('+' + numStr + ' ' + unit);
        addAcc('+' + numStr + unit);
      }
      if (/^-?\d+$/.test(numStr)) {
        addAcc(numStr + '.0 ' + unit);
        addAcc(numStr + '.0' + unit);
      }
    }
    return {
      id: raw.id,
      question_id: raw.id,
      knowledge_id: raw.knowledge_id || '',
      subject: 'physics',
      role: 'retest',
      stage: 'delayed',
      type: 'fill',
      prompt: promptText,
      stem: promptText,
      context: '',
      options: [],
      option_ids: [],
      answer: stdAnswer,
      accepted: accepted,
      rubric: expText ? [expText] : [],
      explain: expText,
      explanation: expText,
      plain_explanation: expText,
      analysis: expText ? [expText] : [],
      origin: 'original',
      source: '独立检测题库',
      reviewSource: 'physics-check'
    };
  }

  function physicsCheckQuestionsForLesson(sid, kid) {
    if (sid !== 'physics' || !kid) return [];
    var pc = global.PHYSICS_CHECKS;
    if (!pc || !Array.isArray(pc.questions)) return [];
    var out = [];
    pc.questions.forEach(function (raw) {
      if (!raw || raw.knowledge_id !== kid) return;
      var pq = projectPhysicsCheckQuestion(raw);
      if (pq) out.push(pq);
    });
    return out;
  }

  function physicsCheckQuestionById(qid) {
    if (!qid) return null;
    var pc = global.PHYSICS_CHECKS;
    if (!pc || !Array.isArray(pc.questions)) return null;
    for (var i = 0; i < pc.questions.length; i++) {
      if (pc.questions[i] && pc.questions[i].id === qid) return projectPhysicsCheckQuestion(pc.questions[i]);
    }
    return null;
  }

  function resolveAnyQuestionById(sid, qid, ctx) {
    if (!qid) return null;
    var q = getNewQuestionById(qid);
    if (q) return q;
    if (sid === 'english' && global.COURSE_CONTENT && COURSE_CONTENT.questions && COURSE_CONTENT.questions[qid]) {
      return COURSE_CONTENT.questions[qid];
    }
    var qb = global.QUESTION_BANK5;
    if (qb && qb.by_id && qb.by_id[qid]) return qb.by_id[qid];
    var scoped = global.StudyPacks && StudyPacks.bankQuestion(qid);
    if (scoped) return scoped;
    if (sid === 'physics') {
      var pcq = physicsCheckQuestionById(qid);
      if (pcq) return pcq;
    }
    if (ctx) {
      var fromHist = resolveQuestionInHistory(ctx, qid);
      if (fromHist) return fromHist;
    }
    var ds = getDataset(sid);
    if (ds && ds.questions && ds.questions[qid]) return ds.questions[qid];
    return null;
  }

  function collectHistoryQuestions(sid, ctx) {
    var out = [];
    var history = (ctx && Array.isArray(ctx.history)) ? ctx.history : [];
    history.forEach(function (h) {
      if (!h) return;
      var qids = Object.keys(h.responses || {}).concat(Object.keys(h.exposures || {}));
      qids.forEach(function (qid) {
        var resp = h.responses && h.responses[qid];
        var qObj = (resp && resp.snapshot) ||
          (h.exposureQuestions && h.exposureQuestions[qid]) ||
          (Array.isArray(h.reviewQuestions) && h.reviewQuestions.find(function (rq) { return rq && (rq.id === qid || rq.question_id === qid); })) ||
          resolveAnyQuestionById(sid, qid, ctx);
        out.push(qObj || { id: qid });
      });
    });
    return out;
  }

  function isResponseHintUsed(r) {
    return !!(r && (r.hint_used === true || r.usedHint === true || Number(r.help_level) > 0 || Number(r.hint_level) > 0));
  }

  function isRetiredByPolicy(sid, kid, ctx, qid) {
    if (!qid) return false;
    var RP = global.ReviewPolicy;
    if (RP && typeof RP.isRetiredQuestion === 'function') {
      try { return !!RP.isRetiredQuestion(sid, kid, ctx, qid); } catch (_) {}
    }
    if (RP && typeof RP.getRetiredRetryQids === 'function') {
      try {
        var set = RP.getRetiredRetryQids(sid, kid, ctx);
        if (Array.isArray(set)) return set.indexOf(qid) >= 0;
        if (set && typeof set === 'object') return !!set[qid];
      } catch (_) {}
    }
    return false;
  }

  function resolveQuestionOwner(sid, qObj, fallbackKid) {
    var RP = global.ReviewPolicy;
    if (RP && typeof RP.resolveQuestionOwner === 'function') {
      try {
        var o = RP.resolveQuestionOwner(sid, qObj, fallbackKid);
        if (o) return o;
      } catch (_) {}
    }
    if (qObj && typeof qObj.knowledge_id === 'string' && qObj.knowledge_id.trim()) {
      return qObj.knowledge_id.trim();
    }
    return fallbackKid || '';
  }

  function getRoundProfile(sid, kid, ctx, fallbackHasPrevWrong) {
    var RP = global.ReviewPolicy;
    if (RP && typeof RP.getReviewRoundProfile === 'function') {
      try {
        var p = RP.getReviewRoundProfile(sid, kid, ctx);
        if (p && typeof p === 'object' && p.mode) return p;
      } catch (_) {}
    }
    var hasIncoming = !!(ctx && Array.isArray(ctx.incomingWrongs) && ctx.incomingWrongs.length > 0);
    if (fallbackHasPrevWrong || hasIncoming) {
      return {
        mode: 'consolidate',
        incomingOnly: !fallbackHasPrevWrong && hasIncoming,
        allowRetry: true,
        lockCore: true,
        hideHints: false
      };
    }
    return {
      mode: 'steady',
      incomingOnly: false,
      allowRetry: false,
      lockCore: false,
      hideHints: false
    };
  }

  function orderEnglishReviewStaircase(sid, list) {
    if (sid !== 'english' || !Array.isArray(list) || list.length <= 1) return list;
    function typeWeight(q) {
      var t = String((q && q.type) || (q && Array.isArray(q.options) && q.options.length ? 'mcq' : 'fill')).toLowerCase();
      if (t === 'mcq') return 1;
      if (t === 'fill') return 2;
      return 3;
    }
    var retries = [];
    var fresh = [];
    list.forEach(function (q, idx) {
      var row = { q: q, idx: idx, w: typeWeight(q), len: String((q && (q.stem || q.prompt)) || '').length };
      if (q && q.reviewSource === 'wrong-retry') retries.push(row);
      else fresh.push(row);
    });
    fresh.sort(function (a, b) {
      if (a.w !== b.w) return a.w - b.w;
      if (a.len !== b.len) return a.len - b.len;
      return a.idx - b.idx;
    });
    return retries.concat(fresh).map(function (r) { return r.q; });
  }

  function buildReviewQuestions(sid, kid, ctx) {
    var methods = global.ExamMethods;
    function onHold(q) { return methods && methods.held(kid, q); }
    var round = (ctx && Number(ctx.round)) || 2;
    var history = (ctx && Array.isArray(ctx.history)) ? ctx.history : [];
    var E = global.LearningEvidence;
    var reviewLearned = getLearnedSet(sid);
    var reviewAllowed = Object.create(null);
    Object.keys(reviewLearned).forEach(function (k) { if (reviewLearned[k]) reviewAllowed[k] = true; });
    reviewAllowed[kid] = true;
    expandAllowedWithMerged(sid, reviewAllowed);
    var reviewPosMap = buildPosMap(sid);

    function isAllowedKid(k) {
      if (!k) return true;
      if (reviewAllowed[k]) return true;
      var skInfo = getSkippedInfo(sid, k);
      if (skInfo && skInfo.into && reviewAllowed[skInfo.into]) return true;
      return false;
    }

    // 本课自带题（retest[] / questions[]）动态防超纲门禁：
    // 凡课序 <= 本课（含本课自身及合法前置课）一律放行；仅当显式标有课序真超前于本课（pos > curPos）且未学的考点时拦截。
    function isLessonOwnQuestionUnlocked(q, fallbackKid) {
      var tested = questionKnowledgeIds(q, fallbackKid || kid);
      if (!tested.length) return true;
      var curPos = reviewPosMap[kid];
      for (var ti = 0; ti < tested.length; ti++) {
        var tk = tested[ti];
        if (isAllowedKid(tk)) continue;
        var tPos = reviewPosMap[tk];
        if (curPos !== undefined && tPos !== undefined && tPos > curPos) {
          return false;
        }
      }
      return true;
    }

    // 补齐 retestPool 动态防超纲门禁：仅拦截显式标有真超前未学考点的题，不误杀本课合法前置课关联题
    var retestPool = getRetestForLesson(sid, kid).filter(function (q) {
      return q && !onHold(q) && isLessonOwnQuestionUnlocked(q, kid);
    }).map(function (q) {
      var copy = clonePlain(q) || q;
      copy.reviewSource = 'retest';
      copy.tier = questionTier(copy);
      return copy;
    });

    var reqPool = getRequiredForLesson(sid, kid).filter(function (q) {
      return q && !onHold(q) && isLessonOwnQuestionUnlocked(q, kid);
    }).map(function (q) {
      var copy = clonePlain(q) || q;
      copy.reviewSource = 'lesson-rotate';
      copy.tier = questionTier(copy);
      return copy;
    });

    var allLessonPool = retestPool.concat(reqPool);

    var qbankPool = [];
    var qbMetaById = {};
    var seenQbIds = {};
    if (global.QBank5 && typeof QBank5.byKnowledge === 'function') {
      try {
        var qbCands = (QBank5.byKnowledge(sid, kid) || []);
        if (typeof QBank5.byUnlock === 'function') {
          qbCands = qbCands.concat(QBank5.byUnlock(sid, kid) || []);
        }
        qbCands.forEach(function (raw) {
          if (!raw || !raw.id || seenQbIds[raw.id]) return;
          var uInfo = questionUnlockInfo(sid, raw, { mode: 'learned', allowedSet: reviewAllowed, posMap: reviewPosMap });
          if (!uInfo.unlocked) return;
          var pq = projectQBank5Question(raw, sid, '');
          if (pq) {
            pq.knowledge_id = pq.knowledge_id || kid;
            seenQbIds[raw.id] = true;
            if (allLessonPool.some(function (lq) { return isSameReviewQuestion(lq, pq); })) return;
            if (qbankPool.some(function (xq) { return isSameReviewQuestion(xq, pq); })) return;
            var diffRank = raw.difficulty === 'hard' ? 3 : (raw.difficulty === 'medium' ? 2 : 1);
            var isEasy = raw.difficulty === 'easy' ? 1 : 0;
            var qr = raw.quality_rating || {};
            var thinkBonus = (qr.think_more_calc_less || qr.cross_module || qr.anti_formulaic) ? 1 : 0;
            var ownerKid = resolveQuestionOwner(sid, raw, raw.knowledge_id || kid);
            qbMetaById[pq.id] = {
              primary: (raw.knowledge_id === kid || ownerKid === kid) ? 1 : 0,
              isFujian: isFujianPaperQuestion(raw),
              diff: diffRank,
              isEasy: isEasy,
              tier: questionTier(raw),
              think: thinkBonus,
              nonMcq: pq.type && pq.type !== 'mcq' ? 1 : 0,
              idx: qbankPool.length
            };
            qbankPool.push(pq);
          }
        });
        qbankPool.sort(function (a, b) {
          var ma = qbMetaById[a.id] || {}, mb = qbMetaById[b.id] || {};
          if ((mb.primary || 0) !== (ma.primary || 0)) return (mb.primary || 0) - (ma.primary || 0);
          if ((mb.diff || 0) !== (ma.diff || 0)) return (mb.diff || 0) - (ma.diff || 0);
          if ((mb.isFujian || 0) !== (ma.isFujian || 0)) return (mb.isFujian || 0) - (ma.isFujian || 0);
          if ((mb.think || 0) !== (ma.think || 0)) return (mb.think || 0) - (ma.think || 0);
          if ((mb.nonMcq || 0) !== (ma.nonMcq || 0)) return (mb.nonMcq || 0) - (ma.nonMcq || 0);
          return (ma.idx || 0) - (mb.idx || 0);
        });
      } catch (_) {}
    }

    var routedPool = [];
    getRoutedForUnlock(sid, kid).forEach(function (rq) {
      if (!rq || (rq.qbank_ref && seenQbIds[rq.qbank_ref])) return;
      var uInfo = questionUnlockInfo(sid, rq, { mode: 'learned', allowedSet: reviewAllowed, posMap: reviewPosMap });
      if (!uInfo.unlocked) return;
      if (allLessonPool.some(function (lq) { return isSameReviewQuestion(lq, rq); })) return;
      if (qbankPool.some(function (xq) { return isSameReviewQuestion(xq, rq); })) return;
      if (routedPool.some(function (xq) { return isSameReviewQuestion(xq, rq); })) return;
      var copy = clonePlain(rq) || rq;
      copy.role = 'retest';
      copy.stage = 'delayed';
      copy.reviewSource = 'routed-synthesis';
      copy.tier = questionTier(copy);
      routedPool.push(copy);
    });

    var prevRound = null;
    for (var pi = history.length - 1; pi >= 0; pi--) {
      var prow = history[pi];
      if (prow && (prow.completedAt || (prow.teaching && prow.teaching.selfCheckedAt) || Object.keys(prow.responses || {}).length)) {
        prevRound = prow;
        break;
      }
    }

    var prevRoundQuestions = [];
    if (prevRound && prevRound.responses) {
      Object.keys(prevRound.responses).forEach(function (qid) {
        var resp = prevRound.responses[qid];
        var qObj = (resp && resp.snapshot) ||
          (Array.isArray(prevRound.reviewQuestions) && prevRound.reviewQuestions.find(function (rq) { return rq && (rq.id === qid || rq.question_id === qid); })) ||
          resolveAnyQuestionById(sid, qid, ctx);
        prevRoundQuestions.push(qObj || { id: qid });
      });
    }
    function wasInPrevRound(q) {
      if (!q || !prevRoundQuestions.length) return false;
      return prevRoundQuestions.some(function (pq) { return isSameReviewQuestion(pq, q); });
    }

    // 收集上轮属于本课且未退役的错题
    var rawPrevWrongPool = [];
    var prevWrongSeen = Object.create(null);
    if (prevRound && prevRound.responses) {
      Object.keys(prevRound.responses).forEach(function (qid) {
        var resp = prevRound.responses[qid];
        if (!resp || prevWrongSeen[qid]) return;
        if (resp.correct === false || resp.review === 'again' || resp.review === 'teacher' || resp.review === 'uncertain') {
          var qObj = resolveAnyQuestionById(sid, qid, ctx) || resp.snapshot;
          if (!qObj || !(qObj.stem || qObj.prompt) || onHold(qObj)) return;
          // 跨考点归他课的错题不入本课 2B 回炉
          var owner = resolveQuestionOwner(sid, qObj, kid);
          if (owner && owner !== kid) return;
          var retiredRep = resolveRetiredRetryQuestion(qObj, qid, sid, kid);
          if (retiredRep) {
            if (isRetiredByPolicy(sid, kid, ctx, retiredRep.id)) return;
            prevWrongSeen[qid] = true;
            prevWrongSeen[retiredRep.id] = true;
            rawPrevWrongPool.push(retiredRep);
            return;
          }
          // 单题连错 2 轮已熔断退役：永不再入 2B 回炉
          if (isRetiredByPolicy(sid, kid, ctx, qid)) return;
          prevWrongSeen[qid] = true;
          rawPrevWrongPool.push(normalizeRetryQuestion(qObj, qid, sid, kid));
        }
      });
    }

    // 合并他课转入本课的跨考点错题（incomingWrongs）
    var incomingPool = [];
    var rawIncoming = (ctx && Array.isArray(ctx.incomingWrongs)) ? ctx.incomingWrongs : [];
    rawIncoming.forEach(function (item) {
      if (!item || !item.qid || prevWrongSeen[item.qid]) return;
      if (isRetiredByPolicy(sid, kid, ctx, item.qid)) return;
      var qObj = resolveAnyQuestionById(sid, item.qid, ctx) || item.snapshot;
      if (!qObj || !(qObj.stem || qObj.prompt)) return;
      var retiredRep = resolveRetiredRetryQuestion(qObj, item.qid, sid, kid);
      var norm = retiredRep || normalizeRetryQuestion(qObj, item.qid, sid, kid);
      if (isRetiredByPolicy(sid, kid, ctx, norm.id)) return;
      norm.fromCrossLesson = true;
      if (item.fromLesson) norm.fromLesson = item.fromLesson;
      prevWrongSeen[item.qid] = true;
      prevWrongSeen[norm.id] = true;
      incomingPool.push(norm);
    });

    var profile = getRoundProfile(sid, kid, ctx, rawPrevWrongPool.length > 0);
    var lockCore = profile.lockCore === true || profile.mode === 'consolidate' || profile.mode === 'cooldown-reset' || profile.mode === 'hint-verify';
    var allowRetry = profile.allowRetry !== false && profile.mode === 'consolidate';
    var prevWrongPool = allowRetry ? rawPrevWrongPool.concat(incomingPool) : [];
    var targetIds = methods ? methods.targets(sid, kid, prevRound) : [];

    // 汇总历史作答结果（供隔代安全轮换分级使用）
    var historyQuestions = collectHistoryQuestions(sid, ctx);
    function seenBefore(q) {
      if (!q) return true;
      if (E && typeof E.seen === 'function' && E.seen(q)) return true;
      var qid = q.id || q.question_id;
      if (historyQuestions.some(function (hq) { return isSameReviewQuestion(hq, q); })) return true;
      return history.some(function (h) {
        if (!h) return false;
        if (h.responses && h.responses[qid]) return true;
        if (h.exposures && h.exposures[qid]) return true;
        return false;
      });
    }

    function historyRecordOf(q) {
      var qid = q && (q.id || q.question_id);
      var lastRoundSeen = 0;
      var everCleanCorrect = false;
      var everHintedCorrect = false;
      var everCorrect = false;
      for (var i = 0; i < history.length; i++) {
        var hr = history[i];
        if (!hr || !hr.responses) continue;
        var rno = Number(hr.round) || (i + 1);
        var resp = qid ? hr.responses[qid] : null;
        if (!resp) {
          var rk = Object.keys(hr.responses);
          for (var j = 0; j < rk.length; j++) {
            var cand = hr.responses[rk[j]];
            if (cand && cand.snapshot && isSameReviewQuestion(cand.snapshot, q)) {
              resp = cand;
              break;
            }
          }
        }
        if (!resp) continue;
        if (rno > lastRoundSeen) lastRoundSeen = rno;
        if (resp.correct === true) {
          everCorrect = true;
          if (isResponseHintUsed(resp)) everHintedCorrect = true;
          else everCleanCorrect = true;
        }
      }
      var gapRounds = lastRoundSeen > 0 ? Math.max(0, round - lastRoundSeen) : 99;
      return {
        lastRoundSeen: lastRoundSeen,
        gapRounds: gapRounds,
        everCleanCorrect: everCleanCorrect,
        everHintedCorrect: everHintedCorrect,
        everCorrect: everCorrect
      };
    }

    function isRetiredOrReplaced(q) {
      if (!q) return true;
      var qid = q.id || q.question_id || '';
      if (q.retire_retry_to) return true;
      var latest = qid ? getNewQuestionById(qid) : null;
      if (latest && latest.retire_retry_to) return true;
      return isRetiredByPolicy(sid, kid, ctx, qid);
    }

    var picked = [];
    function sameQ(a, b) { return isSameReviewQuestion(a, b); }
    function pushUnique(q, limit) {
      if (!q || picked.length >= limit) return false;
      if (picked.some(function (x) { return sameQ(x, q); })) return false;
      var item = clonePlain(q) || q;
      // 放题时冻结曝光状态，防止提交后的记录把本轮首见误判为熟题。
      item.reviewExposure = item.reviewSource === 'wrong-retry' ? 'retry' :
        seenBefore(item) ? 'seen' : (E && typeof E.seen === 'function' ? 'unseen' : 'unknown');
      item.reviewOwner = resolveQuestionOwner(sid, item, kid);
      picked.push(item);
      return true;
    }
    function qTypeOf(q) {
      if (!q) return 'open';
      var t = String(q.type || '').toLowerCase();
      if (t === 'mcq' || t === 'fill' || t === 'open') return t;
      if (Array.isArray(q.options) && q.options.length) return 'mcq';
      return 'open';
    }
    function buildTypeCounts(list) {
      var counts = {};
      (list || []).forEach(function (q) {
        var t = qTypeOf(q);
        counts[t] = (counts[t] || 0) + 1;
      });
      return counts;
    }
    function bumpTypeCount(counts, q) {
      if (!counts || !q) return;
      var t = qTypeOf(q);
      counts[t] = (counts[t] || 0) + 1;
    }
    function pickBestDiverse(pool, avoidCounts) {
      var best = null;
      var bestCost = Infinity;
      for (var i = 0; i < pool.length; i++) {
        var q = pool[i];
        if (!q || picked.some(function (x) { return sameQ(x, q); })) continue;
        var t = qTypeOf(q);
        var cost = (avoidCounts && avoidCounts[t]) ? avoidCounts[t] : 0;
        if (targetIds.length) {
          var matches = targetIds.some(function (id) {
            return methods.matchesTarget(kid, q, id) && !picked.some(function (prior) {
              return prior.reviewSource !== 'wrong-retry' && methods.matchesTarget(kid, prior, id);
            });
          });
          if (!matches) cost += 10;
        }
        if (cost < bestCost) {
          bestCost = cost;
          best = q;
          if (cost === 0) break;
        }
      }
      return best;
    }
    function pickOneAcrossPools(pools, avoidCounts) {
      var best = null;
      var bestCost = Infinity;
      for (var pi = 0; pi < pools.length; pi++) {
        var cand = pickBestDiverse(pools[pi], avoidCounts);
        if (!cand) continue;
        var t = qTypeOf(cand);
        var cost = (avoidCounts && avoidCounts[t]) ? avoidCounts[t] : 0;
        if (cost === 0) return cand;
        if (cost < bestCost) {
          bestCost = cost;
          best = cand;
        }
      }
      return best;
    }
    function fillDiverseFromPools(pools, limit, typeCounts) {
      while (picked.length < limit) {
        var nextQ = pickOneAcrossPools(pools, typeCounts);
        if (!nextQ) break;
        if (!pushUnique(nextQ, limit)) break;
        bumpTypeCount(typeCounts, nextQ);
      }
    }
    function nonOpenFirst(pool) {
      if (!Array.isArray(pool) || !pool.length) return [];
      var nonOpen = pool.filter(function (q) { return qTypeOf(q) !== 'open'; });
      return nonOpen.length ? nonOpen : pool;
    }

    function buildSafeCoreRotateTiers(restrictNonOpen) {
      var base = retestPool.concat(reqPool).filter(function (q) {
        return q && isCoreQuestion(q) && !isRetiredOrReplaced(q);
      });
      var tier1 = [], tier2 = [], tier3 = [], tier4 = [];
      base.forEach(function (q) {
        var rec = historyRecordOf(q);
        if (rec.gapRounds >= 2 && rec.everCleanCorrect) tier1.push(q);
        else if (rec.gapRounds >= 2 && rec.everHintedCorrect) tier2.push(q);
        else if (rec.gapRounds === 1 && rec.everCorrect && !wasInPrevRound(q)) tier3.push(q);
        else if (rec.gapRounds === 1 && rec.everCorrect) tier3.push(q);
        else if (rec.gapRounds >= 2) tier4.push(q);
      });
      if (restrictNonOpen) {
        return [nonOpenFirst(tier1), tier1, nonOpenFirst(tier2), tier2, nonOpenFirst(tier3), tier3, nonOpenFirst(tier4)];
      }
      return [tier1, tier2, tier3, tier4];
    }

    function orderedRotateFallbackSteady(pool, stepSize) {
      var cleanPool = (pool || []).filter(function (q) { return q && !isRetiredOrReplaced(q); });
      if (!cleanPool.length) return [];
      var older = cleanPool.filter(function (q) { return !wasInPrevRound(q); });
      var recent = cleanPool.filter(function (q) { return wasInPrevRound(q); });
      function rotate(list) {
        if (!list.length) return [];
        var off = (Math.max(0, round - 2) * (stepSize || 2)) % list.length;
        return list.slice(off).concat(list.slice(0, off));
      }
      return rotate(older).concat(rotate(recent));
    }

    var unseenRetest = retestPool.filter(function (q) { return !seenBefore(q) && !isRetiredOrReplaced(q); });
    var unseenRetestCore = unseenRetest.filter(isCoreQuestion);
    var unseenRetestExt = unseenRetest.filter(function (q) { return !isCoreQuestion(q); });
    var unseenRouted = routedPool.filter(function (q) { return !seenBefore(q) && !isRetiredOrReplaced(q); });
    var unseenQbank = qbankPool.filter(function (q) { return !seenBefore(q) && !isRetiredOrReplaced(q); });

    var lessonMeta = unifiedLesson(kid);
    var lessonEstMin = lessonMeta && Number(lessonMeta.estimated_minutes);
    var isShortConceptLesson = (sid !== 'english') && lessonEstMin > 0 && lessonEstMin <= 25;
    var isEnglishGram = sid === 'english' && /^GRAM-/.test(String(kid || ''));
    var restrictOpenInCore = isShortConceptLesson || isEnglishGram || sid === 'english';

    // Core 真题池：仅限本课主考点且 difficulty !== 'hard'（中档优先于简单题）
    var unseenQbankCoreMed = unseenQbank.filter(function (q) {
      var m = qbMetaById[q.id];
      return !!(m && m.primary === 1 && m.diff === 2 && m.tier !== 'extension');
    });
    var unseenQbankCoreEasy = unseenQbank.filter(function (q) {
      var m = qbMetaById[q.id];
      return !!(m && m.primary === 1 && m.diff === 1 && m.tier !== 'extension');
    });

    // Steady 真题池：允许主考点 hard/medium 置顶
    var unseenQbankPrimaryHigh = unseenQbank.filter(function (q) {
      var m = qbMetaById[q.id];
      return !!(m && m.primary === 1 && m.diff >= 2);
    });
    var unseenQbankPrimary = unseenQbank.filter(function (q) {
      var m = qbMetaById[q.id];
      return !!(m && ((m.primary === 1 && !m.isEasy) || m.diff >= 2));
    });
    var unseenQbankSecondaryEasy = unseenQbank.filter(function (q) {
      var m = qbMetaById[q.id];
      return !(m && ((m.primary === 1 && !m.isEasy) || m.diff >= 2));
    });

    // ------------------------------------------------------------------
    // 分支 A：锁死 core 档（consolidate / cooldown-reset / hint-verify）
    // 严禁拉 extension / qbank5(hard) / routed-synthesis / primary===0
    // ------------------------------------------------------------------
    if (lockCore) {
      if (prevWrongPool.length > 0) {
        var retryLimit = Math.min(6, prevWrongPool.length);
        prevWrongPool.forEach(function (q) { pushUnique(q, retryLimit); });
      }
      var coreFreshAvail = unseenRetestCore.length + unseenQbankCoreMed.length + unseenQbankCoreEasy.length;
      var conserveRetest = round === 2 && prevWrongPool.length >= 2 && retestPool.filter(isCoreQuestion).length <= 2 &&
        (unseenQbankCoreMed.length + unseenQbankCoreEasy.length) === 0;
      var freshTarget;
      if (prevWrongPool.length > 0) {
        freshTarget = conserveRetest ? 1 : (coreFreshAvail > 0 ? Math.min(2, coreFreshAvail) : (prevWrongPool.length >= 2 ? 1 : 2));
      } else {
        // cooldown-reset 或 hint-verify：0 道 2B，抽 2 道纯 core 核心题清爽核验
        freshTarget = 2;
      }
      var totalTarget = picked.length + freshTarget;
      var prevWrongTypes = buildTypeCounts(prevWrongPool);
      var freshTypes = {};

      var prefRetestCore = restrictOpenInCore ? nonOpenFirst(unseenRetestCore) : unseenRetestCore;
      var prefQbMed = restrictOpenInCore ? nonOpenFirst(unseenQbankCoreMed) : unseenQbankCoreMed;
      var prefQbEasy = restrictOpenInCore ? nonOpenFirst(unseenQbankCoreEasy) : unseenQbankCoreEasy;

      if (sid === 'english') {
        if (picked.length < totalTarget && prefRetestCore.length > 0) {
          var engSlot1 = pickBestDiverse(prefRetestCore, prevWrongTypes);
          if (engSlot1 && pushUnique(engSlot1, totalTarget)) bumpTypeCount(freshTypes, engSlot1);
        }
        fillDiverseFromPools([prefRetestCore, unseenRetestCore, prefQbMed, prefQbEasy, unseenQbankCoreMed, unseenQbankCoreEasy], totalTarget, freshTypes);
      } else {
        // 槽位 1：优先从本课 core retest 抽 1 道避开错题主体题型
        if (picked.length < totalTarget && prefRetestCore.length > 0) {
          var slot1 = pickBestDiverse(prefRetestCore, prevWrongTypes);
          if (slot1 && pushUnique(slot1, totalTarget)) bumpTypeCount(freshTypes, slot1);
        }
        // 槽位 2：优先本课主考点中档 core 真题（保证有未做中档真题时优先纳入）→ 其余 core retest → 本课主考点基础真题（严禁 hard 与 routed）
        if (picked.length < totalTarget) {
          var slot2 = pickBestDiverse(prefQbMed, freshTypes) || pickOneAcrossPools([prefRetestCore, prefQbEasy], freshTypes);
          if (slot2 && pushUnique(slot2, totalTarget)) bumpTypeCount(freshTypes, slot2);
        }
        if (picked.length < totalTarget) {
          fillDiverseFromPools([prefRetestCore, prefQbMed, prefQbEasy, unseenRetestCore, unseenQbankCoreMed, unseenQbankCoreEasy], totalTarget, freshTypes);
        }
      }

      // 4 级安全隔代轮换兜底：绝不复活退役死题、绝不越级偷抽 extension/hard
      if (picked.length < totalTarget) {
        var safeTiers = buildSafeCoreRotateTiers(restrictOpenInCore);
        fillDiverseFromPools(safeTiers, totalTarget, freshTypes);
      }
      // 极端兜底（仅当整轮 0 题防空屏时）：取 1 道已解锁未退役基础题
      if (picked.length === 0) {
        var emergency = unseenQbankCoreEasy.concat(
          reqPool.filter(function (q) { return isCoreQuestion(q) && !isRetiredOrReplaced(q); }),
          retestPool.filter(function (q) { return isCoreQuestion(q) && !isRetiredOrReplaced(q); })
        );
        if (emergency.length) pushUnique(emergency[0], 1);
      }
      return orderEnglishReviewStaircase(sid, picked);
    }

    // ------------------------------------------------------------------
    // 分支 B：steady 稳固轮（上轮干净全对且无转入错题）
    // 开放 routed-synthesis / qbank5(medium/hard) / retest(extension)
    // ------------------------------------------------------------------
    var steadyFreshAvail = unseenRouted.length + unseenQbankPrimary.length + unseenRetest.length;
    var target = round === 2 ? Math.min(3, Math.max(2, Math.max(retestPool.length, steadyFreshAvail))) : 2;
    var steadyTypes = {};
    // 先留一个可归属本课的独立样本，再考虑跨课迁移与题型多样性。
    var ownFresh = unseenRouted.concat(unseenQbankPrimaryHigh, unseenQbankPrimary, unseenRetestCore,
      unseenRetestExt, unseenQbankCoreEasy).filter(function (q) {
      return resolveQuestionOwner(sid, q, kid) === kid;
    });
    var ownFirst = pickBestDiverse(ownFresh, steadyTypes);
    if (ownFirst && pushUnique(ownFirst, target)) bumpTypeCount(steadyTypes, ownFirst);
    fillDiverseFromPools([unseenRouted, unseenQbankPrimaryHigh, unseenQbankPrimary, unseenRetestCore, unseenRetestExt], target, steadyTypes);
    if (picked.length < target) {
      fillDiverseFromPools([unseenQbankSecondaryEasy], target, steadyTypes);
    }
    if (picked.length < target) {
      var steadyRotSource = round === 2 ? retestPool.concat(reqPool) : allLessonPool;
      if (steadyRotSource.length) {
        fillDiverseFromPools([orderedRotateFallbackSteady(steadyRotSource, target)], target, steadyTypes);
      }
    }
    return orderEnglishReviewStaircase(sid, picked);
  }

  function sanitizeReviewQuestions(sid, kid, ctx) {
    if (!ctx || !(Number(ctx.round) > 1) || ctx.completedAt) return ctx && ctx.reviewQuestions ? ctx.reviewQuestions : null;
    if (!Array.isArray(ctx.reviewQuestions) || !ctx.reviewQuestions.length) return null;
    var orig = ctx.reviewQuestions;
    var responses = ctx.responses || {};
    var drafts = ctx.drafts || {};
    // 已作答或有草稿的题单是本轮快照，热刷新不得删除答案、替换题干或重排。
    if (Object.keys(drafts).some(function (id) { return !!drafts[id]; })) return orig;
    var frozen = Object.keys(responses).length > 0;
    var kept = [];
    var removed = [];
    var changed = false;

    var reviewLearned = getLearnedSet(sid);
    var reviewAllowed = Object.create(null);
    Object.keys(reviewLearned).forEach(function (k) { if (reviewLearned[k]) reviewAllowed[k] = true; });
    reviewAllowed[kid] = true;
    expandAllowedWithMerged(sid, reviewAllowed);
    var reviewPosMap = buildPosMap(sid);

    var profile = getRoundProfile(sid, kid, ctx, orig.some(function (q) { return q && q.reviewSource === 'wrong-retry'; }));
    var lockCore = profile.lockCore === true || profile.mode === 'consolidate' || profile.mode === 'cooldown-reset' || profile.mode === 'hint-verify';

    // 0) 同步进行中未结课轮次的题目最新定义与热退役替换
    orig = orig.map(function (q) {
      if (!q) return q;
      var qid = q.id || q.question_id;
      if (!qid) return q;
      var latest = getNewQuestionById(qid);
      if (!latest) return q;
      if (!frozen && q.reviewSource === 'wrong-retry' && !responses[qid] && !drafts[qid] &&
          typeof latest.retire_retry_to === 'string' && latest.retire_retry_to.trim()) {
        var retiredHot = resolveRetiredRetryQuestion(latest, qid, sid, kid);
        if (retiredHot) {
          changed = true;
          return retiredHot;
        }
      }
      var oldStem = String(q.prompt || q.stem || '');
      var newStem = String(latest.prompt || latest.stem || '');
      var oldAns = String(q.answer || '');
      var newAns = String(latest.answer || '');
      var oldOpts = JSON.stringify(q.options || []);
      var newOpts = JSON.stringify(latest.options || []);
      var oldAnalysis = JSON.stringify(q.analysis || []);
      var newAnalysis = JSON.stringify(latest.analysis || []);
      var oldRubric = JSON.stringify(q.rubric || []);
      var newRubric = JSON.stringify(latest.rubric || []);
      var oldHints = JSON.stringify(q.hints || []);
      var newHints = JSON.stringify(latest.hints || []);
      var oldZhInstr = String(q.zh_instruction || '');
      var newZhInstr = String(latest.zh_instruction || '');
      var oldZhChunks = JSON.stringify(q.zh_chunks || []);
      var newZhChunks = JSON.stringify(latest.zh_chunks || []);
      var oldTier = String(q.tier || '');
      var newTier = String(latest.tier || '');
      var oldKids = JSON.stringify(q.knowledge_ids || q.tested_knowledge_ids || []);
      var newKids = JSON.stringify(latest.knowledge_ids || latest.tested_knowledge_ids || []);
      function stripTrailingHint(s) {
        return String(s || '').replace(/[（(][^）()]{2,40}[）)]\s*[。.?？]*$/, '').replace(/[。.?？\s]+$/, '');
      }
      var stemChanged = oldStem !== newStem;
      var stemMinorPolish = stemChanged && stripTrailingHint(oldStem) && stripTrailingHint(oldStem) === stripTrailingHint(newStem);
      var stemReplaced = stemChanged && !stemMinorPolish;
      // 已提交后可同步同题解析、评分细则与去提示勘误，不改题意、选项和答案。
      if (frozen && (stemReplaced || oldAns !== newAns || oldOpts !== newOpts || !responses[qid])) return q;
      var minorUpdated = !responses[qid] && !drafts[qid] && (oldAns !== newAns || oldOpts !== newOpts);
      var metaUpdated = !stemReplaced && (
        stemMinorPolish || oldRubric !== newRubric || oldTier !== newTier || oldKids !== newKids ||
        (oldAnalysis !== newAnalysis && Array.isArray(latest.analysis) && latest.analysis.length > 0) ||
        (oldHints !== newHints && Array.isArray(latest.hints) && latest.hints.length > 0) ||
        (oldZhInstr !== newZhInstr && !!newZhInstr) ||
        (oldZhChunks !== newZhChunks && Array.isArray(latest.zh_chunks) && latest.zh_chunks.length > 0)
      );
      if (stemReplaced || minorUpdated) {
        var copy = clonePlain(latest) || Object.assign({}, latest);
        if (q.reviewSource) copy.reviewSource = q.reviewSource;
        if (q.reviewExposure) copy.reviewExposure = stemReplaced ? 'unknown' : q.reviewExposure;
        if (q.reviewOwner) copy.reviewOwner = q.reviewOwner;
        if (q.isPrevRoundRetry) copy.isPrevRoundRetry = q.isPrevRoundRetry;
        if (q.replacedRetryFrom) copy.replacedRetryFrom = q.replacedRetryFrom;
        if (q.fromCrossLesson) copy.fromCrossLesson = q.fromCrossLesson;
        if (q.fromLesson) copy.fromLesson = q.fromLesson;
        if (ctx.exposureQuestions && ctx.exposureQuestions[qid]) {
          delete ctx.exposureQuestions[qid];
        }
        changed = true;
        return copy;
      }
      if (metaUpdated) {
        var synced = clonePlain(q) || Object.assign({}, q);
        if (stemMinorPolish) {
          synced.stem = latest.stem || latest.prompt;
          synced.prompt = latest.prompt || latest.stem;
        }
        if (latest.tier) synced.tier = latest.tier;
        if (latest.difficulty) synced.difficulty = latest.difficulty;
        if (Array.isArray(latest.knowledge_ids) && latest.knowledge_ids.length) synced.knowledge_ids = latest.knowledge_ids.slice();
        if (Array.isArray(latest.tested_knowledge_ids) && latest.tested_knowledge_ids.length) synced.tested_knowledge_ids = latest.tested_knowledge_ids.slice();
        if (Array.isArray(latest.rubric)) synced.rubric = clonePlain(latest.rubric) || latest.rubric.slice();
        if (Array.isArray(latest.analysis) && latest.analysis.length > 0) {
          synced.analysis = clonePlain(latest.analysis) || latest.analysis.slice();
        }
        if (Array.isArray(latest.hints) && latest.hints.length > 0) {
          synced.hints = latest.hints.slice();
        }
        if (typeof latest.zh_instruction === 'string' && latest.zh_instruction.trim()) {
          synced.zh_instruction = latest.zh_instruction;
        }
        if (Array.isArray(latest.zh_chunks) && latest.zh_chunks.length > 0) {
          synced.zh_chunks = clonePlain(latest.zh_chunks) || latest.zh_chunks.slice();
        }
        if (latest.explain != null) synced.explain = latest.explain;
        if (latest.explanation != null) synced.explanation = latest.explanation;
        if (latest.plain_explanation != null) synced.plain_explanation = latest.plain_explanation;
        changed = true;
        return synced;
      }
      return q;
    });

    if (frozen) {
      if (changed) {
        ctx.reviewQuestions = orig;
        if (global.Store && typeof Store.save === 'function') Store.save();
      }
      return ctx.reviewQuestions;
    }

    // 1) 同轮内去重
    orig.forEach(function (q) {
      if (!q) { changed = true; return; }
      var qid = q.id || q.question_id;
      var dupIdx = -1;
      for (var i = 0; i < kept.length; i++) {
        if (isSameReviewQuestion(kept[i], q)) { dupIdx = i; break; }
      }
      if (dupIdx < 0) {
        kept.push(q);
        return;
      }
      var prevId = kept[dupIdx].id || kept[dupIdx].question_id;
      var prevAnswered = !!(prevId && responses[prevId]);
      var curAnswered = !!(qid && responses[qid]);
      if (prevAnswered && curAnswered) {
        kept.push(q);
      } else if (!prevAnswered && curAnswered) {
        removed.push(kept[dupIdx]);
        kept[dupIdx] = q;
        changed = true;
      } else {
        removed.push(q);
        changed = true;
      }
    });

    function isSanitizeUnlocked(q) {
      if (q && (q.reviewSource === 'retest' || q.reviewSource === 'lesson-rotate')) {
        var tested = questionKnowledgeIds(q, kid);
        var curPos = reviewPosMap[kid];
        for (var ti = 0; ti < tested.length; ti++) {
          var tk = tested[ti];
          if (reviewAllowed[tk]) continue;
          var skInfo = getSkippedInfo(sid, tk);
          if (skInfo && skInfo.into && reviewAllowed[skInfo.into]) continue;
          var tPos = reviewPosMap[tk];
          if (curPos !== undefined && tPos !== undefined && tPos > curPos) return false;
        }
        return true;
      }
      var uInfo = questionUnlockInfo(sid, q, { mode: 'learned', allowedSet: reviewAllowed, posMap: reviewPosMap, fallbackKid: kid });
      return !!uInfo.unlocked;
    }

    // 2) 清理历史上被误判为新题但实际同源的未作答项，以及新标为超纲/越级 extension 的未作答新题
    var histQs = collectHistoryQuestions(sid, ctx);
    var filtered = [];
    kept.forEach(function (q) {
      var qid = q.id || q.question_id;
      var untouched = !(qid && responses[qid]) && !(qid && drafts[qid]);
      var isFresh = q.reviewSource !== 'wrong-retry';
      if (untouched && isFresh) {
        if ((q.reviewSource === 'qbank5' || q.reviewSource === 'routed-synthesis') &&
            histQs.some(function (hq) { return isSameReviewQuestion(hq, q); })) {
          removed.push(q);
          changed = true;
          return;
        }
        if (!isSanitizeUnlocked(q)) {
          removed.push(q);
          changed = true;
          return;
        }
        if (lockCore && (questionTier(q) === 'extension' || q.reviewSource === 'routed-synthesis')) {
          removed.push(q);
          changed = true;
          return;
        }
      }
      filtered.push(q);
    });
    kept = filtered;

    // 2b) 未作答旧题轮换 / physics-check 自动热升级
    var hasUntouchedUpgradable = kept.some(function (q) {
      var qid = q && (q.id || q.question_id);
      return q && (q.reviewSource === 'lesson-rotate' || q.reviewSource === 'physics-check') && !(qid && responses[qid]) && !(qid && drafts[qid]);
    });
    var cands = (changed || hasUntouchedUpgradable) ? buildReviewQuestions(sid, kid, ctx) : null;
    if (hasUntouchedUpgradable && Array.isArray(cands) && cands.length) {
      var coreFreshCands = cands.filter(function (c) {
        return c && (c.reviewSource === 'retest' || c.reviewSource === 'qbank5' || c.reviewSource === 'routed-synthesis');
      });
      var allFreshCands = cands.filter(function (c) {
        return c && (c.reviewSource === 'retest' || c.reviewSource === 'qbank5' || c.reviewSource === 'routed-synthesis' || c.reviewSource === 'physics-check');
      });
      for (var ki = 0; ki < kept.length; ki++) {
        var item = kept[ki];
        var itemId = item && (item.id || item.question_id);
        if (!item || (item.reviewSource !== 'lesson-rotate' && item.reviewSource !== 'physics-check') || (itemId && responses[itemId]) || (itemId && drafts[itemId])) continue;
        var poolForItem = item.reviewSource === 'physics-check' ? coreFreshCands : allFreshCands;
        var replacement = null;
        for (var fi = 0; fi < poolForItem.length; fi++) {
          var fc = poolForItem[fi];
          if (!kept.some(function (x) { return isSameReviewQuestion(x, fc); }) &&
              !removed.some(function (x) { return isSameReviewQuestion(x, fc); })) {
            replacement = fc;
            break;
          }
        }
        if (replacement) {
          removed.push(item);
          kept[ki] = replacement;
          changed = true;
        }
      }
    }
    if (!changed) return orig;

    // 3) 若移除了重复/超纲/越级题且题量不足，用干净候选补齐
    cands = cands || buildReviewQuestions(sid, kid, ctx);
    var desired = Math.max(1, Math.min(orig.length, cands.length));
    for (var ci = 0; ci < cands.length && kept.length < desired; ci++) {
      var cand = cands[ci];
      if (!cand) continue;
      if (kept.some(function (x) { return isSameReviewQuestion(x, cand); })) continue;
      if (removed.some(function (x) { return isSameReviewQuestion(x, cand); })) continue;
      kept.push(cand);
    }
    ctx.reviewQuestions = kept;
    if (global.Store && typeof Store.save === 'function') Store.save();
    return kept;
  }

  function configure(deps) {
    if (deps && typeof deps === 'object') {
      Object.keys(deps).forEach(function (k) {
        if (deps[k] !== undefined) _deps[k] = deps[k];
      });
    }
    return api;
  }

  function attach(SubjectsObj, deps) {
    if (deps && typeof deps === 'object') configure(deps);
    var target = SubjectsObj || global.Subjects;
    if (target && typeof target === 'object') {
      _deps.Subjects = target;
      target.questionTier = questionTier;
      target.questionUnlockInfo = questionUnlockInfo;
      target.unlockedSynthesisPool = unlockedSynthesisPool;
      target.projectQBank5Question = projectQBank5Question;
      target.buildReviewQuestions = buildReviewQuestions;
      target.sanitizeReviewQuestions = sanitizeReviewQuestions;
      target.physicsCheckQuestionById = physicsCheckQuestionById;
      target.resolveQuestionInHistory = resolveQuestionInHistory;
      target.resolveAnyQuestionById = resolveAnyQuestionById;
    }
    return api;
  }

  var api = {
    configure: configure,
    attach: attach,
    questionTier: questionTier,
    isCoreQuestion: isCoreQuestion,
    questionUnlockInfo: questionUnlockInfo,
    unlockedSynthesisPool: unlockedSynthesisPool,
    isSelfContainedQBank5Question: isSelfContainedQBank5Question,
    projectQBank5Question: projectQBank5Question,
    isFujianPaperQuestion: isFujianPaperQuestion,
    projectPhysicsCheckQuestion: projectPhysicsCheckQuestion,
    physicsCheckQuestionsForLesson: physicsCheckQuestionsForLesson,
    physicsCheckQuestionById: physicsCheckQuestionById,
    resolveQuestionInHistory: resolveQuestionInHistory,
    resolveAnyQuestionById: resolveAnyQuestionById,
    collectHistoryQuestions: collectHistoryQuestions,
    isSameReviewQuestion: isSameReviewQuestion,
    normalizeRetryQuestion: normalizeRetryQuestion,
    resolveRetiredRetryQuestion: resolveRetiredRetryQuestion,
    orderEnglishReviewStaircase: orderEnglishReviewStaircase,
    buildReviewQuestions: buildReviewQuestions,
    sanitizeReviewQuestions: sanitizeReviewQuestions
  };

  global.ReviewSelector = api;
  if (global.Subjects && typeof global.Subjects === 'object') {
    attach(global.Subjects, null);
  }
})(typeof window !== 'undefined' ? window : globalThis);
