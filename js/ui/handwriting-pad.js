/* ==========================================================================
   handwriting-pad.js — 题内手写答题卡组件 & 本机独立手写图库
   --------------------------------------------------------------------------
   1. 为六科随堂练习、错题补习及语文短题提供内嵌压感手写答题区：
      - 支持单空填空、多空分格标号填空、大题可加长答题纸与全屏双栏答题工作台；
      - 订阅 InkSession 共享笔具（笔/直线/箭头/橡皮、颜色、粗细、橡皮半径），
        与草稿纸、页内批注及题与题之间丝滑承接、零孤岛；
      - 接入 InkEngine.createPointerController + createDualCanvasRenderer 双层增量渲染，
        消灭每笔全画布拷贝与 2000px DPR 断崖闪烁，内置 350ms 防掌压、悬停自愈与桶键/尾橡皮分离；
      - 数位笔在课程内与讲义共用滑动、画笔和橡皮状态，物理尾橡皮临时擦除，
        笔上键（F7 / Alt+E）短按切橡皮/长按清屏，K3（Alt+T）切笔形，K4（Alt+N）加长，
        K6（Ctrl+Z）撤销，K7（Alt+Enter）提交，ESC 统一走 InkSession 优先级栈；
      - 支持「直接手写交 AI 视觉批改」与「仅识别填入文本框」双通路。
   2. 手写矢量笔画与压缩答卷图存于独立 IndexedDB（gk.handwriting.v1，含内存/localStorage 兜底），
      绝不污染 Store SCHEMA=4 或撑大 mobile_snapshot.json。
   3. 严格 ES5 IIFE（仅 var / function），零外部依赖。
   ========================================================================== */
(function (global) {
  'use strict';

  var h = UI.h;
  var PREFS_KEY = 'gk.tablet.prefs.v1', LS_FALLBACK_KEY = 'gk.handwriting.fallback.v1';
  var IDB_NAME = 'gk.handwriting.v1', IDB_STORE = 'items';
  var MAX_RECORDS = 240, MAX_MEM_RECORDS = 24, MAX_HISTORY = 60, MAX_SAFE_CANVAS_PIXELS = 7500000;
  var HW_CAPS = ['pen', 'line', 'arrow', 'eraser'], HW_DRAW_ORDER = ['pen', 'line', 'arrow'];

  var DEFAULT_OPEN_HEIGHT = 320, MAX_OPEN_HEIGHT = 3200, MAX_DUAL_COL_HEIGHT = 2400;
  var EXTEND_STEP = 260, AUTO_EXTEND_THRESHOLD = 64, AUTO_EXTEND_STEP = 200;
  var DEFAULT_FILL_HEIGHT = 116, MAX_FILL_HEIGHT = 360, EXTEND_FILL_STEP = 80;
  var AUTO_EXTEND_FILL_THRESHOLD = 24, AUTO_EXTEND_FILL_STEP = 60;
  var MAX_MULTI_BLANK_HEIGHT = 360, EXTEND_MULTI_BLANK_STEP = 56;
  var AUTO_EXTEND_MULTI_THRESHOLD = 24, AUTO_EXTEND_MULTI_STEP = 56;

  var memRecords = Object.create(null), memOrder = [], dbPromise = null;
  var activeInstance = null, activeDualDesk = null, mountedInstances = [];
  var surfaceSeq = 0, resizeRaf = 0;
  var fallbackBrush = { tool: 'pen', lastDrawTool: 'pen', color: 'ink', size: 1, sizeWidth: 2.6, eraserRadius: 14 };

  function doc() { return global.document; }
  function round1(n) { return Math.round(Number(n || 0) * 10) / 10; }
  function round4(n) { return Math.round(Number(n || 0) * 10000) / 10000; }
  function cloneJson(v) { return JSON.parse(JSON.stringify(v)); }

  function isLampPaperMode() {
    if (global.InkSession && typeof InkSession.isLampPaperMode === 'function') return InkSession.isLampPaperMode();
    var d = doc(), r = d && d.documentElement;
    return !!(r && r.getAttribute('data-theme') === 'dark' && r.getAttribute('data-dark-paper') === 'lamp');
  }
  function isDarkTheme() {
    if (global.InkSession && typeof InkSession.isDarkTheme === 'function') return InkSession.isDarkTheme();
    var d = doc(), r = d && d.documentElement;
    return !!(r && r.getAttribute('data-theme') === 'dark' && r.getAttribute('data-dark-paper') !== 'lamp');
  }
  function getThemeTag() { return isDarkTheme() ? '1' : (isLampPaperMode() ? '2' : '0'); }

  /* ---------------- 共享笔具桥接（InkSession 单一真源 + 无缝承接） ---------------- */
  function getSharedBrush() {
    return (global.InkSession && typeof InkSession.getBrush === 'function') ? InkSession.getBrush() : Object.assign({}, fallbackBrush);
  }
  function getEffectiveHwTool(pointerType) {
    if (global.InkSession && InkSession.getCanvasTool) return InkSession.getCanvasTool(HW_CAPS, pointerType);
    if (global.InkSession && typeof InkSession.getEffectiveTool === 'function') return InkSession.getEffectiveTool(HW_CAPS);
    return HW_CAPS.indexOf(fallbackBrush.tool) >= 0 ? fallbackBrush.tool : 'pen';
  }
  function setSharedHwTool(nextTool, surfaceId) {
    if (HW_CAPS.indexOf(nextTool) < 0) return getEffectiveHwTool();
    if (global.InkSession && typeof InkSession.setTool === 'function') {
      (InkSession.selectCanvasTool || InkSession.setTool)(nextTool, { source: 'handwriting-pad', surfaceId: surfaceId || '' });
      return getEffectiveHwTool();
    }
    if (nextTool !== 'eraser') fallbackBrush.lastDrawTool = nextTool;
    fallbackBrush.tool = nextTool;
    syncBrushUiAllMounted();
    return fallbackBrush.tool;
  }
  function toggleSharedHwEraser(surfaceId) {
    if (global.InkSession && typeof InkSession.toggleEraser === 'function') {
      InkSession.toggleEraser({ source: 'handwriting-pad', surfaceId: surfaceId || '' });
      return getEffectiveHwTool();
    }
    return setSharedHwTool(fallbackBrush.tool === 'eraser' ? (fallbackBrush.lastDrawTool || 'pen') : 'eraser', surfaceId);
  }
  function cycleSharedHwTool(surfaceId) {
    var cur = getEffectiveHwTool(), idx = HW_DRAW_ORDER.indexOf(cur);
    return setSharedHwTool(idx >= 0 ? HW_DRAW_ORDER[(idx + 1) % HW_DRAW_ORDER.length] : HW_DRAW_ORDER[0], surfaceId);
  }
  function resolveBrushColorHex(colorId, forceLight) {
    if (global.InkSession && typeof InkSession.resolveColorHex === 'function') return InkSession.resolveColorHex(colorId || 'ink', !!forceLight);
    return forceLight ? '#1e2b29' : (isDarkTheme() ? '#edf2ee' : '#1e2b29');
  }

  /* ---------------- 全局模式偏好（手写优先 / 打字） ---------------- */
  function loadTabletPrefs() {
    var base = { inputMode: 'handwrite', penScroll: true, imePauseMs: 900 };
    try {
      var raw = global.localStorage && global.localStorage.getItem(PREFS_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === 'object') {
          if (p.inputMode === 'handwrite' || p.inputMode === 'type') base.inputMode = p.inputMode;
          if (typeof p.penScroll === 'boolean') base.penScroll = p.penScroll;
          if (isFinite(Number(p.imePauseMs))) base.imePauseMs = Math.max(0, Math.min(3000, Math.round(Number(p.imePauseMs))));
        }
      }
    } catch (e) {}
    return base;
  }
  function saveTabletPrefs(next) {
    var merged = Object.assign(loadTabletPrefs(), next || {});
    try { if (global.localStorage) global.localStorage.setItem(PREFS_KEY, JSON.stringify(merged)); } catch (e) {}
    return merged;
  }
  function getGlobalMode() { return loadTabletPrefs().inputMode; }
  function setGlobalMode(mode) {
    if (mode !== 'handwrite' && mode !== 'type') return getGlobalMode();
    saveTabletPrefs({ inputMode: mode });
    pruneMounted();
    for (var i = 0; i < mountedInstances.length; i++) {
      if (mountedInstances[i] && typeof mountedInstances[i]._syncFromGlobalMode === 'function') mountedInstances[i]._syncFromGlobalMode(mode);
    }
    return mode;
  }

  /* ---------------- 本机独立手写图库（IndexedDB + 内存 + localStorage 兜底） ---------------- */
  function touchMemKey(id) {
    var idx = memOrder.indexOf(id);
    if (idx >= 0) memOrder.splice(idx, 1);
    memOrder.push(id);
    while (memOrder.length > MAX_MEM_RECORDS) {
      var dropId = memOrder.shift();
      if (dropId && dropId !== id) delete memRecords[dropId];
    }
  }
  function putMemRecord(id, rec) { if (!id) return; memRecords[id] = cloneJson(rec); touchMemKey(id); }
  function deleteMemRecord(id) {
    if (!id) return;
    delete memRecords[id];
    var idx = memOrder.indexOf(id);
    if (idx >= 0) memOrder.splice(idx, 1);
  }
  function openDb() {
    if (dbPromise) return dbPromise;
    if (!global.indexedDB || typeof global.indexedDB.open !== 'function') return Promise.resolve(null);
    var pending = new Promise(function (resolve) {
      try {
        var req = global.indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = function (ev) {
          var db = ev && ev.target && ev.target.result;
          if (db && !db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE, { keyPath: 'id' });
        };
        req.onsuccess = function () {
          var db = req.result || null;
          if (!db) { if (dbPromise === pending) dbPromise = null; resolve(null); return; }
          try {
            db.onclose = function () { if (dbPromise === pending) dbPromise = null; };
            db.onversionchange = function () { try { db.close(); } catch (err) {} if (dbPromise === pending) dbPromise = null; };
          } catch (err) {}
          resolve(db);
        };
        req.onerror = function () { if (dbPromise === pending) dbPromise = null; resolve(null); };
        req.onblocked = function () { if (dbPromise === pending) dbPromise = null; resolve(null); };
      } catch (e) { if (dbPromise === pending) dbPromise = null; resolve(null); }
    });
    dbPromise = pending;
    return dbPromise;
  }
  function readLsFallbackMap() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(LS_FALLBACK_KEY);
      var obj = raw ? JSON.parse(raw) : null;
      return (obj && typeof obj === 'object') ? obj : {};
    } catch (e) { return {}; }
  }
  function writeLsFallbackMap(map) {
    if (!global.localStorage) return false;
    var keys = Object.keys(map);
    if (keys.length > 24) {
      keys.sort(function (a, b) { return String((map[a] && map[a].updatedAt) || '').localeCompare(String((map[b] && map[b].updatedAt) || '')); });
      for (var i = 0; i < keys.length - 24; i++) delete map[keys[i]];
    }
    try { global.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(map)); return true; } catch (e) {
      try {
        var ks = Object.keys(map).slice(-6), slim = {};
        ks.forEach(function (k) { slim[k] = map[k]; });
        global.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(slim));
        return true;
      } catch (e2) { return false; }
    }
  }
  function pruneIdb(db) {
    if (!db) return;
    try {
      var countTx = db.transaction(IDB_STORE, 'readonly');
      var countStore = countTx.objectStore(IDB_STORE);
      if (typeof countStore.count === 'function' && typeof countStore.openCursor === 'function') {
        var countReq = countStore.count();
        countReq.onsuccess = function () {
          if ((Number(countReq.result) || 0) <= MAX_RECORDS) return;
          try {
            var tx = db.transaction(IDB_STORE, 'readwrite'), store = tx.objectStore(IDB_STORE), meta = [];
            var curReq = store.openCursor();
            curReq.onsuccess = function (ev) {
              var cursor = ev && ev.target ? ev.target.result : curReq.result;
              if (cursor) {
                var val = cursor.value;
                meta.push({ id: (val && val.id) || cursor.primaryKey, updatedAt: String((val && val.updatedAt) || '') });
                cursor.continue();
                return;
              }
              if (meta.length <= MAX_RECORDS) return;
              meta.sort(function (a, b) { return a.updatedAt.localeCompare(b.updatedAt); });
              for (var i = 0; i < meta.length - MAX_RECORDS; i++) {
                if (meta[i] && meta[i].id) { store.delete(meta[i].id); deleteMemRecord(meta[i].id); }
              }
            };
          } catch (e2) {}
        };
        return;
      }
      var tx2 = db.transaction(IDB_STORE, 'readwrite'), store2 = tx2.objectStore(IDB_STORE), req = store2.getAll();
      req.onsuccess = function () {
        var all = Array.isArray(req.result) ? req.result : [];
        if (all.length <= MAX_RECORDS) return;
        all.sort(function (a, b) { return String((a && a.updatedAt) || '').localeCompare(String((b && b.updatedAt) || '')); });
        for (var i = 0; i < all.length - MAX_RECORDS; i++) {
          if (all[i] && all[i].id) { store2.delete(all[i].id); deleteMemRecord(all[i].id); }
        }
      };
    } catch (e) {}
  }

  var recordOpQueues = {}, pendingRecordOps = [];
  function enqueueRecordOp(id, fn) {
    var prev = recordOpQueues[id] || Promise.resolve();
    var p = prev.then(fn, fn);
    recordOpQueues[id] = p;
    pendingRecordOps.push(p);
    var cleanup = function () {
      var idx = pendingRecordOps.indexOf(p);
      if (idx >= 0) pendingRecordOps.splice(idx, 1);
      if (recordOpQueues[id] === p) delete recordOpQueues[id];
    };
    p.then(cleanup, cleanup);
    return p;
  }
  function flushPendingPersistence() {
    var snapshot = pendingRecordOps.slice();
    if (!snapshot.length) return Promise.resolve({ ok: true });
    return Promise.all(snapshot.map(function (p) {
      return Promise.resolve(p).then(function (ok) { return ok !== false; }, function () { return false; });
    })).then(function (results) {
      var allOk = results.every(Boolean);
      if (pendingRecordOps.length) {
        return flushPendingPersistence().then(function (next) {
          return { ok: allOk && !!(next && next.ok), error: (allOk && next && next.ok) ? '' : '手写答卷或草稿写入失败，请稍后重试' };
        });
      }
      return { ok: allOk, error: allOk ? '' : '手写答卷或草稿写入失败，请稍后重试' };
    });
  }
  function saveRecord(record) {
    if (!record || !record.id) return Promise.resolve(false);
    var rec = cloneJson(Object.assign({}, record, { updatedAt: record.updatedAt || new Date().toISOString() }));
    memRecords[rec.id] = rec;
    touchMemKey(rec.id);
    return enqueueRecordOp(rec.id, function () {
      return openDb().then(function (db) {
        if (!db) { var map = readLsFallbackMap(); map[rec.id] = rec; return writeLsFallbackMap(map); }
        return new Promise(function (resolve) {
          try {
            var tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).put(rec);
            tx.oncomplete = function () { pruneIdb(db); resolve(true); };
            tx.onerror = function () { resolve(false); };
            tx.onabort = function () { resolve(false); };
          } catch (e) { resolve(false); }
        });
      });
    });
  }
  function getRecordSync(id) {
    if (!id) return null;
    if (memRecords[id]) { touchMemKey(id); return cloneJson(memRecords[id]); }
    var map = readLsFallbackMap();
    if (map[id]) { putMemRecord(id, map[id]); return cloneJson(map[id]); }
    return null;
  }
  function getRecord(id) {
    if (!id) return Promise.resolve(null);
    if (memRecords[id]) { touchMemKey(id); return Promise.resolve(cloneJson(memRecords[id])); }
    return openDb().then(function (db) {
      if (!db) return getRecordSync(id);
      return new Promise(function (resolve) {
        try {
          var req = db.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get(id);
          req.onsuccess = function () {
            var res = req.result || null;
            if (res) { putMemRecord(id, res); resolve(cloneJson(res)); }
            else resolve(getRecordSync(id));
          };
          req.onerror = function () { resolve(getRecordSync(id)); };
        } catch (e) { resolve(getRecordSync(id)); }
      });
    });
  }
  function deleteRecord(id) {
    if (!id) return Promise.resolve(false);
    deleteMemRecord(id);
    return enqueueRecordOp(id, function () {
      var map = readLsFallbackMap();
      if (map[id]) { delete map[id]; writeLsFallbackMap(map); }
      return openDb().then(function (db) {
        if (!db) return true;
        return new Promise(function (resolve) {
          try {
            var tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).delete(id);
            tx.oncomplete = function () { resolve(true); };
            tx.onerror = function () { resolve(false); };
            tx.onabort = function () { resolve(false); };
          } catch (e) { resolve(false); }
        });
      });
    });
  }

  /* ---------------- SVG 图标 / 灯箱 / 几何 / 绘制原语 ---------------- */
  function svgIcon(name) {
    return (global.HandwritingPadDual && typeof HandwritingPadDual.svgIcon === 'function') ? HandwritingPadDual.svgIcon(name) : h('span');
  }
  function openImageLightbox(dataUrl, caption) {
    if (global.HandwritingPadDual && typeof HandwritingPadDual.openImageLightbox === 'function') HandwritingPadDual.openImageLightbox(dataUrl, caption);
  }
  function closeImageLightbox() {
    return !!(global.HandwritingPadDual && typeof HandwritingPadDual.closeImageLightbox === 'function' && HandwritingPadDual.closeImageLightbox());
  }
  function makeSlotState(index, label, unit, height) {
    if (global.HandwritingPadDual && typeof HandwritingPadDual.createSlotState === 'function') return HandwritingPadDual.createSlotState(index, label, unit, height);
    return {
      index: index, label: label, unit: unit || '', strokes: [], height: height,
      canvas: null, liveCanvas: null, staticCanvas: null, stageEl: null, wrap: null, renderer: null, pointerCtrl: null,
      width: 600, dpr: 1, lockedDpr: 0, lastThemeTag: '', hasPlaceholder: false, activePointerId: null, pointerMode: '',
      activeStroke: null, tempEraser: false, eraseSnapshot: null, eraseChanged: false, lastErasePt: null, rectCache: null,
      redrawRaf: null, staticDirty: true
    };
  }
  function strokeHitsSegment(stroke, x1, y1, x2, y2, radius) {
    if (global.InkEngine && typeof InkEngine.hitTestStroke === 'function') return InkEngine.hitTestStroke(stroke, x1, y1, x2, y2, radius || 14);
    return !!(global.HandwritingPadDual && typeof HandwritingPadDual.strokeHitsSegment === 'function' && HandwritingPadDual.strokeHitsSegment(stroke, x1, y1, x2, y2, radius));
  }
  function drawStrokeCompat(ctx, stroke, forceLight) {
    if (!stroke || !ctx) return;
    if (global.InkEngine && typeof InkEngine.drawStroke === 'function') { InkEngine.drawStroke(ctx, stroke, { forceLight: !!forceLight }); return; }
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var ink = resolveBrushColorHex(stroke.color || 'ink', !!forceLight), bw = Number(stroke.width) || 2.6;
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = bw;
    if ((stroke.tool || 'pen') === 'pen') {
      var pts = stroke.points || [];
      if (pts.length === 1) { ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], Math.max(0.75, bw * 0.5), 0, Math.PI * 2); ctx.fill(); }
      else if (pts.length > 1) {
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
        for (var i = 1; i < pts.length; i++) ctx.quadraticCurveTo(pts[i - 1][0], pts[i - 1][1], (pts[i - 1][0] + pts[i][0]) * 0.5, (pts[i - 1][1] + pts[i][1]) * 0.5);
        ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); ctx.stroke();
      }
    } else if (stroke.tool === 'line' || stroke.tool === 'arrow') {
      ctx.beginPath(); ctx.moveTo(stroke.x1, stroke.y1); ctx.lineTo(stroke.x2, stroke.y2); ctx.stroke();
      if (stroke.tool === 'arrow') {
        var ang = Math.atan2(stroke.y2 - stroke.y1, stroke.x2 - stroke.x1), hl = Math.max(10, bw * 3.8);
        ctx.beginPath();
        ctx.moveTo(stroke.x2, stroke.y2); ctx.lineTo(stroke.x2 - hl * Math.cos(ang - Math.PI / 6), stroke.y2 - hl * Math.sin(ang - Math.PI / 6));
        ctx.moveTo(stroke.x2, stroke.y2); ctx.lineTo(stroke.x2 - hl * Math.cos(ang + Math.PI / 6), stroke.y2 - hl * Math.sin(ang + Math.PI / 6));
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawPaperLines(ctx, w, hVal, isOpen, forceLight, startY) {
    var dark = !forceLight && isDarkTheme(), sy = startY > 0 ? startY : 0;
    ctx.fillStyle = forceLight ? '#ffffff' : (dark ? '#242725' : (isLampPaperMode() ? '#ddd5c3' : '#fcfaf4'));
    ctx.fillRect(0, sy, w, Math.max(0, hVal - sy));
    ctx.strokeStyle = forceLight ? 'rgba(30, 48, 44, 0.09)' : (dark ? 'rgba(122, 184, 163, 0.10)' : 'rgba(28, 120, 102, 0.11)');
    ctx.lineWidth = 1;
    var step = isOpen ? 36 : 34, firstY = sy > 0 ? Math.ceil(sy / step) * step : step;
    if (firstY < step) firstY = step;
    ctx.beginPath();
    for (var y = firstY; y < hVal - 8; y += step) { ctx.moveTo(14, y + 0.5); ctx.lineTo(w - 14, y + 0.5); }
    ctx.stroke();
  }

  /* ---------------- 活跃实例与生命周期修剪 ---------------- */
  function pruneMounted() {
    var kept = [];
    for (var i = 0; i < mountedInstances.length; i++) {
      var inst = mountedInstances[i];
      if (!inst) continue;
      if (inst.el && inst.el.isConnected === false) {
        if (typeof inst._cleanupDisconnected === 'function') { try { inst._cleanupDisconnected(); } catch (e) {} }
        continue;
      }
      kept.push(inst);
    }
    mountedInstances = kept;
    if (activeInstance && activeInstance.el && activeInstance.el.isConnected === false) activeInstance = null;
  }
  function syncBrushUiAllMounted() {
    pruneMounted();
    for (var i = 0; i < mountedInstances.length; i++) {
      if (mountedInstances[i] && typeof mountedInstances[i]._syncBrushUi === 'function') mountedInstances[i]._syncBrushUi();
    }
  }
  function setActiveInstance(inst) {
    if (activeInstance && activeInstance !== inst && activeInstance.el && activeInstance.el.classList) activeInstance.el.classList.remove('is-active');
    activeInstance = inst || null;
    if (activeInstance && activeInstance.el && activeInstance.el.classList) activeInstance.el.classList.add('is-active');
    if (inst && global.InkSession && typeof InkSession.setActiveSurface === 'function' && inst.surfaceId) {
      InkSession.setActiveSurface(inst.surfaceId, 'hw-pad', typeof inst._getActiveHostEl === 'function' ? inst._getActiveHostEl() : inst.el);
    }
    if (inst && global.TabletMode && typeof global.TabletMode.markSurface === 'function') global.TabletMode.markSurface('handwriting', inst);
  }
  function getActiveDualInstance() {
    if (activeDualDesk && activeDualDesk.instance && typeof activeDualDesk.instance.isDualDeskOpen === 'function' && activeDualDesk.instance.isDualDeskOpen()) {
      return (activeDualDesk.rootEl && activeDualDesk.rootEl.isConnected === false) ? null : activeDualDesk.instance;
    }
    return null;
  }
  function isDualDeskOpen() { return !!getActiveDualInstance(); }
  function getInstanceBySurfaceId(surfaceId) {
    if (!surfaceId) return null;
    pruneMounted();
    var target = String(surfaceId);
    for (var i = 0; i < mountedInstances.length; i++) if (mountedInstances[i] && mountedInstances[i].surfaceId === target) return mountedInstances[i];
    return null;
  }
  function getInstanceForElement(el) {
    if (!el || typeof el.closest !== 'function') return null;
    if (el.closest('.hw-dual-overlay')) return getActiveDualInstance();
    var rootNode = el.closest('.hw-pad-root');
    if (!rootNode) {
      for (var k = 0; k < mountedInstances.length; k++) {
        var item = mountedInstances[k];
        if (item && item.textControl === el && item.el && item.el.isConnected !== false) return item;
      }
    }
    if (rootNode) {
      pruneMounted();
      for (var i = 0; i < mountedInstances.length; i++) if (mountedInstances[i] && mountedInstances[i].el === rootNode) return mountedInstances[i];
    }
    return null;
  }
  function isLivePad(inst) {
    if (!inst || inst.isDisabled()) return false;
    var host = inst._getActiveHostEl ? inst._getActiveHostEl() : inst.el;
    return !!(host && host.isConnected !== false && !(host.closest && host.closest('[hidden]')) &&
      (!host.getClientRects || host.getClientRects().length > 0));
  }
  function getActiveInstance() {
    var dualInst = getActiveDualInstance();
    if (isLivePad(dualInst)) return dualInst;
    if (isLivePad(activeInstance)) return activeInstance;
    pruneMounted();
    var vh = global.innerHeight || 900, best = null, bestDist = Infinity;
    for (var i = 0; i < mountedInstances.length; i++) {
      var inst = mountedInstances[i];
      if (!isLivePad(inst)) continue;
      if (typeof inst.el.getBoundingClientRect === 'function') {
        var r = inst.el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) continue;
        var dist = Math.abs((r.top + r.bottom) / 2 - vh * 0.45);
        if (dist < bestDist) { bestDist = dist; best = inst; }
      } else if (!best) best = inst;
    }
    return best;
  }
  function writeTextToControl(ctrl, text, blanksArr) {
    if (!ctrl) return;
    var clean = String(text == null ? '' : text);
    if (ctrl.classList && ctrl.classList.contains('multi-fill-grid') && typeof ctrl.querySelectorAll === 'function') {
      var inputs = ctrl.querySelectorAll('input.multi-fill-input');
      var parts = Array.isArray(blanksArr) && blanksArr.length ? blanksArr : clean.split(/[；;]/).map(function (s) { return s.trim(); });
      for (var i = 0; i < inputs.length; i++) {
        inputs[i].value = parts[i] != null ? String(parts[i]) : '';
        try { inputs[i].dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {
          if (typeof inputs[i].dispatchEvent === 'function') inputs[i].dispatchEvent({ type: 'input', target: inputs[i] });
        }
      }
      return;
    }
    if ('value' in ctrl) {
      ctrl.value = clean;
      try { ctrl.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {
        if (typeof ctrl.dispatchEvent === 'function') ctrl.dispatchEvent({ type: 'input', target: ctrl });
      }
    }
  }
  function applyCtrlVisibility(ctrl, hide) { if (ctrl && ctrl.classList) ctrl.classList.toggle('hw-linked-ctrl-hidden', !!hide); }
  function parseBlanks(stemText, standardAnswer, subject) {
    return (global.HandwritingPadDual && typeof HandwritingPadDual.parseBlanks === 'function') ? HandwritingPadDual.parseBlanks(stemText, standardAnswer, subject) : null;
  }
  function planLayout(opts) {
    if (global.HandwritingPadDual && typeof HandwritingPadDual.planLayout === 'function') return HandwritingPadDual.planLayout(opts);
    var isOpen = (opts && (opts.questionType || opts.type)) === 'open', hFb = isOpen ? DEFAULT_OPEN_HEIGHT : DEFAULT_FILL_HEIGHT;
    return { mode: isOpen ? 'open' : 'fill', slots: [{ tier: isOpen ? 'XL-std' : 'M', span: 6, height: hFb, maxHeight: isOpen ? MAX_OPEN_HEIGHT : MAX_FILL_HEIGHT, unit: '' }] };
  }

  /* ---------------- 核心组件：HandwritingPad.create(opts) ---------------- */
  function create(opts) {
    opts = opts || {};
    var draftKey = String(opts.draftKey || ('hw_draft_' + Date.now().toString(36)));
    var surfaceId = 'hw-pad:' + draftKey + '#' + (++surfaceSeq);
    var subject = String(opts.subject || '');
    var isOpenType = (opts.questionType || opts.type) === 'open';
    var layoutPlan = planLayout(opts);
    var multiBlanks = (layoutPlan.mode === 'multi-fill' && layoutPlan.slots.length >= 2) ? layoutPlan.slots : null;
    var slotCount = multiBlanks ? multiBlanks.length : 1;
    var maxSlotHeight = isOpenType ? MAX_OPEN_HEIGHT : (multiBlanks ? MAX_MULTI_BLANK_HEIGHT : MAX_FILL_HEIGHT);
    var baseSlotHeight = layoutPlan.slots[0] ? layoutPlan.slots[0].height : (isOpenType ? DEFAULT_OPEN_HEIGHT : DEFAULT_FILL_HEIGHT);
    if (!multiBlanks && isFinite(Number(opts.initialHeight)) && Number(opts.initialHeight) >= 80) {
      baseSlotHeight = Math.min(maxSlotHeight, Math.max(80, Math.round(Number(opts.initialHeight))));
      if (layoutPlan.slots[0]) layoutPlan.slots[0].height = baseSlotHeight;
    }
    var textControl = opts.textControl || null, mathPreviewNode = opts.mathPreviewNode || null, disabled = !!opts.disabled;
    var forceInitialMode = (opts.initialMode === 'handwrite' || opts.initialMode === 'type') ? opts.initialMode : null;
    var hasExistingText = !!(textControl && String(textControl.value || '').trim());
    var currentMode = forceInitialMode || (opts.initialRecordId ? 'handwrite' : (hasExistingText && !opts.preferHandwriteEvenWithText ? 'type' : getGlobalMode()));
    var ocrBusy = false, saveTimer = null, draftRev = 0, cleanedUp = false;

    var slots = [];
    for (var si = 0; si < slotCount; si++) {
      var pSlot = layoutPlan.slots[si] || { tier: 'M', span: 6, height: baseSlotHeight, maxHeight: maxSlotHeight, unit: '' };
      var st = makeSlotState(si, multiBlanks ? ('第 ' + (si + 1) + ' 空') : (isOpenType ? '手写答题纸' : '手写答案'), pSlot.unit || '', pSlot.height);
      st.baseHeight = pSlot.height; st.maxHeight = pSlot.maxHeight || maxSlotHeight;
      st.tier = pSlot.tier || (isOpenType ? 'XL-std' : 'M'); st.span = pSlot.span || 6;
      slots.push(st);
    }
    var lastEditedSlot = 0, dualDeskOpen = false, dualOverlayEl = null, dualBarRefs = null, dualOverlayCleanup = null;

    function isSlotInteracting(sl) { return !!(sl && ((sl.pointerCtrl && sl.pointerCtrl.isActive && sl.pointerCtrl.isActive()) || sl.activePointerId !== null)); }
    function isAnySlotInteracting() { for (var i = 0; i < slots.length; i++) if (isSlotInteracting(slots[i])) return true; return false; }
    function totalStrokeCount() { var c = 0; for (var i = 0; i < slots.length; i++) c += slots[i].strokes.length; return c; }
    function hasInk() { return totalStrokeCount() > 0; }
    /* 以一次操作为单位存历史。普通笔画只保存本空，清空一次保存所有受影响的空。 */
    var undoHistory = [], redoHistory = [];
    function canUndo() { return undoHistory.length > 0; }
    function canRedo() { return redoHistory.length > 0; }
    function rememberChange(sl, before) {
      var entry = sl ? [{ slot: sl, strokes: before || sl.strokes.slice() }] :
        slots.map(function (item) {
          return { slot: item, strokes: item.strokes.slice() };
        });
      if (!entry.length) return;
      undoHistory.push(entry);
      if (undoHistory.length > MAX_HISTORY) undoHistory.shift();
      redoHistory.length = 0;
    }
    function finishInput() {
      for (var i = 0; i < slots.length; i++) {
        var ctrl = slots[i].pointerCtrl;
        if (ctrl && ctrl.isActive()) ctrl.forceEnd('finish');
      }
    }

    function strokeMaxY(st) {
      if (!st) return -Infinity;
      var maxY = -Infinity;
      if ((st.tool || 'pen') === 'pen' && Array.isArray(st.points)) {
        for (var i = 0; i < st.points.length; i++) { var py = st.points[i] && Number(st.points[i][1]); if (isFinite(py) && py > maxY) maxY = py; }
      } else if (st.tool === 'line' || st.tool === 'arrow') {
        if (isFinite(Number(st.y1)) && Number(st.y1) > maxY) maxY = Number(st.y1);
        if (isFinite(Number(st.y2)) && Number(st.y2) > maxY) maxY = Number(st.y2);
      }
      return maxY;
    }
    function syncSlotCssDimensions(slot, wCss, hCss) {
      if (!slot) return;
      var els = [slot.stageEl, slot.canvas, slot.staticCanvas];
      for (var i = 0; i < els.length; i++) {
        if (!els[i] || !els[i].style) continue;
        if (wCss && els[i].style.width !== wCss) els[i].style.width = wCss;
        if (hCss && els[i].style.height !== hCss) els[i].style.height = hCss;
      }
    }
    function maybeAutoExtendSlot(slot, stroke) {
      if (!slot || !stroke) return false;
      var capH = (isOpenType && !multiBlanks) ? ((dualDeskOpen || slots.length > 1) ? MAX_DUAL_COL_HEIGHT : MAX_OPEN_HEIGHT) : (slot.maxHeight || (multiBlanks ? MAX_MULTI_BLANK_HEIGHT : MAX_FILL_HEIGHT));
      var thresh = (isOpenType && !multiBlanks) ? AUTO_EXTEND_THRESHOLD : (multiBlanks ? AUTO_EXTEND_MULTI_THRESHOLD : AUTO_EXTEND_FILL_THRESHOLD);
      var step = (isOpenType && !multiBlanks) ? AUTO_EXTEND_STEP : (multiBlanks ? AUTO_EXTEND_MULTI_STEP : AUTO_EXTEND_FILL_STEP);
      if (slot.height >= capH || strokeMaxY(stroke) <= slot.height - thresh) return false;
      slot.height = Math.min(capH, slot.height + step);
      syncSlotCssDimensions(slot, '', slot.height + 'px');
      return true;
    }
    function getTextValue() { return textControl && textControl.value != null ? String(textControl.value) : ''; }
    function hasContent() { return currentMode === 'handwrite' ? hasInk() : !!getTextValue().trim(); }

    function scheduleDraftPersist() {
      draftRev += 1;
      if (saveTimer) global.clearTimeout(saveTimer);
      var runPersist = function () {
        saveTimer = null;
        if (rootEl && rootEl.isConnected === false) return;
        if (isAnySlotInteracting()) { saveTimer = global.setTimeout(runPersist, 650); return; }
        persistDraftNow();
      };
      saveTimer = global.setTimeout(runPersist, 800);
    }
    function flushPendingDraft(commitActive) {
      var committedAny = false;
      if (commitActive) {
        for (var i = 0; i < slots.length; i++) {
          var sl = slots[i];
          if (!sl) continue;
          if (sl.pointerCtrl && sl.pointerCtrl.isActive && sl.pointerCtrl.isActive()) {
            sl.pointerCtrl.forceEnd('flush'); committedAny = true; continue;
          }
          if (sl.activeStroke) {
            rememberChange(sl);
            sl.strokes.push(sl.activeStroke); sl.activeStroke = null; sl.staticDirty = true; committedAny = true;
          }
          if ((sl.pointerMode === 'erase' || sl.tempEraser) && sl.eraseChanged) {
            rememberChange(sl, sl.eraseSnapshot); committedAny = true;
          }
          sl.activePointerId = null; sl.pointerMode = ''; sl.rectCache = null; sl.tempEraser = false; sl.eraseSnapshot = null; sl.eraseChanged = false;
        }
      }
      if (!saveTimer && !committedAny) return false;
      if (saveTimer) { global.clearTimeout(saveTimer); saveTimer = null; }
      persistDraftNow();
      return true;
    }
    function buildRecordPayload(recId, includeImage) {
      return {
        id: recId, draftKey: draftKey, subject: subject,
        mode: multiBlanks ? 'multi-fill' : (isOpenType ? 'open' : 'fill'),
        blanks: slots.map(function (s) { return { label: s.label, unit: s.unit, height: s.height, strokes: cloneJson(s.strokes) }; }),
        imageDataUrl: includeImage ? exportImageDataUrl() : '',
        updatedAt: new Date().toISOString()
      };
    }
    function persistDraftNow() {
      if (!draftKey) return Promise.resolve(true);
      return hasInk() ? saveRecord(buildRecordPayload('draft:' + draftKey, false)) : deleteRecord('draft:' + draftKey);
    }

    /* ---------------- 稳定 DPR 预算 + 双层零全量 Blit 渲染 ---------------- */
    function computeStableSlotDpr(slot, widthPx) {
      var rawDpr = Math.max(1, Math.min(2, Number(global.devicePixelRatio) || 1));
      if (slot.lockedDpr > 0 && slot._baseRawDpr === rawDpr) return slot.lockedDpr;
      var capH = Math.max(slot.height || 160, slot.maxHeight || (isOpenType ? MAX_OPEN_HEIGHT : MAX_FILL_HEIGHT));
      var estW = Math.max(isOpenType ? 800 : 640, widthPx || 640);
      var budgetDpr = Math.sqrt(MAX_SAFE_CANVAS_PIXELS / Math.max(1, estW * capH));
      slot.lockedDpr = Math.min(rawDpr, Math.max(1, Math.floor(budgetDpr * 4) / 4));
      slot._baseRawDpr = rawDpr;
      return slot.lockedDpr;
    }
    function computeSlotContentBounds(slot) {
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (var i = 0; i < slot.strokes.length; i++) {
        var st = slot.strokes[i];
        if (!st) continue;
        if ((st.tool || 'pen') === 'pen' && Array.isArray(st.points)) {
          for (var j = 0; j < st.points.length; j++) {
            var px = st.points[j][0], py = st.points[j][1];
            if (px < minX) minX = px; if (px > maxX) maxX = px;
            if (py < minY) minY = py; if (py > maxY) maxY = py;
          }
        } else if (st.x1 != null) {
          minX = Math.min(minX, st.x1, st.x2); maxX = Math.max(maxX, st.x1, st.x2);
          minY = Math.min(minY, st.y1, st.y2); maxY = Math.max(maxY, st.y1, st.y2);
        }
      }
      return isFinite(minX) ? { minX: minX, minY: minY, maxX: maxX, maxY: maxY } : null;
    }
    function drawSlotBackground(slot, hidePlaceholder) {
      return function (ctx, w, hVal) {
        drawPaperLines(ctx, w, hVal, isOpenType, false, 0);
        var showPh = !hidePlaceholder && slot.strokes.length === 0 && !slot.activeStroke;
        slot.hasPlaceholder = showPh;
        if (showPh && typeof ctx.fillText === 'function') {
          ctx.save();
          ctx.font = '500 13px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = isDarkTheme() ? 'rgba(122, 184, 163, 0.22)' : 'rgba(28, 72, 62, 0.22)';
          ctx.fillText(multiBlanks ? ('手写' + slot.label) : '提笔作答', w / 2, hVal / 2);
          ctx.restore();
        }
      };
    }
    function measureSlotLayout(slot) {
      var rect = slot.wrap && slot.wrap.getBoundingClientRect ? slot.wrap.getBoundingClientRect() : null;
      var innerWidth = slot.wrap && slot.wrap.clientWidth;
      var containerW = innerWidth >= 120 ? innerWidth : (rect && rect.width >= 120 ? Math.round(rect.width) : 640), w = containerW;
      if (slot.strokes && slot.strokes.length) {
        var contentB = computeSlotContentBounds(slot);
        if (contentB && isFinite(contentB.maxX) && contentB.maxX + 24 > w) w = Math.ceil(contentB.maxX + 24);
      }
      var hVal = slot.height, dpr = computeStableSlotDpr(slot, w);
      return { w: w, hVal: hVal, dpr: dpr, wCss: w > containerW ? (w + 'px') : '100%', hCss: hVal + 'px' };
    }
    function redrawSlotStatic(slot, hidePlaceholder) {
      if (!slot) return;
      var bgFn = drawSlotBackground(slot, !!hidePlaceholder);
      if (slot.renderer) {
        slot.renderer.redrawStatic(slot.strokes, bgFn);
        slot.staticDirty = false; slot.lastThemeTag = getThemeTag();
        return;
      }
      var cv = slot.staticCanvas || slot.canvas, ctx = cv && cv.getContext ? cv.getContext('2d') : null;
      if (!ctx) return;
      ctx.save(); ctx.setTransform(slot.dpr, 0, 0, slot.dpr, 0, 0);
      bgFn(ctx, slot.width, slot.height);
      for (var i = 0; i < slot.strokes.length; i++) drawStrokeCompat(ctx, slot.strokes[i], false);
      ctx.restore();
      slot.staticDirty = false; slot.lastThemeTag = getThemeTag();
    }
    function appendSingleStrokeToStatic(slot, stroke) {
      if (!slot || !stroke) return;
      if (slot.staticDirty) { redrawSlotStatic(slot, true); return; }
      var cv = slot.staticCanvas || slot.canvas, sctx = cv && cv.getContext ? cv.getContext('2d') : null;
      if (!sctx) { slot.staticDirty = true; return; }
      sctx.save(); sctx.setTransform(slot.dpr, 0, 0, slot.dpr, 0, 0); drawStrokeCompat(sctx, stroke, false); sctx.restore();
    }
    function growSlotStaticSmoothly(slot, prevH, newStroke) {
      if (!slot || !slot.canvas) return;
      var m = measureSlotLayout(slot);
      syncSlotCssDimensions(slot, m.wCss, m.hCss);
      var targetW = Math.round(m.w * m.dpr), targetH = Math.round(m.hVal * m.dpr), themeTag = getThemeTag();
      var scv = slot.staticCanvas, sctx = scv && scv.getContext ? scv.getContext('2d') : null, d = doc();
      var canPreserve = !slot.staticDirty && !slot.hasPlaceholder && scv && sctx && typeof sctx.drawImage === 'function' &&
        d && typeof d.createElement === 'function' && slot.width === m.w && slot.dpr === m.dpr &&
        slot.lastThemeTag === themeTag && scv.width === targetW && scv.height > 0 && scv.height < targetH;
      if (canPreserve) {
        var tmp = d.createElement('canvas'); tmp.width = scv.width; tmp.height = scv.height;
        var tctx = tmp.getContext ? tmp.getContext('2d') : null;
        if (tctx) {
          try {
            tctx.drawImage(scv, 0, 0);
            slot.width = m.w; slot.dpr = m.dpr;
            if (slot.renderer) slot.renderer.resize(m.w, m.hVal, m.dpr);
            else { scv.width = targetW; scv.height = targetH; if (slot.canvas !== scv) { slot.canvas.width = targetW; slot.canvas.height = targetH; } }
            sctx.save(); sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.drawImage(tmp, 0, 0);
            sctx.setTransform(m.dpr, 0, 0, m.dpr, 0, 0);
            drawPaperLines(sctx, m.w, m.hVal, isOpenType, false, prevH);
            if (newStroke) drawStrokeCompat(sctx, newStroke, false);
            sctx.restore();
            slot.hasPlaceholder = false; slot.staticDirty = false;
            return;
          } finally { tmp.width = 0; tmp.height = 0; }
        }
      }
      slot.staticDirty = true;
      redrawSlot(slot, false);
    }
    function redrawSlot(slot, skipResize) {
      if (!slot || !slot.canvas) return;
      if (slot.redrawRaf != null && typeof global.cancelAnimationFrame === 'function') { global.cancelAnimationFrame(slot.redrawRaf); slot.redrawRaf = null; }
      var m = measureSlotLayout(slot), themeTag = getThemeTag();
      var targetW = Math.round(m.w * m.dpr), targetH = Math.round(m.hVal * m.dpr), scv = slot.staticCanvas || slot.canvas;
      var dimChanged = !skipResize || !scv.width || !scv.height || scv.width !== targetW || scv.height !== targetH || slot.width !== m.w || slot.dpr !== m.dpr;
      syncSlotCssDimensions(slot, m.wCss, m.hCss);
      if (dimChanged) {
        slot.width = m.w; slot.dpr = m.dpr;
        if (slot.renderer) slot.renderer.resize(m.w, m.hVal, m.dpr);
        else {
          if (slot.staticCanvas) { slot.staticCanvas.width = targetW; slot.staticCanvas.height = targetH; }
          if (slot.canvas) { slot.canvas.width = targetW; slot.canvas.height = targetH; }
        }
        slot.staticDirty = true;
      }
      if (slot.staticDirty || slot.lastThemeTag !== themeTag) redrawSlotStatic(slot, false);
      if (slot.renderer && !slot.activeStroke) slot.renderer.clearLive(true);
      slot._sizedOnce = true;
    }
    function redrawAll() { for (var i = 0; i < slots.length; i++) redrawSlot(slots[i], false); updateToolbarState(); }

    function resolvedEraserRadius(r) {
      if (global.InkSession && typeof InkSession.resolveEraserRadius === 'function') return InkSession.resolveEraserRadius(r);
      var n = Number(r);
      if (!isFinite(n) || n <= 0) n = Number(getSharedBrush().eraserRadius) || 14;
      return Math.max(6, Math.min(44, Math.round(n)));
    }
    function currentViewportSeq() {
      return (global.InkSession && typeof InkSession.getViewportSeq === 'function') ? InkSession.getViewportSeq() : 0;
    }
    function eraseSlotSegment(slot, x1, y1, x2, y2, radius) {
      if (!slot.strokes.length) return false;
      var er = resolvedEraserRadius(radius), kept = null;
      for (var i = 0; i < slot.strokes.length; i++) {
        var stroke = slot.strokes[i];
        if (strokeHitsSegment(stroke, x1, y1, x2, y2, er)) {
          if (!kept) kept = slot.strokes.slice(0, i);
          if (global.InkEngine && InkEngine.mergeDirtyRects) {
            slot.eraseRegion = InkEngine.mergeDirtyRects(slot.eraseRegion, InkEngine.getCachedStrokeBBox(stroke));
          }
        } else if (kept) kept.push(stroke);
      }
      if (!kept) return false;
      slot.strokes = kept; slot.eraseChanged = true; return true;
    }
    function redrawErased(slot) {
      var region = slot.eraseRegion; slot.eraseRegion = null;
      if (!slot.strokes.length || slot.staticDirty || !slot.renderer || !slot.renderer.redrawRegion ||
          !slot.renderer.redrawRegion(slot.strokes, region, drawSlotBackground(slot, true))) redrawSlotStatic(slot, false);
    }
    function showHwEraserRing(cx, cy, pressed, rad, owner) {
      if (global.InkSession && typeof InkSession.showEraserRing === 'function') {
        InkSession.showEraserRing(cx, cy, pressed, resolvedEraserRadius(rad), owner !== undefined ? owner : surfaceId);
      }
    }
    function hideHwEraserRing(owner) {
      if (global.InkSession && typeof InkSession.hideEraserRing === 'function') InkSession.hideEraserRing(owner);
    }
    function hideAllSlotRings() {
      for (var i = 0; i < slots.length; i++) if (slots[i] && slots[i].canvas) hideHwEraserRing(slots[i].canvas);
    }
    var SCROLL_ANCESTOR_SEL = '.hw-dual-col-scroll,.hw-pad-body,.chinese-dual-right-body,.chinese-dual-left-body,.cwb-pane-scroll,.cwb-read-scroll,.cwb-rail-scroll,.cwb-sheet-subpage,.cwb-sheet-columns,.question-work,.modal-body,[data-ink-scrollable]';
    function normBox(r) {
      if (!r) return null;
      var l = Number(r.left) || 0, t = Number(r.top) || 0;
      var ri = r.right !== undefined ? Number(r.right) : (l + (Number(r.width) || 0));
      var bo = r.bottom !== undefined ? Number(r.bottom) : (t + (Number(r.height) || 0));
      return (ri > l && bo > t) ? { left: l, top: t, right: ri, bottom: bo, width: ri - l, height: bo - t } : null;
    }
    function intersectBox(a, b) {
      if (!a || !b) return null;
      var l = Math.max(a.left, b.left), t = Math.max(a.top, b.top), ri = Math.min(a.right, b.right), bo = Math.min(a.bottom, b.bottom);
      return (ri > l && bo > t) ? { left: l, top: t, right: ri, bottom: bo, width: ri - l, height: bo - t } : null;
    }
    function computeSlotViewportClip(slot) {
      if (!slot || !slot.canvas || slot.canvas.isConnected === false || typeof slot.canvas.getBoundingClientRect !== 'function') return null;
      if (slot.wrap && slot.wrap.closest && slot.wrap.closest('[hidden]')) return null;
      var cr = normBox(slot.canvas.getBoundingClientRect());
      if (!cr) return null;
      var vis = { left: cr.left, top: cr.top, right: cr.right, bottom: cr.bottom, width: cr.width, height: cr.height };
      var d = doc(), vw = (d && d.documentElement && d.documentElement.clientWidth) || global.innerWidth || 1280;
      var vh = (d && d.documentElement && d.documentElement.clientHeight) || global.innerHeight || 800;
      if (slot.wrap && typeof slot.wrap.getBoundingClientRect === 'function') {
        var wr = normBox(slot.wrap.getBoundingClientRect());
        if (wr) vis = intersectBox(vis, wr);
      }
      var stopNode = d && d.body;
      for (var anc = slot.wrap && slot.wrap.parentElement; vis && anc && anc.nodeType === 1 && anc !== stopNode; anc = anc.parentElement) {
        if (typeof anc.matches === 'function') {
          var isSc = false;
          try { isSc = anc.matches(SCROLL_ANCESTOR_SEL); } catch (e) {}
          if (isSc && typeof anc.getBoundingClientRect === 'function') {
            var sr = normBox(anc.getBoundingClientRect());
            if (sr) vis = intersectBox(vis, sr);
          }
        }
      }
      if (vis) vis = intersectBox(vis, { left: 0, top: 0, right: vw, bottom: vh });
      if (!vis) return null;
      if (d && !dualDeskOpen) {
        var sp = d.getElementById && d.getElementById('scratchpadPanel');
        if (sp && !sp.hidden && global.Scratchpad && Scratchpad.isOpen && Scratchpad.isOpen() &&
            !(sp.contains && sp.contains(slot.canvas)) && typeof sp.getBoundingClientRect === 'function') {
          var pr = normBox(sp.getBoundingClientRect());
          if (pr) {
            if (sp.classList && sp.classList.contains('is-dock-bottom')) vis.bottom = Math.min(vis.bottom, pr.top);
            else vis.right = Math.min(vis.right, pr.left);
          }
        }
        if (global.StudyAssist && StudyAssist.isOpen && StudyAssist.isOpen()) {
          var sa = (d.getElementById && d.getElementById('studyAssistPanel')) || (d.querySelector && d.querySelector('.study-assist-panel'));
          if (sa && !sa.hidden && !(sa.contains && sa.contains(slot.canvas)) && typeof sa.getBoundingClientRect === 'function') {
            var sar = normBox(sa.getBoundingClientRect());
            if (sar) vis.right = Math.min(vis.right, sar.left);
          }
        }
      }
      if (vis.right <= vis.left || vis.bottom <= vis.top) return null;
      vis.width = vis.right - vis.left; vis.height = vis.bottom - vis.top;
      return {
        canvasRect: cr, vis: vis,
        clippedLeft: vis.left > cr.left + 1, clippedTop: vis.top > cr.top + 1,
        clippedRight: vis.right < cr.right - 1, clippedBottom: vis.bottom < cr.bottom - 1
      };
    }
    function clipViewportSegForSlot(clipInfo, x1, y1, x2, y2, rad) {
      if (!clipInfo) return null;
      var v = clipInfo.vis, p = Math.max(0, Number(rad) || 0);
      var box = {
        left: clipInfo.clippedLeft ? v.left : (v.left - p),
        top: clipInfo.clippedTop ? v.top : (v.top - p),
        right: clipInfo.clippedRight ? v.right : (v.right + p),
        bottom: clipInfo.clippedBottom ? v.bottom : (v.bottom + p)
      };
      if (global.InkEngine && typeof InkEngine.clipSegmentToRect === 'function') {
        return InkEngine.clipSegmentToRect(x1, y1, x2, y2, box);
      }
      if (Math.max(x1, x2) < box.left || Math.min(x1, x2) > box.right || Math.max(y1, y2) < box.top || Math.min(y1, y2) > box.bottom) return null;
      return { x1: x1, y1: y1, x2: x2, y2: y2 };
    }
    function eraseViewportSegOnSlot(slot, clipInfo, x1, y1, x2, y2, radius) {
      if (!slot || !slot.strokes.length || !clipInfo) return false;
      var er = resolvedEraserRadius(radius);
      var seg = clipViewportSegForSlot(clipInfo, x1, y1, x2, y2, er);
      if (!seg) return false;
      var cr = clipInfo.canvasRect;
      return eraseSlotSegment(slot, seg.x1 - cr.left, seg.y1 - cr.top, seg.x2 - cr.left, seg.y2 - cr.top, er);
    }
    var extCrossErase = null;
    function beginSlotsCrossErase(excludeSlot) {
      var entries = [], vSeq = currentViewportSeq();
      for (var i = 0; i < slots.length; i++) {
        var sl = slots[i];
        if (!sl || sl === excludeSlot || !sl.strokes.length) continue;
        entries.push({ slot: sl, clip: computeSlotViewportClip(sl), snapshot: null, changed: false });
      }
      return entries.length ? { entries: entries, changed: false, viewportSeq: vSeq } : null;
    }
    function stepSlotsCrossErase(state, x, y, prevX, prevY, radius) {
      if (!state || !state.entries || !state.entries.length) return false;
      var vSeq = currentViewportSeq();
      if (state.viewportSeq !== vSeq) {
        state.viewportSeq = vSeq;
        for (var r = 0; r < state.entries.length; r++) state.entries[r].clip = computeSlotViewportClip(state.entries[r].slot);
      }
      var any = false;
      for (var i = 0; i < state.entries.length; i++) {
        var item = state.entries[i], sl = item.slot;
        if (!sl.strokes.length || !item.clip) continue;
        var preSnap = item.snapshot ? null : sl.strokes.slice();
        if (eraseViewportSegOnSlot(sl, item.clip, prevX, prevY, x, y, radius)) {
          if (!item.snapshot) item.snapshot = preSnap;
          item.changed = true; state.changed = true; any = true;
          lastEditedSlot = sl.index;
          redrawErased(sl);
        }
      }
      return any;
    }
    function endSlotsCrossErase(state) {
      if (!state || !state.entries) return false;
      var any = false;
      for (var i = 0; i < state.entries.length; i++) {
        var item = state.entries[i];
        if (item.changed && item.snapshot) { rememberChange(item.slot, item.snapshot); any = true; }
      }
      if (any) { syncInlineCol2Visibility(); scheduleDraftPersist(); updateToolbarState(); }
      return any;
    }
    function canAcceptCrossErase(opts) {
      if (currentMode !== 'handwrite' || disabled || ocrBusy || !hasInk() || !isLivePad(instance)) return false;
      if (isDualDeskOpen() && !dualDeskOpen) return false;
      if (opts && opts.sourceZone === 'whiteboard' && !opts.force) {
        if (getEffectiveHwTool(opts.pointerType) !== 'eraser') return false;
      }
      return true;
    }
    function beginCrossErase(opts) {
      if (!canAcceptCrossErase(opts)) return false;
      extCrossErase = beginSlotsCrossErase(null);
      return !!extCrossErase;
    }
    function eraseAtViewportPoint(x, y, prevX, prevY, radius) {
      if (!extCrossErase) return false;
      var nx = Number(x), ny = Number(y);
      if (!isFinite(nx) || !isFinite(ny)) return false;
      var px = isFinite(Number(prevX)) ? Number(prevX) : nx, py = isFinite(Number(prevY)) ? Number(prevY) : ny;
      if (stepSlotsCrossErase(extCrossErase, nx, ny, px, py, radius)) {
        setActiveInstance(instance);
        return true;
      }
      return false;
    }
    function endCrossErase() {
      if (!extCrossErase) return false;
      var st = extCrossErase; extCrossErase = null;
      return endSlotsCrossErase(st);
    }
    function formatPenPoint(pt, isPen) { return isPen ? [round1(pt.x), round1(pt.y), round4(pt.p)] : [round1(pt.x), round1(pt.y)]; }
    function commitSlotStroke(slot, committed) {
      if (!slot || !committed) return;
      rememberChange(slot);
      var prevH = slot.height;
      slot.strokes.push(committed);
      if (maybeAutoExtendSlot(slot, committed)) growSlotStaticSmoothly(slot, prevH, committed);
      else {
        var cb = global.InkEngine && InkEngine.getCachedStrokeBBox ? InkEngine.getCachedStrokeBBox(committed) : computeSlotContentBounds(slot);
        if (cb && isFinite(cb.maxX) && cb.maxX + 24 > slot.width) { slot.staticDirty = true; redrawSlot(slot, false); }
        else appendSingleStrokeToStatic(slot, committed);
      }
      scheduleDraftPersist();
      updateToolbarState();
    }

    function bindSlotEvents(slot) {
      var cv = slot.canvas;
      cv.addEventListener('contextmenu', function (e) { if (e && e.preventDefault) e.preventDefault(); });
      cv.addEventListener('pointermove', function (e) {
        if (!e || disabled || ocrBusy || isSlotInteracting(slot) || e.buttons) return;
        if (getEffectiveHwTool(e.pointerType) === 'eraser' && e.clientX != null && e.clientY != null) {
          showHwEraserRing(e.clientX, e.clientY, false, getSharedBrush().eraserRadius, cv);
        }
      });
      cv.addEventListener('pointerleave', function () {
        if (!isSlotInteracting(slot)) hideHwEraserRing(cv);
      });
      if (global.InkEngine && typeof InkEngine.createPointerController === 'function' && slot.renderer) {
        slot.pointerCtrl = InkEngine.createPointerController(cv, {
          minDistPx: 1.0, capture: true, preventDefault: true, getTool: getEffectiveHwTool, classroom: true,
          resolveMode: function (e, hwFlags) {
            if (disabled || ocrBusy) return null;
            var isTempEr = !!(hwFlags.isTailEraser || hwFlags.isTempBarrel);
            if (!hwFlags.resume && !isTempEr && e.button != null && e.button !== 0) return null;
            var effTool = getEffectiveHwTool(e.pointerType), br = getSharedBrush(), isEr = isTempEr || effTool === 'eraser';
            if (!isTempEr && effTool === 'scroll') return null;
            return {
              mode: isEr ? 'erase' : 'draw', tool: isEr ? 'eraser' : effTool, color: br.color || 'ink',
              size: Math.max(1.2, Math.min(12, Number(br.sizeWidth) || 2.6)),
              eraserRadius: Number(br.eraserRadius) || 14,
              isTempBarrel: !!hwFlags.isTempBarrel, isTailEraser: !!hwFlags.isTailEraser
            };
          },
          onStart: function (pt, session, e) {
            if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
            var focused = doc() && doc().activeElement;
            if (focused && focused.blur && global.InkSession && InkSession.isEditableElement(focused)) focused.blur();
            setActiveInstance(instance);
            lastEditedSlot = slot.index;
            if (!slot._sizedOnce || !slot.canvas.width || !slot.canvas.height || !slot.staticCanvas.width) redrawSlot(slot, false);
            if (session.mode === 'erase') {
              slot.eraseSnapshot = slot.strokes.slice(); slot.eraseChanged = false; slot.lastErasePt = pt;
              slot.lastEraseClient = { x: pt.clientX, y: pt.clientY };
              slot.eraseClip = computeSlotViewportClip(slot);
              slot.eraseClipSeq = currentViewportSeq();
              slot.siblingErase = slots.length > 1 ? beginSlotsCrossErase(slot) : null;
              slot.crossToken = (global.InkSession && typeof InkSession.beginCrossErase === 'function')
                ? InkSession.beginCrossErase(surfaceId, { force: !!(session.isTailEraser || session.isTempBarrel), sourceZone: 'hw-pad', pointerType: session.pointerType })
                : null;
              if (eraseSlotSegment(slot, pt.x, pt.y, pt.x, pt.y, session.eraserRadius)) redrawErased(slot);
              if (slot.crossToken && InkSession.stepCrossErase) InkSession.stepCrossErase(slot.crossToken, pt.clientX, pt.clientY, pt.clientX, pt.clientY, session.eraserRadius, { onlyOverlay: true });
              showHwEraserRing(pt.clientX, pt.clientY, true, session.eraserRadius, cv);
              return;
            }
            if (slot.hasPlaceholder) redrawSlotStatic(slot, true);
            slot.activeStroke = session.tool === 'pen'
              ? { tool: 'pen', color: session.color || 'ink', width: session.size, points: [formatPenPoint(pt, session.pointerType === 'pen')] }
              : { tool: session.tool, color: session.color || 'ink', width: session.size, x1: round1(pt.x), y1: round1(pt.y), x2: round1(pt.x), y2: round1(pt.y) };
            slot.renderer.beginStroke(slot.activeStroke);
          },
          onFlush: function (points, session) {
            if (!points || !points.length) return;
            if (session.mode === 'erase') {
              var vSeq = currentViewportSeq();
              if (slot.eraseClipSeq !== vSeq) {
                slot.eraseClip = computeSlotViewportClip(slot);
                slot.eraseClipSeq = vSeq;
              }
              var anyHit = false, ownRect = slot.eraseClip ? slot.eraseClip.vis : null, rad = resolvedEraserRadius(session.eraserRadius);
              for (var i = 0; i < points.length; i++) {
                var cur = points[i], prevEr = slot.lastErasePt || cur;
                var prevC = slot.lastEraseClient || { x: cur.clientX, y: cur.clientY };
                var hitLocal = slot.eraseClip
                  ? eraseViewportSegOnSlot(slot, slot.eraseClip, prevC.x, prevC.y, cur.clientX, cur.clientY, rad)
                  : eraseSlotSegment(slot, prevEr.x, prevEr.y, cur.x, cur.y, rad);
                if (hitLocal) anyHit = true;
                var outOwn = !ownRect || cur.clientX < ownRect.left + rad || cur.clientX > ownRect.right - rad || cur.clientY < ownRect.top + rad || cur.clientY > ownRect.bottom - rad ||
                  prevC.x < ownRect.left + rad || prevC.x > ownRect.right - rad || prevC.y < ownRect.top + rad || prevC.y > ownRect.bottom - rad;
                if (outOwn && slot.siblingErase) stepSlotsCrossErase(slot.siblingErase, cur.clientX, cur.clientY, prevC.x, prevC.y, rad);
                if (slot.crossToken && global.InkSession && InkSession.stepCrossErase) {
                  InkSession.stepCrossErase(slot.crossToken, cur.clientX, cur.clientY, prevC.x, prevC.y, rad, outOwn ? null : { onlyOverlay: true });
                }
                slot.lastErasePt = cur;
                slot.lastEraseClient = { x: cur.clientX, y: cur.clientY };
              }
              if (anyHit) redrawErased(slot);
              if (slot.lastEraseClient) showHwEraserRing(slot.lastEraseClient.x, slot.lastEraseClient.y, true, rad, cv);
              return;
            }
            if (!slot.activeStroke) return;
            if (session.tool === 'pen') {
              var isPen = session.pointerType === 'pen', batch = [];
              for (var j = 0; j < points.length; j++) batch.push(formatPenPoint(points[j], isPen));
              slot.renderer.appendPoints(batch);
            } else {
              var lp = points[points.length - 1];
              slot.renderer.updateShapeEnd(round1(lp.x), round1(lp.y));
            }
          },
          onEnd: function (session, reason) {
            if (session.mode === 'erase') {
              var lastC = slot.lastEraseClient;
              var sib = slot.siblingErase, cTok = slot.crossToken;
              slot.siblingErase = null; slot.crossToken = null; slot.eraseClip = null; slot.eraseClipSeq = 0; slot.lastEraseClient = null;
              if (slot.eraseChanged && slot.eraseSnapshot) {
                rememberChange(slot, slot.eraseSnapshot);
                scheduleDraftPersist(); updateToolbarState();
              }
              slot.eraseSnapshot = null; slot.eraseChanged = false; slot.lastErasePt = null;
              if (sib) endSlotsCrossErase(sib);
              if (cTok && global.InkSession && InkSession.endCrossErase) InkSession.endCrossErase(cTok);
              var hideAfter = (reason && reason !== 'up') ||
                session.isTempBarrel || session.isTailEraser || getEffectiveHwTool(session.pointerType) !== 'eraser';
              if (hideAfter || !lastC) hideHwEraserRing();
              else if (global.InkSession && typeof InkSession.syncEraserHover === 'function') InkSession.syncEraserHover(lastC.x, lastC.y, session.eraserRadius, cv);
              else showHwEraserRing(lastC.x, lastC.y, false, session.eraserRadius, cv);
              return;
            }
            var res = slot.renderer.commitStroke({ skipStatic: true });
            var committed = (res && res.stroke) || slot.activeStroke;
            slot.activeStroke = null;
            commitSlotStroke(slot, committed);
          }
        });
        return;
      }
      /* 仅当 InkEngine 未加载时的轻量同步降级 */
      function fbPt(e) { var r = slot.rectCache || (cv.getBoundingClientRect ? cv.getBoundingClientRect() : { left: 0, top: 0 }); return { x: round1((e.clientX || 0) - r.left), y: round1((e.clientY || 0) - r.top) }; }
      function fbEnd(e) {
        if (slot.activePointerId === null || (e && e.pointerId != null && slot.activePointerId !== e.pointerId)) return;
        var wasEr = slot.pointerMode === 'erase';
        slot.activePointerId = null; slot.pointerMode = ''; slot.rectCache = null; slot.lastErasePt = null; slot.tempEraser = false;
        if (wasEr) {
          if (slot.eraseChanged && slot.eraseSnapshot) { rememberChange(slot, slot.eraseSnapshot); scheduleDraftPersist(); }
          slot.eraseSnapshot = null; slot.eraseChanged = false; redrawSlotStatic(slot, false); updateToolbarState(); return;
        }
        var st = slot.activeStroke; slot.activeStroke = null; commitSlotStroke(slot, st);
      }
      cv.addEventListener('pointerdown', function (e) {
        if (disabled || ocrBusy || !e || e.isPrimary === false) return;
        var tempEr = e.button === 2 || ((e.buttons || 0) & 2) !== 0 || (e.pointerType === 'pen' && (e.button === 5 || ((e.buttons || 0) & 32) !== 0));
        if (!tempEr && getEffectiveHwTool(e.pointerType) === 'scroll') return;
        if (!tempEr && e.button != null && e.button !== 0) return;
        if (e.preventDefault) e.preventDefault(); if (e.stopPropagation) e.stopPropagation();
        setActiveInstance(instance); lastEditedSlot = slot.index;
        var effTool = getEffectiveHwTool(e.pointerType), br = getSharedBrush();
        slot.activePointerId = e.pointerId != null ? e.pointerId : 'mouse'; slot.tempEraser = tempEr;
        slot.pointerMode = (effTool === 'eraser' || tempEr) ? 'erase' : 'draw';
        slot.rectCache = cv.getBoundingClientRect ? cv.getBoundingClientRect() : null;
        var pt = fbPt(e);
        if (slot.pointerMode === 'erase') { slot.eraseSnapshot = slot.strokes.slice(); slot.eraseChanged = false; slot.lastErasePt = pt; if (eraseSlotSegment(slot, pt.x, pt.y, pt.x, pt.y, br.eraserRadius)) redrawSlotStatic(slot, false); return; }
        slot.activeStroke = effTool === 'pen' ? { tool: 'pen', color: br.color || 'ink', width: br.sizeWidth || 2.6, points: [[pt.x, pt.y]] } : { tool: effTool, color: br.color || 'ink', width: br.sizeWidth || 2.6, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y };
      });
      cv.addEventListener('pointermove', function (e) {
        if (!e || slot.activePointerId === null || (e.pointerId != null ? e.pointerId : 'mouse') !== slot.activePointerId) return;
        if (typeof e.buttons === 'number' && e.buttons === 0) { fbEnd(e); return; }
        var pt = fbPt(e);
        if (slot.pointerMode === 'erase') { var prev = slot.lastErasePt || pt; if (eraseSlotSegment(slot, prev.x, prev.y, pt.x, pt.y)) redrawSlotStatic(slot, false); slot.lastErasePt = pt; }
        else if (slot.activeStroke) { if (slot.activeStroke.tool === 'pen') slot.activeStroke.points.push([pt.x, pt.y]); else { slot.activeStroke.x2 = pt.x; slot.activeStroke.y2 = pt.y; } }
      });
      cv.addEventListener('pointerup', fbEnd); cv.addEventListener('pointercancel', fbEnd);
    }

    /* ---------------- 导出高清白底答卷图 ---------------- */
    function exportImageBundle() {
      if (global.HandwritingPadDual && typeof HandwritingPadDual.exportImageBundle === 'function') {
        return HandwritingPadDual.exportImageBundle({ slots: slots, multiBlanks: multiBlanks, isOpenType: isOpenType, hasInk: hasInk(), computeBounds: computeSlotContentBounds, drawStroke: drawStrokeCompat });
      }
      var d = doc(), s0 = slots[0];
      if (!d || typeof d.createElement !== 'function' || !hasInk() || !s0) return { imageDataUrl: '', images: [] };
      var out = d.createElement('canvas'), ctx = out.getContext ? out.getContext('2d') : null;
      if (!ctx) return { imageDataUrl: '', images: [] };
      var b = computeSlotContentBounds(s0), pad = 28;
      var sx = b ? Math.max(0, Math.floor(b.minX - pad)) : 0, sy = b ? Math.max(0, Math.floor(b.minY - pad)) : 0;
      var sw = b ? Math.max(280, Math.min(s0.width, Math.ceil(b.maxX + pad)) - sx) : Math.max(320, s0.width);
      var sh = b ? Math.max(110, Math.min(s0.height, Math.ceil(b.maxY + pad)) - sy) : Math.max(140, s0.height);
      var sc = Math.min(1.8, Math.max(1, Math.min(1440 / sw, 1600 / sh)));
      out.width = Math.max(320, Math.round(sw * sc)); out.height = Math.max(120, Math.round(sh * sc));
      try {
        ctx.setTransform(sc, 0, 0, sc, 0, 0); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, sw, sh); ctx.translate(-sx, -sy);
        for (var m = 0; m < s0.strokes.length; m++) drawStrokeCompat(ctx, s0.strokes[m], true);
        var url = out.toDataURL('image/jpeg', 0.85); if (!url || url.indexOf('data:image/jpeg') !== 0) url = out.toDataURL('image/png');
        return { imageDataUrl: url || '', images: url ? [url] : [] };
      } catch (e) { return { imageDataUrl: '', images: [] }; } finally { out.width = 0; out.height = 0; }
    }
    function exportImageDataUrl() { return exportImageBundle().imageDataUrl; }
    function exportSubmission() {
      finishInput();
      if (!hasInk()) return null;
      var bundle = exportImageBundle();
      if (!bundle || !bundle.imageDataUrl) return null;
      var hwId = 'hw_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
      var payload = buildRecordPayload(hwId, false);
      payload.imageDataUrl = bundle.imageDataUrl;
      return {
        handwritingId: hwId, imageDataUrl: bundle.imageDataUrl,
        images: bundle.images && bundle.images.length ? bundle.images : [bundle.imageDataUrl],
        strokeCount: totalStrokeCount(), draftRev: draftRev, savePromise: saveRecord(payload)
      };
    }

    /* ---------------- 撤销 / 重做 / 清空 / 工具 / 加长 / 仅识别填入框 ---------------- */
    function targetSlot(target) {
      var wrap = target && target.closest && target.closest('.hw-slot-stage');
      if (!wrap) return slots[lastEditedSlot] || slots[0];
      for (var i = 0; i < slots.length; i++) if (slots[i].wrap === wrap) return slots[i];
      return null;
    }
    function restoreChange(from, to, target) {
      if (disabled || ocrBusy) return false;
      finishInput();
      var slotEl = target && target.closest && target.closest('.hw-slot-stage');
      var touched = [], index = from.length - 1;
      /* 悬停某一空时仅寻找该空的操作。跨空动作不能覆盖同组中更晚的修改。 */
      if (slotEl) {
        for (; index >= 0; index--) {
          var entries = from[index], match = false;
          for (var k = 0; k < entries.length; k++) if (entries[k].slot.wrap === slotEl) match = true;
          if (match) {
            for (var j = 0; j < entries.length; j++) if (touched[entries[j].slot.index]) return false;
            break;
          }
          for (var n = 0; n < entries.length; n++) touched[entries[n].slot.index] = true;
        }
      }
      if (index < 0) return false;
      var change = from.splice(index, 1)[0];
      to.push(change.map(function (entry) {
        var sl = entry.slot, previous = sl.strokes;
        sl.strokes = entry.strokes; sl.staticDirty = true;
        if (sl.index === 1) syncInlineCol2Visibility();
        redrawSlot(sl, false);
        return { slot: sl, strokes: previous };
      }));
      if (change.length === 1) lastEditedSlot = change[0].slot.index;
      scheduleDraftPersist(); updateToolbarState(); return true;
    }
    function undo(target) { return restoreChange(undoHistory, redoHistory, target); }
    function redo(target) { return restoreChange(redoHistory, undoHistory, target); }
    /* 笔上键只清笔尖命中的单张画布。工具栏仍保留显式的整题清空。 */
    function clearAt(target) {
      if (disabled || ocrBusy) return false;
      if (slots.length > 1 && !(target && target.closest && target.closest('.hw-slot-stage'))) return false;
      var slot = targetSlot(target);
      if (!slot) return false;
      if (slot.pointerCtrl && slot.pointerCtrl.isActive()) slot.pointerCtrl.forceEnd('clear');
      if (!slot.strokes.length) return false;
      rememberChange(slot);
      slot.strokes = []; slot.staticDirty = true;
      lastEditedSlot = slot.index;
      redrawSlot(slot, false);
      scheduleDraftPersist(); updateToolbarState();
      return true;
    }
    function clearAll() {
      if (disabled || ocrBusy) return false;
      finishInput();
      if (!hasInk()) return false;
      rememberChange(null);
      for (var i = 0; i < slots.length; i++) {
        if (!slots[i].strokes.length) continue;
        slots[i].strokes = []; slots[i].staticDirty = true;
        redrawSlot(slots[i], false);
      }
      syncInlineCol2Visibility();
      scheduleDraftPersist(); updateToolbarState();
      return true;
    }
    function setTool(nextTool) { var res = setSharedHwTool(nextTool, surfaceId); updateToolbarState(); return res; }
    function toggleEraser() { var res = toggleSharedHwEraser(surfaceId); updateToolbarState(); return res; }
    function cycleTool() { var res = cycleSharedHwTool(surfaceId); updateToolbarState(); return res; }
    function extendHeight(target) {
      if (multiBlanks) {
        var allAtMax = true;
        for (var i = 0; i < slots.length; i++) if (slots[i].height < (slots[i].maxHeight || MAX_MULTI_BLANK_HEIGHT)) { allAtMax = false; break; }
        if (allAtMax) { if (global.UI && UI.toast) UI.toast('答题纸已达最大长度'); return false; }
        for (var j = 0; j < slots.length; j++) {
          var sCap = slots[j].maxHeight || MAX_MULTI_BLANK_HEIGHT, prevMH = slots[j].height;
          slots[j].height = Math.min(sCap, slots[j].height + EXTEND_MULTI_BLANK_STEP);
          if (slots[j].height > prevMH) growSlotStaticSmoothly(slots[j], prevMH, null);
        }
        scheduleDraftPersist(); return true;
      }
      var s = targetSlot(target);
      if (!s) return false;
      var maxH = isOpenType ? ((dualDeskOpen || slots.length > 1) ? MAX_DUAL_COL_HEIGHT : MAX_OPEN_HEIGHT) : (s.maxHeight || MAX_FILL_HEIGHT);
      if (s.height >= maxH) { if (global.UI && UI.toast) UI.toast('答题纸已达最大长度'); return false; }
      var prevH = s.height;
      s.height = Math.min(maxH, s.height + (isOpenType ? EXTEND_STEP : EXTEND_FILL_STEP));
      growSlotStaticSmoothly(s, prevH, null);
      scheduleDraftPersist();
      return true;
    }
    function recognizeIntoTextControl() {
      if (disabled || ocrBusy) return;
      finishInput();
      if (!hasInk()) { if (global.UI && UI.toast) UI.toast('请先在手写区写下内容再识别'); return; }
      if (!global.AI || typeof AI.recognizeHandwriting !== 'function') { if (global.UI && UI.toast) UI.toast('AI 识别接口未就绪'); return; }
      var img = exportImageDataUrl();
      if (!img) { if (global.UI && UI.toast) UI.toast('导出手写图片失败，请重试'); return; }
      ocrBusy = true; ocrBtn.disabled = true; ocrBtn.textContent = '识别中…';
      var reqId = ('ocr_' + draftKey + '_' + Date.now().toString(36)).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120);
      Promise.resolve().then(function () {
        return AI.recognizeHandwriting({ imageDataUrl: img, subject: subject, questionType: isOpenType ? 'open' : 'fill', blankCount: multiBlanks ? multiBlanks.length : 0 }, { requestId: reqId });
      }).then(function (res) {
        if (rootEl.isConnected === false) return;
        if (res && res.ok && res.data && (res.data.text || (res.data.blanks && res.data.blanks.some(Boolean)))) {
          writeTextToControl(textControl, res.data.text, res.data.blanks);
          setMode('type', false);
          if (textControl && typeof textControl.focus === 'function') { try { textControl.focus(); } catch (e) {} }
          if (global.UI && UI.toast) UI.toast('已将手写内容识别填入答题框，可核对微调后提交');
        } else if (global.UI && UI.toast) {
          UI.toast((res && res.error && res.error.message) || '手写识别失败，请检查 AI 配置后重试', 4500);
        }
      }).catch(function (err) {
        if (rootEl.isConnected !== false && global.UI && UI.toast) UI.toast('手写识别异常：' + ((err && err.message) || '未知错误'), 4500);
      }).then(function () {
        ocrBusy = false;
        if (ocrBtn) { ocrBtn.disabled = disabled; UI.clear(ocrBtn); ocrBtn.appendChild(svgIcon('ocr')); ocrBtn.appendChild(h('span', { text: '识别填入框' })); }
      });
    }

    /* ---------------- DOM 构造（现行 H950P 8+2 快捷键文案） ---------------- */
    var modeHwBtn = h('button.hw-mode-btn', { type: 'button', title: '直接提笔手写答题（全局记住偏好）', onclick: function () { setMode('handwrite', true); } }, [svgIcon('pen'), h('span', { text: '手写' })]);
    var modeTypeBtn = h('button.hw-mode-btn', { type: 'button', title: '切换为键盘输入答题（全局记住偏好）', onclick: function () { setMode('type', true); } }, [svgIcon('keyboard'), h('span', { text: '打字' })]);
    var modeGroup = h('div.hw-mode-switch', { role: 'group', 'aria-label': '作答方式切换' }, [modeHwBtn, modeTypeBtn]);

    var toolBtns = [
      { id: 'pen', label: '钢笔（K3 / Alt+T 循环切换工具）' },
      { id: 'line', label: '直线（K3 / Alt+T 循环切换工具）' },
      { id: 'arrow', label: '箭头（K3 / Alt+T 循环切换工具）' },
      { id: 'eraser', label: '橡皮擦（笔上键 F7 / Alt+E · 再按上键回滑动，尾橡皮临时擦除）' }
    ].map(function (t) {
      return h('button.hw-tool-btn', { type: 'button', 'data-hw-tool': t.id, title: t.label, 'aria-label': t.label, onclick: function () { setTool(t.id); setActiveInstance(instance); } }, [svgIcon(t.id)]);
    });
    var undoBtn = h('button.hw-tool-btn', { type: 'button', title: '撤销上一笔（K6 / Ctrl+Z）', 'aria-label': '撤销', onclick: function () { undo(); setActiveInstance(instance); } }, [svgIcon('undo')]);
    var redoBtn = h('button.hw-tool-btn', { type: 'button', title: '重做（Ctrl+Y / Ctrl+Shift+Z）', 'aria-label': '重做', onclick: function () { redo(); setActiveInstance(instance); } }, [svgIcon('redo')]);
    var clearBtn = h('button.hw-tool-btn.is-danger', { type: 'button', title: '清空本题全部笔迹（长按 F7 只清笔尖所在画布，K6 撤销）', 'aria-label': '清空本题全部笔迹', onclick: function () { clearAll(); setActiveInstance(instance); } }, [svgIcon('clear')]);
    var extendBtn = h('button.hw-pill-btn', { type: 'button', title: multiBlanks ? '同步加长各空手写区（K4 / Alt+N）' : '加长答题纸继续写（K4 / Alt+N）', onclick: function () { extendHeight(); setActiveInstance(instance); } }, [svgIcon('extend'), h('span', { text: '加长' })]);
    var dualBtn = (isOpenType && !multiBlanks) ? h('button.hw-pill-btn.hw-dual-trigger', { type: 'button', title: '展开双栏答题纸（左题干可批注 + 答卷① ｜ 右答卷②）', onclick: function () { openDualDesk(); setActiveInstance(instance); } }, [svgIcon('dual'), h('span', { text: '双栏' })]) : null;
    var ocrBtn = textControl ? h('button.hw-pill-btn', { type: 'button', title: '仅把当前手写内容识别成文字/公式填入输入框，核对修改后再提交', onclick: recognizeIntoTextControl }, [svgIcon('ocr'), h('span', { text: '识别填入框' })]) : null;
    var hwToolsWrap = h('div.hw-tools-inline', [h('div.hw-tool-group', toolBtns), h('div.hw-tool-group', [undoBtn, redoBtn, clearBtn]), extendBtn, dualBtn, ocrBtn]);
    var headBar = h('div.hw-head-bar', [modeGroup, hwToolsWrap]);

    function buildSlotStage(slot, showLabel) {
      /* 活层画布放前、静态画布放后（视觉由 z-index 保证活层在上），确保 querySelector('canvas') 精准命中交互层 */
      var liveCv = h('canvas.hw-canvas.ink-layer-live', { 'aria-label': slot.label + '手写画布', 'data-hw-canvas': '1', 'data-ink-canvas': '1' });
      var staticCv = h('canvas.hw-canvas-static.ink-layer-static', { 'aria-hidden': 'true' });
      var stageEl = h('div.hw-canvas-stage.ink-dual-stage', { 'data-ink-canvas': '1' }, [liveCv, staticCv]);
      var hCss = slot.height + 'px';
      stageEl.style.height = hCss; liveCv.style.height = hCss; staticCv.style.height = hCss;
      slot.canvas = liveCv; slot.liveCanvas = liveCv; slot.staticCanvas = staticCv; slot.stageEl = stageEl;
      if (global.InkEngine && typeof InkEngine.createDualCanvasRenderer === 'function') {
        slot.renderer = InkEngine.createDualCanvasRenderer(staticCv, liveCv, { width: slot.width, height: slot.height, dpr: 1, forceLight: false });
      }
      var spanCls = multiBlanks ? ('.hw-span-' + (slot.span || 6)) : '';
      var tierCls = slot.tier ? ('.hw-tier-' + String(slot.tier).toLowerCase()) : '';
      var slotWrap = h('div.hw-slot-stage' + (multiBlanks ? '.is-multi' : (isOpenType ? '.is-open' : '.is-fill')) + spanCls + tierCls + (slot.index === 1 && isOpenType && !multiBlanks ? '.is-dual-col2' : ''), [
        showLabel ? h('div.hw-slot-label', [h('span.hw-slot-tag', { text: slot.label }), slot.unit ? h('span.hw-slot-unit', { text: '单位：' + slot.unit }) : null]) : null,
        stageEl
      ]);
      slot.wrap = slotWrap;
      bindSlotEvents(slot);
      return slotWrap;
    }

    var stageNodes = slots.map(function (slot) { return buildSlotStage(slot, !!multiBlanks); });
    var slotsWrapEl = h('div.hw-slots-wrap' + (multiBlanks ? '.is-multi-grid' : ''), stageNodes);
    var padBody = h('div.hw-pad-body', [slotsWrapEl]);
    var rootEl = h('div.hw-pad-root', { 'data-hw-root': '1', 'data-hw-draft-key': draftKey, 'data-ink-surface-id': surfaceId }, [headBar, padBody]);

    function ensureDualCol2() {
      if (!isOpenType || multiBlanks) return null;
      if (slots[1]) return slots[1];
      slots[0].label = '答卷 ①';
      var s2 = makeSlotState(1, '答卷 ②', '', Math.min(MAX_DUAL_COL_HEIGHT, Math.max(baseSlotHeight, 720)));
      s2.baseHeight = s2.height; s2.maxHeight = MAX_DUAL_COL_HEIGHT;
      slots.push(s2); stageNodes.push(buildSlotStage(s2, true));
      return s2;
    }
    function syncInlineCol2Visibility() {
      if (!isOpenType || multiBlanks || dualDeskOpen || !slots[1] || !slots[1].wrap) return;
      var has2 = slots[1].strokes.length > 0;
      if (has2 && slots[1].wrap.parentNode !== slotsWrapEl) slotsWrapEl.appendChild(slots[1].wrap);
      else if (!has2 && slots[1].wrap.parentNode === slotsWrapEl) slotsWrapEl.removeChild(slots[1].wrap);
    }
    function notifyDualLayoutSync(reason) {
      if (global.InkSession && typeof InkSession.emit === 'function') InkSession.emit('layout-sync', { reason: reason, surfaceId: surfaceId });
      if (global.PageAnnotator && typeof PageAnnotator.syncLayout === 'function') { try { PageAnnotator.syncLayout({ reason: reason }); } catch (e) {} }
    }
    function closeDualDesk() {
      if (!dualDeskOpen) return false;
      finishInput();
      hideAllSlotRings();
      dualDeskOpen = false;
      if (typeof dualOverlayCleanup === 'function') { try { dualOverlayCleanup(); } catch (e) {} dualOverlayCleanup = null; }
      if (slots[0] && slots[0].wrap && slots[0].wrap.parentNode !== slotsWrapEl) slotsWrapEl.insertBefore(slots[0].wrap, slotsWrapEl.firstChild || null);
      if (slots[1] && slots[1].wrap) {
        if (slots[1].strokes.length > 0) { if (slots[1].wrap.parentNode !== slotsWrapEl) slotsWrapEl.appendChild(slots[1].wrap); }
        else if (slots[1].wrap.parentNode) slots[1].wrap.parentNode.removeChild(slots[1].wrap);
      }
      if (dualOverlayEl && dualOverlayEl.parentNode) dualOverlayEl.parentNode.removeChild(dualOverlayEl);
      dualOverlayEl = null; dualBarRefs = null;
      var d = doc();
      if (d && d.body && d.body.classList) d.body.classList.remove('hw-dual-open');
      if (activeDualDesk && activeDualDesk.instance === instance) activeDualDesk = null;
      if (global.InkSession && typeof InkSession.popModal === 'function') InkSession.popModal('hw-dual-desk');
      if (rootEl && rootEl.isConnected !== false && activeInstance === instance && global.InkSession && typeof InkSession.setActiveSurface === 'function') {
        InkSession.setActiveSurface(surfaceId, 'hw-pad', rootEl);
      }
      updateToolbarState(); notifyDualLayoutSync('dual-close');
      if (typeof global.requestAnimationFrame === 'function') global.requestAnimationFrame(function () { redrawAll(); notifyDualLayoutSync('dual-close-frame'); });
      else redrawAll();
      return true;
    }
    function openDualDesk() {
      if (!isOpenType || multiBlanks || disabled) return false;
      var d = doc();
      if (!d || !d.body || !global.HandwritingPadDual || typeof HandwritingPadDual.buildDualOverlay !== 'function') return false;
      if (dualDeskOpen) return true;
      if (activeDualDesk && typeof activeDualDesk.close === 'function') activeDualDesk.close();
      if (isAnySlotInteracting()) flushPendingDraft(true);
      /* 不强行关闭批注开关：以 suspendNav:false 入栈，左栏题干与页内批注无缝共存 */
      if (currentMode !== 'handwrite') setMode('handwrite', false);
      ensureDualCol2();
      dualDeskOpen = true;
      var built = HandwritingPadDual.buildDualOverlay({
        rootEl: rootEl, surfaceId: surfaceId, col1Wrap: slots[0].wrap, col2Wrap: slots[1].wrap, svgIcon: svgIcon,
        onTool: function (tid) { setTool(tid); setActiveInstance(instance); },
        onUndo: function () { undo(); setActiveInstance(instance); },
        onRedo: function () { redo(); setActiveInstance(instance); },
        onClear: function () { clearAll(); setActiveInstance(instance); },
        onExtend: function () { extendHeight(); setActiveInstance(instance); },
        onSubmit: typeof opts.onSubmit === 'function' ? function () { closeDualDesk(); opts.onSubmit(); } : null,
        onClose: closeDualDesk
      });
      dualOverlayEl = built.overlayEl; dualBarRefs = built.refs;
      dualOverlayCleanup = typeof built.cleanup === 'function' ? built.cleanup : null;
      d.body.appendChild(dualOverlayEl);
      if (d.body.classList) d.body.classList.add('hw-dual-open');
      activeDualDesk = { instance: instance, close: closeDualDesk, rootEl: rootEl };
      if (global.InkSession && typeof InkSession.pushModal === 'function') InkSession.pushModal('hw-dual-desk', { suspendNav: false, surfaceId: surfaceId });
      setActiveInstance(instance); updateToolbarState(); notifyDualLayoutSync('dual-open');
      function fitDualColumnHeights() {
        if (!dualDeskOpen) return;
        var fitSlot = function (sl, scrollEl) {
          var ch = (sl && scrollEl) ? (Number(scrollEl.clientHeight) || 0) : 0;
          if (ch > 200) {
            var wantH = Math.min(MAX_DUAL_COL_HEIGHT, Math.max(sl.height, ch - 44));
            if (wantH > sl.height) { sl.height = wantH; syncSlotCssDimensions(sl, '', sl.height + 'px'); sl.staticDirty = true; }
          }
        };
        fitSlot(slots[0], built.col1ScrollEl); fitSlot(slots[1], built.col2ScrollEl);
        redrawAll(); notifyDualLayoutSync('dual-open-frame');
      }
      if (typeof global.requestAnimationFrame === 'function') global.requestAnimationFrame(fitDualColumnHeights);
      else fitDualColumnHeights();
      return true;
    }

    function applyToolButtonsState(btnList, effTool, br) {
      var colorHex = resolveBrushColorHex(br.color || 'ink', false);
      for (var i = 0; i < btnList.length; i++) {
        var btnEl = btnList[i], tid = btnEl.getAttribute('data-hw-tool'), act = tid === effTool;
        btnEl.classList.toggle('is-active', act);
        btnEl.setAttribute('aria-pressed', act ? 'true' : 'false');
        btnEl.disabled = disabled;
        if (tid === 'pen') {
          btnEl.setAttribute('data-ink-color', br.color || 'ink');
          if (btnEl.style && typeof btnEl.style.setProperty === 'function') btnEl.style.setProperty('--hw-brush-color', colorHex);
        }
      }
    }
    function updateToolbarState() {
      var isHw = currentMode === 'handwrite', effTool = getEffectiveHwTool(), br = getSharedBrush();
      modeHwBtn.classList.toggle('is-active', isHw); modeHwBtn.setAttribute('aria-pressed', isHw ? 'true' : 'false');
      modeTypeBtn.classList.toggle('is-active', !isHw); modeTypeBtn.setAttribute('aria-pressed', !isHw ? 'true' : 'false');
      hwToolsWrap.hidden = !isHw; padBody.hidden = !isHw;
      if (hwToolsWrap.setAttribute) { if (!isHw) hwToolsWrap.setAttribute('hidden', ''); else hwToolsWrap.removeAttribute('hidden'); }
      if (padBody.setAttribute) { if (!isHw) padBody.setAttribute('hidden', ''); else padBody.removeAttribute('hidden'); }
      rootEl.classList.toggle('is-handwrite', isHw); rootEl.classList.toggle('is-type', !isHw); rootEl.classList.toggle('is-disabled', disabled);
      applyCtrlVisibility(textControl, isHw);
      if (mathPreviewNode && mathPreviewNode.classList) mathPreviewNode.classList.toggle('hw-linked-ctrl-hidden', isHw);
      applyToolButtonsState(toolBtns, effTool, br);
      var canU = canUndo(), canR = canRedo();
      undoBtn.disabled = disabled || !canU; redoBtn.disabled = disabled || !canR; clearBtn.disabled = disabled || !hasInk();
      if (extendBtn) extendBtn.disabled = disabled;
      if (dualBtn) {
        dualBtn.disabled = disabled;
        dualBtn.classList.toggle('is-active', !!dualDeskOpen);
        dualBtn.classList.toggle('has-col2', !!(slots[1] && slots[1].strokes.length > 0));
      }
      if (ocrBtn) ocrBtn.disabled = disabled || ocrBusy || !hasInk();
      if (dualBarRefs) {
        applyToolButtonsState(dualBarRefs.toolBtns, effTool, br);
        dualBarRefs.undoBtn.disabled = disabled || !canU; dualBarRefs.redoBtn.disabled = disabled || !canR;
        dualBarRefs.clearBtn.disabled = disabled || !hasInk(); dualBarRefs.extendBtn.disabled = disabled;
        if (dualBarRefs.submitBtn) dualBarRefs.submitBtn.disabled = disabled || !hasInk();
      }
      for (var j = 0; j < slots.length; j++) {
        if (slots[j].canvas && slots[j].canvas.classList) slots[j].canvas.classList.toggle('is-eraser', effTool === 'eraser');
      }
    }
    function setMode(mode, persistGlobal) {
      if (mode !== 'handwrite' && mode !== 'type') return;
      if (mode !== currentMode) { finishInput(); if (mode === 'type') hideAllSlotRings(); }
      currentMode = mode;
      if (persistGlobal) {
        saveTabletPrefs({ inputMode: mode }); pruneMounted();
        for (var i = 0; i < mountedInstances.length; i++) {
          var inst = mountedInstances[i];
          if (inst && inst !== instance && typeof inst._syncFromGlobalMode === 'function') inst._syncFromGlobalMode(mode);
        }
      }
      updateToolbarState();
      if (currentMode === 'handwrite') {
        setActiveInstance(instance);
        if (typeof global.requestAnimationFrame === 'function') global.requestAnimationFrame(redrawAll);
        else redrawAll();
      }
    }
    function loadInitialRecord(rec) {
      if (!rec || !Array.isArray(rec.blanks)) return;
      if (isOpenType && !multiBlanks && rec.blanks.length >= 2 && rec.blanks[1] && Array.isArray(rec.blanks[1].strokes) && rec.blanks[1].strokes.length > 0) ensureDualCol2();
      for (var i = 0; i < slots.length && i < rec.blanks.length; i++) {
        var b = rec.blanks[i];
        if (!b) continue;
        if (Array.isArray(b.strokes)) slots[i].strokes = cloneJson(b.strokes);
        if (isFinite(Number(b.height)) && Number(b.height) >= 80) {
          var capRecH = (isOpenType && !multiBlanks && slots.length > 1) ? MAX_DUAL_COL_HEIGHT : (slots[i].maxHeight || maxSlotHeight);
          slots[i].height = Math.min(capRecH, Math.max(slots[i].baseHeight || baseSlotHeight, Math.round(Number(b.height))));
          syncSlotCssDimensions(slots[i], '', slots[i].height + 'px');
        }
        slots[i].staticDirty = true;
      }
      syncInlineCol2Visibility();
      if (hasInk()) currentMode = 'handwrite';
      redrawAll();
    }
    function cleanupResources() {
      if (cleanedUp) return;
      cleanedUp = true;
      extCrossErase = null;
      hideAllSlotRings();
      if (dualDeskOpen) closeDualDesk();
      if (saveTimer) { global.clearTimeout(saveTimer); saveTimer = null; }
      for (var i = 0; i < slots.length; i++) {
        var sl = slots[i];
        if (!sl) continue;
        if (sl.redrawRaf != null && typeof global.cancelAnimationFrame === 'function') { global.cancelAnimationFrame(sl.redrawRaf); sl.redrawRaf = null; }
        if (sl.pointerCtrl && typeof sl.pointerCtrl.destroy === 'function') { try { sl.pointerCtrl.destroy(); } catch (e) {} sl.pointerCtrl = null; }
        if (sl.renderer && typeof sl.renderer.destroy === 'function') { try { sl.renderer.destroy(); } catch (e2) {} sl.renderer = null; }
        if (sl.staticCanvas) { sl.staticCanvas.width = 0; sl.staticCanvas.height = 0; }
        if (sl.liveCanvas) { sl.liveCanvas.width = 0; sl.liveCanvas.height = 0; }
      }
      if (global.InkSession) {
        if (typeof InkSession.unregisterSurfaceAdapter === 'function') InkSession.unregisterSurfaceAdapter(surfaceId);
        if (typeof InkSession.getActiveSurface === 'function' && typeof InkSession.setActiveSurface === 'function') {
          var act = InkSession.getActiveSurface();
          if (act && act.surfaceId === surfaceId) InkSession.setActiveSurface(null);
        }
      }
      if (activeInstance === instance) activeInstance = null;
    }
    function destroy() {
      cleanupResources();
      mountedInstances = mountedInstances.filter(function (x) { return x !== instance; });
    }

    var instance = {
      el: rootEl, draftKey: draftKey, surfaceId: surfaceId, textControl: textControl, finishInput: finishInput,
      isHandwritingMode: function () { return currentMode === 'handwrite'; },
      setMode: setMode,
      _syncFromGlobalMode: function (mode) { if (disabled || (mode === 'type' && hasInk())) return; currentMode = mode; updateToolbarState(); if (currentMode === 'handwrite') redrawAll(); },
      _syncBrushUi: updateToolbarState,
      _getActiveHostEl: function () { return (dualDeskOpen && dualOverlayEl) ? dualOverlayEl : rootEl; },
      _cleanupDisconnected: cleanupResources,
      hasInk: hasInk, hasContent: hasContent,
      exportSubmission: exportSubmission, exportImageDataUrl: exportImageDataUrl, exportImageBundle: exportImageBundle,
      openDualDesk: openDualDesk, closeDualDesk: closeDualDesk, isDualDeskOpen: function () { return !!dualDeskOpen; },
      clearDraftAfterSubmit: function (expectedRev) {
        if (dualDeskOpen) closeDualDesk();
        if (expectedRev != null && draftRev !== expectedRev) return Promise.resolve(false);
        if (saveTimer) { global.clearTimeout(saveTimer); saveTimer = null; }
        return deleteRecord('draft:' + draftKey);
      },
      getDraftRev: function () { return draftRev; },
      undo: undo, redo: redo, canUndo: canUndo, canRedo: canRedo, clear: clearAll, clearAt: clearAt,
      setTool: setTool, toggleEraser: toggleEraser, cycleTool: cycleTool, extendHeight: extendHeight,
      recognizeIntoTextControl: recognizeIntoTextControl,
      triggerSubmit: function () {
        if (disabled || ocrBusy || typeof opts.onSubmit !== 'function') return false;
        finishInput(); opts.onSubmit(); return true;
      },
      setDisabled: function (flag) { disabled = !!flag; if (disabled) hideAllSlotRings(); updateToolbarState(); },
      isDisabled: function () { return !!disabled; },
      redraw: redrawAll, destroy: destroy, flushDraft: flushPendingDraft,
      getState: function () {
        var br = getSharedBrush();
        return {
          mode: currentMode, tool: getEffectiveHwTool(), color: br.color || 'ink', size: br.size, surfaceId: surfaceId,
          strokeCount: totalStrokeCount(), slotCount: slots.length, height: slots[0] ? slots[0].height : 0,
          heights: slots.map(function (s) { return s.height; }), tiers: slots.map(function (s) { return s.tier || ''; }),
          spans: slots.map(function (s) { return s.span || 6; }), dualDeskOpen: !!dualDeskOpen, disabled: disabled
        };
      },
      _addStrokeForTest: function (stroke, slotIdx) {
        var s = slots[slotIdx || 0];
        if (!s) return;
        var stCopy = cloneJson(stroke), prevH = s.height;
        rememberChange(s); s.strokes.push(stCopy);
        var extended = maybeAutoExtendSlot(s, stCopy);
        s.staticDirty = true; lastEditedSlot = slotIdx || 0; setActiveInstance(instance);
        if (extended) growSlotStaticSmoothly(s, prevH, stCopy); else redrawSlot(s, false);
        scheduleDraftPersist(); updateToolbarState();
      }
    };

    if (global.InkSession && typeof InkSession.registerSurfaceAdapter === 'function') {
      InkSession.registerSurfaceAdapter(surfaceId, {
        el: rootEl, capabilities: HW_CAPS.slice(), getZone: function () { return 'hw-pad'; },
        undo: undo, redo: redo, canUndo: canUndo, canRedo: canRedo, clear: clearAll, clearAt: clearAt, extend: extendHeight,
        newline: null, commit: function () { return instance.triggerSubmit(); },
        toggleTool: function (t) {
          if (!t || t === 'eraser' || t === getEffectiveHwTool()) return toggleEraser();
          return (HW_CAPS.indexOf(t) >= 0) ? setTool(t) : toggleEraser();
        },
        cycleTool: cycleTool, toggleEraser: toggleEraser, setTool: setTool, getTool: getEffectiveHwTool,
        beginCrossErase: beginCrossErase, eraseAtViewportPoint: eraseAtViewportPoint, endCrossErase: endCrossErase,
        hasInk: hasInk, isDisabled: function () { return !!disabled; }, instance: instance
      });
    }

    mountedInstances.push(instance);
    updateToolbarState();
    if (typeof global.requestAnimationFrame === 'function') global.requestAnimationFrame(redrawAll); else redrawAll();
    var loadId = opts.initialRecordId || ('draft:' + draftKey), syncRec = getRecordSync(loadId);
    if (syncRec) loadInitialRecord(syncRec);
    else getRecord(loadId).then(function (rec) { if (rec && rootEl.isConnected !== false && !hasInk()) loadInitialRecord(rec); });
    return instance;
  }

  function renderSubmittedPreview(handwritingId, opts) {
    return (global.HandwritingPadDual && typeof HandwritingPadDual.renderSubmittedPreview === 'function')
      ? HandwritingPadDual.renderSubmittedPreview(handwritingId, opts, { getRecordSync: getRecordSync, getRecord: getRecord }) : null;
  }
  function closeActiveDualDesk() { return (activeDualDesk && typeof activeDualDesk.close === 'function') ? activeDualDesk.close() : false; }
  function flushAllDrafts(commitActive) {
    if (activeDualDesk && activeDualDesk.rootEl && activeDualDesk.rootEl.isConnected === false) closeActiveDualDesk();
    pruneMounted();
    var flushed = 0;
    for (var i = 0; i < mountedInstances.length; i++) {
      if (mountedInstances[i] && typeof mountedInstances[i].flushDraft === 'function' && mountedInstances[i].flushDraft(!!commitActive)) flushed++;
    }
    return flushed;
  }
  function redrawAllMounted() {
    pruneMounted();
    for (var i = 0; i < mountedInstances.length; i++) if (mountedInstances[i] && mountedInstances[i].isHandwritingMode()) mountedInstances[i].redraw();
  }
  function scheduleResizeRedraw() {
    if (resizeRaf) return;
    if (typeof global.requestAnimationFrame === 'function') {
      var fired = false;
      var id = global.requestAnimationFrame(function () { fired = true; resizeRaf = 0; redrawAllMounted(); });
      if (!fired && id) resizeRaf = id;
    } else redrawAllMounted();
  }

  /* ---------------- 主题监听、InkSession 订阅与 ESC 优先级栈 ---------------- */
  var d0 = doc();
  if (d0 && typeof global.MutationObserver === 'function' && d0.documentElement) {
    new global.MutationObserver(function () { redrawAllMounted(); }).observe(d0.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-dark-paper'] });
  }
  if (global.addEventListener) {
    global.addEventListener('resize', scheduleResizeRedraw);
    global.addEventListener('pagehide', function () { flushAllDrafts(true); });
  }
  if (global.InkSession) {
    if (typeof InkSession.on === 'function') {
      InkSession.on('brush-change', syncBrushUiAllMounted);
      InkSession.on('nav-change', syncBrushUiAllMounted);
      InkSession.on('route-leave', function () { closeActiveDualDesk(); closeImageLightbox(); pruneMounted(); });
    }
    if (typeof InkSession.registerEsc === 'function') {
      InkSession.registerEsc('hw-lightbox', 95, function () {
        if (global.HandwritingPadDual && typeof HandwritingPadDual.isLightboxOpen === 'function' && HandwritingPadDual.isLightboxOpen()) { closeImageLightbox(); return true; }
        return false;
      });
      InkSession.registerEsc('hw-dual-desk', 40, function () {
        if (activeDualDesk && typeof activeDualDesk.close === 'function') { activeDualDesk.close(); return true; }
        return false;
      });
    }
  }

  global.HandwritingPad = {
    CAPABILITIES: HW_CAPS.slice(),
    create: create, parseBlanks: parseBlanks, planLayout: planLayout, renderSubmittedPreview: renderSubmittedPreview,
    openImageLightbox: openImageLightbox, closeImageLightbox: closeImageLightbox, getGlobalMode: getGlobalMode, setGlobalMode: setGlobalMode,
    loadTabletPrefs: loadTabletPrefs, saveTabletPrefs: saveTabletPrefs, saveRecord: saveRecord, getRecord: getRecord,
    getRecordSync: getRecordSync, deleteRecord: deleteRecord, flush: flushPendingPersistence,
    getActiveInstance: getActiveInstance, getActiveDualInstance: getActiveDualInstance, getInstanceForElement: getInstanceForElement,
    getInstanceBySurfaceId: getInstanceBySurfaceId,
    isDualDeskOpen: isDualDeskOpen, setActiveInstance: setActiveInstance, flushAllDrafts: flushAllDrafts,
    redrawAllMounted: redrawAllMounted, closeActiveDualDesk: closeActiveDualDesk
  };

  if (global.PageLifecycle && typeof PageLifecycle.registerDraftFlusher === 'function') {
    PageLifecycle.registerDraftFlusher('handwriting-pad', function () { flushAllDrafts(true); return flushPendingPersistence(); });
    if (typeof PageLifecycle.registerPersistenceBarrier === 'function') PageLifecycle.registerPersistenceBarrier('handwriting-pad-idb', flushPendingPersistence);
    if (typeof PageLifecycle.registerPageCleanup === 'function') {
      PageLifecycle.registerPageCleanup('handwriting-pad', '*', function () {
        if (activeDualDesk && activeDualDesk.rootEl && activeDualDesk.rootEl.isConnected === false) closeActiveDualDesk();
        pruneMounted();
      });
    }
  }
})(typeof window !== 'undefined' ? window : this);
