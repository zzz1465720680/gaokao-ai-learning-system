const assert=require('node:assert/strict');
const {runtime,clone,body,tick,deferred,open}=require('./content-plugin-runtime-harness.cjs');
const ids=Array.from({length:5},(_,i)=>'PHY-EM-00'+(20+i));
function start(id,index){const c=runtime(),a=c.SubjectLearning.get('physics'),ctx=a.context(id);ctx.teaching.stage='examples';const e=a.courseExamples(id)[index];ctx.teaching.exampleKey=e.identity;ctx.teaching.example=e.legacyIndex;return {c,a};}
function panel(c){return [...c.document.querySelectorAll('#view details')].find(n=>n.firstElementChild.textContent.startsWith('加载完整推导'));}
(async()=>{
for(const id of ids)for(const index of [0,1]){
 const {c,a}=start(id,index),hold=deferred();c.Store.flush=()=>hold.promise;c.LearningUI.openCourse('physics',id);await tick();const p=panel(c);assert.ok(p);assert.equal(body(p).hidden,true);assert.equal(body(p).textContent,'');assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);
 const gated=id==='PHY-EM-0024'&&index===1;if(gated){assert.equal(c.document.querySelector('[data-physics-stage="given"]'),null);assert.equal(c.document.querySelector('.worked-example')?.textContent.includes('初UAB=+8 V')||false,false);const r=a.context(id).referenceViews.find(x=>x.source==='example:guide:1');assert.ok(r);assert.equal(r.materialSnapshot.example.reference_examples.find(x=>x.question_id===id+'-mother').scope,'partial-answer');}
 hold.resolve({ok:true});await tick();assert.equal(body(p).hidden,false);assert.equal(c.document.querySelectorAll('.worked-steps > li').length,8);assert.ok(c.document.querySelector('[data-physics-stage="solution"]'));assert.equal(a.courseExamples(id).length,2);
 const saved=clone(a.state());c.App.rerender();await tick();assert.deepEqual(clone(a.state()),saved);const reload=runtime({mem:c.mem});assert.deepEqual(clone(reload.SubjectLearning.get('physics').state()),saved);assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
}
for(const kind of ['failed','pending','rejected']){
 const id='PHY-EM-0024',{c,a}=start(id,1);c.Store.flush=async()=>{if(kind==='rejected')throw Error('controlled');return kind==='pending'?{ok:true,pending:true}:{ok:false};};c.LearningUI.openCourse('physics',id);await tick();assert.equal(body(panel(c)).hidden,true);assert.equal(c.document.querySelector('[data-physics-stage="given"]'),null);assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);c.Store.flush=async()=>({ok:true});open(c,panel(c));await tick();assert.equal(body(panel(c)).hidden,false);
}
console.log('PASS: 10 examples exact identity, save-before-render, durable reload; EM24 partial mother preview gating and 3 failure retries; no mastery/attempt creation.');
})().catch(e=>{console.error(e);process.exit(1);});
