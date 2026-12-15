/* Optional independent speech output; lazy hints never enter the DOM before durable save. */
(function (global) {
  'use strict';
  if (!global.SpeechOutput) return;
  var R = SpeechOutput, h = UI.h;
  var activeFeedback = null;
  function cancelFeedback() {
    if(!activeFeedback)return;
    var active=activeFeedback;activeFeedback=null;active.controller.abort();
    active.ask.disabled=false;active.stop.disabled=true;
    active.status.textContent='已取消反馈，稿件和已保存记录保留；重试会再次调用你配置的 AI。';
  }
  function p(text, cls) { return h('p' + (cls ? '.' + cls : ''), {text:text, style:{whiteSpace:'pre-wrap'}}); }
  function list(items) { return h('ul.teaching-list', (items || []).map(function (text) { return h('li', {text:text}); })); }
  function button(label, fn, primary) { return h('button.btn' + (primary ? '.primary' : ''), {type:'button', text:label, onclick:fn}); }
  function live(root) { return root.isConnected && App.current() === 'speechOutput'; }
  function valid(root, expected) {
    return live(root) && Store.get().ui.speechOutputScenario === expected.scenarioId && R.current(expected);
  }
  function action(root, label, run, primary) {
    var busy = false, b = button(label, function () {
      if (busy || !live(root)) return;
      busy = true; b.disabled = true;
      var result;
      try { result = run(); } catch (error) { result = {ok:false, reason:error.message}; }
      if (!result || !result.ok) { busy = false; b.disabled = false; UI.toast(result && (result.reason || result.error) || '记录未保存', 5000); return; }
      Promise.resolve().then(function () {
        if (!Store.flush) throw Error('保存功能尚未就绪');
        return Store.flush();
      }).then(function (saved) {
        if (!saved || !saved.ok || saved.pending) throw Error(saved && (saved.reason || saved.error) || '记录尚未保存完成');
        if (live(root)) App.rerender();
      }).catch(function (error) {
        if (live(root)) UI.toast('记录尚未保存完成：' + error.message + '。请重试或导出待保存数据。', 6000);
      }).then(function () { busy = false; b.disabled = false; });
    }, primary);
    return b;
  }
  function helpLabel(a) {
    var n = R.helpLevel(a);
    return n ? '本情境已请求 ' + n + ' 级帮助；微写与扩写共用帮助记录，后续提交按带帮助练习保留。' : '本情境尚未请求帮助。初稿只记录实际帮助情况，写得如何仍待评价。';
  }
  function helpPanel(root, expected, requested, status) {
    var a = R.attempt(expected.scenarioId), stage = a.snapshot.stages[expected.phase];
    var item = stage.help.find(function (row) { return row.level === requested; });
    if (!item) return null;
    var body = h('div'), labels = {1:'提示 1 · 找方向', 2:'提示 2 · 结构槽位', 3:'提示 3 · 参考写法（非唯一）'};
    var panel = h('details.study-details.speech-output-help', {'data-help-level':requested}, [h('summary', {text:labels[requested]}), body]);
    ReferencePanels.bind(panel, function () {
      if (!valid(root, expected)) return {ok:false, reason:'学习位置或题目已变化，请重新进入'};
      return R.recordHelp(expected.scenarioId, requested, expected);
    }, {body:body, beforeShow:function () {
      if (!valid(root, expected)) return false;
      var current = R.attempt(expected.scenarioId);
      if (current.help[expected.phase].level < requested || !current.help[expected.phase].requests[requested]) return false;
      // No reference, structure slots or direction text is constructed before this point.
      UI.clear(body);
      UI.append(body, [h('h4', {text:item.title}), p(item.text, 'speech-help-text'), requested === 3 ? p(stage.reference.note, 'hint') : null]);
      status.textContent = helpLabel(current);
      return true;
    }});
    return panel;
  }
  function editor(root, expected) {
    var id = expected.scenarioId, a = R.attempt(id), phase = expected.phase, stage = a.snapshot.stages[phase], submitted = a.submissions[phase];
    var revision = !!submitted, label = phase === 'micro' ? '微写' : '完整发言稿', status = p(helpLabel(a), 'hint');
    var input = h('textarea', {rows:phase === 'micro' ? 5 : 9, 'aria-label':label + (revision ? '修订稿' : '初稿'), placeholder:revision ? '在这里修改，已提交的初稿会一直保留。' : '先用自己的英语表达；需要时再打开下方提示。'});
    input.value = (revision ? a.revisionDrafts : a.drafts)[phase] || '';
    var saveNote = p('', 'hint'); saveNote.setAttribute('role', 'status');
    input.addEventListener('input', function () {
      if (!valid(root, expected)) { saveNote.textContent = '学习位置已变化，请重新进入；当前文字尚未保存。'; return; }
      var result = R.draft(id, input.value, revision, expected);
      saveNote.textContent = result.ok ? '草稿已进入保存队列，请留意页面底部保存状态。' : result.reason || result.error;
    });
    var original = submitted ? h('section.speech-first-draft', [h('h3', {text:label + ' · 已提交初稿（保留不覆盖）'}), p(submitted.text),
      p('待评价 · ' + (submitted.hint_used ? '带帮助，最高 ' + submitted.help_level + ' 级' : '提交时未请求本情境帮助') + ' · ' + submitted.at, 'hint')]) : null;
    var revisions = a.revisions[phase] || [];
    var revisionHistory = revisions.length ? h('details.study-details.speech-revision-history', [h('summary', {text:'查看已保存修订稿（' + revisions.length + ' 份）'}),
      h('div', revisions.map(function (row, index) { return h('section', [h('h4', {text:'修订 ' + (index + 1) + ' · 待评价'}), p(row.text), p(row.at, 'hint')]); }))]) : null;
    var rubric = submitted ? selfCheckPanel(root, expected, status) : p('提交初稿后，可自愿打开逐项自查并继续修订。', 'hint');
    return h('section.speech-output-editor', [h('h2', {text:a.snapshot.title + ' · ' + label}), p(stage.instruction, 'teaching-lead'), list(stage.requirements),
      original, revision ? h('h3', {text:'继续修订（与初稿分开保存）'}) : null, input, saveNote,
      action(root, revision ? '保存修订稿（待评价）' : '提交初稿（待评价）', function () {
        return revision ? R.revise(id, input.value, expected) : R.submit(id, input.value, expected);
      }, true), status,
      h('div.speech-help-panels', [1,2,3].map(function (level) { return helpPanel(root, expected, level, status); })), revisionHistory, rubric, submitted ? feedbackPanel(root,expected) : null]);
  }
  function feedbackPanel(root,expected) {
    var a=R.attempt(expected.scenarioId),target=R.feedbackTarget(expected.scenarioId),status=p('', 'hint');status.setAttribute('role','status');
    var rows=a.feedback && a.feedback[expected.phase] || [],history=h('div.speech-feedback-history',rows.map(function(row){
      return h('details.study-details',[h('summary',{text:(row.revision ? '修订 '+row.revision : '初稿')+' · AI 练习反馈 · '+row.at}),h('div',[
        p('模型：'+row.model+'。这是修改建议，不是考试分数或掌握判断。','hint'),
        row.content.strengths.map(function(item){return h('section',[h('h4',{text:'可保留'}),p('原句：'+item.quote),p(item.reason)]);}),
        row.content.changes.map(function(item){return h('section',[h('h4',{text:item.requirement}),p(item.quote ? '原句：'+item.quote : '这项任务要求在稿件中尚缺少明确内容。'),p(item.suggestion)]);})])]);
    }));
    var ask=button('AI 反馈当前稿（可选）',function(){
      if(activeFeedback || !valid(root,expected))return;
      if(!global.AI || !AI.available() || !(AI.state().status || {}).configured){status.textContent='请先在设置中保存完整 AI 配置；稿件已保留，也可继续自查和修订。';return;}
      var messages;try{messages=R.feedbackMessages(expected.scenarioId,target.id);}catch(error){status.textContent=error.message;return;}
      var active={root:root,controller:new AbortController(),ask:ask,stop:stop,status:status};activeFeedback=active;ask.disabled=true;stop.disabled=false;
      function current(){return activeFeedback===active && valid(root,expected) && R.feedbackTarget(expected.scenarioId).id===target.id;}
      status.textContent='正在保存本次帮助记录，然后请求反馈…';
      Promise.resolve().then(function(){
        if(!current())return null;
        var recorded=R.recordHelp(expected.scenarioId,1,expected);if(!recorded.ok)throw Error(recorded.reason);
        return Store.flush();
      }).then(function(saved){
        if(!current())return null;
        if(!saved || !saved.ok || saved.pending)throw Error('帮助记录尚未保存，请稍后重试；不会发送未确认的请求');
        status.textContent='正在请求 AI 反馈，可取消。只发送本任务、要求和这份稿件。';
        var conf=AI.config();return AI.generate(messages,{signal:active.controller.signal,maxTokens:Math.max(conf.maxTokens || 4000,4000),temperature:conf.temperature,timeoutMs:conf.timeoutMs});
      }).then(function(result){
        if(!current())return null;
        if(!result || !result.ok)throw Error(AI.explainError(result && result.error || {message:'未收到反馈'}));
        if(result.meta && result.meta.truncated)throw Error('反馈被截断，请重试；稿件未改变');
        var value;try{value=JSON.parse(result.content.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));}catch(e){throw Error('AI 反馈格式不完整，请重试；稿件未改变');}
        var saved=R.recordFeedback(expected.scenarioId,target.id,value,result.meta && result.meta.model || AI.config().model,expected);
        if(!saved.ok)throw Error(saved.reason);return Store.flush();
      }).then(function(saved){
        if(!current())return;
        if(!saved || !saved.ok || saved.pending)throw Error('反馈尚未保存成功，请保留页面并重试保存');
        activeFeedback=null;App.rerender();
      }).catch(function(error){
        if(activeFeedback!==active || !live(root))return;
        activeFeedback=null;ask.disabled=false;stop.disabled=true;status.textContent=error.message || '反馈未完成，稿件已保留';
      }).then(function(){
        if(activeFeedback===active){activeFeedback=null;ask.disabled=false;stop.disabled=true;status.textContent='稿件或学习位置已变化，旧反馈未保存；请对当前稿重新请求。';}
      });
    });
    var stop=button('取消反馈',cancelFeedback);stop.disabled=true;
    return h('section.speech-ai-feedback',[h('h3',{text:'先看反馈，再决定怎样修改'}),p('只反馈当前已保存的稿件。首次提交、修订稿和反馈分别保留；不调用 AI 也可完成自查和修订。','hint'),
      h('div.teaching-actions',[ask,stop]),status,history]);
  }
  function selfCheckPanel(root, expected, status) {
    var a = R.attempt(expected.scenarioId), phase = expected.phase, stage = a.snapshot.stages[phase], original = JSON.stringify(a.submissions[phase]);
    var body = h('div'), panel = h('details.study-details.speech-self-check', [h('summary', {text:'可选：逐项自查（记为 1 级帮助，不评分）'}), body]);
    function current() { return valid(root, expected) && JSON.stringify(R.attempt(expected.scenarioId).submissions[phase]) === original; }
    ReferencePanels.bind(panel, function () {
      return current() ? R.recordHelp(expected.scenarioId, 1, expected) : {ok:false, reason:'初稿或学习位置已变化'};
    }, {body:body, beforeShow:function () {
      if (!current()) return false;
      UI.clear(body);
      var saved = R.state().selfAssessments[a.id + ':' + phase], field = h('textarea', {rows:2, 'aria-label':'自查记录', placeholder:'可选：记下保留得好的地方与下一处修改。'});
      field.value = saved ? saved.text : '';
      UI.append(body, [p('初稿按提交当时的帮助情况保留；自查用于后续修改，不增加独立次数，也不生成高考分或掌握分。', 'hint'),
        h('ul.teaching-list', (stage.rubric || []).map(function (row) { return h('li', [h('strong', {text:row.criterion}), p(row.evidence), p(row.revision_prompt, 'hint')]); })),
        field, action(root, '保存自查记录', function () { return R.selfAssess(expected.scenarioId, field.value, expected); })]);
      status.textContent = helpLabel(R.attempt(expected.scenarioId)); return true;
    }});
    return panel;
  }
  function supportEditor(root, expected) {
    var body = h('div'), panel = h('details.study-details.speech-support-stage', [h('summary', {text:'微写降阶支持（记为 2 级帮助）'}), body]);
    panel.open = true;
    ReferencePanels.bind(panel, function () {
      return valid(root, expected) ? R.recordHelp(expected.scenarioId, 2, expected) : {ok:false, reason:'学习位置已变化'};
    }, {body:body, beforeShow:function () {
      if (!valid(root, expected)) return false;
      UI.clear(body); body.appendChild(editor(root, expected)); return true;
    }});
    return panel;
  }
  function task(row) {
    var t = row.task;
    return h('section.speech-task', [p('身份：' + t.speaker + '\n听众：' + t.audience + '\n目的：' + t.purpose), p(t.context), list(t.facts), h('h3', {text:'完整稿要求（扩写或完整迁移时用）'}), list(t.requirements),
      t.word_range ? p('完整稿篇幅：' + (typeof t.word_range === 'string' ? t.word_range : Array.isArray(t.word_range) ? t.word_range.join('–') + ' 词' : JSON.stringify(t.word_range)), 'hint') : null]);
  }
  function render() {
    var root = h('div.course-study.speech-output'), rows = R.scenarios();
    if (!R.contentReady()) { UI.append(root, [h('h1', {text:'独立输出内容暂不可用'}), p('题目或参考数据尚未核对，暂不展开；已有作答保留。')]); return root; }
    if (!R.ready()) { UI.append(root, [h('h1', {text:'独立输出记录暂不可用'}), p('记录版本或结构不兼容。原数据已保留，请先在设置中导出备份；不要重置记录。'), button('返回设置', function () { App.go('settings', { focus: 'backup' }); })]); return root; }
    var summary = R.summary();
    UI.append(root, [h('div.course-toolbar', [button('← 返回发言稿原课', function () { Store.get().ui.contentContext = 'K:WRITE-0036'; App.go('courseStudy'); })]),
      h('h1', {text:'发言稿 · 新情境独立输出'}), p('先写自己的表达，卡住了再选帮助。每个情境只保留一个首尝试；同题扩写与修订不多算独立证据。开放写作只标“待评价”。', 'teaching-lead'),
      p(summary.remaining ? '本页共 2 个新情境；还有 ' + summary.remaining + ' 个未提交首稿的情境。' : '两个情境的首稿都已提交，目前没有新题。可以继续扩写、修订和自查。', 'hint'),
      h('div.teaching-actions', rows.map(function (row) {
        var a = R.attempt(row.id), label = '情境 ' + row.sequence + ' · ' + row.title + (a ? '（继续）' : '（开始）');
        return action(root, label, function () { return R.begin(row.id); });
      }))]);
    var id = Store.get().ui.speechOutputScenario, a = R.attempt(id);
    if (a && R.scenario(id)) {
      var expected = R.token(id), transfer = a.snapshot.role === 'transfer';
      UI.append(root, [p('情境 '+a.snapshot.sequence+(transfer ? ' · 迁移：换听众与目的，直接写完整发言稿。需要时可自愿拆成微写。' : ' · 先微写，再自愿扩写；两阶段属于同一情境。'), 'teaching-kicker'), task(a.snapshot),
        a.content_version !== R.catalog().version ? p('保留的是开始作答时的题目版本；原稿和当时提示记录未重判。', 'hint') : null,
        h('div.teaching-actions', [action(root, transfer ? '需要时拆成微写（同情境）' : '写三句微写（同情境）', function () { return R.selectPhase(id, 'micro', expected); }, a.phase === 'micro'),
          action(root, transfer ? '写完整迁移稿（同情境）' : '扩成完整发言稿（同情境）', function () { return R.selectPhase(id, 'full', expected); }, a.phase === 'full')]),
        a.snapshot.stages[a.phase].support_only ? supportEditor(root, expected) : editor(root, expected)]);
    }
    return root;
  }
  global.Pages = global.Pages || {};
  Pages.speechOutput = {title:'发言稿独立输出', sub:'原题巩固、新情境试写与迁移分别保留；自愿练习，不自动评分。', render:render};
  global.SpeechOutputUI={onPageRendered:function(){if(activeFeedback&&!activeFeedback.root.isConnected)cancelFeedback();}};
})(window);
