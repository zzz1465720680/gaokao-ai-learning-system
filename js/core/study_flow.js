/* One bounded daily agenda across subjects. Original English plans remain intact. */
(function (global) {
  'use strict';
  var E = LearningEvidence;
  function state() { return Store.get().studyFlow; }
  function learner(item) { return SubjectLearning.get(item.subject || item.kind); }
  function isCourse(item) { return item.kind === 'physics' || item.kind === 'subject'; }
  function today() { return Physics.dayKey(); }
  function task(item) { var l = Lesson.getLesson(item.day); return l && l.tasks.find(function (t) { return t.task_id === item.task; }); }
  function englishContext(item) { return ((Store.get().contentLearning || {}).contexts || {})['K:'+item.kid]; }
  function englishRound(item) { var c=englishContext(item);return c && [c].concat(c.history || []).find(function(r){return (r.round || 1)===item.round;}); }
  function learnedEnglish(kid, readingCounts) {
    var c=englishContext({kid:kid});
    return !!(c && [c].concat(c.history || []).some(function(r){return readingCounts && r.readDone || r.completedAt || r.teaching && r.teaching.selfCheckedAt;}));
  }
  function englishOrderLessons() {
    var u = global.UNIFIED_LESSONS, cur = u && u.curriculum && u.curriculum.english;
    if (cur && Array.isArray(cur.order)) {
      return cur.order.map(function (id) { return CourseContent.lesson(id); }).filter(Boolean);
    }
    return CourseContent.data.lessons.slice();
  }
  function englishDue() {
    var todayKey = today();
    return englishOrderLessons().filter(function (l) {
      if (!Engine.dailyKnowledgeEnabled(l.id)) return false;
      var c = englishContext({ kid: l.id });
      var doneAt = c && (c.completedAt || (c.teaching && c.teaching.selfCheckedAt));
      return !!(doneAt && c.dueDate && c.dueDate <= todayKey);
    }).map(function (l) {
      var c = englishContext({ kid: l.id });
      return { lesson: l, context: c, round: (c && c.round ? c.round : 1) + 1 };
    });
  }
  function englishSupplement() {
    return null;
  }
  function englishSkippedMap() {
    var u = global.UNIFIED_LESSONS, cur = u && u.curriculum && u.curriculum.english;
    return (cur && cur.skipped) || null;
  }
  function hasEnglishWork(kid) {
    var c = englishContext({ kid: kid });
    return !!(c && (c.readDone || (c.teaching && c.teaching.updatedAt) || Object.keys(c.responses || {}).length || Object.values(c.drafts || {}).some(Boolean)));
  }
  function isEnglishSkipped(kid) {
    var sk = englishSkippedMap();
    return !!(sk && Object.prototype.hasOwnProperty.call(sk, kid) && !learnedEnglish(kid, true) && !hasEnglishWork(kid));
  }
  function englishPrereqMet(forKid, pk, scheduledSet, depth) {
    if (!Engine.dailyKnowledgeEnabled(pk) || !CourseContent.lesson(pk)) return true;
    if (learnedEnglish(pk, true) || (scheduledSet && scheduledSet.has(pk))) return true;
    if ((depth || 0) >= 4) return false;
    var sk = englishSkippedMap(), info = sk && sk[pk];
    if (!info) return false;
    if (info.into && info.into !== forKid) return englishPrereqMet(forKid, info.into, scheduledSet, (depth || 0) + 1);
    var pl = CourseContent.lesson(pk);
    return !pl || (pl.prerequisites || []).every(function (pp) { return englishPrereqMet(pk, pp, scheduledSet, (depth || 0) + 1); });
  }
  function englishNext() {
    var ordered = englishOrderLessons();
    var pending = ordered.filter(function(l){return Engine.dailyKnowledgeEnabled(l.id) && !learnedEnglish(l.id) && !isEnglishSkipped(l.id);});
    function missing(l){return (l.prerequisites || []).filter(function(k){return !englishPrereqMet(l.id, k, null, 0);});}
    var ready = pending.filter(function(l){return !missing(l).length;});
    var ongoing = ready.filter(function(l){return hasEnglishWork(l.id);});
    var next = ongoing[0] || ready[0] || pending[0];
    return next ? {lesson:next, prerequisites:missing(next), remaining:pending.length} : null;
  }
  function legacyEnglishHistory() {
    return [];
  }
  function pausedEnglishHistory() {
    return [];
  }
  function englishObjective(t) {
    if (typeof t.objective === 'string' && t.objective) return t.objective;
    var card = Subjects.card('english', (t.knowledge_ids || [])[0]);
    if (card && card.learning_objectives && card.learning_objectives.length) return card.learning_objectives[2] || card.learning_objectives[0];
    var goals = { reading: '在原文中定位证据，完成本组阅读题并核对推理依据。', listening: '听音获取关键信息，完成本组题目后再对照材料。', writing: '围绕题目要求组织表达，提交本阶段的写作或修改成果。', grammar: '说明所用语法规则，并完成本组句子练习。' };
    return goals[t.task_type] || '完成“' + t.title + '”的当前步骤，并核对答案或完成要求。';
  }
  function materialContext(mid) { return ((Store.get().contentLearning || {}).contexts || {})['M:' + mid]; }
  function materialEnabled(m) {
    return !!(m && m.question_ids && m.question_ids.length && (m.type !== 'listening' ||
      (Store.get().settings.dailyListening === true && m.audio_verified && m.audio)));
  }
  function enabled(item) {
    if (item.kind === 'check') return item.selected === true;
    if (item.kind === 'english-course') return !!CourseContent.lesson(item.kid) && Engine.dailyKnowledgeEnabled(item.kid);
    if (item.kind === 'english-material') return materialEnabled(CourseContent.data.materials[item.ref]);
    return item.kind !== 'english';
  }
  function visibleItems(plan) { return plan.items.filter(enabled); }
  var _planBatchDepth = 0;
  var _planBatchDay = '';
  var _planBatchRaw = null;
  var _planBatchResult = null;
  function beginBatch() { _planBatchDepth++; }
  function endBatch() {
    if (_planBatchDepth > 0) _planBatchDepth--;
    if (_planBatchDepth === 0) { _planBatchDay = ''; _planBatchRaw = null; _planBatchResult = null; }
  }
  function invalidateBatch() { _planBatchDay = ''; _planBatchRaw = null; _planBatchResult = null; }
  function plan() {
    var day = today();
    var p = state().days[day];
    if (_planBatchDepth > 0 && _planBatchDay === day && _planBatchRaw === p) {
      return _planBatchResult;
    }
    var out = p ? Object.assign({}, p, { items: visibleItems(p) }) : null;
    if (_planBatchDepth > 0) {
      _planBatchDay = day;
      _planBatchRaw = p;
      _planBatchResult = out;
    }
    return out;
  }
  function completion(item) {
    if (item.kind === 'english-material') return CourseContent.learningCompletedAt('M:' + item.ref, item.round);
    if(item.kind==='english-course')return CourseContent.learningCompletedAt('K:'+item.kid,item.round);

    if (item.kind === 'english') { var t = task(item); return t && t.status === 'COMPLETED' ? t.completedAt || (Store.get().taskState['d' + item.day + '-' + t.source_task_id] || {}).at || '' : ''; }
    if (isCourse(item)) {
      var api = learner(item), c = api && api.state().contexts[item.kid];
      var r = c && [c].concat(c.history || []).find(function (r) { return r.round === item.round && r.completedAt; });
      return r ? r.completedAt : '';
    }
    if (item.kind === 'check') {
      var checks = PhysicsChecks.history(item.kid).filter(function (a) { return a.submittedAt; });
      return checks[item.baseline] ? checks[item.baseline].submittedAt : '';
    }
    if (item.kind === 'remediation') {
      var r = Remediation.state()[item.ref];
      return r && r.history[item.baseline] ? r.history[item.baseline].submittedAt : '';
    }
    return '';
  }
  function done(item, date) { var at = completion(item); return !!at && (!date || E.dateOf(at) <= date); }
  function started(item) {
    if (item.kind === 'english-material') {
      var m = materialContext(item.ref);
      return !!(m && (m.round || 1) === item.round && (m.readDone || Object.keys(m.responses || {}).length ||
        Object.values(m.drafts || {}).some(Boolean) || m.teaching && m.teaching.updatedAt));
    }
    if(item.kind==='english-course'){var c=englishRound(item);return !!(c && (c.readDone || Object.keys(c.responses || {}).length || Object.keys(c.exposures || {}).length || Object.values(c.drafts || {}).some(Boolean) || c.teaching && c.teaching.updatedAt));}

    if (item.kind === 'english') {
      var t = task(item);
      return !!(t && (t.status === 'IN_PROGRESS' || (t.steps || []).some(function (s) { return s.status === 'COMPLETED' || Object.keys(s.response || {}).length || Object.values(s.drafts || {}).some(Boolean); })));
    }
    if (isCourse(item)) {
      var api = learner(item), c = api && api.state().contexts[item.kid];
      // Only this round's own teaching actions count; passive cross-lesson exposures do not.
      return !!(c && (c.round <= item.round && item.openedAt || c.round === item.round && (c.readDone || Object.keys(c.responses || {}).length || Object.values(c.drafts || {}).some(Boolean) || c.teaching && c.teaching.updatedAt)));
    }
    if (item.kind === 'check') return !!PhysicsChecks.summary(item.kid).active;
    var r = Remediation.state()[item.ref];
    return !!(r && r.active && !r.active.submittedAt);
  }
  // A due task can be visited before the learner explicitly opens a new round.
  // Preserve that task on a smaller replan, without treating the older round as its completion.
  function noteCourseOpen(item) {
    if (!isCourse(item)) return { ok: true };
    var api = learner(item), c = api && api.state().contexts[item.kid], day = state().days[today()];
    var row = day && day.items.find(function (candidate) { return candidate.id === item.id && candidate.round === item.round; });
    if (!row || !c || !c.completedAt || c.round >= item.round || row.openedAt) return { ok: true };
    return Store.transaction(function () { row.openedAt = new Date().toISOString(); return { ok: true }; });
  }
  function courseRound(item) {
    if (item.kind === 'english-course') return englishRound(item);
    var api = isCourse(item) && learner(item), c = api && api.state().contexts[item.kid];
    return c && [c].concat(c.history || []).find(function (r) { return r.round === item.round; }) || null;
  }
  function isReview(item) { return (isCourse(item) || item.kind === 'english-course') && Number.isInteger(item.round) && item.round > 1; }
  // Only an explicitly labelled start/continue-review action may create a round.
  // Opening a course or looking back at a completed task never calls this function.
  function beginReview(item) {
    if (item.kind === 'english-course') {
      var ec = englishContext(item);
      if (!ec || !CourseContent.lesson(item.kid)) return { ok: false, reason: '复习课程不存在，请返回今日任务。' };
      if (englishRound(item) && CourseContent.learningCompletedAt('K:' + item.kid, item.round)) return { ok: true, already: true };
      return Store.transaction(function () {
        if ((ec.round || 1) < item.round) {
          var nextEn = CourseContent.retry('K:' + item.kid);
          if (!nextEn.ok) return nextEn;
        }
        var currentEn = englishContext(item);
        currentEn.teaching = currentEn.teaching || { stage: 'concepts', visited: {} };
        currentEn.teaching.updatedAt = new Date().toISOString();
        return { ok: true };
      });
    }
    var api = isReview(item) && learner(item), c = api && api.state().contexts[item.kid];
    if (!api || !api.lesson(item.kid) || !c) return { ok: false, reason: '复习课程不存在，请返回今日任务。' };
    if (courseRound(item) && courseRound(item).completedAt) return { ok: true, already: true };
    if (c.round !== item.round && !(c.completedAt && c.round + 1 === item.round)) return { ok: false, reason: '复习轮次已变化，请返回今日任务后重试。' };
    return Store.transaction(function () {
      if (c.round < item.round) {
        var next = api.retry(item.kid, c.round);
        if (!next.ok) return next;
      }
      var current = api.context(item.kid);
      // A deliberate start must survive replanning even before references load.
      var noted = api.setTeaching(item.kid, { stage: current.teaching.stage || 'concepts' }, item.round);
      if (!noted.ok) return noted;
      return { ok: true };
    });
  }
  function taskLabel(item) {
    var review = isReview(item), finished = done(item), r = (isCourse(item) || item.kind === 'english-course') && courseRound(item);
    var doubts = r && (r.conceptReview && r.conceptReview.value === 'again' || r.teaching && r.teaching.selfCheck === 'uncertain' || Object.values(r.responses || {}).some(function (v) { return v.review === 'again' || v.review === 'teacher'; }));
    return { action: finished ? '回看' : review ? (started(item) ? '继续复习' : '开始复习') : started(item) ? '继续' : '开始',
      status: finished ? (review ? '已完成复习' : (isCourse(item) || item.kind === 'english-course') ? '已完成学习' : '已完成') + (doubts ? ' · 待巩固' : '') : review && started(item) ? '复习中' : '',
      finished: finished, review: review };
  }
  function reviewStartedActual(item) {
    if (!isReview(item)) return started(item);
    if (item.kind === 'english-course') return started(item);
    var api = isCourse(item) && learner(item), c = api && api.state().contexts[item.kid];
    return !!(c && c.round === item.round && (c.readDone || Object.keys(c.responses || {}).length || Object.values(c.drafts || {}).some(Boolean) || (c.teaching && c.teaching.updatedAt)));
  }
  function reviewNotYetDue(item) {
    if (!isReview(item) || reviewStartedActual(item)) return false;
    var c = item.kind === 'english-course'
      ? englishContext(item)
      : (isCourse(item) && learner(item) && learner(item).state().contexts[item.kid]);
    return !!(c && c.dueDate && c.dueDate > today());
  }
  function valid(item) {
    if (item.kind === 'english-material') return enabled(item) && !done(item);
    if (item.kind === 'english-course') return enabled(item) && !reviewNotYetDue(item) && (!learnedEnglish(item.kid) || isReview(item));

    if (item.kind === 'english') return false;
    if (item.kind === 'remediation') { var r = Remediation.state()[item.ref]; return !!(r && Remediation.pending(r) && r.dueDate <= today() && r.history.length === item.baseline && (r.status !== 'retest' || Remediation.canRetest(r))); }
    if (item.kind === 'check') return item.selected===true && PhysicsChecks.due().includes(item.kid);
    var api = learner(item);
    return !!(api && api.lesson(item.kid) && !api.prerequisites(item.kid).length && !reviewNotYetDue(item));
  }
  function currentItemMinutes(item) {
    if (!item || isReview(item) || !(isCourse(item) || item.kind === 'english-course')) return item && item.minutes;
    var est = global.Subjects && typeof Subjects.estimatedMinutes === 'function' ? Subjects.estimatedMinutes(item.subject, item.kid) : null;
    if (est != null) return est;
    if (item.kind === 'english-course') return item.minutes || 15;
    var api = learner(item), l = api && api.lesson(item.kid);
    return (l && l.minutes) || item.minutes || 20;
  }
  function isUnifiedLessonId(kid) {
    var u = global.UNIFIED_LESSONS;
    return !!(u && u.lessons && u.lessons[kid]);
  }
  function roundMistakeInfo(c, sid, kid) {
    if (!c) return { hasWrong: false, wrongCount: 0, incomingWrongCount: 0, failStreak: 0, circuitBroken: false, hasHintOnly: false, reviewKind: 'light', cooldownMeta: null };
    if (global.ReviewPolicy && typeof global.ReviewPolicy.summarizeRoundForSchedule === 'function') {
      return global.ReviewPolicy.summarizeRoundForSchedule(sid || '', kid || '', c);
    }
    var wrongCount = 0;
    Object.keys(c.responses || {}).forEach(function (qid) {
      var r = c.responses[qid];
      if (r && (r.correct === false || r.review === 'again' || r.review === 'teacher' || r.review === 'uncertain')) wrongCount += 1;
    });
    var hasDoubt = !!(c.conceptReview && c.conceptReview.value === 'again') ||
      !!(c.teaching && c.teaching.selfCheck === 'uncertain') ||
      wrongCount > 0;
    return { hasWrong: hasDoubt, wrongCount: wrongCount, incomingWrongCount: 0, failStreak: hasDoubt ? 1 : 0, circuitBroken: !!c.cooldownMeta, hasHintOnly: false, reviewKind: c.cooldownMeta ? 'cooldown' : (hasDoubt ? 'consolidate' : 'light'), cooldownMeta: c.cooldownMeta || null };
  }
  function reviewItemMinutes(sid, kid, ctx, diag, isUni, legacyFallback) {
    if (global.ReviewPolicy && typeof global.ReviewPolicy.estimateReviewMinutes === 'function') {
      return global.ReviewPolicy.estimateReviewMinutes(sid, kid, ctx, diag);
    }
    return (isUni && diag && diag.hasWrong) ? 12 : (isUni ? 6 : legacyFallback);
  }
  function reviewItemReason(diag, isUni, isConsolidate, legacyReason) {
    if (!isUni) return legacyReason;
    if (diag && diag.circuitBroken) return '冷却期满 · 聚焦本课核心题清爽复核';
    if (isConsolidate) {
      if (diag && diag.incomingWrongCount > 0 && diag.wrongCount === diag.incomingWrongCount) {
        return '他课转入 ' + diag.incomingWrongCount + ' 题待巩固 · 先重做再用核心题检验';
      }
      return (diag && diag.wrongCount)
        ? ('上轮有 ' + diag.wrongCount + ' 题待巩固 · 先纠偏再独立检验')
        : '上轮标记待巩固 · 速览要点并换题重测';
    }
    if (diag && diag.hasHintOnly) return '上次借助提示答对 · 本轮独立无提示检验';
    return '轻量复习 · 先独立作答，再核对关键一步';
  }
  function overdueDaysFor(dueDate) {
    if (!dueDate) return 0;
    var todayStr = today();
    if (dueDate >= todayStr) return 0;
    if (global.ReviewPolicy && typeof global.ReviewPolicy.daysBetweenIso === 'function') {
      return Math.max(0, global.ReviewPolicy.daysBetweenIso(dueDate, todayStr));
    }
    return 0;
  }
  function candidates(subjects, cap) {
    var out = [], allowMulti = !!(global.UNIFIED_LESSONS || (cap && cap > 120));
    var dueEnRows = englishDue();
    var dueCourseMap = {};
    dueEnRows.forEach(function (row) { dueCourseMap['english:' + row.lesson.id] = true; });
    var dueSciRows = [];
    SubjectLearning.all().forEach(function (api) {
      api.due().forEach(function (c) {
        dueCourseMap[api.subject + ':' + c.id] = true;
        dueSciRows.push({ api: api, context: c });
      });
    });
    Remediation.due().forEach(function (r) {
      // 解法一历史兼容：若旧版遗留的 course:* 补习卡对应 v3.1 课今天已有到期巩固复习，则合并隐藏不重复出现
      if (r.source && r.source.kind === 'course' && isUnifiedLessonId(r.knowledge_id) && dueCourseMap[r.subject + ':' + r.knowledge_id]) {
        return;
      }
      out.push({ id: 'remedy:' + r.id + ':' + r.history.length, ref: r.id, kind: 'remediation', subject: r.subject, baseline: r.history.length,
        title: (r.status === 'retest' ? '隔天再测：' : '补习：') + ((Subjects.card(r.subject, r.knowledge_id) || {}).nameCn || r.source.title), objective: '找出原题卡点，完成一道不同的练习并核对依据。', minutes: 8, priority: 0, reason: Remediation.labels[r.status] });
    });
    dueEnRows.forEach(function (row) {
      var isUni = isUnifiedLessonId(row.lesson.id);
      var diag = roundMistakeInfo(row.context, 'english', row.lesson.id);
      var isCooldown = isUni && !!diag.circuitBroken;
      var isConsolidate = isUni && !isCooldown && diag.hasWrong;
      var rKind = !isUni ? 'legacy' : (isCooldown ? 'cooldown' : (isConsolidate ? 'consolidate' : 'light'));
      var dueStr = (row.context && row.context.dueDate) || '';
      out.push({ id: 'english-course:' + row.lesson.id + ':' + row.round, kind: 'english-course', subject: 'english', kid: row.lesson.id, round: row.round,
        reviewKind: rKind,
        wrongCount: diag.wrongCount || 0,
        incomingWrongCount: diag.incomingWrongCount || 0,
        failStreak: diag.failStreak || 0,
        circuitBroken: isCooldown,
        hasHintOnly: !!diag.hasHintOnly,
        overdueDays: overdueDaysFor(dueStr),
        dueDate: dueStr,
        title: (isConsolidate ? '巩固复习：' : (isCooldown ? '冷却复核：' : '复习：')) + row.lesson.title,
        objective: (row.lesson.objectives && row.lesson.objectives[0]) || row.lesson.what || row.lesson.title,
        minutes: reviewItemMinutes('english', row.lesson.id, row.context, diag, isUni, 10),
        priority: isConsolidate ? 0.5 : 1,
        reason: reviewItemReason(diag, isUni, isConsolidate, '已到复习日期，先回看疑惑与要点') });
    });
    dueSciRows.forEach(function (entry) {
      var api = entry.api, c = entry.context, l = api.lesson(c.id);
      var isUni = isUnifiedLessonId(c.id);
      var diag = roundMistakeInfo(c, api.subject, c.id);
      var isCooldown = isUni && !!diag.circuitBroken;
      var isConsolidate = isUni && !isCooldown && diag.hasWrong;
      var rKind = !isUni ? 'legacy' : (isCooldown ? 'cooldown' : (isConsolidate ? 'consolidate' : 'light'));
      var dueStr = c.dueDate || '';
      out.push({ id: api.subject + ':' + c.id + ':' + (c.round + 1), kind: api.subject === 'physics' ? 'physics' : 'subject', subject: api.subject, kid: c.id, round: c.round + 1,
        reviewKind: rKind,
        wrongCount: diag.wrongCount || 0,
        incomingWrongCount: diag.incomingWrongCount || 0,
        failStreak: diag.failStreak || 0,
        circuitBroken: isCooldown,
        hasHintOnly: !!diag.hasHintOnly,
        overdueDays: overdueDaysFor(dueStr),
        dueDate: dueStr,
        title: (isConsolidate ? '巩固复习：' : (isCooldown ? '冷却复核：' : '复习：')) + l.title,
        objective: (l.objectives && l.objectives[0]) || '',
        minutes: reviewItemMinutes(api.subject, c.id, c, diag, isUni, 8),
        priority: isConsolidate ? 0.5 : 1,
        reason: reviewItemReason(diag, isUni, isConsolidate, '已到复习日期，先回看疑惑') });
    });
    // Carry unfinished started/review/remediation tasks without stacking unstarted backlog across days.
    Object.keys(state().days).filter(function (d) { return d < today(); }).sort().reverse().slice(0, 7).forEach(function (d) {
      state().days[d].items.forEach(function (item) {
        if (item.kind !== 'english' && item.kind !== 'english-material' && item.kind !== 'check' && !done(item) && valid(item) &&
            (started(item) || isReview(item) || item.kind === 'remediation')) {
          out.push(Object.assign({}, item, { minutes: currentItemMinutes(item), priority: Math.min(item.priority, 2), reason: '上次未完成，按今天时间继续' }));
        }
      });
    });
    var nextEn = englishNext();
    if (nextEn) {
      var nextEnCtx = englishContext({ kid: nextEn.lesson.id }), nextEnRound = nextEnCtx ? (nextEnCtx.round || 1) : 1;
      out.push({ id: 'english-course:' + nextEn.lesson.id + ':' + nextEnRound, kind: 'english-course', subject: 'english', kid: nextEn.lesson.id, round: nextEnRound,
        title: (nextEnRound > 1 ? '复习：' : '') + nextEn.lesson.title, objective: (nextEn.lesson.objectives && nextEn.lesson.objectives[0]) || '学习本课核心讲解并完成配套练习。', minutes: (Subjects.estimatedMinutes && Subjects.estimatedMinutes('english', nextEn.lesson.id)) || 15, priority: 4, reason: '从当前下一课推进英语一轮专题' });
    }
    var perSubjCap = Math.max(12, Math.min(60, Math.ceil((Number(cap) || 360) / 15) + 4));
    if (allowMulti) {
      var orderedEn = englishOrderLessons();
      var pendingEn = orderedEn.filter(function (l) { return Engine.dailyKnowledgeEnabled(l.id) && !learnedEnglish(l.id) && !isEnglishSkipped(l.id); });
      var scheduledEn = new Set(nextEn ? [nextEn.lesson.id] : []);
      pendingEn.slice(0, perSubjCap + 6).forEach(function (lesson) {
        if (scheduledEn.has(lesson.id) || scheduledEn.size >= perSubjCap) return;
        var missingPrereq = (lesson.prerequisites || []).filter(function (k) {
          return !englishPrereqMet(lesson.id, k, scheduledEn, 0);
        });
        if (missingPrereq.length) return;
        scheduledEn.add(lesson.id);
        var c = englishContext({ kid: lesson.id }), round = c ? (c.round || 1) : 1;
        out.push({ id: 'english-course:' + lesson.id + ':' + round, kind: 'english-course', subject: 'english', kid: lesson.id, round: round,
          title: (round > 1 ? '复习：' : '') + lesson.title, objective: (lesson.objectives && lesson.objectives[0]) || '学习本课核心讲解并完成配套练习。', minutes: (Subjects.estimatedMinutes && Subjects.estimatedMinutes('english', lesson.id)) || 15, priority: 5, reason: '按统一专题顺序继续推进' });
      });
    }
    SubjectLearning.all().forEach(function (api) {
      var next = api.next();
      if (!next) return;
      var c = api.state().contexts[next.id];
      out.push({ id: api.subject + ':' + next.id + ':' + (c ? c.round : 1), kind: api.subject === 'physics' ? 'physics' : 'subject', subject: api.subject, kid: next.id, round: c ? c.round : 1,
        title: (c && c.round > 1 ? '复习：' : '') + next.title, objective: (next.objectives && next.objectives[0]) || '', minutes: c && c.round > 1 ? 8 : ((Subjects.estimatedMinutes && Subjects.estimatedMinutes(api.subject, next.id)) || next.minutes || 20), priority: c && c.round > 1 ? 2 : 4, reason: c && c.round > 1 ? '继续本次复习' : (next.prerequisites && next.prerequisites.length) ? '前置内容已学过，可继续本课' : '从本学科基础起点开始' });
      if (allowMulti) {
        var orderList = (global.UNIFIED_LESSONS && global.UNIFIED_LESSONS.curriculum && global.UNIFIED_LESSONS.curriculum[api.subject] && global.UNIFIED_LESSONS.curriculum[api.subject].order) || api.data.order || [];
        var scheduledSci = new Set([next.id]);
        for (var i = 0; i < orderList.length && scheduledSci.size < perSubjCap; i++) {
          var kid = orderList[i];
          if (scheduledSci.has(kid) || api.completed(kid)) continue;
          var sciCtx = api.state().contexts[kid];
          var hasSciWork = !!(sciCtx && (sciCtx.readDone || sciCtx.conceptReview || Object.keys(sciCtx.responses || {}).length || Object.values(sciCtx.drafts || {}).some(Boolean)));
          if (global.Subjects && Subjects.skippedInfo && Subjects.skippedInfo(api.subject, kid) && !hasSciWork) continue;
          var l = api.lesson(kid);
          var missingPrereq = l ? api.prerequisites(kid).filter(function (pk) {
            if (scheduledSci.has(pk)) return false;
            var skInfo = global.Subjects && Subjects.skippedInfo ? Subjects.skippedInfo(api.subject, pk) : null;
            if (skInfo && skInfo.into && scheduledSci.has(skInfo.into)) return false;
            return true;
          }) : [];
          if (!l || missingPrereq.length) continue;
          scheduledSci.add(kid);
          out.push({ id: api.subject + ':' + kid + ':' + (sciCtx ? sciCtx.round : 1), kind: api.subject === 'physics' ? 'physics' : 'subject', subject: api.subject, kid: kid, round: sciCtx ? sciCtx.round : 1,
            title: l.title, objective: (l.objectives && l.objectives[0]) || '', minutes: (Subjects.estimatedMinutes && Subjects.estimatedMinutes(api.subject, kid)) || l.minutes || 20, priority: 5, reason: '按专题顺序继续推进' });
        }
      }
    });
    var ids = new Set();
    return out.sort(function (a, b) { return a.priority - b.priority; }).filter(function (x) { if (!subjects.includes(x.subject) || ids.has(x.id)) return false; ids.add(x.id); return true; });
  }
  function unmetPrereqsForNewCourse(x) {
    if (!(isCourse(x) || x.kind === 'english-course') || isReview(x)) return [];
    if (x.kind === 'english-course') {
      var enLesson = global.CourseContent && CourseContent.lesson(x.kid);
      return ((enLesson && enLesson.prerequisites) || []).filter(function (k) {
        return !englishPrereqMet(x.kid, k, null, 0);
      });
    }
    var api = learner(x);
    return api ? api.prerequisites(x.kid) : [];
  }
  function prereqsScheduled(x, items) {
    var unmet = unmetPrereqsForNewCourse(x);
    if (!unmet.length) return true;
    return unmet.every(function (pk) {
      var skHost = '';
      if (x.subject === 'english') {
        var em = englishSkippedMap();
        skHost = (em && em[pk] && em[pk].into) || '';
      } else if (global.Subjects && Subjects.skippedInfo) {
        var si = Subjects.skippedInfo(x.subject, pk);
        skHost = (si && si.into) || '';
      }
      return items.some(function (a) {
        return (isCourse(a) || a.kind === 'english-course') && a.subject === x.subject && (a.kid === pk || (skHost && a.kid === skHost));
      });
    });
  }
  var SUBJECT_MODALITY = { physics: 'quant', math: 'quant', english: 'language', chinese: 'language', chemistry: 'science', biology: 'science' };
  var COGNITIVE_RHYTHM_ORDER = ['physics', 'english', 'math', 'chinese', 'chemistry', 'biology'];
  function subjectModality(sid) { return SUBJECT_MODALITY[sid] || 'other'; }
  function rhythmRank(sid) { var idx = COGNITIVE_RHYTHM_ORDER.indexOf(sid); return idx >= 0 ? idx : 99; }
  function curriculumIndex(sid, kid) {
    if (!sid || !kid) return 999999;
    var u = global.UNIFIED_LESSONS, cur = u && u.curriculum && u.curriculum[sid];
    if (cur && Array.isArray(cur.order)) {
      var idx = cur.order.indexOf(kid);
      if (idx >= 0) return idx;
    }
    if (global.Subjects && typeof Subjects.curriculumPosition === 'function') {
      var pos = Subjects.curriculumPosition(sid, kid);
      if (typeof pos === 'number' && pos >= 0) return pos;
    }
    if (sid === 'english') {
      var enList = englishOrderLessons();
      for (var i = 0; i < enList.length; i++) if (enList[i] && enList[i].id === kid) return i;
      return 999999;
    }
    var api = global.SubjectLearning && SubjectLearning.get(sid);
    var ord = api && api.data && Array.isArray(api.data.order) ? api.data.order : null;
    if (ord) {
      var si = ord.indexOf(kid);
      if (si >= 0) return si;
    }
    return 999999;
  }
  function compareWithinSubjectReview(a, b) {
    var sa = a && a.started != null ? (a.started ? 1 : 0) : (a && started(a) ? 1 : 0);
    var sb = b && b.started != null ? (b.started ? 1 : 0) : (b && started(b) ? 1 : 0);
    if (sa !== sb) return sb - sa;
    var pa = a && a.priority != null ? Number(a.priority) : (a && a.consolidate ? 0.5 : 1);
    var pb = b && b.priority != null ? Number(b.priority) : (b && b.consolidate ? 0.5 : 1);
    if (pa !== pb) return pa - pb;
    var ca = curriculumIndex(a && a.subject, a && (a.kid || a.id));
    var cb = curriculumIndex(b && b.subject, b && (b.kid || b.id));
    if (ca !== cb) return ca - cb;
    return String((a && (a.kid || a.id)) || '').localeCompare(String((b && (b.kid || b.id)) || ''));
  }
  function summarizeSubjectReviewBurden(rows, weight) {
    var w = Number(weight) > 0 ? Number(weight) : 1;
    var startedCnt = 0, consCnt = 0, lightCnt = 0, wrongTotal = 0;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!r) continue;
      if (r.started || (r.kind && started(r))) startedCnt += 1;
      var isCons = r.reviewKind === 'consolidate' || r.consolidate === true || r.priority === 0.5;
      if (isCons) {
        consCnt += 1;
        wrongTotal += Math.max(1, Number(r.wrongCount) || 0);
      } else {
        lightCnt += 1;
      }
    }
    var burden = (consCnt * 2 + wrongTotal + lightCnt * 0.5) * w;
    return { startedCount: startedCnt, consolidateCount: consCnt, lightCount: lightCnt, wrongTotal: wrongTotal, weight: w, burden: burden };
  }
  function pickNextReviewSubject(sids, rowsBySubj, activeWeights, lastSubject, lastModality, prioritizeStarted) {
    if (!sids.length) return '';
    var hasAltSubject = sids.length > 1 && lastSubject && sids.some(function (sid) { return sid !== lastSubject; });
    var hasAltModality = sids.length > 1 && lastModality && sids.some(function (sid) { return subjectModality(sid) !== lastModality; });
    var info = {};
    var modCounts = {};
    for (var i = 0; i < sids.length; i++) {
      var s = sids[i];
      info[s] = summarizeSubjectReviewBurden(rowsBySubj[s] || [], (activeWeights && activeWeights[s]) || 1);
      var mKey = subjectModality(s);
      modCounts[mKey] = (modCounts[mKey] || 0) + 1;
    }
    var ranked = sids.slice().sort(function (a, b) {
      var ia = info[a], ib = info[b];
      if (prioritizeStarted) {
        var stA = ia.startedCount > 0 ? 1 : 0, stB = ib.startedCount > 0 ? 1 : 0;
        if (stA !== stB) return stB - stA;
      }
      if (hasAltSubject) {
        var repA = a === lastSubject ? 1 : 0, repB = b === lastSubject ? 1 : 0;
        if (repA !== repB) return repA - repB;
      }
      if (hasAltModality) {
        var modA = subjectModality(a) === lastModality ? 1 : 0;
        var modB = subjectModality(b) === lastModality ? 1 : 0;
        if (modA !== modB) return modA - modB;
      }
      var cA = ia.consolidateCount > 0 ? 1 : 0, cB = ib.consolidateCount > 0 ? 1 : 0;
      if (cA !== cB) return cB - cA;
      if (Math.abs(ib.burden - ia.burden) > 1e-6) return ib.burden - ia.burden;
      var mcDiff = (modCounts[subjectModality(b)] || 0) - (modCounts[subjectModality(a)] || 0);
      if (mcDiff !== 0) return mcDiff;
      if (ib.weight !== ia.weight) return ib.weight - ia.weight;
      return rhythmRank(a) - rhythmRank(b);
    });
    return ranked[0];
  }
  // 供「今天」与「待复习」双页共享的统一排序器：已开启优先 → 学科卡点/权重 + 文理交替 → 科内按巩固优先与课号正序。
  function sortDueCourses(rows, weights) {
    if (!Array.isArray(rows) || rows.length <= 1) return Array.isArray(rows) ? rows.slice() : [];
    var savedWeights = (state().preferences && state().preferences.weights) || (Store.get().settings && Store.get().settings.subjectWeights) || {};
    var activeWeights = {};
    ['english', 'math', 'physics', 'chemistry', 'biology', 'chinese'].forEach(function (sid) {
      var w = weights && weights[sid] != null ? Number(weights[sid]) : (savedWeights[sid] != null ? Number(savedWeights[sid]) : 1);
      activeWeights[sid] = Number.isFinite(w) && w > 0 ? Math.min(5, Math.max(1, Math.round(w))) : 1;
    });
    var startedRows = [], todoRows = [];
    for (var i = 0; i < rows.length; i++) {
      if (rows[i] && rows[i].started) startedRows.push(rows[i]);
      else if (rows[i]) todoRows.push(rows[i]);
    }
    function orderGroup(list, initSubj, initMod) {
      var bySubj = {};
      var sids = [];
      for (var k = 0; k < list.length; k++) {
        var r = list[k], sid = r.subject || 'other';
        if (!bySubj[sid]) { bySubj[sid] = []; sids.push(sid); }
        bySubj[sid].push(r);
      }
      sids.forEach(function (sid) { bySubj[sid].sort(compareWithinSubjectReview); });
      var out = [], rem = sids.slice(), lastS = initSubj || '', lastM = initMod || '';
      while (rem.length) {
        var nextSid = pickNextReviewSubject(rem, bySubj, activeWeights, lastS, lastM, false);
        rem = rem.filter(function (s) { return s !== nextSid; });
        out = out.concat(bySubj[nextSid]);
        lastS = nextSid;
        lastM = subjectModality(nextSid);
      }
      return { out: out, lastS: lastS, lastM: lastM };
    }
    var g1 = orderGroup(startedRows, '', '');
    var g2 = orderGroup(todoRows, g1.lastS, g1.lastM);
    return g1.out.concat(g2.out);
  }
  function isNewCourseTask(item) {
    return !!(item && (isCourse(item) || item.kind === 'english-course') && !isReview(item) && (item.priority == null || item.priority >= 4));
  }
  function hasReviewBrief(item) {
    if (!item || !item.kid) return false;
    var rb = global.REVIEW_BRIEFS && global.REVIEW_BRIEFS.by_lesson;
    var entry = rb && rb[item.kid];
    return !!(entry && entry.rounds && entry.rounds[String(item.round || 2)]);
  }
  function isV4NewCourse(item) {
    if (!item || !item.kid || isReview(item)) return false;
    if (!(isCourse(item) || item.kind === 'english-course')) return false;
    if (global.Subjects && typeof Subjects.isV4 === 'function') {
      return !!Subjects.isV4(item.subject, item.kid);
    }
    var u = global.UNIFIED_LESSONS && global.UNIFIED_LESSONS.lessons && global.UNIFIED_LESSONS.lessons[item.kid];
    return !!(u && u.practice_version === 'v4');
  }
  function isAiPrepared(item) {
    if (!item) return false;
    if (isReview(item)) return hasReviewBrief(item);
    return isV4NewCourse(item);
  }
  function normalizeFocusBlocks(items) {
    var seq = 0;
    var i = 0;
    while (i < items.length) {
      var cur = items[i];
      if (!cur || !cur.focusBlock || !cur.focusBlock.id) {
        i += 1;
        continue;
      }
      var rawId = cur.focusBlock.id;
      var subj = cur.subject;
      var origTier = cur.focusBlock.tier || '';
      var j = i + 1;
      while (j < items.length && items[j] && items[j].focusBlock && items[j].focusBlock.id === rawId && items[j].subject === subj) {
        j += 1;
      }
      seq += 1;
      var runLen = j - i;
      var sumMins = 0, revCnt = 0, newCnt = 0, hasPrepared = false;
      for (var k = i; k < j; k++) {
        sumMins += (items[k].minutes || 0);
        if (isReview(items[k])) revCnt += 1;
        else newCnt += 1;
        if (isAiPrepared(items[k])) hasPrepared = true;
      }
      var mode = (revCnt > 0 && newCnt > 0) ? 'review-to-new' : (revCnt > 0 ? 'review-only' : 'new-only');
      var modality = subjectModality(subj);
      var tier = hasPrepared ? 'prepared' : (origTier || 'regular');
      for (var m = i; m < j; m++) {
        items[m].focusBlock = { id: 'fb-' + seq, index: seq, pos: m - i + 1, size: runLen, minutes: sumMins, modality: modality, mode: mode, tier: tier, reviewCount: revCnt, newCount: newCnt };
      }
      i = j;
    }
    return items;
  }
  function needsRepair(planObj) {
    var p = planObj || plan();
    if (!p || p.curriculumVersion !== 7 || p.scheduleVersion !== 6) return true;
    if (p.reviewCap && Number(p.reviewCap) > 0) return true;
    if (Array.isArray(p.deferredReviews) && p.deferredReviews.length > 0) return true;
    var list = Array.isArray(p.items) ? visibleItems(p) : [];
    var seenIds = Object.create(null), groups = Object.create(null), prevId = '';
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (it && !done(it) && reviewNotYetDue(it)) return true;
      if (!it || !it.focusBlock || !it.focusBlock.id) { prevId = ''; continue; }
      var fid = it.focusBlock.id;
      if (fid !== prevId && seenIds[fid]) return true;
      seenIds[fid] = true; prevId = fid;
      if (!groups[fid]) groups[fid] = { subject: it.subject, sum: 0, count: 0, declaredMins: it.focusBlock.minutes, declaredSize: it.focusBlock.size };
      if (groups[fid].subject !== it.subject) return true;
      groups[fid].sum += (it.minutes || 0); groups[fid].count += 1;
    }
    var gKeys = Object.keys(groups);
    for (var g = 0; g < gKeys.length; g++) {
      var grp = groups[gKeys[g]];
      if (grp.declaredMins !== grp.sum || (grp.declaredSize && grp.declaredSize !== grp.count)) return true;
    }
    return false;
  }
  // 只按有实际结课记录的日子判断断档。计划放过几次、空了几天都不等于学过。
  function learningGaps(date, stateObj) {
    var srcState = stateObj || Store.get();
    var days = {}, bySubject = {}, firstEnglish = {}, englishCount = 0, recentMaterial = false;
    var since = Physics.dayKey(-7);
    function add(sid, at, first, material) {
      if (!at) return;
      var day = E.dateOf(at);
      if (!day || day < since || day > date) return;
      if (day < date) days[day] = true;
      (bySubject[sid] || (bySubject[sid] = {}))[day] = true;
      if (first) firstEnglish[day] = true;
      if (material && day === date) recentMaterial = true;
    }
    Object.keys((srcState.contentLearning || {}).contexts || {}).forEach(function (key) {
      var c = srcState.contentLearning.contexts[key];
      if (!c || !/^[KM]:/.test(key)) return;
      var firstDone = false;
      [c].concat(c.history || []).forEach(function (r) {
        var at = r.completedAt || (r.teaching || {}).selfCheckedAt;
        var first = key.indexOf('K:') === 0 && (r.round || 1) === 1;
        if (first && at) firstDone = true;
        add('english', at, first, key.indexOf('M:') === 0);
      });
      if (firstDone) englishCount++;
    });
    SubjectLearning.all().forEach(function (api) {
      var subState = srcState.subjectLearning && srcState.subjectLearning[api.subject];
      var ctxMap = stateObj ? ((subState && subState.contexts) || {}) : (api.state().contexts || {});
      Object.values(ctxMap).forEach(function (c) {
        if (c) [c].concat(c.history || []).forEach(function (r) { add(api.subject, r.completedAt); });
      });
    });
    var ordered = Object.keys(days).sort().reverse();
    function gap(seen) {
      if (seen[date]) return 0;
      var i = ordered.findIndex(function (day) { return !!seen[day]; });
      return i < 0 ? ordered.length : i;
    }
    return { gap: function (sid) { return gap(bySubject[sid] || {}); }, englishGap: gap(firstEnglish),
      englishCount: englishCount, materialToday: recentMaterial };
  }

  function pickEnglishMaterial(space) {
    if (space < 5) return null;
    var data = CourseContent.data, last = {}, choices = [];
    var labels = { reading: '阅读', listening: '听力', writing: '应用写作', gapfill: '七选五', cloze: '完形',
      filling: '语法填空', continuation: '读后续写' };
    Object.values(data.materials || {}).forEach(function (m) {
      if (!materialEnabled(m) || !labels[m.type]) return;
      var at = CourseContent.learningCompletedAt('M:' + m.id);
      if (at) { last[m.type] = Math.max(last[m.type] || 0, Date.parse(at)); return; }
      var minutes = Number(m.estimated_minutes);
      if (!(minutes > 0 && minutes <= space)) return;
      var c = materialContext(m.id), round = (c && c.round) || 1;
      choices.push({ id: 'english-material:' + m.id + ':' + round, kind: 'english-material', ref: m.id,
        subject: 'english', round: round, materialType: m.type, minutes: minutes,
        title: labels[m.type] + ' · ' + m.title, objective: m.type === 'listening' ? '先听再复述关键信息，最后核对原文。' :
          (m.model ? '先独立写，再对照范文检查一个易错表达。' : '先限时读完，作答后指出判断依据。'),
        reason: '换语境练英语，单独记录材料学习和作答' });
    });
    var order = Object.keys(labels);
    choices.sort(function (a, b) {
      return Number(started(b)) - Number(started(a)) || (last[a.materialType] || 0) - (last[b.materialType] || 0) ||
        order.indexOf(a.materialType) - order.indexOf(b.materialType);
    });
    return choices.find(function (x) {
      var resume = started(x);
      if (resume) x.reason = '继续上次的英语材料，保留已有作答';
      return data.materials[x.ref].question_ids.every(function (qid) {
        return data.questions[qid] && (resume || !E.seen(data.questions[qid]));
      });
    }) || null;
  }

  function generate(minutes, subjects, mode, weights, opts) {
    opts = opts || {};
    if (minutes == null) {
      var bsInit = getTodayBudgetState();
      minutes = bsInit.effectiveMinutes;
      if (!subjects) subjects = bsInit.effectiveSubjects;
      if (!mode) mode = bsInit.effectiveMode;
      if (!weights) weights = bsInit.effectiveWeights;
      if (bsInit.isTodayOverride && opts.todayOnly === undefined && opts.persistPreferences === undefined) opts = Object.assign({ todayOnly: true }, opts);
    }
    mode = mode || 'normal';
    minutes = Number(minutes);
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 960) return { ok: false, reason: '每天可用时间请填5至960分钟。' };
    subjects = Array.from(new Set(subjects || [])).filter(function (s) { return Subjects.registry[s] && Subjects.registry[s].enabled; });
    if (!subjects.length) return { ok: false, reason: '至少选择一个学科。' };
    var sync = Remediation.syncPapers(); if (!sync.ok) return sync;
    var savedWeights = (state().preferences && state().preferences.weights) || (Store.get().settings && Store.get().settings.subjectWeights) || {};
    var activeWeights = {};
    ['english', 'math', 'physics', 'chemistry', 'biology', 'chinese'].forEach(function (sid) {
      var w = weights && weights[sid] != null ? Number(weights[sid]) : (savedWeights[sid] != null ? Number(savedWeights[sid]) : 1);
      activeWeights[sid] = Number.isFinite(w) && w > 0 ? Math.min(5, Math.max(1, Math.round(w))) : 1;
    });
    var date = today(), previous = state().days[date], cap = mode === 'minimum' ? Math.min(minutes, 30) : minutes;
    var retainedAll = previous ? visibleItems(previous).filter(function (x) { return done(x) || (x.kind !== 'english' && !reviewNotYetDue(x) && (started(x) || x.kind==='check' && x.selected===true)); }).map(function (x) {
      var copy = E.clone(x);
      if (!done(copy)) copy.minutes = currentItemMinutes(copy);
      delete copy.focusBlock;
      return copy;
    }) : [];
    var fixedItems = [];
    var reblockReviews = [];
    retainedAll.forEach(function (copy) {
      if (!done(copy) && isReview(copy) && started(copy) && subjects.includes(copy.subject)) {
        reblockReviews.push(copy);
      } else {
        fixedItems.push(copy);
      }
    });
    var fixedUsed = fixedItems.reduce(function (n, x) { return n + (x.minutes || 0); }, 0);
    var reblockMins = reblockReviews.reduce(function (n, x) { return n + (x.minutes || 0); }, 0);
    var items;
    if (reblockReviews.length && fixedUsed + reblockMins <= cap) {
      items = fixedItems;
    } else {
      items = retainedAll;
      reblockReviews = [];
    }
    var fixedCount = items.length;
    var used = items.reduce(function (n, x) { return n + x.minutes; }, 0), pool = candidates(subjects, cap);
    var newCounts = {}, newMinutes = {}, newBlocks = {};
    subjects.forEach(function (sid) {
      newCounts[sid] = 0;
      newMinutes[sid] = 0;
      newBlocks[sid] = 0;
    });
    items.forEach(function (x) {
      if (isNewCourseTask(x)) {
        newCounts[x.subject] = (newCounts[x.subject] || 0) + 1;
        newMinutes[x.subject] = (newMinutes[x.subject] || 0) + (x.minutes || 0);
      }
    });
    var retainedNew = items.filter(isNewCourseTask);
    var seenRetainedSubj = {};
    retainedNew.forEach(function (x) {
      if (!seenRetainedSubj[x.subject]) {
        seenRetainedSubj[x.subject] = true;
        newBlocks[x.subject] = (newBlocks[x.subject] || 0) + 1;
      }
    });
    // 近 7 天各科已完成时长，用于在无复习压力的纯新课块间优先照顾近期少学学科。
    var recent = {};
    Object.keys(state().days).filter(function (d) { return d < date && d >= Physics.dayKey(-7); }).forEach(function (d) {
      visibleItems(state().days[d]).forEach(function (x) { var at = completion(x); if (at && E.dateOf(at) === d) recent[x.subject] = (recent[x.subject] || 0) + x.minutes; });
    });

    function scheduledAlready(id) {
      for (var i = 0; i < items.length; i++) if (items[i].id === id) return true;
      return false;
    }

    // 独立跨课项（试卷补习 / 物理独立检测，priority === 0）置顶先清
    var standaloneUrgent = pool.filter(function (x) { return x.priority === 0; });
    standaloneUrgent.forEach(function (x) {
      if (scheduledAlready(x.id)) return;
      if (used + reblockMins + x.minutes > cap) return;
      if (!prereqsScheduled(x, items)) return;
      items.push(E.clone(x));
      used += x.minutes;
    });

    var BLOCK_MAX_LESSONS = 2;
    var BLOCK_MAX_TOTAL = 4;
    var BLOCK_SINGLE_CUTOFF = 45;
    var BLOCK_REVIEW_ONLY_CUTOFF = 42;
    var BLOCK_MAX_MINUTES = 75;
    var BLOCK_REVIEW_TO_NEW_MAX_MINUTES = 72;
    var urgentCoursePool = pool.filter(function (x) { return x.priority > 0 && x.priority < 4; });
    if (reblockReviews.length) {
      var urgentIds = Object.create(null);
      urgentCoursePool.forEach(function (x) { urgentIds[x.id] = true; });
      reblockReviews.forEach(function (rr) {
        if (!urgentIds[rr.id]) {
          urgentCoursePool.unshift(rr);
          urgentIds[rr.id] = true;
        }
      });
    }
    var newPool = pool.filter(function (x) { return x.priority >= 4; });

    function isPriorityTier(x) {
      return isAiPrepared(x) || started(x);
    }
    var preparedUrgentPool = urgentCoursePool.filter(isPriorityTier);
    var regularUrgentPool = urgentCoursePool.filter(function (x) { return !isPriorityTier(x); });
    var preparedNewPool = newPool.filter(isPriorityTier);
    var regularNewPool = newPool.filter(function (x) { return !isPriorityTier(x); });

    function fittingFromUrgent(srcPool, sid) {
      return srcPool.filter(function (x) {
        return x.subject === sid && !scheduledAlready(x.id) && used + x.minutes <= cap && prereqsScheduled(x, items);
      }).sort(compareWithinSubjectReview);
    }
    function remainingMinutesIn(srcPool, excludeSid) {
      var sum = 0;
      for (var i = 0; i < srcPool.length; i++) {
        var u = srcPool[i];
        if (excludeSid && u.subject === excludeSid) continue;
        if (scheduledAlready(u.id)) continue;
        sum += (u.minutes || 0);
      }
      return sum;
    }
    function fittingFromNew(srcPool, sid, extraReserve) {
      var res = extraReserve || 0;
      return srcPool.filter(function (x) {
        return x.subject === sid && !scheduledAlready(x.id) && used + x.minutes + res <= cap && prereqsScheduled(x, items);
      });
    }
    function eligibleNewSubjectsIn(srcPool, extraReserve) {
      return subjects.filter(function (sid) { return fittingFromNew(srcPool, sid, extraReserve).length > 0; });
    }
    function reserveMinutesForPeersIn(srcPool, currentSid, currentRatio, elig, extraReserve) {
      var reserve = 0;
      for (var i = 0; i < elig.length; i++) {
        var other = elig[i];
        if (other === currentSid) continue;
        var otherRatio = (newBlocks[other] || 0) / (activeWeights[other] || 1);
        if (otherRatio <= currentRatio + 1e-6) {
          var cands = fittingFromNew(srcPool, other, extraReserve);
          if (cands.length) reserve += cands[0].minutes;
        }
      }
      return reserve;
    }

    var focusBlockSeq = 0;
    var lastBlockSubject = retainedNew.length ? retainedNew[retainedNew.length - 1].subject : '';
    var lastBlockModality = lastBlockSubject ? subjectModality(lastBlockSubject) : '';

    // 保住已开始和明显逾期的复习。时间紧时先处理这些课，备课状态不改变紧迫性。
    var critical = urgentCoursePool.filter(function (x) {
      return started(x) || x.overdueDays >= 2 || x.wrongCount > 0 || x.incomingWrongCount > 0 || x.circuitBroken;
    });
    var overdue = critical.filter(function (x) { return x.overdueDays >= 2 || started(x); });
    var tight = used + remainingMinutesIn(urgentCoursePool, '') > cap;
    if (tight) {
      runUrgentPhase(critical.filter(started), [], 'regular', null);
      runUrgentPhase(critical, [], 'regular', null);
    } else {
      // 长日先处理一个紧迫复习块，其余复习继续预留时间，避免新进度排在十几项之后。
      runUrgentPhase(overdue, [], 'regular', null, true);
    }
    if (mode !== 'minimum') {
      var gaps = learningGaps(date);
      function gapForLead(sid) {
        return sid === 'english' && gaps.englishCount ? Math.max(gaps.englishGap, gaps.gap(sid)) : gaps.gap(sid);
      }
      var skipped = subjects.filter(function (sid) {
        if (items.some(function (x) { return x.subject === sid && isReview(x); }) &&
            !(sid === 'english' && gaps.englishGap >= 2)) return false;
        return gaps.gap(sid) >= 3 || (sid === 'english' && gaps.englishCount && gaps.englishGap >= 2);
      }).sort(function (a, b) {
        return gapForLead(b) - gapForLead(a) ||
          Number(b === 'english' && gaps.englishGap >= 2 && !!gaps.englishCount) - Number(a === 'english' && gaps.englishGap >= 2 && !!gaps.englishCount) ||
          (recent[a] || 0) - (recent[b] || 0) || activeWeights[b] - activeWeights[a];
      });
      // 最多提早一节正课，找本科下一节已满足先修的课，不能用后面更短的一节插队。
      skipped.some(function (sid) {
        if (newCounts[sid] || urgentCoursePool.some(function (x) { return x.subject === sid && !isReview(x); })) return false;
        var next = newPool.find(function (x) {
          return x.subject === sid && isNewCourseTask(x) && !scheduledAlready(x.id) && prereqsScheduled(x, items);
        });
        if (!next || used + next.minutes + remainingMinutesIn(urgentCoursePool, '') > cap) return false;
        var lead = E.clone(next);
        lead.reason = sid === 'english' && gaps.englishGap >= 2 ? '英语旧课照常复习，今天推进下一节正课' :
          '最近 ' + gaps.gap(sid) + ' 个学习日未学这科，今天接上';
        items.push(lead);
        used += lead.minutes;
        newBlocks[sid]++; newCounts[sid]++; newMinutes[sid] += lead.minutes;
        lastBlockSubject = sid; lastBlockModality = subjectModality(sid);
        return true;
      });
      if (subjects.includes('english') && gaps.englishCount >= 2 && !gaps.materialToday &&
          !items.some(function (x) { return x.kind === 'english-material'; })) {
        var material = pickEnglishMaterial(cap - used - remainingMinutesIn(urgentCoursePool, ''));
        if (material) cap -= material.minutes;
      }
    }

    if (!tight) runUrgentPhase(overdue, [], 'regular', null);

    // 若今天保留了 1 节刚完成/进行中的新课且尚无同科第 2 节，先判断能否就地续上第 2 节完成当前专注块（绝不挤占未排到期复习）。
    if (mode !== 'minimum' && retainedNew.length && items[items.length - 1] === retainedNew[retainedNew.length - 1]) {
      var tailRetained = retainedNew[retainedNew.length - 1];
      var tailSid = tailRetained.subject;
      if (newCounts[tailSid] === 1 && (tailRetained.minutes || 0) < BLOCK_SINGLE_CUTOFF) {
        var tailUrgentReserve = remainingMinutesIn(urgentCoursePool, '');
        var tailNewPool = isAiPrepared(tailRetained) && fittingFromNew(preparedNewPool, tailSid, tailUrgentReserve).length ? preparedNewPool : newPool;
        var tailNexts = fittingFromNew(tailNewPool, tailSid, tailUrgentReserve);
        var eligNow = eligibleNewSubjectsIn(tailNewPool, tailUrgentReserve);
        var tailRatio = Math.max(0, ((newBlocks[tailSid] || 1) - 1)) / (activeWeights[tailSid] || 1);
        if (tailNexts.length && (tailRetained.minutes || 0) + tailNexts[0].minutes <= BLOCK_MAX_MINUTES &&
            used + tailNexts[0].minutes + tailUrgentReserve + reserveMinutesForPeersIn(tailNewPool, tailSid, tailRatio, eligNow, tailUrgentReserve) <= cap) {
          var contItem = E.clone(tailNexts[0]);
          focusBlockSeq += 1;
          var contTotalMins = (tailRetained.minutes || 0) + contItem.minutes;
          var contTier = (isAiPrepared(tailRetained) || isAiPrepared(contItem)) ? 'prepared' : 'regular';
          tailRetained.focusBlock = { id: 'fb-' + focusBlockSeq, index: focusBlockSeq, pos: 1, size: 2, minutes: contTotalMins, modality: subjectModality(tailSid), mode: 'new-only', tier: contTier, reviewCount: 0, newCount: 2 };
          contItem.focusBlock = { id: 'fb-' + focusBlockSeq, index: focusBlockSeq, pos: 2, size: 2, minutes: contTotalMins, modality: subjectModality(tailSid), mode: 'new-only', tier: contTier, reviewCount: 0, newCount: 2 };
          contItem.reason = '同科连堂第 2/2 节 · 趁热打铁巩固本专题，避免切换打断心流';
          items.push(contItem);
          used += contItem.minutes;
          newCounts[tailSid] = (newCounts[tailSid] || 0) + 1;
          newMinutes[tailSid] = (newMinutes[tailSid] || 0) + contItem.minutes;
        }
      }
    }

    // scheduleVersion 6：两梯队编排（AI 已备/精讲课优先成块，其余常规课顺延至后续专注块）+ 单块最多 4 节封顶防爆块。
    function runUrgentPhase(srcUrgent, srcNew, tierName, extraUrgentReserveFn, firstBlockOnly) {
      while (true) {
        var urgentBySubj = {};
        var urgentSubjs = [];
        for (var ui = 0; ui < subjects.length; ui++) {
          var uSid = subjects[ui];
          var uList = fittingFromUrgent(srcUrgent, uSid);
          if (uList.length) {
            urgentBySubj[uSid] = uList;
            urgentSubjs.push(uSid);
          }
        }
        if (!urgentSubjs.length) break;

        var chosenUrgentSid = pickNextReviewSubject(urgentSubjs, urgentBySubj, activeWeights, lastBlockSubject, lastBlockModality, true);
        var blockItems = [];
        var revInBlock = 0;
        var newInBlock = 0;
        var blockMins = 0;
        var urgentToAdd = urgentBySubj[chosenUrgentSid] || [];

        for (var k = 0; k < urgentToAdd.length; k++) {
          if (blockItems.length >= BLOCK_MAX_TOTAL) break;
          var uCand = urgentToAdd[k];
          if (scheduledAlready(uCand.id)) continue;
          if (used + uCand.minutes > cap) continue;
          if (!prereqsScheduled(uCand, items)) continue;
          if (blockItems.length > 0 && blockMins + uCand.minutes > BLOCK_MAX_MINUTES) break;
          var uCloned = E.clone(uCand);
          blockItems.push(uCloned);
          items.push(uCloned);
          used += uCloned.minutes;
          blockMins += uCloned.minutes;
          if (isReview(uCloned)) {
            revInBlock += 1;
          } else {
            newInBlock += 1;
            newCounts[chosenUrgentSid] = (newCounts[chosenUrgentSid] || 0) + 1;
            newMinutes[chosenUrgentSid] = (newMinutes[chosenUrgentSid] || 0) + uCloned.minutes;
          }
        }
        if (!blockItems.length) break;

        // 本学科复习若未达单块上限（<4 节且 <42 分钟），则在绝不挤占他科到期复习的前提下，无缝衔接 1–2 节同梯队新课。
        if (mode !== 'minimum' && blockItems.length < BLOCK_MAX_TOTAL && blockMins < BLOCK_REVIEW_ONLY_CUTOFF) {
          var otherUrgentReserve = remainingMinutesIn(srcUrgent, chosenUrgentSid) + (extraUrgentReserveFn ? extraUrgentReserveFn() : 0);
          var eligBeforeNew = eligibleNewSubjectsIn(srcNew, otherUrgentReserve);
          var subjNewRatio = (newBlocks[chosenUrgentSid] || 0) / (activeWeights[chosenUrgentSid] || 1);
          while (newInBlock < BLOCK_MAX_LESSONS && blockItems.length < BLOCK_MAX_TOTAL) {
            var followNew = fittingFromNew(srcNew, chosenUrgentSid, otherUrgentReserve);
            if (!followNew.length) break;
            var nCand = followNew[0];
            if (used + nCand.minutes + otherUrgentReserve > cap) break;
            if (newInBlock === 0) {
              if (blockMins + nCand.minutes > BLOCK_REVIEW_TO_NEW_MAX_MINUTES && revInBlock >= 2) break;
            } else {
              if (blockMins >= BLOCK_SINGLE_CUTOFF) break;
              if (blockMins + nCand.minutes > BLOCK_MAX_MINUTES) break;
              var peerRes = reserveMinutesForPeersIn(srcNew, chosenUrgentSid, subjNewRatio, eligBeforeNew, otherUrgentReserve);
              if (used + nCand.minutes + otherUrgentReserve + peerRes > cap) break;
            }
            var nCloned = E.clone(nCand);
            blockItems.push(nCloned);
            items.push(nCloned);
            used += nCloned.minutes;
            blockMins += nCloned.minutes;
            newInBlock += 1;
            newCounts[chosenUrgentSid] = (newCounts[chosenUrgentSid] || 0) + 1;
            newMinutes[chosenUrgentSid] = (newMinutes[chosenUrgentSid] || 0) + nCloned.minutes;
          }
        }

        focusBlockSeq += 1;
        var uBlockMode = (revInBlock > 0 && newInBlock > 0) ? 'review-to-new' : (revInBlock > 0 ? 'review-only' : 'new-only');
        var uBlockSize = blockItems.length;
        for (var ubi = 0; ubi < uBlockSize; ubi++) {
          blockItems[ubi].focusBlock = { id: 'fb-' + focusBlockSeq, index: focusBlockSeq, pos: ubi + 1, size: uBlockSize, minutes: blockMins, modality: subjectModality(chosenUrgentSid), mode: uBlockMode, tier: tierName, reviewCount: revInBlock, newCount: newInBlock };
          if (uBlockMode === 'review-to-new' && !isReview(blockItems[ubi])) {
            blockItems[ubi].reason = newInBlock >= 2 && ubi === uBlockSize - 1 ? '同科连堂续进 · 复习热身后连续打通本专题' : '以旧带新 · 紧接本学科复习趁热推进下一节新课';
          }
        }
        if (newInBlock > 0) newBlocks[chosenUrgentSid] = (newBlocks[chosenUrgentSid] || 0) + 1;
        lastBlockSubject = chosenUrgentSid; lastBlockModality = subjectModality(chosenUrgentSid);
        if (firstBlockOnly) break;
      }
    }

    function runNewPhase(srcNew, tierName, extraUrgentReserveFn) {
      while (true) {
        var urgentReserve = extraUrgentReserveFn ? extraUrgentReserveFn() : 0;
        var elig = eligibleNewSubjectsIn(srcNew, urgentReserve);
        if (!elig.length) break;
        var minBlockRatio = Infinity;
        elig.forEach(function (sid) {
          var r = (newBlocks[sid] || 0) / (activeWeights[sid] || 1);
          if (r < minBlockRatio) minBlockRatio = r;
        });
        var band = elig.filter(function (sid) {
          return ((newBlocks[sid] || 0) / (activeWeights[sid] || 1)) <= minBlockRatio + 1e-6;
        });
        var hasAltSubject = band.length > 1 && lastBlockSubject && band.some(function (sid) { return sid !== lastBlockSubject; });
        band.sort(function (a, b) {
          if (hasAltSubject) {
            var repA = a === lastBlockSubject ? 1 : 0;
            var repB = b === lastBlockSubject ? 1 : 0;
            if (repA !== repB) return repA - repB;
          }
          var wa = activeWeights[a] || 1, wb = activeWeights[b] || 1;
          if (lastBlockModality) {
            var modSameA = subjectModality(a) === lastBlockModality ? 1 : 0;
            var modSameB = subjectModality(b) === lastBlockModality ? 1 : 0;
            if (modSameA !== modSameB) return modSameA - modSameB;
          }
          if (tierName === 'prepared') {
            var remCntA = 0, remCntB = 0;
            for (var ri = 0; ri < srcNew.length; ri++) {
              var rx = srcNew[ri];
              if (scheduledAlready(rx.id)) continue;
              if (rx.subject === a) remCntA += 1;
              else if (rx.subject === b) remCntB += 1;
            }
            var blkLeftA = Math.ceil(remCntA / BLOCK_MAX_LESSONS);
            var blkLeftB = Math.ceil(remCntB / BLOCK_MAX_LESSONS);
            if (blkLeftA !== blkLeftB) return blkLeftB - blkLeftA;
          }
          var recDiff = (recent[a] || 0) / wa - (recent[b] || 0) / wb;
          if (Math.abs(recDiff) > 1e-6) return recDiff;
          var minDiff = (newMinutes[a] || 0) / wa - (newMinutes[b] || 0) / wb;
          if (Math.abs(minDiff) > 1e-6) return minDiff;
          var remDiff = fittingFromNew(srcNew, b, urgentReserve).length - fittingFromNew(srcNew, a, urgentReserve).length;
          if (remDiff !== 0) return remDiff;
          return rhythmRank(a) - rhythmRank(b);
        });

        var chosenSid = band[0];
        var chosenRatio = (newBlocks[chosenSid] || 0) / (activeWeights[chosenSid] || 1);
        var firstCand = fittingFromNew(srcNew, chosenSid, urgentReserve)[0];
        if (!firstCand) break;

        focusBlockSeq += 1;
        var newBlockItems = [E.clone(firstCand)];
        items.push(newBlockItems[0]);
        used += newBlockItems[0].minutes;
        newCounts[chosenSid] = (newCounts[chosenSid] || 0) + 1;
        newMinutes[chosenSid] = (newMinutes[chosenSid] || 0) + newBlockItems[0].minutes;
        var newBlockMins = newBlockItems[0].minutes;

        while (newBlockItems.length < BLOCK_MAX_LESSONS && newBlockMins < BLOCK_SINGLE_CUTOFF) {
          var nextCands = fittingFromNew(srcNew, chosenSid, urgentReserve);
          if (!nextCands.length) break;
          var cand2 = nextCands[0];
          if (newBlockMins + cand2.minutes > BLOCK_MAX_MINUTES) break;
          var reserve = reserveMinutesForPeersIn(srcNew, chosenSid, chosenRatio, elig, urgentReserve);
          if (used + cand2.minutes + urgentReserve + reserve > cap) break;
          var cloned2 = E.clone(cand2);
          newBlockItems.push(cloned2);
          items.push(cloned2);
          used += cloned2.minutes;
          newBlockMins += cloned2.minutes;
          newCounts[chosenSid] = (newCounts[chosenSid] || 0) + 1;
          newMinutes[chosenSid] = (newMinutes[chosenSid] || 0) + cloned2.minutes;
        }

        var blockSize = newBlockItems.length;
        for (var bi = 0; bi < blockSize; bi++) {
          newBlockItems[bi].focusBlock = { id: 'fb-' + focusBlockSeq, index: focusBlockSeq, pos: bi + 1, size: blockSize, minutes: newBlockMins, modality: subjectModality(chosenSid), mode: 'new-only', tier: tierName, reviewCount: 0, newCount: blockSize };
          if (blockSize >= 2) {
            newBlockItems[bi].reason = bi === 0 ? ('深度专注块（连堂 ' + blockSize + ' 节 · 约 ' + newBlockMins + ' 分钟）· 连续进入状态')
              : ('同科连堂第 ' + (bi + 1) + '/' + blockSize + ' 节 · 趁热打铁巩固本专题，避免切换打断心流');
          }
        }
        newBlocks[chosenSid] = (newBlocks[chosenSid] || 0) + 1;
        lastBlockSubject = chosenSid; lastBlockModality = subjectModality(chosenSid);
      }
    }

    var reserveRegularUrgent = function () { return remainingMinutesIn(regularUrgentPool, ''); };
    function reserveFirstBlocks() {
      var due = reserveRegularUrgent(), reserve = 0;
      // 先让已备科目各开一块。再开第二块前，给仍未出现且有完整候选的常规科目留位。
      if (subjects.some(function (sid) { return !newBlocks[sid] && fittingFromNew(preparedNewPool, sid, due).length; })) return due;
      subjects.forEach(function (sid) {
        if (newBlocks[sid] || items.some(function (x) { return isReview(x) && x.subject === sid; })) return;
        var first = fittingFromNew(regularNewPool, sid, due)[0];
        if (first) {
          reserve += first.minutes;
          if (first.minutes >= BLOCK_SINGLE_CUTOFF) return;
          var second = regularNewPool.find(function (x) {
            return x.subject === sid && x.id !== first.id && !scheduledAlready(x.id) &&
              prereqsScheduled(x, items.concat(first)) && first.minutes + x.minutes <= BLOCK_MAX_MINUTES;
          });
          if (second) reserve += second.minutes;
        }
      });
      return due + reserve;
    }
    // 梯队一：AI 已备复习 + 衔接精讲正课 → 其余各科 AI 精讲正课（全程为常规到期复习预留时间，绝不漏复习）
    runUrgentPhase(preparedUrgentPool, preparedNewPool, 'prepared', reserveRegularUrgent);
    runNewPhase(preparedNewPool, 'prepared', reserveFirstBlocks);
    // 梯队二：尚未单写讲义的常规到期复习 → 其余常规后续正课
    runUrgentPhase(regularUrgentPool, regularNewPool, 'regular', null);
    runNewPhase(regularNewPool, 'regular', null);
    // 兜底：若存在依赖常规新课作为前置的已备新课，在常规课入队后再补收
    runNewPhase(preparedNewPool, 'prepared', null);

    // 材料占用真实预算，排在复习块之后，避免拆开同科的复习与衔接课。
    if (material) {
      cap += material.minutes;
      var insertAt = Math.max(fixedCount, items.findIndex(function (x) { return !x.focusBlock && x.kind !== 'remediation' && x.kind !== 'check' && !done(x); }) + 1);
      for (var mi = 0; mi < items.length; mi++) {
        if (isReview(items[mi]) || items[mi].kind === 'remediation' || items[mi].kind === 'check') {
          insertAt = Math.max(insertAt, mi + 1);
          while (insertAt < items.length && items[mi].focusBlock && items[insertAt].focusBlock &&
              items[mi].focusBlock.id === items[insertAt].focusBlock.id) insertAt++;
        }
      }
      items.splice(insertAt, 0, material);
      used += material.minutes;
    }

    // 极端预算兜底：确保先前进行中的复习课绝不丢失
    if (reblockReviews.length) {
      reblockReviews.forEach(function (rr) {
        if (!scheduledAlready(rr.id)) {
          focusBlockSeq += 1;
          rr.focusBlock = { id: 'fb-' + focusBlockSeq, index: focusBlockSeq, pos: 1, size: 1, minutes: rr.minutes || 0, modality: subjectModality(rr.subject), mode: 'review-only', reviewCount: 1, newCount: 0 };
          items.unshift(rr);
        }
      });
    }
    // 为保留在头部但未归块的进行中课程补配独立单节块，防止前端脱块
    items.forEach(function (it) {
      if (!it || it.focusBlock || done(it)) return;
      if (!(isCourse(it) || it.kind === 'english-course' || it.kind === 'english-material')) return;
      focusBlockSeq += 1;
      var revFlag = isReview(it);
      it.focusBlock = { id: 'fb-' + focusBlockSeq, index: focusBlockSeq, pos: 1, size: 1, minutes: it.minutes || 0, modality: subjectModality(it.subject), mode: revFlag ? 'review-only' : 'new-only', reviewCount: revFlag ? 1 : 0, newCount: revFlag ? 0 : 1 };
    });
    normalizeFocusBlocks(items);

    var isTodayOnly = mode === 'minimum' || opts.todayOnly === true;
    var skipPersistPrefs = isTodayOnly || opts.persistPreferences === false;
    return Store.transaction(function () {
      if (!skipPersistPrefs) {
        Store.get().settings.dailyMinutes = minutes;
        Store.get().settings.subjectWeights = Object.assign({}, activeWeights);
        state().preferences = { subjects: subjects, mode: 'normal', weights: Object.assign({}, activeWeights) };
        if (opts.keepTodayOverride !== true) state().todayBudgetOverride = null;
      } else if (isTodayOnly) {
        state().todayBudgetOverride = { date: date, minutes: cap, requestedMinutes: minutes, mode: mode, subjects: subjects.slice(), weights: Object.assign({}, activeWeights), updatedAt: new Date().toISOString() };
      } else if (opts.clearTodayOverride === true || (state().todayBudgetOverride && state().todayBudgetOverride.date !== date)) {
        state().todayBudgetOverride = null;
      }
      delete Store.get().settings.dailyReviewCap;
      var revisions = previous ? (previous.revisions || []).concat([{ at: new Date().toISOString(), budget: previous.budget, items: E.clone(previous.items) }]).slice(-20) : [];
      var migrations = previous ? E.clone(previous.migrationHistory || []) : [];
      if (previous && previous.curriculumVersion !== 7) migrations.push({ at: new Date().toISOString(), fromVersion: previous.curriculumVersion || null, toVersion: 7,
        budget: previous.budget, items: E.clone(previous.items), revisions: E.clone(previous.revisions || []) });
      state().days[date] = { date: date, budget: cap, minutes: minutes, mode: mode, isTodayOverride: isTodayOnly, subjects: subjects, weights: Object.assign({}, activeWeights), items: items, activeBlockId: '', lastItemId: '', revisions: revisions, migrationHistory: migrations, curriculumVersion: 7, scheduleVersion: 6, updatedAt: new Date().toISOString() };
      if (previous && previous.activeBlockId) {
        var prevIds = previous.items.filter(function (x) { return x.focusBlock && x.focusBlock.id === previous.activeBlockId; }).map(function (x) { return x.id; });
        var kept = items.find(function (x) { return x.focusBlock && !done(x) && prevIds.includes(x.id); });
        if (kept) {
          state().days[date].activeBlockId = kept.focusBlock.id;
          if (prevIds.includes(previous.lastItemId) && scheduledAlready(previous.lastItemId)) state().days[date].lastItemId = previous.lastItemId;
        }
      }
      invalidateBatch();
      return { ok: true, plan: state().days[date] };
    });
  }
  function addCheck(kid) {
    if(!PhysicsChecks.due().includes(kid))return {ok:false,reason:'当前没有可加入的独立检测，可从课程页查看检测记录。'};
    var p=plan();
    if(!p){var bs=getTodayBudgetState(),r=generate(bs.effectiveMinutes,bs.effectiveSubjects,bs.effectiveMode,bs.effectiveWeights,bs.isTodayOverride?{todayOnly:true}:{persistPreferences:false});if(!r.ok)return r;p=r.plan;}
    var summary=PhysicsChecks.summary(kid),id='check:'+kid+':'+summary.attempts;
    if(p.items.some(function(x){return x.id===id && x.selected===true;}))return {ok:true,already:true};
    if (p.items.reduce(function (n, x) { return n + (x.minutes || 0); }, 0) + 5 > p.budget)
      return { ok: false, reason: '今天的预算放不下这 5 分钟。可以直接在课程页检测，或调整今天的安排。' };
    return Store.transaction(function(){
      var current=state().days[today()],item={id:id,kind:'check',subject:'physics',kid:kid,baseline:summary.attempts,selected:true,
        title:(summary.last?'隔天换题：':'独立检测：')+Physics.lesson(kid).title,objective:'自愿加入：独立作答并提交后，再核对答案与依据。',minutes:5,priority:2,reason:'你主动加入今天的独立检测'};
      current.items=current.items.filter(function(x){return x.id!==id;}).concat(item);current.updatedAt=new Date().toISOString();
      return {ok:true,item:item};
    });
  }
  function isValidDayKey(d) {
    if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
    var parts = d.split('-');
    var y = Number(parts[0]), m = Number(parts[1]), day = Number(parts[2]);
    if (m < 1 || m > 12 || day < 1 || day > 31) return false;
    var dt = new Date(Date.UTC(y, m - 1, day));
    return dt.getUTCFullYear() === y && (dt.getUTCMonth() + 1) === m && dt.getUTCDate() === day;
  }
  function dayNumber(dateStr) {
    var parts = dateStr.split('-');
    return Math.floor(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])) / 86400000);
  }
  // 只读采集全历史活跃学习日期及事件次数（不写 Store、不产生掌握度证据、不计纯曝光）。
  function collectActivityCounts(s) {
    var counts = {};
    function recordKey(d) { if (isValidDayKey(d)) counts[d] = (counts[d] || 0) + 1; }
    function recordAt(at) { if (!at) return; var d = E.dateOf(at); if (d) recordKey(d); }
    (Array.isArray(s.question_attempts) ? s.question_attempts : []).forEach(function (a) { if (a) recordAt(a.at); });
    Object.values((s.contentLearning || {}).contexts || {}).forEach(function (c) {
      if (!c) return;
      [c].concat(Array.isArray(c.history) ? c.history : []).forEach(function (v) {
        if (!v || !v.teaching) return;
        recordAt(v.teaching.selfCheckedAt || v.teaching.updatedAt);
        if (Array.isArray(v.teaching.studyDates)) v.teaching.studyDates.forEach(recordKey);
      });
    });
    (global.SubjectLearning ? SubjectLearning.all() : []).forEach(function (api) {
      if (!api || !api.subject) return;
      var sub = s.subjectLearning && s.subjectLearning[api.subject], contexts = (sub && sub.contexts) || {};
      Object.values(contexts).forEach(function (c) {
        if (!c) return;
        [c].concat(Array.isArray(c.history) ? c.history : []).forEach(function (v) {
          if (!v) return;
          recordAt(v.completedAt);
          if (v.conceptReview) { recordAt(v.conceptReview.at); if (Array.isArray(v.conceptReview.studyDates)) v.conceptReview.studyDates.forEach(recordKey); }
          Object.values(v.responses || {}).forEach(function (r) { if (r) recordAt(r.markedAt || r.at); });
        });
      });
    });
    Object.values((s.physicsChecks && s.physicsChecks.attempts) || {}).forEach(function (a) { if (a && a.submittedAt) recordAt(a.submittedAt); });
    ((s.paperLibrary && s.paperLibrary.attempts && global.Papers && Papers.attempts) ? Papers.attempts() : []).forEach(function (a) { if (a && a.submittedAt) recordAt(a.submittedAt); });
    ((s.remediation && s.remediation.items && global.Remediation && Remediation.list) ? Remediation.list() : []).forEach(function (r) {
      if (r) (Array.isArray(r.history) ? r.history : []).forEach(function (a) { if (a && a.submittedAt) recordAt(a.submittedAt); });
    });
    Object.values(s.dayLogs || {}).forEach(function (log) { if (log && log.minutes > 0) recordAt(log.at); });
    return counts;
  }
  function buildActivityResult(countsByDate, numDays) {
    var n = (numDays === undefined || numDays === null || numDays === '') ? 182 : Math.floor(Number(numDays));
    if (!Number.isFinite(n) || n < 0) n = 182;
    var days = [];
    for (var i = n - 1; i >= 0; i--) {
      var d = Physics.dayKey(-i), count = countsByDate[d] || 0;
      days.push({ date: d, count: count, level: count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4 });
    }
    var activeDates = Object.keys(countsByDate).filter(function (k) { return countsByDate[k] > 0; }).sort();
    var currentMonth = today().slice(0, 7), longestStreak = 0, currentStreak = 0, prevNum = null;
    activeDates.forEach(function (k) {
      var num = dayNumber(k);
      currentStreak = (prevNum !== null && num === prevNum + 1) ? (currentStreak + 1) : 1;
      if (currentStreak > longestStreak) longestStreak = currentStreak;
      prevNum = num;
    });
    return { days: days, totalActiveDays: activeDates.length, longestStreak: longestStreak, monthActiveDays: activeDates.filter(function (k) { return k.slice(0, 7) === currentMonth; }).length };
  }
  function activityDays(numDays) {
    return buildActivityResult(collectActivityCounts(Store.get()), numDays);
  }
  var _metricsCache = { state: null, stamp: '', value: null };
  function metricsStamp(s) {
    var rev = (global.Store && typeof global.Store.revision === 'function') ? global.Store.revision() : 0;
    var qa = s.question_attempts || [], att = s.attempts || [];
    var pa = (s.physicsChecks && s.physicsChecks.attempts) || {};
    var paKeys = Object.keys(pa), paSub = 0;
    for (var i = 0; i < paKeys.length; i++) if (pa[paKeys[i]] && pa[paKeys[i]].submittedAt) paSub++;
    var pap = (s.paperLibrary && s.paperLibrary.attempts) || {};
    var papKeys = Object.keys(pap), papSub = 0;
    for (var j = 0; j < papKeys.length; j++) if (pap[papKeys[j]] && pap[papKeys[j]].submittedAt) papSub++;
    var rem = (s.remediation && s.remediation.items) || {};
    var remKeys = Object.keys(rem), remHist = 0, remAct = 0;
    for (var k = 0; k < remKeys.length; k++) {
      var r = rem[remKeys[k]];
      if (r) { remHist += (r.history && r.history.length) || 0; if (r.active) remAct++; }
    }
    var ctxStamp = 0;
    var enCtx = (s.contentLearning && s.contentLearning.contexts) || {};
    var enKeys = Object.keys(enCtx);
    for (var e = 0; e < enKeys.length; e++) {
      var ec = enCtx[enKeys[e]];
      if (!ec) continue;
      if (ec.completedAt) ctxStamp += 1;
      if (ec.exposures) ctxStamp += Object.keys(ec.exposures).length * 7;
      if (ec.responses) ctxStamp += Object.keys(ec.responses).length * 13;
    }
    var subL = s.subjectLearning || {};
    var subKeys = Object.keys(subL);
    for (var si = 0; si < subKeys.length; si++) {
      var sc = subL[subKeys[si]] && subL[subKeys[si]].contexts;
      if (!sc) continue;
      var cKeys = Object.keys(sc);
      for (var c = 0; c < cKeys.length; c++) {
        var ctx = sc[cKeys[c]];
        if (!ctx) continue;
        if (ctx.completedAt) ctxStamp += 1;
        if (ctx.exposures) ctxStamp += Object.keys(ctx.exposures).length * 7;
        if (ctx.responses) ctxStamp += Object.keys(ctx.responses).length * 13;
        if (ctx.history) ctxStamp += ctx.history.length * 19;
      }
    }
    var days = (s.studyFlow && s.studyFlow.days) || {};
    var todayStr = today();
    var todayPlan = days[todayStr];
    var todayItemsLen = (todayPlan && Array.isArray(todayPlan.items)) ? todayPlan.items.length : 0;
    return [
      rev, todayStr, (s.settings && s.settings.todayOverride) || '',
      (s.meta && s.meta.updatedAt) || '',
      qa.length, att.length, paKeys.length, paSub, papKeys.length, papSub,
      remKeys.length, remHist, remAct,
      Object.keys(s.dayLogs || {}).length,
      Object.keys(s.taskState || {}).length,
      Object.keys(days).length, todayItemsLen, ctxStamp
    ].join('|');
  }
  function metrics() {
    var s = Store.get();
    var stamp = metricsStamp(s);
    if (_metricsCache.state === s && _metricsCache.stamp === stamp && _metricsCache.value) {
      return Object.assign({}, _metricsCache.value, { weekDays: _metricsCache.value.weekDays.slice() });
    }
    var dates = [], rows = [], doneCount = 0, total = 0;
    for (var i = -6; i <= 0; i++) dates.push(Physics.dayKey(i));
    var weekDays = buildActivityResult(collectActivityCounts(s), 7).days;
    var studyDays = weekDays.filter(function (d) { return d.count > 0; }).length;
    // Look across the entire history before applying the seven-day display window.
    // Otherwise a paper seen last month could be miscounted as a new daily answer.
    var dateSet = Object.create(null);
    dates.forEach(function (d) { dateSet[d] = true; });
    var sigOf = function (q) { return (q && E && typeof E.signature === 'function') ? E.signature(q) : ''; };
    var idKey = function (v) { return (typeof v) + ':' + v; };
    var byId = Object.create(null), bySig = Object.create(null);
    function addIdx(map, k, time, key) {
      if (!k || !(time === time)) return;
      var slot = map[k];
      if (!slot) { map[k] = { t1: time, k1: key, t2: Infinity }; return; }
      if (time < slot.t1) { if (slot.k1 !== key) slot.t2 = slot.t1; slot.t1 = time; slot.k1 = key; }
      else if (slot.k1 !== key && time < slot.t2) { slot.t2 = time; }
    }
    function event(q, at, key) {
      if (!q || !at) return;
      var time = Date.parse(at);
      if (!(time === time)) return;
      if (q.id) addIdx(byId, idKey(q.id), time, key);
      if (q.question_id && q.question_id !== q.id) addIdx(byId, idKey(q.question_id), time, key);
      var sig = sigOf(q);
      if (sig) addIdx(bySig, sig, time, key);
    }
    function hasPriorSlot(slot, t, key) { return !!slot && ((slot.t1 < t && slot.k1 !== key) || slot.t2 < t); }
    function hasPrior(q, sig, key, t) {
      if (!q || !(t === t)) return false;
      if (q.id && hasPriorSlot(byId[idKey(q.id)], t, key)) return true;
      if (q.question_id && q.question_id !== q.id && hasPriorSlot(byId[idKey(q.question_id)], t, key)) return true;
      return !!(sig && hasPriorSlot(bySig[sig], t, key));
    }
    (s.question_attempts || []).forEach(function(a,i){event(a.snapshot || {id:a.question_id},a.at,'english:'+i);});
    E.exposureRecords().forEach(function(v,i) {
      Object.keys(v.exposures || {}).forEach(function(qid) { event(E.exposureQuestion(v,qid),v.exposures[qid],'english-view:'+i+':'+qid); });
    });
    Object.values((s.physicsChecks && s.physicsChecks.attempts) || {}).forEach(function(a){if (a) (a.questions || []).forEach(function(q){if (q) event(q,a.startedAt,'check:'+a.id+':'+q.id);});});
    if (global.Papers && typeof Papers.attempts === 'function') {
      Papers.attempts().forEach(function(a){ if (a && a.snapshot) (a.snapshot.questions || []).forEach(function(q){ if (q) event(q,a.startedAt,'paper:'+a.id+':'+q.id); }); });
    }
    if (global.Remediation && typeof Remediation.list === 'function') {
      Remediation.list().forEach(function(r){ if (r) (r.history || []).concat(r.active?[r.active]:[]).forEach(function(a){ if (a) event(a.question,a.startedAt,'remedy:'+r.id+':'+a.startedAt); }); });
    }
    SubjectLearning.all().forEach(function(api) {
      var sub = s.subjectLearning && s.subjectLearning[api.subject];
      Object.values((sub && sub.contexts) || {}).forEach(function(c){[c].concat(c.history || []).forEach(function(v){
        Object.keys(v.responses || {}).forEach(function(qid){var r=v.responses[qid];event(api.data.questions[qid] || (r && r.snapshot),r.at || r.markedAt,'self:'+c.id+':'+v.round+':'+qid);});
        Object.keys(v.exposures || {}).forEach(function(qid){event(api.data.questions[qid],v.exposures[qid],'view:'+c.id+':'+v.round+':'+qid);});
      });});
    });
    function result(at, q, correct, independent, key, startedAt) {
      if (!dateSet[E.dateOf(at)] || typeof correct !== 'boolean' || !independent) return;
      var sig = sigOf(q);
      if (!hasPrior(q, sig, key, Date.parse(startedAt || at))) rows.push({ at: at, q: q, sig: sig, correct: correct });
    }
    var seenQaIds = Object.create(null), seenQaSigs = Object.create(null);
    (s.question_attempts || []).forEach(function (a, i) {
      var snapSig = a.snapshot ? sigOf(a.snapshot) : '';
      var qidK = a.question_id ? idKey(a.question_id) : '';
      var snapIdK = a.snapshot && a.snapshot.id ? idKey(a.snapshot.id) : '';
      var snapQidK = a.snapshot && a.snapshot.question_id ? idKey(a.snapshot.question_id) : '';
      var dup = !!((qidK && seenQaIds[qidK]) || (a.snapshot && ((snapIdK && seenQaIds[snapIdK]) || (snapQidK && seenQaIds[snapQidK]) || (snapSig && seenQaSigs[snapSig]))));
      if (qidK) seenQaIds[qidK] = true;
      if (snapIdK) seenQaIds[snapIdK] = true;
      if (snapQidK) seenQaIds[snapQidK] = true;
      if (snapSig) seenQaSigs[snapSig] = true;
      result(a.at, a.snapshot || { id: a.question_id }, a.correct, a.hint_used === false && a.purpose !== 'REVIEW' && !dup, 'english:'+i);
    });
    Object.values((s.physicsChecks && s.physicsChecks.attempts) || {}).filter(function (a) { return a && a.submittedAt; }).forEach(function (a) {
      (a.questions || []).forEach(function (q) { if (!q) return; var r = a.responses && a.responses[q.id]; if (r) result(a.submittedAt, q, r.correct, r.independent, 'check:'+a.id+':'+q.id,a.startedAt); });
    });
    if (global.Papers && typeof Papers.attempts === 'function') {
      Papers.attempts().filter(function (a) { return a && a.submittedAt && a.snapshot; }).forEach(function (a) {
        (a.snapshot.questions || []).forEach(function (q) { if (!q) return; var r = a.responses && a.responses[q.id]; if (r) result(a.submittedAt, q, r.correct, r.independent,'paper:'+a.id+':'+q.id,a.startedAt); });
      });
    }
    if (global.Remediation && typeof Remediation.list === 'function') {
      Remediation.list().forEach(function (r) { if (r) (r.history || []).forEach(function (a) { if (a) result(a.submittedAt, a.question, a.correct, a.independent,'remedy:'+r.id+':'+a.startedAt,a.startedAt); }); });
    }
    dates.forEach(function (d) { var plan = state().days[d]; if (plan) { var items = visibleItems(plan); total += items.length; doneCount += items.filter(function (x) { return done(x, d); }).length; } });
    var counted = [], seenRowIds = Object.create(null), seenRowSigs = Object.create(null);
    rows.sort(function(a,b){return a.at.localeCompare(b.at);}).forEach(function(r){
      var q = r.q, k1 = q && q.id ? idKey(q.id) : '', k2 = q && q.question_id ? idKey(q.question_id) : '';
      if ((k1 && seenRowIds[k1]) || (k2 && seenRowIds[k2]) || (r.sig && seenRowSigs[r.sig])) return;
      if (k1) seenRowIds[k1] = true;
      if (k2) seenRowIds[k2] = true;
      if (r.sig) seenRowSigs[r.sig] = true;
      counted.push(r);
    });
    var correct = counted.filter(function (r) { return r.correct; }).length;
    var out = { studyDays: studyDays, weekDays: weekDays, done: doneCount, total: total, taskRate: total ? Math.round(doneCount / total * 100) : null,
      answers: counted.length, correct: correct, accuracy: counted.length ? Math.round(correct / counted.length * 100) : null };
    _metricsCache.state = s;
    _metricsCache.stamp = stamp;
    _metricsCache.value = out;
    return Object.assign({}, out, { weekDays: weekDays.slice() });
  }
  function focusBlocks(planObj) {
    var p = planObj || plan(), items = (p && Array.isArray(p.items)) ? p.items : [];
    var byId = Object.create(null), list = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it || !it.focusBlock || !it.focusBlock.id) continue;
      var fb = it.focusBlock, key = fb.id + '::' + it.subject, entry = byId[key];
      if (!entry) {
        entry = { id: fb.id, index: fb.index || (list.length + 1), subject: it.subject, mode: fb.mode || 'new-only',
          tier: fb.tier || 'prepared', modality: fb.modality || subjectModality(it.subject),
          minutes: 0, remainingMinutes: 0, items: [], total: 0, doneCount: 0, remaining: 0, nextItem: null, done: false };
        byId[key] = entry;
        list.push(entry);
      }
      entry.items.push(it); entry.total += 1; entry.minutes += (it.minutes || 0);
      if (done(it)) { entry.doneCount += 1; } else {
        entry.remaining += 1; entry.remainingMinutes += (it.minutes || 0);
        if (!entry.nextItem) entry.nextItem = it;
      }
    }
    for (var j = 0; j < list.length; j++) list[j].done = list[j].remaining === 0;
    return list;
  }
  function activeFocusBlockId(planObj) {
    var p = planObj || plan();
    if (!p || !p.activeBlockId) return '';
    var blocks = focusBlocks(p);
    for (var i = 0; i < blocks.length; i++) {
      if (blocks[i].id === p.activeBlockId && !blocks[i].done) return blocks[i].id;
    }
    return '';
  }
  function selectFocusBlock(blockId, itemId) {
    var raw = state().days[today()];
    if (!raw) return { ok: false };
    var nextBlockId = blockId ? String(blockId) : '';
    var nextItemId = itemId !== undefined ? String(itemId || '') : (nextBlockId !== (raw.activeBlockId || '') ? '' : (raw.lastItemId || ''));
    if ((raw.activeBlockId || '') === nextBlockId && (raw.lastItemId || '') === nextItemId) {
      return { ok: true, blockId: nextBlockId };
    }
    raw.activeBlockId = nextBlockId;
    raw.lastItemId = nextItemId;
    invalidateBatch();
    Store.save();
    return { ok: true, blockId: nextBlockId };
  }
  function trackActiveItem(item) {
    if (!item || !item.id) return { ok: false };
    var raw = state().days[today()];
    if (!raw) return { ok: false };
    var match = null;
    for (var i = 0; i < (raw.items || []).length; i++) {
      if (raw.items[i] && raw.items[i].id === item.id) { match = raw.items[i]; break; }
    }
    if (!match) return { ok: false };
    var fbId = (match.focusBlock && match.focusBlock.id) || (item.focusBlock && item.focusBlock.id) || '';
    if (fbId) {
      return selectFocusBlock(fbId, match.id);
    }
    if ((raw.lastItemId || '') !== match.id) {
      raw.lastItemId = match.id;
      invalidateBatch();
      Store.save();
    }
    return { ok: true, blockId: raw.activeBlockId || '' };
  }
  function ensurePolicyMigration(opts) {
    if (!global.ReviewPolicy || typeof global.ReviewPolicy.reconcileBacklog !== 'function') {
      return { ok: true, migrated: 0, skipped: true };
    }
    var s = Store.get();
    var targetVer = global.ReviewPolicy.VERSION || 1;
    if (!(opts && opts.force) && s && s.studyFlow && Number(s.studyFlow.reviewPolicyVersion || 0) >= targetVer) {
      return { ok: true, migrated: 0, already: true };
    }
    var res = Store.transaction(function () {
      return global.ReviewPolicy.reconcileBacklog(Store.get(), opts);
    });
    if (res && res.ok) invalidateBatch();
    return res;
  }
  function pickUndoneInBlock(block, refItemId, excludeItemId) {
    if (!block || !block.items || !block.items.length || block.done) return null;
    function okItem(it) { return it && !done(it) && (!excludeItemId || it.id !== excludeItemId); }
    if (refItemId) {
      var refIdx = block.items.findIndex(function (it) { return it && it.id === refItemId; });
      if (refIdx >= 0) { for (var j = refIdx + 1; j < block.items.length; j++) if (okItem(block.items[j])) return block.items[j]; }
    }
    for (var k = 0; k < block.items.length; k++) if (okItem(block.items[k])) return block.items[k];
    return null;
  }
  function nextAgendaPreview(opts) {
    opts = opts || {};
    var excludeItemId = opts.excludeItemId ? String(opts.excludeItemId) : '', p = plan(), items = (p && Array.isArray(p.items)) ? p.items : [];
    var blocks = focusBlocks(p), remainingBlocks = blocks.filter(function (b) { return !b.done; });
    var prefId = opts.preferBlockId || activeFocusBlockId(p);
    if (opts.excludeBlockId && prefId === opts.excludeBlockId) prefId = '';
    var activeBlock = remainingBlocks.find(function (b) { return b.id === prefId; }) || null;
    var refId = opts.afterItemId !== undefined ? opts.afterItemId : (p && p.lastItemId) || '';
    var nextItem = (activeBlock && pickUndoneInBlock(activeBlock, refId, excludeItemId)) || items.find(function (it) { return !done(it) && (!excludeItemId || it.id !== excludeItemId); }) || null;
    var afterNext = null;
    if (nextItem) {
      var nextBlockId = (nextItem.focusBlock && nextItem.focusBlock.id) || '';
      var nextBlock = nextBlockId ? (remainingBlocks.find(function (b) { return b.id === nextBlockId; }) || null) : null;
      if (nextBlock) {
        var inNextIdx = nextBlock.items.findIndex(function (it) { return it.id === nextItem.id; });
        for (var nj = inNextIdx + 1; nj < nextBlock.items.length; nj++) if (!done(nextBlock.items[nj]) && (!excludeItemId || nextBlock.items[nj].id !== excludeItemId)) { afterNext = nextBlock.items[nj]; break; }
        if (!afterNext) for (var nk = 0; nk < inNextIdx; nk++) if (!done(nextBlock.items[nk]) && (!excludeItemId || nextBlock.items[nk].id !== excludeItemId)) { afterNext = nextBlock.items[nk]; break; }
      }
      if (!afterNext) afterNext = items.find(function (it) { return it.id !== nextItem.id && !done(it) && (!excludeItemId || it.id !== excludeItemId); }) || null;
    }
    var lastBlockFinished = !activeBlock && (
      (p && p.activeBlockId && blocks.some(function (b) { return b.id === p.activeBlockId && b.done; })) ||
      (!!refId && blocks.some(function (b) { return b.done && b.items.some(function (x) { return x.id === refId; }); }))
    );
    return { nextItem: nextItem, afterNext: afterNext, activeBlock: activeBlock, blocks: blocks, remainingBlocks: remainingBlocks, lastBlockFinished: lastBlockFinished };
  }
  function nextAgendaItem(opts) { return nextAgendaPreview(opts).nextItem; }

  /* ---------------- 今日剩余时间覆盖 vs 长期常用模板解耦 ---------------- */
  var ALL_SUBJ_KEYS = ['english', 'math', 'physics', 'chemistry', 'biology', 'chinese'];
  function normalizeWeights(raw) {
    var out = {}, src = raw && typeof raw === 'object' ? raw : {};
    for (var i = 0; i < ALL_SUBJ_KEYS.length; i++) {
      var sid = ALL_SUBJ_KEYS[i], n = Number(src[sid]);
      out[sid] = Number.isFinite(n) && n > 0 ? Math.min(5, Math.max(1, Math.round(n))) : 1;
    }
    return out;
  }
  function getTodayBudgetState() {
    var date = today(), s = Store.get(), sf = state(), prefs = sf.preferences || {};
    var rawUsual = Number((s.settings && s.settings.dailyMinutes) || 360);
    var usualMinutes = Number.isInteger(rawUsual) && rawUsual >= 5 && rawUsual <= 960 ? rawUsual : 360;
    var enabledSubs = Subjects.enabled ? Subjects.enabled() : ALL_SUBJ_KEYS.slice();
    var usualSubjects = Array.isArray(prefs.subjects) && prefs.subjects.length
      ? prefs.subjects.filter(function (sid) { return Subjects.registry[sid] && Subjects.registry[sid].enabled; })
      : enabledSubs.slice();
    if (!usualSubjects.length) usualSubjects = enabledSubs.slice();
    var usualWeights = normalizeWeights(prefs.weights || (s.settings && s.settings.subjectWeights));
    var ov = sf.todayBudgetOverride;
    var ovMins = ov && typeof ov === 'object' ? Number(ov.minutes) : NaN;
    var active = !!(ov && typeof ov === 'object' && ov.date === date && Number.isInteger(ovMins) && ovMins >= 5 && ovMins <= 960);
    var effSubs = active && Array.isArray(ov.subjects) && ov.subjects.length
      ? ov.subjects.filter(function (sid) { return Subjects.registry[sid] && Subjects.registry[sid].enabled; })
      : usualSubjects.slice();
    if (!effSubs.length) effSubs = usualSubjects.slice();
    return {
      date: date, isTodayOverride: active,
      effectiveMinutes: active ? ovMins : usualMinutes,
      effectiveMode: active && ov.mode === 'minimum' ? 'minimum' : 'normal',
      effectiveSubjects: effSubs,
      effectiveWeights: active && ov.weights ? normalizeWeights(ov.weights) : Object.assign({}, usualWeights),
      usualMinutes: usualMinutes, usualSubjects: usualSubjects, usualWeights: usualWeights,
      override: active ? E.clone(ov) : null
    };
  }
  function setTodayBudget(minutes, opts) {
    opts = opts || {};
    var mins = Number(minutes);
    if (!Number.isInteger(mins) || mins < 5 || mins > 960) return { ok: false, reason: '每天可用时间请填5至960分钟。' };
    var cur = getTodayBudgetState(), p = plan();
    var useMode = opts.mode === 'minimum' ? 'minimum' : 'normal';
    var useSubs = Array.isArray(opts.subjects) && opts.subjects.length ? opts.subjects
      : ((p && Array.isArray(p.subjects) && p.subjects.length) ? p.subjects : cur.effectiveSubjects);
    var useWeights = opts.weights ? normalizeWeights(opts.weights) : ((p && p.weights) || cur.effectiveWeights);
    if (opts.replan === false) {
      var cap = useMode === 'minimum' ? Math.min(mins, 30) : mins;
      return Store.transaction(function () {
        state().todayBudgetOverride = { date: today(), minutes: cap, requestedMinutes: mins, mode: useMode, subjects: useSubs.slice(), weights: Object.assign({}, useWeights), updatedAt: new Date().toISOString() };
        invalidateBatch();
        return { ok: true, plan: plan(), budgetState: getTodayBudgetState() };
      });
    }
    var res = generate(mins, useSubs, useMode, useWeights, { todayOnly: true });
    if (res && res.ok) res.budgetState = getTodayBudgetState();
    return res;
  }
  function clearTodayBudget(opts) {
    opts = opts || {};
    if (opts.replan === false) return Store.transaction(function () {
      state().todayBudgetOverride = null;
      invalidateBatch();
      return { ok: true, plan: plan(), budgetState: getTodayBudgetState() };
    });
    // 重排和取消临时安排同一次保存，失败时保留原来的当天计划。
    var bs = getTodayBudgetState();
    var gen = generate(bs.usualMinutes, bs.usualSubjects, 'normal', bs.usualWeights, { persistPreferences: false, clearTodayOverride: true });
    if (gen && gen.ok) gen.budgetState = getTodayBudgetState();
    return gen;
  }
  function setUsualDailyMinutes(minutes, opts) {
    opts = opts || {};
    var mins = Number(minutes);
    if (!Number.isInteger(mins) || mins < 5 || mins > 960) return { ok: false, reason: '每天可用时间请填5至960分钟。' };
    var bs = getTodayBudgetState();
    var useSubs = Array.isArray(opts.subjects) && opts.subjects.length
      ? Array.from(new Set(opts.subjects)).filter(function (sid) { return Subjects.registry[sid] && Subjects.registry[sid].enabled; })
      : bs.usualSubjects.slice();
    if (!useSubs.length) return { ok: false, reason: '至少选择一个学科。' };
    var useWeights = opts.weights ? normalizeWeights(opts.weights) : Object.assign({}, bs.usualWeights);
    if ((bs.isTodayOverride && opts.clearTodayOverride !== true) || opts.replan === false) {
      return Store.transaction(function () {
        Store.get().settings.dailyMinutes = mins;
        Store.get().settings.subjectWeights = Object.assign({}, useWeights);
        state().preferences = { subjects: useSubs, mode: 'normal', weights: Object.assign({}, useWeights) };
        if (opts.clearTodayOverride === true) state().todayBudgetOverride = null;
        invalidateBatch();
        return { ok: true, plan: plan(), budgetState: getTodayBudgetState(), keptTodayOverride: !!(bs.isTodayOverride && opts.clearTodayOverride !== true) };
      });
    }
    var gen = generate(mins, useSubs, 'normal', useWeights);
    if (gen && gen.ok) gen.budgetState = getTodayBudgetState();
    return gen;
  }
  function ensureTodayPlan() {
    var p = plan();
    if (p && !needsRepair(p)) return { ok: true, plan: p, budgetState: getTodayBudgetState(), repaired: false };
    var bs = getTodayBudgetState();
    var res = generate(bs.effectiveMinutes, bs.effectiveSubjects, bs.effectiveMode, bs.effectiveWeights, bs.isTodayOverride ? { todayOnly: true } : { persistPreferences: false });
    if (res && res.ok) { res.budgetState = getTodayBudgetState(); res.repaired = true; }
    return res;
  }

  /* ---------------- 真实证据推荐理由与低置信度一键纠偏 ---------------- */
  var REASON_CORRECTION_PRESETS = [
    { code: 'careless', label: '只是粗心/看错题', text: '已纠正归因：上次主要是粗心或看错题，按快速核对处理。' },
    { code: 'misattributed', label: '考点归因不准，按普通复习看', text: '已纠正归因：考点归因不准，按普通复习查看。' },
    { code: 'mastered', label: '已掌握，仅留考法提醒', text: '已纠正归因：本点已基本掌握，仅留考法提醒。' }
  ];
  function correctionKeyFor(item) {
    if (!item) return '';
    if (item.kind === 'remediation') return 'remediation:' + (item.ref || item.id || '');
    if (item.kind === 'check') return 'check:' + (item.kid || item.id || '');
    if (item.kind === 'english-material') return 'material:' + (item.ref || item.id || '');
    if (item.kid) return (item.subject || 'course') + ':' + item.kid + ':r' + (item.round || 1);
    return String(item.id || '');
  }
  function setReasonCorrection(correctionKey, payload) {
    var key = String(correctionKey || '').trim();
    if (!key) return { ok: false, reason: '缺少纠偏目标标识。' };
    var code = '', label = '', text = '', note = '', subject = '', kid = '';
    if (typeof payload === 'string') {
      var pMatch = REASON_CORRECTION_PRESETS.find(function (p) { return p.code === payload; });
      if (pMatch) { code = pMatch.code; label = pMatch.label; text = pMatch.text; }
      else { code = 'custom'; label = payload.trim().slice(0, 80); text = '已纠正归因：' + label; }
    } else if (payload && typeof payload === 'object') {
      code = String(payload.code || '').trim();
      var preset = REASON_CORRECTION_PRESETS.find(function (p) { return p.code === code; });
      label = String(payload.label || (preset && preset.label) || '').trim().slice(0, 80);
      note = String(payload.note || '').trim().slice(0, 200);
      text = String(payload.text || (preset && preset.text) || (note ? ('已纠正归因：' + note) : (label ? ('已纠正归因：' + label) : ''))).trim().slice(0, 240);
      if (!code) code = preset ? preset.code : 'custom';
      subject = String(payload.subject || ''); kid = String(payload.kid || '');
    }
    if (!label && !text) return { ok: false, reason: '请填写或选择纠正说明。' };
    var entry = { code: code || 'custom', label: label || text, text: text || ('已纠正归因：' + label), note: note, subject: subject, kid: kid, updatedAt: new Date().toISOString() };
    return Store.transaction(function () {
      if (!state().reasonCorrections || typeof state().reasonCorrections !== 'object') state().reasonCorrections = {};
      state().reasonCorrections[key] = entry;
      invalidateBatch();
      return { ok: true, correctionKey: key, correction: E.clone(entry) };
    });
  }
  function clearReasonCorrection(correctionKey) {
    var key = String(correctionKey || '').trim();
    if (!key) return { ok: false, reason: '缺少纠偏目标标识。' };
    return Store.transaction(function () {
      if (state().reasonCorrections && Object.prototype.hasOwnProperty.call(state().reasonCorrections, key)) {
        delete state().reasonCorrections[key];
      }
      invalidateBatch();
      return { ok: true, correctionKey: key };
    });
  }
  function explainBlockReason(blockOrItem, stateObj) {
    var item = (blockOrItem && (blockOrItem.nextItem || blockOrItem.primaryItem || (Array.isArray(blockOrItem.items) && blockOrItem.items[0]))) || blockOrItem;
    var s = stateObj || Store.get();
    var key = correctionKeyFor(item);
    var base = { text: '按当前学习安排推进。', sourceType: 'curriculum_next', evidenceLabel: '常规安排', confidence: 'low' };
    if (item && item.kind === 'remediation') {
      var rem = s.remediation && s.remediation.items && s.remediation.items[item.ref];
      var mObj = rem && rem.examMethodId && global.ExamMethods ? ExamMethods.method(rem.knowledge_id, rem.examMethodId) : null;
      if (mObj) base = { text: '试卷/测验错题指向「' + mObj.name + '」，' + (rem.status === 'retest' ? '今天换新题隔天再测。' : '先修卡点再做变式检验。'), sourceType: 'remediation', evidenceLabel: '失分考法：' + mObj.name, confidence: 'high' };
      else if (rem && rem.source && rem.source.title) base = { text: '来自《' + rem.source.title + '》的错题记录，' + (rem.status === 'retest' ? '已到隔天再测日。' : '先完成针对性补习。'), sourceType: 'remediation', evidenceLabel: '试卷/测验错题', confidence: 'high' };
      else base = { text: '错题本存在待结清补习项，已到复习日。', sourceType: 'remediation', evidenceLabel: '错题补习记录', confidence: 'low' };
    } else if (item && isReview(item)) {
      var ctx = item.kind === 'english-course'
        ? (((s.contentLearning || {}).contexts || {})['K:' + item.kid])
        : ((((s.subjectLearning || {})[item.subject] || {}).contexts || {})[item.kid]);
      var prev = ctx && (ctx.completedAt || (ctx.teaching && ctx.teaching.selfCheckedAt)) ? ctx
        : (ctx && Array.isArray(ctx.history) ? ctx.history.slice().reverse().find(function (r) { return r && (r.completedAt || (r.teaching && r.teaching.selfCheckedAt)); }) : null);
      var incoming = (ctx && Array.isArray(ctx.incomingWrongs) ? ctx.incomingWrongs : []).concat(ctx && Array.isArray(ctx.assignedIncomingWrongs) ? ctx.assignedIncomingWrongs : []);
      var wrongQids = [], hintQids = [], methodNames = [];
      var resps = (prev && prev.responses) || {};
      Object.keys(resps).forEach(function (qid) {
        var r = resps[qid];
        if (!r) return;
        if (r.correct === false) {
          wrongQids.push(qid);
          if (global.ExamMethods && typeof ExamMethods.matching === 'function') {
            ExamMethods.matching(item.kid, { id: qid }, r).forEach(function (m) {
              if (m && m.level !== '待核' && m.level !== '后置' && methodNames.indexOf(m.name) < 0) methodNames.push(m.name);
            });
          }
        } else if (r.correct === true && (r.hint_used === true || r.hintUsed === true || r.usedHint === true || Number(r.help_level) > 0 || Number(r.hint_level) > 0)) {
          hintQids.push(qid);
        }
      });
      var attrNote = '';
      var attrs = (s.studySupport && s.studySupport.mistakeAttributions) || {};
      Object.keys(attrs).some(function (ak) {
        var a = attrs[ak];
        if (a && a.kid === item.kid && typeof a.note === 'string' && a.note.trim()) { attrNote = a.note.trim(); return true; }
        return false;
      });
      var wbCount = 0;
      if (global.Wrongbook && typeof Wrongbook.filter === 'function' && s === Store.get()) {
        wbCount = Wrongbook.filter({ subject: item.subject, knowledgeId: item.kid }).length;
      } else {
        (s.attempts || []).forEach(function (a) { if (a && a.correct === false && (a.knowledgeId === item.kid || a.knowledge_id === item.kid)) wbCount += 1; });
        (s.question_attempts || []).forEach(function (a) { if (a && a.correct === false && a.snapshot && a.snapshot.knowledge_id === item.kid) wbCount += 1; });
        (s.wrongQuestions || []).forEach(function (w) { if (w && w.kbId === item.kid) wbCount += 1; });
      }
      var overdue = overdueDaysFor((ctx && ctx.dueDate) || item.dueDate);
      if (incoming.length > 0) {
        base = { text: '其他课有 ' + incoming.length + ' 道错题归属本考点，今天先重做再换新题检验。', sourceType: 'cross_lesson_wrong', evidenceLabel: '跨课转入 ' + incoming.length + ' 题', confidence: 'high' };
      } else if (wrongQids.length > 0 && methodNames.length > 0) {
        base = { text: '上轮有 ' + wrongQids.length + ' 题在「' + methodNames.slice(0, 2).join('、') + '」失分，今天先修这一步再独立检验。', sourceType: 'exam_method_wrong', evidenceLabel: '失分考法：' + methodNames.slice(0, 2).join('、'), confidence: 'high' };
      } else if (wrongQids.length > 0 && attrNote) {
        base = { text: '上轮错 ' + wrongQids.length + ' 题（' + attrNote.slice(0, 48) + '），今天先核对再换题复测。', sourceType: 'wrong_attribution', evidenceLabel: '错题归因记录', confidence: 'high' };
      } else if (wrongQids.length > 0) {
        base = { text: '上轮有 ' + wrongQids.length + ' 道错题待巩固，今天先重做再用未见题检验。', sourceType: 'wrong_question', evidenceLabel: '上轮错题 ' + wrongQids.length + ' 道', confidence: 'high' };
      } else if (wbCount > 0) {
        base = { text: '错题本记录了本课 ' + wbCount + ' 道错题，今天结合到期复习一并检验。', sourceType: 'wrongbook', evidenceLabel: '错题本 ' + wbCount + ' 题', confidence: 'high' };
      } else if (hintQids.length > 0) {
        base = { text: '上轮有 ' + hintQids.length + ' 题借助提示答对，本轮先独立无提示检验。', sourceType: 'hint_assisted', evidenceLabel: '上轮借助提示 ' + hintQids.length + ' 题', confidence: 'high' };
      } else {
        base = { text: '这节课已到复习日', sourceType: 'course_due', evidenceLabel: overdue > 0 ? ('已到复习日（逾期 ' + overdue + ' 天）') : '课程到期复习', confidence: 'low' };
      }
    } else if (item && (isCourse(item) || item.kind === 'english-course')) {
      var gaps = learningGaps(today(), s);
      var subjGap = gaps.gap(item.subject);
      if (item.subject === 'english' && gaps.englishCount && gaps.englishGap >= 2) {
        base = { text: '英语已连续 ' + gaps.englishGap + ' 个学习日未推进新课，今天接上下一节正课。', sourceType: 'subject_gap', evidenceLabel: '英语正课断档 ' + gaps.englishGap + ' 个学习日', confidence: 'high' };
      } else if (subjGap >= 3) {
        base = { text: '最近 ' + subjGap + ' 个学习日未练这科，今天先接上进度。', sourceType: 'subject_gap', evidenceLabel: '学科断档 ' + subjGap + ' 个学习日', confidence: 'high' };
      } else if (started(item)) {
        base = { text: '这节课已有未完成进度，先接着学完。', sourceType: 'in_progress', evidenceLabel: '进行中课程', confidence: 'high' };
      } else {
        base = { text: '按本学科课程顺序推进下一节。', sourceType: 'curriculum_next', evidenceLabel: '按课程顺序推进', confidence: 'low' };
      }
    } else if (item && item.kind === 'english-material') {
      base = started(item)
        ? { text: '继续上次未完成的英语材料练习。', sourceType: 'in_progress', evidenceLabel: '未完英语材料', confidence: 'high' }
        : { text: '按近期未练题型补充英语语篇输入输出。', sourceType: 'supplementary_material', evidenceLabel: '英语语篇补充', confidence: 'low' };
    } else if (item && item.kind === 'check') {
      base = { text: '你主动加入今天的物理独立检测。', sourceType: 'manual_check', evidenceLabel: '主动加入检测', confidence: 'high' };
    }
    var corrMap = s && s.studyFlow && s.studyFlow.reasonCorrections;
    var corr = key && corrMap && corrMap[key] && typeof corrMap[key] === 'object' ? corrMap[key] : null;
    if (corr) {
      return { text: corr.text || corr.label || base.text, originalText: base.text, sourceType: base.sourceType, evidenceLabel: '已由你纠正归因', originalEvidenceLabel: base.evidenceLabel, confidence: base.confidence, canCorrect: true, correctionKey: key, corrected: true, correction: E.clone(corr) };
    }
    return { text: base.text, sourceType: base.sourceType, evidenceLabel: base.evidenceLabel, confidence: base.confidence, canCorrect: base.confidence === 'low', correctionKey: key, corrected: false, correction: null };
  }

  /* ---------------- 今天页核心 / 额外分层与收工判定 ---------------- */
  function itemHasDraft(item, s) {
    if (!item || done(item)) return false;
    function nonEmptyDraft(d) { return !!d && Object.keys(d).some(function (k) { var v = d[k]; return v != null && String(v).trim() !== ''; }); }
    if (item.kind === 'english-course') { var ec = englishRound(item); return !!(ec && nonEmptyDraft(ec.drafts)); }
    if (item.kind === 'english-material') { var mc = materialContext(item.ref); return !!(mc && (mc.round || 1) === item.round && nonEmptyDraft(mc.drafts)); }
    if (isCourse(item)) { var api = learner(item), sc = api && api.state().contexts[item.kid]; return !!(sc && sc.round === item.round && nonEmptyDraft(sc.drafts)); }
    if (item.kind === 'remediation') { var r = s.remediation && s.remediation.items && s.remediation.items[item.ref]; return !!(r && r.active && !r.active.submittedAt); }
    if (item.kind === 'check') return !!PhysicsChecks.summary(item.kid).active;
    return false;
  }
  function todaySummary(planOrState) {
    var s = Store.get(), p = null;
    if (planOrState && Array.isArray(planOrState.items)) p = planOrState;
    else if (planOrState && planOrState.studyFlow && planOrState.studyFlow.days) {
      s = planOrState;
      var rawDay = s.studyFlow.days[today()];
      p = rawDay ? Object.assign({}, rawDay, { items: visibleItems(rawDay) }) : null;
    } else p = plan();
    var items = (p && Array.isArray(p.items)) ? p.items : [];
    var byKey = Object.create(null), allBlocks = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it) continue;
      var fb = it.focusBlock && it.focusBlock.id ? it.focusBlock : null;
      var key = fb ? (fb.id + '::' + it.subject) : ('item::' + it.id);
      var b = byKey[key];
      if (!b) {
        var bMode = fb ? (fb.mode || 'new-only') : (it.kind === 'remediation' ? 'remediation' : it.kind === 'check' ? 'check' : it.kind === 'english-material' ? 'material' : (isReview(it) ? 'review-only' : 'new-only'));
        b = { id: fb ? fb.id : ('item:' + it.id), isStandalone: !fb, index: allBlocks.length + 1, subject: it.subject,
          mode: bMode, tier: fb ? (fb.tier || 'prepared') : 'standalone', layer: '', title: it.title || '',
          minutes: 0, remainingMinutes: 0, items: [], total: 0, doneCount: 0, remaining: 0,
          nextItem: null, primaryItem: null, done: false, started: false, hasDraft: false, isReviewBlock: false, isHighRisk: false };
        byKey[key] = b; allBlocks.push(b);
      }
      b.items.push(it); b.total += 1; b.minutes += (it.minutes || 0);
      if (isReview(it) || it.kind === 'remediation') b.isReviewBlock = true;
      if (it.kind === 'remediation' || it.reviewKind === 'consolidate' || it.circuitBroken || (it.overdueDays || 0) >= 2 || (it.wrongCount || 0) > 0 || (it.incomingWrongCount || 0) > 0) b.isHighRisk = true;
      if (done(it)) { b.doneCount += 1; } else {
        b.remaining += 1; b.remainingMinutes += (it.minutes || 0);
        if (!b.nextItem) b.nextItem = it;
        if (started(it)) b.started = true;
        if (itemHasDraft(it, s)) b.hasDraft = true;
      }
    }
    var hasCoreReview = false;
    for (var bi = 0; bi < allBlocks.length; bi++) {
      var blk = allBlocks[bi];
      blk.done = blk.remaining === 0;
      blk.primaryItem = blk.nextItem || blk.items[0] || null;
      if (blk.primaryItem) blk.title = blk.primaryItem.title || blk.title;
      blk.reason = explainBlockReason(blk, s);
      if (blk.isReviewBlock || blk.mode === 'remediation') { blk.layer = 'core'; hasCoreReview = true; }
    }
    var budgetState = getTodayBudgetState();
    var budget = (p && (p.budget || p.minutes)) || budgetState.effectiveMinutes;
    var maxCoreNew = hasCoreReview ? 1 : (budget >= 180 ? 2 : 1), coreNewCount = 0;
    for (var ci = 0; ci < allBlocks.length; ci++) {
      var cb = allBlocks[ci];
      if (cb.layer) continue;
      if (cb.mode === 'material' || cb.mode === 'check' || (cb.primaryItem && (cb.primaryItem.kind === 'english-material' || cb.primaryItem.kind === 'check'))) {
        cb.layer = 'extra';
      } else if (coreNewCount < maxCoreNew) {
        cb.layer = 'core'; coreNewCount += 1;
      } else {
        cb.layer = 'extra';
      }
    }
    if (allBlocks.length > 0 && !allBlocks.some(function (x) { return x.layer === 'core'; })) allBlocks[0].layer = 'core';
    var coreBlocks = [], extraBlocks = [], coreDoneCount = 0, coreItemDone = 0, coreItemTotal = 0, coreTotalMins = 0, remCoreMins = 0, extraTotalMins = 0, remExtraMins = 0;
    allBlocks.forEach(function (x) {
      if (x.layer === 'core') {
        coreBlocks.push(x); if (x.done) coreDoneCount += 1;
        coreItemDone += x.doneCount; coreItemTotal += x.total;
        coreTotalMins += x.minutes; remCoreMins += x.remainingMinutes;
      } else {
        extraBlocks.push(x); extraTotalMins += x.minutes; remExtraMins += x.remainingMinutes;
      }
    });
    var undoneCore = coreBlocks.filter(function (x) { return !x.done; });
    var undoneExtra = extraBlocks.filter(function (x) { return !x.done; });
    var undoneAll = allBlocks.filter(function (x) { return !x.done; });
    var activeId = p ? activeFocusBlockId(p) : '';
    var primaryBlock = (activeId && undoneAll.find(function (x) { return x.id === activeId; })) ||
      undoneCore.find(function (x) { return x.hasDraft; }) || undoneExtra.find(function (x) { return x.hasDraft; }) ||
      undoneCore.find(function (x) { return x.started; }) || undoneExtra.find(function (x) { return x.started; }) ||
      undoneCore[0] || null;
    var pId = primaryBlock ? primaryBlock.id : '';
    var nextCoreBlock = undoneCore.find(function (x) { return x.id !== pId; }) || null;
    var nextExtraBlock = undoneExtra.find(function (x) { return x.id !== pId; }) || null;
    return {
      date: (p && p.date) || today(), plan: p, budgetState: budgetState,
      primaryBlock: primaryBlock, nextBlock: nextCoreBlock || nextExtraBlock || null,
      nextCoreBlock: nextCoreBlock, nextExtraBlock: nextExtraBlock,
      coreBlocks: coreBlocks, extraBlocks: extraBlocks, allBlocks: allBlocks,
      coreDoneCount: coreDoneCount, coreTotalCount: coreBlocks.length,
      coreItemDoneCount: coreItemDone, coreItemTotalCount: coreItemTotal,
      coreTotalMinutes: coreTotalMins, remainingCoreMinutes: remCoreMins,
      extraTotalMinutes: extraTotalMins, remainingExtraMinutes: remExtraMins,
      coreCompleted: coreBlocks.length > 0 && coreDoneCount === coreBlocks.length,
      allCompleted: allBlocks.length > 0 && undoneAll.length === 0
    };
  }

  global.StudyFlow = { englishNext:englishNext,englishDue:englishDue,legacyEnglishHistory:legacyEnglishHistory,addCheck:addCheck,englishSupplement:englishSupplement, pausedEnglishHistory:pausedEnglishHistory, state: state, today: today, task: task, completion: completion, done: done, started: started,
    noteCourseOpen: noteCourseOpen, courseRound: courseRound, isReview: isReview, beginReview: beginReview, taskLabel: taskLabel,
    isAiPrepared: isAiPrepared,
    roundMistakeInfo: roundMistakeInfo, curriculumIndex: curriculumIndex, sortDueCourses: sortDueCourses,
    focusBlocks: focusBlocks, activeFocusBlockId: activeFocusBlockId, selectFocusBlock: selectFocusBlock, trackActiveItem: trackActiveItem,
    nextAgendaItem: nextAgendaItem, nextAgendaPreview: nextAgendaPreview, needsRepair: needsRepair,
    ensurePolicyMigration: ensurePolicyMigration,
    getTodayBudgetState: getTodayBudgetState, setTodayBudget: setTodayBudget, clearTodayBudget: clearTodayBudget,
    setUsualDailyMinutes: setUsualDailyMinutes, ensureTodayPlan: ensureTodayPlan,
    todaySummary: todaySummary, explainBlockReason: explainBlockReason,
    setReasonCorrection: setReasonCorrection, clearReasonCorrection: clearReasonCorrection,
    REASON_CORRECTION_PRESETS: REASON_CORRECTION_PRESETS,
    generate: generate, metrics: metrics, activityDays: activityDays, plan: plan,
    beginBatch: beginBatch, endBatch: endBatch, invalidateBatch: invalidateBatch };
})(window);
