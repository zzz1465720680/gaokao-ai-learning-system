const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runtime,clone,click}=require('./recovery-dom-runtime.cjs');
const base=JSON.parse(fs.readFileSync(path.join(__dirname,'../content/english_eight_patterns_baseline.json'),'utf8'));
const spec=JSON.parse(fs.readFileSync(path.join(__dirname,'../content/english_eight_patterns_revision.json'),'utf8'));
const tests=[];function test(name,run){tests.push({name,run});}
test('The card, catalog entry and initial teaching all expose the same eight-pattern scope',()=>{
 const c=runtime();c.renderLesson('GRAM-0001');const title=c.CourseContent.lesson('GRAM-0001').title;
 assert.equal(title,c.Engine.kbGet('GRAM-0001').nameCn);assert.ok(title.includes('八类'));assert.ok(c.document.querySelector('.teaching-labels').textContent.includes('5 个完整示例'));
 c.renderLesson('GRAM-0002');assert.ok(c.document.querySelector('.teaching-labels').textContent.includes('2 个完整示例'));c.renderLesson('GRAM-0001');
 assert.equal(c.document.querySelector('[data-teaching-title]').textContent,title);
 assert.equal(c.document.querySelectorAll('.concept-block').length,13);
 const text=c.document.getElementById('view').textContent;
 for(const phrase of ['主谓状','主谓宾状','存现句','课标把V称为谓词','主（系）表记作SP','不是一条“删去某块后永远不合语法”的机械测试'])assert.ok(text.includes(phrase),phrase);
 assert.equal(c.document.querySelector('.course-question'),null);assert.equal(c.Store.get().question_attempts.length,0);
});
test('All five examples preserve the old prefix and every new mapped character, role and note',()=>{
 const c=runtime(),g=c.TeachingUI.guide('GRAM-0001');assert.deepEqual(clone(g.examples.slice(0,2)),base.guide_before.examples);
 c.renderLesson('GRAM-0001');click(c,'02 跟着例题');
 for(const [i,e]of g.examples.entries()){
  const article=c.document.querySelector('.worked-example');assert.equal(article.querySelector('.worked-problem').textContent,e.problem);
  assert.equal(article.querySelectorAll('.worked-steps li').length,e.steps.length);assert.ok(article.textContent.includes(e.answer));
  for(const [j,m]of e.sentence_maps.entries()){
   const figure=article.querySelectorAll('.worked-sentence-map')[j],parts=[...figure.querySelectorAll('.anatomy-part')];
   assert.equal(figure.querySelector('.sentence-map-source').textContent,m.sentence);assert.equal(parts.map(x=>x.querySelector('strong').textContent).join(''),m.sentence);
   for(const [n,p]of m.parts.entries()){assert.ok(parts[n].textContent.includes(p.role));assert.ok(parts[n].textContent.includes(p.note));}
  }
  assert.equal(c.document.querySelector('.course-question'),null);click(c,'还没懂，换个例子');
 }
 assert.equal(c.document.querySelector('.worked-example h3').textContent,g.examples[0].title);assert.equal(c.Store.get().question_attempts.length,0);
});
test('An existing example position, draft and old learning record survive the expanded guide',()=>{
 const c=runtime(),id='K:GRAM-0001',ctx=c.CourseContent.context(id),q=c.CourseContent.questions(id)[0];
 ctx.teaching={stage:'examples',example:1,practiceCount:1,selfCheck:'uncertain',visited:{}};ctx.drafts[q.id]='原来独立写的说明';ctx.history=[{round:0,reflection:'旧记录',responses:{old:{value:'旧答案'}}}];c.Store.get().kbMastery['GRAM-0001']={score:37,source:'historical'};
 c.Store.save(true);const next=runtime({mem:c.mem});next.renderLesson('GRAM-0001');
 assert.equal(next.document.querySelector('.worked-example h3').textContent,base.guide_before.examples[1].title);click(next,'还没懂，换个例子');assert.equal(next.document.querySelector('.worked-example h3').textContent,spec.guide_after.examples[2].title);
 click(next,'我理解了');const saved=next.CourseContent.context(id);assert.equal(saved.drafts[q.id],'原来独立写的说明');assert.deepEqual(clone(saved.history),clone(ctx.history));assert.equal(next.Store.get().kbMastery['GRAM-0001'].score,37);assert.equal(next.Store.get().question_attempts.length,0);
});
function oldDay(locked){const c=runtime(),old=c.CourseContent.lesson('GRAM-0001');Object.keys(old).forEach(k=>delete old[k]);Object.assign(old,clone(base.course_before));c.COURSE_CONTENT.meta=clone(base.course_meta_before);const r=c.Lesson.prepare(9);assert.ok(r.ok,r.reason);r.lesson.content_revision=base.course_meta_before.version;const t=r.lesson.tasks.find(x=>x.source_task_id==='d9-b1-t0');assert.ok(t&&t.readiness!=='BLOCKED');if(locked){t.status='IN_PROGRESS';const st=t.steps.find(x=>x.questions.length);st.drafts={saved:'旧任务草稿'};}c.Store.save(true);return{c,t:clone(t),l:clone(r.lesson)};}
test('Unstarted daily snapshots update to eight patterns while begun tasks retain their original teaching',()=>{
 for(const locked of [false,true]){const old=oldDay(locked),c=runtime({mem:old.c.mem}),r=c.CourseContent.refreshDay(9);assert.ok(r.ok,r.reason);const t=r.lesson.tasks.find(x=>x.source_task_id==='d9-b1-t0');if(locked)assert.deepEqual(clone(t),old.t);else{assert.ok(JSON.stringify(t).includes('八类基本句型'));assert.deepEqual(clone(r.lesson.history.at(-1).snapshot.tasks.find(x=>x.source_task_id==='d9-b1-t0')),old.t);}assert.equal(c.Store.get().question_attempts.length,0);}
});
test('Failed daily update retains the previous lesson and retries without losing its snapshot',()=>{
 const old=oldDay(false),c=runtime({mem:old.c.mem}),before=clone(c.Store.get().lessons['9']);c.failWrites(true);assert.equal(c.CourseContent.refreshDay(9).ok,false);assert.deepEqual(clone(c.Store.get().lessons['9']),before);c.failWrites(false);const r=c.CourseContent.refreshDay(9);assert.ok(r.ok);assert.deepEqual(clone(r.lesson.history.at(-1).snapshot.tasks),before.tasks);
});
test('Missing, empty or malformed example arrays count only the content that can actually display',()=>{
 const c=runtime(),g=c.TeachingUI.guide('GRAM-0001'),original=clone(g.examples);
 for(const value of [undefined,null,[],{},'bad', [null,{}, {problem:' ',answer:'placeholder'}]]){
  g.examples=value;c.renderLesson('GRAM-0001');assert.ok(c.document.querySelector('.teaching-labels').textContent.includes('0 个完整示例'));click(c,'02 跟着例题');assert.equal(c.document.querySelector('.worked-example'),null);assert.ok(c.document.getElementById('view').textContent.includes('本课暂无额外例题'));
 }
 g.examples=[null,{},original[2],{problem:'bad',answer:'bad',steps:'bad'}];c.renderLesson('GRAM-0001');assert.ok(c.document.querySelector('.teaching-labels').textContent.includes('1 个完整示例'));click(c,'02 跟着例题');assert.equal(c.document.querySelector('.worked-example h3').textContent,original[2].title);assert.equal(c.TeachingUI.examples('GRAM-0001').length,1);assert.equal(c.Store.get().question_attempts.length,0);
});
let failures=0;for(const{name,run}of tests){try{run();console.log('PASS '+name);}catch(e){failures++;console.error('FAIL '+name+'\n'+e.stack);}}if(failures)process.exitCode=1;
