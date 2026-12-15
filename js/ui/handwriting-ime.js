/* ==========================================================================
   handwriting-ime.js — 内置「考场随手写输入法」（本机离线毫秒级识别 + 高考 800 字稿纸直连）
   --------------------------------------------------------------------------
   1. 优先对接本机 /api/handwriting/recognize（Windows 原生 Microsoft 中文手写引擎），
      实现纯离线、零 Token 费、~40ms 整句连写识别 + Top 6 候选词。
   2. 接入 InkSession 共享笔具（笔/橡皮/颜色/粗细）+ 表面适配器注册 + ESC 优先级栈，
      接入 InkEngine.createPointerController + createDualCanvasRenderer 双层增量渲染：
      - 零强制同步回流（Web Animations / 双 rAF 驱动进度条，落笔不阻塞清空候选栏 DOM）；
      - 优先用 document.execCommand('insertText') 上屏并维护最近上屏撤销记录，
        使 K6（Ctrl+Z）先撤当前手写笔画、笔画空时可撤回刚上屏文字段；
      - 笔下键选钢笔，尾橡皮按住临时擦除，
        笔上键（F7 / Alt+E）短按切橡皮/长按清屏、K6（Ctrl+Z）撤销、K4（Alt+N）换行分段、
        K7（Alt+Enter）立刻上屏。
   3. 严格 ES5 IIFE（仅 var / function），零外部依赖。
   ========================================================================== */
(function (global) {
  'use strict';

  var h = UI.h;
  var IME_CAPS = ['pen', 'eraser'], MAX_STROKE_UNDO = 40, MAX_COMMIT_UNDO = 20;
  var PAUSE_OPTIONS = [
    { ms: 600, label: '快 (0.6s)' }, { ms: 900, label: '适中 (0.9s)' },
    { ms: 1300, label: '稳 (1.3s)' }, { ms: 0, label: '手动上屏' }
  ];
  var QUICK_PUNCTS = ['，', '。', '、', '；', '：', '？', '！', '“”', '——'];
  var COMPACT_PUNCTS = ['？', '，', '。', '：', '、'];

  var engineState = { checked: false, available: false, recognizer: '', reason: '' };
  var statusPromise = null, activeIme = null, mountedImes = [], imeSurfaceSeq = 0, resizeRaf = 0;
  var fallbackImeBrush = { tool: 'pen', color: 'ink', size: 1, sizeWidth: 2.6, eraserRadius: 14 };

  function doc() { return global.document; }
  function round1(n) { return Math.round(Number(n || 0) * 10) / 10; }
  function round4(n) { return Math.round(Number(n || 0) * 10000) / 10000; }
  function cloneJson(v) { return JSON.parse(JSON.stringify(v)); }

  function isDarkTheme() {
    if (global.InkSession && typeof InkSession.isDarkTheme === 'function') return InkSession.isDarkTheme();
    var d = doc(), r = d && d.documentElement;
    return !!(r && r.getAttribute('data-theme') === 'dark' && r.getAttribute('data-dark-paper') !== 'lamp');
  }
  function getSharedBrush() {
    return (global.InkSession && typeof InkSession.getBrush === 'function') ? InkSession.getBrush() : Object.assign({}, fallbackImeBrush);
  }
  function getEffectiveImeTool() {
    if (global.InkSession && typeof InkSession.getEffectiveTool === 'function') return InkSession.getEffectiveTool(IME_CAPS);
    return fallbackImeBrush.tool === 'eraser' ? 'eraser' : 'pen';
  }
  function setSharedImeTool(nextTool, surfaceId) {
    if (IME_CAPS.indexOf(nextTool) < 0) return getEffectiveImeTool();
    if (global.InkSession && typeof InkSession.setTool === 'function') {
      InkSession.setTool(nextTool, { source: 'handwriting-ime', surfaceId: surfaceId || '' });
      return getEffectiveImeTool();
    }
    fallbackImeBrush.tool = nextTool; syncBrushUiAllMounted(); return fallbackImeBrush.tool;
  }
  function toggleSharedImeEraser(surfaceId) {
    if (global.InkSession && typeof InkSession.toggleEraser === 'function') {
      InkSession.toggleEraser({ source: 'handwriting-ime', surfaceId: surfaceId || '' });
      return getEffectiveImeTool();
    }
    return setSharedImeTool(fallbackImeBrush.tool === 'eraser' ? 'pen' : 'eraser', surfaceId);
  }
  function resolveImeColorHex(colorId, forceLight) {
    if (global.InkSession && typeof InkSession.resolveColorHex === 'function') return InkSession.resolveColorHex(colorId || 'ink', !!forceLight);
    return forceLight ? '#1e2b29' : (isDarkTheme() ? '#edf2ee' : '#1e2b29');
  }
  function loadPauseMs() {
    if (global.HandwritingPad && typeof HandwritingPad.loadTabletPrefs === 'function') {
      var p = HandwritingPad.loadTabletPrefs();
      if (p && typeof p.imePauseMs === 'number') return p.imePauseMs;
    }
    return 900;
  }
  function savePauseMs(ms) {
    if (global.HandwritingPad && typeof HandwritingPad.saveTabletPrefs === 'function') HandwritingPad.saveTabletPrefs({ imePauseMs: ms });
  }
  function ensureEngineStatus() {
    if (engineState.checked) return Promise.resolve(engineState);
    if (statusPromise) return statusPromise;
    if (!global.AI || typeof AI.handwritingStatus !== 'function') {
      engineState = { checked: true, available: false, recognizer: '', reason: '未连接本地服务，可点击「上屏」改用 AI 识图或键盘输入。' };
      return Promise.resolve(engineState);
    }
    statusPromise = AI.handwritingStatus().then(function (res) {
      var d = res && res.ok && res.data ? res.data : {};
      engineState = { checked: true, available: !!d.available, recognizer: String(d.recognizer || ''), reason: String(d.reason || '') };
      return engineState;
    }).catch(function () {
      engineState = { checked: true, available: false, recognizer: '', reason: '本地手写服务离线，可改用 AI 识图或键盘输入。' };
      return engineState;
    });
    return statusPromise;
  }

  /* ---------------- 几何命中与笔画绘制（优先接入 InkEngine） ---------------- */
  function getImeStrokeBBox(stroke) {
    if (!stroke) return null;
    if (global.InkEngine && typeof InkEngine.computeStrokeBBox === 'function') return InkEngine.computeStrokeBBox(stroke);
    var pts = stroke.points;
    if (!pts || !pts.length) return null;
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (var i = 0; i < pts.length; i++) {
      var px = pts[i][0], py = pts[i][1];
      if (px < minX) minX = px; if (px > maxX) maxX = px;
      if (py < minY) minY = py; if (py > maxY) maxY = py;
    }
    return { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
  }
  function strokeHitsSegment(stroke, x1, y1, x2, y2, radius) {
    if (!stroke) return false;
    if (global.InkEngine && typeof InkEngine.hitTestStroke === 'function') return InkEngine.hitTestStroke(stroke, x1, y1, x2, y2, radius || 14);
    var pts = stroke.points || [], r = (radius || 14) + (stroke.width || 2.6) * 0.6, r2 = r * r;
    for (var i = 0; i < pts.length; i++) { var dx = pts[i][0] - x2, dy = pts[i][1] - y2; if ((dx * dx + dy * dy) <= r2) return true; }
    return false;
  }
  function drawStrokeCompat(ctx, st, forceLight) {
    if (!st || !ctx) return;
    if (global.InkEngine && typeof InkEngine.drawStroke === 'function') { InkEngine.drawStroke(ctx, st, { forceLight: !!forceLight }); return; }
    var pts = st.points;
    if (!pts || !pts.length) return;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var ink = resolveImeColorHex(st.color || 'ink', !!forceLight), bw = Number(st.width) || 2.6;
    ctx.strokeStyle = ink; ctx.fillStyle = ink;
    if (pts.length === 1) { ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], bw * 0.5, 0, Math.PI * 2); ctx.fill(); }
    else {
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) ctx.quadraticCurveTo(pts[i - 1][0], pts[i - 1][1], (pts[i - 1][0] + pts[i][0]) * 0.5, (pts[i - 1][1] + pts[i][1]) * 0.5);
      ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); ctx.lineWidth = bw; ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------------- 文本框上屏与撤销兼容（优先 execCommand('insertText')） ---------------- */
  function triggerTextareaInput(ta) {
    if (!ta) return;
    try { ta.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {
      if (typeof ta.dispatchEvent === 'function') ta.dispatchEvent({ type: 'input', target: ta });
    }
  }
  function tryExecInsertRange(ta, start, end, text) {
    var d = doc();
    if (!d || typeof d.execCommand !== 'function') return false;
    try {
      if (d.activeElement !== ta && typeof ta.focus === 'function') ta.focus();
      if (typeof ta.setSelectionRange === 'function') ta.setSelectionRange(start, end);
      var before = String(ta.value || ''), expected = before.slice(0, start) + text + before.slice(end);
      if (d.execCommand('insertText', false, text) && String(ta.value || '') === expected) return true;
    } catch (e) {}
    return false;
  }
  function insertIntoTextarea(ta, text, moveCursorInsidePair) {
    if (!ta || !text) return null;
    var val = String(ta.value || '');
    var start = (typeof ta.selectionStart === 'number') ? ta.selectionStart : val.length;
    var end = (typeof ta.selectionEnd === 'number') ? ta.selectionEnd : val.length;
    var replacedText = val.slice(start, end), viaExec = tryExecInsertRange(ta, start, end, text);
    if (!viaExec) { ta.value = val.slice(0, start) + text + val.slice(end); triggerTextareaInput(ta); }
    var caret = moveCursorInsidePair ? (start + 1) : (start + text.length);
    if (typeof ta.setSelectionRange === 'function') { try { ta.setSelectionRange(caret, caret); } catch (e) {} }
    return { start: start, end: start + text.length, text: text, replacedText: replacedText, viaExec: viaExec };
  }
  function replaceRangeInTextarea(ta, start, end, oldText, newText, strictNearCaret) {
    if (!ta) return null;
    var val = String(ta.value || '');
    if (val.slice(start, end) !== oldText) {
      if (!oldText) return null;
      var lastIdx = val.lastIndexOf(oldText);
      if (lastIdx < 0) return null;
      if (strictNearCaret) {
        var caretNow = (typeof ta.selectionStart === 'number') ? ta.selectionStart : val.length;
        if (Math.abs((lastIdx + oldText.length) - caretNow) > Math.max(8, oldText.length)) return null;
      }
      start = lastIdx; end = lastIdx + oldText.length;
    }
    if (!tryExecInsertRange(ta, start, end, newText)) { ta.value = val.slice(0, start) + newText + val.slice(end); triggerTextareaInput(ta); }
    var nextEnd = start + newText.length;
    if (typeof ta.setSelectionRange === 'function') { try { ta.setSelectionRange(nextEnd, nextEnd); } catch (e) {} }
    return { start: start, end: nextEnd, text: newText };
  }
  function backspaceTextarea(ta) {
    if (!ta) return false;
    var val = String(ta.value || '');
    if (!val.length) return false;
    var start = (typeof ta.selectionStart === 'number') ? ta.selectionStart : val.length;
    var end = (typeof ta.selectionEnd === 'number') ? ta.selectionEnd : val.length;
    if (start !== end) {
      if (!tryExecInsertRange(ta, start, end, '')) { ta.value = val.slice(0, start) + val.slice(end); triggerTextareaInput(ta); }
      if (typeof ta.setSelectionRange === 'function') { try { ta.setSelectionRange(start, start); } catch (e) {} }
      return true;
    }
    if (start > 0) {
      if (!tryExecInsertRange(ta, start - 1, start, '')) { ta.value = val.slice(0, start - 1) + val.slice(start); triggerTextareaInput(ta); }
      if (typeof ta.setSelectionRange === 'function') { try { ta.setSelectionRange(start - 1, start - 1); } catch (e) {} }
      return true;
    }
    return false;
  }

  /* ---------------- 实例生命周期与活跃表面管理 ---------------- */
  function pruneMounted() {
    var kept = [];
    for (var i = 0; i < mountedImes.length; i++) {
      var inst = mountedImes[i];
      if (!inst) continue;
      if (inst.el && inst.el.isConnected === false) {
        if (typeof inst._cleanupDisconnected === 'function') { try { inst._cleanupDisconnected(); } catch (e) {} }
        continue;
      }
      kept.push(inst);
    }
    mountedImes = kept;
    if (activeIme && activeIme.el && activeIme.el.isConnected === false) activeIme = null;
  }
  function syncBrushUiAllMounted() {
    pruneMounted();
    for (var i = 0; i < mountedImes.length; i++) if (mountedImes[i] && typeof mountedImes[i]._syncBrushUi === 'function') mountedImes[i]._syncBrushUi();
  }
  function setActiveIme(inst) {
    activeIme = inst || null;
    if (inst && global.InkSession && typeof InkSession.setActiveSurface === 'function' && inst.surfaceId) InkSession.setActiveSurface(inst.surfaceId, 'hw-ime', inst.el);
    if (inst && global.TabletMode && typeof global.TabletMode.markSurface === 'function') global.TabletMode.markSurface('ime', inst);
  }
  function getForTarget(targetEl) {
    if (!targetEl) return null;
    pruneMounted();
    for (var i = mountedImes.length - 1; i >= 0; i--) {
      if (mountedImes[i] && mountedImes[i].isOpen && mountedImes[i].isOpen() && typeof mountedImes[i]._getTargetEl === 'function' && mountedImes[i]._getTargetEl() === targetEl) return mountedImes[i];
    }
    return null;
  }
  function getBySurfaceId(surfaceId) {
    if (!surfaceId) return null;
    pruneMounted();
    var sid = String(surfaceId);
    for (var i = 0; i < mountedImes.length; i++) if (mountedImes[i] && mountedImes[i].surfaceId === sid) return mountedImes[i];
    return null;
  }
  function getActiveIme() {
    pruneMounted();
    for (var w = mountedImes.length - 1; w >= 0; w--) if (mountedImes[w] && mountedImes[w].isOpen && mountedImes[w].isOpen() && mountedImes[w].isWide && mountedImes[w].isWide()) return mountedImes[w];
    var prioritySelectors = ['#doubtCapturePopover', '#doubtDetailPopover', '.study-assist-panel'];
    for (var s = 0; s < prioritySelectors.length; s++) {
      for (var p = mountedImes.length - 1; p >= 0; p--) {
        var cand = mountedImes[p];
        if (!cand || !cand.el || !cand.isOpen || !cand.isOpen()) continue;
        var host = cand.el.closest ? cand.el.closest(prioritySelectors[s]) : null;
        if (host && !host.hidden) return cand;
      }
    }
    var d = doc();
    if (d && d.activeElement) { var byFocus = getForTarget(d.activeElement); if (byFocus) return byFocus; }
    if (activeIme && activeIme.el && activeIme.el.isConnected !== false) return activeIme;
    for (var i = mountedImes.length - 1; i >= 0; i--) if (mountedImes[i] && mountedImes[i].isOpen && mountedImes[i].isOpen()) return mountedImes[i];
    return mountedImes[0] || null;
  }
  function collapseWideIfAny() {
    pruneMounted();
    var collapsed = false;
    for (var i = 0; i < mountedImes.length; i++) {
      if (mountedImes[i] && typeof mountedImes[i].isWide === 'function' && mountedImes[i].isWide()) { mountedImes[i].setWide(false); collapsed = true; }
    }
    return collapsed;
  }

  /* ---------------- 核心组件：HandwritingIME.create(opts) ---------------- */
  function create(opts) {
    opts = opts || {};
    var variant = opts.variant === 'compact' ? 'compact' : (opts.variant === 'short' ? 'short' : 'essay');
    var surfaceId = 'hw-ime:' + variant + '#' + (++imeSurfaceSeq);
    var minimalChrome = !!opts.minimalChrome, allowWide = !!opts.allowWide;
    var autoGrow = opts.autoGrow !== undefined ? !!opts.autoGrow : (variant === 'compact');
    var getTarget = typeof opts.getTarget === 'function' ? opts.getTarget : function () { return opts.target || null; };
    var defaultOpen = opts.defaultOpen !== undefined ? !!opts.defaultOpen : (global.HandwritingPad && typeof HandwritingPad.getGlobalMode === 'function' ? HandwritingPad.getGlobalMode() === 'handwrite' : true);

    var open = defaultOpen, wideMode = false, wideAnchorEl = null;
    var strokes = [], undoStack = [], redoStack = [], commitUndoStack = [], commitRedoStack = [];
    var activePointerId = null, pointerMode = '', activeStroke = null, eraseSnapshot = null, eraseChanged = false, lastErasePt = null, rectCache = null;

    var canvasW = variant === 'compact' ? 380 : 640;
    var rowHeight = Number(opts.rowHeight) >= 44 ? Math.round(Number(opts.rowHeight)) : (variant === 'essay' ? 84 : (variant === 'compact' ? 66 : 72));
    var baseCanvasH = Number(opts.canvasHeight) > 60 ? Math.round(Number(opts.canvasHeight)) : (variant === 'essay' ? 168 : (variant === 'compact' ? (rowHeight * 3) : 144));
    var maxCanvasH = autoGrow ? Math.max(baseCanvasH, Math.min(396, baseCanvasH + rowHeight * 2)) : baseCanvasH;
    var canvasH = baseCanvasH, dpr = 1, lastThemeTag = '', staticDirty = true, sizedOnce = false, hasPlaceholder = false, destroyed = false;

    var pauseMs = typeof opts.defaultPauseMs === 'number' ? opts.defaultPauseMs : loadPauseMs();
    var previewTimer = null, commitTimer = null, progressAnim = null, progressRaf1 = 0, progressRaf2 = 0, candRenderRaf = 0, lastCandRenderKey = '';
    var reqSeq = 0, inkRev = 0, recognizing = false, liveCandidates = [], liveCandRev = -1, liveCandStrokeCount = 0, lastCommitted = null;
    var pointerCtrl = null, renderer = null;

    function isInteracting() { return !!((pointerCtrl && pointerCtrl.isActive && pointerCtrl.isActive()) || activePointerId !== null || activeStroke); }
    function canUndo() { return undoStack.length > 0 || (strokes.length === 0 && commitUndoStack.length > 0); }
    function canRedo() { return redoStack.length > 0 || (strokes.length === 0 && commitRedoStack.length > 0); }
    function invalidateRecognition() { inkRev += 1; reqSeq += 1; recognizing = false; liveCandidates = []; liveCandRev = -1; liveCandStrokeCount = 0; }

    var rootEl = h('div.hw-ime-root.is-' + variant + (minimalChrome ? '.is-minimal' : ''), { 'data-ink-surface-id': surfaceId, 'data-ime-id': surfaceId });
    var statusBadgeEl = h('span.hw-ime-status', { text: '正在探测本机离线手写引擎…' });
    var candBarEl = h('div.hw-ime-cands', { role: 'listbox', 'aria-label': '手写识别候选词' });
    var progressBarEl = h('div.hw-ime-progress-fill');

    /* 活层画布放前、静态画布放后（视觉由 z-index 保证活层在上），确保 querySelector('canvas') 精准命中交互层 */
    var canvasEl = h('canvas.hw-ime-canvas.ink-layer-live', { 'aria-label': variant === 'essay' ? '高考作文随手写输入板' : '手写输入板', 'data-hw-canvas': '1', 'data-ink-canvas': '1' });
    var staticCanvasEl = h('canvas.hw-ime-canvas-static.ink-layer-static', { 'aria-hidden': 'true' });
    var canvasWrapEl = h('div.hw-ime-canvas-wrap.ink-dual-stage', { 'data-ink-canvas': '1' }, [canvasEl, staticCanvasEl]);
    var initHCss = canvasH + 'px';
    canvasWrapEl.style.height = initHCss; canvasEl.style.height = initHCss; staticCanvasEl.style.height = initHCss;
    if (global.InkEngine && typeof InkEngine.createDualCanvasRenderer === 'function') {
      renderer = InkEngine.createDualCanvasRenderer(staticCanvasEl, canvasEl, { width: canvasW, height: canvasH, dpr: 1, forceLight: false });
    }
    var stageWrapEl = h('div.hw-ime-stage', [canvasWrapEl, h('div.hw-ime-progress-track', [progressBarEl])]);
    var attachInkBtn = null, wideBtn = null, wideSendBtn = null, undoMiniBtn = null, clearMiniBtn = null, commitMiniBtn = null;

    /* ---------------- 零强制回流进度条驱动（Web Animations API + 双 rAF transform） ---------------- */
    function cancelProgressAnim() {
      if (progressRaf1 && typeof global.cancelAnimationFrame === 'function') global.cancelAnimationFrame(progressRaf1);
      if (progressRaf2 && typeof global.cancelAnimationFrame === 'function') global.cancelAnimationFrame(progressRaf2);
      progressRaf1 = 0; progressRaf2 = 0;
      if (progressAnim) { try { progressAnim.cancel(); } catch (e) {} progressAnim = null; }
      if (progressBarEl && progressBarEl.style) { progressBarEl.style.transition = ''; progressBarEl.style.transform = 'scaleX(0)'; }
    }
    function startProgressAnim(ms) {
      cancelProgressAnim();
      if (!progressBarEl || !(ms > 0)) return;
      if (typeof progressBarEl.animate === 'function') {
        try { progressAnim = progressBarEl.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ms, easing: 'linear', fill: 'forwards' }); return; } catch (e) {}
      }
      progressBarEl.style.transition = 'none'; progressBarEl.style.transform = 'scaleX(0)';
      if (typeof global.requestAnimationFrame === 'function') {
        var f1 = false;
        var id1 = global.requestAnimationFrame(function () {
          f1 = true; progressRaf1 = 0;
          var f2 = false;
          var id2 = global.requestAnimationFrame(function () {
            f2 = true; progressRaf2 = 0;
            if (destroyed || !progressBarEl || rootEl.isConnected === false) return;
            progressBarEl.style.transition = 'transform ' + ms + 'ms linear'; progressBarEl.style.transform = 'scaleX(1)';
          });
          if (!f2 && id2) progressRaf2 = id2;
        });
        if (!f1 && id1) progressRaf1 = id1;
      }
    }
    function clearTimers() {
      if (previewTimer) { global.clearTimeout(previewTimer); previewTimer = null; }
      if (commitTimer) { global.clearTimeout(commitTimer); commitTimer = null; }
      cancelProgressAnim();
    }
    function updateStatusBadge(customMsg) {
      if (customMsg) { statusBadgeEl.textContent = customMsg; return; }
      statusBadgeEl.textContent = engineState.available ? (pauseMs > 0 ? ('离线 · ' + (pauseMs / 1000).toFixed(1) + 's') : '离线 · 手动') : 'AI 上屏';
    }
    function syncBrushUi() {
      var isEr = getEffectiveImeTool() === 'eraser';
      if (eraserBtn && eraserBtn.classList) { eraserBtn.classList.toggle('is-active', isEr); eraserBtn.setAttribute('aria-pressed', isEr ? 'true' : 'false'); }
      if (canvasEl && canvasEl.classList) canvasEl.classList.toggle('is-eraser', isEr);
      if (!isEr) hideImeEraserRing(canvasEl);
    }
    function toggleHiddenAttr(el, hide) {
      if (!el) return;
      el.hidden = !!hide;
      if (el.setAttribute) { if (hide) el.setAttribute('hidden', ''); else el.removeAttribute('hidden'); }
    }
    function syncMicroControls() {
      var hasInkNow = strokes.length > 0;
      if (attachInkBtn && minimalChrome) toggleHiddenAttr(attachInkBtn, !hasInkNow);
      if (undoMiniBtn) undoMiniBtn.disabled = !canUndo();
      if (clearMiniBtn) clearMiniBtn.disabled = !hasInkNow;
      if (commitMiniBtn) commitMiniBtn.disabled = !hasInkNow;
      if (wideSendBtn) toggleHiddenAttr(wideSendBtn, !wideMode);
    }

    function renderCandidates(force) {
      if (candRenderRaf && typeof global.cancelAnimationFrame === 'function') { global.cancelAnimationFrame(candRenderRaf); candRenderRaf = 0; }
      syncMicroControls();
      var key = strokes.length > 0
        ? ('ink:' + (liveCandidates.length && liveCandRev === inkRev ? liveCandidates.join('|') : (recognizing ? 'rec' : 'wait:' + (engineState.available ? '1' : '0'))))
        : (lastCommitted && Array.isArray(lastCommitted.candidates) && lastCommitted.candidates.length > 1
            ? ('recent:' + lastCommitted.text + ':' + lastCommitted.candidates.join('|')) : ('idle:' + (minimalChrome ? 'min' : 'full')));
      if (!force && key === lastCandRenderKey) return;
      lastCandRenderKey = key;

      UI.clear(candBarEl);
      if (strokes.length > 0) {
        toggleHiddenAttr(candBarEl, false);
        if (liveCandidates.length && liveCandRev === inkRev) {
          if (!minimalChrome) candBarEl.appendChild(h('span.hw-ime-cand-tag', { text: '识别预览' }));
          liveCandidates.slice(0, minimalChrome ? 4 : 6).forEach(function (cand, idx) {
            candBarEl.appendChild(h('button.hw-ime-cand-btn' + (idx === 0 ? '.is-top' : ''), {
              type: 'button', text: cand, title: '点击立刻上屏「' + cand + '」',
              onclick: function () { if (liveCandRev === inkRev && !isInteracting()) commitTextNow(cand, liveCandidates.slice(), liveCandStrokeCount); }
            }));
          });
        } else {
          candBarEl.appendChild(h('span.hw-ime-cand-placeholder', { text: recognizing ? '识别中…' : (engineState.available ? '继续连写，支持换行…' : '写完后点击「上屏」或直接发送') }));
        }
        return;
      }
      if (lastCommitted && Array.isArray(lastCommitted.candidates) && lastCommitted.candidates.length > 1) {
        toggleHiddenAttr(candBarEl, false);
        candBarEl.appendChild(h('span.hw-ime-cand-tag.is-recent', { text: '纠错' }));
        lastCommitted.candidates.slice(0, minimalChrome ? 4 : 6).forEach(function (cand) {
          var isCur = cand === lastCommitted.text;
          candBarEl.appendChild(h('button.hw-ime-cand-btn' + (isCur ? '.is-selected' : ''), {
            type: 'button', text: cand,
            title: isCur ? '当前已上屏内容' : ('将刚上屏的「' + lastCommitted.text + '」替换为「' + cand + '」'),
            onclick: function () {
              if (isCur) return;
              var next = replaceRangeInTextarea(getTarget(), lastCommitted.start, lastCommitted.end, lastCommitted.text, cand, false);
              if (next) {
                if (commitUndoStack.length) {
                  var topU = commitUndoStack[commitUndoStack.length - 1];
                  if (topU && topU.text === lastCommitted.text && topU.start === lastCommitted.start) { topU.start = next.start; topU.end = next.end; topU.text = next.text; }
                }
                lastCommitted.start = next.start; lastCommitted.end = next.end; lastCommitted.text = next.text;
                renderCandidates(true);
                if (typeof opts.onAfterInsert === 'function') opts.onAfterInsert(cand);
              }
            }
          }));
        });
        return;
      }
      if (minimalChrome) { toggleHiddenAttr(candBarEl, true); return; }
      toggleHiddenAttr(candBarEl, false);
      candBarEl.appendChild(h('span.hw-ime-cand-placeholder', {
        text: opts.placeholder || (variant === 'essay' ? '整句连写，停笔自动落入稿纸' : (variant === 'compact' ? '直接连写整句，支持多行书写' : '提笔连写，停笔自动填入作答框'))
      }));
    }
    function scheduleCandidatesRender() {
      if (candRenderRaf) return;
      if (typeof global.requestAnimationFrame === 'function') {
        var fired = false;
        var id = global.requestAnimationFrame(function () { fired = true; candRenderRaf = 0; if (!destroyed && rootEl.isConnected !== false) renderCandidates(false); });
        if (!fired && id) candRenderRaf = id;
      } else renderCandidates(false);
    }

    /* ---------------- 双层增量渲染（staticCanvasEl + canvasEl） ---------------- */
    function drawImeGuideLines(hidePlaceholder) {
      return function (ctx, w, hVal) {
        var dark = isDarkTheme();
        ctx.fillStyle = dark ? '#141e1f' : '#fdfaf2'; ctx.fillRect(0, 0, w, hVal);
        ctx.strokeStyle = dark ? 'rgba(122, 184, 163, 0.13)' : 'rgba(28, 120, 102, 0.13)'; ctx.lineWidth = 1;
        if (typeof ctx.setLineDash === 'function') ctx.setLineDash([4, 6]);
        var step = Math.max(44, rowHeight);
        for (var y = step; y < hVal - 12; y += step) { ctx.beginPath(); ctx.moveTo(14, y + 0.5); ctx.lineTo(w - 14, y + 0.5); ctx.stroke(); }
        if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
        var showPh = !hidePlaceholder && minimalChrome && !strokes.length && !activeStroke;
        hasPlaceholder = showPh;
        if (showPh && typeof ctx.fillText === 'function') {
          ctx.save();
          ctx.fillStyle = dark ? 'rgba(122, 184, 163, 0.28)' : 'rgba(42, 74, 66, 0.28)';
          ctx.font = '13px "Microsoft YaHei", "PingFang SC", sans-serif';
          ctx.fillText(opts.canvasPlaceholder || '直接连写整句，支持多行书写', 16, Math.round(step * 0.62));
          ctx.restore();
        }
      };
    }
    function redrawStatic(hidePlaceholder) {
      var bgFn = drawImeGuideLines(!!hidePlaceholder);
      if (renderer) { renderer.redrawStatic(strokes, bgFn); staticDirty = false; lastThemeTag = isDarkTheme() ? '1' : '0'; return; }
      var sctx = staticCanvasEl.getContext ? staticCanvasEl.getContext('2d') : null;
      if (!sctx) return;
      sctx.save(); sctx.setTransform(dpr, 0, 0, dpr, 0, 0); bgFn(sctx, canvasW, canvasH);
      for (var i = 0; i < strokes.length; i++) drawStrokeCompat(sctx, strokes[i], false);
      sctx.restore(); staticDirty = false; lastThemeTag = isDarkTheme() ? '1' : '0';
    }
    function appendSingleStrokeToStatic(st) {
      if (!st) return;
      if (staticDirty) { redrawStatic(true); return; }
      var sctx = staticCanvasEl.getContext ? staticCanvasEl.getContext('2d') : null;
      if (!sctx) { staticDirty = true; return; }
      sctx.save(); sctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawStrokeCompat(sctx, st, false); sctx.restore();
    }
    function redraw(skipResize) {
      if (!open || !canvasEl) return;
      var rect = stageWrapEl && stageWrapEl.getBoundingClientRect ? stageWrapEl.getBoundingClientRect() : null;
      var w = rect && rect.width >= 160 ? Math.round(rect.width) : canvasW;
      var curDpr = Math.min(2, Number(global.devicePixelRatio) || 1);
      var targetW = Math.round(w * curDpr), targetH = Math.round(canvasH * curDpr), hCss = canvasH + 'px';
      if (canvasWrapEl.style.height !== hCss) canvasWrapEl.style.height = hCss;
      if (canvasEl.style.height !== hCss) canvasEl.style.height = hCss;
      if (staticCanvasEl.style.height !== hCss) staticCanvasEl.style.height = hCss;
      var dimChanged = !skipResize || !sizedOnce || staticCanvasEl.width !== targetW || staticCanvasEl.height !== targetH || canvasW !== w || dpr !== curDpr;
      if (dimChanged) {
        canvasW = w; dpr = curDpr;
        if (renderer) renderer.resize(canvasW, canvasH, dpr);
        else { staticCanvasEl.width = targetW; staticCanvasEl.height = targetH; canvasEl.width = targetW; canvasEl.height = targetH; }
        staticDirty = true;
      }
      if (staticDirty || lastThemeTag !== (isDarkTheme() ? '1' : '0')) redrawStatic(false);
      if (renderer && !activeStroke) renderer.clearLive(true);
      sizedOnce = true;
    }
    function exportCanvasForAiFallback() {
      var d = doc();
      if (!d || typeof d.createElement !== 'function' || !strokes.length) return '';
      var out = d.createElement('canvas');
      out.width = Math.max(320, Math.round(canvasW * 1.4)); out.height = Math.max(120, Math.round(canvasH * 1.4));
      try {
        var ctx = out.getContext ? out.getContext('2d') : null;
        if (!ctx) return '';
        ctx.setTransform(1.4, 0, 0, 1.4, 0, 0); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvasW, canvasH);
        for (var i = 0; i < strokes.length; i++) drawStrokeCompat(ctx, strokes[i], true);
        return out.toDataURL('image/png');
      } catch (e) { return ''; } finally { out.width = 0; out.height = 0; }
    }

    /* ---------------- 识别与上屏（保留最近上屏撤销记录） ---------------- */
    function pushCommitUndo(ta, ins, prevLast) {
      if (!ta || !ins || !ins.text) return;
      commitUndoStack.push({ target: ta, start: ins.start, end: ins.end, text: ins.text, replacedText: ins.replacedText || '', prevLastCommitted: prevLast ? cloneJson(prevLast) : null });
      if (commitUndoStack.length > MAX_COMMIT_UNDO) commitUndoStack.shift();
      commitRedoStack = [];
    }
    function commitTextNow(text, cands, committedCount) {
      clearTimers();
      var clean = String(text || '').trim(), ta = getTarget();
      if (clean && ta) {
        var prevLast = lastCommitted, ins = insertIntoTextarea(ta, clean, false);
        if (ins) {
          pushCommitUndo(ta, ins, prevLast);
          lastCommitted = { start: ins.start, end: ins.end, text: ins.text, candidates: Array.isArray(cands) && cands.length ? cands : [clean] };
          setActiveIme(instance);
          if (typeof opts.onAfterInsert === 'function') opts.onAfterInsert(clean);
        }
      }
      strokes = (typeof committedCount === 'number' && committedCount > 0 && committedCount < strokes.length) ? strokes.slice(committedCount) : [];
      undoStack = []; redoStack = [];
      if (!strokes.length && canvasH !== baseCanvasH) canvasH = baseCanvasH;
      staticDirty = true; invalidateRecognition(); redraw(false); renderCandidates(true);
      if (strokes.length) scheduleAutoCommit();
    }
    function runRecognize(autoCommit) {
      if (!strokes.length) return Promise.resolve('');
      var mySeq = ++reqSeq, myInkRev = inkRev, myStrokeCount = strokes.length;
      var snapStrokes = strokes.map(function (st) { return (st.points || []).map(function (p) { return [p[0], p[1]]; }); });
      recognizing = true; renderCandidates(false);
      return ensureEngineStatus().then(function (st) {
        if (mySeq !== reqSeq || myInkRev !== inkRev || rootEl.isConnected === false) return '';
        if (st.available && global.AI && typeof AI.recognizeOfflineInk === 'function') {
          return AI.recognizeOfflineInk(snapStrokes, { lang: 'zh-CN', maxAlternates: 6, lineHeight: rowHeight }).then(function (res) {
            if (mySeq !== reqSeq || myInkRev !== inkRev || rootEl.isConnected === false) return '';
            recognizing = false;
            if (res && res.ok && res.data) {
              var top = String(res.data.text || '').trim();
              var cands = Array.isArray(res.data.candidates) && res.data.candidates.length ? res.data.candidates : (top ? [top] : []);
              liveCandidates = cands; liveCandRev = myInkRev; liveCandStrokeCount = myStrokeCount;
              if (autoCommit && top && open && !isInteracting()) { commitTextNow(top, cands, myStrokeCount); return top; }
              renderCandidates(true); return top;
            }
            renderCandidates(false); return '';
          });
        }
        if (!autoCommit) { recognizing = false; renderCandidates(false); return ''; }
        if (global.AI && typeof AI.recognizeHandwriting === 'function') {
          var img = exportCanvasForAiFallback();
          if (!img) { recognizing = false; renderCandidates(false); return ''; }
          return AI.recognizeHandwriting({ imageDataUrl: img, subject: 'chinese', questionType: 'open' }).then(function (res) {
            if (mySeq !== reqSeq || myInkRev !== inkRev || rootEl.isConnected === false) return '';
            recognizing = false;
            if (res && res.ok && res.data && res.data.text && open && !isInteracting()) { commitTextNow(res.data.text, [res.data.text], myStrokeCount); return res.data.text; }
            if (open && global.UI && UI.toast) UI.toast((res && res.error && res.error.message) || '手写识字失败，请重试');
            renderCandidates(false); return '';
          });
        }
        recognizing = false; renderCandidates(false); return '';
      }).catch(function () {
        if (mySeq === reqSeq && myInkRev === inkRev) { recognizing = false; if (rootEl.isConnected !== false) renderCandidates(false); }
        return '';
      });
    }
    function scheduleAutoCommit() {
      clearTimers();
      if (!strokes.length) { liveCandidates = []; renderCandidates(false); return; }
      if (engineState.available) previewTimer = global.setTimeout(function () { previewTimer = null; runRecognize(false); }, 120);
      if (pauseMs > 0 && engineState.available) {
        startProgressAnim(pauseMs);
        commitTimer = global.setTimeout(function () {
          commitTimer = null;
          if (!open || rootEl.isConnected === false || !strokes.length || isInteracting()) return;
          if (liveCandidates.length && liveCandRev === inkRev) commitTextNow(liveCandidates[0], liveCandidates.slice(), liveCandStrokeCount);
          else runRecognize(true);
        }, pauseMs);
      }
    }
    function finishImeInput() {
      if (pointerCtrl && pointerCtrl.isActive()) pointerCtrl.forceEnd('finish');
    }
    function commitNow() {
      finishImeInput();
      if (!strokes.length || isInteracting()) return Promise.resolve(false);
      clearTimers();
      if (liveCandidates.length && liveCandRev === inkRev) { commitTextNow(liveCandidates[0], liveCandidates.slice(), liveCandStrokeCount); return Promise.resolve(true); }
      return runRecognize(true).then(function (t) { return !!t; });
    }
    function insertPunctOrNewline(str) {
      finishImeInput();
      var p = strokes.length ? commitNow() : Promise.resolve();
      return p.then(function () {
        var ta = getTarget();
        if (!ta) return;
        var prevLast = lastCommitted, ins = insertIntoTextarea(ta, str, str === '“”');
        if (ins) pushCommitUndo(ta, ins, prevLast);
        lastCommitted = null; renderCandidates(true);
        if (typeof opts.onAfterInsert === 'function') opts.onAfterInsert(str);
      });
    }

    /* ---------------- 撤销 / 重做（先撤当前笔画，笔画空时撤回刚上屏文字段） ---------------- */
    function undo() {
      finishImeInput(); clearTimers();
      if (undoStack.length > 0) {
        redoStack.push(strokes.slice()); strokes = undoStack.pop(); staticDirty = true; invalidateRecognition(); redraw(false);
        if (strokes.length) scheduleAutoCommit(); else renderCandidates(true);
        return true;
      }
      if (strokes.length === 0 && commitUndoStack.length > 0) {
        var entry = commitUndoStack.pop();
        var ta = (entry.target && entry.target.isConnected !== false) ? entry.target : getTarget();
        if (ta && replaceRangeInTextarea(ta, entry.start, entry.end, entry.text, entry.replacedText || '', true)) {
          commitRedoStack.push(entry); if (commitRedoStack.length > MAX_COMMIT_UNDO) commitRedoStack.shift();
          lastCommitted = entry.prevLastCommitted || null; renderCandidates(true);
          if (typeof opts.onAfterInsert === 'function') opts.onAfterInsert('');
          return true;
        }
      }
      syncMicroControls();
      return false;
    }
    function redo() {
      finishImeInput(); clearTimers();
      if (redoStack.length > 0) {
        undoStack.push(strokes.slice()); strokes = redoStack.pop(); staticDirty = true; invalidateRecognition(); redraw(false);
        if (strokes.length) scheduleAutoCommit(); else renderCandidates(true);
        return true;
      }
      if (strokes.length === 0 && commitRedoStack.length > 0) {
        var entry = commitRedoStack.pop();
        var ta = (entry.target && entry.target.isConnected !== false) ? entry.target : getTarget();
        var rep = ta ? replaceRangeInTextarea(ta, entry.start, entry.start + (entry.replacedText || '').length, entry.replacedText || '', entry.text, false) : null;
        if (rep) {
          pushCommitUndo(ta, { start: rep.start, end: rep.end, text: entry.text, replacedText: entry.replacedText || '' }, lastCommitted);
          lastCommitted = null; renderCandidates(true);
          if (typeof opts.onAfterInsert === 'function') opts.onAfterInsert(entry.text);
          return true;
        }
      }
      syncMicroControls();
      return false;
    }
    function clearPad() {
      finishImeInput(); clearTimers(); invalidateRecognition();
      if (!strokes.length) return false;
      undoStack.push(strokes.slice()); if (undoStack.length > MAX_STROKE_UNDO) undoStack.shift();
      redoStack = []; strokes = [];
      if (canvasH !== baseCanvasH) canvasH = baseCanvasH;
      staticDirty = true; liveCandidates = []; redraw(false); renderCandidates(true);
      return true;
    }
    function setWide(nextWide) {
      if (!allowWide) return false;
      var target = !!nextWide;
      if (wideMode === target) return wideMode;
      var d = doc();
      wideMode = target;
      if (wideMode) {
        if (d && d.body && rootEl.parentNode && rootEl.parentNode !== d.body) {
          wideAnchorEl = h('div.hw-ime-wide-anchor', { hidden: true, 'aria-hidden': 'true' });
          if (typeof rootEl.parentNode.insertBefore === 'function') rootEl.parentNode.insertBefore(wideAnchorEl, rootEl);
          d.body.appendChild(rootEl);
        }
        if (global.InkSession && typeof InkSession.pushModal === 'function') InkSession.pushModal('hw-ime-wide', { suspendNav: false, surfaceId: surfaceId });
      } else {
        if (wideAnchorEl && wideAnchorEl.parentNode) {
          if (typeof wideAnchorEl.parentNode.insertBefore === 'function') wideAnchorEl.parentNode.insertBefore(rootEl, wideAnchorEl);
          if (typeof wideAnchorEl.parentNode.removeChild === 'function') wideAnchorEl.parentNode.removeChild(wideAnchorEl);
        }
        wideAnchorEl = null;
        if (global.InkSession && typeof InkSession.popModal === 'function') InkSession.popModal('hw-ime-wide');
      }
      rootEl.classList.toggle('is-wide', wideMode);
      if (wideBtn) {
        wideBtn.classList.toggle('is-active', wideMode);
        wideBtn.textContent = wideMode ? '收窄' : '宽写';
        wideBtn.title = wideMode ? '收起宽幅手写区（ESC）' : '展开宽幅手写区，方便整句连写';
      }
      syncMicroControls();
      if (open) {
        staticDirty = true;
        if (typeof global.requestAnimationFrame === 'function') global.requestAnimationFrame(function () { if (open && rootEl.isConnected !== false) redraw(false); });
        else redraw(false);
      }
      return wideMode;
    }
    function setTool(nextTool) { var res = setSharedImeTool(nextTool, surfaceId); syncBrushUi(); return res; }
    function toggleEraser() { var res = toggleSharedImeEraser(surfaceId); syncBrushUi(); return res; }

    /* ---------------- 指针采集与擦除（接入 InkEngine.createPointerController） ---------------- */
    function resolvedImeEraserRadius(r) {
      if (global.InkSession && typeof InkSession.resolveEraserRadius === 'function') return InkSession.resolveEraserRadius(r);
      var n = Number(r);
      if (!isFinite(n) || n <= 0) n = Number(getSharedBrush().eraserRadius) || 14;
      return Math.max(6, Math.min(44, Math.round(n)));
    }
    var erasedBounds = null;
    function eraseSegment(x1, y1, x2, y2, radius) {
      if (!strokes.length) return false;
      var er = resolvedImeEraserRadius(radius), kept = null;
      for (var i = 0; i < strokes.length; i++) {
        if (strokeHitsSegment(strokes[i], x1, y1, x2, y2, er)) {
          if (!kept) kept = strokes.slice(0, i);
          if (renderer && renderer.redrawRegion && global.InkEngine && InkEngine.mergeDirtyRects) {
            erasedBounds = InkEngine.mergeDirtyRects(erasedBounds, InkEngine.getCachedStrokeBBox(strokes[i]));
          }
        } else if (kept) kept.push(strokes[i]);
      }
      if (!kept) return false;
      strokes = kept; eraseChanged = true;
      return true;
    }
    function redrawErased() {
      var region = erasedBounds; erasedBounds = null;
      if (!region || staticDirty || !strokes.length ||
          !renderer.redrawRegion(strokes, region, drawImeGuideLines(true))) redrawStatic(false);
    }
    function formatPenPoint(pt, isPen) { return isPen ? [round1(pt.x), round1(pt.y), round4(pt.p)] : [round1(pt.x), round1(pt.y)]; }
    function commitImeStroke(committed) {
      if (!committed) return;
      undoStack.push(strokes.slice()); if (undoStack.length > MAX_STROKE_UNDO) undoStack.shift();
      redoStack = []; strokes.push(committed); invalidateRecognition();
      var grew = false;
      if (autoGrow && canvasH < maxCanvasH) {
        var sb = getImeStrokeBBox(committed);
        if (sb && sb.maxY > canvasH - rowHeight * 0.72) { canvasH = Math.min(maxCanvasH, canvasH + rowHeight); staticDirty = true; grew = true; }
      }
      if (grew) { redraw(false); if (stageWrapEl && stageWrapEl.scrollHeight) stageWrapEl.scrollTop = stageWrapEl.scrollHeight; }
      else appendSingleStrokeToStatic(committed);
      syncMicroControls(); scheduleAutoCommit();
    }

    function showImeEraserRing(cx, cy, pressed, rad, owner) {
      if (global.InkSession && typeof InkSession.showEraserRing === 'function') {
        InkSession.showEraserRing(cx, cy, pressed, resolvedImeEraserRadius(rad), owner !== undefined ? owner : canvasEl);
      }
    }
    function hideImeEraserRing(owner) {
      if (global.InkSession && typeof InkSession.hideEraserRing === 'function') InkSession.hideEraserRing(owner);
    }
    canvasEl.addEventListener('contextmenu', function (e) { if (e && e.preventDefault) e.preventDefault(); });
    canvasEl.addEventListener('pointermove', function (e) {
      if (!e || !open || destroyed || isInteracting() || e.buttons) return;
      if (getEffectiveImeTool() === 'eraser' && e.clientX != null && e.clientY != null) {
        showImeEraserRing(e.clientX, e.clientY, false, getSharedBrush().eraserRadius, canvasEl);
      }
    });
    canvasEl.addEventListener('pointerleave', function () {
      if (!isInteracting()) hideImeEraserRing(canvasEl);
    });
    if (global.InkEngine && typeof InkEngine.createPointerController === 'function' && renderer) {
      pointerCtrl = InkEngine.createPointerController(canvasEl, {
        minDistPx: 1.0, capture: true, preventDefault: true, getTool: getEffectiveImeTool, classroom: true,
        resolveMode: function (e, hwFlags) {
          if (!open || destroyed) return null;
          var isTempEr = !!(hwFlags.isTailEraser || hwFlags.isTempBarrel);
          if (!hwFlags.resume && !isTempEr && e.button != null && e.button !== 0) return null;
          var effTool = getEffectiveImeTool(), br = getSharedBrush(), isEr = isTempEr || effTool === 'eraser';
          return {
            mode: isEr ? 'erase' : 'draw', tool: isEr ? 'eraser' : 'pen', color: br.color || 'ink',
            size: Math.max(1.4, Math.min(10, Number(br.sizeWidth) || 2.6)),
            eraserRadius: Number(br.eraserRadius) || 14,
            isTempBarrel: !!hwFlags.isTempBarrel, isTailEraser: !!hwFlags.isTailEraser
          };
        },
        onStart: function (pt, session, e) {
          if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
          setActiveIme(instance); clearTimers(); invalidateRecognition(); scheduleCandidatesRender();
          if (!sizedOnce || !canvasEl.width || !staticCanvasEl.width) redraw(false);
          if (session.mode === 'erase') {
            eraseSnapshot = strokes.slice(); eraseChanged = false; lastErasePt = pt;
            if (eraseSegment(pt.x, pt.y, pt.x, pt.y, session.eraserRadius)) redrawErased();
            showImeEraserRing(pt.clientX, pt.clientY, true, session.eraserRadius);
            return;
          }
          if (hasPlaceholder) redrawStatic(true);
          activeStroke = { tool: 'pen', color: session.color || 'ink', width: session.size, points: [formatPenPoint(pt, session.pointerType === 'pen')] };
          renderer.beginStroke(activeStroke);
        },
        onFlush: function (points, session) {
          if (!points || !points.length) return;
          if (session.mode === 'erase') {
            var anyHit = false;
            for (var i = 0; i < points.length; i++) {
              var prevEr = lastErasePt || points[i];
              if (eraseSegment(prevEr.x, prevEr.y, points[i].x, points[i].y, session.eraserRadius)) anyHit = true;
              lastErasePt = points[i];
            }
            if (anyHit) redrawErased();
            var lpEr = points[points.length - 1];
            showImeEraserRing(lpEr.clientX, lpEr.clientY, true, session.eraserRadius);
            return;
          }
          if (!activeStroke) return;
          var isPen = session.pointerType === 'pen', batch = [];
          for (var j = 0; j < points.length; j++) batch.push(formatPenPoint(points[j], isPen));
          renderer.appendPoints(batch);
        },
        onEnd: function (session, reason) {
          if (session.mode === 'erase') {
            var lastEnd = lastErasePt;
            if (eraseChanged && eraseSnapshot) {
              undoStack.push(eraseSnapshot); if (undoStack.length > MAX_STROKE_UNDO) undoStack.shift();
              redoStack = []; invalidateRecognition();
            }
            eraseSnapshot = null; eraseChanged = false; lastErasePt = null;
            if ((reason && reason !== 'up') ||
                session.isTempBarrel || session.isTailEraser || getEffectiveImeTool() !== 'eraser' || !lastEnd) hideImeEraserRing();
            else if (global.InkSession && typeof InkSession.syncEraserHover === 'function') InkSession.syncEraserHover(lastEnd.clientX, lastEnd.clientY, session.eraserRadius, canvasEl);
            else showImeEraserRing(lastEnd.clientX, lastEnd.clientY, false, session.eraserRadius);
            syncMicroControls(); scheduleAutoCommit();
            return;
          }
          var res = renderer.commitStroke({ skipStatic: true });
          var committed = (res && res.stroke) || activeStroke;
          activeStroke = null; commitImeStroke(committed);
        }
      });
    } else {
      function fbPt(e) { var r = rectCache || (canvasEl.getBoundingClientRect ? canvasEl.getBoundingClientRect() : { left: 0, top: 0 }); return { x: round1((e.clientX || 0) - r.left), y: round1((e.clientY || 0) - r.top) }; }
      function fbEnd(e) {
        if (activePointerId === null || (e && e.pointerId != null && activePointerId !== e.pointerId)) return;
        var wasEr = pointerMode === 'erase';
        activePointerId = null; pointerMode = ''; rectCache = null; lastErasePt = null;
        if (wasEr) {
          if (eraseChanged && eraseSnapshot) { undoStack.push(eraseSnapshot); if (undoStack.length > MAX_STROKE_UNDO) undoStack.shift(); redoStack = []; invalidateRecognition(); }
          eraseSnapshot = null; eraseChanged = false; redrawStatic(false); syncMicroControls(); scheduleAutoCommit(); return;
        }
        var st = activeStroke; activeStroke = null; commitImeStroke(st);
      }
      canvasEl.addEventListener('pointerdown', function (e) {
        if (!e || !open || e.isPrimary === false) return;
        var tempEr = e.button === 2 || ((e.buttons || 0) & 2) !== 0 || (e.pointerType === 'pen' && (e.button === 5 || ((e.buttons || 0) & 32) !== 0));
        if (!tempEr && e.button != null && e.button !== 0) return;
        if (e.preventDefault) e.preventDefault(); if (e.stopPropagation) e.stopPropagation();
        setActiveIme(instance); clearTimers(); invalidateRecognition(); scheduleCandidatesRender();
        var br = getSharedBrush();
        activePointerId = e.pointerId != null ? e.pointerId : 'mouse';
        pointerMode = (getEffectiveImeTool() === 'eraser' || tempEr) ? 'erase' : 'draw';
        rectCache = canvasEl.getBoundingClientRect ? canvasEl.getBoundingClientRect() : null;
        var pt = fbPt(e);
        if (pointerMode === 'erase') { eraseSnapshot = strokes.slice(); eraseChanged = false; lastErasePt = pt; if (eraseSegment(pt.x, pt.y, pt.x, pt.y, br.eraserRadius)) redrawStatic(false); return; }
        activeStroke = { tool: 'pen', color: br.color || 'ink', width: br.sizeWidth || 2.6, points: [[pt.x, pt.y]] };
      });
      canvasEl.addEventListener('pointermove', function (e) {
        if (!e || activePointerId === null || (e.pointerId != null ? e.pointerId : 'mouse') !== activePointerId) return;
        if (typeof e.buttons === 'number' && e.buttons === 0) { fbEnd(e); return; }
        var pt = fbPt(e);
        if (pointerMode === 'erase') { var prev = lastErasePt || pt; if (eraseSegment(prev.x, prev.y, pt.x, pt.y)) redrawStatic(false); lastErasePt = pt; }
        else if (activeStroke) activeStroke.points.push([pt.x, pt.y]);
      });
      canvasEl.addEventListener('pointerup', fbEnd); canvasEl.addEventListener('pointercancel', fbEnd);
    }

    /* ---------------- 头部与标点快捷栏（现行 H950P 8+2 文案） ---------------- */
    var toggleOpenBtn = h('button.hw-ime-toggle-btn', { type: 'button', onclick: function () { setOpen(!open); } });
    var pauseSel = h('select.hw-ime-pause-sel', {
      'aria-label': '自动上屏停顿时间', title: '调整停笔自动上屏节奏',
      onchange: function () { pauseMs = Number(pauseSel.value); savePauseMs(pauseMs); updateStatusBadge(); }
    }, PAUSE_OPTIONS.map(function (opt) { var o = h('option', { value: String(opt.ms), text: opt.label }); if (opt.ms === pauseMs) o.selected = true; return o; }));

    var eraserBtn = h('button.hw-ime-act-btn', { type: 'button', text: '橡皮', title: '切换橡皮擦（笔上键 F7 / Alt+E · 下键切钢笔，尾橡皮临时擦除）', onclick: function () { toggleEraser(); setActiveIme(instance); } });
    var commitBtn = h('button.hw-ime-act-btn.is-primary', { type: 'button', text: opts.commitLabel || (variant === 'compact' ? '上屏' : '立刻上屏'), title: '立即把当前手写内容识别落入输入框（K7 / Alt+Enter）', onclick: function () { commitNow(); setActiveIme(instance); } });
    attachInkBtn = typeof opts.onAttachInk === 'function' ? h('button.hw-ime-act-btn.is-attach-ink', {
      type: 'button', text: minimalChrome ? '手写附图' : '原图附给 AI', title: '手写公式或草图时，直接把原手写图作为图片附给 AI', hidden: minimalChrome ? true : null,
      onclick: function () {
        setActiveIme(instance);
        if (!strokes.length) { if (global.UI && UI.toast) UI.toast('请先在手写区写下公式或草图'); return; }
        var png = exportCanvasForAiFallback();
        if (png && opts.onAttachInk(png) !== false) { if (wideMode) setWide(false); clearPad(); }
      }
    }) : null;
    var newlineBtn = (variant === 'compact' || minimalChrome) ? null : h('button.hw-ime-act-btn', { type: 'button', text: '换行分段', title: '上屏当前句并另起一段（K4 / Alt+N）', onclick: function () { insertPunctOrNewline('\n'); setActiveIme(instance); } });
    var backBtn = h('button.hw-ime-act-btn', {
      type: 'button', text: '退格', title: '有笔迹时撤销一笔，无笔迹时删掉输入框上一字',
      onclick: function () { setActiveIme(instance); if (strokes.length) undo(); else { backspaceTextarea(getTarget()); lastCommitted = null; renderCandidates(true); } }
    });
    var clearBtn = h('button.hw-ime-act-btn', { type: 'button', text: '清屏', title: '清空当前手写区（长按笔上键 F7 · 可按 K6 / Ctrl+Z 撤回）', onclick: function () { clearPad(); setActiveIme(instance); } });

    var bottomRow;
    if (minimalChrome) {
      wideBtn = allowWide ? h('button.hw-ime-micro-btn', { type: 'button', text: '宽写', title: '展开宽幅手写区，方便整句连写', onclick: function () { setWide(!wideMode); setActiveIme(instance); } }) : null;
      undoMiniBtn = h('button.hw-ime-micro-btn', { type: 'button', text: '撤销', title: '撤销上一笔或刚上屏内容（K6 / Ctrl+Z）', disabled: true, onclick: function () { undo(); setActiveIme(instance); } });
      clearMiniBtn = h('button.hw-ime-micro-btn', { type: 'button', text: '清空', title: '清空当前手写区（长按笔上键 F7 · 可撤回）', disabled: true, onclick: function () { clearPad(); setActiveIme(instance); } });
      commitMiniBtn = h('button.hw-ime-micro-btn', { type: 'button', text: '上屏', disabled: true, title: '把当前笔迹识别填入上方输入框（K7 / Alt+Enter）', onclick: function () { commitNow(); setActiveIme(instance); } });
      wideSendBtn = (allowWide && typeof opts.onWideSend === 'function') ? h('button.hw-ime-micro-btn.is-primary', { type: 'button', text: '发送', title: '发送当前问题（K7 / Alt+Enter）', hidden: true, onclick: function () { setWide(false); opts.onWideSend(); } }) : null;
      bottomRow = h('div.hw-ime-micro-bar', [
        h('div.hw-ime-micro-left', [wideBtn, attachInkBtn].filter(Boolean)),
        h('div.hw-ime-micro-right', [undoMiniBtn, clearMiniBtn, commitMiniBtn, wideSendBtn].filter(Boolean))
      ]);
    } else {
      var activePuncts = variant === 'compact' ? COMPACT_PUNCTS : QUICK_PUNCTS;
      bottomRow = h('div.hw-ime-punct-row', activePuncts.map(function (p) {
        return h('button.hw-ime-punct-btn', { type: 'button', text: p, title: '插入标点 ' + p, onclick: function () { insertPunctOrNewline(p); setActiveIme(instance); } });
      }).concat([newlineBtn, backBtn, eraserBtn, clearBtn, attachInkBtn, commitBtn].filter(Boolean)));
    }

    var headBar = minimalChrome ? null : h('div.hw-ime-head', [h('div.hw-ime-head-left', [toggleOpenBtn, statusBadgeEl]), h('div.hw-ime-head-right', [pauseSel])]);
    var bodyEl = h('div.hw-ime-body', [candBarEl, stageWrapEl, bottomRow]);
    if (headBar) rootEl.appendChild(headBar);
    rootEl.appendChild(bodyEl);

    function setOpen(nextOpen) {
      open = !!nextOpen;
      if (!open && wideMode) setWide(false);
      var openLabel = opts.titleOpen || (variant === 'essay' ? '▾ 考场手写输入板（点击收起）' : (variant === 'compact' ? '▾ 手写输入（收起）' : '▾ 手写输入板（点击收起）'));
      var closedLabel = opts.titleClosed || (variant === 'essay' ? '▸ 展开考场随手写输入板（直接用笔写 800 字稿纸）' : (variant === 'compact' ? '▸ 展开手写输入（提笔连写）' : '▸ 展开手写输入板（提笔写答案）'));
      toggleOpenBtn.textContent = open ? openLabel : closedLabel;
      if (minimalChrome) toggleHiddenAttr(rootEl, !open);
      toggleHiddenAttr(bodyEl, !open);
      rootEl.classList.toggle('is-open', open);
      if (open) {
        setActiveIme(instance); syncBrushUi();
        if (typeof global.requestAnimationFrame === 'function') global.requestAnimationFrame(function () { redraw(false); });
        else redraw(false);
      } else {
        reqSeq++; recognizing = false; rectCache = null;
        if (pointerCtrl && typeof pointerCtrl.forceEnd === 'function') pointerCtrl.forceEnd('close');
        hideImeEraserRing(canvasEl);
        clearTimers();
      }
    }
    function cleanupResources() {
      if (destroyed) return;
      destroyed = true;
      hideImeEraserRing(canvasEl);
      if (wideMode) setWide(false);
      var d = doc();
      if (wideAnchorEl && wideAnchorEl.parentNode && wideAnchorEl.parentNode.removeChild) wideAnchorEl.parentNode.removeChild(wideAnchorEl);
      wideAnchorEl = null;
      if (d && d.body && rootEl.parentNode === d.body && d.body.removeChild) d.body.removeChild(rootEl);
      reqSeq++; recognizing = false; clearTimers();
      if (candRenderRaf && typeof global.cancelAnimationFrame === 'function') { global.cancelAnimationFrame(candRenderRaf); candRenderRaf = 0; }
      if (pointerCtrl && typeof pointerCtrl.destroy === 'function') { try { pointerCtrl.destroy(); } catch (e) {} pointerCtrl = null; }
      if (renderer && typeof renderer.destroy === 'function') { try { renderer.destroy(); } catch (e2) {} renderer = null; }
      staticCanvasEl.width = 0; staticCanvasEl.height = 0; canvasEl.width = 0; canvasEl.height = 0;
      if (global.InkSession) {
        if (typeof InkSession.unregisterSurfaceAdapter === 'function') InkSession.unregisterSurfaceAdapter(surfaceId);
        if (typeof InkSession.getActiveSurface === 'function' && typeof InkSession.setActiveSurface === 'function') {
          var act = InkSession.getActiveSurface();
          if (act && act.surfaceId === surfaceId) InkSession.setActiveSurface(null);
        }
      }
      if (activeIme === instance) activeIme = null;
    }
    function destroy() {
      cleanupResources();
      mountedImes = mountedImes.filter(function (x) { return x !== instance; });
    }

    var instance = {
      el: rootEl, surfaceId: surfaceId, variant: variant,
      isOpen: function () { return !!open; }, setOpen: setOpen,
      isWide: function () { return !!wideMode; }, setWide: setWide,
      hasInk: function () { return !!activeStroke || strokes.length > 0; },
      commitNow: commitNow,
      exportPngDataUrl: function () { finishImeInput(); return exportCanvasForAiFallback(); },
      destroy: destroy,
      insertNewline: function () { return insertPunctOrNewline('\n'); },
      undo: undo, redo: redo, canUndo: canUndo, canRedo: canRedo, clear: clearPad,
      setTool: setTool, getTool: getEffectiveImeTool, toggleEraser: toggleEraser, redraw: redraw,
      _syncBrushUi: syncBrushUi, _getTargetEl: getTarget, _cleanupDisconnected: cleanupResources,
      _addStrokeForTest: function (pts) {
        undoStack.push(cloneJson(strokes));
        strokes.push({ tool: 'pen', color: getSharedBrush().color || 'ink', width: getSharedBrush().sizeWidth || 2.6, points: cloneJson(pts) });
        if (autoGrow && canvasH < maxCanvasH) {
          var tSb = getImeStrokeBBox(strokes[strokes.length - 1]);
          if (tSb && tSb.maxY > canvasH - rowHeight * 0.72) { canvasH = Math.min(maxCanvasH, canvasH + rowHeight); staticDirty = true; }
        }
        staticDirty = true; setActiveIme(instance); redraw(false); syncMicroControls(); scheduleAutoCommit();
      },
      _getStateForTest: function () {
        return {
          open: open, wide: wideMode, tool: getEffectiveImeTool(), surfaceId: surfaceId, canvasH: canvasH, rowHeight: rowHeight,
          strokeCount: strokes.length, canUndo: canUndo(), canRedo: canRedo(), commitUndoCount: commitUndoStack.length,
          pauseMs: pauseMs, candidates: liveCandidates.slice(), lastCommitted: lastCommitted ? cloneJson(lastCommitted) : null
        };
      }
    };

    if (global.InkSession && typeof InkSession.registerSurfaceAdapter === 'function') {
      InkSession.registerSurfaceAdapter(surfaceId, {
        el: rootEl, capabilities: IME_CAPS.slice(), getZone: function () { return 'hw-ime'; },
        undo: undo, redo: redo, canUndo: canUndo, canRedo: canRedo, clear: clearPad, extend: null,
        newline: function () { return insertPunctOrNewline('\n'); }, commit: commitNow,
        toggleTool: function (t) {
          if (!t || t === 'eraser' || t === getEffectiveImeTool()) return toggleEraser();
          return (IME_CAPS.indexOf(t) >= 0) ? setTool(t) : toggleEraser();
        },
        toggleEraser: toggleEraser, setTool: setTool, getTool: getEffectiveImeTool,
        hasInk: instance.hasInk, isOpen: function () { return !!open; },
        getTarget: getTarget, instance: instance
      });
    }

    mountedImes.push(instance);
    setOpen(open); syncBrushUi(); renderCandidates(true);
    ensureEngineStatus().then(function () {
      if (destroyed || rootEl.isConnected === false) return;
      updateStatusBadge(); renderCandidates(false);
    });
    return instance;
  }

  function redrawAllOpenImes() {
    pruneMounted();
    for (var i = 0; i < mountedImes.length; i++) if (mountedImes[i] && mountedImes[i].isOpen()) mountedImes[i].redraw(false);
  }
  function scheduleResizeRedraw() {
    if (resizeRaf) return;
    if (typeof global.requestAnimationFrame === 'function') {
      var fired = false;
      var id = global.requestAnimationFrame(function () { fired = true; resizeRaf = 0; redrawAllOpenImes(); });
      if (!fired && id) resizeRaf = id;
    } else redrawAllOpenImes();
  }

  /* ---------------- 主题监听、InkSession 订阅与 ESC 优先级栈 ---------------- */
  var d0 = doc();
  if (d0 && typeof global.MutationObserver === 'function' && d0.documentElement) {
    new global.MutationObserver(function () { redrawAllOpenImes(); }).observe(d0.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-dark-paper'] });
  }
  if (global.addEventListener) global.addEventListener('resize', scheduleResizeRedraw);
  if (global.InkSession) {
    if (typeof InkSession.on === 'function') {
      InkSession.on('brush-change', syncBrushUiAllMounted);
      InkSession.on('route-leave', function () { collapseWideIfAny(); pruneMounted(); });
    }
    if (typeof InkSession.registerEsc === 'function') {
      InkSession.registerEsc('hw-ime-wide', 84, function () { return collapseWideIfAny(); });
    }
  }
  if (global.PageLifecycle && typeof PageLifecycle.registerPageCleanup === 'function') {
    PageLifecycle.registerPageCleanup('handwriting-ime', '*', function () { collapseWideIfAny(); pruneMounted(); });
  }

  global.HandwritingIME = {
    CAPABILITIES: IME_CAPS.slice(),
    create: create, getActive: getActiveIme, setActive: setActiveIme,
    getForTarget: getForTarget, getBySurfaceId: getBySurfaceId,
    collapseWideIfAny: collapseWideIfAny, ensureEngineStatus: ensureEngineStatus,
    getEngineState: function () { return Object.assign({}, engineState); },
    _resetEngineStatusForTest: function () { engineState = { checked: false, available: false, recognizer: '', reason: '' }; statusPromise = null; }
  };
})(typeof window !== 'undefined' ? window : this);
