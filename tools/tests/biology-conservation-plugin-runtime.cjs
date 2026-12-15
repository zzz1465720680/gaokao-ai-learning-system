/* Actual index scripts in controlled DOM; no real browser/IndexedDB claim. */
const assert=require('node:assert/strict');
const {runtime,clone,open,body,tick,deferred}=require('./recovery-dom-runtime.cjs');
const id='BIO-ECO-0020', name='biology-conservation-fermentation-five';
const tests=[],test=(name,run)=>tests.push({name,run});
function setup(){const c=runtime(),a=c.SubjectLearning.get('biology');a.context(id).teaching.stage='examples';const row=a.courseExamples(id).find(e=>e.originals.some(x=>x.key==='guide:0'));a.context(id).teaching.exampleKey=row.identity;a.context(id).teaching.example=row.legacyIndex;return {c,a};}
function noReceipts(c,a){assert.deepEqual(clone(a.context(id).referenceViews),[]);assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(clone(a.context(id).exposures),{});}
const mutations={
 'missing registry':c=>c.BIOLOGY_CONTENT_PLUGINS=null,
 'missing package':c=>delete c.BIOLOGY_CONTENT_PLUGINS.packages[name],
 'wrong head':c=>c.BIOLOGY_CONTENT_PLUGINS.packages[name].author_head='0'.repeat(40),
 'wrong adapter':c=>c.BIOLOGY_CONTENT_PLUGINS.packages[name].adapter='unsafe',
 'wrong contract':c=>c.BIOLOGY_CONTENT_PLUGINS.packages[name].contract='unsafe',
 'wrong inventory':c=>c.BIOLOGY_CONTENT_PLUGINS.packages[name].knowledge_ids.pop(),
 'missing guide':c=>delete c.SCIENCE_GUIDES.guides[id],
 'changed neutral recap':c=>c.SCIENCE_GUIDES.guides[id].neutral_stage_recap='LEAK_SENTINEL',
 'changed guide':c=>c.SCIENCE_GUIDES.guides[id].examples[0].answer='LEAK_SENTINEL',
 'changed original source':c=>c.BIOLOGY_CONTENT.questions[id+'-APPLY'].answer='LEAK_SENTINEL',
 'swapped preview':c=>{const e=c.SCIENCE_GUIDES.guides[id].examples[0];e.biology_question_diagram=e.biology_analysis_diagram;e.question_preview='LEAK_SENTINEL';},
 'changed preview gate':c=>c.SCIENCE_GUIDES.guides[id].examples[0].persist_question_preview=!c.SCIENCE_GUIDES.guides[id].examples[0].persist_question_preview
};
for(const [label,mutate] of Object.entries(mutations))test(label+' closes previews and all receipt entrypoints',async()=>{
 const {c,a}=setup();mutate(c);assert.equal(c.ContentPackages.biologyValid(id),false);
 for(const source of ['question:','hint:'])assert.equal(a.expose(id,[id+'-APPLY'],source+id+'-APPLY',1).ok,false);
 for(const region of ['concept','diagram'])assert.equal(a.exposeGuideRegion(id,region,1).ok,false);
 for(const key of ['guide:0','guide:1','source:0'])assert.equal(a.exposeExample(id,key,1).ok,false);
 c.LearningUI.openCourse('biology',id);await tick();assert.ok(c.document.querySelector('#view').textContent.includes('课程包版本不一致'));
 assert.equal(c.document.querySelector('#view').textContent.includes('LEAK_SENTINEL'),false);
 assert.equal(c.document.querySelector('#view img,.worked-example,.worked-steps'),null);noReceipts(c,a);
});
test('missing or old runtime API closes selected courses without breaking other biology',async()=>{
 for(const value of [null,{valid:()=>true}]){const {c}=setup();c.ContentPackages=value;c.LearningUI.openCourse('biology',id);await tick();assert.ok(c.document.querySelector('#view').textContent.includes('课程包版本不一致'));assert.equal(c.TeachingDiagrams.render(c.SCIENCE_GUIDES.guides[id].examples[0].biology_question_diagram),null);c.LearningUI.openCourse('biology','BIO-CELL-0001');await tick();assert.equal(c.document.querySelector('#view').textContent.includes('课程包版本不一致'),false);}
});
test('corrupted recap and missing guide remain hidden in all three stages',async()=>{
 for(const stage of ['concepts','examples','practice'])for(const mutate of [c=>c.SCIENCE_GUIDES.guides[id].neutral_stage_recap='RECAP_LEAK',c=>delete c.SCIENCE_GUIDES.guides[id]]){const {c,a}=setup();a.context(id).teaching.stage=stage;mutate(c);c.LearningUI.openCourse('biology',id);await tick();assert.ok(c.document.querySelector('#view').textContent.includes('课程包版本不一致'));assert.equal(c.document.querySelector('#view').textContent.includes('RECAP_LEAK'),false);noReceipts(c,a);}
});
test('practice hint and answer pending saves do not reveal content after package removal',async()=>{
 for(const label of ['需要一点提示','查看答案与讲解']){const {c,a}=setup();a.context(id).teaching.stage='practice';c.LearningUI.openCourse('biology',id);await tick();const panel=[...c.document.querySelectorAll('#view details')].find(p=>p.firstElementChild.textContent===label);assert.ok(panel);const d=deferred();c.Store.flush=()=>d.promise;open(c,panel);await tick();c.BIOLOGY_CONTENT_PLUGINS=null;d.resolve({ok:true});await tick();await tick();assert.equal(body(panel).textContent,'');assert.equal(body(panel).hidden,true);}
});
test('all five valid and unknown descriptors cannot bypass figure validation',()=>{
 const {c}=setup();for(const kid of c.BIOLOGY_CONTENT_PLUGINS.packages[name].knowledge_ids){assert.equal(c.ContentPackages.biologyValid(kid),true);for(const e of c.SCIENCE_GUIDES.guides[kid].examples)for(const stage of ['question','analysis','conclusion'])assert.ok(c.TeachingDiagrams.render(e['biology_'+stage+'_diagram']));}
 const v=clone(c.SCIENCE_GUIDES.guides[id].examples[0].biology_question_diagram);v.description='LEAK_SENTINEL';assert.equal(c.TeachingDiagrams.render(v),null);
});
test('registry removal while durable save waits cannot reveal content',async()=>{
 const {c,a}=setup(),d=deferred();c.Store.flush=()=>d.promise;c.LearningUI.openCourse('biology',id);await tick();
 const panel=[...c.document.querySelectorAll('#view details')].find(p=>p.firstElementChild.textContent.startsWith('加载完整推导'));assert.ok(panel);open(c,panel);await tick();
 c.BIOLOGY_CONTENT_PLUGINS=null;d.resolve({ok:true});await tick();await tick();assert.equal(body(panel).textContent,'');assert.equal(c.document.querySelector('.worked-example'),null);
});
(async()=>{for(const t of tests){await t.run();console.log('PASS '+t.name);}console.log(tests.length+' scoped biology plugin runtime tests passed');})().catch(e=>{console.error(e);process.exit(1);});
