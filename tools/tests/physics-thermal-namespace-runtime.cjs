const assert=require('node:assert/strict');
const {runtime,clone,body,tick,deferred,open}=require('./content-plugin-runtime-harness.cjs');
const ids=['PHY-EM-0052',...Array.from({length:4},(_,i)=>'PHY-THERM-000'+(i+1))];
function start(id,index){const c=runtime(),a=c.SubjectLearning.get('physics'),ctx=a.context(id);ctx.teaching.stage='examples';const e=a.courseExamples(id)[index];ctx.teaching.exampleKey=e.identity;ctx.teaching.example=e.legacyIndex;return {c,a};}
function panel(c){return [...c.document.querySelectorAll('#view details')].find(n=>n.firstElementChild.textContent.startsWith('加载完整推导'));}
(async()=>{
for(const id of ids)for(const index of [0,1]){
 const {c,a}=start(id,index),hold=deferred();c.Store.flush=()=>hold.promise;c.LearningUI.openCourse('physics',id);await tick();const p=panel(c);assert.ok(p);assert.equal(body(p).hidden,true);assert.equal(body(p).textContent,'');assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);
 const e=c.SCIENCE_GUIDES.guides[id].examples[index];const prefix=id.includes('THERM')?'therm0'+Number(id.slice(-4)):'em52';assert.equal(e.diagram.visual.key,prefix+'-e'+(index+1)+'-solution');
 if(e.persist_question_preview)assert.equal(c.document.querySelector('[data-physics-stage="given"]'),null);
 if(id==='PHY-EM-0052'){const edge=a.context(id).referenceViews.find(v=>v.source==='example:guide:'+index).crossQuestionExposures.find(x=>x.question_id==='PHY-EM-0049-check');assert.equal(edge.scope,'partial-answer');assert.ok(edge.detail.includes('#stage-conclusion-'+(index+1)));}
 hold.resolve({ok:true});await tick();assert.equal(body(p).hidden,false);assert.ok(c.document.querySelector('[data-physics-stage="solution"]'));assert.equal(c.document.querySelectorAll('.worked-steps > li').length,8);
 const saved=clone(a.state());c.App.rerender();await tick();assert.deepEqual(clone(a.state()),saved);const reload=runtime({mem:c.mem});assert.deepEqual(clone(reload.SubjectLearning.get('physics').state()),saved);assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
 for(const mode of ['transaction','failed','pending','rejected']){
  const {c,a}=start(id,index);if(mode==='transaction')c.failWrites(true);else c.Store.flush=async()=>{if(mode==='rejected')throw Error('controlled');return mode==='pending'?{ok:true,pending:true}:{ok:false};};c.LearningUI.openCourse('physics',id);await tick();assert.equal(body(panel(c)).hidden,true);assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);if(mode==='transaction')assert.equal(a.context(id).referenceViews.length,0);c.failWrites(false);c.Store.flush=async()=>({ok:true});open(c,panel(c));await tick();assert.equal(body(panel(c)).hidden,false);assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
 }
}
console.log('PASS 10 real EM52/THERM1-4 examples, module-key routing, pending save-before-render, EM52 exact partial stage receipts, failed/pending/rejected/transaction retry, durable reload, no attempts/mastery. Controlled DOM only.');
})().catch(e=>{console.error(e);process.exit(1);});
