/* ==========================================================================
   ink-session.js — 三区（课程批注 / 答题手写 / 草稿纸）共享状态机与事件/ESC 路由单一真源
   --------------------------------------------------------------------------
   1. 共享笔具（gk.ink.session.v1，兼容 gk.scratchpad.prefs.v1）+ 纯读能力投影；
   2. 正交交互模式：navMode / drawer / annotBarOpen / modalStack（挂起与精准恢复）；
   3. 实时指针坐标 + elementsFromPoint 表面命中 + 表面适配器注册；
   4. 标准化上下文键与幂等路由承接（同页局部 rerender 保活、切题防串桶）；
   5. 唯一捕获级 keydown/keyup/ESC 优先级调度（正确 IME 229 守卫，非输入区零吞键）。
   严格 ES5 IIFE（仅 var / function），零外部依赖。
   ========================================================================== */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'gk.ink.session.v1';
  var LEGACY_PREFS_KEY = 'gk.scratchpad.prefs.v1';
  var DEFAULT_RECENT_PEN_MS = 350;

  var ALL_TOOLS = ['pen', 'highlighter', 'line', 'arrow', 'rect', 'ellipse', 'eraser', 'lasso', 'pan'];
  var DRAW_TOOLS = ['pen', 'highlighter', 'line', 'arrow', 'rect', 'ellipse'];
  var NAV_MODES = ['scroll', 'annot-pen', 'annot-eraser', 'lookup-select'];
  var DRAWERS = ['none', 'scratchpad', 'study-assist'];

  var COLORS = [
    { id: 'ink', name: '墨色', light: '#1e2b29', dark: '#edf2ee' },
    { id: 'teal', name: '竹青', light: '#1c7866', dark: '#6bd3b8' },
    { id: 'red', name: '朱红', light: '#cf3e36', dark: '#f27c75' },
    { id: 'blue', name: '钴蓝', light: '#2864b4', dark: '#75b2ff' },
    { id: 'amber', name: '琥珀', light: '#d48617', dark: '#f4c158' }
  ];

  var SIZES = [
    { id: 0, label: '细', width: 1.8, dot: 5 },
    { id: 1, label: '中', width: 3.0, dot: 8 },
    { id: 2, label: '粗', width: 5.2, dot: 12 }
  ];

  var STUDY_PAGES = {
    courseStudy: true, subjectStudy: true, physicsStudy: true,
    remediationStudy: true, paperStudy: true, topicTest: true,
    physicsCheck: true, chineseWorkbench: true, 'chinese-workbench': true,
    lesson: true, extracurricular: true, englishCompletion: true,
    scienceCompletion: true, remediationCompletion: true,
    speechOutput: true, courseMaterials: true, chineseTraining: true
  };

  function doc() { return global.document || null; }
  function nowMs() { return Date.now ? Date.now() : (+new Date()); }
  function isDrawTool(t) { return DRAW_TOOLS.indexOf(t) >= 0; }
  function isValidTool(t) { return ALL_TOOLS.indexOf(t) >= 0; }
  function isValidColor(id) {
    for (var i = 0; i < COLORS.length; i++) if (COLORS[i].id === id) return true;
    return false;
  }
  function sizeWidth(idx) {
    var n = Number(idx);
    if (!isFinite(n)) return SIZES[1].width;
    if (n === 0 || n === 1 || n === 2) return SIZES[n].width;
    return Math.max(0.8, Math.min(18, Math.round(n * 10) / 10));
  }
  function clamp(val, lo, hi, fb) {
    var n = Number(val);
    return !isFinite(n) ? fb : (n < lo ? lo : (n > hi ? hi : n));
  }
  function isLampPaperMode() {
    var d = doc(), root = d && d.documentElement;
    return !!(root && root.getAttribute('data-theme') === 'dark' && root.getAttribute('data-dark-paper') === 'lamp');
  }
  function isDarkTheme() {
    var d = doc(), root = d && d.documentElement;
    return !!(root && root.getAttribute('data-theme') === 'dark' && root.getAttribute('data-dark-paper') !== 'lamp');
  }
  function resolveColorHex(colorId, forceLight) {
    if (typeof colorId === 'string' && /^#|^rgb|^hsl/i.test(colorId)) return colorId;
    var dark = forceLight ? false : isDarkTheme();
    for (var i = 0; i < COLORS.length; i++) {
      if (COLORS[i].id === colorId) return dark ? COLORS[i].dark : COLORS[i].light;
    }
    return dark ? COLORS[0].dark : COLORS[0].light;
  }
  function isElConnected(el) { return !!(el && el.isConnected !== false); }
  function isHiddenEl(el) {
    if (!el || el.hidden) return true;
    return typeof el.getAttribute === 'function' && el.getAttribute('hidden') !== null;
  }
  function matchesSel(el, sel) {
    if (!el || el.nodeType !== 1) return false;
    if (typeof el.matches === 'function') {
      try { return el.matches(sel); } catch (e) {}
    }
    var parts = String(sel || '').split(',');
    for (var i = 0; i < parts.length; i++) {
      var tk = parts[i].trim();
      if (!tk) continue;
      if (tk.charAt(0) === '#') { if (el.id === tk.slice(1)) return true; }
      else if (tk.charAt(0) === '.') { if (el.classList && el.classList.contains(tk.slice(1))) return true; }
      else if (tk.charAt(0) === '[') {
        var m = /^\[([^=\]]+)(?:=["']?([^"'\]]*)["']?)?\]$/.exec(tk);
        if (m && typeof el.getAttribute === 'function') {
          var v = el.getAttribute(m[1]);
          if (v !== null && (m[2] === undefined || v === m[2])) return true;
        }
      } else if (el.tagName && el.tagName.toLowerCase() === tk.toLowerCase()) return true;
    }
    return false;
  }
  function closestEl(el, sel) {
    if (!el || el.nodeType !== 1) return null;
    if (typeof el.closest === 'function') { try { return el.closest(sel); } catch (e) {} }
    var cur = el;
    while (cur && cur.nodeType === 1) {
      if (matchesSel(cur, sel)) return cur;
      cur = cur.parentElement || cur.parentNode;
    }
    return null;
  }
  function isEditableElement(el) {
    if (!el || el.nodeType !== 1) return false;
    var tag = String(el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      if (el.disabled || el.readOnly) return false;
      if (tag === 'INPUT') {
        var rawType = el.type || (typeof el.getAttribute === 'function' ? el.getAttribute('type') : '');
        var t = String(rawType || '').toLowerCase();
        if (/^(button|submit|reset|checkbox|radio|range|file)$/.test(t)) return false;
      }
      return true;
    }
    if (el.isContentEditable) return true;
    if (typeof el.getAttribute === 'function') {
      var ce = el.getAttribute('contenteditable');
      if (ce === '' || ce === 'true' || ce === 'plaintext-only') return true;
    }
    return false;
  }
  function stopEvent(e) {
    if (!e) return;
    if (typeof e.preventDefault === 'function') e.preventDefault();
    if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    else if (typeof e.stopPropagation === 'function') e.stopPropagation();
  }

  /* ---------------- 事件总线 ---------------- */
  var listeners = Object.create(null);
  function on(type, fn) {
    if (!type || typeof fn !== 'function') return function () {};
    var key = String(type);
    if (!listeners[key]) listeners[key] = [];
    if (listeners[key].indexOf(fn) < 0) listeners[key].push(fn);
    return function () { off(key, fn); };
  }
  function off(type, fn) {
    var list = listeners[String(type || '')];
    if (!list) return;
    var idx = list.indexOf(fn);
    if (idx >= 0) list.splice(idx, 1);
  }
  function emit(type, payload) {
    var list = listeners[String(type || '')];
    if (!list || !list.length) return;
    var snap = list.slice();
    for (var i = 0; i < snap.length; i++) {
      try { snap[i](payload); } catch (err) {}
    }
  }

  /* ---------------- 1. 共享笔具偏好 + 纯读能力投影 ---------------- */
  function loadBrush() {
    var b = { tool: 'pen', lastDrawTool: 'pen', color: 'ink', size: 1, highlighterSize: 15.6, eraserRadius: 14, eraserMode: 'stroke' };
    var st = global.localStorage;
    if (!st) return b;
    var parsed = null;
    try { var raw = st.getItem(STORAGE_KEY); if (raw) parsed = JSON.parse(raw); } catch (e) {}
    if (!parsed || typeof parsed !== 'object') {
      try { var leg = st.getItem(LEGACY_PREFS_KEY); if (leg) parsed = JSON.parse(leg); } catch (e2) {}
    }
    if (!parsed || typeof parsed !== 'object') return b;
    if (typeof parsed.tool === 'string' && isValidTool(parsed.tool)) b.tool = parsed.tool;
    if (typeof parsed.lastDrawTool === 'string' && isDrawTool(parsed.lastDrawTool)) b.lastDrawTool = parsed.lastDrawTool;
    else if (isDrawTool(b.tool)) b.lastDrawTool = b.tool;
    if (typeof parsed.color === 'string' && isValidColor(parsed.color)) b.color = parsed.color;
    if (parsed.size === 0 || parsed.size === 1 || parsed.size === 2) {
      b.size = parsed.size;
      b.highlighterSize = Math.round(sizeWidth(b.size) * 5.2 * 10) / 10;
    }
    if (isFinite(Number(parsed.highlighterSize))) b.highlighterSize = Math.round(clamp(parsed.highlighterSize, 6, 40, b.highlighterSize) * 10) / 10;
    if (isFinite(Number(parsed.eraserRadius))) b.eraserRadius = Math.round(clamp(parsed.eraserRadius, 6, 44, b.eraserRadius));
    if (parsed.eraserMode === 'stroke' || parsed.eraserMode === 'pixel') b.eraserMode = parsed.eraserMode;
    return b;
  }

  var brush = loadBrush();
  function saveBrush() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify({
          tool: brush.tool, lastDrawTool: brush.lastDrawTool, color: brush.color, size: brush.size,
          highlighterSize: brush.highlighterSize, eraserRadius: brush.eraserRadius, eraserMode: brush.eraserMode
        }));
      }
    } catch (e) {}
  }
  function getBrush() {
    return {
      tool: brush.tool, lastDrawTool: brush.lastDrawTool, color: brush.color, size: brush.size,
      sizeWidth: sizeWidth(brush.size), highlighterSize: brush.highlighterSize,
      eraserRadius: brush.eraserRadius, eraserMode: brush.eraserMode
    };
  }
  function setBrush(patch, opts) {
    if (!patch || typeof patch !== 'object') return getBrush();
    var prev = getBrush(), changed = false;
    if (typeof patch.tool === 'string' && isValidTool(patch.tool) && patch.tool !== brush.tool) {
      brush.tool = patch.tool; changed = true;
      if (isDrawTool(patch.tool)) brush.lastDrawTool = patch.tool;
    }
    if (typeof patch.lastDrawTool === 'string' && isDrawTool(patch.lastDrawTool) && patch.lastDrawTool !== brush.lastDrawTool) {
      brush.lastDrawTool = patch.lastDrawTool; changed = true;
    }
    if (typeof patch.color === 'string' && isValidColor(patch.color) && patch.color !== brush.color) {
      brush.color = patch.color; changed = true;
    }
    if (patch.size !== undefined) {
      var ns = Math.round(clamp(patch.size, 0, 2, brush.size));
      if (ns !== brush.size) {
        brush.size = ns;
        if (patch.highlighterSize === undefined) brush.highlighterSize = Math.round(sizeWidth(ns) * 5.2 * 10) / 10;
        changed = true;
      }
    }
    if (patch.highlighterSize !== undefined) {
      var nh = Math.round(clamp(patch.highlighterSize, 6, 40, brush.highlighterSize) * 10) / 10;
      if (nh !== brush.highlighterSize) { brush.highlighterSize = nh; changed = true; }
    }
    if (patch.eraserRadius !== undefined) {
      var ne = Math.round(clamp(patch.eraserRadius, 6, 44, brush.eraserRadius));
      if (ne !== brush.eraserRadius) { brush.eraserRadius = ne; changed = true; }
    }
    if ((patch.eraserMode === 'stroke' || patch.eraserMode === 'pixel') && patch.eraserMode !== brush.eraserMode) {
      brush.eraserMode = patch.eraserMode; changed = true;
    }
    if (changed) {
      saveBrush();
      if (brush.eraserRadius !== prev.eraserRadius) syncEraserRingSize(brush.eraserRadius);
      emit('brush-change', { brush: getBrush(), prev: prev, opts: opts || {} });
    }
    return getBrush();
  }
  function setTool(tool, opts) { if (isValidTool(tool)) setBrush({ tool: tool }, opts); return brush.tool; }
  function toggleEraser(opts) {
    setBrush({ tool: brush.tool === 'eraser' ? (brush.lastDrawTool || 'pen') : 'eraser' }, opts);
    return brush.tool;
  }
  function cycleTool(capabilities, opts) {
    var options = opts || {};
    var src = (Array.isArray(capabilities) && capabilities.length) ? capabilities : ['pen', 'highlighter', 'line', 'arrow'];
    var list = [];
    for (var i = 0; i < src.length; i++) {
      var t = src[i];
      if (!isValidTool(t) || (!options.includeEraser && t === 'eraser') || list.indexOf(t) >= 0) continue;
      list.push(t);
    }
    if (!list.length) list = ['pen'];
    var idx = list.indexOf(brush.tool);
    setBrush({ tool: idx >= 0 ? list[(idx + 1) % list.length] : list[0] }, options);
    return brush.tool;
  }
  function adjustSize(delta, opts) {
    var d = Number(delta) || 0;
    if (!d) return getBrush();
    var options = opts || {}, target = options.target || (brush.tool === 'eraser' ? 'eraser' : 'size');
    if (target === 'eraser') return setBrush({ eraserRadius: brush.eraserRadius + (d > 0 ? 3 : -3) }, options);
    if (target === 'highlighter') return setBrush({ highlighterSize: brush.highlighterSize + (d > 0 ? 3 : -3) }, options);
    return setBrush({ size: Math.max(0, Math.min(2, brush.size + (d > 0 ? 1 : -1))) }, options);
  }
  /* 纯读能力投影：按表面支持工具返回有效工具，绝不篡改全局 brush.tool */
  function getEffectiveTool(capabilities) {
    if (!Array.isArray(capabilities) || !capabilities.length) return brush.tool;
    if (capabilities.indexOf(brush.tool) >= 0) return brush.tool;
    if (brush.lastDrawTool && capabilities.indexOf(brush.lastDrawTool) >= 0) return brush.lastDrawTool;
    if (capabilities.indexOf('pen') >= 0) return 'pen';
    return capabilities[0] || 'pen';
  }

  /* ---------------- 2. 正交交互模式 + Modal 挂起栈 ---------------- */
  /* 课堂里的画笔、橡皮在三区共用。滑动不改笔色、笔宽和已选笔形。
     驱动回报为鼠标时也要用选中的工具，普通鼠标在滑动模式保留直接操作画布的能力。 */
  function usesClassroomPen() { return !!global.TabletMode && isStudyPage(); }
  function getCanvasTool(caps, pointerType) {
    if (!usesClassroomPen() || (!isAnnotating() && pointerType && pointerType !== 'pen')) return getEffectiveTool(caps);
    if (navMode === 'scroll' || navMode === 'lookup-select') return 'scroll';
    if (navMode === 'annot-eraser') return 'eraser';
    var tool = getEffectiveTool(caps);
    if (tool !== 'eraser') return tool;
    return caps && caps.indexOf(brush.lastDrawTool) >= 0 ? brush.lastDrawTool : 'pen';
  }
  function selectCanvasTool(tool, opts) {
    if (usesClassroomPen()) setNavMode(tool === 'eraser' ? 'annot-eraser' : 'annot-pen', opts);
    return setTool(tool, opts);
  }
  var navMode = 'scroll', drawer = 'none', annotBarOpen = false, modalStack = [];

  function getNavMode() { return navMode; }
  function setNavMode(mode, opts) {
    if (NAV_MODES.indexOf(mode) < 0 || navMode === mode) return navMode;
    var prev = navMode; navMode = mode;
    if (prev === 'annot-eraser' && navMode !== 'annot-eraser') hideEraserRing();
    /* 严格正交：改 navMode（含退出批注回 scroll）绝不触碰 brush.tool */
    emit('nav-change', { mode: navMode, prev: prev, opts: opts || {} });
    return navMode;
  }
  function isAnnotating() { return navMode === 'annot-pen' || navMode === 'annot-eraser'; }
  function isLookupHoldActive() { return navMode === 'lookup-select'; }
  function getDrawer() { return drawer; }
  function setDrawer(next, opts) {
    if (DRAWERS.indexOf(next) < 0 || drawer === next) return drawer;
    var prev = drawer; drawer = next;
    if (prev !== 'none' && drawer === 'none') hideEraserRing();
    emit('drawer-change', { drawer: drawer, prev: prev, opts: opts || {} });
    return drawer;
  }
  function isAnnotBarOpen() { return annotBarOpen; }
  function setAnnotBarOpen(open, opts) {
    var next = !!open;
    if (annotBarOpen === next) return annotBarOpen;
    var prev = annotBarOpen; annotBarOpen = next;
    emit('annot-bar-change', { open: annotBarOpen, prev: prev, opts: opts || {} });
    return annotBarOpen;
  }
  function findModalIdx(id) {
    var k = String(id || '');
    for (var i = 0; i < modalStack.length; i++) if (modalStack[i].id === k) return i;
    return -1;
  }
  function cloneModal(e) {
    return e ? { id: e.id, meta: Object.assign({}, e.meta), suspendNav: e.suspendNav, savedNavMode: e.savedNavMode, pushedAt: e.pushedAt } : null;
  }
  function pushModal(id, meta) {
    if (!id) return null;
    var key = String(id), m = (meta && typeof meta === 'object') ? Object.assign({}, meta) : {}, suspendNav = !!m.suspendNav;
    var idx = findModalIdx(key), entry;
    if (idx >= 0) {
      entry = modalStack.splice(idx, 1)[0];
      entry.meta = Object.assign(entry.meta, m);
      if (suspendNav && !entry.suspendNav) {
        entry.suspendNav = true; entry.savedNavMode = navMode;
        if (navMode !== 'scroll') setNavMode('scroll', { reason: 'modal-suspend', modalId: key });
      }
      modalStack.push(entry);
    } else {
      entry = { id: key, meta: m, suspendNav: suspendNav, savedNavMode: suspendNav ? navMode : null, pushedAt: nowMs() };
      modalStack.push(entry);
      if (suspendNav && navMode !== 'scroll') setNavMode('scroll', { reason: 'modal-suspend', modalId: key });
    }
    var snap = cloneModal(entry);
    emit('modal-change', { action: 'push', entry: snap, top: getTopModal(), stackSize: modalStack.length });
    return snap;
  }
  function popModal(id, opts) {
    if (!modalStack.length) return null;
    var idx = id ? findModalIdx(id) : (modalStack.length - 1);
    if (idx < 0) return null;
    var removed = modalStack.splice(idx, 1)[0];
    if (removed.suspendNav && removed.savedNavMode && !(opts && opts.skipRestore)) {
      var remain = null;
      for (var i = modalStack.length - 1; i >= 0; i--) { if (modalStack[i].suspendNav) { remain = modalStack[i]; break; } }
      if (remain) {
        if (!remain.savedNavMode || remain.savedNavMode === 'scroll') remain.savedNavMode = removed.savedNavMode;
      } else if (removed.savedNavMode !== 'scroll' && isStudyPage()) {
        setNavMode(removed.savedNavMode, { reason: 'modal-restore', modalId: removed.id });
      }
    }
    var snap = cloneModal(removed);
    emit('modal-change', { action: 'pop', entry: snap, top: getTopModal(), stackSize: modalStack.length });
    return snap;
  }
  function hasModal(id) { return id ? findModalIdx(id) >= 0 : modalStack.length > 0; }
  function getTopModal() { return modalStack.length ? cloneModal(modalStack[modalStack.length - 1]) : null; }
  function getModalStack() { return modalStack.map(cloneModal); }

  /* ---------------- 3. 实时指针坐标 + 表面命中 + 适配器注册 ---------------- */
  var lastPointer = { x: NaN, y: NaN, pointerType: '', lastPenTime: 0 };
  var activeSurface = null, surfaceRevision = 0;
  var surfaceAdapters = Object.create(null);

  function updatePointerPos(x, y, pointerType) {
    var nx = Number(x), ny = Number(y);
    if (isFinite(nx) && isFinite(ny)) { lastPointer.x = nx; lastPointer.y = ny; }
    if (pointerType) {
      lastPointer.pointerType = String(pointerType);
      if (lastPointer.pointerType === 'pen') lastPointer.lastPenTime = nowMs();
    }
  }
  function getLastPointer(recentPenMs) {
    var winMs = (typeof recentPenMs === 'number' && recentPenMs > 0) ? recentPenMs : DEFAULT_RECENT_PEN_MS;
    return {
      x: lastPointer.x, y: lastPointer.y, pointerType: lastPointer.pointerType,
      lastPenTime: lastPointer.lastPenTime,
      isRecentPen: lastPointer.lastPenTime > 0 && ((nowMs() - lastPointer.lastPenTime) <= winMs)
    };
  }

  var PASSTHROUGH_SEL =
    '#scratchpadAnnotCanvas,.scratchpad-annot-canvas,#scratchpadAnnotSvg,.scratchpad-annot-svg,' +
    '#doubtPinsLayer,.doubt-pins-layer,#tabletScrollShield,.tablet-scroll-shield,' +
    '#scratchpadEraserRing,.scratchpad-eraser-ring,.ink-passthrough-shield,[data-ink-passthrough="1"],' +
    '.tablet-pill-hint,.scratchpad-hint,.toast';

  /* 严格优先级顺序：双栏题干(.hw-dual-stem) 必须先于 .hw-dual-overlay，防止左栏被误判为答题框 */
  var ZONE_RULES = [
    { zone: 'modal', fallback: 'modal', sel: '#modalBack,.modal-back,#hwImageLightbox,.hw-lightbox,.hw-img-lightbox,#doubtImageLightbox,.doubt-img-lightbox,#lessonFigureLightbox,.focus-pause-overlay,.focus-welcome-overlay' },
    { zone: 'doubt-capture', fallback: 'doubt-capture', sel: '#doubtRegionOverlay,.doubt-region-overlay,#doubtCapturePopover,.doubt-capture-popover,#doubtDetailPopover,.doubt-detail-popover' },
    { zone: 'toolbar', fallback: 'toolbar', sel: '#scratchpadAnnotBar,.scratchpad-annot-bar,.hw-dual-bar,.hw-toolbar,.hw-ime-bar,.focus-floating-bar,.topbar,.sidebar,.tablet-annot-badge,.tablet-lookup-badge,.study-selection-menu,.wl-popover' },
    { zone: 'whiteboard', fallback: 'whiteboard', fixedId: 'whiteboard', sel: '#scratchpadPanel,.scratchpad-panel' },
    { zone: 'hw-ime', fallback: 'hw-ime', sel: '.hw-ime-root' },
    { zone: 'dual-stem', fallback: 'dual-stem', fixedId: 'dual-stem', sel: '.hw-dual-stem' },
    { zone: 'hw-pad', fallback: 'hw-pad', hostSel: '.hw-pad-root,.hw-dual-overlay', sel: '.hw-pad-root,.hw-slot-stage,.hw-dual-col-write,.hw-dual-overlay,[data-hw-canvas]' }
  ];

  function readSurfaceId(el, fallback) {
    if (el && typeof el.getAttribute === 'function') {
      var attr = el.getAttribute('data-ink-surface-id') || el.getAttribute('data-hw-id') || el.getAttribute('data-ime-id');
      if (attr) return String(attr);
    }
    return (el && el.id) ? String(el.id) : fallback;
  }
  function classifyElementZone(el) {
    if (!el || el.nodeType !== 1 || isHiddenEl(el) || matchesSel(el, PASSTHROUGH_SEL)) return null;
    var customEl = closestEl(el, '[data-ink-zone]');
    if (customEl && !isHiddenEl(customEl)) {
      var cz = String(customEl.getAttribute('data-ink-zone') || '');
      if (cz) return { zone: cz, el: customEl, target: el, surfaceId: readSurfaceId(customEl, cz) };
    }
    for (var i = 0; i < ZONE_RULES.length; i++) {
      var r = ZONE_RULES[i], hit = closestEl(el, r.sel);
      if (hit && !isHiddenEl(hit)) {
        var host = r.hostSel ? (closestEl(hit, r.hostSel) || hit) : hit;
        return { zone: r.zone, el: host, target: el, surfaceId: r.fixedId || readSurfaceId(host, r.fallback) };
      }
    }
    return { zone: 'page-prose', el: el, surfaceId: 'page-annot' };
  }
  function hitTestSurface(x, y) {
    var px = isFinite(Number(x)) ? Number(x) : lastPointer.x;
    var py = isFinite(Number(y)) ? Number(y) : lastPointer.y;
    var d = doc();
    if (!d || !isFinite(px) || !isFinite(py)) return { zone: 'page-prose', el: null, surfaceId: 'page-annot' };
    var list = null;
    if (typeof d.elementsFromPoint === 'function') { try { list = d.elementsFromPoint(px, py); } catch (e) {} }
    if ((!list || !list.length) && typeof d.elementFromPoint === 'function') {
      try { var single = d.elementFromPoint(px, py); if (single) list = [single]; } catch (e2) {}
    }
    if (list && list.length) {
      for (var i = 0; i < list.length; i++) {
        var hit = classifyElementZone(list[i]);
        if (hit) return hit;
      }
    }
    return { zone: 'page-prose', el: null, surfaceId: 'page-annot' };
  }
  function setActiveSurface(surfaceId, zone, el) {
    if (!surfaceId) { activeSurface = null; return null; }
    activeSurface = { surfaceId: String(surfaceId), zone: String(zone || 'page-prose'), el: el || null, updatedAt: nowMs() };
    surfaceRevision++;
    emit('active-surface-change', getActiveSurface());
    return getActiveSurface();
  }
  function getActiveSurface() {
    if (!activeSurface) return null;
    if (activeSurface.el && (!isElConnected(activeSurface.el) || closestEl(activeSurface.el, '[hidden]'))) { activeSurface = null; return null; }
    return { surfaceId: activeSurface.surfaceId, zone: activeSurface.zone, el: activeSurface.el, updatedAt: activeSurface.updatedAt };
  }
  function resolveTargetSurface(x, y) {
    var hasXY = isFinite(Number(x)) && isFinite(Number(y));
    if (hasXY || (isFinite(lastPointer.x) && isFinite(lastPointer.y))) {
      var hit = hitTestSurface(hasXY ? x : lastPointer.x, hasXY ? y : lastPointer.y);
      if (hit && hit.zone !== 'toolbar') return hit;
    }
    var active = getActiveSurface();
    return active ? { zone: active.zone, el: active.el, surfaceId: active.surfaceId } : { zone: 'page-prose', el: null, surfaceId: 'page-annot' };
  }
  function registerSurfaceAdapter(surfaceId, adapter) {
    if (!surfaceId || !adapter || typeof adapter !== 'object') return false;
    surfaceAdapters[String(surfaceId)] = adapter;
    return true;
  }
  function unregisterSurfaceAdapter(surfaceId) {
    var k = String(surfaceId || '');
    if (!Object.prototype.hasOwnProperty.call(surfaceAdapters, k)) return false;
    delete surfaceAdapters[k];
    return true;
  }
  function getSurfaceAdapter(surfaceId) {
    var k = String(surfaceId || ''), ad = surfaceAdapters[k] || null;
    if (ad && ad.el && !isElConnected(ad.el)) { delete surfaceAdapters[k]; return null; }
    return ad;
  }
  function listSurfaceAdapters() {
    var out = [], keys = Object.keys(surfaceAdapters);
    for (var i = 0; i < keys.length; i++) if (getSurfaceAdapter(keys[i])) out.push(keys[i]);
    return out;
  }

  /* ---------------- 3b. 统一橡皮光圈与全表面跨区连续擦除协调 ---------------- */
  var eraserRing = { el: null, visible: false, pressed: false, x: -99999, y: -99999, radius: 0, owner: null };
  function resolveEraserRadius(radius) {
    var n = Number(radius);
    if (!isFinite(n) || n <= 0) n = Number(brush.eraserRadius) || 14;
    return Math.round(clamp(n, 6, 44, 14));
  }
  function ensureEraserRingEl() {
    var d = doc();
    if (!d || !d.body) return null;
    if (eraserRing.el && isElConnected(eraserRing.el)) return eraserRing.el;
    var el = (d.getElementById && d.getElementById('scratchpadEraserRing')) || null;
    if (!el) {
      if (global.UI && typeof UI.h === 'function') {
        el = UI.h('div#scratchpadEraserRing.scratchpad-eraser-ring', { hidden: true, 'aria-hidden': 'true' });
      } else if (typeof d.createElement === 'function') {
        el = d.createElement('div');
        el.id = 'scratchpadEraserRing';
        el.className = 'scratchpad-eraser-ring';
        el.hidden = true;
        if (el.setAttribute) { el.setAttribute('hidden', ''); el.setAttribute('aria-hidden', 'true'); }
      }
    }
    if (!el) return null;
    if (!el.parentNode) d.body.appendChild(el);
    eraserRing.el = el;
    eraserRing.radius = 0;
    return el;
  }
  function syncEraserRingSize(radius) {
    var el = eraserRing.el;
    if (!el || !isElConnected(el) || !el.style) return;
    var r = resolveEraserRadius(radius);
    if (eraserRing.radius === r) return;
    eraserRing.radius = r;
    var diam = r * 2;
    el.style.width = diam + 'px';
    el.style.height = diam + 'px';
    el.style.margin = (-r) + 'px 0 0 ' + (-r) + 'px';
  }
  function showEraserRing(cx, cy, pressed, radius, owner) {
    var nx = Number(cx), ny = Number(cy);
    if (!isFinite(nx) || !isFinite(ny)) return;
    var el = ensureEraserRingEl();
    if (!el) return;
    syncEraserRingSize(radius);
    if (owner !== undefined) eraserRing.owner = owner;
    var rx = Math.round(nx), ry = Math.round(ny), p = !!pressed;
    if (!eraserRing.visible || el.hidden) {
      eraserRing.visible = true;
      el.hidden = false;
      if (el.removeAttribute) el.removeAttribute('hidden');
    }
    if (eraserRing.pressed !== p) {
      eraserRing.pressed = p;
      if (el.classList) el.classList.toggle('is-active', p);
    }
    if (eraserRing.x !== rx || eraserRing.y !== ry) {
      eraserRing.x = rx; eraserRing.y = ry;
      if (el.style) el.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
    }
  }
  function hideEraserRing(owner) {
    if (owner !== undefined && eraserRing.owner !== owner) {
      if (!(eraserRing.owner && eraserRing.owner.nodeType === 1 && !isElConnected(eraserRing.owner))) return;
    }
    var el = eraserRing.el;
    if (!el) {
      var d = doc();
      el = (d && d.getElementById) ? d.getElementById('scratchpadEraserRing') : null;
      if (el) eraserRing.el = el;
    }
    if (el) {
      if (eraserRing.visible || !el.hidden) {
        el.hidden = true;
        if (el.setAttribute) el.setAttribute('hidden', '');
      }
      if (el.classList) el.classList.remove('is-active');
    }
    eraserRing.visible = false;
    eraserRing.pressed = false;
    eraserRing.owner = null;
  }
  var hoverSyncHandler = null;
  function registerHoverSync(fn) { hoverSyncHandler = typeof fn === 'function' ? fn : null; }
  function syncEraserHover(cx, cy, radius, fallbackOwner) {
    var nx = Number(cx), ny = Number(cy);
    if (!isFinite(nx) || !isFinite(ny)) { hideEraserRing(); return false; }
    var rad = resolveEraserRadius(radius);
    if (hoverSyncHandler) {
      try { if (hoverSyncHandler(nx, ny, rad) === true) return true; } catch (e) {}
    }
    var d = doc(), el = null, hasHitApi = false;
    if (d && typeof d.elementsFromPoint === 'function') {
      hasHitApi = true;
      try {
        var list = d.elementsFromPoint(nx, ny) || [];
        for (var i = 0; i < list.length; i++) {
          if (list[i] && !matchesSel(list[i], PASSTHROUGH_SEL)) { el = list[i]; break; }
        }
      } catch (e2) {}
    } else if (d && typeof d.elementFromPoint === 'function') {
      hasHitApi = true;
      try { el = d.elementFromPoint(nx, ny); } catch (e3) {}
    }
    if (el && el.nodeType === 1 && el.classList && el.classList.contains('is-eraser')) {
      showEraserRing(nx, ny, false, rad, el);
      return true;
    }
    if (!hasHitApi && fallbackOwner) {
      showEraserRing(nx, ny, false, rad, fallbackOwner);
      return true;
    }
    hideEraserRing();
    return false;
  }

  function beginCrossErase(sourceSurfaceId, opts) {
    var srcId = String(sourceSurfaceId || '');
    var srcAdapter = srcId ? getSurfaceAdapter(srcId) : null;
    var ids = listSurfaceAdapters(), seen = [], peers = [];
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      if (id === srcId) continue;
      var ad = getSurfaceAdapter(id);
      if (!ad || ad === srcAdapter || seen.indexOf(ad) >= 0) continue;
      if (typeof ad.eraseAtViewportPoint !== 'function') continue;
      seen.push(ad);
      peers.push({ id: id, adapter: ad, started: false, refused: false });
    }
    return { sourceId: srcId, opts: opts || {}, peers: peers, ended: false };
  }
  function stepCrossErase(token, x, y, prevX, prevY, radius, stepOpts) {
    if (!token || token.ended) return false;
    var nx = Number(x), ny = Number(y);
    if (!isFinite(nx) || !isFinite(ny)) return false;
    var px = isFinite(Number(prevX)) ? Number(prevX) : nx;
    var py = isFinite(Number(prevY)) ? Number(prevY) : ny;
    var rad = resolveEraserRadius(radius);
    var onlyOverlay = !!(stepOpts && stepOpts.onlyOverlay);
    var anyHit = false, peers = token.peers || [];
    for (var i = 0; i < peers.length; i++) {
      var p = peers[i];
      if (p.refused) continue;
      if (onlyOverlay && p.id !== 'page-annot' && p.id !== 'dual-stem') continue;
      if (p.adapter.el && !isElConnected(p.adapter.el)) { p.refused = true; continue; }
      if (!p.started) {
        if (typeof p.adapter.beginCrossErase === 'function') {
          var ok = false;
          try { ok = !!p.adapter.beginCrossErase(token.opts); } catch (e) {}
          if (!ok) { p.refused = true; continue; }
        }
        p.started = true;
      }
      var hit = false;
      try { hit = !!p.adapter.eraseAtViewportPoint(nx, ny, px, py, rad, token.opts); } catch (e2) {}
      if (hit) anyHit = true;
    }
    return anyHit;
  }
  function endCrossErase(token) {
    if (!token || token.ended) return false;
    token.ended = true;
    var anyCommitted = false, peers = token.peers || [];
    for (var i = 0; i < peers.length; i++) {
      var p = peers[i];
      if (p.started && typeof p.adapter.endCrossErase === 'function') {
        try { if (p.adapter.endCrossErase()) anyCommitted = true; } catch (e) {}
      }
    }
    token.peers = [];
    return anyCommitted;
  }

  /* ---------------- 4. 标准化上下文键与幂等生命周期承接 ---------------- */
  var currentContext = null, inRouteRender = false, renderedTickSig = '';

  function isStudyPage(page) {
    var p = page !== undefined ? String(page || '') : ((global.App && typeof App.current === 'function') ? String(App.current() || '') : '');
    return !!STUDY_PAGES[p];
  }
  function subjectLabel(sid) {
    return (global.Subjects && Subjects.registry && Subjects.registry[sid] && Subjects.registry[sid].name) || '';
  }
  function makeCtx(page, key, baseKey, title, subject, stage, subId, isStudy) {
    return { page: page, key: key, baseKey: baseKey, title: title, subject: subject, stage: stage || '', subId: subId || '', isStudyPage: !!isStudy };
  }
  function resolveContext(pageArg) {
    var page = pageArg !== undefined ? String(pageArg || '') : ((global.App && typeof App.current === 'function') ? String(App.current() || '') : '');
    var S = (global.Store && typeof Store.get === 'function') ? Store.get() : null;
    var ui = (S && S.ui && typeof S.ui === 'object') ? S.ui : {};
    var activeSubj = (global.Subjects && typeof Subjects.active === 'function') ? Subjects.active() : 'general';

    if ((page === 'courseStudy' || page === 'physicsStudy' || page === 'subjectStudy' || page === 'extracurricular') &&
        global.StudySupport && typeof StudySupport.current === 'function') {
      var cur = StudySupport.current();
      if (cur && cur.key) {
        var base = String(cur.key), stage = cur.stage ? String(cur.stage) : '';
        var ex = (stage === 'examples' && typeof cur.example === 'number') ? (':ex' + cur.example) : '';
        var sn = subjectLabel(cur.subject);
        return makeCtx(page, stage ? (base + ':stage:' + stage + ex) : base, base, sn ? (sn + ' · ' + (cur.title || cur.id)) : (cur.title || cur.id || '当前课程'), cur.subject || activeSubj, stage, ex ? String(cur.example) : '', true);
      }
    }
    if (page === 'courseStudy') {
      var cid = String(ui.contentContext || 'K:GRAM-0001');
      return makeCtx(page, 'english:' + cid, 'english:' + cid, '英语课程', 'english', '', cid, true);
    }
    if (page === 'physicsStudy' || page === 'subjectStudy') {
      var subj = page === 'physicsStudy' ? 'physics' : (ui.studySubject || activeSubj);
      var lid = (subj === 'physics' ? ui.physicsLesson : (ui.subjectLessons && ui.subjectLessons[subj])) || 'default';
      return makeCtx(page, subj + ':' + lid, subj + ':' + lid, (subjectLabel(subj) || subj) + ' · 课程', subj, '', String(lid), true);
    }
    if (page === 'extracurricular') {
      var ecId = (global.Pages && Pages.extracurricular && typeof Pages.extracurricular.activeLessonId === 'function') ? (Pages.extracurricular.activeLessonId() || 'index') : 'index';
      return makeCtx(page, 'extracurricular:' + ecId, 'extracurricular:' + ecId, '课外拓展', 'extracurricular', '', String(ecId), true);
    }
    if (page === 'topicTest') {
      var tt = (ui.topicTest && typeof ui.topicTest === 'object') ? ui.topicTest : {};
      var tSubj = tt.subject || activeSubj || 'general', runId = tt.runId || tt.id || '';
      var tSub = runId ? String(runId) : (String(tSubj) + ':' + String(tt.mode || 'topic') + ':' + String(tt.chapterId || 'all'));
      return makeCtx(page, 'topicTest:' + tSub, 'topicTest:' + (runId ? String(runId) : String(tSubj)), (subjectLabel(tSubj) || '综合') + ' · 专题测试', tSubj, String(tt.mode || 'topic'), tSub, true);
    }
    if (page === 'paperStudy') {
      var pid = String(ui.paperId || 'default'), aid = String(ui.paperAttempt || '');
      var paper = (global.Papers && typeof Papers.get === 'function') ? Papers.get(pid) : null;
      return makeCtx(page, aid ? ('paper:' + pid + ':attempt:' + aid) : ('paper:' + pid), 'paper:' + pid, (paper && paper.title) ? ('试卷 · ' + paper.title) : '试卷练习', (paper && paper.subject) || activeSubj, aid ? 'attempt' : 'paper', aid || pid, true);
    }
    if (page === 'lesson') {
      var day = String(global.__lessonDay || ui.lessonDay || '1'), curL = global.__lessonCur || {};
      var lObj = (global.Lesson && typeof Lesson.getLesson === 'function') ? Lesson.getLesson(day) : null;
      var taskId = String(global.__reviewTask || curL.taskId || ui.scheduledEnglishTask || (lObj && lObj.cursor && lObj.cursor.taskId) || '');
      var stepId = String(curL.stepId || (lObj && lObj.cursor && lObj.cursor.stepId) || '');
      return makeCtx(page, 'english:lesson:' + day + (taskId ? (':t:' + taskId) : '') + (stepId ? (':s:' + stepId) : ''), 'english:lesson:' + day, '英语课程 · 第 ' + day + ' 天', 'english', taskId, stepId, true);
    }
    if (page === 'remediationStudy') {
      var rid = String(ui.remediationId || 'default');
      return makeCtx(page, 'remediation:' + rid, 'remediation:' + rid, '错题补习', ui.studySubject || activeSubj, 'remediation', rid, true);
    }
    if (page === 'physicsCheck') {
      var pcId = String(ui.physicsCheck || 'default');
      return makeCtx(page, 'physicsCheck:' + pcId, 'physicsCheck:' + pcId, '物理 · 独立检测', 'physics', 'check', pcId, true);
    }
    if (page === 'chineseWorkbench' || page === 'chinese-workbench') {
      var cwb = (global.Pages && Pages.chineseWorkbench && typeof Pages.chineseWorkbench.getContextInfo === 'function') ? Pages.chineseWorkbench.getContextInfo() : null;
      var sec = (cwb && cwb.section) ? String(cwb.section) : 'default';
      var item = (cwb && cwb.itemId) ? String(cwb.itemId) : ((S && S.chineseWorkbench && S.chineseWorkbench.activeSliceId) ? String(S.chineseWorkbench.activeSliceId) : 'default');
      return makeCtx(page, 'chineseWorkbench:' + sec + ':' + item, 'chineseWorkbench:' + sec + ':' + item, '语文训练 · ' + ((cwb && cwb.title) || item), 'chinese', sec, item, true);
    }
    if (page === 'englishCompletion' || page === 'scienceCompletion' || page === 'remediationCompletion') {
      var co = ui[page] && typeof ui[page] === 'object' ? ui[page] : {};
      var cSubj = co.subject || (page === 'englishCompletion' ? 'english' : activeSubj), cId = String(co.id || co.key || 'default');
      return makeCtx(page, page + ':' + cSubj + ':' + cId, page + ':' + cSubj + ':' + cId, '学习复盘', cSubj, 'completion', cId, true);
    }
    return makeCtx(page, page ? ('page:' + page) : 'general', 'general', '通用草稿本', activeSubj, '', '', !!STUDY_PAGES[page]);
  }
  function getCurrentContext() { return currentContext ? Object.assign({}, currentContext) : resolveContext(); }
  function resetTickGuardLater() {
    if (typeof Promise === 'function') Promise.resolve().then(function () { renderedTickSig = ''; });
    else if (typeof global.setTimeout === 'function') global.setTimeout(function () { renderedTickSig = ''; }, 0);
    else renderedTickSig = '';
  }
  function onRouteRendered(page, opts) {
    var options = opts || {}, nextCtx = resolveContext(page), sig = nextCtx.page + '|' + nextCtx.key;
    if (inRouteRender) return { kind: 'skipped-reentrant', context: nextCtx };
    if (!options.force && renderedTickSig && renderedTickSig === sig) return { kind: 'skipped-duplicate', context: nextCtx };
    inRouteRender = true; renderedTickSig = sig; resetTickGuardLater();
    var prevCtx = currentContext, kind = 'context-change';
    try {
      currentContext = nextCtx;
      if (prevCtx && prevCtx.page === nextCtx.page && prevCtx.key === nextCtx.key) {
        kind = 'layout-sync';
        emit('layout-sync', { page: nextCtx.page, prev: prevCtx, next: nextCtx, sameContext: true });
      } else if (!nextCtx.isStudyPage) {
        kind = 'route-leave';
        hideEraserRing();
        emit('route-leave', { page: nextCtx.page, prev: prevCtx, next: nextCtx });
        for (var i = 0; i < modalStack.length; i++) if (modalStack[i].suspendNav) modalStack[i].savedNavMode = 'scroll';
        if (navMode !== 'scroll') setNavMode('scroll', { reason: 'route-leave' });
        if (drawer !== 'none') setDrawer('none', { reason: 'route-leave' });
        if (annotBarOpen) setAnnotBarOpen(false, { reason: 'route-leave' });
        activeSurface = null;
      } else {
        var samePage = !!(prevCtx && prevCtx.page === nextCtx.page);
        if (!samePage && navMode === 'lookup-select') setNavMode('scroll', { reason: 'page-switch' });
        kind = 'context-change';
        emit('context-change', { page: nextCtx.page, prev: prevCtx, next: nextCtx, samePage: samePage });
      }
    } finally { inRouteRender = false; }
    return { kind: kind, prev: prevCtx, next: nextCtx };
  }

  /* ---------------- 5. 浮层阻挡检测、ESC 栈与单一捕获级按键分发 ---------------- */
  var overlays = [], escHandlers = [], keyHandlers = { keydown: [], keyup: [] };

  function upsertPri(list, id, priority, fn) {
    var key = String(id || ''), pri = Number(priority) || 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === key) { list[i].priority = pri; list[i].fn = fn; list.sort(function (a, b) { return b.priority - a.priority; }); return true; }
    }
    list.push({ id: key, priority: pri, fn: fn });
    list.sort(function (a, b) { return b.priority - a.priority; });
    return true;
  }
  function removePri(list, id) {
    var key = String(id || '');
    for (var i = 0; i < list.length; i++) { if (list[i].id === key) { list.splice(i, 1); return true; } }
    return false;
  }
  function registerOverlay(id, priority, checkerFn) { return (id && typeof checkerFn === 'function') ? upsertPri(overlays, id, priority, checkerFn) : false; }
  function unregisterOverlay(id) { return removePri(overlays, id); }
  function getTopBlocker(excludeIds) {
    var ex = Object.create(null);
    if (typeof excludeIds === 'string') excludeIds.split(',').forEach(function (s) { s = s.trim(); if (s) ex[s] = true; });
    else if (Array.isArray(excludeIds)) excludeIds.forEach(function (s) { if (s) ex[String(s)] = true; });
    for (var i = 0; i < overlays.length; i++) {
      var item = overlays[i];
      if (ex[item.id]) continue;
      try { var res = item.fn(); if (res) return { id: item.id, priority: item.priority, detail: res === true ? item.id : res }; } catch (e) {}
    }
    return null;
  }
  function anyVisibleById(ids) {
    var d = doc();
    if (!d || !d.getElementById) return '';
    for (var i = 0; i < ids.length; i++) {
      var el = d.getElementById(ids[i]);
      if (el && !isHiddenEl(el)) return ids[i];
    }
    return '';
  }
  function registerDefaultOverlays() {
    registerOverlay('modal', 100, function () { return !!anyVisibleById(['modalBack']); });
    registerOverlay('lightbox', 95, function () {
      if (global.HandwritingPadDual && typeof HandwritingPadDual.isLightboxOpen === 'function' && HandwritingPadDual.isLightboxOpen()) return 'hw-lightbox';
      if (global.DoubtAnnotator && typeof DoubtAnnotator.isLightboxOpen === 'function' && DoubtAnnotator.isLightboxOpen()) return 'doubt-lightbox';
      if (global.PhysicsUI && typeof PhysicsUI.isLightboxOpen === 'function' && PhysicsUI.isLightboxOpen()) return 'figure-lightbox';
      var byId = anyVisibleById(['lessonFigureLightbox', 'hwImageLightbox', 'doubtImageLightbox']);
      if (byId) return byId;
      var d = doc();
      if (d && typeof d.querySelector === 'function') {
        var lb = d.querySelector('.hw-img-lightbox:not([hidden]),.hw-lightbox:not([hidden]),.doubt-img-lightbox:not([hidden])');
        if (lb && !isHiddenEl(lb)) return 'dom-lightbox';
      }
      return false;
    });
    registerOverlay('focus-welcome', 90, function () { return !!(global.FocusMode && typeof FocusMode.isWelcomeOpen === 'function' && FocusMode.isWelcomeOpen()); });
    registerOverlay('focus-paused', 88, function () { return !!(global.FocusMode && typeof FocusMode.isPaused === 'function' && FocusMode.isPaused()); });
    registerOverlay('doubt-capture', 80, function () {
      if (global.DoubtAnnotator && typeof DoubtAnnotator.isActive === 'function' && DoubtAnnotator.isActive()) return true;
      return anyVisibleById(['doubtRegionOverlay', 'doubtCapturePopover', 'doubtDetailPopover']) || false;
    });
    registerOverlay('word-lookup', 70, function () {
      return !!(global.WordLookup && ((typeof WordLookup.isOpen === 'function' && WordLookup.isOpen()) || (typeof WordLookup.hasSelBar === 'function' && WordLookup.hasSelBar())));
    });
    registerOverlay('study-assist', 60, function () {
      return drawer === 'study-assist' || !!(global.StudyAssist && ((typeof StudyAssist.isOpen === 'function' && StudyAssist.isOpen()) || (typeof StudyAssist.hasPopup === 'function' && StudyAssist.hasPopup())));
    });
    registerOverlay('scratchpad', 50, function () { return drawer === 'scratchpad' || !!anyVisibleById(['scratchpadPanel']); });
  }
  function registerEsc(id, priority, fn) { return (id && typeof fn === 'function') ? upsertPri(escHandlers, id, priority, fn) : false; }
  function unregisterEsc(id) { return removePri(escHandlers, id); }
  function registerKeyHandler(id, priority, phase, fn) {
    if (typeof phase === 'function' && fn === undefined) { fn = phase; phase = 'keydown'; }
    if (!id || typeof fn !== 'function') return false;
    return upsertPri(keyHandlers[phase === 'keyup' ? 'keyup' : 'keydown'], id, priority, fn);
  }
  function unregisterKeyHandler(id, phase) {
    if (!phase) return removePri(keyHandlers.keydown, id) || removePri(keyHandlers.keyup, id);
    return removePri(keyHandlers[phase === 'keyup' ? 'keyup' : 'keydown'], id);
  }
  function dispatchKeyEvent(phase, e) {
    if (!e || e.defaultPrevented) return;
    var d = doc(), ae = d && d.activeElement ? d.activeElement : null;
    var inEditable = isEditableElement(e.target) || isEditableElement(ae);
    /* 核心 IME 守卫：仅可编辑区拦截组合态，非输入区绝不拦 keyCode=229 */
    /* 组合态不接管输入。已经接住的按键必须放行松键清理，防止侧键卡在按下态。 */
    if (phase === 'keydown' && inEditable && (e.isComposing || e.keyCode === 229)) return;
    var ctx = { inEditable: inEditable, activeElement: ae, phase: phase };
    if (phase === 'keydown' && (e.code === 'Escape' || e.key === 'Escape' || e.keyCode === 27)) {
      var escSnap = escHandlers.slice();
      for (var i = 0; i < escSnap.length; i++) {
        try { if (escSnap[i].fn(e, ctx) === true) { stopEvent(e); return; } } catch (err) {}
      }
    }
    var list = keyHandlers[phase].slice();
    for (var j = 0; j < list.length; j++) {
      try { if (list[j].fn(e, ctx) === true) { stopEvent(e); return; } } catch (err2) {}
    }
  }

  /* ---------------- 6. 全局捕获监听与 PageLifecycle 对接 ---------------- */
  var boundDoc = null, viewportSeq = 0;
  function getViewportSeq() { return viewportSeq; }
  function onViewportChange() { viewportSeq++; }
  function onGlobalPointerTrack(e) { if (e) updatePointerPos(e.clientX, e.clientY, e.pointerType); }
  function onGlobalKeyDown(e) { dispatchKeyEvent('keydown', e); }
  function onGlobalKeyUp(e) { dispatchKeyEvent('keyup', e); }

  function bindGlobalListeners() {
    var d = doc();
    if (!d || typeof d.addEventListener !== 'function') return false;
    if (boundDoc === d) return true;
    unbindGlobalListeners();
    boundDoc = d;
    d.addEventListener('pointerdown', onGlobalPointerTrack, { capture: true, passive: true });
    d.addEventListener('pointermove', onGlobalPointerTrack, { capture: true, passive: true });
    d.addEventListener('scroll', onViewportChange, { capture: true, passive: true });
    d.addEventListener('keydown', onGlobalKeyDown, true);
    d.addEventListener('keyup', onGlobalKeyUp, true);
    return true;
  }
  function unbindGlobalListeners() {
    if (!boundDoc || typeof boundDoc.removeEventListener !== 'function') { boundDoc = null; return; }
    try { boundDoc.removeEventListener('pointerdown', onGlobalPointerTrack, true); } catch (e) {}
    try { boundDoc.removeEventListener('pointermove', onGlobalPointerTrack, true); } catch (e) {}
    try { boundDoc.removeEventListener('scroll', onViewportChange, true); } catch (e) {}
    try { boundDoc.removeEventListener('keydown', onGlobalKeyDown, true); } catch (e) {}
    try { boundDoc.removeEventListener('keyup', onGlobalKeyUp, true); } catch (e) {}
    boundDoc = null;
  }
  function pruneDisconnectedAdapters() {
    var keys = Object.keys(surfaceAdapters);
    for (var i = 0; i < keys.length; i++) {
      var ad = surfaceAdapters[keys[i]];
      if (ad && ad.el && !isElConnected(ad.el)) delete surfaceAdapters[keys[i]];
    }
    if (activeSurface && activeSurface.el && !isElConnected(activeSurface.el)) activeSurface = null;
  }

  registerDefaultOverlays();
  bindGlobalListeners();

  if (global.addEventListener) {
    global.addEventListener('blur', function () { hideEraserRing(); });
    global.addEventListener('resize', onViewportChange, { passive: true });
    global.addEventListener('scroll', onViewportChange, { passive: true });
  }

  if (global.PageLifecycle && typeof PageLifecycle.registerPageCleanup === 'function') {
    PageLifecycle.registerPageCleanup('ink-session', '*', function (nextPage) {
      pruneDisconnectedAdapters();
      hideEraserRing();
      if (!isStudyPage(nextPage) && navMode === 'lookup-select') setNavMode('scroll', { reason: 'page-cleanup' });
    });
  }

  global.InkSession = {
    STORAGE_KEY: STORAGE_KEY, STUDY_PAGES: STUDY_PAGES, COLORS: COLORS, SIZES: SIZES,
    getBrush: getBrush, setBrush: setBrush, setTool: setTool, toggleEraser: toggleEraser,
    cycleTool: cycleTool, adjustSize: adjustSize, getEffectiveTool: getEffectiveTool,
    getCanvasTool: getCanvasTool, selectCanvasTool: selectCanvasTool, usesClassroomPen: usesClassroomPen,
    resolveColorHex: resolveColorHex, sizeWidth: sizeWidth, isDarkTheme: isDarkTheme, isLampPaperMode: isLampPaperMode,
    getNavMode: getNavMode, setNavMode: setNavMode, isAnnotating: isAnnotating, isLookupHoldActive: isLookupHoldActive,
    getDrawer: getDrawer, setDrawer: setDrawer, isAnnotBarOpen: isAnnotBarOpen, setAnnotBarOpen: setAnnotBarOpen,
    pushModal: pushModal, popModal: popModal, hasModal: hasModal, getTopModal: getTopModal, getModalStack: getModalStack,
    updatePointerPos: updatePointerPos, getLastPointer: getLastPointer, hitTestSurface: hitTestSurface,
    setActiveSurface: setActiveSurface, getActiveSurface: getActiveSurface, resolveTargetSurface: resolveTargetSurface,
    getSurfaceRevision: function () { return surfaceRevision; },
    getViewportSeq: getViewportSeq,
    registerSurfaceAdapter: registerSurfaceAdapter, unregisterSurfaceAdapter: unregisterSurfaceAdapter,
    getSurfaceAdapter: getSurfaceAdapter, listSurfaceAdapters: listSurfaceAdapters,
    showEraserRing: showEraserRing, hideEraserRing: hideEraserRing, resolveEraserRadius: resolveEraserRadius,
    registerHoverSync: registerHoverSync, syncEraserHover: syncEraserHover,
    beginCrossErase: beginCrossErase, stepCrossErase: stepCrossErase, endCrossErase: endCrossErase,
    isStudyPage: isStudyPage, resolveContext: resolveContext, getCurrentContext: getCurrentContext, onRouteRendered: onRouteRendered,
    registerOverlay: registerOverlay, unregisterOverlay: unregisterOverlay, getTopBlocker: getTopBlocker,
    registerEsc: registerEsc, unregisterEsc: unregisterEsc,
    registerKeyHandler: registerKeyHandler, unregisterKeyHandler: unregisterKeyHandler, isEditableElement: isEditableElement,
    on: on, off: off, emit: emit, bindGlobalListeners: bindGlobalListeners, unbindGlobalListeners: unbindGlobalListeners
  };
})(typeof window !== 'undefined' ? window : this);
