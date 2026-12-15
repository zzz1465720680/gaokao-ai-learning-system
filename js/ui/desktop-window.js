/* Native window controls with browser fallback; no learning-state writes. */
(function (global) {
  'use strict';

  var button = null;
  var closeBtn = null;
  var boundFullscreenBtn = false;
  var boundCloseBtn = false;
  var fullscreen = false;
  var fsLock = (global.AsyncUtils && typeof AsyncUtils.createExclusiveLock === 'function')
    ? AsyncUtils.createExclusiveLock()
    : (function () {
      var b = false;
      return {
        isBusy: function () { return b; },
        run: function (fn, onBusy) {
          if (b) return typeof onBusy === 'function' ? onBusy() : Promise.resolve({ ok: false, busy: true });
          b = true;
          return Promise.resolve().then(fn).then(function (v) { b = false; return v; }, function (e) { b = false; throw e; });
        }
      };
    })();
  var closeLock = (global.AsyncUtils && typeof AsyncUtils.createExclusiveLock === 'function')
    ? AsyncUtils.createExclusiveLock()
    : (function () {
      var b = false;
      return {
        isBusy: function () { return b; },
        run: function (fn, onBusy) {
          if (b) return typeof onBusy === 'function' ? onBusy() : Promise.resolve({ ok: false, busy: true });
          b = true;
          return Promise.resolve().then(fn).then(function (v) { b = false; return v; }, function (e) { b = false; throw e; });
        }
      };
    })();
  var fsSeq = (global.AsyncUtils && typeof AsyncUtils.createSeqGuard === 'function')
    ? AsyncUtils.createSeqGuard()
    : (function () {
      var s = 0;
      return { next: function () { return ++s; }, isCurrent: function (t) { return t === s; }, current: function () { return s; } };
    })();

  function doc() { return global.document; }

  function api() {
    var bridge = global.pywebview && global.pywebview.api;
    return bridge && typeof bridge.toggle_fullscreen === 'function' ? bridge : null;
  }

  function isDesktop() {
    return !!api();
  }

  function browserFullscreen() {
    var d = doc();
    if (!d) return false;
    return !!(d.fullscreenElement || d.webkitFullscreenElement || d.mozFullScreenElement || d.msFullscreenElement);
  }

  function isFullscreen() {
    if (isDesktop()) return !!fullscreen;
    return browserFullscreen();
  }

  function updateState(value) {
    fullscreen = !!value;
    if (button) {
      button.textContent = fullscreen ? '退出全屏' : '全屏';
      button.setAttribute('aria-pressed', String(fullscreen));
    }
  }

  function bindButtons() {
    var d = doc();
    if (!d || typeof d.getElementById !== 'function') return;
    if (!button) button = d.getElementById('fullscreenBtn');
    if (!closeBtn) closeBtn = d.getElementById('closeAppBtn');
    if (button && !boundFullscreenBtn) {
      boundFullscreenBtn = true;
      button.addEventListener('click', function () { toggleFullscreen(); });
    }
    if (closeBtn && !boundCloseBtn) {
      boundCloseBtn = true;
      closeBtn.addEventListener('click', function () { closeApp(); });
    }
  }

  function ready() {
    bindButtons();
    var bridge = api();
    var mine = fsSeq.current();
    if (button) button.hidden = !bridge;
    if (closeBtn) closeBtn.hidden = !(bridge && typeof bridge.close_app === 'function');
    if (bridge && typeof bridge.get_system_info === 'function') {
      Promise.resolve().then(function () {
        return bridge.get_system_info();
      }).then(function (info) {
        if (fsSeq.isCurrent(mine) && info && typeof info.fullscreen === 'boolean') {
          updateState(info.fullscreen);
        }
      }).catch(function () {});
    }
  }

  function browserSetFullscreen(target) {
    var d = doc();
    if (!d) return Promise.resolve({ ok: false, fullscreen: false });
    var current = browserFullscreen();
    if (target === current) return Promise.resolve({ ok: true, fullscreen: current });
    try {
      var ret;
      if (target) {
        var el = d.documentElement;
        var req = el && (el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen);
        if (typeof req !== 'function') return Promise.resolve({ ok: false, fullscreen: current });
        ret = req.call(el);
      } else {
        var exitFn = d.exitFullscreen || d.webkitExitFullscreen || d.mozCancelFullScreen || d.msExitFullscreen;
        if (typeof exitFn !== 'function') return Promise.resolve({ ok: false, fullscreen: current });
        ret = exitFn.call(d);
      }
      return Promise.resolve(ret).then(function () {
        return { ok: true, fullscreen: browserFullscreen() };
      }, function () {
        return { ok: false, fullscreen: browserFullscreen() };
      });
    } catch (e) {
      return Promise.resolve({ ok: false, fullscreen: browserFullscreen() });
    }
  }

  function runFullscreenBridge(invokeBridge) {
    return fsLock.run(function () {
      fsSeq.next();
      if (button) button.disabled = true;
      return Promise.resolve(invokeBridge()).then(function (result) {
        if (!result || !result.ok) throw new Error((result && result.error) || '全屏切换失败');
        updateState(result.fullscreen);
        return { ok: true, fullscreen: fullscreen };
      }).catch(function (error) {
        if (global.UI && typeof UI.toast === 'function') {
          UI.toast((error && error.message) || '全屏切换失败，请稍后重试');
        }
        return { ok: false, fullscreen: fullscreen, error: (error && error.message) || '全屏切换失败' };
      }).then(function (out) {
        if (button) button.disabled = false;
        return out;
      });
    }, function () {
      return Promise.resolve({ ok: false, busy: true, fullscreen: fullscreen });
    });
  }

  function setFullscreen(enabled, opts) {
    var target = !!enabled;
    var bridge = api();
    if (!bridge) return browserSetFullscreen(target);
    if (fsLock.isBusy()) return Promise.resolve({ ok: false, busy: true, fullscreen: fullscreen });
    if (!(opts && opts.force) && target === fullscreen) return Promise.resolve({ ok: true, fullscreen: fullscreen });
    return runFullscreenBridge(function () {
      if (typeof bridge.set_fullscreen === 'function') return bridge.set_fullscreen(target);
      return bridge.toggle_fullscreen();
    });
  }

  function toggleFullscreen() {
    var bridge = api();
    if (!bridge) return browserSetFullscreen(!browserFullscreen());
    return runFullscreenBridge(function () {
      return bridge.toggle_fullscreen();
    });
  }

  var CLOSE_TIMEOUT_MS = 8000;

  function closeApp(opts) {
    var bridge = api();
    if (closeLock.isBusy()) return Promise.resolve({ ok: false, busy: true });
    if (!bridge || typeof bridge.close_app !== 'function') {
      return Promise.resolve({ ok: false, error: '当前环境不支持直接关闭窗口' });
    }
    var timeoutMs = (opts && typeof opts.timeoutMs === 'number' && isFinite(opts.timeoutMs) && opts.timeoutMs > 0)
      ? Math.round(opts.timeoutMs)
      : CLOSE_TIMEOUT_MS;
    return closeLock.run(function () {
      if (closeBtn) closeBtn.disabled = true;
      var aborted = false;
      var timer = null;
      var workPromise = Promise.resolve().then(function () {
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
        if (aborted) return { ok: false, aborted: true };
        if (draftRes && draftRes.ok === false) {
          throw new Error(draftRes.error || '手写答卷或草稿尚未保存完成');
        }
        if (global.Store && typeof Store.flush === 'function') return Store.flush({ waitMobileSync: true, reason: 'close' });
        return { ok: true, pending: false };
      }).then(function (saved) {
        if (aborted) return { ok: false, aborted: true };
        if (!saved || !saved.ok || saved.pending) {
          throw new Error((saved && (saved.error || saved.reason)) || '学习记录尚未保存');
        }
        return bridge.close_app();
      }).then(function (res) {
        if (aborted) return { ok: false, aborted: true };
        if (res && res.ok === false) throw new Error(res.error || '关闭窗口失败');
        return { ok: true };
      });
      var raced;
      if (typeof global.setTimeout === 'function') {
        var timeoutPromise = new Promise(function (_, reject) {
          timer = global.setTimeout(function () {
            timer = null;
            aborted = true;
            reject(new Error('保存等待超时，请稍后重试'));
          }, timeoutMs);
        });
        // 避免超时后后台挂起链路迟到 reject 引发未捕获拒绝
        workPromise.catch(function () {});
        raced = Promise.race([workPromise, timeoutPromise]);
      } else {
        raced = workPromise;
      }
      return raced.catch(function (error) {
        if (global.UI && typeof UI.toast === 'function') {
          UI.toast('学习记录尚未保存完成，窗口已保留：' + ((error && error.message) || '请稍后重试'));
        }
        return { ok: false, error: (error && error.message) || '关闭窗口失败' };
      }).then(function (out) {
        if (timer !== null && typeof global.clearTimeout === 'function') {
          global.clearTimeout(timer);
          timer = null;
        }
        if (closeBtn) closeBtn.disabled = false;
        return out;
      });
    }, function () {
      return Promise.resolve({ ok: false, busy: true });
    });
  }

  function captureViewportRect(rect) {
    var bridge = api();
    if (!bridge || typeof bridge.capture_viewport_rect !== 'function') {
      return Promise.resolve({ ok: false, reason: 'browser' });
    }
    if (!rect || !(Number(rect.width) >= 4) || !(Number(rect.height) >= 4)) {
      return Promise.resolve({ ok: false, error: '圈选区域过小' });
    }
    var vw = (global.innerWidth || (doc() && doc().documentElement && doc().documentElement.clientWidth) || 0);
    var vh = (global.innerHeight || (doc() && doc().documentElement && doc().documentElement.clientHeight) || 0);
    return Promise.resolve().then(function () {
      return bridge.capture_viewport_rect(
        Math.round(Number(rect.left || rect.x || 0)),
        Math.round(Number(rect.top || rect.y || 0)),
        Math.round(Number(rect.width || 0)),
        Math.round(Number(rect.height || 0)),
        vw,
        vh
      );
    }).then(function (res) {
      if (res && res.ok && typeof res.dataUrl === 'string' && res.dataUrl.indexOf('data:image/') === 0) {
        return res;
      }
      return { ok: false, error: (res && res.error) || '桌面截屏未返回图像' };
    }).catch(function (err) {
      return { ok: false, error: (err && err.message) || '桌面截屏失败' };
    });
  }

  var d = doc();
  if (d && typeof d.addEventListener === 'function') {
    d.addEventListener('keydown', function (event) {
      if (!api() || event.key !== 'F11') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) toggleFullscreen();
    }, true);
  }
  if (global.addEventListener) global.addEventListener('pywebviewready', ready);
  ready();

  global.DesktopWindow = {
    isDesktop: isDesktop,
    isFullscreen: isFullscreen,
    toggleFullscreen: toggleFullscreen,
    setFullscreen: setFullscreen,
    closeApp: closeApp,
    captureViewportRect: captureViewportRect
  };
})(window);
