/* ==========================================================================
   word-lookup-sentence.js — 英语答题区「选句仅译句意」轻浮条与磨砂小弹窗
   ---------------------------------------------------------------------------
   1. 与 WordLookup（word-lookup.js）协同工作，专责英语练习/答题场景下选中多词短语或
      句子时的轻量句意翻译，避免把单文件堆叠超 A5 复杂度棘轮。
   2. 仅输出防剧透中文句意（AI.translateEnglish mode: 'plain_meaning'），绝不精翻、
      绝不弹出右侧 StudyAssist 大框，也不写入任何掌握度/提示证据（严格遵守 B2 与 SCHEMA=4）。
   3. 弹窗复用 #wordLookupPopover.wl-popover（附加 .wl-popover-sentence），与单字气泡
      天然互斥并共享 ESC 分层最高优先级。
   ========================================================================== */
(function (global) {
  'use strict';

  var h = UI.h;
  var SENTENCE_CACHE_LIMIT = 80;
  var SEL_EXCLUDED =
    'input,textarea,button,select,summary,.wl-practice-bar,.wl-popover,.wl-sel-bar,.study-selection-menu,' +
    '.study-assist-panel,.q-followup,.q-attr,.hw-pad-root,.hw-dual-overlay,.hw-slot-stage,.hw-ime-root,' +
    '.scratchpad-panel,.scratchpad-annot-bar,.en-zh-instruction,.en-zh-chunks,.en-meaning-panel,' +
    '.q-hint-panel,.ai-grading-card,.fb-flow,.lesson-practice-guide,.topic-tags,.math-answer-preview,.submitted-answer-box';

  var selBar = null;
  var pendingSnap = null;
  var activeRect = null;
  var activeAnchor = null;
  var activeMode = false;
  var activeGen = 0;
  var activeCtrl = null;
  var openScrollY = 0;
  var eventsBound = false;
  var sentenceCache = Object.create(null);
  var sentenceCacheOrder = [];

  function wlApi() {
    return global.WordLookup || null;
  }

  function getPopover() {
    var wl = wlApi();
    if (wl && typeof wl._ensurePopover === 'function') return wl._ensurePopover();
    return document.getElementById && document.getElementById('wordLookupPopover');
  }

  function isPopoverOpen() {
    var box = getPopover();
    return !!(activeMode && box && !box.hidden);
  }

  function ensureSelBar() {
    if (selBar) return selBar;
    selBar = h('div#wordLookupSelBar.wl-sel-bar', {
      role: 'toolbar',
      'aria-label': '选中英文句子翻译工具',
      hidden: true
    });
    selBar.addEventListener('mousedown', function (e) { if (e && e.preventDefault) e.preventDefault(); });
    selBar.addEventListener('pointerdown', function (e) { if (e && e.preventDefault) e.preventDefault(); });
    document.body.appendChild(selBar);
    return selBar;
  }

  function closeSelBar() {
    pendingSnap = null;
    if (selBar) {
      selBar.hidden = true;
      if (selBar.setAttribute) selBar.setAttribute('hidden', '');
      UI.clear(selBar);
    }
  }

  function hasSelBar() {
    return !!(selBar && !selBar.hidden);
  }

  function cancelPending() {
    activeGen++;
    if (activeCtrl) {
      try { activeCtrl.abort(); } catch (e) { /* ignore */ }
      activeCtrl = null;
    }
  }

  function closeInternal(keepPopover) {
    cancelPending();
    closeSelBar();
    activeRect = null;
    activeAnchor = null;
    var wasSentence = activeMode;
    activeMode = false;
    var box = getPopover();
    if (box) {
      if (box.classList) box.classList.remove('wl-popover-sentence');
      if (!keepPopover && wasSentence) {
        box.hidden = true;
        if (box.setAttribute) box.setAttribute('hidden', '');
      }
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

  function positionSentencePopover(isReposition) {
    var box = getPopover();
    if (!box || box.hidden || !activeMode) return;
    if (activeAnchor && activeAnchor.isConnected === false) {
      closeInternal(false);
      return;
    }
    var vw = (document.documentElement && document.documentElement.clientWidth) || global.innerWidth || 1024;
    var vh = (document.documentElement && document.documentElement.clientHeight) || global.innerHeight || 768;
    var rect = null;
    if (activeAnchor && activeAnchor.getBoundingClientRect) {
      rect = activeAnchor.getBoundingClientRect();
    } else if (activeRect) {
      var curY = global.scrollY || (document.documentElement && document.documentElement.scrollTop) || 0;
      var dy = curY - openScrollY;
      rect = {
        left: activeRect.left,
        right: activeRect.right,
        top: activeRect.top - dy,
        bottom: activeRect.bottom - dy,
        width: activeRect.width,
        height: activeRect.height
      };
    } else {
      rect = { left: Math.round(vw / 2) - 40, right: Math.round(vw / 2) + 40, top: 120, bottom: 144, width: 80, height: 24 };
    }
    if (!isReposition) {
      box.style.left = '12px';
      box.style.top = '12px';
    }
    var bounds = box.getBoundingClientRect ? box.getBoundingClientRect() : { width: 380, height: 150 };
    var pw = bounds.width > 40 ? bounds.width : 380;
    var ph = bounds.height > 40 ? bounds.height : 150;
    var left = Math.round(rect.left + (rect.width || 0) / 2 - pw / 2);
    left = Math.max(12, Math.min(vw - pw - 12, left));
    var minTop = (document.body && document.body.classList && document.body.classList.contains('focus-mode-active')) ? 14 : 60;
    var aboveTop = Math.round(rect.top - ph - 8);
    var belowTop = Math.round(rect.bottom + 8);
    var top, placedAbove;
    if (aboveTop >= minTop) {
      top = aboveTop;
      placedAbove = true;
    } else if (belowTop + ph <= vh - 12) {
      top = belowTop;
      placedAbove = false;
    } else if (rect.top - minTop >= vh - rect.bottom - 12) {
      top = Math.max(minTop, aboveTop);
      placedAbove = true;
    } else {
      top = Math.max(12, vh - ph - 12);
      placedAbove = false;
    }
    box.style.left = left + 'px';
    box.style.top = top + 'px';
    if (box.classList) box.classList.toggle('is-above', placedAbove);
  }

  function sentenceCacheKey(sentence, isQuiz) {
    var conf = (global.AI && typeof AI.config === 'function') ? AI.config() : {};
    var activeModel = (conf && (conf.fastModel || conf.model)) || '';
    return [activeModel, isQuiz ? 'quiz' : 'lesson', sentence].join('\n@@\n');
  }

  function putSentenceCache(key, meaningText) {
    if (!key || !meaningText) return;
    if (!sentenceCache[key]) {
      sentenceCacheOrder.push(key);
      if (sentenceCacheOrder.length > SENTENCE_CACHE_LIMIT) {
        var oldKey = sentenceCacheOrder.shift();
        if (oldKey) delete sentenceCache[oldKey];
      }
    }
    sentenceCache[key] = meaningText;
  }

  function currentCourseTitle() {
    var h2 = document.querySelector && document.querySelector('#view .teaching-header h2, #view .library-heading h2, #view h2');
    return h2 && h2.textContent ? String(h2.textContent).trim() : '';
  }

  function renderSentencePopover(state) {
    var box = getPopover();
    if (!box) return;
    activeMode = true;
    if (box.classList) box.classList.add('wl-popover-sentence');
    if (box.setAttribute) box.setAttribute('aria-label', '句意翻译小窗');
    UI.clear(box);

    var closeBtn = h('button.wl-icon-btn.wl-close-btn', {
      type: 'button',
      'aria-label': '关闭句意弹窗',
      title: '关闭（Esc）',
      text: '×',
      onclick: function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        var wl = wlApi();
        if (wl && typeof wl.close === 'function') wl.close();
        else closeInternal(false);
      }
    });
    box.appendChild(h('div.wl-head.wl-sent-head', [
      h('div.wl-sent-title-wrap', [
        h('span.wl-sent-dot', { 'aria-hidden': 'true' }),
        h('strong.wl-sent-title', { text: '句意速览' })
      ]),
      closeBtn
    ]));

    if (state.sentence) {
      box.appendChild(h('p.wl-sent-origin', { lang: 'en', text: state.sentence }));
    }

    if (state.status === 'loading') {
      box.appendChild(h('div.wl-loading.wl-sent-loading', [
        h('span.wl-spinner', { 'aria-hidden': 'true' }),
        h('span', { text: '正在翻译句意…' }),
        h('button.wl-mini-btn', {
          type: 'button',
          text: '取消',
          onclick: function (e) {
            if (e && e.stopPropagation) e.stopPropagation();
            cancelPending();
            renderSentencePopover({
              status: 'error',
              sentence: state.sentence,
              error: '已取消等待，可随时重试。',
              sourceLabel: state.sourceLabel,
              retryAction: state.retryAction
            });
          }
        })
      ]));
    } else if (state.status === 'ready') {
      box.appendChild(h('div.wl-sent-meaning', { text: state.meaning || '' }));
    } else {
      box.appendChild(h('p.wl-error', { text: state.error || '句意翻译暂不可用，可直接单击生词离线查义。' }));
      if (state.retryAction || state.needsConfig) {
        var acts = [];
        if (state.retryAction) {
          acts.push(h('button.wl-mini-btn', {
            type: 'button',
            text: '重试',
            onclick: function (e) {
              if (e && e.stopPropagation) e.stopPropagation();
              state.retryAction();
            }
          }));
        }
        if (state.needsConfig && global.App && typeof App.go === 'function') {
          acts.push(h('button.wl-mini-btn', {
            type: 'button',
            text: '前往设置 AI',
            onclick: function (e) {
              if (e && e.stopPropagation) e.stopPropagation();
              var wl = wlApi();
              if (wl && typeof wl.close === 'function') wl.close();
              else closeInternal(false);
              App.go('settings', { focus: 'ai' });
            }
          }));
        }
        box.appendChild(h('div.wl-err-actions', acts));
      }
    }

    var footChildren = [
      h('span.wl-source-tag', {
        text: state.sourceLabel || (state.cached ? '仅译句意 · 已缓存' : '仅译句意 · 不泄题')
      })
    ];
    if (state.status === 'ready' && state.refreshAction) {
      footChildren.push(h('button.wl-mini-btn', {
        type: 'button',
        text: '重译',
        title: '重新请求句意翻译',
        onclick: function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          state.refreshAction();
        }
      }));
    }
    box.appendChild(h('div.wl-foot', footChildren));

    box.hidden = false;
    if (box.removeAttribute) box.removeAttribute('hidden');
    positionSentencePopover(false);
  }

  function runSentenceMeaning(sentence, courseTitle, forceRefresh, inQuestion) {
    var isQuiz = inQuestion !== false;
    var cacheKey = sentenceCacheKey(sentence, isQuiz);
    var defaultLabel = isQuiz ? '仅译句意 · 不泄题' : '句意速览 · 轻译';
    var cachedLabel = isQuiz ? '仅译句意 · 已缓存' : '句意速览 · 已缓存';
    if (!forceRefresh && sentenceCache[cacheKey]) {
      renderSentencePopover({
        status: 'ready',
        sentence: sentence,
        meaning: sentenceCache[cacheKey],
        cached: true,
        sourceLabel: cachedLabel,
        refreshAction: function () { runSentenceMeaning(sentence, courseTitle, true, inQuestion); }
      });
      return;
    }

    var aiAvail = !!(global.AI && typeof AI.available === 'function' && AI.available());
    var aiConf = !!(global.AI && typeof AI.state === 'function' && ((AI.state().status || {}).configured));
    if (!global.AI || typeof AI.translateEnglish !== 'function' || !aiAvail) {
      renderSentencePopover({
        status: 'error',
        sentence: sentence,
        error: '当前未连接本地 AI 服务，暂无法翻译句子；可直接单击生词离线秒查。',
        needsConfig: false,
        sourceLabel: '离线模式 · 仅点词可用'
      });
      return;
    }
    if (!aiConf) {
      renderSentencePopover({
        status: 'error',
        sentence: sentence,
        error: '请先在设置中保存 AI 地址、密钥与模型后使用句意翻译；也可直接单击生词离线秒查。',
        needsConfig: true,
        sourceLabel: '未配置 AI · 仅点词可用'
      });
      return;
    }

    cancelPending();
    var mine = ++activeGen;
    var AbortCtor = typeof AbortController === 'function' ? AbortController : global.AbortController;
    var ctrl = typeof AbortCtor === 'function' ? new AbortCtor() : null;
    activeCtrl = ctrl;
    var reqId = ('wls_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6)).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120);

    renderSentencePopover({
      status: 'loading',
      sentence: sentence,
      sourceLabel: defaultLabel,
      retryAction: function () { runSentenceMeaning(sentence, courseTitle, true, inQuestion); }
    });

    Promise.resolve().then(function () {
      if (mine !== activeGen || !isPopoverOpen()) return null;
      return AI.translateEnglish(
        { sentence: sentence, context: '', course: courseTitle || '', mode: isQuiz ? 'plain_meaning' : 'lesson_brief' },
        { signal: ctrl ? ctrl.signal : undefined, requestId: reqId }
      );
    }).then(function (res) {
      if (activeCtrl === ctrl) activeCtrl = null;
      if (!res || mine !== activeGen || !isPopoverOpen()) return;
      if (res.ok && res.data) {
        var textOut = String(res.data.translation || res.data.rawText || '').trim();
        if (textOut) {
          putSentenceCache(cacheKey, textOut);
          renderSentencePopover({
            status: 'ready',
            sentence: sentence,
            meaning: textOut,
            cached: !!(res.meta && res.meta.cached),
            sourceLabel: (res.meta && res.meta.cached) ? cachedLabel : defaultLabel,
            refreshAction: function () { runSentenceMeaning(sentence, courseTitle, true, inQuestion); }
          });
          return;
        }
      }
      if (res.error && res.error.kind === 'cancelled') return;
      var errKind = res.error ? res.error.kind : '';
      var msg = (res.error && global.AI && typeof AI.explainError === 'function')
        ? AI.explainError(res.error)
        : ((res.error && res.error.message) || '句意翻译失败，请稍后重试。');
      renderSentencePopover({
        status: 'error',
        sentence: sentence,
        error: msg,
        needsConfig: errKind === 'auth' || errKind === 'config',
        sourceLabel: defaultLabel,
        retryAction: function () { runSentenceMeaning(sentence, courseTitle, true, inQuestion); }
      });
    }).catch(function (err) {
      if (activeCtrl === ctrl) activeCtrl = null;
      if (mine !== activeGen || !isPopoverOpen()) return;
      if (err && err.name === 'AbortError') return;
      renderSentencePopover({
        status: 'error',
        sentence: sentence,
        error: '句意翻译异常：' + (err && err.message ? err.message : String(err || '未知错误')),
        sourceLabel: defaultLabel,
        retryAction: function () { runSentenceMeaning(sentence, courseTitle, true, inQuestion); }
      });
    });
  }

  function openSentenceMeaning(rawSentence, opts) {
    bindEvents();
    opts = opts || {};
    var sentence = String(rawSentence || '').replace(/\s+/g, ' ').trim().slice(0, 1200);
    if (!sentence) return false;
    var wl = wlApi();
    if (wl && typeof wl._prepareForSentence === 'function') {
      wl._prepareForSentence();
    }
    cancelPending();
    closeSelBar();
    activeMode = true;
    openScrollY = global.scrollY || (document.documentElement && document.documentElement.scrollTop) || 0;
    activeRect = cloneRect(opts.rect);
    activeAnchor = (!activeRect && opts.anchorNode && opts.anchorNode.isConnected !== false) ? opts.anchorNode : null;
    var courseTitle = String(opts.course || currentCourseTitle() || '').trim();
    runSentenceMeaning(sentence, courseTitle, !!opts.forceRefresh, opts.inQuestion);
    return true;
  }

  function elementOfNode(node) {
    return node && (node.nodeType === 1 ? node : node.parentElement || node.parentNode);
  }

  function tscApi() {
    return global.TextSelectionCore || null;
  }

  function capturePracticeSelection() {
    var wl = wlApi();
    var ctx = wl && typeof wl._getContext === 'function' ? wl._getContext() : null;
    if (!ctx) return null;
    var tsc = tscApi();
    if (tsc && typeof tsc.isPenOrInkBusy === 'function' && tsc.isPenOrInkBusy(null)) return null;
    var sel = null;
    try { sel = global.getSelection && global.getSelection(); } catch (e) { sel = null; }
    if (!sel || sel.isCollapsed || (sel.rangeCount != null && sel.rangeCount !== 1)) return null;
    var range = typeof sel.getRangeAt === 'function' ? sel.getRangeAt(0) : null;
    if (!range) return null;

    var view = document.getElementById && document.getElementById('view');
    if (!view || !view.contains) return null;
    var startEl = elementOfNode(range.startContainer);
    var endEl = elementOfNode(range.endContainer);
    var chosen = String(sel.toString() || '').replace(/\s+/g, ' ').trim();
    var effectiveRange = range;
    var rawRect = typeof range.getBoundingClientRect === 'function' ? range.getBoundingClientRect() : null;
    var rect = cloneRect(rawRect);

    var assistActive = !!(global.StudyAssist && typeof StudyAssist.identity === 'function' && StudyAssist.identity());
    var containerSel = ctx.mode === 'course'
      ? (assistActive ? '.course-question' : '.course-question,.card,.course-prose,.course-audio details')
      : (ctx.mode === 'remediation' ? '.card,details' : '.paper-question,.course-question');

    var needsTrim = !startEl || !endEl ||
      !view.contains(startEl) || !view.contains(endEl) ||
      (startEl.closest && startEl.closest(SEL_EXCLUDED)) ||
      (endEl.closest && endEl.closest(SEL_EXCLUDED)) ||
      !(startEl.closest && startEl.closest(containerSel)) ||
      !(endEl.closest && endEl.closest(containerSel));

    if (needsTrim) {
      if (!tsc || typeof tsc.trimRangeToValidText !== 'function') return null;
      var anchorContainer = (startEl && startEl.closest && startEl.closest(containerSel)) ||
        (endEl && endEl.closest && endEl.closest(containerSel)) || null;
      var trimmed = tsc.trimRangeToValidText(range, {
        root: anchorContainer || view,
        excludedSelector: SEL_EXCLUDED
      });
      if (!trimmed || !trimmed.text || !trimmed.startEl || !trimmed.endEl) return null;
      chosen = trimmed.text;
      startEl = trimmed.startEl;
      endEl = trimmed.endEl;
      effectiveRange = trimmed.range || range;
      if (trimmed.rect) rect = cloneRect(trimmed.rect);
    }

    if (!chosen || chosen.length < 2 || chosen.length > 1200) return null;
    if (!/[A-Za-z]/.test(chosen)) return null;
    if (!startEl || !endEl || !view.contains(startEl) || !view.contains(endEl)) return null;
    if ((startEl.closest && startEl.closest(SEL_EXCLUDED)) || (endEl.closest && endEl.closest(SEL_EXCLUDED))) return null;

    var startBox = startEl.closest ? startEl.closest(containerSel) : null;
    var endBox = endEl.closest ? endEl.closest(containerSel) : null;
    if (!startBox || !endBox) return null;
    /* 严防跨题混合：起止落在两道不同题内时仅按起点所在题裁剪 */
    if (startBox !== endBox && tsc && typeof tsc.trimRangeToValidText === 'function') {
      var singleTrim = tsc.trimRangeToValidText(range, {
        root: startBox,
        excludedSelector: SEL_EXCLUDED
      });
      if (!singleTrim || !singleTrim.text) return null;
      chosen = singleTrim.text;
      startEl = singleTrim.startEl || startEl;
      endEl = singleTrim.endEl || startEl;
      effectiveRange = singleTrim.range || effectiveRange;
      if (singleTrim.rect) rect = cloneRect(singleTrim.rect);
    }

    /* 课程已提交题且 StudyAssist 处于激活态时，直接静态让权给 StudyAssist 统一浮条，彻底杜绝监听先后导致的双浮条叠压 */
    if (ctx.mode === 'course' &&
      startBox.classList && startBox.classList.contains('is-submitted') &&
      assistActive) {
      return null;
    }

    if (!rect || (rect.width === 0 && rect.height === 0)) {
      rect = cloneRect(startEl.getBoundingClientRect ? startEl.getBoundingClientRect() : null);
    }

    /* 单个英文词：不弹句子浮条；若来自真实拖选，返回 single_word 交由离线点词气泡兜底 */
    if (!/\s/.test(chosen) && wl && typeof wl.normalizeWord === 'function') {
      var singleNorm = wl.normalizeWord(chosen);
      if (singleNorm) {
        var allowedSingle = typeof wl.shouldLookupToken === 'function' ? wl.shouldLookupToken(chosen) : true;
        return allowedSingle ? {
          kind: 'single_word',
          word: singleNorm,
          rect: rect,
          anchorNode: startEl
        } : null;
      }
    }

    var expanded = (tsc && typeof tsc.expandRangeToSentence === 'function')
      ? tsc.expandRangeToSentence(effectiveRange, chosen)
      : null;

    return {
      kind: 'sentence',
      text: chosen,
      rect: rect,
      anchorNode: startEl,
      course: currentCourseTitle(),
      expanded: expanded
    };
  }

  function showSelBar(snap) {
    if (!snap || !snap.text) {
      closeSelBar();
      return;
    }
    pendingSnap = snap;
    var bar = ensureSelBar();
    UI.clear(bar);
    var transBtn = h('button.wl-sel-btn', {
      type: 'button',
      text: '翻译句意',
      title: '弹窗只显示中文句意（不精翻、不泄题）',
      onclick: function (e) {
        if (e && e.preventDefault) e.preventDefault();
        if (e && e.stopPropagation) e.stopPropagation();
        var s = pendingSnap || snap;
        closeSelBar();
        openSentenceMeaning(s.text, { rect: s.rect, course: s.course, anchorNode: s.anchorNode });
      }
    });
    bar.appendChild(transBtn);

    if (snap.expanded && snap.expanded.canExpand && snap.expanded.text) {
      var expandBtn = h('button.wl-sel-btn.wl-sel-btn-sub', {
        type: 'button',
        text: '译整句',
        title: '自动扩选所在完整英文句并翻译句意',
        onclick: function (e) {
          if (e && e.preventDefault) e.preventDefault();
          if (e && e.stopPropagation) e.stopPropagation();
          var s = pendingSnap || snap;
          var exp = s && s.expanded;
          closeSelBar();
          if (!exp || !exp.text) return;
          var tsc = tscApi();
          if (exp.range && tsc && typeof tsc.applyRangeToSelection === 'function') {
            tsc.applyRangeToSelection(exp.range, { silent: true });
          } else if (tsc && typeof tsc.suppressNextSelectionSettle === 'function') {
            tsc.suppressNextSelectionSettle(260);
          }
          openSentenceMeaning(exp.text, {
            rect: exp.rect || s.rect,
            course: s.course,
            anchorNode: exp.block || s.anchorNode
          });
        }
      });
      bar.appendChild(expandBtn);
    }

    bar.hidden = false;
    if (bar.removeAttribute) bar.removeAttribute('hidden');

    var vw = (document.documentElement && document.documentElement.clientWidth) || global.innerWidth || 1024;
    var vh = (document.documentElement && document.documentElement.clientHeight) || global.innerHeight || 768;
    bar.style.left = '12px';
    bar.style.top = '12px';
    var bounds = bar.getBoundingClientRect ? bar.getBoundingClientRect() : { width: 108, height: 38 };
    var bw = bounds.width > 20 ? bounds.width : 108;
    var bh = bounds.height > 16 ? bounds.height : 38;
    var r = snap.rect || { left: Math.round(vw / 2) - 40, right: Math.round(vw / 2) + 40, top: 120, bottom: 144, width: 80, height: 24 };
    var minTop = (document.body && document.body.classList && document.body.classList.contains('focus-mode-active')) ? 14 : 60;
    var aboveTop = Math.round(r.top - bh - 8);
    var belowTop = Math.round(r.bottom + 8);
    var top = aboveTop >= minTop
      ? aboveTop
      : Math.max(12, Math.min(vh - bh - 12, belowTop));
    var left = Math.round(r.left + (r.width || 0) / 2 - bw / 2);
    left = Math.max(12, Math.min(vw - bw - 12, left));
    bar.style.left = left + 'px';
    bar.style.top = top + 'px';
  }

  function handleSelectionChange() {
    var snap = capturePracticeSelection();
    if (!snap) {
      closeSelBar();
      return;
    }
    var wl = wlApi();
    if (snap.kind === 'single_word') {
      closeSelBar();
      var tsc = tscApi();
      /* 仅当来自真实拖动选单字时自动兜底弹词气泡，彻底消除“拖选单字两边都不理”黑洞 */
      if (tsc && typeof tsc.isRecentDrag === 'function' && tsc.isRecentDrag() && wl && typeof wl.openWordAtRect === 'function') {
        wl.openWordAtRect(snap.word, snap.rect, snap.anchorNode);
      }
      return;
    }
    if (wl && typeof wl.isOpen === 'function' && wl.isOpen() && !activeMode && typeof wl._prepareForSentence === 'function') {
      wl._prepareForSentence();
    }
    showSelBar(snap);
  }

  function selectSentenceAtPoint(clientX, clientY, target) {
    var tsc = tscApi();
    if (!tsc || typeof tsc.findSentenceAtPoint !== 'function') return false;
    var found = tsc.findSentenceAtPoint(clientX, clientY, target);
    if (!found || !found.text) return false;
    /* 三击或 Alt+单击命中整句后，立刻收起之前第 1 击弹出的单字释义气泡并取消在途查词，绝不残留 */
    var wl = wlApi();
    if (wl && typeof wl._prepareForSentence === 'function') {
      wl._prepareForSentence();
    }
    if (found.range && typeof tsc.applyRangeToSelection === 'function') {
      tsc.applyRangeToSelection(found.range, { silent: true });
    }
    if (typeof tsc.markSyntheticDragSuppress === 'function') {
      tsc.markSyntheticDragSuppress(360);
    }
    /* 讲义区或已提交题优先唤醒 StudyAssist 统一浮条；未提交题/试卷/补习唤醒句意浮条 */
    if (global.StudyAssist && typeof StudyAssist.refreshSelection === 'function') {
      StudyAssist.refreshSelection();
      if (typeof StudyAssist.hasPopup === 'function' && StudyAssist.hasPopup()) {
        closeSelBar();
        return true;
      }
    }
    if (wl && typeof wl._getContext === 'function' && wl._getContext()) {
      handleSelectionChange();
      if (hasSelBar()) return true;
      /* 极简环境兜底：直接弹句意浮条 */
      showSelBar({
        kind: 'sentence',
        text: found.text,
        rect: found.rect,
        anchorNode: found.anchorNode || target,
        course: currentCourseTitle(),
        expanded: null
      });
      return true;
    }
    return false;
  }

  function containsSelBar(target) {
    return !!(selBar && !selBar.hidden && selBar.contains && selBar.contains(target));
  }

  function onScroll() {
    if (hasSelBar()) closeSelBar();
    if (!isPopoverOpen()) return false;
    var curY = global.scrollY || (document.documentElement && document.documentElement.scrollTop) || 0;
    if (Math.abs(curY - openScrollY) > 160) {
      closeInternal(false);
      return true;
    }
    positionSentencePopover(true);
    return true;
  }

  function bindEvents() {
    if (eventsBound || typeof document === 'undefined' || !document.addEventListener) return;
    eventsBound = true;
    document.addEventListener('mouseup', function (e) {
      if (!e || (e.button != null && e.button !== 0)) return;
      if (e.detail >= 3) return;
      var box = getPopover();
      var t = e.target;
      if ((box && box.contains && box.contains(t)) || (selBar && selBar.contains && selBar.contains(t)) || (t && t.closest && t.closest('.study-selection-menu'))) return;
      handleSelectionChange();
    });
    document.addEventListener('pointerup', function (e) {
      if (!e || e.pointerType === 'mouse') return;
      if (e.button != null && e.button !== 0) return;
      var box = getPopover();
      var t = e.target;
      if ((box && box.contains && box.contains(t)) || (selBar && selBar.contains && selBar.contains(t)) || (t && t.closest && t.closest('.study-selection-menu'))) return;
      handleSelectionChange();
    });
    document.addEventListener('keyup', function (e) {
      if (!e) return;
      if (e.key === 'Shift' || (e.key && e.key.indexOf('Arrow') === 0)) {
        handleSelectionChange();
      }
    });
    var tsc = tscApi();
    if (tsc && typeof tsc.onSelectionSettled === 'function') {
      tsc.onSelectionSettled(function () {
        var wl = wlApi();
        if (isPopoverOpen() || (wl && typeof wl.isOpen === 'function' && wl.isOpen())) return;
        if (tsc.hasNonCollapsedSelection() || hasSelBar()) {
          handleSelectionChange();
        }
      });
    }
  }

  var api = {
    openSentenceMeaning: openSentenceMeaning,
    selectSentenceAtPoint: selectSentenceAtPoint,
    refreshSelection: handleSelectionChange,
    close: closeInternal,
    closeSelBar: closeSelBar,
    hasSelBar: hasSelBar,
    containsSelBar: containsSelBar,
    isSentenceMode: function () { return activeMode; },
    onScroll: onScroll,
    bindEvents: bindEvents
  };

  global.WordLookupSentence = api;
  if (global.WordLookup && typeof global.WordLookup._attachSentenceModule === 'function') {
    global.WordLookup._attachSentenceModule(api);
  }
  bindEvents();
})(window);
