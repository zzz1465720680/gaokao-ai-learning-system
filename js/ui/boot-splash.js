/* 山岚晨卷：展示应用实际阶段，不按时间猜测加载百分比。 */
(function (global) {
  'use strict';

  var doc = global.document;
  if (!doc || !doc.getElementById) return;
  var root = doc.getElementById('appBootSplash');
  if (!root || !root.classList) return;

  var WATCHDOG_MS = 9000;
  var quick = false;
  var reduced = false;
  try {
    quick = global.sessionStorage.getItem('gaokao.bootSplash.seen.v1') === '1';
    global.sessionStorage.setItem('gaokao.bootSplash.seen.v1', '1');
  } catch (e) {}
  try { reduced = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}

  var html = doc.documentElement;
  root.classList.add(quick ? 'is-quick' : 'is-full');
  if (reduced) root.classList.add('is-reduced');
  if (html && html.classList) html.classList.add('boot-splash-on');

  var stage = root.querySelector('.boot-stage-text');
  var live = root.querySelector('.boot-stage-live');
  var days = root.querySelector('.boot-days');
  var skipHint = root.querySelector('.boot-skip');
  var phaseNames = { records: '正在读取本机学习进度', desk: '正在打开书桌' };
  var outcome = ''; // 空：启动中；ready：应用就绪；fallback：退场但未确认就绪。
  var leaving = false;
  var done = false;
  var watchdog = 0;
  var exitTimer = 0;
  var beforeReveal = [];
  var afterReveal = [];

  function stageText(text) {
    if (stage && stage.textContent !== text) stage.textContent = text;
    if (live && live.textContent !== text) live.textContent = text;
  }

  function setPhase(phase) {
    if (done || outcome || !Object.prototype.hasOwnProperty.call(phaseNames, phase)) return;
    root.setAttribute('data-stage', phase);
    stageText(phaseNames[phase]);
  }

  function invoke(fn) {
    try { fn(); }
    catch (e) { if (global.console) console.warn('[BootSplash] 回调异常：' + (e && e.message)); }
  }

  function exit() {
    if (leaving || done) return;
    leaving = true;
    if (exitTimer) clearTimeout(exitTimer);
    if (watchdog) clearTimeout(watchdog);
    beforeReveal.splice(0).forEach(invoke);
    if (html && html.classList) {
      html.classList.add('boot-leaving-bg');
      if (!quick && !reduced && outcome === 'ready') html.classList.add('boot-revealing');
    }
    done = true;
    doc.removeEventListener('pointerdown', onSkip, true);
    doc.removeEventListener('keydown', onSkip, true);
    global.removeEventListener('load', startWatchdog);
    if (root.parentNode) root.parentNode.removeChild(root);
    if (html && html.classList) {
      html.classList.remove('boot-splash-on', 'boot-leaving-bg', 'boot-splash-waiting');
      setTimeout(function () { html.classList.remove('boot-revealing'); }, 240);
    }
    afterReveal.splice(0).forEach(invoke);
  }

  function skip() {
    if (done || leaving) return;
    if (outcome) { exit(); return; }
    // 尚未加载好时只记录用户意图，不掩盖后续真实阶段，也不打开空白首页。
    if (skipHint) skipHint.textContent = '就绪后立即进入';
  }

  function onSkip(e) {
    if (e && e.type === 'keydown' &&
        ['Shift', 'Control', 'Alt', 'Meta', 'Tab', 'F11', 'F5', 'F12'].indexOf(e.key) >= 0) return;
    if (outcome && e) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    skip();
  }

  function finish(opts) {
    opts = opts || {};
    if (typeof opts.onBeforeReveal === 'function') {
      if (leaving || done) invoke(opts.onBeforeReveal);
      else beforeReveal.push(opts.onBeforeReveal);
    }
    if (typeof opts.onDone === 'function') {
      if (done) invoke(opts.onDone);
      else afterReveal.push(opts.onDone);
    }
    if (outcome || done) return;

    outcome = opts.ready ? 'ready' : 'fallback';
    if (outcome === 'ready') {
      root.setAttribute('data-stage', 'ready');
      stageText('书桌已就绪');
      root.classList.add('is-ready');
      var hasDays = typeof opts.daysLeft === 'number' && isFinite(opts.daysLeft) && opts.daysLeft >= 0;
      if (hasDays && days) {
        days.textContent = String(Math.round(opts.daysLeft));
        root.classList.add('has-days');
      }
    }
    // 不为开屏增加固定等待；下一任务即揭开正在使用的页面或就座界面。
    exitTimer = setTimeout(exit, 0);
  }

  function startWatchdog() {
    if (!outcome && !done && !watchdog) {
      watchdog = setTimeout(function () { finish({ ready: false }); }, WATCHDOG_MS);
    }
  }

  doc.addEventListener('pointerdown', onSkip, true);
  doc.addEventListener('keydown', onSkip, true);
  if (doc.readyState === 'complete') startWatchdog();
  else global.addEventListener('load', startWatchdog, { once: true });
  global.BootSplash = { setPhase: setPhase, finish: finish, skip: skip, isActive: function () { return !done; } };
})(typeof window !== 'undefined' ? window : this);
