/* Source revisions reach current explanations; existing evidence is retained. */
const assert=require('node:assert/strict');
const {runtime,click,open,tick,clone}=require('./recovery-dom-runtime.cjs');
let passed=0,failed=0;
async function test(name,fn){try{await fn();console.log('PASS '+name);passed++;}catch(e){console.error('FAIL '+name+'\n'+e.stack);failed++;}}
(async()=>{
await test('Bank adapter carries detached correction provenance to current revision explanations',async()=>{
 const c=runtime(),bank=c.QuestionEngine.byId('Q-GRAM-TENSE-000005'),q=c.CurriculumRuntime.fromBank(bank);
 assert.ok(q.correction_note.includes('left 与 had left'));assert.ok(q.foundation_condition_revisions.length===1);
 q.foundation_condition_revisions[0].reason='local copy';assert.notEqual(bank.foundation_condition_revisions[0].reason,'local copy');
 const old=clone(q);old.version='QB v1.0';old.prompt='When I got to the station, the train ____.';old.explain='Historical explanation retained';
 const r={version:'QB v1.0',value:'B',correct:false,graded:true,attempt_id:'old-rail',at:'2026-09-19'};
 c.Store.get().question_attempts.push({question_id:old.id,...clone(r),snapshot:clone(old)});
 c.Store.get().kbMastery['GRAM-0004']={score:35,source:'old evidence'};
 const preserved=JSON.stringify({attempts:c.Store.get().question_attempts,mastery:c.Store.get().kbMastery});
 const info=c.CourseContent.revisionInfo(old,r);assert.ok(info.note.includes('原题没有确定两个动作先后'));assert.equal(info.acceptsPreviousAnswer,false);
 const node=c.CourseUI.revisionNote(old,r);c.document.getElementById('view').appendChild(node);
 const panel=node.querySelector('details');assert.ok(panel);open(c,panel);await tick();
 assert.ok(node.textContent.includes('原题没有确定两个动作先后'));
 assert.equal(JSON.stringify({attempts:c.Store.get().question_attempts,mastery:c.Store.get().kbMastery}),preserved);
 c.Store.save(true);c.Store.load();assert.equal(JSON.stringify({attempts:c.Store.get().question_attempts,mastery:c.Store.get().kbMastery}),preserved);
});
await test('New source version refreshes only unstarted day tasks; started task links to current teaching',async()=>{
 const c=runtime(),l=c.Lesson.prepare(9).lesson;
 const started=l.tasks.find(t=>t.source_task_id==='d9-b1-t1');assert.ok(started);
 l.content_revision='content-20260920-v1';l.tasks.forEach(t=>t.content_revision='content-20260920-v1');
 started.status='IN_PROGRESS';started.startedAt='2026-09-19';const st=started.steps.find(s=>s.questions.length);assert.ok(st);
 const current=c.CurriculumRuntime.fromBank(c.QuestionEngine.byId('Q-GRAM-SENT-000012'));
 const old=clone(current);old.version='QB v1.0';old.explain='注意句中谓语已是 is，stand 必须降级为非谓语。';delete old.correction_note;delete old.foundation_condition_revisions;delete old.foundation_condition_version;
 st.questions=[old];st.response={[old.id]:{value:'stands',version:'QB v1.0',correct:false,graded:true,at:'2026-09-19'}};st.status='IN_PROGRESS';
 l.cursor={taskId:started.task_id,stepId:st.step_id};const snapshot=JSON.stringify(started);
 c.Store.get().question_attempts.push({question_id:old.id,version:'QB v1.0',correct:false,graded:true,snapshot:clone(old)});
 const evidence=JSON.stringify(c.Store.get().question_attempts),result=c.CourseContent.refreshDay(9);assert.ok(result.ok,result.reason);assert.ok(result.changed>0);
 assert.equal(JSON.stringify(result.lesson.tasks.find(t=>t.task_id===started.task_id)),snapshot);
 assert.equal(JSON.stringify(c.Store.get().question_attempts),evidence);
 assert.ok(result.lesson.tasks.some(t=>t.status==='NOT_STARTED'&&t.content_revision===c.CourseContent.data.meta.version));
 c.__lessonDay=9;c.Store.get().ui.lessonDay=9;c.currentPage='lesson';c.App.rerender();
 const link=[...c.document.querySelectorAll('button')].find(b=>b.textContent.startsWith('查看当前讲解：'));
 assert.ok(link);link.dispatchEvent(new c.Event('click'));assert.equal(c.currentPage,'courseStudy');
 assert.ok(c.CourseContent.lesson('GRAM-0002').formula.includes('宾补'));
 assert.equal(JSON.stringify(c.Store.get().question_attempts),evidence);
});
console.log(JSON.stringify({passed,failed,total:passed+failed}));process.exitCode=failed?1:0;
})();
