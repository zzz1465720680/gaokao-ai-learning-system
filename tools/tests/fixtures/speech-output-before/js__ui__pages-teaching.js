/* Recovery composition: preserved functions plus explicitly new missing helpers.
   Complete previous UI byte identity is not claimed. */
(function (global) {
  'use strict';
  if (!global.CourseContent || !global.CourseUI) return;
  var C=CourseContent,h=UI.h,originalStudy=Pages.courseStudy;
  var stages=['concepts','examples','compare','practice'];
  var stageNames=['先弄懂','跟着例题','对比与易错','我想练一练'];
  function p(text, cls) { return h('p' + (cls ? '.' + cls : ''), { text: text, style: { whiteSpace: 'pre-wrap' } }); }

  function text(x) { if (x == null) return ''; if (typeof x === 'string') return x; if (Array.isArray(x)) return x.map(text).join('\n'); if (typeof x === 'object') return Object.keys(x).map(function (k) { return k + '：' + text(x[k]); }).join('\n'); return String(x); }

  function button(label, action, primary) { return h('button.btn' + (primary ? '.primary' : ''), { type: 'button', text: label, onclick: action }); }

  function details(title, body) { return h('details.study-details', [h('summary', { text: title }), h('div', body)]); }

  function list(items) { return h('ul.teaching-list', (items || []).filter(Boolean).map(function (s) { return h('li', { text: text(s) }); })); }

  function guide(id) { return global.TEACHING_GUIDES && TEACHING_GUIDES.guides[id]; }

  function state(id) { var c = C.context('K:' + id); return c.teaching || (c.teaching = { stage: 'concepts', example: 0, practiceCount: 1, selfCheck: '', visited: {} }); }

  function rememberStudy(s) {
    var dates=s.studyDates || [];if(s.selfCheckedAt || s.updatedAt){var previous=LearningEvidence.dateOf(s.selfCheckedAt || s.updatedAt);if(previous && dates.indexOf(previous)<0)dates.push(previous);}
    var today=LearningEvidence.dateOf(new Date().toISOString());if(dates.indexOf(today)<0)dates.push(today);s.studyDates=dates.sort();
  }

  function update(id, change, focus) {
    var result = Store.transaction(function () { var s = state(id); rememberStudy(s); change(s); s.updatedAt = new Date().toISOString(); return { ok: true }; });
    if (!result.ok) { UI.toast(result.reason || result.error || '记录未保存，请留意保存状态。', 5000); return; }
    App.rerender();
    if (focus) setTimeout(function () { var node = document.querySelector('[data-teaching-title]'); if (node) { node.scrollIntoView({block:'start',behavior:'auto'}); node.focus({ preventScroll: true }); } }, 0);
  }

  function setStage(id, value) { update(id, function (s) { s.stage = value; s.visited = s.visited || {}; s.visited[value] = new Date().toISOString(); if (value === 'practice') C.context('K:' + id).readDone = true; }, true); }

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
      UI.clear(body);body.appendChild(worked(ex,number,total));return true;
    });
    return panel;
  }

  function legacyExamples(l) { return (l.examples || []).map(function (e) { return { title: e.title || '原课程例句详解', problem: [e.en || e.sentence || '', e.zh || e.translation || ''].filter(Boolean).join('\n'), answer: text(e.analysis || e.note || e), steps: [] }; }); }

  function explanation(id, stage) {
    var l = C.lesson(id), g = guide(id), s = state(id); if (!l) return p('这项任务尚未关联可用讲解。');
    if (stage === 'examples') {
      var examples = examplesFor(id,l,g), index = Math.min(Math.max(0, s.example || 0), Math.max(0, examples.length - 1));
      return h('div', [examples.length ? reviewedWorked(id, examples[index], index, examples.length) : p('本课暂无额外例题，可以回看原有讲解。'),
        examples.length > 1 ? h('div.teaching-actions', [button('还没懂，换个例子', function () { update(id, function (s) { s.example = (index + 1) % examples.length; }, true); }), p('每个例子都能反复看，不记作答题。', 'hint')]) : null]);
    }
    if (stage === 'compare') {
      var comparisons = g ? g.contrasts : (l.comparisons || []).map(function (x) { return { left: x.name || '相近用法', right: x.diff || text(x), rule: '' }; });
      return h('div', [comparisons.length ? comparisons.map(function (x) { return h('section.contrast-card', [h('h3', { text: '放在一起辨清楚' }), h('div.contrast-pair', [p(x.left), p(x.right)]), x.rule ? p(x.rule, 'contrast-rule') : null]); }) : p('本课没有单列对比项，先核对适用条件。'),
        h('div.teaching-callout.caution', [h('span.keypoint-label', { text: '易错' }), list(g ? g.pitfalls : l.pitfalls)]),
        h('div.teaching-callout', [h('span.keypoint-label', { text: '记住这几句' }), list(g ? g.recap : l.rules.slice(0, 3))])]);
    }
    return h('div', [p(g ? g.hook : l.what, 'teaching-lead'),
      (g ? g.concepts : [{ title: '这是什么，为什么学', body: l.what + '\n' + l.why }].concat((l.rules || []).map(function (r, i) { return { title: '理解要点 ' + (i + 1), body: text(r) }; }))).map(function (x, i) { return h('section.concept-block', [p(String(i + 1).padStart(2, '0') + ' / 理解要点', 'teaching-kicker'), h('h3', { text: x.title }), p(x.body)]); }),
      anatomy(g && g.anatomy), !g && l.formula ? h('div.teaching-callout', [h('span.keypoint-label', { text: '结构' }), p(text(l.formula))]) : null,
      details('使用前先核对的条件', [list(Array.isArray(l.conditions) ? l.conditions : [text(l.conditions)])])]);
  }

  function hintBox(id, q, rerender) {
    var c=C.context(id),level=(c.questionHints || {})[q.id] || 0,round=c.round,l=C.lesson(q.knowledge_id),g=guide(q.knowledge_id);
    var examples=l?examplesFor(q.knowledge_id,l,g):[],index=examples.length?((c.hintExamples || {})[q.id] || 0)%examples.length:0;
    var fingerprint=JSON.stringify(LearningEvidence.exposureSnapshot(q));
    function currentQuestion(){var live=C.questions(id).find(function(x){return x.id===q.id;});return live && C.context(id).round===round && JSON.stringify(LearningEvidence.exposureSnapshot(live))===fingerprint;}
    function more(){if(!currentQuestion()){UI.toast('题目内容已变化，请重新进入');return;}var r=C.hint(id,q.id,Math.min(3,level+1));if(r.ok)rerender();else UI.toast(r.reason || '提示记录未保存');}
    var panel=null;
    if(level){
      panel=details('查看 '+level+' 级提示',[
        h('div.teaching-callout',[h('span.keypoint-label',{text:'提示 1 · 找方向'}),p(g?g.recap[0]:l?text(l.rules[0]):'先找清题目要求、已知条件与需要回答的对象。')]),
        level>=2?h('div.teaching-callout',[h('span.keypoint-label',{text:'提示 2 · 回看本课示范'}),examples.length?reviewedWorked(q.knowledge_id,examples[index],index,examples.length,currentQuestion):l?list(l.rules):p('按材料中的线索逐项核对。'),
          examples.length>1?button('回看另一则示范',function(){var r=Store.transaction(function(){var current=C.context(id);if(current.round!==round)return {ok:false,reason:'当前轮次已变化'};current.hintExamples=current.hintExamples || {};current.hintExamples[q.id]=(index+1)%examples.length;return {ok:true};});if(r.ok)rerender();else UI.toast(r.reason || r.error);}):null]):null,
        level>=3?h('div.teaching-callout.answer',[h('span.keypoint-label',{text:'提示 3 · 完整解析'}),p(C.answerLabel(q)),p(q.explain)]):null]);
      panel.open=true;
      CourseUI.bindMaterialPanel(panel,function(){if(!currentQuestion())return {ok:false,reason:'当前题目已变化'};return C.hint(id,q.id,level);},function(){return currentQuestion() && (C.context(id).questionHints || {})[q.id]>=level;});
    }
    return h('div.practice-hints',[button(level===0?'卡住了，给我一点提示':level<3?'再多提示一步':'重新查看完整解析',more),
      level?p('已请求 '+level+' 级提示，本题按带提示练习记录。','hint'):null,panel]);
  }

  function practice(id, q, index) {
    var c = C.context(id), r = c.responses[q.id], value = c.drafts[q.id] || '', input;
    var round=c.round,feedback=null,fingerprint=JSON.stringify(LearningEvidence.exposureSnapshot(q));
    function save(v) { value = v; C.context(id).drafts[q.id] = v; Store.save(); }
    if (q.type === 'mcq') input = h('fieldset.course-options', [h('legend', { text: '选择一项' })].concat(q.options.map(function (opt, i) { var key = q.option_ids[i]; return h('label.answer-option', [h('input', { type: 'radio', name: id + ':' + q.id, value: key, checked: (r ? r.value : value) === key, disabled: !!r, onchange: function () { save(key); } }), h('span', { text: key + ' · ' + opt })]); })));
    else { input = h('textarea', { rows: q.type === 'open' ? 6 : 2, 'aria-label': '第 ' + index + ' 题答案', placeholder: q.type === 'open' ? '写下思路或正文，提交后对照参考；开放题不自动评分。' : '填写答案', disabled: !!r }); input.value = r ? r.value : value; input.addEventListener('input', function () { save(input.value); }); }
    if(r){
      var old=C.revisionInfo(q,r),label=r.correct===null?'已提交 · 待自评或教师评价':r.correct?r.hint_used?'提示后答对 · 继续巩固':'本题答对 · 仅计练习':'本题需要巩固';
      feedback=details('作答结果与参考',[h('strong',{text:(old?'当时记录：':'')+label}),details('参考答案与逐题解析',[p(C.answerLabel(q)),p(q.explain),q.rubric?list(q.rubric):null]),CourseUI.revisionNote(q,r)]);
      feedback.open=true;
      function current(){var latest=C.context(id),response=latest.responses[q.id],live=C.questions(id).find(function(x){return x.id===q.id;});return latest.round===round && response && response.value===r.value && response.at===r.at && live && JSON.stringify(LearningEvidence.exposureSnapshot(live))===fingerprint;}
      CourseUI.bindMaterialPanel(feedback,function(){if(!current())return {ok:false,reason:'作答记录已变化，请重新进入'};return C.exposeQuestion('K:'+q.knowledge_id,q.id);},current);
    }
    return h('section.course-question', { 'data-question-id': q.id }, [p('自愿练习 ' + index + ' · ' + (C.exposed(q.id) ? '已接触／复习' : '本地原创') + ' · ' + q.id, 'teaching-kicker'), p(q.prompt, 'course-prompt'), input,
      r ? feedback : h('div', [button('提交第 ' + index + ' 题', function () { var result = C.submit(id, q.id, value); if (result.ok) App.rerender(); else UI.toast(result.reason || result.error, 5000); }, true), hintBox(id, q, function () { App.rerender(); })])]);
  }

  function practiceStage(id, l) {
    var key = 'K:' + id, c = C.context(key), s = state(id), qs = C.questions(key), count = Math.max(1, s.practiceCount || 1);
    if(l.practice_status==='EXPLANATION_ONLY' && !qs.length)return h('div.explanation-only-practice',[p(l.practice_gap || '本课暂未配套独立练习，可以先看完整示范并记录自己的理解。','teaching-lead'),p('尚未提供正式检测；自评和已读记录不会换算成掌握分。','hint')]);
    // Keep submitted work and drafts visible even when upgrading a pre-existing course.
    qs.forEach(function (q, i) { if (c.responses[q.id] || c.drafts[q.id]) count = Math.max(count, i + 1); });
    var materials = C.materials(key);
    return h('div', [p('这一页由你选择进入。先做一道也可以；不做题也能保留学习位置和自评。练习结果不等于独立检测的掌握结论。', 'teaching-lead'),
      materials.length ? UI.card('本题需要的完整材料', null, materials.map(function (m) { return h('div', [listeningPrep(m),C.materialContent(m).map(function (x) { return CourseUI.content(x, key); }),listeningReference(m,key)]); })) : null,
      qs.slice(0, count).map(function (q, i) { return practice(key, q, i + 1); }), count < qs.length ? button('再做一道（共 ' + qs.length + ' 道可选练习）', function () { update(id, function (s) { s.practiceCount = count + 1; }); }) : p('本课可选练习已全部展开。', 'hint'),
      details('完整练习输出与旧记录', [p('如需沿用“整课练习完成”标准，请答完全部题目，并写下至少10字的复盘。只看讲解的自评另行记录。', 'hint'),
        (function () { var input = h('textarea', { rows: 3, 'aria-label': '本课复盘', placeholder: l.reflection_prompt }); input.value = c.reflection; input.addEventListener('input', function () { C.context(key).reflection = input.value; Store.save(); }); return input; })(),
        button(c.completedAt ? '本轮练习输出已完成' : '记录完整练习输出', function () { var r = C.finish(key); if (r.ok) { UI.toast('本课练习输出已记录，请留意保存状态'); App.rerender(); } else UI.toast(r.reason, 5500); }),
        c.completedAt ? button('新开一轮复习（保留历史）', function () { UI.modal('开始新一轮复习', h('div', [p('原有作答、提示记录与学习自评会留在历史中。'), button('确认开始复习', function () { var r = C.retry(key); if (r.ok) { UI.closeModal(); App.rerender(); } else UI.toast(r.reason); }, true)])); }) : null,
        p('历史轮次：' + c.history.length + '；本轮已提交 ' + Object.keys(c.responses).length + ' / ' + qs.length + ' 题。', 'hint')])]);
  }

  function lessonPage(id) {
    var l = C.lesson(id); if (!l) return originalStudy.render();
    var s = state(id), stage = stages.indexOf(s.stage) >= 0 ? s.stage : 'concepts', idx = stages.indexOf(stage), g = guide(id);
    var tabs = h('nav.teaching-stages', { 'aria-label': '本课学习阶段' }, stages.map(function (key, i) { var b = button(String(i + 1).padStart(2, '0') + ' ' + stageNames[i], function () { setStage(id, key); }); b.setAttribute('aria-current', stage === key ? 'step' : 'false'); return b; }));
    return h('div.course-study.explain-study', [
      h('div.course-toolbar', [button('← 课程目录', function () { App.go('courses'); }), p('英语 / ' + id, 'teaching-kicker')]),
      h('header.teaching-header', [p('把一个知识点，真正讲明白', 'teaching-kicker'), h('h2', { text: l.title, tabindex: '-1', 'data-teaching-title': '' }), p('先理解 → 看完整示范 → 辨清易错 → 自愿练习。节奏由你决定。', 'teaching-subtitle'),
        h('div.teaching-labels', [UI.badge(g ? '分步精讲 · ' + examplesFor(id, l, g).length + ' 个完整示例' : '原课程讲解 · 分阶段学习', 'accent'), UI.badge('不强制答题', ''), UI.badge('自动保存学习位置', '')])]),
      tabs,
      h('div.teaching-layout', [h('article.teaching-sheet', [p(stageNames[idx], 'teaching-kicker'), stage === 'practice' ? practiceStage(id, l) : explanation(id, stage),
        h('div.teaching-actions', [idx > 0 ? button('← ' + stageNames[idx - 1], function () { setStage(id, stages[idx - 1]); }) : null,
          idx < 2 ? button(idx === 0 ? '看一个完整示范 →' : '看看容易混淆的地方 →', function () { setStage(id, stages[idx + 1]); }, true) : stage !== 'practice' ? button('我想练一练（自愿）', function () { setStage(id, 'practice'); }, true) : button('回到讲解', function () { setStage(id, 'concepts'); })])]),
        h('aside.teaching-sidebar', [UI.card('现在理解到哪一步？', null, [p('无需做题证明给系统看。先如实记下自己的感觉。', 'hint'),
          h('div.self-check-actions', [button('我理解了', function () { selfCheck(id, 'understood'); }, s.selfCheck === 'understood'), button('还有点疑惑', function () { selfCheck(id, 'uncertain'); }, s.selfCheck === 'uncertain')]),
          s.selfCheck ? p(s.selfCheck === 'understood' ? '已记录：自评理解。之后可用独立检测检验。' : '已记录疑惑。可以换个例子，或先回看前置知识。', 'self-check-status') : null,
          p('自评、带提示练习、独立检测分别记录，不互相换算成掌握分。', 'hint')]),
          l.prerequisites.length ? UI.card('卡住时，回到这里', null, l.prerequisites.map(function (kid) { var previous = C.lesson(kid); return previous ? button(previous.title, function () { CourseUI.open('K:' + kid); }) : null; })) : null,
          details('原课程规则与更多例句', C.lessonContent(l).map(function (x) { return CourseUI.content(x, 'K:' + id); })),
          details('内容说明', [p(g ? g.source : l.source), p('这次新增精讲覆盖 ' + (global.TEACHING_GUIDES ? TEACHING_GUIDES.meta.lessons : 0) + ' 个知识点；其余课程保留原讲解，不冒充全部重写。', 'hint')])])])]);
  }

  function primer(id, proceed) {
    var l = C.lesson(id), g = guide(id); if (!l) return null;
    return UI.card('先把这一步讲明白', '还没理解时，可以只学讲解，今天不必急着交答案。', [p(l.title, 'teaching-lead'),
      explanation(id, 'concepts'), h('section.daily-worked-example',[h('h3',{text:'跟着看一个完整示范'}),explanation(id, 'examples')]),
      h('div.teaching-actions', [button('继续看这课的完整讲解', function () { CourseUI.open('K:' + id); }), button('我准备好了，开始本步练习', proceed, true), button('先学到这里，返回今天', function () { App.go('today'); })]),
      p(g ? '新增分步示例；原创内容未经独立教师审校。' : '原课程内容，按讲解优先展示。', 'hint')]);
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
    var figure=h('figure.teaching-diagram',[h('figcaption',{text:data.title}),p(data.description || '','hint')]);
    if(data.visual && global.TeachingDiagrams){var visual=TeachingDiagrams.render(data.visual);if(visual)figure.appendChild(visual);}
    if(data.kind==='velocity-time' && data.points && data.points.length>1) {
      function svgNode(tag,attrs,value){var node=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.keys(attrs || {}).forEach(function(k){node.setAttribute(k,attrs[k]);});if(value!=null)node.textContent=value;return node;}
      var pts=data.points,xmin=Math.min(0,...pts.map(function(v){return v.x;})),xmax=Math.max(1,...pts.map(function(v){return v.x;})),ymin=Math.min(0,...pts.map(function(v){return v.y;})),ymax=Math.max(1,...pts.map(function(v){return v.y;}));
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
    var m=C.data.materials[id.slice(2)];if(!m)return originalStudy.render();
    var c=C.context(id),s=c.teaching || (c.teaching={stage:'material',visited:{}});
    function set(value){var result=Store.transaction(function(){var current=C.context(id);current.teaching=current.teaching || {};rememberStudy(current.teaching);current.teaching.stage=value;current.teaching.updatedAt=new Date().toISOString();if(value==='practice')current.readDone=true;return {ok:true};});if(result.ok)App.rerender();else UI.toast(result.reason || result.error,5000);}
    var nav=h('div.teaching-stages.material-stages',[button('01 先读／听完整材料',function(){set('material');},s.stage!=='practice'),button('02 自愿进入练习',function(){set('practice');},s.stage==='practice')]);
    if(s.stage==='practice')return h('div',[nav,originalStudy.render()]);
    var skills=(m.knowledge_ids || []).map(function(k){return C.lesson(k);}).filter(Boolean);
    return h('div.course-study.explain-study',[h('div.course-toolbar',[button('← 课程目录',function(){App.go('courses');})]),
      h('header.teaching-header',[p('篇章学习 · 先理解，再决定要不要练习','teaching-kicker'),h('h2',{text:m.title}),p(m.type==='listening'?'先听懂情境和人物。文字稿可以辅助理解，查看后相关题按已接触处理。':'先把材料意思和结构弄清楚。需要时回看方法讲解，不必急着做题。','teaching-subtitle')]),nav,
      listeningPrep(m),h('article.teaching-sheet',[C.materialContent(m).filter(function(x){return x.type!=='reference';}).map(function(x){return CourseUI.content(x,id);}),listeningReference(m,id)]),
      skills.length?UI.card('看不懂时，先把方法补上',null,skills.map(function(l){return button(l.title,function(){CourseUI.open('K:'+l.id);});})):null,
      m.model?UI.card('跟着参考学习',null,[p('想先拆解范文也可以。展开会如实记录为看过参考，之后的练习不会冒充首次独立作答。','hint'),CourseUI.content({type:'reference',material_id:m.id,title:'展开参考范文与评价维度',body:m.model+'\n'+text(m.rubric || [])},id)]):null,
      h('div.teaching-actions',[button('我准备好了，进入篇章练习',function(){set('practice');},true),button('只学材料，记录本次学习',function(){var r=Store.transaction(function(){var current=C.context(id);current.readDone=true;current.teaching=current.teaching || {};rememberStudy(current.teaching);current.teaching.updatedAt=new Date().toISOString();current.teaching.selfCheckedAt=current.teaching.updatedAt;current.teaching.selfCheck='read';return {ok:true};});if(r.ok){UI.toast('材料学习已记录，没有生成答题分数');App.rerender();}else UI.toast(r.reason || r.error,5000);}),button('返回今天',function(){App.go('today');})]),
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

  // New implementation: keep self-assessment separate from question results.
  function selfCheck(id, value) {
    if (value !== 'understood' && value !== 'uncertain') return;
    update(id, function (s) { s.selfCheck=value; s.selfCheckedAt=new Date().toISOString(); });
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

  Pages.courseStudy={title:originalStudy.title,sub:'先讲清楚，再由你决定是否练习。学习位置与自评分别记录。',render:function(){var id=Store.get().ui.contentContext || 'K:GRAM-0001';return id.indexOf('K:')===0?lessonPage(id.slice(2)):materialPage(id);}};
  var oldSettings=Pages.settings.render;
  Pages.settings.render=function(){return h('div',[UI.card('阅读外观','暖灰底色与清晰字色；浅色和深色均可使用。',[
    h('label.answer-option',[h('input',{type:'checkbox',checked:Store.get().ui.paperTexture!==false,onchange:function(e){Store.get().ui.paperTexture=e.target.checked;Store.save();App.applyTheme();}}),h('span',{text:'轻纸纹背景（可关闭）'})]),
    p('纸纹只放在页面背景，正文保持干净。这是阅读外观偏好，不代表医学上的护眼效果。','hint')]),oldSettings()]);};
  global.TeachingUI={examples:function(id){var l=C.lesson(id);return l?examplesFor(id,l,guide(id)):[];},guide:guide,state:state,explanation:explanation,primer:primer,anatomy:anatomy,worked:worked,reviewedWorked:reviewedWorked,diagram:diagram,listeningPrep:listeningPrep,listeningReference:listeningReference};
})(window);
