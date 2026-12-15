/* Actual current course/records guard with synthetic storage; no browser claim. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runtime,clone,open,body,tick,deferred}=require('./recovery-dom-runtime.cjs');
const baseline=JSON.parse(fs.readFileSync(path.join(__dirname,'../content/restored_practice_baseline.json'),'utf8'));
const tests=[];function test(name,run){tests.push({name,run});}
test('A saved original CF02 answer retains its complete old passage after loading the restored material',()=>{
 const c=runtime(),id='M:CF-02',qid='CF-02-Q01';
 c.CourseContent.data.materials['CF-02']=clone(baseline.material_before);c.CourseContent.data.questions[qid]=clone(baseline.questions[qid]);
 assert.ok(c.CourseContent.submit(id,qid,'invited').ok);const first=clone(c.Store.get().question_attempts[0]);assert.ok(first.snapshot.context.startsWith('Our town museum recently'));
 c.Store.save(true);const next=runtime({mem:c.mem});assert.ok(next.CourseContent.data.materials['CF-02'].body.startsWith('Last month'));
 assert.deepEqual(clone(next.Store.get().question_attempts[0]),first);assert.ok(next.CourseContent.submit(id,qid,'invited').already);
 assert.ok(next.CourseContent.retry(id).ok);assert.ok(next.CourseContent.submit(id,qid,'invited').ok);
 const records=next.Store.get().question_attempts;assert.equal(records.length,2);assert.deepEqual(clone(records[0]),first);assert.ok(records[1].snapshot.context.startsWith('Last month'));assert.equal(String(records[1].version),'2');
 assert.equal(next.CourseContent.context(id).history[0].responses[qid].correct,true);assert.equal(Object.keys(next.Store.get().kbMastery).length,0);
});
function oldRejected(){const c=runtime(),qid='CF-03-Q02',id='M:CF-03',newQ=clone(c.CourseContent.data.questions[qid]);c.CourseContent.data.questions[qid]=clone(baseline.questions[qid]);assert.ok(c.CourseContent.submit(id,qid,'to explain').ok);const response=c.CourseContent.context(id).responses[qid];assert.equal(response.correct,false);c.CourseContent.data.questions[qid]=newQ;const note=c.CourseUI.revisionNote(newQ,response);c.document.getElementById('view').append(note);return{c,qid,id,response,panel:note.querySelector('details'),saved:clone(c.Store.get().question_attempts)};}
test('Recovered alternative acceptance stays hidden until evidence is saved and never regrades the old attempt',async()=>{
 const {c,qid,id,response,panel,saved}=oldRejected(),d=deferred();c.Store.flush=()=>d.promise;assert.ok(panel);open(c,panel);await tick();assert.equal(body(panel).hidden,true);assert.equal(response.correct,false);d.resolve({ok:true});await tick();assert.equal(body(panel).hidden,false);assert.ok(body(panel).textContent.includes('也可以接受'));assert.deepEqual(clone(c.Store.get().question_attempts),saved);assert.ok(c.CourseContent.retry(id).ok);const result=c.CourseContent.submit(id,qid,'to explain');assert.equal(result.response.correct,true);assert.equal(result.response.purpose,'REVIEW');assert.deepEqual(clone(c.Store.get().question_attempts[0]),saved[0]);
});
test('Failed recovered revision display closes, then retries without changing old answers',async()=>{
 const {c,response,panel,saved}=oldRejected();c.Store.flush=async()=>({ok:false,reason:'injected'});open(c,panel);await tick();assert.equal(body(panel).hidden,true);assert.equal(panel.open,false);assert.equal(response.correct,false);c.Store.flush=async()=>({ok:true});open(c,panel);await tick();assert.equal(body(panel).hidden,false);assert.deepEqual(clone(c.Store.get().question_attempts),saved);
});
(async()=>{let failures=0;for(const {name,run}of tests){try{await run();console.log('PASS '+name);}catch(e){failures++;console.error('FAIL '+name+'\n'+e.stack);}}if(failures)process.exitCode=1;})();
