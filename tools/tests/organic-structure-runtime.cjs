/* Controlled-DOM integration checks. No browser or real-device claims. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runtime, clone, open, body, tick, deferred } = require('./recovery-dom-runtime.cjs');
const root = path.resolve(__dirname, '../..');
const baseline = JSON.parse(fs.readFileSync(path.join(root, 'tools/content/organic_structure_evidence_baseline.json'), 'utf8'));
const ids = ['0001', '0003', '0004', '0005', '0029', '0030'].map(n => 'CHEM-ORGC-' + n);
const sourceLessons = Object.fromEntries(ids.map(id => [id, JSON.parse(fs.readFileSync(path.join(root, 'docs/collaboration/submissions/organic-structure-evidence', id, 'lesson.json'), 'utf8'))]));
const [structure, dbe, isomers, symmetry, spectroscopy, combustion] = ids;
const qid = (id, n) => id + '-APPLY-' + n;
const edges = [
  { from: structure, to: combustion, question: qid(combustion, 2), index: 0, scope: 'core-answer' },
  { from: spectroscopy, to: structure, question: qid(structure, 1), index: 0, scope: 'core-answer' },
  { from: spectroscopy, to: combustion, question: qid(combustion, 2), index: 0, scope: 'partial-answer' },
  { from: combustion, to: structure, question: qid(structure, 1), index: 1, scope: 'core-answer' }
];
const tests = [];
const test = (name, run) => tests.push({ name, run });
function enter(c, id) { c.LearningUI.openCourse('chemistry', id); return c.SubjectLearning.get('chemistry'); }
function select(c, a, id, index) { assert.ok(a.setTeaching(id, { example: index }, a.context(id).round).ok); c.App.rerender(); }
function examplePanel(c) { const p = c.document.querySelector('.science-reused-example > details'); assert.ok(p, 'guarded example panel'); return p; }
function supportPanel(c) { const p = [...c.document.querySelectorAll('details')].find(n => n.firstElementChild.textContent.startsWith('展开深讲要点与图解')); assert.ok(p, 'guarded support panel'); return p; }
function route(c, a, id, kind, index = 0) { if (kind === 'example') { select(c, a, id, index + 2); return examplePanel(c); } return supportPanel(c); }
function hidden(p) { assert.equal(body(p).hidden, true); assert.equal(body(p).getAttribute('aria-hidden'), 'true'); }
function visibleText(node) {
  if (node.nodeType === 3) return node.textContent;
  if (node.nodeType !== 1 || node.hidden || node.style && node.style.display === 'none') return '';
  if (node.tagName === 'DETAILS' && !node.open) return visibleText(node.firstElementChild);
  return [...node.childNodes].map(visibleText).join('');
}
function noPreviewLeaks(c, a, id, index) {
  const example = c.SCIENCE_GUIDES.guides[id].examples[index], text = visibleText(c.document.getElementById('view'));
  const preview = c.document.querySelector('.science-reused-example > .worked-problem'); assert.ok(preview);
  assert.equal(preview.textContent, a.question(id, qid(id, index + 1)).prompt);
  assert.equal(example.question_preview, preview.textContent);
  for (const guideExample of c.SCIENCE_GUIDES.guides[id].examples) {
    assert.ok(!text.includes(guideExample.title), 'guide answer title leaked: ' + guideExample.title);
    for (const assumption of guideExample.assumptions) assert.ok(!text.includes(assumption), 'assumption leaked: ' + assumption);
  }
  for (const option of c.document.querySelectorAll('select[aria-label="选择完整示范"] option')) {
    if (Number(option.getAttribute('value')) >= 2) assert.ok(option.textContent.includes('原题分步讲解'));
  }
}

function noScores(c) { assert.equal(c.Store.get().question_attempts.length, 0); assert.equal(Object.keys(c.Store.get().masteryEvidence).length, 0); }
function noAnswers(c) { noScores(c); for (const a of c.SubjectLearning.all()) for (const ctx of Object.values(a.state().contexts)) assert.deepEqual(Object.keys(ctx.responses), []); }
function sorted(values) { return [...values].sort(); }
function immutableTarget(c, a, id) {
  const value = clone(a.context(id));
  delete value.exposures; delete value.exposureQuestions; delete value.referenceViews;
  return value;
}
function assertNewReference(c, a, id) {
  const t = a.context(id);
  assert.equal(t.referenceOnly, true); assert.equal(c.Subjects.progress('chemistry', id, 'courses'), 'new');
  assert.equal(t.round, 1); assert.equal(t.readDone, false); assert.equal(t.completedAt, ''); assert.equal(t.dueDate, ''); assert.equal(t.conceptReview, null);
  assert.equal(t.teaching.updatedAt, undefined); assert.equal(t.startedAt, undefined);
  assert.deepEqual(clone(t.studyDates), []); assert.deepEqual(clone(t.teaching.studyDates), []); assert.deepEqual(clone(t.teaching.visited), {});
  assert.deepEqual(clone(t.responses), {}); assert.deepEqual(clone(t.drafts), {}); assert.deepEqual(clone(t.history), []);
}
function assertContact(c, a, edge, source, material) {
  const from = a.context(edge.from), target = a.context(edge.to), question = clone(c.LearningEvidence.exposureSnapshot(a.question(edge.to, edge.question)));
  assert.ok(from.exposures[edge.question]); assert.ok(target.exposures[edge.question]);
  assert.deepEqual(clone(from.exposureQuestions[edge.question]), question); assert.deepEqual(clone(target.exposureQuestions[edge.question]), question);
  const declaration = c.SCIENCE_GUIDES.guides[edge.from].cross_question_exposures.find(r => r.question_id === edge.question);
  assert.equal(declaration.knowledge_id, edge.to); assert.equal(declaration.scope, edge.scope); assert.ok(declaration.detail.trim());
  const origin = from.referenceViews.find(v => v.source === source);
  assert.ok(origin); assert.deepEqual(clone(origin.materialSnapshot), clone(material));
  const contact = origin.crossQuestionExposures.find(v => v.question_id === edge.question);
  assert.ok(contact); assert.equal(contact.sourceLesson, edge.from); assert.equal(contact.sourceRound, from.round); assert.equal(contact.source, source); assert.equal(contact.scope, edge.scope); assert.equal(contact.detail, declaration.detail);
  const view = target.referenceViews.find(v => v.source === 'cross-lesson:' + edge.from + ':' + source);
  assert.ok(view); assert.equal(view.sourceLesson, edge.from); assert.equal(view.sourceRound, from.round); assert.equal(view.scope, edge.scope); assert.equal(view.detail, declaration.detail);
  assert.deepEqual(clone(view.questionIds), [edge.question]); assert.deepEqual(clone(view.snapshots[edge.question]), question); assert.deepEqual(clone(view.materialSnapshot), clone(material));
  assert.equal(view.at, target.exposures[edge.question]);
}
function finishRound(a, id) { assert.ok(a.conceptReview(id, 'understood', a.context(id).round).ok); }
function close(c, p) { p.open = false; p.dispatchEvent(new c.Event('toggle')); }

for (const id of ids) {
  test(id + ': two exact original examples stay first; original questions and saved positions are unchanged', () => {
    const c = runtime(), a = c.SubjectLearning.get('chemistry'), g = c.SCIENCE_GUIDES.guides[id];
    assert.ok(g); assert.equal(g.source_examples_first, true);
    delete c.SCIENCE_GUIDES.guides[id]; const old = clone(a.examples(id)); c.SCIENCE_GUIDES.guides[id] = g;
    assert.equal(old.length, 2); assert.deepEqual(clone(a.examples(id).slice(0, 2)), old);
    assert.deepEqual(clone(a.examples(id).map(e => e.key)), old.map(e => e.key).concat(['guide:0', 'guide:1']));
    for (const q of a.questionIds(id)) assert.deepEqual(clone(a.question(id, q)), baseline.chemistry_questions[q]);
    enter(c, id); assert.equal(c.document.querySelector('.physics-question'), null);
    select(c, a, id, 1); assert.equal(a.context(id).teaching.example, 1); noAnswers(c);
  });
  for (let index = 0; index < 2; index++) test(id + ': example ' + (index + 1) + ' saves exact contacts before showing every step, premise and check', async () => {
    const c = runtime(), a = enter(c, id), g = c.SCIENCE_GUIDES.guides[id], panel = route(c, a, id, 'example', index), d = deferred();
    const entry = clone(a.examples(id)[index + 2]), expected = [...new Set(g.example_review_question_ids[index])];
    c.Store.flush = () => d.promise; hidden(panel); noPreviewLeaks(c, a, id, index); open(c, panel); await tick(); hidden(panel); noPreviewLeaks(c, a, id, index);
    assert.deepEqual(sorted(Object.keys(a.context(id).exposures)), sorted(expected));
    for (const edge of edges.filter(e => e.from === id && e.index === index)) { assertContact(c, a, edge, 'example:guide:' + index, entry); assertNewReference(c, a, edge.to); }
    d.resolve({ ok: true }); await tick(); assert.equal(body(panel).hidden, false);
    const text = body(panel).textContent, original = sourceLessons[id].examples[index];
    for (const step of original.steps) assert.ok(text.includes(step.body), 'visible step: ' + step.title);
    for (const item of original.assumptions.concat(original.checks)) assert.ok(text.includes(item), 'visible premise/check: ' + item);
    assert.ok(text.includes(original.title)); assert.ok(text.includes(original.answer)); assert.ok(text.includes(original.transfer));
    assert.deepEqual(sorted(clone(a.context(id).referenceViews[0].questionIds)), sorted(expected));
    assert.equal(a.state().lastLesson, id); noAnswers(c);
  });
  test(id + ': support concepts and fixed diagram are gated with exact full guide snapshots', async () => {
    const c = runtime(), a = enter(c, id), g = c.SCIENCE_GUIDES.guides[id], panel = supportPanel(c), d = deferred();
    c.Store.flush = () => d.promise; hidden(panel); open(c, panel); await tick(); hidden(panel);
    assert.deepEqual(sorted(Object.keys(a.context(id).exposures)), sorted(new Set(g.review_question_ids)));
    for (const edge of edges.filter(e => e.from === id)) { assertContact(c, a, edge, 'guide-support:' + id, g); assertNewReference(c, a, edge.to); }
    d.resolve({ ok: true }); await tick(); assert.equal(body(panel).hidden, false);
    for (const item of sourceLessons[id].concept_review) assert.ok(body(panel).textContent.includes(item.body), 'visible concept: ' + item.title);
    for (const item of sourceLessons[id].diagram.nodes) assert.ok(body(panel).textContent.includes(item.detail));
    assert.ok(body(panel).textContent.includes(sourceLessons[id].diagram.description));
    assert.ok(body(panel).querySelector('img[src="' + baseline.submissions[id].asset + '"]'));
    assert.deepEqual(clone(a.context(id).referenceViews.find(v => v.source === 'guide-support:' + id).materialSnapshot), clone(g)); noAnswers(c);
  });
}

test('Combustion second example records its explicitly disclosed first-answer formula as well as the original second question', () => {
  const c = runtime(), a = c.SubjectLearning.get('chemistry');
  assert.ok(a.exposeExample(combustion, 'guide:1', 1).ok);
  assert.deepEqual(sorted(Object.keys(a.context(combustion).exposures)), sorted([qid(combustion, 1), qid(combustion, 2), qid(structure, 1)])); noAnswers(c);
});

test('Save-failed cross-source detail is retained as provenance but never leaks through target contact labels', async () => {
  const c = runtime(), g = c.SCIENCE_GUIDES.guides[spectroscopy], marker = 'UNFLUSHED_CHEMICAL_DETAIL_SENTINEL';
  g.cross_question_exposures.find(v => v.question_id === qid(combustion, 2)).detail += marker;
  const a = enter(c, spectroscopy), panel = route(c, a, spectroscopy, 'example'); c.Store.flush = async () => ({ ok: false, reason: 'Injected failure' });
  open(c, panel); await tick(); hidden(panel);
  assert.ok(a.context(combustion).referenceViews[0].detail.includes(marker));
  enter(c, combustion); assert.ok(a.setTeaching(combustion, { stage: 'practice', practiceCount: 2 }, 1).ok); c.App.rerender();
  assert.ok(!visibleText(c.document.getElementById('view')).includes(marker));
  const q = c.document.querySelector('[data-question-id="' + qid(combustion, 2) + '"]'); assert.ok(q.textContent.includes('部分答案')); assert.ok(!q.textContent.includes(marker)); noAnswers(c);
});

test('Exactly four declared cross-lesson edges retain core versus partial scope', () => {
  const c = runtime();
  const actual = ids.flatMap(id => (c.SCIENCE_GUIDES.guides[id].cross_question_exposures || []).map(r => ({ from: id, to: r.knowledge_id, question: r.question_id, scope: r.scope })));
  assert.deepEqual(actual, edges.map(({ index, ...edge }) => edge));
});

test('Partial spectroscopy contact does not inject the target full answer, rubric, calculation or Q1 evidence', async () => {
  for (const kind of ['example', 'support']) {
    const c = runtime(), a = c.SubjectLearning.get('chemistry'), full = a.question(combustion, qid(combustion, 2));
    full.answer += ' UNIQUE_TARGET_FULL_ANSWER_SENTINEL'; full.rubric.push('UNIQUE_TARGET_RUBRIC_SENTINEL'); full.context += ' UNIQUE_TARGET_COMBUSTION_CALCULATION_SENTINEL';
    enter(c, spectroscopy); const panel = route(c, a, spectroscopy, kind); open(c, panel); await tick(); assert.equal(body(panel).hidden, false);
    const text = body(panel).textContent;
    assert.ok(!text.includes('UNIQUE_TARGET_FULL_ANSWER_SENTINEL')); assert.ok(!text.includes('UNIQUE_TARGET_RUBRIC_SENTINEL')); assert.ok(!text.includes('UNIQUE_TARGET_COMBUSTION_CALCULATION_SENTINEL'));
    assert.ok(!text.includes(full.answer)); assert.deepEqual(Object.keys(a.context(combustion).exposures), [qid(combustion, 2)]);
    assert.equal(a.context(spectroscopy).exposures[qid(combustion, 1)], undefined);
    assert.equal(c.LearningEvidence.seen(full), true); assert.equal(c.LearningEvidence.seen(a.question(combustion, qid(combustion, 1))), false); noAnswers(c);
  }
});

test('Existing target answers, dates, completion, due date, round, drafts and independent evidence remain unchanged', async () => {
  for (const kind of ['example', 'support']) {
    const c = runtime(), a = c.SubjectLearning.get('chemistry');
    const target = a.context(combustion), old = '2026-09-25T08:00:00.000Z';
    Object.assign(target, { round: 4, readDone: true, reflection: '旧笔记', completedAt: old, completionSource: 'SELF_REPORT', dueDate: '2026-10-07', studyDates: ['2026-09-25'], customLegacy: { keep: true } });
    target.teaching = { stage: 'practice', example: 1, practiceCount: 2, visited: { practice: old }, studyDates: ['2026-09-25'], updatedAt: old };
    target.conceptReview = { value: 'again', at: old, studyDates: ['2026-09-25'], history: [] };
    target.responses[qid(combustion, 1)] = { value: '旧解答', at: old, review: 'again', correct: null, snapshot: clone(a.question(combustion, qid(combustion, 1))) };
    target.drafts[qid(combustion, 2)] = '未提交草稿'; target.history = [{ round: 3, completedAt: old, reflection: '历史轮次', responses: {} }];
    const before = immutableTarget(c, a, combustion), dueBefore = clone(a.due());
    enter(c, spectroscopy); const panel = route(c, a, spectroscopy, kind); open(c, panel); await tick(); assert.equal(body(panel).hidden, false);
    assert.deepEqual(immutableTarget(c, a, combustion), before); assert.deepEqual(clone(a.due()), dueBefore); assert.equal(a.state().lastLesson, spectroscopy); noScores(c);
  }
});

test('A newly referenced target stays new in catalog and out of study records until the learner acts there', async () => {
  const c = runtime(), a = enter(c, spectroscopy); open(c, supportPanel(c)); await tick();
  assertNewReference(c, a, structure); assertNewReference(c, a, combustion);
  const title = a.lesson(combustion).title;
  c.App.go('records'); assert.ok(!c.document.getElementById('view').textContent.includes(title));
  enter(c, combustion); assertNewReference(c, a, combustion);
  assert.ok(a.setTeaching(combustion, { example: 1 }, a.context(combustion).round).ok);
  assert.equal(a.context(combustion).referenceOnly, undefined); assert.equal(c.Subjects.progress('chemistry', combustion, 'courses'), 'started'); noAnswers(c);
});

test('Flush failure, pending save and thrown error keep examples and diagrams hidden; retry is idempotent', async () => {
  for (const kind of ['example', 'support']) for (const failure of ['failed', 'pending', 'thrown']) {
    const c = runtime(), a = enter(c, spectroscopy), panel = route(c, a, spectroscopy, kind);
    c.Store.flush = async () => { if (failure === 'thrown') throw new Error('Injected rejection'); return failure === 'pending' ? { ok: true, pending: true } : { ok: false, reason: 'Injected failure' }; };
    open(c, panel); await tick(); hidden(panel); assert.equal(panel.open, false);
    const timestamps = clone(a.context(spectroscopy).exposures), sourceCount = a.context(spectroscopy).referenceViews.length;
    const targetCounts = [structure, combustion].map(id => a.context(id).referenceViews.length);
    let saves = 0; c.Store.flush = async () => { saves++; return { ok: true }; };
    for (let repeat = 0; repeat < 3; repeat++) { c.advance(1000); close(c, panel); open(c, panel); await tick(); assert.equal(body(panel).hidden, false); }
    assert.equal(saves, 3); assert.deepEqual(clone(a.context(spectroscopy).exposures), timestamps); assert.equal(a.context(spectroscopy).referenceViews.length, sourceCount);
    assert.deepEqual([structure, combustion].map(id => a.context(id).referenceViews.length), targetCounts); noAnswers(c);
  }
});

test('Transactional storage failure rolls back both source and every target with no partial contact', async () => {
  for (const kind of ['example', 'support']) {
    const c = runtime(), a = enter(c, spectroscopy), panel = route(c, a, spectroscopy, kind), before = clone(a.state());
    c.failWrites(true); open(c, panel); await tick(); hidden(panel); assert.equal(panel.open, false); assert.deepEqual(clone(a.state()), before);
    c.failWrites(false); open(c, panel); await tick(); assert.equal(body(panel).hidden, false); assertNewReference(c, a, structure); assertNewReference(c, a, combustion); noAnswers(c);
  }
});

test('Stale target question revisions during flush never reveal an example or support diagram', async () => {
  for (const kind of ['example', 'support']) {
    const c = runtime(), a = enter(c, spectroscopy), panel = route(c, a, spectroscopy, kind), d = deferred(), q = a.question(combustion, qid(combustion, 2)), old = clone(q);
    c.Store.flush = () => d.promise; open(c, panel); await tick(); hidden(panel); q.answer += ' 后续修订'; d.resolve({ ok: true }); await tick(); hidden(panel); assert.equal(panel.open, false);
    assert.deepEqual(clone(a.context(combustion).exposureQuestions[q.id]), old);
    c.Store.flush = async () => ({ ok: true }); c.App.rerender(); const fresh = kind === 'example' ? examplePanel(c) : supportPanel(c); open(c, fresh); await tick(); assert.equal(body(fresh).hidden, false);
    assert.deepEqual(clone(a.context(combustion).exposureQuestions[q.id]), old); assert.ok(a.context(combustion).referenceViews.some(v => v.snapshots[q.id].answer === q.answer)); noAnswers(c);
  }
});

test('Navigation, source revision and source retry during flush leave detached or stale bodies hidden', async () => {
  for (const kind of ['example', 'support']) for (const change of ['navigation', 'guide', 'round']) {
    const c = runtime(), a = enter(c, spectroscopy), panel = route(c, a, spectroscopy, kind), d = deferred(); c.Store.flush = () => d.promise;
    open(c, panel); await tick(); hidden(panel);
    if (change === 'navigation') enter(c, dbe);
    else if (change === 'guide') c.SCIENCE_GUIDES.guides[spectroscopy].examples[0].answer += ' 修订';
    else { finishRound(a, spectroscopy); assert.ok(a.retry(spectroscopy, a.context(spectroscopy).round).ok); }
    d.resolve({ ok: true }); await tick(); hidden(panel); assert.equal(panel.open, false); if (change === 'navigation') assert.equal(panel.isConnected, false); noAnswers(c);
  }
});

const malformed = [
  ['unknown question', g => { g.cross_question_exposures[0].question_id = 'CHEM-ORGC-9999-APPLY-1'; }],
  ['unknown owner', g => { g.cross_question_exposures[0].knowledge_id = 'CHEM-ORGC-9999'; }],
  ['wrong owner', g => { g.cross_question_exposures[0].knowledge_id = combustion; }],
  ['self owner', g => { g.cross_question_exposures[0].knowledge_id = spectroscopy; }],
  ['wrong subject owner', (g, c) => { const a = c.SubjectLearning.get('physics'), id = a.data.order[0]; g.cross_question_exposures[0].knowledge_id = id; g.cross_question_exposures[0].question_id = a.questionIds(id)[0]; }],
  ['duplicate declaration', g => { g.cross_question_exposures.push(clone(g.cross_question_exposures[0])); }],
  ['null declaration', g => { g.cross_question_exposures.push(null); }],
  ['bad cross collection', g => { g.cross_question_exposures = {}; }],
  ['bad scope', g => { g.cross_question_exposures[0].scope = 'complete'; }],
  ['empty detail', g => { g.cross_question_exposures[0].detail = ' '; }],
  ['declaration missing from guide refs', g => { g.review_question_ids = g.review_question_ids.filter(id => id !== g.cross_question_exposures[0].question_id); }],
  ['missing declaration', g => { delete g.cross_question_exposures; }],
  ['missing all cross example coverage', g => { const cross = g.cross_question_exposures[0].question_id; g.example_review_question_ids = g.example_review_question_ids.map(row => row.filter(id => id !== cross)); }],
  ['empty example mapping rows', g => { g.example_review_question_ids = [[], []]; }],
  ['null example map', g => { g.example_review_question_ids = null; }],
  ['short example map', g => { g.example_review_question_ids.pop(); }],
  ['null example row', g => { g.example_review_question_ids[1] = null; }],
  ['unknown later example row', g => { g.example_review_question_ids[1].push('unknown'); }],
  ['wrong type qid', g => { g.example_review_question_ids[1].push(3); }],
  ['null guide refs', g => { g.review_question_ids = null; }],
  ['empty guide refs', g => { g.review_question_ids = []; }],
  ['string guide refs', g => { g.review_question_ids = 'invalid'; }],
  ['null diagram refs', g => { g.diagram.review_question_ids = null; }],
  ['unknown diagram ref', g => { g.diagram.review_question_ids.push('unknown'); }],
  ['target question changes owner', (g, c) => { c.CHEMISTRY_CONTENT.questions[qid(structure, 1)].knowledge_id = combustion; }],
  ['target question changes ID', (g, c) => { c.CHEMISTRY_CONTENT.questions[qid(structure, 1)].id = 'unknown'; }]
];
test('Malformed declarations and mappings fail closed for both routes before any source or target mutation', async () => {
  for (const [label, mutate] of malformed) for (const kind of ['example', 'support']) {
    const c = runtime(); mutate(c.SCIENCE_GUIDES.guides[spectroscopy], c); const a = enter(c, spectroscopy), panel = route(c, a, spectroscopy, kind), before = clone(a.state());
    open(c, panel); await tick(); hidden(panel); assert.equal(panel.open, false, label + ' / ' + kind); assert.deepEqual(clone(a.state()), before, label + ' / ' + kind); noAnswers(c);
  }
});

test('Wrong-subject guides and mutated target subject metadata cannot authorize cross references', () => {
  for (const kind of ['guide', 'target']) {
    const c = runtime(), a = c.SubjectLearning.get('chemistry'); a.context(spectroscopy);
    if (kind === 'guide') c.SCIENCE_GUIDES.guides[spectroscopy].subject = 'physics';
    else c.CHEMISTRY_CONTENT.questions[qid(structure, 1)].subject = 'physics';
    const before = clone(a.state()); assert.equal(a.exposeGuide(spectroscopy, 1).ok, false, kind); assert.deepEqual(clone(a.state()), before);
  }
});

test('Duplicate question IDs deduplicate safely; ordinary public expose cannot authorize cross-lesson IDs', () => {
  const c = runtime(), a = c.SubjectLearning.get('chemistry'), g = c.SCIENCE_GUIDES.guides[spectroscopy]; a.context(spectroscopy);
  const before = clone(a.state());
  assert.equal(a.expose(spectroscopy, [qid(spectroscopy, 1), qid(structure, 1)], 'guide-support:' + spectroscopy, 1).ok, false);
  assert.deepEqual(clone(a.state()), before);
  g.review_question_ids.push(g.review_question_ids[0]); g.example_review_question_ids[0].push(...g.example_review_question_ids[0]); g.diagram.review_question_ids.push(g.diagram.review_question_ids[0]);
  assert.ok(a.exposeExample(spectroscopy, 'guide:0', 1).ok);
  const view = a.context(spectroscopy).referenceViews[0]; assert.equal(view.questionIds.length, new Set(view.questionIds).size); assert.equal(view.crossQuestionExposures.length, 2);
  assert.equal(a.context(structure).referenceViews.length, 1); assert.equal(a.context(combustion).referenceViews.length, 1); noAnswers(c);
});

test('Source and target retry archive contact provenance; current-round and historical labels survive reload', async () => {
  const c = runtime(), a = enter(c, spectroscopy); const panel = route(c, a, spectroscopy, 'example'); open(c, panel); await tick();
  const originalSource = clone(a.context(spectroscopy)), originalTarget = clone(a.context(combustion));
  finishRound(a, spectroscopy); const archivedSource = clone(a.context(spectroscopy)); delete archivedSource.history;
  assert.ok(a.retry(spectroscopy, 1).ok); assert.deepEqual(clone(a.context(spectroscopy).history[0]), archivedSource); assert.deepEqual(Object.keys(a.context(spectroscopy).exposures), []);
  assert.deepEqual(clone(a.context(combustion)), originalTarget);
  assert.ok(a.exposeExample(spectroscopy, 'guide:0', 2).ok); assert.deepEqual(sorted(a.context(combustion).referenceViews.map(v => v.sourceRound)), [1, 2]);
  finishRound(a, combustion); const archivedTarget = clone(a.context(combustion)); delete archivedTarget.history;
  assert.ok(a.retry(combustion, 1).ok); assert.deepEqual(clone(a.context(combustion).history[0]), archivedTarget); assert.deepEqual(Object.keys(a.context(combustion).exposures), []);
  const sourceBeforeRepeat = clone(a.context(spectroscopy).referenceViews); assert.ok(a.exposeExample(spectroscopy, 'guide:0', 2).ok);
  assert.deepEqual(clone(a.context(spectroscopy).referenceViews), sourceBeforeRepeat); assert.equal(a.context(combustion).referenceViews.length, 1); assert.equal(a.context(combustion).referenceViews[0].scope, 'partial-answer');
  assert.deepEqual(clone(a.context(combustion).history[0]), archivedTarget);
  assert.ok(c.LearningEvidence.seen(a.question(combustion, qid(combustion, 2)))); noAnswers(c); assert.ok((await c.Store.flush()).ok);
  const saved = clone(a.state()), reloaded = runtime({ mem: c.mem }), now = reloaded.SubjectLearning.get('chemistry'); assert.deepEqual(clone(now.state()), saved);
  enter(reloaded, combustion); assert.ok(now.setTeaching(combustion, { stage: 'practice', practiceCount: 2 }, now.context(combustion).round).ok); reloaded.App.rerender();
  const question = reloaded.document.querySelector('[data-question-id="' + qid(combustion, 2) + '"]'); assert.ok(question.textContent.includes('跨课接触过部分答案依据')); assert.ok(question.textContent.includes(spectroscopy));
  const text = reloaded.document.getElementById('view').textContent; assert.ok(text.includes('部分答案接触')); assert.ok(text.includes('第1轮'));
  assert.deepEqual(clone(now.context(spectroscopy).history[0].exposures), originalSource.exposures); noAnswers(reloaded);
});

test('First reference timestamps, old answer snapshots, drafts and old source position survive later revisions and reload', async () => {
  const c = runtime(), a = c.SubjectLearning.get('chemistry'), oldTime = '2026-09-19T09:00:00.000Z';
  const first = a.context(spectroscopy), target = a.context(combustion), targetId = qid(combustion, 2), previous = clone(a.question(combustion, targetId)); previous.answer = '旧参考快照';
  first.teaching.example = 1; first.reflection = '原光谱笔记'; first.drafts[qid(spectroscopy, 2)] = '原草稿'; first.exposures[targetId] = oldTime; first.exposureQuestions[targetId] = clone(previous);
  first.history = [{ round: 0, reflection: '早期来源记录', responses: { old: { value: '原答案' } } }];
  target.exposures[targetId] = oldTime; target.exposureQuestions[targetId] = clone(previous); target.responses[targetId] = { value: '原作答', at: oldTime, review: 'again', correct: null, snapshot: clone(previous) };
  const history = clone(first.history), answer = clone(target.responses[targetId]);
  assert.ok(a.exposeGuide(spectroscopy, first.round).ok); const current = clone(a.question(combustion, targetId));
  assert.equal(first.exposures[targetId], oldTime); assert.equal(target.exposures[targetId], oldTime);
  assert.deepEqual(clone(first.exposureQuestions[targetId]), previous); assert.deepEqual(clone(target.exposureQuestions[targetId]), previous); assert.deepEqual(clone(target.responses[targetId]), answer);
  assert.deepEqual(clone(target.referenceViews[0].snapshots[targetId]), current); assert.deepEqual(clone(first.history), history); assert.equal(first.teaching.example, 1);
  assert.ok((await c.Store.flush()).ok); const saved = clone(a.state()), next = runtime({ mem: c.mem }), api = next.SubjectLearning.get('chemistry'); enter(next, spectroscopy);
  assert.deepEqual(clone(api.state()), saved); assert.equal(api.context(spectroscopy).teaching.example, 1); noScores(next);
  const alias = clone(previous); alias.id = 'historical-signature-alias'; assert.equal(next.LearningEvidence.seen(alias), true);
});

test('Changed cross-contact scope and detail append provenance without overwriting old snapshots or timestamps', async () => {
  const c = runtime(), a = c.SubjectLearning.get('chemistry'), g = c.SCIENCE_GUIDES.guides[spectroscopy], targetId = qid(combustion, 2);
  assert.ok(a.exposeExample(spectroscopy, 'guide:0', 1).ok);
  const sourceFirst = clone(a.context(spectroscopy).referenceViews[0]), targetFirst = clone(a.context(combustion).referenceViews[0]);
  const sourceTime = a.context(spectroscopy).exposures[targetId], targetTime = a.context(combustion).exposures[targetId];
  const material = clone(a.examples(spectroscopy)[2]);
  const declaration = g.cross_question_exposures.find(v => v.question_id === targetId);
  declaration.scope = 'core-answer'; declaration.detail = '新增披露范围说明，保留先前部分接触记录。'; c.advance(86400000);
  assert.deepEqual(clone(a.examples(spectroscopy)[2]), material, 'only declaration provenance changed');
  assert.ok(a.exposeExample(spectroscopy, 'guide:0', 1).ok);
  assert.equal(a.context(spectroscopy).referenceViews.length, 2); assert.equal(a.context(combustion).referenceViews.length, 2);
  assert.deepEqual(clone(a.context(spectroscopy).referenceViews[0]), sourceFirst); assert.deepEqual(clone(a.context(combustion).referenceViews[0]), targetFirst);
  const latest = a.context(spectroscopy).referenceViews[1].crossQuestionExposures.find(v => v.question_id === targetId);
  assert.equal(latest.scope, 'core-answer'); assert.equal(latest.detail, declaration.detail); assert.equal(a.context(combustion).referenceViews[1].scope, 'core-answer');
  assert.equal(a.context(spectroscopy).exposures[targetId], sourceTime); assert.equal(a.context(combustion).exposures[targetId], targetTime);
  assert.ok(a.exposeExample(spectroscopy, 'guide:0', 1).ok); assert.equal(a.context(spectroscopy).referenceViews.length, 2); assert.equal(a.context(combustion).referenceViews.length, 2);
  assert.ok((await c.Store.flush()).ok); const next = runtime({ mem: c.mem }), now = next.SubjectLearning.get('chemistry');
  assert.deepEqual(clone(now.context(spectroscopy).referenceViews), clone(a.context(spectroscopy).referenceViews));
  assert.deepEqual(clone(now.context(combustion).referenceViews), clone(a.context(combustion).referenceViews)); noAnswers(next);
});

test('Cross contact does not normalize, add dates to or reset an existing legacy target context', () => {
  const c = runtime(), a = c.SubjectLearning.get('chemistry'); a.context(spectroscopy);
  const oldTime = '2026-08-07T05:00:00.000Z';
  a.state().contexts[combustion] = { id: combustion, round: 7, completedAt: oldTime, dueDate: '2026-08-20',
    teaching: { stage: 'practice', example: 1, updatedAt: oldTime, studyDates: ['2026-08-07'] },
    studyDates: ['2026-08-06'], responses: { old: { value: '旧版答案', at: oldTime } }, reflection: '旧版未规范字段', custom: { untouched: true } };
  const before = clone(a.state().contexts[combustion]); assert.ok(a.exposeGuide(spectroscopy, 1).ok);
  const after = clone(a.state().contexts[combustion]); delete after.exposures; delete after.exposureQuestions; delete after.referenceViews;
  assert.deepEqual(after, before); assert.equal(a.state().lastLesson, spectroscopy); noScores(c);
});

test('Archived-only partial contact remains seen and labeled after both current rounds reset', async () => {
  const c = runtime(), a = c.SubjectLearning.get('chemistry'), targetId = qid(combustion, 2);
  assert.ok(a.exposeExample(spectroscopy, 'guide:0', 1).ok); finishRound(a, spectroscopy); finishRound(a, combustion);
  assert.ok(a.retry(spectroscopy, 1).ok); assert.ok(a.retry(combustion, 1).ok);
  assert.deepEqual(Object.keys(a.context(spectroscopy).exposures), []); assert.deepEqual(Object.keys(a.context(combustion).exposures), []);
  assert.equal(c.LearningEvidence.seen(a.question(combustion, targetId)), true);
  assert.ok((await c.Store.flush()).ok); const reloaded = runtime({ mem: c.mem }), now = enter(reloaded, combustion);
  assert.ok(now.setTeaching(combustion, { stage: 'practice', practiceCount: 2 }, 2).ok); reloaded.App.rerender();
  const q = reloaded.document.querySelector('[data-question-id="' + targetId + '"]'); assert.ok(q.textContent.includes('跨课接触过部分答案依据'));
  assert.ok(reloaded.document.getElementById('view').textContent.includes('部分答案接触'));
  assert.equal(reloaded.LearningEvidence.seen(now.question(combustion, targetId)), true); noAnswers(reloaded);
});

test('The three existing concept-only guides retain ungated support and examples without false reference evidence', async () => {
  const expected = ['PHY-EXP-0023', 'MATH-SEQ-0005', 'MATH-SEQ-0001'];
  const catalog = runtime();
  assert.deepEqual(Object.keys(catalog.SCIENCE_GUIDES.guides).filter(id => {
    const g = catalog.SCIENCE_GUIDES.guides[id]; return Array.isArray(g.review_question_ids) && g.review_question_ids.length === 0;
  }), expected);
  for (const id of expected) {
    const c = runtime(), g = c.SCIENCE_GUIDES.guides[id], a = c.SubjectLearning.get(g.subject); let flushes = 0;
    c.Store.flush = async () => { flushes++; return { ok: true }; };
    c.LearningUI.openCourse(g.subject, id); assert.equal(a.guideNeedsReference(id), false);
    assert.deepEqual(clone(g.example_review_question_ids), [[], []]);
    for (const entry of a.examples(id).filter(e => e.kind === 'guide')) {
      const index = a.examples(id).findIndex(e => e.key === entry.key);
      assert.ok(a.setTeaching(id, { example: index }, a.context(id).round).ok); c.App.rerender(); await tick();
      const support = c.document.querySelector('.science-deep-support'); assert.ok(support); assert.equal(support.hidden, false);
      assert.equal(support.closest('details'), null); assert.ok(visibleText(support).includes(g.diagram.description));
      assert.ok(![...c.document.querySelectorAll('details')].some(n => n.firstElementChild.textContent.startsWith('展开深讲要点与图解')));
      assert.equal(c.document.querySelector('.science-reused-example > details'), null);
      const worked = c.document.querySelector('.worked-example'); assert.ok(worked); assert.ok(visibleText(worked).includes(entry.example.answer));
      assert.deepEqual(clone(entry.questionIds), []); assert.deepEqual(clone(a.context(id).exposures), {});
      assert.deepEqual(clone(a.context(id).exposureQuestions), {}); assert.deepEqual(clone(a.context(id).referenceViews), []);
    }
    assert.equal(flushes, 0); noAnswers(c);
  }
});

test('Every static SVG has a fixed safe asset contract and complete text fallback without writes', () => {
  const c = runtime();
  for (const id of ids) {
    const g = c.SCIENCE_GUIDES.guides[id], v = g.diagram.visual, before = clone(c.Store.get()), node = c.TeachingDiagrams.render(v);
    assert.ok(node, id); const img = node.querySelector('img'); assert.ok(img); assert.equal(img.getAttribute('src'), baseline.submissions[id].asset); assert.ok(Number(img.getAttribute('width')) > 0); assert.ok(Number(img.getAttribute('height')) > 0);
    assert.ok(node.querySelector('[role="region"]')); assert.ok(node.querySelector('[role="region"]').getAttribute('style').includes('overflow-x:auto'));
    for (const bad of ['https://untrusted.invalid/x.svg', 'javascript:alert(1)', 'data:image/svg+xml,<svg/>', '../unreviewed.svg']) assert.equal(c.TeachingDiagrams.render({ ...v, asset: bad }), null);
    assert.equal(c.TeachingDiagrams.render({ ...v, source: 'unreviewed' }), null);
    assert.equal(c.TeachingDiagrams.render({ ...v, knowledge_id: 'CHEM-ORGC-9999' }), null);
    assert.equal(c.TeachingDiagrams.render({ ...v, knowledge_id: ids.find(other => other !== id) }), null); assert.deepEqual(clone(c.Store.get()), before);
    const renderer = c.TeachingDiagrams; c.TeachingDiagrams = null; const fallback = c.TeachingUI.diagram(g.diagram); c.TeachingDiagrams = renderer;
    assert.equal(fallback.querySelector('img'), null); assert.ok(fallback.textContent.includes(sourceLessons[id].diagram.description));
    for (const n of sourceLessons[id].diagram.nodes) { assert.ok(fallback.textContent.includes(n.label)); assert.ok(fallback.textContent.includes(n.detail)); }
    assert.deepEqual(clone(c.Store.get()), before);
  }
});

(async () => {
  let failed = 0;
  for (const { name, run } of tests) {
    try { await run(); console.log('PASS ' + name); }
    catch (error) { failed++; console.error('FAIL ' + name + '\n' + error.stack); }
  }
  console.log(`${tests.length - failed}/${tests.length} organic-structure runtime checks passed`);
  if (failed) process.exitCode = 1;
})();
