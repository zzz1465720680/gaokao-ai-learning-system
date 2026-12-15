'use strict';
// 每个场景均在内存沙箱中运行，不读取桌面端存档。
const assert = require('node:assert/strict');
const { makeRuntime, runScriptCached } = require('./runtime.cjs');

function createEnv() {
  const { ctx } = makeRuntime();
  [
    'js/core/exam_methods.js', 'js/core/review_policy.js',
    'js/data/physics.js',
    'js/data/math.js',
    'js/data/chemistry.js',
    'js/data/biology.js',
    'js/data/chinese.js',
    'js/data/subjectConnections.js',
    'js/data/unifiedLessons.js',
    'js/core/subjects.js',
    'js/core/review_selector.js',
    'js/data/questionBank5.js',
    'js/core/qbank5.js',
    'js/core/papers.js',
    'js/data/physicsChecks.js',
    'js/core/learning_checks.js',
    'js/core/remediation.js',
    'js/core/study_flow.js',
    'js/core/wrongbook.js',
    'js/core/mastery.js'
  ].forEach((f) => runScriptCached(ctx, f));
  ctx.Store.resetAll();
  return ctx;
}
const ctx=createEnv(), RP=ctx.ReviewPolicy, EM=ctx.ExamMethods, F=ctx.StudyFlow, C=ctx.CourseContent, U=ctx.UNIFIED_LESSONS, E=ctx.LearningEvidence;

const k='GRAM-0001', mid=k+'-F04', id=k+'-P18';
const day=ctx.Physics.dayKey(), old=new Date(Date.now()-3*86400000).toISOString();
const six=['chinese','math','english','physics','chemistry','biology'];
const total=p=>p.items.reduce((v,x)=>v+x.minutes,0);
const methods=(key,ref,r)=>Array.from(EM.matching(key,{id:key+'-'+ref},r),m=>m.id);
function scenario(name,fn){
  ctx.Store.resetAll();
  fn();
  console.log('通过',name);
}
scenario('台账按空定位，题干已变不猜考法，后置与待核不当作新题',()=>{
  assert.equal(EM.suggest(k,U.question_index[id]),mid);
  assert.equal(EM.suggest(k,{...U.question_index[id],stem:'题面已修改'}),'');
  assert.deepEqual(methods(k,'P17',{wrongBlanks:[{index:1}]}),[k+'-F01']);
  assert.deepEqual(methods(k,'P17',{wrongBlanks:[{index:2}]}),[k+'-F08']);
  assert.ok(EM.held(k,U.question_index[k+'-P16']));
  assert.ok(EM.held('GRAM-0004',U.question_index['GRAM-0004-P08']));
  assert.ok(!EM.held(k,U.question_index[id]));
  assert.deepEqual(methods(k,'P18'),[mid]);
});
scenario('首学到复习实际作答，草稿不冒充历史，已提交题不再出给卷面补习',()=>{
  const c=C.context('K:'+k);
  c.responses[id]={correct:false,snapshot:U.question_index[id]};
  c.completedAt=old; c.dueDate=day;
  assert.ok(C.retry('K:'+k).ok);
  assert.deepEqual(Array.from(c.reviewQuestions.filter(x=>x.reviewSource==='wrong-retry'),x=>x.id),[id]);
  const fresh=c.reviewQuestions.find(x=>x.id===k+'-P19');
  assert.ok(fresh && fresh.reviewExposure==='unseen' && EM.matchesTarget(k,fresh,mid));
  for (const q of C.questions('K:'+k)) {
    c.drafts[q.id]=q.answer;
    assert.ok(C.submit('K:'+k,q.id,q.answer).ok);
    assert.equal(c.responses[q.id].reviewExposure,q.id===id?'retry':'unseen');
    assert.ok(E.seen(q));
  }
  const ev=RP.evaluateRound('english',k,c,c);
  assert.equal(ev.verification,'correct');
  assert.equal(ev.repeatedIds.length,1);
  assert.ok(EM.feedback(k,c,ev).includes(EM.method(k,mid).name));
  assert.ok(C.selfCheck('K:'+k,'understood',2).ok);
  const r=ctx.Remediation.ensure('paper:demo:q','english',U.question_index[id],{kind:'paper'});
  assert.equal(r.examMethodId,mid);
  assert.ok(!ctx.Remediation.canRetest(r));
  const snap=ctx.Store.exportMobileSnapshot().payload;
  assert.equal(snap.contentLearning.contexts['K:'+k].responses[id].reviewExposure,'retry');
  assert.equal(snap.remediation.items[r.id].examMethodId,mid);
});
scenario('E1 跨课全错、熟题、帮助、自评及未见题证据各自独立',()=>{
  const a='MATH-LOGIC-0002',b='MATH-LOGIC-0004';
  function evaluate(owner, mark, correct, extra={}) {
    const q={id:'probe',reviewOwner:owner,knowledge_id:owner,reviewSource:'retest',reviewExposure:mark};
    const row={round:4,reviewQuestions:[q],responses:{probe:{snapshot:q,correct,graded:true,...extra}}};
    return RP.computeNextSchedule('math',a,row,{baseDay:day,isUnified:true});
  }
  for (const correct of [false,true]) {
    const s=evaluate(b,'unseen',correct);
    assert.ok(!s.evaluation.isClean && !s.shouldResolveReviews && !s.evaluation.hasAnyOwnWrong);
    assert.equal(s.evaluation.verification,'pending');
    assert.equal(s.evaluation.ownTotal,0);
    assert.equal(s.days,2);
  }
  assert.equal(evaluate(a,'seen',true).evaluation.verification,'retained');
  assert.equal(evaluate(a,'seen',true).days,5);
  assert.equal(evaluate(a,'unknown',true).evaluation.verification,'pending');
  assert.equal(evaluate(a,'unseen',true,{help_level:1}).evaluation.verification,'assisted');
  assert.equal(evaluate(a,'unseen',true,{selfReported:true}).evaluation.verification,'pending');
  assert.ok(evaluate(a,'unseen',true).shouldResolveReviews);
});
for(const sid of ['english','math'])scenario('E2 '+sid+' 七道转入，六道已分配，一道跨轮保留',()=>{
  const en=sid==='english',kid=en?k:'MATH-LOGIC-0004',api=ctx.SubjectLearning.get('math');
  const current=()=>en?C.context('K:'+kid):api.context(kid);
  const c=current();c.completedAt=old;c.dueDate=day;
  for(let i=0;i<7;i++) RP.routeCrossLessonWrong(sid,en?'GRAM-0002':'MATH-LOGIC-0001',
    {id:kid+'-TEST'+i,knowledge_id:kid,type:'mcq',stem:'回归样本'+i,options:['甲','乙'],answer:'A'},2);
  assert.equal(c.incomingWrongs.length,7);
  assert.ok((en?C.retry('K:'+kid):api.retry(kid,1)).ok);
  const n=current();
  assert.equal(n.assignedIncomingWrongs.length,6);
  assert.equal(n.incomingWrongs.length,1);
  RP.consumeIncomingWrongs(sid,kid,n);
  assert.equal(RP.getIncomingWrongs(sid,kid,n).length,1);
  assert.equal(new Set(n.assignedIncomingWrongs.concat(n.incomingWrongs).map(x=>x.qid)).size,7);
  const frozen=n.reviewQuestions;n.drafts[frozen[0].id]='未提交';
  assert.equal(ctx.Subjects.sanitizeReviewQuestions(sid,kid,n),frozen);
});
scenario('E3 物理冷却不提前，回归轮不丢转入',()=>{
  const a=ctx.SubjectLearning.get('physics'),key='PHY-BASE-0001',c=a.context(key);
  c.completedAt=old;c.dueDate=a.dayKey(5);c.cooldownMeta={reason:'consolidate-circuit-breaker',days:5};
  RP.routeCrossLessonWrong('physics','PHY-BASE-0002',ctx.Subjects.newQuestionById(key+'-P07'),2);
  assert.equal(c.dueDate,a.dayKey(5));
  assert.ok(a.retry(key,1).ok);
  const n=a.context(key);
  assert.ok(!n.reviewQuestions.some(q=>q.reviewSource==='wrong-retry'));
  assert.equal(n.incomingWrongs.length,1);
  assert.equal(n.assignedIncomingWrongs.length,0);
  assert.equal(RP.getReviewRoundProfile('physics',key,n).mode,'cooldown-reset');
});
scenario('E4 与 E5 满额不超排，临时必做版不覆盖常用值和选科',()=>{
  const a=ctx.SubjectLearning.get('physics'),key='PHY-BASE-0001';a.context(key).completedAt=old;
  assert.ok(ctx.PhysicsChecks.due().includes(key));
  assert.ok(F.generate(360,six,'normal').ok);
  const p=F.generate(30,['english'],'minimum').plan;
  assert.equal(total(p),30);
  assert.equal(F.addCheck(key).ok,false);
  assert.equal(total(F.plan()),30);
  assert.equal(ctx.Store.get().settings.dailyMinutes,360);
  assert.equal(F.state().preferences.mode,'normal');
  assert.deepEqual(Array.from(F.state().preferences.subjects),six);
});
scenario('E6 六科等权，备课数量不再垄断第一天',()=>{
  const p=F.generate(360,six,'normal').plan;
  const per=six.map(s=>p.items.filter(x=>x.subject===s).reduce((v,x)=>v+x.minutes,0));
  console.log('语数英物化生分钟',per.join('/'));
  assert.ok(per.every(n=>n>0) && total(p)<=360);
  assert.ok(!F.needsRepair(p));
  assert.ok(F.generate(120,['physics'],'normal').plan.items.every(x=>x.subject==='physics'));
});
scenario('英语正课停滞可继续推进，另排一项材料，开关、时间和证据相互独立',()=>{
  for (const key of [k,'GRAM-0002']) {
    const c=C.context('K:'+key); c.completedAt=old;c.dueDate=ctx.Physics.dayKey(4);
    c.history=[{round:1,completedAt:old,responses:{}},{round:2,completedAt:new Date(Date.now()-2*86400000).toISOString(),responses:{}}];
    c.round=3;c.completedAt=new Date(Date.now()-86400000).toISOString();
  }
  const p=F.generate(120,['english'],'normal').plan;
  assert.ok(total(p)<=120 && !F.needsRepair(p));
  assert.ok(p.items[0].kind==='english-course' && p.items[0].round===1 && p.items[0].reason.includes('推进下一节'));
  const m=p.items.filter(x=>x.kind==='english-material');
  assert.equal(m.length,1);
  assert.equal(m[0].materialType,'reading');
  assert.ok(C.selfCheck('M:'+m[0].ref,'read',m[0].round).ok);
  assert.ok(F.done(m[0]));
  assert.equal(ctx.Store.get().attempts.length,0);
  assert.equal(F.generate(120,['english'],'normal').plan.items.filter(x=>x.kind==='english-material').length,1);
});
scenario('专题卷不猜考法，人工标记限本课，单道同考法未见题留到隔天',()=>{
  const rem=ctx.Remediation;
  const r=rem.ensure('topic:demo:q','english',{id:'q',knowledge_id:k,type:'mcq',prompt:'不同题面'},{kind:'topic'});
  assert.equal(r.examMethodId,'');
  assert.ok(!rem.setExamMethod(r.id,'GRAM-0002-F01').ok);
  assert.ok(!rem.setExamMethod(r.id,k+'-F05').ok);
  assert.ok(rem.setExamMethod(r.id,mid).ok);
  assert.ok(EM.targets('english',k).includes(mid));
  const c=C.context('K:'+k); c.responses[id]={correct:false,snapshot:U.question_index[id]};
  assert.notEqual(rem.nextQuestion(r)?.id,k+'-P19');
  r.status='retest';
  assert.equal(rem.nextQuestion(r).id,k+'-P19');
  assert.ok(rem.start(r.id).ok);
  assert.ok(!rem.setExamMethod(r.id,'').ok);
});
scenario('卷面已见未交的题不能算作其他入口的首次作答，备课快照只取题号',()=>{
  const q=U.question_index[id], state=ctx.Store.get();
  assert.ok(!E.seen(q));
  state.topicTests.attempts.test={id:'test',questions:[q],responses:{}};
  assert.ok(E.seen(q));
  assert.ok(!E.seen(q,'test'));
  assert.equal(RP.captureExposure(q,null,{}),'seen');
  assert.deepEqual(Array.from(ctx.Store.exportMobileSnapshot().payload.otherExposureIds),[id]);
});
scenario('有多科积压的长日，英语停滞时只等首个紧急块，未清复习仍有时间',()=>{
  const d=n=>new Date(Date.now()-n*86400000).toISOString();
  for (const key of [k,'GRAM-0002']) {
    const c=C.context('K:'+key);
    c.round=4;c.history=[{round:1,completedAt:d(20)},{round:2,completedAt:d(4)},{round:3,completedAt:d(3)}];
    c.completedAt=d(2);c.dueDate=ctx.Physics.dayKey(2);
  }
  for (const [sid,key] of [['physics','PHY-BASE-0001'],['math','MATH-LOGIC-0001'],['biology','BIO-CELL-0001']]) {
    const row=ctx.SubjectLearning.get(sid).context(key);
    row.completedAt=d(12);row.dueDate=ctx.Physics.dayKey(-4);
  }
  const p=F.generate(360,six,'normal').plan;
  const lead=p.items.findIndex(x=>x.kind==='english-course' && x.round===1);
  assert.ok(lead>0 && lead<=4);
  assert.equal(new Set(p.items.slice(0,lead).map(x=>x.focusBlock.id)).size,1);
  assert.equal(p.items.filter(F.isReview).length,3);
  assert.ok(total(p)<=360 && !F.needsRepair(p));
});
