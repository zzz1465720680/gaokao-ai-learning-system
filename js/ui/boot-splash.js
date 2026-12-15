/* =====================================================================
   boot-splash.js — 全出血水彩开屏「山岚晨卷」生命周期驱动（ES5 IIFE，零依赖）
   - 紧跟 #appBootSplash 同步加载，早于 136+ defer 数据与核心脚本运行；
   - 零主线程粒子开销：全部视觉由合成层 CSS 驱动，让出 CPU 给数据脚本解析；
   - 进度：按 defer 脚本真实 load 里程碑 + 渐近爬升估算，驱动内嵌填充条并依次点亮顶部六科节拍；
   - 公开 BootSplash.finish({ daysLeft, onBeforeReveal, onDone }) / skip() / isActive()；
     首次会话完整演出（点击锚点或按任意键跳过），同会话刷新走 is-quick 快速通道；
   - 减弱动态效果：静态构图 + 直接淡出；9s window.load 看门狗兜底，清理时完整解绑并移除 DOM。
   ===================================================================== */
(function (global) {
  'use strict';

  var doc = global.document;
  if (!doc || typeof doc.getElementById !== 'function') return;
  var root = doc.getElementById('appBootSplash');
  if (!root || !root.classList) return;

  var SEEN_KEY = 'gaokao.bootSplash.seen.v1';
  var FULL_MIN_MS = 0;         // 极速直进：数据就绪 0ms 切入书桌，不人为等待
  var FINALE_MS = 0;           // 取消满格停顿，加载完成立刻退场
  var READY_REVEAL_MS = 0;     // 立即切入倒计时锚点态，零额外等待
  var EXIT_FULL_MS = 0;        // 取消淡出动画等待，瞬间进入书桌
  var EXIT_QUICK_MS = 0;       // 同会话刷新同样 0ms 瞬间直进
  var EXIT_REDUCED_MS = 0;     // reduced-motion 0ms 直接切入
  var WATCHDOG_MS = 9000;      // window.load 后仍未收到 finish 时兜底揭幕

  function now() {
    return global.performance && typeof global.performance.now === 'function'
      ? global.performance.now() : Date.now();
  }
  var t0 = now();

  function mq(query) {
    try { return !!(global.matchMedia && global.matchMedia(query).matches); } catch (e) { return false; }
  }
  var reduced = mq('(prefers-reduced-motion: reduce)');

  var quick = false;
  try {
    quick = global.sessionStorage && global.sessionStorage.getItem(SEEN_KEY) === '1';
    if (global.sessionStorage) global.sessionStorage.setItem(SEEN_KEY, '1');
  } catch (e) { quick = false; }

  root.classList.add(quick ? 'is-quick' : 'is-full');
  if (reduced) root.classList.add('is-reduced');
  if (doc.documentElement && doc.documentElement.classList) doc.documentElement.classList.add('boot-splash-on');

  function q(sel) { return root.querySelector ? root.querySelector(sel) : null; }
  function qa(sel) {
    if (!root.querySelectorAll) return [];
    try { return Array.prototype.slice.call(root.querySelectorAll(sel)); } catch (e) { return []; }
  }

  var fillEl = q('.boot-fill');
  var fillEdgeEl = q('.boot-fill-edge');
  var pctEl = q('.boot-pct');
  var stageEl = q('.boot-stage-text');
  var daysEl = q('.boot-days');
  var anchorEl = q('.boot-anchor');
  var subjectEls = qa('.boot-subj');
  var SUBJ_THRESHOLDS = [12, 26, 42, 58, 74, 88];
  var litCount = 0;

  /* ---------------- 进度估算：脚本里程碑 + 渐近爬升 ---------------- */
  var MARKS = [
    { key: 'js/data/course.js', p: 8, text: '载入课程骨架' },
    { key: 'js/core/store.js', p: 16, text: '唤醒学习记录' },
    { key: 'js/data/wordList3500', p: 26, text: '载入英语词表' },
    { key: 'js/data/physics.js', p: 38, text: '汇编六科讲义' },
    { key: 'js/data/unifiedLessons', p: 52, text: '载入新课与练习' },
    { key: 'js/core/star_map', p: 62, text: '校准掌握度星图' },
    { key: 'js/data/science-modules/', p: 72, text: '校验理科模块' },
    { key: 'js/ui/pages-dashboard', p: 82, text: '准备书桌界面' },
    { key: 'js/data/chineseWorkbenchData', p: 90, text: '载入语文训练台' },
    { key: 'js/ui/app.js', p: 95, text: '整理今日安排' }
  ];
  var markIndex = -1;
  var scannedScripts = 0;
  var progress = 0;
  var markP = 0;
  var shownPct = -1;
  var ready = false;
  var leaving = false;
  var done = false;
  var skipRequested = false;
  var finaleAt = 0;
  var exitTimer = null;
  var beforeRevealCallbacks = [];
  var beforeRevealFired = false;
  var callbacks = [];

  function setStage(text) {
    if (stageEl && stageEl.textContent !== text) stageEl.textContent = text;
  }
  setStage('准备今日学习空间');

  function syncSubjects(pct) {
    if (!subjectEls.length) return;
    var targetLit = ready ? subjectEls.length : 0;
    if (!ready) {
      for (var i = 0; i < SUBJ_THRESHOLDS.length; i++) {
        if (pct >= SUBJ_THRESHOLDS[i]) targetLit = i + 1;
      }
    }
    if (targetLit <= litCount) return;
    for (var j = litCount; j < targetLit && j < subjectEls.length; j++) {
      if (subjectEls[j] && subjectEls[j].classList) subjectEls[j].classList.add('is-lit');
    }
    litCount = targetLit;
  }

  function applyMark(src) {
    if (!src) return;
    for (var m = markIndex + 1; m < MARKS.length; m++) {
      if (src.indexOf(MARKS[m].key) >= 0) {
        markIndex = m;
        markP = MARKS[m].p;
        if (!ready) setStage(MARKS[m].text);
        break;
      }
    }
  }

  function onScriptLoad(e) {
    if (ready || done || !e || !e.target) return;
    var el = e.target;
    if (el.tagName !== 'SCRIPT') return;
    var src = (el.getAttribute && el.getAttribute('src')) || el.src || '';
    applyMark(src);
  }
  doc.addEventListener('load', onScriptLoad, true);

  function scanScripts() {
    var list = doc.scripts || (doc.getElementsByTagName ? doc.getElementsByTagName('script') : []);
    var n = list.length || 0;
    if (n === scannedScripts) return;
    for (var i = scannedScripts; i < n; i++) {
      var el = list[i];
      if (!el) continue;
      /* defer 脚本改由 capture-phase load 事件在执行完成后推进，避免解析瞬间跳满 */
      if (el.defer || (el.hasAttribute && el.hasAttribute('defer'))) continue;
      var src = (el.getAttribute && el.getAttribute('src')) || '';
      applyMark(src);
    }
    scannedScripts = n;
  }

  function renderProgress() {
    var pct = Math.max(0, Math.min(100, Math.round(progress)));
    if (pct === shownPct) return;
    shownPct = pct;
    var scale = 'scaleX(' + (pct / 100) + ')';
    if (fillEl) fillEl.style.transform = scale;
    if (fillEdgeEl) fillEdgeEl.style.transform = scale;
    if (pctEl) pctEl.textContent = pct + '%';
    syncSubjects(pct);
  }

  function stepProgress() {
    if (!ready) scanScripts();
    var elapsed = now() - t0;
    var creep = 88 * (1 - Math.exp(-elapsed / 2400));
    var target = ready ? 100 : Math.min(94, Math.max(markP, creep));
    var k = ready ? 0.18 : 0.08;
    progress += (target - progress) * k;
    if (target - progress < 0.4) progress = target;
    renderProgress();
  }

  /* ---------------- 轻量进度推进循环 ---------------- */
  var raf = global.requestAnimationFrame || null;
  var caf = global.cancelAnimationFrame || null;
  var rafId = 0;
  function frame() {
    if (done) return;
    stepProgress();
    if (ready && shownPct >= 100) {
      rafId = 0;
      return;
    }
    rafId = raf ? raf(frame) : 0;
  }
  if (raf) rafId = raf(frame);
  else stepProgress();

  /* ---------------- 倒计时直出（极速模式取消 620ms 滚动等待） ---------------- */
  function rollDays(n) {
    if (!daysEl) return;
    daysEl.textContent = String(n);
  }

  /* ---------------- 退场与清理 ---------------- */
  function fireBeforeReveal() {
    if (beforeRevealFired) return;
    beforeRevealFired = true;
    var list = beforeRevealCallbacks.slice();
    beforeRevealCallbacks.length = 0;
    for (var i = 0; i < list.length; i++) {
      try { list[i](); } catch (e) { if (global.console) console.warn('[BootSplash] 揭幕前回调异常：' + (e && e.message)); }
    }
  }

  function cleanup() {
    if (done) return;
    done = true;
    if (exitTimer) { clearTimeout(exitTimer); exitTimer = null; }
    if (rafId && caf) { try { caf(rafId); } catch (e) {} rafId = 0; }
    doc.removeEventListener('load', onScriptLoad, true);
    doc.removeEventListener('pointerdown', onSkip, true);
    doc.removeEventListener('keydown', onSkip, true);
    if (root.parentNode) root.parentNode.removeChild(root);
    var html = doc.documentElement;
    if (html && html.classList) {
      html.classList.remove('boot-splash-on', 'boot-leaving-bg', 'boot-splash-waiting');
      setTimeout(function () { html.classList.remove('boot-revealing'); }, 240);
    }
    var list = callbacks.slice();
    callbacks.length = 0;
    for (var i = 0; i < list.length; i++) {
      try { list[i](); } catch (e) { if (global.console) console.warn('[BootSplash] 回调异常：' + (e && e.message)); }
    }
  }

  function exit() {
    if (leaving || done) return;
    leaving = true;
    if (exitTimer) { clearTimeout(exitTimer); exitTimer = null; }
    /* 揭幕前先就位目标覆盖层（如入座自习开场界），让晨雾柔散后直接呈现最终书桌，零闪烁 */
    fireBeforeReveal();
    var html = doc.documentElement;
    if (html && html.classList) {
      /* 在开屏仍不透明进入退场瞬间即释放 html/body 首帧底色与滚动条锁，杜绝淡出期间底色浅蓝闪变回主题 --bg */
      html.classList.add('boot-leaving-bg');
      /* 同会话 F5 快速刷新不对 #app 施加缩放动画，避免 fixed/sticky 子元素在包含块切换时微抖 */
      if (!reduced && !quick) html.classList.add('boot-revealing');
    }
    root.classList.add('is-leaving');
    root.setAttribute('aria-busy', 'false');
    var dur = reduced ? EXIT_REDUCED_MS : (quick ? EXIT_QUICK_MS : EXIT_FULL_MS);
    if (dur <= 0) {
      cleanup();
    } else {
      setTimeout(cleanup, dur);
    }
  }

  function scheduleExit(delay) {
    if (leaving || done) return;
    if (exitTimer) clearTimeout(exitTimer);
    var ms = Math.max(0, delay);
    if (ms <= 0) {
      exitTimer = setTimeout(exit, 0);
      return;
    }
    exitTimer = setTimeout(exit, ms);
  }

  function isAnchorHit(e) {
    if (!anchorEl || !e || !e.target) return false;
    var node = e.target;
    while (node) {
      if (node === anchorEl) return true;
      node = node.parentNode;
    }
    return false;
  }

  function onSkip(e) {
    if (leaving || done) return;
    if (e && e.type === 'keydown') {
      var k = e.key || '';
      if (k === 'Shift' || k === 'Control' || k === 'Alt' || k === 'Meta' || k === 'F11' || k === 'F5' || k === 'F12') return;
    }
    if (ready) {
      if (isAnchorHit(e) || (now() - finaleAt >= 0)) {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (e && typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        else if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        exit();
      }
    } else {
      skipRequested = true;
      setStage('载入完成立即进入');
    }
  }
  doc.addEventListener('pointerdown', onSkip, true);
  doc.addEventListener('keydown', onSkip, true);

  function startFinale(daysLeft) {
    ready = true;
    finaleAt = now();
    /* 与「书桌已就绪」文案同步将进度置满 100%，杜绝出现未满百分比却已显示就绪的矛盾帧 */
    progress = 100;
    renderProgress();
    setStage('书桌已就绪');
    syncSubjects(100);
    var hasDays = typeof daysLeft === 'number' && isFinite(daysLeft) && daysLeft >= 0;

    if (reduced) {
      root.classList.add('is-ready');
      if (hasDays) {
        root.classList.add('has-days');
        rollDays(Math.round(daysLeft));
      }
      scheduleExit(0);
      return;
    }
    if (quick) {
      scheduleExit(0);
      return;
    }
    if (skipRequested) {
      scheduleExit(0);
      return;
    }
    root.classList.add('is-ready');
    if (hasDays) {
      root.classList.add('has-days');
      rollDays(Math.round(daysLeft));
    }
    var exitAt = Math.max(t0 + FULL_MIN_MS, finaleAt + FINALE_MS);
    scheduleExit(exitAt - now());
  }

  function finish(opts) {
    opts = opts || {};
    if (typeof opts.onBeforeReveal === 'function') {
      if (leaving || done || beforeRevealFired) { try { opts.onBeforeReveal(); } catch (e) {} }
      else beforeRevealCallbacks.push(opts.onBeforeReveal);
    }
    if (typeof opts.onDone === 'function') {
      if (done) { try { opts.onDone(); } catch (e) {} }
      else callbacks.push(opts.onDone);
    }
    if (ready || done) return;
    startFinale(opts.daysLeft);
  }

  /* 兜底：页面已 load 但应用迟迟未调用 finish（脚本异常等），保证不会永久遮挡 */
  global.addEventListener('load', function () {
    setTimeout(function () { if (!ready && !done) finish({}); }, WATCHDOG_MS);
  });

  global.BootSplash = {
    finish: finish,
    skip: function () { if (ready) exit(); else skipRequested = true; },
    isActive: function () { return !done; }
  };
})(typeof window !== 'undefined' ? window : this);
