/* ==========================================================================
   dom.js — UI 基础工具（元素构造 / 转义 / 弹窗 / 提示 / 图表）
   ========================================================================== */
(function (global) {
  'use strict';

  /* ---------- 转义 ---------- */
  function esc(s) {
    if (s == null) return '';
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function attr(s) { return esc(s).replace(/\n/g, ' '); }

  /* ---------- 元素构造：h('div.cls#id', {attrs}, [children|string]) ---------- */
  function h(sel, attrs, children) {
    var m = /^([a-zA-Z0-9-]*)(#[^.]+)?((?:\.[^.#]+)*)$/.exec(sel) || [];
    var tag = m[1] || 'div';
    var node = document.createElement(tag);
    if (m[2]) node.id = m[2].slice(1);
    if (m[3]) m[3].split('.').filter(Boolean).forEach(function (c) { node.classList.add(c); });
    if (attrs && (typeof attrs !== 'object' || attrs.nodeType || Array.isArray(attrs))) {
      children = attrs; attrs = null;
    }
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'html') { node.innerHTML = v; return; }
        if (k === 'text') { node.textContent = v; return; }
        if (k === 'style' && typeof v === 'object') { Object.assign(node.style, v); return; }
        if (k === 'dataset') { Object.assign(node.dataset, v); return; }
        if (k.slice(0, 2) === 'on' && typeof v === 'function') { node.addEventListener(k.slice(2).toLowerCase(), v); return; }
        if (v === true) { node.setAttribute(k, ''); return; }
        node.setAttribute(k, v);
      });
    }
    append(node, children);
    return node;
  }
  function append(node, children) {
    if (children == null) return;
    if (Array.isArray(children)) { children.forEach(function (c) { append(node, c); }); return; }
    if (children.nodeType) { node.appendChild(children); return; }
    node.appendChild(document.createTextNode(String(children)));
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function frag(children) { var f = document.createDocumentFragment(); append(f, children); return f; }

  /* ---------- 提示 / 弹窗 ---------- */
  var toastTimer = null;
  function toast(msg, ms) {
    if(global.Store && Store.saveStatus && /^(已保存|保存成功|已更新|已导入|已合并|合并完成)/.test(msg)) {
      var status=Store.saveStatus();
      if(status.error)msg=status.error;
      else if(status.pending)msg='保存中，请留意页面底部的保存状态';
    }
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, ms || 1900);
  }

  function modal(title, bodyNode, actions) {
    closeModal();
    var head = h('div.modal-head', [h('h2', { text: title })]);
    if (actions !== false) head.appendChild(h('button.btn.sm', { type: 'button', onclick: closeModal, text: '关闭' }));
    var box = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': String(title || '对话框') }, [head, h('div.modal-body', bodyNode)]);
    var back = h('div.modal-back', { id: 'modalBack', onclick: function (e) { if (e.target === back) closeModal(); } }, [box]);
    document.body.appendChild(back);
    return box;
  }
  function closeModal() {
    var b = document.getElementById('modalBack');
    if (b) b.remove();
  }
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('keydown', function (e) {
      if (!e || e.repeat || e.isComposing || e.keyCode === 229) return;
      if (e.key !== 'Escape' && e.keyCode !== 27) return;
      var b = document.getElementById && document.getElementById('modalBack');
      if (!b || b.hidden) return;
      if (e.preventDefault) e.preventDefault();
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
      else if (e.stopPropagation) e.stopPropagation();
      closeModal();
    });
  }

  /* ---------- 复制 / 下载 ---------- */
  function copy(text, okMsg) {
    function done() { toast(okMsg || '已复制到剪贴板'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('复制失败，请手动选择文本'); }
      ta.remove();
    }
  }
  function download(filename, text, mime) {
    var blob = new Blob([text], { type: (mime || 'application/json') + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  function pickFile(cb, accept) {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept || '.json,application/json';
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () { cb(String(r.result), f.name); };
      r.readAsText(f, 'utf-8');
    };
    inp.click();
  }

  /* ---------- 小组件 ---------- */
  function bar(pct, cls) {
    pct = Math.max(0, Math.min(100, Math.round(pct || 0)));
    return h('div.bar' + (cls ? '.' + cls : ''), [h('i', { style: { width: pct + '%' } })]);
  }
  function barRow(pct, cls, label) {
    return h('div.bar-row', [bar(pct, cls), h('span.pct', { text: (label != null ? label : pct + '%') })]);
  }
  function kpi(label, value, sub, cls) {
    return h('div.kpi' + (cls ? '.' + cls : ''), [
      h('div.k-label', { text: label }),
      h('div.k-value', { text: value }),
      sub ? h('div.k-sub', { text: sub }) : null
    ]);
  }
  function badge(text, cls) { return h('span.badge' + (cls ? '.' + cls : ''), { text: text }); }
  function hbar(name, pct, valText, cls) {
    return h('div.hbar', [
      h('div.hb-name', { text: name }),
      bar(pct, cls),
      h('div.hb-val', { text: valText != null ? valText : pct + '%' })
    ]);
  }
  function empty(icon, title, desc, actionNode) {
    var badge = (global.TransitionScenes && typeof TransitionScenes.buildEmptyBadge === 'function')
      ? TransitionScenes.buildEmptyBadge(icon)
      : h('div.es-icon', { text: icon || '○' });
    var actWrap = null;
    if (actionNode) {
      var list = Array.isArray(actionNode) ? actionNode.filter(Boolean) : [actionNode];
      if (list.length) actWrap = h('div.es-actions', list);
    }
    return h('div.empty-state', [
      badge,
      h('div.es-title', { text: title || '暂无数据' }),
      desc ? h('div.es-desc', { text: desc }) : null,
      actWrap
    ]);
  }
  function card(title, hint, body, headExtra) {
    return h('div.card', [
      h('div.card-head', [h('h2', { text: title }), hint ? h('span.hint', { text: hint }) : null,
                           h('span', { style: { flex: '1' } }), headExtra || null]),
      body
    ]);
  }
  function table(cols, rows) {
    var thead = h('thead', [h('tr', cols.map(function (c) { return h('th', { text: c }); }))]);
    var tbody = h('tbody', rows.map(function (r) {
      return h('tr', r.map(function (cell) {
        return h('td', { }, cell && cell.nodeType ? cell : (cell == null ? '—' : String(cell)));
      }));
    }));
    return h('div.table-wrap', [h('table', [thead, tbody])]);
  }
  function field(label, node) {
    return h('label.field', [h('span', { text: label }), node]);
  }
  function input(value, attrs) {
    return h('input', Object.assign({ type: 'text', value: value == null ? '' : value }, attrs || {}));
  }
  function select(options, value, attrs) {
    var s = h('select', attrs || {});
    options.forEach(function (o) {
      var opt = h('option', { value: o.value, text: o.label });
      if (String(o.value) === String(value)) opt.selected = true;
      s.appendChild(opt);
    });
    return s;
  }

  /* ---------- SVG 折线图 ---------- */
  function lineChart(opts) {
    var width = 640, height = opts.height || 180, pad = { l: 34, r: 12, t: 12, b: 24 };
    var series = opts.series || [];
    var allVals = [];
    series.forEach(function (s) { s.points.forEach(function (p) { if (p.value != null) allVals.push(p.value); }); });
    if (!allVals.length) return empty('○', '暂无数据', '记录练习或测试后，这里会显示能力变化曲线。');
    var min = opts.min != null ? opts.min : Math.max(0, Math.floor(Math.min.apply(null, allVals) / 10) * 10 - 5);
    var max = opts.max != null ? opts.max : Math.min(100, Math.ceil(Math.max.apply(null, allVals) / 10) * 10 + 5);
    if (max - min < 10) max = min + 10;
    var maxLen = 1;
    series.forEach(function (s) { maxLen = Math.max(maxLen, s.points.length); });
    var W = width - pad.l - pad.r, H = height - pad.t - pad.b;
    function X(i) { return pad.l + (maxLen <= 1 ? W / 2 : W * i / (maxLen - 1)); }
    function Y(v) { return pad.t + H * (1 - (v - min) / (max - min)); }

    var parts = ['<svg class="chart" viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="none">'];
    // 网格
    for (var g = 0; g <= 4; g++) {
      var y = pad.t + H * g / 4, val = Math.round(max - (max - min) * g / 4);
      parts.push('<line x1="' + pad.l + '" y1="' + y + '" x2="' + (width - pad.r) + '" y2="' + y +
                 '" stroke="var(--border)" stroke-width="1"/>');
      parts.push('<text x="' + (pad.l - 6) + '" y="' + (y + 3.5) + '" font-size="9" fill="var(--text-3)" text-anchor="end">' + val + '</text>');
    }
    // 目标线
    if (opts.target != null) {
      var ty = Y(opts.target);
      parts.push('<line x1="' + pad.l + '" y1="' + ty + '" x2="' + (width - pad.r) + '" y2="' + ty +
                 '" stroke="var(--bad)" stroke-width="1" stroke-dasharray="4 3" opacity=".7"/>');
      parts.push('<text x="' + (width - pad.r) + '" y="' + (ty - 4) + '" font-size="9" fill="var(--bad)" text-anchor="end">目标 ' + opts.target + '</text>');
    }
    series.forEach(function (s) {
      if (!s.points.length) return;
      var d = s.points.map(function (p, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.value).toFixed(1); }).join(' ');
      parts.push('<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>');
      s.points.forEach(function (p, i) {
        parts.push('<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(p.value).toFixed(1) + '" r="2.6" fill="' + s.color + '"/>');
      });
    });
    // X 轴标签（首/中/末）
    if (maxLen > 1) {
      [0, Math.floor((maxLen - 1) / 2), maxLen - 1].forEach(function (i, k) {
        var lbl = opts.xLabels && opts.xLabels[i] || '';
        parts.push('<text x="' + X(i).toFixed(1) + '" y="' + (height - 7) + '" font-size="9" fill="var(--text-3)" text-anchor="' +
                   (k === 0 ? 'start' : (k === 2 ? 'end' : 'middle')) + '">' + esc(lbl) + '</text>');
      });
    }
    parts.push('</svg>');
    var legend = h('div.chart-legend', series.filter(function (s) { return s.points.length; }).map(function (s) {
      return h('span', [h('i', { style: { background: s.color } }), s.name]);
    }));
    var wrap = h('div');
    wrap.innerHTML = parts.join('');
    wrap.appendChild(legend);
    return wrap;
  }

  /* ---------- 模块 / 状态显示名 ---------- */
  function moduleById(id) {
    return (global.COURSE.modules.filter(function (m) { return m.id === id; })[0]) || { id: id, nameCn: id, name: id, code: id, color: '#888' };
  }
  function moduleName(id) { return moduleById(id).nameCn; }
  function moduleColor(id) { return moduleById(id).color; }

  function statusBadge(status) {
    var map = { ON_TRACK: 'ok', AHEAD: 'accent', BEHIND: 'bad', AT_RISK: 'warn', RECOVERY: 'info' };
    return badge(status, map[status] || '');
  }

  /* ---------------- 长页数学公式视口优先 + 空闲分批排版 ---------------- */
  var mathObs = null, mathIdleId = 0, mathIdleRic = false;
  function cancelMathProgressive() {
    if (mathObs) { try { mathObs.disconnect(); } catch (e) {} mathObs = null; }
    if (mathIdleId) {
      try {
        if (mathIdleRic && typeof global.cancelIdleCallback === 'function') global.cancelIdleCallback(mathIdleId);
        else if (typeof global.clearTimeout === 'function') global.clearTimeout(mathIdleId);
      } catch (e) {}
      mathIdleId = 0; mathIdleRic = false;
    }
  }
  function renderMathProgressive(root, opts, glueFn) {
    if (!global.renderMathInElement || !root) return;
    var txt = root.textContent || '';
    if (txt.indexOf('$') < 0 && txt.indexOf('\\') < 0) return;
    var canProg = (typeof global.IntersectionObserver === 'function' && typeof root.getBoundingClientRect === 'function' &&
      typeof global.innerHeight === 'number' && global.innerHeight > 0 && (root.id === 'view' || txt.length > 4000));
    if (!canProg) { global.renderMathInElement(root, opts); if (glueFn) glueFn(root); return; }
    var raw = root.querySelectorAll('section, article, .card, .science-card, .science-section, .lesson-section, .question-card, .study-card, details');
    var blocks = [];
    for (var i = 0; i < raw.length; i++) {
      var n = raw[i], covered = false, p = n && n.parentNode;
      while (p && p !== root) { if (blocks.indexOf(p) >= 0) { covered = true; break; } p = p.parentNode; }
      if (n && !covered) blocks.push(n);
    }
    if (blocks.length < 6) { global.renderMathInElement(root, opts); if (glueFn) glueFn(root); return; }
    cancelMathProgressive();
    function doOne(el) {
      if (!el || (el.getAttribute && el.getAttribute('data-math-rendered') === '1')) return;
      var t = el.textContent || '';
      if (t.indexOf('$') >= 0 || t.indexOf('\\') >= 0) { global.renderMathInElement(el, opts); if (glueFn) glueFn(el); }
      if (el.setAttribute) el.setAttribute('data-math-rendered', '1');
    }
    var limit = (global.innerHeight || 900) * 1.45, deferred = [];
    for (var k = 0; k < blocks.length; k++) {
      var blk = blocks[k], bt = blk.textContent || '';
      if (bt.indexOf('$') < 0 && bt.indexOf('\\') < 0) continue;
      var top = 0; try { top = blk.getBoundingClientRect().top; } catch (e) {}
      if (top <= limit) doOne(blk); else deferred.push(blk);
    }
    if (!deferred.length) return;
    var pending = new Set(deferred);
    var obs = new global.IntersectionObserver(function (entries) {
      for (var j = 0; j < entries.length; j++) {
        var ent = entries[j];
        if (!ent || !ent.isIntersecting) continue;
        obs.unobserve(ent.target);
        if (pending.has(ent.target)) { pending.delete(ent.target); if (ent.target.isConnected) doOne(ent.target); }
      }
      if (pending.size === 0 && mathObs === obs) cancelMathProgressive();
    }, { rootMargin: '420px 0px 420px 0px' });
    mathObs = obs;
    deferred.forEach(function (blk) { obs.observe(blk); });
    function nextChunk() {
      if (mathObs !== obs || pending.size === 0) { if (mathObs === obs) cancelMathProgressive(); return; }
      var work = function () {
        mathIdleId = 0;
        if (mathObs !== obs) return;
        var it = pending.values(), c = 0;
        while (c < 2) {
          var step = it.next(); if (step.done) break;
          pending.delete(step.value);
          try { obs.unobserve(step.value); } catch (e) {}
          if (step.value && step.value.isConnected) doOne(step.value);
          c++;
        }
        if (pending.size > 0) nextChunk(); else cancelMathProgressive();
      };
      if (typeof global.requestIdleCallback === 'function') { mathIdleRic = true; mathIdleId = global.requestIdleCallback(work, { timeout: 600 }); }
      else if (typeof global.setTimeout === 'function') { mathIdleRic = false; mathIdleId = global.setTimeout(work, 45); }
    }
    nextChunk();
  }

  function parseMultiBlanks(stemText) {
    var s = String(stemText || '');
    var re = /_{2,}|＿{2,}/g;
    var blanks = [];
    var m;
    function normalizeUnit(raw) {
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
    function classifyBlank(beforeText, afterText, unit) {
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
      if (/(?:化学式|分子式|电子式|微粒|离子|氧化剂|还原剂|氧化产物|还原产物|沉淀|气体|物质|试剂|溶液|溶质|名称|浓度|摩尔质量|体积|量纲|单位|范围|守恒|元素|符号|产物)/.test(ctxAll)) {
        return { size: 'medium', kind: 'formula', placeholder: '填写化学式、名称或数值' };
      }
      return { size: 'medium', kind: 'general', placeholder: '' };
    }
    var prevEnd = 0;
    while ((m = re.exec(s)) !== null) {
      var beforeStart = Math.max(prevEnd, m.index - 60);
      var before = s.slice(beforeStart, m.index);
      var after = s.slice(m.index + m[0].length, m.index + m[0].length + 44);
      prevEnd = m.index + m[0].length;
      var unit = '';
      var uMath = /^\s*\$([^$\n]{1,36})\$/.exec(after);
      if (uMath) {
        unit = normalizeUnit(uMath[1]);
      } else {
        var uPlain = /^\s*(m\/s\^2|m\/s²|m\/s|km\/h|cm\/s|kg\/m\^3|N\/m|J\/kg|kPa|mL|nm|mm|cm|km|m|s|N|kg|g|J|W|V|A|Ω|Hz|Pa|mol|L|℃|°|%|倍)(?=$|[\s，,。；;、）)])/.exec(after);
        if (uPlain) unit = uPlain[1];
      }
      var meta = classifyBlank(before, after, unit);
      blanks.push({ unit: unit, size: meta.size, kind: meta.kind, placeholder: meta.placeholder });
    }
    return blanks.length >= 2 && blanks.length <= 4 ? blanks : null;
  }

  global.UI = {
    esc: esc, attr: attr, h: h, append: append, clear: clear, frag: frag,
    toast: toast, modal: modal, closeModal: closeModal, copy: copy, download: download, pickFile: pickFile,
    bar: bar, barRow: barRow, kpi: kpi, badge: badge, hbar: hbar, empty: empty, card: card,
    table: table, field: field, input: input, select: select, lineChart: lineChart,
    moduleById: moduleById, moduleName: moduleName, moduleColor: moduleColor, statusBadge: statusBadge,
    renderMathProgressive: renderMathProgressive, cancelMathProgressive: cancelMathProgressive,
    parseMultiBlanks: parseMultiBlanks
  };
})(window);
