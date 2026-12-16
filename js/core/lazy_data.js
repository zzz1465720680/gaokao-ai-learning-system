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

  /* 各路由所需懒加载数据包（blocking: true 表示页面主体强依赖该数据包） */
  var PAGE_DEPS = {
    topicTest: { keys: ['questionBank5', 'wordList3500'], blocking: true },
    chineseWorkbench: { keys: ['chineseWorkbench'], blocking: true },
    'chinese-workbench': { keys: ['chineseWorkbench'], blocking: true },
    extracurricular: { keys: ['extracurricular'], blocking: true },
    speechOutput: { keys: ['speechOutput', 'wordList3500'], blocking: true },
    papers: { keys: ['questionBank5', 'importedPapers'], blocking: false },
    paperStudy: { keys: ['wordList3500', 'importedPapers', 'physicsKinematicsFigures'], blocking: false },
    remediationStudy: { keys: ['wordList3500'], blocking: false },
    settings: { keys: ['questionBank5'], blocking: false },
    mastery: { keys: ['questionBank5'], blocking: false },
    physicsStudy: { keys: ['physicsKinematicsFigures'], blocking: true },
    subjectStudy: { keys: ['physicsKinematicsFigures', 'solidGeometryFigures'], blocking: true },
    physicsCheck: { keys: ['questionBank5'], blocking: false },
    courseStudy: { keys: ['wordList3500', 'teachingGuides', 'taskContracts', 'taskMaterials'], blocking: false },
    courseMaterials: { keys: ['wordList3500', 'teachingGuides', 'taskContracts', 'taskMaterials'], blocking: false },
    lesson: { keys: ['wordList3500', 'teachingGuides', 'taskContracts', 'taskMaterials'], blocking: false },
    masterplan: { keys: ['taskContracts'], blocking: false },
    plan: { keys: ['taskContracts'], blocking: false },
    dashboard: { keys: ['taskContracts'], blocking: false },
    records: { keys: ['wordList3500'], blocking: false },
    wrong: { keys: ['questionBank5'], blocking: false },
    review: { keys: ['questionBank5'], blocking: false },
    reviewQueue: { keys: ['questionBank5'], blocking: false },
    progress: { keys: ['wordList3500'], blocking: false }
  };

  var urlCache = null;
  var inflight = Object.create(null);
  var failedMap = Object.create(null);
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

  function isLessonKey(key) { return typeof key === 'string' && key.indexOf('lesson:') === 0; }
  function isLoaded(key) {
    if (isLessonKey(key)) return !!global.StudyPacks && StudyPacks.loaded(key.slice(7));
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
    if (isLessonKey(key)) {
      return StudyPacks.ensure(key.slice(7)).then(function (res) {
        if (res.ok) delete failedMap[key]; else failedMap[key] = res.error;
        return { ok: res.ok, key: key, error: res.error || '', cached: !!res.skipped };
      });
    }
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

  function selectedPacks(page) {
    var packs = global.StudyPacks, state = global.Store && Store.get ? Store.get() : null;
    if (!packs || !state) return [];
    var ui = state.ui || {}, id = '', sid = '', ids = [];
    if (page === 'courseStudy') {
      id = String(ui.contentContext || '');
      if (id.indexOf('K:') === 0) ids.push(id.slice(2));
    } else if (page === 'physicsStudy' || page === 'subjectStudy') {
      sid = page === 'physicsStudy' ? 'physics' : ui.studySubject;
      if (!sid && global.Subjects && Subjects.active) sid = Subjects.active();
      id = page === 'physicsStudy' ? ui.physicsLesson : (ui.subjectLessons || {})[sid];
      if (!id && global.SubjectLearning && SubjectLearning.get) {
        var learner = SubjectLearning.get(sid);
        if (learner && learner.next) { var next = learner.next(); id = next && next.id; }
      }
      if (id) ids.push(id);
    } else if (page === 'paperStudy' && global.Papers && Papers.get) {
      var paper = Papers.get(ui.paperId);
      if (paper && Array.isArray(paper.questions)) paper.questions.forEach(function (q) {
        if (q && q.knowledge_id) ids.push(q.knowledge_id);
      });
    } else if (page === 'remediationStudy' && global.Remediation && Remediation.state) {
      var wrong = Remediation.state()[ui.remediationId];
      if (wrong && wrong.knowledge_id) ids.push(wrong.knowledge_id);
    } else if (page === 'scienceCompletion') {
      var done = ui.scienceCompletion || {};
      if (done.id || done.kid) ids.push(done.id || done.kid);
    } else if (page === 'englishCompletion') {
      var english = ui.englishCompletion || {};
      var ctx = String(english.contextId || english.id || '');
      if (ctx.indexOf('K:') === 0) ids.push(ctx.slice(2));
    }
    return Array.from(new Set(ids.filter(packs.known)));
  }

  function prepareForPage(page) {
    if (global.StudyPacks) StudyPacks.retain(selectedPacks(page));
  }

  function pageScopeKey(page) {
    return page + '|' + selectedPacks(page).join(',');
  }

  function pageSpec(page) {
    var plain = PAGE_DEPS[page] || {};
    var ids = selectedPacks(page), keys = (plain.keys || []).slice();
    // 学习记录中的旧错题可能只存题号；实际打开记录时才回查整库，保留旧备份兼容。
    if (page === 'records' && global.StudyPacks) keys.push('questionBank5');
    if (page === 'subjectStudy' && global.StudyPacks && global.Store) {
      var sid = (Store.get().ui || {}).studySubject;
      if (sid === 'math') keys = ['solidGeometryFigures'];
      else if (sid === 'physics') keys = ['physicsKinematicsFigures'];
      else keys = [];
    }
    ids.forEach(function (id) { keys.push('lesson:' + id); });
    // 先等当课内容以及已声明的配套图，再展示可写、可选中正文；不在阅读中换根节点。
    return keys.length ? { keys: keys, blocking: plain.blocking || ids.length > 0 } : null;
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
    prepareForPage: prepareForPage,
    pageScopeKey: pageScopeKey
  };
})(typeof window !== 'undefined' ? window : this);
