/* 旧示范与资料映射用迁移前课程复现，课程目录与新题门禁使用当前完整数据。 */
const assert = require('node:assert/strict');
const {runtime: currentRuntime, legacyRuntime: runtime, click, open, body, tick, deferred, clone} = require('./recovery-dom-runtime.cjs');
const { assertFirstLesson } = require('./course-page-checks.cjs');
const tests=[]; const test=(name,run)=>tests.push({name,run});
const view=c=>c.document.querySelector('#view');
const savedFields=c=>clone({round:c.round,readDone:c.readDone,drafts:c.drafts,responses:c.responses,reflection:c.reflection,completedAt:c.completedAt,dueDate:c.dueDate,history:c.history,conceptReview:c.conceptReview,completionSource:c.completionSource});
const evidence=c=>clone({attempts:c.Store.get().question_attempts,mastery:c.Store.get().masteryEvidence,checks:c.Store.get().physicsChecks,papers:c.Store.get().papers,settlements:c.Store.get().settlements});
const findPanel=(c,label)=>[...view(c).querySelectorAll('details')].find(p=>p.firstElementChild.textContent.startsWith(label));
async function settle(){await tick();await tick();}
function completeReview(c){const choice=view(c).querySelector('.science-self-review input[value="understood"]');assert.ok(choice);choice.checked=true;choice.dispatchEvent(new c.Event('change'));click(c,'完成本次复习');}
function seed(c,sid,id){const a=c.SubjectLearning.get(sid),s=a.context(id),q=a.questionIds(id);Object.assign(s,{round:3,reflection:'原本笔记',completedAt:'2026-09-29T01:00:00Z',dueDate:'2026-10-01',completionSource:'SELF_REPORT',readDone:true});s.drafts[q[1]||q[0]]='保留草稿';s.responses[q[0]]={value:'原答案',review:'again',correct:null,snapshot:clone(a.question(id,q[0]))};s.history=[{round:1,completedAt:'2026-09-01T00:00:00Z',responses:{old:{value:'旧轮次答案'}},drafts:{old:'旧草稿'},reflection:'旧笔记',exposures:{old:'旧接触'}}];return {a,s};}
for(const sid of ['physics','math','chemistry','biology'])test(sid+' Today/catalog/path/quick-card resume one course without resetting completed work',async()=>{
 const c=runtime(),a=c.SubjectLearning.get(sid),id=a.data.order[0],{s}=seed(c,sid,id),before=savedFields(s),oldEvidence=evidence(c);s.teaching.stage='practice';
 const item={kind:sid==='physics'?'physics':'subject',subject:sid,kid:id,round:4};c.StudyUI.run(item);await settle();assert.deepEqual(savedFields(a.context(id)),before);assert.equal(a.context(id).round,3);assert.equal(view(c).querySelectorAll('.physics-question').length,2);assert.ok(view(c).textContent.includes('原答案'));assert.ok([...view(c).querySelectorAll('textarea')].some(n=>n.value==='保留草稿'));
 const route=c.currentPage;c.LearningUI.openCourse(sid,id);await settle();assert.equal(c.currentPage,route);assert.deepEqual(savedFields(a.context(id)),before);
 c.App.go('masterplan');const row=[...view(c).querySelectorAll('.path-lessons li')].find(n=>n.textContent.includes(a.lesson(id).title));row.querySelector('button').dispatchEvent(new c.Event('click'));await settle();assert.equal(c.currentPage,route);assert.deepEqual(savedFields(a.context(id)),before);
 c.LearningUI.openCard(sid,id);click(c,'学习这一课');await settle();assert.equal(c.currentPage,route);assert.deepEqual(savedFields(a.context(id)),before);assert.deepEqual(evidence(c),oldEvidence);
});
test('按当前完整目录逐课检查首学。统一课必须答题，旧课保留三段与自愿练习', async () => {
  const totals = { legacy: 0, unified: 0 };
  for (const sid of ['physics', 'math', 'chemistry', 'biology', 'chinese']) {
    const c = currentRuntime(), api = c.SubjectLearning.get(sid);
    assert.ok(api.data.order.length > 0, sid);
    for (const id of api.data.order) {
      c.LearningUI.openCourse(sid, id);
      if (c.Subjects.isUnifiedV3(sid, id)) {
        assertFirstLesson(c, sid, id);
        totals.unified++;
      } else {
        assert.deepEqual([...view(c).querySelectorAll('.science-mode button')].map(n => n.textContent), ['01 讲明白', '02 看怎么用', '03 自己做'], id);
        assert.equal(view(c).querySelectorAll('.physics-question,.worked-example').length, 0, id);
        const what = c.Subjects.card(sid, id).what;
        // 部分旧课在接触记录落盘后才插入课文。
        if (!view(c).textContent.includes(what)) await settle();
        assert.ok(view(c).textContent.includes(what), id + ' 缺少知识点原文');
        assert.equal(api.context(id).teaching.stage, 'reading', id);
        totals.legacy++;
      }
    }
    assert.equal(c.Store.get().question_attempts.length, 0, sid);
  }
  assert.ok(totals.legacy && totals.unified);
  console.log('逐课检查', totals);
});
test('All legacy numeric science selections resolve the same exact problem after deduplication',()=>{
 const c=runtime();let total=0,removed=0;
 for(const a of c.SubjectLearning.all())for(const id of a.data.order){const raw=a.examples(id),before=clone(raw),rows=a.courseExamples(id);removed+=raw.length-rows.length;assert.equal(new Set(rows.map(e=>e.identity)).size,rows.length);
  for(let index=0;index<raw.length;index++){const s=a.context(id);s.teaching.example=index;delete s.teaching.exampleKey;const selected=a.selectedExample(id);assert.ok(selected.originals.some(e=>e.key===raw[index].key));assert.equal(s.teaching.example,index);assert.equal(s.teaching.exampleKey,undefined);total++;}
  assert.deepEqual(clone(a.examples(id)),before);
 }assert.ok(total>1500);assert.ok(removed>300);
});
test('Stable identity survives ordering changes and retains numeric compatibility for old clients',()=>{
 const c=runtime(),a=c.SubjectLearning.get('math'),id='MATH-GEO-0001',second=a.courseExamples(id)[1];assert.equal(a.setTeaching(id,{stage:'examples',exampleKey:second.identity},1).ok,true);assert.equal(a.examples(id)[a.context(id).teaching.example].example.problem,second.example.problem);
 c.SCIENCE_GUIDES.guides[id].source_examples_first=false;assert.equal(a.selectedExample(id).identity,second.identity);assert.equal(a.setTeaching(id,{example:0},1).ok,true);assert.equal(a.selectedExample(id).example.problem,a.examples(id)[0].example.problem);
 assert.equal(a.setTeaching(id,{exampleKey:'invalid'},1).ok,false);assert.equal(a.setTeaching(id,{stage:'examples'},2).ok,false);
});
test('Known spatial figure is visible before save; solutions and steps are absent until durable',async()=>{
 const c=runtime(),a=c.SubjectLearning.get('math'),id='MATH-GEO-0001';a.context(id).teaching.stage='examples';const d=deferred();c.Store.flush=()=>d.promise;c.LearningUI.openCourse('math',id);await tick();assert.equal(view(c).querySelectorAll('[data-solid-stage=given]').length,1);assert.equal(view(c).querySelectorAll('[data-solid-stage=solution],.worked-steps,.worked-example').length,0);const panel=view(c).querySelector('.course-reference-inline');assert.equal(body(panel).hidden,true);d.resolve({ok:true});await settle();assert.equal(body(panel).hidden,false);assert.equal(view(c).querySelectorAll('.worked-example').length,1);assert.equal(view(c).querySelectorAll('[data-solid-stage=solution]').length,1);assert.equal(view(c).querySelectorAll('.science-example-tabs button').length,2);const article=view(c).querySelector('.worked-example');assert.ok([...article.children].indexOf(article.querySelector('.worked-steps'))<[...article.children].indexOf(article.querySelector('.worked-construction')));assert.ok(a.context(id).referenceViews.some(v=>v.source==='example:guide:0'));assert.ok(a.context(id).referenceViews.some(v=>v.source==='example:source:0'));
});
test('Physics known-condition figures remain visible while reference persistence is pending',async()=>{
 const c=runtime(),a=c.SubjectLearning.get('physics'),id='PHY-MECH-0002';a.context(id).teaching.stage='examples';const d=deferred();c.Store.flush=()=>d.promise;c.LearningUI.openCourse('physics',id);await tick();assert.ok(view(c).querySelector('[data-physics-stage="given"]'));assert.equal(view(c).querySelectorAll('.worked-example').length,0);d.resolve({ok:true});await settle();assert.ok(view(c).querySelector('.worked-example'));
});
for(const mode of ['write','flush','reject','pending'])test('Automatic reference display fails closed on '+mode+' and can retry',async()=>{
 const c=runtime(),a=c.SubjectLearning.get('math'),id='MATH-GEO-0001';a.context(id).teaching.stage='examples';const flush=c.Store.flush;if(mode==='write')c.failWrites(true);else c.Store.flush=()=>mode==='reject'?Promise.reject(new Error('forced failure')):Promise.resolve(mode==='pending'?{ok:true,pending:true}:{ok:false});c.LearningUI.openCourse('math',id);await settle();const panel=view(c).querySelector('.course-reference-inline');assert.equal(view(c).querySelectorAll('.worked-example,.worked-steps,[data-solid-stage=solution]').length,0);assert.equal(panel.open,false);assert.equal(body(panel).hidden,true);c.failWrites(false);c.Store.flush=flush;open(c,panel);await settle();assert.ok(view(c).querySelector('.worked-example'));
});
for(const change of ['route','round','example','content'])test('Pending automatic reference invalidates on '+change,async()=>{
 const c=runtime(),a=c.SubjectLearning.get('math'),id='MATH-GEO-0001';a.context(id).teaching.stage='examples';const d=deferred();c.Store.flush=()=>d.promise;c.LearningUI.openCourse('math',id);await tick();const panel=view(c).querySelector('.course-reference-inline');if(change==='route')c.App.go('courses');if(change==='round')a.context(id).round++;if(change==='example')a.context(id).teaching.example=1;if(change==='content')c.SCIENCE_GUIDES.guides[id].examples[0].answer+=' updated';d.resolve({ok:true});await settle();assert.equal(panel.querySelectorAll('.worked-example').length,0);assert.equal(body(panel).hidden,true);
});
test('Concept and diagram default prose stays absent during failed save, including scope and solution galleries',async()=>{
 const c=runtime(),id='MATH-GEO-0001',g=c.SCIENCE_GUIDES.guides[id];c.failWrites(true);c.LearningUI.openCourse('math',id);await settle();assert.equal(view(c).querySelectorAll('.science-deep-support .teaching-diagram,[data-solid-stage=solution]').length,0);assert.ok(!view(c).textContent.includes(g.diagram.nodes[0].detail));for(const panel of view(c).querySelectorAll('.course-reference-inline'))assert.equal(body(panel).hidden,true);
});
test('Invalid scoped declarations never insert guide concepts or examples',async()=>{
 const c=runtime(),a=c.SubjectLearning.get('math'),id='MATH-GEO-0001';c.SCIENCE_GUIDES.guides[id].review_question_ids.push('INVALID');c.LearningUI.openCourse('math',id);await settle();assert.equal(view(c).querySelectorAll('.science-deep-support .teaching-diagram').length,0);a.context(id).teaching.stage='examples';c.App.rerender();await settle();assert.equal(view(c).querySelectorAll('.worked-example').length,0);assert.equal(Object.keys(a.context(id).exposures).length,0);
});
test('旧题提交前不显示答案，已保存的自评答案按需展开', async () => {
  const c = runtime(), a = c.SubjectLearning.get('math'), id = 'MATH-GEO-0001', ctx = a.context(id);
  ctx.teaching.stage = 'practice';
  c.LearningUI.openCourse('math', id); await settle();
  const question = view(c).querySelector('.physics-question');
  assert.ok(question.querySelector('textarea'));
  assert.equal(question.querySelectorAll('.worked-steps,.study-details').length, 0);
  assert.deepEqual(Object.keys(ctx.responses), []);
  const qid = question.getAttribute('data-question-id');
  ctx.responses[qid] = { value: '纸面已作答', at: new c.Date().toISOString() };
  c.App.rerender();
  const answer = findPanel(c, '查看答案与讲解');
  assert.ok(answer && !answer.open);
  assert.equal(body(answer).textContent, '');
  assert.deepEqual(Object.keys(ctx.exposures), []);
  open(c, answer); await settle();
  assert.ok(body(answer).textContent);
  assert.ok(ctx.exposures[qid]);
});
test('统一课的逐级提示与完整解答分离，点提示不代替作答', async () => {
  const c = currentRuntime(), a = c.SubjectLearning.get('math'), id = 'MATH-ALG-0001';
  c.LearningUI.openCourse('math', id); await settle();
  const prompt = view(c).querySelector('.q-hint-trigger');
  assert.ok(prompt);
  const card = prompt.closest('[data-question-id]'), qid = card.getAttribute('data-question-id');
  const panel = card.querySelector('.q-hint-panel');
  assert.ok(panel.hidden);
  assert.equal(panel.textContent, '');
  const before = evidence(c);
  prompt.click();
  assert.equal(panel.hidden, false);
  assert.equal(panel.querySelectorAll('.q-hint-item').length, 1);
  assert.equal(a.getQuestionHelp(id, qid), 1);
  assert.equal(card.querySelectorAll('.worked-steps,.is-submitted').length, 0);
  assert.equal(Object.keys(a.context(id).responses).length, 0);
  assert.deepEqual(evidence(c), before);
});
test('Self-check and explicit review archive current round only on request; Today marks planned round accurately',async()=>{
 const c=runtime(),a=c.SubjectLearning.get('math'),id='MATH-LOGIC-0001',{s}=seed(c,'math',id),before=savedFields(s);s.teaching.stage='examples';const item={kind:'subject',subject:'math',kid:id,round:4};c.StudyUI.run(item);await settle();assert.equal(c.StudyFlow.done(item),false);assert.deepEqual(savedFields(a.context(id)),before);click(c,'开始本次复习');await settle();assert.equal(a.context(id).round,4);const archived=Object.assign({},before);delete archived.history;assert.deepEqual(savedFields(a.context(id).history.at(-1)),archived);assert.deepEqual(clone(a.context(id).history.slice(0,-1)),before.history);assert.equal(c.StudyFlow.done(item),false);click(c,'02 看怎么用');await settle();completeReview(c);await settle();assert.equal(c.StudyFlow.done(item),true);assert.equal(c.StudyFlow.metrics().answers,0);
});
test('Opened due task survives a smaller replan and settles only after its explicit new review round',async()=>{
 const c=runtime(),a=c.SubjectLearning.get('math'),id='MATH-LOGIC-0001';seed(c,'math',id);const made=c.StudyFlow.generate(30,['math'],'normal');assert.equal(made.ok,true);const item=made.plan.items.find(x=>x.kid===id&&x.round===4);assert.ok(item);const before=savedFields(a.context(id));c.StudyUI.run(item);await settle();assert.ok(item.openedAt);assert.equal(c.StudyFlow.started(item),true);assert.equal(c.StudyFlow.done(item),false);assert.deepEqual(savedFields(a.context(id)),before);const smaller=c.StudyFlow.generate(5,['math'],'normal');assert.ok(smaller.plan.items.some(x=>x.id===item.id));assert.equal(c.StudyFlow.metrics().done,0);click(c,'开始本次复习');await settle();assert.equal(a.context(id).round,4);assert.equal(c.StudyFlow.started(item),true);assert.equal(c.StudyFlow.done(item),false);click(c,'02 看怎么用');await settle();completeReview(c);await settle();assert.equal(c.StudyFlow.done(item),true);assert.ok(a.context(id).dueDate>c.StudyFlow.today());assert.equal(a.due().some(x=>x.id===id),false);
});
test('English Today, course directory and path share the same saved lesson round even after changing subjects',async()=>{
 const c=runtime(),id='GRAM-0001',ctx=c.CourseContent.context('K:'+id);ctx.teaching={stage:'practice',example:1,practiceCount:2,updatedAt:'2026-10-01T01:00:00Z'};ctx.reflection='英语原笔记';const snapshot=clone(ctx);c.Subjects.select('math');c.StudyUI.run({kind:'english-course',subject:'english',kid:id,round:1});await settle();assert.equal(c.Subjects.active(),'english');assert.equal(c.Store.get().ui.contentContext,'K:'+id);assert.deepEqual(clone(c.CourseContent.context('K:'+id)),snapshot);c.LearningUI.openCourse('english',id);assert.deepEqual(clone(c.CourseContent.context('K:'+id)),snapshot);c.App.go('masterplan');click(c,'开始或继续本课');assert.equal(c.Store.get().ui.contentContext,'K:'+id);assert.deepEqual(clone(c.CourseContent.context('K:'+id)),snapshot);
});
test('Updated teaching does not modify legacy English tasks, answers, paused history or settlement',async()=>{
 const c=runtime();c.Lesson.prepare(9);c.Lesson.startLesson(9);const state=c.Store.get(),task=c.Lesson.getLesson(9).tasks[0];task.status='IN_PROGRESS';task.steps[0].drafts={legacy:'历史草稿'};state.settlements={old:{value:'留存结算'}};const before=clone({lessons:state.lessons,taskState:state.taskState,settlements:state.settlements});c.StudyUI.run({kind:'english-course',subject:'english',kid:'GRAM-0001',round:1});await settle();assert.deepEqual(clone({lessons:state.lessons,taskState:state.taskState,settlements:state.settlements}),before);c.Store.save(true);
  // 旧任务从原始课程存档取回，不能把它重新放进今天的排程。
  const restored = runtime({ mem: c.mem });
  assert.deepEqual(clone(restored.Lesson.getTask(9, task.task_id)), clone(task));
  assert.ok(restored.StudyFlow.generate(60, ['english'], 'normal').plan.items.every(row => row.kind !== 'english'));
});
test('Merged source examples retain original correction wording and linked answer revisions behind the save gate',async()=>{
 for(const [sid,id] of [['math','MATH-LOGIC-0008'],['chemistry','CHEM-EXPT-0015']]){
  const c=runtime(),a=c.SubjectLearning.get(sid),entry=a.courseExamples(id).find(e=>e.key==='guide:0');a.setTeaching(id,{stage:'examples',exampleKey:entry.identity},1);const d=deferred();c.Store.flush=()=>d.promise;c.LearningUI.openCourse(sid,id);await tick();assert.equal(view(c).querySelectorAll('.science-example-revision,.science-revision').length,0);d.resolve({ok:true});await settle();
  if(sid==='math'){const source=entry.originals.find(e=>e.kind==='source');assert.ok(view(c).textContent.includes(source.example.content_revision.previous_prompt));assert.ok(view(c).textContent.includes(source.example.content_revision.reason));}
  else {const q=entry.questionIds.map(qid=>a.referenceQuestion(id,qid)).find(q=>q&&q.answer_revision);assert.ok(q);assert.ok(view(c).textContent.includes(q.answer_revision.reason));assert.ok(view(c).textContent.includes(q.answer_revision.previous_answer));}
 }
});
test('Cross-lesson partial references retain their declared scope and never render a linked full answer',async()=>{
 const c=runtime(),a=c.SubjectLearning.get('physics'),id='PHY-BASE-0004',target='PHY-EM-0020',qid=target+'-check';const entry=a.courseExamples(id).find(e=>e.key==='guide:0');a.setTeaching(id,{stage:'examples',exampleKey:entry.identity},1);c.LearningUI.openCourse('physics',id);await settle();assert.ok(view(c).querySelector('.worked-example'));assert.ok(!view(c).textContent.includes(a.question(target,qid).answer));const contacts=a.context(target).referenceViews.filter(v=>v.sourceLesson===id&&v.questionIds.includes(qid));assert.ok(contacts.length);assert.ok(contacts.every(v=>v.scope==='partial-answer'));assert.equal(a.context(target).completedAt,'');
});
test('Failed due-task open rolls back its visit marker without changing the completed course',()=>{
 const c=runtime(),a=c.SubjectLearning.get('math'),id='MATH-LOGIC-0001';seed(c,'math',id);const plan=c.StudyFlow.generate(30,['math'],'normal').plan,item=plan.items.find(x=>x.kid===id&&x.round===4),before=savedFields(a.context(id));c.failWrites(true);const result=c.StudyFlow.noteCourseOpen(item);assert.equal(result.ok,false);assert.ok(!c.StudyFlow.plan().items.find(x=>x.id===item.id).openedAt);assert.deepEqual(savedFields(a.context(id)),before);
});
test('Accepted GEO18 and physics12 examples retain every authored step and registered given figure after stage merge',async()=>{
 const c=runtime(),ids=Array.from({length:18},(_,i)=>'MATH-GEO-'+String(i+1).padStart(4,'0')).concat(Array.from({length:5},(_,i)=>'PHY-BASE-'+String(i+1).padStart(4,'0')),[1,2,3,5,6,7,8].map(i=>'PHY-MECH-'+String(i).padStart(4,'0')));let examples=0;
 for(const id of ids){const sid=id.startsWith('MATH')?'math':'physics',a=c.SubjectLearning.get(sid),g=c.SCIENCE_GUIDES.guides[id];assert.ok(g,id);a.context(id).teaching.stage='concepts';c.LearningUI.openCourse(sid,id);await settle();for(const part of g.concept_review || [])assert.ok(view(c).textContent.includes(part.body),id+' full concept');
  for(const ex of g.examples){const entry=a.courseExamples(id).find(e=>e.example.problem===ex.problem);assert.ok(entry,id);a.setTeaching(id,{stage:'examples',exampleKey:entry.identity},1);c.LearningUI.openCourse(sid,id);await settle();assert.equal(view(c).querySelectorAll('.worked-example').length,1,id);assert.equal(view(c).querySelectorAll('.worked-steps>li').length,ex.steps.length,id);const rendered = view(c).querySelectorAll('.worked-steps>li');
   for (const [i,step] of ex.steps.entries()) {
     // 展示层在长句间插入换行。逐步比对，保留公式、标点与顺序。
     assert.ok(rendered[i].textContent.replace(/\r?\n/g,'').includes(step.body.replace(/\r?\n/g,'')), id + ' 第 ' + (i+1) + ' 步');
   }
   const given=(sid==='math'?c.SolidGeometryDiagrams:c.PhysicsKinematicsDiagrams).preview(ex);if(given)assert.ok(view(c).querySelector(sid==='math'?'[data-solid-stage=given]':'[data-physics-stage=given]'),id+' given figure');examples++;}
 }assert.equal(examples,60);assert.equal(c.Store.get().question_attempts.length,0);
});
test('Round, stable selection, notes, drafts, answers, exposures and due dates survive Store reload',async()=>{
 const c=runtime(),a=c.SubjectLearning.get('math'),id='MATH-GEO-0001';seed(c,'math',id);a.setTeaching(id,{stage:'examples',exampleKey:a.courseExamples(id)[1].identity},3);c.LearningUI.openCourse('math',id);await settle();const before=clone(a.context(id));await c.Store.flush();const reload=runtime({mem:c.mem});assert.deepEqual(clone(reload.SubjectLearning.get('math').context(id)),before);const imported=runtime();assert.equal(imported.Store.importJSON(c.Store.exportJSON(),'replace'),true);assert.deepEqual(clone(imported.SubjectLearning.get('math').context(id)),before);
});
(async()=>{let passed=0;for(const t of tests){try{await t.run();passed++;console.log('PASS '+t.name);}catch(e){console.error('FAIL '+t.name+'\n'+e.stack);}}console.log(JSON.stringify({passed,total:tests.length,scope:'actual scripts in controlled DOM; no native browser, layout, IndexedDB or device claim'}));if(passed!==tests.length)process.exitCode=1;})();
