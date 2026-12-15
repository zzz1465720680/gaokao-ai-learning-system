/* Independent, bounded BIO-TECH-0003/BIO-TECH-0004/BIO-TECH-0005/BIO-TECH-0006/BIO-TECH-0008 integration QA. Actual index application scripts;
 * controlled linkedom/localStorage/flush only, no native browser or IndexedDB claim.
 * NODE_PATH=/tmp/gaokao-test-deps/node_modules node tools/tests/biology-microbiology-evidence-runtime.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseHTML } = require('linkedom');
const { runtime, clone, click, open, body, tick, deferred, root } = require('./recovery-dom-runtime.cjs');
const ids = ["BIO-TECH-0003", "BIO-TECH-0004", "BIO-TECH-0005", "BIO-TECH-0006", "BIO-TECH-0008"];
const submission = path.join(root, 'docs/collaboration/submissions/biology-microbiology-evidence-five');
const authors = Object.fromEntries(ids.map(id => [id, JSON.parse(fs.readFileSync(path.join(submission,id,'lesson.json'),'utf8'))]));
const tests = [], test = (name, run) => tests.push({ name, run });
const sorted = xs => [...new Set(xs)].sort();
const checked = x => { assert.ok(x && x.ok, x && (x.reason || x.error)); return x; };
const qa = path.join(root,'.qa/biology-microbiology-evidence-independent');
const own = id => [id+'-APPLY','Q-'+id+'-T01'];
// These two rendering-only tests deliberately change bank/card text. Rebind the
// test registry to that controlled fixture so they still test partial rendering;
// the explicit sixth-package unbound-source test below proves changes close.
function rebindTestSource(c,id){
 const canonical=v=>Array.isArray(v)?'['+v.map(canonical).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':JSON.stringify(v);
 const biology=c.BIOLOGY_CONTENT,g=c.SCIENCE_GUIDES.guides[id],questions={};for(const qid of g.review_question_ids)questions[qid]=biology.questions[qid];
 const raw=canonical({card:biology.cards.find(x=>x.id===id),lesson:biology.lessons.find(x=>x.id===id),questions});let h=2166136261;for(let i=0;i<raw.length;i++)h=Math.imul(h^raw.charCodeAt(i),16777619)>>>0;
 c.BIOLOGY_CONTENT_PLUGINS.packages['biology-microbiology-evidence-five'].source_fingerprints[id]=raw.length+':'+h.toString(16).padStart(8,'0');
}

function setup(id, stage='concepts', key='guide:0', options={}) {
  const c=runtime(options), a=c.SubjectLearning.get('biology'), ctx=a.context(id);
  ctx.teaching.stage=stage;
  if(stage==='examples') {
    const entry=a.courseExamples(id).find(e=>e.originals.some(x=>x.key===key));
    assert.ok(entry,'expected stable example '+key); ctx.teaching.exampleKey=entry.identity;ctx.teaching.example=entry.legacyIndex;
  }
  return {c,a,id};
}
function enter(c,id){c.LearningUI.openCourse('biology',id);}
function panel(c,region){
  const prefix={concept:'加载深入讲解',diagram:'加载条件图解',example:'加载完整推导'}[region];
  const p=[...c.document.querySelectorAll('#view details')].find(p=>p.firstElementChild.textContent.startsWith(prefix));
  assert.ok(p,'three-stage gate exists: '+region);return p;
}
function panels(c,stage){return(stage==='concepts'?['concept','diagram']:['example']).map(x=>panel(c,x));}
function hidden(p){const b=body(p);assert.ok(b);assert.equal(b.hidden,true);assert.equal(b.style.display,'none');assert.equal(b.getAttribute('aria-hidden'),'true');assert.equal(b.textContent,'','no answer text inserted before persistence');assert.equal(b.querySelector('img,svg,.worked-example,.worked-steps,.teaching-diagram'),null);}
function shown(p){assert.equal(p.open,true);assert.equal(body(p).hidden,false);assert.equal(body(p).getAttribute('aria-hidden'),null);}
function contains(text,value){if(value)assert.ok(text.includes(value),'authored content retained: '+String(value).slice(0,100));}
function evidence(a,id){const c=a.context(id);return clone({exposures:c.exposures,exposureQuestions:c.exposureQuestions,referenceViews:c.referenceViews});}
function assessment(c){const s=c.Store.get();return clone({attempts:s.question_attempts,mastery:s.masteryEvidence,kbMastery:s.kbMastery,checks:s.physicsChecks});}
function noAssessment(c){assert.equal(c.Store.get().question_attempts.length,0);assert.deepEqual(Object.keys(c.Store.get().masteryEvidence),[]);}
function noAnswers(c,a){noAssessment(c);for(const ctx of Object.values(a.state().contexts))assert.deepEqual(clone(ctx.responses),{},'reading never submits answers');}
function expectedConcept(id){return sorted(authors[id].exposure.concepts.question_ids.concat(authors[id].exposure.other_text.question_ids));}
const regions=JSON.parse(fs.readFileSync(path.join(root,'tools/content/biology_microbiology_evidence_regions.json'),'utf8'));
const expectedExamples=Object.fromEntries(ids.map(id=>[id,[0,1].map(i=>regions.lessons[id].regions['example'+i].question_ids)]));
function sources(c,a,id,stage,key='guide:0'){
 const g=c.SCIENCE_GUIDES.guides[id];
 if(stage==='examples')return a.selectedExample(id).originals.map(e=>({source:'example:'+e.key,ids:clone(e.questionIds),material:clone(e)}));
 return ['concept','diagram'].map(region=>({source:'guide-'+region+':'+id,ids:clone(a.guideRegionQuestions(id,region))}));
}
function declared(g,source,id){
 if(source==='guide-concept:'+id)return{same:g.concept_same_question_exposures,cross:g.concept_cross_question_exposures};
 if(source==='guide-diagram:'+id)return{same:g.diagram_same_question_exposures,cross:g.diagram_cross_question_exposures};
 const m=/^example:(guide|source):(\d+)$/.exec(source);assert.ok(m,source);
 const p=m[1]==='guide'?'example':'source';return{same:g[p+'_same_question_exposures'][+m[2]],cross:g[p+'_cross_question_exposures'][+m[2]]};
}
function exactContacts(c,a,id,rows){
 const ctx=a.context(id),g=c.SCIENCE_GUIDES.guides[id],union=sorted(rows.flatMap(r=>r.ids)),targets={};
 assert.deepEqual(Object.keys(ctx.exposures).sort(),union,'only actually displayed region IDs');assert.deepEqual(Object.keys(ctx.exposureQuestions).sort(),union);
 assert.deepEqual(clone(ctx.referenceViews.map(v=>v.source)).sort(),clone(rows.map(r=>r.source)).sort());
 for(const row of rows){const view=ctx.referenceViews.find(v=>v.source===row.source),d=declared(g,row.source,id);assert.ok(view);assert.deepEqual(sorted(clone(view.questionIds)),sorted(row.ids));if(row.material)assert.deepEqual(clone(view.materialSnapshot),row.material);
  for(const [field,expected] of [['sameQuestionExposures',d.same],['crossQuestionExposures',d.cross]]){
   const actual=clone(view[field]||[]).map(({sourceLesson,sourceRound,source,...rest})=>rest);assert.deepEqual(actual,clone(expected||[]),field+' scope retained per region');
  }
  for(const qid of row.ids){const snap=clone(c.LearningEvidence.exposureSnapshot(a.referenceQuestion(id,qid)));assert.deepEqual(clone(view.snapshots[qid]),snap);assert.deepEqual(clone(ctx.exposureQuestions[qid]),snap);}
  for(const edge of d.cross||[]){(targets[edge.knowledge_id]||=[]).push(edge.question_id);const target=a.state().contexts[edge.knowledge_id];assert.ok(target);const tv=target.referenceViews.find(v=>v.source==='cross-lesson:'+id+':'+row.source&&v.questionIds.includes(edge.question_id));assert.ok(tv);assert.equal(tv.scope,edge.scope);assert.equal(tv.detail,edge.detail);assert.equal(tv.sourceLesson,id);assert.equal(tv.sourceRound,ctx.round);assert.deepEqual(clone(tv.materialSnapshot),clone(view.materialSnapshot));}
 }
 assert.deepEqual(Object.keys(a.state().contexts).sort(),sorted([id,...Object.keys(targets)]));
 for(const [targetId,qids]of Object.entries(targets)){const target=a.state().contexts[targetId];assert.equal(target.referenceOnly,true);assert.equal(c.Subjects.progress('biology',targetId,'courses'),'new');assert.equal(target.readDone,false);assert.equal(target.completedAt,'');assert.equal(target.dueDate,'');assert.equal(target.conceptReview,null);assert.equal(target.startedAt,undefined);assert.equal(target.teaching.updatedAt,undefined);
  for(const key of ['studyDates','history'])assert.deepEqual(clone(target[key]),[]);for(const key of ['responses','drafts'])assert.deepEqual(clone(target[key]),{});assert.deepEqual(clone(target.teaching.visited),{});assert.deepEqual(clone(target.teaching.studyDates),[]);assert.deepEqual(Object.keys(target.exposures).sort(),sorted(qids));
 }
 for(const qid of a.questionIds(id))assert.equal(c.LearningEvidence.seen(a.question(id,qid)),union.includes(qid),'freshness tracks only contact '+qid);
 assert.equal(ctx.readDone,false);assert.equal(ctx.completedAt,'');assert.equal(ctx.conceptReview,null);noAnswers(c,a);
}
function imageGroup(img,id){
 const src=img.getAttribute('src');assert.ok(src&&!/^(?:https?:|data:|\/\/)/.test(src),'fixed local SVG');const file=path.resolve(root,src);assert.ok(file.startsWith(root+path.sep));const raw=fs.readFileSync(file,'utf8'),doc=parseHTML(raw).document;
 const groups=[...doc.querySelectorAll('g[id]')].filter(g=>/^e[12]-(question|analysis|conclusion)$/.test(g.id));assert.equal(groups.length,1,'resource contains one actual authored group, never a clipped full solution');const group=groups[0];
 const source=parseHTML(fs.readFileSync(path.join(submission,id,'diagram.svg'),'utf8')).document.querySelector('#'+group.id);assert.ok(source,'authored group identity');assert.equal(group.innerHTML,source.innerHTML,'authored group geometry/text preserved');
 assert.equal(/<script|<foreignObject|\bon\w+\s*=|(?:href|src)\s*=\s*["'](?:https?:|data:|\/\/)/i.test(raw),false,'safe passive fixed resource');
 for(const other of [...parseHTML(fs.readFileSync(path.join(submission,id,'diagram.svg'),'utf8')).document.querySelectorAll('g[id]')].filter(g=>/^e[12]-(question|analysis|conclusion)$/.test(g.id)))if(other.id!==group.id)assert.equal(raw.includes(other.outerHTML),false,'other stages absent from asset');
 return {id:group.id,raw,src};
}
function figures(c,id){return [...c.document.querySelectorAll('#view img')].map(img=>imageGroup(img,id));}
function assertPreview(c,id,index){
 if (c.SCIENCE_GUIDES.guides[id].examples[index].persist_question_preview) { assert.deepEqual(figures(c,id),[]); assert.equal(c.document.querySelector('#view').textContent.includes(authors[id].examples[index].problem),false); return; }
 const expected='e'+(index+1)+'-question',f=figures(c,id);assert.deepEqual(f.map(x=>x.id),[expected]);
 contains(c.document.querySelector('#view').textContent,authors[id].examples[index].problem);
 const raw=f[0].raw;for(const marker of ['-analysis','-conclusion'])assert.equal(raw.includes('id="e'+(index+1)+marker+'"'),false);
 assert.equal(c.document.querySelector('.worked-example,.worked-steps'),null);
}
function completeExample(c,a,id,key){
 const p=panel(c,'example');shown(p);if(a.selectedExample(id).example.original_question_context)contains(body(p).textContent,a.selectedExample(id).example.original_question_context);assert.equal(c.document.querySelectorAll('.worked-example').length,1);const entry=a.selectedExample(id),ex=entry.example;
 for(const name of ['title','answer','transfer'])contains(body(p).textContent,ex[name]);for(const step of ex.steps||[]){contains(body(p).textContent,step.title);contains(body(p).textContent,step.body);}
 if(key.startsWith('guide:')){const i=+key.split(':')[1],author=authors[id].examples[i];contains(c.document.querySelector('#view').textContent,author.problem);contains(body(p).textContent,author.answer);for(const line of author.steps)contains(body(p).textContent,line);for(const line of [...author.assumptions,...author.checks])contains(body(p).textContent,line);
  assert.deepEqual(figures(c,id).map(x=>x.id),['question','analysis','conclusion'].map(stage=>'e'+(i+1)+'-'+stage));
  const other='e'+(i?1:2);assert.equal(figures(c,id).some(x=>x.id.startsWith(other)),false,'two problems never share a solution image');
 }else assert.equal(c.document.querySelectorAll('#view img').length,0,'retained source example has no mismatched new figure');
}
function completeConcept(c,id){
 const p=panel(c,'concept'),d=panel(c,'diagram'),g=c.SCIENCE_GUIDES.guides[id],card=c.Subjects.card('biology',id);shown(p);shown(d);assert.equal(c.document.querySelectorAll('#view img, #view svg').length,0,'concept page contains neutral diagram direction only');
 for(const row of authors[id].concepts){contains(body(p).textContent,row.title);contains(body(p).textContent,row.body);}for(const v of [...authors[id].recap,...authors[id].pitfalls])contains(body(p).textContent,v);
 for(const k of ['what','why','formula'])contains(body(p).textContent,card[k]);for(const k of ['rules','conditions','negatives','typicalErrors'])for(const v of card[k]||[])contains(body(p).textContent,v);
 for(const ex of authors[id].examples)assert.equal(body(d).textContent.includes(ex.answer),false,'neutral diagram placeholder has no solutions');
}
for(const id of ids){
 test(id+': preserves ten bank questions and three source/guide identities in the shared three-stage route',async()=>{
  const {c,a}=setup(id),g=c.SCIENCE_GUIDES.guides[id],displayed=a.courseExamples(id);assert.ok(g);assert.equal(g.subject,'biology');assert.equal(g.source_examples_first,true);assert.ok(a.guideUsesScopedReferences(id));assert.equal(displayed.length,3);assert.deepEqual(clone(displayed.map(e=>e.key)),['source:0','guide:0','guide:1']);
  for(const q of authors[id].original_questions)assert.deepEqual(clone(a.question(id,q.id)),q,'frozen source bank question unchanged');
  for(const key of ['source:0','guide:0','guide:1']){const raw=a.examples(id).findIndex(e=>e.key===key);checked(a.setTeaching(id,{example:raw,exampleKey:null},1));assert.equal(a.selectedExample(id).key,key);}
  enter(c,id);await tick();assert.deepEqual([...c.document.querySelectorAll('nav.science-mode button')].map(x=>x.textContent),['01 讲明白','02 看怎么用','03 自己做']);completeConcept(c,id);assert.equal(c.document.querySelector('.physics-question'),null);noAnswers(c,a);
 });
 test(id+': delayed concept flush withholds all new and original concepts, then saves precise contacts',async()=>{
  const {c,a}=setup(id),pending=deferred(),before=assessment(c);let flushes=0;c.Store.flush=()=>{flushes++;return pending.promise;};enter(c,id);const ps=panels(c,'concepts');ps.forEach(hidden);await tick();ps.forEach(hidden);assert.equal(flushes,2);assert.equal(c.document.querySelector('.teaching-lead').textContent.includes(c.Subjects.card('biology',id).what),false);assert.equal(c.document.querySelector('.concept-block'),null);assert.equal(c.document.querySelector('#view').textContent.includes(authors[id].concepts[0].body),false);assert.equal(c.document.querySelector('#view').textContent.includes(c.Subjects.card('biology',id).what),false);assert.equal(c.document.querySelectorAll('#view img,#view svg').length,0);
  assert.deepEqual(sorted(clone(a.guideRegionQuestions(id,'concept'))),expectedConcept(id));assert.deepEqual(clone(a.guideRegionQuestions(id,'diagram')),[]);exactContacts(c,a,id,sources(c,a,id,'concepts'));pending.resolve({ok:true});await tick();completeConcept(c,id);assert.deepEqual(assessment(c),before);const saved=evidence(a,id);c.App.rerender();await tick();assert.deepEqual(evidence(a,id),saved);
 });
 for(const key of ['source:0','guide:0','guide:1'])test(id+' '+key+': exact region exposure settles before solution text/figures and survives refresh',async()=>{
  const {c,a}=setup(id,'examples',key),pending=deferred();c.Store.flush=()=>pending.promise;enter(c,id);const p=panel(c,'example');hidden(p);await tick();hidden(p);
  if(key.startsWith('guide:')){const i=+key.split(':')[1];assertPreview(c,id,i);assert.deepEqual(sorted(clone(a.selectedExample(id).questionIds)),sorted(expectedExamples[id][i]));}
  else assert.equal(c.document.querySelectorAll('#view img').length,0);
  assert.equal(c.document.querySelector('#view').textContent.includes(a.selectedExample(id).example.answer),false);exactContacts(c,a,id,sources(c,a,id,'examples',key));pending.resolve({ok:true});await tick();completeExample(c,a,id,key);const saved=evidence(a,id);c.App.rerender();await tick();completeExample(c,a,id,key);assert.deepEqual(evidence(a,id),saved);c.Store.flush=async()=>({ok:true});
  // The real Store had synchronously persisted the transactions to controlled localStorage.
  const r=runtime({mem:c.mem});enter(r,id);await tick();const ra=r.SubjectLearning.get('biology');completeExample(r,ra,id,key);assert.deepEqual(evidence(ra,id),saved);noAnswers(r,ra);
 });
 test(id+': voluntary practice stays fresh, empty and ungraded; self-report creates no mastery',async()=>{
  const {c,a}=setup(id,'practice');a.context(id).teaching.practiceCount=2;enter(c,id);await tick();assert.equal(c.document.querySelectorAll('.physics-question').length,2);assert.equal(c.document.querySelectorAll('#view img,#view svg').length,0);assert.deepEqual(evidence(a,id),{exposures:{},exposureQuestions:{},referenceViews:[]});for(const qid of a.questionIds(id)){const q=a.question(id,qid);assert.equal(c.LearningEvidence.seen(q),false);assert.equal(c.document.querySelector('#view').textContent.includes(q.answer),false);}checked(a.conceptReview(id,'understood',1));assert.ok(a.context(id).completedAt);noAnswers(c,a);checked(a.retry(id,1));assert.equal(a.context(id).round,2);assert.equal(a.context(id).history.length,1);
 });
}
for(const stage of ['concepts','examples']){
 test(stage+': transaction/flush failure, pending and rejection stay empty; same panel can retry',async()=>{
  for(const failure of ['transaction','failed','pending','rejected']){const {c,a,id}=setup(ids[3],stage,'guide:1');enter(c,id);const ps=panels(c,stage),before=clone(a.state());if(failure==='transaction')c.failWrites(true);else c.Store.flush=async()=>{if(failure==='rejected')throw Error('Controlled flush rejection');return failure==='pending'?{ok:true,pending:true}:{ok:false,reason:'Controlled failure'};};await tick();ps.forEach(p=>{hidden(p);assert.equal(p.open,false);});if(failure==='transaction')assert.deepEqual(clone(a.state()),before);noAnswers(c,a);c.failWrites(false);c.Store.flush=async()=>({ok:true});ps.forEach(p=>open(c,p));await tick();stage==='concepts'?completeConcept(c,id):completeExample(c,a,id,'guide:1');exactContacts(c,a,id,sources(c,a,id,stage,'guide:1'));}
 });
 test(stage+': detached navigation, old round and revised-question callbacks cannot reveal answers',async()=>{
  for(const change of ['navigation','round','question','mapping','card']){const {c,a,id}=setup(ids[3],stage,'guide:1'),pending=deferred();c.Store.flush=()=>pending.promise;enter(c,id);const ps=panels(c,stage);await tick();ps.forEach(hidden);const before=evidence(a,id);
   if(change==='navigation')c.App.go('today');if(change==='round'){checked(a.conceptReview(id,'understood',1));checked(a.retry(id,1));}if(change==='question')for(const qid of sorted(sources(c,a,id,stage).flatMap(r=>r.ids)))a.referenceQuestion(id,qid).answer+=' CONTROLLED_REVISION';if(change==='mapping')c.SCIENCE_GUIDES.guides[id].concept_same_question_exposures[0].detail+=' Revised';if(change==='card')c.Subjects.card('biology',id).what+=' SOURCE_REVISION';pending.resolve({ok:true});await tick();
   for(const p of ps){if(change==='question'&&stage==='concepts'&&p===panel(c,'diagram'))continue;hidden(p);assert.equal(p.open,false);}if(change==='navigation'){assert.equal(c.currentPage,'today');assert.equal(c.document.querySelector('.science-study'),null);}if(change==='round'){assert.equal(a.context(id).round,2);assert.deepEqual(evidence(a,id),{exposures:{},exposureQuestions:{},referenceViews:[]});}else assert.deepEqual(evidence(a,id),before);noAnswers(c,a);
  }
 });
 test(stage+': close/reopen uses a new gate token; old save completion stays hidden',async()=>{
  const {c,a,id}=setup(ids[2],stage,'guide:0'),oldSave=deferred(),newSave=deferred();c.Store.flush=()=>oldSave.promise;enter(c,id);const ps=panels(c,stage);await tick();ps.forEach(hidden);for(const p of ps){p.open=false;p.dispatchEvent(new c.Event('toggle'));}c.Store.flush=()=>newSave.promise;ps.forEach(p=>open(c,p));await tick();ps.forEach(hidden);oldSave.resolve({ok:true});await tick();ps.forEach(hidden);newSave.resolve({ok:true});await tick();stage==='concepts'?completeConcept(c,id):completeExample(c,a,id,'guide:0');exactContacts(c,a,id,sources(c,a,id,stage));
 });
}

test('All ten per-example question assets contain only authored question groups; answer fallback stays paired',async()=>{
 for(const id of ids)for(const index of [0,1]){const {c,a}=setup(id,'examples','guide:'+index),pending=deferred();c.Store.flush=()=>pending.promise;enter(c,id);await tick();assertPreview(c,id,index);const before=figures(c,id);pending.resolve({ok:true});await tick();const after=figures(c,id);if(before.length)assert.equal(after[0].src,before[0].src);completeExample(c,a,id,'guide:'+index);const p=panel(c,'example');const fallback=JSON.parse(fs.readFileSync(path.join(root,'docs/reviews/biology-microbiology-evidence-five-20261006/stage-manifest.json'),'utf8')).lessons[id].map(r=>'['+r.id+'] '+r.summary);for(const stage of ['analysis','conclusion']){const line=fallback.find(x=>x.startsWith('[e'+(index+1)+'-'+stage+']'));assert.ok(line);const text=line.replace(/^\[[^\]]+\]\s*/,'');contains(body(p).textContent,text);}for(const img of c.document.querySelectorAll('#view img')){img.dispatchEvent(new c.Event('error'));img.remove();}for(const stage of ['analysis','conclusion']){const line=fallback.find(x=>x.startsWith('[e'+(index+1)+'-'+stage+']'));contains(body(p).textContent,line.replace(/^\[[^\]]+\]\s*/,''));}noAnswers(c,a);}
});
test('Partial same-question and cross-question references never append an unshown full answer',async()=>{
 for(const id of ids)for(const key of ['source:0','guide:0','guide:1']){const {c,a}=setup(id,'examples',key),g=c.SCIENCE_GUIDES.guides[id],entry=a.selectedExample(id),d=declared(g,'example:'+entry.key,id);const partial=[...(d.same||[]),...(d.cross||[])].filter(r=>r.scope==='partial-answer');for(const edge of partial)a.referenceQuestion(id,edge.question_id).answer+=' HIDDEN_PARTIAL_FULL_'+edge.question_id;rebindTestSource(c,id);enter(c,id);await tick();assert.equal(c.document.querySelector('#view').textContent.includes('HIDDEN_PARTIAL_FULL_'),false);exactContacts(c,a,id,sources(c,a,id,'examples',key));noAnswers(c,a);}
});
test('Existing target history, drafts, progress and unknown legacy fields survive cross contacts and refresh',async()=>{
 const {c,a,id}=setup('BIO-TECH-0006','examples','guide:1'),target=a.context('BIO-CELL-0018');target.round=4;target.readDone=true;target.completedAt='2026-09-25T08:00:00.000Z';target.dueDate='2026-10-10';target.reflection='Keep old notes';target.responses.saved={value:'Old response',correct:null};target.drafts.saved='Old draft';target.history=[{round:3,reflection:'Archived notes'}];target.teaching.stage='practice';target.teaching.updatedAt='2026-09-25T08:00:00.000Z';target.legacyUnrecognized={keep:true};const before=clone(target);enter(c,id);await tick();const after=clone(a.context('BIO-CELL-0018'));for(const key of ['exposures','exposureQuestions','referenceViews']){delete before[key];delete after[key];}assert.deepEqual(after,before);checked(await c.Store.flush());assert.deepEqual(clone(runtime({mem:c.mem}).SubjectLearning.get('biology').state()),clone(a.state()));noAssessment(c);
});
test('Missing or malformed region declarations fail closed without partial new contacts',async()=>{
 const mutations=[g=>delete g.concept_review_question_ids,g=>delete g.source_review_question_ids,g=>g.example_same_question_exposures[0][0].scope='mastered',g=>g.example_same_question_exposures[1].push(clone(g.example_same_question_exposures[1][0])),g=>g.diagram_cross_question_exposures=null];
 for(const mutate of mutations)for(const [stage,key]of [['concepts','guide:0'],['examples','guide:1'],['examples','source:0']]){const {c,a,id}=setup('BIO-TECH-0006',stage,key);mutate(c.SCIENCE_GUIDES.guides[id]);enter(c,id);await tick();assert.ok(c.document.querySelector('#view').textContent.includes('课程包版本不一致'));assert.equal(c.document.querySelector('#view img,.worked-steps'),null);assert.deepEqual(evidence(a,id),{exposures:{},exposureQuestions:{},referenceViews:[]});noAnswers(c,a);}
});
test('Stage navigation save completion never replaces a newer route or new round',async()=>{
 for(const change of ['navigation','round']){const {c,a,id}=setup(ids[0],'practice');enter(c,id);const pending=deferred();c.Store.flush=()=>pending.promise;click(c,'02 看怎么用');await tick();assert.equal(c.document.querySelector('.worked-example'),null);if(change==='round'){checked(a.conceptReview(id,'understood',1));checked(a.retry(id,1));}c.App.go('today');pending.resolve({ok:true});await tick();assert.equal(c.currentPage,'today');assert.equal(c.document.querySelector('.science-study'),null);if(change==='round'){assert.equal(a.context(id).round,2);assert.equal(a.context(id).teaching.stage,'reading');}}
});
test('Archived exposures retain seen status under aliases while a genuinely changed question remains fresh',async()=>{
 for(const id of ids){const {c,a}=setup(id,'examples','guide:0');enter(c,id);await tick();const original=clone(a.question(id,id+'-APPLY')),saved=evidence(a,id);checked(a.conceptReview(id,'understood',1));checked(a.retry(id,1));assert.deepEqual(clone(a.context(id).history[0].referenceViews),saved.referenceViews);checked(await c.Store.flush());const r=runtime({mem:c.mem});assert.equal(r.LearningEvidence.seen(original),true);assert.equal(r.LearningEvidence.seen({...original,id:'ALIAS-'+id}),true);assert.equal(r.LearningEvidence.seen({...original,id:'NEW-'+id,prompt:'Distinct transfer '+id,answer:'Different answer'}),false);noAssessment(r);}
});

test('Frozen source example aliases and legacy indices select the same displayed guide without losing source receipts',async()=>{
 for(const id of ids){const {c,a}=setup(id,'examples','guide:0'),rows=a.examples(id),merged=a.courseExamples(id).find(e=>e.key==='guide:0');assert.ok(merged.originals.some(e=>e.key==='source:2'));assert.ok(merged.originals.some(e=>e.key==='guide:0'));
  const source=rows.find(e=>e.key==='source:2');assert.ok(source);for(const patch of [{example:rows.findIndex(e=>e.key==='source:2')},{exampleKey:'problem:'+source.example.problem.replace(/^【[^】]*】\s*/, '').normalize('NFKC').replace(/\s+/g,'')}]){delete a.context(id).teaching.exampleKey;checked(a.setTeaching(id,patch,1));assert.equal(a.selectedExample(id).key,'guide:0');}
  enter(c,id);await tick();completeExample(c,a,id,'guide:0');assert.ok(a.context(id).referenceViews.some(v=>v.source==='example:source:2'));assert.ok(a.context(id).referenceViews.some(v=>v.source==='example:guide:0'));noAnswers(c,a);
 }
});
test('Pending gates and voluntary practice never leak original-card concept text through neutral recap',async()=>{
 for(const stage of ['concepts','examples','practice']){const {c,a,id}=setup('BIO-TECH-0006',stage,'guide:1'),card=c.Subjects.card('biology',id),pending=deferred();card.what='DO_NOT_LEAK_ORIGINAL_WHAT';card.why='DO_NOT_LEAK_ORIGINAL_WHY';card.rules=['DO_NOT_LEAK_ORIGINAL_RULE'];card.conditions=['DO_NOT_LEAK_ORIGINAL_CONDITION'];card.negatives=['DO_NOT_LEAK_ORIGINAL_NEGATIVE'];card.typicalErrors=['DO_NOT_LEAK_ORIGINAL_ERROR'];rebindTestSource(c,id);c.Store.flush=()=>pending.promise;enter(c,id);await tick();assert.equal(c.document.querySelector('#view').textContent.includes('DO_NOT_LEAK_ORIGINAL_'),false);if(stage==='concepts'){pending.resolve({ok:true});await tick();contains(body(panel(c,'concept')).textContent,'DO_NOT_LEAK_ORIGINAL_WHAT');}noAnswers(c,a);}
});
test('Fixed biology stage registry rejects caller URL, source, lesson, index and stage substitutions',()=>{
 const c=runtime(),v=clone(c.SCIENCE_GUIDES.guides[ids[0]].examples[0].biology_question_diagram);assert.ok(c.TeachingDiagrams.render(v));for(const patch of [{asset:'https://evil.invalid/a.svg'},{source:'caller'},{knowledge_id:'BIO-CELL-9999'},{example_index:17},{stage:'whole'},{source_stage:'e2-analysis'}])assert.ok(c.TeachingDiagrams.render({...v,...patch})===null,JSON.stringify(patch));
});
test('Original source corrections remain proposals, visible inside saved reference, without changing question answers',async()=>{
 const review=JSON.parse(fs.readFileSync(path.join(submission,'review.json'),'utf8'));for(const id of ids.filter(id=>review.lessons[id].correction_proposals.length)){const {c,a}=setup(id,'concepts');enter(c,id);await tick();for(const proposal of review.lessons[id].correction_proposals){contains(body(panel(c,'concept')).textContent,proposal.issue);contains(body(panel(c,'concept')).textContent,proposal.proposal);}for(const q of authors[id].original_questions)assert.deepEqual(clone(a.question(id,q.id)),q);noAnswers(c,a);}
});

test('Switching to the second example while its predecessor is saving never mixes figures or reveals a stale solution',async()=>{
 const {c,a,id}=setup('BIO-TECH-0006','examples','guide:0'),old=deferred(),navigation=deferred(),newGate=deferred();c.Store.flush=()=>old.promise;enter(c,id);const previous=panel(c,'example');await tick();hidden(previous);assertPreview(c,id,0);
 c.Store.flush=()=>navigation.promise;click(c,'看下一例的变化 →');await tick();assert.equal(a.selectedExample(id).key,'guide:1');old.resolve({ok:true});await tick();hidden(previous);assertPreview(c,id,0);
 c.Store.flush=()=>newGate.promise;navigation.resolve({ok:true});await tick();const current=panel(c,'example');assert.notEqual(current,previous);hidden(current);assertPreview(c,id,1);newGate.resolve({ok:true});await tick();completeExample(c,a,id,'guide:1');hidden(previous);noAnswers(c,a);
});

test('Voluntary practice hint saves partial exposure before display; answer saves core without rewriting the hint or exposing its peer',async()=>{
 for(const id of ids)for(const qid of own(id)){
  const {c,a}=setup(id,'practice'),flush=c.Store.flush.bind(c.Store);a.context(id).teaching.practiceCount=2;enter(c,id);await tick();
  const q=a.question(id,qid),peer=a.question(id,own(id).find(x=>x!==qid)),section=c.document.querySelector('[data-question-id="'+qid+'"]');
  const select=label=>{const p=[...section.querySelectorAll('details')].find(x=>x.firstElementChild.textContent===label);assert.ok(p,label);return p;};
  const hint=select('需要一点提示'),answer=select('查看答案与讲解'),hintSave=deferred();hidden(hint);hidden(answer);c.Store.flush=()=>hintSave.promise;open(c,hint);hidden(hint);await tick();hidden(hint);hidden(answer);
  assert.equal(c.document.querySelector('#view').textContent.includes(q.answer),false);assert.equal(c.document.querySelector('#view').textContent.includes(peer.answer),false);
  const ctx=a.context(id),hintView=ctx.referenceViews.find(v=>v.source==='hint:'+qid);assert.ok(hintView);assert.deepEqual(clone(hintView.questionIds),[qid]);assert.deepEqual(clone(hintView.sameQuestionExposures.map(v=>v.scope)),['partial-answer']);assert.equal(hintView.sameQuestionExposures[0].question_id,qid);assert.equal(hintView.sameQuestionExposures[0].source,'hint:'+qid);assert.deepEqual(Object.keys(ctx.exposures),[qid]);assert.deepEqual(clone(hintView.crossQuestionExposures||[]),[]);assert.equal(c.LearningEvidence.seen(peer),false);
  hintSave.resolve({ok:true});await tick();shown(hint);hidden(answer);for(const text of (c.Subjects.card('biology',id).conditions||[]).slice(0,2))contains(body(hint).textContent,text);assert.equal(c.document.querySelector('#view').textContent.includes(q.answer),false);assert.equal(c.document.querySelector('#view').textContent.includes(peer.answer),false);const partialSnapshot=clone(hintView);
  const answerSave=deferred();c.Store.flush=()=>answerSave.promise;open(c,answer);hidden(answer);await tick();hidden(answer);assert.equal(c.document.querySelector('#view').textContent.includes(q.answer),false);assert.equal(c.document.querySelector('#view').textContent.includes(peer.answer),false);assert.deepEqual(clone(ctx.referenceViews.find(v=>v.source==='hint:'+qid)),partialSnapshot);
  const answerView=ctx.referenceViews.find(v=>v.source==='question:'+qid);assert.ok(answerView);assert.deepEqual(clone(answerView.questionIds),[qid]);assert.deepEqual(clone(answerView.sameQuestionExposures.map(v=>v.scope)),['core-answer']);assert.equal(answerView.sameQuestionExposures[0].question_id,qid);assert.equal(answerView.sameQuestionExposures[0].source,'question:'+qid);
  answerSave.resolve({ok:true});await tick();shown(answer);contains(body(answer).textContent,q.answer);assert.equal(c.document.querySelector('#view').textContent.includes(peer.answer),false);assert.deepEqual(clone(ctx.referenceViews.find(v=>v.source==='hint:'+qid)),partialSnapshot);assert.deepEqual(Object.keys(ctx.exposures),[qid]);assert.equal(c.LearningEvidence.seen(peer),false);noAnswers(c,a);
  checked(await flush());const saved=evidence(a,id),r=runtime({mem:c.mem}),ra=r.SubjectLearning.get('biology');enter(r,id);await tick();assert.deepEqual(evidence(ra,id),saved);contains(r.document.querySelector('[data-question-id="'+qid+'"] h3').textContent,'已接触过本题核心答案依据');contains(r.document.querySelector('[data-question-id="'+peer.id+'"] h3').textContent,'原课程练习');assert.deepEqual(clone(ra.context(id).referenceViews.find(v=>v.source==='hint:'+qid)),partialSnapshot);noAnswers(r,ra);
 }
});
test('Every original APPLY context is preserved verbatim and revealed only after its example save',async()=>{
 for(const id of ids){const {c,a}=setup(id,'examples','guide:0'),pending=deferred(),q=authors[id].original_questions[0];c.Store.flush=()=>pending.promise;enter(c,id);await tick();hidden(panel(c,'example'));assert.equal(c.document.querySelector('#view').textContent.includes(q.context),false);pending.resolve({ok:true});await tick();contains(body(panel(c,'example')).textContent,q.context);assert.deepEqual(clone(a.question(id,q.id)),q);noAnswers(c,a);}
});
test('Every declared cross-contact question preview fails closed on pending, failed, rejected and transaction saves',async()=>{
 const probe=runtime();
 for(const id of ids)for(const index of [0,1])if(probe.SCIENCE_GUIDES.guides[id].examples[index].persist_question_preview)for(const failure of ['pending','failed','rejected','transaction']){
  const key='guide:'+index,{c,a}=setup(id,'examples',key),ex=c.SCIENCE_GUIDES.guides[id].examples[index],pending=deferred();
  if(failure==='transaction')c.failWrites(true);else c.Store.flush=()=>pending.promise;
  enter(c,id);await tick();const p=panel(c,'example');hidden(p);assertPreview(c,id,index);
  if(ex.original_question_context)assert.equal(c.document.querySelector('#view').textContent.includes(ex.original_question_context),false);
  if(failure==='failed')pending.resolve({ok:false});if(failure==='rejected')pending.reject(Error('Controlled rejection'));if(failure==='pending')pending.resolve({ok:true,pending:true});await tick();hidden(p);assertPreview(c,id,index);
  c.failWrites(false);c.Store.flush=async()=>({ok:true});open(c,p);await tick();completeExample(c,a,id,key);exactContacts(c,a,id,sources(c,a,id,'examples',key));noAnswers(c,a);
 }
});

test('Sixth package rejects unbound source mutations before any new exposure or answer',async()=>{for(const id of ids)for(const mutate of [c=>c.Subjects.card('biology',id).what+=' UNBOUND_CARD',c=>c.BIOLOGY_CONTENT.questions[id+'-APPLY'].answer+=' UNBOUND_ANSWER']){const {c,a}=setup(id,'examples','guide:0');mutate(c);enter(c,id);await tick();assert.ok(c.document.querySelector('#view').textContent.includes('课程包版本不一致'));assert.equal(c.document.querySelector('#view img,.worked-steps'),null);assert.deepEqual(evidence(a,id),{exposures:{},exposureQuestions:{},referenceViews:[]});noAnswers(c,a);}});
test('All ten hint-bearing question previews are persist-gated and all 100 frozen stage contacts remain',()=>{const c=runtime(),stage=JSON.parse(fs.readFileSync(path.join(root,'docs/reviews/biology-microbiology-evidence-five-20261006/stage-manifest.json'),'utf8'));let total=0,worked=0,samePartial=0,crossPartial=0,questionStages=0;for(const id of ids){for(const ex of c.SCIENCE_GUIDES.guides[id].examples){assert.equal(ex.persist_question_preview,true);assert.equal(ex.original_question_context,c.BIOLOGY_CONTENT.questions[ex.question_id].context||'');}for(const row of stage.lessons[id]){if(/^e[12]-question$/.test(row.id)){questionStages++;assert.ok(row.exposures.some(x=>x.kind==='partial-solution'));}for(const edge of row.exposures){total++;if(edge.kind==='worked-solution')worked++;else if(edge.kind.startsWith('partial-')){if(c.BIOLOGY_CONTENT.questions[edge.question_id].knowledge_id===id)samePartial++;else crossPartial++;}}}}assert.deepEqual({total,worked,samePartial,crossPartial,questionStages},{total:100,worked:20,samePartial:16,crossPartial:64,questionStages:10});});

test('Newly registered TECH8 preserves the actual680 prior partial-reference receipt and round on first open',async()=>{
 const fixture=JSON.parse(fs.readFileSync(path.join(root,'tools/tests/fixtures/biology-microbiology-prior-tech8-reference.json'),'utf8'));assert.equal(fixture.synthetic_only,true);const c=runtime({mem:clone(fixture.mem)}),a=c.SubjectLearning.get('biology'),id=fixture.target;assert.ok(c.SCIENCE_GUIDES.guides[id]);assert.equal(c.SCIENCE_GUIDES.meta.lessons,685);const before=clone(a.context(id));assert.deepEqual(before,fixture.before);assert.equal(before.referenceOnly,true);noAssessment(c);c.LearningUI.openCourse('biology',id);await tick();const after=clone(a.context(id));assert.equal(after.round,before.round);for(const key of ['history','responses','drafts'])assert.deepEqual(after[key],before[key],key+' survives first course opening');for(const key of ['exposures','exposureQuestions'])for(const [qid,value] of Object.entries(before[key]))assert.deepEqual(after[key][qid],value,'original '+key+' retained');for(const view of before.referenceViews)assert.deepEqual(after.referenceViews.find(v=>v.source===view.source),view,'prior cross-lesson receipt unchanged');const allowed=new Set([...Object.keys(before.exposures),...c.SCIENCE_GUIDES.guides[id].concept_review_question_ids]);assert.deepEqual(Object.keys(after.exposures).sort(),[...allowed].sort(),'only original contacts plus newly displayed concept contacts');assert.ok(after.referenceViews.some(v=>v.scope==='partial-answer'));assert.equal(after.readDone,false);assert.equal(after.completedAt,'');noAnswers(c,a);checked(await c.Store.flush());const r=runtime({mem:c.mem}),ra=r.SubjectLearning.get('biology');for(const key of ['round','exposures','exposureQuestions','referenceViews','history','responses','drafts'])assert.deepEqual(clone(ra.context(id)[key]),after[key]);noAssessment(r);
});
test('TECH6 and TECH8 preserve asymmetric stage contacts without inventing reverse question hints',()=>{const c=runtime(),st=JSON.parse(fs.readFileSync(path.join(root,'docs/reviews/biology-microbiology-evidence-five-20261006/stage-manifest.json'),'utf8')).lessons;const forward=st['BIO-TECH-0006'].find(r=>r.id==='e1-question');for(const q of ['Q-BIO-TECH-0008-T01','BIO-TECH-0002-APPLY'])assert.equal(forward.exposures.find(e=>e.question_id===q).kind,'partial-solution');for(const q of ['BIO-TECH-0006-APPLY','BIO-TECH-0002-APPLY']){assert.deepEqual(st['BIO-TECH-0008'].filter(r=>r.exposures.some(e=>e.question_id===q)).map(r=>r.id),['e2-conclusion']);const g=c.SCIENCE_GUIDES.guides['BIO-TECH-0008'];assert.equal(g.example_cross_question_exposures[0].some(e=>e.question_id===q),false);assert.equal(g.example_cross_question_exposures[1].find(e=>e.question_id===q).scope,'partial-answer');}});

(async()=>{const results=[];for(const{name,run}of tests){try{await run();results.push({name,passed:true});console.log('PASS '+name);}catch(e){results.push({name,passed:false,error:e.stack});console.error('FAIL '+name+'\n'+e.stack);}}const report={tests:results.length,passed:results.filter(x=>x.passed).length,results,boundary:'Independent bounded BIO-TECH-0003/BIO-TECH-0004/BIO-TECH-0005/BIO-TECH-0006/BIO-TECH-0008 controlled linkedom test against actual index scripts, localStorage and controlled flush. No full-library or repeated scientific audit. Real browser, native IndexedDB, browser/device pixels, real network and live AI not run; browser socket access previously denied and not retried.'};fs.mkdirSync(qa,{recursive:true});fs.writeFileSync(path.join(qa,'runtime-results.json'),JSON.stringify(report,null,2)+'\n');console.log(report.passed+'/'+report.tests+' passed');process.exitCode=report.passed===report.tests?0:1;})();
