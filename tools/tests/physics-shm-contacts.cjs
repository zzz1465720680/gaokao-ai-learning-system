const assert=require('node:assert/strict');
const {runtime,clone,body,tick,deferred,open}=require('./content-plugin-runtime-harness.cjs');
const rows=[
 ['PHY-WAVE-0001',0,'PHY-WAVE-0001-check','core-answer','y=0合力零，不推出速度零'],
 ['PHY-WAVE-0002',0,'PHY-EXP-0012-check','partial-answer','位置重复不一定完整状态重复'],
 ['PHY-WAVE-0002',1,'PHY-EXP-0012-check','partial-answer','仅知x=A/2不能唯一判断v方向'],
 ['PHY-WAVE-0002',1,'PHY-WAVE-0002-check','core-answer','仅知x=A/2不能唯一判断v方向'],
 ['PHY-WAVE-0003',1,'PHY-WAVE-0003-check','core-answer','x>0且v>0：a<0，速率减小'],
 ['PHY-WAVE-0003',1,'PHY-WAVE-0001-check','core-answer','平衡点通常速率最大，不是静止'],
 ['PHY-WAVE-0004',1,'PHY-WAVE-0004-check','core-answer','新振幅由新平衡下初位移与初速定'],
 ['PHY-WAVE-0005',1,'PHY-WAVE-0005-check','core-answer','非零v：F绳−mg=mv²/l，张力>mg'],
 ['PHY-WAVE-0005',1,'PHY-MECH-0023-practice','partial-answer','非零v：F绳−mg=mv²/l，张力>mg'],
 ['PHY-WAVE-0005',1,'PHY-MECH-0023-check','partial-answer','最低点切向回复零不等于总合力零']
 ];
const groups=[...new Set(rows.map(r=>r[0]+'/'+r[1]))].map(k=>rows.filter(r=>r[0]+'/'+r[1]===k));
function choose(a,id,index){const c=a.context(id),e=a.courseExamples(id)[index];c.teaching.stage='examples';c.teaching.exampleKey=e.identity;c.teaching.example=e.legacyIndex;}
function start(id,index){const c=runtime(),a=c.SubjectLearning.get('physics');choose(a,id,index);return {c,a};}
function panel(c){return [...c.document.querySelectorAll('#view details')].find(n=>n.firstElementChild.textContent.startsWith('加载完整推导'));}
function view(a,id,index){const v=a.context(id).referenceViews.find(v=>v.source==='example:guide:'+index);assert.ok(v);return v;}
function verify(a,items){for(const [id,index,target,scope] of items){const field=target.startsWith(id+'-')?'sameQuestionExposures':'crossQuestionExposures',edge=(view(a,id,index)[field]||[]).find(r=>r.question_id===target);assert.ok(edge,target);assert.equal(edge.scope,scope);assert.ok(edge.detail.includes('#stage-conclusion-'+(index+1)));}}
(async()=>{
 for(const items of groups){const [id,index]=items[0],{c,a}=start(id,index),hold=deferred();c.Store.flush=()=>hold.promise;c.LearningUI.openCourse('physics',id);await tick();const p=panel(c);assert.equal(body(p).hidden,true);assert.equal(body(p).textContent,'');assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);for(const row of items)assert.equal(c.document.querySelector('#view').textContent.includes(row[4]),false);verify(a,items);
  hold.resolve({ok:true});await tick();assert.equal(body(p).hidden,false);for(const row of items){assert.ok(c.SCIENCE_GUIDES.guides[id].examples[index].diagram.description.includes(row[4]));if(!row[2].startsWith(id+'-')){const kid=row[2].replace(/-(check|practice)$/,'');assert.equal(a.state().contexts[kid].referenceOnly,true);assert.equal(a.state().contexts[kid].startedAt,undefined);}}
  const saved=clone(a.state());c.App.rerender();await tick();assert.deepEqual(clone(a.state()),saved);const reload=runtime({mem:c.mem});assert.deepEqual(clone(reload.SubjectLearning.get('physics').state()),saved);assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
  for(const mode of ['transaction','failed','pending','rejected']){const {c,a}=start(id,index);if(mode==='transaction')c.failWrites(true);else c.Store.flush=async()=>{if(mode==='rejected')throw Error('controlled');return mode==='pending'?{ok:true,pending:true}:{ok:false};};c.LearningUI.openCourse('physics',id);await tick();assert.equal(body(panel(c)).hidden,true);assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);for(const row of items)assert.equal(c.document.querySelector('#view').textContent.includes(row[4]),false);if(mode==='transaction')assert.equal(a.context(id).referenceViews.length,0);c.failWrites(false);c.Store.flush=async()=>({ok:true});open(c,panel(c));await tick();assert.equal(body(panel(c)).hidden,false);verify(a,items);}
 }
 for(const id of ['PHY-WAVE-0002','PHY-WAVE-0003']){const {c,a}=start(id,0);c.LearningUI.openCourse('physics',id);await tick();const prior=clone(view(a,id,0));assert.equal(prior.sameQuestionExposures.find(x=>x.question_id===id+'-check').scope,'partial-answer');choose(a,id,1);c.App.rerender();await tick();assert.deepEqual(clone(view(a,id,0)),prior);assert.equal(view(a,id,1).sameQuestionExposures.find(x=>x.question_id===id+'-check').scope,'core-answer');}
 console.log('PASS ten exact WAVE stage contacts across six example regions: core/partial and cross-target strengths, four failures/retry, reference-only targets, persistent reload, old partial receipts unchanged; zero attempts/mastery.');
})().catch(e=>{console.error(e);process.exit(1);});
