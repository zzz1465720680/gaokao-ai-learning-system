const assert=require('node:assert/strict');const {runtime,body,open,tick,clone}=require('./recovery-dom-runtime.cjs');
(async()=>{for(const id of ['PHY-MECH-0009','PHY-SYN-0002']){
 const c=runtime(),a=c.SubjectLearning.get('physics'),g=c.SCIENCE_GUIDES.guides[id],asset=c.PHYSICS_KINEMATICS_FIGURES.figures[g.diagram.visual.key].asset;
 if(g.content_package)assert(c.ContentPackages.valid(id));
 assert(a.guideRegionQuestions(id,'concept').includes('PHY-MECH-0014-check'));
 assert(a.guideRegionQuestions(id,'diagram').includes('PHY-SYN-0008-check'));
 c.Store.flush=async()=>({ok:false});a.context(id).teaching.stage='concepts';c.LearningUI.openCourse('physics',id);await tick();assert.equal(c.document.querySelector(`img[src="${asset}"]`),null);
 c.Store.flush=async()=>({ok:true});for(const p of [...c.document.querySelectorAll('#view details')])if(p.firstElementChild.textContent.includes('加载')){open(c,p);await tick();}
 assert(c.document.querySelector(`img[src="${asset}"]`),id+' supplement rendered');
 assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);const old=clone(a.context(id));await c.Store.flush();const r=runtime({mem:c.mem});assert.deepEqual(clone(r.SubjectLearning.get('physics').context(id)),old);
 console.log('PASS',id,'existing package/identities, source exposure maps, failed-save/retry, solution SVG, reload');
}})().catch(e=>{console.error(e);process.exitCode=1});
