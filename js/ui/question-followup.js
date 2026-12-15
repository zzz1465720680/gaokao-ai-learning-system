/* ==========================================================================
   question-followup.js — 做完题展示解析后的单题错题归因与内嵌追问 AI 组件
   严格 ES5 IIFE（仅使用 var / function），零外部依赖。
   遵循 docs/31（AI 接入规范）与 AGENTS.md B2（归因与追问均不计入掌握度与改分）。
   ========================================================================== */
(function (global) {
  'use strict';

  var h = UI.h;
  var runtimeMap = Object.create(null);
  var attrRuntimeMap = Object.create(null);
  var FRESH_MISTAKE_WINDOW_MS = 120 * 1000;

  function getRuntime(key) {
    if (!runtimeMap[key]) {
      runtimeMap[key] = {
        expanded: false,
        busy: false,
        sentAt: 0,
        retryBudget: 0,
        error: '',
        needsConfiguration: false,
        confirmClear: false,
        controller: null,
        generation: 0,
        waitTimer: null,
        renderCb: null,
        rootEl: null,
        ime: null,
        activeInput: null,
        sendCb: null
      };
    }
    return runtimeMap[key];
  }

  function getAttrRuntime(key) {
    if (!attrRuntimeMap[key]) {
      attrRuntimeMap[key] = {
        busy: false,
        editing: false,
        autoAttempted: false,
        userTouched: false,
        dirty: false,
        pendingNote: null,
        saveTimer: null,
        error: '',
        needsConfiguration: false,
        controller: null,
        generation: 0,
        renderCb: null,
        flushCb: null,
        rootEl: null
      };
    }
    return attrRuntimeMap[key];
  }

  function stopWaitTimer(rt) {
    if (rt && rt.waitTimer) {
      global.clearInterval(rt.waitTimer);
      rt.waitTimer = null;
    }
  }

  function clearAttrSaveTimer(art) {
    if (art && art.saveTimer) {
      global.clearTimeout(art.saveTimer);
      art.saveTimer = null;
    }
  }

  function readChat(key) {
    if (global.StudySupport && typeof StudySupport.questionChat === 'function') {
      return StudySupport.questionChat(key);
    }
    return { turns: [], draft: '', interrupted: false, at: '' };
  }

  function writeChat(key, data, immediate) {
    if (global.StudySupport && typeof StudySupport.saveQuestionChat === 'function') {
      return StudySupport.saveQuestionChat(key, data, !!immediate);
    }
    return { ok: true };
  }

  function removeChat(key) {
    if (global.StudySupport && typeof StudySupport.clearQuestionChat === 'function') {
      return StudySupport.clearQuestionChat(key);
    }
    return { ok: true };
  }

  function readAttribution(key) {
    if (global.StudySupport && typeof StudySupport.mistakeAttribution === 'function') {
      return StudySupport.mistakeAttribution(key);
    }
    return null;
  }

  function writeAttribution(key, data, immediate) {
    if (global.StudySupport && typeof StudySupport.saveMistakeAttribution === 'function') {
      return StudySupport.saveMistakeAttribution(key, data, !!immediate);
    }
    return { ok: true };
  }

  function extractFigureNotes(q) {
    if (!q || !Array.isArray(q.figures) || !q.figures.length) return [];
    var out = [];
    q.figures.forEach(function (fig) {
      if (!fig) return;
      if (typeof fig === 'string') {
        out.push(fig);
        return;
      }
      var parts = [];
      if (fig.title) parts.push(String(fig.title).trim());
      if (fig.caption) parts.push(String(fig.caption).trim());
      else if (fig.description) parts.push(String(fig.description).trim());
      else if (fig.alt) parts.push(String(fig.alt).trim());
      var line = parts.filter(Boolean).join('：');
      if (line) out.push(line);
    });
    return out;
  }

  function formatMcqChoice(q, rawVal) {
    var val = String(rawVal == null ? '' : rawVal).trim();
    if (!val || !q || q.type !== 'mcq' || !Array.isArray(q.options)) return val;
    var ids = Array.isArray(q.option_ids) && q.option_ids.length
      ? q.option_ids
      : q.options.map(function (_, i) { return String.fromCharCode(65 + i); });
    var idx = ids.indexOf(val);
    if (idx >= 0 && q.options[idx] != null) {
      return val + ' · ' + String(q.options[idx]);
    }
    return val;
  }

  function formatOptionsList(q) {
    if (!q || q.type !== 'mcq' || !Array.isArray(q.options) || !q.options.length) return [];
    var ids = Array.isArray(q.option_ids) && q.option_ids.length
      ? q.option_ids
      : q.options.map(function (_, i) { return String.fromCharCode(65 + i); });
    return q.options.map(function (opt, i) {
      var id = ids[i] || String.fromCharCode(65 + i);
      return id + '. ' + String(opt || '');
    });
  }

  function collectAnalysisLines(q, guide, extraAnalysis) {
    var lines = [];
    if (q && q.plain_explanation) lines.push(String(q.plain_explanation).trim());
    if (q && Array.isArray(q.analysis) && q.analysis.length) {
      q.analysis.forEach(function (step, i) {
        var s = String(step || '').trim();
        if (s) lines.push('步骤 ' + (i + 1) + '：' + s);
      });
    } else if (q && (q.explain || q.explanation)) {
      lines.push(String(q.explain || q.explanation).trim());
    }
    if (guide && typeof guide === 'object') {
      if (Array.isArray(guide.steps) && guide.steps.length) {
        guide.steps.forEach(function (step, i) {
          if (!step) return;
          var title = step.title ? (String(step.title).trim() + '：') : '';
          var body = step.body ? String(step.body).trim() : '';
          if (title || body) lines.push('分步解析 ' + (i + 1) + '：' + title + body);
        });
      }
      if (guide.mistake) lines.push('易错提醒：' + String(guide.mistake).trim());
    }
    if (extraAnalysis) {
      if (Array.isArray(extraAnalysis)) {
        extraAnalysis.forEach(function (x) {
          var s = String(x || '').trim();
          if (s) lines.push(s);
        });
      } else {
        var s2 = String(extraAnalysis).trim();
        if (s2) lines.push(s2);
      }
    }
    return lines.filter(Boolean);
  }

  function buildGradingSummary(q, grading) {
    if (!grading || typeof grading !== 'object') return '';
    var parts = [];
    if (q && q.type === 'open' && grading.score && grading.score.total > 0) {
      parts.push('AI 批改得分：' + grading.score.earned + ' / ' + grading.score.total + ' 分');
    }
    if (Array.isArray(grading.rubric_results) && grading.rubric_results.length) {
      var rLines = grading.rubric_results.map(function (item) {
        if (!item) return '';
        var tag = item.carriedOver ? '上轮已过' : (item.status === 'hit' ? '已得分' : (item.status === 'partial' ? '部分得分' : '未得分'));
        var pts = (q && q.type === 'open' && item.earned != null && item.total != null) ? ('（' + item.earned + '/' + item.total + ' 分）') : '';
        var cmt = item.comment ? (' — ' + item.comment) : '';
        return '- [' + tag + '] ' + String(item.criterion || '') + pts + cmt;
      }).filter(Boolean);
      if (rLines.length) parts.push('得分点明细：\n' + rLines.join('\n'));
    }
    if (grading.thought) parts.push('批改诊断：' + String(grading.thought).trim());
    if (grading.solution) parts.push('批改规范解答：\n' + String(grading.solution).trim());
    return parts.join('\n');
  }

  function buildPayload(opts) {
    opts = opts || {};
    var q = opts.question || {};
    var grading = opts.grading || null;
    var rawStd = (grading && grading.standard_answer) || q.answer || q.answer_id || '';
    var stdAnswer = q.type === 'mcq' ? formatMcqChoice(q, rawStd) : String(rawStd || '');
    if (q.unit && stdAnswer && stdAnswer.indexOf(q.unit) < 0) {
      stdAnswer = stdAnswer + ' ' + q.unit;
    }
    var rawStu = opts.studentAnswer != null ? opts.studentAnswer : '';
    var stuAnswer = q.type === 'mcq' ? formatMcqChoice(q, rawStu) : String(rawStu || '');
    return {
      subject: opts.subject || '',
      questionType: q.type || opts.questionType || '',
      courseTitle: opts.courseTitle || '',
      context: opts.context != null ? opts.context : (q.context || ''),
      figureNotes: extractFigureNotes(q),
      stem: q.prompt || q.stem || '',
      options: formatOptionsList(q),
      standardAnswer: stdAnswer,
      accepted: Array.isArray(q.accepted) ? q.accepted : [],
      rubric: q.rubric || '',
      analysis: collectAnalysisLines(q, opts.guide, opts.extraAnalysis),
      studentAnswer: stuAnswer,
      correct: opts.correct !== undefined ? opts.correct : null,
      markedWrongManually: !!opts.markedWrongManually,
      gradingSummary: buildGradingSummary(q, grading)
    };
  }

  function isFreshTimestamp(isoStr) {
    if (!isoStr) return false;
    var ts = Date.parse(String(isoStr));
    if (!isFinite(ts)) return false;
    var diff = Date.now() - ts;
    return diff >= -60000 && diff <= FRESH_MISTAKE_WINDOW_MS;
  }

  function canCallAi() {
    if (!global.AI || typeof AI.available !== 'function' || !AI.available()) return false;
    if (typeof AI.isConfigured === 'function') return AI.isConfigured();
    return !!(AI.state && (AI.state().status || {}).configured);
  }

  function renderTurnContent(turn) {
    if (turn.role === 'assistant' && global.ChatMarkdown && typeof ChatMarkdown.render === 'function') {
      return ChatMarkdown.render(turn.content);
    }
    var box = h('div.q-followup-text', { text: turn.content });
    if (turn.role === 'assistant' && global.LearningUI && typeof LearningUI.math === 'function') {
      LearningUI.math(box);
    }
    return box;
  }

  function formatWaitText(rt) {
    var sec = Math.max(0, Math.floor((Date.now() - (rt.sentAt || Date.now())) / 1000));
    if (rt.retryBudget) {
      return '输出预算被推理耗尽，正在用 ' + rt.retryBudget + ' tokens 预算重试 · ' + sec + ' 秒';
    }
    return '正在思考你的追问 · ' + sec + ' 秒' + (sec >= 20 ? '（推理模型耗时稍长，可随时取消）' : '');
  }

  function buildAttrMeta(opts) {
    var q = opts.question || {};
    var kid = opts.kid || '';
    if (!kid && q.knowledge_id) kid = q.knowledge_id;
    return {
      subject: opts.subject || '',
      kid: String(kid || '').replace(/^K:/, ''),
      round: Number(opts.round) || 1,
      qid: q.id || opts.qid || ''
    };
  }

  /* ---------------- 错题归因极简单框（展示态 KaTeX 渲染，点击/按钮进入编辑） ---------------- */
  function createAttributionBlock(key, opts) {
    var art = getAttrRuntime(key);
    var meta = buildAttrMeta(opts);
    var box = h('div.q-attr', { 'data-attr-key': key });
    var head = h('div.q-attr-head');
    var display = h('div.q-attr-display', {
      role: 'button',
      tabindex: 0,
      hidden: true,
      'aria-label': '错题归因内容，点击可编辑',
      title: '点击可直接修改错题归因'
    });
    var input = h('textarea.q-attr-input', {
      rows: 2,
      maxlength: 600,
      'aria-label': '错题归因与次日重测提示',
      placeholder: '记录本题卡点与次日重测建议（将同步到快照，供次日针对性出题）'
    });
    var editPreview = h('div.q-attr-preview', { hidden: true, 'aria-live': 'polite' });
    var errRow = h('div.q-attr-error', { role: 'alert', hidden: true });
    box.appendChild(head);
    box.appendChild(display);
    box.appendChild(input);
    box.appendChild(editPreview);
    box.appendChild(errRow);

    function formatAttrText(raw) {
      var text = String(raw == null ? '' : raw);
      if (global.LearningUI && typeof LearningUI.formatMathText === 'function') {
        text = LearningUI.formatMathText(text, { unescapeNewlines: true, stripMarkdown: true });
      }
      if (global.LearningUI && typeof LearningUI.formatPreviewMath === 'function') {
        return LearningUI.formatPreviewMath(text, { subject: meta.subject });
      }
      return { text: text, hasMath: /\$|\\\(|\\\[/.test(text) };
    }

    function renderMathInto(el, rawText) {
      var formatted = formatAttrText(rawText);
      el.textContent = formatted.text;
      if (global.LearningUI && typeof LearningUI.math === 'function') {
        LearningUI.math(el);
      }
      return formatted;
    }

    function syncEditPreview(rawText) {
      if (!art.editing || !String(rawText || '').trim()) {
        editPreview.hidden = true;
        if (editPreview.setAttribute) editPreview.setAttribute('hidden', '');
        editPreview.textContent = '';
        return;
      }
      var formatted = formatAttrText(rawText);
      if (!formatted.hasMath) {
        editPreview.hidden = true;
        if (editPreview.setAttribute) editPreview.setAttribute('hidden', '');
        editPreview.textContent = '';
        return;
      }
      editPreview.hidden = false;
      if (editPreview.removeAttribute) editPreview.removeAttribute('hidden');
      UI.clear(editPreview);
      var body = h('div.q-attr-preview-body');
      body.textContent = formatted.text;
      editPreview.appendChild(h('span.q-attr-preview-label', { text: '公式预览' }));
      editPreview.appendChild(body);
      if (global.LearningUI && typeof LearningUI.math === 'function') {
        LearningUI.math(body);
      }
    }

    function autoGrow() {
      if (!input.scrollHeight) return;
      input.style.height = 'auto';
      input.style.height = Math.min(160, Math.max(56, input.scrollHeight)) + 'px';
    }

    function enterEditMode() {
      if (art.busy) return;
      art.editing = true;
      renderAttr(false);
      try {
        if (typeof input.focus === 'function') input.focus();
        if (typeof input.setSelectionRange === 'function') {
          var len = String(input.value || '').length;
          input.setSelectionRange(len, len);
        }
      } catch (e) {}
    }

    function exitEditMode(commit) {
      if (commit && (art.dirty || art.pendingNote !== null)) {
        commitManualSave(true);
      }
      art.editing = false;
      renderAttr(false);
    }

    function commitManualSave(immediate) {
      clearAttrSaveTimer(art);
      if (!art.dirty && art.pendingNote === null) return;
      var text = art.pendingNote != null ? art.pendingNote : input.value;
      art.dirty = false;
      art.pendingNote = null;
      writeAttribution(key, Object.assign({ note: text, source: 'user' }, meta), !!immediate);
      renderAttrHead();
    }

    function cancelAttrRequest() {
      art.generation++;
      if (art.controller) {
        try { art.controller.abort(); } catch (e) {}
      }
      art.controller = null;
      art.busy = false;
      art.error = '';
      art.needsConfiguration = false;
      renderAttr();
    }

    function runAiAttribution(isAuto) {
      if (art.busy) return;
      if (!global.AI || typeof AI.available !== 'function' || !AI.available()) {
        if (!isAuto) {
          art.error = '本地 AI 服务尚未就绪，可先直接手写归因。';
          art.needsConfiguration = false;
          renderAttr();
        }
        return;
      }
      if (!canCallAi()) {
        if (!isAuto) {
          art.error = '请先在「设置」中配置 AI，或直接手写归因。';
          art.needsConfiguration = true;
          renderAttr();
        }
        return;
      }
      if (typeof AI.attributeMistake !== 'function') {
        if (!isAuto) {
          art.error = '归因接口尚未加载，请刷新页面重试。';
          art.needsConfiguration = false;
          renderAttr();
        }
        return;
      }

      var AbortCtor = typeof AbortController === 'function' ? AbortController : global.AbortController;
      art.controller = typeof AbortCtor === 'function' ? new AbortCtor() : null;
      var mine = ++art.generation;
      art.busy = true;
      art.editing = false;
      art.error = '';
      art.needsConfiguration = false;
      if (!isAuto) art.userTouched = false;
      if (typeof art.renderCb === 'function') art.renderCb();

      var payload = buildPayload(opts);
      var followups = readChat(key).turns;
      payload.followupTurns = followups;
      var hasFollowups = followups.length > 0;
      var reqId = ('qattr_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6)).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120);

      Promise.resolve().then(function () {
        if (mine !== art.generation) return null;
        return AI.attributeMistake(payload, {
          signal: art.controller ? art.controller.signal : undefined,
          requestId: reqId,
          fastThinking: !hasFollowups
        });
      }).then(function (res) {
        if (!res || mine !== art.generation) return;
        art.controller = null;
        art.busy = false;
        if (!res.ok) {
          var err = res.error || {};
          if (err.kind === 'cancelled') {
            art.error = '';
          } else if (!isAuto) {
            art.needsConfiguration = err.kind === 'auth' || err.kind === 'config';
            art.error = typeof AI.explainError === 'function' ? AI.explainError(err) : (err.message || '归因生成失败，可直接手写。');
          }
          if (typeof art.renderCb === 'function') art.renderCb();
          return;
        }
        // 自动归因期间若用户已经手写内容，尊重用户，绝不覆盖
        if (isAuto && art.userTouched) {
          if (typeof art.renderCb === 'function') art.renderCb();
          return;
        }
        var srcTag = hasFollowups ? 'ai-from-followup' : 'ai';
        art.dirty = false;
        art.pendingNote = null;
        art.editing = false;
        writeAttribution(key, Object.assign({ note: res.note, source: srcTag }, meta), true);
        art.error = '';
        art.needsConfiguration = false;
        if (typeof art.renderCb === 'function') art.renderCb(true);
      }).catch(function (e) {
        if (mine !== art.generation) return;
        art.controller = null;
        art.busy = false;
        if (!isAuto && !(e && e.name === 'AbortError')) {
          art.error = '归因请求未完成，可直接手写：' + ((e && e.message) || '未知错误');
        }
        if (typeof art.renderCb === 'function') art.renderCb();
      });
    }

    function renderAttrHead() {
      var saved = readAttribution(key);
      var currentText = art.pendingNote != null ? art.pendingNote : ((saved && saved.note) || '');
      var hasNote = !!String(currentText || '').trim();
      var hasFollowups = readChat(key).turns.length > 0;
      var statusText = '';
      if (art.busy) {
        statusText = 'AI 正在生成错题归因…';
      } else if (art.editing) {
        statusText = art.dirty ? '正在保存…' : '编辑中 · 失焦或 Ctrl+Enter 完成';
      } else if (art.dirty) {
        statusText = '正在保存…';
      }

      var actionBtns = [];
      if (art.busy) {
        actionBtns.push(h('button.q-followup-mini-btn', {
          type: 'button',
          text: '取消',
          onclick: function (e) {
            if (e && e.stopPropagation) e.stopPropagation();
            cancelAttrRequest();
          }
        }));
      } else {
        if (art.editing) {
          actionBtns.push(h('button.q-followup-mini-btn.q-attr-edit-btn', {
            type: 'button',
            text: '完成',
            onmousedown: function (e) {
              if (e && e.preventDefault) e.preventDefault();
            },
            onclick: function (e) {
              if (e && e.stopPropagation) e.stopPropagation();
              exitEditMode(true);
            }
          }));
        } else if (hasNote) {
          actionBtns.push(h('button.q-followup-mini-btn.q-attr-edit-btn', {
            type: 'button',
            text: '编辑',
            onclick: function (e) {
              if (e && e.stopPropagation) e.stopPropagation();
              enterEditMode();
            }
          }));
        }
        var btnText = hasFollowups ? '结合追问重归' : (hasNote ? '重新归因' : 'AI 归因');
        actionBtns.push(h('button.q-followup-mini-btn.q-attr-ai-btn', {
          type: 'button',
          text: btnText,
          title: hasFollowups ? '结合本题解析与刚才的追问对话重新提炼错题归因' : '让 AI 根据本题解析与错答提炼错题归因',
          onclick: function (e) {
            if (e && e.stopPropagation) e.stopPropagation();
            runAiAttribution(false);
          }
        }));
      }

      UI.clear(head);
      head.appendChild(h('div.q-attr-title-wrap', [
        h('span.q-attr-title', { text: '错题归因' }),
        statusText ? h('span.q-attr-status', { text: statusText }) : null
      ]));
      head.appendChild(h('div.q-attr-actions', actionBtns));
    }

    function renderAttr(syncInputValue) {
      var saved = readAttribution(key);
      var targetVal = art.pendingNote != null ? art.pendingNote : ((saved && saved.note) || '');
      if (syncInputValue || !art.dirty) {
        if (input.value !== targetVal) input.value = targetVal;
      }
      var hasContent = !!String(targetVal || '').trim();
      var showDisplay = hasContent && !art.editing;

      input.disabled = !!art.busy;
      if (art.busy) {
        if (input.setAttribute) input.setAttribute('disabled', '');
      } else {
        if (input.removeAttribute) input.removeAttribute('disabled');
      }

      if (showDisplay) {
        display.hidden = false;
        if (display.removeAttribute) display.removeAttribute('hidden');
        if (display.classList) display.classList.toggle('is-busy', !!art.busy);
        renderMathInto(display, targetVal);
        input.hidden = true;
        if (input.setAttribute) input.setAttribute('hidden', '');
        syncEditPreview('');
      } else {
        display.hidden = true;
        if (display.setAttribute) display.setAttribute('hidden', '');
        input.hidden = false;
        if (input.removeAttribute) input.removeAttribute('hidden');
        autoGrow();
        syncEditPreview(targetVal);
      }

      renderAttrHead();

      if (art.error) {
        errRow.hidden = false;
        if (errRow.removeAttribute) errRow.removeAttribute('hidden');
        UI.clear(errRow);
        errRow.appendChild(h('span', { text: art.error }));
        if (art.needsConfiguration && global.App && typeof App.go === 'function') {
          errRow.appendChild(h('button.q-followup-mini-btn', {
            type: 'button',
            text: '前往 AI 设置',
            onclick: function (e) {
              if (e && e.stopPropagation) e.stopPropagation();
              App.go('settings', { focus: 'ai' });
            }
          }));
        }
      } else {
        errRow.hidden = true;
        if (errRow.setAttribute) errRow.setAttribute('hidden', '');
        UI.clear(errRow);
      }
    }

    display.addEventListener('click', function () {
      if (art.busy) return;
      var sel = global.getSelection ? String(global.getSelection() || '') : '';
      if (sel.trim()) return;
      enterEditMode();
    });

    display.addEventListener('keydown', function (e) {
      if (!e || art.busy) return;
      if (e.key === 'Enter' || e.key === ' ') {
        if (e.preventDefault) e.preventDefault();
        enterEditMode();
      }
    });

    input.addEventListener('input', function () {
      art.userTouched = true;
      art.dirty = true;
      art.pendingNote = input.value;
      art.error = '';
      autoGrow();
      syncEditPreview(input.value);
      renderAttrHead();
      clearAttrSaveTimer(art);
      art.saveTimer = global.setTimeout(function () {
        commitManualSave(true);
      }, 450);
    });

    input.addEventListener('keydown', function (e) {
      if (!e) return;
      if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
        if (e.preventDefault) e.preventDefault();
        exitEditMode(true);
      }
    });

    input.addEventListener('blur', function () {
      if (art.dirty) commitManualSave(true);
      if (art.editing || String(input.value || '').trim()) {
        art.editing = false;
        renderAttr(false);
      }
    });

    art.rootEl = box;
    art.flushCb = function () { commitManualSave(true); };
    art.renderCb = function (syncVal) {
      if (!box.isConnected) return;
      renderAttr(!!syncVal);
    };

    // 初始化归因：1) 已有归因直接显示；2) 填空/大题批改已顺带返回 error_attribution 直接入库；3) 刚做错/改错且 AI 已配置则后台自动归因
    var existing = readAttribution(key);
    var seededFromGrading = !existing && opts.grading && typeof opts.grading.error_attribution === 'string' && opts.grading.error_attribution.trim();
    if (seededFromGrading) {
      writeAttribution(key, Object.assign({ note: opts.grading.error_attribution.trim(), source: 'ai' }, meta), true);
      existing = readAttribution(key);
    }

    renderAttr(true);

    if (!existing && !art.busy && !art.autoAttempted && !art.userTouched && isFreshTimestamp(opts.submittedAt) && canCallAi()) {
      art.autoAttempted = true;
      runAiAttribution(true);
    }

    return {
      node: box,
      refreshHead: function () {
        if (box.isConnected) renderAttrHead();
      }
    };
  }

  function buildFollowup(opts, splitMode) {
    opts = opts || {};
    var key = typeof opts.key === 'string' ? opts.key.trim() : '';
    if (!key || !opts.question) return null;

    var rt = getRuntime(key);
    var root = h('div.q-followup' + (splitMode ? '.is-split' : ''), { 'data-followup-key': key });
    /* 错题归因已统一交由外部强模型（Antigravity / Gemini）基于一手原始错答与追问记录完成，
       前端批改卡不再展示或自动触发弱模型 AI 归因，避免重复展示与二手结论干扰。 */
    var attrBlock = null;

    var leadingNodes = Array.isArray(opts.footerLeadingNodes)
      ? opts.footerLeadingNodes.filter(Boolean)
      : [];
    var bar = h('div.q-followup-bar');
    var panel = h('div.q-followup-panel', { hidden: !rt.expanded });
    root.appendChild(bar);
    root.appendChild(panel);

    function cancelRequest() {
      rt.generation++;
      stopWaitTimer(rt);
      if (rt.controller) {
        try { rt.controller.abort(); } catch (e) {}
      }
      rt.controller = null;
      rt.busy = false;
      rt.retryBudget = 0;
      var saved = readChat(key);
      writeChat(key, { turns: saved.turns, draft: saved.draft, interrupted: false }, true);
      rt.error = '已取消等待，你的追问内容已保留。';
      rt.needsConfiguration = false;
      render(true, false);
    }

    function sendQuestion(rawText) {
      if (rt.busy) return;
      var qText = String(rawText || '').trim();
      if (!qText || qText.length > 2000) {
        rt.error = '请输入 1–2000 字的追问内容。';
        rt.needsConfiguration = false;
        render(true, false);
        return;
      }
      var saved = readChat(key);
      writeChat(key, { turns: saved.turns, draft: qText, interrupted: false }, true);

      if (!global.AI || typeof AI.available !== 'function' || !AI.available()) {
        rt.error = '本地 AI 服务尚未就绪，请稍后重试或检查客户端状态。你的问题已保留。';
        rt.needsConfiguration = false;
        render(false, false);
        return;
      }
      if (!canCallAi()) {
        rt.error = '请先在「设置」中保存 AI 接口地址、密钥与模型，再发起追问。你的问题已保留。';
        rt.needsConfiguration = true;
        render(false, false);
        return;
      }
      if (typeof AI.followUpQuestion !== 'function') {
        rt.error = '追问接口尚未加载，请刷新页面重试。';
        rt.needsConfiguration = false;
        render(false, false);
        return;
      }

      var AbortCtor = typeof AbortController === 'function' ? AbortController : global.AbortController;
      rt.controller = typeof AbortCtor === 'function' ? new AbortCtor() : null;
      var mine = ++rt.generation;
      rt.busy = true;
      rt.sentAt = Date.now();
      rt.retryBudget = 0;
      rt.error = '';
      rt.needsConfiguration = false;
      rt.confirmClear = false;
      writeChat(key, { turns: saved.turns, draft: qText, interrupted: true }, true);

      stopWaitTimer(rt);
      if (global.setInterval) {
        rt.waitTimer = global.setInterval(function () {
          if (!rt.busy) { stopWaitTimer(rt); return; }
          if (typeof rt.renderCb === 'function') rt.renderCb('tick');
        }, 1000);
      }

      if (typeof rt.renderCb === 'function') rt.renderCb('full');

      var payload = buildPayload(opts);
      payload.history = saved.turns;
      payload.question = qText;
      try {
        var S0 = global.Store && typeof Store.get === 'function' ? Store.get() : null;
        var fn0 = S0 && S0.ui && S0.ui.focusNotes;
        if (fn0 && typeof fn0 === 'object') {
          var nBits = [];
          if (typeof fn0.text === 'string' && fn0.text.trim()) nBits.push(fn0.text.trim().slice(0, 260));
          if (Array.isArray(fn0.items)) {
            var pend = fn0.items.filter(function (x) { return x && !x.done && typeof x.text === 'string' && x.text.trim(); }).slice(0, 4);
            if (pend.length) nBits.push(pend.map(function (x) { return x.text.trim().slice(0, 70); }).join('；'));
          }
          if (nBits.length) {
            payload.context = (payload.context ? (payload.context + '\n') : '') + '学生课堂便签：' + nBits.join(' / ');
          }
        }
      } catch (eNotes) {}
      var reqId = ('qfu_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6)).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120);
      rt.streamText = '';
      var qStreamTimer = 0;
      function clearQStreamTimer() {
        if (qStreamTimer && global.clearTimeout) { global.clearTimeout(qStreamTimer); qStreamTimer = 0; }
      }
      function paintQStream() {
        qStreamTimer = 0;
        if (mine !== rt.generation || !rt.busy || !rt.streamText) return;
        if (typeof rt.renderCb === 'function') rt.renderCb('stream');
      }

      Promise.resolve().then(function () {
        if (mine !== rt.generation) return null;
        return AI.followUpQuestion(payload, {
          signal: rt.controller ? rt.controller.signal : undefined,
          requestId: reqId,
          onDelta: function (_delta, fullText) {
            if (mine !== rt.generation || !rt.busy) return;
            rt.streamText = fullText;
            if (!qStreamTimer && global.setTimeout) {
              qStreamTimer = global.setTimeout(paintQStream, 65);
            } else if (!global.setTimeout) {
              paintQStream();
            }
          },
          onRetry: function (nextLimit) {
            if (mine !== rt.generation) return;
            rt.streamText = '';
            rt.retryBudget = nextLimit;
            rt.sentAt = Date.now();
            if (typeof rt.renderCb === 'function') rt.renderCb('tick');
          }
        });
      }).then(function (res) {
        clearQStreamTimer();
        rt.streamText = '';
        if (!res || mine !== rt.generation) return;
        stopWaitTimer(rt);
        rt.controller = null;
        rt.busy = false;
        rt.retryBudget = 0;

        var latest = readChat(key);
        if (!res.ok) {
          var err = res.error || {};
          if (err.kind === 'cancelled') {
            writeChat(key, { turns: latest.turns, draft: latest.draft || qText, interrupted: false }, true);
            rt.error = '已取消等待，你的追问内容已保留。';
            rt.needsConfiguration = false;
          } else {
            writeChat(key, { turns: latest.turns, draft: latest.draft || qText, interrupted: false }, true);
            rt.needsConfiguration = err.kind === 'auth' || err.kind === 'config';
            rt.error = err.kind === 'auth'
              ? '鉴权失败' + (err.http ? '（HTTP ' + err.http + '）' : '') + '：当前 API 密钥未通过接口认证，请在设置中更换有效密钥后重试。问题已保留。'
              : (err.kind === 'truncated'
                ? '模型输出已达到自身长度上限，未能留下可读回答（本次请求可能已计费）。请把问题拆小一点再问。问题已保留。'
                : (typeof AI.explainError === 'function' ? AI.explainError(err) : (err.message || '追问失败，请重试。')));
          }
          if (typeof rt.renderCb === 'function') rt.renderCb('full');
          return;
        }

        var nowIso = new Date().toISOString();
        var nextTurns = latest.turns.concat([
          { role: 'user', content: qText, at: nowIso },
          { role: 'assistant', content: String(res.content || '').trim(), at: nowIso, escalated: !!res.escalated }
        ]);
        var nextDraft = latest.draft === qText ? '' : latest.draft;
        writeChat(key, { turns: nextTurns, draft: nextDraft, interrupted: false }, true);
        rt.error = '';
        rt.needsConfiguration = false;
        if (typeof rt.renderCb === 'function') rt.renderCb('after-send');
      }).catch(function (e) {
        clearQStreamTimer();
        rt.streamText = '';
        if (mine !== rt.generation) return;
        stopWaitTimer(rt);
        rt.controller = null;
        rt.busy = false;
        rt.retryBudget = 0;
        var latest = readChat(key);
        writeChat(key, { turns: latest.turns, draft: latest.draft || qText, interrupted: false }, true);
        rt.error = (e && e.name === 'AbortError')
          ? '已取消等待，你的追问内容已保留。'
          : ('追问请求未完成：' + ((e && e.message) || '未知错误'));
        if (typeof rt.renderCb === 'function') rt.renderCb('full');
      });
    }

    function updateStatusNodeOnly() {
      var statusEl = panel.querySelector('.q-followup-status');
      if (statusEl && rt.busy) statusEl.textContent = formatWaitText(rt);
      var toggleEl = bar.querySelector('.q-followup-toggle');
      if (toggleEl && rt.busy && !rt.expanded) {
        toggleEl.textContent = 'AI 正在回复你的追问…';
      }
    }

    function render(shouldFocus, scrollToBottom) {
      var saved = readChat(key);
      var roundCount = saved.turns.filter(function (t) { return t.role === 'user'; }).length;

      UI.clear(bar);
      var toggleLabel;
      if (rt.expanded) {
        toggleLabel = roundCount > 0 ? ('收起追问 · ' + roundCount + ' 轮') : '收起追问';
      } else if (rt.busy) {
        toggleLabel = 'AI 正在回复你的追问…';
      } else if (roundCount > 0) {
        toggleLabel = '追问 AI · 已有 ' + roundCount + ' 轮记录';
      } else {
        toggleLabel = '对解析有疑问？追问 AI';
      }
      var toggleBtn = h('button.q-followup-toggle' + (rt.expanded ? '.is-open' : '') + (roundCount > 0 ? '.has-history' : ''), {
        type: 'button',
        'aria-expanded': rt.expanded ? 'true' : 'false',
        text: toggleLabel,
        onclick: function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          rt.expanded = !rt.expanded;
          rt.confirmClear = false;
          render(rt.expanded, rt.expanded);
        }
      });

      var clearCtrl = null;
      if (rt.expanded && roundCount > 0 && !rt.busy) {
        if (rt.confirmClear) {
          clearCtrl = h('span.q-followup-clear-confirm', [
            h('span.q-followup-clear-ask', { text: '清空本题追问？' }),
            h('button.q-followup-mini-btn.is-danger', {
              type: 'button',
              text: '确认清空',
              onclick: function (e) {
                if (e && e.stopPropagation) e.stopPropagation();
                rt.confirmClear = false;
                rt.error = '';
                rt.needsConfiguration = false;
                removeChat(key);
                render(true, false);
                if (attrBlock) attrBlock.refreshHead();
              }
            }),
            h('button.q-followup-mini-btn', {
              type: 'button',
              text: '取消',
              onclick: function (e) {
                if (e && e.stopPropagation) e.stopPropagation();
                rt.confirmClear = false;
                render(false, false);
              }
            })
          ]);
        } else {
          clearCtrl = h('button.q-followup-mini-btn.q-followup-clear', {
            type: 'button',
            text: '清空对话',
            title: '清空本题的追问记录',
            onclick: function (e) {
              if (e && e.stopPropagation) e.stopPropagation();
              rt.confirmClear = true;
              render(false, false);
            }
          });
        }
      }

      if (leadingNodes.length) {
        bar.appendChild(h('div.q-followup-leading', leadingNodes));
        bar.appendChild(h('div.q-followup-trailing', [clearCtrl, toggleBtn]));
      } else {
        bar.appendChild(toggleBtn);
        if (clearCtrl) bar.appendChild(clearCtrl);
      }

      panel.hidden = !rt.expanded;
      if (rt.expanded) {
        if (panel.removeAttribute) panel.removeAttribute('hidden');
      } else {
        if (panel.setAttribute) panel.setAttribute('hidden', '');
        if (rt.ime && typeof rt.ime.destroy === 'function') {
          try { rt.ime.destroy(); } catch (eIme) {}
          rt.ime = null;
        }
        rt.activeInput = null;
        UI.clear(panel);
        return;
      }

      UI.clear(panel);

      if (saved.turns.length || (rt.busy && rt.streamText)) {
        var log = h('div.q-followup-log', { 'aria-label': '本题追问记录' });
        saved.turns.forEach(function (turn) {
          var who = turn.role === 'user'
            ? '你'
            : ('AI 答疑' + (turn.escalated ? ' · 已自动提高输出预算' : ''));
          log.appendChild(h('article.q-followup-turn.' + turn.role, [
            h('div.q-followup-who', { text: who }),
            renderTurnContent(turn)
          ]));
        });
        if (rt.busy && rt.streamText) {
          log.appendChild(h('article.q-followup-turn.assistant.is-streaming', [
            h('div.q-followup-who', { text: 'AI 答疑 · 正在回复…' }),
            h('div.q-followup-streaming-body', { text: rt.streamText, style: { whiteSpace: 'pre-wrap' } })
          ]));
        }
        panel.appendChild(log);
        if ((scrollToBottom || (rt.busy && rt.streamText)) && log.scrollHeight) {
          log.scrollTop = log.scrollHeight;
        }
      }

      if (rt.busy) {
        panel.appendChild(h('p.q-followup-status', {
          role: 'status',
          'aria-live': 'polite',
          text: formatWaitText(rt)
        }));
      }

      if (!rt.busy && !rt.error && saved.interrupted) {
        rt.error = '上次追问未确认完成，问题已保留；如需重新发送请点击发送。';
      }

      if (rt.error) {
        var errChildren = [h('p.q-followup-error-text', { text: rt.error })];
        if (rt.needsConfiguration && global.App && typeof App.go === 'function') {
          errChildren.push(h('button.btn.q-followup-settings-btn', {
            type: 'button',
            text: '前往 AI 设置',
            onclick: function (e) {
              if (e && e.stopPropagation) e.stopPropagation();
              App.go('settings', { focus: 'ai' });
            }
          }));
        }
        panel.appendChild(h('div.q-followup-error', { role: 'alert' }, errChildren));
      }

      var input = h('textarea.q-followup-input', {
        rows: 2,
        maxlength: 2000,
        'aria-label': '对本题解析追问 AI',
        placeholder: '对解析哪一步有疑问？直接提问（例如：这一步为什么成立？我的做法错在哪里？）',
        disabled: rt.busy ? 'disabled' : null
      });
      input.value = saved.draft || '';

      function autoGrow() {
        if (!input.scrollHeight) return;
        input.style.height = 'auto';
        input.style.height = Math.min(180, Math.max(64, input.scrollHeight)) + 'px';
      }

      input.addEventListener('input', function () {
        var latest = readChat(key);
        writeChat(key, { turns: latest.turns, draft: input.value, interrupted: false }, false);
        autoGrow();
      });

      input.addEventListener('keydown', function (e) {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          if (e.stopPropagation) e.stopPropagation();
          sendQuestion(input.value);
        }
      });

      var sendFuAction = function () {
        if (rt.ime && typeof rt.ime.hasInk === 'function' && rt.ime.hasInk() && typeof rt.ime.commitNow === 'function') {
          Promise.resolve(rt.ime.commitNow()).then(function () {
            if (!root.isConnected || rt.busy) return;
            sendQuestion(input.value);
          }, function () {
            if (!root.isConnected || rt.busy) return;
            sendQuestion(input.value);
          });
          return;
        }
        sendQuestion(input.value);
      };

      var actionBtn = rt.busy
        ? h('button.btn.q-followup-cancel-btn', {
            type: 'button',
            text: '取消等待',
            onclick: function (e) {
              if (e && e.stopPropagation) e.stopPropagation();
              cancelRequest();
            }
          })
        : h('button.btn.primary.q-followup-send-btn', {
            type: 'button',
            text: rt.error ? '重试发送' : '发送',
            title: 'Enter 发送，Shift+Enter 换行',
            onclick: function (e) {
              if (e && e.stopPropagation) e.stopPropagation();
              sendFuAction();
            }
          });

      rt.activeInput = input;
      rt.sendCb = sendQuestion;
      if (global.HandwritingIME && typeof HandwritingIME.create === 'function' && !rt.ime) {
        rt.ime = HandwritingIME.create({
          variant: 'compact',
          minimalChrome: true,
          allowWide: true,
          autoGrow: true,
          rowHeight: 64,
          canvasHeight: 160,
          defaultPauseMs: 0,
          getTarget: function () { return rt.activeInput; },
          canvasPlaceholder: '直接连写追问，支持多行书写',
          onWideSend: sendFuAction
        });
      }
      var fuImeToggle = rt.ime ? h('button.q-followup-mini-btn' + (rt.ime.isOpen && rt.ime.isOpen() ? '.is-active' : ''), {
        type: 'button',
        text: '手写',
        onclick: function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          if (!rt.ime) return;
          var next = !rt.ime.isOpen();
          rt.ime.setOpen(next);
          fuImeToggle.classList.toggle('is-active', next);
        }
      }) : null;

      var footer = h('div.q-followup-foot', [
        h('div', { style: 'display:inline-flex;align-items:center;gap:8px;' }, [
          fuImeToggle,
          h('span.q-followup-hint', { text: 'Enter 发送 · 仅答疑不改分' })
        ].filter(Boolean)),
        actionBtn
      ]);

      var composerChildren = [input, footer];
      if (rt.ime) {
        composerChildren.push(rt.ime.el);
      }
      panel.appendChild(h('div.q-followup-composer', composerChildren));
      autoGrow();

      if (shouldFocus && !rt.busy && input.focus) {
        try {
          input.focus();
          if (typeof input.setSelectionRange === 'function') {
            var len = String(input.value || '').length;
            input.setSelectionRange(len, len);
          }
        } catch (e) {}
      }
    }

    function updateStreamingNodeOnly() {
      if (!rt.expanded || !rt.busy || !rt.streamText) return;
      var bodyEl = panel.querySelector('.q-followup-streaming-body');
      var logEl = panel.querySelector('.q-followup-log');
      if (bodyEl) {
        bodyEl.textContent = rt.streamText;
        if (logEl && logEl.scrollHeight) logEl.scrollTop = logEl.scrollHeight;
        return;
      }
      render(false, true);
    }

    rt.rootEl = root;
    rt.renderCb = function (kind) {
      if (!root.isConnected) return;
      if (kind === 'tick') {
        updateStatusNodeOnly();
      } else if (kind === 'stream') {
        updateStreamingNodeOnly();
      } else if (kind === 'after-send') {
        render(true, true);
        if (attrBlock) attrBlock.refreshHead();
      } else {
        render(false, false);
      }
    };

    render(false, false);
    if (splitMode) {
      return {
        attrNode: attrBlock ? attrBlock.node : null,
        followupNode: root,
        root: root,
        appendLeading: function (node) {
          if (!node) return;
          leadingNodes.push(node);
          render(false, false);
        }
      };
    }
    return root;
  }

  function create(opts) {
    return buildFollowup(opts, false);
  }

  function createParts(opts) {
    return buildFollowup(opts, true);
  }

  function flushPendingAttributions() {
    Object.keys(attrRuntimeMap).forEach(function (k) {
      var art = attrRuntimeMap[k];
      if (!art) return;
      if ((art.dirty || art.pendingNote !== null) && typeof art.flushCb === 'function') {
        try { art.flushCb(); } catch (e) {}
      }
    });
  }

  function abortAll() {
    flushPendingAttributions();
    Object.keys(runtimeMap).forEach(function (k) {
      var rt = runtimeMap[k];
      if (!rt) return;
      rt.generation++;
      stopWaitTimer(rt);
      if (rt.controller) {
        try { rt.controller.abort(); } catch (e) {}
        rt.controller = null;
      }
      rt.busy = false;
      rt.retryBudget = 0;
      if (rt.ime && typeof rt.ime.destroy === 'function') {
        try { rt.ime.destroy(); } catch (eIme2) {}
        rt.ime = null;
      }
      rt.activeInput = null;
      if (!rt.rootEl || rt.rootEl.isConnected === false) {
        rt.renderCb = null;
        rt.sendCb = null;
        rt.rootEl = null;
      }
    });
    Object.keys(attrRuntimeMap).forEach(function (k) {
      var art = attrRuntimeMap[k];
      if (!art) return;
      art.generation++;
      clearAttrSaveTimer(art);
      if (art.controller) {
        try { art.controller.abort(); } catch (e) {}
        art.controller = null;
      }
      art.busy = false;
      if (!art.rootEl || art.rootEl.isConnected === false) {
        art.renderCb = null;
        art.flushCb = null;
        art.rootEl = null;
      }
    });
  }

  if (global.addEventListener) {
    global.addEventListener('pagehide', flushPendingAttributions);
  }

  function resetRuntimeForTest() {
    abortAll();
    runtimeMap = Object.create(null);
    attrRuntimeMap = Object.create(null);
  }

  function triggerK7Send() {
    var keys = Object.keys(runtimeMap);
    var activeImeNow = (global.HandwritingIME && typeof HandwritingIME.getActive === 'function') ? HandwritingIME.getActive() : null;
    var candidate = null;
    for (var i = keys.length - 1; i >= 0; i--) {
      var rt = runtimeMap[keys[i]];
      if (!rt || !rt.expanded || !rt.rootEl || rt.rootEl.isConnected === false || typeof rt.sendCb !== 'function') continue;
      if (activeImeNow && rt.ime === activeImeNow) { candidate = rt; break; }
      var hasInk = !!(rt.ime && typeof rt.ime.hasInk === 'function' && rt.ime.hasInk());
      var hasVal = !!(rt.activeInput && String(rt.activeInput.value || '').trim());
      if (hasInk || hasVal) {
        if (!candidate) candidate = rt;
      }
    }
    if (!candidate) return false;
    if (candidate.busy) return true;
    var fire = function () {
      if (!candidate.rootEl || candidate.rootEl.isConnected === false || candidate.busy) return;
      var txt = String((candidate.activeInput && candidate.activeInput.value) || '').trim();
      if (txt) candidate.sendCb(txt);
    };
    if (candidate.ime && typeof candidate.ime.hasInk === 'function' && candidate.ime.hasInk() && typeof candidate.ime.commitNow === 'function') {
      Promise.resolve(candidate.ime.commitNow()).then(fire, fire);
      return true;
    }
    fire();
    return true;
  }

  /* ---------------- 精准判错展示辅助（多空逐空标红 + 大题红/黄行内定位） ---------------- */
  var TEX_TWO_ARG_CMDS = {
    frac: 1, dfrac: 1, tfrac: 1, cfrac: 1, binom: 1, dbinom: 1, tbinom: 1,
    overset: 1, underset: 1, stackrel: 1, textcolor: 1, colorbox: 1
  };
  var TEX_ONE_ARG_CMDS = {
    sqrt: 1, text: 1, textrm: 1, textbf: 1, textit: 1, mathrm: 1, mathbf: 1,
    mathit: 1, mathbb: 1, mathcal: 1, mathfrak: 1, mathsf: 1, mathtt: 1,
    boldsymbol: 1, bm: 1, operatorname: 1, bar: 1, overline: 1, underline: 1,
    vec: 1, hat: 1, widehat: 1, tilde: 1, widetilde: 1, dot: 1, ddot: 1,
    acute: 1, grave: 1, check: 1, breve: 1, overbrace: 1, underbrace: 1,
    overrightarrow: 1, overleftarrow: 1, xrightarrow: 1, xleftarrow: 1,
    not: 1, color: 1, boxed: 1, cancel: 1, bcancel: 1, xcancel: 1, sout: 1,
    phantom: 1, hphantom: 1, vphantom: 1, smash: 1, mathclap: 1, llap: 1,
    rlap: 1, left: 1, right: 1, big: 1, Big: 1, bigg: 1, Bigg: 1,
    bigl: 1, bigr: 1, Bigl: 1, Bigr: 1, biggl: 1, biggr: 1, Biggl: 1,
    Biggr: 1, bigm: 1, Bigm: 1, biggm: 1, Biggm: 1, middle: 1
  };

  function isEscapedAt(str, idx) {
    var bs = 0;
    var k = idx - 1;
    while (k >= 0 && str.charAt(k) === '\\') { bs++; k--; }
    return bs % 2 === 1;
  }

  /* 扫描文本中全部 KaTeX 公式区间（$$...$$、\[...\]、$...$、\(...\)），跳过反引号代码 */
  function findMathRanges(src) {
    var s = String(src || '');
    var ranges = [];
    var i = 0, n = s.length;
    while (i < n) {
      var ch = s.charAt(i);
      if (ch === '`') {
        var tLen = 1;
        while (i + tLen < n && s.charAt(i + tLen) === '`') tLen++;
        var closeTick = s.indexOf(s.slice(i, i + tLen), i + tLen);
        if (closeTick >= 0) { i = closeTick + tLen; continue; }
      }
      if (ch === '\\' && !isEscapedAt(s, i) && (s.charAt(i + 1) === '(' || s.charAt(i + 1) === '[')) {
        var isBracket = s.charAt(i + 1) === '[';
        var closeTok = isBracket ? '\\]' : '\\)';
        var endPos = s.indexOf(closeTok, i + 2);
        while (endPos >= 0 && isEscapedAt(s, endPos)) {
          endPos = s.indexOf(closeTok, endPos + 2);
        }
        if (endPos >= 0) {
          ranges.push({
            start: i,
            end: endPos + 2,
            open: isBracket ? '\\[' : '\\(',
            close: closeTok,
            display: isBracket
          });
          i = endPos + 2;
          continue;
        }
      }
      if (ch === '$' && !isEscapedAt(s, i)) {
        if (s.charAt(i + 1) === '$') {
          var endDisp = s.indexOf('$$', i + 2);
          while (endDisp >= 0 && isEscapedAt(s, endDisp)) {
            endDisp = s.indexOf('$$', endDisp + 2);
          }
          if (endDisp >= 0) {
            ranges.push({ start: i, end: endDisp + 2, open: '$$', close: '$$', display: true });
            i = endDisp + 2;
            continue;
          }
        } else {
          var j = i + 1;
          var endInline = -1;
          while (j < n) {
            if (s.charAt(j) === '$' && !isEscapedAt(s, j)) {
              if (s.charAt(j + 1) === '$') { j += 2; continue; }
              endInline = j;
              break;
            }
            j++;
          }
          if (endInline > i + 1) {
            var inner = s.slice(i + 1, endInline);
            var trimmed = inner.trim();
            var looksCurrency = /^\d+(?:\.\d+)?(?:\s*[^\d\\=<>^_{}+*/|]+\s*)$/.test(trimmed);
            if (trimmed && !looksCurrency) {
              ranges.push({ start: i, end: endInline + 1, open: '$', close: '$', display: false });
              i = endInline + 1;
              continue;
            }
          }
        }
      }
      i++;
    }
    return ranges;
  }

  /* 检查行内 TeX 源码能否在 splitPos 处安全拆成两段独立公式而不破坏花括号/命令参数/成对定界 */
  function scanTexBalance(frag) {
    var braceDepth = 0;
    var lrDepth = 0;
    var envDepth = 0;
    var pendingArgs = 0;
    var allowOptBracket = false;
    var k = 0, len = frag.length;
    while (k < len) {
      var ch = frag.charAt(k);
      if (/\s/.test(ch)) { k++; continue; }
      if (allowOptBracket && braceDepth === 0 && ch === '[') {
        var bDepth = 1;
        k++;
        while (k < len && bDepth > 0) {
          var bc = frag.charAt(k);
          if (bc === '\\') { k += 2; continue; }
          if (bc === '[') bDepth++;
          else if (bc === ']') bDepth--;
          k++;
        }
        allowOptBracket = false;
        if (bDepth !== 0) return { ok: false };
        continue;
      }
      allowOptBracket = false;
      if (ch === '\\') {
        if (k + 1 >= len) return { ok: false };
        var nxt = frag.charAt(k + 1);
        if (/[a-zA-Z]/.test(nxt)) {
          var endCmd = k + 2;
          while (endCmd < len && /[a-zA-Z]/.test(frag.charAt(endCmd))) endCmd++;
          var cmd = frag.slice(k + 1, endCmd);
          if (braceDepth === 0) {
            if (cmd === 'left') lrDepth++;
            else if (cmd === 'right') {
              lrDepth--;
              if (lrDepth < 0) return { ok: false };
            } else if (cmd === 'begin') envDepth++;
            else if (cmd === 'end') {
              envDepth--;
              if (envDepth < 0) return { ok: false };
            }
            if (pendingArgs > 0 && cmd !== 'limits' && cmd !== 'nolimits') {
              pendingArgs--;
            }
            if (TEX_TWO_ARG_CMDS[cmd]) {
              pendingArgs += 2;
            } else if (TEX_ONE_ARG_CMDS[cmd]) {
              pendingArgs += 1;
              if (cmd === 'sqrt' || cmd === 'xrightarrow' || cmd === 'xleftarrow') allowOptBracket = true;
            }
          }
          k = endCmd;
          continue;
        }
        if (braceDepth === 0 && pendingArgs > 0) pendingArgs--;
        k += 2;
        continue;
      }
      if (ch === '{') {
        braceDepth++;
        k++;
        continue;
      }
      if (ch === '}') {
        braceDepth--;
        if (braceDepth < 0) return { ok: false };
        if (braceDepth === 0 && pendingArgs > 0) pendingArgs--;
        k++;
        continue;
      }
      if (braceDepth === 0) {
        if (ch === '^' || ch === '_') {
          pendingArgs = Math.max(pendingArgs, 1);
        } else if (pendingArgs > 0) {
          pendingArgs--;
        }
      }
      k++;
    }
    return {
      ok: braceDepth === 0 && lrDepth === 0 && envDepth === 0 && pendingArgs === 0
    };
  }

  function canSplitTexAt(inner, splitPos) {
    if (splitPos <= 0 || splitPos >= inner.length) return true;
    if (isEscapedAt(inner, splitPos)) return false;
    if (/[a-zA-Z]/.test(inner.charAt(splitPos))) {
      var p = splitPos;
      while (p > 0 && /[a-zA-Z]/.test(inner.charAt(p - 1))) p--;
      if (p > 0 && inner.charAt(p - 1) === '\\' && !isEscapedAt(inner, p - 1)) return false;
    }
    var left = inner.slice(0, splitPos);
    var right = inner.slice(splitPos);
    var rightTrim = right.replace(/^\s+/, '');
    if (/^(?:[\^_'}]|\\(?:right|end|limits|nolimits)(?![a-zA-Z]))/.test(rightTrim)) return false;
    return scanTexBalance(left).ok && scanTexBalance(right).ok;
  }

  function findEnclosingMath(mathRanges, pos) {
    for (var i = 0; i < mathRanges.length; i++) {
      if (mathRanges[i].start < pos && pos < mathRanges[i].end) return mathRanges[i];
    }
    return null;
  }

  function adjustMatchesForMath(src, matched, mathRanges) {
    if (!matched.length || !mathRanges.length) return matched;
    var adjusted = [];
    for (var i = 0; i < matched.length; i++) {
      var m = { start: matched[i].start, end: matched[i].end, level: matched[i].level, tag: matched[i].tag };
      var rStart = findEnclosingMath(mathRanges, m.start);
      if (rStart) {
        var sInnerStart = rStart.start + rStart.open.length;
        var sInnerEnd = rStart.end - rStart.close.length;
        if (rStart.display || m.start <= sInnerStart || !src.slice(sInnerStart, m.start).trim()) {
          m.start = rStart.start;
        } else if (m.start >= sInnerEnd || !src.slice(m.start, sInnerEnd).trim()) {
          m.start = rStart.end;
        } else if (!canSplitTexAt(src.slice(sInnerStart, sInnerEnd), m.start - sInnerStart)) {
          m.start = rStart.start;
        }
      }
      var rEnd = findEnclosingMath(mathRanges, m.end);
      if (rEnd) {
        var eInnerStart = rEnd.start + rEnd.open.length;
        var eInnerEnd = rEnd.end - rEnd.close.length;
        if (rEnd.display || m.end >= eInnerEnd || !src.slice(m.end, eInnerEnd).trim()) {
          m.end = rEnd.end;
        } else if (m.end <= eInnerStart || !src.slice(eInnerStart, m.end).trim()) {
          m.end = rEnd.start;
        } else if (!canSplitTexAt(src.slice(eInnerStart, eInnerEnd), m.end - eInnerStart)) {
          m.end = rEnd.end;
        }
      }
      if (m.end > m.start) adjusted.push(m);
    }
    adjusted.sort(function (a, b) { return a.start - b.start || b.end - a.end; });
    var merged = [];
    for (var j = 0; j < adjusted.length; j++) {
      var cur = adjusted[j];
      if (merged.length && cur.start < merged[merged.length - 1].end) {
        var prev = merged[merged.length - 1];
        if (cur.end > prev.end) prev.end = cur.end;
        if (cur.level === 'error') prev.level = 'error';
        if (cur.tag) {
          var prevTags = prev.tag ? prev.tag.split('·') : [];
          if (prevTags.indexOf(cur.tag) < 0) prevTags.push(cur.tag);
          prev.tag = prevTags.join('·');
        }
      } else {
        merged.push(cur);
      }
    }
    return merged;
  }

  /* 对落在行内公式内部的切片自动补齐成对开/闭定界符，避免 <mark> 截断 $...$ 导致源码裸露 */
  function wrapSliceMathDelimiters(src, segStart, segEnd, mathRanges) {
    var raw = src.slice(segStart, segEnd);
    if (!raw || !raw.trim() || !mathRanges.length) return raw;
    var openMath = findEnclosingMath(mathRanges, segStart);
    var closeMath = findEnclosingMath(mathRanges, segEnd);
    var needOpen = false;
    var needClose = false;
    if (openMath && !openMath.display) {
      var openLimit = Math.min(segEnd, openMath.end - openMath.close.length);
      if (segStart >= openMath.start + openMath.open.length && src.slice(segStart, openLimit).trim()) {
        needOpen = true;
      }
    }
    if (closeMath && !closeMath.display) {
      var closeBase = Math.max(segStart, closeMath.start + closeMath.open.length);
      if (segEnd <= closeMath.end - closeMath.close.length && src.slice(closeBase, segEnd).trim()) {
        needClose = true;
      }
    }
    if (!needOpen && !needClose) return raw;
    var leadMatch = /^(\s*)/.exec(raw);
    var lead = leadMatch ? leadMatch[1] : '';
    var trailMatch = /(\s*)$/.exec(raw);
    var trail = trailMatch ? trailMatch[1] : '';
    var core = raw.slice(lead.length, raw.length - trail.length);
    if (!core) return raw;
    if (needOpen) core = openMath.open + core;
    if (needClose) core = core + closeMath.close;
    return lead + core + trail;
  }

  function rangeHasDisplayMath(segStart, segEnd, mathRanges) {
    for (var i = 0; i < mathRanges.length; i++) {
      var r = mathRanges[i];
      if (r.display && r.start < segEnd && r.end > segStart) return true;
    }
    return false;
  }

  function repairUnpairedInlineDollar(text) {
    var s = String(text || '');
    if (s.indexOf('$') < 0) return s;
    var ranges = findMathRanges(s);
    var lonePositions = [];
    for (var i = 0; i < s.length; i++) {
      if (s.charAt(i) !== '$' || isEscapedAt(s, i)) continue;
      if (s.charAt(i + 1) === '$') { i++; continue; }
      var inRange = false;
      for (var ri = 0; ri < ranges.length; ri++) {
        if (i >= ranges[ri].start && i < ranges[ri].end) { inRange = true; break; }
      }
      if (!inRange) lonePositions.push(i);
    }
    if (lonePositions.length !== 1) return s;
    var pos = lonePositions[0];
    var after = s.slice(pos + 1).trim();
    var before = s.slice(0, pos).trim();
    if (after && (/\\[a-zA-Z]{2,}|[=<>^_{}]/.test(after))) return s + '$';
    if (before && (/\\[a-zA-Z]{2,}|[=<>^_{}]/.test(before))) return '$' + s;
    return s;
  }

  function splitBlankParts(text) {
    var raw = String(text || '').trim();
    if (!raw) return [];
    var norm = raw.replace(/\\;/g, ' ');
    var mathRanges = findMathRanges(norm);
    var parts = [];
    var last = 0;
    for (var i = 0; i < norm.length; i++) {
      var ch = norm.charAt(i);
      if ((ch === ';' || ch === '；') && !findEnclosingMath(mathRanges, i)) {
        parts.push(norm.slice(last, i));
        last = i + 1;
      }
    }
    parts.push(norm.slice(last));
    var out = [];
    for (var pi = 0; pi < parts.length; pi++) {
      out.push(String(parts[pi] || '').trim().replace(/^第\s*\d+\s*空\s*[:：]\s*/, '').trim());
    }
    return out;
  }

  function normalizeBlankToken(s) {
    return String(s || '')
      .replace(/\$/g, '')
      .replace(/\\(?:mathrm|text|rm)\{([^}]*)\}/g, '$1')
      .replace(/[\s\u00a0]+/g, '')
      .replace(/[，,]/g, ',')
      .replace(/[（(]/g, '(')
      .replace(/[）)]/g, ')')
      .replace(/＝/g, '=')
      .toLowerCase();
  }

  function deriveFallbackBlankResults(myText, stdText, isCorrect) {
    var myParts = splitBlankParts(myText);
    var stdParts = splitBlankParts(stdText);
    if (myParts.length < 2 || myParts.length > 6 || myParts.length !== stdParts.length) return null;
    var out = [];
    var hasDiff = false;
    for (var i = 0; i < myParts.length; i++) {
      var ok = isCorrect === true
        ? true
        : (normalizeBlankToken(myParts[i]) !== '' && normalizeBlankToken(myParts[i]) === normalizeBlankToken(stdParts[i]));
      if (!ok) hasDiff = true;
      out.push({ index: i + 1, answer: myParts[i], correct: ok });
    }
    if (isCorrect === false && !hasDiff) return null;
    return out;
  }

  function buildCompactIndexMap(str, stripDollar) {
    var chars = [];
    var map = [];
    for (var i = 0; i < str.length; i++) {
      var ch = str.charAt(i);
      if (/\s/.test(ch)) continue;
      if (stripDollar && ch === '$') continue;
      chars.push(ch);
      map.push(i);
    }
    return { text: chars.join(''), map: map };
  }

  function overlapsUsed(start, end, used) {
    for (var i = 0; i < used.length; i++) {
      if (start < used[i].end && end > used[i].start) return true;
    }
    return false;
  }

  function findQuoteRange(haystack, needle, used) {
    if (!haystack || !needle) return null;
    var pos = 0;
    while (pos < haystack.length) {
      var idx = haystack.indexOf(needle, pos);
      if (idx < 0) break;
      var end = idx + needle.length;
      if (!overlapsUsed(idx, end, used)) return { start: idx, end: end };
      pos = idx + 1;
    }
    var modes = [false, true];
    for (var mi = 0; mi < modes.length; mi++) {
      var stripD = modes[mi];
      var hMap = buildCompactIndexMap(haystack, stripD);
      var nMap = buildCompactIndexMap(needle, stripD);
      if (!nMap.text || nMap.text.length < 2) continue;
      var cPos = 0;
      while (cPos < hMap.text.length) {
        var cIdx = hMap.text.indexOf(nMap.text, cPos);
        if (cIdx < 0) break;
        var origStart = hMap.map[cIdx];
        var origEnd = hMap.map[cIdx + nMap.text.length - 1] + 1;
        if (!overlapsUsed(origStart, origEnd, used)) return { start: origStart, end: origEnd };
        cPos = cIdx + 1;
      }
    }
    return null;
  }

  function renderAnnotatedAnswer(myText, mistakeSpans, missingSteps, subject, formatters) {
    var fmtPreview = formatters && typeof formatters.formatPreviewMath === 'function'
      ? formatters.formatPreviewMath
      : function (s) { return { text: String(s || '') }; };
    var fmtMath = formatters && typeof formatters.formatMathText === 'function'
      ? formatters.formatMathText
      : function (s) { return String(s || ''); };
    var spans = Array.isArray(mistakeSpans) ? mistakeSpans : [];
    var missing = Array.isArray(missingSteps) ? missingSteps.filter(Boolean) : [];
    var matched = [];
    var unmatched = [];
    for (var i = 0; i < spans.length; i++) {
      var sp = spans[i];
      if (!sp || !sp.quote) continue;
      var formattedQ = fmtPreview(sp.quote, { subject: subject || '' }).text;
      var rng = findQuoteRange(myText, formattedQ, matched) || (formattedQ !== sp.quote ? findQuoteRange(myText, sp.quote, matched) : null);
      if (rng) {
        matched.push({ start: rng.start, end: rng.end, level: sp.level === 'partial' ? 'partial' : 'error', tag: String(sp.tag || '').trim() });
      } else {
        unmatched.push({ quote: formattedQ || sp.quote, level: sp.level === 'partial' ? 'partial' : 'error', tag: String(sp.tag || '').trim() });
      }
    }
    var mathRanges = findMathRanges(myText);
    matched = adjustMatchesForMath(myText, matched, mathRanges);
    var nodes = [];
    var cursor = 0;
    for (var mi = 0; mi < matched.length; mi++) {
      var m = matched[mi];
      if (m.start > cursor) {
        nodes.push(wrapSliceMathDelimiters(myText, cursor, m.start, mathRanges));
      }
      var segText = wrapSliceMathDelimiters(myText, m.start, m.end, mathRanges);
      var markChildren = [h('span.fb-mark-text', { text: segText })];
      if (m.tag) {
        markChildren.push(h('span.fb-mark-tag.' + (m.level === 'partial' ? 'is-partial' : 'is-error'), { text: m.tag }));
      }
      var dispCls = rangeHasDisplayMath(m.start, m.end, mathRanges) ? '.has-display-math' : '';
      nodes.push(h('mark.fb-mark.' + (m.level === 'partial' ? 'is-partial' : 'is-error') + dispCls, markChildren));
      cursor = m.end;
    }
    if (cursor < myText.length) {
      nodes.push(wrapSliceMathDelimiters(myText, cursor, myText.length, mathRanges));
    }
    var wrapChildren = [h('div.fb-ans-value.is-annotated', nodes.length ? nodes : [myText])];
    if (unmatched.length) {
      wrapChildren.push(h('div.fb-mark-unmatched', unmatched.map(function (u) {
        var lvlCls = u.level === 'partial' ? '.is-partial' : '.is-error';
        return h('span.fb-mark-unmatched-item' + lvlCls, [
          u.tag ? h('span.fb-mark-tag' + lvlCls, { text: u.tag }) : null,
          h('span.fb-mark-text', { text: repairUnpairedInlineDollar(u.quote) })
        ]);
      })));
    }
    if (missing.length) {
      wrapChildren.push(h('div.fb-missing-steps', [
        h('span.fb-missing-label', { text: '漏写：' }),
        h('span.fb-missing-list', missing.map(function (ms) {
          return h('span.fb-missing-chip', { text: fmtMath(ms, { unescapeNewlines: true, stripMarkdown: true }) });
        }))
      ]));
    }
    return h('div.fb-ans-annotated', wrapChildren);
  }

  function buildBlankChipsNode(blankResults, subject, formatters) {
    var fmtPreview = formatters && typeof formatters.formatPreviewMath === 'function'
      ? formatters.formatPreviewMath
      : function (s) { return { text: String(s || '') }; };
    return h('span.fb-blank-chips', blankResults.map(function (item, idx) {
      var bIdx = (item && item.index != null) ? item.index : (idx + 1);
      var rawAns = item && item.answer != null ? String(item.answer).trim() : '';
      var formatted = rawAns ? fmtPreview(rawAns, { subject: subject || '' }).text : '（未填）';
      var isWrong = item && item.correct === false;
      return h('span.fb-blank-item' + (isWrong ? '.is-wrong' : '.is-neutral'), [
        h('span.fb-blank-idx', { text: '第' + bIdx + '空：' }),
        h('span.fb-blank-val', { text: formatted })
      ]);
    }));
  }

  function buildCompareBlock(opts, formatters) {
    opts = opts || {};
    var myText = String(opts.myAnswer || ''), stdText = String(opts.stdAnswer || '');
    var showMy = !!(myText && opts.showMy !== false);
    var showStd = !!(stdText && (opts.showStd !== undefined ? opts.showStd : opts.correct !== true));
    var blankResults = Array.isArray(opts.blankResults) && opts.blankResults.length ? opts.blankResults : null;
    var mistakeSpans = Array.isArray(opts.mistakeSpans) && opts.mistakeSpans.length ? opts.mistakeSpans : null;
    var missingSteps = Array.isArray(opts.missingSteps) && opts.missingSteps.length ? opts.missingSteps : null;
    var hasOpenAnnotations = !!(mistakeSpans || missingSteps);
    if (!showMy && !showStd && !blankResults && !missingSteps) return null;
    var renderPara = formatters && typeof formatters.renderRichParagraph === 'function'
      ? formatters.renderRichParagraph
      : function (txt, cls) { return h('p' + (cls ? '.' + cls : ''), { text: txt }); };
    var myLabel = opts.myLabel || '我的作答：';
    var isCompact = !hasOpenAnnotations && (!showMy || (myText.indexOf('\n') < 0 && myText.length <= 72)) && (!showStd || (stdText.indexOf('\n') < 0 && stdText.length <= 72));
    var myChipCls = opts.correct === false ? '.is-wrong' : '.is-neutral';
    if (blankResults) {
      return h('div.fb-answer-compare.has-blanks', [
        h('span.fb-ans-pair', [h('span.fb-ans-label', { text: myLabel }), buildBlankChipsNode(blankResults, opts.subject, formatters)]),
        showStd ? h('span.fb-ans-pair', [h('span.fb-ans-label', { text: '标准答案：' }), h('span.fb-ans-chip.is-ok', { text: stdText })]) : null
      ]);
    }
    if (isCompact) {
      return h('div.fb-answer-compare', [
        showMy ? h('span.fb-ans-pair', [h('span.fb-ans-label', { text: myLabel }), h('span.fb-ans-chip' + myChipCls, { text: myText })]) : null,
        showStd ? h('span.fb-ans-pair', [h('span.fb-ans-label', { text: '标准答案：' }), h('span.fb-ans-chip.is-ok', { text: stdText })]) : null
      ]);
    }
    var myBlockContent = hasOpenAnnotations
      ? renderAnnotatedAnswer(myText, mistakeSpans, missingSteps, opts.subject, formatters)
      : renderPara(myText, 'fb-ans-value');
    return h('div.fb-answer-stack', [
      (showMy || missingSteps) ? h('div.fb-ans-block', [h('div.fb-ans-label', { text: myLabel }), myBlockContent]) : null,
      showStd ? h('div.fb-ans-block', [h('div.fb-ans-label', { text: '标准答案：' }), renderPara(stdText, 'fb-ans-value')]) : null
    ]);
  }

  global.QuestionFollowup = {
    create: create,
    createParts: createParts,
    buildPayload: buildPayload,
    deriveFallbackBlankResults: deriveFallbackBlankResults,
    buildBlankChipsNode: buildBlankChipsNode,
    renderAnnotatedAnswer: renderAnnotatedAnswer,
    buildCompareBlock: buildCompareBlock,
    isExpanded: function (key) { return !!(runtimeMap[key] && runtimeMap[key].expanded); },
    triggerK7Send: triggerK7Send,
    flushPendingAttributions: flushPendingAttributions,
    abortAll: abortAll,
    _resetRuntimeForTest: resetRuntimeForTest
  };
  if (global.PageLifecycle && typeof PageLifecycle.registerDraftFlusher === 'function') {
    PageLifecycle.registerDraftFlusher('question-followup', flushPendingAttributions);
  }
})(typeof window !== 'undefined' ? window : this);
