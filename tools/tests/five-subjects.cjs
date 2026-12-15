/* Production curriculum, scheduling, persistence and evidence regressions. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const { makeRuntime, root } = require('./runtime.cjs');
const results = [];
function runtime() {
  const c = makeRuntime().ctx; c.URL = URL;
  for (const name of ['data/physics','data/math','data/chemistry','data/biology','data/subjectConnections','core/subjects','core/review_selector','data/importedPapers','core/papers','data/physicsChecks','core/learning_checks','core/remediation','core/study_flow'])
    vm.runInContext(fs.readFileSync(path.join(root,'js',name+'.js'),'utf8'),c,{filename:name});
  c.Store.get().settings.todayOverride = '9';
  return c;
}
function test(name, run) { try { run(); results.push({name,passed:true}); console.log('PASS',name); } catch (e) { results.push({name,passed:false,error:e.stack}); console.error('FAIL',name,e.stack); } }
function complete(api, id, review='understood') { for (const qid of api.lesson(id).question_ids) assert.ok(api.mark(id,qid,review).ok); }

test('All 523 science lessons have valid dependency order, specific goals, timed tasks and real answer references',()=>{
  const c=runtime(); assert.equal(c.Subjects.enabled().length,5);
  for(const [sid,count,questions] of [['math',162,810],['chemistry',193,386],['biology',168,336]]) {
    const api=c.SubjectLearning.get(sid), d=api.data, seen=new Set(), assigned=new Set();
    assert.equal(d.cards.length,count);assert.equal(d.order.length,count);assert.equal(Object.keys(d.questions).length,questions);
    for(const id of d.order) {
      const l=api.lesson(id),card=c.Subjects.card(sid,id);
      assert.ok(l.prerequisites.every(k=>seen.has(k)),id);seen.add(id);
      assert.ok(card.related.every(k=>c.Subjects.card(sid,k)),id);
      assert.ok(l.objectives.length && l.tasks.every(t=>t.goal&&t.title&&t.minutes>0));
      assert.equal(l.tasks.reduce((n,t)=>n+t.minutes,0),l.minutes);assert.equal(l.question_ids.length,2);
      for(const qid of l.question_ids.concat(l.extension_ids)) {
        assert.ok(!assigned.has(qid));assigned.add(qid);const q=d.questions[qid];
        assert.equal(q.knowledge_id,id);assert.ok(q.prompt&&q.answer);assert.equal(q.type,'open');
        assert.ok(!q.prompt.includes('答案与解析'));assert.ok(!q.prompt.includes('闭卷完成本卡'));
      }
    }
    assert.equal(assigned.size,questions);
    if(sid==='biology')for(const module of d.modules)assert.ok(new Set(d.cards.filter(x=>x.module===module.id).map(x=>x.topic)).size>=4);
    if(sid==='chemistry')assert.ok(d.lessons.every(l=>!l.objectives.some(x=>/\d+\s*(?:个|道|题|句)/.test(x))));
  }
});
test('Every science path can reach all lessons without recommending unmet prerequisites, including after advanced preview',()=>{
  const c=runtime();
  for(const api of c.SubjectLearning.all()) {
    const advanced=api.data.order[api.data.order.length-1];api.context(advanced);api.state().lastLesson=advanced;
    const visited=new Set();
    while(api.next()) { const next=api.next();assert.ok(!visited.has(next.id));assert.equal(api.prerequisites(next.id).length,0);visited.add(next.id);api.context(next.id).completedAt=new Date().toISOString(); }
    assert.equal(visited.size,api.data.lessons.length);
  }
});
test('Derived questions carry earlier conditions into courses, papers and remediation without copying worked solutions',()=>{
  const c=runtime();
  for(const [sid,kid,qid] of [['chemistry','CHEM-PRIN-0017','CHEM-PRIN-0017-APPLY-2'],['chemistry','CHEM-ELEM-0011','CHEM-ELEM-0011-APPLY-2'],['biology','BIO-GENE-0006','BIO-GENE-0006-APPLY'],['biology','BIO-GENE-0019','BIO-GENE-0019-APPLY']]) {
    const d=c.Subjects.data(sid),card=c.Subjects.card(sid,kid),q=d.questions[qid];
    assert.ok(q.context.includes(card.examples[0].zh.replace(/^【[^】]+】/,'')));assert.ok(!q.context.includes(card.examples[0].analysis));
    assert.ok(c.LearningEvidence.pool(sid,kid).find(x=>x.id===qid).context);
  }
  assert.ok(c.Subjects.data('chemistry').questions['CHEM-ELEM-0017-APPLY-1'].context.includes(c.Subjects.card('chemistry','CHEM-ELEM-0017').formula));
  assert.ok(c.Papers.get('BUILTIN-CHEMISTRY-PRIN').questions.every(q=>q.context));
});
test('Cross-subject links have real endpoints, explanations and reciprocal discovery without adding prerequisite locks',()=>{
  const c=runtime(); assert.equal(c.SUBJECT_CONNECTIONS.length,7);
  for(const link of c.SUBJECT_CONNECTIONS) {
    assert.ok(link.reason.length>10);for(const end of [link.from,link.to]) assert.ok(c.Subjects.card(end.subject,end.id));
    assert.ok(c.Subjects.connections(link.from.subject,link.from.id).some(x=>x.id===link.to.id));
    assert.ok(c.Subjects.connections(link.to.subject,link.to.id).some(x=>x.id===link.from.id));
  }
});
test('New subject progress is isolated, restores from backup, and preserves old English and physics work',()=>{
  const c=runtime(),s=c.Store.get();s.contentLearning.contexts.legacy={drafts:{note:'英语原答案'}};
  c.Physics.context(c.Physics.next().id).drafts.old='物理原笔记';
  const english=JSON.stringify(s.contentLearning),physics=JSON.stringify(c.Physics.state());
  for(const sid of ['math','chemistry','biology']) {
    const api=c.SubjectLearning.get(sid),id=api.next().id;api.context(id).drafts.note=sid+'笔记';complete(api,id,'again');
    assert.equal(c.Subjects.progress(sid,id),'weak');assert.equal(api.context(id).dueDate,c.Physics.dayKey(1));
  }
  assert.equal(JSON.stringify(s.contentLearning),english);assert.equal(JSON.stringify(c.Physics.state()),physics);
  const restored=runtime();restored.Store.importJSON(c.Store.exportJSON(),'replace');
  assert.equal(JSON.stringify(restored.Store.get().subjectLearning),JSON.stringify(s.subjectLearning));
  assert.equal(c.StudyFlow.metrics().studyDays,1);assert.equal(c.StudyFlow.metrics().answers,0);
});
test('Optional math work cannot inflate core completion and review rounds preserve prior written notes',()=>{
  const c=runtime(),api=c.SubjectLearning.get('math'),l=api.next();
  for(const qid of l.extension_ids) api.mark(l.id,qid,'understood');
  assert.ok(!api.context(l.id).completedAt);assert.equal(api.mark(l.id,'CHEM-BASE-0001-APPLY-1','understood').ok,false);
  api.context(l.id).drafts[l.question_ids[0]]='集合思路';complete(api,l.id);
  assert.ok(api.retry(l.id).ok);assert.equal(api.context(l.id).history[0].drafts[l.question_ids[0]],'集合思路');assert.equal(api.context(l.id).round,2);
  assert.ok(api.completed(l.id));assert.equal(c.StudyFlow.metrics().accuracy,null);
});
test('Daily agenda fits its budget, covers five subjects when time allows, and keeps vocabulary disabled',()=>{
  const c=runtime(),p=c.StudyFlow.generate(240,c.Subjects.enabled(),'normal');assert.ok(p.ok);
  assert.equal(new Set(p.plan.items.map(x=>x.subject)).size,5);assert.ok(p.plan.items.reduce((n,x)=>n+x.minutes,0)<=240);
  assert.ok(p.plan.items.every((x,idx)=>{
    if(x.kind!=='subject'&&x.kind!=='physics')return true;
    if(!x.objective)return false;
    const prior=p.plan.items.slice(0,idx);
    return c.SubjectLearning.get(x.subject).prerequisites(x.kid).every(pk=>prior.some(a=>(a.kind==='subject'||a.kind==='physics')&&a.subject===x.subject&&a.kid===pk));
  }));
  assert.ok(p.plan.items.filter(x=>x.kind==='english').every(x=>c.StudyFlow.task(x).task_type!=='vocabulary'));
  const small=runtime().StudyFlow.generate(90,['math','chemistry','biology'],'minimum');assert.ok(small.ok);assert.ok(small.plan.items.length>0);assert.ok(small.plan.items.reduce((n,x)=>n+x.minutes,0)<=30);
  const only=runtime().StudyFlow.generate(90,['biology'],'normal');assert.ok(only.plan.items.every(x=>x.subject==='biology'));
});
test('Daily 360-minute agenda interleaves all five subjects evenly without trailing English-only tail or skipped prerequisites',()=>{
  const c=runtime(),p=c.StudyFlow.generate(360,c.Subjects.enabled(),'normal');assert.ok(p.ok);
  assert.equal(p.plan.scheduleVersion,6);assert.equal(p.plan.curriculumVersion,7);
  const items=p.plan.items;
  assert.ok(items.reduce((n,x)=>n+x.minutes,0)<=360);
  assert.equal(new Set(items.map(x=>x.subject)).size,5);
  const counts={};for(const x of items)counts[x.subject]=(counts[x.subject]||0)+1;
  for(const sid of c.Subjects.enabled())assert.ok((counts[sid]||0)>=2,sid+' count too low: '+JSON.stringify(counts));
  const secondHalf=items.slice(Math.floor(items.length/2));
  assert.ok(secondHalf.some(x=>x.subject!=='english'),'second half should not be all English');
  assert.ok(new Set(secondHalf.map(x=>x.subject)).size>=4,'second half should interleave subjects: '+JSON.stringify(secondHalf.map(x=>x.subject)));
  assert.ok(items.every((x,idx)=>{
    const prior=items.slice(0,idx);
    if(x.kind==='subject'||x.kind==='physics'){
      return c.SubjectLearning.get(x.subject).prerequisites(x.kid).every(pk=>prior.some(a=>(a.kind==='subject'||a.kind==='physics')&&a.subject===x.subject&&a.kid===pk));
    }
    if(x.kind==='english-course'){
      const l=c.CourseContent.lesson(x.kid);
      return ((l&&l.prerequisites)||[]).every(pk=>{
        if(!c.Engine.dailyKnowledgeEnabled(pk)||!c.CourseContent.lesson(pk))return true;
        const ec=(c.Store.get().contentLearning.contexts||{})['K:'+pk];
        const done=!!(ec&&[ec].concat(ec.history||[]).some(r=>r.readDone||r.completedAt||r.teaching&&r.teaching.selfCheckedAt));
        return done||prior.some(a=>a.kind==='english-course'&&a.kid===pk);
      });
    }
    return true;
  }),'every course item must have its unmet prerequisites scheduled earlier');
  const guard=runtime();
  guard.UNIFIED_LESSONS={lessons:{'MATH-LOGIC-0001':{id:'MATH-LOGIC-0001',subject:'math',estimated_minutes:45},'MATH-LOGIC-0002':{id:'MATH-LOGIC-0002',subject:'math',estimated_minutes:15}}};
  const tight=guard.StudyFlow.generate(30,['math'],'normal');
  assert.ok(tight.ok);
  assert.equal(tight.plan.items.length,0,'tight budget must not skip 45m prerequisite to schedule 15m dependent');
  const carry=runtime();
  carry.UNIFIED_LESSONS={lessons:{'GRAM-0001':{id:'GRAM-0001',subject:'english',estimated_minutes:30},'GRAM-0002':{id:'GRAM-0002',subject:'english',estimated_minutes:35}}};
  carry.StudyFlow.state().days[carry.Physics.dayKey(-1)]={
    date:carry.Physics.dayKey(-1),curriculumVersion:7,items:[
      {id:'english-course:GRAM-0001:1',kind:'english-course',subject:'english',kid:'GRAM-0001',round:1,minutes:15,priority:4,title:'GRAM-0001'},
      {id:'english-course:GRAM-0002:1',kind:'english-course',subject:'english',kid:'GRAM-0002',round:1,minutes:15,priority:5,title:'GRAM-0002'},
      {id:'english-course:GRAM-0003:1',kind:'english-course',subject:'english',kid:'GRAM-0003',round:1,minutes:15,priority:5,title:'GRAM-0003'},
      {id:'english-course:GRAM-0004:1',kind:'english-course',subject:'english',kid:'GRAM-0004',round:1,minutes:15,priority:5,title:'GRAM-0004'},
      {id:'english-course:GRAM-0005:1',kind:'english-course',subject:'english',kid:'GRAM-0005',round:1,minutes:15,priority:5,title:'GRAM-0005'},
      {id:'english-course:GRAM-0006:1',kind:'english-course',subject:'english',kid:'GRAM-0006',round:1,minutes:15,priority:5,title:'GRAM-0006'},
      {id:'english-course:GRAM-0007:1',kind:'english-course',subject:'english',kid:'GRAM-0007',round:1,minutes:15,priority:5,title:'GRAM-0007'},
      {id:'english-course:GRAM-0008:1',kind:'english-course',subject:'english',kid:'GRAM-0008',round:1,minutes:15,priority:5,title:'GRAM-0008'}
    ]
  };
  carry.CourseContent.context('K:GRAM-0001').drafts={Q:'started yesterday'};
  const afterLegacy=carry.StudyFlow.generate(360,carry.Subjects.enabled(),'normal').plan;
  const g1=afterLegacy.items.find(x=>x.kid==='GRAM-0001');
  assert.ok(g1&&g1.minutes===30,'started carryover refreshes to new 30m duration');
  const secondHalfLegacy=afterLegacy.items.slice(Math.floor(afterLegacy.items.length/2));
  assert.ok(new Set(secondHalfLegacy.map(x=>x.subject)).size>=4,'yesterday unstarted English backlog must not dominate today');
});
test('Equal-priority new learning rotates toward a less recently studied subject',()=>{
  const c=runtime(),api=c.SubjectLearning.get('math'),l=api.next();complete(api,l.id);api.context(l.id).dueDate=c.Physics.dayKey(3);
  api.context(l.id).completedAt=new Date(Date.now()-86400000).toISOString();
  c.StudyFlow.state().days[c.Physics.dayKey(-1)]={items:[{id:'old',kind:'subject',subject:'math',kid:l.id,round:1,minutes:25}]};
  const p=c.StudyFlow.generate(30,['math','chemistry','biology'],'normal').plan;
  assert.equal(p.items[0].subject,'chemistry');
});
test('All new subjects support due review, saved-round completion and retaining started tasks during replanning',()=>{
  for(const sid of ['math','chemistry','biology']) {
    const c=runtime(),api=c.SubjectLearning.get(sid),l=api.next();complete(api,l.id);api.context(l.id).dueDate=c.Physics.dayKey(-1);
    const p=c.StudyFlow.generate(8,[sid],'normal').plan,item=p.items[0];assert.equal(item.round,2);assert.equal(item.priority,1);assert.ok(!c.StudyFlow.done(item));
    api.retry(l.id);api.mark(l.id,l.question_ids[0],'understood');assert.ok(c.StudyFlow.started(item));
    const reduced=c.StudyFlow.generate(5,['english'],'minimum').plan;assert.ok(reduced.items.some(x=>x.id===item.id));
    complete(api,l.id);assert.ok(c.StudyFlow.done(item));api.retry(l.id);assert.ok(c.StudyFlow.done(item));
  }
});
test('New subject papers import, retain drafts, accept self-review and enter the matching remediation pool',()=>{
  const c=runtime();
  for(const sid of ['math','chemistry','biology']) {
    const papers=c.Papers.all().filter(p=>p.subject===sid);assert.equal(papers.length,3);
    const template=JSON.parse(JSON.stringify(papers[0]));template.title+=' 导入测试';assert.ok(c.Papers.import(template).ok);
    const a=c.Papers.start(papers[0].id).attempt;for(const q of a.snapshot.questions)a.drafts[q.id]='我的解题过程';
    assert.ok(c.Papers.submit(a.id).ok);assert.equal(a.objectiveTotal,0);
    const q=a.snapshot.questions[0];a.reviews[q.id]='again';c.Remediation.syncPapers();
    const id='paper:'+a.id+':'+q.id;assert.equal(c.Remediation.state()[id].subject,sid);assert.ok(c.Remediation.setCause(id,'condition').ok);
    const guidance=c.Remediation.guidance(c.Remediation.state()[id]).tip;
    assert.ok(guidance.includes(sid==='math'?'定义域':sid==='chemistry'?'反应物':'研究层次'));
    assert.ok(c.Remediation.start(id).ok);assert.notEqual(c.Remediation.state()[id].active.question.id,q.id);
    assert.ok(c.Remediation.submit(id,'understood').ok);assert.equal(c.Remediation.state()[id].status,'retest');
  }
});
test('Answer exposure in each new course is excluded from independent paper evidence',()=>{
  const c=runtime();for(const sid of ['math','chemistry','biology']) {
    const api=c.SubjectLearning.get(sid),l=api.next(),q=api.data.questions[l.question_ids[0]];
    assert.equal(c.LearningEvidence.seen(q),false);api.context(l.id).exposures={[q.id]:new Date().toISOString()};assert.equal(c.LearningEvidence.seen(q),true);
  }
});
test('Legacy migration introduces subjects once, preserves history and later explicit subject preferences',()=>{
  const c=runtime();const backup=JSON.parse(c.Store.exportJSON());delete backup._checksum;
  delete backup.payload.studyFlow.curriculumVersion;backup.payload.studyFlow.preferences.subjects=['english'];
  backup.payload.studyFlow.days['2026-09-10']={items:[{id:'old-task'}]};c.Store.importJSON(JSON.stringify(backup),'replace');
  assert.deepEqual(Array.from(c.StudyFlow.state().preferences.subjects),['english','math','chemistry','biology']);
  assert.equal(c.StudyFlow.state().days['2026-09-10'].items[0].id,'old-task');
  c.StudyFlow.state().preferences.subjects=['biology'];c.Store.save(true);c.Store.load();assert.deepEqual(Array.from(c.StudyFlow.state().preferences.subjects),['biology']);
});
test('New subject merges remain atomic and failed writes roll back learning status',()=>{
  const c=runtime(),api=c.SubjectLearning.get('biology'),l=api.next();api.context(l.id).drafts.note='本机笔记';
  const b=JSON.parse(c.Store.exportJSON());delete b._checksum;b.payload.subjectLearning.biology.contexts[l.id].drafts.note='外部笔记';
  assert.ok(c.Store.previewImport(JSON.stringify(b),'merge').conflicts.some(x=>x.includes(l.id)));
  c.Store.importJSON(JSON.stringify(b),'merge','keep-local');assert.equal(api.context(l.id).drafts.note,'本机笔记');
  c.localStorage.setItem=()=>{throw new Error('quota');};assert.equal(api.mark(l.id,l.question_ids[0],'understood').ok,false);assert.equal(api.context(l.id).responses[l.question_ids[0]],undefined);
});
fs.writeFileSync(path.join(root,'docs/subjects/five-subject-tests.json'),JSON.stringify(results,null,2)+'\n');
if(results.some(r=>!r.passed))process.exitCode=1;
