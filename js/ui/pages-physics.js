(function (global) {
  'use strict';
  var h = UI.h, Pages = global.Pages, U = LearningUI, btn = U.btn, p = U.p, detail = U.detail;
  var activeOutlineCleanup = null;
  var activeOutlineSync = null;
  var activeFocusKeyCleanup = null;
  var ZOOM_STEPS = [1, 1.3, 1.6, 2];
  var lbState = {
    el: null,
    card: null,
    titleEl: null,
    stageEl: null,
    imgEl: null,
    capEl: null,
    zoomOutBtn: null,
    zoomResetBtn: null,
    zoomInBtn: null,
    toneBtn: null,
    closeBtn: null,
    zoomIdx: 0,
    baseW: 0,
    baseH: 0,
    isSvg: false,
    rawColor: false,
    triggerEl: null,
    prevFocus: null,
    drag: null,
    delegated: false
  };
  function stripFigureStars(text) {
    return String(text == null ? '' : text).replace(/\*{1,2}([^*\n]+?)\*{1,2}/g, '$1');
  }
  function isSvgAssetSrc(src) {
    return /\.svg(?:$|[?#])/i.test(String(src || ''));
  }
  function buildFigureMedia(creator, src, alt, figTitle, figCap) {
    var isSvg = isSvgAssetSrc(src);
    var labelBase = stripFigureStars(figTitle || alt || '配图');
    var img = creator('img' + (isSvg ? '.is-svg' : ''), {
      src: src,
      alt: alt || '配图',
      loading: 'eager',
      tabindex: '0',
      role: 'button',
      'aria-label': '放大查看配图：' + labelBase,
      'data-fig-zoomable': '1',
      'data-fig-title': figTitle ? String(figTitle) : '',
      'data-fig-caption': figCap ? String(figCap) : ''
    });
    var hint = creator('span.lesson-figure-zoom-hint', {
      'aria-hidden': 'true',
      text: '点击放大'
    });
    return creator('div.lesson-figure-media' + (isSvg ? '.is-svg' : ''), [img, hint]);
  }
  function hasClass(el, cls) {
    if (!el || el.nodeType !== 1) return false;
    if (el.classList && typeof el.classList.contains === 'function') {
      return el.classList.contains(cls);
    }
    var cn = ' ' + String(el.className || '') + ' ';
    return cn.indexOf(' ' + cls + ' ') >= 0;
  }
  function closestByClass(el, cls) {
    var cur = el;
    while (cur && cur.nodeType === 1) {
      if (hasClass(cur, cls)) return cur;
      cur = cur.parentNode;
    }
    return null;
  }
  function isZoomableFigureImg(el) {
    if (!el || el.nodeType !== 1 || String(el.tagName || '').toUpperCase() !== 'IMG') return false;
    var src = el.getAttribute ? (el.getAttribute('src') || el.src || '') : (el.src || '');
    if (!src) return false;
    if (closestByClass(el, 'unified-interactive-figure')) return false;
    if (closestByClass(el, 'question-figure')) return true;
    var fig = closestByClass(el, 'lesson-figure');
    return !!(fig && closestByClass(fig, 'unified-lesson-player'));
  }
  function setHiddenFlag(el, hidden) {
    if (!el) return;
    el.hidden = !!hidden;
    if (hidden) {
      if (el.setAttribute) el.setAttribute('hidden', '');
    } else {
      if (el.removeAttribute) el.removeAttribute('hidden');
    }
  }
  function isLightboxOpen() {
    return !!(lbState.el && !lbState.el.hidden);
  }
  function computeLightboxBaseSize() {
    var img = lbState.imgEl;
    if (!img) return;
    var nw = Number(img.naturalWidth) || 0;
    var nh = Number(img.naturalHeight) || 0;
    if (nw <= 0 || nh <= 0) {
      lbState.baseW = 0;
      lbState.baseH = 0;
      return;
    }
    var vw = Math.max(320, Number(global.innerWidth) || 1280);
    var vh = Math.max(320, Number(global.innerHeight) || 800);
    var availW = Math.max(240, Math.min(1120, Math.round(vw * 0.88) - 40));
    var availH = Math.max(220, Math.min(800, Math.round(vh * 0.74)));
    var targetW = Math.min(availW, nw);
    if (lbState.isSvg) {
      targetW = availW;
    } else if (nw < 480 && nh < 480) {
      targetW = Math.min(availW, Math.max(nw, Math.round(nw * 1.8)));
    }
    var fitScale = Math.min(targetW / nw, availH / nh);
    lbState.baseW = Math.max(1, Math.round(nw * fitScale));
    lbState.baseH = Math.max(1, Math.round(nh * fitScale));
  }
  function applyLightboxZoom() {
    if (!lbState.el || !lbState.imgEl) return;
    var scale = ZOOM_STEPS[lbState.zoomIdx] || 1;
    var isZoomed = scale > 1;
    var pct = Math.round(scale * 100) + '%';
    if (lbState.zoomResetBtn) {
      lbState.zoomResetBtn.textContent = pct;
      if (lbState.zoomResetBtn.setAttribute) {
        lbState.zoomResetBtn.setAttribute('aria-label', '当前缩放 ' + pct + '，点击还原 100%');
      }
    }
    if (lbState.zoomOutBtn) lbState.zoomOutBtn.disabled = lbState.zoomIdx <= 0;
    if (lbState.zoomInBtn) lbState.zoomInBtn.disabled = lbState.zoomIdx >= ZOOM_STEPS.length - 1;
    if (lbState.stageEl && lbState.stageEl.classList) {
      if (isZoomed) lbState.stageEl.classList.add('is-zoomed');
      else lbState.stageEl.classList.remove('is-zoomed', 'is-dragging');
    }
    if (lbState.imgEl.classList) {
      if (isZoomed) lbState.imgEl.classList.add('is-zoomed');
      else lbState.imgEl.classList.remove('is-zoomed');
    }
    if (lbState.baseW > 0 && lbState.baseH > 0) {
      lbState.imgEl.style.width = Math.round(lbState.baseW * scale) + 'px';
      lbState.imgEl.style.height = Math.round(lbState.baseH * scale) + 'px';
      lbState.imgEl.style.maxWidth = isZoomed ? 'none' : '100%';
      lbState.imgEl.style.maxHeight = isZoomed ? 'none' : '74vh';
    } else {
      lbState.imgEl.style.width = isZoomed ? pct : '';
      lbState.imgEl.style.height = '';
      lbState.imgEl.style.maxWidth = isZoomed ? 'none' : '';
      lbState.imgEl.style.maxHeight = isZoomed ? 'none' : '';
    }
  }
  function stepLightboxZoom(delta) {
    if (!isLightboxOpen()) return;
    var next = Math.max(0, Math.min(ZOOM_STEPS.length - 1, lbState.zoomIdx + delta));
    if (next === lbState.zoomIdx) return;
    lbState.zoomIdx = next;
    applyLightboxZoom();
  }
  function resetLightboxZoom() {
    if (!isLightboxOpen()) return;
    lbState.zoomIdx = 0;
    applyLightboxZoom();
    if (lbState.stageEl) {
      lbState.stageEl.scrollLeft = 0;
      lbState.stageEl.scrollTop = 0;
    }
  }
  function syncLightboxTone() {
    var raw = !!lbState.rawColor;
    if (lbState.el && lbState.el.classList) {
      if (raw) lbState.el.classList.add('is-raw-color');
      else lbState.el.classList.remove('is-raw-color');
    }
    if (lbState.toneBtn) {
      lbState.toneBtn.textContent = raw ? '护眼模式' : '原色查看';
      if (lbState.toneBtn.setAttribute) {
        lbState.toneBtn.setAttribute('aria-pressed', raw ? 'true' : 'false');
        lbState.toneBtn.setAttribute('title', raw ? '切回暗夜护眼配色' : '以图片原始色彩查看');
      }
      if (lbState.toneBtn.classList) {
        if (raw) lbState.toneBtn.classList.add('is-raw');
        else lbState.toneBtn.classList.remove('is-raw');
      }
    }
  }
  function closeLightbox() {
    if (!isLightboxOpen()) return false;
    setHiddenFlag(lbState.el, true);
    lbState.drag = null;
    if (lbState.stageEl && lbState.stageEl.classList) {
      lbState.stageEl.classList.remove('is-dragging');
    }
    if (typeof document !== 'undefined' && document.body && document.body.classList) {
      document.body.classList.remove('lesson-lightbox-open');
    }
    if (global.InkSession && typeof InkSession.popModal === 'function') {
      try { InkSession.popModal('physics-lightbox'); } catch (e0) {}
    }
    var target = (lbState.triggerEl && lbState.triggerEl.isConnected !== false) ? lbState.triggerEl : lbState.prevFocus;
    lbState.triggerEl = null;
    lbState.prevFocus = null;
    if (target && target.isConnected !== false && typeof target.focus === 'function') {
      try { target.focus(); } catch (e) {}
    }
    return true;
  }
  function ensureLightbox() {
    if (typeof document === 'undefined' || !document.body) return null;
    if (lbState.el) return lbState.el;
    var existing = document.getElementById && document.getElementById('lessonFigureLightbox');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    var titleEl = h('h3#lessonFigLbTitle.lesson-fig-lb-title', { text: '配图放大查看' });
    var zoomOutBtn = h('button.lesson-fig-lb-btn', {
      type: 'button',
      text: '−',
      'aria-label': '缩小',
      title: '缩小 (−)',
      onclick: function () { stepLightboxZoom(-1); }
    });
    var zoomResetBtn = h('button.lesson-fig-lb-zoom-pct', {
      type: 'button',
      text: '100%',
      'aria-label': '还原 100%',
      title: '还原为 100% (0)',
      onclick: function () { resetLightboxZoom(); }
    });
    var zoomInBtn = h('button.lesson-fig-lb-btn', {
      type: 'button',
      text: '+',
      'aria-label': '放大',
      title: '放大 (+)',
      onclick: function () { stepLightboxZoom(1); }
    });
    var toneBtn = h('button.lesson-fig-lb-tone-btn', {
      type: 'button',
      text: '原色查看',
      'aria-pressed': 'false',
      title: '以图片原始色彩查看',
      onclick: function () {
        lbState.rawColor = !lbState.rawColor;
        syncLightboxTone();
      }
    });
    var closeBtn = h('button.lesson-fig-lb-close', {
      type: 'button',
      text: '关闭',
      'aria-label': '关闭大图查看 (Esc)',
      title: '关闭 (Esc)',
      onclick: function () { closeLightbox(); }
    });
    var imgEl = h('img.lesson-fig-lb-img', { alt: '', draggable: 'false' });
    var stageEl = h('div.lesson-fig-lb-stage', [imgEl]);
    var capEl = h('div.lesson-fig-lb-caption');
    setHiddenFlag(capEl, true);
    var card = h('div.lesson-fig-lb-card', [
      h('div.lesson-fig-lb-bar', [
        titleEl,
        h('div.lesson-fig-lb-tools', [
          toneBtn,
          h('div.lesson-fig-lb-zoom-group', { role: 'group', 'aria-label': '图片缩放控制' }, [zoomOutBtn, zoomResetBtn, zoomInBtn]),
          closeBtn
        ])
      ]),
      stageEl,
      capEl
    ]);
    var overlay = h('div#lessonFigureLightbox.lesson-fig-lightbox.ink-z-lightbox', {
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'lessonFigLbTitle'
    }, [card]);
    if (overlay && overlay.style) overlay.style.zIndex = 'var(--z-ink-lightbox, 230)';
    setHiddenFlag(overlay, true);
    overlay.addEventListener('click', function (e) {
      if (e && e.target === overlay) closeLightbox();
    });
    imgEl.addEventListener('load', function () {
      if (!isLightboxOpen()) return;
      computeLightboxBaseSize();
      applyLightboxZoom();
    });
    stageEl.addEventListener('mousedown', function (e) {
      if (!e || e.button !== 0) return;
      if ((ZOOM_STEPS[lbState.zoomIdx] || 1) <= 1) return;
      if (e.preventDefault) e.preventDefault();
      lbState.drag = {
        x: e.clientX || 0,
        y: e.clientY || 0,
        left: stageEl.scrollLeft || 0,
        top: stageEl.scrollTop || 0
      };
      if (stageEl.classList) stageEl.classList.add('is-dragging');
    });
    document.addEventListener('mousemove', function (e) {
      if (!lbState.drag || !isLightboxOpen()) return;
      var dx = (e.clientX || 0) - lbState.drag.x;
      var dy = (e.clientY || 0) - lbState.drag.y;
      stageEl.scrollLeft = lbState.drag.left - dx;
      stageEl.scrollTop = lbState.drag.top - dy;
    });
    document.addEventListener('mouseup', function () {
      if (!lbState.drag) return;
      lbState.drag = null;
      if (stageEl.classList) stageEl.classList.remove('is-dragging');
    });
    document.body.appendChild(overlay);
    lbState.el = overlay;
    lbState.card = card;
    lbState.titleEl = titleEl;
    lbState.stageEl = stageEl;
    lbState.imgEl = imgEl;
    lbState.capEl = capEl;
    lbState.zoomOutBtn = zoomOutBtn;
    lbState.zoomResetBtn = zoomResetBtn;
    lbState.zoomInBtn = zoomInBtn;
    lbState.toneBtn = toneBtn;
    lbState.closeBtn = closeBtn;
    syncLightboxTone();
    return overlay;
  }
  function openLightbox(imgEl) {
    if (!imgEl) return false;
    var src = imgEl.getAttribute ? (imgEl.getAttribute('src') || imgEl.src || '') : (imgEl.src || '');
    if (!src) return false;
    var overlay = ensureLightbox();
    if (!overlay) return false;
    var figTitle = imgEl.getAttribute ? (imgEl.getAttribute('data-fig-title') || '') : '';
    var figCap = imgEl.getAttribute ? (imgEl.getAttribute('data-fig-caption') || '') : '';
    var altText = imgEl.getAttribute ? (imgEl.getAttribute('alt') || '') : (imgEl.alt || '');
    var cleanTitle = stripFigureStars(figTitle || altText || '配图放大查看');
    lbState.titleEl.textContent = cleanTitle;
    if (U && typeof U.math === 'function' && cleanTitle.indexOf('$') >= 0) {
      try { U.math(lbState.titleEl); } catch (e) {}
    }
    UI.clear(lbState.capEl);
    var figEl = closestByClass(imgEl, 'lesson-figure');
    var domCap = figEl && figEl.querySelector ? figEl.querySelector('figcaption') : null;
    if (figTitle || figCap) {
      if (figTitle) lbState.capEl.appendChild(h('strong', { text: stripFigureStars(figTitle) }));
      if (figTitle && figCap) lbState.capEl.appendChild(document.createTextNode('：'));
      if (figCap) lbState.capEl.appendChild(h('span', { text: stripFigureStars(figCap) }));
      setHiddenFlag(lbState.capEl, false);
      if (U && typeof U.math === 'function') {
        try { U.math(lbState.capEl); } catch (e) {}
      }
    } else if (domCap && domCap.childNodes && domCap.childNodes.length) {
      for (var i = 0; i < domCap.childNodes.length; i++) {
        if (typeof domCap.childNodes[i].cloneNode === 'function') {
          lbState.capEl.appendChild(domCap.childNodes[i].cloneNode(true));
        }
      }
      setHiddenFlag(lbState.capEl, false);
    } else {
      setHiddenFlag(lbState.capEl, true);
    }
    lbState.isSvg = isSvgAssetSrc(src) || hasClass(imgEl, 'is-svg');
    lbState.rawColor = false;
    lbState.zoomIdx = 0;
    lbState.baseW = 0;
    lbState.baseH = 0;
    lbState.drag = null;
    lbState.triggerEl = imgEl;
    lbState.prevFocus = (document.activeElement && typeof document.activeElement.focus === 'function')
      ? document.activeElement
      : imgEl;
    lbState.imgEl.src = src;
    lbState.imgEl.alt = altText || cleanTitle;
    if (lbState.imgEl.classList) {
      if (lbState.isSvg) lbState.imgEl.classList.add('is-svg');
      else lbState.imgEl.classList.remove('is-svg');
    }
    syncLightboxTone();
    if (lbState.imgEl.complete && Number(lbState.imgEl.naturalWidth) > 0) {
      computeLightboxBaseSize();
    }
    applyLightboxZoom();
    setHiddenFlag(overlay, false);
    if (document.body && document.body.classList) {
      document.body.classList.add('lesson-lightbox-open');
    }
    if (global.InkSession && typeof InkSession.pushModal === 'function') {
      try { InkSession.pushModal('physics-lightbox', { suspendNav: true }); } catch (e0) {}
    }
    lbState.stageEl.scrollLeft = 0;
    lbState.stageEl.scrollTop = 0;
    if (lbState.closeBtn && typeof lbState.closeBtn.focus === 'function') {
      try { lbState.closeBtn.focus(); } catch (e) {}
    }
    return true;
  }
  function installLightboxDelegation() {
    if (lbState.delegated || typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    lbState.delegated = true;
    if (global.InkSession) {
      if (typeof InkSession.registerOverlay === 'function') {
        InkSession.registerOverlay('physics-lightbox', 95, function () { return isLightboxOpen(); });
      }
      if (typeof InkSession.registerEsc === 'function') {
        InkSession.registerEsc('physics-lightbox', 95, function () {
          if (!isLightboxOpen()) return false;
          closeLightbox();
          return true;
        });
      }
    }
    document.addEventListener('click', function (e) {
      if (!e || !e.target) return;
      if (isZoomableFigureImg(e.target)) {
        if (e.preventDefault) e.preventDefault();
        openLightbox(e.target);
      }
    });
    document.addEventListener('keydown', function (e) {
      if (!e || e.defaultPrevented) return;
      var ae = document.activeElement;
      var inEd = !!(ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT' || ae.isContentEditable));
      if (inEd && (e.isComposing || e.keyCode === 229)) return;
      var isEsc = (e.key === 'Escape' || e.keyCode === 27);
      if (isLightboxOpen()) {
        if (isEsc) {
          if (e.preventDefault) e.preventDefault();
          if (e.stopPropagation) e.stopPropagation();
          if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
          closeLightbox();
          return;
        }
        if (e.key === '+' || e.key === '=') {
          if (e.preventDefault) e.preventDefault();
          stepLightboxZoom(1);
          return;
        }
        if (e.key === '-' || e.key === '_') {
          if (e.preventDefault) e.preventDefault();
          stepLightboxZoom(-1);
          return;
        }
        if (e.key === '0') {
          if (e.preventDefault) e.preventDefault();
          resetLightboxZoom();
          return;
        }
        return;
      }
      var isActivate = (e.key === 'Enter' || e.key === ' ' || e.keyCode === 13 || e.keyCode === 32);
      if (isActivate && e.target && isZoomableFigureImg(e.target)) {
        if (e.preventDefault) e.preventDefault();
        openLightbox(e.target);
      }
    });
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('resize', function () {
        if (!isLightboxOpen()) return;
        computeLightboxBaseSize();
        applyLightboxZoom();
      });
    }
  }
  installLightboxDelegation();
  function cleanupReadingChrome() {
    closeLightbox();
    if (U && typeof U.cleanupQuestionDock === 'function') {
      try { U.cleanupQuestionDock(); } catch (e) {}
    }
    activeOutlineSync = null;
    if (typeof activeOutlineCleanup === 'function') {
      var fnO = activeOutlineCleanup;
      activeOutlineCleanup = null;
      try { fnO(); } catch (e) {}
    } else if (typeof document !== 'undefined') {
      var oldBar = document.getElementById && document.getElementById('lessonReadProgressBar');
      if (oldBar && oldBar.parentNode) oldBar.parentNode.removeChild(oldBar);
      var oldNav = document.getElementById && document.getElementById('lessonOutlineNav');
      if (oldNav && oldNav.parentNode) oldNav.parentNode.removeChild(oldNav);
    }
    if (typeof activeFocusKeyCleanup === 'function') {
      var fnK = activeFocusKeyCleanup;
      activeFocusKeyCleanup = null;
      try { fnK(); } catch (e) {}
    }
    if (typeof _activeChineseResizerCleanup === 'function') {
      var fnChi = _activeChineseResizerCleanup;
      _activeChineseResizerCleanup = null;
      try { fnChi(); } catch (e) {}
    }
  }
  function formatStepText(text) {
    if (text == null || text === '') return '';
    return U && typeof U.formatMathText === 'function'
      ? U.formatMathText(text, { unescapeNewlines: true, stripMarkdown: false, breakPoints: true })
      : String(text);
  }
  function formatAnalysisStepText(text) {
    if (text == null || text === '') return '';
    return U && typeof U.formatMathText === 'function'
      ? U.formatMathText(text, { unescapeNewlines: true, stripMarkdown: true, breakPoints: true })
      : String(text);
  }
  function splitAnalysisStep(rawText) {
    var s = formatAnalysisStepText(rawText).replace(/^\s+|\s+$/g, '');
    if (!s) return { title: '', body: '' };
    var m1 = /^(?:第\s*[一二三四五六七八九十\d]+\s*步|步骤\s*[一二三四五六七八九十\d]+)\s*[（(]([^）)\n]{2,44})[）)]\s*[：:]\s*([\s\S]+)$/.exec(s);
    if (m1) return { title: m1[1].trim(), body: m1[2].replace(/^\n+/, '') };
    var m2 = /^(?:第\s*[一二三四五六七八九十\d]+\s*步|步骤\s*[一二三四五六七八九十\d]+)\s*[：:]\s*([^\n]{2,44})\n([\s\S]+)$/.exec(s);
    if (m2 && m2[1].indexOf('$$') < 0 && m2[1].indexOf('。') < 0) {
      return { title: m2[1].replace(/[：:]\s*$/, '').trim(), body: m2[2].replace(/^\n+/, '') };
    }
    var m3 = /^(?:第\s*[一二三四五六七八九十\d]+\s*步|步骤\s*[一二三四五六七八九十\d]+)\s*[：:]\s*([\s\S]+)$/.exec(s);
    if (m3) return { title: '', body: m3[1].replace(/^\n+/, '') };
    var nl = s.indexOf('\n');
    if (nl > 0) {
      var head = s.slice(0, nl).trim();
      var rest = s.slice(nl + 1).replace(/^\n+/, '');
      var isOptionLine = /^(?:选项\s*[A-H]|[A-H]\s*(?:项|选项|[\.：:])|[①②③④⑤⑥⑦⑧]|[-*]\s)/.test(head);
      var hasColonTitle = /[：:]$/.test(head) && head.length >= 3 && head.length <= 36;
      var isShortHeading = !/[，。；！？]$/.test(head) && head.length >= 3 && head.length <= 28;
      if (rest && !isOptionLine && head.indexOf('$$') < 0 && head.indexOf('。') < 0 && (hasColonTitle || isShortHeading)) {
        return { title: head.replace(/[：:]\s*$/, '').trim(), body: rest };
      }
    }
    return { title: '', body: s };
  }
  function buildAnalysisStepItem(elFn, rawText, bodyFn) {
    var parsed = splitAnalysisStep(rawText);
    var kids = [];
    if (parsed.title) kids.push(elFn('strong.step-title', { text: parsed.title }));
    if (parsed.body) kids.push(bodyFn(parsed.body, 'step-body'));
    return elFn('li.worked-step-item', kids);
  }
  function goalList(items) { return h('ul.learning-goals', items.map(function (text) { return h('li', { text: text }); })); }
  function summary(sid) {
    var Physics = SubjectLearning.get(sid || 'physics');
    var contexts = Object.keys(Physics.state().contexts).filter(function (id) { return !!Physics.lesson(id); }).map(function (id) { return Physics.context(id); });
    return { done: contexts.filter(function (c) { return Physics.completed(c.id); }).length, due: Physics.due().length };
  }
  function physicsToday() {
    var sid = Subjects.active(), Physics = SubjectLearning.get(sid), name = Subjects.registry[sid].name;
    var next = Physics.next(), st = summary(sid), due = Physics.due();
    var current = (due.length ? Physics.lesson(due[0].id) : null) || next;
    return h('div.learning-home.subject-home', [
      h('section.today-focus', [p(name + ' · 今天的学习', 'catalog-eyebrow'), h('h2', { text: current ? current.title : '本轮课程学习已完成' }),
        p(current ? '目标：' + current.objectives[0] : '接下来按到期复习巩固，也可以用专题试卷检查薄弱点。'),
        current ? p('建议 ' + current.minutes + ' 分钟 · 概念与条件 → 完整示范 → 自愿练习', 'hint') : null,
        current ? btn((Physics.state().contexts[current.id] || {}).completedAt ? '回看到期课程' : Physics.state().contexts[current.id] ? '继续' + name + '学习' : '开始' + name + '学习', function () { U.openCourse(sid, current.id); }, true) : btn('打开试卷库', function () { App.go('papers'); }, true)
      ]),
      h('div.today-metrics', [UI.kpi('已学过', st.done + ' / ' + Physics.data.lessons.length, '依据概念或原题自评记录'), UI.kpi('到期复习', st.due + ' 课', '依据实际学习日期安排'), UI.kpi('当前学科', name, '从概念到应用，按前置关系推进')]),
      detail('今天怎么学', [p('先过概念与条件，再读完整示范。读完可记录理解或疑惑；想练时再进入原题。'), current ? goalList(current.objectives) : null]),
      due.length ? detail('到期复习 · ' + due.length + '课', due.map(function (c) { return h('div.task-outline', [p(Physics.lesson(c.id).title), btn('回看课程', function () { U.openCourse(sid, c.id); })]); })) : null
    ]);
  }
  var englishToday = Pages.today;
  Pages.today = { title: '今天', sub: function () { return Subjects.active() !== 'english' ? Subjects.registry[Subjects.active()].name + ' · 先理解，再应用，最后检查。' : '英语 · 从当前一步开始，答题与进度自动记录。'; }, render: function () { return Subjects.active() !== 'english' ? physicsToday() : englishToday.render(); } };

  function path() {
    var sid = Subjects.active(), Physics = SubjectLearning.get(sid), name = Subjects.registry[sid].name;
    var next = Physics.next(), st = summary(sid);
    return h('div.library-page', [h('section.library-heading', [p(name + ' / 学习路径', 'catalog-eyebrow'), h('h2', { text: '知道先学什么，也知道学到哪里' }), p('先补前置，再学应用；每课有目标、任务与后续联系。可提前查看任何课程。', 'hint')]),
      UI.card('下一步', null, [p(next ? next.title : '本轮学习输出已全部完成'), next ? p(next.objectives[0]) : null, next ? btn('进入推荐课程', function () { U.openCourse(sid, next.id); }, true) : null, p('已完成 ' + st.done + ' / ' + Physics.data.lessons.length + ' 课；完成记录不等于正式掌握评价。', 'hint')]),
      h('div.path-flow', [p((Physics.data.path || ['基础建模 → 运动与受力 → 能量与动量 → 电磁学'])[0], 'path-main'), p((Physics.data.path || ['', '热学 · 振动与波 · 光学 · 近代物理；实验与综合贯穿各模块'])[1], 'hint')]),
      h('section', U.connections(sid)),
      Physics.data.modules.map(function (m, i) {
        var ids = Physics.data.order.filter(function (id) { return Physics.lesson(id).module === m.id; }), done = ids.filter(Physics.completed).length;
        return detail(String(i + 1).padStart(2, '0') + ' · ' + m.name + '　' + done + ' / ' + ids.length + '课', [p(m.goal), h('ol.path-lessons', ids.map(function (id) {
          var l = Physics.lesson(id), missing = Physics.prerequisites(id), c = Physics.state().contexts[id];
          return h('li', [h('div', [h('strong', { text: l.title }), p(l.topic + ' · ' + l.minutes + '分钟 · ' + (c && c.completedAt ? '已完成学习' : missing.length ? '建议先学：' + missing.map(function (k) { return Physics.lesson(k).title; }).join('、') : '前置已具备，可开始'), 'hint')]), btn(c && c.completedAt ? '回看' : '学习', function () { U.openCourse(sid, id); })]);
        }))]);
      })
    ]);
  }
  var englishPath = Pages.masterplan;
  Pages.masterplan = { title: '学习路径', sub: function () { return Subjects.registry[Subjects.active()].name + ' · 目标、顺序与进度'; }, render: function () { return Subjects.active() !== 'english' ? path() : englishPath.render(); } };
  function reference(api, id, round, qids, source, title, body, current, recorder, automatic) {
    var signature = JSON.stringify(qids.map(function (qid) { return api.referenceQuestion(id, qid); }));
    var lazy = typeof body === 'function', container = lazy ? h('div') : null;
    function valid() { return current() && api.context(id).round === round && signature === JSON.stringify(qids.map(function (qid) { return api.referenceQuestion(id, qid); })); }
    var panel = CourseUI.bindMaterialPanel(detail(title, lazy ? container : body), function () {
      if (!valid()) return { ok: false, reason: '课程、题目或学习位置已变化，请重新打开。' };
      return recorder ? recorder() : api.expose(id, qids, source, round);
    }, function () {
      if (!valid()) return false;
      if (lazy) { UI.clear(container); UI.append(container, body()); U.math(container); }
      if (automatic) panel.classList.add('course-reference-ready');
      return true;
    });
    if (automatic) { panel.classList.add('course-reference-inline'); panel.open = true; }
    return panel;
  }
  function answerContent(q, response, guide) {
    var revision = q.answer_revision;
    return [q.plain_explanation ? p(q.plain_explanation) : null, p(q.answer), q.rubric ? goalList(q.rubric) : null,
      revision ? h('div.science-revision', [h('h4', { text: '参考解析修订说明' }), p(revision.reason || '参考解析已更新；原作答与自评保持原样。'),
        revision.previous_answer ? detail('修订前的解析（仅供核对历史）', p(revision.previous_answer)) : null]) : null,
      response && response.snapshot && response.snapshot.answer && response.snapshot.answer !== q.answer ? detail('提交时保存的参考版本', [p(response.snapshot.answer), p('保留当时版本用于回看，不改写旧作答与判定。', 'hint')]) : null,
      // v3.1：解析面板展开（或已提交作答）时一并展示分步解析与易错提醒。
      guide ? practiceGuide(guide) : null];
  }
  function crossReferenceNotes(c) {
    return (c.referenceViews || []).filter(function (v) { return v.sourceLesson; }).map(function (v) {
      return p('跨课来源 ' + v.sourceLesson + ' · ' + v.questionIds.join('、') + ' · ' + (v.scope === 'partial-answer' ? '部分答案接触' : '核心答案依据接触') + '；不表示本课已学完、答对或掌握。', 'hint');
    });
  }
  function referenceLabel(c, qid) {
    var rounds = [c].concat(c.history || []), views = [];
    rounds.forEach(function (r) { views = views.concat((r.referenceViews || []).filter(function (v) { return (v.questionIds || []).indexOf(qid) >= 0; })); });
    var same = [].concat.apply([], views.map(function (v) { return (Array.isArray(v.sameQuestionExposures) ? Array.from(v.sameQuestionExposures) : []).filter(function (r) { return r && r.question_id === qid; }); }));
    if (same.some(function (r) { return r.scope === 'core-answer'; })) return '已接触过本题核心答案依据';
    if (same.some(function (r) { return r.scope === 'partial-answer'; }) && views.some(function (v) { return v.sourceLesson && v.scope === 'core-answer'; })) return '跨课接触过核心答案依据';
    if (same.some(function (r) { return r.scope === 'partial-answer'; }) && !views.some(function (v) { return !v.sourceLesson && !(Array.isArray(v.sameQuestionExposures) && v.sameQuestionExposures.length); })) return '已接触过本题部分答案依据';
    if (views.some(function (v) { return !v.sourceLesson; })) return '已看过参考，可再巩固';
    if (views.some(function (v) { return v.sourceLesson && v.scope === 'core-answer'; })) return '跨课接触过核心答案依据';
    if (views.some(function (v) { return v.sourceLesson && v.scope === 'partial-answer'; })) return '跨课接触过部分答案依据';
    return (c.exposures || {})[qid] ? '已看过参考，可再巩固' : '原课程练习';
  }
  // v3.1 随堂练习分步解析：只做展示，不改变判分/自评/Store 写入口径。
  // 同一题目在「提交作答」或「查看答案与讲解」之后一并展示 steps 与 mistake。
  function practiceGuide(guide) {
    if (!guide || typeof guide !== 'object') return null;
    var rows = Array.isArray(guide.steps) ? guide.steps.filter(Boolean) : [];
    return h('div.lesson-practice-guide', [
      h('h4', { text: '分步解析' }),
      rows.length ? h('ol.worked-steps', rows.map(function (step) {
        return h('li.worked-step-item', [step.title ? h('strong.step-title', { text: step.title }) : null, p(formatStepText(step.body || ''), 'step-body')]);
      })) : null,
      guide.mistake ? h('div.teaching-callout.caution', [h('span.keypoint-label', { text: '易错提醒' }), p(guide.mistake)]) : null
    ]);
  }
  // 复习与随堂题低调来源微章（不打扰审题，只帮助学习者感知「换新题」与真题来源）
  function questionOriginBadge(q) {
    if (!q || typeof q !== 'object') return null;
    if (q.reviewExposure === 'seen') return h('span.question-origin-pill.is-retest', { text: '熟题保持' });
    if (q.reviewExposure === 'unknown') return h('span.question-origin-pill.is-retest', { text: '是否做过待核' });
    if (q.reviewSource === 'retest') {
      return h('span.question-origin-pill.is-retest', { text: q.reviewExposure === 'unseen' ? '未见复测题' : '复测题' });
    }
    if (q.reviewSource === 'routed-synthesis') {
      return h('span.question-origin-pill.is-qbank', { text: q.source ? ('跨点综合解锁 · ' + q.source) : '跨点综合解锁' });
    }
    if (q.reviewSource === 'qbank5') {
      return h('span.question-origin-pill.is-qbank', { text: q.source ? ('题库练习 · ' + q.source) : '题库练习' });
    }
    if (q.reviewSource === 'physics-check') {
      return h('span.question-origin-pill.is-retest', { text: '独立检测题' });
    }
    if (q.reviewSource === 'wrong-retry') {
      return h('span.question-origin-pill.is-wrong-retry', { text: '上轮错题重做' });
    }
    if (q.reviewSource === 'lesson-rotate') {
      return h('span.question-origin-pill.is-retest', { text: '轮换重测题' });
    }
    if (q.origin === 'sourced' && q.source) {
      return h('span.question-origin-pill.is-sourced', { text: q.source });
    }
    return null;
  }
  function questionFiguresNode(q) {
    if (!q || !Array.isArray(q.figures) || !q.figures.length) return null;
    var nodes = q.figures.map(function (fig) {
      if (!fig) return null;
      if (typeof fig === 'string') {
        return h('figure.lesson-figure.question-figure', [buildFigureMedia(h, fig, '题目配图', '', '')]);
      }
      var src = fig.asset || fig.src || fig.url || '';
      var cap = fig.caption || fig.description || fig.alt || '';
      var media = null;
      if (fig.svg) {
        var cleanSvg = (global.ChatMarkdown && typeof ChatMarkdown.svg === 'function')
          ? ChatMarkdown.svg(fig.svg)
          : null;
        if (cleanSvg) {
          media = h('div.lesson-svg-inline');
          media.appendChild(cleanSvg);
        }
      } else if (src) {
        media = buildFigureMedia(h, src, fig.alt || fig.title || cap || '题目配图', fig.title || '', cap);
      }
      if (!media && !cap && !fig.title) return null;
      return h('figure.lesson-figure.question-figure', [
        media,
        (fig.title || cap) ? h('figcaption', [
          fig.title ? h('strong', { text: String(fig.title) }) : null,
          fig.title && cap ? document.createTextNode('：') : null,
          cap ? h('span', { text: String(cap) }) : null
        ]) : null
      ]);
    }).filter(Boolean);
    return nodes.length ? h('div.lesson-figures.question-figures', nodes) : null;
  }
  function practiceProgressBar(doneCount, totalCount, isReview) {
    if (!totalCount) return null;
    var pct = Math.min(100, Math.max(0, Math.round(doneCount / totalCount * 100)));
    var allDone = doneCount >= totalCount;
    var text = allDone
      ? (isReview ? '✓ 本轮换题检验已全部完成，点击下方即可收尾' : '✓ 本课随堂练习已全部完成，点击下方即可结课')
      : (isReview
        ? ('换题实测进度：已完成 ' + doneCount + ' / ' + totalCount + ' 题（还剩 ' + (totalCount - doneCount) + ' 题）')
        : ('随堂练习进度：已完成 ' + doneCount + ' / ' + totalCount + ' 题（还剩 ' + (totalCount - doneCount) + ' 题）'));
    return h('div.lesson-practice-progress' + (allDone ? '.is-complete' : ''), [
      h('div.lesson-practice-progress-head', [
        h('span.lesson-practice-progress-text', { text: text }),
        h('span.lesson-practice-progress-pct', { text: pct + '%' })
      ]),
      h('div.lesson-practice-progress-track', [
        h('i.lesson-practice-progress-fill', { style: { width: pct + '%' } })
      ])
    ]);
  }
  function question(api, id, q, index, act, current, guide, isMandatory, setBusy, qOpts) {
    var c = api.context(id), round = c.round, r = c.responses[q.id];
    var point = (guide && (guide.focus || guide.title)) || q.focus || q.title || '';
    var scoreBadge = q.type === 'open' && q.max_score ? ('（满分 ' + q.max_score + ' 分）') : '';
    var titleText = '第 ' + index + ' 题' + (point ? ' · ' + point : '') + scoreBadge;
    var originBadge = questionOriginBadge(q);
    var headingNode = h('div.question-head-row', [
      h('h3', { text: titleText }),
      originBadge
    ]);
    var qFigsNode = questionFiguresNode(q);
    var liveQ = (q && q.id && global.Subjects && typeof Subjects.newQuestionById === 'function')
      ? Subjects.newQuestionById(q.id)
      : null;
    var useLiveAnalysis = !!(liveQ && String(liveQ.prompt || liveQ.stem || '') === String(q.prompt || q.stem || '') && Array.isArray(liveQ.analysis) && liveQ.analysis.length);
    var displayAnalysis = useLiveAnalysis ? liveQ.analysis : q.analysis;
    var displayExplain = useLiveAnalysis ? (liveQ.explain || q.explain) : q.explain;
    var analysisNodes = Array.isArray(displayAnalysis) && displayAnalysis.length
      ? h('ol.worked-steps', displayAnalysis.map(function (step) { return buildAnalysisStepItem(h, step, p); }))
      : (displayExplain ? (U && typeof U.renderExplainParagraphs === 'function' ? U.renderExplainParagraphs(formatStepText(displayExplain)) : p(formatStepText(displayExplain))) : null);
    var lessonObj = api && typeof api.lesson === 'function' ? api.lesson(id) : null;
    var courseTitle = (lessonObj && lessonObj.title) || id;
    var qHints = Array.isArray(q && q.hints)
      ? q.hints.map(function (x) { return typeof x === 'string' ? x.trim() : ''; }).filter(Boolean).slice(0, 2)
      : [];
    var hideHintsBySteady = !!(qOpts && qOpts.hideHints);
    if (!qOpts && round >= 3) {
      var prevSumAuto = (api && typeof api.previousRoundSummary === 'function') ? api.previousRoundSummary(id) : null;
      if (q.reviewSource !== 'wrong-retry' && (!prevSumAuto || !prevSumAuto.wrongCount)) hideHintsBySteady = true;
    }
    var usedHintOnResp = !!(r && (r.hint_used === true || r.usedHint === true || Number(r.help_level) > 0 || Number(r.hint_level) > 0));
    function buildProgressiveHintNode(isSubmittedFlag) {
      if (isSubmittedFlag || !qHints.length || hideHintsBySteady || q.reviewSource === 'wrong-retry') return null;
      var openedLevel = 0;
      try {
        if (api && typeof api.getQuestionHelp === 'function') {
          openedLevel = Number(api.getQuestionHelp(id, q.id)) || 0;
        } else if (global.Subjects && typeof Subjects.getQuestionHelp === 'function') {
          openedLevel = Number(Subjects.getQuestionHelp(api.subject, id, q.id)) || 0;
        }
      } catch (e) { openedLevel = 0; }
      openedLevel = Math.max(0, Math.min(qHints.length, Math.floor(openedLevel)));
      var totalH = qHints.length;
      var panelEl = h('div.q-hint-panel', { 'data-hint-level': String(openedLevel) });
      var triggerBtn = h('button.q-hint-trigger', { type: 'button' });
      var noteEl = h('span.q-hint-note', { text: '查看思路不计首次独立掌握，次轮将安排无提示复检' });
      function syncHintUi() {
        UI.clear(panelEl);
        panelEl.setAttribute('data-hint-level', String(openedLevel));
        if (openedLevel > 0) {
          panelEl.hidden = false;
          if (panelEl.removeAttribute) panelEl.removeAttribute('hidden');
          for (var hi = 0; hi < openedLevel && hi < qHints.length; hi++) {
            panelEl.appendChild(h('div.q-hint-item', [
              h('span.q-hint-label', { text: hi === 0 ? '思路方向' : '关键一步' }),
              p(formatStepText(qHints[hi]), 'q-hint-text')
            ]));
          }
          if (U && typeof U.math === 'function') {
            try { U.math(panelEl); } catch (e) {}
          }
        } else {
          panelEl.hidden = true;
          if (panelEl.setAttribute) panelEl.setAttribute('hidden', 'hidden');
        }
        if (openedLevel >= totalH) {
          triggerBtn.hidden = true;
          if (triggerBtn.setAttribute) triggerBtn.setAttribute('hidden', 'hidden');
        } else {
          triggerBtn.hidden = false;
          if (triggerBtn.removeAttribute) triggerBtn.removeAttribute('hidden');
          triggerBtn.textContent = openedLevel === 0
            ? ('卡住了？看思路（1/' + totalH + '）')
            : ('再看关键一步（' + (openedLevel + 1) + '/' + totalH + '）');
        }
      }
      triggerBtn.onclick = function () {
        if (openedLevel >= totalH) return;
        var nextLvl = Math.min(totalH, openedLevel + 1);
        try {
          if (api && typeof api.recordQuestionHelp === 'function') {
            api.recordQuestionHelp(id, q.id, nextLvl, round);
          } else if (global.Subjects && typeof Subjects.recordQuestionHelp === 'function') {
            Subjects.recordQuestionHelp(api.subject, id, q.id, nextLvl, round);
          }
        } catch (e) {}
        openedLevel = nextLvl;
        syncHintUi();
        notifyUnifiedOverlaySync();
      };
      syncHintUi();
      return h('div.q-hint-wrap', { 'data-question-hints': q.id }, [
        h('div.q-hint-bar', [triggerBtn, noteEl]),
        panelEl
      ]);
    }
    function buildFollowupOpts(studentVal, correctVal, gradingVal) {
      var qForFollowup = useLiveAnalysis
        ? Object.assign({}, q, { analysis: displayAnalysis, explain: displayExplain })
        : q;
      var isDoubtFlag = !!(r && (r.review === 'again' || r.review === 'uncertain' || r.review === 'teacher'));
      return {
        key: 'lesson:' + (api && api.subject ? api.subject : 'science') + ':' + id + ':r' + round + ':' + q.id,
        subject: api && api.subject ? api.subject : '',
        kid: id,
        round: round,
        courseTitle: courseTitle,
        question: qForFollowup,
        guide: guide || null,
        studentAnswer: studentVal,
        correct: correctVal,
        isDoubt: isDoubtFlag,
        markedWrongManually: !!(r && r.markedWrongManually),
        submittedAt: (r && (r.markedWrongAt || r.submittedAt || r.at)) || '',
        grading: gradingVal || null
      };
    }
    function buildFollowupNode(studentVal, correctVal, gradingVal) {
      if (!global.QuestionFollowup || typeof QuestionFollowup.create !== 'function') return null;
      return QuestionFollowup.create(buildFollowupOpts(studentVal, correctVal, gradingVal));
    }
    function buildFollowupParts(studentVal, correctVal, gradingVal) {
      if (!global.QuestionFollowup) return null;
      var fOpts = buildFollowupOpts(studentVal, correctVal, gradingVal);
      if (typeof QuestionFollowup.createParts === 'function') return QuestionFollowup.createParts(fOpts);
      var whole = typeof QuestionFollowup.create === 'function' ? QuestionFollowup.create(fOpts) : null;
      return whole ? { attrNode: null, followupNode: whole, root: whole } : null;
    }

    if (q.type === 'mcq') {
      var picked = (r && r.value) || c.drafts[q.id] || '';
      var optIds = q.option_ids || ['A', 'B', 'C', 'D'];
      var isSubmittedObj = !!(r && (r.submittedAt || r.at));
      var control = h('div.option-list', (q.options || []).map(function (opt, idx) {
        var oid = optIds[idx] || String.fromCharCode(65 + idx);
        var radio = h('input', {
          type: 'radio',
          name: 'sc-q-' + id + '-' + q.id + '-' + round,
          value: oid,
          checked: picked === oid ? 'checked' : null,
          disabled: isSubmittedObj ? 'disabled' : null,
          onchange: function () {
            picked = oid;
            if (current()) U.notify(api.setDraft(id, q.id, oid, round));
          }
        });
        return h('label.answer-option', [radio, h('span', { text: oid + '. ' + opt })]);
      }));
      var submitBtn = btn(isSubmittedObj ? '已提交判分' : '提交判分', function () {
        act(function () { return api.submit(id, q.id, picked, round); });
      }, !isSubmittedObj);
      if (isSubmittedObj) {
        submitBtn.disabled = true;
      } else {
        submitBtn.setAttribute('data-k7-submit', 'mcq');
        submitBtn.setAttribute('title', '提交判分（可按 K7 / Alt+Enter 快速提交）');
      }
      var crossNotice = (global.ReviewPolicy && global.TransitionScenes && typeof TransitionScenes.crossLessonRouteNotice === 'function')
        ? TransitionScenes.crossLessonRouteNotice(ReviewPolicy.buildCrossLessonNoticeInfo(api.subject, id, q, r)) : null;
      var markWrongLink = (isSubmittedObj && r.correct === true && typeof api.markWrong === 'function')
        ? h('button.mcq-mark-wrong-link', { type: 'button', text: '误触？改记错题', title: '如果是误触或蒙对，点此改记为错题', onclick: function () { act(function () { return api.markWrong(id, q.id, round, 'accidental'); }); } })
        : null;
      var resultHeadText = r && r.correct ? '✓ 回答正确' : (r && r.markedWrongManually ? '✗ 已改记为错题（误触/蒙对）' : '✗ 回答有误');
      var mcqFeedbackNode = isSubmittedObj ? U.feedbackFlow({
        correct: r.correct,
        headTitle: resultHeadText,
        hintNote: '',
        headActions: markWrongLink ? [markWrongLink] : [],
        myAnswer: r ? (r.value || '') : '',
        stdAnswer: q.answer || '',
        solutionNodes: [crossNotice, analysisNodes, guide ? practiceGuide(guide) : null],
        followupParts: buildFollowupParts(r.value, r.correct, null)
      }) : null;
      var mcqHintPostNote = (isSubmittedObj && r.correct && usedHintOnResp)
        ? h('p.q-hint-post-note', { text: '提示后答对 · 次日无提示复检' })
        : null;
      return h('section.physics-question' + (isSubmittedObj ? '.is-submitted' : ''), { 'data-question-id': q.id, tabindex: -1 }, [
        headingNode,
        q.context ? p(q.context, 'question-context') : null,
        p(q.prompt || q.stem, 'course-prompt'),
        qFigsNode,
        buildProgressiveHintNode(isSubmittedObj),
        control,
        h('div.btn-row', [submitBtn]),
        mcqHintPostNote,
        mcqFeedbackNode
      ]);
    }

    var gradingObj = r && (r.aiGrading || r.localGrading);
    var isSubmittedAi = !!(r && gradingObj);
    var isSubmittedLegacySelf = !!(r && !gradingObj && (r.submittedAt || r.at));
    if (isSubmittedLegacySelf) {
      var legacyWritten = !!String(r.value || '').trim();
      var legacyControl = h('textarea', { rows: 3, 'aria-label': '第' + index + '题作答记录', disabled: 'disabled' });
      legacyControl.value = r.value || '';
      var legacySubmittedNode = (legacyWritten && U && typeof U.attachSubmittedAnswerView === 'function')
        ? U.attachSubmittedAnswerView(legacyControl, r.value, { subject: api.subject, label: '已提交作答' })
        : null;
      var legacyAnswer = reference(api, id, round, [q.id], 'question:' + q.id, '查看答案与讲解', function () { return answerContent(q, r, guide); }, current);
      var understood = btn('学会了', function () { act(function () { return api.mark(id, q.id, 'understood', round); }); }, r.review === 'understood');
      var doubt = btn('有疑惑', function () { act(function () { return api.mark(id, q.id, 'again', round); }); });
      understood.setAttribute('aria-pressed', String(r.review === 'understood'));
      doubt.setAttribute('aria-pressed', String(['again', 'teacher'].indexOf(r.review) >= 0));
      return h('section.physics-question.is-submitted', { 'data-question-id': q.id, tabindex: -1 }, [
        h('h3', { text: titleText }),
        crossReferenceNotes({referenceViews:(c.referenceViews || []).filter(function (v) { return (v.questionIds || []).indexOf(q.id) >= 0; })}),
        q.context ? p(q.context, 'question-context') : null,
        p(q.prompt || q.stem, 'course-prompt'),
        legacyControl,
        legacySubmittedNode || (legacyWritten ? p('已保存的作答：' + r.value) : null),
        legacyAnswer,
        buildFollowupNode(r.value, r.correct !== undefined ? r.correct : null, null),
        h('div.btn-row.self-report-buttons', [understood, doubt]),
        r.review ? p(r.review === 'understood' ? '✓ 已记录本题自评理解。' : '已保留本题疑惑并加入明日换题重测，可随时回看讲解。', 'hint') : null
      ]);
    }

    var draftVal = (r && r.value) || c.drafts[q.id] || '';
    var isOpenType = q.type === 'open';
    var partialPlan = (!isSubmittedAi && isOpenType && global.Subjects && typeof Subjects.getPartialRetryPlan === 'function')
      ? Subjects.getPartialRetryPlan(api.subject, id, c, q)
      : null;
    var hasPartialRetry = !!(partialPlan && partialPlan.eligible);
    var defaultOpenPlaceholder = '请写出关键公式、推导过程与最终结论';
    var partialOpenPlaceholder = '仅需补答上方未通过的要点（已通过部分免重写）';
    var multiBlanks = !isOpenType
      ? ((global.HandwritingPad && typeof HandwritingPad.parseBlanks === 'function' && HandwritingPad.parseBlanks(q.prompt || q.stem, q.answer, api.subject))
          || (UI && typeof UI.parseMultiBlanks === 'function' ? UI.parseMultiBlanks(q.prompt || q.stem) : null))
      : null;
    var ctrl = isOpenType
      ? (function () {
          var ta = h('textarea', {
            rows: 5,
            'aria-label': '第' + index + '题' + (isMandatory ? '必做作答' : '作答'),
            placeholder: hasPartialRetry ? partialOpenPlaceholder : defaultOpenPlaceholder,
            disabled: isSubmittedAi ? 'disabled' : null
          });
          ta.value = draftVal;
          ta.addEventListener('input', function () {
            draftVal = ta.value;
            if (current()) U.notify(api.setDraft(id, q.id, ta.value, round));
          });
          if (!isSubmittedAi && U && typeof U.bindAutoGrowTextarea === 'function') {
            U.bindAutoGrowTextarea(ta);
          }
          return ta;
        })()
      : multiBlanks
        ? (function () {
            var initParts = [];
            var rawDraft = String(draftVal || '').trim();
            if (rawDraft) {
              if (/[；;]/.test(rawDraft)) initParts = rawDraft.split(/[；;]/);
              else if (/[，,]/.test(rawDraft) && rawDraft.split(/[，,]/).length === multiBlanks.length) initParts = rawDraft.split(/[，,]/);
              else initParts = [rawDraft];
            }
            var inputs = [];
            function calcVisualCh(str) {
              var text = String(str || '');
              var units = 0;
              for (var ci = 0; ci < text.length; ci++) {
                units += text.charCodeAt(ci) > 127 ? 2.05 : 1.1;
              }
              return Math.ceil(units) + 4;
            }
            function readCombined() {
              var vals = inputs.map(function (el) { return String(el.value || '').trim(); });
              var any = vals.some(function (v) { return v.length > 0; });
              return any ? vals.join('；') : '';
            }
            var wrap = h('div.multi-fill-grid', multiBlanks.map(function (blk, bIdx) {
              var sizeCls = blk.size === 'wide' ? '.is-wide' : (blk.size === 'compact' ? '.is-compact' : '.is-medium');
              var initVal = (initParts[bIdx] || '').trim();
              var inp = h('input.multi-fill-input', {
                type: 'text',
                value: initVal,
                'aria-label': '第 ' + index + ' 题第 ' + (bIdx + 1) + ' 空答案',
                placeholder: blk.placeholder || ('第 ' + (bIdx + 1) + ' 空'),
                disabled: isSubmittedAi ? 'disabled' : null
              });
              var slot = h('label.multi-fill-slot' + sizeCls, [
                h('span.multi-fill-idx', { text: '第 ' + (bIdx + 1) + ' 空' }),
                inp,
                blk.unit ? h('span.multi-fill-unit', { text: blk.unit }) : null
              ]);
              var baseCh = blk.size === 'wide' ? 38 : (blk.size === 'compact' ? 14 : 20);
              function syncWidth() {
                if (blk.size === 'wide') {
                  inp.style.width = '100%';
                  return;
                }
                var needed = calcVisualCh(inp.value || '');
                if (needed >= 26) {
                  if (slot.classList) slot.classList.add('is-expanded');
                  inp.style.width = '100%';
                } else {
                  if (slot.classList) slot.classList.remove('is-expanded');
                  inp.style.width = Math.max(baseCh, needed) + 'ch';
                }
              }
              syncWidth();
              inp.addEventListener('input', function () {
                syncWidth();
                draftVal = readCombined();
                if (current()) U.notify(api.setDraft(id, q.id, draftVal, round));
              });
              inputs.push(inp);
              return slot;
            }));
            Object.defineProperty(wrap, 'value', {
              get: function () { return readCombined(); }
            });
            Object.defineProperty(wrap, 'disabled', {
              get: function () { return inputs.every(function (el) { return !!el.disabled; }); },
              set: function (flag) {
                inputs.forEach(function (el) { el.disabled = !!flag; });
              }
            });
            return wrap;
          })()
        : (function () {
            var inp = h('input', {
              type: 'text',
              value: draftVal,
              'aria-label': '第 ' + index + ' 题答案',
              placeholder: '填写答案（数值与单位、表达式等）',
              disabled: isSubmittedAi ? 'disabled' : null
            });
            inp.addEventListener('input', function () {
              draftVal = inp.value;
              if (current()) U.notify(api.setDraft(id, q.id, inp.value, round));
            });
            return inp;
          })();

    var errorBox = h('div.ai-grading-error', { hidden: 'hidden' });
    var gradingBusy = false;
    var busyHeld = false;
    var activeCtrl = null;
    var activeRunId = 0;
    var partialPanel = null;
    var hwPad = null;
    var regradeBtn = null;
    function acquireBusy() {
      if (busyHeld) return;
      busyHeld = true;
      if (setBusy) setBusy(true);
    }
    function releaseBusy() {
      if (!busyHeld) return;
      busyHeld = false;
      if (setBusy) setBusy(false);
    }
    function isPageSaving() {
      return !!(setBusy && typeof setBusy.isSaving === 'function' && setBusy.isSaving());
    }
    function safeRerender() {
      if (setBusy && typeof setBusy.requestRerender === 'function') {
        setBusy.requestRerender();
      } else {
        App.rerender();
      }
    }
    var mathPreviewNode = (!isSubmittedAi && U && typeof U.createMathPreview === 'function')
      ? U.createMathPreview(ctrl, { subject: api.subject })
      : null;
    var submittedAnswerNode = (isSubmittedAi && !(r && r.handwritingId) && U && typeof U.attachSubmittedAnswerView === 'function')
      ? U.attachSubmittedAnswerView(ctrl, r.value, { subject: api.subject, label: isOpenType ? '已提交作答' : '已提交答案' })
      : null;
    function submitLabel() {
      if (isSubmittedAi) return '已提交';
      if (hasPartialRetry && !(partialPanel && partialPanel.isForceFull())) return '提交补答批改';
      return '提交 AI 批改';
    }
    var aiBtn = btn(submitLabel(), null, !isSubmittedAi);
    if (isSubmittedAi) aiBtn.disabled = true;
    var cancelBtn = btn('取消', null, false);
    cancelBtn.hidden = true;
    if (cancelBtn.setAttribute) cancelBtn.setAttribute('hidden', '');

    if (hasPartialRetry && U && typeof U.partialRetryPanel === 'function') {
      partialPanel = U.partialRetryPanel(partialPlan, {
        subject: api.subject,
        onModeChange: function (isFull) {
          if (ctrl && typeof ctrl.placeholder === 'string') {
            ctrl.placeholder = isFull ? defaultOpenPlaceholder : partialOpenPlaceholder;
          }
          if (!gradingBusy && !isSubmittedAi) {
            aiBtn.textContent = submitLabel();
          }
        }
      });
    }

    function restoreGradingUi() {
      gradingBusy = false;
      activeCtrl = null;
      releaseBusy();
      if (partialPanel && partialPanel.setBusy) partialPanel.setBusy(false);
      if (hwPad) hwPad.setDisabled(false);
      if (aiBtn.isConnected !== false) {
        if (!isSubmittedAi) {
          aiBtn.disabled = false;
          if (aiBtn.removeAttribute) aiBtn.removeAttribute('aria-busy');
          aiBtn.textContent = submitLabel();
          ctrl.disabled = false;
        } else {
          aiBtn.disabled = true;
          if (aiBtn.removeAttribute) aiBtn.removeAttribute('aria-busy');
          aiBtn.textContent = '已提交';
          ctrl.disabled = true;
        }
      }
      if (cancelBtn.isConnected !== false) {
        cancelBtn.hidden = true;
        if (cancelBtn.setAttribute) cancelBtn.setAttribute('hidden', '');
        cancelBtn.disabled = false;
      }
    }

    cancelBtn.onclick = function () {
      if (!gradingBusy) return;
      activeRunId++;
      if (activeCtrl) activeCtrl.abort();
      draftVal = String(ctrl.value != null ? ctrl.value : draftVal || '');
      if (current() && draftVal) api.setDraft(id, q.id, draftVal, round);
      restoreGradingUi();
      UI.toast('已取消 AI 批改，作答草稿已保留');
    };

    function runAiGrade() {
      if (gradingBusy || isSubmittedAi || isPageSaving() || !current()) return;
      draftVal = String(ctrl.value != null ? ctrl.value : draftVal || '');
      var val = draftVal.trim();
      if (hwPad && hwPad.finishInput) hwPad.finishInput();
      var useHw = !!(hwPad && hwPad.isHandwritingMode() && hwPad.hasInk());
      if (!useHw && !val && hwPad && hwPad.hasInk()) useHw = true;
      var hwSub = null;
      if (useHw) {
        hwSub = hwPad.exportSubmission();
        if (!hwSub || !hwSub.imageDataUrl) {
          U.aiGradingError(errorBox, { reason: '手写图片导出失败，请重试或切换打字提交。' }, runAiGrade);
          return;
        }
      } else if (!val) {
        U.aiGradingError(errorBox, { reason: hwPad && hwPad.isHandwritingMode() ? '请先在手写区写下你的作答内容后再提交 AI 批改。' : '请先写下你的作答内容后再提交 AI 批改。' }, runAiGrade);
        return;
      }
      var myRunId = ++activeRunId;
      var AbortCtor = typeof AbortController === 'function' ? AbortController : global.AbortController;
      activeCtrl = typeof AbortCtor === 'function' ? new AbortCtor() : null;
      var reqId = ('phy_' + id + '_' + q.id + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6)).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120);

      gradingBusy = true;
      errorBox.hidden = true;
      if (errorBox.setAttribute) errorBox.setAttribute('hidden', '');
      UI.clear(errorBox);
      acquireBusy();
      if (partialPanel && partialPanel.setBusy) partialPanel.setBusy(true);
      if (hwPad) hwPad.setDisabled(true);
      aiBtn.disabled = true;
      aiBtn.setAttribute('aria-busy', 'true');
      aiBtn.textContent = useHw ? 'AI 看图批改中…' : 'AI 批改中…';
      ctrl.disabled = true;
      cancelBtn.hidden = false;
      if (cancelBtn.removeAttribute) cancelBtn.removeAttribute('hidden');
      cancelBtn.disabled = false;

      var useForceFull = !!(partialPanel && partialPanel.isForceFull && partialPanel.isForceFull());
      Promise.resolve()
        .then(function () {
          var gradeOpts = {
            signal: activeCtrl ? activeCtrl.signal : undefined,
            requestId: reqId,
            forceFullRetry: useForceFull
          };
          if (hwSub) {
            gradeOpts.handwritingImage = hwSub.imageDataUrl;
            if (Array.isArray(hwSub.images) && hwSub.images.length) gradeOpts.handwritingImages = hwSub.images;
            gradeOpts.handwritingId = hwSub.handwritingId;
          }
          return api.gradeWithAI(id, q.id, useHw ? '' : draftVal, round, gradeOpts);
        })
        .then(function (res) {
          if (myRunId !== activeRunId || !current()) return;
          if (res && res.ok) {
            isSubmittedAi = true;
            var hwSaveWait = (hwSub && hwSub.savePromise) ? Promise.resolve(hwSub.savePromise).catch(function () { return false; }) : Promise.resolve(true);
            return Promise.all([hwSaveWait, Store.flush()]).then(function (pair) {
              var hwOk = pair[0] !== false;
              var saved = pair[1];
              var storeOk = !!(saved && saved.ok && !saved.pending);
              if (hwPad && hwOk && storeOk) hwPad.clearDraftAfterSubmit(hwSub ? hwSub.draftRev : undefined);
              if (!hwOk || !storeOk) {
                UI.toast('批改结果已生成，但本机落盘未完成，已保留你的手写草稿，请稍后重试保存。');
              }
              if (myRunId !== activeRunId) return;
              restoreGradingUi();
              if (current() && hwOk && storeOk) safeRerender();
            });
          }
          if (res && (res.reason === 'cancelled' || (res.error && res.error.kind === 'cancelled'))) {
            UI.toast('已取消 AI 批改，作答草稿已保留');
            return;
          }
          U.aiGradingError(errorBox, res, runAiGrade, function () {
            if (!useHw && draftVal) api.setDraft(id, q.id, draftVal, round);
            Store.save();
          });
        })
        .catch(function (err) {
          if (myRunId !== activeRunId || !current()) return;
          if (err && err.name === 'AbortError') {
            UI.toast('已取消 AI 批改，作答草稿已保留');
            return;
          }
          U.aiGradingError(errorBox, {
            retryable: true,
            message: 'AI 批改调用异常：' + (err && err.message ? err.message : String(err || '未知错误'))
          }, runAiGrade);
        })
        .then(function () {
          if (myRunId === activeRunId) restoreGradingUi();
        });
    }
    aiBtn.onclick = runAiGrade;

    function countStemSubQuestions(stemText) {
      var s = String(stemText || '');
      if (!s) return 0;
      function countDistinct(re) {
        var seen = Object.create(null);
        var cnt = 0;
        var match;
        while ((match = re.exec(s)) !== null) {
          var key = match[1];
          if (key && !seen[key]) {
            seen[key] = true;
            cnt++;
          }
        }
        return cnt;
      }
      var cNum = countDistinct(/[（(]\s*([1-9])\s*[）)]/g);
      var cCirc = countDistinct(/([①②③④⑤⑥⑦⑧⑨])/g);
      var cZh = countDistinct(/[（(]\s*([一二三四五六七八九])\s*[）)]/g);
      return Math.max(cNum, cCirc, cZh);
    }

    if (!isSubmittedAi && global.HandwritingPad && typeof HandwritingPad.create === 'function') {
      var hwCreateOpts = {
        draftKey: 'lesson:' + api.subject + ':' + id + ':r' + round + ':' + q.id,
        subject: api.subject,
        questionType: q.type || 'open',
        stem: q.prompt || q.stem || '',
        standardAnswer: q.answer || q.answer_id || '',
        rubric: Array.isArray(q.rubric) ? q.rubric : null,
        blanks: multiBlanks,
        textControl: ctrl,
        mathPreviewNode: mathPreviewNode,
        onSubmit: runAiGrade
      };
      if (isOpenType) {
        hwCreateOpts.subQuestionCount = countStemSubQuestions(q.prompt || q.stem);
      } else if (!multiBlanks && (api.subject === 'math' || api.subject === 'physics' || api.subject === 'chemistry')) {
        hwCreateOpts.initialHeight = 220;
      }
      hwPad = HandwritingPad.create(hwCreateOpts);
    } else if (isSubmittedAi && r && r.handwritingId && ctrl && ctrl.classList) {
      ctrl.classList.add('hw-linked-ctrl-hidden');
    }

    var regradeDrawer = (isSubmittedAi && r && r.handwritingId && U && typeof U.buildRegradeDrawer === 'function' && typeof api.gradeWithAI === 'function')
      ? U.buildRegradeDrawer({
          subject: api.subject,
          question: q,
          currentAnswer: r.value || '',
          handwritingId: r.handwritingId,
          blanks: multiBlanks,
          onSubmitRegrade: function (payload) {
            if (gradingBusy || isPageSaving()) {
              return Promise.resolve({ ok: false, message: '当前已有批改或保存进行中，请稍候完成后重试。' });
            }
            if (!current()) return Promise.resolve({ ok: false, message: '页面状态已变化，请刷新重试。' });
            var myRunId = ++activeRunId;
            gradingBusy = true;
            acquireBusy();
            if (regradeBtn && regradeBtn.isConnected !== false) {
              regradeBtn.disabled = true;
            }
            var reqId = ('regrade_hw_' + id + '_' + q.id + '_' + Date.now().toString(36)).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120);
            var gOpts = { requestId: reqId, regrade: true, forceFullRetry: true };
            if (payload && payload.handwritingImage) gOpts.handwritingImage = payload.handwritingImage;
            if (payload && Array.isArray(payload.handwritingImages) && payload.handwritingImages.length) gOpts.handwritingImages = payload.handwritingImages;
            if (payload && payload.handwritingId) gOpts.handwritingId = payload.handwritingId;
            function finishDrawerRegrade() {
              if (myRunId !== activeRunId) return;
              gradingBusy = false;
              releaseBusy();
              if (regradeBtn && regradeBtn.isConnected !== false) {
                regradeBtn.disabled = false;
                regradeBtn.textContent = '重新批改';
              }
            }
            return Promise.resolve()
              .then(function () {
                return api.gradeWithAI(id, q.id, (payload && payload.text) || '', round, gOpts);
              })
              .then(function (res) {
                if (myRunId !== activeRunId || !current()) {
                  finishDrawerRegrade();
                  return res;
                }
                if (res && res.ok) {
                  return Store.flush().then(function () {
                    finishDrawerRegrade();
                    if (myRunId === activeRunId && current()) safeRerender();
                    return res;
                  });
                }
                finishDrawerRegrade();
                return res;
              })
              .catch(function (err) {
                finishDrawerRegrade();
                return { ok: false, message: '重新批改异常：' + (err && err.message ? err.message : String(err || '未知错误')) };
              });
          }
        })
      : null;

    var aiFollowupParts = isSubmittedAi
      ? buildFollowupParts(r.value, r.correct, gradingObj)
      : null;
    var resultNode = isSubmittedAi
      ? U.aiGradingCard(q, gradingObj, r.value, r.correct, [
          analysisNodes,
          guide ? practiceGuide(guide) : null
        ], {
          handwritingId: r && r.handwritingId ? r.handwritingId : '',
          hideMyAnswer: !!submittedAnswerNode,
          hintNote: (r.correct && usedHintOnResp) ? '提示后答对 · 次日无提示复检' : '',
          onEditTextRegrade: regradeDrawer ? regradeDrawer.openTextRegrade : null,
          onEditInkRegrade: regradeDrawer ? regradeDrawer.openInkRegrade : null,
          followupParts: aiFollowupParts,
          afterSolutionNode: regradeDrawer ? regradeDrawer.container : null
        })
      : null;
    if (resultNode && isSubmittedAi && r.correct === false && typeof api.gradeWithAI === 'function') {
      var gHead = resultNode.querySelector && resultNode.querySelector('.ai-grading-head');
      if (gHead) {
        regradeBtn = h('button.mcq-mark-wrong-link', {
          type: 'button',
          text: '重新批改',
          title: '按当前高考评分标准重新批改本题已有作答',
          onclick: function () {
            if (gradingBusy || isPageSaving() || !current()) return;
            var savedAns = String(r.value || '').trim();
            if (!savedAns) return;
            var myRunId = ++activeRunId;
            gradingBusy = true;
            acquireBusy();
            regradeBtn.disabled = true;
            regradeBtn.textContent = '复评中…';
            errorBox.hidden = true;
            if (errorBox.setAttribute) errorBox.setAttribute('hidden', '');
            UI.clear(errorBox);
            function finishRegradeBtn() {
              if (myRunId !== activeRunId) return;
              gradingBusy = false;
              releaseBusy();
              if (regradeBtn && regradeBtn.isConnected !== false) {
                regradeBtn.disabled = false;
                regradeBtn.textContent = '重新批改';
              }
            }
            var reqId = ('regrade_' + id + '_' + q.id + '_' + Date.now().toString(36)).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120);
            Promise.resolve()
              .then(function () {
                return api.gradeWithAI(id, q.id, savedAns, round, {
                  requestId: reqId,
                  regrade: true,
                  forceFullRetry: true
                });
              })
              .then(function (res) {
                if (myRunId !== activeRunId || !current()) return;
                if (res && res.ok) {
                  return Store.flush().then(function () {
                    if (myRunId !== activeRunId) return;
                    finishRegradeBtn();
                    if (current()) safeRerender();
                  });
                }
                U.aiGradingError(errorBox, res || { message: '重新批改失败，请稍后重试。' });
              })
              .catch(function (err) {
                if (myRunId !== activeRunId || !current()) return;
                U.aiGradingError(errorBox, { retryable: true, message: '重新批改异常：' + (err && err.message ? err.message : String(err || '未知错误')) });
              })
              .then(function () {
                finishRegradeBtn();
              });
          }
        });
        gHead.appendChild(regradeBtn);
      }
    }
    var aiFollowupNode = null;
    var regradeDrawerOutside = isSubmittedAi ? null : (regradeDrawer ? regradeDrawer.container : null);
    /* 提交前后保持相同的题干对照骨架（question-head-row / stem-pane / split-compare），避免出解析后题干高度与列宽突变拖偏原题笔迹 */
    var hasHwCap = !!(global.HandwritingPad && typeof HandwritingPad.create === 'function');
    var enableStemDock = api.subject !== 'chinese' && (isOpenType || !!hwPad || (isSubmittedAi && hasHwCap));
    var headNodeForQ = enableStemDock && U && typeof U.createSplitToggleBtn === 'function'
      ? h('div.question-head-row', [
          h('h3', { text: titleText }),
          h('div.question-head-actions', [originBadge, U.createSplitToggleBtn()])
        ])
      : headingNode;
    var stemPaneChildren = [
      headNodeForQ,
      q.context ? p(q.context, 'question-context') : null,
      q.content_revision ? p('题干或情境已修订：' + (q.content_revision.reason || '请以当前题面条件为准。') + ' 旧作答仍保留。', 'hint') : null,
      p(q.prompt || q.stem, 'course-prompt'),
      qFigsNode,
      global.SolidGeometryDiagrams ? SolidGeometryDiagrams.question(q) : null,
      global.PhysicsKinematicsDiagrams ? PhysicsKinematicsDiagrams.question(q) : null,
      buildProgressiveHintNode(isSubmittedAi),
      partialPanel
    ];
    var aiCrossNotice = (isSubmittedAi && global.ReviewPolicy && global.TransitionScenes && typeof TransitionScenes.crossLessonRouteNotice === 'function')
      ? TransitionScenes.crossLessonRouteNotice(ReviewPolicy.buildCrossLessonNoticeInfo(api.subject, id, q, r)) : null;
    var workPaneChildren = [
      hwPad ? hwPad.el : null, ctrl, submittedAnswerNode, mathPreviewNode,
      h('div.btn-row', [aiBtn, cancelBtn]), errorBox, aiCrossNotice, resultNode, regradeDrawerOutside, aiFollowupNode
    ];
    var qSecCls = 'section.physics-question' + (isSubmittedAi ? '.is-submitted' : '');
    if (enableStemDock) {
      return h(qSecCls, { 'data-question-id': q.id, 'data-stem-dock-question': '1', tabindex: -1 }, [
        h('div.question-stem-pane', stemPaneChildren),
        h('div.question-work-pane', workPaneChildren)
      ]);
    }
    return h(qSecCls, { 'data-question-id': q.id, tabindex: -1 }, stemPaneChildren.concat(workPaneChildren));
  }
  function worked(ex, index, total, hideProblem) {
    var hasSteps = Array.isArray(ex.steps) && ex.steps.length > 0;
    return h('article.worked-example', [p('完整示范 ' + (index + 1) + ' / ' + total, 'teaching-kicker'),
      hasSteps ? h('h4.worked-example-title', { text: ex.title || '思维推导过程' }) : null, hideProblem ? null : p(ex.problem, 'worked-problem'),
      hasSteps ? h('ol.worked-steps', (ex.steps || []).map(function (step) { return h('li.worked-step-item', [h('strong.step-title', { text: step.title }), p(formatStepText(step.body), 'step-body')]); })) : null,
      ex.biology_analysis_diagram && global.TeachingDiagrams ? TeachingDiagrams.render(ex.biology_analysis_diagram) : null,
      ex.diagram && global.TeachingUI ? h('section.worked-construction', [p('推导后，对照讲解图检查', 'teaching-kicker'), TeachingUI.diagram(ex.diagram)]) : null,
      h('div.teaching-callout.answer.standard-answer-box', [h('span.keypoint-label', { text: '【规范解答】' }), p(ex.answer)]),
      ex.biology_conclusion_diagram && global.TeachingDiagrams ? TeachingDiagrams.render(ex.biology_conclusion_diagram) : null,
      ex.transfer ? h('div.teaching-callout.transfer-box', [h('span.keypoint-label', { text: '【思路拓展】' }), p(ex.transfer)]) : null]);
  }
  function exampleRevision(example) {
    var content = example.content_revision, answer = example.answer_revision;
    if (!content && !answer) return null;
    return h('section.science-example-revision', [h('h4', { text: '原例题的修订记录' }),
      content ? h('div', [p(content.reason || '题面或情境已修订。'),
        content.previous_prompt ? detail('修订前的题干', p(content.previous_prompt)) : null,
        content.previous_context ? detail('修订前的情境', p(content.previous_context)) : null]) : null,
      answer ? h('div', [p(answer.reason || '参考解析已修订。'), answer.previous_answer ? detail('修订前的解析（仅供核对历史）', p(answer.previous_answer)) : null]) : null]);
  }
  /* ------------------------------------------------------------------ *
   * 模块 3：v3.1 一页式沉浸课程播放器（五段流式布局）
   * 只用于 Subjects.getUnifiedLesson(sid,id).isUnifiedV3 === true 的新课；
   * 旧课继续走原有 reading()/practice() 渲染，DOM 完全不变。
   * 本渲染器只做展示：客观题判分、开放题自评与 Store 记录写入仍由
   * 原有 question()/practice() 及其 api.* 方法负责，不在此处改口径。
   * 通过 PhysicsUI.unifiedRenderer 暴露给英语页复用。
   * ------------------------------------------------------------------ */
  var _chineseDualTabByLesson = {};
  var _chineseDualSplitPct = 50;
  var _chineseDualScroll = {};
  var _activeChineseResizerCleanup = null;
  var _reviewRetryStepByKey = {};
  function notifyUnifiedOverlaySync() {
    if (global.Scratchpad && typeof Scratchpad.syncAnnotLayout === 'function') {
      try { Scratchpad.syncAnnotLayout(); } catch (e) {}
    }
    if (global.DoubtAnnotator && typeof DoubtAnnotator.scheduleRenderPins === 'function') {
      try { DoubtAnnotator.scheduleRenderPins(); } catch (e) {}
    }
  }
  function unifiedPlayer(sid, lesson, renderPractice, opts) {
    var h2 = UI.h;
    var L = lesson || {};
    var has = function (v) { return v != null && v !== ''; };
    var arr = function (v) { return Array.isArray(v) ? v : []; };
    // 正文含 $...$ 公式、**重点** 与 `代码`；全部通过安全 DOM 节点构造，绝不注入裸 HTML，
    // 由本页统一 LearningUI.math 渲染 KaTeX。标题/选项等纯文本处用 stripStars 剥离残留星号。
    function stripStars(str) {
      return String(str).replace(/\*\*([^*\n]+)\*\*/g, '$1');
    }
    function visibleLen(str) {
      return String(str || '')
        .replace(/\$\$?/g, '')
        .replace(/\\[a-zA-Z]+/g, 'x')
        .replace(/[{}\s]/g, '').length;
    }
    function countParenDelta(str) {
      var s = String(str || '');
      var delta = 0;
      for (var i = 0; i < s.length; i++) {
        var ch = s.charAt(i);
        if (ch === '（' || ch === '(') delta++;
        else if (ch === '）' || ch === ')') delta--;
      }
      return delta;
    }
    function isSentenceLike(inner, minWords, minLen) {
      var s = String(inner || '').replace(/^\s+|\s+$/g, '');
      if (s.length < (minLen || 18)) return false;
      var words = s.split(/\s+/);
      if (words.length < (minWords || 3)) return false;
      return /^(\*?[A-Z]|___)/.test(s) && /[.?!]$/.test(s);
    }
    function appendCodeChip(parent, text, cls) {
      var s = String(text || '');
      var maxNowrap = cls === 'comparison-cell' ? 20 : 32;
      var isShort = s.length <= maxNowrap && s.indexOf('/') === -1;
      var trimmed = s.trim();
      var isPatternTag = sid === 'english' && (
        /^(?:SV|SP|SVC|SVO|SVOO|SVOC|SVA|SVOA|There be)(?:\s*\/\s*(?:SV|SP|SVC|SVO|SVOO|SVOC|SVA|SVOA))*$/.test(trimmed) ||
        (trimmed.indexOf('+') >= 0 && trimmed.length <= 42)
      );
      var tagCls = 'code' + (isShort ? '.lesson-code-nowrap' : '') + (isPatternTag ? '.lesson-code-tag' : '');
      parent.appendChild(h2(tagCls, { text: s }));
    }
    // 跳过 LaTeX 数学定界符，仅对正文里的成对 **重点** 渲染 <strong class="lesson-key">
    function skipMathSpan(str, i) {
      var n = str.length;
      if (str.charAt(i) === '\\' && (str.charAt(i + 1) === '(' || str.charAt(i + 1) === '[')) {
        var endTok = str.charAt(i + 1) === '(' ? '\\)' : '\\]';
        var p = str.indexOf(endTok, i + 2);
        return p >= 0 ? p + 2 : -1;
      }
      if (str.charAt(i) === '$' && (i === 0 || str.charAt(i - 1) !== '\\')) {
        if (str.charAt(i + 1) === '$') {
          var p2 = str.indexOf('$$', i + 2);
          return p2 >= 0 ? p2 + 2 : -1;
        }
        var p1 = str.indexOf('$', i + 1);
        while (p1 > i && str.charAt(p1 - 1) === '\\') p1 = str.indexOf('$', p1 + 1);
        if (p1 > i && str.slice(i + 1, p1).indexOf('\n') === -1) return p1 + 1;
      }
      return -1;
    }
    function appendTextWithBold(parent, text, state) {
      var s = String(text || '');
      if (!s) return;
      if (s.indexOf('**') === -1) {
        ((state && state.boldEl) || parent).appendChild(document.createTextNode(s));
        return;
      }
      var i = 0, n = s.length, buf = '';
      function flushTo(target) {
        if (buf) { target.appendChild(document.createTextNode(buf)); buf = ''; }
      }
      while (i < n) {
        var mEnd = skipMathSpan(s, i);
        if (mEnd > i) { buf += s.slice(i, mEnd); i = mEnd; continue; }
        if (s.charAt(i) === '*' && s.charAt(i + 1) === '*') {
          if (state && state.boldEl) {
            flushTo(state.boldEl);
            state.boldEl = null;
            i += 2;
            continue;
          }
          var j = i + 2, found = -1;
          while (j < n) {
            if (s.charAt(j) === '\n') break;
            var jm = skipMathSpan(s, j);
            if (jm > j) { j = jm; continue; }
            if (s.charAt(j) === '*' && s.charAt(j + 1) === '*') { found = j; break; }
            j++;
          }
          var inner = found > i + 2 ? s.slice(i + 2, found) : '';
          if (found > i + 2 && inner.trim() && visibleLen(inner) <= 60) {
            flushTo(parent);
            var st = h2('strong.lesson-key');
            st.appendChild(document.createTextNode(inner));
            parent.appendChild(st);
            i = found + 2;
            continue;
          }
          if (found === -1 && state && state.canOpen && s.slice(i + 2).indexOf('\n') === -1 && state.canOpen()) {
            flushTo(parent);
            var openSt = h2('strong.lesson-key');
            parent.appendChild(openSt);
            state.boldEl = openSt;
            i += 2;
            continue;
          }
        }
        buf += s.charAt(i);
        i++;
      }
      flushTo((state && state.boldEl) || parent);
    }
    function appendRichInline(node, textValue, cls) {
      var parts = String(textValue || '').split(/(`[^`\n]+`)/g);
      var promoted = {};
      var zhMatchMap = {};
      var directParenMap = {};
      var inZhongWrapMap = {};
      var openParen = 0;
      for (var i = 0; i < parts.length; i++) {
        var part = parts[i];
        if (!part) continue;
        var isBt = part.length > 1 && part.charAt(0) === '`' && part.charAt(part.length - 1) === '`';
        if (!isBt) {
          openParen += countParenDelta(part);
          if (openParen < 0) openParen = 0;
          continue;
        }
        if (cls === 'comparison-cell') continue;
        var inner = part.slice(1, -1);
        var prevText = i > 0 ? (parts[i - 1] || '') : '';
        var nextText = i + 1 < parts.length ? (parts[i + 1] || '') : '';
        var directParen = openParen === 1 && /（$/.test(prevText) && /^）/.test(nextText);
        var zhMatch = !directParen ? nextText.match(/^(（[^）`\n]*[\u4e00-\u9fff][^）`\n]*）)/) : null;
        var zhStr = zhMatch ? zhMatch[1] : '';
        var afterZh = zhStr ? nextText.slice(zhStr.length) : nextText;
        var s = inner.replace(/^\s+|\s+$/g, '');
        if (!zhStr && /^（/.test(nextText) && s.length < 45) continue;
        var isFull = isSentenceLike(s, zhStr ? 3 : 5, zhStr ? 18 : 30);
        var isPat = (s.length >= 55 && (s.indexOf('/') !== -1 || s.indexOf('+') !== -1)) ||
                    (s.length >= 35 && s.indexOf('+') !== -1 && /[：:]\s*$/.test(prevText));
        var prevPromotedConnector = i >= 2 && promoted[i - 2] && /^[，、；。\s]*(和|或|或者|以及)\s*$/.test(prevText);
        if (prevPromotedConnector && isSentenceLike(s, 3, 18)) {
          isFull = true;
        }
        var shouldPromote = openParen > 0 ? (directParen && isPat) : (isFull || isPat);
        if (shouldPromote) {
          promoted[i] = true;
          if (zhStr) zhMatchMap[i] = zhStr;
          if (directParen) directParenMap[i] = true;
          if (/在\s*$/.test(prevText) && /^\s*中[，,：:；。]/.test(afterZh)) {
            inZhongWrapMap[i] = true;
          }
        }
      }
      var boldState = {
        boldEl: null,
        curIdx: 0,
        canOpen: function () {
          for (var k = boldState.curIdx + 1; k < parts.length; k++) {
            var pSeg = parts[k];
            if (!pSeg) continue;
            if (promoted[k]) return false;
            var pBt = pSeg.length > 1 && pSeg.charAt(0) === '`' && pSeg.charAt(pSeg.length - 1) === '`';
            if (pBt) continue;
            var nl = pSeg.indexOf('\n');
            var head = nl >= 0 ? pSeg.slice(0, nl) : pSeg;
            if (head.indexOf('**') >= 0) return true;
            if (nl >= 0) return false;
          }
          return false;
        }
      };
      for (var j = 0; j < parts.length; j++) {
        boldState.curIdx = j;
        var seg = parts[j];
        if (!seg) continue;
        var segIsBt = seg.length > 1 && seg.charAt(0) === '`' && seg.charAt(seg.length - 1) === '`';
        if (segIsBt) {
          var codeText = seg.slice(1, -1);
          if (promoted[j]) {
            boldState.boldEl = null;
            var blockChildren = [h2('code.lesson-sentence-en', { text: codeText })];
            if (zhMatchMap[j]) {
              blockChildren.push(h2('span.lesson-sentence-zh', { text: zhMatchMap[j] }));
            }
            node.appendChild(h2('span.lesson-sentence-block', blockChildren));
          } else {
            appendCodeChip(boldState.boldEl || node, codeText, cls);
          }
          continue;
        }
        var txt = seg;
        if (j > 0 && promoted[j - 1]) {
          if (zhMatchMap[j - 1]) {
            txt = txt.slice(zhMatchMap[j - 1].length);
          }
          if (directParenMap[j - 1] && /^）/.test(txt)) {
            node.appendChild(h2('span.lesson-punct-hidden', { text: txt.charAt(0) }));
            txt = txt.slice(1);
          }
          if (inZhongWrapMap[j - 1]) {
            var zhongAfter = txt.match(/^(\s*中[，,：:；。]?)/);
            if (zhongAfter) {
              node.appendChild(h2('span.lesson-punct-hidden', { text: zhongAfter[1] }));
              txt = txt.slice(zhongAfter[1].length);
            }
          }
          if (j + 1 < parts.length && promoted[j + 1] && /^([，、；。\s]*(?:和|或|或者|以及)?[，、；。\s]*)$/.test(txt)) {
            if (txt) node.appendChild(h2('span.lesson-punct-hidden', { text: txt }));
            txt = '';
          } else {
            var leadPunct = txt.match(/^(\s*[，,；;。、]+\s*|\s+)/);
            if (leadPunct) {
              node.appendChild(h2('span.lesson-punct-hidden', { text: leadPunct[1] }));
              txt = txt.slice(leadPunct[1].length);
            }
          }
        }
        if (txt && j + 1 < parts.length && promoted[j + 1]) {
          if (directParenMap[j + 1] && /（$/.test(txt)) {
            if (txt.length > 1) appendTextWithBold(node, txt.slice(0, -1));
            node.appendChild(h2('span.lesson-punct-hidden', { text: '（' }));
            txt = '';
          } else if (inZhongWrapMap[j + 1]) {
            var zaiBefore = txt.match(/(在\s*)$/);
            if (zaiBefore) {
              var prefix = txt.slice(0, txt.length - zaiBefore[1].length);
              if (prefix) appendTextWithBold(node, prefix);
              node.appendChild(h2('span.lesson-punct-hidden', { text: zaiBefore[1] }));
              txt = '';
            }
          }
        }
        if (txt) {
          appendTextWithBold(node, txt, boldState);
        }
      }
      return node;
    }
    function rich(textValue, cls) {
      if (!has(textValue)) return null;
      var normCls = cls ? String(cls).trim().replace(/\s+/g, '.') : '';
      var node = h2('p' + (normCls ? '.' + normCls : ''), { style: { whiteSpace: 'pre-wrap' } });
      return appendRichInline(node, textValue, cls);
    }
    // ---------- 数学/理科长推导无损结构化引擎 ----------
    // 计算每个字符是否位于顶层（不在公式 $...$/$$...$$、反引号、引号或括号内部）
    function computeTopMask(str) {
      var n = str.length, mask = new Array(n);
      var i = 0, qDepth = 0, pDepth = 0;
      while (i < n) {
        var ch = str.charAt(i);
        if (ch === '`') {
          var btEnd = str.indexOf('`', i + 1);
          if (btEnd > i) {
            for (var k = i; k <= btEnd; k++) mask[k] = false;
            i = btEnd + 1;
            continue;
          }
        }
        var mEnd = skipMathSpan(str, i);
        if (mEnd > i) {
          for (var m = i; m < mEnd; m++) mask[m] = false;
          i = mEnd;
          continue;
        }
        if (ch === '“') { qDepth++; mask[i] = false; i++; continue; }
        if (ch === '”') { qDepth = Math.max(0, qDepth - 1); mask[i] = false; i++; continue; }
        if (ch === '（' || ch === '(') { pDepth++; mask[i] = false; i++; continue; }
        if (ch === '）' || ch === ')') { pDepth = Math.max(0, pDepth - 1); mask[i] = false; i++; continue; }
        mask[i] = (qDepth === 0 && pDepth === 0);
        i++;
      }
      return mask;
    }
    function isPureDisplayMath(text) {
      var s = String(text || '').trim();
      if (s.length < 5 || s.slice(0, 2) !== '$$' || s.slice(-2) !== '$$') return false;
      return s.indexOf('$$', 2) === s.length - 2;
    }
    function findLeadSplit(text, kind) {
      var s = String(text || '');
      if (!s || s.indexOf('**') >= 0) return -1;
      var mask = computeTopMask(s);
      if (kind === 'list') {
        for (var i = 3; i < s.length; i++) {
          if (!mask[i] || s.charAt(i) !== '：') continue;
          if (i > 0 && /\d/.test(s.charAt(i - 1))) continue;
          var head = s.slice(0, i + 1);
          if (visibleLen(head) >= 4 && visibleLen(head) <= 36 && s.slice(i + 1).trim().length >= 4) {
            return i + 1;
          }
          break;
        }
        return -1;
      }
      if (kind === 'steps') {
        var sm = /^(?:以此类推[，,]?\s*)?(?:直到)?第\s*(?:\$?(?:[1-9]|n|k|m|i)\$?|[一二三四五六])\s*步(?:(?:（[^）]{1,14}）|“[^”]{1,12}”)|[^\n，。；：]{0,12})?(?:[：:])?/.exec(s);
        if (sm && visibleLen(sm[0]) <= 26 && s.slice(sm[0].length).trim().length >= 6) return sm[0].length;
        return -1;
      }
      if (kind === 'branches') {
        var bm = /^(?:[①②③④⑤⑥⑦⑧]|一是|二是|三是|四是|其一|其二|其三|其四|第一|第二|第三|第四|一方面|另一方面)(?:[，、：:]|\s*[^\n，。；：]{1,20}[：:])?/.exec(s);
        if (bm && visibleLen(bm[0]) <= 26 && s.slice(bm[0].length).trim().length >= 6) return bm[0].length;
        return -1;
      }
      if (kind === 'cases') {
        for (var c = 4; c < s.length; c++) {
          if (!mask[c]) continue;
          var ch = s.charAt(c);
          if (ch === '。' || ch === '；') break;
          if (ch === '时' && (s.charAt(c + 1) === '，' || s.charAt(c + 1) === '：')) {
            var chHead = s.slice(0, c + 1);
            if (visibleLen(chHead) >= 4 && visibleLen(chHead) <= 32 && s.slice(c + 1).trim().length >= 10) {
              return c + 1;
            }
            break;
          }
        }
        return -1;
      }
      if (kind === 'semi') {
        for (var k = 2; k < s.length; k++) {
          if (!mask[k] || s.charAt(k) !== '：') continue;
          if (k > 0 && /\d/.test(s.charAt(k - 1))) continue;
          var sh = s.slice(0, k + 1);
          if (visibleLen(sh) >= 3 && visibleLen(sh) <= 24 && s.slice(k + 1).trim().length >= 8) return k + 1;
          break;
        }
      }
      return -1;
    }
    function appendStructuredText(parent, text, kind, leadCls) {
      var splitAt = findLeadSplit(text, kind);
      if (splitAt > 0) {
        var leadNode = h2('strong.' + (leadCls || 'lesson-step-lead'));
        appendRichInline(leadNode, text.slice(0, splitAt));
        parent.appendChild(leadNode);
        appendRichInline(parent, text.slice(splitAt));
      } else {
        appendRichInline(parent, text);
      }
      return parent;
    }
    function extractRailOutro(lastItem) {
      var s = String(lastItem || '');
      var mask = computeTopMask(s);
      for (var i = 15; i < s.length - 16; i++) {
        if (!mask[i] || s.charAt(i) !== '。') continue;
        var rest = s.slice(i + 1).replace(/^\s+/, '');
        if (rest.length >= 16 && /^(?:因此|所以|综上|由此|把这|将这|这[两三四一]|上述|换句话说|可见|总之|于是|按照|根据|掌握|注意|需要|若把|正是)/.test(rest)) {
          return { item: s.slice(0, i + 1), outro: rest };
        }
      }
      return { item: s, outro: '' };
    }
    function splitLeadingQuestion(para) {
      var s = String(para || '');
      if (/^[“"`]/.test(s)) return null;
      var mask = computeTopMask(s);
      for (var i = 0; i < s.length; i++) {
        if (!mask[i]) continue;
        var ch = s.charAt(i);
        if (ch === '。' || ch === '；') return null;
        if (ch === '？') {
          var head = s.slice(0, i + 1);
          var tail = s.slice(i + 1).replace(/^\s+/, '');
          if (visibleLen(head) >= 7 && visibleLen(head) <= 46 && tail.length >= 45) {
            return { question: head, rest: tail };
          }
          return null;
        }
      }
      return null;
    }
    function splitDerivationRail(para) {
      var s = String(para || '');
      if (s.length < 115) return null;
      if ((s.match(/`[^`\n]+`/g) || []).length >= 4) return null;
      var mask = computeTopMask(s);
      function topBoundary(idx) {
        if (idx === 0) return true;
        var prev = s.charAt(idx - 1);
        return /[：:；;。\n\s]/.test(prev);
      }
      function buildResult(kind, starts, allowOutro) {
        if (starts.length < 2) return null;
        var lead = s.slice(0, starts[0]).replace(/\s+$/, '');
        var items = [];
        for (var k = 0; k < starts.length; k++) {
          var slice = s.slice(starts[k], k + 1 < starts.length ? starts[k + 1] : s.length).replace(/^\s+|\s+$/g, '');
          if (slice.length < 10) return null;
          items.push(slice);
        }
        var outro = '';
        if (allowOutro) {
          var ex = extractRailOutro(items[items.length - 1]);
          items[items.length - 1] = ex.item;
          outro = ex.outro;
        }
        return { kind: kind, lead: lead, items: items, outro: outro };
      }
      // C1：显式步骤链（第 1 步 / 第 2 步 / 第一步 / 第二步…）
      var stepRe = /(?:以此类推[，,]?\s*)?(?:直到)?第\s*(?:\$?(?:[1-9]|n|k|m|i)\$?|[一二三四五六])\s*步/g;
      var stepStarts = [], sm;
      while ((sm = stepRe.exec(s)) !== null) {
        if (mask[sm.index] && topBoundary(sm.index)) {
          if (!stepStarts.length || sm.index - stepStarts[stepStarts.length - 1] >= 12) {
            stepStarts.push(sm.index);
          }
        }
      }
      if (stepStarts.length >= 2) {
        var r1 = buildResult('steps', stepStarts, true);
        if (r1) return r1;
      }
      // C2：平行分支链（①②③ / 一是二是 / 其一其二 / 第一第二 / 一方面另一方面）
      var families = [
        [/①/g, /②/g, /③/g, /④/g, /⑤/g, /⑥/g],
        [/一是/g, /二是/g, /三是/g, /四是/g],
        [/其一[，、：]/g, /其二[，、：]/g, /其三[，、：]/g, /其四[，、：]/g],
        [/第一[，、：]/g, /第二[，、：]/g, /第三[，、：]/g, /第四[，、：]/g],
        [/一方面[，、：]?/g, /另一方面[，、：]?/g]
      ];
      for (var fi = 0; fi < families.length; fi++) {
        var fam = families[fi], bStarts = [], minPos = 0;
        for (var mi = 0; mi < fam.length; mi++) {
          var re = fam[mi];
          re.lastIndex = minPos;
          var bm, picked = -1;
          while ((bm = re.exec(s)) !== null) {
            if (mask[bm.index] && topBoundary(bm.index)) {
              picked = bm.index;
              minPos = bm.index + bm[0].length;
              break;
            }
          }
          if (picked < 0) break;
          bStarts.push(picked);
        }
        if (bStarts.length >= 2) {
          var r2 = buildResult('branches', bStarts, true);
          if (r2) return r2;
        }
      }
      // C3：多情形递推链（当…时，……。当…时，……。当…时，……。）
      if (s.length >= 150) {
        var caseRe = /(?:当|再当|而当|若|再若|而若|如果|情形\s*[1-9一二三]|情况\s*[1-9一二三])/g;
        var cStarts = [], cm;
        while ((cm = caseRe.exec(s)) !== null) {
          var ci = cm.index;
          if (!mask[ci]) continue;
          var isSentStart = ci === 0 || s.charAt(ci - 1) === '。' || s.charAt(ci - 1) === '\n';
          if (isSentStart && (!cStarts.length || ci - cStarts[cStarts.length - 1] >= 22)) {
            cStarts.push(ci);
          }
        }
        if (cStarts.length >= 3) {
          var r3 = buildResult('cases', cStarts, false);
          if (r3) return r3;
        }
      }
      // C4：冒号领起 + 三个及以上分号并列句（≥190字）
      if (s.length >= 190) {
        var semis = [];
        for (var si = 0; si < s.length; si++) {
          if (mask[si] && s.charAt(si) === '；') semis.push(si);
        }
        if (semis.length >= 2) {
          var colonIdx = -1;
          for (var ci2 = semis[0] - 1; ci2 >= 6; ci2--) {
            if (mask[ci2] && s.charAt(ci2) === '：' && /[\u4e00-\u9fff）)]/.test(s.charAt(ci2 - 1))) {
              colonIdx = ci2;
              break;
            }
          }
          if (colonIdx > 0) {
            var tailStart = colonIdx + 1;
            while (tailStart < s.length && /\s/.test(s.charAt(tailStart))) tailStart++;
            var pStarts = [tailStart];
            for (var sj = 0; sj < semis.length; sj++) {
              var nxt = semis[sj] + 1;
              while (nxt < s.length && /\s/.test(s.charAt(nxt))) nxt++;
              if (nxt < s.length) pStarts.push(nxt);
            }
            if (pStarts.length >= 3) {
              var okLens = true;
              for (var pk = 0; pk < pStarts.length; pk++) {
                var segLen = (pk + 1 < pStarts.length ? pStarts[pk + 1] : s.length) - pStarts[pk];
                if (segLen < 16) { okLens = false; break; }
              }
              if (okLens) {
                var r4 = buildResult('semi', pStarts, true);
                if (r4) return r4;
              }
            }
          }
        }
      }
      return null;
    }
    function renderStructuredBody(textValue) {
      if (!has(textValue)) return [];
      var normalized = String(textValue).replace(/\r\n/g, '\n');
      var rawBlocks = normalized.split(/\n\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
      // 第一步：拆分同一段内混排的独立小标题、内嵌 $$...$$ 与单换行列表
      var blocks = [];
      for (var r = 0; r < rawBlocks.length; r++) {
        var blk = rawBlocks[r];
        // 显式 #### / ### 小路标
        var hm = /^(#{3,4})\s+([^\n]+)(?:\n([\s\S]+))?$/.exec(blk);
        if (hm) {
          blocks.push({ kind: 'subheading', text: hm[2].trim() });
          if (hm[3] && hm[3].trim()) rawBlocks.splice(r + 1, 0, hm[3].trim());
          continue;
        }
        // 中文序号单行小标题（如 "一、自由水\n..."，首行无句号且 2-36 字）
        var cnh = /^([一二三四五六七八九十]+、[^\n。；]{2,36})\n([\s\S]+)$/.exec(blk);
        if (cnh) {
          blocks.push({ kind: 'subheading', text: cnh[1].trim() });
          rawBlocks.splice(r + 1, 0, cnh[2].trim());
          continue;
        }
        // 内嵌独立 $$...$$ 块与前后散文混在同一段
        if (!isPureDisplayMath(blk) && blk.indexOf('$$') >= 0) {
          var dmParts = blk.split(/(\$\$[\s\S]+?\$\$)/g).map(function (x) { return x.trim(); }).filter(Boolean);
          if (dmParts.length > 1) {
            for (var dp = 0; dp < dmParts.length; dp++) {
              if (isPureDisplayMath(dmParts[dp])) blocks.push({ kind: 'formula', text: dmParts[dp] });
              else blocks.push({ kind: 'prose', text: dmParts[dp] });
            }
            continue;
          }
        }
        if (isPureDisplayMath(blk)) {
          blocks.push({ kind: 'formula', text: blk });
          continue;
        }
        // 块内单换行包含连续 1. / 2. 或 - / - 列表
        if (blk.indexOf('\n') >= 0) {
          var lines = blk.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
          var allQuote = lines.length > 0 && lines.every(function (l) { return /^>\s?/.test(l); });
          if (allQuote) {
            blocks.push({ kind: 'quote', text: lines.map(function (l) { return l.replace(/^>\s?/, ''); }).join('\n') });
            continue;
          }
          var firstNumIdx = -1, firstBulIdx = -1;
          for (var li = 0; li < lines.length; li++) {
            if (firstNumIdx < 0 && /^1\.\s+/.test(lines[li])) firstNumIdx = li;
            if (firstBulIdx < 0 && /^[-•·]\s+/.test(lines[li])) firstBulIdx = li;
          }
          if (firstNumIdx >= 0 && firstNumIdx + 1 < lines.length && /^2\.\s+/.test(lines[firstNumIdx + 1])) {
            if (firstNumIdx > 0) blocks.push({ kind: 'prose', text: lines.slice(0, firstNumIdx).join('\n') });
            var curNum = [];
            for (var ln = firstNumIdx; ln < lines.length; ln++) {
              var nm = /^(\d+)\.\s+([\s\S]+)$/.exec(lines[ln]);
              if (nm) curNum.push({ num: nm[1], text: nm[2].trim() });
              else if (curNum.length) curNum[curNum.length - 1].text += '\n' + lines[ln];
            }
            if (curNum.length >= 2) { blocks.push({ kind: 'ol', items: curNum }); continue; }
          }
          if (firstBulIdx >= 0 && firstBulIdx + 1 < lines.length && /^[-•·]\s+/.test(lines[firstBulIdx + 1])) {
            if (firstBulIdx > 0) blocks.push({ kind: 'prose', text: lines.slice(0, firstBulIdx).join('\n') });
            var curBul = [];
            for (var lb = firstBulIdx; lb < lines.length; lb++) {
              var bm2 = /^[-•·]\s+([\s\S]+)$/.exec(lines[lb]);
              if (bm2) curBul.push(bm2[1].trim());
              else if (curBul.length) curBul[curBul.length - 1] += '\n' + lines[lb];
            }
            if (curBul.length >= 2) { blocks.push({ kind: 'ul', items: curBul }); continue; }
          }
        } else if (/^>\s?/.test(blk)) {
          blocks.push({ kind: 'quote', text: blk.replace(/^>\s?/, '').trim() });
          continue;
        }
        blocks.push({ kind: 'prose', text: blk });
      }
      // 第二步：合并连续的 \n\n 分隔编号段（1. \n\n 2. \n\n 3.）与连续无序段（- \n\n -）
      var grouped = [];
      var bi = 0;
      while (bi < blocks.length) {
        var cur = blocks[bi];
        if (cur.kind === 'prose' && /^1\.\s+/.test(cur.text)) {
          var olItems = [];
          var bj = bi, expected = 1;
          while (bj < blocks.length && blocks[bj].kind === 'prose') {
            var om = /^(\d+)\.\s+([\s\S]+)$/.exec(blocks[bj].text);
            if (!om || Number(om[1]) !== expected) break;
            olItems.push({ num: om[1], text: om[2].trim() });
            expected++;
            bj++;
          }
          if (olItems.length >= 2) {
            grouped.push({ kind: 'ol', items: olItems });
            bi = bj;
            continue;
          }
        }
        if (cur.kind === 'prose' && /^[-•·]\s+/.test(cur.text)) {
          var ulItems = [];
          var bk = bi;
          while (bk < blocks.length && blocks[bk].kind === 'prose') {
            var um = /^[-•·]\s+([\s\S]+)$/.exec(blocks[bk].text);
            if (!um) break;
            ulItems.push(um[1].trim());
            bk++;
          }
          if (ulItems.length >= 2) {
            grouped.push({ kind: 'ul', items: ulItems });
            bi = bk;
            continue;
          }
        }
        grouped.push(cur);
        bi++;
      }
      // 第三步：渲染为结构化 DOM 节点（全部以 data-read-block="1" 标注供聚焦步进读使用，不污染既有 className）
      function markRead(el) {
        if (el && el.setAttribute) el.setAttribute('data-read-block', '1');
        return el;
      }
      var nodes = [];
      for (var gi = 0; gi < grouped.length; gi++) {
        var g = grouped[gi];
        if (g.kind === 'subheading') {
          var sh = markRead(h2('h4.lesson-subheading'));
          appendRichInline(sh, g.text);
          nodes.push(sh);
          continue;
        }
        if (g.kind === 'formula') {
          nodes.push(markRead(h2('div.lesson-formula-block', [rich(g.text, 'lesson-formula-tex')])));
          continue;
        }
        if (g.kind === 'quote') {
          var qPara = h2('p', { style: { whiteSpace: 'pre-wrap' } });
          appendStructuredText(qPara, g.text, 'list', 'lesson-key');
          nodes.push(markRead(h2('aside.lesson-note-aside.is-quote', [qPara])));
          continue;
        }
        if (g.kind === 'ol') {
          nodes.push(h2('ol.lesson-numbered-list', g.items.map(function (item) {
            var bodyEl = h2('div.lesson-item-body', { style: { whiteSpace: 'pre-wrap' } });
            appendStructuredText(bodyEl, item.text, 'list', 'lesson-item-lead');
            return markRead(h2('li.lesson-numbered-item', [
              h2('span.lesson-item-num', { text: item.num, 'aria-hidden': 'true' }),
              bodyEl
            ]));
          })));
          continue;
        }
        if (g.kind === 'ul') {
          nodes.push(h2('ul.lesson-bullet-list', g.items.map(function (txt) {
            var bodyEl = h2('div.lesson-item-body', { style: { whiteSpace: 'pre-wrap' } });
            appendStructuredText(bodyEl, txt, 'list', 'lesson-item-lead');
            return markRead(h2('li.lesson-bullet-item', [bodyEl]));
          })));
          continue;
        }
        // 普通散文块：先识别设问领起句 → 严密性/留意批注 → 长推导步骤/分支轨
        var work = g.text;
        var qSplit = splitLeadingQuestion(work);
        if (qSplit) {
          nodes.push(markRead(rich(qSplit.question, 'lesson-lead-question')));
          work = qSplit.rest;
        }
        if (gi > 0 && /^(?:注意|需要注意(?:的是)?|特别地|需要说明的是|值得留意的是|务必注意|切记)[，：:]/.test(work) && work.length >= 30 && work.length <= 460) {
          nodes.push(markRead(h2('aside.lesson-note-aside', [
            h2('span.lesson-aside-badge', { text: '留意', 'aria-hidden': 'true' }),
            rich(work)
          ])));
          continue;
        }
        var rail = splitDerivationRail(work);
        if (rail) {
          var railChildren = [];
          if (rail.lead) {
            railChildren.push(markRead(rich(rail.lead, 'lesson-rail-lead')));
          }
          railChildren.push(h2('ol.lesson-rail-steps.is-' + rail.kind, rail.items.map(function (it) {
            var liBody = h2('div.lesson-rail-item-body', { style: { whiteSpace: 'pre-wrap' } });
            appendStructuredText(liBody, it, rail.kind, 'lesson-step-lead');
            return markRead(h2('li.lesson-rail-item', [liBody]));
          })));
          if (rail.outro) {
            railChildren.push(markRead(rich(rail.outro, 'lesson-rail-outro')));
          }
          nodes.push(h2('div.lesson-derivation-rail.is-' + rail.kind, railChildren));
          continue;
        }
        nodes.push(markRead(rich(work)));
      }
      return nodes;
    }
    function body(textValue, cls) {
      if (!has(textValue)) return [];
      return String(textValue).split(/\n\n+/).filter(function (s) { return s.trim(); })
        .map(function (para) {
          var trimmed = para.trim();
          if (!cls && isPureDisplayMath(trimmed)) {
            return h2('div.lesson-formula-block', [rich(trimmed, 'lesson-formula-tex')]);
          }
          return rich(trimmed, cls);
        });
    }
    function titleList(label, items) {
      var rows = arr(items).filter(Boolean);
      if (!rows.length) return null;
      return h2('ul.learning-goals', rows.map(function (row) {
        return h2('li', [rich(typeof row === 'string' ? row : String(row))]);
      }));
    }
    function figure(fig) {
      if (!fig || typeof fig !== 'object') return null;
      if (fig.coords && fig.coords.kind === 'physics-model' &&
          global.PhysicsInteractiveModels &&
          typeof global.PhysicsInteractiveModels.renderFigureNode === 'function') {
        return global.PhysicsInteractiveModels.renderFigureNode(fig);
      }
      var src = fig.asset || fig.src || fig.url || '';
      var cap = fig.caption || fig.alt || '';
      var bodyNode = null;
      if (has(fig.svg)) {
        var cleanSvg = (global.ChatMarkdown && typeof ChatMarkdown.svg === 'function')
          ? ChatMarkdown.svg(fig.svg)
          : null;
        if (cleanSvg) {
          bodyNode = h2('div.lesson-svg-inline');
          bodyNode.appendChild(cleanSvg);
        }
      } else if (src) {
        bodyNode = buildFigureMedia(h2, src, fig.alt || fig.title || cap, fig.title || '', cap);
      }
      if (!bodyNode && !has(fig.title) && !has(cap)) return null;
      return h2('figure.lesson-figure', [
        bodyNode,
        h2('figcaption', [
          has(fig.title) ? h2('strong', { text: stripStars(fig.title) }) : null,
          has(fig.title) && has(cap) ? document.createTextNode('：') : null,
          has(cap) ? h2('span', { text: stripStars(cap) }) : null
        ])
      ]);
    }
    function isPhysicsModelFig(fig) {
      return !!(fig && fig.coords && fig.coords.kind === 'physics-model');
    }
    function figures(list, markReadable) {
      var rows = arr(list).map(function (fig) {
        var node = figure(fig);
        if (node && markReadable && node.setAttribute) node.setAttribute('data-read-block', '1');
        return node;
      }).filter(Boolean);
      return rows.length ? h2('div.lesson-figures', rows) : null;
    }
    function steps(list) {
      var rows = arr(list).filter(Boolean);
      if (!rows.length) return null;
      return h2('ol.worked-steps', rows.map(function (step) {
        return h2('li.worked-step-item', [
          has(step.title) ? h2('strong.step-title', { text: stripStars(step.title) }) : null,
          body(formatStepText(step.body), 'step-body')
        ]);
      }));
    }
    function comparisonTable(list, markReadable) {
      var rows = arr(list).filter(function (row) { return row && typeof row === 'object'; });
      if (!rows.length) return null;
      var head = h2('thead', [h2('tr', [h2('th', { text: '情形 / 判断对象' }), h2('th', { text: '判断与依据' })])]);
      var bodyRows = h2('tbody', rows.map(function (row) {
        var left = row.case != null ? row.case : (row.left != null ? row.left : row.name);
        var right = row.judgment != null ? row.judgment : (row.right != null ? row.right : (row.rule != null ? row.rule : row.diff));
        return h2('tr', [
          h2('td', body(left, 'comparison-cell')),
          h2('td', body(right, 'comparison-cell'))
        ]);
      }));
      var wrap = h2('div.lesson-comparison-table', [h2('table', [head, bodyRows])]);
      if (markReadable && wrap.setAttribute) wrap.setAttribute('data-read-block', '1');
      return wrap;
    }
    function distinctionsBox(list, markReadable, isReview) {
      var items = arr(list).filter(function (item) {
        return item && typeof item === 'object' && has(item.title) &&
          arr(item.concepts).length >= 2 && arr(item.rows).length >= 2;
      });
      if (!items.length) return null;
      var cards = items.map(function (item) {
        var concepts = arr(item.concepts);
        var dimHeadText = has(item.dimension_label) ? stripStars(item.dimension_label) : '对比维度';
        var titleEl = h2('h4.lesson-distinction-title');
        appendRichInline(titleEl, stripStars(item.title));
        var introEl = has(item.intro) ? rich(item.intro, 'lesson-distinction-intro') : null;
        var headCells = [h2('th.lesson-distinction-dim-head', { scope: 'col', text: dimHeadText })].concat(
          concepts.map(function (cname) {
            var th = h2('th.lesson-distinction-concept-head', { scope: 'col' });
            appendRichInline(th, stripStars(cname), 'comparison-cell');
            return th;
          })
        );
        var trs = arr(item.rows).filter(function (row) {
          return row && typeof row === 'object' && has(row.dimension) && arr(row.values).length > 0;
        }).map(function (row) {
          var dimCell = h2('th.lesson-distinction-dim', { scope: 'row' });
          appendRichInline(dimCell, stripStars(row.dimension), 'comparison-cell');
          var vals = arr(row.values);
          var valCells = concepts.map(function (_c, ci) {
            var v = ci < vals.length ? vals[ci] : '';
            return h2('td.lesson-distinction-cell', body(v, 'comparison-cell'));
          });
          return h2('tr', [dimCell].concat(valCells));
        });
        if (!trs.length) return null;
        var tableEl = h2('table.lesson-distinction-table', { 'data-cols': String(concepts.length + 1) }, [
          h2('thead', [h2('tr', headCells)]),
          h2('tbody', trs)
        ]);
        var takeawayEl = has(item.takeaway) ? h2('div.lesson-distinction-takeaway', [
          h2('span.lesson-distinction-takeaway-badge', { text: '核心判据' }),
          h2('div.lesson-distinction-takeaway-body', body(item.takeaway))
        ]) : null;
        var card = h2('article.lesson-distinction-card', [
          titleEl,
          introEl,
          h2('div.lesson-distinction-table-wrap', [tableEl]),
          takeawayEl
        ]);
        if (markReadable && card.setAttribute) card.setAttribute('data-read-block', '1');
        return card;
      }).filter(Boolean);
      if (!cards.length) return null;
      return h2('section.lesson-distinctions' + (isReview ? '.is-review' : ''), [
        h2('div.lesson-distinctions-head', [
          h2('h3', { text: '易混概念辨析' }),
          h2('span.lesson-distinctions-tag', { text: '多维对照' })
        ]),
        h2('div.lesson-distinctions-list', cards)
      ]);
    }
    function section(sec, index) {
      if (!sec || typeof sec !== 'object') return null;
      var allFigs = arr(sec.figures);
      var staticFigs = allFigs.filter(function (fig) { return !isPhysicsModelFig(fig); });
      var modelFigs = allFigs.filter(isPhysicsModelFig);
      var extBox = has(sec.extension) ? h2('div.lesson-extension-box', [
        h2('h4', { text: '合理拓展' }), body(sec.extension)
      ]) : null;
      if (extBox && extBox.setAttribute) extBox.setAttribute('data-read-block', '1');
      return h2('section.lesson-section', [
        has(sec.title) ? h2('h3', { text: '2.' + (index + 1) + ' ' + stripStars(sec.title) }) : null,
        renderStructuredBody(sec.body),
        figures(staticFigs, true),
        extBox,
        comparisonTable(sec.comparison, true),
        figures(modelFigs, true)
      ]);
    }
    function example(ex, index, total) {
      if (!ex || typeof ex !== 'object') return null;
      var opts = arr(ex.options);
      var thinkNode = has(ex.think) ? h2('div.lesson-think.lesson-ex-think', [h2('h4', { text: '审题与破题' }), body(ex.think)]) : null;
      var solChildren = [
        steps(ex.steps),
        has(ex.answer) ? h2('div.teaching-callout.answer.standard-answer-box', [
          h2('span.keypoint-label', { text: '规范结论' }), body(ex.answer)
        ]) : null,
        has(ex.takeaway) ? h2('div.teaching-callout.transfer-box', [
          h2('span.keypoint-label', { text: '通法小结与变式提醒' }), body(ex.takeaway)
        ]) : null
      ].filter(Boolean);
      var solWrap = solChildren.length ? h2('div.lesson-ex-solution', solChildren) : null;
      var card = null;
      var btnThink = thinkNode ? h2('button.btn.sm.lesson-ex-reveal-btn', {
        type: 'button',
        text: '先看审题思路',
        onclick: function () {
          if (!card) return;
          card.setAttribute('data-ex-reveal', 'think');
          notifyUnifiedOverlaySync();
        }
      }) : null;
      var btnFull = h2('button.btn.sm.primary.lesson-ex-reveal-btn', {
        type: 'button',
        text: '展开完整拆解',
        onclick: function () {
          if (!card) return;
          card.setAttribute('data-ex-reveal', 'full');
          notifyUnifiedOverlaySync();
        }
      });
      var btnHide = h2('button.btn.sm.lesson-ex-hide-btn', {
        type: 'button',
        text: '重新遮盖',
        onclick: function () {
          if (!card) return;
          card.removeAttribute('data-ex-reveal');
          notifyUnifiedOverlaySync();
        }
      });
      var revealBar = (thinkNode || solWrap) ? h2('div.lesson-ex-reveal-bar', [
        h2('span.lesson-ex-reveal-hint', { text: '先在脑中默想 10 秒，再对照拆解：' }),
        h2('div.lesson-ex-reveal-actions', [btnThink, btnFull, btnHide])
      ]) : null;
      card = h2('article.worked-example.lesson-example', [
        p('典型例题 ' + (index + 1) + ' / ' + total, 'teaching-kicker'),
        has(ex.title) ? h2('h4.worked-example-title', { text: stripStars(ex.title) }) : null,
        body(ex.problem, 'worked-problem'),
        opts.length ? h2('ul.lesson-example-options', opts.map(function (opt, i) {
          return h2('li', { text: String.fromCharCode(65 + i) + ' · ' + stripStars(opt) });
        })) : null,
        figures(ex.figures),
        revealBar,
        thinkNode,
        solWrap
      ]);
      return card;
    }
    function part1() {
      var positioning = L.positioning;
      return h2('section.lesson-part', [
        h2('h2', { text: '一、本课定位与核心问题' }),
        body(L.intro, 'teaching-lead'),
        U.examMethodPreview ? U.examMethodPreview(L.id || L.knowledge_id) : null,
        has(positioning) ? h2('div.lesson-positioning-card', [
          h2('h3', { text: '本课在专题中的位置' }), body(positioning)
        ]) : null,
        figures(L.figures)
      ]);
    }
    function readFocusPref() {
      try { return global.sessionStorage && global.sessionStorage.getItem('gaokao.lessonFocusRead') === '1'; }
      catch (e) { return false; }
    }
    function writeFocusPref(on) {
      try { if (global.sessionStorage) global.sessionStorage.setItem('gaokao.lessonFocusRead', on ? '1' : '0'); }
      catch (e) {}
    }
    function attachFocusReading(partNode, headSlot, barSlot) {
      if (!partNode || !partNode.querySelectorAll) return;
      var blocks = Array.from(partNode.querySelectorAll('[data-read-block="1"]'));
      if (blocks.length < 3) return;
      var active = false;
      var idx = 0;
      var btnAll = h2('button.lesson-read-mode-btn.is-active', { type: 'button', text: '全览', 'aria-pressed': 'true' });
      var btnFocus = h2('button.lesson-read-mode-btn', { type: 'button', text: '聚焦读', 'aria-pressed': 'false', title: '按步聚焦推导块，减少长段视觉干扰' });
      var counter = h2('span.lesson-focus-counter', { text: '第 1 / ' + blocks.length + ' 步' });
      var btnPrev = h2('button.lesson-focus-step-btn', { type: 'button', text: '↑ 上一步', 'aria-label': '聚焦上一步推导' });
      var btnNext = h2('button.lesson-focus-step-btn', { type: 'button', text: '下一步 ↓', 'aria-label': '聚焦下一步推导' });
      var btnExit = h2('button.lesson-focus-exit-btn', { type: 'button', text: '退出聚焦' });
      var focusBar = h2('div.lesson-focus-bar', { hidden: 'hidden', role: 'toolbar', 'aria-label': '聚焦推演步进条' }, [
        h2('div.lesson-focus-bar-left', [
          h2('span.lesson-focus-dot', { 'aria-hidden': 'true' }),
          counter,
          h2('span.lesson-focus-tip', { text: '点选段落 · ↑/↓ 或笔上/下键切步 · K4 退出' })
        ]),
        h2('div.lesson-focus-bar-actions', [btnPrev, btnNext, btnExit])
      ]);
      focusBar.hidden = true;
      function syncActive(nextIdx, scroll) {
        if (nextIdx < 0) nextIdx = 0;
        if (nextIdx >= blocks.length) nextIdx = blocks.length - 1;
        idx = nextIdx;
        for (var i = 0; i < blocks.length; i++) {
          blocks[i].classList.toggle('is-focus-active', active && i === idx);
        }
        counter.textContent = '第 ' + (idx + 1) + ' / ' + blocks.length + ' 步';
        btnPrev.disabled = idx <= 0;
        btnNext.disabled = idx >= blocks.length - 1;
        if (active && scroll && blocks[idx] && typeof blocks[idx].scrollIntoView === 'function') {
          try { blocks[idx].scrollIntoView({ behavior: 'smooth', block: 'center' }); }
          catch (e) { blocks[idx].scrollIntoView(); }
        }
      }
      function pickNearestIndex() {
        var vh = global.innerHeight || 900;
        var mid = vh * 0.36;
        var best = 0, bestDist = Infinity;
        for (var i = 0; i < blocks.length; i++) {
          if (!blocks[i].getBoundingClientRect) continue;
          var r = blocks[i].getBoundingClientRect();
          if (r.bottom <= 0 || r.top >= vh) continue;
          var d = Math.abs((r.top + r.bottom) * 0.5 - mid);
          if (d < bestDist) { bestDist = d; best = i; }
        }
        return best;
      }
      function setMode(on, fromUser) {
        active = !!on;
        partNode.classList.toggle('is-focus-reading', active);
        btnAll.classList.toggle('is-active', !active);
        btnFocus.classList.toggle('is-active', active);
        btnAll.setAttribute('aria-pressed', active ? 'false' : 'true');
        btnFocus.setAttribute('aria-pressed', active ? 'true' : 'false');
        focusBar.hidden = !active;
        if (active) focusBar.removeAttribute('hidden');
        else focusBar.setAttribute('hidden', 'hidden');
        if (fromUser) writeFocusPref(active);
        if (active) syncActive(fromUser ? pickNearestIndex() : idx, !!fromUser);
        else syncActive(idx, false);
        if (partNode && partNode.isConnected) notifyUnifiedOverlaySync();
      }
      btnAll.addEventListener('click', function () { setMode(false, true); });
      btnFocus.addEventListener('click', function () { setMode(true, true); });
      btnExit.addEventListener('click', function () { setMode(false, true); });
      btnPrev.addEventListener('click', function () { if (active) syncActive(idx - 1, true); });
      btnNext.addEventListener('click', function () { if (active) syncActive(idx + 1, true); });
      for (var bi = 0; bi < blocks.length; bi++) {
        (function (bIndex) {
          blocks[bIndex].addEventListener('click', function (ev) {
            if (!active) return;
            if (global.TabletMode && typeof TabletMode.isQuickAnnotToggleActive === 'function' && TabletMode.isQuickAnnotToggleActive()) return;
            if (global.Scratchpad && typeof Scratchpad.isAnnotating === 'function' && Scratchpad.isAnnotating()) return;
            if (ev && (ev.altKey || ev.detail >= 3)) return;
            if (ev && ev.target && ev.target.closest && ev.target.closest('a,button,input,textarea,select,summary')) return;
            if (global.TextSelectionCore && typeof TextSelectionCore.shouldSuppressClickForSelection === 'function' && TextSelectionCore.shouldSuppressClickForSelection(ev)) return;
            var sel = global.getSelection ? String(global.getSelection() || '').trim() : '';
            if (sel) return;
            syncActive(bIndex, false);
          });
        })(bi);
      }
      function isFocusPartInViewport() {
        if (!partNode || !partNode.isConnected) return false;
        if (partNode.getBoundingClientRect) {
          var pr = partNode.getBoundingClientRect();
          var vh = global.innerHeight || 900;
          if (pr.bottom <= 40 || pr.top >= vh - 40) return false;
        }
        return true;
      }
      var readerApi = {
        isAvailable: function () { return !!(partNode && partNode.isConnected); },
        isActive: function () { return !!(partNode && partNode.isConnected && active); },
        isInViewport: isFocusPartInViewport,
        toggle: function () {
          if (!partNode || !partNode.isConnected) return false;
          setMode(!active, true);
          return active;
        },
        setActive: function (on) {
          if (!partNode || !partNode.isConnected) return false;
          setMode(!!on, true);
          return active;
        },
        step: function (delta) {
          if (!partNode || !partNode.isConnected || !active) return false;
          syncActive(idx + (delta > 0 ? 1 : -1), true);
          return { index: idx, total: blocks.length };
        },
        getState: function () {
          return {
            available: !!(partNode && partNode.isConnected),
            active: !!(partNode && partNode.isConnected && active),
            index: idx,
            total: blocks.length
          };
        }
      };
      global.LessonFocusReader = readerApi;
      if (global.document && document.addEventListener) {
        if (typeof activeFocusKeyCleanup === 'function') {
          var prevKeyCleanup = activeFocusKeyCleanup;
          activeFocusKeyCleanup = null;
          try { prevKeyCleanup(); } catch (e) {}
        }
        var onKey = function (e) {
          if (!partNode.isConnected) {
            if (global.LessonFocusReader === readerApi) global.LessonFocusReader = null;
            if (typeof activeFocusKeyCleanup === 'function' && activeFocusKeyCleanup === detachKey) activeFocusKeyCleanup = null;
            if (document.removeEventListener) document.removeEventListener('keydown', onKey);
            return;
          }
          if (!active || !e || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
          if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
          var ae = document.activeElement;
          if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT' || ae.isContentEditable)) return;
          var mb = document.getElementById && document.getElementById('modalBack');
          if (mb && !mb.hidden) return;
          if (document.querySelector && document.querySelector('.focus-pause-overlay:not([hidden])')) return;
          if (!isFocusPartInViewport()) return;
          if (typeof e.preventDefault === 'function') e.preventDefault();
          syncActive(idx + (e.key === 'ArrowDown' ? 1 : -1), true);
        };
        var detachKey = function () {
          if (global.LessonFocusReader === readerApi) global.LessonFocusReader = null;
          if (document.removeEventListener) document.removeEventListener('keydown', onKey);
        };
        document.addEventListener('keydown', onKey);
        activeFocusKeyCleanup = detachKey;
      }
      headSlot.appendChild(h2('div.lesson-read-mode-switch', { role: 'group', 'aria-label': '推导阅读模式' }, [btnAll, btnFocus]));
      barSlot.appendChild(focusBar);
      if (readFocusPref()) setMode(true, false);
    }
    function part2() {
      var secs = arr(L.sections);
      var headRow = h2('div.lesson-part-head', [
        h2('h2', { text: '二、核心原理与深度推导' })
      ]);
      var barSlot = h2('div.lesson-focus-bar-slot');
      var partNode = h2('section.lesson-part.lesson-part-derivation', [
        headRow,
        secs.length ? secs.map(section) : rich('本课暂无分节推导。', 'hint'),
        distinctionsBox(L.distinctions, true, false),
        barSlot
      ]);
      if (secs.length) attachFocusReading(partNode, headRow, barSlot);
      return partNode;
    }
    function part3() {
      var exs = arr(L.examples);
      var masked = !!(global.Store && Store.get && Store.get().ui && Store.get().ui.exampleSelfTest === true);
      var secNode = null;
      var maskBtn = exs.length ? h2('button.lesson-example-mask-btn' + (masked ? '.is-active' : ''), {
        type: 'button',
        'aria-pressed': masked ? 'true' : 'false',
        title: '开启后先遮住解析与答案，逼自己独立想 10 秒再逐步展开',
        text: masked ? '✓ 遮盖解析自测中' : '遮盖解析自测',
        onclick: function () {
          masked = !masked;
          if (global.Store && Store.get) {
            var ui = Store.get().ui || (Store.get().ui = {});
            ui.exampleSelfTest = masked;
            if (typeof Store.save === 'function') Store.save(true);
          }
          maskBtn.setAttribute('aria-pressed', masked ? 'true' : 'false');
          maskBtn.classList.toggle('is-active', masked);
          maskBtn.textContent = masked ? '✓ 遮盖解析自测中' : '遮盖解析自测';
          if (secNode && secNode.classList) {
            secNode.classList.toggle('is-example-masked', masked);
            if (masked && secNode.querySelectorAll) {
              var cards = secNode.querySelectorAll('.lesson-example[data-ex-reveal]');
              for (var ci = 0; ci < cards.length; ci++) cards[ci].removeAttribute('data-ex-reveal');
            }
          }
          notifyUnifiedOverlaySync();
        }
      }) : null;
      var exNodes = exs.length ? exs.map(function (ex, i) { return example(ex, i, exs.length); }) : [];
      var exTocNode = null;
      if (exs.length >= 3) {
        var tocParts = [h2('span.lesson-ex-toc-label', { text: '例题速跳' })];
        for (var ti = 0; ti < exs.length; ti++) {
          (function (exIdx) {
            var exObj = exs[exIdx];
            var rawTitle = exObj && has(exObj.title) ? stripStars(exObj.title) : '';
            var shortTitle = rawTitle ? (rawTitle.length > 16 ? rawTitle.slice(0, 16) + '…' : rawTitle) : ('例 ' + (exIdx + 1));
            var linkText = rawTitle ? ('例 ' + (exIdx + 1) + ' ' + shortTitle) : ('例 ' + (exIdx + 1));
            if (exIdx > 0) tocParts.push(h2('span.lesson-ex-toc-sep', { text: '·', 'aria-hidden': 'true' }));
            tocParts.push(h2('button.lesson-ex-toc-link', {
              type: 'button',
              title: rawTitle || ('跳至例题 ' + (exIdx + 1)),
              text: linkText,
              onclick: function () {
                var targetEl = exNodes[exIdx];
                if (targetEl && typeof targetEl.scrollIntoView === 'function') {
                  try { targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
                  catch (e) { targetEl.scrollIntoView(); }
                }
              }
            }));
          })(ti);
        }
        exTocNode = h2('nav.lesson-ex-toc', { 'aria-label': '典型例题轻目录' }, tocParts);
      }
      secNode = h2('section.lesson-part.lesson-part-examples' + (masked ? '.is-example-masked' : ''), [
        h2('div.lesson-part-head', [
          h2('h2', { text: '三、典型例题完整拆解' }),
          maskBtn
        ]),
        exTocNode,
        exNodes.length ? exNodes : rich('本课暂无典型例题。', 'hint')
      ]);
      return secNode;
    }
    function tipsBox(tips) {
      var rows = arr(tips).filter(function (row) {
        return row && typeof row === 'object' && has(row.title) && has(row.body);
      });
      if (!rows.length) return null;
      return h2('div.lesson-tips-card', [
        h2('div.lesson-tips-head', [
          h2('h3', { text: '实用技巧与速查' }),
          h2('span.lesson-tips-tag', { text: '速算 · 速判 · 考场口诀' })
        ]),
        h2('div.lesson-tips-list', rows.map(function (row) {
          var tipTitle = h2('h4.lesson-tip-title');
          appendRichInline(tipTitle, stripStars(row.title));
          return h2('article.lesson-tip-item', [
            tipTitle,
            h2('div.lesson-tip-body', body(row.body))
          ]);
        }))
      ]);
    }
    function part4() {
      var hasTips = arr(L.tips).some(function (row) { return row && typeof row === 'object' && has(row.title) && has(row.body); });
      return h2('section.lesson-part', [
        h2('h2', { text: hasTips ? '四、本课小结、实用技巧与高频易错' : '四、本课小结与高频易错清单' }),
        arr(L.summary).length ? h2('div.lesson-summary', [
          h2('h3', { text: '本课小结' }), titleList('', L.summary)
        ]) : null,
        tipsBox(L.tips),
        arr(L.pitfalls).length ? h2('div.lesson-pitfalls', [
          h2('h3', { text: '高频易错清单' }), titleList('', L.pitfalls)
        ]) : null
      ]);
    }
    function practiceBridge(textValue) {
      return h2('div.lesson-practice-bridge', [
        h2('span.lesson-bridge-dot', { 'aria-hidden': 'true' }),
        h2('span.lesson-bridge-text', { text: textValue })
      ]);
    }
    function part5() {
      return h2('section.lesson-part', [
        h2('h2', { text: '五、随堂练习与分步解析' }),
        renderPractice()
      ]);
    }
    function renderChineseReadingMaterial(rm, onBackToLecture) {
      if (!rm || !has(rm.title) || !arr(rm.paragraphs).length) return null;
      var paraNodes = arr(rm.paragraphs).filter(has).map(function (para, pIdx) {
        var pNode = h2('p.chinese-rm-para', { 'data-para-no': String(pIdx + 1) });
        appendRichInline(pNode, para);
        return pNode;
      });
      var noteRows = arr(rm.notes).filter(has);
      var notesBox = noteRows.length ? h2('div.chinese-rm-notes', [
        h2('span.chinese-rm-notes-head', { text: '注释' }),
        h2('ol.chinese-rm-notes-list', noteRows.map(function (nt) {
          var li = h2('li');
          appendRichInline(li, stripStars(nt));
          return li;
        }))
      ]) : null;
      var guideNode = null;
      if (has(rm.guide)) {
        guideNode = h2('p.chinese-rm-guide');
        appendRichInline(guideNode, stripStars(rm.guide));
      }
      var metaParts = [];
      if (has(rm.tag)) metaParts.push(stripStars(rm.tag));
      if (has(rm.source)) metaParts.push(stripStars(rm.source));
      return h2('section.chinese-rm-card', [
        metaParts.length ? h2('p.chinese-rm-kicker', { text: metaParts.join(' · ') }) : null,
        h2('h2.chinese-rm-title', { text: stripStars(rm.title) }),
        guideNode,
        h2('div.chinese-rm-paragraphs', paraNodes),
        notesBox,
        typeof onBackToLecture === 'function' ? h2('div.chinese-rm-foot', [
          h2('button.chinese-rm-back-link', {
            type: 'button',
            text: '← 回看精讲与例题',
            onclick: onBackToLecture
          })
        ]) : null
      ]);
    }
    function buildChineseDualClassroom(isReviewMode, leftMainNodes, rightPracticeNode, dualOpts) {
      cleanupReadingChrome();
      var confObj = dualOpts || {};
      var rm = L && L.reading_material;
      var hasMaterial = !!(rm && has(rm.title) && arr(rm.paragraphs).length);
      var kidKey = String((L && L.id) || 'chinese');
      var curTab = (!isReviewMode && hasMaterial && _chineseDualTabByLesson[kidKey] === 'material') ? 'material' : 'lecture';

      var leftBody, rightBody, tabBtnLecture = null, tabBtnMaterial = null, panelLecture = null, panelMaterial = null, peekBtn = null;
      function syncDualOverlays() {
        if (global.InkSession && typeof InkSession.emit === 'function') {
          try { InkSession.emit('layout-sync', { reason: 'split-scroll' }); } catch (e0) {}
        } else if (global.PageAnnotator && typeof PageAnnotator.syncLayout === 'function') {
          try { PageAnnotator.syncLayout({ fast: true }); } catch (e1) {}
        } else if (global.Scratchpad && typeof Scratchpad.syncAnnotLayout === 'function') {
          try { Scratchpad.syncAnnotLayout(); } catch (e) {}
        }
        if (global.DoubtAnnotator && typeof DoubtAnnotator.scheduleRenderPins === 'function') {
          try { DoubtAnnotator.scheduleRenderPins(); } catch (e2) {}
        }
      }
      function syncTabUi(resetLeftScroll) {
        if (!panelLecture || !panelMaterial) return;
        var isMat = curTab === 'material';
        panelLecture.hidden = isMat;
        if (isMat) panelLecture.setAttribute('hidden', 'hidden');
        else panelLecture.removeAttribute('hidden');
        panelMaterial.hidden = !isMat;
        if (!isMat) panelMaterial.setAttribute('hidden', 'hidden');
        else panelMaterial.removeAttribute('hidden');
        if (tabBtnLecture) {
          tabBtnLecture.classList.toggle('is-active', !isMat);
          tabBtnLecture.setAttribute('aria-selected', !isMat ? 'true' : 'false');
        }
        if (tabBtnMaterial) {
          tabBtnMaterial.classList.toggle('is-active', isMat);
          tabBtnMaterial.setAttribute('aria-selected', isMat ? 'true' : 'false');
        }
        if (peekBtn) {
          peekBtn.textContent = isMat ? '看精讲' : '对照选段';
        }
        if (resetLeftScroll && leftBody) {
          leftBody.scrollTop = 0;
          if (_chineseDualScroll[kidKey]) _chineseDualScroll[kidKey].left = 0;
        }
        if (panelLecture.isConnected) syncDualOverlays();
      }
      function setLeftTab(nextTab, resetScroll) {
        curTab = nextTab === 'material' && hasMaterial ? 'material' : 'lecture';
        _chineseDualTabByLesson[kidKey] = curTab;
        syncTabUi(resetScroll);
      }

      var leftTopBar;
      var leftBodyChildren = [];
      if (!isReviewMode && hasMaterial) {
        tabBtnLecture = h2('button.chinese-dual-tab', {
          type: 'button',
          role: 'tab',
          'data-dual-tab': 'lecture',
          'aria-selected': curTab === 'lecture' ? 'true' : 'false',
          text: '精讲与例题',
          onclick: function () { setLeftTab('lecture', true); }
        });
        tabBtnMaterial = h2('button.chinese-dual-tab', {
          type: 'button',
          role: 'tab',
          'data-dual-tab': 'material',
          'aria-selected': curTab === 'material' ? 'true' : 'false',
          text: '实战选段',
          onclick: function () { setLeftTab('material', true); }
        });
        leftTopBar = h2('div.chinese-dual-left-bar', [
          h2('div.chinese-dual-tabs', { role: 'tablist', 'aria-label': '语文阅读区内容切换' }, [
            tabBtnLecture,
            tabBtnMaterial
          ]),
          has(rm.tag) ? h2('span.chinese-dual-left-meta', { text: stripStars(rm.tag) }) : null
        ]);
        panelLecture = h2('div.chinese-dual-panel', { 'data-dual-panel': 'lecture' }, leftMainNodes.concat([
          h2('div.chinese-dual-switch-card', [
            h2('span.chinese-dual-switch-text', { text: '方法看完了？切到左侧实战选段，对照完成右侧练习' }),
            h2('button.chinese-dual-switch-btn', {
              type: 'button',
              text: '打开实战选段 →',
              onclick: function () { setLeftTab('material', true); }
            })
          ])
        ]));
        panelMaterial = h2('div.chinese-dual-panel', { 'data-dual-panel': 'material' }, [
          renderChineseReadingMaterial(rm, function () { setLeftTab('lecture', true); })
        ]);
        leftBodyChildren.push(panelLecture, panelMaterial);
      } else {
        leftTopBar = h2('div.chinese-dual-left-bar', [
          h2('span.chinese-dual-pane-title', { text: isReviewMode ? '复习讲义' : '精讲与例题' }),
          h2('span.chinese-dual-left-meta', { text: isReviewMode ? '对照选段作答' : '对照方法完成右侧练习' })
        ]);
        leftBodyChildren.push(h2('div.chinese-dual-panel', leftMainNodes));
      }

      leftBody = h2('div.chinese-dual-left-body', leftBodyChildren);
      var leftPane = h2('div.chinese-dual-left', [leftTopBar, leftBody]);

      if (!isReviewMode && hasMaterial) {
        peekBtn = h2('button.chinese-dual-peek-btn', {
          type: 'button',
          text: curTab === 'material' ? '看精讲' : '对照选段',
          onclick: function () {
            setLeftTab(curTab === 'material' ? 'lecture' : 'material', true);
          }
        });
      }

      var qStatusList = Array.isArray(confObj.questionStatuses) ? confObj.questionStatuses : [];
      var doneCnt = typeof confObj.doneCount === 'number' ? confObj.doneCount : 0;
      var totalCnt = typeof confObj.totalCount === 'number' ? confObj.totalCount : qStatusList.length;
      var pctCnt = totalCnt > 0 ? Math.min(100, Math.round(doneCnt / totalCnt * 100)) : 0;

      var qJumpNav = qStatusList.length ? h2('nav.chinese-q-nav', { 'aria-label': '快速跳转到指定题号' }, qStatusList.map(function (st, idx) {
        var dotCls = 'button.chinese-q-dot' + (st.state ? ('.is-' + st.state) : '');
        return h2(dotCls, {
          type: 'button',
          title: '第 ' + (idx + 1) + ' 题',
          text: String(idx + 1),
          onclick: function () {
            if (typeof confObj.onJumpToQuestion === 'function') {
              confObj.onJumpToQuestion(st.id);
            }
            if (!rightBody || !rightBody.querySelector) return;
            var targetQ = rightBody.querySelector('[data-question-id="' + st.id + '"]');
            if (targetQ && typeof targetQ.scrollIntoView === 'function') {
              try { targetQ.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
              catch (e) { targetQ.scrollIntoView(); }
            }
          }
        });
      })) : null;

      var rightBar = h2('div.chinese-dual-right-bar', [
        h2('div.chinese-dual-right-prog', [
          h2('span.chinese-dual-pane-title', {
            text: isReviewMode ? (confObj.retryCount > 0 ? '巩固重测' : '换题检验') : '随堂实战'
          }),
          totalCnt > 0 ? h2('span.chinese-dual-prog-track', { 'aria-hidden': 'true' }, [
            h2('i.chinese-dual-prog-fill', { style: { width: pctCnt + '%' } })
          ]) : null,
          totalCnt > 0 ? h2('span.chinese-dual-prog-num', { text: doneCnt + '/' + totalCnt }) : null
        ]),
        qJumpNav,
        peekBtn ? h2('div.chinese-dual-right-tools', [peekBtn]) : null
      ]);

      rightBody = h2('div.chinese-dual-right-body', [
        rightPracticeNode,
        confObj.finishFooter ? h2('div.chinese-dual-finish-wrap', Array.isArray(confObj.finishFooter) ? confObj.finishFooter : [confObj.finishFooter]) : null
      ]);

      var rightPane = h2('div.chinese-dual-right', [rightBar, rightBody]);

      var shellEl = h2('article.unified-lesson-player.chinese-dual-classroom.science-reading.course-section' + (isReviewMode ? '.unified-review-player' : ''), {
        'data-subject': 'chinese'
      });
      function applySplitPct(pct) {
        var clamped = Math.max(36, Math.min(66, Math.round(pct)));
        _chineseDualSplitPct = clamped;
        if (shellEl && shellEl.style && typeof shellEl.style.setProperty === 'function') {
          shellEl.style.setProperty('--chi-left-pct', clamped + '%');
        }
        if (shellEl && shellEl.isConnected) syncDualOverlays();
      }
      applySplitPct(_chineseDualSplitPct);

      var resizer = h2('div.chinese-dual-resizer', {
        role: 'separator',
        'aria-orientation': 'vertical',
        'aria-label': '拖动调整左右阅读与作答栏宽度',
        tabindex: '0',
        onkeydown: function (e) {
          if (!e) return;
          if (e.key === 'ArrowLeft') { e.preventDefault(); applySplitPct(_chineseDualSplitPct - 3); }
          else if (e.key === 'ArrowRight') { e.preventDefault(); applySplitPct(_chineseDualSplitPct + 3); }
        },
        onpointerdown: function (e) {
          if (!e || typeof global.addEventListener !== 'function') return;
          e.preventDefault();
          if (typeof _activeChineseResizerCleanup === 'function') {
            try { _activeChineseResizerCleanup(); } catch (err) {}
          }
          if (typeof document !== 'undefined' && document.body && document.body.classList) {
            document.body.classList.add('study-assist-resizing');
          }
          resizer.classList.add('is-dragging');
          function onMove(ev) {
            if (!shellEl.isConnected || !shellEl.getBoundingClientRect) { stopDrag(); return; }
            var rect = shellEl.getBoundingClientRect();
            if (!rect || rect.width < 320) return;
            var ratio = ((ev.clientX - rect.left) / rect.width) * 100;
            applySplitPct(ratio);
          }
          function stopDrag() {
            if (_activeChineseResizerCleanup === stopDrag) _activeChineseResizerCleanup = null;
            resizer.classList.remove('is-dragging');
            if (typeof document !== 'undefined' && document.body && document.body.classList) {
              document.body.classList.remove('study-assist-resizing');
            }
            if (global.removeEventListener) {
              global.removeEventListener('pointermove', onMove);
              global.removeEventListener('pointerup', stopDrag);
              global.removeEventListener('pointercancel', stopDrag);
            }
          }
          _activeChineseResizerCleanup = stopDrag;
          global.addEventListener('pointermove', onMove);
          global.addEventListener('pointerup', stopDrag);
          global.addEventListener('pointercancel', stopDrag);
        }
      }, [h2('span.chinese-dual-resizer-line', { 'aria-hidden': 'true' })]);

      shellEl.appendChild(leftPane);
      shellEl.appendChild(resizer);
      shellEl.appendChild(rightPane);
      syncTabUi(false);

      var dualScrollSyncRaf = 0;
      function scheduleSplitScrollSync() {
        if (dualScrollSyncRaf) return;
        var runSync = function () {
          dualScrollSyncRaf = 0;
          if (!shellEl || shellEl.isConnected === false) return;
          syncDualOverlays();
        };
        if (typeof global.requestAnimationFrame === 'function') {
          dualScrollSyncRaf = global.requestAnimationFrame(runSync);
        } else {
          runSync();
        }
      }
      if (leftBody.addEventListener) {
        leftBody.addEventListener('scroll', function () {
          _chineseDualScroll[kidKey] = _chineseDualScroll[kidKey] || { left: 0, right: 0 };
          _chineseDualScroll[kidKey].left = leftBody.scrollTop || 0;
          scheduleSplitScrollSync();
        }, { passive: true });
      }
      if (rightBody.addEventListener) {
        rightBody.addEventListener('scroll', function () {
          _chineseDualScroll[kidKey] = _chineseDualScroll[kidKey] || { left: 0, right: 0 };
          _chineseDualScroll[kidKey].right = rightBody.scrollTop || 0;
          scheduleSplitScrollSync();
        }, { passive: true });
      }
      var savedScroll = _chineseDualScroll[kidKey];
      if (savedScroll && typeof global.requestAnimationFrame === 'function') {
        global.requestAnimationFrame(function () {
          if (!shellEl.isConnected) return;
          if (savedScroll.left > 0) leftBody.scrollTop = savedScroll.left;
          if (savedScroll.right > 0) rightBody.scrollTop = savedScroll.right;
          syncDualOverlays();
        });
      }
      return shellEl;
    }
    if (opts && opts.mode === 'review') {
      cleanupReadingChrome();
      var roundNum = Number(opts.round) || 2;
      var prev = opts.prevSummary || null;
      var wrongItems = prev && Array.isArray(prev.wrongItems) ? prev.wrongItems : [];
      var reviewQs = Array.isArray(opts.questions) ? opts.questions : [];
      var retryIdSet = {};
      var retryQs = [];
      var freshQs = [];
      reviewQs.forEach(function (rq) {
        if (!rq) return;
        var rqId = rq.id || rq.question_id;
        if (rq.reviewSource === 'wrong-retry') {
          if (rqId && !retryIdSet[rqId]) {
            retryIdSet[rqId] = true;
            if (rq.replacedRetryFrom) retryIdSet[String(rq.replacedRetryFrom)] = true;
            retryQs.push(rq);
          }
        } else {
          freshQs.push(rq);
        }
      });
      var retryCount = retryQs.length;
      var fallbackWrongItems = wrongItems.filter(function (item) {
        return item && !retryIdSet[item.qid];
      });
      var reviewBrief = null;
      if (global.REVIEW_BRIEFS && REVIEW_BRIEFS.by_lesson && L && L.id) {
        var briefEntry = REVIEW_BRIEFS.by_lesson[L.id];
        if (briefEntry && briefEntry.rounds && briefEntry.rounds[String(roundNum)]) {
          reviewBrief = briefEntry.rounds[String(roundNum)];
        }
      }
      var respMap = (opts && opts.responses && typeof opts.responses === 'object') ? opts.responses : null;
      if (!respMap && L && L.id) {
        try {
          if (sid === 'english' && global.CourseContent && typeof CourseContent.context === 'function') {
            var enCtx = CourseContent.context('K:' + L.id);
            if (enCtx && Number(enCtx.round || 1) === roundNum) respMap = enCtx.responses || {};
          } else if (sid && global.SubjectLearning && typeof SubjectLearning.get === 'function') {
            var slApi = SubjectLearning.get(sid);
            var slCtx = slApi && typeof slApi.context === 'function' ? slApi.context(L.id) : null;
            if (slCtx && Number(slCtx.round || 1) === roundNum) respMap = slCtx.responses || {};
          }
        } catch (e) {}
      }
      respMap = respMap || {};
      function isAnsweredResp(resp) {
        return !!(resp && (resp.graded || resp.correct === true || resp.correct === false || resp.submittedAt || resp.at || resp.review));
      }
      var totalQ = reviewQs.length;
      var unansQ = typeof opts.unansweredCount === 'number' ? opts.unansweredCount : 0;
      var doneQ = Math.max(0, totalQ - unansQ);
      var pctQ = totalQ ? Math.min(100, Math.round(doneQ / totalQ * 100)) : 0;
      var briefLevel = reviewBrief && reviewBrief.level ? String(reviewBrief.level) : '';
      var hasPrevIssues = retryCount > 0 || fallbackWrongItems.length > 0 || (prev && prev.wrongCount > 0);
      // 课堂只读教学字段。错因标签、证据、疑惑编号和备课回执不参与渲染。
      var titleText = reviewBrief && has(reviewBrief.headline)
        ? stripStars(reviewBrief.headline)
        : (hasPrevIssues ? '复习重点' : '独立练习');
      var leadText = reviewBrief && has(reviewBrief.lead)
        ? stripStars(reviewBrief.lead)
        : (retryCount ? '先重做上次的 ' + retryCount + ' 道错题，提交后再看讲解。'
          : (fallbackWrongItems.length ? '先回看上次的解法，再独立做题。' : '先独立作答，再对照解析。'));
      var reminderRows = reviewBrief ? arr(reviewBrief.reminders).filter(has).slice(0, 3) : [];
      var doubtRows = reviewBrief ? arr(reviewBrief.doubts_addressed).filter(function (row) {
        return row && typeof row === 'object' && has(row.question) && has(row.answer);
      }) : [];
      var positionTitle = h2('h2');
      appendRichInline(positionTitle, '一、' + titleText);
      var doubtsBox = doubtRows.length ? h2('div.review-brief-doubts', doubtRows.map(function (row) {
        var qNode = h2('h3.review-doubt-q');
        appendRichInline(qNode, stripStars(row.question));
        return h2('article.review-doubt-item', [
          qNode,
          h2('div.review-doubt-layout', [
            h2('div.review-doubt-a', [renderStructuredBody(row.answer)]),
            figures(row.figures, false)
          ])
        ]);
      })) : null;

      // 跳转前先激活对应错题，避免定位到隐藏的下一张题面。只导航，不触发提交。
      function jumpToPractice() {
        var target = freshSectionEl;
        if (firstPendingRetryIdx >= 0 && activateRetryByQid) {
          activateRetryByQid(retryStates[firstPendingRetryIdx].qid);
          target = retryStageNode;
        } else if (freshSectionEl && freshSectionEl.querySelectorAll) {
          var fields = freshSectionEl.querySelectorAll('[data-question-id]');
          for (var j = 0; j < fields.length; j++) {
            if (!isAnsweredResp(respMap[fields[j].getAttribute('data-question-id')])) {
              target = fields[j];
              break;
            }
          }
        }
        if (target && typeof target.scrollIntoView === 'function') {
          target.setAttribute('tabindex', '-1');
          if (typeof target.focus === 'function') target.focus({ preventScroll: true });
          target.scrollIntoView({ block: 'start' });
        }
      }
      var headProgressNode = totalQ && sid !== 'chinese' ? h2('div.review-head-progress' + (doneQ >= totalQ ? '.is-complete' : ''), [
        h2('span.review-head-progress-num', { text: doneQ + ' / ' + totalQ + ' 题' }),
        h2('div.review-head-progress-track', { 'aria-hidden': 'true' }, [
          h2('i.review-head-progress-fill', { style: { width: pctQ + '%' } })
        ]),
        doneQ < totalQ ? h2('button.review-practice-jump', {
          type: 'button', text: doneQ ? '继续练习 ↓' : '去做题 ↓', onclick: jumpToPractice
        }) : null
      ]) : null;
      var partReviewPos = h2('section.lesson-part.lesson-review-positioning', [
        h2('div.lesson-part-head.review-pos-head', [positionTitle, headProgressNode]),
        rich(leadText, 'teaching-lead'),
        doubtsBox,
        reminderRows.length ? h2('ul.review-reminders-list', reminderRows.map(function (rem) {
          var li = h2('li.review-reminder-item');
          appendRichInline(li, rem);
          return li;
        })) : null
      ]);

      // 2A 知识点针对性重讲（仅 mastery_gap / mixed 且 sections 非空时渲染；slip_or_omission 绝不渲染长重讲）
      var briefValidSecs = (reviewBrief && briefLevel !== 'slip_or_omission')
        ? arr(reviewBrief.sections).filter(function (sec) {
            return sec && typeof sec === 'object' && has(sec.body);
          })
        : [];
      var briefTopFigs = (reviewBrief && briefLevel !== 'slip_or_omission') ? arr(reviewBrief.figures) : [];
      var needReteach = briefValidSecs.length > 0;
      var reteachNode = null;
      if (needReteach) {
        var briefSecNodes = briefValidSecs.map(function (sec, idx) {
          var secAllFigs = arr(sec.figures);
          var secStaticFigs = secAllFigs.filter(function (fig) { return !isPhysicsModelFig(fig); });
          var secModelFigs = secAllFigs.filter(isPhysicsModelFig);
          return h2('section.lesson-section.review-brief-section', [
            has(sec.title) ? h2('h3', { text: '2.' + (idx + 1) + ' ' + stripStars(sec.title) }) : null,
            renderStructuredBody(sec.body),
            figures(secStaticFigs, false),
            comparisonTable(sec.comparison, false),
            figures(secModelFigs, false)
          ]);
        });
        reteachNode = h2('div.review-reteach-block', [
          figures(briefTopFigs, false),
          briefSecNodes
        ]);
      }

      // 将 wrong-retry 错题与间隔实战题物理拆离（兼容 study() 的 renderQuestion 与英语/测试的 renderPractice）
      var isSteadyR3Plus = roundNum >= 3 && !hasPrevIssues;
      var retryNodesById = {};
      var freshBodyNode = null;
      if (typeof opts.renderQuestion === 'function') {
        retryQs.forEach(function (rq, ri) {
          var rqId = rq.id || rq.question_id;
          retryNodesById[rqId] = opts.renderQuestion(rq, ri + 1, { hideHints: true });
        });
        freshBodyNode = freshQs.length
          ? h2('div.lesson-practice.review-fresh-list', freshQs.map(function (fq, fi) {
              return opts.renderQuestion(fq, retryCount + fi + 1, { hideHints: isSteadyR3Plus });
            }))
          : null;
      } else {
        var rawPracticeNode = typeof renderPractice === 'function' ? renderPractice() : null;
        if (rawPracticeNode && rawPracticeNode.querySelectorAll) {
          var nestedBars = Array.from(rawPracticeNode.querySelectorAll('.lesson-practice-progress'));
          nestedBars.forEach(function (barEl) {
            if (barEl && barEl.parentNode) barEl.parentNode.removeChild(barEl);
          });
        }
        if (rawPracticeNode && rawPracticeNode.querySelector && retryCount > 0) {
          retryQs.forEach(function (rq) {
            var rqId = rq.id || rq.question_id;
            if (!rqId) return;
            var qEl = rawPracticeNode.querySelector('[data-question-id="' + rqId + '"]');
            if (qEl) {
              if (qEl.parentNode) qEl.parentNode.removeChild(qEl);
              retryNodesById[rqId] = qEl;
            }
          });
        }
        freshBodyNode = rawPracticeNode;
      }

      // 2B 错题逐题回炉（单步聚焦推进 · 做一题、讲一题）
      var walkthroughByQid = {};
      if (reviewBrief) {
        arr(reviewBrief.wrong_walkthroughs).forEach(function (wt) {
          if (wt && typeof wt === 'object' && has(wt.question_id) && (has(wt.last_mistake) || has(wt.key_move))) {
            walkthroughByQid[String(wt.question_id)] = wt;
          }
        });
      }
      var prevWrongByQid = {};
      wrongItems.forEach(function (item) {
        if (item && item.qid) prevWrongByQid[String(item.qid)] = item;
      });
      function buildWrongWalkthroughNode(rqId, resp, qObj) {
        var wt = walkthroughByQid[rqId] || (qObj && qObj.replacedRetryFrom ? walkthroughByQid[String(qObj.replacedRetryFrom)] : null) || null;
        if (wt) {
          return h2('div.review-wrong-walkthrough', { 'data-walkthrough-qid': rqId }, [
            h2('h4.review-walkthrough-head', { text: '解题回顾' }),
            has(wt.last_mistake) ? h2('div.review-walkthrough-row.is-mistake', [
              h2('strong.review-walkthrough-label', { text: '易错处' }),
              h2('div.review-walkthrough-body', [renderStructuredBody(wt.last_mistake)])
            ]) : null,
            has(wt.key_move) ? h2('div.review-walkthrough-row.is-keymove', [
              h2('strong.review-walkthrough-label', { text: '破题关键' }),
              h2('div.review-walkthrough-body', [renderStructuredBody(wt.key_move)])
            ]) : null,
            has(wt.takeaway) ? h2('div.review-walkthrough-row.is-takeaway', [
              h2('strong.review-walkthrough-label', { text: '下次检查' }),
              h2('div.review-walkthrough-body', [renderStructuredBody(wt.takeaway)])
            ]) : null
          ]);
        }
        var pw = prevWrongByQid[rqId] || (qObj && qObj.replacedRetryFrom ? prevWrongByQid[String(qObj.replacedRetryFrom)] : null) || null;
        return h2('div.review-wrong-walkthrough.is-fallback', { 'data-walkthrough-qid': rqId }, [
          h2('h4.review-walkthrough-head', { text: '两次作答对照' }),
          h2('div.review-walkthrough-compare', [
            h2('span.is-mine', { text: '上轮作答：' + (pw && pw.myAnswer ? pw.myAnswer : '未记录') }),
            h2('span.is-cur', { text: '本轮作答：' + (resp && resp.value ? resp.value : '已提交') }),
            pw && pw.standardAnswer ? h2('span.is-std', { text: '参考答案：' + pw.standardAnswer }) : null
          ])
        ]);
      }

      var hasPart2 = needReteach || retryCount > 0 || fallbackWrongItems.length > 0;
      var freshSectionEl = null;
      var activateRetryByQid = null;
      var retryStageNode = null;
      var pendingRetryCount = 0;
      var retryStates = retryQs.map(function (rq) {
        var rqId = rq.id || rq.question_id;
        var resp = respMap[rqId];
        var answered = isAnsweredResp(resp);
        if (!answered) pendingRetryCount += 1;
        var state = !answered ? 'pending' : (resp.correct === true ? 'correct' : (resp.correct === false ? 'wrong' : 'done'));
        return { q: rq, qid: rqId, resp: resp, answered: answered, state: state };
      });
      var allRetryDone = retryCount > 0 && pendingRetryCount === 0;
      var firstPendingRetryIdx = -1;
      for (var pri = 0; pri < retryStates.length; pri++) {
        if (!retryStates[pri].answered) { firstPendingRetryIdx = pri; break; }
      }

      if (retryCount > 0) {
        var retryFocusKey = String(sid || '') + ':' + String((L && L.id) || '') + ':' + String(roundNum);
        var savedStepIdx = _reviewRetryStepByKey[retryFocusKey];
        var activeRetryIdx = (typeof savedStepIdx === 'number' && savedStepIdx >= 0 && savedStepIdx < retryCount)
          ? savedStepIdx
          : (firstPendingRetryIdx >= 0 ? firstPendingRetryIdx : 0);
        _reviewRetryStepByKey[retryFocusKey] = activeRetryIdx;

        var stepperTitleEl = h2('span.review-retry-stepper-title', {
          text: '错题重做 · 第 ' + (activeRetryIdx + 1) + ' / ' + retryCount + ' 题'
        });
        var capsuleEls = [];
        var panelEls = [];
        var stepperEl = null;

        function capsuleLabel(idx, st, isCur) {
          if (st.state === 'correct') return '错题 ' + (idx + 1) + ' ✓';
          if (st.state === 'wrong') return '错题 ' + (idx + 1) + ' ✗';
          if (st.state === 'done') return '错题 ' + (idx + 1) + ' ✓';
          return '错题 ' + (idx + 1) + (isCur ? ' · 当前' : ' · 待做');
        }
        function setActiveRetryStep(nextIdx, doScroll) {
          if (nextIdx < 0) nextIdx = 0;
          if (nextIdx >= retryCount) nextIdx = retryCount - 1;
          activeRetryIdx = nextIdx;
          _reviewRetryStepByKey[retryFocusKey] = activeRetryIdx;
          stepperTitleEl.textContent = '错题重做 · 第 ' + (activeRetryIdx + 1) + ' / ' + retryCount + ' 题';
          for (var i = 0; i < retryCount; i++) {
            var isCur = i === activeRetryIdx;
            if (capsuleEls[i]) {
              if (capsuleEls[i].classList) capsuleEls[i].classList.toggle('is-active', isCur);
              capsuleEls[i].setAttribute('aria-current', isCur ? 'step' : 'false');
              capsuleEls[i].textContent = capsuleLabel(i, retryStates[i], isCur);
            }
            if (panelEls[i]) {
              setHiddenFlag(panelEls[i], !isCur);
            }
          }
          if (stepperEl && stepperEl.isConnected) notifyUnifiedOverlaySync();
          if (global.HandwritingPad && typeof HandwritingPad.redrawAllMounted === 'function') {
            var syncRetryHw = function () {
              try { HandwritingPad.redrawAllMounted(); } catch (e) {}
            };
            if (typeof global.requestAnimationFrame === 'function') {
              global.requestAnimationFrame(syncRetryHw);
            } else {
              syncRetryHw();
            }
          }
          if (doScroll && stepperEl && typeof stepperEl.scrollIntoView === 'function') {
            try { stepperEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
            catch (e) { stepperEl.scrollIntoView(); }
          }
        }
        activateRetryByQid = function (targetQid) {
          for (var qi = 0; qi < retryStates.length; qi++) {
            if (retryStates[qi].qid === targetQid) {
              setActiveRetryStep(qi, false);
              return true;
            }
          }
          return false;
        };

        for (var ri = 0; ri < retryCount; ri++) {
          (function (stepIdx) {
            var st = retryStates[stepIdx];
            var isCur = stepIdx === activeRetryIdx;
            var capBtn = h2('button.review-retry-capsule.is-' + st.state + (isCur ? '.is-active' : ''), {
              type: 'button',
              'data-retry-step': String(stepIdx),
              'data-retry-qid': st.qid,
              'aria-current': isCur ? 'step' : 'false',
              text: capsuleLabel(stepIdx, st, isCur),
              onclick: function () { setActiveRetryStep(stepIdx, false); }
            });
            capsuleEls.push(capBtn);

            var wtNode = st.answered ? buildWrongWalkthroughNode(st.qid, st.resp, st.q) : null;
            var footChildren = [];
            if (stepIdx < retryCount - 1) {
              footChildren.push(h2('button.btn' + (st.answered ? '.primary' : '') + '.review-retry-next-btn', {
                type: 'button',
                text: '下一道错题 →',
                onclick: function () { setActiveRetryStep(stepIdx + 1, true); }
              }));
            } else if (allRetryDone && freshQs.length) {
              footChildren.push(h2('button.btn.primary.review-retry-done-btn', {
                type: 'button',
                text: '进入间隔实战 ↓',
                onclick: function () {
                  if (freshSectionEl && typeof freshSectionEl.scrollIntoView === 'function') {
                    try { freshSectionEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
                    catch (e) { freshSectionEl.scrollIntoView(); }
                  }
                }
              }));
            } else if (st.answered && firstPendingRetryIdx >= 0) {
              footChildren.push(h2('button.btn.primary.review-retry-next-btn', {
                type: 'button',
                text: '继续做第 ' + (firstPendingRetryIdx + 1) + ' 道错题 →',
                onclick: function () { setActiveRetryStep(firstPendingRetryIdx, true); }
              }));
            }

            var panel = h2('div.review-retry-panel', {
              'data-retry-index': String(stepIdx),
              'data-retry-qid': st.qid
            }, [
              retryNodesById[st.qid] || null,
              wtNode,
              footChildren.length ? h2('div.review-retry-panel-foot', footChildren) : null
            ]);
            setHiddenFlag(panel, !isCur);
            panelEls.push(panel);
          })(ri);
        }

        stepperEl = h2('div.review-retry-stepper', [
          stepperTitleEl,
          h2('div.review-retry-capsules', { role: 'navigation', 'aria-label': '错题回炉切换' }, capsuleEls)
        ]);
        retryStageNode = h2('div.review-retry-stage', [
          retryCount > 1 ? stepperEl : null,
          h2('div.review-retry-panels', panelEls)
        ]);
      }

      var prevWrongCard = fallbackWrongItems.length ? h2('section.lesson-review-prev-wrong', [
        h2('div.lesson-review-prev-head', [
          h2('h3', { text: '上次的错题 · ' + fallbackWrongItems.length + ' 题' })
        ]),
        h2('div.lesson-review-prev-list', fallbackWrongItems.map(function (item, idx) {
          var explainNodes = [];
          if (item.solution) {
            var solNode = U && typeof U.renderSolutionNodes === 'function' ? U.renderSolutionNodes(item.solution) : null;
            explainNodes.push(solNode || body(formatStepText(item.solution)));
          }
          if (Array.isArray(item.analysis) && item.analysis.length) {
            explainNodes.push(h2('ol.worked-steps', item.analysis.map(function (st) {
              return buildAnalysisStepItem(h2, st, rich);
            })));
          }
          return h2('article.lesson-review-wrong-item', [
            h2('div.lesson-review-wrong-stem', [
              h2('span.lesson-review-wrong-num', { text: '上轮错题 ' + (idx + 1) }),
              has(item.stem) ? rich(item.stem) : null
            ]),
            h2('div.lesson-review-wrong-compare', [
              h2('span.is-mine', { text: '上次作答：' + (item.myAnswer || '未填写') }),
              item.standardAnswer ? h2('span.is-std', { text: '参考答案：' + item.standardAnswer }) : null
            ]),
            explainNodes.length ? detail('展开上次原解析', explainNodes) : null
          ]);
        }))
      ]) : null;

      var freshSoftTip = pendingRetryCount > 0
        ? h2('button.review-fresh-soft-tip', {
            type: 'button', text: '还有 ' + pendingRetryCount + ' 道错题未重做 ↑', onclick: jumpToPractice
          })
        : null;
      var freshSecTitle = hasPart2 ? '三、间隔实战检验' : '二、间隔实战检验';
      freshSectionEl = !freshQs.length && retryCount ? null : h2('section.lesson-part.lesson-review-practice.lesson-review-fresh', [
        h2('div.lesson-part-head.review-fresh-head', [
          h2('h2', { text: sid === 'chinese' ? '间隔实战检验' : freshSecTitle })
        ]),
        h2('div.review-practice-meta', [
          U.reviewEvidenceSummary ? U.reviewEvidenceSummary(freshQs) : null,
          freshSoftTip
        ]),
        freshBodyNode
      ]);

      if (sid === 'chinese') {
        var chineseReviewMaterial = (L.reading_material && has(L.reading_material.title) && arr(L.reading_material.paragraphs).length)
          ? h2('section.lesson-part.chinese-review-material', [
              renderChineseReadingMaterial(L.reading_material, null)
            ])
          : null;
        var chineseLeftNodes = [
          partReviewPos,
          needReteach ? h2('section.lesson-part.lesson-review-remediate', [
            h2('h2', { text: '二、知识点针对性重讲' }),
            reteachNode
          ]) : null,
          chineseReviewMaterial
        ].filter(Boolean);
        var chineseRightNode = h2('div.chinese-review-right-stack', [
          (retryStageNode || prevWrongCard) ? h2('section.lesson-part.lesson-review-remediate.is-chinese-right', [
            h2('h2', { text: '错题逐题回炉' }),
            retryStageNode,
            prevWrongCard
          ]) : null,
          freshSectionEl
        ]);
        return buildChineseDualClassroom(
          true,
          chineseLeftNodes,
          chineseRightNode,
          {
            retryCount: retryCount,
            finishFooter: opts && opts.finishFooter,
            doneCount: opts && opts.doneCount,
            totalCount: opts && opts.totalCount,
            questionStatuses: opts && opts.questionStatuses,
            onJumpToQuestion: activateRetryByQid
          }
        );
      }

      var partReviewRemediate = hasPart2 ? h2('section.lesson-part.lesson-review-remediate', [
        h2('h2', { text: needReteach ? '二、解题方法' : (retryCount ? '二、错题重做' : '二、错题回顾') }),
        reteachNode,
        retryStageNode,
        prevWrongCard
      ]) : null;

      return h2('article.unified-lesson-player.unified-review-player.science-reading.course-section', { 'data-subject': sid || '' }, [
        partReviewPos,
        partReviewRemediate,
        freshSectionEl
      ]);
    }
    if (sid === 'chinese') {
      return buildChineseDualClassroom(
        false,
        [part1(), part2(), part3(), part4()],
        renderPractice(),
        {
          finishFooter: opts && opts.finishFooter,
          doneCount: opts && opts.doneCount,
          totalCount: opts && opts.totalCount,
          questionStatuses: opts && opts.questionStatuses
        }
      );
    }
    var parts = [part1(), part2(), part3(), part4(), part5()];
    var articleEl = h2('article.unified-lesson-player.science-reading.course-section', { 'data-subject': sid || '' }, parts);
    attachReadingOutline(articleEl, parts);
    return articleEl;
  }

  function attachReadingOutline(articleEl, parts) {
    if (!articleEl || typeof document === 'undefined' || !document.body) return;
    /* 清理旧课遗留的阅读进度线、小节目录浮标与滚动/点击监听 */
    activeOutlineSync = null;
    if (typeof activeOutlineCleanup === 'function') {
      var prevOutline = activeOutlineCleanup;
      activeOutlineCleanup = null;
      try { prevOutline(); } catch (e) {}
    } else {
      var oldBar = document.getElementById && document.getElementById('lessonReadProgressBar');
      if (oldBar && oldBar.parentNode) oldBar.parentNode.removeChild(oldBar);
      var oldNav = document.getElementById && document.getElementById('lessonOutlineNav');
      if (oldNav && oldNav.parentNode) oldNav.parentNode.removeChild(oldNav);
    }

    var entries = [];
    for (var i = 0; i < parts.length; i++) {
      var pEl = parts[i];
      if (!pEl || !pEl.querySelector) continue;
      var h2El = pEl.querySelector('h2');
      if (h2El && h2El.textContent) {
        entries.push({ el: pEl, label: String(h2El.textContent).trim(), sub: false });
      }
      if (i === 1 && pEl.querySelectorAll) {
        var secs = pEl.querySelectorAll('.lesson-section');
        for (var j = 0; j < secs.length; j++) {
          var h3El = secs[j].querySelector && secs[j].querySelector('h3');
          if (h3El && h3El.textContent) {
            entries.push({ el: secs[j], label: String(h3El.textContent).trim(), sub: true });
          }
        }
        var distSec = pEl.querySelector && pEl.querySelector('.lesson-distinctions');
        if (distSec) {
          var dh3 = distSec.querySelector && distSec.querySelector('h3');
          entries.push({ el: distSec, label: (dh3 && dh3.textContent) ? String(dh3.textContent).trim() : '易混概念辨析', sub: true });
        }
      }
    }
    if (entries.length < 3) return;

    var fillEl = h('span.lesson-read-progress-fill', { style: { transform: 'scaleX(0)' } });
    var progressBar = h('div#lessonReadProgressBar.lesson-read-progress-bar', { 'aria-hidden': 'true' }, [fillEl]);

    var menuOpen = false;
    var labelEl = h('span.lesson-outline-label', { text: entries[0].label.slice(0, 14) });
    var pctEl = h('span.lesson-outline-pct', { text: '0%' });
    var menuList = h('div.lesson-outline-menu', { hidden: true });
    var itemBtns = entries.map(function (ent) {
      var b = h('button.lesson-outline-item' + (ent.sub ? '.is-sub' : ''), {
        type: 'button',
        text: ent.label,
        onclick: function () {
          menuOpen = false;
          menuList.hidden = true;
          if (menuList.setAttribute) menuList.setAttribute('hidden', '');
          toggleBtn.setAttribute('aria-expanded', 'false');
          if (ent.el && typeof ent.el.scrollIntoView === 'function') {
            try { ent.el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
            catch (e) { ent.el.scrollIntoView(); }
          }
        }
      });
      menuList.appendChild(b);
      return b;
    });

    var toggleBtn = h('button.lesson-outline-pill', {
      type: 'button',
      'aria-expanded': 'false',
      'aria-label': '展开本课章节目录',
      onclick: function () {
        menuOpen = !menuOpen;
        menuList.hidden = !menuOpen;
        if (menuOpen && menuList.removeAttribute) menuList.removeAttribute('hidden');
        else if (!menuOpen && menuList.setAttribute) menuList.setAttribute('hidden', '');
        toggleBtn.setAttribute('aria-expanded', menuOpen ? 'true' : 'false');
      }
    }, [
      h('span.lesson-outline-dot', { 'aria-hidden': 'true' }),
      labelEl,
      pctEl
    ]);

    var navWrap = h('div#lessonOutlineNav.lesson-outline-nav', [menuList, toggleBtn]);
    document.body.appendChild(progressBar);
    document.body.appendChild(navWrap);

    var rafId = 0, cachedTopbar = null, resizeObs = null, lastTop = '', lastLeft = '', lastPct = -1, lastScaleStr = '', lastActiveIdx = -1;
    var metricsValid = false, cachedArticleTop = 0, cachedArticleHeight = 0, cachedEntryTops = [], cachedInFocus = null;
    function readWinScrollY() {
      if (typeof global.scrollY === 'number' && isFinite(global.scrollY)) return global.scrollY;
      if (typeof global.pageYOffset === 'number' && isFinite(global.pageYOffset)) return global.pageYOffset;
      var de = document && document.documentElement;
      return (de && typeof de.scrollTop === 'number') ? de.scrollTop : 0;
    }
    function measureGeometry() {
      if (!articleEl.isConnected) return false;
      var sy = readWinScrollY();
      var inFocus = !!(document.body && document.body.classList && document.body.classList.contains('focus-mode-active'));
      cachedInFocus = inFocus;
      var tr = null;
      if (!inFocus) {
        if ((!cachedTopbar || cachedTopbar.isConnected === false) && document.querySelector) cachedTopbar = document.querySelector('.topbar');
        tr = cachedTopbar && cachedTopbar.getBoundingClientRect ? cachedTopbar.getBoundingClientRect() : null;
      }
      var rect = articleEl.getBoundingClientRect ? articleEl.getBoundingClientRect() : null;
      cachedArticleTop = rect ? (rect.top + sy) : 0;
      cachedArticleHeight = rect ? rect.height : 0;
      cachedEntryTops = entries.map(function (ent) {
        var er = ent.el && ent.el.getBoundingClientRect ? ent.el.getBoundingClientRect() : null;
        return er ? (er.top + sy) : Infinity;
      });
      metricsValid = true;
      var nextTop = inFocus ? '0px' : ((tr && tr.bottom > 0 ? Math.round(tr.bottom) : 0) + 'px');
      var nextLeft = inFocus ? '0px' : ((tr && tr.left >= 0 ? Math.round(tr.left) : 0) + 'px');
      if (nextTop !== lastTop) { progressBar.style.top = nextTop; lastTop = nextTop; }
      if (nextLeft !== lastLeft) { progressBar.style.left = nextLeft; lastLeft = nextLeft; }
      return true;
    }
    function cleanup() {
      if (activeOutlineCleanup === cleanup) activeOutlineCleanup = null;
      if (activeOutlineSync === syncNow) activeOutlineSync = null;
      cachedTopbar = null;
      if (resizeObs) { try { resizeObs.disconnect(); } catch (e) {} resizeObs = null; }
      if (rafId && typeof global.cancelAnimationFrame === 'function') { try { global.cancelAnimationFrame(rafId); } catch (e) {} rafId = 0; }
      if (progressBar.parentNode) progressBar.parentNode.removeChild(progressBar);
      if (navWrap.parentNode) navWrap.parentNode.removeChild(navWrap);
      if (global.removeEventListener) { global.removeEventListener('scroll', onScroll); global.removeEventListener('resize', onResize); }
      if (document.removeEventListener) document.removeEventListener('click', onDocClick);
    }
    activeOutlineCleanup = cleanup;
    function update(forceMeasure) {
      rafId = 0;
      if (!articleEl.isConnected) { cleanup(); return; }
      var inFocusNow = !!(document.body && document.body.classList && document.body.classList.contains('focus-mode-active'));
      if (forceMeasure || !metricsValid || cachedInFocus !== inFocusNow) measureGeometry();
      var sy = readWinScrollY(), vh = global.innerHeight || 800, activeIdx = 0, thresholdY = sy + 140;
      for (var k = 0; k < cachedEntryTops.length; k++) {
        if (cachedEntryTops[k] <= thresholdY) activeIdx = k; else break;
      }
      if (cachedArticleHeight > 100) {
        var maxScroll = Math.max(1, cachedArticleHeight - vh * 0.65);
        var ratio = Math.max(0, Math.min(1, Math.max(0, sy - cachedArticleTop + 80) / maxScroll));
        var scaleStr = 'scaleX(' + (Math.round(ratio * 1000) / 1000) + ')';
        if (scaleStr !== lastScaleStr) { fillEl.style.transform = scaleStr; lastScaleStr = scaleStr; }
        var pct = Math.max(0, Math.min(100, Math.round(ratio * 100)));
        if (pct !== lastPct) { pctEl.textContent = pct + '%'; lastPct = pct; }
      }
      if (activeIdx !== lastActiveIdx) {
        var curLabel = entries[activeIdx].label;
        labelEl.textContent = curLabel.length > 14 ? (curLabel.slice(0, 14) + '…') : curLabel;
        for (var b = 0; b < itemBtns.length; b++) if (itemBtns[b].classList) itemBtns[b].classList.toggle('is-active', b === activeIdx);
        lastActiveIdx = activeIdx;
      }
    }
    function schedule(forceMeasure) {
      if (!articleEl.isConnected) { cleanup(); return; }
      if (forceMeasure) metricsValid = false;
      if (typeof global.requestAnimationFrame === 'function') {
        if (!rafId) rafId = global.requestAnimationFrame(function () { update(false); });
      } else { update(!!forceMeasure); }
    }
    function onScroll() { schedule(false); }
    function onResize() { schedule(true); }
    function onDocClick(e) {
      if (!articleEl.isConnected) { cleanup(); return; }
      if (menuOpen && e && e.target && navWrap.contains && !navWrap.contains(e.target)) {
        menuOpen = false; menuList.hidden = true;
        if (menuList.setAttribute) menuList.setAttribute('hidden', '');
        toggleBtn.setAttribute('aria-expanded', 'false');
      }
    }
    if (global.addEventListener) { global.addEventListener('scroll', onScroll, { passive: true }); global.addEventListener('resize', onResize, { passive: true }); }
    if (typeof global.ResizeObserver === 'function') { try { resizeObs = new global.ResizeObserver(function () { metricsValid = false; }); resizeObs.observe(articleEl); } catch (e) {} }
    if (document.addEventListener) document.addEventListener('click', onDocClick);
    function syncNow() {
      metricsValid = false;
      if (rafId && typeof global.cancelAnimationFrame === 'function') { try { global.cancelAnimationFrame(rafId); } catch (e) {} rafId = 0; }
      update(true);
    }
    activeOutlineSync = syncNow;
    if (typeof global.requestAnimationFrame === 'function') rafId = global.requestAnimationFrame(function () { update(true); });
  }
  function syncReadingChrome() {
    if (typeof activeOutlineSync === 'function') {
      try { activeOutlineSync(); } catch (e) {}
    }
  }
  function unifiedReviewPlayer(sid, lesson, opts) {
    var conf = Object.assign({}, opts || {}, { mode: 'review' });
    return unifiedPlayer(sid, lesson, conf.renderPractice || function () { return null; }, conf);
  }
  // BEGIN GENERATED BIOLOGY REQUIRED INVENTORY
  var biologyRequiredIds = ["BIO-CELL-0012","BIO-CELL-0013","BIO-CELL-0014","BIO-CELL-0015","BIO-CELL-0017","BIO-CELL-0018","BIO-CELL-0019","BIO-CELL-0020","BIO-CELL-0016","BIO-CELL-0021","BIO-ECO-0009","BIO-ECO-0010","BIO-ECO-0011","BIO-ECO-0013","BIO-ECO-0014","BIO-ECO-0015","BIO-ECO-0016","BIO-ECO-0017","BIO-ECO-0018","BIO-ECO-0019","BIO-ECO-0020","BIO-ECO-0021","BIO-ECO-0022","BIO-TECH-0001","BIO-TECH-0002","BIO-TECH-0003","BIO-TECH-0004","BIO-TECH-0005","BIO-TECH-0006","BIO-TECH-0008","BIO-TECH-0009","BIO-TECH-0010","BIO-TECH-0011","BIO-TECH-0012","BIO-TECH-0013","BIO-TECH-0014","BIO-TECH-0015","BIO-TECH-0016","BIO-TECH-0017","BIO-TECH-0018","BIO-TECH-0019","BIO-TECH-0021","BIO-TECH-0022","BIO-TECH-0023","BIO-TECH-0024","BIO-TECH-0025","BIO-TECH-0026","BIO-TECH-0027","BIO-TECH-0028","BIO-EXPT-0001","BIO-EXPT-0002","BIO-EXPT-0003","BIO-EXPT-0004","BIO-EXPT-0005","BIO-EXPT-0006","BIO-EXPT-0008","BIO-EXPT-0009","BIO-EXPT-0010","BIO-EXPT-0011","BIO-EXPT-0012","BIO-EXPT-0013","BIO-EXPT-0014","BIO-EXPT-0015","BIO-EXPT-0016"];
  // END GENERATED BIOLOGY REQUIRED INVENTORY
  function biologyPackageReady(sid, id) {
      var required = sid === 'biology' && biologyRequiredIds.indexOf(id) >= 0;
      return !required || !!(global.ContentPackages && typeof ContentPackages.biologyValid === 'function' && ContentPackages.biologyValid(id));
    }
  function reading(api, id, card, act, current, stage) {
    var c = api.context(id), round = c.round, guides = global.SCIENCE_GUIDES && SCIENCE_GUIDES.guides, g = guides && guides[id];
    if (g && g.subject !== api.subject) g = null;
    if (!biologyPackageReady(api.subject, id)) return p('课程包版本不一致，讲解暂未显示。请重新加载后再试。', 'hint');
    var guideSignature = JSON.stringify(g), cardSignature = JSON.stringify(card);
    function guideCurrent() { return current() && biologyPackageReady(api.subject, id) && JSON.stringify((global.SCIENCE_GUIDES && SCIENCE_GUIDES.guides || {})[id]) === guideSignature && (!g || !g.persist_source_concepts || JSON.stringify(Subjects.card(api.subject, id)) === cardSignature); }
    function originalConcept() {
      var hasCond = (card.conditions || []).length > 0;
      var hasNeg = (card.negatives || []).length || (card.typicalErrors || []).length;
      return [p(card.what, 'teaching-lead'), card.why ? p(card.why, 'concept-why') : null,
        goalList(card.rules || []), card.formula ? p(card.formula, 'formula-box') : null,
        hasCond || hasNeg ? h('section.concept-prereq-card', [
          hasCond ? h('div.prereq-col', [h('h4.science-subhead', { text: '核心适用条件' }), goalList(card.conditions || [])]) : null,
          hasNeg ? h('div.prereq-col', [h('h4.science-subhead', { text: '适用边界与前提' }), goalList(card.negatives || []), goalList(card.typicalErrors || [])]) : null
        ]) : null];
    }
    function conceptSupport() {
      var reviewParts = (g.concept_review || []).map(function (part) {
        var paragraphs = (part.body || '').split(/\n\n+/).filter(Boolean);
        var contentNodes = paragraphs.map(function (para) {
          para = para.trim();
          if (/^【.+?】/.test(para)) {
            var m = para.match(/^(【.+?】)[:：]?\s*([\s\S]*)$/);
            if (m) {
              return h('div.concept-focus-card', [
                h('h5.concept-focus-title', { text: m[1] }),
                m[2] ? p(m[2], 'concept-focus-body') : null
              ]);
            }
          }
          return p(para);
        });
        return h('section.concept-block', [h('h4.concept-chapter-title', { text: part.title })].concat(contentNodes));
      });
      return h('div', [
        g.persist_source_concepts ? originalConcept() : null,
        reviewParts,
        !(g.concept_review || []).length && (g.recap || []).length ? goalList(g.recap) : null,
        g.show_recap && (g.concept_review || []).length && (g.recap || []).length ? h('section.concept-recap', [h('h4.science-subhead', { text: '核心要点归纳' }), goalList(g.recap)]) : null,
        (g.pitfalls || []).length ? h('section.teaching-callout.caution', [h('h4.science-subhead', { text: '易错概念辨析' }), goalList(g.pitfalls)]) : null,
        (g.scope || []).length ? h('details.science-audit-scope', { style: { display: 'none' } }, [h('summary', { text: '本课深入讲解的范围' }), goalList(g.scope)]) : null]);
    }
    function diagramSupport() {
      if (!g.diagram || !global.TeachingUI) return null;
      var data = Object.assign({}, g.diagram);
      // Per-example solution figures appear beside their own derivation; retain
      // the full textual explanation here without repeating the solution gallery.
      if (data.visual && /-gallery$/.test(data.visual.kind || '')) delete data.visual;
      var hasNodes = Array.isArray(data.nodes) && data.nodes.length > 0;
      var hasVisual = !!data.visual;
      var hasPoints = data.kind === 'velocity-time' && Array.isArray(data.points) && data.points.length > 1;
      if (!hasVisual && !hasPoints && !hasNodes && !data.svg) return null;
      return TeachingUI.diagram(data);
    }
    if (stage === 'concepts') {
      var support = null;
      if (g && api.guideUsesScopedReferences(id)) {
        support = h('div.science-deep-support', [
          reference(api, id, round, api.guideRegionQuestions(id, 'concept'), 'guide-concept:' + id, '展开深入概念讲解', conceptSupport,
            guideCurrent, function () { return api.exposeGuideRegion(id, 'concept', round); }, true),
          reference(api, id, round, api.guideRegionQuestions(id, 'diagram'), 'guide-diagram:' + id, '展开条件图解', diagramSupport,
            guideCurrent, function () { return api.exposeGuideRegion(id, 'diagram', round); }, true)]);
      } else if (g && api.guideNeedsReference(id)) {
        support = reference(api, id, round, api.guideQuestions(id), 'guide-support:' + id, '展开深入讲解与图解',
          function () { return [conceptSupport(), diagramSupport()]; }, guideCurrent, function () { return api.exposeGuide(id, round); }, true);
      } else if (g) support = h('div.science-deep-support', [conceptSupport(), diagramSupport()]);
      return h('article.science-reading.course-section', [
        h('h3', { text: '01 讲明白' }), g && g.persist_source_concepts ? null : originalConcept(),
        support]);
    }
    var examples = api.courseExamples(id), item = api.selectedExample(id);
    if (!c.teaching.exampleKey && item && (!item.example.steps || !item.example.steps.length)) {
      var richIndex = examples.findIndex(function (row) { return row.example.steps && row.example.steps.length; });
      if (richIndex >= 0) item = examples[richIndex];
    }
    var index = item ? examples.findIndex(function (row) { return row.identity === item.identity; }) : 0;
    if (!item) return p('本课暂无完整示范，请先核对概念与适用条件。');
    function questionFigure() { return (item.example.biology_question_diagram && global.TeachingDiagrams ? TeachingDiagrams.render(item.example.biology_question_diagram) : null) || (global.SolidGeometryDiagrams ? SolidGeometryDiagrams.preview(item.example) : null) || (global.PhysicsKinematicsDiagrams ? PhysicsKinematicsDiagrams.preview(item.example) : null); }
    var problemFigure = item.example.persist_question_preview ? null : questionFigure();
    var preview = item.example.question_preview || item.example.problem;
    var fingerprint = JSON.stringify(item);
    function exampleCurrent() { return current() && JSON.stringify(api.selectedExample(id)) === fingerprint && guideCurrent(); }
    function exampleContent() {
      var auditDetails = [];
      if ((item.example.source_boundary_proposals || []).length) {
        auditDetails.push(h('section.source-boundary-proposals', [
          h('h5', { text: '原文边界说明' }),
          (item.example.source_boundary_proposals || []).map(function (row) { return p(row.issue + '\n' + row.proposal); })
        ]));
      }
      auditDetails.push(p(item.example.source_locator || (item.kind === 'guide' ? g && g.source || api.data.notice : api.data.notice), 'hint'));
      var sourceEntries = item.originals.filter(function (entry) { return entry.kind === 'source'; }).map(function (entry) {
        return h('section', [p(entry.example.problem), p(entry.example.answer), exampleRevision(entry.example)]);
      });
      if (sourceEntries.length) auditDetails.push(h('div.source-originals', sourceEntries));
      var questionEntries = item.questionIds.map(function (qid) {
        var q = api.referenceQuestion(id, qid), declared = (item.example.same_question_exposures || []).find(function (r) { return r.question_id === qid; });
        return q ? h('section', [p('关联原题：' + qid + '\n' + q.prompt), api.question(id, qid) && (!declared || declared.scope === 'core-answer') && (q.answer_revision || q.answer !== item.example.answer) ? answerContent(q, c.responses[qid]) : null]) : null;
      }).filter(Boolean);
      if (questionEntries.length) auditDetails.push(h('div.source-questions', questionEntries));

      return [item.example.persist_question_preview ? p(preview, 'worked-problem') : null, item.example.persist_question_preview ? questionFigure() : null, item.example.original_question_context ? p(item.example.original_question_context, 'question-context') : null, worked(item.example, index, examples.length, preview === item.example.problem), exampleRevision(item.example),
        detail('原题学术溯源与合规记录（点击展开）', auditDetails)];
    }
    function recordExample() {
      // Every retained source variant is covered before it can be opened below.
      for (var i = 0; i < item.originals.length; i++) {
        var saved = api.exposeExample(id, item.originals[i].key, round);
        if (!saved || !saved.ok) return saved;
      }
      return { ok: true };
    }
    var exampleBody = reference(api, id, round, Array.from(new Set([].concat.apply([], item.originals.map(function (entry) { return entry.questionIds; })))), 'example:' + item.key,
      '点击展开详细推导与解题思路', exampleContent, exampleCurrent, recordExample, true);
    return h('article.science-reading.course-section', [h('h3', { text: '02 看怎么用' }),
      examples.length > 1 ? h('div.science-example-tabs', examples.map(function (entry, i) {
        var isCurrent = i === index;
        var hasSteps = Array.isArray(entry.example.steps) && entry.example.steps.length > 0;
        var labelPrefix = hasSteps ? '【示范 ' + (i + 1) + '】' : '【原题参考】';
        return h('button.btn' + (isCurrent ? '.primary.active-example-tab' : ''), {
          type: 'button',
          text: labelPrefix + (entry.example.title ? entry.example.title.replace(/^示范\s*\d+\s*·\s*/, '') : '题型精析'),
          onclick: function () {
            act(function () { return api.setTeaching(id, { exampleKey: entry.identity }, round); });
          }
        });
      })) : null,
      index > 0 ? p('这一次重点看条件与方法的变化，最后用本题条件检查结论。', 'teaching-lead') : null,
      item.example.persist_question_preview ? p('题设涉及另一道题的背景，保存本例实际接触后显示。', 'hint') : p(preview, 'worked-problem'), problemFigure, exampleBody,
      examples.length > 1 ? btn(index + 1 < examples.length ? '看下一例的变化 →' : '回看第一个例子', function () { act(function () { return api.setTeaching(id, { exampleKey: examples[(index + 1) % examples.length].identity }, round); }); }) : null]);
  }
  function courseStage(teaching) { return teaching.stage === 'practice' ? 'practice' : teaching.stage === 'examples' ? 'examples' : 'concepts'; }
  function inspectChineseWorkbenchDraft(d) {
    if (!d || typeof d !== 'object') return { hasV2: false, hasV1: false };
    var hasNested = function (obj) {
      return !!(obj && typeof obj === 'object' && Object.keys(obj).some(function (k) { return !!obj[k]; }));
    };
    var hasNestedText = function (obj) {
      return !!(obj && typeof obj === 'object' && Object.keys(obj).some(function (k) { return obj[k] && String(obj[k]).trim(); }));
    };
    var hasV2 = !!(
      d.diag2 ||
      d.feynmanDiag2 ||
      d.confDiag2 ||
      hasNested(d.classicDiag2) ||
      hasNested(d.subtextDiag2) ||
      (d.v2 && String(d.v2).trim()) ||
      (d.questions && Object.keys(d.questions).some(function (k) { return d.questions[k] && d.questions[k].diag2; }))
    );
    var hasV1 = !!(
      hasV2 ||
      d.diag1 ||
      (d.v1 && String(d.v1).trim()) ||
      (d.feynman && typeof d.feynman === 'string' && d.feynman.trim()) ||
      (d.feynman && typeof d.feynman === 'object' && d.feynman.diag1) ||
      (d.confrontation && String(d.confrontation).trim()) ||
      hasNested(d.classicDiags) ||
      hasNested(d.subtextDiags) ||
      hasNestedText(d.transAnswers) ||
      hasNestedText(d.subtextAnswers) ||
      hasNested(d.checkAnswers) ||
      (d.questions && Object.keys(d.questions).some(function (k) { return d.questions[k] && (d.questions[k].diag1 || d.questions[k].v1); }))
    );
    return { hasV2: hasV2, hasV1: hasV1 };
  }
  function isFileProtocolOffline() {
    try {
      return !!(global.location && String(global.location.protocol || '').toLowerCase() === 'file:');
    } catch (e) {
      return false;
    }
  }
  var CHINESE_MICRO_COMPLETION_MAP = {
    'CHI-ANC-002': {
      section: 'classical_poetry',
      itemId: 'CHI-CLASSIC-C11',
      label: '2025 福建《天工开物》单句采点翻译微练',
      cta: '去练 1 句真题微练 →',
      note: '与本课零重合的 2025 福建真题单句直译，5 分钟当场检验实虚词采点。'
    },
    'CHI-READ-001': {
      section: 'deep_reading',
      itemId: 'CHI-DEEP-D26',
      label: '2025 福建《新质生产力》核心单段反诘微练',
      cta: '去练单段反诘微练 →',
      note: '与本课零重合的 2025 福建真题核心段，聚焦单问思辨作答与 AI 诊改。'
    },
    'CHI-POE-001': {
      section: 'classical_poetry',
      itemId: 'CHI-CLASSIC-C13',
      label: '2025 福建·陆游《燕堂春夜》古诗单问鉴赏',
      cta: '去练古诗单问微练 →',
      note: '四句真题原诗配 1 道炼字主干问，5 分钟检验诗歌鉴赏采点。'
    }
  };
  function chineseMicroCompletionCard(kid) {
    var cfg = CHINESE_MICRO_COMPLETION_MAP[kid];
    if (!cfg || isFileProtocolOffline()) return null;
    var wbDrafts = (global.Store && Store.get && Store.get().chineseWorkbench && Store.get().chineseWorkbench.drafts) || {};
    var st = inspectChineseWorkbenchDraft(wbDrafts[cfg.itemId]);
    var statusLbl = st.hasV2 ? '本微练已完成' : (st.hasV1 ? '一稿已存 · 可改二稿' : '推荐 5 分钟微练');
    return h('section.chinese-micro-entry', { 'data-micro-lesson': kid, 'data-micro-item': cfg.itemId }, [
      h('div.chinese-micro-entry-head', [
        h('span.chinese-micro-entry-kicker', { text: '轨 2 真题微练' }),
        h('span.chinese-micro-entry-status', { text: statusLbl })
      ]),
      h('h4.chinese-micro-entry-title', { text: cfg.label }),
      h('p.chinese-micro-entry-note', { text: cfg.note + '（独立存于「语文训练」，不计入客观星图）' }),
      h('div.chinese-micro-entry-actions', [
        btn(cfg.cta, function () {
          if (global.Pages && Pages.chineseWorkbench && typeof Pages.chineseWorkbench.openTarget === 'function') {
            Pages.chineseWorkbench.openTarget({
              section: cfg.section,
              itemId: cfg.itemId,
              mode: 'micro',
              sourceLessonId: kid
            });
          } else if (global.App && typeof App.go === 'function') {
            App.go('chineseWorkbench');
          }
        }, true)
      ])
    ]);
  }
  function findChineseWorkbenchPair(kid, cardObj) {
    var cc = global.CHINESE_CONTENT;
    var rm = cc && cc.roadmap && cc.roadmap.by_module;
    if (!rm || !cardObj || !cardObj.module) return null;
    var modEntry = rm[cardObj.module];
    if (!modEntry || !modEntry.pair) return null;
    var pair = modEntry.pair;
    var ids = Array.isArray(pair.item_ids) ? pair.item_ids.slice() : [];
    var wbDrafts = (global.Store && Store.get && Store.get().chineseWorkbench && Store.get().chineseWorkbench.drafts) || {};
    var chosenId = ids[0] || '';
    var chosenState = 'new';
    for (var i = 0; i < ids.length; i++) {
      var st = inspectChineseWorkbenchDraft(wbDrafts[ids[i]]);
      if (!st.hasV2) {
        chosenId = ids[i];
        chosenState = st.hasV1 ? 'wait_v2' : 'new';
        break;
      }
      chosenState = 'done';
    }
    var chosenTitle = '';
    try {
      var wbData = global.ChineseWorkbenchData || global.CHINESE_WORKBENCH_DATA;
      if (wbData && chosenId) {
        var list = pair.section === 'deep_reading' && typeof wbData.getDeepReadingList === 'function' ? wbData.getDeepReadingList()
          : pair.section === 'writing' && typeof wbData.getEssayPrompts === 'function' ? wbData.getEssayPrompts()
          : pair.section === 'classical_poetry' && typeof wbData.getClassicList === 'function' ? wbData.getClassicList()
          : pair.section === 'literature_subtext' && typeof wbData.getSubtextList === 'function' ? wbData.getSubtextList() : [];
        for (var j = 0; j < list.length; j++) {
          if (list[j] && list[j].id === chosenId) { chosenTitle = list[j].title || ''; break; }
        }
      }
    } catch (e) {}
    return {
      section: pair.section,
      granularity: pair.granularity || '',
      itemId: chosenId,
      itemIds: ids,
      label: pair.label || '配套语文训练',
      cta: pair.cta || '进入双栏实战 →',
      note: pair.note || '',
      chosenTitle: chosenTitle,
      status: chosenState,
      secondary: pair.secondary || null
    };
  }
  function chineseWorkbenchPairCard(kid, cardObj, isCompletion) {
    var info = findChineseWorkbenchPair(kid, cardObj);
    if (!info) return null;
    var statusLbl = info.status === 'done' ? '本专题配套已练过' : (info.status === 'wait_v2' ? '一稿已存 · 待改二稿' : '推荐 15 分钟趁热实战');
    var openPair = function (cfg) {
      if (global.Pages && Pages.chineseWorkbench && typeof Pages.chineseWorkbench.openTarget === 'function') {
        Pages.chineseWorkbench.openTarget({
          section: cfg.section,
          itemId: cfg.itemId || '',
          itemIds: cfg.itemIds || cfg.item_ids || [],
          granularity: cfg.granularity || ''
        });
      } else if (global.App && typeof App.go === 'function') {
        App.go('chineseWorkbench');
      }
    };
    var actions = [
      btn(info.cta, function () { openPair(info); }, !!isCompletion)
    ];
    if (info.secondary && info.secondary.section) {
      actions.push(btn(info.secondary.cta || info.secondary.label, function () {
        openPair({
          section: info.secondary.section,
          itemIds: info.secondary.item_ids || [],
          granularity: info.secondary.granularity || ''
        });
      }, false));
    }
    return h('section.chinese-pair-cta-card' + (isCompletion ? '.is-completion' : ''), [
      h('div.chinese-pair-cta-head', [
        h('span.chinese-pair-cta-badge', { text: '轨 2 双栏实战配对' }),
        h('span.chinese-pair-cta-status', { text: statusLbl })
      ]),
      h('h4.chinese-pair-cta-title', {
        text: info.label + (info.chosenTitle ? (' · 《' + info.chosenTitle + '》') : (info.itemId ? (' · ' + info.itemId) : ''))
      }),
      info.note ? p(info.note + '（独立记录于「语文训练」，不计入客观星图）', 'hint') : null,
      h('div.btn-row', actions)
    ]);
  }
  function openCompletion(sid, id, round) {
    var api = SubjectLearning.get(sid), c = api && api.state().contexts[id];
    var completed = c && [c].concat(c.history || []).find(function (row) { return row.round === round && row.completedAt; });
    if (!api || !api.lesson(id) || !completed) return;
    Subjects.select(sid);
    Store.get().ui.scienceCompletion = { subject: sid, id: id, round: round };
    Store.save(); App.go('scienceCompletion');
  }
  function completionView() {
    var target = Store.get().ui.scienceCompletion || {}, api = SubjectLearning.get(target.subject);
    var lesson = api && api.lesson(target.id), current = api && api.state().contexts[target.id];
    var c = current && [current].concat(current.history || []).find(function (row) { return row.round === target.round && row.completedAt; });
    if (!lesson || !c) return UI.card('没有可显示的完成记录', '当前轮次尚未完成，或学习位置已变化。', btn('返回今日任务', function () { App.go('today'); }, true));
    var isUnified = false;
    try {
      if (global.Subjects && typeof Subjects.getUnifiedLesson === 'function') {
        var u = Subjects.getUnifiedLesson(api.subject, target.id);
        if (u && u.isUnifiedV3 === true) isUnified = true;
      }
    } catch (e) { isUnified = false; }
    var review = c.round > 1;
    var policyMeta = (isUnified && global.ReviewPolicy && typeof ReviewPolicy.buildCompletionPolicyMeta === 'function')
      ? ReviewPolicy.buildCompletionPolicyMeta(api.subject, target.id, c, api.context(target.id)) : null;
    var wrongCnt = policyMeta ? policyMeta.effectiveWrongCount : Object.values(c.responses || {}).filter(function (r) {
      return r && (r.review === 'again' || r.review === 'teacher' || (isUnified && r.correct === false));
    }).length;
    var doubts = policyMeta ? (policyMeta.hasEffectiveWrong && !policyMeta.cooldownNotice) : ((c.conceptReview && c.conceptReview.value === 'again') || wrongCnt > 0);
    var feeling = c.conceptReview ? (c.conceptReview.value === 'again' ? '还有疑惑' : '已理解') : c.completionSource === 'SELF_REPORT' ? (doubts ? '待巩固' : '已完成') : '历史记录';
    var qCount = (review && Array.isArray(c.reviewQuestions) && c.reviewQuestions.length)
      ? c.reviewQuestions.length
      : (api.requiredQuestionIds && isUnified ? api.requiredQuestionIds(target.id) : api.questionIds(target.id)).length;
    var subCount = Object.keys(c.responses || {}).length;
    var usedHintCnt = Number(c.usedHintCount || 0) || Object.keys(c.responses || {}).filter(function (k) {
      var resp = c.responses[k];
      return resp && (resp.hint_used === true || resp.usedHint === true || Number(resp.help_level) > 0 || Number(resp.hint_level) > 0);
    }).length;
    var chineseExtNode = null;
    if (api.subject === 'chinese') {
      if (CHINESE_MICRO_COMPLETION_MAP[target.id]) {
        chineseExtNode = chineseMicroCompletionCard(target.id);
      } else if (/^CHI-WRITE-/.test(target.id) || target.id === 'CHI-LOGIC-L08') {
        chineseExtNode = chineseWorkbenchPairCard(target.id, Subjects.card('chinese', target.id), true);
      }
    }
    return U.renderLessonCompletion({
      subject: api.subject, subjectName: Subjects.registry[api.subject].name, kid: target.id, round: c.round,
      isReview: review, isUnified: isUnified, title: lesson.title, doubts: doubts, wrongCount: wrongCnt,
      usedHintCount: usedHintCnt, totalQuestions: qCount, submittedCount: subCount, feeling: feeling,
      dueDate: c.dueDate, responses: c.responses, extraNode: chineseExtNode,
      verificationText: policyMeta && global.ExamMethods ? ExamMethods.feedback(target.id, c, policyMeta.evaluation) : '',
      routedOut: policyMeta ? policyMeta.routedOut : [], cooldownNotice: policyMeta ? policyMeta.cooldownNotice : null,
      onReview: function () { U.openCourse(api.subject, target.id); }, reviewLabel: '回看讲解'
    });
  }
  function study(sid) {
    var api = SubjectLearning.get(sid);
    if (!api) return UI.empty('↗', '选择一门理科学科', '从课程目录进入学习。');
    var id = (sid === 'physics' ? Store.get().ui.physicsLesson : (Store.get().ui.subjectLessons || {})[sid]) || (api.next() || {}).id;
    var l = api.lesson(id); if (!l) return UI.card('课程不存在', null, btn('返回课程内容', function () { App.go('courses'); }));
    if (!biologyPackageReady(sid, id)) return UI.card('课程包版本不一致', '讲解暂未显示。请重新加载后再试。', btn('返回课程内容', function () { App.go('courses'); }));
    var c = api.context(id), round = c.round, card = Subjects.card(sid, id), missing = api.prerequisites(id), stage = courseStage(c.teaching);
    var root, busy = false, busyCount = 0, pendingRerender = false, pendingAfterSaved = null, rerendered = false;
    var status = h('p.science-save-status', { role: 'status', 'aria-live': 'polite' });
    function current() { var saved = api.context(id); return biologyPackageReady(sid, id) && !!root && root.isConnected && saved.round === round && courseStage(saved.teaching) === stage; }
    function isBusy() { return busy || busyCount > 0; }
    function flushDeferredRerender() {
      if (rerendered || isBusy() || (!pendingRerender && !pendingAfterSaved)) return;
      var cb = pendingAfterSaved;
      var shouldRerender = pendingRerender;
      pendingAfterSaved = null;
      pendingRerender = false;
      if (root && root.isConnected) {
        if (cb) { rerendered = true; cb(); }
        else if (shouldRerender && current()) { rerendered = true; App.rerender(); }
      }
    }
    function setBusy(on) {
      if (on) busyCount += 1;
      else busyCount = Math.max(0, busyCount - 1);
      if (root) root.classList.toggle('is-busy', isBusy());
      if (!on) flushDeferredRerender();
    }
    function requestSafeRerender(afterSaved) {
      if (rerendered) return;
      if (isBusy()) {
        if (afterSaved) pendingAfterSaved = afterSaved;
        else pendingRerender = true;
        return;
      }
      if (root && root.isConnected) {
        if (afterSaved) { rerendered = true; afterSaved(); }
        else if (current()) { rerendered = true; App.rerender(); }
      }
    }
    setBusy.isBusy = isBusy;
    setBusy.isSaving = function () { return busy; };
    setBusy.requestRerender = requestSafeRerender;
    function act(action, saveOnly, afterSaved) {
      if (isBusy() || !(saveOnly ? root && root.isConnected : current())) return;
      busy = true; setBusy(true); status.textContent = '正在保存学习记录…';
      var controls = Array.from(root.querySelectorAll('button, select, input, textarea')).filter(function (n) {
        return !n.disabled;
      });
      var applied = !!saveOnly;
      controls.forEach(function (n) { n.disabled = true; });
      Promise.resolve().then(function () { return saveOnly ? { ok: true } : current() ? action() : { ok: false, reason: '学习位置已变化。' }; }).then(function (result) {
        if (!result || !result.ok) throw new Error(result && (result.reason || result.error) || '学习记录未保存');
        applied = true;
        return Store.flush();
      }).then(function (saved) {
        if (!saved || !saved.ok || saved.pending) throw new Error(saved && (saved.reason || saved.error) || '保存尚未完成，请稍后重试');
        // Retry changes the round deliberately; detached pages never rerender a newer route.
        if (root.isConnected) { if (afterSaved) afterSaved(); else App.rerender(); }
      }).catch(function (error) {
        if (root.isConnected) { status.textContent = '记录暂未保存完成：' + error.message + '。请保留页面，稍后重试。'; status.setAttribute('role', 'alert'); status.appendChild(btn('重试保存当前记录', function () { act(applied ? null : action, applied, afterSaved); })); }
      }).then(function () {
        busy = false;
        setBusy(false);
        controls.forEach(function (n) { if (n.isConnected !== false) n.disabled = false; });
      });
    }
    // 模块 2 提供统一课程读取；缺失（Node VM 回归或旧数据层）时安全回退到旧渲染。
    var unified = null;
    try {
      if (global.Subjects && typeof Subjects.getUnifiedLesson === 'function') {
        var got = Subjects.getUnifiedLesson(sid, id);
        if (got && got.isUnifiedV3 === true) unified = got;
      }
    } catch (e) { unified = null; }
    function guideFor(qid) {
      if (!unified || !Array.isArray(unified.practice_guides)) return null;
      return unified.practice_guides.filter(function (g) { return g && g.question_id === qid; })[0] || null;
    }
    var note = h('textarea', { rows: 2, 'aria-label': '本课可选笔记', placeholder: '本课想记住的内容，留空也可以。' }); note.value = c.reflection;
    note.addEventListener('input', function () { if (current()) U.notify(api.setReflection(id, note.value, round)); });
    var qids = unified && api.requiredQuestionIds ? api.requiredQuestionIds(id) : api.questionIds(id);
    var questions = qids.map(function (qid) { return api.question(id, qid); }).filter(Boolean);
    var count = unified ? questions.length : Math.min(questions.length, Math.max(1, c.teaching.practiceCount || 1));
    if (!unified) questions.forEach(function (q, i) { if (c.responses[q.id] || c.drafts[q.id]) count = Math.max(count, i + 1); });
    var unansweredReq = unified && api.unansweredRequiredIds ? api.unansweredRequiredIds(id) : [];
    var isReviewMode = !!(unified && round > 1);
    var prevSumForStudy = isReviewMode && typeof api.previousRoundSummary === 'function' ? api.previousRoundSummary(id) : null;
    var isSteadyR3Study = !!(isReviewMode && round >= 3 && !(prevSumForStudy && prevSumForStudy.wrongCount > 0) && !questions.some(function (q) { return q && q.reviewSource === 'wrong-retry'; }));
    var doneReqCount = Math.max(0, questions.length - unansweredReq.length);
    var isChineseDual = !!(sid === 'chinese' && unified);
    // 统一课练习区：语文双栏模式进度已融合在右栏 44px 顶条中，避免重复堆叠大进度卡
    function unifiedPractice() {
      return h('div.lesson-practice', [
        isChineseDual ? null : practiceProgressBar(doneReqCount, questions.length, isReviewMode),
        questions.map(function (q, i) { return question(api, id, q, i + 1, act, current, guideFor(q.id), true, setBusy, { hideHints: isSteadyR3Study }); })
      ]);
    }
    var questionStatuses = questions.map(function (q) {
      var resp = c.responses && c.responses[q.id];
      var st = '';
      if (resp && (resp.graded || resp.correct === true || resp.correct === false || resp.review)) {
        st = resp.correct === true ? 'correct' : (resp.correct === false ? 'wrong' : 'done');
      }
      return { id: q.id, state: st };
    });
    var hasDoubtsInResponses = (unified && global.ReviewPolicy && typeof ReviewPolicy.evaluateRound === 'function')
      ? ReviewPolicy.evaluateRound(sid, id, c, c, { isUnified: true }).hasEffectiveWrong
      : Object.keys(c.responses || {}).some(function (qid) { var resp = c.responses[qid]; return resp && (resp.correct === false || resp.review === 'again' || resp.review === 'teacher'); });
    var selfReview = unified ? (unansweredReq.length === 0 ? (hasDoubtsInResponses ? 'again' : 'understood') : '') : ((c.conceptReview && c.conceptReview.value) || '');
    var finishLabel = (round > 1 ? '完成本次复习' : '完成本课学习') + (unified && unansweredReq.length > 0 ? '（还剩 ' + unansweredReq.length + ' 题必做）' : '');
    var finishButton = btn(finishLabel, function () {
      if (unified) {
        if (unansweredReq.length > 0) return;
        var autoVal = hasDoubtsInResponses ? 'again' : 'understood';
        act(function () { return api.conceptReview(id, autoVal, round); }, false, function () { openCompletion(sid, id, round); });
        return;
      }
      if (!selfReview) return;
      act(function () { return api.conceptReview(id, selfReview, round); }, false, function () { openCompletion(sid, id, round); });
    }, true);
    finishButton.disabled = unified ? (unansweredReq.length > 0) : !selfReview;
    var selfReviewOptions = unified ? null : h('fieldset.science-self-review', [h('legend', { text: '这次理解得怎么样？' }),
      h('div.btn-row', [['understood', '已理解'], ['again', '还有疑惑']].map(function (row) {
        return h('label.answer-option', [h('input', { type: 'radio', name: 'science-self-review', value: row[0], checked: selfReview === row[0] ? 'checked' : null, onchange: function () { selfReview = this.value; finishButton.disabled = !selfReview; } }), h('span', { text: row[1] })]);
      }))]);
    var finishFormSection = (unified || stage !== 'concepts') && !c.completedAt ? h('section.course-recap.science-finish-form', [h('h3', { text: round > 1 ? '结束这次复习' : '结束这次学习' }),
      selfReviewOptions,
      !unified ? p('两种选择都记录本次完成；有疑惑会安排明天再看。练习自愿。', 'hint') : null,
      h('div.btn-row', [finishButton, unified && unansweredReq.length > 0 && U.unansweredJumpBtn ? U.unansweredJumpBtn(unansweredReq, questions) : null, !unified && stage === 'examples' ? btn('先练一道（自愿）', function () { act(function () { return api.setTeaching(id, { stage: 'practice' }, round); }); }) : null])]) : null;
    var nextSectionEl = h('section', { id: 'physics-next', tabindex: -1 }, [
      c.completedAt ? h('div.btn-row', [btn('查看完成记录', function () { openCompletion(sid, id, round); }, true), btn('返回今日任务', function () { App.go('today'); })]) : null
    ]);
    var body;
    if (isReviewMode) {
      body = unifiedReviewPlayer(sid, unified, {
        round: round,
        prevSummary: prevSumForStudy,
        questions: questions,
        responses: c.responses,
        unansweredCount: unansweredReq.length,
        renderPractice: unifiedPractice,
        renderQuestion: function (q, idx, qOpts) { return question(api, id, q, idx, act, current, guideFor(q.id), true, setBusy, qOpts); },
        finishFooter: isChineseDual ? [finishFormSection, nextSectionEl] : null,
        doneCount: doneReqCount,
        totalCount: questions.length,
        questionStatuses: questionStatuses
      });
    } else if (unified) {
      body = unifiedPlayer(sid, unified, unifiedPractice, isChineseDual ? {
        finishFooter: [finishFormSection, nextSectionEl],
        doneCount: doneReqCount,
        totalCount: questions.length,
        questionStatuses: questionStatuses
      } : null);
    } else if (stage === 'practice') {
      body = UI.card('03 自己做 · 练习自愿', '可在纸上思考，或写下答案提交 AI 批改。原有作答与草稿会在这里恢复。', [
        questions.slice(0, count).map(function (q, i) { return question(api, id, q, i + 1, act, current, null, false, setBusy); }),
        count < questions.length ? btn('再展开一道原题', function () { act(function () { return api.setTeaching(id, { practiceCount: count + 1 }, round); }); }) : p('本课原有练习已全部展开。', 'hint'),
        btn('回到完整示范', function () { act(function () { return api.setTeaching(id, { stage: 'examples' }, round); }); })
      ]);
    } else {
      body = reading(api, id, card, act, current, stage);
    }
    var agenda = global.StudyFlow && StudyFlow.plan(), pendingReview = agenda && agenda.items.find(function (item) { return item.subject === sid && item.kid === id && item.round === round + 1 && !StudyFlow.done(item); });
    var reviewReady = c.completedAt && (pendingReview || c.dueDate && c.dueDate <= api.dayKey());
    function beginNextReview() {
      var item = pendingReview || { kind: sid === 'physics' ? 'physics' : 'subject', subject: sid, kid: id, round: round + 1 };
      act(function () { return StudyFlow.beginReview(item); });
    }
    function startExtraPracticeRound() {
      act(function () { return api.retry(id, round); });
    }
    var leadObjective = String((l.objectives || [])[0] || card.what || '').replace(/^能\s*/, '');
    if (isChineseDual) {
      var deskActions = [];
      if (c.completedAt) {
        if (reviewReady) deskActions.push(btn('开始本次复习', beginNextReview, true));
        else deskActions.push(btn('加练一轮', startExtraPracticeRound));
        deskActions.push(btn('完成记录', function () { openCompletion(sid, id, round); }));
      }
      root = h('div.physics-study.physics-prose.science-study.is-chinese-dual-study', [
        h('header.chinese-desk-header', [
          h('div.chinese-desk-nav', [
            h('button.chinese-desk-back', { type: 'button', text: '← 今日', onclick: function () { App.go('today'); } }),
            h('button.chinese-desk-back', { type: 'button', text: '目录', onclick: function () { App.go('courses'); } })
          ]),
          h('span.chinese-desk-sep', { 'aria-hidden': 'true' }),
          h('h2.chinese-desk-title', { text: l.title, title: l.title }),
          h('span.chinese-desk-meta', { text: Subjects.moduleName(sid, card.module) + ' · 第' + round + '轮' }),
          deskActions.length ? h('div.chinese-desk-actions', deskActions) : null
        ]),
        status,
        missing.length ? h('div.chinese-desk-prereq', [
          h('span', { text: '建议先学前置：' }),
          h('div.btn-row', missing.map(function (k) { return U.cardLink(sid, k); }))
        ]) : null,
        body
      ]);
      return root;
    }
    root = h('div.physics-study.physics-prose.science-study' + (isReviewMode ? '.is-review' : ''), [
      h('div.course-toolbar', [btn('← 今天的安排', function () { App.go('today'); }), btn('课程目录', function () { App.go('courses'); }), p(Subjects.moduleName(sid, card.module) + ' / ' + l.topic + ' · 第' + round + '轮', 'hint')]),
      h('header.science-heading', [
        h('h2', { text: l.title }),
        !isReviewMode ? p('学完这一课，你能：' + leadObjective, 'teaching-lead') : null
      ]),
      status,
      c.completedAt ? h('section.science-round-state', [h('div', [h('strong', { text: reviewReady ? '本次复习还未开始' : '正在回看已完成的课程' }),
        p(reviewReady ? '上一轮已完成。开始本次复习后，旧笔记和作答会保留在历史记录中。' : '回看不会改变已完成状态，也不会开启新一轮。', 'hint')]),
        h('div.btn-row', [
          reviewReady ? btn('开始本次复习', beginNextReview, true) : null,
          unified && !reviewReady ? btn('用新题加练一轮', startExtraPracticeRound) : null,
          btn('查看完成记录', function () { openCompletion(sid, id, round); })
        ])]) : null,
      missing.length ? h('details.study-prerequisites', { open: !isReviewMode }, [
        h('summary', { text: '相关先修课 · ' + missing.length }),
        h('div.btn-row', missing.map(function (k) { return U.cardLink(sid, k); }))
      ]) : null,
      // v3.1 统一课为一页式五段流式布局：不再出现 01/02/03 阶段切换与折叠门禁。
      unified ? null : h('nav.science-mode', { 'aria-label': '本课学习阶段' }, [
        ['concepts', 'examples', 'practice'].map(function (key, i) { var label = ['01 讲明白', '02 看怎么用', '03 自己做'][i];
          var button = btn(label, function () { act(function () { return api.setTeaching(id, { stage: key }, round); }); }, stage === key);
          button.setAttribute('aria-current', stage === key ? 'step' : 'false'); return button; })]),
      body,
      !unified && stage === 'concepts' ? btn('看怎么用 →', function () { act(function () { return api.setTeaching(id, { stage: 'examples' }, round); }); }, true) : null,
      finishFormSection,
      nextSectionEl
    ]);
    return root;
  }
  Pages.physicsStudy = { title: '物理学习', sub: '', render: function () { return study('physics'); } };
  Pages.scienceCompletion = { title: '本次学习结果', sub: '学习完成与独立检测分别记录。', render: completionView };
  Pages.subjectStudy = {
    title: function () { return Subjects.registry[Subjects.active()].name + '学习'; },
    sub: '',
    render: function () { return study(Subjects.active()); }
  };
  var englishRecords = Pages.records;
  Pages.records = { title: '学习记录', sub: function () { return Subjects.registry[Subjects.active()].name + ' · 学习输出与复习记录'; }, render: function () {
    if (Subjects.active() === 'english') return englishRecords.render();
    var sid = Subjects.active(), Physics = SubjectLearning.get(sid), name = Subjects.registry[sid].name;
    var list = Object.keys(Physics.state().contexts).filter(function (id) { return !!Physics.lesson(id); }).map(function (id) { return Physics.context(id); }).filter(function (c) { return c.readDone || c.conceptReview || c.teaching && c.teaching.updatedAt || Object.keys(c.responses || {}).length || Object.values(c.drafts || {}).some(Boolean); });
    var papers = Papers.attempts().filter(function (a) { return a.subject === sid; });
    return h('div.library-page', [UI.card(name + '学习记录', null, [p('已开始 ' + list.length + ' 课 · 已学过 ' + summary(sid).done + ' 课 · 到期复习 ' + summary(sid).due + ' 课'), p(sid === 'physics' ? '自评、可选笔记与旧答案均保留；独立检测另行记录。' : '学习进度和各轮次笔记保留；开放题自评不计入客观正确率。', 'hint')]),
      list.length ? list.reverse().map(function (c) { var lesson = Physics.lesson(c.id); if (!lesson) return null; return UI.card(lesson.title, (c.completedAt ? '已完成 · 复习日期 ' + c.dueDate : '学习中') + ' · 第' + c.round + '轮', [p((c.conceptReview ? '概念自评：' + (c.conceptReview.value === 'understood' ? '理解' : '有疑惑') + '；' : '') + '原题已标记 ' + lesson.question_ids.filter(function(qid){return c.responses[qid] && c.responses[qid].review;}).length + ' / ' + lesson.question_ids.length + '题' + (c.reflection ? '；' + c.reflection : '')), sid === 'physics' && global.StudyUI ? StudyUI.checkCard(c.id) : null, btn('查看学习记录', function () { U.openCourse(sid, c.id); })]); }) : UI.empty('↗', '从第一课开始积累记录', '在“今天”页进入推荐课程。'),
      UI.card('试卷练习', null, [p(papers.length + ' 次' + name + '试卷练习与补录'), btn('查看试卷库', function () { App.go('papers'); })])
    ]);
  } };
  global.PhysicsUI = {
    summary: summary,
    openCompletion: openCompletion,
    unifiedRenderer: unifiedPlayer,
    unifiedReviewRenderer: unifiedReviewPlayer,
    questionOriginBadge: questionOriginBadge,
    questionFiguresNode: questionFiguresNode,
    practiceProgressBar: practiceProgressBar,
    cleanupReadingChrome: cleanupReadingChrome,
    syncReadingChrome: syncReadingChrome,
    isLightboxOpen: isLightboxOpen,
    openLightbox: openLightbox,
    closeLightbox: closeLightbox
  };
  if (global.PageLifecycle && typeof PageLifecycle.registerPageCleanup === 'function') {
    PageLifecycle.registerPageCleanup('physics-reading-chrome', null, cleanupReadingChrome);
  }
})(window);
