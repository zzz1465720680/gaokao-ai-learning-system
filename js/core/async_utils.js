/* ==========================================================================
   async_utils.js — 前端公共异步 / 防抖 / 竞态守卫原语（TD-03）
   严格 ES5 IIFE、零外部依赖。只保留经 Deletion Test 检验的三项核心原语：
     1. createDebouncer(fn, delayMs) — 防抖 + 幂等同步强刷 + 取消
     2. createSeqGuard()             — 异步请求代数守卫（防乱序回写）
     3. createExclusiveLock()        — 异步互斥防重入锁（异常自动释放）
   ========================================================================== */
(function (global) {
  'use strict';

  function createDebouncer(fn, delayMs) {
    var timer = null;
    var hasPending = false;
    var lastArgs = null;
    var wait = typeof delayMs === 'number' && delayMs >= 0 ? delayMs : 300;

    function invoke() {
      var args = lastArgs;
      lastArgs = null;
      hasPending = false;
      if (typeof fn === 'function') {
        fn.apply(null, args || []);
      }
    }

    function cancel() {
      if (timer !== null) {
        if (typeof global.clearTimeout === 'function') global.clearTimeout(timer);
        timer = null;
      }
      hasPending = false;
      lastArgs = null;
    }

    function schedule() {
      lastArgs = Array.prototype.slice.call(arguments);
      hasPending = true;
      if (timer !== null && typeof global.clearTimeout === 'function') {
        global.clearTimeout(timer);
        timer = null;
      }
      if (typeof global.setTimeout === 'function') {
        timer = global.setTimeout(function () {
          timer = null;
          invoke();
        }, wait);
      } else {
        invoke();
      }
    }

    function flush() {
      if (timer !== null && typeof global.clearTimeout === 'function') {
        global.clearTimeout(timer);
        timer = null;
      }
      if (!hasPending) return false;
      invoke();
      return true;
    }

    function pending() {
      return !!hasPending;
    }

    return {
      schedule: schedule,
      flush: flush,
      cancel: cancel,
      pending: pending
    };
  }

  function createSeqGuard() {
    var seq = 0;
    return {
      next: function () {
        seq += 1;
        return seq;
      },
      isCurrent: function (token) {
        return token === seq;
      },
      invalidate: function () {
        seq += 1;
        return seq;
      },
      current: function () {
        return seq;
      }
    };
  }

  function createExclusiveLock() {
    var busy = false;
    return {
      isBusy: function () {
        return busy;
      },
      run: function (fn, onBusy) {
        if (busy) {
          return typeof onBusy === 'function'
            ? onBusy()
            : Promise.resolve({ ok: false, busy: true });
        }
        busy = true;
        return Promise.resolve().then(function () {
          return fn();
        }).then(function (val) {
          busy = false;
          return val;
        }, function (err) {
          busy = false;
          throw err;
        });
      }
    };
  }

  global.AsyncUtils = {
    createDebouncer: createDebouncer,
    createSeqGuard: createSeqGuard,
    createExclusiveLock: createExclusiveLock
  };
})(typeof window !== 'undefined' ? window : this);
