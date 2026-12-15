const assert=require('node:assert/strict');
const {runtime,clone,body,tick,deferred,open}=require('./content-plugin-runtime-harness.cjs');
const cases=[{id:'PHY-THERM-0015',scopes:['partial-answer','core-answer'],stages:[null,'stage-conclusion-2'],phrases:[null,'非循环等温膨胀可Q=W出']},{id:'PHY-THERM-0016',scopes:['partial-answer','core-answer'],stages:[null,'stage-conclusion-2'],phrases:[null,'透明度不能单独判晶体/非晶']}];
function choose(a,id,index){const ctx=a.context(id),e=a.courseExamples(id)[index];ctx.teaching.stage='examples';ctx.teaching.exampleKey=e.identity;ctx.teaching.example=e.legacyIndex;}
function start(id,index){const c=runtime(),a=c.SubjectLearning.get('physics');choose(a,id,index);return {c,a};}
function panel(c){return [...c.document.querySelectorAll('#view details')].find(n=>n.firstElementChild.textContent.startsWith('加载完整推导'));}
function view(a,id,index){const v=a.context(id).referenceViews.find(v=>v.source==='example:guide:'+index);assert.ok(v);return v;}
function edge(a,id,index){const e=(view(a,id,index).sameQuestionExposures||[]).find(e=>e.question_id===id+'-check');assert.ok(e);return e;}
(async()=>{
 for(const row of cases){const {id}=row;
  for(const index of [0,1]){
   const {c,a}=start(id,index),hold=deferred();c.Store.flush=()=>hold.promise;c.LearningUI.openCourse('physics',id);await tick();const p=panel(c);assert.equal(body(p).hidden,true);assert.equal(body(p).textContent,'');assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);if(row.phrases[index])assert.equal(c.document.querySelector('#view').textContent.includes(row.phrases[index]),false);
   assert.equal(edge(a,id,index).scope,row.scopes[index]);if(id==='PHY-THERM-0016'&&index===0){const d=c.SCIENCE_GUIDES.guides[id].examples[0].diagram.description;assert.ok(d.includes('单一物性不能反推唯一结构'));assert.ok(d.includes('不因外形或单一物性判为非晶'));assert.equal(d.includes('透明度不能单独判晶体/非晶'),false);}if(row.stages[index])assert.ok(edge(a,id,index).detail.includes('#'+row.stages[index]));else assert.equal(edge(a,id,index).detail.includes('#stage-conclusion-2'),false);
   hold.resolve({ok:true});await tick();assert.equal(body(p).hidden,false);if(row.phrases[index])assert.ok(c.SCIENCE_GUIDES.guides[id].examples[index].diagram.description.includes(row.phrases[index]));assert.equal(c.document.querySelectorAll('.worked-steps > li').length,8);
   const saved=clone(a.state());c.App.rerender();await tick();assert.deepEqual(clone(a.state()),saved);const reload=runtime({mem:c.mem});assert.deepEqual(clone(reload.SubjectLearning.get('physics').state()),saved);assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
   for(const mode of ['transaction','failed','pending','rejected']){const {c,a}=start(id,index);if(mode==='transaction')c.failWrites(true);else c.Store.flush=async()=>{if(mode==='rejected')throw Error('controlled');return mode==='pending'?{ok:true,pending:true}:{ok:false};};c.LearningUI.openCourse('physics',id);await tick();assert.equal(body(panel(c)).hidden,true);assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);if(row.phrases[index])assert.equal(c.document.querySelector('#view').textContent.includes(row.phrases[index]),false);if(mode==='transaction')assert.equal(a.context(id).referenceViews.length,0);c.failWrites(false);c.Store.flush=async()=>({ok:true});open(c,panel(c));await tick();assert.equal(body(panel(c)).hidden,false);assert.equal(edge(a,id,index).scope,row.scopes[index]);}
  }
  if(row.scopes[0]==='partial-answer'){const {c,a}=start(id,0);c.LearningUI.openCourse('physics',id);await tick();const original=clone(view(a,id,0));assert.equal(edge(a,id,0).scope,'partial-answer');choose(a,id,1);c.App.rerender();await tick();assert.deepEqual(clone(view(a,id,0)),original);assert.equal(edge(a,id,1).scope,'core-answer');}
 }
 console.log('PASS THERM15/16 first-example partial and explicit second-conclusion core; no whole-diagram core inherited by first example; four save failures/retry, durable reload and old partial receipt unchanged; no attempts/mastery.');
})().catch(e=>{console.error(e);process.exit(1);});
