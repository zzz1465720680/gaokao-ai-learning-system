/* ==========================================================================
   page-lifecycle.js — 页面离页清理与防抖草稿强刷唯一注册表（TD-02）
   单一权威来源：各页面/浮层在定义处自注册，app.js / desktop-window.js /
   desktop_launcher.py 统一经此调度，消除散落硬编码分支与漏刷风险。
   ========================================================================== */
(function (global) {
  'use strict';

  var draftFlushers = [];
  var persistenceBarriers = [];
  var pageCleanups = [];

  function findIndexById(list, id) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return i;
    }
    return -1;
  }

  function normalizeStayPages(stayOnPages) {
    if (!stayOnPages || stayOnPages === '*') return null;
    if (typeof stayOnPages === 'string') return [stayOnPages];
    if (Array.isArray(stayOnPages)) {
      var out = [];
      for (var i = 0; i < stayOnPages.length; i++) {
        if (stayOnPages[i]) out.push(String(stayOnPages[i]));
      }
      return out.length ? out : null;
    }
    return null;
  }

  /**
   * 注册防抖草稿强刷回调（幂等；相同 id 覆盖更新）。
   * 触发时机：点 #reloadBtn、桌面端关窗（DesktopWindow.closeApp / CloseSaveGuard）。
   */
  function registerDraftFlusher(id, fn) {
    if (!id || typeof fn !== 'function') return false;
    var key = String(id);
    var idx = findIndexById(draftFlushers, key);
    if (idx >= 0) {
      draftFlushers[idx].fn = fn;
    } else {
      draftFlushers.push({ id: key, fn: fn });
    }
    return true;
  }

  function unregisterDraftFlusher(id) {
    var idx = findIndexById(draftFlushers, String(id || ''));
    if (idx >= 0) {
      draftFlushers.splice(idx, 1);
      return true;
    }
    return false;
  }

  function registerPersistenceBarrier(id, fn) {
    if (!id || typeof fn !== 'function') return false;
    var key = String(id);
    var idx = findIndexById(persistenceBarriers, key);
    if (idx >= 0) {
      persistenceBarriers[idx].fn = fn;
    } else {
      persistenceBarriers.push({ id: key, fn: fn });
    }
    return true;
  }

  function unregisterPersistenceBarrier(id) {
    var idx = findIndexById(persistenceBarriers, String(id || ''));
    if (idx >= 0) {
      persistenceBarriers.splice(idx, 1);
      return true;
    }
    return false;
  }

  function flushAllDrafts() {
    var list = draftFlushers.slice();
    var errors = [];
    var promises = [];
    for (var i = 0; i < list.length; i++) {
      try {
        var ret = list[i].fn();
        if (ret && typeof ret.then === 'function') {
          promises.push({ id: list[i].id, promise: ret });
        } else if (ret && ret.promise && typeof ret.promise.then === 'function') {
          promises.push({ id: list[i].id, promise: ret.promise });
        } else if (ret === false || (ret && ret.ok === false)) {
          errors.push({ id: list[i].id, error: new Error((ret && (ret.error || ret.reason)) || '草稿保存失败') });
        }
      } catch (e) {
        errors.push({ id: list[i].id, error: e });
      }
    }
    return { ok: errors.length === 0, count: list.length, errors: errors, promises: promises };
  }

  function flushAllDraftsAsync() {
    var syncRes = flushAllDrafts();
    var errors = syncRes.errors.slice();
    var pending = syncRes.promises.slice();
    var barriers = persistenceBarriers.slice();
    for (var i = 0; i < barriers.length; i++) {
      try {
        var bRet = barriers[i].fn();
        if (bRet && typeof bRet.then === 'function') {
          pending.push({ id: barriers[i].id, promise: bRet });
        } else if (bRet === false || (bRet && bRet.ok === false)) {
          errors.push({ id: barriers[i].id, error: new Error((bRet && (bRet.error || bRet.reason)) || '辅助存储落盘失败') });
        }
      } catch (e) {
        errors.push({ id: barriers[i].id, error: e });
      }
    }
    if (!pending.length) {
      return Promise.resolve({
        ok: errors.length === 0,
        count: syncRes.count,
        errors: errors,
        error: errors.length ? ((errors[0].error && errors[0].error.message) || String(errors[0].error || '草稿落盘失败')) : ''
      });
    }
    return Promise.all(pending.map(function (item) {
      return Promise.resolve(item.promise).then(function (val) {
        if (val === false || (val && val.ok === false)) {
          errors.push({ id: item.id, error: new Error((val && (val.error || val.reason)) || (item.id + ' 落盘失败')) });
        }
      }).catch(function (err) {
        errors.push({ id: item.id, error: err || new Error(item.id + ' 落盘异常') });
      });
    })).then(function () {
      return {
        ok: errors.length === 0,
        count: syncRes.count,
        errors: errors,
        error: errors.length ? ((errors[0].error && errors[0].error.message) || String(errors[0].error || '草稿落盘失败')) : ''
      };
    });
  }

  /**
   * 注册切页清理回调（幂等；相同 id 覆盖更新）。
   * stayOnPages 为 null/'*' 时每次切页/重绘前都会执行；
   * 否则仅当目标页 nextPage 不在 stayOnPages 集合内时执行。
   */
  function registerPageCleanup(id, stayOnPages, fn) {
    if (typeof stayOnPages === 'function' && fn === undefined) {
      fn = stayOnPages;
      stayOnPages = null;
    }
    if (!id || typeof fn !== 'function') return false;
    var key = String(id);
    var entry = { id: key, stayOn: normalizeStayPages(stayOnPages), fn: fn };
    var idx = findIndexById(pageCleanups, key);
    if (idx >= 0) {
      pageCleanups[idx] = entry;
    } else {
      pageCleanups.push(entry);
    }
    return true;
  }

  function unregisterPageCleanup(id) {
    var idx = findIndexById(pageCleanups, String(id || ''));
    if (idx >= 0) {
      pageCleanups.splice(idx, 1);
      return true;
    }
    return false;
  }

  function runCleanups(nextPage) {
    var target = nextPage == null ? '' : String(nextPage);
    var list = pageCleanups.slice();
    var ran = 0;
    var errors = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (item.stayOn && item.stayOn.indexOf(target) >= 0) continue;
      ran++;
      try {
        item.fn(target);
      } catch (e) {
        errors.push({ id: item.id, error: e });
      }
    }
    return { ok: errors.length === 0, ran: ran, errors: errors };
  }

  function listDraftFlushers() {
    return draftFlushers.map(function (x) { return x.id; });
  }

  function listPageCleanups() {
    return pageCleanups.map(function (x) {
      return { id: x.id, stayOn: x.stayOn ? x.stayOn.slice() : null };
    });
  }

  global.PageLifecycle = {
    registerDraftFlusher: registerDraftFlusher,
    unregisterDraftFlusher: unregisterDraftFlusher,
    registerPersistenceBarrier: registerPersistenceBarrier,
    unregisterPersistenceBarrier: unregisterPersistenceBarrier,
    flushAllDrafts: flushAllDrafts,
    flushAllDraftsAsync: flushAllDraftsAsync,
    registerPageCleanup: registerPageCleanup,
    unregisterPageCleanup: unregisterPageCleanup,
    runCleanups: runCleanups,
    listDraftFlushers: listDraftFlushers,
    listPageCleanups: listPageCleanups
  };
})(typeof window !== 'undefined' ? window : this);
