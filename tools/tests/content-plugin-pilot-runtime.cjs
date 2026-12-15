/* Bounded tests of the actual unified UI and additive same/cross receipts.
 * Uses the repository's existing linkedom/localStorage harness; native browser
 * and IndexedDB coverage is reported by physics-capacitors-deflection-browser.py.
 */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { runtime, clone, click, open, body, tick, deferred, root } = require('./content-plugin-runtime-harness.cjs');
const ids = ['PHY-EM-0015','PHY-EM-0016','PHY-EM-0017','PHY-EM-0018','PHY-EM-0019'];
const matrix = JSON.parse(fs.readFileSync(path.join(root,'docs/reviews/content-plugin-pilot-20261006/region-matrix.json'),'utf8')).lessons;
const figureMatrix = JSON.parse(fs.readFileSync(path.join(root,'docs/reviews/content-plugin-pilot-20261006/figures.json'),'utf8'));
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

function exactQuestionFigure(c,node,q) {
  const rows=figureMatrix.questions;
  assert.deepEqual(sort(rows.map(row=>row.question_id)),sort(ids.filter(id=>id!=='PHY-EM-0017').map(id=>id+'-practice')),'only the five exact training prompts have figure mappings');
  const expected=rows.find(row=>row.question_id===q.id && row.prompt===q.prompt && (row.context||'')===(q.context||''));
  const actual=clone(c.PHYSICS_KINEMATICS_FIGURES.questions).find(row=>row.question_id===q.id);
  const images=node.querySelectorAll('.physics-kinematics-figure');
  if(q.id.endsWith('-practice') && q.knowledge_id!=='PHY-EM-0017') {
    assert.ok(expected,'training figure must exist, so absent mappings cannot pass');assert.deepEqual(actual,expected);
    assert.equal(expected.given,'em'+q.knowledge_id.slice(-2)+'-e2-given');assert.equal(images.length,1);
    assert.equal(images[0].getAttribute('data-physics-key'),expected.given);assert.equal(images[0].getAttribute('data-physics-stage'),'given');
  } else {
    assert.ok(q.id.endsWith('-check') || q.knowledge_id==='PHY-EM-0017');assert.equal(expected,undefined);assert.equal(actual,undefined);assert.equal(images.length,0,'concept check must not borrow its inherited mother-context figure');
    if(['PHY-EM-0008-check','PHY-EM-0009-check'].includes(q.id)) {
      assert.equal(node.querySelector('[data-physics-key]'),null,'EM8 zero-slope and EM9 charged-cavity checks must never display nonzero-slope/empty-cavity mother figures');
      assert.ok(node.textContent.includes(q.prompt),'the actual check question remains visible');
    }
  }
  assert.equal(node.textContent.includes(q.answer),false);
  assert.equal(c.PhysicsKinematicsDiagrams.question({...clone(q),prompt:q.prompt+' changed'}),null);
  assert.equal(c.PhysicsKinematicsDiagrams.question({...clone(q),context:(q.context||'')+' changed'}),null);
}

for(const id of ids) {
  test(id+': concept and original source text wait for durable save, preserving region strengths',async()=>{
    const {c,a}=setup(id),hold=deferred();c.Store.flush=()=>hold.promise;enter(c,id);await tick();
    hidden(panel(c,'concept'));hidden(panel(c,'diagram'));assert.equal(c.document.querySelector('.formula-box'),null);
    contacts(c,a,id,'concept','guide-concept:'+id);contacts(c,a,id,'diagram','guide-diagram:'+id);
    hold.resolve({ok:true});await tick();shown(panel(c,'concept'));const text=body(panel(c,'concept')).textContent,g=c.SCIENCE_GUIDES.guides[id];
    for(const value of [...g.scope,...g.recap,...g.pitfalls,...g.concept_review.map(v=>v.body)])assert.ok(text.includes(value));
    assert.ok(text.includes(c.Subjects.card('physics',id).what));assert.equal(c.document.querySelectorAll('.concept-block').length,8);
    assert.equal(c.document.querySelectorAll('[data-physics-stage="solution"]').length,id==='PHY-EM-0014'?1:0);
    const saved=cleanEvidence(a,id);c.App.rerender();await tick();assert.deepEqual(cleanEvidence(a,id),saved);noAssessment(c,a);
  });
  for(const index of [0,1]) test(id+' example '+index+': only given SVG before save; complete reasoning and exact contacts afterward',async()=>{
    const {c,a}=setup(id,'examples',index),hold=deferred();c.Store.flush=()=>hold.promise;enter(c,id);await tick();hidden(panel(c,'example'));
    const given=c.document.querySelector('[data-physics-stage="given"]');if(c.SCIENCE_GUIDES.guides[id].examples[index].persist_question_preview)assert.equal(given,null);else {assert.ok(given);assert.equal(given.getAttribute('data-physics-key'),(id.startsWith('PHY-EM-')?'em':'m')+id.slice(-2)+'-e'+(index+1)+'-given');}
    assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);assert.equal(c.document.querySelector('.worked-steps'),null);
    const view=contacts(c,a,id,'example-'+index,'example:guide:'+index);assert.equal((view.materialSnapshot.example.reference_examples_contract),'physics-content-plugin-v1');
    hold.resolve({ok:true});await tick();fullExample(c,a,id,index);
    assert.equal(a.courseExamples(id).length,2,'source mother merges with its full demonstration');
    const saved=cleanEvidence(a,id);c.App.rerender();await tick();assert.deepEqual(cleanEvidence(a,id),saved);
    checked(await c.Store.flush());const reload=runtime({mem:c.mem});assert.deepEqual(clone(reload.SubjectLearning.get('physics').state()),clone(a.state()));noAssessment(c,a);
  });
  test(id+': voluntary practice and imported paper show only exact question/context figures',async()=>{
    const {c,a}=setup(id,'practice');a.context(id).teaching.practiceCount=2;enter(c,id);await tick();
    const qs=a.questionIds(id).map(qid=>a.question(id,qid));assert.equal(c.document.querySelectorAll('.physics-question').length,2);
    for(const q of qs){const n=c.document.querySelector('[data-question-id="'+q.id+'"]');exactQuestionFigure(c,n,q);}
    assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);assert.deepEqual(cleanEvidence(a,id),{exposures:{},exposureQuestions:{},referenceViews:[]});
    const p=checked(c.Papers.import({subject:'physics',title:'Controlled potential QA '+id,year:2026,kind:'original',source:'Synthetic runtime fixture',minutes:5,total:2,questions:qs.map(q=>({...clone(q),points:1}))})).paper;
    const run=checked(c.Papers.start(p.id)).attempt;c.Store.get().ui.paperId=p.id;c.Store.get().ui.paperAttempt=run.id;c.App.go('paperStudy');
    for(const q of qs){const n=c.document.querySelector('.paper-question[data-question-id="'+q.id+'"]');exactQuestionFigure(c,n,q);}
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
  for(const change of mutations){const id=ids[1],{c,a}=setup(id,'examples',0);change(c.SCIENCE_GUIDES.guides[id]);enter(c,id);await tick();hidden(panel(c,'example'));assert.equal(a.context(id).referenceViews.length,0);assert.equal(Object.keys(a.state().contexts).length,1);}
});
test('Pending callbacks cannot show changed questions, source concepts, routes or rounds',async()=>{
  for(const change of ['navigation','round','question','source']){
    const id=ids[1],{c,a}=setup(id,change==='source'?'concepts':'examples',0),hold=deferred();c.Store.flush=()=>hold.promise;enter(c,id);await tick();const p=panel(c,change==='source'?'concept':'example');hidden(p);
    if(change==='navigation')c.App.go('today');if(change==='round'){checked(a.conceptReview(id,'understood',1));checked(a.retry(id,1));}if(change==='question')a.question(id,id+'-check').answer+=' Controlled revision';if(change==='source')c.Subjects.card('physics',id).formula+=' Controlled revision';
    hold.resolve({ok:true});await tick();hidden(p);assert.equal(p.open,false);
  }
});
test('All batch mother/same/cross contacts survive archived rounds and exclude copied-ID freshness',async()=>{
  for(const id of ids) {
    const {c,a}=setup(id);enter(c,id);await tick();
    const mothers=c.SCIENCE_GUIDES.guides[id].concept_reference_examples;
    const originals=mothers.map((mother,index)=>({...clone(mother.snapshot),id:'CONTROLLED-MOTHER-ALIAS-'+index}));
    for(const original of originals)assert.equal(c.LearningEvidence.seen(original),true,'viewed mother content must be seen even with a copied ID');
    const bank=matrix[id].concept.question_ids.map((qid,index)=>({...clone(a.referenceQuestion(id,qid)),id:'CONTROLLED-BANK-ALIAS-'+index}));
    for(const original of bank)assert.equal(c.LearningEvidence.seen(original),true,'same/cross question content must not regain freshness by copied ID');
    checked(a.conceptReview(id,'understood',1));checked(a.retry(id,1));checked(await c.Store.flush());const reload=runtime({mem:c.mem});
    for(const original of [...originals,...bank])assert.equal(reload.LearningEvidence.seen(original),true);
    assert.deepEqual(clone(reload.SubjectLearning.get('physics').context(id).history[0].referenceViews.find(v=>v.source==='guide-concept:'+id).sameQuestionExposures).map(({sourceLesson,sourceRound,source,...edge})=>edge),matrix[id].concept.same);
    const fresh={...clone(originals[0]),id:'CONTROLLED-GENUINELY-NEW',prompt:'A distinct synthetic transfer question',answer:'Synthetic new answer'};assert.equal(reload.LearningEvidence.seen(fresh),false);
    const p=checked(reload.Papers.import({subject:'physics',title:'Controlled receipt freshness '+id,year:2026,kind:'original',source:'Synthetic QA',minutes:5,total:originals.length+bank.length+1,questions:[...originals,...bank,fresh].map(q=>({...q,points:1}))})).paper;
    const run=checked(reload.Papers.start(p.id)).attempt;
    for(const original of [...originals,...bank])assert.equal(run.fresh[original.id],false);
    assert.equal(run.fresh[fresh.id],true);noAssessment(reload,reload.SubjectLearning.get('physics'));
  }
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
  assert.ok(c.document.querySelector('[data-physics-key="em16-e2-given"]'));assert.equal(run.referenceViews[0].sameQuestionExposures[0].scope,'core-answer');
  hold.resolve({ok:true});await tick();shown(p);assert.ok(body(p).textContent.includes(q.answer));assert.equal(run.responses[q.id].correct,null);noAssessment(c,a);
});
test('Remediation original and active answers stay empty until saved, and do not start the course',async()=>{
  const c=runtime(),a=c.SubjectLearning.get('physics'),id=ids[1],q=a.question(id,id+'-practice'),source=a.question(id,id+'-check'),rid='CONTROLLED-POTENTIAL-REMEDY';
  const remedy=c.Remediation.ensure(rid,'physics',source,{kind:'paper',title:'Synthetic QA',paper:'controlled',attempt:'controlled'});
  const pool=c.LearningEvidence.pool;c.LearningEvidence.pool=()=>[q];checked(c.Remediation.start(rid));c.LearningEvidence.pool=pool;
  c.StudyUI.openRemedy(rid);const panels=[...c.document.querySelectorAll('#view details')].filter(p=>p.firstElementChild.textContent==='查看答案与讲解');assert.equal(panels.length,2);panels.forEach(hidden);
  assert.equal(c.document.querySelector('#view').textContent.includes(source.answer),false);assert.equal(c.document.querySelector('#view').textContent.includes(q.answer),false);
  const hold=deferred();c.Store.flush=()=>hold.promise;panels.forEach(p=>open(c,p));await tick();panels.forEach(hidden);
  assert.equal(remedy.referenceViews.length,2);assert.ok(remedy.referenceViews.every(v=>v.sameQuestionExposures[0].scope==='core-answer'));
  assert.equal(Object.keys(a.state().contexts).length,0,'remediation receipt does not create or start a course context');
  hold.resolve({ok:true});await tick();panels.forEach(shown);assert.ok(body(panels[0]).textContent.includes(source.answer));assert.ok(body(panels[1]).textContent.includes(q.answer));noAssessment(c,a);
});
test('Every partial same-question concept stays partial after its direct core answer is read',async()=>{
  let checkedRows=0;
  for(const id of ids)for(const edge of matrix[id].concept.same.filter(r=>r.scope==='partial-answer')) {
    const {c,a}=setup(id,'practice');checked(a.exposeGuideRegion(id,'concept',1));
    checked(a.expose(id,[edge.question_id],'question:'+edge.question_id,1));
    const views=a.context(id).referenceViews;
    assert.equal(views.find(v=>v.source==='guide-concept:'+id).sameQuestionExposures.find(r=>r.question_id===edge.question_id).scope,'partial-answer');
    assert.equal(views.find(v=>v.source==='question:'+edge.question_id).sameQuestionExposures[0].scope,'core-answer');
    noAssessment(c,a);checkedRows++;
  }
  assert.ok(checkedRows>0,'at least one batch concept must exercise partial strength');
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

test('All given figures and image-error fallbacks remain condition-only before durable save',async()=>{
  for(const id of ids)for(const index of [0,1]) {
    const {c,a}=setup(id,'examples',index),hold=deferred();c.Store.flush=()=>hold.promise;enter(c,id);await tick();
    const key='em'+id.slice(-2)+'-e'+(index+1)+'-given',figure=c.document.querySelector('[data-physics-key="'+key+'"]');
    if(c.SCIENCE_GUIDES.guides[id].examples[index].persist_question_preview){assert.equal(figure,null);hidden(panel(c,'example'));hold.resolve({ok:true});await tick();assert.ok(c.document.querySelector('[data-physics-key="'+key+'"]'));fullExample(c,a,id,index);continue;}
    const item=c.PHYSICS_KINEMATICS_FIGURES.figures[key],img=figure.querySelector('img'),fallback=figure.querySelector('p.hint');
    assert.equal(img.getAttribute('alt'),item.description);assert.equal(fallback.textContent,item.description);
    assert.equal(item.stage,'given');assert.equal(figure.querySelector('[data-physics-stage="solution"]'),null);
    img.dispatchEvent(new c.Event('error'));assert.equal(fallback.getAttribute('role'),'status');
    assert.equal(fallback.textContent,'图片暂未加载，保留完整文字条件：'+item.description);
    assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);hidden(panel(c,'example'));
    const e=c.SCIENCE_GUIDES.guides[id].examples[index];assert.equal(figure.textContent.includes(e.answer),false);
    for(const target of [a.question(id,id+'-check'),a.question(id,id+'-practice')]) {
      assert.equal(c.PhysicsKinematicsDiagrams.question({...clone(target),prompt:target.prompt+' changed'}),null);
      assert.equal(c.PhysicsKinematicsDiagrams.question({...clone(target),context:(target.context||'')+' changed'}),null);
    }
    hold.resolve({ok:true});await tick();fullExample(c,a,id,index);noAssessment(c,a);
  }
});
test('The previous EM4 to EM5 partial contact is preserved after EM5 own core material and reload',async()=>{
  const c=runtime(),a=c.SubjectLearning.get('physics');checked(a.exposeExample('PHY-EM-0004','guide:1',1));
  const target=a.context('PHY-EM-0005'),source='cross-lesson:PHY-EM-0004:example:guide:1';
  const original=clone(target.referenceViews.find(v=>v.source===source));assert.ok(original);assert.equal(original.scope,'partial-answer');
  assert.equal(target.referenceOnly,true);assert.equal(target.startedAt,undefined);assert.equal(target.completedAt,'');assert.equal(target.readDone,false);
  checked(a.exposeExample('PHY-EM-0005','guide:1',1));
  assert.deepEqual(clone(target.referenceViews.find(v=>v.source===source)),original);
  assert.equal(target.referenceViews.find(v=>v.source==='example:guide:1').sameQuestionExposures.find(v=>v.question_id==='PHY-EM-0005-practice').scope,'core-answer');
  checked(await c.Store.flush());const restored=runtime({mem:c.mem}).SubjectLearning.get('physics').context('PHY-EM-0005');
  assert.deepEqual(clone(restored.referenceViews.find(v=>v.source===source)),original);noAssessment(c,a);
});
test('Old responses drafts history completion and unknown state survive all new lessons and reload',async()=>{
  const c=runtime(),a=c.SubjectLearning.get('physics'),old=a.context('PHY-MECH-0038');
  old.round=4;old.readDone=true;old.completedAt='2026-09-25T08:00:00Z';old.dueDate='2026-10-10';
  old.responses['PHY-MECH-0038-practice']={value:'保留旧作答',correct:null,review:'again'};old.drafts['PHY-MECH-0038-check']='保留旧草稿';
  old.legacyUnrecognized={keep:true};old.history=[{round:3,reflection:'保留旧复习',referenceViews:[{source:'legacy-extension',snapshots:{},materialSnapshot:{reference_examples:{keep:true}}}]}];
  const before=clone(old);
  for(const id of ids){checked(a.exposeGuideRegion(id,'concept',1));checked(a.exposeExample(id,'guide:0',1));checked(a.exposeExample(id,'guide:1',1));}
  checked(await c.Store.flush());const restored=runtime({mem:c.mem});assert.deepEqual(clone(restored.SubjectLearning.get('physics').context('PHY-MECH-0038')),before);
  assert.equal(restored.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(restored.Store.get().masteryEvidence),[]);
  for(const id of ids){const current=restored.SubjectLearning.get('physics').context(id);assert.equal(current.completedAt,'');assert.equal(current.readDone,false);assert.deepEqual(clone(current.responses),{});}
});

test('Pending and failed example gates and voluntary practice show only neutral stage recap',async()=>{
  for(const id of ids)for(const state of ['pending','failed','practice']) {
    const {c,a}=setup(id,state==='practice'?'practice':'examples',1),hold=deferred();
    if(state==='pending')c.Store.flush=()=>hold.promise;
    if(state==='failed')c.Store.flush=async()=>({ok:false,error:'Controlled recap gate failure'});
    enter(c,id);await tick();
    const recap=c.document.querySelector('.course-recap');assert.ok(recap);
    const guide=c.SCIENCE_GUIDES.guides[id],card=c.Subjects.card('physics',id);
    assert.ok(guide.neutral_stage_recap);assert.ok(recap.textContent.includes(guide.neutral_stage_recap));
    for(const value of card.conditions || [])assert.equal(recap.textContent.includes(value),false,'stage recap may not expose source condition or method');
    for(const qid of a.questionIds(id))assert.equal(recap.textContent.includes(a.question(id,qid).answer),false);
    if(state!=='practice'){hidden(panel(c,'example'));assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);}
    if(state==='pending'){hold.resolve({ok:true});await tick();}
    noAssessment(c,a);
  }
});

test('Existing EM11 guide and selected old example remain accessible without changing old learning position',async()=>{
  const c=runtime(),a=c.SubjectLearning.get('physics'),id='PHY-EM-0011',old=a.context(id),g=clone(c.SCIENCE_GUIDES.guides[id]);
  old.round=3;old.teaching.stage='examples';old.teaching.example=1;old.teaching.exampleKey=a.courseExamples(id)[1].identity;old.readDone=true;old.completedAt='2026-09-30T12:00:00Z';
  old.responses[id+'-check']={value:'旧作答',correct:null};old.drafts[id+'-practice']='旧草稿';old.history=[{round:2,reflection:'旧反思'}];old.unknownKeep={value:7};
  const before=clone(old), examples=clone(a.courseExamples(id));
  for(const kid of ids){checked(a.exposeGuideRegion(kid,'concept',1));checked(a.exposeExample(kid,'guide:0',1));checked(a.exposeExample(kid,'guide:1',1));}
  checked(await c.Store.flush());const reload=runtime({mem:c.mem}),ra=reload.SubjectLearning.get('physics'),restored=ra.context(id);
  for(const k of ['round','teaching','readDone','completedAt','responses','drafts','history','unknownKeep'])assert.deepEqual(clone(restored[k]),before[k],k);
  assert.deepEqual(clone(reload.SCIENCE_GUIDES.guides[id]),g);assert.deepEqual(clone(ra.courseExamples(id)),examples);
  assert.equal(g.reference_examples_contract,undefined);assert.equal(g.examples.length,2);assert.equal(g.examples.reduce((n,e)=>n+e.steps.length,0),9);
  enter(reload,id);await tick();assert.equal(ra.context(id).teaching.example,1);assert.equal(ra.context(id).teaching.exampleKey,before.teaching.exampleKey);assert.ok(reload.document.querySelector('#view').textContent.includes(g.examples[1].problem));
});

test('Registry absence, wrong adapter, ownership, head or contract fail closed before recording',async()=>{
  const changes=[c=>delete c.SCIENCE_GUIDES.content_plugins,c=>c.SCIENCE_GUIDES.content_plugins.schema='unknown',c=>c.SCIENCE_GUIDES.content_plugins.packages['physics-forces-current-circuits-five'].adapter='script',c=>c.SCIENCE_GUIDES.content_plugins.packages['physics-forces-current-circuits-five'].knowledge_ids=[],c=>c.SCIENCE_GUIDES.content_plugins.packages['physics-forces-current-circuits-five'].author_head='wrong',c=>c.SCIENCE_GUIDES.guides[ids[0]].content_package='unknown',c=>c.SCIENCE_GUIDES.guides[ids[0]].examples[0].steps[0].body+=' mixed build',c=>c.PHYSICS_KINEMATICS_FIGURES.figures['em15-e1-given'].description+=' mixed build'];
  for(const change of changes)for(const stage of ['concepts','examples']){
    const {c,a}=setup(ids[0],stage,0);change(c);enter(c,ids[0]);await tick();hidden(panel(c,stage==='concepts'?'concept':'example'));assert.equal(a.context(ids[0]).referenceViews.length,0);noAssessment(c,a);
  }
});

test('Declarative wiring produces the same runtime semantics as fixed-ID manual integration',async()=>{
  let transformed=0;const scriptTransform=(file,source)=>{
    if(file!=='js/core/subjects.js')return source;transformed++;
    // The existing manual route scopes specific physics IDs and a fixed accepted contract.
    // Replace only the plugin seam in this test, leaving every authoritative service intact.
    source=source.replace(/function physicsContentPluginDeclared\(id\) \{[\s\S]*?\n    \}/, 'function physicsContentPluginDeclared(id) { return sid === "physics" && '+JSON.stringify(ids)+'.indexOf(id) >= 0; }');
    return source.replace('function physicsContentPluginValid(id) { return contentPackageValid(id); }','function physicsContentPluginValid(id) { return true; }').replace(/function contentPackageValid\(id\) \{[\s\S]*?\n  \}/, 'function contentPackageValid(id) { return true; }');
  };
  for(const id of ids){
    const c=runtime(),manual=runtime({scriptTransform}),a=c.SubjectLearning.get('physics'),b=manual.SubjectLearning.get('physics');
    delete manual.SCIENCE_GUIDES.content_plugins;assert.ok(transformed>0);assert.equal(manual.ContentPackages.valid(id),true);assert.equal(c.ContentPackages.valid(id),true);
    assert.deepEqual(clone(a.courseExamples(id)),clone(b.courseExamples(id)));
    for(const target of [c,manual]){const api=target.SubjectLearning.get('physics');enter(target,id);await tick();api.context(id).teaching.stage='examples';for(const item of api.courseExamples(id)){api.context(id).teaching.exampleKey=item.identity;enter(target,id);await tick();}checked(api.conceptReview(id,'understood',1));checked(api.retry(id,1));checked(await target.Store.flush());}
    assert.deepEqual(clone(a.state()),clone(b.state()));
    assert.deepEqual(clone(c.Store.get().masteryEvidence),clone(manual.Store.get().masteryEvidence));
    assert.deepEqual(clone(c.Store.get().question_attempts),clone(manual.Store.get().question_attempts));
    for(const q of Object.values(c.PHYSICS_CONTENT.questions))assert.equal(c.LearningEvidence.seen(q),manual.LearningEvidence.seen(q));
  }
});

(async()=>{const results=[];for(const {name,run} of tests){try{await run();results.push({name,status:'passed'});console.log('PASS '+name);}catch(e){results.push({name,status:'failed',error:e.stack});console.error('FAIL '+name+'\n'+e.stack);process.exitCode=1;}}
  const report={suite:'content-plugin-pilot-runtime',controlled_dom:true,native_indexeddb:false,full_repository_suite:false,passed:results.filter(r=>r.status==='passed').length,failed:results.filter(r=>r.status==='failed').length,total:results.length,results};if(process.env.QA_REPORT)fs.writeFileSync(process.env.QA_REPORT,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({suite:report.suite,passed:report.passed,failed:report.failed,total:report.total}));})();
