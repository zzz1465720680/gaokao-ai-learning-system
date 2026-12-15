/* Existing physics intersects shared biology guard code. Controlled actual index;
 * no new physics content, screenshot, native browser or IndexedDB claim. */
const assert=require('node:assert/strict');
const {runtime,clone,open,body,tick,deferred}=require('./recovery-dom-runtime.cjs');
(async()=>{
 const probe=runtime(),packages=probe.SCIENCE_GUIDES.content_plugins.packages,names=Object.keys(packages);assert.equal(names.length,26);let count=0;
 for(const row of Object.values(packages))for(const id of row.knowledge_ids){assert.equal(probe.ContentPackages.valid(id),true,id);count++;}
 const ids=[packages[names[0]].knowledge_ids[0],packages[names[names.length-1]].knowledge_ids[0]];
 for(const id of ids){const c=runtime(),a=c.SubjectLearning.get('physics'),ctx=a.context(id);ctx.teaching.stage='examples';const selected=a.courseExamples(id).find(e=>e.originals.some(x=>x.key==='guide:0'));assert.ok(selected);ctx.teaching.exampleKey=selected.identity;ctx.teaching.example=selected.legacyIndex;
  const pending=deferred();c.Store.flush=()=>pending.promise;c.LearningUI.openCourse('physics',id);await tick();const p=[...c.document.querySelectorAll('#view details')].find(p=>p.firstElementChild.textContent.startsWith('加载完整推导'));assert.ok(p);assert.equal(body(p).textContent,'');assert.equal(c.document.querySelector('.worked-steps'),null);
  pending.resolve({ok:false,reason:'controlled failure'});await tick();assert.equal(body(p).textContent,'');assert.equal(p.open,false);c.Store.flush=async()=>({ok:true});open(c,p);await tick();assert.equal(body(p).hidden,false);assert.ok(c.document.querySelector('.worked-steps'));assert.ok(body(p).textContent.includes(selected.example.answer));
  const before=clone(a.context(id).referenceViews);assert.ok(before.length);const reloaded=runtime({mem:c.mem});assert.deepEqual(clone(reloaded.SubjectLearning.get('physics').context(id).referenceViews),before);assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(clone(c.Store.get().masteryEvidence),{});console.log('PASS existing physics delayed failure, retry and persisted reload: '+id);
 }
 console.log('PASS all '+names.length+' prior physics packages / '+count+' guide fingerprints; two actual boundary-course gates preserved');
})().catch(e=>{console.error(e);process.exit(1);});
