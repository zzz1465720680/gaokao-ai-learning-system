/* Independent-review regression: EM4 concepts expose the field fragment of EM5 practice. */
const assert=require('node:assert/strict');
const {runtime,body,tick,deferred,clone}=require('./recovery-dom-runtime.cjs');
(async()=>{
  const c=runtime(),a=c.SubjectLearning.get('physics'),id='PHY-EM-0004',target='PHY-EM-0005',qid=target+'-practice';
  const q=a.question(target,qid),ctx=a.context(id);ctx.teaching.stage='concepts';
  assert.equal(c.LearningEvidence.seen(q),false);
  const hold=deferred();c.Store.flush=()=>hold.promise;c.LearningUI.openCourse('physics',id);await tick();
  const panel=[...c.document.querySelectorAll('#view details')].find(p=>p.firstElementChild.textContent.startsWith('加载深入讲解'));
  assert.equal(body(panel).hidden,true);assert.equal(body(panel).textContent,'');
  const view=ctx.referenceViews.find(v=>v.source==='guide-concept:'+id);
  const edge=view.crossQuestionExposures.find(e=>e.question_id===qid);
  assert.equal(edge.scope,'partial-answer');assert.ok(view.materialSnapshot.material.concept_review.some(t=>t.body.includes('中垂线')));
  const destination=a.state().contexts[target];assert.equal(destination.referenceOnly,true);assert.equal(destination.startedAt,undefined);assert.equal(destination.completedAt,'');assert.equal(destination.readDone,false);
  assert.equal(destination.referenceViews.find(v=>v.questionIds.includes(qid)).scope,'partial-answer');
  hold.resolve({ok:true});await tick();assert.equal(body(panel).hidden,false);assert.equal(body(panel).textContent.includes(q.answer),false);
  assert.equal(c.LearningEvidence.seen(q),true);assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(clone(destination.responses),{});assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
  // Existing training contact stays partial rather than being promoted by the added concept receipt.
  assert.equal(a.exposeExample(id,'guide:1',1).ok,true);
  assert.ok(ctx.referenceViews.filter(v=>v.crossQuestionExposures).flatMap(v=>v.crossQuestionExposures).filter(e=>e.question_id===qid).every(e=>e.scope==='partial-answer'));
  console.log('PASS EM4 concepts save EM5 partial contact before display without starting or grading EM5');
})().catch(e=>{console.error(e);process.exitCode=1;});
