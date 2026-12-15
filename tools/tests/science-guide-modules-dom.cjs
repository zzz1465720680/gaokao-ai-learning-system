/* Actual index scripts with controlled DOM/localStorage/flush, not native IDB. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runtime,clone,body,open,tick,deferred,root}=require('./recovery-dom-runtime.cjs');
function panel(c){const p=[...c.document.querySelectorAll('#view details')].find(p=>p.firstElementChild.textContent.startsWith('加载完整推导'));assert(p);return p;}
function hidden(p){assert.equal(body(p).hidden,true);assert.equal(body(p).textContent,'');assert.equal(body(p).querySelector('img,svg,.worked-steps'),null);}
function noAttempt(c){assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);}
async function saveFlow(id,subject='biology'){
 const c=runtime(),a=c.SubjectLearning.get(subject),ctx=a.context(id);assert.equal(c.SCIENCE_GUIDE_MODULE_STATUS.state,'ready');
 const entry=a.courseExamples(id).find(e=>e.originals.some(x=>x.key==='guide:0'));assert(entry);ctx.teaching.stage='examples';ctx.teaching.exampleKey=entry.identity;ctx.teaching.example=entry.legacyIndex;
 const pending=deferred();c.Store.flush=()=>pending.promise;c.LearningUI.openCourse(subject,id);await tick();let p=panel(c);hidden(p);
 pending.resolve({ok:false});await tick();hidden(p);
 c.Store.flush=async()=>({ok:true});open(c,p);await tick();assert.equal(body(p).hidden,false);assert(body(p).textContent.includes(a.selectedExample(id).example.answer));
 const saved=clone({exposures:ctx.exposures,referenceViews:ctx.referenceViews,round:ctx.round});noAttempt(c);await c.Store.flush();
 const r=runtime({mem:c.mem}),ra=r.SubjectLearning.get(subject);r.LearningUI.openCourse(subject,id);await tick();assert.equal(body(panel(r)).hidden,false);assert.deepEqual(clone({exposures:ra.context(id).exposures,referenceViews:ra.context(id).referenceViews,round:ra.context(id).round}),saved);noAttempt(r);
}
async function priorRecord(){
 const fixture=JSON.parse(fs.readFileSync(path.join(root,'tools/tests/fixtures/biology-microbiology-prior-tech8-reference.json'),'utf8'));
 const c=runtime({mem:clone(fixture.mem)}),a=c.SubjectLearning.get('biology'),id=fixture.target,before=clone(a.context(id));assert.deepEqual(before,fixture.before);
 c.LearningUI.openCourse('biology',id);await tick();const after=clone(a.context(id));assert.equal(after.round,before.round);
 for(const key of ['exposures','exposureQuestions'])for(const [qid,value]of Object.entries(before[key]))assert.deepEqual(after[key][qid],value);
 for(const receipt of before.referenceViews)assert.deepEqual(after.referenceViews.find(v=>v.source===receipt.source),receipt);
 noAttempt(c);await c.Store.flush();const r=runtime({mem:c.mem});for(const key of ['round','exposures','exposureQuestions','referenceViews','history','responses','drafts'])assert.deepEqual(clone(r.SubjectLearning.get('biology').context(id)[key]),after[key]);noAttempt(r);
}
(async()=>{
 if(process.argv.includes('--physics-only')){await saveFlow('PHY-SYN-0005','physics');console.log('PASS existing physics lesson after additive loader failed-save / retry / reload');return;}
 await saveFlow('BIO-EXPT-0013');console.log('PASS new module lesson failed-save / retry / reload');
 await saveFlow('BIO-CELL-0012');console.log('PASS immutable-baseline lesson failed-save / retry / reload');
 await saveFlow('PHY-SYN-0005','physics');console.log('PASS existing physics lesson after additive loader failed-save / retry / reload');
 await priorRecord();console.log('PASS actual-680 synthetic TECH8 partial record retained through module registration/open/reload');
})().catch(e=>{console.error(e);process.exitCode=1;});
