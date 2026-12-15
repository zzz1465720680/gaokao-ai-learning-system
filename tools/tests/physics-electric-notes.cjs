const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {runtime,open,tick,clone}=require('./recovery-dom-runtime.cjs');
(async()=>{
 const c=runtime(),id='PHY-EM-0045',a=c.SubjectLearning.get('physics'),g=c.SCIENCE_GUIDES.guides[id];
 assert.equal(c.SCIENCE_GUIDE_MODULE_STATUS.state,'ready');
 assert.equal(Object.keys(c.SCIENCE_GUIDES.guides).length,719);
 assert.equal(g.supplement_revision.version,'physics-electric-notes-20261008-v1');
 const delta=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../content/revisions/physics-electric-notes-20261008.json'),'utf8'));
 const before=delta.guides[id].before;
 assert.deepEqual(clone(g.concept_review.slice(0,before.concept_review.length)),before.concept_review);
 assert.equal(g.examples.length,2);
 const key=g.diagram.visual.key,f=c.PHYSICS_KINEMATICS_FIGURES.figures[key];assert.equal(f.stage,'solution');
 assert(!c.PHYSICS_KINEMATICS_FIGURES.examples.some(e=>e.given===key));
 assert(!c.PHYSICS_KINEMATICS_FIGURES.questions.some(e=>e.given===key));
 assert(a.guideRegionQuestions(id,'diagram').includes('PHY-EXP-0026-practice'));
 assert(a.guideRegionQuestions(id,'diagram').includes(id+'-practice'));
 c.Store.flush=async()=>({ok:false});a.context(id).teaching.stage='concepts';c.LearningUI.openCourse('physics',id);await tick();
 assert.equal(c.document.querySelector(`img[src="${f.asset}"]`),null);
 c.Store.flush=async()=>({ok:true});for(const p of [...c.document.querySelectorAll('#view details')])if(p.firstElementChild.textContent.includes('加载')){open(c,p);await tick();}
 assert(c.document.querySelector(`img[src="${f.asset}"]`));
 assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);
 const saved=clone(a.context(id));await c.Store.flush();const r=runtime({mem:c.mem});assert.deepEqual(clone(r.SubjectLearning.get('physics').context(id)),saved);
 const U1=120,N1=600,N2=100,N3=200,U2=U1*N2/N1,U3=U1*N3/N1;
 const I2=U2/10,I3=U3/20,I1=(U2*I2+U3*I3)/U1;
 assert.equal(I1,1);assert.equal(N1*I1,N2*I2+N3*I3);assert.equal((U2**2/20+U3**2/20)/U1,5/6);
 console.log('PASS EM0045: 719-guide readiness; preserved concept prefix; solution-only diagram; failed-save/retry/reload; no attempt/mastery mutation; power algebra.');
})().catch(e=>{console.error(e);process.exitCode=1});
