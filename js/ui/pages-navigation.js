/* 三大主导航页面：今天 / 课程库 / 学习记录；保持原有课程身份与学习数据口径不变。 */
(function (global) {
  'use strict';

  var h = UI.h;
  var U = LearningUI;
  var p = U.p;
  var btn = U.btn;
  var detail = U.detail;
  var Pages = global.Pages;
  var doc = global.document;

  var oldCatalog = Pages.courses.render;
  var oldRecords = Pages.records;

  var BASE_SUBJECT_ORDER = ['english', 'math', 'physics', 'chemistry', 'biology'];
  function subjectOrder() {
    var list = BASE_SUBJECT_ORDER.slice();
    if (global.Subjects && Subjects.registry && Subjects.registry.chinese && Subjects.registry.chinese.enabled) {
      list.push('chinese');
    }
    return list;
  }
  function withSubjColor(el, sid) {
    if (sid === 'chinese' && el && el.style && typeof el.style.setProperty === 'function') {
      el.style.setProperty('--sc', '#e11d48');
      el.style.setProperty('--sc-soft', 'rgba(251, 113, 133, 0.14)');
    }
    return el;
  }
  var WEEKDAY_SUN = ['', '一', '', '三', '', '五', ''];
  var WEEKDAY_MON = ['一', '', '三', '', '五', '', '日'];
  var WEEKDAY_CHAR = ['日', '一', '二', '三', '四', '五', '六'];

  /* ---------------- 模块级 UI 状态（重绘保持） ---------------- */
  var todayFilter = '';
  var todayMode = 'all'; /* 'all' | 'todo' | 'done' */
  var collapsedGroups = {};
  var todayDraft = null;
  var todayListDate = '';
  var customTimeMode = false;
  var controlDetailsOpen = null;

  var library = {
    subject: '',
    module: '',
    q: '',
    page: 1,
    status: 'all',
    deepOnly: false,
    chapterId: '',
    activeSectionIdx: 0,
    subjectScopeAll: false,
    collapsedSections: {}
  };

  var reviewUi = {
    mode: 'all',     /* 'all' | 'active' | 'todo' */
    subject: '',
    forecastDate: '' /* 点击 7 天预报某一天可高亮过滤明细 */
  };

  var hubUi = {
    remedyMode: 'todo',   /* 'todo' | 'weak' | 'cooling' | 'done' */
    remedySubject: '',
    remedyCause: '',
    doubtStatus: 'open',  /* 'open' | 'resolved' */
    doubtSubject: '',
    doubtQ: ''
  };

  /* ---------------- 通用辅助函数 ---------------- */
  function safeChapters(sid) { return U.safeChapters ? U.safeChapters(sid) : null; }
  function unifiedV3(sid, id) { return U.unifiedV3 ? U.unifiedV3(sid, id) : false; }
  function deepBadge(sid, id) { return U.deepBadge ? U.deepBadge(sid, id) : null; }
  function v4Mark(sid, id) { return U.v4Mark ? U.v4Mark(sid, id) : null; }
  function name(sid) { return (Subjects.registry[sid] && Subjects.registry[sid].name) || sid; }
  function subjects() { return Subjects.enabled(); }

  function allSubjects() {
    var list = subjects();
    return subjectOrder().filter(function (sid) {
      return Subjects.registry[sid] && (list.indexOf(sid) >= 0 || true);
    });
  }

  function clamp(v, lo, hi) {
    var n = Number(v);
    if (!Number.isFinite(n)) n = lo;
    return Math.min(hi, Math.max(lo, Math.round(n)));
  }

  function paused(sid, item) {
    return sid === 'english' && !Engine.dailyKnowledgeEnabled(item.id);
  }

  function courseItems(sid) {
    return (Subjects.catalog(sid, 'lessons') || []).filter(function (c) {
      return !paused(sid, c);
    });
  }

  function setRingPct(el, pct) {
    var v = String(clamp(pct, 0, 100));
    if (el && el.style) {
      if (typeof el.style.setProperty === 'function') el.style.setProperty('--pct', v);
      else el.style['--pct'] = v;
    }
    return el;
  }

  function progressBar(pct, sizeClass, isDone) {
    var cls = 'div.nav-progress' + (sizeClass ? '.' + sizeClass : '') + (isDone ? '.is-done' : '');
    var fill = h('i', { style: { width: clamp(pct, 0, 100) + '%' } });
    return h(cls, [fill]);
  }

  function statusIcon(state, numText) {
    if (state === 'done') return h('span.nav-status-icon.is-done', { 'aria-hidden': 'true' });
    if (state === 'current') return h('span.nav-status-icon.is-current', { 'aria-hidden': 'true' });
    if (state === 'started') return h('span.nav-status-icon.is-started', { 'aria-hidden': 'true' });
    if (state === 'weak') return h('span.nav-status-icon.is-weak', { text: '!', 'aria-hidden': 'true' });
    return h('span.nav-status-icon', { text: numText != null ? String(numText) : '', 'aria-hidden': 'true' });
  }

  function subjPill(sid) {
    return withSubjColor(h('span.nav-subj-pill', { 'data-subject': sid, text: name(sid) }), sid);
  }

  function markMatch(text, query) {
    var src = String(text || '');
    var q = String(query || '').trim();
    if (!q) return [src];
    var lowerSrc = src.toLowerCase();
    var lowerQ = q.toLowerCase();
    var out = [];
    var pos = 0;
    var idx = lowerSrc.indexOf(lowerQ, pos);
    while (idx >= 0) {
      if (idx > pos) out.push(src.slice(pos, idx));
      out.push(h('mark', { text: src.slice(idx, idx + q.length) }));
      pos = idx + q.length;
      idx = lowerSrc.indexOf(lowerQ, pos);
    }
    if (pos < src.length) out.push(src.slice(pos));
    return out.length ? out : [src];
  }

  function formatShortDate(iso) {
    var s = String(iso || '');
    if (s.length >= 10) return s.slice(0, 10);
    return '';
  }

  function maxIso() {
    var best = '';
    for (var i = 0; i < arguments.length; i++) {
      var v = String(arguments[i] || '');
      if (v && (!best || v > best)) best = v;
    }
    return best;
  }

  function utcWeekday(dateStr, mondayFirst) {
    var dt = new Date(dateStr + 'T00:00:00Z');
    if (isNaN(dt.getTime())) return 0;
    var d = dt.getUTCDay();
    return mondayFirst ? (d + 6) % 7 : d;
  }

  function subjectOrderIds(sid) {
    var cur = global.UNIFIED_LESSONS && UNIFIED_LESSONS.curriculum && UNIFIED_LESSONS.curriculum[sid];
    if (cur && Array.isArray(cur.order) && cur.order.length) {
      return cur.order.filter(function (id) {
        return !(sid === 'english' && !Engine.dailyKnowledgeEnabled(id));
      });
    }
    return courseItems(sid).map(function (c) { return c.id; });
  }

  function nextLessonTitle(sid) {
    var order = subjectOrderIds(sid);
    for (var i = 0; i < order.length; i++) {
      var id = order[i];
      var prog = Subjects.progress(sid, id, 'lessons');
      if (prog !== 'done') {
        if (prog === 'new' && global.Subjects && Subjects.skippedInfo && Subjects.skippedInfo(sid, id)) continue;
        var card = Subjects.card(sid, id);
        return (card && (card.nameCn || card.title)) || id;
      }
    }
    return '';
  }

  /* ---------------- 核心导出兼容逻辑（不可破坏） ---------------- */
  function dueCourses() {
    var mistakeFn = (global.StudyFlow && typeof StudyFlow.roundMistakeInfo === 'function')
      ? StudyFlow.roundMistakeInfo
      : function () { return { hasWrong: false, wrongCount: 0 }; };
    var enDue = (global.StudyFlow && StudyFlow.englishDue ? StudyFlow.englishDue() : []).map(function (row) {
      var c = row.context || {}, l = row.lesson || {}, diag = mistakeFn(c, 'english', l.id), isUni = unifiedV3('english', l.id);
      return {
        subject: 'english', id: l.id, title: l.title || l.id, dueDate: c.dueDate || '', round: row.round,
        consolidate: !!(isUni && !diag.circuitBroken && diag.hasWrong), reviewKind: !isUni ? 'legacy' : (diag.circuitBroken ? 'cooldown' : (diag.hasWrong ? 'consolidate' : 'light')),
        wrongCount: diag.wrongCount || 0, incomingWrongCount: diag.incomingWrongCount || 0, failStreak: diag.failStreak || 0, circuitBroken: !!diag.circuitBroken,
        started: !(c.completedAt || (c.teaching && c.teaching.selfCheckedAt)) && (row.round || 1) > 1
      };
    });
    return (global.SubjectLearning ? SubjectLearning.all() : []).reduce(function (rows, api) {
      if (!api || !api.state) return rows;
      var contexts = api.state().contexts || {};
      return rows.concat(Object.keys(contexts).map(function (k) { return contexts[k]; }).filter(function (c) {
        return c && api.lesson(c.id) && (
          c.completedAt && c.dueDate && c.dueDate <= api.dayKey() ||
          !c.completedAt && c.round > 1 && (c.history || []).some(function (r) { return r.completedAt; })
        );
      }).map(function (c) {
        var l = api.lesson(c.id), prevForDiag = c.completedAt ? c : ((c.history || []).slice().reverse().find(function (r) { return r && r.completedAt; }) || c);
        var diag = mistakeFn(prevForDiag, api.subject, c.id), isUni = unifiedV3(api.subject, c.id);
        return {
          subject: api.subject, id: c.id, title: (l && l.title) || c.id, dueDate: c.dueDate || '', round: (c.round || 1) + (c.completedAt ? 1 : 0),
          consolidate: !!(isUni && !diag.circuitBroken && diag.hasWrong), reviewKind: !isUni ? 'legacy' : (diag.circuitBroken ? 'cooldown' : (diag.hasWrong ? 'consolidate' : 'light')),
          wrongCount: diag.wrongCount || 0, incomingWrongCount: diag.incomingWrongCount || 0, failStreak: diag.failStreak || 0, circuitBroken: !!diag.circuitBroken,
          started: !c.completedAt
        };
      }));
    }, enDue);
  }

  function pendingReviewCount() {
    return dueCourses().length + Remediation.due().length;
  }

  function contextUpdatedAt(c) {
    if (!c) return '';
    var best = maxIso(
      c.completedAt,
      c.learningCompletedAt,
      c.teaching && c.teaching.selfCheckedAt,
      c.teaching && c.teaching.updatedAt,
      c.conceptReview && c.conceptReview.at
    );
    Object.values(c.responses || {}).forEach(function (r) {
      if (r) best = maxIso(best, r.at, r.markedAt);
    });
    return best;
  }

  function hasContextWork(c) {
    if (!c) return false;
    return !!(
      c.readDone ||
      c.conceptReview ||
      (c.teaching && (c.teaching.updatedAt || c.teaching.selfCheckedAt || c.teaching.selfCheck)) ||
      Object.keys(c.responses || {}).length ||
      Object.values(c.drafts || {}).some(Boolean)
    );
  }

  function resumeTarget(r) {
    if (!r) return null;
    var params = r.params || {};
    var sid = r.subject || '';
    var id = r.id || '';
    var kind = r.kind || '';
    if (r.page === 'scienceCompletion') {
      var sc = params.scienceCompletion || {};
      sid = sc.subject || sid;
      id = sc.id || id;
    } else if (r.page === 'physicsStudy') {
      sid = 'physics';
      id = params.physicsLesson || id;
    } else if (r.page === 'subjectStudy') {
      sid = params.studySubject || sid;
      id = (params.subjectLessons || {})[sid] || id;
    } else if (r.page === 'courseStudy') {
      sid = 'english';
      var ctxKey = params.contentContext || '';
      if (ctxKey.indexOf('K:') === 0) { id = ctxKey.slice(2); kind = 'lessons'; }
      else if (ctxKey.indexOf('M:') === 0) { id = ctxKey.slice(2); kind = 'materials'; }
    } else if (r.page === 'englishCompletion') {
      sid = 'english';
      id = (params.englishCompletion || {}).id || id;
      kind = 'lessons';
    }
    return { subject: sid, id: id, kind: kind, title: r.title || id };
  }

  function resumeCandidate() {
    var S = Store.get();
    var saved = S.ui && S.ui.navigationResume;
    if (saved && Pages[saved.page]) return saved;
    var candidates = [];

    (global.SubjectLearning ? SubjectLearning.all() : []).forEach(function (api) {
      if (!api || !api.state) return;
      var contexts = api.state().contexts || {};
      Object.keys(contexts).forEach(function (id) {
        var l = api.lesson(id);
        if (!l) return;
        var c = contexts[id];
        var at = contextUpdatedAt(c);
        if (!at && !hasContextWork(c) && !c.completedAt) return;
        var doneFlag = !!c.completedAt;
        candidates.push({
          subject: api.subject,
          id: id,
          kind: api.subject === 'physics' ? 'physics' : 'subject',
          at: at || '',
          updatedAt: at || '',
          updatedText: formatShortDate(at),
          title: l.title || id,
          done: doneFlag,
          round: c.round || 1,
          statusText: doneFlag ? ('已完成 · 第' + (c.round || 1) + '轮') : ('学习中 · 第' + (c.round || 1) + '轮')
        });
      });
    });

    var enContexts = (S.contentLearning && S.contentLearning.contexts) || {};
    Object.keys(enContexts).forEach(function (key) {
      var isK = key.indexOf('K:') === 0;
      var isM = key.indexOf('M:') === 0;
      if (!isK && !isM) return;
      var rawId = key.slice(2);
      var item = isK
        ? (global.CourseContent && CourseContent.lesson ? CourseContent.lesson(rawId) : null)
        : (global.COURSE_CONTENT && global.COURSE_CONTENT.materials && global.COURSE_CONTENT.materials[rawId]);
      if (!item) return;
      var c = enContexts[key];
      var at = contextUpdatedAt(c);
      if (!at && !hasContextWork(c) && !c.completedAt && !c.learningCompletedAt) return;
      var doneFlag = !!(c.completedAt || (c.teaching && c.teaching.selfCheckedAt));
      candidates.push({
        subject: 'english',
        id: rawId,
        kind: isM ? 'materials' : 'lessons',
        at: at || '',
        updatedAt: at || '',
        updatedText: formatShortDate(at),
        title: item.title || item.nameCn || rawId,
        done: doneFlag,
        statusText: doneFlag ? '已完成 · 可回看' : '学习中'
      });
    });

    if (!candidates.length) return null;
    candidates.sort(function (a, b) {
      return String(b.at || '').localeCompare(String(a.at || ''));
    });
    return candidates[0];
  }

  function resume(r) {
    if (!r) return;
    if (!r.page) {
      U.openCourse(r.subject, r.id, r.kind);
      return;
    }
    if (App.resumeEntry) {
      App.resumeEntry(r);
      return;
    }
    Object.keys(r.params || {}).forEach(function (key) {
      if (key === 'subjectLessons') {
        Object.assign(Store.get().ui.subjectLessons || (Store.get().ui.subjectLessons = {}), r.params[key]);
      } else {
        Store.get().ui[key] = JSON.parse(JSON.stringify(r.params[key]));
      }
    });
    if (r.page === 'lesson') {
      global.__lessonDay = r.params.lessonDay;
      global.__reviewTask = r.reviewTask || null;
    }
    Store.save();
    App.go(r.page);
  }

  function isResumeCompleted(r) {
    if (!r) return false;
    var params = r.params || {}, sid = r.subject, id = r.id, round;
    if (r.page === 'scienceCompletion') {
      var target = params.scienceCompletion || {};
      sid = target.subject;
      id = target.id;
      round = target.round;
    } else if (r.page === 'physicsStudy') {
      sid = 'physics';
      id = params.physicsLesson;
    } else if (r.page === 'subjectStudy') {
      sid = params.studySubject || sid;
      id = (params.subjectLessons || {})[sid];
    } else if (r.page === 'courseStudy') {
      var ec = ((Store.get().contentLearning || {}).contexts || {})[params.contentContext];
      return !!(ec && (ec.completedAt || (ec.teaching && ec.teaching.selfCheckedAt)));
    } else if (r.page === 'englishCompletion') {
      sid = 'english';
      var eTarget = params.englishCompletion || {};
      id = eTarget.id;
      round = eTarget.round;
    } else if (r.page === 'lesson') {
      var lesson = global.Lesson && Lesson.getLesson ? Lesson.getLesson(params.lessonDay) : null;
      var targetTaskId = r.taskId || r.reviewTask || params.scheduledEnglishTask;
      var task = lesson && lesson.tasks ? lesson.tasks.filter(function (t) { return t.task_id === targetTaskId; })[0] : null;
      return !!(task && task.status === 'COMPLETED');
    } else if (r.page) {
      return false;
    }
    if (sid === 'english') {
      var english = ((Store.get().contentLearning || {}).contexts || {})[(r.kind === 'materials' ? 'M:' : 'K:') + id];
      if (round && english) {
        english = [english].concat(english.history || []).filter(function (row) { return row.round === round; })[0];
      }
      return !!(english && (english.completedAt || (english.teaching && english.teaching.selfCheckedAt)));
    }
    var api = global.SubjectLearning ? SubjectLearning.get(sid) : null;
    var c = api && api.state().contexts[id];
    if (round && c) {
      c = [c].concat(c.history || []).filter(function (row) { return row.round === round; })[0];
    }
    return !!(c && c.completedAt);
  }

  function openTask(item, opts) {
    if (!item) return;
    opts = opts || {};
    var done = StudyFlow.done(item);
    var wantFocus = !!(opts.enterFocus && !done && global.FocusMode && typeof FocusMode.enter === 'function');
    if (done && item.kind === 'check' && global.PhysicsChecks) {
      var a = PhysicsChecks.history(item.kid).filter(function (x) { return x.submittedAt; })[item.baseline];
      if (a) {
        Store.get().ui.physicsCheck = a.id;
        Store.save();
        App.go('physicsCheck');
        return;
      }
    }
    if (StudyFlow.isReview(item) && !done) {
      StudyUI.startReview(item, wantFocus ? { enterFocus: true } : undefined);
      return;
    }
    if (wantFocus) {
      FocusMode.enter({ deferBar: true });
    }
    if (done && (item.kind === 'physics' || item.kind === 'subject')) PhysicsUI.openCompletion(item.subject || item.kind, item.kid, item.round);
    else if (done && item.kind === 'english-course') { Store.get().ui.englishCompletion = { id: item.kid, round: item.round || 1 }; Store.save(); App.go('englishCompletion'); }
    else StudyUI.run(item);
    if (wantFocus && global.FocusMode && typeof FocusMode.onPageRendered === 'function') {
      FocusMode.onPageRendered(global.App && App.current ? App.current() : '');
    }
  }

  function openStarMap(sid) {
    var ui = Store.get().ui;
    if (ui) ui.masteryView = 'star';
    if (sid && global.StarMapView && StarMapView.setSubject) StarMapView.setSubject(sid);
    App.go('mastery');
  }

  function totalStarCounts() {
    var lit = 0, active = 0;
    if (!global.StarMap) return { lit: 0, active: 0 };
    var sids = StarMap.SUBJECTS || subjectOrder();
    if (typeof StarMap.countsAll === 'function') {
      var all = StarMap.countsAll(sids);
      sids.forEach(function (sid) {
        var c = all && all[sid];
        if (c) {
          lit += c.lit || 0;
          active += c.active || 0;
        }
      });
      return { lit: lit, active: active };
    }
    if (!StarMap.counts) return { lit: 0, active: 0 };
    sids.forEach(function (sid) {
      var c = StarMap.counts(sid);
      if (c) {
        lit += c.lit || 0;
        active += c.active || 0;
      }
    });
    return { lit: lit, active: active };
  }

  /* ==========================================================================
     页面 1：今天（Pages.today）
     ========================================================================== */
  function taskGroupKey(item) {
    if (item.kind === 'remediation' || item.kind === 'check') return 'remedy';
    if (StudyFlow.isReview(item)) return 'review';
    return 'new';
  }

  function heroTaskBadge(item) {
    if (item.kind === 'english-material') return '英语篇章训练';
    if (item.kind === 'remediation') return '错题补习';
    if (item.kind === 'check') return '独立检测';
    if (StudyFlow.isReview(item)) {
      if (item.reviewKind === 'consolidate') return '巩固复习';
      if (item.reviewKind === 'cooldown') return '冷却复核';
      if (item.reviewKind === 'light') return '轻量复习';
      return '到期复习';
    }
    if (unifiedV3(item.subject, item.kid)) return '深度精讲 · 必做';
    return '推荐新课';
  }

  function focusPrimaryLabel(item) {
    var rev = StudyFlow.isReview(item);
    var started = StudyFlow.started(item);
    if (rev) return started ? '继续下一项复习' : '开始下一项复习';
    return started ? '继续下一项' : '开始下一项';
  }

  function taskRow(item, focusNext, rowNum) {
    var label = StudyFlow.taskLabel(item);
    var finished = StudyFlow.done(item);
    var started = StudyFlow.started(item);
    var isCurrent = !!(focusNext && focusNext.id === item.id);

    var state = finished ? 'done' : isCurrent ? 'current' : started ? 'started' : '';
    var rowCls = 'article.agenda-row' + (state ? '.is-' + state : '');
    var btnCls = 'btn.nav-row-btn' + (state ? '.is-' + state : '');

    var subParts = [];
    if (label.status) subParts.push(label.status);
    else if (finished) subParts.push('已完成');
    else if (started) subParts.push('进行中');
    else if (item.kind === 'remediation') subParts.push('错题补习');
    else if (item.kind === 'check') subParts.push('独立检测');
    else if (StudyFlow.isReview(item)) subParts.push('到期复习');
    else subParts.push('待开始');
    if (item.reason) subParts.push(item.reason);

    var actionBtn = h('button.' + btnCls, {
      type: 'button',
      text: label.action,
      onclick: function () {
        if (finished && item.kind === 'check' && global.PhysicsChecks) {
          var a = PhysicsChecks.history(item.kid).filter(function (x) { return x.submittedAt; })[item.baseline];
          if (a) {
            Store.get().ui.physicsCheck = a.id;
            Store.save();
            App.go('physicsCheck');
            return;
          }
        }
        openTask(item, { enterFocus: !finished });
      }
    });

    var isAiPrep = !!(StudyFlow.isAiPrepared && StudyFlow.isAiPrepared(item));
    var titleEl = isAiPrep
      ? h('div.nav-row-title-line', [
        h('strong.nav-row-title', { text: item.title }),
        h('span.nav-ai-mark', {
          text: '已备',
          title: StudyFlow.isReview(item) ? '已备本轮定向复习讲义' : '新版精讲课程'
        })
      ])
      : h('strong.nav-row-title', { text: item.title });

    return h(rowCls, { 'data-task-id': item.id }, [
      statusIcon(state, rowNum),
      subjPill(item.subject),
      h('div.nav-row-main', [
        titleEl,
        h('p.nav-row-sub', { text: subParts.join(' · ') })
      ]),
      h('span.nav-row-min', { text: (item.minutes || 15) + ' 分钟' }),
      actionBtn
    ]);
  }

  var jumpTaskRaf = 0;
  var jumpFlashRaf = 0;
  function jumpToTask(taskId) {
    if (!taskId) return;
    todayFilter = '';
    todayMode = 'all';
    collapsedGroups = {};
    App.rerender();
    var cancelF = global.cancelAnimationFrame || global.clearTimeout;
    var schedF = global.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
    if (jumpTaskRaf) { try { cancelF(jumpTaskRaf); } catch (e) {} jumpTaskRaf = 0; }
    if (jumpFlashRaf) { try { cancelF(jumpFlashRaf); } catch (e) {} jumpFlashRaf = 0; }
    var wantId = String(taskId);
    jumpTaskRaf = schedF(function () {
      jumpTaskRaf = 0;
      var wrap = doc.getElementById('todayTasks');
      if (!wrap || wrap.isConnected === false) return;
      var rows = wrap.querySelectorAll('.agenda-row[data-task-id]');
      var target = null;
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].getAttribute('data-task-id') === wantId) { target = rows[i]; break; }
      }
      if (!target) return;
      var reduced = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (target.scrollIntoView) target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      target.classList.remove('is-flash');
      jumpFlashRaf = schedF(function () {
        jumpFlashRaf = 0;
        if (target && target.isConnected !== false) target.classList.add('is-flash');
      });
    });
  }

  var TODAY_PRESET_MINUTES = [360, 420, 480, 600, 720];

  function buildTodayDraft(plan) {
    var prefs = (StudyFlow.state() && StudyFlow.state().preferences) || {};
    var settings = (Store.get() && Store.get().settings) || {};
    var savedMinutes = clamp((plan && (plan.budget || plan.minutes)) || settings.dailyMinutes || 360, 5, 960);
    var savedSubjects = ((plan && plan.subjects) || prefs.subjects || subjects()).slice();
    var defaultWeights = {};
    subjectOrder().forEach(function (sid) { defaultWeights[sid] = 1; });
    var savedWeights = Object.assign(
      defaultWeights,
      (plan && plan.weights) || prefs.weights || settings.subjectWeights || {}
    );
    var sig = JSON.stringify({
      date: StudyFlow.today(),
      m: savedMinutes,
      s: savedSubjects.slice().sort(),
      w: savedWeights
    });
    if (!todayDraft || todayDraft.baseSig !== sig) {
      todayDraft = {
        baseSig: sig,
        minutes: savedMinutes,
        subjects: savedSubjects.slice(),
        weights: Object.assign({}, savedWeights)
      };
      customTimeMode = TODAY_PRESET_MINUTES.indexOf(savedMinutes) < 0;
    }
    return {
      savedMinutes: savedMinutes,
      savedSubjects: savedSubjects,
      savedWeights: savedWeights
    };
  }

  function draftHasChanges(saved) {
    if (!todayDraft) return false;
    if (clamp(todayDraft.minutes, 5, 960) !== saved.savedMinutes) return true;
    if (JSON.stringify(todayDraft.subjects.slice().sort()) !== JSON.stringify(saved.savedSubjects.slice().sort())) return true;
    return subjectOrder().some(function (sid) {
      return clamp(todayDraft.weights[sid] || 1, 1, 3) !== clamp(saved.savedWeights[sid] || 1, 1, 3);
    });
  }

  function renderTodayHero(focusNext, afterNext, last, lastDone, allDone) {
    if (focusNext) {
      var heroPrimaryBtn = btn(focusPrimaryLabel(focusNext), function () {
        openTask(focusNext, { enterFocus: !StudyFlow.done(focusNext) });
      }, true);
      heroPrimaryBtn.classList.add('nav-hero-cta');
      heroPrimaryBtn.setAttribute('data-kbd', 'Enter');

      var heroButtons = [heroPrimaryBtn];
      if (last && !lastDone) {
        var resumeLastBtn = btn('继续上次学习', function () { resume(last); }, false);
        resumeLastBtn.classList.add('nav-hero-secondary');
        if (last.title) resumeLastBtn.title = '继续未完成课程：' + last.title;
        heroButtons.push(resumeLastBtn);
      } else if (last && lastDone) {
        var secondaryBtn = btn('回看上次课程', function () { resume(last); }, false);
        secondaryBtn.classList.add('nav-hero-secondary');
        heroButtons.push(secondaryBtn);
      }

      var nextPrefix = '接下来 · ';
      if (afterNext) {
        if (focusNext.focusBlock && afterNext.focusBlock && focusNext.focusBlock.id === afterNext.focusBlock.id) {
          if (StudyFlow.isReview(focusNext) && !StudyFlow.isReview(afterNext)) nextPrefix = '同科衔接新课 · ';
          else if (StudyFlow.isReview(focusNext) && StudyFlow.isReview(afterNext)) nextPrefix = '同科下一节复习 · ';
          else nextPrefix = '同科连堂下一节 · ';
        } else if (focusNext.focusBlock && afterNext.focusBlock && focusNext.subject !== afterNext.subject) {
          nextPrefix = '本块后换科 · ';
        }
      }
      var previewBtn = afterNext ? h('span.nav-next-preview', {
        role: 'button',
        tabindex: '0',
        'aria-label': '定位下一项：' + name(afterNext.subject) + ' · ' + afterNext.title,
        text: nextPrefix + name(afterNext.subject) + ' · ' + afterNext.title + ' ›',
        onclick: function () { jumpToTask(afterNext.id); },
        onkeydown: function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            jumpToTask(afterNext.id);
          }
        }
      }) : null;

      return h('section.today-focus.nav-hero-card', { 'data-subject': focusNext.subject }, [
        h('div.nav-hero-top', [
          h('p.nav-hero-eyebrow', { text: StudyFlow.started(focusNext) ? '继续进行' : '下一步' }),
          previewBtn
        ]),
        h('div.nav-hero-meta', [
          subjPill(focusNext.subject),
          h('span.nav-pill', { text: heroTaskBadge(focusNext) }),
          h('span.nav-duration', [
            h('span.nav-clock-ico', { 'aria-hidden': 'true' }),
            '约 ' + (focusNext.minutes || 20) + ' 分钟'
          ])
        ]),
        h('h2', { text: focusNext.title }),
        h('p.nav-hero-reason', { text: focusNext.reason || '按一轮专题顺序推进' }),
        h('div.nav-hero-bottom', [
          h('div.nav-goal-box', [
            h('span.nav-goal-label', { text: '本课目标' }),
            h('p.nav-goal-text', { text: focusNext.objective || '理解本课核心概念并完成配套练习。' })
          ]),
          h('div.nav-hero-actions', heroButtons)
        ])
      ]);
    }

    var lastTarget = last ? resumeTarget(last) : null;
    var activeResume = (last && !lastDone) ? last : null;
    var completedLast = (last && lastDone) ? last : null;
    var heroLabel = activeResume ? '继续上次学习' : completedLast ? '回看上次课程' : '打开课程库';
    var heroAction = function () {
      if (last) resume(last);
      else App.go('courses');
    };
    var fallbackPrimary = btn(heroLabel, heroAction, true);
    fallbackPrimary.classList.add('nav-hero-cta');
    fallbackPrimary.setAttribute('data-kbd', 'Enter');

    var heroSubj = (lastTarget && Subjects.registry[lastTarget.subject] && lastTarget.subject) ||
      (last && Subjects.registry[last.subject] && last.subject) ||
      Subjects.active() || 'english';
    var curPlan = (global.StudyFlow && typeof StudyFlow.plan === 'function') ? StudyFlow.plan() : null;
    var shortBudgetEmpty = !activeResume && !completedLast && !allDone &&
      !!(curPlan && Array.isArray(curPlan.items) && curPlan.items.length === 0 && Number(curPlan.minutes) > 0);
    var heroTitle = activeResume
      ? (last.title || (lastTarget && lastTarget.title) || '上次学习内容')
      : completedLast
        ? (allDone ? '今日已全部完成，可以回看刚学完的内容' : '上次学习已完成，可以回看课程内容')
        : allDone
          ? '今日已全部完成'
          : shortBudgetEmpty
            ? ('当前 ' + curPlan.minutes + ' 分钟放不下一整项任务')
            : '今天暂无待做安排';
    var heroReason = activeResume
      ? '你在课程库还有未学完的内容，可以直接接着上次的位置往下推进。'
      : completedLast
        ? '点击“回看上次课程”回到刚才学完的页面，或到课程库按专题自主加学。'
        : shortBudgetEmpty
          ? '这段时间不够完整推进一整课。可以调长今日可用时间，或直接打开课程库挑一节先看核心讲解。'
          : '在右侧选择学科与今日学习时长，点击“按这个时间安排”生成任务。';
    var heroStatusPill = activeResume
      ? '进行中'
      : (completedLast || allDone ? '已完成' : (shortBudgetEmpty ? '时长偏短' : '待安排'));
    var heroSuggestText = activeResume
      ? '先完成这节未闭环课程，再回看错题或进入专题复习。'
      : shortBudgetEmpty
        ? '把今日时长调到 20 分钟以上即可排入任务，或先去课程库按专题自主推进。'
        : '保持节奏，明天系统会自动安排到期复习与新课推进。';

    return h('section.today-focus.nav-hero-card', { 'data-subject': heroSubj }, [
      h('div.nav-hero-top', [
        h('p.nav-hero-eyebrow', { text: activeResume ? '待续课程' : '今日状态' })
      ]),
      h('div.nav-hero-meta', [
        subjPill(heroSubj),
        h('span.nav-pill', { text: heroStatusPill })
      ]),
      h('h2', { text: heroTitle }),
      h('p.nav-hero-reason', { text: heroReason }),
      h('div.nav-hero-bottom', [
        h('div.nav-goal-box', [
          h('span.nav-goal-label', { text: '建议' }),
          h('p.nav-goal-text', { text: heroSuggestText })
        ]),
        h('div.nav-hero-actions', [fallbackPrimary])
      ])
    ]);
  }

  function renderTodayProgress(allItems, doneCount, doneMinutes, totalMinutes, onFilterRefresh) {
    var totalCount = allItems.length;
    var pct = totalCount ? Math.round(doneCount / totalCount * 100) : 0;
    var remainCount = totalCount - doneCount;
    var remainMinutes = Math.max(0, totalMinutes - doneMinutes);
    var refresh = typeof onFilterRefresh === 'function' ? onFilterRefresh : function () { App.rerender(); };

    var ring = setRingPct(h('div.nav-ring', [
      h('span.nav-ring-val', { text: pct + '%' }),
      h('span.nav-ring-lbl', { text: '完成率' })
    ]), pct);

    var order = subjectOrder();
    var minsBySubj = {};
    order.forEach(function (sid) { minsBySubj[sid] = 0; });
    allItems.forEach(function (item) {
      if (minsBySubj[item.subject] != null) minsBySubj[item.subject] += (item.minutes || 0);
    });
    var sumMins = order.reduce(function (n, sid) { return n + minsBySubj[sid]; }, 0);

    var distSegs = sumMins ? order.filter(function (sid) {
      return minsBySubj[sid] > 0;
    }).map(function (sid) {
      return withSubjColor(h('span.nav-dist-seg', {
        'data-subject': sid,
        title: name(sid) + ' ' + minsBySubj[sid] + ' 分钟',
        style: { width: (minsBySubj[sid] / sumMins * 100).toFixed(2) + '%' }
      }), sid);
    }) : [];

    var legendBtns = order.map(function (sid) {
      var active = todayFilter === sid;
      return withSubjColor(h('button.nav-legend-btn' + (active ? '.is-active' : ''), {
        type: 'button',
        'data-subject': sid,
        'aria-pressed': active ? 'true' : 'false',
        onclick: function () {
          todayFilter = (todayFilter === sid ? '' : sid);
          refresh();
        }
      }, [
        h('span.nav-legend-dot', { 'aria-hidden': 'true' }),
        name(sid) + ' ' + minsBySubj[sid] + 'm'
      ]), sid);
    });

    var currentPlan = StudyFlow.plan();
    var budget = currentPlan && currentPlan.budget;
    return h('section.nav-card.nav-progress-card', [
      h('div.nav-card-head', [
        h('h3.nav-card-title', { text: '今日进度' }),
        h('span.nav-card-sub', { text: doneCount + ' / ' + totalCount + ' 项' })
      ]),
      h('div.nav-progress-body', [
        ring,
        h('div.nav-progress-stats', [
          h('div', [
            h('div.nav-stat-lbl', { text: '已完成课时（估算）' }),
            h('div.nav-stat-val', [
              String(doneMinutes),
              h('span.nav-stat-unit', { text: '/ ' + totalMinutes + ' 分钟' })
            ])
          ]),
          h('div', [
            h('div.nav-stat-lbl', { text: '剩余待做' }),
            h('div.nav-stat-val', [
              String(remainCount),
              h('span.nav-stat-unit', { text: '项 · 约 ' + remainMinutes + ' 分钟' })
            ])
          ])
        ])
      ]),
      h('div.nav-dist-bar', distSegs),
      h('div.nav-dist-legend', legendBtns),
      budget && totalMinutes > budget ? h('p.nav-budget-notice.nav-control-foot', {
        role: 'status',
        text: '今天设了 ' + budget + ' 分钟。保留的任务合计约 ' + totalMinutes + ' 分钟，超过预算 ' + (totalMinutes - budget) + ' 分钟。进度已保留。'
      }) : null
    ]);
  }

  function renderTodayQuickStrip() {
    var dueLen = dueCourses().length;
    var revTotal = dueLen;
    var remLen = Remediation.due().length;
    var remPendingLen = Remediation.list().filter(Remediation.pending).length;
    var doubtsLen = (global.StudySupport && StudySupport.allDoubts) ? StudySupport.allDoubts().length : 0;
    var hubBadge = remLen + doubtsLen;
    var wbTotal = global.Wrongbook ? Wrongbook.counts().total : 0;
    var stars = totalStarCounts();

    function tile(opts) {
      return h('button.nav-quick-tile' + (opts.warn ? '.is-warn' : ''), {
        type: 'button',
        onclick: opts.onclick
      }, [
        h('span.nav-qt-icon.' + opts.iconCls, { text: opts.icon, 'aria-hidden': 'true' }),
        h('span.nav-qt-body', [
          h('span.nav-qt-title', { style: { display: 'block' }, text: opts.title }),
          h('span.nav-qt-sub', { style: { display: 'block' }, text: opts.sub })
        ]),
        opts.badge ? h('span.nav-qt-badge.' + opts.badgeCls, { text: opts.badge }) : null,
        h('span.nav-qt-arrow', { text: '›', 'aria-hidden': 'true' })
      ]);
    }

    var revSub = dueLen ? (dueLen + ' 门课程已到间隔复习日') : '暂无到期课程复习';

    var hubSubParts = [];
    if (remLen) hubSubParts.push(remLen + ' 项到期补习重测');
    else if (remPendingLen) hubSubParts.push(remPendingLen + ' 项待处理补习');
    if (doubtsLen) hubSubParts.push(doubtsLen + ' 处原文标疑');
    var hubSub = hubSubParts.length
      ? hubSubParts.join(' · ')
      : (wbTotal ? '错题本共 ' + wbTotal + ' 题 · 暂无待补习' : '错题补习重测与读课原文标疑');

    var tiles = [
      tile({
        icon: '↻',
        iconCls: 'is-info',
        title: '待复习',
        sub: revSub,
        badge: revTotal ? String(revTotal) : '',
        badgeCls: 'is-info',
        onclick: function () { App.go('reviewQueue'); }
      }),
      tile({
        icon: '!',
        iconCls: 'is-warn',
        title: '疑惑与错题',
        sub: hubSub,
        badge: hubBadge ? String(hubBadge) : '',
        badgeCls: 'is-warn',
        warn: remLen > 0,
        onclick: function () {
          App.go((remLen === 0 && remPendingLen === 0 && doubtsLen > 0) ? 'studyDoubts' : 'remediation');
        }
      }),
      tile({
        icon: '★',
        iconCls: 'is-gold',
        title: '掌握度星图',
        sub: '已点亮 ' + stars.lit + ' / ' + stars.active + ' 颗星 · 查看薄弱知识点',
        badge: '',
        badgeCls: 'is-info',
        onclick: function () { openStarMap(); }
      })
    ];

    return h('div.nav-quick-strip.is-cols-3', tiles);
  }

  function renderTodayTasks(allItems, focusNext, onFilterRefresh) {
    var refresh = typeof onFilterRefresh === 'function' ? onFilterRefresh : function () { App.rerender(); };
    var undoneTotal = allItems.filter(function (x) { return !StudyFlow.done(x); }).length;
    var doneTotal = allItems.length - undoneTotal;

    var segModes = h('div.nav-seg', [
      h('button.nav-seg-btn' + (todayMode === 'all' ? '.is-active' : ''), {
        type: 'button',
        'aria-pressed': todayMode === 'all' ? 'true' : 'false',
        text: '全部 (' + allItems.length + ')',
        onclick: function () { todayMode = 'all'; refresh(); }
      }),
      h('button.nav-seg-btn' + (todayMode === 'todo' ? '.is-active' : ''), {
        type: 'button',
        'aria-pressed': todayMode === 'todo' ? 'true' : 'false',
        text: '未完成 (' + undoneTotal + ')',
        onclick: function () { todayMode = 'todo'; refresh(); }
      }),
      h('button.nav-seg-btn' + (todayMode === 'done' ? '.is-active' : ''), {
        type: 'button',
        'aria-pressed': todayMode === 'done' ? 'true' : 'false',
        text: '已完成 (' + doneTotal + ')',
        onclick: function () { todayMode = 'done'; refresh(); }
      })
    ]);

    var order = subjectOrder();
    var subjCounts = {};
    order.forEach(function (sid) { subjCounts[sid] = 0; });
    allItems.forEach(function (item) {
      if (subjCounts[item.subject] != null) subjCounts[item.subject] += 1;
    });

    var filterSelect = h('select.nav-sr-only', {
      'aria-label': '筛选今日任务',
      onchange: function () {
        todayFilter = this.value;
        refresh();
      }
    }, [h('option', { value: '', text: '全部学科' })].concat(order.map(function (sid) {
      return h('option', { value: sid, text: name(sid) });
    })));
    filterSelect.value = todayFilter;

    var filterChips = [
      h('button.nav-chip' + (!todayFilter ? '.is-active' : ''), {
        type: 'button',
        'aria-pressed': !todayFilter ? 'true' : 'false',
        text: '全部 (' + allItems.length + ')',
        onclick: function () { todayFilter = ''; refresh(); }
      })
    ].concat(order.map(function (sid) {
      var active = todayFilter === sid;
      return withSubjColor(h('button.nav-chip' + (active ? '.is-active' : ''), {
        type: 'button',
        'data-subject': sid,
        'aria-pressed': active ? 'true' : 'false',
        text: name(sid) + ' (' + subjCounts[sid] + ')',
        onclick: function () {
          todayFilter = (todayFilter === sid ? '' : sid);
          refresh();
        }
      }), sid);
    }));
    filterChips.push(filterSelect);

    var filtered = allItems.filter(function (item) {
      if (todayFilter && item.subject !== todayFilter) return false;
      var isDone = StudyFlow.done(item);
      if (todayMode === 'todo' && isDone) return false;
      if (todayMode === 'done' && !isDone) return false;
      return true;
    });

    var hasIntegratedBlocks = allItems.some(function (x) { return x && x.focusBlock && StudyFlow.isReview(x); });
    var groupsSpec = hasIntegratedBlocks
      ? [
        { key: 'remedy', titleCls: 'is-warn', title: '先清疑惑', desc: '试卷补习与物理独立检测' },
        { key: 'study', titleCls: 'is-accent', title: '按学科推进', desc: '以旧带新 · 本学科复习紧接同科新课，' + (subjectOrder().length > 5 ? '六科' : '五科') + '卡点优先与文理交替' }
      ]
      : [
        { key: 'remedy', titleCls: 'is-warn', title: '先清疑惑', desc: '试卷补习与物理独立检测' },
        { key: 'review', titleCls: 'is-info', title: '到期复习', desc: '同科复习相邻 · 按课号正序重做错题并换新题检验' },
        { key: 'new', titleCls: 'is-accent', title: '新课推进', desc: '深度专注连堂块（约 45–60 分钟/块，' + (subjectOrder().length > 5 ? '六科' : '五科') + '文理交替减少切换损耗）' }
      ];

    var grouped = hasIntegratedBlocks ? { remedy: [], study: [] } : { remedy: [], review: [], new: [] };
    filtered.forEach(function (item) {
      var gk = taskGroupKey(item);
      if (hasIntegratedBlocks) {
        grouped[gk === 'remedy' ? 'remedy' : 'study'].push(item);
      } else {
        grouped[gk].push(item);
      }
    });

    function buildFocusBlockBar(item, visibleList) {
      var fb = item.focusBlock;
      var blockPeers = allItems.filter(function (x) {
        return x && x.focusBlock && x.focusBlock.id === fb.id && x.subject === item.subject;
      });
      if (!blockPeers.length) blockPeers = [item];
      var visiblePeers = Array.isArray(visibleList)
        ? visibleList.filter(function (x) { return x && x.focusBlock && x.focusBlock.id === fb.id && x.subject === item.subject; })
        : blockPeers;
      if (!visiblePeers.length) visiblePeers = blockPeers;
      var firstUndone = null;
      var totalMins = 0, revCount = 0, newCount = 0;
      for (var bp = 0; bp < blockPeers.length; bp++) {
        var peer = blockPeers[bp];
        totalMins += (peer.minutes || 0);
        if (StudyFlow.isReview(peer)) revCount += 1;
        else newCount += 1;
        if (!firstUndone && !StudyFlow.done(peer)) firstUndone = peer;
      }
      var visibleMins = visiblePeers.reduce(function (n, x) { return n + (x.minutes || 0); }, 0);
      var blockDone = blockPeers.length > 0 && !firstUndone;
      var activeId = (StudyFlow.activeFocusBlockId && StudyFlow.activeFocusBlockId()) ||
        (focusNext && focusNext.focusBlock && focusNext.focusBlock.id) || '';
      var isPriority = !blockDone && activeId === fb.id;
      var modLabel = fb.modality === 'quant' ? '理科逻辑推导' : fb.modality === 'language' ? '语言输入输出' : fb.modality === 'science' ? '实验原理识记' : '专题推进';
      var isRegularTier = fb.tier === 'regular' || (!fb.tier && !blockPeers.some(function (x) { return StudyFlow.isAiPrepared && StudyFlow.isAiPrepared(x); }));
      var blockMode = (revCount > 0 && newCount > 0) ? 'review-to-new' : (revCount > 0 ? 'review-only' : 'new-only');
      var titleDesc;
      var tagText;
      var displayMins = totalMins;
      if (visiblePeers.length < blockPeers.length && (todayMode === 'todo' || todayMode === 'done')) {
        titleDesc = (todayMode === 'todo' ? '剩余 ' : '已完成 ') + visiblePeers.length + '/' + blockPeers.length + ' 节';
        displayMins = visibleMins;
        tagText = blockDone ? '已完成' : (isRegularTier ? ('常规 · ' + modLabel) : blockMode === 'review-to-new' ? ('以旧带新 · ' + modLabel) : blockMode === 'review-only' ? ('复习巩固 · ' + modLabel) : modLabel);
      } else if (blockMode === 'review-to-new') {
        titleDesc = '复习 ' + revCount + ' 节 → 新课 ' + newCount + ' 节';
        tagText = blockDone ? '已完成' : (isRegularTier ? ('常规 · ' + modLabel) : ('以旧带新 · ' + modLabel));
      } else if (blockMode === 'review-only') {
        titleDesc = '复习 ' + revCount + ' 节';
        tagText = blockDone ? '已完成' : (isRegularTier ? ('常规 · ' + modLabel) : ('复习巩固 · ' + modLabel));
      } else {
        titleDesc = (blockPeers.length >= 2 ? ('连堂 ' + blockPeers.length + ' 节') : '单节块');
        tagText = blockDone ? '已完成' : (isRegularTier ? ('常规 · ' + modLabel) : modLabel);
      }
      var barActions = [h('span.nav-focus-block-tag', { text: isPriority ? '当前优先' : tagText })];
      if (!blockDone && firstUndone) {
        if (!isPriority) {
          barActions.push(h('button.nav-block-btn', {
            type: 'button',
            text: '设为优先',
            onclick: function () {
              if (StudyFlow.selectFocusBlock) StudyFlow.selectFocusBlock(fb.id);
              refresh();
            }
          }));
        }
        barActions.push(h('button.nav-block-btn.is-primary', {
          type: 'button',
          text: '开始本块',
          onclick: function () {
            if (StudyFlow.selectFocusBlock) StudyFlow.selectFocusBlock(fb.id, firstUndone.id);
            openTask(firstUndone, { enterFocus: true });
          }
        }));
      }
      return withSubjColor(h('div.nav-focus-block-bar' + (blockDone ? '.is-done' : '') + (isPriority ? '.is-priority' : ''), {
        'data-subject': item.subject,
        'data-block-id': fb.id
      }, [
        h('span.nav-focus-block-dot', { 'aria-hidden': 'true' }),
        h('span.nav-focus-block-title', {
          text: '专注块 ' + fb.index + ' · ' + name(item.subject) + '（' + titleDesc + ' · 约 ' + displayMins + ' 分钟）'
        }),
        h('div.nav-focus-block-actions', barActions)
      ]), item.subject);
    }

    var runningNum = 0;
    var groupEls = [];
    var CIRCLED_NUMS = ['①', '②', '③', '④'];
    var visibleGroups = groupsSpec.filter(function (g) { return grouped[g.key].length > 0; });
    visibleGroups.forEach(function (g, gIdx) {
      var list = grouped[g.key];
      var gDone = list.filter(function (x) { return StudyFlow.done(x); }).length;
      var collapsed = !!collapsedGroups[g.key];
      var allGroupDone = gDone === list.length;
      var groupTitleText = visibleGroups.length > 1
        ? ((CIRCLED_NUMS[gIdx] || String(gIdx + 1)) + ' ' + g.title)
        : g.title;

      var children = [
        h('button.nav-group-head', {
          type: 'button',
          'aria-expanded': collapsed ? 'false' : 'true',
          onclick: function () {
            var wrap = doc.getElementById('todayTasks');
            var prevTop = wrap ? wrap.scrollTop : 0;
            collapsedGroups[g.key] = !collapsedGroups[g.key];
            refresh();
            if (prevTop) {
              var nextWrap = doc.getElementById('todayTasks');
              if (nextWrap) nextWrap.scrollTop = prevTop;
            }
          }
        }, [
          h('span.nav-group-title.' + g.titleCls, [
            groupTitleText,
            h('span.nav-group-desc', { text: ' · ' + g.desc })
          ]),
          h('span.nav-group-meta' + (allGroupDone ? '.is-ok' : ''), {
            text: gDone + '/' + list.length + ' 已完成 · ' + (collapsed ? '展开 ▸' : '收起 ▾')
          })
        ])
      ];

      if (!collapsed) {
        var lastBlockKey = '';
        var shownEarlierDoneBar = false;
        list.forEach(function (item) {
          if ((g.key === 'new' || g.key === 'study') && !todayFilter) {
            var curBlockKey = item.focusBlock ? (item.focusBlock.id + '::' + item.subject) : '';
            if (curBlockKey && curBlockKey !== lastBlockKey) {
              lastBlockKey = curBlockKey;
              children.push(buildFocusBlockBar(item, list));
            } else if (g.key === 'study' && !item.focusBlock && !shownEarlierDoneBar && StudyFlow.done(item)) {
              shownEarlierDoneBar = true;
              children.push(h('div.nav-focus-block-bar.is-done', [
                h('span.nav-focus-block-dot', { 'aria-hidden': 'true' }),
                h('span.nav-focus-block-title', { text: '稍早已完成记录' }),
                h('span.nav-focus-block-tag', { text: '进度已保留' })
              ]));
            }
          }
          runningNum += 1;
          children.push(taskRow(item, focusNext, runningNum));
        });
      }
      groupEls.push(h('section.today-task-group', children));
    });

    if (!groupEls.length) {
      var emptyTitle = '今天还没有生成学习安排';
      var emptyDesc = '在右侧调整好时间后点“按这个时间安排”。';
      if (allItems.length) {
        if (todayMode === 'done') {
          emptyTitle = todayFilter ? name(todayFilter) + '还没有已完成的任务' : '今天还没有已完成的任务';
          emptyDesc = '完成任意一项任务后会显示在这里，也可以切换回“全部”查看待做内容。';
        } else if (todayMode === 'todo' && !todayFilter && undoneTotal === 0) {
          emptyTitle = '今天的任务已全部完成';
          emptyDesc = '可以切换到“已完成”或“全部”随时回看刚学完的内容。';
        } else {
          emptyTitle = '当前筛选条件下没有待显示的项';
          emptyDesc = '可以切换为“全部”或清空学科筛选。';
        }
      }
      groupEls.push(UI.empty(
        '✓',
        emptyTitle,
        emptyDesc,
        allItems.length ? btn('显示全部任务', function () {
          todayFilter = '';
          todayMode = 'all';
          refresh();
        }) : null
      ));
    }

    return h('section.nav-card.nav-tasks-card', [
      h('div.nav-tasks-head', [
        h('div', [
          h('h2.nav-card-title', { text: '今天的任务' }),
          h('p.nav-tasks-sub', { text: '先补习与复习，再按专题推进新课' })
        ]),
        segModes
      ]),
      h('div.nav-subj-filter-row', filterChips),
      h('div#todayTasks', groupEls)
    ]);
  }

  function renderTodayControls(plan, saved) {
    if (controlDetailsOpen === null) {
      controlDetailsOpen = !(global.innerWidth && global.innerWidth < 768);
    }

    function applyToday(mode) {
      var mins = clamp(minutesInput.value || todayDraft.minutes, 5, 960);
      todayDraft.minutes = mins;
      if (!todayDraft.subjects.length) {
        UI.toast('请至少保留一个学科再生成安排');
        return;
      }
      if (U.notify(StudyFlow.setTodayBudget(mins, {
        mode: mode, subjects: todayDraft.subjects.slice(), weights: Object.assign({}, todayDraft.weights)
      }))) {
        todayDraft = null;
        todayFilter = '';
        todayMode = 'all';
        collapsedGroups = {};
        App.rerender();
      }
    }
    var applyBtn = btn('按这个时间安排', function () { applyToday('normal'); }, true);
    applyBtn.classList.add('nav-apply-btn');

    var minOnlyBtn = btn('今天只做必做项', function () { applyToday('minimum'); }, false);
    minOnlyBtn.classList.add('nav-min-btn');

    var presetBtns = [];
    var minutesInput = h('input.nav-minutes-input' + (!customTimeMode && TODAY_PRESET_MINUTES.indexOf(todayDraft.minutes) >= 0 ? '.is-preset-idle' : ''), {
      type: 'number',
      min: 5,
      max: 960,
      step: 5,
      'aria-label': '今天总学习时间',
      value: String(todayDraft.minutes)
    });

    function syncControlUi() {
      var dirty = draftHasChanges(saved);
      applyBtn.classList.toggle('has-changes', dirty);
      var m = clamp(todayDraft.minutes, 5, 960);
      var isPreset = !customTimeMode && TODAY_PRESET_MINUTES.indexOf(m) >= 0;
      minutesInput.classList.toggle('is-preset-idle', isPreset);
      presetBtns.forEach(function (pair) {
        var active = pair.val === 'custom' ? !isPreset : (isPreset && m === pair.val);
        pair.el.classList.toggle('is-active', active);
        pair.el.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    minutesInput.addEventListener('input', function () {
      customTimeMode = true;
      var raw = Number(this.value);
      if (Number.isFinite(raw) && raw > 0) {
        todayDraft.minutes = clamp(raw, 5, 960);
      }
      syncControlUi();
    });

    minutesInput.addEventListener('change', function () {
      var clamped = clamp(this.value || 360, 5, 960);
      this.value = String(clamped);
      todayDraft.minutes = clamped;
      syncControlUi();
    });

    [
      { val: 360, label: '6 小时' },
      { val: 420, label: '7 小时' },
      { val: 480, label: '8 小时' },
      { val: 600, label: '10 小时' },
      { val: 720, label: '12 小时' },
      { val: 'custom', label: '自定义' }
    ].forEach(function (opt) {
      var isPreset = !customTimeMode && TODAY_PRESET_MINUTES.indexOf(todayDraft.minutes) >= 0;
      var active = opt.val === 'custom' ? !isPreset : (isPreset && todayDraft.minutes === opt.val);
      var b = h('button.nav-seg-btn' + (active ? '.is-active' : ''), {
        type: 'button',
        'aria-pressed': active ? 'true' : 'false',
        text: opt.label,
        onclick: function () {
          if (opt.val === 'custom') {
            customTimeMode = true;
            syncControlUi();
            minutesInput.focus();
            if (minutesInput.select) minutesInput.select();
            return;
          }
          customTimeMode = false;
          todayDraft.minutes = opt.val;
          minutesInput.value = String(opt.val);
          applyToday('normal');
        }
      });
      presetBtns.push({ val: opt.val, el: b });
    });

    function stepMinutes(delta) {
      customTimeMode = true;
      var next = clamp(clamp(minutesInput.value || todayDraft.minutes, 5, 960) + delta, 5, 960);
      todayDraft.minutes = next;
      minutesInput.value = String(next);
      syncControlUi();
    }

    var order = subjectOrder();
    var subjLabel = order.length > 5 ? '各科' : '五科';
    var weightRows = order.map(function (sid) {
      var on = todayDraft.subjects.indexOf(sid) >= 0;
      var wRaw = Number(todayDraft.weights[sid] || 1);
      var curW = wRaw >= 3 ? 3 : wRaw === 2 ? 2 : 1;

      var rowEl = withSubjColor(h('div.nav-weight-row' + (on ? '' : '.is-off'), { 'data-subject': sid }), sid);
      var sw = h('button.nav-switch', {
        type: 'button',
        role: 'switch',
        'aria-checked': on ? 'true' : 'false',
        'aria-label': '开启或关闭' + name(sid),
        onclick: function () {
          var idx = todayDraft.subjects.indexOf(sid);
          if (idx >= 0) {
            if (todayDraft.subjects.length <= 1) {
              UI.toast('至少保留一个学科');
              return;
            }
            todayDraft.subjects.splice(idx, 1);
          } else {
            todayDraft.subjects.push(sid);
          }
          var nextOn = todayDraft.subjects.indexOf(sid) >= 0;
          this.setAttribute('aria-checked', nextOn ? 'true' : 'false');
          rowEl.classList.toggle('is-off', !nextOn);
          syncControlUi();
        }
      });

      var segLabels = [];
      var seg = h('div.nav-weight-seg', { role: 'radiogroup', 'aria-label': name(sid) + '学习比重' }, [
        { val: 1, text: '均衡' },
        { val: 2, text: '偏重' },
        { val: 3, text: '重点' }
      ].map(function (opt) {
        var checked = curW === opt.val;
        var radio = h('input', {
          type: 'radio',
          name: 'nav-weight-' + sid,
          value: String(opt.val)
        });
        radio.checked = checked;
        var lbl = h('label.nav-weight-opt' + (checked ? '.is-active' : ''), [radio, opt.text]);
        radio.addEventListener('change', function () {
          todayDraft.weights[sid] = opt.val;
          segLabels.forEach(function (pair) {
            pair.lbl.classList.toggle('is-active', pair.val === opt.val);
          });
          syncControlUi();
        });
        segLabels.push({ val: opt.val, lbl: lbl });
        return lbl;
      }));

      rowEl.appendChild(sw);
      rowEl.appendChild(h('span.nav-subj-dot', { 'aria-hidden': 'true' }));
      rowEl.appendChild(h('span.nav-subj-name', { text: name(sid) }));
      rowEl.appendChild(seg);
      return rowEl;
    });

    syncControlUi();

    var detailsEl = h('details.nav-control-details', {
      ontoggle: function () { controlDetailsOpen = this.open; }
    }, [
      h('summary.nav-control-summary', { text: '调整今日时间与' + subjLabel + '比重' }),
      h('div.nav-panel-label', [
        h('span', { text: plan && plan.mode === 'minimum' ? '今日总时长 · 仅必做' : '今日总时长' }),
        h('span.nav-panel-label-hint', { text: '仅限今天，快捷档即重排' })
      ]),
      h('div.nav-seg.nav-time-seg', presetBtns.map(function (x) { return x.el; })),
      h('div.nav-minutes-row', [
        h('label.nav-minutes-display', [
          '合计',
          minutesInput,
          '分钟'
        ]),
        h('div.nav-step-group', [
          h('button.nav-step-btn', { type: 'button', text: '-30', onclick: function () { stepMinutes(-30); } }),
          h('button.nav-step-btn', { type: 'button', text: '+30', onclick: function () { stepMinutes(30); } })
        ])
      ]),
      h('div.nav-panel-label', [
        h('span', { text: subjLabel + '开关与比重' }),
        h('span.nav-panel-label-hint', { text: '改完点下方重排' })
      ]),
      h('div.nav-weight-list', weightRows),
      h('div.nav-control-actions', [applyBtn, minOnlyBtn]),
      h('p.nav-control-foot', { text: '重排保留已开始和已完成的任务。明天恢复常用安排，可在设置里修改。' })
    ]);
    detailsEl.open = !!controlDetailsOpen;

    return h('section.nav-card.nav-control-card', [detailsEl]);
  }

  function renderTodayWeekCard() {
    var m = StudyFlow.metrics();
    var weekDays = Array.isArray(m.weekDays) && m.weekDays.length
      ? m.weekDays
      : (StudyFlow.activityDays ? StudyFlow.activityDays(7).days : []);

    var bars = weekDays.map(function (d, idx) {
      var isToday = idx === weekDays.length - 1;
      var lv = d.level || 0;
      var pipCls = 'div.nav-week-pip' + (d.count > 0 ? '.is-active' : '') + (isToday ? '.is-today' : '');
      var dt = new Date(d.date + 'T00:00:00Z');
      var dayLbl = isToday ? '今' : ('周' + WEEKDAY_CHAR[isNaN(dt.getTime()) ? 0 : dt.getUTCDay()]);
      return h('div.nav-week-day', [
        h(pipCls, {
          'data-level': String(lv),
          title: d.date + ' · ' + d.count + ' 次学习记录'
        }),
        h('span.nav-week-lbl', { text: dayLbl })
      ]);
    });

    return h('section.nav-card.nav-week-card', [
      h('div.nav-card-head', [
        h('h3.nav-card-title.sm', { text: '近 7 天' }),
        h('span.nav-card-sub', { text: '实际活跃与作答' })
      ]),
      h('div.nav-week-kpis', [
        h('div', [
          h('div.nav-wk-val', [String(m.studyDays), h('span.nav-wk-unit', { text: '/7 天' })]),
          h('div.nav-wk-lbl', { text: '有记录天数' })
        ]),
        h('div', [
          h('div.nav-wk-val' + (m.taskRate !== null && m.taskRate >= 80 ? '.is-ok' : ''), {
            text: m.taskRate !== null ? m.taskRate + '%' : '—'
          }),
          h('div.nav-wk-lbl', { text: '任务完成率' })
        ]),
        h('div', [
          h('div.nav-wk-val' + (m.accuracy !== null && m.accuracy >= 70 ? '.is-ok' : ''), [
            m.accuracy !== null ? m.accuracy + '%' : '—',
            m.answers ? h('span.nav-wk-unit', { text: ' (' + m.answers + '题)' }) : null
          ]),
          h('div.nav-wk-lbl', { text: '首答正确率' })
        ])
      ]),
      h('div.nav-week-bars', bars)
    ]);
  }

  function renderTodayFiveCard() {
    var order = subjectOrder();
    var cards = order.map(function (sid) {
      var list = courseItems(sid);
      var statusById = Object.create(null);
      var done = 0;
      for (var i = 0; i < list.length; i++) {
        var cid = list[i].id;
        var st = Subjects.progress(sid, cid, 'lessons');
        statusById[cid] = st;
        if (st === 'done') done += 1;
      }
      var total = list.length;
      var pct = total ? Math.round(done / total * 100) : 0;
      var nxt = '';
      var cur = global.UNIFIED_LESSONS && UNIFIED_LESSONS.curriculum && UNIFIED_LESSONS.curriculum[sid];
      var seq = (cur && Array.isArray(cur.order) && cur.order.length) ? cur.order : list.map(function (c) { return c.id; });
      for (var j = 0; j < seq.length; j++) {
        var id = seq[j];
        var prog = statusById[id];
        if (prog === undefined) {
          if (sid === 'english' && !Engine.dailyKnowledgeEnabled(id)) continue;
          prog = Subjects.progress(sid, id, 'lessons');
        }
        if (prog !== 'done') {
          var card = Subjects.card(sid, id);
          nxt = (card && (card.nameCn || card.title)) || id;
          break;
        }
      }
      var pathBtn = btn('查看路径 ›', function () {
        library.subject = sid;
        library.module = '';
        library.q = '';
        library.chapterId = '';
        library.page = 1;
        Subjects.select(sid);
        App.go('courses');
      }, false);

      return withSubjColor(h('article.subject-progress', { 'data-subject': sid }, [
        h('div.nav-five-head', [
          h('h3', { text: name(sid) }),
          h('span.nav-five-count', { text: done + ' / ' + total })
        ]),
        progressBar(pct, '', total > 0 && done === total),
        h('p.nav-five-next', { text: nxt ? '下一课：' + nxt : '本轮已全部学完' }),
        pathBtn
      ]), sid);
    });

    var overviewStyle = (order.length > 5 && (!global.innerWidth || global.innerWidth > 1080))
      ? { gridTemplateColumns: 'repeat(' + order.length + ', minmax(0, 1fr))' }
      : undefined;

    return h('section.nav-card.nav-five-card', [
      h('div.nav-card-head', [
        h('h3.nav-card-title', { text: (order.length > 5 ? '各科' : '五科') + '一轮进度' }),
        h('button.nav-link-pill', {
          type: 'button',
          text: '进入课程库 ›',
          onclick: function () { App.go('courses'); }
        })
      ]),
      h('div.subject-overview', overviewStyle ? { style: overviewStyle } : null, cards)
    ]);
  }

  var todayNotesSaveTimer = null;
  var pendingNotesFlush = null;
  var notesUnloadBound = false;

  function flushPendingTodayNotes() {
    var fn = pendingNotesFlush;
    pendingNotesFlush = null;
    if (todayNotesSaveTimer) {
      global.clearTimeout(todayNotesSaveTimer);
      todayNotesSaveTimer = null;
    }
    if (typeof fn === 'function') {
      try { fn(); } catch (e) {}
    }
  }

  function ensureNotesUnloadHook() {
    if (notesUnloadBound || !global.addEventListener) return;
    notesUnloadBound = true;
    global.addEventListener('pagehide', flushPendingTodayNotes);
    global.addEventListener('beforeunload', flushPendingTodayNotes);
  }
  ensureNotesUnloadHook();

  function readTodayFocusNotes() {
    if (global.FocusMode && typeof FocusMode.readNotes === 'function') {
      return FocusMode.readNotes();
    }
    var s = global.Store && typeof Store.get === 'function' ? Store.get() : null;
    var ui = s && s.ui && typeof s.ui === 'object' ? s.ui : null;
    var fn = ui && ui.focusNotes && typeof ui.focusNotes === 'object' && !Array.isArray(ui.focusNotes) ? ui.focusNotes : null;
    return {
      text: fn && typeof fn.text === 'string' ? fn.text : '',
      items: fn && Array.isArray(fn.items) ? fn.items.slice() : [],
      updatedAt: fn && typeof fn.updatedAt === 'string' ? fn.updatedAt : ''
    };
  }

  function renderTodayFocusNotesCard() {
    var notes = readTodayFocusNotes();
    var hasItems = Array.isArray(notes.items) && notes.items.length > 0;
    var hasText = !!(notes.text && notes.text.trim());
    if (!hasItems && !hasText) return null;

    var statusEl = h('span.nav-focus-notes-meta', {
      text: notes.updatedAt ? ('记录于 ' + formatShortDate(notes.updatedAt)) : '已保存在本机'
    });

    function commitTodayNotes(nextText, nextItems, customMsg) {
      if (todayNotesSaveTimer) {
        global.clearTimeout(todayNotesSaveTimer);
        todayNotesSaveTimer = null;
      }
      pendingNotesFlush = null;
      var res;
      if (global.FocusMode && typeof FocusMode.saveNotes === 'function') {
        res = FocusMode.saveNotes(nextText, nextItems, customMsg);
      } else {
        var curStore = Store.get();
        if (!curStore.ui || typeof curStore.ui !== 'object') curStore.ui = {};
        var prev = readTodayFocusNotes();
        curStore.ui.focusNotes = {
          text: nextText !== undefined ? String(nextText || '') : prev.text,
          items: nextItems !== undefined ? nextItems : prev.items,
          updatedAt: new Date().toISOString()
        };
        res = Store.save(true, { draftOnly: true });
      }
      if (statusEl && statusEl.isConnected !== false) {
        var okLabel = customMsg || '已保存到本机';
        if (res && res.ok === false) {
          statusEl.textContent = '尚未保存：' + (res.error || '请检查本机存储');
        } else if (res && res.pending && typeof Store.onWriteSettled === 'function') {
          statusEl.textContent = '正在保存到本机…';
          var wSeq = res.seq;
          Store.onWriteSettled(wSeq, function (st) {
            if (!statusEl || statusEl.isConnected === false) return;
            if (typeof Store.writeSeq === 'function' && Store.writeSeq() !== wSeq) return;
            statusEl.textContent = (!st || !st.ok || st.pending) ? ('尚未保存：' + ((st && st.error) || '请检查本机存储')) : okLabel;
          });
        } else {
          statusEl.textContent = okLabel;
        }
      }
    }

    var ta = h('textarea.nav-focus-notes-textarea', {
      rows: hasItems ? 2 : 3,
      maxlength: 4000,
      'aria-label': '专注便签',
      placeholder: '补充自由便签…'
    });
    ta.value = notes.text || '';

    var itemsEl = null;
    if (hasItems) {
      itemsEl = h('div.nav-focus-items', notes.items.map(function (it) {
        var cb = h('input.nav-focus-item-cb', {
          type: 'checkbox',
          checked: !!it.done,
          'aria-label': '标记「' + it.text + '」已处理',
          onchange: function () {
            var latest = readTodayFocusNotes();
            var updated = latest.items.map(function (row) {
              if (row && row.id === it.id) return Object.assign({}, row, { done: !!cb.checked });
              return row;
            });
            commitTodayNotes(ta.value, updated, cb.checked ? '已标记处理' : '已恢复');
            App.rerender();
          }
        });
        return h('div.nav-focus-item' + (it.done ? '.is-done' : ''), [
          h('label.nav-focus-item-label', [
            cb,
            h('span.nav-focus-item-text', { text: it.text })
          ]),
          h('button.nav-focus-item-del', {
            type: 'button',
            title: '移除这条闪念',
            'aria-label': '移除闪念',
            text: '×',
            onclick: function () {
              var latest = readTodayFocusNotes();
              var updated = latest.items.filter(function (row) { return row && row.id !== it.id; });
              commitTodayNotes(ta.value, updated, '已移除闪念');
              App.rerender();
            }
          })
        ]);
      }));
    }

    ta.addEventListener('input', function () {
      statusEl.textContent = '正在保存…';
      if (todayNotesSaveTimer) global.clearTimeout(todayNotesSaveTimer);
      var flushFn = function () {
        var curVal = ta.value;
        commitTodayNotes(curVal, undefined, String(curVal || '').trim() ? '已保存到本机' : '已保存');
      };
      pendingNotesFlush = flushFn;
      var myTimer = null;
      myTimer = global.setTimeout(function () {
        if (ta.isConnected === false) {
          if (todayNotesSaveTimer === myTimer) todayNotesSaveTimer = null;
          if (pendingNotesFlush === flushFn) pendingNotesFlush = null;
          return;
        }
        if (todayNotesSaveTimer === myTimer) todayNotesSaveTimer = null;
        if (pendingNotesFlush === flushFn) pendingNotesFlush = null;
        flushFn();
      }, 300);
      todayNotesSaveTimer = myTimer;
    });
    ta.addEventListener('blur', function () {
      if (todayNotesSaveTimer || pendingNotesFlush) {
        var curVal = ta.value;
        commitTodayNotes(curVal, undefined, String(curVal || '').trim() ? '已保存到本机' : '已保存');
      }
    });

    var clearBtn = btn('清空便签', function () {
      commitTodayNotes('', [], '已清空并保存');
      if (global.UI && UI.toast) UI.toast('已清空专注便签');
      App.rerender();
    }, false);
    clearBtn.classList.add('sm');

    var pendingCount = notes.items.filter(function (x) { return x && !x.done; }).length;
    return h('section.nav-card.nav-focus-notes-card', [
      h('div.nav-card-head', [
        h('h3.nav-card-title.sm', { text: '专注便签' }),
        h('span.nav-card-sub', {
          text: pendingCount > 0 ? ('还有 ' + pendingCount + ' 条闪念待处理') : '专注时随手记下的提醒'
        })
      ]),
      itemsEl,
      ta,
      h('div.nav-focus-notes-foot', [statusEl, clearBtn])
    ]);
  }

  function renderTodayChineseDrillCard(allItems) {
    if (!Subjects.registry || !Subjects.registry.chinese || !Subjects.registry.chinese.enabled) return null;
    var cc = global.CHINESE_CONTENT;
    var byMod = cc && cc.roadmap && cc.roadmap.by_module;
    if (!byMod) return null;
    var targetKid = '';
    var targetTitle = '';
    var chiToday = (allItems || []).find(function (it) { return it && it.subject === 'chinese' && it.kid; });
    if (chiToday) {
      targetKid = chiToday.kid;
      targetTitle = chiToday.title || '';
    } else if (global.SubjectLearning && SubjectLearning.get('chinese')) {
      var chiApi = SubjectLearning.get('chinese');
      var nextChi = chiApi.next && chiApi.next();
      if (nextChi) { targetKid = nextChi.id; targetTitle = nextChi.title || ''; }
    }
    var card = targetKid ? Subjects.card('chinese', targetKid) : null;
    var modKey = (card && card.module) || 'ANCIENT';
    var modEntry = byMod[modKey] || byMod.LOGIC || byMod.ANCIENT;
    if (!modEntry || !modEntry.pair) return null;
    var pair = modEntry.pair;
    var ids = Array.isArray(pair.item_ids) ? pair.item_ids.slice() : [];
    var wbDrafts = (Store.get() && Store.get().chineseWorkbench && Store.get().chineseWorkbench.drafts) || {};
    var chosenId = ids[0] || '';
    var statusCode = 'new';
    var hasNestedVal = function (obj) {
      return !!(obj && typeof obj === 'object' && Object.keys(obj).some(function (k) { return !!obj[k]; }));
    };
    var hasNestedStr = function (obj) {
      return !!(obj && typeof obj === 'object' && Object.keys(obj).some(function (k) { return obj[k] && String(obj[k]).trim(); }));
    };
    for (var i = 0; i < ids.length; i++) {
      var d = wbDrafts[ids[i]];
      var hasV2 = !!(d && (
        d.diag2 ||
        d.feynmanDiag2 ||
        d.confDiag2 ||
        hasNestedVal(d.classicDiag2) ||
        hasNestedVal(d.subtextDiag2) ||
        (d.v2 && String(d.v2).trim()) ||
        (d.questions && Object.keys(d.questions).some(function (k) { return d.questions[k] && d.questions[k].diag2; }))
      ));
      if (!hasV2) {
        chosenId = ids[i];
        var hasV1 = !!(d && (
          d.diag1 ||
          (d.v1 && String(d.v1).trim()) ||
          (d.feynman && typeof d.feynman === 'string' && d.feynman.trim()) ||
          (d.feynman && typeof d.feynman === 'object' && d.feynman.diag1) ||
          (d.confrontation && String(d.confrontation).trim()) ||
          hasNestedVal(d.classicDiags) ||
          hasNestedVal(d.subtextDiags) ||
          hasNestedStr(d.transAnswers) ||
          hasNestedStr(d.subtextAnswers) ||
          hasNestedVal(d.checkAnswers) ||
          (d.questions && Object.keys(d.questions).some(function (k) { return d.questions[k] && (d.questions[k].diag1 || d.questions[k].v1); }))
        ));
        statusCode = hasV1 ? 'wait_v2' : 'new';
        break;
      }
      statusCode = 'done';
    }
    var chosenTitle = '';
    try {
      var wbData = global.ChineseWorkbenchData || global.CHINESE_WORKBENCH_DATA;
      if (wbData && chosenId) {
        var list = pair.section === 'deep_reading' && typeof wbData.getDeepReadingList === 'function' ? wbData.getDeepReadingList()
          : pair.section === 'writing' && typeof wbData.getEssayPrompts === 'function' ? wbData.getEssayPrompts()
          : pair.section === 'classical_poetry' && typeof wbData.getClassicList === 'function' ? wbData.getClassicList()
          : pair.section === 'literature_subtext' && typeof wbData.getSubtextList === 'function' ? wbData.getSubtextList() : [];
        for (var j = 0; j < list.length; j++) {
          if (list[j] && list[j].id === chosenId) { chosenTitle = list[j].title || ''; break; }
        }
      }
    } catch (e) {}
    var statusText = statusCode === 'done' ? '本专题已练过' : (statusCode === 'wait_v2' ? '一稿已写 · 待二稿升格' : '约 15–20 分钟 · 今日未练');
    return h('section.nav-card.nav-chinese-drill-card', [
      h('div.nav-card-head', [
        h('h3.nav-card-title.sm', { text: '语文双栏实战 · 每日配对' }),
        h('span.nav-card-sub', { text: statusText })
      ]),
      h('p.nav-chi-drill-match', {
        text: (targetTitle ? ('衔接今日语文课《' + targetTitle + '》 → ') : '') + pair.label
      }),
      chosenTitle ? h('p.nav-chi-drill-item', { text: '推荐篇目：《' + chosenTitle + '》' }) : null,
      h('p.nav-chi-drill-note', { text: (pair.note || '在双栏工作台写一稿并按 AI 诊断改二稿，才真正长语文硬功夫。') + '（独立存轨 2，不占客观星图）' }),
      h('div.nav-chi-drill-actions', [
        btn(pair.cta || '立即进入双栏实战 →', function () {
          if (global.Pages && Pages.chineseWorkbench && typeof Pages.chineseWorkbench.openTarget === 'function') {
            Pages.chineseWorkbench.openTarget({
              section: pair.section,
              itemId: chosenId,
              itemIds: ids,
              granularity: pair.granularity || ''
            });
          } else if (global.App && typeof App.go === 'function') {
            App.go('chineseWorkbench');
          }
        }, true)
      ])
    ]);
  }

  Pages.today = {
    title: '今天',
    sub: function () { return '先做最重要的那一项，再按时间推进' + (subjectOrder().length > 5 ? '六科' : '五科') + '一轮学习。'; },
    render: function () {
      flushPendingTodayNotes();
      var day = StudyFlow.today();
      if (todayListDate !== day) {
        todayListDate = day;
        todayFilter = '';
        todayMode = 'all';
        collapsedGroups = {};
      }
      var ready = StudyFlow.ensureTodayPlan();
      if (!ready.ok) U.notify(ready);
      var plan = StudyFlow.plan();
      var allItems = (plan && plan.items) || [];
      var doneItems = [], undoneItems = [];
      for (var ii = 0; ii < allItems.length; ii++) {
        if (StudyFlow.done(allItems[ii])) doneItems.push(allItems[ii]);
        else undoneItems.push(allItems[ii]);
      }
      var agendaInfo = (StudyFlow.nextAgendaPreview && StudyFlow.nextAgendaPreview()) || null;
      var next = (agendaInfo && agendaInfo.nextItem) || undoneItems[0] || null;
      var last = resumeCandidate();
      var lastDone = isResumeCompleted(last);
      /* 与开场仪式同源：跟随当前选中的专注块；若另有未学完课程，在主推卡旁提供「继续上次学习」入口 */
      var focusNext = next || null;
      var afterNext = (agendaInfo && agendaInfo.afterNext) || (focusNext ? (undoneItems[1] || null) : null);
      var allDone = allItems.length > 0 && undoneItems.length === 0;

      var totalMinutes = allItems.reduce(function (n, x) { return n + (x.minutes || 0); }, 0);
      var doneMinutes = doneItems.reduce(function (n, x) { return n + (x.minutes || 0); }, 0);
      var saved = buildTodayDraft(plan);

      var heroNode = null;
      var progressNode = null;
      var tasksNode = null;
      function refreshTodayTasks() {
        var latestInfo = (StudyFlow.nextAgendaPreview && StudyFlow.nextAgendaPreview()) || null;
        focusNext = (latestInfo && latestInfo.nextItem) || undoneItems[0] || null;
        afterNext = (latestInfo && latestInfo.afterNext) || (focusNext ? (undoneItems[1] || null) : null);
        if (!tasksNode || !tasksNode.parentNode || typeof tasksNode.parentNode.replaceChild !== 'function') {
          if (global.App && App.rerender) App.rerender();
          return;
        }
        if (heroNode && heroNode.parentNode && typeof heroNode.parentNode.replaceChild === 'function') {
          var nextHero = renderTodayHero(focusNext, afterNext, last, lastDone, allDone);
          heroNode.parentNode.replaceChild(nextHero, heroNode);
          heroNode = nextHero;
        }
        var nextTasks = renderTodayTasks(allItems, focusNext, refreshTodayTasks);
        tasksNode.parentNode.replaceChild(nextTasks, tasksNode);
        tasksNode = nextTasks;
        if (progressNode && progressNode.parentNode && typeof progressNode.parentNode.replaceChild === 'function') {
          var nextProg = renderTodayProgress(allItems, doneItems.length, doneMinutes, totalMinutes, refreshTodayTasks);
          progressNode.parentNode.replaceChild(nextProg, progressNode);
          progressNode = nextProg;
        }
      }
      heroNode = renderTodayHero(focusNext, afterNext, last, lastDone, allDone);
      progressNode = renderTodayProgress(allItems, doneItems.length, doneMinutes, totalMinutes, refreshTodayTasks);
      tasksNode = renderTodayTasks(allItems, focusNext, refreshTodayTasks);

      return h('div.learning-home.subject-home.navigation-home.nav-page-today', [
        h('div.nav-today-grid', [
          heroNode,
          progressNode,
          renderTodayQuickStrip(),
          tasksNode,
          h('aside.nav-today-side', [
            renderTodayFocusNotesCard(),
            renderTodayControls(plan, saved),
            renderTodayWeekCard()
          ]),
          renderTodayFiveCard()
        ])
      ]);
    }
  };

  /* 课程库（Pages.courses）与学习记录（Pages.records）已垂直拆入 pages-navigation-courses.js / pages-navigation-records.js（TD-04） */

  /* ---------------- 保留原有历史子页面与 NavigationUI 接口 ---------------- */
  Pages.courseMaterials = {
    title: '英语篇章材料',
    sub: '原有材料与学习记录保持。',
    render: function () {
      Subjects.select('english');
      Store.get().ui.libraryKind = 'materials';
      return oldCatalog();
    }
  };

  /* 待复习 / 待补习 / 原文疑惑墙子页已垂直拆入 js/ui/pages-navigation-queues.js（TD-04） */

  /* ---------------- 全局快捷键（仅绑定一次，弹窗/输入框内安全回避） ---------------- */
  if (doc && doc.addEventListener) {
    doc.addEventListener('keydown', function (e) {
      if (!e || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      var mb = doc.getElementById('modalBack');
      if (mb && !mb.hidden && (!mb.style || mb.style.display !== 'none')) return;
      var el = doc.activeElement;
      var tgt = e.target;
      var isEditable = function (n) {
        if (!n || !n.tagName) return false;
        var tg = n.tagName.toLowerCase();
        return tg === 'input' || tg === 'textarea' || tg === 'select' || !!n.isContentEditable;
      };
      var isControl = function (n) {
        if (!n || !n.tagName) return false;
        var tg = n.tagName.toLowerCase();
        if (tg === 'button' || tg === 'a' || tg === 'summary') return true;
        var r = n.getAttribute ? n.getAttribute('role') : '';
        return r === 'switch' || r === 'button' || r === 'radio' || r === 'tab';
      };
      if (isEditable(el) || isEditable(tgt)) return;

      var cur = global.App && App.current && App.current();
      if ((cur === 'today' || cur === 'reviewQueue') && e.key === 'Enter') {
        if (isControl(el) || isControl(tgt)) return;
        var cta = doc.querySelector('.today-focus .btn.primary');
        if (cta && !cta.disabled) {
          e.preventDefault();
          cta.click();
        }
      } else if ((cur === 'courses' || cur === 'studyDoubts') && e.key === '/') {
        var inp = doc.querySelector(cur === 'courses' ? '[aria-label="搜索课程库"]' : '[aria-label="搜索疑惑原文"]');
        if (inp) {
          e.preventDefault();
          inp.focus();
          if (inp.select) inp.select();
        }
      }
    });
  }

  global.NavigationUI = Object.assign(global.NavigationUI || {}, {
    resumeCandidate: resumeCandidate,
    pendingReviewCount: pendingReviewCount,
    dueCourseCount: function () { return dueCourses().length; },
    flushNotes: flushPendingTodayNotes,
    _shared: {
      U: U, btn: btn, p: p, detail: detail, name: name, subjects: subjects,
      subjectOrder: subjectOrder, subjectOrderIds: subjectOrderIds,
      clamp: clamp, courseItems: courseItems, safeChapters: safeChapters,
      unifiedV3: unifiedV3, deepBadge: deepBadge, v4Mark: v4Mark,
      markMatch: markMatch, setRingPct: setRingPct,
      dueCourses: dueCourses, formatShortDate: formatShortDate,
      contextUpdatedAt: contextUpdatedAt, hasContextWork: hasContextWork,
      resumeCandidate: resumeCandidate, resumeTarget: resumeTarget,
      isResumeCompleted: isResumeCompleted, resume: resume,
      openStarMap: openStarMap, oldRecords: oldRecords,
      WEEKDAY_SUN: WEEKDAY_SUN, WEEKDAY_MON: WEEKDAY_MON, utcWeekday: utcWeekday,
      hubUi: hubUi, reviewUi: reviewUi, library: library, paused: paused,
      progressBar: progressBar, statusIcon: statusIcon, subjPill: subjPill,
      withSubjColor: withSubjColor
    }
  });
  if (global.PageLifecycle) {
    if (typeof PageLifecycle.registerDraftFlusher === 'function') {
      PageLifecycle.registerDraftFlusher('navigation-today-notes', flushPendingTodayNotes);
    }
    if (typeof PageLifecycle.registerPageCleanup === 'function') {
      PageLifecycle.registerPageCleanup('navigation-today-notes', 'today', flushPendingTodayNotes);
    }
  }
})(window);
