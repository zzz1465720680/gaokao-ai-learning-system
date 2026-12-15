const assert=require('node:assert/strict');
const {runtime,clone,body,tick,deferred,open}=require('./content-plugin-runtime-harness.cjs');
const id='PHY-EM-0049',target='PHY-EM-0052-practice',phrase='t=0：|q|最大，i=0';
function start(index){const c=runtime(),a=c.SubjectLearning.get('physics'),ctx=a.context(id);ctx.teaching.stage='examples';const e=a.courseExamples(id)[index];ctx.teaching.exampleKey=e.identity;ctx.teaching.example=e.legacyIndex;return {c,a};}
function panel(c){return [...c.document.querySelectorAll('#view details')].find(n=>n.firstElementChild.textContent.startsWith('加载完整推导'));}
function edge(a,index){const view=a.context(id).referenceViews.find(v=>v.source==='example:guide:'+index);assert.ok(view);return (view.crossQuestionExposures||[]).find(e=>e.question_id===target);}
(async()=>{
 for(const index of [0,1]){
  const {c,a}=start(index),hold=deferred();c.Store.flush=()=>hold.promise;c.LearningUI.openCourse('physics',id);await tick();const p=panel(c);assert.equal(body(p).hidden,true);assert.equal(body(p).textContent,'');assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);assert.equal(c.document.querySelector('#view').textContent.includes(phrase),false);
  if(index===0){assert.equal(c.document.querySelector('[data-physics-stage="given"]'),null);assert.equal(c.SCIENCE_GUIDES.guides[id].examples[0].persist_question_preview,true);assert.equal(edge(a,0).scope,'partial-answer');assert.ok(edge(a,0).detail.includes('#stage-question-1'));}else{assert.deepEqual(clone(c.SCIENCE_GUIDES.guides[id].example_cross_question_exposures[1]),[]);assert.equal(edge(a,1),undefined);}
  hold.resolve({ok:true});await tick();assert.equal(body(p).hidden,false);assert.ok(c.document.querySelector('[data-physics-stage="given"]'));assert.ok(c.document.querySelector('[data-physics-stage="solution"]'));assert.equal(c.document.querySelectorAll('.worked-steps > li').length,8);
  if(index===0){const targetCtx=a.state().contexts['PHY-EM-0052'];assert.equal(targetCtx.referenceOnly,true);assert.equal(targetCtx.startedAt,undefined);assert.equal(targetCtx.referenceViews.find(v=>v.questionIds.includes(target)).scope,'partial-answer');}
  const saved=clone(a.state());c.App.rerender();await tick();assert.deepEqual(clone(a.state()),saved);const reload=runtime({mem:c.mem});assert.deepEqual(clone(reload.SubjectLearning.get('physics').state()),saved);assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
 }
 for(const mode of ['transaction','failed','pending','rejected']){
  const {c,a}=start(0);if(mode==='transaction')c.failWrites(true);else c.Store.flush=async()=>{if(mode==='rejected')throw Error('controlled');return mode==='pending'?{ok:true,pending:true}:{ok:false};};c.LearningUI.openCourse('physics',id);await tick();assert.equal(body(panel(c)).hidden,true);assert.equal(c.document.querySelector('[data-physics-stage="given"]'),null);assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);assert.equal(c.document.querySelector('#view').textContent.includes(phrase),false);if(mode==='transaction')assert.equal(a.context(id).referenceViews.length,0);
  c.failWrites(false);c.Store.flush=async()=>({ok:true});open(c,panel(c));await tick();assert.equal(body(panel(c)).hidden,false);assert.ok(c.document.querySelector('[data-physics-stage="given"]'));assert.equal(edge(a,0).scope,'partial-answer');assert.ok(edge(a,0).detail.includes('#stage-question-1'));
 }
 console.log('PASS EM49 example1 given-stage partial to EM52 practice, example2 unaffected; question/solution/alt hidden until save, four failure retries, durable reload and reference-only target; no attempts/mastery.');
})().catch(e=>{console.error(e);process.exit(1);});
