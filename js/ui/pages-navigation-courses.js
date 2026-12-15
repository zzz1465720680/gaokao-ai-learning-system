/* ==========================================================================
   pages-navigation-courses.js — 课程库主页面模块（TD-04 垂直拆分）
   职责：Pages.courses 渲染、章节目录/搜索/状态筛选/继续学习横幅。
   依赖 pages-navigation.js 导出的 NavigationUI._shared。零外部依赖，严格 ES5 IIFE。
   ========================================================================== */
(function (global) {
  'use strict';

  var Pages = global.Pages = global.Pages || {};
  var shared = (global.NavigationUI && global.NavigationUI._shared) || {};
  var h = UI.h;
  var doc = global.document;
  var U = shared.U || global.LearningUI || {};
  var btn = shared.btn || U.btn;
  var p = shared.p || U.p;
  var clamp = shared.clamp;
  var courseItems = shared.courseItems;
  var deepBadge = shared.deepBadge;
  var isResumeCompleted = shared.isResumeCompleted;
  var library = shared.library;
  var markMatch = shared.markMatch;
  var name = shared.name;
  var progressBar = shared.progressBar;
  var resume = shared.resume;
  var resumeCandidate = shared.resumeCandidate;
  var resumeTarget = shared.resumeTarget;
  var safeChapters = shared.safeChapters;
  var statusIcon = shared.statusIcon;
  var subjPill = shared.subjPill;
  var subjectOrder = shared.subjectOrder;
  var subjectOrderIds = shared.subjectOrderIds;
  var unifiedV3 = shared.unifiedV3;
  var v4Mark = shared.v4Mark;
  var withSubjColor = shared.withSubjColor;

  /* ==========================================================================
     页面 2：课程库（Pages.courses）
     ========================================================================== */
  function statusTextOf(prog) {
    if (prog === 'done') return '已完成';
    if (prog === 'weak') return '需巩固';
    if (prog === 'started') return '学习中';
    return '未开始';
  }

  function actionTextOf(prog) {
    if (prog === 'done') return '回看课程';
    if (prog === 'started' || prog === 'weak') return '继续学习';
    return '开始学习';
  }

  function createCourseRenderCache(order) {
    var itemsBySubj = {};
    var progressById = {};
    var v3ById = {};
    var chaptersBySubj = {};
    var chapterStatsByKey = {};
    var moduleNameByKey = {};
    var masteryBySubj = {};
    var learnedBySubj = {};
    var topicPreviewByKey = {};
    var dueByKey = null;
    var remedyByKey = null;
    var flatIndex = null;

    function getItems(sid) {
      if (!Object.prototype.hasOwnProperty.call(itemsBySubj, sid)) {
        itemsBySubj[sid] = courseItems(sid);
      }
      return itemsBySubj[sid];
    }
    function getProgress(sid, id) {
      var key = sid + ':' + id;
      if (!Object.prototype.hasOwnProperty.call(progressById, key)) {
        progressById[key] = Subjects.progress(sid, id, 'lessons');
      }
      return progressById[key];
    }
    function getV3(sid, id) {
      var key = sid + ':' + id;
      if (!Object.prototype.hasOwnProperty.call(v3ById, key)) {
        v3ById[key] = !!unifiedV3(sid, id);
      }
      return v3ById[key];
    }
    function getModuleName(sid, modId) {
      var key = sid + ':' + String(modId || '');
      if (!Object.prototype.hasOwnProperty.call(moduleNameByKey, key)) {
        moduleNameByKey[key] = Subjects.moduleName(sid, modId) || '';
      }
      return moduleNameByKey[key];
    }
    function getChapters(sid) {
      if (!Object.prototype.hasOwnProperty.call(chaptersBySubj, sid)) {
        chaptersBySubj[sid] = filterChapters(sid, safeChapters(sid), getItems(sid));
      }
      return chaptersBySubj[sid];
    }
    function getMasteryMap(sid) {
      if (!Object.prototype.hasOwnProperty.call(masteryBySubj, sid)) {
        masteryBySubj[sid] = (global.Mastery && typeof Mastery.subjectMap === 'function') ? Mastery.subjectMap(sid) : {};
      }
      return masteryBySubj[sid];
    }
    function getLearnedSet(sid) {
      if (!Object.prototype.hasOwnProperty.call(learnedBySubj, sid)) {
        learnedBySubj[sid] = (global.Subjects && typeof Subjects.learnedKnowledgeSet === 'function')
          ? Subjects.learnedKnowledgeSet(sid)
          : {};
      }
      return learnedBySubj[sid];
    }
    function getDueMap() {
      if (!dueByKey) {
        dueByKey = {};
        var list = (typeof shared.dueCourses === 'function') ? shared.dueCourses() : [];
        for (var di = 0; di < list.length; di++) {
          var row = list[di];
          if (row && row.subject && row.id) dueByKey[row.subject + ':' + row.id] = row;
        }
      }
      return dueByKey;
    }
    function getRemedyMap() {
      if (!remedyByKey) {
        remedyByKey = {};
        var rList = (global.Remediation && typeof Remediation.due === 'function') ? Remediation.due() : [];
        for (var ri = 0; ri < rList.length; ri++) {
          var r = rList[ri];
          if (r && r.subject && r.knowledge_id) remedyByKey[r.subject + ':' + r.knowledge_id] = true;
        }
      }
      return remedyByKey;
    }
    function getLearnedTopicPreview(sid, chId) {
      var key = sid + ':' + String(chId || '');
      if (!Object.prototype.hasOwnProperty.call(topicPreviewByKey, key)) {
        topicPreviewByKey[key] = (global.TopicTest && typeof TopicTest.assemble === 'function')
          ? TopicTest.assemble(sid, chId, { mode: 'topic', onlyLearned: true })
          : null;
      }
      return topicPreviewByKey[key];
    }
    function getChapterStats(sid, ch) {
      var key = sid + ':' + String(ch.id);
      if (Object.prototype.hasOwnProperty.call(chapterStatsByKey, key)) {
        return chapterStatsByKey[key];
      }
      var total = 0, done = 0, deep = 0;
      var sectionStats = ch.sections.map(function (sec) {
        var sDone = 0;
        var sTotal = sec.items.length;
        for (var ii = 0; ii < sTotal; ii++) {
          var item = sec.items[ii];
          if (getProgress(sid, item.id) === 'done') sDone += 1;
          if (getV3(sid, item.id)) deep += 1;
        }
        total += sTotal;
        done += sDone;
        return { done: sDone, total: sTotal };
      });
      var stats = { total: total, done: done, deep: deep, sections: sectionStats };
      chapterStatsByKey[key] = stats;
      return stats;
    }
    function getSearchIndex() {
      if (flatIndex) return flatIndex;
      flatIndex = [];
      var list = Array.isArray(order) && order.length ? order : subjectOrder();
      for (var oi = 0; oi < list.length; oi++) {
        var subSid = list[oi];
        var subjLabel = name(subSid);
        var items = getItems(subSid);
        for (var ii = 0; ii < items.length; ii++) {
          var item = items[ii];
          var hay = [
            item.title || '',
            item.description || '',
            item.id || '',
            item.topic || '',
            getModuleName(subSid, item.module),
            subjLabel
          ].join(' ').toLowerCase();
          flatIndex.push({
            subject: subSid,
            item: item,
            hay: hay,
            progress: getProgress(subSid, item.id),
            isV3: getV3(subSid, item.id)
          });
        }
        var planned = (global.Subjects && Subjects.plannedLessons) ? Subjects.plannedLessons(subSid) : [];
        for (var pi = 0; pi < planned.length; pi++) {
          var pItem = toPlannedCatalogItem(subSid, planned[pi]);
          var pHay = [
            pItem.title || '',
            pItem.description || '',
            pItem.id || '',
            pItem.topic || '',
            getModuleName(subSid, pItem.module),
            subjLabel
          ].join(' ').toLowerCase();
          flatIndex.push({
            subject: subSid,
            item: pItem,
            hay: pHay,
            progress: 'new',
            isV3: false
          });
        }
      }
      return flatIndex;
    }

    return {
      order: order,
      getItems: getItems,
      getProgress: getProgress,
      getV3: getV3,
      getModuleName: getModuleName,
      getChapters: getChapters,
      getMasteryMap: getMasteryMap,
      getLearnedSet: getLearnedSet,
      getDueMap: getDueMap,
      getRemedyMap: getRemedyMap,
      getLearnedTopicPreview: getLearnedTopicPreview,
      getChapterStats: getChapterStats,
      getSearchIndex: getSearchIndex
    };
  }

  function lessonContextFor(sid, id) {
    var s = global.Store && typeof Store.get === 'function' ? Store.get() : null;
    if (!s || !sid || !id) return null;
    if (sid === 'english') {
      return (s.contentLearning && s.contentLearning.contexts && s.contentLearning.contexts['K:' + id]) || null;
    }
    var sub = s.subjectLearning && s.subjectLearning[sid];
    return (sub && sub.contexts && sub.contexts[id]) || null;
  }

  function lessonRoundDiag(sid, id) {
    var ctx = lessonContextFor(sid, id);
    if (!ctx) return null;
    var targetCtx = ctx;
    if (!ctx.completedAt && Array.isArray(ctx.history) && ctx.history.length) {
      for (var i = ctx.history.length - 1; i >= 0; i--) {
        if (ctx.history[i] && ctx.history[i].completedAt) {
          targetCtx = ctx.history[i];
          break;
        }
      }
    }
    if (global.StudyFlow && typeof StudyFlow.roundMistakeInfo === 'function') {
      return StudyFlow.roundMistakeInfo(targetCtx, sid, id);
    }
    return null;
  }

  function startLearnedTopicMixedTest(sid, chapterId) {
    var s = global.Store && typeof Store.get === 'function' ? Store.get() : null;
    if (s) {
      if (!s.ui || typeof s.ui !== 'object') s.ui = {};
      if (!s.ui.topicTest || typeof s.ui.topicTest !== 'object') {
        s.ui.topicTest = { subject: '', chapterId: '', kid: '', mode: 'topic', onlyLearned: true, runId: '' };
      }
      s.ui.topicTest.subject = sid;
      s.ui.topicTest.chapterId = chapterId;
      s.ui.topicTest.mode = 'topic';
      s.ui.topicTest.kid = '';
      s.ui.topicTest.onlyLearned = true;
      s.ui.topicTest.runId = '';
    }
    if (global.TopicTest && typeof TopicTest.start === 'function') {
      var res = TopicTest.start(sid, chapterId, { mode: 'topic', onlyLearned: true });
      if (res && res.ok && res.run) {
        if (s && s.ui && s.ui.topicTest) s.ui.topicTest.runId = res.run.id;
        if (global.Subjects && typeof Subjects.select === 'function') Subjects.select(sid);
        if (global.Store && typeof Store.save === 'function') Store.save();
        if (global.App && typeof App.go === 'function') App.go('topicTest');
        return res;
      }
      if (U && typeof U.notify === 'function' && res) U.notify(res);
    }
    if (global.TopicTestUI && typeof TopicTestUI.open === 'function') {
      TopicTestUI.open(sid, chapterId, 'topic');
    }
    return null;
  }

  function evaluateChapterAction(sid, ch, cache, rc) {
    if (!sid || !ch || !Array.isArray(ch.sections)) return null;
    var allLessons = [];
    for (var si = 0; si < ch.sections.length; si++) {
      var secItems = ch.sections[si].items || [];
      for (var ii = 0; ii < secItems.length; ii++) allLessons.push(secItems[ii]);
    }
    if (!allLessons.length) return null;

    var activeLessons = [];
    for (var ai = 0; ai < allLessons.length; ai++) {
      var it = allLessons[ai];
      var pState = cache ? cache.getProgress(sid, it.id) : Subjects.progress(sid, it.id, 'lessons');
      var skipInfo = (global.Subjects && Subjects.skippedInfo) ? Subjects.skippedInfo(sid, it.id) : null;
      if (skipInfo && pState === 'new') continue;
      activeLessons.push(it);
    }
    if (!activeLessons.length) activeLessons = allLessons;

    var learnedSet = cache ? cache.getLearnedSet(sid) : ((global.Subjects && Subjects.learnedKnowledgeSet) ? Subjects.learnedKnowledgeSet(sid) : {});
    var masteryMap = cache ? cache.getMasteryMap(sid) : ((global.Mastery && Mastery.subjectMap) ? Mastery.subjectMap(sid) : {});
    var dueMap = cache ? cache.getDueMap() : (function () {
      var m = {}, list = (typeof shared.dueCourses === 'function') ? shared.dueCourses() : [];
      for (var k = 0; k < list.length; k++) if (list[k] && list[k].subject && list[k].id) m[list[k].subject + ':' + list[k].id] = list[k];
      return m;
    })();
    var remedyMap = cache ? cache.getRemedyMap() : (function () {
      var m = {}, list = (global.Remediation && typeof Remediation.due === 'function') ? Remediation.due() : [];
      for (var k = 0; k < list.length; k++) if (list[k] && list[k].subject && list[k].knowledge_id) m[list[k].subject + ':' + list[k].knowledge_id] = true;
      return m;
    })();
    var rcTarget = (rc && typeof isResumeCompleted === 'function' && !isResumeCompleted(rc) && typeof resumeTarget === 'function') ? resumeTarget(rc) : null;

    var unsteady = [];
    var unlearnedList = [];
    var learnedCount = 0;
    var steadyLearnedCount = 0;

    for (var li = 0; li < activeLessons.length; li++) {
      var item = activeLessons[li];
      var prog = cache ? cache.getProgress(sid, item.id) : Subjects.progress(sid, item.id, 'lessons');
      var isLearned = !!(prog === 'done' || learnedSet[item.id]);
      var dueInfo = dueMap[sid + ':' + item.id] || null;
      var hasRemedy = !!remedyMap[sid + ':' + item.id];
      var m = masteryMap[item.id] || null;
      var diag = isLearned ? lessonRoundDiag(sid, item.id) : null;
      var lowMastery = !!(m && m.samples > 0 && m.accuracy < 75);
      var roundUnsteady = !!(diag && (diag.hasWrong || diag.circuitBroken || diag.hasHintOnly));
      var isItemUnsteady = !!(dueInfo || hasRemedy || prog === 'weak' || prog === 'started' || lowMastery || roundUnsteady);

      if (isLearned) {
        learnedCount += 1;
        if (!isItemUnsteady) steadyLearnedCount += 1;
      } else if (prog === 'new') {
        unlearnedList.push(item);
      }

      if (isItemUnsteady) {
        var rank = 4;
        if ((dueInfo && (dueInfo.consolidate || dueInfo.wrongCount > 0 || dueInfo.circuitBroken)) || hasRemedy) rank = 1;
        else if (dueInfo) rank = 2;
        else if (prog === 'weak' || lowMastery || roundUnsteady) rank = 3;
        unsteady.push({
          item: item,
          prog: prog,
          dueInfo: dueInfo,
          hasRemedy: hasRemedy,
          m: m,
          lowMastery: lowMastery,
          rank: rank,
          isResume: !!(rcTarget && rcTarget.subject === sid && rcTarget.id === item.id),
          idx: li
        });
      }
    }

    function makeRec(kind, lessonId, lessonTitle, cta, reason, unsteadyCount, onlyLearned, testCount, tagText) {
      return {
        kind: kind, subject: sid, chapterId: ch.id, lessonId: lessonId, lessonTitle: lessonTitle,
        cta: cta, reason: reason, unsteadyCount: unsteadyCount,
        learnedCount: learnedCount, activeCount: activeLessons.length,
        onlyLearned: !!onlyLearned, testCount: testCount || 0,
        tagText: tagText || ''
      };
    }

    if (unsteady.length) {
      unsteady.sort(function (a, b) {
        if (a.rank !== b.rank) return a.rank - b.rank;
        if (a.isResume !== b.isResume) return a.isResume ? -1 : 1;
        return a.idx - b.idx;
      });
      var top = unsteady[0];
      var topTitle = top.item.title || top.item.id;
      var topTag = '巩固本课';
      var topCta = '巩固本课：《' + topTitle + '》';
      var reason = '还有 ' + unsteady.length + ' 课未稳，先巩固本课';
      if (top.dueInfo && (top.dueInfo.consolidate || top.dueInfo.wrongCount > 0)) {
        reason = '还有 ' + unsteady.length + ' 课未稳，本课已到巩固复习日（含 ' + (top.dueInfo.wrongCount || 1) + ' 题待修），先巩固本课';
      } else if (top.hasRemedy) {
        reason = '还有 ' + unsteady.length + ' 课未稳，本课有待补习错题，先巩固本课';
      } else if (top.dueInfo) {
        reason = '还有 ' + unsteady.length + ' 课未稳，本课已到复习日，先巩固本课';
      } else if (top.lowMastery) {
        reason = '还有 ' + unsteady.length + ' 课未稳（本课独立正确率 ' + top.m.accuracy + '%），先巩固本课';
      } else if (top.prog === 'started') {
        topTag = '继续学习';
        topCta = '继续本课：《' + topTitle + '》';
        reason = '本课尚未学完，专题内还有 ' + unsteady.length + ' 课未稳，先继续本课';
      }
      return makeRec('continue_lesson', top.item.id, topTitle, topCta, reason, unsteady.length, false, 0, topTag);
    }

    var minLearnedForMixed = Math.min(2, activeLessons.length);
    if (steadyLearnedCount >= minLearnedForMixed && steadyLearnedCount >= 1) {
      var preview = cache
        ? cache.getLearnedTopicPreview(sid, ch.id)
        : ((global.TopicTest && typeof TopicTest.assemble === 'function')
          ? TopicTest.assemble(sid, ch.id, { mode: 'topic', onlyLearned: true })
          : null);
      var allQsLearned = !!(preview && preview.ok && Array.isArray(preview.questions) && preview.questions.length > 0 &&
        preview.questions.every(function (q) { return q && learnedSet[q.knowledge_id]; }));
      if (allQsLearned) {
        return makeRec(
          'learned_mixed_test', '', '', '进入已学混合测',
          '本专题已学 ' + learnedCount + ' 课基础较稳，适合混题验选法（仅含已学考点，共 ' + preview.questions.length + ' 题）',
          0, true, preview.questions.length, '仅限已学考点'
        );
      }
    }

    var nextItem = unlearnedList[0] || activeLessons[0];
    var nextTitle = nextItem ? (nextItem.title || nextItem.id) : '';
    var nextProg = nextItem ? (cache ? cache.getProgress(sid, nextItem.id) : Subjects.progress(sid, nextItem.id, 'lessons')) : 'new';
    var nextTag = nextProg === 'done' ? '回看巩固' : (nextProg === 'started' ? '继续学习' : '开始学习');
    var nextCta = nextTitle
      ? ((nextProg === 'done' ? '回看本课：《' : (nextProg === 'started' ? '继续本课：《' : '开始学习：《')) + nextTitle + '》')
      : '浏览本专题课程';
    var nextReason = learnedCount === 0
      ? ('本专题共 ' + activeLessons.length + ' 课尚未开始，先从第 1 课打好基础')
      : (unlearnedList.length > 0 && steadyLearnedCount < minLearnedForMixed)
        ? ('本专题已学 ' + learnedCount + ' 课，还有 ' + unlearnedList.length + ' 课待学，先推进新课后再开已学混合测')
        : (unlearnedList.length > 0)
          ? ('本专题已学 ' + learnedCount + ' 课，当前已学考点暂缺足够可自动判分的混测题，先推进下一课')
          : ('本专题已学 ' + learnedCount + ' 课基础较稳，当前暂缺足够可自动判分的混测题，可先回看本课或自选下方练习');
    return makeRec(
      'continue_lesson', nextItem ? nextItem.id : '', nextTitle,
      nextCta,
      nextReason, unlearnedList.length, false, 0, nextTag
    );
  }

  function getChapterRecommendation(sid, chapterId) {
    var targetSid = sid || library.subject || (global.Subjects && Subjects.active ? Subjects.active() : 'english');
    var chapters = filterChapters(targetSid, safeChapters(targetSid), courseItems(targetSid));
    if (!chapters || !chapters.length) return null;
    var ch = chapters[0];
    if (chapterId) {
      for (var i = 0; i < chapters.length; i++) {
        if (String(chapters[i].id) === String(chapterId)) { ch = chapters[i]; break; }
      }
    }
    var rc = typeof resumeCandidate === 'function' ? resumeCandidate() : null;
    return evaluateChapterAction(targetSid, ch, null, rc);
  }

  function matchesCourseFilters(sid, item, cache) {
    var prog = cache ? cache.getProgress(sid, item.id) : Subjects.progress(sid, item.id, 'lessons');
    if (library.status !== 'all' && prog !== library.status) return false;
    var isV3 = cache ? cache.getV3(sid, item.id) : unifiedV3(sid, item.id);
    if (library.deepOnly && !isV3) return false;
    return true;
  }

  function courseMatchesQuery(sid, item, qLower) {
    if (!qLower) return true;
    var hay = [
      item.title || '',
      item.description || '',
      item.id || '',
      item.topic || '',
      Subjects.moduleName(sid, item.module) || '',
      name(sid)
    ].join(' ').toLowerCase();
    return hay.indexOf(qLower) >= 0;
  }

  function toPlannedCatalogItem(sid, pl) {
    var kp = Array.isArray(pl.key_points) ? pl.key_points : [];
    return {
      id: pl.id,
      title: pl.title || pl.id,
      module: pl.module || '',
      topic: pl.topic || '',
      description: kp.length ? ('待补核心考点：' + kp.join('；')) : '新教材 / 新高考一轮待补占位节点',
      estimatedMinutes: pl.estimated_minutes || 35,
      insertAfter: pl.insert_after || '',
      keyPoints: kp,
      isPlannedPlaceholder: true
    };
  }

  function openPlannedPlaceholderModal(sid, item) {
    var anchorCard = item.insertAfter && global.Subjects && Subjects.card ? Subjects.card(sid, item.insertAfter) : null;
    var anchorTitle = (anchorCard && (anchorCard.nameCn || anchorCard.title)) || item.insertAfter || '对应模块前序课';
    var kpList = Array.isArray(item.keyPoints) && item.keyPoints.length
      ? h('ul.nav-planned-kp-list', item.keyPoints.map(function (pt) { return h('li', { text: pt }); }))
      : p('本节点已在一轮复习课表中占好排课顺位，后续将补充完整五段式讲义与必做练习。', 'hint');
    UI.modal('新教材 / 新高考待补占位课', h('div.nav-planned-modal', [
      h('div.nav-course-title-row', [
        subjPill(sid),
        h('span.nav-course-tag.is-planned', { text: '已排入一轮课表 · 待补正文' }),
        h('span.hint', { text: '课程锚点 ID：' + item.id })
      ]),
      h('h3.nav-planned-modal-title', { text: item.title }),
      p('排课衔接位置：紧接在《' + anchorTitle + '》之后学习 · 预计时长约 ' + (item.estimatedMinutes || 35) + ' 分钟', 'hint'),
      h('p.nav-planned-modal-sub', { text: '本课锁定涵盖的考纲细分知识点（防遗漏清单）：' }),
      kpList,
      p('说明：本节点目前仅作一轮复习排课顺位与考点清单占位，不会阻塞日常排程推进；待补充正式课程 JSON 后将原位自动激活。', 'hint')
    ]));
  }

  function courseRow(sid, item, opts) {
    opts = opts || {};
    if (item && item.isPlannedPlaceholder) {
      var plTitleChildren = [];
      if (opts.showSubject) plTitleChildren.push(subjPill(sid));
      plTitleChildren.push(h('h3', opts.query ? markMatch(item.title, opts.query) : { text: item.title }));
      plTitleChildren.push(h('span.nav-course-tag.is-planned', { text: '待补新课 · 已占位' }));
      return h('article.catalog-row.is-planned-placeholder', { 'data-course-id': sid + ':' + item.id }, [
        h('span.nav-status-icon.is-planned', { text: '+', title: '新教材/新高考待补占位课', 'aria-hidden': 'true' }),
        h('div.catalog-row-main', [
          h('div.nav-course-title-row', plTitleChildren),
          item.description ? h('p.catalog-description', opts.query ? markMatch(item.description, opts.query) : { text: item.description }) : null
        ]),
        item.estimatedMinutes ? h('span.nav-row-min', { text: '约 ' + item.estimatedMinutes + ' 分钟' }) : null,
        h('span.nav-course-status.is-planned', { text: '待补正文' }),
        btn('查看考点占位', function () { openPlannedPlaceholderModal(sid, item); }, false)
      ]);
    }

    var prog = opts.progress != null
      ? opts.progress
      : (opts.cache ? opts.cache.getProgress(sid, item.id) : Subjects.progress(sid, item.id, 'lessons'));
    var isResume = !!(opts.resumeId && opts.resumeId === item.id && opts.resumeSubject === sid);
    var skipInfo = (global.Subjects && Subjects.skippedInfo) ? Subjects.skippedInfo(sid, item.id) : null;
    var mergedList = (global.Subjects && Subjects.mergedInto) ? Subjects.mergedInto(sid, item.id) : [];
    var isAutoSkipped = !!(skipInfo && prog === 'new' && !isResume);
    var stateCls = prog === 'done' ? 'is-done' : isResume ? 'is-resume' : prog === 'weak' ? 'is-weak' : prog === 'started' ? 'is-started' : (isAutoSkipped ? 'is-subsumed' : '');
    var iconState = prog === 'done' ? 'done' : isResume ? 'current' : prog === 'weak' ? 'weak' : prog === 'started' ? 'started' : '';

    var titleChildren = [];
    if (opts.showSubject) titleChildren.push(subjPill(sid));
    titleChildren.push(h('h3', opts.query ? markMatch(item.title, opts.query) : { text: item.title }));
    var badge = deepBadge(sid, item.id);
    if (badge) titleChildren.push(badge);
    var v4 = v4Mark(sid, item.id);
    if (v4) titleChildren.push(v4);
    if (skipInfo) {
      var hostCard = global.Subjects && Subjects.card ? Subjects.card(sid, skipInfo.into) : null;
      var hostTitle = (hostCard && (hostCard.nameCn || hostCard.title)) || skipInfo.into;
      titleChildren.push(h('span.nav-course-tag.is-subsumed', {
        title: (skipInfo.preserved_points || '') + '（主课：' + hostTitle + '）',
        text: '精简并入主课'
      }));
    } else if (mergedList.length) {
      titleChildren.push(h('span.nav-course-tag.is-merged-host', {
        title: '已完整涵盖同源课考点：' + mergedList.map(function (m) { return m.title; }).join('、'),
        text: '含合并考点 ×' + mergedList.length
      }));
    }

    var descText = item.description || (item.topic ? '所属子专题：' + item.topic : '');
    var extraMetaNode = null;
    if (skipInfo) {
      var hCard = global.Subjects && Subjects.card ? Subjects.card(sid, skipInfo.into) : null;
      var hName = (hCard && (hCard.nameCn || hCard.title)) || skipInfo.into;
      extraMetaNode = h('p.nav-course-merge-note', {
        text: '一轮排程自动跳过（零遗漏归并至《' + hName + '》：' + (skipInfo.preserved_points || skipInfo.reason || '同源考点合流') + '）'
      });
    } else if (mergedList.length) {
      extraMetaNode = h('p.nav-course-merge-note.is-host', {
        text: '兼顾涵盖：' + mergedList.map(function (m) { return '《' + m.title + '》'; }).join('、') + ' 的全部细分要点'
      });
    }
    var mins = global.Subjects && typeof Subjects.estimatedMinutes === 'function'
      ? Subjects.estimatedMinutes(sid, item.id)
      : (sid !== 'english' && item.source && item.source.minutes ? item.source.minutes : null);
    var openBtn = btn(isAutoSkipped ? '自选查看' : actionTextOf(prog), function () { U.openCourse(sid, item.id); }, isResume);

    return h('article.catalog-row' + (stateCls ? '.' + stateCls : ''), { 'data-course-id': sid + ':' + item.id }, [
      statusIcon(iconState, opts.num),
      h('div.catalog-row-main', [
        h('div.nav-course-title-row', titleChildren),
        descText ? h('p.catalog-description', opts.query ? markMatch(descText, opts.query) : { text: descText }) : null,
        extraMetaNode
      ]),
      mins != null ? h('span.nav-row-min', { text: mins + ' 分钟' }) : null,
      h('span.nav-course-status', { text: isResume ? '上次学到这里' : (isAutoSkipped ? '已归并可略过' : statusTextOf(prog)) }),
      openBtn
    ]);
  }

  function filterChapters(sid, rawChapters, preItems) {
    if (!rawChapters || !rawChapters.length) return null;
    var byId = {};
    (preItems || courseItems(sid)).forEach(function (c) { byId[c.id] = c; });
    var out = [];
    rawChapters.forEach(function (ch) {
      var secs = [];
      (ch.sections || []).forEach(function (sec) {
        var items = [];
        (sec.lessonIds || []).forEach(function (id) {
          if (byId[id]) items.push(byId[id]);
        });
        var plannedItems = Array.isArray(sec.planned) ? sec.planned.map(function (pl) { return toPlannedCatalogItem(sid, pl); }) : [];
        if (items.length || plannedItems.length) secs.push({ title: sec.title, items: items, planned: plannedItems });
      });
      if (secs.length) out.push({ id: ch.id, title: ch.title, sections: secs });
    });
    return out.length ? out : null;
  }

  function findChapterForCourse(chapters, courseId) {
    if (!chapters || !courseId) return null;
    for (var i = 0; i < chapters.length; i++) {
      var ch = chapters[i];
      for (var j = 0; j < ch.sections.length; j++) {
        var sec = ch.sections[j];
        for (var k = 0; k < sec.items.length; k++) {
          if (sec.items[k].id === courseId) return { chapter: ch, sectionIdx: j };
        }
      }
    }
    return null;
  }

  function renderPaginatedSearchCard(itemsWithSubj, headerEl, query, rc, onEmptyReset, onRefresh, cache) {
    var refresh = typeof onRefresh === 'function' ? onRefresh : function () { App.rerender(); };
    var pageSize = 20;
    var total = itemsWithSubj.length;
    var pages = Math.max(1, Math.ceil(total / pageSize));
    var page = clamp(library.page, 1, pages);
    library.page = page;
    var slice = itemsWithSubj.slice((page - 1) * pageSize, page * pageSize);
    var rcTarget = (rc && !isResumeCompleted(rc)) ? resumeTarget(rc) : null;

    var listEl = slice.length
      ? h('div.catalog-list', slice.map(function (entry, idx) {
          return courseRow(entry.subject, entry.item, {
            showSubject: !!query,
            query: query,
            num: (page - 1) * pageSize + idx + 1,
            resumeId: rcTarget && rcTarget.id,
            resumeSubject: rcTarget && rcTarget.subject,
            progress: entry.progress,
            cache: cache
          });
        }))
      : UI.empty('⌕', '没有找到匹配课程', '试试缩短关键词、切换学科或点击“清空筛选”。', btn('清空筛选', onEmptyReset));

    var pager = pages > 1 ? h('div.pagination', [
      (function () {
        var prev = btn('上一页', function () {
          library.page = page - 1;
          refresh();
        });
        prev.disabled = page <= 1;
        return prev;
      })(),
      h('span.hint', { text: '第 ' + page + ' / ' + pages + ' 页 · 共 ' + total + ' 门' }),
      (function () {
        var next = btn('下一页', function () {
          library.page = page + 1;
          refresh();
        });
        next.disabled = page >= pages;
        return next;
      })()
    ]) : null;

    return h('div.nav-card.nav-search-card', [headerEl, listEl, pager]);
  }

  function renderCoursesResults(sid, rc, onRefresh, cache) {
    var refresh = typeof onRefresh === 'function' ? onRefresh : function () { App.rerender(); };
    var query = String(library.q || '').trim();
    var qLower = query.toLowerCase();

    function resetAllFilters() {
      library.q = '';
      library.module = '';
      library.status = 'all';
      library.deepOnly = false;
      library.subjectScopeAll = false;
      library.page = 1;
      refresh(true);
    }

    if (query) {
      var order = cache && cache.order ? cache.order : subjectOrder();
      var hits = [];
      if (cache) {
        var flatIndex = cache.getSearchIndex();
        for (var fi = 0; fi < flatIndex.length; fi++) {
          var row = flatIndex[fi];
          if (library.status !== 'all' && row.progress !== library.status) continue;
          if (library.deepOnly && !row.isV3) continue;
          if (row.hay.indexOf(qLower) >= 0) {
            hits.push({ subject: row.subject, item: row.item, progress: row.progress });
          }
        }
      } else {
        order.forEach(function (subSid) {
          courseItems(subSid).forEach(function (item) {
            if (!matchesCourseFilters(subSid, item)) return;
            if (courseMatchesQuery(subSid, item, qLower)) {
              hits.push({ subject: subSid, item: item });
            }
          });
        });
      }
      var qHeader = h('div.nav-results-meta', [
        h('span', { text: '跨' + (order.length > 5 ? '学科' : '五科') + '搜索 “' + query + '” · 共找到 ' + hits.length + ' 门课程' }),
        btn('返回专题浏览', function () {
          library.q = '';
          library.page = 1;
          refresh(true);
        })
      ]);
      return renderPaginatedSearchCard(hits, qHeader, query, rc, resetAllFilters, refresh, cache);
    }

    var allInSubj = cache ? cache.getItems(sid) : courseItems(sid);
    var chapters = cache ? cache.getChapters(sid) : filterChapters(sid, safeChapters(sid), allInSubj);

    if (library.module || library.subjectScopeAll || !chapters) {
      var list = allInSubj.filter(function (item) {
        if (library.module && item.module !== library.module) return false;
        return matchesCourseFilters(sid, item, cache);
      }).map(function (item) {
        return { subject: sid, item: item, progress: cache ? cache.getProgress(sid, item.id) : undefined };
      });

      var crumbParts = [];
      if (chapters) {
        crumbParts.push(btn('← 返回专题浏览', function () {
          library.module = '';
          library.subjectScopeAll = false;
          library.page = 1;
          refresh();
        }));
      }
      var titleLabel = library.module
        ? name(sid) + ' · ' + ((cache ? cache.getModuleName(sid, library.module) : Subjects.moduleName(sid, library.module)) || library.module)
        : name(sid) + ' · 全部符合条件课程';
      crumbParts.push(h('span', { text: titleLabel + ' · ' + list.length + ' 门' }));

      return renderPaginatedSearchCard(
        list,
        h('div.nav-results-meta', [h('div.catalog-breadcrumb', crumbParts)]),
        '',
        rc,
        resetAllFilters,
        refresh,
        cache
      );
    }

    /* 正常双栏一轮专题浏览态 */
    var ch = null;
    for (var i = 0; i < chapters.length; i++) {
      if (String(chapters[i].id) === String(library.chapterId)) {
        ch = chapters[i];
        break;
      }
    }
    if (!ch && rc && rc.subject === sid) {
      var found = findChapterForCourse(chapters, rc.id);
      if (found) ch = found.chapter;
    }
    if (!ch) ch = chapters[0];
    library.chapterId = ch.id;

    /* 左侧专题导航 + 旧模块筛选 + 专项材料链接 */
    var chNavItems = chapters.map(function (c) {
      var stats = cache ? cache.getChapterStats(sid, c) : null;
      var total = 0, done = 0;
      if (stats) {
        total = stats.total;
        done = stats.done;
      } else {
        c.sections.forEach(function (sec) {
          total += sec.items.length;
          sec.items.forEach(function (item) {
            if (Subjects.progress(sid, item.id, 'lessons') === 'done') done += 1;
          });
        });
      }
      var pct = total ? Math.round(done / total * 100) : 0;
      var isAct = String(c.id) === String(ch.id);
      var isDoneAll = total > 0 && done === total;
      return h('button.nav-ch-item' + (isAct ? '.is-active' : ''), {
        type: 'button',
        onclick: function () {
          var chBox = doc.querySelector('#courseResults .nav-ch-list');
          var prevChTop = chBox ? chBox.scrollTop : 0;
          library.chapterId = c.id;
          library.activeSectionIdx = 0;
          refresh();
          if (prevChTop) {
            var nextChBox = doc.querySelector('#courseResults .nav-ch-list');
            if (nextChBox) nextChBox.scrollTop = prevChTop;
          }
        }
      }, [
        h('div.nav-ch-row', [
          h('span.nav-ch-name', { text: c.title }),
          h('span.nav-ch-count' + (isDoneAll ? '.is-done' : ''), { text: done + '/' + total })
        ]),
        progressBar(pct, 'sm', isDoneAll)
      ]);
    });

    var modSelect = h('select.nav-sidebar-select', {
      'aria-label': '按原知识模块筛选',
      onchange: function () {
        library.module = this.value;
        library.page = 1;
        refresh();
      }
    }, [h('option', { value: '', text: '全部模块（专题浏览）' })].concat((Subjects.modules(sid) || []).map(function (m) {
      return h('option', { value: m.id, text: m.name || m.title || m.id });
    })));
    modSelect.value = library.module;

    var resourceLinks = [];
    if (sid === 'english') {
      resourceLinks.push(h('button.nav-link-pill', {
        type: 'button',
        text: '英语篇章材料 ›',
        onclick: function () { App.go('courseMaterials'); }
      }));
    }
    resourceLinks.push(h('button.nav-link-pill', {
      type: 'button',
      text: '试卷库 ›',
      onclick: function () { App.go('papers'); }
    }));
    if (global.TopicTestUI) {
      resourceLinks.push(h('button.nav-link-pill', {
        type: 'button',
        text: '专题测记录 ›',
        onclick: function () { App.go('topicTest'); }
      }));
    }

    var sidebarEl = withSubjColor(h('aside.nav-card.nav-chapter-sidebar', { 'data-subject': sid }, [
      h('h3.nav-sidebar-title', { text: name(sid) + '一轮专题' }),
      h('p.nav-sidebar-sub', { text: '共 ' + chapters.length + ' 个专题' }),
      h('div.nav-ch-list', chNavItems),
      h('div.nav-sidebar-block', [
        h('p.nav-sidebar-label', { text: '按原知识模块筛选' }),
        modSelect
      ]),
      h('div.nav-sidebar-block.nav-sidebar-resources', [
        h('p.nav-sidebar-label', { text: '专项材料与试卷' }),
        h('div.nav-pill-links', resourceLinks)
      ])
    ]), sid);

    /* E. 右侧专题头卡（含 .chapter-test-entry 三按钮） */
    var activeChStats = cache ? cache.getChapterStats(sid, ch) : null;
    var chTotal = 0, chDone = 0, chDeep = 0;
    var secStatsList = null;
    if (activeChStats) {
      chTotal = activeChStats.total;
      chDone = activeChStats.done;
      chDeep = activeChStats.deep;
      secStatsList = activeChStats.sections;
    } else {
      secStatsList = ch.sections.map(function (sec) {
        var sDone = 0;
        sec.items.forEach(function (item) {
          chTotal += 1;
          if (Subjects.progress(sid, item.id, 'lessons') === 'done') {
            chDone += 1;
            sDone += 1;
          }
          if (unifiedV3(sid, item.id)) chDeep += 1;
        });
        return { done: sDone, total: sec.items.length };
      });
    }
    var chPct = chTotal ? Math.round(chDone / chTotal * 100) : 0;

    var testEntryBtns = [
      btn('专题综合测', function () { if (global.TopicTestUI) TopicTestUI.open(sid, ch.id, 'topic'); }, false),
      btn('限时模拟', function () { if (global.TopicTestUI) TopicTestUI.open(sid, ch.id, 'mock'); }),
      btn('真题练习', function () { if (global.TopicTestUI) TopicTestUI.open(sid, ch.id, 'real'); })
    ];

    var chapterRec = evaluateChapterAction(sid, ch, cache, rc);
    var primaryRecoBtn = null;
    if (chapterRec) {
      primaryRecoBtn = btn(chapterRec.cta, function () {
        if (chapterRec.kind === 'learned_mixed_test') {
          startLearnedTopicMixedTest(sid, ch.id);
        } else if (chapterRec.lessonId) {
          U.openCourse(sid, chapterRec.lessonId);
        }
      }, true);
      primaryRecoBtn.classList.add('nav-ch-reco-btn');
      primaryRecoBtn.setAttribute('data-action', 'topic-primary-action');
      primaryRecoBtn.setAttribute('data-reco-kind', chapterRec.kind);
      if (chapterRec.lessonId) primaryRecoBtn.setAttribute('data-lesson-id', chapterRec.lessonId);
    }

    var recoActionBox = chapterRec ? h('div.nav-ch-reco-action', {
      'data-reco-kind': chapterRec.kind,
      'data-reco-lesson': chapterRec.lessonId || ''
    }, [
      h('div.nav-ch-reco-head', [
        h('span.nav-ch-reco-kicker', { text: '当前最推荐动作' }),
        h('span.nav-ch-reco-tag' + (chapterRec.kind === 'learned_mixed_test' ? '.is-mixed' : ''), {
          text: chapterRec.tagText || (chapterRec.kind === 'learned_mixed_test' ? '仅限已学考点' : '巩固本课')
        })
      ]),
      primaryRecoBtn,
      h('p.nav-ch-hero-reason', { text: chapterRec.reason })
    ]) : null;

    var moreTestsDetails = h('details.nav-ch-more-tests', [
      h('summary.nav-ch-more-summary', { text: '更多自选测试 ▾' }),
      h('div.btn-row.chapter-test-entry', testEntryBtns),
      h('p.nav-ch-hero-note', { text: '按专题智能组卷，客观题首次独立作答计入掌握度星图' })
    ]);

    var heroCard = withSubjColor(h('section.nav-chapter-hero', { 'data-subject': sid }, [
      h('div.nav-ch-hero-info', [
        h('p.nav-ch-hero-eyebrow', { text: name(sid) + ' · 一轮专题' }),
        h('div.nav-ch-hero-title-row', [
          h('h2', { text: ch.title }),
          h('span.nav-ch-hero-topics', { text: ch.sections.length + ' 个子专题 · ' + chTotal + ' 门课程' })
        ]),
        h('p.nav-ch-hero-stats', {
          text: '已完成 ' + chDone + ' / ' + chTotal + ' 课（' + chPct + '%）' + (chDeep ? ' · 含 ' + chDeep + ' 节深度精讲' : '')
        }),
        progressBar(chPct, 'lg', chTotal > 0 && chDone === chTotal)
      ]),
      h('div.nav-ch-hero-actions', [
        recoActionBox,
        moreTestsDetails
      ])
    ]), sid);

    /* F. 子专题胶囊锚点条 */
    var activeSIdx = clamp(library.activeSectionIdx, 0, Math.max(0, ch.sections.length - 1));
    var chipBar = h('div.nav-section-chips', ch.sections.map(function (sec, sIdx) {
      var sDone = secStatsList[sIdx].done;
      var sTotal = secStatsList[sIdx].total;
      var sAllDone = sTotal > 0 && sDone === sTotal;
      var secDomId = 'nav-sec-' + sid + '-' + ch.id + '-' + sIdx;
      var secKey = sid + ':' + ch.id + ':' + sIdx;

      return withSubjColor(h('button.nav-sec-chip' + (sIdx === activeSIdx ? '.is-active' : '') + (sAllDone ? '.is-done' : ''), {
        type: 'button',
        'data-subject': sid,
        onclick: function () {
          var box = doc.querySelector('#courseResults .nav-section-list');
          var prevTop = box ? box.scrollTop : 0;
          library.activeSectionIdx = sIdx;
          delete library.collapsedSections[secKey];
          refresh();
          var nextBox = doc.querySelector('#courseResults .nav-section-list');
          if (nextBox && prevTop) nextBox.scrollTop = prevTop;
          var cancelF = global.cancelAnimationFrame || global.clearTimeout;
          var schedF = global.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
          if (library._secScrollRaf) { try { cancelF(library._secScrollRaf); } catch (e) {} library._secScrollRaf = 0; }
          library._secScrollTarget = secDomId;
          library._secScrollRaf = schedF(function () {
            library._secScrollRaf = 0;
            if (library._secScrollTarget !== secDomId) return;
            var target = doc.getElementById(secDomId);
            if (!target || target.isConnected === false) return;
            var reduced = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
            var behavior = reduced ? 'auto' : 'smooth';
            var scrollBox = doc.querySelector('#courseResults .nav-section-list');
            if (scrollBox && scrollBox.scrollHeight > scrollBox.clientHeight + 2) {
              var delta = target.getBoundingClientRect().top - scrollBox.getBoundingClientRect().top;
              var dest = Math.max(0, scrollBox.scrollTop + delta - 8);
              if (typeof scrollBox.scrollTo === 'function') {
                scrollBox.scrollTo({ top: dest, behavior: behavior });
              } else {
                scrollBox.scrollTop = dest;
              }
            } else if (target.scrollIntoView) {
              target.scrollIntoView({ behavior: behavior, block: 'start' });
            }
          });
        }
      }, [
        sec.title,
        h('span.nav-sec-chip-count', { text: sDone + '/' + sTotal })
      ]), sid);
    }));

    /* G. 子专题分组课程列表 */
    var filterActive = library.status !== 'all' || library.deepOnly;
    var secGroups = [];
    var chFilteredCount = 0;

    ch.sections.forEach(function (sec, sIdx) {
      var secItems = filterActive ? sec.items.filter(function (item) {
        return matchesCourseFilters(sid, item, cache);
      }) : sec.items;
      chFilteredCount += secItems.length;
      if (filterActive && !secItems.length) return;

      var sDone = secStatsList[sIdx].done;
      var sTotal = secStatsList[sIdx].total;
      var sPct = sTotal ? Math.round(sDone / sTotal * 100) : 0;
      var sAllDone = sTotal > 0 && sDone === sTotal;
      var secKey = sid + ':' + ch.id + ':' + sIdx;
      var secDomId = 'nav-sec-' + sid + '-' + ch.id + '-' + sIdx;
      var collapsed = !!library.collapsedSections[secKey];

      var secIconState = sAllDone ? 'done' : sDone > 0 ? 'started' : '';
      var groupChildren = [
        h('button.nav-sec-head', {
          type: 'button',
          'aria-expanded': collapsed ? 'false' : 'true',
          onclick: function () {
            var box = doc.querySelector('#courseResults .nav-section-list');
            var prevTop = box ? box.scrollTop : 0;
            library.collapsedSections[secKey] = !library.collapsedSections[secKey];
            refresh();
            if (prevTop) {
              var nextBox = doc.querySelector('#courseResults .nav-section-list');
              if (nextBox) nextBox.scrollTop = prevTop;
            }
          }
        }, [
          statusIcon(secIconState, sIdx + 1),
          h('span.nav-sec-title', { text: sec.title }),
          h('span.nav-sec-meta' + (sAllDone ? '.is-done' : ''), { text: '已完成 ' + sDone + ' / ' + sTotal }),
          h('div.nav-sec-progress', [progressBar(sPct, '', sAllDone)]),
          h('span.nav-sec-toggle', { text: collapsed ? '展开 ▾' : '收起 ▴' })
        ])
      ];

      if (!collapsed) {
        var rcTarget = (rc && !isResumeCompleted(rc)) ? resumeTarget(rc) : null;
        var plannedInSec = (!filterActive && Array.isArray(sec.planned)) ? sec.planned : [];
        var rowsOut = [];
        var usedPlanned = {};
        secItems.forEach(function (item, idx) {
          rowsOut.push(courseRow(sid, item, {
            showSubject: false,
            num: idx + 1,
            resumeId: rcTarget && rcTarget.id,
            resumeSubject: rcTarget && rcTarget.subject,
            cache: cache
          }));
          plannedInSec.forEach(function (plItem) {
            if (plItem.insertAfter === item.id && !usedPlanned[plItem.id]) {
              usedPlanned[plItem.id] = true;
              rowsOut.push(courseRow(sid, plItem, { showSubject: false, cache: cache }));
            }
          });
        });
        plannedInSec.forEach(function (plItem) {
          if (!usedPlanned[plItem.id]) {
            rowsOut.push(courseRow(sid, plItem, { showSubject: false, cache: cache }));
          }
        });
        groupChildren.push(h('div.catalog-list', rowsOut));
      }

      secGroups.push(h('section.nav-sec-group', { id: secDomId }, groupChildren));
    });

    var listHeader = filterActive ? (function () {
      var wholeCount = allInSubj.filter(function (item) { return matchesCourseFilters(sid, item, cache); }).length;
      return h('div.nav-results-meta', [
        h('span', { text: '当前专题共 ' + chFilteredCount + ' 课符合筛选 · ' + name(sid) + '全学科共 ' + wholeCount + ' 课符合' }),
        btn('在全学科浏览这 ' + wholeCount + ' 课', function () {
          library.subjectScopeAll = true;
          library.page = 1;
          refresh();
        })
      ]);
    })() : null;

    if (!secGroups.length) {
      secGroups.push(UI.empty(
        '⌕',
        '当前专题下没有符合筛选条件的课程',
        '可以切换左侧专题，或点击上方“在全学科浏览” / “清空筛选”。',
        btn('清空筛选', resetAllFilters)
      ));
    }

    var sectionCardChildren = listHeader ? [listHeader].concat(secGroups) : secGroups;

    var pairBar = sid === 'chinese' ? renderChineseChapterPairBar(ch) : null;

    var mainNodes = [heroCard];
    if (pairBar) mainNodes.push(pairBar);
    mainNodes.push(chipBar);
    mainNodes.push(h('div.nav-card.nav-section-list', sectionCardChildren));

    return h('div.nav-courses-layout', [
      sidebarEl,
      h('div.nav-courses-main', mainNodes)
    ]);
  }

  /* B1/B2 严守隔离：以下全部语文轨 2 配对与状态读取均为纯只读，绝不写入 progress/attempts/reviews/Mastery/Remediation，亦不修改 chineseWorkbench。 */
  var CWB_SECTION_LABELS = {
    deep_reading: '深度阅读',
    writing: '思辨写作',
    classical_poetry: '文言古诗',
    literature_subtext: '文学细读'
  };

  function readChineseWorkbenchDrafts() {
    if (!global.Store || typeof Store.get !== 'function') return {};
    var root = Store.get();
    var wb = root && root.chineseWorkbench;
    return (wb && wb.drafts && typeof wb.drafts === 'object') ? wb.drafts : {};
  }

  function inferChineseSection(itemId, fallback) {
    var id = String(itemId || '');
    if (/^CHI-ESSAY-/i.test(id)) return 'writing';
    if (/^CHI-(?:DEEP|DR)-/i.test(id)) return 'deep_reading';
    if (/^CHI-CLASSIC-/i.test(id)) return 'classical_poetry';
    if (/^CHI-SUBTEXT-/i.test(id)) return 'literature_subtext';
    return fallback || 'deep_reading';
  }

  function buildChineseWorkbenchCatalog() {
    var byId = {};
    var bySection = { deep_reading: [], writing: [], classical_poetry: [], literature_subtext: [] };
    var hasData = false;
    try {
      var wbData = global.ChineseWorkbenchData || global.CHINESE_WORKBENCH_DATA;
      if (wbData) {
        var specs = [
          { sec: 'deep_reading', fn: 'getDeepReadingList' },
          { sec: 'writing', fn: 'getEssayPrompts' },
          { sec: 'classical_poetry', fn: 'getClassicList' },
          { sec: 'literature_subtext', fn: 'getSubtextList' }
        ];
        for (var i = 0; i < specs.length; i++) {
          var sp = specs[i];
          var list = (typeof wbData[sp.fn] === 'function') ? wbData[sp.fn]() : [];
          if (!Array.isArray(list)) continue;
          if (list.length) hasData = true;
          for (var j = 0; j < list.length; j++) {
            var it = list[j];
            if (!it || !it.id) continue;
            var meta = { id: it.id, section: sp.sec, title: it.title || it.id, item: it };
            byId[it.id] = meta;
            bySection[sp.sec].push(meta);
          }
        }
      }
    } catch (e) {}
    return { byId: byId, bySection: bySection, hasData: hasData };
  }

  function hasNonEmptyProp(obj, checkTrim) {
    if (!obj || typeof obj !== 'object') return false;
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
      var val = obj[keys[i]];
      if (checkTrim) {
        if (val != null && String(val).trim()) return true;
      } else if (val) {
        return true;
      }
    }
    return false;
  }

  function hasPendingMapV2(diagMap, diag2Map, showV2Map, v2TextMap) {
    var v2Active = false;
    var waitV2 = false;
    var keys = {};
    [diagMap, showV2Map, v2TextMap].forEach(function (m) {
      if (!m || typeof m !== 'object') return;
      Object.keys(m).forEach(function (k) { keys[k] = true; });
    });
    Object.keys(keys).forEach(function (k) {
      if (diag2Map && diag2Map[k]) return;
      if ((showV2Map && showV2Map[k]) || (v2TextMap && v2TextMap[k] && String(v2TextMap[k]).trim())) {
        v2Active = true;
      } else if (diagMap && diagMap[k]) {
        waitV2 = true;
      }
    });
    return { v2Active: v2Active, waitV2: waitV2 };
  }

  function inspectChineseDraft(section, item, d) {
    function mk(code, stageLabel, scoreText, charCount, updatedAt, gran, draftTitle) {
      return { code: code, stageLabel: stageLabel, scoreText: scoreText || '', charCount: charCount || 0, updatedAt: updatedAt || '', granularity: gran || '', draftTitle: draftTitle || '' };
    }
    if (!d || typeof d !== 'object') return mk('new', '未开始');
    var sec = section === 'logic_writing' ? 'writing' : section;
    var uAt = d.updatedAt ? String(d.updatedAt) : '';
    var dTitle = String(d.title || d.essayTitle || '').trim();
    var gran = (d.granularity === 'skeleton' || d.granularity === 'full') ? d.granularity : '';

    if (sec === 'writing') {
      var v1Len = String(d.v1 || '').trim().length, v2Len = String(d.v2 || '').trim().length;
      var e1 = (d.diag1 && d.diag1.score) ? ('一稿 ' + d.diag1.score.earned + '/' + (d.diag1.score.total || 60)) : '';
      var e2 = (d.diag2 && d.diag2.score) ? ('二稿 ' + d.diag2.score.earned + '/' + (d.diag2.score.total || 60)) : '';
      if (d.diag2) return mk('done', '已完成二稿', e2 || e1, v2Len || v1Len, uAt, gran, dTitle);
      if (d.showV2 || v2Len > 0) return mk('v2_in_progress', '二稿进行中', e1, v2Len || v1Len, uAt, gran, dTitle);
      if (d.diag1) return mk('wait_v2', '一稿已评 · 待改二稿', e1, v1Len, uAt, gran, dTitle);
      if (v1Len > 0 || dTitle.length > 0) return mk('draft', '未完成草稿', '', v1Len, uAt, gran, dTitle);
      return mk('new', '未开始', '', 0, uAt, gran, '');
    }
    if (sec === 'deep_reading') {
      var fLen = String((typeof d.feynman === 'string' ? d.feynman : '') || d.v1 || '').trim().length;
      var cLen = String(d.confrontation || '').trim().length;
      var rv2Len = String(d.v2 || '').trim().length, cv2Len = String(d.confV2 || '').trim().length;
      var hasD1 = !!(d.diag1 || (d.feynman && typeof d.feynman === 'object' && d.feynman.diag1));
      var hasD2 = !!(d.feynmanDiag2 || (d.diag1 && d.diag2) || d.confDiag2);
      var f1 = (d.diag1 && d.diag1.score) ? ('一稿 ' + d.diag1.score.earned + '/' + (d.diag1.score.total || 6)) : '';
      var f2 = (d.feynmanDiag2 && d.feynmanDiag2.score) ? ('二稿 ' + d.feynmanDiag2.score.earned + '/' + (d.feynmanDiag2.score.total || 6)) : '';
      if (hasD2) return mk('done', '已完成二稿', f2 || f1, rv2Len || fLen || cLen, uAt, '', dTitle);
      if (d.showV2 || d.confShowV2 || rv2Len > 0 || cv2Len > 0) return mk('v2_in_progress', '二稿进行中', f1, rv2Len || cv2Len || fLen, uAt, '', dTitle);
      if (hasD1) return mk('wait_v2', '一稿已评 · 待改二稿', f1, fLen || cLen, uAt, '', dTitle);
      if (fLen > 0 || cLen > 0) return mk('draft', '未完成草稿', '', fLen || cLen, uAt, '', dTitle);
      return mk('new', '未开始', '', 0, uAt, '', '');
    }
    if (sec === 'classical_poetry' || sec === 'literature_subtext') {
      var isClassic = sec === 'classical_poetry';
      var pv2 = hasPendingMapV2(isClassic ? d.classicDiags : d.subtextDiags, isClassic ? d.classicDiag2 : d.subtextDiag2, isClassic ? d.classicShowV2 : d.subtextShowV2, isClassic ? d.classicV2 : d.subtextV2);
      if (pv2.v2Active) return mk('v2_in_progress', '二稿进行中', '', 0, uAt, '', dTitle);
      if (pv2.waitV2) return mk('wait_v2', '一稿已评 · 待改二稿', '', 0, uAt, '', dTitle);
      var list = (item && Array.isArray(isClassic ? item.comprehension_checks : item.reading_questions)) ? (isClassic ? item.comprehension_checks : item.reading_questions) : [];
      var doneCnt = 0;
      for (var i = 0; i < list.length; i++) {
        var qid = list[i].id;
        var hit = isClassic
          ? ((d.checkAnswers && d.checkAnswers[qid]) || (d.classicDiags && d.classicDiags[qid]) || (d.classicDiag2 && d.classicDiag2[qid]))
          : ((d.subtextDiag2 && d.subtextDiag2[qid]) || (d.subtextDiags && d.subtextDiags[qid]));
        if (hit) doneCnt += 1;
      }
      if ((list.length > 0 && doneCnt >= list.length) || hasNonEmptyProp(isClassic ? d.classicDiag2 : d.subtextDiag2, false)) return mk('done', '已完成', '', 0, uAt, '', dTitle);
      var hasAns = isClassic
        ? (hasNonEmptyProp(d.transAnswers, true) || hasNonEmptyProp(d.checkAnswers, false) || String(d.v1 || '').trim())
        : (hasNonEmptyProp(d.subtextAnswers, true) || String(d.v1 || '').trim());
      if (hasAns) return mk('draft', '未完成草稿', '', 0, uAt, '', dTitle);
    }
    return mk('new', '未开始', '', 0, uAt, '', '');
  }

  function estimateChineseMinutes(section, granularity, stageCode) {
    var sec = section === 'logic_writing' ? 'writing' : section;
    if (stageCode === 'v2_in_progress' || stageCode === 'wait_v2') {
      if (sec === 'writing') return granularity === 'skeleton' ? 10 : 20;
      if (sec === 'classical_poetry') return 8;
      return 10;
    }
    if (stageCode === 'draft') {
      if (sec === 'writing') return granularity === 'skeleton' ? 12 : 25;
      if (sec === 'classical_poetry') return 10;
      return 12;
    }
    if (stageCode === 'done') return 10;
    if (sec === 'writing') return granularity === 'skeleton' ? 15 : 40;
    if (sec === 'classical_poetry') return 12;
    return 15;
  }

  function chineseTrack2DraftTouched(itemId) {
    if (!itemId) return false;
    var drafts = readChineseWorkbenchDrafts();
    var d = drafts[itemId];
    if (!d || typeof d !== 'object') return false;
    if (d.diag1 || d.diag2 || d.feynmanDiag2 || d.confDiag2) return true;
    if (String(d.v1 || d.v2 || d.feynman || d.confrontation || d.title || d.essayTitle || '').trim()) return true;
    var buckets = [d.transAnswers, d.checkAnswers, d.answers, d.questionDrafts, d.classicDiags, d.classicDiag2, d.subtextAnswers, d.subtextDiags, d.subtextDiag2];
    for (var i = 0; i < buckets.length; i++) {
      if (hasNonEmptyProp(buckets[i], false)) return true;
    }
    return false;
  }

  function countTrack2Touched(itemIds) {
    if (!Array.isArray(itemIds) || !itemIds.length) return { done: 0, total: 0 };
    var done = 0;
    for (var i = 0; i < itemIds.length; i++) {
      if (chineseTrack2DraftTouched(itemIds[i])) done += 1;
    }
    return { done: done, total: itemIds.length };
  }

  function openChineseWorkbenchTarget(target) {
    if (global.Pages && Pages.chineseWorkbench && typeof Pages.chineseWorkbench.openTarget === 'function' && target) {
      Pages.chineseWorkbench.openTarget({
        section: target.section,
        itemId: target.itemId || target.item_id || '',
        itemIds: target.itemIds || target.item_ids || [],
        granularity: target.granularity || '',
        preferV2: !!target.preferV2
      });
      return;
    }
    App.go('chineseWorkbench');
  }

  function chineseRoadmapData() {
    var d = global.CHINESE_CONTENT;
    return (d && d.roadmap && typeof d.roadmap === 'object') ? d.roadmap : null;
  }

  function getChinesePairingSuggestion(opts) {
    opts = opts || {};
    var rm = chineseRoadmapData();
    var byMod = (rm && rm.by_module) || {};
    var modId = opts.moduleId ? String(opts.moduleId) : '';
    if (!modId && opts.lessonId && global.Subjects && typeof Subjects.card === 'function') {
      var lc = Subjects.card('chinese', opts.lessonId);
      if (lc && lc.module) modId = String(lc.module);
    }
    if (!modId) {
      var orderIds = subjectOrderIds('chinese');
      for (var oi = 0; oi < orderIds.length; oi++) {
        if (Subjects.progress('chinese', orderIds[oi], 'lessons') !== 'done') {
          var nc = Subjects.card('chinese', orderIds[oi]);
          if (nc && nc.module) { modId = String(nc.module); break; }
        }
      }
      if (!modId) modId = 'LOGIC';
    }
    var modMeta = byMod[modId] || null;
    var pair = (modMeta && modMeta.pair) || null;
    var pairIds = (pair && Array.isArray(pair.item_ids)) ? pair.item_ids.slice() : [];
    var secPair = (pair && pair.secondary) || null;
    var secPairIds = (secPair && Array.isArray(secPair.item_ids)) ? secPair.item_ids.slice() : [];
    var pairIdSet = {};
    pairIds.forEach(function (id) { pairIdSet[id] = 1; });
    secPairIds.forEach(function (id) { if (!pairIdSet[id]) pairIdSet[id] = 2; });

    var excludeSet = {};
    if (Array.isArray(opts.excludeItemIds)) {
      opts.excludeItemIds.forEach(function (id) { if (id) excludeSet[String(id)] = true; });
    }
    var maxMinutes = Number(opts.maxMinutes) > 0 ? Number(opts.maxMinutes) : 0;

    var drafts = readChineseWorkbenchDrafts();
    var catalog = buildChineseWorkbenchCatalog();

    var v2List = [];
    var draftList = [];
    var doneList = [];
    var draftKeys = Object.keys(drafts);
    for (var dk = 0; dk < draftKeys.length; dk++) {
      var did = draftKeys[dk];
      if (!did || excludeSet[did]) continue;
      var rawDraft = drafts[did];
      var meta = catalog.byId[did] || null;
      var sec = (meta && meta.section) || inferChineseSection(did, pair ? pair.section : 'deep_reading');
      var st = inspectChineseDraft(sec, meta ? meta.item : null, rawDraft);
      if (st.code === 'new') continue;
      var gran = st.granularity || (sec === 'writing' && pair && pair.section === 'writing' ? (pair.granularity || '') : '');
      var displayTitle = st.draftTitle || (meta && meta.title) || did;
      var entry = {
        itemId: did,
        section: sec,
        title: displayTitle,
        draftTitle: st.draftTitle,
        granularity: gran,
        stageCode: st.code,
        stageLabel: st.stageLabel,
        scoreText: st.scoreText,
        charCount: st.charCount,
        updatedAt: st.updatedAt,
        pairRank: pairIdSet[did] || 9,
        estimatedMinutes: estimateChineseMinutes(sec, gran, st.code)
      };
      if (st.code === 'v2_in_progress' || st.code === 'wait_v2') v2List.push(entry);
      else if (st.code === 'draft') draftList.push(entry);
      else if (st.code === 'done') doneList.push(entry);
    }

    function sortDraftEntries(a, b) {
      if (a.pairRank !== b.pairRank) return a.pairRank - b.pairRank;
      var av = a.stageCode === 'v2_in_progress' ? 0 : 1;
      var bv = b.stageCode === 'v2_in_progress' ? 0 : 1;
      if (av !== bv) return av - bv;
      if (a.updatedAt !== b.updatedAt) return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
      return String(a.itemId).localeCompare(String(b.itemId));
    }
    v2List.sort(sortDraftEntries);
    draftList.sort(sortDraftEntries);
    doneList.sort(sortDraftEntries);

    var bestDraft = v2List[0] || draftList[0] || doneList[0] || null;
    var existingDraftSummary = bestDraft ? {
      itemId: bestDraft.itemId,
      section: bestDraft.section,
      sectionLabel: CWB_SECTION_LABELS[bestDraft.section] || '语文训练',
      title: bestDraft.title,
      stageCode: bestDraft.stageCode,
      stageLabel: bestDraft.stageLabel,
      estimatedMinutes: bestDraft.estimatedMinutes,
      preferV2: bestDraft.stageCode === 'v2_in_progress' || bestDraft.stageCode === 'wait_v2',
      granularity: bestDraft.granularity || ''
    } : null;

    var newEntry = null;
    function pickNewFrom(secName, granName, idList) {
      if (!Array.isArray(idList) || !idList.length) return null;
      var secHasCatalog = catalog.hasData && catalog.bySection[secName] && catalog.bySection[secName].length > 0;
      for (var i = 0; i < idList.length; i++) {
        var cid = idList[i];
        if (!cid || excludeSet[cid]) continue;
        var cMeta = catalog.byId[cid] || null;
        if (secHasCatalog && !cMeta) continue;
        var cSt = inspectChineseDraft(secName, cMeta ? cMeta.item : null, drafts[cid]);
        if (cSt.code === 'new') {
          return {
            itemId: cid,
            section: secName,
            granularity: granName || '',
            title: (cMeta && cMeta.title) || cid,
            itemIds: idList.slice(),
            estimatedMinutes: estimateChineseMinutes(secName, granName || '', 'new')
          };
        }
      }
      return null;
    }
    if (pair) {
      newEntry = pickNewFrom(pair.section, pair.granularity || '', pairIds);
      if (!newEntry && secPair) {
        newEntry = pickNewFrom(secPair.section, secPair.granularity || '', secPairIds);
      }
    }

    function buildSuggestion(actionKind, priority, sec, gran, itemId, itemIds, title, draftTitle, stageCode, stageLabel, scoreText, charCount, estMin, preferV2, reason, cta) {
      var res = {
        ok: true, readOnly: true, moduleId: modId,
        pairLabel: (pair && pair.label) || '语文双栏读写训练',
        hasNewMaterial: !!newEntry, existingDraft: existingDraftSummary,
        draftCount: v2List.length + draftList.length + doneList.length, waitV2Count: v2List.length,
        actionKind: actionKind, priority: priority, section: sec,
        sectionLabel: CWB_SECTION_LABELS[sec] || '语文训练',
        granularity: gran || '', itemId: itemId || '', itemIds: itemIds || [],
        title: title, draftTitle: draftTitle || '', stageCode: stageCode, stageLabel: stageLabel,
        scoreText: scoreText || '', charCount: charCount || 0, estimatedMinutes: estMin,
        preferV2: !!preferV2, reason: reason, cta: cta,
        fitsBudget: maxMinutes > 0 ? estMin <= maxMinutes : true
      };
      res.open = function () {
        openChineseWorkbenchTarget({
          section: res.section, itemId: res.itemId, itemIds: res.itemIds,
          granularity: res.granularity, preferV2: res.preferV2
        });
      };
      return res;
    }

    if (v2List.length) {
      var tv = v2List[0];
      return buildSuggestion(
        'resume_v2', 'v2', tv.section, tv.granularity, tv.itemId, [tv.itemId], tv.title, tv.draftTitle,
        tv.stageCode, tv.stageLabel, tv.scoreText, tv.charCount, tv.estimatedMinutes, true,
        '已有' + (tv.stageCode === 'v2_in_progress' ? '进行中的二稿' : '完成一稿待改二稿') + '《' + tv.title + '》' +
          (tv.scoreText ? '（' + tv.scoreText + '）' : '') + '，优先续写二稿，预计 ' + tv.estimatedMinutes + ' 分钟。',
        '续写二稿（约 ' + tv.estimatedMinutes + ' 分钟）'
      );
    }
    if (draftList.length) {
      var td = draftList[0];
      return buildSuggestion(
        'resume_draft', 'draft', td.section, td.granularity, td.itemId, [td.itemId], td.title, td.draftTitle,
        'draft', td.charCount ? ('未完成草稿 · 已写 ' + td.charCount + ' 字') : '未完成草稿', '', td.charCount, td.estimatedMinutes, false,
        '检测到未完成草稿《' + td.title + '》，先续写完一稿再走 AI 诊改，预计 ' + td.estimatedMinutes + ' 分钟。',
        '继续草稿（约 ' + td.estimatedMinutes + ' 分钟）'
      );
    }
    if (newEntry) {
      return buildSuggestion(
        'new_material', 'new', newEntry.section, newEntry.granularity, newEntry.itemId, newEntry.itemIds, newEntry.title, '',
        'new', '配对新材料', '', 0, newEntry.estimatedMinutes, false,
        (pair && pair.note ? pair.note : '学完本专题微课后，用一篇对口材料做读写输出与 AI 一二稿诊改。') + ' 预计 ' + newEntry.estimatedMinutes + ' 分钟。',
        ((pair && pair.cta) ? pair.cta.replace(/\s*→\s*$/, '') : '开始配对实战') + '（约 ' + newEntry.estimatedMinutes + ' 分钟）'
      );
    }
    if (bestDraft) {
      return buildSuggestion(
        'existing_draft', 'fallback', bestDraft.section, bestDraft.granularity, bestDraft.itemId, [bestDraft.itemId], bestDraft.title, bestDraft.draftTitle,
        bestDraft.stageCode, '现有草稿入口', bestDraft.scoreText, bestDraft.charCount, bestDraft.estimatedMinutes, false,
        '当前专题暂无未练新材料，可先打开现有草稿《' + bestDraft.title + '》复盘或精改，预计 ' + bestDraft.estimatedMinutes + ' 分钟。',
        '打开现有草稿（约 ' + bestDraft.estimatedMinutes + ' 分钟）'
      );
    }
    var fallbackSec = (pair && pair.section) || 'deep_reading';
    return buildSuggestion(
      'open_workbench', 'fallback', fallbackSec, (pair && pair.granularity) || '', '', [], '语文训练工作台', '',
      'empty', '工作台入口', '', 0, 15, false,
      '当前暂无待配对新材料或草稿，可打开语文训练工作台自选篇目，预计 15 分钟。',
      '打开语文训练（约 15 分钟）'
    );
  }

  function renderChineseChapterPairBar(ch) {
    var rm = chineseRoadmapData();
    var meta = rm && rm.by_module && ch && rm.by_module[ch.id];
    var pair = meta && meta.pair;
    var sug = getChinesePairingSuggestion({ moduleId: ch ? ch.id : '' });
    if (!pair && (!sug || sug.actionKind === 'open_workbench')) return null;

    var stat = pair ? countTrack2Touched(pair.item_ids) : { done: sug.draftCount || 0, total: 0 };
    var progressText = stat.total ? (' · 已有练习记录 ' + stat.done + ' / ' + stat.total + ' 篇') : '';
    var actions = [
      btn(sug.cta, function () { sug.open(); }, true)
    ];
    if (sug.actionKind === 'new_material' && sug.existingDraft) {
      actions.push(btn('现有草稿（约 ' + sug.existingDraft.estimatedMinutes + ' 分钟）', function () {
        openChineseWorkbenchTarget({
          section: sug.existingDraft.section,
          itemId: sug.existingDraft.itemId,
          granularity: sug.existingDraft.granularity,
          preferV2: sug.existingDraft.preferV2
        });
      }));
    } else if (pair && pair.secondary) {
      actions.push(btn(pair.secondary.cta || '切换实战板块 →', function () {
        openChineseWorkbenchTarget(pair.secondary);
      }));
    } else if ((sug.actionKind === 'resume_v2' || sug.actionKind === 'resume_draft') && pair && pair.section !== sug.section) {
      actions.push(btn(pair.cta || '前往本专题配套 →', function () {
        openChineseWorkbenchTarget(pair);
      }));
    }

    var labelText = '配套「语文训练」：';
    if (sug.actionKind === 'resume_v2') {
      labelText += '优先续写二稿 · 《' + sug.title + '》' + (sug.scoreText ? '（' + sug.scoreText + '）' : '');
    } else if (sug.actionKind === 'resume_draft') {
      labelText += '继续未完成草稿 · 《' + sug.title + '》';
    } else if (sug.actionKind === 'existing_draft') {
      labelText += '暂无新材料 · 打开现有草稿《' + sug.title + '》';
    } else {
      labelText += (pair ? pair.label : sug.pairLabel) + (sug.title && sug.itemId ? (' · 推荐《' + sug.title + '》') : '') + progressText;
    }

    var barCls = 'section.nav-ch-pair-bar' +
      (sug.actionKind === 'resume_v2' ? '.is-v2-priority' : '') +
      (sug.actionKind === 'existing_draft' ? '.is-draft-fallback' : '');

    return withSubjColor(h(barCls, {
      'data-subject': 'chinese',
      'data-module': ch ? ch.id : '',
      'data-pairing-kind': sug.actionKind
    }, [
      h('div.nav-ch-pair-main', [
        h('div.nav-ch-pair-meta', [
          h('span.nav-ch-pair-stage', { text: sug.stageLabel || (meta && meta.stage_label) || '双轨配对实战' }),
          h('span.nav-ch-pair-est', { text: '预计约 ' + sug.estimatedMinutes + ' 分钟' }),
          meta && meta.exam_weight ? h('span.nav-ch-pair-weight', { text: meta.exam_weight }) : null
        ]),
        h('p.nav-ch-pair-label', { text: labelText }),
        h('p.nav-ch-pair-note', { text: sug.reason + '（独立存于轨 2，不计入客观星图）' })
      ]),
      h('div.nav-ch-pair-actions', actions)
    ]), 'chinese');
  }

  function renderChineseTrack1Notice() {
    var rm = chineseRoadmapData();
    var allChi = courseItems('chinese');
    var doneChi = allChi.filter(function (c) { return Subjects.progress('chinese', c.id, 'lessons') === 'done'; }).length;
    var nextId = '';
    var orderIds = subjectOrderIds('chinese');
    for (var oi = 0; oi < orderIds.length; oi++) {
      if (Subjects.progress('chinese', orderIds[oi], 'lessons') !== 'done') {
        nextId = orderIds[oi];
        break;
      }
    }
    var nextCard = nextId ? Subjects.card('chinese', nextId) : null;
    var nextModMeta = (nextCard && rm && rm.by_module) ? rm.by_module[nextCard.module] : null;
    var pairSug = getChinesePairingSuggestion({ moduleId: nextCard ? nextCard.module : '' });
    var pairingHint = '';
    if (pairSug && pairSug.actionKind === 'resume_v2') {
      pairingHint = ' · 当前有待续二稿《' + pairSug.title + '》（约 ' + pairSug.estimatedMinutes + ' 分钟）';
    } else if (pairSug && pairSug.actionKind === 'resume_draft') {
      pairingHint = ' · 当前有未完成草稿《' + pairSug.title + '》（约 ' + pairSug.estimatedMinutes + ' 分钟）';
    } else if (pairSug && pairSug.actionKind === 'existing_draft') {
      pairingHint = ' · 暂无新材料可配对，可先打开现有草稿《' + pairSug.title + '》（约 ' + pairSug.estimatedMinutes + ' 分钟）';
    }
    var nextHint = nextCard
      ? ('当前进度 ' + doneChi + ' / ' + allChi.length + ' 课 · 下一步建议：学「' + (nextCard.nameCn || nextId) + '」' + (nextModMeta && nextModMeta.pair ? ('，再配「' + nextModMeta.pair.label + '」实战') : '') + pairingHint + '。')
      : ('当前全部 ' + allChi.length + ' 节基础微课已学完 · 建议前往「语文训练」持续做长文精改与 800 字全篇升格' + pairingHint + '。');

    var goBtn = btn('前往语文训练 →', function () { App.go('chineseWorkbench'); }, true);
    goBtn.classList.add('nav-resume-btn');
    var actionBtns = [goBtn];
    if (pairSug && (pairSug.actionKind === 'resume_v2' || pairSug.actionKind === 'resume_draft' || pairSug.actionKind === 'existing_draft')) {
      actionBtns.push(btn(pairSug.cta, function () { pairSug.open(); }));
    }
    if (nextId) {
      actionBtns.push(btn('学下一课 →', function () { U.openCourse('chinese', nextId); }));
    }

    var banner = withSubjColor(h('section.nav-resume-banner.nav-chinese-track1-notice', { 'data-subject': 'chinese' }, [
      h('div.nav-resume-body', [
        h('div.nav-resume-kicker', { text: '语文轨 1 · 基础微课' }),
        h('p', {
          style: { margin: '4px 0 0', fontSize: '13.5px', lineHeight: '1.6', color: 'var(--text)' },
          text: '本栏为语文基础微课（覆盖逻辑、现代文阅读、语用、文言、古诗默写与写作 6 大专题，客观练习接入每日安排与错题重测）；长文阅读、古诗文伴读与 60 分思辨写作请前往『语文训练』→'
        }),
        h('p.nav-chinese-next-hint', { text: nextHint })
      ]),
      h('div.nav-chinese-notice-actions', actionBtns)
    ]), 'chinese');

    if (!rm || !Array.isArray(rm.stages) || !rm.stages.length) {
      return banner;
    }

    var chapters = filterChapters('chinese', safeChapters('chinese')) || [];
    var chMap = {};
    chapters.forEach(function (c) {
      var tot = 0, dn = 0;
      c.sections.forEach(function (sec) {
        sec.items.forEach(function (it) {
          tot += 1;
          if (Subjects.progress('chinese', it.id, 'lessons') === 'done') dn += 1;
        });
      });
      chMap[c.id] = { ch: c, done: dn, total: tot };
    });

    var stageCards = rm.stages.map(function (st) {
      var modPills = (st.modules || []).map(function (mid) {
        var info = chMap[mid];
        var label = info ? (info.ch.title + ' ' + info.done + '/' + info.total) : mid;
        return h('button.nav-roadmap-mod-pill', {
          type: 'button',
          text: label,
          onclick: function () {
            library.subject = 'chinese';
            library.chapterId = mid;
            library.module = '';
            library.subjectScopeAll = false;
            library.activeSectionIdx = 0;
            App.rerender();
          }
        });
      });
      var t2Stat = countTrack2Touched(st.target_items || []);
      var t2Btn = btn('去练配套实战 →', function () {
        openChineseWorkbenchTarget({
          section: st.target_section,
          item_ids: st.target_items || [],
          granularity: st.target_granularity || ''
        });
      });
      return h('article.nav-chinese-stage-item', [
        h('div.nav-chinese-stage-head', [
          h('strong', { text: st.title }),
          h('span.nav-chinese-stage-weeks', { text: st.weeks })
        ]),
        h('p.nav-chinese-stage-goal', { text: st.goal }),
        h('div.nav-roadmap-mod-row', modPills),
        h('div.nav-chinese-stage-foot', [
          h('span.nav-chinese-stage-pace', {
            text: st.track2_pace + (t2Stat.total ? ('（已练 ' + t2Stat.done + '/' + t2Stat.total + '）') : '')
          }),
          t2Btn
        ])
      ]);
    });

    var roadmapDetails = withSubjColor(h('details.nav-chinese-roadmap-card', { 'data-subject': 'chinese' }, [
      h('summary.nav-chinese-roadmap-summary', [
        h('span', { text: rm.title || '2027 高考语文双轨总路线' }),
        h('span.nav-chinese-roadmap-meta', { text: '已上线 ' + allChi.length + ' / 规划 ' + (rm.planned_lessons || 36) + ' 课 · ' + (rm.total_weeks || 28) + ' 周四阶节奏 · 展开查看 ▾' })
      ]),
      h('div.nav-chinese-roadmap-body', [
        rm.daily_rhythm ? h('p.nav-chinese-roadmap-rhythm', { text: rm.daily_rhythm }) : null,
        h('div.nav-chinese-stage-grid', stageCards),
        h('p.nav-chinese-roadmap-note', { text: '提示：轨 2「语文训练」练过篇数仅作双轨学习引导展示，与客观掌握度及掌握度星图严格隔离。' })
      ])
    ]), 'chinese');

    return h('div.nav-chinese-header-stack', [banner, roadmapDetails]);
  }

  Pages.courses = {
    title: '课程库',
    sub: '按一轮专题浏览各科全部课程，或输入关键词跨科直搜。',
    render: function () {
      if (global.__chineseTargetChapter) {
        library.subject = 'chinese';
        library.chapterId = String(global.__chineseTargetChapter);
        library.module = '';
        library.activeSectionIdx = 0;
        library.subjectScopeAll = false;
        library.page = 1;
        global.__chineseTargetChapter = '';
      }
      if (library.subject && Subjects.active() && library.subject !== Subjects.active()) {
        library.subject = Subjects.active();
        library.module = '';
        library.chapterId = '';
        library.activeSectionIdx = 0;
        library.subjectScopeAll = false;
        library.page = 1;
      }
      var sid = library.subject || Subjects.active() || 'english';
      if (!Subjects.registry[sid] || !Subjects.registry[sid].enabled) sid = 'english';
      library.subject = sid;
      var rc = resumeCandidate();
      var order = subjectOrder();
      var renderCache = createCourseRenderCache(order);
      var chineseNoticeBox = h('div#courseChineseNotice');
      var resultsBox = h('div#courseResults');
      var statusBtns = [];
      var searchClearBtn = null;
      var searchInput = null;
      var deepBtn = null;

      function syncFilterControls() {
        var hasQ = !!String(library.q || '').trim();
        if (searchInput && searchInput.value !== (library.q || '')) searchInput.value = library.q || '';
        if (searchClearBtn) searchClearBtn.hidden = !hasQ;
        syncSearchTabState();
        statusBtns.forEach(function (pair) {
          var act = library.status === pair.k;
          pair.el.classList.toggle('is-active', act);
          pair.el.setAttribute('aria-pressed', act ? 'true' : 'false');
        });
        if (deepBtn) {
          deepBtn.classList.toggle('is-active', !!library.deepOnly);
          deepBtn.setAttribute('aria-pressed', library.deepOnly ? 'true' : 'false');
        }
      }

      function refreshResults(syncControls) {
        if (syncControls) syncFilterControls();
        UI.clear(chineseNoticeBox);
        if (sid === 'chinese' && !String(library.q || '').trim()) {
          chineseNoticeBox.appendChild(renderChineseTrack1Notice());
        }
        UI.clear(resultsBox);
        resultsBox.appendChild(renderCoursesResults(sid, rc, refreshResults, renderCache));
      }

      searchClearBtn = h('button.nav-search-clear', {
        type: 'button',
        'aria-label': '清除搜索关键词',
        text: '×',
        onclick: function () {
          library.q = '';
          library.page = 1;
          searchInput.value = '';
          searchClearBtn.hidden = true;
          syncSearchTabState();
          refreshResults();
          searchInput.focus();
        }
      });
      searchClearBtn.hidden = !String(library.q || '').trim();

      var tabEls = [];
      function syncSearchTabState() {
        var hasQ = !!String(library.q || '').trim();
        tabEls.forEach(function (pair) {
          var act = !hasQ && pair.sid === sid;
          pair.el.classList.toggle('is-active', act);
          pair.el.setAttribute('aria-selected', act ? 'true' : 'false');
        });
      }

      searchInput = h('input', {
        type: 'search',
        'aria-label': '搜索课程库',
        placeholder: '搜索' + (subjectOrder().length > 5 ? '六科' : '五科') + '课程名称、知识点、概念关键词…',
        value: library.q || ''
      });
      searchInput.addEventListener('input', function () {
        library.q = this.value;
        library.page = 1;
        searchClearBtn.hidden = !String(library.q || '').trim();
        syncSearchTabState();
        refreshResults();
      });

      var statusSeg = h('div.nav-seg.nav-status-seg', [
        { k: 'all', text: '全部' },
        { k: 'new', text: '未开始' },
        { k: 'started', text: '学习中' },
        { k: 'weak', text: '待巩固' },
        { k: 'done', text: '已完成' }
      ].map(function (st) {
        var act = library.status === st.k;
        var bEl = h('button.nav-seg-btn' + (act ? '.is-active' : ''), {
          type: 'button',
          'aria-pressed': act ? 'true' : 'false',
          text: st.text,
          onclick: function () {
            library.status = st.k;
            library.page = 1;
            refreshResults(true);
          }
        });
        statusBtns.push({ k: st.k, el: bEl });
        return bEl;
      }));

      deepBtn = h('button.nav-deep-toggle' + (library.deepOnly ? '.is-active' : ''), {
        type: 'button',
        'aria-pressed': library.deepOnly ? 'true' : 'false',
        onclick: function () {
          library.deepOnly = !library.deepOnly;
          library.page = 1;
          refreshResults(true);
        }
      }, [
        h('span.nav-deep-star', { text: '★', 'aria-hidden': 'true' }),
        '只看深度精讲'
      ]);

      var clearBtn = btn('清空筛选', function () {
        library.q = '';
        library.module = '';
        library.status = 'all';
        library.deepOnly = false;
        library.subjectScopeAll = false;
        library.page = 1;
        refreshResults(true);
      });
      clearBtn.classList.add('nav-clear-btn');

      var toolbar = h('div.nav-courses-toolbar', [
        h('div.nav-search-box', [
          h('span.nav-search-ico', { 'aria-hidden': 'true' }),
          searchInput,
          searchClearBtn,
          h('span.nav-kbd-hint', { text: '/', 'aria-hidden': 'true' })
        ]),
        statusSeg,
        deepBtn,
        clearBtn
      ]);

      var bannerRc = (rc && !isResumeCompleted(rc)) ? rc : null;
      var bannerTarget = bannerRc ? resumeTarget(bannerRc) : null;
      var bannerSubj = (bannerTarget && Subjects.registry[bannerTarget.subject] && bannerTarget.subject) || (bannerRc && Subjects.registry[bannerRc.subject] && bannerRc.subject) || '';
      var bannerTitle = (bannerRc && (bannerRc.title || (bannerTarget && bannerTarget.title))) || '';
      var bannerMeta = bannerRc ? ((bannerRc.statusText || '学习中') + (bannerRc.updatedText ? ' · ' + bannerRc.updatedText : '')) : '';
      var resumeBanner = bannerRc ? h('section.nav-resume-banner', [
        h('span.nav-resume-icon', { 'aria-hidden': 'true' }),
        h('div.nav-resume-body', [
          h('div.nav-resume-kicker', { text: '继续上次学习' }),
          h('div.nav-resume-line', [
            bannerSubj ? subjPill(bannerSubj) : null,
            h('span.nav-resume-title', { text: bannerTitle }),
            h('span.nav-resume-meta', { text: bannerMeta })
          ])
        ]),
        (function () {
          var rb = btn('继续学习', function () { resume(bannerRc); }, true);
          rb.classList.add('nav-resume-btn');
          return rb;
        })()
      ]) : null;

      var starCountsAll = (global.StarMap && typeof StarMap.countsAll === 'function') ? StarMap.countsAll(order) : null;
      var searching = !!String(library.q || '').trim();
      var tabsStyle = (order.length > 5 && global.innerWidth && global.innerWidth >= 1380)
        ? { gridTemplateColumns: 'repeat(' + order.length + ', minmax(0, 1fr))' }
        : undefined;
      var subjTabs = h('div.nav-subject-tabs', tabsStyle ? { style: tabsStyle } : null, order.map(function (tabSid) {
        var items = renderCache.getItems(tabSid);
        var done = items.filter(function (c) { return renderCache.getProgress(tabSid, c.id) === 'done'; }).length;
        var total = items.length;
        var pct = total ? Math.round(done / total * 100) : 0;
        var sc = (starCountsAll && starCountsAll[tabSid]) || ((global.StarMap && StarMap.counts) ? StarMap.counts(tabSid) : { lit: 0, active: 0 });
        var act = !searching && tabSid === sid;

        var btnEl = withSubjColor(h('button.module-tile.subject-tab' + (act ? '.is-active' : ''), {
          type: 'button',
          'data-subject': tabSid,
          'aria-pressed': act ? 'true' : 'false',
          onclick: function () {
            library.subject = tabSid;
            library.module = '';
            library.chapterId = '';
            library.activeSectionIdx = 0;
            library.q = '';
            library.subjectScopeAll = false;
            library.page = 1;
            Subjects.select(tabSid);
            App.rerender();
          }
        }, [
          h('div.nav-st-head', [
            h('span.nav-subj-bar', { 'aria-hidden': 'true' }),
            h('span.nav-st-name', { text: name(tabSid) }),
            h('span.nav-st-total', { text: total + ' 课' })
          ]),
          progressBar(pct, '', total > 0 && done === total),
          h('div.nav-st-foot', [
            h('span', { text: '已完成 ' + done + ' 课' }),
            h('span.nav-st-star', [
              h('span.nav-star-ico', { text: '★', 'aria-hidden': 'true' }),
              (sc.lit || 0) + '/' + (sc.active || 0)
            ])
          ])
        ]), tabSid);
        tabEls.push({ sid: tabSid, el: btnEl });
        return btnEl;
      }));

      refreshResults();

      return h('div.library-page.nav-page-courses', [
        toolbar,
        resumeBanner,
        subjTabs,
        chineseNoticeBox,
        resultsBox
      ]);
    }
  };

  Pages.getChinesePairingSuggestion = getChinesePairingSuggestion;
  Pages.getChapterRecommendation = getChapterRecommendation;
  if (global.NavigationUI) {
    global.NavigationUI.getChinesePairingSuggestion = getChinesePairingSuggestion;
    global.NavigationUI.getChapterRecommendation = getChapterRecommendation;
  }

})(window);
