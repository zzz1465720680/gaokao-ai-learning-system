/* Actual application DOM + isolated Store; no Windows/WebView2/IndexedDB claim. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {parseHTML}=require('linkedom');
const {makeRuntime,root}=require('./runtime.cjs');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
function runtime(){
 const {ctx:c,mem}=makeRuntime(),{window}=parseHTML('<html><body><main id="view"></main><div id="toast"></div></body></html>');
 c.document=window.document;c.URL=URL;
 c.Pages={today:{render:()=>null},masterplan:{render:()=>null},records:{render:()=>null},settings:{render:()=>null},kb:{render:()=>null}};
 for(const name of ['data/physics','data/math','data/chemistry','data/biology','data/scienceGuides','data/subjectConnections','core/subjects','data/importedPapers','core/papers','data/physicsChecks','core/learning_checks','core/remediation','core/study_flow','ui/dom','ui/reference-panels','ui/pages-courses','ui/pages-library','ui/pages-physics','ui/teaching-diagrams','ui/pages-teaching'])vm.runInContext(fs.readFileSync(path.join(root,'js',name+'.js'),'utf8'),c,{filename:name});
 let sid,id,renderCount=0;
 const view=c.document.querySelector('#view');
 function draw(){renderCount++;view.replaceChildren(sid==='physics'?c.Pages.physicsStudy.render():c.Pages.subjectStudy.render());}
 c.App={rerender:draw,go:()=>view.replaceChildren()};
 function open(s,lesson){sid=s;id=lesson;c.Store.get().ui.activeSubject=s;if(s==='physics')c.Store.get().ui.physicsLesson=id;else {c.Store.get().ui.subjectLessons=c.Store.get().ui.subjectLessons||{};c.Store.get().ui.subjectLessons[s]=id;}draw();return view;}
 const button=text=>{const b=Array.from(view.querySelectorAll('button')).find(b=>b.textContent===text);assert.ok(b,'Missing button: '+text);return b;};
 const click=async text=>{button(text).dispatchEvent(new window.Event('click'));await tick();};
 const toggle=(panel,open)=>{panel.open=open;panel.dispatchEvent(new window.Event('toggle'));};
 return {c,mem,window,view,open,draw,button,click,toggle,renders:()=>renderCount};
}
const tests=[];function test(name,run){tests.push({name,run});}
function json(value){return JSON.parse(JSON.stringify(value));}
test('All 719 science lessons default to concepts and source examples with zero exercise nodes',()=>{
 const r=runtime();let lessons=0;
 for(const api of r.c.SubjectLearning.all())for(const id of api.data.order){r.open(api.subject,id);assert.equal(r.view.querySelectorAll('.physics-question').length,0,id);assert.ok(r.view.textContent.includes('使用前先核对条件'),id);assert.ok(r.view.querySelector('.worked-example'),id);assert.equal(Object.keys(api.context(id).responses).length,0,id);lessons++;}
 assert.equal(lessons,719);
});
test('Nine deep guides expose all 18 complete examples and 116 steps before original examples',async()=>{
 const r=runtime();let steps=0,examples=0;
 for(const id of ['MATH-FUNC-0003','BIO-GENE-0011','PHY-EM-0031','MATH-AG-0014','CHEM-PRIN-0016','CHEM-STRC-0012','CHEM-STRC-0026','BIO-TECH-0007','BIO-TECH-0020']){
  const g=r.c.SCIENCE_GUIDES.guides[id];
  const api=r.c.SubjectLearning.get(g.subject);r.open(g.subject,id);assert.ok(r.view.querySelector('.teaching-diagram'),id);
  for(let i=0;i<g.examples.length;i++){
   const protectedExample=r.view.querySelector('.science-reused-example>details');if(protectedExample){assert.equal(protectedExample.lastElementChild.hidden,true);r.toggle(protectedExample,true);await tick();assert.equal(protectedExample.lastElementChild.hidden,false);}
   const w=r.view.querySelector('.worked-example');assert.equal(w.querySelector('h3').textContent,g.examples[i].title);assert.equal(w.querySelectorAll('.worked-steps>li').length,g.examples[i].steps.length);steps+=g.examples[i].steps.length;examples++;
   assert.ok(w.textContent.includes(g.examples[i].answer));await r.click('换一个完整例子');
  }
  assert.equal(api.examples(id)[g.examples.length].kind,'source');assert.equal(Object.keys(api.context(id).responses).length,0);assert.equal(r.c.Store.get().question_attempts.length,0);
 }
 assert.equal(examples,18);assert.equal(steps,116);
});
test('Empty chemistry worked_examples restores both originals and guards the exact reused question only',async()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('chemistry'),id='CHEM-BASE-0001',qids=api.lesson(id).question_ids;r.open('chemistry',id);
 assert.equal(api.examples(id).length,2);const panel=r.view.querySelector('.science-reused-example details'),body=panel.lastElementChild;
 assert.equal(body.hidden,true);assert.equal(Object.keys(api.context(id).exposures).length,0);r.toggle(panel,true);await tick();assert.equal(body.hidden,false);
 assert.deepEqual(Object.keys(api.context(id).exposures),[qids[0]]);assert.equal(api.context(id).exposureQuestions[qids[0]].prompt,api.data.questions[qids[0]].prompt);
 assert.equal(api.context(id).referenceViews.length,1);assert.equal(Object.keys(api.context(id).responses).length,0);
 r.toggle(panel,false);r.toggle(panel,true);await tick();assert.equal(api.context(id).referenceViews.length,1);
 await r.click('换一个完整例子');assert.equal(Object.keys(api.context(id).exposures).length,1);
 const second=r.view.querySelector('.science-reused-example details');r.toggle(second,true);await tick();assert.deepEqual(Object.keys(api.context(id).exposures).sort(),Array.from(qids).sort());
});
test('All 386 reused chemistry and 168 reused biology source examples map to exact lesson questions',()=>{
 const r=runtime(),counts={};
 for(const api of r.c.SubjectLearning.all()){
  let matched=0;
  for(const id of api.data.order)for(const entry of api.examples(id)){
   if(entry.questionIds.length){if(entry.kind==='source')matched++;for(const qid of entry.questionIds){
    if(entry.kind==='source' || api.question(id,qid))assert.equal(api.question(id,qid).knowledge_id,id);
    else {const q=api.referenceQuestion(id,qid),g=r.c.SCIENCE_GUIDES.guides[id],edge=(g.cross_question_exposures || []).find(e=>e.question_id===qid);assert.ok(edge,'Explicit cross-reference required: '+qid);assert.equal(api.subject,'chemistry');assert.ok(q);assert.equal(q.subject,'chemistry');assert.equal(q.knowledge_id,edge.knowledge_id);}
   }}
   else for(const qid of api.questionIds(id))assert.notEqual(entry.example.answer,api.question(id,qid).answer,'Unprotected reused answer: '+qid);
  }
  counts[api.subject]=matched;
 }
 assert.equal(counts.chemistry,386);assert.equal(counts.biology,168);assert.equal(counts.math,0);assert.equal(counts.physics,0);
});
test('Declared review questions protect different-prompt deep examples and graph recaps until durable save',async()=>{
 for(const [sid,id] of [['chemistry','CHEM-STRC-0012'],['math','MATH-FUNC-0003']]){
  const r=runtime(),api=r.c.SubjectLearning.get(sid),g=r.c.SCIENCE_GUIDES.guides[id],declared=Array.from(g.review_question_ids);r.open(sid,id);
  for(const entry of api.examples(id).filter(x=>x.kind==='guide'))assert.deepEqual(Array.from(entry.questionIds).sort(),declared.slice().sort());
  const support=Array.from(r.view.querySelectorAll('details')).find(x=>x.firstElementChild.textContent.startsWith('展开深讲要点与图解')),example=r.view.querySelector('.science-reused-example>details');
  assert.ok(support);assert.equal(support.lastElementChild.hidden,true);assert.equal(example.lastElementChild.hidden,true);assert.ok(support.contains(r.view.querySelector('.teaching-diagram')));assert.ok(support.textContent.includes(g.recap[0]));assert.equal(Object.keys(api.context(id).exposures).length,0);
  const d=deferred(),flush=r.c.Store.flush;r.c.Store.flush=()=>d.promise;r.toggle(support,true);await tick();assert.equal(support.lastElementChild.hidden,true);assert.deepEqual(Object.keys(api.context(id).exposures).sort(),declared.slice().sort());assert.equal(Object.keys(api.context(id).responses).length,0);d.resolve({ok:true});await tick();assert.equal(support.lastElementChild.hidden,false);assert.equal(example.lastElementChild.hidden,true);
  r.c.Store.flush=flush;r.toggle(example,true);await tick();assert.equal(example.lastElementChild.hidden,false);const views=api.context(id).referenceViews;assert.ok(views.some(v=>v.source==='guide-support:'+id&&v.materialSnapshot.diagram));assert.ok(views.some(v=>v.source==='example:guide:0'&&v.materialSnapshot.example.steps.length));
 }
});
test('Opening a declared deep example alone records all declared original questions as reviewed exposure',async()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('chemistry'),id='CHEM-STRC-0012',declared=Array.from(r.c.SCIENCE_GUIDES.guides[id].review_question_ids);r.open('chemistry',id);const panel=r.view.querySelector('.science-reused-example>details');r.toggle(panel,true);await tick();assert.deepEqual(Object.keys(api.context(id).exposures).sort(),declared.sort());assert.equal(Object.keys(api.context(id).responses).length,0);
 for(const qid of declared)assert.equal(r.c.LearningEvidence.seen({...json(api.question(id,qid)),id:'CLONE:'+qid}),true);
});
test('Invalid declared guide IDs fail closed without inventing question exposure identities',async()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('chemistry'),id='CHEM-STRC-0012';r.c.SCIENCE_GUIDES.guides[id].review_question_ids.push('BIO-CELL-0001-APPLY');r.open('chemistry',id);
 const support=Array.from(r.view.querySelectorAll('details')).find(x=>x.firstElementChild.textContent.startsWith('展开深讲要点与图解')),example=r.view.querySelector('.science-reused-example>details');for(const panel of [support,example]){r.toggle(panel,true);await tick();assert.equal(panel.lastElementChild.hidden,true);assert.equal(panel.open,false);}
 assert.equal(Object.keys(api.context(id).exposures).length,0);assert.equal(api.exposeGuide(id).ok,false);assert.equal(api.exposeExample(id,'guide:0').ok,false);
});
test('Every revised source example retains metadata and shows old prompts or answers inside its guarded demonstration',async()=>{
 const r=runtime();let checked=0;const clarifiedModels=[];
 for(const api of r.c.SubjectLearning.all())for(const card of api.data.cards)for(const original of card.examples||[]){
  if(!original.content_revision&&!original.answer_revision)continue;if(original.content_revision&&['LOGIC-CONDITION-001','PRIN-FIX-001'].includes(original.content_revision.issue_id))clarifiedModels.push(card.id);const entry=api.examples(card.id).find(e=>e.kind==='source'&&e.example.zh===original.zh&&e.example.analysis===original.analysis);assert.ok(entry);assert.deepEqual(json(entry.example.content_revision||null),json(original.content_revision||null));assert.deepEqual(json(entry.example.answer_revision||null),json(original.answer_revision||null));api.setTeaching(card.id,{example:api.examples(card.id).findIndex(x=>x.key===entry.key)});r.open(api.subject,card.id);
  const panel=r.view.querySelector('.science-reused-example>details'),body=panel.lastElementChild,history=body.querySelector('.science-example-revision');assert.ok(history);assert.equal(body.hidden,true);
  if(original.content_revision&&original.content_revision.previous_prompt)assert.ok(history.textContent.includes(original.content_revision.previous_prompt));if(original.answer_revision&&original.answer_revision.previous_answer)assert.ok(history.textContent.includes(original.answer_revision.previous_answer));
  r.toggle(panel,true);await tick();assert.equal(body.hidden,false);const view=api.context(card.id).referenceViews.find(x=>x.source==='example:'+entry.key);assert.ok(view.materialSnapshot.example.content_revision||view.materialSnapshot.example.answer_revision);checked++;
 }
 assert.equal(checked,20);assert.deepEqual(clarifiedModels.sort(),['CHEM-PRIN-0032','MATH-LOGIC-0008']);
});
test('Standalone revised examples save reference snapshots without fabricating question IDs, including failure and retry',async()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('biology'),id='BIO-HOME-0014';r.open('biology',id);const entry=api.examples(id)[0];assert.equal(entry.questionIds.length,0);const panel=r.view.querySelector('.science-reused-example>details'),body=panel.lastElementChild,flush=r.c.Store.flush;r.c.Store.flush=()=>Promise.reject(Error('save aborted'));r.toggle(panel,true);await tick();assert.equal(body.hidden,true);assert.equal(Object.keys(api.context(id).exposures).length,0);r.c.Store.flush=flush;r.toggle(panel,true);await tick();assert.equal(body.hidden,false);assert.equal(Object.keys(api.context(id).exposures).length,0);assert.equal(Object.keys(api.context(id).responses).length,0);assert.equal(api.context(id).referenceViews.length,1);assert.equal(api.context(id).referenceViews[0].questionIds.length,0);assert.ok(api.context(id).referenceViews[0].materialSnapshot.example.content_revision.previous_prompt);
});
test('Guide data changes during pending save block stale diagrams and examples from opening',async()=>{
 for(const target of ['support','example','late-invalid-declaration']){const r=runtime(),api=r.c.SubjectLearning.get('chemistry'),id='CHEM-STRC-0012';r.open('chemistry',id);const panel=target==='support'?Array.from(r.view.querySelectorAll('details')).find(x=>x.firstElementChild.textContent.startsWith('展开深讲要点与图解')):r.view.querySelector('.science-reused-example>details'),d=deferred();r.c.Store.flush=()=>d.promise;r.toggle(panel,true);await tick();if(target==='late-invalid-declaration')r.c.SCIENCE_GUIDES.guides[id].review_question_ids.push('foreign');else r.c.SCIENCE_GUIDES.guides[id].examples[0].answer+=' changed';d.resolve({ok:true});await tick();assert.equal(panel.lastElementChild.hidden,true);assert.equal(panel.open,false);}
});
test('Concept self-review records reading and dates without question answers or objective scores',async()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('math'),id=api.data.order[0];r.open('math',id);
 await r.click('概念我理解了');let c=api.context(id);assert.equal(c.completionSource,'CONCEPT_SELF_REPORT');assert.equal(c.readDone,true);assert.equal(c.conceptReview.value,'understood');assert.equal(c.studyDates.length,1);assert.equal(c.conceptReview.studyDates.length,1);assert.equal(Object.keys(c.responses).length,0);assert.equal(r.c.Store.get().question_attempts.length,0);assert.equal(r.c.StudyFlow.metrics().answers,0);
 const completed=c.completedAt;await r.click('概念还有疑惑');c=api.context(id);assert.equal(c.completedAt,completed);assert.equal(c.conceptReview.history[0].value,'understood');assert.equal(c.dueDate,api.dayKey(1));assert.equal(r.c.Subjects.progress('math',id),'weak');
 await r.click('概念还有疑惑');assert.equal(api.context(id).conceptReview.history.length,1);assert.equal(api.context(id).studyDates.length,1);
});
test('Optional practice starts with one question and restores every old draft and answer',async()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('math'),id=api.data.order[0];r.open('math',id);await r.click('我想练一练（自愿）');assert.equal(r.view.querySelectorAll('.physics-question').length,1);
 await r.click('再展开一道原题');assert.equal(r.view.querySelectorAll('.physics-question').length,2);
 await r.click('回到概念与完整示范');const qs=api.questionIds(id);api.context(id).drafts[qs[4]]='旧草稿';api.context(id).responses[qs[2]]={value:'旧答案',correct:null,review:'again'};
 await r.click('我想练一练（自愿）');assert.equal(r.view.querySelectorAll('.physics-question').length,5);assert.ok(r.view.textContent.includes('旧答案'));assert.equal(r.view.querySelectorAll('textarea')[4].value,'旧草稿');
 await r.click('回到概念与完整示范');assert.equal(r.view.querySelectorAll('.physics-question').length,0);assert.equal(api.context(id).drafts[qs[4]],'旧草稿');assert.equal(api.context(id).responses[qs[2]].value,'旧答案');
});
test('A saved learning position reloads with optional drafts and keeps English records intact',async()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('biology'),id=api.data.order[0],qid=api.questionIds(id)[0];r.c.Store.get().dayLogs.old={note:'old English'};r.open('biology',id);
 await r.click('我想练一练（自愿）');const input=r.view.querySelector('.physics-question textarea');input.value='保留草稿';input.dispatchEvent(new r.window.Event('input'));await r.c.Store.flush();r.c.Store.load();r.draw();
 assert.equal(api.context(id).teaching.stage,'practice');assert.equal(r.view.querySelector('.physics-question textarea').value,'保留草稿');assert.equal(api.context(id).drafts[qid],'保留草稿');assert.equal(r.c.Store.get().dayLogs.old.note,'old English');
});
test('Retry archives the entire old round including teaching, concept review, exposures, old responses and drafts',async()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('chemistry'),id=api.data.order[0],qid=api.questionIds(id)[0];r.open('chemistry',id);
 let panel=r.view.querySelector('.science-reused-example details');r.toggle(panel,true);await tick();api.context(id).responses[qid]={value:'原始书面答复',correct:null,review:'again',extraLegacy:'preserve'};api.context(id).drafts[qid]='未提交补充';api.context(id).extraLegacy={keep:true};
 await r.click('概念还有疑惑');await r.click('我想练一练（自愿）');const previous=json(api.context(id));await r.click('再开一轮复习');const c=api.context(id),archived=c.history[0];delete previous.history;
 assert.deepEqual(json(archived),previous);assert.equal(c.round,2);assert.equal(c.teaching.stage,'reading');assert.equal(c.readDone,false);assert.equal(c.conceptReview,null);assert.equal(Object.keys(c.responses).length,0);assert.equal(Object.keys(c.exposures).length,0);assert.equal(r.view.querySelectorAll('.physics-question').length,0);
 assert.equal(r.c.LearningEvidence.seen(api.data.questions[qid]),true);
});
test('Old contexts with missing fields migrate lazily without rewriting saved answers',()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('physics'),id=api.data.order[0],qid=api.questionIds(id)[0];api.state().contexts[id]={responses:{[qid]:{value:'2026-09-30 old answer',correct:null}},completedAt:'2026-09-30T00:00:00Z'};
 r.c.Store.get().ui.activeSubject='physics';assert.doesNotThrow(()=>r.c.Pages.records.render());r.open('physics',id);const c=api.context(id);assert.equal(c.round,1);assert.equal(c.responses[qid].value,'2026-09-30 old answer');assert.ok(Array.isArray(c.studyDates));assert.ok(c.exposureQuestions);assert.ok(api.retry(id).ok);assert.equal(api.context(id).history[0].responses[qid].value,'2026-09-30 old answer');
});
test('Migrating partial reading fields preserves earlier dates and the existing concept-review history',()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('math'),id=api.data.order[0];api.state().contexts[id]={id,round:1,responses:{},teaching:{example:1,studyDates:['2026-09-29']},conceptReview:{value:'again',at:'2026-09-30T00:00:00Z',studyDates:['2026-09-30'],history:[{value:'understood',at:'2026-09-29T00:00:00Z'}]}};
 assert.deepEqual(json(api.context(id).studyDates),['2026-09-29','2026-09-30']);api.conceptReview(id,'understood');assert.ok(api.context(id).conceptReview.studyDates.includes('2026-09-29'));assert.ok(api.context(id).conceptReview.studyDates.includes('2026-09-30'));assert.equal(api.context(id).conceptReview.history.length,2);assert.equal(api.context(id).teaching.example,1);
});
test('Foreign IDs and substring-only prompt matches never create exposure records',()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('chemistry'),id=api.data.order[0],qid=api.questionIds(id)[0],q=api.data.questions[qid];
 assert.equal(api.expose(id,[api.data.order[1]+'-APPLY-1'],'bad').ok,false);assert.equal(api.mark(id,api.data.order[1]+'-APPLY-1','understood').ok,false);assert.equal(api.review(id,'fake','again').ok,false);
 assert.deepEqual(json(api.exampleQuestions(id,{zh:q.prompt.slice(0,10)})),[]);assert.deepEqual(json(api.exampleQuestions(id,{zh:q.prompt,question_id:'foreign'})),[]);assert.deepEqual(json(api.exampleQuestions(id,{zh:'【原创母题】'+q.prompt})),[qid]);assert.equal(Object.keys(api.context(id).exposures).length,0);
});
test('Question answers and previous revised explanations wait for durable exposure even after a saved doubt',async()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('physics'),id='PHY-WAVE-0001',qid=api.questionIds(id)[0],q=api.data.questions[qid];api.context(id).responses[qid]={value:'我的旧答案',review:'again',correct:null};api.setTeaching(id,{stage:'practice'});r.open('physics',id);
 const answer=Array.from(r.view.querySelectorAll('.physics-question details')).find(x=>x.firstElementChild.textContent==='查看答案与讲解'),body=answer.lastElementChild;
 assert.equal(body.hidden,true);assert.ok(body.textContent.includes(q.answer_revision.previous_answer));const d=deferred();r.c.Store.flush=()=>d.promise;r.toggle(answer,true);await tick();assert.equal(body.hidden,true);assert.ok(api.context(id).exposures[qid]);d.resolve({ok:true,pending:false});await tick();assert.equal(body.hidden,false);
});
test('Repeated reference opens share one write, and closing or navigating prevents stale reveals',async()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('chemistry'),id=api.data.order[0];r.open('chemistry',id);const panel=r.view.querySelector('.science-reused-example details'),body=panel.lastElementChild,d=deferred();let flushes=0;r.c.Store.flush=()=>{flushes++;return d.promise;};
 r.toggle(panel,true);r.toggle(panel,true);r.toggle(panel,true);await tick();assert.equal(flushes,1);assert.equal(body.hidden,true);r.toggle(panel,false);d.resolve({ok:true});await tick();assert.equal(body.hidden,true);
 const d2=deferred();r.c.Store.flush=()=>d2.promise;r.toggle(panel,true);await tick();r.open('chemistry',api.data.order[1]);d2.resolve({ok:true});await tick();assert.equal(body.hidden,true);assert.equal(panel.isConnected,false);
});
test('Content and round changes during a pending reference prevent disclosure',async()=>{
 for(const change of ['content','round','stage','example']){const r=runtime(),api=r.c.SubjectLearning.get('chemistry'),id=api.data.order[0],qid=api.questionIds(id)[0];r.open('chemistry',id);const panel=r.view.querySelector('.science-reused-example details'),body=panel.lastElementChild,d=deferred();r.c.Store.flush=()=>d.promise;r.toggle(panel,true);await tick();if(change==='content')api.data.questions[qid].answer+=' version change';else if(change==='round')api.context(id).round++;else if(change==='stage')api.setTeaching(id,{stage:'practice'});else api.setTeaching(id,{example:1});d.resolve({ok:true});await tick();assert.equal(body.hidden,true);assert.equal(panel.open,false);}
});
test('Recorder failure and rejected or pending storage keep reference bodies hidden, then retry works',async()=>{
 for(const mode of ['record','reject','pending']){const r=runtime(),api=r.c.SubjectLearning.get('chemistry'),id=api.data.order[0];r.open('chemistry',id);const panel=r.view.querySelector('.science-reused-example details'),body=panel.lastElementChild,flush=r.c.Store.flush,write=r.c.localStorage.setItem;
  if(mode==='record')r.c.localStorage.setItem=()=>{throw Error('quota');};if(mode==='reject')r.c.Store.flush=()=>Promise.reject(Error('aborted'));if(mode==='pending')r.c.Store.flush=()=>Promise.resolve({ok:true,pending:true});
  r.toggle(panel,true);await tick();assert.equal(body.hidden,true);assert.equal(panel.open,false);if(mode==='record')assert.equal(Object.keys(api.context(id).exposures).length,0);
  r.c.localStorage.setItem=write;r.c.Store.flush=flush;r.toggle(panel,true);await tick();assert.equal(body.hidden,false);
 }
});
test('Repeated practice and self-review buttons cannot duplicate pending actions or rerender newer navigation',async()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('math'),id=api.data.order[0];r.open('math',id);const d=deferred();r.c.Store.flush=()=>d.promise;const b=r.button('概念我理解了');b.dispatchEvent(new r.window.Event('click'));b.dispatchEvent(new r.window.Event('click'));await tick();assert.equal(api.context(id).conceptReview.history.length,0);assert.equal(b.disabled,true);const count=r.renders();r.open('math',api.data.order[1]);d.resolve({ok:true});await tick();assert.equal(r.renders(),count+1);assert.equal(r.view.querySelector('h2').textContent,api.lesson(api.data.order[1]).title);
});
test('Synchronous save failure rolls back self-review; async retry failure exposes a save-only recovery control',async()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('physics'),id=api.data.order[0];r.open('physics',id);const write=r.c.localStorage.setItem;r.c.localStorage.setItem=()=>{throw Error('quota');};await r.click('概念我理解了');assert.equal(api.context(id).conceptReview,null);assert.equal(api.context(id).completedAt,'');assert.match(r.view.querySelector('.science-save-status').textContent,/未保存完成/);
 r.c.localStorage.setItem=write;await r.click('概念我理解了');const flush=r.c.Store.flush;r.c.Store.flush=()=>Promise.reject(Error('IndexedDB aborted simulation'));await r.click('再开一轮复习');assert.equal(api.context(id).round,2);assert.equal(api.context(id).history.length,1);assert.ok(r.button('重试保存当前记录'));r.c.Store.flush=flush;await r.click('重试保存当前记录');assert.equal(api.context(id).round,2);assert.equal(api.context(id).history.length,1);assert.equal(r.view.querySelectorAll('.physics-question').length,0);
});
test('Old page controls cannot mutate the new round after retry',async()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('math'),id=api.data.order[0];r.open('math',id);await r.click('概念我理解了');const old=r.button('概念还有疑惑'),round=api.context(id).round;await r.click('再开一轮复习');old.dispatchEvent(new r.window.Event('click'));await tick();assert.equal(api.context(id).conceptReview,null);assert.equal(api.conceptReview(id,'again',round).ok,false);assert.equal(api.setTeaching(id,{stage:'practice'},round).ok,false);assert.equal(api.expose(id,[api.questionIds(id)[0]],'old',round).ok,false);
});
test('Later reference revisions preserve first exposure and append a new displayed version without duplicating repeats',()=>{
 const r=runtime(),api=r.c.SubjectLearning.get('chemistry'),id=api.data.order[0],qid=api.questionIds(id)[0];api.expose(id,[qid],'same');const old=api.context(id).exposureQuestions[qid].answer;api.data.questions[qid].answer+=' corrected';api.expose(id,[qid],'same');api.expose(id,[qid],'same');assert.equal(api.context(id).exposureQuestions[qid].answer,old);assert.equal(api.context(id).referenceViews.length,2);assert.equal(api.context(id).referenceViews[1].snapshots[qid].answer,old+' corrected');
});
(async()=>{const results=[];for(const {name,run} of tests){try{await run();results.push({name,passed:true});console.log('PASS '+name);}catch(error){results.push({name,passed:false,error:String(error.stack||error)});console.error('FAIL '+name+'\n'+error.stack);}}
 const report={scope:'Reconstructed application UI in linkedom with real subject learner and Store, injected storage failures; not Windows, browser layout or actual IndexedDB',passed:results.filter(x=>x.passed).length,total:results.length,results};const dir=path.join(root,'docs/recovery');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'science-reading-tests.json'),JSON.stringify(report,null,2)+'\n');if(report.passed!==report.total)process.exitCode=1;
})();
