/* Actual application route handlers and DOM with isolated synthetic storage.
   This is not browser layout, native IndexedDB, Windows or teacher review. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runtime,click,open,body,tick,deferred,root,clone}=require('./recovery-dom-runtime.cjs');
const tests=[],test=(name,run)=>tests.push({name,run});
const counters={englishRoutes:0,englishExamples:0,scienceRoutes:0,scienceExamples:0,anatomyGuides:0,guardedRestoredScience:0};
function noAttempts(c){assert.equal(c.Store.get().question_attempts.length,0);assert.equal(Object.keys(c.Store.get().masteryEvidence).length,0);}
function noPractice(c){assert.equal(c.document.querySelectorAll('.course-question,.physics-question,input[type=radio]').length,0);noAttempts(c);}
function nodeText(node,values){for(const text of values)assert.ok(node.textContent.includes(text),text);}
function scienceRoute(c,guide,id){c.LearningUI.openCourse(guide.subject,id);return c.SubjectLearning.get(guide.subject);}
async function press(c,label){click(c,label);await tick();}

test('All English routes render every concept, example step, contrast and recap before optional practice',async()=>{
 const c=runtime();
 const projected=require('./writing-speech-projection.cjs').teachingBeforeSpeech(c.TEACHING_GUIDES);
 assert.equal(Object.keys(projected.guides).length,111);assert.equal(projected.meta.worked_examples,239);
 const beforeMilestones=require('./comp-milestones-projection.cjs').teachingBeforeMilestones(c.TEACHING_GUIDES);
 assert.equal(Object.keys(beforeMilestones.guides).length,140);assert.equal(beforeMilestones.meta.worked_examples,328);
 const beforeRealPaper=require('./comp-real-paper-projection.cjs').teachingBeforeRealPaper(beforeMilestones);
 assert.equal(Object.keys(beforeRealPaper.guides).length,139);assert.equal(beforeRealPaper.meta.worked_examples,325);
 const beforeFullPaper=require('./comp-full-paper-projection.cjs').teachingBeforeFullPaper(beforeRealPaper);
 assert.equal(Object.keys(beforeFullPaper.guides).length,138);assert.equal(beforeFullPaper.meta.worked_examples,322);
 const beforeTimed=require('./comp-timed-projection.cjs').teachingBeforeTimed(beforeFullPaper);
 assert.equal(Object.keys(beforeTimed.guides).length,137);assert.equal(beforeTimed.meta.worked_examples,319);
 const beforePreexam=require('./strategy-preexam-projection.cjs').teachingBeforePreexam(beforeTimed);
 assert.equal(Object.keys(beforePreexam.guides).length,136);assert.equal(beforePreexam.meta.worked_examples,316);
 const beforeSchedule=require('./strategy-schedule-projection.cjs').teachingBeforeSchedule(beforePreexam);
 assert.equal(Object.keys(beforeSchedule.guides).length,135);assert.equal(beforeSchedule.meta.worked_examples,313);
 const beforeScore=require('./strategy-score-projection.cjs').teachingBeforeScore(beforeSchedule);
 assert.equal(Object.keys(beforeScore.guides).length,134);assert.equal(beforeScore.meta.worked_examples,310);
 const beforeSheet=require('./strategy-sheet-projection.cjs').teachingBeforeSheet(beforeScore);
 assert.equal(Object.keys(beforeSheet.guides).length,133);assert.equal(beforeSheet.meta.worked_examples,307);
 const beforeOrder=require('./strategy-order-projection.cjs').teachingBeforeOrder(beforeSheet);
 assert.equal(Object.keys(beforeOrder.guides).length,132);assert.equal(beforeOrder.meta.worked_examples,304);
 const beforeTime=require('./strategy-time-projection.cjs').teachingBeforeTime(beforeOrder);
 assert.equal(Object.keys(beforeTime.guides).length,131);assert.equal(beforeTime.meta.worked_examples,301);
 const beforeProgression=require('./writing-progression-projection.cjs').teachingBeforeProgression(c.TEACHING_GUIDES);
 const beforeMaterialBank=require('./writing-material-bank-projection.cjs').teachingBeforeMaterialBank(c.TEACHING_GUIDES);
 const beforeSuggestion=require('./writing-suggestion-projection.cjs').teachingBeforeSuggestion(c.TEACHING_GUIDES);
 const beforePitfalls=require('./writing-pitfalls-projection.cjs').teachingBeforePitfalls(c.TEACHING_GUIDES);
 const beforeFormat=require('./writing-format-projection.cjs').teachingBeforeFormat(c.TEACHING_GUIDES);
 const beforeEmotion=require('./writing-emotion-projection.cjs').teachingBeforeEmotion(c.TEACHING_GUIDES);
 const beforeOpeningClosing=require('./writing-opening-closing-projection.cjs').teachingBeforeOpeningClosing(c.TEACHING_GUIDES);
 const beforeTransitions=require('./writing-transitions-projection.cjs').teachingBeforeTransitions(c.TEACHING_GUIDES);
 const beforePassive=require('./writing-passive-projection.cjs').teachingBeforePassive(c.TEACHING_GUIDES);
 const beforeEmphasis=require('./writing-emphasis-projection.cjs').teachingBeforeEmphasis(c.TEACHING_GUIDES);
 const beforeInversion=require('./writing-inversion-projection.cjs').teachingBeforeInversion(c.TEACHING_GUIDES);
 const beforeNoun=require('./writing-noun-clauses-projection.cjs').teachingBeforeNounClauses(c.TEACHING_GUIDES);
 const beforeAdverbial=require('./writing-adverbial-clauses-projection.cjs').teachingBeforeAdverbialClauses(c.TEACHING_GUIDES);
 const beforeRelative=require('./writing-relative-clauses-projection.cjs').teachingBeforeRelativeClauses(c.TEACHING_GUIDES);
 const beforeOpinion=require('./writing-opinion-suggestion-projection.cjs').teachingBeforeOpinionSuggestion(c.TEACHING_GUIDES);
 const beforeLogical=require('./writing-logical-relations-projection.cjs').teachingBeforeLogicalRelations(c.TEACHING_GUIDES);
 const beforeCause=require('./writing-cause-comparison-projection.cjs').teachingBeforeCauseComparison(c.TEACHING_GUIDES);
 const beforeChart=require('./writing-chart-materials-projection.cjs').teachingBeforeChartMaterials(c.TEACHING_GUIDES);
 const beforeContinuation=require('./writing-continuation-reading-projection.cjs').teachingBeforeContinuationReading(beforeChart);
 assert.deepEqual(Object.keys(beforeContinuation.guides).filter(id=>!projected.guides[id]),['WRITE-0036']);
 assert.deepEqual(Object.keys(beforeChart.guides).filter(id=>!beforeContinuation.guides[id]),['WRITE-0028']);
 assert.deepEqual(Object.keys(require('./writing-cause-comparison-projection.cjs').teachingBeforeCauseComparison(c.TEACHING_GUIDES).guides).filter(id=>!beforeChart.guides[id]),['WRITE-0038']);
 const historicalCounts={routes:0,examples:0},beforeChartCounts={routes:0,examples:0},beforeCauseCounts={routes:0,examples:0},beforeLogicalCounts={routes:0,examples:0},beforeOpinionCounts={routes:0,examples:0},beforeRelativeCounts={routes:0,examples:0},beforeAdverbialCounts={routes:0,examples:0},beforeNounCounts={routes:0,examples:0},beforeInversionCounts={routes:0,examples:0};
 for(const [id,g] of Object.entries(c.TEACHING_GUIDES.guides)){
  c.LearningUI.openCourse('english',id);counters.englishRoutes++;if(beforeInversion.guides[id])beforeInversionCounts.routes++;if(beforeNoun.guides[id])beforeNounCounts.routes++;if(beforeAdverbial.guides[id])beforeAdverbialCounts.routes++;if(beforeRelative.guides[id])beforeRelativeCounts.routes++;if(beforeOpinion.guides[id])beforeOpinionCounts.routes++;if(beforeLogical.guides[id])beforeLogicalCounts.routes++;if(beforeCause.guides[id])beforeCauseCounts.routes++;if(beforeChart.guides[id])beforeChartCounts.routes++;if(beforeContinuation.guides[id])historicalCounts.routes++;
  assert.equal(c.currentPage,'courseStudy');noPractice(c);
  const sheet=c.document.querySelector('.teaching-sheet');
  assert.equal(sheet.querySelectorAll('.concept-block').length,g.concepts.length,id);
  nodeText(sheet,[g.hook,...g.concepts.flatMap(x=>[x.title,x.body])]);
  assert.equal(c.CourseContent.context('K:'+id).readDone,false,id);
  click(c,'02 跟着例题');
  for(const e of g.examples){
   const gate=c.document.querySelector('.worked-reference');
   if(gate){assert.equal(gate.querySelector('.worked-example'),null);open(c,gate);await tick();}
   const article=c.document.querySelector('.worked-example');
   assert.equal(article.querySelector('h3').textContent,e.title,id);
   assert.equal(article.querySelector('.worked-problem').textContent,e.problem,id);
   assert.equal(article.querySelectorAll('.worked-steps li').length,e.steps.length,id);
   nodeText(article,[e.answer,e.transfer,...e.steps.flatMap(x=>[x.title,x.body])]);
   assert.equal(article.querySelectorAll('.worked-word-help li').length,(e.glosses||[]).length,id);
   assert.equal(article.querySelectorAll('.worked-sentence-map').length,(e.sentence_maps||[]).length,id);
   counters.englishExamples++;if(beforeInversion.guides[id])beforeInversionCounts.examples++;if(beforeNoun.guides[id])beforeNounCounts.examples++;if(beforeAdverbial.guides[id])beforeAdverbialCounts.examples++;if(beforeRelative.guides[id])beforeRelativeCounts.examples++;if(beforeOpinion.guides[id])beforeOpinionCounts.examples++;if(beforeLogical.guides[id])beforeLogicalCounts.examples++;if(beforeCause.guides[id])beforeCauseCounts.examples++;if(beforeChart.guides[id])beforeChartCounts.examples++;if(beforeContinuation.guides[id])historicalCounts.examples++;noPractice(c);click(c,'还没懂，换个例子');
  }
  assert.equal(c.document.querySelector('.worked-example h3').textContent,g.examples[0].title);
  click(c,'03 对比与易错');nodeText(c.document.querySelector('.teaching-sheet'),[...g.pitfalls,...g.recap,...g.contrasts.flatMap(x=>[x.left,x.right,x.rule])]);
  noPractice(c);
 }
 assert.equal(historicalCounts.routes,Object.keys(projected.guides).length+1);assert.equal(historicalCounts.examples,projected.meta.worked_examples+3);
 assert.equal(beforeChartCounts.routes,historicalCounts.routes+1);assert.equal(beforeChartCounts.examples,historicalCounts.examples+4);
 assert.equal(beforeCauseCounts.routes,beforeChartCounts.routes+1);assert.equal(beforeCauseCounts.examples,beforeChartCounts.examples+3);
 assert.deepEqual(Object.keys(beforeLogical.guides).filter(id=>!beforeCause.guides[id]),['WRITE-0027']);
 assert.equal(beforeLogicalCounts.routes,beforeCauseCounts.routes+1);assert.equal(beforeLogicalCounts.examples,beforeCauseCounts.examples+3);
 assert.deepEqual(Object.keys(beforeOpinion.guides).filter(id=>!beforeLogical.guides[id]),['WRITE-0023']);
 assert.deepEqual(Object.keys(beforeRelative.guides).filter(id=>!beforeOpinion.guides[id]),['WRITE-0026']);
 assert.equal(beforeOpinionCounts.routes,beforeLogicalCounts.routes+1);assert.equal(beforeOpinionCounts.examples,beforeLogicalCounts.examples+4);
 assert.equal(beforeRelativeCounts.routes,beforeOpinionCounts.routes+1);assert.equal(beforeRelativeCounts.examples,beforeOpinionCounts.examples+3);
 assert.deepEqual(Object.keys(beforeAdverbial.guides).filter(id=>!beforeRelative.guides[id]),['WRITE-0015']);
 assert.equal(beforeAdverbialCounts.routes,beforeRelativeCounts.routes+1);assert.equal(beforeAdverbialCounts.examples,beforeRelativeCounts.examples+3);
 assert.deepEqual(Object.keys(beforeNoun.guides).filter(id=>!beforeAdverbial.guides[id]),['WRITE-0016']);
 assert.equal(beforeNounCounts.routes,beforeAdverbialCounts.routes+1);assert.equal(beforeNounCounts.examples,beforeAdverbialCounts.examples+3);
 assert.equal(beforeNounCounts.routes,119);assert.equal(beforeNounCounts.examples,265);
 assert.deepEqual(Object.keys(beforeInversion.guides).filter(id=>!beforeNoun.guides[id]),['WRITE-0017']);
 assert.equal(beforeInversionCounts.routes,beforeNounCounts.routes+1);assert.equal(beforeInversionCounts.examples,beforeNounCounts.examples+3);
 assert.equal(beforeInversionCounts.routes,120);assert.equal(beforeInversionCounts.examples,268);
 assert.deepEqual(Object.keys(beforeEmphasis.guides).filter(id=>!beforeInversion.guides[id]),['WRITE-0019']);
 assert.equal(Object.keys(beforeEmphasis.guides).length,beforeInversionCounts.routes+1);assert.equal(beforeEmphasis.meta.worked_examples,beforeInversionCounts.examples+3);
 assert.deepEqual(Object.keys(beforePassive.guides).filter(id=>!beforeEmphasis.guides[id]),['WRITE-0020']);
 assert.equal(Object.keys(beforePassive.guides).length,Object.keys(beforeEmphasis.guides).length+1);assert.equal(beforePassive.meta.worked_examples,beforeEmphasis.meta.worked_examples+3);
 assert.deepEqual(Object.keys(beforeTransitions.guides).filter(id=>!beforePassive.guides[id]),['WRITE-0021']);
 assert.equal(Object.keys(beforeTransitions.guides).length,Object.keys(beforePassive.guides).length+1);assert.equal(beforeTransitions.meta.worked_examples,beforePassive.meta.worked_examples+3);
 assert.deepEqual(Object.keys(beforeOpeningClosing.guides).filter(id=>!beforeTransitions.guides[id]),['WRITE-0022']);
 assert.equal(Object.keys(beforeOpeningClosing.guides).length,Object.keys(beforeTransitions.guides).length+1);assert.equal(beforeOpeningClosing.meta.worked_examples,beforeTransitions.meta.worked_examples+3);
 assert.deepEqual(Object.keys(beforeEmotion.guides).filter(id=>!beforeOpeningClosing.guides[id]),['WRITE-0025']);
 assert.equal(Object.keys(beforeEmotion.guides).length,Object.keys(beforeOpeningClosing.guides).length+1);assert.equal(beforeEmotion.meta.worked_examples,beforeOpeningClosing.meta.worked_examples+3);
 assert.deepEqual(Object.keys(beforeFormat.guides).filter(id=>!beforeEmotion.guides[id]),['WRITE-0031']);
 assert.equal(Object.keys(beforeFormat.guides).length,Object.keys(beforeEmotion.guides).length+1);assert.equal(beforeFormat.meta.worked_examples,beforeEmotion.meta.worked_examples+3);
 assert.deepEqual(Object.keys(beforeProgression.guides).filter(id=>!beforeMaterialBank.guides[id]),['WRITE-0033']);
 assert.deepEqual(Object.keys(beforeMaterialBank.guides).filter(id=>!beforeSuggestion.guides[id]),['WRITE-0014']);
 assert.deepEqual(Object.keys(beforePitfalls.guides).filter(id=>!beforeFormat.guides[id]),['WRITE-0005']);
 assert.deepEqual(Object.keys(beforeSuggestion.guides).filter(id=>!beforePitfalls.guides[id]),['WRITE-0006']);
 assert.equal(counters.englishRoutes,Object.keys(beforeSuggestion.guides).length+13);assert.equal(counters.englishExamples,beforeSuggestion.meta.worked_examples+39);
 assert.deepEqual(Object.keys(beforeTime.guides).filter(id=>!beforeProgression.guides[id]),['WRITE-0034']);
 assert.deepEqual(Object.keys(beforeOrder.guides).filter(id=>!beforeTime.guides[id]),['STRAT-0001']);
 assert.deepEqual(Object.keys(beforeSheet.guides).filter(id=>!beforeOrder.guides[id]),['STRAT-0002']);
 assert.deepEqual(Object.keys(beforeScore.guides).filter(id=>!beforeSheet.guides[id]),['STRAT-0003']);
 assert.deepEqual(Object.keys(beforeSchedule.guides).filter(id=>!beforeScore.guides[id]),['STRAT-0004']);
 assert.deepEqual(Object.keys(beforePreexam.guides).filter(id=>!beforeSchedule.guides[id]),['STRAT-0005']);
 assert.equal(Object.keys(beforeTimed.guides).length,Object.keys(beforePreexam.guides).length+1);assert.equal(beforeTimed.meta.worked_examples,beforePreexam.meta.worked_examples+3);
 assert.deepEqual(Object.keys(beforeTimed.guides).filter(id=>!beforePreexam.guides[id]),['STRAT-0006']);
 assert.deepEqual(Object.keys(beforeFullPaper.guides).filter(id=>!beforeTimed.guides[id]),['COMP-0001']);
 assert.deepEqual(Object.keys(beforeRealPaper.guides).filter(id=>!beforeFullPaper.guides[id]),['COMP-0002']);
 assert.deepEqual(Object.keys(beforeMilestones.guides).filter(id=>!beforeRealPaper.guides[id]),['COMP-0003']);
 assert.deepEqual(Object.keys(c.TEACHING_GUIDES.guides).filter(id=>!beforeMilestones.guides[id]),['COMP-0004']);
 assert.equal(counters.englishRoutes,Object.keys(beforeFullPaper.guides).length+3);assert.equal(counters.englishExamples,beforeFullPaper.meta.worked_examples+9);
 assert.equal(counters.englishRoutes,141);assert.equal(counters.englishExamples,331);
});

test('All adapted anatomy segments render unchanged, including the existing READ-0016 display repair',()=>{
 const c=runtime();
 for(const id of c.TEACHING_GUIDES.recovery.anatomy_adapter_ids){
  const g=c.TeachingUI.guide(id);c.renderLesson(id);
  assert.equal(g.anatomy.length,1,id);
  const blocks=[...c.document.querySelectorAll('.sentence-anatomy .anatomy-part')];
  assert.equal(blocks.length,g.anatomy[0].parts.length,id);assert.ok(blocks.length>0,id);
  g.anatomy[0].parts.forEach((p,i)=>{assert.equal(blocks[i].querySelector('strong').textContent,p.text);nodeText(blocks[i],[p.role,p.note]);});
  counters.anatomyGuides++;noPractice(c);
 }
 assert.ok(c.TEACHING_GUIDES.recovery.anatomy_adapter_ids.includes('READ-0016'));
 assert.equal(counters.anatomyGuides,20);
});

test('Every previously supplied English practice set keeps question IDs, notes/history and drafts; new explanation-only scope is explicit',async()=>{
 const c=runtime(),expected={};
 for(const [id,g] of Object.entries(c.TEACHING_GUIDES.guides)){
  const key='K:'+id,ctx=c.CourseContent.context(key),qs=c.CourseContent.questions(key);
  if(id==='GRAM-0016'){assert.equal(qs.length,0);assert.equal(c.CourseContent.lesson(id).practice_status,'EXPLANATION_ONLY');continue;}
  assert.ok(qs.length,id);const first=qs[0];ctx.history=[{round:0,reflection:'Original '+id,responses:{old:{value:'Prior answer'}}}];
  ctx.reflection='Original note '+id;ctx.drafts[first.id]='Saved draft '+id;
  const history=JSON.stringify(ctx.history);expected[id]={history,draft:ctx.drafts[first.id],first:first.id};
  c.LearningUI.openCourse('english',id);noPractice(c);click(c,'04 我想练一练');
  assert.equal(c.document.querySelectorAll('.course-question').length,1,id);
  assert.equal(c.document.querySelector('.course-question').getAttribute('data-question-id'),first.id,id);
  const note=c.document.querySelector('textarea[aria-label="本课复盘"]');assert.equal(note.value,'Original note '+id);
  note.value='Updated note '+id;note.dispatchEvent(new c.Event('input'));click(c,'回到讲解');noPractice(c);
  assert.equal(JSON.stringify(c.CourseContent.context(key).history),history,id);
 }
 await c.Store.flush();const restored=runtime({mem:c.mem});
 for(const [id,e] of Object.entries(expected)){
  const ctx=restored.CourseContent.context('K:'+id);assert.equal(JSON.stringify(ctx.history),e.history,id);
  assert.equal(ctx.reflection,'Updated note '+id);assert.equal(ctx.drafts[e.first],e.draft);
  assert.equal(Object.keys(ctx.responses).length,0);assert.equal(ctx.completedAt,'');
 }
 noAttempts(restored);
});

test('All 58 science routes render every restored scope, diagram description and 116 complete examples',async()=>{
 const c=runtime();
 for(const [id,g] of Object.entries(c.SCIENCE_GUIDES.guides)){
  const api=scienceRoute(c,g,id);counters.scienceRoutes++;noPractice(c);
  const support=[...c.document.querySelectorAll('details')].find(n=>n.firstElementChild.textContent.startsWith('展开深讲要点与图解'));
  if(support){assert.equal(body(support).hidden,true);open(c,support);await tick();assert.equal(body(support).hidden,false);}
  if(api.guideUsesScopedReferences(id)){
   const scoped=[...c.document.querySelectorAll('.science-deep-support > details')];assert.equal(scoped.length,2,id);
   for(const region of scoped){assert.equal(body(region).hidden,true);open(c,region);await tick();assert.equal(body(region).hidden,false);}
  }
  nodeText(c.document.querySelector('.science-deep-support'),[...g.scope,...g.recap,g.diagram.title,g.diagram.description]);
  for(const [i,e] of g.examples.entries()){
   const index=api.examples(id).findIndex(x=>x.key==='guide:'+i);assert.ok(index>=0,id);
   assert.ok(api.setTeaching(id,{example:index},api.context(id).round).ok);c.App.rerender();
   const guard=c.document.querySelector('.science-reused-example>details');
   if(guard){assert.equal(body(guard).hidden,true);open(c,guard);await tick();assert.equal(body(guard).hidden,false);}
   const article=c.document.querySelector('.worked-example');assert.equal(article.querySelector('h3').textContent,e.title,id);
   assert.equal(article.querySelectorAll('.worked-steps li').length,e.steps.length,id);
   nodeText(article,[e.problem,e.answer,e.transfer,...e.steps.flatMap(x=>[x.title,x.body])]);
   counters.scienceExamples++;noPractice(c);
  }
  assert.ok(api.examples(id).some(x=>x.kind==='source'),id);
  assert.equal(Object.keys(api.context(id).responses).length,0,id);
 }
 assert.equal(counters.scienceRoutes,58);assert.equal(counters.scienceExamples,116);
 const baseline=JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname,'../content/organic_functional_reactions_baseline.json'),'utf8'));
 assert.equal(Object.keys(baseline.original_guide_sha256).length,50);
 const added=Object.keys(c.SCIENCE_GUIDES.guides).filter(id=>!Object.hasOwn(baseline.original_guide_sha256,id));
 assert.deepEqual(added.sort(),Array.from({length:8},(_,i)=>'CHEM-ORGC-'+String(i+13).padStart(4,'0')));
});

test('Every science guide preserves notes, old answers and history while optional practice and original IDs remain available',async()=>{
 const c=runtime(),expected={};
 for(const [id,g] of Object.entries(c.SCIENCE_GUIDES.guides)){
  const api=c.SubjectLearning.get(g.subject),ctx=api.context(id),qids=api.questionIds(id);
  ctx.history=[{round:0,reflection:'Original '+id,responses:{old:{value:'Prior answer'}}}];
  ctx.drafts[qids[0]]='Saved science draft '+id;ctx.responses[qids[0]]={value:'Prior science answer '+id,correct:null,review:'again'};
  expected[id]={subject:g.subject,qid:qids[0],history:JSON.stringify(ctx.history),response:JSON.stringify(ctx.responses[qids[0]])};
  scienceRoute(c,g,id);noPractice(c);const note=c.document.querySelector('textarea[aria-label="本课可选笔记"]');
  note.value='Updated science note '+id;note.dispatchEvent(new c.Event('input'));
  await press(c,'我想练一练（自愿）');assert.equal(c.document.querySelectorAll('.physics-question').length,1,id);
  assert.equal(c.document.querySelector('.physics-question').getAttribute('data-question-id'),qids[0],id);
  nodeText(c.document.querySelector('.physics-question'),['Prior science answer '+id]);
  await press(c,'回到概念与完整示范');noPractice(c);
 }
 await c.Store.flush();const restored=runtime({mem:c.mem});
 for(const [id,e] of Object.entries(expected)){
  const ctx=restored.SubjectLearning.get(e.subject).context(id);assert.equal(ctx.reflection,'Updated science note '+id);
  assert.equal(JSON.stringify(ctx.history),e.history);assert.equal(JSON.stringify(ctx.responses[e.qid]),e.response);
  assert.equal(ctx.drafts[e.qid],'Saved science draft '+id);
 }
 noAttempts(restored);
});

test('Restored review-linked science support and worked answers wait for durable exposure and remain hidden on save failure',async()=>{
 const seed=runtime(),ids=seed.SCIENCE_GUIDES.recovery.restored_guide_ids.filter(id=>(seed.SCIENCE_GUIDES.guides[id].review_question_ids||[]).length);
 assert.ok(ids.length>0,'Expected separately evidenced restored review links');
 for(const id of ids){
  const c=runtime(),g=c.SCIENCE_GUIDES.guides[id],api=scienceRoute(c,g,id),declared=Array.from(g.review_question_ids),d=deferred(),flush=c.Store.flush;
  const support=[...c.document.querySelectorAll('details')].find(n=>n.firstElementChild.textContent.startsWith('展开深讲要点与图解'));
  const example=c.document.querySelector('.science-reused-example>details');assert.ok(support&&example,id);
  c.Store.flush=()=>d.promise;open(c,support);await tick();assert.equal(body(support).hidden,true,id);
  assert.deepEqual(Object.keys(api.context(id).exposures).sort(),declared.slice().sort(),id);noAttempts(c);
  d.resolve({ok:true});await tick();assert.equal(body(support).hidden,false,id);
  c.Store.flush=async()=>({ok:false,reason:'Synthetic failed save'});open(c,example);await tick();
  assert.equal(body(example).hidden,true,id);assert.equal(example.open,false,id);
  c.Store.flush=flush;open(c,example);await tick();assert.equal(body(example).hidden,false,id);
  for(const qid of declared)assert.ok(c.LearningEvidence.seen({...clone(api.question(id,qid)),id:'restored-clone:'+qid}));
  assert.equal(Object.keys(api.context(id).responses).length,0,id);noAttempts(c);counters.guardedRestoredScience++;
 }
});

test('Unsupported native diagram kinds retain the full existing text fallback and supported kinds render native SVG',()=>{
 const c=runtime(),report=c.SCIENCE_GUIDES.recovery;
 for(const [id,kind] of Object.entries(report.unsupported_native_visuals)){
  const diagram=c.SCIENCE_GUIDES.guides[id].diagram,node=c.TeachingUI.diagram(diagram);
  assert.equal(c.TeachingDiagrams.render(diagram.visual),null,kind);nodeText(node,[diagram.title,diagram.description]);
  for(const x of diagram.nodes||[])nodeText(node,[typeof x==='string'?x:x.label||x.text||'']);
 }
 for(const id of report.native_diagram_ids){const node=c.TeachingUI.diagram(c.SCIENCE_GUIDES.guides[id].diagram);assert.ok(node.querySelector('svg'),id);}
});

(async()=>{const results=[];for(const {name,run} of tests){try{await run();results.push({name,passed:true});console.log('PASS '+name);}catch(error){results.push({name,passed:false,error:error.stack});console.error('FAIL '+name+'\n'+error.stack);}}
const report={scope:'Actual application route handlers and DOM with synthetic storage; no native browser, IndexedDB, Windows or teacher-review claim.',passed:results.filter(r=>r.passed).length,total:results.length,counters,results};
fs.writeFileSync(path.join(root,'docs/recovery/merged-teaching-dom.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:report.passed,total:report.total,counters}));if(results.some(r=>!r.passed))process.exitCode=1;})();
