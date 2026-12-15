/* Scoped concepts/examples/diagrams: controlled DOM and storage, not real devices. */
const assert=require('node:assert/strict');
const {runtime,clone,open,body,tick,deferred}=require('./recovery-dom-runtime.cjs');
const ids=Array.from({length:8},(_,i)=>'CHEM-ORGC-'+String(i+13).padStart(4,'0'));
const tests=[],test=(name,run)=>tests.push({name,run});
const own=(id,n)=>id+'-APPLY-'+n;
function enter(c,id){c.LearningUI.openCourse('chemistry',id);return c.SubjectLearning.get('chemistry');}
function panel(c,a,id,kind,index=0){if(kind==='example'){assert.ok(a.setTeaching(id,{example:index+2},a.context(id).round).ok);c.App.rerender();return c.document.querySelector('.science-reused-example > details');}return [...c.document.querySelectorAll('details')].find(p=>p.firstElementChild.textContent.startsWith(kind==='concept'?'展开深讲概念与条件':'展开图解与完整文字说明'));}
function hidden(p){assert.ok(p);assert.equal(body(p).hidden,true);}
function text(n){if(n.nodeType===3)return n.textContent;if(n.nodeType!==1||n.hidden)return '';if(n.tagName==='DETAILS'&&!n.open)return text(n.firstElementChild);return [...n.childNodes].map(text).join('');}
function targetState(a,id){let t=clone(a.context(id));delete t.exposures;delete t.exposureQuestions;delete t.referenceViews;return t;}
function cleanScores(c){assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);}
function refs(g,kind,index){return kind==='example'?g.example_review_question_ids[index]:kind==='concept'?g.concept_review_question_ids:g.diagram.review_question_ids;}
for(const id of ids)for(const kind of ['concept','diagram','example'])for(const index of kind==='example'?[0,1]:[0])test(id+' '+kind+' '+index+' saves only scoped refs before display',async()=>{
 const c=runtime(),a=enter(c,id),g=c.SCIENCE_GUIDES.guides[id],p=panel(c,a,id,kind,index),d=deferred(),expected=refs(g,kind,index);
 c.Store.flush=()=>d.promise;hidden(p);
 const before=text(c.document.getElementById('view'));
 for(const e of g.examples){assert.ok(!before.includes(e.title));for(const v of e.assumptions)assert.ok(!before.includes(v));}
 for(const v of g.concept_review)assert.ok(!before.includes(v.body));
 open(c,p);await tick();hidden(p);assert.deepEqual(Object.keys(a.context(id).exposures).sort(),[...expected].sort());
 for(const edge of g.cross_question_exposures||[]){if(expected.includes(edge.question_id)){const t=a.context(edge.knowledge_id);assert.equal(t.referenceOnly,true);assert.equal(t.completedAt,'');assert.equal(t.startedAt,undefined);assert.deepEqual(clone(t.studyDates),[]);assert.equal(t.teaching.updatedAt,undefined);assert.equal(t.dueDate,'');assert.equal(c.Subjects.progress('chemistry',edge.knowledge_id,'courses'),'new');assert.equal(t.referenceViews[0].scope,edge.scope);}else assert.equal(a.state().contexts[edge.knowledge_id],undefined);}
 d.resolve({ok:true});await tick();assert.equal(body(p).hidden,false);const visible=body(p).textContent;
 if(kind==='concept'){for(const v of g.concept_review)assert.ok(visible.includes(v.body));}
 if(kind==='example'){for(const v of g.examples[index].steps)assert.ok(visible.includes(v.body));for(const v of g.examples[index].checks)assert.ok(visible.includes(v));}
 if(kind==='diagram'){assert.ok(visible.includes(g.diagram.description));for(const n of g.diagram.nodes)assert.ok(visible.includes(n.detail));const img=body(p).querySelector('img');assert.ok(img);assert.equal(img.getAttribute('src'),g.diagram.visual.asset);img.remove();assert.ok(body(p).textContent.includes(g.diagram.description));}
 cleanScores(c);
});
const id='CHEM-ORGC-0020',target='CHEM-ORGC-0001',targetQ=own(target,2);
for(const kind of ['concept','diagram','example'])test(kind+' failures, retry and repeat remain hidden/idempotent',async()=>{
 for(const failure of ['transaction','flush','pending','throw']){
  const c=runtime(),a=enter(c,id),p=panel(c,a,id,kind,1),before=clone(a.state());
  if(failure==='transaction')c.failWrites(true);else c.Store.flush=async()=>{if(failure==='throw')throw Error('injected');return failure==='pending'?{ok:true,pending:true}:{ok:false};};
  open(c,p);await tick();hidden(p);assert.equal(p.open,false);if(failure==='transaction')assert.deepEqual(clone(a.state()),before);
  c.failWrites(false);c.Store.flush=async()=>({ok:true});open(c,p);await tick();assert.equal(body(p).hidden,false);const exposures=clone(a.context(target).exposures),views=clone(a.context(target).referenceViews);
  for(let i=0;i<2;i++){p.open=false;p.dispatchEvent(new c.Event('toggle'));open(c,p);await tick();assert.equal(body(p).hidden,false);}
  assert.deepEqual(clone(a.context(target).exposures),exposures);assert.deepEqual(clone(a.context(target).referenceViews),views);cleanScores(c);
 }
});
for(const kind of ['concept','diagram','example'])test(kind+' navigation/version/round/question changes prevent stale reveal',async()=>{
 for(const change of ['navigate','guide','round','question']){
  const c=runtime(),a=enter(c,id),p=panel(c,a,id,kind,1),d=deferred();c.Store.flush=()=>d.promise;open(c,p);await tick();hidden(p);
  const old=clone(a.context(target).exposureQuestions[targetQ]);
  if(change==='navigate')enter(c,ids[0]);if(change==='guide')c.SCIENCE_GUIDES.guides[id].scope.push('修订');if(change==='round'){a.conceptReview(id,'understood',1);a.retry(id,1);}if(change==='question')a.question(target,targetQ).answer+='修订';
  d.resolve({ok:true});await tick();hidden(p);assert.equal(p.open,false);assert.deepEqual(clone(a.context(target).exposureQuestions[targetQ]),old);cleanScores(c);
 }
});
test('Concept first contact retains existing target progress, answers, snapshots and old history',async()=>{
 const c=runtime(),a=c.SubjectLearning.get('chemistry'),t=a.context(target),q=a.question(target,targetQ),old=clone(q);old.answer='旧答案';
 Object.assign(t,{round:3,readDone:true,completedAt:'2026-09-01',dueDate:'2026-12-01',studyDates:['2026-09-01'],reflection:'旧笔记',history:[{round:2,ref:'保留'}]});t.teaching.example=1;t.drafts[targetQ]='旧草稿';t.responses[targetQ]={value:'旧答',review:'again',snapshot:old};t.exposures[targetQ]='2026-09-01';t.exposureQuestions[targetQ]=old;
 const before=targetState(a,target);enter(c,id);open(c,panel(c,a,id,'concept'));await tick();assert.deepEqual(targetState(a,target),before);assert.deepEqual(clone(t.exposureQuestions[targetQ]),old);assert.equal(t.exposures[targetQ],'2026-09-01');assert.equal(t.referenceViews[0].snapshots[targetQ].answer,q.answer);
 await c.Store.flush();const n=runtime({mem:c.mem}),b=n.SubjectLearning.get('chemistry');assert.deepEqual(clone(b.state()),clone(a.state()));cleanScores(c);
});
test('Region malformed IDs/owner/subject and missing declarations fail atomically',async()=>{
 for(const change of ['refs','owner','subject','scope','missing','conceptmap','diagrammap','missingdiagrammap','missingconceptmap','missingexamplemap'])for(const kind of ['concept','diagram','example']){
  const c=runtime(),g=c.SCIENCE_GUIDES.guides[id];if(change==='refs')g.concept_review_question_ids.push('bad');if(change==='owner')g.cross_question_exposures[1].knowledge_id=ids[0];if(change==='subject')c.CHEMISTRY_CONTENT.questions[targetQ].subject='physics';if(change==='scope')g.cross_question_exposures[1].scope='invalid';if(change==='missing')delete g.cross_question_exposures;if(change==='conceptmap')g.concept_review_question_ids=null;if(change==='diagrammap')g.diagram.review_question_ids=null;if(change==='missingdiagrammap')delete g.diagram.review_question_ids;if(change==='missingconceptmap')delete g.concept_review_question_ids;if(change==='missingexamplemap')delete g.example_review_question_ids;
  const a=enter(c,id),p=panel(c,a,id,kind,1),before=clone(a.state());open(c,p);await tick();hidden(p);assert.deepEqual(clone(a.state()),before);
 }
});
test('Partial target full answer is not appended to source example or diagram',async()=>{
 const c=runtime(),k='CHEM-ORGC-0019',a=enter(c,k),q=a.question('CHEM-ORGC-0015','CHEM-ORGC-0015-APPLY-1');q.answer+='TARGET_FULL_ANSWER_MARKER';
 for(const kind of ['example','diagram']){const p=panel(c,a,k,kind);open(c,p);await tick();assert.equal(body(p).hidden,false);assert.ok(!body(p).textContent.includes('TARGET_FULL_ANSWER_MARKER'));}
 assert.equal(a.context('CHEM-ORGC-0015').referenceViews[0].scope,'partial-answer');cleanScores(c);
});
test('Explicit empty region refs remain valid material-only events',async()=>{const c=runtime(),a=enter(c,ids[0]),g=c.SCIENCE_GUIDES.guides[ids[0]];g.concept_review_question_ids=[];g.diagram.review_question_ids=[];c.App.rerender();for(const kind of ['concept','diagram']){const p=panel(c,a,ids[0],kind);open(c,p);await tick();assert.equal(body(p).hidden,false);assert.deepEqual(Object.keys(a.context(ids[0]).exposures),[]);}});
test('Eight fixed registries reject URLs, changed IDs and sources',()=>{const c=runtime();for(const id of ids){const v=clone(c.SCIENCE_GUIDES.guides[id].diagram.visual);assert.ok(c.TeachingDiagrams.render(v));for(const key of ['asset','source','knowledge_id'])assert.equal(c.TeachingDiagrams.render({...v,[key]:'https://example.invalid/injected.svg'}),null);}});
(async()=>{let bad=0;for(const t of tests){try{await t.run();console.log('PASS '+t.name);}catch(e){bad++;console.error('FAIL '+t.name+'\n'+e.stack);}}console.log(`${tests.length-bad}/${tests.length} passed`);process.exitCode=bad?1:0;})();
