/* COMP-0002: real application DOM and durable example-only reference contract. */
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { runtime, clone, click, open, body, tick, deferred } = require('./recovery-dom-runtime.cjs');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../content/comp_full_paper_revision.json')));
const B = JSON.parse(fs.readFileSync(path.join(__dirname, '../content/comp_full_paper_baseline.json')));
const kid = 'COMP-0002', key = 'K:' + kid, qid = 'CX-COMP-0002-01', contract = [[], [], [qid]], tests = [];
const legacyRegistered = ['COMP-0003','COMP-0004','COMP-0001','STRAT-0006','STRAT-0005','STRAT-0004','STRAT-0003','STRAT-0002','STRAT-0001','WRITE-0034','WRITE-0033','WRITE-0014','WRITE-0006','WRITE-0005','WRITE-0031','WRITE-0025','WRITE-0022','WRITE-0015','WRITE-0016','WRITE-0017','WRITE-0019','WRITE-0020','WRITE-0021','WRITE-0026','WRITE-0023','WRITE-0027','WRITE-0038','WRITE-0036','WRITE-0028'];
const registered = [kid, ...legacyRegistered];
function test(name, run) { tests.push({ name, run }); }
function guide(c) { return c.TEACHING_GUIDES.guides[kid]; }
function question(c) { return c.COURSE_CONTENT.questions[qid]; }
function evidence(c) { const s = c.Store.get(); return clone({ attempts:s.question_attempts, mastery:s.kbMastery, evidence:s.masteryEvidence, review:s.reviewQueue, wrong:s.wrongQuestions }); }
function gate(c, index = 2) { const s = c.TeachingUI.state(kid); s.stage = 'examples'; s.example = index; c.renderLesson(kid); return c.document.querySelector('.worked-reference'); }
function close(c, panel) { panel.open = false; panel.dispatchEvent(new c.Event('toggle')); }
function hidden(panel) { assert.equal(body(panel).hidden, true); assert.equal(body(panel).textContent, ''); assert.equal(panel.querySelector('.worked-example'), null); noReference(panel); }
function sensitiveStrings(example) {
 return [example.title,example.problem,example.answer,example.transfer,...(example.steps||[]).flatMap(s=>[s.title,s.body]),...(example.glosses||[]).flatMap(x=>[x.text,x.meaning,x.note]),...(example.sentence_maps||[]).flatMap(x=>[x.sentence,x.meaning,...x.parts.flatMap(p=>[p.role,p.text,p.note])]),...(example.diagram?[example.diagram.title,example.diagram.description,...(example.diagram.nodes||[]).flatMap(n=>typeof n==='string'?[n]:[n.label,n.detail])]:[])].filter(Boolean);
}
// Generic labels can legitimately recur in public teaching. The source suite separately
// forbids the original problem and answer in every public field and both early examples.
const publicTeachingText=JSON.stringify({...D.guide,examples:D.guide.examples.slice(0,2)});
function gatedStrings(example){return sensitiveStrings(example).filter(text=>!publicTeachingText.includes(text));}
function noReference(node, example = D.guide.examples[2]) { assert.equal(node.querySelector('.worked-example'), null); for (const text of gatedStrings(example)) assert.equal(node.textContent.includes(text), false,'Premature reference: '+text); }
function article(node, example) { assert.ok(node); for (const field of ['title','problem','answer','transfer']) if(example[field]) assert.ok(node.textContent.includes(example[field]),field); const steps=[...node.querySelectorAll('.worked-steps > li')];assert.equal(steps.length,example.steps.length); steps.forEach((s,i)=>{assert.ok(s.textContent.includes(example.steps[i].title));assert.ok(s.textContent.includes(example.steps[i].body));}); for(const [i,map] of (example.sentence_maps||[]).entries()){const row=node.querySelectorAll('.worked-sentence-map')[i];assert.ok(row);assert.equal(row.querySelector('.sentence-map-source').textContent,map.sentence);assert.equal([...row.querySelectorAll('.anatomy-part strong')].map(n=>n.textContent).join(''),map.sentence);}assert.equal(node.textContent.includes('[object Object]'),false); }

test('Legacy reviewed registries and unregistered direct rendering retain their prior behavior',()=>{
 const c=runtime();for(const id of registered.slice(1)){const g=c.TEACHING_GUIDES.guides[id];assert.deepEqual(clone(c.CourseContent.reviewedExampleReferences(id)),clone(g.example_review_question_ids));for(const mid of Object.keys(g.material_review_question_ids||{}))assert.equal(c.CourseContent.materialReview(mid).ok,true);}let count=0;for(const [id]of Object.entries(c.TEACHING_GUIDES.guides)){if(registered.includes(id))continue;assert.equal(c.CourseContent.reviewedExampleReferences(id),null);const examples=c.TeachingUI.examples(id);if(!examples.length)continue;assert.equal(c.TeachingUI.reviewedWorked(id,examples[0],0,examples.length).outerHTML,c.TeachingUI.worked(examples[0],0,examples.length).outerHTML,id);count++;}assert.ok(count>0);
});
test('All thirty registered contracts reject missing, empty, extra and wrong-owner declarations while valid empty rows render',()=>{
 const ids=registered;
 for(const id of ids){
  const c=runtime(),g=c.TEACHING_GUIDES.guides[id],mapping=clone(g.example_review_question_ids),before=evidence(c);
  assert.deepEqual(clone(c.CourseContent.reviewedExampleReferences(id)),mapping,id);
  for(const [index,row]of mapping.entries()){
   const node=c.TeachingUI.reviewedWorked(id,g.examples[index],index,g.examples.length);
   if(!row.length){assert.equal(node.outerHTML,c.TeachingUI.worked(g.examples[index],index,g.examples.length).outerHTML,id);}
   else{assert.equal(node.classList.contains('worked-reference'),true,id);assert.equal(node.querySelector('.worked-example'),null,id);}
  }
  for(const mode of ['missing','empty','extra','wrongowner','missingrefs','emptyrefs','extrarefs']){
   const x=runtime(),live=x.TEACHING_GUIDES.guides[id],saved=clone(live),refs=live.review_question_ids,first=refs[0];
   if(mode==='missing')delete live.example_review_question_ids;
   if(mode==='empty')live.example_review_question_ids=[];
   if(mode==='extra')live.example_review_question_ids.push([]);
   if(mode==='wrongowner')x.COURSE_CONTENT.questions[first].knowledge_id='UNREVIEWED-OWNER';
   if(mode==='missingrefs')delete live.review_question_ids;
   if(mode==='emptyrefs')live.review_question_ids=[];
   if(mode==='extrarefs')live.review_question_ids.push('CX-WRITE-UNREVIEWED-01');
   for(const index of [0,mapping.findIndex(row=>row.length)]){
    const node=x.TeachingUI.reviewedWorked(id,live.examples[index],index,live.examples.length);
    assert.equal(node.querySelector('.worked-example'),null,id+':'+mode);
    assert.equal(node.classList.contains('worked-reference'),false,id+':'+mode);
    for(const text of [saved.examples[index].problem,saved.examples[index].answer])assert.equal(node.textContent.includes(text),false,id+':'+mode);
   }
   assert.deepEqual(Object.keys(x.CourseContent.context('K:'+id).exposureQuestions||{}),[],id+':'+mode);
   assert.deepEqual(evidence(x),before,id+':'+mode);
  }
 }
});
test('Final comprehensive references stay lesson-local across the two new guides and COMP-0002',async()=>{
 for(const owner of ['COMP-0002','COMP-0003','COMP-0004']){
  const c=runtime(),before=evidence(c),s=c.TeachingUI.state(owner);s.stage='examples';s.example=2;c.renderLesson(owner);
  const panel=c.document.querySelector('.worked-reference');assert.ok(panel);assert.equal(panel.querySelector('.worked-example'),null);
  open(c,panel);await tick();assert.equal(body(panel).hidden,false);
  for(const id of ['COMP-0002','COMP-0003','COMP-0004'])assert.equal(c.LearningEvidence.seen(c.COURSE_CONTENT.questions['CX-'+id+'-01']),id===owner,id);
  assert.deepEqual(Object.keys(c.CourseContent.context('K:'+owner).exposureQuestions),['CX-'+owner+'-01']);assert.deepEqual(evidence(c),before);
 }
});
(async()=>{let failed=0;for(const{name,run}of tests){try{await run();console.log('PASS '+name);}catch(e){failed++;console.error('FAIL '+name+'\n'+e.stack);}}console.log(JSON.stringify({total:tests.length,passed:tests.length-failed,failed}));if(failed)process.exitCode=1;})();
