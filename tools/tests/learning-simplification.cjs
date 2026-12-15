/* Focused controlled-DOM verification. No browser/device or full-suite claim. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runtime,clone,click,open,body,tick,deferred,root}=require('./recovery-dom-runtime.cjs');
const tests=[],report=[];function test(name,run){tests.push({name,run});}
function setup(){const c=runtime();c.Store.get().settings.todayOverride='9';return c;}
function evidence(c){const s=c.Store.get();return clone({attempts:s.question_attempts,evidence:s.masteryEvidence,mastery:s.kbMastery,settlements:s.settlements,taskState:s.taskState});}
function lesson(c){return c.StudyFlow.generate(15,['english'],'normal').plan.items[0];}
function self(c,item,value='understood'){return c.CourseContent.selfCheck('K:'+item.kid,value,item.round);}
function findDetail(c,part){return [...c.document.querySelectorAll('details')].find(x=>x.querySelector('summary')?.textContent.includes(part));}
test('Today opens the current English explanation and self-report completes the agenda without practice',()=>{
 const c=setup(),item=lesson(c),before=evidence(c);assert.equal(item.kind,'english-course');assert.equal(item.kid,c.StudyFlow.englishNext().lesson.id);
 c.StudyUI.run(item);assert.equal(c.currentPage,'courseStudy');assert.equal(c.document.querySelectorAll('.course-question,textarea,fieldset').length,0);
 click(c,'我理解了');assert.ok(c.StudyFlow.done(item));assert.equal(c.Subjects.progress('english',item.kid,'lessons'),'done');assert.equal(c.CourseContent.context('K:'+item.kid).completedAt,'');assert.deepEqual(evidence(c),before);
 assert.equal(c.StudyFlow.metrics().done,1);assert.equal(c.StudyFlow.metrics().total,1);assert.equal(c.StudyFlow.metrics().answers,0);assert.equal(c.StudyFlow.metrics().accuracy,null);
 assert.notEqual(c.StudyFlow.englishNext().lesson.id,item.kid);
});
test('Uncertainty completes learning, stays visible as needs consolidation and never creates a score',()=>{
 const c=setup(),item=lesson(c),before=evidence(c);self(c,item,'uncertain');assert.ok(c.StudyFlow.done(item));assert.equal(c.Subjects.progress('english',item.kid,'lessons'),'weak');assert.deepEqual(evidence(c),before);assert.equal(c.StudyFlow.metrics().taskRate,100);
});
test('Repeated clicks, changed self-assessment, reload and import keep one completion and preserve drafts',()=>{
 const c=setup(),item=lesson(c),key='K:'+item.kid,ctx=c.CourseContent.context(key);ctx.drafts.keep='原草稿';ctx.reflection='原笔记';ctx.teaching={stage:'examples',example:1,visited:{}};
 self(c,item);const first=clone(ctx),at=ctx.teaching.selfCheckedAt;c.advance(60000);assert.ok(self(c,item).already);assert.deepEqual(clone(ctx),first);
 assert.ok(self(c,item,'uncertain').ok);assert.equal(ctx.teaching.selfCheckedAt,at);assert.equal(ctx.teaching.selfCheckHistory.length,1);assert.equal(ctx.drafts.keep,'原草稿');assert.equal(ctx.reflection,'原笔记');
 c.Store.save(true);c.Store.load();assert.equal(c.CourseContent.learningCompletedAt(key,item.round),at);assert.equal(c.Subjects.progress('english',item.kid,'lessons'),'weak');
 const n=setup();assert.equal(n.Store.importJSON(c.Store.exportJSON(),'replace'),true);assert.ok(n.StudyFlow.done(n.StudyFlow.plan().items[0]));assert.equal(n.CourseContent.context(key).drafts.keep,'原草稿');assert.equal(n.StudyFlow.metrics().answers,0);
});
test('Failed writes and stale round callbacks do not claim completion in a different round',()=>{
 const c=setup(),item=lesson(c),key='K:'+item.kid;c.renderLesson(item.kid);const button=[...c.document.querySelectorAll('button')].find(x=>x.textContent==='我理解了');
 c.failWrites(true);assert.equal(self(c,item).ok,false);assert.equal(c.StudyFlow.done(item),false);assert.equal(c.CourseContent.context(key).teaching.selfCheckedAt,undefined);c.failWrites(false);
 c.CourseContent.retry(key);button.dispatchEvent(new c.Event('click'));assert.equal(c.CourseContent.context(key).teaching.selfCheckedAt,undefined);assert.equal(self(c,item).ok,false);
});
test('Optional open output stays ungraded and does not undo the learning completion',()=>{
 const c=setup(),item={kind:'english-course',kid:'GRAM-0017',round:1,subject:'english',minutes:15,id:'english-course:GRAM-0017:1'},s=c.Store.get();c.StudyFlow.generate(15,['english'],'normal');s.studyFlow.days[c.StudyFlow.today()].items=[item];self(c,item);
 const key='K:'+item.kid,q=c.CourseContent.questions(key)[0],before=clone(s.masteryEvidence);assert.equal(c.CourseContent.finish(key).ok,false);assert.ok(c.CourseContent.submit(key,q.id,'My own draft.').ok);assert.equal(c.CourseContent.context(key).responses[q.id].correct,null);assert.equal(c.CourseContent.context(key).responses[q.id].graded,false);
 assert.ok(c.StudyFlow.done(item));assert.equal(c.StudyFlow.metrics().answers,0);assert.deepEqual(clone(s.masteryEvidence),before);
 c.renderLesson(item.kid);click(c,'04 我想练一练');assert.ok(c.document.getElementById('view').textContent.includes('开放题未自动评分'));assert.ok(!c.document.getElementById('view').textContent.includes('待自评或教师评价'));
});
test('Migrating an old started task archives the old agenda and preserves its exact draft and settlement guards',()=>{
 const c=setup(),l=c.Lesson.prepare(9).lesson,t=l.tasks.find(t=>t.steps.some(s=>s.questions.length)),st=t.steps.find(s=>s.questions.length);t.status='IN_PROGRESS';st.drafts={keep:'旧答案草稿'};st.teachingReady=true;const oldTask=clone(t),before=evidence(c);
 const old={id:'english:9:'+t.task_id,kind:'english',subject:'english',day:9,task:t.task_id,minutes:15,title:t.title};c.StudyFlow.state().days[c.StudyFlow.today()]={curriculumVersion:6,budget:15,minutes:15,subjects:['english'],items:[old],revisions:[{at:'old',items:[clone(old)]}]};
 c.App.go('today');const p=c.StudyFlow.plan();assert.equal(p.curriculumVersion,7);assert.ok(p.items.every(x=>x.kind!=='english'));assert.deepEqual(clone(c.Lesson.getTask(9,t.task_id)),oldTask);assert.deepEqual(clone(p.migrationHistory[0].items),[clone(old)]);assert.deepEqual(evidence(c),before);
 assert.ok(findDetail(c,'旧英语任务与作答'));assert.equal(!!findDetail(c,'旧英语任务与作答').open,false);assert.equal(c.Lesson.completeStep(9,t.task_id,st.step_id).ok,false);assert.equal(c.Lesson.completeTask(9,t.task_id).ok,false);
 for(let i=0;i<3;i++){c.App.rerender();c.StudyFlow.generate(15,['english'],'normal');}assert.equal(c.StudyFlow.plan().migrationHistory.length,1);assert.deepEqual(clone(c.Lesson.getTask(9,t.task_id)),oldTask);
 c.Store.save(true);c.Store.load();assert.deepEqual(clone(c.Lesson.getTask(9,t.task_id)),oldTask);
});
test('Historical completed English tasks and prior course rounds remain completed without rewriting them',()=>{
 const c=setup(),l=c.Lesson.prepare(9).lesson,t=l.tasks.find(t=>t.steps.length);t.status='COMPLETED';t.completedAt=new c.Date().toISOString();t.result={evaluation:'LEGACY_RECORDED'};
 const old={id:'old-completed',kind:'english',subject:'english',day:9,task:t.task_id,minutes:15};const before=clone(t);c.StudyFlow.state().days[c.StudyFlow.today()]={curriculumVersion:6,budget:15,minutes:15,subjects:['english'],items:[old]};c.StudyFlow.generate(15,['english'],'normal');assert.ok(c.StudyFlow.done(old));assert.deepEqual(clone(t),before);
 const item={kind:'english-course',kid:'GRAM-0017',round:1};self(c,item);c.CourseContent.retry('K:'+item.kid);assert.ok(c.StudyFlow.done(item));assert.equal(c.CourseContent.context('K:'+item.kid).round,2);
});
test('A later self-report never moves earlier completed practice out of its historical agenda date',()=>{
 const c=setup(),item={kind:'english-course',kid:'GRAM-0017',round:1},key='K:'+item.kid,ctx=c.CourseContent.context(key);ctx.completedAt='2026-09-30T12:00:00Z';assert.ok(c.StudyFlow.done(item,'2026-09-30'));self(c,item);assert.equal(c.CourseContent.learningCompletedAt(key,1),'2026-09-30T12:00:00Z');assert.ok(c.StudyFlow.done(item,'2026-09-30'));assert.equal(ctx.completedAt,'2026-09-30T12:00:00Z');
 c.CourseContent.retry(key);assert.ok(c.StudyFlow.done(item,'2026-09-30'));
});
test('Local calendar dates prevent a late-night self-report from counting as two study days',()=>{
 const prior=process.env.TZ;try{process.env.TZ='Asia/Shanghai';const c=setup();c.advance(5*3600000);const item=lesson(c);self(c,item);assert.equal(c.StudyFlow.today(),'2026-10-02');assert.deepEqual(clone(c.CourseContent.context('K:'+item.kid).teaching.studyDates),['2026-10-02']);assert.equal(c.StudyFlow.metrics().studyDays,1);}finally{if(prior===undefined)delete process.env.TZ;else process.env.TZ=prior;}
});
test('Physics checks never automatically enter today, including old auto-assigned active attempts',()=>{
 const c=setup(),kid='PHY-BASE-0001';c.Physics.conceptReview(kid,'understood');assert.ok(c.PhysicsChecks.due().includes(kid));let p=c.StudyFlow.generate(60,['physics'],'normal').plan;assert.ok(p.items.every(x=>x.kind!=='check'));
 const a=c.PhysicsChecks.start(kid).attempt;a.drafts[a.questions[0].id]='saved draft';p.items.push({kind:'check',id:'check:'+kid+':0',subject:'physics',kid,baseline:0,minutes:5});const before=clone(c.Store.get().physicsChecks);
 assert.ok(c.StudyFlow.plan().items.every(x=>x.kind!=='check'));assert.equal(c.StudyFlow.metrics().total,c.StudyFlow.plan().items.length);p=c.StudyFlow.generate(60,['physics'],'normal').plan;assert.ok(p.items.every(x=>x.kind!=='check'));assert.deepEqual(clone(c.Store.get().physicsChecks),before);
 c.advance(86400000);assert.ok(c.StudyFlow.generate(60,['physics'],'normal').plan.items.every(x=>x.kind!=='check'));assert.deepEqual(clone(c.Store.get().physicsChecks),before);
});
test('Voluntary detection is idempotent, survives replanning/reload and counts only after actual submission',()=>{
 const c=setup(),kid='PHY-BASE-0001';c.Physics.conceptReview(kid,'understood');c.App.go('today');const base=c.StudyFlow.metrics().total;const add=[...c.document.querySelectorAll('button')].find(x=>x.textContent==='自愿加入今天（约5分钟）');assert.ok(add);add.dispatchEvent(new c.Event('click'));
 assert.ok(c.StudyFlow.addCheck(kid).already);let item=c.StudyFlow.plan().items.find(x=>x.kind==='check');assert.equal(item.selected,true);assert.equal(c.StudyFlow.metrics().total,base+1);assert.equal(c.StudyFlow.done(item),false);
 c.StudyFlow.generate(5,['english'],'minimum');assert.ok(c.StudyFlow.plan().items.some(x=>x.id===item.id));c.Store.save(true);c.Store.load();item=c.StudyFlow.plan().items.find(x=>x.kind==='check');assert.ok(item);
 const a=c.PhysicsChecks.start(kid).attempt;for(const q of a.questions)a.drafts[q.id]=String(q.answer_id||q.answer);assert.ok(c.PhysicsChecks.submit(a.id).ok);assert.ok(c.StudyFlow.done(item));assert.equal(c.StudyFlow.metrics().answers,2);assert.equal(c.StudyFlow.metrics().accuracy,100);assert.ok(c.PhysicsChecks.submit(a.id).already);assert.equal(c.StudyFlow.metrics().answers,2);
 c.advance(86400000);assert.ok(c.StudyFlow.generate(60,['physics'],'normal').plan.items.every(x=>x.kind!=='check'));
});
test('English material self-report also stays distinct from listening, practice and historical results',()=>{
 const c=setup(),m=Object.values(c.CourseContent.data.materials).find(x=>x.type==='reading'),key='M:'+m.id,ctx=c.CourseContent.context(key),before=evidence(c);ctx.drafts.keep='材料原草稿';assert.ok(c.CourseContent.selfCheck(key,'read',1).ok);assert.equal(c.Subjects.progress('english',m.id,'materials'),'done');assert.equal(ctx.completedAt,'');assert.equal(ctx.drafts.keep,'材料原草稿');assert.deepEqual(evidence(c),before);assert.equal(c.StudyFlow.metrics().answers,0);
});
test('Reference answers still wait for durable exposure, including failed-save and successful-open paths',async()=>{
 const c=setup(),kid='GRAM-0017',key='K:'+kid,q=c.CourseContent.questions(key)[0];c.renderLesson(kid);click(c,'04 我想练一练');assert.ok(c.CourseContent.submit(key,q.id,'My draft.').ok);const wait=deferred();c.Store.flush=()=>wait.promise;c.App.rerender();let panel=c.document.querySelector('.course-question details');open(c,panel);await tick();assert.equal(body(panel).hidden,true);wait.resolve({ok:false,reason:'injected'});await tick();assert.equal(body(panel).hidden,true);
 c.Store.flush=async()=>({ok:true});open(c,panel);await tick();assert.equal(body(panel).hidden,false);assert.ok(body(panel).textContent.includes(q.answer));assert.equal(c.CourseContent.context(key).responses[q.id].correct,null);
});
(async()=>{for(const t of tests){try{await t.run();report.push({name:t.name,passed:true});console.log('PASS',t.name);}catch(e){report.push({name:t.name,passed:false,error:e.stack});console.error('FAIL',t.name,e.stack);process.exitCode=1;}}
 const out=path.join(root,'docs/reviews/learning-simplification-20261004');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'focused-tests.json'),JSON.stringify({scope:'Controlled DOM and runtime only; no browser, device or full-suite run',passed:report.filter(r=>r.passed).length,total:report.length,results:report},null,2)+'\n');})();
