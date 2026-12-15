const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const {makeRuntime,root}=require('./runtime.cjs');
function runtime(){
 const c=makeRuntime().ctx;c.URL=URL;
 let now=Date.parse('2026-09-21T04:00:00Z');
 c.Date=class extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}};
 c.advance=days=>{now+=days*86400000;};
 for(const f of ['data/physics','core/subjects','core/papers','data/physicsChecks','core/learning_checks','core/remediation','core/study_flow'])vm.runInContext(fs.readFileSync(path.join(root,'js',f+'.js'),'utf8'),c,{filename:f});
 c.Store.get().settings.todayOverride='9';return c;
}
function learn(c,id='PHY-BASE-0001'){for(const q of c.Physics.lesson(id).question_ids)assert.ok(c.Physics.mark(id,q,'understood').ok);}
function answer(q){return String(q.answer_id||q.answer);}
const results=[];
function test(name,fn){try{fn();results.push({name,passed:true});console.log('PASS',name);}catch(e){results.push({name,passed:false,error:e.stack});console.error('FAIL',name,e.stack);}}
test('One task per day is seven study days, not 100 percent of tasks',()=>{
 const c=runtime();let total=0;
 for(let d=2;d<=8;d++){const tasks=c.Engine.day(d).blocks.flatMap(b=>b.tasks.filter(c.Engine.dailyTaskEnabled));total+=tasks.length;c.Store.get().taskState['d'+d+'-'+tasks[0].id]={done:true,at:new c.Date().toISOString()};}
 const s=c.Engine.recentActivity(7);assert.equal(s.studyDays,7);assert.equal(s.done,7);assert.equal(s.total,total);assert.equal(c.Engine.recentCompletion(7),Math.round(700/total));assert.ok(s.taskRate<100);
 c.Store.get().settings.todayOverride='1';assert.equal(c.Engine.recentCompletion(7),null);
});
test('Two taps finish a course with no writing and preserve legacy answers and notes',()=>{
 const c=runtime(),id='PHY-BASE-0001',qs=c.Physics.lesson(id).question_ids,ctx=c.Physics.context(id);
 ctx.responses[qs[0]]={value:'旧答案：4 m/s向东',correct:null};ctx.drafts[qs[0]]='旧草稿';ctx.reflection='旧笔记';
 assert.ok(c.Physics.mark(id,qs[0],'understood').ok);assert.equal(ctx.completedAt,'');
 assert.ok(c.Physics.mark(id,qs[1],'again').completed);assert.equal(ctx.readDone,false);assert.equal(ctx.dueDate,c.Physics.dayKey(1));
 assert.equal(ctx.responses[qs[0]].value,'旧答案：4 m/s向东');assert.equal(ctx.drafts[qs[0]],'旧草稿');assert.equal(ctx.reflection,'旧笔记');
 const before=JSON.stringify(ctx);assert.ok(c.Physics.mark(id,qs[1],'again').already);assert.equal(JSON.stringify(ctx),before);
 assert.equal(c.StudyFlow.metrics().answers,0);assert.equal(c.StudyFlow.metrics().studyDays,1);assert.equal(c.Subjects.progress('physics',id),'weak');
 c.Store.save(true);c.Store.load();assert.equal(c.Physics.context(id).responses[qs[1]].review,'again');
 assert.ok(c.Physics.retry(id).ok);assert.equal(c.Physics.context(id).history[0].drafts[qs[0]],'旧草稿');
});
test('Daily agenda respects total time, selects both subjects and excludes blocked tasks',()=>{
 const c=runtime(),before=JSON.stringify(c.DAILY_PLANS);
 const p=c.StudyFlow.generate(60,['english','physics'],'normal').plan;
 assert.ok(p.items.some(x=>x.subject==='physics'));assert.ok(p.items.some(x=>x.subject==='english'));assert.ok(p.items.reduce((a,x)=>a+x.minutes,0)<=60);
 assert.ok(p.items.filter(x=>x.kind==='english').every(x=>c.StudyFlow.task(x).readiness!=='BLOCKED'));
 assert.ok(p.items.every(x=>!x.id.includes('undefined')));assert.equal(JSON.stringify(c.DAILY_PLANS),before);
 const short=c.StudyFlow.generate(90,['english','physics'],'minimum').plan;assert.equal(short.budget,30);assert.ok(short.items.reduce((a,x)=>a+x.minutes,0)<=30);
 const only=c.StudyFlow.generate(60,['physics'],'normal').plan;assert.ok(only.items.every(x=>x.subject==='physics'));
});
test('Overdue physics review and paper remediation precede new lessons',()=>{
 const c=runtime();learn(c);c.Physics.context('PHY-BASE-0001').dueDate=c.Physics.dayKey(-1);
 const q=c.Papers.get('BUILTIN-EN-GRAMMAR').questions[0];c.Remediation.ensure('manual-test','english',q,{title:'来源卷'});
 const p=c.StudyFlow.generate(90,['english','physics'],'normal').plan;
 assert.equal(p.items[0].kind,'remediation');assert.equal(p.items[1].kind,'physics');assert.equal(p.items[1].round,2);assert.equal(c.StudyFlow.done(p.items[1]),false);
});
test('Replanning retains completed and started work even under a smaller new limit',()=>{
 const c=runtime(),p=c.StudyFlow.generate(60,['english','physics'],'normal').plan,phy=p.items.find(x=>x.kind==='physics'),en=p.items.find(x=>x.kind==='english-course');
 learn(c,phy.kid);c.CourseContent.context('K:'+en.kid).drafts={Q:'已经输入'};
 const next=c.StudyFlow.generate(5,['english'],'minimum').plan;
 assert.ok(next.items.some(x=>x.id===phy.id));assert.ok(next.items.some(x=>x.id===en.id));assert.equal(next.items.length,2);assert.equal(next.revisions.length,1);
 assert.equal(c.StudyFlow.metrics().done,1);assert.equal(c.StudyFlow.metrics().total,2);assert.equal(c.StudyFlow.metrics().taskRate,50);
});
test('Unfinished teaching tasks carry forward once, with stable lesson and round IDs',()=>{
 const c=runtime();const p=c.StudyFlow.generate(60,['english','physics'],'normal').plan;const old=p.items.find(x=>x.kind==='english-course');c.advance(1);c.Store.get().settings.todayOverride='10';
 const next=c.StudyFlow.generate(90,['english','physics'],'normal').plan;
 assert.equal(new Set(next.items.map(x=>x.id)).size,next.items.length);assert.ok(next.items.some(x=>x.id===old.id));assert.equal(next.items.find(x=>x.id===old.id).kid,old.kid);assert.equal(next.items.find(x=>x.id===old.id).round,old.round);
});
test('Paper mistakes create idempotent source-linked tasks and keep open questions ungraded',()=>{
 const c=runtime(),a=c.Papers.start('BUILTIN-EN-GRAMMAR').attempt;
 for(const q of a.snapshot.questions)a.drafts[q.id]=answer(q);
 const q=a.snapshot.questions[0];a.drafts[q.id]=q.option_ids.find(x=>x!==q.answer);
 assert.ok(c.Papers.submit(a.id).ok);assert.equal(c.Remediation.list().length,1);
 const item=c.Remediation.list()[0];assert.equal(item.source.attempt,a.id);assert.equal(item.knowledge_id,q.knowledge_id);
 c.Papers.submit(a.id);c.Remediation.syncPapers();assert.equal(c.Remediation.list().length,1);
 const phy=c.Papers.start('BUILTIN-PHY-BASE').attempt;for(const q of phy.snapshot.questions)phy.drafts[q.id]='纸上作答';
 c.Papers.submit(phy.id);assert.equal(c.Remediation.list().length,1);
 c.Papers.review(phy.id,phy.snapshot.questions[0].id,'again');assert.equal(c.Remediation.list().length,2);
 assert.equal(phy.responses[phy.snapshot.questions[0].id].correct,null);
});
test('A mistake moves through targeted teaching, a different question and next-day retest',()=>{
 const c=runtime(),q=c.Papers.get('BUILTIN-EN-GRAMMAR').questions[0],r=c.Remediation.ensure('r','english',q,{title:'原试卷'});
 assert.ok(c.Remediation.setCause('r','grammar').ok);assert.ok(c.Remediation.guidance(r).tip.includes('谓语'));
 assert.ok(c.Remediation.start('r').ok);let practice=r.active.question;assert.ok(!c.LearningEvidence.same(practice,q));
 assert.ok(c.Remediation.submit('r',answer(practice)).ok);assert.equal(r.status,'retest');assert.equal(r.history.length,1);
 assert.ok(c.Remediation.submit('r',answer(practice)).already);assert.equal(c.Remediation.start('r').ok,false);
 c.advance(1);assert.ok(c.Remediation.start('r').ok);assert.ok(!c.LearningEvidence.same(r.active.question,practice));
 c.Remediation.submit('r',answer(r.active.question));assert.equal(r.status,'resolved');assert.equal(r.history.length,2);
});
test('Physics independent checks preserve self-reports, exclude repeat questions and gate delayed tests',()=>{
 const c=runtime(),id='PHY-BASE-0001';learn(c,id);const before=JSON.stringify(c.Physics.context(id)),mastery=JSON.stringify(c.Store.get().masteryEvidence);
 let a=c.PhysicsChecks.start(id).attempt;assert.equal(c.PhysicsChecks.start(id).attempt.id,a.id);assert.equal(c.PhysicsChecks.submit(a.id).ok,false);
 for(const q of a.questions)a.drafts[q.id]=answer(q);const first=a.questions.map(q=>q.id);
 assert.ok(c.PhysicsChecks.submit(a.id).ok);assert.equal(a.correct,2);assert.equal(c.StudyFlow.metrics().answers,2);assert.equal(c.StudyFlow.metrics().accuracy,100);
 assert.equal(JSON.stringify(c.Physics.context(id)),before);assert.equal(JSON.stringify(c.Store.get().masteryEvidence),mastery);assert.equal(c.PhysicsChecks.start(id).ok,false);
 c.advance(1);a=c.PhysicsChecks.start(id).attempt;assert.equal(a.phase,'delayed');assert.ok(a.questions.every(q=>!first.includes(q.id)));
 for(const q of a.questions)a.drafts[q.id]=answer(q);c.PhysicsChecks.submit(a.id);assert.equal(c.StudyFlow.metrics().answers,4);assert.equal(c.PhysicsChecks.summary(id).remaining,0);
});
test('Number grading handles signs and zero, rejects ambiguous units and invalid answers',()=>{
 const c=runtime(),q=c.PhysicsChecks.bank('PHY-BASE-0001').find(q=>q.answer===-10);
 assert.equal(c.LearningEvidence.grade(q,'10').correct,false);assert.equal(c.LearningEvidence.grade(q,'-10').correct,true);assert.equal(c.LearningEvidence.grade(q,'-10 m/s').ok,false);assert.equal(c.LearningEvidence.grade(q,'NaN').ok,false);
 const zero=c.PhysicsChecks.bank('PHY-MECH-0001').find(q=>q.answer===0);assert.equal(c.LearningEvidence.grade(zero,'0').correct,true);
});
test('Course-exposed and repeated paper answers never count as first independent answers',()=>{
 const c=runtime(),paper=c.Papers.get('BUILTIN-EN-GRAMMAR'),q=paper.questions[0];
 c.Store.get().question_attempts.push({question_id:q.id,at:new c.Date().toISOString(),correct:true,submitted:true,snapshot:q});
 const a=c.Papers.start(paper.id).attempt;for(const q of a.snapshot.questions)a.drafts[q.id]=answer(q);c.Papers.submit(a.id);
 assert.equal(a.responses[q.id].independent,false);assert.equal(c.StudyFlow.metrics().answers,paper.questions.length-1);
 const again=c.Papers.start(paper.id).attempt;for(const q of again.snapshot.questions)again.drafts[q.id]=answer(q);c.Papers.submit(again.id);assert.equal(c.StudyFlow.metrics().answers,paper.questions.length-1);
});
test('A paper exposure before the display window prevents a false new daily answer',()=>{
 const c=runtime(),p=c.Papers.get('BUILTIN-EN-GRAMMAR'),q=p.questions[0],a=c.Papers.start(p.id).attempt;
 for(const x of a.snapshot.questions)a.drafts[x.id]=answer(x);c.Papers.submit(a.id);
 c.advance(8);c.Store.get().question_attempts.push({attempt_id:'later',question_id:q.id,snapshot:q,at:new c.Date().toISOString(),hint_used:false,correct:true,purpose:'PRACTICE',submitted:true});
 assert.equal(c.StudyFlow.metrics().answers,0);
});
test('Looking at a daily physics answer excludes it from independent paper statistics',()=>{
 const c=runtime(),p=c.Papers.get('BUILTIN-PHY-BASE'),q=p.questions[0];
 c.Physics.context(q.knowledge_id).exposures={[q.id]:new c.Date().toISOString()};
 assert.equal(c.LearningEvidence.seen(q),true);
 const a=c.Papers.start(p.id).attempt;assert.equal(a.fresh[q.id],false);
});
test('Checks remain usable when initial questions were already used for remediation',()=>{
 const c=runtime(),kid='PHY-BASE-0001';learn(c,kid);
 for(const q of c.PhysicsChecks.bank(kid).filter(q=>q.stage==='initial'))c.PhysicsChecks.state().exposures[q.id]={run:'past-practice',at:new c.Date().toISOString()};
 const a=c.PhysicsChecks.start(kid);assert.ok(a.ok);assert.equal(a.attempt.questions.length,2);assert.ok(a.attempt.questions.every(q=>q.stage==='delayed'));
});
test('New progress and agenda round-trip through backup and atomic conflict merges',()=>{
 const c=runtime();c.StudyFlow.generate(60,['english','physics'],'normal');learn(c);const a=c.PhysicsChecks.start('PHY-BASE-0001').attempt;a.drafts[a.questions[0].id]='A';
 const other=runtime();other.Store.importJSON(c.Store.exportJSON(),'replace');assert.equal(other.StudyFlow.plan().items.length,c.StudyFlow.plan().items.length);assert.equal(other.PhysicsChecks.state().attempts[a.id].drafts[a.questions[0].id],'A');
 const b=JSON.parse(c.Store.exportJSON());delete b._checksum;b.payload.physicsChecks.attempts[a.id].drafts={foreign:'不能混入'};b.payload.studyFlow.days[c.Physics.dayKey()].items=[];
 const pre=c.Store.previewImport(JSON.stringify(b),'merge');assert.ok(pre.conflicts.some(x=>x.includes('physicsChecks.attempts')));assert.ok(pre.conflicts.some(x=>x.includes('studyFlow.days')));
 c.Store.importJSON(JSON.stringify(b),'merge','keep-local');assert.equal(c.PhysicsChecks.state().attempts[a.id].drafts.foreign,undefined);assert.ok(c.StudyFlow.plan().items.length);
});
test('Older backups gain empty new areas without rewriting existing course history',()=>{
 const c=runtime();learn(c);const b=JSON.parse(c.Store.exportJSON());delete b._checksum;delete b.payload.physicsChecks;delete b.payload.studyFlow;delete b.payload.remediation;
 const old=JSON.stringify(b.payload.subjectLearning);c.Store.importJSON(JSON.stringify(b),'replace');assert.equal(JSON.stringify(c.Store.get().subjectLearning),old);assert.equal(c.StudyFlow.metrics().answers,0);assert.equal(c.Remediation.list().length,0);
});
test('Failed storage rolls back status, quiz submission, and daily agenda writes',()=>{
 const c=runtime();learn(c);const a=c.PhysicsChecks.start('PHY-BASE-0001').attempt;for(const q of a.questions)a.drafts[q.id]=answer(q);
 c.StudyFlow.generate(60,['english','physics'],'normal');c.Store.save(true);
 c.localStorage.setItem=()=>{throw Error('quota test');};
 assert.equal(c.PhysicsChecks.submit(a.id).ok,false);assert.equal(c.PhysicsChecks.state().attempts[a.id].submittedAt,'');
 const id='PHY-BASE-0002',q=c.Physics.lesson(id).question_ids[0];assert.equal(c.Physics.mark(id,q,'understood').ok,false);assert.equal(c.Physics.context(id).responses[q],undefined);
 const before=JSON.stringify(c.StudyFlow.plan());assert.equal(c.StudyFlow.generate(90,['english','physics'],'normal').ok,false);assert.equal(JSON.stringify(c.StudyFlow.plan()),before);
 assert.ok(c.Store.recoveryJSON().includes('payload'));
});
test('Bank has 48 distinct checks across 12 topics, two initial and two delayed per topic',()=>{
 const c=runtime(),qs=c.PHYSICS_CHECKS.questions;assert.equal(qs.length,48);assert.equal(new Set(qs.map(q=>q.prompt)).size,48);
 const kids=[...new Set(qs.map(q=>q.knowledge_id))];assert.equal(kids.length,12);
 for(const kid of kids){assert.ok(c.Subjects.card('physics',kid));for(const stage of ['initial','delayed'])assert.equal(qs.filter(q=>q.knowledge_id===kid&&q.stage===stage).length,2);}
 for(const q of qs){assert.equal(c.LearningEvidence.grade(q,answer(q)).correct,true);assert.equal(q.review.independent_human,false);assert.ok(q.source.startsWith('https://openstax.org/'));}
});
test('Repeated score recomputation preserves history and cannot turn one source into high confidence',()=>{
 const c=runtime(),s=c.Store.get(),legacy=s.skillScores.Accuracy;
 legacy.history=[null,{date:'2026-08-01',score:58,note:'preserve old history'}];legacy.evidence=Array(8).fill('unknown legacy text');legacy.confidence='High';legacy.extra={keep:true};
 const historical=JSON.stringify(legacy.history),evidence=JSON.stringify(legacy.evidence);
 c.Engine.addTest({id:'score-one',date:'2026-09-21',scores:{objective:80,total:110}});
 const after=JSON.stringify(s.skillScores);
 for(let i=0;i<8;i++)c.Engine.recomputeSkills();
 assert.equal(JSON.stringify(s.skillScores),after);assert.equal(s.tests.length,1);
 assert.equal(legacy.confidence,'Low');assert.equal(legacy.sourceEvidence.length,1);assert.equal(legacy.score,73);
 assert.equal(JSON.stringify(legacy.history.filter(x=>!x||!x.derivation)),historical);assert.equal(JSON.stringify(legacy.recordedResults.legacyEvidence),evidence);assert.equal(legacy.extra.keep,true);
 assert.equal(legacy.history.filter(x=>x&&x.derivation==='RECORDED_RESULTS_V1').length,1);
 assert.equal(s.masteryEvidence.Accuracy,undefined);
});
test('Empty sources leave untouched dimensions unchanged; removing a projection restores its legacy baseline',()=>{
 const c=runtime(),s=c.Store.get();delete s.skillScores.Listening;
 const before=JSON.stringify(s.skillScores),baseline=JSON.stringify(s.skillScores.Accuracy);
 c.Engine.recomputeSkills();assert.equal(JSON.stringify(s.skillScores),before);
 c.Engine.addTest({id:'partial-empty',scores:{reading:40}});assert.equal(JSON.stringify(s.skillScores),before);
 c.Engine.addTest({id:'objective-only',scores:{objective:80}});
 assert.equal(JSON.stringify(s.skillScores.TestStrategy),JSON.stringify(JSON.parse(before).TestStrategy));assert.equal(s.skillScores.Listening,undefined);
 c.Engine.removeTest('objective-only');const rec=s.skillScores.Accuracy,original=JSON.parse(baseline);
 assert.equal(rec.score,original.score);assert.equal(JSON.stringify(rec.evidence),JSON.stringify(original.evidence));assert.equal(JSON.stringify(rec.history),JSON.stringify(original.history));
 assert.equal(rec.sourceEvidence.length,0);assert.equal(rec.confidence,'Low');
});
test('Different result IDs with equal scores count separately; duplicate IDs and unknown rows do not',()=>{
 const c=runtime(),s=c.Store.get();
 s.tests=Array.from({length:6},(_,i)=>({id:'same-score-'+i,date:'2026-09-21',scores:{objective:80,total:110}}));
 s.tests.push({...s.tests[5]},{date:'2026-09-21',scores:{objective:80,total:110}},{id:'invalid-score',scores:{objective:999,total:999}});
 c.Engine.recomputeSkills();const rec=s.skillScores.Accuracy;
 assert.equal(rec.sourceEvidence.length,6);assert.equal(rec.confidence,'High');assert.equal(rec.history.filter(x=>x.derivation).length,6);
 assert.equal(new Set(rec.sourceEvidence.map(x=>x.sourceKey)).size,6);assert.equal(s.tests.length,9);
 s.tests=[];c.Engine.recomputeSkills();assert.equal(rec.sourceEvidence.length,0);assert.equal(rec.confidence,'Low');assert.equal(rec.history.filter(x=>x.derivation).length,0);
});
test('Editing, removing and restoring a source rebuilds scores without adding result samples',()=>{
 const c=runtime(),s=c.Store.get();
 c.Engine.addTest({id:'score-a',date:'2026-09-20',scores:{objective:55,total:90}});
 c.Engine.addTest({id:'score-b',date:'2026-09-21',scores:{objective:88,total:120}});
 c.Engine.updateTest('score-b',{scores:{objective:66,total:105}});
 assert.equal(s.skillScores.Accuracy.score,60);assert.equal(s.skillScores.Accuracy.sourceEvidence.length,2);assert.equal(s.skillScores.Accuracy.history.filter(x=>x.derivation).length,2);
 const before=JSON.stringify(s.skillScores),other=runtime();other.Store.importJSON(c.Store.exportJSON(),'replace');other.Engine.recomputeSkills();assert.equal(JSON.stringify(other.Store.get().skillScores),before);
 c.Engine.removeTest('score-b');assert.equal(s.skillScores.Accuracy.score,50);assert.equal(s.skillScores.Accuracy.sourceEvidence.length,1);
 c.Engine.removeTest('score-a');assert.equal(s.skillScores.Accuracy.sourceEvidence.length,0);assert.equal(s.skillScores.Accuracy.confidence,'Low');
});
test('Practice rolling averages use distinct source rows and rebuild after a source changes or is removed',()=>{
 const c=runtime(),s=c.Store.get();
 [20,40,60,80,100,100].forEach((accuracy,i)=>c.Engine.addPractice({id:'practice-'+i,module:'B',accuracy}));
 const rec=s.skillScores.Grammar;assert.equal(rec.score,76);assert.equal(rec.sourceEvidence.length,6);assert.equal(rec.confidence,'High');
 const before=JSON.stringify(rec);c.Engine.recomputeSkills();c.Engine.recomputeSkills();assert.equal(JSON.stringify(rec),before);
 s.practiceLogs.push({id:'practice-5',module:'B',date:'2026-09-21',accuracy:0});c.Engine.recomputeSkills();
 assert.equal(rec.score,56);assert.equal(rec.sourceEvidence.length,6);assert.equal(rec.history.filter(x=>x.derivation).length,6);
 c.Engine.removePractice('practice-5');assert.equal(rec.score,60);assert.equal(rec.sourceEvidence.length,5);assert.equal(rec.confidence,'Medium');
 assert.equal(s.question_attempts.length,0);assert.equal(Object.keys(s.masteryEvidence).length,0);
});
test('Merged legacy explanations survive recomputation while removed source projections do not',()=>{
 const c=runtime();c.Engine.addPractice({id:'merged-p1',module:'C',accuracy:80});
 c.Store.importJSON(JSON.stringify({schema:1,settings:{},skillScores:{Reading:{evidence:['old-remote'],history:[null,{date:'2026-08-01',score:62,note:'remote history'}]}}}),'merge','keep-local');
 c.Engine.recomputeSkills();const rec=c.Store.get().skillScores.Reading,before=JSON.stringify(rec);
 assert.equal(rec.evidence.filter(x=>x==='old-remote').length,1);assert.equal(rec.sourceEvidence.length,1);assert.equal(rec.confidence,'Low');
 assert.ok(rec.history.includes(null));assert.ok(rec.history.some(x=>x&&x.note==='remote history'));
 for(let i=0;i<4;i++)c.Engine.recomputeSkills();assert.equal(JSON.stringify(rec),before);
 c.Engine.removePractice('merged-p1');assert.ok(rec.evidence.includes('old-remote'));assert.equal(rec.evidence.some(x=>String(x).includes('练习记录 merged-p1')),false);
 assert.equal(rec.sourceEvidence.length,0);assert.equal(rec.recordedResults.projectedEvidence.length,0);
 const empty=JSON.stringify(rec);c.Engine.recomputeSkills();assert.equal(JSON.stringify(rec),empty);
});
test('The last row for a practice ID determines its module before per-module aggregation',()=>{
 const c=runtime(),s=c.Store.get();
 c.Engine.addPractice({id:'move-a',module:'C',accuracy:80});c.Engine.addPractice({id:'move-b',module:'C',accuracy:80});c.Engine.addPractice({id:'move-a',module:'B',accuracy:90});
 const reading=s.skillScores.Reading,grammar=s.skillScores.Grammar;
 assert.equal(reading.sourceEvidence.length,1);assert.equal(reading.sourceEvidence[0].sourceId,'move-b');assert.equal(reading.score,80);
 assert.equal(grammar.sourceEvidence.length,1);assert.equal(grammar.sourceEvidence[0].sourceId,'move-a');assert.equal(grammar.score,90);
 assert.equal(reading.history.filter(x=>x&&x.derivation).length,1);assert.equal(grammar.history.filter(x=>x&&x.derivation).length,1);assert.equal(s.practiceLogs.length,3);
 const before=JSON.stringify(s.skillScores);c.Engine.recomputeSkills();assert.equal(JSON.stringify(s.skillScores),before);
});
fs.mkdirSync(path.join(root,'docs/reviews/learning-simplification-20261004'),{recursive:true});
fs.writeFileSync(path.join(root,'docs/reviews/learning-simplification-20261004/learning-flow-tests.json'),JSON.stringify({passed:results.filter(x=>x.passed).length,total:results.length,results},null,2));
if(results.some(x=>!x.passed))process.exitCode=1;
