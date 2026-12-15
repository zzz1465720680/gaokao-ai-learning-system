/* Current recovery runtime checks. Full-guide and example-only support are distinct.
 * The unchanged historical test remains daily-teaching-hints.cjs and in the recovery archive.
 * These fixture updates do not claim restoration of its former complete guide corpus. */
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const {parseHTML}=require('linkedom');
const root=path.resolve(__dirname,'../..'),clone=x=>JSON.parse(JSON.stringify(x));
function runtime(){
  const {window:dom}=parseHTML(fs.readFileSync(root+'/index.html','utf8')),mem={};
  let now=Date.parse('2026-09-30T12:00:00Z');
  const c={console,Math,JSON,Map,Set,Promise,AbortController,
    Date:class extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}},
    document:dom.document,Event:dom.Event,navigator:{},location:{protocol:'http:',hostname:'127.0.0.1',hash:''},
    setTimeout:()=>0,clearTimeout:()=>{},setInterval:()=>0,clearInterval:()=>{},scrollTo:()=>{},
    localStorage:{getItem:k=>mem[k]||null,setItem:(k,v)=>mem[k]=v,removeItem:k=>delete mem[k]}};
  c.window=c;c.advance=ms=>now+=ms;vm.createContext(c);
  const scripts=[...fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"?]+)/g)].map(x=>x[1]);
  for(const f of scripts.filter(x=>!x.includes('storage_db')&&!x.includes('assets/vendor')&&!x.endsWith('app.js')))
    vm.runInContext(fs.readFileSync(root+'/'+f,'utf8'),c,{filename:f});
  c.currentPage='lesson';c.App={current:()=>c.currentPage,applyTheme:()=>{},
    go:page=>{c.currentPage=page;c.App.rerender();},
    rerender:()=>{const view=c.document.getElementById('view');c.UI.clear(view);c.UI.append(view,c.Pages[c.currentPage].render());}};
  return c;
}
function button(c,label){const node=[...c.document.querySelectorAll('button')].find(x=>x.textContent===label);assert.ok(node,'Missing button: '+label);return node;}
function click(c,label){button(c,label).dispatchEvent(new c.Event('click'));}
function daily(c,question){
  const l=c.Lesson.prepare(9).lesson,t=l.tasks.find(x=>x.source_task_id==='d9-b1-t1');
  assert.ok(t&&t.readiness!=='BLOCKED');
  t.steps.filter(s=>!s.questions.length).forEach(s=>s.status='COMPLETED');
  const st=t.steps.find(s=>s.questions.length);
  if(question)st.questions=[clone(question)];
  l.cursor={taskId:t.task_id,stepId:st.step_id};
  c.__lessonDay=9;c.Store.get().ui.lessonDay=9;c.currentPage='lesson';c.App.rerender();
  return {t,st,q:st.questions[0],step:()=>c.Lesson.getStep(9,t.task_id,st.step_id)};
}
function ready(c){click(c,'我准备好了，开始本步练习');}
function bankQuestion(c){const bank=c.QUESTION_BANK.questions.find(q=>q.question_type==='MCQ'&&!q.material_id&&!c.COURSE_CONTENT.questions[q.question_id]&&c.CourseContent.lesson(q.primary_knowledge_id));assert.ok(bank);return c.CurriculumRuntime.fromBank(bank);}
function request(c,d,level,index){return c.Lesson.hint(9,d.t.task_id,d.st.step_id,d.q.id,level,index);}
function answer(c,d){return c.Lesson.submitAnswer(9,d.t.task_id,d.st.step_id,d.q.id,d.q.answer_id||d.q.answer);}
function failSaves(c){c.Store.save(true);const set=c.localStorage.setItem;c.localStorage.setItem=()=>{throw Error('quota');};return ()=>{c.localStorage.setItem=set;};}
function paper(c,q,id){
  const p={subject:'english',title:'提示曝光验证 '+id,year:2026,kind:'original',source:'DOM测试用既有题目副本',minutes:5,total:1,
    questions:[{id,knowledge_id:q.knowledge_id||q.primary_knowledge_id,type:q.type,prompt:q.prompt,
      context:q.context||(c.COURSE_CONTENT.materials[q.material_id]||{}).body||'',options:q.options||[],option_ids:q.option_ids||[],answer:q.answer_id||q.answer,accepted:q.accepted||[],explanation:q.explain||'',points:1}]};
  const imported=c.Papers.import(p);assert.ok(imported.ok,imported.reason);
  const started=c.Papers.start(imported.paper.id);assert.ok(started.ok,started.reason);return started.attempt;
}
let failed=0,passed=0;
function test(name,run){try{run();console.log('PASS '+name);passed++;}catch(e){console.error('FAIL '+name+'\n'+e.stack);failed++;}}

test('Daily teaching stays opt-in; all three hint levels and another example survive reload without scoring',()=>{
  const c=runtime(),d=daily(c),baseline=JSON.stringify({questions:d.st.questions,mastery:c.Store.get().kbMastery,evidence:c.Store.get().masteryEvidence,audio:c.Store.get().contentLearning.audio});
  assert.ok(c.document.querySelector('.explain-first-daily'));
  assert.equal(c.document.querySelector('.question-single'),null);
  ready(c);
  let hints=c.document.querySelector('.practice-hints');assert.ok(hints);assert.equal(hints.querySelector('.teaching-callout'),null);
  assert.equal(c.LearningEvidence.seen(d.q),false);
  click(c,'卡住了，给我一点提示');
  hints=c.document.querySelector('.practice-hints');assert.ok(hints.textContent.includes('提示 1 · 找方向'));assert.equal(hints.querySelector('.worked-example'),null);assert.equal(hints.querySelector('.answer'),null);
  assert.equal(d.step().questionHints[d.q.id],1);assert.equal(c.LearningEvidence.seen(d.q),true);
  click(c,'再多提示一步');
  hints=c.document.querySelector('.practice-hints');const first=hints.querySelector('.worked-example h3').textContent;
  const actualExamples=c.TeachingUI.examples(d.q.knowledge_id||d.q.primary_knowledge_id);assert.equal(first,actualExamples[0].title);
  assert.equal(hints.querySelector('.answer')?.parentNode.classList.contains('worked-example'),true,'Only the separate worked-example conclusion appears at level two');
  click(c,'回看另一则示范');assert.equal(d.step().hintExamples[d.q.id],1);
  assert.equal(c.document.querySelector('.practice-hints .worked-example h3').textContent,actualExamples[1].title);
  click(c,'再多提示一步');assert.equal(d.step().questionHints[d.q.id],3);
  assert.ok(c.document.querySelector('.practice-hints').textContent.includes(d.q.explain));
  c.Store.load();c.App.rerender();assert.equal(d.step().questionHints[d.q.id],3);assert.equal(d.step().hintExamples[d.q.id],1);
  assert.equal(c.Store.get().question_attempts.length,0);assert.equal(c.StudyFlow.metrics().answers,0);
  assert.equal(JSON.stringify({questions:d.step().questions,mastery:c.Store.get().kbMastery,evidence:c.Store.get().masteryEvidence,audio:c.Store.get().contentLearning.audio}),baseline);
});

test('Each hint level and example switch rolls back before reveal, then retries the identical button',()=>{
  const c=runtime(),d=daily(c);ready(c);
  for(let level=1;level<=3;level++){
    const label=level===1?'卡住了，给我一点提示':'再多提示一步',node=button(c,label);
    const before=c.document.querySelector('.practice-hints').textContent,restore=failSaves(c);
    node.dispatchEvent(new c.Event('click'));
    assert.equal(d.step().questionHints?.[d.q.id]||0,level-1);
    assert.equal(c.document.querySelector('.practice-hints').textContent,before);
    if(level===1){assert.equal(c.LearningEvidence.seen(d.q),false);assert.equal(d.step().exposureQuestions,undefined);}
    restore();node.dispatchEvent(new c.Event('click'));assert.equal(d.step().questionHints[d.q.id],level);
    if(level===2){
      const example=button(c,'回看另一则示范'),title=c.document.querySelector('.practice-hints .worked-example h3').textContent,restoreExample=failSaves(c);
      example.dispatchEvent(new c.Event('click'));assert.equal(d.step().hintExamples?.[d.q.id]||0,0);assert.equal(c.document.querySelector('.practice-hints .worked-example h3').textContent,title);
      restoreExample();example.dispatchEvent(new c.Event('click'));assert.equal(d.step().hintExamples[d.q.id],1);assert.notEqual(c.document.querySelector('.practice-hints .worked-example h3').textContent,title);
    }
  }
  assert.equal(c.Store.get().question_attempts.length,0);c.Store.load();assert.equal(d.step().questionHints[d.q.id],3);
});

test('A draft entered after hint rollback is saved on the live step and survives retry',()=>{
  const c=runtime(),d=daily(c);ready(c);const restore=failSaves(c),node=button(c,'卡住了，给我一点提示');node.dispatchEvent(new c.Event('click'));restore();
  const input=c.document.querySelector('.question-single input, .question-single textarea');assert.ok(input);if(input.tagName==='TEXTAREA')input.value='My draft after rollback';input.dispatchEvent(new c.Event(input.tagName==='TEXTAREA'?'input':'change'));
  assert.equal(d.step().drafts[d.q.id],input.value);node.dispatchEvent(new c.Event('click'));c.Store.load();assert.equal(d.step().drafts[d.q.id],input.value);
});

test('Daily submissions record per-question hint levels, retain old work, and stay idempotent',()=>{
  const c=runtime(),d=daily(c);ready(c);
  d.step().response={historical:{value:'历史答案',correct:true,submitted:true,snapshot:{prompt:'原题'}}};d.step().drafts={other:'原草稿'};
  const before=JSON.stringify({old:d.step().response.historical,drafts:d.step().drafts,questions:d.step().questions});
  assert.ok(request(c,d,2).ok);assert.ok(answer(c,d).ok);
  let r=d.step().response[d.q.id];assert.equal(r.hint_level,2);assert.equal(r.hint_used,true);assert.equal(r.purpose,'REVIEW');assert.equal(JSON.stringify(r.snapshot),JSON.stringify(d.q));
  assert.equal(c.StudyFlow.metrics().answers,0);assert.equal(c.Store.get().question_attempts.length,1);assert.ok(answer(c,d).already);assert.equal(c.Store.get().question_attempts.length,1);
  assert.equal(JSON.stringify({old:d.step().response.historical,drafts:d.step().drafts,questions:d.step().questions}),before);
  const next=d.step().questions[1];assert.ok(next);assert.ok(c.Lesson.submitAnswer(9,d.t.task_id,d.st.step_id,next.id,next.answer_id||next.answer).ok);
  r=d.step().response[next.id];assert.equal(r.hint_level,0);assert.equal(r.hint_used,false,'A hint on one question must not mark every question in the step assisted');
});

test('Current-lesson teaching remains accessible after ready and preserves daily drafts and hints',()=>{
  const c=runtime(),d=daily(c);ready(c);assert.ok(request(c,d,1).ok);d.step().drafts={[d.q.id]:'保存的草稿'};c.App.rerender();
  const kid=d.q.knowledge_id||d.q.primary_knowledge_id;const ctx=c.CourseContent.context('K:'+kid);ctx.teaching.stage='practice';ctx.responses.old={value:'旧答案'};ctx.drafts.old='旧草稿';ctx.history=[{round:0,responses:{old:{value:'更早答案'}}}];
  const before=JSON.stringify(d.step()),courseBefore=JSON.stringify({responses:ctx.responses,drafts:ctx.drafts,history:ctx.history});
  click(c,'回看本课讲解（可只学讲解）');assert.equal(c.currentPage,'courseStudy');assert.equal(c.CourseContent.context('K:'+kid).teaching.stage,'concepts');assert.equal(c.document.querySelector('.course-question'),null);
  assert.equal(JSON.stringify(d.step()),before);assert.equal(JSON.stringify({responses:ctx.responses,drafts:ctx.drafts,history:ctx.history}),courseBefore);assert.equal(c.Store.get().question_attempts.length,0);
  c.App.go('lesson');assert.equal(d.step().drafts[d.q.id],'保存的草稿');assert.equal(d.step().questionHints[d.q.id],1);
});

test('Teaching route retries a failed save without opening practice or losing daily position',()=>{
  const c=runtime(),d=daily(c);ready(c);const node=button(c,'回看本课讲解（可只学讲解）'),restore=failSaves(c);node.dispatchEvent(new c.Event('click'));assert.equal(c.currentPage,'lesson');restore();node.dispatchEvent(new c.Event('click'));assert.equal(c.currentPage,'courseStudy');assert.equal(d.step().teachingReady,true);
});

test('Old-bank daily hints exclude identical cloned paper questions both before and during a paper run',()=>{
  for(const during of [false,true]){
    const c=runtime(),d=daily(c,bankQuestion(c));assert.equal(c.COURSE_CONTENT.questions[d.q.id],undefined,'Exercise an actual old-bank question');
    const a=during?paper(c,d.q,'OLD-BANK-CLONE'):null;assert.ok(request(c,d,3).ok);
    const copy=clone(d.q);copy.id='ANOTHER-CLONE';copy.question_id='ANOTHER-CLONE';assert.equal(c.LearningEvidence.seen(copy),true);assert.equal(c.CourseContent.exposed(copy),true);
    c.Store.load();const run=a?c.Papers.state().attempts[a.id]:paper(c,d.q,'OLD-BANK-CLONE');
    if(!during)assert.equal(run.fresh['OLD-BANK-CLONE'],false);
    run.drafts['OLD-BANK-CLONE']=d.q.answer_id||d.q.answer;c.advance(1000);assert.ok(c.Papers.submit(run.id).ok);
    assert.equal(run.responses['OLD-BANK-CLONE'].independent,false);assert.equal(c.StudyFlow.metrics().answers,0);assert.equal(c.Store.get().question_attempts.length,0);
  }
});

test('Daily exposure survives archived lessons and bank revisions without rewriting its snapshot',()=>{
  const c=runtime(),d=daily(c,bankQuestion(c));assert.ok(request(c,d,2).ok);const exposed=clone(d.q),saved=JSON.stringify(d.step().exposureQuestions);
  const l=c.Lesson.getLesson(9),snapshot=clone(l);l.history=[{snapshot}];l.tasks=[];
  const bank=c.QuestionEngine.byId(d.q.question_id||d.q.id);assert.ok(bank);bank.stem='新版题干已改变';
  exposed.id='ARCHIVED-CLONE';exposed.question_id='ARCHIVED-CLONE';assert.equal(c.LearningEvidence.seen(exposed),true);assert.equal(JSON.stringify(l.history[0].snapshot.tasks.find(t=>t.task_id===d.t.task_id).steps.find(s=>s.step_id===d.st.step_id).exposureQuestions),saved);
  c.Store.save(true);c.Store.load();assert.equal(c.LearningEvidence.seen(exposed),true);
});

test('Exposure follows cloned questions in both directions between daily and course contexts',()=>{
  for(const dailyFirst of [false,true]){
    const c=runtime(),id='K:GRAM-0001',original=c.CourseContent.questions(id)[0],copy=clone(original);copy.id='DAILY-CLONE';copy.question_id='DAILY-CLONE';const d=daily(c,copy);
    if(dailyFirst){assert.ok(request(c,d,1).ok);const r=c.CourseContent.submit(id,original.id,original.answer_id||original.answer);assert.equal(r.response.purpose,'REVIEW');}
    else{assert.ok(c.CourseContent.hint(id,original.id,3).ok);assert.ok(answer(c,d).ok);assert.equal(d.step().response[copy.id].purpose,'REVIEW');assert.equal(d.step().response[copy.id].hint_level,0);}
    assert.equal(c.StudyFlow.metrics().answers,0);assert.equal(c.LearningEvidence.seen(original),true);
  }
});

test('Legacy course exposure IDs resolve old-bank stems and preserved snapshots survive course retry',()=>{
  const c=runtime(),d=daily(c,bankQuestion(c)),id='K:GRAM-0001',ctx=c.CourseContent.context(id),copy=clone(d.q);copy.id='LEGACY-CLONE';copy.question_id='LEGACY-CLONE';
  ctx.exposures={[d.q.question_id||d.q.id]:new c.Date().toISOString()};assert.equal(c.LearningEvidence.seen(copy),true);
  const q=c.CourseContent.questions(id)[0];assert.ok(c.CourseContent.hint(id,q.id,3).ok);const saved=JSON.stringify(ctx.exposureQuestions[q.id]);assert.ok(c.CourseContent.retry(id).ok);
  const retry=c.CourseContent.context(id);assert.equal(JSON.stringify(retry.history[0].exposureQuestions[q.id]),saved);delete retry.exposures;delete retry.exposureQuestions;
  const cloneQ=clone(q);cloneQ.id='COURSE-HISTORY-CLONE';cloneQ.question_id=cloneQ.id;q.prompt='新版题目替换';assert.equal(c.LearningEvidence.seen(cloneQ),true);
});

test('Hint timestamps exclude earlier exposure while later hints preserve an earlier independent answer',()=>{
  for(const hintFirst of [false,true]){
    const c=runtime(),d=daily(c),q=clone(d.q);q.id='METRIC-CLONE';q.question_id=q.id;
    if(hintFirst)assert.ok(request(c,d,1).ok);c.advance(1000);
    c.Store.get().question_attempts.push({question_id:q.id,snapshot:q,at:new c.Date().toISOString(),correct:true,hint_used:false,purpose:'PRACTICE'});
    c.advance(1000);if(!hintFirst)assert.ok(request(c,d,1).ok);
    assert.equal(c.StudyFlow.metrics().answers,hintFirst?0:1);
    const l=c.Lesson.getLesson(9);l.history=[{snapshot:clone(l)}];l.tasks=[];assert.equal(c.StudyFlow.metrics().answers,hintFirst?0:1,'Archived exposures preserve chronology');
  }
});

test('Hints cannot turn an already seen reviewed question into trusted mastery on task settlement',()=>{
  const c=runtime(),original=c.CourseContent.questions('K:GRAM-0001')[0],q=clone(original);q.id='REVIEWED-DAILY-CLONE';q.question_id=q.id;q.verification_status='CONTENT_REVIEWED';q.review={approved:true};
  const d=daily(c,q);assert.ok(c.CourseContent.hint('K:GRAM-0001',original.id,1).ok);assert.ok(answer(c,d).ok);
  d.t.steps=[d.step()];d.step().status='COMPLETED';assert.ok(c.Lesson.completeTask(9,d.t.task_id).ok);
  const evidence=c.Store.get().masteryEvidence[q.knowledge_id];assert.ok(evidence.length);assert.ok(evidence.every(x=>x.kind!=='independent'));
});

test('Lesson without a detailed guide uses its real worked examples and keeps the answer behind level three',()=>{
  const c=runtime(),lesson=c.COURSE_CONTENT.lessons.find(l=>!c.TeachingUI.guide(l.id)&&!(c.TEACHING_GUIDES.example_supplements || {})[l.id]&&l.examples.length>1&&c.CourseContent.questions('K:'+l.id).length),q=c.CourseContent.questions('K:'+lesson.id)[0];assert.ok(lesson);
  const d=daily(c,q);ready(c);click(c,'卡住了，给我一点提示');click(c,'再多提示一步');
  const hints=c.document.querySelector('.practice-hints');assert.ok(hints.querySelector('.worked-example'));assert.ok(hints.textContent.includes(lesson.examples[0].en));assert.ok(!hints.textContent.includes('提示 3 · 完整解析'));click(c,'回看另一则示范');assert.equal(d.step().hintExamples[q.id],1);
});

test('Canceled daily vocabulary and invalid hint requests make no hint or exposure records',()=>{
  const c=runtime(),d=daily(c),before=JSON.stringify(d.step());
  for(const level of [0,4,1.5])assert.equal(request(c,d,level).ok,false);
  assert.equal(c.Lesson.hint(9,d.t.task_id,d.st.step_id,'MISSING',1).ok,false);assert.equal(JSON.stringify(d.step()),before);
  d.t.task_type='vocabulary';assert.equal(c.Engine.dailyTaskEnabled(d.t),false);assert.equal(request(c,d,1).ok,false);assert.equal(d.step().exposures,undefined);
  assert.ok(c.Lesson.dailyTasks(9).every(t=>c.Engine.dailyTaskEnabled(t)));assert.equal(c.Store.get().question_attempts.length,0);
});

test('Same generic blank prompt in different passages remains fresh; real same-context clones remain exposed',()=>{
  const c=runtime(),one=c.COURSE_CONTENT.questions['CF-01-Q01'],two=c.COURSE_CONTENT.questions['CF-02-Q01'];
  assert.equal(one.prompt,two.prompt);assert.equal(c.LearningEvidence.same(one,two),false);
  assert.ok(c.CourseContent.hint('M:CF-01',one.id,1).ok);assert.equal(c.CourseContent.exposed(two.id),false);assert.equal(c.LearningEvidence.seen(two),false);
  const copy=clone(one);copy.id='SAME-CONTEXT-CLONE';copy.question_id=copy.id;assert.equal(c.LearningEvidence.seen(copy),true);
  const other=clone(two);other.id='DIFFERENT-CONTEXT-CLONE';other.question_id=other.id;assert.equal(c.LearningEvidence.seen(other),false);
  const a=paper(c,one,'EXPOSED-PASSAGE-CLONE'),b=paper(c,two,'FRESH-PASSAGE-CLONE');assert.equal(a.fresh['EXPOSED-PASSAGE-CLONE'],false);assert.equal(b.fresh['FRESH-PASSAGE-CLONE'],true);
  c.advance(1000);const result=c.CourseContent.submit('M:CF-02',two.id,two.answer);assert.equal(result.response.purpose,'REVIEW','The separate paper run has now exposed passage two');
});

test('Separate passages with identical question labels each count once as independent practice',()=>{
  const c=runtime();for(const mid of ['CF-01','CF-02']){c.advance(1000);const q=c.COURSE_CONTENT.questions[mid+'-Q01'],r=c.CourseContent.submit('M:'+mid,q.id,q.answer);assert.ok(r.ok);assert.equal(r.response.purpose,'PRACTICE');}
  assert.equal(c.StudyFlow.metrics().answers,2);
  assert.ok(c.LearningEvidence.same({id:'LEFT',type:'mcq',prompt:'Which is correct?',options:['one','two']},{id:'RIGHT',type:'mcq',prompt:'Which is correct?',options:['one','three']})===false);
});

test('Material exposure retains its original passage when later content revisions change the live material',()=>{
  const c=runtime(),q=c.COURSE_CONTENT.questions['CF-01-Q01'];assert.ok(c.CourseContent.hint('M:CF-01',q.id,3).ok);
  const saved=clone(c.CourseContent.context('M:CF-01').exposureQuestions[q.id]);assert.ok(saved.context);saved.id='OLD-PASSAGE-SNAPSHOT';saved.question_id=saved.id;delete saved.material_id;
  c.COURSE_CONTENT.materials['CF-01'].body='A revised passage with different conditions.';assert.equal(c.LearningEvidence.seen(saved),true);
});

test('Daily answer normalization accepts curly apostrophes and NFKC without relaxing answer rules',()=>{
  const c=runtime(),q={type:'fill',prompt:'Fill the blank.',answer:"can't",answer_rules:{}};
  assert.equal(c.Lesson.gradeAnswer(q,'ＣＡＮ’T').correct,true);assert.equal(c.Lesson.gradeAnswer(q,'can‘t').correct,true);
  q.answer_rules.case_sensitive=true;assert.equal(c.Lesson.gradeAnswer(q,'ＣＡＮ’T').correct,false);assert.equal(c.Lesson.gradeAnswer(q,'ｃａｎ’t').correct,true);
  assert.equal(c.Lesson.gradeAnswer(q,'can’t.').correct,false);q.answer_rules.ignore_terminal_punctuation=true;assert.equal(c.Lesson.gradeAnswer(q,'can’t！').correct,true);
  assert.equal(c.Lesson.gradeAnswer(q,'cannot').correct,false);
});

console.log(passed+' passed; '+failed+' failed');if(failed)process.exitCode=1;
