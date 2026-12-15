/* Targeted energy/orbits/power QA against the current three-stage UI and actual scripts.
 * Controlled linkedom + localStorage/flush only; no native browser or IndexedDB claim.
 * NODE_PATH=/tmp/physics-runtime-test-deps/node_modules node tools/tests/physics-energy-orbits-runtime.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runtime, clone, click, open, body, tick, deferred, root } = require('./recovery-dom-runtime.cjs');
const matrixPath = 'docs/reviews/physics-energy-orbits-runtime-five-20261005/region-matrix.json';
const ids = ['PHY-MECH-0039', 'PHY-MECH-0029', 'PHY-MECH-0030', 'PHY-MECH-0032', 'PHY-MECH-0033'];
const tests = [], test = (name, run) => tests.push({ name, run });
const sorted = values => [...new Set(values)].sort();
const checked = value => { assert.ok(value && value.ok, value && (value.reason || value.error)); return value; };
function setup(id, stage = 'concepts', index = 0, options = {}) {
  const c = runtime(options), a = c.SubjectLearning.get('physics');
  assert.ok(c.SCIENCE_GUIDES.guides[id], id + ' integrated guide');
  const ctx = a.context(id); ctx.teaching.stage = stage;
  if (stage === 'examples') {
    const entry = a.courseExamples(id)[index]; assert.ok(entry);
    ctx.teaching.exampleKey = entry.identity; ctx.teaching.example = entry.legacyIndex;
  }
  return { c, a, id };
}
function enter(c, id) { c.LearningUI.openCourse('physics', id); }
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
  return ['concept', 'diagram'].map(region => ({ source: 'guide-' + region + ':' + id, ids: clone(a.guideRegionQuestions(id, region)), material: { region, material: clone(region === 'diagram' ? g.diagram : { scope: g.scope, recap: g.recap, pitfalls: g.pitfalls, concept_review: g.concept_review }), reference_examples: clone(region === 'diagram' ? g.diagram_reference_examples : g.concept_reference_examples), reference_examples_contract: 'physics-energy-orbits-power-five-v1' } }));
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
    const g = c.SCIENCE_GUIDES.guides[id], exampleIndex = /^example:guide:(\d+)$/.exec(row.source);
    const declared = exampleIndex ? g.example_cross_question_exposures[Number(exampleIndex[1])] : row.source === 'guide-concept:' + id ? g.concept_cross_question_exposures : row.source === 'guide-diagram:' + id ? g.diagram_cross_question_exposures : [];
    const edges = declared.filter(edge => row.ids.includes(edge.question_id));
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
    assert.equal(target.referenceOnly, true); assert.equal(c.Subjects.progress('physics', targetId, 'courses'), 'new');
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
function completeConcept(c, id) {
  const g = c.SCIENCE_GUIDES.guides[id], p = panel(c, 'concept'); shown(p);
  const text = body(p).textContent;
  for (const item of g.concept_review || []) { contains(text, item.title); contains(text, item.body); }
  for (const value of [...g.scope, ...g.pitfalls]) contains(text, value);
  if (!(g.concept_review || []).length) for (const value of g.recap) contains(text, value);
  const d = panel(c, 'diagram'); shown(d); const dt = body(d).textContent;
  contains(dt, g.diagram.title); contains(dt, g.diagram.description);
  for (const node of g.diagram.nodes || []) { if (typeof node === 'string') contains(dt, node); else { contains(dt, node.label); contains(dt, node.detail); } }
  assert.equal(body(d).querySelector('[data-physics-stage]'), null, 'current first stage retains full diagram text; solution figures follow each example derivation without a duplicate gallery');
}
function figure(c, container, key, stage) {
  const node = container.querySelector('[data-physics-key="' + key + '"]'); assert.ok(node, 'mapped figure ' + key);
  const data = c.PHYSICS_KINEMATICS_FIGURES.figures[key]; assert.equal(node.getAttribute('data-physics-stage'), stage);
  assert.equal(node.querySelector('img').getAttribute('src'), data.asset); assert.equal(node.querySelector('img').getAttribute('alt'), data.description); contains(node.textContent, data.description);
  assert.ok(fs.existsSync(path.join(root, data.asset)), 'mapped SVG exists'); return node;
}
function exampleFigure(c, id, index) {
  const item = c.PHYSICS_KINEMATICS_FIGURES.examples.find(row => row.knowledge_id === id && row.index === index); assert.ok(item, 'example has explicit given/solution policy'); return item;
}
function completeExample(c, id, index) {
  const ex = c.SCIENCE_GUIDES.guides[id].examples[index], p = panel(c, 'example'); shown(p);
  assert.equal(c.document.querySelectorAll('.worked-example').length, 1, 'one merged complete example per screen');
  const text = c.document.querySelector('.science-reading').textContent;
  for (const key of ['title', 'problem', 'answer', 'transfer']) contains(text, ex[key]);
  assert.equal(ex.steps.length, 8, 'each original example has eight complete authored steps');
  const nodes = [...c.document.querySelectorAll('.worked-example .worked-steps > li')]; assert.equal(nodes.length, 8);
  ex.steps.forEach((step, i) => { contains(nodes[i].textContent, step.title); contains(nodes[i].textContent, step.body); });
  const mapping = exampleFigure(c, id, index);
  if (mapping.solution) {
    figure(c, body(p), mapping.solution, 'solution');
    assert.deepEqual([...body(p).querySelectorAll('[data-physics-stage="solution"]')].map(n => n.getAttribute('data-physics-key')), [mapping.solution], 'exactly this example’s solution figure follows its own derivation');
    const article = c.document.querySelector('.worked-example'), children = [...article.children];
    assert.ok(children.indexOf(article.querySelector('.worked-steps')) < children.indexOf(article.querySelector('.worked-construction')), 'solution construction follows authored derivation');
  }
  if (mapping.given) figure(c, c.document.querySelector('.science-reading'), mapping.given, 'given');
}
function paper(c, a, id, questions) {
  return checked(c.Papers.import({ subject: 'physics', title: 'Controlled QA ' + id, year: 2026, kind: 'original', source: 'Runtime fixture', minutes: 5, total: (questions || a.questionIds(id)).length,
    questions: (questions || a.questionIds(id).map(qid => a.question(id, qid))).map(q => ({ ...clone(q), type: 'open', points: 1 })) })).paper;
}
function questionFigure(c, node, q) {
  const row = c.PHYSICS_KINEMATICS_FIGURES.questions.find(item => item.question_id === q.id); assert.ok(row, 'question has explicit figure/no-figure policy');
  assert.equal(row.prompt, q.prompt); assert.equal(row.context || '', q.context || '');
  if (row.given) figure(c, node, row.given, 'given');
  else assert.equal(node.querySelector('[data-physics-stage]'), null);
  assert.equal(node.querySelector('[data-physics-stage="solution"]'), null, 'question entry never includes solution figure');
  return row;
}

for (const id of ids) {
  test(id + ': source originals, stable example identity and current three-stage structure', async () => {
    const { c, a } = setup(id), g = c.SCIENCE_GUIDES.guides[id], card = c.Subjects.card('physics', id), raw = a.examples(id), displayed = a.courseExamples(id);
    assert.equal(g.source_examples_first, true); assert.equal(g.examples.length, 2); assert.equal(a.guideUsesScopedReferences(id), true);
    assert.equal(g.examples[0].problem, card.examples[0].zh); assert.equal(g.examples[0].answer, card.examples[0].analysis);
    assert.equal(g.examples[1].problem, card.trainItems[0]); assert.equal(g.examples[1].answer, card.trainItems[1]);
    assert.deepEqual(clone(raw.map(e => e.key)), ['source:0', 'guide:0', 'guide:1']); assert.equal(displayed.length, 2);
    assert.deepEqual(clone(displayed[0].originals.map(e => e.key)), ['source:0', 'guide:0']);
    assert.equal(displayed[0].kind, 'guide'); assert.equal(displayed[0].legacyIndex, 1);
    for (const legacyIndex of [0, 1]) { checked(a.setTeaching(id, { example: legacyIndex }, 1)); assert.equal(a.selectedExample(id).identity, displayed[0].identity); }
    checked(a.setTeaching(id, { example: 0 }, 1)); enter(c, id);
    assert.deepEqual([...c.document.querySelectorAll('nav.science-mode button')].map(b => b.textContent), ['01 讲明白', '02 看怎么用', '03 自己做']);
    assert.equal(c.document.querySelector('.physics-question'), null); await tick();
    click(c, '02 看怎么用'); await tick(); completeExample(c, id, 0);
    click(c, '看下一例的变化 →'); await tick(); completeExample(c, id, 1);
    assert.equal(a.context(id).teaching.exampleKey, displayed[1].identity); assert.equal(a.context(id).teaching.example, displayed[1].legacyIndex);
    const saved = clone(a.context(id)); checked(await c.Store.flush());
    const reloaded = runtime({ mem: c.mem }); enter(reloaded, id); await tick();
    assert.deepEqual(clone(reloaded.SubjectLearning.get('physics').context(id)), saved); completeExample(reloaded, id, 1);
    noAnswers(c, a);
    click(c, '03 自己做'); await tick();
    assert.ok(c.document.querySelector('.physics-question'), 'current optional practice entry works');
    assert.equal(c.document.querySelector('.worked-example'), null); noAnswers(c, a);
  });
  test(id + ': concept and diagram auto-gates save their exact union before complete text', async () => {
    const { c, a } = setup(id), pending = deferred(), before = assessment(c); let flushes = 0;
    c.Store.flush = () => { flushes++; return pending.promise; }; enter(c, id);
    const ps = ['concept', 'diagram'].map(region => panel(c, region)); ps.forEach(p => hidden(p)); await tick(); ps.forEach(p => hidden(p));
    assert.equal(flushes, 2); exactContacts(c, a, id, sources(c, a, id, 'concepts'));
    pending.resolve({ ok: true }); await tick(); completeConcept(c, id); assert.deepEqual(assessment(c), before);
    const saved = evidence(a, id); c.App.rerender(); await tick(); completeConcept(c, id); assert.deepEqual(evidence(a, id), saved, 'rerender deduplicates both regions');
  });
  for (const index of [0, 1]) test(id + ' example ' + (index + 1) + ': known figure precedes gated full steps and exact original-source contacts', async () => {
    const { c, a } = setup(id, 'examples', index), pending = deferred(); c.Store.flush = () => pending.promise; enter(c, id);
    const p = panel(c, 'example'), mapping = exampleFigure(c, id, index); hidden(p);
    const shell = c.document.querySelector('.science-reading');
    if (mapping.given) figure(c, shell, mapping.given, 'given');
    else assert.equal(shell.querySelector('[data-physics-stage="given"]'), null);
    assert.equal(shell.querySelector('[data-physics-stage="solution"]'), null); assert.equal(c.document.querySelector('.worked-steps'), null);
    await tick(); hidden(p); exactContacts(c, a, id, sources(c, a, id, 'examples', index));
    pending.resolve({ ok: true }); await tick(); completeExample(c, id, index);
    const saved = evidence(a, id); c.App.rerender(); await tick(); completeExample(c, id, index); assert.deepEqual(evidence(a, id), saved);
  });
  test(id + ': demonstration and declared cross contacts cannot become independent paper correctness', async () => {
    for (const alreadyStarted of [false, true]) {
      const { c, a } = setup(id, 'examples', 1), expected = sources(c, a, id, 'examples', 1), union = sorted(expected.flatMap(row => row.ids));
      const cross = (c.SCIENCE_GUIDES.guides[id].cross_question_exposures || []).filter(edge => union.includes(edge.question_id));
      const questions = a.questionIds(id).map(qid => a.question(id, qid)).concat(cross.map(edge => a.referenceQuestion(id, edge.question_id)));
      const p = paper(c, a, id, questions); let run = alreadyStarted ? checked(c.Papers.start(p.id)).attempt : null;
      if (run) for (const q of questions) assert.equal(run.fresh[q.id], true);
      enter(c, id); await tick(); completeExample(c, id, 1); assert.ok(union.includes(id + '-practice'));
      for (const q of questions) assert.equal(c.LearningEvidence.seen(q, run && run.id), union.includes(q.id));
      if (!run) { run = checked(c.Papers.start(p.id)).attempt; for (const q of questions) assert.equal(run.fresh[q.id], !union.includes(q.id)); }
      for (const q of questions) run.drafts[q.id] = 'Controlled written response';
      checked(c.Papers.submit(run.id));
      for (const q of questions) { assert.equal(run.responses[q.id].independent, !union.includes(q.id)); assert.equal(run.responses[q.id].correct, null); }
      noAssessment(c);
    }
  });
  test(id + ': practice, paper and remediation use exact question-only figures with answers hidden', async () => {
    const { c, a } = setup(id, 'practice'); a.context(id).teaching.practiceCount = 2; enter(c, id); await tick();
    const qs = a.questionIds(id).map(qid => a.question(id, qid)); assert.equal(c.document.querySelectorAll('.physics-question').length, qs.length);
    for (const q of qs) {
      const node = c.document.querySelector('.physics-question[data-question-id="' + q.id + '"]'); questionFigure(c, node, q);
      const answer = [...node.querySelectorAll('details')].find(p => p.firstElementChild.textContent.startsWith('查看答案与讲解')); hidden(answer);
      assert.equal(node.textContent.includes(q.answer), false, 'practice does not insert answer DOM');
    }
    assert.deepEqual(evidence(a, id), { exposures: {}, exposureQuestions: {}, referenceViews: [] });
    const p = paper(c, a, id, qs), run = checked(c.Papers.start(p.id)).attempt;
    c.Store.get().ui.paperId = p.id; c.Store.get().ui.paperAttempt = run.id; c.App.go('paperStudy');
    for (const q of qs) { const node = c.document.querySelector('.paper-question[data-question-id="' + q.id + '"]'); questionFigure(c, node, q); assert.equal(node.querySelector('.course-feedback'), null); assert.equal(node.textContent.includes(q.answer), false); }
    // A normal Remediation.start selects the alternate original question in this
    // scoped bank; controlled setup avoids claiming objective-check coverage.
    for (const q of qs) {
      const other = qs.find(x => x.id !== q.id), rid = 'controlled-remedy:' + q.id;
      const remedy = c.Remediation.ensure(rid, 'physics', other, { kind: 'paper', title: 'Controlled QA source', attempt: run.id, paper: p.id });
      const actualPool = c.LearningEvidence.pool; c.LearningEvidence.pool = () => [q];
      checked(c.Remediation.start(rid)); c.LearningEvidence.pool = actualPool;
      assert.equal(remedy.active.question.id, q.id); c.StudyUI.openRemedy(rid);
      questionFigure(c, c.document.querySelector('#view'), q);
      const answer = [...c.document.querySelectorAll('#view details')].find(p => p.firstElementChild.textContent === '查看答案与讲解'); assert.ok(answer); assert.ok(!answer.open);
      assert.equal(visibleText(c.document.querySelector('#view')).includes(q.answer), false, 'remediation reference remains inside closed details');
      assert.equal(remedy.active.submittedAt, ''); assert.equal(remedy.active.independent, false);
    }
    noAssessment(c);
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

test('Exact review-file region matrix, aggregate union and fixed figure keys cover only the five new lessons', () => {
  const reviewed = JSON.parse(fs.readFileSync(path.join(root, matrixPath), 'utf8')), c = runtime(), a = c.SubjectLearning.get('physics');
  assert.deepEqual(Object.keys(reviewed).sort(), ids.slice().sort());
  for (const id of ids) {
    const g = c.SCIENCE_GUIDES.guides[id], maps = [g.concept_review_question_ids, ...g.example_review_question_ids, g.diagram.review_question_ids];
    assert.equal(maps.length, 4); assert.deepEqual(clone(maps).map(sorted), ['concept','example0','example1','diagram'].map(region => sorted(reviewed[id].regions[region])));
    assert.deepEqual(sorted(clone(g.review_question_ids)), sorted(maps.flat()));
    for (const [region, actual] of [['concept', g.concept_cross_question_exposures], ['diagram', g.diagram_cross_question_exposures], ['example0', g.example_cross_question_exposures[0]], ['example1', g.example_cross_question_exposures[1]]]) assert.deepEqual(clone(actual), reviewed[id].cross[region]);
    for (const index of [0, 1]) {
      const item = exampleFigure(c, id, index); assert.ok(item.solution);
      assert.equal(c.PhysicsKinematicsDiagrams.preview({ problem: item.problem + ' changed' }), null);
      assert.equal(c.TeachingDiagrams.render({ kind: 'physics-kinematics', source: 'unapproved', key: item.solution }), null);
    }
    for (const qid of a.questionIds(id)) {
      const q = a.question(id, qid); assert.ok(c.PHYSICS_KINEMATICS_FIGURES.questions.some(row => row.question_id === qid));
      assert.equal(c.PhysicsKinematicsDiagrams.question({ ...clone(q), prompt: q.prompt + ' changed' }), null);
      assert.equal(c.PhysicsKinematicsDiagrams.question({ ...clone(q), context: (q.context || '') + ' changed' }), null);
    }
  }
  for (const key of ['__proto__', 'constructor', 'not-a-figure', 'https://invalid.example/figure.svg']) assert.equal(c.TeachingDiagrams.render({ kind: 'physics-kinematics', source: 'fixed-physics-kinematics', key }), null);
});

test('Existing target history, drafts and progress survive new lesson cross contacts and refresh', async () => {
  const catalog = runtime(); let exercised = 0;
  for (const id of ids) {
    for (const edge of catalog.SCIENCE_GUIDES.guides[id].cross_question_exposures || []) {
      const c = runtime(), a = c.SubjectLearning.get('physics'), target = a.context(edge.knowledge_id);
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
      checked(await c.Store.flush()); assert.deepEqual(clone(runtime({ mem: c.mem }).SubjectLearning.get('physics').state()), clone(a.state())); noAssessment(c);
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


for (const id of ids) {
  test(id + ': historical contacts survive retry/refresh; new ID alone is not fresh but a genuinely new item is', async () => {
    const { c, a } = setup(id); enter(c, id); await tick(); completeConcept(c, id);
    const allSources = sources(c, a, id, 'concepts');
    click(c, '02 看怎么用'); await tick(); completeExample(c, id, 0); allSources.push(...sources(c, a, id, 'examples', 0));
    click(c, '看下一例的变化 →'); await tick(); completeExample(c, id, 1); allSources.push(...sources(c, a, id, 'examples', 1));
    exactContacts(c, a, id, allSources);
    const union = sorted(allSources.flatMap(row => row.ids)); assert.ok(union.length);
    const originals = union.map(qid => clone(a.referenceQuestion(id, qid))), oldEvidence = evidence(a, id);
    checked(a.conceptReview(id, 'understood', 1)); checked(a.retry(id, 1));
    assert.equal(a.context(id).round, 2); assert.deepEqual(evidence(a, id), { exposures: {}, exposureQuestions: {}, referenceViews: [] });
    assert.deepEqual(clone(a.context(id).history[0].referenceViews), oldEvidence.referenceViews);
    checked(await c.Store.flush());
    const reloaded = runtime({ mem: c.mem }), learner = reloaded.SubjectLearning.get('physics');
    assert.equal(learner.context(id).round, 2);
    assert.deepEqual(clone(learner.context(id).history[0].referenceViews), oldEvidence.referenceViews);
    for (const q of originals) assert.equal(reloaded.LearningEvidence.seen(q), true, 'archived own/cross contact persists: ' + q.id);
    const original = originals[0];
    const alias = { ...clone(original), id: 'CONTROLLED-ALIAS-' + id };
    const fresh = { ...clone(original), id: 'CONTROLLED-NEW-' + id, prompt: 'Controlled genuinely distinct transfer question: ' + id, answer: 'Controlled new answer' };
    assert.equal(reloaded.LearningEvidence.seen(alias), true, 'same prompt/context under new ID remains seen');
    assert.equal(reloaded.LearningEvidence.seen(fresh), false, 'different ID and problem retains freshness');
    const p = paper(reloaded, learner, id, [original, alias, fresh]), run = checked(reloaded.Papers.start(p.id)).attempt;
    assert.deepEqual(clone(run.fresh), { [original.id]: false, [alias.id]: false, [fresh.id]: true });
    for (const q of [original, alias, fresh]) run.drafts[q.id] = 'Controlled open response';
    checked(reloaded.Papers.submit(run.id));
    assert.equal(run.responses[original.id].independent, false); assert.equal(run.responses[alias.id].independent, false);
    assert.equal(run.responses[fresh.id].independent, true);
    for (const q of [original, alias, fresh]) assert.equal(run.responses[q.id].correct, null, 'open answer remains ungraded');
    noAssessment(reloaded);
  });
}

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
      assert.equal(c.Subjects.progress('physics', edge.knowledge_id, 'courses'), 'new');
      assert.equal(a.context(edge.knowledge_id).referenceOnly, true); noAnswers(c, a); exercised++;
    }
  }
  assert.ok(exercised, 'at least one current-stage cross contact exercised');
});

for (const id of ids) test(id + ': mother material fingerprints survive import, retry and refresh without adding bank questions', async () => {
  const { c, a } = setup(id, 'examples', 0), g = c.SCIENCE_GUIDES.guides[id];
  const receipt = g.examples[0].reference_examples.find(row => row.knowledge_id === id);
  assert.ok(receipt); assert.equal(a.data.questions[receipt.question_id], undefined);
  const alias = { ...clone(receipt.snapshot), id: 'IMPORTED-MOTHER-' + id };
  assert.equal(c.LearningEvidence.seen(alias), false);
  c.PhysicsKinematicsDiagrams.preview(g.examples[0]);
  assert.equal(c.LearningEvidence.seen(alias), false, 'given preview alone has no side effect');
  enter(c, id); await tick(); completeExample(c, id, 0);
  assert.equal(c.LearningEvidence.seen(alias), true);
  assert.ok(a.context(id).referenceViews.some(view => (view.materialSnapshot.example || {}).reference_examples));
  assert.equal(a.questionIds(id).length, 2); assert.equal(a.data.questions[receipt.question_id], undefined);
  checked(a.conceptReview(id, 'understood', 1)); checked(a.retry(id, 1)); checked(await c.Store.flush());
  const reload = runtime({mem:c.mem}); assert.equal(reload.LearningEvidence.seen(alias), true);
  const changed = {...alias, id:'NEW-MOTHER-'+id, prompt:alias.prompt+' plus a distinct physical condition'};
  assert.equal(reload.LearningEvidence.seen(changed), false); noAssessment(c);
});

test('Region-specific cross scopes stay partial when another region supplies the core; malformed strengths fail closed', () => {
  const c = runtime(), a = c.SubjectLearning.get('physics'), id = 'PHY-MECH-0029', g = c.SCIENCE_GUIDES.guides[id];
  const qid = 'PHY-MECH-0026-check', edge = g.cross_question_exposures.find(row => row.question_id===qid);
  assert.equal(edge.scope,'core-answer');
  checked(a.exposeExample(id,'guide:1',1));
  const target = a.context('PHY-MECH-0026');
  assert.equal(target.referenceViews.find(v=>v.questionIds.includes(qid)).scope,'partial-answer');
  checked(a.exposeGuideRegion(id,'concept',1));
  assert.equal(target.referenceViews.find(v=>v.source.includes('guide-concept:') && v.questionIds.includes(qid)).scope,'core-answer');
  const clean = runtime(), learner = clean.SubjectLearning.get('physics');
  clean.SCIENCE_GUIDES.guides[id].example_cross_question_exposures[1].find(row=>row.question_id===qid).scope='invalid';
  assert.equal(learner.exposeGuideRegion(id,'concept',1).ok,false);
  assert.deepEqual(evidence(learner,id),{exposures:{},exposureQuestions:{},referenceViews:[]});
});

test('Invalid original-example fingerprint cannot save any receipt or reveal a solution', async () => {
  const id=ids[0], {c,a}=setup(id,'examples',0);
  c.SCIENCE_GUIDES.guides[id].examples[0].reference_examples[0].snapshot.prompt+=' changed';
  enter(c,id); await tick(); hidden(panel(c,'example'));
  assert.equal(a.context(id).referenceViews.length,0, 'validate the whole merged guide before saving any source variant');
  assert.equal(c.document.querySelector('[data-physics-stage="solution"]'),null);
});

test('Optional legacy receipt fields cannot crash or contaminate freshness; only explicitly versioned mother receipts are interpreted', async () => {
  const c=runtime(), a=c.SubjectLearning.get('physics'), id=ids[0], original=clone(a.question(id,id+'-practice'));
  const fields=[{},[null],[5],[{question_id:original.id,snapshot:original}],null];
  for (const field of fields) {
    const ctx=a.context(id); ctx.referenceViews=[{source:'legacy-extension',at:'2026-09-30',snapshots:{},questionIds:[],materialSnapshot:{reference_examples:field}}];
    assert.equal(c.LearningEvidence.seen(original),false);
    ctx.referenceViews[0].materialSnapshot.reference_examples_contract='physics-energy-orbits-power-five-v1';
    if (!Array.isArray(field) || field[0]===null || typeof field[0]!=='object') assert.equal(c.LearningEvidence.seen(original),false);
  }
  a.context(id).referenceViews=[{source:'legacy-extension',at:'2026-09-30',snapshots:{},questionIds:[],materialSnapshot:{reference_examples:{keep:true},example:{reference_examples:[null]}}}];
  const before=clone(a.context(id).referenceViews); checked(await c.Store.flush());
  const reload=runtime({mem:c.mem}); assert.equal(reload.LearningEvidence.seen(original),false);
  assert.deepEqual(clone(reload.SubjectLearning.get('physics').context(id).referenceViews),before);
});

for(const id of ids) test(id+': retained source-only exposure API writes a versioned mother receipt',()=>{
  const c=runtime(),a=c.SubjectLearning.get('physics'),source=a.examples(id).find(row=>row.key==='source:0');
  assert.ok(source); checked(a.exposeExample(id,'source:0',1));
  const original=c.SCIENCE_GUIDES.guides[id].examples[0].reference_examples.find(row=>row.knowledge_id===id).snapshot;
  assert.equal(c.LearningEvidence.seen({...clone(original),id:'SOURCE-ALIAS-'+id}),true);
  assert.deepEqual(clone(a.questionIds(id)),[id+'-practice',id+'-check']); noAssessment(c);
});

for (const id of ids) test(id+': whole-guide exposure API retains original mother fingerprints',()=>{
  const c=runtime(),a=c.SubjectLearning.get('physics'),g=c.SCIENCE_GUIDES.guides[id];
  checked(a.exposeGuide(id,1));
  for(const ref of g.reference_examples) assert.equal(c.LearningEvidence.seen({...clone(ref.snapshot),id:'WHOLE-GUIDE-ALIAS-'+ref.question_id}),true);
  assert.equal(a.context(id).readDone,false);noAssessment(c);
});

test('Sparse or missing mother declarations fail closed before the merged source variant saves',async()=>{
  const id=ids[0],{c,a}=setup(id,'examples',0);
  c.SCIENCE_GUIDES.guides[id].examples[0].reference_examples=new Array(1);
  enter(c,id);await tick();hidden(panel(c,'example'));assert.equal(a.context(id).referenceViews.length,0);
});

test('Null, non-array and missing own-mother metadata remain readable but fail closed without source receipts',()=>{
  for(const value of [[null],{},[]]){
    const c=runtime(),a=c.SubjectLearning.get('physics'),id=ids[0];
    c.SCIENCE_GUIDES.guides[id].examples[0].reference_examples=value;
    assert.doesNotThrow(()=>a.examples(id));assert.equal(a.exposeExample(id,'source:0',1).ok,false);
    assert.equal(a.context(id).referenceViews.length,0);
  }
});

(async () => {
  const results = [];
  for (const { name, run } of tests) {
    try { await run(); results.push({ name, status: 'passed' }); console.log('PASS ' + name); }
    catch (error) { results.push({ name, status: 'failed', error: error.stack || String(error) }); console.error('FAIL ' + name); console.error(error); process.exitCode = 1; }
  }
  const summary = { suite: 'physics-energy-orbits-runtime', generated_at: new Date().toISOString(), passed: results.filter(r => r.status === 'passed').length, failed: results.filter(r => r.status === 'failed').length, total: results.length,
    controlled_dom: true, real_browser: false, native_indexeddb: false, full_repository_suite: false,
    region_matrix_review_status: process.env.QA_MATRIX_REVIEW_STATUS || 'Semantic review status is not asserted by this runtime suite; exact file agreement is tested.',
    scope: { lesson_ids: ids, ui: 'current three-stage', stages: ['concepts', 'examples', 'practice'], entrypoints: ['course practice', 'paper', 'controlled open-question remediation'] },
    limitations: ['This recovery run does not include a real browser session; historical browser-block reports are not reused as current observations.', 'The supplied DOM harness excludes native IndexedDB and full app startup.', 'No real-browser, visual layout, mobile or Windows/WebView2 validation.', 'Remediation retains the existing closed-details answer contract; it does not use the course durable-save reference gate.'],
    checked_inputs: ['tools/tests/physics-energy-orbits-runtime.cjs', 'tools/tests/recovery-dom-runtime.cjs', matrixPath, 'index.html', 'js/core/subjects.js', 'js/core/learning_checks.js', 'js/core/papers.js', 'js/core/remediation.js', 'js/ui/pages-physics.js', 'js/ui/reference-panels.js', 'js/ui/pages-papers.js', 'js/ui/pages-study-flow.js', 'js/ui/physics-kinematics-diagrams.js', 'js/data/scienceGuides.js', 'js/data/physicsKinematicsFigures.js'], results };
  if (process.env.QA_REPORT) fs.writeFileSync(process.env.QA_REPORT, JSON.stringify(summary, null, 2) + '\n');
  console.log(JSON.stringify(summary));
})();
