/* ==========================================================================
   text-selection-core.js — 全六科原生文本拖选、指针位移状态机与整句边界底座
   ---------------------------------------------------------------------------
   1. 指针位移状态机：精确区分「轻点（<5px）」与「拖选（>=5px 或产生选区）」，
      彻底消除英语点词查义、选择题选项勾选、聚焦读切步与自由拖选之间的打架；
      严格隔离数位笔（pointerType='pen'）与 WebView2 合成 mouse 事件，并监听
      window.blur / window.pointerup / visibilitychange / buttons===0 彻底防卡死。
   2. 全六科选择题 <label class="answer-option"> 拖拽防误选守卫：
      在选项正文拖选松手时拦截 <label> 默认勾选，绝不误勾或切换 radio/checkbox。
   3. 英文智能整句边界引擎：支持三击 / Alt+单击速选整句、以及局部选区一键扩选整句，
      正确跳过 Mr./Dr./U.S./e.g./3.14 等缩写与小数，处理句末光标与 [A-G] 选项前缀。
   4. 选区轻微越界智能裁剪器：精确处理 TextNode 与 ElementNode 端点偏移，保持内联标签
      （<strong>/<em>/<code>）无缝拼接不拆词，并严守未提交题硬屏蔽红线。
   5. 数位笔与手写/批注态隔离检查（原题批注态按住 K5/F9 放行）+ 可静音 selectionchange 防抖。
   严格 ES5 IIFE（仅 var / function），零外部依赖。
   ========================================================================== */
(function (global) {
  'use strict';

  var DRAG_THRESHOLD_PX = 5;
  var RECENT_DRAG_WINDOW_MS = 180;
  var PEN_SYNTH_MOUSE_GUARD_MS = 500;
  var SELECTION_SETTLE_MS = 95;

  var pointerDown = null; /* { x, y, maxDist, dragged, pointerType, ts, target } */
  var lastDragAt = 0;
  var lastPenEventAt = 0;
  var lastClickSuppressUntil = 0;
  var suppressSettleUntil = 0;
  var settleCallbacks = [];
  var settleTimer = null;
  var eventsBound = false;

  /* 常见英文缩写（末尾点号不应视作句末断句） */
  var ABBREV_WORDS = {
    mr: 1, mrs: 1, ms: 1, miss: 1, dr: 1, prof: 1, st: 1, jr: 1, sr: 1,
    no: 1, nos: 1, vs: 1, etc: 1, fig: 1, figs: 1, vol: 1, ch: 1, pp: 1,
    jan: 1, feb: 1, mar: 1, apr: 1, jun: 1, jul: 1, aug: 1, sep: 1, sept: 1, oct: 1, nov: 1, dec: 1,
    mon: 1, tue: 1, tues: 1, wed: 1, thu: 1, thur: 1, fri: 1, sat: 1, sun: 1,
    eg: 1, ie: 1, am: 1, pm: 1, ad: 1, bc: 1, us: 1, uk: 1, un: 1, eu: 1, ph: 1, inc: 1, ltd: 1, co: 1, approx: 1
  };

  var INK_SURFACE_SEL =
    'canvas, [data-hw-canvas], [data-ink-canvas="1"], .ink-canvas-surface, .hw-pad-root, .hw-dual-overlay, .hw-slot-stage, .hw-ime-root, ' +
    '.scratchpad-panel, .scratchpad-annot-bar, .doubt-region-overlay, .doubt-capture-overlay, .doubt-stage-canvas';

  var BLOCK_TAG_RE = /^(P|LI|BLOCKQUOTE|TD|TH|DT|DD|FIGCAPTION|H[1-6]|DIV|SECTION|ARTICLE)$/;
  var SKIP_WALK_SEL =
    'button, input, textarea, select, option, summary, script, style, svg, canvas, audio, video, ' +
    '.katex-mathml, [aria-hidden="true"]:not(.katex-html), [hidden], .wl-practice-bar, .wl-popover, .wl-sel-bar, .study-selection-menu';

  function doc() {
    return global.document || null;
  }

  function nowMs() {
    return Date.now();
  }

  function elementOfNode(node) {
    if (!node) return null;
    return node.nodeType === 1 ? node : (node.parentElement || (node.parentNode && node.parentNode.nodeType === 1 ? node.parentNode : null));
  }

  function isConnectedNode(node) {
    if (!node) return false;
    if (typeof node.isConnected === 'boolean') return node.isConnected;
    var d = doc();
    var root = d && d.documentElement;
    if (root && typeof root.contains === 'function') return root.contains(node);
    return true;
  }

  function isElementVisible(el, stopAt) {
    if (!el || el.nodeType !== 1) return false;
    for (var n = el; n && n.nodeType === 1 && n !== stopAt; n = n.parentElement || n.parentNode) {
      if (n.hidden || (n.hasAttribute && n.hasAttribute('hidden'))) return false;
      if (typeof global.getComputedStyle === 'function') {
        try {
          var cs = global.getComputedStyle(n);
          if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return false;
        } catch (e) {}
      }
    }
    return true;
  }

  function isLookupHoldNow() {
    if (global.InkSession && typeof InkSession.isLookupHoldActive === 'function' && InkSession.isLookupHoldActive()) {
      return true;
    }
    if (global.TabletMode && typeof TabletMode.isLookupHoldActive === 'function' && TabletMode.isLookupHoldActive()) {
      return true;
    }
    var d = doc();
    var b = d && d.body;
    return !!(b && b.classList && b.classList.contains('tablet-lookup-hold'));
  }

  /* ---------------- 数位笔 / 手写 / 批注态隔离（按住 K5/F9 时放行查词/选句） ---------------- */
  function isPenOrInkBusy(target) {
    var el = elementOfNode(target);
    if (el && el.closest && el.closest(INK_SURFACE_SEL)) return true;
    if (global.DoubtAnnotator && typeof DoubtAnnotator.isActive === 'function' && DoubtAnnotator.isActive()) {
      return true;
    }
    var lookupHold = isLookupHoldNow();
    if (!lookupHold && global.InkSession && typeof InkSession.isAnnotating === 'function' && InkSession.isAnnotating()) {
      return true;
    }
    if (!lookupHold && global.Scratchpad && typeof Scratchpad.isAnnotating === 'function' && Scratchpad.isAnnotating()) {
      var spState = typeof Scratchpad.getState === 'function' ? Scratchpad.getState() : null;
      if (!spState || spState.annotMode === 'draw' || spState.quickAnnotEraserMode) return true;
    }
    if (global.TabletMode) {
      if (!lookupHold && typeof TabletMode.isQuickAnnotToggleActive === 'function' && TabletMode.isQuickAnnotToggleActive()) return true;
      if (typeof TabletMode.isQuickAnnotActive === 'function' && TabletMode.isQuickAnnotActive()) return true;
      if (typeof TabletMode.isPenScrolling === 'function' && TabletMode.isPenScrolling()) return true;
      if (typeof TabletMode.isPenSelecting === 'function' && TabletMode.isPenSelecting()) return true;
    }
    var d = doc();
    var b = d && d.body;
    if (b && b.classList && (
      b.classList.contains('tablet-pen-scrolling') ||
      b.classList.contains('tablet-quick-annotating') ||
      (!lookupHold && b.classList.contains('tablet-quick-annot-toggle'))
    )) {
      return true;
    }
    return false;
  }

  /* ---------------- 选区读取与拖拽状态 ---------------- */
  function getActiveSelection() {
    try {
      return global.getSelection ? global.getSelection() : null;
    } catch (e) {
      return null;
    }
  }

  function hasNonCollapsedSelection() {
    var sel = getActiveSelection();
    if (!sel) return false;
    if (sel.isCollapsed === true) return false;
    var text = '';
    try { text = String(sel.toString() || '').trim(); } catch (e) { text = ''; }
    return text.length > 0;
  }

  function isRecentDrag(windowMs) {
    var win = windowMs != null ? windowMs : RECENT_DRAG_WINDOW_MS;
    if (pointerDown && pointerDown.dragged) return true;
    return lastDragAt > 0 && (nowMs() - lastDragAt) <= win;
  }

  function markSyntheticDragSuppress(ms) {
    lastDragAt = nowMs();
    lastClickSuppressUntil = lastDragAt + (ms != null ? ms : RECENT_DRAG_WINDOW_MS);
  }

  function suppressNextSelectionSettle(ms) {
    var until = nowMs() + (ms != null ? ms : 260);
    if (until > suppressSettleUntil) suppressSettleUntil = until;
    if (settleTimer != null) {
      global.clearTimeout(settleTimer);
      settleTimer = null;
    }
  }

  function shouldSuppressClickForSelection(e) {
    if (nowMs() < lastClickSuppressUntil) return true;
    if (isRecentDrag()) return true;
    if (hasNonCollapsedSelection()) return true;
    if (e && e.detail >= 3) return true;
    return false;
  }

  function isPointerDownActive() {
    return !!pointerDown;
  }

  /* ---------------- 坐标转文本位置（caret） ---------------- */
  function caretPointFromClient(clientX, clientY) {
    var d = doc();
    if (!d || !isFinite(Number(clientX)) || !isFinite(Number(clientY))) return null;
    try {
      if (typeof d.caretRangeFromPoint === 'function') {
        var r = d.caretRangeFromPoint(clientX, clientY);
        if (r && r.startContainer && isConnectedNode(r.startContainer)) {
          return { node: r.startContainer, offset: r.startOffset || 0 };
        }
      } else if (typeof d.caretPositionFromPoint === 'function') {
        var pos = d.caretPositionFromPoint(clientX, clientY);
        if (pos && pos.offsetNode && isConnectedNode(pos.offsetNode)) {
          return { node: pos.offsetNode, offset: pos.offset || 0 };
        }
      }
    } catch (e) {}
    return null;
  }

  /* ---------------- 块级文本映射与智能英文整句边界 ---------------- */
  function findSentenceBlock(el) {
    if (!el || el.nodeType !== 1) return null;
    var optSpan = el.closest ? el.closest('label.answer-option > span') : null;
    if (optSpan) return optSpan;
    var promptEl = el.closest ? el.closest('.course-prompt, .question-context, .course-english, .sentence-map-source, .worked-problem') : null;
    if (promptEl) return promptEl;
    for (var cur = el; cur && cur.nodeType === 1; cur = cur.parentElement || cur.parentNode) {
      if (cur.id === 'view' || cur.tagName === 'BODY') break;
      if (BLOCK_TAG_RE.test(cur.tagName)) {
        if (cur.classList && (cur.classList.contains('teaching-sheet') || cur.classList.contains('science-reading') || cur.classList.contains('course-question') || cur.classList.contains('paper-question') || cur.classList.contains('card'))) {
          break;
        }
        return cur;
      }
    }
    return el;
  }

  function collectBlockTextMap(block) {
    var segments = [];
    var parts = [];
    var total = 0;
    function walk(n) {
      if (!n) return;
      if (n.nodeType === 3) {
        var t = String(n.textContent || '');
        if (!t) return;
        segments.push({ node: n, start: total, end: total + t.length, text: t });
        parts.push(t);
        total += t.length;
        return;
      }
      if (n.nodeType !== 1) return;
      if (n !== block) {
        if (n.hidden || (n.hasAttribute && n.hasAttribute('hidden'))) return;
        if (n.matches && n.matches(SKIP_WALK_SEL)) return;
        if (!n.matches && n.closest && n.closest(SKIP_WALK_SEL) === n) return;
      }
      var kids = n.childNodes || [];
      for (var i = 0; i < kids.length; i++) {
        walk(kids[i]);
      }
    }
    walk(block);
    return { text: parts.join(''), segments: segments };
  }

  function findSegmentsInSubtree(map, targetNode) {
    var first = null, last = null;
    for (var i = 0; i < map.segments.length; i++) {
      var seg = map.segments[i];
      if (seg.node === targetNode || (targetNode.contains && targetNode.contains(seg.node))) {
        if (!first) first = seg;
        last = seg;
      }
    }
    return first ? { first: first, last: last } : null;
  }

  function mapPointToIndex(map, node, offset) {
    if (!map || !map.segments.length || !node) return -1;
    for (var i = 0; i < map.segments.length; i++) {
      var seg = map.segments[i];
      if (seg.node === node) {
        var clamped = Math.max(0, Math.min(seg.text.length, Number(offset) || 0));
        return seg.start + clamped;
      }
    }
    /* 当 node 是元素节点时，精确按 child index 映射到最邻近有效文本段（跳过被忽略节点） */
    if (node.nodeType === 1) {
      var kids = node.childNodes || [];
      var idx = Math.max(0, Math.min(kids.length, Number(offset) || 0));
      /* 1) 若落在子列表之后或正处末尾，向左找最后一个有效文本段的 end */
      if (idx >= kids.length) {
        for (var b = kids.length - 1; b >= 0; b--) {
          var prevHit = findSegmentsInSubtree(map, kids[b]);
          if (prevHit) return prevHit.last.end;
        }
        return -1;
      }
      /* 2) 向右查找从 idx 开始的首个有效文本段的 start */
      for (var f = idx; f < kids.length; f++) {
        var fwdHit = findSegmentsInSubtree(map, kids[f]);
        if (fwdHit) return fwdHit.first.start;
      }
      /* 3) 若右侧均为被跳过节点，向左找最近有效文本段的 end */
      for (var l = idx - 1; l >= 0; l--) {
        var backHit = findSegmentsInSubtree(map, kids[l]);
        if (backHit) return backHit.last.end;
      }
    }
    return -1;
  }

  function mapIndexToDomPoint(map, idx, preferEnd) {
    if (!map || !map.segments.length) return null;
    var clamped = Math.max(0, Math.min(map.text.length, idx));
    for (var i = 0; i < map.segments.length; i++) {
      var seg = map.segments[i];
      if (preferEnd ? (clamped >= seg.start && clamped <= seg.end) : (clamped >= seg.start && clamped < seg.end)) {
        return { node: seg.node, offset: clamped - seg.start };
      }
    }
    var last = map.segments[map.segments.length - 1];
    return { node: last.node, offset: last.text.length };
  }

  function isAbbreviationDot(text, dotIdx) {
    if (dotIdx < 0 || text.charAt(dotIdx) !== '.') return false;
    /* 小数点或编号（如 3.14 / 1.5） */
    if (dotIdx > 0 && /\d/.test(text.charAt(dotIdx - 1)) && dotIdx + 1 < text.length && /\d/.test(text.charAt(dotIdx + 1))) {
      return true;
    }
    /* 省略号 ... */
    if ((dotIdx > 0 && text.charAt(dotIdx - 1) === '.') || (dotIdx + 1 < text.length && text.charAt(dotIdx + 1) === '.')) {
      return true;
    }
    /* 向前读取紧邻的字母串 */
    var i = dotIdx - 1;
    while (i >= 0 && /[A-Za-z]/.test(text.charAt(i))) i--;
    var word = text.slice(i + 1, dotIdx);
    if (!word) return false;
    var lower = word.toLowerCase();
    if (ABBREV_WORDS[lower]) return true;
    /* 多段首字母缩写（如 U.S. / e.g. / i.e. / a.m. / J. K.） */
    if (word.length === 1) {
      if (i >= 0 && text.charAt(i) === '.') return true;
      if (dotIdx + 2 < text.length && /[A-Za-z]/.test(text.charAt(dotIdx + 1)) && text.charAt(dotIdx + 2) === '.') return true;
      if (/[A-Z]/.test(word) && dotIdx + 2 < text.length && text.charAt(dotIdx + 1) === ' ' && /[A-Z]/.test(text.charAt(dotIdx + 2))) return true;
    }
    return false;
  }

  function isSentenceTerminator(text, idx) {
    var ch = text.charAt(idx);
    if (ch === '\n' || ch === '\r') return true;
    if (ch === '。' || ch === '！' || ch === '？' || ch === '!' || ch === '?') return true;
    if (ch === '.') {
      if (isAbbreviationDot(text, idx)) return false;
      var next = idx + 1 < text.length ? text.charAt(idx + 1) : '';
      if (!next || /[\s"'”’)\]}，。；！？\n\r]/.test(next)) return true;
    }
    return false;
  }

  function computeSentenceBounds(text, anchorStart, anchorEnd) {
    if (!text) return null;
    var len = text.length;
    var aStart = Math.max(0, Math.min(len, anchorStart));
    var aEnd = Math.max(aStart, Math.min(len, anchorEnd));

    /* 若单点光标落在行尾/句末标点或右引号右侧，先向句内回退，避免句末三击/Alt+单击哑火 */
    if (aStart === aEnd) {
      while (aStart > 0 && (aStart >= len || /[\s"'”’)\]}]/.test(text.charAt(aStart)))) {
        aStart--;
      }
      while (aStart > 0 && isSentenceTerminator(text, aStart)) {
        aStart--;
      }
      aEnd = aStart;
    }

    /* 向前找上一个句末标点 */
    var s = aStart;
    while (s > 0) {
      if (isSentenceTerminator(text, s - 1)) {
        break;
      }
      s--;
    }
    /* 跳过前导空白和残留右引号/括号 */
    while (s < len && /[\s"'”’)\]}]/.test(text.charAt(s))) {
      var c = text.charAt(s);
      if (c === '"' || c === '\u201c' || c === "'" || c === '\u2018') break;
      s++;
    }
    /* 剥离选项序号前缀（支持 A–G，含七选五） */
    var prefixMatch = /^[A-G]\s*[·\.、:]\s+/.exec(text.slice(s));
    if (prefixMatch && s + prefixMatch[0].length <= len) {
      s += prefixMatch[0].length;
    }

    /* 向后找本句句末标点 */
    var e = Math.max(aEnd, s);
    while (e < len) {
      if (isSentenceTerminator(text, e)) {
        if (text.charAt(e) !== '\n' && text.charAt(e) !== '\r') e++;
        while (e < len && /["'”’)\]}]/.test(text.charAt(e))) e++;
        break;
      }
      e++;
    }
    while (e > s && /\s/.test(text.charAt(e - 1))) e--;
    if (e <= s) return null;
    var slice = text.slice(s, e).replace(/\s+/g, ' ').trim();
    if (!slice || !/[A-Za-z]/.test(slice)) return null;
    return { start: s, end: e, text: slice };
  }

  function createDomRangeFromBounds(map, startIdx, endIdx) {
    var d = doc();
    if (!d || typeof d.createRange !== 'function') return null;
    var p1 = mapIndexToDomPoint(map, startIdx, false);
    var p2 = mapIndexToDomPoint(map, endIdx, true);
    if (!p1 || !p2) return null;
    try {
      var r = d.createRange();
      r.setStart(p1.node, p1.offset);
      r.setEnd(p2.node, p2.offset);
      return r;
    } catch (err) {
      return null;
    }
  }

  function applyRangeToSelection(range, opts) {
    if (!range) return false;
    opts = opts || {};
    var sel = getActiveSelection();
    if (!sel || typeof sel.removeAllRanges !== 'function' || typeof sel.addRange !== 'function') return false;
    if (opts.silent) {
      suppressNextSelectionSettle(opts.silentMs || 260);
    }
    try {
      sel.removeAllRanges();
      sel.addRange(range);
      return true;
    } catch (e) {
      return false;
    }
  }

  function cloneRect(r) {
    if (!r) return null;
    var left = Number(r.left);
    var top = Number(r.top);
    var width = Number(r.width);
    var height = Number(r.height);
    var right = r.right != null ? Number(r.right) : (left + (isFinite(width) ? width : 0));
    var bottom = r.bottom != null ? Number(r.bottom) : (top + (isFinite(height) ? height : 0));
    if (!isFinite(left) || !isFinite(top)) return null;
    return {
      left: left,
      top: top,
      right: isFinite(right) ? right : left,
      bottom: isFinite(bottom) ? bottom : top,
      width: isFinite(width) ? width : Math.max(0, right - left),
      height: isFinite(height) ? height : Math.max(0, bottom - top)
    };
  }

  function findSentenceAtPoint(clientX, clientY, fallbackEl) {
    var pt = caretPointFromClient(clientX, clientY);
    var baseEl = elementOfNode(pt ? pt.node : fallbackEl);
    if (!baseEl || !isConnectedNode(baseEl)) return null;
    var block = findSentenceBlock(baseEl);
    if (!block) return null;
    var map = collectBlockTextMap(block);
    if (!map.text || !/[A-Za-z]/.test(map.text)) return null;
    var idx = pt ? mapPointToIndex(map, pt.node, pt.offset) : 0;
    if (idx < 0) idx = 0;
    var bounds = computeSentenceBounds(map.text, idx, idx);
    if (!bounds) return null;
    var range = createDomRangeFromBounds(map, bounds.start, bounds.end);
    var rect = range && typeof range.getBoundingClientRect === 'function'
      ? cloneRect(range.getBoundingClientRect())
      : cloneRect(block.getBoundingClientRect ? block.getBoundingClientRect() : null);
    return {
      text: bounds.text,
      range: range,
      rect: rect,
      block: block,
      anchorNode: block,
      canExpand: false
    };
  }

  function expandRangeToSentence(range, selectedTextRaw) {
    if (!range) return null;
    var startEl = elementOfNode(range.startContainer);
    var endEl = elementOfNode(range.endContainer);
    if (!startEl || !endEl) return null;
    var block = findSentenceBlock(startEl);
    var endBlock = findSentenceBlock(endEl);
    if (!block || !endBlock || block !== endBlock) return null;
    var map = collectBlockTextMap(block);
    if (!map.text || !/[A-Za-z]/.test(map.text)) return null;
    var sIdx = mapPointToIndex(map, range.startContainer, range.startOffset);
    var eIdx = mapPointToIndex(map, range.endContainer, range.endOffset);
    if (sIdx < 0 || eIdx < 0) {
      var needle = String(selectedTextRaw || '').replace(/\s+/g, ' ').trim();
      if (!needle) return null;
      var found = map.text.indexOf(needle);
      if (found < 0) return null;
      sIdx = found;
      eIdx = found + needle.length;
    }
    if (sIdx > eIdx) { var tmp = sIdx; sIdx = eIdx; eIdx = tmp; }
    var bounds = computeSentenceBounds(map.text, sIdx, eIdx);
    if (!bounds) return null;
    var curNorm = String(selectedTextRaw || map.text.slice(sIdx, eIdx)).replace(/\s+/g, ' ').trim();
    var canExpand = bounds.text.length >= curNorm.length + 2 && bounds.text !== curNorm;
    var expandedRange = canExpand ? createDomRangeFromBounds(map, bounds.start, bounds.end) : null;
    var rect = expandedRange && typeof expandedRange.getBoundingClientRect === 'function'
      ? cloneRect(expandedRange.getBoundingClientRect())
      : (typeof range.getBoundingClientRect === 'function' ? cloneRect(range.getBoundingClientRect()) : null);
    return {
      text: bounds.text,
      canExpand: canExpand,
      range: expandedRange,
      rect: rect,
      block: block
    };
  }

  /* ---------------- 选区轻微越界智能裁剪器（精确端点 + 内联无缝拼接） ---------------- */
  function isNodeExcluded(node, excludedSelector, root) {
    var el = elementOfNode(node);
    if (!el || !root || (typeof root.contains === 'function' && !root.contains(el))) return true;
    if (!isElementVisible(el, root.parentElement || root.parentNode)) return true;
    if (excludedSelector && el.closest && el.closest(excludedSelector)) return true;
    return false;
  }

  function closestBlockAncestor(node, root) {
    var cur = elementOfNode(node);
    while (cur && cur !== root) {
      if (BLOCK_TAG_RE.test(cur.tagName)) return cur;
      cur = cur.parentElement || cur.parentNode;
    }
    return root;
  }

  function resolveElementBoundary(container, offset, isEnd) {
    if (!container || container.nodeType !== 1) return null;
    var kids = container.childNodes || [];
    var idx = Math.max(0, Math.min(kids.length, Number(offset) || 0));
    return { container: container, index: idx, isEnd: !!isEnd };
  }

  function isTextNodeInsideRange(tn, range, startBound, endBound) {
    /* 1) 优先用标准 DOM Range.comparePoint 精确判断 TextNode 与 Range 交集 */
    if (typeof range.comparePoint === 'function') {
      try {
        var len = String(tn.textContent || '').length;
        var cmpStart = range.comparePoint(tn, 0);
        var cmpEnd = range.comparePoint(tn, len);
        /* 全部在 range 之前（均 -1）或全部在 range 之后（均 1），排除；
           同时排除刚好擦到尾端 0 字符（cmpStart === 1）或首端 0 字符（cmpEnd === -1） */
        if (cmpEnd < 0 || cmpStart > 0) return false;
        if (cmpStart === 0 && cmpEnd === 0 && len === 0) return false;
        return true;
      } catch (e) {}
    }
    /* 2) ElementNode 端点 child index 裁剪（兼容无 comparePoint 的轻量 DOM 环境） */
    if (startBound && startBound.container.contains && startBound.container.contains(tn)) {
      var sKids = startBound.container.childNodes || [];
      for (var si = 0; si < sKids.length; si++) {
        if (sKids[si] === tn || (sKids[si].contains && sKids[si].contains(tn))) {
          if (si < startBound.index) return false;
          break;
        }
      }
    }
    if (endBound && endBound.container.contains && endBound.container.contains(tn)) {
      var eKids = endBound.container.childNodes || [];
      for (var ei = 0; ei < eKids.length; ei++) {
        if (eKids[ei] === tn || (eKids[ei].contains && eKids[ei].contains(tn))) {
          if (ei >= endBound.index) return false;
          break;
        }
      }
    }
    if (typeof range.intersectsNode === 'function') {
      try { return !!range.intersectsNode(tn); } catch (e2) {}
    }
    return true;
  }

  function trimRangeToValidText(range, opts) {
    opts = opts || {};
    var root = opts.root || null;
    if (!range || !root) return null;
    var excludedSel = opts.excludedSelector || '';
    var checkUnsubmitted = typeof opts.isUnsubmittedQuestion === 'function' ? opts.isUnsubmittedQuestion : null;
    var startBound = resolveElementBoundary(range.startContainer, range.startOffset, false);
    var endBound = resolveElementBoundary(range.endContainer, range.endOffset, true);

    var textNodes = [];
    function walk(n) {
      if (!n) return;
      if (n.nodeType === 3) {
        if (!n.textContent) return;
        if (!isTextNodeInsideRange(n, range, startBound, endBound)) return;
        textNodes.push(n);
        return;
      }
      if (n.nodeType !== 1) return;
      if (n.hidden || (n.hasAttribute && n.hasAttribute('hidden'))) return;
      var kids = n.childNodes || [];
      for (var i = 0; i < kids.length; i++) walk(kids[i]);
    }

    var common = elementOfNode(range.commonAncestorContainer);
    var scanRoot = (common && root.contains && root.contains(common)) ? common : root;
    walk(scanRoot);
    if (!textNodes.length) return null;

    var outParts = [];
    var prevBlock = null;
    var firstNode = null, firstOffset = 0, lastNode = null, lastOffset = 0;

    for (var i = 0; i < textNodes.length; i++) {
      var tn = textNodes[i];
      var parentEl = elementOfNode(tn);
      /* 严守未提交题硬屏蔽红线：一旦有效文本落在未提交题内，直接硬拒绝整个选区 */
      if (checkUnsubmitted && parentEl && tn.textContent.trim()) {
        for (var anc = parentEl; anc && anc !== (root.parentElement || root.parentNode); anc = anc.parentElement || anc.parentNode) {
          if (checkUnsubmitted(anc)) return null;
        }
      }
      if (isNodeExcluded(tn, excludedSel, root)) continue;

      var raw = String(tn.textContent || '');
      var sOff = (tn === range.startContainer) ? Math.max(0, Math.min(raw.length, range.startOffset || 0)) : 0;
      var eOff = (tn === range.endContainer) ? Math.max(0, Math.min(raw.length, range.endOffset != null ? range.endOffset : raw.length)) : raw.length;
      if (eOff <= sOff) continue;
      var slice = raw.slice(sOff, eOff);
      var curBlock = closestBlockAncestor(tn, root);

      /* 仅当节点含非空内容时更新有效范围起止点；行内空白节点照常保留以维持词间空格，不额外插空格拆词 */
      if (slice.trim()) {
        if (!firstNode) { firstNode = tn; firstOffset = sOff; }
        lastNode = tn;
        lastOffset = eOff;
      } else if (!firstNode) {
        continue;
      }

      if (outParts.length > 0 && prevBlock && curBlock !== prevBlock) {
        var prevStr = outParts[outParts.length - 1];
        if (!/\s$/.test(prevStr) && !/^\s/.test(slice)) {
          outParts.push(' ');
        }
      }
      outParts.push(slice);
      prevBlock = curBlock;
    }

    if (!firstNode || !lastNode) return null;
    var trimmedText = outParts.join('').replace(/\s+/g, ' ').trim();
    if (!trimmedText) return null;

    var trimmedRange = null;
    var d = doc();
    if (d && typeof d.createRange === 'function') {
      try {
        trimmedRange = d.createRange();
        trimmedRange.setStart(firstNode, firstOffset);
        trimmedRange.setEnd(lastNode, lastOffset);
      } catch (e) {
        trimmedRange = null;
      }
    }
    var rect = (trimmedRange && typeof trimmedRange.getBoundingClientRect === 'function')
      ? cloneRect(trimmedRange.getBoundingClientRect())
      : (typeof range.getBoundingClientRect === 'function' ? cloneRect(range.getBoundingClientRect()) : null);
    if (!rect || (rect.width === 0 && rect.height === 0)) {
      var fEl = elementOfNode(firstNode);
      if (fEl && fEl.getBoundingClientRect) rect = cloneRect(fEl.getBoundingClientRect());
    }
    return {
      text: trimmedText,
      startNode: firstNode,
      endNode: lastNode,
      startEl: elementOfNode(firstNode),
      endEl: elementOfNode(lastNode),
      range: trimmedRange || range,
      rect: rect
    };
  }

  /* ---------------- selectionchange 防抖调度 ---------------- */
  function scheduleSelectionSettle() {
    if (settleTimer != null) {
      global.clearTimeout(settleTimer);
      settleTimer = null;
    }
    if (pointerDown) return;
    if (nowMs() < suppressSettleUntil) return;
    if (typeof global.setTimeout !== 'function') return;
    settleTimer = global.setTimeout(function () {
      settleTimer = null;
      if (pointerDown || nowMs() < suppressSettleUntil || isPenOrInkBusy(null)) return;
      for (var i = 0; i < settleCallbacks.length; i++) {
        try { settleCallbacks[i](); } catch (e) {}
      }
    }, SELECTION_SETTLE_MS);
  }

  function onSelectionSettled(cb) {
    if (typeof cb !== 'function') return;
    if (settleCallbacks.indexOf(cb) < 0) settleCallbacks.push(cb);
  }

  /* ---------------- 全局指针与选项防误选监听（防数位笔合成事件污染与窗外松手卡死） ---------------- */
  function clearPointerDown() {
    pointerDown = null;
  }

  function handleDown(e) {
    if (!e || (e.button != null && e.button !== 0)) return;
    var pt = e.pointerType || '';
    if (pt === 'pen') {
      lastPenEventAt = nowMs();
      lastDragAt = 0;
      lastClickSuppressUntil = 0;
      pointerDown = null;
      return;
    }
    /* 兼容模式下屏蔽紧随数位笔 500ms 内的合成 mouse 事件 */
    if (!pt && lastPenEventAt > 0 && (nowMs() - lastPenEventAt) <= PEN_SYNTH_MOUSE_GUARD_MS) {
      return;
    }
    /* 新一轮按下立即清零上一轮拖拽抑制窗，绝不误杀手速快时的下一次独立点击 */
    lastDragAt = 0;
    lastClickSuppressUntil = 0;
    pointerDown = {
      x: Number(e.clientX) || 0,
      y: Number(e.clientY) || 0,
      maxDist: 0,
      dragged: false,
      pointerType: pt || 'mouse',
      ts: nowMs(),
      target: e.target || null
    };
  }

  function handleMove(e) {
    if (!pointerDown || !e) return;
    if (e.pointerType === 'pen') return;
    /* 自愈兜底：若窗口外松手漏发 pointerup，下一次 move 发现左键已抬起立即收尾 */
    if (typeof e.buttons === 'number' && (e.buttons & 1) === 0) {
      handleUp(e);
      return;
    }
    var dx = (Number(e.clientX) || 0) - pointerDown.x;
    var dy = (Number(e.clientY) || 0) - pointerDown.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > pointerDown.maxDist) pointerDown.maxDist = dist;
    if (pointerDown.maxDist >= DRAG_THRESHOLD_PX) {
      pointerDown.dragged = true;
    }
  }

  function handleUp(e) {
    if (e && e.pointerType === 'pen') {
      lastPenEventAt = nowMs();
      pointerDown = null;
      return;
    }
    if (!pointerDown) return;
    if (e && e.clientX != null && e.clientY != null) {
      var dx = (Number(e.clientX) || 0) - pointerDown.x;
      var dy = (Number(e.clientY) || 0) - pointerDown.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > pointerDown.maxDist) pointerDown.maxDist = dist;
    }
    var wasDragged = pointerDown.dragged || pointerDown.maxDist >= DRAG_THRESHOLD_PX;
    pointerDown = null;
    if (wasDragged) {
      lastDragAt = nowMs();
      lastClickSuppressUntil = lastDragAt + RECENT_DRAG_WINDOW_MS;
    }
  }

  function bindGlobalEvents() {
    var d = doc();
    if (eventsBound || !d || typeof d.addEventListener !== 'function') return;
    eventsBound = true;

    d.addEventListener('pointerdown', handleDown, true);
    d.addEventListener('pointermove', handleMove, true);
    d.addEventListener('pointerup', handleUp, true);
    d.addEventListener('pointercancel', clearPointerDown, true);

    /* 仅在无原生 PointerEvent 的旧环境/极简沙箱退化绑定 mouse 监听，彻底杜绝 WebView2 数位笔合成 mousedown 污染 */
    if (typeof global.PointerEvent !== 'function') {
      d.addEventListener('mousedown', function (e) {
        if (!pointerDown) handleDown(e);
      }, true);
      d.addEventListener('mousemove', function (e) {
        if (pointerDown) handleMove(e);
      }, true);
      d.addEventListener('mouseup', function (e) {
        if (pointerDown) handleUp(e);
      }, true);
    }

    /* 窗外松手 / Alt+Tab 失焦 / 切标签自愈复位，绝不卡死 pointerDown */
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('blur', clearPointerDown);
      global.addEventListener('pointerup', handleUp, true);
      if (typeof global.PointerEvent !== 'function') {
        global.addEventListener('mouseup', handleUp, true);
      }
    }
    d.addEventListener('visibilitychange', function () {
      if (d.hidden) clearPointerDown();
    });

    /* 全六科选择题 <label class="answer-option"> 拖拽与 K5(F9) 查词防误选守卫（捕获阶段） */
    d.addEventListener('click', function (e) {
      if (!e || !e.target) return;
      var target = e.target;
      if (isPenOrInkBusy(target)) return;
      var label = target.closest ? target.closest('label.answer-option') : null;
      if (!label) return;
      var lookupHold = isLookupHoldNow();
      var tag = String(target.tagName || '').toUpperCase();
      if (tag === 'INPUT') {
        if (lookupHold && e.preventDefault) e.preventDefault();
        return;
      }
      if (lookupHold || shouldSuppressClickForSelection(e) || e.altKey) {
        if (e.preventDefault) e.preventDefault();
      }
    }, true);

    d.addEventListener('selectionchange', function () {
      if (!settleCallbacks.length) return;
      scheduleSelectionSettle();
    });
  }

  bindGlobalEvents();

  global.TextSelectionCore = {
    DRAG_THRESHOLD_PX: DRAG_THRESHOLD_PX,
    isRecentDrag: isRecentDrag,
    isPointerDownActive: isPointerDownActive,
    hasNonCollapsedSelection: hasNonCollapsedSelection,
    shouldSuppressClickForSelection: shouldSuppressClickForSelection,
    markSyntheticDragSuppress: markSyntheticDragSuppress,
    suppressNextSelectionSettle: suppressNextSelectionSettle,
    isPenOrInkBusy: isPenOrInkBusy,
    caretPointFromClient: caretPointFromClient,
    findSentenceBlock: findSentenceBlock,
    computeSentenceBounds: computeSentenceBounds,
    findSentenceAtPoint: findSentenceAtPoint,
    expandRangeToSentence: expandRangeToSentence,
    applyRangeToSelection: applyRangeToSelection,
    trimRangeToValidText: trimRangeToValidText,
    onSelectionSettled: onSelectionSettled,
    cloneRect: cloneRect,
    _resetForTest: function () {
      pointerDown = null;
      lastDragAt = 0;
      lastPenEventAt = 0;
      lastClickSuppressUntil = 0;
      suppressSettleUntil = 0;
      if (settleTimer != null) {
        global.clearTimeout(settleTimer);
        settleTimer = null;
      }
    }
  };
})(window);
