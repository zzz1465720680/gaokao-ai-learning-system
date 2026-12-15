/* Actual application scripts with controlled DOM/storage, not Windows/browser QA. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runtime,clone,click}=require('./recovery-dom-runtime.cjs');
const spec=JSON.parse(fs.readFileSync(path.join(__dirname,'../content/knowledge_consistency_revision.json'),'utf8'));
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/knowledge_consistency_baseline.json'),'utf8'));
const future=JSON.parse(fs.readFileSync(path.join(__dirname,'../content/english_future_past_revision.json'),'utf8'));
const tests=[];const test=(name,run)=>tests.push({name,run});
function oldDaily(n,tid,locked){
 const c=runtime();
 for(const old of fixture.course_before){const target=c.CourseContent.lesson(old.id);Object.keys(target).forEach(k=>delete target[k]);Object.assign(target,clone(old));}
 c.COURSE_CONTENT.meta=clone(fixture.course_meta_before);
 const r=c.Lesson.prepare(n);assert.ok(r.ok,r.reason);r.lesson.content_revision=fixture.course_meta_before.version;
 const task=r.lesson.tasks.find(x=>x.source_task_id===tid);assert.ok(task&&task.readiness!=='BLOCKED');
 if(locked){const step=task.steps.find(x=>x.questions.length);step.drafts={[step.questions[0].id||step.questions[0].question_id]:'先保存我的判断'};step.teachingViewedAt='2026-10-01T10:00:00Z';}
 c.Store.get().kbMastery['GRAM-0205']={score:32,source:'historical'};
 c.Store.get().question_attempts.push({question_id:'historical-preserved',at:'2026-09-19',correct:false,snapshot:{prompt:'old independent answer',answer:'old'}});
 c.Store.save(true);return{c,task:clone(task),lesson:clone(r.lesson),evidence:clone({attempts:c.Store.get().question_attempts,mastery:c.Store.get().kbMastery})};
}
test('Seven corrected cards and course sidebars agree before optional practice',()=>{
 const c=runtime();
 for(const s of spec.revisions){c.renderLesson(s.id);const side=c.document.querySelector('.teaching-sidebar');assert.ok(side);assert.equal(c.document.querySelector('.course-question'),null);
  for(const f of s.fields){const later=s.id===future.knowledge_id?future.fields.find(x=>x.field===f.field):null;if(later)assert.deepEqual(later.before,f.after);const expected=later?later.after:f.after;assert.deepEqual(clone(c.Engine.kbGet(s.id)[f.field]),expected);if(['what','why','rules','conditions','formula'].includes(f.field)){const values=Array.isArray(expected)?expected:[expected];for(const text of values)assert.ok(side.textContent.includes(text),s.id+'.'+f.field);}}
 }
});
test('Restored learning objectives follow final rules while all paused cards stay identical',()=>{
 const c=runtime();for(const id of spec.objective_refresh_ids){const e=c.Engine.kbGet(id);const text=e.learning_objectives.join('\n');assert.ok(text.includes(e.conditions[0]));assert.ok(text.includes(e.rules[0]));assert.ok(text.includes(e.mastery));}
 assert.equal(c.Engine.kbGet('GRAM-0205').memory_tips,spec.memory_tip.after);
 assert.ok(!spec.objective_refresh_ids.some(k=>/^(VOC|LISTEN)-/.test(k)));
});
test('Existing unstarted daily lessons adopt corrected wording and retain their old snapshot',()=>{
 const old=oldDaily(10,'d10-b1-t1',false),c=runtime({mem:old.c.mem});const result=c.CourseContent.refreshDay(10);assert.ok(result.ok,result.reason);assert.ok(result.changed>0);
 const current=result.lesson.tasks.find(t=>t.source_task_id==='d10-b1-t1');assert.ok(JSON.stringify(current).includes('until可用于肯定或否定句'));
 const prior=result.lesson.history.at(-1).snapshot.tasks.find(t=>t.source_task_id==='d10-b1-t1');assert.deepEqual(clone(prior),old.task);assert.notEqual(result.lesson.content_revision,old.lesson.content_revision);
 assert.deepEqual(clone({attempts:c.Store.get().question_attempts,mastery:c.Store.get().kbMastery}),old.evidence);
});
test('A started or drafted daily task retains its full snapshot during the content version update',()=>{
 const old=oldDaily(18,'d18-b1-t2',true),c=runtime({mem:old.c.mem});const result=c.CourseContent.refreshDay(18);assert.ok(result.ok,result.reason);
 assert.deepEqual(clone(result.lesson.tasks.find(t=>t.source_task_id==='d18-b1-t2')),old.task);
 assert.deepEqual(clone({attempts:c.Store.get().question_attempts,mastery:c.Store.get().kbMastery}),old.evidence);
});
test('A failed daily refresh rolls back history and task changes and can retry safely',()=>{
 const old=oldDaily(10,'d10-b1-t1',false),c=runtime({mem:old.c.mem});const before=clone(c.Store.get().lessons['10']);c.failWrites(true);
 const failed=c.CourseContent.refreshDay(10);assert.equal(failed.ok,false);assert.deepEqual(clone(c.Store.get().lessons['10']),before);
 c.failWrites(false);const again=c.CourseContent.refreshDay(10);assert.ok(again.ok,again.reason);assert.ok(again.changed>0);
 assert.deepEqual(clone(again.lesson.history.at(-1).snapshot.tasks),before.tasks);
});
test('Seven cards remain read-first and their self-assessment creates no test mastery',()=>{
 const c=runtime();for(const s of spec.revisions){const ctx=c.CourseContent.context('K:'+s.id);ctx.history=[{round:0,note:'old'}];ctx.drafts={saved:'prior draft'};const before=clone({history:ctx.history,drafts:ctx.drafts});c.renderLesson(s.id);click(c,'还有点疑惑');assert.equal(c.CourseContent.context('K:'+s.id).teaching.selfCheck,'uncertain');assert.deepEqual(clone({history:ctx.history,drafts:ctx.drafts}),before);}
 assert.equal(c.Store.get().question_attempts.length,0);assert.equal(Object.keys(c.Store.get().kbMastery).length,0);assert.equal(Object.keys(c.Store.get().masteryEvidence).length,0);
});
let failed=0;for(const {name,run}of tests){try{run();console.log('PASS '+name);}catch(e){failed++;console.error('FAIL '+name+'\n'+e.stack);}}if(failed)process.exitCode=1;
