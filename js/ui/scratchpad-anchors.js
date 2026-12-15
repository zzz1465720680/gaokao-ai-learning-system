/* ==========================================================================
   scratchpad-anchors.js — 原题批注区块锚定、滚动容器解析与坐标投影核心（TD-04 拆分）
   零外部依赖，严格 ES5 IIFE。通过 ScratchpadAnchors.create(deps) 注入 DOM 与画布只读视图。
   ========================================================================== */
(function (global) {
  'use strict';

  var DEFAULT_FIGURE_SEL = '.lesson-figure, .question-figure, .topic-figure, .teaching-diagram, .solid-geometry-figure, .physics-kinematics-figure, .ec-diagram-card';
  var DEFAULT_EXAMPLE_SEL = '.worked-example, .lesson-example';
  var DEFAULT_SECTION_SEL = '.lesson-part, .cwb-passage, .cwb-card, .cwb-article, .card, section';
  var DEFAULT_CONTENT_SEL = '.unified-lesson-player, .science-reading, .teaching-sheet, .cwb-shell, .paper-study, .course-study, .library-page, .learning-focus';
  var DEFAULT_INNER_SCROLL_SEL = '.cwb-read-scroll, .cwb-pane-scroll, .cwb-rail-scroll, .cwb-sheet-subpage, .cwb-sheet-columns, .chinese-dual-left-body, .chinese-dual-right-body, .hw-dual-stem';

  function create(deps) {
    deps = deps || {};
    var doc = deps.doc || function () { return global.document || null; };
    var matchesSel = deps.matchesSel;
    var closestEl = deps.closestEl;
    var round1 = deps.round1 || function (n) { return Math.round(Number(n || 0) * 10) / 10; };
    var round4 = deps.round4 || function (n) { return Math.round(Number(n || 0) * 10000) / 10000; };
    var CONTENT_ROOT_SELECTOR = deps.CONTENT_ROOT_SELECTOR || DEFAULT_CONTENT_SEL;
    var EXAMPLE_SELECTOR = deps.EXAMPLE_SELECTOR || DEFAULT_EXAMPLE_SEL;
    var FIGURE_SELECTOR = deps.FIGURE_SELECTOR || DEFAULT_FIGURE_SEL;
    var INNER_SCROLL_SELECTOR = deps.INNER_SCROLL_SELECTOR || DEFAULT_INNER_SCROLL_SEL;
    var SECTION_SELECTOR = deps.SECTION_SELECTOR || DEFAULT_SECTION_SEL;
    var getAnnotCanvas = deps.getAnnotCanvas || function () { return null; };
    var getAnnotBounds = deps.getAnnotBounds || function () { return { left: 0, top: 0, width: 800, height: 600 }; };
    var getAnnotCanvasSize = deps.getAnnotCanvasSize || function () { return { w: 800, h: 600 }; };
    var isViewObserverActive = deps.isViewObserverActive || function () { return false; };

    var cachedViewEl = null;
    var cachedValidSections = null;
    var cachedValidSectionsView = null;
    var insetCache = (typeof WeakMap === 'function') ? new WeakMap() : null;

  function isHiddenEl(el) {
    return !el || !!el.hidden || (typeof el.getAttribute === 'function' && el.getAttribute('hidden') !== null);
  }

  function getCachedRect(el, cache) {
    if (!el || typeof el.getBoundingClientRect !== 'function') return null;
    if (cache) {
      if (!cache._rectMap && typeof Map === 'function') cache._rectMap = new Map();
      if (cache._rectMap && cache._rectMap.has(el)) return cache._rectMap.get(el);
      var r = el.getBoundingClientRect();
      if (cache._rectMap) cache._rectMap.set(el, r);
      return r;
    }
    return el.getBoundingClientRect();
  }

  function findVisibleDualOverlay() {
    var d = doc();
    if (!d || typeof d.querySelectorAll !== 'function') return null;
    var list = d.querySelectorAll('.hw-dual-overlay');
    for (var i = list.length - 1; i >= 0; i--) {
      if (list[i] && !isHiddenEl(list[i])) return list[i];
    }
    return null;
  }

  function findVisibleDualStem(overlayEl) {
    var ov = overlayEl || findVisibleDualOverlay();
    if (!ov || isHiddenEl(ov) || typeof ov.querySelector !== 'function') return null;
    var stem = ov.querySelector('.hw-dual-stem');
    return (stem && !isHiddenEl(stem)) ? stem : null;
  }

  function resolveDualQuestionId(overlayEl, stemEl) {
    var targets = [stemEl, overlayEl];
    for (var i = 0; i < targets.length; i++) {
      var t = targets[i];
      if (!t) continue;
      if (typeof t.getAttribute === 'function') {
        var qid = t.getAttribute('data-question-id');
        if (qid) return String(qid);
      }
      if (typeof t.querySelector === 'function') {
        var inner = t.querySelector('[data-question-id]');
        if (inner && inner.getAttribute && inner.getAttribute('data-question-id')) {
          return String(inner.getAttribute('data-question-id'));
        }
      }
    }
    if (global.HandwritingPad && typeof HandwritingPad.getActiveDualInstance === 'function') {
      try {
        var inst = HandwritingPad.getActiveDualInstance();
        if (inst) {
          if (inst.questionId) return String(inst.questionId);
          var host = inst.rootEl ? closestEl(inst.rootEl, '[data-question-id]') : null;
          if (host && host.getAttribute && host.getAttribute('data-question-id')) {
            return String(host.getAttribute('data-question-id'));
          }
        }
      } catch (e) {}
    }
    return '';
  }

  function viewRootEl() {
    if (cachedViewEl && cachedViewEl.isConnected !== false && cachedViewEl.id === 'view') {
      return cachedViewEl;
    }
    var d = doc();
    var el = (d && d.getElementById && d.getElementById('view')) || (d && d.body) || null;
    if (el && el.id === 'view') cachedViewEl = el;
    else cachedViewEl = null;
    return el;
  }

  function invalidateSectionCache() {
    cachedValidSections = null;
    cachedValidSectionsView = null;
  }

  function invalidateGeometryCache() {
    invalidateSectionCache();
    insetCache = (typeof WeakMap === 'function') ? new WeakMap() : null;
  }

  function hitUnderlyingElement(clientX, clientY) {
    var d = doc();
    if (!d) return null;
    var _ac = getAnnotCanvas();
    if (typeof d.elementsFromPoint === 'function') {
      try {
        var stack = d.elementsFromPoint(clientX, clientY) || [];
        for (var i = 0; i < stack.length; i++) {
          var el = stack[i];
          if (!el || el === _ac || el.id === 'scratchpadAnnotSvg' || el.id === 'pageAnnotDualSvg' ||
              el.id === 'scratchpadEraserRing' || el.id === 'tabletScrollShield' || el.id === 'doubtPinsLayer') continue;
          if (el.getAttribute && el.getAttribute('data-ink-passthrough') === '1') continue;
          if (el.closest && el.closest('#scratchpadAnnotSvg, #pageAnnotDualSvg, #scratchpadEraserRing, #doubtPinsLayer, [data-ink-passthrough="1"]')) continue;
          return el;
        }
      } catch (e0) {}
    }
    if (typeof d.elementFromPoint !== 'function') return null;
    var needBypass = !!(_ac && !_ac.hidden && _ac.classList && _ac.classList.contains('is-drawing'));
    var prevPe = needBypass ? _ac.style.pointerEvents : '';
    if (needBypass) _ac.style.pointerEvents = 'none';
    var hit = null;
    try { hit = d.elementFromPoint(clientX, clientY); } catch (e) {}
    if (needBypass) _ac.style.pointerEvents = prevPe;
    return hit;
  }

  function indexInQuery(root, selector, target) {
    if (!root || typeof root.querySelectorAll !== 'function' || !target) return -1;
    var list = root.querySelectorAll(selector);
    for (var i = 0; i < list.length; i++) {
      if (list[i] === target) return i;
    }
    return -1;
  }

  function isActiveSplitStemPane(el) {
    if (!el || el.nodeType !== 1 || !el.classList || !el.classList.contains('question-stem-pane')) return false;
    var p = el.parentElement || el.parentNode;
    if (!p || p.nodeType !== 1 || !p.classList) return false;
    return p.classList.contains('is-split-compare') && !p.classList.contains('is-split-compact');
  }

  function findActiveSplitStemPane(el, stopAt) {
    var pane = closestEl(el, '.question-stem-pane', stopAt);
    return (pane && isActiveSplitStemPane(pane)) ? pane : null;
  }

  function readBoxContentInset(el) {
    if (!el || typeof global.getComputedStyle !== 'function') {
      return { left: 0, top: 0, right: 0, bottom: 0 };
    }
    if (insetCache) {
      var cached = insetCache.get(el);
      if (cached) return cached;
    }
    try {
      var cs = global.getComputedStyle(el);
      if (!cs) return { left: 0, top: 0, right: 0, bottom: 0 };
      var res = {
        left: (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.paddingLeft) || 0),
        top: (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.paddingTop) || 0),
        right: (parseFloat(cs.borderRightWidth) || 0) + (parseFloat(cs.paddingRight) || 0),
        bottom: (parseFloat(cs.borderBottomWidth) || 0) + (parseFloat(cs.paddingBottom) || 0)
      };
      if (insetCache) insetCache.set(el, res);
      return res;
    } catch (e) {
      return { left: 0, top: 0, right: 0, bottom: 0 };
    }
  }

  function queryStandaloneFigures(viewEl) {
    if (!viewEl || typeof viewEl.querySelectorAll !== 'function') return [];
    var raw = viewEl.querySelectorAll(FIGURE_SELECTOR);
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      var f = raw[i];
      if (!f || f.nodeType !== 1) continue;
      if (closestEl(f, '[data-question-id]', viewEl)) continue;
      if (closestEl(f, EXAMPLE_SELECTOR, viewEl)) continue;
      if (closestEl(f, '.worked-construction', viewEl)) continue;
      out.push(f);
    }
    return out;
  }

  function scrollboxKeyOf(el) {
    if (!el || !el.classList) return 'cwb-rail-scroll';
    if (el.classList.contains('hw-dual-stem')) return 'hw-dual-stem';
    if (el.classList.contains('hw-dual-col-scroll')) return 'hw-dual-col-scroll';
    if (el.classList.contains('cwb-read-scroll')) return 'cwb-read-scroll';
    if (el.classList.contains('cwb-pane-scroll')) return 'cwb-pane-scroll';
    if (el.classList.contains('cwb-sheet-subpage')) return 'cwb-sheet-subpage';
    if (el.classList.contains('cwb-sheet-columns')) return 'cwb-sheet-columns';
    if (el.classList.contains('chinese-dual-left-body')) return 'chinese-dual-left-body';
    if (el.classList.contains('chinese-dual-right-body')) return 'chinese-dual-right-body';
    return 'cwb-rail-scroll';
  }

  function minRectTop(scopeEl, selector) {
    if (!scopeEl || typeof scopeEl.querySelectorAll !== 'function') return null;
    var list = scopeEl.querySelectorAll(selector);
    var minTop = Infinity;
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (!el || el.hidden || typeof el.getBoundingClientRect !== 'function') continue;
      var r = el.getBoundingClientRect();
      if (!r || r.width < 24 || r.height < 16) continue;
      if (r.top < minTop) minTop = r.top;
    }
    return isFinite(minTop) ? minTop : null;
  }

  function isExcludedSectionAnchor(el, viewEl) {
    if (!el || el.nodeType !== 1) return true;
    if (el.hidden) return true;
    if (el.id === 'scratchpadAnnotSvg' || el.id === 'doubtPinsLayer') return true;
    if (el.classList && (
      el.classList.contains('study-doubts') ||
      el.classList.contains('doubt-pins-layer') ||
      el.classList.contains('scratchpad-annot-svg') ||
      el.classList.contains('doubt-capture-popover') ||
      el.classList.contains('doubt-detail-popover') ||
      el.classList.contains('science-finish-form') ||
      el.classList.contains('worked-construction') ||
      el.classList.contains('science-example-revision') ||
      el.classList.contains('science-round-state') ||
      el.classList.contains('physics-check-result-card') ||
      el.classList.contains('topic-settlement-card')
    )) return true;
    if (el.closest && el.closest('.study-doubts, .doubt-pins-layer, .scratchpad-annot-svg, .doubt-capture-popover, .doubt-detail-popover, .science-finish-form, .worked-construction, .science-example-revision, .science-round-state, .physics-check-result-card, .topic-settlement-card')) return true;
    /* 题卡内部动态展开的解析子 <section> 不纳入 sec:N 索引，避免提交出解析后下方区块索引整体漂移 */
    var parent = el.parentElement || el.parentNode;
    var root = viewEl || viewRootEl();
    if (parent && parent.nodeType === 1 && closestEl(parent, '[data-question-id]', root)) return true;
    return false;
  }

  function queryValidSections(viewEl) {
    if (!viewEl || typeof viewEl.querySelectorAll !== 'function') return [];
    if (isViewObserverActive() && cachedValidSections && cachedValidSectionsView === viewEl) {
      return cachedValidSections;
    }
    var raw = viewEl.querySelectorAll(SECTION_SELECTOR);
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      if (!isExcludedSectionAnchor(raw[i], viewEl)) out.push(raw[i]);
    }
    if (isViewObserverActive()) {
      cachedValidSections = out;
      cachedValidSectionsView = viewEl;
    }
    return out;
  }

  function findNearestQuestionAnchorByY(scopeEl, clientY, maxGapPx, outRef, skipInnerScroll) {
    if (!scopeEl || typeof scopeEl.querySelectorAll !== 'function') return null;
    var qs = scopeEl.querySelectorAll('[data-question-id]');
    if (!qs || !qs.length) return null;
    var limit = typeof maxGapPx === 'number' ? maxGapPx : 48;
    var root = skipInnerScroll ? viewRootEl() : null;
    var bestEl = null;
    var bestScore = Infinity;
    for (var i = 0; i < qs.length; i++) {
      var el = qs[i];
      if (!el || el.hidden || typeof el.getBoundingClientRect !== 'function') continue;
      if (skipInnerScroll && closestEl(el, INNER_SCROLL_SELECTOR, root)) continue;
      var qid = el.getAttribute ? el.getAttribute('data-question-id') : '';
      if (!qid) continue;
      var r = el.getBoundingClientRect();
      if (!r || r.width < 24 || r.height < 16) continue;
      var dist = 0;
      if (clientY < r.top) dist = r.top - clientY;
      else if (clientY > r.bottom) dist = clientY - r.bottom;
      if (dist > limit) continue;
      var score = dist > 0 ? (100000 + dist) : r.height;
      if (score < bestScore) {
        bestScore = score;
        bestEl = el;
      }
    }
    if (!bestEl) return null;
    if (outRef) outRef.el = bestEl;
    return { kind: 'question', key: String(bestEl.getAttribute('data-question-id')), norm: false };
  }

  function findNearestExampleAnchorByY(scopeEl, viewEl, clientY, maxGapPx, outRef) {
    if (!scopeEl || typeof scopeEl.querySelectorAll !== 'function') return null;
    var exs = scopeEl.querySelectorAll(EXAMPLE_SELECTOR);
    if (!exs || !exs.length) return null;
    var limit = typeof maxGapPx === 'number' ? maxGapPx : 48;
    var bestEl = null;
    var bestScore = Infinity;
    for (var i = 0; i < exs.length; i++) {
      var el = exs[i];
      if (!el || el.hidden || typeof el.getBoundingClientRect !== 'function') continue;
      var r = el.getBoundingClientRect();
      if (!r || r.width < 24 || r.height < 16) continue;
      var dist = 0;
      if (clientY < r.top) dist = r.top - clientY;
      else if (clientY > r.bottom) dist = clientY - r.bottom;
      if (dist > limit) continue;
      var score = dist > 0 ? (100000 + dist) : r.height;
      if (score < bestScore) {
        bestScore = score;
        bestEl = el;
      }
    }
    if (!bestEl) return null;
    var idx = indexInQuery(viewEl || viewRootEl(), EXAMPLE_SELECTOR, bestEl);
    if (idx < 0) return null;
    if (outRef) outRef.el = bestEl;
    return { kind: 'example', key: 'ex:' + idx, norm: false };
  }

  function findNearestContentAnchorByY(viewEl, clientY, outRef) {
    if (!viewEl) return null;
    var secs = queryValidSections(viewEl);
    var bestIdx = -1;
    var bestDist = Infinity;
    for (var i = 0; i < secs.length; i++) {
      var el = secs[i];
      if (!el || typeof el.getBoundingClientRect !== 'function') continue;
      var r = el.getBoundingClientRect();
      if (!r || r.width < 40 || r.height < 16) continue;
      var dist = 0;
      if (clientY < r.top) dist = r.top - clientY;
      else if (clientY > r.bottom) dist = clientY - r.bottom;
      /* 同在覆盖区间内时优先选更贴近具体小节（高度更小、不选巨无霸外框），否则按垂直距离最近 */
      var score = dist > 0 ? (100000 + dist) : r.height;
      if (score < bestDist) {
        bestDist = score;
        bestIdx = i;
      }
    }
    /* 若落笔处未被任何常规 <section> 直接覆盖（如每日英语页 div.question-single[data-question-id]），优先就近锚定文档流题卡 */
    if (bestIdx < 0 || bestDist >= 100000) {
      var qMaxGap = bestIdx >= 0 ? Math.min(48, Math.max(0, bestDist - 100000)) : 48;
      var nearFlowQ = findNearestQuestionAnchorByY(viewEl, clientY, qMaxGap, outRef, true);
      if (nearFlowQ) return nearFlowQ;
    }
    if (bestIdx >= 0) {
      var bestEl = secs[bestIdx];
      /* 命中带 data-question-id 的题卡时直接用稳定的题号锚定，避免退化为易漂移的 sec:N */
      if (bestEl && bestEl.getAttribute && bestEl.getAttribute('data-question-id')) {
        if (outRef) outRef.el = bestEl;
        return { kind: 'question', key: String(bestEl.getAttribute('data-question-id')), norm: false };
      }
      /* 命中包裹多道题的练习区外框（如 .lesson-part）时，位于首题以下一律下钻到最近题卡，提交上题展开解析后下题及留白笔迹不错位 */
      if (bestEl && bestEl.querySelector && bestEl.querySelector('[data-question-id]')) {
        var firstQTop = minRectTop(bestEl, '[data-question-id]');
        var qGapLimit = (firstQTop != null && clientY >= firstQTop - 16) ? Infinity : 48;
        var nearQ = findNearestQuestionAnchorByY(bestEl, clientY, qGapLimit, outRef);
        if (nearQ) return nearQ;
      }
      /* 命中例题区外框时下钻到具体例题卡片，避免遮盖自测展开上例后下例笔迹漂移 */
      if (bestEl && bestEl.querySelector && bestEl.querySelector(EXAMPLE_SELECTOR)) {
        var firstExTop = minRectTop(bestEl, EXAMPLE_SELECTOR);
        var exGapLimit = (firstExTop != null && clientY >= firstExTop - 16) ? Infinity : 48;
        var nearEx = findNearestExampleAnchorByY(bestEl, viewEl, clientY, exGapLimit, outRef);
        if (nearEx) return nearEx;
      }
      if (outRef) outRef.el = bestEl;
      return { kind: 'section', key: 'sec:' + bestIdx, norm: false };
    }
    if (typeof viewEl.querySelector === 'function') {
      var contentRoot = viewEl.querySelector(CONTENT_ROOT_SELECTOR);
      if (contentRoot && contentRoot.getBoundingClientRect && contentRoot.getBoundingClientRect().width >= 40) {
        if (outRef) outRef.el = contentRoot;
        return { kind: 'content', key: 'content', norm: false };
      }
    }
    return null;
  }

  function detectAnchorAt(clientX, clientY, outRef) {
    var viewEl = viewRootEl();
    var hit = hitUnderlyingElement(clientX, clientY);
    /* 0) 双栏答题工作台左栏题干（.hw-dual-stem 挂于 body，独立于 #view） */
    var dualStem = hit ? closestEl(hit, '.hw-dual-stem') : null;
    if (!dualStem) {
      var visDual = findVisibleDualStem();
      if (visDual && typeof visDual.getBoundingClientRect === 'function') {
        var dsr = visDual.getBoundingClientRect();
        if (dsr && clientX >= dsr.left && clientX <= dsr.right && clientY >= dsr.top && clientY <= dsr.bottom) {
          dualStem = visDual;
        }
      }
    }
    if (dualStem && !isHiddenEl(dualStem)) {
      var dualOv = closestEl(dualStem, '.hw-dual-overlay');
      var dualQId = resolveDualQuestionId(dualOv, dualStem);
      var dFig = hit ? closestEl(hit, FIGURE_SELECTOR, dualStem) : null;
      if (dFig && dFig.getBoundingClientRect) {
        var dMedia = (dFig.querySelector && dFig.querySelector('img, svg')) || dFig;
        var dmr = dMedia.getBoundingClientRect ? dMedia.getBoundingClientRect() : dFig.getBoundingClientRect();
        if (dmr && dmr.width >= 24 && dmr.height >= 24) {
          if (outRef) outRef.el = dMedia;
          var dfIdx = Math.max(0, indexInQuery(dualStem, FIGURE_SELECTOR, dFig));
          return dualQId
            ? { kind: 'figure', key: 'q:' + dualQId + ':fig:' + dfIdx, norm: true }
            : { kind: 'dual-figure', key: 'dual:fig:' + dfIdx, norm: true };
        }
      }
      if (outRef) outRef.el = dualStem;
      return { kind: 'dual-stem', key: dualQId || 'active', norm: false };
    }
    if (hit && viewEl && typeof viewEl.contains === 'function' && viewEl.contains(hit)) {
      /* 1) 配图优先：归一化坐标，开合右侧白板引起图片缩放时箭头仍死死贴图 */
      var figEl = closestEl(hit, FIGURE_SELECTOR, viewEl);
      if (figEl && figEl.getBoundingClientRect) {
        var mediaEl = (figEl.querySelector && figEl.querySelector('img, svg')) || figEl;
        var mr = mediaEl.getBoundingClientRect ? mediaEl.getBoundingClientRect() : figEl.getBoundingClientRect();
        if (mr && mr.width >= 24 && mr.height >= 24) {
          if (outRef) outRef.el = mediaEl;
          var qParent = closestEl(figEl, '[data-question-id]', viewEl);
          if (qParent && qParent.getAttribute('data-question-id')) {
            var qid0 = qParent.getAttribute('data-question-id');
            var fIdx0 = indexInQuery(qParent, FIGURE_SELECTOR, figEl);
            return { kind: 'figure', key: 'q:' + qid0 + ':fig:' + Math.max(0, fIdx0), norm: true };
          }
          var exParent = closestEl(figEl, EXAMPLE_SELECTOR, viewEl);
          if (exParent && exParent !== viewEl) {
            var exFigOwnerIdx = indexInQuery(viewEl, EXAMPLE_SELECTOR, exParent);
            var fIdxEx = indexInQuery(exParent, FIGURE_SELECTOR, figEl);
            if (exFigOwnerIdx >= 0 && fIdxEx >= 0) {
              return { kind: 'figure', key: 'ex:' + exFigOwnerIdx + ':fig:' + fIdxEx, norm: true };
            }
          }
          var standaloneFigs = queryStandaloneFigures(viewEl);
          var fIdx = standaloneFigs.indexOf(figEl);
          if (fIdx < 0) fIdx = indexInQuery(viewEl, FIGURE_SELECTOR, figEl);
          return { kind: 'figure', key: 'fig:' + Math.max(0, fIdx), norm: true };
        }
      }

      /* 2) 题目区块（[data-question-id]）：按题卡左上角像素偏移，下方展开解析不撑歪题干笔迹；
            凡落在 .question-stem-pane / .question-work-pane 内分别锚定 question-stem / question-work（以内容盒 content-box 为原点），
            确保左右对照 ⇄ 单列/紧凑切换与粘性吸顶/内滚时题干与作答/解析区笔迹均零错位 */
      var qEl = closestEl(hit, '[data-question-id]', viewEl);
      if (qEl && qEl.getAttribute && qEl.getAttribute('data-question-id')) {
        var qKey0 = String(qEl.getAttribute('data-question-id'));
        var stemPane = closestEl(hit, '.question-stem-pane', qEl);
        if (stemPane) {
          if (outRef) outRef.el = stemPane;
          return { kind: 'question-stem', key: qKey0, norm: false };
        }
        var workPane = closestEl(hit, '.question-work-pane', qEl);
        if (workPane) {
          if (outRef) outRef.el = workPane;
          return { kind: 'question-work', key: qKey0, norm: false };
        }
        if (outRef) outRef.el = qEl;
        return { kind: 'question', key: qKey0, norm: false };
      }

      /* 2b) 语文训练工作台（轨 2）右栏按题/按态隔离面板（作答 / AI 诊断 / 二稿 / 对照 / 示范互不串屏） */
      var cwbPane = closestEl(hit, '[data-cwb-pane]', viewEl);
      var cwbPaneKey = cwbPane && cwbPane.getAttribute ? cwbPane.getAttribute('data-cwb-pane') : '';
      if (cwbPane && cwbPaneKey) {
        if (outRef) outRef.el = cwbPane;
        return { kind: 'cwbpane', key: String(cwbPaneKey), norm: false };
      }

      /* 3) 内部独立滚动栏（语文训练工作台 & 语文双栏课堂左右栏） */
      var innerScroll = closestEl(hit, INNER_SCROLL_SELECTOR, viewEl);
      if (innerScroll) {
        var sCls = scrollboxKeyOf(innerScroll);
        if (sCls === 'chinese-dual-right-body') {
          var firstDualQTop = minRectTop(innerScroll, '[data-question-id]');
          var dualQ = findNearestQuestionAnchorByY(innerScroll, clientY, (firstDualQTop != null && clientY >= firstDualQTop - 16) ? Infinity : 48, outRef);
          if (dualQ) return dualQ;
        }
        if (sCls === 'chinese-dual-left-body') {
          var dualEx = closestEl(hit, EXAMPLE_SELECTOR, innerScroll);
          if (dualEx) {
            var dualExIdx = indexInQuery(viewEl, EXAMPLE_SELECTOR, dualEx);
            if (dualExIdx >= 0) {
              if (outRef) outRef.el = dualEx;
              return { kind: 'example', key: 'ex:' + dualExIdx, norm: false };
            }
          }
          var dualPanel = closestEl(hit, '.chinese-dual-panel', innerScroll);
          var dualTab = dualPanel && dualPanel.getAttribute ? dualPanel.getAttribute('data-dual-panel') : '';
          if (dualPanel && dualTab) {
            if (outRef) outRef.el = dualPanel;
            return { kind: 'dualpanel', key: String(dualTab), norm: false };
          }
        }
        if (outRef) outRef.el = innerScroll;
        return { kind: 'scrollbox', key: sCls, norm: false };
      }

      /* 4) 典型例题独立卡片：遮盖自测展开上例拆解时，下例笔迹随卡下移不滞留在上例解析上 */
      var exEl = closestEl(hit, EXAMPLE_SELECTOR, viewEl);
      if (exEl && exEl !== viewEl) {
        var exIdx = indexInQuery(viewEl, EXAMPLE_SELECTOR, exEl);
        if (exIdx >= 0) {
          if (outRef) outRef.el = exEl;
          return { kind: 'example', key: 'ex:' + exIdx, norm: false };
        }
      }

      /* 5) 课程小节 / 卡片区块（若落在练习/例题外框留白或题间隙中，优先下钻锚定到最近题卡/例题卡） */
      var secEl = closestEl(hit, SECTION_SELECTOR, viewEl);
      if (secEl && secEl !== viewEl && !isExcludedSectionAnchor(secEl, viewEl)) {
        if (secEl.querySelector && secEl.querySelector('[data-question-id]')) {
          var firstSecQTop = minRectTop(secEl, '[data-question-id]');
          var secQGap = (firstSecQTop != null && clientY >= firstSecQTop - 16) ? Infinity : 48;
          var nearQInSec = findNearestQuestionAnchorByY(secEl, clientY, secQGap, outRef);
          if (nearQInSec) return nearQInSec;
        }
        if (secEl.querySelector && secEl.querySelector(EXAMPLE_SELECTOR)) {
          var firstSecExTop = minRectTop(secEl, EXAMPLE_SELECTOR);
          var secExGap = (firstSecExTop != null && clientY >= firstSecExTop - 16) ? Infinity : 48;
          var nearExInSec = findNearestExampleAnchorByY(secEl, viewEl, clientY, secExGap, outRef);
          if (nearExInSec) return nearExInSec;
        }
        var validSecs = queryValidSections(viewEl);
        var secIdx = validSecs.indexOf(secEl);
        if (secIdx >= 0) {
          if (outRef) outRef.el = secEl;
          return { kind: 'section', key: 'sec:' + secIdx, norm: false };
        }
      }
    }
    /* 6) 页边左右留白区落笔：按垂直高度就近锚定同行题卡、例题卡、正文小节或正文主卡片 */
    var nearAnchor = findNearestContentAnchorByY(viewEl, clientY, outRef);
    if (nearAnchor) return nearAnchor;
    if (outRef) outRef.el = viewEl;
    return { kind: 'view', key: 'view', norm: false };
  }

  function findByAttrCached(viewEl, cache, cacheProp, selector, attr, key) {
    var k = String(key || '');
    if (cache) {
      if (!cache[cacheProp]) {
        var map = Object.create(null);
        if (typeof viewEl.querySelectorAll === 'function') {
          var list = viewEl.querySelectorAll(selector);
          for (var i = 0; i < list.length; i++) {
            var val = list[i].getAttribute ? list[i].getAttribute(attr) : null;
            if (val != null && !Object.prototype.hasOwnProperty.call(map, String(val))) {
              map[String(val)] = list[i];
            }
          }
        }
        cache[cacheProp] = map;
      }
      return cache[cacheProp][k] || null;
    }
    if (typeof viewEl.querySelectorAll === 'function') {
      var raw = viewEl.querySelectorAll(selector);
      for (var j = 0; j < raw.length; j++) {
        if (raw[j].getAttribute && String(raw[j].getAttribute(attr)) === k) return raw[j];
      }
    }
    return null;
  }

  function resolveAnchorElement(anchor, cache, opts) {
    var dualStemEl = opts && opts.dualStemEl ? opts.dualStemEl : null;
    if (dualStemEl) {
      if (!anchor) return null;
      var dqId = (opts && opts.dualQuestionId) || '';
      if (anchor.kind === 'dual-stem') {
        return (anchor.key === 'active' || !dqId || anchor.key === dqId) ? dualStemEl : null;
      }
      if (anchor.kind === 'question-stem' && dqId && anchor.key === dqId) {
        return (typeof dualStemEl.querySelector === 'function' && dualStemEl.querySelector('.question-stem-pane')) || dualStemEl;
      }
      if (anchor.kind === 'dual-figure' || (anchor.kind === 'figure' && dqId && String(anchor.key || '').indexOf('q:' + dqId + ':fig:') === 0)) {
        var fm = /:fig:(\d+)$/.exec(String(anchor.key || ''));
        if (fm && typeof dualStemEl.querySelectorAll === 'function') {
          var df = dualStemEl.querySelectorAll(FIGURE_SELECTOR)[Number(fm[1])] || null;
          return df ? ((df.querySelector && df.querySelector('img, svg')) || df) : null;
        }
      }
      return null;
    }
    var viewEl = viewRootEl();
    if (!viewEl) return null;
    if (!anchor || anchor.kind === 'view') return viewEl;
    if (anchor.kind === 'dual-stem') {
      if (!anchor.key || anchor.key === 'active') return null;
      var dqHost = findByAttrCached(viewEl, cache, '_questionMap', '[data-question-id]', 'data-question-id', anchor.key);
      return dqHost ? ((dqHost.querySelector && dqHost.querySelector('.question-stem-pane')) || dqHost) : null;
    }
    if (anchor.kind === 'dual-figure') return null;
    if (anchor.kind === 'content') {
      if (cache && Object.prototype.hasOwnProperty.call(cache, '_contentRoot')) return cache._contentRoot;
      var cr = (typeof viewEl.querySelector === 'function' && viewEl.querySelector(CONTENT_ROOT_SELECTOR)) || viewEl;
      if (cache) cache._contentRoot = cr;
      return cr;
    }
    if (anchor.kind === 'question-stem' || anchor.kind === 'question-work') {
      var qHost = findByAttrCached(viewEl, cache, '_questionMap', '[data-question-id]', 'data-question-id', anchor.key);
      if (!qHost) return null;
      var subSel = anchor.kind === 'question-stem' ? '.question-stem-pane' : '.question-work-pane';
      return (typeof qHost.querySelector === 'function' && qHost.querySelector(subSel)) || qHost;
    }
    if (anchor.kind === 'question') {
      return findByAttrCached(viewEl, cache, '_questionMap', '[data-question-id]', 'data-question-id', anchor.key);
    }
    if (anchor.kind === 'figure') {
      var key = String(anchor.key || ''), figNode = null;
      if (key.indexOf('q:') === 0) {
        var m = /^q:(.+):fig:(\d+)$/.exec(key);
        if (m) {
          var qNode = findByAttrCached(viewEl, cache, '_questionMap', '[data-question-id]', 'data-question-id', m[1]);
          if (qNode && typeof qNode.querySelectorAll === 'function') figNode = qNode.querySelectorAll(FIGURE_SELECTOR)[Number(m[2])] || null;
        }
      } else if (key.indexOf('ex:') === 0) {
        var me = /^ex:(\d+):fig:(\d+)$/.exec(key);
        if (me) {
          var exNode = resolveAnchorElement({ kind: 'example', key: 'ex:' + me[1] }, cache);
          if (exNode && typeof exNode.querySelectorAll === 'function') figNode = exNode.querySelectorAll(FIGURE_SELECTOR)[Number(me[2])] || null;
        }
      } else if (key.indexOf('fig:') === 0) {
        var idxF = Number(key.slice(4));
        var standaloneFigs = (cache && cache._standaloneFigures) ? cache._standaloneFigures : queryStandaloneFigures(viewEl);
        if (cache && !cache._standaloneFigures) cache._standaloneFigures = standaloneFigs;
        figNode = standaloneFigs[idxF] || null;
        if (!figNode) {
          var allFigs = (cache && cache._allFigures) ? cache._allFigures : (typeof viewEl.querySelectorAll === 'function' ? viewEl.querySelectorAll(FIGURE_SELECTOR) : []);
          if (cache && !cache._allFigures) cache._allFigures = allFigs;
          figNode = allFigs[idxF] || null;
        }
      }
      return figNode ? ((figNode.querySelector && figNode.querySelector('img, svg')) || figNode) : null;
    }
    if (anchor.kind === 'example') {
      var idxE = Number(String(anchor.key || '').replace(/^ex:/, ''));
      if (!isFinite(idxE)) return null;
      var allExs = (cache && cache._allExamples) ? cache._allExamples : (typeof viewEl.querySelectorAll === 'function' ? viewEl.querySelectorAll(EXAMPLE_SELECTOR) : []);
      if (cache && !cache._allExamples) cache._allExamples = allExs;
      return allExs[idxE] || null;
    }
    if (anchor.kind === 'dualpanel') {
      return findByAttrCached(viewEl, cache, '_dualPanels', '.chinese-dual-panel', 'data-dual-panel', anchor.key);
    }
    if (anchor.kind === 'cwbpane') {
      return findByAttrCached(viewEl, cache, '_cwbPanes', '[data-cwb-pane]', 'data-cwb-pane', anchor.key);
    }
    if (anchor.kind === 'scrollbox') {
      if (cache) {
        if (!cache._scrollboxes) cache._scrollboxes = Object.create(null);
        if (!Object.prototype.hasOwnProperty.call(cache._scrollboxes, anchor.key)) {
          cache._scrollboxes[anchor.key] = viewEl.querySelector ? viewEl.querySelector('.' + anchor.key) : null;
        }
        return cache._scrollboxes[anchor.key];
      }
      return viewEl.querySelector ? viewEl.querySelector('.' + anchor.key) : null;
    }
    if (anchor.kind === 'section') {
      var idxS = Number(String(anchor.key || '').replace(/^sec:/, ''));
      if (isFinite(idxS)) {
        var secs = (cache && cache._validSections) ? cache._validSections : queryValidSections(viewEl);
        if (cache && !cache._validSections) cache._validSections = secs;
        return secs[idxS] || null;
      }
      return null;
    }
    return viewEl;
  }

  function resolveAnchorFrameFromEl(anchor, el, cache) {
    if (!el || typeof el.getBoundingClientRect !== 'function') return null;
    var rect = getCachedRect(el, cache);
    if (!rect || (rect.width === 0 && rect.height === 0)) return null;
    var isStemPaneEl = !!(anchor && anchor.kind === 'question-stem' && el.classList && el.classList.contains('question-stem-pane'));
    var isWorkPaneEl = !!(anchor && anchor.kind === 'question-work' && el.classList && el.classList.contains('question-work-pane'));
    var isDualStemEl = !!(el.classList && el.classList.contains('hw-dual-stem'));
    var isSplitStem = !!(isStemPaneEl && isActiveSplitStemPane(el));
    var isCwbScrollPane = !!(anchor && anchor.kind === 'cwbpane' && matchesSel(el, INNER_SCROLL_SELECTOR));
    var isOwnScroll = !!(anchor && (anchor.kind === 'scrollbox' || anchor.kind === 'dual-stem')) || isDualStemEl || isSplitStem || isCwbScrollPane;
    var scrollX = isOwnScroll ? (el.scrollLeft || 0) : 0;
    var scrollY = isOwnScroll ? (el.scrollTop || 0) : 0;
    var inset = (isStemPaneEl || isWorkPaneEl || isDualStemEl) ? readBoxContentInset(el) : { left: 0, top: 0, right: 0, bottom: 0 };
    var clipRect = null;
    var viewEl = viewRootEl();
    var dualScroller = isDualStemEl ? el : closestEl(el, '.hw-dual-stem');
    var scroller = isOwnScroll ? el : (dualScroller || closestEl(el, INNER_SCROLL_SELECTOR, viewEl) || findActiveSplitStemPane(el, viewEl));
    if (scroller && scroller.getBoundingClientRect) {
      clipRect = getCachedRect(scroller, cache);
    }
    var isSticky = isSplitStem || isDualStemEl || !!dualScroller || !!(scroller && isActiveSplitStemPane(scroller));
    return {
      el: el,
      left: rect.left + inset.left - scrollX,
      top: rect.top + inset.top - scrollY,
      width: Math.max(1, rect.width - inset.left - inset.right),
      height: Math.max(1, rect.height - inset.top - inset.bottom),
      norm: !!(anchor && anchor.norm),
      clipRect: clipRect,
      isSticky: isSticky,
      isInnerScroll: !!(isOwnScroll || scroller),
      isDual: !!(isDualStemEl || dualScroller)
    };
  }

  function resolveAnchorFrame(anchor, cache, opts) {
    var dualTag = (opts && opts.dualStemEl) ? '|D' : '';
    var cid = (anchor ? (anchor.kind + '|' + anchor.key + '|' + (anchor.norm ? '1' : '0')) : 'view|view|0') + dualTag;
    if (cache && Object.prototype.hasOwnProperty.call(cache, cid)) return cache[cid];
    var el = resolveAnchorElement(anchor, cache, opts);
    var frame = resolveAnchorFrameFromEl(anchor, el, cache);
    if (cache) cache[cid] = frame;
    return frame;
  }

  function clientToAnchorPoint(clientX, clientY, anchor, cachedFrame) {
    var frame = cachedFrame || resolveAnchorFrame(anchor, null);
    if (!frame) {
      return { x: round1(clientX - getAnnotBounds().left), y: round1(clientY - getAnnotBounds().top) };
    }
    if (frame.norm) {
      return {
        x: round4((clientX - frame.left) / frame.width),
        y: round4((clientY - frame.top) / frame.height)
      };
    }
    return {
      x: round1(clientX - frame.left),
      y: round1(clientY - frame.top)
    };
  }

  function anchorToOriginPoint(ax, ay, frame, origin) {
    if (!frame) return { x: ax, y: ay };
    var vx = frame.norm ? (frame.left + ax * frame.width) : (frame.left + ax);
    var vy = frame.norm ? (frame.top + ay * frame.height) : (frame.top + ay);
    return {
      x: vx - (origin ? origin.left : 0),
      y: vy - (origin ? origin.top : 0)
    };
  }

  function anchorToCanvasPoint(ax, ay, frame) {
    return anchorToOriginPoint(ax, ay, frame, getAnnotBounds());
  }

  function projectStrokeToOrigin(stroke, frame, origin) {
    if (!stroke || !frame) return null;
    var out = {
      tool: stroke.tool,
      color: stroke.color,
      width: stroke.width
    };
    if (stroke.tool === 'pen' || stroke.tool === 'highlighter') {
      var src = stroke.points || [];
      var pts = [];
      for (var i = 0; i < src.length; i++) {
        var cp = anchorToOriginPoint(src[i][0], src[i][1], frame, origin);
        pts.push(src[i].length >= 3 ? [cp.x, cp.y, src[i][2]] : [cp.x, cp.y]);
      }
      out.points = pts;
    } else {
      var p1 = anchorToOriginPoint(stroke.x1, stroke.y1, frame, origin);
      var p2 = anchorToOriginPoint(stroke.x2, stroke.y2, frame, origin);
      out.x1 = p1.x;
      out.y1 = p1.y;
      out.x2 = p2.x;
      out.y2 = p2.y;
    }
    return out;
  }

  function projectStrokeToCanvas(stroke, frame) {
    return projectStrokeToOrigin(stroke, frame, getAnnotBounds());
  }

  function isProjectedStrokeVisible(ps) {
    if (!ps) return false;
    var pad = 40;
    var _sz = getAnnotCanvasSize();
    var w = _sz.w;
    var hVal = _sz.h;
    if (ps.tool === 'pen' || ps.tool === 'highlighter') {
      var pts = ps.points || [];
      if (!pts.length) return false;
      var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (var i = 0; i < pts.length; i++) {
        if (pts[i][0] < minX) minX = pts[i][0];
        if (pts[i][0] > maxX) maxX = pts[i][0];
        if (pts[i][1] < minY) minY = pts[i][1];
        if (pts[i][1] > maxY) maxY = pts[i][1];
      }
      return !(maxX < -pad || minX > w + pad || maxY < -pad || minY > hVal + pad);
    }
    var xMin = Math.min(ps.x1, ps.x2);
    var xMax = Math.max(ps.x1, ps.x2);
    var yMin = Math.min(ps.y1, ps.y2);
    var yMax = Math.max(ps.y1, ps.y2);
    return !(xMax < -pad || xMin > w + pad || yMax < -pad || yMin > hVal + pad);
  }

  function anchorCidOf(anc) {
    return anc ? (anc.kind + '|' + anc.key + '|' + (anc.norm ? '1' : '0')) : 'view|view|0';
  }

  function formatAnchorSigSeg(cid, frame, viewRect) {
    if (!frame) return cid + ':0';
    var seg = cid + ':' + round1(frame.left - viewRect.left) + ',' + round1(frame.top - viewRect.top);
    if (frame.norm) {
      seg += ',' + round1(frame.width) + ',' + round1(frame.height);
    }
    if (frame.clipRect) {
      seg += '|' + Math.round(frame.clipRect.left - viewRect.left) + ',' +
        Math.round(frame.clipRect.top - viewRect.top) + ',' +
        Math.round(frame.clipRect.width) + ',' + Math.round(frame.clipRect.height);
    }
    return seg;
  }


    return {
      viewRootEl: viewRootEl,
      invalidateSectionCache: invalidateSectionCache,
      invalidateGeometryCache: invalidateGeometryCache,
      findVisibleDualOverlay: findVisibleDualOverlay,
      findVisibleDualStem: findVisibleDualStem,
      resolveDualQuestionId: resolveDualQuestionId,
      hitUnderlyingElement: hitUnderlyingElement,
      indexInQuery: indexInQuery,
      isActiveSplitStemPane: isActiveSplitStemPane,
      findActiveSplitStemPane: findActiveSplitStemPane,
      readBoxContentInset: readBoxContentInset,
      queryStandaloneFigures: queryStandaloneFigures,
      scrollboxKeyOf: scrollboxKeyOf,
      minRectTop: minRectTop,
      isExcludedSectionAnchor: isExcludedSectionAnchor,
      queryValidSections: queryValidSections,
      findNearestQuestionAnchorByY: findNearestQuestionAnchorByY,
      findNearestExampleAnchorByY: findNearestExampleAnchorByY,
      findNearestContentAnchorByY: findNearestContentAnchorByY,
      detectAnchorAt: detectAnchorAt,
      resolveAnchorElement: resolveAnchorElement,
      resolveAnchorFrameFromEl: resolveAnchorFrameFromEl,
      resolveAnchorFrame: resolveAnchorFrame,
      clientToAnchorPoint: clientToAnchorPoint,
      anchorToOriginPoint: anchorToOriginPoint,
      anchorToCanvasPoint: anchorToCanvasPoint,
      projectStrokeToOrigin: projectStrokeToOrigin,
      projectStrokeToCanvas: projectStrokeToCanvas,
      isProjectedStrokeVisible: isProjectedStrokeVisible,
      anchorCidOf: anchorCidOf,
      formatAnchorSigSeg: formatAnchorSigSeg
    };
  }

  global.ScratchpadAnchors = { create: create };
})(typeof window !== 'undefined' ? window : this);
