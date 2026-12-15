const assert=require('node:assert/strict');
const {runtime,clone,body,tick,deferred,open}=require('./content-plugin-runtime-harness.cjs');
const cases=[['PHY-EM-0044','同有效值不保证任意波形峰值相同'],['PHY-EM-0046','同侧P与U配套，别用低压负载U']];
function start(id,index){const c=runtime(),a=c.SubjectLearning.get('physics'),ctx=a.context(id);ctx.teaching.stage='examples';const e=a.courseExamples(id)[index];ctx.teaching.exampleKey=e.identity;ctx.teaching.example=e.legacyIndex;return {c,a};}
function panel(c){return [...c.document.querySelectorAll('#view details')].find(n=>n.firstElementChild.textContent.startsWith('加载完整推导'));}
function receipt(a,id,index){return a.context(id).referenceViews.find(v=>v.source==='example:guide:'+index).sameQuestionExposures.find(e=>e.question_id===id+'-check');}
(async()=>{
 for(const [id,phrase] of cases){
  for(const index of [0,1]){
   const {c,a}=start(id,index),hold=deferred();c.Store.flush=()=>hold.promise;c.LearningUI.openCourse('physics',id);await tick();const p=panel(c);assert.equal(body(p).hidden,true);assert.equal(body(p).textContent,'');assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);assert.equal(c.document.querySelector('#view').textContent.includes(phrase),false);
   const edge=receipt(a,id,index);assert.ok(edge);assert.equal(edge.scope,index===1?'core-answer':'partial-answer');assert.equal(edge.detail.includes('#stage-conclusion-2'),index===1);
   hold.resolve({ok:true});await tick();assert.equal(body(p).hidden,false);assert.equal(c.SCIENCE_GUIDES.guides[id].examples[index].diagram.description.includes(phrase),index===1);assert.equal(c.document.querySelectorAll('.worked-steps > li').length,8);
   const saved=clone(a.state());c.App.rerender();await tick();assert.deepEqual(clone(a.state()),saved);const reload=runtime({mem:c.mem});assert.deepEqual(clone(reload.SubjectLearning.get('physics').state()),saved);assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
  }
  for(const mode of ['transaction','failed','pending','rejected']){
   const {c,a}=start(id,1);if(mode==='transaction')c.failWrites(true);else c.Store.flush=async()=>{if(mode==='rejected')throw Error('controlled');return mode==='pending'?{ok:true,pending:true}:{ok:false};};c.LearningUI.openCourse('physics',id);await tick();assert.equal(body(panel(c)).hidden,true);assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);assert.equal(c.document.querySelector('#view').textContent.includes(phrase),false);
   if(mode==='transaction')assert.equal(a.context(id).referenceViews.length,0);c.failWrites(false);c.Store.flush=async()=>({ok:true});open(c,panel(c));await tick();assert.equal(body(panel(c)).hidden,false);assert.equal(receipt(a,id,1).scope,'core-answer');assert.ok(receipt(a,id,1).detail.includes('#stage-conclusion-2'));
  }
 }
 console.log('PASS EM44/46 exact second-conclusion core receipt, first-example partial unchanged, pending/failed/rejected gates and retry, durable reload; no attempts or mastery.');
})().catch(e=>{console.error(e);process.exit(1);});
