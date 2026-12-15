/* ==========================================================================
   word-lookup.js — 英语练习区「只查单词、绝不泄题」点词气泡与轻量生词本
   ---------------------------------------------------------------------------
   1. 仅在英语练习场景激活（courseStudy 英语课练习区 / 英语错题补习 / 英语试卷 / 英语专题练），
      绝不干扰其他学科，也绝不放开练习区「问 AI / 翻译句子」拦截。
   2. 优先使用本机已载入的 WORD_LIST_3500（3668 词）+ WORD_LIST（700 词）+ 补充高频与语法词
      + 词形还原离线 0ms 秒查；仅当本地未命中且在线 AI 已配置时，走单字 AI 速查并永久缓存在本机。
   3. 在线速查严格仅传单个英文词（绝不传题干、选项、上下文），从结构上杜绝泄题。
   4. 查词与记入生词本严格遵守 B2 边界：零掌握度证据写入、不记 hint_used、不污染 progress/starMap。
   ========================================================================== */
(function (global) {
  'use strict';

  var h = UI.h;
  var NOTEBOOK_LIMIT = 500;

  /* 常见语法句型缩写、机构/考试简称与单字母标签，不作为可点查单词包装 */
  var SKIP_UPPER = {
    SV: 1, SP: 1, SVO: 1, SVOO: 1, SVOC: 1, SVA: 1, SVOA: 1, SVC: 1,
    IO: 1, DO: 1, OC: 1, OK: 1, ID: 1, AI: 1, US: 1, UK: 1, TV: 1, CD: 1,
    AM: 1, PM: 1, AD: 1, BC: 1, NO: 1, VS: 1, ETC: 1,
    WHO: 1, SAT: 1, ACT: 1, GRE: 1, IELTS: 1, TOEFL: 1, CET: 1,
    GDP: 1, CEO: 1, UNESCO: 1, NASA: 1, BBC: 1, VOA: 1, CNN: 1,
    IT: 1, PC: 1, VR: 1, AR: 1, LED: 1, GPS: 1, DNA: 1, RNA: 1,
    ATP: 1, PH: 1, PE: 1, UN: 1, EU: 1, NBA: 1, VIP: 1, DIY: 1, FAQ: 1, PDF: 1
  };

  /* 极高频功能词：仍可随时点击查义，但静止时不显示虚下划线，保持真题卷面清爽 */
  var FUNCTION_WORDS = {
    an: 1, the: 1, of: 1, to: 1, in: 1, on: 1, at: 1, for: 1, by: 1, with: 1,
    from: 1, as: 1, is: 1, am: 1, are: 1, was: 1, were: 1, be: 1, been: 1,
    do: 1, does: 1, did: 1, have: 1, has: 1, had: 1, and: 1, or: 1, but: 1,
    if: 1, so: 1, it: 1, its: 1, he: 1, she: 1, we: 1, they: 1, you: 1,
    me: 1, my: 1, his: 1, her: 1, our: 1, their: 1, your: 1, us: 1, them: 1,
    him: 1, this: 1, that: 1, these: 1, those: 1, who: 1, which: 1, what: 1,
    not: 1, no: 1, all: 1, can: 1, will: 1, would: 1, should: 1, could: 1,
    may: 1, might: 1, must: 1, into: 1, out: 1, up: 1, than: 1, then: 1, when: 1
  };

  var popover = null;
  var activeAnchor = null;
  var activeRect = null;
  var activeWordLower = '';
  var activeGen = 0;
  var activeCtrl = null;
  var openScrollY = 0;
  var eventsBound = false;
  var currentContext = null;
  var sentenceMod = null;

  var LOOKUP_EXCLUDED_SEL =
    'button, a, input, textarea, select, option, summary, .wl-practice-bar, .wl-popover, .wl-sel-bar, ' +
    '.study-selection-menu, .study-assist-panel, .hw-pad-root, .hw-dual-overlay, .hw-slot-stage, .hw-ime-root, ' +
    '.scratchpad-panel, .scratchpad-annot-bar, .katex, .course-feedback, .ai-grading-card, .fb-flow, ' +
    '.q-followup, .q-attr, .math-answer-preview, .submitted-answer-box, .en-zh-instruction, .en-zh-chunks, ' +
    '.en-meaning-panel, .q-hint-panel, .lesson-practice-guide, .teaching-kicker, .topic-tags';

  /* ---------------- 词典引擎委托（word-lookup-dict.js） ---------------- */
  function dictApi() {
    return global.WordLookupDict || null;
  }

  function normalizeWord(raw) {
    var d = dictApi();
    if (d && typeof d.normalizeWord === 'function') return d.normalizeWord(raw);
    var s = String(raw || '').trim().replace(/[\u2018\u2019]/g, "'").replace(/^[^A-Za-z]+|[^A-Za-z']+$/g, '');
    if (s.length > 1 && s.charAt(s.length - 1) === "'") s = s.slice(0, -1);
    return /^[A-Za-z][A-Za-z'-]{0,39}$/.test(s) ? s : '';
  }

  function cleanMeaning(raw) {
    var d = dictApi();
    if (d && typeof d.cleanMeaning === 'function') return d.cleanMeaning(raw);
    return String(raw || '').replace(/\s+/g, ' ').trim();
  }

  function splitPosMeaning(pos, meaning) {
    var d = dictApi();
    if (d && typeof d.splitPosMeaning === 'function') return d.splitPosMeaning(pos, meaning);
    return { pos: String(pos || '').trim(), meaning: String(meaning || '').trim() };
  }

  function lookupLocal(rawWord) {
    var d = dictApi();
    if (d && typeof d.lookupLocal === 'function') return d.lookupLocal(rawWord);
    return { hit: false, word: normalizeWord(rawWord), lower: normalizeWord(rawWord).toLowerCase(), clue: '' };
  }

  function saveAiCacheEntry(lowerKey, data) {
    var d = dictApi();
    if (d && typeof d.saveAiCacheEntry === 'function') d.saveAiCacheEntry(lowerKey, data);
  }

  /* ---------------- 生词本（存于 Store.ui.vocabNotebook，不碰掌握度） ---------------- */
  function uiState() {
    if (!global.Store || typeof Store.get !== 'function') return null;
    var s = Store.get();
    if (!s) return null;
    if (!s.ui || typeof s.ui !== 'object') s.ui = {};
    return s.ui;
  }

  function getNotebook() {
    var ui = uiState();
    if (!ui) return [];
    if (!Array.isArray(ui.vocabNotebook)) return [];
    return ui.vocabNotebook.filter(function (x) { return x && typeof x === 'object' && x.word; });
  }

  function notebookKey(entry) {
    var base = (entry && (entry.lemma || entry.word)) || '';
    return String(base).trim().toLowerCase();
  }

  function isInNotebook(rawWordOrKey) {
    var key = String(rawWordOrKey || '').trim().toLowerCase();
    if (!key) return false;
    var list = getNotebook();
    for (var i = 0; i < list.length; i++) {
      if (notebookKey(list[i]) === key || String(list[i].word || '').toLowerCase() === key) return true;
    }
    return false;
  }

  function saveToNotebook(entry) {
    var ui = uiState();
    if (!ui || !entry || !entry.word) return false;
    if (!Array.isArray(ui.vocabNotebook)) ui.vocabNotebook = [];
    var key = notebookKey(entry);
    if (!key) return false;
    var next = {
      word: String(entry.word).trim(),
      lemma: String(entry.lemma || entry.word).trim(),
      phonetic: String(entry.phonetic || '').trim(),
      pos: String(entry.pos || '').trim(),
      meaning: String(entry.meaning || '').trim(),
      courseTitle: String(entry.courseTitle || currentCourseTitle() || '').trim(),
      addedAt: new Date().toISOString()
    };
    ui.vocabNotebook = ui.vocabNotebook.filter(function (x) {
      return x && notebookKey(x) !== key && String(x.word || '').toLowerCase() !== key;
    });
    ui.vocabNotebook.unshift(next);
    if (ui.vocabNotebook.length > NOTEBOOK_LIMIT) {
      ui.vocabNotebook = ui.vocabNotebook.slice(0, NOTEBOOK_LIMIT);
    }
    if (global.Store && typeof Store.save === 'function') Store.save(true);
    syncBarCount();
    return true;
  }

  function removeFromNotebook(rawKey) {
    var ui = uiState();
    if (!ui || !Array.isArray(ui.vocabNotebook)) return false;
    var key = String(rawKey || '').trim().toLowerCase();
    var before = ui.vocabNotebook.length;
    ui.vocabNotebook = ui.vocabNotebook.filter(function (x) {
      return x && notebookKey(x) !== key && String(x.word || '').toLowerCase() !== key;
    });
    if (ui.vocabNotebook.length !== before) {
      if (global.Store && typeof Store.save === 'function') Store.save(true);
      syncBarCount();
      return true;
    }
    return false;
  }

  function isOptionClickMode() {
    var ui = uiState();
    return !(ui && ui.wordLookupOptionClick === false);
  }

  function barPromptText(optOn) {
    return optOn
      ? '已开启选项查词 · 轻点英文词查义，拖选或三击/Alt+单击译整句（点圆点或空白选答案）'
      : '点词查义已开启 · 轻点题干生词即查，选项双击可查，拖选或三击/Alt+单击译整句（不泄题、不计提示）';
  }

  function setOptionClickMode(enabled) {
    var ui = uiState();
    var val = !!enabled;
    if (ui) {
      ui.wordLookupOptionClick = val;
      if (global.Store && typeof Store.save === 'function') Store.save(true);
    }
    var view = document.getElementById('view');
    if (view && view.classList) view.classList.toggle('wl-option-click-on', val);
    var btns = document.querySelectorAll ? document.querySelectorAll('.wl-opt-toggle') : [];
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', val ? 'true' : 'false');
      if (btns[i].classList) btns[i].classList.toggle('is-active', val);
    }
    var texts = document.querySelectorAll ? document.querySelectorAll('.wl-bar-text') : [];
    var txt = barPromptText(val);
    for (var j = 0; j < texts.length; j++) {
      texts[j].textContent = txt;
    }
  }

  function syncBarCount() {
    var count = getNotebook().length;
    var btns = document.querySelectorAll ? document.querySelectorAll('.wl-nb-btn') : [];
    for (var i = 0; i < btns.length; i++) {
      btns[i].textContent = count > 0 ? ('生词本 (' + count + ')') : '生词本';
    }
    var recCounts = document.querySelectorAll ? document.querySelectorAll('[data-wl-nb-count]') : [];
    for (var k = 0; k < recCounts.length; k++) {
      recCounts[k].textContent = String(count);
    }
  }

  function createSpeakerIcon() {
    if (typeof document !== 'undefined' && typeof document.createElementNS === 'function') {
      var ns = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('class', 'wl-svg-icon');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('width', '14');
      svg.setAttribute('height', '14');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '2');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      svg.setAttribute('aria-hidden', 'true');
      var p1 = document.createElementNS(ns, 'polygon');
      p1.setAttribute('points', '11 5 6 9 2 9 2 15 6 15 11 19 11 5');
      var p2 = document.createElementNS(ns, 'path');
      p2.setAttribute('d', 'M15.54 8.46a5 5 0 0 1 0 7.07');
      var p3 = document.createElementNS(ns, 'path');
      p3.setAttribute('d', 'M19.07 4.93a10 10 0 0 1 0 14.14');
      svg.appendChild(p1);
      svg.appendChild(p2);
      svg.appendChild(p3);
      return svg;
    }
    return h('span', { text: '读' });
  }

  /* 语音朗读与词性解析由 WordLookupDict 提供 */

  /* ---------------- 语音朗读（离线浏览器 TTS，平滑降级） ---------------- */
  function canSpeak() {
    return !!(global.speechSynthesis && typeof global.speechSynthesis.speak === 'function' && typeof global.SpeechSynthesisUtterance === 'function');
  }

  function speakWord(word) {
    if (!canSpeak() || !word) return;
    try {
      global.speechSynthesis.cancel();
      var u = new global.SpeechSynthesisUtterance(String(word));
      u.lang = 'en-US';
      u.rate = 0.92;
      global.speechSynthesis.speak(u);
    } catch (e) { /* ignore speech errors */ }
  }

  /* ---------------- 英语练习场景判定 ---------------- */
  function currentCourseTitle() {
    var h2 = document.querySelector && document.querySelector('#view .teaching-header h2, #view .library-heading h2, #view h2');
    return h2 && h2.textContent ? String(h2.textContent).trim() : '';
  }

  function detectEnglishPracticeContext(page) {
    var cur = page || (global.App && typeof App.current === 'function' ? App.current() : '');
    var S = global.Store && typeof Store.get === 'function' ? Store.get() : null;
    var ui = (S && S.ui) || {};

    if (cur === 'courseStudy') {
      var ctxId = ui.contentContext || 'K:GRAM-0001';
      if (/^[KM]:/.test(ctxId)) {
        return { page: cur, mode: 'course' };
      }
      return null;
    }
    if (cur === 'remediationStudy') {
      var rem = global.Remediation && typeof Remediation.state === 'function'
        ? Remediation.state()[ui.remediationId] : null;
      if (rem && rem.subject === 'english') {
        return { page: cur, mode: 'remediation' };
      }
      return null;
    }
    if (cur === 'paperStudy') {
      var paper = global.Papers && typeof Papers.get === 'function'
        ? Papers.get(ui.paperId) : null;
      if (paper && paper.subject === 'english') {
        return { page: cur, mode: 'paper' };
      }
      return null;
    }
    if (cur === 'topicTest') {
      var tt = ui.topicTest;
      var run = global.TopicTest && typeof TopicTest.get === 'function' && tt && tt.runId
        ? TopicTest.get(tt.runId) : null;
      /* 限时模拟考场交卷前保持拟真考场，其余专题练及交卷后均开放点词查义 */
      if (run && run.subject === 'english' && (run.kind !== 'mock' || !!run.submittedAt)) {
        return { page: cur, mode: 'topic' };
      }
      return null;
    }
    return null;
  }

  /* ---------------- 零 DOM 侵入英文可查区探测（不切碎任何文本节点） ---------------- */
  function isSkippedNode(node) {
    if (!node || node.nodeType !== 1) return false;
    var tag = node.tagName;
    if (/^(BUTTON|INPUT|TEXTAREA|SELECT|OPTION|SCRIPT|STYLE|SVG|CANVAS|AUDIO|VIDEO|SUMMARY)$/.test(tag)) {
      return true;
    }
    if (node.classList && (
      node.classList.contains('wl-practice-bar') ||
      node.classList.contains('katex') ||
      node.classList.contains('course-feedback') ||
      node.classList.contains('ai-grading-card') ||
      node.classList.contains('teaching-kicker') ||
      node.classList.contains('topic-tags') ||
      node.classList.contains('en-zh-instruction') ||
      node.classList.contains('en-zh-chunks') ||
      node.classList.contains('en-meaning-panel') ||
      node.classList.contains('q-hint-panel')
    )) {
      return true;
    }
    return false;
  }

  function shouldWrapToken(token) {
    if (!token || token.length < 2) return false;
    var norm = normalizeWord(token);
    if (!norm || norm.length < 2) return false;
    /* 过滤全大写句型代码、常见机构/考试缩写与短缩写（如 SVOC / WHO / SAT / IO / DO） */
    if (/^[A-Z]+$/.test(norm) && (SKIP_UPPER[norm] || norm.length <= 2)) return false;
    return /^[A-Za-z][A-Za-z'-]{1,39}$/.test(norm);
  }

  function textHasLookupWord(raw) {
    if (!raw || !/[A-Za-z\u00c0-\u00ff]{2}/.test(raw)) return false;
    var re = /([A-Za-z\u00c0-\u00ff]+(?:[-'\u2019][A-Za-z\u00c0-\u00ff]+)*)/g;
    var m;
    while ((m = re.exec(raw)) !== null) {
      if (m.index > 0 && /\d/.test(raw.charAt(m.index - 1))) continue;
      if (shouldWrapToken(m[1])) return true;
    }
    return false;
  }

  function elementHasLookupWord(rootEl) {
    if (!rootEl || rootEl.nodeType !== 1) return false;
    var found = false;
    function walk(n) {
      if (found || !n) return;
      if (n.nodeType === 3) {
        if (textHasLookupWord(n.textContent || '')) found = true;
        return;
      }
      if (n.nodeType !== 1 || isSkippedNode(n)) return;
      var kids = n.childNodes || [];
      for (var i = 0; i < kids.length; i++) {
        walk(kids[i]);
        if (found) return;
      }
    }
    walk(rootEl);
    return found;
  }

  function questionSectionHasLookupWord(sec) {
    if (!sec || !sec.querySelectorAll) return false;
    var targets = sec.querySelectorAll('.course-prompt, .question-context, label.answer-option > span, details > p');
    for (var i = 0; i < targets.length; i++) {
      var el = targets[i];
      if (el.closest && el.closest('.course-feedback, .ai-grading-card, .fb-flow, .lesson-practice-guide, .q-followup, .q-attr, .math-answer-preview, .submitted-answer-box, .en-zh-instruction, .en-meaning-panel, .q-hint-panel')) continue;
      if (elementHasLookupWord(el)) return true;
    }
    return false;
  }

  function buildPracticeBar() {
    var optOn = isOptionClickMode();
    var nbCount = getNotebook().length;
    var optBtn = h('button.wl-pill-btn.wl-opt-toggle' + (optOn ? '.is-active' : ''), {
      type: 'button',
      'aria-pressed': optOn ? 'true' : 'false',
      title: '开启后，选项里的英文词也可直接单击查义；点圆点或字母 A/B/C/D 选答案',
      text: '选项单击查词',
      onclick: function () {
        setOptionClickMode(!isOptionClickMode());
      }
    });
    var nbBtn = h('button.wl-pill-btn.wl-nb-btn', {
      type: 'button',
      title: '查看并导出你在练习中收集的生词',
      text: nbCount > 0 ? ('生词本 (' + nbCount + ')') : '生词本',
      onclick: function () { openNotebook(); }
    });
    return h('div.wl-practice-bar', { role: 'note', 'aria-label': '英语练习点词查义提示' }, [
      h('div.wl-bar-left', [
        h('span.wl-bar-dot', { 'aria-hidden': 'true' }),
        h('span.wl-bar-text', { text: barPromptText(optOn) })
      ]),
      h('div.wl-bar-actions', [optBtn, nbBtn])
    ]);
  }

  /* ---------------- 浮空点词气泡 ---------------- */
  function ensurePopover() {
    if (popover) return popover;
    popover = h('div#wordLookupPopover.wl-popover', {
      role: 'dialog',
      'aria-label': '单词释义气泡',
      hidden: true
    });
    document.body.appendChild(popover);
    return popover;
  }

  function closeSelBar() {
    if (sentenceMod && typeof sentenceMod.closeSelBar === 'function') sentenceMod.closeSelBar();
  }

  function hasSelBar() {
    return !!(sentenceMod && typeof sentenceMod.hasSelBar === 'function' && sentenceMod.hasSelBar());
  }

  var scrollPosRaf = null;

  function clearActiveAnchor() {
    if (activeAnchor && activeAnchor.classList) {
      activeAnchor.classList.remove('is-wl-active');
    }
    activeAnchor = null;
    activeRect = null;
    activeWordLower = '';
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

  function cancelPendingLookup() {
    activeGen++;
    if (activeCtrl) {
      try { activeCtrl.abort(); } catch (e) { /* ignore */ }
      activeCtrl = null;
    }
  }

  function prepareForSentence() {
    cancelPendingLookup();
    clearActiveAnchor();
    if (popover) {
      popover.hidden = true;
      if (popover.setAttribute) popover.setAttribute('hidden', '');
    }
  }

  function close() {
    cancelPendingLookup();
    if (sentenceMod && typeof sentenceMod.close === 'function') sentenceMod.close(false);
    if (scrollPosRaf != null && typeof global.cancelAnimationFrame === 'function') {
      global.cancelAnimationFrame(scrollPosRaf);
      scrollPosRaf = null;
    }
    clearActiveAnchor();
    if (popover) {
      popover.hidden = true;
      if (popover.setAttribute) popover.setAttribute('hidden', '');
      if (popover.classList) popover.classList.remove('wl-popover-sentence');
    }
  }

  function isOpen() {
    return !!(popover && !popover.hidden);
  }

  function positionPopover(anchorEl, isReposition) {
    if (!popover || popover.hidden) return;
    if (anchorEl && anchorEl.isConnected === false) {
      close();
      return;
    }
    var vw = (document.documentElement && document.documentElement.clientWidth) || global.innerWidth || 1024;
    var vh = (document.documentElement && document.documentElement.clientHeight) || global.innerHeight || 768;
    var rect = null;
    if (activeRect) {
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
    } else if (anchorEl && anchorEl.getBoundingClientRect) {
      rect = anchorEl.getBoundingClientRect();
    } else {
      rect = { left: Math.round(vw / 2) - 40, right: Math.round(vw / 2) + 40, top: 120, bottom: 144, width: 80, height: 24 };
    }
    if (!isReposition) {
      popover.style.left = '12px';
      popover.style.top = '12px';
    }
    var box = popover.getBoundingClientRect ? popover.getBoundingClientRect() : { width: 320, height: 150 };
    var pw = box.width > 40 ? box.width : 320;
    var ph = box.height > 40 ? box.height : 150;
    var left = Math.round(rect.left + (rect.width || 0) / 2 - pw / 2);
    left = Math.max(12, Math.min(vw - pw - 12, left));
    /* 上方空间充足时优先向上弹出，避免遮挡下方题干行与选项；放不下时再向下翻转 */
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
    popover.style.left = left + 'px';
    popover.style.top = top + 'px';
    if (popover.classList) popover.classList.toggle('is-above', placedAbove);
  }

  function renderPopoverContent(state) {
    var box = ensurePopover();
    if (sentenceMod && typeof sentenceMod.close === 'function') sentenceMod.close(true);
    if (box.classList) box.classList.remove('wl-popover-sentence');
    if (box.setAttribute) box.setAttribute('aria-label', '单词释义气泡');
    UI.clear(box);

    var headLeft = [
      h('strong.wl-headword', { text: state.word || '' })
    ];
    if (state.phonetic) {
      headLeft.push(h('span.wl-phonetic', { text: '/' + state.phonetic + '/' }));
    }
    if (canSpeak() && state.word) {
      headLeft.push(h('button.wl-icon-btn.wl-speak-btn', {
        type: 'button',
        title: '朗读发音',
        'aria-label': '朗读单词 ' + state.word,
        onclick: function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          speakWord(state.lemma || state.word);
        }
      }, [createSpeakerIcon()]));
    }
    var closeBtn = h('button.wl-icon-btn.wl-close-btn', {
      type: 'button',
      'aria-label': '关闭查词气泡',
      title: '关闭（Esc）',
      text: '×',
      onclick: function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        close();
      }
    });
    box.appendChild(h('div.wl-head', [
      h('div.wl-head-left', headLeft),
      closeBtn
    ]));

    /* 原型与变形提示 */
    if (state.lemma && state.lemma.toLowerCase() !== String(state.word || '').toLowerCase()) {
      box.appendChild(h('div.wl-lemma-row', {
        text: '原型：' + state.lemma + (state.formLabel ? (' · ' + state.formLabel) : '')
      }));
    } else if (state.formLabel) {
      box.appendChild(h('div.wl-lemma-row', { text: state.formLabel }));
    }

    /* 释义主体 */
    if (state.status === 'loading') {
      box.appendChild(h('div.wl-loading', [
        h('span.wl-spinner', { 'aria-hidden': 'true' }),
        h('span', { text: '正在速查该词释义（仅查单词，不涉题干）…' })
      ]));
      if (state.clue) {
        box.appendChild(h('p.wl-clue', { text: '词根参考：' + state.clue }));
      }
    } else if (state.status === 'ready') {
      var parsed = splitPosMeaning(state.pos, state.meaning);
      var meanRow = [];
      if (parsed.pos) meanRow.push(h('span.wl-pos', { text: parsed.pos }));
      meanRow.push(h('span.wl-meaning-text', { text: parsed.meaning || '' }));
      box.appendChild(h('div.wl-meaning', meanRow));
      if (state.family) {
        box.appendChild(h('p.wl-family', { text: '同根提示：' + state.family }));
      }
    } else {
      if (state.clue) {
        box.appendChild(h('p.wl-clue', { text: '词根参考：' + state.clue }));
      }
      box.appendChild(h('p.wl-error', { text: state.error || '本地高考 3500 词库暂未收录该词。' }));
      if (state.retryAction || state.needsConfig) {
        var errActs = [];
        if (state.retryAction) {
          errActs.push(h('button.wl-mini-btn', {
            type: 'button',
            text: '重试速查',
            onclick: function () { state.retryAction(); }
          }));
        }
        if (state.needsConfig && global.App && typeof App.go === 'function') {
          errActs.push(h('button.wl-mini-btn', {
            type: 'button',
            text: '前往设置 AI',
            onclick: function () { close(); App.go('settings'); }
          }));
        }
        box.appendChild(h('div.wl-err-actions', errActs));
      }
    }

    /* 底栏：防泄题来源标签 + 一键记入生词本 */
    var saveKey = String((state.lemma || state.word || '')).toLowerCase();
    var saved = isInNotebook(saveKey);
    var saveBtn = h('button.wl-save-btn' + (saved ? '.is-saved' : ''), {
      type: 'button',
      text: saved ? '✓ 已入生词本' : '＋ 记入生词本',
      onclick: function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        if (isInNotebook(saveKey)) {
          removeFromNotebook(saveKey);
          if (global.UI && UI.toast) UI.toast('已从练习生词本移除');
        } else {
          saveToNotebook({
            word: state.word,
            lemma: state.lemma || state.word,
            phonetic: state.phonetic || '',
            pos: state.pos || '',
            meaning: state.meaning || (state.clue ? ('词根参考：' + state.clue) : '（待补充释义）')
          });
          if (global.UI && UI.toast) UI.toast('已记入练习生词本');
        }
        renderPopoverContent(state);
        positionPopover(activeAnchor);
      }
    });

    var footLeft = h('span.wl-source-tag', {
      text: state.sourceLabel || '仅查词义 · 绝不泄题'
    });
    box.appendChild(h('div.wl-foot', [footLeft, saveBtn]));

    box.hidden = false;
    if (box.removeAttribute) box.removeAttribute('hidden');
    positionPopover(activeAnchor);
  }

  function isAiReadyForLookup() {
    if (!global.AI || typeof AI.lookupEnglishWord !== 'function') return false;
    if (typeof AI.isConfigured === 'function') return AI.isConfigured();
    var st = typeof AI.state === 'function' ? AI.state() : {};
    return !!(AI.available && AI.available() && st && st.status && st.status.configured);
  }

  function runAiLookup(word, lower, clue) {
    cancelPendingLookup();
    var mine = ++activeGen;
    var AbortCtor = typeof AbortController === 'function' ? AbortController : global.AbortController;
    var ctrl = typeof AbortCtor === 'function' ? new AbortCtor() : null;
    activeCtrl = ctrl;
    var reqId = ('wl_' + lower.replace(/[^a-z0-9]/g, '') + '_' + Date.now().toString(36)).slice(0, 120);

    renderPopoverContent({
      status: 'loading',
      word: word,
      lemma: word,
      clue: clue,
      sourceLabel: '仅查单词 · AI 速查中'
    });

    Promise.resolve().then(function () {
      if (mine !== activeGen || !isOpen()) return null;
      return AI.lookupEnglishWord(word, {
        signal: ctrl ? ctrl.signal : undefined,
        requestId: reqId
      });
    }).then(function (res) {
      if (activeCtrl === ctrl) activeCtrl = null;
      if (!res || mine !== activeGen || !isOpen()) return;
      if (res && res.ok && res.data && res.data.meaning) {
        saveAiCacheEntry(lower, res.data);
        /* 若该词之前在离线时以占位文案存入生词本，自动回填真实释义与音标 */
        var nbUi = uiState();
        if (nbUi && Array.isArray(nbUi.vocabNotebook)) {
          var nbChanged = false;
          var lemmaL = String(res.data.lemma || word).toLowerCase();
          for (var ni = 0; ni < nbUi.vocabNotebook.length; ni++) {
            var nbItem = nbUi.vocabNotebook[ni];
            if (!nbItem) continue;
            var itemW = String(nbItem.word || '').toLowerCase();
            var itemL = String(nbItem.lemma || '').toLowerCase();
            var isPlaceholder = !nbItem.meaning || nbItem.meaning === '（待补充释义）' || nbItem.meaning.indexOf('词根参考：') === 0;
            if (isPlaceholder && (itemW === lower || itemL === lower || itemL === lemmaL)) {
              nbItem.lemma = res.data.lemma || nbItem.lemma || word;
              nbItem.phonetic = res.data.phonetic || nbItem.phonetic || '';
              nbItem.pos = res.data.pos || nbItem.pos || '';
              nbItem.meaning = res.data.meaning;
              nbChanged = true;
            }
          }
          if (nbChanged && global.Store && typeof Store.save === 'function') Store.save(true);
        }
        renderPopoverContent({
          status: 'ready',
          word: word,
          lemma: res.data.lemma || word,
          phonetic: res.data.phonetic || '',
          pos: res.data.pos || '',
          meaning: res.data.meaning,
          family: res.data.family || '',
          sourceLabel: 'AI 速查 · 仅词义已缓存'
        });
        return;
      }
      if (res && res.error && res.error.kind === 'cancelled') return;
      var msg = (res && res.error && global.AI && typeof AI.explainError === 'function')
        ? AI.explainError(res.error)
        : ((res && res.error && res.error.message) || '在线词典速查失败，请稍后重试。');
      renderPopoverContent({
        status: 'error',
        word: word,
        lemma: word,
        clue: clue,
        error: msg,
        sourceLabel: '仅查词义 · 绝不泄题',
        retryAction: function () { runAiLookup(word, lower, clue); }
      });
    }).catch(function (err) {
      if (activeCtrl === ctrl) activeCtrl = null;
      if (mine !== activeGen || !isOpen()) return;
      if (err && err.name === 'AbortError') return;
      renderPopoverContent({
        status: 'error',
        word: word,
        lemma: word,
        clue: clue,
        error: '词典速查异常：' + (err && err.message ? err.message : String(err || '未知错误')),
        sourceLabel: '仅查词义 · 绝不泄题',
        retryAction: function () { runAiLookup(word, lower, clue); }
      });
    });
  }

  function openWord(rawWord, anchorEl, opts) {
    bindGlobalEvents();
    var word = normalizeWord(rawWord);
    if (!word) return false;
    opts = opts || {};
    cancelPendingLookup();
    if (sentenceMod && typeof sentenceMod.close === 'function') sentenceMod.close(true);
    clearActiveAnchor();
    activeAnchor = anchorEl || null;
    activeRect = opts.rect ? cloneRect(opts.rect) : null;
    activeWordLower = word.toLowerCase();
    if (activeAnchor && activeAnchor.classList && activeAnchor.classList.contains('wl-word')) {
      activeAnchor.classList.add('is-wl-active');
    }
    openScrollY = global.scrollY || (document.documentElement && document.documentElement.scrollTop) || 0;

    var res = lookupLocal(word);
    if (res.hit && res.entry) {
      renderPopoverContent({
        status: 'ready',
        word: word,
        lemma: res.lemma || res.entry.lemma || res.entry.word || word,
        formLabel: res.formLabel || '',
        phonetic: res.entry.phonetic || '',
        pos: res.entry.pos || '',
        meaning: res.entry.meaning || '',
        family: res.entry.family || '',
        sourceLabel: res.sourceLabel || '离线秒查 · 不泄题'
      });
      return true;
    }

    if (isAiReadyForLookup()) {
      runAiLookup(word, res.lower || word.toLowerCase(), res.clue || '');
      return true;
    }

    var aiAvail = !!(global.AI && typeof AI.available === 'function' && AI.available());
    var aiConf = !!(global.AI && typeof AI.state === 'function' && ((AI.state().status || {}).configured));
    renderPopoverContent({
      status: 'error',
      word: word,
      lemma: word,
      clue: res.clue || '',
      error: aiAvail && !aiConf
        ? '本地高考 3500 词库暂未收录该词；在设置中保存 AI 后可自动单字速查并永久缓存。'
        : '本地高考 3500 词库暂未收录该词；连接在线 AI 服务后可自动单字速查并永久缓存。',
      needsConfig: aiAvail && !aiConf,
      sourceLabel: '离线模式 · 不泄题'
    });
    return true;
  }

  function openSentenceMeaning(rawSentence, opts) {
    bindGlobalEvents();
    var mod = sentenceMod || global.WordLookupSentence;
    if (mod && typeof mod.openSentenceMeaning === 'function') {
      return mod.openSentenceMeaning(rawSentence, opts);
    }
    return false;
  }

  /* ---------------- 轻量「练习生词本」弹窗 ---------------- */
  function openNotebook() {
    close();
    if (!global.UI || typeof UI.modal !== 'function') return;
    var query = '';
    var listWrap = h('div.wl-nb-list');
    var countEl = h('p.hint.wl-nb-meta');
    var clearArmed = false;
    var clearBtn = null;
    function resetClearArm() {
      if (!clearArmed) return;
      clearArmed = false;
      if (clearBtn) clearBtn.textContent = '清空';
    }

    function renderList() {
      UI.clear(listWrap);
      var all = getNotebook();
      var q = query.trim().toLowerCase();
      var shown = q ? all.filter(function (x) {
        return String(x.word || '').toLowerCase().indexOf(q) >= 0 ||
          String(x.lemma || '').toLowerCase().indexOf(q) >= 0 ||
          String(x.meaning || '').toLowerCase().indexOf(q) >= 0;
      }) : all;
      countEl.textContent = all.length
        ? ('共收集 ' + all.length + ' 个练习生词' + (q ? ('，当前匹配 ' + shown.length + ' 个') : '') + ' · 仅作个人积累，不影响语法掌握度与星图。')
        : '还没有收藏生词。做英语练习时单击不认识的单词，点「＋ 记入生词本」即可顺手收进来。';

      if (!shown.length) {
        listWrap.appendChild(h('p.hint.wl-nb-empty', {
          text: all.length ? '没有匹配筛选条件的词条。' : '暂无词条。'
        }));
        return;
      }

      shown.forEach(function (item) {
        var key = notebookKey(item);
        var headPieces = [h('strong.wl-nb-word', { text: item.lemma || item.word })];
        if (item.word && item.lemma && item.word.toLowerCase() !== item.lemma.toLowerCase()) {
          headPieces.push(h('span.wl-nb-origin', { text: '（文中：' + item.word + '）' }));
        }
        if (item.phonetic) {
          headPieces.push(h('span.wl-phonetic', { text: '/' + item.phonetic + '/' }));
        }
        var rightBtns = [];
        if (canSpeak()) {
          rightBtns.push(h('button.wl-icon-btn', {
            type: 'button',
            title: '朗读',
            'aria-label': '朗读 ' + (item.lemma || item.word),
            onclick: function () { speakWord(item.lemma || item.word); }
          }, [createSpeakerIcon()]));
        }
        rightBtns.push(h('button.wl-icon-btn.wl-nb-del', {
          type: 'button',
          title: '移出生词本',
          'aria-label': '移出 ' + (item.lemma || item.word),
          text: '×',
          onclick: function () {
            resetClearArm();
            removeFromNotebook(key);
            renderList();
          }
        }));
        listWrap.appendChild(h('div.wl-nb-item', [
          h('div.wl-nb-item-top', [
            h('div.wl-nb-item-head', headPieces),
            h('div.wl-nb-item-btns', rightBtns)
          ]),
          h('p.wl-nb-meaning', { text: (item.pos ? (item.pos + ' ') : '') + (item.meaning || '') }),
          item.courseTitle ? h('p.wl-nb-course', { text: '出自：' + item.courseTitle }) : null
        ]));
      });
    }

    var searchInput = h('input.wl-nb-search', {
      type: 'text',
      placeholder: '搜索生词或中文释义…',
      'aria-label': '搜索生词本'
    });
    searchInput.addEventListener('input', function () {
      resetClearArm();
      query = searchInput.value || '';
      renderList();
    });

    var copyBtn = h('button.btn.sm', {
      type: 'button',
      text: '复制词表',
      onclick: function () {
        var all = getNotebook();
        if (!all.length) { UI.toast('生词本还是空的'); return; }
        var lines = all.map(function (x) {
          var w = x.lemma || x.word;
          return w + (x.phonetic ? ' /' + x.phonetic + '/' : '') + '\t' + (x.pos ? x.pos + ' ' : '') + (x.meaning || '');
        });
        UI.copy(lines.join('\n'), '已复制 ' + all.length + ' 条生词（可直接粘贴到笔记或背词软件）');
      }
    });

    clearBtn = h('button.btn.sm', {
      type: 'button',
      text: '清空',
      onclick: function () {
        var all = getNotebook();
        if (!all.length) return;
        if (!clearArmed) {
          clearArmed = true;
          clearBtn.textContent = '再点一次确认清空';
          return;
        }
        clearArmed = false;
        clearBtn.textContent = '清空';
        var ui = uiState();
        if (ui) {
          ui.vocabNotebook = [];
          if (global.Store && typeof Store.save === 'function') Store.save(true);
        }
        syncBarCount();
        renderList();
        UI.toast('已清空练习生词本');
      }
    });

    renderList();
    UI.modal('练习生词本', h('div.wl-nb-modal', [
      countEl,
      h('div.wl-nb-toolbar', [searchInput, copyBtn, clearBtn]),
      listWrap
    ]));
  }

  /* ---------------- 点击坐标英文词提取（全英语场景零侵入点词，支持多行盒与精准容差） ---------------- */
  function pointHitsRangeRects(wordRange, clientX, clientY, tolX, tolY) {
    var rects = null;
    if (typeof wordRange.getClientRects === 'function') {
      try { rects = wordRange.getClientRects(); } catch (e) { rects = null; }
    }
    if (rects && rects.length > 0) {
      for (var i = 0; i < rects.length; i++) {
        var r = rects[i];
        if (!r || (r.width === 0 && r.height === 0)) continue;
        if (clientX >= r.left - tolX && clientX <= r.right + tolX && clientY >= r.top - tolY && clientY <= r.bottom + tolY) {
          return cloneRect(r);
        }
      }
      return null;
    }
    var wr = wordRange.getBoundingClientRect ? wordRange.getBoundingClientRect() : null;
    if (!wr || (wr.width === 0 && wr.height === 0)) return null;
    if (clientX < wr.left - tolX || clientX > wr.right + tolX || clientY < wr.top - tolY || clientY > wr.bottom + tolY) {
      return null;
    }
    return cloneRect(wr);
  }

  function extractWordDetailAtClientPoint(clientX, clientY, opts) {
    if (typeof document === 'undefined' || !isFinite(Number(clientX)) || !isFinite(Number(clientY))) return null;
    opts = opts || {};
    var textNode = null;
    var offset = -1;
    try {
      if (typeof document.caretRangeFromPoint === 'function') {
        var rng = document.caretRangeFromPoint(clientX, clientY);
        if (rng && rng.startContainer && rng.startContainer.nodeType === 3) {
          textNode = rng.startContainer;
          offset = rng.startOffset;
        }
      } else if (typeof document.caretPositionFromPoint === 'function') {
        var pos = document.caretPositionFromPoint(clientX, clientY);
        if (pos && pos.offsetNode && pos.offsetNode.nodeType === 3) {
          textNode = pos.offsetNode;
          offset = pos.offset;
        }
      }
    } catch (e) {}
    if (!textNode || offset < 0) return null;
    var text = String(textNode.textContent || '');
    if (!text) return null;
    var isLetter = function (ch) { return /[A-Za-z\u00c0-\u00ff]/.test(ch); };
    var isJoiner = function (ch) { return /['\u2019-]/.test(ch); };
    var isWordCh = function (ch) { return isLetter(ch) || isJoiner(ch); };
    var idx = Math.min(offset, text.length - 1);
    if (idx > 0 && !isWordCh(text.charAt(idx)) && isWordCh(text.charAt(idx - 1))) idx -= 1;
    if (!isWordCh(text.charAt(idx))) return null;
    var start = idx, end = idx + 1;
    while (start > 0 && isWordCh(text.charAt(start - 1))) {
      if (text.charAt(start - 1) === '-' && text.charAt(start) === '-') break;
      start--;
    }
    while (end < text.length && isWordCh(text.charAt(end))) {
      if (text.charAt(end) === '-' && text.charAt(end - 1) === '-') break;
      end++;
    }
    while (start < end && !isLetter(text.charAt(start))) start++;
    while (end > start && !isLetter(text.charAt(end - 1))) end--;
    if (start >= end) return null;
    /* 排除数字后紧邻的序数/单位后缀残片（如 21st-century） */
    if (start > 0 && /\d/.test(text.charAt(start - 1))) return null;
    var rect = null;
    /* 选项内收紧水平容差至 2px（正文 4px），且优先逐行盒命中，杜绝点 A·间隙、行末空白或折行词误弹 */
    var tolX = opts.inOption ? 2 : 4;
    var tolY = 4;
    if (typeof document.createRange === 'function') {
      try {
        var wordRange = document.createRange();
        wordRange.setStart(textNode, start);
        wordRange.setEnd(textNode, end);
        var hitRect = pointHitsRangeRects(wordRange, clientX, clientY, tolX, tolY);
        var hasBox = (typeof wordRange.getClientRects === 'function' && wordRange.getClientRects().length > 0) ||
          (wordRange.getBoundingClientRect && (wordRange.getBoundingClientRect().width > 0 || wordRange.getBoundingClientRect().height > 0));
        if (hasBox && !hitRect) return null;
        rect = hitRect;
      } catch (e) {}
    }
    var token = text.slice(start, end);
    if (!shouldWrapToken(token)) return null;
    var word = normalizeWord(token);
    if (!word) return null;
    return { word: word, rect: rect, node: textNode };
  }

  function extractWordAtClientPoint(clientX, clientY, opts) {
    var detail = extractWordDetailAtClientPoint(clientX, clientY, opts);
    return detail ? detail.word : '';
  }

  function lookupWordAtPoint(clientX, clientY, fallbackEl) {
    var inOpt = !!(fallbackEl && fallbackEl.closest && fallbackEl.closest('label.answer-option'));
    var detail = extractWordDetailAtClientPoint(clientX, clientY, { inOption: inOpt });
    if (!detail || !detail.word) return false;
    var anchor = fallbackEl || (document.elementFromPoint ? document.elementFromPoint(clientX, clientY) : null) || document.body;
    openWord(detail.word, anchor, { rect: detail.rect });
    return true;
  }

  function isTabletLookupHold() {
    if (global.InkSession && typeof InkSession.isLookupHoldActive === 'function' && InkSession.isLookupHoldActive()) {
      return true;
    }
    return !!(global.TabletMode && typeof TabletMode.isLookupHoldActive === 'function' && TabletMode.isLookupHoldActive());
  }

  function isPenOrInkBusy(target) {
    if (global.TextSelectionCore && typeof TextSelectionCore.isPenOrInkBusy === 'function') {
      return TextSelectionCore.isPenOrInkBusy(target);
    }
    return false;
  }

  function isRecentDragOrSelection(e) {
    if (global.TextSelectionCore && typeof TextSelectionCore.shouldSuppressClickForSelection === 'function') {
      return TextSelectionCore.shouldSuppressClickForSelection(e);
    }
    return !!selectedText();
  }

  /* ---------------- 事件委托与 ESC 分层协作 ---------------- */
  function selectedText() {
    try {
      var sel = global.getSelection && global.getSelection();
      return sel ? String(sel.toString() || '').trim() : '';
    } catch (e) { return ''; }
  }

  function isAllowedLookupTarget(target) {
    if (!currentContext || !target || !target.closest) return false;
    if (!target.closest('#view')) return false;
    /* 试卷交卷后听力原文折叠区（.paper-question .course-feedback details > p）特例放行点词 */
    var inPaperTranscript = !!(currentContext.mode === 'paper' && target.closest('.paper-question .course-feedback details') && !target.closest('summary, button, input, textarea, select'));
    if (!inPaperTranscript && target.closest(LOOKUP_EXCLUDED_SEL)) return false;
    if (currentContext.mode === 'course') return true;
    if (currentContext.mode === 'remediation') return !!target.closest('.card, details.study-details');
    return !!target.closest('.course-question, .paper-question');
  }

  function handleEscKey() {
    if (isOpen() || hasSelBar()) {
      close();
      return true;
    }
    var modalBack = document.getElementById && document.getElementById('modalBack');
    if (modalBack && !modalBack.hidden && modalBack.querySelector && modalBack.querySelector('.wl-nb-modal')) {
      if (global.UI && typeof UI.closeModal === 'function') UI.closeModal();
      return true;
    }
    return false;
  }

  function bindGlobalEvents() {
    if (eventsBound || typeof document === 'undefined' || !document.addEventListener) return;
    eventsBound = true;

    document.addEventListener('click', function (e) {
      if (!e) return;
      var target = e.target;
      if (popover && !popover.hidden && popover.contains && popover.contains(target)) {
        return;
      }
      if (sentenceMod && typeof sentenceMod.containsSelBar === 'function' && sentenceMod.containsSelBar(target)) {
        return;
      }
      if (isPenOrInkBusy(target)) return;

      var allowed = isAllowedLookupTarget(target);

      /* 1) 三击或 Alt+单击：速选完整英文句并弹出翻译浮条（不误选选项） */
      if (allowed && (e.altKey || (e.detail != null && e.detail >= 3))) {
        if (sentenceMod && typeof sentenceMod.selectSentenceAtPoint === 'function') {
          var picked = sentenceMod.selectSentenceAtPoint(e.clientX, e.clientY, target);
          if (picked) {
            if (e.preventDefault) e.preventDefault();
            if (e.stopPropagation) e.stopPropagation();
            return;
          }
        }
      }

      /* 2) 刚经历拖拽（>=5px）或当前已有文字选区，或属于双击第2击且气泡已开：绝不抢占/闪烁 */
      if (isRecentDragOrSelection(e)) {
        return;
      }
      if (e.detail === 2 && isOpen()) {
        return;
      }

      /* 3) 轻点（<5px 且无选区）：零侵入坐标取词 */
      if (!allowed) {
        if (isOpen()) close();
        else if (hasSelBar() && !selectedText()) closeSelBar();
        return;
      }

      var inOption = !!(target.closest && target.closest('label.answer-option'));
      if (inOption) {
        if (!isOptionClickMode() && !isTabletLookupHold()) {
          if (isOpen()) close();
          return;
        }
      }

      var detail = (e.clientX != null && e.clientY != null)
        ? extractWordDetailAtClientPoint(e.clientX, e.clientY, { inOption: inOption })
        : null;
      /* 兼容保留：若外部或极简测试传入了带 data-wl-word 的元素 */
      if (!detail && target.closest) {
        var legacyWordEl = target.closest('.wl-word');
        if (legacyWordEl) {
          var legacyRaw = normalizeWord(legacyWordEl.getAttribute('data-wl-word') || legacyWordEl.textContent || '');
          if (legacyRaw) detail = { word: legacyRaw, rect: legacyWordEl.getBoundingClientRect ? cloneRect(legacyWordEl.getBoundingClientRect()) : null };
        }
      }

      if (detail && detail.word) {
        if (inOption && e.preventDefault) e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
        openWord(detail.word, target, { rect: detail.rect });
        return;
      }

      if (isOpen()) close();
      else if (hasSelBar() && !selectedText()) closeSelBar();
    });

    document.addEventListener('dblclick', function (e) {
      if (!e || !currentContext) return;
      var target = e.target;
      if (popover && popover.contains && popover.contains(target)) return;
      if (isPenOrInkBusy(target)) return;
      if (!isAllowedLookupTarget(target)) return;

      var inOption = !!(target.closest && target.closest('label.answer-option'));
      var detail = (e.clientX != null && e.clientY != null)
        ? extractWordDetailAtClientPoint(e.clientX, e.clientY, { inOption: inOption })
        : null;
      if (!detail && target.closest) {
        var legacyEl = target.closest('.wl-word');
        if (legacyEl) {
          var lr = normalizeWord(legacyEl.getAttribute('data-wl-word') || legacyEl.textContent || '');
          if (lr) detail = { word: lr, rect: legacyEl.getBoundingClientRect ? cloneRect(legacyEl.getBoundingClientRect()) : null };
        }
      }
      if (!detail) {
        var sel = selectedText();
        var norm = normalizeWord(sel);
        if (norm && shouldWrapToken(sel)) {
          detail = { word: norm, rect: null };
        }
      }
      if (detail && detail.word) {
        /* 避免三击序列的第 2 击对同一词重复 openWord 闪屏或中断刚发出的 AI 请求 */
        if (isOpen() && activeWordLower && activeWordLower === detail.word.toLowerCase()) {
          return;
        }
        if (e.preventDefault) e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
        openWord(detail.word, target, { rect: detail.rect });
      }
    });

    document.addEventListener('keydown', function (e) {
      if (!e || e.defaultPrevented) return;
      var ae = document.activeElement;
      var inEd = !!(ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT' || ae.isContentEditable));
      if (inEd && (e.isComposing || e.keyCode === 229)) return;
      var isEsc = (e.key === 'Escape' || e.keyCode === 27);
      if (!isEsc) return;
      if (handleEscKey()) {
        if (e.preventDefault) e.preventDefault();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        else if (e.stopPropagation) e.stopPropagation();
      }
    });

    /* 捕获局部滚动容器（如大题左右对照 .question-stem-pane）的滚动，防止文字滚走而气泡悬空漂移 */
    document.addEventListener('scroll', function (e) {
      var t = e && e.target;
      if (!t || t === document || t === document.documentElement || t === document.body) return;
      if (popover && popover.contains && popover.contains(t)) return;
      if (hasSelBar()) closeSelBar();
      if (isOpen()) close();
    }, { passive: true, capture: true });

    if (global.addEventListener) {
      global.addEventListener('resize', function () {
        if (isOpen() || hasSelBar()) close();
      });
      global.addEventListener('scroll', function () {
        if (sentenceMod && typeof sentenceMod.onScroll === 'function' && sentenceMod.onScroll()) return;
        if (!isOpen()) return;
        var curY = global.scrollY || (document.documentElement && document.documentElement.scrollTop) || 0;
        if (Math.abs(curY - openScrollY) > 40) {
          close();
          return;
        }
        if (typeof global.requestAnimationFrame !== 'function') {
          positionPopover(activeAnchor, true);
          return;
        }
        if (scrollPosRaf != null) return;
        scrollPosRaf = global.requestAnimationFrame(function () {
          scrollPosRaf = null;
          if (isOpen()) positionPopover(activeAnchor, true);
        });
      }, { passive: true });
    }
  }

  /* ---------------- 页面渲染钩子 ---------------- */
  function onPageRendered(page) {
    bindGlobalEvents();
    close();
    currentContext = detectEnglishPracticeContext(page);
    var view = document.getElementById && document.getElementById('view');
    if (view && view.classList) {
      view.classList.toggle('wl-option-click-on', !!(currentContext && isOptionClickMode()));
    }
    if (!currentContext || !view || !view.querySelectorAll) return;

    var hasEnglishPractice = false;
    var firstAnchor = null;

    if (currentContext.mode === 'remediation') {
      var cards = view.querySelectorAll('.card, details.study-details');
      for (var c = 0; c < cards.length; c++) {
        var card = cards[c];
        var ps = card.querySelectorAll('p:not(.hint):not(.formula-box), li, td, blockquote, label.answer-option > span');
        var cardHas = false;
        for (var j = 0; j < ps.length; j++) {
          if (ps[j].closest && ps[j].closest('.course-feedback, .ai-grading-card, .fb-flow, .q-followup, .q-attr, .math-answer-preview, .submitted-answer-box')) continue;
          if (elementHasLookupWord(ps[j])) { cardHas = true; break; }
        }
        if (cardHas) {
          hasEnglishPractice = true;
          if (!firstAnchor) firstAnchor = card;
          break;
        }
      }
    } else {
      var sections = view.querySelectorAll('section.course-question[data-question-id], section.paper-question[data-question-id]');
      for (var i = 0; i < sections.length; i++) {
        if (questionSectionHasLookupWord(sections[i])) {
          hasEnglishPractice = true;
          if (!firstAnchor) firstAnchor = sections[i];
          break;
        }
      }
    }

    if (hasEnglishPractice && firstAnchor && firstAnchor.parentNode && !view.querySelector('.wl-practice-bar')) {
      firstAnchor.parentNode.insertBefore(buildPracticeBar(), firstAnchor);
    }
  }

  if (global.InkSession) {
    if (typeof InkSession.registerOverlay === 'function') {
      InkSession.registerOverlay('word-lookup', 70, function () { return !!(isOpen() || hasSelBar()); });
    }
    if (typeof InkSession.registerEsc === 'function') {
      InkSession.registerEsc('word-lookup', 70, handleEscKey);
    }
  }
  if (global.PageLifecycle && typeof PageLifecycle.registerPageCleanup === 'function') {
    PageLifecycle.registerPageCleanup('word-lookup', '*', function () { close(); });
  }

  global.WordLookup = {
    onPageRendered: onPageRendered,
    lookupLocal: lookupLocal,
    cleanMeaning: cleanMeaning,
    normalizeWord: normalizeWord,
    shouldLookupToken: shouldWrapToken,
    extractWordAtClientPoint: extractWordAtClientPoint,
    openWord: openWord,
    openWordAtRect: function (rawWord, rect, anchorEl) { return openWord(rawWord, anchorEl, { rect: rect }); },
    openSentenceMeaning: openSentenceMeaning,
    lookupWordAtPoint: lookupWordAtPoint,
    close: close,
    closeSelBar: closeSelBar,
    isOpen: isOpen,
    hasSelBar: hasSelBar,
    getNotebook: getNotebook,
    saveToNotebook: saveToNotebook,
    removeFromNotebook: removeFromNotebook,
    openNotebook: openNotebook,
    setOptionClickMode: setOptionClickMode,
    isOptionClickMode: isOptionClickMode,
    _ensurePopover: ensurePopover,
    _prepareForSentence: prepareForSentence,
    _getContext: function () { return currentContext; },
    _attachSentenceModule: function (mod) { sentenceMod = mod || null; }
  };
})(window);
