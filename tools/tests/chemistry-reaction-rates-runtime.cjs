/* Targeted accepted reaction rates/catalysis QA against the current three-stage UI and actual scripts.
 * Controlled linkedom + localStorage/flush only; no native browser or IndexedDB claim.
 * NODE_PATH=/tmp/gaokao-test-deps/node_modules node tools/tests/chemistry-reaction-rates-runtime.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runtime, clone, click, open, body, tick, deferred, root } = require('./recovery-dom-runtime.cjs');
const accepted = require('../content/chemistry_reaction_rates_regions.json').lessons;
const ids = ['CHEM-PRIN-0006','CHEM-PRIN-0007','CHEM-PRIN-0008','CHEM-PRIN-0009','CHEM-PRIN-0010'];
const tests = [], test = (name, run) => tests.push({ name, run });
const sorted = values => [...new Set(values)].sort();
const checked = value => { assert.ok(value && value.ok, value && (value.reason || value.error)); return value; };
function setup(id, stage = 'concepts', index = 0, options = {}) {
  const c = runtime(options), a = c.SubjectLearning.get('chemistry');
  assert.ok(c.SCIENCE_GUIDES.guides[id], id + ' integrated guide');
  const ctx = a.context(id); ctx.teaching.stage = stage;
  if (stage === 'examples') {
    const entry = a.courseExamples(id)[index]; assert.ok(entry);
    ctx.teaching.exampleKey = entry.identity; ctx.teaching.example = entry.legacyIndex;
  }
  return { c, a, id };
}
function enter(c, id) { c.LearningUI.openCourse('chemistry', id); }
function panel(c, region) {
  const prefix = { concept: '加载深入讲解', diagram: '加载条件图解', example: '加载完整推导' }[region];
  const found = [...c.document.querySelectorAll('#view details')].find(p => p.firstElementChild.textContent.startsWith(prefix));
  assert.ok(found, 'current three-stage reference: ' + region); return found;
}
function hidden(p, empty = true) {
  const b = body(p); assert.ok(b); assert.equal(b.hidden, true); assert.equal(b.style.display, 'none'); assert.equal(b.getAttribute('aria-hidden'), 'true');
  if (empty) { assert.equal(b.textContent, '', 'answer text is not even inserted before save'); assert.equal(b.querySelector('.worked-example,.worked-steps,.teaching-diagram,img'), null, 'no reference content or figures before save'); }
}
function shown(p) { assert.equal(p.open, true); assert.equal(body(p).hidden, false); assert.equal(body(p).getAttribute('aria-hidden'), null); }
function visibleText(node) {
  if (node.nodeType === 3) return node.textContent;
  if (node.nodeType !== 1 || node.hidden || node.style && node.style.display === 'none') return '';
  if (node.tagName === 'DETAILS' && !node.open) return visibleText(node.firstElementChild);
  return [...node.childNodes].map(visibleText).join('');
}
function assessment(c) { const s = c.Store.get(); return clone({ attempts: s.question_attempts, mastery: s.masteryEvidence, kbMastery: s.kbMastery, checks: s.physicsChecks }); }
function noAssessment(c) { assert.equal(c.Store.get().question_attempts.length, 0); assert.deepEqual(Object.keys(c.Store.get().masteryEvidence), []); }
function noAnswers(c, a) {
  noAssessment(c);
  for (const ctx of Object.values(a.state().contexts)) assert.deepEqual(clone(ctx.responses), {}, 'reference reading never answers a question');
}
function sources(c, a, id, stage, index = 0) {
  const g = c.SCIENCE_GUIDES.guides[id];
  if (stage === 'examples') return a.courseExamples(id)[index].originals.map(entry => ({ source: 'example:' + entry.key, ids: clone(entry.questionIds), material: clone(entry) }));
  return ['concept', 'diagram'].map(region => ({ source: 'guide-' + region + ':' + id, ids: clone(a.guideRegionQuestions(id, region)), material: { region, material: clone(region === 'diagram' ? g.diagram : { scope: g.scope, recap: g.recap, pitfalls: g.pitfalls, concept_review: g.concept_review }) } }));
}
function evidence(a, id) { const ctx = a.context(id); return clone({ exposures: ctx.exposures, exposureQuestions: ctx.exposureQuestions, referenceViews: ctx.referenceViews }); }
function exactContacts(c, a, id, expected) {
  const ctx = a.context(id), union = sorted(expected.flatMap(row => row.ids)), cross = c.SCIENCE_GUIDES.guides[id].cross_question_exposures || [];
  assert.deepEqual(Object.keys(ctx.exposures).sort(), union, 'exposure equals only the actually displayed regions/source variants');
  assert.deepEqual(Object.keys(ctx.exposureQuestions).sort(), union);
  assert.deepEqual(clone(ctx.referenceViews.map(v => v.source)).sort(), clone(expected.map(v => v.source)).sort());
  for (const row of expected) {
    const view = ctx.referenceViews.find(v => v.source === row.source); assert.ok(view);
    assert.deepEqual(sorted(clone(view.questionIds)), sorted(row.ids)); assert.deepEqual(clone(view.materialSnapshot), row.material);
    const g=c.SCIENCE_GUIDES.guides[id], key=row.source.startsWith('guide-concept:')?'concept':row.source.startsWith('guide-diagram:')?'diagram':row.source.startsWith('example:guide:')?'example'+row.source.split(':').at(-1):null;
    const edges = key ? accepted[id].regions[key].cross_question_exposures : [];
    assert.deepEqual(sorted((view.crossQuestionExposures || []).map(edge => edge.question_id)), sorted(edges.map(edge => edge.question_id)));
    for (const qid of row.ids) {
      const snapshot = clone(c.LearningEvidence.exposureSnapshot(a.referenceQuestion(id, qid)));
      assert.deepEqual(clone(view.snapshots[qid]), snapshot); assert.deepEqual(clone(ctx.exposureQuestions[qid]), snapshot);
    }
    for (const edge of edges) {
      const target = a.state().contexts[edge.knowledge_id], targetView = target.referenceViews.find(v => v.source === 'cross-lesson:' + id + ':' + row.source && v.questionIds.includes(edge.question_id));
      assert.ok(targetView); assert.equal(targetView.scope, edge.scope); assert.equal(targetView.detail, edge.detail);
      assert.equal(targetView.sourceLesson, id); assert.equal(targetView.sourceRound, ctx.round);
      assert.deepEqual(clone(targetView.materialSnapshot), row.material);
      assert.deepEqual(clone(targetView.snapshots[edge.question_id]), clone(view.snapshots[edge.question_id]));
    }
  }
  const targetIds = sorted(cross.filter(edge => union.includes(edge.question_id)).map(edge => edge.knowledge_id));
  assert.deepEqual(Object.keys(a.state().contexts).sort(), sorted([id, ...targetIds]));
  for (const targetId of targetIds) {
    const target = a.state().contexts[targetId];
    assert.equal(target.referenceOnly, true); assert.equal(c.Subjects.progress('chemistry', targetId, 'courses'), 'new');
    assert.equal(target.readDone, false); assert.equal(target.completedAt, ''); assert.equal(target.dueDate, ''); assert.equal(target.conceptReview, null);
    assert.equal(target.teaching.updatedAt, undefined); assert.equal(target.startedAt, undefined);
    for (const key of ['studyDates', 'history']) assert.deepEqual(clone(target[key]), []);
    for (const key of ['responses', 'drafts']) assert.deepEqual(clone(target[key]), {});
    assert.deepEqual(clone(target.teaching.studyDates), []); assert.deepEqual(clone(target.teaching.visited), {});
    assert.deepEqual(Object.keys(target.exposures).sort(), sorted(cross.filter(edge => edge.knowledge_id === targetId && union.includes(edge.question_id)).map(edge => edge.question_id)));
  }
  for (const qid of a.questionIds(id)) assert.equal(c.LearningEvidence.seen(a.question(id, qid)), union.includes(qid), 'unshown own answer keeps its freshness: ' + qid);
  assert.equal(ctx.readDone, false); assert.equal(ctx.completedAt, ''); assert.equal(ctx.conceptReview, null); noAnswers(c, a);
}
function contains(text, value) { if (value) assert.ok(text.includes(value), 'complete authored text: ' + String(value).slice(0, 95)); }
function completeConcept(c,id){
 const g=c.SCIENCE_GUIDES.guides[id],p=panel(c,'concept'),d=panel(c,'diagram');shown(p);shown(d);
 for(const row of g.concept_review){contains(body(p).textContent,row.title);contains(body(p).textContent,row.body);}
 for(const value of [...g.scope,...g.pitfalls])contains(body(p).textContent,value);
 contains(body(d).textContent,g.diagram.description);
 const img=body(d).querySelector('img');assert.ok(img);assert.equal(img.getAttribute('src'),g.diagram.visual.asset);
 assert.equal(c.document.querySelectorAll('.chemistry-reaction-rates img').length,1);
}
function completeExample(c,id,index){
 const g=c.SCIENCE_GUIDES.guides[id],ex=g.examples[index],p=panel(c,'example');shown(p);
 assert.equal(c.document.querySelectorAll('.worked-example').length,1);
 for(const key of ['title','problem','answer','transfer'])contains(body(p).textContent,ex[key]);
 for(const step of ex.steps){contains(body(p).textContent,step.title);contains(body(p).textContent,step.body);}
 assert.equal(c.document.querySelector('.chemistry-reaction-rates'),null,'whole two-answer SVG is never a question or example preview');
}
for(const id of ids){
 test(id+': current three-stage UI preserves two stable original example identities and voluntary practice',async()=>{
  const {c,a}=setup(id),g=c.SCIENCE_GUIDES.guides[id],displayed=a.courseExamples(id);
  assert.equal(displayed.length,2);assert.equal(g.source_examples_first,true);assert.ok(a.guideUsesScopedReferences(id));
  for(let i=0;i<2;i++){
   const original=a.question(id,id+'-APPLY-'+(i+1));assert.equal(g.examples[i].problem,original.prompt);
   assert.deepEqual(clone(displayed[i].originals.map(x=>x.key)),['source:'+i,'guide:'+i]);
   for(const entry of displayed[i].originals){checked(a.setTeaching(id,{example:a.examples(id).findIndex(x=>x.key===entry.key)},1));assert.equal(a.selectedExample(id).identity,displayed[i].identity);}
  }
  checked(a.setTeaching(id,{exampleKey:displayed[0].identity},1));enter(c,id);await tick();
  assert.deepEqual([...c.document.querySelectorAll('nav.science-mode button')].map(x=>x.textContent),['01 讲明白','02 看怎么用','03 自己做']);
  assert.equal(c.document.querySelector('.physics-question'),null);completeConcept(c,id);
  click(c,'02 看怎么用');await tick();completeExample(c,id,0);
  click(c,'看下一例的变化 →');await tick();completeExample(c,id,1);
  const saved=clone(a.context(id));checked(await c.Store.flush());const reloaded=runtime({mem:c.mem});enter(reloaded,id);await tick();
  assert.deepEqual(clone(reloaded.SubjectLearning.get('chemistry').context(id)),saved);completeExample(reloaded,id,1);
  click(c,'03 自己做');await tick();assert.ok(c.document.querySelector('.physics-question'));assert.equal(c.document.querySelector('.worked-example'),null);noAnswers(c,a);
 });
 test(id+': full two-answer SVG and concepts stay absent until both exact contact saves settle',async()=>{
  const {c,a}=setup(id),pending=deferred(),before=assessment(c);let flushes=0;c.Store.flush=()=>{flushes++;return pending.promise;};enter(c,id);
  const ps=['concept','diagram'].map(x=>panel(c,x));ps.forEach(x=>hidden(x));await tick();ps.forEach(x=>hidden(x));
  assert.equal(flushes,2);assert.equal(c.document.querySelector('.chemistry-reaction-rates'),null);exactContacts(c,a,id,sources(c,a,id,'concepts'));
  pending.resolve({ok:true});await tick();completeConcept(c,id);assert.deepEqual(assessment(c),before);
  const saved=evidence(a,id);c.App.rerender();await tick();assert.deepEqual(evidence(a,id),saved);completeConcept(c,id);
  const d=panel(c,'diagram');body(d).querySelector('img').dispatchEvent(new c.Event('error'));body(d).querySelector('img').remove();contains(body(d).textContent,c.SCIENCE_GUIDES.guides[id].diagram.description);
 });
 for(const index of [0,1])test(id+' example '+(index+1)+': exact source variants and region scope save before steps, with no SVG preview',async()=>{
  const {c,a}=setup(id,'examples',index),pending=deferred();c.Store.flush=()=>pending.promise;enter(c,id);const p=panel(c,'example');hidden(p);
  assert.equal(c.document.querySelector('.chemistry-reaction-rates'),null);assert.equal(c.document.querySelector('.worked-steps'),null);
  await tick();hidden(p);exactContacts(c,a,id,sources(c,a,id,'examples',index));pending.resolve({ok:true});await tick();completeExample(c,id,index);
  const saved=evidence(a,id);c.App.rerender();await tick();completeExample(c,id,index);assert.deepEqual(evidence(a,id),saved);
 });
 test(id+': practice stays voluntary, fresh and ungraded; self-report never becomes objective mastery',async()=>{
  const {c,a}=setup(id,'practice');a.context(id).teaching.practiceCount=2;enter(c,id);await tick();
  assert.equal(c.document.querySelectorAll('.physics-question').length,2);assert.equal(c.document.querySelector('.chemistry-reaction-rates'),null);
  assert.deepEqual(evidence(a,id),{exposures:{},exposureQuestions:{},referenceViews:[]});
  for(const qid of a.questionIds(id)){const q=a.question(id,qid);assert.equal(c.LearningEvidence.seen(q),false);assert.equal(c.document.querySelector('#view').textContent.includes(q.answer),false);}
  checked(a.conceptReview(id,'understood',1));assert.ok(a.context(id).completedAt);noAnswers(c,a);checked(a.retry(id,1));assert.equal(a.context(id).round,2);assert.equal(a.context(id).history.length,1);
 });
}
for (const stage of ['concepts', 'examples']) {
  test(stage + ': transaction/flush failures remain empty and retry through the current gate', async () => {
    for (const failure of ['transaction', 'failed', 'pending', 'rejected']) {
      const id = ids[0], { c, a } = setup(id, stage, 1); enter(c, id);
      const ps = (stage === 'concepts' ? ['concept', 'diagram'] : ['example']).map(region => panel(c, region)), before = clone(a.state());
      if (failure === 'transaction') c.failWrites(true);
      else c.Store.flush = async () => { if (failure === 'rejected') throw new Error('Controlled rejection'); return failure === 'pending' ? { ok: true, pending: true } : { ok: false, reason: 'Controlled save failure' }; };
      await tick(); for (const p of ps) { hidden(p); assert.equal(p.open, false); }
      if (failure === 'transaction') assert.deepEqual(clone(a.state()), before, 'failed transaction leaves no partial contact');
      noAnswers(c, a); c.failWrites(false); c.Store.flush = async () => ({ ok: true }); ps.forEach(p => open(c, p)); await tick();
      stage === 'concepts' ? completeConcept(c, id) : completeExample(c, id, 1); exactContacts(c, a, id, sources(c, a, id, stage, 1));
    }
  });
  test(stage + ': navigation, round changes and revised question callbacks never reveal detached content', async () => {
    for (const change of ['navigation', 'round', 'question']) {
      const id = ids[0], { c, a } = setup(id, stage, 1), pending = deferred(); c.Store.flush = () => pending.promise; enter(c, id);
      const ps = (stage === 'concepts' ? ['concept', 'diagram'] : ['example']).map(region => panel(c, region)); await tick(); ps.forEach(p => hidden(p));
      if (change === 'navigation') c.App.go('today');
      if (change === 'round') { checked(a.conceptReview(id, 'understood', 1)); checked(a.retry(id, 1)); }
      if (change === 'question') {
        const relevant = sources(c, a, id, stage, 1).flatMap(row => row.ids);
        for (const qid of sorted(relevant)) a.referenceQuestion(id, qid).answer += ' Controlled revision';
      }
      pending.resolve({ ok: true }); await tick();
      for (const p of ps) {
        // A genuinely empty concept/diagram mapping has no question fingerprint
        // to invalidate; round/navigation still protect all gate types.
        const region = p.firstElementChild.textContent.startsWith('加载深入讲解') ? 'concept' : 'diagram';
        if (change === 'question' && stage === 'concepts' && !a.guideRegionQuestions(id, region).length) continue;
        hidden(p); assert.equal(p.open, false);
      }
      if (change === 'navigation') { assert.equal(c.currentPage, 'today'); assert.equal(c.document.querySelector('.science-study'), null); }
      if (change === 'round') { assert.equal(a.context(id).round, 2); assert.deepEqual(evidence(a, id), { exposures: {}, exposureQuestions: {}, referenceViews: [] }); assert.equal(a.context(id).history.length, 1); }
      noAnswers(c, a);
    }
  });
}

test('Stale stage-navigation callbacks do not replace a newer route or overwrite the new round', async () => {
  for (const change of ['navigation', 'round']) {
    const id = ids[0], { c, a } = setup(id, 'practice'); enter(c, id); const pending = deferred(); c.Store.flush = () => pending.promise;
    click(c, '02 看怎么用'); await tick(); assert.equal(c.document.querySelector('.worked-example'), null);
    if (change === 'navigation') c.App.go('today');
    else { checked(a.conceptReview(id, 'understood', 1)); checked(a.retry(id, 1)); c.App.go('today'); }
    pending.resolve({ ok: true }); await tick(); assert.equal(c.currentPage, 'today'); assert.equal(c.document.querySelector('.science-study'), null);
    if (change === 'round') { assert.equal(a.context(id).round, 2); assert.equal(a.context(id).teaching.stage, 'reading'); }
  }
});

test('Existing target history, drafts and progress survive new lesson cross contacts and refresh', async () => {
  const catalog = runtime(); let exercised = 0;
  for (const id of ids) {
    for (const edge of catalog.SCIENCE_GUIDES.guides[id].cross_question_exposures || []) {
      const c = runtime(), a = c.SubjectLearning.get('chemistry'), target = a.context(edge.knowledge_id);
      target.round = 4; target.readDone = true; target.completedAt = '2026-09-25T08:00:00.000Z'; target.dueDate = '2026-10-10'; target.reflection = 'Keep old notes';
      target.responses.saved = { value: 'Old response', correct: null }; target.drafts.saved = 'Old draft'; target.history = [{ round: 3, reflection: 'Archived notes' }];
      target.teaching.stage = 'practice'; target.teaching.updatedAt = '2026-09-25T08:00:00.000Z'; target.legacyUnrecognized = { keep: true };
      const before = clone(target);
      const source = [
        ...['concept', 'diagram'].map(region => ({ ids: a.guideRegionQuestions(id, region), run: () => a.exposeGuideRegion(id, region, 1) })),
        ...a.examples(id).filter(ex => ex.kind === 'guide').map(ex => ({ ids: ex.questionIds, run: () => a.exposeExample(id, ex.key, 1) }))
      ].find(row => row.ids.includes(edge.question_id)); assert.ok(source); checked(source.run());
      const after = clone(a.context(edge.knowledge_id)); for (const key of ['exposures', 'exposureQuestions', 'referenceViews']) { delete before[key]; delete after[key]; }
      assert.deepEqual(after, before); exercised++;
      checked(await c.Store.flush()); assert.deepEqual(clone(runtime({ mem: c.mem }).SubjectLearning.get('chemistry').state()), clone(a.state())); noAssessment(c);
    }
  }
  assert.ok(exercised, 'new batch includes reviewed cross contacts');
});

test('Missing region declarations fail closed without new contacts; restored mapping can retry', async () => {
  for (const stage of ['concepts', 'examples']) {
    const id = ids[0], { c, a } = setup(id, stage, 1), g = c.SCIENCE_GUIDES.guides[id], saved = clone(g.concept_review_question_ids); delete g.concept_review_question_ids;
    enter(c, id); const ps = (stage === 'concepts' ? ['concept', 'diagram'] : ['example']).map(region => panel(c, region)); await tick();
    ps.forEach(p => hidden(p)); assert.deepEqual(evidence(a, id), { exposures: {}, exposureQuestions: {}, referenceViews: [] }); noAnswers(c, a);
    g.concept_review_question_ids = saved; c.App.rerender(); await tick(); stage === 'concepts' ? completeConcept(c, id) : completeExample(c, id, 1);
  }
});
for (const stage of ['concepts', 'examples']) {
  test(stage + ': close/reopen retries have a new gate token and old completion cannot expose content', async () => {
    const id = ids[0], { c, a } = setup(id, stage, 1), oldSave = deferred(), newSave = deferred();
    c.Store.flush = () => oldSave.promise; enter(c, id);
    const ps = (stage === 'concepts' ? ['concept', 'diagram'] : ['example']).map(region => panel(c, region));
    await tick(); ps.forEach(p => hidden(p));
    for (const p of ps) { p.open = false; p.dispatchEvent(new c.Event('toggle')); }
    c.Store.flush = () => newSave.promise;
    ps.forEach(p => open(c, p)); await tick(); ps.forEach(p => hidden(p));
    oldSave.resolve({ ok: true }); await tick(); ps.forEach(p => hidden(p));
    newSave.resolve({ ok: true }); await tick();
    stage === 'concepts' ? completeConcept(c, id) : completeExample(c, id, 1);
    exactContacts(c, a, id, sources(c, a, id, stage, 1));
  });
}

test('Every declared cross-target revision invalidates its pending current-stage reference without starting target study', async () => {
  const catalog = runtime(); let exercised = 0;
  for (const id of ids) for (const edge of catalog.SCIENCE_GUIDES.guides[id].cross_question_exposures || []) {
    for (const route of [{ stage: 'concepts', index: 0 }, { stage: 'examples', index: 0 }, { stage: 'examples', index: 1 }]) {
      const { c, a } = setup(id, route.stage, route.index), expected = sources(c, a, id, route.stage, route.index);
      if (!expected.some(row => row.ids.includes(edge.question_id))) continue;
      const pending = deferred(); c.Store.flush = () => pending.promise; enter(c, id); await tick();
      const relevant = route.stage === 'examples' ? [panel(c, 'example')] : ['concept', 'diagram'].filter(region => a.guideRegionQuestions(id, region).includes(edge.question_id)).map(region => panel(c, region));
      relevant.forEach(p => hidden(p));
      a.referenceQuestion(id, edge.question_id).answer += ' Controlled revised cross answer';
      pending.resolve({ ok: true }); await tick();
      for (const p of relevant) { hidden(p); assert.equal(p.open, false); }
      assert.equal(c.Subjects.progress('chemistry', edge.knowledge_id, 'courses'), 'new');
      assert.equal(a.context(edge.knowledge_id).referenceOnly, true); noAnswers(c, a); exercised++;
    }
  }
  assert.ok(exercised, 'at least one current-stage cross contact exercised');
});


test('Every generated region equals the fixed reviewed author mapping and rejects malformed cross maps',async()=>{
 for(const id of ids){const {c,a}=setup(id);const g=c.SCIENCE_GUIDES.guides[id];
  for(const key of ['concept','diagram','example0','example1']){
   const expected=accepted[id].regions[key],actual=key==='concept'?g.concept_review_question_ids:key==='diagram'?g.diagram.review_question_ids:g.example_review_question_ids[+key.at(-1)];
   assert.deepEqual(sorted(clone(actual)),sorted(expected.question_ids));
   const edges=key.startsWith('example')?g.example_cross_question_exposures[+key.at(-1)]:g[key+'_cross_question_exposures'];assert.deepEqual(clone(edges),expected.cross_question_exposures);
  }
 }
 const cases=[g=>{delete g.concept_cross_question_exposures;},g=>{g.diagram_cross_question_exposures=null;},g=>{g.example_cross_question_exposures[0][0].scope='mastered';},g=>{g.example_cross_question_exposures[0].push(clone(g.example_cross_question_exposures[0][0]));},g=>{g.cross_question_exposures[0].scope=g.cross_question_exposures[0].scope==='core-answer'?'partial-answer':'core-answer';}];
 for(const mutate of cases)for(const stage of ['concepts','examples']){const id=ids[0],{c,a}=setup(id,stage,1);mutate(c.SCIENCE_GUIDES.guides[id]);enter(c,id);await tick();
  for(const key of stage==='concepts'?['concept','diagram']:['example'])hidden(panel(c,key));
  assert.deepEqual(evidence(a,id),{exposures:{},exposureQuestions:{},referenceViews:[]});noAnswers(c,a);
 }
});
test('Partial contacts never append the target full current answer; exact core/partial labels survive reload',async()=>{
 for(const id of ids)for(const stage of ['concepts','examples'])for(const index of stage==='concepts'?[0]:[0,1]){
  const {c,a}=setup(id,stage,index),g=c.SCIENCE_GUIDES.guides[id];
  for(const edge of g.cross_question_exposures)a.referenceQuestion(id,edge.question_id).answer+=' HIDDEN_TARGET_FULL_ANSWER_'+edge.question_id;
  enter(c,id);await tick();assert.equal(c.document.querySelector('#view').textContent.includes('HIDDEN_TARGET_FULL_ANSWER_'),false);exactContacts(c,a,id,sources(c,a,id,stage,index));
  checked(await c.Store.flush());assert.deepEqual(clone(runtime({mem:c.mem}).SubjectLearning.get('chemistry').state()),clone(a.state()));
 }
});
test('Fixed image registry rejects caller URLs, wrong source and unknown lesson',()=>{
 const c=runtime(),v=clone(c.SCIENCE_GUIDES.guides[ids[0]].diagram.visual);assert.ok(c.TeachingDiagrams.render(v));
 for(const patch of [{asset:'https://evil.invalid/a.svg'},{source:'caller'},{knowledge_id:'CHEM-BASE-9999'}])assert.equal(c.TeachingDiagrams.render({...v,...patch}),null);
});
test('Archived contact stays seen under an alias while genuinely new transfer remains fresh',async()=>{
 for(const id of ids){const {c,a}=setup(id);enter(c,id);await tick();const original=clone(a.question(id,id+'-APPLY-1')),saved=evidence(a,id);checked(a.conceptReview(id,'understood',1));checked(a.retry(id,1));
  assert.deepEqual(clone(a.context(id).history[0].referenceViews),saved.referenceViews);checked(await c.Store.flush());const r=runtime({mem:c.mem});
  assert.equal(r.LearningEvidence.seen(original),true);assert.equal(r.LearningEvidence.seen({...original,id:'ALIAS-'+id}),true);assert.equal(r.LearningEvidence.seen({...original,id:'NEW-'+id,prompt:'Distinct transfer '+id,answer:'Different answer'}),false);noAssessment(r);
 }
});
test('Concept-only equilibrium-confirmation evidence does not upgrade earlier partial example or diagram receipts',async()=>{
 const id='CHEM-PRIN-0008',qid='CHEM-PRIN-0015-APPLY-2',{c,a}=setup(id),targetId='CHEM-PRIN-0015';
 checked(a.exposeExample(id,'guide:0',1));checked(a.exposeGuideRegion(id,'diagram',1));let views=a.context(targetId).referenceViews.filter(v=>v.questionIds.includes(qid));assert.deepEqual(clone(views.map(v=>v.scope)),['partial-answer','partial-answer']);
 checked(a.exposeGuideRegion(id,'concept',1));views=a.context(targetId).referenceViews.filter(v=>v.questionIds.includes(qid));assert.deepEqual(clone(views.map(v=>v.scope)),['partial-answer','partial-answer','core-answer']);
 checked(a.conceptReview(id,'understood',1));checked(a.retry(id,1));checked(await c.Store.flush());const r=runtime({mem:c.mem}),learner=r.SubjectLearning.get('chemistry');
 assert.deepEqual(clone(learner.context(targetId).referenceViews.filter(v=>v.questionIds.includes(qid)).map(v=>v.scope)),['partial-answer','partial-answer','core-answer']);noAssessment(r);
});
test('Direct PRIN9 second-example view records its explicit first-question exponents only through the saved guide gate',async()=>{
 const id='CHEM-PRIN-0009',{c,a}=setup(id,'examples',1),q1=a.question(id,id+'-APPLY-1'),q2=a.question(id,id+'-APPLY-2'),pending=deferred();
 assert.equal(c.LearningEvidence.seen(q1),false);assert.equal(c.LearningEvidence.seen(q2),false);assert.deepEqual(evidence(a,id),{exposures:{},exposureQuestions:{},referenceViews:[]});
 c.Store.flush=()=>pending.promise;enter(c,id);await tick();hidden(panel(c,'example'));
 pending.resolve({ok:true});await tick();completeExample(c,id,1);contains(body(panel(c,'example')).textContent,'(1/2)^2×3^0');exactContacts(c,a,id,sources(c,a,id,'examples',1));
 assert.equal(c.LearningEvidence.seen(q1),true);assert.equal(c.LearningEvidence.seen(q2),true);
 const guideView=a.context(id).referenceViews.find(v=>v.source==='example:guide:1');assert.ok(guideView.questionIds.includes(q1.id)&&guideView.questionIds.includes(q2.id));
 c.Store.flush=async()=>({ok:true});checked(await c.Store.flush());const r=runtime({mem:c.mem});assert.equal(r.LearningEvidence.seen(q1),true);assert.equal(r.LearningEvidence.seen(q2),true);noAnswers(c,a);noAssessment(r);
});
test('Rate, catalyst and mechanism source limitations remain visibly readable',async()=>{
 for(const [id,marker] of [['CHEM-PRIN-0006','自己的插值非实测'],['CHEM-PRIN-0007','未验证真实加Ar动力学或气体压力实验'],['CHEM-PRIN-0008','不证明具体物质身份'],['CHEM-PRIN-0010','未实测中间体']]){
  const x=setup(id);enter(x.c,id);await tick();completeConcept(x.c,id);const p=panel(x.c,'concept');
  const scope=[...body(p).querySelectorAll('details')].find(d=>d.firstElementChild.textContent.includes('本课深入讲解的范围'));assert.ok(scope);open(x.c,scope);await tick();
  contains(visibleText(body(p)),marker);contains(visibleText(body(p)),'项目源不是官方真题或独立实测');contains(visibleText(body(p)),'不是福建化学具体卷结构');noAnswers(x.c,x.a);
 }
});
test('Average rates, concentration changes and inert-gas conditions retain the exact model limits',async()=>{
 const average=setup('CHEM-PRIN-0006');enter(average.c,average.id);await tick();let text=visibleText(body(panel(average.c,'concept')));for(const marker of ['负Δc表示减少而不是负浓度','不是实测动力学律','不能从它推出任何瞬时速率','不自动等于实验速率方程指数'])contains(text,marker);
 const example=setup('CHEM-PRIN-0006','examples',0);enter(example.c,example.id);await tick();text=visibleText(body(panel(example.c,'example')));contains(text,'20s尾0精度未声明');contains(text,'r=0.010=0.030/3=0.020/2');
 const argon=setup('CHEM-PRIN-0007','examples',0);enter(argon.c,argon.id);await tick();text=visibleText(body(panel(argon.c,'example')));contains(text,'无第三体或路径影响');contains(text,'不把恒压加Ar/压缩替进恒容');
 const solid=setup('CHEM-PRIN-0007','examples',1);enter(solid.c,solid.id);await tick();text=visibleText(body(panel(solid.c,'example')));contains(text,'完全反应的最终理论CO₂相同');contains(text,'不承诺同实测气量');
 for(const x of [average,example,argon,solid])noAnswers(x.c,x.a);
});
test('Catalyst evidence, empirical orders and multipeak versus Arrhenius models remain distinct',async()=>{
 const catalyst=setup('CHEM-PRIN-0008');enter(catalyst.c,catalyst.id);await tick();let text=visibleText(body(panel(catalyst.c,'concept')));for(const marker of ['K相同本身不替不同初始/体积的物料账','形式总式约去是必要账目线索','不是实际化合物或实验发现'])contains(text,marker);
 const law=setup('CHEM-PRIN-0009','examples',0);enter(law.c,law.id);await tick();text=visibleText(body(panel(law.c,'example')));contains(text,'B仍可参与');contains(text,'L·mol⁻¹·s⁻¹');
 const barrier=setup('CHEM-PRIN-0010');enter(barrier.c,barrier.id);await tick();text=visibleText(body(panel(barrier.c,'concept')));for(const marker of ['30−(−40)=70','不能仅图中最高绝对峰','未给Ea/T值不能指定倍率','不能无条件将所有多步表观Ea等同上题60/70焓势垒'])contains(text,marker);
 for(const x of [catalyst,law,barrier])noAnswers(x.c,x.a);
});
test('Revising any region mapping invalidates pending panels while retaining saved historical declarations',async()=>{
 for(const stage of ['concepts','examples']){
  const {c,a}=setup(ids[0],stage,0),pending=deferred();c.Store.flush=()=>pending.promise;enter(c,ids[0]);await tick();
  const ps=(stage==='concepts'?['concept','diagram']:['example']).map(x=>panel(c,x));ps.forEach(p=>hidden(p));const saved=evidence(a,ids[0]);
  c.SCIENCE_GUIDES.guides[ids[0]].diagram_cross_question_exposures[0].detail+=' Runtime-only revised region reason';pending.resolve({ok:true});await tick();ps.forEach(p=>hidden(p));assert.deepEqual(evidence(a,ids[0]),saved);noAnswers(c,a);
 }
});
(async()=>{const results=[];for(const {name,run} of tests){try{await run();results.push({name,passed:true});console.log('PASS '+name);}catch(e){results.push({name,passed:false,error:e.stack});console.error('FAIL '+name+'\n'+e.stack);}}
const report={tests:results.length,passed:results.filter(x=>x.passed).length,results,boundary:'Controlled linkedom using actual index application scripts, excluding native IndexedDB/vendor/app startup; no browser, native IndexedDB, live AI/network, fullscreen/device, pixel layout or scientific proof.'};fs.writeFileSync(path.join(root,'docs/reviews/reaction-rates-catalysis-five-20261005/runtime-results.json'),JSON.stringify(report,null,2)+'\n');console.log(report.passed+'/'+report.tests+' passed');process.exitCode=report.passed===report.tests?0:1;})();
