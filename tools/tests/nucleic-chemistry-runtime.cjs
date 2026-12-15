const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runtime,clone,open,body,tick,deferred}=require('./recovery-dom-runtime.cjs');
const spec=JSON.parse(fs.readFileSync(path.join(__dirname,'../content/nucleic_chemistry_revision.json'),'utf8')),kid=spec.proposed_knowledge_id,qids=[kid+'-APPLY-1',kid+'-APPLY-2'];
const tests=[];const test=(name,run)=>tests.push({name,run});
function press(c,root,text){const b=[...root.querySelectorAll('button')].find(x=>x.textContent===text);assert.ok(b,text);b.dispatchEvent(new c.Event('click'));}
function enter(c){c.LearningUI.openCourse('chemistry',kid);const api=c.SubjectLearning.get('chemistry'),view=c.document.getElementById('view'),support=[...view.querySelectorAll('details')].find(x=>x.firstElementChild.textContent==='展开深讲要点与图解（涉及原题复述）');assert.ok(support);return{api,view,support};}
test('The new chemistry point is reachable with actual teaching, two optional review questions and no forced exercise',()=>{
 const c=runtime(),{api,view,support}=enter(c);assert.ok(view.textContent.includes(spec.card.nameCn));assert.equal(view.querySelector('.physics-question'),null);assert.deepEqual(clone(api.questionIds(kid)),qids);assert.equal(body(support).hidden,true);
 assert.equal(api.examples(kid).filter(x=>x.kind==='guide').length,2);for(const item of api.examples(kid).filter(x=>x.kind==='guide'))assert.deepEqual(clone(item.questionIds).sort(),qids);
 assert.equal(c.Store.get().question_attempts.length,0);assert.equal(Object.keys(api.context(kid).responses).length,0);
});
test('The complete graph remains hidden until both linked question exposures have been saved',async()=>{
 const c=runtime(),{api,support}=enter(c),d=deferred();c.Store.flush=()=>d.promise;open(c,support);await tick();assert.equal(body(support).hidden,true);assert.equal(body(support).getAttribute('aria-hidden'),'true');d.resolve({ok:true});await tick();assert.equal(body(support).hidden,false);
 assert.deepEqual(Object.keys(api.context(kid).exposures).sort(),qids);assert.ok(qids.every(q=>api.context(kid).exposureQuestions[q]));assert.equal(c.Store.get().question_attempts.length,0);assert.equal(Object.keys(api.context(kid).responses).length,0);
});
test('A failed graph exposure save closes the panel and a later retry can show the same content',async()=>{
 const c=runtime(),{api,support}=enter(c);c.Store.flush=async()=>({ok:false,reason:'injected'});open(c,support);await tick();assert.equal(body(support).hidden,true);assert.equal(support.open,false);c.Store.flush=async()=>({ok:true});open(c,support);await tick();assert.equal(body(support).hidden,false);assert.deepEqual(Object.keys(api.context(kid).exposures).sort(),qids);
});
test('Sugar switches change only the 2-prime substituent while retaining the explicit 3-prime/5-prime path',()=>{
 const c=runtime(),visual=c.TeachingDiagrams.render(spec.guide.diagram.visual);c.document.getElementById('view').append(visual);const before=clone(c.Store.get());
 assert.equal(visual.querySelector('[data-two-prime-substituent]').getAttribute('data-two-prime-substituent'),'OH');assert.ok(visual.querySelector('[data-nucleic-role="ring-oxygen"]'));
 const backbone=[...visual.querySelectorAll('[data-linkage-position]')].map(n=>n.nextElementSibling.textContent);assert.deepEqual(backbone,['糖A C3′','O','P','O','C5′ 糖B']);
 press(c,visual,'DNA：2′位为H');assert.equal(visual.querySelector('[data-two-prime-substituent]').textContent,'H');assert.ok(visual.querySelector('[data-nucleic-role="ring-oxygen"]'));assert.ok(visual.querySelector('[data-nucleic-role="three-prime-hydroxyl"]'));
 assert.deepEqual([...visual.querySelectorAll('[data-linkage-position]')].map(n=>n.nextElementSibling.textContent),backbone);assert.deepEqual(clone(c.Store.get()),before);
});
test('Graph states conserve eight units and phosphate while separately counting pairing and backbone bridges',()=>{
 const c=runtime(),visual=c.TeachingDiagrams.render(spec.guide.diagram.visual);c.document.getElementById('view').append(visual);const before=clone(c.Store.get());
 function counts(bridges,hb,terminal){const s=visual.querySelector('[data-nucleic-panel="chains"]');assert.equal(s.querySelectorAll('[data-nucleotide-unit]').length,8);assert.equal(s.querySelectorAll('[data-backbone-bridge]').length,bridges);assert.equal(s.querySelectorAll('[data-nucleic-bond="hydrogen"]').length,hb);assert.equal(s.querySelectorAll('[data-terminal-phosphate]').length,terminal);assert.equal(s.querySelectorAll('[data-nucleic-role="internal-phosphate"],[data-nucleic-role="retained-terminal-phosphate"]').length,6);assert.ok(s.textContent.includes('不可用本图统计总P/O原子'));}
 counts(6,10,0);assert.deepEqual([...visual.querySelectorAll('[data-pair-bonds]')].map(n=>n.getAttribute('data-pair-bonds')),['2','3','2','3']);press(c,visual,'只解除配对');counts(6,0,0);press(c,visual,'再切断一处骨架');counts(5,0,1);assert.ok(visual.textContent.includes('2+2+4单位共三段'));press(c,visual,'完整配对');counts(6,10,0);assert.deepEqual(clone(c.Store.get()),before);
});
test('A stale graph cannot become visible after switching away while its save is still pending',async()=>{
 const c=runtime(),{support}=enter(c),d=deferred();c.Store.flush=()=>d.promise;open(c,support);await tick();c.LearningUI.openCourse('chemistry','CHEM-ORGC-0026');d.resolve({ok:true});await tick();assert.equal(support.isConnected,false);assert.equal(body(support).hidden,true);
});
test('Old chemistry drafts, responses and snapshots survive visiting and self-assessing the new point',()=>{
 const c=runtime(),api=c.SubjectLearning.get('chemistry'),oldId='CHEM-ORGC-0026',oldQ=api.questionIds(oldId)[0];assert.ok(api.submit(oldId,oldQ,'旧作答及思路',api.context(oldId).round).ok);assert.ok(api.setDraft(oldId,api.questionIds(oldId)[1],'尚未提交的旧草稿',api.context(oldId).round).ok);const old=clone(api.context(oldId));
 const {support}=enter(c);assert.ok(api.conceptReview(kid,'understood',api.context(kid).round).ok);assert.equal(api.context(kid).completionSource,'CONCEPT_SELF_REPORT');assert.equal(Object.keys(api.context(kid).responses).length,0);assert.equal(c.Store.get().question_attempts.length,0);assert.equal(Object.keys(c.Store.get().masteryEvidence).length,0);assert.deepEqual(clone(api.context(oldId)),old);
 const exported=c.Store.exportJSON(),next=runtime();next.Store.importJSON(exported,'replace');assert.deepEqual(clone(next.SubjectLearning.get('chemistry').context(oldId)),old);assert.equal(next.SubjectLearning.get('chemistry').context(kid).completionSource,'CONCEPT_SELF_REPORT');
});
(async()=>{let failed=0;for(const{name,run}of tests){try{await run();console.log('PASS '+name);}catch(e){failed++;console.error('FAIL '+name+'\n'+e.stack);}}if(failed)process.exitCode=1;})();
