/* ==========================================================================
   focus-mode.js — 全程沉浸专注心流 · 入座开场仪式 · 多课连上 · SVG ESC 暂停遮罩 · 防分心便签与疑惑联动
   严格 ES5 IIFE（仅使用 var / function），零外部依赖。
   ========================================================================== */
(function (global) {
  'use strict';

  var h = UI.h;
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var WELCOME_SESSION_KEY = 'gk.focusWelcome.seen';
  var FOCUS_SESSION_KEY = 'gk.focusMode.session.v1';
  var FOCUS_SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000;
  var FOCUS_RESTORABLE_ROUTES = {
    courseStudy: 1,
    courseMaterials: 1,
    englishCompletion: 1,
    physicsStudy: 1,
    subjectStudy: 1,
    scienceCompletion: 1,
    lesson: 1,
    physicsCheck: 1,
    remediationStudy: 1,
    remediationCompletion: 1,
    paperStudy: 1,
    topicTest: 1,
    speechOutput: 1
  };
  var RING_GOAL_SECONDS = 45 * 60; /* 45 分钟一节课标准光环周期 */
  var AWAY_AUTO_PAUSE_MS = 60 * 1000; /* 切离窗口满 60 秒返回时自动暂停并剔除离开时长 */
  var COMPLETION_ROUTES = {
    scienceCompletion: 1,
    englishCompletion: 1,
    remediationCompletion: 1
  };

  var active = false;
  var paused = false;
  var notesTab = 'scratch'; /* 'scratch' | 'doubts' */
  var elapsedMs = 0;
  var lastClockAt = 0;
  var lastPillMinutes = -1;
  var hiddenAt = 0;
  var elapsedAtHide = 0;
  var shortAwayTimer = null;
  var awayNoticeMins = 0;
  var awayShortPulseMs = 15 * 1000;
  var ticker = null;
  var navigating = false;
  var focusSessionGen = 0;
  var resolvingDoubt = false;
  var pendingDesktopFsSync = false;
  var reloadingPage = false;

  var notesSaveTimer = null;
  var pendingNotesText = null;
  var notesStatusText = '';
  var notesStatusError = false;
  var notesStatusEl = null;
  var undoClearTimer = null;
  var undoClearSnapshot = null;
  var scratchTabCountEl = null;

  var floatingBar = null;
  var pillTimeEl = null;
  var pillSepEl = null;
  var pillProgEl = null;
  var pillAnnotBtn = null;
  var pillScratchBtn = null;
  var pillAskBtn = null;

  var pauseOverlay = null;
  var pauseDialog = null;
  var pauseStageMinEl = null;
  var pauseStageClockEl = null;
  var pausePrevFocus = null;

  var welcomeOverlay = null;
  var welcomeOpen = false;
  var welcomeDismissTimer = null;
  var completionFocusTimer = null;
  var scrollLocked = false;

  function doc() { return global.document; }
  function focusNoScroll(el) {
    if (!el || typeof el.focus !== 'function') return;
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
  }

  function isInteractiveBrowser() {
    if (global.__DISABLE_FOCUS_WELCOME__) return false;
    if (global.__FORCE_FOCUS_WELCOME__) return true;
    return !!((global.HTMLElement || (global.navigator && global.navigator.userAgent)) && typeof global.requestAnimationFrame === 'function');
  }

  function readSessionFlag(key) {
    try { return global.sessionStorage && typeof global.sessionStorage.getItem === 'function' ? global.sessionStorage.getItem(key) : null; } catch (e) { return null; }
  }
  function writeSessionFlag(key, val) {
    try { if (global.sessionStorage && typeof global.sessionStorage.setItem === 'function') global.sessionStorage.setItem(key, String(val)); } catch (e) {}
  }
  function removeSessionFlag(key) {
    try { if (global.sessionStorage && typeof global.sessionStorage.removeItem === 'function') global.sessionStorage.removeItem(key); } catch (e) {}
  }
  function clearFocusSession() { removeSessionFlag(FOCUS_SESSION_KEY); }

  function persistFocusSession() {
    if (!active) { clearFocusSession(); return; }
    syncClock();
    try {
      writeSessionFlag(FOCUS_SESSION_KEY, JSON.stringify({
        active: true, paused: !!paused, elapsedMs: Math.max(0, Math.floor(elapsedMs || 0)), savedAt: Date.now()
      }));
    } catch (e) {}
  }

  function readFocusSession() {
    var raw = readSessionFlag(FOCUS_SESSION_KEY);
    if (!raw) return null;
    try {
      var data = JSON.parse(raw);
      if (!data || data.active !== true) return null;
      var savedAt = Number(data.savedAt || 0);
      if (savedAt > 0 && Math.abs(Date.now() - savedAt) > FOCUS_SESSION_MAX_AGE_MS) { clearFocusSession(); return null; }
      return { active: true, paused: !!data.paused, elapsedMs: Math.max(0, Number(data.elapsedMs) || 0), savedAt: savedAt };
    } catch (e) {
      clearFocusSession();
      return null;
    }
  }

  function syncClock() {
    if (!active) return;
    var now = Date.now();
    if (!paused && !hiddenAt && lastClockAt > 0 && now > lastClockAt) elapsedMs += (now - lastClockAt);
    lastClockAt = now;
  }
  function elapsedSeconds() { syncClock(); return Math.max(0, Math.floor(elapsedMs / 1000)); }
  function elapsedMinutes() { return Math.floor(elapsedSeconds() / 60); }
  function formatClock(sec) {
    var total = Math.max(0, Math.floor(sec || 0)), m = Math.floor(total / 60), s = total % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function clearUndoClearTimer() {
    if (undoClearTimer && typeof global.clearTimeout === 'function') global.clearTimeout(undoClearTimer);
    undoClearTimer = null; undoClearSnapshot = null;
  }
  function clearCompletionFocusTimer() {
    if (completionFocusTimer && typeof global.clearTimeout === 'function') global.clearTimeout(completionFocusTimer);
    completionFocusTimer = null;
  }
  function clearShortAwayTimer() {
    if (shortAwayTimer && typeof global.clearTimeout === 'function') global.clearTimeout(shortAwayTimer);
    shortAwayTimer = null;
  }
  function flashFloatingBarReturn() {
    if (!floatingBar || !floatingBar.classList || floatingBar.hidden) return;
    clearShortAwayTimer();
    floatingBar.classList.add('is-welcome-back');
    if (typeof global.setTimeout === 'function') {
      shortAwayTimer = global.setTimeout(function () {
        shortAwayTimer = null;
        if (floatingBar && floatingBar.classList && floatingBar.isConnected !== false) {
          floatingBar.classList.remove('is-welcome-back');
        }
      }, 1800);
    }
  }

  function setAppInert(flag) {
    var d = doc(), appEl = d && d.getElementById ? d.getElementById('app') : null;
    if (!appEl) return;
    try { appEl.inert = !!flag; } catch (e) {}
    if (typeof appEl.setAttribute === 'function' && typeof appEl.removeAttribute === 'function') {
      if (flag) { appEl.setAttribute('inert', ''); appEl.setAttribute('aria-hidden', 'true'); }
      else { appEl.removeAttribute('inert'); appEl.removeAttribute('aria-hidden'); }
    }
  }
  function syncBackgroundInert() { setAppInert(!!(paused || welcomeOpen)); }

  function syncScrollLock() {
    var d = doc();
    if (!d || !d.body) return;
    var wantLock = !!(paused || welcomeOpen);
    if (wantLock && !scrollLocked) {
      var docW = (d.documentElement && typeof d.documentElement.clientWidth === 'number') ? d.documentElement.clientWidth : 0;
      var winW = typeof global.innerWidth === 'number' ? global.innerWidth : 0;
      var sbw = (winW > 0 && docW > 0) ? Math.max(0, winW - docW) : 0;
      if (d.body.style && typeof d.body.style.setProperty === 'function') {
        if (sbw > 0) d.body.style.setProperty('--focus-scrollbar-comp', sbw + 'px');
        else if (typeof d.body.style.removeProperty === 'function') d.body.style.removeProperty('--focus-scrollbar-comp');
      }
      scrollLocked = true;
    } else if (!wantLock && scrollLocked) {
      if (d.body.style && typeof d.body.style.removeProperty === 'function') d.body.style.removeProperty('--focus-scrollbar-comp');
      scrollLocked = false;
    }
    if (d.body.classList) {
      d.body.classList.toggle('focus-pause-open', !!paused);
      d.body.classList.toggle('focus-welcome-open', !!welcomeOpen);
    }
  }

  function getFocusableElements(container) {
    if (!container || typeof container.querySelectorAll !== 'function') return [];
    var nodes = container.querySelectorAll('button, [href], input, select, textarea, [tabindex]'), out = [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || el.disabled || el.hidden) continue;
      if (typeof el.getAttribute === 'function' && el.getAttribute('tabindex') === '-1') continue;
      var cur = el, vis = true;
      while (cur && cur !== container) { if (cur.hidden) { vis = false; break; } cur = cur.parentNode; }
      if (vis) out.push(el);
    }
    return out;
  }

  function hasHigherModalOverPause() {
    var d = doc();
    if (!d) return false;
    var modalBack = d.getElementById ? d.getElementById('modalBack') : null;
    if (modalBack && !modalBack.hidden) return true;
    var doubtLb = d.querySelector ? d.querySelector('.doubt-image-lightbox') : null;
    return !!(doubtLb && !doubtLb.hidden);
  }

  function trapFocusKeyDown(e, container) {
    if (!container) return;
    var d = doc(), focusables = getFocusableElements(container);
    if (!focusables.length) { if (e.preventDefault) e.preventDefault(); focusNoScroll(container); return; }
    var first = focusables[0], last = focusables[focusables.length - 1], ae = d && d.activeElement;
    var inside = !!(ae && typeof container.contains === 'function' && container.contains(ae));
    if (!inside) { if (e.preventDefault) e.preventDefault(); focusNoScroll(e.shiftKey ? last : first); return; }
    if (e.shiftKey && ae === first) { if (e.preventDefault) e.preventDefault(); focusNoScroll(last); }
    else if (!e.shiftKey && ae === last) { if (e.preventDefault) e.preventDefault(); focusNoScroll(first); }
  }

  function readScrollY() {
    if (typeof global.scrollY === 'number') return global.scrollY;
    var d = doc();
    return (d && d.documentElement && typeof d.documentElement.scrollTop === 'number') ? d.documentElement.scrollTop : 0;
  }

  function syncFloatingBarQuiet() {
    if (!floatingBar || !floatingBar.classList) return;
    if (!active || paused || floatingBar.hidden) { floatingBar.classList.remove('is-quiet'); return; }
    var annotOn = !!(global.Scratchpad && typeof Scratchpad.isAnnotating === 'function' && Scratchpad.isAnnotating());
    var scratchOn = !!(global.Scratchpad && typeof Scratchpad.isOpen === 'function' && Scratchpad.isOpen());
    var assistOn = !!(global.StudyAssist && typeof StudyAssist.isOpen === 'function' && StudyAssist.isOpen());
    var doubtOn = !!(global.DoubtAnnotator && typeof DoubtAnnotator.isActive === 'function' && DoubtAnnotator.isActive());
    floatingBar.classList.toggle('is-quiet', !annotOn && !scratchOn && !assistOn && !doubtOn && readScrollY() > 140);
  }

  function todayStats() {
    var plan = (global.StudyFlow && typeof StudyFlow.plan === 'function') ? StudyFlow.plan() : null;
    var items = (plan && Array.isArray(plan.items)) ? plan.items : [];
    var done = 0;
    for (var i = 0; i < items.length; i++) {
      if (StudyFlow.done(items[i])) done += 1;
    }
    return { total: items.length, done: done, remaining: Math.max(0, items.length - done) };
  }

  function subjectName(sid) {
    return (global.Subjects && Subjects.registry && Subjects.registry[sid] && Subjects.registry[sid].name) || sid || '';
  }

  function itemKindBadge(item) {
    if (!item) return '今日学习';
    if (item.kind === 'remediation') return '错题补习';
    if (item.kind === 'check') return '独立检测';
    if (global.StudyFlow && typeof StudyFlow.isReview === 'function' && StudyFlow.isReview(item)) {
      if (item.reviewKind === 'consolidate') return '巩固复习';
      if (item.reviewKind === 'cooldown') return '冷却复核';
      if (item.reviewKind === 'light') return '轻量复习';
      return '到期复习';
    }
    return '一轮精讲';
  }

  function readExamDateRaw() {
    var S = (global.Store && typeof Store.get === 'function') ? Store.get() : null;
    return (S && S.settings && S.settings.examDate && S.settings.examDate !== '2027-06-08') ? S.settings.examDate : '2027-06-07';
  }
  function computeGaokaoYear() {
    var m = /^(\d{4})/.exec(String(readExamDateRaw() || '').trim());
    return m ? m[1] : '2027';
  }
  function computeGaokaoDaysLeft() {
    var S = (global.Store && typeof Store.get === 'function') ? Store.get() : null;
    if (S && S.settings && S.settings.todayOverride && global.Engine && typeof Engine.overall === 'function') {
      var ov = Engine.overall();
      if (ov && typeof ov.daysLeft === 'number') return Math.max(0, ov.daysLeft);
    }
    var parts = String(readExamDateRaw()).split('-');
    if (parts.length === 3) {
      var examDt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      if (!isNaN(examDt.getTime())) {
        var now = new Date(); now.setHours(0, 0, 0, 0);
        return Math.max(0, Math.round((examDt.getTime() - now.getTime()) / 86400000));
      }
    }
    if (global.Engine && typeof Engine.overall === 'function') {
      var o = Engine.overall();
      if (o && typeof o.daysLeft === 'number') return Math.max(0, o.daysLeft);
    }
    return 0;
  }
  function formatTodayDateCN() {
    var now = new Date(), wk = ['日', '一', '二', '三', '四', '五', '六'][now.getDay()];
    return now.getFullYear() + ' 年 ' + (now.getMonth() + 1) + ' 月 ' + now.getDate() + ' 日 · 周' + wk;
  }
  function greetingForHour() {
    var S = (global.Store && typeof Store.get === 'function') ? Store.get() : null;
    var nick = S && S.settings && S.settings.studentName ? String(S.settings.studentName).trim() : '';
    var prefix = nick ? (nick + '，') : '', hr = new Date().getHours();
    if (hr < 6) return prefix + '夜深人静，稳住呼吸再推进一节';
    if (hr < 11) return prefix + '早安，书桌已静好，先拿稳今天第一节';
    if (hr < 14) return prefix + '午间清静，坐下来专注这一段';
    if (hr < 18) return prefix + '午后沉心，一节一节踏实往前推';
    return prefix + '夜色安静，台灯已亮，安心进入学习状态';
  }
  function buildWelcomeScene() {
    if (global.TransitionScenes && typeof TransitionScenes.buildScene === 'function') {
      return TransitionScenes.buildScene('welcome');
    }
    return h('div.ft-scene.ft-scene-welcome', { 'aria-hidden': 'true' });
  }

  function currentCourseInfo() {
    var cur = (global.StudySupport && typeof StudySupport.current === 'function') ? StudySupport.current() : null;
    if (cur && cur.title) {
      var sn = subjectName(cur.subject);
      return {
        subject: cur.subject || '',
        label: sn ? (sn + ' · ' + cur.title) : cur.title
      };
    }
    var d = doc();
    var titleEl = d && d.getElementById ? d.getElementById('pageTitle') : null;
    var txt = titleEl && titleEl.textContent ? String(titleEl.textContent).trim() : '';
    return { subject: '', label: txt || '当前学习任务' };
  }

  /* ---------------- 持久化专注便签（Store.get().ui.focusNotes，兼容自由便签 + 闪念条目） ---------------- */
  function normalizeItems(arr) {
    if (!Array.isArray(arr)) return [];
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var it = arr[i];
      if (!it || typeof it !== 'object') continue;
      var txt = typeof it.text === 'string' ? it.text.trim() : '';
      if (!txt) continue;
      out.push({
        id: it.id ? String(it.id) : ('fn-' + i),
        text: txt,
        done: !!it.done,
        createdAt: typeof it.createdAt === 'string' ? it.createdAt : ''
      });
    }
    return out;
  }

  function readNotes() {
    if (!global.Store || typeof Store.get !== 'function') return { text: '', items: [], updatedAt: '' };
    var s = Store.get();
    var ui = s && s.ui && typeof s.ui === 'object' ? s.ui : null;
    var fn = ui && ui.focusNotes && typeof ui.focusNotes === 'object' && !Array.isArray(ui.focusNotes) ? ui.focusNotes : null;
    return {
      text: fn && typeof fn.text === 'string' ? fn.text : '',
      items: normalizeItems(fn && fn.items),
      updatedAt: fn && typeof fn.updatedAt === 'string' ? fn.updatedAt : ''
    };
  }

  function hasAnyNotes(n) {
    if (!n) return false;
    return !!(String(n.text || '').trim() || (Array.isArray(n.items) && n.items.length > 0));
  }

  function updateNotesStatusNode() {
    if (!notesStatusEl) return;
    var cur = readNotes();
    notesStatusEl.textContent = notesStatusText || (hasAnyNotes(cur) ? '已自动保存到本机' : '尚无便签内容');
    notesStatusEl.classList.toggle('is-error', !!notesStatusError);
  }

  function saveNotesPayload(nextText, nextItems, customStatus) {
    if (notesDebouncer) {
      notesDebouncer.cancel();
    } else if (notesSaveTimer) {
      global.clearTimeout(notesSaveTimer);
      notesSaveTimer = null;
    }
    pendingNotesText = null;
    if (!global.Store || typeof Store.get !== 'function') {
      notesStatusText = '存储不可用，请保留页面';
      notesStatusError = true;
      updateNotesStatusNode();
      return { ok: false };
    }
    var cur = readNotes();
    var finalText = nextText !== undefined ? String(nextText || '') : cur.text;
    var finalItems = nextItems !== undefined ? normalizeItems(nextItems) : cur.items;
    var s = Store.get();
    if (!s.ui || typeof s.ui !== 'object') s.ui = {};
    s.ui.focusNotes = {
      text: finalText,
      items: finalItems,
      updatedAt: new Date().toISOString()
    };
    var res = Store.save(true, { draftOnly: true });
    var doneLabel = customStatus || (hasAnyNotes(s.ui.focusNotes) ? '已自动保存到本机' : '便签已清空并保存');
    if (res && res.ok === false) {
      notesStatusText = '尚未保存：' + (res.error || '请检查本机存储');
      notesStatusError = true;
    } else if (res && res.pending && typeof Store.onWriteSettled === 'function') {
      notesStatusText = '正在保存到本机…';
      notesStatusError = false;
      var wSeq = res.seq;
      Store.onWriteSettled(wSeq, function (st) {
        if (typeof Store.writeSeq === 'function' && Store.writeSeq() !== wSeq) return;
        notesStatusError = !st || !st.ok || !!st.pending;
        notesStatusText = notesStatusError ? ('尚未保存：' + ((st && st.error) || '请检查本机存储')) : doneLabel;
        updateNotesStatusNode();
      });
    } else {
      notesStatusText = doneLabel;
      notesStatusError = false;
    }
    updateNotesStatusNode();
    return res;
  }

  function commitNotes(text) {
    return saveNotesPayload(text, undefined);
  }

  var notesDebouncer = (global.AsyncUtils && typeof AsyncUtils.createDebouncer === 'function')
    ? AsyncUtils.createDebouncer(function (txt) { commitNotes(txt != null ? txt : ''); }, 300)
    : null;

  function scheduleNotesSave(text) {
    var val = String(text || '');
    pendingNotesText = val;
    notesStatusText = '正在保存…';
    notesStatusError = false;
    updateNotesStatusNode();
    if (notesDebouncer) {
      notesDebouncer.schedule(val);
      return;
    }
    if (notesSaveTimer) global.clearTimeout(notesSaveTimer);
    notesSaveTimer = global.setTimeout(function () {
      notesSaveTimer = null;
      commitNotes(pendingNotesText != null ? pendingNotesText : '');
    }, 300);
  }

  function flushPendingNotes() {
    if (notesDebouncer) {
      notesDebouncer.flush();
      return;
    }
    if (notesSaveTimer) {
      global.clearTimeout(notesSaveTimer);
      notesSaveTimer = null;
      if (pendingNotesText !== null) {
        commitNotes(pendingNotesText);
      }
    }
  }

  /* ---------------- 悬浮专注微条 ---------------- */
  function openAskAssist() {
    if (global.StudyAssist && typeof StudyAssist.toggle === 'function') {
      StudyAssist.toggle();
      return;
    }
    var d = doc();
    if (!d) return;
    var topAsk = d.getElementById ? d.getElementById('askAiBtn') : null;
    if (topAsk && typeof topAsk.onclick === 'function') {
      topAsk.onclick();
      return;
    }
    if (!global.StudyAssist || typeof StudyAssist.identity !== 'function' || typeof StudyAssist.open !== 'function') return;
    var key = StudyAssist.identity();
    if (!key) return;
    var curRoot = (d.querySelector && (d.querySelector('#view .science-reading,#view .teaching-sheet') || d.getElementById('view')));
    if (!curRoot) return;
    var snapshot = (typeof StudyAssist.capture === 'function') ? StudyAssist.capture(global.getSelection && global.getSelection()) : null;
    if (!snapshot || snapshot.node !== curRoot) {
      var heading = d.querySelector ? d.querySelector('#view .teaching-header h2,#view .science-heading h2') : null;
      var adj = (typeof StudyAssist.visibleText === 'function') ? StudyAssist.visibleText(curRoot) : String(curRoot.textContent || '').slice(0, 1200);
      snapshot = { key: key, node: curRoot, text: '', adjacent: adj, course: heading ? heading.textContent : '', formula: null };
    }
    StudyAssist.open(snapshot, 'ask');
  }

  function ensureFloatingBar() {
    var d = doc();
    if (!d || !d.body) return null;
    if (floatingBar && floatingBar.parentNode) return floatingBar;
    pillTimeEl = h('span.focus-pill-time', { text: '已专注 0 分钟' });
    pillSepEl = h('span.focus-pill-sep', { text: '·', 'aria-hidden': 'true' });
    pillProgEl = h('span.focus-pill-progress', { text: '' });
    pillAnnotBtn = h('button#focusAnnotateBtn.focus-pill-btn.focus-pill-annotate', {
      type: 'button',
      text: '原题批注',
      title: '开启或收起原题批注（Alt+Shift+A；V 切答题 · 按住空格临时答题）',
      onclick: function (ev) {
        if (global.Scratchpad && typeof Scratchpad.toggleAnnotate === 'function') {
          Scratchpad.toggleAnnotate();
        }
        if (ev && ev.detail > 0 && typeof this.blur === 'function') {
          try { this.blur(); } catch (err) {}
        }
      }
    });
    var pillDoubtBtn = h('button#focusDoubtBtn.focus-pill-btn.focus-pill-doubt', {
      type: 'button',
      text: '圈选疑惑',
      title: '框选截图并直接发给 AI（快捷键 K1 / Alt+D / F6）',
      onclick: function (ev) {
        if (global.DoubtAnnotator && typeof DoubtAnnotator.toggleCaptureMode === 'function') {
          DoubtAnnotator.toggleCaptureMode();
        }
        if (ev && ev.detail > 0 && typeof this.blur === 'function') {
          try { this.blur(); } catch (err) {}
        }
      }
    });
    pillScratchBtn = h('button#focusScratchBtn.focus-pill-btn.focus-pill-scratch', {
      type: 'button',
      text: '草稿纸',
      title: '打开或收起手绘草稿纸（快捷键 Alt+S）',
      onclick: function (ev) {
        if (global.Scratchpad && typeof Scratchpad.toggle === 'function') {
          Scratchpad.toggle();
        }
        if (ev && ev.detail > 0 && typeof this.blur === 'function') {
          try { this.blur(); } catch (err) {}
        }
      }
    });
    pillAskBtn = h('button#focusAskBtn.focus-pill-btn.focus-pill-ask', {
      type: 'button',
      text: '问 AI',
      title: '打开或关闭问 AI（K2 / Alt+A）',
      hidden: true,
      onclick: function (ev) {
        openAskAssist();
        if (ev && ev.detail > 0 && typeof this.blur === 'function') {
          try { this.blur(); } catch (err) {}
        }
      }
    });
    var escBtn = h('button.focus-pill-btn.focus-pill-esc', {
      type: 'button',
      text: 'ESC 暂停',
      title: '暂停专注、记便签或退出（也可按键盘 Esc）',
      onclick: function () { openPause(); }
    });
    floatingBar = h('aside#focusFloatingBar.focus-floating-bar', {
      'aria-label': '专注模式状态栏',
      hidden: true
    }, [
      h('span.focus-pill-dot', { 'aria-hidden': 'true' }),
      pillTimeEl,
      pillSepEl,
      pillProgEl,
      pillDoubtBtn,
      pillAnnotBtn,
      pillScratchBtn,
      pillAskBtn,
      escBtn
    ]);
    d.body.appendChild(floatingBar);
    return floatingBar;
  }

  function updateFloatingBar() {
    if (!active) {
      if (floatingBar) floatingBar.hidden = true;
      return;
    }
    var bar = ensureFloatingBar();
    if (!bar) return;
    bar.hidden = false;
    bar.classList.toggle('is-paused', !!paused);

    var mins = elapsedMinutes();
    lastPillMinutes = mins;
    if (pillTimeEl) pillTimeEl.textContent = '已专注 ' + mins + ' 分钟';

    var stats = todayStats();
    if (pillProgEl && pillSepEl) {
      if (stats.total > 0) {
        pillProgEl.textContent = '今日 ' + stats.done + '/' + stats.total;
        pillProgEl.hidden = false;
        pillSepEl.hidden = false;
      } else {
        pillProgEl.hidden = true;
        pillSepEl.hidden = true;
      }
    }

    var assistKey = (global.StudyAssist && typeof StudyAssist.identity === 'function') ? StudyAssist.identity() : '';
    var assistOpen = !!(global.StudyAssist && typeof StudyAssist.isOpen === 'function' && StudyAssist.isOpen());
    if (pillAskBtn) {
      pillAskBtn.hidden = !assistKey;
      pillAskBtn.classList.toggle('is-active', assistOpen);
      pillAskBtn.setAttribute('aria-pressed', assistOpen ? 'true' : 'false');
    }
    if (pillAnnotBtn) {
      var annotActive = !!(global.Scratchpad && typeof Scratchpad.isAnnotating === 'function' && Scratchpad.isAnnotating());
      var annotHas = !!(global.Scratchpad && typeof Scratchpad.getState === 'function' && Scratchpad.getState().annotStrokeCount > 0);
      pillAnnotBtn.hidden = !(global.Scratchpad && typeof Scratchpad.toggleAnnotate === 'function');
      pillAnnotBtn.classList.toggle('is-active', annotActive);
      pillAnnotBtn.classList.toggle('has-marks', annotHas);
      pillAnnotBtn.setAttribute('aria-pressed', annotActive ? 'true' : 'false');
    }
    if (pillScratchBtn) {
      var spOpen = !!(global.Scratchpad && typeof Scratchpad.isOpen === 'function' && Scratchpad.isOpen());
      pillScratchBtn.hidden = !global.Scratchpad;
      pillScratchBtn.classList.toggle('is-active', spOpen);
      pillScratchBtn.setAttribute('aria-pressed', spOpen ? 'true' : 'false');
    }
    if (global.DoubtAnnotator && typeof DoubtAnnotator.syncEntryButtons === 'function') {
      DoubtAnnotator.syncEntryButtons();
    }
    syncFloatingBarQuiet();
  }

  function onTick() {
    if (!active) {
      stopTicker();
      return;
    }
    syncClock();
    var mins = Math.floor(Math.max(0, Math.floor(elapsedMs / 1000)) / 60);
    if (mins !== lastPillMinutes) {
      lastPillMinutes = mins;
      if (pillTimeEl) pillTimeEl.textContent = '已专注 ' + mins + ' 分钟';
      persistFocusSession();
    }
  }

  function startTicker() {
    stopTicker();
    lastClockAt = Date.now();
    if (typeof global.setInterval === 'function') {
      ticker = global.setInterval(onTick, 1000);
    }
  }

  function stopTicker() {
    if (ticker && typeof global.clearInterval === 'function') {
      global.clearInterval(ticker);
    }
    ticker = null;
  }

  /* ---------------- 三幕微立体静物插画与视差委托（TransitionScenes） ---------------- */
  function tsBind(slot, listenEl, sceneEl) {
    if (global.TransitionScenes && typeof TransitionScenes.bindSlot === 'function') {
      TransitionScenes.bindSlot(slot, listenEl, sceneEl);
    }
  }

  function tsClear(slot) {
    if (global.TransitionScenes && typeof TransitionScenes.clearSlot === 'function') {
      TransitionScenes.clearSlot(slot);
    }
  }

  function buildFocusSvg(sec) {
    if (global.TransitionScenes && typeof TransitionScenes.buildPauseScene === 'function') {
      return TransitionScenes.buildPauseScene(sec);
    }
    var d = doc();
    if (d && typeof d.createElementNS === 'function') {
      var arc = d.createElementNS(SVG_NS, 'circle');
      arc.setAttribute('class', 'focus-svg-progress-arc');
      var fallback = d.createElementNS(SVG_NS, 'svg');
      fallback.setAttribute('class', 'focus-pause-svg');
      fallback.appendChild(arc);
      return fallback;
    }
    return h('div.focus-svg-progress-arc');
  }

  /* 阶段化稳态心理学短句（精准三档，温和克制不油腻） */
  function steadyMindCopy(mins) {
    if (mins < 5) {
      return '万事开头前 5 分钟最容易走神，再坚持几分钟就能顺下来。';
    }
    if (mins < 25) {
      return '已经进入状态了，把突然冒出的杂事记在右边，别让思路断掉。';
    }
    return '已经稳稳投入这么久了，喝口水深呼吸，准备好就继续。';
  }

  /* ---------------- 本课疑惑笔记读取与交互 ---------------- */
  function doubtStageLabel(course, doubt) {
    if (!course || !doubt) return '课程正文';
    if (doubt.region && doubt.region.questionId) return '题目 ' + doubt.region.questionId;
    if (doubt.region && doubt.region.sectionTitle) return doubt.region.sectionTitle;
    if (doubt.kind === 'region') return '框选批注';
    if (course.isGenericPage) return course.title || '学习页面';
    if (course.id && course.id.indexOf('M:') === 0) return '篇目阅读';
    if (doubt.stage === 'examples') return '例题 ' + ((Number(doubt.example) || 0) + 1);
    return '概念讲解';
  }

  function collectDoubtsData() {
    var cur = global.StudySupport
      ? (typeof StudySupport.pageContext === 'function' ? StudySupport.pageContext() : (typeof StudySupport.current === 'function' ? StudySupport.current() : null))
      : null;
    var curRows = (cur && typeof StudySupport.doubts === 'function') ? StudySupport.doubts(cur) : [];
    if (cur && curRows.length) {
      return {
        mode: 'course',
        course: cur,
        rows: curRows.map(function (d) { return { course: cur, doubt: d }; }),
        badgeCount: curRows.length
      };
    }
    var all = (global.StudySupport && typeof StudySupport.allDoubts === 'function') ? StudySupport.allDoubts() : [];
    all = all.slice().sort(function (a, b) {
      var ta = (a && a.doubt && a.doubt.createdAt) || '';
      var tb = (b && b.doubt && b.doubt.createdAt) || '';
      return String(tb).localeCompare(String(ta));
    });
    return {
      mode: cur ? 'course-empty' : 'recent',
      course: cur,
      rows: all.slice(0, 12),
      badgeCount: all.length
    };
  }

  function jumpToDoubt(course, doubt, ask) {
    closePause();
    var d = doc();
    var viewEl = d && d.getElementById ? d.getElementById('view') : null;
    if (global.StudyExperience && typeof StudyExperience.goDoubt === 'function' && viewEl && viewEl.firstElementChild) {
      StudyExperience.goDoubt(course, doubt, !!ask);
      return;
    }
    if (global.LearningUI && typeof LearningUI.openCourse === 'function') {
      var rawId = course.subject === 'english' ? String(course.id || '').replace(/^[KM]:/, '') : course.id;
      var kind = String(course.id || '').indexOf('M:') === 0 ? 'materials' : 'lessons';
      LearningUI.openCourse(course.subject, rawId, kind);
    }
  }

  function markDoubtResolved(course, doubt) {
    if (resolvingDoubt || !global.StudySupport || typeof StudySupport.resolveDoubt !== 'function') return;
    resolvingDoubt = true;
    var res = StudySupport.resolveDoubt(course, doubt.id, true);
    if (!res || !res.ok) {
      resolvingDoubt = false;
      if (global.UI && UI.toast) UI.toast((res && res.reason) || '疑惑状态暂未保存');
      return;
    }
    Promise.resolve().then(function () {
      if (global.Store && typeof Store.flush === 'function') return Store.flush();
      return { ok: true, pending: false };
    }).then(function (saved) {
      if (!saved || !saved.ok || saved.pending) throw new Error((saved && saved.error) || '保存尚未完成');
      resolvingDoubt = false;
      if (global.UI && UI.toast) UI.toast('已标记为弄懂');
      var cur = StudySupport.current ? StudySupport.current() : null;
      if (cur && cur.key === course.key && global.App && typeof App.rerender === 'function') {
        App.rerender();
      }
      if (paused) renderPauseDialog();
    }).catch(function (err) {
      resolvingDoubt = false;
      if (global.UI && UI.toast) UI.toast('保存未完成：' + ((err && err.message) || '请重试'));
    });
  }

  function renderDoubtRow(entry) {
    var course = entry.course;
    var doubt = entry.doubt;
    var subj = subjectName(course.subject);
    var meta = (subj ? subj + ' · ' : '') + (course.title || course.id) + ' · ' + doubtStageLabel(course, doubt);
    var content = StudySupport.doubtContent(doubt);
    var quoteNode = global.ChatMarkdown && typeof ChatMarkdown.render === 'function'
      ? ChatMarkdown.render(content.quote)
      : h('span', { text: content.quote });
    var thumbNode = (doubt.capture && doubt.capture.url)
      ? h('img.study-doubt-thumb', {
          src: doubt.capture.url,
          alt: '疑惑批注截图',
          title: '点击放大查看高清截图',
          onclick: function () {
            if (global.DoubtAnnotator && typeof DoubtAnnotator.openImageLightbox === 'function') {
              DoubtAnnotator.openImageLightbox(doubt.capture.url, content.note || '');
            }
          }
        })
      : null;

    return h('article.focus-doubt-item', [
      h('div.focus-doubt-meta', { text: meta }),
      content.clarify ? h('p.study-doubt-clarify', { text: content.clarify }) : null,
      content.note ? h('p.study-doubt-note', { text: content.note }) : null,
      thumbNode,
      content.quote ? h('blockquote.focus-doubt-quote', [quoteNode]) : null,
      h('div.focus-doubt-actions', [
        h('button.btn.sm', {
          type: 'button',
          text: '✓ 已弄懂',
          onclick: function () { markDoubtResolved(course, doubt); }
        }),
        h('button.btn.sm', {
          type: 'button',
          text: '回到原文',
          onclick: function () { jumpToDoubt(course, doubt, false); }
        }),
        (!course.isGenericPage && course.subject !== 'extracurricular') ? h('button.btn.sm.primary', {
          type: 'button',
          text: '问 AI',
          onclick: function () { jumpToDoubt(course, doubt, true); }
        }) : null
      ])
    ]);
  }

  /* ---------------- 暂停遮罩渲染 ---------------- */
  function ensurePauseOverlay() {
    var d = doc();
    if (!d || !d.body) return null;
    if (pauseOverlay && pauseOverlay.parentNode) return pauseOverlay;
    pauseDialog = h('div.focus-pause-dialog', {
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': '专注暂停界面',
      tabindex: '-1'
    });
    pauseOverlay = h('div#focusPauseOverlay.focus-pause-overlay', {
      hidden: true
    }, [pauseDialog]);
    d.body.appendChild(pauseOverlay);
    return pauseOverlay;
  }

  function updateScratchTabBadge(items) {
    if (!scratchTabCountEl) return;
    var pending = 0;
    for (var i = 0; i < (items || []).length; i++) {
      if (items[i] && !items[i].done) pending += 1;
    }
    scratchTabCountEl.textContent = pending > 0 ? String(pending) : '';
    scratchTabCountEl.hidden = pending <= 0;
  }

  function buildScratchNotesPane(savedNotes) {
    var curText = pendingNotesText !== null ? pendingNotesText : savedNotes.text;
    var quickIn = h('input.focus-quick-input', {
      type: 'text',
      maxlength: 200,
      'aria-label': '快速记一条闪念',
      placeholder: '记一条突然冒出的事，按 Enter 立刻收进列表…'
    });
    var quickListWrap = h('div.focus-quick-list-wrap');
    var ta = h('textarea.focus-notes-textarea', {
      rows: (savedNotes.items && savedNotes.items.length) ? 5 : 7,
      maxlength: 4000,
      'aria-label': '专注临时便签',
      placeholder: '或在这里自由写下多行想法、推导草稿与下课待办…'
    });
    ta.value = curText;

    notesStatusEl = h('span.focus-notes-status', { role: 'status', 'aria-live': 'polite' });
    if (!notesStatusText) {
      notesStatusText = (curText.trim() || (savedNotes.items && savedNotes.items.length)) ? '已自动保存到本机' : '尚无便签内容';
      notesStatusError = false;
    }
    updateNotesStatusNode();

    var clearBtn = h('button.btn.sm', {
      type: 'button',
      text: '清空便签',
      disabled: !curText.trim() && !(savedNotes.items && savedNotes.items.length)
    });
    var undoBtn = h('button.btn.sm.focus-notes-undo-btn', {
      type: 'button',
      text: '撤销清空',
      hidden: !undoClearSnapshot
    });

    function hideUndo() {
      clearUndoClearTimer();
      undoBtn.hidden = true;
    }

    function syncClearBtn(items) {
      var list = items !== undefined ? items : readNotes().items;
      clearBtn.disabled = !ta.value.trim() && !(list && list.length);
    }

    function renderQuickList(items, focusSpec) {
      var oldList = quickListWrap.querySelector ? quickListWrap.querySelector('.focus-quick-list') : null;
      var prevScroll = oldList ? oldList.scrollTop : 0;
      UI.clear(quickListWrap);
      if (items && items.length) {
        var rows = items.map(function (it, idx) {
          var cb = h('input.focus-quick-cb', {
            type: 'checkbox',
            checked: !!it.done,
            'data-item-id': it.id,
            'aria-label': '标记「' + it.text + '」已处理',
            onchange: function () {
              hideUndo();
              flushPendingNotes();
              var latest = readNotes();
              var nextItems = latest.items.map(function (row) {
                return row.id === it.id ? Object.assign({}, row, { done: !!cb.checked }) : row;
              });
              saveNotesPayload(latest.text, nextItems, cb.checked ? '已标记处理' : '已恢复待办');
              renderQuickList(nextItems, { kind: 'cb', id: it.id });
            }
          });
          var delBtn = h('button.focus-quick-del', {
            type: 'button',
            title: '移除这条闪念',
            'aria-label': '移除闪念',
            text: '×',
            onclick: function () {
              hideUndo();
              flushPendingNotes();
              var latest = readNotes();
              var nextItems = latest.items.filter(function (row) { return row.id !== it.id; });
              saveNotesPayload(latest.text, nextItems, '已移除闪念');
              renderQuickList(nextItems, { kind: 'del', index: Math.min(idx, nextItems.length - 1) });
            }
          });
          return h('div.focus-quick-item' + (it.done ? '.is-done' : ''), [
            h('label.focus-quick-label', [cb, h('span.focus-quick-text', { text: it.text })]),
            delBtn
          ]);
        });
        var listEl = h('div.focus-quick-list', rows);
        quickListWrap.appendChild(listEl);
        if (prevScroll > 0) listEl.scrollTop = prevScroll;
      }
      ta.rows = (items && items.length) ? 5 : 7;
      syncClearBtn(items);
      updateScratchTabBadge(items);
      if (focusSpec) {
        var nextFocus = null;
        if (focusSpec.kind === 'input') nextFocus = quickIn;
        else if (focusSpec.kind === 'cb' && quickListWrap.querySelector) nextFocus = quickListWrap.querySelector('.focus-quick-cb[data-item-id="' + focusSpec.id + '"]');
        else if (focusSpec.kind === 'del') {
          var dels = quickListWrap.querySelectorAll ? quickListWrap.querySelectorAll('.focus-quick-del') : [];
          nextFocus = (focusSpec.index >= 0 && dels[focusSpec.index]) ? dels[focusSpec.index] : quickIn;
        }
        focusNoScroll(nextFocus);
      }
    }

    function addQuickItem() {
      var val = String(quickIn.value || '').trim();
      if (!val) {
        if (quickIn.focus) quickIn.focus();
        return;
      }
      hideUndo();
      flushPendingNotes();
      var latest = readNotes();
      var nextItems = [{
        id: 'fn-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        text: val,
        done: false,
        createdAt: new Date().toISOString()
      }].concat(latest.items);
      quickIn.value = '';
      saveNotesPayload(latest.text, nextItems, '已记下闪念并自动保存');
      renderQuickList(nextItems, { kind: 'input' });
    }

    quickIn.addEventListener('keydown', function (e) {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        addQuickItem();
      }
    });

    clearBtn.onclick = function () {
      flushPendingNotes();
      var prev = readNotes();
      if (!hasAnyNotes(prev)) return;
      clearUndoClearTimer();
      undoClearSnapshot = { text: prev.text, items: prev.items.slice() };
      ta.value = '';
      saveNotesPayload('', [], '便签已清空（5 秒内可撤销）');
      undoBtn.hidden = false;
      renderQuickList([]);
      if (typeof global.setTimeout === 'function') {
        undoClearTimer = global.setTimeout(function () {
          undoClearTimer = null;
          undoClearSnapshot = null;
          if (undoBtn && undoBtn.isConnected !== false) undoBtn.hidden = true;
          if (notesStatusText === '便签已清空（5 秒内可撤销）') {
            notesStatusText = '便签已清空并保存';
            updateNotesStatusNode();
          }
        }, 5000);
      }
    };

    undoBtn.onclick = function () {
      if (!undoClearSnapshot) return;
      var snap = undoClearSnapshot;
      hideUndo();
      ta.value = snap.text;
      saveNotesPayload(snap.text, snap.items, '已恢复便签内容');
      renderQuickList(snap.items);
    };

    ta.addEventListener('input', function () {
      if (undoClearSnapshot && ta.value) hideUndo();
      syncClearBtn();
      scheduleNotesSave(ta.value);
    });

    renderQuickList(savedNotes.items || []);

    var scratchHintText = awayNoticeMins > 0
      ? '刚才切走想办的事办完了吗？没办完先记在这里，专心把当前这一节收尾。'
      : '脑中突然闪过的事？先记在这里，下课再去办，现在先别切走。';

    return h('div#focusPanelScratch.focus-notes-pane', {
      role: 'tabpanel',
      'aria-labelledby': 'focusTabScratch'
    }, [
      h('p.focus-notes-hint', { text: scratchHintText }),
      h('div.focus-quick-bar', [
        quickIn,
        h('button.btn.sm.focus-quick-add-btn', { type: 'button', text: '记下', onclick: addQuickItem })
      ]),
      quickListWrap,
      ta,
      h('div.focus-notes-foot', [
        notesStatusEl,
        h('div.focus-notes-foot-actions', [undoBtn, clearBtn])
      ])
    ]);
  }

  function renderPauseDialog() {
    var overlay = ensurePauseOverlay();
    if (!overlay || !pauseDialog) return;

    var sec = elapsedSeconds();
    var mins = Math.floor(sec / 60);
    var stats = todayStats();
    var courseInfo = currentCourseInfo();
    var doubtsData = collectDoubtsData();
    var savedNotes = readNotes();
    var pendingCaptureCount = (savedNotes.items || []).filter(function (x) { return !x.done; }).length;

    pauseStageMinEl = h('span.focus-min-num', { text: String(mins) });
    pauseStageClockEl = h('span.focus-meta-chip.is-clock', { text: formatClock(sec) });

    var stageMetaChips = [pauseStageClockEl];
    if (stats.total > 0) {
      stageMetaChips.push(h('span.focus-meta-chip', { text: '已完成 ' + stats.done + ' / ' + stats.total + ' 项' }));
    }

    var isAwayReturn = awayNoticeMins > 0;
    var stagePillCopy = isAwayReturn
      ? ('刚才离开了 ' + awayNoticeMins + ' 分钟，计时已为你稳住')
      : '自习暂停 · 计时已为你保留';
    var pauseScene = buildFocusSvg(sec);
    var stageCol = h('section.focus-pause-stage' + (isAwayReturn ? '.is-away-return' : ''), [
      h('div.focus-stage-pill', [
        h('span.focus-stage-pill-dot', { 'aria-hidden': 'true' }),
        stagePillCopy
      ]),
      h('div.focus-pause-svg-wrap', [pauseScene]),
      h('p.focus-pause-minutes', [
        h('span.focus-min-prefix', { text: '已学习 ' }),
        pauseStageMinEl,
        h('span.focus-min-unit', { text: ' 分钟' })
      ]),
      h('div.focus-pause-submeta', stageMetaChips),
      h('p.focus-pause-course', { title: courseInfo.label }, [
        courseInfo.subject ? h('span.focus-course-dot', { 'data-subject': courseInfo.subject, 'aria-hidden': 'true' }) : null,
        h('span', { text: courseInfo.label })
      ]),
      h('p.focus-pause-encouragement', { text: steadyMindCopy(mins) })
    ]);

    /* 右侧「防分心捕获台」双 Tab */
    scratchTabCountEl = h('span.focus-notes-count.is-muted', {
      text: pendingCaptureCount > 0 ? String(pendingCaptureCount) : '',
      hidden: pendingCaptureCount <= 0
    });

    function switchNotesTab(nextTab, focusTabId) {
      if (notesTab === nextTab) return;
      if (notesTab === 'scratch') {
        clearUndoClearTimer();
        flushPendingNotes();
      }
      notesTab = nextTab;
      renderPauseDialog();
      if (focusTabId && pauseDialog && pauseDialog.querySelector) {
        focusNoScroll(pauseDialog.querySelector('#' + focusTabId));
      }
    }

    var scratchTabBtn = h('button#focusTabScratch.focus-notes-tab' + (notesTab === 'scratch' ? '.is-active' : ''), {
      type: 'button',
      role: 'tab',
      'aria-selected': notesTab === 'scratch' ? 'true' : 'false',
      'aria-controls': 'focusPanelScratch',
      tabindex: notesTab === 'scratch' ? '0' : '-1',
      onclick: function () { switchNotesTab('scratch'); }
    }, ['临时便签', scratchTabCountEl]);

    var doubtBadge = doubtsData.badgeCount > 0
      ? h('span.focus-notes-count', { text: String(doubtsData.badgeCount) })
      : null;

    var doubtsTabBtn = h('button#focusTabDoubts.focus-notes-tab' + (notesTab === 'doubts' ? '.is-active' : ''), {
      type: 'button',
      role: 'tab',
      'aria-selected': notesTab === 'doubts' ? 'true' : 'false',
      'aria-controls': 'focusPanelDoubts',
      tabindex: notesTab === 'doubts' ? '0' : '-1',
      onclick: function () { switchNotesTab('doubts'); }
    }, ['本课疑惑笔记', doubtBadge]);

    var tabListEl = h('div.focus-notes-tabs', { role: 'tablist', 'aria-label': '防分心捕获台切换' }, [
      scratchTabBtn,
      doubtsTabBtn
    ]);
    tabListEl.addEventListener('keydown', function (ev) {
      if (!ev || ev.isComposing || ev.keyCode === 229) return;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
        ev.preventDefault();
        if (notesTab === 'scratch') switchNotesTab('doubts', 'focusTabDoubts');
        else switchNotesTab('scratch', 'focusTabScratch');
      } else if (ev.key === 'Home') {
        ev.preventDefault();
        switchNotesTab('scratch', 'focusTabScratch');
      } else if (ev.key === 'End') {
        ev.preventDefault();
        switchNotesTab('doubts', 'focusTabDoubts');
      }
    });

    var notesBodyNode;
    if (notesTab === 'scratch') {
      notesBodyNode = buildScratchNotesPane(savedNotes);
    } else {
      notesStatusEl = null;
      var hintLine = doubtsData.mode === 'course'
        ? ('本课「' + doubtsData.course.title + '」共有 ' + doubtsData.rows.length + ' 处待弄懂疑惑：')
        : (doubtsData.mode === 'course-empty'
            ? '本课暂无待处理疑惑。读课时划词点「记入疑惑笔记」即可收进这里。'
            : '读课时划词点「记入疑惑笔记」即可收进这里。');

      var doubtsContent;
      if (doubtsData.rows.length) {
        doubtsContent = h('div.focus-doubts-list', doubtsData.rows.map(renderDoubtRow));
      } else {
        var doubtBadgeArt = (global.TransitionScenes && typeof TransitionScenes.buildEmptyBadge === 'function')
          ? TransitionScenes.buildEmptyBadge('doubt', { compact: true })
          : null;
        doubtsContent = h('div.focus-doubts-empty', [
          doubtBadgeArt,
          h('strong', { text: '还没有待处理的疑惑笔记' }),
          h('span', { text: '读课时划词点「记入疑惑笔记」即可收进这里。' })
        ]);
      }

      notesBodyNode = h('div#focusPanelDoubts.focus-doubts-pane', {
        role: 'tabpanel',
        'aria-labelledby': 'focusTabDoubts'
      }, [
        h('p.focus-notes-hint', {
          text: doubtsData.mode !== 'course' && doubtsData.rows.length
            ? hintLine + ' 下方展示近期各课待弄懂疑惑：'
            : hintLine
        }),
        doubtsContent
      ]);
    }

    var notesCol = h('section.focus-pause-notes-card', [
      h('div.focus-notes-head', [
        tabListEl,
        h('span.focus-notes-tag', { text: '防分心捕获台' })
      ]),
      notesBodyNode
    ]);

    /* 底部操盘区：继续学习为主，直接退出课程 */
    var resumePrimaryText = '继续学习';
    var exitAreaNodes = [
      h('button.focus-start-exit-btn', {
        type: 'button',
        text: '退出课程',
        onclick: function () { exit(); }
      })
    ];
    var footerChildren = [
      h('button.btn.primary.focus-resume-btn', {
        type: 'button',
        onclick: function () { closePause(); }
      }, [
        h('span', { text: resumePrimaryText }),
        h('kbd.focus-kbd', { text: 'ESC' })
      ]),
      h('div.focus-exit-spacer', exitAreaNodes)
    ];

    UI.clear(pauseDialog);
    UI.append(pauseDialog, [
      h('div.focus-pause-grid', [stageCol, notesCol]),
      h('div.focus-pause-footer', footerChildren)
    ]);
    tsBind('pause', pauseDialog, pauseScene);
  }

  /* ---------------- 静心开场仪式（Launch Focus Gate） ---------------- */
  function ensureWelcomeOverlay() {
    var d = doc();
    if (!d || !d.body) return null;
    if (welcomeOverlay && welcomeOverlay.parentNode) return welcomeOverlay;
    welcomeOverlay = h('div#focusWelcomeOverlay.focus-welcome-overlay', {
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': '入座自习开场界面',
      hidden: true
    });
    d.body.appendChild(welcomeOverlay);
    return welcomeOverlay;
  }

  function dismissLaunchGate(immediate) {
    tsClear('welcome');
    if (!welcomeOverlay) {
      welcomeOpen = false;
      syncScrollLock();
      syncBackgroundInert();
      return;
    }
    writeSessionFlag(WELCOME_SESSION_KEY, '1');
    welcomeOpen = false;
    syncScrollLock();
    syncBackgroundInert();
    if (welcomeDismissTimer && typeof global.clearTimeout === 'function') {
      global.clearTimeout(welcomeDismissTimer);
      welcomeDismissTimer = null;
    }
    if (immediate || !isInteractiveBrowser()) {
      welcomeOverlay.classList.remove('is-leaving');
      welcomeOverlay.hidden = true;
      return;
    }
    welcomeOverlay.classList.add('is-leaving');
    welcomeDismissTimer = global.setTimeout(function () {
      welcomeDismissTimer = null;
      if (welcomeOverlay) {
        welcomeOverlay.classList.remove('is-leaving');
        welcomeOverlay.hidden = true;
      }
    }, 220);
  }

  function syncAfterWelcomeRun() {
    if (!active) return;
    if (global.App && typeof App.current === 'function') {
      onPageRendered(App.current());
    } else {
      updateFloatingBar();
    }
  }

  function startFirstLessonFromWelcome(targetItem) {
    if (navigating) return;
    var next = targetItem || nextAgendaItem();
    if (!next) {
      dismissLaunchGate(true);
      if (global.App && typeof App.go === 'function' && App.current && App.current() !== 'today') App.go('today');
      return;
    }
    if (targetItem && global.StudyFlow && typeof StudyFlow.trackActiveItem === 'function') StudyFlow.trackActiveItem(targetItem);
    var isDueReview = !!(global.StudyFlow && typeof StudyFlow.isReview === 'function' && StudyFlow.isReview(next));
    if (isDueReview) {
      navigating = true;
      var ctaBtn = welcomeOverlay && welcomeOverlay.querySelector ? welcomeOverlay.querySelector('.focus-welcome-cta') : null;
      var skipBtn = welcomeOverlay && welcomeOverlay.querySelector ? welcomeOverlay.querySelector('.focus-welcome-skip') : null;
      var ctaSpan = ctaBtn && ctaBtn.querySelector ? ctaBtn.querySelector('span') : null;
      var origCtaText = ctaSpan ? ctaSpan.textContent : '';
      if (ctaBtn) ctaBtn.disabled = true;
      if (skipBtn) skipBtn.disabled = true;
      if (ctaSpan) ctaSpan.textContent = '正在准备复习课程…';
      Promise.resolve().then(function () {
        var res = StudyFlow.beginReview(next);
        if (!res || !res.ok) throw new Error((res && res.reason) || '未能开始复习');
        return (global.Store && typeof Store.flush === 'function') ? Store.flush() : { ok: true, pending: false };
      }).then(function (saved) {
        if (!saved || !saved.ok || saved.pending) throw new Error((saved && (saved.error || saved.reason)) || '复习进度尚未保存');
        navigating = false;
        var d0 = doc();
        if (d0 && d0.documentElement && d0.documentElement.classList) d0.documentElement.classList.remove('boot-revealing');
        enter({ deferBar: true });
        if (global.StudyUI && typeof StudyUI.run === 'function') StudyUI.run(next);
        syncAfterWelcomeRun();
      }).catch(function (err) {
        navigating = false;
        if (ctaBtn) ctaBtn.disabled = false;
        if (skipBtn) skipBtn.disabled = false;
        if (ctaSpan && origCtaText) ctaSpan.textContent = origCtaText;
        if (global.UI && typeof UI.toast === 'function') UI.toast((err && err.message) || '进入今日复习失败，请稍后重试');
      });
      return;
    }
    var d1 = doc();
    if (d1 && d1.documentElement && d1.documentElement.classList) d1.documentElement.classList.remove('boot-revealing');
    enter({ deferBar: true });
    if (global.StudyUI && typeof StudyUI.run === 'function') StudyUI.run(next);
    else goNext();
    syncAfterWelcomeRun();
  }

  function openLaunchGate(opts) {
    var overlay = ensureWelcomeOverlay();
    if (!overlay) return false;
    opts = opts || {};
    if (welcomeDismissTimer && typeof global.clearTimeout === 'function') {
      global.clearTimeout(welcomeDismissTimer);
      welcomeDismissTimer = null;
    }
    writeSessionFlag(WELCOME_SESSION_KEY, '1');

    var daysLeft = computeGaokaoDaysLeft(), examYear = computeGaokaoYear(), dateStr = formatTodayDateCN(), stats = todayStats();
    var agendaInfo = (global.StudyFlow && typeof StudyFlow.nextAgendaPreview === 'function')
      ? StudyFlow.nextAgendaPreview()
      : { nextItem: nextAgendaItem(), remainingBlocks: [] };
    var next = agendaInfo.nextItem || nextAgendaItem();
    var remBlocks = Array.isArray(agendaInfo.remainingBlocks) ? agendaInfo.remainingBlocks : [];

    var blockPicker = null;
    if (remBlocks.length > 1) {
      var curBlockId = (next && next.focusBlock && next.focusBlock.id) || (agendaInfo.activeBlock && agendaInfo.activeBlock.id) || '';
      var pickBySubj = Object.create(null), subjSeq = [];
      for (var ri = 0; ri < remBlocks.length; ri++) {
        var rb = remBlocks[ri];
        if (!rb || !rb.subject) continue;
        if (!pickBySubj[rb.subject]) { pickBySubj[rb.subject] = rb; subjSeq.push(rb.subject); }
        else if (rb.id === curBlockId) { pickBySubj[rb.subject] = rb; }
      }
      var displayBlocks = subjSeq.map(function (s) { return pickBySubj[s]; });
      if (displayBlocks.length > 1) {
        var pills = displayBlocks.map(function (blk) {
          var isSel = blk.id === curBlockId, firstTitle = (blk.nextItem && blk.nextItem.title) || '';
          return h('button.focus-block-pill' + (isSel ? '.is-active' : ''), {
            type: 'button', 'data-subject': blk.subject, 'data-block-id': blk.id,
            title: firstTitle ? (subjectName(blk.subject) + ' · ' + firstTitle) : subjectName(blk.subject),
            'aria-pressed': isSel ? 'true' : 'false',
            onclick: function () {
              if (navigating) return;
              if (global.StudyFlow && typeof StudyFlow.selectFocusBlock === 'function') StudyFlow.selectFocusBlock(blk.id);
              openLaunchGate({ focusBlockId: blk.id });
            }
          }, [h('span.focus-block-pill-dot', { 'aria-hidden': 'true' }), h('span', { text: subjectName(blk.subject) + ' · ' + blk.remaining + '节' })]);
        });
        blockPicker = h('div.focus-welcome-blocks', [
          h('span.focus-welcome-blocks-lbl', { text: '想先学哪一门大课' }),
          h('div.focus-welcome-blocks-list', pills)
        ]);
      }
    }

    var previewCard, primaryBtnLabel;
    if (next) {
      var sName = subjectName(next.subject);
      var metaChildren = [
        h('span.focus-welcome-subj', { 'data-subject': next.subject, text: sName || '综合' }),
        h('span.focus-welcome-kind', { text: itemKindBadge(next) }),
        h('span.focus-welcome-dur', { text: '约 ' + (next.minutes || 20) + ' 分钟' })
      ];
      if (next.subject === 'chinese' && metaChildren[0].style && typeof metaChildren[0].style.setProperty === 'function') {
        metaChildren[0].style.setProperty('--sc', '#e11d48');
        metaChildren[0].style.setProperty('--sc-soft', 'rgba(251, 113, 133, 0.14)');
      }
      previewCard = h('div.focus-welcome-preview', { 'data-subject': next.subject }, [
        h('div.focus-welcome-preview-eyebrow', {
          text: stats.done > 0 ? ('今日第 ' + (stats.done + 1) + ' 项待学 · 已完成 ' + stats.done + '/' + stats.total) : '今日第一项待学课程'
        }),
        h('div.focus-welcome-preview-meta', metaChildren),
        h('h2.focus-welcome-preview-title', { text: next.title || '今日学习任务' }),
        h('p.focus-welcome-preview-sub', { text: next.objective || next.reason || '进入专注模式后将自动隐藏导航干扰，按节奏完成本节内容。' })
      ]);
      primaryBtnLabel = stats.done > 0 ? '坐下，继续今天的下一课' : '坐下，开始今天的第一课';
    } else {
      previewCard = h('div.focus-welcome-preview.is-all-done', [
        h('div.focus-welcome-preview-eyebrow', { text: stats.total > 0 ? ('今日计划 ' + stats.done + '/' + stats.total + ' 全部完成') : '今日安排已清空' }),
        h('h2.focus-welcome-preview-title', { text: stats.total > 0 ? '今天已安排的课程已经全部完成了' : '今天还没有待做的课程安排' }),
        h('p.focus-welcome-preview-sub', { text: stats.total > 0 ? '辛苦了！可以进「今天」页回看笔记与掌握度星图，或按状态去课程库自主加学。' : '进入「今天」页调整学习时长与各科比重，即可生成今日专属安排。' })
      ]);
      primaryBtnLabel = stats.total > 0 ? '进入今天，查看今日成果' : '进入今天，安排学习计划';
    }

    var primaryBtn = h('button.btn.primary.focus-welcome-cta', {
      type: 'button',
      onclick: function () { startFirstLessonFromWelcome(null); }
    }, [h('span', { text: primaryBtnLabel }), h('span.focus-welcome-cta-arrow', { text: '→', 'aria-hidden': 'true' })]);
    var skipBtn = h('button.focus-welcome-skip', {
      type: 'button', text: '先看看今日安排',
      onclick: function () { dismissLaunchGate(false); }
    });
    var welcomeScene = buildWelcomeScene();
    var inner = h('div.focus-welcome-stage', [
      h('div.focus-welcome-topmeta', [
        h('span.focus-welcome-date', { text: dateStr }),
        h('span.focus-welcome-cd-pill', [h('span.focus-welcome-cd-dot', { 'aria-hidden': 'true' }), '距 ' + examYear + ' 高考 ', h('strong', { text: String(daysLeft) }), ' 天'])
      ]),
      h('div.focus-welcome-art', [welcomeScene]),
      h('p.focus-welcome-greeting', { text: greetingForHour() }),
      blockPicker,
      previewCard,
      h('div.focus-welcome-actions', [primaryBtn, skipBtn])
    ]);

    UI.clear(overlay);
    overlay.appendChild(inner);
    overlay.classList.remove('is-leaving');
    overlay.hidden = false;
    welcomeOpen = true;
    tsBind('welcome', overlay, welcomeScene);
    syncScrollLock();
    syncBackgroundInert();

    var focusTarget = (opts.focusBlockId && overlay.querySelector)
      ? (overlay.querySelector('.focus-block-pill[data-block-id="' + opts.focusBlockId + '"]') || primaryBtn)
      : primaryBtn;
    if (opts.focusBlockId) focusNoScroll(focusTarget);
    else if (typeof global.setTimeout === 'function') {
      global.setTimeout(function () { if (welcomeOpen) focusNoScroll(focusTarget); }, 60);
    }
    return true;
  }

  function maybeShowLaunchGate(initialRoute) {
    if (!isInteractiveBrowser()) return false;
    if (active || welcomeOpen) return false;
    if (global.Store && typeof Store.get === 'function') {
      var st = Store.get();
      if (st && st.ui && st.ui.launchGate === false) return false;
    }
    if (readSessionFlag(WELCOME_SESSION_KEY) === '1') return false;
    var route = String(initialRoute || '').trim();
    if (route && route !== 'today') return false;
    var d = doc();
    var modalBack = d && d.getElementById ? d.getElementById('modalBack') : null;
    if (modalBack && !modalBack.hidden) return false;
    return openLaunchGate();
  }

  function isWelcomeOpen() {
    return !!welcomeOpen;
  }

  /* ---------------- 核心公开接口 ---------------- */
  function enter(opts) {
    if (welcomeOpen) dismissLaunchGate(true);
    var d = doc();
    if (!active) {
      active = true;
      paused = false;
      elapsedMs = 0;
      lastClockAt = Date.now();
      startTicker();
    } else {
      syncClock();
    }
    if (d && d.body && d.body.classList) {
      d.body.classList.add('focus-mode-active');
    }
    persistFocusSession();
    if (!(opts && opts.fullscreen === false) && global.DesktopWindow) {
      if (typeof DesktopWindow.isFullscreen === 'function' && typeof DesktopWindow.setFullscreen === 'function') {
        if (!DesktopWindow.isFullscreen()) {
          DesktopWindow.setFullscreen(true);
        }
      } else if (typeof DesktopWindow.setFullscreen === 'function') {
        DesktopWindow.setFullscreen(true);
      }
    }
    if (!(opts && opts.deferBar)) {
      updateFloatingBar();
    }
  }

  function ensureDesktopFullscreenAfterRestore() {
    if (!active || !global.DesktopWindow) return;
    if (typeof DesktopWindow.isDesktop === 'function' && DesktopWindow.isDesktop()) {
      if (typeof DesktopWindow.setFullscreen === 'function') {
        DesktopWindow.setFullscreen(true, { force: true });
      }
      return;
    }
    if (pendingDesktopFsSync || !global.addEventListener) return;
    pendingDesktopFsSync = true;
    global.addEventListener('pywebviewready', function onReady() {
      pendingDesktopFsSync = false;
      if (global.removeEventListener) {
        global.removeEventListener('pywebviewready', onReady);
      }
      if (active && global.DesktopWindow && typeof DesktopWindow.isDesktop === 'function' && DesktopWindow.isDesktop()) {
        if (typeof DesktopWindow.setFullscreen === 'function') {
          DesktopWindow.setFullscreen(true, { force: true });
        }
      }
    });
  }

  function restoreSession(route) {
    if (active) return true;
    var snap = readFocusSession();
    if (!snap) return false;
    var curRoute = String(route || (global.App && typeof App.current === 'function' ? App.current() : '') || '').trim();
    if (!FOCUS_RESTORABLE_ROUTES[curRoute]) {
      clearFocusSession();
      return false;
    }
    if (welcomeOpen) dismissLaunchGate(true);
    active = true;
    paused = false;
    hiddenAt = 0;
    elapsedAtHide = 0;
    awayNoticeMins = 0;
    elapsedMs = snap.elapsedMs;
    lastClockAt = Date.now();
    lastPillMinutes = -1;
    startTicker();
    var d = doc();
    if (d && d.body && d.body.classList) {
      d.body.classList.add('focus-mode-active');
    }
    ensureDesktopFullscreenAfterRestore();
    if (snap.paused) {
      openPause();
    } else {
      persistFocusSession();
      updateFloatingBar();
    }
    return true;
  }

  function softRefresh() {
    if (!active) return false;
    syncClock();
    flushPendingNotes();
    persistFocusSession();
    /* 桌面客户端为窗口级原生全屏，整页重载不会退出全屏，且重载后 restoreSession 会恢复专注态与计时；
       因此桌面端 F5 先落盘再真正重载，确保新构建的课程数据与脚本生效（原地重绘只会沿用内存里的旧脚本与旧题）。 */
    var isDeskReload = !!(global.DesktopWindow && typeof DesktopWindow.isDesktop === 'function' && DesktopWindow.isDesktop());
    if (isDeskReload && global.location && typeof global.location.reload === 'function') {
      if (reloadingPage) return true;
      reloadingPage = true;
      var runReload = (global.App && typeof App.safeReload === 'function')
        ? App.safeReload({ reason: 'focus-f5', onBeforeReload: persistFocusSession })
        : Promise.resolve().then(function () {
            if (global.PageLifecycle && typeof PageLifecycle.flushAllDraftsAsync === 'function') return PageLifecycle.flushAllDraftsAsync();
            if (global.PageLifecycle && typeof PageLifecycle.flushAllDrafts === 'function') return PageLifecycle.flushAllDrafts();
            return { ok: true };
          }).then(function (dr) {
            if (dr && dr.ok === false) throw new Error(dr.error || '草稿尚未保存');
            return (global.Store && typeof Store.flush === 'function') ? Store.flush({ reason: 'focus-f5' }) : { ok: true, pending: false };
          }).then(function (saved) {
            if (!saved || !saved.ok || saved.pending) throw new Error((saved && saved.error) || '保存尚未完成');
            persistFocusSession();
            global.location.reload();
            return { ok: true };
          });
      Promise.resolve(runReload).then(function (out) {
        if (!out || out.ok === false) reloadingPage = false;
      }, function () { reloadingPage = false; });
      return true;
    }
    if (global.Store && typeof Store.flush === 'function') {
      try { Promise.resolve(Store.flush()).catch(function () {}); } catch (e) {}
    }
    if (global.App && typeof App.rerender === 'function') {
      App.rerender();
    }
    if (paused) {
      renderPauseDialog();
    }
    updateFloatingBar();
    if (global.AI && typeof AI.init === 'function') {
      try {
        Promise.resolve(AI.init()).then(function () {
          if (active) updateFloatingBar();
        }).catch(function () {});
      } catch (e) {}
    }
    if (global.DesktopWindow && typeof DesktopWindow.setFullscreen === 'function') {
      var isDesk = typeof DesktopWindow.isDesktop === 'function' && DesktopWindow.isDesktop();
      var isFs = typeof DesktopWindow.isFullscreen === 'function' ? DesktopWindow.isFullscreen() : false;
      if (isDesk && isFs) {
        DesktopWindow.setFullscreen(true, { force: true });
      }
    }
    if (global.UI && typeof UI.toast === 'function') {
      UI.toast('已重绘当前页面，专注态已保持（加载新数据请按 Ctrl+F5）');
    }
    return true;
  }

  function openPause() {
    if (!active) return false;
    clearCompletionFocusTimer();
    hiddenAt = 0; elapsedAtHide = 0;
    syncClock();
    var d = doc(), ae = d && d.activeElement;
    if (ae && ae !== d.body && (!pauseOverlay || !pauseOverlay.contains || !pauseOverlay.contains(ae))) {
      pausePrevFocus = ae;
      if (typeof ae.blur === 'function') { try { ae.blur(); } catch (e) {} }
    }
    paused = true; notesStatusText = ''; notesStatusError = false;
    persistFocusSession();
    var overlay = ensurePauseOverlay();
    if (!overlay) return false;
    syncScrollLock();
    renderPauseDialog();
    overlay.hidden = false;
    syncBackgroundInert();
    updateFloatingBar();
    focusNoScroll((pauseDialog && pauseDialog.querySelector && pauseDialog.querySelector('.focus-resume-btn')) || pauseDialog);
    return true;
  }

  function closePause() {
    tsClear('pause'); clearUndoClearTimer(); flushPendingNotes();
    paused = false; hiddenAt = 0; elapsedAtHide = 0; awayNoticeMins = 0;
    lastClockAt = Date.now();
    persistFocusSession();
    if (pauseOverlay) pauseOverlay.hidden = true;
    syncScrollLock(); syncBackgroundInert(); updateFloatingBar();
    var prev = pausePrevFocus; pausePrevFocus = null;
    if (prev && prev.isConnected !== false && !prev.disabled) focusNoScroll(prev);
  }

  function resetFocusFlags() {
    tsClear('pause'); tsClear('completion'); clearUndoClearTimer(); clearCompletionFocusTimer(); clearShortAwayTimer();
    flushPendingNotes();
    paused = false; active = false; focusSessionGen += 1; hiddenAt = 0; elapsedAtHide = 0; awayNoticeMins = 0; pausePrevFocus = null; lastPillMinutes = -1;
    stopTicker(); clearFocusSession();
  }

  function hideFocusChrome() {
    if (pauseOverlay) pauseOverlay.hidden = true;
    if (floatingBar) {
      floatingBar.hidden = true;
      if (floatingBar.classList) floatingBar.classList.remove('is-quiet');
    }
  }

  function deactivateQuietly() {
    resetFocusFlags();
    hideFocusChrome();
    var d = doc();
    if (d && d.body && d.body.classList) d.body.classList.remove('focus-mode-active', 'focus-pause-open');
    syncScrollLock(); syncBackgroundInert();
  }

  function exit(opts) {
    var summaryMins = elapsedMinutes();
    var pendingTodoCount = (readNotes().items || []).filter(function (x) { return x && !x.done; }).length;
    resetFocusFlags();
    /* 在清空正文前按序刷出所有手写答题板/批注/防抖草稿与阅读位置，避免 DOM 卸载后草稿被丢弃 */
    if (global.StudyExperience && typeof StudyExperience.beforeRender === 'function') StudyExperience.beforeRender();
    if (global.DoubtAnnotator && typeof DoubtAnnotator.beforeRender === 'function') { try { DoubtAnnotator.beforeRender(); } catch (e1) {} }
    if (global.HandwritingPad && typeof HandwritingPad.closeActiveDualDesk === 'function') { try { HandwritingPad.closeActiveDualDesk(); } catch (e2) {} }
    if (global.HandwritingPad && typeof HandwritingPad.flushAllDrafts === 'function') { try { HandwritingPad.flushAllDrafts(true); } catch (e3) {} }
    if (global.PageLifecycle && typeof PageLifecycle.flushAllDrafts === 'function') { try { PageLifecycle.flushAllDrafts(); } catch (e4) {} }
    hideFocusChrome();
    var d = doc(), viewEl = d && d.getElementById ? d.getElementById('view') : null;
    /* 先清空旧课正文再恢复侧栏/顶栏布局，避免大 DOM 树先做一次整页重排随即又被 App.go('today') 销毁 */
    if (viewEl && global.App && typeof App.go === 'function') {
      if (global.UI && typeof UI.clear === 'function') UI.clear(viewEl); else viewEl.textContent = '';
    }
    if (d && d.body && d.body.classList) d.body.classList.remove('focus-mode-active', 'focus-pause-open');
    syncScrollLock(); syncBackgroundInert();
    /* 按用户确认：退出专注回到「今天」页并保持全屏，不退出全屏不露任务栏 */
    if (global.App && typeof App.go === 'function') App.go('today');
    if (!(opts && opts.silent) && (summaryMins >= 1 || pendingTodoCount > 0) && global.UI && typeof UI.toast === 'function') {
      var parts = ['已退出专注'];
      if (summaryMins >= 1) parts.push('本次专注 ' + summaryMins + ' 分钟');
      if (pendingTodoCount > 0) parts.push('还有 ' + pendingTodoCount + ' 条闪念待办');
      UI.toast(parts.join(' · '), 3200);
    }
  }

  function isActive() { return !!active; }
  function isPaused() { return !!paused; }

  function nextAgendaItem(opts) {
    if (global.StudyFlow && typeof StudyFlow.nextAgendaItem === 'function') {
      return StudyFlow.nextAgendaItem(opts);
    }
    if (!global.StudyFlow || typeof StudyFlow.plan !== 'function') return null;
    var plan = StudyFlow.plan();
    var items = (plan && Array.isArray(plan.items)) ? plan.items : [];
    for (var i = 0; i < items.length; i++) {
      if (!StudyFlow.done(items[i])) return items[i];
    }
    return null;
  }

  function goNext(targetItem) {
    if (navigating) return;
    var item = targetItem || null;
    if (item && global.StudyFlow && typeof StudyFlow.done === 'function' && StudyFlow.done(item)) {
      item = null;
    }
    if (!item) item = nextAgendaItem();
    if (!item) {
      if (global.UI && typeof UI.toast === 'function') {
        UI.toast('今日任务已全部完成！');
      }
      exit({ silent: true });
      return;
    }
    if (global.StudyFlow && typeof StudyFlow.trackActiveItem === 'function') {
      StudyFlow.trackActiveItem(item);
    }
    if (global.StudyFlow && typeof StudyFlow.isReview === 'function' && StudyFlow.isReview(item)) {
      navigating = true;
      var d = doc();
      var viewEl = d && d.getElementById ? d.getElementById('view') : null;
      var originRoot = viewEl ? viewEl.firstElementChild : null;
      var originPage = (global.App && typeof App.current === 'function') ? App.current() : '';
      var originSession = focusSessionGen;
      var nextBtns = d && d.querySelectorAll ? Array.prototype.slice.call(d.querySelectorAll('#view .focus-next-btn, #view .completion-alt-block-btn')) : [];
      for (var bi = 0; bi < nextBtns.length; bi++) nextBtns[bi].disabled = true;
      Promise.resolve().then(function () {
        var res = StudyFlow.beginReview(item);
        if (!res || !res.ok) throw new Error((res && res.reason) || '未能开始复习');
        if (global.Store && typeof Store.flush === 'function') return Store.flush();
        return { ok: true, pending: false };
      }).then(function (saved) {
        if (!saved || !saved.ok || saved.pending) throw new Error((saved && (saved.error || saved.reason)) || '复习进度尚未保存');
        navigating = false;
        var stillHere = active && !paused && focusSessionGen === originSession &&
          (!originRoot || originRoot.isConnected !== false) &&
          (!originPage || !global.App || typeof App.current !== 'function' || App.current() === originPage);
        if (stillHere && global.StudyUI && typeof StudyUI.run === 'function') StudyUI.run(item);
      }).catch(function (err) {
        navigating = false;
        for (var rj = 0; rj < nextBtns.length; rj++) {
          if (nextBtns[rj] && nextBtns[rj].isConnected !== false) nextBtns[rj].disabled = false;
        }
        if (global.UI && typeof UI.toast === 'function') UI.toast((err && err.message) || '进入下一节复习失败，请稍后重试');
      });
      return;
    }
    navigating = true;
    try {
      if (global.StudyUI && typeof StudyUI.run === 'function') {
        StudyUI.run(item);
      }
    } finally {
      navigating = false;
    }
  }

  function renderCompletionActions(opts) {
    if (!isActive()) return null;
    opts = opts || {};
    if (global.TransitionScenes && typeof TransitionScenes.renderCompletionActions === 'function') {
      return TransitionScenes.renderCompletionActions({
        isFocus: true,
        onNext: function (item) { goNext(item); },
        onSwitchBlock: function (block) {
          if (!block || !block.nextItem) return;
          if (global.StudyFlow && typeof StudyFlow.selectFocusBlock === 'function') {
            StudyFlow.selectFocusBlock(block.id, block.nextItem.id);
          }
          goNext(block.nextItem);
        },
        onReview: opts.onReview,
        reviewLabel: opts.reviewLabel || '回看讲解',
        onPause: openPause,
        onAllDone: exit,
        elapsedMinutes: elapsedMinutes()
      });
    }
    var fallbackBtns = [
      h('button.btn.primary.focus-next-btn', { type: 'button', text: '继续下一节', onclick: function () { goNext(); } })
    ];
    if (typeof opts.onReview === 'function') {
      fallbackBtns.push(h('button.btn', { type: 'button', text: opts.reviewLabel || '回看讲解', onclick: opts.onReview }));
    }
    return h('div.btn-row.science-completion-actions.focus-completion-actions', fallbackBtns);
  }

  function onPageRendered(page) {
    clearCompletionFocusTimer();
    var curPage = String(page || '').trim();
    if (!COMPLETION_ROUTES[curPage]) {
      tsClear('completion');
    }
    if (!active) {
      if (floatingBar) floatingBar.hidden = true;
      return;
    }
    /* 专注态仅允许留在上课/练习/完成页；跳往非上课路由（今天/课程库/星图等）时自动温和退出，防止无导航受困 */
    if (curPage && !FOCUS_RESTORABLE_ROUTES[curPage]) {
      deactivateQuietly();
      return;
    }
    updateFloatingBar();
    if (!paused && COMPLETION_ROUTES[curPage] && typeof global.setTimeout === 'function') {
      completionFocusTimer = global.setTimeout(function () {
        completionFocusTimer = null;
        if (!active || paused) return;
        if (global.App && typeof App.current === 'function' && App.current() !== curPage) return;
        var d = doc();
        var viewEl = d && d.getElementById ? d.getElementById('view') : null;
        var ae = d && d.activeElement;
        if (ae && ae !== d.body && viewEl && viewEl.contains && viewEl.contains(ae)) return;
        var nextBtn = d && d.querySelector ? d.querySelector('#view .focus-next-btn') : null;
        if (nextBtn && !nextBtn.disabled && nextBtn.isConnected !== false) focusNoScroll(nextBtn);
      }, 60);
    }
  }

  function onKeyDown(e) {
    if (!e) return;
    if (e.isComposing || e.keyCode === 229) return;
    var isTab = (e.key === 'Tab' || e.keyCode === 9);
    if (isTab) {
      if (welcomeOpen && welcomeOverlay && !welcomeOverlay.hidden) {
        trapFocusKeyDown(e, welcomeOverlay);
        return;
      }
      if (active && paused && pauseDialog && !hasHigherModalOverPause()) {
        trapFocusKeyDown(e, pauseDialog);
        return;
      }
    }
    if (e.repeat) return;
    var isEsc = (e.key === 'Escape' || e.keyCode === 27);
    var isEnter = (e.key === 'Enter' || e.keyCode === 13);

    /* 开场仪式键盘支持：Esc 平滑看今日安排，Enter（未聚焦其它交互控件时）直接入座开课 */
    if (welcomeOpen) {
      if (navigating) {
        if (isEsc || isEnter) {
          if (e.preventDefault) e.preventDefault();
          if (e.stopPropagation) e.stopPropagation();
        }
        return;
      }
      if (isEsc) {
        if (e.preventDefault) e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
        dismissLaunchGate(false);
        return;
      }
      if (isEnter) {
        var d0 = doc();
        var ae0 = d0 && d0.activeElement;
        if (ae0 && ae0.tagName && (ae0.tagName === 'BUTTON' || ae0.tagName === 'A' || ae0.tagName === 'INPUT' || ae0.tagName === 'SELECT' || ae0.tagName === 'TEXTAREA')) {
          if (!(ae0.classList && ae0.classList.contains('focus-welcome-cta'))) return;
        }
        if (e.preventDefault) e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
        startFirstLessonFromWelcome();
        return;
      }
      return;
    }

    if (!isEsc || !active) return;
    var d = doc();
    if (!d) return;
    var modalBack = d.getElementById ? d.getElementById('modalBack') : null;
    if (modalBack && !modalBack.hidden) return;
    /* 优先让位给看图灯箱：灯箱开启时 ESC 只关灯箱，绝不触发专注暂停遮罩 */
    if (global.PhysicsUI && typeof PhysicsUI.isLightboxOpen === 'function' && PhysicsUI.isLightboxOpen()) {
      return;
    }
    var figLightbox = d.getElementById ? d.getElementById('lessonFigureLightbox') : null;
    if (figLightbox && !figLightbox.hidden) return;
    /* 与 WordLookup / StudyAssist / Scratchpad 分层 ESC 协作：优先关闭点词气泡、划词面板、问 AI 与草稿纸 */
    if (global.WordLookup && typeof WordLookup.isOpen === 'function' && WordLookup.isOpen()) {
      return;
    }
    if (global.DoubtAnnotator && typeof DoubtAnnotator.isActive === 'function' && DoubtAnnotator.isActive()) {
      return;
    }
    if (global.StudyAssist) {
      if ((typeof StudyAssist.isOpen === 'function' && StudyAssist.isOpen()) ||
          (typeof StudyAssist.hasPopup === 'function' && StudyAssist.hasPopup())) {
        return;
      }
    }
    if (global.Scratchpad && ((typeof Scratchpad.isOpen === 'function' && Scratchpad.isOpen()) ||
        (typeof Scratchpad.isAnnotating === 'function' && Scratchpad.isAnnotating()))) {
      return;
    }
    if (d.querySelector) {
      var wordPop = d.querySelector('.wl-popover');
      var assistPanel = d.querySelector('.study-assist-panel');
      var assistMenu = d.querySelector('.study-selection-menu');
      var scratchPanel = d.querySelector('.scratchpad-panel');
      var annotBar = d.querySelector('.scratchpad-annot-bar');
      var doubtOv = d.querySelector('.doubt-region-overlay');
      var doubtPop = d.querySelector('.doubt-capture-popover');
      var doubtDet = d.querySelector('.doubt-detail-popover');
      var doubtLb = d.querySelector('.doubt-image-lightbox');
      if ((wordPop && !wordPop.hidden) || (assistPanel && !assistPanel.hidden) || (assistMenu && !assistMenu.hidden) || (scratchPanel && !scratchPanel.hidden) || (annotBar && !annotBar.hidden) || (doubtOv && !doubtOv.hidden) || (doubtPop && !doubtPop.hidden) || (doubtDet && !doubtDet.hidden) || (doubtLb && !doubtLb.hidden)) return;
    }
    if (!paused) {
      if (e.preventDefault) e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
      openPause();
      return;
    }
    var ae = d.activeElement;
    var inInput = !!(ae && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT' || ae.tagName === 'SELECT' || ae.isContentEditable));
    var inPauseInput = !!(inInput && pauseOverlay && typeof pauseOverlay.contains === 'function' && pauseOverlay.contains(ae));
    if (inPauseInput) {
      if (e.preventDefault) e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
      if (typeof ae.blur === 'function') { try { ae.blur(); } catch (errBlur) {} }
      focusNoScroll(pauseDialog && pauseDialog.querySelector ? pauseDialog.querySelector('.focus-resume-btn') : null);
      return;
    }
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    closePause();
  }

  function isSoftRefreshShortcut(e) {
    if (!e || e.isComposing || e.keyCode === 229) return false;
    var key = e.key || '';
    var isF5 = (key === 'F5' || e.keyCode === 116);
    if (isF5) {
      /* 专注模式下按单纯 F5 执行原地刷新并保持全屏；保留 Ctrl+F5 / Shift+F5 作为强制重载通道 */
      return !e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey;
    }
    var isR = (String(key).toLowerCase() === 'r' || e.keyCode === 82);
    if (isR && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
      return true;
    }
    return false;
  }

  function onCaptureKeyDown(e) {
    if (!active || !isSoftRefreshShortcut(e)) return;
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    if (!e.repeat) softRefresh();
  }

  function onPageLeave() {
    if (global.TransitionScenes && typeof TransitionScenes.clearAll === 'function') {
      TransitionScenes.clearAll();
    }
    flushPendingNotes();
    if (active) persistFocusSession();
  }

  var d = doc();
  if (d && typeof d.addEventListener === 'function') {
    d.addEventListener('keydown', onCaptureKeyDown, true);
    d.addEventListener('keydown', onKeyDown, false);
    d.addEventListener('visibilitychange', function () {
      if (d.visibilityState === 'hidden') {
        onPageLeave();
        if (active && !paused && !hiddenAt) {
          hiddenAt = Date.now();
          elapsedAtHide = elapsedMs;
        }
      } else if (d.visibilityState === 'visible') {
        if (active && !paused && hiddenAt > 0) {
          var awayMs = Math.max(0, Date.now() - hiddenAt);
          var baseElapsed = elapsedAtHide;
          hiddenAt = 0;
          elapsedAtHide = 0;
          if (awayMs >= AWAY_AUTO_PAUSE_MS) {
            elapsedMs = baseElapsed;
            lastClockAt = Date.now();
            awayNoticeMins = Math.max(1, Math.round(awayMs / 60000));
            openPause();
          } else {
            elapsedMs = baseElapsed + awayMs;
            lastClockAt = Date.now();
            updateFloatingBar();
            if (awayMs >= awayShortPulseMs) flashFloatingBarReturn();
          }
        }
      }
    });
  }
  if (global.addEventListener) {
    global.addEventListener('pagehide', onPageLeave);
    global.addEventListener('beforeunload', onPageLeave);
    global.addEventListener('scroll', syncFloatingBarQuiet, { passive: true });
  }

  global.FocusMode = {
    enter: enter,
    exit: exit,
    softRefresh: softRefresh,
    restoreSession: restoreSession,
    isActive: isActive,
    isPaused: isPaused,
    openPause: openPause,
    closePause: closePause,
    nextAgendaItem: nextAgendaItem,
    goNext: goNext,
    renderCompletionActions: renderCompletionActions,
    onPageRendered: onPageRendered,
    elapsedSeconds: elapsedSeconds,
    maybeShowLaunchGate: maybeShowLaunchGate,
    openLaunchGate: openLaunchGate,
    dismissLaunchGate: dismissLaunchGate,
    isWelcomeOpen: isWelcomeOpen,
    readNotes: readNotes,
    saveNotes: saveNotesPayload,
    flushNotes: flushPendingNotes
  };
  if (global.PageLifecycle && typeof PageLifecycle.registerDraftFlusher === 'function') {
    PageLifecycle.registerDraftFlusher('focus-mode', flushPendingNotes);
  }
})(window);
