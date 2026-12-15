const assert=require('node:assert/strict');
const {runtime,clone,body,tick,deferred,open}=require('./content-plugin-runtime-harness.cjs');
const id='PHY-EM-0034',target='PHY-EM-0035-practice',phrase='不是磁力做功，能量来自缝隙电场';
function start(index){const c=runtime(),a=c.SubjectLearning.get('physics'),ctx=a.context(id);ctx.teaching.stage='examples';const e=a.courseExamples(id)[index];ctx.teaching.exampleKey=e.identity;ctx.teaching.example=e.legacyIndex;return {c,a};}
function panel(c){return [...c.document.querySelectorAll('#view details')].find(n=>n.firstElementChild.textContent.startsWith('加载完整推导'));}
(async()=>{
for(const index of [0,1]){
 const {c,a}=start(index),hold=deferred();c.Store.flush=()=>hold.promise;c.LearningUI.openCourse('physics',id);await tick();const p=panel(c);assert.equal(body(p).hidden,true);assert.equal(body(p).textContent,'');assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);assert.equal(c.document.querySelector('#view').textContent.includes(phrase),false);
 const v=a.context(id).referenceViews.find(x=>x.source==='example:guide:'+index);assert.ok(v);const edge=(v.crossQuestionExposures||[]).find(x=>x.question_id===target);
 if(index===0)assert.equal(edge,undefined);else{assert.ok(edge);assert.equal(edge.scope,'partial-answer');assert.ok(edge.detail.includes('#stage-conclusion-2'));}
 hold.resolve({ok:true});await tick();assert.equal(body(p).hidden,false);const description=c.SCIENCE_GUIDES.guides[id].examples[index].diagram.description;assert.equal(description.includes(phrase),index===1);
 assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);assert.equal(c.document.querySelectorAll('.worked-steps > li').length,8);
 const saved=clone(a.state());c.App.rerender();await tick();assert.deepEqual(clone(a.state()),saved);const reloaded=runtime({mem:c.mem});assert.deepEqual(clone(reloaded.SubjectLearning.get('physics').state()),saved);
}
for(const mode of ['failed','pending','rejected']){
 const {c,a}=start(1);c.Store.flush=async()=>{if(mode==='rejected')throw Error('controlled');return mode==='pending'?{ok:true,pending:true}:{ok:false};};c.LearningUI.openCourse('physics',id);await tick();assert.equal(body(panel(c)).hidden,true);assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);assert.equal(c.document.querySelector('#view').textContent.includes(phrase),false);
 c.Store.flush=async()=>({ok:true});open(c,panel(c));await tick();assert.equal(body(panel(c)).hidden,false);const edges=a.context(id).referenceViews.find(x=>x.source==='example:guide:1').crossQuestionExposures;assert.equal(edges.find(x=>x.question_id===target).scope,'partial-answer');
}
console.log('PASS exact EM34 example2-only stage-conclusion receipt; example1 unaffected; durable gating/reload; failed/pending/rejected retry; partial remains partial, no attempts/mastery.');
})().catch(e=>{console.error(e);process.exit(1);});
