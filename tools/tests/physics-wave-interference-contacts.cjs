const assert=require('node:assert/strict');
const {runtime,clone,body,tick,deferred,open}=require('./content-plugin-runtime-harness.cjs');
const rows=[
 {id:'PHY-WAVE-0011',index:0,target:'PHY-WAVE-0011-practice',scope:'partial-answer',stage:'stage-question-1',phrase:'源出发等幅不自动保证到达等幅',given:true},
 {id:'PHY-WAVE-0011',index:0,target:'PHY-WAVE-0011-check',scope:'partial-answer',stage:'stage-question-1',phrase:'源出发等幅不自动保证到达等幅',given:true},
 {id:'PHY-WAVE-0011',index:1,target:'PHY-WAVE-0011-practice',scope:'core-answer',stage:'stage-question-2',phrase:'加强不是把频率变两倍',given:true},
 {id:'PHY-WAVE-0011',index:1,target:'PHY-WAVE-0011-check',scope:'core-answer',stage:'stage-conclusion-2',phrase:'异频相位随时变，固定干涉线不保'},
 {id:'PHY-WAVE-0012',index:1,target:'PHY-WAVE-0012-check',scope:'core-answer',stage:'stage-conclusion-2',phrase:'局部能量仍交换，有损驱动需供能'},
 {id:'PHY-WAVE-0015',index:1,target:'PHY-WAVE-0015-check',scope:'core-answer',stage:'stage-conclusion-2',phrase:'同频不等于同能量，需幅度/边界'}
];
const groups=[...new Set(rows.map(x=>x.id+'/'+x.index))].map(k=>rows.filter(x=>x.id+'/'+x.index===k));
function choose(a,id,index){const x=a.context(id),e=a.courseExamples(id)[index];x.teaching.stage='examples';x.teaching.exampleKey=e.identity;x.teaching.example=e.legacyIndex;}
function start(id,index){const c=runtime(),a=c.SubjectLearning.get('physics');choose(a,id,index);return {c,a};}
function panel(c){return [...c.document.querySelectorAll('#view details')].find(n=>n.firstElementChild.textContent.startsWith('加载完整推导'));}
function view(a,id,index){const v=a.context(id).referenceViews.find(v=>v.source==='example:guide:'+index);assert.ok(v);return v;}
function verify(a,items){for(const x of items){const edge=(view(a,x.id,x.index).sameQuestionExposures||[]).find(e=>e.question_id===x.target);assert.ok(edge);assert.equal(edge.scope,x.scope);assert.ok(edge.detail.includes('#'+x.stage));}}
function hidden(c,items){assert.equal(body(panel(c)).hidden,true);assert.equal(body(panel(c)).textContent,'');assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);if(items.some(x=>x.given))assert.equal(c.document.querySelector('[data-physics-stage="given"]'),null);for(const x of items)assert.equal(c.document.querySelector('#view').innerHTML.includes(x.phrase),false);}
(async()=>{
 for(const items of groups){const {id,index}=items[0],{c,a}=start(id,index),hold=deferred();c.Store.flush=()=>hold.promise;c.LearningUI.openCourse('physics',id);await tick();hidden(c,items);verify(a,items);
  if(items.some(x=>x.given)){assert.equal(c.SCIENCE_GUIDES.guides[id].examples[index].persist_question_preview,true);if(index===1)assert.equal(c.PHYSICS_KINEMATICS_FIGURES.questions.some(q=>q.question_id===id+'-practice'),false);}
  hold.resolve({ok:true});await tick();assert.equal(body(panel(c)).hidden,false);assert.ok(c.document.querySelector('[data-physics-stage="solution"]'));assert.ok(c.document.querySelector('[data-physics-stage="given"]'));assert.equal(c.document.querySelectorAll('.worked-steps > li').length,8);verify(a,items);
  const saved=clone(a.state());c.App.rerender();await tick();assert.deepEqual(clone(a.state()),saved);const reload=runtime({mem:c.mem});assert.deepEqual(clone(reload.SubjectLearning.get('physics').state()),saved);assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
  for(const mode of ['transaction','failed','pending','rejected']){const {c,a}=start(id,index);if(mode==='transaction')c.failWrites(true);else c.Store.flush=async()=>{if(mode==='rejected')throw Error('controlled');return mode==='pending'?{ok:true,pending:true}:{ok:false};};c.LearningUI.openCourse('physics',id);await tick();hidden(c,items);if(mode==='transaction')assert.equal(a.context(id).referenceViews.length,0);c.failWrites(false);c.Store.flush=async()=>({ok:true});open(c,panel(c));await tick();assert.equal(body(panel(c)).hidden,false);verify(a,items);}
 }
 for(const id of ['PHY-WAVE-0011','PHY-WAVE-0012','PHY-WAVE-0013','PHY-WAVE-0014','PHY-WAVE-0015']){const {c,a}=start(id,0);c.LearningUI.openCourse('physics',id);await tick();const prior=clone(view(a,id,0));assert.equal(prior.sameQuestionExposures.find(x=>x.question_id===id+'-check').scope,'partial-answer');choose(a,id,1);c.App.rerender();await tick();assert.deepEqual(clone(view(a,id,0)),prior);assert.equal(view(a,id,1).sameQuestionExposures.find(x=>x.question_id===id+'-check').scope,'core-answer');
  for(const v of a.context(id).referenceViews)for(const e of v.crossQuestionExposures||[]){assert.equal(e.scope,'partial-answer');const target=a.state().contexts[e.knowledge_id];assert.equal(target.referenceOnly,true);assert.equal(target.startedAt,undefined);}
 }
 console.log('PASS WAVE11 both given previews persist before display and never create a free practice image; exact given partial and three second-conclusion core receipts; WAVE13/14 original prose core retained; four save failures/retry, original partial history, cross-target reference-only, durable reload, zero attempts/mastery.');
})().catch(e=>{console.error(e);process.exit(1);});
