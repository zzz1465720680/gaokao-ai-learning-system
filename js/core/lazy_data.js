/* ==========================================================================
   lazy_data.js — 非首屏超大静态数据包按需懒加载与闲时预载器（纯 core 层 ES5 IIFE）
   职责：
   - 读取 index.html 中声明的 <script type="application/x-lazy-data" data-lazy-key="..." data-url="...">
   - 浏览器环境：首屏「今天」页启动时不阻塞加载 ~22 MB 非首屏大包；路由进入对应页时按需立刻加载，
     首屏就绪后在空闲时段按序静默预载，兼顾冷启动速度与后续切页零等待。
   - Node VM / 预注入环境：若对应全局符号（如 QUESTION_BANK5）已存在，同步判为已就绪，零副作用。
   ========================================================================== */
(function (global) {
  'use strict';

  var REGISTRY = {
    questionBank5: { globalKey: 'QUESTION_BANK5', fallbackUrl: 'js/data/questionBank5.js' },
    wordList3500: { globalKey: 'WORD_LIST_3500', fallbackUrl: 'js/data/wordList3500.js' },
    chineseWorkbench: { globalKey: 'CHINESE_WORKBENCH_DATA', fallbackUrl: 'js/data/chineseWorkbenchData.js' },
    extracurricular: { globalKey: 'EXTRACURRICULAR_DATA', fallbackUrl: 'js/data/extracurricularData.js' },
    taskContracts: { globalKey: 'TASK_CONTRACTS', fallbackUrl: 'js/data/taskContracts.js' },
    taskMaterials: { globalKey: 'TASK_MATERIALS', fallbackUrl: 'js/data/learningMaterials.js' },
    teachingGuides: { globalKey: 'TEACHING_GUIDES', fallbackUrl: 'js/data/teachingGuides.js' },
    physicsKinematicsFigures: { globalKey: 'PHYSICS_KINEMATICS_FIGURES', fallbackUrl: 'js/data/physicsKinematicsFigures.js' },
    solidGeometryFigures: { globalKey: 'SOLID_GEOMETRY_FIGURES', fallbackUrl: 'js/data/solidGeometryFigures.js' },
    importedPapers: { globalKey: 'IMPORTED_PAPERS', fallbackUrl: 'js/data/importedPapers.js' },
    speechOutput: { globalKey: 'SPEECH_OUTPUT', fallbackUrl: 'js/data/speechOutput.js' }
  };

  /* 闲时预载顺序：先小后大，逐个错峰加载，避免抢占首屏交互主线程 */
  var PRELOAD_ORDER = [
    'speechOutput',
    'importedPapers',
    'solidGeometryFigures',
    'taskMaterials',
    'physicsKinematicsFigures',
    'extracurricular',
    'teachingGuides',
    'wordList3500',
    'taskContracts',
    'chineseWorkbench',
    'questionBank5'
  ];

  /* 各路由所需懒加载数据包（blocking: true 表示页面主体强依赖该数据包） */
  var PAGE_DEPS = {
    topicTest: { keys: ['questionBank5', 'wordList3500'], blocking: true },
    chineseWorkbench: { keys: ['chineseWorkbench'], blocking: true },
    'chinese-workbench': { keys: ['chineseWorkbench'], blocking: true },
    extracurricular: { keys: ['extracurricular'], blocking: true },
    speechOutput: { keys: ['speechOutput', 'wordList3500'], blocking: true },
    courses: { keys: ['questionBank5'], blocking: false },
    papers: { keys: ['questionBank5', 'importedPapers'], blocking: false },
    paperStudy: { keys: ['wordList3500', 'importedPapers', 'physicsKinematicsFigures'], blocking: false },
    remediationStudy: { keys: ['wordList3500'], blocking: false },
    settings: { keys: ['questionBank5'], blocking: false },
    mastery: { keys: ['questionBank5'], blocking: false },
    physicsStudy: { keys: ['questionBank5', 'physicsKinematicsFigures'], blocking: false },
    subjectStudy: { keys: ['questionBank5', 'wordList3500', 'physicsKinematicsFigures', 'solidGeometryFigures'], blocking: false },
    physicsCheck: { keys: ['questionBank5'], blocking: false },
    courseStudy: { keys: ['wordList3500', 'teachingGuides', 'taskContracts', 'taskMaterials'], blocking: false },
    courseMaterials: { keys: ['wordList3500', 'teachingGuides', 'taskContracts', 'taskMaterials'], blocking: false },
    lesson: { keys: ['wordList3500', 'teachingGuides', 'taskContracts', 'taskMaterials'], blocking: false },
    masterplan: { keys: ['taskContracts'], blocking: false },
    plan: { keys: ['taskContracts'], blocking: false },
    dashboard: { keys: ['taskContracts'], blocking: false },
    records: { keys: ['wordList3500'], blocking: false },
    progress: { keys: ['wordList3500'], blocking: false }
  };

  var urlCache = null;
  var inflight = Object.create(null);
  var failedMap = Object.create(null);
  var preloadStarted = false;
  var LOAD_TIMEOUT_MS = 15000;

  function doc() {
    return global.document || null;
  }

  function scanManifestUrls() {
    if (urlCache) return urlCache;
    urlCache = Object.create(null);
    var d = doc();
    if (!d || typeof d.querySelectorAll !== 'function') return urlCache;
    try {
      var nodes = d.querySelectorAll('script[type="application/x-lazy-data"][data-lazy-key]');
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        var key = el && el.getAttribute ? el.getAttribute('data-lazy-key') : '';
        var url = el && el.getAttribute ? el.getAttribute('data-url') : '';
        if (key && url) urlCache[key] = url;
      }
    } catch (e) {}
    return urlCache;
  }

  function resolveUrl(key) {
    var map = scanManifestUrls();
    if (map[key]) return map[key];
    return REGISTRY[key] ? REGISTRY[key].fallbackUrl : '';
  }

  function isLoaded(key) {
    var entry = REGISTRY[key];
    if (!entry) return true;
    return global[entry.globalKey] !== undefined && global[entry.globalKey] !== null;
  }

  function canInjectScript() {
    var d = doc();
    if (!d || typeof d.createElement !== 'function') return false;
    var loc = global.location;
    if (!loc || !loc.protocol) return false;
    return loc.protocol === 'http:' || loc.protocol === 'https:' || loc.protocol === 'file:';
  }

  function clearFailures(keys) {
    if (!keys) {
      failedMap = Object.create(null);
      return;
    }
    var list = Array.isArray(keys) ? keys : [keys];
    for (var i = 0; i < list.length; i++) {
      if (list[i]) delete failedMap[list[i]];
    }
  }

  function ensure(key, opts) {
    if (!REGISTRY[key] || isLoaded(key)) {
      delete failedMap[key];
      return Promise.resolve({ ok: true, key: key, cached: true });
    }
    if (opts && opts.force) delete failedMap[key];
    if (inflight[key]) return inflight[key];
    if (!canInjectScript()) {
      var skipRes = { ok: false, key: key, skipped: true, error: 'unsupported-env' };
      failedMap[key] = skipRes.error;
      return Promise.resolve(skipRes);
    }
    var url = resolveUrl(key);
    if (!url) {
      failedMap[key] = 'missing-url';
      return Promise.resolve({ ok: false, key: key, error: 'missing-url' });
    }
    var p = new Promise(function (resolve) {
      var d = doc();
      var target = (d && (d.head || d.body || d.documentElement)) || null;
      if (!target || typeof target.appendChild !== 'function') {
        failedMap[key] = 'no-dom-target';
        resolve({ ok: false, key: key, error: 'no-dom-target' });
        return;
      }
      var s = d.createElement('script');
      var settled = false;
      var timer = null;
      function cleanupScript(removeNode) {
        if (timer) { try { global.clearTimeout(timer); } catch (e) {} timer = null; }
        s.onload = null;
        s.onerror = null;
        if (removeNode && s.parentNode && typeof s.parentNode.removeChild === 'function') {
          try { s.parentNode.removeChild(s); } catch (e) {}
        }
      }
      function done(ok, err) {
        if (settled) return;
        settled = true;
        delete inflight[key];
        var ready = !!ok && isLoaded(key);
        if (!ready) {
          var reason = err || (ok ? 'symbol-missing' : 'load-error');
          failedMap[key] = reason;
          cleanupScript(true);
          resolve({ ok: false, key: key, error: reason });
          return;
        }
        delete failedMap[key];
        cleanupScript(false);
        resolve({ ok: true, key: key, error: '' });
      }
      s.async = true;
      s.src = url;
      s.setAttribute('data-lazy-loaded', key);
      s.onload = function () { done(true); };
      s.onerror = function () { done(false, 'load-error'); };
      if (typeof global.setTimeout === 'function') {
        timer = global.setTimeout(function () { done(false, 'timeout'); }, LOAD_TIMEOUT_MS);
      }
      target.appendChild(s);
    });
    inflight[key] = p;
    return p;
  }

  function pageSpec(page) {
    return PAGE_DEPS[page] || null;
  }

  function missingKeysForPage(page) {
    var spec = pageSpec(page);
    if (!spec || !spec.keys || !spec.keys.length) return [];
    var out = [];
    for (var i = 0; i < spec.keys.length; i++) {
      if (!isLoaded(spec.keys[i])) out.push(spec.keys[i]);
    }
    return out;
  }

  function isReadyForPage(page) {
    return missingKeysForPage(page).length === 0;
  }

  function isBlockingPage(page) {
    var spec = pageSpec(page);
    return !!(spec && spec.blocking);
  }

  function ensureForPage(page, opts) {
    var missing = missingKeysForPage(page);
    if (!missing.length) return Promise.resolve({ ok: true, loaded: [], failed: [], results: [] });
    return Promise.all(missing.map(function (k) { return ensure(k, opts); })).then(function (res) {
      var loaded = [];
      var failed = [];
      for (var i = 0; i < missing.length; i++) {
        var k = missing[i];
        var item = res[i];
        if (item && item.ok && isLoaded(k)) {
          loaded.push(k);
        } else {
          failed.push({ key: k, error: (item && item.error) || 'load-error' });
        }
      }
      return {
        ok: failed.length === 0,
        loaded: loaded,
        failed: failed,
        results: res
      };
    });
  }

  function scheduleIdleStep(idx) {
    if (idx >= PRELOAD_ORDER.length) return;
    var key = PRELOAD_ORDER[idx];
    function runNext() {
      if (isLoaded(key)) {
        scheduleIdleStep(idx + 1);
        return;
      }
      ensure(key).then(function () {
        if (typeof global.setTimeout === 'function') {
          global.setTimeout(function () { scheduleIdleStep(idx + 1); }, 180);
        } else {
          scheduleIdleStep(idx + 1);
        }
      });
    }
    if (typeof global.requestIdleCallback === 'function') {
      try {
        global.requestIdleCallback(runNext, { timeout: 2000 });
        return;
      } catch (e) {}
    }
    if (typeof global.setTimeout === 'function') {
      global.setTimeout(runNext, idx === 0 ? 350 : 250);
    }
  }

  function scheduleIdlePreload() {
    if (preloadStarted || !canInjectScript()) return;
    preloadStarted = true;
    scheduleIdleStep(0);
  }

  global.LazyData = {
    isLoaded: isLoaded,
    ensure: ensure,
    clearFailures: clearFailures,
    getFailures: function () { return Object.assign({}, failedMap); },
    pageSpec: pageSpec,
    missingKeysForPage: missingKeysForPage,
    isReadyForPage: isReadyForPage,
    isBlockingPage: isBlockingPage,
    ensureForPage: ensureForPage,
    scheduleIdlePreload: scheduleIdlePreload
  };
})(typeof window !== 'undefined' ? window : this);
