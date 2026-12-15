/* Student entry points. Legacy routes remain reachable from path/records/settings. */
(function(global) {
  'use strict';
  var h=UI.h, Pages=global.Pages;
  function button(text,fn,cls) {return h('button.btn'+(cls?'.'+cls:''),{text:text,onclick:fn});}
  function details(title,children) {return h('details',[h('summary',{text:title}),h('div',children)]);}
  function notify(r) {if(!r || !r.ok){UI.toast(r && (r.reason || r.error) || '操作失败',6000);return false;}return true;}
  function dateNum() {
    var S=Store.get(),day=Engine.clampDay(global.__lessonDay || S.ui.lessonDay || Engine.todayNum());
    if(S.ui.lessonDay!==day){S.ui.lessonDay=day;Store.save();}
    return day;
  }
  function usable(t) {return Engine.dailyTaskEnabled(t) && t.readiness!=='BLOCKED' && t.steps && t.steps.length;}
  async function resume(day) {
    Store.get().ui.scheduledEnglishTask = '';
    global.__lessonDay=day;
    global.__reviewTask=null;Store.get().ui.lessonDay=day;
    var l=Lesson.getLesson(day);
    if(l && global.CourseContent && !(global.AI && AI.config().mode==='ai')) {
      var updated=CourseContent.refreshDay(day);if(!notify(updated))return;l=updated.lesson;
    }
    if(!l){
      var aiMode=global.AI && AI.config().mode==='ai';
      var r=aiMode ? await Lesson.prepareAsync(day) : Lesson.prepare(day);
      if(!r.ok && aiMode){
        UI.modal('AI 课程暂未就绪',h('div',[h('p',{text:r.reason}),button('先学习本地可用内容',function(){
          var local=Lesson.prepare(day);if(notify(local)){UI.closeModal();Lesson.startLesson(day);App.go('lesson');}
        })]));return;
      }
      if(!notify(r))return;l=r.lesson;
    }
    Lesson.startLesson(day);App.go('lesson');
  }
  Pages.today={title:'今天',sub:'从当前一步开始，答题与进度自动记录。',render:function() {
    var day=Engine.todayNum(),d=Engine.day(day),l=Lesson.getLesson(day),st=Engine.dayStats(day);
    var rows=d.blocks.reduce(function(a,b){return a.concat(b.tasks.filter(function(t){var actual=l && l.tasks.find(function(x){return x.source_task_id===t.id;});return Engine.dailyTaskEnabled(actual || t);}).map(function(t){
      var c=(global.TASK_CONTRACTS || {})[t.id],actual=l && l.tasks.find(function(x){return x.source_task_id===t.id;});
      return h('div.task-outline',[h('strong',{text:actual?actual.title:t.text}),h('p.hint',{text:actual && actual.status==='COMPLETED'?'已完成':actual?actual.gap_reason:c?c.gap_reason:'待绑定材料'})]);
    }));},[]);
    var due=Engine.dueReviews();
    var feedback=h('textarea',{rows:2,'aria-label':'可选学习反馈',placeholder:'可选：今天最不确定的地方，或希望调整的难度'});
    return h('div.learning-home',[
      h('section.today-focus',[h('p.catalog-eyebrow',{text:'英语 · Day '+day+' · '+d.date}),h('h2',{text:d.objective}),h('p',{text:'今天已完成 '+st.done+' / '+st.total+' 项。按当前一步学习，答案与进度自动保存。'}),
        button(l?'继续今天':'开始今天',function(){resume(day);},'primary')]),
      h('div.today-metrics',[UI.kpi('今日进度',st.done+' / '+st.total,'按实际学习输出记录'),UI.kpi('计划时长',st.minutes+' 分钟','可按任务分段完成'),UI.kpi('到期复习',String(due.length),'回看知识点与错题')]),
      due.length?UI.card('到期复习 '+due.length+' 项',null,[h('p',{text:'复习用途与新题检测分开记录。'}),button('查看到期对象',function(){App.go('review');})]):h('p.hint',{text:'目前无需到期复习，可以在可用内容结束后提前结束。'}),
      details('今日任务与完成标准',[h('p.hint',{text:'完成当天保留任务的必做输出；单词在其他平台学习，不计入每日任务。'}),h('p.hint',{text:'原创练习未完成独立人工审校。具体材料缺口在任务中说明。'})].concat(rows)),
      details('学习反馈（可选）',[feedback,button('保存反馈与未来调整提案',function(){var r=Lesson.proposeAdjustment(day,feedback.value);if(notify(r))UI.modal('调整提案',h('div',[h('p',{text:r.proposal.feedback}),h('p',{text:'候选日期：Day '+r.proposal.candidate_days.join('、')+'。提案待核对；已完成内容和长期计划保持原样。'})]));})])
    ]);
  }};
  function showContent(c, reviewOnly, location) {
    if(global.CourseUI && (c.type==='audio' || c.type==='reference')){
      var expectedDay=dateNum(),owner=Lesson.getLesson(expectedDay),expectedCursor=location && location.taskId?location:(owner && owner.cursor?Object.assign({},owner.cursor):null);
      var initial=expectedCursor && Lesson.getStep(expectedDay,expectedCursor.taskId,expectedCursor.stepId);
      var fingerprint=initial?JSON.stringify([initial.content,initial.questions]):'';
      function currentStep(){
        var l=Lesson.getLesson(expectedDay),st=expectedCursor && Lesson.getStep(expectedDay,expectedCursor.taskId,expectedCursor.stepId);
        if(!st || JSON.stringify([st.content,st.questions])!==fingerprint)return null;
        if(reviewOnly===true)return global.__reviewTask===expectedCursor.taskId?st:null;
        return l && l.cursor && l.cursor.taskId===expectedCursor.taskId && l.cursor.stepId===expectedCursor.stepId?st:null;
      }
      var hint=function(){var r=Store.transaction(function(){
        var st=currentStep();if(!st)return {ok:false,reason:'当前学习位置或材料已变化，请重新打开参考'};
        if(reviewOnly!==true)st.hintUsed=true;
        st.exposures=st.exposures || {};st.exposureQuestions=st.exposureQuestions || {};
        (st.questions || []).forEach(function(q){var id=q.id || q.question_id;st.exposures[id]=st.exposures[id] || new Date().toISOString();st.exposureQuestions[id]=st.exposureQuestions[id] || LearningEvidence.dailySnapshot(q,Lesson.getTask(expectedDay,expectedCursor.taskId),st);});
        return {ok:true};});return notify(r);};
      hint.current=function(){return !!currentStep();};
      var node=CourseUI.content(c,'DAY:'+expectedDay,hint),m=COURSE_CONTENT.materials[c.material_id];
      return c.type==='audio' && m && global.TeachingUI?h('div',[TeachingUI.listeningPrep(m),node,TeachingUI.listeningReference(m,'DAY:'+expectedDay,hint)]):node;
    }
    if(c.type==='gap')return h('p.hint',{text:c.text || c.label || c.mode});
    if(c.type==='example')return h('div.course-example',[h('p.course-english',{text:c.en}),h('p',{text:c.zh}),c.analysis?h('div.teaching-callout',[h('span.keypoint-label',{text:'例句分析'}),h('p',{style:{whiteSpace:'pre-wrap'},text:c.analysis})]):null]);
    if(c.items)return h('div',[h('strong',{text:c.title || ''}),h('ul',c.items.map(function(x){return h('li',{text:typeof x==='string'?x:JSON.stringify(x)});}))]);
    if(c.rows)return h('div.table-wrap',[UI.table(c.cols || [],c.rows)]);
    return h('section.learning-content',[c.title?h('h3',{text:c.title}):null,h('p',{style:{whiteSpace:'pre-wrap'},text:c.body || c.text || ''})]);
  }
  function currentTeachingLink(task,kid){
    if(!global.CourseContent || !global.CourseUI || !task.content_revision || task.content_revision===CourseContent.data.meta.version)return null;
    kid=kid || (task.knowledge_ids || []).find(function(id){return global.TeachingUI && TeachingUI.guide(id);}) || (task.knowledge_ids || []).find(function(id){return CourseContent.lesson(id);});
    var lesson=CourseContent.lesson(kid);if(!lesson)return null;
    return h('div.teaching-callout',[h('strong',{text:'可以对照当前版本的讲解'}),h('p',{text:'本地课程内容已有更新。这项已开始的学习仍保留当时的材料与作答；需要时可以打开当前讲解继续理解。'}),button('查看当前讲解：'+lesson.title,function(){CourseUI.open('K:'+kid);})]);
  }
  function teachingRoute(kid) {
    if(!global.TeachingUI || !global.CourseUI || !CourseContent.lesson(kid))return null;
    return button('回看本课讲解（可只学讲解）',function(){
      var r=Store.transaction(function(){TeachingUI.state(kid).stage='concepts';return {ok:true};});
      if(notify(r))CourseUI.open('K:'+kid);
    });
  }
  function questionHints(day,t,st,q) {
    var level=(st.questionHints || {})[q.id] || 0,kid=q.knowledge_id || q.primary_knowledge_id;
    var guide=global.TeachingUI && TeachingUI.guide(kid),lesson=global.CourseContent && CourseContent.lesson(kid) || Engine.kbGet(kid);
    var examples=global.TeachingUI && TeachingUI.examples?TeachingUI.examples(kid):(lesson && lesson.examples || []).map(function(ex,i){return {title:ex.title || '本课例句详解 '+(i+1),problem:[ex.en || ex.sentence,ex.zh || ex.translation].filter(Boolean).join('\n'),steps:[],answer:ex.analysis || ex.note || '',transfer:''};});
    var index=examples.length?((st.hintExamples || {})[q.id] || 0)%examples.length:0;
    var fingerprint=JSON.stringify(LearningEvidence.dailySnapshot(q,t,st));
    function currentStep(){var task=Lesson.getTask(day,t.task_id),step=task && task.steps.find(function(x){return x.step_id===st.step_id;}),live=step && (step.questions || []).find(function(x){return x.id===q.id;});return live && JSON.stringify(LearningEvidence.dailySnapshot(live,task,step))===fingerprint?step:null;}
    function request(next,example){if(!currentStep()){UI.toast('当前题目已变化，请重新进入');return;}if(notify(Lesson.hint(day,t.task_id,st.step_id,q.id,next,example)))App.rerender();}
    var direction=guide && (guide.recap || [])[0] || lesson && (lesson.rules || [])[0] || '先圈出题目要求，再找材料中的条件和线索，确认需要回答什么。';
    var panel=null;
    if(level){
      panel=details('查看 '+level+' 级提示',[
        h('div.teaching-callout',[h('span.keypoint-label',{text:'提示 1 · 找方向'}),h('p',{text:direction})]),
        level>=2?h('div.teaching-callout',[h('span.keypoint-label',{text:'提示 2 · 回看本课示范'}),
          examples.length && global.TeachingUI?TeachingUI.reviewedWorked(kid,examples[index],index,examples.length,currentStep):h('p',{text:'可以回看讲解中的判断步骤。'}),
          examples.length>1?button('回看另一则示范',function(){request(level,(index+1)%examples.length);}):null]):null,
        level>=3?h('div.teaching-callout.answer',[h('span.keypoint-label',{text:'提示 3 · 完整解析'}),h('p',{text:'参考：'+(q.answer_id?q.answer_id+' · ':'')+q.answer}),h('p',{style:{whiteSpace:'pre-wrap'},text:q.explain || ''}),q.rubric && q.rubric.length?h('ul',q.rubric.map(function(x){return h('li',{text:x});})):null]):null]);
      panel.open=true;
      CourseUI.bindMaterialPanel(panel,function(){if(!currentStep())return {ok:false,reason:'当前题目已变化'};return Lesson.hint(day,t.task_id,st.step_id,q.id,level,level>=2?index:undefined);},function(){var live=currentStep();return !!live && (live.questionHints || {})[q.id]>=level;});
    }
    return h('div.practice-hints',[level<3?button(level?'再多提示一步':'卡住了，给我一点提示',function(){request(level+1);}):null,level?h('p.hint',{text:'已请求 '+level+' 级提示，本题按带提示练习记录。'}):null,panel]);
  }

  function question(day,t,st,q) {
    var r=st.response && st.response[q.id],value=(st.drafts || {})[q.id] || '';
    function saveDraft(next) {
      value=next;var current=Lesson.getStep(day,t.task_id,st.step_id);if(!current)return;
      current.drafts=current.drafts || {};current.drafts[q.id]=value;Store.save();
    }
    var input;
    if(q.type==='mcq')input=h('fieldset',[h('legend',{text:'选择一项'} )].concat((q.options || []).map(function(opt,i){
      var id=(q.option_ids || [])[i] || opt;
      var radio=h('input',{type:'radio',name:q.id,value:id,checked:r?r.value===id:value===id,disabled:!!r,
        onchange:function(){saveDraft(id);}});
      return h('label.answer-option',[radio,h('span',{text:opt})]);
    })));
    else {input=h('textarea',{rows:q.type==='open'?6:2,'aria-label':'你的答案',placeholder:q.type==='open'?'写下你的答案或结构标注':'填写答案',disabled:!!r});input.value=r?r.value:value;
      input.addEventListener('input',function(){saveDraft(input.value);});}
    var current=(st.questions || []).indexOf(q)+1,feedback=null;
    if(r){
      var expectedQuestion=JSON.stringify(LearningEvidence.dailySnapshot(q,t,st)),expectedResponse=JSON.stringify(r),updated=global.CourseContent && CourseContent.revisionInfo(q,r);
      var label=r.correct===null?'已提交 · 开放题未自动评分':r.correct?r.hint_used?'提示后答对 · 继续巩固':'本题答对':'本题需巩固';
      feedback=details('作答结果与参考',[h('strong',{text:(updated?'当时记录：':'')+label}),details('查看参考与解析',[h('p',{text:'参考：'+q.answer}),h('p',{style:{whiteSpace:'pre-wrap'},text:q.explain || ''})]),global.CourseUI?CourseUI.revisionNote(q,r):null]);
      function unchanged(){var latest=Lesson.getStep(day,t.task_id,st.step_id),question=latest && (latest.questions || []).find(function(x){return x.id===q.id;});return latest && question && JSON.stringify(LearningEvidence.dailySnapshot(question,Lesson.getTask(day,t.task_id),latest))===expectedQuestion && JSON.stringify((latest.response || {})[q.id])===expectedResponse?latest:null;}
      feedback.open=true;
      CourseUI.bindMaterialPanel(feedback,function(){return Store.transaction(function(){var latest=unchanged();if(!latest)return {ok:false,reason:'作答记录已变化，请重新进入'};latest.exposures=latest.exposures || {};latest.exposureQuestions=latest.exposureQuestions || {};latest.exposures[q.id]=latest.exposures[q.id] || new Date().toISOString();latest.exposureQuestions[q.id]=latest.exposureQuestions[q.id] || LearningEvidence.dailySnapshot(q,t,st);return {ok:true};});},function(){return !!unchanged();});
    }
    var submitAnswerBtn = r ? null : button('提交答案',function(){if(notify(Lesson.submitAnswer(day,t.task_id,st.step_id,q.id,value)))App.rerender();},'primary');
    if (submitAnswerBtn && q.type === 'mcq') {
      submitAnswerBtn.setAttribute('data-k7-submit', 'mcq');
      submitAnswerBtn.setAttribute('title', '提交答案（可按 K7 / Alt+Enter 快速提交）');
    }
    return h('div.question-single', { 'data-question-id': q.id }, [
      h('p.hint',{text:'第 '+current+' / '+st.questions.length+' 题 · '+(q.verification_status==='STRUCTURE_OK'?'待核验练习':'学习练习')}),
      q.candidate_notice?h('p.hint.candidate-notice',{text:q.candidate_notice}):null,
      h('p',{style:{whiteSpace:'pre-wrap'},text:q.prompt}),input,
      r?feedback:h('div',[submitAnswerBtn,questionHints(day,t,st,q)])
    ]);
  }
  Pages.lesson={title:'当前学习',sub:'一次完成一步，关闭后可从原位置继续。',render:function() {
    var day=dateNum(),l=Lesson.getLesson(day);
    if(!l)return UI.card('开始当天课程',null,[button('开始',function(){resume(day);},'primary')]);
    var scheduled = Store.get().ui.scheduledEnglishTask;
    var tasks = Lesson.dailyTasks(day);
    var selectedTask = scheduled && tasks.find(function(x){return x.task_id===scheduled;});
    if (selectedTask && selectedTask.status === 'COMPLETED' && !global.__reviewTask) return UI.card('本项已完成', '学习记录已经保存。', [
      h('p',{text:selectedTask.title}), button('返回今天的安排',function(){Store.get().ui.scheduledEnglishTask='';Store.save();App.go('today');},'primary')
    ]);
    var cursor=l.cursor || {},t=l.tasks.find(function(x){return x.task_id===cursor.taskId && x.status!=='COMPLETED' && usable(x);}) || l.tasks.find(function(x){return x.status!=='COMPLETED' && usable(x);});
    var list=details('完整目录与缺口',tasks.map(function(x){return h('div.task-outline',[
      h('strong',{text:x.title}),h('p.hint',{text:x.status==='COMPLETED'?'已提交 · '+((x.result || {}).evaluation || '历史记录'):x.gap_reason || ''}),
      usable(x)?button(x.status==='COMPLETED'?'回看':'进入此项',function(){l.cursor={taskId:x.task_id,stepId:''};if(x.status==='COMPLETED')global.__reviewTask=x.task_id;Store.save(true);App.rerender();}):null]);}));
    var review=l.tasks.find(function(x){return x.task_id===global.__reviewTask;});
    if(review)return h('div',[button('返回当前学习',function(){global.__reviewTask=null;App.rerender();}),h('h2',{text:review.title}),h('p',{text:review.status==='COMPLETED'?'已提交；历史答案保留。':'原任务已暂停；答案、草稿与学习位置保留，此处仅回看。'}),currentTeachingLink(review),h('div',review.steps.map(function(st){return details(st.title,(st.content || []).map(function(c){return showContent(c,true,{taskId:review.task_id,stepId:st.step_id});}).concat(Object.keys(st.response || {}).filter(function(k){return !(st.questions || []).some(function(q){return q.id===k;});}).map(function(k){return h('p',{text:'原笔记：'+((st.response[k] || {}).value || '')});}),Object.keys(st.drafts || {}).filter(function(k){return !(st.questions || []).some(function(q){return q.id===k;});}).map(function(k){return h('p',{text:'原草稿：'+st.drafts[k]});})).concat((st.questions || []).map(function(q){var response=(st.response || {})[q.id];return h('div',[h('p',{text:q.prompt+'\n你的答案：'+(response?response.value:'尚无作答')+'\n原草稿：'+((st.drafts || {})[q.id] || '无')}),global.CourseUI?CourseUI.revisionNote(q,response):null]);})));})),list]);
    if(!t)return h('div',[UI.card('今天可用的学习内容已结束',null,[h('p',{text:'已保存完成的任务。其余任务需要补齐材料或审核，不能算作整日全部完成。'}),button('返回今天',function(){App.go('today');})]),list]);
    var st=t.steps.find(function(x){return x.status!=='COMPLETED' && x.tier!=='optional';});
    if(!st){var done=Lesson.completeTask(day,t.task_id);if(!notify(done))return UI.card('暂不能结算',null,[h('p',{text:done.reason}),list]);return Pages.lesson.render();}
    l.cursor={taskId:t.task_id,stepId:st.step_id};
    var q=(st.questions || []).find(function(x){return !st.response || !st.response[x.id];});
    var last=st.lastShownQuestion && (st.questions || []).find(function(x){return x.id===st.lastShownQuestion;});
    // Keep feedback visible until the learner explicitly advances to the next question.
    if(last && st.response && st.response[last.id])q=last;
    if(q && !st.response?.[q.id])st.lastShownQuestion=q.id;
    var idx=t.steps.indexOf(st)+1;
    // A fresh practice step starts with its real teaching, not an unanswered question.
    // Existing responses/drafts keep their current place; no task contract or history is rewritten.
    var teachingId=q && (q.knowledge_id || q.primary_knowledge_id) || (t.knowledge_ids || []).find(function(k){return global.TeachingUI && TeachingUI.guide(k);}) || (t.knowledge_ids || []).find(function(k){return global.CourseContent && CourseContent.lesson(k);});
    var hasStarted=(st.response && Object.keys(st.response).length) || Object.values(st.drafts || {}).some(Boolean);
    var needsPrimer=!!q || (st.content || []).some(function(c){return c.type==='gap' && c.required!==false && ['WRITE','REWRITE'].indexOf(c.mode)>=0;});
    if(needsPrimer && !hasStarted && !st.teachingReady && global.TeachingUI && CourseContent.lesson(teachingId)) {
      return h('div.learning-focus.explain-first-daily', [h('p.hint',{text:'Day '+day+' · '+t.title+' · 第 '+idx+' / '+t.steps.length+' 步'}),
        TeachingUI.primer(teachingId,function(){var r=Store.transaction(function(){var current=Lesson.getTask(day,t.task_id),step=current && current.steps.find(function(x){return x.step_id===st.step_id;});if(!step)return {ok:false,reason:'当前步骤已经变化，请重新进入。'};step.teachingReady=true;step.teachingViewedAt=new Date().toISOString();return {ok:true};});if(notify(r))App.rerender();}),list]);
    }
    var inputs=(st.content || []).filter(function(c){return c.type==='gap' && c.required!==false && !['AUDIO','TRANSCRIPT_MODE','USER_PAPER'].includes(c.mode);}).map(function(c,i){
      var ta=h('textarea',{rows:5,'aria-label':c.label || c.mode,placeholder:c.label || '写下本步要求的输出'});ta.value=((st.response || {})['__note'+i] || {}).value || '';
      ta.addEventListener('input',function(){st.response=st.response || {};st.response['__note'+i]={value:ta.value,at:new Date().toISOString()};Store.save();});return ta;
    });
    var next=function(){
      if(q && st.response && st.response[q.id]){st.lastShownQuestion=null;var another=(st.questions || []).some(function(x){return !st.response[x.id];});if(another){Store.save(true);App.rerender();return;}}
      if(!notify(Lesson.completeStep(day,t.task_id,st.step_id)))return;
      var current=Lesson.getTask(day,t.task_id);
      if(current.steps.filter(function(x){return x.tier!=='optional';}).every(function(x){return x.status==='COMPLETED';})){if(!notify(Lesson.completeTask(day,t.task_id)))return;}
      Store.save(true);App.rerender();
    };
    return h('div.learning-focus',[
      global.CourseContent?h('div',[button('课程内容库',function(){App.go('courses');}),button('更新本日未开始的任务',function(){var r=CourseContent.refreshDay(day);if(notify(r)){UI.toast('已保留原有作答，只更新未开始任务。');App.rerender();}})]):null,
      h('p.hint',{text:'Day '+day+' · '+t.title+' · 第 '+idx+' / '+t.steps.length+' 步'}),
      currentTeachingLink(t,teachingId),
      teachingRoute(teachingId),
      h('h2',{text:st.title}),h('p.hint',{text:'预计本步 '+st.estimated_minutes+' 分钟。'+(t.readiness==='TRIAL_READY'?'原创练习内容；无独立人工审校记录，不计正式掌握分。':'')}),
      st.word_id?h('details',{ontoggle:function(e){if(e.currentTarget.open){st.hintUsed=true;Store.save();}}},[h('summary',{text:'查看词条与来源（记为使用提示）'}),h('div',(st.content || []).map(showContent))]):h('div',(st.content || []).map(showContent)),
      q && t.steps.slice(0,idx).some(function(x){return (x.content || []).some(function(c){return c.type==='passage';});}) ? details('查看本题材料',t.steps.slice(0,idx).reduce(function(a,x){return a.concat((x.content || []).filter(function(c){return c.type==='passage';}));},[]).map(showContent)) : null,
      h('div',inputs),q?question(day,t,st,q):null,
      button(q && !(st.response && st.response[q.id])?'完成本步（需先提交答案）':'下一步',next,'primary'),list
    ]);
  }};
  Pages.records={title:'学习记录',sub:'答题、错题与完成状态来自同一份记录。',render:function(){
    var S=Store.get();
    var wordById=function(id){return ((global.WORD_LIST && WORD_LIST.words)||[]).find(function(x){return x.word_id===id;})||((global.WORD_LIST_3500 && WORD_LIST_3500.words)||[]).find(function(x){return x.word_id===id;});};
    return h('div',[
      UI.card('学习证据',null,[h('p',{text:S.question_attempts.length+' 次已提交作答 · '+Object.keys(S.settlements).length+' 次任务结算'}),h('p.hint',{text:'旧掌握分保留为历史指标。待核验练习与独立测评证据分开记录。'}),
        button('错题回看',function(){App.go('wrong');}),button('复习记录',function(){App.go('review');}),button('能力历史',function(){App.go('progress');}),button('外部试卷补录',function(){App.go('tests');})]),
      (function(){var rows=Object.keys((S.contentLearning || {}).contexts || {}).filter(function(id){return S.contentLearning.contexts[id].teaching && S.contentLearning.contexts[id].teaching.updatedAt;}).sort(function(a,b){return S.contentLearning.contexts[b].teaching.updatedAt.localeCompare(S.contentLearning.contexts[a].teaching.updatedAt);});return rows.length?UI.card('讲解学习与自评', '这里记录学习位置和感受，不换算成答题分数。', rows.slice(0,12).map(function(id){var c=S.contentLearning.contexts[id],l=id.indexOf('K:')===0?CourseContent.lesson(id.slice(2)):COURSE_CONTENT.materials[id.slice(2)];return h('div.task-outline',[h('strong',{text:l?l.title:id}),h('p.hint',{text:(c.teaching.selfCheck==='uncertain'?'还有疑惑':c.teaching.selfCheck==='understood'?'自评理解':c.teaching.selfCheck==='read'?'已学材料':'学习中')+' · '+((c.teaching.studyDates || []).length || 1)+' 个学习日'}),button('继续这次学习',function(){CourseUI.open(id);})]);})):null;})(),
      details((S.settings.dailyVocabulary===true?'':'已暂停内容 · ')+'旧词库与词汇记录', [
      h('p.hint',{text:S.settings.dailyVocabulary===true?'旧词表与作答记录保留供回看。':'旧词表与作答记录保留供回看，不计入当前默认学习任务。'}),
      UI.card('700 基础词表',null,[h('p',{text:'已导入 '+(global.WORD_LIST ? WORD_LIST.words.length : 0)+' 条原表记录；已作答 '+Object.keys(S.wordState).length+' 个不同词条（含 3500 词库抽样）。作答数量不等于掌握数量。'}),
        h('a',{href:'assets/materials/basic700-source.pdf',target:'_blank',rel:'noopener',text:'查看原始词表 PDF'}),
        details('最近词条与建议复习日期',Object.keys(S.wordState).slice(-40).reverse().map(function(id){var r=S.wordState[id],w=wordById(id);return h('p',{text:(w?w.headword+' · '+String(w.meaning||'').slice(0,30):id)+' · '+(r.correct?'答对':'需巩固')+(r.hint_used?' · 使用提示':'')+' · 建议复习 '+r.due_date});})),
        h('p.hint',{text:'保留原表释义组与来源页码；当前练习检验词义/拼写复现，尚未覆盖每个义项的语境运用。'})]),
      (global.WORD_LIST_3500 && WORD_LIST_3500.words && WORD_LIST_3500.words.length) ? UI.card('3500 核心词库',null,[h('p',{text:'已导入 '+WORD_LIST_3500.words.length+' 条（高考必备词汇 GaoZhong_2 正序版）；来源：'+(WORD_LIST_3500.source_repo||WORD_LIST_3500.source_url)+' · 抓取 '+WORD_LIST_3500.retrieved_at+' · SHA-256 已记录'}),
        details('浏览词库（前 60 条）',WORD_LIST_3500.words.slice(0,60).map(function(w){return h('p',{text:w.word_id+' · '+w.headword+(w.phonetic_us?' /'+w.phonetic_us+'/':'')+' · '+w.meaning});})),
        h('p.hint',{text:'原用途：Day 6 词汇抽样测评与到期复习。700 表词条在原计划中已全部排入新词计划，为保护「新词未曝光」约束，抽样仅取自本库。词库释义未经逐条人工审校，不代表真题语境义项。'})]) : null]),
      h('div',S.question_attempts.slice(-30).reverse().map(function(a){
        var fingerprint=JSON.stringify(a),panel=details(a.question_id+' · 查看作答记录',[h('strong',{text:a.correct===null?'开放题未自动评分':a.correct?'答对':'需巩固'}),h('p',{text:(a.snapshot || {}).prompt || a.question_id}),h('p',{text:'你的答案：'+a.value})]);
        function current(){return Store.get().question_attempts.some(function(x){return JSON.stringify(x)===fingerprint;});}
        return CourseUI.bindMaterialPanel(panel,function(){return current()?{ok:true}:{ok:false,reason:'作答记录已变化'};},current);
      })),
      details('待核对的未来调整提案',S.adjustmentProposals.map(function(p){return h('p',{text:p.feedback+' · 候选 Day '+p.candidate_days.join('、')+' · 待核对'});}))
    ]);
  }};
  var originalPath=Pages.masterplan.render;
  Pages.masterplan.title='学习路径';
  Pages.masterplan.sub='先学当前这一课，历史计划按需回看。';
  Pages.masterplan.render=function(){
    var next=global.StudyFlow && StudyFlow.englishNext ? StudyFlow.englishNext() : null;
    var lesson=next && next.lesson;
    var history=details('历史计划与日历（原 Master Plan）',[
      h('p.hint',{text:'原固定日程、知识地图与计划版本在这里保留，随时可查。'}),
      button('日历',function(){App.go('calendar');}),button('知识地图',function(){App.go('knowledgemap');})
    ]);
    var loaded=false;
    history.addEventListener('toggle',function(){if(history.open && !loaded){history.children[1].appendChild(originalPath());loaded=true;}});
    return h('div.library-page',[
      h('section.library-heading',[h('p.catalog-eyebrow',{text:'英语 / 学习路径'}),h('h2',{text:'先学清当前这一课'}),h('p.hint',{text:'从讲解与示范开始，练习按需进入，学习位置自动保存。'})]),
      UI.card('当前下一课',null,lesson?[
        h('h3',{text:lesson.title}),h('p',{text:lesson.what || ''}),
        next.prerequisites && next.prerequisites.length?h('p.hint',{text:'建议先回看：'+next.prerequisites.map(function(k){var l=CourseContent.lesson(k);return l?l.title:k;}).join('、')}):null,
        button('开始或继续本课',function(){CourseUI.open('K:'+lesson.id);},'primary')
      ]:[h('p',{text:'当前可推荐的课程已学过，可按需要回看或巩固。'}),button('打开课程内容',function(){App.go('courses');},'primary')]),
      details('查找其他课程',[button('课程内容',function(){App.go('courses');}),button('知识库',function(){App.go('kb');})]),
      history
    ]);
  };
  // 设置页已统一迁至 js/ui/pages-settings.js
  // Count only visible, recently active learning time; never copy planned minutes into actual time.
  var lastActivity=Date.now();
  ['pointerdown','keydown','input'].forEach(function(type){document.addEventListener(type,function(){lastActivity=Date.now();});});
  setInterval(function(){if(!global.App || App.current()!=='lesson' || document.hidden || Date.now()-lastActivity>60000)return;
    var l=Lesson.getLesson(dateNum()),t=l && l.cursor && l.tasks.find(function(t){return t.task_id===l.cursor.taskId;});
    if(t && t.status!=='COMPLETED' && usable(t)){t.actual_seconds=(t.actual_seconds || 0)+10;Store.save();}
  },10000);
})(window);
