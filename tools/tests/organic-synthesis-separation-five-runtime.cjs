/*
 * Accepted synthesis/separation five-lesson packet: actual application scripts in the controlled DOM from
 * recovery-dom-runtime.cjs. This does not start a browser or test a real device,
 * network image loading, native IndexedDB, pixel layout or scientific accuracy.
 * Run after production guide data and the fixed visual registry are generated:
 *   node tools/tests/organic-synthesis-separation-five-runtime.cjs
 */
const assert = require('node:assert/strict');
const { runtime, clone, open, body, tick, deferred } = require('./recovery-dom-runtime.cjs');

const ids = ['CHEM-ORGC-0031', 'CHEM-ORGC-0032', 'CHEM-EXPT-0017', 'CHEM-EXPT-0018', 'CHEM-EXPT-0019'];
const routes = [{ kind: 'concept' }, { kind: 'example', index: 0 }, { kind: 'example', index: 1 }, { kind: 'diagram' }];
const tests = [];
const test = (name, run) => tests.push({ name, run });
const sorted = values => [...new Set(values)].sort();
const label = route => route.kind + (route.kind === 'example' ? '-' + (route.index + 1) : '');
const own = (id, n) => id + '-APPLY-' + n;

function enter(c, id) {
  c.LearningUI.openCourse('chemistry', id);
  return c.SubjectLearning.get('chemistry');
}
function refs(g, route) {
  const value = route.kind === 'concept' ? g.concept_review_question_ids : route.kind === 'diagram' ? g.diagram.review_question_ids : g.example_review_question_ids[route.index];
  assert.ok(Array.isArray(value), 'explicit region mapping: ' + label(route));
  return sorted(value);
}
function sourceName(id, route) {
  return route.kind === 'example' ? 'example:guide:' + route.index : 'guide-' + route.kind + ':' + id;
}
function material(a, id, route, g) {
  if (route.kind === 'example') return clone(a.examples(id).find(entry => entry.key === 'guide:' + route.index));
  return { region: route.kind, material: clone(route.kind === 'diagram' ? g.diagram : { scope: g.scope, recap: g.recap, pitfalls: g.pitfalls, concept_review: g.concept_review }) };
}
function panel(c, a, id, route) {
  let found;
  if (route.kind === 'example') {
    const index = a.examples(id).findIndex(entry => entry.key === 'guide:' + route.index);
    assert.ok(index >= 0, id + ' guide example exists');
    if (a.context(id).teaching.example !== index) {
      assert.ok(a.setTeaching(id, { example: index }, a.context(id).round).ok);
      c.App.rerender();
    }
    found = c.document.querySelector('.science-reused-example > details');
  } else {
    const heading = route.kind === 'concept' ? '展开深讲概念与条件' : '展开图解与完整文字说明';
    found = [...c.document.querySelectorAll('details')].find(p => p.firstElementChild.textContent.startsWith(heading));
  }
  assert.ok(found, id + ' guarded panel: ' + label(route));
  return found;
}
function hidden(p) {
  assert.ok(body(p), 'guarded body exists');
  assert.equal(body(p).hidden, true);
  assert.equal(body(p).getAttribute('aria-hidden'), 'true');
  assert.equal(body(p).style.display, 'none');
}
function shown(p) {
  assert.equal(body(p).hidden, false);
  assert.equal(body(p).getAttribute('aria-hidden'), null);
  assert.equal(p.open, true);
}
function close(c, p) { p.open = false; p.dispatchEvent(new c.Event('toggle')); }
function visibleText(node) {
  if (node.nodeType === 3) return node.textContent;
  if (node.nodeType !== 1 || node.hidden || node.style && node.style.display === 'none') return '';
  if (node.tagName === 'DETAILS' && !node.open) return visibleText(node.firstElementChild);
  return [...node.childNodes].map(visibleText).join('');
}
function noAssessment(c) {
  assert.equal(c.Store.get().question_attempts.length, 0, 'reading never creates an attempt');
  assert.deepEqual(Object.keys(c.Store.get().masteryEvidence), [], 'reading never creates mastery evidence');
}
function noAnswers(c, a) {
  noAssessment(c);
  for (const context of Object.values(a.state().contexts)) assert.deepEqual(Object.keys(context.responses || {}), [], 'reading never submits a response');
}
function evidence(a) {
  return Object.fromEntries(Object.entries(a.state().contexts).map(([id, value]) => [id, clone({ exposures: value.exposures, exposureQuestions: value.exposureQuestions, referenceViews: value.referenceViews })]));
}
function targetWithoutContact(a, id) {
  const target = clone(a.state().contexts[id]);
  delete target.exposures; delete target.exposureQuestions; delete target.referenceViews;
  return target;
}
function freshReference(c, a, id) {
  const target = a.state().contexts[id];
  assert.ok(target, 'cross target exists');
  assert.equal(target.referenceOnly, true);
  assert.equal(c.Subjects.progress('chemistry', id, 'courses'), 'new');
  assert.equal(target.round, 1); assert.equal(target.readDone, false);
  assert.equal(target.completedAt, ''); assert.equal(target.dueDate, ''); assert.equal(target.conceptReview, null);
  assert.equal(target.startedAt, undefined); assert.equal(target.teaching.updatedAt, undefined);
  assert.deepEqual(clone(target.studyDates), []); assert.deepEqual(clone(target.teaching.studyDates), []);
  assert.deepEqual(clone(target.teaching.visited), {}); assert.deepEqual(clone(target.responses), {});
  assert.deepEqual(clone(target.drafts), {}); assert.deepEqual(clone(target.history), []);
}
function exactContact(c, a, id, route) {
  const g = c.SCIENCE_GUIDES.guides[id], expected = refs(g, route), from = a.context(id), source = sourceName(id, route);
  const view = from.referenceViews.find(v => v.source === source), savedMaterial = material(a, id, route, g);
  assert.deepEqual(Object.keys(from.exposures).sort(), expected, 'source has exactly this region\'s contacts');
  assert.deepEqual(Object.keys(from.exposureQuestions).sort(), expected);
  assert.ok(view, 'source material view saved even for an empty mapping');
  assert.deepEqual(sorted(clone(view.questionIds)), expected);
  assert.deepEqual(clone(view.materialSnapshot), savedMaterial);
  const declarations = g.cross_question_exposures || [];
  const used = declarations.filter(edge => expected.includes(edge.question_id));
  assert.deepEqual(sorted((view.crossQuestionExposures || []).map(edge => edge.question_id)), sorted(used.map(edge => edge.question_id)));
  for (const qid of expected) {
    const snapshot = clone(c.LearningEvidence.exposureSnapshot(a.referenceQuestion(id, qid)));
    assert.deepEqual(clone(from.exposureQuestions[qid]), snapshot);
    assert.deepEqual(clone(view.snapshots[qid]), snapshot);
  }
  for (const targetId of new Set(declarations.map(edge => edge.knowledge_id))) {
    const targetEdges = used.filter(edge => edge.knowledge_id === targetId);
    if (!targetEdges.length) {
      assert.equal(a.state().contexts[targetId], undefined, 'unmapped cross target is untouched: ' + targetId);
      continue;
    }
    freshReference(c, a, targetId);
    const target = a.state().contexts[targetId];
    assert.deepEqual(Object.keys(target.exposures).sort(), sorted(targetEdges.map(edge => edge.question_id)));
    assert.deepEqual(Object.keys(target.exposureQuestions).sort(), sorted(targetEdges.map(edge => edge.question_id)));
    assert.equal(target.referenceViews.length, targetEdges.length);
    for (const edge of targetEdges) {
      const contact = (view.crossQuestionExposures || []).find(value => value.question_id === edge.question_id);
      assert.deepEqual(clone(contact), { ...clone(edge), sourceLesson: id, sourceRound: from.round, source });
      const targetView = target.referenceViews.find(value => value.questionIds.includes(edge.question_id));
      assert.equal(targetView.source, 'cross-lesson:' + id + ':' + source);
      assert.equal(targetView.sourceLesson, id); assert.equal(targetView.sourceRound, from.round);
      assert.equal(targetView.scope, edge.scope); assert.equal(targetView.detail, edge.detail);
      assert.deepEqual(clone(targetView.questionIds), [edge.question_id]);
      assert.deepEqual(clone(targetView.materialSnapshot), savedMaterial);
      assert.deepEqual(clone(targetView.snapshots[edge.question_id]), clone(from.exposureQuestions[edge.question_id]));
      assert.equal(targetView.at, target.exposures[edge.question_id]);
    }
  }
  // An answer mentioned only by another region must not be marked by this one.
  for (const qid of g.review_question_ids.filter(q => !expected.includes(q))) assert.equal(from.exposures[qid], undefined);
}
function completeContent(c, id, route, p) {
  const g = c.SCIENCE_GUIDES.guides[id], text = body(p).textContent;
  function contains(value, where) { assert.equal(typeof value, 'string', where); assert.ok(text.includes(value), where + ' is visible'); }
  if (route.kind === 'concept') {
    assert.ok(g.concept_review.length > 0);
    for (const concept of g.concept_review) { contains(concept.title, 'concept title'); contains(concept.body, 'concept body'); }
    for (const value of [...g.scope, ...g.recap, ...g.pitfalls]) contains(value, 'concept conditions/summary');
  } else if (route.kind === 'example') {
    const ex = g.examples[route.index];
    for (const key of ['title', 'problem', 'answer', 'transfer']) if (ex[key]) contains(ex[key], 'example ' + key);
    for (const step of ex.steps) { contains(step.title, 'step title'); contains(step.body, 'step body'); }
    for (const value of [...ex.assumptions, ...ex.checks]) contains(value, 'example assumption/check');
  } else {
    contains(g.diagram.title, 'diagram title'); contains(g.diagram.description, 'full diagram fallback');
    for (const node of g.diagram.nodes || []) {
      if (typeof node === 'string') contains(node, 'diagram node');
      else { if (node.label) contains(node.label, 'diagram node label'); if (node.detail) contains(node.detail, 'diagram node detail'); }
    }
  }
}
function crossRoute(c, scope) {
  for (const id of ids) for (const route of routes) {
    const g = c.SCIENCE_GUIDES.guides[id];
    const edge = (g.cross_question_exposures || []).find(e => (!scope || e.scope === scope) && refs(g, route).includes(e.question_id));
    if (edge) return { id, route, edge };
  }
  assert.fail('accepted batch must exercise ' + (scope || 'a cross-lesson') + ' contact');
}
function finishRound(a, id) { assert.ok(a.conceptReview(id, 'understood', a.context(id).round).ok); }

for (const id of ids) {
  test(id + ': original examples stay first and optional practice is not forced', () => {
    const c = runtime(), a = enter(c, id), g = c.SCIENCE_GUIDES.guides[id];
    assert.ok(g); assert.equal(g.source_examples_first, true); assert.equal(g.examples.length, 2);
    assert.equal(a.guideUsesScopedReferences(id), true);
    delete c.SCIENCE_GUIDES.guides[id]; const original = clone(a.examples(id)); c.SCIENCE_GUIDES.guides[id] = g;
    assert.equal(original.length, 2);
    assert.deepEqual(clone(a.examples(id).slice(0, 2)), original);
    assert.deepEqual(clone(a.examples(id).map(e => e.key)), original.map(e => e.key).concat(['guide:0', 'guide:1']));
    for (const route of routes) refs(g, route);
    assert.equal(c.document.querySelector('.physics-question'), null);
    assert.deepEqual(Object.keys(a.context(id).exposures), [], 'entering a lesson never exposes all regions');
    assert.deepEqual(clone(a.context(id).referenceViews), []);
    noAnswers(c, a);
  });

  for (const route of routes) {
    test(id + ' ' + label(route) + ': exact durable contacts precede display; repeat, reopen and reload are safe', async () => {
      const c = runtime(), a = enter(c, id), p = panel(c, a, id, route), pending = deferred(), realFlush = c.Store.flush;
      let flushes = 0;
      c.Store.flush = () => { flushes++; return pending.promise; };
      hidden(p); assert.equal(visibleText(body(p)), '');
      open(c, p); open(c, p); await tick(); hidden(p);
      assert.equal(flushes, 1, 'duplicate open does not start a second concurrent flush');
      assert.equal(visibleText(body(p)), ''); exactContact(c, a, id, route); noAnswers(c, a);
      pending.resolve({ ok: true }); await tick(); shown(p); completeContent(c, id, route, p);
      const savedEvidence = evidence(a);
      for (let repeat = 0; repeat < 2; repeat++) {
        c.advance(1000); close(c, p); hidden(p); open(c, p); await tick(); shown(p);
        assert.deepEqual(evidence(a), savedEvidence, 'same material has one contact history');
      }
      c.Store.flush = realFlush; assert.ok((await c.Store.flush()).ok);
      const savedState = clone(a.state()), recovered = runtime({ mem: c.mem }), next = recovered.SubjectLearning.get('chemistry');
      assert.deepEqual(clone(next.state()), savedState, 'all source/target provenance is restored');
      enter(recovered, id); const reopened = panel(recovered, next, id, route); hidden(reopened);
      open(recovered, reopened); await tick(); shown(reopened); completeContent(recovered, id, route, reopened);
      assert.deepEqual(evidence(next), savedEvidence); noAnswers(recovered, next);
    });

    test(id + ' ' + label(route) + ': transaction, failed, pending and rejected saves fail closed and allow retry', async () => {
      const c = runtime(), a = enter(c, id), p = panel(c, a, id, route);
      for (const failure of ['transaction', 'failed', 'pending', 'rejected']) {
        close(c, p); const before = clone(a.state());
        if (failure === 'transaction') c.failWrites(true);
        else c.Store.flush = async () => {
          if (failure === 'rejected') throw new Error('Injected flush rejection');
          return failure === 'pending' ? { ok: true, pending: true } : { ok: false, reason: 'Injected save failure' };
        };
        open(c, p); await tick(); hidden(p); assert.equal(p.open, false);
        if (failure === 'transaction') assert.deepEqual(clone(a.state()), before, 'failed transaction rolls back every contact');
        c.failWrites(false); c.Store.flush = async () => ({ ok: true });
        open(c, p); await tick(); shown(p); exactContact(c, a, id, route); noAnswers(c, a);
      }
    });
  }

  test(id + ': fixed image can fail or be absent without hiding the complete text fallback', async () => {
    const c = runtime(), a = enter(c, id), g = c.SCIENCE_GUIDES.guides[id], route = { kind: 'diagram' };
    let p = panel(c, a, id, route); open(c, p); await tick(); shown(p);
    const img = body(p).querySelector('img'); assert.ok(img); assert.equal(img.getAttribute('src'), g.diagram.visual.asset);
    const saved = evidence(a); img.dispatchEvent(new c.Event('error')); img.remove();
    completeContent(c, id, route, p); assert.deepEqual(evidence(a), saved);
    const render = c.TeachingDiagrams.render; c.TeachingDiagrams.render = () => null; c.App.rerender();
    p = panel(c, a, id, route); hidden(p); open(c, p); await tick(); shown(p);
    assert.equal(body(p).querySelector('img'), null); completeContent(c, id, route, p);
    assert.deepEqual(evidence(a), saved); c.TeachingDiagrams.render = render; noAnswers(c, a);
  });
}

for (const route of routes) test(label(route) + ': stale navigation, close, source revision, round and question revision never reveal old content', async () => {
  for (const change of ['navigation', 'close', 'guide', 'round', 'question', 'example-position']) {
    // Prefer a declared cross contact in this region to exercise revisions of
    // the target question, without assuming all concept regions have one.
    const c = runtime();
    const crossId = ids.find(id => {
      const g = c.SCIENCE_GUIDES.guides[id], expected = refs(g, route);
      return (g.cross_question_exposures || []).some(edge => expected.includes(edge.question_id));
    });
    const id = crossId || ids.find(id => refs(c.SCIENCE_GUIDES.guides[id], route).length > 0);
    assert.ok(id); const a = enter(c, id), p = panel(c, a, id, route), pending = deferred();
    c.Store.flush = () => pending.promise; open(c, p); await tick(); hidden(p);
    const expected = refs(c.SCIENCE_GUIDES.guides[id], route);
    const cross = (c.SCIENCE_GUIDES.guides[id].cross_question_exposures || []).find(edge => expected.includes(edge.question_id));
    const saved = evidence(a), questionId = cross ? cross.question_id : expected[0];
    if (change === 'navigation') enter(c, ids.find(value => value !== id));
    if (change === 'close') close(c, p);
    if (change === 'guide') c.SCIENCE_GUIDES.guides[id].scope.push('Runtime-only source revision marker');
    if (change === 'round') { finishRound(a, id); assert.ok(a.retry(id, a.context(id).round).ok); }
    if (change === 'question') a.referenceQuestion(id, questionId).answer += ' Runtime-only question revision marker';
    if (change === 'example-position') {
      if (route.kind === 'example') assert.ok(a.setTeaching(id, { example: 0 }, a.context(id).round).ok);
      else c.App.rerender();
    }
    pending.resolve({ ok: true }); await tick(); hidden(p); assert.equal(p.open, false);
    if (change === 'navigation' || change === 'example-position' && route.kind !== 'example') assert.equal(p.isConnected, false);
    for (const [targetId, contact] of Object.entries(saved)) {
      if (change === 'round' && targetId === id) continue;
      assert.deepEqual(evidence(a)[targetId], contact, 'late completion does not rewrite saved snapshots');
    }
    noAnswers(c, a);
  }
});

test('Every guide version keeps old material snapshots and first-contact question versions after re-opening', async () => {
  for (const id of ids) {
    const c = runtime(), a = enter(c, id), route = { kind: 'concept' }, g = c.SCIENCE_GUIDES.guides[id];
    let p = panel(c, a, id, route); open(c, p); await tick(); shown(p);
    const before = evidence(a), oldView = clone(a.context(id).referenceViews[0]);
    // The adapter projects concept text into scope for the existing renderer.
    // Mutate that rendered material while retaining the prior version record.
    g.scope.push('Runtime-only revised concept marker'); c.advance(1000); c.App.rerender();
    p = panel(c, a, id, route); hidden(p); open(c, p); await tick(); shown(p);
    assert.ok(body(p).textContent.includes('Runtime-only revised concept marker'));
    assert.equal(a.context(id).referenceViews.length, 2);
    assert.deepEqual(clone(a.context(id).referenceViews[0]), oldView);
    for (const [targetId, previous] of Object.entries(before)) {
      assert.deepEqual(clone(a.context(targetId).exposures), previous.exposures);
      assert.deepEqual(clone(a.context(targetId).exposureQuestions), previous.exposureQuestions);
      assert.deepEqual(clone(a.context(targetId).referenceViews.slice(0, previous.referenceViews.length)), previous.referenceViews);
    }
    noAnswers(c, a);
  }
});

test('Partial cross-lesson contacts retain their exact scope and never append the target full answer', async () => {
  const catalog = runtime(); let exercised = 0;
  for (const id of ids) for (const route of routes) {
    const base = catalog.SCIENCE_GUIDES.guides[id];
    const partial = (base.cross_question_exposures || []).filter(edge => edge.scope === 'partial-answer' && refs(base, route).includes(edge.question_id));
    if (!partial.length) continue;
    const c = runtime(), a = c.SubjectLearning.get('chemistry');
    for (const edge of partial) a.question(edge.knowledge_id, edge.question_id).answer += ' TARGET_FULL_ANSWER_MUST_NOT_APPEAR_' + edge.question_id;
    enter(c, id); const p = panel(c, a, id, route); open(c, p); await tick(); shown(p);
    for (const edge of partial) {
      assert.ok(!body(p).textContent.includes('TARGET_FULL_ANSWER_MUST_NOT_APPEAR_' + edge.question_id));
      const target = a.state().contexts[edge.knowledge_id];
      assert.ok(target.referenceViews.some(view => view.scope === 'partial-answer' && view.questionIds.includes(edge.question_id)));
      freshReference(c, a, edge.knowledge_id);
      assert.equal(c.LearningEvidence.seen(a.question(edge.knowledge_id, edge.question_id)), true);
    }
    exactContact(c, a, id, route); noAnswers(c, a); exercised++;
  }
  assert.ok(exercised > 0, 'real partial mappings were exercised');
});

test('Existing target answers, old snapshots, drafts, completion and history remain unchanged and recover', async () => {
  const c = runtime(), sample = crossRoute(c, 'partial-answer'), { id, route, edge } = sample;
  const a = c.SubjectLearning.get('chemistry'), target = a.context(edge.knowledge_id), oldTime = '2026-09-01T08:00:00.000Z';
  const previousQuestion = clone(a.question(edge.knowledge_id, edge.question_id)); previousQuestion.answer = 'Historical answer snapshot';
  Object.assign(target, { round: 4, readDone: true, completedAt: oldTime, completionSource: 'SELF_REPORT', dueDate: '2026-12-01', reflection: 'Old target notes', studyDates: ['2026-09-01'], customLegacy: { preserved: true } });
  target.teaching = { stage: 'practice', example: 1, practiceCount: 2, visited: { practice: oldTime }, studyDates: ['2026-09-01'], updatedAt: oldTime };
  target.conceptReview = { value: 'again', at: oldTime, studyDates: ['2026-09-01'], history: [] };
  target.drafts[edge.question_id] = 'Unsubmitted old draft';
  target.responses[edge.question_id] = { value: 'Old written response', at: oldTime, review: 'again', correct: null, snapshot: clone(previousQuestion) };
  target.exposures[edge.question_id] = oldTime; target.exposureQuestions[edge.question_id] = clone(previousQuestion);
  target.history = [{ round: 3, completedAt: oldTime, reflection: 'Archived target round', responses: { old: { value: 'Old archived answer' } } }];
  const before = targetWithoutContact(a, edge.knowledge_id), due = clone(a.due());
  enter(c, id); const p = panel(c, a, id, route); open(c, p); await tick(); shown(p);
  assert.deepEqual(targetWithoutContact(a, edge.knowledge_id), before); assert.deepEqual(clone(a.due()), due);
  assert.equal(target.exposures[edge.question_id], oldTime); assert.deepEqual(clone(target.exposureQuestions[edge.question_id]), previousQuestion);
  assert.equal(target.referenceViews[0].snapshots[edge.question_id].answer, a.question(edge.knowledge_id, edge.question_id).answer);
  assert.equal(a.state().lastLesson, id); noAssessment(c); assert.ok((await c.Store.flush()).ok);
  const recovered = runtime({ mem: c.mem }), next = recovered.SubjectLearning.get('chemistry');
  assert.deepEqual(clone(next.state()), clone(a.state())); noAssessment(recovered);
});

test('Cross contact does not normalize or start a legacy target with missing optional fields', async () => {
  const c = runtime(), { id, route, edge } = crossRoute(c), a = c.SubjectLearning.get('chemistry');
  a.state().contexts[edge.knowledge_id] = { id: edge.knowledge_id, round: 7, completedAt: '2026-08-07', dueDate: '2026-08-20', teaching: { stage: 'practice', example: 1, updatedAt: '2026-08-07' }, responses: { old: { value: 'Old legacy answer' } }, reflection: 'Retain missing optional fields', custom: { untouched: true } };
  const before = clone(a.state().contexts[edge.knowledge_id]); enter(c, id);
  const p = panel(c, a, id, route); open(c, p); await tick(); shown(p);
  assert.deepEqual(targetWithoutContact(a, edge.knowledge_id), before); noAssessment(c);
});

test('Archived-only partial contacts survive both rounds resetting and remain labeled after reload', async () => {
  const c = runtime(), { id, route, edge } = crossRoute(c, 'partial-answer'), a = enter(c, id);
  const p = panel(c, a, id, route); open(c, p); await tick(); shown(p);
  finishRound(a, id); finishRound(a, edge.knowledge_id);
  const sourceArchive = clone(a.context(id)), targetArchive = clone(a.context(edge.knowledge_id));
  delete sourceArchive.history; delete targetArchive.history;
  assert.ok(a.retry(id, 1).ok); assert.ok(a.retry(edge.knowledge_id, 1).ok);
  assert.deepEqual(clone(a.context(id).history[0]), sourceArchive);
  assert.deepEqual(clone(a.context(edge.knowledge_id).history[0]), targetArchive);
  assert.deepEqual(Object.keys(a.context(id).exposures), []); assert.deepEqual(Object.keys(a.context(edge.knowledge_id).exposures), []);
  assert.equal(c.LearningEvidence.seen(a.question(edge.knowledge_id, edge.question_id)), true);
  assert.ok((await c.Store.flush()).ok);
  const recovered = runtime({ mem: c.mem }), next = enter(recovered, edge.knowledge_id);
  assert.ok(next.setTeaching(edge.knowledge_id, { stage: 'practice', practiceCount: 2 }, 2).ok); recovered.App.rerender();
  const q = recovered.document.querySelector('[data-question-id="' + edge.question_id + '"]'); assert.ok(q);
  assert.ok(q.textContent.includes('跨课接触过部分答案依据'));
  assert.ok(recovered.document.getElementById('view').textContent.includes('部分答案接触'));
  assert.deepEqual(clone(next.context(id).history[0]), sourceArchive);
  assert.deepEqual(clone(next.context(edge.knowledge_id).history[0]), targetArchive); noAnswers(recovered, next);
});

test('New target question versions append provenance without replacing first contact or historical snapshots', async () => {
  const c = runtime(), { id, route, edge } = crossRoute(c), a = enter(c, id);
  let p = panel(c, a, id, route); open(c, p); await tick(); shown(p);
  const before = evidence(a), target = a.context(edge.knowledge_id), question = a.question(edge.knowledge_id, edge.question_id);
  question.answer += ' Runtime-only new target answer version'; c.advance(1000); c.App.rerender();
  p = panel(c, a, id, route); open(c, p); await tick(); shown(p);
  assert.deepEqual(clone(target.exposures), before[edge.knowledge_id].exposures);
  assert.deepEqual(clone(target.exposureQuestions), before[edge.knowledge_id].exposureQuestions);
  assert.deepEqual(clone(target.referenceViews.slice(0, before[edge.knowledge_id].referenceViews.length)), before[edge.knowledge_id].referenceViews);
  assert.ok(target.referenceViews.some(view => view.snapshots[edge.question_id] && view.snapshots[edge.question_id].answer === question.answer));
  noAnswers(c, a);
});

test('Every fixed registry rejects caller URLs, wrong source and mismatched course IDs', () => {
  const c = runtime();
  for (const id of ids) {
    const v = clone(c.SCIENCE_GUIDES.guides[id].diagram.visual), rendered = c.TeachingDiagrams.render(v);
    assert.ok(rendered); assert.equal(rendered.querySelector('img').getAttribute('src'), v.asset);
    for (const key of ['asset', 'source', 'knowledge_id']) assert.equal(c.TeachingDiagrams.render({ ...v, [key]: 'https://example.invalid/injected.svg' }), null);
    assert.equal(c.TeachingDiagrams.render({ ...v, knowledge_id: ids.find(other => other !== id) }), null);
  }
});

test('Missing and malformed region declarations fail atomically for concepts, each example and diagrams', async () => {
  const cases = [
    ['missing concept map', g => { delete g.concept_review_question_ids; }],
    ['missing example map', g => { delete g.example_review_question_ids; }],
    ['missing diagram map', g => { delete g.diagram.review_question_ids; }],
    ['unknown concept question', g => { g.concept_review_question_ids.push('CHEM-ORGC-9999-APPLY-1'); }],
    ['invalid example row', g => { g.example_review_question_ids[1] = null; }],
    ['invalid diagram row', g => { g.diagram.review_question_ids = null; }]
  ];
  for (const [name, mutate] of cases) for (const route of routes) {
    const c = runtime(), id = ids[0]; mutate(c.SCIENCE_GUIDES.guides[id]);
    const a = enter(c, id), p = panel(c, a, id, route), before = clone(a.state());
    open(c, p); await tick(); hidden(p); assert.equal(p.open, false, name);
    assert.deepEqual(clone(a.state()), before, name + ': no partial contact'); noAnswers(c, a);
  }
});

test('Local-only concept mappings do not manufacture cross-lesson exposure from topic overlap', async () => {
  const catalog = runtime(), localOnlyIds = ids.filter(id => {
    const g = catalog.SCIENCE_GUIDES.guides[id], expected = refs(g, { kind: 'concept' });
    return !(g.cross_question_exposures || []).some(edge => expected.includes(edge.question_id));
  });
  assert.ok(localOnlyIds.length > 0, 'batch includes concepts with no cross-lesson contacts');
  for (const id of localOnlyIds) {
    const c = runtime(), a = enter(c, id), p = panel(c, a, id, { kind: 'concept' });
    const beforeIds = Object.keys(a.state().contexts); open(c, p); await tick(); shown(p);
    const expected = refs(c.SCIENCE_GUIDES.guides[id], { kind: 'concept' });
    assert.deepEqual(Object.keys(a.context(id).exposures).sort(), expected);
    assert.deepEqual(Object.keys(a.state().contexts), beforeIds);
    assert.equal(a.context(id).referenceViews.length, 1);
    assert.deepEqual(sorted(clone(a.context(id).referenceViews[0].questionIds)), expected); noAnswers(c, a);
  }
});

test('0031 oxidation and candidate partial contacts belong only to its synthesis example', async () => {
  const id = 'CHEM-ORGC-0031', oxidation = 'CHEM-ORGC-0015-APPLY-1', enumeration = 'CHEM-ORGC-0032-APPLY-1';
  for (const index of [0, 1]) {
    const c = runtime(), a = enter(c, id), route = { kind: 'example', index };
    for (const qid of [oxidation, enumeration]) a.referenceQuestion(id, qid).answer += ' CROSS_FULL_ANSWER_' + qid;
    const p = panel(c, a, id, route); open(c, p); await tick(); shown(p); exactContact(c, a, id, route);
    assert.deepEqual(Object.keys(a.context(id).exposures).sort(), sorted(index ? [own(id, 2)] : [own(id, 1), oxidation, enumeration]));
    assert.ok(!body(p).textContent.includes('CROSS_FULL_ANSWER_'));
    noAnswers(c, a);
  }
});

test('Complete rendered examples include repeated enumeration, one-extraction answer and named ester candidate', async () => {
  for (const [id, index, required, token] of [
    ['CHEM-ORGC-0032', 1, 'CHEM-ORGC-0032-APPLY-1', '乙酸乙酯、丙酸甲酯'],
    ['CHEM-EXPT-0017', 1, 'CHEM-EXPT-0017-APPLY-1', '2.4 mmol'],
    ['CHEM-EXPT-0019', 0, 'CHEM-ORGC-0032-APPLY-1', '乙酸乙酯']
  ]) {
    const c = runtime(), a = enter(c, id), route = { kind: 'example', index };
    const p = panel(c, a, id, route); open(c, p); await tick(); shown(p); exactContact(c, a, id, route);
    assert.ok(body(p).textContent.includes(token));
    assert.ok(a.context(id).exposures[required], 'visible answer belongs in this region');
    noAnswers(c, a);
  }
});

test('Same-lesson expanded maps record both full current references appended by the renderer', async () => {
  for (const id of ['CHEM-ORGC-0032', 'CHEM-EXPT-0017']) {
    const c = runtime(), a = enter(c, id), route = { kind: 'example', index: 1 };
    for (const n of [1, 2]) a.question(id, own(id, n)).answer += ' OWN_CURRENT_REFERENCE_' + n;
    const p = panel(c, a, id, route); open(c, p); await tick(); shown(p); exactContact(c, a, id, route);
    for (const n of [1, 2]) assert.ok(body(p).textContent.includes('OWN_CURRENT_REFERENCE_' + n));
    noAnswers(c, a);
  }
});

test('Prior accepted and functional scoped-reference selection is retained without whole-guide fallback', () => {
  const c = runtime(), a = c.SubjectLearning.get('chemistry');
  const oldIds = ['0013','0014','0015','0016','0017','0018','0019','0020','0002','0006','0007','0008','0009','0010','0011','0012','0023','0024','0025','0026','0021','0027','0028'];
  for (const suffix of oldIds) {
    const id = 'CHEM-ORGC-' + suffix, g = c.SCIENCE_GUIDES.guides[id];
    assert.equal(a.guideUsesScopedReferences(id), true);
    assert.deepEqual(clone(a.guideRegionQuestions(id, 'concept')), clone(g.concept_review_question_ids));
    assert.deepEqual(clone(a.guideRegionQuestions(id, 'diagram')), clone(g.diagram.review_question_ids));
  }
});

test('New five lessons preserve self-report completion, optional practice and weakness as separate states', () => {
  for (const id of ids) {
    const c = runtime(), a = enter(c, id), target = a.context(id);
    assert.equal(c.Subjects.progress('chemistry', id, 'courses'), 'started');
    assert.ok(a.setTeaching(id, { stage: 'practice' }, target.round).ok);
    assert.equal(target.completedAt, '');
    assert.ok(a.conceptReview(id, 'understood', target.round).ok);
    assert.equal(c.Subjects.progress('chemistry', id, 'courses'), 'done');
    assert.ok(a.conceptReview(id, 'again', target.round).ok);
    assert.equal(c.Subjects.progress('chemistry', id, 'courses'), 'weak');
    noAnswers(c, a);
  }
});

(async () => {
  let failed = 0;
  for (const { name, run } of tests) {
    try { await run(); console.log('PASS ' + name); }
    catch (error) { failed++; console.error('FAIL ' + name + '\n' + error.stack); }
  }
  console.log(`${tests.length - failed}/${tests.length} passed (controlled DOM; not browser/real-device QA)`);
  process.exitCode = failed ? 1 : 0;
})();
