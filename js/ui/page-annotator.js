/* ==========================================================================
   page-annotator.js — 页内透明批注表面（课程 + 答题题干 + 双栏左栏）
   --------------------------------------------------------------------------
   1. 接入 InkSession（navMode / annotBarOpen / brush / modalStack / surfaceAdapter
      / ESC 栈）与 InkEngine（双层脏区增量绘 + 0.25px 压感 + 防掌压 + 悬停自愈 +
      真实 setPointerCapture + 不可变落笔快照）。
   2. 100% 兼容 gk.scratchpad.annot.v1 与 ScratchpadAnchors，智能控件穿透。
   3. 原生支持双栏左栏 .hw-dual-stem（--z-ink-annot-canvas-dual + #pageAnnotDualSvg）。
   4. 吸顶/内滚零重建快路径（每锚点独立 <clipPath><rect> + <g transform>），
      ResizeObserver + transitionend + rAF 替代 420ms 轮询与全子树 MutationObserver。
   5. 左右跨画布不断笔连续擦除握手（beginCrossErase / eraseAtViewportPoint / endCrossErase）。
   严格 ES5 IIFE（仅 var / function），零外部依赖。
   ========================================================================== */
(function (global) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var ANNOT_STORAGE_KEY = 'gk.scratchpad.annot.v1';
  var LEGACY_PREFS_KEY = 'gk.scratchpad.prefs.v1';
  var UI_PREFS_KEY = 'gk.pageAnnot.ui.v1';
  var MAX_COURSES = 30, MAX_HISTORY = 80, ANNOT_IDLE_MS = 2600, ANNOT_WAKE_MARGIN = 56;
  var ANNOT_CAPS = ['pen', 'highlighter', 'line', 'arrow', 'rect', 'ellipse', 'eraser'];
  var ANNOT_DRAW_CAPS = ['pen', 'highlighter', 'line', 'arrow', 'rect', 'ellipse'];
  var COLORS = (global.InkSession && InkSession.COLORS) || [
    { id: 'ink', name: '墨色', light: '#1e2b29', dark: '#edf2ee' },
    { id: 'teal', name: '竹青', light: '#1c7866', dark: '#6bd3b8' },
    { id: 'red', name: '朱红', light: '#cf3e36', dark: '#f27c75' },
    { id: 'blue', name: '钴蓝', light: '#2864b4', dark: '#75b2ff' },
    { id: 'amber', name: '琥珀', light: '#d48617', dark: '#f4c158' }
  ];
  var SIZES = (global.InkSession && InkSession.SIZES) || [
    { id: 0, label: '细', width: 1.8, dot: 5 },
    { id: 1, label: '中', width: 3.0, dot: 8 },
    { id: 2, label: '粗', width: 5.2, dot: 12 }
  ];
  var TOOLS = [
    { id: 'pen', label: '钢笔', key: 'P', icon: 'pen' },
    { id: 'highlighter', label: '荧光笔', key: 'H', icon: 'highlighter' },
    { id: 'line', label: '直线（按住 Shift 对齐）', key: 'L', icon: 'line' },
    { id: 'arrow', label: '箭头（受力/光路/反应）', key: 'A', icon: 'arrow' },
    { id: 'rect', label: '矩形（按住 Shift 正方形）', key: 'R', icon: 'rect' },
    { id: 'ellipse', label: '圆形（按住 Shift 正圆）', key: 'O', icon: 'ellipse' },
    { id: 'eraser', label: '橡皮擦（碰笔整划擦除 · E 切回画笔 · 鼠标右键拖动临时擦除）', key: 'E', icon: 'eraser' }
  ];
  var FIGURE_SELECTOR = '.lesson-figure, .question-figure, .topic-figure, .teaching-diagram, .solid-geometry-figure, .physics-kinematics-figure, .ec-diagram-card';
  var EXAMPLE_SELECTOR = '.worked-example, .lesson-example';
  var SECTION_SELECTOR = '.lesson-part, .cwb-passage, .cwb-card, .cwb-article, .card, section';
  var CONTENT_ROOT_SELECTOR = '.unified-lesson-player, .science-reading, .teaching-sheet, .cwb-shell, .paper-study, .course-study, .library-page, .learning-focus';
  var INNER_SCROLL_SELECTOR = '.cwb-read-scroll, .cwb-pane-scroll, .cwb-rail-scroll, .cwb-sheet-subpage, .cwb-sheet-columns, .chinese-dual-left-body, .chinese-dual-right-body, .hw-dual-stem';
  var SCROLLABLE_HINT_SEL = INNER_SCROLL_SELECTOR + ', .question-stem-pane, .hw-dual-col-scroll, [data-ink-scrollable]';
  var INTERACTIVE_CONTROL_SEL = 'button, a[href], input, textarea, select, option, summary, label, [role="button"], [role="tab"], [role="menuitem"], [role="option"], [role="checkbox"], [role="radio"], [role="switch"], [contenteditable="true"], [contenteditable=""], .answer-option, .mcq-option, .choice-item, .option-item, .tab-btn, .nav-tab, .question-stem-dock, .question-split-toggle, .phy-hint-btn, .doubt-pin-tag, .lesson-outline-pill, .lesson-outline-drawer, .topbar, .sidebar, .focus-floating-bar, .tablet-annot-badge, .tablet-lookup-badge, .study-selection-menu, .wl-popover, .doubt-capture-popover, .doubt-detail-popover, #scratchpadAnnotBar, .scratchpad-annot-bar';
  var OTHER_INK_SURFACE_SEL = '#scratchpadPanel, .scratchpad-panel, .hw-pad-root, .hw-ime-root, .hw-dual-bar, .hw-dual-col-card, .study-assist-panel, #modalBack, .modal-back, #doubtRegionOverlay, .doubt-region-overlay, #hwImageLightbox, #doubtImageLightbox, #lessonFigureLightbox';
  var OTHER_INK_CANVAS_SEL = '#scratchpadCanvas, .scratchpad-canvas, .hw-canvas, [data-hw-canvas], .hw-ime-canvas';
  var STUDY_PAGES_FALLBACK = { courseStudy: 1, subjectStudy: 1, physicsStudy: 1, remediationStudy: 1, paperStudy: 1, topicTest: 1, physicsCheck: 1, chineseWorkbench: 1, 'chinese-workbench': 1, lesson: 1, extracurricular: 1 };

  /* ---------------- 基础工具与 InkSession 桥接 ---------------- */
  function doc() { return global.document || null; }
  function nowMs() { return Date.now ? Date.now() : (+new Date()); }
  function round1(n) { return Math.round(Number(n || 0) * 10) / 10; }
  function round4(n) { return Math.round(Number(n || 0) * 10000) / 10000; }
  function cloneStrokes(arr) { return JSON.parse(JSON.stringify(arr || [])); }
  function isElConnected(el) { return !!(el && el.isConnected !== false); }
  function hEl(spec, attrs, children) { return (global.UI && UI.h) ? UI.h(spec, attrs, children) : (doc() ? doc().createElement('div') : null); }
  function clearChildren(el) { if (!el) return; if (global.UI && UI.clear) UI.clear(el); else while (el.lastChild) el.removeChild(el.lastChild); }
  function setPressed(el, act) { if (!el) return; if (el.classList) el.classList.toggle('is-active', !!act); if (el.setAttribute) el.setAttribute('aria-pressed', act ? 'true' : 'false'); }
  function setBtnIcon(el, name) { if (!el || el._paIcon === name) return; el._paIcon = name; clearChildren(el); el.appendChild(svgIcon(name)); }
  function scheduleRaf(setSlot, fn) {
    if (typeof global.requestAnimationFrame !== 'function') { setSlot(null); fn(); return; }
    var fired = false, id = global.requestAnimationFrame(function () { fired = true; setSlot(null); fn(); });
    if (!fired && id != null) setSlot(id);
  }
  function isDarkTheme() {
    if (global.InkSession && InkSession.isDarkTheme) return InkSession.isDarkTheme();
    var r = doc() && doc().documentElement; return !!(r && r.getAttribute('data-theme') === 'dark' && r.getAttribute('data-dark-paper') !== 'lamp');
  }
  function isLampPaperMode() {
    if (global.InkSession && InkSession.isLampPaperMode) return InkSession.isLampPaperMode();
    var r = doc() && doc().documentElement; return !!(r && r.getAttribute('data-theme') === 'dark' && r.getAttribute('data-dark-paper') === 'lamp');
  }
  function resolveColorHex(cid, forceLight) {
    if (global.InkSession && InkSession.resolveColorHex) return InkSession.resolveColorHex(cid, forceLight);
    var dark = forceLight ? false : isDarkTheme();
    for (var i = 0; i < COLORS.length; i++) if (COLORS[i].id === cid) return dark ? COLORS[i].dark : COLORS[i].light;
    return dark ? COLORS[0].dark : COLORS[0].light;
  }
  function matchesSel(el, sel) {
    if (!el || el.nodeType !== 1) return false;
    if (typeof el.matches === 'function') { try { return el.matches(sel); } catch (e) {} }
    var parts = String(sel || '').split(',');
    for (var i = 0; i < parts.length; i++) {
      var tk = parts[i].trim(); if (!tk) continue;
      if (tk.charAt(0) === '#') { if (el.id === tk.slice(1)) return true; }
      else if (tk.charAt(0) === '.') { if (el.classList && el.classList.contains(tk.slice(1))) return true; }
      else if (tk.charAt(0) === '[') {
        var m = /^\[([^=\]]+)(?:=["']?([^"'\]]*)["']?)?\]$/.exec(tk);
        if (m && el.getAttribute) { var v = el.getAttribute(m[1]); if (v !== null && (m[2] === undefined || v === m[2])) return true; }
      } else if (el.tagName && el.tagName.toLowerCase() === tk.toLowerCase()) return true;
    }
    return false;
  }
  function closestEl(el, sel, stopAt) {
    for (var cur = el; cur && cur.nodeType === 1; cur = cur.parentElement || cur.parentNode) {
      if (matchesSel(cur, sel)) return cur;
      if (stopAt && cur === stopAt) break;
    }
    return null;
  }
  function blurActiveElement() { var d = doc(), ae = d && d.activeElement; if (ae && ae !== d.body && ae !== d.documentElement && ae.blur) try { ae.blur(); } catch (e) {} }
  function blurOnMouseClick(btn, ev) { if (btn && ev && ev.detail > 0 && btn.blur) try { btn.blur(); } catch (e) {} }
  function inPaddedBox(px, py, nx, ny, box, pad) {
    var r = box.right !== undefined ? box.right : (box.left + box.width);
    var b = box.bottom !== undefined ? box.bottom : (box.top + box.height);
    return Math.max(px, nx) >= box.left - pad && Math.min(px, nx) <= r + pad && Math.max(py, ny) >= box.top - pad && Math.min(py, ny) <= b + pad;
  }

  var fbNavMode = 'scroll', fbBarOpen = false;
  var fbBrush = { tool: 'pen', lastDrawTool: 'pen', color: 'ink', size: 1, sizeWidth: 3.0, highlighterSize: 15.6, eraserRadius: 14, eraserMode: 'stroke' };
  function getNavMode() { return (global.InkSession && InkSession.getNavMode) ? InkSession.getNavMode() : fbNavMode; }
  function setNavMode(mode, opts) { if (global.InkSession && InkSession.setNavMode) return InkSession.setNavMode(mode, opts); fbNavMode = mode; onNavModeChanged(); return fbNavMode; }
  function isAnnotBarOpen() { return (global.InkSession && InkSession.isAnnotBarOpen) ? InkSession.isAnnotBarOpen() : fbBarOpen; }
  function setAnnotBarOpenState(open, opts) { if (global.InkSession && InkSession.setAnnotBarOpen) return InkSession.setAnnotBarOpen(open, opts); fbBarOpen = !!open; onAnnotBarChanged(); return fbBarOpen; }
  function getBrush() { return (global.InkSession && InkSession.getBrush) ? InkSession.getBrush() : Object.assign({}, fbBrush); }
  function setBrush(patch, opts) {
    if (global.InkSession && InkSession.setBrush) return InkSession.setBrush(patch, opts);
    if (patch && typeof patch === 'object') {
      if (patch.tool) { fbBrush.tool = patch.tool; if (ANNOT_DRAW_CAPS.indexOf(patch.tool) >= 0) fbBrush.lastDrawTool = patch.tool; }
      if (patch.color) fbBrush.color = patch.color;
      if (patch.size === 0 || patch.size === 1 || patch.size === 2) { fbBrush.size = patch.size; fbBrush.sizeWidth = (SIZES[patch.size] || SIZES[1]).width; }
    }
    onBrushChanged({ brush: getBrush(), opts: opts || {} }); return getBrush();
  }
  function getEffectiveAnnotTool() {
    var nm = getNavMode(); if (nm === 'annot-eraser') return 'eraser';
    var caps = nm === 'annot-pen' ? ANNOT_DRAW_CAPS : ANNOT_CAPS;
    return (global.InkSession && InkSession.getEffectiveTool) ? InkSession.getEffectiveTool(caps) : (caps.indexOf(fbBrush.tool) >= 0 ? fbBrush.tool : (fbBrush.lastDrawTool || 'pen'));
  }
  function isAnnotating() { var nm = getNavMode(); return nm === 'annot-pen' || nm === 'annot-eraser'; }
  function isQuickAnnotActive() { return !!tempStrokeSession; }
  function getAnnotMode() { return (isQuickAnnotActive() || (isAnnotating() && !spaceHoldActive)) ? 'draw' : (isAnnotBarOpen() ? 'passthrough' : 'off'); }
  function setPageActiveSurface(dualOn) {
    if (global.InkSession && InkSession.setActiveSurface) InkSession.setActiveSurface(dualOn ? 'dual-stem' : 'page-annot', dualOn ? 'dual-stem' : 'page-prose', annotCanvasEl);
  }

  /* ---------------- UI 偏好持久化与状态声明 ---------------- */
  function loadUiPrefs() {
    var p = { annotVisible: true, annotBarPos: null, annotBarCollapsed: false }, st = global.localStorage, parsed = null;
    if (!st) return p;
    try { parsed = JSON.parse(st.getItem(UI_PREFS_KEY) || st.getItem(LEGACY_PREFS_KEY) || 'null'); } catch (e) {}
    if (!parsed || typeof parsed !== 'object') return p;
    if (typeof parsed.annotVisible === 'boolean') p.annotVisible = parsed.annotVisible;
    if (typeof parsed.annotBarCollapsed === 'boolean') p.annotBarCollapsed = parsed.annotBarCollapsed;
    if (parsed.annotBarPos && isFinite(Number(parsed.annotBarPos.x)) && isFinite(Number(parsed.annotBarPos.y))) {
      p.annotBarPos = { x: Math.round(Number(parsed.annotBarPos.x)), y: Math.round(Number(parsed.annotBarPos.y)) };
    }
    return p;
  }
  var uiPrefs = loadUiPrefs();
  function saveUiPrefs() {
    var st = global.localStorage; if (!st) return;
    var snap = { annotVisible: !!uiPrefs.annotVisible, annotBarPos: uiPrefs.annotBarPos, annotBarCollapsed: !!uiPrefs.annotBarCollapsed };
    try { st.setItem(UI_PREFS_KEY, JSON.stringify(snap)); } catch (e) {}
    try { var prev = JSON.parse(st.getItem(LEGACY_PREFS_KEY) || '{}'); st.setItem(LEGACY_PREFS_KEY, JSON.stringify(Object.assign(prev && typeof prev === 'object' ? prev : {}, snap))); } catch (e2) {}
  }

  var initialized = false, currentCtx = { page: '', key: 'general', baseKey: 'general', title: '通用草稿本', isStudyPage: false };
  var annotStrokes = [], annotUndoStack = [], annotRedoStack = [], annotSaveTimer = null, annotDirty = false;
  var storageBucketCache = Object.create(null), strokeBoundsMap = (typeof WeakMap === 'function') ? new WeakMap() : null;
  var annotCanvasEl = null, annotBarEl = null, eraserRingEl = null, hintEl = null, uiRefs = {}, annotBarBrushCache = null;
  var annotBounds = { left: 0, top: 0, width: 800, height: 600, dual: false, blocked: false }, annotBoundsReady = false;
  var annotCanvasW = 800, annotCanvasH = 600, annotCanvasDpr = 1;
  var liveRenderer = null, pointerCtrl = null, controlBypassActive = false, zeroHoverTap = null;
  var activeStroke = null, activeAnchor = null, activeFrame = null, activeDualState = null, activeLastClient = null, activeShiftKey = false;
  var localErase = null, extCrossErase = null, tempStrokeSession = null;
  var spaceHoldActive = false, spaceSavedNavMode = 'annot-pen', annotBarHover = false, annotBarDragging = false, cancelAnnotBarDrag = null;
  var annotIdleTimer = null, annotProximityRaf = null, annotProximityPt = null, hintRaf = null, hintTimer = null;
  var eraserRingState = { visible: false, pressed: false, x: -99999, y: -99999 };
  var lastEntryBtnSig = '', scrollSyncRaf = null, layoutSyncRaf = null, hasInnerScrollersInView = false, wheelTargetCache = { x: NaN, y: NaN, time: 0, el: null };
  var themeObserver = null, viewResizeObserver = null, viewChildObserver = null, viewObservedNode = null, viewObservedTargets = [];
  var viewLoadBoundNode = null, appTransitionBound = null, panelTransitionBound = null;

  function makeLayer(id, isDual) {
    return { id: id, isDual: !!isDual, el: null, updating: false, dirty: true, ready: false, lastSig: '', anchorMap: null, theme: '', strokeCount: 0, nodes: [], anchorGroups: null, defs: null, hasSticky: false, hasInnerScroll: false };
  }
  var mainSvgLayer = makeLayer('scratchpadAnnotSvg', false), dualSvgLayer = makeLayer('pageAnnotDualSvg', true);
  var renderApi = (global.ScratchpadRender && ScratchpadRender.create) ? ScratchpadRender.create({
    doc: doc, SVG_NS: SVG_NS, round1: round1, resolveColorHex: resolveColorHex, isDarkTheme: isDarkTheme, isLampPaperMode: isLampPaperMode, strokeBoundsMap: strokeBoundsMap
  }) : null;
  var anchorApi = (global.ScratchpadAnchors && ScratchpadAnchors.create) ? ScratchpadAnchors.create({
    doc: doc, matchesSel: matchesSel, closestEl: closestEl, round1: round1, round4: round4,
    CONTENT_ROOT_SELECTOR: CONTENT_ROOT_SELECTOR, EXAMPLE_SELECTOR: EXAMPLE_SELECTOR, FIGURE_SELECTOR: FIGURE_SELECTOR,
    INNER_SCROLL_SELECTOR: INNER_SCROLL_SELECTOR, SECTION_SELECTOR: SECTION_SELECTOR,
    getAnnotCanvas: function () { return annotCanvasEl; }, getAnnotBounds: function () { return annotBounds; },
    getAnnotCanvasSize: function () { return { w: annotCanvasW, h: annotCanvasH }; }, isViewObserverActive: function () { return !!viewChildObserver; }
  }) : null;
  function svgIcon(name) { return renderApi ? renderApi.svgIcon(name) : hEl('span'); }

  /* ---------------- 上下文与 gk.scratchpad.annot.v1 存储 ---------------- */
  function resolveCurrentContext(pageArg) {
    if (global.InkSession && InkSession.resolveContext) return InkSession.resolveContext(pageArg);
    var page = pageArg !== undefined ? String(pageArg || '') : ((global.App && App.current) ? String(App.current() || '') : '');
    var cur = (global.StudySupport && StudySupport.current) ? StudySupport.current() : null;
    if (cur && cur.key) return { page: page, key: String(cur.key), baseKey: String(cur.key), title: cur.title || cur.id || '当前课程', isStudyPage: true };
    return { page: page, key: page ? ('page:' + page) : 'general', baseKey: 'general', title: '通用草稿本', isStudyPage: !!STUDY_PAGES_FALLBACK[page] };
  }
  function sortByUpdated(courses, keys) {
    return keys.sort(function (a, b) { return String((courses[a] && courses[a].updatedAt) || '').localeCompare(String((courses[b] && courses[b].updatedAt) || '')); });
  }
  function readStorageBucket() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(ANNOT_STORAGE_KEY);
      if (!raw) { delete storageBucketCache[ANNOT_STORAGE_KEY]; return { version: 1, courses: {} }; }
      var c = storageBucketCache[ANNOT_STORAGE_KEY]; if (c && c.raw === raw && c.obj && c.obj.courses) return c.obj;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.courses || typeof parsed.courses !== 'object') { delete storageBucketCache[ANNOT_STORAGE_KEY]; return { version: 1, courses: {} }; }
      storageBucketCache[ANNOT_STORAGE_KEY] = { raw: raw, obj: parsed }; return parsed;
    } catch (e) { delete storageBucketCache[ANNOT_STORAGE_KEY]; return { version: 1, courses: {} }; }
  }
  function writeStorageBucket(rootObj, keepKey) {
    if (!global.localStorage) return false;
    var courses = rootObj.courses || {}, keys = Object.keys(courses);
    if (keys.length > MAX_COURSES) {
      sortByUpdated(courses, keys);
      for (var i = 0, rem = keys.length - MAX_COURSES; i < keys.length && rem > 0; i++) if (keys[i] !== keepKey) { delete courses[keys[i]]; rem--; }
    }
    for (var attempt = 0; attempt < 8; attempt++) {
      try {
        var s = JSON.stringify(rootObj); global.localStorage.setItem(ANNOT_STORAGE_KEY, s);
        storageBucketCache[ANNOT_STORAGE_KEY] = { raw: s, obj: rootObj }; return true;
      } catch (err) {
        var remK = Object.keys(courses).filter(function (k) { return k !== keepKey; });
        if (!remK.length) return false;
        delete courses[sortByUpdated(courses, remK)[0]];
      }
    }
    return false;
  }
  function resetSvgLayerState(layer) {
    layer.dirty = true; layer.ready = false; layer.lastSig = ''; layer.anchorMap = null;
    layer.theme = ''; layer.strokeCount = 0; layer.nodes = []; layer.anchorGroups = null; layer.defs = null; layer.hasSticky = false; layer.hasInnerScroll = false;
  }
  function inheritedEntry(courses, ctx) {
    var base = ctx.baseKey && ctx.baseKey !== ctx.key && courses[ctx.baseKey];
    return base && Array.isArray(base.strokes) && base.strokes.length ? base : null;
  }
  function loadCourseAnnotData(ctx) {
    var rootObj = readStorageBucket(), entry = rootObj.courses[ctx.key];
    /* 只有从未写过的阶段继承旧课批注。已擦空的阶段不能在重新打开后又读回旧笔迹。 */
    if (!entry || !Array.isArray(entry.strokes)) entry = inheritedEntry(rootObj.courses, ctx);
    annotStrokes = (entry && Array.isArray(entry.strokes) && entry.strokes.length)
      ? cloneStrokes(entry.strokes.filter(function (st) { return st && typeof st === 'object' && typeof st.tool === 'string'; })) : [];
    annotUndoStack = []; annotRedoStack = []; annotDirty = false; activeFrame = null;
    resetSvgLayerState(mainSvgLayer); resetSvgLayerState(dualSvgLayer);
  }
  function commitAnnotSave() {
    if (annotSaveTimer) { global.clearTimeout(annotSaveTimer); annotSaveTimer = null; }
    if (!currentCtx || !currentCtx.key) return true;
    var rootObj = readStorageBucket(), ok = true;
    if (!annotStrokes.length && !inheritedEntry(rootObj.courses, currentCtx)) {
      if (Object.prototype.hasOwnProperty.call(rootObj.courses, currentCtx.key)) { delete rootObj.courses[currentCtx.key]; ok = writeStorageBucket(rootObj, currentCtx.key); }
    } else {
      rootObj.courses[currentCtx.key] = { title: currentCtx.title || '', updatedAt: new Date().toISOString(), strokes: annotStrokes };
      ok = writeStorageBucket(rootObj, currentCtx.key);
    }
    annotDirty = !ok; syncEntryButtons(); return ok;
  }
  function isActivelyDrawing() { return !!((pointerCtrl && pointerCtrl.isActive()) || tempStrokeSession); }
  function scheduleAnnotSave() {
    annotDirty = true; syncEntryButtons();
    if (annotSaveTimer) global.clearTimeout(annotSaveTimer);
    var run = function () { annotSaveTimer = null; if (isActivelyDrawing()) { annotSaveTimer = global.setTimeout(run, 700); return; } commitAnnotSave(); };
    annotSaveTimer = global.setTimeout(run, 1000);
  }
  function flushPendingSave() {
    if (isActivelyDrawing()) endAllActiveInteractions();
    return (annotSaveTimer || annotDirty) ? commitAnnotSave() : true;
  }
  function syncContext(forceReload, pageArg) {
    var nextCtx = resolveCurrentContext(pageArg), changed = !currentCtx || currentCtx.key !== nextCtx.key, studyChanged = !currentCtx || currentCtx.isStudyPage !== nextCtx.isStudyPage;
    if (!changed && !forceReload && !studyChanged) { currentCtx = nextCtx; return false; }
    if (changed) { endAllActiveInteractions(); flushPendingSave(); currentCtx = nextCtx; loadCourseAnnotData(currentCtx); }
    else { currentCtx = nextCtx; if (forceReload) loadCourseAnnotData(currentCtx); }
    if (!currentCtx.isStudyPage) {
      spaceHoldActive = false; clearAnnotIdle();
      if (isAnnotBarOpen()) setAnnotBarOpenState(false, { reason: 'non-study-page' });
      if (isAnnotating()) setNavMode('scroll', { reason: 'non-study-page' });
    }
    refreshAllUi(false); return changed;
  }

  /* ---------------- 视口/双栏边界计算与活动画布尺寸 ---------------- */
  function viewportWidth() { var d = doc(); return (d && d.documentElement && d.documentElement.clientWidth) || global.innerWidth || 1280; }
  function viewportHeight() { var d = doc(); return (d && d.documentElement && d.documentElement.clientHeight) || global.innerHeight || 800; }
  function sidebarRightEdge() {
    var d = doc(); if (!d || !d.querySelector || (d.body && d.body.classList && d.body.classList.contains('focus-mode-active'))) return 0;
    var sb = d.querySelector('.sidebar'), edge = (sb && sb.getBoundingClientRect) ? Math.round(sb.getBoundingClientRect().right) : 0;
    return edge > 0 && edge < viewportWidth() ? edge : 0;
  }
  function getDualState() {
    var ov = anchorApi ? anchorApi.findVisibleDualOverlay() : null, stem = (ov && anchorApi) ? anchorApi.findVisibleDualStem(ov) : null;
    var modalOn = !!(global.InkSession && InkSession.hasModal && InkSession.hasModal('hw-dual-desk'));
    return { active: !!(ov || modalOn), overlayEl: ov, stemEl: stem, questionId: (stem && anchorApi) ? anchorApi.resolveDualQuestionId(ov, stem) : '' };
  }
  function getOpenWbPanelRect() {
    var d = doc(), p = d && d.getElementById ? d.getElementById('scratchpadPanel') : null;
    if (!p || p.hidden || !p.getBoundingClientRect || (global.Scratchpad && Scratchpad.isOpen && !Scratchpad.isOpen())) return null;
    return p.getBoundingClientRect();
  }
  function computeAnnotOverlayBounds() {
    var d = doc(), vw = viewportWidth(), vh = viewportHeight(), dual = getDualState();
    if (dual.active) {
      var sr = (dual.stemEl && dual.stemEl.getBoundingClientRect) ? dual.stemEl.getBoundingClientRect() : null;
      if (sr && sr.width >= 20 && sr.height >= 20) {
        var dR = sr.right, prD = getOpenWbPanelRect();
        if (prD && prD.width > 0 && prD.left > sr.left + 80 && prD.left < dR) dR = prD.left;
        return { left: Math.max(0, Math.round(sr.left)), top: Math.max(0, Math.round(sr.top)), width: Math.max(40, Math.round(dR - sr.left)), height: Math.max(40, Math.round(sr.height)), dual: true, blocked: false };
      }
      return { left: 0, top: 0, width: 0, height: 0, dual: true, blocked: true };
    }
    var left = sidebarRightEdge(), top = 0, right = vw, bottom = vh;
    if (!(d && d.body && d.body.classList && d.body.classList.contains('focus-mode-active')) && d && d.querySelector) {
      var tbEl = d.querySelector('.topbar'), tb = tbEl && tbEl.getBoundingClientRect ? tbEl.getBoundingClientRect() : null;
      if (tb && tb.height > 0 && tb.bottom > 0 && tb.bottom < vh * 0.4) top = Math.max(top, Math.round(tb.bottom));
    }
    var pr = getOpenWbPanelRect(), spEl = d && d.getElementById ? d.getElementById('scratchpadPanel') : null;
    if (pr && spEl) {
      var isBot = !!(spEl.classList && spEl.classList.contains('is-dock-bottom'));
      if (isBot && pr.height > 0 && pr.top > top + 100) bottom = Math.min(bottom, Math.round(pr.top));
      else if (!isBot && pr.width > 0 && pr.left > left + 100) right = Math.min(right, Math.round(pr.left));
    }
    if (global.StudyAssist && StudyAssist.isOpen && StudyAssist.isOpen()) {
      var saEl = (d && d.getElementById && d.getElementById('studyAssistPanel')) || (d && d.querySelector && d.querySelector('.study-assist-panel'));
      var sar = saEl && saEl.getBoundingClientRect ? saEl.getBoundingClientRect() : null;
      if (sar && sar.width > 0 && sar.left > left + 120) right = Math.min(right, Math.round(sar.left));
    }
    return { left: Math.max(0, Math.round(left)), top: Math.max(0, Math.round(top)), width: Math.max(80, Math.round(right - left)), height: Math.max(80, Math.round(bottom - top)), dual: false, blocked: false };
  }
  function syncAnnotOverlayBounds() {
    if (!annotCanvasEl) return;
    var b = computeAnnotOverlayBounds();
    var chg = !annotBoundsReady || b.left !== annotBounds.left || b.top !== annotBounds.top || b.width !== annotBounds.width || b.height !== annotBounds.height || b.dual !== annotBounds.dual || b.blocked !== annotBounds.blocked;
    annotBounds = b; annotBoundsReady = true;
    if (chg) {
      annotCanvasEl.style.left = b.left + 'px'; annotCanvasEl.style.top = b.top + 'px';
      annotCanvasEl.style.width = b.width + 'px'; annotCanvasEl.style.height = b.height + 'px';
      if (annotCanvasEl.classList) annotCanvasEl.classList.toggle('is-dual-desk', !!b.dual);
      annotCanvasEl.style.zIndex = b.dual ? 'var(--z-ink-annot-canvas-dual, 150)' : '';
    }
    if (b.blocked || b.width < 1 || b.height < 1) return;
    var dpr = Math.min(2, Number(global.devicePixelRatio) || 1), pw = Math.round(b.width * dpr), ph = Math.round(b.height * dpr);
    if (annotCanvasW !== b.width || annotCanvasH !== b.height || annotCanvasDpr !== dpr || annotCanvasEl.width !== pw || annotCanvasEl.height !== ph) {
      annotCanvasW = b.width; annotCanvasH = b.height; annotCanvasDpr = dpr;
      if (liveRenderer) liveRenderer.resize(b.width, b.height, dpr); else { annotCanvasEl.width = pw; annotCanvasEl.height = ph; }
    }
  }
  function shouldShowAnnotLayer() { return !!(currentCtx && currentCtx.isStudyPage && (getAnnotMode() === 'draw' || (uiPrefs.annotVisible && (annotStrokes.length > 0 || activeStroke)))); }
  function invalidateLayoutCaches(keepGeom) { annotBoundsReady = false; if (anchorApi && !keepGeom) anchorApi.invalidateGeometryCache(); activeFrame = null; }

  /* ---------------- 静态矢量 SVG 渲染（普通 #view + 双栏 .hw-dual-overlay） ---------------- */
  function ensureSvgElement(layer, hostEl) {
    var d = doc(); if (!d || !d.createElementNS || !hostEl || !renderApi) return null;
    if (!layer.el) {
      var el = layer.el = d.createElementNS(SVG_NS, 'svg');
      el.id = layer.id; el.setAttribute('class', layer.isDual ? 'scratchpad-annot-svg is-dual-svg' : 'scratchpad-annot-svg');
      el.setAttribute('aria-hidden', 'true'); el.setAttribute('data-ink-passthrough', '1');
      if (layer.isDual) { el.style.position = 'absolute'; el.style.top = '0'; el.style.left = '0'; el.style.width = '100%'; el.style.height = '100%'; el.style.pointerEvents = 'none'; el.style.zIndex = '6'; el.style.overflow = 'hidden'; }
      el.hidden = true; if (el.setAttribute) el.setAttribute('hidden', '');
    }
    if (layer.el.parentNode !== hostEl) { layer.updating = true; try { hostEl.appendChild(layer.el); } finally { layer.updating = false; } layer.dirty = true; }
    return layer.el;
  }
  function clearAndHideSvg(layer) {
    if (layer.el && !layer.el.hidden) {
      layer.updating = true;
      try { if (renderApi) renderApi.clearSvgNode(layer.el); layer.el.hidden = true; if (layer.el.setAttribute) layer.el.setAttribute('hidden', ''); } finally { layer.updating = false; }
    }
    resetSvgLayerState(layer); layer.dirty = false; layer.ready = true;
  }
  function getAnchorResolveOpts(layer, dual) {
    if (!layer.isDual) return null;
    var ds = dual || getDualState();
    return (ds.active && ds.stemEl) ? { dualOverlayEl: ds.overlayEl, dualStemEl: ds.stemEl, dualQuestionId: ds.questionId } : null;
  }
  function resolveLayerHost(layer, dual) {
    var resolveOpts = getAnchorResolveOpts(layer, dual);
    var hostEl = layer.isDual ? (dual.active ? dual.overlayEl : null) : (anchorApi ? anchorApi.viewRootEl() : null);
    var ok = !!(currentCtx && currentCtx.isStudyPage && (uiPrefs.annotVisible || getAnnotMode() === 'draw') && annotStrokes.length > 0 && hostEl && hostEl.getBoundingClientRect && (!layer.isDual || resolveOpts));
    return ok ? { hostEl: hostEl, resolveOpts: resolveOpts } : null;
  }
  function buildSigFromMap(theme, count, anchorMap) {
    var parts = [theme, String(count)], seen = Object.create(null);
    if (anchorMap) for (var i = 0; i < annotStrokes.length; i++) {
      var cid = anchorApi.anchorCidOf(annotStrokes[i] && annotStrokes[i].anchor);
      if (!seen[cid]) { seen[cid] = true; if (Object.prototype.hasOwnProperty.call(anchorMap, cid)) parts.push(anchorMap[cid]); }
    }
    return parts.join(';');
  }
  function computeLayoutSignature(hostRect, cache, resolveOpts) {
    var theme = isDarkTheme() ? 'D' : 'L', parts = [theme, String(annotStrokes.length)];
    var anchorMap = Object.create(null), frames = Object.create(null), seen = Object.create(null), hasSticky = false, hasInnerScroll = false, visibleCount = 0;
    for (var i = 0; i < annotStrokes.length; i++) {
      var anc = annotStrokes[i] && annotStrokes[i].anchor, cid = anchorApi.anchorCidOf(anc), fr;
      if (seen[cid]) fr = frames[cid];
      else {
        seen[cid] = true; fr = anchorApi.resolveAnchorFrame(anc, cache, resolveOpts); frames[cid] = fr || null;
        if (fr) { if (fr.isSticky) hasSticky = true; if (fr.isInnerScroll) hasInnerScroll = true; }
        var seg = anchorApi.formatAnchorSigSeg(cid, fr, hostRect); anchorMap[cid] = seg; parts.push(seg);
      }
      if (fr) visibleCount++;
    }
    return { sig: parts.join(';'), theme: theme, anchorMap: anchorMap, frames: frames, hasSticky: hasSticky, hasInnerScroll: hasInnerScroll, visibleCount: visibleCount };
  }
  function renderSvgLayer(layer, forceRebuild, dualState) {
    if (!renderApi || !anchorApi) return false;
    var ctx = resolveLayerHost(layer, dualState || getDualState());
    if (!ctx) { clearAndHideSvg(layer); return true; }
    var svg = ensureSvgElement(layer, ctx.hostEl); if (!svg) { layer.ready = false; return false; }
    var hostRect = ctx.hostEl.getBoundingClientRect(), sigInfo = computeLayoutSignature(hostRect, Object.create(null), ctx.resolveOpts);
    layer.hasSticky = !!sigInfo.hasSticky; layer.hasInnerScroll = !!sigInfo.hasInnerScroll;
    if (!sigInfo.visibleCount) { clearAndHideSvg(layer); return true; }
    if (!forceRebuild && !layer.dirty && svg.parentNode === ctx.hostEl && !svg.hidden && sigInfo.sig === layer.lastSig) { layer.ready = true; return true; }
    /* 吸顶/内滚零重建快路径：仅原地更新每锚点 <clipPath><rect> 与 <g transform> */
    if (!forceRebuild && !layer.dirty && layer.ready && svg.parentNode === ctx.hostEl && !svg.hidden && layer.anchorGroups && layer.theme === sigInfo.theme && layer.strokeCount === annotStrokes.length) {
      var validFrames = Object.create(null), fKeys = Object.keys(sigInfo.frames), allMapped = true;
      for (var fk = 0; fk < fKeys.length; fk++) {
        if (sigInfo.frames[fKeys[fk]]) validFrames[fKeys[fk]] = sigInfo.frames[fKeys[fk]];
        else if (layer.anchorGroups[fKeys[fk]]) { allMapped = false; break; }
      }
      if (allMapped) {
        var shifted = false; layer.updating = true;
        try { shifted = renderApi.fastShiftAnchorSvgGroups(layer.anchorGroups, validFrames, hostRect); } finally { layer.updating = false; }
        if (shifted) { layer.lastSig = sigInfo.sig; layer.anchorMap = sigInfo.anchorMap; return true; }
      }
    }
    var d = doc(), frag = (d && d.createDocumentFragment) ? d.createDocumentFragment() : null;
    layer.updating = true;
    try {
      renderApi.clearSvgNode(svg);
      var anchorGroups = Object.create(null), defsRef = { el: null }, nextNodes = [], target = frag || svg;
      for (var i = 0; i < annotStrokes.length; i++) {
        var st = annotStrokes[i], cid = anchorApi.anchorCidOf(st.anchor), frame = sigInfo.frames[cid];
        var ps = frame ? anchorApi.projectStrokeToOrigin(st, frame, hostRect) : null;
        nextNodes.push(ps ? renderApi.appendStrokeToAnchorGroup(target, defsRef, anchorGroups, cid, ps, frame, hostRect) : null);
      }
      if (frag) svg.appendChild(frag);
      svg.hidden = false; if (svg.removeAttribute) svg.removeAttribute('hidden');
      layer.lastSig = sigInfo.sig; layer.anchorMap = sigInfo.anchorMap; layer.theme = sigInfo.theme; layer.strokeCount = annotStrokes.length;
      layer.nodes = nextNodes; layer.anchorGroups = anchorGroups; layer.defs = defsRef.el; layer.dirty = false; layer.ready = true;
      return true;
    } finally { layer.updating = false; }
  }
  function appendCommittedStrokeToLayer(layer, st, knownFrame, dualState) {
    if (!st || !renderApi || !anchorApi || layer.dirty) return false;
    var ctx = resolveLayerHost(layer, dualState || getDualState()); if (!ctx) return false;
    var svg = ensureSvgElement(layer, ctx.hostEl); if (!svg || svg.parentNode !== ctx.hostEl) return false;
    var curTheme = isDarkTheme() ? 'D' : 'L', isFirst = (annotStrokes.length === 1 && svg.hidden && layer.nodes.length === 0);
    if (!isFirst && (layer.dirty || svg.hidden || !layer.ready || layer.theme !== curTheme || layer.nodes.length !== annotStrokes.length - 1)) return false;
    var hostRect = ctx.hostEl.getBoundingClientRect();
    var frame = (knownFrame && (!layer.isDual || knownFrame.isDual)) ? knownFrame : anchorApi.resolveAnchorFrame(st.anchor, null, ctx.resolveOpts);
    if (!frame) { if (layer.isDual) { layer.nodes.push(null); layer.strokeCount = annotStrokes.length; return true; } return false; }
    var cid = anchorApi.anchorCidOf(st.anchor);
    var anchorGroups = (isFirst || !layer.anchorGroups) ? (layer.anchorGroups = Object.create(null)) : layer.anchorGroups, ag = anchorGroups[cid];
    if (ag) {
      if (!!frame.clipRect !== !!ag.hasClip || (ag.norm && (ag.width !== Math.round(frame.width) || ag.height !== Math.round(frame.height)))) return false;
      renderApi.updateAnchorSvgGroup(ag, frame, hostRect);
    }
    var ps = anchorApi.projectStrokeToOrigin(st, frame, ag ? { left: hostRect.left + ag.dx, top: hostRect.top + ag.dy } : hostRect);
    if (!ps) return false;
    var defsRef = { el: isFirst ? null : layer.defs }, node = null;
    layer.updating = true;
    try {
      if (isFirst) { renderApi.clearSvgNode(svg); svg.hidden = false; if (svg.removeAttribute) svg.removeAttribute('hidden'); }
      node = renderApi.appendStrokeToAnchorGroup(svg, defsRef, anchorGroups, cid, ps, frame, hostRect); layer.defs = defsRef.el;
    } finally { layer.updating = false; }
    layer.nodes.push(node); layer.dirty = false; layer.ready = true;
    if (frame.isSticky) layer.hasSticky = true;
    if (frame.isInnerScroll) layer.hasInnerScroll = true;
    if (!layer.anchorMap || isFirst) { layer.anchorMap = Object.create(null); layer.theme = curTheme; }
    layer.anchorMap[cid] = anchorApi.formatAnchorSigSeg(cid, frame, hostRect);
    layer.strokeCount = annotStrokes.length; layer.lastSig = buildSigFromMap(curTheme, layer.strokeCount, layer.anchorMap);
    return true;
  }
  function renderAllSvgLayers(forceRebuild) {
    var dual = getDualState();
    renderSvgLayer(mainSvgLayer, !!forceRebuild, dual);
    if (dual.active) renderSvgLayer(dualSvgLayer, !!forceRebuild, dual); else clearAndHideSvg(dualSvgLayer);
  }
  function exportAnnotRegionDataUrl(rect) {
    if (!rect || !(Number(rect.width) >= 4) || !(Number(rect.height) >= 4) || !annotStrokes.length || !uiPrefs.annotVisible || !renderApi || !anchorApi) return '';
    var d = doc(), tmp = null; if (!d || !d.createElement) return '';
    try {
      var left = Number(rect.left || 0), top = Number(rect.top || 0);
      tmp = d.createElement('canvas'); tmp.width = Math.max(1, Math.round(Number(rect.width || 0))); tmp.height = Math.max(1, Math.round(Number(rect.height || 0)));
      var tctx = tmp.getContext && tmp.getContext('2d'); if (!tctx) return '';
      var resolveOpts = getAnchorResolveOpts(dualSvgLayer, getDualState()), cache = Object.create(null), refBox = { left: left, top: top };
      for (var i = 0; i < annotStrokes.length; i++) {
        var frame = anchorApi.resolveAnchorFrame(annotStrokes[i].anchor, cache, resolveOpts);
        var ps = frame ? anchorApi.projectStrokeToOrigin(annotStrokes[i], frame, refBox) : null; if (!ps) continue;
        if (frame.clipRect && tctx.clip) {
          tctx.save(); tctx.beginPath(); tctx.rect(frame.clipRect.left - left, frame.clipRect.top - top, frame.clipRect.width, frame.clipRect.height);
          tctx.clip(); renderApi.drawStroke(tctx, ps, false); tctx.restore();
        } else renderApi.drawStroke(tctx, ps, false);
      }
      return tmp.toDataURL('image/png');
    } catch (e) { return ''; } finally { if (tmp) { tmp.width = 0; tmp.height = 0; } }
  }

  /* ---------------- 橡皮光圈、轻提示、撤销/重做与跨画布擦除 ---------------- */
  function ensureEraserRing() {
    var d = doc(); if (!d || !d.body) return null;
    if (eraserRingEl && isElConnected(eraserRingEl)) return eraserRingEl;
    eraserRingEl = (d.getElementById && d.getElementById('scratchpadEraserRing')) || hEl('div#scratchpadEraserRing.scratchpad-eraser-ring', { hidden: true, 'aria-hidden': 'true' });
    if (!eraserRingEl.parentNode) d.body.appendChild(eraserRingEl);
    return eraserRingEl;
  }
  function resolvedEraserRadius(r) {
    if (global.InkSession && typeof InkSession.resolveEraserRadius === 'function') return InkSession.resolveEraserRadius(r);
    var n = Number(r);
    if (!isFinite(n) || n <= 0) n = Number(getBrush().eraserRadius) || 14;
    return Math.max(6, Math.min(44, Math.round(n)));
  }
  function currentViewportSeq() {
    return (global.InkSession && typeof InkSession.getViewportSeq === 'function') ? InkSession.getViewportSeq() : 0;
  }
  function showEraserRing(cx, cy, pressed, radius, owner) {
    var rad = resolvedEraserRadius(radius);
    if (global.InkSession && typeof InkSession.showEraserRing === 'function') {
      InkSession.showEraserRing(cx, cy, pressed, rad, owner !== undefined ? owner : 'page-annot');
      return;
    }
    var el = ensureEraserRing(); if (!el) return;
    var rx = Math.round(cx), ry = Math.round(cy), p = !!pressed;
    if (!eraserRingState.visible || el.hidden) { eraserRingState.visible = true; el.hidden = false; }
    if (eraserRingState.pressed !== p) { eraserRingState.pressed = p; if (el.classList) el.classList.toggle('is-active', p); }
    if (eraserRingState.x !== rx || eraserRingState.y !== ry) { eraserRingState.x = rx; eraserRingState.y = ry; el.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)'; }
  }
  function hideEraserRing(owner) {
    if (global.InkSession && typeof InkSession.hideEraserRing === 'function') {
      InkSession.hideEraserRing(owner);
      return;
    }
    if (!eraserRingEl) return;
    if (eraserRingState.visible || !eraserRingEl.hidden) { eraserRingState.visible = false; eraserRingEl.hidden = true; }
    if (eraserRingState.pressed) { eraserRingState.pressed = false; if (eraserRingEl.classList) eraserRingEl.classList.remove('is-active'); }
  }
  function showHint(text, ms) {
    var d = doc(); if (!d || !d.body || !text) return;
    if (!hintEl || !isElConnected(hintEl)) {
      hintEl = (d.getElementById && d.getElementById('scratchpadHint')) || hEl('div#scratchpadHint.scratchpad-hint', { role: 'status', 'aria-live': 'polite', hidden: true });
      if (!hintEl.parentNode) d.body.appendChild(hintEl);
    }
    hintEl.textContent = String(text);
    var area = (annotBoundsReady && !annotBounds.blocked) ? annotBounds : computeAnnotOverlayBounds();
    var ab = d.getElementById && d.getElementById('tabletAnnotBadge'), lb = d.getElementById && d.getElementById('tabletLookupBadge');
    hintEl.style.left = Math.round((area.left || 0) + (area.width || viewportWidth()) / 2) + 'px';
    hintEl.style.top = Math.round((area.top || 0) + (((ab && !ab.hidden) || (lb && !lb.hidden)) ? 46 : 14)) + 'px';
    hintEl.hidden = false;
    if (hintRaf != null && global.cancelAnimationFrame) { global.cancelAnimationFrame(hintRaf); hintRaf = null; }
    if (typeof global.requestAnimationFrame === 'function') {
      hintEl.classList.remove('is-show');
      scheduleRaf(function (id) { hintRaf = id; }, function () { if (hintEl && !hintEl.hidden) hintEl.classList.add('is-show'); });
    } else hintEl.classList.add('is-show');
    if (hintTimer) global.clearTimeout(hintTimer);
    hintTimer = global.setTimeout(function () { hintTimer = null; if (hintEl) { hintEl.classList.remove('is-show'); hintEl.hidden = true; } }, ms || 1400);
  }
  function pushUndoSnapshot(snap) { annotUndoStack.push(snap || annotStrokes.slice()); if (annotUndoStack.length > MAX_HISTORY) annotUndoStack.shift(); annotRedoStack = []; }
  /* 双栏题干是同一份原题批注的局部投影。按渲染时的锚点判定，不能用整页快照覆盖隐藏区域。 */
  function outsideStem(strokes, opts) {
    var cache = Object.create(null);
    return strokes.filter(function (st) {
      return !anchorApi.resolveAnchorElement(st.anchor, cache, opts);
    });
  }
  function canRestoreSnapshot(stack) {
    if (!stack.length) return false;
    var dual = getDualState();
    if (!dual.active) return true;
    var opts = getAnchorResolveOpts(dualSvgLayer, dual);
    if (!opts || !anchorApi || !anchorApi.resolveAnchorElement) return false;
    /* 一般书写仅末尾增减一笔，跳过未变化的笔迹，避免反复解析整个讲义的锚点。 */
    var snapshot = stack[stack.length - 1], start = 0, a = annotStrokes.length, b = snapshot.length;
    while (start < a && start < b && annotStrokes[start] === snapshot[start]) start++;
    while (a > start && b > start && annotStrokes[a - 1] === snapshot[b - 1]) { a--; b--; }
    var current = outsideStem(annotStrokes.slice(start, a), opts), saved = outsideStem(snapshot.slice(start, b), opts);
    if (current.length !== saved.length) return false;
    for (var i = 0; i < current.length; i++) if (current[i] !== saved[i]) return false;
    return true;
  }
  function canUndo() { return canRestoreSnapshot(annotUndoStack); }
  function canRedo() { return canRestoreSnapshot(annotRedoStack); }
  function refreshAllUi(forceBar) { syncOverlayState(); updateAnnotBarState(!!forceBar); syncEntryButtons(); }
  function afterStrokeMutation(forceRebuild) {
    if (forceRebuild) { mainSvgLayer.dirty = true; dualSvgLayer.dirty = true; syncOverlayState(); renderAllSvgLayers(true); }
    scheduleAnnotSave(); updateAnnotBarState(); syncEntryButtons();
  }
  function undo() {
    if (isActivelyDrawing()) endAllActiveInteractions();
    if (!canUndo()) return false;
    annotRedoStack.push(annotStrokes.slice()); annotStrokes = annotUndoStack.pop(); afterStrokeMutation(true); return true;
  }
  function redo() {
    if (isActivelyDrawing()) endAllActiveInteractions();
    if (!canRedo()) return false;
    annotUndoStack.push(annotStrokes.slice()); annotStrokes = annotRedoStack.pop(); afterStrokeMutation(true); return true;
  }
  function clearCurrentPage(opts) {
    if (isActivelyDrawing()) endAllActiveInteractions();
    if (!annotStrokes.length) return false;
    var dual = getDualState(), keep = [];
    if (dual.active) {
      var resolveOpts = getAnchorResolveOpts(dualSvgLayer, dual);
      if (!resolveOpts || !anchorApi || !anchorApi.resolveAnchorElement) return false;
      keep = outsideStem(annotStrokes, resolveOpts);
      if (keep.length === annotStrokes.length) return false;
    }
    pushUndoSnapshot(); annotStrokes = keep; afterStrokeMutation(true);
    if (!(opts && opts.silent) && global.UI && UI.toast) UI.toast(dual.active ? '已清空当前题干批注（按 Ctrl+Z 可撤销）' : '已清空本页原题批注（按 Ctrl+Z 可撤销）');
    return true;
  }

  function removeHitNodesInLayer(layer, keepFlags) {
    if (!layer || !layer.el || !layer.ready || layer.dirty || layer.nodes.length !== keepFlags.length) { if (layer) layer.dirty = true; return; }
    var nextNodes = [], removed = [];
    for (var i = 0; i < keepFlags.length; i++) { if (keepFlags[i]) nextNodes.push(layer.nodes[i]); else if (layer.nodes[i]) removed.push(layer.nodes[i]); }
    layer.nodes = nextNodes;
    if (!annotStrokes.length) { clearAndHideSvg(layer); return; }
    layer.updating = true;
    try { for (var r = 0; r < removed.length; r++) if (removed[r].parentNode) removed[r].parentNode.removeChild(removed[r]); } finally { layer.updating = false; }
    layer.strokeCount = annotStrokes.length;
    layer.lastSig = buildSigFromMap(layer.theme || (isDarkTheme() ? 'D' : 'L'), layer.strokeCount, layer.anchorMap);
  }
  /* 题卡是笔迹的坐标原点，左右页边、题间空白和跨卡笔画都可能在它的矩形外。
     只对真实滚动裁剪区及笔迹自身的包围盒做排除，悬停和落笔共用同一判定。 */
  function mayHitPageStroke(st, frame, x0, y0, x1, y1) {
    if (!frame) return false;
    var clip = frame.clipRect;
    if (clip && !inPaddedBox(x0, y0, x1, y1, clip, 0)) return false;
    var bounds = renderApi.getCachedStrokeBounds && renderApi.getCachedStrokeBounds(st);
    if (!bounds) return true;
    var sx = frame.norm ? frame.width : 1, sy = frame.norm ? frame.height : 1;
    return frame.left + bounds.maxX * sx >= x0 && frame.left + bounds.minX * sx <= x1 &&
      frame.top + bounds.maxY * sy >= y0 && frame.top + bounds.minY * sy <= y1;
  }
  function eraseAnnotSegments(segs, sharedCache, radius, dualOverride) {
    if (!annotStrokes.length || !segs || !segs.length || !renderApi || !anchorApi) return false;
    var dual = dualOverride || getDualState(), resolveOpts = getAnchorResolveOpts(dualSvgLayer, dual), cache = sharedCache || Object.create(null);
    var hitRad = resolvedEraserRadius(radius), pad = hitRad + 6, qMinX = Infinity, qMaxX = -Infinity, qMinY = Infinity, qMaxY = -Infinity;
    for (var s = 0; s < segs.length; s++) {
      qMinX = Math.min(qMinX, segs[s].x1, segs[s].x2); qMaxX = Math.max(qMaxX, segs[s].x1, segs[s].x2);
      qMinY = Math.min(qMinY, segs[s].y1, segs[s].y2); qMaxY = Math.max(qMaxY, segs[s].y1, segs[s].y2);
    }
    qMinX -= pad; qMaxX += pad; qMinY -= pad; qMaxY += pad;
    var prevLen = annotStrokes.length, keepFlags = new Array(prevLen), anyHit = false, next = null;
    for (var i = 0; i < prevLen; i++) {
      var st = annotStrokes[i], fr = anchorApi.resolveAnchorFrame(st.anchor, cache, resolveOpts), hit = false;
      if (mayHitPageStroke(st, fr, qMinX, qMinY, qMaxX, qMaxY)) {
        for (var j = 0; j < segs.length; j++) if (renderApi.annotStrokeHitTestViewportSegment(st, fr, segs[j].x1, segs[j].y1, segs[j].x2, segs[j].y2, hitRad)) { hit = true; break; }
      }
      keepFlags[i] = !hit;
      if (hit) { if (!anyHit) { anyHit = true; next = annotStrokes.slice(0, i); } } else if (anyHit) next.push(st);
    }
    if (!anyHit) return false;
    annotStrokes = next;
    removeHitNodesInLayer(mainSvgLayer, keepFlags);
    if (dual.active) removeHitNodesInLayer(dualSvgLayer, keepFlags); else dualSvgLayer.dirty = true;
    if (mainSvgLayer.dirty || (dual.active && dualSvgLayer.dirty)) scheduleLayoutSync(false);
    return true;
  }
  function hasStrokeAtViewportPoint(cx, cy, radius) {
    if (!annotStrokes.length || !renderApi || !anchorApi) return false;
    var resolveOpts = getAnchorResolveOpts(dualSvgLayer, getDualState()), cache = Object.create(null), r = resolvedEraserRadius(radius);
    for (var i = 0; i < annotStrokes.length; i++) {
      var st = annotStrokes[i], fr = anchorApi.resolveAnchorFrame(st.anchor, cache, resolveOpts);
      if (mayHitPageStroke(st, fr, cx - r, cy - r, cx + r, cy + r) && renderApi.annotStrokeHitTestViewportSegment(st, fr, cx, cy, cx, cy, r)) return true;
    }
    return false;
  }
  function canAcceptCrossErase(opts) {
    if (opts && opts.force) return !!(currentCtx && currentCtx.isStudyPage && uiPrefs.annotVisible && annotStrokes.length > 0);
    return !!(currentCtx && currentCtx.isStudyPage && uiPrefs.annotVisible && annotStrokes.length > 0 && isAnnotating() && !spaceHoldActive);
  }
  function beginCrossErase(opts) {
    if (!canAcceptCrossErase(opts)) return false;
    annotBoundsReady = false; syncAnnotOverlayBounds();
    extCrossErase = { active: true, force: !!(opts && opts.force), snapshot: null, changed: false, cache: Object.create(null), dual: getDualState(), viewportSeq: currentViewportSeq() };
    return true;
  }
  function eraseAtViewportPoint(x, y, prevX, prevY, radius, opts) {
    var useForce = !!((extCrossErase && extCrossErase.force) || (opts && opts.force));
    if (!canAcceptCrossErase({ force: useForce })) return false;
    if (!extCrossErase || !extCrossErase.active) beginCrossErase({ force: useForce });
    if (!extCrossErase) return false;
    var vSeq = currentViewportSeq();
    if (extCrossErase.viewportSeq !== vSeq) {
      extCrossErase.viewportSeq = vSeq;
      extCrossErase.cache = Object.create(null);
      annotBoundsReady = false; syncAnnotOverlayBounds();
    }
    var px = isFinite(Number(prevX)) ? Number(prevX) : Number(x), py = isFinite(Number(prevY)) ? Number(prevY) : Number(y);
    var cx = Number(x), cy = Number(y), rad = resolvedEraserRadius(radius);
    if (!annotBoundsReady) syncAnnotOverlayBounds();
    if (!inPaddedBox(px, py, cx, cy, annotBounds, rad + 10)) return false;
    if (!extCrossErase.snapshot) extCrossErase.snapshot = annotStrokes.slice();
    if (eraseAnnotSegments([{ x1: px, y1: py, x2: cx, y2: cy }], extCrossErase.cache, rad, extCrossErase.dual)) {
      extCrossErase.changed = true; setPageActiveSurface(extCrossErase.dual && extCrossErase.dual.active); return true;
    }
    return false;
  }
  function endCrossErase() {
    if (!extCrossErase) return false;
    var snap = extCrossErase.snapshot, changed = extCrossErase.changed; extCrossErase = null;
    if (changed && snap) { pushUndoSnapshot(snap); afterStrokeMutation(false); if (mainSvgLayer.dirty) renderAllSvgLayers(false); return true; }
    return false;
  }
  function startLocalErase(cx, cy, radius, opts) {
    var dual = getDualState();
    var crossToken = (global.InkSession && typeof InkSession.beginCrossErase === 'function')
      ? InkSession.beginCrossErase('page-annot', { force: !!(opts && opts.force), sourceZone: dual.active ? 'dual-stem' : 'page-prose', pointerType: opts && opts.pointerType })
      : null;
    var wbRect = crossToken ? null : getOpenWbPanelRect(), wbStarted = false;
    if (!crossToken && wbRect && global.Scratchpad && Scratchpad.beginCrossErase) try { wbStarted = !!Scratchpad.beginCrossErase(); } catch (e) {}
    localErase = { snapshot: null, changed: false, cache: Object.create(null), dual: dual, viewportSeq: currentViewportSeq(), lastX: cx, lastY: cy, radius: resolvedEraserRadius(radius), crossToken: crossToken, wbRect: wbRect, wbStarted: wbStarted };
    setPageActiveSurface(localErase.dual.active);
    stepLocalErase([{ clientX: cx, clientY: cy }]); showEraserRing(cx, cy, true, localErase.radius);
  }
  function stepLocalErase(pts) {
    if (!localErase || !pts || !pts.length) return;
    var vSeq = currentViewportSeq();
    if (localErase.viewportSeq !== vSeq) {
      localErase.viewportSeq = vSeq;
      localErase.cache = Object.create(null);
      if (!localErase.crossToken) localErase.wbRect = getOpenWbPanelRect();
    }
    var segs = [], rad = localErase.radius, wbR = localErase.wbRect, cTok = localErase.crossToken;
    for (var i = 0; i < pts.length; i++) {
      var nx = Number(pts[i].clientX), ny = Number(pts[i].clientY); if (!isFinite(nx) || !isFinite(ny)) continue;
      var px = isFinite(localErase.lastX) ? localErase.lastX : nx, py = isFinite(localErase.lastY) ? localErase.lastY : ny;
      segs.push({ x1: px, y1: py, x2: nx, y2: ny });
      localErase.lastX = nx; localErase.lastY = ny;
    }
    if (segs.length && annotStrokes.length) {
      if (!localErase.snapshot) localErase.snapshot = annotStrokes.slice();
      if (eraseAnnotSegments(segs, localErase.cache, rad, localErase.dual)) { localErase.changed = true; setPageActiveSurface(localErase.dual && localErase.dual.active); }
    }
    for (var s = 0; s < segs.length; s++) {
      var sg = segs[s];
      if (cTok && global.InkSession && InkSession.stepCrossErase) {
        InkSession.stepCrossErase(cTok, sg.x2, sg.y2, sg.x1, sg.y1, rad);
      } else if (wbR && global.Scratchpad && Scratchpad.eraseAtViewportPoint && inPaddedBox(sg.x1, sg.y1, sg.x2, sg.y2, wbR, rad + 10)) {
        if (!localErase.wbStarted && Scratchpad.beginCrossErase) try { localErase.wbStarted = !!Scratchpad.beginCrossErase(); } catch (e0) {}
        try { if (Scratchpad.eraseAtViewportPoint(sg.x2, sg.y2, sg.x1, sg.y1, rad) && global.InkSession && InkSession.setActiveSurface) InkSession.setActiveSurface('whiteboard', 'whiteboard', doc() && doc().getElementById('scratchpadPanel')); } catch (e1) {}
      }
    }
    if (isFinite(localErase.lastX) && isFinite(localErase.lastY)) showEraserRing(localErase.lastX, localErase.lastY, true, rad);
  }
  function finishLocalErase(wasTemp, reason) {
    if (!localErase) return;
    var er = localErase; localErase = null;
    if (er.crossToken && global.InkSession && InkSession.endCrossErase) { try { InkSession.endCrossErase(er.crossToken); } catch (e0) {} }
    else if (er.wbStarted && global.Scratchpad && Scratchpad.endCrossErase) try { Scratchpad.endCrossErase(); } catch (e) {}
    if (er.changed && er.snapshot) { pushUndoSnapshot(er.snapshot); afterStrokeMutation(false); if (mainSvgLayer.dirty || (er.dual && er.dual.active && dualSvgLayer.dirty)) renderAllSvgLayers(false); }
    if (wasTemp || (reason && reason !== 'up') || getEffectiveAnnotTool() !== 'eraser' || !isAnnotating()) hideEraserRing();
    else if (isFinite(er.lastX) && isFinite(er.lastY)) {
      if (global.InkSession && typeof InkSession.syncEraserHover === 'function') InkSession.syncEraserHover(er.lastX, er.lastY, er.radius, 'page-annot');
      else showEraserRing(er.lastX, er.lastY, false, er.radius);
    }
  }

  /* ---------------- 活层绘制、智能穿透、指针控制器与尾橡皮 ---------------- */
  function withLiveClip(frame, fn) {
    if (!annotCanvasEl || !frame || !frame.clipRect) { fn(); return; }
    var ctx = annotCanvasEl.getContext ? annotCanvasEl.getContext('2d') : null; if (!ctx || !ctx.clip) { fn(); return; }
    ctx.save(); ctx.beginPath(); ctx.rect(frame.clipRect.left - annotBounds.left, frame.clipRect.top - annotBounds.top, frame.clipRect.width, frame.clipRect.height);
    ctx.clip(); try { fn(); } finally { ctx.restore(); }
  }
  function resolveLiveActiveFrame() {
    if (activeFrame && activeFrame.el && activeFrame.el.isConnected === false) activeFrame = null;
    if (!activeFrame && activeAnchor && anchorApi) {
      activeFrame = anchorApi.resolveAnchorFrame(activeAnchor, null, getAnchorResolveOpts(dualSvgLayer, activeDualState));
      if (activeFrame && activeStroke && liveRenderer) {
        var reProj = anchorApi.projectStrokeToCanvas(activeStroke, activeFrame);
        if (reProj) { liveRenderer.clearLive(true); withLiveClip(activeFrame, function () { liveRenderer.beginStroke(reProj); }); }
      }
    }
    return activeFrame;
  }
  function beginDrawStroke(cx, cy, session, pressureVal) {
    if (!anchorApi) return false;
    var becameVisible = false;
    if (!uiPrefs.annotVisible) { uiPrefs.annotVisible = true; mainSvgLayer.dirty = true; dualSvgLayer.dirty = true; becameVisible = true; saveUiPrefs(); }
    if (!annotBoundsReady || annotBounds.blocked || !annotCanvasW || !annotCanvasH) syncAnnotOverlayBounds();
    if (annotBounds.blocked) return false;
    activeDualState = getDualState();
    var anchorRef = { el: null }; activeAnchor = anchorApi.detectAnchorAt(cx, cy, anchorRef);
    activeFrame = anchorRef.el ? anchorApi.resolveAnchorFrameFromEl(activeAnchor, anchorRef.el) : anchorApi.resolveAnchorFrame(activeAnchor, null, getAnchorResolveOpts(dualSvgLayer, activeDualState));
    var pt = anchorApi.clientToAnchorPoint(cx, cy, activeAnchor, activeFrame), tool = session.tool || 'pen', color = session.color || 'ink', w = Number(session.size) || 3;
    var pR = (tool === 'pen' && session.pointerType === 'pen' && typeof pressureVal === 'number' && isFinite(pressureVal)) ? round4(pressureVal) : null;
    var lx = cx - annotBounds.left, ly = cy - annotBounds.top, liveSt;
    if (tool === 'pen' || tool === 'highlighter') {
      activeStroke = { tool: tool, color: color, width: w, anchor: activeAnchor, points: [pR !== null ? [pt.x, pt.y, pR] : [pt.x, pt.y]] };
      if (tool === 'highlighter' && isFinite(Number(session.highlighterSize))) activeStroke.highlighterSize = Number(session.highlighterSize);
      liveSt = { tool: tool, color: color, width: w, highlighterSize: activeStroke.highlighterSize, points: [pR !== null ? [lx, ly, pR] : [lx, ly]] };
    } else {
      activeStroke = { tool: tool, color: color, width: w, anchor: activeAnchor, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y };
      liveSt = { tool: tool, color: color, width: w, x1: lx, y1: ly, x2: lx, y2: ly };
    }
    if (liveRenderer) withLiveClip(activeFrame, function () { liveRenderer.beginStroke(liveSt); });
    if (becameVisible) renderAllSvgLayers(false);
    setPageActiveSurface(activeDualState.active); return true;
  }
  function appendDrawPoints(batch, session) {
    if (!activeStroke || !activeAnchor || !batch || !batch.length) return;
    var frame = resolveLiveActiveFrame(); if (!frame) return;
    var tool = activeStroke.tool;
    if (tool === 'pen' || tool === 'highlighter') {
      var pts = activeStroke.points, livePts = [], useP = (tool === 'pen' && session.pointerType === 'pen');
      for (var i = 0; i < batch.length; i++) {
        var cx = Number(batch[i].clientX), cy = Number(batch[i].clientY); if (!isFinite(cx) || !isFinite(cy)) continue;
        var apt = anchorApi.clientToAnchorPoint(cx, cy, activeAnchor, frame), pv = (useP && typeof batch[i].p === 'number' && isFinite(batch[i].p)) ? round4(batch[i].p) : null;
        pts.push(pv !== null ? [apt.x, apt.y, pv] : [apt.x, apt.y]);
        livePts.push(pv !== null ? [cx - annotBounds.left, cy - annotBounds.top, pv] : [cx - annotBounds.left, cy - annotBounds.top]);
      }
      if (livePts.length && liveRenderer) withLiveClip(frame, function () { liveRenderer.appendPoints(livePts); });
    } else {
      var lastB = batch[batch.length - 1], startC = anchorApi.anchorToCanvasPoint(activeStroke.x1, activeStroke.y1, frame);
      var ex = Number(lastB.clientX) - annotBounds.left, ey = Number(lastB.clientY) - annotBounds.top;
      var snapped = (global.InkEngine && InkEngine.snapShapeEnd) ? InkEngine.snapShapeEnd(tool, startC.x, startC.y, ex, ey, !!activeShiftKey) : (renderApi ? renderApi.snapShapeEnd(tool, startC.x, startC.y, ex, ey, !!activeShiftKey) : { x: ex, y: ey });
      var endAnc = anchorApi.clientToAnchorPoint(snapped.x + annotBounds.left, snapped.y + annotBounds.top, activeAnchor, frame);
      activeStroke.x2 = endAnc.x; activeStroke.y2 = endAnc.y;
      if (liveRenderer) withLiveClip(frame, function () { liveRenderer.updateShapeEnd(snapped.x, snapped.y); });
    }
  }
  function commitDrawStroke(cancelOnly) {
    if (!activeStroke) { if (liveRenderer) liveRenderer.clearLive(false); activeAnchor = activeFrame = activeDualState = null; return; }
    var st = activeStroke, anc = activeAnchor, dual = activeDualState || getDualState();
    var commitFrame = (activeFrame && anc && isElConnected(activeFrame.el)) ? anchorApi.resolveAnchorFrameFromEl(anc, activeFrame.el) : null;
    activeStroke = activeAnchor = activeFrame = activeDualState = null;
    if (cancelOnly) { if (liveRenderer) liveRenderer.cancelStroke(); return; }
    if (liveRenderer) liveRenderer.commitStroke({ skipStatic: true });
    if (st.tool !== 'pen' && st.tool !== 'highlighter') {
      var fr = commitFrame || anchorApi.resolveAnchorFrame(anc, null, getAnchorResolveOpts(dualSvgLayer, dual));
      if (fr) { var p1 = anchorApi.anchorToCanvasPoint(st.x1, st.y1, fr), p2 = anchorApi.anchorToCanvasPoint(st.x2, st.y2, fr); if (Math.hypot(p2.x - p1.x, p2.y - p1.y) < 3) return; }
    }
    pushUndoSnapshot(); annotStrokes.push(st);
    if (!appendCommittedStrokeToLayer(mainSvgLayer, st, dual.active ? null : commitFrame, dual)) { mainSvgLayer.dirty = true; renderSvgLayer(mainSvgLayer, false, dual); }
    if (dual.active) { if (!appendCommittedStrokeToLayer(dualSvgLayer, st, commitFrame, dual)) { dualSvgLayer.dirty = true; renderSvgLayer(dualSvgLayer, false, dual); } }
    else dualSvgLayer.dirty = true;
    afterStrokeMutation(false);
  }

  function isPageAnnotTarget(el) {
    var d = doc();
    if (!el) return false;
    if (d && (el === d.body || el === d.documentElement)) return true;
    return !!closestEl(el, '#view, .main, #app, .hw-dual-stem');
  }
  function isOtherInkSurface(el, cx, cy, erase) {
    if (!el || !closestEl(el, OTHER_INK_SURFACE_SEL)) return false;
    /* 擦除态下，答题卡容器/标题/标签留白不拦截连续擦除（实际画布交由自身接管，按钮等交互控件走后续控件穿透） */
    if (erase && closestEl(el, '.hw-pad-root, .hw-dual-col-card') && !closestEl(el, OTHER_INK_CANVAS_SEL)) return false;
    if (erase && closestEl(el, '.hw-head-bar') && hasStrokeAtViewportPoint(cx, cy, resolvedEraserRadius())) return false;
    return true;
  }
  function shouldBypassForElement(el, navMode, cx, cy) {
    if (!el) return false;
    var erase = navMode === 'annot-eraser';
    if (isOtherInkSurface(el, cx, cy, erase)) return true;
    if (!closestEl(el, INTERACTIVE_CONTROL_SEL)) return false;
    return !(erase && hasStrokeAtViewportPoint(cx, cy, resolvedEraserRadius()));
  }
  function clearZeroHoverTap() {
    if (!zeroHoverTap) return;
    var d = doc(); if (d && d.removeEventListener) { d.removeEventListener('pointerup', zeroHoverTap.onUp, true); d.removeEventListener('pointercancel', zeroHoverTap.onCancel, true); }
    if (zeroHoverTap.timer) global.clearTimeout(zeroHoverTap.timer);
    zeroHoverTap = null;
    if (controlBypassActive && annotCanvasEl && isAnnotating() && !spaceHoldActive) { controlBypassActive = false; annotCanvasEl.style.pointerEvents = ''; }
  }
  function armZeroHoverTapPassthrough(hit, downEv) {
    clearZeroHoverTap();
    var target = closestEl(hit, INTERACTIVE_CONTROL_SEL) || hit;
    if (annotCanvasEl) { annotCanvasEl.style.pointerEvents = 'none'; controlBypassActive = true; }
    if (global.InkSession && InkSession.isEditableElement && InkSession.isEditableElement(target)) { try { if (target.focus) target.focus(); } catch (e) {} return; }
    var sx = Number(downEv.clientX) || 0, sy = Number(downEv.clientY) || 0, pid = downEv.pointerId, d = doc();
    var onCancel = function () { clearZeroHoverTap(); };
    var onUp = function (upEv) {
      if (pid != null && upEv && upEv.pointerId != null && upEv.pointerId !== pid) return;
      var ux = Number(upEv && upEv.clientX) || sx, uy = Number(upEv && upEv.clientY) || sy; clearZeroHoverTap();
      if (Math.hypot(ux - sx, uy - sy) <= 12 && isElConnected(target) && target.click) try { target.click(); } catch (e2) {}
    };
    zeroHoverTap = { onUp: onUp, onCancel: onCancel, timer: global.setTimeout(clearZeroHoverTap, 500) };
    if (d && d.addEventListener) { d.addEventListener('pointerup', onUp, true); d.addEventListener('pointercancel', onCancel, true); }
  }
  function attachPointerController() {
    if (!annotCanvasEl || !global.InkEngine || !InkEngine.createPointerController) return;
    if (pointerCtrl) { pointerCtrl.destroy(); pointerCtrl = null; }
    pointerCtrl = InkEngine.createPointerController(annotCanvasEl, {
      minDistPx: 1.0, capture: true, preventDefault: true, classroom: true, getTool: getEffectiveAnnotTool,
      resolveMode: function (e, hw) {
        if (tempStrokeSession || !isAnnotating() || spaceHoldActive || !currentCtx || !currentCtx.isStudyPage) return null;
        if (!hw.resume && !hw.isTailEraser && !hw.isTempBarrel && e.button != null && e.button !== 0) return null;
        var cx = Number(e.clientX) || 0, cy = Number(e.clientY) || 0, hit = anchorApi ? anchorApi.hitUnderlyingElement(cx, cy) : null;
        if ((hw.isTailEraser || hw.isTempBarrel) && isOtherInkSurface(hit, cx, cy, true)) return null;
        if (!hw.isTailEraser && !hw.isTempBarrel && shouldBypassForElement(hit, getNavMode(), cx, cy)) {
          if (!isOtherInkSurface(hit, cx, cy, getNavMode() === 'annot-eraser')) armZeroHoverTapPassthrough(hit, e);
          return null;
        }
        var br = getBrush(), eff = getEffectiveAnnotTool();
        var isErase = !!(hw.isTailEraser || hw.isTempBarrel || eff === 'eraser');
        activeShiftKey = !!e.shiftKey; activeLastClient = { x: cx, y: cy };
        return { mode: isErase ? 'erase' : 'draw', tool: isErase ? 'eraser' : eff, color: br.color, size: br.sizeWidth || 3, highlighterSize: br.highlighterSize || 15.6, eraserRadius: br.eraserRadius || 14, isTempBarrel: hw.isTempBarrel, isTailEraser: hw.isTailEraser };
      },
      mapPoint: function (cx, cy, ev) {
        if (ev && ev.shiftKey !== undefined) activeShiftKey = !!ev.shiftKey;
        if (ev && ev.clientX == null && ev.clientY == null && activeLastClient) return { x: activeLastClient.x, y: activeLastClient.y };
        activeLastClient = { x: cx, y: cy }; return { x: cx, y: cy };
      },
      onStart: function (pt, s) { blurActiveElement(); if (s.mode === 'erase') startLocalErase(pt.clientX, pt.clientY, s.eraserRadius, { force: !!(s.isTempBarrel || s.isTailEraser), pointerType: s.pointerType }); else beginDrawStroke(pt.clientX, pt.clientY, s, pt.p); },
      onFlush: function (batch, s) { if (batch && batch.length) { if (s.mode === 'erase') stepLocalErase(batch); else appendDrawPoints(batch, s); } },
      onEnd: function (s, reason) {
        activeLastClient = null;
        if (s.mode === 'erase') finishLocalErase(s.isTempBarrel || s.isTailEraser, reason);
        else commitDrawStroke(reason === 'cancel');
      }
    });
  }
  /* 讲义上唯一允许临时接管的工具是物理笔尾。普通笔尖始终交给常驻画布。 */
  function appendQuickBatch(ev, snap, finalPoint) {
    var list = typeof ev.getCoalescedEvents === 'function' ? ev.getCoalescedEvents() : null;
    if (!list || !list.length) list = [ev];
    var batch = [];
    for (var i = 0; i < list.length; i++) {
      var sx = Number(list[i].clientX), sy = Number(list[i].clientY);
      if (!isFinite(sx) || !isFinite(sy) || Math.hypot(sx - snap.lastX, sy - snap.lastY) < 1.0) continue;
      snap.lastX = sx; snap.lastY = sy;
      batch.push({ clientX: sx, clientY: sy });
    }
    if (finalPoint && ev.clientX != null && ev.clientY != null && isFinite(ev.clientX) && isFinite(ev.clientY) &&
        Math.hypot(ev.clientX - snap.lastX, ev.clientY - snap.lastY) > 0.05) {
      batch.push({ clientX: ev.clientX, clientY: ev.clientY });
    }
    if (batch.length) stepLocalErase(batch);
  }
  function beginTempStroke(e, mode, opts) {
    if (!e || !global.InkEngine || !InkEngine.isTailEraserEvent(e) || mode === 'pen') return false;
    init(); syncContext(false);
    if (!currentCtx || !currentCtx.isStudyPage || !annotCanvasEl) return false;
    var cx = Number(e.clientX) || 0, cy = Number(e.clientY) || 0;
    if (isOtherInkSurface(anchorApi ? anchorApi.hitUnderlyingElement(cx, cy) : null, cx, cy, true)) return false;
    if (tempStrokeSession) endTempStroke('preempt');
    if (pointerCtrl && pointerCtrl.isActive()) pointerCtrl.forceEnd('preempt');
    syncAnnotOverlayBounds(); if (annotBounds.blocked) return false;
    annotCanvasEl.hidden = false; annotCanvasEl.style.pointerEvents = 'auto';
    if (annotCanvasEl.classList) annotCanvasEl.classList.add('is-drawing', 'is-quick-stroke', 'is-eraser');
    var snap = {
      pointerId: e.pointerId != null ? e.pointerId : null, lastX: cx, lastY: cy,
      onEndCb: (opts && typeof opts.onEnd === 'function') ? opts.onEnd : null
    };
    blurActiveElement();
    startLocalErase(cx, cy, getBrush().eraserRadius || 14, { force: true, pointerType: e.pointerType || 'pen' });
    if (snap.pointerId != null && annotCanvasEl.setPointerCapture) try { annotCanvasEl.setPointerCapture(snap.pointerId); } catch (err) {}
    tempStrokeSession = snap;
    var d = doc();
    var onMove = function (mv) {
      if (!tempStrokeSession || tempStrokeSession !== snap || !mv) return;
      if (snap.pointerId != null && mv.pointerId != null && mv.pointerId !== snap.pointerId) return;
      if (typeof mv.buttons === 'number' && !(mv.buttons & 32)) { endTempStroke('temp-release'); return; }
      if (mv.preventDefault) mv.preventDefault();
      appendQuickBatch(mv, snap, false);
    };
    var onUp = function (ev) {
      if (!tempStrokeSession || tempStrokeSession !== snap) return;
      if (ev && snap.pointerId != null && ev.pointerId != null && ev.pointerId !== snap.pointerId) return;
      if (ev && ev.type === 'pointerup') appendQuickBatch(ev, snap, true);
      endTempStroke(ev && ev.type === 'pointercancel' ? 'cancel' : 'up');
    };
    snap.cleanup = function () {
      if (d && d.removeEventListener) { d.removeEventListener('pointermove', onMove, true); d.removeEventListener('pointerup', onUp, true); d.removeEventListener('pointercancel', onUp, true); }
      if (annotCanvasEl && annotCanvasEl.removeEventListener) annotCanvasEl.removeEventListener('lostpointercapture', onUp);
      if (snap.pointerId != null && annotCanvasEl && annotCanvasEl.releasePointerCapture) try { annotCanvasEl.releasePointerCapture(snap.pointerId); } catch (e2) {}
    };
    if (d && d.addEventListener) { d.addEventListener('pointermove', onMove, true); d.addEventListener('pointerup', onUp, true); d.addEventListener('pointercancel', onUp, true); }
    if (annotCanvasEl && annotCanvasEl.addEventListener) annotCanvasEl.addEventListener('lostpointercapture', onUp);
    return true;
  }
  function endTempStroke(reason) {
    if (!tempStrokeSession) return false;
    var snap = tempStrokeSession; tempStrokeSession = null;
    if (snap.cleanup) snap.cleanup();
    finishLocalErase(true); hideEraserRing();
    if (annotCanvasEl && annotCanvasEl.classList) annotCanvasEl.classList.remove('is-quick-stroke');
    syncOverlayState();
    if (snap.onEndCb) try { snap.onEndCb(reason || 'up'); } catch (e) {}
    return true;
  }
  function startQuickAnnotStroke(e, opts) { return beginTempStroke(e, 'eraser', opts); }
  function moveQuickAnnotStroke(e) {
    if (!tempStrokeSession || !e || (e.pointerId != null && e.pointerId !== tempStrokeSession.pointerId)) return false;
    if (typeof e.buttons === 'number' && !(e.buttons & 32)) return endTempStroke('temp-release');
    appendQuickBatch(e, tempStrokeSession, false);
    return true;
  }
  function endQuickAnnotStroke(e) {
    if (!tempStrokeSession) return false;
    if (e && e.type === 'pointerup') appendQuickBatch(e, tempStrokeSession, true);
    return endTempStroke('up');
  }
  function endAllActiveInteractions() {
    clearZeroHoverTap(); if (cancelAnnotBarDrag) cancelAnnotBarDrag();
    if (pointerCtrl && pointerCtrl.isActive()) pointerCtrl.forceEnd('interrupt');
    if (tempStrokeSession) endTempStroke('interrupt');
    if (localErase) finishLocalErase(true);
    if (extCrossErase) endCrossErase();
    hideEraserRing();
  }

  /* ---------------- 轻量滚轮透传（零每帧 getComputedStyle） ---------------- */
  function findScrollableAncestorFast(el) {
    var d = doc(), stop = d && d.body;
    for (var cur = el; cur && cur.nodeType === 1 && cur !== stop; cur = cur.parentElement || cur.parentNode) {
      if (cur.scrollHeight > cur.clientHeight + 2 && matchesSel(cur, SCROLLABLE_HINT_SEL)) return cur;
    }
    return null;
  }
  function onAnnotWheel(e) {
    if (!e || getAnnotMode() !== 'draw' || e.ctrlKey || e.metaKey) return;
    if (e.preventDefault) e.preventDefault();
    var mult = e.deltaMode === 1 ? 32 : (e.deltaMode === 2 ? viewportHeight() * 0.85 : 1);
    var dx = (Number(e.deltaX) || 0) * mult, dy = (Number(e.deltaY) || 0) * mult, dual = getDualState();
    if (dual.active && dual.stemEl) { dual.stemEl.scrollTop = (dual.stemEl.scrollTop || 0) + dy; dual.stemEl.scrollLeft = (dual.stemEl.scrollLeft || 0) + dx; scheduleScrollSync(); return; }
    var scroller = null;
    if (hasInnerScrollersInView) {
      var cx = Number(e.clientX) || 0, cy = Number(e.clientY) || 0, now = nowMs();
      if (wheelTargetCache.el && isElConnected(wheelTargetCache.el) && (now - wheelTargetCache.time) < 180 && Math.abs(cx - wheelTargetCache.x) < 24 && Math.abs(cy - wheelTargetCache.y) < 24) scroller = wheelTargetCache.el;
      else { scroller = findScrollableAncestorFast(anchorApi ? anchorApi.hitUnderlyingElement(cx, cy) : null); wheelTargetCache = { x: cx, y: cy, time: now, el: scroller }; }
    }
    if (scroller) { scroller.scrollTop = (scroller.scrollTop || 0) + dy; scroller.scrollLeft = (scroller.scrollLeft || 0) + dx; scheduleScrollSync(); }
    else if (typeof global.scrollBy === 'function') { global.scrollBy(dx, dy); if (mainSvgLayer.hasSticky || activeStroke) scheduleScrollSync(); }
  }

  /* ---------------- 悬浮胶囊批注条 UI、定位、折叠与入口按钮 ---------------- */
  function clearAnnotIdle() { if (annotIdleTimer) { global.clearTimeout(annotIdleTimer); annotIdleTimer = null; } }
  function scheduleAnnotIdle() {
    clearAnnotIdle(); if (!annotBarEl || annotBarEl.hidden || annotBarHover || annotBarDragging) return;
    annotIdleTimer = global.setTimeout(function () { annotIdleTimer = null; if (annotBarEl && !annotBarEl.hidden && !annotBarHover && !annotBarDragging) annotBarEl.classList.add('is-idle'); }, ANNOT_IDLE_MS);
  }
  function wakeAnnotBar() { if (annotBarEl) { annotBarEl.classList.remove('is-idle'); scheduleAnnotIdle(); } }
  function applyAnnotBarPos() {
    if (!annotBarEl) return;
    var area = computeAnnotOverlayBounds();
    if (area.blocked) area = { left: sidebarRightEdge(), top: 0, width: viewportWidth() - sidebarRightEdge(), height: viewportHeight() };
    annotBarEl.style.maxWidth = Math.max(160, area.width - 24) + 'px';
    if (!uiPrefs.annotBarPos) {
      annotBarEl.classList.remove('is-custom-pos'); annotBarEl.style.left = Math.round(area.left + area.width / 2) + 'px';
      annotBarEl.style.top = ''; annotBarEl.style.bottom = Math.max(12, Math.round(viewportHeight() - (area.top + area.height) + 18)) + 'px'; return;
    }
    var r = annotBarEl.getBoundingClientRect ? annotBarEl.getBoundingClientRect() : { width: 520, height: 48 };
    var minX = area.left + 12, minY = Math.max(12, area.top + 12);
    annotBarEl.classList.add('is-custom-pos'); annotBarEl.style.bottom = '';
    annotBarEl.style.left = Math.round(Math.max(minX, Math.min(Math.max(minX, area.left + area.width - (r.width || 520) - 12), uiPrefs.annotBarPos.x))) + 'px';
    annotBarEl.style.top = Math.round(Math.max(minY, Math.min(Math.max(minY, Math.min(viewportHeight(), area.top + area.height) - (r.height || 48) - 12), uiPrefs.annotBarPos.y))) + 'px';
  }
  function onAnnotBarDragStart(e) {
    if (!annotBarEl || (e.button != null && e.button !== 0)) return;
    if (e.preventDefault) e.preventDefault();
    if (cancelAnnotBarDrag) cancelAnnotBarDrag();
    var r = annotBarEl.getBoundingClientRect ? annotBarEl.getBoundingClientRect() : { left: 200, top: 600 };
    var sx = e.clientX || 0, sy = e.clientY || 0, ox = r.left, oy = r.top, moved = false, d = doc();
    annotBarDragging = true; annotBarEl.classList.add('is-dragging'); annotBarEl.classList.remove('is-idle'); clearAnnotIdle();
    var onMove = function (ev) { if (!annotBarDragging) return; moved = true; uiPrefs.annotBarPos = { x: Math.round(ox + ((ev.clientX || 0) - sx)), y: Math.round(oy + ((ev.clientY || 0) - sy)) }; applyAnnotBarPos(); };
    var cleanup = function () {
      if (!annotBarDragging) return;
      annotBarDragging = false; if (cancelAnnotBarDrag === cleanup) cancelAnnotBarDrag = null;
      if (annotBarEl) annotBarEl.classList.remove('is-dragging');
      if (d) { d.removeEventListener('pointermove', onMove); d.removeEventListener('pointerup', onUp); d.removeEventListener('pointercancel', onUp); }
    };
    var onUp = function () { if (!annotBarDragging) return; cleanup(); if (moved) saveUiPrefs(); wakeAnnotBar(); };
    cancelAnnotBarDrag = cleanup;
    if (d) { d.addEventListener('pointermove', onMove); d.addEventListener('pointerup', onUp); d.addEventListener('pointercancel', onUp); }
    if (e.currentTarget && e.currentTarget.setPointerCapture && e.pointerId != null) try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
  }
  function selectAnnotTool(toolId) {
    if (ANNOT_CAPS.indexOf(toolId) < 0) return;
    setBrush({ tool: toolId }, { source: 'page-annot' });
    if (isAnnotBarOpen()) { spaceHoldActive = false; setNavMode(toolId === 'eraser' ? 'annot-eraser' : 'annot-pen', { reason: 'annot-bar-tool' }); }
    wakeAnnotBar();
  }
  function selectAnnotColor(colorId) {
    var br = getBrush(), patch = { color: colorId };
    if (br.tool === 'eraser' || ANNOT_DRAW_CAPS.indexOf(br.tool) < 0) patch.tool = br.lastDrawTool || 'pen';
    setBrush(patch, { source: 'page-annot' });
    if (isAnnotBarOpen()) { spaceHoldActive = false; setNavMode('annot-pen', { reason: 'annot-bar-color' }); }
    wakeAnnotBar();
  }
  function selectAnnotSize(idx) { if (idx === 0 || idx === 1 || idx === 2) { setBrush({ size: idx }, { source: 'page-annot' }); wakeAnnotBar(); } }
  function mkBtn(spec, title, aria, fn, children, extra) {
    return hEl(spec, Object.assign({ type: 'button', title: title, 'aria-label': aria || title, onclick: function (ev) { fn.call(this, ev); blurOnMouseClick(this, ev); } }, extra || {}), children);
  }
  function buildAnnotBar() {
    var drag = hEl('button.scratchpad-annot-drag', { type: 'button', title: '拖动调整批注条位置，双击回到底部居中', 'aria-label': '拖动批注工具条' }, [svgIcon('grip')]);
    drag.addEventListener('pointerdown', onAnnotBarDragStart);
    drag.addEventListener('dblclick', function () { uiPrefs.annotBarPos = null; saveUiPrefs(); applyAnnotBarPos(); });
    uiRefs.compactIcon = hEl('span.scratchpad-compact-icon', [svgIcon('pen')]);
    uiRefs.compactLabel = hEl('span.scratchpad-compact-label', { text: '画笔' });
    uiRefs.compactDot = hEl('span.scratchpad-compact-dot'); uiRefs.compactDot.style.background = resolveColorHex(getBrush().color, false);
    uiRefs.expandBtn = mkBtn('button.scratchpad-compact-btn', '点击展开原题批注工具条', '展开原题批注工具条', function () { setAnnotBarCollapsed(false); },
      [uiRefs.compactIcon, uiRefs.compactLabel, uiRefs.compactDot, svgIcon('expand')], { hidden: !uiPrefs.annotBarCollapsed, 'aria-expanded': uiPrefs.annotBarCollapsed ? 'false' : 'true' });
    uiRefs.drawBtn = mkBtn('button.scratchpad-mode-btn', '画笔模式（按 V 切换，按钮与选项自动穿透可点，按住空格临时全页答题）', '画笔模式', function () { setAnnotMode('draw'); }, [svgIcon('pen'), hEl('span', { text: '画笔' })]);
    uiRefs.passBtn = mkBtn('button.scratchpad-mode-btn', '答题模式（按 V 切换画笔/答题，或画笔态按住空格临时答题）', '答题模式', function () { setAnnotMode('passthrough'); }, [svgIcon('cursor'), hEl('span', { text: '答题' }), hEl('kbd.scratchpad-key-chip', { text: 'V' })]);
    var toolGrp = hEl('div.scratchpad-tool-group', { role: 'group', 'aria-label': '绘图工具' }, TOOLS.map(function (t) { return mkBtn('button.scratchpad-tool-btn', t.label + '（快捷键 ' + t.key + '）', t.label, function () { selectAnnotTool(t.id); }, [svgIcon(t.icon)], { 'data-sp-tool': t.id }); }));
    var colorGrp = hEl('div.scratchpad-tool-group', { role: 'group', 'aria-label': '墨水颜色' }, COLORS.map(function (c) { var dot = hEl('span.scratchpad-color-dot'); dot.style.background = resolveColorHex(c.id, false); return mkBtn('button.scratchpad-color-btn', c.name, '颜色：' + c.name, function () { selectAnnotColor(c.id); }, [dot], { 'data-sp-color': c.id }); }));
    var sizeGrp = hEl('div.scratchpad-tool-group', { role: 'group', 'aria-label': '笔触粗细' }, SIZES.map(function (s) { var dot = hEl('span.scratchpad-size-dot'); dot.style.width = s.dot + 'px'; dot.style.height = s.dot + 'px'; return mkBtn('button.scratchpad-size-btn', '笔触：' + s.label + '（[ / ] 调节）', '笔触' + s.label, function () { selectAnnotSize(s.id); }, [dot], { 'data-sp-size': String(s.id) }); }));
    uiRefs.count = hEl('span.scratchpad-annot-count', { hidden: true, text: '0 笔' });
    uiRefs.undoBtn = mkBtn('button.scratchpad-tool-btn', '撤销原题批注（Ctrl+Z）', '撤销原题批注', function () { undo(); wakeAnnotBar(); }, [svgIcon('undo')]);
    uiRefs.redoBtn = mkBtn('button.scratchpad-tool-btn', '重做原题批注（Ctrl+Y）', '重做原题批注', function () { redo(); wakeAnnotBar(); }, [svgIcon('redo')]);
    uiRefs.eyeBtn = mkBtn('button.scratchpad-tool-btn', '隐藏/显示原题上的批注笔迹', '显隐原题批注', function () { toggleAnnotVisible(); wakeAnnotBar(); }, [svgIcon('eye')]);
    uiRefs.clearBtn = mkBtn('button.scratchpad-tool-btn.is-danger', '清空本页原题批注（按 Ctrl+Z 可撤销）', '清空原题批注', function () { clearCurrentPage(); wakeAnnotBar(); }, [svgIcon('clear')]);
    uiRefs.wbBtn = mkBtn('button.scratchpad-pill-btn', '同时展开草稿纸：左题批注、右纸演算（Alt+S）', '草稿纸', function () { if (global.Scratchpad && Scratchpad.toggle) Scratchpad.toggle(); wakeAnnotBar(); }, [svgIcon('dock-right'), hEl('span', { text: '草稿纸' })]);
    uiRefs.collapseBtn = mkBtn('button.scratchpad-tool-btn', '折叠为小胶囊（不遮挡题目，状态本机记忆）', '折叠批注工具条', function () { setAnnotBarCollapsed(true); }, [svgIcon('collapse')], { 'aria-expanded': uiPrefs.annotBarCollapsed ? 'false' : 'true' });
    var closeBtn = mkBtn('button.scratchpad-tool-btn', '收起原题批注（原题笔迹只读保留，快捷键 Alt+Shift+A 或 ESC）', '收起原题批注', closeAnnotBar, [svgIcon('close')]);
    var bar = hEl('aside#scratchpadAnnotBar.scratchpad-annot-bar', { hidden: true, 'aria-label': '原题批注悬浮工具条' }, [
      drag, uiRefs.expandBtn, hEl('div.scratchpad-annot-expanded', [
        hEl('div.scratchpad-tool-group.scratchpad-mode-group', { role: 'group', 'aria-label': '书写与答题切换' }, [uiRefs.drawBtn, uiRefs.passBtn]),
        toolGrp, colorGrp, sizeGrp,
        hEl('div.scratchpad-tool-group', { role: 'group', 'aria-label': '批注操作' }, [uiRefs.undoBtn, uiRefs.redoBtn, uiRefs.eyeBtn, uiRefs.clearBtn]),
        uiRefs.count, uiRefs.wbBtn, uiRefs.collapseBtn, closeBtn
      ])
    ]);
    var onE = function () { annotBarHover = true; clearAnnotIdle(); bar.classList.remove('is-idle'); }, onL = function () { annotBarHover = false; scheduleAnnotIdle(); };
    bar.addEventListener('pointerenter', onE); bar.addEventListener('pointerleave', onL); bar.addEventListener('focusin', onE); bar.addEventListener('focusout', onL);
    return bar;
  }
  function updateAnnotBarState(force) {
    if (!annotBarEl || (!isAnnotBarOpen() && !force)) return;
    if (!annotBarBrushCache) annotBarBrushCache = { tools: [].slice.call(annotBarEl.querySelectorAll('[data-sp-tool]')), colors: [].slice.call(annotBarEl.querySelectorAll('[data-sp-color]')), sizes: [].slice.call(annotBarEl.querySelectorAll('[data-sp-size]')) };
    var br = getBrush(), actTool = getEffectiveAnnotTool(), dark = isDarkTheme(), i;
    for (i = 0; i < annotBarBrushCache.tools.length; i++) setPressed(annotBarBrushCache.tools[i], annotBarBrushCache.tools[i].getAttribute('data-sp-tool') === actTool);
    for (i = 0; i < annotBarBrushCache.colors.length; i++) {
      var cb = annotBarBrushCache.colors[i], cid = cb.getAttribute('data-sp-color'); setPressed(cb, cid === br.color);
      if (cb._paTheme !== dark) { cb._paTheme = dark; var dot = cb._paDot || (cb._paDot = cb.querySelector && cb.querySelector('.scratchpad-color-dot')); if (dot) dot.style.background = resolveColorHex(cid, false); }
    }
    for (i = 0; i < annotBarBrushCache.sizes.length; i++) setPressed(annotBarBrushCache.sizes[i], Number(annotBarBrushCache.sizes[i].getAttribute('data-sp-size')) === br.size);
    var drawing = getAnnotMode() === 'draw', hasMarks = annotStrokes.length > 0;
    setPressed(uiRefs.drawBtn, drawing); setPressed(uiRefs.passBtn, !drawing);
    if (uiRefs.undoBtn) uiRefs.undoBtn.disabled = !canUndo();
    if (uiRefs.redoBtn) uiRefs.redoBtn.disabled = !canRedo();
    if (uiRefs.clearBtn) uiRefs.clearBtn.disabled = !hasMarks;
    if (uiRefs.count) { uiRefs.count.hidden = !hasMarks; uiRefs.count.textContent = annotStrokes.length + ' 笔'; }
    if (uiRefs.eyeBtn) { setBtnIcon(uiRefs.eyeBtn, uiPrefs.annotVisible ? 'eye' : 'eye-off'); uiRefs.eyeBtn.classList.toggle('is-muted', !uiPrefs.annotVisible); uiRefs.eyeBtn.setAttribute('aria-pressed', uiPrefs.annotVisible ? 'true' : 'false'); }
    annotBarEl.classList.toggle('is-passthrough', !drawing); annotBarEl.classList.toggle('is-space-hold', !!spaceHoldActive); annotBarEl.classList.toggle('is-collapsed', !!uiPrefs.annotBarCollapsed);
    var expStr = uiPrefs.annotBarCollapsed ? 'false' : 'true';
    if (uiRefs.collapseBtn) uiRefs.collapseBtn.setAttribute('aria-expanded', expStr);
    if (uiRefs.expandBtn) { uiRefs.expandBtn.hidden = !uiPrefs.annotBarCollapsed; uiRefs.expandBtn.setAttribute('aria-expanded', expStr); }
    setBtnIcon(uiRefs.compactIcon, drawing ? (actTool === 'eraser' ? 'eraser' : 'pen') : 'cursor');
    if (uiRefs.compactLabel) uiRefs.compactLabel.textContent = drawing ? '画笔' : (spaceHoldActive ? '临时答题' : '答题');
    if (uiRefs.compactDot) { uiRefs.compactDot.style.background = resolveColorHex(br.color, false); uiRefs.compactDot.hidden = !drawing || actTool === 'eraser'; }
    setPressed(uiRefs.wbBtn, !!(global.Scratchpad && Scratchpad.isOpen && Scratchpad.isOpen()));
  }
  function syncEntryButtons(force) {
    var d = doc(); if (!d) return;
    var showBtn = !!(currentCtx && currentCtx.isStudyPage), active = !!(isAnnotBarOpen() || isAnnotating()), hasMarks = annotStrokes.length > 0;
    var sig = (showBtn ? '1' : '0') + (active ? '1' : '0') + (hasMarks ? '1' : '0');
    if (!force && sig === lastEntryBtnSig) return;
    lastEntryBtnSig = sig;
    var topBtn = d.getElementById && d.getElementById('annotateBtn');
    if (topBtn) {
      topBtn.hidden = !showBtn; topBtn.classList.toggle('has-marks', hasMarks); setPressed(topBtn, active);
      if (!topBtn._pageAnnotBound) { topBtn._pageAnnotBound = true; topBtn.addEventListener('click', function (ev) { toggleAnnotate(); blurOnMouseClick(this, ev); }); }
    }
    var focusBtn = d.getElementById && d.getElementById('focusAnnotateBtn');
    if (focusBtn) { focusBtn.classList.toggle('has-marks', hasMarks); setPressed(focusBtn, active); }
  }

  /* ---------------- 布局观察器（ResizeObserver + transitionend + rAF 节流） ---------------- */
  function collectResizeTargets(viewEl) {
    var out = viewEl ? [viewEl] : [];
    if (viewEl && viewEl.querySelector) {
      var cr = viewEl.querySelector(CONTENT_ROOT_SELECTOR); if (cr && out.indexOf(cr) < 0) out.push(cr);
      var list = viewEl.querySelectorAll('.question-stem-pane, .question-work-pane, [data-cwb-pane], ' + INNER_SCROLL_SELECTOR);
      for (var i = 0, lim = Math.min(list.length, 24); i < lim; i++) if (list[i] && out.indexOf(list[i]) < 0) out.push(list[i]);
    }
    var ds = anchorApi ? anchorApi.findVisibleDualStem() : null; if (ds && out.indexOf(ds) < 0) out.push(ds);
    return out;
  }
  function sameNodeList(a, b) { if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
  function onViewAsyncMedia(e) {
    var t = e && e.target, tag = t && t.nodeType === 1 ? String(t.tagName || '').toUpperCase() : '';
    if ((e.type === 'load' && tag !== 'IMG') || (e.type === 'toggle' && tag !== 'DETAILS')) return;
    activeFrame = null; if (shouldShowAnnotLayer()) scheduleLayoutSync(false);
  }
  function onContainerTransitionEnd(ev) {
    if (ev && ev.currentTarget && ev.target !== ev.currentTarget) return;
    invalidateLayoutCaches(false);
    if (shouldShowAnnotLayer()) { syncAnnotOverlayBounds(); scheduleLayoutSync(false); }
    if (isAnnotBarOpen()) applyAnnotBarPos();
  }
  function bindTransitionEl(prev, next) {
    if (!next || next === prev || !next.addEventListener) return prev;
    if (prev) try { prev.removeEventListener('transitionend', onContainerTransitionEnd); } catch (e) {}
    next.addEventListener('transitionend', onContainerTransitionEnd); return next;
  }
  function bindTransitionListeners() {
    var d = doc(); if (!d || !d.getElementById) return;
    appTransitionBound = bindTransitionEl(appTransitionBound, d.getElementById('app'));
    panelTransitionBound = bindTransitionEl(panelTransitionBound, d.getElementById('scratchpadPanel'));
  }
  function syncViewObservers(needObserve) {
    var viewEl = anchorApi ? anchorApi.viewRootEl() : null;
    if (!needObserve || !viewEl) {
      if (viewResizeObserver) viewResizeObserver.disconnect();
      if (viewChildObserver) viewChildObserver.disconnect();
      viewObservedNode = null; viewObservedTargets = []; if (anchorApi) anchorApi.invalidateSectionCache(); return;
    }
    hasInnerScrollersInView = !!(viewEl.querySelector && viewEl.querySelector(SCROLLABLE_HINT_SEL));
    if (viewLoadBoundNode !== viewEl && viewEl.addEventListener) {
      if (viewLoadBoundNode && viewLoadBoundNode.removeEventListener) { viewLoadBoundNode.removeEventListener('load', onViewAsyncMedia, true); viewLoadBoundNode.removeEventListener('toggle', onViewAsyncMedia, true); }
      viewEl.addEventListener('load', onViewAsyncMedia, true); viewEl.addEventListener('toggle', onViewAsyncMedia, true); viewLoadBoundNode = viewEl;
    }
    if (viewObservedNode !== viewEl && typeof global.MutationObserver === 'function') {
      if (!viewChildObserver) {
        viewChildObserver = new global.MutationObserver(function (records) {
          if (mainSvgLayer.updating) return;
          for (var i = 0; i < records.length; i++) if (records[i].target && records[i].target.id !== 'scratchpadAnnotSvg' && records[i].target.id !== 'doubtPinsLayer') {
            if (anchorApi) anchorApi.invalidateSectionCache(); activeFrame = null;
            if (shouldShowAnnotLayer()) { syncViewObservers(true); scheduleLayoutSync(false); } return;
          }
        });
      } else viewChildObserver.disconnect();
      try { viewChildObserver.observe(viewEl, { childList: true }); } catch (e) {}
    }
    if (typeof global.ResizeObserver === 'function') {
      var targets = collectResizeTargets(viewEl);
      if (!viewResizeObserver || viewObservedNode !== viewEl || !sameNodeList(targets, viewObservedTargets)) {
        if (!viewResizeObserver) viewResizeObserver = new global.ResizeObserver(function () {
          if (annotCanvasEl && !isElConnected(annotCanvasEl)) return;
          activeFrame = null; if (shouldShowAnnotLayer()) { syncAnnotOverlayBounds(); scheduleLayoutSync(false); }
          if (isAnnotBarOpen()) applyAnnotBarPos();
        });
        else viewResizeObserver.disconnect();
        for (var j = 0; j < targets.length; j++) try { viewResizeObserver.observe(targets[j]); } catch (e2) {}
        viewObservedTargets = targets;
      }
    }
    viewObservedNode = viewEl; bindTransitionListeners();
  }
  function hasVisibleSvg() { return !!((mainSvgLayer.el && !mainSvgLayer.el.hidden) || (dualSvgLayer.el && !dualSvgLayer.el.hidden)); }
  function scheduleScrollSync() {
    if (!shouldShowAnnotLayer() && !hasVisibleSvg()) return;
    if (scrollSyncRaf == null) scheduleRaf(function (id) { scrollSyncRaf = id; }, function () { renderAllSvgLayers(false); });
  }
  function scheduleLayoutSync(forceRebuild) {
    if (forceRebuild) { mainSvgLayer.dirty = true; dualSvgLayer.dirty = true; }
    if (!shouldShowAnnotLayer() && !hasVisibleSvg()) return;
    if (layoutSyncRaf == null) scheduleRaf(function (id) { layoutSyncRaf = id; }, function () { if (shouldShowAnnotLayer()) syncAnnotOverlayBounds(); renderAllSvgLayers(false); });
  }
  function syncOverlayState() {
    var d = doc(), showLayer = shouldShowAnnotLayer(), drawing = !!(showLayer && getAnnotMode() === 'draw');
    if (annotCanvasEl) {
      if (showLayer) syncAnnotOverlayBounds();
      var hideCanvas = !showLayer || !!annotBounds.blocked;
      if (annotCanvasEl.hidden !== hideCanvas) annotCanvasEl.hidden = hideCanvas;
      if (annotCanvasEl.classList) { annotCanvasEl.classList.toggle('is-drawing', drawing && !annotBounds.blocked); annotCanvasEl.classList.toggle('is-eraser', drawing && getEffectiveAnnotTool() === 'eraser'); }
      if (!drawing || annotBounds.blocked) { controlBypassActive = false; annotCanvasEl.style.pointerEvents = 'none'; }
      else if (!controlBypassActive) annotCanvasEl.style.pointerEvents = '';
    }
    renderAllSvgLayers(false);
    var showBar = !!(isAnnotBarOpen() && currentCtx && currentCtx.isStudyPage);
    if (annotBarEl) {
      var wasHidden = !!annotBarEl.hidden;
      if (annotBarEl.hidden !== !showBar) annotBarEl.hidden = !showBar;
      annotBarEl.classList.toggle('is-collapsed', !!uiPrefs.annotBarCollapsed);
      if (showBar) { applyAnnotBarPos(); if (wasHidden) wakeAnnotBar(); } else clearAnnotIdle();
    }
    if (d && d.body && d.body.classList) { d.body.classList.toggle('scratchpad-annot-open', showBar); d.body.classList.toggle('scratchpad-annot-drawing', drawing && !annotBounds.blocked); }
    syncViewObservers(showLayer);
  }

  /* ---------------- 公开模式开关、快捷批注与 InkSession 钩子 ---------------- */
  function openAnnotBar(mode) {
    init(); syncContext(false); if (!currentCtx || !currentCtx.isStudyPage) return false;
    if (global.StudyAssist && StudyAssist.isOpen && StudyAssist.isOpen()) try { StudyAssist.close(); } catch (e) {}
    uiPrefs.annotVisible = true; saveUiPrefs(); spaceHoldActive = false; annotBoundsReady = false;
    setAnnotBarOpenState(true, { reason: 'open-annot-bar' });
    if (mode === 'passthrough') setNavMode('scroll', { reason: 'open-annot-bar-passthrough' });
    else { blurActiveElement(); setNavMode(getBrush().tool === 'eraser' ? 'annot-eraser' : 'annot-pen', { reason: 'open-annot-bar' }); }
    refreshAllUi(true); wakeAnnotBar(); return true;
  }
  function closeAnnotBar() {
    var was = !!(isAnnotBarOpen() || isAnnotating());
    endAllActiveInteractions(); flushPendingSave(); spaceHoldActive = false; clearAnnotIdle();
    if (isAnnotBarOpen()) setAnnotBarOpenState(false, { reason: 'close-annot-bar' });
    if (isAnnotating()) setNavMode('scroll', { reason: 'close-annot-bar' });
    refreshAllUi(false); return was;
  }
  function toggleAnnotate(force) {
    init(); syncContext(false);
    if (!currentCtx || !currentCtx.isStudyPage) { if (force !== false) showHint('此页不支持原题批注', 1500); return false; }
    if (force === true) return openAnnotBar('draw');
    if (force === false || isAnnotBarOpen()) { closeAnnotBar(); return false; }
    return openAnnotBar('draw');
  }
  function pauseAnnotate() { var was = closeAnnotBar(); syncLayout({ forceRebuild: false }); return was; }
  function setAnnotMode(nextMode) {
    if (nextMode !== 'off' && nextMode !== 'draw' && nextMode !== 'passthrough') return;
    spaceHoldActive = false;
    if (nextMode === 'off') { closeAnnotBar(); return; }
    if (!isAnnotBarOpen()) { openAnnotBar(nextMode); return; }
    endAllActiveInteractions();
    if (nextMode === 'passthrough') setNavMode('scroll', { reason: 'set-annot-mode' });
    else { uiPrefs.annotVisible = true; saveUiPrefs(); blurActiveElement(); setNavMode(getBrush().tool === 'eraser' ? 'annot-eraser' : 'annot-pen', { reason: 'set-annot-mode' }); }
    refreshAllUi(true); wakeAnnotBar();
  }
  function toggleAnnotVisible() {
    uiPrefs.annotVisible = !uiPrefs.annotVisible;
    if (!uiPrefs.annotVisible && isAnnotating()) { endAllActiveInteractions(); setNavMode('scroll', { reason: 'hide-annot' }); }
    saveUiPrefs(); mainSvgLayer.dirty = true; dualSvgLayer.dirty = true; refreshAllUi(false);
    if (global.UI && UI.toast) UI.toast(uiPrefs.annotVisible ? '已显示原题批注笔迹' : '已临时隐藏原题批注笔迹（数据保留不丢）');
    return uiPrefs.annotVisible;
  }
  function setAnnotBarCollapsed(collapsed) {
    uiPrefs.annotBarCollapsed = !!collapsed; saveUiPrefs();
    if (annotBarEl) annotBarEl.classList.toggle('is-collapsed', uiPrefs.annotBarCollapsed);
    updateAnnotBarState(true); applyAnnotBarPos(); wakeAnnotBar(); return uiPrefs.annotBarCollapsed;
  }
  function canQuickAnnotate() { init(); syncContext(false); return !!(currentCtx && currentCtx.isStudyPage); }
  function setQuickAnnotMode(mode) {
    init(); syncContext(false); if (!currentCtx || !currentCtx.isStudyPage) return false;
    if (mode === 'pen' || mode === true || mode === 'eraser') { uiPrefs.annotVisible = true; saveUiPrefs(); setNavMode(mode === 'eraser' ? 'annot-eraser' : 'annot-pen', { reason: 'quick-annot' }); return true; }
    if (isAnnotating()) setNavMode('scroll', { reason: 'quick-annot-off' });
    return false;
  }
  function exitQuickAnnotModes() {
    var had = false;
    if (tempStrokeSession) { endTempStroke('exit'); had = true; }
    if (!isAnnotBarOpen() && isAnnotating()) { setNavMode('scroll', { reason: 'exit-quick-annot' }); had = true; }
    return had;
  }
  function toggleQuickAnnotEraser() {
    init(); syncContext(false); if (!currentCtx || !currentCtx.isStudyPage) return false;
    var nm = getNavMode();
    if (nm === 'annot-eraser') { setNavMode('scroll', { reason: 'toggle-quick-eraser' }); showHint('鼠标滑屏', 750); return 'off'; }
    if (!annotStrokes.length && nm === 'scroll' && !isAnnotBarOpen()) { showHint('当前无批注', 900); return false; }
    uiPrefs.annotVisible = true; saveUiPrefs(); setNavMode('annot-eraser', { reason: 'toggle-quick-eraser' }); showHint('批注橡皮', 850); return 'annot-eraser';
  }
  function releaseSpaceHold(silent) {
    if (!spaceHoldActive) return false;
    spaceHoldActive = false;
    if (isAnnotBarOpen() && getNavMode() === 'scroll') {
      blurActiveElement(); setNavMode(spaceSavedNavMode === 'annot-eraser' ? 'annot-eraser' : 'annot-pen', { reason: 'space-release' });
      if (!silent) showHint('画笔', 700); return true;
    }
    updateAnnotBarState(); return false;
  }
  function onNavModeChanged() {
    if (!isAnnotating()) { clearZeroHoverTap(); controlBypassActive = false; if (pointerCtrl && pointerCtrl.isActive()) pointerCtrl.forceEnd('nav-change'); hideEraserRing(); }
    else if (getNavMode() !== 'annot-eraser') hideEraserRing();
    refreshAllUi(false);
  }
  function onAnnotBarChanged() { refreshAllUi(true); }
  function onBrushChanged(payload) {
    var br = (payload && payload.brush) || getBrush(), prev = payload && payload.prev, src = payload && payload.opts && payload.opts.source;
    var toolChanged = !prev || prev.tool !== br.tool;
    if (toolChanged && isAnnotating() && src !== 'whiteboard-only' && src !== 'pen-btn' && src !== 'canvas-k3') {
      if (br.tool === 'eraser' && getNavMode() === 'annot-pen') setNavMode('annot-eraser', { reason: 'brush-sync' });
      else if (ANNOT_DRAW_CAPS.indexOf(br.tool) >= 0 && getNavMode() === 'annot-eraser') setNavMode('annot-pen', { reason: 'brush-sync' });
    }
    if (annotCanvasEl && annotCanvasEl.classList) annotCanvasEl.classList.toggle('is-eraser', getAnnotMode() === 'draw' && getEffectiveAnnotTool() === 'eraser');
    updateAnnotBarState();
  }
  function shouldYieldUndoToOtherSurface(isRedo) {
    if (!global.InkSession || !InkSession.getActiveSurface || !InkSession.getSurfaceAdapter) return false;
    var act = InkSession.getActiveSurface();
    if (!act || !act.surfaceId || act.surfaceId === 'page-annot' || act.surfaceId === 'dual-stem') return false;
    var ad = InkSession.getSurfaceAdapter(act.surfaceId);
    return !!(ad && (isRedo ? (ad.canRedo && ad.canRedo()) : (ad.canUndo && ad.canUndo())));
  }
  function registerInkSessionHooks() {
    if (!global.InkSession) return;
    if (InkSession.registerHoverSync) InkSession.registerHoverSync(syncHoverAt);
    if (InkSession.registerSurfaceAdapter) {
      var adapter = {
        el: null, capabilities: ['pen', 'highlighter', 'line', 'arrow'],
        undo: undo, redo: redo, canUndo: canUndo, canRedo: canRedo, clear: function () { return clearCurrentPage({ silent: true }); },
        hasInk: function () { return annotStrokes.length > 0; },
        beginCrossErase: beginCrossErase, eraseAtViewportPoint: eraseAtViewportPoint, endCrossErase: endCrossErase,
        toggleTool: function () { if (isAnnotating()) { var n = getNavMode() === 'annot-eraser' ? 'annot-pen' : 'annot-eraser'; setNavMode(n, { reason: 'adapter-toggle' }); return n; } return InkSession.toggleEraser({ source: 'page-annot' }); },
        getZone: function () { return getDualState().active ? 'dual-stem' : 'page-prose'; }
      };
      InkSession.registerSurfaceAdapter('page-annot', adapter); InkSession.registerSurfaceAdapter('dual-stem', adapter);
    }
    if (InkSession.registerEsc) InkSession.registerEsc('page-annot', 45, function () {
      if (!isAnnotBarOpen()) return false;
      var b = InkSession.getTopBlocker ? InkSession.getTopBlocker(['scratchpad']) : null;
      if (b && b.priority > 45) return false;
      closeAnnotBar(); return true;
    });
    if (InkSession.registerKeyHandler) {
      var TOOL_KEYS = { KeyP: 'pen', Digit1: 'pen', KeyH: 'highlighter', Digit2: 'highlighter', KeyL: 'line', Digit3: 'line', KeyA: 'arrow', Digit4: 'arrow', KeyR: 'rect', Digit5: 'rect', KeyO: 'ellipse', Digit6: 'ellipse', KeyE: 'eraser', Digit7: 'eraser' };
      InkSession.registerKeyHandler('page-annot', 55, 'keydown', function (e, ctx) {
        if (!e) return false;
        var kl = String(e.key || '').toLowerCase();
        if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyA' || kl === 'a')) {
          if (e.repeat) return true;
          var b = InkSession.getTopBlocker(['scratchpad']);
          if (b) { showHint(b.id === 'focus-paused' ? '先按 ESC 继续专注' : (b.id === 'focus-welcome' ? '请先入座开课或按 ESC 跳过开场' : '请先关闭当前弹窗'), 1500); return true; }
          toggleAnnotate(); return true;
        }
        if (ctx && ctx.inEditable) return false;
        if ((e.ctrlKey || e.metaKey) && !e.altKey && (isAnnotBarOpen() || isAnnotating())) {
          var isZ = (e.code === 'KeyZ' || kl === 'z') && !e.shiftKey, isY = (e.code === 'KeyY' || kl === 'y') || ((e.code === 'KeyZ' || kl === 'z') && e.shiftKey);
          if (isZ && !shouldYieldUndoToOtherSurface(false) && canUndo()) return undo();
          if (isY && !shouldYieldUndoToOtherSurface(true) && canRedo()) return redo();
          return false;
        }
        if (!isAnnotBarOpen() || e.altKey || e.ctrlKey || e.metaKey) return false;
        if (e.code === 'Space' || e.key === ' ' || e.keyCode === 32) {
          if (spaceHoldActive && e.repeat) return true;
          if (isAnnotating() && !e.repeat) { spaceHoldActive = true; spaceSavedNavMode = getNavMode(); setNavMode('scroll', { reason: 'space-hold' }); showHint('临时答题', 900); return true; }
          return false;
        }
        if (e.code === 'KeyV' || kl === 'v') {
          if (e.repeat) return true;
          spaceHoldActive = false;
          if (isAnnotating()) { setAnnotMode('passthrough'); showHint('答题', 800); } else { setAnnotMode('draw'); showHint('画笔', 800); }
          return true;
        }
        if (InkSession.getDrawer() === 'scratchpad') return false;
        var mapped = TOOL_KEYS[e.code] || TOOL_KEYS['Key' + kl.toUpperCase()];
        if (mapped) { selectAnnotTool(mapped === 'eraser' && getEffectiveAnnotTool() === 'eraser' ? (getBrush().lastDrawTool || 'pen') : mapped); return true; }
        if (e.key === '[' || e.code === 'BracketLeft') { selectAnnotSize(Math.max(0, getBrush().size - 1)); return true; }
        if (e.key === ']' || e.code === 'BracketRight') { selectAnnotSize(Math.min(2, getBrush().size + 1)); return true; }
        return false;
      });
      InkSession.registerKeyHandler('page-annot', 55, 'keyup', function (e) {
        if (e && spaceHoldActive && (e.code === 'Space' || e.key === ' ' || e.keyCode === 32)) { releaseSpaceHold(false); return true; }
        return false;
      });
    }
    if (InkSession.on) {
      InkSession.on('nav-change', onNavModeChanged); InkSession.on('annot-bar-change', onAnnotBarChanged); InkSession.on('brush-change', onBrushChanged);
      InkSession.on('drawer-change', function () { invalidateLayoutCaches(false); syncOverlayState(); if (isAnnotBarOpen()) { applyAnnotBarPos(); updateAnnotBarState(); } });
      InkSession.on('modal-change', function (p) { if (p && p.entry && p.entry.id === 'hw-dual-desk') { invalidateLayoutCaches(false); dualSvgLayer.dirty = true; syncOverlayState(); if (isAnnotBarOpen()) applyAnnotBarPos(); } });
      InkSession.on('layout-sync', function (p) { if (p && p.reason === 'dual-scroll') scheduleScrollSync(); else syncLayout({ forceRebuild: false }); });
      InkSession.on('context-change', function (p) { syncContext(false, p && p.page); syncLayout({ forceRebuild: true }); });
      InkSession.on('route-leave', function () { endAllActiveInteractions(); flushPendingSave(); syncOverlayState(); syncEntryButtons(); });
    }
  }

  /* ---------------- 生命周期：全局穿透、滚动监听、init / syncLayout / onPageRendered ---------------- */
  /* 笔可能直接换区，不能假定 pointerdown 之前一定收到悬停。只在落笔时重新路由一次，
     不合成指针事件，不转交拖动中的笔画，也不截获选项、工具条和模态层的交互。 */
  function onDocPointerDown(e) {
    if (!e || e.isPrimary === false || !annotCanvasEl || annotCanvasEl.hidden || !isAnnotating() ||
        spaceHoldActive || isActivelyDrawing() || !global.InkEngine || !InkEngine.beginOnCanvas) return;
    if (global.TabletMode && TabletMode.isPenBarrelOrRight && TabletMode.isPenBarrelOrRight(e)) return;
    var cx = e.clientX, cy = e.clientY, target = e.target;
    if (!target || !inPaddedBox(cx, cy, cx, cy, annotBounds, 0)) return;
    if (target === annotCanvasEl) {
      var hit = anchorApi && anchorApi.hitUnderlyingElement(cx, cy);
      if (!hit || !isOtherInkSurface(hit, cx, cy, getNavMode() === 'annot-eraser' || InkEngine.isTailEraserEvent(e))) return;
      controlBypassActive = true; annotCanvasEl.style.pointerEvents = 'none'; hideEraserRing();
      if (InkEngine.beginOnCanvas(hit, e)) { if (e.stopPropagation) e.stopPropagation(); return; }
      if (closestEl(hit, INTERACTIVE_CONTROL_SEL) && e.button === 0) armZeroHoverTapPassthrough(hit, e);
      return;
    }
    /* 笔尖落下时若刚从滑动切到橡皮，本次事件的目标仍是原来的讲义元素或专注模式左右留白(.main/body)。 */
    if ((!controlBypassActive && e.pointerType !== 'pen') || !isPageAnnotTarget(target) ||
        shouldBypassForElement(target, getNavMode(), cx, cy)) return;
    controlBypassActive = false; annotCanvasEl.style.pointerEvents = '';
    if (InkEngine.beginOnCanvas(annotCanvasEl, e) && e.stopPropagation) e.stopPropagation();
  }
  function syncHoverAt(cx, cy, radiusOverride, eventTarget) {
    if (!isAnnotating() || spaceHoldActive || isActivelyDrawing() || !annotCanvasEl || annotCanvasEl.hidden) return false;
    var nx = Number(cx), ny = Number(cy); if (!isFinite(nx) || !isFinite(ny)) return false;
    var rad = resolvedEraserRadius(radiusOverride);
    var isOtherEraserCanvas = function (el) { return !!(el && el.nodeType === 1 && el !== annotCanvasEl && el.classList && el.classList.contains('is-eraser')); };
    if (!inPaddedBox(nx, ny, nx, ny, annotBounds, 0)) {
      if (controlBypassActive) { controlBypassActive = false; annotCanvasEl.style.pointerEvents = ''; }
      var overEl = eventTarget || (anchorApi ? anchorApi.hitUnderlyingElement(nx, ny) : null);
      if (isOtherEraserCanvas(overEl)) showEraserRing(nx, ny, false, rad, overEl);
      else hideEraserRing();
      return true;
    }
    var hit = anchorApi ? anchorApi.hitUnderlyingElement(nx, ny) : null;
    var bypass = shouldBypassForElement(hit, getNavMode(), nx, ny);
    if (bypass !== controlBypassActive) { controlBypassActive = bypass; annotCanvasEl.style.pointerEvents = bypass ? 'none' : ''; }
    if (!bypass && getEffectiveAnnotTool() === 'eraser') showEraserRing(nx, ny, false, rad, 'page-annot');
    else if (isOtherEraserCanvas(hit)) showEraserRing(nx, ny, false, rad, hit);
    else if (isOtherEraserCanvas(eventTarget)) showEraserRing(nx, ny, false, rad, eventTarget);
    else hideEraserRing();
    return true;
  }
  function onDocPointerMove(e) {
    if (!e || (annotCanvasEl && !isElConnected(annotCanvasEl))) return;
    if (annotBarEl && !annotBarEl.hidden && !e.buttons && annotBarEl.classList.contains('is-idle')) {
      annotProximityPt = { x: e.clientX || 0, y: e.clientY || 0 };
      if (annotProximityRaf == null) {
        scheduleRaf(function (id) { annotProximityRaf = id; }, function () {
          if (!annotBarEl || annotBarEl.hidden || !annotProximityPt || !annotBarEl.classList.contains('is-idle')) return;
          var r = annotBarEl.getBoundingClientRect ? annotBarEl.getBoundingClientRect() : null, p = annotProximityPt;
          if (r && inPaddedBox(p.x, p.y, p.x, p.y, r, ANNOT_WAKE_MARGIN)) wakeAnnotBar();
        });
      }
    }
    if (e.buttons) return;
    syncHoverAt(e.clientX, e.clientY, null, e.target);
  }
  function isInnerScrollEvent(e) {
    var t = e && e.target, d0 = doc();
    if (!t || t === d0 || t === global || (d0 && (t === d0.documentElement || t === d0.body))) return false;
    return !!(t.closest && t.closest(SCROLLABLE_HINT_SEL));
  }
  function onAnyScroll(e) {
    if (!activeStroke && !annotStrokes.length && getAnnotMode() === 'off') return;
    activeFrame = null; if (!shouldShowAnnotLayer()) return;
    if (isInnerScrollEvent(e) || activeStroke || mainSvgLayer.hasSticky || dualSvgLayer.hasSticky || mainSvgLayer.hasInnerScroll) scheduleScrollSync();
  }
  function onCaptureInnerScroll(e) { if (isInnerScrollEvent(e)) onAnyScroll(e); }

  function init() {
    if (initialized) return true;
    var d = doc(); if (!d || !d.body) return false;
    initialized = true;
    annotCanvasEl = (d.getElementById && d.getElementById('scratchpadAnnotCanvas')) || hEl('canvas#scratchpadAnnotCanvas.scratchpad-annot-canvas', { hidden: true, 'aria-label': '原题透明批注画布', 'data-ink-canvas': '1' });
    if (!annotCanvasEl.parentNode) d.body.appendChild(annotCanvasEl);
    annotCanvasEl.addEventListener('wheel', onAnnotWheel, { passive: false });
    annotCanvasEl.addEventListener('contextmenu', function (e) { if (e && e.preventDefault) e.preventDefault(); });
    annotCanvasEl.addEventListener('pointerleave', function () { if (!isActivelyDrawing()) hideEraserRing('page-annot'); });
    if (global.InkEngine && InkEngine.createDualCanvasRenderer) liveRenderer = InkEngine.createDualCanvasRenderer(null, annotCanvasEl, { width: annotCanvasW, height: annotCanvasH, dpr: annotCanvasDpr });
    attachPointerController();
    annotBarEl = (d.getElementById && d.getElementById('scratchpadAnnotBar')) || buildAnnotBar();
    if (!annotBarEl.parentNode) d.body.appendChild(annotBarEl);
    ensureEraserRing();
    if (typeof global.MutationObserver === 'function' && d.documentElement) {
      themeObserver = new global.MutationObserver(function () {
        if (!isElConnected(annotCanvasEl)) return;
        if (shouldShowAnnotLayer() || isAnnotBarOpen()) { mainSvgLayer.dirty = true; dualSvgLayer.dirty = true; updateAnnotBarState(); renderAllSvgLayers(true); }
      });
      themeObserver.observe(d.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-dark-paper'] });
    }
    bindTransitionListeners(); registerInkSessionHooks();
    if (d.addEventListener) {
      d.addEventListener('pointerdown', onDocPointerDown, true);
      d.addEventListener('pointermove', onDocPointerMove, { passive: true, capture: true });
      d.addEventListener('scroll', onCaptureInnerScroll, { passive: true, capture: true });
      d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'hidden') { releaseSpaceHold(true); flushPendingSave(); } });
    }
    if (global.addEventListener) {
      global.addEventListener('pagehide', flushPendingSave);
      global.addEventListener('blur', function () { endAllActiveInteractions(); releaseSpaceHold(true); });
      global.addEventListener('scroll', onAnyScroll, { passive: true });
      global.addEventListener('resize', function () { invalidateLayoutCaches(false); if (isAnnotBarOpen()) applyAnnotBarPos(); if (shouldShowAnnotLayer()) { syncAnnotOverlayBounds(); scheduleLayoutSync(false); } });
    }
    return true;
  }
  function syncLayout(opts) {
    init();
    var fast = !!(opts && opts.fast), forceRebuild = (opts && opts.forceRebuild !== undefined) ? !!opts.forceRebuild : !fast;
    invalidateLayoutCaches(fast);
    var show = shouldShowAnnotLayer(); syncViewObservers(show);
    if (!show) { clearAndHideSvg(mainSvgLayer); clearAndHideSvg(dualSvgLayer); return false; }
    syncAnnotOverlayBounds(); renderAllSvgLayers(forceRebuild);
    if (isAnnotBarOpen()) applyAnnotBarPos();
    return true;
  }
  function onPageRendered(page) {
    init(); invalidateLayoutCaches(false); lastEntryBtnSig = ''; wheelTargetCache.el = null;
    syncContext(false, page); refreshAllUi(true); syncLayout({ forceRebuild: true });
  }
  function onPageCleanup() { flushPendingSave(); clearZeroHoverTap(); invalidateLayoutCaches(false); wheelTargetCache.el = null; }
  if (global.PageLifecycle) {
    if (PageLifecycle.registerDraftFlusher) PageLifecycle.registerDraftFlusher('page-annotator', flushPendingSave);
    if (PageLifecycle.registerPageCleanup) PageLifecycle.registerPageCleanup('page-annotator', '*', onPageCleanup);
  }

  global.PageAnnotator = {
    init: init, onPageRendered: onPageRendered, syncLayout: syncLayout, syncAnnotLayout: syncLayout,
    flushPendingSave: flushPendingSave, flushSave: flushPendingSave,
    isAnnotating: isAnnotating, isAnnotBarOpen: isAnnotBarOpen, getAnnotMode: getAnnotMode, setAnnotMode: setAnnotMode,
    openAnnotBar: openAnnotBar, openAnnotate: openAnnotBar, closeAnnotBar: closeAnnotBar, closeAnnotate: closeAnnotBar,
    toggleAnnotate: toggleAnnotate, pauseAnnotate: pauseAnnotate,
    toggleAnnotVisible: toggleAnnotVisible, isAnnotVisible: function () { return !!uiPrefs.annotVisible; },
    setAnnotBarCollapsed: setAnnotBarCollapsed, toggleAnnotBarCollapsed: function () { return setAnnotBarCollapsed(!uiPrefs.annotBarCollapsed); },
    isAnnotBarCollapsed: function () { return !!uiPrefs.annotBarCollapsed; },
    canQuickAnnotate: canQuickAnnotate, setQuickAnnotMode: setQuickAnnotMode, exitQuickAnnotModes: exitQuickAnnotModes,
    toggleQuickAnnotEraser: toggleQuickAnnotEraser, isQuickAnnotActive: isQuickAnnotActive,
    beginTempStroke: beginTempStroke, startQuickAnnotStroke: startQuickAnnotStroke, moveQuickAnnotStroke: moveQuickAnnotStroke, endQuickAnnotStroke: endQuickAnnotStroke,
    beginCrossErase: beginCrossErase, eraseAtViewportPoint: eraseAtViewportPoint, endCrossErase: endCrossErase,
    undo: undo, redo: redo, canUndo: canUndo, canRedo: canRedo, clearCurrentPage: clearCurrentPage, clearAnnotPage: clearCurrentPage,
    hasStrokes: function () { return annotStrokes.length > 0; }, getStrokeCount: function () { return annotStrokes.length; },
    getContextKey: function () { return currentCtx ? currentCtx.key : 'general'; }, getContext: function () { return Object.assign({}, currentCtx); },
    getState: function () {
      return { annotBarOpen: isAnnotBarOpen(), annotBarCollapsed: !!uiPrefs.annotBarCollapsed, annotMode: getAnnotMode(), navMode: getNavMode(), quickAnnotActive: isQuickAnnotActive(), spaceHoldActive: !!spaceHoldActive, annotVisible: !!uiPrefs.annotVisible, annotStrokeCount: annotStrokes.length, annotCanUndo: canUndo(), annotCanRedo: canRedo(), dualDeskActive: getDualState().active, contextKey: currentCtx ? currentCtx.key : 'general', contextTitle: currentCtx ? currentCtx.title : '通用草稿本' };
    },
    exportAnnotRegionDataUrl: exportAnnotRegionDataUrl, exportRegionDataUrl: exportAnnotRegionDataUrl,
    showHint: showHint, showEraserRing: showEraserRing, hideEraserRing: hideEraserRing, syncEntryButtons: syncEntryButtons,
    _addStrokeForTest: function (stroke) {
      init(); var st = cloneStrokes([stroke])[0]; if (!st.anchor) st.anchor = { kind: 'view', key: 'view', norm: false };
      pushUndoSnapshot(); annotStrokes.push(st); setPageActiveSurface(getDualState().active); afterStrokeMutation(true);
    }
  };
})(typeof window !== 'undefined' ? window : this);
