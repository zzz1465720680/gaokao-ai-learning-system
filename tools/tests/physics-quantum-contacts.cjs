const assert=require('node:assert/strict');
const {runtime,clone,body,tick,deferred,open}=require('./content-plugin-runtime-harness.cjs');
const cases=[
 {id:'PHY-MOD-0001',scopes:['core-answer','partial-answer'],given:[false,false],phrases:['入玻璃保f，不增单光子能量','介质λ不能配真空c直接用hc/λ']},
 {id:'PHY-MOD-0002',scopes:['core-answer','partial-answer'],given:[false,false],phrases:['零电流也可能因反压足够大，非唯一阈值证据','若总P固定，光子数率P/(hf)反而降低']},
 {id:'PHY-MOD-0003',scopes:['partial-answer','core-answer'],given:[false,true],phrases:[null,'单光子效应，W=hν₀']},
 {id:'PHY-MOD-0004',scopes:['partial-answer','core-answer'],given:[false,false],phrases:[null,'光子E=pc=hf，不套m=0的mv²/2']},
 {id:'PHY-MOD-0005',scopes:['partial-answer','core-answer'],given:[true,false],phrases:['电势差大小为正，动能增加eU','光子总E=pc；低速电子Ek=p²/(2m)']}
];
function choose(a,id,index){const x=a.context(id),e=a.courseExamples(id)[index];x.teaching.stage='examples';x.teaching.exampleKey=e.identity;x.teaching.example=e.legacyIndex;}
function start(id,index){const c=runtime(),a=c.SubjectLearning.get('physics');choose(a,id,index);return {c,a};}
function panel(c){return [...c.document.querySelectorAll('#view details')].find(n=>n.firstElementChild.textContent.startsWith('加载完整推导'));}
function view(a,id,index){const v=a.context(id).referenceViews.find(v=>v.source==='example:guide:'+index);assert.ok(v);return v;}
function edge(a,id,index,target){return [...(view(a,id,index).sameQuestionExposures||[]),...(view(a,id,index).crossQuestionExposures||[])].find(x=>x.question_id===target);}
function hidden(c,row,index){assert.equal(body(panel(c)).hidden,true);assert.equal(body(panel(c)).textContent,'');assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);if(row.given[index])assert.equal(c.document.querySelector('[data-physics-stage="given"]'),null);if(row.phrases[index])assert.equal(c.document.querySelector('#view').innerHTML.includes(row.phrases[index]),false);}
function verify(c,a,row,index){const {id}=row;assert.equal(edge(a,id,index,id+'-check').scope,row.scopes[index]);assert.equal(!!c.SCIENCE_GUIDES.guides[id].examples[index].persist_question_preview,row.given[index]);if(row.given[index]&&index===1)assert.equal(c.PHYSICS_KINEMATICS_FIGURES.questions.some(q=>q.question_id===id+'-practice'),false);
 if(id==='PHY-MOD-0005'){const x=edge(a,id,index,'PHY-MOD-0004-check');if(index===0)assert.equal(x,undefined);else{assert.equal(x.scope,'core-answer');assert.ok(x.detail.includes('#stage-conclusion-2'));assert.equal(x.detail.includes('#stage-conclusion-1'),false);assert.equal(edge(a,id,index,'PHY-MECH-0040-practice').scope,'core-answer');}}
 if(id==='PHY-MOD-0004'&&index===1)assert.equal(edge(a,id,index,'PHY-MOD-0005-check').scope,'partial-answer');
 if(id==='PHY-MOD-0003'&&index===1){for(const q of ['PHY-MOD-0002-practice','PHY-MOD-0002-check']){const x=edge(a,id,index,q);assert.equal(x.scope,'partial-answer');assert.ok(x.detail.includes('#stage-analysis-2'));}}
 for(const x of view(a,id,index).crossQuestionExposures||[]){const isCore=id==='PHY-MOD-0005'&&index===1&&['PHY-MOD-0004-check','PHY-MECH-0040-practice'].includes(x.question_id);assert.equal(x.scope,isCore?'core-answer':'partial-answer');const target=a.state().contexts[x.knowledge_id];assert.equal(target.referenceOnly,true);assert.equal(target.startedAt,undefined);}
}
(async()=>{
 for(const row of cases){for(const index of [0,1]){const {id}=row,{c,a}=start(id,index),hold=deferred();c.Store.flush=()=>hold.promise;c.LearningUI.openCourse('physics',id);await tick();hidden(c,row,index);verify(c,a,row,index);hold.resolve({ok:true});await tick();assert.equal(body(panel(c)).hidden,false);assert.equal(c.document.querySelectorAll('.worked-steps > li').length,8);if(row.given[index])assert.ok(c.document.querySelector('[data-physics-stage="given"]'));
  const saved=clone(a.state());c.App.rerender();await tick();assert.deepEqual(clone(a.state()),saved);const reload=runtime({mem:c.mem});assert.deepEqual(clone(reload.SubjectLearning.get('physics').state()),saved);assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
  for(const mode of ['transaction','failed','pending','rejected']){const {c,a}=start(id,index);if(mode==='transaction')c.failWrites(true);else c.Store.flush=async()=>{if(mode==='rejected')throw Error('controlled');return mode==='pending'?{ok:true,pending:true}:{ok:false};};c.LearningUI.openCourse('physics',id);await tick();hidden(c,row,index);if(mode==='transaction')assert.equal(a.context(id).referenceViews.length,0);c.failWrites(false);c.Store.flush=async()=>({ok:true});open(c,panel(c));await tick();assert.equal(body(panel(c)).hidden,false);verify(c,a,row,index);}
 }
 const {c,a}=start(row.id,0);c.LearningUI.openCourse('physics',row.id);await tick();const prior=clone(view(a,row.id,0));choose(a,row.id,1);c.App.rerender();await tick();assert.deepEqual(clone(view(a,row.id,0)),prior);assert.equal(edge(a,row.id,1,row.id+'-check').scope,row.scopes[1]);}
 {const {c,a}=start('PHY-MOD-0004',0);c.LearningUI.openCourse('physics','PHY-MOD-0004');await tick();const prior=clone(view(a,'PHY-MOD-0004',0));assert.equal(edge(a,'PHY-MOD-0004',0,'PHY-MOD-0004-check').scope,'partial-answer');choose(a,'PHY-MOD-0005',1);c.LearningUI.openCourse('physics','PHY-MOD-0005');await tick();assert.deepEqual(clone(view(a,'PHY-MOD-0004',0)),prior);assert.equal(edge(a,'PHY-MOD-0005',1,'PHY-MOD-0004-check').scope,'core-answer');}
 console.log('PASS reviewed MOD5 example2 conclusion-only core to MOD4-check; no edge on example1; reverse MOD4→MOD5 stays partial; MOD1/2 first core/second partial, two given gates, four failures/retry, old partial/core histories, existing MECH40 core, reference-only targets, durable reload and no attempts/mastery.');
})().catch(e=>{console.error(e);process.exit(1);});
