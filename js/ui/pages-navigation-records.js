/* ==========================================================================
   pages-navigation-records.js — 学习记录主页面模块（docs/33 §2.1 三区重组）
   职责：Pages.records 三区渲染：
     1. 区域一：下一次要验证什么（到期复习 / 待验证考法 / 跨课待回炉 / 待换题补习）
     2. 区域二：最近考试失分（近期试卷与专题测失分 + 失分考法要点与订正直达）
     3. 区域三：历史记录（历史错题本与筛选 / 作答趋势与日历 / 掌握度星图 / 分科明细）
   纯只读呈现，严守 B1/B2（语文轨 2 不混入客观掌握度统计）。
   依赖 pages-navigation.js 导出的 NavigationUI._shared。零外部依赖，严格 ES5 IIFE。
   ========================================================================== */
(function (global) {
  'use strict';

  var Pages = global.Pages = global.Pages || {};
  var shared = (global.NavigationUI && global.NavigationUI._shared) || {};
  var h = UI.h;
  var U = shared.U || global.LearningUI || {};
  var btn = shared.btn || U.btn;
  var WEEKDAY_SUN = shared.WEEKDAY_SUN || ['', '一', '', '三', '', '五', ''];
  var WEEKDAY_MON = shared.WEEKDAY_MON || ['一', '', '三', '', '五', '', '日'];
  var utcWeekday = shared.utcWeekday;
  var contextUpdatedAt = shared.contextUpdatedAt;
  var courseItems = shared.courseItems;
  var dueCourses = shared.dueCourses;
  var formatShortDate = shared.formatShortDate;
  var hasContextWork = shared.hasContextWork;
  var library = shared.library;
  var name = shared.name;
  var oldRecords = shared.oldRecords;
  var openStarMap = shared.openStarMap;
  var paused = shared.paused;
  var progressBar = shared.progressBar;
  var setRingPct = shared.setRingPct;
  var subjPill = shared.subjPill;
  var subjectOrder = shared.subjectOrder;
  var withSubjColor = shared.withSubjColor;

  var VERIFY_INITIAL_LIMIT = 5;
  var EXAM_INITIAL_LIMIT = 5;
  var WB_PAGE_STEP = 6;

  /* ---------------- 模块级 UI 状态（重绘保持） ---------------- */
  var recordSubject = '';
  var recordFilter = 'all'; /* 'all' | 'ongoing' | 'due' | 'done' */
  var recordSort = 'recent'; /* 'recent' | 'due' | 'round' */
  var recordPageLimit = 10;
  var expandedCheckId = '';
  var selectedCalDate = '';

  var verifyExpanded = false;
  var verifySubject = '';
  var expandedVerifyKey = '';

  var examExpanded = false;
  var examSubject = '';
  var examMethodFilter = '';
  var expandedExamKey = '';

  var wbPreviewSubject = '';
  var wbPreviewSource = '';
  var wbPreviewLimit = WB_PAGE_STEP;
  var expandedWbKey = '';

  /* ---------------- 通用只读辅助函数 ---------------- */
  function todayIso() {
    if (global.StudyFlow && typeof StudyFlow.today === 'function') return StudyFlow.today();
    if (global.Physics && typeof Physics.dayKey === 'function') return Physics.dayKey();
    if (global.Engine && typeof Engine.today === 'function') return Engine.today().date;
    return '';
  }

  function daysBetween(fromIso, toIso) {
    if (!fromIso || !toIso) return 0;
    if (global.ReviewPolicy && typeof ReviewPolicy.daysBetweenIso === 'function') {
      return ReviewPolicy.daysBetweenIso(fromIso, toIso);
    }
    var a = Date.parse(String(fromIso).slice(0, 10) + 'T00:00:00Z');
    var b = Date.parse(String(toIso).slice(0, 10) + 'T00:00:00Z');
    return (isFinite(a) && isFinite(b)) ? Math.round((b - a) / 86400000) : 0;
  }

  function shortDate(iso) {
    if (typeof formatShortDate === 'function') return formatShortDate(iso);
    var s = String(iso || '');
    return s.length >= 10 ? s.slice(0, 10) : '';
  }

  function trimText(str, maxLen) {
    var clean = String(str || '').replace(/\s+/g, ' ').trim();
    return (!maxLen || clean.length <= maxLen) ? clean : (clean.slice(0, maxLen) + '…');
  }

  function subjectTag(sid) {
    return typeof subjPill === 'function'
      ? subjPill(sid)
      : withSubjColor(h('span.nav-subj-pill', { 'data-subject': sid, text: name(sid) }), sid);
  }

  function getRawContext(sid, kid) {
    if (!sid || !kid || !global.Store) return null;
    var s = Store.get();
    if (!s) return null;
    if (sid === 'english') {
      return (s.contentLearning && s.contentLearning.contexts && s.contentLearning.contexts['K:' + kid]) || null;
    }
    return (s.subjectLearning && s.subjectLearning[sid] && s.subjectLearning[sid].contexts && s.subjectLearning[sid].contexts[kid]) || null;
  }

  function isRoundDone(r) {
    if (!r) return false;
    if (global.ReviewPolicy && typeof ReviewPolicy.isRoundCompleted === 'function') return ReviewPolicy.isRoundCompleted(r);
    return !!(r.completedAt || r.learningCompletedAt || (r.teaching && r.teaching.selfCheckedAt));
  }

  function lastCompletedRound(ctx) {
    if (!ctx) return null;
    if (isRoundDone(ctx)) return ctx;
    var hist = Array.isArray(ctx.history) ? ctx.history : [];
    for (var i = hist.length - 1; i >= 0; i--) {
      if (hist[i] && isRoundDone(hist[i])) return hist[i];
    }
    return null;
  }

  function isUnifiedKid(kid) {
    return !!(kid && global.UNIFIED_LESSONS && UNIFIED_LESSONS.lessons && UNIFIED_LESSONS.lessons[kid]);
  }

  function lessonTitleOf(sid, kid) {
    if (!kid) return '';
    if (global.ReviewPolicy && typeof ReviewPolicy.lessonTitle === 'function') {
      var rt = ReviewPolicy.lessonTitle(sid, kid);
      if (rt) return rt;
    }
    if (global.UNIFIED_LESSONS && UNIFIED_LESSONS.lessons && UNIFIED_LESSONS.lessons[kid] && UNIFIED_LESSONS.lessons[kid].title) {
      return UNIFIED_LESSONS.lessons[kid].title;
    }
    if (global.Subjects && typeof Subjects.card === 'function') {
      var card = Subjects.card(sid, kid);
      if (card && (card.nameCn || card.title)) return card.nameCn || card.title;
    }
    if (sid === 'english' && global.CourseContent && typeof CourseContent.lesson === 'function') {
      var el = CourseContent.lesson(kid);
      if (el && el.title) return el.title;
    }
    return kid;
  }

  function examMethodInfo(kid, methodId) {
    if (!kid || !methodId || !global.ExamMethods || typeof ExamMethods.method !== 'function') return null;
    return ExamMethods.method(kid, methodId) || null;
  }

  function targetMethodsOf(sid, kid, prev) {
    if (!prev || !global.ExamMethods || typeof ExamMethods.targets !== 'function') return [];
    return ExamMethods.targets(sid, kid, prev).map(function (mid) {
      return examMethodInfo(kid, mid);
    }).filter(Boolean);
  }

  function extractIncomingSources(sid, list) {
    var kids = [], names = [];
    (Array.isArray(list) ? list : []).forEach(function (it) {
      if (!it || !it.fromLesson || kids.indexOf(it.fromLesson) >= 0) return;
      kids.push(it.fromLesson);
      names.push(lessonTitleOf(sid, it.fromLesson));
    });
    return { kids: kids, names: names };
  }

  function causeLabelOf(sid, causeKey) {
    if (!causeKey || causeKey === 'unsure') return '';
    var table = global.Remediation && Remediation.causes && Remediation.causes[sid];
    return (table && table[causeKey]) || '';
  }

  function detailRow(label, value) {
    return h('div.nav-rec-detail-row', [
      h('span.nav-rec-detail-lbl', { text: label }),
      typeof value === 'string' ? h('span', { text: value }) : value
    ]);
  }

  function buildSubjectFilterRow(subjs, countsMap, totalCount, activeSid, onSelect, allLabel) {
    var chips = [
      h('button.nav-chip' + (!activeSid ? '.is-active' : ''), {
        type: 'button',
        'aria-pressed': !activeSid ? 'true' : 'false',
        text: (allLabel || '全部') + ' (' + totalCount + ')',
        onclick: function () { onSelect(''); }
      })
    ];
    subjs.forEach(function (sid) {
      var act = activeSid === sid;
      var suffix = countsMap && countsMap[sid] != null ? (' ' + countsMap[sid]) : '';
      chips.push(withSubjColor(h('button.nav-chip' + (act ? '.is-active' : ''), {
        type: 'button',
        'data-subject': sid,
        'aria-pressed': act ? 'true' : 'false',
        text: name(sid) + suffix,
        onclick: function () { onSelect(act ? '' : sid); }
      }), sid));
    });
    return h('div.nav-rec-filter-row', chips);
  }

  function startDueCourseReview(d) {
    if (global.StudyUI && typeof StudyUI.startReview === 'function') {
      StudyUI.startReview({
        kind: d.subject === 'english' ? 'english-course' : d.subject === 'physics' ? 'physics' : 'subject',
        subject: d.subject, kid: d.id, title: d.title, round: d.round
      });
    } else {
      U.openCourse(d.subject, d.id);
    }
  }

  function openRemedyItem(id) {
    if (!id) return;
    if (global.StudyUI && typeof StudyUI.openRemedy === 'function') { StudyUI.openRemedy(id); return; }
    var r = global.Remediation && Remediation.state && Remediation.state()[id];
    if (!r) return;
    if (r.subject && Subjects.registry[r.subject]) Subjects.select(r.subject);
    var s = Store.get();
    s.ui = s.ui || {};
    s.ui.remediationId = id;
    Store.save();
    App.go('remediationStudy');
  }

  function openPaperAttempt(sid, paperId, attemptId) {
    if (sid && Subjects.registry[sid]) Subjects.select(sid);
    var s = Store.get();
    s.ui = s.ui || {};
    s.ui.paperId = paperId || '';
    s.ui.paperAttempt = attemptId || '';
    Store.save();
    App.go('paperStudy');
  }

  function openTopicTestRun(sid, runId) {
    if (sid && Subjects.registry[sid]) Subjects.select(sid);
    var s = Store.get();
    s.ui = s.ui || {};
    if (!s.ui.topicTest || typeof s.ui.topicTest !== 'object') {
      s.ui.topicTest = { subject: sid || '', chapterId: '', kid: '', mode: 'topic', onlyLearned: false, runId: '' };
    }
    if (sid) s.ui.topicTest.subject = sid;
    s.ui.topicTest.runId = runId || '';
    Store.save();
    App.go('topicTest');
  }

  function scrollToZone(zoneId) {
    var doc = global.document;
    var el = doc && typeof doc.getElementById === 'function' ? doc.getElementById(zoneId) : null;
    if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderMethodDetailCards(methods) {
    if (!Array.isArray(methods) || !methods.length) return null;
    return h('div.nav-rec-method-list', methods.map(function (m) {
      var refs = Array.isArray(m.examples) && m.examples.length
        ? m.examples.map(function (ref) { return String(ref).replace(/^E/, '例 ').replace('#', ' · 小问 '); }).join('、')
        : '';
      return h('div.nav-rec-method-box', [
        h('div.nav-rec-method-head', [
          h('strong', { text: m.name || m.id }),
          m.level ? h('span.nav-kind-pill', { text: m.level }) : null,
          refs ? h('span.nav-rec-method-ref', { text: '参看 ' + refs }) : null
        ]),
        m.signal ? h('p.nav-rec-method-line', [h('b', { text: '识别信号：' }), m.signal]) : null,
        m.first ? h('p.nav-rec-method-line', [h('b', { text: '第一步：' }), m.first]) : null,
        m.boundary ? h('p.nav-rec-method-line.is-muted', [h('b', { text: '边界提醒：' }), m.boundary]) : null
      ]);
    }));
  }

  /* ==========================================================================
     区域一数据收集：下一次要验证什么（纯只读聚合）
     ========================================================================== */
  function collectNextVerifications() {
    var today = todayIso();
    var order = subjectOrder();
    var items = [];
    var seenLesson = Object.create(null);

    /* 1. 当前到期复习课程（含验证状态、待验考法与跨课转入来源） */
    var rawDue = dueCourses();
    var sortedDue = (global.StudyFlow && typeof StudyFlow.sortDueCourses === 'function')
      ? StudyFlow.sortDueCourses(rawDue) : rawDue.slice();

    sortedDue.forEach(function (d) {
      if (!d || !d.subject || !d.id) return;
      seenLesson[d.subject + ':' + d.id] = true;
      var ctx = getRawContext(d.subject, d.id);
      var prev = lastCompletedRound(ctx);
      var ev = (global.ReviewPolicy && ReviewPolicy.evaluateRound && prev) ? ReviewPolicy.evaluateRound(d.subject, d.id, prev, ctx) : null;
      var methods = targetMethodsOf(d.subject, d.id, prev);
      var incoming = (global.ReviewPolicy && ReviewPolicy.getIncomingWrongs && ctx) ? ReviewPolicy.getIncomingWrongs(d.subject, d.id, ctx) : [];
      var inc = extractIncomingSources(d.subject, incoming);
      var overdue = d.dueDate ? Math.max(0, daysBetween(d.dueDate, today)) : 0;

      var tagText = '到期复习', tagCls = 'is-info', urgency = 2;
      if (d.started) { tagText = '进行中 · 待续'; tagCls = 'is-warn'; urgency = 0; }
      else if (d.circuitBroken) { tagText = '冷却后复核'; tagCls = 'is-info'; urgency = 2; }
      else if (ev && ev.verification === 'pending') { tagText = '本课待验证'; tagCls = 'is-warn'; urgency = 1; }
      else if (ev && ev.verification === 'retained') { tagText = '熟题待换题'; tagCls = 'is-warn'; urgency = 1; }
      else if (ev && ev.verification === 'assisted') { tagText = '待独立复核'; tagCls = 'is-warn'; urgency = 1; }
      else if (d.consolidate) { tagText = '到期巩固'; tagCls = 'is-warn'; urgency = 1; }
      else if (overdue > 0) { urgency = 1; }

      var sourceParts = ['第 ' + (d.round || 2) + ' 轮到期复习'];
      if (d.dueDate) sourceParts.push(overdue > 0 ? ('原到期 ' + d.dueDate + '（逾期 ' + overdue + ' 天）') : ('今日到期 ' + d.dueDate));
      if (inc.names.length) sourceParts.push('含来自「' + inc.names.slice(0, 2).join('、') + '」跨课转入 ' + incoming.length + ' 题');
      else if (d.wrongCount > 0) sourceParts.push('上轮有 ' + d.wrongCount + ' 题待巩固');
      if (methods.length) sourceParts.push('待验考法：' + methods.map(function (m) { return m.name; }).slice(0, 2).join('、'));

      items.push({
        key: 'due:' + d.subject + ':' + d.id, kind: 'due', subject: d.subject, kid: d.id,
        title: d.title || lessonTitleOf(d.subject, d.id),
        tagText: tagText, tagCls: tagCls, urgency: urgency, overdue: overdue, dueDate: d.dueDate || today,
        sourceText: sourceParts.join(' · '),
        feedbackText: (global.ExamMethods && ExamMethods.feedback && prev && ev) ? ExamMethods.feedback(d.id, prev, ev) : '',
        methods: methods, fromKids: inc.kids, fromNames: inc.names,
        primaryLabel: d.started ? '继续验证' : '开始验证',
        primaryFn: function () { startDueCourseReview(d); },
        secondaryLabel: '查看来源课',
        secondaryFn: function () { U.openCourse(d.subject, d.id); }
      });
    });

    /* 2. 待验证补习与隔天换题再测队列（只读） */
    if (global.Remediation && typeof Remediation.list === 'function' && typeof Remediation.pending === 'function') {
      Remediation.list().filter(Remediation.pending).forEach(function (r) {
        if (!r || !r.subject) return;
        var canRetest = typeof Remediation.canRetest === 'function' ? Remediation.canRetest(r) : false;
        var isReadyRetest = r.status === 'retest' && r.dueDate <= today && canRetest;
        var isDueToday = r.dueDate <= today;
        var em = examMethodInfo(r.knowledge_id, r.examMethodId);
        if (!isDueToday && !em && r.status !== 'retest') return;

        var sq = r.sourceQuestion || {};
        var title = r.knowledge_id ? lessonTitleOf(r.subject, r.knowledge_id) : trimText(sq.prompt || sq.stem || '错题补习', 36);
        var causeTxt = causeLabelOf(r.subject, r.cause);
        var sourceParts = ['来自「' + ((r.source && r.source.title) || '练习错题') + '」'];
        if (r.knowledge_id) sourceParts.push('对应课：' + lessonTitleOf(r.subject, r.knowledge_id));
        if (em) sourceParts.push('待验考法：' + em.name);
        if (causeTxt) sourceParts.push('错因：' + causeTxt);
        if (!isDueToday && r.dueDate) sourceParts.push('预约 ' + r.dueDate + ' 再测');

        items.push({
          key: 'rem:' + r.id, kind: 'remediation', subject: r.subject, kid: r.knowledge_id || '', title: title,
          tagText: isReadyRetest ? '今日换题再测' : (isDueToday ? (r.status === 'practice' ? '待做变式' : '待补习验证') : '隔天待验证'),
          tagCls: isReadyRetest ? 'is-info' : (isDueToday ? 'is-warn' : 'is-accent'),
          urgency: isReadyRetest ? 0 : (isDueToday ? 2 : 4),
          overdue: isDueToday && r.dueDate ? Math.max(0, daysBetween(r.dueDate, today)) : 0,
          dueDate: r.dueDate || '9999-99-99',
          sourceText: sourceParts.join(' · '),
          feedbackText: (sq.prompt || sq.stem) ? ('原错题：' + trimText(sq.prompt || sq.stem, 88)) : '',
          methods: em ? [em] : [],
          fromKids: r.knowledge_id ? [r.knowledge_id] : [],
          fromNames: r.knowledge_id ? [lessonTitleOf(r.subject, r.knowledge_id)] : [],
          primaryLabel: isReadyRetest ? '开始换题再测' : (isDueToday ? '进入补习验证' : '查看补习详情'),
          primaryFn: function () { openRemedyItem(r.id); },
          secondaryLabel: r.knowledge_id ? '查看来源课' : '',
          secondaryFn: r.knowledge_id ? function () { U.openCourse(r.subject, r.knowledge_id); } : null
        });
      });
    }

    /* 3. 未到期但待验证的统一课（pending / retained / assisted）与已学课跨课待回炉 */
    var S = global.Store ? Store.get() : {};
    order.forEach(function (sid) {
      var ctxMap = sid === 'english'
        ? ((S.contentLearning && S.contentLearning.contexts) || {})
        : ((S.subjectLearning && S.subjectLearning[sid] && S.subjectLearning[sid].contexts) || {});
      Object.keys(ctxMap).forEach(function (rawKey) {
        var kid = sid === 'english' ? (rawKey.indexOf('K:') === 0 ? rawKey.slice(2) : '') : rawKey;
        if (!kid || seenLesson[sid + ':' + kid]) return;
        if (sid === 'english' && typeof paused === 'function' && paused('english', { id: kid })) return;
        var ctx = ctxMap[rawKey];
        if (!ctx || ctx.referenceOnly === true) return;

        var incoming = (global.ReviewPolicy && ReviewPolicy.getIncomingWrongs) ? ReviewPolicy.getIncomingWrongs(sid, kid, ctx) : [];
        var prev = lastCompletedRound(ctx);
        var ev = (global.ReviewPolicy && ReviewPolicy.evaluateRound && prev && isUnifiedKid(kid))
          ? ReviewPolicy.evaluateRound(sid, kid, prev, ctx) : null;
        var verNeed = !!(ev && (ev.verification === 'pending' || ev.verification === 'retained' || ev.verification === 'assisted') &&
          (Number(prev.round) >= 2 || ev.verification === 'assisted'));
        if (!verNeed && !incoming.length) return;
        seenLesson[sid + ':' + kid] = true;

        var methods = targetMethodsOf(sid, kid, prev);
        var inc = extractIncomingSources(sid, incoming);
        var tagText = verNeed
          ? (ev.verification === 'retained' ? '熟题待换题' : ev.verification === 'assisted' ? '待独立复核' : '本课待验证')
          : (ctx.cooldownMeta ? '冷却后回炉' : '跨课待回炉');
        var sourceParts = [];
        if (verNeed && prev) sourceParts.push('第 ' + (prev.round || 1) + ' 轮结课判定（' + tagText + '）');
        if (inc.names.length) sourceParts.push('来自「' + inc.names.slice(0, 2).join('、') + '」错题转入 ' + incoming.length + ' 题');
        if (methods.length) sourceParts.push('待验考法：' + methods.map(function (m) { return m.name; }).slice(0, 2).join('、'));
        if (ctx.dueDate) sourceParts.push(ctx.cooldownMeta ? ('冷却至 ' + ctx.dueDate) : ('预约复核 ' + ctx.dueDate));

        items.push({
          key: 'ver:' + sid + ':' + kid, kind: verNeed ? 'verification' : 'incoming', subject: sid, kid: kid,
          title: lessonTitleOf(sid, kid), tagText: tagText, tagCls: verNeed ? 'is-warn' : 'is-accent',
          urgency: 3, overdue: 0, dueDate: ctx.dueDate || '9999-99-99',
          sourceText: sourceParts.join(' · '),
          feedbackText: (global.ExamMethods && ExamMethods.feedback && prev && ev) ? ExamMethods.feedback(kid, prev, ev) : '',
          methods: methods, fromKids: inc.kids, fromNames: inc.names,
          primaryLabel: '查看来源课',
          primaryFn: function () { U.openCourse(sid, kid); },
          secondaryLabel: inc.kids.length ? '看转出原课' : '',
          secondaryFn: inc.kids.length ? function () { U.openCourse(sid, inc.kids[0]); } : null
        });
      });
    });

    /* 4. 目标课尚未首学的跨课待回炉队列（studyFlow.pendingIncomingWrongs） */
    var pendingMap = (S.studyFlow && S.studyFlow.pendingIncomingWrongs) || {};
    Object.keys(pendingMap).forEach(function (pkey) {
      var list = pendingMap[pkey];
      var sep = pkey.indexOf(':');
      if (!Array.isArray(list) || !list.length || sep <= 0) return;
      var sid = pkey.slice(0, sep), ownerKid = pkey.slice(sep + 1);
      if (!ownerKid || seenLesson[sid + ':' + ownerKid] || !Subjects.registry[sid]) return;
      var inc = extractIncomingSources(sid, list);
      var targetTitle = lessonTitleOf(sid, ownerKid);
      items.push({
        key: 'pending-in:' + pkey, kind: 'pending-incoming', subject: sid, kid: ownerKid, title: targetTitle,
        tagText: '跨课待首学', tagCls: 'is-accent', urgency: 3, overdue: 0, dueDate: '9999-99-99',
        sourceText: inc.names.length
          ? ('在「' + inc.names.slice(0, 2).join('、') + '」答错转入（共 ' + list.length + ' 题）· 目标课尚未首学，学完后自动回炉')
          : ('跨课错题转入 ' + list.length + ' 题 · 目标课尚未首学'),
        feedbackText: '该错题归属主考点「' + targetTitle + '」，完成首学后自动带入复习验证。',
        methods: [], fromKids: inc.kids, fromNames: inc.names,
        primaryLabel: '先学目标课',
        primaryFn: function () { U.openCourse(sid, ownerKid); },
        secondaryLabel: inc.kids.length ? '查看来源课' : '',
        secondaryFn: inc.kids.length ? function () { U.openCourse(sid, inc.kids[0]); } : null
      });
    });

    items.sort(function (a, b) {
      if (a.urgency !== b.urgency) return a.urgency - b.urgency;
      if (b.overdue !== a.overdue) return b.overdue - a.overdue;
      var dc = String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999'));
      return dc !== 0 ? dc : (order.indexOf(a.subject) - order.indexOf(b.subject));
    });
    return items;
  }

  /* ==========================================================================
     区域二数据收集：最近考试失分（纯只读聚合 Papers + TopicTest + 订正考法）
     ========================================================================== */
  function collectRecentExamLosses() {
    var losses = [];
    var seenRemIds = Object.create(null);
    var completedExams = 0;
    var remState = (global.Remediation && typeof Remediation.state === 'function') ? Remediation.state() : {};

    function resolveLossMethod(kid, q, rem) {
      var mid = (rem && rem.examMethodId) || '';
      var tagged = !!mid;
      if (!mid && kid && q && global.ExamMethods && typeof ExamMethods.suggest === 'function') {
        mid = ExamMethods.suggest(kid, q) || '';
      }
      var em = examMethodInfo(kid, mid);
      return { em: em, tagged: tagged && !!em };
    }

    /* 1. 试卷库作答失分 */
    ((global.Papers && Papers.attempts) ? Papers.attempts() : []).forEach(function (a) {
      if (!a || !a.submittedAt) return;
      completedExams += 1;
      var snap = a.snapshot || {}, examTitle = snap.title || a.paperId || '练习试卷';
      var at = a.submittedAt || a.startedAt || '';
      if (a.selfReported) {
        var totalPts = Number(snap.total) || 0, gotPts = Number(a.score);
        if ((totalPts > 0 && isFinite(gotPts) && gotPts < totalPts) || String(a.reflection || '').trim()) {
          losses.push({
            key: 'paper-ext:' + a.id, kind: 'paper-external', subject: a.subject || 'english', at: at,
            examTitle: examTitle, qNum: 0, questionId: '',
            stem: String(a.reflection || '').trim() || ('自行录入成绩：' + a.score + ' / ' + snap.total + ' 分 · 用时 ' + (a.elapsedMinutes || 0) + ' 分钟'),
            kid: '', kidTitle: '', examMethod: null, examMethodTagged: false, causeLabel: '',
            remedyId: '', remedyPending: false, badgeText: '外部卷复盘', badgeCls: 'is-accent',
            paperId: a.paperId, attemptId: a.id
          });
        }
        return;
      }
      (Array.isArray(snap.questions) ? snap.questions : []).forEach(function (q, idx) {
        if (!q || !q.id) return;
        var resp = a.responses && a.responses[q.id], rev = a.reviews && a.reviews[q.id];
        var isWrongObj = !!(resp && resp.correct === false);
        var isOpenNeedFix = (rev === 'again' || rev === 'teacher');
        if (!isWrongObj && !isOpenNeedFix) return;
        var remId = 'paper:' + a.id + ':' + q.id, rem = remState[remId] || null;
        if (rem) seenRemIds[remId] = true;
        var kid = (rem && rem.knowledge_id) || q.knowledge_id || '';
        var mInfo = resolveLossMethod(kid, q, rem);
        losses.push({
          key: 'paper:' + a.id + ':' + q.id, kind: 'paper', subject: a.subject, at: at,
          examTitle: examTitle, qNum: idx + 1, questionId: q.id, stem: trimText(q.prompt || q.stem || '', 160),
          kid: kid, kidTitle: kid ? lessonTitleOf(a.subject, kid) : '',
          examMethod: mInfo.em, examMethodTagged: mInfo.tagged,
          causeLabel: rem ? causeLabelOf(a.subject, rem.cause) : '',
          remedyId: rem ? rem.id : '', remedyPending: !!(rem && global.Remediation && Remediation.pending(rem)),
          badgeText: isWrongObj ? '试卷失分' : '开放题待订正', badgeCls: isWrongObj ? 'is-bad' : 'is-warn',
          paperId: a.paperId, attemptId: a.id
        });
      });
    });

    /* 2. 专题综合测 / 限时模拟 / 真题练习失分 */
    ((global.TopicTest && TopicTest.runs) ? TopicTest.runs() : []).forEach(function (run) {
      if (!run) return;
      if (run.submittedAt) completedExams += 1;
      (Array.isArray(run.questions) ? run.questions : []).forEach(function (q, idx) {
        if (!q || !q.id) return;
        var resp = run.responses && run.responses[q.id];
        if (!resp || resp.correct !== false) return;
        var remId = 'topic:' + run.id + ':' + q.id, rem = remState[remId] || null;
        if (rem) seenRemIds[remId] = true;
        var kid = (rem && rem.knowledge_id) || q.knowledge_id || '';
        var mInfo = resolveLossMethod(kid, q, rem);
        losses.push({
          key: 'topic:' + run.id + ':' + q.id, kind: 'topicTest', subject: run.subject,
          at: resp.at || run.submittedAt || run.startedAt || '',
          examTitle: run.title || '专题综合测', qNum: idx + 1, questionId: q.id,
          stem: trimText(q.prompt || q.stem || '', 160),
          kid: kid, kidTitle: kid ? lessonTitleOf(run.subject, kid) : '',
          examMethod: mInfo.em, examMethodTagged: mInfo.tagged,
          causeLabel: rem ? causeLabelOf(run.subject, rem.cause) : '',
          remedyId: rem ? rem.id : '', remedyPending: !!(rem && global.Remediation && Remediation.pending(rem)),
          badgeText: run.kind === 'mock' ? '限时模拟失分' : run.kind === 'real' ? '真题测失分' : '专题测失分',
          badgeCls: 'is-bad', runId: run.id
        });
      });
    });

    /* 3. 兜底：补习池中来自 paper:/topic: 的独立失分项 */
    Object.keys(remState).forEach(function (rid) {
      if (seenRemIds[rid] || !/^(paper|topic):/.test(rid)) return;
      var rem = remState[rid];
      if (!rem || !rem.subject) return;
      var sq = rem.sourceQuestion || {}, kid = rem.knowledge_id || sq.knowledge_id || '';
      var em = examMethodInfo(kid, rem.examMethodId), isTopic = rid.indexOf('topic:') === 0;
      losses.push({
        key: 'rem-exam:' + rid, kind: isTopic ? 'topicTest' : 'paper', subject: rem.subject,
        at: rem.updatedAt || rem.createdAt || '',
        examTitle: (rem.source && rem.source.title) || (isTopic ? '专题综合测' : '练习试卷'),
        qNum: 0, questionId: sq.id || sq.question_id || '', stem: trimText(sq.prompt || sq.stem || '', 160),
        kid: kid, kidTitle: kid ? lessonTitleOf(rem.subject, kid) : '',
        examMethod: em, examMethodTagged: !!em, causeLabel: causeLabelOf(rem.subject, rem.cause),
        remedyId: rem.id, remedyPending: !!(global.Remediation && Remediation.pending(rem)),
        badgeText: isTopic ? '专题测失分' : '试卷失分', badgeCls: 'is-bad',
        paperId: (rem.source && rem.source.paper) || '', attemptId: (rem.source && rem.source.attempt) || '',
        runId: isTopic ? ((rem.source && rem.source.attempt) || '') : ''
      });
    });

    losses.sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });

    var methodMap = Object.create(null), methodList = [];
    losses.forEach(function (item) {
      if (!item.examMethod) return;
      var mk = item.kid + '::' + item.examMethod.id;
      if (!methodMap[mk]) {
        methodMap[mk] = { key: mk, subject: item.subject, kid: item.kid, method: item.examMethod, count: 0, tagged: false };
        methodList.push(methodMap[mk]);
      }
      methodMap[mk].count += 1;
      if (item.examMethodTagged) methodMap[mk].tagged = true;
    });
    methodList.sort(function (a, b) { return (!!b.tagged !== !!a.tagged) ? (b.tagged ? 1 : -1) : (b.count - a.count); });

    return { losses: losses, completedExams: completedExams, methodSummary: methodList };
  }

  /* ==========================================================================
     区域一渲染：下一次要验证什么
     ========================================================================== */
  function renderZoneVerify(items) {
    var subjCounts = {};
    subjectOrder().forEach(function (sid) { subjCounts[sid] = 0; });
    items.forEach(function (it) { if (subjCounts[it.subject] != null) subjCounts[it.subject] += 1; });
    var activeSubjs = subjectOrder().filter(function (sid) { return subjCounts[sid] > 0; });
    if (verifySubject && !subjCounts[verifySubject]) verifySubject = '';

    var filtered = verifySubject ? items.filter(function (it) { return it.subject === verifySubject; }) : items;
    var visible = verifyExpanded ? filtered : filtered.slice(0, VERIFY_INITIAL_LIMIT);
    var hiddenCount = filtered.length - visible.length;

    var filterBar = activeSubjs.length > 1
      ? buildSubjectFilterRow(activeSubjs, subjCounts, items.length, verifySubject, function (sid) { verifySubject = sid; App.rerender(); }, '全部')
      : null;

    var listBody = !visible.length
      ? h('div.nav-rec-calm-empty', [
        h('div.nav-rec-empty-title', { text: '目前没有急需验证或到期的项目' }),
        h('p.nav-rec-empty-sub', { text: '按今天安排从容推进即可；学完课程或遇到错题后，下次需要核实的考法与到期复习会自动出现在这里。' }),
        h('div.nav-rec-empty-actions', [
          btn('返回今天安排', function () { App.go('today'); }, true),
          btn('去课程库选课', function () { App.go('courses'); })
        ])
      ])
      : h('div.nav-rec-action-list', visible.map(function (it) {
        var isOpen = expandedVerifyKey === it.key;
        var hasDetail = !!(it.feedbackText || (it.methods && it.methods.length) || (it.fromNames && it.fromNames.length));
        var expandBody = [detailRow('完整来源', it.sourceText)];
        if (it.feedbackText) expandBody.push(detailRow('验证依据', it.feedbackText));
        if (it.fromNames && it.fromNames.length) {
          expandBody.push(detailRow('关联来源课', h('div.nav-rec-inline-links', it.fromKids.map(function (fk, fi) {
            return h('button.nav-link-pill', {
              type: 'button', text: (it.fromNames[fi] || fk) + ' ›',
              onclick: function () { U.openCourse(it.subject, fk); }
            });
          }))));
        }
        if (it.methods && it.methods.length) expandBody.push(renderMethodDetailCards(it.methods));
        if (!hasDetail) expandBody.push(h('p.hint', { text: '点击上方按钮可直接进入对应验证或回看原课。' }));

        var expandPanel = h('div.nav-rec-expand-box', expandBody);
        expandPanel.hidden = !isOpen;

        return withSubjColor(h('article.nav-rec-action-card' + (isOpen ? '.is-expanded' : ''), {
          'data-subject': it.subject, 'data-verify-kind': it.kind
        }, [
          h('div.nav-rec-action-main', [
            h('div.nav-rec-action-top', [
              subjectTag(it.subject),
              h('span.nav-kind-pill.' + it.tagCls, { text: it.tagText }),
              h('strong.nav-rec-action-title', { text: it.title })
            ]),
            h('p.nav-rec-source-line', { text: '来源：' + it.sourceText })
          ]),
          h('div.nav-rec-action-btns', [
            h('button.nav-inline-link.nav-rec-toggle-btn', {
              type: 'button', 'aria-expanded': isOpen ? 'true' : 'false',
              text: isOpen ? '收起详情' : (it.methods && it.methods.length ? '看考法与来源 ▾' : '看来源详情 ▾'),
              onclick: function () { expandedVerifyKey = isOpen ? '' : it.key; App.rerender(); }
            }),
            (it.secondaryLabel && it.secondaryFn) ? h('button.btn.sm', { type: 'button', text: it.secondaryLabel, onclick: it.secondaryFn }) : null,
            h('button.btn.sm.primary.nav-rec-cta', { type: 'button', text: it.primaryLabel, onclick: it.primaryFn })
          ]),
          expandPanel
        ]), it.subject);
      }));

    var toggleMoreBtn = filtered.length > VERIFY_INITIAL_LIMIT ? h('div.nav-rec-zone-foot', [
      h('button.nav-load-more', {
        type: 'button',
        text: verifyExpanded
          ? ('收起，仅看最紧迫的前 ' + VERIFY_INITIAL_LIMIT + ' 项')
          : ('展开全部待验证（还有 ' + hiddenCount + ' 项，共 ' + filtered.length + ' 项）'),
        onclick: function () { verifyExpanded = !verifyExpanded; App.rerender(); }
      })
    ]) : null;

    return h('section#recordsZoneVerify.nav-card.nav-rec-zone.nav-rec-zone-verify', { 'data-records-zone': 'verify' }, [
      h('div.nav-rec-zone-head', [
        h('div.nav-rec-zone-title-wrap', [
          h('span.nav-rec-zone-num.is-info', { text: '区域一' }),
          h('div', [
            h('h2.nav-rec-zone-title', { text: '下一次要验证什么' }),
            h('p.nav-rec-zone-sub', { text: '汇聚到期复习、待验考法、跨课待回炉错题与换题再测；每项写明来源与下一步。' })
          ])
        ]),
        h('div.nav-rec-zone-links', [
          h('button.nav-link-pill', { type: 'button', text: '待复习日程 ›', onclick: function () { App.go('reviewQueue'); } }),
          h('button.nav-link-pill', { type: 'button', text: '补习与疑惑 ›', onclick: function () { App.go('remediation'); } })
        ])
      ]),
      filterBar,
      listBody,
      toggleMoreBtn
    ]);
  }

  /* ==========================================================================
     区域二渲染：最近考试失分
     ========================================================================== */
  function renderZoneExamLosses(examData, fallbackSid) {
    var allLosses = examData.losses || [];
    var methodSummary = examData.methodSummary || [];
    var subjCounts = {};
    subjectOrder().forEach(function (sid) { subjCounts[sid] = 0; });
    allLosses.forEach(function (it) { if (subjCounts[it.subject] != null) subjCounts[it.subject] += 1; });
    var activeSubjs = subjectOrder().filter(function (sid) { return subjCounts[sid] > 0; });
    if (examSubject && !subjCounts[examSubject]) examSubject = '';

    var filtered = allLosses.filter(function (it) {
      if (examSubject && it.subject !== examSubject) return false;
      if (examMethodFilter) {
        var mk = it.examMethod ? (it.kid + '::' + it.examMethod.id) : '';
        if (mk !== examMethodFilter) return false;
      }
      return true;
    });
    var visible = examExpanded ? filtered : filtered.slice(0, EXAM_INITIAL_LIMIT);
    var hiddenCount = filtered.length - visible.length;

    var openTopicTestDefault = function () {
      if (global.TopicTestUI && typeof TopicTestUI.open === 'function') TopicTestUI.open(fallbackSid || Subjects.active() || 'english', '', 'topic');
      else App.go('topicTest');
    };

    var filterControls = null;
    if (allLosses.length && (activeSubjs.length > 1 || methodSummary.length)) {
      var rows = [];
      if (activeSubjs.length > 1) {
        rows.push(buildSubjectFilterRow(activeSubjs, subjCounts, allLosses.length, examSubject, function (sid) { examSubject = sid; App.rerender(); }, '全部学科'));
      }
      if (methodSummary.length) {
        rows.push(h('div.nav-rec-method-strip', [h('span.nav-rec-strip-lbl', { text: '失分考法：' })].concat(
          methodSummary.slice(0, 8).map(function (ms) {
            var act = examMethodFilter === ms.key;
            return h('button.nav-chip' + (act ? '.is-active' : ''), {
              type: 'button', 'aria-pressed': act ? 'true' : 'false',
              text: ms.method.name + ' (' + ms.count + ')',
              onclick: function () { examMethodFilter = act ? '' : ms.key; App.rerender(); }
            });
          }),
          examMethodFilter ? [h('button.nav-inline-link', { type: 'button', text: '清除考法筛选', onclick: function () { examMethodFilter = ''; App.rerender(); } })] : []
        )));
      }
      filterControls = h('div.nav-rec-exam-filters', rows);
    }

    var bodyEl;
    if (!allLosses.length) {
      var hasCompleted = examData.completedExams > 0;
      bodyEl = h('div.nav-rec-calm-empty', [
        h('div.nav-rec-empty-title', {
          text: hasCompleted ? ('近期已完成 ' + examData.completedExams + ' 份试卷/专题测，暂无失分记录') : '还没有试卷或专题测失分记录'
        }),
        h('p.nav-rec-empty-sub', {
          text: hasCompleted
            ? '当前测验整体平稳，不急着加做整卷；按节奏推进正课，学完下一专题后再做一次混合检验即可。'
            : '学完当前专题后，可以从试卷库做一套练习卷，或通过专题综合测检验跨课混题表现；失分题和订正标记的考法会自动汇聚到这里。'
        }),
        h('div.nav-rec-empty-actions', [
          btn('进入试卷库', function () { App.go('papers'); }, true),
          btn('开始专题综合测', openTopicTestDefault),
          btn('外部试卷补录', function () { App.go('tests'); })
        ])
      ]);
    } else if (!visible.length) {
      bodyEl = UI.empty('▤', '当前筛选下没有匹配的考试失分', '可以清空学科或考法筛选查看全部近期失分。',
        btn('显示全部失分', function () { examSubject = ''; examMethodFilter = ''; App.rerender(); }));
    } else {
      bodyEl = h('div.nav-rec-exam-list', visible.map(function (it) {
        var isOpen = expandedExamKey === it.key;
        var sourceLoc = it.examTitle + (it.qNum ? (' · 第 ' + it.qNum + ' 题') : '') + (shortDate(it.at) ? (' · ' + shortDate(it.at)) : '');
        var openExamFn = function () {
          if (it.kind === 'topicTest' && it.runId) openTopicTestRun(it.subject, it.runId);
          else if (it.paperId) openPaperAttempt(it.subject, it.paperId, it.attemptId);
          else App.go(it.kind === 'topicTest' ? 'topicTest' : 'papers');
        };
        var openCourseFn = it.kid ? function () { U.openCourse(it.subject, it.kid); } : null;

        var actionBtns = [
          h('button.nav-inline-link.nav-rec-toggle-btn', {
            type: 'button', 'aria-expanded': isOpen ? 'true' : 'false',
            text: isOpen ? '收起要点' : (it.examMethod ? '查考法要点 ▾' : '看原题来源 ▾'),
            onclick: function () { expandedExamKey = isOpen ? '' : it.key; App.rerender(); }
          }),
          h('button.btn.sm', { type: 'button', text: it.kind === 'topicTest' ? '回看专题测' : '去试卷订正', onclick: openExamFn })
        ];
        if (openCourseFn) actionBtns.push(h('button.btn.sm.primary', { type: 'button', text: '回对应课巩固', onclick: openCourseFn }));
        else if (it.remedyId && it.remedyPending) actionBtns.push(h('button.btn.sm.primary', { type: 'button', text: '去补习', onclick: function () { openRemedyItem(it.remedyId); } }));

        var expandPanel = h('div.nav-rec-expand-box', [
          detailRow('来源试卷与题号', sourceLoc + (it.questionId ? ('（题号 ID：' + it.questionId + '）') : '')),
          it.stem ? detailRow('题干摘要', it.stem) : null,
          it.kidTitle ? detailRow('归属课程', it.kidTitle + (it.causeLabel ? (' · 错因：' + it.causeLabel) : '')) : null,
          it.examMethod ? renderMethodDetailCards([it.examMethod]) : h('p.hint', {
            text: it.kid ? '本题尚未在订正中单独标记失分考法；点击「去试卷订正」可补充具体失分考法。' : '外部成绩复盘记录；可在试卷详情中补充复盘笔记。'
          }),
          it.remedyId && it.remedyPending && openCourseFn ? h('div.nav-rec-expand-foot', [
            h('button.nav-link-pill', { type: 'button', text: '进入本题补习流程 ›', onclick: function () { openRemedyItem(it.remedyId); } })
          ]) : null
        ]);
        expandPanel.hidden = !isOpen;

        return withSubjColor(h('article.nav-rec-exam-card' + (isOpen ? '.is-expanded' : ''), {
          'data-subject': it.subject, 'data-exam-kind': it.kind
        }, [
          h('div.nav-rec-action-main', [
            h('div.nav-rec-action-top', [
              subjectTag(it.subject),
              h('span.nav-kind-pill.' + it.badgeCls, { text: it.badgeText }),
              it.examMethod ? h('span.nav-kind-pill.is-accent', { text: (it.examMethodTagged ? '失分考法：' : '参考考法：') + it.examMethod.name }) : null,
              h('strong.nav-rec-action-title', { text: sourceLoc })
            ]),
            h('p.nav-rec-source-line', {
              text: (it.kidTitle ? ('对应课：' + it.kidTitle + ' · ') : '') + (it.causeLabel ? ('错因：' + it.causeLabel + ' · ') : '') + (it.stem ? trimText(it.stem, 58) : '点击查看来源与订正')
            })
          ]),
          h('div.nav-rec-action-btns', actionBtns),
          expandPanel
        ]), it.subject);
      }));
    }

    var moreBtn = filtered.length > EXAM_INITIAL_LIMIT ? h('div.nav-rec-zone-foot', [
      h('button.nav-load-more', {
        type: 'button',
        text: examExpanded
          ? ('收起，仅看最近 ' + EXAM_INITIAL_LIMIT + ' 条')
          : ('展开全部近期失分（还有 ' + hiddenCount + ' 条，共 ' + filtered.length + ' 条）'),
        onclick: function () { examExpanded = !examExpanded; App.rerender(); }
      })
    ]) : null;

    return h('section#recordsZoneExam.nav-card.nav-rec-zone.nav-rec-zone-exam', { 'data-records-zone': 'exam' }, [
      h('div.nav-rec-zone-head', [
        h('div.nav-rec-zone-title-wrap', [
          h('span.nav-rec-zone-num.is-warn', { text: '区域二' }),
          h('div', [
            h('h2.nav-rec-zone-title', { text: '最近考试失分' }),
            h('p.nav-rec-zone-sub', { text: '汇总近期试卷与专题测失分及订正标记的失分考法，支持直达对应课巩固或回卷订正。' })
          ])
        ]),
        h('div.nav-rec-zone-links', [
          h('button.nav-link-pill', { type: 'button', text: '试卷库 ›', onclick: function () { App.go('papers'); } }),
          h('button.nav-link-pill', { type: 'button', text: '专题综合测 ›', onclick: openTopicTestDefault })
        ])
      ]),
      filterControls,
      bodyEl,
      moreBtn
    ]);
  }

  /* ==========================================================================
     区域三子组件：历史错题本、KPI、日历、队列档案、各科进度表与分科明细
     ========================================================================== */
  function collectSubjectRecordRows(sid) {
    var out = [];
    if (sid === 'english') {
      var S = Store.get();
      var contexts = (S.contentLearning && S.contentLearning.contexts) || {};
      var todayKey = todayIso();
      Object.keys(contexts).forEach(function (key) {
        if (key.indexOf('K:') !== 0) return;
        var id = key.slice(2);
        var l = (global.CourseContent && CourseContent.lesson(id)) || Subjects.card('english', id);
        if (!l) return;
        var c = contexts[key];
        if (!hasContextWork(c) && !c.completedAt && !c.learningCompletedAt) return;
        var qids = Array.isArray(l.question_ids) && l.question_ids.length ? l.question_ids : Object.keys(c.responses || {});
        var markedQ = qids.filter(function (qid) {
          var r = c.responses && c.responses[qid];
          return r && (r.review || r.submittedAt || r.at || r.answer != null);
        }).length;
        var doneAt = c.completedAt || c.learningCompletedAt || '', dueDate = c.dueDate || '';
        var isDue = !!(doneAt && dueDate && todayKey && dueDate <= todayKey);
        var selfCheck = c.teaching && c.teaching.selfCheck;
        out.push({
          id: id, title: l.title || l.nameCn || id, completedAt: doneAt, dueDate: dueDate, isDue: isDue,
          status: isDue ? 'due' : doneAt ? 'done' : 'ongoing', round: c.round || 1,
          totalQ: qids.length, markedQ: markedQ,
          conceptLabel: selfCheck === 'understood' ? '自评理解' : selfCheck === 'uncertain' ? '还有疑惑' : selfCheck === 'read' ? '已学材料' : '',
          reflection: c.reflection || '', updatedAt: contextUpdatedAt(c), checkCount: 0,
          openFn: function () { U.openCourse('english', id); }
        });
      });
      return out;
    }

    var L = global.SubjectLearning ? SubjectLearning.get(sid) : null;
    if (!L) return out;
    var rawContexts = (L.state() && L.state().contexts) || {};
    var dayKey = L.dayKey();
    Object.keys(rawContexts).forEach(function (id) {
      var lesson = L.lesson(id), c = rawContexts[id];
      if (!lesson || !c || c.referenceOnly === true) return;
      if (!(c.readDone || c.conceptReview || (c.teaching && c.teaching.updatedAt) || Object.keys(c.responses || {}).length || Object.values(c.drafts || {}).some(Boolean))) return;
      var qids = Array.isArray(lesson.question_ids) && lesson.question_ids.length ? lesson.question_ids : Object.keys(c.responses || {});
      var markedQ = qids.filter(function (qid) {
        var r = c.responses && c.responses[qid];
        return r && (r.review || r.submittedAt || r.at || r.answer != null);
      }).length;
      var dueDate = c.dueDate || '', isDue = !!(c.completedAt && dueDate && dueDate <= dayKey);
      var checkCount = (sid === 'physics' && global.PhysicsChecks && PhysicsChecks.history)
        ? PhysicsChecks.history(c.id).filter(function (x) { return x.submittedAt; }).length : 0;
      out.push({
        id: c.id, title: lesson.title || c.id, completedAt: c.completedAt || '', dueDate: dueDate, isDue: isDue,
        status: isDue ? 'due' : c.completedAt ? 'done' : 'ongoing', round: c.round || 1,
        totalQ: qids.length, markedQ: markedQ,
        conceptLabel: c.conceptReview ? (c.conceptReview.value === 'understood' ? '概念理解' : '有疑惑') : '',
        reflection: c.reflection || '', updatedAt: contextUpdatedAt(c), checkCount: checkCount,
        openFn: function () { U.openCourse(sid, c.id); }
      });
    });
    return out;
  }

  function subjectStatsMap() {
    var evidenceAll = (global.Mastery && Mastery.evidence) ? Mastery.evidence() : [];
    var dueAll = dueCourses(), order = subjectOrder();
    var starCountsAll = (global.StarMap && typeof StarMap.countsAll === 'function') ? StarMap.countsAll(order) : null;
    var map = {};
    order.forEach(function (sid) {
      var items = courseItems(sid), done = 0, ongoing = 0;
      items.forEach(function (c) {
        var st = Subjects.progress(sid, c.id, 'lessons');
        if (st === 'done') done += 1;
        else if (st === 'started' || st === 'weak') ongoing += 1;
      });
      var due = dueAll.filter(function (d) { return d.subject === sid; }).length;
      var ev = evidenceAll.filter(function (e) { return e.subject === sid; });
      var sum = (global.Mastery && Mastery.summarize) ? Mastery.summarize(ev) : { samples: 0, correct: 0, accuracy: null };
      var star = (starCountsAll && starCountsAll[sid]) || ((global.StarMap && StarMap.counts) ? StarMap.counts(sid) : { lit: 0, active: 0 });
      map[sid] = {
        total: items.length, done: done, ongoing: ongoing, due: due,
        pct: items.length ? Math.round(done / items.length * 100) : 0,
        acc: sum.accuracy, samples: sum.samples || 0, correct: sum.correct || 0,
        starLit: star.lit || 0, starActive: star.active || 0
      };
    });
    map._evidenceAll = evidenceAll;
    return map;
  }

  function renderRecordsKpis(m, act182, statsMap) {
    var order = subjectOrder();
    var totalDone = 0, totalCourses = 0, starLitTotal = 0, starActiveTotal = 0;
    order.forEach(function (sid) {
      totalDone += statsMap[sid].done;
      totalCourses += statsMap[sid].total;
      starLitTotal += statsMap[sid].starLit || 0;
      starActiveTotal += statsMap[sid].starActive || 0;
    });
    var totalPct = totalCourses ? Math.round(totalDone / totalCourses * 100) : 0;
    var evAll = Array.isArray(statsMap._evidenceAll) ? statsMap._evidenceAll : ((global.Mastery && Mastery.evidence) ? Mastery.evidence() : []);
    var evSum = (global.Mastery && Mastery.summarize) ? Mastery.summarize(evAll) : { samples: 0, correct: 0, accuracy: null };
    var acc = evSum.accuracy;
    var weekDays = Array.isArray(m.weekDays) && m.weekDays.length ? m.weekDays : (StudyFlow.activityDays ? StudyFlow.activityDays(7).days : []);
    var subjLabel = order.length > 5 ? '六科' : '五科';

    return h('section.nav-records-kpis', [
      h('div.nav-kpi-card', [
        h('div.nav-kpi-top', [
          h('div', [h('div.nav-kpi-label', { text: '近 7 天活跃' }), h('div.nav-kpi-value', [String(m.studyDays), h('span.nav-kpi-unit', { text: ' / 7 天' })])]),
          h('div.nav-mini-bars', weekDays.map(function (d) {
            return h('span.nav-mini-bar' + (d.count > 0 ? '.is-active' : ''), { 'data-level': String(d.level || 0), title: d.date + ' · ' + d.count + ' 次学习活动' });
          }))
        ]),
        h('div.nav-kpi-sub', { text: '最长连续 ' + act182.longestStreak + ' 天 · 本月 ' + act182.monthActiveDays + ' 天' })
      ]),
      h('div.nav-kpi-card', [
        h('div.nav-kpi-top', [
          h('div', [h('div.nav-kpi-label', { text: subjLabel + '一轮进度' }), h('div.nav-kpi-value', [String(totalDone), h('span.nav-kpi-unit', { text: ' / ' + totalCourses + ' 课' })])]),
          setRingPct(h('div.nav-ring.sm', [h('span.nav-ring-val', { style: { fontSize: '11px' }, text: totalPct + '%' })]), totalPct)
        ]),
        h('div.nav-kpi-sub', { text: '覆盖' + subjLabel + '在用课程总进度' })
      ]),
      h('div.nav-kpi-card', [
        h('div.nav-kpi-top', [
          h('div', [
            h('div.nav-kpi-label', { text: '首次独立正确率' }),
            h('div.nav-kpi-value' + (acc !== null && acc >= 70 ? '.is-ok' : ''), [
              acc !== null ? acc + '%' : '—',
              evSum.samples ? h('span.nav-kpi-unit', { text: ' (' + evSum.correct + '/' + evSum.samples + ')' }) : null
            ])
          ]),
          setRingPct(h('div.nav-ring.sm', [h('span.nav-ring-val', { style: { fontSize: '11px' }, text: acc !== null ? acc + '%' : '—' })]), acc !== null ? acc : 0)
        ]),
        h('div.nav-kpi-sub', { text: '仅统计首次未提示独立客观作答（不含语文轨 2）' })
      ]),
      h('button.nav-kpi-card.is-clickable', { type: 'button', onclick: function () { openStarMap(recordSubject || Subjects.active()); } }, [
        h('div.nav-kpi-top', [
          h('div', [h('div.nav-kpi-label', { text: '掌握度星图' }), h('div.nav-kpi-value.is-gold', [String(starLitTotal), h('span.nav-kpi-unit', { text: ' / ' + starActiveTotal + ' 颗' })])]),
          h('span.nav-kpi-star', { text: '★', 'aria-hidden': 'true' })
        ]),
        h('div.nav-kpi-sub', { text: '进入星图查看' + subjLabel + '点亮详情 ›' })
      ])
    ]);
  }

  function renderHistoryWrongbookCard() {
    var wbCounts = (global.Wrongbook && Wrongbook.counts) ? Wrongbook.counts() : { total: 0, auto: 0, remediation: 0, manual: 0 };
    var filtered = (global.Wrongbook && Wrongbook.filter)
      ? Wrongbook.filter({ subject: wbPreviewSubject || undefined, source: wbPreviewSource || undefined }) : [];
    var visible = filtered.slice(0, wbPreviewLimit);
    var srcLabel = { auto: '自动错题', remediation: '补习中', manual: '手动收录' };

    var subjChips = buildSubjectFilterRow(subjectOrder(), null, wbCounts.total, wbPreviewSubject, function (sid) {
      wbPreviewSubject = sid; wbPreviewLimit = WB_PAGE_STEP; App.rerender();
    }, '全部学科');

    var sourceSeg = h('div.nav-seg', [
      { v: '', l: '全部来源' }, { v: 'auto', l: '自动 ' + wbCounts.auto },
      { v: 'remediation', l: '补习 ' + wbCounts.remediation }, { v: 'manual', l: '手动 ' + wbCounts.manual }
    ].map(function (opt) {
      var act = wbPreviewSource === opt.v;
      return h('button.nav-seg-btn' + (act ? '.is-active' : ''), {
        type: 'button', 'aria-pressed': act ? 'true' : 'false', text: opt.l,
        onclick: function () { wbPreviewSource = opt.v; wbPreviewLimit = WB_PAGE_STEP; App.rerender(); }
      });
    }));

    var listEl;
    if (!wbCounts.total) {
      listEl = h('p.hint', { text: '当前暂无历史错题记录。练习与试卷中的答错题会自动收进统一错题本（语文轨 2 写作训练不混入）。' });
    } else if (!visible.length) {
      listEl = UI.empty('✕', '当前筛选下没有历史错题', '可以切换学科或来源筛选，或打开完整错题本查看全部记录。',
        btn('清空筛选', function () { wbPreviewSubject = ''; wbPreviewSource = ''; wbPreviewLimit = WB_PAGE_STEP; App.rerender(); }));
    } else {
      listEl = h('div.nav-rec-wb-list', visible.map(function (e) {
        var rowKey = 'wb:' + e.subject + ':' + e.questionId, isOpen = expandedWbKey === rowKey;
        var sid = e.subject || 'english', kidTitle = e.knowledgeId ? lessonTitleOf(sid, e.knowledgeId) : '未绑定知识点';
        var srcNames = (e.sources || []).map(function (s) { return srcLabel[s] || s; }).join(' + ');
        var rawStem = e.stem || (e.manual && e.manual.questionText) || '', dtStr = shortDate(e.at);

        var expandBox = h('div.nav-rec-expand-box', [
          detailRow('错题来源', srcNames + (e.status ? (' · 状态：' + e.status) : '') + (dtStr ? (' · 最近 ' + dtStr) : '')),
          detailRow('题目与归属', (e.questionId ? ('题号 ' + e.questionId + ' · ') : '') + kidTitle),
          rawStem ? detailRow('题目内容', trimText(rawStem, 160)) : null,
          h('div.nav-rec-expand-foot', [
            e.knowledgeId ? h('button.btn.sm.primary', { type: 'button', text: '回对应课巩固', onclick: function () { U.openCourse(sid, e.knowledgeId); } }) : null,
            h('button.btn.sm', { type: 'button', text: '在完整错题本查看', onclick: function () { App.go('wrong'); } })
          ])
        ]);
        expandBox.hidden = !isOpen;

        return withSubjColor(h('article.nav-rec-wb-row' + (isOpen ? '.is-expanded' : ''), { 'data-subject': sid }, [
          h('div.nav-rec-action-main', [
            h('div.nav-rec-action-top', [
              subjectTag(sid), h('span.nav-kind-pill', { text: srcNames || '错题' }),
              h('strong.nav-rec-action-title', { text: kidTitle }),
              dtStr ? h('span.nav-rec-date', { text: dtStr }) : null
            ]),
            h('p.nav-rec-source-line', { text: trimText(rawStem, 72) || ('题目 ID：' + e.questionId) })
          ]),
          h('div.nav-rec-action-btns', [
            h('button.nav-inline-link.nav-rec-toggle-btn', {
              type: 'button', 'aria-expanded': isOpen ? 'true' : 'false', text: isOpen ? '收起' : '来源与下一步 ▾',
              onclick: function () { expandedWbKey = isOpen ? '' : rowKey; App.rerender(); }
            }),
            e.knowledgeId
              ? h('button.btn.sm', { type: 'button', text: '回对应课', onclick: function () { U.openCourse(sid, e.knowledgeId); } })
              : h('button.btn.sm', { type: 'button', text: '查看错题本', onclick: function () { App.go('wrong'); } })
          ]),
          expandBox
        ]), sid);
      }));
    }

    var moreCount = filtered.length - visible.length;
    return h('section.nav-card.nav-rec-wb-card', [
      h('div.nav-card-head', [
        h('div.nav-card-head-left', [
          h('h3.nav-card-title', { text: '历史错题本' }),
          h('span.nav-card-sub', { text: '共 ' + wbCounts.total + ' 道（自动 ' + wbCounts.auto + ' · 补习 ' + wbCounts.remediation + ' · 手动 ' + wbCounts.manual + '）' })
        ]),
        h('button.btn.sm.primary', { type: 'button', text: '查看全部历史与筛选 ›', onclick: function () { App.go('wrong'); } })
      ]),
      h('div.nav-rec-wb-toolbar', [subjChips, sourceSeg]),
      listEl,
      moreCount > 0 ? h('div.nav-rec-zone-foot', [
        h('button.nav-load-more', {
          type: 'button', text: '继续展开 ' + Math.min(WB_PAGE_STEP, moreCount) + ' 道（余 ' + moreCount + ' 道）',
          onclick: function () { wbPreviewLimit += WB_PAGE_STEP; App.rerender(); }
        })
      ]) : null
    ]);
  }

  function renderRecordsCalendar(act182) {
    var days = (act182 && act182.days) || [];
    var todayKey = days.length ? days[days.length - 1].date : todayIso();
    if (!selectedCalDate) selectedCalDate = todayKey;
    var mondayFirst = !!(Store.get() && Store.get().settings && Store.get().settings.weekStartsMonday);
    var wdayLabels = mondayFirst ? WEEKDAY_MON : WEEKDAY_SUN;
    var todayRow = todayKey ? utcWeekday(todayKey, mondayFirst) : 6;
    var cellsData = days.slice(-(25 * 7 + (todayRow + 1))).slice();
    var dayByDate = {};
    days.forEach(function (d) { dayByDate[d.date] = d; });
    while (cellsData.length < 26 * 7) cellsData.push(null);

    var monthHeaders = [h('span')], prevMonth = '';
    for (var col = 0; col < 26; col++) {
      var colFirst = null;
      for (var r = 0; r < 7; r++) {
        if (cellsData[col * 7 + r]) { colFirst = cellsData[col * 7 + r]; break; }
      }
      var ym = colFirst ? colFirst.date.slice(0, 7) : '';
      var showLabel = ym && ym !== prevMonth && (col > 0 || Number(colFirst.date.slice(8, 10)) <= 14);
      monthHeaders.push(showLabel ? h('span.nav-cal-month', { text: Number(ym.slice(5, 7)) + '月' }) : h('span'));
      if (ym) prevMonth = ym;
    }

    var detailTextEl = h('span');
    function updateCalDetail(dateStr) {
      if (!dateStr) return;
      var cnt = dayByDate[dateStr] ? dayByDate[dateStr].count : 0;
      detailTextEl.textContent = dateStr + (dateStr === todayKey ? '（今天）' : '') + ' · ' + (cnt ? cnt + ' 次学习与作答活动' : '暂无学习记录');
    }
    updateCalDetail(selectedCalDate);

    var gridChildren = wdayLabels.map(function (lbl) { return h('span.nav-cal-wday', { text: lbl }); });
    var cellButtons = [];
    cellsData.forEach(function (d) {
      if (!d) { gridChildren.push(h('span.nav-cal-cell.is-empty', { 'aria-hidden': 'true' })); return; }
      var cls = 'button.nav-cal-cell' + (d.date === todayKey ? '.is-today' : '') + (d.date === selectedCalDate ? '.is-selected' : '');
      var cellBtn = h(cls, {
        type: 'button', 'data-level': String(d.level || 0),
        'aria-label': d.date + ' ' + d.count + ' 次学习活动', title: d.date + ' · ' + d.count + ' 次学习活动',
        onmouseenter: function () { updateCalDetail(d.date); },
        onclick: function () {
          selectedCalDate = d.date;
          cellButtons.forEach(function (pair) { pair.el.classList.toggle('is-selected', pair.date === selectedCalDate); });
          updateCalDetail(d.date);
        }
      });
      cellButtons.push({ date: d.date, el: cellBtn });
      gridChildren.push(cellBtn);
    });

    return h('section.nav-card.nav-calendar-card', [
      h('div.nav-cal-head', [
        h('h3.nav-card-title', { text: '近 26 周学习日历' }),
        h('div.nav-cal-legend', ['少', h('span.nav-cal-legend-box.lv-0'), h('span.nav-cal-legend-box.lv-1'), h('span.nav-cal-legend-box.lv-2'), h('span.nav-cal-legend-box.lv-3'), h('span.nav-cal-legend-box.lv-4'), '多'])
      ]),
      h('div.nav-cal-body', [
        h('div.nav-cal-matrix-wrap', [h('div.nav-cal-months', monthHeaders), h('div.nav-cal-grid', gridChildren)]),
        h('div.nav-cal-stats', [
          h('div', [h('div.nav-cal-stat-lbl', { text: '累计活跃' }), h('div.nav-cal-stat-val', { text: act182.totalActiveDays + ' 天' })]),
          h('div', [h('div.nav-cal-stat-lbl', { text: '最长连续' }), h('div.nav-cal-stat-val', { text: act182.longestStreak + ' 天' })]),
          h('div', [h('div.nav-cal-stat-lbl', { text: '本月活跃' }), h('div.nav-cal-stat-val', { text: act182.monthActiveDays + ' 天' })])
        ])
      ]),
      h('div.nav-cal-detail', [detailTextEl, h('span', { text: '悬停或点击格子查看当天详情' })])
    ]);
  }

  function renderRecordsArchiveEntries() {
    var dueLen = dueCourses().length;
    var remLen = (global.Remediation && Remediation.due) ? Remediation.due().length : 0;
    var wb = global.Wrongbook ? Wrongbook.counts() : { total: 0, auto: 0, remediation: 0, manual: 0 };

    function pRow(opts) {
      return h('button.nav-pending-row', { type: 'button', onclick: opts.onclick }, [
        h('span.nav-pending-icon.' + opts.cls, { text: opts.icon, 'aria-hidden': 'true' }),
        h('span.nav-pending-body', [
          h('span.nav-pending-title', { style: { display: 'block' }, text: opts.title }),
          h('span.nav-pending-sub', { style: { display: 'block' }, text: opts.sub })
        ]),
        h('span.nav-pending-count.' + opts.cls, { text: String(opts.count) }),
        h('span.nav-pending-arrow', { text: '›', 'aria-hidden': 'true' })
      ]);
    }

    var rows = [
      pRow({ cls: 'is-info', icon: '↻', title: '到期课程复习', sub: dueLen ? '查看全部到期与未来 7 天预告' : '当前无到期课程', count: dueLen, onclick: function () { App.go('reviewQueue'); } }),
      pRow({ cls: 'is-warn', icon: '!', title: '错题与疑惑补习', sub: remLen ? '待换题复测或补习' : '今日补习已清零', count: remLen, onclick: function () { App.go('remediation'); } }),
      pRow({ cls: 'is-bad', icon: '✕', title: '统一错题本', sub: '自动 ' + wb.auto + ' · 补习 ' + wb.remediation + ' · 手动 ' + wb.manual, count: wb.total, onclick: function () { App.go('wrong'); } })
    ];

    if (global.StudySupport && StudySupport.allDoubts) {
      var dLen = StudySupport.allDoubts().length;
      rows.push(pRow({ cls: 'is-accent', icon: '?', title: '我的疑惑', sub: dLen ? '点击进入梳理并解决' : '暂无未解决疑惑', count: dLen, onclick: function () { App.go('studyDoubts'); } }));
    } else {
      rows.push(pRow({ cls: 'is-accent', icon: '▤', title: '外部试卷补录', sub: '录入校内或模考客观结果', count: (global.Papers && Papers.attempts) ? Papers.attempts().length : 0, onclick: function () { App.go('tests'); } }));
    }

    if (global.WordLookup && typeof WordLookup.getNotebook === 'function') {
      var nbLen = WordLookup.getNotebook().length;
      var nbRow = pRow({
        cls: 'is-info', icon: 'Aa', title: '练习生词本',
        sub: nbLen ? '英语练习中随手收集的生词，支持检索与复制导出' : '在英语练习中单击生词可一键收进这里',
        count: nbLen, onclick: function () { WordLookup.openNotebook(); }
      });
      var nbCountEl = nbRow.querySelector && nbRow.querySelector('.nav-pending-count');
      if (nbCountEl && nbCountEl.setAttribute) nbCountEl.setAttribute('data-wl-nb-count', '1');
      rows.push(nbRow);
    }

    return h('section.nav-card.nav-pending-card', [
      h('div.nav-card-head', [
        h('h3.nav-card-title', { text: '队列与档案入口' }),
        h('button.nav-pending-head-link', { type: 'button', text: '复习记录 ›', onclick: function () { App.go('review'); } })
      ]),
      h('div.nav-pending-list', rows)
    ]);
  }

  function renderSubjectsProgressTable(activeSid, statsMap) {
    var order = subjectOrder();
    var rows = order.map(function (sid) {
      var st = statsMap[sid], isAct = sid === activeSid, accOk = st.acc !== null && st.acc >= 70;
      var recordBtn = btn('查看' + name(sid) + '记录', function () {
        recordSubject = sid; recordPageLimit = 10; expandedCheckId = ''; Subjects.select(sid); App.rerender();
      });
      recordBtn.classList.add('nav-sp-record-btn');
      var pathBtn = btn('学习路径', function () {
        library.subject = sid; library.module = ''; library.q = ''; library.chapterId = ''; library.page = 1;
        Subjects.select(sid); App.go('courses');
      });
      pathBtn.classList.add('nav-path-link');

      return withSubjColor(h('article.subject-progress' + (isAct ? '.is-active' : ''), { 'data-subject': sid }, [
        h('div.nav-sp-subj', [h('span.nav-subj-bar', { 'aria-hidden': 'true' }), h('h3', { text: name(sid) })]),
        h('div.nav-sp-prog', [progressBar(st.pct, 'lg', st.total > 0 && st.done === st.total), h('span.nav-sp-count', { text: st.done + '/' + st.total })]),
        h('div.nav-sp-ongoing' + (st.ongoing === 0 ? '.is-zero' : ''), { text: st.ongoing + ' 课' }),
        h('div.nav-sp-due' + (st.due === 0 ? '.is-zero' : ''), { text: st.due + ' 课' }),
        h('div.nav-sp-acc', [
          h('span.nav-sp-acc-pct' + (accOk ? '.is-ok' : ''), { text: st.acc !== null ? st.acc + '%' : '—' }),
          h('span.nav-sp-acc-n', { text: st.samples ? '(' + st.samples + ')' : '' }),
          h('span.nav-acc-bar', [h('i' + (accOk ? '.is-ok' : ''), { style: { width: (st.acc || 0) + '%' } })])
        ]),
        h('div.nav-sp-star', [h('span.nav-star-ico', { text: '★', 'aria-hidden': 'true' }), h('span', { text: String(st.starLit) }), h('span.nav-sp-star-total', { text: '/' + st.starActive })]),
        h('div.nav-sp-actions', [recordBtn, pathBtn])
      ]), sid);
    });

    return h('section.nav-card.nav-subjects-table-card', [
      h('div.nav-card-head', [
        h('h3.nav-card-title', { text: (order.length > 5 ? '各科' : '五科') + '学习进度' }),
        h('span.nav-card-sub', { text: '点击“查看某科记录”可切换下方明细' })
      ]),
      h('div.nav-subj-table-head', [
        h('span', { text: '学科' }), h('span', { text: '一轮进度' }), h('span', { text: '在学' }),
        h('span', { text: '到期' }), h('span', { text: '首答正确率' }), h('span', { text: '星图' }),
        h('span', { style: { textAlign: 'right' }, text: '操作' })
      ]),
      h('div.subject-overview', rows),
      h('p.nav-table-footnote', { text: '说明：首答正确率只统计首次未提示独立客观作答；自评、查看解析后的作答及语文轨 2 训练不计入。' })
    ]);
  }

  function renderRecordsDetail(sid, statsMap) {
    var st = statsMap[sid], allRows = collectSubjectRecordRows(sid);
    var subjPapers = (global.Papers && Papers.attempts) ? Papers.attempts().filter(function (a) { return a.subject === sid; }) : [];
    var cntOngoing = 0, cntDue = 0, cntDone = 0;
    allRows.forEach(function (r) { if (r.status === 'due') cntDue += 1; else if (r.status === 'done') cntDone += 1; else cntOngoing += 1; });

    var filtered = allRows.filter(function (r) { return recordFilter === 'all' || r.status === recordFilter; });
    filtered.sort(function (a, b) {
      if (recordSort === 'due') {
        var da = a.dueDate || '9999-99-99', db = b.dueDate || '9999-99-99';
        if (da !== db) return da.localeCompare(db);
      } else if (recordSort === 'round' && b.round !== a.round) return b.round - a.round;
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    });
    var visible = filtered.slice(0, recordPageLimit);

    var subjTabs = h('div.nav-detail-subj-tabs', subjectOrder().map(function (tabSid) {
      var act = tabSid === sid;
      return withSubjColor(h('button.nav-detail-subj-btn' + (act ? '.is-active' : ''), {
        type: 'button', 'data-subject': tabSid, text: name(tabSid),
        onclick: function () { recordSubject = tabSid; recordPageLimit = 10; expandedCheckId = ''; Subjects.select(tabSid); App.rerender(); }
      }), tabSid);
    }));

    var filterPills = h('div.nav-filter-pills', [
      { k: 'all', text: '全部 (' + allRows.length + ')' }, { k: 'ongoing', text: '学习中 (' + cntOngoing + ')' },
      { k: 'due', text: '到期复习 (' + cntDue + ')' }, { k: 'done', text: '已完成 (' + cntDone + ')' }
    ].map(function (fp) {
      var act = recordFilter === fp.k;
      return h('button.nav-chip' + (act ? '.is-active' : ''), {
        type: 'button', 'aria-pressed': act ? 'true' : 'false', text: fp.text,
        onclick: function () { recordFilter = fp.k; recordPageLimit = 10; App.rerender(); }
      });
    }));

    var sortSelect = h('select.nav-sort-select', {
      'aria-label': '排序方式',
      onchange: function () { recordSort = this.value; App.rerender(); }
    }, [
      h('option', { value: 'recent', text: '按最近学习' }),
      h('option', { value: 'due', text: '按复习日期' }),
      h('option', { value: 'round', text: '按轮次高优先' })
    ]);
    sortSelect.value = recordSort;

    var tbodyChildren = [];
    visible.forEach(function (row) {
      var titleParts = [h('span.nav-rec-title' + (!row.completedAt ? '.is-ongoing' : ''), { text: row.title })];
      if (sid === 'physics' && global.StudyUI && StudyUI.checkCard) {
        var isExp = expandedCheckId === row.id;
        titleParts.push(h('button.nav-check-tag', {
          type: 'button', 'aria-expanded': isExp ? 'true' : 'false',
          text: row.checkCount ? '独立检测 ✓ (' + row.checkCount + ')' : '独立检测',
          onclick: function () { expandedCheckId = (expandedCheckId === row.id ? '' : row.id); App.rerender(); }
        }));
      }
      var dotCount = Math.min(Math.max(row.totalQ, 0), 6), dots = [];
      for (var i = 0; i < dotCount; i++) dots.push(h('span.nav-q-dot' + (i < row.markedQ ? '.is-marked' : '')));
      dots.push(h('span.nav-q-count', { text: row.markedQ + ' / ' + row.totalQ + '题' }));
      var rowBtn = btn('查看来源课', row.openFn);
      rowBtn.classList.add('nav-rec-btn');

      tbodyChildren.push(h('tr.nav-rec-row', [
        h('td', [h('div.nav-rec-title-wrap', titleParts), h('div.nav-rec-meta', { text: (row.conceptLabel || '学习记录') + (row.reflection ? ' · ' + row.reflection : '') })]),
        h('td', { text: (row.completedAt ? '已完成' : '学习中') + ' · 第' + row.round + '轮' }),
        h('td', [h('div.nav-q-dots', dots)]),
        h('td', [h('span.nav-rec-due' + (row.isDue ? '.is-soon' : ''), { text: row.dueDate ? (row.isDue ? row.dueDate + ' (到期)' : row.dueDate) : '—' })]),
        h('td', { style: { textAlign: 'right' } }, [rowBtn])
      ]));
      if (sid === 'physics' && expandedCheckId === row.id && global.StudyUI && StudyUI.checkCard) {
        tbodyChildren.push(h('tr.nav-rec-drawer-row', [h('td', { colspan: 5 }, [h('div.nav-check-drawer', [StudyUI.checkCard(row.id)])])]));
      }
    });

    var tableOrEmpty = visible.length ? h('div.nav-rec-table-wrap', [
      h('table.nav-rec-table', [
        h('thead', [h('tr', [h('th', { text: '课程与自评' }), h('th', { text: '状态与轮次' }), h('th', { text: '原题标记' }), h('th', { text: '复习日期' }), h('th', { style: { textAlign: 'right' }, text: '操作' })])]),
        h('tbody', tbodyChildren)
      ])
    ]) : UI.empty('↗', allRows.length ? '当前筛选下没有课程记录' : '从第一课开始积累记录',
      allRows.length ? '可以点击“全部”筛选或切换上方学科。' : '在“今天”页进入推荐课程。');

    var moreCount = filtered.length - visible.length;
    var legacyEl = (sid === 'english' && oldRecords && oldRecords.render) ? h('details.nav-legacy-details', [
      h('summary.nav-legacy-summary', { text: '历史英语词汇、作答证据与旧任务详情' }),
      h('div.nav-legacy-records', [oldRecords.render()])
    ]) : null;

    var summaryText = '已开始 ' + allRows.length + ' 课 · 已学过 ' + st.done + ' 课 · 到期复习 ' + st.due + ' 课 · ' +
      (sid === 'physics' ? '自评、可选笔记与旧答案均保留；独立检测另行记录。'
        : sid === 'english' ? '课程自评与作答分项保存；下方保留历史词汇与旧作答证据。'
          : '学习进度和各轮次笔记保留；开放题自评不计入客观正确率。');

    return h('section.nav-card.nav-detail-card', [
      h('div.nav-detail-head', [h('h3.nav-card-title', { text: name(sid) + '详细记录' }), subjTabs]),
      h('p.nav-detail-summary', { text: summaryText }),
      h('div.nav-detail-toolbar', [filterPills, sortSelect]),
      tableOrEmpty,
      h('div.nav-detail-foot', [
        moreCount > 0 ? h('button.nav-load-more', { type: 'button', text: '显示更早的 ' + Math.min(10, moreCount) + ' 条（余 ' + moreCount + ' 条）', onclick: function () { recordPageLimit += 10; App.rerender(); } }) : null,
        h('button.nav-paper-link', { type: 'button', text: subjPapers.length + ' 次' + name(sid) + '试卷练习与补录 ›', onclick: function () { App.go('papers'); } })
      ]),
      legacyEl
    ]);
  }

  function renderZoneHistory(sid, m, act182, statsMap) {
    return h('section#recordsZoneHistory.nav-rec-zone-group', { 'data-records-zone': 'history' }, [
      h('div.nav-rec-zone-divider-head', [
        h('div.nav-rec-zone-title-wrap', [
          h('span.nav-rec-zone-num.is-accent', { text: '区域三' }),
          h('div', [
            h('h2.nav-rec-zone-title', { text: '历史记录' }),
            h('p.nav-rec-zone-sub', { text: '保留完整历史错题本、作答趋势日历、掌握度星图与各科课程明细。' })
          ])
        ]),
        h('div.nav-rec-zone-links', [
          h('button.nav-link-pill', { type: 'button', text: '完整错题本 ›', onclick: function () { App.go('wrong'); } }),
          h('button.nav-link-pill', { type: 'button', text: '掌握度星图 ›', onclick: function () { openStarMap(sid); } })
        ])
      ]),
      renderRecordsKpis(m, act182, statsMap),
      renderHistoryWrongbookCard(),
      h('div.nav-records-mid', [renderRecordsCalendar(act182), renderRecordsArchiveEntries()]),
      renderSubjectsProgressTable(sid, statsMap),
      renderRecordsDetail(sid, statsMap)
    ]);
  }

  /* ==========================================================================
     页面 3：学习记录主入口（Pages.records）
     ========================================================================== */
  Pages.records = {
    title: '学习记录',
    sub: function () {
      if (recordSubject && recordSubject !== Subjects.active()) recordSubject = Subjects.active();
      var sid = recordSubject || Subjects.active() || 'english';
      if (!Subjects.registry[sid]) sid = 'english';
      return name(sid) + ' · 下一次验证 · 近期考试失分 · 历史记录';
    },
    render: function () {
      if (recordSubject && recordSubject !== Subjects.active()) recordSubject = Subjects.active();
      var sid = recordSubject || Subjects.active() || 'english';
      if (!Subjects.registry[sid]) sid = 'english';

      var verifyItems = collectNextVerifications();
      var examData = collectRecentExamLosses();
      var wbTotal = (global.Wrongbook && Wrongbook.counts) ? Wrongbook.counts().total : 0;
      var m = StudyFlow.metrics();
      var act182 = StudyFlow.activityDays ? StudyFlow.activityDays(182) : { days: [], totalActiveDays: 0, longestStreak: 0, monthActiveDays: 0 };
      var statsMap = subjectStatsMap();

      var zoneNav = h('nav.nav-rec-zone-nav', { 'aria-label': '学习记录三区导航' }, [
        h('button.nav-rec-zone-pill.is-info', { type: 'button', onclick: function () { scrollToZone('recordsZoneVerify'); } }, [
          h('span.nav-rec-zone-pill-idx', { text: '01' }), h('span', { text: '下一次要验证什么' }), h('span.nav-rec-zone-pill-cnt', { text: String(verifyItems.length) })
        ]),
        h('button.nav-rec-zone-pill.is-warn', { type: 'button', onclick: function () { scrollToZone('recordsZoneExam'); } }, [
          h('span.nav-rec-zone-pill-idx', { text: '02' }), h('span', { text: '最近考试失分' }), h('span.nav-rec-zone-pill-cnt', { text: String((examData.losses || []).length) })
        ]),
        h('button.nav-rec-zone-pill.is-accent', { type: 'button', onclick: function () { scrollToZone('recordsZoneHistory'); } }, [
          h('span.nav-rec-zone-pill-idx', { text: '03' }), h('span', { text: '历史记录' }), h('span.nav-rec-zone-pill-cnt', { text: wbTotal + ' 错题' })
        ])
      ]);

      var bottomBar = h('div.nav-other-links', [
        h('span.nav-other-label', { text: '其他记录与设置：' }),
        h('button.nav-link-pill', { type: 'button', text: '能力历史 ›', onclick: function () { App.go('progress'); } }),
        h('button.nav-link-pill', { type: 'button', text: '外部试卷补录 ›', onclick: function () { App.go('tests'); } }),
        h('button.nav-link-pill', { type: 'button', text: '设置与数据备份 ›', onclick: function () { App.go('settings'); } })
      ]);

      return h('div.library-page.nav-page-records', [
        zoneNav,
        renderZoneVerify(verifyItems),
        renderZoneExamLosses(examData, sid),
        renderZoneHistory(sid, m, act182, statsMap),
        bottomBar
      ]);
    }
  };

})(window);
