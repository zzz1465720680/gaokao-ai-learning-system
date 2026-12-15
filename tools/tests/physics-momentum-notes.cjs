const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runtime,tick,open,clone}=require('./recovery-dom-runtime.cjs');
(async()=>{for(const id of ['PHY-MECH-0041','PHY-MECH-0042']){
 const c=runtime(),a=c.SubjectLearning.get('physics'),g=c.SCIENCE_GUIDES.guides[id];
 assert.equal(c.SCIENCE_GUIDE_MODULE_STATUS.state,'ready');assert.equal(Object.keys(c.SCIENCE_GUIDES.guides).length,719);
 assert.equal(g.examples.length,2);assert.equal(g.concept_review.length,11);assert.equal(g.supplement_revision.version,'physics-momentum-notes-20261008-v1');
 const fig=c.PHYSICS_KINEMATICS_FIGURES.figures[g.diagram.visual.key];assert.equal(fig.stage,'solution');assert(fs.existsSync(path.resolve(__dirname,'../..',fig.asset)));
 assert(!c.PHYSICS_KINEMATICS_FIGURES.questions.some(e=>e.given===g.diagram.visual.key));assert(!c.PHYSICS_KINEMATICS_FIGURES.examples.some(e=>e.given===g.diagram.visual.key));
 c.Store.flush=async()=>({ok:false});a.context(id).teaching.stage='concepts';c.LearningUI.openCourse('physics',id);await tick();assert.equal(c.document.querySelector(`img[src="${fig.asset}"]`),null);
 c.Store.flush=async()=>({ok:true});for(const p of [...c.document.querySelectorAll('#view details')])if(p.firstElementChild.textContent.includes('加载')){open(c,p);await tick();}
 assert(c.document.querySelector(`img[src="${fig.asset}"]`),id+' saved concept figure');assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
 const state=clone(a.context(id));await c.Store.flush();const r=runtime({mem:c.mem});assert.deepEqual(clone(r.SubjectLearning.get('physics').context(id)),state);
 console.log('PASS',id,'load, solution-only image, failed-save hiding, saved rendering, same state after reload');
 }
 const rho=1000,S=2e-4,v=3,dt=.2,dm=rho*S*v*dt;assert(Math.abs(dm-.12)<1e-12);assert(Math.abs(dm*v/dt-1.8)<1e-12);assert(Math.abs(.5*rho*S*v**3-2.7)<1e-12);
 assert.equal(50*3+150*(-1),0);assert.equal(3-(-1),4);
})().catch(e=>{console.error(e);process.exitCode=1;});
