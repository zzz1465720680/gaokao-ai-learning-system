/* ==========================================================================
   ink-engine.js — 统一零卡顿指针采集引擎 + 双层增量绘制渲染 + 整划擦除几何核心
   --------------------------------------------------------------------------
   1. createPointerController(el, opts)：主指针准入、350ms 软件防掌压、尾橡皮/桶键
      位掩码分离、pointerdown 不可变会话快照、全 pointerType 悬停 buttons===0 自愈、
      半途松桶键/尾橡皮提交、getCoalescedEvents + 步距去重 + EMA(0.35) + rAF 合帧。
   2. quantizeWidth / drawStroke / drawIncrementalSegment / buildSvgPathData：
      统一 0.25px 压感量化与末段衔接数学公式，彻底消灭抬笔粗细/尾端跳变。
   3. createDualCanvasRenderer(staticCanvas, liveCanvas, opts)：
      落笔增量绘于轻量 liveCanvas，抬笔单笔直写 staticCanvas + 仅清 dirtyRect。
   4. hitTestStroke / hitTestStrokes：WeakMap AABB 粗筛 + 精确线段距/椭圆插值。
   严格 ES5 IIFE（仅 var / function），零外部依赖。
   ========================================================================== */
(function (global) {
  'use strict';

  var DEFAULT_PALM_REJECT_MS = 350;
  var DEFAULT_PRESSURE_ALPHA = 0.35;
  var DEFAULT_MIN_DIST_PX = 1.0;

  var FALLBACK_COLORS = {
    ink: { light: '#1e2b29', dark: '#edf2ee' },
    teal: { light: '#1c7866', dark: '#6bd3b8' },
    red: { light: '#cf3e36', dark: '#f27c75' },
    blue: { light: '#2864b4', dark: '#75b2ff' },
    amber: { light: '#d48617', dark: '#f4c158' }
  };

  var bboxCache = (typeof WeakMap === 'function') ? new WeakMap() : null;

  function nowMs() { return Date.now ? Date.now() : (+new Date()); }
  function round1(n) { return Math.round(Number(n || 0) * 10) / 10; }
  function round2(n) { return Math.round(Number(n || 0) * 100) / 100; }
  function isElConnected(el) { return !!(el && el.isConnected !== false); }

  function isDarkTheme() {
    if (global.InkSession && typeof InkSession.isDarkTheme === 'function') return InkSession.isDarkTheme();
    var d = global.document, root = d && d.documentElement;
    return !!(root && root.getAttribute('data-theme') === 'dark' && root.getAttribute('data-dark-paper') !== 'lamp');
  }
  function resolveColorHex(colorId, forceLight) {
    if (typeof colorId === 'string' && /^#|^rgb|^hsl/i.test(colorId)) return colorId;
    if (global.InkSession && typeof InkSession.resolveColorHex === 'function') return InkSession.resolveColorHex(colorId, forceLight);
    var entry = FALLBACK_COLORS[colorId] || FALLBACK_COLORS.ink;
    return (forceLight ? false : isDarkTheme()) ? entry.dark : entry.light;
  }

  function ptX(p) { return Array.isArray(p) ? Number(p[0]) : Number(p && p.x); }
  function ptY(p) { return Array.isArray(p) ? Number(p[1]) : Number(p && p.y); }
  function ptHasP(p) {
    if (!p) return false;
    return Array.isArray(p) ? (p.length >= 3 && typeof p[2] === 'number' && isFinite(p[2])) : (typeof p.p === 'number' && isFinite(p.p));
  }
  function ptP(p) { return ptHasP(p) ? (Array.isArray(p) ? p[2] : p.p) : 0.5; }
  function hasVariablePressure(pts) {
    if (!pts || !pts.length) return false;
    for (var i = 0; i < pts.length; i++) if (ptHasP(pts[i])) return true;
    return false;
  }

  /* ---------------- 硬件位掩码与统一 0.25px 压感量化 ---------------- */
  function isTailEraserEvent(e) {
    return !!(e && e.pointerType === 'pen' && (e.button === 5 || ((Number(e.buttons) & 32) !== 0)));
  }
  function isBarrelButtonEvent(e) {
    return !!(e && (e.button === 2 || ((Number(e.buttons) & 2) !== 0)));
  }
  function quantizeWidth(baseSize, pressure) {
    var b = Number(baseSize);
    if (!isFinite(b) || b <= 0) b = 3;
    var pr = (typeof pressure === 'number' && isFinite(pressure)) ? pressure : 0.5;
    if (pr < 0) pr = 0; else if (pr > 1) pr = 1;
    return Math.round(Math.max(0.75, b * (0.55 + pr * 0.9)) * 4) / 4;
  }
  function smoothPressure(rawPressure, prevPressure, alpha, isFirst) {
    var pr = (typeof rawPressure === 'number' && isFinite(rawPressure)) ? rawPressure : 0.5;
    if (pr < 0) pr = 0; else if (pr > 1) pr = 1;
    if (isFirst || typeof prevPressure !== 'number' || !isFinite(prevPressure)) return pr;
    var a = (typeof alpha === 'number' && isFinite(alpha) && alpha > 0 && alpha <= 1) ? alpha : DEFAULT_PRESSURE_ALPHA;
    return prevPressure + (pr - prevPressure) * a;
  }
  function readRawPressure(e) {
    if (!e || e.pointerType !== 'pen') return 0.5;
    var p = Number(e.pressure);
    if (!isFinite(p) || (p === 0 && Number(e.buttons) > 0)) return 0.5;
    return p < 0 ? 0 : (p > 1 ? 1 : p);
  }
  function expandDirtyRect(rect, x, y, pad) {
    var p = Number(pad) || 0;
    if (!rect) return { minX: x - p, minY: y - p, maxX: x + p, maxY: y + p };
    if (x - p < rect.minX) rect.minX = x - p;
    if (y - p < rect.minY) rect.minY = y - p;
    if (x + p > rect.maxX) rect.maxX = x + p;
    if (y + p > rect.maxY) rect.maxY = y + p;
    return rect;
  }
  function mergeDirtyRects(a, b) {
    if (!a) return b ? { minX: b.minX, minY: b.minY, maxX: b.maxX, maxY: b.maxY } : null;
    if (!b) return a;
    if (b.minX < a.minX) a.minX = b.minX;
    if (b.minY < a.minY) a.minY = b.minY;
    if (b.maxX > a.maxX) a.maxX = b.maxX;
    if (b.maxY > a.maxY) a.maxY = b.maxY;
    return a;
  }

  /* 遮罩命中失准时，把原始落笔交给真实画布，仍由该画布捕获后续指针。 */
  var pointerOwners = typeof WeakMap === 'function' ? new WeakMap() : null;
  var activeOwner = null;
  function beginOnCanvas(canvas, ev) {
    var owner = pointerOwners && pointerOwners.get(canvas);
    return !!(owner && owner.begin(ev));
  }
  function syncActiveTool() { if (activeOwner) activeOwner.syncTool(); }
  if (global.InkSession && InkSession.on) {
    InkSession.on('brush-change', syncActiveTool);
    InkSession.on('nav-change', syncActiveTool);
  }

  /* ---------------- 1. 统一指针采集控制器 ---------------- */
  function createPointerController(el, opts) {
    var options = opts || {};
    var palmRejectMs = (typeof options.palmRejectMs === 'number' && options.palmRejectMs >= 0) ? options.palmRejectMs : DEFAULT_PALM_REJECT_MS;
    var pressureAlpha = (typeof options.pressureAlpha === 'number' && options.pressureAlpha > 0) ? options.pressureAlpha : DEFAULT_PRESSURE_ALPHA;
    var minDistPx = (typeof options.minDistPx === 'number' && options.minDistPx >= 0) ? options.minDistPx : DEFAULT_MIN_DIST_PX;
    var shouldCapture = options.capture !== false;
    var shouldPreventDefault = options.preventDefault !== false;

    var session = null, capturedPointerId = null, localLastPenTime = 0, emaPressure = 0.5;
    var lastQueuedX = NaN, lastQueuedY = NaN, pendingPoints = [], flushRafId = 0, rectCache = null, destroyed = false;
    var restart = null;
    var owner = { begin: onPointerDown, session: function () { return session; }, end: finishSession, syncTool: syncTool };
    if (pointerOwners && el) pointerOwners.set(el, owner);

    function syncTool() {
      if (!session || session.isTailEraser || session.isTempBarrel || !options.getTool) return;
      var next = options.getTool(session.pointerType);
      if (next === session.tool) return;
      if (next === 'scroll' || next === 'pan' || session.mode === 'pan') { finishSession('switch'); return; }
      if (session.mode === 'draw' || session.mode === 'erase') finishSession('switch', null, true);
    }
    function clearOwner() {
      restart = null;
      if (activeOwner === owner) activeOwner = null;
      releaseCaptureSafe();
    }

    function isPenRecentlyActive() {
      var now = nowMs();
      if (session && session.pointerType === 'pen') return true;
      if (localLastPenTime > 0 && (now - localLastPenTime) <= palmRejectMs) return true;
      if (global.InkSession && typeof InkSession.getLastPointer === 'function') {
        var lp = InkSession.getLastPointer(palmRejectMs);
        if (lp && lp.isRecentPen) return true;
      }
      return false;
    }
    function mapEventPoint(ev, activeSess, isFirst) {
      var cx = Number(ev.clientX) || 0, cy = Number(ev.clientY) || 0, mapped;
      if (typeof options.mapPoint === 'function') {
        mapped = options.mapPoint(cx, cy, ev, activeSess);
      } else {
        if (!rectCache && el && typeof el.getBoundingClientRect === 'function') rectCache = el.getBoundingClientRect();
        mapped = { x: rectCache ? (cx - rectCache.left) : cx, y: rectCache ? (cy - rectCache.top) : cy };
      }
      emaPressure = smoothPressure(readRawPressure(ev), emaPressure, pressureAlpha, isFirst);
      return { x: mapped ? Number(mapped.x) : cx, y: mapped ? Number(mapped.y) : cy, p: Math.round(emaPressure * 1000) / 1000, t: nowMs(), clientX: cx, clientY: cy };
    }
    function cancelPendingRaf() {
      if (flushRafId && typeof global.cancelAnimationFrame === 'function') global.cancelAnimationFrame(flushRafId);
      flushRafId = 0;
    }
    function flushQueue() {
      cancelPendingRaf();
      if (!session || !pendingPoints.length) return;
      var batch = pendingPoints; pendingPoints = [];
      if (typeof options.onFlush === 'function') options.onFlush(batch, session);
    }
    function scheduleFlush() {
      if (flushRafId || !pendingPoints.length) return;
      if (typeof global.requestAnimationFrame === 'function') {
        var fired = false;
        var id = global.requestAnimationFrame(function () {
          fired = true;
          flushRafId = 0;
          flushQueue();
        });
        if (!fired && id) flushRafId = id;
      } else flushQueue();
    }
    function releaseCaptureSafe() {
      if (capturedPointerId === null) return;
      var pid = capturedPointerId; capturedPointerId = null;
      if (el && typeof el.releasePointerCapture === 'function') { try { el.releasePointerCapture(pid); } catch (e) {} }
    }
    function finishSession(reason, ev, keepContact) {
      if (!session) { clearOwner(); return null; }
      var ended = session;
      if (ev && reason === 'up' && isFinite(Number(ev.clientX)) && isFinite(Number(ev.clientY))) {
        var tail = mapEventPoint(ev, ended, false);
        if (!isFinite(lastQueuedX) || Math.abs(tail.x - lastQueuedX) > 0.05 || Math.abs(tail.y - lastQueuedY) > 0.05) {
          pendingPoints.push(tail); lastQueuedX = tail.x; lastQueuedY = tail.y;
        }
      }
      flushQueue();
      /* 切笔先把排队采样归给旧工具。保留物理捕获，等下一次有效移动再开始新段，原地抬笔不落点。 */
      if (keepContact) restart = { pointerId: ended.pointerId, x: lastQueuedX, y: lastQueuedY };
      session = null; rectCache = null; pendingPoints = []; lastQueuedX = NaN; lastQueuedY = NaN;
      if (el && el.classList && ended.mode === 'erase') el.classList.remove('ink-erasing');
      if (!keepContact) clearOwner();
      if (ended.pointerType === 'pen') localLastPenTime = nowMs();
      if (typeof options.onEnd === 'function') options.onEnd(ended, reason || 'up', ev || null);
      return ended;
    }
    function getSamples(ev) {
      var list = null;
      if (typeof ev.getCoalescedEvents === 'function') { try { list = ev.getCoalescedEvents(); } catch (e) {} }
      return list && list.length ? list : [ev];
    }
    function enqueueEventSamples(ev, activeSess, samples, start) {
      var list = samples || getSamples(ev);
      var dpr = Number(global.devicePixelRatio) || 1;
      var minStep = minDistPx > 0 ? Math.max(0.5, minDistPx / Math.max(1, dpr)) : 0;
      var minStepSq = minStep * minStep;
      for (var i = start || 0; i < list.length; i++) {
        var pt = mapEventPoint(list[i], activeSess, false);
        if (minStepSq > 0 && isFinite(lastQueuedX) && isFinite(lastQueuedY)) {
          var dx = pt.x - lastQueuedX, dy = pt.y - lastQueuedY;
          if ((dx * dx + dy * dy) < minStepSq) continue;
        }
        lastQueuedX = pt.x; lastQueuedY = pt.y;
        pendingPoints.push(pt);
      }
      if (pendingPoints.length) scheduleFlush();
    }
    function onPointerDown(e, resume, firstSample) {
      if (destroyed || !e) return;
      if (!isElConnected(el)) { destroy(); return; }
      if (e.isPrimary === false) return;
      var pType = String(e.pointerType || 'mouse');
      if (pType === 'pen') {
        localLastPenTime = nowMs();
        if (global.InkSession && typeof InkSession.updatePointerPos === 'function') InkSession.updatePointerPos(e.clientX, e.clientY, 'pen');
      } else if (pType === 'touch' && isPenRecentlyActive()) {
        return; /* 350ms 软件防掌压 */
      }
      var isTail = isTailEraserEvent(e), isBarrel = !isTail && isBarrelButtonEvent(e), resolved;
      /* 数位笔侧键由课堂统一处理，不能落入鼠标右键的临时擦除分支。 */
      if (isBarrel && options.classroom && global.TabletMode && TabletMode.handleBarrel && TabletMode.isPenBarrelOrRight && TabletMode.isPenBarrelOrRight(e)) {
        if (!resume) TabletMode.handleBarrel(e, el);
        return false;
      }
      if (typeof options.resolveMode === 'function') {
        resolved = options.resolveMode(e, { isTailEraser: isTail, isTempBarrel: isBarrel, resume: resume === true });
      } else {
        var br = (global.InkSession && typeof InkSession.getBrush === 'function') ? InkSession.getBrush() : null;
        resolved = {
          mode: (isTail || isBarrel || (br && br.tool === 'eraser')) ? 'erase' : 'draw',
          tool: (isTail || isBarrel) ? 'eraser' : ((br && br.tool) || 'pen'),
          color: (br && br.color) || 'ink', size: (br && br.sizeWidth) || 3,
          highlighterSize: (br && br.highlighterSize) || 15.6, eraserRadius: (br && br.eraserRadius) || 14,
          isTempBarrel: isBarrel, isTailEraser: isTail
        };
      }
      if (!resolved) { if (resume) clearOwner(); return false; }
      if (activeOwner && activeOwner !== owner) activeOwner.end('preempt');
      if (session) finishSession('preempt');
      restart = null; activeOwner = owner;
      if (shouldPreventDefault && typeof e.preventDefault === 'function') e.preventDefault();
      if (shouldCapture && el && typeof el.setPointerCapture === 'function') {
        try { el.setPointerCapture(e.pointerId); capturedPointerId = e.pointerId; } catch (capErr) { capturedPointerId = null; }
      }
      var snap = {
        pointerId: e.pointerId, pointerType: pType, mode: String(resolved.mode || 'draw'),
        tool: String(resolved.tool || 'pen'), color: resolved.color || 'ink',
        size: Number(resolved.size) || 3,
        highlighterSize: Number(resolved.highlighterSize) || (Number(resolved.size) || 3) * 5.2,
        eraserRadius: Number(resolved.eraserRadius) || 14,
        isTempBarrel: resolved.isTempBarrel !== undefined ? !!resolved.isTempBarrel : isBarrel,
        isTailEraser: resolved.isTailEraser !== undefined ? !!resolved.isTailEraser : isTail,
        startedAt: nowMs(), startButtons: Number(e.buttons) || 0,
        extra: resolved.extra !== undefined ? resolved.extra : null
      };
      if (typeof Object.freeze === 'function') { try { Object.freeze(snap); } catch (err) {} }
      session = snap;
      rectCache = (el && typeof el.getBoundingClientRect === 'function') ? el.getBoundingClientRect() : null;
      pendingPoints = []; emaPressure = readRawPressure(e);
      var startPt = mapEventPoint(firstSample || e, session, true);
      lastQueuedX = startPt.x; lastQueuedY = startPt.y;
      if (el && el.classList && session.mode === 'erase') el.classList.add('ink-erasing');
      if (typeof options.onStart === 'function') options.onStart(startPt, session, e);
      return true;
    }
    function onPointerMove(e) {
      if (destroyed || !e) return;
      if (e.pointerType === 'pen') localLastPenTime = nowMs();
      if (session && session.pointerId === e.pointerId && e.buttons && !session.isTempBarrel &&
          !session.isTailEraser && (session.mode === 'draw' || session.mode === 'erase') &&
          (isBarrelButtonEvent(e) || isTailEraserEvent(e))) {
        finishSession('switch', null, true);
      }
      if (restart && restart.pointerId === e.pointerId) {
        if (!e.buttons || !isElConnected(el)) { clearOwner(); return; }
        /* 数位板可能在一次移动内上报整段轨迹，不能直接跳到这一帧的最后一个点。 */
        var samples = getSamples(e);
        for (var i = 0; i < samples.length; i++) {
          var next = mapEventPoint(samples[i], null, true);
          if (Math.abs(next.x - restart.x) < 0.1 && Math.abs(next.y - restart.y) < 0.1) continue;
          if (onPointerDown(e, true, samples[i]) && session && i + 1 < samples.length) {
            enqueueEventSamples(e, session, samples, i + 1);
          }
          break;
        }
        return;
      }
      if (!session || e.pointerId !== session.pointerId) return;
      /* 全 pointerType（含 pen）悬停自愈 */
      if (typeof e.buttons === 'number' && e.buttons === 0) { finishSession('hover-release', e); return; }
      /* 半途松开桶键（3->1）或尾橡皮（33->1）正常提交临时会话 */
      if (session.isTempBarrel && typeof e.buttons === 'number' && ((e.buttons & 2) === 0)) {
        var eb = finishSession('temp-release', e);
        if (typeof options.onTempRelease === 'function') options.onTempRelease(eb, e);
        return;
      }
      if (session.isTailEraser && typeof e.buttons === 'number' && ((e.buttons & 32) === 0)) {
        var et = finishSession('temp-release', e);
        if (typeof options.onTempRelease === 'function') options.onTempRelease(et, e);
        return;
      }
      enqueueEventSamples(e, session);
    }
    function ownsPointer(e) {
      var contact = session || restart;
      return !destroyed && contact && (!e || e.pointerId == null || e.pointerId === contact.pointerId);
    }
    function onPointerUp(e) {
      if (!ownsPointer(e)) return;
      finishSession('up', e);
    }
    function onPointerCancel(e) { if (ownsPointer(e)) finishSession('cancel', e); }
    function onLostPointerCapture(e) {
      if (!ownsPointer(e)) return;
      capturedPointerId = null; finishSession('lost-capture', e);
    }
    function onWindowBlur() { if (ownsPointer()) finishSession('blur', null); }

    if (el && typeof el.addEventListener === 'function') {
      el.addEventListener('pointerdown', onPointerDown);
      el.addEventListener('pointermove', onPointerMove);
      el.addEventListener('pointerup', onPointerUp);
      el.addEventListener('pointercancel', onPointerCancel);
      el.addEventListener('lostpointercapture', onLostPointerCapture);
    }
    if (typeof global.addEventListener === 'function') global.addEventListener('blur', onWindowBlur);

    function destroy() {
      if (destroyed) return;
      if (pointerOwners && el) pointerOwners.delete(el);
      if (session || restart) finishSession('destroy', null);
      destroyed = true; cancelPendingRaf(); releaseCaptureSafe();
      if (el && typeof el.removeEventListener === 'function') {
        try { el.removeEventListener('pointerdown', onPointerDown); } catch (e) {}
        try { el.removeEventListener('pointermove', onPointerMove); } catch (e) {}
        try { el.removeEventListener('pointerup', onPointerUp); } catch (e) {}
        try { el.removeEventListener('pointercancel', onPointerCancel); } catch (e) {}
        try { el.removeEventListener('lostpointercapture', onLostPointerCapture); } catch (e) {}
      }
      if (typeof global.removeEventListener === 'function') { try { global.removeEventListener('blur', onWindowBlur); } catch (e) {} }
    }
    return {
      isActive: function () { return !!(session || restart); },
      getSession: function () { return session; },
      forceEnd: function (reason) { return finishSession(reason || 'force', null); },
      destroy: destroy
    };
  }

  /* ---------------- 2. 包围盒计算、增量/全量绘制与 SVG 导出 ---------------- */
  function strokeHighlightWidth(stroke) {
    if (stroke && isFinite(Number(stroke.highlighterSize)) && Number(stroke.highlighterSize) > 0) return Number(stroke.highlighterSize);
    return (Number(stroke && stroke.width) || 3) * 5.2;
  }
  function computeStrokeBBox(stroke) {
    if (!stroke) return null;
    var baseW = Number(stroke.width) || 3, tool = stroke.tool || 'pen';
    var hw = tool === 'highlighter' ? strokeHighlightWidth(stroke) * 0.55 : (tool === 'pen' ? quantizeWidth(baseW, 1) * 0.6 : baseW * 0.6);
    if (tool === 'pen' || tool === 'highlighter') {
      var pts = stroke.points || [];
      if (!pts.length) return null;
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (var i = 0; i < pts.length; i++) {
        var x = ptX(pts[i]), y = ptY(pts[i]);
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
      return { minX: minX - hw, minY: minY - hw, maxX: maxX + hw, maxY: maxY + hw };
    }
    if (isFinite(stroke.x1) && isFinite(stroke.y1) && isFinite(stroke.x2) && isFinite(stroke.y2)) {
      var extra = tool === 'arrow' ? Math.max(10, baseW * 3.8) + hw : hw;
      return {
        minX: Math.min(stroke.x1, stroke.x2) - extra, minY: Math.min(stroke.y1, stroke.y2) - extra,
        maxX: Math.max(stroke.x1, stroke.x2) + extra, maxY: Math.max(stroke.y1, stroke.y2) + extra
      };
    }
    return null;
  }
  function getCachedStrokeBBox(stroke) {
    if (!stroke) return null;
    var ptsLen = (stroke.points && stroke.points.length) ? stroke.points.length : 0;
    if (bboxCache) {
      var hit = bboxCache.get(stroke);
      if (hit && hit.len === ptsLen && hit.x2 === stroke.x2 && hit.y2 === stroke.y2) return hit.box;
    }
    var box = computeStrokeBBox(stroke);
    if (bboxCache && box) bboxCache.set(stroke, { len: ptsLen, x2: stroke.x2, y2: stroke.y2, box: box });
    return box;
  }

  /* 区域边界对齐到设备像素，避免小数缩放下重复裁剪留下细线。 */
  function overlaps(a, b) {
    return !!(a && b && a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY);
  }
  function withCleanRegion(ctx, box, ratio, view, paint) {
    if (!ctx || !ctx.clip || !ctx.rect || !box) return false;
    var z = view ? view.zoom : 1, ox = view ? view.x : 0, oy = view ? view.y : 0;
    var scale = ratio * z, x = Math.floor((box.minX - ox) * scale) - 2, y = Math.floor((box.minY - oy) * scale) - 2;
    var r = Math.ceil((box.maxX - ox) * scale) + 2, b = Math.ceil((box.maxY - oy) * scale) + 2;
    ctx.save();
    try {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath(); ctx.rect(x, y, r - x, b - y); ctx.clip();
      ctx.clearRect(x, y, r - x, b - y);
      ctx.setTransform(scale, 0, 0, scale, -ox * scale, -oy * scale);
      paint({ minX: x / scale + ox, minY: y / scale + oy, maxX: r / scale + ox, maxY: b / scale + oy });
    } finally { ctx.restore(); }
    return true;
  }
  function drawIncrementalSegment(ctx, pts, fromIdx, style, finalize) {
    var st = style || {}, n = (pts && pts.length) ? pts.length : 0, drawn = Math.max(0, Number(fromIdx) || 0);
    if (st.endCount) n = Math.min(n, st.endCount);
    var curMidX = (typeof st.prevMidX === 'number' && isFinite(st.prevMidX)) ? st.prevMidX : (n ? ptX(pts[0]) : 0);
    var curMidY = (typeof st.prevMidY === 'number' && isFinite(st.prevMidY)) ? st.prevMidY : (n ? ptY(pts[0]) : 0);
    var dirty = null;
    if (!ctx || !n) return { drawnCount: drawn, prevMidX: curMidX, prevMidY: curMidY, dirtyRect: dirty };

    var tool = st.tool || 'pen', baseW = Number(st.width) || 3, forceLight = !!st.forceLight;
    var colorHex = resolveColorHex(st.color || 'ink', forceLight), isHi = tool === 'highlighter';
    var hiW = isHi ? (Number(st.highlighterSize) || baseW * 5.2) : baseW;
    var alpha = typeof st.alpha === 'number' ? st.alpha : (isHi ? (forceLight ? 0.30 : (isDarkTheme() ? 0.34 : 0.28)) : 1);
    var useVarP = !isHi && (st.hasPressure !== undefined ? !!st.hasPressure : hasVariablePressure(pts));

    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = alpha;
    ctx.strokeStyle = colorHex; ctx.fillStyle = colorHex;

    if (n === 1 && drawn === 0) {
      var x0 = ptX(pts[0]), y0 = ptY(pts[0]);
      var w0 = isHi ? hiW : (useVarP ? quantizeWidth(baseW, ptP(pts[0])) : baseW), r0 = Math.max(0.75, w0 * 0.5);
      ctx.beginPath(); ctx.arc(x0, y0, r0, 0, Math.PI * 2); ctx.fill();
      dirty = expandDirtyRect(dirty, x0, y0, r0 + 4);
      ctx.restore();
      return { drawnCount: 1, prevMidX: x0, prevMidY: y0, dirtyRect: dirty };
    }
    if (drawn === 0) { curMidX = ptX(pts[0]); curMidY = ptY(pts[0]); }
    var startJ = drawn > 1 ? drawn : 1, curW = null, hasSub = false;
    for (var j = startJ; j < n; j++) {
      var pPrev = pts[j - 1], pCur = pts[j];
      var px1 = ptX(pPrev), py1 = ptY(pPrev), px2 = ptX(pCur), py2 = ptY(pCur);
      var mx = (px1 + px2) * 0.5, my = (py1 + py2) * 0.5;
      var qW = isHi ? hiW : (useVarP ? quantizeWidth(baseW, ptHasP(pCur) ? ptP(pCur) : ptP(pPrev)) : baseW);
      if (curW !== null && qW !== curW && hasSub) { ctx.stroke(); hasSub = false; }
      if (!hasSub) { curW = qW; ctx.lineWidth = qW; ctx.beginPath(); ctx.moveTo(curMidX, curMidY); hasSub = true; }
      ctx.quadraticCurveTo(px1, py1, mx, my);
      var dp = qW * 0.6 + 4;
      dirty = expandDirtyRect(dirty, curMidX, curMidY, dp);
      dirty = expandDirtyRect(dirty, px1, py1, dp);
      dirty = expandDirtyRect(dirty, mx, my, dp);
      curMidX = mx; curMidY = my;
    }
    if (finalize && n >= 2) {
      var pLast = pts[n - 1], lx = ptX(pLast), ly = ptY(pLast);
      var endW = isHi ? hiW : (useVarP ? quantizeWidth(baseW, ptP(pLast)) : baseW);
      if (curW !== null && endW !== curW && hasSub) { ctx.stroke(); hasSub = false; }
      if (!hasSub) { curW = endW; ctx.lineWidth = endW; ctx.beginPath(); ctx.moveTo(curMidX, curMidY); hasSub = true; }
      ctx.lineTo(lx, ly);
      var ep = endW * 0.6 + 4;
      dirty = expandDirtyRect(dirty, curMidX, curMidY, ep);
      dirty = expandDirtyRect(dirty, lx, ly, ep);
      curMidX = lx; curMidY = ly;
    }
    if (hasSub) ctx.stroke();
    ctx.restore();
    return { drawnCount: n, prevMidX: curMidX, prevMidY: curMidY, dirtyRect: dirty };
  }

  function drawStroke(ctx, stroke, opts) {
    if (!ctx || !stroke) return;
    var forceLight = !!(opts && opts.forceLight), tool = stroke.tool || 'pen';
    var baseW = Number(stroke.width) || 3, colorHex = resolveColorHex(stroke.color || 'ink', forceLight);
    if (tool === 'pen') {
      drawIncrementalSegment(ctx, stroke.points || [], 0, { tool: 'pen', color: colorHex, width: baseW, forceLight: forceLight, alpha: 1 }, true);
      return;
    }
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = colorHex; ctx.fillStyle = colorHex;
    if (tool === 'highlighter') {
      var pts = stroke.points || [];
      if (!pts.length) { ctx.restore(); return; }
      var hiW = strokeHighlightWidth(stroke);
      ctx.globalAlpha = forceLight ? 0.30 : (isDarkTheme() ? 0.34 : 0.28);
      ctx.lineWidth = hiW;
      if (pts.length === 1) { ctx.beginPath(); ctx.arc(ptX(pts[0]), ptY(pts[0]), Math.max(1, hiW * 0.5), 0, Math.PI * 2); ctx.fill(); }
      else {
        ctx.beginPath(); ctx.moveTo(ptX(pts[0]), ptY(pts[0]));
        for (var i = 1; i < pts.length; i++) {
          var x1 = ptX(pts[i - 1]), y1 = ptY(pts[i - 1]), x2 = ptX(pts[i]), y2 = ptY(pts[i]);
          ctx.quadraticCurveTo(x1, y1, (x1 + x2) * 0.5, (y1 + y2) * 0.5);
        }
        var last = pts[pts.length - 1]; ctx.lineTo(ptX(last), ptY(last)); ctx.stroke();
      }
    } else if (tool === 'line' || tool === 'arrow') {
      ctx.globalAlpha = 1; ctx.lineWidth = baseW;
      ctx.beginPath(); ctx.moveTo(stroke.x1, stroke.y1); ctx.lineTo(stroke.x2, stroke.y2); ctx.stroke();
      if (tool === 'arrow') {
        var ang = Math.atan2(stroke.y2 - stroke.y1, stroke.x2 - stroke.x1), headLen = Math.max(10, baseW * 3.8);
        ctx.beginPath();
        ctx.moveTo(stroke.x2, stroke.y2); ctx.lineTo(stroke.x2 - headLen * Math.cos(ang - Math.PI / 6), stroke.y2 - headLen * Math.sin(ang - Math.PI / 6));
        ctx.moveTo(stroke.x2, stroke.y2); ctx.lineTo(stroke.x2 - headLen * Math.cos(ang + Math.PI / 6), stroke.y2 - headLen * Math.sin(ang + Math.PI / 6));
        ctx.stroke();
      }
    } else if (tool === 'rect') {
      ctx.globalAlpha = 1; ctx.lineWidth = baseW;
      ctx.beginPath(); ctx.rect(stroke.x1, stroke.y1, stroke.x2 - stroke.x1, stroke.y2 - stroke.y1); ctx.stroke();
    } else if (tool === 'ellipse') {
      ctx.globalAlpha = 1; ctx.lineWidth = baseW;
      var cx = (stroke.x1 + stroke.x2) * 0.5, cy = (stroke.y1 + stroke.y2) * 0.5;
      var rx = Math.max(0.5, Math.abs(stroke.x2 - stroke.x1) * 0.5), ry = Math.max(0.5, Math.abs(stroke.y2 - stroke.y1) * 0.5);
      ctx.beginPath();
      if (typeof ctx.ellipse === 'function') ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      else ctx.arc(cx, cy, (rx + ry) * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function buildSvgPathData(stroke, opts) {
    if (!stroke) return null;
    var forceLight = !!(opts && opts.forceLight), tool = stroke.tool || 'pen';
    var baseW = Number(stroke.width) || 3, colorHex = resolveColorHex(stroke.color || 'ink', forceLight);
    var isHi = tool === 'highlighter', opacity = isHi ? (forceLight ? 0.30 : (isDarkTheme() ? 0.34 : 0.28)) : 1;
    var lineW = isHi ? strokeHighlightWidth(stroke) : baseW;

    if (tool === 'pen' || tool === 'highlighter') {
      var pts = stroke.points || [];
      if (!pts.length) return null;
      if (pts.length === 1) {
        var x0 = round1(ptX(pts[0])), y0 = round1(ptY(pts[0]));
        var w0 = isHi ? lineW : (ptHasP(pts[0]) ? quantizeWidth(baseW, ptP(pts[0])) : baseW), r0 = round2(Math.max(0.75, w0 * 0.5));
        return { kind: 'dot', cx: x0, cy: y0, r: r0, d: 'M' + x0 + ' ' + y0 + ' m-' + r0 + ' 0 a' + r0 + ' ' + r0 + ' 0 1 0 ' + round2(r0 * 2) + ' 0 a' + r0 + ' ' + r0 + ' 0 1 0 -' + round2(r0 * 2) + ' 0', segments: [], width: round2(w0), color: colorHex, opacity: opacity };
      }
      if (tool === 'pen' && hasVariablePressure(pts)) {
        var prevMidX = ptX(pts[0]), prevMidY = ptY(pts[0]), curW = null, curCmds = [], segments = [];
        var flushSeg = function () { if (curCmds.length && curW !== null) { segments.push({ d: curCmds.join(' '), width: curW }); curCmds = []; } };
        for (var j = 1; j < pts.length; j++) {
          var pPrev = pts[j - 1], pCur = pts[j], px1 = ptX(pPrev), py1 = ptY(pPrev), px2 = ptX(pCur), py2 = ptY(pCur);
          var mx = (px1 + px2) * 0.5, my = (py1 + py2) * 0.5, qW = quantizeWidth(baseW, ptHasP(pCur) ? ptP(pCur) : ptP(pPrev));
          if (curW !== null && qW !== curW) flushSeg();
          if (!curCmds.length) { curW = qW; curCmds.push('M' + round1(prevMidX) + ' ' + round1(prevMidY)); }
          curCmds.push('Q' + round1(px1) + ' ' + round1(py1) + ' ' + round1(mx) + ' ' + round1(my));
          prevMidX = mx; prevMidY = my;
        }
        var pLast = pts[pts.length - 1], endW = quantizeWidth(baseW, ptP(pLast));
        if (curW !== null && endW !== curW) flushSeg();
        if (!curCmds.length) { curW = endW; curCmds.push('M' + round1(prevMidX) + ' ' + round1(prevMidY)); }
        curCmds.push('L' + round1(ptX(pLast)) + ' ' + round1(ptY(pLast)));
        flushSeg();
        return { kind: segments.length > 1 ? 'segments' : 'path', d: segments.map(function (s) { return s.d; }).join(' '), segments: segments, width: segments.length === 1 ? segments[0].width : round2(baseW), color: colorHex, opacity: opacity };
      }
      var cmds = ['M' + round1(ptX(pts[0])) + ' ' + round1(ptY(pts[0]))];
      for (var k = 1; k < pts.length; k++) {
        var kx1 = ptX(pts[k - 1]), ky1 = ptY(pts[k - 1]), kx2 = ptX(pts[k]), ky2 = ptY(pts[k]);
        cmds.push('Q' + round1(kx1) + ' ' + round1(ky1) + ' ' + round1((kx1 + kx2) * 0.5) + ' ' + round1((ky1 + ky2) * 0.5));
      }
      var lastPt = pts[pts.length - 1]; cmds.push('L' + round1(ptX(lastPt)) + ' ' + round1(ptY(lastPt)));
      var dStr = cmds.join(' ');
      return { kind: 'path', d: dStr, segments: [{ d: dStr, width: round2(lineW) }], width: round2(lineW), color: colorHex, opacity: opacity };
    }
    var sd = '';
    if (tool === 'line') {
      sd = 'M' + round1(stroke.x1) + ' ' + round1(stroke.y1) + ' L' + round1(stroke.x2) + ' ' + round1(stroke.y2);
    } else if (tool === 'arrow') {
      var ang = Math.atan2(stroke.y2 - stroke.y1, stroke.x2 - stroke.x1), hl = Math.max(10, baseW * 3.8);
      sd = 'M' + round1(stroke.x1) + ' ' + round1(stroke.y1) + ' L' + round1(stroke.x2) + ' ' + round1(stroke.y2) +
        ' M' + round1(stroke.x2) + ' ' + round1(stroke.y2) + ' L' + round1(stroke.x2 - hl * Math.cos(ang - Math.PI / 6)) + ' ' + round1(stroke.y2 - hl * Math.sin(ang - Math.PI / 6)) +
        ' M' + round1(stroke.x2) + ' ' + round1(stroke.y2) + ' L' + round1(stroke.x2 - hl * Math.cos(ang + Math.PI / 6)) + ' ' + round1(stroke.y2 - hl * Math.sin(ang + Math.PI / 6));
    } else if (tool === 'rect') {
      var rx = Math.min(stroke.x1, stroke.x2), ry = Math.min(stroke.y1, stroke.y2);
      sd = 'M' + round1(rx) + ' ' + round1(ry) + ' H' + round1(rx + Math.abs(stroke.x2 - stroke.x1)) + ' V' + round1(ry + Math.abs(stroke.y2 - stroke.y1)) + ' H' + round1(rx) + ' Z';
    } else if (tool === 'ellipse') {
      var ecx = (stroke.x1 + stroke.x2) * 0.5, ecy = (stroke.y1 + stroke.y2) * 0.5;
      var erx = Math.max(0.5, Math.abs(stroke.x2 - stroke.x1) * 0.5), ery = Math.max(0.5, Math.abs(stroke.y2 - stroke.y1) * 0.5);
      sd = 'M' + round1(ecx - erx) + ' ' + round1(ecy) + ' A' + round1(erx) + ' ' + round1(ery) + ' 0 1 0 ' + round1(ecx + erx) + ' ' + round1(ecy) + ' A' + round1(erx) + ' ' + round1(ery) + ' 0 1 0 ' + round1(ecx - erx) + ' ' + round1(ecy) + ' Z';
    } else return null;
    return { kind: 'path', d: sd, segments: [{ d: sd, width: round2(lineW) }], width: round2(lineW), color: colorHex, opacity: 1 };
  }

  function snapShapeEnd(tool, x1, y1, x2, y2, shiftKey) {
    if (!shiftKey) return { x: round1(x2), y: round1(y2) };
    var dx = x2 - x1, dy = y2 - y1;
    if (tool === 'line' || tool === 'arrow') {
      var snapped = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), dist = Math.sqrt(dx * dx + dy * dy);
      return { x: round1(x1 + Math.cos(snapped) * dist), y: round1(y1 + Math.sin(snapped) * dist) };
    }
    if (tool === 'rect' || tool === 'ellipse') {
      var side = Math.max(Math.abs(dx), Math.abs(dy));
      return { x: round1(x1 + (dx >= 0 ? side : -side)), y: round1(y1 + (dy >= 0 ? side : -side)) };
    }
    return { x: round1(x2), y: round1(y2) };
  }

  /* ---------------- 3. 双层增量画布渲染器（staticCanvas + liveCanvas） ---------------- */
  function createDualCanvasRenderer(staticCanvas, liveCanvas, opts) {
    var options = opts || {};
    var width = Number(options.width) || (staticCanvas && staticCanvas.width) || 600;
    var height = Number(options.height) || (staticCanvas && staticCanvas.height) || 400;
    var dpr = Number(options.dpr) || 1, forceLight = !!options.forceLight;
    var staticCtx = (staticCanvas && typeof staticCanvas.getContext === 'function') ? staticCanvas.getContext('2d') : null;
    var liveCtx = (liveCanvas && typeof liveCanvas.getContext === 'function') ? liveCanvas.getContext('2d') : null;
    var activeStroke = null, dirtyRect = null, incDrawnCount = 0, incPrevMidX = 0, incPrevMidY = 0;
    var inkParts = [], tipBox = null;

    function applySize(cv, ctx, w, h, ratio) {
      if (!cv) return;
      var pw = Math.max(1, Math.round(w * ratio)), ph = Math.max(1, Math.round(h * ratio));
      if (cv.width !== pw) cv.width = pw;
      if (cv.height !== ph) cv.height = ph;
      if (ctx && typeof ctx.setTransform === 'function') ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    function resize(nextW, nextH, nextDpr) {
      width = Math.max(1, Math.round(Number(nextW) || width));
      height = Math.max(1, Math.round(Number(nextH) || height));
      dpr = Math.max(1, Math.min(3, Number(nextDpr) || dpr || 1));
      applySize(staticCanvas, staticCtx, width, height, dpr);
      applySize(liveCanvas, liveCtx, width, height, dpr);
      dirtyRect = null;
    }
    function clearLive(fullClear) {
      if (!liveCtx) { dirtyRect = null; return; }
      if (fullClear) liveCtx.clearRect(0, 0, width, height);
      else if (dirtyRect) {
        var x = Math.max(0, Math.floor(dirtyRect.minX) - 3), y = Math.max(0, Math.floor(dirtyRect.minY) - 3);
        var x2 = Math.min(width, Math.ceil(dirtyRect.maxX) + 3), y2 = Math.min(height, Math.ceil(dirtyRect.maxY) + 3);
        if (x2 > x && y2 > y) liveCtx.clearRect(x, y, x2 - x, y2 - y);
      }
      dirtyRect = null;
    }
    function redrawLiveWhole() {
      clearLive(false);
      if (!liveCtx || !activeStroke) return;
      drawStroke(liveCtx, activeStroke, { forceLight: forceLight });
      var box = computeStrokeBBox(activeStroke);
      if (box) dirtyRect = { minX: box.minX - 6, minY: box.minY - 6, maxX: box.maxX + 6, maxY: box.maxY + 6 };
    }
    /* 贝塞尔曲线的最后半段还会随下一帧改变。先预览到笔尖，下一帧只恢复
       预览占用的小块及与它相交的旧曲线，交叉笔迹不留白，不读回像素。 */
    function paintPenBatch() {
      var st = activeStroke, pts = st.points;
      if (!pts || !pts.length) return;
      var style = { tool: 'pen', color: st.color, width: st.width, forceLight: forceLight,
        hasPressure: ptHasP(pts[0]), prevMidX: incPrevMidX, prevMidY: incPrevMidY, endCount: pts.length };
      if (tipBox) {
        var restored = withCleanRegion(liveCtx, tipBox, dpr, null, function (area) {
          for (var i = 0; i < inkParts.length; i++) {
            var part = inkParts[i];
            if (overlaps(area, part.box)) drawIncrementalSegment(liveCtx, pts, part.from, part.style, false);
          }
        });
        if (!restored) { redrawLiveWhole(); return; }
      }
      var res = drawIncrementalSegment(liveCtx, pts, incDrawnCount, style, false);
      inkParts.push({ from: incDrawnCount, style: style, box: res.dirtyRect });
      incDrawnCount = res.drawnCount; incPrevMidX = res.prevMidX; incPrevMidY = res.prevMidY;
      dirtyRect = mergeDirtyRects(dirtyRect, res.dirtyRect);
      if (pts.length > 1) {
        tipBox = drawIncrementalSegment(liveCtx, pts, incDrawnCount, {
          tool: 'pen', color: st.color, width: st.width, forceLight: forceLight,
          hasPressure: style.hasPressure, prevMidX: incPrevMidX, prevMidY: incPrevMidY
        }, true).dirtyRect;
        dirtyRect = mergeDirtyRects(dirtyRect, tipBox);
      }
    }
    function beginStroke(stroke) {
      clearLive(false);
      activeStroke = stroke || null; incDrawnCount = 0; incPrevMidX = 0; incPrevMidY = 0; inkParts = []; tipBox = null;
      if (!activeStroke || !liveCtx) return;
      if (activeStroke.tool === 'pen') paintPenBatch(); else redrawLiveWhole();
    }
    function appendPoints(points) {
      if (!activeStroke || !Array.isArray(points) || !points.length) return;
      if (!Array.isArray(activeStroke.points)) activeStroke.points = [];
      for (var i = 0; i < points.length; i++) activeStroke.points.push(points[i]);
      if (!liveCtx) return;
      if (activeStroke.tool === 'pen') paintPenBatch(); else redrawLiveWhole();
    }
    function updateShapeEnd(x2, y2) {
      if (!activeStroke) return;
      activeStroke.x2 = x2; activeStroke.y2 = y2;
      redrawLiveWhole();
    }
    function commitStroke(commitOpts) {
      var st = activeStroke;
      if (!st) { clearLive(false); return null; }
      inkParts = []; tipBox = null;
      if (staticCtx && !(commitOpts && commitOpts.skipStatic === true)) drawStroke(staticCtx, st, { forceLight: forceLight });
      var box = computeStrokeBBox(st);
      activeStroke = null; incDrawnCount = 0; clearLive(false);
      return { stroke: st, bbox: box };
    }
    function cancelStroke() { activeStroke = null; inkParts = []; tipBox = null; incDrawnCount = 0; clearLive(false); }
    function redrawRegion(strokes, region, drawBackgroundFn, view) {
      return withCleanRegion(staticCtx, region, dpr, view, function (area) {
        if (drawBackgroundFn) drawBackgroundFn(staticCtx, width, height);
        for (var i = 0; i < strokes.length; i++) {
          if (overlaps(getCachedStrokeBBox(strokes[i]), area)) drawStroke(staticCtx, strokes[i], { forceLight: forceLight });
        }
      });
    }
    function redrawStatic(strokes, drawBackgroundFn) {
      if (!staticCtx) return;
      staticCtx.clearRect(0, 0, width, height);
      if (typeof drawBackgroundFn === 'function') drawBackgroundFn(staticCtx, width, height);
      if (!Array.isArray(strokes)) return;
      for (var i = 0; i < strokes.length; i++) drawStroke(staticCtx, strokes[i], { forceLight: forceLight });
    }
    return {
      resize: resize, clearLive: clearLive, beginStroke: beginStroke, appendPoints: appendPoints, redrawRegion: redrawRegion,
      updateShapeEnd: updateShapeEnd, commitStroke: commitStroke, cancelStroke: cancelStroke, redrawStatic: redrawStatic,
      getActiveStroke: function () { return activeStroke; },
      getDirtyRect: function () { return dirtyRect ? Object.assign({}, dirtyRect) : null; },
      getSize: function () { return { width: width, height: height, dpr: dpr }; },
      destroy: function () { cancelStroke(); staticCtx = null; liveCtx = null; }
    };
  }

  /* ---------------- 4. 整划擦除几何命中引擎 ---------------- */
  function distSqPointToSegment(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1, lenSq = dx * dx + dy * dy;
    if (lenSq === 0) { var ex = px - x1, ey = py - y1; return ex * ex + ey * ey; }
    var t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    if (t < 0) t = 0; else if (t > 1) t = 1;
    var rx = px - (x1 + t * dx), ry = py - (y1 + t * dy);
    return rx * rx + ry * ry;
  }
  function segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
    var abx = bx - ax, aby = by - ay, cdx = dx - cx, cdy = dy - cy;
    var c1 = abx * (cy - ay) - aby * (cx - ax), c2 = abx * (dy - ay) - aby * (dx - ax);
    if ((c1 > 0 && c2 > 0) || (c1 < 0 && c2 < 0)) return false;
    var c3 = cdx * (ay - cy) - cdy * (ax - cx), c4 = cdx * (by - cy) - cdy * (bx - cx);
    if ((c3 > 0 && c4 > 0) || (c3 < 0 && c4 < 0)) return false;
    if (c1 === 0 && c2 === 0 && c3 === 0 && c4 === 0) {
      return !(Math.max(ax, bx) < Math.min(cx, dx) || Math.max(cx, dx) < Math.min(ax, bx) ||
        Math.max(ay, by) < Math.min(cy, dy) || Math.max(cy, dy) < Math.min(ay, by));
    }
    return true;
  }
  function distSqSegmentToSegment(ax, ay, bx, by, cx, cy, dx, dy) {
    if (ax === bx && ay === by) return distSqPointToSegment(ax, ay, cx, cy, dx, dy);
    if (cx === dx && cy === dy) return distSqPointToSegment(cx, cy, ax, ay, bx, by);
    if (segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy)) return 0;
    var d1 = distSqPointToSegment(ax, ay, cx, cy, dx, dy), d2 = distSqPointToSegment(bx, by, cx, cy, dx, dy);
    var d3 = distSqPointToSegment(cx, cy, ax, ay, bx, by), d4 = distSqPointToSegment(dx, dy, ax, ay, bx, by);
    var m1 = d1 < d2 ? d1 : d2, m2 = d3 < d4 ? d3 : d4;
    return m1 < m2 ? m1 : m2;
  }
  function ellipseHitPoint(cx, cy, rx, ry, px, py, pad) {
    var dx = px - cx, dy = py - cy, norm = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
    var band = pad / Math.min(rx, ry), lo = Math.max(0, 1 - band), hi = 1 + band;
    return norm >= lo * lo && norm <= hi * hi;
  }
  function hitTestStroke(stroke, x1, y1, x2, y2, radius) {
    if (!stroke) return false;
    var tool = stroke.tool || 'pen', baseW = Number(stroke.width) || 2.5;
    var halfStroke = tool === 'highlighter' ? (strokeHighlightWidth(stroke) * 0.5) : (baseW * 0.7);
    var pad = Math.max(Number(radius) || 14, halfStroke + 4), sb = getCachedStrokeBBox(stroke);
    if (sb) {
      if (sb.maxX < Math.min(x1, x2) - pad || sb.minX > Math.max(x1, x2) + pad ||
          sb.maxY < Math.min(y1, y2) - pad || sb.minY > Math.max(y1, y2) + pad) return false;
    }
    var padSq = pad * pad;
    if (tool === 'pen' || tool === 'highlighter') {
      var pts = stroke.points || [];
      if (!pts.length) return false;
      if (pts.length === 1) return distSqPointToSegment(ptX(pts[0]), ptY(pts[0]), x1, y1, x2, y2) <= padSq;
      for (var i = 1; i < pts.length; i++) {
        if (distSqSegmentToSegment(x1, y1, x2, y2, ptX(pts[i - 1]), ptY(pts[i - 1]), ptX(pts[i]), ptY(pts[i])) <= padSq) return true;
      }
      return false;
    }
    if (tool === 'line' || tool === 'arrow') return distSqSegmentToSegment(x1, y1, x2, y2, stroke.x1, stroke.y1, stroke.x2, stroke.y2) <= padSq;
    if (tool === 'rect') {
      var minX = Math.min(stroke.x1, stroke.x2), maxX = Math.max(stroke.x1, stroke.x2);
      var minY = Math.min(stroke.y1, stroke.y2), maxY = Math.max(stroke.y1, stroke.y2);
      return distSqSegmentToSegment(x1, y1, x2, y2, minX, minY, maxX, minY) <= padSq ||
        distSqSegmentToSegment(x1, y1, x2, y2, maxX, minY, maxX, maxY) <= padSq ||
        distSqSegmentToSegment(x1, y1, x2, y2, maxX, maxY, minX, maxY) <= padSq ||
        distSqSegmentToSegment(x1, y1, x2, y2, minX, maxY, minX, minY) <= padSq;
    }
    if (tool === 'ellipse') {
      var cx = (stroke.x1 + stroke.x2) * 0.5, cy = (stroke.y1 + stroke.y2) * 0.5;
      var rx = Math.max(2, Math.abs(stroke.x2 - stroke.x1) * 0.5), ry = Math.max(2, Math.abs(stroke.y2 - stroke.y1) * 0.5);
      if (ellipseHitPoint(cx, cy, rx, ry, x1, y1, pad)) return true;
      if (x1 === x2 && y1 === y2) return false;
      var dx = x2 - x1, dy = y2 - y1, segLen = Math.sqrt(dx * dx + dy * dy);
      var steps = Math.min(64, Math.max(1, Math.ceil(segLen / Math.max(4, pad * 0.5))));
      for (var s = 1; s <= steps; s++) {
        var t = s / steps;
        if (ellipseHitPoint(cx, cy, rx, ry, x1 + dx * t, y1 + dy * t, pad)) return true;
      }
      return false;
    }
    return false;
  }
  function hitTestStrokes(strokes, x1, y1, x2, y2, radius) {
    var hits = [];
    if (!Array.isArray(strokes) || !strokes.length) return hits;
    for (var i = 0; i < strokes.length; i++) if (hitTestStroke(strokes[i], x1, y1, x2, y2, radius)) hits.push(i);
    return hits;
  }

  function clipSegmentToRect(x1, y1, x2, y2, rect) {
    if (!rect || !isFinite(x1) || !isFinite(y1) || !isFinite(x2) || !isFinite(y2)) return null;
    var left = rect.left, right = rect.right !== undefined ? rect.right : (rect.left + rect.width);
    var top = rect.top, bottom = rect.bottom !== undefined ? rect.bottom : (rect.top + rect.height);
    if (right < left || bottom < top) return null;
    if (x1 === x2 && y1 === y2) {
      return (x1 >= left && x1 <= right && y1 >= top && y1 <= bottom) ? { x1: x1, y1: y1, x2: x2, y2: y2 } : null;
    }
    var dx = x2 - x1, dy = y2 - y1, t0 = 0, t1 = 1;
    var p = [-dx, dx, -dy, dy];
    var q = [x1 - left, right - x1, y1 - top, bottom - y1];
    for (var i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] < 0) return null; }
      else {
        var r = q[i] / p[i];
        if (p[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; }
        else { if (r < t0) return null; if (r < t1) t1 = r; }
      }
    }
    return { x1: x1 + t0 * dx, y1: y1 + t0 * dy, x2: x1 + t1 * dx, y2: y1 + t1 * dy };
  }

  global.InkEngine = {
    DEFAULT_PALM_REJECT_MS: DEFAULT_PALM_REJECT_MS,
    DEFAULT_PRESSURE_ALPHA: DEFAULT_PRESSURE_ALPHA,
    isTailEraserEvent: isTailEraserEvent,
    isBarrelButtonEvent: isBarrelButtonEvent,
    quantizeWidth: quantizeWidth,
    smoothPressure: smoothPressure,
    beginOnCanvas: beginOnCanvas,
    finishActiveInput: function () { if (activeOwner) activeOwner.end('layout-change'); },
    createPointerController: createPointerController,
    createDualCanvasRenderer: createDualCanvasRenderer,
    drawStroke: drawStroke,
    drawIncrementalSegment: drawIncrementalSegment,
    computeStrokeBBox: computeStrokeBBox, getCachedStrokeBBox: getCachedStrokeBBox, mergeDirtyRects: mergeDirtyRects,
    buildSvgPathData: buildSvgPathData,
    snapShapeEnd: snapShapeEnd,
    hitTestStroke: hitTestStroke,
    hitTestStrokes: hitTestStrokes,
    clipSegmentToRect: clipSegmentToRect,
    distSqPointToSegment: distSqPointToSegment,
    distSqSegmentToSegment: distSqSegmentToSegment
  };
})(typeof window !== 'undefined' ? window : this);
