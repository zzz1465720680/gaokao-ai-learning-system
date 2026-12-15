const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {runtime,clone,body,tick,deferred,open,root}=require('./content-plugin-runtime-harness.cjs');
const ids=['PHY-EM-0052','PHY-THERM-0001','PHY-THERM-0002','PHY-THERM-0003','PHY-THERM-0004'];
function start(id,index){const c=runtime(),a=c.SubjectLearning.get('physics'),ctx=a.context(id);ctx.teaching.stage='examples';const e=a.courseExamples(id)[index];ctx.teaching.exampleKey=e.identity;ctx.teaching.example=e.legacyIndex;return {c,a};}
function panel(c){return [...c.document.querySelectorAll('#view details')].find(n=>n.firstElementChild.textContent.startsWith('加载完整推导'));}
(async()=>{
for(const id of ids)for(const index of [0,1]){
 const {c,a}=start(id,index),hold=deferred();if(index===1){const source=JSON.parse(fs.readFileSync(path.join(root,'docs/collaboration/submissions/physics-reactance-thermal-foundations-five',id,'lesson.json'),'utf8'));assert.ok(source.original_questions[1].context);assert.equal(c.SCIENCE_GUIDES.guides[id].examples[index].original_question_context,source.original_questions[1].context);}c.Store.flush=()=>hold.promise;c.LearningUI.openCourse('physics',id);await tick();const p=panel(c);assert.ok(p);assert.equal(body(p).hidden,true);assert.equal(body(p).textContent,'');assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);
 const gated=c.SCIENCE_GUIDES.guides[id].examples[index].persist_question_preview;if(gated)assert.equal(c.document.querySelector('[data-physics-stage="given"]'),null);
 hold.resolve({ok:true});await tick();assert.equal(body(p).hidden,false);assert.equal(c.document.querySelectorAll('.worked-steps > li').length,8);assert.ok(c.document.querySelector('[data-physics-stage="solution"]'));assert.equal(a.courseExamples(id).length,2);
 const saved=clone(a.state());c.App.rerender();await tick();assert.deepEqual(clone(a.state()),saved);const reload=runtime({mem:c.mem});assert.deepEqual(clone(reload.SubjectLearning.get('physics').state()),saved);assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
}
console.log('PASS: 10 examples exact identity, save-before-render, durable reload; EM52/THERM1–4 gated previews; no mastery/attempt creation.');
})().catch(e=>{console.error(e);process.exit(1);});
