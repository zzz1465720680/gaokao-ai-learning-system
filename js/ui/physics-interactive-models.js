/* 可交互与动态物理模型引擎（ES5 IIFE，零外部依赖，纯展示层）
 * 支持在 v3.1 课程 figures[].coords 中声明：
 *   { kind: "physics-model", model: "<模型名>", variant: "...", title: "...", params: { ... } }
 *
 * 2026-11-18 Phase 2 全量改造：
 *   - 移除课内跨模型切换下拉框 (.phy-model-select) 与静态图双选项卡 (.phy-view-static)，
 *     每课专注展示精准匹配的唯一交互模型。
 *   - renderFigureNode(fig) 正式读取 coords.variant 与参数别名 (aliases / normalizeParams)。
 *   - 激活闲置模型 spring-oscillator（调 k / m / amp，显示平衡位置、回复力、x-t 与 Ek/Ep）。
 *   - 升级/修复 kinematics-xt-vt (braking/vertical/chase)、force-equilibrium (矢量圆旋转+双向静摩擦)、
 *     vertical-circle-orbit (rod/rope)、emi-rod (single/dual)、magnetic-circle (unbounded/bounded/cyclotron)、
 *     ac-transformer (generator/transformer 因果链拆分)、wave-optics-gas (四分支+临界角全反射连续演化)、
 *     momentum-collision (u1/v1, u2/v2, e 全兼容)、conveyor-belt、projectile-incline、electric-field-capacitor。
 *   - 补建 8 个全新模型：satellite-orbit、dc-circuit、river-boat、efield-deflection、
 *     simple-pendulum、wave-vibration-link、photoelectric-effect、nuclear-decay。
 *   - 播放条补齐「播放/暂停/单步/重置/倍速/时间轴」。
 */
(function (root) {
  'use strict';

  var _nextId = 1;
  var _registry = {};
  var _delegated = false;
  var _decayCache = { key: '', taus: null, theoPtsStr: '', simPtsStr: '' };

  function getNuclearDecayCache(n0, halfLife) {
    var key = n0 + ':' + halfLife;
    if (_decayCache.key === key && _decayCache.taus) return _decayCache;
    var taus = new Array(n0);
    for (var i = 0; i < n0; i++) {
      taus[i] = -halfLife * (Math.log(1 - detHash01(i)) / Math.LN2);
    }
    var px0 = 320, py0 = 218, pw = 290, ph = 156, tSpan = 10;
    var theoPts = [], simPts = [];
    for (var s = 0; s <= 50; s++) {
      var tt = (s / 50) * tSpan;
      var xStr = fmt(px0 + (clamp(tt, 0, tSpan) / tSpan) * pw, 1);
      var theoFrac = Math.pow(0.5, tt / halfLife);
      theoPts.push(xStr + ',' + fmt(py0 - clamp(theoFrac, 0, 1) * ph, 1));
      var cnt = 0;
      for (var j = 0; j < n0; j++) {
        if (tt < taus[j]) cnt++;
      }
      simPts.push(xStr + ',' + fmt(py0 - clamp(cnt / n0, 0, 1) * ph, 1));
    }
    _decayCache = {
      key: key,
      taus: taus,
      theoPtsStr: theoPts.join(' '),
      simPtsStr: simPts.join(' ')
    };
    return _decayCache;
  }

  function pruneRegistry() {
    if (!root.document) return;
    var keys = Object.keys(_registry);
    for (var i = 0; i < keys.length; i++) {
      var wid = keys[i];
      var rec = _registry[wid];
      if (!rec) { delete _registry[wid]; continue; }
      if (rec.mountEl && rec.mountEl.isConnected === true) {
        rec._everMounted = true;
      } else if (rec._everMounted && rec.mountEl && rec.mountEl.isConnected === false) {
        stopPlayback(wid);
        delete _registry[wid];
      }
    }
    keys = Object.keys(_registry);
    if (keys.length > 64 && typeof root.document.querySelector === 'function') {
      for (var j = 0; j < keys.length; j++) {
        var wid2 = keys[j];
        var rec2 = _registry[wid2];
        if (!rec2 || rec2.playing) continue;
        if (!root.document.querySelector('[data-phy-widget-id="' + wid2 + '"]')) {
          stopPlayback(wid2);
          delete _registry[wid2];
        }
      }
    }
  }

  function clamp(val, min, max) {
    val = Number(val);
    if (isNaN(val)) val = min;
    return val < min ? min : (val > max ? max : val);
  }

  function lerp(a, b, k) { return a + (b - a) * k; }

  function fmt(num, digits) {
    if (digits == null) digits = 2;
    var n = Number(num);
    if (!isFinite(n)) return '0';
    return n.toFixed(digits).replace(/\.00$/, '');
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function shallowCopy(obj) {
    var out = {};
    var k;
    if (obj) {
      for (k in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, k)) out[k] = obj[k];
      }
    }
    return out;
  }

  function svgDefs(uid) {
    return '<defs>' +
      '<marker id="pa-blue-' + uid + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
        '<path d="M0 1 L10 5 L0 9 z" fill="#1d4ed8"/></marker>' +
      '<marker id="pa-red-' + uid + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
        '<path d="M0 1 L10 5 L0 9 z" fill="#dc2626"/></marker>' +
      '<marker id="pa-green-' + uid + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
        '<path d="M0 1 L10 5 L0 9 z" fill="#15803d"/></marker>' +
      '<marker id="pa-amber-' + uid + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
        '<path d="M0 1 L10 5 L0 9 z" fill="#b45309"/></marker>' +
      '<marker id="pa-slate-' + uid + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">' +
        '<path d="M0 1 L10 5 L0 9 z" fill="#475569"/></marker>' +
      '</defs>';
  }

  /* 能量交换条：parts = [{label, val, color}]，total 为满刻度 */
  function energyBarsSvg(x, y, w, parts, total, uid) {
    if (!total || total <= 0) total = 1;
    var html = '<text x="' + x + '" y="' + (y - 6) + '" font-size="11" fill="#475569" font-weight="bold">能量实时分配</text>';
    var cx = x;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var pw = Math.max(0, clamp(p.val / total, 0, 1) * w);
      if (pw > 0.5) {
        html += '<rect x="' + fmt(cx, 1) + '" y="' + y + '" width="' + fmt(pw, 1) + '" height="14" fill="' + p.color + '" fill-opacity="0.85"/>';
      }
      cx += pw;
    }
    html += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="14" fill="none" stroke="#94a3b8" stroke-width="1"/>';
    var lx = x;
    for (var j = 0; j < parts.length; j++) {
      var q = parts[j];
      html += '<rect x="' + lx + '" y="' + (y + 20) + '" width="9" height="9" fill="' + q.color + '"/>' +
        '<text x="' + (lx + 13) + '" y="' + (y + 28) + '" font-size="10.5" fill="#334155">' + esc(q.label) + ' ' + fmt(q.val, 1) + ' J</text>';
      lx += 118;
    }
    return html;
  }

  /* 确定性伪随机小数 (0, 1)，用于核衰变等统计模型避免每帧闪烁 */
  function detHash01(idx) {
    var x = Math.sin((idx + 1) * 12.9898 + 78.233) * 43758.5453;
    var frac = x - Math.floor(x);
    return clamp(frac, 0.001, 0.999);
  }

  /* ------------------------------------------------------------------ *
   * 21 个可交互物理模型定义（13 既有升级/激活 + 8 全新补建）
   * ------------------------------------------------------------------ */
  var MODELS = {
    /* 1. 运动学：刹车 / 竖直上抛与自由落体 / 双车追及 */
    'kinematics-xt-vt': {
      label: '运动学图像与规律演化',
      animateKey: 't',
      tMax: 8,
      defaults: { mode: 'chase', v0: 20, v1: 4, a1: 2, v2: 10, a2: 0, d0: 12, g: 10, t: 0 },
      variantMap: {
        braking: { mode: 'braking', v0: 20, a1: -4 },
        vertical: { mode: 'vertical', v0: 20, g: 10 },
        freefall: { mode: 'vertical', v0: 0, g: 10 },
        chase: { mode: 'chase', v1: 4, a1: 2, v2: 10, a2: 0, d0: 12 },
        motion: { mode: 'chase' }
      },
      aliases: { a: 'a1' },
      normalizeParams: function (params, raw) {
        if (params.mode === 'braking') {
          if (raw && raw.v0 != null) params.v0 = Number(raw.v0);
          else if (raw && raw.v1 != null && raw.v0 == null) params.v0 = Number(raw.v1);
          if (Number(params.a1) > -0.1) params.a1 = -Math.max(1, Math.abs(Number(params.a1) || 4));
        }
        if (params.mode === 'vertical' && raw && raw.v1 != null && raw.v0 == null) {
          params.v0 = Number(raw.v1);
        }
      },
      presets: [
        { name: '标准刹车 (不倒车)', params: { mode: 'braking', v0: 20, a1: -4, t: 0 }, showIf: function (p) { return p.mode === 'braking'; } },
        { name: '急刹车 (a=-6m/s²)', params: { mode: 'braking', v0: 24, a1: -6, t: 0 }, showIf: function (p) { return p.mode === 'braking'; } },
        { name: '竖直上抛对称 (v₀=20)', params: { mode: 'vertical', v0: 20, g: 10, t: 0 }, showIf: function (p) { return p.mode === 'vertical'; } },
        { name: '自由落体 (v₀=0)', params: { mode: 'vertical', v0: 0, g: 10, t: 0 }, showIf: function (p) { return p.mode === 'vertical'; } },
        { name: '加速追匀速 (必追上)', params: { mode: 'chase', v1: 2, a1: 2.5, v2: 8, a2: 0, d0: 10, t: 0 }, showIf: function (p) { return p.mode === 'chase'; } },
        { name: '匀速追加速 (防撞/二次相遇)', params: { mode: 'chase', v1: 12, a1: 0, v2: 2, a2: 3, d0: 15, t: 0 }, showIf: function (p) { return p.mode === 'chase'; } },
        { name: '共速时恰好不相撞', params: { mode: 'chase', v1: 12, a1: -2, v2: 4, a2: 0, d0: 16, t: 0 }, showIf: function (p) { return p.mode === 'chase'; } }
      ],
      sliders: [
        { key: 'v0', label: '初速度 v₀ (m/s)', min: 4, max: 32, step: 1, showIf: function (p) { return p.mode === 'braking'; } },
        { key: 'a1', label: '刹车加速度 a (m/s²)', min: -8, max: -1, step: 0.5, showIf: function (p) { return p.mode === 'braking'; } },
        { key: 'v0', label: '上抛初速 v₀ (m/s, 0=自由落体)', min: 0, max: 30, step: 2, showIf: function (p) { return p.mode === 'vertical'; } },
        { key: 'g', label: '重力加速度 g (m/s²)', min: 4, max: 14, step: 0.5, showIf: function (p) { return p.mode === 'vertical'; } },
        { key: 'v1', label: '后车初速 v₁ (m/s)', min: 0, max: 18, step: 0.5, showIf: function (p) { return p.mode === 'chase'; } },
        { key: 'a1', label: '后车加速度 a₁ (m/s²)', min: -3, max: 4, step: 0.2, showIf: function (p) { return p.mode === 'chase'; } },
        { key: 'v2', label: '前车初速 v₂ (m/s)', min: 0, max: 16, step: 0.5, showIf: function (p) { return p.mode === 'chase'; } },
        { key: 'a2', label: '前车加速度 a₂ (m/s²)', min: -2, max: 4, step: 0.2, showIf: function (p) { return p.mode === 'chase'; } },
        { key: 'd0', label: '初始间距 d₀ (m)', min: 0, max: 30, step: 1, showIf: function (p) { return p.mode === 'chase'; } }
      ],
      compute: function (p) {
        var t = Number(p.t || 0);
        var mode = p.mode || 'chase';

        if (mode === 'braking') {
          var v0 = Math.max(0.1, Number(p.v0 != null ? p.v0 : 20));
          var a = Number(p.a1 != null ? p.a1 : -4);
          if (a >= -0.05) a = -Math.max(1, Math.abs(a) || 4);
          var tStop = v0 / (-a);
          var xStop = 0.5 * v0 * tStop;
          var stopped = t >= tStop;
          var tEff = Math.min(t, tStop);
          var vNow = stopped ? 0 : (v0 + a * tEff);
          var xNow = v0 * tEff + 0.5 * a * tEff * tEff;
          var phase = stopped ? ('已刹停 (t ≥ ' + fmt(tStop, 2) + 's，不倒车)') : '匀减速刹车滑行中';
          return {
            mode: 'braking', v0: v0, a: a, tStop: tStop, xStop: xStop,
            stopped: stopped, tEff: tEff, vNow: vNow, xNow: xNow, phase: phase,
            metrics: [
              { label: '瞬时速度 v(t)', val: fmt(vNow, 2) + ' m/s' },
              { label: '已滑行位移 x(t)', val: fmt(xNow, 2) + ' m' },
              { label: '刹车停稳时间 t停', val: fmt(tStop, 2) + ' s' },
              { label: '最大刹车距离 x停', val: fmt(xStop, 2) + ' m' },
              { label: '状态判定', val: stopped ? '速度降为 0 即止' : '减速中' }
            ]
          };
        }

        if (mode === 'vertical') {
          var vUp = Math.max(0, Number(p.v0 != null ? p.v0 : 20));
          var g = Math.max(1, Number(p.g != null ? p.g : 10));
          var isFreefall = vUp < 0.05;
          var hDrop0 = 45;
          var tUp = isFreefall ? 0 : (vUp / g);
          var hMax = isFreefall ? hDrop0 : (vUp * vUp) / (2 * g);
          var tLand = isFreefall ? Math.sqrt(2 * hDrop0 / g) : (2 * tUp);
          var landed = t >= tLand;
          var tEff2 = Math.min(t, tLand);
          var hNow = isFreefall
            ? Math.max(0, hDrop0 - 0.5 * g * tEff2 * tEff2)
            : Math.max(0, vUp * tEff2 - 0.5 * g * tEff2 * tEff2);
          var vVert = landed ? 0 : (isFreefall ? (-g * tEff2) : (vUp - g * tEff2));
          var phase2 = landed
            ? '已落回地面'
            : (isFreefall ? '自由落体加速下落' : (tEff2 < tUp ? '竖直上升减速 (a=-g)' : (Math.abs(tEff2 - tUp) < 0.08 ? '最高点 (v=0, a=g)' : '对称下落加速')));
          return {
            mode: 'vertical', isFreefall: isFreefall, vUp: vUp, g: g,
            tUp: tUp, hMax: hMax, tLand: tLand, landed: landed,
            tEff: tEff2, hNow: hNow, vVert: vVert, phase: phase2,
            metrics: [
              { label: '当前高度 h', val: fmt(hNow, 2) + ' m' },
              { label: '瞬时速度 v (上正下负)', val: fmt(vVert, 2) + ' m/s' },
              { label: '最高点高度 H', val: fmt(hMax, 2) + ' m' },
              { label: isFreefall ? '落地总时间' : '上升/总时间', val: isFreefall ? (fmt(tLand, 2) + ' s') : (fmt(tUp, 2) + 's / ' + fmt(tLand, 2) + 's') },
              { label: '运动阶段', val: phase2 }
            ]
          };
        }

        /* 双车追及模式 (支持 a2) */
        var a1 = Number(p.a1 || 0);
        var a2 = Number(p.a2 || 0);
        var v1 = Number(p.v1 || 0);
        var v2 = Number(p.v2 || 0);
        var d0 = Number(p.d0 || 0);
        var x1 = v1 * t + 0.5 * a1 * t * t;
        var v1Now = v1 + a1 * t;
        var x2 = d0 + v2 * t + 0.5 * a2 * t * t;
        var v2Now = v2 + a2 * t;
        var gap = x2 - x1;
        var da = a1 - a2;
        var tCo = Math.abs(da) > 1e-9 ? (v2 - v1) / da : -1;
        var minGap = gap;
        if (tCo > 0) {
          minGap = d0 + (v2 * tCo + 0.5 * a2 * tCo * tCo) - (v1 * tCo + 0.5 * a1 * tCo * tCo);
        }
        var x1End = v1 * 8 + 0.5 * a1 * 64;
        var x2End = d0 + v2 * 8 + 0.5 * a2 * 64;
        var span = Math.max(8, Math.max(x1End, x2End, x1, x2) - Math.min(0, x1End, x2End, x1, x2));
        var scaleX = 270 / span;
        var maxV = Math.max(6, Math.abs(v1), Math.abs(v2), Math.abs(v1 + a1 * 8), Math.abs(v2 + a2 * 8), Math.abs(v1Now), Math.abs(v2Now)) * 1.15;
        /* 相遇时刻：x1(t) = x2(t) => 0.5*(a1-a2)*t^2 + (v1-v2)*t - d0 = 0 */
        var tMeet = -1, tMeet2 = -1;
        var A = 0.5 * da, B = v1 - v2, C = -d0;
        var roots = [];
        if (Math.abs(A) < 1e-9) {
          if (Math.abs(B) > 1e-9 && -C / B > 1e-6) roots.push(-C / B);
        } else {
          var disc = B * B - 4 * A * C;
          if (disc >= 0) {
            var r1 = (-B - Math.sqrt(disc)) / (2 * A);
            var r2 = (-B + Math.sqrt(disc)) / (2 * A);
            if (r1 > 1e-6) roots.push(r1);
            if (r2 > 1e-6 && Math.abs(r2 - r1) > 1e-5) roots.push(r2);
            roots.sort(function (m, n) { return m - n; });
          }
        }
        if (roots.length >= 1) tMeet = roots[0];
        if (roots.length >= 2) tMeet2 = roots[1];

        var phase3;
        if (Math.abs(gap) <= 0.15) phase3 = '两车恰好相遇/齐头并进';
        else if (gap < -0.15) phase3 = '后车 A 已超越前车 B';
        else if (tCo > 0 && t < tCo) phase3 = '未共速前（间距变化中）';
        else if (tCo > 0) phase3 = '已过共速点 t共=' + fmt(tCo, 2) + 's';
        else phase3 = '间距单调变化中';

        return {
          mode: 'chase', x1: x1, x2: x2, v1Now: v1Now, v2Now: v2Now,
          gap: gap, tCo: tCo, minGap: minGap, tMeet: tMeet, tMeet2: tMeet2,
          scaleX: scaleX, maxV: maxV, span: span, phase: phase3,
          metrics: [
            { label: '当前间距 Δx = x₂-x₁', val: fmt(gap, 1) + ' m' },
            { label: '后车 v₁ / 前车 v₂', val: fmt(v1Now, 1) + ' / ' + fmt(v2Now, 1) + ' m/s' },
            { label: '共速时刻 t共', val: tCo >= 0 ? (fmt(tCo, 2) + ' s') : '无同速点' },
            { label: '相遇时刻', val: tMeet >= 0 ? (fmt(tMeet, 2) + ' s' + (tMeet2 >= 0 ? (' & ' + fmt(tMeet2, 2) + 's') : '')) : '不相撞/未追上' }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        if (st.mode === 'braking') {
          var tMaxGraph = Math.max(6, Math.ceil(st.tStop + 1));
          var scaleTrack = 240 / Math.max(10, st.xStop * 1.15);
          var carX = clamp(42 + st.xNow * scaleTrack, 42, 295);
          var stopFlagX = clamp(42 + st.xStop * scaleTrack, 42, 295);
          var gx0 = 368, gy0 = 212, gw = 235, gh = 140;
          var xT = function (tt) { return gx0 + (clamp(tt, 0, tMaxGraph) / tMaxGraph) * gw; };
          var yV = function (vv) { return gy0 - (clamp(vv, 0, st.v0 * 1.1) / (st.v0 * 1.1)) * gh; };
          var tDraw = Math.min(Number(p.t || 0), st.tStop);
          var polyPts = xT(0) + ',' + gy0 + ' ' + xT(0) + ',' + yV(st.v0) + ' ' + xT(tDraw) + ',' + yV(st.vNow) + ' ' + xT(tDraw) + ',' + gy0;
          var vArrowLen = st.stopped ? 0 : clamp((st.vNow / st.v0) * 52, 8, 52);
          return '<svg viewBox="0 0 640 265" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="322" height="252" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            '<rect x="336" y="6" width="298" height="252" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
            '<text x="20" y="28" font-size="12" fill="#0f172a" font-weight="bold">单车匀减速刹车（v 降为 0 即停）</text>' +
            '<line x1="25" y1="158" x2="315" y2="158" stroke="#334155" stroke-width="2.5"/>' +
            '<line x1="' + fmt(stopFlagX, 1) + '" y1="98" x2="' + fmt(stopFlagX, 1) + '" y2="158" stroke="#dc2626" stroke-width="1.6" stroke-dasharray="3,2"/>' +
            '<text x="' + fmt(stopFlagX, 1) + '" y="92" text-anchor="middle" font-size="10.5" fill="#dc2626">停车点 ' + fmt(st.xStop, 1) + 'm</text>' +
            '<rect x="' + fmt(carX - 18, 1) + '" y="128" width="36" height="28" rx="4" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>' +
            '<text x="' + fmt(carX, 1) + '" y="146" text-anchor="middle" font-size="11" fill="#1e3a8a" font-weight="bold">车</text>' +
            (vArrowLen > 0 ? '<line x1="' + fmt(carX + 18, 1) + '" y1="140" x2="' + fmt(carX + 18 + vArrowLen, 1) + '" y2="140" stroke="#1d4ed8" stroke-width="2.4" marker-end="url(#pa-blue-' + uid + ')"/>' : '') +
            '<text x="20" y="196" font-size="12" fill="#1d4ed8">已行驶 x = ' + fmt(st.xNow, 2) + ' m · v = ' + fmt(st.vNow, 2) + ' m/s</text>' +
            '<text x="20" y="218" font-size="12" fill="#475569">t停 = v₀/|a| = ' + fmt(st.tStop, 2) + ' s</text>' +
            '<text x="20" y="240" font-size="12" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
            '<text x="352" y="28" font-size="12" fill="#0f172a" font-weight="bold">v-t 图像（阴影面积 = 刹车位移）</text>' +
            '<polygon points="' + polyPts + '" fill="#dbeafe" fill-opacity="0.72"/>' +
            '<line x1="' + gx0 + '" y1="' + gy0 + '" x2="' + (gx0 + gw + 12) + '" y2="' + gy0 + '" stroke="#334155" stroke-width="1.8" marker-end="url(#pa-slate-' + uid + ')"/>' +
            '<line x1="' + gx0 + '" y1="' + (gy0 + 8) + '" x2="' + gx0 + '" y2="' + (gy0 - gh - 12) + '" stroke="#334155" stroke-width="1.8" marker-end="url(#pa-slate-' + uid + ')"/>' +
            '<line x1="' + xT(0) + '" y1="' + yV(st.v0) + '" x2="' + xT(st.tStop) + '" y2="' + gy0 + '" stroke="#1d4ed8" stroke-width="2.5"/>' +
            '<line x1="' + xT(st.tStop) + '" y1="' + gy0 + '" x2="' + xT(tMaxGraph) + '" y2="' + gy0 + '" stroke="#15803d" stroke-width="3"/>' +
            '<circle cx="' + fmt(xT(tDraw), 1) + '" cy="' + fmt(yV(st.vNow), 1) + '" r="4.5" fill="#dc2626"/>' +
            '<text x="' + fmt(xT(st.tStop), 1) + '" y="' + (gy0 + 16) + '" text-anchor="middle" font-size="10.5" fill="#dc2626">t停=' + fmt(st.tStop, 1) + 's</text>' +
            '<text x="' + (gx0 + gw + 6) + '" y="' + (gy0 + 14) + '" font-size="11" fill="#334155">t</text>' +
            '<text x="' + (gx0 - 12) + '" y="66" font-size="11" fill="#334155">v</text>' +
            '</svg>';
        }

        if (st.mode === 'vertical') {
          var shaftX = 145, gndY = 220, topY = 58, shaftH = gndY - topY;
          var hScale = shaftH / Math.max(10, st.hMax * 1.05);
          var ballY = gndY - st.hNow * hScale;
          var peakY = gndY - st.hMax * hScale;
          var gx1 = 370, gw1 = 235;
          var tMaxV = Math.max(4, Math.ceil(st.tLand + 0.5));
          var xTv = function (tt) { return gx1 + (clamp(tt, 0, tMaxV) / tMaxV) * gw1; };
          /* v-t (上区 y=42..135) & h-t (下区 y=155..238) */
          var vMidY = 92, vSpan = Math.max(10, st.vUp, st.g * st.tLand) * 1.15;
          var yVv = function (vv) { return vMidY - (vv / vSpan) * 42; };
          var hBaseY = 232, hSpan = Math.max(10, st.hMax * 1.1);
          var yHv = function (hh) { return hBaseY - (hh / hSpan) * 72; };
          var htPts = [];
          for (var i = 0; i <= 40; i++) {
            var tt = st.tLand * (i / 40);
            var hh = st.isFreefall ? (st.hMax - 0.5 * st.g * tt * tt) : (st.vUp * tt - 0.5 * st.g * tt * tt);
            htPts.push(fmt(xTv(tt), 1) + ',' + fmt(yHv(Math.max(0, hh)), 1));
          }
          var vStart = st.isFreefall ? 0 : st.vUp;
          var vEnd = st.isFreefall ? (-st.g * st.tLand) : (st.vUp - st.g * st.tLand);
          var vArrowY = ballY - clamp(st.vVert * 1.6, -38, 38);
          return '<svg viewBox="0 0 640 265" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="322" height="252" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            '<rect x="336" y="6" width="298" height="252" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
            '<text x="20" y="28" font-size="12" fill="#0f172a" font-weight="bold">' + (st.isFreefall ? '自由落体运动' : '竖直上抛对称性演示') + ' (t=' + fmt(st.tEff, 2) + 's)</text>' +
            '<line x1="65" y1="' + gndY + '" x2="275" y2="' + gndY + '" stroke="#334155" stroke-width="2.5"/>' +
            '<line x1="' + shaftX + '" y1="' + (peakY - 6) + '" x2="' + shaftX + '" y2="' + gndY + '" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="3,3"/>' +
            '<line x1="' + (shaftX - 30) + '" y1="' + fmt(peakY, 1) + '" x2="' + (shaftX + 55) + '" y2="' + fmt(peakY, 1) + '" stroke="#b45309" stroke-width="1.4" stroke-dasharray="3,2"/>' +
            '<text x="' + (shaftX + 60) + '" y="' + fmt(peakY + 4, 1) + '" font-size="10.5" fill="#b45309">H=' + fmt(st.hMax, 1) + 'm</text>' +
            '<circle cx="' + shaftX + '" cy="' + fmt(ballY, 1) + '" r="9" fill="#1d4ed8"/>' +
            (Math.abs(st.vVert) > 0.3 ? '<line x1="' + shaftX + '" y1="' + fmt(ballY, 1) + '" x2="' + shaftX + '" y2="' + fmt(vArrowY, 1) + '" stroke="#dc2626" stroke-width="2.4" marker-end="url(#pa-red-' + uid + ')"/>' : '') +
            '<text x="20" y="244" font-size="11.5" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
            '<text x="352" y="28" font-size="12" fill="#0f172a" font-weight="bold">v-t 直线（上）与 h-t 对称抛物线（下）</text>' +
            '<line x1="' + gx1 + '" y1="' + vMidY + '" x2="' + (gx1 + gw1 + 10) + '" y2="' + vMidY + '" stroke="#94a3b8" stroke-width="1.4"/>' +
            '<line x1="' + gx1 + '" y1="' + (vMidY - 46) + '" x2="' + gx1 + '" y2="' + (vMidY + 46) + '" stroke="#334155" stroke-width="1.5"/>' +
            '<line x1="' + xTv(0) + '" y1="' + fmt(yVv(vStart), 1) + '" x2="' + xTv(st.tLand) + '" y2="' + fmt(yVv(vEnd), 1) + '" stroke="#1d4ed8" stroke-width="2.3"/>' +
            '<circle cx="' + fmt(xTv(st.tEff), 1) + '" cy="' + fmt(yVv(st.vVert), 1) + '" r="4" fill="#dc2626"/>' +
            '<line x1="' + gx1 + '" y1="' + hBaseY + '" x2="' + (gx1 + gw1 + 10) + '" y2="' + hBaseY + '" stroke="#334155" stroke-width="1.5"/>' +
            '<line x1="' + gx1 + '" y1="' + hBaseY + '" x2="' + gx1 + '" y2="' + (hBaseY - 82) + '" stroke="#334155" stroke-width="1.5"/>' +
            '<polyline points="' + htPts.join(' ') + '" fill="none" stroke="#15803d" stroke-width="2.3"/>' +
            '<circle cx="' + fmt(xTv(st.tEff), 1) + '" cy="' + fmt(yHv(st.hNow), 1) + '" r="4" fill="#dc2626"/>' +
            '<text x="' + (gx1 + gw1 + 4) + '" y="' + (vMidY + 12) + '" font-size="10.5" fill="#475569">t</text>' +
            '<text x="' + (gx1 - 12) + '" y="' + (vMidY - 38) + '" font-size="10.5" fill="#1d4ed8">v</text>' +
            '<text x="' + (gx1 + gw1 + 4) + '" y="' + (hBaseY + 12) + '" font-size="10.5" fill="#475569">t</text>' +
            '<text x="' + (gx1 - 12) + '" y="' + (hBaseY - 74) + '" font-size="10.5" fill="#15803d">h</text>' +
            '</svg>';
        }

        /* 追及相遇 (支持 a2) */
        var p1 = clamp(40 + st.x1 * st.scaleX, 30, 315);
        var p2 = clamp(40 + st.x2 * st.scaleX, 30, 315);
        var gx0 = 365, gy0 = 215, gw = 240, gh = 140;
        var yV = function (v) { return gy0 - clamp(v, 0, st.maxV) / st.maxV * gh; };
        var xT = function (tt) { return gx0 + (tt / 8) * gw; };
        var line1EndV = Number(p.v1) + Number(p.a1) * 8;
        var line2EndV = Number(p.v2) + Number(p.a2 || 0) * 8;
        var curVx = xT(Number(p.t || 0)), curVy1 = yV(st.v1Now), curVy2 = yV(st.v2Now);
        var meetMark = '';
        if (st.tMeet >= 0 && st.tMeet <= 8) {
          var mx = clamp(40 + (Number(p.v1) * st.tMeet + 0.5 * Number(p.a1) * st.tMeet * st.tMeet) * st.scaleX, 30, 315);
          meetMark = '<line x1="' + fmt(mx, 1) + '" y1="118" x2="' + fmt(mx, 1) + '" y2="162" stroke="#dc2626" stroke-width="1.6" stroke-dasharray="3,2"/>' +
            '<text x="' + fmt(mx, 1) + '" y="112" text-anchor="middle" font-size="10.5" fill="#dc2626">相遇</text>';
        }
        return '<svg viewBox="0 0 640 265" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="322" height="252" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<rect x="336" y="6" width="298" height="252" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
          '<text x="20" y="28" font-size="12" fill="#0f172a" font-weight="bold">一维轨道实时位置 (t = ' + fmt(p.t, 1) + ' s)</text>' +
          '<line x1="25" y1="155" x2="315" y2="155" stroke="#334155" stroke-width="2.5"/>' +
          meetMark +
          '<rect x="' + fmt(p1 - 16, 1) + '" y="125" width="32" height="28" rx="4" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>' +
          '<text x="' + fmt(p1, 1) + '" y="143" text-anchor="middle" font-size="11" fill="#1e3a8a" font-weight="bold">A</text>' +
          '<rect x="' + fmt(p2 - 16, 1) + '" y="125" width="32" height="28" rx="4" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>' +
          '<text x="' + fmt(p2, 1) + '" y="143" text-anchor="middle" font-size="11" fill="#7f1d1d" font-weight="bold">B</text>' +
          '<text x="20" y="200" font-size="12" fill="#1d4ed8">A 位移 x₁ = ' + fmt(st.x1, 1) + ' m</text>' +
          '<text x="20" y="220" font-size="12" fill="#dc2626">B 位置 x₂ = ' + fmt(st.x2, 1) + ' m</text>' +
          '<text x="20" y="240" font-size="12" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
          '<text x="352" y="28" font-size="12" fill="#0f172a" font-weight="bold">v-t 图像（面积差 = 位移差）</text>' +
          '<polygon points="' + xT(0) + ',' + yV(p.v1) + ' ' + xT(Number(p.t || 0)) + ',' + yV(st.v1Now) + ' ' + xT(Number(p.t || 0)) + ',' + yV(st.v2Now) + ' ' + xT(0) + ',' + yV(p.v2) + '" fill="#dbeafe" fill-opacity="0.45"/>' +
          '<line x1="' + gx0 + '" y1="' + gy0 + '" x2="' + (gx0 + gw + 14) + '" y2="' + gy0 + '" stroke="#334155" stroke-width="1.8" marker-end="url(#pa-slate-' + uid + ')"/>' +
          '<line x1="' + gx0 + '" y1="' + (gy0 + 10) + '" x2="' + gx0 + '" y2="' + (gy0 - gh - 12) + '" stroke="#334155" stroke-width="1.8" marker-end="url(#pa-slate-' + uid + ')"/>' +
          '<line x1="' + xT(0) + '" y1="' + yV(p.v1) + '" x2="' + xT(8) + '" y2="' + yV(line1EndV) + '" stroke="#1d4ed8" stroke-width="2.5"/>' +
          '<line x1="' + xT(0) + '" y1="' + yV(p.v2) + '" x2="' + xT(8) + '" y2="' + yV(line2EndV) + '" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="5,3"/>' +
          '<line x1="' + curVx + '" y1="' + gy0 + '" x2="' + curVx + '" y2="65" stroke="#b45309" stroke-width="1.4" stroke-dasharray="3,3"/>' +
          '<circle cx="' + curVx + '" cy="' + curVy1 + '" r="4.5" fill="#1d4ed8"/>' +
          '<circle cx="' + curVx + '" cy="' + curVy2 + '" r="4.5" fill="#dc2626"/>' +
          '<text x="' + (gx0 + gw + 6) + '" y="' + (gy0 + 14) + '" font-size="11" fill="#334155">t</text>' +
          '<text x="' + (gx0 - 12) + '" y="66" font-size="11" fill="#334155">v</text>' +
          '</svg>';
      }
    },

    /* 2. 共点力平衡：动态矢量圆三角形 + 斜面水平推力双向静摩擦临界区间 */
    'force-equilibrium': {
      label: '共点力平衡与动态矢量圆 / 斜面临界分析',
      defaults: { mode: 'incline', theta: 30, mu: 0.30, mass: 2.0, alpha: 45, push: 0, gLoad: 40 },
      variantMap: {
        'dynamic-triangle': { mode: 'triangle' },
        incline: { mode: 'incline' }
      },
      aliases: { F: 'push' },
      normalizeParams: function (params, raw) {
        if (raw && raw.gLoad != null && raw.mass == null) {
          params.mass = clamp(Number(raw.gLoad) / 10, 1, 10);
        }
      },
      presets: [
        { name: '动态三角形 F_min 垂直临界 (α=35°)', params: { mode: 'triangle', alpha: 35, gLoad: 40, theta: 35 }, showIf: function (p) { return p.mode === 'triangle'; } },
        { name: '大仰角旋转对比 (α=65°)', params: { mode: 'triangle', alpha: 65, gLoad: 40, theta: 35 }, showIf: function (p) { return p.mode === 'triangle'; } },
        { name: '无外力斜面平衡临界', params: { mode: 'incline', theta: 30, mu: 0.58, mass: 2.0, push: 0 }, showIf: function (p) { return p.mode === 'incline'; } },
        { name: '水平推力双向静摩擦可行域', params: { mode: 'incline', theta: 37, mu: 0.50, mass: 2.0, push: 25 }, showIf: function (p) { return p.mode === 'incline'; } }
      ],
      sliders: [
        { key: 'alpha', label: '动态力仰角 α (°)', min: 0, max: 85, step: 1, showIf: function (p) { return p.mode === 'triangle'; } },
        { key: 'gLoad', label: '重力大小 G (N)', min: 20, max: 80, step: 5, showIf: function (p) { return p.mode === 'triangle'; } },
        { key: 'theta', label: '固定方向倾角 θ (°)', min: 15, max: 55, step: 1 },
        { key: 'mu', label: '摩擦因数 μ', min: 0.0, max: 0.8, step: 0.02, showIf: function (p) { return p.mode === 'incline'; } },
        { key: 'mass', label: '物体质量 m (kg)', min: 1, max: 10, step: 0.5, showIf: function (p) { return p.mode === 'incline'; } },
        { key: 'push', label: '水平推力 F (N)', min: 0, max: 80, step: 1, showIf: function (p) { return p.mode === 'incline'; } }
      ],
      compute: function (p) {
        if (p.mode === 'triangle') {
          var G = Math.max(10, Number(p.gLoad != null ? p.gLoad : p.mass * 10));
          var th = clamp(Number(p.theta != null ? p.theta : 35), 15, 55);
          var al = clamp(Number(p.alpha != null ? p.alpha : 45), 0, 85);
          var thRad = th * Math.PI / 180;
          var alRad = al * Math.PI / 180;
          /* F1 沿定方向 (-sinθ, +cosθ)，F2 沿动方向 (+cosα, +sinα)，合力抵消 G(0, -G) */
          var denom = Math.max(0.18, Math.cos(alRad - thRad));
          var F2 = G * Math.sin(thRad) / denom;
          var F1 = G * Math.cos(alRad) / denom;
          var Fmin = G * Math.sin(thRad);
          var isMin = Math.abs(al - th) <= 2;
          return {
            mode: 'triangle', G: G, theta: th, alpha: al, F1: F1, F2: F2, Fmin: Fmin, isMin: isMin,
            phase: isMin ? 'F₂ ⊥ F₁ · 取到最小拉力 F_min' : (al < th ? 'α < θ · F₂ 随 α 增大而减小' : 'α > θ · F₂ 随 α 增大而增大'),
            metrics: [
              { label: '重力 G', val: fmt(G, 1) + ' N' },
              { label: '动态拉力 F(α)', val: fmt(F2, 2) + ' N' },
              { label: '固定方向弹力/绳力 F₁', val: fmt(F1, 2) + ' N' },
              { label: '最小拉力 F_min = G sinθ', val: fmt(Fmin, 2) + ' N (α=' + fmt(th, 0) + '°)' },
              { label: '动态规律', val: isMin ? 'F ⊥ F₁ 取极小值' : '先减小后增大' }
            ]
          };
        }

        /* 斜面 + 水平推力 F + 双向静摩擦临界区间 */
        var g = 10;
        var rad = p.theta * Math.PI / 180;
        var mg = p.mass * g;
        var F = Math.max(0, Number(p.push || 0));
        var N = mg * Math.cos(rad) + F * Math.sin(rad);
        var fMax = p.mu * N;
        var gx = mg * Math.sin(rad);
        var fxPush = F * Math.cos(rad);
        var fZeroPush = mg * Math.tan(rad);
        /* 下滑临界 F_min */
        var fMinNum = mg * (Math.sin(rad) - p.mu * Math.cos(rad));
        var fMinDen = Math.cos(rad) + p.mu * Math.sin(rad);
        var FminPush = fMinNum <= 0 ? 0 : (fMinNum / fMinDen);
        /* 上滑临界 F_max */
        var fMaxDen = Math.cos(rad) - p.mu * Math.sin(rad);
        var selfLock = fMaxDen <= 1e-6;
        var FmaxPush = selfLock ? Infinity : (mg * (Math.sin(rad) + p.mu * Math.cos(rad)) / fMaxDen);

        var driveUp = fxPush - gx; /* >0 有上滑趋势；<0 有下滑趋势 */
        var state = 'rest';
        var fSigned = 0; /* 正 = 沿斜面向上，负 = 沿斜面向下 */
        var a = 0;
        if (F < FminPush - 1e-6) {
          state = 'down';
          fSigned = fMax;
          a = (gx - fxPush - fMax) / p.mass;
        } else if (!selfLock && F > FmaxPush + 1e-6) {
          state = 'up';
          fSigned = -fMax;
          a = (fxPush - gx - fMax) / p.mass;
        } else {
          state = 'rest';
          fSigned = gx - fxPush;
          a = 0;
        }
        var phase = state === 'down'
          ? ('F < F_min · 加速下滑 a=' + fmt(a, 2) + 'm/s²')
          : (state === 'up' ? ('F > F_max · 加速上滑 a=' + fmt(a, 2) + 'm/s²') : '静止在可行域 [F_min, F_max] 内');
        return {
          mode: 'incline', mg: mg, F: F, N: N, gx: gx, fxPush: fxPush, fMax: fMax,
          fSigned: fSigned, fZeroPush: fZeroPush, FminPush: FminPush, FmaxPush: FmaxPush,
          selfLock: selfLock, state: state, a: a, sliding: state !== 'rest',
          fActual: Math.abs(fSigned), phase: phase,
          metrics: [
            { label: '静止可行域 [F_min, F_max]', val: '[' + fmt(FminPush, 1) + ', ' + (selfLock ? '∞(自锁)' : fmt(FmaxPush, 1)) + '] N' },
            { label: '当前静/滑动摩擦 f', val: fmt(Math.abs(fSigned), 1) + ' N (' + (Math.abs(fSigned) < 0.05 ? 'f=0' : (fSigned > 0 ? '沿斜面向上' : '沿斜面向下')) + ')' },
            { label: '支持力 N = mgcosθ+Fsinθ', val: fmt(N, 1) + ' N' },
            { label: '无摩擦临界 F₀=mgtanθ', val: fmt(fZeroPush, 1) + ' N' },
            { label: '平衡状态判定', val: phase }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        if (st.mode === 'triangle') {
          /* 左图：真实斜面/约束受力；右图：动态矢量三角形 + 矢量圆切线 F_min ⊥ F1 */
          var thRad = st.theta * Math.PI / 180;
          var alRad = st.alpha * Math.PI / 180;
          var ox = 155, oy = 128;
          var gPx = 68;
          var f1Px = clamp(st.F1 / st.G * gPx, 18, 95);
          var f2Px = clamp(st.F2 / st.G * gPx, 18, 95);
          var f1x = ox - f1Px * Math.sin(thRad), f1y = oy - f1Px * Math.cos(thRad);
          var f2x = ox + f2Px * Math.cos(alRad), f2y = oy - f2Px * Math.sin(alRad);
          /* 右图矢量闭合三角形：O(top) -> A(bottom) = G */
          var vxO = 425, vyO = 68, vG = 110;
          var vxA = vxO, vyA = vyO + vG;
          /* 从 A 出发沿 (cosα, -sinα) 找与过 O 沿 (sinθ, cosθ) 射线交点 P */
          var scaleV = vG / st.G;
          var vF2 = st.F2 * scaleV;
          var px = vxA + vF2 * Math.cos(alRad);
          var py = vyA - vF2 * Math.sin(alRad);
          /* 垂直最小拉力点 P_min (α = θ) */
          var vFmin = st.Fmin * scaleV;
          var pMinX = vxA + vFmin * Math.cos(thRad);
          var pMinY = vyA - vFmin * Math.sin(thRad);
          /* 过 O 延伸的 F1 固定方向虚线 */
          var rayEndX = vxO + 150 * Math.sin(thRad);
          var rayEndY = vyO + 150 * Math.cos(thRad);
          /* 以 A 为圆心画最小拉力切圆（F_min 为半径，与 F₁ 射线相切）及转角圆弧 */
          var arcR = vFmin;
          var rtSz = 8;
          var rt1x = pMinX - rtSz * Math.cos(thRad), rt1y = pMinY + rtSz * Math.sin(thRad);
          var rt2x = rt1x - rtSz * Math.sin(thRad), rt2y = rt1y - rtSz * Math.cos(thRad);
          var rt3x = pMinX - rtSz * Math.sin(thRad), rt3y = pMinY - rtSz * Math.cos(thRad);
          var rightAngleMark = '<polyline points="' + fmt(rt1x, 1) + ',' + fmt(rt1y, 1) + ' ' + fmt(rt2x, 1) + ',' + fmt(rt2y, 1) + ' ' + fmt(rt3x, 1) + ',' + fmt(rt3y, 1) + '" fill="none" stroke="#1d4ed8" stroke-width="1.4"/>';
          return '<svg viewBox="0 0 640 265" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="310" height="252" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            '<rect x="324" y="6" width="310" height="252" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
            '<text x="20" y="28" font-size="12" fill="#0f172a" font-weight="bold">三力动态平衡物理情景 (α=' + fmt(st.alpha, 0) + '°)</text>' +
            '<line x1="55" y1="205" x2="245" y2="95" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4,3"/>' +
            '<rect x="' + (ox - 16) + '" y="' + (oy - 16) + '" width="32" height="32" rx="5" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>' +
            '<line x1="' + ox + '" y1="' + oy + '" x2="' + ox + '" y2="' + (oy + gPx) + '" stroke="#dc2626" stroke-width="2.6" marker-end="url(#pa-red-' + uid + ')"/>' +
            '<text x="' + (ox + 8) + '" y="' + (oy + gPx - 4) + '" font-size="11.5" fill="#dc2626" font-weight="bold">G</text>' +
            '<line x1="' + ox + '" y1="' + oy + '" x2="' + fmt(f1x, 1) + '" y2="' + fmt(f1y, 1) + '" stroke="#15803d" stroke-width="2.4" marker-end="url(#pa-green-' + uid + ')"/>' +
            '<text x="' + fmt(f1x - 16, 1) + '" y="' + fmt(f1y - 4, 1) + '" font-size="11.5" fill="#15803d" font-weight="bold">F₁</text>' +
            '<line x1="' + ox + '" y1="' + oy + '" x2="' + fmt(f2x, 1) + '" y2="' + fmt(f2y, 1) + '" stroke="#b45309" stroke-width="2.6" marker-end="url(#pa-amber-' + uid + ')"/>' +
            '<text x="' + fmt(f2x + 6, 1) + '" y="' + fmt(f2y, 1) + '" font-size="11.5" fill="#b45309" font-weight="bold">F(α)</text>' +
            '<text x="20" y="242" font-size="11.5" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
            '<text x="338" y="28" font-size="12" fill="#0f172a" font-weight="bold">矢量闭合三角形与图解切圆 (F_min ⊥ F₁)</text>' +
            '<circle cx="' + vxA + '" cy="' + vyA + '" r="' + fmt(arcR, 1) + '" fill="none" stroke="#cbd5e1" stroke-width="1.3" stroke-dasharray="4,3"/>' +
            '<line x1="' + vxO + '" y1="' + vyO + '" x2="' + fmt(rayEndX, 1) + '" y2="' + fmt(rayEndY, 1) + '" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="4,3"/>' +
            '<line x1="' + vxA + '" y1="' + vyA + '" x2="' + fmt(pMinX, 1) + '" y2="' + fmt(pMinY, 1) + '" stroke="#1d4ed8" stroke-width="1.6" stroke-dasharray="3,2"/>' +
            rightAngleMark +
            '<circle cx="' + fmt(pMinX, 1) + '" cy="' + fmt(pMinY, 1) + '" r="3.5" fill="#1d4ed8"/>' +
            '<text x="' + fmt(pMinX + 6, 1) + '" y="' + fmt(pMinY - 4, 1) + '" font-size="10.5" fill="#1d4ed8">F_min⊥F₁ (切线)</text>' +
            '<line x1="' + vxO + '" y1="' + vyO + '" x2="' + vxA + '" y2="' + vyA + '" stroke="#dc2626" stroke-width="2.6" marker-end="url(#pa-red-' + uid + ')"/>' +
            '<line x1="' + vxA + '" y1="' + vyA + '" x2="' + fmt(px, 1) + '" y2="' + fmt(py, 1) + '" stroke="#b45309" stroke-width="2.6" marker-end="url(#pa-amber-' + uid + ')"/>' +
            '<line x1="' + fmt(px, 1) + '" y1="' + fmt(py, 1) + '" x2="' + vxO + '" y2="' + vyO + '" stroke="#15803d" stroke-width="2.4" marker-end="url(#pa-green-' + uid + ')"/>' +
            '<text x="' + (vxO - 20) + '" y="' + (vyO + 65) + '" font-size="11.5" fill="#dc2626" font-weight="bold">G</text>' +
            '<text x="' + fmt((vxA + px) / 2 + 6, 1) + '" y="' + fmt((vyA + py) / 2 + 12, 1) + '" font-size="11" fill="#b45309" font-weight="bold">F=' + fmt(st.F2, 1) + 'N</text>' +
            '<text x="338" y="242" font-size="11" fill="#1d4ed8">绕 A 旋转 α 角：垂直 F₁ 时切圆半径最小</text>' +
            '</svg>';
        }

        /* 斜面 + 水平推力 + 双向静摩擦可行域 */
        var rad = p.theta * Math.PI / 180;
        var lx = 55, by = 212;
        var rx = lx + 195 * Math.cos(rad);
        var ty = by - 195 * Math.sin(rad);
        var cx = (lx + rx) / 2, cy = (by + ty) / 2;
        var deg = -p.theta;
        var fArrow = Math.abs(st.fSigned) > 0.2 ? (st.fSigned > 0 ? 48 : -48) : 0;
        var pushLen = st.F > 0 ? clamp(st.F * 0.85, 16, 62) : 0;

        /* 右侧：双向静摩擦区间数轴 */
        var axisX0 = 365, axisX1 = 605, axisY = 128;
        var fCap = Math.max(80, st.selfLock ? (st.FminPush + 50) : (st.FmaxPush * 1.15), st.F * 1.1);
        var toAxisX = function (val) { return axisX0 + clamp(val / fCap, 0, 1) * (axisX1 - axisX0); };
        var xMin = toAxisX(st.FminPush);
        var xZero = toAxisX(st.fZeroPush);
        var xMax = st.selfLock ? axisX1 : toAxisX(st.FmaxPush);
        var xCur = toAxisX(st.F);

        return '<svg viewBox="0 0 640 265" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="322" height="252" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<rect x="336" y="6" width="298" height="252" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
          '<polygon points="' + lx + ',' + by + ' ' + fmt(rx, 1) + ',' + by + ' ' + fmt(rx, 1) + ',' + fmt(ty, 1) + '" fill="#e2e8f0" stroke="#334155" stroke-width="2"/>' +
          '<g transform="translate(' + fmt(cx, 1) + ',' + fmt(cy, 1) + ') rotate(' + deg + ')">' +
            '<rect x="-20" y="-30" width="40" height="28" rx="4" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>' +
            '<text x="0" y="-12" text-anchor="middle" font-size="11" fill="#1e3a8a" font-weight="bold">m</text>' +
            '<line x1="0" y1="-15" x2="0" y2="-70" stroke="#15803d" stroke-width="2.4" marker-end="url(#pa-green-' + uid + ')"/>' +
            '<text x="8" y="-62" font-size="11" fill="#15803d" font-weight="bold">N</text>' +
            (fArrow !== 0 ? '<line x1="0" y1="-15" x2="' + fArrow + '" y2="-15" stroke="#b45309" stroke-width="2.4" marker-end="url(#pa-amber-' + uid + ')"/>' +
              '<text x="' + (fArrow > 0 ? 34 : -42) + '" y="-23" font-size="11" fill="#b45309" font-weight="bold">f</text>' : '') +
          '</g>' +
          '<line x1="' + fmt(cx, 1) + '" y1="' + fmt(cy - 12, 1) + '" x2="' + fmt(cx, 1) + '" y2="' + fmt(cy + 55, 1) + '" stroke="#dc2626" stroke-width="2.4" marker-end="url(#pa-red-' + uid + ')"/>' +
          '<text x="' + fmt(cx + 8, 1) + '" y="' + fmt(cy + 52, 1) + '" font-size="11.5" fill="#dc2626" font-weight="bold">mg</text>' +
          (pushLen > 0 ? '<line x1="' + fmt(cx - 22 - pushLen, 1) + '" y1="' + fmt(cy - 14, 1) + '" x2="' + fmt(cx - 20, 1) + '" y2="' + fmt(cy - 14, 1) + '" stroke="#1d4ed8" stroke-width="2.6" marker-end="url(#pa-blue-' + uid + ')"/>' +
            '<text x="' + fmt(cx - 26 - pushLen / 2, 1) + '" y="' + fmt(cy - 22, 1) + '" text-anchor="middle" font-size="11" fill="#1d4ed8" font-weight="bold">F=' + fmt(st.F, 0) + 'N</text>' : '') +
          '<text x="20" y="28" font-size="12" fill="#0f172a" font-weight="bold">斜面正交分解 (θ=' + fmt(p.theta, 0) + '°, μ=' + fmt(p.mu, 2) + ')</text>' +
          '<text x="20" y="242" font-size="11.5" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
          '<text x="352" y="28" font-size="12" fill="#0f172a" font-weight="bold">双向静摩擦可行域 [F_min, F_max]</text>' +
          '<rect x="' + fmt(xMin, 1) + '" y="' + (axisY - 12) + '" width="' + fmt(Math.max(4, xMax - xMin), 1) + '" height="24" rx="4" fill="#dcfce7" stroke="#15803d" stroke-width="1.5"/>' +
          '<line x1="' + axisX0 + '" y1="' + axisY + '" x2="' + (axisX1 + 14) + '" y2="' + axisY + '" stroke="#334155" stroke-width="1.8" marker-end="url(#pa-slate-' + uid + ')"/>' +
          '<line x1="' + fmt(xZero, 1) + '" y1="' + (axisY - 18) + '" x2="' + fmt(xZero, 1) + '" y2="' + (axisY + 18) + '" stroke="#475569" stroke-width="1.4" stroke-dasharray="3,2"/>' +
          '<text x="' + fmt(xMin, 1) + '" y="' + (axisY + 30) + '" text-anchor="middle" font-size="10.5" fill="#15803d">F_min=' + fmt(st.FminPush, 1) + '</text>' +
          '<text x="' + fmt(xZero, 1) + '" y="' + (axisY - 24) + '" text-anchor="middle" font-size="10.5" fill="#475569">f=0 (' + fmt(st.fZeroPush, 1) + ')</text>' +
          '<text x="' + fmt(xMax, 1) + '" y="' + (axisY + 30) + '" text-anchor="middle" font-size="10.5" fill="#dc2626">' + (st.selfLock ? '∞(自锁)' : ('F_max=' + fmt(st.FmaxPush, 1))) + '</text>' +
          '<circle cx="' + fmt(xCur, 1) + '" cy="' + axisY + '" r="6" fill="#1d4ed8"/>' +
          '<text x="' + fmt(xCur, 1) + '" y="' + (axisY - 38) + '" text-anchor="middle" font-size="11" fill="#1d4ed8" font-weight="bold">当前 F=' + fmt(st.F, 0) + 'N</text>' +
          '<text x="354" y="196" font-size="11" fill="#15803d">• F_min ≤ F ≤ F_max：静平衡 (f 大小方向自动调)</text>' +
          '<text x="354" y="218" font-size="11" fill="#dc2626">• 推力小于 F_min 下滑，大于 F_max 上滑</text>' +
          '</svg>';
      }
    },

    /* 3. 滑块-木板模型 */
    'board-block': {
      label: '滑块—木板动力学演化模拟',
      animateKey: 't',
      tMax: 6,
      defaults: { mA: 2, mB: 4, v0: 8, mu1: 0.30, mu2: 0.10, L: 8, t: 0 },
      presets: [
        { name: '光滑地面共速型', params: { mA: 2, mB: 4, v0: 9, mu1: 0.30, mu2: 0.00, L: 10, t: 0 } },
        { name: '粗糙地面共速减速', params: { mA: 2, mB: 4, v0: 8, mu1: 0.30, mu2: 0.10, L: 8, t: 0 } },
        { name: '板太短提前滑离', params: { mA: 1, mB: 2, v0: 6, mu1: 0.20, mu2: 0.00, L: 4.5, t: 0 } },
        { name: '地面太糙木板不动', params: { mA: 1, mB: 5, v0: 8, mu1: 0.25, mu2: 0.20, L: 12, t: 0 } }
      ],
      sliders: [
        { key: 'mA', label: '滑块质量 m (kg)', min: 1, max: 6, step: 0.5 },
        { key: 'mB', label: '木板质量 M (kg)', min: 1, max: 8, step: 0.5 },
        { key: 'v0', label: '滑块初速 v₀ (m/s)', min: 2, max: 14, step: 0.5 },
        { key: 'mu1', label: '板面摩擦 μ₁', min: 0.1, max: 0.6, step: 0.05 },
        { key: 'mu2', label: '地面摩擦 μ₂', min: 0.0, max: 0.3, step: 0.02 },
        { key: 'L', label: '木板长度 L (m)', min: 2, max: 16, step: 0.5 }
      ],
      compute: function (p) {
        var g = 10, t = Number(p.t || 0);
        var f1 = p.mu1 * p.mA * g;
        var f2Max = p.mu2 * (p.mA + p.mB) * g;
        var aA = -p.mu1 * g;
        var boardMoves = f1 > f2Max;
        var aB = boardMoves ? (f1 - f2Max) / p.mB : 0;
        var relAcc = aA - aB;
        var tCo = relAcc < 0 ? p.v0 / (-relAcc) : Infinity;
        var tLeave = Infinity;
        var qa = 0.5 * relAcc, qb = p.v0, qc = -p.L;
        if (Math.abs(qa) < 1e-9) {
          if (p.v0 > 0) tLeave = p.L / p.v0;
        } else {
          var disc = qb * qb - 4 * qa * qc;
          if (disc >= 0) {
            var r1 = (-qb - Math.sqrt(disc)) / (2 * qa);
            var r2 = (-qb + Math.sqrt(disc)) / (2 * qa);
            var cs = [];
            if (r1 > 1e-6) cs.push(r1);
            if (r2 > 1e-6) cs.push(r2);
            if (cs.length) tLeave = Math.min.apply(null, cs);
          }
        }
        var vCo = boardMoves ? aB * tCo : 0;
        var xACo = p.v0 * tCo + 0.5 * aA * tCo * tCo;
        var xBCo = 0.5 * aB * tCo * tCo;
        var relAtCo = xACo - xBCo;
        var leaves = tLeave < tCo;
        var vA, vB, xA, xB, relX, phase, heat;
        if (leaves && t >= tLeave) {
          var vAex = p.v0 + aA * tLeave;
          var vBex = aB * tLeave;
          var xAex = p.v0 * tLeave + 0.5 * aA * tLeave * tLeave;
          var xBex = 0.5 * aB * tLeave * tLeave;
          var dt = t - tLeave;
          var aB2 = -p.mu2 * g;
          var tStopB = aB2 < 0 ? -vBex / aB2 : Infinity;
          var dtB = Math.min(dt, tStopB);
          vA = vAex;
          vB = dt < tStopB ? vBex + aB2 * dt : 0;
          xA = xAex + vAex * dt;
          xB = xBex + vBex * dtB + 0.5 * aB2 * dtB * dtB;
          relX = p.L;
          heat = f1 * p.L;
          phase = '已滑离木板（相对滑程 = L）';
        } else if (!leaves && t > tCo) {
          var dt2 = t - tCo;
          if (p.mu2 <= p.mu1 + 1e-9) {
            var aCo = -p.mu2 * g;
            var tStop = aCo < 0 ? -vCo / aCo : Infinity;
            var dtEff = Math.min(dt2, tStop);
            vA = dt2 < tStop ? vCo + aCo * dt2 : 0;
            vB = vA;
            var dx = vCo * dtEff + 0.5 * aCo * dtEff * dtEff;
            xA = xACo + dx; xB = xBCo + dx;
            relX = relAtCo;
            phase = vA > 0.01 ? '共速后一起减速' : '共速后已停止';
          } else {
            var aA3 = -p.mu1 * g;
            var aB3 = (f1 - f2Max) / p.mB;
            if (aB3 > 0) aB3 = -p.mu2 * g;
            var tStopB3 = aB3 < 0 ? -vCo / aB3 : Infinity;
            var dtB3 = Math.min(dt2, tStopB3);
            var vB3 = dt2 < tStopB3 ? vCo + aB3 * dt2 : 0;
            var xB3 = xBCo + vCo * dtB3 + 0.5 * aB3 * dtB3 * dtB3;
            var vA3 = vCo + aA3 * dt2;
            var xA3 = xACo + vCo * dt2 + 0.5 * aA3 * dt2 * dt2;
            if (vA3 < 0) { vA3 = 0; xA3 = xACo + vCo * (-vCo / aA3) + 0.5 * aA3 * Math.pow(-vCo / aA3, 2); }
            vA = vA3; vB = vB3; xA = xA3; xB = xB3;
            relX = Math.max(relAtCo, xA - xB);
            phase = '共速后再滑动（μ₂>μ₁）';
          }
          heat = f1 * relX;
        } else {
          var tt = Math.min(t, leaves ? tLeave : tCo);
          vA = p.v0 + aA * tt;
          vB = aB * tt;
          xA = p.v0 * tt + 0.5 * aA * tt * tt;
          xB = 0.5 * aB * tt * tt;
          relX = Math.max(0, xA - xB);
          heat = f1 * relX;
          phase = '相对滑动中（未共速）';
        }
        return {
          aA: aA, aB: aB, tCo: tCo, tLeave: tLeave, vCo: vCo, relAtCo: relAtCo,
          vA: vA, vB: vB, xA: xA, xB: xB, relX: relX, heat: heat,
          boardMoves: boardMoves, leaves: leaves, phase: phase,
          metrics: [
            { label: '滑块 a₁ / 木板 a₂', val: fmt(aA, 2) + ' / ' + fmt(aB, 2) + ' m/s²' },
            { label: '共速 t共 / v共', val: (isFinite(tCo) ? fmt(tCo, 2) + ' s' : '不可达') + ' / ' + fmt(vCo, 2) + ' m/s' },
            { label: '共速需相对滑程 / 板长', val: fmt(relAtCo, 2) + ' m / ' + fmt(p.L, 1) + ' m' },
            { label: '当前相对位移 Δx', val: fmt(relX, 2) + ' m' + (leaves ? '（已滑离）' : '') },
            { label: '摩擦生热 Q=f₁Δx', val: fmt(heat, 1) + ' J' },
            { label: '木板能否被带动', val: boardMoves ? '能 (f₁>f地max)' : '否 (静平衡)' }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        var scale = 11;
        var bx = 30 + clamp(st.xB * scale, 0, 120);
        var boardW = clamp(p.L * scale, 40, 200);
        var relPx = clamp(st.relX * scale, 0, boardW);
        var ax = bx + relPx;
        var gone = st.leaves && Number(p.t || 0) >= st.tLeave;
        var gx0 = 365, gy0 = 215, gw = 235, gh = 135;
        var maxV = Math.max(6, p.v0) * 1.1;
        var xT = function (tt) { return gx0 + (clamp(tt, 0, 6) / 6) * gw; };
        var yV = function (vv) { return gy0 - clamp(vv, 0, maxV) / maxV * gh; };
        var txCo = xT(st.tCo), vyCo = yV(st.vCo);
        var vAGraph = st.leaves ? (p.v0 + st.aA * st.tLeave) : st.vCo;
        return '<svg viewBox="0 0 640 265" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="322" height="252" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<rect x="336" y="6" width="298" height="252" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
          '<line x1="15" y1="192" x2="320" y2="192" stroke="#334155" stroke-width="3"/>' +
          '<rect x="' + bx + '" y="162" width="' + boardW + '" height="28" rx="4" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>' +
          '<text x="' + (bx + boardW / 2) + '" y="180" text-anchor="middle" font-size="11" fill="#1e293b" font-weight="bold">M · L=' + fmt(p.L, 1) + 'm (' + fmt(st.vB, 1) + ' m/s)</text>' +
          (gone ? '' :
            '<rect x="' + ax + '" y="132" width="30" height="28" rx="4" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>' +
            '<text x="' + (ax + 15) + '" y="150" text-anchor="middle" font-size="11" fill="#1e3a8a" font-weight="bold">m</text>') +
          (gone ? '<text x="' + (bx + boardW + 6) + '" y="150" font-size="11" fill="#dc2626" font-weight="bold">m 已滑离 →</text>' : '') +
          '<text x="20" y="28" font-size="12" fill="#0f172a" font-weight="bold">板块相对运动 (t=' + fmt(p.t, 1) + ' s)</text>' +
          '<text x="20" y="52" font-size="12" fill="#1d4ed8">v滑块=' + fmt(st.vA, 2) + ' · v木板=' + fmt(st.vB, 2) + ' m/s</text>' +
          '<text x="20" y="72" font-size="12" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
          '<text x="20" y="232" font-size="11.5" fill="#475569">相对滑程 Δx=' + fmt(st.relX, 2) + ' m · Q=' + fmt(st.heat, 1) + ' J</text>' +
          '<text x="352" y="28" font-size="12" fill="#0f172a" font-weight="bold">双物体 v-t 图（阴影面积=最小板长）</text>' +
          '<polygon points="' + xT(0) + ',' + yV(p.v0) + ' ' + txCo + ',' + vyCo + ' ' + xT(0) + ',' + gy0 + '" fill="#dbeafe" fill-opacity="0.65"/>' +
          '<line x1="' + gx0 + '" y1="' + gy0 + '" x2="' + (gx0 + gw + 10) + '" y2="' + gy0 + '" stroke="#334155" stroke-width="1.8"/>' +
          '<line x1="' + gx0 + '" y1="' + (gy0 + 8) + '" x2="' + gx0 + '" y2="' + (gy0 - gh - 8) + '" stroke="#334155" stroke-width="1.8"/>' +
          '<line x1="' + xT(0) + '" y1="' + yV(p.v0) + '" x2="' + txCo + '" y2="' + yV(vAGraph) + '" stroke="#1d4ed8" stroke-width="2.5"/>' +
          '<line x1="' + xT(0) + '" y1="' + gy0 + '" x2="' + txCo + '" y2="' + vyCo + '" stroke="#15803d" stroke-width="2.5"/>' +
          '<line x1="' + xT(Number(p.t || 0)) + '" y1="' + gy0 + '" x2="' + xT(Number(p.t || 0)) + '" y2="75" stroke="#b45309" stroke-width="1.4" stroke-dasharray="3,3"/>' +
          '<circle cx="' + txCo + '" cy="' + vyCo + '" r="4" fill="#dc2626"/>' +
          '<text x="' + (txCo + 5) + '" y="' + (vyCo - 6) + '" font-size="10.5" fill="#dc2626">共速</text>' +
          '</svg>';
      }
    },

    /* 4. 水平传送带共速与划痕（支持 vBlock/len 别名） */
    'conveyor-belt': {
      label: '水平传送带共速与划痕模拟',
      animateKey: 't',
      tMax: 6,
      defaults: { vBelt: 6, vObj: 0, mu: 0.25, length: 10, t: 0 },
      aliases: { vBlock: 'vObj', len: 'length', L: 'length' },
      presets: [
        { name: '静止轻放先加速后共速', params: { vBelt: 6, vObj: 0, mu: 0.25, length: 12, t: 0 } },
        { name: '传送带过短全程加速', params: { vBelt: 10, vObj: 0, mu: 0.2, length: 8, t: 0 } },
        { name: '高速滑入减速共速', params: { vBelt: 4, vObj: 10, mu: 0.3, length: 14, t: 0 } }
      ],
      sliders: [
        { key: 'vBelt', label: '传送带速度 v带 (m/s)', min: 2, max: 12, step: 0.5 },
        { key: 'vObj', label: '物体初速 v₀ (m/s)', min: 0, max: 12, step: 0.5 },
        { key: 'mu', label: '摩擦因数 μ', min: 0.1, max: 0.6, step: 0.05 },
        { key: 'length', label: '传送带长 L (m)', min: 4, max: 20, step: 1 }
      ],
      compute: function (p) {
        var g = 10, t = Number(p.t || 0);
        var aMag = p.mu * g;
        var dir = p.vBelt >= p.vObj ? 1 : -1;
        var tMatch = Math.abs(p.vBelt - p.vObj) / aMag;
        var xMatch = (p.vObj + p.vBelt) * 0.5 * tMatch;
        var reachesBelt = xMatch <= p.length;
        var tExit = Infinity;
        if (!reachesBelt) {
          var qa = 0.5 * dir * aMag, qb = p.vObj, qc = -p.length;
          var disc = qb * qb - 4 * qa * qc;
          if (disc >= 0 && Math.abs(qa) > 1e-9) {
            var r1 = (-qb - Math.sqrt(disc)) / (2 * qa);
            var r2 = (-qb + Math.sqrt(disc)) / (2 * qa);
            var cs = [];
            if (r1 > 1e-6) cs.push(r1);
            if (r2 > 1e-6) cs.push(r2);
            if (cs.length) tExit = Math.min.apply(null, cs);
          }
        }
        var exited = !reachesBelt && t >= tExit;
        var tEff = Math.min(t, tMatch, tExit);
        var xObj = p.vObj * tEff + 0.5 * dir * aMag * tEff * tEff;
        var vNow, scratch, beltDisp, phase;
        if (exited) {
          xObj = p.length;
          vNow = p.vObj + dir * aMag * tExit;
          scratch = Math.abs(p.vBelt * tExit - p.length);
          beltDisp = p.vBelt * t;
          phase = '已滑离右端（划痕冻结）';
        } else if (t >= tMatch) {
          xObj = xMatch + p.vBelt * (t - tMatch);
          if (xObj > p.length) xObj = p.length;
          vNow = p.vBelt;
          scratch = Math.abs(p.vBelt * tMatch - xMatch);
          beltDisp = p.vBelt * t;
          phase = '已共速（无相对滑动，划痕不再增长）';
        } else {
          vNow = p.vObj + dir * aMag * t;
          scratch = Math.abs(p.vBelt * t - xObj);
          beltDisp = p.vBelt * t;
          phase = dir > 0 ? '加速中（带比物快，划痕增长）' : '减速中（物比带快，划痕增长）';
        }
        var fK = p.mu * g; /* per unit mass */
        var heat = fK * scratch;
        var dEk = 0.5 * (vNow * vNow - p.vObj * p.vObj);
        var eMotor = dEk + heat;
        return {
          tMatch: tMatch, xMatch: xMatch, tExit: tExit, reachesBelt: reachesBelt,
          xObj: xObj, vNow: vNow, scratch: scratch, beltDisp: beltDisp, exited: exited,
          heat: heat, eMotor: eMotor, phase: phase,
          metrics: [
            { label: '共速所需时间 t共', val: fmt(tMatch, 2) + ' s' },
            { label: '共速所需位移 x共', val: fmt(xMatch, 2) + ' m' },
            { label: '能否共速', val: reachesBelt ? '带长足够，可共速' : '未共速已滑离右端' },
            { label: '相对划痕 Δx', val: fmt(scratch, 2) + ' m' },
            { label: '单位质量生热 q=μgΔx', val: fmt(heat, 1) + ' J/kg' },
            { label: '物体瞬时速度 v', val: fmt(vNow, 2) + ' m/s' }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        var beltX0 = 75, beltX1 = 515, beltW = beltX1 - beltX0;
        var pxPerM = beltW / p.length;
        var ox = beltX0 + clamp(st.xObj, 0, p.length) * pxPerM;
        var dashOff = -((st.beltDisp * pxPerM) % 24);
        var scratchLenPx = st.scratch * pxPerM;
        var anchorX = beltX0 + clamp(st.xMatch, 0, p.length) * pxPerM;
        var sx = anchorX + (st.beltDisp - p.vBelt * Math.min(st.tMatch, st.tExit)) * pxPerM;
        sx = clamp(sx, beltX0, beltX1);
        var sw = clamp(scratchLenPx, 0, beltX1 - sx);
        var objGone = st.exited;
        return '<svg viewBox="0 0 640 245" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="628" height="232" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<circle cx="75" cy="155" r="24" fill="#cbd5e1" stroke="#334155" stroke-width="2.5"/>' +
          '<circle cx="515" cy="155" r="24" fill="#cbd5e1" stroke="#334155" stroke-width="2.5"/>' +
          '<line x1="75" y1="131" x2="515" y2="131" stroke="#334155" stroke-width="3"/>' +
          '<line x1="75" y1="179" x2="515" y2="179" stroke="#334155" stroke-width="3"/>' +
          '<line x1="80" y1="131" x2="510" y2="131" stroke="#64748b" stroke-width="2" stroke-dasharray="10,14" stroke-dashoffset="' + fmt(dashOff, 1) + '"/>' +
          (sw > 1 ? '<line x1="' + fmt(sx, 1) + '" y1="131" x2="' + fmt(sx + sw, 1) + '" y2="131" stroke="#dc2626" stroke-width="5" stroke-opacity="0.75"/>' : '') +
          (sw > 1 ? '<text x="' + fmt(sx + sw / 2, 1) + '" y="124" text-anchor="middle" font-size="10.5" fill="#dc2626">划痕 ' + fmt(st.scratch, 2) + 'm</text>' : '') +
          (objGone ?
            '<text x="530" y="112" font-size="11" fill="#dc2626" font-weight="bold">已滑离 →</text>' :
            '<rect x="' + fmt(ox - 20, 1) + '" y="95" width="40" height="34" rx="5" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2.2"/>' +
            '<text x="' + fmt(ox, 1) + '" y="117" text-anchor="middle" font-size="12" fill="#1e3a8a" font-weight="bold">m</text>') +
          '<line x1="210" y1="160" x2="360" y2="160" stroke="#15803d" stroke-width="2.5" marker-end="url(#pa-green-' + uid + ')"/>' +
          '<text x="285" y="153" text-anchor="middle" font-size="12" fill="#15803d" font-weight="bold">v带 = ' + fmt(p.vBelt, 1) + ' m/s</text>' +
          '<text x="26" y="34" font-size="12.5" fill="#0f172a" font-weight="bold">x=' + fmt(st.xObj, 2) + ' m · v=' + fmt(st.vNow, 2) + ' m/s · 划痕 Δx=' + fmt(st.scratch, 2) + ' m</text>' +
          '<text x="26" y="56" font-size="12" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
          '<text x="26" y="216" font-size="11.5" fill="#475569">电机多消耗电能 E电 = ΔEk + Q = ' + fmt(st.eMotor, 1) + ' J/kg（生热 q=' + fmt(st.heat, 1) + ' J/kg）</text>' +
          '</svg>';
      }
    },

    /* 5. 平抛运动与斜面落点（支持 h 别名与自动缩放） */
    'projectile-incline': {
      label: '平抛运动轨迹与偏角关系模拟',
      animateKey: 't',
      tMax: 3,
      defaults: { v0: 12, height: 20, theta: 37, incline: 0, t: 0 },
      variantMap: {
        horizontal: { incline: 0 },
        incline: { incline: 1 }
      },
      aliases: { h: 'height', H: 'height' },
      presets: [
        { name: '标准平抛 tanα=2tanβ', params: { v0: 12, height: 20, theta: 37, incline: 0, t: 0 } },
        { name: '高速平抛大射程', params: { v0: 18, height: 20, theta: 30, incline: 0, t: 0 } },
        { name: '落在斜面上 (tanβ=tanθ)', params: { v0: 10, height: 20, theta: 37, incline: 1, t: 0 } }
      ],
      sliders: [
        { key: 'v0', label: '平抛初速 v₀ (m/s)', min: 4, max: 22, step: 1 },
        { key: 'height', label: '抛出高度 H (m)', min: 5, max: 45, step: 1, showIf: function (p) { return Math.round(p.incline) === 0; } },
        { key: 'theta', label: '斜面倾角 θ (°)', min: 15, max: 60, step: 1, showIf: function (p) { return Math.round(p.incline) === 1; } },
        { key: 'incline', label: '落点 (0水平地面 / 1斜面)', min: 0, max: 1, step: 1, rebuildOnChange: true }
      ],
      compute: function (p) {
        var g = 10;
        var onIncline = Math.round(p.incline) === 1;
        var thDeg = clamp(Number(p.theta || 37), 15, 60);
        var thRad = thDeg * Math.PI / 180;
        var tLand = onIncline ? (2 * p.v0 * Math.tan(thRad) / g) : Math.sqrt(2 * p.height / g);
        var t = Math.min(Number(p.t || 0), tLand);
        var x = p.v0 * t;
        var y = 0.5 * g * t * t;
        var vy = g * t;
        var v = Math.sqrt(p.v0 * p.v0 + vy * vy);
        var tanAlpha = vy / p.v0;
        var tanBeta = y / Math.max(0.01, x);
        var landed = Number(p.t || 0) >= tLand;
        return {
          tLand: tLand, tEff: t, x: x, y: y, vy: vy, v: v, thDeg: thDeg,
          tanAlpha: tanAlpha, tanBeta: tanBeta, onIncline: onIncline, landed: landed,
          phase: landed ? '已落地' : '飞行中',
          metrics: [
            { label: '水平/竖直位移 (x, y)', val: fmt(x, 1) + 'm, ' + fmt(y, 1) + 'm' },
            { label: '合速度大小 v', val: fmt(v, 2) + ' m/s' },
            { label: 'tan α / tan β', val: fmt(tanAlpha, 2) + ' / ' + fmt(tanBeta, 2) + (onIncline ? '' : ' (=2:1)') },
            { label: '落地总时间 t总', val: fmt(tLand, 2) + ' s' },
            { label: '落点约束', val: onIncline ? '落在斜面：tanβ=tanθ' : '水平地面：y=H' }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        var ox = 75, oy = 48;
        var maxX = Math.max(12, p.v0 * st.tLand);
        var maxY = Math.max(10, st.onIncline ? (0.5 * 10 * st.tLand * st.tLand) : p.height);
        var sx = Math.min(8.5, 500 / maxX);
        var sy = Math.min(3.8, 172 / maxY);
        var pts = [];
        for (var i = 0; i <= 24; i++) {
          var tt = st.tLand * (i / 24);
          var px = ox + p.v0 * tt * sx;
          var py = oy + 0.5 * 10 * tt * tt * sy;
          if (px <= 600 && py <= 232) pts.push(fmt(px, 1) + ',' + fmt(py, 1));
        }
        var curX = clamp(ox + st.x * sx, ox, 590);
        var curY = clamp(oy + st.y * sy, oy, 228);
        var midX = ox + st.x * sx / 2;
        var ground = '';
        if (st.onIncline) {
          var thRad = st.thDeg * Math.PI / 180;
          var ex = ox + 520, ey = oy + 520 * Math.tan(thRad) * (sy / sx);
          if (ey > 232) { ey = 232; ex = ox + (232 - oy) / Math.tan(thRad) * (sx / sy); }
          ground = '<line x1="' + ox + '" y1="' + oy + '" x2="' + fmt(ex, 1) + '" y2="' + fmt(ey, 1) + '" stroke="#334155" stroke-width="2.5"/>' +
            '<text x="' + fmt((ox + ex) / 2 + 10, 1) + '" y="' + fmt((oy + ey) / 2, 1) + '" font-size="11" fill="#475569">斜面 θ=' + fmt(st.thDeg, 0) + '°</text>';
        } else {
          ground = '<line x1="40" y1="' + fmt(oy + p.height * sy, 1) + '" x2="600" y2="' + fmt(oy + p.height * sy, 1) + '" stroke="#334155" stroke-width="2.5"/>';
        }
        return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="628" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<line x1="' + ox + '" y1="' + oy + '" x2="' + ox + '" y2="228" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="3,3"/>' +
          ground +
          '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#1d4ed8" stroke-width="2.5" stroke-dasharray="5,4"/>' +
          '<line x1="' + fmt(curX, 1) + '" y1="' + fmt(curY, 1) + '" x2="' + fmt(midX, 1) + '" y2="' + oy + '" stroke="#b45309" stroke-width="1.6" stroke-dasharray="4,3"/>' +
          '<circle cx="' + fmt(midX, 1) + '" cy="' + oy + '" r="3.5" fill="#b45309"/>' +
          '<text x="' + fmt(midX, 1) + '" y="' + (oy - 6) + '" text-anchor="middle" font-size="10.5" fill="#b45309">x/2</text>' +
          '<line x1="' + ox + '" y1="' + oy + '" x2="' + fmt(curX, 1) + '" y2="' + fmt(curY, 1) + '" stroke="#15803d" stroke-width="1.8"/>' +
          '<circle cx="' + fmt(curX, 1) + '" cy="' + fmt(curY, 1) + '" r="6" fill="#dc2626"/>' +
          '<line x1="' + fmt(curX, 1) + '" y1="' + fmt(curY, 1) + '" x2="' + fmt(curX + 45, 1) + '" y2="' + fmt(curY, 1) + '" stroke="#1d4ed8" stroke-width="2" marker-end="url(#pa-blue-' + uid + ')"/>' +
          '<line x1="' + fmt(curX, 1) + '" y1="' + fmt(curY, 1) + '" x2="' + fmt(curX, 1) + '" y2="' + fmt(curY + clamp(st.vy * 2.5, 15, 50), 1) + '" stroke="#dc2626" stroke-width="2" marker-end="url(#pa-red-' + uid + ')"/>' +
          '<text x="360" y="34" font-size="12" fill="#0f172a" font-weight="bold">速度反向延长线过水平位移中点 (x/2, 0)</text>' +
          '<text x="360" y="54" font-size="11.5" fill="#b45309">' + esc(st.phase) + ' · t=' + fmt(st.tEff, 2) + ' s</text>' +
          '</svg>';
      }
    },

    /* 6. 竖直圆周中的绳与杆（接线 variant: rod/rope 及 r 别名） */
    'vertical-circle-orbit': {
      label: '竖直圆周临界与绳/杆对比模拟',
      animateKey: 't',
      tMax: 6,
      defaults: { radius: 2.0, vBottom: 10.5, mode: 0, t: 0 },
      variantMap: {
        rod: { mode: 1 },
        rope: { mode: 0 }
      },
      aliases: { r: 'radius' },
      presets: [
        { name: '轻绳恰好过顶 (v底=√5gR)', params: { radius: 2.0, vBottom: 10.0, mode: 0, t: 0 } },
        { name: '轻绳未达顶提前脱轨', params: { radius: 2.0, vBottom: 8.5, mode: 0, t: 0 } },
        { name: '轻杆临界全周 (v底=√4gR)', params: { radius: 1.0, vBottom: 6.5, mode: 1, t: 0 } },
        { name: '速度不足往复摆动', params: { radius: 2.0, vBottom: 5.0, mode: 1, t: 0 } }
      ],
      sliders: [
        { key: 'radius', label: '轨道半径 R (m)', min: 0.8, max: 4.0, step: 0.2 },
        { key: 'vBottom', label: '最低点速度 v底 (m/s)', min: 3.0, max: 16.0, step: 0.2 },
        { key: 'mode', label: '约束类型', options: [{ val: 0, text: '轻绳 (只能拉)' }, { val: 1, text: '轻杆 (可拉可支)' }], rebuildOnChange: true }
      ],
      compute: function (p) {
        var g = 10, R = Number(p.radius || 2.0), vB = Number(p.vBottom || 10.0), rope = Math.round(p.mode) === 0;
        var vCritRope = Math.sqrt(5 * g * R);
        var vCritRod = Math.sqrt(4 * g * R);
        var vTopSq = vB * vB - 4 * g * R;
        var canReachTop = vB >= vCritRod - 1e-4;
        var traj = [];
        var phi = 0, dir = 1, state = 'circle';
        var px = 0, py = 0, vx = 0, vy = 0;
        var dt = 1 / 90, t = 0, tMax = 6;
        var departed = false, oscillates = false;
        while (t <= tMax + 1e-6) {
          if (state === 'circle') {
            var h = R * (1 - Math.cos(phi));
            var v2 = vB * vB - 2 * g * h;
            if (v2 <= 1e-6) {
              if (canReachTop) {
                v2 = 0.01;
              } else {
                dir = -dir; oscillates = true;
                v2 = 1e-6;
              }
            }
            var v = Math.sqrt(v2);
            var T = v2 / R + g * Math.cos(phi); /* 向心为正：T>0 拉力；T<0 杆支持力 */
            if (rope && T <= 0 && Math.cos(phi) < 0) {
              state = 'projectile'; departed = true;
              px = R * Math.sin(phi); py = R * (1 - Math.cos(phi));
              vx = v * Math.cos(phi) * dir; vy = v * Math.sin(phi) * dir;
            } else {
              px = R * Math.sin(phi); py = R * (1 - Math.cos(phi));
              traj.push({ t: t, x: px, y: py, phi: phi, v: v, T: T, state: 'circle' });
              phi += dir * (v / R) * dt;
              t += dt;
              continue;
            }
          }
          if (state === 'projectile') {
            traj.push({ t: t, x: px, y: py, phi: 0, v: Math.sqrt(vx * vx + vy * vy), T: 0, state: 'projectile' });
            px += vx * dt; py += vy * dt; vy += g * dt; t += dt;
            if (py > 2.6 * R) break;
          }
        }
        var cur = traj[traj.length - 1];
        for (var i = 0; i < traj.length; i++) {
          if (traj[i].t >= Number(p.t || 0)) { cur = traj[i]; break; }
        }
        var forceNote = cur.state === 'projectile'
          ? '0（已脱轨）'
          : (cur.T >= 0 ? ('拉力 ' + fmt(cur.T, 1) + ' N/kg') : ('支持力 ' + fmt(-cur.T, 1) + ' N/kg (力翻转)'));
        var phase = cur.state === 'projectile' ? '轻绳 T=0 提前脱轨 → 抛体' :
          (oscillates ? '速度不足 √(4gR)，往复摆动' : (!rope && cur.T < 0 ? '轻杆顶部向上支撑（力翻转）' : '沿圆周变速运动'));
        return {
          traj: traj, cur: cur, R: R, rope: rope, departed: departed, oscillates: oscillates,
          vCritRope: vCritRope, vCritRod: vCritRod, vTopSq: vTopSq, phase: phase,
          metrics: [
            { label: '轻绳过顶临界 √(5gR)', val: fmt(vCritRope, 2) + ' m/s' },
            { label: '轻杆过顶临界 √(4gR)', val: fmt(vCritRod, 2) + ' m/s' },
            { label: '当前速率 v', val: fmt(cur.v, 2) + ' m/s' },
            { label: '当前高度 h', val: fmt(cur.y, 2) + ' m' },
            { label: '绳/杆径向力 T', val: forceNote },
            { label: '运动状态', val: phase }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        var cx = 185, cy = 148, Rpx = 78;
        var scale = Rpx / st.R;
        var toX = function (x) { return cx + x * scale; };
        var toY = function (y) { return cy + Rpx - y * scale; };
        var pathPts = [];
        for (var i = 0; i < st.traj.length; i += 2) {
          var q = st.traj[i];
          if (q.t > Number(p.t || 0)) break;
          pathPts.push(fmt(toX(q.x), 1) + ',' + fmt(toY(q.y), 1));
        }
        var bx = toX(st.cur.x), by = toY(st.cur.y);
        var circleDash = st.rope ? '#94a3b8' : '#15803d';
        var radForceArrow = '';
        if (st.cur.state === 'circle' && Math.abs(st.cur.T) > 0.2) {
          var rx = cx - bx, ry = cy - by;
          var rlen = Math.sqrt(rx * rx + ry * ry) || 1;
          var ux = rx / rlen, uy = ry / rlen;
          var sign = st.cur.T >= 0 ? 1 : -1;
          var alen = clamp(Math.abs(st.cur.T) * 2.2, 16, 46);
          radForceArrow = '<line x1="' + fmt(bx, 1) + '" y1="' + fmt(by, 1) + '" x2="' + fmt(bx + sign * ux * alen, 1) + '" y2="' + fmt(by + sign * uy * alen, 1) + '" stroke="' + (sign > 0 ? '#15803d' : '#b45309') + '" stroke-width="2.5" marker-end="url(#pa-' + (sign > 0 ? 'green' : 'amber') + '-' + uid + ')"/>';
        }
        return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="350" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<rect x="364" y="6" width="270" height="238" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="' + Rpx + '" fill="none" stroke="' + circleDash + '" stroke-width="2" stroke-dasharray="5,4"/>' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="#334155"/>' +
          '<text x="' + cx + '" y="' + (cy - Rpx - 8) + '" text-anchor="middle" font-size="11" fill="#475569">最高点</text>' +
          (pathPts.length > 1 ? '<polyline points="' + pathPts.join(' ') + '" fill="none" stroke="#dc2626" stroke-width="2" stroke-opacity="0.55"/>' : '') +
          '<line x1="' + cx + '" y1="' + cy + '" x2="' + fmt(bx, 1) + '" y2="' + fmt(by, 1) + '" stroke="#334155" stroke-width="' + (st.rope ? 1.6 : 3.2) + '"' + (st.rope ? ' stroke-dasharray="3,2"' : '') + '/>' +
          radForceArrow +
          '<circle cx="' + fmt(bx, 1) + '" cy="' + fmt(by, 1) + '" r="9" fill="' + (st.cur.state === 'projectile' ? '#dc2626' : '#1d4ed8') + '"/>' +
          '<text x="382" y="40" font-size="13" fill="#0f172a" font-weight="bold">' + (st.rope ? '轻绳' : '轻杆') + '竖直圆周（能量守恒变速）</text>' +
          '<text x="382" y="72" font-size="12" fill="#1d4ed8">• 轻绳：T≥0，v顶≥√(gR) 才能过顶</text>' +
          '<text x="382" y="100" font-size="12" fill="#15803d">• 轻杆：v顶≥0 即可过顶 (v底≥√4gR)</text>' +
          '<text x="382" y="128" font-size="12" fill="#b45309">• 轻杆 v顶&lt;√(gR) 时力翻转为支持力</text>' +
          '<text x="382" y="156" font-size="12" fill="#dc2626">• 轻绳 v底&lt;√(5gR)：中途 T=0 脱轨</text>' +
          '<text x="382" y="192" font-size="12" fill="#0f172a" font-weight="bold">' + esc(st.phase) + '</text>' +
          '</svg>';
      }
    },

    /* 7. 一维弹性与非弹性碰撞（u1/v1, u2/v2, e 全兼容） */
    'momentum-collision': {
      label: '一维碰撞全过程动态模拟',
      animateKey: 't',
      tMax: 8,
      aliases: { v1: 'u1', v2: 'u2', restitution: 'e' },
      variantMap: {
        elastic: { e: 1.0 },
        inelastic: { e: 0.0 }
      },
      defaults: { m1: 2, m2: 4, u1: 6, u2: 0, e: 1.0, wall: 0, t: 0 },
      presets: [
        { name: '完全弹性碰撞 (e=1)', params: { m1: 2, m2: 4, u1: 6, u2: 0, e: 1.0, wall: 0, t: 0 } },
        { name: '完全非弹性粘连 (e=0)', params: { m1: 2, m2: 4, u1: 6, u2: 0, e: 0.0, wall: 0, t: 0 } },
        { name: '等质量弹性交换速度', params: { m1: 3, m2: 3, u1: 6, u2: 0, e: 1.0, wall: 0, t: 0 } },
        { name: '轻撞重反弹', params: { m1: 1, m2: 4, u1: 8, u2: 0, e: 1.0, wall: 0, t: 0 } },
        { name: '挡板反弹二次碰撞', params: { m1: 1, m2: 2, u1: 9, u2: 0, e: 1.0, wall: 1, t: 0 } }
      ],
      sliders: [
        { key: 'm1', label: '球 A 质量 m₁ (kg)', min: 1, max: 10, step: 0.5 },
        { key: 'm2', label: '球 B 质量 m₂ (kg)', min: 1, max: 10, step: 0.5 },
        { key: 'u1', label: 'A 初速 u₁ (m/s)', min: -12, max: 12, step: 0.5 },
        { key: 'u2', label: 'B 初速 u₂ (m/s)', min: -12, max: 12, step: 0.5 },
        { key: 'e', label: '恢复系数 e (0粘连~1弹性)', min: 0, max: 1, step: 0.1 },
        { key: 'wall', label: '右侧弹性挡板 (0无 / 1有)', min: 0, max: 1, step: 1 }
      ],
      _buildTimeline: function (p) {
        var r1 = 0.5, r2 = 0.5, contact = r1 + r2;
        var wallX = 14;
        var x1 = 0, x2 = 5, v1 = p.u1, v2 = p.u2;
        var events = [], segments = [];
        var t = 0, guard = 0;
        var compDur = 0.3;
        function pushSeg(t0, t1, xa, xb, va, vb, kind, ev) {
          segments.push({ t0: t0, t1: t1, x1_0: xa, x2_0: xb, v1: va, v2: vb, kind: kind, ev: ev || null });
        }
        while (t < 8 && guard < 24) {
          guard++;
          var tBB = Infinity, tWall = Infinity;
          var gap = x2 - x1 - contact;
          var closing = v1 - v2;
          if (gap > -1e-9 && closing > 1e-9) tBB = Math.max(0, gap / closing);
          if (Math.round(p.wall) === 1 && v2 > 1e-9) tWall = Math.max(0, (wallX - r2 - x2) / v2);
          var tNext = Math.min(tBB, tWall, 8 - t);
          if (!isFinite(tNext)) tNext = 8 - t;
          if (tNext > 1e-9) {
            pushSeg(t, t + tNext, x1, x2, v1, v2, 'free');
            x1 += v1 * tNext; x2 += v2 * tNext; t += tNext;
          }
          if (t >= 8 - 1e-9) break;
          if (tWall <= tBB + 1e-9 && isFinite(tWall)) {
            events.push({ t: t, type: 'wall' });
            v2 = -v2 * p.e;
            pushSeg(t, t + 1e-6, x1, x2, v1, v2, 'free');
          } else if (isFinite(tBB)) {
            var pre1 = v1, pre2 = v2;
            var vc = (p.m1 * pre1 + p.m2 * pre2) / (p.m1 + p.m2);
            var post1 = ((p.m1 - p.e * p.m2) * pre1 + (1 + p.e) * p.m2 * pre2) / (p.m1 + p.m2);
            var post2 = ((p.m2 - p.e * p.m1) * pre2 + (1 + p.e) * p.m1 * pre1) / (p.m1 + p.m2);
            var EkPre = 0.5 * p.m1 * pre1 * pre1 + 0.5 * p.m2 * pre2 * pre2;
            var EkC = 0.5 * (p.m1 + p.m2) * vc * vc;
            var ev = { t: t, type: 'collision', pre1: pre1, pre2: pre2, post1: post1, post2: post2, vc: vc, x1: x1, x2: x2, EkPre: EkPre, EkC: EkC };
            events.push(ev);
            var cDur = Math.min(compDur, Math.max(0.05, (8 - t) * 0.5));
            pushSeg(t, t + cDur, x1, x2, pre1, pre2, 'compression', ev);
            x1 += vc * cDur; x2 += vc * cDur; t += cDur;
            v1 = post1; v2 = post2;
          } else break;
        }
        if (t < 8) pushSeg(t, 8, x1, x2, v1, v2, 'free');
        return { events: events, segments: segments, wallX: wallX, r1: r1, r2: r2 };
      },
      compute: function (p) {
        var tl = this._buildTimeline(p);
        var t = Number(p.t || 0);
        var seg = tl.segments[tl.segments.length - 1];
        for (var i = 0; i < tl.segments.length; i++) {
          if (t >= tl.segments[i].t0 && t <= tl.segments[i].t1) { seg = tl.segments[i]; break; }
        }
        var dt = t - seg.t0;
        var x1, x2, v1, v2, squash = 0, Ep = 0, phase;
        if (seg.kind === 'compression') {
          var ev = seg.ev;
          var dur = seg.t1 - seg.t0;
          var k = dur > 0 ? dt / dur : 1;
          x1 = ev.x1 + ev.vc * dt; x2 = ev.x2 + ev.vc * dt;
          if (k < 0.5) {
            var kk = k / 0.5;
            v1 = lerp(ev.pre1, ev.vc, kk); v2 = lerp(ev.pre2, ev.vc, kk);
            squash = kk;
          } else {
            var kk2 = (k - 0.5) / 0.5;
            v1 = lerp(ev.vc, ev.post1, kk2); v2 = lerp(ev.vc, ev.post2, kk2);
            squash = 1 - kk2;
          }
          var EkNow = 0.5 * p.m1 * v1 * v1 + 0.5 * p.m2 * v2 * v2;
          Ep = Math.max(0, ev.EkPre - EkNow);
          phase = k < 0.5 ? '碰撞·挤压形变（动能→弹性势能）' : '碰撞·恢复形变（势能→动能）';
        } else {
          x1 = seg.x1_0 + seg.v1 * dt; x2 = seg.x2_0 + seg.v2 * dt;
          v1 = seg.v1; v2 = seg.v2;
          var nColl = 0, nWall = 0;
          for (var j = 0; j < tl.events.length; j++) {
            if (tl.events[j].t <= t + 1e-9) {
              if (tl.events[j].type === 'collision') nColl++; else nWall++;
            }
          }
          phase = nColl === 0 ? '接近中（未碰撞）' :
            (nWall > 0 && nColl >= 1 ? '挡板反弹后·第 ' + nColl + ' 次碰撞阶段' : '第 ' + nColl + ' 次碰撞后·分离');
        }
        var Ek = 0.5 * p.m1 * v1 * v1 + 0.5 * p.m2 * v2 * v2;
        var Ek0 = 0.5 * p.m1 * p.u1 * p.u1 + 0.5 * p.m2 * p.u2 * p.u2;
        var pTot = p.m1 * v1 + p.m2 * v2;
        var lostEk = Math.max(0, Ek0 - Ek - Ep);
        return {
          x1: x1, x2: x2, v1: v1, v2: v2, squash: squash, Ep: Ep, lostEk: lostEk, phase: phase,
          wallX: tl.wallX, r1: tl.r1, r2: tl.r2, events: tl.events,
          metrics: [
            { label: 'A 速度 v₁', val: fmt(v1, 2) + ' m/s' },
            { label: 'B 速度 v₂', val: fmt(v2, 2) + ' m/s' },
            { label: '系统总动量 p', val: fmt(pTot, 2) + ' kg·m/s' },
            { label: '总动能 Ek', val: fmt(Ek, 2) + ' J' },
            { label: '弹性势能 Ep / 损失 ΔEk', val: fmt(Ep, 1) + ' / ' + fmt(lostEk, 1) + ' J' },
            { label: '阶段', val: phase }
          ],
          energy: { Ek: Ek, Ep: Ep, Ek0: Ek0 }
        };
      },
      renderSvg: function (p, st, uid) {
        var scale = 26, ox = 60, trackY = 120;
        var toX = function (x) { return ox + x * scale; };
        var r1px = st.r1 * scale, r2px = st.r2 * scale;
        var c1 = toX(st.x1), c2 = toX(st.x2);
        var sq = st.squash * 0.22;
        var press = st.squash * 10;
        c1 += press; c2 -= press;
        var w1 = r1px * 2 * (1 - sq), h1 = r1px * 2 * (1 + sq * 0.5);
        var w2 = r2px * 2 * (1 - sq), h2 = r2px * 2 * (1 + sq * 0.5);
        var wall = '';
        if (Math.round(p.wall) === 1) {
          var wx = toX(st.wallX);
          wall = '<line x1="' + wx + '" y1="60" x2="' + wx + '" y2="170" stroke="#334155" stroke-width="6"/>' +
            '<text x="' + (wx + 8) + '" y="70" font-size="11" fill="#475569">弹性挡板</text>';
        }
        function vArrow(cx, cy, v, color, marker, above) {
          if (Math.abs(v) < 0.05) return '';
          var len = clamp(Math.abs(v) * 6, 12, 70);
          var x2 = cx + (v > 0 ? len : -len);
          var y = above ? cy - 30 : cy + 30;
          return '<line x1="' + cx + '" y1="' + y + '" x2="' + x2 + '" y2="' + y + '" stroke="' + color + '" stroke-width="2.4" marker-end="url(#' + marker + '-' + uid + ')"/>' +
            '<text x="' + ((cx + x2) / 2) + '" y="' + (y - 6) + '" text-anchor="middle" font-size="10.5" fill="' + color + '">' + fmt(v, 1) + '</text>';
        }
        var energyHtml = energyBarsSvg(60, 195, 300, [
          { label: '动能', val: st.energy.Ek, color: '#1d4ed8' },
          { label: '弹性势能', val: st.energy.Ep, color: '#b45309' },
          { label: '损失内能', val: st.lostEk, color: '#dc2626' }
        ], Math.max(1, st.energy.Ek0), uid);
        return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="628" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<text x="24" y="30" font-size="12.5" fill="#0f172a" font-weight="bold">' + esc(st.phase) + '</text>' +
          '<line x1="30" y1="' + (trackY + r1px) + '" x2="610" y2="' + (trackY + r1px) + '" stroke="#334155" stroke-width="2.5"/>' +
          wall +
          '<rect x="' + fmt(c1 - w1 / 2, 1) + '" y="' + fmt(trackY - h1 / 2, 1) + '" width="' + fmt(w1, 1) + '" height="' + fmt(h1, 1) + '" rx="5" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>' +
          '<text x="' + fmt(c1, 1) + '" y="' + fmt(trackY + 4, 1) + '" text-anchor="middle" font-size="11" fill="#1e3a8a" font-weight="bold">A</text>' +
          '<rect x="' + fmt(c2 - w2 / 2, 1) + '" y="' + fmt(trackY - h2 / 2, 1) + '" width="' + fmt(w2, 1) + '" height="' + fmt(h2, 1) + '" rx="5" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>' +
          '<text x="' + fmt(c2, 1) + '" y="' + fmt(trackY + 4, 1) + '" text-anchor="middle" font-size="11" fill="#7f1d1d" font-weight="bold">B</text>' +
          vArrow(c1, trackY, st.v1, '#1d4ed8', 'pa-blue', true) +
          vArrow(c2, trackY, st.v2, '#dc2626', 'pa-red', true) +
          energyHtml +
          '<text x="430" y="195" font-size="11.5" fill="#475569">e=' + fmt(p.e, 1) + ' · 动量 p=' + fmt(p.m1 * p.u1 + p.m2 * p.u2, 1) + '</text>' +
          '<text x="430" y="215" font-size="11.5" fill="#475569">初动能 Ek₀=' + fmt(st.energy.Ek0, 1) + ' J</text>' +
          '</svg>';
      }
    },

    /* 8. 平行板电容器动态分析（支持 connected/d/area/er 别名） */
    'electric-field-capacitor': {
      label: '电容器动态分析（恒U vs 恒Q分支）',
      defaults: { modeU: 1, dMm: 10, areaRatio: 1.0, eps: 1.0, voltage: 12 },
      aliases: { connected: 'modeU', area: 'areaRatio', er: 'eps', S: 'areaRatio', U: 'voltage' },
      normalizeParams: function (params, raw) {
        if (raw && raw.d != null && raw.dMm == null) {
          params.dMm = clamp(Number(raw.d) * 5, 4, 20);
        }
      },
      presets: [
        { name: '保持接电源 (U恒定)', params: { modeU: 1, dMm: 10, areaRatio: 1.0, eps: 1.0, voltage: 12 } },
        { name: '断开电源 (Q恒定, 改d)', params: { modeU: 0, dMm: 14, areaRatio: 1.0, eps: 1.0, voltage: 12 } },
        { name: '插入电介质 (εr增大)', params: { modeU: 0, dMm: 10, areaRatio: 1.0, eps: 2.5, voltage: 12 } }
      ],
      sliders: [
        { key: 'modeU', label: '连接方式', options: [{ val: 1, text: '接电源 (U 恒定)' }, { val: 0, text: '断电源 (Q 恒定)' }] },
        { key: 'dMm', label: '板间距离 d (相对值)', min: 4, max: 20, step: 1 },
        { key: 'areaRatio', label: '正对面积倍率 S/S₀', min: 0.4, max: 2.0, step: 0.1 },
        { key: 'eps', label: '电介质常数 εr', min: 1.0, max: 4.0, step: 0.2 },
        { key: 'voltage', label: '电源电压 U₀ (V)', min: 4, max: 24, step: 1 }
      ],
      compute: function (p) {
        var connected = Math.round(p.modeU) === 1;
        var cRel = p.eps * p.areaRatio / (p.dMm / 10);
        var uRel = connected ? 1.0 : (1.0 / cRel);
        var qRel = connected ? cRel : 1.0;
        var eRel = uRel / (p.dMm / 10);
        return {
          connected: connected, cRel: cRel, uRel: uRel, qRel: qRel, eRel: eRel,
          phase: connected ? '恒压（接电源 U 不变）' : '恒电荷（断电源 Q 不变）',
          metrics: [
            { label: '电容倍率 C/C₀', val: fmt(cRel, 2) + '×' },
            { label: '电荷量倍率 Q/Q₀', val: fmt(qRel, 2) + '×' },
            { label: '板间电压 U/U₀', val: fmt(uRel, 2) + '×' },
            { label: '板间场强 E/E₀', val: fmt(eRel, 2) + '×' }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        var gap = clamp(p.dMm * 8, 36, 170);
        var xLeft = 175 - gap / 2, xRight = 175 + gap / 2;
        var plateH = clamp(120 * Math.sqrt(clamp(p.areaRatio, 0.4, 2.0)), 75, 165);
        var py0 = 123 - plateH / 2;
        var lines = '';
        for (var y = py0 + 18; y <= py0 + plateH - 12; y += 28) {
          lines += '<line x1="' + fmt(xLeft + 14, 1) + '" y1="' + fmt(y, 1) + '" x2="' + fmt(xRight - 6, 1) + '" y2="' + fmt(y, 1) + '" stroke="#0284c7" stroke-width="1.8" marker-end="url(#pa-blue-' + uid + ')"/>';
        }
        var nCharge = Math.round(clamp(st.qRel * 4, 1, 8));
        var charges = '';
        for (var c = 0; c < nCharge; c++) {
          var cy = py0 + 14 + c * ((plateH - 24) / Math.max(1, nCharge - 1));
          charges += '<text x="' + fmt(xLeft - 8, 1) + '" y="' + fmt(cy, 1) + '" font-size="11" fill="#dc2626" text-anchor="middle">+</text>';
          charges += '<text x="' + fmt(xRight + 16, 1) + '" y="' + fmt(cy, 1) + '" font-size="11" fill="#1d4ed8" text-anchor="middle">−</text>';
        }
        var dielHtml = p.eps > 1.05
          ? '<rect x="' + fmt(xLeft + 13, 1) + '" y="' + fmt(py0 + 4, 1) + '" width="' + fmt(gap - 14, 1) + '" height="' + fmt(plateH - 8, 1) + '" fill="#fef3c7" fill-opacity="0.55" stroke="#f59e0b" stroke-dasharray="3,2"/>'
          : '';
        return '<svg viewBox="0 0 640 245" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="334" height="232" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<rect x="348" y="6" width="286" height="232" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
          dielHtml +
          '<rect x="' + fmt(xLeft, 1) + '" y="' + fmt(py0, 1) + '" width="12" height="' + fmt(plateH, 1) + '" rx="2" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>' +
          '<rect x="' + fmt(xRight, 1) + '" y="' + fmt(py0, 1) + '" width="12" height="' + fmt(plateH, 1) + '" rx="2" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>' +
          lines + charges +
          '<text x="175" y="224" text-anchor="middle" font-size="12" fill="#0f172a" font-weight="bold">' + esc(st.phase) + '</text>' +
          '<text x="366" y="42" font-size="13" fill="#0f172a" font-weight="bold">四步动态因果链</text>' +
          '<text x="366" y="76" font-size="12" fill="#1d4ed8">1. C = εrS/(4πkd) = ' + fmt(st.cRel, 2) + ' C₀</text>' +
          '<text x="366" y="106" font-size="12" fill="#0f172a">2. ' + (st.connected ? 'U 恒定，Q = CU = ' + fmt(st.qRel, 2) + ' Q₀' : 'Q 恒定，U = Q/C = ' + fmt(st.uRel, 2) + ' U₀') + '</text>' +
          '<text x="366" y="136" font-size="12" fill="#15803d">3. 场强 E = U/d = ' + fmt(st.eRel, 2) + ' E₀</text>' +
          '<text x="366" y="166" font-size="11.5" fill="#dc2626">4. 断电只改 d 时：E = 4πkQ/(εrS) 不变</text>' +
          '</svg>';
      }
    },

    /* 9. 磁场圆周与回旋加速器（支持 unbounded/bounded/scaling/rotating/cyclotron） */
    'magnetic-circle': {
      label: '磁场圆周运动与回旋加速器模拟',
      animateKey: 't',
      tMax: 3,
      defaults: { mode: 'bounded', speed: 4, bField: 2.0, angleDeg: 90, widthRatio: 1.2, region: 0, U: 2, Rmax: 100, t: 0 },
      variantMap: {
        unbounded: { mode: 'unbounded' },
        bounded: { mode: 'scaling' },
        scaling: { mode: 'scaling' },
        rotating: { mode: 'rotating' },
        cyclotron: { mode: 'cyclotron', U: 2, B: 1.2, Rmax: 100 }
      },
      aliases: { v: 'speed', B: 'bField' },
      normalizeParams: function (params, raw, variant) {
        if (variant === 'cyclotron' || params.mode === 'cyclotron') {
          params.mode = 'cyclotron';
          if (raw && raw.B != null) params.bField = Number(raw.B);
        } else if (variant === 'unbounded' || params.mode === 'unbounded') {
          params.mode = 'unbounded';
        } else if (variant === 'bounded' || variant === 'scaling' || variant === 'rotating') {
          if (raw && raw.mode) params.mode = raw.mode;
          else params.mode = variant === 'rotating' ? 'rotating' : 'scaling';
        }
      },
      presets: [
        { name: '无界全圆轨迹', params: { mode: 'unbounded', speed: 6, bField: 1.0, t: 0 }, showIf: function (p) { return p.mode === 'unbounded'; } },
        { name: '垂直射入·穿出对侧', params: { mode: 'scaling', speed: 4, bField: 2.0, angleDeg: 90, widthRatio: 0.6, region: 0, t: 0 }, showIf: function (p) { return p.mode !== 'cyclotron' && p.mode !== 'unbounded'; } },
        { name: '垂直射入·偏转回原侧', params: { mode: 'scaling', speed: 4, bField: 2.0, angleDeg: 90, widthRatio: 1.4, region: 0, t: 0 }, showIf: function (p) { return p.mode !== 'cyclotron' && p.mode !== 'unbounded'; } },
        { name: '斜射入放缩圆弧', params: { mode: 'scaling', speed: 5, bField: 2.0, angleDeg: 60, widthRatio: 1.2, region: 0, t: 0 }, showIf: function (p) { return p.mode !== 'cyclotron' && p.mode !== 'unbounded'; } },
        { name: '圆形磁场·沿直径入射', params: { mode: 'scaling', speed: 4, bField: 2.0, angleDeg: 90, widthRatio: 1.0, region: 1, t: 0 }, showIf: function (p) { return p.mode !== 'cyclotron' && p.mode !== 'unbounded'; } },
        { name: '回旋加速器·高压少圈', params: { mode: 'cyclotron', U: 4, bField: 1.2, Rmax: 100, t: 0 }, showIf: function (p) { return p.mode === 'cyclotron'; } },
        { name: '回旋加速器·低压多圈', params: { mode: 'cyclotron', U: 1.5, bField: 1.2, Rmax: 100, t: 0 }, showIf: function (p) { return p.mode === 'cyclotron'; } }
      ],
      sliders: [
        { key: 'U', label: '窄缝加速电压 U (kV)', min: 1.0, max: 5.0, step: 0.5, showIf: function (p) { return p.mode === 'cyclotron'; } },
        { key: 'bField', label: '磁感应强度 B (T)', min: 0.6, max: 3.0, step: 0.2 },
        { key: 'Rmax', label: 'D 形盒半径 R (mm)', min: 60, max: 130, step: 5, showIf: function (p) { return p.mode === 'cyclotron'; } },
        { key: 'speed', label: '粒子速率 v (相对值)', min: 2, max: 8, step: 0.2, showIf: function (p) { return p.mode !== 'cyclotron'; } },
        { key: 'angleDeg', label: '入射与边界夹角 (°)', min: 30, max: 150, step: 5, showIf: function (p) { return p.mode !== 'cyclotron' && p.mode !== 'unbounded'; } },
        { key: 'width', label: '磁场宽度 d', min: 2, max: 16, step: 0.5, showIf: function (p) { return p.mode !== 'cyclotron' && p.mode !== 'unbounded' && p.width != null; } },
        { key: 'widthRatio', label: '磁场宽度比 d/r₀', min: 0.4, max: 2.2, step: 0.1, showIf: function (p) { return p.mode !== 'cyclotron' && p.mode !== 'unbounded' && p.width == null; } },
        { key: 'region', label: '磁场区域 (0条形 / 1圆形)', min: 0, max: 1, step: 1, showIf: function (p) { return p.mode !== 'cyclotron' && p.mode !== 'unbounded'; } }
      ],
      compute: function (p) {
        var t = Number(p.t || 0);
        if (p.mode === 'cyclotron') {
          var U = Math.max(0.5, Number(p.U || 2));
          var B = Math.max(0.4, Number(p.bField || 1.2));
          var Rmax = Math.max(40, Number(p.Rmax || 100));
          var Runit = Rmax / 100; /* 1.0 对应 100mm */
          /* 设 q=1, m=1，常数 k_ek 使得最大半径达到 Runit 需加速次数 N = floor((B*R)^2 / (2*U/3)) */
          var ekMax = 0.5 * B * B * Runit * Runit * 12; /* 相对动能标度，仅与 B 和 R 有关 */
          var dE = U * 0.45;
          var nTurns = Math.max(2, Math.min(18, Math.floor(ekMax / dE)));
          var frac = clamp(t / 3, 0, 1);
          var curStepFloat = frac * nTurns;
          var curAcc = Math.min(nTurns, Math.max(1, Math.floor(curStepFloat) + 1));
          var subFrac = curStepFloat - Math.floor(curStepFloat);
          var rCur = Runit * Math.sqrt(curAcc / nTurns);
          var ekCur = ekMax * (curAcc / nTurns);
          var periodT = (2 * Math.PI) / B;
          var isExit = frac >= 0.99;
          return {
            mode: 'cyclotron', U: U, B: B, Rmax: Rmax, Runit: Runit,
            nTurns: nTurns, curAcc: curAcc, subFrac: subFrac, rCur: rCur,
            ekCur: ekCur, ekMax: ekMax, periodT: periodT, isExit: isExit,
            phase: isExit ? '已达最大半径 R · 射出 D 形盒' : ('第 ' + curAcc + '/' + nTurns + ' 次经窄缝加速，半圆偏转中'),
            metrics: [
              { label: '最大出射动能 Ek_max', val: fmt(ekMax, 2) + ' MeV (只取决于 B/R!)' },
              { label: '已加速次数 n / 总次数', val: curAcc + ' / ' + nTurns },
              { label: '当前轨道半径 rₙ', val: fmt(rCur * 100, 1) + ' mm' },
              { label: '当前粒子动能 Ek', val: fmt(ekCur, 2) + ' MeV' },
              { label: '回旋周期 T=2πm/(qB)', val: fmt(periodT, 2) + ' 单位 (恒定)' }
            ]
          };
        }

        if (p.mode === 'unbounded') {
          var rRelU = p.speed / p.bField;
          var rPxU = clamp(rRelU * 11, 24, 78);
          var cxU = 200, cyU = 122;
          var omegaU = p.bField * 1.1;
          var pathU = [];
          var NU = 96;
          for (var iu = 0; iu <= NU; iu++) {
            var thu = (2 * Math.PI) * (iu / NU);
            pathU.push({ x: cxU + rPxU * Math.sin(thu), y: cyU + rPxU * Math.cos(thu) });
          }
          var thetaNow = Math.min(2 * Math.PI, (t / 3) * 2 * Math.PI);
          var curXU = cxU + rPxU * Math.sin(thetaNow);
          var curYU = cyU + rPxU * Math.cos(thetaNow);
          return {
            mode: 'unbounded', rRel: rRelU, rPx: rPxU, cx: cxU, cy: cyU,
            path: pathU, curX: curXU, curY: curYU, thetaNow: thetaNow,
            deflection: thetaNow, crosses: false, circular: false,
            phase: '无界匀强磁场中做完整匀速圆周运动',
            metrics: [
              { label: '轨道半径 r = mv/(qB)', val: fmt(rRelU, 2) + ' 单位' },
              { label: '回旋周期 T = 2πm/(qB)', val: fmt(2 * Math.PI / p.bField, 2) + ' 单位 (与 v 无关)' },
              { label: '当前圆心角 θ', val: fmt(thetaNow * 180 / Math.PI, 0) + '°' },
              { label: '洛伦兹力', val: '始终指向圆心 O，不做功' }
            ]
          };
        }

        /* 有界磁场：条形 / 圆形 */
        var rRel = p.speed / p.bField;
        var hasWidth = p.width != null && p.widthRatio == null;
        var dRel = hasWidth ? Number(p.width) : (p.widthRatio * 2);
        var pxPerUnit = hasWidth ? Math.min(32, 160 / Math.max(rRel * 2, dRel, 2)) : 32;
        var rPx = clamp(rRel * pxPerUnit, 20, 120);
        var circular = Math.round(p.region) === 1;
        var x0 = 120, y0 = 190;
        var path = [], deflection = 0, crosses = false, exitPt = null;
        var beta = (p.angleDeg - 90) * Math.PI / 180;
        var dx = Math.cos(beta), dy = -Math.sin(beta);
        if (!circular) {
          var wPx = hasWidth ? clamp(dRel * pxPerUnit, 20, 230) : clamp(p.widthRatio * 64, 24, 220);
          var px = x0, py = y0, ddx = dx, ddy = dy;
          var step = rPx * 0.035, dAng = step / rPx;
          path.push({ x: px, y: py });
          var entered = false;
          for (var i = 0; i < 500; i++) {
            px += ddx * step; py += ddy * step;
            var ndx = ddx * Math.cos(dAng) + ddy * Math.sin(dAng);
            var ndy = -ddx * Math.sin(dAng) + ddy * Math.cos(dAng);
            ddx = ndx; ddy = ndy; deflection += dAng;
            path.push({ x: px, y: py });
            if (px > x0 + 2) entered = true;
            if (px >= x0 + wPx) { crosses = true; exitPt = { x: px, y: py }; break; }
            if (entered && px <= x0) { crosses = false; exitPt = { x: px, y: py }; break; }
            if (py < 24 || py > 218) { exitPt = { x: px, y: py }; break; }
          }
          return {
            mode: 'bounded', rPx: rPx, wPx: wPx, x0: x0, y0: y0, path: path, deflection: deflection,
            crosses: crosses, exitPt: exitPt, circular: false,
            phase: crosses ? '从对侧边界穿出' : '偏转后从原侧飞出',
            metrics: [
              { label: '轨道半径 r=mv/qB', val: fmt(rRel, 2) + ' 单位' },
              { label: '磁场宽度 d', val: fmt(dRel, 2) + ' 单位' },
              { label: '穿出判据（垂直入射 d<r）', val: crosses ? 'd<r，穿出对侧' : 'd≥r，返回原侧' },
              { label: '速度偏转角', val: fmt(deflection * 180 / Math.PI, 1) + '°' },
              { label: '场内飞行时间 ∝ 圆心角', val: fmt(deflection, 2) + ' rad' }
            ]
          };
        }
        var Rregion = 80, ccx = x0 + Rregion, ccy = y0 - Rregion;
        var ratio = clamp(Rregion / (rRel * 32), 0, 0.999);
        var delta = 2 * Math.asin(ratio);
        var cx2 = x0, cy2 = y0 - rPx;
        var N = 120;
        for (var j = 0; j <= N; j++) {
          var th = delta * (j / N);
          path.push({ x: cx2 + rPx * Math.sin(th), y: cy2 + rPx * Math.cos(th) });
        }
        exitPt = path[path.length - 1];
        return {
          mode: 'bounded', rPx: rPx, Rregion: Rregion, ccx: ccx, ccy: ccy, x0: x0, y0: y0,
          path: path, deflection: delta, crosses: true, exitPt: exitPt, circular: true,
          phase: '圆形磁场偏转',
          metrics: [
            { label: '轨道半径 r=mv/qB', val: fmt(rRel, 2) + ' 单位' },
            { label: '磁场区半径 R', val: fmt(Rregion / 32, 2) + ' 单位' },
            { label: '偏转角 δ=2arcsin(R/r)', val: fmt(delta * 180 / Math.PI, 1) + '°' },
            { label: '飞行时间 t=δ·m/qB', val: fmt(delta, 2) + ' rad' }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        if (st.mode === 'cyclotron') {
          var dcx = 195, dcy = 126, Rpx = clamp(st.Rmax * 0.85, 52, 98), gap = 10;
          var spirals = '';
          var curX = dcx + gap / 2, curY = dcy;
          var maxN = st.curAcc;
          var prevEndX = null, prevEndY = null;
          for (var n = 1; n <= maxN; n++) {
            var rN = Rpx * Math.sqrt(n / st.nTurns);
            var isRight = (n % 2 === 1);
            var startX = dcx + (isRight ? gap / 2 : -gap / 2);
            var endAng = (n === maxN && !st.isExit) ? st.subFrac * Math.PI : Math.PI;
            var pts = [];
            for (var k = 0; k <= 20; k++) {
              var a = endAng * (k / 20);
              /* 连续衔接：奇数次右半圆从 (0,-r) 到 (0,+r)，偶数次左半圆从 (0,+r) 到 (0,-r) */
              var px = startX + (isRight ? rN * Math.sin(a) : -rN * Math.sin(a));
              var py = dcy + (isRight ? -rN * Math.cos(a) : rN * Math.cos(a));
              if (k === 0 && prevEndX !== null) {
                spirals += '<line x1="' + fmt(prevEndX, 1) + '" y1="' + fmt(prevEndY, 1) + '" x2="' + fmt(px, 1) + '" y2="' + fmt(py, 1) + '" stroke="#b45309" stroke-width="2"/>';
              }
              pts.push(fmt(px, 1) + ',' + fmt(py, 1));
              if (k === 20) { prevEndX = px; prevEndY = py; }
              if (n === maxN && k === 20) { curX = px; curY = py; }
            }
            spirals += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#dc2626" stroke-width="2"/>';
          }
          var gapDirRight = (st.curAcc % 2 === 0);
          var dotsD = '';
          for (var gx = dcx - Rpx + 18; gx <= dcx + Rpx - 18; gx += 30) {
            for (var gy = dcy - Rpx + 18; gy <= dcy + Rpx - 18; gy += 30) {
              if ((gx - dcx) * (gx - dcx) + (gy - dcy) * (gy - dcy) < (Rpx - 10) * (Rpx - 10)) {
                dotsD += '<text x="' + gx + '" y="' + (gy + 4) + '" font-size="12" fill="#94a3b8" text-anchor="middle">×</text>';
              }
            }
          }
          return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="628" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            '<path d="M ' + (dcx - gap / 2) + ' ' + (dcy - Rpx) + ' A ' + Rpx + ' ' + Rpx + ' 0 0 0 ' + (dcx - gap / 2) + ' ' + (dcy + Rpx) + ' Z" fill="#ffffff" stroke="#334155" stroke-width="2.2"/>' +
            '<path d="M ' + (dcx + gap / 2) + ' ' + (dcy - Rpx) + ' A ' + Rpx + ' ' + Rpx + ' 0 0 1 ' + (dcx + gap / 2) + ' ' + (dcy + Rpx) + ' Z" fill="#ffffff" stroke="#334155" stroke-width="2.2"/>' +
            dotsD +
            '<line x1="' + (gapDirRight ? dcx - 12 : dcx + 12) + '" y1="' + (dcy - Rpx - 14) + '" x2="' + (gapDirRight ? dcx + 14 : dcx - 14) + '" y2="' + (dcy - Rpx - 14) + '" stroke="#b45309" stroke-width="2.2" marker-end="url(#pa-amber-' + uid + ')"/>' +
            '<text x="' + dcx + '" y="' + (dcy - Rpx - 20) + '" text-anchor="middle" font-size="10.5" fill="#b45309">交变电场 U=' + fmt(st.U, 1) + 'kV</text>' +
            spirals +
            '<circle cx="' + fmt(curX, 1) + '" cy="' + fmt(curY, 1) + '" r="5" fill="#1d4ed8"/>' +
            '<text x="365" y="45" font-size="13" fill="#0f172a" font-weight="bold">回旋加速器核心规律</text>' +
            '<text x="365" y="78" font-size="12" fill="#1d4ed8">1. 半径比：r₁ : r₂ : r₃ = 1 : √2 : √3</text>' +
            '<text x="365" y="106" font-size="12" fill="#15803d">2. 同步条件：T电 = T粒 = 2πm/(qB)</text>' +
            '<text x="365" y="134" font-size="12" fill="#dc2626">3. Ek_max = q²B²R²/(2m) = ' + fmt(st.ekMax, 2) + ' MeV</text>' +
            '<text x="365" y="162" font-size="11.5" fill="#475569">   调 U 只改圈数 (' + st.nTurns + ' 次)，不改最大动能！</text>' +
            '<text x="365" y="196" font-size="12" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
            '</svg>';
        }

        if (st.mode === 'unbounded') {
          var dotsU = '';
          for (var gux = 55; gux <= 345; gux += 42) {
            for (var guy = 42; guy <= 212; guy += 42) {
              dotsU += '<text x="' + gux + '" y="' + guy + '" font-size="14" fill="#94a3b8" text-anchor="middle">×</text>';
            }
          }
          var fracU = clamp(Number(p.t || 0) / 3, 0, 1);
          var idxU = Math.min(st.path.length - 1, Math.floor(fracU * (st.path.length - 1)));
          var trailU = [];
          for (var iu2 = 0; iu2 <= idxU; iu2++) {
            trailU.push(fmt(st.path[iu2].x, 1) + ',' + fmt(st.path[iu2].y, 1));
          }
          return '<svg viewBox="0 0 640 245" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="628" height="232" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            '<rect x="30" y="22" width="335" height="202" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-dasharray="5,3"/>' +
            dotsU +
            '<circle cx="' + st.cx + '" cy="' + st.cy + '" r="' + fmt(st.rPx, 1) + '" fill="none" stroke="#cbd5e1" stroke-width="1.4" stroke-dasharray="4,3"/>' +
            (trailU.length > 1 ? '<polyline points="' + trailU.join(' ') + '" fill="none" stroke="#dc2626" stroke-width="2.6"/>' : '') +
            '<circle cx="' + st.cx + '" cy="' + st.cy + '" r="3.5" fill="#15803d"/>' +
            '<line x1="' + st.cx + '" y1="' + st.cy + '" x2="' + fmt(st.curX, 1) + '" y2="' + fmt(st.curY, 1) + '" stroke="#15803d" stroke-width="1.5" stroke-dasharray="3,2"/>' +
            '<circle cx="' + fmt(st.curX, 1) + '" cy="' + fmt(st.curY, 1) + '" r="6" fill="#1d4ed8"/>' +
            '<text x="392" y="56" font-size="13" fill="#0f172a" font-weight="bold">无界匀强磁场匀速圆周运动</text>' +
            '<text x="392" y="90" font-size="12" fill="#1d4ed8">• qvB = mv²/r ⇒ r = mv/(qB) = ' + fmt(st.rRel, 2) + '</text>' +
            '<text x="392" y="120" font-size="12" fill="#15803d">• 周期 T = 2πm/(qB)，与速率 v 无关！</text>' +
            '<text x="392" y="150" font-size="12" fill="#dc2626">• 洛伦兹力始终 ⊥ v，只改方向不改速率</text>' +
            '<text x="392" y="186" font-size="12" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
            '</svg>';
        }

        var t = Number(p.t || 0);
        var frac = clamp(t / 3, 0, 1);
        var idx = Math.min(st.path.length - 1, Math.floor(frac * (st.path.length - 1)));
        var cur = st.path[idx];
        var trail = [];
        for (var i = 0; i <= idx; i += 2) trail.push(fmt(st.path[i].x, 1) + ',' + fmt(st.path[i].y, 1));
        var dots = '';
        if (!st.circular) {
          for (var gx = st.x0 + 22; gx < st.x0 + st.wPx - 8; gx += 36) {
            for (var gy = 48; gy <= 200; gy += 38) {
              dots += '<text x="' + gx + '" y="' + gy + '" font-size="14" fill="#94a3b8" text-anchor="middle">×</text>';
            }
          }
        } else {
          for (var a = 0; a < 6; a++) {
            for (var b = 0; b < 6; b++) {
              var ddx = st.ccx - 60 + a * 24, ddy = st.ccy - 60 + b * 24;
              if (Math.pow(ddx - st.ccx, 2) + Math.pow(ddy - st.ccy, 2) < st.Rregion * st.Rregion) {
                dots += '<text x="' + ddx + '" y="' + ddy + '" font-size="13" fill="#94a3b8" text-anchor="middle">×</text>';
              }
            }
          }
        }
        var fieldShape = st.circular ?
          '<circle cx="' + st.ccx + '" cy="' + st.ccy + '" r="' + st.Rregion + '" fill="#ffffff" stroke="#334155" stroke-width="2" stroke-dasharray="5,4"/>' :
          '<rect x="' + st.x0 + '" y="26" width="' + st.wPx + '" height="190" fill="#ffffff" stroke="#334155" stroke-width="2" stroke-dasharray="5,4"/>';
        var next = st.path[Math.min(st.path.length - 1, idx + 1)];
        var vdx = next.x - cur.x, vdy = next.y - cur.y;
        var vl = Math.sqrt(vdx * vdx + vdy * vdy) || 1;
        var arrow = '<line x1="' + fmt(cur.x, 1) + '" y1="' + fmt(cur.y, 1) + '" x2="' + fmt(cur.x + vdx / vl * 26, 1) + '" y2="' + fmt(cur.y + vdy / vl * 26, 1) + '" stroke="#15803d" stroke-width="2.2" marker-end="url(#pa-green-' + uid + ')"/>';
        return '<svg viewBox="0 0 640 245" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="628" height="232" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          fieldShape + dots +
          '<line x1="' + (st.x0 - 50) + '" y1="' + st.y0 + '" x2="' + st.x0 + '" y2="' + st.y0 + '" stroke="#1d4ed8" stroke-width="2.5" marker-end="url(#pa-blue-' + uid + ')"/>' +
          (trail.length > 1 ? '<polyline points="' + trail.join(' ') + '" fill="none" stroke="#dc2626" stroke-width="2.5"/>' : '') +
          (st.exitPt && frac >= 0.999 ? '<circle cx="' + fmt(st.exitPt.x, 1) + '" cy="' + fmt(st.exitPt.y, 1) + '" r="5" fill="none" stroke="#15803d" stroke-width="2"/>' : '') +
          '<circle cx="' + fmt(cur.x, 1) + '" cy="' + fmt(cur.y, 1) + '" r="6" fill="#dc2626"/>' +
          arrow +
          '<text x="395" y="56" font-size="13" fill="#0f172a" font-weight="bold">洛伦兹力提供向心力</text>' +
          '<text x="395" y="90" font-size="12" fill="#1d4ed8">• r = mv/qB，v⊥B 做匀速圆周</text>' +
          '<text x="395" y="118" font-size="12" fill="#dc2626">• 放缩圆：v↑ → r↑ 按比例放大</text>' +
          '<text x="395" y="146" font-size="12" fill="#15803d">• 偏转角 = 轨迹圆心角</text>' +
          '<text x="395" y="180" font-size="12" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
          '</svg>';
      }
    },

    /* 10. 电磁感应导轨单双棒（接线 variant: single/dual 及 B/L/R1/R2 别名） */
    'emi-rod': {
      label: '电磁感应导轨单棒/双棒演化',
      animateKey: 't',
      tMax: 12,
      defaults: { bField: 1.0, length: 1.0, resistance: 2.0, v0: 6.0, fExt: 2.0, mass: 1.0, double: 0, m2: 2.0, R2: 2.0, t: 0 },
      variantMap: {
        dual: { double: 1, fExt: 0 },
        single: { double: 0 }
      },
      aliases: { B: 'bField', L: 'length', R1: 'resistance', r1: 'resistance', r2: 'R2', m1: 'mass' },
      presets: [
        { name: '无外力阻尼滑行 (q=BLx/R)', params: { bField: 1.0, length: 1.0, resistance: 2.0, v0: 8.0, fExt: 0.0, mass: 1.0, double: 0, t: 0 }, showIf: function (p) { return Math.round(p.double) === 0; } },
        { name: '恒力拉动趋近收尾速度', params: { bField: 1.0, length: 1.0, resistance: 2.0, v0: 0.0, fExt: 3.0, mass: 1.0, double: 0, t: 0 }, showIf: function (p) { return Math.round(p.double) === 0; } },
        { name: '双棒动量守恒共速与分热', params: { bField: 1.0, length: 1.0, resistance: 2.0, v0: 9.0, fExt: 0.0, mass: 1.0, double: 1, m2: 2.0, R2: 4.0, t: 0 }, showIf: function (p) { return Math.round(p.double) === 1; } }
      ],
      sliders: [
        { key: 'bField', label: '磁感应强度 B (T)', min: 0.5, max: 2.5, step: 0.1 },
        { key: 'resistance', label: '棒1电阻 R₁ (Ω)', min: 1.0, max: 6.0, step: 0.5 },
        { key: 'fExt', label: '恒定外力 F外 (N)', min: 0, max: 6.0, step: 0.5, showIf: function (p) { return Math.round(p.double) === 0; } },
        { key: 'mass', label: '棒1质量 m₁ (kg)', min: 0.5, max: 4.0, step: 0.5 },
        { key: 'double', label: '导轨模式', options: [{ val: 0, text: '单棒切割' }, { val: 1, text: '双棒动量守恒' }], rebuildOnChange: true },
        { key: 'm2', label: '棒2质量 m₂ (kg)', min: 0.5, max: 4.0, step: 0.5, showIf: function (p) { return Math.round(p.double) === 1; } },
        { key: 'R2', label: '棒2电阻 R₂ (Ω)', min: 1.0, max: 6.0, step: 0.5, showIf: function (p) { return Math.round(p.double) === 1; } }
      ],
      compute: function (p) {
        var t = Number(p.t || 0), L = p.length, B = p.bField;
        if (Math.round(p.double) === 1) {
          var m1 = p.mass, m2 = p.m2, Rtot = p.resistance + p.R2;
          var vCommon = m1 * p.v0 / (m1 + m2);
          var k = B * B * L * L / Rtot * (1 / m1 + 1 / m2);
          var u = p.v0 * Math.exp(-k * t);
          var v1 = vCommon + m2 / (m1 + m2) * u;
          var v2 = vCommon - m1 / (m1 + m2) * u;
          var intU = (p.v0 / k) * (1 - Math.exp(-k * t));
          var x1 = vCommon * t + m2 / (m1 + m2) * intU;
          var x2 = vCommon * t - m1 / (m1 + m2) * intU;
          var I = B * L * u / Rtot;
          var q = B * L * (x1 - x2) / Rtot;
          var Qtotal = 0.5 * m1 * p.v0 * p.v0 - 0.5 * (m1 + m2) * vCommon * vCommon;
          var Qt = Qtotal * (1 - Math.exp(-2 * k * t));
          var Q1 = Qt * p.resistance / Rtot, Q2 = Qt * p.R2 / Rtot;
          return {
            double: true, v1: v1, v2: v2, x1: x1, x2: x2, I: I, q: q, vCommon: vCommon,
            Q1: Q1, Q2: Q2, Qt: Qt, Qtotal: Qtotal,
            phase: u > 0.1 ? '双棒趋近共速（动量守恒）' : '已共速·电流为零',
            metrics: [
              { label: '棒1速度 v₁ / 棒2 v₂', val: fmt(v1, 2) + ' / ' + fmt(v2, 2) + ' m/s' },
              { label: '最终共速 v共', val: fmt(vCommon, 2) + ' m/s' },
              { label: '回路电流 I', val: fmt(I, 2) + ' A' },
              { label: '棒1焦耳热 Q₁', val: fmt(Q1, 2) + ' J' },
              { label: '棒2焦耳热 Q₂', val: fmt(Q2, 2) + ' J' },
              { label: '热比 Q₁/Q₂ = R₁/R₂', val: fmt(p.resistance / p.R2, 2) }
            ]
          };
        }
        var m = p.mass;
        var k2 = (B * B * L * L) / p.resistance;
        var vTerm = k2 > 0 ? (p.fExt / k2) : 0;
        var vNow = vTerm + (p.v0 - vTerm) * Math.exp(-(k2 / m) * t);
        var x = vTerm * t + (p.v0 - vTerm) * (m / k2) * (1 - Math.exp(-(k2 / m) * t));
        var E = B * L * vNow;
        var I2 = E / p.resistance;
        var fAmp = B * I2 * L;
        var q2 = B * L * x / p.resistance;
        var heat = 0.5 * m * p.v0 * p.v0 + p.fExt * x - 0.5 * m * vNow * vNow;
        return {
          double: false, vTerm: vTerm, vNow: vNow, x: x, E: E, I: I2, fAmp: fAmp, q: q2, heat: Math.max(0, heat),
          phase: p.fExt > 0 ? '趋近收尾速度 v稳' : '阻尼滑行·最终停下',
          metrics: [
            { label: '瞬时电动势 E=BLv', val: fmt(E, 2) + ' V' },
            { label: '回路电流 I=E/R', val: fmt(I2, 2) + ' A' },
            { label: '安培力 F安', val: fmt(fAmp, 2) + ' N' },
            { label: '累计位移 x', val: fmt(x, 2) + ' m' },
            { label: '通过电量 q=BLx/R', val: fmt(q2, 2) + ' C' },
            { label: '收尾速度 v稳', val: p.fExt > 0 ? fmt(vTerm, 2) + ' m/s' : '0（停下）' }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        var railTop = 62, railBot = 172;
        if (st.double) {
          var maxSpan = Math.max(16, st.vCommon * 12 + 4);
          var scale = 210 / maxSpan;
          var x1px = clamp(95 + st.x1 * scale, 95, 325);
          var x2px = clamp(125 + st.x2 * scale, 95, 345);
          if (x2px < x1px + 16) x2px = x1px + 16;
          var eBar = energyBarsSvg(375, 185, 230, [
            { label: 'Q₁', val: st.Q1, color: '#1d4ed8' },
            { label: 'Q₂', val: st.Q2, color: '#dc2626' }
          ], Math.max(0.1, st.Qtotal), uid);
          return '<svg viewBox="0 0 640 245" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="628" height="232" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            '<line x1="60" y1="' + railTop + '" x2="360" y2="' + railTop + '" stroke="#334155" stroke-width="3"/>' +
            '<line x1="60" y1="' + railBot + '" x2="360" y2="' + railBot + '" stroke="#334155" stroke-width="3"/>' +
            '<line x1="' + fmt(x1px, 1) + '" y1="' + (railTop - 8) + '" x2="' + fmt(x1px, 1) + '" y2="' + (railBot + 8) + '" stroke="#1d4ed8" stroke-width="7"/>' +
            '<line x1="' + fmt(x2px, 1) + '" y1="' + (railTop - 8) + '" x2="' + fmt(x2px, 1) + '" y2="' + (railBot + 8) + '" stroke="#dc2626" stroke-width="7"/>' +
            '<text x="' + fmt(x1px, 1) + '" y="' + (railTop - 14) + '" text-anchor="middle" font-size="11" fill="#1d4ed8" font-weight="bold">棒1 (R₁)</text>' +
            '<text x="' + fmt(x2px, 1) + '" y="' + (railTop - 14) + '" text-anchor="middle" font-size="11" fill="#dc2626" font-weight="bold">棒2 (R₂)</text>' +
            '<text x="375" y="42" font-size="13" fill="#0f172a" font-weight="bold">双棒：动量守恒 + 按电阻分热</text>' +
            '<text x="375" y="70" font-size="11.5" fill="#1d4ed8">1. 合外力=0 ⇒ m₁v₀ = (m₁+m₂)v共 (' + fmt(st.vCommon, 2) + ' m/s)</text>' +
            '<text x="375" y="96" font-size="11.5" fill="#15803d">2. 串联同电流 I(t) ⇒ Q₁/Q₂ = R₁/R₂ = ' + fmt(p.resistance / p.R2, 2) + '</text>' +
            '<text x="375" y="122" font-size="11.5" fill="#dc2626">3. Q₁=' + fmt(st.Q1, 2) + ' J · Q₂=' + fmt(st.Q2, 2) + ' J</text>' +
            '<text x="375" y="148" font-size="11.5" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
            eBar +
            '</svg>';
        }
        var rodX = clamp(110 + st.x * 22, 100, 330);
        return '<svg viewBox="0 0 640 240" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="628" height="228" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<line x1="70" y1="' + railTop + '" x2="360" y2="' + railTop + '" stroke="#334155" stroke-width="3"/>' +
          '<line x1="70" y1="' + railBot + '" x2="360" y2="' + railBot + '" stroke="#334155" stroke-width="3"/>' +
          '<line x1="70" y1="' + railTop + '" x2="70" y2="' + railBot + '" stroke="#334155" stroke-width="3"/>' +
          '<rect x="56" y="98" width="28" height="44" fill="#ffffff" stroke="#334155" stroke-width="2"/>' +
          '<text x="70" y="124" text-anchor="middle" font-size="12" fill="#0f172a" font-weight="bold">R</text>' +
          '<line x1="' + fmt(rodX, 1) + '" y1="' + (railTop - 10) + '" x2="' + fmt(rodX, 1) + '" y2="' + (railBot + 10) + '" stroke="#1d4ed8" stroke-width="7"/>' +
          '<line x1="' + fmt(rodX - 4, 1) + '" y1="118" x2="' + fmt(rodX - 64, 1) + '" y2="118" stroke="#15803d" stroke-width="2.6" marker-end="url(#pa-green-' + uid + ')"/>' +
          '<text x="' + fmt(rodX - 58, 1) + '" y="108" font-size="11.5" fill="#15803d" font-weight="bold">F安</text>' +
          (p.fExt > 0 ? '<line x1="' + fmt(rodX + 4, 1) + '" y1="118" x2="' + fmt(rodX + 64, 1) + '" y2="118" stroke="#dc2626" stroke-width="2.6" marker-end="url(#pa-red-' + uid + ')"/>' : '') +
          '<text x="395" y="60" font-size="13" fill="#0f172a" font-weight="bold">电磁感应与力学三步联立</text>' +
          '<text x="395" y="94" font-size="12" fill="#1d4ed8">1. v = ' + fmt(st.vNow, 2) + ' m/s（位移 x=' + fmt(st.x, 2) + ' m）</text>' +
          '<text x="395" y="122" font-size="12" fill="#15803d">2. F安 = B²L²v/R = ' + fmt(st.fAmp, 2) + ' N</text>' +
          '<text x="395" y="150" font-size="12" fill="#dc2626">3. a→0 时达收尾速度 v稳</text>' +
          '<text x="395" y="184" font-size="12" fill="#b45309" font-weight="bold">' + esc(st.phase) + ' · q=' + fmt(st.q, 2) + ' C</text>' +
          '</svg>';
      }
    },

    /* 11. 交流发电机 vs 理想变压器（彻底拆分双模式及多余杂项） */
    'ac-transformer': {
      label: '正弦交流电产生与理想变压器因果链',
      animateKey: 't',
      tMax: 4,
      defaults: { mode: 'transformer', emf: 220, rLoad: 22, turnsRatio: 2.0, omega: 2.0, B: 1.0, t: 0 },
      variantMap: {
        generator: { mode: 'generator', omega: 2.0, B: 1.0 },
        transformer: { mode: 'transformer' }
      },
      aliases: { U1: 'emf', nRatio: 'turnsRatio', Rload: 'rLoad' },
      presets: [
        { name: '发电机慢速转动 (ω=2)', params: { mode: 'generator', omega: 2.0, B: 1.0, t: 0 }, showIf: function (p) { return p.mode === 'generator'; } },
        { name: '发电机倍频强磁 (ω=4, B=1.5)', params: { mode: 'generator', omega: 4.0, B: 1.5, t: 0 }, showIf: function (p) { return p.mode === 'generator'; } },
        { name: '理想变压器降压供电 (2:1)', params: { mode: 'transformer', emf: 220, rLoad: 22, turnsRatio: 2.0, t: 0 }, showIf: function (p) { return p.mode !== 'generator'; } },
        { name: '增大负载电阻 R (I₂↓ → I₁↓)', params: { mode: 'transformer', emf: 220, rLoad: 44, turnsRatio: 2.0, t: 0 }, showIf: function (p) { return p.mode !== 'generator'; } },
        { name: '升压变压器 (1:5)', params: { mode: 'transformer', emf: 220, rLoad: 44, turnsRatio: 0.2, t: 0 }, showIf: function (p) { return p.mode !== 'generator'; } }
      ],
      sliders: [
        { key: 'omega', label: '线圈角速度 ω (rad/s)', min: 1.0, max: 6.0, step: 0.5, showIf: function (p) { return p.mode === 'generator'; } },
        { key: 'B', label: '磁场磁感应强度 B (T)', min: 0.5, max: 2.5, step: 0.1, showIf: function (p) { return p.mode === 'generator'; } },
        { key: 'emf', label: '原线圈电压 U₁ (V)', min: 10, max: 380, step: 2, showIf: function (p) { return p.mode !== 'generator'; } },
        { key: 'turnsRatio', label: '匝数比 k = n₁/n₂', min: 0.2, max: 5.0, step: 0.2, showIf: function (p) { return p.mode !== 'generator'; } },
        { key: 'rLoad', label: '副线圈负载电阻 R (Ω)', min: 2, max: 60, step: 2, showIf: function (p) { return p.mode !== 'generator'; } }
      ],
      compute: function (p) {
        var t = Number(p.t || 0);
        if (p.mode === 'generator') {
          var omega = Math.max(0.5, Number(p.omega || 2));
          var B = Math.max(0.2, Number(p.B || 1));
          var Em = 110 * B * (omega / 2); /* Em = NBSω */
          var theta = omega * t;
          var deg = (theta * 180 / Math.PI) % 360;
          var eInst = Em * Math.sin(theta);
          var phiRel = Math.cos(theta);
          var Eeff = Em / Math.SQRT2;
          var atNeutral = Math.abs(Math.sin(theta)) < 0.12;
          var atPeak = Math.abs(Math.cos(theta)) < 0.12;
          var phase = atNeutral ? '经过中性面：Φ 最大，e=0，电流换向！' : (atPeak ? '线圈平行磁感线：Φ=0，|e|=Em 峰值！' : '旋转切割产生正弦交流电');
          return {
            mode: 'generator', omega: omega, B: B, Em: Em, Eeff: Eeff, theta: theta,
            deg: deg, eInst: eInst, phiRel: phiRel, phase: phase,
            metrics: [
              { label: '转角 θ = ωt', val: fmt(deg, 0) + '°' },
              { label: '磁通量 Φ/Φm = cosθ', val: fmt(phiRel, 2) },
              { label: '瞬时电动势 e(t)', val: fmt(eInst, 1) + ' V' },
              { label: '峰值 Em = NBSω', val: fmt(Em, 1) + ' V' },
              { label: '有效值 E = Em/√2', val: fmt(Eeff, 1) + ' V' }
            ]
          };
        }
        var u2 = p.emf / p.turnsRatio;
        var i2 = u2 / p.rLoad;
        var p2 = u2 * i2;
        var i1 = i2 / p.turnsRatio;
        var uInst = p.emf * Math.SQRT2 * Math.sin(2 * Math.PI * 0.5 * t);
        return {
          mode: 'transformer', u2: u2, i2: i2, p2: p2, i1: i1, uInst: uInst,
          phase: '理想变压器因果链：U₁→U₂，R→I₂→P₂=P₁→I₁',
          metrics: [
            { label: '副线圈电压 U₂ = U₁/k', val: fmt(u2, 1) + ' V' },
            { label: '负载电流 I₂ = U₂/R', val: fmt(i2, 2) + ' A' },
            { label: '输出/输入功率 P₂=P₁', val: fmt(p2, 1) + ' W' },
            { label: '原线圈电流 I₁ = I₂/k', val: fmt(i1, 2) + ' A' }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        if (st.mode === 'generator') {
          var cx = 165, cy = 126;
          var gx0 = 365, gy0 = 132, gw = 240, gh = 64;
          var waveE = [], wavePhi = [];
          var maxEm = 420;
          var ampPx = clamp((st.Em / maxEm) * gh, 16, gh);
          for (var i = 0; i <= 64; i++) {
            var tt = (i / 64) * 4;
            var wx = gx0 + (tt / 4) * gw;
            var we = gy0 - Math.sin(st.omega * tt) * ampPx;
            var wp = gy0 - Math.cos(st.omega * tt) * 44;
            waveE.push(fmt(wx, 1) + ',' + fmt(we, 1));
            wavePhi.push(fmt(wx, 1) + ',' + fmt(wp, 1));
          }
          var curX = gx0 + (clamp(Number(p.t || 0), 0, 4) / 4) * gw;
          var curY = gy0 - Math.sin(st.omega * Number(p.t || 0)) * ampPx;
          /* 端视旋转线圈：θ=0 时线圈平面竖直(中性面 ⊥ 水平B) */
          var halfL = 48;
          var dx = halfL * Math.sin(st.theta), dy = -halfL * Math.cos(st.theta);
          return '<svg viewBox="0 0 640 245" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="322" height="232" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            '<rect x="336" y="6" width="298" height="232" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
            '<rect x="28" y="80" width="36" height="92" rx="4" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>' +
            '<text x="46" y="131" text-anchor="middle" font-size="14" fill="#dc2626" font-weight="bold">N</text>' +
            '<rect x="266" y="80" width="36" height="92" rx="4" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>' +
            '<text x="284" y="131" text-anchor="middle" font-size="14" fill="#1d4ed8" font-weight="bold">S</text>' +
            '<line x1="72" y1="100" x2="258" y2="100" stroke="#94a3b8" stroke-width="1.4" marker-end="url(#pa-slate-' + uid + ')"/>' +
            '<line x1="72" y1="126" x2="258" y2="126" stroke="#94a3b8" stroke-width="1.4" marker-end="url(#pa-slate-' + uid + ')"/>' +
            '<line x1="72" y1="152" x2="258" y2="152" stroke="#94a3b8" stroke-width="1.4" marker-end="url(#pa-slate-' + uid + ')"/>' +
            '<line x1="' + cx + '" y1="54" x2="' + cx + '" y2="198" stroke="#b45309" stroke-width="1.5" stroke-dasharray="4,3"/>' +
            '<text x="' + cx + '" y="48" text-anchor="middle" font-size="10.5" fill="#b45309">中性面 (Φ最大, e=0)</text>' +
            '<line x1="' + fmt(cx - dx, 1) + '" y1="' + fmt(cy - dy, 1) + '" x2="' + fmt(cx + dx, 1) + '" y2="' + fmt(cy + dy, 1) + '" stroke="#1d4ed8" stroke-width="4.5"/>' +
            '<circle cx="' + fmt(cx + dx, 1) + '" cy="' + fmt(cy + dy, 1) + '" r="5" fill="#dc2626"/>' +
            '<circle cx="' + fmt(cx - dx, 1) + '" cy="' + fmt(cy - dy, 1) + '" r="5" fill="#15803d"/>' +
            '<text x="20" y="224" font-size="11.5" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
            '<text x="352" y="28" font-size="12" fill="#0f172a" font-weight="bold">e(t)=Em sin(ωt)（蓝）与 Φ(t)（绿虚线）</text>' +
            '<line x1="' + gx0 + '" y1="' + gy0 + '" x2="' + (gx0 + gw + 10) + '" y2="' + gy0 + '" stroke="#334155" stroke-width="1.5"/>' +
            '<polyline points="' + wavePhi.join(' ') + '" fill="none" stroke="#15803d" stroke-width="1.6" stroke-dasharray="4,3"/>' +
            '<polyline points="' + waveE.join(' ') + '" fill="none" stroke="#1d4ed8" stroke-width="2.4"/>' +
            '<line x1="' + fmt(curX, 1) + '" y1="' + (gy0 - gh - 6) + '" x2="' + fmt(curX, 1) + '" y2="' + (gy0 + gh + 6) + '" stroke="#b45309" stroke-width="1.3" stroke-dasharray="3,3"/>' +
            '<circle cx="' + fmt(curX, 1) + '" cy="' + fmt(curY, 1) + '" r="4.5" fill="#dc2626"/>' +
            '<text x="352" y="224" font-size="11.5" fill="#475569">Em=' + fmt(st.Em, 1) + ' V · ω=' + fmt(st.omega, 1) + ' rad/s</text>' +
            '</svg>';
        }

        /* 理想变压器因果链 */
        var wCoil = 55;
        return '<svg viewBox="0 0 640 245" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="628" height="232" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<rect x="135" y="55" width="120" height="135" rx="6" fill="#ffffff" stroke="#334155" stroke-width="6"/>' +
          '<rect x="163" y="83" width="64" height="79" fill="#f8fafc" stroke="#334155" stroke-width="2.5"/>' +
          '<line x1="65" y1="88" x2="135" y2="88" stroke="#1d4ed8" stroke-width="2.5"/>' +
          '<line x1="65" y1="158" x2="135" y2="158" stroke="#1d4ed8" stroke-width="2.5"/>' +
          '<circle cx="65" cy="123" r="18" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>' +
          '<text x="65" y="127" text-anchor="middle" font-size="12" fill="#1e3a8a" font-weight="bold">~ U₁</text>' +
          '<text x="102" y="78" text-anchor="middle" font-size="11.5" fill="#1d4ed8" font-weight="bold">I₁=' + fmt(st.i1, 2) + 'A</text>' +
          '<text x="115" y="198" text-anchor="middle" font-size="11.5" fill="#475569">n₁ : n₂ = ' + fmt(p.turnsRatio, 1) + ' : 1</text>' +
          '<line x1="255" y1="88" x2="325" y2="88" stroke="#dc2626" stroke-width="2.5"/>' +
          '<line x1="255" y1="158" x2="325" y2="158" stroke="#dc2626" stroke-width="2.5"/>' +
          '<line x1="325" y1="88" x2="325" y2="105" stroke="#dc2626" stroke-width="2.5"/>' +
          '<line x1="325" y1="141" x2="325" y2="158" stroke="#dc2626" stroke-width="2.5"/>' +
          '<rect x="311" y="105" width="28" height="36" fill="#ffffff" stroke="#dc2626" stroke-width="2.2"/>' +
          '<text x="325" y="128" text-anchor="middle" font-size="11" fill="#dc2626" font-weight="bold">R</text>' +
          '<text x="292" y="78" text-anchor="middle" font-size="11.5" fill="#15803d" font-weight="bold">I₂=' + fmt(st.i2, 2) + 'A</text>' +
          '<text x="372" y="45" font-size="13" fill="#0f172a" font-weight="bold">理想变压器严格因果链</text>' +
          '<text x="372" y="78" font-size="12" fill="#1d4ed8">① U₁ 定 U₂：U₂ = U₁/k = ' + fmt(st.u2, 1) + ' V</text>' +
          '<text x="372" y="108" font-size="12" fill="#15803d">② 负载 R 定 I₂：I₂ = U₂/R = ' + fmt(st.i2, 2) + ' A</text>' +
          '<text x="372" y="138" font-size="12" fill="#dc2626">③ 功率守恒：P₁ = P₂ = ' + fmt(st.p2, 1) + ' W</text>' +
          '<text x="372" y="168" font-size="12" fill="#b45309">④ I₂ 反推 I₁：I₁ = I₂/k = ' + fmt(st.i1, 2) + ' A</text>' +
          '<text x="372" y="202" font-size="11.5" fill="#475569">改变 R 只变 I₂/P₂/I₁，不改变 U₂！</text>' +
          '</svg>';
      }
    },

    /* 12. 振动波动 / 热学气体 / 光学折射全反射 / 玻尔能级四分支 */
    'wave-optics-gas': {
      label: '振动波动 / 热学活塞 / 光学折射 / 玻尔能级',
      animateKey: 't',
      tMax: 6,
      defaults: { process: 0, tempK: 300, volL: 10, nAngle: 35, nRef: 1.5, lambda: 120, freq: 0.6, nLevel: 3, p0: 100, t: 0 },
      variantMap: {
        wave: { process: 0 },
        gas: { process: 1 },
        optics: { process: 2 },
        quantum: { process: 3 }
      },
      normalizeParams: function (params, raw) {
        if (raw && raw.lam != null && raw.lambda == null) {
          params.lambda = clamp(Number(raw.lam) * 28, 60, 220);
        }
        if (raw && raw.v0 != null && raw.volL == null) {
          params.volL = clamp(Number(raw.v0), 4, 20);
        }
      },
      presets: [
        { name: '机械波传播（质点不随波迁移）', params: { process: 0, lambda: 120, freq: 0.6, t: 0 }, showIf: function (p, rec) { return !rec || !rec.pinnedVariant || Math.round(p.process) === 0; } },
        { name: '理想气体等温活塞 pV=C', params: { process: 1, tempK: 360, volL: 12, t: 0 }, showIf: function (p, rec) { return !rec || !rec.pinnedVariant || Math.round(p.process) === 1; } },
        { name: '光线折射与全反射临界', params: { process: 2, nAngle: 45, nRef: 1.5, t: 0 }, showIf: function (p, rec) { return !rec || !rec.pinnedVariant || Math.round(p.process) === 2; } },
        { name: '玻尔能级激发与辐射跃迁', params: { process: 3, nLevel: 3, t: 0 }, showIf: function (p, rec) { return !rec || !rec.pinnedVariant || Math.round(p.process) === 3; } }
      ],
      sliders: [
        { key: 'process', label: '专题 (0波 / 1热 / 2光 / 3能级)', min: 0, max: 3, step: 1, rebuildOnChange: true, showIf: function (p, rec) { return !(rec && rec.pinnedVariant); } },
        { key: 'lambda', label: '波长 λ (相对)', min: 60, max: 220, step: 10, showIf: function (p) { return Math.round(p.process) === 0; } },
        { key: 'freq', label: '频率 f (Hz)', min: 0.2, max: 1.5, step: 0.1, showIf: function (p) { return Math.round(p.process) === 0; } },
        { key: 'volL', label: '气体体积中值 V (L)', min: 4, max: 18, step: 1, showIf: function (p) { return Math.round(p.process) === 1; } },
        { key: 'tempK', label: '热力学温度 T (K)', min: 200, max: 500, step: 20, showIf: function (p) { return Math.round(p.process) === 1; } },
        { key: 'nAngle', label: '光在介质中入射角 θ₁ (°)', min: 5, max: 75, step: 1, showIf: function (p) { return Math.round(p.process) === 2; } },
        { key: 'nRef', label: '介质折射率 n', min: 1.2, max: 2.0, step: 0.05, showIf: function (p) { return Math.round(p.process) === 2; } },
        { key: 'nLevel', label: '玻尔激发能级 n', min: 2, max: 5, step: 1, showIf: function (p) { return Math.round(p.process) === 3; } }
      ],
      compute: function (p) {
        var mode = Math.round(p.process || 0);
        var t = Number(p.t || 0);
        if (mode === 1) {
          var vMid = Number(p.volL || 10);
          var ampV = Math.min(3, vMid * 0.4);
          var Veff = clamp(vMid + ampV * Math.sin(2 * Math.PI * t / 4), 2, 20);
          var pAtm = (p.tempK / 300) * (10 / Veff);
          var pKpa = Number(p.p0 || 100) * (vMid / Veff) * (p.tempK / 300);
          return {
            mode: 1, Veff: Veff, pAtm: pAtm, pKpa: pKpa,
            phase: '等温过程 pV=C（活塞往复）',
            metrics: [
              { label: '当前体积 V', val: fmt(Veff, 2) + ' L' },
              { label: '当前压强 p', val: fmt(pAtm, 2) + ' atm (' + fmt(pKpa, 1) + ' kPa)' },
              { label: '温度 T', val: fmt(p.tempK, 0) + ' K' },
              { label: '不变量', val: 'pV/T = C' }
            ]
          };
        }
        if (mode === 2) {
          var nGlass = Math.max(1.05, Number(p.nRef != null ? p.nRef : 1.5));
          var critDeg = Math.asin(1 / nGlass) * 180 / Math.PI;
          var tir = p.nAngle >= critDeg - 1e-6;
          var sinR = nGlass * Math.sin(p.nAngle * Math.PI / 180);
          var rDeg = tir ? 90 : (Math.asin(clamp(sinR, -1, 1)) * 180 / Math.PI);
          var nearCrit = Math.abs(p.nAngle - critDeg) <= 1.5;
          return {
            mode: 2, nGlass: nGlass, critDeg: critDeg, tir: tir, rDeg: rDeg, nearCrit: nearCrit,
            phase: tir ? '全反射（折射光线完全消失）' : (nearCrit ? '临界角附近（折射光贴界面掠射）' : '折射与部分反射共存'),
            metrics: [
              { label: '临界角 C = arcsin(1/n)', val: fmt(critDeg, 1) + '° (n=' + fmt(nGlass, 2) + ')' },
              { label: '入射角 θ₁', val: fmt(p.nAngle, 1) + '°' },
              { label: '折射角 θ₂ / 全反射', val: tir ? '已发生全反射！' : ('折射角 θ₂ = ' + fmt(rDeg, 1) + '°') },
              { label: '光学定律', val: 'n₁sinθ₁ = n₂sinθ₂' }
            ]
          };
        }
        if (mode === 3) {
          var n = Math.round(p.nLevel || 3);
          var E1 = -13.6, En = -13.6 / (n * n);
          var dE = En - E1;
          var cyc = t % 4;
          var curLevel, photon = null;
          if (cyc < 1) { curLevel = 1; photon = cyc > 0.5 ? 'in' : null; }
          else if (cyc < 2.5) { curLevel = n; }
          else if (cyc < 3.2) { curLevel = n; photon = 'out'; }
          else { curLevel = 1; }
          if (cyc >= 3.2) curLevel = 1;
          return {
            mode: 3, n: n, E1: E1, En: En, dE: dE, curLevel: curLevel, photon: photon, cyc: cyc,
            phase: photon === 'in' ? '吸收光子·跃迁到 n=' + n : (photon === 'out' ? '辐射光子·回落基态' : (curLevel === 1 ? '基态（定态不辐射）' : '激发态绕核运动')),
            metrics: [
              { label: '基态能量 E₁', val: fmt(E1, 2) + ' eV' },
              { label: '激发态 E_' + n, val: fmt(En, 2) + ' eV' },
              { label: '跃迁能量 ΔE', val: fmt(dE, 2) + ' eV' },
              { label: '光子波长 λ=hc/ΔE', val: fmt(1240 / Math.abs(dE), 0) + ' nm' },
              { label: '当前状态', val: curLevel === 1 ? '基态 n=1' : '激发态 n=' + n }
            ]
          };
        }
        var omega = 2 * Math.PI * p.freq;
        var trackX = 200;
        var k = 2 * Math.PI / p.lambda;
        var trackY = 125 - 42 * Math.sin(k * trackX - omega * t);
        var trackVy = 42 * omega * Math.cos(k * trackX - omega * t);
        return {
          mode: 0, omega: omega, k: k, trackX: trackX, trackY: trackY, trackVy: trackVy,
          phase: '横波向右传播',
          metrics: [
            { label: '波速 v=λf', val: fmt(p.lambda * p.freq / 60, 2) + ' 单位/s' },
            { label: '周期 T=1/f', val: fmt(1 / p.freq, 2) + ' s' },
            { label: '追踪质点位置', val: 'x=' + trackX + '（仅上下振动）' },
            { label: '不变量', val: 'v = λf' }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        var t = Number(p.t || 0);
        if (st.mode === 1) {
          var pistonX = 90 + (st.Veff / 20) * 240;
          var gx0 = 400, gy0 = 200, gw = 200, gh = 150;
          var iso = [];
          for (var v = 2.5; v <= 20; v += 0.5) {
            var pp = (p.tempK / 300) * (10 / v);
            var xx = gx0 + ((v - 2.5) / 17.5) * gw;
            var yy = gy0 - clamp(pp / 4, 0, 1) * gh;
            iso.push(fmt(xx, 1) + ',' + fmt(yy, 1));
          }
          var px = gx0 + ((st.Veff - 2.5) / 17.5) * gw;
          var py = gy0 - clamp(st.pAtm / 4, 0, 1) * gh;
          var molecules = '';
          for (var m = 0; m < 14; m++) {
            var mx = 95 + ((m * 37) % Math.max(20, pistonX - 100));
            var my = 90 + ((m * 53) % 100);
            molecules += '<circle cx="' + mx + '" cy="' + my + '" r="3" fill="#dc2626" fill-opacity="0.6"/>';
          }
          return '<svg viewBox="0 0 640 230" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="628" height="218" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            '<rect x="85" y="70" width="250" height="130" fill="#ffffff" stroke="#334155" stroke-width="2.5"/>' +
            molecules +
            '<rect x="' + fmt(pistonX, 1) + '" y="66" width="14" height="138" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>' +
            '<line x1="' + fmt(pistonX + 14, 1) + '" y1="135" x2="350" y2="135" stroke="#475569" stroke-width="4"/>' +
            '<text x="210" y="52" text-anchor="middle" font-size="12" fill="#0f172a" font-weight="bold">等温活塞 V=' + fmt(st.Veff, 1) + ' L</text>' +
            '<text x="400" y="40" font-size="12.5" fill="#0f172a" font-weight="bold">p-V 等温线（双曲线）</text>' +
            '<line x1="' + gx0 + '" y1="' + gy0 + '" x2="' + (gx0 + gw + 10) + '" y2="' + gy0 + '" stroke="#334155" stroke-width="1.5"/>' +
            '<line x1="' + gx0 + '" y1="' + (gy0 + 5) + '" x2="' + gx0 + '" y2="' + (gy0 - gh - 10) + '" stroke="#334155" stroke-width="1.5"/>' +
            '<polyline points="' + iso.join(' ') + '" fill="none" stroke="#1d4ed8" stroke-width="2.2"/>' +
            '<circle cx="' + fmt(px, 1) + '" cy="' + fmt(py, 1) + '" r="5.5" fill="#dc2626"/>' +
            '<text x="400" y="215" font-size="11.5" fill="#475569">p=' + fmt(st.pAtm, 2) + ' atm · T=' + fmt(p.tempK, 0) + ' K · pV=C</text>' +
            '</svg>';
        }
        if (st.mode === 2) {
          var radIn = p.nAngle * Math.PI / 180;
          var ix = 210 - 85 * Math.sin(radIn), iy = 125 + 85 * Math.cos(radIn);
          var reflX = 210 + 85 * Math.sin(radIn), reflY = 125 + 85 * Math.cos(radIn);
          var refrX = 210 + 85 * Math.sin(st.rDeg * Math.PI / 180);
          var refrY = 125 - 85 * Math.cos(st.rDeg * Math.PI / 180);
          var reflOpacity = st.tir ? 1.0 : clamp(0.25 + 0.55 * (p.nAngle / st.critDeg), 0.25, 0.8);
          var grazingHint = st.nearCrit
            ? '<line x1="210" y1="125" x2="310" y2="125" stroke="#b45309" stroke-width="2" stroke-dasharray="4,2"/>'
            : '';
          return '<svg viewBox="0 0 640 230" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="628" height="218" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            '<rect x="45" y="125" width="330" height="90" fill="#dbeafe" fill-opacity="0.55"/>' +
            '<text x="56" y="142" font-size="10.5" fill="#1e3a8a">介质 n=' + fmt(st.nGlass, 2) + '</text>' +
            '<text x="56" y="114" font-size="10.5" fill="#475569">空气 n₀=1.00</text>' +
            '<line x1="45" y1="125" x2="375" y2="125" stroke="#334155" stroke-width="2.2"/>' +
            '<line x1="210" y1="30" x2="210" y2="215" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4,3"/>' +
            '<line x1="' + fmt(ix, 1) + '" y1="' + fmt(iy, 1) + '" x2="210" y2="125" stroke="#dc2626" stroke-width="2.6" marker-end="url(#pa-red-' + uid + ')"/>' +
            (!st.tir ? '<line x1="210" y1="125" x2="' + fmt(refrX, 1) + '" y2="' + fmt(refrY, 1) + '" stroke="#1d4ed8" stroke-width="2.6" marker-end="url(#pa-blue-' + uid + ')"/>' : '') +
            '<line x1="210" y1="125" x2="' + fmt(reflX, 1) + '" y2="' + fmt(reflY, 1) + '" stroke="#15803d" stroke-width="' + (st.tir ? '2.8' : '1.8') + '" stroke-opacity="' + fmt(reflOpacity, 2) + '" marker-end="url(#pa-green-' + uid + ')"/>' +
            grazingHint +
            '<text x="395" y="65" font-size="13" fill="#0f172a" font-weight="bold">光从介质(n=' + fmt(st.nGlass, 2) + ')射向空气</text>' +
            '<text x="395" y="98" font-size="12" fill="#dc2626">临界角 C=' + fmt(st.critDeg, 1) + '°（当前 θ₁=' + fmt(p.nAngle, 0) + '°）</text>' +
            '<text x="395" y="128" font-size="12" fill="#1d4ed8">' + (st.tir ? 'θ₁ ≥ C：折射光消失，发生全反射！' : '连续折射：θ₂=' + fmt(st.rDeg, 1) + '°（伴随部分反射）') + '</text>' +
            '<text x="395" y="158" font-size="11.5" fill="#475569">临界瞬间 θ₂→90°（掠射界面）</text>' +
            '</svg>';
        }
        if (st.mode === 3) {
          var lvX = 90, lvW = 150;
          var levels = '';
          var yFor = function (n) { return 200 - (1 - 1 / (n * n)) * 160; };
          for (var n = 1; n <= 5; n++) {
            var ly = yFor(n);
            var active = n === st.curLevel;
            levels += '<line x1="' + lvX + '" y1="' + fmt(ly, 1) + '" x2="' + (lvX + lvW) + '" y2="' + fmt(ly, 1) + '" stroke="' + (active ? '#dc2626' : '#94a3b8') + '" stroke-width="' + (active ? 3 : 1.5) + '"/>' +
              '<text x="' + (lvX - 8) + '" y="' + fmt(ly + 4, 1) + '" text-anchor="end" font-size="11" fill="#475569">n=' + n + '</text>' +
              '<text x="' + (lvX + lvW + 8) + '" y="' + fmt(ly + 4, 1) + '" font-size="10.5" fill="#64748b">' + fmt(-13.6 / (n * n), 1) + ' eV</text>';
          }
          var eY = yFor(st.curLevel);
          var photonHtml = '';
          if (st.photon === 'in') {
            var phX = 40 + (st.cyc - 0.5) * 2 * 40;
            photonHtml = '<path d="M ' + fmt(phX, 1) + ' ' + fmt(eY, 1) + ' q 6 -8 12 0 q 6 8 12 0" fill="none" stroke="#b45309" stroke-width="2.5" marker-end="url(#pa-amber-' + uid + ')"/>';
          } else if (st.photon === 'out') {
            var phX2 = (lvX + lvW) + (st.cyc - 2.5) * 60;
            photonHtml = '<path d="M ' + fmt(phX2, 1) + ' ' + fmt(yFor(st.n), 1) + ' q 6 -8 12 0 q 6 8 12 0" fill="none" stroke="#15803d" stroke-width="2.5" marker-end="url(#pa-green-' + uid + ')"/>';
          }
          var atomCx = 480, atomCy = 115;
          var orbits = '';
          for (var o = 1; o <= 5; o++) {
            orbits += '<circle cx="' + atomCx + '" cy="' + atomCy + '" r="' + (o * 16) + '" fill="none" stroke="' + (o === st.curLevel ? '#dc2626' : '#cbd5e1') + '" stroke-width="' + (o === st.curLevel ? 2 : 1) + '"/>';
          }
          var eAng = t * 2.4;
          var eR = st.curLevel * 16;
          var ex = atomCx + eR * Math.cos(eAng), ey = atomCy + eR * Math.sin(eAng);
          return '<svg viewBox="0 0 640 230" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="628" height="218" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            levels +
            '<circle cx="' + (lvX + lvW / 2) + '" cy="' + fmt(eY, 1) + '" r="6" fill="#dc2626"/>' +
            photonHtml +
            '<circle cx="' + atomCx + '" cy="' + atomCy + '" r="7" fill="#b45309"/>' +
            orbits +
            '<circle cx="' + fmt(ex, 1) + '" cy="' + fmt(ey, 1) + '" r="5.5" fill="#1d4ed8"/>' +
            '<text x="90" y="30" font-size="12.5" fill="#0f172a" font-weight="bold">玻尔能级（氢原子 Eₙ=-13.6/n² eV）</text>' +
            '<text x="395" y="215" font-size="11.5" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
            '</svg>';
        }
        var pts = [];
        for (var i = 0; i <= 60; i++) {
          var wx = 45 + i * 5.6;
          var wy = 125 - 42 * Math.sin(st.k * wx - st.omega * t);
          pts.push(fmt(wx, 1) + ',' + fmt(wy, 1));
        }
        var vyDir = st.trackVy > 0 ? 1 : -1;
        return '<svg viewBox="0 0 640 230" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="628" height="218" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<line x1="40" y1="125" x2="385" y2="125" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="3,3"/>' +
          '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#1d4ed8" stroke-width="2.6"/>' +
          '<circle cx="' + st.trackX + '" cy="' + fmt(st.trackY, 1) + '" r="7" fill="#dc2626"/>' +
          '<line x1="' + st.trackX + '" y1="' + fmt(st.trackY, 1) + '" x2="' + st.trackX + '" y2="' + fmt(st.trackY + vyDir * 24, 1) + '" stroke="#15803d" stroke-width="2.4" marker-end="url(#pa-green-' + uid + ')"/>' +
          '<text x="395" y="70" font-size="13" fill="#0f172a" font-weight="bold">横波向右传播 (t=' + fmt(t, 1) + ' s)</text>' +
          '<text x="395" y="102" font-size="12" fill="#1d4ed8">• 同侧法：波形右移，上坡下、下坡上</text>' +
          '<text x="395" y="130" font-size="12" fill="#15803d">• 红点质点只上下振动，不随波迁移</text>' +
          '<text x="395" y="158" font-size="12" fill="#b45309">• v = λf = ' + fmt(p.lambda * p.freq / 60, 2) + ' 单位/s</text>' +
          '</svg>';
      }
    },

    /* 13. 弹簧振子（激活！支持 k, m, amp + 兼容 ampA, periodT） */
    'spring-oscillator': {
      label: '弹簧振子简谐运动与能量交换',
      animateKey: 't',
      tMax: 6,
      defaults: { k: 25, m: 1.0, amp: 1.2, t: 0 },
      aliases: { ampA: 'amp' },
      normalizeParams: function (params, raw) {
        if (raw && raw.periodT != null && raw.k == null && raw.m == null) {
          var T = Math.max(0.2, Number(raw.periodT));
          params.m = 1.0;
          params.k = (4 * Math.PI * Math.PI) / (T * T);
        }
      },
      presets: [
        { name: '标准振子 (k=25, m=1)', params: { k: 25, m: 1.0, amp: 1.2, t: 0 } },
        { name: '大质量慢振 (k=16, m=4)', params: { k: 16, m: 4.0, amp: 1.2, t: 0 } },
        { name: '强弹簧大振幅 (k=40, A=1.8)', params: { k: 40, m: 1.0, amp: 1.8, t: 0 } }
      ],
      sliders: [
        { key: 'k', label: '劲度系数 k (N/m)', min: 5, max: 60, step: 1 },
        { key: 'm', label: '振子质量 m (kg)', min: 0.5, max: 5.0, step: 0.5 },
        { key: 'amp', label: '振幅 A (m)', min: 0.4, max: 2.2, step: 0.1 }
      ],
      compute: function (p) {
        var t = Number(p.t || 0);
        var amp = Math.max(0.1, Number(p.amp != null ? p.amp : (p.ampA != null ? p.ampA : 1.2)));
        var m, k, omega, T;
        if (p.periodT != null && p.k == null && p.m == null) {
          T = Math.max(0.2, Number(p.periodT));
          m = 1.0;
          omega = 2 * Math.PI / T;
          k = m * omega * omega;
        } else {
          m = Math.max(0.1, Number(p.m != null ? p.m : 1.0));
          k = Math.max(1.0, Number(p.k != null ? p.k : 25));
          omega = Math.sqrt(k / m);
          T = 2 * Math.PI / omega;
        }
        var x = amp * Math.cos(omega * t);
        var v = -amp * omega * Math.sin(omega * t);
        var F = -k * x;
        var a = F / m;
        var Ek = 0.5 * m * v * v;
        var Ep = 0.5 * k * x * x;
        var Et = 0.5 * k * amp * amp;
        var phase = Math.abs(x) < 0.06 ? '经过平衡位置（F=0，动能最大）' :
          (Math.abs(Math.abs(x) - amp) < 0.06 ? '最大位移处（回复力最大，Ek=0）' : (x > 0 ? '正半周（回复力向左）' : '负半周（回复力向右）'));
        return {
          amp: amp, k: k, m: m, T: T, x: x, v: v, F: F, a: a, omega: omega,
          Ek: Ek, Ep: Ep, Et: Et, phase: phase,
          metrics: [
            { label: '位移 x', val: fmt(x, 2) + ' m' },
            { label: '回复力 F = -kx', val: fmt(F, 2) + ' N' },
            { label: '速度 v', val: fmt(v, 2) + ' m/s' },
            { label: '固有周期 T=2π√(m/k)', val: fmt(T, 2) + ' s' },
            { label: '动能 Ek / 弹性势能 Ep', val: fmt(Ek, 2) + ' / ' + fmt(Ep, 2) + ' J' },
            { label: '总机械能 E (守恒)', val: fmt(Et, 2) + ' J' }
          ],
          energy: { Ek: Ek, Ep: Ep, Et: Et }
        };
      },
      renderSvg: function (p, st, uid) {
        var wallX = 55, eqX = 230, scale = 82 / st.amp;
        var blockX = eqX + st.x * scale;
        var blockW = 42, blockH = 40, blockY = 95;
        var coils = 9, springStart = wallX + 10, springEnd = blockX - blockW / 2;
        var springPts = [springStart + ',' + (blockY + blockH / 2)];
        for (var i = 1; i < coils * 2; i++) {
          var sx = springStart + (springEnd - springStart) * (i / (coils * 2));
          var sy = (blockY + blockH / 2) + (i % 2 === 0 ? -12 : 12);
          springPts.push(fmt(sx, 1) + ',' + sy);
        }
        springPts.push(fmt(springEnd, 1) + ',' + (blockY + blockH / 2));
        /* 回复力箭头 F = -kx */
        var fArrow = '';
        if (Math.abs(st.F) > 0.5) {
          var fLen = clamp(Math.abs(st.F) / (st.k * st.amp) * 55, 14, 55);
          var fx2 = blockX + (st.F > 0 ? fLen : -fLen);
          fArrow = '<line x1="' + fmt(blockX, 1) + '" y1="' + (blockY - 12) + '" x2="' + fmt(fx2, 1) + '" y2="' + (blockY - 12) + '" stroke="#dc2626" stroke-width="2.4" marker-end="url(#pa-red-' + uid + ')"/>' +
            '<text x="' + fmt((blockX + fx2) / 2, 1) + '" y="' + (blockY - 18) + '" text-anchor="middle" font-size="10.5" fill="#dc2626" font-weight="bold">F回</text>';
        }
        /* x-t 图像（右侧） */
        var gx0 = 395, gy0 = 120, gw = 205, gh = 58;
        var spanT = Math.max(4, st.T * 2);
        var curve = [];
        for (var j = 0; j <= 64; j++) {
          var tt = (j / 64) * spanT;
          var xx = gx0 + (tt / spanT) * gw;
          var yy = gy0 - Math.cos(st.omega * tt) * gh;
          curve.push(fmt(xx, 1) + ',' + fmt(yy, 1));
        }
        var tMod = Number(p.t || 0) % spanT;
        var curX = gx0 + (tMod / spanT) * gw;
        var curY = gy0 - Math.cos(st.omega * tMod) * gh;
        var energyHtml = energyBarsSvg(55, 182, 305, [
          { label: '动能 Ek', val: st.Ek, color: '#1d4ed8' },
          { label: '势能 Ep', val: st.Ep, color: '#15803d' }
        ], Math.max(0.01, st.Et), uid);
        return '<svg viewBox="0 0 640 245" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="628" height="232" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<line x1="40" y1="' + (blockY + blockH + 2) + '" x2="365" y2="' + (blockY + blockH + 2) + '" stroke="#334155" stroke-width="2.5"/>' +
          '<rect x="' + wallX + '" y="' + (blockY - 15) + '" width="10" height="' + (blockH + 30) + '" fill="#94a3b8"/>' +
          '<polyline points="' + springPts.join(' ') + '" fill="none" stroke="#475569" stroke-width="2.5"/>' +
          '<line x1="' + eqX + '" y1="' + (blockY - 26) + '" x2="' + eqX + '" y2="' + (blockY + blockH + 12) + '" stroke="#b45309" stroke-width="1.4" stroke-dasharray="3,3"/>' +
          '<text x="' + eqX + '" y="' + (blockY - 32) + '" text-anchor="middle" font-size="10.5" fill="#b45309">平衡位置 O</text>' +
          '<rect x="' + fmt(blockX - blockW / 2, 1) + '" y="' + blockY + '" width="' + blockW + '" height="' + blockH + '" rx="5" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>' +
          '<text x="' + fmt(blockX, 1) + '" y="' + (blockY + 25) + '" text-anchor="middle" font-size="11" fill="#1e3a8a" font-weight="bold">m</text>' +
          fArrow +
          '<text x="55" y="34" font-size="12.5" fill="#0f172a" font-weight="bold">弹簧振子 x=' + fmt(st.x, 2) + ' m · ' + esc(st.phase) + '</text>' +
          '<text x="395" y="42" font-size="12" fill="#0f172a" font-weight="bold">x-t 图像 (T=' + fmt(st.T, 2) + 's)</text>' +
          '<line x1="' + gx0 + '" y1="' + gy0 + '" x2="' + (gx0 + gw + 8) + '" y2="' + gy0 + '" stroke="#94a3b8" stroke-width="1.3"/>' +
          '<polyline points="' + curve.join(' ') + '" fill="none" stroke="#1d4ed8" stroke-width="2"/>' +
          '<circle cx="' + fmt(curX, 1) + '" cy="' + fmt(curY, 1) + '" r="4.5" fill="#dc2626"/>' +
          energyHtml +
          '<text x="395" y="212" font-size="11.5" fill="#475569">T=2π√(m/k) 与振幅无关 · E=½kA²</text>' +
          '</svg>';
      }
    },

    /* ================================================================ *
     * 以下为 8 个全新补建的物理交互模型（MODELS 14..21）
     * ================================================================ */

    /* 14. 卫星轨道与天体运动 (circular / kepler / transfer / binary) */
    'satellite-orbit': {
      label: '万有引力与卫星轨道演化模拟',
      animateKey: 't',
      tMax: 8,
      defaults: { mode: 'circular', r1: 1.2, r2: 2.2, e: 0.55, a: 2.0, dv: 0.4, mRatio: 2.5, t: 0 },
      variantMap: {
        circular: { mode: 'circular' },
        kepler: { mode: 'kepler' },
        transfer: { mode: 'transfer' },
        binary: { mode: 'binary' }
      },
      presets: [
        { name: '双圆轨高低对比', params: { mode: 'circular', r1: 1.2, r2: 2.2, t: 0 }, showIf: function (p) { return p.mode === 'circular'; } },
        { name: '开普勒椭圆等面积扫掠', params: { mode: 'kepler', e: 0.55, a: 2.0, t: 0 }, showIf: function (p) { return p.mode === 'kepler'; } },
        { name: '霍曼变轨椭圆升轨', params: { mode: 'transfer', dv: 0.4, t: 0 }, showIf: function (p) { return p.mode === 'transfer'; } },
        { name: '突破第二宇宙速度逃逸', params: { mode: 'transfer', dv: 0.72, t: 0 }, showIf: function (p) { return p.mode === 'transfer'; } },
        { name: '双星绕质心转动 (2.5:1)', params: { mode: 'binary', mRatio: 2.5, t: 0 }, showIf: function (p) { return p.mode === 'binary'; } }
      ],
      sliders: [
        { key: 'mode', label: '轨道专题', options: [{ val: 'circular', text: '双圆轨对比' }, { val: 'kepler', text: '开普勒椭圆' }, { val: 'transfer', text: '霍曼变轨' }, { val: 'binary', text: '双星系统' }], rebuildOnChange: true, showIf: function (p, rec) { return !(rec && rec.pinnedVariant); } },
        { key: 'r1', label: '内轨半径 r₁ (R地)', min: 1.0, max: 2.4, step: 0.1, showIf: function (p) { return p.mode === 'circular'; } },
        { key: 'r2', label: '外轨半径 r₂ (R地)', min: 1.4, max: 3.6, step: 0.1, showIf: function (p) { return p.mode === 'circular'; } },
        { key: 'e', label: '椭圆偏心率 e', min: 0.1, max: 0.75, step: 0.05, showIf: function (p) { return p.mode === 'kepler'; } },
        { key: 'a', label: '半长轴 a (R地)', min: 1.4, max: 3.2, step: 0.1, showIf: function (p) { return p.mode === 'kepler'; } },
        { key: 'dv', label: '近地点点火加速 Δv 因子', min: 0.05, max: 0.85, step: 0.05, showIf: function (p) { return p.mode === 'transfer'; } },
        { key: 'mRatio', label: '双星质量比 m₁/m₂', min: 0.4, max: 5.0, step: 0.1, showIf: function (p) { return p.mode === 'binary'; } }
      ],
      compute: function (p) {
        var mode = p.mode || 'circular';
        var t = Number(p.t || 0);
        if (mode === 'kepler') {
          var e = clamp(Number(p.e != null ? p.e : 0.55), 0.05, 0.78);
          var a = clamp(Number(p.a != null ? p.a : 2.0), 1.2, 3.5);
          var b = a * Math.sqrt(1 - e * e);
          var c = a * e;
          var T = Math.pow(a, 1.5); /* 单位周期：a=1 -> T=1 */
          var M = ((2 * Math.PI * (t * 0.45)) / T) % (2 * Math.PI);
          var E = M;
          for (var it = 0; it < 6; it++) {
            E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
          }
          var x = a * (Math.cos(E) - e);
          var y = b * Math.sin(E);
          var r = Math.sqrt(x * x + y * y);
          var v = 7.9 * Math.sqrt(Math.max(0.05, 2 / r - 1 / a));
          var vp = 7.9 * Math.sqrt((1 + e) / (a * (1 - e)));
          var va = 7.9 * Math.sqrt((1 - e) / (a * (1 + e)));
          var nearPeri = Math.cos(E) > 0.5;
          var phase = nearPeri ? '靠近近地点：引大速快，扫过短胖扇形' : '靠近远地点：引小速慢，扫过瘦长扇形';
          return {
            mode: 'kepler', e: e, a: a, b: b, c: c, x: x, y: y, r: r, v: v, vp: vp, va: va, T: T,
            phase: phase,
            metrics: [
              { label: '近地点距 / 远地点距', val: fmt(a * (1 - e), 2) + ' / ' + fmt(a * (1 + e), 2) + ' R地' },
              { label: '近远速度比 v_p/v_a', val: fmt(vp / va, 2) + ' (= (1+e)/(1-e))' },
              { label: '当前径距 r / 速率 v', val: fmt(r, 2) + ' R地 / ' + fmt(v, 2) + ' km/s' },
              { label: '开普勒第三定律 a³/T²', val: fmt((a * a * a) / (T * T), 2) + ' (恒定)' }
            ]
          };
        }
        if (mode === 'transfer') {
          var dv = clamp(Number(p.dv != null ? p.dv : 0.4), 0.0, 0.9);
          var v1 = 7.9;
          var vP = 1.0 + dv * 0.65; /* 归一速度：1.0=第一宇宙速度，√2=逃逸 */
          var escaped = vP >= Math.SQRT2 - 0.01;
          var aTr = escaped ? 6.0 : (1.0 / Math.max(0.05, 2.0 - vP * vP));
          var r2 = escaped ? 8.0 : (2 * aTr - 1.0);
          var eTr = escaped ? 1.15 : ((r2 - 1.0) / (r2 + 1.0));
          var vQ = escaped ? 0 : (vP * 1.0 / r2);
          var vCirc2 = escaped ? 0 : (1.0 / Math.sqrt(r2));
          var dv1Km = (vP - 1.0) * v1;
          var dv2Km = escaped ? 0 : (vCirc2 - vQ) * v1;
          var burnT = 1.5;
          var pos = { x: 1, y: 0 }, stageLabel = '';
          if (t < burnT) {
            var ang0 = (t / burnT) * Math.PI * 2;
            pos = { x: Math.cos(ang0), y: Math.sin(ang0) };
            stageLabel = '阶段① 低圆轨匀速运行 (r₁=1.0, v=7.9 km/s)';
          } else if (escaped) {
            var dtE = t - burnT;
            var thE = clamp(dtE * 0.65, 0, 1.85);
            var rE = 1.0 / Math.max(0.15, (1 + eTr * Math.cos(thE)) / (1 + eTr));
            pos = { x: rE * Math.cos(thE), y: rE * Math.sin(thE) };
            stageLabel = '突破第二宇宙速度 (11.2 km/s) → 永久逃逸！';
          } else {
            var fracHalf = clamp((t - burnT) / 4.5, 0, 1);
            var thH = fracHalf * Math.PI;
            var bTr = Math.sqrt(Math.max(0.1, r2));
            pos = { x: aTr * (Math.cos(thH) - eTr), y: bTr * Math.sin(thH) };
            stageLabel = fracHalf < 0.08 ? 'P 点火加速进入霍曼转移椭圆！' : (fracHalf >= 0.99 ? '到达远地点 Q，需再次加速才能圆化入高轨' : '沿半椭圆升轨减速（机械能守恒）');
          }
          return {
            mode: 'transfer', dv: dv, vP: vP, vQ: vQ, vCirc2: vCirc2, escaped: escaped,
            aTr: aTr, r2: r2, eTr: eTr, dv1Km: dv1Km, dv2Km: dv2Km, pos: pos, tBurn: burnT,
            phase: stageLabel,
            metrics: [
              { label: '近地点点火后速率 v_P', val: fmt(vP * v1, 2) + ' km/s' },
              { label: '逃逸门槛 √2 v₁', val: '11.17 km/s (' + (escaped ? '已达标逃逸!' : '未逃逸') + ')' },
              { label: '转移远地点 r₂', val: escaped ? '∞（双曲线逃逸）' : (fmt(r2, 2) + ' R地') },
              { label: 'Q 点与高圆轨差 Δv₂', val: escaped ? '—' : ('+' + fmt(dv2Km, 2) + ' km/s 才能稳圆轨') }
            ]
          };
        }
        if (mode === 'binary') {
          var mRatio = clamp(Number(p.mRatio != null ? p.mRatio : 2.5), 0.3, 5.5);
          var L = 1.0;
          var r1 = L / (1 + mRatio);
          var r2 = L * mRatio / (1 + mRatio);
          var omega = 1.4;
          var ang = omega * t;
          return {
            mode: 'binary', mRatio: mRatio, r1: r1, r2: r2, ang: ang,
            phase: '双星同角速度 ω 绕共同质心 O 匀速圆周',
            metrics: [
              { label: '质量比 m₁ / m₂', val: fmt(mRatio, 2) + ' : 1' },
              { label: '轨道半径比 r₁ / r₂', val: fmt(r1, 2) + ' : ' + fmt(r2, 2) + ' (= m₂/m₁)' },
              { label: '线速度比 v₁ / v₂', val: fmt(r1 / r2, 2) + ' (= r₁/r₂)' },
              { label: '角速度与周期', val: 'ω₁ = ω₂，T₁ = T₂（同周期）' }
            ]
          };
        }

        /* 默认 circular 双圆轨对比 */
        var rr1 = Math.max(0.8, Number(p.r1 != null ? p.r1 : 1.2));
        var rr2 = Math.max(0.8, Number(p.r2 != null ? p.r2 : 2.2));
        var vA = 7.9 / Math.sqrt(rr1), vB = 7.9 / Math.sqrt(rr2);
        var wA = 1.6 / Math.pow(rr1, 1.5), wB = 1.6 / Math.pow(rr2, 1.5);
        var aA = 9.8 / (rr1 * rr1), aB = 9.8 / (rr2 * rr2);
        var TA = 1.4 * Math.pow(rr1, 1.5), TB = 1.4 * Math.pow(rr2, 1.5);
        return {
          mode: 'circular', r1: rr1, r2: rr2, vA: vA, vB: vB, wA: wA, wB: wB,
          aA: aA, aB: aB, TA: TA, TB: TB, angA: wA * t, angB: wB * t,
          phase: rr1 < rr2 ? 'r₁ < r₂：高轨低速大周期（v₂<v₁, T₂>T₁）' : (rr1 > rr2 ? 'r₁ > r₂：低轨高速短周期' : '两星同轨同速'),
          metrics: [
            { label: '线速度 v₁ / v₂', val: fmt(vA, 2) + ' / ' + fmt(vB, 2) + ' km/s' },
            { label: '向心加速度 a₁ / a₂', val: fmt(aA, 2) + ' / ' + fmt(aB, 2) + ' m/s²' },
            { label: '运行周期 T₁ / T₂', val: fmt(TA, 2) + ' / ' + fmt(TB, 2) + ' h' },
            { label: '高轨规律', val: 'r↑ → v↓, ω↓, a↓, T↑' }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        if (st.mode === 'kepler') {
          var fcx = 168, fcy = 126;
          var scaleK = 128 / Math.max(2.0, st.a * (1 + st.e));
          var ellCx = fcx - st.c * scaleK;
          var rxPx = st.a * scaleK, ryPx = st.b * scaleK;
          var sx = fcx + st.x * scaleK, sy = fcy - st.y * scaleK;
          /* 两个相等时间扇形：近地点短胖扇形 vs 远地点瘦长扇形 */
          var p0x = fcx + st.a * (1 - st.e) * scaleK, p0y = fcy;
          var thP = 0.45;
          var p1x = fcx + (st.a * (Math.cos(thP) - st.e)) * scaleK, p1y = fcy - (st.b * Math.sin(thP)) * scaleK;
          var a0x = fcx - st.a * (1 + st.e) * scaleK, a0y = fcy;
          var thA = Math.PI - 0.14;
          var a1x = fcx + (st.a * (Math.cos(thA) - st.e)) * scaleK, a1y = fcy - (st.b * Math.sin(thA)) * scaleK;
          return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="330" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            '<rect x="344" y="6" width="290" height="238" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
            '<polygon points="' + fcx + ',' + fcy + ' ' + fmt(p0x, 1) + ',' + fcy + ' ' + fmt(p1x, 1) + ',' + fmt(p1y, 1) + '" fill="#dbeafe" fill-opacity="0.75"/>' +
            '<polygon points="' + fcx + ',' + fcy + ' ' + fmt(a0x, 1) + ',' + fcy + ' ' + fmt(a1x, 1) + ',' + fmt(a1y, 1) + '" fill="#dcfce7" fill-opacity="0.8"/>' +
            '<ellipse cx="' + fmt(ellCx, 1) + '" cy="' + fcy + '" rx="' + fmt(rxPx, 1) + '" ry="' + fmt(ryPx, 1) + '" fill="none" stroke="#334155" stroke-width="2" stroke-dasharray="5,3"/>' +
            '<circle cx="' + fcx + '" cy="' + fcy + '" r="13" fill="#fbbf24" stroke="#b45309" stroke-width="2"/>' +
            '<text x="' + fcx + '" y="' + (fcy + 4) + '" text-anchor="middle" font-size="10" fill="#78350f" font-weight="bold">M</text>' +
            '<line x1="' + fcx + '" y1="' + fcy + '" x2="' + fmt(sx, 1) + '" y2="' + fmt(sy, 1) + '" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="3,2"/>' +
            '<circle cx="' + fmt(sx, 1) + '" cy="' + fmt(sy, 1) + '" r="6" fill="#dc2626"/>' +
            '<text x="' + fmt(p0x - 6, 1) + '" y="' + (fcy + 16) + '" font-size="10" fill="#1d4ed8">近 S₁</text>' +
            '<text x="' + fmt(a0x + 4, 1) + '" y="' + (fcy + 16) + '" font-size="10" fill="#15803d">远 S₂</text>' +
            '<text x="360" y="42" font-size="13" fill="#0f172a" font-weight="bold">开普勒三大定律</text>' +
            '<text x="360" y="76" font-size="12" fill="#1d4ed8">1. 第一定律：中心天体位于椭圆焦点</text>' +
            '<text x="360" y="106" font-size="12" fill="#15803d">2. 第二定律：等时间扫过面积 S₁ = S₂</text>' +
            '<text x="360" y="136" font-size="12" fill="#dc2626">   ⇒ v_p / v_a = r_a / r_p = ' + fmt(st.vp / st.va, 2) + '</text>' +
            '<text x="360" y="166" font-size="12" fill="#475569">3. 第三定律：a³/T² = k（仅与 M 有关）</text>' +
            '<text x="360" y="202" font-size="11.5" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
            '</svg>';
        }
        if (st.mode === 'transfer') {
          var mcx = 135, mcy = 130;
          var maxR = st.escaped ? 4.5 : Math.max(2.6, st.r2);
          var scT = 175 / maxR;
          var r1px = scT * 1.0;
          var sxT = mcx + st.pos.x * scT, syT = mcy - st.pos.y * scT;
          var transferHtml = '';
          if (st.escaped) {
            var escPts = [];
            for (var ie = 0; ie <= 28; ie++) {
              var th = (ie / 28) * 1.8;
              var rr = 1.0 / Math.max(0.18, (1 + st.eTr * Math.cos(th)) / (1 + st.eTr));
              escPts.push(fmt(mcx + rr * Math.cos(th) * scT, 1) + ',' + fmt(mcy - rr * Math.sin(th) * scT, 1));
            }
            transferHtml = '<polyline points="' + escPts.join(' ') + '" fill="none" stroke="#dc2626" stroke-width="2.4" stroke-dasharray="5,3"/>';
          } else {
            var aPx = st.aTr * scT, bPx = Math.sqrt(Math.max(0.1, st.r2)) * scT;
            var eCx = mcx - st.aTr * st.eTr * scT;
            transferHtml = '<circle cx="' + mcx + '" cy="' + mcy + '" r="' + fmt(st.r2 * scT, 1) + '" fill="none" stroke="#15803d" stroke-width="1.6" stroke-dasharray="4,4"/>' +
              '<ellipse cx="' + fmt(eCx, 1) + '" cy="' + mcy + '" rx="' + fmt(aPx, 1) + '" ry="' + fmt(bPx, 1) + '" fill="none" stroke="#dc2626" stroke-width="2" stroke-dasharray="5,3"/>';
          }
          return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="350" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            '<rect x="364" y="6" width="270" height="238" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
            transferHtml +
            '<circle cx="' + mcx + '" cy="' + mcy + '" r="' + fmt(r1px, 1) + '" fill="none" stroke="#1d4ed8" stroke-width="2"/>' +
            '<circle cx="' + mcx + '" cy="' + mcy + '" r="12" fill="#fbbf24" stroke="#b45309" stroke-width="2"/>' +
            '<circle cx="' + fmt(mcx + r1px, 1) + '" cy="' + mcy + '" r="3.5" fill="#dc2626"/>' +
            '<text x="' + fmt(mcx + r1px + 5, 1) + '" y="' + (mcy + 14) + '" font-size="10.5" fill="#dc2626">P(点火)</text>' +
            (!st.escaped ? '<text x="' + fmt(mcx - st.r2 * scT + 2, 1) + '" y="' + (mcy - 8) + '" font-size="10.5" fill="#15803d">Q</text>' : '') +
            '<circle cx="' + fmt(clamp(sxT, 16, 345), 1) + '" cy="' + fmt(clamp(syT, 16, 232), 1) + '" r="5.5" fill="#1d4ed8"/>' +
            '<text x="380" y="42" font-size="13" fill="#0f172a" font-weight="bold">同点点火变轨物理机制</text>' +
            '<text x="380" y="76" font-size="11.5" fill="#1d4ed8">• P 点加速：v↑ ⇒ 所需 mv²/r &gt; 引力，做离心</text>' +
            '<text x="380" y="106" font-size="11.5" fill="#dc2626">• P 点同位置 a_向 = GM/r₁² 不变！</text>' +
            '<text x="380" y="136" font-size="11.5" fill="#15803d">• v_P ≥ √2 v₁ (11.2km/s) 脱离束缚</text>' +
            '<text x="380" y="166" font-size="11.5" fill="#475569">• 机械能 E_高轨 &gt; E_转移 &gt; E_低轨</text>' +
            '<text x="380" y="200" font-size="11.5" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
            '</svg>';
        }
        if (st.mode === 'binary') {
          var ocx = 175, ocy = 128, spanPx = 115;
          var r1px = st.r1 * spanPx, r2px = st.r2 * spanPx;
          var s1x = ocx + r1px * Math.cos(st.ang), s1y = ocy + r1px * Math.sin(st.ang);
          var s2x = ocx - r2px * Math.cos(st.ang), s2y = ocy - r2px * Math.sin(st.ang);
          return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="335" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            '<rect x="348" y="6" width="286" height="238" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
            '<circle cx="' + ocx + '" cy="' + ocy + '" r="' + fmt(r1px, 1) + '" fill="none" stroke="#1d4ed8" stroke-width="1.5" stroke-dasharray="4,3"/>' +
            '<circle cx="' + ocx + '" cy="' + ocy + '" r="' + fmt(r2px, 1) + '" fill="none" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="4,3"/>' +
            '<line x1="' + fmt(s1x, 1) + '" y1="' + fmt(s1y, 1) + '" x2="' + fmt(s2x, 1) + '" y2="' + fmt(s2y, 1) + '" stroke="#64748b" stroke-width="1.8" stroke-dasharray="3,2"/>' +
            '<circle cx="' + ocx + '" cy="' + ocy + '" r="4" fill="#b45309"/>' +
            '<text x="' + (ocx + 6) + '" y="' + (ocy - 6) + '" font-size="10.5" fill="#b45309">质心 O</text>' +
            '<circle cx="' + fmt(s1x, 1) + '" cy="' + fmt(s1y, 1) + '" r="10" fill="#1d4ed8"/>' +
            '<circle cx="' + fmt(s2x, 1) + '" cy="' + fmt(s2y, 1) + '" r="7" fill="#dc2626"/>' +
            '<text x="' + fmt(s1x + 12, 1) + '" y="' + fmt(s1y, 1) + '" font-size="11" fill="#1d4ed8" font-weight="bold">m₁</text>' +
            '<text x="' + fmt(s2x + 10, 1) + '" y="' + fmt(s2y, 1) + '" font-size="11" fill="#dc2626" font-weight="bold">m₂</text>' +
            '<text x="364" y="42" font-size="13" fill="#0f172a" font-weight="bold">双星系统共同质心模型</text>' +
            '<text x="364" y="76" font-size="12" fill="#1d4ed8">1. 同轴共线共周期：ω₁ = ω₂，T₁ = T₂</text>' +
            '<text x="364" y="106" font-size="12" fill="#15803d">2. 向心力相等：m₁ω²r₁ = m₂ω²r₂ = Gm₁m₂/L²</text>' +
            '<text x="364" y="136" font-size="12" fill="#dc2626">3. 半径质量反比：r₁/r₂ = m₂/m₁ = ' + fmt(1 / st.mRatio, 2) + '</text>' +
            '<text x="364" y="166" font-size="12" fill="#b45309">4. 质量求和：m₁ + m₂ = 4π²L³/(GT²)</text>' +
            '</svg>';
        }

        /* 双圆轨对比 */
        var ccx = 170, ccy = 126;
        var scC = 104 / Math.max(st.r1, st.r2, 2.2);
        var pxR1 = st.r1 * scC, pxR2 = st.r2 * scC;
        var xA = ccx + pxR1 * Math.cos(st.angA), yA = ccy - pxR1 * Math.sin(st.angA);
        var xB = ccx + pxR2 * Math.cos(st.angB), yB = ccy - pxR2 * Math.sin(st.angB);
        return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="328" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<rect x="342" y="6" width="292" height="238" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
          '<circle cx="' + ccx + '" cy="' + ccy + '" r="' + fmt(pxR1, 1) + '" fill="none" stroke="#1d4ed8" stroke-width="1.8" stroke-dasharray="4,3"/>' +
          '<circle cx="' + ccx + '" cy="' + ccy + '" r="' + fmt(pxR2, 1) + '" fill="none" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="4,3"/>' +
          '<circle cx="' + ccx + '" cy="' + ccy + '" r="15" fill="#fbbf24" stroke="#b45309" stroke-width="2"/>' +
          '<text x="' + ccx + '" y="' + (ccy + 4) + '" text-anchor="middle" font-size="11" fill="#78350f" font-weight="bold">M</text>' +
          '<circle cx="' + fmt(xA, 1) + '" cy="' + fmt(yA, 1) + '" r="6" fill="#1d4ed8"/>' +
          '<circle cx="' + fmt(xB, 1) + '" cy="' + fmt(yB, 1) + '" r="6" fill="#dc2626"/>' +
          '<text x="358" y="42" font-size="13" fill="#0f172a" font-weight="bold">环绕天体：高轨低速大周期</text>' +
          '<text x="358" y="76" font-size="12" fill="#1d4ed8">• 线速度 v = √(GM/r)：' + fmt(st.vA, 2) + ' vs ' + fmt(st.vB, 2) + ' km/s</text>' +
          '<text x="358" y="106" font-size="12" fill="#15803d">• 加速度 a = GM/r²：' + fmt(st.aA, 2) + ' vs ' + fmt(st.aB, 2) + ' m/s²</text>' +
          '<text x="358" y="136" font-size="12" fill="#dc2626">• 周期 T = 2π√(r³/GM)：' + fmt(st.TA, 2) + ' vs ' + fmt(st.TB, 2) + ' h</text>' +
          '<text x="358" y="176" font-size="12" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
          '</svg>';
      }
    },

    /* 15. 闭合电路与电学实验 (ui / power / dynamic / divider) */
    'dc-circuit': {
      label: '恒定电流闭合电路与电学实验模拟',
      defaults: { mode: 'ui', E: 6.0, r: 1.5, R: 4.5, slider: 50, Rload: 10, Rslide: 10 },
      variantMap: {
        ui: { mode: 'ui' },
        power: { mode: 'power' },
        dynamic: { mode: 'dynamic' },
        divider: { mode: 'divider' }
      },
      presets: [
        { name: '电源外特性 U-I 直线', params: { mode: 'ui', E: 6.0, r: 1.5, R: 4.5 }, showIf: function (p) { return p.mode === 'ui'; } },
        { name: '最大输出功率临界 (R=r)', params: { mode: 'power', E: 6.0, r: 2.0, R: 2.0 }, showIf: function (p) { return p.mode === 'power'; } },
        { name: '滑片右移联动多电表', params: { mode: 'dynamic', E: 6.0, r: 1.0, R: 4.0, slider: 75 }, showIf: function (p) { return p.mode === 'dynamic'; } },
        { name: '分压 vs 限流调节范围对比', params: { mode: 'divider', E: 6.0, Rload: 10, Rslide: 10, slider: 50 }, showIf: function (p) { return p.mode === 'divider'; } }
      ],
      sliders: [
        { key: 'mode', label: '电路专题', options: [{ val: 'ui', text: 'U-I 外特性' }, { val: 'power', text: '输出功率极值' }, { val: 'dynamic', text: '动态滑片电表' }, { val: 'divider', text: '分压 vs 限流' }], rebuildOnChange: true, showIf: function (p, rec) { return !(rec && rec.pinnedVariant); } },
        { key: 'E', label: '电源电动势 E (V)', min: 2.0, max: 12.0, step: 0.5 },
        { key: 'r', label: '电源内阻 r (Ω)', min: 0.5, max: 4.0, step: 0.1, showIf: function (p) { return p.mode !== 'divider'; } },
        { key: 'R', label: '外/定值电阻 R (Ω)', min: 0.5, max: 12.0, step: 0.5, showIf: function (p) { return p.mode !== 'divider'; } },
        { key: 'Rload', label: '待测负载 Rx (Ω)', min: 2, max: 30, step: 1, showIf: function (p) { return p.mode === 'divider'; } },
        { key: 'Rslide', label: '滑变总阻 R₀ (Ω)', min: 2, max: 40, step: 1, showIf: function (p) { return p.mode === 'divider'; } },
        { key: 'slider', label: '滑片位置 (%)', min: 0, max: 100, step: 2, showIf: function (p) { return p.mode === 'dynamic' || p.mode === 'divider'; } }
      ],
      compute: function (p) {
        var mode = p.mode || 'ui';
        var E = Math.max(0.5, Number(p.E || 6.0));
        var r = Math.max(0.1, Number(p.r || 1.5));
        var R = Math.max(0.2, Number(p.R || 4.5));

        if (mode === 'power') {
          var I = E / (R + r);
          var Ptot = E * I;
          var Pout = I * I * R;
          var Pin = I * I * r;
          var Pmax = (E * E) / (4 * r);
          var eta = (R / (R + r)) * 100;
          var atMax = Math.abs(R - r) <= 0.15;
          return {
            mode: 'power', E: E, r: r, R: R, I: I, Ptot: Ptot, Pout: Pout, Pin: Pin, Pmax: Pmax, eta: eta,
            phase: atMax ? 'R = r：电源输出功率达极大值 P_max（效率 50%）' : (R < r ? 'R < r：P出 随 R 增大而增大' : 'R > r：P出 随 R 增大而减小，效率继续升高'),
            metrics: [
              { label: '输出功率 P出 = I²R', val: fmt(Pout, 2) + ' W' },
              { label: '最大输出功率 P_max=E²/4r', val: fmt(Pmax, 2) + ' W (R=' + fmt(r, 1) + 'Ω)' },
              { label: '电源效率 η = R/(R+r)', val: fmt(eta, 1) + ' %' },
              { label: '干路电流 I = E/(R+r)', val: fmt(I, 2) + ' A' }
            ]
          };
        }

        if (mode === 'dynamic') {
          var sl = clamp(Number(p.slider != null ? p.slider : 50), 2, 100);
          var Rvar = 1.0 + (sl / 100) * 14.0;
          var Rfix = 6.0;
          var Rpar = (Rfix * Rvar) / (Rfix + Rvar);
          var Rext = R + Rpar;
          var Itot = E / (Rext + r);
          var Uterm = E - Itot * r;
          var Upar = Itot * Rpar;
          var Ivar = Upar / Rvar;
          var Ifix = Upar / Rfix;
          /* 与参考滑片 50% 相比的变化量检验 |ΔU/ΔI| = r */
          var RvarRef = 1.0 + 0.5 * 14.0;
          var RparRef = (Rfix * RvarRef) / (Rfix + RvarRef);
          var ItotRef = E / (R + RparRef + r);
          var UtermRef = E - ItotRef * r;
          var dU = Uterm - UtermRef, dI = Itot - ItotRef;
          var ratio = Math.abs(dI) > 1e-4 ? Math.abs(dU / dI) : r;
          return {
            mode: 'dynamic', E: E, r: r, R: R, slider: sl, Rvar: Rvar, Rpar: Rpar,
            Itot: Itot, Uterm: Uterm, Upar: Upar, Ivar: Ivar, Ifix: Ifix, ratio: ratio,
            phase: sl > 50 ? '滑阻增大 → R总↑ → I总↓ → U路↑，并联支路 U并↑' : (sl < 50 ? '滑阻减小 → R总↓ → I总↑ → U路↓，并联支路 U并↓' : '参考基准位置 (滑片 50%)'),
            metrics: [
              { label: '干路电流 A₁ = I总', val: fmt(Itot, 2) + ' A' },
              { label: '路端电压 V₁ = E - I总r', val: fmt(Uterm, 2) + ' V' },
              { label: '并联电压 V₂ / 支路电流 A₂', val: fmt(Upar, 2) + ' V / ' + fmt(Ivar, 2) + ' A' },
              { label: '|ΔU₁ / ΔI总| 验证', val: fmt(ratio, 2) + ' Ω (= r)' }
            ]
          };
        }

        if (mode === 'divider') {
          var Rx = Math.max(1, Number(p.Rload != null ? p.Rload : 10));
          var R0 = Math.max(1, Number(p.Rslide != null ? p.Rslide : 10));
          var x = clamp(Number(p.slider != null ? p.slider : 50) / 100, 0, 1);
          /* 限流接法：滑片从左到右接入电阻 (1-x)*R0 */
          var RlimSeries = (1 - x) * R0;
          var Ulim = E * (Rx / (Rx + RlimSeries));
          var Ilim = Ulim / Rx;
          var UlimMin = E * (Rx / (Rx + R0));
          /* 分压接法：并联部分 x*R0 // Rx，串联部分 (1-x)*R0 */
          var Udiv;
          if (x <= 1e-6) Udiv = 0;
          else if (x >= 1 - 1e-6) Udiv = E;
          else {
            var Rbot = x * R0;
            var RparDiv = (Rbot * Rx) / (Rbot + Rx);
            var Rtop = (1 - x) * R0;
            Udiv = E * (RparDiv / (RparDiv + Rtop));
          }
          var Idiv = Udiv / Rx;
          return {
            mode: 'divider', E: E, Rx: Rx, R0: R0, x: x,
            Ulim: Ulim, Ilim: Ilim, UlimMin: UlimMin, Udiv: Udiv, Idiv: Idiv,
            phase: '分压可调 [0, ' + fmt(E, 1) + 'V]，限流可调 [' + fmt(UlimMin, 2) + ', ' + fmt(E, 1) + 'V]',
            metrics: [
              { label: '分压接法输出 U分', val: fmt(Udiv, 2) + ' V (范围 0~' + fmt(E, 1) + 'V)' },
              { label: '限流接法输出 U限', val: fmt(Ulim, 2) + ' V (最低 ' + fmt(UlimMin, 2) + 'V)' },
              { label: '负载电流 I分 / I限', val: fmt(Idiv, 2) + ' / ' + fmt(Ilim, 2) + ' A' },
              { label: '选法判据', val: R0 < Rx ? 'R₀<Rx 推荐分压（限流调节太窄）' : '零起点测伏安必用分压' }
            ]
          };
        }

        /* 默认 ui 模式 */
        var Iui = E / (R + r);
        var Uui = Iui * R;
        var Uin = Iui * r;
        var Ishort = E / r;
        return {
          mode: 'ui', E: E, r: r, R: R, I: Iui, U: Uui, Uin: Uin, Ishort: Ishort,
          phase: '闭合电路 U = E - Ir（外特性直线）',
          metrics: [
            { label: '干路电流 I = E/(R+r)', val: fmt(Iui, 2) + ' A' },
            { label: '路端电压 U = E - Ir', val: fmt(Uui, 2) + ' V' },
            { label: '内压降 U内 = Ir', val: fmt(Uin, 2) + ' V' },
            { label: '短路电流 I短 = E/r', val: fmt(Ishort, 2) + ' A' }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        if (st.mode === 'power') {
          var gx0 = 365, gy0 = 205, gw = 235, gh = 140;
          var maxR = Math.max(12, st.r * 4);
          var xR = function (rr) { return gx0 + (clamp(rr, 0, maxR) / maxR) * gw; };
          var yP = function (pp) { return gy0 - (clamp(pp, 0, st.Pmax * 1.15) / (st.Pmax * 1.15)) * gh; };
          var ptsP = [], ptsEta = [];
          for (var i = 0; i <= 50; i++) {
            var rr = (i / 50) * maxR;
            var pp = (st.E * st.E * rr) / ((rr + st.r) * (rr + st.r));
            var ee = rr / (rr + st.r);
            ptsP.push(fmt(xR(rr), 1) + ',' + fmt(yP(pp), 1));
            ptsEta.push(fmt(xR(rr), 1) + ',' + fmt(gy0 - ee * gh, 1));
          }
          var barE = energyBarsSvg(24, 175, 285, [
            { label: 'P出', val: st.Pout, color: '#1d4ed8' },
            { label: 'P内', val: st.Pin, color: '#dc2626' }
          ], Math.max(0.1, st.Ptot), uid);
          return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="322" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            '<rect x="336" y="6" width="298" height="238" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
            '<text x="20" y="34" font-size="12.5" fill="#0f172a" font-weight="bold">电源三大功率关系</text>' +
            '<text x="20" y="66" font-size="12" fill="#0f172a">• 总功率 P总 = EI = ' + fmt(st.Ptot, 2) + ' W</text>' +
            '<text x="20" y="94" font-size="12" fill="#1d4ed8">• 输出功率 P出 = I²R = ' + fmt(st.Pout, 2) + ' W</text>' +
            '<text x="20" y="122" font-size="12" fill="#dc2626">• 内耗功率 P内 = I²r = ' + fmt(st.Pin, 2) + ' W</text>' +
            '<text x="20" y="148" font-size="12" fill="#15803d" font-weight="bold">• 效率 η = ' + fmt(st.eta, 1) + ' %</text>' +
            barE +
            '<text x="352" y="28" font-size="12" fill="#0f172a" font-weight="bold">P出-R 曲线（蓝）与效率 η（绿虚）</text>' +
            '<line x1="' + gx0 + '" y1="' + gy0 + '" x2="' + (gx0 + gw + 12) + '" y2="' + gy0 + '" stroke="#334155" stroke-width="1.6" marker-end="url(#pa-slate-' + uid + ')"/>' +
            '<line x1="' + gx0 + '" y1="' + (gy0 + 8) + '" x2="' + gx0 + '" y2="' + (gy0 - gh - 12) + '" stroke="#334155" stroke-width="1.6" marker-end="url(#pa-slate-' + uid + ')"/>' +
            '<polyline points="' + ptsEta.join(' ') + '" fill="none" stroke="#15803d" stroke-width="1.6" stroke-dasharray="4,3"/>' +
            '<polyline points="' + ptsP.join(' ') + '" fill="none" stroke="#1d4ed8" stroke-width="2.5"/>' +
            '<line x1="' + fmt(xR(st.r), 1) + '" y1="' + gy0 + '" x2="' + fmt(xR(st.r), 1) + '" y2="' + fmt(yP(st.Pmax), 1) + '" stroke="#b45309" stroke-width="1.4" stroke-dasharray="3,2"/>' +
            '<text x="' + fmt(xR(st.r), 1) + '" y="' + (gy0 + 15) + '" text-anchor="middle" font-size="10.5" fill="#b45309">R=r</text>' +
            '<circle cx="' + fmt(xR(st.R), 1) + '" cy="' + fmt(yP(st.Pout), 1) + '" r="5" fill="#dc2626"/>' +
            '</svg>';
        }
        if (st.mode === 'dynamic') {
          return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="334" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            '<rect x="348" y="6" width="286" height="238" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
            '<text x="20" y="28" font-size="12" fill="#0f172a" font-weight="bold">混联动态电路 (滑片=' + fmt(st.slider, 0) + '%)</text>' +
            '<rect x="45" y="75" width="245" height="120" fill="none" stroke="#334155" stroke-width="2"/>' +
            '<rect x="35" y="112" width="20" height="44" fill="#fee2e2" stroke="#dc2626" stroke-width="1.8"/>' +
            '<text x="45" y="138" text-anchor="middle" font-size="10.5" fill="#dc2626" font-weight="bold">E,r</text>' +
            '<rect x="92" y="65" width="44" height="20" fill="#ffffff" stroke="#1d4ed8" stroke-width="1.8"/>' +
            '<text x="114" y="79" text-anchor="middle" font-size="10" fill="#1d4ed8">R₁</text>' +
            '<circle cx="170" cy="75" r="12" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.8"/>' +
            '<text x="170" y="79" text-anchor="middle" font-size="10" fill="#1e3a8a" font-weight="bold">A₁</text>' +
            '<rect x="208" y="62" width="60" height="26" fill="#fef3c7" stroke="#b45309" stroke-width="1.5"/>' +
            '<text x="238" y="79" text-anchor="middle" font-size="10" fill="#b45309">R滑//6Ω</text>' +
            '<circle cx="290" cy="135" r="14" fill="#dcfce7" stroke="#15803d" stroke-width="1.8"/>' +
            '<text x="290" y="139" text-anchor="middle" font-size="10" fill="#15803d" font-weight="bold">V₁</text>' +
            '<text x="364" y="42" font-size="13" fill="#0f172a" font-weight="bold">电表实时读数与程序法验证</text>' +
            '<text x="364" y="76" font-size="12" fill="#1d4ed8">• 干路电流 A₁ = ' + fmt(st.Itot, 2) + ' A</text>' +
            '<text x="364" y="106" font-size="12" fill="#15803d">• 路端电压 V₁ = ' + fmt(st.Uterm, 2) + ' V</text>' +
            '<text x="364" y="136" font-size="12" fill="#b45309">• 并联电压 V₂ = ' + fmt(st.Upar, 2) + ' V (A₂=' + fmt(st.Ivar, 2) + 'A)</text>' +
            '<text x="364" y="166" font-size="12" fill="#dc2626">• 规律：|ΔU₁ / ΔI总| = r = ' + fmt(st.ratio, 2) + ' Ω</text>' +
            '<text x="364" y="202" font-size="11.5" fill="#475569" font-weight="bold">' + esc(st.phase) + '</text>' +
            '</svg>';
        }
        if (st.mode === 'divider') {
          var gx1 = 365, gy1 = 205, gw1 = 235, gh1 = 140;
          var xS = function (xx) { return gx1 + xx * gw1; };
          var yU = function (uu) { return gy1 - clamp(uu / st.E, 0, 1) * gh1; };
          var ptsDiv = [], ptsLim = [];
          for (var j = 0; j <= 40; j++) {
            var xx = j / 40;
            var ul = st.E * (st.Rx / (st.Rx + (1 - xx) * st.R0));
            var ud = xx <= 1e-6 ? 0 : (xx >= 1 - 1e-6 ? st.E : st.E * ((xx * st.R0 * st.Rx / (xx * st.R0 + st.Rx)) / ((xx * st.R0 * st.Rx / (xx * st.R0 + st.Rx)) + (1 - xx) * st.R0)));
            ptsLim.push(fmt(xS(xx), 1) + ',' + fmt(yU(ul), 1));
            ptsDiv.push(fmt(xS(xx), 1) + ',' + fmt(yU(ud), 1));
          }
          return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="322" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            '<rect x="336" y="6" width="298" height="238" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
            '<text x="20" y="34" font-size="12.5" fill="#0f172a" font-weight="bold">分压接法 vs 限流接法调节范围</text>' +
            '<rect x="20" y="54" width="290" height="72" rx="6" fill="#eff6ff" stroke="#1d4ed8"/>' +
            '<text x="32" y="78" font-size="12" fill="#1d4ed8" font-weight="bold">分压接法：U_x = ' + fmt(st.Udiv, 2) + ' V</text>' +
            '<text x="32" y="102" font-size="11.5" fill="#334155">调节区间：[0, ' + fmt(st.E, 1) + ' V]（可从零起调）</text>' +
            '<rect x="20" y="142" width="290" height="72" rx="6" fill="#fef2f2" stroke="#dc2626"/>' +
            '<text x="32" y="166" font-size="12" fill="#dc2626" font-weight="bold">限流接法：U_x = ' + fmt(st.Ulim, 2) + ' V</text>' +
            '<text x="32" y="190" font-size="11.5" fill="#334155">调节区间：[' + fmt(st.UlimMin, 2) + ', ' + fmt(st.E, 1) + ' V]（非零下限）</text>' +
            '<text x="352" y="28" font-size="12" fill="#0f172a" font-weight="bold">U_x-滑片曲线：分压(蓝) vs 限流(红)</text>' +
            '<line x1="' + gx1 + '" y1="' + gy1 + '" x2="' + (gx1 + gw1 + 10) + '" y2="' + gy1 + '" stroke="#334155" stroke-width="1.6"/>' +
            '<line x1="' + gx1 + '" y1="' + (gy1 + 8) + '" x2="' + gx1 + '" y2="' + (gy1 - gh1 - 10) + '" stroke="#334155" stroke-width="1.6"/>' +
            '<polyline points="' + ptsDiv.join(' ') + '" fill="none" stroke="#1d4ed8" stroke-width="2.5"/>' +
            '<polyline points="' + ptsLim.join(' ') + '" fill="none" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="5,3"/>' +
            '<circle cx="' + fmt(xS(st.x), 1) + '" cy="' + fmt(yU(st.Udiv), 1) + '" r="4.5" fill="#1d4ed8"/>' +
            '<circle cx="' + fmt(xS(st.x), 1) + '" cy="' + fmt(yU(st.Ulim), 1) + '" r="4.5" fill="#dc2626"/>' +
            '</svg>';
        }

        /* 默认 ui 模式 */
        var gx0 = 365, gy0 = 205, gw = 235, gh = 140;
        var maxI = st.Ishort * 1.12;
        var maxU = st.E * 1.15;
        var xI = function (ii) { return gx0 + (clamp(ii, 0, maxI) / maxI) * gw; };
        var yU2 = function (uu) { return gy0 - (clamp(uu, 0, maxU) / maxU) * gh; };
        return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="322" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<rect x="336" y="6" width="298" height="238" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
          '<text x="20" y="28" font-size="12" fill="#0f172a" font-weight="bold">闭合电路欧姆定律 E = U外 + U内</text>' +
          '<rect x="62" y="72" width="205" height="105" fill="none" stroke="#334155" stroke-width="2.2"/>' +
          '<rect x="46" y="104" width="32" height="42" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>' +
          '<text x="62" y="129" text-anchor="middle" font-size="11" fill="#dc2626" font-weight="bold">E,r</text>' +
          '<rect x="249" y="104" width="32" height="42" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>' +
          '<text x="265" y="129" text-anchor="middle" font-size="11" fill="#1e3a8a" font-weight="bold">R</text>' +
          '<text x="164" y="62" text-anchor="middle" font-size="11.5" fill="#15803d" font-weight="bold">I = ' + fmt(st.I, 2) + ' A</text>' +
          '<text x="20" y="210" font-size="12" fill="#1d4ed8">外电压 U外 = ' + fmt(st.U, 2) + ' V · 内压降 U内 = ' + fmt(st.Uin, 2) + ' V</text>' +
          '<text x="352" y="28" font-size="12" fill="#0f172a" font-weight="bold">电源外特性 U-I 直线 (截距 E, 斜率 -r)</text>' +
          '<line x1="' + gx0 + '" y1="' + gy0 + '" x2="' + (gx0 + gw + 12) + '" y2="' + gy0 + '" stroke="#334155" stroke-width="1.6" marker-end="url(#pa-slate-' + uid + ')"/>' +
          '<line x1="' + gx0 + '" y1="' + (gy0 + 8) + '" x2="' + gx0 + '" y2="' + (gy0 - gh - 12) + '" stroke="#334155" stroke-width="1.6" marker-end="url(#pa-slate-' + uid + ')"/>' +
          '<line x1="' + xI(0) + '" y1="' + fmt(yU2(st.E), 1) + '" x2="' + fmt(xI(st.Ishort), 1) + '" y2="' + gy0 + '" stroke="#1d4ed8" stroke-width="2.5"/>' +
          '<circle cx="' + fmt(xI(st.I), 1) + '" cy="' + fmt(yU2(st.U), 1) + '" r="5" fill="#dc2626"/>' +
          '<text x="' + (gx0 - 6) + '" y="' + fmt(yU2(st.E) + 4, 1) + '" text-anchor="end" font-size="10.5" fill="#dc2626">E=' + fmt(st.E, 1) + '</text>' +
          '<text x="' + fmt(xI(st.Ishort), 1) + '" y="' + (gy0 + 15) + '" text-anchor="middle" font-size="10.5" fill="#1d4ed8">I短=' + fmt(st.Ishort, 1) + '</text>' +
          '</svg>';
      }
    },

    /* 16. 小船渡河（最短时间 vs 矢量圆最短航程，含 vBoat < vWater 切线演示） */
    'river-boat': {
      label: '小船渡河与速度矢量圆判据模拟',
      animateKey: 't',
      tMax: 6,
      defaults: { vBoat: 5, vWater: 4, theta: 90, width: 120, mode: 'time', t: 0 },
      presets: [
        { name: '最短时间渡河 (θ=90°)', params: { vBoat: 5, vWater: 4, theta: 90, width: 120, mode: 'time', t: 0 } },
        { name: '最短航程直达对岸 (v船>v水)', params: { vBoat: 5, vWater: 3, theta: 127, width: 120, mode: 'path', t: 0 } },
        { name: '矢量圆切线最短位移 (v船<v水)', params: { vBoat: 3, vWater: 5, theta: 127, width: 120, mode: 'path', t: 0 } }
      ],
      sliders: [
        { key: 'mode', label: '渡河目标', options: [{ val: 'time', text: '最短时间' }, { val: 'path', text: '最短航程(矢量圆)' }, { val: 'custom', text: '自由调船头角 θ' }], rebuildOnChange: true },
        { key: 'vBoat', label: '静水船速 v船 (m/s)', min: 1.5, max: 10, step: 0.5 },
        { key: 'vWater', label: '水流速度 v水 (m/s)', min: 0.5, max: 10, step: 0.5 },
        { key: 'theta', label: '船头与下游夹角 θ (°)', min: 30, max: 155, step: 1, showIf: function (p) { return p.mode === 'custom'; } },
        { key: 'width', label: '河宽 d (m)', min: 60, max: 200, step: 10 }
      ],
      compute: function (p) {
        var vB = Math.max(0.5, Number(p.vBoat || 5));
        var vW = Math.max(0, Number(p.vWater || 4));
        var width = Math.max(20, Number(p.width || 120));
        var mode = p.mode === 'shortest-path' ? 'path' : (p.mode || 'time');
        var thetaEff = Number(p.theta != null ? p.theta : 90);
        if (mode === 'time') {
          thetaEff = 90;
        } else if (mode === 'path') {
          if (vB > vW) {
            thetaEff = Math.acos(clamp(-vW / vB, -1, 1)) * 180 / Math.PI;
          } else {
            thetaEff = Math.acos(clamp(-vB / Math.max(0.01, vW), -1, 1)) * 180 / Math.PI;
          }
        }
        var thRad = thetaEff * Math.PI / 180;
        var vx = vW + vB * Math.cos(thRad);
        var vy = Math.max(0.1, vB * Math.sin(thRad));
        var vNet = Math.sqrt(vx * vx + vy * vy);
        var tCross = width / vy;
        var drift = vx * tCross;
        var pathLen = Math.sqrt(width * width + drift * drift);
        var frac = clamp(Number(p.t || 0) / 5.0, 0, 1);
        var xNow = drift * frac, yNow = width * frac;
        var phase;
        if (mode === 'time') phase = '最短时间模式：船头垂岸 (t_min = d / v船)';
        else if (mode === 'path') phase = vB > vW ? 'v船 > v水：合速度垂岸，最短航程 s=d' : 'v船 ≤ v水：矢量圆切线，v船 ⊥ v合 时航程最短！';
        else phase = '合成渡河中（下游漂移 x = ' + fmt(drift, 1) + ' m）';
        return {
          mode: mode, vB: vB, vW: vW, width: width, thetaEff: thetaEff,
          vx: vx, vy: vy, vNet: vNet, tCross: tCross, drift: drift, pathLen: pathLen,
          xNow: xNow, yNow: yNow, frac: frac, phase: phase,
          metrics: [
            { label: '合速度大小 v合', val: fmt(vNet, 2) + ' m/s' },
            { label: '船头角 θ (下游为 0°)', val: fmt(thetaEff, 1) + '°' },
            { label: '渡河时间 t = d/v⊥', val: fmt(tCross, 2) + ' s' },
            { label: '实际航程 s / 漂移 x', val: fmt(pathLen, 1) + ' m / ' + fmt(drift, 1) + ' m' }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        var bankTop = 58, bankBot = 212, riverH = bankBot - bankTop;
        var startX = 120, startY = bankBot;
        var scaleM = riverH / st.width;
        var endX = clamp(startX + st.drift * scaleM, 30, 315);
        var curX = clamp(startX + st.xNow * scaleM, 30, 315);
        var curY = startY - st.yNow * scaleM;
        /* 右图：速度矢量圆 */
        var vcx = 445, vcy = 175, vSc = 15;
        var wx2 = vcx + st.vW * vSc;
        var netX = vcx + st.vx * vSc, netY = vcy - st.vy * vSc;
        var rCircle = st.vB * vSc;
        return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="328" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<rect x="342" y="6" width="292" height="238" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
          '<rect x="14" y="' + bankTop + '" width="312" height="' + riverH + '" fill="#e0f2fe" fill-opacity="0.6"/>' +
          '<line x1="14" y1="' + bankTop + '" x2="326" y2="' + bankTop + '" stroke="#1d4ed8" stroke-width="2.5"/>' +
          '<line x1="14" y1="' + bankBot + '" x2="326" y2="' + bankBot + '" stroke="#1d4ed8" stroke-width="2.5"/>' +
          '<line x1="36" y1="135" x2="96" y2="135" stroke="#0284c7" stroke-width="2" stroke-dasharray="4,3" marker-end="url(#pa-blue-' + uid + ')"/>' +
          '<text x="66" y="126" text-anchor="middle" font-size="11" fill="#0284c7">v水=' + fmt(st.vW, 1) + '</text>' +
          '<line x1="' + startX + '" y1="' + startY + '" x2="' + fmt(endX, 1) + '" y2="' + bankTop + '" stroke="#15803d" stroke-width="2" stroke-dasharray="5,3"/>' +
          '<line x1="' + startX + '" y1="' + startY + '" x2="' + fmt(curX, 1) + '" y2="' + fmt(curY, 1) + '" stroke="#15803d" stroke-width="2.8"/>' +
          '<circle cx="' + fmt(curX, 1) + '" cy="' + fmt(curY, 1) + '" r="6" fill="#dc2626"/>' +
          '<text x="20" y="34" font-size="12" fill="#0f172a" font-weight="bold">渡河轨迹 (河宽 ' + fmt(st.width, 0) + 'm)</text>' +
          '<text x="20" y="234" font-size="11" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
          '<text x="356" y="34" font-size="12" fill="#0f172a" font-weight="bold">速度矢量圆图解 (以 v水 末端为圆心)</text>' +
          '<circle cx="' + fmt(wx2, 1) + '" cy="' + vcy + '" r="' + fmt(rCircle, 1) + '" fill="none" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="4,3"/>' +
          '<line x1="' + vcx + '" y1="' + vcy + '" x2="' + fmt(wx2, 1) + '" y2="' + vcy + '" stroke="#1d4ed8" stroke-width="2.4" marker-end="url(#pa-blue-' + uid + ')"/>' +
          '<line x1="' + fmt(wx2, 1) + '" y1="' + vcy + '" x2="' + fmt(netX, 1) + '" y2="' + fmt(netY, 1) + '" stroke="#dc2626" stroke-width="2.4" marker-end="url(#pa-red-' + uid + ')"/>' +
          '<line x1="' + vcx + '" y1="' + vcy + '" x2="' + fmt(netX, 1) + '" y2="' + fmt(netY, 1) + '" stroke="#15803d" stroke-width="2.8" marker-end="url(#pa-green-' + uid + ')"/>' +
          '<text x="' + fmt((vcx + wx2) / 2, 1) + '" y="' + (vcy + 16) + '" text-anchor="middle" font-size="10.5" fill="#1d4ed8">v水</text>' +
          '<text x="' + fmt((wx2 + netX) / 2 + 12, 1) + '" y="' + fmt((vcy + netY) / 2, 1) + '" font-size="10.5" fill="#dc2626">v船</text>' +
          '<text x="' + fmt((vcx + netX) / 2 - 14, 1) + '" y="' + fmt((vcy + netY) / 2, 1) + '" font-size="10.5" fill="#15803d">v合</text>' +
          '</svg>';
      }
    },

    /* 17. 示波管：先加速后类平抛偏转（证明 q/m 相消与中点射出） */
    'efield-deflection': {
      label: '示波管先加速后偏转（中点射出与比荷相消）',
      animateKey: 't',
      tMax: 5,
      defaults: { U1: 400, U2: 120, L: 8, d: 4, D: 10, t: 0 },
      presets: [
        { name: '标准示波管偏转', params: { U1: 400, U2: 120, L: 8, d: 4, D: 10, t: 0 } },
        { name: '提高加速电压 U₁ (偏转减小)', params: { U1: 700, U2: 120, L: 8, d: 4, D: 10, t: 0 } },
        { name: '高压打板临界', params: { U1: 200, U2: 200, L: 10, d: 3.5, D: 10, t: 0 } }
      ],
      sliders: [
        { key: 'U1', label: '加速电压 U₁ (V)', min: 150, max: 800, step: 50 },
        { key: 'U2', label: '偏转电压 U₂ (V)', min: 20, max: 280, step: 10 },
        { key: 'L', label: '极板长度 L (cm)', min: 4, max: 12, step: 0.5 },
        { key: 'd', label: '极板间距 d (cm)', min: 2.0, max: 8.0, step: 0.5 },
        { key: 'D', label: '极板到荧光屏 D (cm)', min: 4, max: 16, step: 1 }
      ],
      compute: function (p) {
        var U1 = Math.max(50, Number(p.U1 || 400));
        var U2 = Math.max(0, Number(p.U2 || 120));
        var L = Math.max(1, Number(p.L || 8));
        var d = Math.max(1, Number(p.d || 4));
        var D = Math.max(0, Number(p.D || 10));
        var yExit = (U2 * L * L) / (4 * U1 * d);
        var tanTheta = (U2 * L) / (2 * U1 * d);
        var hitsPlate = yExit > d / 2;
        var xHit = hitsPlate && U2 > 0 ? Math.sqrt((2 * U1 * d * d) / U2) : L;
        var Yscreen = hitsPlate ? (d / 2) : (yExit + D * tanTheta);
        var t = Number(p.t || 0);
        var curXcm = 0, curYcm = 0, stage = '';
        if (t < 1.2) {
          curXcm = -4 * (1 - Math.pow(t / 1.2, 2));
          curYcm = 0;
          stage = '第一段：在 U₁ 中由静止匀加速到 v₀';
        } else if (t < 3.2) {
          var f2 = (t - 1.2) / 2.0;
          var xMaxIn = hitsPlate ? xHit : L;
          curXcm = f2 * xMaxIn;
          curYcm = (U2 * curXcm * curXcm) / (4 * U1 * d);
          stage = hitsPlate && f2 > 0.95 ? '偏转过大，粒子打在极板上！' : '第二段：极板间类平抛偏转（加速度 a=qU₂/md）';
        } else if (!hitsPlate) {
          var f3 = clamp((t - 3.2) / 1.8, 0, 1);
          curXcm = L + f3 * D;
          curYcm = yExit + f3 * D * tanTheta;
          stage = f3 >= 0.98 ? '击中荧光屏 Y = ' + fmt(Yscreen, 2) + ' cm（q/m 完全相消）' : '第三段：离开极板匀速直线飞向荧光屏';
        } else {
          curXcm = xHit; curYcm = d / 2;
          stage = '已撞击极板（未能射出）';
        }
        return {
          U1: U1, U2: U2, L: L, d: d, D: D, yExit: yExit, tanTheta: tanTheta,
          hitsPlate: hitsPlate, xHit: xHit, Yscreen: Yscreen,
          curXcm: curXcm, curYcm: curYcm, phase: stage,
          metrics: [
            { label: '出射偏转 y₁ = U₂L²/(4U₁d)', val: hitsPlate ? '打板' : (fmt(yExit, 2) + ' cm') },
            { label: '偏转角正切 tanθ', val: fmt(tanTheta, 3) },
            { label: '荧光屏总侧移 Y', val: hitsPlate ? '打板未达屏' : (fmt(Yscreen, 2) + ' cm') },
            { label: '几何定点与比荷', val: '反延长线交 (L/2, 0)，Y 与 q/m 无关' }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        var accX0 = 42, plateX0 = 135, cy = 128;
        var scX = 13.5, scY = 18;
        var plateLenPx = st.L * scX;
        var plateGapHalfPx = clamp((st.d / 2) * scY, 16, 68);
        var plateX1 = plateX0 + plateLenPx;
        var screenX = clamp(plateX1 + st.D * scX, plateX1 + 40, 600);
        var realScX = (screenX - plateX1) / Math.max(1, st.D);
        var toSvgX = function (xcm) {
          if (xcm < 0) return plateX0 + (xcm / 4) * (plateX0 - accX0);
          if (xcm <= st.L) return plateX0 + xcm * scX;
          return plateX1 + (xcm - st.L) * realScX;
        };
        var toSvgY = function (ycm) { return cy - ycm * scY; }; /* 向上偏转 (+y) */
        var paraPts = [];
        var xLimit = st.hitsPlate ? st.xHit : st.L;
        for (var i = 0; i <= 20; i++) {
          var xc = xLimit * (i / 20);
          var yc = (st.U2 * xc * xc) / (4 * st.U1 * st.d);
          paraPts.push(fmt(toSvgX(xc), 1) + ',' + fmt(toSvgY(yc), 1));
        }
        var midPlateX = toSvgX(st.L / 2);
        var exitSvgX = toSvgX(st.L), exitSvgY = toSvgY(st.yExit);
        var scrSvgY = toSvgY(st.Yscreen);
        var ballSvgX = toSvgX(st.curXcm), ballSvgY = toSvgY(st.curYcm);
        return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="628" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<rect x="' + accX0 + '" y="95" width="8" height="66" fill="#94a3b8"/>' +
          '<rect x="' + (plateX0 - 16) + '" y="95" width="8" height="26" fill="#94a3b8"/>' +
          '<rect x="' + (plateX0 - 16) + '" y="135" width="8" height="26" fill="#94a3b8"/>' +
          '<text x="' + ((accX0 + plateX0) / 2 - 8) + '" y="86" text-anchor="middle" font-size="11" fill="#1d4ed8">加速 U₁=' + fmt(st.U1, 0) + 'V</text>' +
          '<rect x="' + plateX0 + '" y="' + fmt(cy - plateGapHalfPx - 8, 1) + '" width="' + fmt(plateLenPx, 1) + '" height="8" fill="#dc2626"/>' +
          '<rect x="' + plateX0 + '" y="' + fmt(cy + plateGapHalfPx, 1) + '" width="' + fmt(plateLenPx, 1) + '" height="8" fill="#1d4ed8"/>' +
          '<line x1="' + accX0 + '" y1="' + cy + '" x2="' + fmt(screenX, 1) + '" y2="' + cy + '" stroke="#94a3b8" stroke-width="1.3" stroke-dasharray="3,3"/>' +
          '<line x1="' + fmt(screenX, 1) + '" y1="36" x2="' + fmt(screenX, 1) + '" y2="215" stroke="#334155" stroke-width="4"/>' +
          '<text x="' + fmt(screenX, 1) + '" y="28" text-anchor="middle" font-size="11" fill="#334155">荧光屏</text>' +
          '<polyline points="' + paraPts.join(' ') + '" fill="none" stroke="#1d4ed8" stroke-width="2.4"/>' +
          (!st.hitsPlate ? '<line x1="' + fmt(midPlateX, 1) + '" y1="' + cy + '" x2="' + fmt(exitSvgX, 1) + '" y2="' + fmt(exitSvgY, 1) + '" stroke="#b45309" stroke-width="1.4" stroke-dasharray="4,3"/>' +
            '<line x1="' + fmt(exitSvgX, 1) + '" y1="' + fmt(exitSvgY, 1) + '" x2="' + fmt(screenX, 1) + '" y2="' + fmt(clamp(scrSvgY, 32, 218), 1) + '" stroke="#1d4ed8" stroke-width="2.4"/>' +
            '<circle cx="' + fmt(midPlateX, 1) + '" cy="' + cy + '" r="3.5" fill="#b45309"/>' +
            '<text x="' + fmt(midPlateX, 1) + '" y="' + (cy + 16) + '" text-anchor="middle" font-size="10.5" fill="#b45309">L/2</text>' : '') +
          '<circle cx="' + fmt(ballSvgX, 1) + '" cy="' + fmt(clamp(ballSvgY, 30, 220), 1) + '" r="5.5" fill="#dc2626"/>' +
          '<text x="20" y="232" font-size="11.5" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
          '</svg>';
      }
    },

    /* 18. 单摆与 T²-L 斜率测 g（含漏加小球半径对比） */
    'simple-pendulum': {
      label: '单摆简谐运动与 T²-L 图像测重力加速度',
      animateKey: 't',
      tMax: 6,
      defaults: { mode: 'period', L: 1.0, g: 9.8, theta0: 8, missRadius: 0, t: 0 },
      variantMap: {
        period: { mode: 'period', missRadius: 0 },
        lab: { mode: 'lab', missRadius: 1 }
      },
      presets: [
        { name: '标准秒摆 (L=1.0m, g=9.8)', params: { L: 1.0, g: 9.8, theta0: 8, missRadius: 0, t: 0 } },
        { name: '漏加球半径 T²-l 图像截距', params: { L: 1.0, g: 9.8, theta0: 5, missRadius: 1, t: 0 } },
        { name: '月球低重力对比 (g=1.6)', params: { L: 1.0, g: 1.6, theta0: 8, missRadius: 0, t: 0 } }
      ],
      sliders: [
        { key: 'L', label: '真实摆长 L (m)', min: 0.4, max: 2.0, step: 0.05 },
        { key: 'g', label: '重力加速度 g (m/s²)', min: 1.6, max: 14.0, step: 0.1 },
        { key: 'theta0', label: '最大摆角 θ₀ (°)', min: 2, max: 15, step: 1 },
        { key: 'missRadius', label: '摆长记法', options: [{ val: 0, text: '正确：L = 线长+r' }, { val: 1, text: '漏加球半径：仅记线长' }] }
      ],
      compute: function (p) {
        var L = Math.max(0.2, Number(p.L || 1.0));
        var g = Math.max(1.0, Number(p.g || 9.8));
        var theta0 = clamp(Number(p.theta0 || 8), 2, 15);
        var miss = Math.round(p.missRadius || 0) === 1;
        var rBall = 0.05;
        var T = 2 * Math.PI * Math.sqrt(L / g);
        var omega = 2 * Math.PI / T;
        var t = Number(p.t || 0);
        var th0Rad = theta0 * Math.PI / 180;
        var th = th0Rad * Math.cos(omega * t);
        var dth = -th0Rad * omega * Math.sin(omega * t);
        var v = L * dth;
        var fRestore = -g * Math.sin(th); /* 单位质量回复力 */
        var tension = g * Math.cos(th) + L * dth * dth;
        var slope = (4 * Math.PI * Math.PI) / g;
        var interceptT2 = miss ? (slope * rBall) : 0;
        return {
          L: L, g: g, theta0: theta0, miss: miss, rBall: rBall, T: T, omega: omega,
          th: th, v: v, fRestore: fRestore, tension: tension, slope: slope, interceptT2: interceptT2,
          phase: miss ? '漏加球半径：T²-l 图像纵截距 > 0，但斜率 k=4π²/g 不变！' : '正确摆长：T²-L 图像严格过原点',
          metrics: [
            { label: '单摆周期 T = 2π√(L/g)', val: fmt(T, 3) + ' s' },
            { label: '当前偏角 θ', val: fmt(th * 180 / Math.PI, 1) + '°' },
            { label: '回复力切向分力 F回/m', val: fmt(fRestore, 2) + ' N/kg' },
            { label: '摆线拉力 T绳/m', val: fmt(tension, 2) + ' N/kg' },
            { label: 'T²-L 斜率测 g', val: 'k=' + fmt(slope, 2) + ' ⇒ g测=' + fmt(g, 2) + ' m/s²' }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        var pivX = 165, pivY = 44;
        var lPx = clamp(st.L * 78, 52, 150);
        /* 为了在画布清晰展示 2°~15° 摆动，视觉角放大 2.5 倍 */
        var visTh = st.th * 2.5;
        var bx = pivX + lPx * Math.sin(visTh);
        var by = pivY + lPx * Math.cos(visTh);
        var mgLen = 34;
        var fRetPx = clamp(Math.abs(st.fRestore) * 16, 0, 38);
        var tx = Math.cos(visTh) * (st.fRestore >= 0 ? 1 : -1);
        var ty = -Math.sin(visTh) * (st.fRestore >= 0 ? 1 : -1);
        var gx0 = 370, gy0 = 205, gw = 230, gh = 145;
        var maxL = 2.2, maxT2 = (4 * Math.PI * Math.PI / st.g) * (maxL + 0.1);
        var xL = function (ll) { return gx0 + (clamp(ll, 0, maxL) / maxL) * gw; };
        var yT2 = function (t2) { return gy0 - (clamp(t2, 0, maxT2) / maxT2) * gh; };
        var trueEndT2 = st.slope * 2.0;
        var missStartT2 = st.slope * st.rBall;
        var missEndT2 = st.slope * (2.0 + st.rBall);
        var curT2 = st.T * st.T;
        var curXPlot = st.miss ? Math.max(0, st.L - st.rBall) : st.L;
        return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="328" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<rect x="342" y="6" width="292" height="238" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
          '<line x1="95" y1="' + pivY + '" x2="235" y2="' + pivY + '" stroke="#334155" stroke-width="4"/>' +
          '<line x1="' + pivX + '" y1="' + pivY + '" x2="' + pivX + '" y2="' + (pivY + lPx + 22) + '" stroke="#94a3b8" stroke-width="1.3" stroke-dasharray="3,3"/>' +
          '<line x1="' + pivX + '" y1="' + pivY + '" x2="' + fmt(bx, 1) + '" y2="' + fmt(by, 1) + '" stroke="#334155" stroke-width="2"/>' +
          '<circle cx="' + fmt(bx, 1) + '" cy="' + fmt(by, 1) + '" r="10" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>' +
          '<line x1="' + fmt(bx, 1) + '" y1="' + fmt(by, 1) + '" x2="' + fmt(bx, 1) + '" y2="' + fmt(by + mgLen, 1) + '" stroke="#dc2626" stroke-width="2" marker-end="url(#pa-red-' + uid + ')"/>' +
          '<line x1="' + fmt(bx, 1) + '" y1="' + fmt(by, 1) + '" x2="' + fmt(bx - 36 * Math.sin(visTh), 1) + '" y2="' + fmt(by - 36 * Math.cos(visTh), 1) + '" stroke="#15803d" stroke-width="2" marker-end="url(#pa-green-' + uid + ')"/>' +
          (fRetPx > 4 ? '<line x1="' + fmt(bx, 1) + '" y1="' + fmt(by, 1) + '" x2="' + fmt(bx + tx * fRetPx, 1) + '" y2="' + fmt(by + ty * fRetPx, 1) + '" stroke="#b45309" stroke-width="2.2" marker-end="url(#pa-amber-' + uid + ')"/>' : '') +
          '<text x="20" y="28" font-size="12" fill="#0f172a" font-weight="bold">单摆回复力 F回 = -(mg/L)x</text>' +
          '<text x="358" y="28" font-size="12" fill="#0f172a" font-weight="bold">T²-L 图像斜率测 g (k=4π²/g)</text>' +
          '<line x1="' + gx0 + '" y1="' + gy0 + '" x2="' + (gx0 + gw + 10) + '" y2="' + gy0 + '" stroke="#334155" stroke-width="1.6"/>' +
          '<line x1="' + gx0 + '" y1="' + (gy0 + 8) + '" x2="' + gx0 + '" y2="' + (gy0 - gh - 10) + '" stroke="#334155" stroke-width="1.6"/>' +
          '<line x1="' + xL(0) + '" y1="' + gy0 + '" x2="' + fmt(xL(2.0), 1) + '" y2="' + fmt(yT2(trueEndT2), 1) + '" stroke="#1d4ed8" stroke-width="2.3"/>' +
          (st.miss ? '<line x1="' + xL(0) + '" y1="' + fmt(yT2(missStartT2), 1) + '" x2="' + fmt(xL(2.0), 1) + '" y2="' + fmt(yT2(missEndT2), 1) + '" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="5,3"/>' +
            '<text x="' + (gx0 + 8) + '" y="' + fmt(yT2(missStartT2) - 8, 1) + '" font-size="10" fill="#dc2626">纵截距>0</text>' : '') +
          '<circle cx="' + fmt(xL(curXPlot), 1) + '" cy="' + fmt(yT2(curT2), 1) + '" r="5" fill="#dc2626"/>' +
          '<text x="358" y="232" font-size="11" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
          '</svg>';
      }
    },

    /* 19. 波动图像与振动图像双画布联动 */
    'wave-vibration-link': {
      label: '波动图像 (y-x) 与质点振动图像 (y-t) 联动',
      animateKey: 't',
      tMax: 6,
      defaults: { lam: 4.0, T: 2.0, dir: 1, xP: 1.0, t: 0 },
      presets: [
        { name: '波沿 +x 传播 (x_P=1.0m)', params: { lam: 4.0, T: 2.0, dir: 1, xP: 1.0, t: 0 } },
        { name: '波沿 -x 传播 (x_P=1.0m)', params: { lam: 4.0, T: 2.0, dir: -1, xP: 1.0, t: 0 } },
        { name: '半波长反相质点 (x_P=3.0m)', params: { lam: 4.0, T: 2.0, dir: 1, xP: 3.0, t: 0 } }
      ],
      sliders: [
        { key: 'lam', label: '波长 λ (m)', min: 2.0, max: 8.0, step: 0.5 },
        { key: 'T', label: '周期 T (s)', min: 1.0, max: 4.0, step: 0.2 },
        { key: 'dir', label: '波传播方向', options: [{ val: 1, text: '沿 +x 向右传播' }, { val: -1, text: '沿 -x 向左传播' }] },
        { key: 'xP', label: '选中质点 x_P (m)', min: 0.0, max: 10.0, step: 0.2 }
      ],
      compute: function (p) {
        var lam = Math.max(1.0, Number(p.lam || 4.0));
        var T = Math.max(0.5, Number(p.T || 2.0));
        var dir = Number(p.dir) < 0 ? -1 : 1;
        var xP = clamp(Number(p.xP != null ? p.xP : 1.0), 0, 10);
        var t = Number(p.t || 0);
        var omega = 2 * Math.PI / T;
        var k = 2 * Math.PI / lam;
        var phaseAng = omega * t - dir * k * xP;
        var yP = Math.sin(phaseAng);
        var vyP = omega * Math.cos(phaseAng);
        var dydx = -dir * k * Math.cos(phaseAng);
        var slopeDir = dir * dydx; /* 沿传播方向的坡度：>0 上坡；<0 下坡 */
        var slopeText;
        if (Math.abs(vyP) < 0.1 * omega) slopeText = '处于波峰/波谷（v_y ≈ 0）';
        else if (slopeDir > 0) slopeText = '上坡 → 质点向下振动 (v_y < 0)';
        else slopeText = '下坡 → 质点向上振动 (v_y > 0)';
        return {
          lam: lam, T: T, dir: dir, xP: xP, t: t, omega: omega, k: k,
          yP: yP, vyP: vyP, vWave: lam / T, slopeText: slopeText, phase: slopeText,
          metrics: [
            { label: '波速 v = λ / T', val: fmt(lam / T, 2) + ' m/s (' + (dir > 0 ? '+x' : '-x') + ')' },
            { label: '质点 x_P 位移 y', val: fmt(yP, 2) + ' A' },
            { label: '上下坡法判定', val: slopeText },
            { label: 'y-t 切线斜率', val: (vyP >= 0 ? '正（向上）' : '负（向下）') }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        /* 上下双画布联动：上 y-x (y=8..178)，下 y-t (y=192..362) */
        var x0 = 64, w = 530;
        var yMid1 = 104, ampPx = 48;
        var xMax = 10.0, tMax = 6.0;
        var toX1 = function (xx) { return x0 + (xx / xMax) * w; };
        var toY1 = function (yy) { return yMid1 - yy * ampPx; };
        var wavePts = [];
        for (var i = 0; i <= 80; i++) {
          var xx = (i / 80) * xMax;
          var yy = Math.sin(st.omega * st.t - st.dir * st.k * xx);
          wavePts.push(fmt(toX1(xx), 1) + ',' + fmt(toY1(yy), 1));
        }
        var pSvgX = toX1(st.xP), pSvgY = toY1(st.yP);
        var vyArrow = '';
        if (Math.abs(st.vyP) > 0.08 * st.omega) {
          var vySign = st.vyP > 0 ? -1 : 1; /* 屏幕 y 向下 */
          vyArrow = '<line x1="' + fmt(pSvgX, 1) + '" y1="' + fmt(pSvgY, 1) + '" x2="' + fmt(pSvgX, 1) + '" y2="' + fmt(pSvgY + vySign * 30, 1) + '" stroke="#15803d" stroke-width="2.6" marker-end="url(#pa-green-' + uid + ')"/>';
        }
        var dirArrowX0 = st.dir > 0 ? 485 : 555, dirArrowX1 = st.dir > 0 ? 555 : 485;

        /* 下画布 y-t */
        var yMid2 = 286;
        var toX2 = function (tt) { return x0 + (tt / tMax) * w; };
        var toY2 = function (yy) { return yMid2 - yy * ampPx; };
        var vibPts = [];
        for (var j = 0; j <= 80; j++) {
          var tt = (j / 80) * tMax;
          var yv = Math.sin(st.omega * tt - st.dir * st.k * st.xP);
          vibPts.push(fmt(toX2(tt), 1) + ',' + fmt(toY2(yv), 1));
        }
        var tSvgX = toX2(st.t), tSvgY = toY2(st.yP);
        return '<svg viewBox="0 0 640 374" class="phy-model-svg phy-dual-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="628" height="174" rx="8" fill="#f8fafc" stroke="#cbd5e1"/>' +
          '<rect x="6" y="192" width="628" height="176" rx="8" fill="#ffffff" stroke="#cbd5e1"/>' +
          '<text x="20" y="28" font-size="12.5" fill="#0f172a" font-weight="bold">【上画布 · 波动图像 y-x】 t=' + fmt(st.t, 2) + ' s 瞬时波形</text>' +
          '<line x1="' + dirArrowX0 + '" y1="24" x2="' + dirArrowX1 + '" y2="24" stroke="#b45309" stroke-width="2.4" marker-end="url(#pa-amber-' + uid + ')"/>' +
          '<text x="565" y="28" font-size="11" fill="#b45309" font-weight="bold">' + (st.dir > 0 ? '+x 传播' : '-x 传播') + '</text>' +
          '<line x1="' + x0 + '" y1="' + yMid1 + '" x2="' + (x0 + w + 14) + '" y2="' + yMid1 + '" stroke="#334155" stroke-width="1.5" marker-end="url(#pa-slate-' + uid + ')"/>' +
          '<line x1="' + x0 + '" y1="' + (yMid1 + 58) + '" x2="' + x0 + '" y2="' + (yMid1 - 62) + '" stroke="#334155" stroke-width="1.5" marker-end="url(#pa-slate-' + uid + ')"/>' +
          '<text x="' + (x0 + w + 10) + '" y="' + (yMid1 + 14) + '" font-size="11" fill="#334155">x/m</text>' +
          '<text x="' + (x0 - 12) + '" y="' + (yMid1 - 54) + '" font-size="11" fill="#334155">y</text>' +
          '<line x1="' + fmt(pSvgX, 1) + '" y1="' + (yMid1 - 56) + '" x2="' + fmt(pSvgX, 1) + '" y2="' + (yMid1 + 56) + '" stroke="#dc2626" stroke-width="1.3" stroke-dasharray="3,2"/>' +
          '<polyline points="' + wavePts.join(' ') + '" fill="none" stroke="#1d4ed8" stroke-width="2.6"/>' +
          vyArrow +
          '<circle cx="' + fmt(pSvgX, 1) + '" cy="' + fmt(pSvgY, 1) + '" r="6.5" fill="#dc2626"/>' +
          '<text x="' + fmt(pSvgX + 8, 1) + '" y="' + fmt(pSvgY - 8, 1) + '" font-size="11" fill="#dc2626" font-weight="bold">P(x=' + fmt(st.xP, 1) + ')</text>' +
          '<text x="20" y="214" font-size="12.5" fill="#0f172a" font-weight="bold">【下画布 · 质点振动图像 y-t】 质点 x_P=' + fmt(st.xP, 1) + ' m 的全程振动</text>' +
          '<text x="385" y="214" font-size="11.5" fill="#15803d" font-weight="bold">' + esc(st.slopeText) + '</text>' +
          '<line x1="' + x0 + '" y1="' + yMid2 + '" x2="' + (x0 + w + 14) + '" y2="' + yMid2 + '" stroke="#334155" stroke-width="1.5" marker-end="url(#pa-slate-' + uid + ')"/>' +
          '<line x1="' + x0 + '" y1="' + (yMid2 + 58) + '" x2="' + x0 + '" y2="' + (yMid2 - 62) + '" stroke="#334155" stroke-width="1.5" marker-end="url(#pa-slate-' + uid + ')"/>' +
          '<text x="' + (x0 + w + 10) + '" y="' + (yMid2 + 14) + '" font-size="11" fill="#334155">t/s</text>' +
          '<text x="' + (x0 - 12) + '" y="' + (yMid2 - 54) + '" font-size="11" fill="#334155">y</text>' +
          '<polyline points="' + vibPts.join(' ') + '" fill="none" stroke="#15803d" stroke-width="2.5"/>' +
          '<line x1="' + fmt(tSvgX, 1) + '" y1="' + (yMid2 - 56) + '" x2="' + fmt(tSvgX, 1) + '" y2="' + (yMid2 + 56) + '" stroke="#b45309" stroke-width="1.4" stroke-dasharray="3,2"/>' +
          '<circle cx="' + fmt(tSvgX, 1) + '" cy="' + fmt(tSvgY, 1) + '" r="6" fill="#dc2626"/>' +
          '<text x="20" y="358" font-size="11" fill="#475569">“一看二找三斜率”：两图同一时刻 t 纵坐标 y 严格相等，y-t 切线斜率 = 质点速度 v_y</text>' +
          '</svg>';
      }
    },

    /* 20. 光电效应 I-U 曲线与 Ek_max-ν 方程图像 */
    'photoelectric-effect': {
      label: '光电效应与爱因斯坦光电方程模拟',
      animateKey: 't',
      tMax: 4,
      defaults: { mode: 'iu', intensity: 60, nu: 8.0, Uak: 2.0, W0: 2.2, t: 0 },
      variantMap: {
        iu: { mode: 'iu' },
        ek: { mode: 'ek' }
      },
      presets: [
        { name: '钠阴极 (W₀=2.2eV) 正向饱和', params: { mode: 'iu', intensity: 60, nu: 8.0, Uak: 3.0, W0: 2.2, t: 0 }, showIf: function (p) { return p.mode === 'iu'; } },
        { name: '反向遏止电压临界 (U_AK = -Uc)', params: { mode: 'iu', intensity: 60, nu: 8.0, Uak: -1.11, W0: 2.2, t: 0 }, showIf: function (p) { return p.mode === 'iu'; } },
        { name: '低于截止频率 (无光电流)', params: { mode: 'iu', intensity: 100, nu: 4.5, Uak: 4.0, W0: 2.2, t: 0 }, showIf: function (p) { return p.mode === 'iu'; } },
        { name: '金属钠 W₀=2.2eV', params: { mode: 'ek', nu: 8.5, W0: 2.2, t: 0 }, showIf: function (p) { return p.mode === 'ek'; } },
        { name: '金属锌 W₀=3.3eV（平行右移）', params: { mode: 'ek', nu: 9.5, W0: 3.3, t: 0 }, showIf: function (p) { return p.mode === 'ek'; } }
      ],
      sliders: [
        { key: 'mode', label: '图像专题', options: [{ val: 'iu', text: 'I-U 光电流曲线' }, { val: 'ek', text: 'Ek_max-ν 图像' }], rebuildOnChange: true, showIf: function (p, rec) { return !(rec && rec.pinnedVariant); } },
        { key: 'intensity', label: '光照强度 I (%)', min: 10, max: 100, step: 10, showIf: function (p) { return p.mode === 'iu'; } },
        { key: 'nu', label: '入射光频率 ν (×10¹⁴Hz)', min: 3.0, max: 12.0, step: 0.2 },
        { key: 'Uak', label: '极板电压 U_AK (V)', min: -4.0, max: 6.0, step: 0.1, showIf: function (p) { return p.mode === 'iu'; } },
        { key: 'W0', label: '阴极逸出功 W₀ (eV)', min: 1.8, max: 4.5, step: 0.1 }
      ],
      compute: function (p) {
        var hEv = 0.4136; /* h = 4.136e-15 eV·s, nu in 1e14 Hz */
        var nu = Number(p.nu || 8.0);
        var W0 = Number(p.W0 || 2.2);
        var Uak = Number(p.Uak != null ? p.Uak : 2.0);
        var inten = Number(p.intensity || 60);
        var hNu = hEv * nu;
        var emits = hNu > W0;
        var nuC = W0 / hEv;
        var EkMax = emits ? (hNu - W0) : 0;
        var Uc = EkMax;
        var Isat = emits ? (inten * 0.1) : 0; /* mA */
        var Icur = 0;
        if (emits && Uak > -Uc) {
          Icur = Isat * (1 - Math.exp(-(Uak + Uc) / Math.max(0.35, 0.7 + 0.3 * Uc)));
        }
        var phase;
        if (!emits) phase = 'ν < ν_c：光强再大也无光电子逸出（I=0）';
        else if (Uak <= -Uc) phase = 'U_AK ≤ -Uc：全部光电子被遏止，光电流 I=0';
        else if (Uak >= 2.5) phase = '达到饱和光电流 I_m（只由光强决定）';
        else phase = '产生光电子并向阳极加速/减速运动';
        return {
          mode: p.mode || 'iu', hEv: hEv, nu: nu, W0: W0, Uak: Uak, inten: inten,
          hNu: hNu, emits: emits, nuC: nuC, EkMax: EkMax, Uc: Uc, Isat: Isat, Icur: Icur,
          phase: phase,
          metrics: [
            { label: '光子能量 hν / 逸出功 W₀', val: fmt(hNu, 2) + ' / ' + fmt(W0, 2) + ' eV' },
            { label: '极限频率 ν_c = W₀/h', val: fmt(nuC, 2) + ' ×10¹⁴Hz' },
            { label: '最大初动能 Ek_max', val: fmt(EkMax, 2) + ' eV' },
            { label: '遏止电压 Uc = Ek_max/e', val: fmt(Uc, 2) + ' V' },
            { label: '当前光电流 I', val: fmt(Icur, 2) + ' mA' }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        if (st.mode === 'ek') {
          var gx0 = 90, gy0 = 175, gw = 460, gh = 135;
          var maxNu = 13.0, minEk = -4.8, maxEk = 4.5;
          var xN = function (nn) { return gx0 + (nn / maxNu) * gw; };
          var yE = function (ee) { return gy0 - ((ee - 0) / maxEk) * 90; };
          var zeroY = gy0 - 38; /* 留出负半轴截距 -W0 */
          var yE2 = function (ee) { return zeroY - (ee / maxEk) * 105; };
          var xStart1 = st.nuC, yEnd1 = st.hEv * 12.5 - st.W0;
          var refW0 = Math.abs(st.W0 - 2.2) < 0.3 ? 3.5 : 2.2;
          var refNuC = refW0 / st.hEv, refEnd = st.hEv * 12.5 - refW0;
          return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
            '<rect x="6" y="6" width="628" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
            '<text x="24" y="28" font-size="12.5" fill="#0f172a" font-weight="bold">爱因斯坦光电方程：Ek_max = hν - W₀（斜率恒等于普朗克常量 h）</text>' +
            '<line x1="' + gx0 + '" y1="' + zeroY + '" x2="' + (gx0 + gw + 18) + '" y2="' + zeroY + '" stroke="#334155" stroke-width="1.7" marker-end="url(#pa-slate-' + uid + ')"/>' +
            '<line x1="' + gx0 + '" y1="226" x2="' + gx0 + '" y2="40" stroke="#334155" stroke-width="1.7" marker-end="url(#pa-slate-' + uid + ')"/>' +
            '<line x1="' + xN(0) + '" y1="' + fmt(yE2(-refW0), 1) + '" x2="' + fmt(xN(refNuC), 1) + '" y2="' + zeroY + '" stroke="#94a3b8" stroke-width="1.3" stroke-dasharray="4,3"/>' +
            '<line x1="' + fmt(xN(refNuC), 1) + '" y1="' + zeroY + '" x2="' + fmt(xN(12.5), 1) + '" y2="' + fmt(yE2(refEnd), 1) + '" stroke="#94a3b8" stroke-width="1.8"/>' +
            '<line x1="' + xN(0) + '" y1="' + fmt(yE2(-st.W0), 1) + '" x2="' + fmt(xN(st.nuC), 1) + '" y2="' + zeroY + '" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="4,3"/>' +
            '<line x1="' + fmt(xN(st.nuC), 1) + '" y1="' + zeroY + '" x2="' + fmt(xN(12.5), 1) + '" y2="' + fmt(yE2(yEnd1), 1) + '" stroke="#1d4ed8" stroke-width="2.8"/>' +
            '<circle cx="' + fmt(xN(st.nu), 1) + '" cy="' + fmt(yE2(st.emits ? st.EkMax : 0), 1) + '" r="5.5" fill="#dc2626"/>' +
            '<text x="' + (gx0 - 8) + '" y="' + fmt(yE2(-st.W0) + 4, 1) + '" text-anchor="end" font-size="10.5" fill="#dc2626">-W₀=' + fmt(-st.W0, 1) + '</text>' +
            '<text x="' + fmt(xN(st.nuC), 1) + '" y="' + (zeroY + 14) + '" text-anchor="middle" font-size="10.5" fill="#1d4ed8">ν_c=' + fmt(st.nuC, 1) + '</text>' +
            '<text x="' + (gx0 + gw + 10) + '" y="' + (zeroY + 14) + '" font-size="11" fill="#334155">ν</text>' +
            '<text x="' + (gx0 - 10) + '" y="48" font-size="11" fill="#334155">Ek</text>' +
            '<text x="330" y="218" font-size="11.5" fill="#15803d">所有金属直线严格平行（斜率=h），换金属仅平移 ν_c 与 -W₀</text>' +
            '</svg>';
        }

        /* 模式 iu：光电管实物动画 + I-U 曲线 */
        var tubeCx = 165, tubeCy = 128;
        var t = Number(p.t || 0);
        var eDots = '';
        if (st.emits) {
          var count = Math.max(2, Math.round(st.inten / 20));
          for (var i = 0; i < count; i++) {
            var frac = ((t * 0.9 + i / count) % 1);
            var ex;
            if (st.Uak <= -st.Uc) {
              /* 反向截止：飞到中途折返 */
              var turn = 0.6 * (st.EkMax / Math.max(0.2, Math.abs(st.Uak)));
              var dFrac = frac < 0.5 ? frac * 2 * turn : (1 - frac) * 2 * turn;
              ex = 98 + clamp(dFrac, 0, 0.8) * 140;
            } else {
              ex = 98 + frac * 142;
            }
            var ey = 100 + ((i * 23) % 58);
            eDots += '<circle cx="' + fmt(ex, 1) + '" cy="' + ey + '" r="3.5" fill="#1d4ed8"/>';
          }
        }
        var gx1 = 370, gy1 = 205, gw1 = 230, gh1 = 135;
        var minU = -4.5, maxU = 6.5, maxI = 11.0;
        var xU = function (uu) { return gx1 + ((uu - minU) / (maxU - minU)) * gw1; };
        var yI = function (ii) { return gy1 - (clamp(ii, 0, maxI) / maxI) * gh1; };
        var iuPts = [];
        for (var j = 0; j <= 55; j++) {
          var uu = minU + (j / 55) * (maxU - minU);
          var ii = (st.emits && uu > -st.Uc) ? (st.Isat * (1 - Math.exp(-(uu + st.Uc) / Math.max(0.35, 0.7 + 0.3 * st.Uc)))) : 0;
          iuPts.push(fmt(xU(uu), 1) + ',' + fmt(yI(ii), 1));
        }
        var axisZeroX = xU(0);
        return '<svg viewBox="0 0 640 250" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="322" height="238" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<rect x="336" y="6" width="298" height="238" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
          '<ellipse cx="' + tubeCx + '" cy="' + tubeCy + '" rx="125" ry="62" fill="#ffffff" stroke="#334155" stroke-width="2"/>' +
          '<path d="M 92 92 Q 76 128 92 164" fill="none" stroke="#dc2626" stroke-width="5"/>' +
          '<text x="72" y="132" text-anchor="end" font-size="11" fill="#dc2626" font-weight="bold">K</text>' +
          '<line x1="242" y1="96" x2="242" y2="160" stroke="#15803d" stroke-width="5"/>' +
          '<text x="256" y="132" font-size="11" fill="#15803d" font-weight="bold">A</text>' +
          '<line x1="190" y1="48" x2="105" y2="112" stroke="#b45309" stroke-width="2.2" stroke-dasharray="4,2" marker-end="url(#pa-amber-' + uid + ')"/>' +
          '<text x="195" y="48" font-size="11" fill="#b45309">hν=' + fmt(st.hNu, 2) + 'eV</text>' +
          eDots +
          '<text x="20" y="226" font-size="11" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
          '<text x="352" y="28" font-size="12" fill="#0f172a" font-weight="bold">I - U_AK 曲线（遏止电压 -Uc 与饱和 I_m）</text>' +
          '<line x1="' + gx1 + '" y1="' + gy1 + '" x2="' + (gx1 + gw1 + 10) + '" y2="' + gy1 + '" stroke="#334155" stroke-width="1.6"/>' +
          '<line x1="' + fmt(axisZeroX, 1) + '" y1="' + (gy1 + 8) + '" x2="' + fmt(axisZeroX, 1) + '" y2="' + (gy1 - gh1 - 10) + '" stroke="#334155" stroke-width="1.6"/>' +
          '<polyline points="' + iuPts.join(' ') + '" fill="none" stroke="#1d4ed8" stroke-width="2.5"/>' +
          (st.emits ? '<circle cx="' + fmt(xU(-st.Uc), 1) + '" cy="' + gy1 + '" r="4" fill="#15803d"/>' +
            '<text x="' + fmt(xU(-st.Uc), 1) + '" y="' + (gy1 + 16) + '" text-anchor="middle" font-size="10" fill="#15803d">-Uc</text>' : '') +
          '<circle cx="' + fmt(xU(st.Uak), 1) + '" cy="' + fmt(yI(st.Icur), 1) + '" r="5" fill="#dc2626"/>' +
          '</svg>';
      }
    },

    /* 21. 放射性衰变与半衰期统计规律（400大样本 vs 20少样本涨落） */
    'nuclear-decay': {
      label: '半衰期统计规律与大/少样本对比模拟',
      animateKey: 'tElapsed',
      tMax: 10,
      defaults: { halfLife: 2.0, n0: 400, tElapsed: 2.0 },
      aliases: { t: 'tElapsed' },
      presets: [
        { name: '大样本稳定衰减 (N₀=400)', params: { halfLife: 2.0, n0: 400, tElapsed: 2.0 } },
        { name: '少样本统计涨落 (N₀=20)', params: { halfLife: 2.0, n0: 20, tElapsed: 2.0 } },
        { name: '经过 3 个半衰期 (剩余 1/8)', params: { halfLife: 2.0, n0: 400, tElapsed: 6.0 } }
      ],
      sliders: [
        { key: 'n0', label: '初始核数 N₀', options: [{ val: 400, text: '400 核 (20×20 大样本)' }, { val: 20, text: '20 核 (少样本涨落)' }] },
        { key: 'halfLife', label: '半衰期 T₁/₂ (s)', min: 1.0, max: 4.0, step: 0.5 },
        { key: 'tElapsed', label: '经过时间 t (s)', min: 0.0, max: 10.0, step: 0.2 }
      ],
      compute: function (p) {
        var halfLife = Math.max(0.5, Number(p.halfLife || 2.0));
        var n0 = Number(p.n0) <= 50 ? 20 : 400;
        var t = Math.max(0, Number(p.tElapsed != null ? p.tElapsed : 0));
        var cache = getNuclearDecayCache(n0, halfLife);
        var activeCount = 0;
        var decayed = [];
        for (var i = 0; i < n0; i++) {
          var isDecayed = t >= cache.taus[i];
          decayed.push(isDecayed);
          if (!isDecayed) activeCount++;
        }
        var theoRemain = n0 * Math.pow(0.5, t / halfLife);
        var relDiff = Math.abs(activeCount - theoRemain) / n0 * 100;
        var nHalf = t / halfLife;
        var phase = n0 === 20
          ? ('少样本涨落：理论 ' + fmt(theoRemain, 1) + ' 核 vs 实测 ' + activeCount + ' 核（不严格按半衰期减半）')
          : ('大样本统计：已过 ' + fmt(nHalf, 2) + ' 个半衰期，拟合极贴合理论指数曲线');
        return {
          halfLife: halfLife, n0: n0, t: t, activeCount: activeCount,
          theoRemain: theoRemain, relDiff: relDiff, nHalf: nHalf, decayed: decayed, phase: phase,
          metrics: [
            { label: '剩余未衰变核数 N', val: activeCount + ' / ' + n0 + ' (' + fmt(activeCount / n0 * 100, 1) + '%)' },
            { label: '理论预期 N₀(1/2)^(t/T)', val: fmt(theoRemain, 1) + ' 核 (' + fmt(theoRemain / n0 * 100, 1) + '%)' },
            { label: '已过半衰期数 t/T₁/₂', val: fmt(nHalf, 2) + ' T' },
            { label: '统计偏差 |ΔN|/N₀', val: fmt(relDiff, 1) + ' %' }
          ]
        };
      },
      renderSvg: function (p, st, uid) {
        var gridHtml = '';
        if (st.n0 === 400) {
          var gxStart = 28, gyStart = 44, cell = 9.5;
          for (var r = 0; r < 20; r++) {
            for (var c = 0; c < 20; c++) {
              var idx = r * 20 + c;
              var dead = st.decayed[idx];
              gridHtml += '<rect x="' + fmt(gxStart + c * (cell + 1.5), 1) + '" y="' + fmt(gyStart + r * (cell + 1.5), 1) + '" width="' + cell + '" height="' + cell + '" rx="1.5" fill="' + (dead ? '#cbd5e1' : '#1d4ed8') + '" fill-opacity="' + (dead ? '0.6' : '0.9') + '"/>';
            }
          }
        } else {
          for (var k = 0; k < 20; k++) {
            var rr = Math.floor(k / 5), cc = k % 5;
            var cx = 56 + cc * 46, cy = 68 + rr * 42;
            var dead2 = st.decayed[k];
            gridHtml += '<circle cx="' + cx + '" cy="' + cy + '" r="14" fill="' + (dead2 ? '#e2e8f0' : '#dc2626') + '" stroke="' + (dead2 ? '#94a3b8' : '#7f1d1d') + '" stroke-width="1.5"/>';
          }
        }

        /* 右侧：理论指数曲线 vs 真实阶梯采样曲线（按 N₀/半衰期缓存，避免播放每帧重算 2 万次） */
        var px0 = 320, py0 = 218, pw = 290, ph = 156;
        var tSpan = 10;
        var xT = function (tt) { return px0 + (clamp(tt, 0, tSpan) / tSpan) * pw; };
        var yF = function (frac) { return py0 - clamp(frac, 0, 1) * ph; };
        var decayCurve = getNuclearDecayCache(st.n0, st.halfLife);
        return '<svg viewBox="0 0 640 278" class="phy-model-svg">' + svgDefs(uid) +
          '<rect x="6" y="6" width="278" height="266" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' +
          '<rect x="292" y="6" width="342" height="266" rx="8" fill="#ffffff" stroke="#e2e8f0"/>' +
          '<text x="20" y="28" font-size="12" fill="#0f172a" font-weight="bold">核团状态 (亮色=未衰变 ' + st.activeCount + ' 核)</text>' +
          gridHtml +
          '<text x="308" y="28" font-size="12" fill="#0f172a" font-weight="bold">理论曲线(蓝虚) vs 样本实测(红实)</text>' +
          '<line x1="' + px0 + '" y1="' + py0 + '" x2="' + (px0 + pw + 10) + '" y2="' + py0 + '" stroke="#334155" stroke-width="1.6"/>' +
          '<line x1="' + px0 + '" y1="' + (py0 + 8) + '" x2="' + px0 + '" y2="' + (py0 - ph - 12) + '" stroke="#334155" stroke-width="1.6"/>' +
          '<polyline points="' + decayCurve.theoPtsStr + '" fill="none" stroke="#1d4ed8" stroke-width="2" stroke-dasharray="5,3"/>' +
          '<polyline points="' + decayCurve.simPtsStr + '" fill="none" stroke="#dc2626" stroke-width="2.3"/>' +
          '<line x1="' + fmt(xT(st.t), 1) + '" y1="' + py0 + '" x2="' + fmt(xT(st.t), 1) + '" y2="' + (py0 - ph) + '" stroke="#b45309" stroke-width="1.4" stroke-dasharray="3,2"/>' +
          '<circle cx="' + fmt(xT(st.t), 1) + '" cy="' + fmt(yF(st.activeCount / st.n0), 1) + '" r="5" fill="#dc2626"/>' +
          '<text x="308" y="256" font-size="11" fill="#b45309" font-weight="bold">' + esc(st.phase) + '</text>' +
          '</svg>';
      }
    }
  };

  function getSpec(modelName) {
    return MODELS[modelName] || MODELS['kinematics-xt-vt'];
  }

  function resolveModelParams(spec, rawParams, variant) {
    var params = shallowCopy(spec.defaults);
    var v = variant != null ? String(variant) : '';
    if (v && spec.variantMap && Object.prototype.hasOwnProperty.call(spec.variantMap, v)) {
      var mapped = spec.variantMap[v];
      var mk;
      for (mk in mapped) {
        if (Object.prototype.hasOwnProperty.call(mapped, mk)) {
          params[mk] = mapped[mk];
        }
      }
    }
    if (v) params.variant = v;
    if (rawParams) {
      var aliases = spec.aliases || {};
      var k;
      for (k in rawParams) {
        if (Object.prototype.hasOwnProperty.call(rawParams, k)) {
          var targetKey = aliases[k] || k;
          params[targetKey] = rawParams[k];
        }
      }
    }
    if (typeof spec.normalizeParams === 'function') {
      spec.normalizeParams(params, rawParams || {}, v);
    }
    if (spec.animateKey && typeof params[spec.animateKey] === 'undefined') {
      params[spec.animateKey] = 0;
    }
    return params;
  }

  /* ------------------------------------------------------------------ *
   * 播放引擎：requestAnimationFrame 驱动，按真实时间推进；
   * 每帧只重绘舞台 SVG 与指标，不重建滑杆 DOM（拖动不打断）。
   * ------------------------------------------------------------------ */
  var _raf = (root.requestAnimationFrame && root.requestAnimationFrame.bind(root)) ||
    function (cb) { return root.setTimeout(function () { cb(Date.now()); }, 16); };
  var _caf = (root.cancelAnimationFrame && root.cancelAnimationFrame.bind(root)) ||
    function (id) { root.clearTimeout(id); };

  function metricsHtml(st) {
    return '<div class="phy-model-metrics">' +
      (st.metrics || []).map(function (m) {
        return '<div class="phy-metric-card"><span class="phy-metric-label">' + esc(m.label) + '</span><strong class="phy-metric-val">' + esc(m.val) + '</strong></div>';
      }).join('') + '</div>';
  }

  function playLabel(rec) {
    var spec = getSpec(rec.model);
    if (!spec.animateKey) return '';
    if (rec.playing) return '⏸ 暂停';
    if (Number(rec.params[spec.animateKey] || 0) >= (spec.tMax || 6)) return '⟳ 重播';
    return '▶ 播放全过程';
  }

  function controlHtml(sl, val) {
    if (sl.options && sl.options.length) {
      var btns = sl.options.map(function (opt) {
        var active = String(val) === String(opt.val);
        return '<button type="button" class="btn btn-sm phy-opt-btn' + (active ? ' is-active' : '') + '" data-phy-opt-key="' + esc(sl.key) + '" data-phy-opt-val="' + esc(opt.val) + '">' + esc(opt.text) + '</button>';
      }).join('');
      return '<div class="phy-model-slider-row phy-model-toggle-row">' +
        '<span class="phy-slider-label">' + esc(sl.label) + '</span>' +
        '<div class="phy-opt-group">' + btns + '</div>' +
        '</div>';
    }
    return '<label class="phy-model-slider-row">' +
      '<span class="phy-slider-label">' + esc(sl.label) + '：<b class="phy-slider-val">' + esc(val) + '</b></span>' +
      '<input type="range" class="phy-model-slider" data-phy-key="' + esc(sl.key) + '" min="' + sl.min + '" max="' + sl.max + '" step="' + sl.step + '" value="' + esc(val) + '">' +
      '</label>';
  }

  function renderBody(widgetId) {
    var rec = _registry[widgetId];
    if (!rec) return '';
    var spec = getSpec(rec.model);
    var st = spec.compute(rec.params);
    var svgHtml = spec.renderSvg(rec.params, st, widgetId);

    var visiblePresets = (spec.presets || []).filter(function (pr) {
      return !pr.showIf || pr.showIf(rec.params, rec);
    });
    var presetsHtml = '';
    if (visiblePresets.length) {
      presetsHtml = '<div class="phy-model-presets">' +
        spec.presets.map(function (pr, idx) {
          if (pr.showIf && !pr.showIf(rec.params, rec)) return '';
          return '<button type="button" class="btn btn-sm phy-model-preset" data-phy-preset="' + idx + '">' + esc(pr.name) + '</button>';
        }).join('') + '</div>';
    }

    var playbarHtml = '';
    if (spec.animateKey) {
      var tVal = Number(rec.params[spec.animateKey] || 0);
      var tMax = spec.tMax || 6;
      playbarHtml = '<div class="phy-playbar">' +
        '<button type="button" class="btn btn-sm phy-model-play" data-phy-play="1">' + esc(playLabel(rec)) + '</button>' +
        '<button type="button" class="btn btn-sm phy-model-step" data-phy-step="1" title="单步前进">⏭ 单步</button>' +
        '<button type="button" class="btn btn-sm phy-model-reset" data-phy-reset="1" title="回到初始状态">⟲ 重置</button>' +
        '<select class="phy-speed" title="播放倍速">' +
          '<option value="0.5"' + (rec.speed === 0.5 ? ' selected' : '') + '>0.5×</option>' +
          '<option value="1"' + (rec.speed === 1 ? ' selected' : '') + '>1×</option>' +
          '<option value="2"' + (rec.speed === 2 ? ' selected' : '') + '>2×</option>' +
        '</select>' +
        '<span class="phy-phase-badge">' + esc(st.phase || '') + '</span>' +
        '<input type="range" class="phy-scrubber" min="0" max="' + tMax + '" step="0.01" value="' + tVal + '" title="拖动时间轴">' +
        '<span class="phy-time-label">t=' + fmt(tVal, 2) + 's</span>' +
        '</div>';
    }

    var slidersHtml = '<div class="phy-model-controls">' +
      spec.sliders.filter(function (sl) {
        return !sl.showIf || sl.showIf(rec.params, rec);
      }).map(function (sl) {
        return controlHtml(sl, rec.params[sl.key]);
      }).join('') + '</div>';

    return '<div class="phy-interactive-stage">' +
      presetsHtml +
      playbarHtml +
      '<div class="phy-model-canvas phy-stage-svg">' + svgHtml + '</div>' +
      metricsHtml(st) +
      slidersHtml +
      '</div>';
  }

  /* 每帧 / 每次参数变化只更新舞台与指标，保留滑杆与播放条 DOM */
  function renderStage(widgetId) {
    var rec = _registry[widgetId];
    if (!rec || !root.document) return;
    var box = root.document.querySelector('[data-phy-widget-id="' + widgetId + '"]');
    if (!box) return;
    var spec = getSpec(rec.model);
    var st = spec.compute(rec.params);
    var svgEl = box.querySelector('.phy-stage-svg');
    if (svgEl) svgEl.innerHTML = spec.renderSvg(rec.params, st, widgetId);
    var metEl = box.querySelector('.phy-model-metrics');
    if (metEl) metEl.outerHTML = metricsHtml(st);
    var badge = box.querySelector('.phy-phase-badge');
    if (badge) badge.textContent = st.phase || '';
    var playBtn = box.querySelector('[data-phy-play]');
    if (playBtn) playBtn.textContent = playLabel(rec);
    if (spec.animateKey) {
      var tVal = Number(rec.params[spec.animateKey] || 0);
      var scrub = box.querySelector('.phy-scrubber');
      if (scrub && root.document.activeElement !== scrub) scrub.value = tVal;
      var tl = box.querySelector('.phy-time-label');
      if (tl) tl.textContent = 't=' + fmt(tVal, 2) + 's';
    }
  }

  function stopPlayback(widgetId) {
    var rec = _registry[widgetId];
    if (!rec) return;
    rec.playing = false;
    if (rec.rafId) { _caf(rec.rafId); rec.rafId = null; }
    rec.lastTs = 0;
  }

  function stepPlayback(widgetId) {
    var rec = _registry[widgetId];
    if (!rec) return;
    var spec = getSpec(rec.model);
    if (!spec.animateKey) return;
    stopPlayback(widgetId);
    var tMax = spec.tMax || 6;
    var stepDt = Math.max(0.1, Math.round((tMax / 24) * 100) / 100);
    var cur = Number(rec.params[spec.animateKey] || 0);
    if (cur >= tMax - 1e-6) cur = 0;
    else cur = Math.min(tMax, Math.round((cur + stepDt) * 1000) / 1000);
    rec.params[spec.animateKey] = cur;
    renderStage(widgetId);
  }

  function togglePlay(widgetId) {
    var rec = _registry[widgetId];
    if (!rec) return;
    var spec = getSpec(rec.model);
    if (!spec.animateKey) return;
    if (rec.playing) {
      stopPlayback(widgetId);
      renderStage(widgetId);
      return;
    }
    if (Number(rec.params[spec.animateKey] || 0) >= (spec.tMax || 6)) {
      rec.params[spec.animateKey] = 0;
    }
    rec.playing = true;
    rec.lastTs = 0;
    var frame = function (ts) {
      var r = _registry[widgetId];
      if (!r || !r.playing) return;
      var mount = root.document && root.document.querySelector('[data-phy-widget-id="' + widgetId + '"]');
      if (!mount) { r.playing = false; r.rafId = null; return; }
      if (!r.lastTs) r.lastTs = ts;
      var dt = Math.min(0.05, (ts - r.lastTs) / 1000);
      r.lastTs = ts;
      var sp = getSpec(r.model);
      var cur = Number(r.params[sp.animateKey] || 0) + dt * (r.speed || 1);
      if (cur >= (sp.tMax || 6)) { cur = sp.tMax || 6; r.playing = false; }
      r.params[sp.animateKey] = Math.round(cur * 1000) / 1000;
      renderStage(widgetId);
      if (r.playing) { r.rafId = _raf(frame); }
      else { r.rafId = null; }
    };
    rec.rafId = _raf(frame);
    renderStage(widgetId);
  }

  function switchModel(widgetId, modelName, variant, rawParams) {
    var rec = _registry[widgetId];
    if (!rec || !MODELS[modelName]) return;
    stopPlayback(widgetId);
    var spec = getSpec(modelName);
    rec.model = modelName;
    rec.pinnedVariant = variant ? String(variant) : '';
    rec.params = resolveModelParams(spec, rawParams, variant);
    rec.speed = 1;
    var mount = root.document && root.document.querySelector('[data-phy-widget-id="' + widgetId + '"] .phy-interactive-mount');
    if (mount) mount.innerHTML = renderBody(widgetId);
  }

  function ensureDelegated() {
    if (_delegated || !root.document || !root.document.addEventListener) return;
    _delegated = true;

    root.document.addEventListener('input', function (ev) {
      var target = ev.target;
      if (!target || !target.classList) return;
      var box = target.closest ? target.closest('[data-phy-widget-id]') : null;
      if (!box) return;
      var wid = box.getAttribute('data-phy-widget-id');
      var rec = _registry[wid];
      if (!rec) return;
      if (target.classList.contains('phy-model-slider')) {
        var key = target.getAttribute('data-phy-key');
        var spec = getSpec(rec.model);
        rec.params[key] = Number(target.value);
        var valEl = target.parentNode && target.parentNode.querySelector('.phy-slider-val');
        if (valEl) valEl.textContent = target.value;
        var slDef = null;
        for (var i = 0; i < spec.sliders.length; i++) {
          if (spec.sliders[i].key === key) { slDef = spec.sliders[i]; break; }
        }
        if (slDef && slDef.rebuildOnChange) {
          var mount = box.querySelector('.phy-interactive-mount');
          if (mount) mount.innerHTML = renderBody(wid);
        } else {
          renderStage(wid);
        }
      } else if (target.classList.contains('phy-scrubber')) {
        var sp2 = getSpec(rec.model);
        if (sp2.animateKey) {
          stopPlayback(wid);
          rec.params[sp2.animateKey] = Number(target.value);
          renderStage(wid);
        }
      }
    });

    root.document.addEventListener('change', function (ev) {
      var target = ev.target;
      if (!target || !target.closest) return;
      var box = target.closest('[data-phy-widget-id]');
      if (!box) return;
      var wid = box.getAttribute('data-phy-widget-id');
      var rec = _registry[wid];
      if (!rec) return;
      if (target.classList.contains('phy-speed')) {
        rec.speed = Number(target.value) || 1;
      }
    });

    root.document.addEventListener('click', function (ev) {
      var target = ev.target;
      if (!target || !target.closest) return;
      var box = target.closest('[data-phy-widget-id]');
      if (!box) return;
      var wid = box.getAttribute('data-phy-widget-id');
      var rec = _registry[wid];
      if (!rec) return;

      var optBtn = target.closest('[data-phy-opt-key]');
      if (optBtn) {
        var okKey = optBtn.getAttribute('data-phy-opt-key');
        var rawVal = optBtn.getAttribute('data-phy-opt-val');
        rec.params[okKey] = isNaN(Number(rawVal)) ? rawVal : Number(rawVal);
        var mountOpt = box.querySelector('.phy-interactive-mount');
        if (mountOpt) mountOpt.innerHTML = renderBody(wid);
        return;
      }

      var presetBtn = target.closest('[data-phy-preset]');
      if (presetBtn) {
        var idx = Number(presetBtn.getAttribute('data-phy-preset'));
        var spec = getSpec(rec.model);
        var pr = spec.presets && spec.presets[idx];
        if (pr && pr.params) {
          stopPlayback(wid);
          rec.params = resolveModelParams(spec, pr.params, rec.pinnedVariant);
          var mount = box.querySelector('.phy-interactive-mount');
          if (mount) mount.innerHTML = renderBody(wid);
        }
        return;
      }

      if (target.closest('[data-phy-reset]')) {
        var sp = getSpec(rec.model);
        stopPlayback(wid);
        if (sp.animateKey) rec.params[sp.animateKey] = 0;
        renderStage(wid);
        return;
      }

      if (target.closest('[data-phy-step]')) {
        stepPlayback(wid);
        return;
      }

      if (target.closest('[data-phy-play]')) {
        togglePlay(wid);
      }
    });

    root.document.addEventListener('visibilitychange', function () {
      if (root.document.visibilityState !== 'hidden') return;
      var keys = Object.keys(_registry);
      for (var i = 0; i < keys.length; i++) {
        var r = _registry[keys[i]];
        if (r && r.playing) {
          stopPlayback(keys[i]);
          renderStage(keys[i]);
        }
      }
    });
  }

  function renderFigureNode(fig) {
    ensureDelegated();
    pruneRegistry();
    var coords = (fig && fig.coords) || {};
    var modelName = MODELS[coords.model] ? coords.model : 'kinematics-xt-vt';
    var spec = getSpec(modelName);
    var wid = 'phyw_' + (_nextId++);
    var variant = coords.variant ? String(coords.variant) : '';
    var params = resolveModelParams(spec, coords.params, variant);
    var figEl = root.document.createElement('figure');
    figEl.className = 'lesson-figure unified-interactive-figure';
    figEl.setAttribute('data-phy-widget-id', wid);
    _registry[wid] = {
      wid: wid, model: modelName, pinnedVariant: variant,
      params: params, playing: false, rafId: null, lastTs: 0, speed: 1,
      mountEl: figEl, _everMounted: false
    };

    var title = fig.title || coords.title || spec.label;
    var cap = fig.caption || fig.alt || '';

    var html = '<div class="phy-widget-head">' +
      '<span class="phy-widget-badge">交互物理模型</span>' +
      '<span class="phy-widget-model-name">' + esc(title) + '</span>' +
      '</div>' +
      '<div class="phy-view-interactive"><div class="phy-interactive-mount">' + renderBody(wid) + '</div></div>' +
      '<figcaption><strong>' + esc(title) + '</strong>' + (cap ? '：<span>' + esc(cap) + '</span>' : '') + '</figcaption>';

    figEl.innerHTML = html;
    return figEl;
  }

  root.PhysicsInteractiveModels = {
    MODELS: MODELS,
    renderFigureNode: renderFigureNode,
    renderBody: renderBody,
    renderStage: renderStage,
    togglePlay: togglePlay,
    stepPlayback: stepPlayback,
    switchModel: switchModel,
    _resolveModelParams: resolveModelParams,
    _registry: _registry
  };
})(window);
