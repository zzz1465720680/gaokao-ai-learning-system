/* Four physics foundation guides with explicitly declared same-subject contacts, using actual app scripts in linkedom.
 * Controlled localStorage/flush harness; no real-browser or native IndexedDB claim.
 * Run after this batch's guide build and reviewed region matrix are available:
 * NODE_PATH=/tmp/gaokao-test-deps/node_modules node tools/tests/physics-kinematics-runtime.cjs
 */
const assert = require('node:assert/strict');
const { runtime, clone, open, body, tick, deferred } = require('./recovery-dom-runtime.cjs');
const reviewed = require('../../docs/reviews/physics-kinematics-four-20261005/region-matrix.json');
const ids = ['PHY-BASE-0005', 'PHY-MECH-0001', 'PHY-MECH-0002', 'PHY-MECH-0003'];
const routes = [{ kind: 'concept' }, { kind: 'example', index: 0 }, { kind: 'example', index: 1 }, { kind: 'diagram' }];
const tests = [], test = (name, run) => tests.push({ name, run });
const sorted = values => [...new Set(values)].sort();
const label = route => route.kind + (route.kind === 'example' ? '-' + (route.index + 1) : '');
const source = (id, route) => route.kind === 'example' ? 'example:guide:' + route.index : 'guide-' + route.kind + ':' + id;
function enter(c, id) { c.LearningUI.openCourse('physics', id); return c.SubjectLearning.get('physics'); }
function refs(g, route) {
  const row = route.kind === 'concept' ? g.concept_review_question_ids : route.kind === 'diagram' ? g.diagram.review_question_ids : g.example_review_question_ids[route.index];
  assert.ok(Array.isArray(row), 'explicit region declaration: ' + label(route));
  return sorted(clone(row));
}
function panel(c, a, id, route) {
  let found;
  if (route.kind === 'example') {
    const index = a.examples(id).findIndex(entry => entry.key === 'guide:' + route.index);
    assert.ok(index >= 0, 'guide example exists');
    if (a.context(id).teaching.example !== index) { assert.ok(a.setTeaching(id, { example: index }, a.context(id).round).ok); c.App.rerender(); }
    found = c.document.querySelector('.science-reused-example > details');
  } else {
    const heading = route.kind === 'concept' ? '展开深讲概念与条件' : '展开图解与完整文字说明';
    found = [...c.document.querySelectorAll('details')].find(p => p.firstElementChild.textContent.startsWith(heading));
  }
  assert.ok(found, id + ' guarded ' + label(route)); return found;
}
function hidden(p) {
  assert.ok(body(p)); assert.equal(body(p).hidden, true);
  assert.equal(body(p).getAttribute('aria-hidden'), 'true'); assert.equal(body(p).style.display, 'none');
}
function shown(p) { assert.equal(body(p).hidden, false); assert.equal(body(p).getAttribute('aria-hidden'), null); assert.equal(p.open, true); }
function close(c, p) { p.open = false; p.dispatchEvent(new c.Event('toggle')); }
function visibleText(node) {
  if (node.nodeType === 3) return node.textContent;
  if (node.nodeType !== 1 || node.hidden || node.style && node.style.display === 'none') return '';
  if (node.tagName === 'DETAILS' && !node.open) return visibleText(node.firstElementChild);
  return [...node.childNodes].map(visibleText).join('');
}
function noAssessment(c) {
  assert.equal(c.Store.get().question_attempts.length, 0, 'reading does not submit assessment attempts');
  assert.deepEqual(Object.keys(c.Store.get().masteryEvidence), [], 'reading does not invent mastery');
}
function noAnswers(c, a) {
  noAssessment(c);
  for (const context of Object.values(a.state().contexts)) assert.deepEqual(Object.keys(context.responses || {}), [], 'reading never submits an answer');
}
function evidence(a, id) { const ctx = a.context(id); return clone({ exposures: ctx.exposures, exposureQuestions: ctx.exposureQuestions, referenceViews: ctx.referenceViews }); }
function exactContact(c, a, id, route) {
  const g = c.SCIENCE_GUIDES.guides[id], expected = refs(g, route), ctx = a.context(id);
  assert.deepEqual(Object.keys(ctx.exposures).sort(), expected, 'only this region exposes answers');
  assert.deepEqual(Object.keys(ctx.exposureQuestions).sort(), expected);
  assert.equal(ctx.readDone, false); assert.equal(ctx.completedAt, ''); assert.equal(ctx.conceptReview, null);
  assert.equal(ctx.referenceViews.length, 1, 'empty regions still retain their material view');
  const view = ctx.referenceViews[0]; assert.equal(view.source, source(id, route));
  assert.deepEqual(sorted(clone(view.questionIds)), expected);
  const material = route.kind === 'example' ? clone(a.examples(id).find(e => e.key === 'guide:' + route.index)) :
    { region: route.kind, material: clone(route.kind === 'diagram' ? g.diagram : { scope: g.scope, recap: g.recap, pitfalls: g.pitfalls, concept_review: g.concept_review }) };
  assert.deepEqual(clone(view.materialSnapshot), material);
  const declarations = g.cross_question_exposures || [], used = declarations.filter(edge => expected.includes(edge.question_id));
  assert.deepEqual(sorted((view.crossQuestionExposures || []).map(edge => edge.question_id)), sorted(used.map(edge => edge.question_id)));
  assert.deepEqual(Object.keys(a.state().contexts).sort(), sorted([id, ...used.map(edge => edge.knowledge_id)]), 'only declared target lessons may receive contacts');
  for (const edge of used) {
    const target = a.state().contexts[edge.knowledge_id];
    assert.equal(target.referenceOnly, true); assert.equal(c.Subjects.progress('physics', edge.knowledge_id, 'courses'), 'new');
    assert.equal(target.round, 1); assert.equal(target.readDone, false); assert.equal(target.completedAt, ''); assert.equal(target.dueDate, ''); assert.equal(target.conceptReview, null);
    assert.equal(target.startedAt, undefined); assert.equal(target.teaching.updatedAt, undefined);
    for (const key of ['studyDates', 'history']) assert.deepEqual(clone(target[key]), []);
    for (const key of ['responses', 'drafts']) assert.deepEqual(clone(target[key]), {});
    assert.deepEqual(clone(target.teaching.studyDates), []); assert.deepEqual(clone(target.teaching.visited), {});
    assert.deepEqual(Object.keys(target.exposures), [edge.question_id]); assert.equal(target.referenceViews.length, 1);
    const targetView = target.referenceViews[0];
    assert.equal(targetView.source, 'cross-lesson:' + id + ':' + source(id, route));
    assert.equal(targetView.sourceLesson, id); assert.equal(targetView.sourceRound, ctx.round); assert.equal(targetView.scope, edge.scope); assert.equal(targetView.detail, edge.detail);
    assert.deepEqual(clone(targetView.questionIds), [edge.question_id]); assert.deepEqual(clone(targetView.materialSnapshot), material);
    assert.deepEqual(clone(targetView.snapshots[edge.question_id]), clone(ctx.exposureQuestions[edge.question_id]));
    assert.deepEqual(clone(view.crossQuestionExposures.find(value => value.question_id === edge.question_id)), { ...clone(edge), sourceLesson: id, sourceRound: ctx.round, source: source(id, route) });
  }
  for (const qid of expected) {
    const snapshot = clone(c.LearningEvidence.exposureSnapshot(a.referenceQuestion(id, qid)));
    assert.deepEqual(clone(ctx.exposureQuestions[qid]), snapshot); assert.deepEqual(clone(view.snapshots[qid]), snapshot);
  }
  for (const qid of a.questionIds(id)) assert.equal(c.LearningEvidence.seen(a.question(id, qid)), expected.includes(qid), 'unread region stays fresh: ' + qid);
}
function completeContent(c, id, route, p) {
  const g = c.SCIENCE_GUIDES.guides[id], text = visibleText(body(p));
  function contains(value) { assert.equal(typeof value, 'string'); assert.ok(text.includes(value), 'shown content: ' + value.slice(0, 90)); }
  if (route.kind === 'concept') for (const value of [...g.scope, ...g.recap, ...g.pitfalls]) contains(value);
  else if (route.kind === 'example') {
    const ex = g.examples[route.index];
    for (const key of ['title', 'problem', 'answer', 'transfer']) if (ex[key]) contains(ex[key]);
    for (const step of ex.steps) { contains(step.title); contains(step.body); }
  } else {
    // Accessible diagram fallback remains visible without loading the SVG asset.
    contains(g.diagram.title); contains(g.diagram.description);
    for (const node of g.diagram.nodes || []) {
      if (typeof node === 'string') contains(node);
      else { if (node.label) contains(node.label); if (node.detail) contains(node.detail); }
    }
  }
}
function paper(c, a, id) {
  const input = { subject: 'physics', title: 'Runtime-only ' + id, year: 2026, kind: 'original', source: 'Controlled runtime test', minutes: 5, total: 2,
    questions: a.questionIds(id).map(qid => ({ ...clone(a.question(id, qid)), type: 'open', points: 1 })) };
  const imported = c.Papers.import(input); assert.ok(imported.ok, imported.reason); return imported.paper;
}

for (const id of ids) {
  test(id + ': source examples, original training text and index zero stay intact', () => {
    const c = runtime(), a = enter(c, id), g = c.SCIENCE_GUIDES.guides[id], card = c.Subjects.card('physics', id);
    assert.ok(g); assert.equal(g.source_examples_first, true); assert.equal(g.examples.length, 2);
    assert.equal(a.guideUsesScopedReferences(id), true);
    assert.deepEqual(clone((g.cross_question_exposures || []).map(edge => [edge.question_id, edge.knowledge_id, edge.scope])), reviewed[id].cross);
    assert.equal(g.examples[0].problem, card.examples[0].zh); assert.equal(g.examples[0].answer, card.examples[0].analysis);
    assert.equal(g.examples[1].problem, card.trainItems[0]); assert.equal(g.examples[1].answer, card.trainItems[1]);
    delete c.SCIENCE_GUIDES.guides[id]; const original = clone(a.examples(id)); c.SCIENCE_GUIDES.guides[id] = g;
    assert.equal(original.length, 1); assert.deepEqual(clone(a.examples(id).slice(0, original.length)), original);
    assert.deepEqual(clone(a.examples(id).map(e => e.key)), ['source:0', 'guide:0', 'guide:1']);
    assert.equal(a.context(id).teaching.example, 0); assert.equal(c.document.querySelector('.physics-question'), null);
    assert.deepEqual(clone(a.context(id).exposures), {}); assert.deepEqual(clone(a.context(id).referenceViews), []);
    noAnswers(c, a);
  });
  for (const route of routes) test(id + ' ' + label(route) + ': saves exact contacts before showing, deduplicates and restores after reload', async () => {
    const c = runtime(), a = enter(c, id), p = panel(c, a, id, route), pending = deferred(), realFlush = c.Store.flush;
    let flushes = 0; c.Store.flush = () => { flushes++; return pending.promise; };
    hidden(p); assert.equal(visibleText(body(p)), ''); open(c, p); open(c, p); await tick();
    hidden(p); assert.equal(visibleText(body(p)), ''); assert.equal(flushes, 1, 'one concurrent save');
    exactContact(c, a, id, route); noAnswers(c, a);
    pending.resolve({ ok: true }); await tick(); shown(p); completeContent(c, id, route, p);
    const savedEvidence = evidence(a, id);
    for (let repeat = 0; repeat < 2; repeat++) {
      c.advance(1000); close(c, p); hidden(p); open(c, p); await tick(); shown(p);
      assert.deepEqual(evidence(a, id), savedEvidence, 'same material creates no duplicate contact');
    }
    c.Store.flush = realFlush; assert.ok((await c.Store.flush()).ok);
    const saved = clone(a.state()), recovered = runtime({ mem: c.mem }), next = recovered.SubjectLearning.get('physics');
    assert.deepEqual(clone(next.state()), saved);
    enter(recovered, id); const reopened = panel(recovered, next, id, route); hidden(reopened);
    open(recovered, reopened); await tick(); shown(reopened); completeContent(recovered, id, route, reopened);
    assert.deepEqual(evidence(next, id), savedEvidence); noAnswers(recovered, next);
  });
  test(id + ': training demonstration removes practice freshness but preserves unseen check independence', async () => {
    for (const startBeforeReading of [false, true]) {
      const c = runtime(), a = enter(c, id), practice = id + '-practice', check = id + '-check', p = paper(c, a, id);
      for (const qid of [practice, check]) assert.equal(c.LearningEvidence.seen(a.question(id, qid)), false);
      let run = startBeforeReading ? c.Papers.start(p.id).attempt : null;
      if (run) { assert.equal(run.fresh[practice], true); assert.equal(run.fresh[check], true); }
      const guide = panel(c, a, id, routes[2]); open(c, guide); await tick(); shown(guide);
      assert.equal(c.LearningEvidence.seen(a.question(id, practice), run && run.id), true);
      assert.equal(c.LearningEvidence.seen(a.question(id, check), run && run.id), false);
      if (!run) { run = c.Papers.start(p.id).attempt; assert.equal(run.fresh[practice], false); assert.equal(run.fresh[check], true); }
      run.drafts[practice] = 'Runtime written practice'; run.drafts[check] = 'Runtime written check';
      assert.ok(c.Papers.submit(run.id).ok); assert.equal(run.responses[practice].independent, false); assert.equal(run.responses[check].independent, true);
      assert.equal(run.responses[practice].correct, null); assert.equal(run.responses[check].correct, null); noAssessment(c);
    }
  });
}

for (const route of routes) {
  test(label(route) + ': failed transaction rolls back; failed, pending and rejected flushes never reveal answers', async () => {
    for (const failure of ['transaction', 'failed', 'pending', 'rejected']) {
      const c = runtime(), id = ids[0], a = enter(c, id), p = panel(c, a, id, route), before = clone(a.state());
      if (failure === 'transaction') c.failWrites(true);
      else c.Store.flush = async () => { if (failure === 'rejected') throw new Error('Injected flush rejection'); return failure === 'pending' ? { ok: true, pending: true } : { ok: false, reason: 'Injected save failure' }; };
      open(c, p); await tick(); hidden(p); assert.equal(p.open, false); assert.equal(visibleText(body(p)), '');
      if (failure === 'transaction') assert.deepEqual(clone(a.state()), before, 'transaction failure rolls back every field');
      else exactContact(c, a, id, route); // Conservative pending contacts remain; existing flush contract does not roll them back.
      noAnswers(c, a); c.failWrites(false); c.Store.flush = async () => ({ ok: true });
      open(c, p); await tick(); shown(p); exactContact(c, a, id, route); noAnswers(c, a);
    }
  });
  test(label(route) + ': close, navigation, source/question revision, round and position changes block stale reveal', async () => {
    for (const change of ['close', 'navigation', 'guide', 'question', 'round', 'position']) {
      const c = runtime(), id = ids[0], a = enter(c, id), p = panel(c, a, id, route), pending = deferred();
      c.Store.flush = () => pending.promise; open(c, p); await tick(); hidden(p);
      const expected = refs(c.SCIENCE_GUIDES.guides[id], route), qid = expected[0];
      if (change === 'question' && !qid) { pending.resolve({ ok: true }); await tick(); shown(p); continue; }
      if (change === 'close') close(c, p);
      if (change === 'navigation') enter(c, ids[1]);
      if (change === 'guide') c.SCIENCE_GUIDES.guides[id].scope.push('Runtime-only content revision');
      if (change === 'question') a.referenceQuestion(id, qid).answer += ' Runtime-only revised answer';
      if (change === 'round') { assert.ok(a.conceptReview(id, 'understood', 1).ok); assert.ok(a.retry(id, 1).ok); }
      if (change === 'position') { assert.ok(a.setTeaching(id, route.kind === 'example' ? { example: 0 } : { stage: 'practice' }, a.context(id).round).ok); c.App.rerender(); }
      pending.resolve({ ok: true }); await tick(); hidden(p); assert.equal(p.open, false); noAnswers(c, a);
    }
  });
}

test('Old rounds, answers, drafts, source index and unknown legacy fields survive guide addition and every region', async () => {
  for (const id of ids) {
    const old = runtime(), previous = old.SubjectLearning.get('physics'); delete old.SCIENCE_GUIDES.guides[id];
    const ctx = previous.context(id), practice = id + '-practice', check = id + '-check';
    ctx.round = 3; ctx.history = [{ round: 2, reflection: 'Archived notes', responses: { old: { value: 'Prior answer' } } }];
    ctx.reflection = 'Current reflection'; ctx.legacyPrivateField = { preserve: true };
    assert.ok(previous.submit(id, practice, 'Original written answer', 3).ok); assert.ok(previous.setDraft(id, check, 'Unsubmitted check draft', 3).ok);
    assert.ok(previous.setTeaching(id, { example: 0 }, 3).ok);
    const saved = clone(previous.context(id)), oldExample = clone(previous.examples(id)[0]); assert.ok((await old.Store.flush()).ok);
    const c = runtime({ mem: old.mem }), a = enter(c, id); assert.deepEqual(clone(a.context(id)), saved); assert.deepEqual(clone(a.examples(id)[0]), oldExample);
    for (const route of routes) { const p = panel(c, a, id, route); open(c, p); await tick(); shown(p); }
    for (const key of ['round', 'history', 'reflection', 'responses', 'drafts', 'legacyPrivateField']) assert.deepEqual(clone(a.context(id)[key]), saved[key], key);
    assert.ok(a.setTeaching(id, { stage: 'practice', practiceCount: 2 }, 3).ok); c.App.rerender();
    assert.equal(c.document.querySelectorAll('.physics-question').length, 2);
    assert.ok(c.document.getElementById('view').textContent.includes('Original written answer'));
    assert.ok((await c.Store.flush()).ok); const restored = runtime({ mem: c.mem }).SubjectLearning.get('physics').context(id);
    assert.deepEqual(clone(restored), clone(a.context(id))); noAssessment(c);
  }
});

test('Missing, malformed, duplicate, sparse, foreign and inconsistent declarations fail atomically', async () => {
  const cases = [
    ['missing aggregate', g => { delete g.review_question_ids; }],
    ['missing concept', g => { delete g.concept_review_question_ids; }],
    ['missing examples', g => { delete g.example_review_question_ids; }],
    ['missing diagram', g => { delete g.diagram.review_question_ids; }],
    ['null concept', g => { g.concept_review_question_ids = null; }],
    ['null example row', g => { g.example_review_question_ids[1] = null; }],
    ['null diagram row', g => { g.diagram.review_question_ids = null; }],
    ['unknown ID', g => { g.concept_review_question_ids.push('PHY-BASE-9999-practice'); }],
    ['foreign lesson', g => { g.example_review_question_ids[0].push(ids[1] + '-practice'); }],
    ['duplicate row', g => { g.example_review_question_ids[1].push(g.example_review_question_ids[1][0]); }],
    ['duplicate aggregate', g => { g.review_question_ids.push(g.review_question_ids[0]); }],
    ['sparse row', g => { g.example_review_question_ids[1] = new Array(1); }],
    ['sparse matrix', g => { delete g.example_review_question_ids[0]; }],
    ['undeclared auto match', g => { g.example_review_question_ids[1] = []; }],
    ['malformed cross declaration', g => { g.cross_question_exposures = {}; }],
    ['undeclared foreign-subject answer', g => { g.concept_review_question_ids.push('Q-MATH-MODEL-0004-TR-01'); }]
  ];
  for (const [name, mutate] of cases) for (const route of routes) {
    const c = runtime(), id = ids[0]; mutate(c.SCIENCE_GUIDES.guides[id]);
    const a = enter(c, id), p = panel(c, a, id, route), before = clone(a.state());
    open(c, p); await tick(); hidden(p); assert.equal(p.open, false, name);
    assert.deepEqual(clone(a.state()), before, name + ': no partial contact'); noAnswers(c, a);
  }
});

test('Declared partial-answer contacts preserve existing target work, positions and history across reload', async () => {
  for (const id of ids.filter(kid => reviewed[kid].cross.length)) for (const route of routes) {
    const c = runtime(), a = enter(c, id), g = c.SCIENCE_GUIDES.guides[id], edge = g.cross_question_exposures[0], target = a.context(edge.knowledge_id);
    target.round = 4; target.readDone = true; target.completedAt = '2026-09-20T08:00:00.000Z'; target.dueDate = '2026-10-20';
    target.responses.saved = { value: 'Prior target answer', correct: null, snapshot: { answer: 'Prior reference version' } };
    target.drafts.saved = 'Target draft'; target.reflection = 'Target notes';
    target.history = [{ round: 3, reflection: 'Archived target notes', responses: { old: { value: 'Archived answer' } } }];
    target.teaching.stage = 'practice'; target.teaching.example = 0; target.teaching.practiceCount = 2;
    target.teaching.visited = { practice: '2026-09-20T08:00:00.000Z' }; target.teaching.updatedAt = '2026-09-20T08:00:00.000Z';
    target.legacyUnknownField = 'Preserve target metadata';
    const before = clone(target), p = panel(c, a, id, route); open(c, p); await tick(); shown(p);
    const used = refs(g, route).includes(edge.question_id);
    if (!used) assert.deepEqual(clone(a.context(edge.knowledge_id)), before, 'a region without this answer never touches its target');
    else {
      const after = clone(a.context(edge.knowledge_id));
      for (const key of ['exposures', 'exposureQuestions', 'referenceViews']) { delete before[key]; delete after[key]; }
      assert.deepEqual(after, before, 'only target contact provenance may change');
      assert.equal(a.context(edge.knowledge_id).referenceViews[0].scope, edge.scope);
      assert.equal(a.context(edge.knowledge_id).referenceOnly, undefined, 'existing learning context is not rewritten as a fresh reference shell');
    }
    assert.ok((await c.Store.flush()).ok); const recovered = runtime({ mem: c.mem }).SubjectLearning.get('physics');
    assert.deepEqual(clone(recovered.state()), clone(a.state())); noAssessment(c);
  }
});

test('Foreign, missing, malformed and undeclared cross-course edges fail closed for every source region', async () => {
  const changes = [
    g => { delete g.cross_question_exposures; },
    g => { g.cross_question_exposures[0].scope = 'invented-strength'; },
    g => { g.cross_question_exposures[0].detail = ''; },
    g => { g.cross_question_exposures[0].knowledge_id = 'PHY-BASE-0004'; },
    g => { g.cross_question_exposures[0].knowledge_id = 'PHY-BASE-0001'; },
    g => { g.cross_question_exposures[0].question_id = 'PHY-EM-0020-missing'; },
    g => { g.cross_question_exposures.push(clone(g.cross_question_exposures[0])); },
    g => { g.cross_question_exposures[0] = { question_id: 'Q-MATH-MODEL-0004-TR-01', knowledge_id: 'MATH-MODEL-0004', scope: 'partial-answer', detail: 'Foreign-subject injection' }; }
  ];
  for (const mutate of changes) for (const route of routes) {
    const c = runtime(), id = ids.find(kid => reviewed[kid].cross.length); mutate(c.SCIENCE_GUIDES.guides[id]);
    const a = enter(c, id), p = panel(c, a, id, route), before = clone(a.state());
    open(c, p); await tick(); hidden(p); assert.equal(p.open, false);
    assert.deepEqual(clone(a.state()), before, 'no source or target receives partial contact'); noAnswers(c, a);
  }
});

test('A changed cross-target answer blocks pending stale content without starting its lesson', async () => {
  for (const id of ids.filter(kid => reviewed[kid].cross.length)) for (const route of routes) {
    const c = runtime(), g = c.SCIENCE_GUIDES.guides[id], edge = g.cross_question_exposures[0];
    if (!refs(g, route).includes(edge.question_id)) continue;
    const a = enter(c, id), p = panel(c, a, id, route), pending = deferred();
    c.Store.flush = () => pending.promise; open(c, p); await tick(); hidden(p);
    a.referenceQuestion(id, edge.question_id).answer += ' Runtime-only target revision';
    pending.resolve({ ok: true }); await tick(); hidden(p); assert.equal(p.open, false);
    assert.equal(c.Subjects.progress('physics', edge.knowledge_id, 'courses'), 'new'); noAnswers(c, a);
  }
});

test('Independent reviewed matrix matches all four rendered regions without undeclared answer IDs', () => {
  assert.deepEqual(Object.keys(reviewed).sort(), ids.slice().sort());
  const c = runtime(), a = c.SubjectLearning.get('physics');
  for (const id of ids) {
    const g = c.SCIENCE_GUIDES.guides[id]; assert.equal(reviewed[id].regions.length, 4);
    for (let i = 0; i < routes.length; i++) assert.deepEqual(refs(g, routes[i]), sorted(reviewed[id].regions[i]), id + ' ' + label(routes[i]));
    assert.deepEqual(sorted(clone(g.review_question_ids)), sorted(reviewed[id].regions.flat()));
    assert.deepEqual(clone((g.cross_question_exposures || []).map(edge => [edge.question_id, edge.knowledge_id, edge.scope])), reviewed[id].cross);
    assert.ok(refs(g, routes[2]).includes(id + '-practice'), 'training demonstration exposes original practice and any separately declared genuine contact');
    for (const entry of a.examples(id).filter(e => e.kind === 'guide')) assert.deepEqual(sorted(clone(entry.questionIds)), sorted(clone(g.example_review_question_ids[Number(entry.key.split(':')[1])])));
  }
});

test('Physics scope stays limited to the twelve accepted lessons and does not enable cross-subject references', () => {
  const c = runtime(), a = c.SubjectLearning.get('physics'), id = 'PHY-MECH-0009';
  c.SCIENCE_GUIDES.guides[id] = { ...clone(c.SCIENCE_GUIDES.guides[ids[0]]), subject: 'physics' };
  const edge = { question_id: 'PHY-EM-0020-check', knowledge_id: 'PHY-EM-0020', scope: 'partial-answer', detail: 'Runtime-only unapproved declaration' };
  c.SCIENCE_GUIDES.guides[id].cross_question_exposures = [edge];
  assert.equal(a.guideUsesScopedReferences(id), false); assert.equal(a.referenceQuestion(id, edge.question_id), null);
  assert.equal(a.exposeGuide(id, a.context(id).round).ok, false);
  assert.equal(a.referenceQuestion(ids[0], id + '-practice'), null);
  for (const sid of ['math', 'chemistry', 'biology']) for (const kid of ids) assert.equal(c.SubjectLearning.get(sid).guideUsesScopedReferences(kid), false);
});

test('Existing representative math and chemistry scoped reference contracts still work', () => {
  const c = runtime();
  for (const [sid, id] of [['math', 'MATH-MODEL-0004'], ['chemistry', 'CHEM-ORGC-0031']]) {
    const a = c.SubjectLearning.get(sid), g = c.SCIENCE_GUIDES.guides[id];
    assert.equal(a.guideUsesScopedReferences(id), true); assert.ok(a.exposeGuideRegion(id, 'concept', a.context(id).round).ok);
    assert.deepEqual(Object.keys(a.context(id).exposures).sort(), sorted(clone(g.concept_review_question_ids))); noAssessment(c);
  }
});

test('Fixed staged physics figures reject unknown keys, sources and solution previews without evidence', () => {
  const c = runtime(), before = clone(c.Store.get()), data = c.PHYSICS_KINEMATICS_FIGURES;
  for (const item of data.examples) {
    const ex = {problem:item.problem}, node=c.PhysicsKinematicsDiagrams.preview(ex);
    if(item.given){assert.ok(node);assert.equal(node.getAttribute('data-physics-stage'),'given');assert.equal(node.querySelector('img').getAttribute('src'),data.figures[item.given].asset);}
    else assert.equal(node,null);
    assert.equal(c.PhysicsKinematicsDiagrams.preview({problem:item.problem+' changed'}),null);
    if(item.solution){const v={kind:'physics-kinematics',source:'fixed-physics-kinematics',key:item.solution};assert.ok(c.TeachingDiagrams.render(v));assert.equal(c.TeachingDiagrams.render({...v,source:'unapproved'}),null);}
  }
  for(const item of data.questions){const q=c.PHYSICS_CONTENT.questions[item.question_id],node=c.PhysicsKinematicsDiagrams.question(q);assert.equal(!!node,!!item.given);if(node)assert.equal(node.getAttribute('data-physics-stage'),'given');assert.equal(c.PhysicsKinematicsDiagrams.question({...q,prompt:q.prompt+' changed'}),null);}
  for(const key of ['__proto__','constructor','unknown','https://bad.invalid/test.svg'])assert.equal(c.TeachingDiagrams.render({kind:'physics-kinematics',source:'fixed-physics-kinematics',key}),null);
  const known=data.examples.find(x=>x.given), figure=data.figures[known.given];figure.stage='solution';assert.equal(c.PhysicsKinematicsDiagrams.preview({problem:known.problem}),null);figure.stage='given';
  const asset=figure.asset;figure.asset='https://bad.invalid/image.svg';assert.equal(c.PhysicsKinematicsDiagrams.preview({problem:known.problem}),null);figure.asset=asset;
  assert.deepEqual(clone(c.Store.get()),before);
});

test('Full diagram text survives a rejected visual or simulated image failure after the same save gate', async () => {
  for (const id of ids) for (const failure of ['rejected-visual', 'image-error']) {
    const c = runtime(); if (failure === 'rejected-visual') c.TeachingDiagrams.render = () => null;
    const a = enter(c, id), p = panel(c, a, id, routes[3]); hidden(p); open(c, p); await tick(); shown(p);
    const before = evidence(a, id), image = body(p).querySelector('.physics-kinematics-figure img');
    if (failure === 'image-error') { assert.ok(image); image.dispatchEvent(new c.Event('error')); image.remove(); }
    else assert.equal(image, null);
    completeContent(c, id, routes[3], p); assert.deepEqual(evidence(a, id), before); noAnswers(c, a);
  }
});

test('Concept self-report remains distinct from practice, objective correctness and mastery', async () => {
  const c = runtime(), id = ids[0], a = enter(c, id);
  assert.ok(a.conceptReview(id, 'understood', 1).ok); assert.equal(a.completed(id), true); noAnswers(c, a); c.App.rerender();
  assert.equal(c.document.querySelector('.physics-question'), null);
  assert.ok(a.retry(id, 1).ok); assert.equal(a.context(id).history.length, 1);
  assert.ok(a.setTeaching(id, { stage: 'practice', practiceCount: 2 }, 2).ok); c.App.rerender();
  assert.equal(c.document.querySelectorAll('.physics-question').length, 2);
  assert.ok(a.mark(id, id + '-practice', 'understood', 2).ok); assert.equal(a.context(id).responses[id + '-practice'].correct, null); noAssessment(c);
});

(async () => {
  const results = [];
  for (const { name, run } of tests) {
    try { await run(); results.push({ name, status: 'passed' }); console.log('PASS ' + name); }
    catch (error) { results.push({ name, status: 'failed', error: error.stack || String(error) }); console.error('FAIL ' + name); console.error(error); process.exitCode = 1; }
  }
  console.log(JSON.stringify({ suite: 'physics-kinematics-runtime', generated_at: new Date().toISOString(),
    passed: results.filter(r => r.status === 'passed').length, failed: results.filter(r => r.status === 'failed').length, total: results.length,
    controlled_dom: true, real_browser: false, native_indexeddb: false, full_repository_suite: false,
    scope: { lesson_ids: ids, regions: routes.map(label), adjacent_checks: ['MATH-MODEL-0004', 'CHEM-ORGC-0031'] },
    checked_inputs: ['tools/tests/physics-kinematics-runtime.cjs', 'tools/tests/recovery-dom-runtime.cjs', 'docs/reviews/physics-kinematics-four-20261005/region-matrix.json',
      'index.html', 'js/core/subjects.js', 'js/core/learning_checks.js', 'js/core/papers.js', 'js/ui/reference-panels.js', 'js/ui/pages-physics.js', 'js/ui/pages-teaching.js', 'js/ui/teaching-diagrams.js', 'js/data/scienceGuides.js', 'js/data/physics.js'], results }));
})();
