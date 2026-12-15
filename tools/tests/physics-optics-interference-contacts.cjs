const assert=require('node:assert/strict');
const {runtime,clone,body,tick,deferred,open}=require('./content-plugin-runtime-harness.cjs');
const cases=[
 {id:'PHY-OPT-0006',scopes:['partial-answer','core-answer'],given:[true,true],phrases:['先数间隔，不能把6条当6个间隔','一般比较需用n旧/n新']},
 {id:'PHY-OPT-0007',scopes:['partial-answer','core-answer'],given:[true,true],phrases:['逐面确认：一次反射有π相位变化','α仍很小，可用t≈αx']},
 {id:'PHY-OPT-0008',scopes:['partial-answer','core-answer'],given:[true,false],phrases:['不是只求中心到一侧暗纹的距离','须结合装置、中央宽度和强度包络判断']},
 {id:'PHY-OPT-0009',scopes:['core-answer','partial-answer'],given:[true,true],phrases:['马吕斯公式的入射光须已线偏振','每片都以紧前一片出射方向为参考']},
 {id:'PHY-OPT-0010',scopes:['partial-answer','core-answer'],given:[false,false],phrases:[null,'有限线宽不支持任意光程差都高对比']}
];
function choose(a,id,index){const x=a.context(id),e=a.courseExamples(id)[index];x.teaching.stage='examples';x.teaching.exampleKey=e.identity;x.teaching.example=e.legacyIndex;}
function start(id,index){const c=runtime(),a=c.SubjectLearning.get('physics');choose(a,id,index);return {c,a};}
function panel(c){return [...c.document.querySelectorAll('#view details')].find(n=>n.firstElementChild.textContent.startsWith('加载完整推导'));}
function view(a,id,index){const v=a.context(id).referenceViews.find(v=>v.source==='example:guide:'+index);assert.ok(v);return v;}
function edge(a,id,index,target){const v=view(a,id,index),x=[...(v.sameQuestionExposures||[]),...(v.crossQuestionExposures||[])].find(x=>x.question_id===target);assert.ok(x,target);return x;}
function hidden(c,row,index){assert.equal(body(panel(c)).hidden,true);assert.equal(body(panel(c)).textContent,'');assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);if(row.given[index])assert.equal(c.document.querySelector('[data-physics-stage="given"]'),null);if(row.phrases[index])assert.equal(c.document.querySelector('#view').innerHTML.includes(row.phrases[index]),false);}
function verify(c,a,row,index){const {id}=row;assert.equal(edge(a,id,index,id+'-check').scope,row.scopes[index]);const g=c.SCIENCE_GUIDES.guides[id];assert.equal(!!g.examples[index].persist_question_preview,row.given[index]);if(row.given[index]&&index===1)assert.equal(c.PHYSICS_KINEMATICS_FIGURES.questions.some(q=>q.question_id===id+'-practice'),false);
 if(id==='PHY-OPT-0006'&&index===1){const x=edge(a,id,index,id+'-practice');assert.equal(x.scope,'core-answer');assert.ok(x.detail.includes('#stage-question-2'));}
 if(id==='PHY-OPT-0008'&&index===0){for(const q of ['PHY-WAVE-0013-practice','PHY-WAVE-0013-check']){const x=edge(a,id,index,q);assert.equal(x.scope,'partial-answer');assert.ok(x.detail.includes('#stage-conclusion-1'));}const m=g.examples[0].reference_examples.find(x=>x.question_id==='PHY-WAVE-0013-mother');assert.equal(m.scope,'partial-answer');assert.ok(m.detail.includes('#stage-conclusion-1'));}
 if(id==='PHY-OPT-0009'){if(index===0){for(const q of ['PHY-OPT-0002-practice','PHY-OPT-0002-check']){const x=edge(a,id,index,q);assert.equal(x.scope,'partial-answer');assert.ok(x.detail.includes('#stage-conclusion-1'));}}else{assert.equal((view(a,id,index).crossQuestionExposures||[]).some(x=>x.knowledge_id==='PHY-OPT-0002'),false);assert.ok(edge(a,id,index,id+'-check').detail.includes('#stage-conclusion-2'));}}
 for(const e of view(a,id,index).crossQuestionExposures||[]){assert.equal(e.scope,'partial-answer');const x=a.state().contexts[e.knowledge_id];assert.equal(x.referenceOnly,true);assert.equal(x.startedAt,undefined);}
}
(async()=>{
 for(const row of cases){for(const index of [0,1]){const {id}=row,{c,a}=start(id,index),hold=deferred();c.Store.flush=()=>hold.promise;c.LearningUI.openCourse('physics',id);await tick();hidden(c,row,index);verify(c,a,row,index);hold.resolve({ok:true});await tick();assert.equal(body(panel(c)).hidden,false);assert.equal(c.document.querySelectorAll('.worked-steps > li').length,8);if(row.given[index])assert.ok(c.document.querySelector('[data-physics-stage="given"]'));if(id==='PHY-OPT-0008'&&index===0)assert.equal(body(panel(c)).textContent.includes('约为波长十倍'),false);if(id==='PHY-OPT-0009'&&index===0)assert.equal(body(panel(c)).textContent.includes('19.5'),false);
  const saved=clone(a.state());c.App.rerender();await tick();assert.deepEqual(clone(a.state()),saved);const reload=runtime({mem:c.mem});assert.deepEqual(clone(reload.SubjectLearning.get('physics').state()),saved);assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
  for(const mode of ['transaction','failed','pending','rejected']){const {c,a}=start(id,index);if(mode==='transaction')c.failWrites(true);else c.Store.flush=async()=>{if(mode==='rejected')throw Error('controlled');return mode==='pending'?{ok:true,pending:true}:{ok:false};};c.LearningUI.openCourse('physics',id);await tick();hidden(c,row,index);if(mode==='transaction')assert.equal(a.context(id).referenceViews.length,0);c.failWrites(false);c.Store.flush=async()=>({ok:true});open(c,panel(c));await tick();assert.equal(body(panel(c)).hidden,false);verify(c,a,row,index);}
 }
 const {c,a}=start(row.id,0);c.LearningUI.openCourse('physics',row.id);await tick();const prior=clone(view(a,row.id,0));choose(a,row.id,1);c.App.rerender();await tick();assert.deepEqual(clone(view(a,row.id,0)),prior);assert.equal(edge(a,row.id,1,row.id+'-check').scope,row.scopes[1]);}
 console.log('PASS OPT6-10 exact per-example partial/core including OPT9 first core and second partial; seven given-stage previews persist, no free practice-image bypass; OPT6 ratio given core; OPT8 first cross partial/mother reference without full answer rendering; all four failures/retry, durable reload, untouched prior history, reference-only targets, zero attempts/mastery.');
})().catch(e=>{console.error(e);process.exit(1);});
