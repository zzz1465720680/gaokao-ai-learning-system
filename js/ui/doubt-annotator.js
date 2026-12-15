/* ==========================================================================
   doubt-annotator.js — 全学习页框选疑惑批注、高清手绘截图存盘与页内原位标框
   --------------------------------------------------------------------------
   1. 快捷键 K1 (Alt+D / F6) 或顶栏/专注悬浮条「圈选疑惑」按钮进入框选态；
      原有划词浮条的「记入疑惑笔记」也经由本模块弹出同一套紧凑确认气泡。
   2. 桌面端通过 DesktopWindow.captureViewportRect 原生截取框选区域（完整含
      正文、KaTeX 公式、插图与原题手绘批注）；浏览器端自动降级合成原题批注层。
   3. 确认气泡支持在截图上继续补画手绘圈注与输入极简备注（可留空秒存），
      图片存至本机 server/data/doubt_captures/<id>.png（不膨胀 Store/IDB），
      记录写入 StudySupport 并即时同步 mobile_snapshot.json 供 Gemini 读图改课。
   4. 页内按锚点原位标出未解决疑惑（标框透传不挡点击，小角标可点开查看/编辑/
      问 AI / 标已解决 / 删除），顶部支持一键显隐。
   严格 ES5 IIFE（仅 var / function），零外部依赖。
   ========================================================================== */
(function (global) {
  'use strict';

  var h = UI.h;
  var PINS_PREF_KEY = 'gk.doubtPins.visible.v1';
  var ANCHOR_SELECTOR =
    '.lesson-figure, .question-figure, .topic-figure, .teaching-diagram, ' +
    '.question-stem-pane, .question-work-pane, [data-question-id], .course-question, .physics-question, ' +
    '.formula-box, .concept-block, .worked-example, .lesson-part, ' +
    '.cwb-passage, .cwb-card, .cwb-article, .card, section, blockquote, pre, p, li';

  var pinsVisible = loadPinsVisible();
  var captureMode = false;
  var dragState = null;
  var activePopover = null; /* 'capture' | 'detail' | null */
  var activeDetailDoubtId = '';
  var activeCaptureIme = null;
  var activeCaptureK7Handler = null;
  var activeCaptureUndoHandler = null;
  var activeCaptureIsQuickRegion = false;
  var activeDetailIme = null;
  var suspendedQuickAnnot = false;
  var doubtModalActive = false;
  var savingBusy = false;
  var captureTicket = 0;
  var popoverSeq = 0;
  var pageGen = 0;
  var pinRepositionRaf = null;
  var pinObserver = null;
  var pinResizeObserver = null;
  var pinObservedRoot = null;
  var pinObservedContentRoot = null;
  var updatingPinsLayer = false;

  var overlayEl = null;
  var regionBoxEl = null;
  var regionSizeEl = null;
  var capturePopEl = null;
  var detailPopEl = null;
  var pinsLayerEl = null;
  var lightboxEl = null;

  function doc() { return global.document; }

  function loadPinsVisible() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(PINS_PREF_KEY);
      if (raw === '0' || raw === 'false') return false;
    } catch (e) {}
    return true;
  }

  function savePinsVisible(val) {
    pinsVisible = !!val;
    try {
      if (global.localStorage) global.localStorage.setItem(PINS_PREF_KEY, pinsVisible ? '1' : '0');
    } catch (e) {}
  }

  function currentPageContext() {
    if (!global.StudySupport) return null;
    if (typeof StudySupport.pageContext === 'function') return StudySupport.pageContext();
    if (typeof StudySupport.current === 'function') return StudySupport.current();
    return null;
  }

  function isCaptureSupportedPage() {
    return !!currentPageContext();
  }

  function hasLoopbackServer() {
    var loc = global.location;
    if (!loc || (loc.protocol !== 'http:' && loc.protocol !== 'https:')) return false;
    var host = String(loc.hostname || '').toLowerCase();
    return host === '127.0.0.1' || host === 'localhost' || host === '::1';
  }

  function isLightboxOpen() {
    return !!(lightboxEl && !lightboxEl.hidden);
  }

  function isActive() {
    return !!(captureMode || activePopover || isLightboxOpen());
  }

  function cleanText(str, cap) {
    var s = String(str || '').replace(/\s+/g, ' ').trim();
    return cap ? s.slice(0, cap) : s;
  }

  function readBoxContentInset(el) {
    var zero = { left: 0, top: 0, right: 0, bottom: 0 };
    if (!el || typeof global.getComputedStyle !== 'function') return zero;
    try {
      var cs = global.getComputedStyle(el);
      if (!cs) return zero;
      var pl = parseFloat(cs.paddingLeft) || 0;
      var pt = parseFloat(cs.paddingTop) || 0;
      var pr = parseFloat(cs.paddingRight) || 0;
      var pb = parseFloat(cs.paddingBottom) || 0;
      var bl = parseFloat(cs.borderLeftWidth) || 0;
      var bt = parseFloat(cs.borderTopWidth) || 0;
      var br = parseFloat(cs.borderRightWidth) || 0;
      var bb = parseFloat(cs.borderBottomWidth) || 0;
      return { left: pl + bl, top: pt + bt, right: pr + br, bottom: pb + bb };
    } catch (e) {
      return zero;
    }
  }

  function readElementTextWithTex(el, cap) {
    if (!el) return '';
    var parts = [];
    var count = 0;
    var limit = cap || 1200;
    function walk(node) {
      if (!node || count >= limit) return;
      if (node.nodeType === 3) {
        var t = String(node.textContent || '');
        if (t) { parts.push(t); count += t.length; }
        return;
      }
      if (node.nodeType !== 1) return;
      if (node.hidden || (typeof node.getAttribute === 'function' && node.getAttribute('aria-hidden') === 'true' && !(node.classList && node.classList.contains('katex-html')))) {
        return;
      }
      if (node.classList && node.classList.contains('katex')) {
        var ann = node.querySelector && node.querySelector('annotation[encoding="application/x-tex"]');
        if (ann && ann.textContent) {
          var tex = '\\(' + ann.textContent.trim() + '\\)';
          parts.push(tex);
          count += tex.length;
          return;
        }
      }
      var kids = node.childNodes || [];
      for (var i = 0; i < kids.length; i++) walk(kids[i]);
      if (/^(P|LI|H[1-6]|DIV|SECTION|BLOCKQUOTE|PRE|TR)$/.test(node.tagName)) {
        parts.push(' ');
      }
    }
    walk(el);
    return cleanText(parts.join(''), limit);
  }

  function rectIntersectionArea(a, b) {
    if (!a || !b) return 0;
    var x1 = Math.max(a.left, b.left);
    var y1 = Math.max(a.top, b.top);
    var x2 = Math.min(a.right, b.right);
    var y2 = Math.min(a.bottom, b.bottom);
    if (x2 <= x1 || y2 <= y1) return 0;
    return (x2 - x1) * (y2 - y1);
  }

  function normalizeRect(x1, y1, x2, y2) {
    var left = Math.min(x1, x2);
    var top = Math.min(y1, y2);
    var width = Math.abs(x2 - x1);
    var height = Math.abs(y2 - y1);
    return {
      left: Math.round(left),
      top: Math.round(top),
      right: Math.round(left + width),
      bottom: Math.round(top + height),
      width: Math.round(width),
      height: Math.round(height)
    };
  }

  function findNearestHeading(el, stopAt) {
    var cur = el;
    while (cur && cur.nodeType === 1 && cur !== stopAt) {
      var prev = cur.previousElementSibling;
      while (prev) {
        if (/^H[2-4]$/.test(prev.tagName)) return cleanText(prev.textContent, 120);
        var innerH = prev.querySelector && prev.querySelector('h2, h3, h4');
        if (innerH) return cleanText(innerH.textContent, 120);
        prev = prev.previousElementSibling;
      }
      var ownH = cur.querySelector && cur.querySelector(':scope > h2, :scope > h3, :scope > h4');
      if (ownH && ownH !== el) return cleanText(ownH.textContent, 120);
      cur = cur.parentElement;
    }
    return '';
  }

  function extractRegionInfo(rect) {
    var d = doc();
    var view = d && d.getElementById ? d.getElementById('view') : null;
    var root = view || (d && d.body);
    if (!root || typeof root.querySelectorAll !== 'function') {
      return {
        quote: '[框选区域]',
        context: '',
        anchor: { y: global.scrollY || 0, text: '', tag: '', occurrence: 0, offset: 0 },
        region: { anchorKind: 'view', anchorKey: 'view', anchorIndex: 0, rx: 0, ry: 0, rw: 0.2, rh: 0.2 }
      };
    }

    var allCandidates = Array.prototype.slice.call(root.querySelectorAll(ANCHOR_SELECTOR)).filter(function (el) {
      if (!el || !el.getBoundingClientRect) return false;
      if (el.closest && el.closest('.study-doubts, .study-assist-tools, .doubt-capture-popover, .doubt-detail-popover, .doubt-pins-layer, .scratchpad-annot-svg')) return false;
      var box = el.getBoundingClientRect();
      return box && box.width > 8 && box.height > 8;
    });

    var selArea = Math.max(1, rect.width * rect.height);
    var bestEl = null;
    var bestScore = -1;
    var overlappingLeafTexts = [];
    var seenTexts = Object.create(null);
    var foundQuestionId = '';
    var foundFigureSrc = '';
    var foundFigureAlt = '';

    for (var i = 0; i < allCandidates.length; i++) {
      var el = allCandidates[i];
      var b = el.getBoundingClientRect();
      var inter = rectIntersectionArea(rect, b);
      if (inter <= 0) continue;

      var qNode = el.getAttribute && el.getAttribute('data-question-id')
        ? el
        : (el.closest ? el.closest('[data-question-id]') : null);
      if (qNode && !foundQuestionId) {
        foundQuestionId = cleanText(qNode.getAttribute('data-question-id'), 120);
      }

      if (!foundFigureSrc) {
        var img = el.tagName === 'IMG' ? el : (el.querySelector && el.querySelector('img'));
        if (img && img.getBoundingClientRect && rectIntersectionArea(rect, img.getBoundingClientRect()) > 0) {
          foundFigureSrc = cleanText(img.getAttribute('src') || img.src || '', 260);
          foundFigureAlt = cleanText(img.getAttribute('alt') || '', 120);
          var figCap = el.querySelector && el.querySelector('figcaption, .figure-caption');
          if (figCap && !foundFigureAlt) foundFigureAlt = cleanText(figCap.textContent, 120);
        }
      }

      var covSel = inter / selArea;
      var covEl = inter / Math.max(1, b.width * b.height);
      var isQuestion = !!(el.getAttribute && el.getAttribute('data-question-id'));
      var isQPane = !!(el.classList && (el.classList.contains('question-stem-pane') || el.classList.contains('question-work-pane')) &&
        el.closest && el.closest('[data-question-id]'));
      var isFig = !!(el.classList && (el.classList.contains('lesson-figure') || el.classList.contains('question-figure') || el.classList.contains('teaching-diagram')));
      var bonus = isFig ? 0.32 : (isQPane ? 0.29 : (isQuestion ? 0.25 : (/^(P|LI|BLOCKQUOTE|PRE)$/.test(el.tagName) ? 0.14 : 0)));
      var score = covSel * 0.65 + covEl * 0.35 + bonus;
      if (score > bestScore) {
        bestScore = score;
        bestEl = el;
      }

      if (/^(P|LI|H[2-4]|BLOCKQUOTE|PRE)$/.test(el.tagName) || (el.classList && el.classList.contains('formula-box'))) {
        var t = readElementTextWithTex(el, 320);
        if (t && !seenTexts[t]) {
          seenTexts[t] = true;
          overlappingLeafTexts.push(t);
        }
      }
    }

    if (!bestEl) {
      bestEl = root.firstElementChild || root;
    }

    var anchorKind = 'block';
    var anchorKey = '';
    var anchorIndex = 0;
    var bestIsStemPane = !!(bestEl.classList && bestEl.classList.contains('question-stem-pane'));
    var bestIsWorkPane = !!(bestEl.classList && bestEl.classList.contains('question-work-pane'));
    var bestPaneOwner = (bestIsStemPane || bestIsWorkPane) && bestEl.closest ? bestEl.closest('[data-question-id]') : null;
    if (bestPaneOwner && bestPaneOwner.getAttribute && bestPaneOwner.getAttribute('data-question-id')) {
      anchorKind = bestIsStemPane ? 'question-stem' : 'question-work';
      anchorKey = cleanText(bestPaneOwner.getAttribute('data-question-id'), 120);
      if (!foundQuestionId) foundQuestionId = anchorKey;
    } else if (bestEl.getAttribute && bestEl.getAttribute('data-question-id')) {
      anchorKind = 'question';
      anchorKey = cleanText(bestEl.getAttribute('data-question-id'), 120);
    } else if (bestEl.id) {
      anchorKind = 'id';
      anchorKey = cleanText(bestEl.id, 120);
    } else if (bestEl.classList && (bestEl.classList.contains('lesson-figure') || bestEl.classList.contains('question-figure') || bestEl.classList.contains('teaching-diagram'))) {
      anchorKind = 'figure';
      var figs = Array.prototype.slice.call(root.querySelectorAll('.lesson-figure, .question-figure, .topic-figure, .teaching-diagram'));
      anchorIndex = Math.max(0, figs.indexOf(bestEl));
      anchorKey = foundFigureSrc || ('fig:' + anchorIndex);
    }

    var anchorBox = bestEl.getBoundingClientRect();
    var isPaneAnchor = (anchorKind === 'question-stem' || anchorKind === 'question-work');
    var anchorInset = isPaneAnchor ? readBoxContentInset(bestEl) : { left: 0, top: 0, right: 0, bottom: 0 };
    var anchorScrollY = (anchorKind === 'question-stem') ? (bestEl.scrollTop || 0) : 0;
    var originLeft = anchorBox.left + anchorInset.left;
    var originTop = anchorBox.top + anchorInset.top - anchorScrollY;
    var bw = Math.max(1, anchorBox.width - anchorInset.left - anchorInset.right);
    var bh = Math.max(1, anchorBox.height);
    var rx = Math.max(0, Math.min(0.98, (rect.left - originLeft) / bw));
    var ry = Math.max(0, Math.min(0.98, (rect.top - anchorBox.top) / bh));
    var rw = Math.max(0.03, Math.min(1 - rx, rect.width / bw));
    var rh = Math.max(0.03, Math.min(1 - ry, rect.height / bh));
    var pxY = (anchorKind !== 'figure') ? (Math.round((rect.top - originTop) * 10) / 10) : null;
    var pxH = (anchorKind !== 'figure') ? (Math.round(Math.max(16, rect.height) * 10) / 10) : null;

    var bestText = readElementTextWithTex(bestEl, 360);
    var anchorTag = String(bestEl.tagName || 'DIV');
    var textHint = cleanText(bestText, 240);
    var occurrence = 0;
    if (textHint) {
      var sameTags = Array.prototype.slice.call(root.querySelectorAll(anchorTag.toLowerCase()));
      for (var k = 0; k < sameTags.length; k++) {
        if (sameTags[k] === bestEl) break;
        if (cleanText(readElementTextWithTex(sameTags[k], 240), 240) === textHint) occurrence++;
      }
    }

    var sectionTitle = findNearestHeading(bestEl, root);
    var quoteParts = overlappingLeafTexts.slice(0, 4);
    var quote = cleanText(quoteParts.join(' / '), 500) || textHint;
    if (!quote && foundFigureAlt) quote = '[插图] ' + foundFigureAlt;
    if (!quote && foundFigureSrc) quote = '[插图] ' + foundFigureSrc.split('/').pop();
    if (!quote && foundQuestionId) quote = '[题目 ' + foundQuestionId + ']';
    if (!quote) quote = '[框选区域]';
    if (foundFigureAlt && quote.indexOf(foundFigureAlt) < 0 && quote.length < 360) {
      quote = quote + '（含图：' + foundFigureAlt + '）';
    }

    var contextText = cleanText(bestText || quote, 900);
    var topbar = d && d.querySelector && d.querySelector('.page-header, .topbar');
    var topEdge = topbar && topbar.getBoundingClientRect ? Math.max(12, topbar.getBoundingClientRect().bottom + 12) : 100;

    return {
      quote: quote,
      context: contextText,
      locationLabel: sectionTitle || (foundQuestionId ? '题目' : (foundFigureAlt || '框选区域')),
      anchor: {
        text: cleanText(bestEl.textContent, 240),
        tag: anchorTag,
        occurrence: occurrence,
        offset: Math.round(anchorBox.top - topEdge),
        y: global.scrollY || 0
      },
      region: {
        anchorKind: anchorKind,
        anchorKey: anchorKey,
        anchorIndex: anchorIndex,
        tag: anchorTag,
        textHint: textHint,
        occurrence: occurrence,
        rx: rx,
        ry: ry,
        rw: rw,
        rh: rh,
        pxY: pxY,
        pxH: pxH,
        questionId: foundQuestionId || '',
        figureSrc: foundFigureSrc || '',
        sectionTitle: sectionTitle || ''
      }
    };
  }

  function resolveRegionRect(doubt) {
    var d = doc();
    var view = d && d.getElementById ? d.getElementById('view') : null;
    if (!view || !doubt) return null;
    var reg = doubt.region;
    var el = null;

    if (reg) {
      if ((reg.anchorKind === 'question' || reg.anchorKind === 'question-stem' || reg.anchorKind === 'question-work') && reg.anchorKey) {
        var qs = view.querySelectorAll('[data-question-id]');
        for (var q = 0; q < qs.length; q++) {
          if (qs[q].getAttribute('data-question-id') === reg.anchorKey) {
            if (reg.anchorKind === 'question-stem') {
              el = (qs[q].querySelector && qs[q].querySelector('.question-stem-pane')) || qs[q];
            } else if (reg.anchorKind === 'question-work') {
              el = (qs[q].querySelector && qs[q].querySelector('.question-work-pane')) || qs[q];
            } else {
              el = qs[q];
            }
            break;
          }
        }
      }
      if (!el && reg.anchorKind === 'id' && reg.anchorKey) {
        var byId = d.getElementById && d.getElementById(reg.anchorKey);
        if (byId && view.contains(byId)) el = byId;
      }
      if (!el && reg.anchorKind === 'figure') {
        var figs = view.querySelectorAll('.lesson-figure, .question-figure, .topic-figure, .teaching-diagram');
        if (reg.figureSrc) {
          for (var f = 0; f < figs.length; f++) {
            var im = figs[f].querySelector && figs[f].querySelector('img');
            if (im && cleanText(im.getAttribute('src') || im.src || '', 260) === reg.figureSrc) {
              el = figs[f]; break;
            }
          }
        }
        if (!el && figs[reg.anchorIndex || 0]) el = figs[reg.anchorIndex || 0];
      }
      if (!el && reg.tag && reg.textHint) {
        var list = view.querySelectorAll(String(reg.tag).toLowerCase());
        var matches = [];
        for (var i = 0; i < list.length; i++) {
          if (cleanText(readElementTextWithTex(list[i], 240), 240) === reg.textHint) matches.push(list[i]);
        }
        el = matches[reg.occurrence || 0] || matches[0] || null;
        if (!el && reg.textHint.length >= 12) {
          var prefix = reg.textHint.slice(0, 24);
          for (var j = 0; j < list.length; j++) {
            if (cleanText(readElementTextWithTex(list[j], 240), 240).indexOf(prefix) >= 0) {
              el = list[j]; break;
            }
          }
        }
      }
    }

    if (!el && doubt.anchor && doubt.anchor.tag && doubt.anchor.text) {
      var aList = view.querySelectorAll(String(doubt.anchor.tag).toLowerCase());
      var aMatches = [];
      for (var m = 0; m < aList.length; m++) {
        if (cleanText(aList[m].textContent, 240) === doubt.anchor.text) aMatches.push(aList[m]);
      }
      el = aMatches[doubt.anchor.occurrence || 0] || aMatches[0] || null;
    }

    if (!el || !el.getBoundingClientRect) return null;
    var box = el.getBoundingClientRect();
    if (!box || !(box.width > 4) || !(box.height > 4)) return null;

    if (doubt.kind === 'region' && reg && reg.rw > 0 && reg.rh > 0) {
      var isPaneEl = !!(el.classList && (
        (reg.anchorKind === 'question-stem' && el.classList.contains('question-stem-pane')) ||
        (reg.anchorKind === 'question-work' && el.classList.contains('question-work-pane'))
      ));
      var inset = isPaneEl ? readBoxContentInset(el) : { left: 0, top: 0, right: 0, bottom: 0 };
      var scrollY = (isPaneEl && reg.anchorKind === 'question-stem') ? (el.scrollTop || 0) : 0;
      var originLeft = box.left + inset.left;
      var originTop = box.top + inset.top - scrollY;
      var contentW = Math.max(1, box.width - inset.left - inset.right);
      var usePxY = (reg.anchorKind !== 'figure' && typeof reg.pxY === 'number' && isFinite(reg.pxY) && typeof reg.pxH === 'number' && isFinite(reg.pxH) && reg.pxH > 0);
      return {
        isSelection: false,
        left: originLeft + contentW * reg.rx,
        top: usePxY ? (originTop + reg.pxY) : (box.top + box.height * reg.ry),
        width: Math.max(24, contentW * reg.rw),
        height: Math.max(20, usePxY ? reg.pxH : (box.height * reg.rh))
      };
    }
    return {
      isSelection: true,
      left: Math.max(8, box.left - 8),
      top: box.top,
      width: box.width + 12,
      height: Math.max(22, box.height)
    };
  }

  /* ---------------- 图像捕获（桌面原生 WebView2 + 浏览器降级） ---------------- */
  function createFallbackCardDataUrl(rect, quoteText, annotInkDataUrl) {
    var d = doc();
    if (!d || typeof d.createElement !== 'function') return Promise.resolve({ dataUrl: '', width: 0, height: 0 });
    var w = Math.max(220, Math.min(720, Math.round((rect && rect.width) || 360)));
    var hPx = Math.max(120, Math.min(480, Math.round((rect && rect.height) || 180)));
    var cv = d.createElement('canvas');
    cv.width = w;
    cv.height = hPx;
    var ctx = cv.getContext && cv.getContext('2d');
    if (!ctx) {
      cv.width = 0;
      cv.height = 0;
      return Promise.resolve({ dataUrl: '', width: 0, height: 0 });
    }

    ctx.fillStyle = '#fbf8f1';
    ctx.fillRect(0, 0, w, hPx);
    ctx.strokeStyle = 'rgba(28, 120, 102, 0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, w - 1, hPx - 1);

    if (typeof ctx.fillText === 'function' && quoteText) {
      ctx.fillStyle = '#2d3b38';
      ctx.font = '13px "Microsoft YaHei", sans-serif';
      var text = String(quoteText).slice(0, 180);
      var maxLineW = w - 28;
      var line = '';
      var y = 26;
      for (var i = 0; i < text.length && y < hPx - 14; i++) {
        var next = line + text[i];
        var measured = (typeof ctx.measureText === 'function') ? ctx.measureText(next).width : (next.length * 13);
        if (measured > maxLineW && line) {
          ctx.fillText(line, 14, y);
          line = text[i];
          y += 20;
        } else {
          line = next;
        }
      }
      if (line && y < hPx - 10) ctx.fillText(line, 14, y);
    }

    function finishCanvasExport() {
      try {
        return { dataUrl: cv.toDataURL('image/png'), width: w, height: hPx };
      } catch (err) {
        return { dataUrl: '', width: 0, height: 0 };
      } finally {
        cv.width = 0;
        cv.height = 0;
      }
    }

    if (annotInkDataUrl && typeof global.Image === 'function') {
      return new Promise(function (resolve) {
        var img = new global.Image();
        img.onload = function () {
          try { ctx.drawImage(img, 0, 0, w, hPx); } catch (e) {}
          resolve(finishCanvasExport());
        };
        img.onerror = function () {
          resolve(finishCanvasExport());
        };
        img.src = annotInkDataUrl;
      });
    }
    return Promise.resolve(finishCanvasExport());
  }

  function captureRegionImage(rect, regionInfo) {
    if (global.DesktopWindow && typeof DesktopWindow.captureViewportRect === 'function' && DesktopWindow.isDesktop && DesktopWindow.isDesktop()) {
      return DesktopWindow.captureViewportRect(rect).then(function (res) {
        if (res && res.ok && res.dataUrl) {
          return { dataUrl: res.dataUrl, width: res.width || rect.width, height: res.height || rect.height, nativeCapture: true };
        }
        var annotInk = (global.Scratchpad && typeof Scratchpad.exportAnnotRegionDataUrl === 'function')
          ? Scratchpad.exportAnnotRegionDataUrl(rect) : '';
        return createFallbackCardDataUrl(rect, regionInfo && regionInfo.quote, annotInk);
      }).catch(function () {
        var annotInkErr = (global.Scratchpad && typeof Scratchpad.exportAnnotRegionDataUrl === 'function')
          ? Scratchpad.exportAnnotRegionDataUrl(rect) : '';
        return createFallbackCardDataUrl(rect, regionInfo && regionInfo.quote, annotInkErr);
      });
    }
    var annotInkFallback = (global.Scratchpad && typeof Scratchpad.exportAnnotRegionDataUrl === 'function')
      ? Scratchpad.exportAnnotRegionDataUrl(rect) : '';
    return createFallbackCardDataUrl(rect, regionInfo && regionInfo.quote, annotInkFallback);
  }

  function uploadCapturePng(doubtId, dataUrl, width, height, hasInk) {
    if (!dataUrl || !hasLoopbackServer() || typeof global.fetch !== 'function') {
      return Promise.resolve(null);
    }
    return global.fetch('/api/doubts/capture', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: doubtId, dataUrl: dataUrl })
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res && res.ok && res.data) {
        return {
          id: res.data.id || doubtId,
          url: res.data.url || ('/api/doubts/capture/' + doubtId + '.png'),
          path: res.data.path || ('server/data/doubt_captures/' + doubtId + '.png'),
          width: width || 0,
          height: height || 0,
          hasInk: !!hasInk
        };
      }
      return null;
    }).catch(function () { return null; });
  }

  function deleteCapturePng(captureId) {
    if (!captureId || !hasLoopbackServer() || typeof global.fetch !== 'function') return;
    try {
      global.fetch('/api/doubts/capture/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: captureId })
      }).catch(function () {});
    } catch (e) {}
  }

  /* ---------------- 框选蒙层控制 ---------------- */
  function ensureOverlay() {
    var d = doc();
    if (!d || !d.body) return null;
    if (overlayEl && overlayEl.parentNode) return overlayEl;

    regionSizeEl = h('span.doubt-region-size', { text: '' });
    regionBoxEl = h('div#doubtRegionBox.doubt-region-box', { hidden: true }, [regionSizeEl]);
    var hint = h('div#doubtRegionHint.doubt-region-hint', [
      h('span.doubt-region-hint-dot', { 'aria-hidden': 'true' }),
      h('span', { text: '拖动框选区域 · ESC 取消' })
    ]);
    overlayEl = h('div#doubtRegionOverlay.doubt-region-overlay', {
      role: 'dialog',
      'aria-label': '框选疑惑批注区域',
      hidden: true
    }, [hint, regionBoxEl]);

    overlayEl.addEventListener('mousedown', function (e) { if (e && e.preventDefault) e.preventDefault(); });
    overlayEl.addEventListener('selectstart', function (e) { if (e && e.preventDefault) e.preventDefault(); });
    overlayEl.addEventListener('pointerdown', onOverlayPointerDown);
    overlayEl.addEventListener('pointermove', onOverlayPointerMove);
    overlayEl.addEventListener('pointerup', onOverlayPointerUp);
    overlayEl.addEventListener('pointercancel', onOverlayPointerCancel);
    overlayEl.addEventListener('contextmenu', function (e) { if (e && e.preventDefault) e.preventDefault(); });

    d.body.appendChild(overlayEl);
    return overlayEl;
  }

  function updateRegionBoxDom(rect) {
    if (!regionBoxEl) return;
    if (!rect) {
      regionBoxEl.hidden = true;
      if (regionBoxEl.setAttribute) regionBoxEl.setAttribute('hidden', '');
      return;
    }
    regionBoxEl.hidden = false;
    if (regionBoxEl.removeAttribute) regionBoxEl.removeAttribute('hidden');
    regionBoxEl.style.left = rect.left + 'px';
    regionBoxEl.style.top = rect.top + 'px';
    regionBoxEl.style.width = rect.width + 'px';
    regionBoxEl.style.height = rect.height + 'px';
    if (regionSizeEl) regionSizeEl.textContent = rect.width + ' × ' + rect.height;
  }

  function isEditableEl(el) {
    if (global.InkSession && typeof InkSession.isEditableElement === 'function') return InkSession.isEditableElement(el);
    if (!el || el.nodeType !== 1) return false;
    var tag = String(el.tagName || '').toUpperCase();
    return ((tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') && !el.disabled && !el.readOnly) || !!el.isContentEditable;
  }
  function pushDoubtModal() {
    if (global.InkSession && typeof InkSession.pushModal === 'function') {
      if (!doubtModalActive || (typeof InkSession.hasModal === 'function' && !InkSession.hasModal('doubt-capture'))) {
        InkSession.pushModal('doubt-capture', { suspendNav: true });
      }
      doubtModalActive = true;
      return;
    }
    if (!suspendedQuickAnnot && global.TabletMode && typeof TabletMode.isQuickAnnotToggleActive === 'function' && TabletMode.isQuickAnnotToggleActive()) {
      suspendedQuickAnnot = true; TabletMode.setQuickAnnotToggle(false, true);
    }
  }
  function popDoubtModal(skipRestore) {
    if (global.InkSession && typeof InkSession.popModal === 'function') {
      if (doubtModalActive || (typeof InkSession.hasModal === 'function' && InkSession.hasModal('doubt-capture'))) {
        doubtModalActive = false;
        InkSession.popModal('doubt-capture', skipRestore ? { skipRestore: true } : undefined);
      }
      return;
    }
    if (!skipRestore && suspendedQuickAnnot && global.TabletMode && typeof TabletMode.setQuickAnnotToggle === 'function') {
      suspendedQuickAnnot = false; TabletMode.setQuickAnnotToggle(true, true);
    } else if (skipRestore) { suspendedQuickAnnot = false; }
  }
  function startCaptureMode() {
    if (!isCaptureSupportedPage()) {
      if (global.TabletMode && typeof TabletMode.showPillHint === 'function') TabletMode.showPillHint('请先进入任意学习页再圈选疑惑', 1200);
      else if (global.UI && UI.toast) UI.toast('请先进入课程或学习页后再使用圈选疑惑。');
      return false;
    }
    closePopovers({ keepModal: true });
    pushDoubtModal();
    var ov = ensureOverlay();
    if (!ov) { popDoubtModal(false); return false; }
    captureTicket++; captureMode = true; dragState = null; updateRegionBoxDom(null);
    ov.hidden = false; if (ov.removeAttribute) ov.removeAttribute('hidden');
    syncEntryButtons(); return true;
  }

  function cancelCaptureMode(restoreQuickAnnot, opts) {
    captureTicket++;
    var keepModal = !!(opts && opts.keepModal);
    if (!captureMode && (!overlayEl || overlayEl.hidden)) { if (!keepModal && !activePopover && !isLightboxOpen()) popDoubtModal(!restoreQuickAnnot); return false; }
    captureMode = false; dragState = null; updateRegionBoxDom(null);
    if (overlayEl) { overlayEl.hidden = true; if (overlayEl.setAttribute) overlayEl.setAttribute('hidden', ''); }
    if (!keepModal && !activePopover && !isLightboxOpen()) popDoubtModal(!restoreQuickAnnot);
    syncEntryButtons(); return true;
  }

  function toggleCaptureMode() {
    if (captureMode) return cancelCaptureMode(true);
    return startCaptureMode();
  }

  function onOverlayPointerDown(e) {
    if (!captureMode || !e) return;
    if (e.button != null && e.button !== 0) return;
    if (e.preventDefault) e.preventDefault();
    dragState = {
      pointerId: e.pointerId != null ? e.pointerId : 'drag',
      x0: Number(e.clientX || 0),
      y0: Number(e.clientY || 0),
      x1: Number(e.clientX || 0),
      y1: Number(e.clientY || 0)
    };
    if (overlayEl && typeof overlayEl.setPointerCapture === 'function' && e.pointerId != null) {
      try { overlayEl.setPointerCapture(e.pointerId); } catch (err) {}
    }
    updateRegionBoxDom(normalizeRect(dragState.x0, dragState.y0, dragState.x1, dragState.y1));
  }

  function onOverlayPointerMove(e) {
    if (!captureMode || !dragState || !e) return;
    if (e.pointerId != null && dragState.pointerId !== 'drag' && e.pointerId !== dragState.pointerId) return;
    if (e.preventDefault) e.preventDefault();
    dragState.x1 = Number(e.clientX || 0);
    dragState.y1 = Number(e.clientY || 0);
    updateRegionBoxDom(normalizeRect(dragState.x0, dragState.y0, dragState.x1, dragState.y1));
  }

  function onOverlayPointerCancel() {
    dragState = null;
    updateRegionBoxDom(null);
  }

  function onOverlayPointerUp(e) {
    if (!captureMode || !dragState || !e) return;
    if (e.pointerId != null && dragState.pointerId !== 'drag' && e.pointerId !== dragState.pointerId) return;
    if (e.preventDefault) e.preventDefault();
    dragState.x1 = Number(e.clientX || 0);
    dragState.y1 = Number(e.clientY || 0);
    var rect = normalizeRect(dragState.x0, dragState.y0, dragState.x1, dragState.y1);
    dragState = null;
    if (rect.width < 14 && rect.height < 14) {
      updateRegionBoxDom(null);
      if (global.TabletMode && typeof TabletMode.showPillHint === 'function') {
        TabletMode.showPillHint('请拖动拉出一个区域（ESC 取消）', 1000);
      }
      return;
    }

    var course = currentPageContext();
    cancelCaptureMode(false, { keepModal: true });
    if (!course) { popDoubtModal(false); return; }

    var ticket = ++captureTicket;
    var info = extractRegionInfo(rect);
    var raf = global.requestAnimationFrame || function (fn) { return global.setTimeout(fn, 16); };
    // 等待两帧确保框选蒙层完全隐去后再截屏，画面中干净保留原页面与原题手绘笔迹
    raf(function () {
      if (ticket !== captureTicket) return;
      raf(function () {
        if (ticket !== captureTicket) return;
        captureRegionImage(rect, info)
          .catch(function () {
            var annotInk = (global.Scratchpad && typeof Scratchpad.exportAnnotRegionDataUrl === 'function')
              ? Scratchpad.exportAnnotRegionDataUrl(rect) : '';
            return createFallbackCardDataUrl(rect, info && info.quote, annotInk);
          })
          .then(function (imgRes) {
            if (ticket !== captureTicket) return;
            openCapturePopover({
              kind: 'region',
              course: course,
              rect: rect,
              quote: info.quote,
              context: info.context,
              locationLabel: info.locationLabel,
              anchor: info.anchor,
              region: info.region,
              imageDataUrl: imgRes && imgRes.dataUrl ? imgRes.dataUrl : '',
              imageWidth: imgRes && imgRes.width ? imgRes.width : rect.width,
              imageHeight: imgRes && imgRes.height ? imgRes.height : rect.height,
              hasInitialInk: !!(imgRes && imgRes.nativeCapture)
            });
          });
      });
    });
  }

  /* ---------------- 紧凑确认气泡（支持在截图上直接补画 + 极简备注） ---------------- */
  function positionPopoverNear(el, rect) {
    if (!el) return;
    var vw = global.innerWidth || 1280;
    var vh = global.innerHeight || 800;
    var box = el.getBoundingClientRect ? el.getBoundingClientRect() : { width: 400, height: 340 };
    var pw = Math.min(vw - 24, box.width || 400);
    var ph = Math.min(vh - 28, box.height || 340);
    var left, top;
    if (rect) {
      left = Math.max(12, Math.min(vw - pw - 12, rect.left));
      if (rect.bottom + 12 + ph <= vh - 12) {
        top = rect.bottom + 12;
      } else if (rect.top - 12 - ph >= 12) {
        top = rect.top - 12 - ph;
      } else if (rect.right + 12 + pw <= vw - 12) {
        left = rect.right + 12;
        top = Math.max(14, Math.min(vh - ph - 14, rect.top));
      } else {
        top = Math.max(14, Math.round((vh - ph) / 2));
      }
    } else {
      left = Math.round((vw - pw) / 2);
      top = Math.max(24, Math.round((vh - ph) / 3));
    }
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
  }

  function destroyPopoverImes() {
    if (activeCaptureIme) {
      if (typeof activeCaptureIme.destroy === 'function') { try { activeCaptureIme.destroy(); } catch (e) {} }
      activeCaptureIme = null;
    }
    if (activeDetailIme) {
      if (typeof activeDetailIme.destroy === 'function') { try { activeDetailIme.destroy(); } catch (e2) {} }
      activeDetailIme = null;
    }
    activeCaptureK7Handler = null;
    activeCaptureUndoHandler = null;
    activeCaptureIsQuickRegion = false;
  }

  function closePopovers(opts) {
    popoverSeq += 1; destroyPopoverImes(); activePopover = null; activeDetailDoubtId = '';
    if (capturePopEl) { capturePopEl.hidden = true; if (capturePopEl.setAttribute) capturePopEl.setAttribute('hidden', ''); UI.clear(capturePopEl); }
    if (detailPopEl) { detailPopEl.hidden = true; if (detailPopEl.setAttribute) detailPopEl.setAttribute('hidden', ''); UI.clear(detailPopEl); }
    if (!(opts && opts.keepModal) && !captureMode && !isLightboxOpen()) popDoubtModal(!!(opts && opts.skipRestore));
  }

  function composeStagePng(baseImgEl, baseDataUrl, inkStrokes, baseW, baseH) {
    if (!baseDataUrl && (!inkStrokes || !inkStrokes.length)) {
      return Promise.resolve({ dataUrl: '', width: 0, height: 0, hasInk: false });
    }
    if (!inkStrokes || !inkStrokes.length) {
      return Promise.resolve({ dataUrl: baseDataUrl, width: baseW || 0, height: baseH || 0, hasInk: false });
    }
    var d = doc();
    if (!d || typeof d.createElement !== 'function') {
      return Promise.resolve({ dataUrl: baseDataUrl, width: baseW || 0, height: baseH || 0, hasInk: true });
    }
    var w = Math.max(1, Math.round((baseImgEl && baseImgEl.naturalWidth) || baseW || 400));
    var hPx = Math.max(1, Math.round((baseImgEl && baseImgEl.naturalHeight) || baseH || 240));
    var cv = d.createElement('canvas');
    cv.width = w;
    cv.height = hPx;
    var ctx = cv.getContext && cv.getContext('2d');
    if (!ctx) {
      cv.width = 0;
      cv.height = 0;
      return Promise.resolve({ dataUrl: baseDataUrl, width: w, height: hPx, hasInk: true });
    }

    function drawStrokesAndExport() {
      try {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (var i = 0; i < inkStrokes.length; i++) {
          var st = inkStrokes[i];
          if (!st || !st.pts || !st.pts.length) continue;
          ctx.strokeStyle = st.color || '#cf3e36';
          ctx.lineWidth = Math.max(2, Math.round(Math.min(w, hPx) * 0.008));
          ctx.beginPath();
          ctx.moveTo(st.pts[0][0] * w, st.pts[0][1] * hPx);
          for (var j = 1; j < st.pts.length; j++) {
            ctx.lineTo(st.pts[j][0] * w, st.pts[j][1] * hPx);
          }
          ctx.stroke();
        }
        return { dataUrl: cv.toDataURL('image/png'), width: w, height: hPx, hasInk: true };
      } catch (e) {
        return { dataUrl: baseDataUrl, width: w, height: hPx, hasInk: true };
      } finally {
        cv.width = 0;
        cv.height = 0;
      }
    }

    if (baseImgEl && baseImgEl.complete && baseImgEl.naturalWidth > 0) {
      try { ctx.drawImage(baseImgEl, 0, 0, w, hPx); } catch (e) {}
      return Promise.resolve(drawStrokesAndExport());
    }
    if (baseDataUrl && typeof global.Image === 'function') {
      return new Promise(function (resolve) {
        var im = new global.Image();
        im.onload = function () {
          try { ctx.drawImage(im, 0, 0, w, hPx); } catch (e) {}
          resolve(drawStrokesAndExport());
        };
        im.onerror = function () { resolve(drawStrokesAndExport()); };
        im.src = baseDataUrl;
      });
    }
    ctx.fillStyle = '#fbf8f1';
    ctx.fillRect(0, 0, w, hPx);
    return Promise.resolve(drawStrokesAndExport());
  }

  function openCapturePopover(opts) {
    var d = doc();
    if (!d || !d.body || !opts || !opts.course) { popDoubtModal(false); return; }
    closePopovers({ keepModal: true });
    pushDoubtModal();
    if (!capturePopEl) {
      capturePopEl = h('section#doubtCapturePopover.doubt-capture-popover', {
        role: 'dialog',
        'aria-label': '添加疑惑批注',
        hidden: true
      });
      d.body.appendChild(capturePopEl);
    }

    var isQuickRegion = (opts.kind === 'region' && !!opts.imageDataUrl);
    var inkColor = '#cf3e36';
    var inkStrokes = [];
    var activeInk = null;
    var stageImgEl = null;
    var stageCanvasEl = null;
    var stageRectCache = null;
    var inkRedrawRaf = null;
    var undoInkBtn = null;
    var clearInkBtn = null;

    function syncInkButtons() {
      var hasStrokes = inkStrokes.length > 0;
      if (undoInkBtn) {
        undoInkBtn.disabled = !hasStrokes;
        if (isQuickRegion) {
          undoInkBtn.hidden = !hasStrokes;
          if (undoInkBtn.setAttribute) {
            if (hasStrokes) undoInkBtn.removeAttribute('hidden');
            else undoInkBtn.setAttribute('hidden', '');
          }
        }
      }
      if (clearInkBtn) clearInkBtn.disabled = !hasStrokes;
    }

    function redrawInkOverlay(skipMeasure) {
      if (inkRedrawRaf != null && typeof global.cancelAnimationFrame === 'function') {
        global.cancelAnimationFrame(inkRedrawRaf);
        inkRedrawRaf = null;
      }
      if (!stageCanvasEl) return;
      var box = (skipMeasure && stageRectCache)
        ? stageRectCache
        : (stageCanvasEl.getBoundingClientRect ? stageCanvasEl.getBoundingClientRect() : { width: 360, height: 180 });
      var cw = Math.max(1, Math.round(box.width || 360));
      var ch = Math.max(1, Math.round(box.height || 180));
      if (stageCanvasEl.width !== cw) stageCanvasEl.width = cw;
      if (stageCanvasEl.height !== ch) stageCanvasEl.height = ch;
      var ctx = stageCanvasEl.getContext && stageCanvasEl.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, cw, ch);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (var i = 0; i < inkStrokes.length; i++) {
        var st = inkStrokes[i];
        if (!st || !st.pts || !st.pts.length) continue;
        ctx.strokeStyle = st.color || '#cf3e36';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(st.pts[0][0] * cw, st.pts[0][1] * ch);
        for (var j = 1; j < st.pts.length; j++) {
          ctx.lineTo(st.pts[j][0] * cw, st.pts[j][1] * ch);
        }
        ctx.stroke();
      }
      syncInkButtons();
    }

    function scheduleInkRedraw() {
      if (!stageCanvasEl) return;
      if (typeof global.requestAnimationFrame !== 'function') {
        redrawInkOverlay(true);
        return;
      }
      if (inkRedrawRaf != null) return;
      inkRedrawRaf = global.requestAnimationFrame(function () {
        inkRedrawRaf = null;
        redrawInkOverlay(true);
      });
    }

    var stageWrap = null;
    var quickInkTools = null;
    if (opts.imageDataUrl) {
      var dotRed = h('button.doubt-ink-dot.is-red.is-active', { type: 'button', title: '朱红补笔', 'aria-label': '朱红补笔' });
      var dotTeal = h('button.doubt-ink-dot.is-teal', { type: 'button', title: '竹青补笔', 'aria-label': '竹青补笔' });
      var dotAmber = h('button.doubt-ink-dot.is-amber', { type: 'button', title: '琥珀补笔', 'aria-label': '琥珀补笔' });
      var dots = [
        { el: dotRed, color: '#cf3e36' },
        { el: dotTeal, color: '#1c7866' },
        { el: dotAmber, color: '#d48617' }
      ];
      dots.forEach(function (item) {
        item.el.onclick = function () {
          inkColor = item.color;
          dots.forEach(function (x) { x.el.classList.toggle('is-active', x.el === item.el); });
        };
      });
      undoInkBtn = h('button.doubt-mini-btn', {
        type: 'button',
        text: isQuickRegion ? '撤销' : '撤销一笔',
        disabled: true,
        hidden: isQuickRegion ? true : null,
        onclick: function () {
          if (!inkStrokes.length) return;
          inkStrokes.pop();
          redrawInkOverlay();
        }
      });
      if (!isQuickRegion) {
        clearInkBtn = h('button.doubt-mini-btn', {
          type: 'button',
          text: '清补笔',
          disabled: true,
          onclick: function () {
            if (!inkStrokes.length) return;
            inkStrokes = [];
            redrawInkOverlay();
          }
        });
      }

      stageImgEl = h('img.doubt-stage-img', { src: opts.imageDataUrl, alt: '圈选截图预览' });
      stageCanvasEl = h('canvas.doubt-stage-canvas', { 'aria-label': '在截图上继续手绘批注' });
      stageImgEl.onload = function () { redrawInkOverlay(); positionPopoverNear(capturePopEl, opts.rect); };

      var toNorm = function (ev) {
        var b = stageRectCache || (stageCanvasEl.getBoundingClientRect ? stageCanvasEl.getBoundingClientRect() : { left: 0, top: 0, width: 360, height: 180 });
        return [
          Math.max(0, Math.min(1, ((ev.clientX || 0) - b.left) / Math.max(1, b.width))),
          Math.max(0, Math.min(1, ((ev.clientY || 0) - b.top) / Math.max(1, b.height)))
        ];
      };
      stageCanvasEl.addEventListener('mousedown', function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        if (ev && ev.stopPropagation) ev.stopPropagation();
      });
      stageCanvasEl.addEventListener('selectstart', function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); });
      stageCanvasEl.addEventListener('dragstart', function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); });
      stageCanvasEl.addEventListener('pointerdown', function (ev) {
        if (ev.button != null && ev.button !== 0) return;
        if (ev.preventDefault) ev.preventDefault();
        if (ev.stopPropagation) ev.stopPropagation();
        stageRectCache = stageCanvasEl.getBoundingClientRect ? stageCanvasEl.getBoundingClientRect() : null;
        activeInk = { pointerId: ev.pointerId != null ? ev.pointerId : 'ink', color: inkColor, pts: [toNorm(ev)] };
        inkStrokes.push(activeInk);
        if (stageCanvasEl.setPointerCapture && ev.pointerId != null) {
          try { stageCanvasEl.setPointerCapture(ev.pointerId); } catch (err) {}
        }
        redrawInkOverlay(true);
      });
      stageCanvasEl.addEventListener('pointermove', function (ev) {
        if (!activeInk) return;
        if (ev.pointerId != null && activeInk.pointerId !== 'ink' && ev.pointerId !== activeInk.pointerId) return;
        if (ev.preventDefault) ev.preventDefault();
        if (ev.stopPropagation) ev.stopPropagation();
        activeInk.pts.push(toNorm(ev));
        scheduleInkRedraw();
      });
      var endInk = function (ev) {
        if (!activeInk) return;
        if (ev && ev.pointerId != null && activeInk.pointerId !== 'ink' && ev.pointerId !== activeInk.pointerId) return;
        activeInk = null;
        stageRectCache = null;
        redrawInkOverlay(true);
      };
      stageCanvasEl.addEventListener('pointerup', endInk);
      stageCanvasEl.addEventListener('pointercancel', endInk);

      activeCaptureUndoHandler = function () {
        if (!inkStrokes.length) return false;
        inkStrokes.pop();
        redrawInkOverlay();
        return true;
      };

      if (isQuickRegion) {
        quickInkTools = h('div.doubt-stage-tools.is-quick', [dotRed, dotTeal, dotAmber, undoInkBtn]);
        stageWrap = h('div.doubt-stage-box.is-hero', [
          h('div.doubt-stage-frame', [stageImgEl, stageCanvasEl])
        ]);
      } else {
        stageWrap = h('div.doubt-stage-wrap', [
          h('div.doubt-stage-toolbar', [
            h('span', { text: '可在图上直接补画' }),
            h('div.doubt-stage-tools', [dotRed, dotTeal, dotAmber, undoInkBtn, clearInkBtn])
          ]),
          h('div.doubt-stage-box', [
            h('div.doubt-stage-frame', [stageImgEl, stageCanvasEl])
          ])
        ]);
      }
    }

    var noteInput = isQuickRegion ? null : h('textarea.doubt-note-input', {
      rows: 2,
      maxlength: 1200,
      'aria-label': '疑惑或课程改进批注',
      placeholder: '补充疑惑说明（可留空）'
    });

    var canAskAi = !!(global.StudyAssist && typeof StudyAssist.openForDoubt === 'function');
    var askAiBtn = canAskAi ? h('button.btn.primary.sm.doubt-send-btn', { type: 'button', text: '发送' }) : null;
    var saveBtn = h('button.btn' + (canAskAi ? '.sm.doubt-ghost-btn' : '.primary.sm'), { type: 'button', text: isQuickRegion ? '仅存疑惑' : '保存疑惑' });
    var cancelBtn = isQuickRegion ? null : h('button.btn.sm', { type: 'button', text: '取消', onclick: function () { closePopovers(); } });

    var localSavingBusy = false;
    var myPopSeq = popoverSeq;
    var myPageGen = pageGen;
    var myPage = (global.App && typeof App.current === 'function') ? App.current() : '';
    var myCourseKey = (opts.course && opts.course.key) ? String(opts.course.key) : '';
    function isSameCaptureContext() {
      var curPage = (global.App && typeof App.current === 'function') ? App.current() : '';
      return myPageGen === pageGen && myPopSeq === popoverSeq && activePopover === 'capture' && (!myPage || curPage === myPage);
    }
    function doSave(openAiAfter) {
      if (localSavingBusy) return;
      localSavingBusy = true;
      savingBusy = true;
      saveBtn.disabled = true;
      if (askAiBtn) askAiBtn.disabled = true;
      if (openAiAfter && askAiBtn) askAiBtn.textContent = '发送中…';
      else saveBtn.textContent = '保存中…';
      var doubtId = (global.Store && typeof Store.uid === 'function')
        ? Store.uid('doubt')
        : ('doubt_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6));
      var noteVal = noteInput ? cleanText(noteInput.value, 1200) : '';
      var composedRef = null;

      composeStagePng(stageImgEl, opts.imageDataUrl, inkStrokes, opts.imageWidth, opts.imageHeight).then(function (composed) {
        composedRef = composed;
        if (composed && composed.dataUrl) {
          return uploadCapturePng(doubtId, composed.dataUrl, composed.width, composed.height, !!(opts.hasInitialInk || composed.hasInk));
        }
        return null;
      }).then(function (captureMeta) {
        var snap = {
          id: doubtId,
          kind: opts.kind === 'region' ? 'region' : 'selection',
          text: opts.quote || '[框选区域]',
          adjacent: opts.context || opts.quote || '',
          note: noteVal,
          region: opts.region || null,
          capture: captureMeta || null
        };
        var res = StudySupport.addDoubt(opts.course, snap, opts.anchor || null);
        if (!res || !res.ok) {
          throw new Error((res && res.reason) || '保存失败');
        }
        if (global.Store && typeof Store.flush === 'function') {
          return Store.flush().then(function (saved) {
            if (!saved || !saved.ok || saved.pending) throw new Error((saved && saved.error) || '持久化未完成');
            return res;
          });
        }
        return res;
      }).then(function (res) {
        localSavingBusy = false;
        if (myPopSeq === popoverSeq) savingBusy = false;
        if (global.StudyExperience && typeof StudyExperience.refreshDoubts === 'function') {
          StudyExperience.refreshDoubts(opts.course);
        }
        if (!isSameCaptureContext()) {
          if (global.UI && UI.toast) UI.toast('先前圈选的疑惑已在后台保存。');
          return;
        }
        closePopovers({ skipRestore: !!openAiAfter });
        renderPins();
        syncEntryButtons();
        if (res && res.id) highlightDoubt(res.id);
        if (openAiAfter && global.StudyAssist && typeof StudyAssist.openForDoubt === 'function') {
          StudyAssist.openForDoubt({
            course: opts.course,
            expectedPage: myPage,
            expectedCourseKey: myCourseKey,
            doubtId: (res && res.id) || doubtId,
            quote: opts.quote || '[框选区域]',
            context: opts.context || opts.quote || '',
            note: noteVal,
            imageDataUrl: composedRef && composedRef.dataUrl ? composedRef.dataUrl : '',
            fileName: '框选截图.png',
            autoSend: true,
            suggestedQuestion: noteVal || StudySupport.doubtPrompts.region
          });
          return;
        }
        if (global.UI && UI.toast) {
          UI.toast(res && res.existing ? '已更新该处疑惑批注。' : '已记入疑惑笔记。');
        }
      }).catch(function (err) {
        localSavingBusy = false;
        if (myPopSeq === popoverSeq) savingBusy = false;
        if (isSameCaptureContext() && saveBtn.isConnected !== false) {
          saveBtn.disabled = false;
          saveBtn.textContent = isQuickRegion ? '仅存疑惑' : '保存疑惑';
          if (askAiBtn) {
            askAiBtn.disabled = false;
            askAiBtn.textContent = '发送';
          }
        }
        if (global.UI && UI.toast) {
          UI.toast('疑惑批注暂未保存：' + ((err && err.message) || '请重试'));
        }
      });
    }

    saveBtn.onclick = function () { doSave(false); };
    if (askAiBtn) askAiBtn.onclick = function () { doSave(true); };
    activeCaptureK7Handler = function () {
      if (localSavingBusy || !isSameCaptureContext()) return true;
      var run = function () { if (isSameCaptureContext()) doSave(canAskAi); };
      if (activeCaptureIme && typeof activeCaptureIme.hasInk === 'function' && activeCaptureIme.hasInk() && typeof activeCaptureIme.commitNow === 'function') {
        Promise.resolve(activeCaptureIme.commitNow()).then(run, run);
      } else {
        run();
      }
      return true;
    };
    activeCaptureIsQuickRegion = isQuickRegion;
    if (noteInput) {
      noteInput.addEventListener('keydown', function (ev) {
        if (!ev || ev.isComposing || ev.keyCode === 229) return;
        if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey) && !ev.altKey && canAskAi) {
          ev.preventDefault();
          doSave(true);
          return;
        }
        if (ev.key === 'Enter' && !ev.shiftKey && !ev.ctrlKey && !ev.altKey) {
          ev.preventDefault();
          doSave(false);
        }
      });
    }

    UI.clear(capturePopEl);
    if (capturePopEl.classList) {
      capturePopEl.classList.toggle('is-quick-region', isQuickRegion);
    }
    if (isQuickRegion) {
      capturePopEl.appendChild(h('div.doubt-pop-head.is-quick', [
        h('div.doubt-pop-title-wrap', [
          opts.locationLabel ? h('span.doubt-pop-loc', { text: opts.locationLabel }) : h('span.doubt-pop-loc', { text: '框选截图' })
        ]),
        h('div.doubt-pop-head-right', [
          quickInkTools,
          h('button.doubt-pop-close', { type: 'button', text: '×', 'aria-label': '关闭', onclick: function () { closePopovers(); } })
        ].filter(Boolean))
      ]));
      if (stageWrap) capturePopEl.appendChild(stageWrap);
      capturePopEl.appendChild(h('div.doubt-pop-foot.is-quick', [
        saveBtn,
        askAiBtn
      ].filter(Boolean)));
    } else {
      capturePopEl.appendChild(h('div.doubt-pop-head', [
        h('div.doubt-pop-title-wrap', [
          h('h3.doubt-pop-title', { text: '记入疑惑笔记' }),
          opts.locationLabel ? h('span.doubt-pop-loc', { text: opts.locationLabel }) : null
        ]),
        h('button.doubt-pop-close', { type: 'button', text: '×', 'aria-label': '关闭', onclick: function () { closePopovers(); } })
      ]));
      if (stageWrap) capturePopEl.appendChild(stageWrap);
      var preview = StudySupport.doubtContent({ kind: opts.kind, quote: opts.quote }).quote;
      if (preview) capturePopEl.appendChild(h('p.doubt-quote-preview', { text: preview }));
      if (noteInput) capturePopEl.appendChild(noteInput);
      capturePopEl.appendChild(h('div.doubt-pop-foot', [
        h('div.doubt-pop-actions', [cancelBtn, saveBtn, askAiBtn].filter(Boolean))
      ]));
    }

    activePopover = 'capture';
    capturePopEl.hidden = false;
    if (capturePopEl.removeAttribute) capturePopEl.removeAttribute('hidden');
    positionPopoverNear(capturePopEl, opts.rect);
    if (stageCanvasEl) redrawInkOverlay();
    if (noteInput) {
      try { noteInput.focus(); } catch (e) {}
    } else if (askAiBtn && typeof askAiBtn.focus === 'function') {
      try { askAiBtn.focus(); } catch (e2) {}
    }
  }

  function openForSelection(snapshot) {
    if (!snapshot) return false;
    var course = currentPageContext();
    if (!course) return false;
    var node = snapshot.anchorNode || snapshot.node;
    var pos = null;
    if (global.StudyExperience && typeof StudyExperience.buildAnchor === 'function' && snapshot.node) {
      pos = StudyExperience.buildAnchor(snapshot.node, node);
    } else if (node && node.getBoundingClientRect) {
      pos = {
        text: cleanText(node.textContent, 240),
        tag: String(node.tagName || 'P'),
        occurrence: 0,
        offset: 0,
        y: global.scrollY || 0
      };
    }
    var sectionTitle = findNearestHeading(node, snapshot.node);
    openCapturePopover({
      kind: 'selection',
      course: course,
      rect: snapshot.rect || (node && node.getBoundingClientRect ? node.getBoundingClientRect() : null),
      quote: snapshot.quoteText || snapshot.text || '',
      context: snapshot.adjacent || snapshot.text || '',
      locationLabel: sectionTitle || '正文划词',
      anchor: pos,
      region: sectionTitle ? { anchorKind: 'block', anchorKey: '', anchorIndex: 0, tag: String((node && node.tagName) || 'P'), textHint: cleanText(node && node.textContent, 240), occurrence: pos ? pos.occurrence : 0, rx: 0, ry: 0, rw: 1, rh: 1, sectionTitle: sectionTitle } : null,
      imageDataUrl: ''
    });
    return true;
  }

  /* ---------------- 大图灯箱与页内标框详情气泡 ---------------- */
  function openImageLightbox(url, caption) {
    var d = doc();
    if (!d || !d.body || !url) return;
    if (!lightboxEl) {
      lightboxEl = h('div#doubtImageLightbox.doubt-image-lightbox', {
        role: 'dialog',
        'aria-label': '批注截图预览',
        hidden: true,
        onclick: function (ev) {
          if (ev.target === lightboxEl) closeImageLightbox();
        }
      });
      d.body.appendChild(lightboxEl);
    }
    UI.clear(lightboxEl);
    var inner = h('div.doubt-image-lightbox-inner', [
      h('img.doubt-image-lightbox-img', { src: url, alt: caption || '疑惑批注截图' }),
      caption ? h('div.doubt-image-lightbox-caption', { text: caption }) : null,
      h('button.btn.sm', { type: 'button', text: '关闭预览 (ESC)', onclick: closeImageLightbox })
    ]);
    lightboxEl.appendChild(inner);
    lightboxEl.hidden = false;
    if (lightboxEl.removeAttribute) lightboxEl.removeAttribute('hidden');
    if (global.InkSession && typeof InkSession.pushModal === 'function') InkSession.pushModal('doubt-lightbox', { suspendNav: true });
  }

  function closeImageLightbox(opts) {
    if (!lightboxEl) return;
    lightboxEl.hidden = true;
    if (lightboxEl.setAttribute) lightboxEl.setAttribute('hidden', '');
    UI.clear(lightboxEl);
    if (global.InkSession && typeof InkSession.popModal === 'function') InkSession.popModal('doubt-lightbox', opts && opts.skipRestore ? { skipRestore: true } : undefined);
  }

  function openDetailPopover(course, doubt, anchorRect, startEditing) {
    var d = doc();
    if (!d || !d.body || !course || !doubt) return;
    closePopovers({ keepModal: true });
    pushDoubtModal();
    if (!detailPopEl) {
      detailPopEl = h('section#doubtDetailPopover.doubt-detail-popover', {
        role: 'dialog',
        'aria-label': '疑惑批注详情',
        hidden: true
      });
      d.body.appendChild(detailPopEl);
    }

    var editing = !!startEditing;
    function renderDetail() {
      if (activeDetailIme) {
        if (typeof activeDetailIme.destroy === 'function') { try { activeDetailIme.destroy(); } catch (e) {} }
        activeDetailIme = null;
      }
      UI.clear(detailPopEl);
      var content = StudySupport.doubtContent(doubt);
      var loc = doubt.region && doubt.region.sectionTitle;
      detailPopEl.appendChild(h('div.doubt-pop-head', [
        h('div.doubt-pop-title-wrap', [
          h('h3.doubt-pop-title', { text: '疑惑批注' }),
          loc ? h('span.doubt-pop-loc', { text: loc }) : null
        ]),
        h('button.doubt-pop-close', { type: 'button', text: '×', 'aria-label': '关闭', onclick: closePopovers })
      ]));

      if (doubt.capture && doubt.capture.url) {
        var thumbWrap = h('div.doubt-detail-thumb-wrap', {
          title: '点击放大查看高清截图',
          onclick: function () { openImageLightbox(doubt.capture.url, content.note || loc || ''); }
        }, [
          h('img.doubt-detail-thumb', { src: doubt.capture.url, alt: '疑惑批注截图' })
        ]);
        detailPopEl.appendChild(thumbWrap);
      }

      var needReply = !!content.clarify;
      if (needReply) detailPopEl.appendChild(h('p.study-doubt-clarify', { text: content.clarify }));
      if (editing) {
        var editTa = h('textarea.doubt-note-input', {
          rows: 3,
          maxlength: 1200,
          value: content.note,
          placeholder: '写下你想弄懂的地方…'
        });
        var saveEdit = function () {
          var nextNote = cleanText(editTa.value, 1200);
          var res = StudySupport.updateDoubt(course, doubt.id, { note: nextNote });
          if (!res || !res.ok) {
            if (global.UI && UI.toast) UI.toast((res && res.reason) || '保存失败');
            return;
          }
          doubt = StudySupport.getDoubt(course, doubt.id) || doubt;
          editing = false;
          if (global.Store && typeof Store.flush === 'function') Store.flush();
          renderDetail();
          renderPins();
          if (global.StudyExperience && typeof StudyExperience.refreshDoubts === 'function') {
            StudyExperience.refreshDoubts(course);
          }
          if (global.UI && UI.toast) UI.toast('批注已更新。');
        };
        editTa.addEventListener('keydown', function (ev) {
          if (!ev || ev.isComposing || ev.keyCode === 229) return;
          if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); saveEdit(); }
        });
        detailPopEl.appendChild(editTa);
        if (global.HandwritingIME && typeof HandwritingIME.create === 'function') {
          activeDetailIme = HandwritingIME.create({
            variant: 'compact',
            minimalChrome: true,
            allowWide: true,
            defaultPauseMs: 0,
            defaultOpen: false,
            target: editTa,
            canvasPlaceholder: '手写回复，支持多行连写'
          });
          var detailImeToggle = h('button.doubt-mini-btn', {
            type: 'button',
            text: '手写输入',
            onclick: function () {
              if (!activeDetailIme) return;
              var next = !activeDetailIme.isOpen();
              activeDetailIme.setOpen(next);
              detailImeToggle.classList.toggle('is-active', next);
            }
          });
          detailPopEl.appendChild(activeDetailIme.el);
          detailPopEl.appendChild(h('div.doubt-pop-foot', [
            detailImeToggle,
            h('div.doubt-pop-actions', [
              h('button.btn.sm', { type: 'button', text: '取消', onclick: function () { editing = false; renderDetail(); } }),
              h('button.btn.primary.sm', { type: 'button', text: '保存修改', onclick: function () {
                if (activeDetailIme && activeDetailIme.hasInk && activeDetailIme.hasInk()) {
                  Promise.resolve(activeDetailIme.commitNow()).then(saveEdit, saveEdit);
                } else {
                  saveEdit();
                }
              } })
            ])
          ]));
        } else {
          detailPopEl.appendChild(h('div.doubt-pop-foot', [
            h('span.doubt-pop-tip', { text: 'Enter 保存 · Shift+Enter 换行' }),
            h('div.doubt-pop-actions', [
              h('button.btn.sm', { type: 'button', text: '取消', onclick: function () { editing = false; renderDetail(); } }),
              h('button.btn.primary.sm', { type: 'button', text: '保存修改', onclick: saveEdit })
            ])
          ]));
        }
        try { editTa.focus(); } catch (e) {}
      } else {
        if (content.note) detailPopEl.appendChild(h('div.doubt-detail-note', { text: content.note }));
        if (content.quote) detailPopEl.appendChild(h('p.doubt-quote-preview', { text: content.quote }));
        if (Array.isArray(doubt.qa) && doubt.qa.length) {
          detailPopEl.appendChild(h('details.doubt-qa-details', [
            h('summary', { text: '问答记录 · ' + doubt.qa.length + ' 轮' }),
            h('div.doubt-qa-list', doubt.qa.map(function (turn) {
              return h('div.doubt-qa-item', [
                turn.q ? h('div.doubt-qa-q', { text: '问：' + turn.q }) : null,
                turn.a ? h('div.doubt-qa-a', { text: '答：' + turn.a }) : null
              ]);
            }))
          ]));
        }
        var btns = [
          h('button.btn' + (needReply ? '.primary.sm' : '.sm'), {
            type: 'button',
            text: needReply ? '补充说明' : (content.note ? '编辑批注' : '补充批注'),
            onclick: function () { editing = true; renderDetail(); }
          }),
          h('button.btn.sm', {
            type: 'button',
            text: '✓ 已解决',
            onclick: function () {
              var res = StudySupport.resolveDoubt(course, doubt.id, true);
              if (res && res.ok) {
                if (global.Store && typeof Store.flush === 'function') Store.flush();
                closePopovers();
                renderPins();
                syncEntryButtons();
                if (global.StudyExperience && typeof StudyExperience.refreshDoubts === 'function') {
                  StudyExperience.refreshDoubts(course);
                }
                if (global.UI && UI.toast) UI.toast('已标记为已解决。');
              }
            }
          }),
          h('button.btn.sm', {
            type: 'button',
            text: '删除',
            onclick: function () {
              var res = StudySupport.removeDoubt(course, doubt.id);
              if (res && res.ok) {
                if (res.captureId) deleteCapturePng(res.captureId);
                if (global.Store && typeof Store.flush === 'function') Store.flush();
                closePopovers();
                renderPins();
                syncEntryButtons();
                if (global.StudyExperience && typeof StudyExperience.refreshDoubts === 'function') {
                  StudyExperience.refreshDoubts(course);
                }
                if (global.UI && UI.toast) UI.toast('已删除该条疑惑批注。');
              }
            }
          })
        ];
        if (global.StudyAssist && (typeof StudyAssist.openForDoubt === 'function' || (typeof StudyAssist.identity === 'function' && StudyAssist.identity()))) {
          btns.unshift(h('button.btn' + (needReply ? '.sm' : '.primary.sm'), {
            type: 'button',
            text: '问 AI',
            onclick: function () {
              closePopovers({ skipRestore: true });
              var askMsg = content.note || StudySupport.doubtPrompts.explain;
              if (typeof StudyAssist.openForDoubt === 'function') {
                StudyAssist.openForDoubt({
                  course: course,
                  doubtId: doubt.id,
                  quote: doubt.quote,
                  context: doubt.context || doubt.quote,
                  note: content.note,
                  autoSend: false,
                  suggestedQuestion: askMsg
                });
                return;
              }
              var rootNode = d.querySelector('#view .science-reading, #view .teaching-sheet, #view');
              StudyAssist.open({
                key: StudyAssist.identity(),
                node: rootNode,
                text: doubt.quote,
                adjacent: doubt.context || doubt.quote,
                course: course.title,
                anchorNode: rootNode,
                formula: null
              }, 'ask', askMsg);
            }
          }));
        }
        detailPopEl.appendChild(h('div.doubt-pop-foot', [
          h('div.doubt-pop-actions', btns)
        ]));
      }
      positionPopoverNear(detailPopEl, anchorRect);
    }

    activePopover = 'detail';
    activeDetailDoubtId = doubt.id;
    detailPopEl.hidden = false;
    if (detailPopEl.removeAttribute) detailPopEl.removeAttribute('hidden');
    renderDetail();
  }

  /* ---------------- 页内原位标框渲染（文档流绝对定位挂在 #view，GPU 同步滚屏零漂移） ---------------- */
  function isInternalOverlayNode(node) {
    if (!node || node.nodeType !== 1) return false;
    if (node === pinsLayerEl || node.id === 'doubtPinsLayer' || node.id === 'scratchpadAnnotSvg') return true;
    if (node.classList && (node.classList.contains('hw-ime-progress-fill') || node.classList.contains('hw-ime-cands'))) return true;
    return !!(node.closest && node.closest('#doubtPinsLayer, #scratchpadAnnotSvg, .hw-ime-progress-track, .hw-ime-cands'));
  }

  function isInnerScrollEvent(e) {
    var t = e && e.target;
    var d = doc();
    if (!t || t === d || t === global || (d && (t === d.documentElement || t === d.body))) return false;
    return !!(t.closest && t.closest('.cwb-read-scroll, .cwb-pane-scroll, .cwb-rail-scroll, .cwb-sheet-subpage, .cwb-sheet-columns, .chinese-dual-left-body, .chinese-dual-right-body, .question-stem-pane'));
  }

  function ensurePinsLayer() {
    var d = doc();
    if (!d || !d.body) return null;
    var host = (d.getElementById && d.getElementById('view')) || d.body;
    if (!pinsLayerEl) {
      pinsLayerEl = h('div#doubtPinsLayer.doubt-pins-layer', { 'aria-label': '页内疑惑批注标框', hidden: true });
    }
    if (pinsLayerEl.parentNode !== host) {
      updatingPinsLayer = true;
      try { host.appendChild(pinsLayerEl); } finally { updatingPinsLayer = false; }
    }
    return pinsLayerEl;
  }

  function renderPins() {
    var course = currentPageContext();
    var list = (course && pinsVisible) ? StudySupport.doubts(course, false) : [];
    var hasPins = list.length > 0;
    if (!hasPins && pinsLayerEl && pinsLayerEl.hidden && (!pinsLayerEl.childNodes || pinsLayerEl.childNodes.length === 0)) {
      return;
    }
    var layer = ensurePinsLayer();
    if (!layer) return;
    updatingPinsLayer = true;
    try {
      UI.clear(layer);
      if (!hasPins) {
        layer.hidden = true;
        if (layer.setAttribute) layer.setAttribute('hidden', '');
        return;
      }

      var host = layer.parentNode;
      var hostRect = (host && typeof host.getBoundingClientRect === 'function')
        ? host.getBoundingClientRect()
        : { left: 0, top: 0 };
      var rendered = 0;

      for (var i = 0; i < list.length; i++) {
        var doubt = list[i];
        var rect = resolveRegionRect(doubt);
        if (!rect) continue;

        var docLeft = rect.left - hostRect.left;
        var docTop = rect.top - hostRect.top;
        var content = StudySupport.doubtContent(doubt);
        var tagLabel = content.clarify ? '待补充'
          : (content.note ? cleanText(content.note, 8) + (content.note.length > 8 ? '…' : '') : (doubt.capture ? '疑 · 图' : '疑'));
        var tagCls = 'button.doubt-pin-tag' + (content.clarify ? '.has-gemini-msg' : '');
        var tagTitle = content.clarify || content.note || '查看批注';

        (function (item, boxRect, dl, dt, cls, ttl, lbl) {
          var tagBtn = h(cls, {
            type: 'button',
            title: ttl,
            onclick: function (ev) {
              if (ev && ev.stopPropagation) ev.stopPropagation();
              openDetailPopover(course, item, tagBtn.getBoundingClientRect ? tagBtn.getBoundingClientRect() : boxRect);
            }
          }, [
            h('span.doubt-pin-tag-dot', { 'aria-hidden': 'true' }),
            h('span.doubt-pin-tag-text', { text: lbl })
          ]);

          var pinBox = h('div.doubt-pin-box' + (boxRect.isSelection ? '.is-selection' : ''), {
            'data-doubt-pin-id': item.id
          }, [tagBtn]);
          pinBox.style.left = Math.round(dl) + 'px';
          pinBox.style.top = Math.round(dt) + 'px';
          pinBox.style.width = Math.round(boxRect.width) + 'px';
          pinBox.style.height = Math.round(boxRect.height) + 'px';
          layer.appendChild(pinBox);
          rendered++;
        })(doubt, rect, docLeft, docTop, tagCls, tagTitle, tagLabel);
      }

      layer.hidden = rendered === 0;
      if (layer.setAttribute) {
        if (rendered === 0) layer.setAttribute('hidden', '');
        else layer.removeAttribute('hidden');
      }
    } finally {
      updatingPinsLayer = false;
    }
  }

  function scheduleRenderPins() {
    if (pinRepositionRaf != null) return;
    if (!pinsLayerEl || (pinsLayerEl.hidden && (!pinsLayerEl.childNodes || pinsLayerEl.childNodes.length === 0))) {
      if (!pinsVisible) return;
      var courseNow = currentPageContext();
      if (!courseNow || !StudySupport.doubts(courseNow, false).length) return;
    }
    var raf = global.requestAnimationFrame || function (fn) { return global.setTimeout(fn, 16); };
    pinRepositionRaf = raf(function () {
      pinRepositionRaf = null;
      renderPins();
    });
  }

  function highlightDoubt(doubtId) {
    if (!doubtId || !pinsLayerEl) return;
    var targetId = String(doubtId);
    var el = null;
    var list = pinsLayerEl.querySelectorAll ? pinsLayerEl.querySelectorAll('[data-doubt-pin-id]') : (pinsLayerEl.children || []);
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].getAttribute && list[i].getAttribute('data-doubt-pin-id') === targetId) {
        el = list[i];
        break;
      }
    }
    if (!el || !el.classList) return;
    el.classList.add('is-pulse');
    global.setTimeout(function () {
      if (el && el.classList) el.classList.remove('is-pulse');
    }, 1500);
  }

  function togglePinsVisible() {
    savePinsVisible(!pinsVisible);
    renderPins();
    return pinsVisible;
  }

  /* ---------------- 顶栏与专注条入口按钮同步 ---------------- */
  function syncEntryButtons() {
    var d = doc();
    if (!d) return;
    var ctx = currentPageContext();
    var show = !!ctx;
    var count = ctx ? StudySupport.doubts(ctx, false).length : 0;

    var topBtn = d.getElementById && d.getElementById('doubtCaptureBtn');
    if (topBtn) {
      topBtn.hidden = !show;
      if (topBtn.setAttribute) {
        if (show) topBtn.removeAttribute('hidden');
        else topBtn.setAttribute('hidden', '');
      }
      topBtn.classList.toggle('is-active', captureMode);
      topBtn.classList.toggle('has-doubts', count > 0);
      topBtn.textContent = count > 0 ? ('圈选疑惑 ' + count) : '圈选疑惑';
      if (!topBtn._doubtBound) {
        topBtn._doubtBound = true;
        topBtn.addEventListener('click', function () { toggleCaptureMode(); });
      }
    }

    var focusBtn = d.getElementById && d.getElementById('focusDoubtBtn');
    if (focusBtn) {
      focusBtn.hidden = !show;
      if (focusBtn.setAttribute) {
        if (show) focusBtn.removeAttribute('hidden');
        else focusBtn.setAttribute('hidden', '');
      }
      focusBtn.classList.toggle('is-active', captureMode);
      focusBtn.classList.toggle('has-doubts', count > 0);
      focusBtn.textContent = count > 0 ? ('圈选疑惑 ' + count) : '圈选疑惑';
    }
  }

  /* ---------------- 导出结构化 Markdown 摘要（供一键复制给 Gemini） ---------------- */
  function buildGeminiMarkdown() {
    if (!global.StudySupport || typeof StudySupport.allDoubts !== 'function') return '';
    var rows = StudySupport.allDoubts(false);
    if (!rows.length) return '';
    var subjNames = {
      english: '英语', math: '数学', physics: '物理',
      chemistry: '化学', biology: '生物', chinese: '语文',
      extracurricular: '课外拓展', general: '综合'
    };
    var lines = [
      '# 待处理课程疑惑与改进批注清单（共 ' + rows.length + ' 条）',
      '> 请结合以下定位、文字批注与本机截图路径读取对应课程源文件进行修改：',
      ''
    ];
    for (var i = 0; i < rows.length; i++) {
      var c = rows[i].course;
      var db = rows[i].doubt;
      var sn = subjNames[c.subject] || c.subject || '学习';
      var kid = String(c.id || '').replace(/^K:/, '');
      var locParts = [];
      if (db.region && db.region.sectionTitle) locParts.push('章节：' + db.region.sectionTitle);
      if (db.region && db.region.questionId) locParts.push('题号：`' + db.region.questionId + '`');
      if (db.region && db.region.figureSrc) locParts.push('插图：`' + db.region.figureSrc + '`');
      lines.push((i + 1) + '. **[' + sn + '] `' + kid + '` ' + (c.title || kid) + '**（`id=' + db.id + '`' + (locParts.length ? (' · ' + locParts.join(' · ')) : '') + '）');
      if (db.note) lines.push('   - **我的批注/提问**：' + db.note);
      if (db.quote) lines.push('   - 原文摘录：' + db.quote);
      if (db.capture && db.capture.path) lines.push('   - 手绘截图路径：`' + db.capture.path + '`');
      if (Array.isArray(db.qa) && db.qa.length) {
        for (var qIdx = 0; qIdx < db.qa.length; qIdx++) {
          var qaItem = db.qa[qIdx];
          if (qaItem.q) lines.push('   - 当场问 AI：' + qaItem.q + (qaItem.a ? (' → AI 答：' + cleanText(qaItem.a, 180)) : ''));
        }
      }
      if (db.geminiReview && db.geminiReview.message) {
        lines.push('   - 上次 Gemini 复核（' + db.geminiReview.status + (db.geminiReview.repliedAt ? ' · 已回复' : '') + '）：' + db.geminiReview.message);
      }
    }
    return lines.join('\n');
  }

  /* ---------------- 生命周期与全局事件 ---------------- */
  function cleanupForPage() {
    pageGen += 1; savingBusy = false;
    cancelCaptureMode(false); closePopovers({ skipRestore: true }); closeImageLightbox({ skipRestore: true }); popDoubtModal(true);
  }
  function beforeRender() { cleanupForPage(); }

  function onPageRendered() {
    cleanupForPage();
    syncEntryButtons();
    renderPins();
    var d = doc();
    var view = d && d.getElementById ? d.getElementById('view') : null;
    if (view && view !== pinObservedRoot) {
      pinObservedRoot = view;
      pinObservedContentRoot = null;
      if (global.MutationObserver) {
        if (pinObserver) pinObserver.disconnect();
        pinObserver = new global.MutationObserver(function (records) {
          if (updatingPinsLayer) return;
          if (records && records.length) {
            var meaningful = false;
            for (var r = 0; r < records.length; r++) {
              if (!isInternalOverlayNode(records[r].target)) { meaningful = true; break; }
            }
            if (!meaningful) return;
          }
          scheduleRenderPins();
        });
        pinObserver.observe(view, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'hidden', 'class', 'data-ex-reveal'] });
      }
      if (global.ResizeObserver) {
        if (pinResizeObserver) pinResizeObserver.disconnect();
        pinResizeObserver = new global.ResizeObserver(function () {
          scheduleRenderPins();
        });
        try { pinResizeObserver.observe(view); } catch (err) {}
      }
      if (typeof view.addEventListener === 'function') {
        view.addEventListener('load', function (ev) {
          var t = ev && ev.target;
          if (t && t.tagName && String(t.tagName).toUpperCase() === 'IMG') scheduleRenderPins();
        }, true);
        view.addEventListener('toggle', function () {
          scheduleRenderPins();
        }, true);
      }
    }
    if (view && pinResizeObserver && typeof view.querySelector === 'function') {
      var nextContent = view.querySelector('.unified-lesson-player, .science-reading, .teaching-sheet, .cwb-shell');
      if (nextContent && nextContent !== pinObservedContentRoot) {
        if (pinObservedContentRoot && typeof pinResizeObserver.unobserve === 'function') {
          try { pinResizeObserver.unobserve(pinObservedContentRoot); } catch (err2) {}
        }
        try { pinResizeObserver.observe(nextContent); } catch (err3) {}
        pinObservedContentRoot = nextContent;
      }
    }
  }

  if (global.InkSession) {
    if (typeof InkSession.registerOverlay === 'function') InkSession.registerOverlay('doubt-capture', 80, function () { return isActive(); });
    if (typeof InkSession.registerEsc === 'function') {
      InkSession.registerEsc('doubt-lightbox', 95, function () { if (!isLightboxOpen()) return false; closeImageLightbox(); return true; });
      InkSession.registerEsc('doubt-popover', 80, function () { if (!activePopover) return false; closePopovers(); return true; });
      InkSession.registerEsc('doubt-capture', 80, function () { if (!captureMode) return false; cancelCaptureMode(true); return true; });
    }
  }
  if (global.PageLifecycle && typeof PageLifecycle.registerPageCleanup === 'function') {
    PageLifecycle.registerPageCleanup('doubt-annotator', '*', cleanupForPage);
  }

  var d0 = doc();
  if (d0 && typeof d0.addEventListener === 'function') {
    d0.addEventListener('keydown', function (e) {
      if (!e) return;
      var inEditable = isEditableEl(e.target) || isEditableEl(d0.activeElement);
      if (inEditable && (e.isComposing || e.keyCode === 229)) return;
      if (!inEditable && (e.key === 'Enter' || e.code === 'Enter' || e.keyCode === 13) && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (activePopover === 'capture' && activeCaptureIsQuickRegion && capturePopEl && !capturePopEl.hidden && typeof activeCaptureK7Handler === 'function') {
          if (e.preventDefault) e.preventDefault();
          if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
          activeCaptureK7Handler();
          return;
        }
      }
      if (e.defaultPrevented) return;
      if (e.key !== 'Escape' && e.code !== 'Escape' && e.keyCode !== 27) return;
      if (isLightboxOpen()) {
        if (e.preventDefault) e.preventDefault();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        closeImageLightbox();
        return;
      }
      if (activePopover) {
        if (e.preventDefault) e.preventDefault();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        closePopovers();
        return;
      }
      if (captureMode) {
        if (e.preventDefault) e.preventDefault();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        cancelCaptureMode(true);
      }
    }, true);

    d0.addEventListener('pointerdown', function (e) {
      if (activePopover === 'detail' && detailPopEl && !detailPopEl.hidden) {
        if (e && e.target && !detailPopEl.contains(e.target) && !(e.target.closest && e.target.closest('.doubt-pin-tag'))) {
          closePopovers();
        }
      }
    }, true);

    /* 主文档滚屏由 GPU 合成器自动同步文档流标框，无需 JS 重绘；仅局部内部滚动栏滚动时刷新 */
    d0.addEventListener('scroll', function (e) {
      if (isInnerScrollEvent(e)) scheduleRenderPins();
    }, { passive: true, capture: true });
  }
  if (global.addEventListener) {
    global.addEventListener('resize', scheduleRenderPins);
  }

  global.DoubtAnnotator = {
    startCaptureMode: startCaptureMode,
    cancelCaptureMode: cancelCaptureMode,
    toggleCaptureMode: toggleCaptureMode,
    isCaptureMode: function () { return !!captureMode; },
    isCapturePopoverOpen: function () { return !!(activePopover === 'capture' && capturePopEl && !capturePopEl.hidden); },
    triggerK7AskAi: function () {
      if (activePopover === 'capture' && capturePopEl && !capturePopEl.hidden && typeof activeCaptureK7Handler === 'function') {
        return !!activeCaptureK7Handler();
      }
      return false;
    },
    undoCaptureInk: function () {
      if (activePopover === 'capture' && capturePopEl && !capturePopEl.hidden && typeof activeCaptureUndoHandler === 'function') {
        return !!activeCaptureUndoHandler();
      }
      return false;
    },
    isActive: isActive,
    isLightboxOpen: isLightboxOpen,
    openForSelection: openForSelection,
    openDetailPopover: openDetailPopover,
    openImageLightbox: openImageLightbox,
    closeImageLightbox: closeImageLightbox,
    closePopovers: closePopovers,
    renderPins: renderPins,
    scheduleRenderPins: scheduleRenderPins,
    highlightDoubt: highlightDoubt,
    isPinsVisible: function () { return !!pinsVisible; },
    togglePinsVisible: togglePinsVisible,
    syncEntryButtons: syncEntryButtons,
    buildGeminiMarkdown: buildGeminiMarkdown,
    deleteCapturePng: deleteCapturePng,
    beforeRender: beforeRender,
    onPageRendered: onPageRendered,
    _extractRegionInfoForTest: extractRegionInfo
  };
})(typeof window !== 'undefined' ? window : this);
