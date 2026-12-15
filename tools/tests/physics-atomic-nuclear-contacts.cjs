const assert=require('node:assert/strict');
const {runtime,clone,body,tick,deferred,open}=require('./content-plugin-runtime-harness.cjs');
const cases=[
{id:'PHY-MOD-0006',scopes:['core-answer',null],cross:[{'PHY-MOD-0015-check':'partial-answer'},{}]},
{id:'PHY-MOD-0007',scopes:['partial-answer','core-answer'],cross:[{'PHY-MOD-0001-practice':'partial-answer','PHY-MOD-0001-check':'partial-answer'},{'PHY-MOD-0008-check':'partial-answer','PHY-MOD-0008-practice':'partial-answer'}]},
{id:'PHY-MOD-0008',scopes:['partial-answer','core-answer'],cross:[{},{'PHY-MOD-0007-practice':'core-answer'}]},
{id:'PHY-MOD-0009',scopes:['partial-answer','core-answer'],cross:[{},{}]},
{id:'PHY-MOD-0010',scopes:['partial-answer','core-answer'],cross:[{'PHY-MOD-0009-practice':'partial-answer','PHY-MOD-0009-check':'partial-answer'},{'PHY-MOD-0015-check':'partial-answer'}]}
];
function choose(a,id,index){const x=a.context(id),e=a.courseExamples(id)[index];x.teaching.stage='examples';x.teaching.exampleKey=e.identity;x.teaching.example=e.legacyIndex;}
function start(id,index){const c=runtime(),a=c.SubjectLearning.get('physics');choose(a,id,index);return {c,a};}
function panel(c){return [...c.document.querySelectorAll('#view details')].find(n=>n.firstElementChild.textContent.startsWith('加载完整推导'));}
function view(a,id,index){const v=a.context(id).referenceViews.find(v=>v.source==='example:guide:'+index);assert.ok(v);return v;}
function edge(a,id,index,target){return [...(view(a,id,index).sameQuestionExposures||[]),...(view(a,id,index).crossQuestionExposures||[])].find(x=>x.question_id===target);}
function hidden(c){assert.equal(body(panel(c)).hidden,true);assert.equal(body(panel(c)).textContent,'');assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);}
function verify(c,a,row,index){const id=row.id,v=view(a,id,index),own=edge(a,id,index,id+'-check');if(row.scopes[index])assert.equal(own.scope,row.scopes[index]);else assert.equal(own,undefined);assert.equal(!!c.SCIENCE_GUIDES.guides[id].examples[index].persist_question_preview,false);
 const cross=Object.fromEntries((v.crossQuestionExposures||[]).map(x=>[x.question_id,x.scope]));assert.deepEqual(cross,row.cross[index]);for(const x of v.crossQuestionExposures||[]){assert.equal(a.state().contexts[x.knowledge_id].referenceOnly,true);assert.equal(a.state().contexts[x.knowledge_id].startedAt,undefined);}
 if(id==='PHY-MOD-0006'&&index===1){const refs=v.materialSnapshot.example.reference_examples;const mother=refs.find(x=>x.question_id===id+'-mother');assert.equal(mother.scope,'core-answer');assert.ok(mother.detail.includes('#stage-analysis-2'));}
 if(id==='PHY-MOD-0008'&&index===1){assert.ok(edge(a,id,index,'PHY-MOD-0007-practice').detail.includes('#stage-conclusion-2'));assert.equal(edge(a,id,index,'PHY-MOD-0007-check'),undefined);}
}
(async()=>{for(const row of cases){for(const index of [0,1]){const {c,a}=start(row.id,index),hold=deferred();c.Store.flush=()=>hold.promise;c.LearningUI.openCourse('physics',row.id);await tick();hidden(c);verify(c,a,row,index);hold.resolve({ok:true});await tick();assert.equal(body(panel(c)).hidden,false);assert.equal(c.document.querySelectorAll('.worked-steps > li').length,8);const saved=clone(a.state());c.App.rerender();await tick();assert.deepEqual(clone(a.state()),saved);assert.deepEqual(clone(runtime({mem:c.mem}).SubjectLearning.get('physics').state()),saved);assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
 for(const mode of ['transaction','failed','pending','rejected']){const {c,a}=start(row.id,index);if(mode==='transaction')c.failWrites(true);else c.Store.flush=async()=>{if(mode==='rejected')throw Error('controlled');return mode==='pending'?{ok:true,pending:true}:{ok:false};};c.LearningUI.openCourse('physics',row.id);await tick();hidden(c);if(mode==='transaction')assert.equal(a.context(row.id).referenceViews.length,0);c.failWrites(false);c.Store.flush=async()=>({ok:true});open(c,panel(c));await tick();assert.equal(body(panel(c)).hidden,false);verify(c,a,row,index);}
 }const {c,a}=start(row.id,0);c.LearningUI.openCourse('physics',row.id);await tick();const first=clone(view(a,row.id,0));choose(a,row.id,1);c.App.rerender();await tick();assert.deepEqual(clone(view(a,row.id,0)),first);}
 console.log('PASS MOD6–10 exact per-example same/cross strengths, declared localized core vs partial, reference-only target state, four failures/retry, histories/reload, no assessment/mastery.');
})().catch(e=>{console.error(e);process.exit(1);});
