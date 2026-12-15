const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runtime,body,open,tick,clone}=require('./recovery-dom-runtime.cjs');
(async()=>{
 const c=runtime(),id='PHY-MECH-0004',a=c.SubjectLearning.get('physics'),g=c.SCIENCE_GUIDES.guides[id];
 assert.equal(c.SCIENCE_GUIDE_MODULE_STATUS.state,'ready');assert.equal(Object.keys(c.SCIENCE_GUIDES.guides).length,719);
 assert.equal(g.examples.length,2);assert.equal(g.supplement_revision.version,'physics-motion-notes-20261008-v1');
 const fig=c.PHYSICS_KINEMATICS_FIGURES.figures[g.diagram.visual.key];assert.equal(fig.stage,'solution');
 assert(fs.existsSync(path.resolve(__dirname,'../..',fig.asset)));
 assert(!c.PHYSICS_KINEMATICS_FIGURES.examples.some(e=>e.given===g.diagram.visual.key));
 assert(!c.PHYSICS_KINEMATICS_FIGURES.questions.some(e=>e.given===g.diagram.visual.key));
 const qs=a.guideRegionQuestions(id,'concept');assert(qs.includes(id+'-check'));assert(a.guideRegionQuestions(id,'diagram').includes(id+'-check'));
 c.Store.flush=async()=>({ok:false});a.context(id).teaching.stage='concepts';c.LearningUI.openCourse('physics',id);await tick();
 assert.equal(c.document.querySelector(`img[src="${fig.asset}"]`),null);
 c.Store.flush=async()=>({ok:true});for(const p of [...c.document.querySelectorAll('#view details')])if(p.firstElementChild.textContent.includes('加载')){open(c,p);await tick();}
 assert(c.document.querySelector(`img[src="${fig.asset}"]`));
 const state=clone(a.context(id));assert.equal(c.Store.get().question_attempts.length,0);await c.Store.flush();
 const r=runtime({mem:c.mem});assert.deepEqual(clone(r.SubjectLearning.get('physics').context(id)),state);
 assert.equal(1**2,1);assert.equal(6+2*1,8);let t=1+Math.sqrt(7);assert(Math.abs(t*t-(6+2*t))<1e-12);
 for(let n=1;n<8;n++){assert.equal(n*n-(n-1)**2,2*n-1);assert(Math.sqrt(n)-Math.sqrt(n-1)>Math.sqrt(n+1)-Math.sqrt(n));}
 console.log('PASS motion source supplement: 719-guide load, saved-reference gating, solution-only SVG, same lesson state after reload, algebra');
})().catch(e=>{console.error(e);process.exitCode=1;});
