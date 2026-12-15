/* ==========================================================================
   handwriting-pad-dual.js — 大题双栏答题工作台 & 空白行智能切片高清导图引擎
   --------------------------------------------------------------------------
   从 handwriting-pad.js 按单一职责拆出：
   1. 空白行谷底检测与多图高清切片导出（消灭“面条图”，并支持左右并排拼版兜底）；
   2. 全屏双栏答题工作台浮层（左题干可无缝批注/滚屏 + 左下答卷① ｜ 右答卷②，草稿纸浮出协同）；
   3. 接入 InkEngine 整划擦除几何命中与 InkSession 模态栈/滚动布局同步。
   严格 ES5 IIFE（仅 var / function），零外部依赖。
   ========================================================================== */
(function (global) {
  'use strict';

  var h = UI.h;
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var SLICE_MAX_HEIGHT = 1550;
  var MAX_EXPORT_IMAGES = 4;
  var lightboxEl = null;
  var hwBoundsMap = (typeof WeakMap === 'function') ? new WeakMap() : null;

  function doc() { return global.document; }

  function getStrokeBBox(stroke) {
    if (!stroke) return null;
    if (hwBoundsMap) {
      var hit = hwBoundsMap.get(stroke);
      if (hit !== undefined) return hit;
    }
    var b = null;
    if (stroke.tool === 'pen') {
      var pts = stroke.points || [];
      if (pts.length) {
        var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (var i = 0; i < pts.length; i++) {
          var px = pts[i][0], py = pts[i][1];
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
        }
        b = { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
      }
    } else if (stroke.tool === 'line' || stroke.tool === 'arrow') {
      b = {
        minX: Math.min(stroke.x1, stroke.x2),
        minY: Math.min(stroke.y1, stroke.y2),
        maxX: Math.max(stroke.x1, stroke.x2),
        maxY: Math.max(stroke.y1, stroke.y2)
      };
    }
    if (hwBoundsMap && b) hwBoundsMap.set(stroke, b);
    return b;
  }

  function distSqToSegment(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
    if (len2 === 0) { var ex = px - x1, ey = py - y1; return ex * ex + ey * ey; }
    var t = ((px - x1) * dx + (py - y1) * dy) / len2;
    if (t < 0) t = 0; else if (t > 1) t = 1;
    var rx = px - (x1 + t * dx), ry = py - (y1 + t * dy);
    return rx * rx + ry * ry;
  }

  function segsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
    var abx = bx - ax, aby = by - ay, cdx = dx - cx, cdy = dy - cy;
    var c1 = abx * (cy - ay) - aby * (cx - ax);
    var c2 = abx * (dy - ay) - aby * (dx - ax);
    if ((c1 > 0 && c2 > 0) || (c1 < 0 && c2 < 0)) return false;
    var c3 = cdx * (ay - cy) - cdy * (ax - cx);
    var c4 = cdx * (by - cy) - cdy * (bx - cx);
    if ((c3 > 0 && c4 > 0) || (c3 < 0 && c4 < 0)) return false;
    if (c1 === 0 && c2 === 0 && c3 === 0 && c4 === 0) {
      return !(Math.max(ax, bx) < Math.min(cx, dx) || Math.max(cx, dx) < Math.min(ax, bx) ||
        Math.max(ay, by) < Math.min(cy, dy) || Math.max(cy, dy) < Math.min(ay, by));
    }
    return true;
  }

  function distSqSegToSeg(ax, ay, bx, by, cx, cy, dx, dy) {
    if (ax === bx && ay === by) return distSqToSegment(ax, ay, cx, cy, dx, dy);
    if (cx === dx && cy === dy) return distSqToSegment(cx, cy, ax, ay, bx, by);
    if (segsIntersect(ax, ay, bx, by, cx, cy, dx, dy)) return 0;
    var d1 = distSqToSegment(ax, ay, cx, cy, dx, dy);
    var d2 = distSqToSegment(bx, by, cx, cy, dx, dy);
    var d3 = distSqToSegment(cx, cy, ax, ay, bx, by);
    var d4 = distSqToSegment(dx, dy, ax, ay, bx, by);
    var m1 = d1 < d2 ? d1 : d2, m2 = d3 < d4 ? d3 : d4;
    return m1 < m2 ? m1 : m2;
  }

  function strokeHitsSegment(stroke, x1, y1, x2, y2, radius) {
    if (!stroke) return false;
    if (global.InkEngine && typeof InkEngine.hitTestStroke === 'function') {
      return InkEngine.hitTestStroke(stroke, x1, y1, x2, y2, radius || 14);
    }
    var r = (radius || 14) + (stroke.width || 2.6) * 0.6;
    var b = getStrokeBBox(stroke);
    if (b) {
      var qMinX = (x1 < x2 ? x1 : x2) - r, qMaxX = (x1 > x2 ? x1 : x2) + r;
      var qMinY = (y1 < y2 ? y1 : y2) - r, qMaxY = (y1 > y2 ? y1 : y2) + r;
      if (b.maxX < qMinX || b.minX > qMaxX || b.maxY < qMinY || b.minY > qMaxY) return false;
    }
    var r2 = r * r;
    if (stroke.tool === 'pen') {
      var pts = stroke.points || [];
      if (!pts.length) return false;
      if (pts.length === 1) return distSqToSegment(pts[0][0], pts[0][1], x1, y1, x2, y2) <= r2;
      for (var i = 1; i < pts.length; i++) {
        if (distSqSegToSeg(x1, y1, x2, y2, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]) <= r2) return true;
      }
      return false;
    }
    if (stroke.tool === 'line' || stroke.tool === 'arrow') {
      return distSqSegToSeg(x1, y1, x2, y2, stroke.x1, stroke.y1, stroke.x2, stroke.y2) <= r2;
    }
    return false;
  }

  function svgIcon(name) {
    var d = doc();
    if (!d || typeof d.createElementNS !== 'function') return h('span');
    var svg = d.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.7');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    function add(tag, attrs) {
      var el = d.createElementNS(SVG_NS, tag);
      Object.keys(attrs).forEach(function (k) { el.setAttribute(k, String(attrs[k])); });
      svg.appendChild(el);
    }
    if (name === 'pen') {
      add('path', { d: 'M13.8 3.6l2.6 2.6-8.9 8.9-3.6 1 1-3.6 8.9-8.9z' });
      add('path', { d: 'M11.7 5.7l2.6 2.6' });
    } else if (name === 'line') {
      add('line', { x1: 4, y1: 16, x2: 16, y2: 4 });
    } else if (name === 'arrow') {
      add('line', { x1: 4, y1: 16, x2: 16, y2: 4 });
      add('polyline', { points: '9.5,4 16,4 16,10.5' });
    } else if (name === 'eraser') {
      add('path', { d: 'M11.5 4.2l4.8 4.8-6.4 6.4H5.7l-2.3-2.3 8.1-8.9z' });
      add('line', { x1: 8.8, y1: 15.4, x2: 16.5, y2: 15.4 });
    } else if (name === 'undo') {
      add('path', { d: 'M6 7.5H13a3.5 3.5 0 1 1 0 7H9.5' });
      add('polyline', { points: '8.5,4.8 5.5,7.5 8.5,10.2' });
    } else if (name === 'redo') {
      add('path', { d: 'M14 7.5H7a3.5 3.5 0 1 0 0 7h3.5' });
      add('polyline', { points: '11.5,4.8 14.5,7.5 11.5,10.2' });
    } else if (name === 'clear') {
      add('path', { d: 'M4.5 6h11' });
      add('path', { d: 'M7.5 6V4.4c0-.5.4-.9.9-.9h3.2c.5 0 .9.4.9.9V6' });
      add('path', { d: 'M6 6l.8 9.6c.1.8.7 1.4 1.5 1.4h3.4c.8 0 1.4-.6 1.5-1.4L14 6' });
    } else if (name === 'extend') {
      add('line', { x1: 10, y1: 4, x2: 10, y2: 16 });
      add('polyline', { points: '6.5,12.5 10,16 13.5,12.5' });
      add('line', { x1: 5, y1: 4, x2: 15, y2: 4 });
    } else if (name === 'keyboard') {
      add('rect', { x: 2.5, y: 5, width: 15, height: 10, rx: 1.8 });
      add('line', { x1: 5.5, y1: 8.5, x2: 6.5, y2: 8.5 });
      add('line', { x1: 9.5, y1: 8.5, x2: 10.5, y2: 8.5 });
      add('line', { x1: 13.5, y1: 8.5, x2: 14.5, y2: 8.5 });
      add('line', { x1: 6.5, y1: 12, x2: 13.5, y2: 12 });
    } else if (name === 'ocr') {
      add('path', { d: 'M4 7V4.5h2.5M13.5 4.5H16V7M16 13v2.5h-2.5M6.5 15.5H4V13' });
      add('path', { d: 'M7 13l3-6 3 6' });
      add('line', { x1: 8.2, y1: 10.8, x2: 11.8, y2: 10.8 });
    } else if (name === 'dual') {
      add('rect', { x: 2.5, y: 3.5, width: 15, height: 13, rx: 2 });
      add('line', { x1: 10, y1: 3.5, x2: 10, y2: 16.5 });
      add('line', { x1: 2.5, y1: 9.2, x2: 10, y2: 9.2 });
    } else if (name === 'collapse') {
      add('polyline', { points: '8,4 8,8 4,8' });
      add('polyline', { points: '12,16 12,12 16,12' });
      add('line', { x1: 3.5, y1: 3.5, x2: 8, y2: 8 });
      add('line', { x1: 16.5, y1: 16.5, x2: 12, y2: 12 });
    } else if (name === 'scratchpad') {
      add('rect', { x: 3.5, y: 3, width: 13, height: 14, rx: 1.8 });
      add('line', { x1: 6.5, y1: 7, x2: 13.5, y2: 7 });
      add('line', { x1: 6.5, y1: 10.5, x2: 13.5, y2: 10.5 });
      add('line', { x1: 6.5, y1: 14, x2: 10.5, y2: 14 });
    }
    return svg;
  }

  function openImageLightbox(dataUrl, caption) {
    var d = doc();
    if (!d || !d.body || !dataUrl) return;
    if (!lightboxEl) {
      lightboxEl = h('div#hwImageLightbox.hw-lightbox.hw-img-lightbox', { hidden: true, role: 'dialog', 'aria-modal': 'true', 'aria-label': '手写答卷原图' });
      lightboxEl.addEventListener('click', function (e) {
        if (e.target === lightboxEl) closeImageLightbox();
      });
      d.body.appendChild(lightboxEl);
    }
    UI.clear(lightboxEl);
    var closeBtn = h('button.hw-lightbox-close', { type: 'button', text: '关闭 (ESC)', onclick: closeImageLightbox });
    var img = h('img.hw-lightbox-img', { src: dataUrl, alt: caption || '手写答卷原图' });
    lightboxEl.appendChild(h('div.hw-lightbox-card', [
      h('div.hw-lightbox-head', [
        h('span', { text: caption || '我的手写答卷原图' }),
        closeBtn
      ]),
      h('div.hw-lightbox-body', [img])
    ]));
    lightboxEl.hidden = false;
    if (lightboxEl.removeAttribute) lightboxEl.removeAttribute('hidden');
    if (global.InkSession && typeof InkSession.pushModal === 'function') {
      InkSession.pushModal('hw-lightbox', { suspendNav: true });
    }
  }

  function closeImageLightbox() {
    if (!lightboxEl || lightboxEl.hidden) return false;
    lightboxEl.hidden = true;
    if (lightboxEl.setAttribute) lightboxEl.setAttribute('hidden', '');
    if (global.InkSession && typeof InkSession.popModal === 'function') {
      InkSession.popModal('hw-lightbox');
    }
    return true;
  }

  function isLightboxOpen() {
    return !!(lightboxEl && !lightboxEl.hidden && lightboxEl.isConnected !== false);
  }

  function createSlotState(index, label, unit, height) {
    return {
      index: index,
      label: label,
      unit: unit || '',
      strokes: [],
      height: height,
      canvas: null,
      liveCanvas: null,
      staticCanvas: null,
      stageEl: null,
      wrap: null,
      renderer: null,
      pointerCtrl: null,
      width: 600,
      dpr: 1,
      lockedDpr: 0,
      lastThemeTag: '',
      hasPlaceholder: false,
      activePointerId: null,
      pointerMode: '',
      activeStroke: null,
      tempEraser: false,
      eraseSnapshot: null,
      eraseChanged: false,
      lastErasePt: null,
      smoothPressure: 0.5,
      rectCache: null,
      redrawRaf: null,
      staticKey: '',
      staticDirty: true,
      staticMeta: null
    };
  }

  function findSafeCutY(slot, minY, maxY, targetY) {
    var span = maxY - minY;
    if (span <= 240) return targetY;
    var bucket = 8;
    var count = Math.max(1, Math.ceil(span / bucket));
    var occ = new Array(count);
    for (var bi = 0; bi < count; bi++) occ[bi] = 0;
    for (var i = 0; i < slot.strokes.length; i++) {
      var st = slot.strokes[i];
      var y0 = Infinity, y1 = -Infinity;
      if (st.tool === 'pen' && Array.isArray(st.points)) {
        for (var j = 0; j < st.points.length; j++) {
          var py = Number(st.points[j][1]);
          if (isFinite(py)) { if (py < y0) y0 = py; if (py > y1) y1 = py; }
        }
      } else if (st.tool === 'line' || st.tool === 'arrow') {
        var ly1 = Number(st.y1), ly2 = Number(st.y2);
        if (isFinite(ly1) && isFinite(ly2)) { y0 = Math.min(ly1, ly2); y1 = Math.max(ly1, ly2); }
      }
      if (!isFinite(y0)) continue;
      var b0 = Math.max(0, Math.floor((y0 - minY) / bucket));
      var b1 = Math.min(count - 1, Math.floor((y1 - minY) / bucket));
      for (var k = b0; k <= b1; k++) occ[k]++;
    }
    var targetIdx = Math.max(0, Math.min(count - 1, Math.round((targetY - minY) / bucket)));
    var searchRadius = Math.min(28, Math.floor(count * 0.25));
    var lo = Math.max(2, targetIdx - searchRadius);
    var hi = Math.min(count - 3, targetIdx + searchRadius);
    var bestIdx = targetIdx;
    var bestScore = Infinity;
    for (var idx = lo; idx <= hi; idx++) {
      var density = occ[idx] + (occ[idx - 1] || 0) * 0.35 + (occ[idx + 1] || 0) * 0.35;
      var distPenalty = Math.abs(idx - targetIdx) * 0.04;
      var score = density * 10 + distPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    }
    return minY + (bestIdx + 0.5) * bucket;
  }

  function encodeCanvasToDataUrl(cv) {
    try {
      // 白底手写卷面优先导出高清晰 JPEG(0.85)，体积约为 PNG 的 1/3，加快上传与模型读图
      var jpg = cv.toDataURL('image/jpeg', 0.85);
      if (jpg && jpg.indexOf('data:image/jpeg') === 0) {
        if (jpg.length <= 1200000) return jpg;
        var jpgCompact = cv.toDataURL('image/jpeg', 0.76);
        if (jpgCompact && jpgCompact.indexOf('data:image/jpeg') === 0) return jpgCompact;
        return jpg;
      }
      return cv.toDataURL('image/png');
    } catch (e) {
      return '';
    }
  }

  function renderSlotBandToDataUrl(slot, sx, sy, sw, sh, headerLabel, drawStrokeFn) {
    var d = doc();
    if (!d || typeof d.createElement !== 'function') return '';
    var headerH = headerLabel ? 30 : 0;
    var totalH = sh + headerH;
    var sc = Math.min(1.8, Math.max(1, Math.min(1440 / sw, 1600 / totalH)));
    var out = d.createElement('canvas');
    var ctx = out.getContext ? out.getContext('2d') : null;
    if (!ctx) return '';
    out.width = Math.max(320, Math.round(sw * sc));
    out.height = Math.max(120, Math.round(totalH * sc));
    try {
      ctx.setTransform(sc, 0, 0, sc, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, sw, totalH);
      if (headerLabel) {
        ctx.fillStyle = '#eef5f3';
        ctx.fillRect(8, 6, Math.max(120, sw - 16), 22);
        ctx.fillStyle = '#14493f';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(headerLabel, 14, 21);
      }
      ctx.save();
      ctx.translate(-sx, headerH - sy);
      for (var m = 0; m < slot.strokes.length; m++) {
        drawStrokeFn(ctx, slot.strokes[m], true);
      }
      ctx.restore();
      return encodeCanvasToDataUrl(out);
    } finally {
      out.width = 0;
      out.height = 0;
    }
  }

  function exportSlotSlices(slot, labelPrefix, maxSlices, helpers) {
    if (!slot || !slot.strokes.length) return [];
    var b = helpers.computeBounds(slot);
    var pad = 28;
    var sx = b ? Math.max(0, Math.floor(b.minX - pad)) : 0;
    var sy = b ? Math.max(0, Math.floor(b.minY - pad)) : 0;
    var sw = b ? Math.max(280, Math.min(slot.width, Math.ceil(b.maxX + pad)) - sx) : Math.max(320, slot.width);
    var sh = b ? Math.max(110, Math.min(slot.height, Math.ceil(b.maxY + pad)) - sy) : Math.max(140, slot.height);
    var limit = Math.max(1, maxSlices || 2);
    if (sh <= SLICE_MAX_HEIGHT || limit <= 1) {
      var single = renderSlotBandToDataUrl(slot, sx, sy, sw, sh, labelPrefix || '', helpers.drawStroke);
      return single ? [single] : [];
    }
    var sliceCount = Math.min(limit, Math.max(2, Math.ceil(sh / SLICE_MAX_HEIGHT)));
    var cuts = [sy];
    for (var ci = 1; ci < sliceCount; ci++) {
      var ideal = sy + (sh * ci) / sliceCount;
      var cut = findSafeCutY(slot, sy, sy + sh, ideal);
      if (cut > cuts[cuts.length - 1] + 120 && cut < sy + sh - 120) {
        cuts.push(Math.round(cut));
      }
    }
    cuts.push(sy + sh);
    var outImgs = [];
    for (var si = 0; si < cuts.length - 1; si++) {
      var yTop = Math.max(0, cuts[si] - (si > 0 ? 12 : 0));
      var yBot = Math.min(slot.height, cuts[si + 1] + (si < cuts.length - 2 ? 12 : 0));
      var bandH = Math.max(100, yBot - yTop);
      var hdr = labelPrefix
        ? (labelPrefix + '（第 ' + (si + 1) + '/' + (cuts.length - 1) + ' 段）')
        : ('【答卷 · 第 ' + (si + 1) + '/' + (cuts.length - 1) + ' 段】');
      var url = renderSlotBandToDataUrl(slot, sx, yTop, sw, bandH, hdr, helpers.drawStroke);
      if (url) outImgs.push(url);
    }
    return outImgs;
  }

  function exportDualSideBySideImage(s0, s1, helpers) {
    var d = doc();
    if (!d || typeof d.createElement !== 'function') return '';
    var pad = 24;
    function boundsOf(sl) {
      var b = helpers.computeBounds(sl);
      var sx = b ? Math.max(0, Math.floor(b.minX - pad)) : 0;
      var sy = b ? Math.max(0, Math.floor(b.minY - pad)) : 0;
      var sw = b ? Math.max(280, Math.min(sl.width, Math.ceil(b.maxX + pad)) - sx) : Math.max(320, sl.width);
      var sh = b ? Math.max(140, Math.min(sl.height, Math.ceil(b.maxY + pad)) - sy) : Math.max(160, sl.height);
      return { sx: sx, sy: sy, sw: sw, sh: sh };
    }
    var b0 = boundsOf(s0);
    var b1 = boundsOf(s1);
    var headerH = 30;
    var gap = 20;
    var totalW = b0.sw + gap + b1.sw + 16;
    var totalH = headerH + Math.max(b0.sh, b1.sh) + 12;
    var sc = Math.min(1.5, Math.max(0.85, Math.min(1920 / totalW, 1800 / totalH)));
    var out = d.createElement('canvas');
    var ctx = out.getContext ? out.getContext('2d') : null;
    if (!ctx) return '';
    out.width = Math.max(480, Math.round(totalW * sc));
    out.height = Math.max(200, Math.round(totalH * sc));
    try {
      ctx.setTransform(sc, 0, 0, sc, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, totalW, totalH);
      ctx.fillStyle = '#eef5f3';
      ctx.fillRect(8, 6, b0.sw, 22);
      ctx.fillRect(8 + b0.sw + gap, 6, b1.sw, 22);
      ctx.fillStyle = '#14493f';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('【答卷 ①（左栏）】', 14, 21);
      ctx.fillText('【答卷 ②（右栏）】', 14 + b0.sw + gap, 21);
      ctx.strokeStyle = '#c8d6d2';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(8 + b0.sw + gap * 0.5, 8);
      ctx.lineTo(8 + b0.sw + gap * 0.5, totalH - 8);
      ctx.stroke();

      ctx.save();
      ctx.translate(8 - b0.sx, headerH - b0.sy);
      for (var i = 0; i < s0.strokes.length; i++) helpers.drawStroke(ctx, s0.strokes[i], true);
      ctx.restore();

      ctx.save();
      ctx.translate(8 + b0.sw + gap - b1.sx, headerH - b1.sy);
      for (var j = 0; j < s1.strokes.length; j++) helpers.drawStroke(ctx, s1.strokes[j], true);
      ctx.restore();

      return encodeCanvasToDataUrl(out);
    } finally {
      out.width = 0;
      out.height = 0;
    }
  }

  function exportImageBundle(ctxOpts) {
    var d = doc();
    var slots = ctxOpts.slots || [];
    var multiBlanks = ctxOpts.multiBlanks;
    var isOpenType = !!ctxOpts.isOpenType;
    var helpers = {
      computeBounds: ctxOpts.computeBounds,
      drawStroke: ctxOpts.drawStroke
    };
    if (!d || typeof d.createElement !== 'function' || !ctxOpts.hasInk) {
      return { imageDataUrl: '', images: [] };
    }
    if (multiBlanks) {
      var out = d.createElement('canvas');
      var ctx = out.getContext ? out.getContext('2d') : null;
      if (!ctx) return { imageDataUrl: '', images: [] };
      var headerH = 28;
      var gap = 10;
      var w = 560;
      for (var wi = 0; wi < slots.length; wi++) {
        var sw = (slots[wi] && slots[wi].width) || 0;
        if (sw > w) w = sw;
      }
      var totalH = 16;
      for (var i = 0; i < slots.length; i++) {
        totalH += headerH + slots[i].height + gap;
      }
      var scale = Math.min(1.6, Math.min(1400 / w, 1600 / totalH));
      out.width = Math.max(320, Math.round(w * scale));
      out.height = Math.max(200, Math.round(totalH * scale));
      try {
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, totalH);
        var y = 8;
        for (var k = 0; k < slots.length; k++) {
          var s = slots[k];
          ctx.fillStyle = '#eef5f3';
          ctx.fillRect(8, y, w - 16, headerH);
          ctx.fillStyle = '#14493f';
          ctx.font = 'bold 14px sans-serif';
          var title = '【第 ' + (k + 1) + ' 空】' + (s.unit ? ('（单位：' + s.unit + '）') : '');
          ctx.fillText(title, 16, y + 19);
          y += headerH;
          ctx.strokeStyle = '#c8d6d2';
          ctx.lineWidth = 1;
          ctx.strokeRect(8.5, y + 0.5, w - 17, s.height);
          ctx.save();
          ctx.translate(0, y);
          for (var j = 0; j < s.strokes.length; j++) {
            helpers.drawStroke(ctx, s.strokes[j], true);
          }
          ctx.restore();
          y += s.height + gap;
        }
        var multiUrl = encodeCanvasToDataUrl(out);
        return { imageDataUrl: multiUrl, images: multiUrl ? [multiUrl] : [] };
      } finally {
        out.width = 0;
        out.height = 0;
      }
    }

    var hasCol0 = !!(slots[0] && slots[0].strokes.length);
    var hasCol1 = !!(slots[1] && slots[1].strokes.length);
    if (isOpenType && hasCol0 && hasCol1) {
      var imgs0 = exportSlotSlices(slots[0], '【答卷 ①（左栏）】', 2, helpers);
      var imgs1 = exportSlotSlices(slots[1], '【答卷 ②（右栏）】', 2, helpers);
      var combinedList = imgs0.concat(imgs1).slice(0, MAX_EXPORT_IMAGES);
      var sideBySide = exportDualSideBySideImage(slots[0], slots[1], helpers) || combinedList[0] || '';
      return { imageDataUrl: sideBySide, images: combinedList };
    }

    var targetSlotObj = hasCol0 ? slots[0] : slots[1];
    if (!targetSlotObj) return { imageDataUrl: '', images: [] };
    var slices = exportSlotSlices(targetSlotObj, '', isOpenType ? 3 : 1, helpers);
    if (slices.length <= 1) {
      var one = slices[0] || '';
      return { imageDataUrl: one, images: one ? [one] : [] };
    }
    var bFull = helpers.computeBounds(targetSlotObj);
    var padF = 28;
    var sxF = bFull ? Math.max(0, Math.floor(bFull.minX - padF)) : 0;
    var syF = bFull ? Math.max(0, Math.floor(bFull.minY - padF)) : 0;
    var swF = bFull ? Math.max(280, Math.min(targetSlotObj.width, Math.ceil(bFull.maxX + padF)) - sxF) : Math.max(320, targetSlotObj.width);
    var shF = bFull ? Math.max(110, Math.min(targetSlotObj.height, Math.ceil(bFull.maxY + padF)) - syF) : Math.max(140, targetSlotObj.height);
    var fullPreview = renderSlotBandToDataUrl(targetSlotObj, sxF, syF, swF, shF, '', helpers.drawStroke) || slices[0] || '';
    return { imageDataUrl: fullPreview, images: slices };
  }

  function cloneQuestionStemForDual(rootEl) {
    var d = doc();
    if (!d || !rootEl || typeof rootEl.closest !== 'function') return null;
    var container = rootEl.closest('.physics-question, .lesson-question, .rem-question-card, .rem-card, .question-card, .card');
    if (!container || typeof container.cloneNode !== 'function') return null;
    var wrap = h('div.hw-dual-stem-inner');
    var stripSel = [
      '.hw-pad-root', '.question-work-pane', 'textarea', 'input', 'select',
      '.btn-row', '.ai-grading-card', '.qf-root', '.hw-submitted-box',
      '.hw-regrade-drawer', '.physics-ai-err', '.science-self-review',
      '.math-live-preview', '.question-head-actions', '.question-origin-pill',
      '.split-compare-toggle', '.phy-hint-row', '.phy-hint-btn', 'button'
    ].join(', ');

    function sanitizeAndAppend(srcNode) {
      if (!srcNode || typeof srcNode.cloneNode !== 'function') return;
      var cloned = srcNode.cloneNode(true);
      if (cloned && typeof cloned.querySelectorAll === 'function') {
        var bads = cloned.querySelectorAll(stripSel);
        for (var b = 0; b < bads.length; b++) {
          if (bads[b] && bads[b].parentNode) bads[b].parentNode.removeChild(bads[b]);
        }
      }
      wrap.appendChild(cloned);
    }

    var stemPane = typeof container.querySelector === 'function' ? container.querySelector('.question-stem-pane') : null;
    if (stemPane) {
      sanitizeAndAppend(stemPane);
      return wrap.children.length ? wrap : null;
    }

    var kids = container.children || [];
    for (var i = 0; i < kids.length; i++) {
      var ch = kids[i];
      if (!ch || ch === rootEl) continue;
      if (typeof ch.matches === 'function' && ch.matches(stripSel)) continue;
      if (typeof ch.contains === 'function' && ch.contains(rootEl)) continue;
      sanitizeAndAppend(ch);
    }
    return wrap.children.length ? wrap : null;
  }

  function buildDualOverlay(cfg) {
    var svgIcon = cfg.svgIcon;
    var dToolBtns = [
      { id: 'pen', label: '钢笔（K3 / Alt+T 切换工具）' },
      { id: 'line', label: '直线（K3 / Alt+T 切换工具）' },
      { id: 'arrow', label: '箭头（K3 / Alt+T 切换工具）' },
      { id: 'eraser', label: '橡皮擦（笔上键 F7 / Alt+E · 再按上键回滑动，尾橡皮临时擦除）' }
    ].map(function (t) {
      return h('button.hw-tool-btn', {
        type: 'button',
        'data-hw-tool': t.id,
        title: t.label,
        'aria-label': t.label,
        onclick: function () { cfg.onTool(t.id); }
      }, [svgIcon(t.id)]);
    });
    var dUndoBtn = h('button.hw-tool-btn', {
      type: 'button',
      title: '撤销（K6 / Ctrl+Z）',
      'aria-label': '撤销',
      onclick: cfg.onUndo
    }, [svgIcon('undo')]);
    var dRedoBtn = h('button.hw-tool-btn', {
      type: 'button',
      title: '重做（Ctrl+Y / Ctrl+Shift+Z）',
      'aria-label': '重做',
      onclick: cfg.onRedo
    }, [svgIcon('redo')]);
    var dClearBtn = h('button.hw-tool-btn.is-danger', {
      type: 'button',
      title: '清空本题全部笔迹（长按 F7 只清笔尖所在栏，K6 撤销）',
      'aria-label': '清空本题全部笔迹',
      onclick: cfg.onClear
    }, [svgIcon('clear')]);
    var dExtendBtn = h('button.hw-pill-btn', {
      type: 'button',
      title: '加长当前书写栏（K4 / Alt+N）',
      onclick: cfg.onExtend
    }, [svgIcon('extend'), h('span', { text: '加长' })]);

    var dScratchBtn = (global.Scratchpad && typeof Scratchpad.toggle === 'function')
      ? h('button.hw-pill-btn', {
          type: 'button',
          title: '打开或收起草稿纸（K8 / Alt+S）',
          onclick: function () { Scratchpad.toggle(); }
        }, [svgIcon('scratchpad'), h('span', { text: '草稿纸' })])
      : null;

    var dSubmitBtn = (typeof cfg.onSubmit === 'function')
      ? h('button.hw-dual-submit-btn', {
          type: 'button',
          text: '提交批改',
          title: '提交当前手写答卷交 AI 批改（K7 / Alt+Enter）',
          onclick: cfg.onSubmit
        })
      : null;

    var dCloseBtn = h('button.hw-pill-btn', {
      type: 'button',
      title: '收起双栏答题纸（ESC）',
      onclick: cfg.onClose
    }, [svgIcon('collapse'), h('span', { text: '收起' })]);

    var barEl = h('div.hw-dual-bar', [
      h('div.hw-dual-bar-left', [
        h('div.hw-tool-group', dToolBtns),
        h('div.hw-tool-group', [dUndoBtn, dRedoBtn, dClearBtn]),
        dExtendBtn
      ]),
      h('div.hw-dual-bar-right', [
        dScratchBtn,
        dSubmitBtn,
        dCloseBtn
      ])
    ]);

    var stemContent = cloneQuestionStemForDual(cfg.rootEl);
    var stemBox = stemContent
      ? h('div.hw-dual-stem', { 'data-ink-scrollable': '1' }, [stemContent])
      : null;
    var col1Body = h('div.hw-dual-col-scroll', { 'data-ink-scrollable': '1' }, [
      h('div.hw-dual-col-tag', { text: '答卷 ①' }),
      cfg.col1Wrap
    ]);
    var col2Body = h('div.hw-dual-col-scroll', { 'data-ink-scrollable': '1' }, [
      h('div.hw-dual-col-tag', { text: '答卷 ②' }),
      cfg.col2Wrap
    ]);

    var overlayAttrs = {
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': '双栏答题工作台'
    };
    if (cfg.surfaceId) overlayAttrs['data-ink-surface-id'] = String(cfg.surfaceId);

    var overlayEl = h('div.hw-dual-overlay', overlayAttrs, [
      barEl,
      h('div.hw-dual-body', [
        h('div.hw-dual-left', [
          stemBox,
          h('div.hw-dual-col-card.hw-dual-col-write.is-col1', [col1Body])
        ]),
        h('div.hw-dual-right', [
          h('div.hw-dual-col-card.hw-dual-col-write.is-col2', [col2Body])
        ])
      ])
    ]);

    /* 左栏题干与书写栏滚动时 rAF 合并派发 layout-sync，使页内批注层精准跟随滚屏 */
    var scrollRaf = 0;
    function emitDualScrollSync() {
      scrollRaf = 0;
      if (!overlayEl || overlayEl.isConnected === false) return;
      if (global.InkSession && typeof InkSession.emit === 'function') {
        InkSession.emit('layout-sync', { reason: 'dual-scroll', surfaceId: cfg.surfaceId || '' });
      }
    }
    function onDualScroll() {
      if (scrollRaf) return;
      if (typeof global.requestAnimationFrame === 'function') {
        var fired = false;
        var id = global.requestAnimationFrame(function () { fired = true; emitDualScrollSync(); });
        if (!fired && id) scrollRaf = id;
      } else {
        emitDualScrollSync();
      }
    }
    var scrollEls = [stemBox, col1Body, col2Body];
    for (var si = 0; si < scrollEls.length; si++) {
      if (scrollEls[si] && typeof scrollEls[si].addEventListener === 'function') {
        scrollEls[si].addEventListener('scroll', onDualScroll, { passive: true });
      }
    }

    function cleanup() {
      if (scrollRaf && typeof global.cancelAnimationFrame === 'function') {
        global.cancelAnimationFrame(scrollRaf);
        scrollRaf = 0;
      }
      for (var ci = 0; ci < scrollEls.length; ci++) {
        if (scrollEls[ci] && typeof scrollEls[ci].removeEventListener === 'function') {
          try { scrollEls[ci].removeEventListener('scroll', onDualScroll, { passive: true }); } catch (e) {}
          try { scrollEls[ci].removeEventListener('scroll', onDualScroll); } catch (e2) {}
        }
      }
    }

    return {
      overlayEl: overlayEl,
      stemEl: stemBox,
      col1ScrollEl: col1Body,
      col2ScrollEl: col2Body,
      cleanup: cleanup,
      refs: {
        toolBtns: dToolBtns,
        undoBtn: dUndoBtn,
        redoBtn: dRedoBtn,
        clearBtn: dClearBtn,
        extendBtn: dExtendBtn,
        submitBtn: dSubmitBtn
      }
    };
  }

  function renderSubmittedPreview(handwritingId, opts, deps) {
    opts = opts || {};
    deps = deps || {};
    if (!handwritingId) return null;
    var box = h('div.hw-submitted-box', { 'data-hw-id': handwritingId });
    var imgWrap = h('div.hw-submitted-img-wrap');
    var actionsRow = h('div.hw-submitted-actions');

    if (typeof opts.onEditTextRegrade === 'function') {
      actionsRow.appendChild(h('button.hw-regrade-btn', {
        type: 'button',
        text: '改字重评',
        title: 'AI 识别有误字时，修改识别文字后直接重新批改',
        onclick: opts.onEditTextRegrade
      }));
    }
    if (typeof opts.onEditInkRegrade === 'function') {
      actionsRow.appendChild(h('button.hw-regrade-btn', {
        type: 'button',
        text: '改笔迹重评',
        title: '重新调出原手写笔迹修改后再交 AI 批改',
        onclick: opts.onEditInkRegrade
      }));
    }

    var head = h('div.hw-submitted-head', [
      h('span.hw-submitted-label', { text: '我的手写原图（点击可放大）' }),
      actionsRow.childNodes && actionsRow.childNodes.length ? actionsRow : null
    ]);

    function mountImage(rec) {
      UI.clear(imgWrap);
      if (!rec || !rec.imageDataUrl) {
        imgWrap.appendChild(h('p.hw-submitted-missing', { text: '本机手写原图暂未找到（可能已在另一设备或被清理，下方保留 AI 识别作答文本）。' }));
        return;
      }
      var img = h('img.hw-submitted-thumb', {
        src: rec.imageDataUrl,
        alt: '我的手写答卷原图',
        title: '点击放大查看手写原图',
        onclick: function () { openImageLightbox(rec.imageDataUrl, '我的手写答卷原图'); }
      });
      imgWrap.appendChild(img);
    }

    var syncRec = typeof deps.getRecordSync === 'function' ? deps.getRecordSync(handwritingId) : null;
    if (syncRec) {
      mountImage(syncRec);
    } else if (typeof deps.getRecord === 'function') {
      imgWrap.appendChild(h('p.hw-submitted-missing', { text: '正在载入本机手写原图…' }));
      deps.getRecord(handwritingId).then(function (rec) {
        if (box.isConnected !== false) mountImage(rec);
      });
    }

    box.appendChild(head);
    box.appendChild(imgWrap);
    return box;
  }

  /* ---------------- S / M / L / XL 手写区空间规划器（防剧透粗粒度四档） ---------------- */
  var DEFAULT_OPEN_SHORT_HEIGHT = 240;
  var DEFAULT_OPEN_HEIGHT = 320;
  var DEFAULT_OPEN_TALL_HEIGHT = 360;
  var MAX_OPEN_HEIGHT = 3200;
  var TIER_HEIGHT_S = 108;
  var TIER_HEIGHT_M = 116;
  var TIER_HEIGHT_L = 148;
  var MAX_FILL_HEIGHT = 360;
  var MAX_MULTI_BLANK_HEIGHT = 360;

  function normalizeBlankUnit(raw) {
    var u = String(raw || '')
      .replace(/\\(?:mathrm|text|rm)\b/g, '')
      .replace(/\\cdot/g, '·')
      .replace(/\\,/g, '')
      .replace(/\\;/g, '')
      .replace(/\\Omega\b/g, 'Ω')
      .replace(/\\mu\b/g, 'μ')
      .replace(/\\circ\b/g, '°')
      .replace(/\^\{?\s*°\s*\}?/g, '°')
      .replace(/\^\{?(-?\d+)\}?/g, '^$1')
      .replace(/\\%/g, '%')
      .replace(/[{}]/g, '')
      .trim();
    if (!u || /^\\|^[0-9.+-]/.test(u)) return '';
    if (!/^(?:m\/s\^?2|m\/s²|m\/s|km\/h|cm\/s|kg\/m\^?3|g\/cm\^?3|g\/mL|g·mL\^-1|g·L\^-1|g·mol\^-1|mol·L\^-1|mol\/L|N\/m|J\/kg|kPa|MPa|Pa|mL|L|nm|μm|mm|cm|dm|km|m|ms|μs|ns|min|h|s|kN|N|mg|kg|g|kJ|MJ|J|kW|MW|W|mV|kV|V|mA|μA|A|kΩ|MΩ|Ω|kHz|MHz|Hz|μF|pF|mF|F|mH|H|μC|C|mT|T|Wb|mol|eV|MeV|GeV|rad|℃|°|%|u|倍)$/.test(u)) {
      return '';
    }
    return u;
  }

  function classifyStemBlankMeta(beforeText, afterText, unit) {
    if (unit) return { size: 'compact', kind: 'number', placeholder: '填写数值' };
    var ctxBefore = String(beforeText || '').slice(-46);
    var ctxAfter = String(afterText || '').slice(0, 18);
    var ctxAll = ctxBefore + ' ' + ctxAfter;
    if (/(?:化学|离子|电离|热化学|水解|氧化还原|电极|总)?方程式|反应式|电极反应|结构简式/.test(ctxBefore)) {
      return { size: 'wide', kind: 'equation', placeholder: '填写完整化学/离子方程式' };
    }
    if (/(?:表达式|代数式|关系式|函数式|通项|理由|原因|解释|依据|操作|步骤|现象|结论|方法)/.test(ctxBefore)) {
      return { size: 'wide', kind: 'expression', placeholder: '填写完整表达式或说明' };
    }
    if (/(?:序号|标号|编号|字母)/.test(ctxBefore)) {
      return { size: 'compact', kind: 'number', placeholder: '填写序号或字母' };
    }
    if (/(?:化学式|分子式|电子式|微粒|离子|氧化剂|还原剂|氧化产物|还原产物|沉淀|气体|物质|试剂|溶液|溶质|名称|浓度|摩尔质量|体积|量纲|单位|范围|守恒|元素|符号|产物)/.test(ctxAll)) {
      return { size: 'medium', kind: 'formula', placeholder: '填写化学式、名称或数值' };
    }
    return { size: 'medium', kind: 'general', placeholder: '' };
  }

  function visualCharUnits(raw) {
    var clean = String(raw || '')
      .replace(/\\(?:mathrm|text|rm|textbf|mathbf|ce)\{([^}]*)\}/g, '$1')
      .replace(/\\(?:frac|dfrac|tfrac)\{([^}]*)\}\{([^}]*)\}/g, '$1/$2')
      .replace(/\\[a-zA-Z]+/g, 'x')
      .replace(/[\${}\s]/g, '');
    var units = 0;
    for (var i = 0; i < clean.length; i++) {
      units += clean.charCodeAt(i) > 127 ? 2 : 1;
    }
    return units;
  }

  function classifySlotTier(blankMeta, answerSlice) {
    var meta = blankMeta || {};
    var ans = String(answerSlice || '').trim();
    var hasAns = ans.length > 0;
    var ansPlain = ans
      .replace(/\$/g, '')
      .replace(/\\(?:mathrm|text|rm|ce)\{([^}]*)\}/g, '$1')
      .trim();

    var hasChemEq = hasAns && (
      /(?:⇌|===|->|→|⟶|\\xlongequal|\\rightleftharpoons|\\xrightarrow|\\xleftarrow|↑|↓)/.test(ans) ||
      (/[=＝]/.test(ansPlain) && /\+/.test(ansPlain))
    );
    var hasOrganic = hasAns && /(?:CH_?3\s*[-—]|[-—]\s*CH_?2|[-—]\s*COOH|[-—]\s*CHO|[-—]\s*OH|C_?6H_?5|苯环)/.test(ansPlain);
    var hasComplexMath = hasAns && /\\(?:frac|dfrac|sqrt|sum|int|begin|left\\?\{)/.test(ans);
    var vUnits = hasAns ? visualCharUnits(ans) : 0;

    if (meta.kind === 'equation' || meta.kind === 'expression' || meta.size === 'wide' ||
        hasChemEq || hasOrganic || hasComplexMath || (hasAns && (ans.indexOf('\n') >= 0 || vUnits > 16))) {
      return 'L';
    }
    if (meta.unit && vUnits <= 10) return 'S';
    if (hasAns) {
      if (/^[①②③④⑤⑥⑦⑧⑨⑩A-Ha-h甲乙丙丁0-9.,、\s+-]{1,8}$/.test(ansPlain) && vUnits <= 8) return 'S';
      if (vUnits <= 6 && !/[=<>≤≥≠∪∩∈]/.test(ansPlain)) return 'S';
      return 'M';
    }
    if (meta.size === 'compact' || meta.kind === 'number') return 'S';
    return 'M';
  }

  function tierBaseHeight(tier) {
    if (tier === 'S') return TIER_HEIGHT_S;
    if (tier === 'L') return TIER_HEIGHT_L;
    return TIER_HEIGHT_M;
  }

  function splitStandardAnswerBlanks(stdAns) {
    var raw = String(stdAns || '').trim();
    if (!raw) return [];
    var safe = raw.replace(/\\;/g, ' ');
    if (!/[；;]/.test(safe)) return [];
    return safe.split(/[；;]/).map(function (s) {
      return String(s || '').trim().replace(/^第\s*\d+\s*空\s*[:：]\s*/, '').trim();
    });
  }

  function assignMultiBlankGridLayout(items) {
    var list = Array.isArray(items) ? items : [];
    var n = list.length;
    var i = 0;
    while (i < n) {
      var cur = list[i];
      if (cur.tier === 'L') {
        cur.span = 6;
        cur.height = tierBaseHeight('L');
        i += 1;
        continue;
      }
      var runStart = i;
      while (i < n && list[i].tier !== 'L') i += 1;
      var allShort = true;
      for (var k = runStart; k < i; k++) {
        if (list[k].tier !== 'S') { allShort = false; break; }
      }
      var idx = runStart;
      while (idx < i) {
        var rem = i - idx;
        var rowCount = (allShort && (rem === 3 || rem >= 5)) ? 3 : (rem >= 2 ? 2 : 1);
        var spanVal = rowCount === 3 ? 2 : (rowCount === 2 ? 3 : 6);
        var rowH = TIER_HEIGHT_S;
        for (var r = 0; r < rowCount; r++) {
          var th = tierBaseHeight(list[idx + r].tier);
          if (th > rowH) rowH = th;
        }
        for (var r2 = 0; r2 < rowCount; r2++) {
          list[idx + r2].span = spanVal;
          list[idx + r2].height = rowH;
        }
        idx += rowCount;
      }
    }
    return list;
  }

  function parseBlanks(stemText, standardAnswer) {
    var s = String(stemText || '');
    var re = /_{2,}|＿{2,}/g;
    var blanks = [];
    var m;
    var prevEnd = 0;
    while ((m = re.exec(s)) !== null) {
      var beforeStart = Math.max(prevEnd, m.index - 60);
      var before = s.slice(beforeStart, m.index);
      var after = s.slice(m.index + m[0].length, m.index + m[0].length + 44);
      prevEnd = m.index + m[0].length;
      var unit = '';
      var uMath = /^\s*\$([^$\n]{1,36})\$/.exec(after);
      if (uMath) {
        unit = normalizeBlankUnit(uMath[1]);
      } else {
        var uPlain = /^\s*(m\/s\^2|m\/s²|m\/s|km\/h|cm\/s|kg\/m\^3|N\/m|J\/kg|kPa|mL|nm|mm|cm|km|m|s|N|kg|g|J|W|V|A|Ω|Hz|Pa|mol|L|℃|°|%|倍)(?=$|[\s，,。；;、）)])/.exec(after);
        if (uPlain) unit = uPlain[1];
      }
      var meta = classifyStemBlankMeta(before, after, unit);
      blanks.push({ unit: unit, size: meta.size, kind: meta.kind, placeholder: meta.placeholder });
    }
    if (blanks.length < 2 || blanks.length > 6) return null;
    var ansParts = splitStandardAnswerBlanks(standardAnswer);
    var hasMatchedAns = ansParts.length === blanks.length;
    for (var bi = 0; bi < blanks.length; bi++) {
      blanks[bi].tier = classifySlotTier(blanks[bi], hasMatchedAns ? ansParts[bi] : '');
    }
    return assignMultiBlankGridLayout(blanks);
  }

  function countStemSubQuestions(stemText) {
    var s = String(stemText || '');
    if (!s) return 0;
    function countDistinct(re) {
      var seen = Object.create(null);
      var cnt = 0;
      var match;
      while ((match = re.exec(s)) !== null) {
        var key = match[1];
        if (key && !seen[key]) { seen[key] = true; cnt++; }
      }
      return cnt;
    }
    return Math.max(
      countDistinct(/[（(]\s*([1-9])\s*[）)]/g),
      countDistinct(/([①②③④⑤⑥⑦⑧⑨])/g),
      countDistinct(/[（(]\s*([一二三四五六七八九])\s*[）)]/g)
    );
  }

  function planLayout(opts) {
    opts = opts || {};
    var isOpen = (opts.questionType || opts.type) === 'open';
    var stem = String(opts.stem || '');
    var stdAns = String(opts.standardAnswer || '');
    var subject = String(opts.subject || '');
    var rubricLen = Array.isArray(opts.rubric) ? opts.rubric.length : 0;

    if (isOpen) {
      var subQ = Math.max(0, Math.round(Number(opts.subQuestionCount || 0) || 0));
      if (!subQ && stem) subQ = countStemSubQuestions(stem);
      var ansLines = stdAns ? stdAns.split(/\r?\n/).filter(function (x) { return x.trim(); }).length : 0;
      var ansLen = stdAns.trim().length;
      var tier = 'XL-std';
      var openH = DEFAULT_OPEN_HEIGHT;
      var looksShortAnswer = subQ <= 1 && rubricLen <= 2 && ansLines <= 2 &&
        (ansLen > 0 ? ansLen <= 80 : (subject === 'biology' || subject === 'chinese' || subject === 'english')) &&
        !/(?:求|计算|证明|推导|画出|分类讨论)/.test(stem);
      var looksTall = subQ >= 3 || rubricLen >= 4 || ansLen > 240 || ansLines >= 5;
      if (looksTall) {
        tier = 'XL-tall';
        openH = DEFAULT_OPEN_TALL_HEIGHT;
      } else if (looksShortAnswer) {
        tier = 'XL-short';
        openH = DEFAULT_OPEN_SHORT_HEIGHT;
      }
      return {
        mode: 'open',
        slots: [{ tier: tier, span: 6, height: openH, maxHeight: MAX_OPEN_HEIGHT, unit: '' }]
      };
    }

    var rawBlanks = Array.isArray(opts.blanks) && opts.blanks.length >= 2 ? opts.blanks : null;
    if (!rawBlanks && stem) rawBlanks = parseBlanks(stem, stdAns);
    if (rawBlanks && rawBlanks.length >= 2) {
      var ansParts = splitStandardAnswerBlanks(stdAns);
      var matchedAns = ansParts.length === rawBlanks.length;
      var cloned = rawBlanks.map(function (b, idx) {
        var meta = b || {};
        var t = (meta.tier === 'S' || meta.tier === 'M' || meta.tier === 'L')
          ? meta.tier
          : classifySlotTier(meta, matchedAns ? ansParts[idx] : '');
        return {
          unit: meta.unit || '',
          size: meta.size || '',
          kind: meta.kind || '',
          tier: t,
          span: meta.span || 0,
          height: meta.height || 0,
          maxHeight: t === 'S' ? 260 : (t === 'M' ? 300 : MAX_MULTI_BLANK_HEIGHT)
        };
      });
      if (cloned.some(function (x) { return !x.span || !x.height; })) {
        assignMultiBlankGridLayout(cloned);
      }
      return { mode: 'multi-fill', slots: cloned };
    }

    var singleMeta = { unit: '', size: '', kind: '' };
    if (stem) {
      var mSingle = /(_{2,}|＿{2,})/.exec(stem);
      if (mSingle) {
        var bBefore = stem.slice(Math.max(0, mSingle.index - 50), mSingle.index);
        var bAfter = stem.slice(mSingle.index + mSingle[0].length, mSingle.index + mSingle[0].length + 40);
        var uMatch = /^\s*\$([^$\n]{1,36})\$/.exec(bAfter);
        var sUnit = uMatch ? normalizeBlankUnit(uMatch[1]) : '';
        if (!sUnit) {
          var uPl = /^\s*(m\/s\^2|m\/s²|m\/s|km\/h|cm\/s|kg\/m\^3|N\/m|J\/kg|kPa|mL|nm|mm|cm|km|m|s|N|kg|g|J|W|V|A|Ω|Hz|Pa|mol|L|℃|°|%|倍)(?=$|[\s，,。；;、）)])/.exec(bAfter);
          if (uPl) sUnit = uPl[1];
        }
        var cMeta = classifyStemBlankMeta(bBefore, bAfter, sUnit);
        singleMeta = { unit: sUnit, size: cMeta.size, kind: cMeta.kind };
      }
    }
    var singleTier = classifySlotTier(singleMeta, stdAns);
    return {
      mode: 'fill',
      slots: [{
        tier: singleTier,
        span: 6,
        height: tierBaseHeight(singleTier),
        maxHeight: singleTier === 'S' ? 280 : MAX_FILL_HEIGHT,
        unit: singleMeta.unit || ''
      }]
    };
  }

  global.HandwritingPadDual = {
    svgIcon: svgIcon,
    strokeHitsSegment: strokeHitsSegment,
    openImageLightbox: openImageLightbox,
    closeImageLightbox: closeImageLightbox,
    isLightboxOpen: isLightboxOpen,
    createSlotState: createSlotState,
    renderSubmittedPreview: renderSubmittedPreview,
    parseBlanks: parseBlanks,
    planLayout: planLayout,
    exportImageBundle: exportImageBundle,
    buildDualOverlay: buildDualOverlay
  };
})(typeof window !== 'undefined' ? window : this);
