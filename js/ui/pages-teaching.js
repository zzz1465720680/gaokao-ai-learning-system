/* Recovery composition: preserved functions plus explicitly new missing helpers.
   Complete previous UI byte identity is not claimed. */
(function (global) {
  'use strict';
  if (!global.CourseContent || !global.CourseUI) return;
  var C=CourseContent,h=UI.h,originalStudy=Pages.courseStudy;
  var stages=['concepts','examples','practice'];
  var stageNames=['讲明白','看怎么用','自己做'];
  var meaningCache=Object.create(null);
  var revealedHintsMap=Object.create(null);
  var activeMeaningCtrls=[];
  function abortMeaningRequests(){
    while(activeMeaningCtrls.length){
      var ctrl=activeMeaningCtrls.pop();
      try{if(ctrl && typeof ctrl.abort==='function')ctrl.abort();}catch(e){}
    }
  }
  function trackMeaningCtrl(ctrl){if(ctrl)activeMeaningCtrls.push(ctrl);}
  function untrackMeaningCtrl(ctrl){var i=activeMeaningCtrls.indexOf(ctrl);if(i>=0)activeMeaningCtrls.splice(i,1);}
  function p(text, cls) { return h('p' + (cls ? '.' + cls : ''), { text: text, style: { whiteSpace: 'pre-wrap' } }); }

  function text(x) { if (x == null) return ''; if (typeof x === 'string') return x; if (Array.isArray(x)) return x.map(text).join('\n'); if (typeof x === 'object') return Object.keys(x).map(function (k) { return k + '：' + text(x[k]); }).join('\n'); return String(x); }

  function button(label, action, primary) { return h('button.btn' + (primary ? '.primary' : ''), { type: 'button', text: label, onclick: action }); }

  function details(title, body) { return h('details.study-details', [h('summary', { text: title }), h('div', body)]); }

  function list(items) { return h('ul.teaching-list', (items || []).filter(Boolean).map(function (s) { return h('li', { text: text(s) }); })); }

  function guide(id) { return global.TEACHING_GUIDES && TEACHING_GUIDES.guides[id]; }

  function state(id) { var c = C.context('K:' + id); return c.teaching || (c.teaching = { stage: 'concepts', example: 0, practiceCount: 1, selfCheck: '', visited: {} }); }

  // Old positions remain in storage and history; only their presentation changes.
  function stageFor(value) { return value === 'compare' ? 'concepts' : stages.indexOf(value) >= 0 ? value : 'concepts'; }

  function lessonGoal(l) {
    var goal=text((l.objectives || [])[0] || l.what || l.title).replace(/\s+/g,' ').trim();
    var sentence=goal.match(/^[^。！？]+[。！？]?/);
    return sentence ? sentence[0] : goal;
  }

  function rememberStudy(s) {
    var dates=s.studyDates || [];if(s.selfCheckedAt || s.updatedAt){var previous=LearningEvidence.dateOf(s.selfCheckedAt || s.updatedAt);if(previous && dates.indexOf(previous)<0)dates.push(previous);}
    var today=LearningEvidence.dateOf(new Date().toISOString());if(dates.indexOf(today)<0)dates.push(today);s.studyDates=dates.sort();
  }

  function update(id, change, focus, round) {
    var result = Store.transaction(function () { if(round != null && C.context('K:' + id).round !== round)return {ok:false,reason:'学习轮次已变化，请重新进入'};var s = state(id); rememberStudy(s); change(s); s.updatedAt = new Date().toISOString(); return { ok: true }; });
    if (!result.ok) { UI.toast(result.reason || result.error || '记录未保存，请留意保存状态。', 5000); return; }
    App.rerender();
    if (focus) setTimeout(function () { var node = document.querySelector('[data-teaching-title]'); if (node) { node.scrollIntoView({block:'start',behavior:'auto'}); node.focus({ preventScroll: true }); } }, 0);
  }

  function setStage(id, value, round) { update(id, function (s) { s.stage = value; s.visited = s.visited || {}; s.visited[value] = new Date().toISOString(); if (value === 'practice') C.context('K:' + id).readDone = true; }, true, round); }

  function worked(ex, number, total) {
    return h('article.worked-example', [p('完整示范 ' + (number + 1) + ' / ' + total + ' · 跟着读即可', 'teaching-kicker'), h('h3', { text: ex.title || '把例子讲清楚' }), p(ex.problem, 'worked-problem'), wordHelp(ex), sentenceMaps(ex),
      ex.diagram && typeof ex.diagram === 'object' ? diagram(ex.diagram) : null,
      ex.steps && ex.steps.length ? h('ol.worked-steps', ex.steps.map(function (step) { return h('li', [h('strong', { text: step.title }), p(step.body)]); })) : null,
      h('div.teaching-callout.answer', [h('span.keypoint-label', { text: '结论' }), p(ex.answer)]),
      ex.transfer ? h('div.teaching-callout', [h('span.keypoint-label', { text: '迁移' }), p(ex.transfer)]) : null]);
  }

  // Explicit per-example mappings opt a guide into durable reference exposure.
  // Render reference text and maps lazily: not even hidden answer DOM precedes saving.
  function reviewedWorked(id, ex, number, total, current) {
    var g=guide(id);
    var contract=C.reviewedExampleReferences(id);
    if(contract && (!g || JSON.stringify(g.example_review_question_ids)!==JSON.stringify(contract)))return p('示范与原题的对应关系尚未核对，暂不展开参考。','hint');
    if(!g || !Object.prototype.hasOwnProperty.call(g,'example_review_question_ids'))return worked(ex,number,total);
    function mapping() {
      var live=guide(id), lesson=C.lesson(id), rows=live && live.examples, refs=live && live.review_question_ids, maps=live && live.example_review_question_ids;
      if(contract && JSON.stringify(maps)!==JSON.stringify(C.reviewedExampleReferences(id)))return null;
      if(!lesson || !Array.isArray(rows) || !Array.isArray(refs) || !refs.length || !Array.isArray(maps) || maps.length!==rows.length || refs.length!==(lesson.question_ids || []).length || rows[number]!==ex)return null;
      if(refs.some(function(qid,i){var q=C.data.questions[qid];return typeof qid!=='string' || refs.indexOf(qid)!==i || (lesson.question_ids || []).indexOf(qid)<0 || !q || q.id!==qid || (q.knowledge_id || q.primary_knowledge_id)!==id;}))return null;
      if(maps.some(function(ids){return !Array.isArray(ids) || ids.some(function(qid,i){return refs.indexOf(qid)<0 || ids.indexOf(qid)!==i;});}))return null;
      if(refs.some(function(qid){return !maps.some(function(ids){return ids.indexOf(qid)>=0;});}))return null;
      return {ids:maps[number],fingerprint:JSON.stringify([live,refs.map(function(qid){return LearningEvidence.exposureSnapshot(C.data.questions[qid]);})])};
    }
    var expected=mapping();
    if(!expected)return p('示范与原题的对应关系尚未核对，暂不展开参考。','hint');
    if(!expected.ids.length)return worked(ex,number,total);
    var round=C.context('K:'+id).round, body=h('div'), panel=h('details.study-details.worked-reference',[h('summary',{text:'查看原题参考示范（将记录为已接触）'}),body]);
    function valid(){var live=mapping();return !!live && live.fingerprint===expected.fingerprint && C.context('K:'+id).round===round && (!current || !!current());}
    CourseUI.bindMaterialPanel(panel,function(){
      if(!valid())return {ok:false,reason:'示范或学习位置已变化，请重新进入'};
      for(var i=0;i<expected.ids.length;i++){var result=C.exposeQuestion('K:'+id,expected.ids[i]);if(!result || !result.ok)return result;}
      return {ok:true};
    },function(){
      if(!valid())return false;
      UI.clear(body);body.appendChild(worked(ex,number,total));if(panel.classList.contains('course-reference-inline'))panel.classList.add('course-reference-ready');if(global.LearningUI)LearningUI.math(body);return true;
    });
    return panel;
  }

  function legacyExamples(l) { return (l.examples || []).map(function (e) { return { title: e.title || '原课程例句详解', problem: [e.en || e.sentence || '', e.zh || e.translation || ''].filter(Boolean).join('\n'), answer: text(e.analysis || e.note || e), steps: [] }; }); }

  function explanation(id, stage, options) {
    var l = C.lesson(id), g = guide(id), s = state(id); if (!l) return p('这项任务尚未关联可用讲解。');
    stage=stageFor(stage);
    var round=C.context('K:'+id).round;
    if (stage === 'examples') {
      var examples = examplesFor(id,l,g), index = Math.min(Math.max(0, s.example || 0), Math.max(0, examples.length - 1));
      var example=examples.length ? reviewedWorked(id, examples[index], index, examples.length) : p('本课暂无额外例题，可以回看原有讲解。');
      // Entering the example stage requests the same durable gate automatically.
      // reviewedWorked itself stays lazy/closed for primers and practice hints.
      if(options && options.showExample && example.classList.contains('worked-reference')){example.classList.add('course-reference-inline');example.open=true;}
      return h('div', [index > 0 ? p('这一次，留意情境或条件变了，判断依据怎样调整。', 'teaching-lead') : null, example,
        examples.length > 1 ? h('div.teaching-actions', [button('还没懂，换个例子', function () { update(id, function (s) { s.example = (index + 1) % examples.length; }, true, round); }), p('每个例子都能反复看，不记作答题。', 'hint')]) : null]);
    }
    var comparisons = g ? g.contrasts || [] : (l.comparisons || []).map(function (x) { return { left: x.name || '相近用法', right: x.diff || text(x), rule: '' }; });
    var conditions=(Array.isArray(l.conditions) ? l.conditions : [text(l.conditions)]).filter(Boolean),pitfalls=g ? g.pitfalls : l.pitfalls;
    return h('div', [p(g ? g.hook : l.what, 'teaching-lead'),
      (g ? g.concepts : [{ title: '这是什么，为什么学', body: l.what + '\n' + l.why }].concat((l.rules || []).map(function (r, i) { return { title: '理解要点 ' + (i + 1), body: text(r) }; }))).map(function (x, i) { return h('section.concept-block', [p(String(i + 1).padStart(2, '0') + ' / 理解要点', 'teaching-kicker'), h('h3', { text: x.title }), p(x.body)]); }),
      anatomy(g && g.anatomy), !g && l.formula ? h('div.teaching-callout', [h('span.keypoint-label', { text: '结构' }), p(text(l.formula))]) : null,
      g && l.why ? h('section.concept-purpose',[h('h3',{text:'为什么要这样理解'}),p(l.why)]) : null,
      conditions.length ? h('section.concept-conditions',[h('h3',{text:'使用前先核对的条件'}),list(conditions)]) : null,
      comparisons.length ? h('section.concept-contrasts',[h('h3',{text:'放在一起辨清楚'}),comparisons.map(function (x) { return h('div.contrast-card', [h('div.contrast-pair', [p(x.left), p(x.right)]), x.rule ? p(x.rule, 'contrast-rule') : null]); })]) : null,
      pitfalls && pitfalls.length ? h('div.teaching-callout.caution',[h('span.keypoint-label',{text:'容易错在哪里'}),list(pitfalls)]) : null]);
  }



  // v3.1 随堂练习分步解析：只展示 steps[] 与 mistake，不改判分/自评/Store 写入。
  function practiceGuide(pGuide) {
    if (!pGuide || typeof pGuide !== 'object') return null;
    var rows = Array.isArray(pGuide.steps) ? pGuide.steps.filter(Boolean) : [];
    return h('div.lesson-practice-guide', [
      h('h4', { text: '分步解析' }),
      rows.length ? h('ol.worked-steps', rows.map(function (step) { return h('li.worked-step-item', [step.title ? h('strong.step-title', { text: step.title }) : null, p(step.body || '', 'step-body')]); })) : null,
      pGuide.mistake ? h('div.teaching-callout.caution', [h('span.keypoint-label', { text: '易错提醒' }), p(pGuide.mistake)]) : null
    ]);
  }

  function buildZhChunksNode(chunks) {
    if (!Array.isArray(chunks) || !chunks.length) return null;
    var items = chunks.filter(function (it) {
      return it && typeof it === 'object' && (String(it.en || '').trim() || String(it.zh || '').trim());
    });
    if (!items.length) return null;
    var kids = [h('span.en-zh-chunks-label', { text: '句中词块' })];
    items.forEach(function (it, ci) {
      if (ci > 0) kids.push(h('span.en-zh-chunks-sep', { text: '·', 'aria-hidden': 'true' }));
      var enTxt = String(it.en || '').trim();
      var zhTxt = String(it.zh || '').trim();
      kids.push(h('span.en-zh-chunk-item', [
        enTxt ? h('span.en-zh-chunk-en', { lang: 'en', text: enTxt }) : null,
        (enTxt && zhTxt) ? h('span', { text: ' ' }) : null,
        zhTxt ? h('span.en-zh-chunk-zh', { text: zhTxt }) : null
      ]));
    });
    return h('div.en-zh-chunks', kids);
  }

  function buildMeaningAssist(id, q, round, courseTitle) {
    var stemSentence = String(q.prompt || q.stem || '').trim();
    if (id.slice(0, 2) !== 'K:' || !stemSentence) return null;
    var cacheKey = id + ':r' + round + ':' + q.id;
    var panel = h('div.en-meaning-panel', { hidden: true, 'aria-live': 'polite' });
    if (panel.setAttribute) panel.setAttribute('hidden', '');
    var triggerBtn = h('button.en-meaning-trigger', {
      type: 'button',
      text: '看句意',
      'aria-expanded': 'false',
      title: '仅看防剧透中文句意与关键短语（将记辅助，次轮换新题无中文复检）'
    });
    var panelOpen = false, busy = false, reqGen = 0;

    function setPanelVisible(show) {
      panelOpen = !!show;
      panel.hidden = !panelOpen;
      if (panelOpen) {
        if (panel.removeAttribute) panel.removeAttribute('hidden');
      } else if (panel.setAttribute) {
        panel.setAttribute('hidden', '');
      }
      triggerBtn.textContent = panelOpen ? '收起句意' : '看句意';
      triggerBtn.setAttribute('aria-expanded', panelOpen ? 'true' : 'false');
    }

    function renderMeaningData(data) {
      UI.clear(panel);
      var transText = String((data && (data.translation || data.rawText)) || '').trim();
      if (transText) {
        panel.appendChild(p(transText, 'en-meaning-text'));
      }
      var words = (data && Array.isArray(data.words)) ? data.words.filter(function (w) {
        return w && (String(w.word || '').trim() || String(w.meaning || '').trim());
      }) : [];
      if (words.length) {
        var wordKids = [];
        words.forEach(function (w, wi) {
          if (wi > 0) wordKids.push(h('span.en-zh-chunks-sep', { text: ' · ', 'aria-hidden': 'true' }));
          var wEn = String(w.word || '').trim();
          var wZh = String(w.meaning || '').trim();
          var wPos = String(w.pos || '').trim();
          wordKids.push(h('span', [
            wEn ? h('span.en-meaning-word-en', { lang: 'en', text: wEn }) : null,
            wPos ? h('span', { text: ' ' + wPos }) : null,
            wZh ? h('span.en-meaning-word-zh', { text: (wEn ? ' ' : '') + wZh }) : null
          ]));
        });
        panel.appendChild(h('p.en-meaning-words', wordKids));
      }
      panel.appendChild(p('已记辅助，次轮换新题无中文复检', 'en-meaning-note'));
    }

    function renderMeaningError(msg) {
      UI.clear(panel);
      panel.appendChild(h('p.en-meaning-error', { role: 'status', text: msg }));
      panelOpen = true;
      panel.hidden = false;
      if (panel.removeAttribute) panel.removeAttribute('hidden');
      triggerBtn.textContent = '看句意';
      triggerBtn.setAttribute('aria-expanded', 'true');
    }

    triggerBtn.onclick = function () {
      if (busy) return;
      if (meaningCache[cacheKey]) {
        if (panelOpen) {
          setPanelVisible(false);
          return;
        }
        renderMeaningData(meaningCache[cacheKey]);
        if (typeof C.recordQuestionHelp === 'function') C.recordQuestionHelp(id, q.id, 2, round);
        setPanelVisible(true);
        return;
      }
      if (!global.AI || typeof AI.translateEnglish !== 'function') {
        renderMeaningError('离线模式或翻译服务未就绪，可直接单击题干生词离线查义，不影响作答与提交。');
        return;
      }
      var AbortCtor = typeof AbortController === 'function' ? AbortController : global.AbortController;
      var ctrl = typeof AbortCtor === 'function' ? new AbortCtor() : null;
      trackMeaningCtrl(ctrl);
      busy = true;
      var myGen = ++reqGen;
      triggerBtn.disabled = true;
      triggerBtn.setAttribute('aria-busy', 'true');
      triggerBtn.textContent = '译句中…';
      var reqId = ('m_' + id + '_' + q.id + '_' + Date.now().toString(36)).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120);
      Promise.resolve().then(function () {
        return AI.translateEnglish(
          { sentence: stemSentence, context: q.context || '', course: courseTitle, mode: 'meaning_only' },
          { signal: ctrl ? ctrl.signal : undefined, requestId: reqId }
        );
      }).then(function (res) {
        untrackMeaningCtrl(ctrl);
        busy = false;
        if (myGen !== reqGen) return;
        if (panel.isConnected === false || triggerBtn.isConnected === false) return;
        if (global.App && typeof App.current === 'function' && App.current() !== 'courseStudy') return;
        if (C.context(id).round !== round) return;
        triggerBtn.disabled = false;
        if (triggerBtn.removeAttribute) triggerBtn.removeAttribute('aria-busy');
        if (res && res.ok && res.data && (res.data.translation || res.data.rawText || (Array.isArray(res.data.words) && res.data.words.length))) {
          meaningCache[cacheKey] = res.data;
          if (typeof C.recordQuestionHelp === 'function') C.recordQuestionHelp(id, q.id, 2, round);
          renderMeaningData(res.data);
          setPanelVisible(true);
        } else {
          var errKind = res && res.error ? res.error.kind : '';
          if (errKind === 'cancelled') {
            triggerBtn.textContent = '看句意';
            triggerBtn.setAttribute('aria-expanded', 'false');
            return;
          }
          var friendly = (errKind === 'service' || errKind === 'config' || errKind === 'connection')
            ? '当前未连接或未配置 AI 服务，暂无法译整句；可直接单击生词离线查义，不影响作答与提交。'
            : ((res && res.error && typeof AI.explainError === 'function') ? AI.explainError(res.error) : ((res && res.error && res.error.message) || '句意翻译暂不可用，可直接点词查义或稍后重试。'));
          renderMeaningError(friendly);
        }
      }).catch(function (err) {
        untrackMeaningCtrl(ctrl);
        busy = false;
        if (myGen !== reqGen) return;
        if (panel.isConnected === false || triggerBtn.isConnected === false) return;
        if (global.App && typeof App.current === 'function' && App.current() !== 'courseStudy') return;
        triggerBtn.disabled = false;
        if (triggerBtn.removeAttribute) triggerBtn.removeAttribute('aria-busy');
        if (err && err.name === 'AbortError') {
          triggerBtn.textContent = '看句意';
          triggerBtn.setAttribute('aria-expanded', 'false');
          return;
        }
        renderMeaningError('句意请求未完成，可直接单击生词离线查义，不影响作答与提交。');
      });
    };

    return { triggerBtn: triggerBtn, panel: panel };
  }

  function buildHintsBlock(id, q, round, isSteady) {
    if (isSteady || !Array.isArray(q.hints) || !q.hints.length) return null;
    var validHints = q.hints.map(function (s) { return String(s || '').trim(); }).filter(Boolean).slice(0, 2);
    if (!validHints.length) return null;
    var hintKey = id + ':r' + round + ':' + q.id;
    var revealed = 0;
    if (Object.prototype.hasOwnProperty.call(revealedHintsMap, hintKey)) {
      revealed = Math.min(validHints.length, revealedHintsMap[hintKey]);
    } else if (typeof C.getQuestionHelp === 'function' && !meaningCache[hintKey]) {
      revealed = Math.min(validHints.length, C.getQuestionHelp(id, q.id));
    }
    var wrap = h('div.q-hint-block');
    function renderHints() {
      UI.clear(wrap);
      if (revealed <= 0) {
        var step1Btn = h('button.q-hint-trigger', {
          type: 'button',
          text: validHints.length > 1 ? '卡住了？看思路（1/2）' : '卡住了？看思路',
          onclick: function () {
            revealed = 1;
            revealedHintsMap[hintKey] = 1;
            if (typeof C.recordQuestionHelp === 'function') C.recordQuestionHelp(id, q.id, 1, round);
            renderHints();
          }
        });
        wrap.appendChild(step1Btn);
        return;
      }
      var panelKids = [
        h('p.q-hint-item', [
          h('span.q-hint-step-label', { text: '思路 1' }),
          h('span', { text: validHints[0] })
        ])
      ];
      if (revealed >= 2 && validHints[1]) {
        panelKids.push(h('p.q-hint-item', [
          h('span.q-hint-step-label', { text: '关键一步' }),
          h('span', { text: validHints[1] })
        ]));
      } else if (validHints.length >= 2) {
        panelKids.push(h('div.q-hint-next-row', [
          h('button.q-hint-trigger', {
            type: 'button',
            text: '再看关键一步（2/2）',
            onclick: function () {
              revealed = 2;
              revealedHintsMap[hintKey] = 2;
              if (typeof C.recordQuestionHelp === 'function') C.recordQuestionHelp(id, q.id, 2, round);
              renderHints();
            }
          })
        ]));
      }
      panelKids.push(p('查看思路不计首次独立掌握，次轮将安排无提示复检', 'q-hint-note'));
      wrap.appendChild(h('div.q-hint-panel', panelKids));
      var LMath = global.LearningUI;
      if (LMath && typeof LMath.math === 'function') {
        try { LMath.math(wrap); } catch (e) {}
      }
    }
    renderHints();
    return wrap;
  }

  function practice(id, q, index, pGuide, isMandatory, ctxMeta) {
    ctxMeta = ctxMeta || {};
    var c = C.context(id), r = c.responses[q.id], value = c.drafts[q.id] || '', input;
    var round=c.round,feedback=null,fingerprint=JSON.stringify(LearningEvidence.exposureSnapshot(q));
    var L=global.LearningUI;
    var enLessonObj = id.slice(0, 2) === 'K:' ? C.lesson(id.slice(2)) : null;
    var courseTitle = ctxMeta.lessonTitle || (enLessonObj && enLessonObj.title) || id.replace(/^K:/, '');
    var isSteady = !!ctxMeta.isSteady;
    var partialPlan=(!r && q.type==='open' && id.slice(0,2)==='K:' && global.Subjects && typeof Subjects.getPartialRetryPlan==='function')
      ? Subjects.getPartialRetryPlan('english',id.slice(2),c,q)
      : null;
    var hasPartialRetry=!!(partialPlan && partialPlan.eligible);
    var defaultOpenPlaceholder='写下思路或作答正文';
    var partialOpenPlaceholder='仅需补答上方未通过的要点（已通过部分免重写）';
    var partialPanel=null;
    function save(v) { value = v; C.context(id).drafts[q.id] = v; Store.save(); }
    if (q.type === 'mcq') {
      var optList = Array.isArray(q.options) ? q.options : [];
      var optIds = Array.isArray(q.option_ids) ? q.option_ids : [];
      input = h('fieldset.course-options', [h('legend', { text: '选择一项' })].concat(optList.map(function (opt, i) { var key = optIds[i] || String.fromCharCode(65 + i); return h('label.answer-option', [h('input', { type: 'radio', name: id + ':' + q.id, value: key, checked: (r ? r.value : value) === key, disabled: !!r, onchange: function () { save(key); } }), h('span', { text: key + ' · ' + opt })]); })));
    }
    else if (q.type === 'open') { input = h('textarea', { rows: 5, 'aria-label': '第 ' + index + ' 题答案', placeholder: hasPartialRetry ? partialOpenPlaceholder : defaultOpenPlaceholder, disabled: !!r }); input.value = r ? r.value : value; input.addEventListener('input', function () { save(input.value); }); if (!r && L && typeof L.bindAutoGrowTextarea === 'function') L.bindAutoGrowTextarea(input); }
    else { input = h('input', { type: 'text', value: r ? r.value : value, 'aria-label': '第 ' + index + ' 题答案', placeholder: '填写答案', disabled: !!r }); input.addEventListener('input', function () { save(input.value); }); }
    // 提交后（r 存在）把分步解析并入「作答结果与参考」面板；未提交时
    // 展开「提示 3 · 完整解析」也会一并展示（见 hintBox）。
    var guideNode = r && pGuide ? practiceGuide(pGuide) : null;
    var hwPad = null;
    var regradeDrawer = null;
    var mathPreviewNode = (!r && q.type !== 'mcq' && L && typeof L.createMathPreview === 'function')
      ? L.createMathPreview(input, { subject: 'english' })
      : null;
    var submittedAnswerNode = (r && q.type !== 'mcq' && !r.handwritingId && L && typeof L.attachSubmittedAnswerView === 'function')
      ? L.attachSubmittedAnswerView(input, r.value, { subject: 'english', label: q.type === 'open' ? '已提交作答' : '已提交答案' })
      : null;
    var followupParts = null;
    var fallbackFollowupNode = null;
    if (r && global.QuestionFollowup) {
      var enLesson = id.slice(0, 2) === 'K:' ? C.lesson(id.slice(2)) : null;
      var matCtx = q.context || '';
      if (!matCtx && q.material_id && global.COURSE_CONTENT && COURSE_CONTENT.materials && COURSE_CONTENT.materials[q.material_id]) {
        var matObj = COURSE_CONTENT.materials[q.material_id];
        if (typeof matObj.text === 'string') matCtx = matObj.text.slice(0, 2000);
        else if (Array.isArray(matObj.paragraphs)) matCtx = matObj.paragraphs.join('\n').slice(0, 2000);
      }
      var qfOpts = {
        key: 'lesson:english:' + id + ':r' + round + ':' + q.id,
        subject: 'english',
        kid: id.replace(/^K:/, ''),
        round: round,
        courseTitle: (enLesson && enLesson.title) || id,
        context: matCtx,
        question: q,
        guide: pGuide || null,
        studentAnswer: r.value,
        correct: r.correct !== undefined ? r.correct : null,
        isDoubt: r.review === 'again' || r.review === 'uncertain' || r.review === 'teacher',
        markedWrongManually: !!r.markedWrongManually,
        submittedAt: r.markedWrongAt || r.submittedAt || r.at || '',
        grading: r.aiGrading || r.localGrading || null
      };
      if (typeof QuestionFollowup.createParts === 'function') {
        followupParts = QuestionFollowup.createParts(qfOpts);
      } else if (typeof QuestionFollowup.create === 'function') {
        fallbackFollowupNode = QuestionFollowup.create(qfOpts);
      }
    }
    var followupMountedInFeedback = false;
    if(r){
      var old=C.revisionInfo(q,r);
      var gradingObj=r.aiGrading || r.localGrading;
      var stemForTrans = String(q.prompt || q.stem || '').trim();
      var fullTransBtn = stemForTrans ? h('button.en-full-translate-trigger', {
        type: 'button',
        text: '整句精译与主干拆解',
        onclick: function (ev) {
          if (global.StudyAssist && typeof StudyAssist.translateText === 'function') {
            StudyAssist.translateText(stemForTrans, { context: q.context || '', course: courseTitle, anchorNode: ev && ev.currentTarget });
          } else {
            UI.toast('句子精译面板暂不可用', 3000);
          }
        }
      }) : null;
      var explainNode = q.explain
        ? (L && typeof L.renderExplainParagraphs === 'function' ? L.renderExplainParagraphs(q.explain) : p(q.explain))
        : null;
      if(gradingObj && L && L.aiGradingCard){
        if(r.handwritingId && input && input.classList) input.classList.add('hw-linked-ctrl-hidden');
        if(r.handwritingId && typeof L.buildRegradeDrawer==='function' && typeof C.gradeWithAI==='function'){
          regradeDrawer=L.buildRegradeDrawer({
            subject:'english',
            question:q,
            currentAnswer:r.value || '',
            handwritingId:r.handwritingId,
            onSubmitRegrade:function(payload){
              var reqId=('regrade_eng_'+id+'_'+q.id+'_'+Date.now().toString(36)).replace(/[^A-Za-z0-9_-]/g,'_').slice(0,120);
              var gOpts={requestId:reqId,regrade:true,forceFullRetry:true};
              if(payload.handwritingImage)gOpts.handwritingImage=payload.handwritingImage;
            if(Array.isArray(payload.handwritingImages) && payload.handwritingImages.length)gOpts.handwritingImages=payload.handwritingImages;
              if(payload.handwritingId)gOpts.handwritingId=payload.handwritingId;
              return C.gradeWithAI(id,q.id,payload.text || '',round,gOpts).then(function(res){
                if(res && res.ok){return Store.flush().then(function(){if((!regradeDrawer || !regradeDrawer.container || regradeDrawer.container.isConnected!==false) && (!global.App || typeof App.current!=='function' || App.current()==='courseStudy'))App.rerender();return res;});}
                return res;
              });
            }
          });
        }
        followupMountedInFeedback = !!followupParts;
        feedback=h('details.feedback-flow-panel',[
          h('summary',{text:'作答结果与解析'}),
          h('div',[
            L.aiGradingCard(q,gradingObj,r.value,r.correct,[explainNode,q.rubric && q.rubric.length?list(q.rubric):null,CourseUI.revisionNote(q,r),guideNode],{
              handwritingId:r.handwritingId || '',
              hideMyAnswer:!!submittedAnswerNode,
              hintNote:r.correct && r.hint_used ? '提示后答对 · 次日无提示复检' : '',
              onEditTextRegrade:regradeDrawer?regradeDrawer.openTextRegrade:null,
              onEditInkRegrade:regradeDrawer?regradeDrawer.openInkRegrade:null,
              followupParts:followupParts,
              footerActions:fullTransBtn ? [fullTransBtn] : [],
              afterSolutionNode:regradeDrawer ? regradeDrawer.container : null
            })
          ])
        ]);
      }else{
        var label = r.correct === null
          ? '已提交 · 请对照参考并自评'
          : (r.correct ? '✓ 回答正确' : '✗ 回答有误');
        var openEval = q.type === 'open' ? h('div.btn-row.self-report-buttons', [
          button('学会了', function () { var res = C.reviewQuestion ? C.reviewQuestion(id, q.id, 'understood', round) : { ok: false }; if (res.ok) App.rerender(); else UI.toast(res.reason || '保存失败'); }, r.review === 'understood'),
          button('有疑惑（明日重测）', function () { var res = C.reviewQuestion ? C.reviewQuestion(id, q.id, 'again', round) : { ok: false }; if (res.ok) App.rerender(); else UI.toast(res.reason || '保存失败'); }, r.review === 'again' || r.review === 'uncertain')
        ]) : null;
        var openPostNote = (q.type === 'open' && r.review)
          ? p(r.review === 'understood' ? '✓ 已记录本题自评理解。' : '已记录本题疑惑，次日换题重测。', 'hint')
          : null;
        var openAfter = (openEval || openPostNote) ? h('div.fb-open-eval', [openEval, openPostNote]) : null;
        var rawStdLocal = (q && (q.answer_id || q.answer)) ? String(q.answer_id || q.answer) : '';
        var ansLabelText = C.answerLabel(q);
        var stdForCompare = (q.type === 'mcq' && rawStdLocal) ? rawStdLocal : '';
        var solNodesLocal = [
          (!stdForCompare && ansLabelText) ? p(ansLabelText) : null,
          explainNode,
          q.rubric ? list(q.rubric) : null,
          CourseUI.revisionNote(q,r),
          guideNode
        ];
        followupMountedInFeedback = !!(followupParts && L && typeof L.feedbackFlow === 'function');
        var localFlowNode = (L && typeof L.feedbackFlow === 'function')
          ? L.feedbackFlow({
              correct: r.correct,
              headTitle: (old ? '当时记录：' : '') + label,
              hintNote: (r.correct && r.hint_used) ? '提示后答对 · 次日无提示复检' : '',
              myAnswer: q.type === 'mcq' ? (r.value || '') : '',
              stdAnswer: stdForCompare,
              solutionNodes: solNodesLocal,
              afterSolutionNode: openAfter,
              followupParts: followupParts,
              footerActions: fullTransBtn ? [fullTransBtn] : []
            })
          : h('div', [
              h('strong',{text:(old?'当时记录：':'')+label}),
              details('参考答案与逐题解析',[p(ansLabelText),explainNode,q.rubric?list(q.rubric):null]),
              fullTransBtn ? h('div.en-full-translate-row', [fullTransBtn]) : null,
              CourseUI.revisionNote(q,r),
              guideNode,
              openAfter
            ]);
        feedback=h('details.feedback-flow-panel',[
          h('summary',{text:'作答结果与参考'}),
          h('div',[localFlowNode])
        ]);
      }
      feedback.open=true;
      function current(){var latest=C.context(id),response=latest.responses[q.id],live=C.questions(id).find(function(x){return x.id===q.id;});return latest.round===round && response && response.value===r.value && response.at===r.at && live && JSON.stringify(LearningEvidence.exposureSnapshot(live))===fingerprint;}
      CourseUI.bindMaterialPanel(feedback,function(){if(!current())return {ok:false,reason:'作答记录已变化，请重新进入'};return C.exposeQuestion('K:'+(q.knowledge_id || id.slice(2)),q.id);},current);
    }
    var point = (pGuide && (pGuide.focus || pGuide.title)) || q.focus || q.title || '';
    var scoreBadge = q.type === 'open' && q.max_score ? ('（满分 ' + q.max_score + ' 分）') : '';
    var titleText = '第 ' + index + ' 题' + (point ? ' · ' + point : '') + scoreBadge;
    var actionNode = null;
    if(!r){
      if(q.type==='mcq'){
        var mcqSubmitBtn = button('提交第 ' + index + ' 题', function () { var result = C.submit(id, q.id, value); if (result.ok) App.rerender(); else UI.toast(result.reason || result.error, 5000); }, true);
        mcqSubmitBtn.setAttribute('data-k7-submit', 'mcq');
        mcqSubmitBtn.setAttribute('title', '提交本题（可按 K7 / Alt+Enter 快速提交）');
        actionNode=h('div', [mcqSubmitBtn]);
      }else{
        var errorBox=h('div.ai-grading-error',{hidden:'hidden'});
        var aiBusy=false;
        var activeCtrl=null;
        var activeRunId=0;
        function submitLabel(){
          return (hasPartialRetry && !(partialPanel && partialPanel.isForceFull())) ? '提交补答批改' : '提交 AI 批改';
        }
        var aiBtn=button(submitLabel(),null,true);
        var cancelBtn=button('取消',null,false);
        cancelBtn.hidden=true;
        if(cancelBtn.setAttribute)cancelBtn.setAttribute('hidden','');
        if(hasPartialRetry && L && typeof L.partialRetryPanel==='function'){
          partialPanel=L.partialRetryPanel(partialPlan,{
            subject:'english',
            onModeChange:function(isFull){
              if(input && typeof input.placeholder==='string'){
                input.placeholder=isFull?defaultOpenPlaceholder:partialOpenPlaceholder;
              }
              if(!aiBusy)aiBtn.textContent=submitLabel();
            }
          });
        }
        function renderError(errRes){
          if(L && L.aiGradingError){
            L.aiGradingError(errorBox,errRes,runGrade,function(){save(value);});
          }else{
            UI.clear(errorBox);errorBox.hidden=false;if(errorBox.removeAttribute)errorBox.removeAttribute('hidden');errorBox.appendChild(p((errRes && (errRes.message || errRes.reason)) || 'AI 批改失败'));
          }
        }
        function restoreGradingUi(){
          aiBusy=false;
          activeCtrl=null;
          if(partialPanel && partialPanel.setBusy)partialPanel.setBusy(false);
          if(hwPad)hwPad.setDisabled(false);
          aiBtn.disabled=false;
          if(aiBtn.removeAttribute)aiBtn.removeAttribute('aria-busy');
          aiBtn.textContent=submitLabel();
          input.disabled=false;
          cancelBtn.hidden=true;
          if(cancelBtn.setAttribute)cancelBtn.setAttribute('hidden','');
          cancelBtn.disabled=false;
        }
        cancelBtn.onclick=function(){
          if(!aiBusy)return;
          activeRunId++;
          if(activeCtrl)activeCtrl.abort();
          value=String(input.value!=null?input.value:value || '');
          if(value)save(value);
          restoreGradingUi();
          UI.toast('已取消 AI 批改，作答草稿已保留');
        };
        function runGrade(){
          if(aiBusy)return;
          value = String(input.value != null ? input.value : value || '');
          if(hwPad && hwPad.finishInput)hwPad.finishInput();
          var useHw=!!(hwPad && hwPad.isHandwritingMode() && hwPad.hasInk());
          if(!useHw && !value.trim() && hwPad && hwPad.hasInk())useHw=true;
          var hwSub=null;
          if(useHw){
            hwSub=hwPad.exportSubmission();
            if(!hwSub || !hwSub.imageDataUrl){renderError({reason:'手写图片导出失败，请重试或切换打字提交。'});return;}
          }else if(!value.trim()){renderError({reason:'请写下你的作答内容后再提交 AI 批改。'});return;}
          var myRunId=++activeRunId;
          var AbortCtor=typeof AbortController==='function'?AbortController:global.AbortController;
          activeCtrl=typeof AbortCtor==='function'?new AbortCtor():null;
          var reqId=('eng_'+id+'_'+q.id+'_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,6)).replace(/[^A-Za-z0-9_-]/g,'_').slice(0,120);
          aiBusy=true;errorBox.hidden=true;if(errorBox.setAttribute)errorBox.setAttribute('hidden','');UI.clear(errorBox);
          if(partialPanel && partialPanel.setBusy)partialPanel.setBusy(true);
          if(hwPad)hwPad.setDisabled(true);
          aiBtn.disabled=true;aiBtn.setAttribute('aria-busy','true');aiBtn.textContent=useHw?'AI 看图批改中…':'AI 批改中…';input.disabled=true;
          cancelBtn.hidden=false;if(cancelBtn.removeAttribute)cancelBtn.removeAttribute('hidden');cancelBtn.disabled=false;
          var useForceFull=!!(partialPanel && partialPanel.isForceFull && partialPanel.isForceFull());
          Promise.resolve().then(function(){
            var gOpts={signal:activeCtrl?activeCtrl.signal:undefined,requestId:reqId,forceFullRetry:useForceFull};
            if(hwSub){gOpts.handwritingImage=hwSub.imageDataUrl;if(Array.isArray(hwSub.images) && hwSub.images.length)gOpts.handwritingImages=hwSub.images;gOpts.handwritingId=hwSub.handwritingId;}
            return C.gradeWithAI(id,q.id,useHw?'':value,round,gOpts);
          }).then(function(res){
            if(myRunId!==activeRunId)return;
            var alive=aiBtn.isConnected!==false && (!global.App || typeof App.current!=='function' || App.current()==='courseStudy');
            if(res && res.ok){
              var hwWait=(hwSub && hwSub.savePromise)?Promise.resolve(hwSub.savePromise).catch(function(){return false;}):Promise.resolve(true);
              return Promise.all([hwWait, Store.flush()]).then(function(pair){
                var hwOk=pair[0]!==false, saved=pair[1], storeOk=!!(saved && saved.ok && !saved.pending);
                if(hwPad && hwOk && storeOk)hwPad.clearDraftAfterSubmit(hwSub?hwSub.draftRev:undefined);
                if(!hwOk || !storeOk){UI.toast('批改结果已生成，但本机落盘未完成，已保留你的手写草稿，请稍后重试保存。');return;}
                if(myRunId===activeRunId && aiBtn.isConnected!==false && (!global.App || typeof App.current!=='function' || App.current()==='courseStudy'))App.rerender();
              });
            }
            if(!alive)return;
            if(res && (res.reason==='cancelled' || (res.error && res.error.kind==='cancelled'))){UI.toast('已取消 AI 批改，作答草稿已保留');return;}
            renderError(res);
          }).catch(function(err){
            if(myRunId!==activeRunId)return;
            if(aiBtn.isConnected===false || (global.App && typeof App.current==='function' && App.current()!=='courseStudy'))return;
            if(err && err.name==='AbortError'){UI.toast('已取消 AI 批改，作答草稿已保留');return;}
            renderError({retryable:true,message:'AI 批改调用异常：'+(err && err.message?err.message:String(err || '未知错误'))});
          }).then(function(){
            if(myRunId===activeRunId)restoreGradingUi();
          });
        }
        aiBtn.onclick=runGrade;
        if(global.HandwritingPad && typeof HandwritingPad.create==='function'){
          var engBlanks = (q.type !== 'open' && typeof HandwritingPad.parseBlanks === 'function')
            ? HandwritingPad.parseBlanks(q.prompt || q.stem, q.answer, 'english')
            : null;
          hwPad=HandwritingPad.create({
            draftKey:'lesson:english:'+id+':r'+round+':'+q.id,
            subject:'english',
            questionType:q.type || 'fill',
            stem: q.prompt || q.stem || '',
            standardAnswer: q.answer || q.answer_id || '',
            rubric: Array.isArray(q.rubric) ? q.rubric : null,
            blanks: engBlanks,
            textControl:input,
            mathPreviewNode:mathPreviewNode,
            onSubmit:runGrade
          });
        }
        actionNode=h('div',[
          h('div.btn-row',[aiBtn,cancelBtn]),
          errorBox
        ]);
      }
    }
    var originBadge = global.PhysicsUI && typeof PhysicsUI.questionOriginBadge === 'function' ? PhysicsUI.questionOriginBadge(q) : null;
    var qFigsNode = global.PhysicsUI && typeof PhysicsUI.questionFiguresNode === 'function' ? PhysicsUI.questionFiguresNode(q) : null;
    var followupNode = followupMountedInFeedback ? null : (fallbackFollowupNode || (followupParts ? followupParts.root : null));
    var hasHwCap = !!(global.HandwritingPad && typeof HandwritingPad.create === 'function');
    var enableStemDock = q.type !== 'mcq' && (q.type === 'open' || !!hwPad || hasHwCap);
    var meaningAssist = !r ? buildMeaningAssist(id, q, round, courseTitle) : null;
    var hintsBlock = !r ? buildHintsBlock(id, q, round, isSteady) : null;
    var zhInstructionNode = (typeof q.zh_instruction === 'string' && q.zh_instruction.trim())
      ? p(q.zh_instruction.trim(), 'en-zh-instruction')
      : null;
    var zhChunksNode = buildZhChunksNode(q.zh_chunks);
    var headActionsList = [];
    if (meaningAssist && meaningAssist.triggerBtn) headActionsList.push(meaningAssist.triggerBtn);
    if (originBadge) headActionsList.push(originBadge);
    if (enableStemDock && L && typeof L.createSplitToggleBtn === 'function') headActionsList.push(L.createSplitToggleBtn());
    var headRow = h('div.question-head-row', [
      p(titleText, 'teaching-kicker'),
      headActionsList.length ? h('div.question-head-actions', headActionsList) : null
    ]);
    var stemChildren = [
      headRow,
      q.context ? p(q.context, 'question-context') : null,
      zhInstructionNode,
      p(q.prompt || q.stem, 'course-prompt'),
      zhChunksNode,
      meaningAssist ? meaningAssist.panel : null,
      hintsBlock,
      qFigsNode,
      partialPanel
    ];
    var crossNotice = (r && id.slice(0, 2) === 'K:' && global.ReviewPolicy && global.TransitionScenes && typeof TransitionScenes.crossLessonRouteNotice === 'function')
      ? TransitionScenes.crossLessonRouteNotice(ReviewPolicy.buildCrossLessonNoticeInfo('english', id.slice(2), q, r))
      : null;
    var workChildren = [
      hwPad ? hwPad.el : null,
      input,
      submittedAnswerNode,
      mathPreviewNode,
      crossNotice,
      r ? feedback : actionNode,
      followupNode
    ];
    var qSectionTag = 'section.course-question' + (r ? '.is-submitted' : '');
    if (enableStemDock) {
      return h(qSectionTag, { 'data-question-id': q.id, 'data-stem-dock-question': '1' }, [
        h('div.question-stem-pane', stemChildren),
        h('div.question-work-pane', workChildren)
      ]);
    }
    return h(qSectionTag, { 'data-question-id': q.id }, stemChildren.concat(workChildren));
  }

  function practiceStage(id, l, guides, isMandatory) {
    var key = 'K:' + id, c = C.context(key), round=c.round, s = state(id), qs = C.questions(key), count = isMandatory ? qs.length : Math.max(1, s.practiceCount || 1);
    if(l.practice_status==='EXPLANATION_ONLY' && !qs.length)return h('div.explanation-only-practice',[p(l.practice_gap || '本课暂未配套独立练习，可以先看完整示范并记录自己的理解。','teaching-lead'),p('尚未提供正式检测；自评和已读记录不会换算成掌握分。','hint')]);
    // Keep submitted work and drafts visible even when upgrading a pre-existing course.
    if (!isMandatory) qs.forEach(function (q, i) { if (c.responses[q.id] || c.drafts[q.id]) count = Math.max(count, i + 1); });
    var unanswered = isMandatory && C.unansweredQuestions ? C.unansweredQuestions(key) : [];
    var materials = C.materials(key);
    var prevSum = (round > 1 && typeof C.previousRoundSummary === 'function') ? C.previousRoundSummary(key) : null;
    var isSteady = round >= 3 && !!(prevSum && prevSum.allCorrect && !(prevSum.usedHintCount > 0));
    var ctxMeta = { isSteady: isSteady, lessonTitle: (l && l.title) || id };
    function guideFor(qid) { return guides && guides[qid] ? guides[qid] : null; }
    var progressHeader = isMandatory && global.PhysicsUI && typeof PhysicsUI.practiceProgressBar === 'function'
      ? PhysicsUI.practiceProgressBar(Math.max(0, qs.length - unanswered.length), qs.length, round > 1)
      : p(isMandatory
        ? (unanswered.length ? '共 ' + qs.length + ' 题，还剩 ' + unanswered.length + ' 题未完成。' : '✓ 本课随堂练习已全部完成')
        : '这一页由你选择进入。先做一道也可以；不做题也能保留学习位置和自评。练习结果不等于独立检测的掌握结论。', 'teaching-lead');
    return h('div', [
      progressHeader,
      id==='WRITE-0036' && global.SpeechOutput ? h('div.teaching-callout',[p('原题巩固保留在下方。另有 '+SpeechOutput.scenarios().length+' 个独立情境，可自愿先写、再分级求助与修改；不自动给高考分或掌握分。'),button('试写新情境（独立输出）',function(){App.go('speechOutput');})]) : null,
      materials.length ? UI.card('本题需要的完整材料', null, materials.map(function (m) { return h('div', [listeningPrep(m),C.materialContent(m).map(function (x) { return CourseUI.content(x, key); }),listeningReference(m,key)]); })) : null,
      qs.slice(0, count).map(function (q, i) { return practice(key, q, i + 1, guideFor(q.id), isMandatory, ctxMeta); }),
      !isMandatory && count < qs.length ? button('再做一道（共 ' + qs.length + ' 道可选练习）', function () { update(id, function (s) { s.practiceCount = count + 1; }, false, round); }) : (!isMandatory ? p('本课可选练习已全部展开。', 'hint') : null)
    ]);
  }

  function roundContext(id, round) {
    var c = C.context('K:' + id);
    return [c].concat(c.history || []).find(function (row) { return Number(row.round || 1) === round; }) || null;
  }

  function openCompletion(id, round) {
    Store.get().ui.englishCompletion = { id: id, round: round };
    Store.save();
    App.go('englishCompletion');
  }

  function completionView() {
    var target = Store.get().ui.englishCompletion || {}, id = target.id, round = Number(target.round) || 1;
    var lesson = id && C.lesson(id), row = lesson && roundContext(id, round);
    var teaching = row && row.teaching, at = teaching && teaching.selfCheckedAt || row && row.completedAt;
    if (!lesson || !row || !at) return UI.card('没有可显示的完成记录', '当前轮次尚未完成，或学习位置已变化。', button('返回今日任务', function () { App.go('today'); }, true));
    var isUnified = false;
    try {
      if (global.Subjects && typeof Subjects.getUnifiedLesson === 'function') {
        var u = Subjects.getUnifiedLesson('english', id);
        if (u && u.isUnifiedV3 === true) isUnified = true;
      }
    } catch (e) { isUnified = false; }
    var respKeys = Object.keys(row.responses || {});
    var policyMeta = (isUnified && global.ReviewPolicy && typeof ReviewPolicy.buildCompletionPolicyMeta === 'function')
      ? ReviewPolicy.buildCompletionPolicyMeta('english', id, row, C.context('K:' + id))
      : null;
    var wrongCnt = policyMeta
      ? policyMeta.effectiveWrongCount
      : (isUnified
        ? respKeys.filter(function (qid) {
            var resp = row.responses[qid];
            return resp && (resp.correct === false || resp.review === 'again' || resp.review === 'uncertain');
          }).length
        : 0);
    var doubts = policyMeta
      ? (policyMeta.hasEffectiveWrong && !policyMeta.cooldownNotice)
      : (isUnified
        ? ((teaching && teaching.selfCheck === 'uncertain') || wrongCnt > 0)
        : (teaching && teaching.selfCheck === 'uncertain'));
    var questions = (round > 1 && Array.isArray(row.reviewQuestions) && row.reviewQuestions.length) ? row.reviewQuestions : C.questions('K:' + id);
    var submitted = respKeys.length;
    var feeling = teaching && teaching.selfCheck === 'understood' ? '已理解' : doubts ? '还有疑惑' : row.completedAt ? '已完成' : '已记录';
    var usedHintCnt = Number(row.usedHintCount || 0) || respKeys.filter(function (qid) {
      var resp = row.responses[qid];
      return resp && resp.correct === true && (resp.hint_used === true || resp.usedHint === true || Number(resp.help_level) > 0 || Number(resp.hint_level) > 0);
    }).length;
    var L = global.LearningUI;
    if (L && typeof L.renderLessonCompletion === 'function') {
      return L.renderLessonCompletion({
        subject: 'english',
        subjectName: '英语',
        kid: id,
        round: round,
        isReview: round > 1,
        isUnified: isUnified,
        title: lesson.title,
        doubts: doubts,
        wrongCount: wrongCnt,
        usedHintCount: usedHintCnt,
        totalQuestions: questions.length,
        submittedCount: submitted,
        feeling: feeling,
        dueDate: row.dueDate,
        responses: row.responses,
      verificationText: policyMeta && global.ExamMethods ? ExamMethods.feedback(id, row, policyMeta.evaluation) : '',
        routedOut: policyMeta ? policyMeta.routedOut : [],
        cooldownNotice: policyMeta ? policyMeta.cooldownNotice : null,
        onReview: function () { CourseUI.open('K:' + id); },
        reviewLabel: '回看讲解'
      });
    }
    return UI.card(lesson.title, '本课已完成', button('返回今日任务', function () { App.go('today'); }, true));
  }

  function lessonPage(id) {
    abortMeaningRequests();
    var l = C.lesson(id); if (!l) return originalStudy.render();
    var c=C.context('K:'+id), round=c.round, s = state(id), stage = stageFor(s.stage), idx = stages.indexOf(stage), g = guide(id), recap=g ? g.recap || [] : l.rules || [];
    // 模块 2 提供统一课程读取；缺失（Node VM 回归或旧数据层）时安全回退到旧渲染。
    var unified = null;
    try {
      if (global.Subjects && typeof Subjects.getUnifiedLesson === 'function') {
        var got = Subjects.getUnifiedLesson('english', id);
        if (got && got.isUnifiedV3 === true) unified = got;
      }
    } catch (e) { unified = null; }
    var unansweredReq = unified && C.unansweredQuestions ? C.unansweredQuestions('K:' + id) : [];
    var tabs = h('nav.teaching-stages', { 'aria-label': '本课学习阶段' }, stages.map(function (key, i) { var b = button(String(i + 1).padStart(2, '0') + ' ' + stageNames[i], function () { setStage(id, key, round); }); b.setAttribute('aria-current', stage === key ? 'step' : 'false'); return b; }));
    var hasDoubtsInResponses = (unified && global.ReviewPolicy && typeof ReviewPolicy.evaluateRound === 'function')
      ? ReviewPolicy.evaluateRound('english', id, c, c, { isUnified: true }).hasEffectiveWrong
      : Object.keys(c.responses || {}).some(function (qid) {
          var resp = c.responses[qid];
          return resp && (resp.correct === false || resp.review === 'again' || resp.review === 'uncertain');
        });
    var defaultSelfCheck = s.selfCheck || (unified && unansweredReq.length === 0 ? (hasDoubtsInResponses ? 'uncertain' : 'understood') : '');
    var completing = false, finishStatus = h('p.science-save-status', { role: 'status', 'aria-live': 'polite' });
    function complete() {
      if (completing || root.isConnected === false || (unified && unansweredReq.length > 0)) return;
      var current = C.context('K:' + id);
      if (current.round !== round) { UI.toast('学习轮次已变化，请重新进入', 5000); return; }
      var currentDoubts = (unified && global.ReviewPolicy && typeof ReviewPolicy.evaluateRound === 'function')
        ? ReviewPolicy.evaluateRound('english', id, current, current, { isUnified: true }).hasEffectiveWrong
        : Object.keys(current.responses || {}).some(function (qid) {
            var resp = current.responses[qid];
            return resp && (resp.correct === false || resp.review === 'again' || resp.review === 'uncertain');
          });
      var value = unified
        ? (currentDoubts ? 'uncertain' : 'understood')
        : ((current.teaching && current.teaching.selfCheck) || defaultSelfCheck);
      if (!value && !current.completedAt) return;
      completing = true;
      var controls = Array.from(root.querySelectorAll('button, input, select')).filter(function (node) { return !node.disabled; });
      controls.forEach(function (node) { node.disabled = true; });
      finishStatus.setAttribute('role', 'status'); finishStatus.textContent = '正在保存本次学习完成…';
      Promise.resolve().then(function () {
        return value ? C.selfCheck('K:' + id, value, round) : { ok: true };
      }).then(function (result) {
        if (!result || !result.ok) throw new Error(result && (result.reason || result.error) || '完成记录未保存');
        return Store.flush();
      }).then(function (saved) {
        if (!saved || !saved.ok || saved.pending) throw new Error(saved && (saved.error || saved.reason) || '保存尚未完成');
        if (root.isConnected) openCompletion(id, round);
      }).catch(function (error) {
        finishStatus.setAttribute('role', 'alert');
        finishStatus.textContent = '本次完成记录暂未保存：' + error.message + '。';
        if (root.isConnected) finishStatus.appendChild(button(round > 1 ? '重试完成本次复习' : '重试完成本课', complete));
      }).then(function () { completing = false; controls.forEach(function (node) { if (node.isConnected !== false) node.disabled = false; }); });
    }
    var completed = unified ? (unansweredReq.length === 0) : !!(defaultSelfCheck || c.completedAt);
    var finishLabel = (round > 1 ? '完成本次复习' : '完成本课学习') + (unified && unansweredReq.length > 0 ? '（还剩 ' + unansweredReq.length + ' 题必做）' : '');
    var finishButton = button(finishLabel, complete, true);
    if (!completed || (unified && unansweredReq.length > 0)) finishButton.disabled = true;
    var understoodBtn = unified ? null : button('我理解了', function () { selfCheck(id, 'understood', round); }, defaultSelfCheck === 'understood');
    var uncertainBtn = unified ? null : button('还有点疑惑', function () { selfCheck(id, 'uncertain', round); }, defaultSelfCheck === 'uncertain');
    var finishSection = unified ? h('section.course-recap.science-finish-form', [
      h('h3', { text: round > 1 ? '结束这次复习' : '结束这次学习' }),
      h('div.btn-row', [
        finishButton,
        unansweredReq.length > 0 && global.LearningUI && typeof LearningUI.unansweredJumpBtn === 'function' ? LearningUI.unansweredJumpBtn(unansweredReq, C.questions('K:' + id)) : null,
        (s.selfCheckedAt || c.completedAt) ? button('用新题加练一轮', function () {
          var res = C.retry('K:' + id);
          if (!res || !res.ok) { UI.toast(res && (res.reason || res.error) || '开启新一轮失败', 4000); return; }
          Store.flush().then(function () { if (root && root.isConnected !== false && (!global.App || typeof App.current !== 'function' || App.current() === 'courseStudy')) App.rerender(); });
        }) : null,
        s.selfCheckedAt || c.completedAt ? button('查看完成记录', function () { openCompletion(id, round); }) : null
      ]),
      finishStatus])
    : h('section.course-recap.science-finish-form', [
      h('h3', { text: round > 1 ? '结束这次复习' : '结束这次学习' }),
      h('div.self-check-actions', [understoodBtn, uncertainBtn]),
      s.selfCheckedAt ? p(s.selfCheck === 'understood' ? '本次学习已完成，已记录自评。' : '本次学习已记录疑惑并安排复习。', 'self-check-status')
        : s.selfCheck ? p('已选“' + (s.selfCheck === 'understood' ? '我理解了' : '还有点疑惑') + '”，点击下方按钮后才计为完成。', 'self-check-status')
          : p('先选择“我理解了”或“还有点疑惑”，再完成本课。', 'hint'),
      h('div.btn-row', [finishButton, s.selfCheckedAt || c.completedAt ? button('查看完成记录', function () { openCompletion(id, round); }) : null]),
      p('两种选择都记录本次完成；练习自愿。自评、带提示练习与独立检测分开记录，不换算成掌握分。', 'hint'),
      finishStatus]);
    // v3.1 统一课：首学走一页式五段流式布局；复习时按目标轮次读讲义和题目。
    var unifiedBody = null;
    if (unified && global.PhysicsUI) {
      var guideMap = {};
      (unified.practice_guides || []).forEach(function (row) { if (row && row.question_id) guideMap[row.question_id] = row; });
      if (round > 1 && typeof PhysicsUI.unifiedReviewRenderer === 'function') {
        var prevSum = typeof C.previousRoundSummary === 'function' ? C.previousRoundSummary('K:' + id) : null;
        unifiedBody = PhysicsUI.unifiedReviewRenderer('english', unified, {
          round: round,
          prevSummary: prevSum,
          questions: C.questions('K:' + id),
          unansweredCount: unansweredReq.length,
          renderPractice: function () { return practiceStage(id, l, guideMap, true); }
        });
      } else if (typeof PhysicsUI.unifiedRenderer === 'function') {
        unifiedBody = PhysicsUI.unifiedRenderer('english', unified, function () { return practiceStage(id, l, guideMap, true); });
      }
    }
    var root = h('div.course-study.explain-study.unified-course-flow' + (unifiedBody && round > 1 ? '.is-review' : ''), [
      h('div.course-toolbar', [button('← 课程目录', function () { App.go('courses'); }), p('英语 · 第 ' + round + ' 轮', 'teaching-kicker')]),
      h('header.teaching-header', [
        h('div.teaching-title-row', [
          h('h2', { text: l.title, tabindex: '-1', 'data-teaching-title': '' })
        ]),
        unifiedBody && round > 1 ? null : p('本课目标：'+lessonGoal(l), 'teaching-goal')
      ]),
      unifiedBody ? null : tabs,
      unifiedBody ? h('article.teaching-sheet', [unifiedBody,
        h('div.teaching-actions', [button('返回今天', function () { App.go('today'); })]),
        finishSection])
        : h('article.teaching-sheet', [p(stageNames[idx], 'teaching-kicker'), stage === 'practice' ? practiceStage(id, l) : explanation(id, stage, {showExample:true}),
        h('section.teaching-wrap-up',[h('h3',{text:'学到这里'}),recap.length?p(text(recap[0]),'teaching-recap'):null,
          h('div.teaching-actions', [idx > 0 ? button('← ' + stageNames[idx - 1], function () { setStage(id, stages[idx - 1], round); }) : null,
            idx < stages.length-1 ? button(idx===0?'看怎么用 →':'自己做（自愿） →', function () { setStage(id, stages[idx + 1], round); }, true) : button('回到讲解', function () { setStage(id, 'concepts', round); }),button('返回今天',function(){App.go('today');})])]),
        finishSection])]);
    return root;
  }

  function primer(id, proceed) {
    var l = C.lesson(id); if (!l) return null;
    return UI.card('先把这一步讲明白', '还没理解时，可以只学讲解，今天不必急着交答案。', [p(l.title, 'teaching-lead'),
      explanation(id, 'concepts'), h('section.daily-worked-example',[h('h3',{text:'跟着看一个完整示范'}),explanation(id, 'examples')]),
      h('div.teaching-actions', [button('继续看这课的完整讲解', function () { CourseUI.open('K:' + id); }), button('我准备好了，开始本步练习', proceed, true), button('先学到这里，返回今天', function () { App.go('today'); })])]);
  }

  function audioGuide(m) { return global.TEACHING_GUIDES && (TEACHING_GUIDES.listening_materials || {})[m.id]; }

  function listeningPrep(m) { var g=audioGuide(m);return g?UI.card('听之前，先抓这几件事', '先建立听的目标，不必逐词翻译。',list(g.before_listening)):null; }

  function listeningReference(m,id,onHint) {
    var g=audioGuide(m);if(!g)return null;
    var panel=details('听后拆解 · 逐句意思与判断依据',[
      h('h3',{text:g.title}),
      p('这里会展示文字线索与解释。展开后，相关题按已接触处理；实际听力播放记录仍单独保存。','hint'),
      g.chunks.map(function(chunk,i){return h('section.concept-block',[p('片段 '+(i+1)+' · 原稿角色 '+chunk.speaker,'teaching-kicker'),p(chunk.english,'course-english'),p(chunk.meaning),h('div.teaching-callout',[h('span.keypoint-label',{text:'听懂这里'}),p(chunk.notice)])]);}),
      h('h3',{text:'把答案的依据一步一步找出来'}),h('ol.worked-steps',g.reasoning.map(function(step){return h('li',[h('strong',{text:step.title}),p(step.body)]);})),
      h('div.teaching-callout.caution',[h('span.keypoint-label',{text:'易错'}),list(g.pitfalls)]),h('div.teaching-callout',[h('span.keypoint-label',{text:'再听时记住'}),list(g.recap)]),p(g.source,'hint')]);
    panel.addEventListener('toggle',function(){if(panel.open){var r=C.exposeMaterial(/^(K:|M:)/.test(id)?id:'M:'+m.id,m.id);if(!r.ok){panel.open=false;UI.toast(r.reason || r.error,5000);}else if(onHint && onHint()===false)panel.open=false;}});
    return panel;
  }

  function diagram(data) {
    if(!data)return null;
    var visual=data.visual && global.TeachingDiagrams?TeachingDiagrams.render(data.visual):null;
    // 图形自身已是带标题与说明的 figure 时不再重复外层标题与说明。
    var ownCaption=!visual || String(visual.tagName).toLowerCase()!=='figure';
    var figure=h('figure.teaching-diagram',ownCaption?[h('figcaption',{text:data.title}),p(data.description || '','hint')]:[]);
    if(visual)figure.appendChild(visual);
    if(data.kind==='velocity-time' && data.points && data.points.length>1) {
      function svgNode(tag,attrs,value){var node=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.keys(attrs || {}).forEach(function(k){node.setAttribute(k,attrs[k]);});if(value!=null)node.textContent=value;return node;}
      var pts=data.points,xs=pts.map(function(v){return v.x;}),ys=pts.map(function(v){return v.y;});
      var xmin=Math.min.apply(null,[0].concat(xs)),xmax=Math.max.apply(null,[1].concat(xs)),ymin=Math.min.apply(null,[0].concat(ys)),ymax=Math.max.apply(null,[1].concat(ys));
      var X=function(v){return 62+(v-xmin)/(xmax-xmin)*500;},Y=function(v){return 230-(v-ymin)/(ymax-ymin)*180;};
      var svg=svgNode('svg',{viewBox:'0 0 630 295',role:'img','aria-label':data.title+': '+data.description});
      svg.appendChild(svgNode('title',{},data.title));
      for(var i=0;i<=4;i++){var value=ymin+(ymax-ymin)*i/4;svg.appendChild(svgNode('line',{x1:62,y1:Y(value),x2:562,y2:Y(value),class:'diagram-grid'}));svg.appendChild(svgNode('text',{x:51,y:Y(value)+5,'text-anchor':'end',class:'diagram-tick'},String(Math.round(value*100)/100)));}
      svg.appendChild(svgNode('line',{x1:62,y1:Y(0),x2:576,y2:Y(0),class:'diagram-axis'}));svg.appendChild(svgNode('line',{x1:X(0),y1:37,x2:X(0),y2:243,class:'diagram-axis'}));
      svg.appendChild(svgNode('polyline',{points:pts.map(function(v){return X(v.x)+','+Y(v.y);}).join(' '),class:'diagram-curve'}));
      pts.forEach(function(v){svg.appendChild(svgNode('circle',{cx:X(v.x),cy:Y(v.y),r:4,class:'diagram-point'}));svg.appendChild(svgNode('text',{x:X(v.x),y:259,'text-anchor':'middle',class:'diagram-tick'},String(v.x)));});
      svg.appendChild(svgNode('text',{x:575,y:283,'text-anchor':'end',class:'diagram-tick'},data.xLabel || '时间 t'));
      svg.appendChild(svgNode('text',{x:62,y:22,class:'diagram-tick'},data.yLabel || '速度 v'));
      figure.appendChild(svg);figure.appendChild(list(pts.map(function(v){return (v.label?v.label+'：':'')+'('+v.x+', '+v.y+')';})));
    } else if(Array.isArray(data.nodes)) {
      figure.appendChild(h('ol.diagram-nodes',data.nodes.map(function(n){
        if(typeof n==='string' && n.trim())return h('li',[p(n)]);
        var title=n && typeof n.label==='string'?n.label:'',detail=n && typeof n.detail==='string'?n.detail:'';
        return h('li',title.trim()||detail.trim()?[title.trim()?h('strong',{text:title}):null,detail.trim()?p(detail):null]:[p('本步骤暂缺说明，请参照上方文字讲解。','hint')]);
      })));
    }
    return figure;
  }

  function materialPage(id) {
    abortMeaningRequests();
    var m=C.data.materials[id.slice(2)];if(!m)return originalStudy.render();
    var c=C.context(id),round=c.round,s=c.teaching || (c.teaching={stage:'material',visited:{}});
    function set(value){var result=Store.transaction(function(){var current=C.context(id);current.teaching=current.teaching || {};rememberStudy(current.teaching);current.teaching.stage=value;current.teaching.updatedAt=new Date().toISOString();if(value==='practice')current.readDone=true;return {ok:true};});if(result.ok)App.rerender();else UI.toast(result.reason || result.error,5000);}
    var nav=h('div.teaching-stages.material-stages',[button('01 先读／听完整材料',function(){set('material');},s.stage!=='practice'),button('02 自愿进入练习',function(){set('practice');},s.stage==='practice')]);
    if(s.stage==='practice')return h('div',[nav,originalStudy.render()]);
    var skills=(m.knowledge_ids || []).map(function(k){return C.lesson(k);}).filter(Boolean);
    return h('div.course-study.explain-study',[h('div.course-toolbar',[button('← 课程目录',function(){App.go('courses');})]),
      h('header.teaching-header',[p('篇章学习 · 先理解，再决定要不要练习','teaching-kicker'),h('h2',{text:m.title}),p(m.type==='listening'?'先听懂情境和人物。文字稿可以辅助理解，查看后相关题按已接触处理。':'先把材料意思和结构弄清楚。需要时回看方法讲解，不必急着做题。','teaching-subtitle')]),nav,
      listeningPrep(m),h('article.teaching-sheet',[C.materialContent(m).filter(function(x){return x.type!=='reference';}).map(function(x){return CourseUI.content(x,id);}),listeningReference(m,id)]),
      skills.length?UI.card('看不懂时，先把方法补上',null,skills.map(function(l){return button(l.title,function(){CourseUI.open('K:'+l.id);});})):null,
      m.model?UI.card('跟着参考学习',null,[p('想先拆解范文也可以。展开会如实记录为看过参考，之后的练习不会冒充首次独立作答。','hint'),CourseUI.content({type:'reference',material_id:m.id,title:'展开参考范文与评价维度',body:m.model+'\n'+text(m.rubric || [])},id)]):null,
      h('div.teaching-actions',[button('我准备好了，进入篇章练习',function(){set('practice');},true),button('只学材料，记录本次学习',function(){var r=C.selfCheck(id,'read',round);if(r.ok){UI.toast('材料学习已记录，没有生成答题分数');App.rerender();}else UI.toast(r.reason || r.error,5000);}),button('返回今天',function(){App.go('today');})]),
      c.teaching && c.teaching.selfCheck==='read'?p('本次材料学习已记录。可以随时回来继续。','self-check-status'):null]);
  }

  function wordHelp(ex) {
    var rows=Array.isArray(ex.glosses)?ex.glosses:[];
    return rows.length?h('section.worked-word-help',[
      h('h4',{text:'先读懂句中词语'}),h('ul.teaching-list',rows.map(function(row){return h('li',[
        h('strong',{text:row.text}),h('span',{text:'：'+row.meaning}),row.note?p(row.note,'hint'):null
      ]);}))
    ]):null;
  }

  function sentenceMaps(ex) {
    var maps=Array.isArray(ex.sentence_maps)?ex.sentence_maps:[];
    return maps.length?h('section.worked-sentence-maps',[
      h('h4',{text:'句子结构 · 先找主干，再看修饰'}),
      maps.map(function(map,index){return h('figure.worked-sentence-map',[
        h('figcaption',{text:maps.length>1?'句子 '+(index+1)+' · 按原句顺序看各部分':'按原句顺序看各部分'}),
        h('p.course-english.sentence-map-source',{text:map.sentence,lang:'en'}),p(map.meaning,'sentence-map-meaning'),
        h('ol.anatomy-parts',map.parts.map(function(part){return h('li.anatomy-part',[
          h('span.anatomy-role',{text:part.role}),h('strong',{text:part.text,lang:'en'}),h('small',{text:part.note})
        ]);}))
      ]);})
    ]):null;
  }

  function examplesFor(id, lesson, detail) {
    var supplements=global.TEACHING_GUIDES && TEACHING_GUIDES.example_supplements || {};
    var rows = detail ? detail.examples : supplements[id] || legacyExamples(lesson);
    return Array.isArray(rows) ? rows.filter(function (ex) {
      return ex && typeof ex === 'object' && typeof ex.problem === 'string' && ex.problem.trim()
        && typeof ex.answer === 'string' && ex.answer.trim()
        && (ex.steps == null || Array.isArray(ex.steps));
    }) : [];
  }

  // 旧课未结课时只保存选择。完成按钮才写入完成时间与复习日，已有的自评仍可更正。
  function selfCheck(id, value, round) {
    var ctx = C.context('K:' + id);
    if (!ctx.completedAt && !(ctx.teaching && ctx.teaching.selfCheckedAt)) {
      update(id, function (s) { s.selfCheck = value; }, false, round);
      return;
    }
    var result=C.selfCheck('K:'+id,value,round);
    if(result.ok)App.rerender();else UI.toast(result.reason || result.error,5000);
  }

  // New small renderer for explicit sentence/part records; no missing content is invented.
  function anatomy(items) {
    if (!Array.isArray(items) || !items.length) return null;
    return h('section.sentence-anatomy', [h('h3',{text:'把句子分成几块理解'}), items.map(function (item) {
      if (typeof item==='string') return p(item,'course-english');
      return h('figure.worked-sentence-map',[item.sentence?p(item.sentence,'course-english'):null,item.meaning?p(item.meaning):null,
        h('ol.anatomy-parts',(item.parts || []).map(function (part) { return typeof part==='string'?h('li',{text:part}):h('li.anatomy-part',[part.role?h('span.anatomy-role',{text:part.role}):null,h('strong',{text:part.text || ''}),part.note?p(part.note,'hint'):null]); }))]);
    })]);
  }

  Pages.courseStudy={
    title:originalStudy.title,
    sub:'',
    render:function(){var id=Store.get().ui.contentContext || 'K:GRAM-0001';return id.indexOf('K:')===0?lessonPage(id.slice(2)):materialPage(id);},
    cleanup:abortMeaningRequests
  };
  Pages.englishCompletion={title:function(){var target=Store.get().ui.englishCompletion || {},lesson=target.id && C.lesson(target.id);return lesson?lesson.title:'本次学习结果';},sub:'学习自评与完整练习输出分别记录。',render:completionView};
  // 阅读外观设置已统一迁至 js/ui/pages-settings.js
  global.TeachingUI={examples:function(id){var l=C.lesson(id);return l?examplesFor(id,l,guide(id)):[];},guide:guide,state:state,explanation:explanation,primer:primer,anatomy:anatomy,worked:worked,reviewedWorked:reviewedWorked,diagram:diagram,listeningPrep:listeningPrep,listeningReference:listeningReference};
})(window);
