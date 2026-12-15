/* ==========================================================================
   scratchpad-render.js — 草稿纸几何、碰撞命中、纸纹底图、压感笔迹与 SVG 节点渲染核心（TD-04 拆分）
   零外部依赖，严格 ES5 IIFE。通过 ScratchpadRender.create(deps) 注入主题与文档依赖。
   ========================================================================== */
(function (global) {
  'use strict';

  var globalClipSeq = 0;

  function defaultRound1(n) { return Math.round(Number(n || 0) * 10) / 10; }
  function defaultDoc() { return global.document || null; }
  function defaultViewFn() { return { x: 0, y: 0, zoom: 1 }; }

  function create(deps) {
    deps = deps || {};
    var doc = deps.doc || defaultDoc;
    var SVG_NS = deps.SVG_NS || 'http://www.w3.org/2000/svg';
    var MIN_ZOOM = deps.MIN_ZOOM || 0.35;
    var defaultView = deps.defaultView || defaultViewFn;
    var round1 = deps.round1 || defaultRound1;
    var resolveColorHex = deps.resolveColorHex || function (c, fl) {
      if (global.InkSession && typeof InkSession.resolveColorHex === 'function') return InkSession.resolveColorHex(c, fl);
      return '#1e2b29';
    };
    var isDarkTheme = deps.isDarkTheme || function () {
      return !!(global.InkSession && typeof InkSession.isDarkTheme === 'function' && InkSession.isDarkTheme());
    };
    var isLampPaperMode = deps.isLampPaperMode || function () {
      return !!(global.InkSession && typeof InkSession.isLampPaperMode === 'function' && InkSession.isLampPaperMode());
    };
    var strokeBoundsMap = deps.strokeBoundsMap || ((typeof WeakMap === 'function') ? new WeakMap() : null);

  function quantizeWidth(baseSize, pressure) {
    if (global.InkEngine && typeof InkEngine.quantizeWidth === 'function') {
      return InkEngine.quantizeWidth(baseSize, pressure);
    }
    var b = Number(baseSize);
    if (!isFinite(b) || b <= 0) b = 3;
    var pr = (typeof pressure === 'number' && isFinite(pressure)) ? pressure : 0.5;
    if (pr < 0) pr = 0; else if (pr > 1) pr = 1;
    return Math.round(Math.max(0.75, b * (0.55 + pr * 0.9)) * 4) / 4;
  }

  function strokeHighlightWidth(stroke) {
    if (stroke && isFinite(Number(stroke.highlighterSize)) && Number(stroke.highlighterSize) > 0) {
      return Number(stroke.highlighterSize);
    }
    return (Number(stroke && stroke.width) || 3) * 5.2;
  }

  var ICON_SHAPES = {
    pen: [['path', { d: 'M13.8 3.6l2.6 2.6-8.9 8.9-3.6 1 1-3.6 8.9-8.9z' }], ['path', { d: 'M11.7 5.7l2.6 2.6' }]],
    highlighter: [['path', { d: 'M11.6 3.5l4.9 4.9-6.6 6.6H5l-1.5-1.5 8.1-10z' }], ['line', { x1: 3.5, y1: 17, x2: 16.5, y2: 17 }]],
    line: [['line', { x1: 4, y1: 16, x2: 16, y2: 4 }]],
    arrow: [['line', { x1: 4, y1: 16, x2: 16, y2: 4 }], ['polyline', { points: '9.5,4 16,4 16,10.5' }]],
    rect: [['rect', { x: 3.5, y: 4.5, width: 13, height: 11, rx: 1.5 }]],
    ellipse: [['ellipse', { cx: 10, cy: 10, rx: 6.5, ry: 5 }]],
    eraser: [['path', { d: 'M11.5 4.2l4.8 4.8-6.4 6.4H5.7l-2.3-2.3 8.1-8.9z' }], ['line', { x1: 8.8, y1: 15.4, x2: 16.5, y2: 15.4 }]],
    undo: [['path', { d: 'M6 7.5H13a3.5 3.5 0 1 1 0 7H9.5' }], ['polyline', { points: '8.5,4.8 5.5,7.5 8.5,10.2' }]],
    redo: [['path', { d: 'M14 7.5H7a3.5 3.5 0 1 0 0 7h3.5' }], ['polyline', { points: '11.5,4.8 14.5,7.5 11.5,10.2' }]],
    clear: [['path', { d: 'M4.5 6h11' }], ['path', { d: 'M7.5 6V4.4c0-.5.4-.9.9-.9h3.2c.5 0 .9.4.9.9V6' }], ['path', { d: 'M6 6l.8 9.6c.1.8.7 1.4 1.5 1.4h3.4c.8 0 1.4-.6 1.5-1.4L14 6' }]],
    'dock-bottom': [['rect', { x: 3, y: 3.5, width: 14, height: 13, rx: 2 }], ['line', { x1: 3, y1: 11.5, x2: 17, y2: 11.5 }]],
    'dock-right': [['rect', { x: 3, y: 3.5, width: 14, height: 13, rx: 2 }], ['line', { x1: 11.5, y1: 3.5, x2: 11.5, y2: 16.5 }]],
    'send-ai': [['path', { d: 'M16.5 3.5L9.2 10.8' }], ['path', { d: 'M16.5 3.5l-4.5 13-2.8-5.7-5.7-2.8 13-4.5z' }]],
    cursor: [['path', { d: 'M5 3.5l10 6.5-4.8 1.2-2.2 4.8L5 3.5z' }]],
    eye: [['path', { d: 'M2.5 10s2.8-4.8 7.5-4.8S17.5 10 17.5 10s-2.8 4.8-7.5 4.8S2.5 10 2.5 10z' }], ['circle', { cx: 10, cy: 10, r: 2.3 }]],
    'eye-off': [['path', { d: 'M3 3l14 14' }], ['path', { d: 'M7.5 5.6A8.1 8.1 0 0 1 10 5.2c4.7 0 7.5 4.8 7.5 4.8a13.4 13.4 0 0 1-2.5 2.9' }], ['path', { d: 'M5.2 7.2A13.1 13.1 0 0 0 2.5 10s2.8 4.8 7.5 4.8c1 0 2-.2 2.9-.6' }]],
    annotate: [['rect', { x: 3, y: 3.5, width: 14, height: 13, rx: 2 }], ['path', { d: 'M6.5 12.8l5.2-5.2 2 2-5.2 5.2-2.4.4.4-2.4z' }]],
    grip: [['circle', { cx: 7.5, cy: 6, r: 0.9, fill: 'currentColor' }], ['circle', { cx: 12.5, cy: 6, r: 0.9, fill: 'currentColor' }], ['circle', { cx: 7.5, cy: 10, r: 0.9, fill: 'currentColor' }], ['circle', { cx: 12.5, cy: 10, r: 0.9, fill: 'currentColor' }], ['circle', { cx: 7.5, cy: 14, r: 0.9, fill: 'currentColor' }], ['circle', { cx: 12.5, cy: 14, r: 0.9, fill: 'currentColor' }]],
    close: [['line', { x1: 5.5, y1: 5.5, x2: 14.5, y2: 14.5 }], ['line', { x1: 14.5, y1: 5.5, x2: 5.5, y2: 14.5 }]],
    collapse: [['polyline', { points: '4.5,6.5 8.5,10 4.5,13.5' }], ['polyline', { points: '15.5,6.5 11.5,10 15.5,13.5' }]],
    expand: [['polyline', { points: '8,6.5 4,10 8,13.5' }], ['polyline', { points: '12,6.5 16,10 12,13.5' }]],
    lasso: [['path', { d: 'M10.2 3.8c3.6 0 6.3 2.1 6.3 4.8 0 2.5-2.4 4.4-5.7 4.6-3.4.2-6.8-1.4-6.8-4.3 0-2.9 2.7-5.1 6.2-5.1z', 'stroke-dasharray': '2.6 2.1' }], ['circle', { cx: 6.5, cy: 13.8, r: 1.5 }], ['path', { d: 'M6.2 15.3c-.2 1.2-.9 1.9-1.9 2.2' }]],
    hand: [['path', { d: 'M7.2 10.6V5.5a1.1 1.1 0 0 1 2.2 0v3.7' }], ['path', { d: 'M9.4 9.2V4.4a1.1 1.1 0 0 1 2.2 0v4.8' }], ['path', { d: 'M11.6 9.2V5.3a1.1 1.1 0 0 1 2.2 0v4.3' }], ['path', { d: 'M13.8 9.6V7.2a1.1 1.1 0 0 1 2.1 0v4.9a4.6 4.6 0 0 1-4.6 4.6h-1.2a4.6 4.6 0 0 1-3.9-2.2l-1.9-3.1a1.1 1.1 0 0 1 1.8-1.2l1.1 1.3' }]],
    fit: [['polyline', { points: '3.8,7.2 3.8,3.8 7.2,3.8' }], ['polyline', { points: '12.8,3.8 16.2,3.8 16.2,7.2' }], ['polyline', { points: '16.2,12.8 16.2,16.2 12.8,16.2' }], ['polyline', { points: '7.2,16.2 3.8,16.2 3.8,12.8' }], ['circle', { cx: 10, cy: 10, r: 1.6 }]],
    locate: [['circle', { cx: 10, cy: 10, r: 4.8 }], ['circle', { cx: 10, cy: 10, r: 1.2, fill: 'currentColor' }], ['line', { x1: 10, y1: 2.5, x2: 10, y2: 5.2 }], ['line', { x1: 10, y1: 14.8, x2: 10, y2: 17.5 }], ['line', { x1: 2.5, y1: 10, x2: 5.2, y2: 10 }], ['line', { x1: 14.8, y1: 10, x2: 17.5, y2: 10 }]]
  };

  function svgIcon(name) {
    var d = doc();
    if (!d || typeof d.createElementNS !== 'function') {
      return (d && typeof d.createElement === 'function') ? d.createElement('span') : null;
    }
    var svg = d.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.7');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    var shapes = ICON_SHAPES[name] || [];
    for (var i = 0; i < shapes.length; i++) {
      var el = d.createElementNS(SVG_NS, shapes[i][0]);
      var attrs = shapes[i][1], keys = Object.keys(attrs);
      for (var k = 0; k < keys.length; k++) el.setAttribute(keys[k], String(attrs[keys[k]]));
      svg.appendChild(el);
    }
    return svg;
  }

  function getStrokeBounds(stroke) {
    if (!stroke) return null;
    var baseW = Number(stroke.width) || 3;
    var hw = stroke.tool === 'highlighter' ? baseW * 2.6 : baseW * 0.6;
    if (stroke.tool === 'pen' || stroke.tool === 'highlighter') {
      var pts = stroke.points || [];
      if (!pts.length) return null;
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (var i = 0; i < pts.length; i++) {
        var px = pts[i][0];
        var py = pts[i][1];
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      return { minX: minX - hw, minY: minY - hw, maxX: maxX + hw, maxY: maxY + hw };
    }
    if (isFinite(stroke.x1) && isFinite(stroke.y1) && isFinite(stroke.x2) && isFinite(stroke.y2)) {
      var extra = stroke.tool === 'arrow' ? Math.max(hw, baseW * 2.2 + 4) : hw;
      return {
        minX: Math.min(stroke.x1, stroke.x2) - extra,
        minY: Math.min(stroke.y1, stroke.y2) - extra,
        maxX: Math.max(stroke.x1, stroke.x2) + extra,
        maxY: Math.max(stroke.y1, stroke.y2) + extra
      };
    }
    return null;
  }

  /* 已提交笔迹的不可变局部包围盒懒缓存（WeakMap 不污染持久化 JSON） */
  function getCachedStrokeBounds(stroke) {
    if (!stroke) return null;
    if (strokeBoundsMap) {
      var hit = strokeBoundsMap.get(stroke);
      if (hit !== undefined) return hit;
    }
    var b = getStrokeBounds(stroke);
    if (strokeBoundsMap && b) {
      strokeBoundsMap.set(stroke, b);
    }
    return b;
  }

  function getStrokesBounds(list, indices) {
    if (!list || !list.length) return null;
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    var found = false;
    var count = indices ? indices.length : list.length;
    for (var i = 0; i < count; i++) {
      var idx = indices ? indices[i] : i;
      var b = getStrokeBounds(list[idx]);
      if (!b) continue;
      if (b.minX < minX) minX = b.minX;
      if (b.minY < minY) minY = b.minY;
      if (b.maxX > maxX) maxX = b.maxX;
      if (b.maxY > maxY) maxY = b.maxY;
      found = true;
    }
    return found ? { minX: minX, minY: minY, maxX: maxX, maxY: maxY } : null;
  }

  function rectIntersects(a, b) {
    if (!a || !b) return false;
    return !(a.maxX < b.minX || a.minX > b.maxX || a.maxY < b.minY || a.minY > b.maxY);
  }

  function pointInPolygon(px, py, poly) {
    if (!poly || poly.length < 3) return false;
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1];
      var xj = poly[j][0], yj = poly[j][1];
      var intersect = ((yi > py) !== (yj > py)) &&
        (px < (xj - xi) * (py - yi) / ((yj - yi) || 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function getPolygonBounds(poly) {
    if (!poly || !poly.length) return null;
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (var i = 0; i < poly.length; i++) {
      var x = poly[i][0], y = poly[i][1];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    return { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
  }

  function strokeInLasso(stroke, poly, polyBounds) {
    if (!stroke || !poly || poly.length < 3) return false;
    var sb = getStrokeBounds(stroke);
    if (!sb) return false;
    if (polyBounds && !rectIntersects(sb, polyBounds)) return false;
    if (stroke.tool === 'pen' || stroke.tool === 'highlighter') {
      var pts = stroke.points || [];
      if (!pts.length) return false;
      if (pts.length === 1) return pointInPolygon(pts[0][0], pts[0][1], poly);
      var hits = 0;
      for (var i = 0; i < pts.length; i++) {
        if (pointInPolygon(pts[i][0], pts[i][1], poly)) hits++;
      }
      if (pts.length === 2) {
        if (hits >= 1) return true;
        return pointInPolygon((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2, poly);
      }
      return hits >= Math.max(1, Math.ceil(pts.length * 0.35));
    }
    if (stroke.tool === 'line' || stroke.tool === 'arrow') {
      var mx = (stroke.x1 + stroke.x2) / 2;
      var my = (stroke.y1 + stroke.y2) / 2;
      if (pointInPolygon(mx, my, poly)) return true;
      var lSamples = [
        [stroke.x1, stroke.y1],
        [stroke.x2, stroke.y2],
        [(stroke.x1 + mx) / 2, (stroke.y1 + my) / 2],
        [(stroke.x2 + mx) / 2, (stroke.y2 + my) / 2]
      ];
      var lHits = 0;
      for (var li = 0; li < lSamples.length; li++) {
        if (pointInPolygon(lSamples[li][0], lSamples[li][1], poly)) lHits++;
      }
      return lHits >= 2;
    }
    if (stroke.tool === 'rect' || stroke.tool === 'ellipse') {
      var cx = (stroke.x1 + stroke.x2) / 2;
      var cy = (stroke.y1 + stroke.y2) / 2;
      if (pointInPolygon(cx, cy, poly)) return true;
      var rSamples = [
        [stroke.x1, stroke.y1],
        [stroke.x2, stroke.y1],
        [stroke.x2, stroke.y2],
        [stroke.x1, stroke.y2]
      ];
      var rHits = 0;
      for (var ri = 0; ri < rSamples.length; ri++) {
        if (pointInPolygon(rSamples[ri][0], rSamples[ri][1], poly)) rHits++;
      }
      return rHits >= 2;
    }
    return false;
  }

  function snapShapeEnd(tool, x1, y1, x2, y2, shiftKey) {
    if (global.InkEngine && typeof InkEngine.snapShapeEnd === 'function') {
      return InkEngine.snapShapeEnd(tool, x1, y1, x2, y2, shiftKey);
    }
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

  function distSqPointToSegment(px, py, x1, y1, x2, y2) {
    if (global.InkEngine && typeof InkEngine.distSqPointToSegment === 'function') {
      return InkEngine.distSqPointToSegment(px, py, x1, y1, x2, y2);
    }
    var dx = x2 - x1, dy = y2 - y1, lenSq = dx * dx + dy * dy;
    if (lenSq === 0) { var ex = px - x1, ey = py - y1; return ex * ex + ey * ey; }
    var t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    if (t < 0) t = 0; else if (t > 1) t = 1;
    var rx = px - (x1 + t * dx), ry = py - (y1 + t * dy);
    return rx * rx + ry * ry;
  }

  function distPointToSegment(px, py, x1, y1, x2, y2) {
    return Math.sqrt(distSqPointToSegment(px, py, x1, y1, x2, y2));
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
    if (global.InkEngine && typeof InkEngine.distSqSegmentToSegment === 'function') {
      return InkEngine.distSqSegmentToSegment(ax, ay, bx, by, cx, cy, dx, dy);
    }
    if (ax === bx && ay === by) return distSqPointToSegment(ax, ay, cx, cy, dx, dy);
    if (cx === dx && cy === dy) return distSqPointToSegment(cx, cy, ax, ay, bx, by);
    if (segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy)) return 0;
    var d1 = distSqPointToSegment(ax, ay, cx, cy, dx, dy), d2 = distSqPointToSegment(bx, by, cx, cy, dx, dy);
    var d3 = distSqPointToSegment(cx, cy, ax, ay, bx, by), d4 = distSqPointToSegment(dx, dy, ax, ay, bx, by);
    var m12 = d1 < d2 ? d1 : d2, m34 = d3 < d4 ? d3 : d4;
    return m12 < m34 ? m12 : m34;
  }

  function ellipseHitPoint(cx, cy, rx, ry, px, py, pad) {
    var dx = px - cx, dy = py - cy, norm = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
    var band = pad / Math.min(rx, ry), lo = Math.max(0, 1 - band), hi = 1 + band;
    return norm >= lo * lo && norm <= hi * hi;
  }

  function strokeHitTestSegment(stroke, x1, y1, x2, y2, radius) {
    if (!stroke) return false;
    if (global.InkEngine && typeof InkEngine.hitTestStroke === 'function') {
      return InkEngine.hitTestStroke(stroke, x1, y1, x2, y2, radius);
    }
    var pad = Math.max(radius || 10, (stroke.width || 2.5) * 1.4 + 6);
    var sb = getCachedStrokeBounds(stroke);
    if (sb && (sb.maxX < Math.min(x1, x2) - pad || sb.minX > Math.max(x1, x2) + pad ||
        sb.maxY < Math.min(y1, y2) - pad || sb.minY > Math.max(y1, y2) + pad)) return false;
    var padSq = pad * pad;
    if (stroke.tool === 'pen' || stroke.tool === 'highlighter') {
      var pts = stroke.points || [];
      if (!pts.length) return false;
      if (pts.length === 1) return distSqPointToSegment(pts[0][0], pts[0][1], x1, y1, x2, y2) <= padSq;
      for (var i = 1; i < pts.length; i++) {
        if (distSqSegmentToSegment(x1, y1, x2, y2, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]) <= padSq) return true;
      }
      return false;
    }
    if (stroke.tool === 'line' || stroke.tool === 'arrow') return distSqSegmentToSegment(x1, y1, x2, y2, stroke.x1, stroke.y1, stroke.x2, stroke.y2) <= padSq;
    if (stroke.tool === 'rect') {
      var minX = Math.min(stroke.x1, stroke.x2), maxX = Math.max(stroke.x1, stroke.x2);
      var minY = Math.min(stroke.y1, stroke.y2), maxY = Math.max(stroke.y1, stroke.y2);
      return distSqSegmentToSegment(x1, y1, x2, y2, minX, minY, maxX, minY) <= padSq ||
        distSqSegmentToSegment(x1, y1, x2, y2, maxX, minY, maxX, maxY) <= padSq ||
        distSqSegmentToSegment(x1, y1, x2, y2, maxX, maxY, minX, maxY) <= padSq ||
        distSqSegmentToSegment(x1, y1, x2, y2, minX, maxY, minX, minY) <= padSq;
    }
    if (stroke.tool === 'ellipse') {
      var cx = (stroke.x1 + stroke.x2) / 2, cy = (stroke.y1 + stroke.y2) / 2;
      var rx = Math.max(2, Math.abs(stroke.x2 - stroke.x1) / 2), ry = Math.max(2, Math.abs(stroke.y2 - stroke.y1) / 2);
      if (ellipseHitPoint(cx, cy, rx, ry, x1, y1, pad)) return true;
      if (x1 === x2 && y1 === y2) return false;
      var segLen = Math.hypot(x2 - x1, y2 - y1), steps = Math.min(48, Math.max(1, Math.ceil(segLen / Math.max(6, pad * 0.6))));
      for (var s = 1; s <= steps; s++) {
        var t = s / steps;
        if (ellipseHitPoint(cx, cy, rx, ry, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, pad)) return true;
      }
      return false;
    }
    return false;
  }

  function strokeHitTest(stroke, px, py, radius) {
    return strokeHitTestSegment(stroke, px, py, px, py, radius);
  }

  /* 零内存分配原题批注线段碰撞：直接把视口擦除段转换到锚点像素空间 + AABB 预剪枝 */
  function annotStrokeHitTestViewportSegment(st, frame, vx1, vy1, vx2, vy2, radius) {
    if (!st || !frame) return false;
    var ax1 = vx1 - frame.left;
    var ay1 = vy1 - frame.top;
    var ax2 = vx2 - frame.left;
    var ay2 = vy2 - frame.top;
    if (!frame.norm) {
      return strokeHitTestSegment(st, ax1, ay1, ax2, ay2, radius);
    }
    var fw = frame.width;
    var fh = frame.height;
    var baseW = Number(st.width) || 2.5;
    var halfStroke = st.tool === 'highlighter' ? (strokeHighlightWidth(st) * 0.5) : (baseW * 0.7);
    var pad = Math.max(Number(radius) || 14, halfStroke + 4);
    var sb = getCachedStrokeBounds(st);
    if (sb) {
      /* 归一化笔迹：sb 中已含 norm 空间下的小边距，换算回像素后叠加 pad 做宽裕 AABB 剪枝 */
      var hwPx = (st.tool === 'highlighter' ? (st.width || 3) * 2.6 : (st.width || 3) * 0.6) + pad + 4;
      var qMinX = (ax1 < ax2 ? ax1 : ax2) - hwPx;
      var qMaxX = (ax1 > ax2 ? ax1 : ax2) + hwPx;
      var qMinY = (ay1 < ay2 ? ay1 : ay2) - hwPx;
      var qMaxY = (ay1 > ay2 ? ay1 : ay2) + hwPx;
      if (sb.maxX * fw < qMinX || sb.minX * fw > qMaxX || sb.maxY * fh < qMinY || sb.minY * fh > qMaxY) {
        return false;
      }
    }
    var padSq = pad * pad;
    if (st.tool === 'pen' || st.tool === 'highlighter') {
      var pts = st.points || [];
      if (!pts.length) return false;
      if (pts.length === 1) {
        return distSqPointToSegment(pts[0][0] * fw, pts[0][1] * fh, ax1, ay1, ax2, ay2) <= padSq;
      }
      for (var i = 1; i < pts.length; i++) {
        if (distSqSegmentToSegment(
          ax1, ay1, ax2, ay2,
          pts[i - 1][0] * fw, pts[i - 1][1] * fh,
          pts[i][0] * fw, pts[i][1] * fh
        ) <= padSq) {
          return true;
        }
      }
      return false;
    }
    var sx1 = st.x1 * fw, sy1 = st.y1 * fh, sx2 = st.x2 * fw, sy2 = st.y2 * fh;
    if (st.tool === 'line' || st.tool === 'arrow') {
      return distSqSegmentToSegment(ax1, ay1, ax2, ay2, sx1, sy1, sx2, sy2) <= padSq;
    }
    if (st.tool === 'rect') {
      var rMinX = Math.min(sx1, sx2), rMaxX = Math.max(sx1, sx2);
      var rMinY = Math.min(sy1, sy2), rMaxY = Math.max(sy1, sy2);
      return (
        distSqSegmentToSegment(ax1, ay1, ax2, ay2, rMinX, rMinY, rMaxX, rMinY) <= padSq ||
        distSqSegmentToSegment(ax1, ay1, ax2, ay2, rMaxX, rMinY, rMaxX, rMaxY) <= padSq ||
        distSqSegmentToSegment(ax1, ay1, ax2, ay2, rMaxX, rMaxY, rMinX, rMaxY) <= padSq ||
        distSqSegmentToSegment(ax1, ay1, ax2, ay2, rMinX, rMaxY, rMinX, rMinY) <= padSq
      );
    }
    if (st.tool === 'ellipse') {
      var ecx = (sx1 + sx2) / 2, ecy = (sy1 + sy2) / 2;
      var erx = Math.max(2, Math.abs(sx2 - sx1) / 2);
      var ery = Math.max(2, Math.abs(sy2 - sy1) / 2);
      if (ellipseHitPoint(ecx, ecy, erx, ery, ax1, ay1, pad)) return true;
      if (ax1 === ax2 && ay1 === ay2) return false;
      var eLen = Math.hypot(ax2 - ax1, ay2 - ay1);
      var eSteps = Math.min(48, Math.max(1, Math.ceil(eLen / Math.max(6, pad * 0.6))));
      for (var es = 1; es <= eSteps; es++) {
        var et = es / eSteps;
        if (ellipseHitPoint(ecx, ecy, erx, ery, ax1 + (ax2 - ax1) * et, ay1 + (ay2 - ay1) * et, pad)) return true;
      }
      return false;
    }
    return false;
  }

  function drawPaperPattern(ctx, w, hVal, paperId, forceLight, view) {
    var dark = forceLight ? false : isDarkTheme();
    var v = view || defaultView(), z = Math.max(MIN_ZOOM, Number(v.zoom) || 1);
    var vx = Number(v.x) || 0, vy = Number(v.y) || 0;
    var rightW = vx + w / z, bottomW = vy + hVal / z;
    ctx.save();
    ctx.fillStyle = forceLight ? '#fbf8f1' : (dark ? '#242725' : (isLampPaperMode() ? '#ddd5c3' : '#fbf8f1'));
    ctx.fillRect(0, 0, w, hVal);
    if (paperId === 'dots') {
      ctx.fillStyle = dark ? 'rgba(122, 184, 163, 0.16)' : 'rgba(38, 72, 62, 0.16)';
      var stepD = 24; while (stepD * z < 12) stepD *= 2;
      var dotR = Math.max(0.85, Math.min(1.5, 1.05 * Math.sqrt(z)));
      var startDX = Math.floor((vx - 16) / stepD) * stepD + 16, startDY = Math.floor((vy - 16) / stepD) * stepD + 16;
      var canBatch = typeof ctx.moveTo === 'function';
      if (canBatch) ctx.beginPath();
      for (var wy = startDY, yc = 0; wy < bottomW + stepD && yc < 180; wy += stepD, yc++) {
        var sy = (wy - vy) * z; if (sy < -2 || sy > hVal + 2) continue;
        for (var wx = startDX, xc = 0; wx < rightW + stepD && xc < 180; wx += stepD, xc++) {
          var sx = (wx - vx) * z; if (sx < -2 || sx > w + 2) continue;
          if (canBatch) { ctx.moveTo(sx + dotR, sy); ctx.arc(sx, sy, dotR, 0, Math.PI * 2); }
          else { ctx.beginPath(); ctx.arc(sx, sy, dotR, 0, Math.PI * 2); ctx.fill(); }
        }
      }
      if (canBatch) ctx.fill();
    } else if (paperId === 'grid') {
      ctx.strokeStyle = dark ? 'rgba(122, 184, 163, 0.09)' : 'rgba(38, 72, 62, 0.09)';
      ctx.lineWidth = 1;
      var stepG = 24; while (stepG * z < 12) stepG *= 2;
      ctx.beginPath();
      for (var wgx = Math.floor(vx / stepG) * stepG, gx = 0; wgx < rightW + stepG && gx < 220; wgx += stepG, gx++) {
        var sgx = Math.round((wgx - vx) * z) + 0.5; if (sgx >= 0 && sgx <= w) { ctx.moveTo(sgx, 0); ctx.lineTo(sgx, hVal); }
      }
      for (var wgy = Math.floor(vy / stepG) * stepG, gy = 0; wgy < bottomW + stepG && gy < 220; wgy += stepG, gy++) {
        var sgy = Math.round((wgy - vy) * z) + 0.5; if (sgy >= 0 && sgy <= hVal) { ctx.moveTo(0, sgy); ctx.lineTo(w, sgy); }
      }
      ctx.stroke();
    } else if (paperId === 'lined') {
      ctx.strokeStyle = dark ? 'rgba(122, 184, 163, 0.10)' : 'rgba(38, 72, 62, 0.11)';
      ctx.lineWidth = 1;
      var stepL = 32; while (stepL * z < 14) stepL *= 2;
      ctx.beginPath();
      for (var wly = Math.floor((vy - 34) / stepL) * stepL + 34, ly = 0; wly < bottomW + stepL && ly < 220; wly += stepL, ly++) {
        var sly = Math.round((wly - vy) * z) + 0.5; if (sly >= 0 && sly <= hVal) { ctx.moveTo(0, sly); ctx.lineTo(w, sly); }
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function hasVariablePressure(pts) {
    if (!pts || pts.length < 2) return false;
    for (var i = 0; i < pts.length; i++) {
      if (pts[i] && pts[i].length >= 3 && typeof pts[i][2] === 'number') return true;
    }
    return false;
  }

  function drawStroke(ctx, stroke, forceLight) {
    if (!stroke) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = resolveColorHex(stroke.color, forceLight);
    ctx.fillStyle = ctx.strokeStyle;

    var baseW = Number(stroke.width) || 3;
    var isHi = stroke.tool === 'highlighter';
    var hiW = isHi ? strokeHighlightWidth(stroke) : baseW;
    if (isHi) {
      ctx.globalAlpha = forceLight ? 0.30 : (isDarkTheme() ? 0.34 : 0.28);
      ctx.lineWidth = hiW;
    } else {
      ctx.globalAlpha = 1;
      ctx.lineWidth = baseW;
    }

    if (stroke.tool === 'pen' || isHi) {
      var pts = stroke.points || [];
      if (!pts.length) { ctx.restore(); return; }
      if (pts.length === 1) {
        var w0 = isHi ? hiW : ((pts[0].length >= 3 && typeof pts[0][2] === 'number') ? quantizeWidth(baseW, pts[0][2]) : baseW);
        var r0 = Math.max(0.75, w0 * 0.5);
        ctx.beginPath();
        ctx.arc(pts[0][0], pts[0][1], r0, 0, Math.PI * 2);
        ctx.fill();
      } else if (stroke.tool === 'pen' && hasVariablePressure(pts)) {
        /* 统一 0.25px 压感步进（与 InkEngine.quantizeWidth 及 SVG 输出完全一致，零抬笔跳变） */
        var prevMidX = pts[0][0];
        var prevMidY = pts[0][1];
        var curW = null;
        var hasSub = false;
        for (var j = 1; j < pts.length; j++) {
          var pCur = pts[j];
          var pPrev = pts[j - 1];
          var midX2 = (pPrev[0] + pCur[0]) * 0.5;
          var midY2 = (pPrev[1] + pCur[1]) * 0.5;
          var pr = typeof pCur[2] === 'number' ? pCur[2] : (typeof pPrev[2] === 'number' ? pPrev[2] : 0.5);
          var qW = quantizeWidth(baseW, pr);
          if (curW !== null && qW !== curW && hasSub) {
            ctx.stroke();
            hasSub = false;
          }
          if (!hasSub) {
            curW = qW;
            ctx.lineWidth = qW;
            ctx.beginPath();
            ctx.moveTo(prevMidX, prevMidY);
            hasSub = true;
          }
          ctx.quadraticCurveTo(pPrev[0], pPrev[1], midX2, midY2);
          prevMidX = midX2;
          prevMidY = midY2;
        }
        var pLast = pts[pts.length - 1];
        var endW = quantizeWidth(baseW, typeof pLast[2] === 'number' ? pLast[2] : 0.5);
        if (curW !== null && endW !== curW && hasSub) {
          ctx.stroke();
          hasSub = false;
        }
        if (!hasSub) {
          curW = endW;
          ctx.lineWidth = endW;
          ctx.beginPath();
          ctx.moveTo(prevMidX, prevMidY);
          hasSub = true;
        }
        ctx.lineTo(pLast[0], pLast[1]);
        if (hasSub) ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (var i = 1; i < pts.length; i++) {
          var px1 = pts[i - 1][0], py1 = pts[i - 1][1];
          var px2 = pts[i][0], py2 = pts[i][1];
          ctx.quadraticCurveTo(px1, py1, (px1 + px2) * 0.5, (py1 + py2) * 0.5);
        }
        var last = pts[pts.length - 1];
        ctx.lineTo(last[0], last[1]);
        ctx.stroke();
      }
    } else if (stroke.tool === 'line') {
      ctx.beginPath();
      ctx.moveTo(stroke.x1, stroke.y1);
      ctx.lineTo(stroke.x2, stroke.y2);
      ctx.stroke();
    } else if (stroke.tool === 'arrow') {
      ctx.beginPath();
      ctx.moveTo(stroke.x1, stroke.y1);
      ctx.lineTo(stroke.x2, stroke.y2);
      ctx.stroke();
      var ang = Math.atan2(stroke.y2 - stroke.y1, stroke.x2 - stroke.x1);
      var headLen = Math.max(10, baseW * 3.8);
      ctx.beginPath();
      ctx.moveTo(stroke.x2, stroke.y2);
      ctx.lineTo(
        stroke.x2 - headLen * Math.cos(ang - Math.PI / 6),
        stroke.y2 - headLen * Math.sin(ang - Math.PI / 6)
      );
      ctx.moveTo(stroke.x2, stroke.y2);
      ctx.lineTo(
        stroke.x2 - headLen * Math.cos(ang + Math.PI / 6),
        stroke.y2 - headLen * Math.sin(ang + Math.PI / 6)
      );
      ctx.stroke();
    } else if (stroke.tool === 'rect') {
      ctx.beginPath();
      ctx.rect(stroke.x1, stroke.y1, stroke.x2 - stroke.x1, stroke.y2 - stroke.y1);
      ctx.stroke();
    } else if (stroke.tool === 'ellipse') {
      var cx = (stroke.x1 + stroke.x2) / 2;
      var cy = (stroke.y1 + stroke.y2) / 2;
      var rx = Math.max(0.5, Math.abs(stroke.x2 - stroke.x1) / 2);
      var ry = Math.max(0.5, Math.abs(stroke.y2 - stroke.y1) / 2);
      ctx.beginPath();
      if (typeof ctx.ellipse === 'function') {
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(cx, cy, (rx + ry) / 2, 0, Math.PI * 2);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function expandDirtyRect(rect, x, y, pad) {
    var p = pad || 0;
    if (!rect) return { minX: x - p, minY: y - p, maxX: x + p, maxY: y + p };
    if (x - p < rect.minX) rect.minX = x - p;
    if (y - p < rect.minY) rect.minY = y - p;
    if (x + p > rect.maxX) rect.maxX = x + p;
    if (y + p > rect.maxY) rect.maxY = y + p;
    return rect;
  }

  function computeProjectedDirtyRect(ps) {
    if (!ps) return null;
    var baseW = Number(ps.width) || 3;
    var pad = (ps.tool === 'highlighter' ? baseW * 3.0 : (ps.tool === 'arrow' ? Math.max(14, baseW * 4.2) : baseW * 1.6)) + 8;
    if (ps.tool === 'pen' || ps.tool === 'highlighter') {
      var pts = ps.points || [];
      if (!pts.length) return null;
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (var i = 0; i < pts.length; i++) {
        var px = pts[i][0], py = pts[i][1];
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      return { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
    }
    return {
      minX: Math.min(ps.x1, ps.x2) - pad,
      minY: Math.min(ps.y1, ps.y2) - pad,
      maxX: Math.max(ps.x1, ps.x2) + pad,
      maxY: Math.max(ps.y1, ps.y2) + pad
    };
  }

  /* O(1) 增量二次贝塞尔段绘制（pen 专用，统一 0.25px 量化，支持 finalize 补绘末段零跳变） */
  function drawStrokeIncrementalPen(ctx, stroke, drawnCount, prevMidX, prevMidY, frame, origin, dirtyRef, finalize) {
    if (!ctx || !stroke || stroke.tool !== 'pen') return null;
    var pts = stroke.points || [];
    var n = pts.length;
    if (!n || (n <= drawnCount && !(finalize && n >= 2))) {
      return { count: drawnCount, midX: prevMidX, midY: prevMidY };
    }
    var useFrame = !!frame;
    var isNorm = !!(useFrame && frame.norm);
    var fLeft = useFrame ? frame.left : 0;
    var fTop = useFrame ? frame.top : 0;
    var fW = useFrame ? frame.width : 1;
    var fH = useFrame ? frame.height : 1;
    var oLeft = origin ? origin.left : 0;
    var oTop = origin ? origin.top : 0;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 1;
    var colorHex = resolveColorHex(stroke.color, false);
    ctx.strokeStyle = colorHex;
    ctx.fillStyle = colorHex;
    var baseW = Number(stroke.width) || 3;

    if (n === 1 && drawnCount === 0) {
      var x0 = useFrame ? ((isNorm ? (fLeft + pts[0][0] * fW) : (fLeft + pts[0][0])) - oLeft) : pts[0][0];
      var y0 = useFrame ? ((isNorm ? (fTop + pts[0][1] * fH) : (fTop + pts[0][1])) - oTop) : pts[0][1];
      var w0 = (pts[0].length >= 3 && typeof pts[0][2] === 'number') ? quantizeWidth(baseW, pts[0][2]) : baseW;
      var r0 = Math.max(0.75, w0 * 0.5);
      ctx.beginPath();
      ctx.arc(x0, y0, r0, 0, Math.PI * 2);
      ctx.fill();
      if (dirtyRef) dirtyRef.rect = expandDirtyRect(dirtyRef.rect, x0, y0, r0 + 5);
      ctx.restore();
      return { count: 1, midX: x0, midY: y0 };
    }

    var startJ = drawnCount > 1 ? drawnCount : 1;
    var curMidX = prevMidX;
    var curMidY = prevMidY;
    if (drawnCount === 0) {
      curMidX = useFrame ? ((isNorm ? (fLeft + pts[0][0] * fW) : (fLeft + pts[0][0])) - oLeft) : pts[0][0];
      curMidY = useFrame ? ((isNorm ? (fTop + pts[0][1] * fH) : (fTop + pts[0][1])) - oTop) : pts[0][1];
    }
    var curW = null;
    var hasSub = false;
    for (var j = startJ; j < n; j++) {
      var pPrev = pts[j - 1];
      var pCur = pts[j];
      var px1 = useFrame ? ((isNorm ? (fLeft + pPrev[0] * fW) : (fLeft + pPrev[0])) - oLeft) : pPrev[0];
      var py1 = useFrame ? ((isNorm ? (fTop + pPrev[1] * fH) : (fTop + pPrev[1])) - oTop) : pPrev[1];
      var px2 = useFrame ? ((isNorm ? (fLeft + pCur[0] * fW) : (fLeft + pCur[0])) - oLeft) : pCur[0];
      var py2 = useFrame ? ((isNorm ? (fTop + pCur[1] * fH) : (fTop + pCur[1])) - oTop) : pCur[1];
      var mx = (px1 + px2) * 0.5;
      var my = (py1 + py2) * 0.5;
      var hasPr = (pCur.length >= 3 && typeof pCur[2] === 'number') || (pPrev.length >= 3 && typeof pPrev[2] === 'number');
      var qW = hasPr ? quantizeWidth(baseW, (pCur.length >= 3 && typeof pCur[2] === 'number') ? pCur[2] : pPrev[2]) : baseW;
      if (curW !== null && qW !== curW && hasSub) {
        ctx.stroke();
        hasSub = false;
      }
      if (!hasSub) {
        curW = qW;
        ctx.lineWidth = qW;
        ctx.beginPath();
        ctx.moveTo(curMidX, curMidY);
        hasSub = true;
      }
      ctx.quadraticCurveTo(px1, py1, mx, my);
      if (dirtyRef) {
        var dp = qW + 5;
        dirtyRef.rect = expandDirtyRect(dirtyRef.rect, curMidX, curMidY, dp);
        dirtyRef.rect = expandDirtyRect(dirtyRef.rect, px1, py1, dp);
        dirtyRef.rect = expandDirtyRect(dirtyRef.rect, mx, my, dp);
      }
      curMidX = mx;
      curMidY = my;
    }
    if (finalize && n >= 2) {
      var pEnd = pts[n - 1];
      var ex = useFrame ? ((isNorm ? (fLeft + pEnd[0] * fW) : (fLeft + pEnd[0])) - oLeft) : pEnd[0];
      var ey = useFrame ? ((isNorm ? (fTop + pEnd[1] * fH) : (fTop + pEnd[1])) - oTop) : pEnd[1];
      var endW = (pEnd.length >= 3 && typeof pEnd[2] === 'number') ? quantizeWidth(baseW, pEnd[2]) : baseW;
      if (curW !== null && endW !== curW && hasSub) {
        ctx.stroke();
        hasSub = false;
      }
      if (!hasSub) {
        curW = endW;
        ctx.lineWidth = endW;
        ctx.beginPath();
        ctx.moveTo(curMidX, curMidY);
        hasSub = true;
      }
      ctx.lineTo(ex, ey);
      if (dirtyRef) {
        var ep = endW + 5;
        dirtyRef.rect = expandDirtyRect(dirtyRef.rect, curMidX, curMidY, ep);
        dirtyRef.rect = expandDirtyRect(dirtyRef.rect, ex, ey, ep);
      }
      curMidX = ex;
      curMidY = ey;
    }
    if (hasSub) ctx.stroke();
    ctx.restore();
    return { count: n, midX: curMidX, midY: curMidY };
  }

  function clearSvgNode(el) {
    if (!el) return;
    while (el.lastChild) el.removeChild(el.lastChild);
    if (Array.isArray(el.children)) el.children.length = 0;
  }

  function createSvgEl(tag, attrs) {
    var d = doc();
    var el = d.createElementNS(SVG_NS, tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        el.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    return el;
  }

  /* 将单条笔迹构建为 1 个独立 SVG 节点（统一 0.25px 压感量化，与活层 Canvas 像素等价，零抬笔跳变） */
  function buildStrokeSvgNode(stroke) {
    if (!stroke) return null;
    var colorHex = resolveColorHex(stroke.color, false);
    var baseW = Number(stroke.width) || 3;
    var isHi = stroke.tool === 'highlighter';
    var strokeOpacity = isHi ? (isDarkTheme() ? 0.34 : 0.28) : 1;
    var lineW = isHi ? strokeHighlightWidth(stroke) : baseW;

    if (stroke.tool === 'pen' || isHi) {
      var pts = stroke.points || [];
      if (!pts.length) return null;
      if (pts.length === 1) {
        var w0 = isHi ? lineW : ((pts[0].length >= 3 && typeof pts[0][2] === 'number') ? quantizeWidth(baseW, pts[0][2]) : baseW);
        var r0 = Math.max(0.75, w0 * 0.5);
        return createSvgEl('circle', {
          cx: round1(pts[0][0]),
          cy: round1(pts[0][1]),
          r: round1(r0),
          fill: colorHex,
          'fill-opacity': strokeOpacity
        });
      }
      if (stroke.tool === 'pen' && hasVariablePressure(pts)) {
        var prevMidX = pts[0][0];
        var prevMidY = pts[0][1];
        var curW = null;
        var curD = [];
        var pathEls = [];
        var flushSeg = function () {
          if (!curD.length || curW === null) return;
          pathEls.push(createSvgEl('path', {
            d: curD.join(' '),
            fill: 'none',
            stroke: colorHex,
            'stroke-width': curW,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round'
          }));
          curD = [];
        };
        for (var j = 1; j < pts.length; j++) {
          var pCur = pts[j];
          var pPrev = pts[j - 1];
          var midX2 = (pPrev[0] + pCur[0]) * 0.5;
          var midY2 = (pPrev[1] + pCur[1]) * 0.5;
          var pr = typeof pCur[2] === 'number' ? pCur[2] : (typeof pPrev[2] === 'number' ? pPrev[2] : 0.5);
          var qW = quantizeWidth(baseW, pr);
          if (curW !== null && qW !== curW) flushSeg();
          if (!curD.length) {
            curW = qW;
            curD.push('M' + round1(prevMidX) + ' ' + round1(prevMidY));
          }
          curD.push('Q' + round1(pPrev[0]) + ' ' + round1(pPrev[1]) + ' ' + round1(midX2) + ' ' + round1(midY2));
          prevMidX = midX2;
          prevMidY = midY2;
        }
        var pLast = pts[pts.length - 1];
        var endW = quantizeWidth(baseW, typeof pLast[2] === 'number' ? pLast[2] : 0.5);
        if (curW !== null && endW !== curW) flushSeg();
        if (!curD.length) {
          curW = endW;
          curD.push('M' + round1(prevMidX) + ' ' + round1(prevMidY));
        }
        curD.push('L' + round1(pLast[0]) + ' ' + round1(pLast[1]));
        flushSeg();
        if (!pathEls.length) return null;
        if (pathEls.length === 1) return pathEls[0];
        var grp = createSvgEl('g');
        for (var pi = 0; pi < pathEls.length; pi++) grp.appendChild(pathEls[pi]);
        return grp;
      }
      var segs = ['M' + round1(pts[0][0]) + ' ' + round1(pts[0][1])];
      for (var i = 1; i < pts.length; i++) {
        var sx1 = pts[i - 1][0], sy1 = pts[i - 1][1];
        var sx2 = pts[i][0], sy2 = pts[i][1];
        segs.push('Q' + round1(sx1) + ' ' + round1(sy1) + ' ' + round1((sx1 + sx2) * 0.5) + ' ' + round1((sy1 + sy2) * 0.5));
      }
      var last = pts[pts.length - 1];
      segs.push('L' + round1(last[0]) + ' ' + round1(last[1]));
      var pAttrs = {
        d: segs.join(' '),
        fill: 'none',
        stroke: colorHex,
        'stroke-width': round1(lineW),
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      };
      if (strokeOpacity < 1) pAttrs['stroke-opacity'] = strokeOpacity;
      return createSvgEl('path', pAttrs);
    }
    if (stroke.tool === 'line') {
      return createSvgEl('line', {
        x1: round1(stroke.x1),
        y1: round1(stroke.y1),
        x2: round1(stroke.x2),
        y2: round1(stroke.y2),
        stroke: colorHex,
        'stroke-width': round1(lineW),
        'stroke-linecap': 'round'
      });
    }
    if (stroke.tool === 'arrow') {
      var ang = Math.atan2(stroke.y2 - stroke.y1, stroke.x2 - stroke.x1);
      var headLen = Math.max(10, baseW * 3.8);
      var hx1 = stroke.x2 - headLen * Math.cos(ang - Math.PI / 6);
      var hy1 = stroke.y2 - headLen * Math.sin(ang - Math.PI / 6);
      var hx2 = stroke.x2 - headLen * Math.cos(ang + Math.PI / 6);
      var hy2 = stroke.y2 - headLen * Math.sin(ang + Math.PI / 6);
      return createSvgEl('path', {
        d: 'M' + round1(stroke.x1) + ' ' + round1(stroke.y1) +
           ' L' + round1(stroke.x2) + ' ' + round1(stroke.y2) +
           ' M' + round1(stroke.x2) + ' ' + round1(stroke.y2) +
           ' L' + round1(hx1) + ' ' + round1(hy1) +
           ' M' + round1(stroke.x2) + ' ' + round1(stroke.y2) +
           ' L' + round1(hx2) + ' ' + round1(hy2),
        fill: 'none',
        stroke: colorHex,
        'stroke-width': round1(lineW),
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      });
    }
    if (stroke.tool === 'rect') {
      var rx = Math.min(stroke.x1, stroke.x2);
      var ry = Math.min(stroke.y1, stroke.y2);
      var rw = Math.abs(stroke.x2 - stroke.x1);
      var rh = Math.abs(stroke.y2 - stroke.y1);
      return createSvgEl('rect', {
        x: round1(rx),
        y: round1(ry),
        width: round1(rw),
        height: round1(rh),
        fill: 'none',
        stroke: colorHex,
        'stroke-width': round1(lineW),
        'stroke-linejoin': 'round'
      });
    }
    if (stroke.tool === 'ellipse') {
      var cx = (stroke.x1 + stroke.x2) / 2;
      var cy = (stroke.y1 + stroke.y2) / 2;
      var erx = Math.max(0.5, Math.abs(stroke.x2 - stroke.x1) / 2);
      var ery = Math.max(0.5, Math.abs(stroke.y2 - stroke.y1) / 2);
      return createSvgEl('ellipse', {
        cx: round1(cx),
        cy: round1(cy),
        rx: round1(erx),
        ry: round1(ery),
        fill: 'none',
        stroke: colorHex,
        'stroke-width': round1(lineW)
      });
    }
    return null;
  }


  /* 每个吸顶/滚动锚点组独立 <clipPath id="cp-..."><rect/></clipPath> + <g transform="translate(dx,dy)">，
     滚屏快路径仅原地改 rect 与 transform 属性，彻底根除每帧重建 <path> DOM 树 */
  function ensureAnchorSvgGroup(targetRoot, defsRef, anchorGroups, cid, frame, viewRect) {
    if (!targetRoot || !anchorGroups || cid == null || !frame) return null;
    if (anchorGroups[cid]) return anchorGroups[cid];
    var g = createSvgEl('g', { 'data-annot-cid': cid });
    var hasClip = !!(frame.clipRect);
    var clipWrap = null, clipPathEl = null, clipRectEl = null, clipId = '';
    var cx = 0, cy = 0, cw = 0, ch = 0;
    if (hasClip) {
      if (!defsRef.el) {
        defsRef.el = createSvgEl('defs');
        if (targetRoot.firstChild && typeof targetRoot.insertBefore === 'function') {
          targetRoot.insertBefore(defsRef.el, targetRoot.firstChild);
        } else {
          targetRoot.appendChild(defsRef.el);
        }
      }
      clipId = 'cp-' + (++globalClipSeq);
      cx = Math.round(frame.clipRect.left - viewRect.left);
      cy = Math.round(frame.clipRect.top - viewRect.top);
      cw = Math.max(0, Math.round(frame.clipRect.width));
      ch = Math.max(0, Math.round(frame.clipRect.height));
      clipRectEl = createSvgEl('rect', { x: cx, y: cy, width: cw, height: ch });
      clipPathEl = createSvgEl('clipPath', { id: clipId });
      clipPathEl.appendChild(clipRectEl);
      defsRef.el.appendChild(clipPathEl);
      clipWrap = createSvgEl('g', { 'clip-path': 'url(#' + clipId + ')' });
      clipWrap.appendChild(g);
      targetRoot.appendChild(clipWrap);
    } else {
      targetRoot.appendChild(g);
    }
    var ag = {
      g: g, clipWrap: clipWrap, clipPathEl: clipPathEl, clipRectEl: clipRectEl,
      clipId: clipId, hasClip: hasClip, clipX: cx, clipY: cy, clipW: cw, clipH: ch,
      baseLeft: frame.left - viewRect.left, baseTop: frame.top - viewRect.top,
      width: Math.round(frame.width), height: Math.round(frame.height),
      norm: !!frame.norm, dx: 0, dy: 0
    };
    anchorGroups[cid] = ag;
    return ag;
  }

  function updateAnchorSvgGroup(ag, frame, viewRect) {
    if (!ag || !frame || !viewRect) return false;
    if (!!frame.clipRect !== !!ag.hasClip) return false;
    if (ag.norm && (ag.width !== Math.round(frame.width) || ag.height !== Math.round(frame.height))) return false;
    var dx = round1((frame.left - viewRect.left) - ag.baseLeft);
    var dy = round1((frame.top - viewRect.top) - ag.baseTop);
    if (dx !== ag.dx || dy !== ag.dy) {
      ag.dx = dx;
      ag.dy = dy;
      if (dx || dy) {
        ag.g.setAttribute('transform', 'translate(' + dx + ',' + dy + ')');
      } else if (typeof ag.g.removeAttribute === 'function') {
        ag.g.removeAttribute('transform');
      } else {
        ag.g.setAttribute('transform', '');
      }
    }
    if (ag.hasClip && ag.clipRectEl && frame.clipRect) {
      var cx = Math.round(frame.clipRect.left - viewRect.left);
      var cy = Math.round(frame.clipRect.top - viewRect.top);
      var cw = Math.max(0, Math.round(frame.clipRect.width));
      var ch = Math.max(0, Math.round(frame.clipRect.height));
      if (cx !== ag.clipX) { ag.clipX = cx; ag.clipRectEl.setAttribute('x', String(cx)); }
      if (cy !== ag.clipY) { ag.clipY = cy; ag.clipRectEl.setAttribute('y', String(cy)); }
      if (cw !== ag.clipW) { ag.clipW = cw; ag.clipRectEl.setAttribute('width', String(cw)); }
      if (ch !== ag.clipH) { ag.clipH = ch; ag.clipRectEl.setAttribute('height', String(ch)); }
    }
    return true;
  }

  function fastShiftAnchorSvgGroups(anchorGroups, framesByCid, viewRect) {
    if (!anchorGroups || !framesByCid || !viewRect) return false;
    var cids = Object.keys(framesByCid);
    if (!cids.length) return false;
    for (var i = 0; i < cids.length; i++) {
      var fr = framesByCid[cids[i]];
      var ag = anchorGroups[cids[i]];
      if (!fr || !ag) return false;
      if (!!fr.clipRect !== !!ag.hasClip) return false;
      if (ag.norm && (ag.width !== Math.round(fr.width) || ag.height !== Math.round(fr.height))) return false;
    }
    for (var j = 0; j < cids.length; j++) {
      updateAnchorSvgGroup(anchorGroups[cids[j]], framesByCid[cids[j]], viewRect);
    }
    return true;
  }

  function appendStrokeToAnchorGroup(targetRoot, defsRef, anchorGroups, cid, ps, frame, viewRect) {
    var node = buildStrokeSvgNode(ps);
    if (!node) return null;
    if (anchorGroups && cid != null && frame) {
      var ag = ensureAnchorSvgGroup(targetRoot, defsRef, anchorGroups, cid, frame, viewRect);
      if (ag && ag.g) {
        ag.g.appendChild(node);
        return node;
      }
    }
    targetRoot.appendChild(node);
    return node;
  }


    return {
      svgIcon: svgIcon,
      quantizeWidth: quantizeWidth,
      strokeHighlightWidth: strokeHighlightWidth,
      getStrokeBounds: getStrokeBounds,
      getCachedStrokeBounds: getCachedStrokeBounds,
      getStrokesBounds: getStrokesBounds,
      rectIntersects: rectIntersects,
      pointInPolygon: pointInPolygon,
      getPolygonBounds: getPolygonBounds,
      strokeInLasso: strokeInLasso,
      snapShapeEnd: snapShapeEnd,
      distSqPointToSegment: distSqPointToSegment,
      distPointToSegment: distPointToSegment,
      segmentsIntersect: segmentsIntersect,
      distSqSegmentToSegment: distSqSegmentToSegment,
      ellipseHitPoint: ellipseHitPoint,
      strokeHitTestSegment: strokeHitTestSegment,
      strokeHitTest: strokeHitTest,
      annotStrokeHitTestViewportSegment: annotStrokeHitTestViewportSegment,
      drawPaperPattern: drawPaperPattern,
      hasVariablePressure: hasVariablePressure,
      drawStroke: drawStroke,
      expandDirtyRect: expandDirtyRect,
      computeProjectedDirtyRect: computeProjectedDirtyRect,
      drawStrokeIncrementalPen: drawStrokeIncrementalPen,
      clearSvgNode: clearSvgNode,
      createSvgEl: createSvgEl,
      buildStrokeSvgNode: buildStrokeSvgNode,
      ensureAnchorSvgGroup: ensureAnchorSvgGroup,
      updateAnchorSvgGroup: updateAnchorSvgGroup,
      fastShiftAnchorSvgGroups: fastShiftAnchorSvgGroups,
      appendStrokeToAnchorGroup: appendStrokeToAnchorGroup
    };
  }

  global.ScratchpadRender = { create: create };
})(typeof window !== 'undefined' ? window : this);
