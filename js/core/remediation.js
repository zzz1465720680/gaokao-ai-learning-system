/* Paper mistakes become short, source-linked learning tasks, never inferred grades. */
(function (global) {
  'use strict';
  var E = LearningEvidence;
  var causes = {
    physics: { unsure: '暂不确定', model: '对象或模型', force: '漏力或多画力', direction: '方向或正负号', equation: '关系式', condition: '适用条件', calculation: '计算或单位' },
    english: { unsure: '暂不确定', vocabulary: '词义', grammar: '句子结构', evidence: '原文定位', logic: '上下文逻辑', expression: '表达', careless: '审题或书写' }
  };
  function state() { return Store.get().remediation.items; }
  causes.math = { unsure: '暂不确定', condition: '定义域或适用条件', equation: '关系式与建模', calculation: '运算', logic: '推理与分类讨论', careless: '审题或书写' };
  causes.chemistry = { unsure: '暂不确定', condition: '反应条件', equation: '方程式或守恒', calculation: '计量计算', evidence: '现象与证据', experiment: '实验设计', careless: '审题或书写' };
  causes.biology = { unsure: '暂不确定', condition: '概念边界', logic: '因果与过程', calculation: '遗传或生态计算', evidence: '图表与证据', experiment: '实验设计', careless: '审题或书写' };
  causes.chinese = { unsure: '暂不确定', logic: '逻辑设误或概念偷换', premise: '隐含前提或范围偏差', reading: '阅读定位或设误辨析', grammar: '病句与句式结构', gloss: '文言实虚词误译', syntax: '词类活用或特殊句式', poetry: '意象手法或默写字形', wording: '语用衔接或表达', careless: '审题或书写' };
  function ensure(id, sid, q, source) {
    if (state()[id]) return state()[id];
    var now = new Date().toISOString();
    return state()[id] = { id: id, subject: sid, knowledge_id: q.knowledge_id || '', sourceQuestion: E.clone(q), source: E.clone(source),
      examMethodId: global.ExamMethods && /^(paper|topic):/.test(id) ? ExamMethods.suggest(q.knowledge_id, q) : '',
      createdAt: now, updatedAt: now, cause: 'unsure', status: 'learn', dueDate: Physics.dayKey(), history: [], exposures: [], active: null };
  }
  function syncAttempt(a) {
    if (!a || !a.submittedAt || a.selfReported) return;
    (a.snapshot.questions || []).forEach(function (q) {
      if ((a.responses[q.id] || {}).correct === false || ['again', 'teacher'].includes(a.reviews[q.id])) {
        ensure('paper:' + a.id + ':' + q.id, a.subject, q, { kind: 'paper', attempt: a.id, paper: a.paperId, title: a.snapshot.title });
      }
    });
  }
  function syncPapers() {
    var before = Object.keys(state()).length;
    // Only commit when there are new items; ordinary page reads do not save.
    var candidates = Object.values(Papers.state().attempts).filter(function (a) {
      return a.submittedAt && !a.selfReported && (a.snapshot.questions || []).some(function (q) {
        return !state()['paper:' + a.id + ':' + q.id] && ((a.responses[q.id] || {}).correct === false || ['again', 'teacher'].includes(a.reviews[q.id]));
      });
    });
    if (!candidates.length) return { ok: true, added: 0 };
    return Store.transaction(function () { candidates.forEach(syncAttempt); return { ok: true, added: Object.keys(state()).length - before }; });
  }
  function list() { return Object.values(state()).sort(function (a, b) { return a.dueDate.localeCompare(b.dueDate) || a.createdAt.localeCompare(b.createdAt); }); }
  function pending(r) { return ['resolved', 'reviewed', 'parked'].indexOf(r.status) < 0; }
  function variantAttempted(r) { return (r.history || []).some(function (a) { return a.stage === 'practice' || a.stage === 'retest'; }); }
  // A paper question with no knowledge point (or one whose course has no second
  // question) can never produce a different exercise, so the retest can never be
  // passed. Such an item stays listed, but it must not be pushed onto every day.
  function canRetest(r) {
    if (!r || !r.knowledge_id || !Subjects.card(r.subject, r.knowledge_id)) return false;
    if (r.active && !r.active.submittedAt) return true;
    return variants(r, true).length > 0;
  }
  function due() {
    var day = Physics.dayKey();
    return list().filter(function (r) {
      if (!pending(r) || r.dueDate > day) return false;
      return !(r.status === 'retest' && !canRetest(r));
    });
  }
  function stuck() { return list().filter(function (r) { return pending(r) && r.status === 'retest' && !canRetest(r); }); }
  function setCause(id, value) {
    var r = state()[id];
    if (!r || !causes[r.subject] || !causes[r.subject][value]) return { ok: false, reason: '请选择一个错因。' };
    return Store.transaction(function () { r.cause = value; r.updatedAt = new Date().toISOString(); return { ok: true }; });
  }
  function setKnowledge(id, kid) {
    var r = state()[id];
    // Rebinding is allowed while only the explanation step is recorded: that is
    // how a paper question imported without a knowledge point gets rescued.
    if (!r || !Subjects.card(r.subject, kid) || r.active || variantAttempted(r)) return {ok:false,reason:'请选择同一学科的有效知识点；已开始的变式或再测不能更换关联。'};
    return Store.transaction(function() { r.knowledge_id = kid; r.examMethodId = ''; r.updatedAt = new Date().toISOString(); return {ok:true}; });
  }
  function setExamMethod(id, value) {
    var r = state()[id];
    if (!r || !pending(r) || !/^(paper|topic):/.test(id) || (r.active && !r.active.submittedAt))
      return { ok: false, reason: '请在开始练习前或提交后调整考法。' };
    var m = global.ExamMethods && ExamMethods.method(r.knowledge_id, value);
    if (value && (!m || m.level === '待核' || m.level === '后置'))
      return { ok: false, reason: '该考法尚未核实或属于其他课。' };
    return Store.transaction(function () {
      r.examMethodId = value || ''; r.updatedAt = new Date().toISOString();
      return { ok: true };
    });
  }
  function variants(r, delayed) {
    var kid = r.knowledge_id;
    var pool = E.pool(r.subject, kid).filter(function (q) {
      if (E.same(q, r.sourceQuestion) || (global.ExamMethods && ExamMethods.held(kid, q))) return false;
      if (!r.examMethodId) return true;
      if (q.role !== 'retest' && !E.seen(q)) return false;
      var info = Subjects.questionUnlockInfo(r.subject, q, { mode: 'learned', fallbackKid: kid });
      return !(info.missing || []).some(function (id) { return id !== kid; });
    });
    if (!r.examMethodId) return pool;
    var targeted = pool.filter(function (q) {
      return global.ExamMethods && ExamMethods.matchesTarget(kid, q, r.examMethodId);
    });
    // 只剩一道同考法未见题时留给隔天验证，先回看原题。没有同考法题时留给备课补齐。
    if (delayed) return targeted.filter(function (q) { return !E.seen(q); });
    var unseen = targeted.filter(function (q) { return !E.seen(q); });
    return unseen.length > 1 ? targeted : targeted.filter(function (q) { return E.seen(q); });
  }
  function updateSourceReview(r, attempt, now) {
    var qid = r.sourceQuestion && (r.sourceQuestion.id || r.sourceQuestion.question_id);
    if (!qid || !Array.isArray(Store.get().reviews)) return;
    Store.get().reviews.forEach(function (rev) {
      if (!rev || rev.status !== 'pending' || rev.subject !== r.subject || rev.knowledgeId !== r.knowledge_id ||
          rev.triggerQuestionId !== qid || rev.fromLesson) return;
      rev.retestQuestionId = attempt.question.id || attempt.question.question_id || null;
      if (r.status === 'resolved') { rev.status = 'completed'; rev.completedAt = now; }
    });
  }
  function nextQuestion(r) {
    var pool = variants(r, r.status === 'retest');
    var fresh = pool.filter(function (q) { return !E.seen(q); });
    var wanted = r.status === 'retest' ? 'delayed' : 'initial';
    var retestFresh = fresh.filter(function (q) { return q.role === 'retest'; });
    if (retestFresh.length) return retestFresh[0];
    return fresh.find(function (q) { return q.stage === wanted; }) || fresh.find(function(q) { return q.type !== 'open'; }) || fresh[0] ||
      pool.find(function (q) { return q.role === 'retest' && !r.history.some(function (a) { return E.same(a.question, q); }); }) ||
      pool.find(function (q) { return !r.history.some(function (a) { return E.same(a.question, q); }); }) || pool[0] || null;
  }
  function start(id) {
    var r = state()[id];
    if (!r) return { ok: false, reason: '补习任务不存在。' };
    if (!pending(r)) return { ok: false, reason: '这项补习已经结束。' };
    if (r.dueDate > Physics.dayKey()) return { ok: false, reason: '隔天再测安排在 ' + r.dueDate + '。' };
    if (r.active && !r.active.submittedAt) return { ok: true, item: r };
    var q = nextQuestion(r);
    if (!q) return { ok: false, reason: '目前缺少对应的不同练习题，已保留补习任务；可以先回看知识讲解。' };
    var fresh = !E.seen(q);
    return Store.transaction(function () {
      var stage = r.status === 'retest' ? 'retest' : 'practice';
      r.status = stage; r.active = { question: E.clone(q), stage: stage, fresh: fresh, independent: fresh && q.type !== 'open', draft: '', startedAt: new Date().toISOString(), submittedAt: '' };
      r.exposures.push(E.clone(q)); r.updatedAt = r.active.startedAt;
      return { ok: true, item: r };
    });
  }
  function saveDraft(id, value) {
    var r = state()[id], a = r && r.active;
    if (!a || a.submittedAt) return { ok: false };
    a.draft = String(value == null ? '' : value);
    r.updatedAt = new Date().toISOString();
    Store.save();
    return { ok: true, pending: true };
  }
  function isGradingAIReady() {
    var ai = global.AI;
    if (!ai) return false;
    if (typeof ai.isAIReady === 'function' && !ai.isAIReady._legacyModeReady) return !!ai.isAIReady();
    if (typeof ai.isConfigured === 'function') return !!ai.isConfigured();
    return typeof ai.isAIReady === 'function' && !!ai.isAIReady();
  }
  function extractFigureNotes(q) {
    if (!q || typeof q !== 'object') return '';
    var figs = Array.isArray(q.figures) ? q.figures : (q.figure ? [q.figure] : []);
    var lines = [];
    figs.forEach(function (fig) {
      if (!fig) return;
      if (typeof fig === 'string') { if (fig.trim()) lines.push(fig.trim()); return; }
      if (typeof fig === 'object') {
        var title = String(fig.title || '').trim();
        var cap = String(fig.caption || fig.description || fig.alt || '').trim();
        var row = [title, cap].filter(Boolean).join('：');
        if (row) lines.push(row);
      }
    });
    return lines.join('\n');
  }
  function normalizeFillExact(val, caseSensitive) {
    var s = String(val == null ? '' : val).normalize('NFKC').trim();
    if (!s) return '';
    if (!caseSensitive) s = s.toLowerCase();
    return s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').replace(/\s*([;,])\s*/g, '$1');
  }
  function isExactFillMatch(q, value) {
    if (!q || q.type !== 'fill') return false;
    var caseSensitive = !!(q.answer_rules && q.answer_rules.case_sensitive);
    var vNorm = normalizeFillExact(value, caseSensitive);
    if (!vNorm) return false;
    var rawCands = [];
    if (q.answer != null && String(q.answer).trim()) rawCands.push(q.answer);
    if (Array.isArray(q.accepted)) {
      q.accepted.forEach(function (a) { if (a != null && String(a).trim()) rawCands.push(a); });
    }
    return rawCands.some(function (cand) { return normalizeFillExact(cand, caseSensitive) === vNorm; });
  }
  function buildLocalExactGrading(stdAnswer, analysisData) {
    var solText = Array.isArray(analysisData) ? analysisData.join('\n') : String(analysisData || '作答与标准/等效答案一致。');
    return {
      correct: true,
      gradingSource: 'local-exact',
      localExact: true,
      thought: '作答与标准答案或等效答案精确匹配，本地已直接判对。',
      solution: solText || '作答与标准答案一致。',
      standard_answer: stdAnswer,
      rubric_results: []
    };
  }
  function commitGradingResult(id, v, gradingData, isAi, commitOpts) {
    commitOpts = commitOpts || {};
    var isRegrade = commitOpts.regrade === true;
    return Store.transaction(function () {
      var cur = state()[id], act = cur && cur.active;
      if (!act) return { ok: false, reason: '请先进入变式练习。' };
      if (commitOpts.expectedStartedAt && act.startedAt !== commitOpts.expectedStartedAt) {
        return { ok: false, stale: true, reason: '当前补习题目已切换，旧批改结果已忽略。' };
      }
      if (!isRegrade && act.submittedAt) return { ok: true, already: true, item: cur };
      var now = new Date().toISOString();
      var origSubmittedAt = (isRegrade && act.submittedAt) ? act.submittedAt : now;
      var passed = !!gradingData.correct;
      var wasFresh = typeof act.fresh === 'boolean' ? act.fresh : true;
      var source = isAi ? 'ai' : 'local-exact';
      if (!isRegrade) {
        act.independent = wasFresh && !E.seen(act.question, cur.id);
      }
      act.submittedAt = origSubmittedAt;
      if (isRegrade) act.regradedAt = now;
      act.value = v;
      act.draft = '';
      act.correct = passed;
      act.selfReported = false;
      act.gradingSource = source;
      if (commitOpts.handwritingId) act.handwritingId = String(commitOpts.handwritingId);
      if (isAi) {
        act.aiGrading = gradingData;
        delete act.localGrading;
      } else {
        act.localGrading = gradingData;
        delete act.aiGrading;
      }
      if (isRegrade && Array.isArray(cur.history) && cur.history.length) {
        var histIdx = -1;
        for (var hi = cur.history.length - 1; hi >= 0; hi--) {
          var he = cur.history[hi];
          if (he && he.startedAt === act.startedAt && he.stage === act.stage) { histIdx = hi; break; }
        }
        if (histIdx >= 0) cur.history[histIdx] = E.clone(act);
        else cur.history.push(E.clone(act));
      } else {
        cur.history.push(E.clone(act));
      }
      cur.updatedAt = now;
      cur.dueDate = Engine.addDays(Physics.dayKey(), 1);
      if (passed && act.stage === 'retest') {
        cur.status = act.independent ? 'resolved' : 'reviewed';
        cur.completedAt = now;
      } else {
        cur.status = passed ? 'retest' : 'learn';
      }
      updateSourceReview(cur, act, now);
      var res = { ok: true, ai: !!isAi, gradingSource: source, data: gradingData, item: cur };
      if (!isAi) res.localExact = true;
      return res;
    });
  }
  function submitWithAI(id, value, opts) {
    opts = opts || {};
    var r = state()[id], a = r && r.active;
    if (!a) return Promise.resolve({ ok: false, reason: '请先进入变式练习。' });
    var expectedStartedAt = a.startedAt;
    function isSameActive() {
      var cur = state()[id];
      return !!(cur && cur.active && cur.active.startedAt === expectedStartedAt);
    }
    var isRegrade = opts.regrade === true;
    if (!isRegrade && a.submittedAt) return Promise.resolve({ ok: true, already: true, item: r });
    var q = a.question || {};
    var v = String(value || '').trim();
    var hwImg = String(opts.handwritingImage || '').trim();
    var hwImgs = Array.isArray(opts.handwritingImages) ? opts.handwritingImages.filter(Boolean) : [];
    var hasHw = !!(hwImg || hwImgs.length);
    if (q.type !== 'fill' && q.type !== 'open') {
      return Promise.resolve(submit(id, v));
    }
    if (!v && !hasHw) return Promise.resolve({ ok: false, reason: '请写下你的作答内容后再提交 AI 批改。' });
    if (v) saveDraft(id, v);
    if (opts.signal && opts.signal.aborted) {
      return Promise.resolve({ ok: false, retryable: true, reason: 'cancelled', error: { kind: 'cancelled', message: '已取消' }, draft: v, message: '已取消' });
    }
    var stdAnswer = q.type === 'mcq'
      ? String(q.answer_id != null ? q.answer_id : (q.answer != null ? q.answer : ''))
      : String(q.answer != null ? q.answer : (q.answer_id != null ? q.answer_id : ''));
    var rubricData = Array.isArray(q.rubric) && q.rubric.length ? q.rubric : (Array.isArray(q.analysis) ? q.analysis : []);
    var analysisData = q.analysis || q.plain_explanation || q.explain || [];

    if (!hasHw && q.type === 'fill' && isExactFillMatch(q, v)) {
      var localRes = buildLocalExactGrading(stdAnswer, analysisData);
      return Promise.resolve(commitGradingResult(id, v, localRes, false, { regrade: isRegrade, handwritingId: opts.handwritingId, expectedStartedAt: expectedStartedAt }));
    }

    var aiReady = isGradingAIReady();
    if (!aiReady) {
      return Promise.resolve({
        ok: false,
        needConfig: true,
        reason: 'ai_not_ready',
        draft: v,
        message: '变式练习的填空题与简答/计算题需要连接本地 AI 进行批改。当前尚未连接本地 AI 服务，你的作答草稿已保存，请先配置 AI 后再试。'
      });
    }
    var gradeParams = {
      subject: r.subject,
      questionType: q.type || 'open',
      context: q.context || '',
      figureNotes: extractFigureNotes(q),
      stem: q.prompt || q.stem || '',
      standardAnswer: stdAnswer,
      accepted: Array.isArray(q.accepted) ? q.accepted.slice() : [],
      rubric: rubricData,
      maxScore: q.max_score || q.maxScore,
      analysis: analysisData,
      studentAnswer: v
    };
    if (hwImg) gradeParams.handwritingImage = hwImg;
    if (hwImgs.length) gradeParams.handwritingImages = hwImgs;
    return AI.gradeQuestion(gradeParams, opts).then(function (aiRes) {
      if (!isSameActive()) {
        return { ok: false, stale: true, reason: '当前补习题目已切换，旧批改结果已忽略。' };
      }
      if (opts.signal && opts.signal.aborted) {
        if (v) saveDraft(id, v);
        return { ok: false, retryable: true, reason: 'cancelled', error: { kind: 'cancelled', message: '已取消' }, draft: v, message: '已取消' };
      }
      if (aiRes && aiRes.ok && aiRes.data && typeof aiRes.data.correct === 'boolean') {
        var finalVal = hasHw
          ? String((aiRes.data && aiRes.data.recognized_answer) || v || '（手写图片作答）').trim()
          : v;
        return commitGradingResult(id, finalVal, aiRes.data, true, { regrade: isRegrade, handwritingId: opts.handwritingId, expectedStartedAt: expectedStartedAt });
      }
      if (v) saveDraft(id, v);
      var errObj = aiRes && aiRes.error ? aiRes.error : null;
      return {
        ok: false,
        retryable: true,
        reason: (errObj && errObj.kind) || 'ai_error',
        error: errObj,
        draft: v,
        message: (errObj && errObj.message) || 'AI 批改服务返回异常，作答草稿已保留，请点击重试。'
      };
    }).catch(function (err) {
      if (!isSameActive()) {
        return { ok: false, stale: true, reason: '当前补习题目已切换，旧批改结果已忽略。' };
      }
      if (v) saveDraft(id, v);
      var isCancelled = (opts.signal && opts.signal.aborted) || (err && err.name === 'AbortError');
      return {
        ok: false,
        retryable: true,
        reason: isCancelled ? 'cancelled' : 'exception',
        error: isCancelled ? { kind: 'cancelled', message: '已取消' } : err,
        draft: v,
        message: isCancelled ? '已取消' : ('AI 批改调用异常：' + (err && err.message ? err.message : String(err || '未知错误')) + '（作答草稿已保留，可稍后重试）。')
      };
    });
  }
  function submit(id, value) {
    var r = state()[id], a = r && r.active;
    if (!a) return { ok: false, reason: '请先进入变式练习。' };
    if (a.submittedAt) return { ok: true, already: true, item: r };
    var open = a.question.type === 'open', g = open ? { ok: ['understood', 'again'].includes(value), correct: null } : E.grade(a.question, value);
    if (!g.ok) return { ok: false, reason: g.reason || '请选择学会或疑惑。' };
    return Store.transaction(function () {
      var now = new Date().toISOString(), passed = open ? value === 'understood' : g.correct;
      a.independent = a.independent && !E.seen(a.question, r.id);
      a.submittedAt = now; a.value = String(value); a.correct = g.correct; a.selfReported = open;
      r.history.push(E.clone(a)); r.updatedAt = now;
      r.dueDate = Engine.addDays(Physics.dayKey(), 1);
      if (passed && a.stage === 'retest') {
        r.status = a.independent ? 'resolved' : 'reviewed'; r.completedAt = now;
      } else r.status = passed ? 'retest' : 'learn';
      updateSourceReview(r, a, now);
      return { ok: true, item: r };
    });
  }
  // Reading the explanation is a real learning step; record it without claiming mastery.
  function completeStudy(id, value) {
    var r = state()[id];
    if (!r) return { ok: false, reason: '补习任务不存在。' };
    if (!pending(r)) return { ok: false, reason: '这项补习已经结束。' };
    if (r.dueDate > Physics.dayKey()) return { ok: false, reason: '下一次再测已安排在 ' + r.dueDate + '，今天不用再完成一次。' };
    if (r.active && !r.active.submittedAt) return { ok: false, reason: '请先提交这次变式练习，再结束本次补习。' };
    if (['understood', 'again'].indexOf(value) < 0) return { ok: false, reason: '请选择看懂了或还有疑惑。' };
    return Store.transaction(function () {
      var now = new Date().toISOString();
      r.history.push({ stage: 'study', question: E.clone(r.sourceQuestion), value: value, correct: null, selfReported: true,
        independent: false, startedAt: r.updatedAt || now, submittedAt: now });
      r.updatedAt = now; r.studyReview = { value: value, at: now };
      r.dueDate = Engine.addDays(Physics.dayKey(), 1);
      r.status = 'retest';
      return { ok: true, item: r };
    });
  }
  // Ending a round on purpose, without claiming a passed retest. Everything the
  // learner actually did stays in the record; only the daily reminder stops.
  function park(id) {
    var r = state()[id];
    if (!r) return { ok: false, reason: '补习任务不存在。' };
    if (!pending(r)) return { ok: false, reason: '这项补习已经结束。' };
    if (r.active && !r.active.submittedAt) return { ok: false, reason: '请先提交这次变式练习，再结束本轮。' };
    return Store.transaction(function () {
      var now = new Date().toISOString();
      r.status = 'parked'; r.closedAt = now; r.closeReason = 'user'; r.updatedAt = now;
      return { ok: true, item: r };
    });
  }
  function parkStuck() {
    var ids = stuck().map(function (r) { return r.id; });
    if (!ids.length) return { ok: false, reason: '目前没有缺少变式题的补习。' };
    return Store.transaction(function () {
      var now = new Date().toISOString();
      ids.forEach(function (id) {
        var r = state()[id]; if (!r || !pending(r) || r.active && !r.active.submittedAt) return;
        r.status = 'parked'; r.closedAt = now; r.closeReason = 'no-variant'; r.updatedAt = now;
      });
      return { ok: true, count: ids.length };
    });
  }
  function studyStep(r, index) {
    if (!r || !r.history || !r.history.length) return null;
    if (Number.isInteger(index) && r.history[index]) return r.history[index];
    return r.history[r.history.length - 1] || null;
  }
  function guidance(r) {
    var c = Subjects.card(r.subject, r.knowledge_id), key = r.cause;
    var tips = {
      unsure: '先对照原题与参考答案，找出从哪一步开始不同。',
      model: '先说清研究哪个物体、哪个过程，检查模型忽略了什么。',
      force: '只画作用在研究对象上的力，逐一找施力物体，检查是否真的接触。',
      direction: '先选正方向，再把每个量带上符号，最后把负号解释为方向。',
      equation: '先找合力、位移或能量之间的关系，再代入数值。',
      condition: '把公式的适用条件与题目逐项对照，检查是否需要分段。',
      calculation: '先统一单位，再代数计算，最后检查符号和数量级。',
      vocabulary: '把词放回原句，结合搭配判断本句的词义。',
      grammar: '先找谓语和句子主干，再判断空缺成分与修饰关系。',
      evidence: '回到材料、图表或实验现象定位证据，逐个排除没有依据的结论。',
      logic: '把条件与结论逐步连起来，检查因果方向与遗漏的分支。',
      experiment: '分别写清实验目的、自变量、观测指标与对照，检查无关变量是否一致。',
      expression: '先核对表达意图，再检查搭配、句式和语法。',
      careless: '重新圈出题干限制条件，核对答案形式和拼写。'
    };
    var subjectTips = {
      math: { equation: '先定义变量，把题目条件翻译为等式、不等式或几何关系，检查每步变形是否等价。', condition: '先检查定义域、取值范围与定理条件，再检查分母、端点和需要分类讨论的情况。', calculation: '保留关键运算步骤，检查符号、分母和等价变形，再把结果代回原条件。' },
      chemistry: { equation: '先检查元素与电荷守恒；涉及氧化还原时再核对电子得失，最后按方程式的计量关系计算。', condition: '逐项核对反应物、浓度、温度、介质和装置条件，确认所用反应或平衡关系适用。', calculation: '先明确物质与微粒，统一物质的量和单位，再用元素、电子或电荷守恒核算。' },
      biology: { condition: '先明确研究层次、对象和题设条件，区分结构、功能与过程，避免把特例推广到所有生物。', calculation: '先明确所求的是比例、概率还是数量；写清分母、统计范围及题设条件，再检查结果。', logic: '按结构、作用过程和结果逐步推理，区分相关与因果，并用实验或图表证据检查结论。' },
      chinese: { logic: '先画出题干或材料中的核心概念与因果链，检查是否存在概念外延滑移、强加因果或以偏概全。', premise: '回看材料限定条件（时间、范围、对象、程度副词），找出选项忽略或偷换的隐含前提。', reading: '把选项切分为主语、范围限定、时态模态与因果关系四段，逐段回到原文对应句核验是否有文字实据。', grammar: '先压缩主谓宾主干，再逐项核对搭配、语序、成分残缺或赘余与句式杂糅。', gloss: '用形训（偏旁字形）、文训（对文互文）与语境代入法检验词义，注意古今异义与偏义复词。', syntax: '先确定词在句中所作成分，区分使动、意动与名作状，按现代汉语语序还原宾语前置或状语后置。', poetry: '先看标题、作者、注释定题材基调，再按「意象特征 → 表现手法 → 诗人情感处境」逐层核对，默写则重点复查通假字与形近字。', wording: '结合上下文逻辑关系词与陈述对象一致性，核对指代衔接、语体色彩与压缩下定义的属加种差结构。' }
    };
    return { tip: (subjectTips[r.subject] || {})[key] || tips[key] || tips.unsure, card: c || null };
  }
  /* P2.5 任务 2：新增题「按题目 ID 可查」的只读查找入口。
     数据源是构建器生成的 window.UNIFIED_LESSONS.question_index；这里只做取题，
     绝不实现必做门禁、次日抽题或错题补习调度，也不改页面。优先复用 Subjects
     的同类查找；Subjects 未加载或统一数据层缺失时做 null-safe 降级返回空，
     Node VM 回归测试不加载 unifiedLessons.js 时行为与接入前完全一致。 */
  function newQuestionIndex() {
    var u = global.UNIFIED_LESSONS, idx = u && u.question_index;
    return idx && typeof idx === 'object' ? idx : null;
  }
  function newQuestionById(qid) {
    if (global.Subjects && typeof global.Subjects.newQuestionById === 'function') {
      return global.Subjects.newQuestionById(qid);
    }
    var idx = newQuestionIndex(), q = idx && idx[qid];
    return q && typeof q === 'object' ? E.clone(q) : null;
  }
  function newQuestionsForLesson(id) {
    if (global.Subjects && typeof global.Subjects.newQuestionsForLesson === 'function') {
      return global.Subjects.newQuestionsForLesson(id);
    }
    var u = global.UNIFIED_LESSONS, ord = u && u.question_order, idx = newQuestionIndex();
    if (!idx || !ord || !Array.isArray(ord[id])) return [];
    var out = [];
    ord[id].forEach(function (qid) { var q = idx[qid]; if (q && typeof q === 'object') out.push(E.clone(q)); });
    return out;
  }
  global.Remediation = { state: state, ensure: ensure, setExamMethod: setExamMethod, syncAttempt: syncAttempt, syncPapers: syncPapers, list: list, due: due,
    pending: pending, causes: causes, setCause: setCause, setKnowledge: setKnowledge, start: start, submit: submit, submitWithAI: submitWithAI, saveDraft: saveDraft, completeStudy: completeStudy,
    studyStep: studyStep, guidance: guidance, canRetest: canRetest, nextQuestion: nextQuestion, stuck: stuck, park: park, parkStuck: parkStuck,
    // P2.5 任务 2 & 6：新题/占位题查找入口
    newQuestionById: newQuestionById, newQuestionsForLesson: newQuestionsForLesson,
    labels: { learn: '回看讲解', practice: '变式练习', retest: '隔天再测', resolved: '换题复测通过', reviewed: '已复习（含自评或重复题）', parked: '已结束本轮（未做换题复测）' } };
})(window);
