/* ==========================================================================
   app.js — 应用入口：路由 / 导航 / 主题 / 全局刷新
   ========================================================================== */
(function (global) {
  'use strict';
  var Pages = global.Pages = global.Pages || {};
  var h = UI.h;

  var current = 'today';
  var lastRenderedPage = null;
  var view, pageTitle, pageSub, nav, sidebar;
  var inRender = false;
  var routeSwitchRaf = 0;
  var themeSwitchRaf = 0;
  var lazyRouteGuard = (global.AsyncUtils && typeof AsyncUtils.createSeqGuard === 'function')
    ? AsyncUtils.createSeqGuard()
    : (function () { var s = 0; return { next: function () { return ++s; }, isCurrent: function (t) { return t === s; } }; })();
  var lazyFailedByPage = Object.create(null);
  var lazyAutoRetriesByPage = Object.create(null);
  var reloadingLock = false;

  function safeReload(opts) {
    opts = opts || {};
    var reloadBtn = document.getElementById('reloadBtn');
    if (reloadingLock) return Promise.resolve({ ok: false, busy: true });
    reloadingLock = true;
    if (reloadBtn) reloadBtn.disabled = true;
    var reloadTimer = null;
    var TIMEOUT_MARK = { __reloadTimeout: true };
    function clearReloadTimer() {
      if (reloadTimer) { clearTimeout(reloadTimer); reloadTimer = null; }
    }
    function abortReload(msg) {
      clearReloadTimer();
      reloadingLock = false;
      if (reloadBtn) reloadBtn.disabled = false;
      if (global.UI && typeof UI.toast === 'function') {
        UI.toast(msg || '学习记录尚未确认保存，已取消刷新。请稍后重试，或在设置中导出备份。');
      }
      return { ok: false, error: msg || 'reload-aborted' };
    }
    return Promise.resolve().then(function () {
      if (global.PageLifecycle && typeof PageLifecycle.flushAllDraftsAsync === 'function') {
        return PageLifecycle.flushAllDraftsAsync();
      }
      if (global.PageLifecycle && typeof PageLifecycle.flushAllDrafts === 'function') {
        return PageLifecycle.flushAllDrafts();
      }
      try { if (global.FocusMode && typeof FocusMode.flushNotes === 'function') FocusMode.flushNotes(); } catch (e) {}
      try { if (global.Scratchpad && typeof Scratchpad.flushSave === 'function') Scratchpad.flushSave(); } catch (e) {}
      return { ok: true };
    }).then(function (draftRes) {
      if (draftRes && draftRes.ok === false) {
        throw new Error(draftRes.error || '手写或草稿数据尚未保存完成');
      }
      if (!(global.Store && typeof Store.flush === 'function')) return { ok: true, pending: false };
      var timeoutMs = Number(opts.timeoutMs) > 0 ? Number(opts.timeoutMs) : 4500;
      return Promise.race([
        Promise.resolve().then(function () { return Store.flush({ waitMobileSync: !!opts.waitMobileSync, reason: opts.reason || 'reload' }); }),
        new Promise(function (resolve) { reloadTimer = setTimeout(function () { reloadTimer = null; resolve(TIMEOUT_MARK); }, timeoutMs); })
      ]);
    }).then(function (saved) {
      clearReloadTimer();
      if (saved === TIMEOUT_MARK) {
        return abortReload('保存耗时较长，已取消刷新以防丢稿。请稍候重试或在设置中导出备份。');
      }
      if (!saved || !saved.ok || saved.pending) {
        return abortReload('保存未完成（' + ((saved && (saved.error || saved.reason)) || '存储写入失败') + '），已取消刷新。请重试或导出备份。');
      }
      if (global.Store && typeof Store.revision === 'function' && typeof Store.lastPersistedRevision === 'function' &&
          Store.lastPersistedRevision() >= 0 && Store.revision() !== Store.lastPersistedRevision()) {
        return abortReload('等待保存期间检测到新编辑，已取消刷新。请再次点击刷新确认保存。');
      }
      if (typeof opts.onBeforeReload === 'function') {
        try { opts.onBeforeReload(); } catch (e) {}
      }
      if (global.location && typeof global.location.reload === 'function') {
        global.location.reload(true);
      }
      return { ok: true };
    }).catch(function (err) {
      return abortReload('保存未完成（' + ((err && err.message) || String(err || '未知错误')) + '），已取消刷新。请重试或导出备份。');
    });
  }
  var NO_MATH_PAGES = {
    today: 1, courses: 1, records: 1, settings: 1,
    mastery: 1, starMap: 1, calendar: 1, progress: 1,
    chineseWorkbench: 1, 'chinese-workbench': 1
  };

  function known(page) { return !!Pages[page]; }

  var entryKeys = { courseStudy: ['contentContext'], englishCompletion: ['englishCompletion'], physicsStudy: ['physicsLesson'], subjectStudy: ['studySubject', 'subjectLessons'], scienceCompletion: ['scienceCompletion'], lesson: ['lessonDay', 'scheduledEnglishTask'], physicsCheck: ['physicsCheck'], remediationStudy: ['remediationId'], remediationCompletion: ['remediationCompletion'], paperStudy: ['paperId'], topicTest: ['topicTest'], speechOutput: [] };
  function entryState(page) {
    var ui = Store.get().ui, params = {};
    (entryKeys[page] || []).forEach(function (key) { if (ui[key] !== undefined) params[key] = JSON.parse(JSON.stringify(ui[key])); });
    if (page === 'subjectStudy' && params.subjectLessons) { var id = params.subjectLessons[ui.studySubject]; params.subjectLessons = {}; if (id) params.subjectLessons[ui.studySubject] = id; }
    var lesson = page === 'lesson' && Lesson.getLesson(ui.lessonDay);
    return { page: page, subject: Subjects.active(), params: params, taskId: lesson ? global.__reviewTask || ui.scheduledEnglishTask || (lesson.cursor || {}).taskId || '' : '', reviewTask: page === 'lesson' ? global.__reviewTask || null : null };
  }
  function restoreEntry(entry) {
    if (!entry || !known(entry.page)) return false;
    if (Subjects.registry[entry.subject]) Subjects.select(entry.subject);
    Object.keys(entry.params || {}).forEach(function (key) {
      if ((entryKeys[entry.page] || []).indexOf(key) < 0) return;
      if (key === 'subjectLessons') Object.assign(Store.get().ui.subjectLessons || (Store.get().ui.subjectLessons = {}), entry.params[key]);
      else Store.get().ui[key] = JSON.parse(JSON.stringify(entry.params[key]));
    });
    if (entry.page === 'lesson') {
      global.__lessonDay = entry.params.lessonDay; global.__reviewTask = entry.reviewTask || null;
      var lesson = Lesson.getLesson(entry.params.lessonDay), task = lesson && lesson.tasks.find(function (t) { return t.task_id === entry.taskId; });
      if (task && !entry.reviewTask) {
        if (task.status === 'COMPLETED' || task.readiness === 'BLOCKED' || !task.steps.length) global.__reviewTask = task.task_id;
        else { var next = task.steps.find(function (step) { return step.status !== 'COMPLETED' && step.tier !== 'optional'; }); lesson.cursor = { taskId: task.task_id, stepId: next ? next.step_id : '' }; }
      }
    }
    return true;
  }

  function parseRoute(raw) {
    var cleaned = String(raw || '').replace(/^#/, '');
    if (cleaned.indexOf('settings/') === 0) {
      return { page: 'settings', focus: cleaned.slice(9) };
    }
    return { page: cleaned, focus: '' };
  }

  function go(page, opts) {
    if (!known(page)) page = 'today';
    var focusTarget = opts && opts.focus ? String(opts.focus) : '';
    if (page === 'settings' && Pages.settings && typeof Pages.settings.setFocus === 'function') {
      Pages.settings.setFocus(focusTarget);
    }
    if (global.Subjects) {
      if (page === 'physicsStudy' || page === 'physicsCheck') Subjects.select('physics');
      else if (page === 'subjectStudy') Subjects.select(Store.get().ui.studySubject || Subjects.active());
      else if (page === 'scienceCompletion') Subjects.select((Store.get().ui.scienceCompletion || {}).subject || Subjects.active());
      else if (page === 'remediationStudy' && global.Remediation) { var remedial = Remediation.state()[Store.get().ui.remediationId]; if (remedial) Subjects.select(remedial.subject); }
      else if (page === 'remediationCompletion' && global.Remediation) { var doneRemedy = Remediation.state()[(Store.get().ui.remediationCompletion || {}).id]; if (doneRemedy) Subjects.select(doneRemedy.subject); }
      else if (page === 'courseStudy' || page === 'courseMaterials' || page === 'englishCompletion' || page === 'lesson' || page === 'speechOutput') Subjects.select('english');
      else if (page === 'paperStudy' && global.Papers) { var paper=Papers.get(Store.get().ui.paperId); if(paper) Subjects.select(paper.subject); }
      else if (page === 'topicTest') { var tt = Store.get().ui.topicTest; Subjects.select(tt && tt.subject || Subjects.active()); }
    }
    UI.closeModal();
    current = page;
    var S = Store.get();
    var entry = entryState(page);
    if (entryKeys[page]) {
      var title = typeof Pages[page].title === 'function' ? Pages[page].title() : Pages[page].title;
      var api = page === 'physicsStudy' ? SubjectLearning.get('physics') : page === 'subjectStudy' ? SubjectLearning.get(S.ui.studySubject) : null;
      var lesson = api && api.lesson(page === 'physicsStudy' ? S.ui.physicsLesson : (S.ui.subjectLessons || {})[S.ui.studySubject]);
      if (page === 'scienceCompletion') { var completed = S.ui.scienceCompletion || {}; api = SubjectLearning.get(completed.subject); lesson = api && api.lesson(completed.id); }
      S.ui.navigationResume = Object.assign({}, entry, { title: lesson ? Subjects.registry[api.subject].name + ' · ' + lesson.title : title });
    }
    S.ui.lastPage = page;
    /* 路由切换随即进入 render() + refreshChrome()，此处抑制 Store.subscribe 引起的重复 refreshChrome() */
    var prevInRender = inRender;
    inRender = true;
    try { Store.save(); } finally { inRender = prevInRender; }
    if (!opts || opts.history !== false) {
      try {
        if (global.history && global.history.pushState) {
          var previous = global.history.state && global.history.state.gaokaoNavigation;
          var method = opts && opts.replace || global.location.hash === '#' + page && JSON.stringify(previous) === JSON.stringify(entry) ? 'replaceState' : 'pushState';
          global.history[method]({ gaokaoNavigation: entry }, '', '#' + page);
        } else if (global.location.hash !== '#' + page) global.location.hash = page;
      } catch (e) { if (global.location.hash !== '#' + page) global.location.hash = page; }
    }
    var rootEl = document.documentElement;
    if (lastRenderedPage !== null && page !== lastRenderedPage && rootEl && rootEl.classList) {
      rootEl.classList.remove('boot-revealing');
    }
    var shouldResetScroll = (!opts || opts.scroll !== false) && !focusTarget;
    render({ routeSwitch: lastRenderedPage !== null, resetScroll: shouldResetScroll });
  }

  function releaseClassNextFrame(el, cls, isTheme) {
    if (!el || !el.classList) return;
    if (typeof global.requestAnimationFrame === 'function') {
      if (isTheme) {
        if (themeSwitchRaf && typeof global.cancelAnimationFrame === 'function') global.cancelAnimationFrame(themeSwitchRaf);
        themeSwitchRaf = global.requestAnimationFrame(function () {
          themeSwitchRaf = 0;
          el.classList.remove(cls);
        });
      } else {
        if (routeSwitchRaf && typeof global.cancelAnimationFrame === 'function') global.cancelAnimationFrame(routeSwitchRaf);
        routeSwitchRaf = global.requestAnimationFrame(function () {
          routeSwitchRaf = 0;
          el.classList.remove(cls);
        });
      }
      return;
    }
    el.classList.remove(cls);
  }

  /* 后台资源到达时，保留已经开始交互的课堂。整页 render 会收掉当前笔画，
     替换持有指针捕获的画布，还会清空本题撤销栈并折叠刚展开的批注。 */
  function inkRevision() {
    return global.InkSession && InkSession.getSurfaceRevision ? InkSession.getSurfaceRevision() : 0;
  }
  function keepClassroomDom(revision) {
    if (!global.InkSession || !InkSession.isStudyPage || !InkSession.isStudyPage(current)) return false;
    return inkRevision() !== revision || !!(view && view.querySelector && view.querySelector('details.study-doubts[open]'));
  }

  function render(renderOpts) {
    var opts = renderOpts || {};
    var rootEl = document.documentElement;
    var suppressTransitions = !!(lastRenderedPage !== null && (lastRenderedPage !== current || opts.routeSwitch) && rootEl && rootEl.classList);
    if (suppressTransitions) {
      rootEl.classList.add('route-switching');
    }
    var batched = !!(global.StudyFlow && typeof StudyFlow.beginBatch === 'function');
    if (batched) StudyFlow.beginBatch();
    try {
      inRender = true;
      try {
        if (global.StudyExperience) StudyExperience.beforeRender();
        if (global.DoubtAnnotator && typeof DoubtAnnotator.beforeRender === 'function') DoubtAnnotator.beforeRender();
        /* 整页重绘前先收起双栏答题浮层并强刷所有手写答题板未落盘草稿（防 800ms 防抖窗口内提交邻题导致未提交题手写内容丢失） */
        if (global.HandwritingPad && typeof HandwritingPad.closeActiveDualDesk === 'function') {
          try { HandwritingPad.closeActiveDualDesk(); } catch (e) {}
        }
        if (global.HandwritingPad && typeof HandwritingPad.flushAllDrafts === 'function') {
          try { HandwritingPad.flushAllDrafts(true); } catch (e) {}
        }
        /* 切页前统一释放各页面/浮层监听器、定时器和挂起草稿（由各模块向 PageLifecycle 自注册） */
        if (global.PageLifecycle && typeof PageLifecycle.runCleanups === 'function') {
          PageLifecycle.runCleanups(current);
        } else {
          if (global.PhysicsUI && typeof PhysicsUI.cleanupReadingChrome === 'function') {
            PhysicsUI.cleanupReadingChrome();
          }
          if (global.LearningUI && typeof LearningUI.cleanupQuestionDock === 'function') {
            try { LearningUI.cleanupQuestionDock(); } catch (e) {}
          }
        }
        var page = Pages[current];
        if (!page) { current = 'today'; page = Pages.today; }
        if (global.LazyData && LazyData.prepareForPage) LazyData.prepareForPage(current);
        var lazyKey = global.LazyData && LazyData.pageScopeKey ? LazyData.pageScopeKey(current) : current;
        var lazyMissing = !!(global.LazyData && typeof LazyData.isReadyForPage === 'function' && !LazyData.isReadyForPage(current));
        var lazyBlocking = lazyMissing && typeof LazyData.isBlockingPage === 'function' && LazyData.isBlockingPage(current);
        var lazyFailedInfo = lazyMissing ? lazyFailedByPage[lazyKey] : null;
        // 占位页不是可读课堂；异步成功以后用原来的进入方式恢复位置。
        var contentRenderOpts = lazyBlocking ? { routeSwitch: !!opts.routeSwitch, resetScroll: !!opts.resetScroll }
          : { routeSwitch: false, resetScroll: false };
        if (!lazyMissing) {
          delete lazyFailedByPage[lazyKey];
          delete lazyAutoRetriesByPage[lazyKey];
        }
        if (lazyMissing && !lazyFailedInfo && typeof LazyData.ensureForPage === 'function') {
          var targetPage = current;
          var seq = lazyRouteGuard.next(), initialInk = inkRevision();
          LazyData.ensureForPage(targetPage).then(function onPageData(res) {
            if (!lazyRouteGuard.isCurrent(seq) || current !== targetPage || (LazyData.pageScopeKey && LazyData.pageScopeKey(current) !== lazyKey)) return;
            var stillMissing = !LazyData.isReadyForPage(targetPage);
            var interacting = !lazyBlocking && keepClassroomDom(initialInk);
            if (!res || res.ok === false || stillMissing) {
              var retries = Number(lazyAutoRetriesByPage[lazyKey]) || 0;
              if (retries < 1) {
                lazyAutoRetriesByPage[lazyKey] = retries + 1;
                if (typeof LazyData.clearFailures === 'function') {
                  LazyData.clearFailures(LazyData.missingKeysForPage(targetPage));
                }
                if (interacting) return LazyData.ensureForPage(targetPage).then(onPageData);
                render(contentRenderOpts);
                return;
              }
              lazyFailedByPage[lazyKey] = {
                failed: (res && Array.isArray(res.failed) && res.failed.length)
                  ? res.failed
                  : LazyData.missingKeysForPage(targetPage).map(function (k) { return { key: k, error: 'load-error' }; })
              };
              if (lazyBlocking) {
                render(contentRenderOpts);
              }
              return;
            }
            delete lazyFailedByPage[lazyKey];
            delete lazyAutoRetriesByPage[lazyKey];
            if (!res.loaded || !res.loaded.length) return;
            if (!lazyBlocking) {
              var ae = document.activeElement;
              var editingInView = !!(ae && view && view.contains && view.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/i.test(ae.tagName || ''));
              if (editingInView || interacting) { refreshChrome(); return; }
            }
            render(contentRenderOpts);
          });
        }
        try {
          UI.clear(view);
          if (lazyBlocking && lazyFailedInfo) {
            var failNames = (lazyFailedInfo.failed || []).map(function (item) {
              return (item && item.key ? item.key : String(item || '')) + (item && item.error ? (' (' + item.error + ')') : '');
            }).join('、') || '页面数据包';
            UI.append(view, UI.card('页面资源加载失败', null, [
              h('p.muted', { text: '以下离线数据包未能载入：' + failNames + '。已停止自动重试，请检查本地资源后点击重试。' }),
              h('div.btn-row', [
                h('button.btn.primary', {
                  type: 'button',
                  text: '重试加载',
                  onclick: function () {
                    delete lazyFailedByPage[lazyKey];
                    delete lazyAutoRetriesByPage[lazyKey];
                    if (global.LazyData && typeof LazyData.clearFailures === 'function') {
                      LazyData.clearFailures(LazyData.missingKeysForPage(current));
                    }
                    render(contentRenderOpts);
                  }
                }),
                h('button.btn', {
                  type: 'button',
                  text: '返回今天',
                  onclick: function () { go('today'); }
                })
              ])
            ]));
          } else if (lazyBlocking) {
            UI.append(view, UI.card('正在载入页面数据…', null, h('p.muted', { text: '正在按需加载本页资源，稍候自动呈现。' })));
          } else {
            UI.append(view, page.render());
            if (global.LearningUI && !NO_MATH_PAGES[current]) LearningUI.math(view);
          }
        } catch (e) {
          console.error(e);
          UI.clear(view);
          UI.append(view, UI.card('渲染出错', null, h('pre.report', { text: String(e && e.stack || e) })));
        }
        pageTitle.textContent = typeof page.title === 'function' ? page.title() : page.title;
        if (pageSub) pageSub.textContent = typeof page.sub === 'function' ? page.sub() : (page.sub || '');
        // 页级顶栏操作区：页面可把切换条等控件挂到标题右侧，离开页面时清空
        var topbarSlot = document.getElementById('topbarPageSlot');
        if (topbarSlot) {
          UI.clear(topbarSlot);
          if (typeof page.topbar === 'function') {
            var slotContent = page.topbar();
            if (slotContent) UI.append(topbarSlot, slotContent);
          }
        }
        var nextCwb = current === 'chineseWorkbench' || current === 'chinese-workbench';
        var nextEc = current === 'extracurricular';
        var nextEcLesson = nextEc && !!(global.Pages && Pages.extracurricular && typeof Pages.extracurricular.activeLessonId === 'function' && Pages.extracurricular.activeLessonId());
        var isChineseDualActive = current === 'subjectStudy' && !!(global.Subjects && Subjects.active && Subjects.active() === 'chinese') && !!(view && view.querySelector && view.querySelector('.chinese-dual-classroom'));
        if (!suppressTransitions && rootEl && rootEl.classList && document.body && document.body.classList && (
          document.body.classList.contains('cwb-active-page') !== nextCwb ||
          document.body.classList.contains('ec-active-page') !== nextEc ||
          document.body.classList.contains('ec-reading-lesson') !== nextEcLesson ||
          document.body.classList.contains('chinese-dual-active') !== isChineseDualActive
        )) {
          suppressTransitions = true;
          rootEl.classList.add('route-switching');
        }
        document.body.setAttribute('data-page', current);
        document.body.classList.toggle('cwb-active-page', nextCwb);
        document.body.classList.toggle('ec-active-page', nextEc);
        document.body.classList.toggle('ec-reading-lesson', nextEcLesson);
        document.body.classList.toggle('chinese-dual-active', isChineseDualActive);
        /* 先落定侧滑面板关闭、专注态浮条与布局类，再同步场景画卷/护眼模式、归零滚动并恢复阅读位置，避免首帧后再重排/跳滚 */
        if (global.StudyAssist) StudyAssist.onPageRendered();
        if (global.FocusMode && FocusMode.onPageRendered) FocusMode.onPageRendered(current);
        if (global.SceneBackdrop && typeof SceneBackdrop.sync === 'function') {
          try {
            SceneBackdrop.sync(current, rootEl ? (rootEl.getAttribute('data-theme') || 'light') : 'light', {
              immediate: lastRenderedPage === null
            });
          } catch (e) {}
        }
        if (global.WordLookup && typeof WordLookup.onPageRendered === 'function') WordLookup.onPageRendered(current);
        if (global.SpeechOutputUI) SpeechOutputUI.onPageRendered();
        if (opts.resetScroll && typeof global.scrollTo === 'function') {
          global.scrollTo(0, 0);
        }
        /* 先落定大题左右对照分栏类名与列宽（.is-split-compare / .has-split-question），再由 StudyExperience 恢复滚位，避免单列测算后再切两列导致滚位与粘性锚点跳变 */
        if (global.LearningUI && typeof LearningUI.attachQuestionStemDock === 'function') {
          try { LearningUI.attachQuestionStemDock(view); } catch (e) {}
        }
        if (!lazyBlocking && global.StudyExperience) StudyExperience.onPageRendered({ routeSwitch: !!opts.routeSwitch });
        if (global.LearningUI && typeof LearningUI.syncQuestionStemDock === 'function') {
          try { LearningUI.syncQuestionStemDock(); } catch (e) {}
        }
        if (global.DoubtAnnotator && typeof DoubtAnnotator.onPageRendered === 'function') DoubtAnnotator.onPageRendered(current);
        /* 在所有布局类、面板状态与阅读位置落定后，一次性同步阅读进度条、手写格线与批注层 */
        if (global.PhysicsUI && typeof PhysicsUI.syncReadingChrome === 'function') {
          try { PhysicsUI.syncReadingChrome(); } catch (e) {}
        }
        if (global.HandwritingPad && typeof HandwritingPad.redrawAllMounted === 'function') {
          try { HandwritingPad.redrawAllMounted(); } catch (e) {}
        }
        /* 单点调度手写/批注/草稿纸/数位板生命周期，消除 onPageRendered 与 syncAnnotLayout 重复双调 */
        if (global.InkSession && typeof InkSession.onRouteRendered === 'function') {
          if (global.PageAnnotator && typeof PageAnnotator.init === 'function') {
            try { PageAnnotator.init(); } catch (e) {}
          }
          try { InkSession.onRouteRendered(current); } catch (e) {}
        } else {
          if (global.Scratchpad && typeof Scratchpad.onPageRendered === 'function') Scratchpad.onPageRendered(current);
          if (global.TabletMode && typeof TabletMode.onPageRendered === 'function') TabletMode.onPageRendered(current);
          if (global.Scratchpad && typeof Scratchpad.syncAnnotLayout === 'function') Scratchpad.syncAnnotLayout();
        }
        // 导航高亮：主导航含「今天 / 课程库 / 学习记录 / 语文训练 / 设置」5 项，课外拓展为独立附加项。
        // 语文训练在 Pages 同时注册了 camelCase 与连字符两个路由别名，统一高亮「语文训练」。
        Array.prototype.forEach.call(nav.querySelectorAll('.nav-item, .nav-extra-item'), function (a) {
          // chineseTraining 是旧版「语文训练」页（legacy，仅 history/hash 可达，无 App.go 入口），仍映射到「课程库」高亮；
          // 现行语文训练是 Pages.chineseWorkbench，settings 高亮主导航「设置」。
          var navPage = { chineseTraining: 'courses', physicsStudy: 'courses', subjectStudy: 'courses', physicsCheck: 'records', remediation: 'records', remediationStudy: 'records', remediationCompletion: 'records', subjectToday: 'today', courseStudy: 'courses', englishCompletion: 'courses', speechOutput: 'courses', paperStudy: 'courses', topicTest: 'courses', lesson: 'courses', papers: 'courses', masterplan: 'courses', kb: 'courses', courseMaterials: 'courses', reviewQueue: 'records', wrong: 'records', review: 'records', progress: 'records', tests: 'records', calendar: 'records', knowledgemap: 'courses', mastery: 'records', settings: 'settings' }[current] || current;
          if (current === 'scienceCompletion') navPage = 'courses';
          if (current === 'studyDoubts') navPage = 'records';
          if (current === 'chineseWorkbench' || current === 'chinese-workbench') navPage = 'chineseWorkbench';
          a.classList.toggle('active', a.getAttribute('data-page') === navPage);
        });
        // 兼容旧版 DOM 结构的降级高亮（若节点存在）
        var settingsLink = sidebar && sidebar.querySelector ? sidebar.querySelector('.sidebar-foot > a[href="#settings"]') : null;
        if (settingsLink) settingsLink.classList.toggle('active', current === 'settings');
        if (current === 'lesson') {
          var updatedEntry = entryState(current);
          if (Store.get().ui.navigationResume && Store.get().ui.navigationResume.page === 'lesson') Object.assign(Store.get().ui.navigationResume, updatedEntry);
          if (global.history && global.history.replaceState && global.location.hash === '#lesson') global.history.replaceState({ gaokaoNavigation: updatedEntry }, '', '#lesson');
          Store.save();
        }
        lastRenderedPage = current;
      } finally {
        inRender = false;
      }
      refreshChrome();
    } finally {
      if (batched) StudyFlow.endBatch();
      if (suppressTransitions && rootEl && rootEl.classList) {
        releaseClassNextFrame(rootEl, 'route-switching', false);
      }
    }
  }

  function computeDaysLeft(S, o) {
    if (S && S.settings && S.settings.todayOverride) {
      return o && typeof o.daysLeft === 'number' ? Math.max(0, o.daysLeft) : 0;
    }
    var raw = (S && S.settings && S.settings.examDate && S.settings.examDate !== '2027-06-08')
      ? S.settings.examDate
      : '2027-06-07';
    var parts = String(raw).split('-');
    if (parts.length === 3) {
      var examDt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      if (!isNaN(examDt.getTime())) {
        var now = new Date();
        now.setHours(0, 0, 0, 0);
        return Math.max(0, Math.round((examDt.getTime() - now.getTime()) / 86400000));
      }
    }
    return o && typeof o.daysLeft === 'number' ? Math.max(0, o.daysLeft) : 0;
  }

  function formatQuietDateLine(doneCount, totalCount) {
    var now = new Date();
    var wk = ['日', '一', '二', '三', '四', '五', '六'][now.getDay()];
    var dateStr = (now.getMonth() + 1) + '月' + now.getDate() + '日 · 周' + wk;
    if (totalCount > 0) {
      return dateStr + ' · 今日 ' + doneCount + '/' + totalCount;
    }
    return dateStr;
  }

  var lastCountdownDays = null;
  var lastChromeKey = '';

  function formatLocalTime(iso) {
    if (!iso) return '';
    var dt = new Date(iso);
    if (isNaN(dt.getTime())) return String(iso).replace('T', ' ').slice(0, 19);
    function pad2(n) { return (n < 10 ? '0' : '') + n; }
    return dt.getFullYear() + '-' + pad2(dt.getMonth() + 1) + '-' + pad2(dt.getDate()) +
      ' ' + pad2(dt.getHours()) + ':' + pad2(dt.getMinutes()) + ':' + pad2(dt.getSeconds());
  }

  function refreshSaveFooter(S) {
    var saveState = Store.saveStatus();
    var alert = document.getElementById('storageAlert');
    if (alert) {
      alert.hidden = !saveState.error;
      alert.textContent = saveState.error || '';
    }
    var footSave = document.getElementById('footSave');
    if (footSave) {
      footSave.textContent = saveState.pending ? (saveState.error || '正在保存…') : Store.storageAvailable()
        ? '已在 ' + formatLocalTime(S.meta.updatedAt) + ' 自动保存'
        : '⚠ 本机 localStorage 不可用，数据仅在本次会话有效，请及时导出';
    }
  }

  /** 只刷新页头/侧栏（不重绘页面），避免闪烁；同修订/同页仅轻刷底部保存时间，避免重复全站重算 */
  function refreshChrome() {
    var S = Store.get();
    var subject = global.Subjects ? Subjects.active() : 'english';
    var hasChinese = !!(global.Subjects && Subjects.registry && Subjects.registry.chinese && Subjects.registry.chinese.enabled);
    var revNow = (global.Store && typeof Store.revision === 'function') ? Store.revision() : 0;
    var chromeKey = revNow + '|' + current + '|' + subject + '|' + (hasChinese ? '1' : '0') + '|' + ((S && S.settings && S.settings.todayOverride) || '');
    if (chromeKey === lastChromeKey) {
      refreshSaveFooter(S);
      return;
    }
    lastChromeKey = chromeKey;
    var o = (S && S.settings && S.settings.todayOverride) ? Engine.overall() : null;
    document.getElementById('brandVer').textContent = Subjects.registry[subject].name + ' · 系统学习';
    var subjectSelect = document.getElementById('subjectSelect');
    if (subjectSelect) subjectSelect.value = subject;
    document.getElementById('footVer').textContent = S.meta.planVersion;
    var sb = document.getElementById('statusBadge');
    if (sb) sb.style.display = '';
    var hasCustomBadge = (
      current === 'today' ||
      current === 'courses' ||
      current === 'records' ||
      current === 'settings' ||
      current === 'reviewQueue' ||
      current === 'remediation' ||
      current === 'studyDoubts' ||
      current === 'chineseTraining' ||
      current === 'chineseWorkbench' ||
      current === 'chinese-workbench' ||
      current === 'extracurricular'
    );
    if (!hasCustomBadge) {
      if (subject === 'english') {
        var enLessons = global.Subjects ? Subjects.catalog('english', 'lessons').filter(function (x) { return Engine.dailyKnowledgeEnabled(x.id); }) : [];
        var enDone = enLessons.filter(function (x) { return global.CourseContent && !!CourseContent.learningCompletedAt('K:' + x.id); }).length;
        sb.textContent = '英语 · 已学 ' + enDone + '/' + enLessons.length + ' 课';
        sb.className = 'badge info';
      } else if (global.PhysicsUI) {
        var ps = PhysicsUI.summary(subject), data = Subjects.data(subject), name = Subjects.registry[subject].name;
        sb.textContent = name + ' · 已学 ' + ps.done + '/' + data.lessons.length + ' 课'; sb.className = 'badge info';
      }
    }
    var todayPlan = (global.StudyFlow && typeof StudyFlow.plan === 'function') ? StudyFlow.plan() : null;
    var todayTasks = (todayPlan && Array.isArray(todayPlan.items)) ? todayPlan.items : [];
    var todayDoneCount = todayTasks.filter(function (x) { return StudyFlow.done(x); }).length;
    var subjGroupLabel = hasChinese ? '六科' : '五科';
    if (current === 'today' && global.StudyFlow) {
      sb.textContent = '今天 · ' + todayDoneCount + ' / ' + todayTasks.length + ' 项';
      sb.className = 'badge info';
      document.getElementById('brandVer').textContent = subjGroupLabel + ' · 今日安排';
    }
    if (['courses', 'records'].includes(current)) {
      document.getElementById('brandVer').textContent = subjGroupLabel + ' · 学习系统';
      sb.textContent = current === 'courses' ? (subjGroupLabel + '课程库') : (subjGroupLabel + '学习记录');
      sb.className = 'badge info';
    }
    if (current === 'settings') {
      document.getElementById('brandVer').textContent = '系统 · 偏好与看板';
      sb.textContent = '系统设置';
      sb.className = 'badge';
    }
    if (current === 'reviewQueue') {
      var rqDue = (global.NavigationUI && NavigationUI.dueCourseCount) ? NavigationUI.dueCourseCount() : (global.NavigationUI ? NavigationUI.pendingReviewCount() : 0);
      document.getElementById('brandVer').textContent = subjGroupLabel + ' · 今日安排';
      sb.textContent = '待复习 · ' + rqDue + ' 项';
      sb.className = 'badge info';
    }
    if (current === 'remediation' || current === 'studyDoubts') {
      var remCnt = (global.Remediation && Remediation.list) ? Remediation.list().filter(Remediation.pending).length : 0;
      var dbtCnt = (global.StudySupport && StudySupport.allDoubts) ? StudySupport.allDoubts().length : 0;
      document.getElementById('brandVer').textContent = subjGroupLabel + ' · 今日安排';
      sb.textContent = current === 'studyDoubts' ? ('原文疑惑 · ' + dbtCnt + ' 处') : ('待补习 · ' + remCnt + ' 项');
      sb.className = 'badge ' + ((current === 'remediation' && remCnt > 0) ? 'warn' : 'info');
    }
    // 旧版「语文训练」页（Pages.chineseTraining，仅 history/hash 可达）的页头文案
    if (current === 'chineseTraining') {
      document.getElementById('brandVer').textContent = '语文 · 多轮训练';
      sb.textContent = '语文训练 · 首日材料'; sb.className = 'badge info';
    }
    if (current === 'chineseWorkbench' || current === 'chinese-workbench') {
      document.getElementById('brandVer').textContent = '语文 · 训练';
      if (sb) {
        sb.style.display = 'none';
        sb.textContent = '';
      }
    }
    if (current === 'extracurricular') {
      document.getElementById('brandVer').textContent = '课外 · 深度微课';
      if (sb) {
        sb.style.display = 'none';
        sb.textContent = '';
      }
    }
    // 左下角「2027 高考倒计时静谧卡」：精炼克制，全站保持稳定沉静的备考节奏提醒
    var daysLeft = computeDaysLeft(S, o);
    var countdownEl = document.getElementById('sideCountdown');
    if (countdownEl && lastCountdownDays !== daysLeft) {
      lastCountdownDays = daysLeft;
      if (global.UI && typeof UI.clear === 'function' && typeof UI.append === 'function') {
        UI.clear(countdownEl);
        UI.append(countdownEl, [
          h('span.sidebar-cd-prefix', { text: '距高考 ' }),
          h('strong.sidebar-cd-days', { text: String(daysLeft) }),
          h('span.sidebar-cd-unit', { text: ' 天' })
        ]);
      } else {
        countdownEl.textContent = '距高考 ' + daysLeft + ' 天';
      }
    }
    var dayInfoEl = document.getElementById('sideDayInfo');
    if (dayInfoEl) {
      dayInfoEl.textContent = formatQuietDateLine(todayDoneCount, todayTasks.length);
    }
    refreshSaveFooter(S);
  }

  function hasFuzhouSun() {
    return !!(global.FuzhouSun && typeof FuzhouSun.isNightNow === 'function');
  }

  function computeAutoDark(dateInput) {
    if (hasFuzhouSun()) return !!FuzhouSun.isNightNow(dateInput);
    return !!(global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function applyTheme(opts) {
    var S = Store.get();
    var t = (S && S.settings && S.settings.theme) || 'auto';
    var dark = t === 'dark' || (t === 'auto' && computeAutoDark(opts && opts.now));
    var rootEl = document.documentElement;
    var nextTheme = dark ? 'dark' : 'light';
    var prevTheme = rootEl.getAttribute('data-theme');
    var rawDarkPaper = S && S.ui && S.ui.darkPaper;
    var darkPaper = rawDarkPaper === 'charcoal' ? 'charcoal' : 'lamp';
    var prevDarkPaper = rootEl.getAttribute('data-dark-paper');
    var switching = !!(((prevTheme && prevTheme !== nextTheme) || (prevDarkPaper && prevDarkPaper !== darkPaper)) && rootEl.classList);
    if (switching) rootEl.classList.add('theme-switching');
    var rawClarity = S && S.ui && S.ui.sceneClarity;
    var sceneClarity = (rawClarity === 'clear' || rawClarity === 'calm') ? rawClarity : 'balanced';
    rootEl.setAttribute('data-theme', nextTheme);
    rootEl.setAttribute('data-dark-paper', darkPaper);
    rootEl.setAttribute('data-paper', S.ui.paperTexture === false ? 'false' : 'true');
    rootEl.setAttribute('data-scene-art', S.ui.sceneArtwork === false ? 'false' : 'true');
    rootEl.setAttribute('data-scene-clarity', sceneClarity);
    if (switching) {
      releaseClassNextFrame(rootEl, 'theme-switching', true);
    }
    if (global.SceneBackdrop && typeof SceneBackdrop.sync === 'function') {
      try { SceneBackdrop.sync(current, nextTheme, { fromThemeChange: switching }); } catch (e) {}
    }
    return nextTheme;
  }

  /**
   * 后台预热本地 KaTeX 关键数学字体，防止首次进入数理化正课时发生 WebFont FOIT / 公式重排闪烁。
   * 完全非阻塞，Node VM 或无 document.fonts 环境下自动跳过。
   */
  function prewarmMathFonts() {
    if (!document || !document.fonts || typeof document.fonts.load !== 'function') return;
    var specs = [
      '400 1em KaTeX_Main',
      '700 1em KaTeX_Main',
      'italic 400 1em KaTeX_Math',
      '400 1em KaTeX_Size1',
      '400 1em KaTeX_Size2',
      '400 1em KaTeX_AMS'
    ];
    for (var i = 0; i < specs.length; i++) {
      try {
        Promise.resolve(document.fonts.load(specs[i])).catch(function () {});
      } catch (e) {}
    }
  }

  /**
   * 异步等待非阻塞加载的应用样式表（media="print" + data-defer-css）就位，
   * 防止首屏或开场界面在极端慢速下出现无样式闪烁；Node VM 测试环境自动零等待通过。
   */
  function waitForAppStyles() {
    if (!document || typeof document.querySelectorAll !== 'function') return null;
    var links = document.querySelectorAll('link[rel="stylesheet"][data-startup-css]');
    if (!links || !links.length) return null;
    var pending = [];
    for (var i = 0; i < links.length; i++) {
      var ln = links[i];
      if (!ln) continue;
      if (ln.sheet || typeof global.requestAnimationFrame !== 'function') {
        ln.media = 'all';
        continue;
      }
      pending.push(ln);
    }
    if (!pending.length) return null;
    return new Promise(function (resolve) {
      var left = pending.length;
      var finished = false;
      var timer = setTimeout(finishAll, 1500);
      function finishAll() {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        for (var j = 0; j < pending.length; j++) pending[j].media = 'all';
        resolve();
      }
      function one(el) {
        return function () {
          el.media = 'all';
          if (--left <= 0) finishAll();
        };
      }
      for (var k = 0; k < pending.length; k++) {
        var el = pending[k];
        if (el.sheet) { one(el)(); continue; }
        el.addEventListener('load', one(el), { once: true });
        el.addEventListener('error', one(el), { once: true });
      }
    });
  }

  /**
   * 开屏揭幕：优先交给 BootSplash（js/ui/boot-splash.js）在确认应用状态后揭幕，
   * 揭幕前通过 onBeforeReveal 挂载目标覆层（避免底层今天页一闪而过），揭幕后再执行 onDone。
   * 可重复调用（boot() 的 finally 兜底），回调只会执行一次。
   */
  function dismissBootSplash(opts) {
    if (typeof opts === 'function') opts = { onDone: opts };
    opts = opts || {};
    var beforeCalled = false;
    var doneCalled = false;
    function beforeReveal() {
      if (beforeCalled) return;
      beforeCalled = true;
      if (typeof opts.onBeforeReveal === 'function') opts.onBeforeReveal();
    }
    function done() {
      if (doneCalled) return;
      doneCalled = true;
      if (typeof opts.onDone === 'function') opts.onDone();
    }
    if (global.BootSplash && typeof BootSplash.finish === 'function') {
      var daysLeft = null;
      try {
        var S0 = Store.get();
        daysLeft = computeDaysLeft(S0, (S0 && S0.settings && S0.settings.todayOverride) ? Engine.overall() : null);
      } catch (e) { daysLeft = null; }
      try {
        BootSplash.finish({ ready: opts.ready === true, daysLeft: daysLeft, onBeforeReveal: beforeReveal, onDone: done });
        return;
      } catch (e2) { /* 降级为直接移除 */ }
    }
    beforeReveal();
    var splash = document.getElementById('appBootSplash');
    if (splash) {
      if (splash.classList) splash.classList.add('is-hidden');
      else splash.hidden = true;
      setTimeout(function () {
        if (splash && splash.parentNode) splash.parentNode.removeChild(splash);
      }, 360);
    }
    if (document.documentElement && document.documentElement.classList) {
      document.documentElement.classList.remove('boot-splash-on', 'boot-splash-waiting');
    }
    done();
  }

  async function boot() {
    try {
      view = document.getElementById('view');
      pageTitle = document.getElementById('pageTitle');
      pageSub = document.getElementById('pageSub');
      nav = document.getElementById('nav');
      sidebar = document.getElementById('sidebar');

      if (global.BootSplash && typeof BootSplash.setPhase === 'function') BootSplash.setPhase('records');
      await Store.initialize();
      if (global.BootSplash && typeof BootSplash.setPhase === 'function') BootSplash.setPhase('desk');
      var stylesPromise = waitForAppStyles();
      if (stylesPromise) await stylesPromise;
      Store.subscribe(function (st, meta) {
        if (inRender) return;
        if (meta && meta.kind === 'save-status') {
          refreshSaveFooter(st || Store.get());
          return;
        }
        refreshChrome();
      });
      applyTheme();
      prewarmMathFonts();
      Engine.updateStreak();
      if (global.StudyFlow && typeof StudyFlow.ensurePolicyMigration === 'function') {
        try { StudyFlow.ensurePolicyMigration(); } catch (e) {}
      }

      // 探测本地 AI 服务（与开屏并行，不阻塞首屏渲染）
      if (global.StudySupport && typeof StudySupport.syncGeminiReviews === 'function') {
        StudySupport.syncGeminiReviews();
      }
      if (global.AI) {
        var inkAtInit = inkRevision();
        AI.init().then(function () {
          refreshChrome();
          if (['lesson', 'settings', 'dashboard'].indexOf(current) >= 0) {
            var ae = document.activeElement;
            var editingInView = !!(ae && view && view.contains && view.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/i.test(ae.tagName || ''));
            if (!editingInView && !keepClassroomDom(inkAtInit)) render();
          }
          if (AI.state().available) {
            var st = AI.state().status || {};
            console.log('[AI] 本地服务可用；模式=' + (st.mode || '') + ' 已配置=' + !!st.configured + ' 模型=' + (st.model || ''));
          }
        }).catch(function (e) { console.warn('[AI] 本地服务探测失败：' + (e && e.message)); });
      }


    // 导航
    nav.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('.nav-item, .nav-extra-item') : null;
      if (!a) return;
      e.preventDefault();
      go(a.getAttribute('data-page'));
      sidebar.classList.remove('open');
    });

    // 移动端菜单
    document.getElementById('menuBtn').addEventListener('click', function () {
      sidebar.classList.toggle('open');
    });
    view.addEventListener('click', function () { sidebar.classList.remove('open'); });

    // 重新载入页面（先强刷各页防抖草稿并等待 IndexedDB/手写库全部落盘，失败或超时留页防丢稿）
    var reloadBtn = document.getElementById('reloadBtn');
    if (reloadBtn) {
      reloadBtn.addEventListener('click', function () {
        safeReload({ reason: 'reload-btn' });
      });
    }

    // 主题切换：每次点击必然立即反转当前明暗态；切回与当前自动昼夜一致时恢复 auto
    document.getElementById('themeBtn').addEventListener('click', function () {
      var S = Store.get();
      var cur = S.settings.theme || 'auto';
      var autoDark = computeAutoDark();
      var currentlyDark = document.documentElement.getAttribute('data-theme') === 'dark';
      if (currentlyDark) {
        S.settings.theme = autoDark ? 'light' : (cur === 'dark' ? 'auto' : 'light');
      } else {
        S.settings.theme = autoDark ? (cur === 'light' ? 'auto' : 'dark') : 'dark';
      }
      Store.save();
      applyTheme();
      if (current === 'settings') render();
      var nowDark = document.documentElement.getAttribute('data-theme') === 'dark';
      var autoLabel = hasFuzhouSun() ? '自动 · 福州昼夜' : '跟随系统';
      UI.toast('主题：' + (S.settings.theme === 'auto' ? (autoLabel + (nowDark ? '（深色）' : '（浅色）')) : (nowDark ? '深色' : '浅色')));
    });

    // History entries carry only route identifiers; learning state stays in its original store.
    global.addEventListener('popstate', function (event) {
      var entry = event.state && event.state.gaokaoNavigation;
      if (entry && global.location.hash === '#' + entry.page && restoreEntry(entry)) go(entry.page, { history: false, scroll: false });
    });
    // hash 路由
    global.addEventListener('hashchange', function () {
      var r = parseRoute(global.location.hash);
      if (r.page && (r.page !== current || r.focus) && known(r.page)) go(r.page, { scroll: false, replace: true, focus: r.focus });
    });
    if (global.matchMedia) {
      try {
        global.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
          if (!hasFuzhouSun() && (Store.get().settings.theme || 'auto') === 'auto') applyTheme();
        });
      } catch (e) {}
    }

    // 定期巡检（每 60s：跨天切换新的"今天" + 福州天文昼夜跨越日出/日落点静默切主题，不打断编辑态）
    var lastDay = Engine.todayNum();
    setInterval(function () {
      var n = Engine.todayNum();
      if (n !== lastDay) { lastDay = n; render(); UI.toast('已进入新的一天：Day ' + n); }
      var Scur = Store.get();
      if (((Scur && Scur.settings && Scur.settings.theme) || 'auto') === 'auto') {
        var expected = computeAutoDark() ? 'dark' : 'light';
        var actual = document.documentElement.getAttribute('data-theme');
        if (expected !== actual) {
          applyTheme();
          if (current === 'settings') {
            var ae = document.activeElement;
            var editingInView = !!(ae && view && view.contains && view.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/i.test(ae.tagName || ''));
            if (!editingInView) render();
          }
        }
      }
    }, 60000);

    var startRoute = parseRoute(global.location.hash);
    var startHash = startRoute.page;
    var savedEntry = global.history && global.history.state && global.history.state.gaokaoNavigation;
    if (savedEntry && savedEntry.page === startHash) restoreEntry(savedEntry);
    var initialPage = known(startHash) ? startHash : 'today';
    if (global.FocusMode && typeof FocusMode.restoreSession === 'function') {
      FocusMode.restoreSession(initialPage);
    }
    go(initialPage, { scroll: false, replace: true, focus: startRoute.focus });
    if (document.documentElement && document.documentElement.classList) {
      document.documentElement.classList.remove('boot-splash-waiting');
    }

    // 在开屏破晓揭幕前先就位「入座自习」开场仪式，让虹膜直接揭开最终画面、杜绝底层「今天」页闪烁；揭幕后聚焦主按钮
    dismissBootSplash({
      ready: true,
      onBeforeReveal: function () {
        if (global.FocusMode && typeof FocusMode.maybeShowLaunchGate === 'function') {
          if (FocusMode.maybeShowLaunchGate(current === 'today' ? (startHash || '') : current)) {
            var fw = document.getElementById('focusWelcomeOverlay');
            if (fw && fw.classList) fw.classList.add('is-boot-revealed');
          }
        }
      },
      onDone: function () {
        if (global.FocusMode && typeof FocusMode.isWelcomeOpen === 'function' && FocusMode.isWelcomeOpen()) {
          var cta = document.querySelector('#focusWelcomeOverlay .focus-welcome-cta');
          if (cta && typeof cta.focus === 'function') {
            try { cta.focus({ preventScroll: true }); } catch (e) { cta.focus(); }
          }
        }
        if (global.StarMap && typeof StarMap.bootstrap === 'function') {
          var runStarBootstrap = function () { try { StarMap.bootstrap(); } catch (e) {} };
          if (typeof global.requestIdleCallback === 'function') {
            try { global.requestIdleCallback(runStarBootstrap, { timeout: 1500 }); } catch (e) { setTimeout(runStarBootstrap, 120); }
          } else {
            setTimeout(runStarBootstrap, 120);
          }
        }
        if (global.SceneBackdrop && typeof SceneBackdrop.schedulePreload === 'function') {
          SceneBackdrop.schedulePreload();
        }
      }
    });
    } finally {
      if (document.documentElement && document.documentElement.classList) {
        document.documentElement.classList.remove('boot-splash-waiting');
      }
      dismissBootSplash();
    }
  }

  global.App = {
    go: go,
    resumeEntry: function (entry) { if (restoreEntry(entry)) go(entry.page); },
    rerender: render,
    safeReload: safeReload,
    applyTheme: applyTheme,
    current: function () { return current; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
