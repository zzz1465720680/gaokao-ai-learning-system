/* Bounded tests of the actual unified UI and additive same/cross receipts.
 * Uses the repository's existing linkedom/localStorage harness; native browser
 * and IndexedDB coverage is reported by physics-spring-electrostatics-browser.py.
 */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { runtime, clone, click, open, body, tick, deferred, root } = require('./recovery-dom-runtime.cjs');
const ids = ['PHY-MECH-0046','PHY-EM-0001','PHY-EM-0002','PHY-EM-0003','PHY-EM-0004'];
const matrix = JSON.parse(fs.readFileSync(path.join(root,'docs/reviews/physics-spring-electrostatics-runtime-five-20261006/region-matrix.json'),'utf8')).lessons;
const tests = [], test = (name,run) => tests.push({name,run});
const checked = r => { assert.ok(r && r.ok,r && (r.reason || r.error)); return r; };
const sort = values => [...new Set(values)].sort();
function setup(id,stage='concepts',index=0) {
  const c=runtime(),a=c.SubjectLearning.get('physics'),ctx=a.context(id);ctx.teaching.stage=stage;
  if(stage==='examples'){const e=a.courseExamples(id)[index];ctx.teaching.exampleKey=e.identity;ctx.teaching.example=e.legacyIndex;}
  return {c,a};
}
function enter(c,id){c.LearningUI.openCourse('physics',id);}
function panel(c,region){const prefix={concept:'加载深入讲解',diagram:'加载条件图解',example:'加载完整推导'}[region];const p=[...c.document.querySelectorAll('#view details')].find(n=>n.firstElementChild.textContent.startsWith(prefix));assert.ok(p);return p;}
function hidden(p){const b=body(p);assert.equal(b.hidden,true);assert.equal(b.textContent,'');assert.equal(b.querySelector('img,.worked-steps,.concept-block'),null);assert.equal(b.getAttribute('aria-hidden'),'true');}
function shown(p){assert.equal(p.open,true);assert.equal(body(p).hidden,false);}
function cleanEvidence(a,id){const ctx=a.context(id);return clone({exposures:ctx.exposures,exposureQuestions:ctx.exposureQuestions,referenceViews:ctx.referenceViews});}
function noAssessment(c,a){assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);for(const ctx of Object.values(a.state().contexts))assert.deepEqual(clone(ctx.responses),{});}
function contacts(c,a,id,region,source) {
  const expected=matrix[id][region],view=a.context(id).referenceViews.find(v=>v.source===source);assert.ok(view);
  assert.deepEqual(sort(clone(view.questionIds)),sort(expected.question_ids));
  for(const [field,edges] of [['sameQuestionExposures',expected.same],['crossQuestionExposures',expected.cross]]) {
    const actual=clone(view[field] || []).map(({sourceLesson,sourceRound,source,...edge})=>edge);assert.deepEqual(actual,edges);
  }
  const material=view.materialSnapshot,refs=material.reference_examples || material.example && material.example.reference_examples || [];
  assert.deepEqual(clone(refs),expected.mothers);
  for(const edge of expected.cross){const target=a.state().contexts[edge.knowledge_id];assert.ok(target);const receipt=target.referenceViews.find(v=>v.source==='cross-lesson:'+id+':'+source && v.questionIds.includes(edge.question_id));assert.ok(receipt);assert.equal(receipt.scope,edge.scope);assert.equal(target.referenceOnly,true);assert.equal(target.completedAt,'');assert.equal(target.readDone,false);assert.equal(target.startedAt,undefined);}
  return view;
}
function fullExample(c,a,id,index) {
  const p=panel(c,'example'),g=c.SCIENCE_GUIDES.guides[id],e=g.examples[index];shown(p);
  assert.equal(c.document.querySelectorAll('.worked-example').length,1);assert.equal(c.document.querySelectorAll('.worked-steps > li').length,8);
  const text=body(p).textContent;for(const value of [e.answer,e.transfer,...e.steps.map(s=>s.body)])assert.ok(text.includes(value));
  assert.equal(body(p).querySelectorAll('[data-physics-stage="solution"]').length,1);
  for(const edge of e.same_question_exposures)if(edge.scope==='partial-answer')assert.equal(text.includes(a.question(id,edge.question_id).answer),false,'partial own contact must not insert the complete related answer');
}

for(const id of ids) {
  test(id+': concept and original source text wait for durable save, preserving region strengths',async()=>{
    const {c,a}=setup(id),hold=deferred();c.Store.flush=()=>hold.promise;enter(c,id);await tick();
    hidden(panel(c,'concept'));hidden(panel(c,'diagram'));assert.equal(c.document.querySelector('.formula-box'),null);
    contacts(c,a,id,'concept','guide-concept:'+id);contacts(c,a,id,'diagram','guide-diagram:'+id);
    hold.resolve({ok:true});await tick();shown(panel(c,'concept'));const text=body(panel(c,'concept')).textContent,g=c.SCIENCE_GUIDES.guides[id];
    for(const value of [...g.scope,...g.recap,...g.pitfalls,...g.concept_review.map(v=>v.body)])assert.ok(text.includes(value));
    assert.ok(text.includes(c.Subjects.card('physics',id).what));assert.equal(c.document.querySelectorAll('.concept-block').length,8);
    assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);
    const saved=cleanEvidence(a,id);c.App.rerender();await tick();assert.deepEqual(cleanEvidence(a,id),saved);noAssessment(c,a);
  });
  for(const index of [0,1]) test(id+' example '+index+': only given SVG before save; complete reasoning and exact contacts afterward',async()=>{
    const {c,a}=setup(id,'examples',index),hold=deferred();c.Store.flush=()=>hold.promise;enter(c,id);await tick();hidden(panel(c,'example'));
    const given=c.document.querySelector('[data-physics-stage="given"]');assert.ok(given);assert.equal(given.getAttribute('data-physics-key'),(id.startsWith('PHY-EM-')?'em':'m')+id.slice(-2)+'-e'+(index+1)+'-given');
    assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);assert.equal(c.document.querySelector('.worked-steps'),null);
    const view=contacts(c,a,id,'example-'+index,'example:guide:'+index);assert.equal((view.materialSnapshot.example.reference_examples_contract),'physics-spring-electrostatics-five-v1');
    hold.resolve({ok:true});await tick();fullExample(c,a,id,index);
    assert.equal(a.courseExamples(id).length,2,'source mother merges with its full demonstration');
    const saved=cleanEvidence(a,id);c.App.rerender();await tick();assert.deepEqual(cleanEvidence(a,id),saved);
    checked(await c.Store.flush());const reload=runtime({mem:c.mem});assert.deepEqual(clone(reload.SubjectLearning.get('physics').state()),clone(a.state()));noAssessment(c,a);
  });
  test(id+': voluntary practice and imported paper show only exact question/context figures',async()=>{
    const {c,a}=setup(id,'practice');a.context(id).teaching.practiceCount=2;enter(c,id);await tick();
    const qs=a.questionIds(id).map(qid=>a.question(id,qid));assert.equal(c.document.querySelectorAll('.physics-question').length,2);
    for(const q of qs){const n=c.document.querySelector('[data-question-id="'+q.id+'"]');assert.ok(n.querySelector('[data-physics-stage="given"]'));assert.equal(n.textContent.includes(q.answer),false);}
    assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);assert.deepEqual(cleanEvidence(a,id),{exposures:{},exposureQuestions:{},referenceViews:[]});
    const p=checked(c.Papers.import({subject:'physics',title:'Controlled momentum QA '+id,year:2026,kind:'original',source:'Synthetic runtime fixture',minutes:5,total:2,questions:qs.map(q=>({...clone(q),points:1}))})).paper;
    const run=checked(c.Papers.start(p.id)).attempt;c.Store.get().ui.paperId=p.id;c.Store.get().ui.paperAttempt=run.id;c.App.go('paperStudy');
    for(const q of qs){const n=c.document.querySelector('.paper-question[data-question-id="'+q.id+'"]');assert.ok(n.querySelector('[data-physics-stage="given"]'));assert.equal(n.textContent.includes(q.answer),false);assert.equal(c.PhysicsKinematicsDiagrams.question({...clone(q),context:q.context+' changed'}),null);}
    assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);noAssessment(c,a);
  });
}

test('Partial same-question hint and direct core answer retain their distinct strengths',async()=>{
  const id=ids[0],{c,a}=setup(id,'practice');enter(c,id);await tick();
  const node=c.document.querySelector('.physics-question'),hint=[...node.querySelectorAll('details')].find(p=>p.firstElementChild.textContent==='需要一点提示');
  open(c,hint);await tick();assert.equal(a.context(id).referenceViews.find(v=>v.source==='hint:'+id+'-practice').sameQuestionExposures[0].scope,'partial-answer');
  const answer=[...node.querySelectorAll('details')].find(p=>p.firstElementChild.textContent==='查看答案与讲解');open(c,answer);await tick();shown(answer);
  assert.equal(a.context(id).referenceViews.find(v=>v.source==='question:'+id+'-practice').sameQuestionExposures[0].scope,'core-answer');noAssessment(c,a);
});
test('Save failure/rejection/pending keep solution DOM empty and the original gate retries',async()=>{
  for(const kind of ['transaction','failed','pending','rejected']){
    const id=ids[0],{c,a}=setup(id,'examples',1);if(kind==='transaction')c.failWrites(true);else c.Store.flush=async()=>{if(kind==='rejected')throw Error('Controlled rejection');return kind==='pending'?{ok:true,pending:true}:{ok:false,error:'Controlled failure'};};
    enter(c,id);await tick();hidden(panel(c,'example'));assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);
    if(kind==='transaction')assert.equal(a.context(id).referenceViews.length,0);
    c.failWrites(false);c.Store.flush=async()=>({ok:true});open(c,panel(c,'example'));await tick();fullExample(c,a,id,1);noAssessment(c,a);
  }
});
test('Malformed same-question, cross-question or mother contracts fail closed before any receipt',async()=>{
  const mutations=[g=>delete g.same_question_exposures,g=>g.example_same_question_exposures[1]=[],g=>g.examples[1].same_question_exposures=[],g=>g.concept_cross_question_exposures[0].scope='invalid',g=>g.examples[0].reference_examples=[null],g=>g.examples[0].reference_examples=new Array(1)];
  for(const change of mutations){const id=ids[0],{c,a}=setup(id,'examples',0);change(c.SCIENCE_GUIDES.guides[id]);enter(c,id);await tick();hidden(panel(c,'example'));assert.equal(a.context(id).referenceViews.length,0);assert.equal(Object.keys(a.state().contexts).length,1);}
});
test('Pending callbacks cannot show changed questions, source concepts, routes or rounds',async()=>{
  for(const change of ['navigation','round','question','source']){
    const id=ids[1],{c,a}=setup(id,change==='source'?'concepts':'examples',0),hold=deferred();c.Store.flush=()=>hold.promise;enter(c,id);await tick();const p=panel(c,change==='source'?'concept':'example');hidden(p);
    if(change==='navigation')c.App.go('today');if(change==='round'){checked(a.conceptReview(id,'understood',1));checked(a.retry(id,1));}if(change==='question')a.question(id,id+'-check').answer+=' Controlled revision';if(change==='source')c.Subjects.card('physics',id).formula+=' Controlled revision';
    hold.resolve({ok:true});await tick();hidden(p);assert.equal(p.open,false);
  }
});
test('Mother/same/cross contacts survive archived rounds and exclude copied-ID paper freshness',async()=>{
  const id=ids[1],{c,a}=setup(id);enter(c,id);await tick();
  const mother=c.SCIENCE_GUIDES.guides[id].concept_reference_examples[0];assert.equal(mother.scope,'partial-answer');assert.ok(mother.detail.includes('对称'));
  const original={...clone(mother.snapshot),id:'CONTROLLED-MOTHER-ALIAS'};assert.equal(c.LearningEvidence.seen(original),true);
  checked(a.conceptReview(id,'understood',1));checked(a.retry(id,1));checked(await c.Store.flush());const reload=runtime({mem:c.mem});assert.equal(reload.LearningEvidence.seen(original),true);
  assert.equal(reload.SubjectLearning.get('physics').context(id).history[0].referenceViews.find(v=>v.source==='guide-concept:'+id).sameQuestionExposures[0].scope,'core-answer');
  const fresh={...clone(original),id:'CONTROLLED-GENUINELY-NEW',prompt:'A distinct synthetic transfer question',answer:'Synthetic new answer'};assert.equal(reload.LearningEvidence.seen(fresh),false);
  const p=checked(reload.Papers.import({subject:'physics',title:'Controlled receipt freshness',year:2026,kind:'original',source:'Synthetic QA',minutes:5,total:2,questions:[original,fresh].map(q=>({...q,points:1}))})).paper;
  const run=checked(reload.Papers.start(p.id)).attempt;assert.equal(run.fresh[original.id],false);assert.equal(run.fresh[fresh.id],true);noAssessment(reload,reload.SubjectLearning.get('physics'));
});
test('Concurrent durable writes keep flush waiting for the newest queued state, including failure',async()=>{
  for(const fail of [false,true]) {
    const c=runtime();c.Store.get();const first=deferred(),second=deferred();let queue=Promise.resolve(),writes=0,finished=false;
    c.StorageDB={active:()=>true,save:()=>{const hold=writes++===0?first:second;queue=queue.then(()=>hold.promise);return queue;},flush:()=>queue};
    const waiting=c.Store.flush().then(r=>{finished=true;return r;});
    checked(c.Store.transaction(()=>{c.Store.get().ui.concurrentFixture='newer durable state';return {ok:true};}));
    first.resolve();await tick();assert.equal(finished,false,'the first durable barrier must not return the newer state as pending');assert.equal(writes,2);
    if(fail)second.reject(Error('Controlled second durable write failure'));else second.resolve();
    const result=await waiting;assert.equal(result.ok,!fail);if(!fail)assert.equal(result.pending,false);
  }
});
test('Submitted paper answers wait for durable contact and retain core strength without automatic grading',async()=>{
  const id=ids[1],{c,a}=setup(id,'practice'),q=a.question(id,id+'-practice');
  const paper=checked(c.Papers.import({subject:'physics',title:'Controlled paper durable answer',year:2026,kind:'original',source:'Synthetic QA',minutes:5,total:1,questions:[{...clone(q),points:1}]})).paper;
  const run=checked(c.Papers.start(paper.id)).attempt;run.drafts[q.id]='Synthetic written reasoning';checked(c.Papers.submit(run.id));
  const hold=deferred();c.Store.flush=()=>hold.promise;c.Store.get().ui.paperId=paper.id;c.Store.get().ui.paperAttempt=run.id;c.App.go('paperStudy');await tick();
  const p=[...c.document.querySelectorAll('#view details')].find(p=>p.firstElementChild.textContent.startsWith('加载本题解析'));hidden(p);assert.equal(c.document.querySelector('#view').textContent.includes(q.answer),false);
  assert.ok(c.document.querySelector('[data-physics-key="em01-e2-given"]'));assert.equal(run.referenceViews[0].sameQuestionExposures[0].scope,'core-answer');
  hold.resolve({ok:true});await tick();shown(p);assert.ok(body(p).textContent.includes(q.answer));assert.equal(run.responses[q.id].correct,null);noAssessment(c,a);
});
test('Remediation original and active answers stay empty until saved, and do not start the course',async()=>{
  const c=runtime(),a=c.SubjectLearning.get('physics'),id=ids[1],q=a.question(id,id+'-practice'),source=a.question(id,id+'-check'),rid='CONTROLLED-MOMENTUM-REMEDY';
  const remedy=c.Remediation.ensure(rid,'physics',source,{kind:'paper',title:'Synthetic QA',paper:'controlled',attempt:'controlled'});
  const pool=c.LearningEvidence.pool;c.LearningEvidence.pool=()=>[q];checked(c.Remediation.start(rid));c.LearningEvidence.pool=pool;
  c.StudyUI.openRemedy(rid);const panels=[...c.document.querySelectorAll('#view details')].filter(p=>p.firstElementChild.textContent==='查看答案与讲解');assert.equal(panels.length,2);panels.forEach(hidden);
  assert.equal(c.document.querySelector('#view').textContent.includes(source.answer),false);assert.equal(c.document.querySelector('#view').textContent.includes(q.answer),false);
  const hold=deferred();c.Store.flush=()=>hold.promise;panels.forEach(p=>open(c,p));await tick();panels.forEach(hidden);
  assert.equal(remedy.referenceViews.length,2);assert.ok(remedy.referenceViews.every(v=>v.sameQuestionExposures[0].scope==='core-answer'));
  assert.equal(Object.keys(a.state().contexts).length,0,'remediation receipt does not create or start a course context');
  hold.resolve({ok:true});await tick();panels.forEach(shown);assert.ok(body(panels[0]).textContent.includes(source.answer));assert.ok(body(panels[1]).textContent.includes(q.answer));noAssessment(c,a);
});
test('A partial same-question concept remains partial after the training core contact is added',async()=>{
  const id=ids[1],{c,a}=setup(id,'practice');checked(a.exposeGuideRegion(id,'concept',1));checked(a.exposeExample(id,'guide:1',1));
  const views=a.context(id).referenceViews;
  const partial=views.find(v=>v.source==='guide-concept:'+id).sameQuestionExposures.find(r=>r.question_id===id+'-practice');
  const core=views.find(v=>v.source==='example:guide:1').sameQuestionExposures.find(r=>r.question_id===id+'-practice');
  assert.equal(partial.scope,'partial-answer');assert.equal(core.scope,'core-answer');noAssessment(c,a);
});
test('Paper and remediation reference flush failures remain empty and can retry without rewriting originals',async()=>{
  for(const route of ['paper','remediation']) {
    const c=runtime(),a=c.SubjectLearning.get('physics'),id=ids[1],q=a.question(id,id+'-practice');let p;
    c.Store.flush=async()=>({ok:false,error:'Controlled reference save failure'});
    if(route==='paper') {
      const paper=checked(c.Papers.import({subject:'physics',title:'Controlled failed paper reference',year:2026,kind:'original',source:'Synthetic QA',minutes:5,total:1,questions:[{...clone(q),points:1}]})).paper;
      const run=checked(c.Papers.start(paper.id)).attempt;run.drafts[q.id]='Synthetic reasoning';checked(c.Papers.submit(run.id));c.Store.get().ui.paperId=paper.id;c.Store.get().ui.paperAttempt=run.id;c.App.go('paperStudy');
      p=[...c.document.querySelectorAll('#view details')].find(p=>p.firstElementChild.textContent.startsWith('加载本题解析'));
    } else {
      const r=c.Remediation.ensure('CONTROLLED-FAILED-REMEDY','physics',a.question(id,id+'-check'),{kind:'paper',title:'Synthetic QA'}),pool=c.LearningEvidence.pool;c.LearningEvidence.pool=()=>[q];checked(c.Remediation.start(r.id));c.LearningEvidence.pool=pool;c.StudyUI.openRemedy(r.id);
      p=[...c.document.querySelectorAll('#view details')].filter(p=>p.firstElementChild.textContent==='查看答案与讲解').at(-1);open(c,p);
    }
    await tick();hidden(p);assert.equal(p.open,false);assert.equal(c.document.querySelector('#view').textContent.includes(q.answer),false);
    c.Store.flush=async()=>({ok:true});open(c,p);await tick();shown(p);assert.ok(body(p).textContent.includes(q.answer));assert.equal(a.question(id,q.id).answer,q.answer);
  }
});

(async()=>{const results=[];for(const {name,run} of tests){try{await run();results.push({name,status:'passed'});console.log('PASS '+name);}catch(e){results.push({name,status:'failed',error:e.stack});console.error('FAIL '+name+'\n'+e.stack);process.exitCode=1;}}
  const report={suite:'physics-spring-electrostatics-runtime',controlled_dom:true,native_indexeddb:false,full_repository_suite:false,passed:results.filter(r=>r.status==='passed').length,failed:results.filter(r=>r.status==='failed').length,total:results.length,results};if(process.env.QA_REPORT)fs.writeFileSync(process.env.QA_REPORT,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({suite:report.suite,passed:report.passed,failed:report.failed,total:report.total}));})();
