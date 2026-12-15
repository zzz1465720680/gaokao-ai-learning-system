/* ==========================================================================
   tablet-mode.js — 绘王 H950P 8+2 硬件键中枢、丝滑笔滑屏引擎与设置自检仪
   --------------------------------------------------------------------------
   1. 接入 window.InkSession 单一状态真源（废除私有批注双轨与滞留 lastHoverTarget）：
      - 全部模式读写 InkSession.getNavMode/setNavMode/isAnnotating/getBrush/setBrush；
      - 实时指针坐标 + elementsFromPoint 精准区分 whiteboard/hw-ime/hw-pad/dual-stem/page-prose；
      - 仅在 nav-change / annot-bar-change 同步 body.tablet-quick-annot-toggle 与微胶囊，零逐笔样式重算。
   2. 完整绘王 H950P「8 键 + 笔上下键 + 物理尾橡皮」硬件状态机（经 InkSession.registerKeyHandler('tablet-mode', 80, ...)）：
      - 非编辑区绝不拦 keyCode === 229，中文输入法 100% 灵敏；
      - 笔下键（F8 / 笔侧键右键）只切换画笔和滑动，按住与短按效果一致；
      - 笔上键（F7 / Alt+E）短按三态直切/画布橡皮/聚焦上一步，长按 580ms 严格仅清当前单一表面；
      - K1–K8（K8 经 getTopBlocker 开关草稿纸；K6/REDO 严格单表面且支持 IME 文本框）。
   3. 丝滑笔滑屏引擎：移除 350ms 停顿劫持、90ms 残留吞点、护盾同步抢捕与 window/document 双绑，
      实现通用滚动链解析、rAF 合帧、自然惯性、落笔瞬停与轻点零延迟透传。
   严格 ES5 IIFE（仅 var / function），零外部依赖。
   ========================================================================== */
(function (global) {
  'use strict';

  var h = UI.h;
  var PEN_HIGH_HOLD_MS = 580, PEN_HIGH_SHOW_DELAY_MS = 140;
  var PEN_DRAG_THRESHOLD = 5;
  var PEN_INERTIA_DECAY_60 = 0.945, PEN_INERTIA_MIN_V = 0.032, PEN_INERTIA_MAX_V = 4.2;
  var RECENT_PEN_MS = 600;

  var CAPS_PAGE_ANNOT = ['pen', 'highlighter', 'line', 'arrow'];
  var CAPS_WHITEBOARD = ['pen', 'highlighter', 'line', 'arrow', 'lasso'];
  var CAPS_HW_PAD = ['pen', 'line', 'arrow'];
  var TOOL_LABELS = { pen: '钢笔', highlighter: '荧光', line: '直线', arrow: '箭头', rect: '矩形', ellipse: '圆形', lasso: '套索', eraser: '橡皮', pan: '抓手' };
  var BADGE_LABELS = { pen: '批注', highlighter: '批注 · 荧光', line: '批注 · 直线', arrow: '批注 · 箭头', rect: '批注 · 矩形', ellipse: '批注 · 圆形', eraser: '批注 · 橡皮' };

  var H950P_KEYS = [
    { id: 'K1', group: 'top', bump: false, combo: 'Alt + D / F6', label: '框选截图问 AI', desc: '全学习页框选讲义/公式/插图/题目（自动保留页面批注），截图后直接按 K7 一键发问 AI 并同步记入疑惑' },
    { id: 'K2', group: 'top', bump: true,  combo: 'Alt + A', label: '打开 / 关闭问 AI', desc: '一键打开或关闭右侧「问 AI」伴读面板（完整原题批注条由键盘 Alt + Shift + A 呼出）' },
    { id: 'K3', group: 'top', bump: true,  combo: 'Alt + T', label: '画笔工具速切', desc: '按当前所在表面能力循环切换画笔（批注：钢笔→荧光→直线→箭头；草稿纸含套索；答题框：钢笔→直线→箭头）' },
    { id: 'K4', group: 'top', bump: false, combo: 'Alt + N', label: '聚焦读开关 / 扩页分段', desc: '讲义区开关聚焦读，答题框加长答题纸，草稿纸新建一页，手写输入板换行分段' },
    { id: 'K5', group: 'bottom', bump: false, combo: 'F9（按住）', label: '查词 / 拖选文本问 AI', desc: '按住暂停笔滑屏，拖选六科讲义文字或公式弹「问 AI / 翻译」；轻点英文词秒查释义（点选项防误选单选框，松手保留选区）' },
    { id: 'K6', group: 'bottom', bump: true,  combo: 'Ctrl + Z', label: '撤销（当前表面）', desc: '严格撤销当前命中/聚焦画布上一笔（优先 K1 弹窗补笔与 IME，含撤回长按清屏；绝不误撤其他画布）' },
    { id: 'K7', group: 'bottom', bump: true,  combo: 'Alt + Enter', label: '发送问 AI / 提交批改 / 上屏', desc: '全场景免键盘确认发送：K1 弹窗发问 → 问 AI 发送 → 追问发送 → IME 上屏 → 选择题提交判分 / 手写答题交 AI 批改' },
    { id: 'K8', group: 'bottom', bump: false, combo: 'Alt + S', label: '开关右侧草稿纸', desc: '最贴近拇指黄金位，随时呼出或收起无限草稿纸（弹窗/灯箱/框选等更高层浮层激活时自动避让）' }
  ];
  var PEN_KEYS = [
    { id: 'PEN_LOW',  combo: 'F8 / 笔侧键右键', label: '笔下侧键（画笔 / 聚焦下一步）', desc: '按一下进入画笔，再按回到滑动。按住只切换一次，松开保留模式。聚焦读时前进一段。' },
    { id: 'PEN_HIGH', combo: 'F7 或 Alt+E（二选一）', label: '笔上侧键（橡皮 / 聚焦上一步 / 长按清空）', desc: '短按进入橡皮，再按回到滑动。长按约 0.6 秒只清当前画布，K6 可恢复。聚焦读时短按后退一段。' }
  ];

  var CHOICE_Q_SEL = '[data-question-id], .physics-question, .course-question, .paper-question, .question-single';
  var INTERACTIVE_UI_SEL =
    'button, a[href], input, textarea, select, option, summary, [role="button"], [role="tab"], [role="menuitem"], ' +
    '.topbar, .sidebar, .focus-floating-bar, .lesson-outline-pill, .lesson-outline-drawer, ' +
    '.tablet-annot-badge, .tablet-lookup-badge, .question-stem-dock, .question-split-toggle, ' +
    '.study-selection-menu, .doubt-capture-popover, .doubt-detail-popover, .wl-popover';
  var EXCLUDED_SCROLL_SEL =
    'canvas, [data-hw-canvas], .hw-pad-root, .hw-slot-stage, .hw-dual-bar, .hw-ime-root, ' +
    '.scratchpad-panel, .scratchpad-annot-bar, .scratchpad-resizer, .cwb-resizer, .chinese-dual-resizer, ' +
    '.study-assist-resizer, .study-assist-popup, .study-selection-menu, .doubt-capture-popover, .doubt-detail-popover, ' +
    '.wl-popover, .wl-sel-bar, .lesson-fig-lb-stage, .star-map-canvas, .sm-viewport, ' +
    'input, textarea, select, [contenteditable="true"], .tablet-tester-pad, .tablet-annot-badge, .tablet-lookup-badge';
  var PASSTHROUGH_SEL =
    '#scratchpadAnnotCanvas,.scratchpad-annot-canvas,#scratchpadAnnotSvg,.scratchpad-annot-svg,' +
    '#doubtPinsLayer,.doubt-pins-layer,#tabletScrollShield,.tablet-scroll-shield,' +
    '#scratchpadEraserRing,.scratchpad-eraser-ring,.ink-passthrough-shield,[data-ink-passthrough="1"],' +
    '.tablet-pill-hint,.scratchpad-hint,.toast';
  var NON_VSCROLL_CLS = { main: 1, view: 1, 'unified-lesson-player': 1, 'science-reading': 1, 'teaching-sheet': 1, 'lesson-part': 1, 'lesson-formula-block': 1, 'lesson-comparison-table': 1, 'lesson-distinction-table-wrap': 1, 'table-wrap': 1, 'katex-display': 1, 'conic-scroll': 1, 'linkage-scroll': 1, 'lesson-ex-toc': 1 };
  var EXPLICIT_VSCROLL_CLS = { 'cwb-read-scroll': 1, 'cwb-pane-scroll': 1, 'cwb-rail-scroll': 1, 'chinese-dual-left-body': 1, 'chinese-dual-right-body': 1, 'hw-dual-col-scroll': 1, 'hw-dual-stem': 1, 'study-assist-scroll': 1, 'modal-body': 1, 'ink-scroll-surface': 1 };

  /* ---------------- 运行态（单一真源归口 InkSession） ---------------- */
  var fallbackNav = 'scroll', fallbackLastPenAt = 0, fallbackSurf = { kind: '', ref: null };
  var lastPointerTarget = null, lastRenderedSig = '', lastSubmitFocus = { kind: '', ref: null, container: null };
  var lookupPrevNav = 'scroll', lowerDown = false, barrelPointer = null, tempStrokeState = null, penHighSession = null;
  var penScrollState = null, penSelectState = null, dragScrollRaf = null, activeInertiaRaf = null, activeInertiaVel = 0;
  var suppressContextUntil = 0, ghostClickGuard = null;
  var lookupBadgeEl = null, annotBadgeEl = null, annotBadgeTextEl = null, clearHoldEl = null, clearHoldFillEl = null, clearHoldLabelEl = null;
  var scrollShieldEl = null, hintEl = null, hintTimer = null;
  var testerActive = false, testerHandler = null, testerSignalHandler = null, testerMountEl = null, testerStopCb = null;

  /* ---------------- 基础工具与 InkSession / InkEngine 桥接 ---------------- */
  function doc() { return global.document || null; }
  function nowMs() { return (global.performance && typeof global.performance.now === 'function') ? global.performance.now() : (Date.now ? Date.now() : (+new Date())); }
  function epochMs() { return Date.now ? Date.now() : (+new Date()); }
  function hasIS() { return !!(global.InkSession && typeof InkSession.getNavMode === 'function'); }
  function hasPA() { return !!(global.PageAnnotator && typeof PageAnnotator.beginTempStroke === 'function'); }
  function isConn(el) { return !!(el && el.isConnected !== false); }
  function isHid(el) { return !el || !!el.hidden || (typeof el.getAttribute === 'function' && el.getAttribute('hidden') !== null); }
  function isHidTree(el) { for (var c = el; c && c.nodeType === 1; c = c.parentElement || c.parentNode) if (isHid(c)) return true; return false; }
  function setHidden(el, hide) {
    if (!el) return;
    el.hidden = !!hide;
    if (el.setAttribute) { if (hide) el.setAttribute('hidden', ''); else el.removeAttribute('hidden'); }
  }
  function stopEvt(e) {
    if (!e) return;
    if (e.preventDefault) e.preventDefault();
    if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    else if (e.stopPropagation) e.stopPropagation();
  }
  function armGhostClick(e, ms) {
    ghostClickGuard = { until: epochMs() + (ms || 240), x: (e && typeof e.clientX === 'number') ? e.clientX : null, y: (e && typeof e.clientY === 'number') ? e.clientY : null };
  }
  function loadPrefs() { return (global.HandwritingPad && HandwritingPad.loadTabletPrefs) ? HandwritingPad.loadTabletPrefs() : { inputMode: 'handwrite', penScroll: true, imePauseMs: 900 }; }
  function savePrefs(p) { return (global.HandwritingPad && HandwritingPad.saveTabletPrefs) ? HandwritingPad.saveTabletPrefs(p) : Object.assign(loadPrefs(), p || {}); }
  function isEditable(el) {
    if (hasIS() && InkSession.isEditableElement) return InkSession.isEditableElement(el);
    if (!el || el.nodeType !== 1) return false;
    var tag = String(el.tagName || '').toUpperCase();
    if (tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return !el.disabled && !el.readOnly;
    if (tag === 'INPUT') {
      if (el.disabled || el.readOnly) return false;
      var t = String((el.getAttribute ? el.getAttribute('type') : '') || el.type || 'text').toLowerCase();
      return !/^(radio|checkbox|button|submit|reset|range|color|file|image|hidden)$/.test(t);
    }
    return false;
  }
  function isTailEraser(e) { return (global.InkEngine && InkEngine.isTailEraserEvent) ? InkEngine.isTailEraserEvent(e) : !!(e && e.pointerType === 'pen' && (e.button === 5 || ((Number(e.buttons) & 32) !== 0))); }
  function isBarrelBtn(e) { return (!e || isTailEraser(e)) ? false : ((global.InkEngine && InkEngine.isBarrelButtonEvent) ? InkEngine.isBarrelButtonEvent(e) : !!(e.button === 2 || ((Number(e.buttons) & 2) !== 0))); }
  function isRecentPen(ms) {
    var w = ms || RECENT_PEN_MS;
    if (hasIS() && InkSession.getLastPointer) { var lp = InkSession.getLastPointer(w); if (lp && lp.isRecentPen) return true; }
    return fallbackLastPenAt > 0 && (epochMs() - fallbackLastPenAt) <= w;
  }
  function isPenBarrelOrRight(e) {
    if (!e || isTailEraser(e)) return false;
    if (e.pointerType === 'pen') return isBarrelBtn(e);
    return e.pointerType === 'mouse' && (e.button === 2 || ((Number(e.buttons) & 2) !== 0)) && isRecentPen(RECENT_PEN_MS);
  }

  function getNavMode() { return hasIS() ? InkSession.getNavMode() : fallbackNav; }
  function setNavMode(m, opts) { if (hasIS()) return InkSession.setNavMode(m, opts); if (fallbackNav !== m) { fallbackNav = m; syncNavUi(); } return m; }
  function isAnnotating() { var m = getNavMode(); return m === 'annot-pen' || m === 'annot-eraser'; }
  function isLookupHoldActive() { return getNavMode() === 'lookup-select'; }
  function isAnnotBarOpen() {
    if (hasIS() && InkSession.isAnnotBarOpen) return !!InkSession.isAnnotBarOpen();
    if (global.PageAnnotator && PageAnnotator.isAnnotBarOpen) return !!PageAnnotator.isAnnotBarOpen();
    var st = (global.Scratchpad && Scratchpad.getState) ? Scratchpad.getState() : null;
    return !!(st && st.annotBarOpen);
  }
  function isQuickAnnotToggleActive() { return isAnnotating() && !isAnnotBarOpen(); }
  function canAnnotatePage() {
    if (global.PageAnnotator && PageAnnotator.canQuickAnnotate) return !!PageAnnotator.canQuickAnnotate();
    if (global.Scratchpad && Scratchpad.canQuickAnnotate) return !!Scratchpad.canQuickAnnotate();
    if (hasIS() && global.App && typeof App.current === 'function') return InkSession.isStudyPage();
    return true;
  }
  function isDualDeskOpen() {
    if (hasIS() && InkSession.hasModal('hw-dual-desk')) return true;
    if (global.HandwritingPad && HandwritingPad.isDualDeskOpen) return !!HandwritingPad.isDualDeskOpen();
    var d = doc(), ov = d && d.querySelector ? d.querySelector('.hw-dual-overlay') : null;
    return !!(ov && !isHid(ov));
  }
  function isScratchpadOpen() {
    if (hasIS() && InkSession.getDrawer() === 'scratchpad') return true;
    if (global.Scratchpad && Scratchpad.isOpen) return !!Scratchpad.isOpen();
    var d = doc(), p = d && d.getElementById ? d.getElementById('scratchpadPanel') : null;
    return !!(p && !isHid(p));
  }
  function getTopBlocker(excludeIds) {
    if (hasIS() && InkSession.getTopBlocker) return InkSession.getTopBlocker(excludeIds);
    var ex = Object.create(null), d = doc();
    if (Array.isArray(excludeIds)) for (var i = 0; i < excludeIds.length; i++) ex[excludeIds[i]] = true;
    function vis(id) { var el = d && d.getElementById ? d.getElementById(id) : null; return !!(el && !isHid(el)); }
    if (!ex.modal && vis('modalBack')) return { id: 'modal', priority: 100 };
    if (!ex.lightbox && (vis('hwImageLightbox') || vis('doubtImageLightbox') || vis('lessonFigureLightbox'))) return { id: 'lightbox', priority: 95 };
    if (!ex['focus-welcome'] && global.FocusMode && FocusMode.isWelcomeOpen && FocusMode.isWelcomeOpen()) return { id: 'focus-welcome', priority: 90 };
    if (!ex['focus-paused'] && global.FocusMode && FocusMode.isPaused && FocusMode.isPaused()) return { id: 'focus-paused', priority: 88 };
    if (!ex['doubt-capture'] && global.DoubtAnnotator && DoubtAnnotator.isActive && DoubtAnnotator.isActive()) return { id: 'doubt-capture', priority: 80 };
    if (!ex['word-lookup'] && global.WordLookup && ((WordLookup.isOpen && WordLookup.isOpen()) || (WordLookup.hasSelBar && WordLookup.hasSelBar()))) return { id: 'word-lookup', priority: 70 };
    if (!ex['study-assist'] && global.StudyAssist && ((StudyAssist.isOpen && StudyAssist.isOpen()) || (StudyAssist.hasPopup && StudyAssist.hasPopup()))) return { id: 'study-assist', priority: 60 };
    if (!ex.scratchpad && isScratchpadOpen()) return { id: 'scratchpad', priority: 50 };
    return null;
  }
  function hasHardBlocker() { return !!getTopBlocker(['doubt-capture', 'word-lookup', 'study-assist', 'scratchpad']); }
  function hasStdBlocker() { return !!getTopBlocker(['word-lookup', 'study-assist', 'scratchpad']); }

  /* ---------------- 实时表面命中与适配器映射 ---------------- */
  function isCanvasZone(z) { return z === 'whiteboard' || z === 'hw-pad' || z === 'hw-ime'; }
  function isProseZone(z) { return z === 'page-prose' || z === 'dual-stem'; }
  function isPassthroughEl(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.matches) { try { return el.matches(PASSTHROUGH_SEL); } catch (e) {} }
    var id = el.id || '';
    return id === 'scratchpadAnnotCanvas' || id === 'scratchpadAnnotSvg' || id === 'doubtPinsLayer' || id === 'tabletScrollShield';
  }
  function classifyLocalElement(el) {
    if (!el || el.nodeType !== 1 || !isConn(el) || isHidTree(el) || isPassthroughEl(el)) return null;
    if (!el.closest) return { zone: 'page-prose', el: el, surfaceId: 'page-annot' };
    var wb = el.closest('#scratchpadPanel,.scratchpad-panel');
    if (wb && !isHidTree(wb) && isScratchpadOpen()) return { zone: 'whiteboard', el: wb, surfaceId: 'whiteboard' };
    var ime = el.closest('.hw-ime-root');
    if (ime && !isHidTree(ime)) return { zone: 'hw-ime', el: ime, surfaceId: (ime.getAttribute && (ime.getAttribute('data-ink-surface-id') || ime.getAttribute('data-ime-id'))) || ime.id || 'hw-ime' };
    var stem = el.closest('.hw-dual-stem');
    if (stem && !isHidTree(stem)) return { zone: 'dual-stem', el: stem, surfaceId: 'dual-stem' };
    var hw = el.closest('.hw-pad-root,.hw-slot-stage,.hw-dual-col-write,.hw-dual-overlay,[data-hw-canvas]');
    if (hw && !isHidTree(hw)) {
      var host = hw.closest('.hw-pad-root,.hw-dual-overlay') || hw;
      return { zone: 'hw-pad', el: host, target: el, surfaceId: (host.getAttribute && (host.getAttribute('data-ink-surface-id') || host.getAttribute('data-hw-id'))) || host.id || 'hw-pad' };
    }
    return { zone: 'page-prose', el: el, surfaceId: 'page-annot' };
  }
  function resolveSurfaceNow(x, y, explicitEl) {
    var d = doc(), nativeHit = !!(d && (typeof d.elementsFromPoint === 'function' || typeof d.elementFromPoint === 'function'));
    if (hasIS() && nativeHit) return InkSession.resolveTargetSurface(x, y);
    if (explicitEl) { var ce = classifyLocalElement(explicitEl); if (ce) return ce; }
    if (!nativeHit && lastPointerTarget && isConn(lastPointerTarget) && !isHidTree(lastPointerTarget)) {
      var cm = classifyLocalElement(lastPointerTarget);
      if (cm) return cm;
    }
    if (hasIS()) { var act = InkSession.getActiveSurface(); if (act) return { zone: act.zone, el: act.el, surfaceId: act.surfaceId }; }
    if (fallbackSurf.kind === 'handwriting' && fallbackSurf.ref && isConn(fallbackSurf.ref.el)) return { zone: 'hw-pad', el: fallbackSurf.ref.el, surfaceId: 'hw-pad' };
    if (fallbackSurf.kind === 'ime' && fallbackSurf.ref && isConn(fallbackSurf.ref.el)) return { zone: 'hw-ime', el: fallbackSurf.ref.el, surfaceId: 'hw-ime' };
    if (fallbackSurf.kind === 'scratchpad' && isScratchpadOpen()) return { zone: 'whiteboard', el: d && d.getElementById ? d.getElementById('scratchpadPanel') : null, surfaceId: 'whiteboard' };
    return { zone: 'page-prose', el: null, surfaceId: 'page-annot' };
  }
  function findHwInst(surf) {
    if (!global.HandwritingPad) return null;
    if (surf && surf.el && HandwritingPad.getInstanceForElement) { var b = HandwritingPad.getInstanceForElement(surf.el); if (b) return b; }
    if (isDualDeskOpen() && HandwritingPad.getActiveDualInstance) { var du = HandwritingPad.getActiveDualInstance(); if (du) return du; }
    if (fallbackSurf.kind === 'handwriting' && fallbackSurf.ref && isConn(fallbackSurf.ref.el)) return fallbackSurf.ref;
    return HandwritingPad.getActiveInstance ? HandwritingPad.getActiveInstance() : null;
  }
  function findImeInst(surf) {
    if (!global.HandwritingIME) return null;
    if (fallbackSurf.kind === 'ime' && fallbackSurf.ref && isConn(fallbackSurf.ref.el)) {
      if (!surf || !surf.el || !fallbackSurf.ref.el || fallbackSurf.ref.el === surf.el || (fallbackSurf.ref.el.contains && fallbackSurf.ref.el.contains(surf.el))) return fallbackSurf.ref;
    }
    return HandwritingIME.getActive ? HandwritingIME.getActive() : null;
  }
  function resolveAdapter(surf) {
    if (!surf) return null;
    if (hasIS() && InkSession.getSurfaceAdapter) {
      var ad = (surf.surfaceId && InkSession.getSurfaceAdapter(surf.surfaceId)) ||
        (isProseZone(surf.zone) ? InkSession.getSurfaceAdapter('page-annot') : (surf.zone === 'whiteboard' ? InkSession.getSurfaceAdapter('whiteboard') : null));
      if (ad) return ad;
      if ((surf.zone === 'hw-pad' || surf.zone === 'hw-ime') && InkSession.listSurfaceAdapters) {
        var ids = InkSession.listSurfaceAdapters();
        for (var i = 0; i < ids.length; i++) {
          var cand = InkSession.getSurfaceAdapter(ids[i]);
          if (!cand || (cand.getZone && cand.getZone() !== surf.zone)) continue;
          if (!surf.el || !cand.el || cand.el === surf.el || (surf.el.contains && surf.el.contains(cand.el)) || (cand.el.contains && cand.el.contains(surf.el))) return cand;
        }
        var actS = InkSession.getActiveSurface && InkSession.getActiveSurface();
        if (actS && actS.zone === surf.zone && actS.surfaceId) {
          var actAd = InkSession.getSurfaceAdapter(actS.surfaceId);
          if (actAd) return actAd;
        }
      }
    }
    if (surf.zone === 'hw-pad') {
      var hw = findHwInst(surf);
      return hw ? { capabilities: CAPS_HW_PAD, undo: function () { return !!(hw.undo && hw.undo()); }, redo: function () { return !!(hw.redo && hw.redo()); }, clear: function () { return !!(hw.clear && hw.clear()); }, extend: function () { return !!(hw.extendHeight && hw.extendHeight()); }, toggleTool: function () { return hw.toggleEraser ? hw.toggleEraser() : ''; }, cycleTool: function () { return hw.cycleTool ? hw.cycleTool() : ''; } } : null;
    }
    if (surf.zone === 'hw-ime') {
      var ime = findImeInst(surf);
      return ime ? { capabilities: ['pen'], undo: function () { return !!(ime.undo && ime.undo()); }, redo: function () { return !!(ime.redo && ime.redo()); }, clear: function () { return !!(ime.clear && ime.clear()); }, newline: function () { if (ime.insertNewline) { ime.insertNewline(); return true; } return false; }, commit: function () { if (ime.commitNow) { ime.commitNow(); return true; } return false; }, toggleTool: function () { return ime.toggleEraser ? ime.toggleEraser() : ''; } } : null;
    }
    if (surf.zone === 'whiteboard' && global.Scratchpad) {
      return { capabilities: CAPS_WHITEBOARD, undo: function () { return !!(Scratchpad.undo ? Scratchpad.undo() : (Scratchpad.performSmartUndo && Scratchpad.performSmartUndo())); }, redo: function () { return !!(Scratchpad.redo ? Scratchpad.redo() : (Scratchpad.performSmartRedo && Scratchpad.performSmartRedo())); }, clear: function () { return !!(Scratchpad.clearPage && Scratchpad.clearPage()); }, nextPage: function () { if (Scratchpad.nextOrAddPage) { Scratchpad.nextOrAddPage(); return true; } return false; }, toggleTool: function () { if (Scratchpad.toggleQuickAnnotEraser) Scratchpad.toggleQuickAnnotEraser({ preferWb: true }); var s = Scratchpad.getState && Scratchpad.getState(); return (s && s.tool) || ''; } };
    }
    if (isProseZone(surf.zone)) {
      var pa = global.PageAnnotator, sp = global.Scratchpad;
      if (pa) return { capabilities: CAPS_PAGE_ANNOT, undo: function () { return !!(pa.undo && pa.undo()); }, redo: function () { return !!(pa.redo && pa.redo()); }, clear: function () { return !!(pa.clearCurrentPage && pa.clearCurrentPage()); } };
      if (sp) return { capabilities: CAPS_PAGE_ANNOT, undo: function () { return !!(sp.undoAnnot ? sp.undoAnnot() : (sp.performSmartUndo && sp.performSmartUndo())); }, redo: function () { return !!(sp.redoAnnot ? sp.redoAnnot() : (sp.performSmartRedo && sp.performSmartRedo())); }, clear: function () { return !!(sp.clearAnnotPage && sp.clearAnnotPage()); } };
    }
    return null;
  }

  /* ---------------- 微胶囊 UI 与 nav-change 单源同步 ---------------- */
  function showPillHint(text, ms) {
    var d = doc();
    if (!d || !d.body || !text) return;
    if (!hintEl) { hintEl = h('div#tabletModeHint.tablet-mode-hint', { role: 'status', 'aria-live': 'polite', hidden: true }); d.body.appendChild(hintEl); }
    hintEl.textContent = String(text);
    setHidden(hintEl, false);
    if (hintTimer) global.clearTimeout(hintTimer);
    hintTimer = global.setTimeout(function () { hintTimer = null; setHidden(hintEl, true); }, ms || 950);
  }
  function syncPenScrollReadyClass() {
    var d = doc();
    if (d && d.body && d.body.classList) d.body.classList.toggle('tablet-pen-scroll-ready', (loadPrefs().penScroll !== false) && !isLookupHoldActive());
  }
  function syncAnnotBadge() {
    var d = doc(), mode = getNavMode(), show = (mode === 'annot-pen' || mode === 'annot-eraser') && !isAnnotBarOpen();
    if (show && !annotBadgeEl && d && d.body) {
      annotBadgeTextEl = h('span.tablet-annot-badge-text', { text: '批注' });
      annotBadgeEl = h('div#tabletAnnotBadge.tablet-annot-badge', { role: 'status', 'aria-live': 'polite', hidden: true, title: '原题批注态 · 再按笔侧键或 ESC 回滑屏（按钮/选项自动穿透）' }, [
        h('span.tablet-annot-badge-dot', { 'aria-hidden': 'true' }),
        annotBadgeTextEl,
        h('button.tablet-annot-badge-exit', { type: 'button', text: '×', 'aria-label': '退出批注回到滑屏', onclick: function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); setNavMode('scroll', { source: 'badge-exit' }); } })
      ]);
      d.body.appendChild(annotBadgeEl);
    }
    if (!annotBadgeEl || !annotBadgeTextEl) return;
    setHidden(annotBadgeEl, !show);
    if (!show) return;
    var t = mode === 'annot-eraser' ? 'eraser' : (hasIS() ? InkSession.getEffectiveTool(['pen', 'highlighter', 'line', 'arrow', 'rect', 'ellipse']) : ((global.Scratchpad && Scratchpad.getState && Scratchpad.getState().tool) || 'pen'));
    if (mode === 'annot-pen' && t === 'eraser' && hasIS()) t = InkSession.getBrush().lastDrawTool || 'pen';
    annotBadgeTextEl.textContent = BADGE_LABELS[t] || '批注';
    if (annotBadgeEl.classList) annotBadgeEl.classList.toggle('is-eraser', t === 'eraser');
  }
  function syncNavUi() {
    var d = doc(), mode = getNavMode(), annotOn = (mode === 'annot-pen' || mode === 'annot-eraser'), lookupOn = (mode === 'lookup-select');
    if (d && d.body && d.body.classList) {
      d.body.classList.toggle('tablet-quick-annot-toggle', annotOn);
      d.body.classList.toggle('tablet-lookup-hold', lookupOn);
    }
    syncPenScrollReadyClass();
    syncAnnotBadge();
    if (lookupOn && !lookupBadgeEl && d && d.body) {
      lookupBadgeEl = h('div#tabletLookupBadge.tablet-lookup-badge', { role: 'status', 'aria-live': 'polite', hidden: true, title: '查词 / 拖选文本问 AI（松开 K5 保留选区）' }, [
        h('span.tablet-lookup-badge-dot', { 'aria-hidden': 'true' }), h('span', { text: '划词 · 问 AI' })
      ]);
      d.body.appendChild(lookupBadgeEl);
    }
    if (lookupBadgeEl) setHidden(lookupBadgeEl, !lookupOn);
    if (annotOn) cancelPenScrollState();
  }
  function setScrollShieldVisible(show) {
    var d = doc();
    if (show && !scrollShieldEl && d && d.body) {
      /* 仅隔绝底层 hover 闪烁，绝不调 setPointerCapture 防断滑竞态 */
      scrollShieldEl = h('div#tabletScrollShield.tablet-scroll-shield', { hidden: true, 'aria-hidden': 'true' });
      d.body.appendChild(scrollShieldEl);
    }
    setHidden(scrollShieldEl, !show);
  }
  function showClearHoldProgress(label, remainMs) {
    var d = doc();
    if (!d || !d.body) return;
    if (!clearHoldEl) {
      clearHoldLabelEl = h('span.tablet-clear-hold-label', { text: '继续按住清空画布…' });
      clearHoldFillEl = h('span.tablet-clear-hold-fill');
      clearHoldEl = h('div#tabletClearHoldPill.tablet-clear-hold-pill', { role: 'status', 'aria-live': 'polite', hidden: true }, [
        clearHoldLabelEl, h('span.tablet-clear-hold-track', [clearHoldFillEl])
      ]);
      d.body.appendChild(clearHoldEl);
    }
    clearHoldLabelEl.textContent = label || '继续按住清空画布…';
    setHidden(clearHoldEl, false);
    if (clearHoldFillEl) {
      var dur = Math.max(80, Math.round(remainMs || 420));
      clearHoldFillEl.style.transition = 'none'; clearHoldFillEl.style.width = '18%';
      var run = function () { if (clearHoldEl && !clearHoldEl.hidden && clearHoldFillEl) { clearHoldFillEl.style.transition = 'width ' + dur + 'ms linear'; clearHoldFillEl.style.width = '100%'; } };
      if (typeof global.requestAnimationFrame === 'function') global.requestAnimationFrame(run); else run();
    }
  }
  function hideClearHoldProgress() {
    if (!clearHoldEl) return;
    setHidden(clearHoldEl, true);
    if (clearHoldFillEl) { clearHoldFillEl.style.transition = 'none'; clearHoldFillEl.style.width = '0%'; }
  }

  /* ---------------- 表面动作：笔侧键、单表面清屏/撤销/重做、K3/K4/K7 ---------------- */
  function isFocusReadSteppingReady(surf) {
    if (!surf || surf.zone !== 'page-prose' || isDualDeskOpen() || isAnnotating() || hasStdBlocker()) return false;
    var r = global.LessonFocusReader;
    return !!(r && r.isActive && r.isActive() && (!r.isInViewport || r.isInViewport()));
  }
  /* 笔的位置决定清空、撤销和翻页的对象，侧键开关只看当前模式。 */
  function handlePenKey(surf, inEditable, isHigh) {
    if (!surf || (!isProseZone(surf.zone) && !isCanvasZone(surf.zone))) return false;
    if (surf.zone === 'hw-ime' || (isCanvasZone(surf.zone) && hasIS() && !InkSession.usesClassroomPen())) {
      var ad = resolveAdapter(surf);
      var current = ad && ad.getTool ? ad.getTool() : (hasIS() ? InkSession.getBrush().tool : 'pen');
      var next = isHigh && current !== 'eraser' ? 'eraser' : 'pen';
      if (hasIS()) InkSession.setTool(next, { source: 'pen-btn', surfaceId: surf.surfaceId });
      else if (ad && ad.setTool) ad.setTool(next);
      else if (current !== next && ad && ad.toggleTool) ad.toggleTool('eraser');
      showPillHint(next === 'pen' ? '钢笔' : '橡皮', 700); return true;
    }
    if (!inEditable && isFocusReadSteppingReady(surf) && global.LessonFocusReader && LessonFocusReader.step) {
      LessonFocusReader.step(isHigh ? -1 : 1); return true;
    }
    /* 上下键重叠时按按下的先后顺序执行，不能让较早的上键在松开时又切回橡皮。 */
    if (!isHigh && penHighSession) finishPenHigh();
    var targetMode = isHigh ? 'annot-eraser' : 'annot-pen';
    if (getNavMode() === targetMode) {
      /* 严格正交：回 scroll 绝不改 brush.tool，且绝不因草稿纸开着劫持正文 F7 */
      setNavMode('scroll', { source: isHigh ? 'pen-high' : 'pen-low' });
      showPillHint('鼠标滑屏', 750); return true;
    }
    if (!isCanvasZone(surf.zone) && !canAnnotatePage()) { showPillHint('仅课程页可用批注', 1100); return false; }
    if (!isHigh && hasIS()) InkSession.setTool('pen', { source: 'pen-btn' });
    setNavMode(targetMode, { source: isHigh ? 'pen-high' : 'pen-low' });
    if (isAnnotBarOpen()) showPillHint(isHigh ? '批注 · 橡皮' : '批注', 750);
    return true;
  }
  function handleBarrel(e, target) {
    if (!e || !isPenBarrelOrRight(e) || isTesterLive()) return false;
    var pid = e.pointerId != null ? e.pointerId : (e.pointerType || 'p');
    if (barrelPointer === pid) { stopEvt(e); return true; }
    var surf = resolveSurfaceNow(e.clientX, e.clientY, target || e.target);
    if (surf.zone === 'hw-ime' ? hasHardBlocker() : hasStdBlocker()) return false;
    if (!isCanvasZone(surf.zone) && (!isProseZone(surf.zone) || isInteractiveAnnot(surf.el))) return false;
    barrelPointer = pid;
    cancelPenScrollState(); cancelPenSelectState();
    suppressContextUntil = epochMs() + 750;
    if (!lowerDown) handlePenKey(surf, false, false);
    stopEvt(e); return true;
  }
  function cycleSurfaceTool(surf) {
    var t = surf || resolveSurfaceNow(), ad = resolveAdapter(t);
    if (t.zone === 'hw-ime') { if (hasIS()) InkSession.setTool('pen', { source: 'pen-btn' }); showPillHint('钢笔', 700); return true; }
    var caps = (ad && Array.isArray(ad.capabilities) && ad.capabilities.length) ? ad.capabilities
      : (t.zone === 'whiteboard' ? CAPS_WHITEBOARD : (t.zone === 'hw-pad' ? CAPS_HW_PAD : CAPS_PAGE_ANNOT));
    var next = '';
    if (hasIS()) {
      next = InkSession.cycleTool(caps, { source: isCanvasZone(t.zone) ? 'canvas-k3' : 'k3', surfaceId: t.surfaceId });
      if (InkSession.usesClassroomPen()) setNavMode(next === 'pan' ? 'scroll' : 'annot-pen', { source: 'k3' });
    } else if (ad && ad.cycleTool) next = ad.cycleTool();
    else if (global.Scratchpad && Scratchpad.cycleQuickTool) { Scratchpad.cycleQuickTool(); return true; }
    if (next && !(isProseZone(t.zone) && isQuickAnnotToggleActive())) showPillHint(TOOL_LABELS[next] || next, 800);
    return !!next;
  }
  function describeClearTarget(surf) {
    var map = { 'hw-pad': '继续按住清空当前栏或空格…', 'hw-ime': '继续按住清空手写输入板…', whiteboard: '继续按住清空草稿纸当前页…', 'dual-stem': '继续按住清空当前题干批注…' };
    return (surf && map[surf.zone]) || '继续按住清空本页原题批注…';
  }
  function clearTarget(surf) {
    if (!surf || (!isProseZone(surf.zone) && !isCanvasZone(surf.zone))) return null;
    var el = surf.target || surf.el;
    if (el && (!isConn(el) || isHidTree(el))) return null;
    var d = doc(), canHit = d && (d.elementsFromPoint || d.elementFromPoint);
    if (canHit && hasIS() && InkSession.hitTestSurface) {
      var hit = InkSession.hitTestSurface();
      if (!hit || !hit.el || hit.zone !== surf.zone || hit.surfaceId !== surf.surfaceId) return null;
    }
    if (surf.zone === 'hw-pad' && el && el.closest) {
      var wrap = el.closest('.hw-slot-stage');
      if (!wrap && !canHit && !surf.target && el.querySelectorAll) {
        var candidates = el.querySelectorAll('.hw-slot-stage');
        if (candidates.length === 1) wrap = candidates[0];
      }
      return wrap;
    }
    if (surf.zone === 'whiteboard') {
      if (!isScratchpadOpen()) return null;
      return canHit ? el.closest('#scratchpadCanvas,#scratchpadLiveCanvas') : surf.el;
    }
    if (surf.zone === 'hw-ime' && canHit) return el.closest('.hw-ime-canvas');
    if (isProseZone(surf.zone) && el && el.closest) return el.closest('.hw-dual-stem,#view') || (!canHit && el);
    return surf.el || null;
  }
  function clearWhileHeld(sess) {
    if (penHighSession !== sess || sess.firedLong) return;
    sess.firedLong = true; hideClearHoldProgress();
    var now = resolveSurfaceNow(), target = clearTarget(now);
    if (!target || target !== sess.clearTarget || now.surfaceId !== sess.surface.surfaceId ||
        (sess.pageKey != null && sess.pageKey !== PageAnnotator.getContextKey()) ||
        (sess.surface.target && !isConn(sess.surface.target)) ||
        now.zone !== sess.surface.zone || (now.zone === 'hw-ime' ? hasHardBlocker() : hasStdBlocker()) ||
        (now.zone === 'whiteboard' && sess.boardPage !== Scratchpad.getState().pageIndex)) {
      showPillHint('已取消清空', 700); return;
    }
    performSingleSurfaceClear(now);
  }
  function performSingleSurfaceClear(surfArg) {
    var surf = (surfArg && surfArg.zone) ? surfArg : resolveSurfaceNow(), ad = resolveAdapter(surf);
    var msg = {
      'dual-stem': ['已清空当前题干批注（按 K6 撤销）', '当前题干没有批注'],
      'hw-pad': ['已清空答题框（按 K6 撤销）', '当前答题框为空'],
      'hw-ime': ['已清空手写板（按 K6 撤销）', '当前手写板为空'],
      whiteboard: ['已清空草稿纸（按 K6 撤销）', '当前草稿页为空']
    }[surf.zone] || ['已清空原题批注（按 K6 撤销）', '本页暂无原题批注'];
    var ok = !!(ad && (surf.zone === 'hw-pad' && ad.clearAt ? ad.clearAt(surf.target) : (ad.clear && ad.clear())));
    showPillHint(ok ? msg[0] : msg[1], ok ? 1350 : 900);
    return ok;
  }
  function findFocusedIme(ae) {
    if (!ae || !global.HandwritingIME) return null;
    if (typeof HandwritingIME.getForTarget === 'function') {
      var byT = HandwritingIME.getForTarget(ae);
      if (byT && (!byT.el || isConn(byT.el))) return byT;
    }
    if (!HandwritingIME.getActive) return null;
    var ime = HandwritingIME.getActive();
    if (!ime || (ime.el && !isConn(ime.el))) return null;
    var tgt = ime.target || (ime.getTarget ? ime.getTarget() : null);
    return (tgt === ae || (ime.el && ime.el.contains && ime.el.contains(ae))) ? ime : null;
  }
  function performSingleUndoRedo(isRedo, ctx) {
    var inEd = !!(ctx && ctx.inEditable), ae = (ctx && ctx.activeElement) || (doc() && doc().activeElement) || null;
    if (!isRedo && global.DoubtAnnotator && DoubtAnnotator.isCapturePopoverOpen && DoubtAnnotator.isCapturePopoverOpen()) {
      if (DoubtAnnotator.undoCaptureInk && DoubtAnnotator.undoCaptureInk()) return true;
      if (!inEd) { showPillHint('当前画布已无可撤销', 900); return true; }
      return false;
    }
    if (inEd) {
      var fIme = findFocusedIme(ae);
      if (fIme && typeof fIme[isRedo ? 'redo' : 'undo'] === 'function' && fIme[isRedo ? 'redo' : 'undo']()) return true;
      return false;
    }
    var surf = resolveSurfaceNow(), ad = resolveAdapter(surf), fn = isRedo ? 'redo' : 'undo';
    if (ad && typeof ad[fn] === 'function' && ad[fn](surf.zone === 'hw-pad' ? surf.target : undefined)) return true;
    showPillHint(isRedo ? '当前画布已无可重做' : '当前画布已无可撤销', 900);
    return true;
  }
  function handleK4SpatialAction(surf) {
    var t = surf || resolveSurfaceNow(), ad = resolveAdapter(t);
    if (t.zone === 'hw-ime') { if (ad && ad.newline && ad.newline()) { showPillHint('已分段', 800); return true; } return false; }
    if (t.zone === 'whiteboard') {
      if (global.Scratchpad && Scratchpad.addPage) {
        var added = Scratchpad.addPage();
        showPillHint(added ? '已新建草稿页' : '草稿页已达上限', 800); return !!added;
      }
      return !!(ad && ad.nextPage && ad.nextPage());
    }
    if (t.zone === 'hw-pad') { if (ad && ad.extend && ad.extend(t.target)) { showPillHint('已加长', 800); return true; } return false; }
    if (t.zone === 'dual-stem' || isDualDeskOpen()) {
      var dh = findHwInst({ zone: 'hw-pad', el: null });
      if (dh && dh.extendHeight && dh.extendHeight()) { showPillHint('已加长', 800); return true; }
      return false;
    }
    if (global.LessonFocusReader && LessonFocusReader.isAvailable && LessonFocusReader.isAvailable()) {
      var on = LessonFocusReader.toggle();
      if (on && isAnnotating()) setNavMode('scroll', { reason: 'focus-read-on' });
      showPillHint(on ? '聚焦读' : '全览', 750); return true;
    }
    if (t.el && isProseZone(t.zone)) { showPillHint('当前讲义没有聚焦读', 800); return false; }
    var act = hasIS() ? InkSession.getActiveSurface() : null;
    if (act && isCanvasZone(act.zone)) return handleK4SpatialAction(act);
    var hwF = findHwInst(null);
    if (hwF && hwF.isHandwritingMode && hwF.isHandwritingMode() && hwF.extendHeight && hwF.extendHeight()) { showPillHint('已加长', 800); return true; }
    if (isScratchpadOpen() && global.Scratchpad && Scratchpad.nextOrAddPage) { Scratchpad.nextOrAddPage(); return true; }
    var imeF = findImeInst(null);
    if (imeF && imeF.isOpen && imeF.isOpen() && imeF.insertNewline) { imeF.insertNewline(); showPillHint('已分段', 800); return true; }
    return false;
  }

  /* ---------------- K7 全场景免键盘确认发送 ---------------- */
  function isChoiceBtnLive(b) {
    return !!(isConn(b) && !b.disabled && !isHidTree(b) && (!b.getClientRects || b.getClientRects().length > 0));
  }
  function findChoiceC(el) { return (el && el.closest) ? el.closest(CHOICE_Q_SEL) : null; }
  function findChoiceBtn(c) { var b = (c && c.querySelector) ? c.querySelector('[data-k7-submit="mcq"]') : null; return isChoiceBtnLive(b) ? b : null; }
  function hasCheckedRadio(c) {
    if (!c || !c.querySelectorAll) return false;
    var ins = c.querySelectorAll('input');
    for (var i = 0; i < ins.length; i++) {
      var inp = ins[i];
      if (!inp || inp.disabled) continue;
      if (String((inp.getAttribute ? inp.getAttribute('type') : '') || inp.type || '').toLowerCase() === 'radio' && inp.checked) return true;
    }
    return false;
  }
  function rememberChoice(t) {
    if (!t || isLookupHoldActive()) return;
    var c = findChoiceC(t), b = findChoiceBtn(c);
    if (b) lastSubmitFocus = { kind: 'choice', ref: b, container: c };
  }
  function vpDist(el, vh) {
    if (!el || !el.getBoundingClientRect) return 0;
    var r = el.getBoundingClientRect();
    return (!r || r.bottom < 0 || r.top > vh) ? Infinity : Math.abs((r.top + r.bottom) * 0.5 - vh * 0.45);
  }
  function pickChoice(list, vh, hoverEl) {
    if (!list.length) return null;
    if (hoverEl && isConn(hoverEl)) { var hc = findChoiceC(hoverEl); if (hc) for (var i = 0; i < list.length; i++) if (list[i].c === hc) return list[i]; }
    var best = null, bd = Infinity;
    for (var j = 0; j < list.length; j++) { var d = vpDist(list[j].c, vh); if (d < bd) { bd = d; best = list[j]; } }
    return best || (list.length === 1 ? list[0] : null);
  }
  function triggerChoice(btn) { if (!isChoiceBtnLive(btn) || !btn.click) return false; btn.click(); showPillHint('已提交判分', 750); return true; }
  function isHwLive(inst) {
    if (!inst || !inst.triggerSubmit || (inst.isDisabled && inst.isDisabled())) return false;
    var host = inst._getActiveHostEl ? inst._getActiveHostEl() : inst.el;
    return !host || (isConn(host) && !isHidTree(host) && (!host.getClientRects || host.getClientRects().length > 0));
  }
  function triggerQuestionK7(ae, inEd, surf) {
    var vh = global.innerHeight || 900, hoverHw = !!(surf && surf.zone === 'hw-pad'), hoverEl = (surf && surf.el) || lastPointerTarget;
    var actHw = (global.HandwritingPad && HandwritingPad.getActiveInstance) ? HandwritingPad.getActiveInstance() : null;
    if (!isHwLive(actHw)) actHw = null;
    /* 键盘焦点与实际命中优先。复习分题只隐藏面板，isConnected 不能判定当前题。 */
    var findPad = global.HandwritingPad && HandwritingPad.getInstanceForElement;
    var editing = inEd && findPad && findPad(ae);
    if (editing) { if (isHwLive(editing)) editing.triggerSubmit(); return true; }
    if (hoverHw && findPad && surf.target) {
      var hitPad = findPad(surf.el);
      if (hitPad) { if (isHwLive(hitPad)) hitPad.triggerSubmit(); return true; }
    }
    if (inEd && actHw) { actHw.triggerSubmit(); return true; }
    var pointed = findChoiceC(hoverEl), pointedBtn = findChoiceBtn(pointed);
    if (pointedBtn) {
      if (hasCheckedRadio(pointed)) return triggerChoice(pointedBtn);
      showPillHint('请先选择选项', 950); return true;
    }
    if (lastSubmitFocus.kind === 'choice' && isChoiceBtnLive(lastSubmitFocus.ref) && isConn(lastSubmitFocus.container)) {
      if (hasCheckedRadio(lastSubmitFocus.container)) return triggerChoice(lastSubmitFocus.ref);
      showPillHint('请先选择选项', 950); return true;
    }
    if (lastSubmitFocus.kind === 'handwriting' && isHwLive(lastSubmitFocus.ref)) { lastSubmitFocus.ref.triggerSubmit(); return true; }
    if (ae && isConn(ae)) {
      var ac = findChoiceC(ae), ab = findChoiceBtn(ac);
      if (ab) { if (hasCheckedRadio(ac)) return triggerChoice(ab); showPillHint('请先选择选项', 950); return true; }
    }
    var d = doc(), all = [], btns = (d && d.querySelectorAll) ? d.querySelectorAll('[data-k7-submit="mcq"]') : [];
    for (var i = 0; i < btns.length; i++) { if (!isChoiceBtnLive(btns[i])) continue; var cc = findChoiceC(btns[i]); if (cc) all.push({ btn: btns[i], c: cc, checked: hasCheckedRadio(cc) }); }
    var bestC = pickChoice(all.filter(function (x) { return x.checked; }), vh, hoverEl);
    if (bestC) {
      if (actHw && (hoverHw || ((actHw.hasContent ? actHw.hasContent() : (actHw.hasInk && actHw.hasInk())) && vpDist(actHw.el, vh) < vpDist(bestC.c, vh)))) {
        actHw.triggerSubmit(); return true;
      }
      return triggerChoice(bestC.btn);
    }
    if (!hoverHw && hoverEl && isConn(hoverEl)) { var hc2 = findChoiceC(hoverEl); if (hc2 && findChoiceBtn(hc2)) { showPillHint('请先选择选项', 950); return true; } }
    if (actHw) { actHw.triggerSubmit(); return true; }
    if (pickChoice(all, vh, hoverEl)) { showPillHint('请先选择选项', 950); return true; }
    return false;
  }

  /* ---------------- 笔划选字（仅按住 K5/F9 或关闭笔滑屏时启用） ---------------- */
  function caretAt(x, y) {
    var d = doc();
    if (!d) return null;
    if (d.caretRangeFromPoint) { try { var r = d.caretRangeFromPoint(x, y); if (r && r.startContainer && r.startContainer.isConnected !== false) return { node: r.startContainer, offset: r.startOffset || 0 }; } catch (e) {} }
    if (d.caretPositionFromPoint) { try { var p = d.caretPositionFromPoint(x, y); if (p && p.offsetNode && p.offsetNode.isConnected !== false) return { node: p.offsetNode, offset: p.offset || 0 }; } catch (e2) {} }
    return null;
  }
  function applyPenSel(a, f) {
    if (!a || !f || !a.node || !f.node || a.node.isConnected === false || f.node.isConnected === false) return false;
    var sel = global.getSelection && global.getSelection();
    if (!sel) return false;
    if (sel.setBaseAndExtent) { try { sel.setBaseAndExtent(a.node, a.offset, f.node, f.offset); return true; } catch (e) {} }
    var d = doc();
    if (d && d.createRange && sel.removeAllRanges && sel.addRange) {
      try {
        var rA = d.createRange(), rF = d.createRange(), r = d.createRange();
        rA.setStart(a.node, a.offset); rA.collapse(true); rF.setStart(f.node, f.offset); rF.collapse(true);
        if (rA.compareBoundaryPoints && rA.compareBoundaryPoints(0, rF) > 0) { r.setStart(f.node, f.offset); r.setEnd(a.node, a.offset); }
        else { r.setStart(a.node, a.offset); r.setEnd(f.node, f.offset); }
        sel.removeAllRanges(); sel.addRange(r); return true;
      } catch (e2) {}
    }
    return false;
  }
  function cancelPenSelectState() {
    if (penSelectState && global.cancelAnimationFrame) {
      if (penSelectState.selRaf) global.cancelAnimationFrame(penSelectState.selRaf);
      if (penSelectState.edgeRaf) global.cancelAnimationFrame(penSelectState.edgeRaf);
    }
    penSelectState = null;
  }

  /* ---------------- 丝滑笔滑屏引擎（通用滚动链 + rAF 合帧 + 零 90ms 延迟惯性） ---------------- */
  function hasCls(cl, map) { if (!cl) return false; for (var k in map) if (Object.prototype.hasOwnProperty.call(map, k) && cl.contains(k)) return true; return false; }
  function isRealVScroller(cur) {
    var cl = cur.classList, id = cur.id || '';
    if (id === 'app' || id === 'view' || hasCls(cl, NON_VSCROLL_CLS) || !(cur.scrollHeight > cur.clientHeight + 4)) return false;
    var attr = cur.getAttribute ? cur.getAttribute('data-ink-scrollable') : '';
    var explicit = (attr === '1' || attr === 'xy' || hasCls(cl, EXPLICIT_VSCROLL_CLS));
    if (typeof global.getComputedStyle !== 'function') return explicit;
    var cs = null; try { cs = global.getComputedStyle(cur); } catch (e) {}
    var oy = (cs && cs.overflowY) || '';
    if (oy !== 'auto' && oy !== 'scroll' && oy !== 'overlay') return false;
    return !(!explicit && (cur.scrollWidth > cur.clientWidth + 2) && (cur.scrollHeight - cur.clientHeight <= 24) && cs && cs.maxHeight === 'none');
  }
  function findVScroller(el, bound) {
    var d = doc(), stop = bound || (d && d.body);
    for (var cur = el; cur && cur.nodeType === 1 && cur !== stop; cur = cur.parentElement || cur.parentNode) if (isRealVScroller(cur)) return cur;
    return (bound && bound.nodeType === 1 && isRealVScroller(bound)) ? bound : null;
  }
  function findHScroller(el, bound) {
    var d = doc(), stop = bound || (d && d.body);
    for (var cur = el; cur && cur.nodeType === 1 && cur !== stop; cur = cur.parentElement || cur.parentNode) {
      if (cur.scrollWidth > cur.clientWidth + 4 && typeof global.getComputedStyle === 'function') {
        var ox = ''; try { ox = global.getComputedStyle(cur).overflowX || ''; } catch (e) {}
        if (ox === 'auto' || ox === 'scroll' || ox === 'overlay') return cur;
      }
    }
    return null;
  }
  function readScrollY(sc) {
    if (sc) return Number(sc.scrollTop || 0);
    if (typeof global.scrollY === 'number' && isFinite(global.scrollY)) return global.scrollY;
    var d = doc();
    return Number((d && d.documentElement && d.documentElement.scrollTop) || (d && d.body && d.body.scrollTop) || 0);
  }
  function readMaxY(sc) {
    if (sc) return sc.scrollHeight > 0 ? Math.max(0, sc.scrollHeight - (sc.clientHeight || 0)) : Infinity;
    var d = doc(), de = d && d.documentElement, db = d && d.body;
    var docH = Math.max(Number((de && de.scrollHeight) || 0), Number((db && db.scrollHeight) || 0)), winH = Number((de && de.clientHeight) || global.innerHeight || 0);
    return (docH > 0 && winH > 0) ? Math.max(0, docH - winH) : Infinity;
  }
  function canScrollDir(sc, down) { var y = readScrollY(sc), m = readMaxY(sc); return down ? (!isFinite(m) || y < m - 1) : (y > 1); }
  function isOverscrollContained(el) {
    if (!el) return false;
    if (hasCls(el.classList, EXPLICIT_VSCROLL_CLS) || (el.classList && el.classList.contains('question-stem-pane'))) return true;
    if (typeof global.getComputedStyle === 'function') { try { var cs = global.getComputedStyle(el), oby = (cs && (cs.overscrollBehaviorY || cs.overscrollBehavior)) || ''; if (oby === 'contain' || oby === 'none') return true; } catch (e) {} }
    return false;
  }
  function resolveChainScroller(sc, down, isolated) {
    if (!sc || isolated || canScrollDir(sc, down) || isOverscrollContained(sc)) return sc;
    var d = doc(), stop = d && d.body;
    for (var cur = sc.parentElement || sc.parentNode; cur && cur.nodeType === 1 && cur !== stop; cur = cur.parentElement || cur.parentNode) {
      if (isRealVScroller(cur) && (canScrollDir(cur, down) || isOverscrollContained(cur))) return cur;
    }
    return canScrollDir(null, down) ? null : sc;
  }
  function applyScrollY(sc, targetY, prevY, maxYArg) {
    var maxY = typeof maxYArg === 'number' ? maxYArg : readMaxY(sc);
    var y = isFinite(maxY) ? Math.max(0, Math.min(maxY, targetY)) : targetY;
    if (typeof prevY === 'number' && isFinite(prevY) && Math.abs(y - prevY) < 0.01) return y;
    if (sc) { sc.scrollTop = y; return y; }
    if (typeof global.scrollTo === 'function') { global.scrollTo((typeof global.scrollX === 'number' && isFinite(global.scrollX)) ? global.scrollX : 0, y); return y; }
    if (y !== prevY && typeof global.scrollBy === 'function') global.scrollBy(0, y - prevY);
    return y;
  }
  function flushDragScroll() {
    dragScrollRaf = null;
    var st = penScrollState;
    if (!st || !st.dragging || !st.dirty) return;
    st.dirty = false;
    if (st.axis === 'x' && st.hScroller) {
      var mx = Math.max(0, (st.hScroller.scrollWidth || 0) - (st.hScroller.clientWidth || 0)), rx = st.anchorScrollX + (st.anchorClientX - st.latestClientX), cx = Math.max(0, Math.min(mx, rx));
      if (st.hScroller.scrollLeft !== cx) st.hScroller.scrollLeft = cx;
      if (rx < 0 || rx > mx) { st.anchorScrollX = cx; st.anchorClientX = st.latestClientX; }
      return;
    }
    var ry = st.anchorScrollY + (st.anchorClientY - st.latestClientY);
    if (ry <= 0 || (isFinite(st.maxScrollY) && ry >= st.maxScrollY - 2)) {
      var ts = nowMs();
      if (!st.atBoundary || (ts - (st.lastMaxCheckAt || 0)) >= 160) { st.maxScrollY = readMaxY(st.scroller); st.lastMaxCheckAt = ts; }
    }
    var cy = applyScrollY(st.scroller, ry, st.appliedScrollY, st.maxScrollY);
    st.appliedScrollY = cy;
    st.atBoundary = !!(isFinite(st.maxScrollY) && (ry <= 0 || ry >= st.maxScrollY));
    if (isFinite(st.maxScrollY) && (ry < 0 || ry > st.maxScrollY)) { st.anchorScrollY = cy; st.anchorClientY = st.latestClientY; }
  }
  function pushVelSample(st, y, t) {
    var list = st.samples || (st.samples = []);
    if (list.length && list[list.length - 1].t === t) list[list.length - 1].y = y; else list.push({ y: y, t: t });
    while (list.length > 12 || (list.length > 2 && (t - list[0].t) > 110)) list.shift();
  }
  function computeReleaseVel(st, relT) {
    var list = st && st.samples;
    if (!list || list.length < 2) return 0;
    var last = list[list.length - 1];
    if ((relT - last.t) > 75) return 0;
    var oi = 0;
    for (var i = list.length - 2; i >= 0; i--) { oi = i; if ((last.t - list[i].t) >= 45) break; }
    var first = list[oi], sDt = last.t - first.t, sDy = first.y - last.y;
    if (sDt <= 0) return sDy ? Math.max(-PEN_INERTIA_MAX_V, Math.min(PEN_INERTIA_MAX_V, sDy / 16)) : 0;
    var vSpan = sDy / sDt, prev = list[list.length - 2], rDt = last.t - prev.t, v = vSpan;
    if (rDt >= 3 && rDt <= 45) { var vR = (prev.y - last.y) / rDt; if ((vR >= 0 && vSpan >= 0) || (vR <= 0 && vSpan <= 0)) v = vSpan * 0.65 + vR * 0.35; }
    return Math.max(-PEN_INERTIA_MAX_V, Math.min(PEN_INERTIA_MAX_V, v));
  }
  function stopInertia() {
    if (activeInertiaRaf != null && global.cancelAnimationFrame) { global.cancelAnimationFrame(activeInertiaRaf); activeInertiaRaf = null; }
    activeInertiaVel = 0;
  }
  function runInertia(sc, vel, startY, cachedMax) {
    stopInertia();
    var v = Math.max(-PEN_INERTIA_MAX_V, Math.min(PEN_INERTIA_MAX_V, Number(vel) || 0));
    if (typeof global.requestAnimationFrame !== 'function' || Math.abs(v) < 0.08) return;
    activeInertiaVel = v;
    var curY = (typeof startY === 'number' && isFinite(startY)) ? startY : readScrollY(sc), maxY = typeof cachedMax === 'number' ? cachedMax : readMaxY(sc), lastTs = 0, guard = 0;
    var step = function (rafTs) {
      var ts = (typeof rafTs === 'number' && isFinite(rafTs) && rafTs > 0) ? rafTs : nowMs(), rawDt = lastTs > 0 ? (ts - lastTs) : 16.6667;
      lastTs = ts;
      var dt = rawDt > 0 ? Math.min(48, Math.max(4, rawDt)) : 16.6667;
      if (rawDt <= 0 && ++guard > 24) { activeInertiaRaf = null; activeInertiaVel = 0; return; }
      v *= Math.pow(PEN_INERTIA_DECAY_60, dt / 16.6667); activeInertiaVel = v;
      if (Math.abs(v) < PEN_INERTIA_MIN_V) { activeInertiaRaf = null; activeInertiaVel = 0; return; }
      var ny = curY + v * dt;
      if (v > 0 && isFinite(maxY) && ny >= maxY - 2) maxY = readMaxY(sc);
      if (isFinite(maxY) && ((ny <= 0 && v < 0) || (ny >= maxY && v > 0))) { applyScrollY(sc, ny <= 0 ? 0 : maxY, curY, maxY); activeInertiaRaf = null; activeInertiaVel = 0; return; }
      curY = applyScrollY(sc, ny, curY, maxY);
      activeInertiaRaf = global.requestAnimationFrame(step);
    };
    activeInertiaRaf = global.requestAnimationFrame(step);
  }
  function cancelPenScrollState() {
    if (dragScrollRaf != null && global.cancelAnimationFrame) { global.cancelAnimationFrame(dragScrollRaf); dragScrollRaf = null; }
    penScrollState = null; setScrollShieldVisible(false); stopInertia();
  }

  /* ---------------- 物理尾橡皮与旧版批注层转发 ---------------- */
  function isTempStrokeActive() {
    if (tempStrokeState) {
      if (tempStrokeState.via === 'pa' && global.PageAnnotator && PageAnnotator.isQuickAnnotActive && !PageAnnotator.isQuickAnnotActive()) { tempStrokeState = null; return false; }
      return true;
    }
    return !!(global.PageAnnotator && PageAnnotator.isQuickAnnotActive && PageAnnotator.isQuickAnnotActive());
  }
  function startTailErase(e) {
    if (!isTailEraser(e)) return false;
    cancelPenScrollState(); cancelPenSelectState();
    try { var s0 = global.getSelection && global.getSelection(); if (s0 && s0.removeAllRanges) s0.removeAllRanges(); } catch (err) {}
    if (hasPA()) {
      var opts = { onEnd: function () {
        tempStrokeState = null; suppressContextUntil = epochMs() + 450; armGhostClick(null, 220);
      } };
      if (!PageAnnotator.beginTempStroke(e, 'eraser', opts)) return false;
      tempStrokeState = { via: 'pa', pointerId: e.pointerId };
      suppressContextUntil = epochMs() + 800; return true;
    }
    if (global.Scratchpad && Scratchpad.startQuickAnnotStroke && Scratchpad.startQuickAnnotStroke(e)) {
      tempStrokeState = { via: 'legacy', pointerId: e.pointerId };
      suppressContextUntil = epochMs() + 800; return true;
    }
    return false;
  }
  function finishTempStroke(e) {
    if (!tempStrokeState) return false;
    var st = tempStrokeState; tempStrokeState = null;
    suppressContextUntil = epochMs() + 450; armGhostClick(e, 220);
    if (st.via === 'pa') {
      if (global.PageAnnotator && PageAnnotator.endQuickAnnotStroke && (!PageAnnotator.isQuickAnnotActive || PageAnnotator.isQuickAnnotActive())) PageAnnotator.endQuickAnnotStroke(e);
    } else if (global.Scratchpad && Scratchpad.endQuickAnnotStroke) Scratchpad.endQuickAnnotStroke(e);
    return true;
  }

  /* ---------------- 指针主入口（单次 document 捕获，零双绑） ---------------- */
  function isExcludedScroll(t) { return !!(t && t.closest && t.closest(EXCLUDED_SCROLL_SEL)); }
  function isInteractiveAnnot(t) { return !!(t && t.closest && t.closest('label, .answer-option, ' + INTERACTIVE_UI_SEL)); }
  function isInteractiveLookup(t) { return !!(t && t.closest && (isEditable(t) || t.closest(INTERACTIVE_UI_SEL))); }
  function emitSig(txt) { if (testerActive && testerSignalHandler) { try { testerSignalHandler(txt); } catch (e) {} } }
  function isTesterLive() { if (!testerActive) return false; if (testerMountEl && testerMountEl.isConnected === false) { stopTester(); return false; } return true; }

  function onGlobalPointerDown(e) {
    if (!e) return;
    ghostClickGuard = null;
    if (e.pointerType === 'pen') fallbackLastPenAt = epochMs();
    if (hasIS() && InkSession.updatePointerPos) InkSession.updatePointerPos(e.clientX, e.clientY, e.pointerType);
    if (e.target && !isPassthroughEl(e.target)) lastPointerTarget = e.target;

    var isTail = isTailEraser(e), isBarrel = isPenBarrelOrRight(e);
    if (isTesterLive()) {
      emitSig('pointerdown · pointerType=' + (e.pointerType || 'unknown') + ' · button=' + e.button + ' · buttons=' + (e.buttons || 0));
      if (testerHandler && (isBarrel || isTail || e.button === 2)) {
        if (e.preventDefault) e.preventDefault();
        suppressContextUntil = epochMs() + 450;
        testerHandler('PEN_LOW', '笔下侧键（' + (e.pointerType || 'pointer') + '）');
        return;
      }
    }

    var target = e.target;
    if (scrollShieldEl && target === scrollShieldEl) { cancelPenScrollState(); return; }
    var stoppedFast = (activeInertiaRaf != null && Math.abs(activeInertiaVel) >= 0.18);
    stopInertia();

    var pid = e.pointerId != null ? e.pointerId : (e.pointerType || 'p');
    if (penScrollState && penScrollState.pointerId !== pid) cancelPenScrollState();
    else if (scrollShieldEl && !scrollShieldEl.hidden) setScrollShieldVisible(false);
    if (penSelectState && penSelectState.pointerId !== pid) cancelPenSelectState();
    if (barrelPointer !== pid || !isBarrel) barrelPointer = null;
    if (tempStrokeState && tempStrokeState.via === 'legacy' && tempStrokeState.pointerId !== pid) finishTempStroke();

    var overlayHost = (target && target.closest) ? target.closest('.hw-dual-overlay, .study-assist-panel, #modalBack, .modal-back') : null;
    var inModalBody = !!(target && target.closest && target.closest('.modal-body'));
    var blocked = hasStdBlocker();
    if (blocked && !(inModalBody && e.pointerType === 'pen' && e.button === 0 && !isBarrel && !isTail && !isExcludedScroll(target))) return;
    if (isBarrel && handleBarrel(e, target)) return;
    /* 上键短按与清屏共用按键。笔尖先于松键落下时立即确定为短按，
       在画布读工具前切换，保留悬停长按清屏，不让首个采样落成墨点。 */
    if (penHighSession && !penHighSession.firedLong && !blocked && !isTail && !isBarrel &&
        e.pointerType === 'pen' && e.button === 0 && e.isPrimary !== false &&
        hasIS() && InkSession.usesClassroomPen() && !isFocusReadSteppingReady(penHighSession.surface)) {
      finishPenHigh();
      if (getNavMode() === 'scroll' && target && target.id === 'scratchpadAnnotCanvas' && doc().elementFromPoint) {
        target = doc().elementFromPoint(e.clientX, e.clientY) || target;
      }
    }
    var answerDrag = !isTail && e.pointerType === 'pen' && getNavMode() === 'scroll' &&
      target && target.closest && target.closest('.hw-slot-stage') && hasIS() && InkSession.usesClassroomPen();
    if (isExcludedScroll(target) && !answerDrag) return;
    var surf = resolveSurfaceNow(e.clientX, e.clientY, target);
    if (isProseZone(surf.zone) && !blocked) {
      if (isTail) {
        if (hasPA() && isAnnotating()) return;
        if (startTailErase(e) && e.preventDefault) e.preventDefault();
        return;
      }
      if (isAnnotating()) return;
    }

    if (e.pointerType !== 'pen' || e.button !== 0) return;

    if (isLookupHoldActive()) {
      if (!isInteractiveLookup(target)) {
        cancelPenScrollState();
        penSelectState = { pointerId: pid, startX: e.clientX || 0, startY: e.clientY || 0, anchor: caretAt(e.clientX || 0, e.clientY || 0), active: false, dragged: false, scroller: findVScroller(target, overlayHost) };
      }
      return;
    }
    if (answerDrag || loadPrefs().penScroll !== false) {
      var sc = findVScroller(target, overlayHost), hsc = findHScroller(target, overlayHost);
      if (overlayHost && !sc && !hsc) return;
      cancelPenScrollState(); cancelPenSelectState();
      var dx = e.clientX || 0, dy = e.clientY || 0;
      penScrollState = { pointerId: pid, startX: dx, startY: dy, anchorClientX: dx, anchorScrollX: 0, latestClientX: dx, anchorClientY: dy, anchorScrollY: 0, appliedScrollY: 0, latestClientY: dy, axis: '', dirty: false, isolated: !!overlayHost, stoppedFast: stoppedFast, samples: [{ y: dy, t: nowMs() }], dragging: false, scroller: sc, hScroller: hsc };
      return;
    }
    if (!isInteractiveAnnot(target) && !isEditable(target)) {
      penSelectState = { pointerId: pid, startX: e.clientX || 0, startY: e.clientY || 0, anchor: caretAt(e.clientX || 0, e.clientY || 0), active: false, dragged: false, scroller: findVScroller(target, overlayHost) };
    }
  }

  function onGlobalPointerMove(e) {
    if (!e) return;
    if (e.pointerType === 'pen') fallbackLastPenAt = epochMs();
    if (hasIS() && InkSession.updatePointerPos) InkSession.updatePointerPos(e.clientX, e.clientY, e.pointerType);
    if (!tempStrokeState && !(penScrollState && penScrollState.dragging) && !(penSelectState && penSelectState.active) && e.target && !isPassthroughEl(e.target)) lastPointerTarget = e.target;

    var pid = e.pointerId != null ? e.pointerId : (e.pointerType || 'p');
    if (barrelPointer === pid && !(e.buttons & 2)) barrelPointer = null;
    if ((e.buttons & 2) && !isTailEraser(e) && handleBarrel(e, e.target)) return;
    if (tempStrokeState) {
      if (tempStrokeState.via === 'pa') return;
      if (tempStrokeState.pointerId != null && e.pointerId != null && e.pointerId !== tempStrokeState.pointerId) return;
      var btns = typeof e.buttons === 'number' ? e.buttons : -1;
      if (btns >= 0 && !(btns & 32)) {
        finishTempStroke(e); return;
      }
      if (global.Scratchpad && Scratchpad.moveQuickAnnotStroke) { stopEvt(e); Scratchpad.moveQuickAnnotStroke(e); }
      return;
    }
    if (penSelectState) {
      if (pid !== penSelectState.pointerId) return;
      if (e.buttons === 0) { endGlobalPointer(e); return; }
      var sx = e.clientX || 0, sy = e.clientY || 0;
      if (!penSelectState.active) { if (Math.hypot(sx - penSelectState.startX, sy - penSelectState.startY) < 6) return; penSelectState.active = true; }
      penSelectState.dragged = true; penSelectState.latestX = sx; penSelectState.latestY = sy;
      if (e.preventDefault) e.preventDefault();
      var runSel = function () {
        var ss = penSelectState; if (!ss) return; ss.selRaf = 0;
        var fp = caretAt(ss.latestX, ss.latestY);
        if (fp) { if (!ss.anchor) ss.anchor = fp; applyPenSel(ss.anchor, fp); }
        var rect = (ss.scroller && ss.scroller.getBoundingClientRect) ? ss.scroller.getBoundingClientRect() : { top: 0, bottom: global.innerHeight || 0 };
        var edgeH = 44, topD = ss.latestY - rect.top, botD = rect.bottom - ss.latestY, dir = 0;
        if (rect.bottom - rect.top > 120) { if (topD < edgeH) dir = -Math.max(0.25, Math.min(1, (edgeH - topD) / edgeH)); else if (botD < edgeH) dir = Math.max(0.25, Math.min(1, (edgeH - botD) / edgeH)); }
        ss.edgeDir = dir;
        if (dir && !ss.edgeRaf && global.requestAnimationFrame) {
          ss.lastEdgeTs = nowMs();
          var tick = function () {
            var c = penSelectState; if (!c || !c.edgeDir) { if (c) c.edgeRaf = 0; return; }
            var tn = nowMs(), dt = Math.min(0.06, Math.max(0.008, (tn - (c.lastEdgeTs || tn)) / 1000)); c.lastEdgeTs = tn;
            var dy = Math.round(c.edgeDir * 520 * dt);
            if (c.scroller) c.scroller.scrollTop = (c.scroller.scrollTop || 0) + dy; else if (global.scrollBy) global.scrollBy(0, dy);
            var fp2 = caretAt(c.latestX, c.latestY); if (fp2) { if (!c.anchor) c.anchor = fp2; applyPenSel(c.anchor, fp2); }
            c.edgeRaf = global.requestAnimationFrame(tick);
          };
          ss.edgeRaf = global.requestAnimationFrame(tick);
        } else if (!dir && ss.edgeRaf && global.cancelAnimationFrame) { global.cancelAnimationFrame(ss.edgeRaf); ss.edgeRaf = 0; }
      };
      if (!penSelectState.selRaf) { if (global.requestAnimationFrame) penSelectState.selRaf = global.requestAnimationFrame(runSel); else runSel(); }
      return;
    }
    if (!penScrollState || pid !== penScrollState.pointerId) return;
    if (!penScrollState.isolated && isTailEraser(e)) {
      if (startTailErase(e)) {
        if (tempStrokeState && tempStrokeState.via === 'legacy') stopEvt(e); else if (e.preventDefault) e.preventDefault();
        return;
      }
    }
    if (e.buttons === 0) { endGlobalPointer(e); return; }
    var cy = e.clientY || 0, cx = e.clientX || 0, now = nowMs();
    if (!penScrollState.dragging) {
      var rdx = cx - penScrollState.startX, rdy = cy - penScrollState.startY;
      if (Math.hypot(rdx, rdy) < PEN_DRAG_THRESHOLD) return;
      penScrollState.dragging = true;
      if (penScrollState.hScroller && Math.abs(rdx) > Math.abs(rdy) * 1.35 && penScrollState.hScroller.scrollWidth > penScrollState.hScroller.clientWidth + 4) {
        penScrollState.axis = 'x';
        penScrollState.anchorClientX = Math.abs(rdx) >= PEN_DRAG_THRESHOLD ? (penScrollState.startX + (rdx >= 0 ? 1 : -1) * PEN_DRAG_THRESHOLD) : cx;
        penScrollState.anchorScrollX = Number(penScrollState.hScroller.scrollLeft || 0);
      } else {
        penScrollState.axis = 'y';
        penScrollState.scroller = resolveChainScroller(penScrollState.scroller, rdy < 0, penScrollState.isolated);
        penScrollState.anchorClientY = Math.abs(rdy) >= PEN_DRAG_THRESHOLD ? (penScrollState.startY + (rdy >= 0 ? 1 : -1) * PEN_DRAG_THRESHOLD) : cy;
        penScrollState.anchorScrollY = readScrollY(penScrollState.scroller);
        penScrollState.maxScrollY = readMaxY(penScrollState.scroller);
        penScrollState.appliedScrollY = penScrollState.anchorScrollY;
      }
      setScrollShieldVisible(true);
      try { var s = global.getSelection && global.getSelection(); if (s && s.rangeCount && s.removeAllRanges) s.removeAllRanges(); } catch (err) {}
    }
    if (e.preventDefault) e.preventDefault();
    penScrollState.latestClientX = cx; penScrollState.latestClientY = cy; penScrollState.dirty = true;
    if (penScrollState.axis !== 'x') {
      var cevs = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
      if (cevs && cevs.length > 1) {
        for (var ci = 0; ci < cevs.length; ci++) {
          var cev = cevs[ci];
          pushVelSample(penScrollState, cev.clientY || 0, (cev && typeof cev.timeStamp === 'number' && Math.abs(cev.timeStamp - now) < 60000) ? cev.timeStamp : (now - (cevs.length - 1 - ci)));
        }
      } else pushVelSample(penScrollState, cy, now);
    }
    if (dragScrollRaf == null) { if (global.requestAnimationFrame) dragScrollRaf = global.requestAnimationFrame(flushDragScroll); else flushDragScroll(); }
  }

  function endGlobalPointer(e) {
    var isCancel = !!(e && e.type === 'pointercancel');
    if (barrelPointer !== null && (!e || e.pointerId == null || e.pointerId === barrelPointer)) {
      barrelPointer = null; suppressContextUntil = epochMs() + 450;
    }
    if (tempStrokeState && tempStrokeState.via === 'legacy') {
      if (e && tempStrokeState.pointerId != null && e.pointerId != null && e.pointerId !== tempStrokeState.pointerId) return;
      finishTempStroke(e); if (!isCancel) stopEvt(e); return;
    }
    if (penSelectState) {
      if (e && e.pointerId != null && e.pointerId !== penSelectState.pointerId) return;
      var ss = penSelectState; cancelPenSelectState();
      if (ss.active && !isCancel) {
        armGhostClick(e, 240); if (e && e.preventDefault) e.preventDefault();
        var fx = (e && e.clientX != null) ? e.clientX : ss.latestX, fy = (e && e.clientY != null) ? e.clientY : ss.latestY;
        if (ss.dragged && fx != null && fy != null) {
          var ep = caretAt(fx, fy); if (ep) { if (!ss.anchor) ss.anchor = ep; applyPenSel(ss.anchor, ep); }
          if (global.TextSelectionCore && TextSelectionCore.markSyntheticDragSuppress) TextSelectionCore.markSyntheticDragSuppress(360);
        }
        if (global.StudyAssist && StudyAssist.refreshSelection) { try { StudyAssist.refreshSelection(); } catch (err) {} }
        if (global.WordLookupSentence && WordLookupSentence.refreshSelection) { try { WordLookupSentence.refreshSelection(); } catch (err2) {} }
      }
      return;
    }
    if (!penScrollState || (e && e.pointerId != null && e.pointerId !== penScrollState.pointerId)) return;
    var st = penScrollState, relT = nowMs();
    if (isCancel) { if (st.dragging) armGhostClick(e, 240); cancelPenScrollState(); return; }
    if (st.dragging && e && typeof e.clientY === 'number') {
      if (st.axis === 'x') { if (typeof e.clientX === 'number') { st.latestClientX = e.clientX; st.dirty = true; } }
      else {
        var lastS = st.samples && st.samples.length ? st.samples[st.samples.length - 1] : null;
        if (!lastS || Math.abs(e.clientY - lastS.y) >= 0.5) { st.latestClientY = e.clientY; st.dirty = true; pushVelSample(st, e.clientY, relT); }
      }
    }
    if (dragScrollRaf != null && global.cancelAnimationFrame) { global.cancelAnimationFrame(dragScrollRaf); dragScrollRaf = null; }
    if (st.dragging && st.dirty) flushDragScroll();
    penScrollState = null; setScrollShieldVisible(false);
    if (st.dragging) { armGhostClick(e, 240); if (st.axis !== 'x') runInertia(st.scroller, computeReleaseVel(st, relT), st.appliedScrollY, st.maxScrollY); }
    else if (st.stoppedFast) armGhostClick(e, 240);
  }

  /* ---------------- 绘王 H950P 8+2 全局硬件键状态机（零 229 吞键） ---------------- */
  function cancelPenHighSession() {
    if (penHighSession) {
      if (penHighSession.showTimer) global.clearTimeout(penHighSession.showTimer);
      if (penHighSession.holdTimer) global.clearTimeout(penHighSession.holdTimer);
      penHighSession = null;
    }
    hideClearHoldProgress();
  }
  function matchH950pKey(e) {
    if (!e) return null;
    var c = String(e.code || ''), kl = String(e.key || '').toLowerCase(), ctrl = !!(e.ctrlKey || e.metaKey), alt = !!e.altKey, sh = !!e.shiftKey;
    if (!ctrl && !alt && (c === 'F8' || e.key === 'F8' || e.keyCode === 119)) return { id: 'PEN_LOW', label: 'F8（笔下侧键）' };
    if (!ctrl && !alt && (c === 'F7' || e.key === 'F7' || e.keyCode === 118)) return { id: 'PEN_HIGH', trigger: 'f7', label: 'F7（笔上侧键）' };
    if (alt && !ctrl && !sh && (c === 'KeyE' || kl === 'e')) return { id: 'PEN_HIGH', trigger: 'altE', label: 'Alt + E（笔上侧键）' };
    if ((alt && !ctrl && !sh && (c === 'KeyD' || kl === 'd')) || (!ctrl && !alt && (c === 'F6' || e.key === 'F6' || e.keyCode === 117))) return { id: 'K1', label: 'Alt + D / F6（K1 框选截图问 AI）' };
    if (alt && !ctrl && !sh && (c === 'KeyA' || kl === 'a')) return { id: 'K2', label: 'Alt + A（K2 开关问 AI）' };
    if (alt && !ctrl && !sh && (c === 'KeyT' || kl === 't')) return { id: 'K3', label: 'Alt + T（K3 笔形速切）' };
    if (alt && !ctrl && !sh && (c === 'KeyN' || kl === 'n')) return { id: 'K4', label: 'Alt + N（K4 聚焦读/扩页）' };
    if (!ctrl && !alt && (c === 'F9' || e.key === 'F9' || e.keyCode === 120)) return { id: 'K5', label: 'F9（K5 查词/划词）' };
    if (ctrl && !alt && !sh && (c === 'KeyZ' || kl === 'z')) return { id: 'K6', label: 'Ctrl + Z（K6 撤销）' };
    if (alt && !ctrl && (c === 'Enter' || c === 'NumpadEnter' || e.key === 'Enter' || e.keyCode === 13)) return { id: 'K7', label: 'Alt + Enter（K7 确认发送）' };
    if (alt && !ctrl && !sh && (c === 'KeyS' || kl === 's')) return { id: 'K8', label: 'Alt + S（K8 开关草稿纸）' };
    if (ctrl && !alt && (c === 'KeyY' || kl === 'y' || (sh && (c === 'KeyZ' || kl === 'z')))) return { id: 'REDO', label: 'Ctrl + Y（键盘重做）' };
    return null;
  }
  function onTesterEsc() { if (!isTesterLive()) return false; stopTester(); return true; }
  function onAnnotEsc() {
    if (isLookupHoldActive()) { lookupPrevNav = 'scroll'; setNavMode('scroll', { source: 'esc' }); return true; }
    if (!isAnnotating() || isAnnotBarOpen() || getTopBlocker(['scratchpad'])) return false;
    setNavMode('scroll', { source: 'esc' }); return true;
  }
  function onTabletKeyDown(e, ctx) {
    if (!e) return false;
    if (activeInertiaRaf != null && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].indexOf(e.key) >= 0) stopInertia();
    if (isTesterLive() && testerHandler) {
      emitSig('keydown · code=' + (e.code || '-') + ' · key=' + (e.key || '-') + (e.ctrlKey ? ' +Ctrl' : '') + (e.altKey ? ' +Alt' : '') + (e.shiftKey ? ' +Shift' : ''));
      if (e.code === 'Escape' || e.key === 'Escape' || e.keyCode === 27) { stopTester(); return true; }
      var tm = matchH950pKey(e);
      if (tm && tm.id !== 'REDO') { testerHandler(tm.id, tm.label); return true; }
      return false;
    }
    var km = matchH950pKey(e);
    if (!km) return false;
    var inEd = !!(ctx && ctx.inEditable), ae = (ctx && ctx.activeElement) || (doc() && doc().activeElement) || null, surf = resolveSurfaceNow();

    if (km.id === 'PEN_LOW') {
      if (surf.zone === 'hw-ime' ? hasHardBlocker() : hasStdBlocker()) return false;
      if (e.repeat || lowerDown) return true;
      lowerDown = true;
      if (barrelPointer === null) handlePenKey(surf, inEd, false);
      return true;
    }
    if (km.id === 'K5') { if (hasStdBlocker()) return false; if (!e.repeat) setLookupHold(true); return true; }
    if (km.id === 'K1') {
      if (e.repeat) return true;
      var inCap = !!(global.DoubtAnnotator && DoubtAnnotator.isCaptureMode && DoubtAnnotator.isCaptureMode());
      if (inCap ? hasHardBlocker() : hasStdBlocker()) return false;
      if (global.DoubtAnnotator) { if (DoubtAnnotator.toggleCaptureMode) DoubtAnnotator.toggleCaptureMode(); else if (DoubtAnnotator.startCaptureMode) DoubtAnnotator.startCaptureMode(); }
      else showPillHint('圈选疑惑模块未就绪', 950);
      return true;
    }
    if (km.id === 'K2') {
      if (e.repeat) return true;
      if (hasHardBlocker()) { if (global.FocusMode && FocusMode.isPaused && FocusMode.isPaused()) showPillHint('先按 ESC 继续专注', 1300); return true; }
      if (global.StudyAssist && StudyAssist.isOpen && StudyAssist.isOpen()) {
        if (global.HandwritingIME && HandwritingIME.collapseWideIfAny) HandwritingIME.collapseWideIfAny();
        StudyAssist.close(); return true;
      }
      if (hasStdBlocker()) return false;
      if (global.StudyAssist && StudyAssist.toggle) { if (!StudyAssist.toggle()) showPillHint('当前页不支持问 AI', 1100); }
      else showPillHint('问 AI 模块未就绪', 950);
      return true;
    }
    if (km.id === 'K8') {
      if (e.repeat) return true;
      var b8 = getTopBlocker(['scratchpad', 'study-assist', 'word-lookup']);
      if (b8) { if (b8.id === 'focus-paused') showPillHint('先按 ESC 继续专注', 1300); return true; }
      if (global.Scratchpad && Scratchpad.toggle) Scratchpad.toggle(); else showPillHint('草稿纸模块未就绪', 950);
      return true;
    }
    if (km.id === 'K7') {
      if (e.repeat || hasHardBlocker()) return false;
      if (global.DoubtAnnotator && DoubtAnnotator.isCapturePopoverOpen && DoubtAnnotator.isCapturePopoverOpen()) { DoubtAnnotator.triggerK7AskAi(); return true; }
      if (hasStdBlocker()) return false;
      if (global.StudyAssist && StudyAssist.isOpen && StudyAssist.isOpen() && StudyAssist.triggerK7Send && StudyAssist.triggerK7Send()) return true;
      if (global.QuestionFollowup && QuestionFollowup.triggerK7Send && QuestionFollowup.triggerK7Send()) return true;
      var aIme = findImeInst(surf);
      if (aIme && aIme.isOpen && aIme.isOpen() && aIme.hasInk && aIme.hasInk()) { aIme.commitNow(); showPillHint('已上屏', 800); return true; }
      if (triggerQuestionK7(ae, inEd, surf)) return true;
      showPillHint('无可提交内容', 950); return true;
    }

    var allowDoubtK6 = !!(km.id === 'K6' && global.DoubtAnnotator && DoubtAnnotator.isCapturePopoverOpen && DoubtAnnotator.isCapturePopoverOpen());
    var allowIme = !!(surf.zone === 'hw-ime' && (km.id === 'K6' || km.id === 'REDO' || km.id === 'PEN_HIGH'));
    if ((allowDoubtK6 || allowIme) ? hasHardBlocker() : hasStdBlocker()) return false;

    if (km.id === 'K6') return performSingleUndoRedo(false, { inEditable: inEd, activeElement: ae });
    if (km.id === 'REDO') return performSingleUndoRedo(true, { inEditable: inEd, activeElement: ae });
    if (km.id === 'PEN_HIGH') {
      if (e.repeat || penHighSession) return true;
      var sess = { trigger: km.trigger || 'f7', startedAt: nowMs(), firedLong: false, surface: surf, inEditable: inEd, showTimer: null, holdTimer: null };
      sess.clearTarget = clearTarget(surf);
      if (isProseZone(surf.zone) && hasPA() && PageAnnotator.getContextKey) sess.pageKey = PageAnnotator.getContextKey();
      if (surf.zone === 'whiteboard' && global.Scratchpad && Scratchpad.getState) sess.boardPage = Scratchpad.getState().pageIndex;
      sess.showTimer = global.setTimeout(function () { if (penHighSession === sess && !sess.firedLong) { sess.showTimer = null; showClearHoldProgress(describeClearTarget(sess.surface), PEN_HIGH_HOLD_MS - PEN_HIGH_SHOW_DELAY_MS); } }, PEN_HIGH_SHOW_DELAY_MS);
      sess.holdTimer = global.setTimeout(function () { sess.holdTimer = null; clearWhileHeld(sess); }, PEN_HIGH_HOLD_MS);
      penHighSession = sess; return true;
    }
    if (e.repeat) return true;
    if (km.id === 'K3') { cycleSurfaceTool(surf); return true; }
    if (km.id === 'K4') { handleK4SpatialAction(surf); return true; }
    return false;
  }
  function finishPenHigh() {
    var fin = penHighSession;
    if (!fin) return;
    if (nowMs() - fin.startedAt >= PEN_HIGH_HOLD_MS) clearWhileHeld(fin);
    cancelPenHighSession();
    var blocked = fin.surface.zone === 'hw-ime' ? hasHardBlocker() : hasStdBlocker();
    if (!fin.firedLong && !blocked) handlePenKey(fin.surface, fin.inEditable, true);
  }
  function onTabletKeyUp(e) {
    if (!e) return false;
    var c = String(e.code || ''), kl = String(e.key || '').toLowerCase();
    if (penHighSession) {
      var match = penHighSession.trigger === 'altE' ? (c === 'KeyE' || kl === 'e' || c === 'AltLeft' || c === 'AltRight' || kl === 'alt') : (c === 'F7' || e.key === 'F7' || e.keyCode === 118);
      if (match) { finishPenHigh(); return true; }
    }
    if (c === 'F8' || e.key === 'F8' || e.keyCode === 119) {
      var handled = lowerDown; lowerDown = false; return handled;
    }
    if ((c === 'F9' || e.key === 'F9' || e.keyCode === 120) && isLookupHoldActive()) { setLookupHold(false); return true; }
    return false;
  }

  /* ---------------- 公开状态控制与向后兼容接口 ---------------- */
  function setLookupHold(active) {
    if (active) { var cur = getNavMode(); if (cur !== 'lookup-select') { lookupPrevNav = cur; setNavMode('lookup-select', { source: 'k5-hold' }); } }
    else if (isLookupHoldActive()) { var r = (lookupPrevNav && lookupPrevNav !== 'lookup-select') ? lookupPrevNav : 'scroll'; lookupPrevNav = 'scroll'; setNavMode(r, { source: 'k5-release' }); }
  }
  function setQuickAnnotToggle(active, silent) {
    if (active) { if (!canAnnotatePage()) { if (!silent) showPillHint('仅课程页可用批注', 1100); return false; } setNavMode('annot-pen', { source: 'tablet-api' }); return true; }
    if (isAnnotating()) setNavMode('scroll', { source: 'tablet-api' });
    return true;
  }
  function markSurface(kind, ref) {
    fallbackSurf = { kind: kind || '', ref: ref || null };
    if (kind === 'handwriting' && ref) {
      lastSubmitFocus = { kind: 'handwriting', ref: ref, container: ref.el || null };
      if (hasIS() && InkSession.setActiveSurface) InkSession.setActiveSurface((ref.el && ref.el.getAttribute && (ref.el.getAttribute('data-ink-surface-id') || ref.el.getAttribute('data-hw-id'))) || ref.id || 'hw-pad', 'hw-pad', ref.el || null);
    } else if (kind === 'ime' && ref && hasIS() && InkSession.setActiveSurface) {
      InkSession.setActiveSurface((ref.el && ref.el.getAttribute && (ref.el.getAttribute('data-ink-surface-id') || ref.el.getAttribute('data-ime-id'))) || 'hw-ime', 'hw-ime', ref.el || null);
    } else if (kind === 'scratchpad' && isScratchpadOpen() && hasIS() && InkSession.setActiveSurface) {
      InkSession.setActiveSurface('whiteboard', 'whiteboard', doc() && doc().getElementById ? doc().getElementById('scratchpadPanel') : null);
    }
  }

  /* ---------------- 设置页：绘王 H950P 图解与 10 键实时自检仪 ---------------- */
  function stopTester() {
    testerActive = false; testerHandler = null; testerSignalHandler = null; testerMountEl = null;
    if (typeof testerStopCb === 'function') { var cb = testerStopCb; testerStopCb = null; try { cb(); } catch (e) {} }
  }
  function renderSettingsSection() {
    var prefs = loadPrefs(), passed = Object.create(null), rows = Object.create(null);
    var statusEl = h('span.tablet-tester-status', { text: '点击右侧「开始检测按键」，逐个按下 H950P 按键验证配置' });
    var testBtn = h('button.btn.primary.sm', { type: 'button', text: '开始检测按键' });
    var resetBtn = h('button.btn.sm', { type: 'button', text: '重置检测', hidden: true });
    var sigEl = h('div.tablet-tester-signal', { text: '实时信号诊断：等待按键或数位笔信号…' });
    var padEl = h('div.tablet-tester-pad', { hidden: true }, [h('div', { text: '把数位笔悬停/轻点在此区域，按「笔下侧键（F8 或 桶键/右键）」验证真实信号' }), sigEl]);
    padEl.addEventListener('contextmenu', function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); });

    function updateSummary() {
      var tot = H950P_KEYS.length + PEN_KEYS.length, ok = Object.keys(passed).length;
      statusEl.textContent = testerActive ? ('检测中（已通过 ' + ok + ' / ' + tot + ' 键）· 按任意键验证，按 ESC 结束')
        : (ok > 0 ? ('上次检测已通过 ' + ok + ' / ' + tot + ' 键') : '在绘王驱动（HuionTablet）中照下表设好后，点「开始检测按键」逐个验证');
    }
    function setUi(on) { testBtn.textContent = on ? '结束检测 (ESC)' : '开始检测按键'; setHidden(resetBtn, !on && !Object.keys(passed).length); setHidden(padEl, !on); updateSummary(); }
    testBtn.onclick = function () {
      if (testerActive) { stopTester(); return; }
      testerActive = true; testerMountEl = statusEl;
      testerHandler = function (id, label) {
        passed[id] = true;
        var r = rows[id];
        if (r) {
          r.classList.add('is-passed'); r.classList.remove('is-flash');
          if (global.requestAnimationFrame) global.requestAnimationFrame(function () { if (r && r.isConnected !== false) r.classList.add('is-flash'); }); else r.classList.add('is-flash');
          var b = r.querySelector && r.querySelector('.tablet-key-state'); if (b) b.textContent = '✓ 已配置';
        }
        updateSummary(); showPillHint('✓ 检测到 ' + label, 1200);
      };
      testerSignalHandler = function (s) { sigEl.textContent = '最近收到信号：' + s; };
      testerStopCb = function () { setUi(false); };
      sigEl.textContent = '实时信号诊断：等待按键或数位笔信号…';
      setUi(true);
    };
    resetBtn.onclick = function () {
      passed = Object.create(null);
      Object.keys(rows).forEach(function (k) { var r = rows[k]; if (!r) return; r.classList.remove('is-passed', 'is-flash'); var b = r.querySelector && r.querySelector('.tablet-key-state'); if (b) b.textContent = '待测'; });
      updateSummary();
    };
    function buildRow(item) {
      var row = h('div.tablet-key-row', { 'data-tablet-key': item.id }, [
        h('div.tablet-key-id', [h('strong', { text: item.id === 'PEN_LOW' ? '笔下键' : (item.id === 'PEN_HIGH' ? '笔上键' : item.id) }), item.bump ? h('span.tablet-bump-dot', { title: '带盲操凸点', text: '· 凸点' }) : null]),
        h('kbd.tablet-key-combo', { text: item.combo }),
        h('div.tablet-key-info', [h('div.tablet-key-name', { text: item.label }), h('div.tablet-key-desc', { text: item.desc })]),
        h('span.tablet-key-state', { text: '待测' })
      ]);
      rows[item.id] = row; return row;
    }
    var hwBtn = h('button.btn.sm' + (prefs.inputMode === 'handwrite' ? '.primary' : ''), {
      type: 'button', text: '手写优先（推荐）',
      onclick: function () { if (global.HandwritingPad) HandwritingPad.setGlobalMode('handwrite'); else savePrefs({ inputMode: 'handwrite' }); hwBtn.classList.add('primary'); typeBtn.classList.remove('primary'); if (global.UI && UI.toast) UI.toast('已设为「手写优先」：填空/大题默认展开手写答题纸'); }
    });
    var typeBtn = h('button.btn.sm' + (prefs.inputMode === 'type' ? '.primary' : ''), {
      type: 'button', text: '键盘打字优先',
      onclick: function () { if (global.HandwritingPad) HandwritingPad.setGlobalMode('type'); else savePrefs({ inputMode: 'type' }); typeBtn.classList.add('primary'); hwBtn.classList.remove('primary'); if (global.UI && UI.toast) UI.toast('已设为「键盘打字优先」：需要时可随时切回手写'); }
    });
    var scrollCb = h('input', {
      type: 'checkbox', checked: prefs.penScroll !== false ? 'checked' : null,
      onchange: function () { savePrefs({ penScroll: !!scrollCb.checked }); syncPenScrollReadyClass(); if (global.UI && UI.toast) UI.toast(scrollCb.checked ? '已开启：用笔在讲义上拖动可直接丝滑滑屏' : '已关闭笔直接滑屏'); }
    });
    var engEl = h('span.tablet-engine-pill', { text: '本机离线手写引擎：检测中…' });
    if (global.HandwritingIME && HandwritingIME.ensureEngineStatus) {
      HandwritingIME.ensureEngineStatus().then(function (st) {
        if (!engEl.isConnected) return;
        engEl.textContent = st.available ? ('✓ 本机离线手写就绪：' + (st.recognizer || 'Microsoft 中文手写')) : '未启用本机离线引擎（将自动使用 AI 识图兜底）';
        engEl.classList.toggle('is-ok', !!st.available);
      });
    }
    return h('section#set-sec-tablet.set-card.set-anchor', [
      h('div.set-card-head', [h('div.set-card-head-left', [h('h2.set-card-title', { text: '数位板与快捷键（绘王 H950P）' }), h('span.set-card-sub', { text: '默认滑动 · 按键写擦 · 8+2 键位对照与实时自检' })]), engEl]),
      h('div.tablet-pref-grid', [
        h('div.tablet-pref-item', [h('div.tablet-pref-label', { text: '填空与大题默认作答方式' }), h('div.btn-row', [hwBtn, typeBtn])]),
        h('label.tablet-pref-check', [scrollCb, h('span', { text: '在讲义/题干区域用笔直接上下拖动即可丝滑滑屏（轻按笔下键切批注画笔，按住 K5/F9 查词划词）' })])
      ]),
      h('div.tablet-driver-tips', [h('strong', { text: '绘王驱动（HuionTablet）' }), h('span', { text: '若 K1～K8 都没有信号，先打开驱动，确认已连接并勾选「启用硬快捷键」和「开启 Windows Ink」。上键只录 F7，下键只录 F8。照下表配置后点「开始检测按键」。' })]),
      h('div.tablet-tester-bar', [statusEl, h('div.btn-row', [testBtn, resetBtn])]),
      padEl,
      h('div.tablet-key-columns', [
        h('div.tablet-key-col', [
          h('h3.tablet-col-title', { text: '左手板身 8 键（从上到下，越常用越靠下）' }),
          h('div.tablet-group-tag', { text: '上组 4 键（K1–K4 · 次高频辅助）' }),
          h('div.tablet-key-list', H950P_KEYS.slice(0, 4).map(buildRow)),
          h('div.tablet-group-tag', { text: '下组 4 键（K5–K8 · 紧贴手掌高频区）' }),
          h('div.tablet-key-list', H950P_KEYS.slice(4).map(buildRow))
        ]),
        h('div.tablet-key-col', [
          h('h3.tablet-col-title', { text: '右手笔身 2 侧键（全程不停笔）' }),
          h('div.tablet-key-list', PEN_KEYS.map(buildRow)),
          h('div.tablet-adaptive-card', [
            h('h4', { text: '落笔位置自动识别规则' }),
            h('ul', [
              h('li', { text: '讲义 / 题干 / 双栏左栏：直接落笔拖动 = 丝滑滑屏（轻点无延迟透传点击）；按住 K5 (F9) 拖动 = 选中文本问 AI / 翻译，轻点英文词秒查且不误选选项。' }),
              h('li', { text: '讲义、题干、答题框和草稿纸共用一种模式。下键 F8 切画笔，上键 F7 或 Alt+E 切橡皮。同键再按回滑动，换键直接换工具。按住下键只切换一次。' }),
              h('li', { text: '聚焦读模式：讲义区按 K4 (Alt+N) 一键进出聚焦读；阅读态下笔上键 (F7) 短按 = ↑ 上一步、笔下键 (F8) = ↓ 下一步。' }),
              h('li', { text: '滑动时拖答题纸可上下阅读，拖草稿纸可平移。尾橡皮碰笔即擦，抬笔恢复。K3 切工具，K4 加长答题纸、新建草稿页或在作文板换行。长按上键只清当前画布，K6 可撤销。' }),
              h('li', { text: '全链路零键盘问 AI：按 K1 (Alt+D / F6) 框选截图后按 K7 (Alt+Enter) 发问 AI；按 K2 (Alt+A) 开关问 AI 面板；键盘 Alt+Shift+A 开关完整批注条，Ctrl+Y / Ctrl+Shift+Z 重做。' })
            ])
          ])
        ])
      ])
    ]);
  }

  /* ---------------- 生命周期清理与全局单源事件绑定 ---------------- */
  function clearTransientInputs(keepAnnot) {
    if (testerActive) stopTester();
    lowerDown = false; barrelPointer = null;
    cancelPenHighSession(); finishTempStroke(); cancelPenScrollState(); cancelPenSelectState();
    lookupPrevNav = 'scroll';
    if (isLookupHoldActive()) setNavMode('scroll', { reason: 'transient-clear' });
    if (!keepAnnot && isAnnotating()) setNavMode('scroll', { reason: 'route-leave' });
  }
  function onPageRendered(page) {
    var ctx = hasIS() ? InkSession.resolveContext(page) : null;
    var sig = ctx ? (ctx.page + '|' + ctx.key) : String(page || '');
    var same = !!(ctx && ctx.isStudyPage && lastRenderedSig && lastRenderedSig === sig);
    if (ctx) lastRenderedSig = sig;
    if (same) {
      /* 同页局部 App.rerender() 绝不强杀批注态 */
      cancelPenScrollState(); cancelPenSelectState(); barrelPointer = null;
      if (lastSubmitFocus.container && !isConn(lastSubmitFocus.container)) lastSubmitFocus = { kind: '', ref: null, container: null };
      syncNavUi(); return;
    }
    clearTransientInputs(!!(ctx && ctx.isStudyPage));
    lastPointerTarget = null; lastSubmitFocus = { kind: '', ref: null, container: null };
    syncNavUi();
  }

  var d0 = doc();
  syncNavUi();
  if (hasIS()) {
    InkSession.on('nav-change', syncNavUi);
    InkSession.on('annot-bar-change', syncNavUi);
    InkSession.on('brush-change', syncAnnotBadge);
    InkSession.on('layout-sync', function () { cancelPenScrollState(); cancelPenSelectState(); syncNavUi(); });
    InkSession.on('context-change', function (ev) { if (ev && !ev.samePage) { clearTransientInputs(true); lastSubmitFocus = { kind: '', ref: null, container: null }; } syncNavUi(); });
    InkSession.on('route-leave', function () { clearTransientInputs(false); lastPointerTarget = null; lastSubmitFocus = { kind: '', ref: null, container: null }; syncNavUi(); });
    InkSession.registerEsc('tablet-tester', 120, onTesterEsc);
    InkSession.registerEsc('tablet-annot', 48, onAnnotEsc);
    InkSession.registerKeyHandler('tablet-mode', 80, 'keydown', onTabletKeyDown);
    InkSession.registerKeyHandler('tablet-mode', 80, 'keyup', onTabletKeyUp);
  } else if (d0 && d0.addEventListener) {
    d0.addEventListener('keydown', function (e) {
      if (!e || e.defaultPrevented) return;
      var ae = d0.activeElement || null, inEd = isEditable(e.target) || isEditable(ae);
      if (inEd && (e.isComposing || e.keyCode === 229)) return;
      if ((e.code === 'Escape' || e.key === 'Escape' || e.keyCode === 27) && (onTesterEsc() || onAnnotEsc())) { stopEvt(e); return; }
      if (onTabletKeyDown(e, { inEditable: inEd, activeElement: ae, phase: 'keydown' }) === true) stopEvt(e);
    }, true);
    d0.addEventListener('keyup', function (e) {
      if (!e || e.defaultPrevented) return;
      var ae = d0.activeElement || null, inEd = isEditable(e.target) || isEditable(ae);
      if (inEd && (e.isComposing || e.keyCode === 229)) return;
      if (onTabletKeyUp(e) === true) stopEvt(e);
    }, true);
  }
  if (global.PageLifecycle && PageLifecycle.registerPageCleanup) {
    PageLifecycle.registerPageCleanup('tablet-mode', '*', function (nextPage) {
      clearTransientInputs(hasIS() ? InkSession.isStudyPage(nextPage) : false);
      lastPointerTarget = null; lastSubmitFocus = { kind: '', ref: null, container: null };
    });
  }
  if (d0 && d0.addEventListener) {
    d0.addEventListener('pointerdown', onGlobalPointerDown, true);
    d0.addEventListener('pointermove', onGlobalPointerMove, { passive: false, capture: true });
    d0.addEventListener('pointerup', endGlobalPointer, true);
    d0.addEventListener('pointercancel', endGlobalPointer, true);
    d0.addEventListener('wheel', function () { if (activeInertiaRaf != null) stopInertia(); }, { passive: true, capture: true });
    d0.addEventListener('contextmenu', function (e) {
      var tl = isTesterLive();
      if (tl) emitSig('contextmenu · button=' + (e && e.button) + ' · buttons=' + (e && e.buttons || 0));
      if (epochMs() < suppressContextUntil || isTempStrokeActive() || barrelPointer !== null || lowerDown || tl) { if (e && e.preventDefault) e.preventDefault(); }
    }, true);
    d0.addEventListener('mousedown', function (e) {
      if (!e || (e.button != null && e.button !== 0)) return;
      if (isTempStrokeActive()) { if (e.preventDefault) e.preventDefault(); return; }
      if (isAnnotating() && !isLookupHoldActive() && !hasStdBlocker() && !isExcludedScroll(e.target) && !isInteractiveAnnot(e.target) && e.preventDefault) e.preventDefault();
    }, true);
    d0.addEventListener('selectstart', function (e) {
      var t = e && e.target;
      if (isTempStrokeActive() || (penScrollState && !isEditable(t)) || (isAnnotating() && !isLookupHoldActive() && !hasStdBlocker() && !isEditable(t))) { if (e && e.preventDefault) e.preventDefault(); }
    }, true);
    d0.addEventListener('dragstart', function (e) {
      if (isTempStrokeActive() || penScrollState || (isAnnotating() && !isLookupHoldActive() && !hasStdBlocker())) { if (e && e.preventDefault) e.preventDefault(); }
    }, true);
    d0.addEventListener('click', function (e) {
      if (ghostClickGuard) {
        var g = ghostClickGuard;
        if (epochMs() >= g.until) ghostClickGuard = null;
        else if (e && e.isTrusted !== false && e.detail !== 0) {
          var far = (g.x != null && typeof e.clientX === 'number' && Math.hypot(e.clientX - g.x, (e.clientY || 0) - (g.y || 0)) > 48);
          ghostClickGuard = null; if (!far) { stopEvt(e); return; }
        }
      }
      var ct = e && e.target;
      if (isLookupHoldActive() && ct && ct.closest && ct.closest('label.answer-option, .answer-option, input[type="radio"]') && !ct.closest('button, .study-selection-menu, .wl-popover')) {
        if (e.preventDefault) e.preventDefault(); return;
      }
      if (isAnnotating() && !isLookupHoldActive() && !hasStdBlocker() && ct && !isExcludedScroll(ct) && !isInteractiveAnnot(ct)) { stopEvt(e); return; }
      if (!isLookupHoldActive() && !hasStdBlocker() && e && !e.defaultPrevented && !e.altKey && !(e.detail >= 3)) {
        var sup = !!(global.TextSelectionCore && TextSelectionCore.shouldSuppressClickForSelection && TextSelectionCore.shouldSuppressClickForSelection(e));
        var isOpt = !!(ct && String(ct.tagName || '').toUpperCase() === 'INPUT');
        var isEnOpt = !!(global.WordLookup && WordLookup.isOptionClickMode && WordLookup.isOptionClickMode() && WordLookup._getContext && WordLookup._getContext());
        if (!sup && (isOpt || !isEnOpt) && ct && ct.closest && ct.closest('.answer-option, input[type="radio"]')) rememberChoice(ct);
      }
    }, true);
    d0.addEventListener('change', function (e) {
      if (!e || !e.target || isLookupHoldActive() || hasStdBlocker()) return;
      var t = e.target;
      if (String(t.tagName || '').toUpperCase() === 'INPUT' && String((t.getAttribute ? t.getAttribute('type') : '') || t.type || '').toLowerCase() === 'radio') rememberChoice(t);
    }, true);
  }
  if (global.addEventListener) global.addEventListener('blur', function () { clearTransientInputs(true); });

  global.TabletMode = {
    H950P_KEYS: H950P_KEYS, PEN_KEYS: PEN_KEYS, PEN_HIGH_HOLD_MS: PEN_HIGH_HOLD_MS,
    markSurface: markSurface,
    shouldDeferUndoToTablet: function () { var z = resolveSurfaceNow().zone; return z === 'hw-pad' || z === 'hw-ime'; },
    isLookupHoldActive: isLookupHoldActive, setLookupHold: setLookupHold,
    isPenSelecting: function () { return !!(penSelectState && penSelectState.active); },
    isPenScrolling: function () { return !!((penScrollState && penScrollState.dragging) || activeInertiaRaf != null); },
    isPenBarrelOrRight: isPenBarrelOrRight, handleBarrel: handleBarrel,
    isQuickAnnotActive: isTempStrokeActive, isQuickAnnotToggleActive: isQuickAnnotToggleActive,
    setQuickAnnotToggle: setQuickAnnotToggle, toggleQuickAnnotMode: function () { return setQuickAnnotToggle(!isAnnotating()); },
    syncAnnotBadge: syncAnnotBadge, onPageRendered: onPageRendered, syncPenScrollReadyClass: syncPenScrollReadyClass,
    performCrossSurfaceUndo: function () { return performSingleUndoRedo(false, { inEditable: false, activeElement: doc() && doc().activeElement }); },
    performCrossSurfaceRedo: function () { return performSingleUndoRedo(true, { inEditable: false, activeElement: doc() && doc().activeElement }); },
    performCrossSurfaceClear: performSingleSurfaceClear,
    renderSettingsSection: renderSettingsSection, stopTester: stopTester, showPillHint: showPillHint
  };
})(typeof window !== 'undefined' ? window : this);
