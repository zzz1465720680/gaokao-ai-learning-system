/* ==========================================================================
   engine.js — 统计与学习逻辑层（纯函数 + 状态读写，不碰 DOM）
   负责：今天/进度 / 任务打卡 / 间隔复习 / 能力评分 / 错误模式识别 /
         学习状态 / 阶段测试 / Change Log / 报告生成
   数据来源全部来自 Store（学生数据）+ COURSE/DAILY_PLANS（课程数据）。
   ========================================================================== */
(function (global) {
  'use strict';

  var COURSE = global.COURSE;
  var PLANS = global.DAILY_PLANS;
  var DAYS = PLANS.days;
  var TOTAL = DAYS.length;

  /* =======================  基础索引  ======================= */
  var byNum = {}, listeningTaskIds = {};
  DAYS.forEach(function (d) {
    byNum[d.day] = d;
    (d.blocks || []).forEach(function (b) {
      (b.tasks || []).forEach(function (t) {
        // Some old contracts call second-block listening/shadowing "reading".
        // Use the original plan, without hiding mixed exam or strategy tasks.
        if (b.module === 'G' || (b.kind === 'second' && /听力|跟读/.test(t.text || ''))) listeningTaskIds[t.id] = true;
      });
    });
  });

  function day(n) { return byNum[clampDay(n)]; }
  function clampDay(n) { n = parseInt(n, 10) || 1; return Math.max(1, Math.min(TOTAL, n)); }
  function allDays() { return DAYS; }
  function totalDays() { return TOTAL; }

  function todayNum() {
    var s = Store.get().settings;
    if (s.todayOverride) return clampDay(s.todayOverride);
    var one = parseDate(s.dayOne || COURSE.system.dayOne);
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var diff = Math.round((now - one) / 86400000) + 1;
    return clampDay(diff);
  }
  function today() { return day(todayNum()); }

  function parseDate(str) {
    var p = String(str).split('-');
    return new Date(+p[0], (+p[1]) - 1, +p[2]);
  }
  function daysToExam() {
    var t = today();
    return Math.round((parseDate(t.date) - parseDate(today().date)) / 86400000) + (TOTAL - t.day);
  }
  function fmtDate(str) { var p = String(str).split('-'); return p[1] + '-' + p[2]; }

  /* =======================  任务与完成度  ======================= */
  function taskKey(d, taskId) { return 'd' + d + '-' + taskId; }

  // Apply the daily preference to both source tasks and previously generated lessons.
  // Do not rewrite the source plan or delete paused lessons, answers and records.
  function dailyKnowledgeEnabled(id) {
    var settings = Store.get().settings;
    var essentialVoc = global.UNIFIED_LESSONS && UNIFIED_LESSONS.curriculum &&
      UNIFIED_LESSONS.curriculum.english && UNIFIED_LESSONS.curriculum.english.essential_vocab;
    var allowVoc = !/^VOC-/.test(id) || settings.dailyVocabulary === true ||
      (Array.isArray(essentialVoc) && essentialVoc.indexOf(id) >= 0);
    return allowVoc && (!/^LISTEN-/.test(id) || settings.dailyListening === true);
  }
  function dailyTaskEnabled(t) {
    var settings = Store.get().settings, id = t.source_task_id || t.id, c = (global.TASK_CONTRACTS || {})[id] || {};
    // Source bindings may mix vocabulary with an active lesson. Fresh builds filter
    // them; saved snapshots remain intact and are available through history.
    var binding = global.COURSE_CONTENT && COURSE_CONTENT.day_bindings[id];
    var kids = t.knowledge_ids || (binding && binding.knowledge_ids) || [];
    if (t.task_id && kids.some(function(k){return !dailyKnowledgeEnabled(k);})) return false;
    if (!t.task_id && kids.length && kids.every(function(k){return !dailyKnowledgeEnabled(k);})) return false;
    if (settings.dailyListening !== true && (listeningTaskIds[id] || t.task_type === 'listening' || c.task_type === 'listening' || t.block_kind === 'listening')) return false;
    return settings.dailyVocabulary === true || (t.task_type !== 'vocabulary' && c.task_type !== 'vocabulary' && t.block_kind !== 'vocab' &&
      !(t.word_ids || []).length && !['explicit_word_rows', 'due_word_review', 'vocab_probe'].includes(t.generation_method || c.generation_method) &&
      !['d1-b1-t1', 'd5-b1-t0', 'd76-b1-t1'].includes(id));
  }

  function isDone(dNum, taskId) {
    var legacy=Store.get().taskState[taskKey(dNum,taskId)];
    if(legacy && legacy.done && legacy.source!=='lesson')return true;
    var lesson = Store.get().lessons[String(dNum)];
    var task = lesson && (lesson.tasks || []).find(function(t) { return t.source_task_id === taskId; });
    if (task) return task.status === 'COMPLETED';
    var st = Store.get().taskState[taskKey(dNum, taskId)];
    return !!(st && st.done);
  }
  function toggleTask(dNum, taskId, force) {
    return isDone(dNum, taskId);
    /* 旧打卡入口只读，学习进度由课程提交派生。 */
    var S = Store.get();
    var k = taskKey(dNum, taskId);
    var cur = S.taskState[k];
    var next = (force === undefined) ? !(cur && cur.done) : !!force;
    if (next) S.taskState[k] = { done: true, at: new Date().toISOString() };
    else delete S.taskState[k];
    refreshDayLog(dNum);
    updateStreak();
    Store.save(true);
    return next;
  }

  function dayStats(dNum) {
    var d = day(dNum);
    if (!d) return { total: 0, done: 0, pct: 0, minutes: 0, doneMinutes: 0 };
    var total = 0, done = 0, minutes = 0, doneMinutes = 0;
    d.blocks.forEach(function (b) {
      b.tasks.forEach(function (t) {
        var saved=Store.get().lessons[String(dNum)],actual=saved && (saved.tasks || []).find(function(x){return x.source_task_id===t.id;});
        if (!dailyTaskEnabled(actual || t)) return;
        total++; minutes += t.minutes || 0;
        if (isDone(dNum, t.id)) { done++; doneMinutes += (((Store.get().taskState[taskKey(dNum, t.id)] || {}).actual_seconds || 0) / 60); }
      });
    });
    return {
      total: total, done: done, minutes: minutes, doneMinutes: doneMinutes,
      pct: total ? Math.round(done / total * 100) : 0
    };
  }

  /** 完成度 → 自动写入 studyLogs（§29 studyLogs） */
  function refreshDayLog(dNum) {
    var S = Store.get();
    var st = dayStats(dNum);
    var rec = S.dayLogs[String(dNum)] || {};
    rec.completedTasks = st.done;
    rec.totalTasks = st.total;
    rec.doneMinutes = st.doneMinutes;
    rec.plannedMinutes = st.minutes;
    rec.at = new Date().toISOString();
    S.dayLogs[String(dNum)] = rec;
    return rec;
  }

  function logDay(dNum, patch) {
    var S = Store.get();
    var k = String(dNum);
    S.dayLogs[k] = Object.assign({}, S.dayLogs[k] || {}, patch, { at: new Date().toISOString() });
    if (patch.minutes != null) S.dayLogs[k].minutes = patch.minutes;
    updateStreak();
    Store.save();
    return S.dayLogs[k];
  }

  /** 学习状态：完成 / 部分 / 未完成 / 未来 */
  function dayKind(dNum) {
    var t = todayNum();
    if (dNum > t) return 'future';
    var st = dayStats(dNum);
    if (st.done === 0) return 'miss';
    if (st.done >= st.total) return 'done';
    return 'part';
  }

  /* =======================  连续学习天数  ======================= */
  function updateStreak() {
    var S = Store.get();
    var cur = 0, best = S.streak.best || 0;
    var t = todayNum();
    var firstDoneDay = 0;
    for (var n = t; n >= 1; n--) {
      var st = dayStats(n);
      if (st.done > 0) {
        if (!firstDoneDay) firstDoneDay = n;
        cur++;
      } else if (n !== t) break;      // 今天未开始时允许从昨天续
      else if (n === t) continue;
      if (cur > 0 && st.done === 0) break;
    }
    S.streak.current = cur;
    S.streak.best = Math.max(best, cur);
    var last = S.streak.lastStudyDate;
    if (firstDoneDay) {
      last = byNum[firstDoneDay].date;
    } else {
      for (var m = t - 2; m >= 1; m--) { if (dayStats(m).done > 0) { last = byNum[m].date; break; } }
    }
    S.streak.lastStudyDate = last || '';
    return S.streak;
  }

  /* =======================  总体进度  ======================= */
  function overall() {
    var t = todayNum();
    var elapsed = 0, elapsedDone = 0, future = 0;
    var totalTasks = 0, doneTasks = 0, studyMinutes = 0;
    DAYS.forEach(function (d) {
      var st = dayStats(d.day);
      totalTasks += st.total; doneTasks += st.done;
      studyMinutes += (Store.get().dayLogs[String(d.day)] || {}).minutes || 0;
      if (d.day <= t) { elapsed++; if (st.done > 0) elapsedDone++; }
      else future++;
    });
    var examDay = byNum[TOTAL].day;
    return {
      dayNum: t, dayObj: day(t), total: TOTAL, future: future, elapsed: elapsed,
      elapsedDone: elapsedDone,
      taskPct: totalTasks ? Math.round(doneTasks / totalTasks * 100) : 0,
      doneTasks: doneTasks, totalTasks: totalTasks,
      studyMinutes: studyMinutes,
      daysLeft: TOTAL - t,
      planPct: Math.round(t / TOTAL * 100),
      version: Store.get().meta.planVersion
    };
  }

  function phaseProgress() {
    var t = todayNum();
    return COURSE.phases.map(function (p) {
      var range = COURSE.phaseDayRange[String(p.id)];
      var a = range[0], b = range[1];
      var tasks = 0, done = 0;
      for (var n = a; n <= b; n++) {
        var st = dayStats(n); tasks += st.total; done += st.done;
      }
      var status = t < a ? 'future' : (t > b ? 'done' : 'current');
      return {
        id: p.id, nameCn: p.nameCn, nameEn: p.nameEn, weeks: p.weeks, days: p.days,
        goal: p.goal, assessment: p.assessment, passing: p.passing, remediation: p.remediation,
        from: a, to: b, pct: tasks ? Math.round(done / tasks * 100) : 0,
        doneTasks: done, totalTasks: tasks, status: status
      };
    });
  }

  /** Master Plan 是否被改动过（Level 4） */
  function planVersion() {
    var S = Store.get();
    var l4 = S.changeLogs.filter(function (c) { return c.level === 4; });
    return { version: S.meta.planVersion, l4Count: l4.length, l4: l4 };
  }

  /* =======================  间隔复习引擎（§11）  ======================= */
  function intervals() { return COURSE.reviewIntervals.concat(); }

  function addDays(dateStr, n) {
    var d = parseDate(dateStr); d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  }

  function addReview(item) {
    var S = Store.get();
    var iv = intervals();
    var rec = Object.assign({
      id: Store.uid('rv'),
      kind: 'knowledge',            // knowledge | wrongQuestion | unit
      title: '',
      module: '',
      unitId: '',
      wrongId: '',
      intervalIdx: 0,
      streakCorrect: 0,
      streakWrong: 0,
      addedDate: today().date,
      dueDate: today().date,
      history: [],
      state: 'LEARNING'
    }, item);
    rec.dueDate = item.dueDate || addDays(today().date, iv[rec.intervalIdx] || 0);
    var same = S.reviewQueue.find(function(r) { return r.kind === rec.kind && (rec.kbId ? r.kbId === rec.kbId : rec.wrongId && r.wrongId === rec.wrongId) && (r.purpose || 'review') === (rec.purpose || 'review'); });
    if (same) return same;
    S.reviewQueue.push(rec);
    Store.save();
    return rec;
  }

  /** 自评复习：q 0–5（>=4 已理解 / 3 不稳定 / <=2 错误），只调整复习安排。 */
  function gradeReview(id, q) {
    var S = Store.get();
    var r = S.reviewQueue.filter(function (x) { return x.id === id; })[0];
    if (!r) return null;
    var iv = intervals();
    r.history.push({ date: today().date, q: q });
    if (q >= 4) {
      r.streakWrong = 0; r.streakCorrect++;
      r.intervalIdx = Math.min(iv.length - 1, r.intervalIdx + (r.streakCorrect >= 2 ? 2 : 1));
      r.state = r.intervalIdx >= 4 ? 'MASTERED' : 'REVIEW';
    } else if (q === 3) {
      r.streakCorrect = 0;
      r.state = 'UNSTABLE';
    } else {
      r.streakCorrect = 0; r.streakWrong++;
      r.intervalIdx = Math.max(0, r.intervalIdx - 1);
      r.state = r.streakWrong >= 2 ? 'REINFORCEMENT' : 'WEAK';
    }
    var step = iv[r.intervalIdx] || 1;
    r.dueDate = addDays(today().date, step);
    r.selfReported = true;
    // Both review entry points update the same wrong-question record before
    // the immediate save below, with one history row and one scheduling rule.
    var wrong = r.wrongId && S.wrongQuestions.find(function (w) { return w.id === r.wrongId; });
    if (wrong) {
      wrong.reviewTimes = (wrong.reviewTimes || []).concat([{ date: today().date, q: q }]);
      wrong.mastered = q >= 4;
      wrong.selfReported = true;
      wrong.nextReview = r.dueDate;
    }
    // 同步知识点状态（若该复习项绑定了 Knowledge ID，则写回知识库状态）
    if (r.kbId && KB_BY_ID[r.kbId]) {
      setKnowledgeState('KB:' + r.kbId, r.state, '自评复习 q=' + q + ' · ' + today().date,
        r.module, (KB_BY_ID[r.kbId].unitIds || [])[0] || '');
    } else if (r.module) {
      var key = r.skillId || r.unitId || (r.module + ':' + r.title);
      setKnowledgeState(key, r.state, '自评复习 q=' + q + ' · ' + today().date, r.module, r.unitId);
    }
    if (wrong) {
      setKnowledgeState(wrong.knowledgePoint || wrong.unitId || (wrong.module + ':' + wrong.id),
        q >= 4 ? 'MASTERED' : (q === 3 ? 'UNSTABLE' : 'WEAK'),
        '错题自评复习 q=' + q + ' · ' + today().date, wrong.module, wrong.unitId);
    }
    Store.save(true);
    return r;
  }

  function dueReviews(dateStr) {
    var d = dateStr || today().date;
    return Store.get().reviewQueue.filter(function (r) { return r.dueDate <= d; })
      .sort(function (a, b) { return a.dueDate < b.dueDate ? -1 : 1; });
  }
  function upcomingReviews(daysAhead) {
    var d = addDays(today().date, daysAhead || 7);
    return Store.get().reviewQueue.filter(function (r) { return r.dueDate > today().date && r.dueDate <= d; })
      .sort(function (a, b) { return a.dueDate < b.dueDate ? -1 : 1; });
  }
  function reviewStats() {
    var S = Store.get();
    var q = S.reviewQueue;
    var due = dueReviews().length;
    var mastered = q.filter(function (r) { return r.state === 'MASTERED'; }).length;
    var reinforce = q.filter(function (r) { return r.state === 'REINFORCEMENT'; }).length;
    return { total: q.length, due: due, mastered: mastered, reinforcement: reinforce };
  }

  /* =======================  知识点掌握状态（§33）  ======================= */
  function setKnowledgeState(key, state, evidence, module, unitId) {
    var S = Store.get();
    var rec = S.knowledgeState[key] || { state: 'NOT_STARTED', evidence: [] };
    rec.state = state;
    rec.module = module || rec.module || '';
    rec.unitId = unitId || rec.unitId || '';
    rec.updatedAt = new Date().toISOString();
    if (evidence) rec.evidence = (rec.evidence || []).concat([evidence]).slice(-12);
    S.knowledgeState[key] = rec;
    return rec;
  }
  function getKnowledgeState(key) {
    return Store.get().knowledgeState[key] || { state: 'NOT_STARTED', evidence: [] };
  }
  function knowledgeCounts() {
    var S = Store.get(), c = {};
    COURSE.masteryStates.forEach(function (m) { c[m.id] = 0; });
    Object.keys(S.knowledgeState).forEach(function (k) {
      var s = S.knowledgeState[k].state;
      c[s] = (c[s] || 0) + 1;
    });
    return c;
  }

  /* =======================  错题数据库（§12）  ======================= */
  function addWrong(q) {
    var S = Store.get();
    var rec = Object.assign({
      id: Store.uid('wq'),
      date: today().date,
      day: todayNum(),
      module: 'D',
      unitId: '',
      source: '',
      questionText: '', questionId:'', question_id:'', attempt_id:'',
      myAnswer: '',
      correctAnswer: '',
      errorType: 'Other',
      topic: '',
      knowledgePoint: '',
      reason: '',
      correctThinking: '',
      solution: '',
      similar: '',
      reviewTimes: [],
      nextReview: '',
      mastered: false,
      tags: []
    }, q);
    S.wrongQuestions.unshift(rec);
    // 自动进入复习队列
    if (!rec.mastered) {
      addReview({
        kind: 'wrongQuestion', title: (rec.questionText || '错题').slice(0, 40),
        module: rec.module, unitId: rec.unitId, wrongId: rec.id,
        intervalIdx: 0, state: 'WEAK'
      });
    }
    // 若绑定了 Knowledge ID：知识点状态置为 WEAK，并加入复习队列
    if (rec.kbId && KB_BY_ID[rec.kbId] && rec.assessment_trust !== 'trial') {
      setKbState(rec.kbId, 'WEAK', '错题记录 · ' + rec.date);
      kbToReview(rec.kbId, 'WEAK');
    }
    Store.save(true);
    return rec;
  }
  function updateWrong(id, patch) {
    var S = Store.get();
    var i = S.wrongQuestions.findIndex(function (x) { return x.id === id; });
    if (i < 0) return null;
    Object.assign(S.wrongQuestions[i], patch);
    Store.save();
    return S.wrongQuestions[i];
  }
  function removeWrong(id) {
    var S = Store.get();
    S.wrongQuestions = S.wrongQuestions.filter(function (x) { return x.id !== id; });
    S.reviewQueue = S.reviewQueue.filter(function (r) { return r.wrongId !== id; });
    Store.save();
  }
  function wrongByModule() {
    var c = {};
    COURSE.modules.forEach(function (m) { c[m.id] = 0; });
    Store.get().wrongQuestions.forEach(function (w) { c[w.module] = (c[w.module] || 0) + 1; });
    return c;
  }
  function wrongByErrorType() {
    var c = {};
    Store.get().wrongQuestions.forEach(function (w) { c[w.errorType] = (c[w.errorType] || 0) + 1; });
    return c;
  }

  /* =======================  错误模式识别（§13）  ======================= */
  /**
   * 从最近 windowDays 的错题中寻找"稳定薄弱点"：
   * 同一知识点出现 >= minCount 次即判定为模式，而非偶然错误。
   */
  function errorPatterns(opts) {
    opts = opts || {};
    var minCount = opts.minCount || 3;
    var recent = opts.recent || 30;   // 最近 N 道错题
    var pool = Store.get().wrongQuestions.slice(0, recent);
    var groups = {};
    pool.forEach(function (w) {
      var key = (w.knowledgePoint || w.topic || w.unitId || '未标注');
      var g = groups[key] || (groups[key] = {
        key: key, module: w.module, count: 0, ids: [],
        errorTypes: {}, unitId: w.unitId
      });
      g.count++;
      g.ids.push(w.id);
      g.errorTypes[w.errorType] = (g.errorTypes[w.errorType] || 0) + 1;
    });
    var list = Object.keys(groups).map(function (k) { return groups[k]; })
      .sort(function (a, b) { return b.count - a.count; });
    list.forEach(function (g) {
      g.stable = g.count >= minCount;
      g.topError = Object.keys(g.errorTypes).sort(function (a, b) { return g.errorTypes[b] - g.errorTypes[a]; })[0];
      g.judgement = g.stable
        ? '这不是偶然错误，而是稳定的知识薄弱点'
        : '样本不足，继续观察（需 ≥' + minCount + ' 次才判定为稳定薄弱点）';
    });
    return { windowSize: recent, poolSize: pool.length, patterns: list, stable: list.filter(function (g) { return g.stable; }) };
  }

  /* =======================  能力评分（§14/§15）  ======================= */
  function confidenceLabel(n) { return n >= 6 ? 'High' : (n >= 3 ? 'Medium' : 'Low'); }

  function setSkill(id, score, evidence) {
    var S = Store.get();
    var rec = S.skillScores[id] || { score: 55, confidence: 'Low', history: [], evidence: [] };
    rec.score = Math.max(0, Math.min(100, Math.round(score)));
    rec.history = (rec.history || []).concat([{ date: today().date, score: rec.score }]);
    if (evidence) rec.evidence = (rec.evidence || []).concat([evidence]).slice(-14);
    // Text or a manual score has no source identity and cannot add a sample.
    rec.confidence = 'Low';
    rec.confidenceSource = 'LEGACY_OR_SELF_REPORT';
    if (rec.recordedResults && rec.recordedResults.version === 1) {
      rec.recordedResults.legacyScore = rec.score;
      if (evidence) rec.recordedResults.legacyEvidence.push(evidence);
    }
    S.skillScores[id] = rec;
    return rec;
  }

  // Last saved row wins for a repeated ID. Different IDs with the same score
  // remain different observations; legacy text and ID-less rows are preserved
  // in their original stores but cannot establish a distinct source.
  function scoreSources(rows, type, valueOf, maximum, module) {
    var seen = new Set(), out = [];
    rows.slice().reverse().forEach(function (row) {
      if (!row || !['string', 'number'].includes(typeof row.id) || !String(row.id).trim()) return;
      var key = type + ':' + String(row.id);
      if (seen.has(key)) return;
      seen.add(key);
      // A source moved to another module no longer belongs to its old module.
      if (module && row.module !== module) return;
      var value = valueOf(row);
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > maximum) return;
      out.push({ sourceKey: key, sourceType: type, sourceId: row.id,
        date: typeof row.date === 'string' ? row.date : '', value: value, score: value / maximum * 100 });
    });
    return out.reverse();
  }

  function recordedSkill(id, sources, describe, rollingAverage) {
    var S = Store.get(), rec = S.skillScores[id];
    // An empty or partial score entry must not manufacture a projection for
    // untouched dimensions. An existing projection still rebuilds to empty
    // when its last source is removed, restoring its saved legacy baseline.
    if (!sources.length && !(rec && rec.recordedResults && rec.recordedResults.version === 1)) return rec;
    rec = rec || { score: 55, confidence: 'Low', history: [], evidence: [] };
    if (!rec.recordedResults || rec.recordedResults.version !== 1) {
      rec.recordedResults = { version: 1, legacyScore: rec.score, legacyEvidence: (rec.evidence || []).slice() };
    } else {
      // Merge imports may append old explanatory notes after the first
      // projection. Keep those additions without turning generated notes
      // into permanent legacy evidence when their result source is removed.
      var previous = rec.recordedResults.projectedEvidence || (rec.sourceEvidence || []).map(describe).slice(-14);
      var accounted = rec.recordedResults.legacyEvidence.concat(previous);
      (rec.evidence || []).forEach(function (note) {
        var index = accounted.findIndex(function (known) { return JSON.stringify(known) === JSON.stringify(note); });
        if (index >= 0) accounted.splice(index, 1);
        else rec.recordedResults.legacyEvidence.push(note);
      });
    }
    // Rebuild only owned projections. Unknown historical rows and fields stay
    // intact, and remain distinct from the count of identifiable result records.
    var history = sources.map(function (source, index) {
      var window = rollingAverage ? sources.slice(Math.max(0, index - 4), index + 1) : [source];
      return { date: source.date, score: Math.round(window.reduce(function (sum, row) { return sum + row.score; }, 0) / window.length),
        derivation: 'RECORDED_RESULTS_V1', sourceKey: source.sourceKey };
    });
    rec.history = (rec.history || []).filter(function (row) { return !row || row.derivation !== 'RECORDED_RESULTS_V1'; }).concat(history);
    rec.sourceEvidence = sources;
    rec.recordedResults.projectedEvidence = sources.slice(-14).map(describe);
    rec.evidence = rec.recordedResults.legacyEvidence.concat(rec.recordedResults.projectedEvidence);
    rec.score = history.length ? history[history.length - 1].score : rec.recordedResults.legacyScore;
    rec.confidence = confidenceLabel(sources.length);
    rec.confidenceSource = 'DISTINCT_RECORDED_RESULTS';
    S.skillScores[id] = rec;
    return rec;
  }

  /** 从有来源编号的成绩记录重建统计；记录数量不等于独立测评或掌握。 */
  function recomputeSkills() {
    var S = Store.get();
    var map = { A: 'Vocabulary', B: 'Grammar', C: 'Reading', D: 'Cloze', E: 'GrammarFilling', F: 'Writing', G: 'Listening' };
    Object.keys(map).forEach(function (mid) {
      var sources = scoreSources(S.practiceLogs, 'practice', function (p) { return p.accuracy; }, 100, mid);
      recordedSkill(map[mid], sources, function (row) { return '练习记录 ' + row.sourceId + ' · 模块 ' + mid + ' 正确率 ' + row.value + '%'; }, true);
    });
    recordedSkill('Accuracy', scoreSources(S.tests, 'test', function (t) { return t.scores && t.scores.objective; }, 110),
      function (row) { return '测试记录 ' + row.sourceId + ' · 客观题 ' + row.value + '/110'; });
    recordedSkill('TestStrategy', scoreSources(S.tests, 'test', function (t) { return t.scores && t.scores.total; }, 150),
      function (row) { return '测试记录 ' + row.sourceId + ' · 总分 ' + row.value + '/150'; });
    return S.skillScores;
  }

  function skillRadar() {
    var S = Store.get();
    return COURSE.skillDimensions.map(function (d) {
      var r = S.skillScores[d.id] || { score: 55, confidence: 'Low', history: [] };
      return { id: d.id, nameCn: d.nameCn, score: r.score, confidence: r.confidence, history: r.history || [] };
    });
  }

  /* =======================  学习状态（§20，含明确判断标准）  ======================= */
  /** Separate days with activity from the proportion of actual English plan tasks completed. */
  function recentActivity(daysBack) {
    var t = todayNum(), n = 0, done = 0, total = 0, studyDays = 0;
    for (var i = 0; i < (daysBack || 7); i++) {
      var d = t - 1 - i;            // 从昨天开始
      if (d < 1) break;
      var st = dayStats(d); n++; total += st.total; done += st.done;
      if (st.done > 0 || (Store.get().dayLogs[String(d)] || {}).minutes > 0 || Store.get().question_attempts.some(function(a){return a.day === d && a.submitted;})) studyDays++;
    }
    return { days: n, studyDays: studyDays, done: done, total: total, taskRate: total ? Math.round(done / total * 100) : null };
  }
  function recentCompletion(daysBack) {
    return recentActivity(daysBack).taskRate;
  }
  function historyDays() { return Math.min(todayNum() - 1, 7); }
  function consecutiveMissed() {
    var t = todayNum(), c = 0;
    for (var d = t - 1; d >= 1; d--) { if (dayStats(d).done === 0) c++; else break; }
    return c;
  }
  function lastTestScore() {
    var ts = Store.get().tests;
    for (var i = ts.length - 1; i >= 0; i--) if (ts[i].scores && ts[i].scores.total != null) return ts[i];
    return null;
  }

  function studyStatus() {
    var t = todayNum();
    var compl7 = recentCompletion(7);
    var compl3 = recentCompletion(3);
    var missed = consecutiveMissed();
    var pat = errorPatterns({ minCount: 3 });
    var lt = lastTestScore();
    var milestone = milestoneForDay(t);
    var reasons = [], status;

    var lowTest = false;
    if (lt && milestone && lt.scores.total != null) {
      lowTest = (milestone.total - lt.scores.total) >= 3;
    }
    var hasStableWeak = pat.stable.length > 0;
    var hist = historyDays();

    // 历史不足时不判定落后/领先（避免第 1 天就显示"落后"）
    if (hist < 3) {
      return {
        status: 'ON_TRACK', nameCn: '正常',
        reasons: [hist === 0
          ? '系统刚起步：完成今天的任务即可建立第一天记录'
          : '数据积累中（已有 ' + hist + ' 天历史，满 3 天后开始判定领先/落后）'],
        recent7: (compl7 == null ? 0 : compl7), recent3: (compl3 == null ? 0 : compl3),
        missed: 0, patterns: pat, lastTest: lt, milestone: milestone, insufficient: true
      };
    }

    if (missed >= 3 || (compl7 != null && compl7 < 60)) {
      status = 'BEHIND';
      reasons.push('连续 ' + missed + ' 天未完成' );
      if (compl7 != null) reasons.push('近 7 天完成率 ' + compl7 + '%（<60% 判为 BEHIND）');
    } else if (lowTest || hasStableWeak) {
      status = 'AT_RISK';
      if (lowTest) reasons.push('最近测试 ' + lt.scores.total + ' 分，低于里程碑 ' + milestone.total + ' 分 ≥3 分');
      if (hasStableWeak) reasons.push('出现稳定薄弱点：' + pat.stable.slice(0, 2).map(function (g) { return g.key + '×' + g.count; }).join('、'));
    } else if (compl3 >= 70 && Store.get().changeLogs.some(function (c) { return c.recovery; })) {
      status = 'RECOVERY';
      reasons.push('近 3 天完成率 ' + compl3 + '%（≥70% 判为恢复中）');
    } else if (compl7 >= 95) {
      status = 'AHEAD';
      reasons.push('近 7 天完成率 ' + compl7 + '%（≥95% 判为 AHEAD）');
    } else if (compl7 >= 80) {
      status = 'ON_TRACK';
      reasons.push('近 7 天完成率 ' + compl7 + '%（≥80% 判为 ON_TRACK）');
    } else {
      status = 'ON_TRACK';
      reasons.push('近 7 天完成率 ' + compl7 + '%（60–79%，正常区间下沿）');
    }
    if (compl7 >= 80 && status !== 'AHEAD' && !hasStableWeak && !lowTest && missed < 3) status = 'ON_TRACK';

    var meta = COURSE.studyStatus.filter(function (s) { return s.id === status; })[0] || { nameCn: status };
    return { status: status, nameCn: meta.nameCn, reasons: reasons,
             recent7: compl7, recent3: compl3, missed: missed, patterns: pat,
             lastTest: lt, milestone: milestone };
  }

  function milestoneForDay(n) {
    var list = COURSE.milestones.filter(function (m) { return m.day <= n; });
    var future = COURSE.milestones.filter(function (m) { return m.day > n; });
    return future[0] || list[list.length - 1] || null;
  }

  /* =======================  提前完成 / 落后机制（§18/§19）  ======================= */
  function paceAdvice() {
    var s = studyStatus();
    var t = todayNum();
    var adv = [];
    if (s.status === 'AHEAD') {
      adv.push({ type: 'ahead', text: '已明显领先：可提前解锁后续 Unit、增加难度与高考真题比例、增加综合训练（须先检查前置知识已满足）。' });
    }
    if (s.status === 'BEHIND') {
      adv.push({ type: 'behind', text: '已落后：不要把所有任务堆到下一天。减少非核心任务、保留核心任务（词汇 / 完形 / 续写 / 错题）、重新分配未来时间。' });
    }
    if (s.status === 'AT_RISK') {
      adv.push({ type: 'risk', text: '存在风险：针对稳定薄弱点提高权重、增加相关训练、缩短复习周期，只做局部调整。' });
    }
    if (s.missed >= 1 && s.missed < 3) {
      adv.push({ type: 'warn', text: '已有 ' + s.missed + ' 天未完成，连续 3 天将触发落后机制，请优先完成核心任务。' });
    }
    return adv;
  }

  /* =======================  测试系统（§16）  ======================= */
  function addTest(t) {
    var S = Store.get();
    var scoreDefaults = { listening: null, reading: null, cloze: null, filling: null, writing: null, objective: null, total: null };
    var rec = Object.assign({
      id: Store.uid('t'),
      date: today().date, day: todayNum(),
      type: 'practice',                       // practice | weekly | stage | mock
      name: '', phase: null,
      scores: scoreDefaults,
      target: { objective: null, writing: null, total: null },
      pass: null, note: '', remediation: ''
    }, t);
    rec.scores = Object.assign({}, scoreDefaults, rec.scores);
    Object.keys(scoreDefaults).forEach(function (k) {
      if (rec.scores[k] == null || rec.scores[k] === '') rec.scores[k] = null;
    });
    if (rec.scores.objective == null) {
      var s = rec.scores;
      if (s.listening != null && s.reading != null && s.cloze != null && s.filling != null) {
        rec.scores.objective = s.listening + s.reading + s.cloze + s.filling;
      }
    }
    if (rec.scores.total == null && rec.scores.objective != null && rec.scores.writing != null) {
      rec.scores.total = rec.scores.objective + rec.scores.writing;
    }
    if (rec.pass == null && rec.target && rec.target.total != null && rec.scores.total != null) {
      rec.pass = rec.scores.total >= rec.target.total;
      if (!rec.pass) rec.remediation = '进入 Remediation Mode：仅局部调整（对应 Unit 加练 / 延长复习），不推翻 Master Plan。';
    }
    S.tests.push(rec);
    if (rec.scores && rec.scores.accuracy != null) { /* noop */ }
    recomputeSkills();
    Store.save(true);
    return rec;
  }
  function updateTest(id, patch) {
    var S = Store.get();
    var i = S.tests.findIndex(function (x) { return x.id === id; });
    if (i < 0) return null;
    Object.assign(S.tests[i], patch);
    recomputeSkills(); Store.save();
    return S.tests[i];
  }
  function removeTest(id) {
    var S = Store.get();
    S.tests = S.tests.filter(function (x) { return x.id !== id; });
    recomputeSkills();
    Store.save();
  }
  function testTrend() {
    return Store.get().tests
      .filter(function (t) { return t.scores && t.scores.total != null; })
      .map(function (t) { return { date: t.date, day: t.day, total: t.scores.total, objective: t.scores.objective, writing: t.scores.writing, type: t.type, name: t.name }; });
  }
  function milestoneStatus() {
    return COURSE.milestones.map(function (m) {
      var t = Store.get().tests.filter(function (x) { return x.day <= m.day && x.scores && x.scores.total != null; });
      var best = null;
      t.forEach(function (x) { if (!best || x.scores.total > best.scores.total) best = x; });
      return { m: m, achieved: best, pass: best ? best.scores.total >= m.total : null,
               diff: best ? best.scores.total - m.total : null };
    });
  }

  /* =======================  练习记录（驱动模块曲线）  ======================= */
  function addPractice(p) {
    var S = Store.get();
    var rec = Object.assign({
      id: Store.uid('p'), date: today().date, day: todayNum(),
      module: 'C', unitId: '', title: '', accuracy: null, minutes: null, note: ''
    }, p);
    S.practiceLogs.push(rec);
    recomputeSkills();
    Store.save(true);
    return rec;
  }
  function removePractice(id) {
    var S = Store.get();
    S.practiceLogs = S.practiceLogs.filter(function (x) { return x.id !== id; });
    recomputeSkills();
    Store.save();
  }
  function practiceByModule(moduleId) {
    return Store.get().practiceLogs.filter(function (p) { return p.module === moduleId; })
      .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  }
  function accuracyTrend(moduleId) {
    return practiceByModule(moduleId).filter(function (p) { return p.accuracy != null; })
      .map(function (p) { return { date: p.date, value: p.accuracy, title: p.title }; });
  }

  /* =======================  Change Log（§21/§22）  ======================= */
  var LEVELS = {
    1: '当天任务调整（无需改变 Master Plan）',
    2: '未来 7 天局部调整（记录原因）',
    3: '阶段内部调整（需生成变更记录）',
    4: 'Master Plan 重大调整（必须说明为什么必须调整）'
  };
  function addChange(c) {
    var S = Store.get();
    var n = S.changeLogs.length + 1;
    var rec = Object.assign({
      id: 'CHG-' + String(n).padStart(3, '0'),
      date: today().date, day: todayNum(),
      level: 1, title: '', oldPlan: '', newPlan: '', reason: '', evidence: '', impact: '',
      planVersion: S.meta.planVersion, recovery: false
    }, c);
    if (rec.level === 4 && c.bumpVersion !== false) {
      // v1.0 → v1.1
      var m = /v(\d+)\.(\d+)/.exec(S.meta.planVersion || 'v1.0');
      if (m) rec.planVersion = 'v' + m[1] + '.' + (parseInt(m[2], 10) + 1);
      else rec.planVersion = 'v1.1';
      if (c.applyVersion !== false) S.meta.planVersion = rec.planVersion;
    }
    S.changeLogs.push(rec);
    Store.save();
    return rec;
  }
  function removeChange(id) {
    var S = Store.get();
    S.changeLogs = S.changeLogs.filter(function (x) { return x.id !== id; });
    Store.save();
  }
  function changeLevels() { return LEVELS; }

  /* =======================  报告生成（§30/§31）  ======================= */
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function dailyReport(dNum) {
    var d = day(dNum);
    var st = dayStats(dNum);
    var log = Store.get().dayLogs[String(dNum)] || {};
    var wrong = Store.get().wrongQuestions.filter(function (w) { return w.day === dNum; });
    var pat = errorPatterns({ recent: 30 });
    var due = dueReviews().length;
    var t = todayNum();
    var L = [];
    L.push('# 每日学习报告 · Day ' + pad2(d.day) + '（' + d.date + ' ' + d.weekday + '）');
    L.push('');
    L.push('## 一、今日计划');
    L.push('- 阶段：Phase ' + d.phase + ' ' + d.phaseName + '　周次：W' + d.week + '（' + d.weekTheme + '）');
    L.push('- Unit：' + d.unitId + ' ' + d.unitName);
    L.push('- 目标：' + d.objective);
    var kbp = kbForDay(dNum);
    if (kbp.length) {
      L.push('- 今日要学的知识点（Knowledge Base 绑定）：');
      kbp.forEach(function (e) {
        L.push('  - ' + e.id + '　' + e.nameCn + '（' + e.importance + '）');
      });
    }
    L.push('- 达标要求：' + (d.assessment ? d.assessment.type + '　' + d.assessment.criteria : '—'));
    L.push('');
    L.push('## 二、今日表现');
    L.push('- 任务完成：' + st.done + '/' + st.total + '（' + st.pct + '%）');
    L.push('- 学习时长：' + (log.minutes != null ? log.minutes + ' 分钟' : '未填写') +
           '（计划 ' + st.minutes + ' 分钟）');
    if (log.accuracy != null) L.push('- 今日正确率：' + log.accuracy + '%');
    if (log.difficulty) L.push('- 困难：' + log.difficulty);
    if (log.feeling) L.push('- 主观感受：' + log.feeling);
    if (log.note) L.push('- 备注：' + log.note);
    L.push('');
    L.push('## 三、完成情况明细');
    d.blocks.forEach(function (b) {
      L.push('### ' + b.name + '（' + b.minutes + ' 分钟）');
      b.tasks.forEach(function (tk) {
        L.push('- [' + (isDone(dNum, tk.id) ? 'x' : ' ') + '] ' + tk.text + '（' + tk.minutes + 'm）');
      });
    });
    L.push('');
    L.push('## 四、错题（今日 ' + wrong.length + ' 道）');
    if (!wrong.length) L.push('- 今日未记录错题');
    wrong.forEach(function (w, i) {
      L.push((i + 1) + '. [' + w.module + '/' + w.errorType + '] ' + (w.questionText || '(未填写题目)'));
      L.push('   - 我的答案：' + (w.myAnswer || '—') + '　正确答案：' + (w.correctAnswer || '—'));
      L.push('   - 知识点：' + (w.knowledgePoint || w.topic || '—') + '　错因：' + (w.reason || '—'));
    });
    L.push('');
    L.push('## 五、错误模式识别（§13）');
    if (!pat.stable.length) L.push('- 暂未发现稳定薄弱点（样本不足或分布分散）');
    pat.stable.slice(0, 3).forEach(function (g) {
      L.push('- ' + g.key + '：最近 ' + pat.poolSize + ' 道错题中出现 ' + g.count + ' 次 → ' + g.judgement);
      L.push('  - 建议：提高该知识点权重、增加相关训练、缩短复习周期、调整未来课程');
    });
    L.push('');
    L.push('## 六、风险与状态');
    var s = studyStatus();
    L.push('- 学习状态：' + s.nameCn + '（' + s.status + '）');
    s.reasons.forEach(function (r) { L.push('  - ' + r); });
    paceAdvice().forEach(function (a) { L.push('- [' + a.type + '] ' + a.text); });
    L.push('');
    L.push('## 七、需要复习的知识点');
    L.push('- 复习队列到期：' + due + ' 项');
    dueReviews().slice(0, 8).forEach(function (r) { L.push('  - ' + r.title + '（' + r.module + '，状态 ' + r.state + '）'); });
    L.push('');
    L.push('## 八、明日计划');
    var nxt = day(dNum + 1);
    if (nxt && nxt.day === dNum + 1) {
      L.push('- Day ' + pad2(nxt.day) + '（' + nxt.date + '）：' + nxt.unitId + ' ' + nxt.unitName);
      L.push('- 目标：' + nxt.objective);
      if (nxt.nextDayDependency) L.push('- 依赖：' + nxt.nextDayDependency);
    } else L.push('- 已是最后一天');
    L.push('');
    L.push('## 九、是否需要调整未来计划');
    L.push('- 判定原则：单日表现不好 → 只调整未来 1–7 天（Level 1/2），不重新生成整个计划。');
    if (st.done === 0 || st.pct < 50) {
      L.push('- 建议：Level 1 当天任务调整 —— 未完成任务顺延到次日，不堆积到周末（§19）。');
    } else if (pat.stable.length) {
      L.push('- 建议：Level 2 未来 7 天局部调整 —— 为「' + pat.stable[0].key + '」增加 15–20 分钟专项。');
    } else {
      L.push('- 建议：无需调整，保持 Master Plan ' + Store.get().meta.planVersion + ' 继续。');
    }
    if (t < dNum) L.push('- 注意：本报告对应的是未来日期（当前 Day ' + t + '）。');
    L.push('');
    L.push('---');
    L.push('（由「高考英语 AI 长期学习系统」生成；Master Plan ' + Store.get().meta.planVersion +
           '；数据仅供 AI 分析，AI 不得推翻已完成的课程）');
    return L.join('\n');
  }

  function weeklyReport(week) {
    var t = todayNum();
    var days = DAYS.filter(function (d) { return d.week === week; });
    if (!days.length) return '';
    var tasks = 0, done = 0, minutes = 0;
    days.forEach(function (d) { var st = dayStats(d.day); tasks += st.total; done += st.done;
      minutes += (Store.get().dayLogs[String(d.day)] || {}).minutes || 0; });
    var wrong = Store.get().wrongQuestions.filter(function (w) {
      return w.date >= days[0].date && w.date <= days[days.length - 1].date; });
    var tests = Store.get().tests.filter(function (x) {
      return x.date >= days[0].date && x.date <= days[days.length - 1].date; });
    var theme = COURSE.weekThemes[String(week)] || { theme: '—', target: '—' };
    var L = [];
    L.push('# 周报 · W' + week + '（' + days[0].date + ' ~ ' + days[days.length - 1].date + '）');
    L.push('- 本周主题：' + theme.theme);
    L.push('- 达标线：' + theme.target);
    L.push('- 任务完成：' + done + '/' + tasks + '（' + (tasks ? Math.round(done / tasks * 100) : 0) + '%）');
    L.push('- 学习时长：' + minutes + ' 分钟（' + (minutes / 60).toFixed(1) + ' 小时）');
    L.push('- 错题数：' + wrong.length);
    if (tests.length) {
      L.push('- 本周测试：');
      tests.forEach(function (x) {
        L.push('  - ' + x.date + ' ' + (x.name || x.type) + '：' + (x.scores.total != null ? x.scores.total + '/150' : '—') +
               (x.pass === null ? '' : (x.pass ? '（达标）' : '（未达标）')));
      });
    } else L.push('- 本周测试：无记录');
    L.push('- 学习状态：' + studyStatus().nameCn);
    L.push('');
    L.push('## 本周各天');
    days.forEach(function (d) {
      var st = dayStats(d.day);
      L.push('- Day ' + pad2(d.day) + ' ' + d.date + '：' + d.unitName + ' — ' + st.done + '/' + st.total + '（' + st.pct + '%）');
    });
    L.push('');
    L.push('## 错题分布（按模块）');
    var bm = {};
    wrong.forEach(function (w) { bm[w.module] = (bm[w.module] || 0) + 1; });
    Object.keys(bm).forEach(function (k) { L.push('- ' + k + '：' + bm[k]); });
    if (!Object.keys(bm).length) L.push('- 无');
    L.push('');
    L.push('## 错误模式');
    var pat = errorPatterns({ minCount: 3 });
    if (!pat.stable.length) L.push('- 未发现稳定薄弱点');
    pat.stable.forEach(function (g) { L.push('- ' + g.key + ' × ' + g.count + ' → ' + g.judgement); });
    L.push('');
    L.push('## 下周建议');
    L.push('- 保持 Master Plan ' + Store.get().meta.planVersion + ' 不变；仅在 Level 1/2 范围内微调。');
    if (pat.stable.length) L.push('- 为「' + pat.stable[0].key + '」每日增加 15–20 分钟专项（Level 2）。');
    var s = studyStatus();
    if (s.status === 'BEHIND') L.push('- 落后机制：减少非核心任务，保留核心任务（词汇/完形/续写/错题），重新分配未来时间。');
    if (s.status === 'AHEAD') L.push('- 提前机制：检查前置知识满足后可提前解锁后续 Unit、增加真题比例。');
    return L.join('\n');
  }

  function aiDump() {
    var S = Store.get();
    var o = overall();
    var dump = {
      说明: '这是学习网页导出的学习数据，请基于此做分析、诊断与调整建议。不要推翻已完成的课程；调整必须分级（Level 1–4）。',
      导出时间: new Date().toISOString(),
      MasterPlan版本: S.meta.planVersion,
      学生档案: Object.assign({}, COURSE.studentProfile, S.profile, S.settings),
      总体进度: {
        当前Day: o.dayNum, 总天数: o.total, 距高考天数: o.daysLeft,
        任务完成率: o.taskPct + '%', 累计学习分钟: o.studyMinutes,
        连续学习天数: S.streak.current, 最长连续: S.streak.best
      },
      学习状态: (function () { var s = studyStatus(); return { 状态: s.status, 名称: s.nameCn, 依据: s.reasons }; })(),
      阶段进度: phaseProgress().map(function (p) {
        return { 阶段: 'Phase ' + p.id + ' ' + p.nameCn, 区间: p.days, 完成率: p.pct + '%', 状态: p.status };
      }),
      能力评分: skillRadar().map(function (k) { return { 维度: k.nameCn, 分数: k.score, 置信度: k.confidence }; }),
      最近测试: testTrend().slice(-8),
      里程碑: milestoneStatus().map(function (x) {
        return { 里程碑: x.m.id, 日期: x.m.date, 目标总分: x.m.total,
                 实际: x.achieved ? x.achieved.scores.total : null, 是否达标: x.pass, 差值: x.diff };
      }),
      错题总数: S.wrongQuestions.length,
      错题按模块: wrongByModule(),
      错题按类型: wrongByErrorType(),
      错误模式: errorPatterns({ minCount: 3 }).patterns.slice(0, 8).map(function (g) {
        return { 知识点: g.key, 次数: g.count, 是否稳定薄弱点: g.stable, 主要错因: g.topError, 判定: g.judgement };
      }),
      待复习: dueReviews().slice(0, 20).map(function (r) {
        return { 标题: r.title, 模块: r.module, 到期: r.dueDate, 状态: r.state };
      }),
      周期完成明细: DAYS.filter(function (d) { return d.day <= o.dayNum; }).slice(-14).map(function (d) {
        var st = dayStats(d.day); var lg = S.dayLogs[String(d.day)] || {};
        return { Day: d.day, 日期: d.date, Unit: d.unitName, 完成: st.done + '/' + st.total,
                 时长: lg.minutes || null, 正确率: lg.accuracy || null, 备注: lg.note || '' };
      }),
      最近变更记录: S.changeLogs.slice(-10).map(function (c) {
        return { ID: c.id, 日期: c.date, 级别: c.level, 原因: c.reason, 调整: c.newPlan, 版本: c.planVersion };
      }),
      知识库: (function () {
        var cov = kbCoverage();
        var weak = [];
        kbAll().forEach(function (e) {
          var st = kbState(e.id).state;
          if (st === 'WEAK' || st === 'REINFORCEMENT' || st === 'UNSTABLE') {
            weak.push({ 知识点: e.id + ' ' + e.nameCn, 状态: st, 模块: e.module,
                        掌握标准: e.mastery });
          }
        });
        return {
          版本: cov.version, 知识点总数: cov.total,
          skill覆盖率: cov.skillCoverage.covered + '/' + cov.skillCoverage.total,
          各模块条目: cov.modules,
          薄弱知识点: weak.slice(0, 20)
        };
      })()
    };
    return JSON.stringify(dump, null, 2);
  }

  /* =======================  计划合理性检查（STEP 7–9）  ======================= */
  function planAudit() {
    var out = { minutesOk: true, coverageOk: true, prereqOk: true, notes: [] };
    var bad = [];
    DAYS.forEach(function (d) {
      if (d.isExam || d.isReviewDay || d.isDiagnostic) return;
      var tot = d.blocks.reduce(function (a, b) { return a + b.minutes; }, 0);
      if (d.phase <= 6 && tot !== 300) bad.push('Day ' + d.day + '=' + tot);
    });
    if (bad.length) { out.minutesOk = false; out.notes.push('非 300 分钟的教学日：' + bad.join(', ')); }
    var ids = COURSE.units.map(function (u) { return u.id; });
    var dup = ids.filter(function (v, i) { return ids.indexOf(v) !== i; });
    if (dup.length) { out.notes.push('Unit id 重复：' + dup.join(',')); }
    var sk = {};
    Object.keys(COURSE.knowledgeMap).forEach(function (m) {
      COURSE.knowledgeMap[m].categories.forEach(function (c) {
        c.topics.forEach(function (t) { t.skills.forEach(function (s) { sk[s.id] = 1; }); });
      });
    });
    COURSE.units.forEach(function (u) {
      u.skills.forEach(function (s) { if (!sk[s]) { out.coverageOk = false; out.notes.push(u.id + ' 引用未知 skill ' + s); } });
    });
    COURSE.units.forEach(function (u) {
      u.prereq.forEach(function (p) { if (ids.indexOf(p) < 0) { out.prereqOk = false; out.notes.push(u.id + ' 前置缺失 ' + p); } });
    });
    out.units = COURSE.units.length;
    out.days = TOTAL;
    return out;
  }

  /* =======================  知识库 Knowledge Base（V3 规范）  =======================
     Knowledge Map（层级索引）与 Knowledge Base（教学内容）分离。
     本层只做「查」，教学内容全部来自 js/data/knowledgeBase.js（由 tools/kbdata 生成）。
     ============================================================================ */
  var KB = global.KNOWLEDGE_BASE || { meta: { total: 0, modules: {}, skillCoverage: {} }, entries: [], index: { bySkill: {}, byUnit: {}, byModule: {} } };
  var KB_BY_ID = {};
  (KB.entries || []).forEach(function (e) { KB_BY_ID[e.id] = e; });

  function kbMeta() { return KB.meta || {}; }
  function kbGet(id) { return KB_BY_ID[id] || null; }
  function kbAll() { return KB.entries || []; }

  /** 某 Unit 关联的知识点（绑定 Master Plan / Daily Plan） */
  function kbByUnit(unitId) {
    if (!unitId) return [];
    return ((KB.index && KB.index.byUnit) || {})[unitId]
      ? KB.index.byUnit[unitId].map(kbGet).filter(Boolean) : [];
  }
  /** 某 Knowledge Map 叶子 skill 关联的知识点 */
  function kbBySkill(skillId) {
    if (!skillId) return [];
    return ((KB.index && KB.index.bySkill) || {})[skillId]
      ? KB.index.bySkill[skillId].map(kbGet).filter(Boolean) : [];
  }
  function kbByModule(moduleId) {
    if (!moduleId) return [];
    return ((KB.index && KB.index.byModule) || {})[moduleId]
      ? KB.index.byModule[moduleId].map(kbGet).filter(Boolean) : [];
  }

  /** 某天要学的知识点：由当天 Unit 绑定推出（回答「今天具体学哪些知识点」） */
  function kbForDay(dayNum) {
    var d = day(dayNum);
    if (!d || !d.unitId) return [];
    if (d.isExam) return [];
    return kbByUnit(d.unitId);
  }

  /** 关键字搜索（名称 / 释义 / 例句 / 规则 / ID） */
  function kbSearch(q, filter) {
    filter = filter || {};
    var kw = (q || '').trim().toLowerCase();
    return kbAll().filter(function (e) {
      if (filter.module && e.module !== filter.module) return false;
      if (filter.level && String(e.level) !== String(filter.level)) return false;
      if (filter.importance && e.importance !== filter.importance) return false;
      if (filter.kb && e.kb !== filter.kb) return false;
      if (!kw) return true;
      var hay = [e.id, e.nameCn, e.nameEn, e.what, e.why, e.formula,
                 (e.rules || []).join(' '), (e.examples || []).map(function (x) { return x.en + ' ' + x.zh; }).join(' '),
                 e.word || '', e.meaningCn || ''].join(' ').toLowerCase();
      return hay.indexOf(kw) >= 0;
    });
  }

  /** 知识点掌握状态：以 Knowledge ID 为键，复用 knowledgeState */
  function kbState(id) {
    var evidence=Store.get().masteryEvidence[id] || [];
    var independent=evidence.filter(function(e){return e.kind==='independent';});
    if(independent.length) {
      var last=independent[independent.length-1];
      return {state:last.correct?'REVIEW':'WEAK',source:'evidence-v2',updatedAt:last.at,
        evidence:['独立作答 '+independent.length+' 次；仍需延迟复测。']};
    }
    var old=getKnowledgeState('KB:' + id);
    return Object.assign({},old,{source:'LEGACY_OR_SELF_REPORT',evidence:(old.evidence || []).concat(['尚无经审校的独立测评证据；历史分数或自评不等于已验证掌握。'])});
  }
  function setKbState(id, state, evidence) {
    var e = kbGet(id);
    return setKnowledgeState('KB:' + id, state, evidence || ('手动设置 · ' + today().date), e ? e.module : '', (e && e.unitIds && e.unitIds[0]) || '');
  }
  function kbStateCounts() {
    var c = {}; COURSE.masteryStates.forEach(function (m) { c[m.id] = 0; });
    kbAll().forEach(function (e) {
      var s = kbState(e.id).state; c[s] = (c[s] || 0) + 1;
    });
    return c;
  }

  /** 把知识点加入复习队列（按 Knowledge ID 关联 Review System） */
  function kbToReview(id, state) {
    var e = kbGet(id);
    if (!e) return null;
    if (Store.get().reviewQueue.some(function (r) { return r.kbId === id && r.state !== 'MASTERED'; })) return null;
    return addReview({
      kind: 'knowledge', title: e.id + ' ' + e.nameCn, module: e.module,
      unitId: (e.unitIds || [])[0] || '', kbId: id, skillId: (e.skillIds || [])[0] || '',
      intervalIdx: 0, state: state || 'LEARNING'
    });
  }

  /** 覆盖统计（供 Progress / Master Plan 展示） */
  function kbCoverage() {
    var m = kbMeta();
    return {
      total: (KB.entries || []).length,
      skillCoverage: m.skillCoverage || { total: 0, covered: 0, missing: [] },
      modules: m.modules || {},
      version: (m.version || 'KB v1.0')
    };
  }

  /* =======================  导出  ======================= */
  global.Engine = {
    // 基础
    allDays: allDays, totalDays: totalDays, day: day, today: today, todayNum: todayNum,
    daysToExam: daysToExam, fmtDate: fmtDate, clampDay: clampDay,
    // 任务
    dailyKnowledgeEnabled: dailyKnowledgeEnabled, dailyTaskEnabled: dailyTaskEnabled,
    isDone: isDone, toggleTask: toggleTask, dayStats: dayStats, dayKind: dayKind,
    logDay: logDay, refreshDayLog: refreshDayLog, updateStreak: updateStreak,
    // 进度
    overall: overall, phaseProgress: phaseProgress, planVersion: planVersion,
    // 复习
    intervals: intervals, addReview: addReview, gradeReview: gradeReview,
    dueReviews: dueReviews, upcomingReviews: upcomingReviews, reviewStats: reviewStats, addDays: addDays,
    // 知识点
    setKnowledgeState: setKnowledgeState, getKnowledgeState: getKnowledgeState, knowledgeCounts: knowledgeCounts,
    // 错题
    addWrong: addWrong, updateWrong: updateWrong, removeWrong: removeWrong,
    wrongByModule: wrongByModule, wrongByErrorType: wrongByErrorType, errorPatterns: errorPatterns,
    // 能力
    setSkill: setSkill, recomputeSkills: recomputeSkills, skillRadar: skillRadar,
    // 状态
    studyStatus: studyStatus, recentCompletion: recentCompletion, recentActivity: recentActivity, consecutiveMissed: consecutiveMissed,
    paceAdvice: paceAdvice, milestoneForDay: milestoneForDay,
    // 测试
    addTest: addTest, updateTest: updateTest, removeTest: removeTest, testTrend: testTrend, milestoneStatus: milestoneStatus,
    // 练习
    addPractice: addPractice, removePractice: removePractice, practiceByModule: practiceByModule, accuracyTrend: accuracyTrend,
    // 变更
    addChange: addChange, removeChange: removeChange, changeLevels: changeLevels,
    // 报告
    dailyReport: dailyReport, weeklyReport: weeklyReport, aiDump: aiDump, planAudit: planAudit,
    // 知识库（Knowledge Base）
    kbMeta: kbMeta, kbGet: kbGet, kbAll: kbAll, kbByUnit: kbByUnit, kbBySkill: kbBySkill,
    kbByModule: kbByModule, kbForDay: kbForDay, kbSearch: kbSearch,
    kbState: kbState, setKbState: setKbState, kbStateCounts: kbStateCounts,
    kbToReview: kbToReview, kbCoverage: kbCoverage
  };
})(window);
