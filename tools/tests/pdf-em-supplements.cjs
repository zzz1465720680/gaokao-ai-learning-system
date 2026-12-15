const assert=require('node:assert/strict');
const {runtime,tick}=require('./content-plugin-runtime-harness.cjs');
(async()=>{
 for(const id of ['PHY-EM-0031','PHY-EM-0042'])for(const index of [0,1]){
  const c=runtime(),a=c.SubjectLearning.get('physics'),ctx=a.context(id);ctx.teaching.stage='examples'; const e=a.courseExamples(id)[index]; ctx.teaching.exampleKey=e.identity;ctx.teaching.example=e.legacyIndex;
  c.Store.flush=async()=>({ok:false});c.LearningUI.openCourse('physics',id);await tick();
  assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);
  const given=c.document.querySelector('[data-physics-stage="given"]'); assert.ok(given,id+' given');
  assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
  c.Store.flush=async()=>({ok:true});c.LearningUI.openCourse('physics',id);await tick();
  assert.ok(c.document.querySelector('[data-physics-stage="solution"]'),id+' solution');
  assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
 }
 console.log('PASS four examples: given before save; failed save hides solution/alt; successful save renders solution; no attempts or mastery mutation.');
})().catch(e=>{console.error(e);process.exit(1)});
