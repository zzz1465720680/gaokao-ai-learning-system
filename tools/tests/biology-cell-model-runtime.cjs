/* CELL model wording through the real learner and controlled DOM; no browser/IndexedDB claim. */
const assert = require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {runtime, open, body, tick, root, clone} = require('./recovery-dom-runtime.cjs');
const fixture=path.join(root,'tools/tests/fixtures/recovery-00659f3'),beforeText=fs.readFileSync(path.join(fixture,'biology.js'),'utf8');
assert.equal(crypto.createHash('sha256').update(beforeText).digest('hex'),JSON.parse(fs.readFileSync(path.join(fixture,'manifest.json'),'utf8')).sha256['js/data/biology.js']);
const baseline = JSON.parse(beforeText.split('window.BIOLOGY_CONTENT = ')[1].trim().replace(/;$/,''));
const ids = ['BIO-CELL-0011-APPLY','BIO-CELL-0016-APPLY','BIO-CELL-0019-APPLY','BIO-CELL-0025-APPLY','Q-BIO-CELL-0029-T01','BIO-CELL-0030-APPLY'];
const tests=[];
function test(name,run){tests.push({name,run});}
function show(c,id){
 c.Store.get().ui.activeSubject='biology';
 c.Store.get().ui.subjectLessons={...(c.Store.get().ui.subjectLessons||{}),biology:id};
 c.currentPage='subjectStudy';c.App.rerender();
}
test('All six revised entries preserve saved responses, review decisions and first exposure snapshots',()=>{
 const c=runtime(),api=c.SubjectLearning.get('biology');
 for(const qid of ids){
  const current=api.data.questions[qid],old=clone(baseline.questions[qid]),id=current.knowledge_id;
  api.data.questions[qid]=old;
  assert.ok(api.submit(id,qid,'修订前保留的个人作答').ok);
  assert.ok(api.review(id,qid,'again').ok);assert.ok(api.expose(id,[qid],'question:'+qid).ok);
  const saved=clone(api.context(id).responses[qid]),first=clone(api.context(id).exposureQuestions[qid]);
  api.data.questions[qid]=current;
  assert.ok(api.submit(id,qid,'不得覆盖旧作答').already);assert.ok(api.expose(id,[qid],'question:'+qid).ok);
  assert.ok(api.expose(id,[qid],'question:'+qid).ok);
  assert.deepEqual(clone(api.context(id).responses[qid]),saved);
  assert.deepEqual(clone(api.context(id).exposureQuestions[qid]),first);
  assert.equal(api.context(id).referenceViews.length,2);
  assert.deepEqual(clone(api.context(id).referenceViews[1].snapshots[qid]),clone(current));
  assert.equal(api.context(id).responses[qid].correct,null);
 }
 assert.equal(c.Store.get().question_attempts.length,0);
});
test('Current and historical EX2 prompts still map to the same existing question IDs',()=>{
 const c=runtime(),api=c.SubjectLearning.get('biology');
 for(const qid of ['BIO-CELL-0011-APPLY','BIO-CELL-0030-APPLY']){
  const q=api.data.questions[qid];
  assert.deepEqual(clone(api.exampleQuestions(q.knowledge_id,{zh:baseline.questions[qid].prompt})),[qid]);
  assert.deepEqual(clone(api.exampleQuestions(q.knowledge_id,{zh:q.prompt})),[qid]);
  assert.equal(api.examples(q.knowledge_id).filter(e=>e.questionIds.includes(qid)).length,1);
 }
});
test('CELL-M05 renders both reference versions inside the protected answer panel',async()=>{
 const c=runtime(),api=c.SubjectLearning.get('biology'),id='BIO-CELL-0029',qid='Q-BIO-CELL-0029-T01';
 const current=api.data.questions[qid];api.data.questions[qid]=clone(baseline.questions[qid]);
 api.submit(id,qid,'补偿点升高，需注明模型前提');const saved=clone(api.context(id).responses[qid]);
 api.data.questions[qid]=current;api.setTeaching(id,{stage:'practice',practiceCount:2});show(c,id);
 const section=c.document.querySelector('[data-question-id="'+qid+'"]');assert.ok(section);
 assert.ok(section.textContent.includes('光下呼吸与暗呼吸'));
 const panel=[...section.querySelectorAll('details')].find(d=>d.firstElementChild.textContent==='查看答案与讲解');
 assert.equal(body(panel).hidden,true);
 assert.ok(body(panel).textContent.includes(current.answer));
 assert.ok(body(panel).textContent.includes(baseline.questions[qid].answer));
 open(c,panel);await tick();assert.equal(body(panel).hidden,false);
 assert.deepEqual(clone(api.context(id).responses[qid]),saved);
});
test('Revised EX1 contexts reach the evidence pool without including the worked answer',()=>{
 const c=runtime();
 for(const qid of ['BIO-CELL-0016-APPLY','BIO-CELL-0019-APPLY','BIO-CELL-0025-APPLY']){
  const q=c.BIOLOGY_CONTENT.questions[qid],card=c.Subjects.card('biology',q.knowledge_id);
  const pooled=c.LearningEvidence.pool('biology',q.knowledge_id).find(x=>x.id===qid);
  assert.equal(pooled.context,q.context);assert.ok(q.context.includes(card.examples[0].zh));
  assert.ok(!q.context.includes(card.examples[0].analysis));
 }
});
(async()=>{let passed=0;for(const {name,run} of tests){try{await run();console.log('PASS '+name);passed++;}catch(e){console.error('FAIL '+name+'\n'+e.stack);}}console.log(JSON.stringify({passed,total:tests.length,scope:'Controlled DOM and synthetic storage, actual application code'}));if(passed!==tests.length)process.exitCode=1;})();
