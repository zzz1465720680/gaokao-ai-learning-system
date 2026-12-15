/* ==========================================================================
   scratchpad.js — 上课无限画板草稿纸抽屉 + window.Scratchpad 向后兼容门面
   --------------------------------------------------------------------------
   1. 草稿纸抽屉：右侧分屏 / 底部抽屉双形态、#scratchpadCanvas 静态层 +
      #scratchpadLiveCanvas 透明活层（接入 InkEngine 双层增量渲染与指针控制器）、
      CSS 点阵/方格/横线底纹 + GPU translate3d/scale 零重绘平移缩放（120ms 定格）、
      套索选区/移动/四角等比缩放、多页管理、按课自动暂存（gk.scratchpad.v1）、发给 AI；
   2. 三区协同：接入 InkSession 共享笔具与能力投影、独立抽屉生命周期（关草稿纸不锁屏）、
      表面适配器注册、浮层门禁/ESC 分层退栈/按键统一路由、左右跨画布不断笔连续擦除握手；
   3. 兼容门面：原题/页内透明批注 API 全量安全转发至 window.PageAnnotator（未挂载优雅降级）。
   快捷键：
     Alt+S 开关草稿纸；Alt+Shift+A 开关原题批注条（Alt+A 已让位 K2 问 AI）；
     V 原题批注画笔⇄答题；Space 白板临时抓手平移；ESC 有选区先清选区，否则后开先关退栈；
     P/H/L/A/R/O/E/S/G 与 1–9 切工具，[ / ] 调粗细，Delete/Backspace 删选区，
     滚轮平移 / Shift+滚轮横移 / Ctrl+滚轮缩放 / Ctrl+0/+- 视图，Ctrl+Z/Y 撤销重做。
   严格 ES5 IIFE（仅 var / function），零外部依赖。
   ========================================================================== */
(function (global) {
  'use strict';

  var h = UI.h, SVG_NS = 'http://www.w3.org/2000/svg';
  var STORAGE_KEY = 'gk.scratchpad.v1', PREFS_KEY = 'gk.scratchpad.prefs.v1';
  var MAX_COURSES = 30, MAX_PAGES = 10, MAX_HISTORY = 80;
  var MIN_ZOOM = 0.25, MAX_ZOOM = 4.0, ZOOM_STEP = 1.2;
  var MIN_WIDTH = 340, DEFAULT_WIDTH = 460, COLLAPSE_WIDTH = 220;
  var MIN_HEIGHT = 200, DEFAULT_HEIGHT = 320, COLLAPSE_HEIGHT = 130;
  var SHIFT_MIN_REMAIN = 520, VIEW_SETTLE_MS = 120;

  var WB_CAPS = ['pen', 'highlighter', 'line', 'arrow', 'rect', 'ellipse', 'eraser', 'lasso', 'pan'];
  var FALLBACK_STUDY_PAGES = {
    courseStudy: true, subjectStudy: true, physicsStudy: true, remediationStudy: true,
    paperStudy: true, topicTest: true, physicsCheck: true, chineseWorkbench: true,
    'chinese-workbench': true, lesson: true, extracurricular: true
  };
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
  var PAPERS = [
    { id: 'dots', label: '点阵' }, { id: 'grid', label: '方格' },
    { id: 'lined', label: '横线' }, { id: 'blank', label: '空白' }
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
  var WB_EXTRA_TOOLS = [
    { id: 'lasso', label: '套索选择（自由圈选或点击单笔 · 拖动移动 · 拖四角等比缩放 · Delete 删除）', key: 'S', icon: 'lasso', wbOnly: true },
    { id: 'pan', label: '抓手平移（拖动画布漫游 · 滚轮/中键/空格也可平移）', key: 'G', icon: 'hand', wbOnly: true }
  ];
  var NON_TEXT_INPUTS = { radio: 1, checkbox: 1, button: 1, submit: 1, reset: 1, range: 1, color: 1, file: 1, image: 1, hidden: 1 };
  var CODE_TO_TOOL = { KeyP: 'pen', Digit1: 'pen', KeyH: 'highlighter', Digit2: 'highlighter', KeyL: 'line', Digit3: 'line', KeyA: 'arrow', Digit4: 'arrow', KeyR: 'rect', Digit5: 'rect', KeyO: 'ellipse', Digit6: 'ellipse', KeyE: 'eraser', Digit7: 'eraser' };
  var KEY_TO_TOOL = { p: 'pen', '1': 'pen', h: 'highlighter', '2': 'highlighter', l: 'line', '3': 'line', a: 'arrow', '4': 'arrow', r: 'rect', '5': 'rect', o: 'ellipse', '6': 'ellipse', e: 'eraser', '7': 'eraser' };

  /* ---------------- 核心状态分组 ---------------- */
  var prefs = loadPrefs();
  var localBrush = { tool: prefs.tool || 'pen', lastDrawTool: (prefs.tool && prefs.tool !== 'eraser' && !isWbOnlyTool(prefs.tool)) ? prefs.tool : 'pen', color: prefs.color || 'ink', size: (prefs.size === 0 || prefs.size === 1 || prefs.size === 2) ? prefs.size : 1, eraserRadius: 14 };
  var openState = false, dragging = false, dirty = false, saveTimer = null, statusNote = '';
  var currentCtx = { key: 'general', title: '通用草稿本', isStudyPage: false };
  var pages = [{ strokes: [], view: defaultView() }], pageIndex = 0;
  var undoStacks = [[]], redoStacks = [[]], lastEditedSurface = 'whiteboard';
  var layerSeq = 0, boardOpenedSeq = 0, annotOpenedSeq = 0;
  var canvasW = 460, canvasH = 520, canvasDpr = 1, rasterView = defaultView(), viewSettleTimer = null;
  var wbSpacePanActive = false, shiftKeyHeld = false, lastEntryBtnSig = '';
  var storageBucketCache = Object.create(null), renderApi = null, dualRenderer = null, pointerCtrl = null;
  var cachedStageRect = null, lastPointerScreen = null, activeWorldStroke = null, activeHasPressure = false;
  var pan = { startClient: null, startView: null, moved: false };
  var er = { snap: null, changed: false, prev: null, peerActive: false, peer: null };
  var sel = { indices: [], lasso: null, mode: null, startW: null, origBounds: null, origStrokes: null, changed: false, shift: false, exclude: null };
  var ring = { el: null, visible: false, pressed: false, x: -99999, y: -99999 };
  var hint = { el: null, timer: null, raf: null };
  var cancelResizeDrag = null, themeObserver = null, stageResizeObserver = null, toolbarBrushCache = null;
  var ui = {}; /* DOM 节点注册表 */

  /* ---------------- 基础辅助与 InkSession/PageAnnotator 桥接 ---------------- */
  function doc() { return global.document || null; }
  function round1(n) { return Math.round(Number(n || 0) * 10) / 10; }
  function round3(n) { return Math.round(Number(n || 0) * 1000) / 1000; }
  function round4(n) { return Math.round(Number(n || 0) * 10000) / 10000; }
  function cloneStrokes(arr) { return JSON.parse(JSON.stringify(arr || [])); }
  function isNodeAlive(el) { return !!(el && el.isConnected !== false); }
  function defaultView() { return { x: 0, y: 0, zoom: 1 }; }
  function isWbOnlyTool(id) { return id === 'lasso' || id === 'pan'; }
  function findIn(arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; }
  function findTool(id) { return findIn(TOOLS, id) || findIn(WB_EXTRA_TOOLS, id); }
  function isLampPaperMode() {
    if (global.InkSession && InkSession.isLampPaperMode) return InkSession.isLampPaperMode();
    var r = doc() && doc().documentElement; return !!(r && r.getAttribute('data-theme') === 'dark' && r.getAttribute('data-dark-paper') === 'lamp');
  }
  function isDarkTheme() {
    if (global.InkSession && InkSession.isDarkTheme) return InkSession.isDarkTheme();
    var r = doc() && doc().documentElement; return !!(r && r.getAttribute('data-theme') === 'dark' && r.getAttribute('data-dark-paper') !== 'lamp');
  }
  function resolveColorHex(colorId, forceLight) {
    if (global.InkSession && InkSession.resolveColorHex) return InkSession.resolveColorHex(colorId, forceLight);
    var c = findIn(COLORS, colorId) || COLORS[0]; return (forceLight ? false : isDarkTheme()) ? c.dark : c.light;
  }
  function sizeWidth(idx) { return (global.InkSession && InkSession.sizeWidth) ? InkSession.sizeWidth(idx) : (SIZES[idx] || SIZES[1]).width; }
  function sanitizeView(raw) {
    if (!raw || typeof raw !== 'object') return defaultView();
    var z = Number(raw.zoom); z = round4(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, (!isFinite(z) || z <= 0) ? 1 : z)));
    return { x: isFinite(Number(raw.x)) ? round1(raw.x) : 0, y: isFinite(Number(raw.y)) ? round1(raw.y) : 0, zoom: z };
  }
  function getRenderApi() {
    if (!renderApi && global.ScratchpadRender && ScratchpadRender.create) {
      renderApi = ScratchpadRender.create({ doc: doc, SVG_NS: SVG_NS, MIN_ZOOM: MIN_ZOOM, defaultView: defaultView, round1: round1, resolveColorHex: resolveColorHex, isDarkTheme: isDarkTheme, isLampPaperMode: isLampPaperMode });
    }
    return renderApi;
  }
  function svgIcon(name) {
    var api = getRenderApi(); if (api && api.svgIcon) return api.svgIcon(name);
    var d = doc(); if (!d || !d.createElementNS) return h('span');
    var svg = d.createElementNS(SVG_NS, 'svg'); svg.setAttribute('viewBox', '0 0 20 20'); svg.setAttribute('aria-hidden', 'true'); return svg;
  }
  function getBrush() {
    if (global.InkSession && InkSession.getBrush) return InkSession.getBrush();
    var sw = sizeWidth(localBrush.size);
    return { tool: localBrush.tool, lastDrawTool: localBrush.lastDrawTool, color: localBrush.color, size: localBrush.size, sizeWidth: sw, highlighterSize: round1(sw * 5.2), eraserRadius: localBrush.eraserRadius || 14, eraserMode: 'stroke' };
  }
  function getWbTool(pointerType) {
    if (global.InkSession && InkSession.getCanvasTool) {
      var tool = InkSession.getCanvasTool(WB_CAPS, pointerType);
      return tool === 'scroll' ? 'pan' : tool;
    }
    return (global.InkSession && InkSession.getEffectiveTool) ? InkSession.getEffectiveTool(WB_CAPS) : (localBrush.tool || 'pen');
  }
  function writeBrushPatch(patch, opts) {
    if (!patch || typeof patch !== 'object') return getBrush();
    if (global.InkSession && InkSession.setBrush) { var res = InkSession.setBrush(patch, opts); prefs.tool = res.tool; prefs.color = res.color; prefs.size = res.size; savePrefs(); return res; }
    if (typeof patch.tool === 'string' && findTool(patch.tool)) { localBrush.tool = patch.tool; if (patch.tool !== 'eraser' && !isWbOnlyTool(patch.tool)) localBrush.lastDrawTool = patch.tool; }
    if (typeof patch.color === 'string' && findIn(COLORS, patch.color)) localBrush.color = patch.color;
    if (patch.size === 0 || patch.size === 1 || patch.size === 2) localBrush.size = patch.size;
    prefs.tool = localBrush.tool; prefs.color = localBrush.color; prefs.size = localBrush.size; savePrefs(); return getBrush();
  }
  function callPA(names, args, fallback) {
    var api = global.PageAnnotator; if (!api) return fallback;
    var list = Array.isArray(names) ? names : [names];
    for (var i = 0; i < list.length; i++) if (typeof api[list[i]] === 'function') return api[list[i]].apply(api, args || []);
    return fallback;
  }
  function setPressed(el, on) { if (!el) return; if (el.classList) el.classList.toggle('is-active', !!on); el.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  function notifyTabletBadge() { if (global.TabletMode && TabletMode.syncAnnotBadge) TabletMode.syncAnnotBadge(); }
  function getLastActiveSurface() {
    var act = (global.InkSession && InkSession.getActiveSurface) ? InkSession.getActiveSurface() : null;
    if (act && act.surfaceId) { if (act.surfaceId === 'page-annot' || act.surfaceId === 'dual-stem') return 'page'; if (act.surfaceId === 'whiteboard') return 'whiteboard'; }
    return lastEditedSurface;
  }
  function markWbActiveSurface() { lastEditedSurface = 'whiteboard'; if (global.InkSession && InkSession.setActiveSurface) InkSession.setActiveSurface('whiteboard', 'whiteboard', ui.panel || null); }
  function getAnnotStateSnap() {
    var st = callPA(['getState'], [], null);
    if (st && typeof st === 'object') {
      return { annotBarOpen: !!st.annotBarOpen, annotBarCollapsed: !!st.annotBarCollapsed, annotMode: st.annotMode || 'off', quickAnnotEraserMode: !!st.quickAnnotEraserMode, spaceHoldActive: !!st.spaceHoldActive, annotVisible: st.annotVisible !== false, annotStrokeCount: Number(st.annotStrokeCount || st.strokeCount || 0), annotCanUndo: !!(st.annotCanUndo !== undefined ? st.annotCanUndo : st.canUndo), annotCanRedo: !!(st.annotCanRedo !== undefined ? st.annotCanRedo : st.canRedo) };
    }
    var nav = (global.InkSession && InkSession.getNavMode) ? InkSession.getNavMode() : 'scroll';
    var bar = !!callPA(['isAnnotBarOpen'], [], !!(global.InkSession && InkSession.isAnnotBarOpen && InkSession.isAnnotBarOpen()));
    return { annotBarOpen: bar, annotBarCollapsed: false, quickAnnotEraserMode: nav === 'annot-eraser' && !bar, spaceHoldActive: false, annotMode: callPA(['getAnnotMode'], [], (nav === 'annot-pen' || nav === 'annot-eraser') ? 'draw' : (bar ? 'passthrough' : 'off')), annotVisible: !!callPA(['isAnnotVisible', 'isVisible'], [], true), annotStrokeCount: Number(callPA(['getStrokeCount'], [], 0) || 0), annotCanUndo: !!callPA(['canUndo'], [], false), annotCanRedo: !!callPA(['canRedo'], [], false) };
  }
  function isAnnotBarOpen() { return getAnnotStateSnap().annotBarOpen; }
  function isAnnotating() {
    var api = global.PageAnnotator; if (api && api.isAnnotating) return !!api.isAnnotating();
    return !!(global.InkSession && ((InkSession.isAnnotating && InkSession.isAnnotating()) || (InkSession.isAnnotBarOpen && InkSession.isAnnotBarOpen())));
  }
  function getAnnotMode() { return getAnnotStateSnap().annotMode; }
  function canCrossEraseAnnot() {
    var api = global.PageAnnotator; if (!api || typeof api.eraseAtViewportPoint !== 'function') return false;
    var st = getAnnotStateSnap();
    return st.annotStrokeCount > 0 && st.annotVisible && (st.annotMode === 'draw' || !!(global.InkSession && InkSession.isAnnotating && InkSession.isAnnotating()));
  }

  /* ---------------- 偏好、上下文与按课分桶持久化（gk.scratchpad.v1） ---------------- */
  function loadPrefs() {
    var b = { dock: 'right', width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT, tool: 'pen', color: 'ink', size: 1, paper: 'dots' };
    try {
      var raw = global.localStorage && global.localStorage.getItem(PREFS_KEY), p = raw ? JSON.parse(raw) : null;
      if (!p || typeof p !== 'object') return b;
      if (p.dock === 'right' || p.dock === 'bottom') b.dock = p.dock;
      if (isFinite(Number(p.width)) && Number(p.width) >= MIN_WIDTH) b.width = Math.round(Number(p.width));
      if (isFinite(Number(p.height)) && Number(p.height) >= MIN_HEIGHT) b.height = Math.round(Number(p.height));
      if (typeof p.tool === 'string' && findTool(p.tool)) b.tool = p.tool;
      if (typeof p.color === 'string' && findIn(COLORS, p.color)) b.color = p.color;
      if (p.size === 0 || p.size === 1 || p.size === 2) b.size = p.size;
      if (typeof p.paper === 'string' && findIn(PAPERS, p.paper)) b.paper = p.paper;
    } catch (e) {}
    return b;
  }
  function savePrefs() {
    try {
      if (!global.localStorage) return;
      var raw = global.localStorage.getItem(PREFS_KEY), m = {};
      if (raw) { try { m = JSON.parse(raw) || {}; } catch (e2) { m = {}; } }
      m.dock = prefs.dock; m.width = prefs.width; m.height = prefs.height; m.paper = prefs.paper; m.tool = prefs.tool; m.color = prefs.color; m.size = prefs.size;
      global.localStorage.setItem(PREFS_KEY, JSON.stringify(m));
    } catch (e) {}
  }
  function subjectLabel(sid) { return (global.Subjects && Subjects.registry && Subjects.registry[sid] && Subjects.registry[sid].name) || ''; }
  function isStudyPageName(page) {
    if (global.InkSession && InkSession.isStudyPage) return InkSession.isStudyPage(page);
    return !!FALLBACK_STUDY_PAGES[page !== undefined ? String(page || '') : ((global.App && App.current) ? String(App.current() || '') : '')];
  }
  function resolveContext(pageArg) {
    if (global.InkSession && InkSession.resolveContext) {
      var ic = InkSession.resolveContext(pageArg);
      return { key: String(ic.baseKey || ic.key || 'general'), fullKey: String(ic.key || ic.baseKey || 'general'), title: String(ic.title || '通用草稿本'), isStudyPage: !!ic.isStudyPage, page: ic.page || '' };
    }
    var page = pageArg !== undefined ? String(pageArg || '') : ((global.App && App.current) ? String(App.current() || '') : '');
    var cur = (global.StudySupport && StudySupport.current) ? StudySupport.current() : null;
    if (cur && cur.key) { var sn = subjectLabel(cur.subject); return { key: String(cur.key), title: sn ? (sn + ' · ' + (cur.title || cur.id)) : (cur.title || cur.id || '当前课程'), isStudyPage: true, page: page }; }
    var S = (global.Store && Store.get) ? Store.get() : null, u = (S && S.ui) || {};
    if (page === 'remediationStudy') return { key: 'remediation:' + (u.remediationId || 'default'), title: '错题补习草稿', isStudyPage: true, page: page };
    if (page === 'paperStudy') return { key: 'paper:' + (u.paperId || 'default'), title: '试卷练习草稿', isStudyPage: true, page: page };
    if (page === 'topicTest') { var tt = u.topicTest || {}; return { key: 'topicTest:' + (tt.runId || tt.id || tt.subject || 'general'), title: '专题测试草稿', isStudyPage: true, page: page }; }
    if (page === 'physicsCheck') return { key: 'physicsCheck:' + (u.physicsCheck || 'default'), title: '物理 · 独立检测草稿', isStudyPage: true, page: page };
    if (page === 'chineseWorkbench' || page === 'chinese-workbench') {
      var cw = (global.Pages && Pages.chineseWorkbench && Pages.chineseWorkbench.getContextInfo) ? Pages.chineseWorkbench.getContextInfo() : null;
      return (cw && cw.itemId) ? { key: 'chineseWorkbench:' + String(cw.section || 'default') + ':' + String(cw.itemId), title: '语文训练 · ' + (cw.title || cw.itemId), isStudyPage: true, page: page } : { key: 'chineseWorkbench', title: '语文训练草稿', isStudyPage: true, page: page };
    }
    if (page === 'lesson') return { key: 'english:lesson:' + (u.lessonDay || '1'), title: '英语课程草稿', isStudyPage: true, page: page };
    return { key: 'general', title: '通用草稿本', isStudyPage: !!FALLBACK_STUDY_PAGES[page], page: page };
  }

  function readStorageBucket(key) {
    try {
      var raw = global.localStorage && global.localStorage.getItem(key);
      if (!raw) { delete storageBucketCache[key]; return { version: 1, courses: {} }; }
      var c = storageBucketCache[key];
      if (c && c.raw === raw && c.obj && c.obj.courses) return c.obj;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.courses || typeof parsed.courses !== 'object') { delete storageBucketCache[key]; return { version: 1, courses: {} }; }
      storageBucketCache[key] = { raw: raw, obj: parsed };
      return parsed;
    } catch (e) { delete storageBucketCache[key]; return { version: 1, courses: {} }; }
  }
  function sortCourseKeysOldest(courses) {
    return Object.keys(courses || {}).sort(function (a, b) {
      return String((courses[a] && courses[a].updatedAt) || '').localeCompare(String((courses[b] && courses[b].updatedAt) || ''));
    });
  }
  function writeStorageBucket(key, rootObj, keepKey) {
    if (!global.localStorage) return false;
    var keys = sortCourseKeysOldest(rootObj.courses);
    for (var i = 0, rem = keys.length - MAX_COURSES; i < keys.length && rem > 0; i++) {
      if (keys[i] !== keepKey) { delete rootObj.courses[keys[i]]; rem--; }
    }
    for (var attempt = 0; attempt < 8; attempt++) {
      try {
        var ser = JSON.stringify(rootObj);
        global.localStorage.setItem(key, ser);
        storageBucketCache[key] = { raw: ser, obj: rootObj };
        return true;
      } catch (err) {
        var evict = sortCourseKeysOldest(rootObj.courses).filter(function (k) { return k !== keepKey; });
        if (!evict.length) return false;
        delete rootObj.courses[evict[0]];
      }
    }
    return false;
  }
  function courseHasContent(list) {
    if (!Array.isArray(list)) return false;
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].strokes && list[i].strokes.length) return true;
    return false;
  }
  function sanitizePages(rawPages) {
    if (!Array.isArray(rawPages) || !rawPages.length) return [{ strokes: [], view: defaultView() }];
    var out = [];
    for (var i = 0; i < rawPages.length && i < MAX_PAGES; i++) {
      var p = rawPages[i];
      var list = (p && Array.isArray(p.strokes)) ? p.strokes.filter(function (st) { return st && typeof st === 'object' && typeof st.tool === 'string'; }) : [];
      out.push({ strokes: cloneStrokes(list), view: sanitizeView(p && p.view) });
    }
    return out.length ? out : [{ strokes: [], view: defaultView() }];
  }
  function loadCourseData(ctx) {
    var entry = readStorageBucket(STORAGE_KEY).courses[ctx.key];
    if (entry && Array.isArray(entry.pages) && entry.pages.length) {
      pages = sanitizePages(entry.pages);
      pageIndex = Math.max(0, Math.min(pages.length - 1, Number(entry.pageIndex) || 0));
    } else {
      pages = [{ strokes: [], view: defaultView() }]; pageIndex = 0;
    }
    resetSelectionState();
    undoStacks = pages.map(function () { return []; });
    redoStacks = pages.map(function () { return []; });
    dirty = false;
    statusNote = courseHasContent(pages) ? '已载入本课暂存草稿（仅本机）' : '仅本机暂存（不随主备份导出）';
    var v = pageView(); rasterView = { x: v.x, y: v.y, zoom: v.zoom };
  }
  function commitSave() {
    if (saveTimer) { global.clearTimeout(saveTimer); saveTimer = null; }
    if (!currentCtx || !currentCtx.key) return true;
    var rootObj = readStorageBucket(STORAGE_KEY);
    if (!courseHasContent(pages)) {
      var clearedOk = true;
      if (rootObj.courses && Object.prototype.hasOwnProperty.call(rootObj.courses, currentCtx.key)) {
        delete rootObj.courses[currentCtx.key];
        clearedOk = writeStorageBucket(STORAGE_KEY, rootObj, currentCtx.key);
      }
      dirty = !clearedOk;
      statusNote = clearedOk ? '空白草稿纸 · 仅本机暂存' : '本机存储写入失败，待重试保存';
      updateChromeState();
      return clearedOk;
    }
    rootObj.courses[currentCtx.key] = { title: currentCtx.title, updatedAt: new Date().toISOString(), pageIndex: pageIndex, pages: pages };
    var ok = writeStorageBucket(STORAGE_KEY, rootObj, currentCtx.key);
    dirty = !ok;
    statusNote = ok ? '仅本机暂存（不随主备份导出）' : '本机存储空间不足，暂仅当前会话保留（未落盘）';
    updateChromeState();
    return ok;
  }
  function scheduleSave() {
    dirty = true; statusNote = '正在暂存…'; updateChromeState();
    if (saveTimer) global.clearTimeout(saveTimer);
    var run = function () {
      saveTimer = null;
      if (dragging || (pointerCtrl && pointerCtrl.isActive())) { saveTimer = global.setTimeout(run, 700); return; }
      commitSave();
    };
    saveTimer = global.setTimeout(run, 1000);
  }
  function finishBoardInput() {
    if (pointerCtrl && pointerCtrl.isActive()) pointerCtrl.forceEnd('finish');
  }
  function flushSave() {
    finishBoardInput();
    var wbOk = true;
    if (saveTimer || dirty) wbOk = commitSave();
    var paRes = callPA(['flushPendingSave', 'flushSave'], [], true);
    var paOk = paRes !== false && !(paRes && paRes.ok === false);
    return !!(wbOk && paOk);
  }
  function syncContext(forceReload, pageArg) {
    var next = resolveContext(pageArg);
    var changed = !currentCtx || currentCtx.key !== next.key;
    var studyChanged = !currentCtx || currentCtx.isStudyPage !== next.isStudyPage;
    var titleChanged = !currentCtx || currentCtx.title !== next.title;
    if (!changed && !forceReload && !studyChanged) { currentCtx = next; if (titleChanged && openState) updateHeader(); return; }
    if (changed) {
      finishBoardInput();
      if (saveTimer || dirty) commitSave();
      currentCtx = next; loadCourseData(currentCtx);
      if (openState) { updateHeader(); updateChromeState(true); settleViewTransformNow(); }
    } else {
      currentCtx = next;
      if (forceReload) { loadCourseData(currentCtx); if (openState) settleViewTransformNow(); }
      if (openState) updateHeader();
    }
    syncEntryButtons();
  }

  /* ---------------- 几何、相机与套索选区 ---------------- */
  function currentPage() {
    if (!pages[pageIndex]) pages[pageIndex] = { strokes: [], view: defaultView() };
    if (!pages[pageIndex].view) pages[pageIndex].view = defaultView();
    return pages[pageIndex];
  }
  function pageView(p) { var pg = p || currentPage(); if (!pg.view) pg.view = defaultView(); return pg.view; }
  function screenToWorld(sx, sy, v) { var vw = v || pageView(); return { x: round1(vw.x + sx / vw.zoom), y: round1(vw.y + sy / vw.zoom) }; }
  function worldToScreen(wx, wy, v) { var vw = v || pageView(); return { x: (wx - vw.x) * vw.zoom, y: (wy - vw.y) * vw.zoom }; }
  function viewportWorldRect(v) { var vw = v || pageView(); return { minX: vw.x, minY: vw.y, maxX: vw.x + Math.max(40, canvasW) / vw.zoom, maxY: vw.y + Math.max(40, canvasH) / vw.zoom }; }
  function rectIntersects(a, b) { return !!(a && b && !(a.maxX < b.minX || a.minX > b.maxX || a.maxY < b.minY || a.minY > b.maxY)); }
  function getStrokeBBox(st) {
    if (!st) return null;
    if (global.InkEngine && InkEngine.getCachedStrokeBBox) return InkEngine.getCachedStrokeBBox(st);
    var api = getRenderApi(); return (api && api.getStrokeBounds) ? api.getStrokeBounds(st) : null;
  }
  function getStrokesBounds(list, indices) {
    if (!list || !list.length) return null;
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, found = false, n = indices ? indices.length : list.length;
    for (var i = 0; i < n; i++) {
      var b = getStrokeBBox(list[indices ? indices[i] : i]); if (!b) continue;
      if (b.minX < minX) minX = b.minX; if (b.minY < minY) minY = b.minY; if (b.maxX > maxX) maxX = b.maxX; if (b.maxY > maxY) maxY = b.maxY; found = true;
    }
    return found ? { minX: minX, minY: minY, maxX: maxX, maxY: maxY } : null;
  }
  function pointInPolygon(px, py, poly) {
    var api = getRenderApi(); if (api && api.pointInPolygon) return api.pointInPolygon(px, py, poly);
    if (!poly || poly.length < 3) return false;
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1]; if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / ((yj - yi) || 1e-9) + xi)) inside = !inside; }
    return inside;
  }
  function getPolygonBounds(poly) {
    var api = getRenderApi(); if (api && api.getPolygonBounds) return api.getPolygonBounds(poly);
    var mnX = Infinity, mnY = Infinity, mxX = -Infinity, mxY = -Infinity;
    for (var i = 0; i < poly.length; i++) { if (poly[i][0] < mnX) mnX = poly[i][0]; if (poly[i][0] > mxX) mxX = poly[i][0]; if (poly[i][1] < mnY) mnY = poly[i][1]; if (poly[i][1] > mxY) mxY = poly[i][1]; }
    return { minX: mnX, minY: mnY, maxX: mxX, maxY: mxY };
  }
  function strokeInLasso(st, poly, pb) {
    var api = getRenderApi(); if (api && api.strokeInLasso) return api.strokeInLasso(st, poly, pb);
    var sb = getStrokeBBox(st); if (!sb || (pb && !rectIntersects(sb, pb))) return false;
    if (st.tool === 'pen' || st.tool === 'highlighter') { var pts = st.points || [], hits = 0; for (var i = 0; i < pts.length; i++) if (pointInPolygon(pts[i][0], pts[i][1], poly)) hits++; return pts.length ? hits >= Math.max(1, Math.ceil(pts.length * 0.35)) : false; }
    return pointInPolygon((st.x1 + st.x2) * 0.5, (st.y1 + st.y2) * 0.5, poly);
  }
  function hitTestWorldStroke(st, x1, y1, x2, y2, rad) { return (global.InkEngine && InkEngine.hitTestStroke) ? InkEngine.hitTestStroke(st, x1, y1, x2, y2, rad) : !!(getRenderApi() && renderApi.strokeHitTestSegment && renderApi.strokeHitTestSegment(st, x1, y1, x2, y2, rad)); }
  function snapShapeEnd(tool, x1, y1, x2, y2, shift) { return (global.InkEngine && InkEngine.snapShapeEnd) ? InkEngine.snapShapeEnd(tool, x1, y1, x2, y2, shift) : ((getRenderApi() && renderApi.snapShapeEnd) ? renderApi.snapShapeEnd(tool, x1, y1, x2, y2, shift) : { x: round1(x2), y: round1(y2) }); }
  function drawWorldStroke(ctx, st, forceLight) { if (global.InkEngine && InkEngine.drawStroke) InkEngine.drawStroke(ctx, st, { forceLight: !!forceLight }); else if (getRenderApi() && renderApi.drawStroke) renderApi.drawStroke(ctx, st, !!forceLight); }
  function hasVisibleStrokeInViewport(p) {
    var pg = p || currentPage(); if (!pg.strokes || !pg.strokes.length) return true;
    var vr = viewportWorldRect(pageView(pg));
    for (var i = 0; i < pg.strokes.length; i++) if (rectIntersects(getStrokeBBox(pg.strokes[i]), vr)) return true;
    return false;
  }

  function resetSelectionState() {
    sel.indices = []; sel.lasso = null; sel.mode = null; sel.startW = null;
    sel.origBounds = null; sel.origStrokes = null; sel.changed = false; sel.exclude = null;
  }
  function normalizeSel(arr, maxLen) {
    var m = Object.create(null), out = [];
    for (var i = 0; i < arr.length; i++) {
      var n = Number(arr[i]);
      if (isFinite(n) && n >= 0 && n < maxLen && !m[n]) { m[n] = 1; out.push(n); }
    }
    return out.sort(function (a, b) { return a - b; });
  }
  function transformStroke(orig, dx, dy, ax, ay, scale) {
    var st = cloneStrokes([orig])[0], s = (scale == null || !isFinite(scale)) ? 1 : scale;
    var ox = dx || 0, oy = dy || 0, sc = Math.abs(s - 1) > 1e-6;
    if (st.tool === 'pen' || st.tool === 'highlighter') {
      var pts = st.points || [];
      for (var i = 0; i < pts.length; i++) {
        pts[i][0] = sc ? round1(ax + (pts[i][0] - ax) * s + ox) : round1(pts[i][0] + ox);
        pts[i][1] = sc ? round1(ay + (pts[i][1] - ay) * s + oy) : round1(pts[i][1] + oy);
      }
    } else {
      st.x1 = sc ? round1(ax + (st.x1 - ax) * s + ox) : round1(st.x1 + ox);
      st.y1 = sc ? round1(ay + (st.y1 - ay) * s + oy) : round1(st.y1 + oy);
      st.x2 = sc ? round1(ax + (st.x2 - ax) * s + ox) : round1(st.x2 + ox);
      st.y2 = sc ? round1(ay + (st.y2 - ay) * s + oy) : round1(st.y2 + oy);
    }
    if (sc) st.width = Math.max(0.6, Math.min(28, round1((orig.width || 3) * s)));
    return st;
  }
  function getSelectionScreenBox() {
    if (!sel.indices.length) return null;
    var pg = currentPage();
    sel.indices = normalizeSel(sel.indices, pg.strokes.length);
    if (!sel.indices.length) return null;
    var wb = getStrokesBounds(pg.strokes, sel.indices);
    if (!wb) return null;
    var v = pageView(pg), tl = worldToScreen(wb.minX, wb.minY, v), br = worldToScreen(wb.maxX, wb.maxY, v);
    var x1 = tl.x - 8, y1 = tl.y - 8, x2 = br.x + 8, y2 = br.y + 8;
    return { world: wb, left: x1, top: y1, right: x2, bottom: y2, width: Math.max(16, x2 - x1), height: Math.max(16, y2 - y1), handles: { nw: { x: x1, y: y1 }, ne: { x: x2, y: y1 }, se: { x: x2, y: y2 }, sw: { x: x1, y: y2 } } };
  }
  function hitSelectionHandle(sx, sy, box) {
    if (!box || !box.handles) return null;
    var ks = ['nw', 'ne', 'se', 'sw'];
    for (var i = 0; i < ks.length; i++) if (Math.hypot(sx - box.handles[ks[i]].x, sy - box.handles[ks[i]].y) <= 12) return ks[i];
    return null;
  }
  function clearSelection(shouldRedraw) {
    var had = sel.indices.length > 0 || !!sel.lasso || !!sel.mode;
    resetSelectionState();
    if (had) {
      updateSelectionActionsPos(); updateChromeState();
      if (shouldRedraw !== false && openState) redrawLiveSelection();
    }
    return had;
  }
  function deleteSelection() {
    var pg = currentPage();
    sel.indices = normalizeSel(sel.indices, pg.strokes.length);
    if (!sel.indices.length) return false;
    pushUndo();
    var rm = Object.create(null);
    for (var i = 0; i < sel.indices.length; i++) rm[sel.indices[i]] = 1;
    pg.strokes = pg.strokes.filter(function (_, idx) { return !rm[idx]; });
    resetSelectionState(); redrawStatic(); scheduleSave(); updateChromeState();
    return true;
  }
  function beginSelTransform(mode, box) {
    sel.mode = mode;
    sel.origBounds = Object.assign({}, box.world);
    sel.origStrokes = (currentPage().strokes || []).slice();
    sel.exclude = Object.create(null);
    for (var i = 0; i < sel.indices.length; i++) sel.exclude[sel.indices[i]] = 1;
    redrawStatic(sel.exclude); redrawLiveSelection(); updateSelectionActionsPos();
  }
  function applySelectionMove(dx, dy) {
    if (!sel.origStrokes || !sel.indices.length) return;
    var list = currentPage().strokes;
    for (var i = 0; i < sel.indices.length; i++) {
      var idx = sel.indices[i];
      if (sel.origStrokes[idx]) list[idx] = transformStroke(sel.origStrokes[idx], dx, dy, 0, 0, 1);
    }
    sel.changed = Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05;
  }
  function applySelectionScale(corner, curW) {
    if (!sel.origStrokes || !sel.origBounds || !sel.indices.length) return;
    var b = sel.origBounds, cx = (b.minX + b.maxX) * 0.5, cy = (b.minY + b.maxY) * 0.5;
    var hw = Math.max(8, (b.maxX - b.minX) * 0.5), hh = Math.max(8, (b.maxY - b.minY) * 0.5);
    var minX = cx - hw, maxX = cx + hw, minY = cy - hh, maxY = cy + hh;
    var ax = (corner === 'nw' || corner === 'sw') ? maxX : minX;
    var ay = (corner === 'nw' || corner === 'ne') ? maxY : minY;
    var kx = ax === maxX ? minX : maxX, ky = ay === maxY ? minY : maxY;
    var vx = kx - ax, vy = ky - ay, denom = vx * vx + vy * vy;
    if (denom < 1) return;
    var scale = Math.max(0.15, Math.min(8, ((curW.x - ax) * vx + (curW.y - ay) * vy) / denom));
    var list = currentPage().strokes;
    for (var i = 0; i < sel.indices.length; i++) {
      var idx = sel.indices[i];
      if (sel.origStrokes[idx]) list[idx] = transformStroke(sel.origStrokes[idx], 0, 0, ax, ay, scale);
    }
    sel.changed = Math.abs(scale - 1) > 0.005;
  }

  /* ---------------- CSS 纸纹 + GPU 零重绘平移缩放 + 双层增量画布 ---------------- */
  function getStageRect() {
    if (ui.stage && ui.stage.getBoundingClientRect) return ui.stage.getBoundingClientRect();
    if (ui.canvas && ui.canvas.getBoundingClientRect) return ui.canvas.getBoundingClientRect();
    return { left: 0, top: 0, right: canvasW, bottom: canvasH, width: canvasW, height: canvasH };
  }
  function updatePaperLayer() {
    if (!ui.paperLayer) return;
    var v = pageView(), z = v.zoom, pid = prefs.paper || 'dots';
    ui.paperLayer.setAttribute('data-paper', pid);
    if (pid === 'dots' || pid === 'grid') {
      var step = 24; while (step * z < 12) step *= 2;
      var px = round1(step * z), off = pid === 'dots' ? 16 : 0;
      ui.paperLayer.style.backgroundSize = px + 'px ' + px + 'px';
      ui.paperLayer.style.backgroundPosition = round1((off - v.x) * z) + 'px ' + round1((off - v.y) * z) + 'px';
    } else if (pid === 'lined') {
      var stepL = 32; while (stepL * z < 14) stepL *= 2;
      ui.paperLayer.style.backgroundSize = '100% ' + round1(stepL * z) + 'px';
      ui.paperLayer.style.backgroundPosition = '0px ' + round1((34 - v.y) * z) + 'px';
    } else {
      ui.paperLayer.style.backgroundSize = ''; ui.paperLayer.style.backgroundPosition = '';
    }
  }
  function createFallbackDualRenderer(sCv, lCv) {
    var w = canvasW, hV = canvasH, r0 = canvasDpr, cur = null;
    var sC = sCv && sCv.getContext ? sCv.getContext('2d') : null, lC = lCv && lCv.getContext ? lCv.getContext('2d') : null;
    function sz(cv, c, nw, nh, r) { if (!cv) return; cv.width = Math.max(1, Math.round(nw * r)); cv.height = Math.max(1, Math.round(nh * r)); if (c && c.setTransform) c.setTransform(r, 0, 0, r, 0, 0); }
    function rl() { if (lC) { lC.clearRect(0, 0, w, hV); if (cur) drawWorldStroke(lC, cur, false); } }
    return {
      resize: function (nw, nh, r) { w = nw; hV = nh; r0 = r; sz(sCv, sC, w, hV, r0); sz(lCv, lC, w, hV, r0); },
      clearLive: function () { if (lC) lC.clearRect(0, 0, w, hV); }, beginStroke: function (st) { cur = st || null; rl(); },
      appendPoints: function (pts) { if (cur && pts) { cur.points = (cur.points || []).concat(pts); rl(); } },
      updateShapeEnd: function (x2, y2) { if (cur) { cur.x2 = x2; cur.y2 = y2; rl(); } },
      commitStroke: function (o) { var st = cur; cur = null; if (st && sC && !(o && o.skipStatic)) drawWorldStroke(sC, st, false); if (lC) lC.clearRect(0, 0, w, hV); return st ? { stroke: st } : null; },
      cancelStroke: function () { cur = null; if (lC) lC.clearRect(0, 0, w, hV); },
      redrawStatic: function (list, bg) { if (!sC) return; sC.clearRect(0, 0, w, hV); if (bg) bg(sC, w, hV); if (list) for (var i = 0; i < list.length; i++) drawWorldStroke(sC, list[i], false); },
      destroy: function () { cur = null; }
    };
  }
  function resizeCanvasToStage() {
    if (!ui.canvas || !ui.stage) return false;
    var r = getStageRect();
    var w = r && r.width ? Math.round(r.width) : (prefs.dock === 'right' ? prefs.width : 800);
    var hVal = r && r.height ? Math.round(r.height) : (prefs.dock === 'bottom' ? Math.max(140, prefs.height - 96) : 520);
    if (w < 40 || hVal < 40) return false;
    var dpr = Math.min(2, Number(global.devicePixelRatio) || 1);
    if (canvasW === w && canvasH === hVal && canvasDpr === dpr && ui.canvas.width === Math.round(w * dpr) && ui.canvas.height === Math.round(hVal * dpr)) return false;
    canvasW = w; canvasH = hVal; canvasDpr = dpr;
    if (dualRenderer) dualRenderer.resize(w, hVal, dpr);
    return true;
  }
  function redrawLiveSelection() {
    if (!ui.liveCanvas || !ui.liveCanvas.getContext) return;
    var ctx = ui.liveCanvas.getContext('2d');
    if (!ctx) return;
    ctx.save(); ctx.setTransform(canvasDpr, 0, 0, canvasDpr, 0, 0); ctx.clearRect(0, 0, canvasW, canvasH);
    if (!sel.indices.length && !sel.lasso) { ctx.restore(); return; }
    var v = pageView(), dark = isDarkTheme(), accent = dark ? '#6bd3b8' : '#1c7866';
    if (sel.exclude && sel.indices.length) {
      var list = currentPage().strokes || [];
      ctx.save(); ctx.setTransform(canvasDpr * v.zoom, 0, 0, canvasDpr * v.zoom, -v.x * canvasDpr * v.zoom, -v.y * canvasDpr * v.zoom);
      for (var si = 0; si < sel.indices.length; si++) if (list[sel.indices[si]]) drawWorldStroke(ctx, list[sel.indices[si]], false);
      ctx.restore();
    }
    if (sel.lasso && sel.lasso.length >= 2) {
      ctx.save(); ctx.beginPath();
      var p0 = worldToScreen(sel.lasso[0][0], sel.lasso[0][1], v); ctx.moveTo(p0.x, p0.y);
      for (var i = 1; i < sel.lasso.length; i++) { var pi = worldToScreen(sel.lasso[i][0], sel.lasso[i][1], v); ctx.lineTo(pi.x, pi.y); }
      ctx.closePath(); ctx.fillStyle = dark ? 'rgba(107,211,184,0.11)' : 'rgba(28,120,102,0.08)'; ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 1.5; if (ctx.setLineDash) ctx.setLineDash([5, 4]); ctx.stroke(); ctx.restore();
    }
    var box = getSelectionScreenBox();
    if (box) {
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(107,211,184,0.06)' : 'rgba(28,120,102,0.045)';
      ctx.fillRect(box.left, box.top, box.width, box.height);
      ctx.strokeStyle = accent; ctx.lineWidth = 1.5; if (ctx.setLineDash) ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.rect(box.left, box.top, box.width, box.height); ctx.stroke();
      if (ctx.setLineDash) ctx.setLineDash([]);
      var hFill = dark ? '#242725' : (isLampPaperMode() ? '#ddd5c3' : '#fffefa'), cs = ['nw', 'ne', 'se', 'sw'];
      for (var c = 0; c < cs.length; c++) {
        var hp = box.handles[cs[c]];
        ctx.beginPath(); ctx.arc(hp.x, hp.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = hFill; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = accent; ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }
  function redrawStatic(excludeMap) {
    if (!ui.canvas || !dualRenderer) return;
    resizeCanvasToStage();
    var pg = currentPage(), v = pageView(pg);
    rasterView = { x: v.x, y: v.y, zoom: v.zoom };
    if (ui.viewport) ui.viewport.style.transform = '';
    updatePaperLayer();
    dualRenderer.redrawStatic([], function (sctx) {
      sctx.save();
      sctx.setTransform(canvasDpr * v.zoom, 0, 0, canvasDpr * v.zoom, -v.x * canvasDpr * v.zoom, -v.y * canvasDpr * v.zoom);
      var vr = viewportWorldRect(v), list = pg.strokes || [];
      for (var i = 0; i < list.length; i++) {
        if (excludeMap && excludeMap[i]) continue;
        var b = getStrokeBBox(list[i]);
        if (b && !rectIntersects(b, vr)) continue;
        drawWorldStroke(sctx, list[i], false);
      }
      sctx.restore();
    });
    if (!activeWorldStroke) redrawLiveSelection();
    if (ui.emptyHint) ui.emptyHint.hidden = true;
    updateViewChrome();
  }
  function commitSingleStrokeToStatic(worldStroke) {
    var sctx = ui.canvas && ui.canvas.getContext ? ui.canvas.getContext('2d') : null;
    if (!sctx || !worldStroke) return;
    var v = pageView();
    sctx.save();
    sctx.setTransform(canvasDpr * v.zoom, 0, 0, canvasDpr * v.zoom, -v.x * canvasDpr * v.zoom, -v.y * canvasDpr * v.zoom);
    drawWorldStroke(sctx, worldStroke, false);
    sctx.restore();
  }
  function applyViewGpuTransform() {
    var v = pageView();
    updatePaperLayer();
    if (ui.viewport) {
      var s = v.zoom / (rasterView.zoom || 1), dx = round1((rasterView.x - v.x) * v.zoom), dy = round1((rasterView.y - v.y) * v.zoom);
      ui.viewport.style.transform = (Math.abs(s - 1) < 1e-4 && Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1)
        ? '' : ('translate3d(' + dx + 'px,' + dy + 'px,0) scale(' + round4(s) + ')');
    }
    updateViewChrome();
  }
  function cancelViewSettleTimer() { if (viewSettleTimer) { global.clearTimeout(viewSettleTimer); viewSettleTimer = null; } }
  function settleViewTransformNow() { cancelViewSettleTimer(); redrawStatic(sel.exclude); }
  function scheduleViewSettle() {
    cancelViewSettleTimer();
    viewSettleTimer = global.setTimeout(function () { viewSettleTimer = null; if (openState && isNodeAlive(ui.canvas)) settleViewTransformNow(); }, VIEW_SETTLE_MS);
  }
  function hasPendingGpuTransform() {
    var v = pageView();
    return Math.abs(v.zoom - rasterView.zoom) > 1e-4 || Math.abs(v.x - rasterView.x) > 0.1 || Math.abs(v.y - rasterView.y) > 0.1;
  }

  /* ---------------- 相机控制、撤销与分页 ---------------- */
  function setCanvasView(nx, ny, nz, persist, useGpuDefer) {
    var pg = currentPage(), v = pageView(pg);
    v.x = round1(isFinite(nx) ? nx : 0); v.y = round1(isFinite(ny) ? ny : 0);
    v.zoom = round4(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(nz) || 1)));
    if (useGpuDefer) { applyViewGpuTransform(); scheduleViewSettle(); } else settleViewTransformNow();
    if (persist !== false && pg.strokes.length > 0) scheduleSave();
    return Object.assign({}, v);
  }
  function zoomAtScreenPoint(nextZoom, sx, sy, persist, useGpuDefer) {
    var v = pageView(), clamped = round4(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(nextZoom) || 1)));
    if (Math.abs(clamped - v.zoom) < 1e-5) return Object.assign({}, v);
    var ax = sx == null ? canvasW * 0.5 : sx, ay = sy == null ? canvasH * 0.5 : sy;
    return setCanvasView(v.x + ax / v.zoom - ax / clamped, v.y + ay / v.zoom - ay / clamped, clamped, persist, useGpuDefer);
  }
  function zoomIn() { return zoomAtScreenPoint(pageView().zoom * ZOOM_STEP, canvasW * 0.5, canvasH * 0.5, true, false); }
  function zoomOut() { return zoomAtScreenPoint(pageView().zoom / ZOOM_STEP, canvasW * 0.5, canvasH * 0.5, true, false); }
  function fitContent() {
    var pg = currentPage(); resizeCanvasToStage();
    if (!pg.strokes.length) return setCanvasView(0, 0, 1, false, false);
    var b = getStrokesBounds(pg.strokes);
    if (!b) return setCanvasView(0, 0, 1, false, false);
    var z = Math.max(MIN_ZOOM, Math.min(1, Math.min(Math.max(80, canvasW - 72) / Math.max(24, b.maxX - b.minX), Math.max(80, canvasH - 72) / Math.max(24, b.maxY - b.minY))));
    return setCanvasView((b.minX + b.maxX) * 0.5 - (canvasW * 0.5) / z, (b.minY + b.maxY) * 0.5 - (canvasH * 0.5) / z, z, true, false);
  }
  function resetZoom() {
    var pg = currentPage(), v = pageView(pg);
    if (!pg.strokes.length) return setCanvasView(0, 0, 1, false, false);
    if (!hasVisibleStrokeInViewport(pg)) {
      var b = getStrokesBounds(pg.strokes);
      if (b) return setCanvasView((b.minX + b.maxX) * 0.5 - canvasW * 0.5, (b.minY + b.maxY) * 0.5 - canvasH * 0.5, 1, true, false);
    }
    return Math.abs(v.zoom - 1) > 0.01 ? zoomAtScreenPoint(1, canvasW * 0.5, canvasH * 0.5, true, false) : fitContent();
  }
  function panByScreen(dx, dy, persist, useGpuDefer) { var v = pageView(); return setCanvasView(v.x + dx / v.zoom, v.y + dy / v.zoom, v.zoom, persist, useGpuDefer); }
  function pushUndoSnapshot(snap, keepActive) {
    var st = undoStacks[pageIndex] || (undoStacks[pageIndex] = []);
    st.push(snap || (currentPage().strokes || []).slice());
    if (st.length > MAX_HISTORY) st.shift();
    redoStacks[pageIndex] = []; if (!keepActive) markWbActiveSurface();
  }
  function pushUndo() { pushUndoSnapshot(); }
  function canUndo() { return !!(undoStacks[pageIndex] && undoStacks[pageIndex].length); }
  function canRedo() { return !!(redoStacks[pageIndex] && redoStacks[pageIndex].length); }
  function undo() {
    finishBoardInput();
    if (!canUndo()) return false;
    (redoStacks[pageIndex] || (redoStacks[pageIndex] = [])).push((currentPage().strokes || []).slice());
    currentPage().strokes = undoStacks[pageIndex].pop();
    resetSelectionState(); settleViewTransformNow(); scheduleSave(); updateChromeState();
    return true;
  }
  function redo() {
    finishBoardInput();
    if (!canRedo()) return false;
    (undoStacks[pageIndex] || (undoStacks[pageIndex] = [])).push((currentPage().strokes || []).slice());
    currentPage().strokes = redoStacks[pageIndex].pop();
    resetSelectionState(); settleViewTransformNow(); scheduleSave(); updateChromeState();
    return true;
  }
  function clearPage() {
    finishBoardInput();
    var pg = currentPage(); if (!pg.strokes.length) return false;
    pushUndo(); pg.strokes = []; resetSelectionState(); settleViewTransformNow(); scheduleSave(); updateChromeState();
    if (global.UI && UI.toast) UI.toast('已清空当前页（按 Ctrl+Z 可撤销）');
    return true;
  }
  function addPage() {
    if (pages.length >= MAX_PAGES) { if (global.UI && UI.toast) UI.toast('每课最多保留 ' + MAX_PAGES + ' 页草稿'); return false; }
    finishBoardInput();
    pages.push({ strokes: [], view: defaultView() }); undoStacks.push([]); redoStacks.push([]);
    pageIndex = pages.length - 1; clearSelection(false); settleViewTransformNow(); scheduleSave(); updateChromeState();
    return true;
  }
  function goPage(nextIdx) {
    if (nextIdx < 0 || nextIdx >= pages.length || nextIdx === pageIndex) return false;
    finishBoardInput();
    pageIndex = nextIdx; clearSelection(false); settleViewTransformNow(); scheduleSave(); updateChromeState();
    return true;
  }
  function deleteCurrentPage() {
    finishBoardInput();
    if (pages.length <= 1) return clearPage();
    pages.splice(pageIndex, 1); undoStacks.splice(pageIndex, 1); redoStacks.splice(pageIndex, 1);
    pageIndex = Math.max(0, Math.min(pages.length - 1, pageIndex));
    clearSelection(false); settleViewTransformNow(); scheduleSave(); updateChromeState();
    return true;
  }
  function nextOrAddPage() {
    if (!openState) return false;
    if (pageIndex < pages.length - 1) { goPage(pageIndex + 1); showHint('第 ' + (pageIndex + 1) + '/' + pages.length + ' 页', 800); return true; }
    if (pages.length < MAX_PAGES) { addPage(); showHint('新页 ' + (pageIndex + 1) + '/' + pages.length, 800); return true; }
    showHint('已达 ' + MAX_PAGES + ' 页上限', 1000); return false;
  }

  /* ---------------- 橡皮光圈与跨画布连续擦除握手 ---------------- */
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
      InkSession.showEraserRing(cx, cy, pressed, rad, owner !== undefined ? owner : (ui.canvas || 'whiteboard'));
      return;
    }
    if (!ring.el) return;
    var rx = Math.round(cx), ry = Math.round(cy), p = !!pressed;
    if (!ring.visible || ring.el.hidden) { ring.visible = true; ring.el.hidden = false; }
    if (ring.pressed !== p) { ring.pressed = p; ring.el.classList.toggle('is-active', p); }
    if (ring.x !== rx || ring.y !== ry) { ring.x = rx; ring.y = ry; ring.el.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)'; }
  }
  function hideEraserRing(owner) {
    if (global.InkSession && typeof InkSession.hideEraserRing === 'function') {
      InkSession.hideEraserRing(owner);
      return;
    }
    if (!ring.el) return;
    if (ring.visible || !ring.el.hidden) { ring.visible = false; ring.el.hidden = true; }
    if (ring.pressed) { ring.pressed = false; ring.el.classList.remove('is-active'); }
  }
  function redrawErased() {
    var box = er.dirty; er.dirty = null;
    if (!dualRenderer || !dualRenderer.redrawRegion || !box || hasPendingGpuTransform() ||
        !dualRenderer.redrawRegion(currentPage().strokes, box, null, pageView())) {
      redrawStatic(); return;
    }
    if (sel.indices.length) { resetSelectionState(); redrawLiveSelection(); }
  }
  function eraseWbViewportSegment(x1, y1, x2, y2, radius, rect, deferPaint) {
    var r = rect || getStageRect(), pad = resolvedEraserRadius(radius);
    if (!r || r.width <= 0 || r.height <= 0) return false;
    var seg = (global.InkEngine && typeof InkEngine.clipSegmentToRect === 'function')
      ? InkEngine.clipSegmentToRect(x1, y1, x2, y2, r)
      : ((Math.max(x1, x2) < r.left || Math.min(x1, x2) > r.right || Math.max(y1, y2) < r.top || Math.min(y1, y2) > r.bottom) ? null : { x1: x1, y1: y1, x2: x2, y2: y2 });
    if (!seg) return false;
    var list = currentPage().strokes;
    if (!list || !list.length) return false;
    var v = pageView(), vr = viewportWorldRect(v);
    var w1 = screenToWorld(seg.x1 - r.left, seg.y1 - r.top, v), w2 = screenToWorld(seg.x2 - r.left, seg.y2 - r.top, v);
    var wRad = pad / Math.max(MIN_ZOOM, v.zoom), next = null;
    for (var i = 0; i < list.length; i++) {
      var sb = getStrokeBBox(list[i]);
      var visible = !sb || rectIntersects(sb, vr);
      if (visible && hitTestWorldStroke(list[i], w1.x, w1.y, w2.x, w2.y, wRad)) {
        if (!next) next = list.slice(0, i);
        if (global.InkEngine && InkEngine.mergeDirtyRects) er.dirty = InkEngine.mergeDirtyRects(er.dirty, sb);
      } else if (next) next.push(list[i]);
    }
    if (!next) return false;
    currentPage().strokes = next;
    if (!deferPaint) redrawErased();
    return true;
  }
  function beginCrossErase() {
    if (!openState || !ui.canvas || !(currentPage().strokes && currentPage().strokes.length)) return false;
    if (hasPendingGpuTransform()) settleViewTransformNow();
    er.peer = { snap: null, changed: false, rect: getStageRect(), viewportSeq: currentViewportSeq() };
    return true;
  }
  function eraseAtViewportPoint(x, y, prevX, prevY, radius) {
    if (!openState || !ui.canvas) return false;
    if (!er.peer && !beginCrossErase()) return false;
    var vSeq = currentViewportSeq();
    if (er.peer.viewportSeq !== vSeq) { er.peer.viewportSeq = vSeq; er.peer.rect = getStageRect(); }
    var px = isFinite(Number(prevX)) ? Number(prevX) : Number(x), py = isFinite(Number(prevY)) ? Number(prevY) : Number(y);
    var preSnap = er.peer.snap ? null : (currentPage().strokes || []).slice();
    if (eraseWbViewportSegment(px, py, Number(x), Number(y), resolvedEraserRadius(radius), er.peer.rect)) {
      if (!er.peer.snap) er.peer.snap = preSnap;
      er.peer.changed = true; markWbActiveSurface(); return true;
    }
    return false;
  }
  function endCrossErase() {
    if (!er.peer) return false;
    var ch = er.peer.changed, snap = er.peer.snap; er.peer = null;
    if (ch && snap) { pushUndoSnapshot(snap); scheduleSave(); updateChromeState(); }
    return ch;
  }

  /* ---------------- 指针编排（InkEngine.createPointerController） ---------------- */
  function hasRealPenPressure(e) { return !!(e && e.pointerType === 'pen' && typeof e.pressure === 'number' && e.pressure > 0 && e.pressure !== 0.5); }
  function blurActiveElement() {
    var d = doc(), ae = d && d.activeElement;
    if (ae && ae !== d.body && ae !== d.documentElement && typeof ae.blur === 'function') { try { ae.blur(); } catch (err) {} }
  }
  function resolveWbPointerMode(e, hw) {
    if (!openState || !ui.canvas || !isNodeAlive(ui.canvas)) return null;
    var tool = getWbTool(e.pointerType);
    var isTempE = !!(hw.isTailEraser || hw.isTempBarrel);
    var isMidPan = (e.button === 1), isToolPan = (!isTempE && (hw.resume || e.button == null || e.button === 0) && (tool === 'pan' || wbSpacePanActive));
    if (!hw.resume && !isTempE && !isMidPan && e.button != null && e.button !== 0) return null;
    blurActiveElement();
    if (global.InkSession && typeof InkSession.setActiveSurface === 'function') InkSession.setActiveSurface('whiteboard', 'whiteboard', ui.panel);
    cachedStageRect = getStageRect(); lastPointerScreen = null; shiftKeyHeld = !!e.shiftKey;
    if (isMidPan || isToolPan) return { mode: 'pan', tool: 'pan', isTempBarrel: false, isTailEraser: false };
    if (hasPendingGpuTransform()) settleViewTransformNow();
    var br = getBrush();
    if (isTempE || tool === 'eraser') return { mode: 'erase', tool: 'eraser', eraserRadius: br.eraserRadius || 14, isTempBarrel: !!hw.isTempBarrel, isTailEraser: !!hw.isTailEraser };
    if (tool === 'lasso') return { mode: 'lasso', tool: 'lasso', extra: { shiftKey: !!e.shiftKey } };
    return { mode: 'draw', tool: tool, color: br.color, size: br.sizeWidth, highlighterSize: br.highlighterSize, extra: { hasPressure: hasRealPenPressure(e) } };
  }
  function onWbPointerStart(pt, session) {
    var rect = cachedStageRect || getStageRect(), cx = rect.left + pt.x, cy = rect.top + pt.y;
    if (session.mode === 'pan') {
      var v0 = pageView(); pan.startClient = { x: cx, y: cy }; pan.startView = { x: v0.x, y: v0.y }; pan.moved = false;
      if (ui.canvas && ui.canvas.classList) ui.canvas.classList.add('is-panning');
      return;
    }
    if (session.mode === 'erase') {
      er.snap = (currentPage().strokes || []).slice(); er.changed = false; er.prev = { x: cx, y: cy }; er.peerActive = false; er.crossHit = false;
      er.crossToken = (global.InkSession && typeof InkSession.beginCrossErase === 'function')
        ? InkSession.beginCrossErase('whiteboard', { force: !!(session.isTailEraser || session.isTempBarrel), sourceZone: 'whiteboard', pointerType: session.pointerType })
        : null;
      if (eraseWbViewportSegment(cx, cy, cx, cy, session.eraserRadius, rect)) { er.changed = true; lastEditedSurface = 'whiteboard'; }
      showEraserRing(cx, cy, true, session.eraserRadius);
      return;
    }
    if (session.mode === 'lasso') {
      var wpt = screenToWorld(pt.x, pt.y), box = getSelectionScreenBox();
      sel.shift = !!(session.extra && session.extra.shiftKey); sel.startW = wpt; sel.changed = false;
      if (box) {
        var handle = hitSelectionHandle(pt.x, pt.y, box);
        if (handle) { beginSelTransform('scale-' + handle, box); return; }
        if (!sel.shift && pt.x >= box.left && pt.x <= box.right && pt.y >= box.top && pt.y <= box.bottom) { beginSelTransform('move', box); return; }
      }
      sel.mode = 'lasso'; sel.lasso = [[wpt.x, wpt.y]];
      if (!sel.shift && sel.indices.length) sel.indices = [];
      updateSelectionActionsPos(); redrawLiveSelection();
      return;
    }
    if (sel.indices.length) clearSelection(true);
    var v = pageView(), wS = screenToWorld(pt.x, pt.y, v), baseW = session.size || 3;
    activeHasPressure = !!(session.tool === 'pen' && ((session.extra && session.extra.hasPressure) || session.pointerType === 'pen'));
    if (session.tool === 'pen' || session.tool === 'highlighter') {
      activeWorldStroke = { tool: session.tool, color: session.color, width: baseW, points: [activeHasPressure ? [wS.x, wS.y, round3(pt.p)] : [wS.x, wS.y]] };
      if (dualRenderer) dualRenderer.beginStroke({ tool: session.tool, color: session.color, width: baseW * v.zoom, highlighterSize: (session.highlighterSize || baseW * 5.2) * v.zoom, points: [activeHasPressure ? { x: pt.x, y: pt.y, p: pt.p } : { x: pt.x, y: pt.y }] });
    } else {
      activeWorldStroke = { tool: session.tool, color: session.color, width: baseW, x1: wS.x, y1: wS.y, x2: wS.x, y2: wS.y };
      if (dualRenderer) dualRenderer.beginStroke({ tool: session.tool, color: session.color, width: baseW * v.zoom, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
    }
  }
  function onWbPointerFlush(points, session) {
    if (!points || !points.length) return;
    var rect = cachedStageRect || getStageRect(), last = points[points.length - 1];
    if (session.mode === 'pan' && pan.startClient && pan.startView) {
      var vP = pageView(), dcx = (rect.left + last.x) - pan.startClient.x, dcy = (rect.top + last.y) - pan.startClient.y;
      if (Math.hypot(dcx, dcy) > 1) pan.moved = true;
      vP.x = round1(pan.startView.x - dcx / vP.zoom); vP.y = round1(pan.startView.y - dcy / vP.zoom);
      applyViewGpuTransform();
      return;
    }
    if (session.mode === 'erase') {
      var rad = session.eraserRadius || 14, anyHit = false;
      for (var ei = 0; ei < points.length; ei++) {
        var cx = rect.left + points[ei].x, cy = rect.top + points[ei].y;
        var px = er.prev ? er.prev.x : cx, py = er.prev ? er.prev.y : cy;
        if (eraseWbViewportSegment(px, py, cx, cy, rad, rect, true)) { anyHit = true; er.changed = true; markWbActiveSurface(); }
        var out = cx < rect.left || cx > rect.right || cy < rect.top || cy > rect.bottom || px < rect.left || px > rect.right || py < rect.top || py > rect.bottom;
        if (out) {
          if (er.crossToken && global.InkSession && InkSession.stepCrossErase) {
            if (InkSession.stepCrossErase(er.crossToken, cx, cy, px, py, rad)) {
              er.crossHit = true;
              if (getLastActiveSurface() === 'page') lastEditedSurface = 'page';
            }
          } else if (canCrossEraseAnnot()) {
            if (!er.peerActive) { callPA(['beginCrossErase'], [], false); er.peerActive = true; }
            if (callPA(['eraseAtViewportPoint'], [cx, cy, px, py, rad], false)) {
              er.crossHit = true; lastEditedSurface = 'page';
              if (global.InkSession && InkSession.setActiveSurface) InkSession.setActiveSurface('page-annot', 'page-prose', null);
            }
          }
        }
        er.prev = { x: cx, y: cy };
      }
      if (anyHit) redrawErased();
      showEraserRing(rect.left + last.x, rect.top + last.y, true, rad);
      return;
    }
    if (session.mode === 'lasso' && sel.mode) {
      var vL = pageView();
      if (sel.mode === 'lasso' && sel.lasso) {
        var step = 3 / Math.max(MIN_ZOOM, vL.zoom);
        for (var li = 0; li < points.length; li++) {
          var wp = screenToWorld(points[li].x, points[li].y, vL), lpt = sel.lasso[sel.lasso.length - 1];
          if (!lpt || Math.hypot(wp.x - lpt[0], wp.y - lpt[1]) >= step) sel.lasso.push([wp.x, wp.y]);
        }
      } else if (sel.mode === 'move' && sel.startW) {
        var cm = screenToWorld(last.x, last.y, vL); applySelectionMove(cm.x - sel.startW.x, cm.y - sel.startW.y);
      } else if (sel.mode.indexOf('scale-') === 0) {
        applySelectionScale(sel.mode.slice(6), screenToWorld(last.x, last.y, vL));
      }
      redrawLiveSelection();
      return;
    }
    if (!activeWorldStroke) return;
    var vD = pageView();
    if (session.tool === 'pen' || session.tool === 'highlighter') {
      var batch = [];
      for (var i = 0; i < points.length; i++) {
        var sp = points[i], wP = screenToWorld(sp.x, sp.y, vD);
        activeWorldStroke.points.push(activeHasPressure ? [wP.x, wP.y, round3(sp.p)] : [wP.x, wP.y]);
        batch.push(activeHasPressure ? { x: sp.x, y: sp.y, p: sp.p } : { x: sp.x, y: sp.y });
      }
      if (dualRenderer && batch.length) dualRenderer.appendPoints(batch);
    } else {
      var wE = screenToWorld(last.x, last.y, vD), sn = snapShapeEnd(session.tool, activeWorldStroke.x1, activeWorldStroke.y1, wE.x, wE.y, shiftKeyHeld);
      activeWorldStroke.x2 = sn.x; activeWorldStroke.y2 = sn.y;
      var sE = worldToScreen(sn.x, sn.y, vD);
      if (dualRenderer) dualRenderer.updateShapeEnd(sE.x, sE.y);
    }
  }
  function onWbPointerEnd(session, reason) {
    cachedStageRect = null; lastPointerScreen = null;
    if (session.mode === 'pan') {
      pan.startClient = null; pan.startView = null;
      if (ui.canvas && ui.canvas.classList) ui.canvas.classList.remove('is-panning');
      if (pan.moved && currentPage().strokes.length > 0) scheduleSave();
      pan.moved = false; scheduleViewSettle();
      return;
    }
    if (session.mode === 'erase') {
      var actSurf = (global.InkSession && InkSession.getActiveSurface) ? InkSession.getActiveSurface() : null;
      var keepOther = !!(er.crossHit && ((actSurf && actSurf.surfaceId && actSurf.surfaceId !== 'whiteboard') || getLastActiveSurface() === 'page'));
      var lastPt = er.prev, cTok = er.crossToken;
      er.crossToken = null; er.crossHit = false;
      if (er.changed && er.snap) { pushUndoSnapshot(er.snap, keepOther); scheduleSave(); }
      if (cTok && global.InkSession && InkSession.endCrossErase) { InkSession.endCrossErase(cTok); }
      else if (er.peerActive) { callPA(['endCrossErase'], [], false); er.peerActive = false; }
      er.snap = null; er.changed = false; er.prev = null;
      if ((reason && reason !== 'up') || session.isTempBarrel || session.isTailEraser || getWbTool() !== 'eraser') hideEraserRing();
      else if (lastPt) {
        if (global.InkSession && typeof InkSession.syncEraserHover === 'function') InkSession.syncEraserHover(lastPt.x, lastPt.y, session.eraserRadius, ui.canvas || 'whiteboard');
        else showEraserRing(lastPt.x, lastPt.y, false, session.eraserRadius);
      }
      updateChromeState(); return;
    }
    if (session.mode === 'lasso') {
      var mode = sel.mode, startW = sel.startW, origS = sel.origStrokes, ch = sel.changed, sh = sel.shift, poly = sel.lasso;
      sel.mode = null; sel.startW = null; sel.origBounds = null; sel.origStrokes = null; sel.changed = false; sel.lasso = null; sel.exclude = null;
      if (mode === 'lasso') {
        var pg = currentPage(), list = pg.strokes || [], v = pageView(pg), maxD = 0;
        if (poly && poly.length > 1 && startW) for (var pi = 0; pi < poly.length; pi++) { var ds = Math.hypot(poly[pi][0] - startW.x, poly[pi][1] - startW.y) * v.zoom; if (ds > maxD) maxD = ds; }
        if (maxD < 6 && startW) {
          var hitIdx = -1, cRad = 12 / Math.max(MIN_ZOOM, v.zoom);
          for (var hi = list.length - 1; hi >= 0; hi--) if (hitTestWorldStroke(list[hi], startW.x, startW.y, startW.x, startW.y, cRad)) { hitIdx = hi; break; }
          if (hitIdx >= 0) {
            if (sh) { var pos = sel.indices.indexOf(hitIdx); if (pos >= 0) sel.indices.splice(pos, 1); else sel.indices.push(hitIdx); sel.indices = normalizeSel(sel.indices, list.length); }
            else sel.indices = [hitIdx];
          } else if (!sh) sel.indices = [];
        } else if (poly && poly.length >= 3) {
          var pb = getPolygonBounds(poly), matched = [];
          for (var si = 0; si < list.length; si++) if (strokeInLasso(list[si], poly, pb)) matched.push(si);
          sel.indices = normalizeSel(sh ? sel.indices.concat(matched) : matched, list.length);
        }
        redrawLiveSelection(); updateChromeState(); return;
      }
      if (ch && origS) { pushUndoSnapshot(origS); scheduleSave(); }
      redrawStatic(); updateChromeState(); return;
    }
    var stroke = activeWorldStroke; activeWorldStroke = null;
    if (!stroke) return;
    if (reason === 'cancel' || reason === 'destroy') { if (dualRenderer) dualRenderer.cancelStroke(); return; }
    var vEnd = pageView();
    if (stroke.tool !== 'pen' && stroke.tool !== 'highlighter' && Math.hypot(stroke.x2 - stroke.x1, stroke.y2 - stroke.y1) * vEnd.zoom < 3) {
      if (dualRenderer) dualRenderer.cancelStroke(); return;
    }
    pushUndo(); currentPage().strokes.push(stroke);
    if (dualRenderer) { dualRenderer.commitStroke({ skipStatic: true }); commitSingleStrokeToStatic(stroke); }
    if (global.TabletMode && TabletMode.markSurface) TabletMode.markSurface('scratchpad');
    scheduleSave(); updateChromeState();
  }
  function createFallbackPointerCtrl(el) {
    var active = null;
    function toPt(e) {
      var r = cachedStageRect || getStageRect(), ok = e && e.clientX != null && e.clientY != null;
      var sx = ok ? round1(e.clientX - r.left) : (lastPointerScreen ? lastPointerScreen.x : 0), sy = ok ? round1(e.clientY - r.top) : (lastPointerScreen ? lastPointerScreen.y : 0);
      if (ok) lastPointerScreen = { x: sx, y: sy };
      return { x: sx, y: sy, p: hasRealPenPressure(e) ? Number(e.pressure) : 0.5, clientX: r.left + sx, clientY: r.top + sy };
    }
    function end(reason) { if (!active) return; var s = active; active = null; onWbPointerEnd(s, reason || 'up'); }
    el.addEventListener('pointerdown', function (e) {
      if (!e || e.isPrimary === false) return;
      var isT = !!(e.pointerType === 'pen' && (e.button === 5 || ((Number(e.buttons) & 32) !== 0))), isB = !isT && !!(e.button === 2 || ((Number(e.buttons) & 2) !== 0));
      var res = resolveWbPointerMode(e, { isTailEraser: isT, isTempBarrel: isB }); if (!res) return;
      if (e.preventDefault) e.preventDefault();
      active = Object.assign({ pointerId: e.pointerId != null ? e.pointerId : 'mouse', pointerType: e.pointerType || 'mouse' }, res);
      onWbPointerStart(toPt(e), active);
    });
    el.addEventListener('pointermove', function (e) {
      if (!active || !e || (e.pointerId != null && active.pointerId !== 'mouse' && e.pointerId !== active.pointerId)) return;
      if (typeof e.buttons === 'number' && e.buttons === 0) { end('hover-release'); return; }
      shiftKeyHeld = !!e.shiftKey;
      var list = e.getCoalescedEvents ? e.getCoalescedEvents() : null, evs = (list && list.length) ? list : [e], pts = [];
      for (var i = 0; i < evs.length; i++) pts.push(toPt(evs[i]));
      onWbPointerFlush(pts, active);
    });
    el.addEventListener('pointerup', function (e) { if (active && (!e || e.pointerId == null || active.pointerId === 'mouse' || e.pointerId === active.pointerId)) end('up'); });
    el.addEventListener('pointercancel', function () { end('cancel'); });
    return { isActive: function () { return !!active; }, forceEnd: end, destroy: function () { end('destroy'); } };
  }
  function onCanvasWheel(e) {
    if (!openState || !ui.canvas || !isNodeAlive(ui.canvas) || !e) return;
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    var mult = e.deltaMode === 1 ? 32 : (e.deltaMode === 2 ? Math.max(120, canvasH * 0.85) : 1);
    var dx = (Number(e.deltaX) || 0) * mult, dy = (Number(e.deltaY) || 0) * mult;
    if (e.ctrlKey || e.metaKey) {
      var r = getStageRect();
      zoomAtScreenPoint(pageView().zoom * Math.exp(-Math.max(-240, Math.min(240, dy)) * 0.0022), round1((e.clientX || 0) - r.left), round1((e.clientY || 0) - r.top), true, true);
      return;
    }
    if (e.shiftKey && Math.abs(dx) < 0.01) { dx = dy; dy = 0; }
    panByScreen(dx, dy, true, true);
  }
  function updateLassoHoverCursor(sx, sy) {
    if (!ui.canvas) return;
    if (getWbTool() !== 'lasso' || wbSpacePanActive) { ui.canvas.style.cursor = ''; return; }
    var box = getSelectionScreenBox();
    if (box) {
      var hd = hitSelectionHandle(sx, sy, box);
      if (hd === 'nw' || hd === 'se') { ui.canvas.style.cursor = 'nwse-resize'; return; }
      if (hd === 'ne' || hd === 'sw') { ui.canvas.style.cursor = 'nesw-resize'; return; }
      if (sx >= box.left && sx <= box.right && sy >= box.top && sy <= box.bottom) { ui.canvas.style.cursor = 'move'; return; }
    }
    ui.canvas.style.cursor = '';
  }

  /* ---------------- 导出宣纸 PNG 并联动「问 AI」 ---------------- */
  function exportWorldRegionDataUrl(worldRect, strokesToDraw) {
    var d = doc();
    if (!d || typeof d.createElement !== 'function' || !strokesToDraw || !strokesToDraw.length || !worldRect) return '';
    var w = Math.max(120, worldRect.width), hVal = Math.max(90, worldRect.height);
    var cv = d.createElement('canvas'), scale = Math.min(2, Math.max(1, Math.min(1600 / w, 1600 / hVal)));
    cv.width = Math.max(320, Math.round(w * scale)); cv.height = Math.max(240, Math.round(hVal * scale));
    try {
      var ctx = cv.getContext ? cv.getContext('2d') : null;
      if (!ctx) return '';
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      var api = getRenderApi();
      if (api && typeof api.drawPaperPattern === 'function') api.drawPaperPattern(ctx, w, hVal, prefs.paper, true, { x: worldRect.x, y: worldRect.y, zoom: 1 });
      else { ctx.fillStyle = '#fbf8f1'; ctx.fillRect(0, 0, w, hVal); }
      ctx.setTransform(scale, 0, 0, scale, -worldRect.x * scale, -worldRect.y * scale);
      for (var i = 0; i < strokesToDraw.length; i++) drawWorldStroke(ctx, strokesToDraw[i], true);
      return typeof cv.toDataURL === 'function' ? cv.toDataURL('image/png') : '';
    } catch (e) { return ''; } finally { cv.width = 0; cv.height = 0; }
  }
  function exportCurrentPageDataUrl() {
    var pg = currentPage();
    if (!pg.strokes || !pg.strokes.length) return '';
    sel.indices = normalizeSel(sel.indices, pg.strokes.length);
    if (sel.indices.length > 0) {
      var chosen = sel.indices.map(function (i) { return pg.strokes[i]; }), sb = getStrokesBounds(chosen);
      if (!sb) return '';
      var bw = Math.max(20, sb.maxX - sb.minX), bh = Math.max(20, sb.maxY - sb.minY);
      var pad = Math.max(20, Math.min(48, Math.round(Math.max(bw, bh) * 0.08)));
      return exportWorldRegionDataUrl({ x: sb.minX - pad, y: sb.minY - pad, width: bw + pad * 2, height: bh + pad * 2 }, chosen);
    }
    if (!hasVisibleStrokeInViewport(pg)) return '';
    var v = pageView(pg);
    return exportWorldRegionDataUrl({ x: v.x, y: v.y, width: Math.max(40, canvasW) / v.zoom, height: Math.max(40, canvasH) / v.zoom }, pg.strokes);
  }
  function canSendToAi() { return !!(global.StudyAssist && typeof StudyAssist.identity === 'function' && StudyAssist.identity() && typeof StudyAssist.openWithImageDataUrl === 'function'); }
  function sendToAi() {
    var pg = currentPage(), toast = global.UI && typeof UI.toast === 'function' ? UI.toast : function () {};
    if (!pg.strokes || !pg.strokes.length) { toast('草稿纸还是空的，先写下推导步骤吧'); return false; }
    if (!canSendToAi()) { toast('当前页面暂不支持「问 AI」附图诊断'); return false; }
    sel.indices = normalizeSel(sel.indices, pg.strokes.length);
    var hasSel = sel.indices.length > 0;
    if (!hasSel && !hasVisibleStrokeInViewport(pg)) { toast('当前视野内没有笔迹，请先点「回到笔迹」或缩放到要发送的内容'); return false; }
    var dataUrl = exportCurrentPageDataUrl();
    if (!dataUrl) { toast('草稿图片生成失败，请重试'); return false; }
    close();
    StudyAssist.openWithImageDataUrl(
      dataUrl,
      '草稿纸-第' + (pageIndex + 1) + '页' + (hasSel ? '-选区.png' : '.png'),
      hasSel ? '这是我在草稿纸上圈选的推导步骤，请帮我看看哪一步有误，或下一步该怎么推进？' : '这是我在草稿纸上的推导过程，请帮我看看哪一步有误，或下一步该怎么推进？'
    );
    return true;
  }

  /* ---------------- 布局让位、拖拽调尺寸、轻提示与 UI 挂载 ---------------- */
  function viewportWidth() { var d = doc(); return (d && d.documentElement && d.documentElement.clientWidth) || global.innerWidth || 1280; }
  function viewportHeight() { var d = doc(); return (d && d.documentElement && d.documentElement.clientHeight) || global.innerHeight || 800; }
  function sidebarRightEdge() {
    var d = doc();
    if (!d || !d.querySelector || (d.body && d.body.classList && d.body.classList.contains('focus-mode-active'))) return 0;
    var sb = d.querySelector('.sidebar'), edge = (sb && sb.getBoundingClientRect) ? Math.round(sb.getBoundingClientRect().right) : 0;
    return edge > 0 && edge < viewportWidth() ? edge : 0;
  }
  function applySizeVars(wVal, hVal) {
    var d = doc(), rs = d && d.documentElement && d.documentElement.style;
    if (!rs) return;
    if (wVal != null) {
      var cw = Math.round(Math.max(dragging ? 0 : MIN_WIDTH, Math.min(Math.round(viewportWidth() * 0.88), Number(wVal) || DEFAULT_WIDTH)));
      try { rs.setProperty('--scratchpad-width', cw + 'px'); } catch (e) {}
      if (ui.panel && prefs.dock === 'right') ui.panel.style.width = cw + 'px';
      prefs._liveWidth = cw;
    }
    if (hVal != null) {
      var ch = Math.round(Math.max(dragging ? 0 : MIN_HEIGHT, Math.min(Math.round(viewportHeight() * 0.76), Number(hVal) || DEFAULT_HEIGHT)));
      try { rs.setProperty('--scratchpad-height', ch + 'px'); } catch (e) {}
      if (ui.panel && prefs.dock === 'bottom') ui.panel.style.height = ch + 'px';
      prefs._liveHeight = ch;
    }
    try { rs.setProperty('--scratchpad-bottom-left', sidebarRightEdge() + 'px'); } catch (e) {}
  }
  function syncLayout() {
    var d = doc(), b = d && d.body && d.body.classList;
    if (!b) return;
    var isR = prefs.dock === 'right';
    if (ui.panel) {
      ui.panel.classList.toggle('is-dock-right', isR); ui.panel.classList.toggle('is-dock-bottom', !isR);
      if (isR) ui.panel.style.height = ''; else ui.panel.style.width = '';
    }
    b.toggle('scratchpad-open', openState);
    b.toggle('scratchpad-dock-right', openState && isR);
    b.toggle('scratchpad-dock-bottom', openState && !isR);
    b.toggle('scratchpad-shift', !!(openState && isR && !dragging && (viewportWidth() - (prefs._liveWidth || prefs.width || DEFAULT_WIDTH) >= SHIFT_MIN_REMAIN)));
    if (ui.resizer) {
      ui.resizer.setAttribute('aria-orientation', isR ? 'vertical' : 'horizontal');
      ui.resizer.title = isR ? '左右拖动调整宽度，双击恢复默认宽度' : '上下拖动调整高度，双击恢复默认高度';
    }
    syncEntryButtons();
    callPA(['syncLayout', 'syncAnnotLayout'], [], false);
  }
  function onResizePointerDown(e) {
    if (!openState || !ui.panel || !isNodeAlive(ui.panel) || (e.button != null && e.button !== 0)) return;
    if (e.preventDefault) e.preventDefault();
    if (cancelResizeDrag) cancelResizeDrag();
    dragging = true;
    var isR = prefs.dock === 'right', d = doc(), raw = isR ? (prefs.width || DEFAULT_WIDTH) : (prefs.height || DEFAULT_HEIGHT), active = true;
    if (d && d.body && d.body.classList) d.body.classList.add('scratchpad-resizing');
    function onMove(ev) {
      if (!active || !isNodeAlive(ui.panel)) { cleanup(); return; }
      var m = (d.body && d.body.classList.contains('focus-mode-active')) ? 14 : 0;
      raw = isR ? (viewportWidth() - (ev.clientX || 0) - m) : (viewportHeight() - (ev.clientY || 0) - m);
      if (isR) applySizeVars(raw, null); else applySizeVars(null, raw);
      if (ui.resizer) ui.resizer.classList.toggle('is-collapse-zone', raw < (isR ? COLLAPSE_WIDTH : COLLAPSE_HEIGHT));
      scheduleViewSettle(); callPA(['syncLayout'], [{ reason: 'wb-resize' }], false);
    }
    function cleanup() {
      if (!active) return;
      active = false; dragging = false;
      if (cancelResizeDrag === cleanup) cancelResizeDrag = null;
      d.removeEventListener('pointermove', onMove); d.removeEventListener('pointerup', onUp); d.removeEventListener('pointercancel', onUp);
      if (d && d.body && d.body.classList) d.body.classList.remove('scratchpad-resizing');
      if (ui.resizer) ui.resizer.classList.remove('is-collapse-zone');
    }
    function onUp() {
      if (!active) return;
      cleanup();
      if (raw < (isR ? COLLAPSE_WIDTH : COLLAPSE_HEIGHT)) { close(); return; }
      if (isR) { prefs.width = Math.round(Math.max(MIN_WIDTH, Math.min(Math.round(viewportWidth() * 0.88), raw))); applySizeVars(prefs.width, null); }
      else { prefs.height = Math.round(Math.max(MIN_HEIGHT, Math.min(Math.round(viewportHeight() * 0.76), raw))); applySizeVars(null, prefs.height); }
      savePrefs(); syncLayout(); settleViewTransformNow();
    }
    cancelResizeDrag = cleanup;
    d.addEventListener('pointermove', onMove); d.addEventListener('pointerup', onUp); d.addEventListener('pointercancel', onUp);
    if (ui.resizer && ui.resizer.setPointerCapture && e.pointerId != null) { try { ui.resizer.setPointerCapture(e.pointerId); } catch (err) {} }
  }
  function toggleDock() {
    prefs.dock = prefs.dock === 'right' ? 'bottom' : 'right'; savePrefs();
    applySizeVars(prefs.width, prefs.height); syncLayout(); updateHeader();
    if (typeof global.requestAnimationFrame === 'function') global.requestAnimationFrame(settleViewTransformNow);
    else settleViewTransformNow();
  }
  function showHint(text, ms) {
    var d = doc();
    if (!d || !d.body || !text) return;
    if (!hint.el) { hint.el = h('div#scratchpadHint.scratchpad-hint', { role: 'status', 'aria-live': 'polite', hidden: true }); d.body.appendChild(hint.el); }
    hint.el.textContent = String(text);
    var l = sidebarRightEdge(), r = viewportWidth();
    if (openState && prefs.dock === 'right') r = Math.max(l + 160, r - (prefs._liveWidth || prefs.width || DEFAULT_WIDTH));
    var ab = d.getElementById && d.getElementById('tabletAnnotBadge'), lb = d.getElementById && d.getElementById('tabletLookupBadge');
    hint.el.style.left = Math.round((l + r) * 0.5) + 'px';
    hint.el.style.top = (((ab && !ab.hidden) || (lb && !lb.hidden)) ? 46 : 14) + 'px';
    hint.el.hidden = false;
    if (hint.raf != null && global.cancelAnimationFrame) { global.cancelAnimationFrame(hint.raf); hint.raf = null; }
    if (typeof global.requestAnimationFrame === 'function') {
      hint.el.classList.remove('is-show');
      hint.raf = global.requestAnimationFrame(function () { hint.raf = null; if (hint.el && !hint.el.hidden) hint.el.classList.add('is-show'); });
    } else hint.el.classList.add('is-show');
    if (hint.timer) global.clearTimeout(hint.timer);
    hint.timer = global.setTimeout(function () { hint.timer = null; if (hint.el) { hint.el.classList.remove('is-show'); hint.el.hidden = true; } }, ms || 1400);
  }
  function blurBtn(btn, ev) { if (btn && ev && ev.detail > 0 && btn.blur) { try { btn.blur(); } catch (e) {} } }
  function updateSelectionActionsPos() {
    if (!ui.selActions) return;
    if (!openState || !sel.indices.length || sel.mode) { ui.selActions.hidden = true; return; }
    var box = getSelectionScreenBox();
    if (!box || box.right < 0 || box.left > canvasW || box.bottom < 0 || box.top > canvasH) { ui.selActions.hidden = true; return; }
    if (ui.selCount) ui.selCount.textContent = '已选 ' + sel.indices.length + ' 笔';
    ui.selActions.hidden = false;
    var left = Math.max(8, Math.min(Math.max(8, canvasW - 136), box.right - 128)), top = box.top - 36;
    if (top < 8) top = Math.min(Math.max(8, canvasH - 36), box.bottom + 8);
    ui.selActions.style.left = Math.round(left) + 'px'; ui.selActions.style.top = Math.round(top) + 'px';
  }
  function updateViewChrome() {
    var v = pageView(), pct = Math.round(v.zoom * 100) + '%';
    if (ui.zoomReset) { ui.zoomReset.textContent = pct; ui.zoomReset.title = '当前缩放 ' + pct + '，点击重置为 100%（Ctrl+0）'; }
    if (ui.zoomOut) ui.zoomOut.disabled = v.zoom <= MIN_ZOOM + 0.001;
    if (ui.zoomIn) ui.zoomIn.disabled = v.zoom >= MAX_ZOOM - 0.001;
    if (ui.fitContent) ui.fitContent.disabled = !currentPage().strokes.length && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && Math.abs(v.zoom - 1) < 0.01;
    updateSelectionActionsPos();
    if (ui.locateBtn) ui.locateBtn.hidden = !(openState && currentPage().strokes.length > 0 && !hasVisibleStrokeInViewport(currentPage()));
  }
  function updateHeader() {
    if (ui.sub) { var t = (currentCtx && currentCtx.title) || '通用草稿本'; if (ui.sub.textContent !== t) { ui.sub.textContent = t; ui.sub.title = t; } }
    if (ui.dockBtn) {
      var isR = prefs.dock === 'right', ic = isR ? 'dock-bottom' : 'dock-right';
      if (ui.dockBtn._spIcon !== ic) { ui.dockBtn._spIcon = ic; UI.clear(ui.dockBtn); ui.dockBtn.appendChild(svgIcon(ic)); ui.dockBtn.appendChild(h('span', { text: isR ? '放到底部' : '放到右侧' })); }
      ui.dockBtn.title = isR ? '切换到底部横屏草稿抽屉' : '切换回右侧分屏草稿纸';
    }
    var onStudy = !!(currentCtx && currentCtx.isStudyPage), aSt = getAnnotStateSnap();
    if (ui.annotStrip) { ui.annotStrip.hidden = !onStudy; ui.annotStrip.classList.toggle('is-drawing', aSt.annotMode === 'draw'); }
    if (ui.annotToggleBtn) {
      ui.annotToggleBtn.hidden = !onStudy; setPressed(ui.annotToggleBtn, aSt.annotBarOpen);
      var tIc = aSt.annotMode === 'draw' ? 'annotate' : 'cursor';
      if (ui.annotToggleBtn._spIcon !== tIc) { ui.annotToggleBtn._spIcon = tIc; UI.clear(ui.annotToggleBtn); ui.annotToggleBtn.appendChild(svgIcon(tIc)); ui.annotToggleBtn.appendChild(h('span', { text: '原题批注' })); }
    }
  }
  function updateToolbarState(force) {
    if (!ui.toolbar || (!openState && !force)) return;
    if (!toolbarBrushCache) {
      toolbarBrushCache = {
        tools: Array.prototype.slice.call(ui.toolbar.querySelectorAll('[data-sp-tool]')),
        colors: Array.prototype.slice.call(ui.toolbar.querySelectorAll('[data-sp-color]')),
        sizes: Array.prototype.slice.call(ui.toolbar.querySelectorAll('[data-sp-size]')),
        papers: Array.prototype.slice.call(ui.toolbar.querySelectorAll('[data-sp-paper]'))
      };
    }
    var br = getBrush(), act = getWbTool(), dark = isDarkTheme(), i;
    for (i = 0; i < toolbarBrushCache.tools.length; i++) setPressed(toolbarBrushCache.tools[i], toolbarBrushCache.tools[i].getAttribute('data-sp-tool') === act);
    for (i = 0; i < toolbarBrushCache.colors.length; i++) {
      var cb = toolbarBrushCache.colors[i], cid = cb.getAttribute('data-sp-color'); setPressed(cb, cid === br.color);
      if (cb._spTheme !== dark) { cb._spTheme = dark; var dot = cb._spDot || (cb._spDot = cb.querySelector('.scratchpad-color-dot')); if (dot) dot.style.background = resolveColorHex(cid, false); }
    }
    for (i = 0; i < toolbarBrushCache.sizes.length; i++) setPressed(toolbarBrushCache.sizes[i], Number(toolbarBrushCache.sizes[i].getAttribute('data-sp-size')) === br.size);
    for (i = 0; i < toolbarBrushCache.papers.length; i++) setPressed(toolbarBrushCache.papers[i], toolbarBrushCache.papers[i].getAttribute('data-sp-paper') === prefs.paper);
    if (ui.canvas && ui.canvas.classList) {
      ui.canvas.classList.toggle('is-eraser', act === 'eraser'); ui.canvas.classList.toggle('is-lasso', act === 'lasso');
      ui.canvas.classList.toggle('is-pan', act === 'pan'); ui.canvas.classList.toggle('is-pan-ready', !!wbSpacePanActive);
      if (act !== 'lasso') ui.canvas.style.cursor = '';
    }
  }
  function updateChromeState(force) {
    if (!openState && !force) return;
    var hasS = currentPage().strokes.length > 0, aSt = getAnnotStateSnap(), hasA = aSt.annotStrokeCount > 0, lastSurf = getLastActiveSurface();
    if (ui.undoBtn) ui.undoBtn.disabled = !(canUndo() || ((aSt.annotMode === 'draw' || lastSurf === 'page') && aSt.annotCanUndo));
    if (ui.redoBtn) ui.redoBtn.disabled = !(canRedo() || ((aSt.annotMode === 'draw' || lastSurf === 'page') && aSt.annotCanRedo));
    if (ui.clearBtn) ui.clearBtn.disabled = !hasS;
    if (ui.annotCount) ui.annotCount.textContent = hasA ? (aSt.annotStrokeCount + ' 笔' + (aSt.annotVisible ? '' : ' · 已隐藏')) : '';
    setPressed(ui.annotToggleBtn, aSt.annotBarOpen);
    if (ui.annotEyeBtn) {
      ui.annotEyeBtn.hidden = !(hasA || aSt.annotMode === 'draw');
      var wIc = aSt.annotVisible ? 'eye' : 'eye-off';
      if (ui.annotEyeBtn._spIcon !== wIc) { ui.annotEyeBtn._spIcon = wIc; UI.clear(ui.annotEyeBtn); ui.annotEyeBtn.appendChild(svgIcon(wIc)); }
      ui.annotEyeBtn.classList.toggle('is-muted', !aSt.annotVisible);
    }
    if (ui.annotClearBtn) { ui.annotClearBtn.hidden = !hasA; ui.annotClearBtn.disabled = !hasA; }
    if (ui.pageInd) ui.pageInd.textContent = (pageIndex + 1) + ' / ' + pages.length;
    if (ui.prevPage) ui.prevPage.disabled = pageIndex <= 0;
    if (ui.nextPage) ui.nextPage.disabled = pageIndex >= pages.length - 1;
    if (ui.addPage) ui.addPage.disabled = pages.length >= MAX_PAGES;
    if (ui.delPage) { ui.delPage.hidden = pages.length <= 1; ui.delPage.disabled = pages.length <= 1; }
    if (ui.sendAiBtn) { ui.sendAiBtn.hidden = !canSendToAi(); ui.sendAiBtn.disabled = !hasS; }
    if (ui.status) ui.status.textContent = statusNote || '';
    if (ui.emptyHint) ui.emptyHint.hidden = true;
    updateViewChrome();
  }
  function syncEntryButtons(force) {
    var d = doc(); if (!d) return;
    var show = !!(currentCtx && currentCtx.isStudyPage), annotOn = isAnnotating(), hasMarks = getAnnotStateSnap().annotStrokeCount > 0;
    var sig = (show ? '1' : '0') + (openState ? '1' : '0') + (annotOn ? '1' : '0') + (hasMarks ? '1' : '0');
    if (!force && sig === lastEntryBtnSig) return;
    lastEntryBtnSig = sig;
    var topB = d.getElementById && d.getElementById('scratchpadBtn');
    if (topB) {
      topB.hidden = !show; setPressed(topB, openState);
      if (!topB._scratchpadBound) { topB._scratchpadBound = true; topB.addEventListener('click', function (ev) { toggle(); blurBtn(this, ev); }); }
    }
    var topA = d.getElementById && d.getElementById('annotateBtn');
    if (topA) {
      topA.hidden = !show; topA.classList.toggle('has-marks', hasMarks); setPressed(topA, annotOn);
      if (!topA._pageAnnotBound && !topA._annotateBound) { topA._pageAnnotBound = true; topA._annotateBound = true; topA.addEventListener('click', function (ev) { toggleAnnotate(); blurBtn(this, ev); }); }
    }
    setPressed(d.getElementById && d.getElementById('focusScratchBtn'), openState);
    var fA = d.getElementById && d.getElementById('focusAnnotateBtn');
    if (fA) { fA.classList.toggle('has-marks', hasMarks); setPressed(fA, annotOn); }
  }
  function registerWhiteboardAdapter() {
    if (!global.InkSession || typeof InkSession.registerSurfaceAdapter !== 'function') return;
    InkSession.registerSurfaceAdapter('whiteboard', {
      el: ui.panel && isNodeAlive(ui.panel) ? ui.panel : null,
      capabilities: ['pen', 'highlighter', 'line', 'arrow', 'lasso'],
      undo: undo, redo: redo, canUndo: canUndo, canRedo: canRedo, clear: clearPage, nextPage: nextOrAddPage,
      hasInk: function () { return !!(currentPage().strokes && currentPage().strokes.length); },
      beginCrossErase: beginCrossErase, eraseAtViewportPoint: eraseAtViewportPoint, endCrossErase: endCrossErase,
      toggleEraser: toggleWbEraser, setTool: function (t) { setTool(t, false); return getWbTool(); }, getTool: getWbTool,
      toggleTool: function (toolId) {
        if (!toolId || toolId === 'eraser') return toggleWbEraser();
        setTool(getWbTool() === toolId ? (getBrush().lastDrawTool || 'pen') : toolId, false);
        return getWbTool();
      },
      getZone: function () { return 'whiteboard'; }
    });
  }
  function buildToolbar() {
    var mkToolBtns = function (list) {
      return list.map(function (t) {
        return h('button.scratchpad-tool-btn', { type: 'button', 'data-sp-tool': t.id, title: t.label + '（快捷键 ' + t.key + '）', 'aria-label': t.label, onclick: function (ev) { setTool(t.id, false); blurBtn(this, ev); } }, [svgIcon(t.icon)]);
      });
    };
    ui.undoBtn = h('button.scratchpad-tool-btn', { type: 'button', title: '撤销（Ctrl+Z）', 'aria-label': '撤销', onclick: function (ev) { performSmartUndo(); blurBtn(this, ev); } }, [svgIcon('undo')]);
    ui.redoBtn = h('button.scratchpad-tool-btn', { type: 'button', title: '重做（Ctrl+Y）', 'aria-label': '重做', onclick: function (ev) { performSmartRedo(); blurBtn(this, ev); } }, [svgIcon('redo')]);
    ui.clearBtn = h('button.scratchpad-tool-btn.is-danger', { type: 'button', title: '清空当前草稿纸页（Ctrl+Z 可撤销）', 'aria-label': '清空当前草稿纸页', onclick: function (ev) { clearPage(); blurBtn(this, ev); } }, [svgIcon('clear')]);
    return h('div.scratchpad-toolbar', [
      h('div.scratchpad-tool-group', { role: 'group', 'aria-label': '绘图工具' }, mkToolBtns(TOOLS)),
      h('div.scratchpad-tool-group', { role: 'group', 'aria-label': '选择与画布漫游' }, mkToolBtns(WB_EXTRA_TOOLS)),
      h('div.scratchpad-tool-group', { role: 'group', 'aria-label': '墨水颜色' }, COLORS.map(function (c) {
        var dot = h('span.scratchpad-color-dot'); dot.style.background = resolveColorHex(c.id, false);
        return h('button.scratchpad-color-btn', { type: 'button', 'data-sp-color': c.id, title: c.name, 'aria-label': '颜色：' + c.name, onclick: function (ev) { setColor(c.id, false); blurBtn(this, ev); } }, [dot]);
      })),
      h('div.scratchpad-tool-group', { role: 'group', 'aria-label': '笔触粗细' }, SIZES.map(function (s) {
        var dot = h('span.scratchpad-size-dot'); dot.style.width = s.dot + 'px'; dot.style.height = s.dot + 'px';
        return h('button.scratchpad-size-btn', { type: 'button', 'data-sp-size': String(s.id), title: '笔触：' + s.label + '（[ / ] 调节）', 'aria-label': '笔触' + s.label, onclick: function (ev) { setSize(s.id); blurBtn(this, ev); } }, [dot]);
      })),
      h('div.scratchpad-tool-group', { role: 'group', 'aria-label': '纸面底纹' }, PAPERS.map(function (p) {
        return h('button.scratchpad-paper-btn', { type: 'button', 'data-sp-paper': p.id, text: p.label, title: '纸面底纹：' + p.label, onclick: function (ev) { setPaper(p.id); blurBtn(this, ev); } });
      })),
      h('span.scratchpad-tool-spacer'),
      h('div.scratchpad-tool-group', { role: 'group', 'aria-label': '草稿纸编辑操作' }, [ui.undoBtn, ui.redoBtn, ui.clearBtn])
    ]);
  }
  function mount() {
    var d = doc();
    if (!d || !d.body || (ui.panel && ui.panel.parentNode && isNodeAlive(ui.panel))) return;
    ui.resizer = h('div.scratchpad-resizer', { role: 'separator', 'aria-orientation': prefs.dock === 'right' ? 'vertical' : 'horizontal', 'aria-label': '调整草稿纸尺寸', tabindex: '0' });
    ui.resizer.addEventListener('pointerdown', onResizePointerDown);
    ui.resizer.addEventListener('dblclick', function () {
      if (prefs.dock === 'right') { prefs.width = DEFAULT_WIDTH; applySizeVars(prefs.width, null); }
      else { prefs.height = DEFAULT_HEIGHT; applySizeVars(null, prefs.height); }
      savePrefs(); syncLayout(); settleViewTransformNow();
    });
    ui.sub = h('p.scratchpad-head-sub', { text: currentCtx.title || '通用草稿本' });
    ui.sendAiBtn = h('button.scratchpad-pill-btn.is-accent', { type: 'button', hidden: true, onclick: sendToAi }, [svgIcon('send-ai'), h('span', { text: '发给 AI' })]);
    ui.dockBtn = h('button.scratchpad-pill-btn', { type: 'button', onclick: function (ev) { toggleDock(); blurBtn(this, ev); } });
    var head = h('header.scratchpad-head', [
      h('div.scratchpad-head-title', [h('div.scratchpad-head-row', [h('h2', { text: '草稿纸' }), h('kbd.scratchpad-kbd', { text: 'Alt+S' })]), ui.sub]),
      h('div.scratchpad-head-actions', [ui.sendAiBtn, ui.dockBtn, h('button.scratchpad-pill-btn', { type: 'button', text: '收起', title: '收起草稿纸（Alt+S / ESC）', onclick: close })])
    ]);
    ui.annotToggleBtn = h('button.scratchpad-pill-btn.is-annot-toggle', { type: 'button', onclick: function (ev) { toggleAnnotate(); blurBtn(this, ev); } }, [svgIcon('cursor'), h('span', { text: '原题批注' })]);
    ui.annotCount = h('span.scratchpad-annot-strip-info', { text: '' });
    ui.annotEyeBtn = h('button.scratchpad-tool-btn', { type: 'button', hidden: true, title: '显隐原题批注', 'aria-label': '显隐原题批注', onclick: function (ev) { toggleAnnotVisible(); blurBtn(this, ev); } }, [svgIcon('eye')]);
    ui.annotClearBtn = h('button.scratchpad-pill-btn.is-danger-subtle', { type: 'button', hidden: true, title: '仅清空原题批注（Ctrl+Z 可撤销）', onclick: function (ev) { clearAnnotPage(); blurBtn(this, ev); } }, [svgIcon('clear'), h('span', { text: '清原题' })]);
    ui.annotStrip = h('div.scratchpad-annot-strip', { hidden: true, 'aria-label': '原题批注联动控制' }, [ui.annotToggleBtn, ui.annotCount, h('div.scratchpad-annot-strip-actions', [ui.annotEyeBtn, ui.annotClearBtn])]);
    ui.toolbar = buildToolbar(); toolbarBrushCache = null;

    ui.paperLayer = h('div.scratchpad-paper-layer', { 'data-paper': prefs.paper || 'dots', 'aria-hidden': 'true' });
    ui.canvas = h('canvas#scratchpadCanvas.scratchpad-canvas', { 'data-ink-canvas': '1', 'aria-label': '手绘草稿纸画布' });
    ui.liveCanvas = h('canvas#scratchpadLiveCanvas.scratchpad-live-canvas', { 'aria-hidden': 'true' });
    ui.viewport = h('div.scratchpad-viewport', [ui.canvas, ui.liveCanvas]);

    dualRenderer = (global.InkEngine && typeof InkEngine.createDualCanvasRenderer === 'function')
      ? InkEngine.createDualCanvasRenderer(ui.canvas, ui.liveCanvas, { width: canvasW, height: canvasH, dpr: canvasDpr })
      : createFallbackDualRenderer(ui.canvas, ui.liveCanvas);
    pointerCtrl = (global.InkEngine && typeof InkEngine.createPointerController === 'function')
      ? InkEngine.createPointerController(ui.canvas, {
          resolveMode: resolveWbPointerMode, getTool: getWbTool, classroom: true,
          mapPoint: function (cx, cy, ev) {
            if (ev && (ev.clientX == null || ev.clientY == null) && lastPointerScreen) return { x: lastPointerScreen.x, y: lastPointerScreen.y };
            var r = cachedStageRect || getStageRect();
            lastPointerScreen = { x: round1(cx - r.left), y: round1(cy - r.top) };
            return { x: lastPointerScreen.x, y: lastPointerScreen.y };
          },
          onStart: onWbPointerStart, onFlush: onWbPointerFlush, onTempRelease: function () {}, onEnd: onWbPointerEnd
        })
      : createFallbackPointerCtrl(ui.canvas);

    ui.canvas.addEventListener('pointermove', function (e) {
      if (!isNodeAlive(ui.canvas) || !openState) return;
      if (pointerCtrl && pointerCtrl.isActive()) { shiftKeyHeld = !!e.shiftKey; return; }
      if (getWbTool() === 'eraser' && e.clientX != null && e.clientY != null) showEraserRing(e.clientX, e.clientY, false);
      else if (getWbTool() === 'lasso' && e.clientX != null && e.clientY != null) { var r = getStageRect(); updateLassoHoverCursor(round1(e.clientX - r.left), round1(e.clientY - r.top)); }
    });
    ui.canvas.addEventListener('pointerleave', function () { if (!(pointerCtrl && pointerCtrl.isActive())) { hideEraserRing(ui.canvas || 'whiteboard'); if (ui.canvas) ui.canvas.style.cursor = ''; } });
    ui.canvas.addEventListener('wheel', onCanvasWheel, { passive: false });
    ui.canvas.addEventListener('contextmenu', function (e) { if (e && e.preventDefault) e.preventDefault(); });

    ui.emptyHint = h('div.scratchpad-empty-hint', { hidden: true });
    ui.selCount = h('span.scratchpad-sel-count', { text: '已选 0 笔' });
    ui.selActions = h('div#scratchpadSelActions.scratchpad-sel-actions', { hidden: true, role: 'toolbar', 'aria-label': '选区操作' }, [
      ui.selCount, h('button.scratchpad-sel-del-btn', { type: 'button', title: '删除选中笔迹（Delete）', 'aria-label': '删除选中笔迹', onclick: function (ev) { deleteSelection(); blurBtn(this, ev); } }, [svgIcon('clear'), h('span', { text: '删除' })])
    ]);
    ui.locateBtn = h('button#scratchpadLocateBtn.scratchpad-locate-btn', { type: 'button', hidden: true, title: '点击回到笔迹处', 'aria-label': '回到笔迹', onclick: function (ev) { fitContent(); blurBtn(this, ev); } }, [svgIcon('locate'), h('span', { text: '回到笔迹' })]);
    ui.stage = h('div.scratchpad-stage', [ui.paperLayer, ui.viewport, ui.emptyHint, ui.selActions, ui.locateBtn]);

    ui.prevPage = h('button.scratchpad-page-btn', { type: 'button', text: '‹', title: '上一页', 'aria-label': '上一页', onclick: function () { goPage(pageIndex - 1); } });
    ui.pageInd = h('span.scratchpad-page-ind', { text: '1 / 1' });
    ui.nextPage = h('button.scratchpad-page-btn', { type: 'button', text: '›', title: '下一页', 'aria-label': '下一页', onclick: function () { goPage(pageIndex + 1); } });
    ui.addPage = h('button.scratchpad-page-btn', { type: 'button', text: '+ 新页', title: '新增一页草稿纸', onclick: addPage });
    ui.delPage = h('button.scratchpad-page-btn', { type: 'button', text: '删页', title: '删除当前页', hidden: true, onclick: deleteCurrentPage });
    ui.zoomOut = h('button.scratchpad-view-btn', { type: 'button', text: '−', title: '缩小（Ctrl+−）', 'aria-label': '缩小画布', onclick: function (ev) { zoomOut(); blurBtn(this, ev); } });
    ui.zoomReset = h('button.scratchpad-view-pct', { type: 'button', text: '100%', title: '重置缩放（Ctrl+0）', 'aria-label': '重置缩放比例', onclick: function (ev) { resetZoom(); blurBtn(this, ev); } });
    ui.zoomIn = h('button.scratchpad-view-btn', { type: 'button', text: '+', title: '放大（Ctrl++）', 'aria-label': '放大画布', onclick: function (ev) { zoomIn(); blurBtn(this, ev); } });
    ui.fitContent = h('button.scratchpad-view-btn.is-icon', { type: 'button', title: '总览全图', 'aria-label': '总览全图', onclick: function (ev) { fitContent(); blurBtn(this, ev); } }, [svgIcon('fit')]);
    ui.status = h('span.scratchpad-status', { text: '' });
    var foot = h('footer.scratchpad-foot', [
      h('div.scratchpad-pages', [ui.prevPage, ui.pageInd, ui.nextPage, ui.addPage, ui.delPage]),
      h('div.scratchpad-view-controls', { role: 'group', 'aria-label': '画布视图缩放与定位' }, [ui.zoomOut, ui.zoomReset, ui.zoomIn, ui.fitContent]),
      ui.status
    ]);

    ui.panel = h('aside#scratchpadPanel.scratchpad-panel', { hidden: true, 'aria-label': '上课手绘草稿纸' }, [ui.resizer, head, ui.annotStrip, ui.toolbar, ui.stage, foot]);
    ring.el = (d.getElementById && d.getElementById('scratchpadEraserRing')) || null;
    if (!ring.el) { ring.el = h('div#scratchpadEraserRing.scratchpad-eraser-ring', { hidden: true, 'aria-hidden': 'true' }); d.body.appendChild(ring.el); }
    d.body.appendChild(ui.panel);
    registerWhiteboardAdapter();

    if (typeof global.MutationObserver === 'function' && d.documentElement && !themeObserver) {
      themeObserver = new global.MutationObserver(function () {
        if (!isNodeAlive(ui.panel)) { themeObserver.disconnect(); themeObserver = null; return; }
        if (openState) { updateToolbarState(true); settleViewTransformNow(); }
      });
      themeObserver.observe(d.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-dark-paper'] });
    }
    if (typeof global.ResizeObserver === 'function' && ui.stage && !stageResizeObserver) {
      stageResizeObserver = new global.ResizeObserver(function () {
        if (!isNodeAlive(ui.stage)) { stageResizeObserver.disconnect(); stageResizeObserver = null; return; }
        if (openState) settleViewTransformNow();
      });
      stageResizeObserver.observe(ui.stage);
    }
    ui.panel.addEventListener('transitionend', function (ev) {
      if (ev && ev.target !== ui.panel) return;
      if (openState && isNodeAlive(ui.panel)) settleViewTransformNow();
      callPA(['syncLayout'], [{ reason: 'wb-transition' }], false);
    });
  }

  /* ---------------- 笔具、开关与 PageAnnotator 兼容转发 ---------------- */
  function setTool(toolId, fromAnnotBar) {
    if (!findTool(toolId)) return;
    var prev = getWbTool();
    if (global.InkSession && InkSession.selectCanvasTool && !fromAnnotBar && !isWbOnlyTool(toolId)) {
      InkSession.selectCanvasTool(toolId, { source: 'scratchpad' });
    } else {
      if (!fromAnnotBar && global.InkSession && InkSession.usesClassroomPen && InkSession.usesClassroomPen()) {
        InkSession.setNavMode(toolId === 'pan' ? 'scroll' : 'annot-pen', { source: 'scratchpad' });
      }
      writeBrushPatch({ tool: toolId }, { source: fromAnnotBar ? 'annot-bar' : 'scratchpad' });
    }
    if (toolId !== 'eraser') hideEraserRing();
    if (prev === 'lasso' && toolId !== 'lasso' && sel.indices.length) clearSelection(true);
    if (fromAnnotBar && !isWbOnlyTool(toolId) && getAnnotMode() === 'passthrough') callPA(['setAnnotMode'], ['draw'], false);
    updateToolbarState(); notifyTabletBadge();
  }
  function setColor(colorId, fromAnnotBar) {
    if (!findIn(COLORS, colorId)) return;
    var br = getBrush(), cur = getWbTool(), patch = { color: colorId };
    if (cur === 'eraser' || isWbOnlyTool(cur)) { if (sel.indices.length) clearSelection(true); patch.tool = br.lastDrawTool || 'pen'; hideEraserRing(); }
    writeBrushPatch(patch, { source: fromAnnotBar ? 'annot-bar' : 'scratchpad' });
    if (fromAnnotBar && getAnnotMode() === 'passthrough') callPA(['setAnnotMode'], ['draw'], false);
    updateToolbarState(); notifyTabletBadge();
  }
  function setSize(idx) { if (idx !== 0 && idx !== 1 && idx !== 2) return; writeBrushPatch({ size: idx }, { source: 'scratchpad' }); updateToolbarState(); notifyTabletBadge(); }
  function setPaper(paperId) { if (!findIn(PAPERS, paperId)) return; prefs.paper = paperId; savePrefs(); updatePaperLayer(); updateToolbarState(); }
  function toggleWbEraser() { var br = getBrush(), next = (getWbTool() === 'eraser') ? (br.lastDrawTool || 'pen') : 'eraser'; setTool(next, false); return next; }
  function restoreDrawTool(keepMode) {
    var br = getBrush(); if (br.tool !== 'eraser') { notifyTabletBadge(); return br.tool; }
    var target = (br.lastDrawTool && findTool(br.lastDrawTool) && br.lastDrawTool !== 'eraser') ? br.lastDrawTool : 'pen';
    writeBrushPatch({ tool: target }, { source: 'restore-draw-tool', keepMode: !!keepMode });
    hideEraserRing(); updateToolbarState(); notifyTabletBadge(); return target;
  }
  function cycleQuickTool() {
    var annotOn = isAnnotating(), order = (openState && !annotOn) ? ['pen', 'highlighter', 'line', 'arrow', 'lasso'] : ['pen', 'highlighter', 'line', 'arrow'];
    var next = (global.InkSession && InkSession.cycleTool) ? InkSession.cycleTool(order, { source: 'cycle-quick' }) : order[(order.indexOf(getWbTool()) + 1) % order.length];
    if (!(global.InkSession && InkSession.cycleTool)) setTool(next, annotOn);
    updateToolbarState();
    if (annotOn && global.TabletMode && TabletMode.syncAnnotBadge) { TabletMode.syncAnnotBadge(); return next; }
    var tObj = findTool(next); showHint(tObj ? tObj.label.split('（')[0] : next, 800); return next;
  }
  /* 推开或收起草稿纸会改变讲义宽度，先在原坐标系收笔。 */
  function finishBeforeDrawerChange() {
    if (global.InkEngine && InkEngine.finishActiveInput) InkEngine.finishActiveInput();
    else finishBoardInput();
    if (callPA(['isQuickAnnotActive'], [], false)) callPA(['endQuickAnnotStroke'], [], false);
  }
  var navModeBeforeOpen = 'scroll';
  var navChangedOnlyByScratchpad = false;

  function open() {
    if (!openState) {
      finishBeforeDrawerChange();
      navModeBeforeOpen = (global.InkSession && InkSession.getNavMode) ? InkSession.getNavMode() : 'scroll';
      navChangedOnlyByScratchpad = false;
    }
    mount(); if (global.StudyAssist && StudyAssist.isOpen && StudyAssist.isOpen()) StudyAssist.close();
    syncContext(false); if (!openState) boardOpenedSeq = ++layerSeq;
    openState = true;
    if (global.InkSession && InkSession.setDrawer) InkSession.setDrawer('scratchpad', { source: 'scratchpad' });
    applySizeVars(prefs.width, prefs.height); if (ui.panel) ui.panel.hidden = false;
    syncLayout(); updateHeader(); updateToolbarState(true); updateChromeState(true);
    if (global.requestAnimationFrame) global.requestAnimationFrame(function () { if (openState) settleViewTransformNow(); }); else settleViewTransformNow();
    return true;
  }
  function close() {
    if (!openState) return false;
    var shouldRestoreScroll = navChangedOnlyByScratchpad;
    navChangedOnlyByScratchpad = false;
    navModeBeforeOpen = 'scroll';
    if (cancelResizeDrag) cancelResizeDrag(); cancelViewSettleTimer();
    finishBeforeDrawerChange();
    releaseWbSpacePan(); clearSelection(false); hideEraserRing();
    if (saveTimer || dirty) commitSave();
    openState = false; boardOpenedSeq = 0; dragging = false; if (ui.panel) ui.panel.hidden = true;
    var d = doc(); if (d && d.body && d.body.classList) d.body.classList.remove('scratchpad-open', 'scratchpad-shift', 'scratchpad-dock-right', 'scratchpad-dock-bottom', 'scratchpad-resizing');
    if (global.InkSession && InkSession.getDrawer && InkSession.getDrawer() === 'scratchpad') InkSession.setDrawer('none', { source: 'scratchpad' });
    if (shouldRestoreScroll && global.InkSession && InkSession.setNavMode && (!InkSession.isAnnotBarOpen || !InkSession.isAnnotBarOpen()) && InkSession.isAnnotating && InkSession.isAnnotating()) {
      InkSession.setNavMode('scroll', { source: 'scratchpad-close' });
    }
    callPA(['syncLayout', 'syncAnnotLayout'], [{ reason: 'wb-close' }], false); /* R3：仅通知布局，绝不锁屏 */
    updateHeader(); updateChromeState(); syncEntryButtons(); return true;
  }
  function toggle() { return openState ? close() : open(); }
  function isOpen() { return !!openState; }

  function syncAfterAnnot(res) { updateHeader(); updateChromeState(); syncEntryButtons(); return res; }
  function openAnnotate(mode) { mount(); syncContext(false); if (!currentCtx.isStudyPage) return false; var r = callPA(['openAnnotate', 'openAnnotBar'], [mode], false); if (r) annotOpenedSeq = ++layerSeq; return syncAfterAnnot(r); }
  function closeAnnotate() { var r = callPA(['closeAnnotate', 'closeAnnotBar'], [], false); annotOpenedSeq = 0; return syncAfterAnnot(r); }
  function pauseAnnotate() { var r = callPA(['pauseAnnotate'], [], false); annotOpenedSeq = 0; return syncAfterAnnot(r); }
  function toggleAnnotate(force) {
    mount(); syncContext(false);
    if (!currentCtx.isStudyPage) { showHint('此页不支持原题批注', 1500); return false; }
    var r = callPA(['toggleAnnotate'], [force], false);
    annotOpenedSeq = isAnnotBarOpen() ? ++layerSeq : 0;
    return syncAfterAnnot(r);
  }
  function setAnnotMode(mode) { var r = callPA(['setAnnotMode'], [mode], false); annotOpenedSeq = isAnnotBarOpen() ? (annotOpenedSeq || ++layerSeq) : 0; return syncAfterAnnot(r); }
  function toggleAnnotVisible() { return syncAfterAnnot(callPA(['toggleAnnotVisible', 'toggleVisible'], [], true)); }
  function undoAnnot() { return syncAfterAnnot(callPA(['undo', 'undoAnnot'], [], false)); }
  function redoAnnot() { return syncAfterAnnot(callPA(['redo', 'redoAnnot'], [], false)); }
  function clearAnnotPage(opts) { return syncAfterAnnot(callPA(['clearCurrentPage', 'clearAnnotPage', 'clear'], [opts], false)); }
  function toggleQuickAnnotEraser(opts) {
    if (opts && opts.preferWb && openState) { var nt = toggleWbEraser(); showHint(nt === 'eraser' ? '橡皮' : '钢笔', 800); return nt === 'eraser' ? 'eraser' : 'pen'; }
    return callPA(['toggleQuickAnnotEraser'], [opts], false);
  }
  function performSmartUndo() {
    var aSt = getAnnotStateSnap(), lastSurf = getLastActiveSurface();
    if (!openState && aSt.annotBarOpen) return undoAnnot();
    if (lastSurf === 'page' && aSt.annotCanUndo) return undoAnnot();
    if (openState) return undo() || (aSt.annotMode === 'draw' ? undoAnnot() : false);
    return undoAnnot() || undo();
  }
  function performSmartRedo() {
    var aSt = getAnnotStateSnap(), lastSurf = getLastActiveSurface();
    if (!openState && aSt.annotBarOpen) return redoAnnot();
    if (lastSurf === 'page' && aSt.annotCanRedo) return redoAnnot();
    if (openState) return redo() || (aSt.annotMode === 'draw' ? redoAnnot() : false);
    return redoAnnot() || redo();
  }
  /* 仅同步白板上下文并转发 PageAnnotator，绝不触碰平板模式路由回调（消除 R1 双重调用） */
  function onPageRendered(page) {
    mount(); lastEntryBtnSig = ''; syncContext(false, page);
    if (openState) { applySizeVars(prefs.width, prefs.height); syncLayout(); updateHeader(); updateChromeState(true); settleViewTransformNow(); }
    syncEntryButtons(true);
    callPA(['onPageRendered'], [page], false);
  }

  /* ---------------- 统一快捷键、浮层门禁与 ESC 退栈 ---------------- */
  function isEditableEl(el) {
    if (global.InkSession && InkSession.isEditableElement) return InkSession.isEditableElement(el);
    if (!el || el.nodeType !== 1) return false;
    var tag = String(el.tagName || '').toUpperCase();
    if (tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return true;
    if (tag === 'INPUT') { if (el.disabled || el.readOnly) return false; var t = (el.getAttribute && el.getAttribute('type')) || el.type || 'text'; return !NON_TEXT_INPUTS[String(t).toLowerCase()]; }
    return false;
  }
  function getTopOverlayBlocker(exList) {
    if (global.InkSession && InkSession.getTopBlocker) return InkSession.getTopBlocker(exList);
    var d = doc(), ex = Object.create(null);
    if (Array.isArray(exList)) for (var i = 0; i < exList.length; i++) ex[exList[i]] = 1;
    var mb = d && d.getElementById && d.getElementById('modalBack'), lb = d && d.getElementById && d.getElementById('lessonFigureLightbox');
    if (!ex.modal && mb && !mb.hidden) return { id: 'modal', priority: 100 };
    if (!ex.lightbox && lb && !lb.hidden) return { id: 'lightbox', priority: 95 };
    if (global.FocusMode) {
      if (!ex['focus-welcome'] && FocusMode.isWelcomeOpen && FocusMode.isWelcomeOpen()) return { id: 'focus-welcome', priority: 90 };
      if (!ex['focus-paused'] && FocusMode.isPaused && FocusMode.isPaused()) return { id: 'focus-paused', priority: 88 };
    }
    if (!ex['doubt-capture'] && global.DoubtAnnotator && DoubtAnnotator.isActive && DoubtAnnotator.isActive()) return { id: 'doubt-capture', priority: 80 };
    if (!ex['word-lookup'] && global.WordLookup && WordLookup.isOpen && WordLookup.isOpen()) return { id: 'word-lookup', priority: 70 };
    if (!ex['study-assist'] && global.StudyAssist && ((StudyAssist.isOpen && StudyAssist.isOpen()) || (StudyAssist.hasPopup && StudyAssist.hasPopup()))) return { id: 'study-assist', priority: 60 };
    return null;
  }
  function showBlockerHint(b) {
    if (!b) return;
    showHint(b.id === 'focus-paused' ? '先按 ESC 继续专注' : (b.id === 'focus-welcome' ? '请先入座开课或按 ESC 跳过开场' : '请先关闭当前弹窗'), 1500);
  }
  function isSpaceKey(e) { return !!(e && (e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar' || e.keyCode === 32)); }
  function releaseWbSpacePan() {
    if (!wbSpacePanActive) return false;
    wbSpacePanActive = false;
    if (ui.canvas && ui.canvas.classList) ui.canvas.classList.remove('is-pan-ready');
    return true;
  }
  function handleEscKey() {
    if (!openState || getTopOverlayBlocker(['scratchpad'])) return false;
    if (sel.indices.length > 0) { clearSelection(true); return true; }
    if (isAnnotBarOpen() && annotOpenedSeq > boardOpenedSeq) return false;
    close();
    return true;
  }
  function handleKeyDown(e, ctx) {
    if (!e || e.defaultPrevented) return false;
    var inEditable = ctx ? !!ctx.inEditable : isEditableEl(e.target || (doc() && doc().activeElement));
    if (e.isComposing || (inEditable && e.keyCode === 229)) return false;
    var keyLower = String(e.key || '').toLowerCase(), code = String(e.code || '');
    if (code === 'ShiftLeft' || code === 'ShiftRight' || e.key === 'Shift') shiftKeyHeld = true;

    if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && (code === 'KeyS' || keyLower === 's')) {
      if (e.repeat) return true;
      var bS = getTopOverlayBlocker(['scratchpad', 'study-assist']);
      if (bS) { showBlockerHint(bS); return true; }
      toggle(); return true;
    }
    if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && (code === 'KeyA' || keyLower === 'a')) {
      if (e.repeat) return true;
      var bA = getTopOverlayBlocker(['scratchpad', 'study-assist']);
      if (bA) { showBlockerHint(bA); return true; }
      toggleAnnotate(); return true;
    }
    var annotBar = isAnnotBarOpen();
    if ((!openState && !annotBar) || getTopOverlayBlocker(['scratchpad']) || inEditable) return false;

    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      if ((code === 'KeyZ' || keyLower === 'z') && !e.shiftKey) {
        if (global.TabletMode && TabletMode.shouldDeferUndoToTablet && TabletMode.shouldDeferUndoToTablet()) return false;
        return !!performSmartUndo();
      }
      if (code === 'KeyY' || keyLower === 'y' || ((code === 'KeyZ' || keyLower === 'z') && e.shiftKey)) {
        if (global.TabletMode && TabletMode.shouldDeferUndoToTablet && TabletMode.shouldDeferUndoToTablet()) return false;
        return !!performSmartRedo();
      }
      if (openState && (code === 'Digit0' || code === 'Numpad0' || e.key === '0')) { resetZoom(); return true; }
      if (openState && (code === 'Equal' || code === 'NumpadAdd' || e.key === '=' || e.key === '+')) { zoomIn(); return true; }
      if (openState && (code === 'Minus' || code === 'NumpadSubtract' || e.key === '-' || e.key === '_')) { zoomOut(); return true; }
      return false;
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return false;
    if (openState && sel.indices.length > 0 && (code === 'Delete' || code === 'Backspace' || e.key === 'Delete' || e.key === 'Backspace' || e.keyCode === 46 || e.keyCode === 8)) { deleteSelection(); return true; }
    if (isSpaceKey(e) && openState && !(annotBar && getAnnotMode() === 'draw')) {
      if (!wbSpacePanActive) { wbSpacePanActive = true; if (ui.canvas && ui.canvas.classList) ui.canvas.classList.add('is-pan-ready'); }
      return true;
    }
    if (annotBar && (code === 'KeyV' || keyLower === 'v')) {
      if (e.repeat) return true;
      var nm = getAnnotMode() === 'draw' ? 'passthrough' : 'draw';
      setAnnotMode(nm); showHint(nm === 'draw' ? '画笔' : '答题', 800); return true;
    }
    var nextTool = CODE_TO_TOOL[code] || KEY_TO_TOOL[keyLower] || null;
    if (!nextTool && openState) {
      if (code === 'KeyS' || code === 'Digit8' || keyLower === 's' || keyLower === '8') nextTool = 'lasso';
      else if (code === 'KeyG' || code === 'Digit9' || keyLower === 'g' || keyLower === '9') nextTool = 'pan';
    }
    if (nextTool) {
      setTool((nextTool === 'eraser' && getWbTool() === 'eraser') ? (getBrush().lastDrawTool || 'pen') : nextTool, !openState);
      return true;
    }
    if (code === 'BracketLeft' || e.key === '[') { setSize(Math.max(0, getBrush().size - 1)); return true; }
    if (code === 'BracketRight' || e.key === ']') { setSize(Math.min(2, getBrush().size + 1)); return true; }
    return false;
  }
  function handleKeyUp(e) {
    if (!e) return false;
    var code = String(e.code || '');
    if (code === 'ShiftLeft' || code === 'ShiftRight' || e.key === 'Shift') shiftKeyHeld = false;
    if (wbSpacePanActive && isSpaceKey(e)) { releaseWbSpacePan(); return true; }
    return false;
  }

  /* ---------------- 注册 InkSession / PageLifecycle 与事件绑定 ---------------- */
  if (global.InkSession) {
    if (InkSession.registerOverlay) InkSession.registerOverlay('scratchpad', 50, function () { return !!openState; });
    if (InkSession.registerEsc) InkSession.registerEsc('scratchpad', 50, handleEscKey);
    if (InkSession.registerKeyHandler) {
      InkSession.registerKeyHandler('scratchpad', 60, 'keydown', handleKeyDown);
      InkSession.registerKeyHandler('scratchpad', 60, 'keyup', handleKeyUp);
    }
    if (InkSession.on) {
      InkSession.on('brush-change', function () { if (getWbTool() !== 'eraser') hideEraserRing(ui.canvas || 'whiteboard'); updateToolbarState(); });
      InkSession.on('drawer-change', function (ev) {
        if (!ev) return;
        if (ev.drawer !== 'scratchpad' && openState) close();
        else if (ev.drawer === 'scratchpad' && !openState && (!ev.opts || ev.opts.source !== 'scratchpad')) open();
      });
      InkSession.on('annot-bar-change', function (ev) {
        if (ev && ev.open) navChangedOnlyByScratchpad = false;
        annotOpenedSeq = (ev && ev.open) ? ++layerSeq : 0; updateHeader(); updateChromeState(); syncEntryButtons();
      });
      InkSession.on('nav-change', function (ev) {
        if (openState && ev) {
          var src = ev.opts && ev.opts.source;
          if (src === 'scratchpad') {
            if (navModeBeforeOpen === 'scroll' && (ev.mode === 'annot-pen' || ev.mode === 'annot-eraser')) {
              navChangedOnlyByScratchpad = true;
            } else if (ev.mode === 'scroll') {
              navChangedOnlyByScratchpad = false;
            }
          } else {
            navChangedOnlyByScratchpad = false;
            if (ev.mode) navModeBeforeOpen = ev.mode;
          }
        }
        if (getWbTool() !== 'eraser') hideEraserRing(ui.canvas || 'whiteboard');
        updateToolbarState(); updateHeader(); updateChromeState(); syncEntryButtons();
      });
      InkSession.on('layout-sync', function () { if (openState && isNodeAlive(ui.panel)) { applySizeVars(prefs.width, prefs.height); syncLayout(); settleViewTransformNow(); } syncEntryButtons(true); });
      InkSession.on('context-change', function (ev) { syncContext(false, ev && ev.page); });
      InkSession.on('route-leave', function (ev) { if (openState) close(); syncContext(false, ev && ev.page); });
    }
    registerWhiteboardAdapter();
  } else {
    var dFb = doc();
    if (dFb && dFb.addEventListener) {
      dFb.addEventListener('keydown', function (e) {
        if (!e || e.defaultPrevented) return;
        var hit = ((e.key === 'Escape' || e.keyCode === 27) && !e.repeat) ? handleEscKey() : handleKeyDown(e, null);
        if (hit) { if (e.preventDefault) e.preventDefault(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); else if (e.stopPropagation) e.stopPropagation(); }
      }, false);
      dFb.addEventListener('keyup', function (e) { if (handleKeyUp(e)) { if (e.preventDefault) e.preventDefault(); if (e.stopPropagation) e.stopPropagation(); } }, true);
    }
  }
  var dDoc = doc();
  if (dDoc && dDoc.addEventListener) dDoc.addEventListener('visibilitychange', function () { if (dDoc.visibilityState === 'hidden') { releaseWbSpacePan(); flushSave(); } });
  if (global.addEventListener) {
    global.addEventListener('pagehide', flushSave);
    global.addEventListener('blur', function () {
      if (cancelResizeDrag) cancelResizeDrag();
      if (pointerCtrl && pointerCtrl.isActive()) pointerCtrl.forceEnd('blur');
      shiftKeyHeld = false; releaseWbSpacePan(); hideEraserRing();
    });
    global.addEventListener('resize', function () {
      if (openState && isNodeAlive(ui.panel)) { applySizeVars(prefs.width, prefs.height); syncLayout(); settleViewTransformNow(); }
    });
  }
  if (global.PageLifecycle) {
    if (typeof PageLifecycle.registerDraftFlusher === 'function') PageLifecycle.registerDraftFlusher('scratchpad', flushSave);
    if (typeof PageLifecycle.registerPageCleanup === 'function') {
      PageLifecycle.registerPageCleanup('scratchpad', '*', function (nextPage) {
        if (cancelResizeDrag) cancelResizeDrag();
        if (pointerCtrl && pointerCtrl.isActive()) pointerCtrl.forceEnd('page-cleanup');
        releaseWbSpacePan(); hideEraserRing();
        if (saveTimer || dirty) commitSave();
        if (!isStudyPageName(nextPage) && openState) close();
      });
    }
  }

  /* ---------------- 100% 向后兼容 window.Scratchpad 门面 ---------------- */
  global.Scratchpad = {
    open: open, close: close, toggle: toggle, isOpen: isOpen,
    openAnnotate: openAnnotate, closeAnnotate: closeAnnotate, openAnnotBar: openAnnotate, closeAnnotBar: closeAnnotate,
    pauseAnnotate: pauseAnnotate, toggleAnnotate: toggleAnnotate, getAnnotMode: getAnnotMode, setAnnotMode: setAnnotMode,
    toggleAnnotVisible: toggleAnnotVisible, isAnnotating: isAnnotating, isAnnotBarOpen: isAnnotBarOpen,
    setAnnotBarCollapsed: function (c) { return callPA(['setAnnotBarCollapsed', 'setBarCollapsed'], [c], false); },
    toggleAnnotBarCollapsed: function () { return callPA(['toggleAnnotBarCollapsed', 'toggleBarCollapsed'], [], false); },
    onPageRendered: onPageRendered,
    syncAnnotLayout: function (opts) { return callPA(['syncLayout', 'syncAnnotLayout'], [opts], false); },
    setTool: setTool, setColor: setColor, setSize: setSize, setPaper: setPaper, toggleDock: toggleDock,
    undo: undo, redo: redo, canUndo: canUndo, canRedo: canRedo, undoAnnot: undoAnnot, redoAnnot: redoAnnot,
    performSmartUndo: performSmartUndo, performSmartRedo: performSmartRedo, restoreDrawTool: restoreDrawTool,
    canQuickAnnotate: function () { var api = global.PageAnnotator; if (api && api.canQuickAnnotate) return !!api.canQuickAnnotate(); syncContext(false); return !!(currentCtx && currentCtx.isStudyPage); },
    setQuickAnnotMode: function (m) { return callPA(['setQuickAnnotMode'], [m], false); },
    exitQuickAnnotModes: function (k) { return callPA(['exitQuickAnnotModes'], [k], false); },
    isQuickAnnotActive: function () { return !!callPA(['isQuickAnnotActive'], [], false); },
    startQuickAnnotStroke: function (e, o) { return callPA(['startQuickAnnotStroke'], [e, o], false); },
    moveQuickAnnotStroke: function (e) { return callPA(['moveQuickAnnotStroke'], [e], false); },
    endQuickAnnotStroke: function (e) { return callPA(['endQuickAnnotStroke'], [e], false); },
    beginTempAnnotStroke: function (e, m, o) { return callPA(['beginTempStroke', 'beginTempAnnotStroke'], [e, m, o], false); },
    toggleQuickAnnotEraser: toggleQuickAnnotEraser,
    beginCrossErase: beginCrossErase, eraseAtViewportPoint: eraseAtViewportPoint, endCrossErase: endCrossErase,
    cycleQuickTool: cycleQuickTool, nextOrAddPage: nextOrAddPage, showHint: showHint,
    clearPage: clearPage, clearAnnot: clearAnnotPage, clearAnnotPage: clearAnnotPage,
    hasAnnotStrokes: function () { return !!callPA(['hasStrokes', 'hasAnnotStrokes'], [], getAnnotStateSnap().annotStrokeCount > 0); },
    addPage: addPage, goPage: goPage, deleteCurrentPage: deleteCurrentPage,
    getView: function () { return Object.assign({}, pageView()); },
    setView: setCanvasView, zoomIn: zoomIn, zoomOut: zoomOut, resetZoom: resetZoom, fitContent: fitContent,
    getSelection: function () { return sel.indices.slice(); }, clearSelection: function () { return clearSelection(true); },
    deleteSelection: deleteSelection, sendToAi: sendToAi, flushSave: flushSave,
    exportAnnotRegionDataUrl: function (rect) { return callPA(['exportAnnotRegionDataUrl', 'exportRegionDataUrl'], [rect], '') || ''; },
    context: function () { return Object.assign({}, currentCtx); },
    getState: function () {
      var v = pageView(), br = getBrush(), aSt = getAnnotStateSnap();
      return {
        open: openState, dock: prefs.dock, tool: br.tool, color: br.color, size: br.size, paper: prefs.paper,
        navMode: global.InkSession && InkSession.getNavMode ? InkSession.getNavMode() : 'scroll', canvasTool: getWbTool(),
        contextKey: currentCtx.key, contextTitle: currentCtx.title, pageIndex: pageIndex, pageCount: pages.length,
        strokeCount: currentPage().strokes.length, view: { x: v.x, y: v.y, zoom: v.zoom },
        selectionCount: sel.indices.length, wbSpacePanActive: !!wbSpacePanActive, canUndo: canUndo(), canRedo: canRedo(),
        annotBarOpen: aSt.annotBarOpen, annotBarCollapsed: aSt.annotBarCollapsed, annotMode: aSt.annotMode,
        quickAnnotEraserMode: aSt.quickAnnotEraserMode, spaceHoldActive: aSt.spaceHoldActive,
        annotVisible: aSt.annotVisible, annotStrokeCount: aSt.annotStrokeCount,
        annotCanUndo: aSt.annotCanUndo, annotCanRedo: aSt.annotCanRedo, lastEditedSurface: getLastActiveSurface()
      };
    },
    _addStrokeForTest: function (stroke) { pushUndo(); currentPage().strokes.push(stroke); if (openState) settleViewTransformNow(); scheduleSave(); updateChromeState(); },
    _addAnnotStrokeForTest: function (stroke) { var r = callPA(['_addAnnotStrokeForTest', '_addStrokeForTest'], [stroke], false); lastEditedSurface = 'page'; updateChromeState(); syncEntryButtons(); return r; },
    _exportDataUrl: exportCurrentPageDataUrl
  };
})(typeof window !== 'undefined' ? window : this);
