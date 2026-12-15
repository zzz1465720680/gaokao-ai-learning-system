/* WRITE-0028: actual UI scripts in a controlled DOM, no browser or network. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runtime, clone, click, open, body, tick, deferred } = require('./recovery-dom-runtime.cjs');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../content/writing_continuation_reading_revision.json')));
const B = JSON.parse(fs.readFileSync(path.join(__dirname, '../content/writing_continuation_reading_baseline.json')));
const kid = D.knowledge_id, key = 'K:' + kid, ids = D.guide.review_question_ids;
const [shortId, noraId, carId] = ids;
const mids = Object.keys(D.guide.material_review_question_ids);
const tests = [];
function test(name, run) { tests.push({ name, run }); }
function evidence(c) {
  const s = c.Store.get();
  return clone({ attempts: s.question_attempts, mastery: s.kbMastery, evidence: s.masteryEvidence, review: s.reviewQueue, wrong: s.wrongQuestions });
}
function exposed(c) { return ids.map(id => c.LearningEvidence.seen(c.COURSE_CONTENT.questions[id])); }
function flags(qids) { return ids.map(id => qids.includes(id)); }
function guide(c) { return c.TEACHING_GUIDES.guides[kid]; }
function currentQuestion(c, id) { return c.COURSE_CONTENT.questions[id]; }
function start(c) { c.renderLesson(kid); click(c, '04 我想练一练'); return c.CourseContent.context(key); }
function gate(c, index = 2) {
  const s = c.TeachingUI.state(kid); s.stage = 'examples'; s.example = index;
  c.renderLesson(kid); return c.document.querySelector('.worked-reference');
}
function close(c, panel) { panel.open = false; panel.dispatchEvent(new c.Event('toggle')); }
function materialPanel(c, mid, location, hintResult = true) {
  const ref = c.CourseContent.materialContent(c.COURSE_CONTENT.materials[mid]).find(x => x.type === 'reference');
  assert.ok(ref); let calls = 0;
  const hint = () => { calls++; return hintResult; }; hint.current = () => true;
  const panel = c.CourseUI.content(ref, location, hint);
  c.document.getElementById('view').replaceChildren(panel);
  return { panel, calls: () => calls };
}
function daily(c, id = noraId) {
  const lesson = c.Lesson.prepare(9).lesson;
  const task = lesson.tasks.find(t => t.source_task_id === 'd9-b1-t1');
  const step = task.steps.find(s => s.questions.length);
  assert.ok(task && step);
  task.steps.filter(s => !s.questions.length).forEach(s => s.status = 'COMPLETED');
  if (!task.knowledge_ids.includes(kid)) task.knowledge_ids.push(kid);
  step.questions = [clone(currentQuestion(c, id))];
  lesson.cursor = { taskId: task.task_id, stepId: step.step_id };
  c.__lessonDay = 9; c.Store.get().ui.lessonDay = 9; c.currentPage = 'lesson';
  return { lesson, task, step };
}

test('Concept stage explains evidence reading before optional work, without answers or mastery', () => {
  const c = runtime(), before = evidence(c);
  c.LearningUI.openCourse('english', kid);
  const view = c.document.getElementById('view');
  assert.ok(view.textContent.includes(D.guide.hook));
  for (const item of D.guide.concepts) {
    assert.ok(view.textContent.includes(item.title)); assert.ok(view.textContent.includes(item.body));
  }
  assert.ok(view.textContent.includes('4 个完整示例'));
  assert.ok(view.textContent.includes(D.guide.source));
  assert.equal(view.querySelectorAll('textarea,.course-question').length, 0);
  assert.equal(view.textContent.includes('[object Object]'), false);
  assert.deepEqual(exposed(c), [false, false, false]);
  assert.deepEqual(evidence(c), before);
});

test('All four examples render in order with all thirty explanation steps in both themes', async () => {
  for (const theme of ['light', 'dark']) {
    const c = runtime(), before = evidence(c); c.Store.get().ui.theme = theme;
    c.renderLesson(kid); click(c, '02 跟着例题'); let steps = 0;
    for (let i = 0; i < D.guide.examples.length; i++) {
      const e = D.guide.examples[i], panel = c.document.querySelector('.worked-reference');
      if (i < 2) assert.equal(panel, null);
      else { assert.ok(panel); assert.equal(panel.querySelector('.worked-example'), null); open(c, panel); await tick(); }
      const article = c.document.querySelector('.worked-example'); assert.ok(article);
      for (const name of ['title', 'problem', 'answer', 'transfer']) assert.ok(article.textContent.includes(e[name]), `${i}: ${name}`);
      const rows = [...article.querySelectorAll('.worked-steps > li')];
      assert.equal(rows.length, e.steps.length);
      rows.forEach((row, j) => { assert.ok(row.textContent.includes(e.steps[j].title)); assert.ok(row.textContent.includes(e.steps[j].body)); });
      assert.equal(article.textContent.includes('[object Object]'), false);
      steps += rows.length; click(c, '还没懂，换个例子');
    }
    assert.equal(steps, 30); assert.equal(c.TeachingUI.state(kid).example, 0);
    assert.deepEqual(evidence(c), before);
  }
});

test('Both old saved example positions retain their original English and Chinese anchors', () => {
  for (const index of [0, 1]) {
    const c = runtime(), ctx = c.CourseContent.context(key);
    ctx.teaching = { stage: 'examples', example: index, practiceCount: 1, selfCheck: 'uncertain', visited: { examples: '2026-09-30' } };
    const before = clone(ctx.teaching); c.renderLesson(kid);
    const article = c.document.querySelector('.worked-example'); assert.ok(article);
    assert.ok(article.textContent.includes(B.source_before.examples[index].en));
    assert.ok(article.textContent.includes(B.source_before.examples[index].zh));
    assert.deepEqual(clone(c.TeachingUI.state(kid)), before);
    assert.deepEqual(exposed(c), [false, false, false]);
  }
});

test('Comparison stage displays every contrast, pitfall and recap and navigates to optional practice', () => {
  const c = runtime(), before = evidence(c); c.renderLesson(kid); click(c, '03 对比与易错');
  const view = c.document.getElementById('view'), contrasts = [...view.querySelectorAll('.contrast-card')];
  assert.equal(contrasts.length, D.guide.contrasts.length);
  contrasts.forEach((node, i) => Object.values(D.guide.contrasts[i]).forEach(value => assert.ok(node.textContent.includes(value))));
  [...D.guide.pitfalls, ...D.guide.recap].forEach(text => assert.ok(view.textContent.includes(text)));
  for (const id of ids) assert.equal(view.textContent.includes(currentQuestion(c, id).answer), false);
  assert.equal(view.querySelector('.worked-example'), null); assert.deepEqual(exposed(c), [false, false, false]);
  click(c, '我想练一练（自愿）'); assert.equal(c.document.querySelectorAll('.course-question').length, 1);
  assert.equal(c.document.querySelectorAll('input[type=radio]').length, 0);
  assert.ok(c.document.querySelector('.course-question').textContent.includes(B.questions[shortId].prompt));
  click(c, '回到讲解'); assert.equal(c.TeachingUI.state(kid).stage, 'concepts');
  assert.deepEqual(evidence(c), before);
});

test('Different and incomplete continuations remain ungraded, with no exact-template scoring or duplicate overwrite', () => {
  for (const answer of ['Nora kept the form safe and asked the office about the deadline.', 'We checked the connection, but we still needed another test.', 'I need to finish my continuation.']) {
    const c = runtime(); start(c);
    for (const id of ids) {
      const result = c.CourseContent.submit(key, id, answer); assert.ok(result.ok);
      assert.equal(result.response.correct, null); assert.equal(result.response.graded, false);
      assert.equal(result.response.purpose, 'PRACTICE');
      assert.equal(c.CourseContent.submit(key, id, 'replacement').already, true);
      assert.equal(c.CourseContent.context(key).responses[id].value, answer);
      const attempt = c.Store.get().question_attempts.find(a => a.question_id === id);
      assert.equal(attempt.snapshot.answer, currentQuestion(c, id).answer);
      assert.equal(attempt.snapshot.explain, currentQuestion(c, id).explain);
    }
    assert.equal(c.Store.get().question_attempts.length, 3);
    assert.equal(Object.keys(c.Store.get().kbMastery).length, 0);
    assert.equal(Object.keys(c.Store.get().masteryEvidence).length, 0);
  }
});

test('Self-assessment is separate from completed open work and cannot establish formal mastery', () => {
  const c = runtime(); c.renderLesson(kid); click(c, '我理解了');
  assert.equal(c.TeachingUI.state(kid).selfCheck, 'understood'); assert.equal(c.Store.get().question_attempts.length, 0);
  const ctx = start(c); assert.equal(c.CourseContent.finish(key).ok, false);
  assert.equal(c.CourseContent.submit(key, shortId, '').ok, false);
  for (const id of ids) assert.ok(c.CourseContent.submit(key, id, currentQuestion(c, id).answer).ok);
  ctx.reflection = '我会区分原文明说、合理推断和自己补写的内容，再核对两个段首。';
  assert.ok(c.CourseContent.finish(key).ok); assert.equal(ctx.evaluation, 'SUBMITTED_PENDING_REVIEW');
  assert.equal(Object.keys(c.Store.get().kbMastery).length, 0); assert.equal(Object.keys(c.Store.get().masteryEvidence).length, 0);
  assert.ok(c.Store.get().question_attempts.every(a => a.correct === null && a.graded === false));
});

test('Failed writes preserve teaching position, self-assessment, responses and historical evidence', () => {
  const c = runtime(); c.renderLesson(kid); const before = clone(c.TeachingUI.state(kid));
  c.failWrites(true); click(c, '02 跟着例题'); assert.deepEqual(clone(c.TeachingUI.state(kid)), before);
  click(c, '我理解了'); assert.deepEqual(clone(c.TeachingUI.state(kid)), before);
  c.failWrites(false); start(c); const old = evidence(c); c.failWrites(true);
  assert.equal(c.CourseContent.submit(key, noraId, 'Unsaved draft.').ok, false);
  assert.equal(c.CourseContent.context(key).responses[noraId], undefined); assert.deepEqual(evidence(c), old);
});

test('Practice result references remain hidden through pending flush, failure and detachment', async () => {
  for (const mode of ['success', 'flush', 'detach']) {
    const c = runtime(); start(c); c.CourseContent.submit(key, noraId, 'My different continuation.');
    const before = evidence(c), wait = deferred(); c.Store.flush = () => wait.promise; c.App.rerender();
    const panel = c.document.querySelector(`[data-question-id="${noraId}"] details`); assert.ok(panel);
    open(c, panel); await tick(); assert.equal(body(panel).hidden, true);
    if (mode === 'detach') panel.remove(); wait.resolve({ ok: mode !== 'flush' }); await tick();
    assert.equal(body(panel).hidden, mode !== 'success');
    if (mode === 'success') {
      assert.ok(body(panel).textContent.includes(currentQuestion(c, noraId).answer));
      assert.ok(body(panel).textContent.includes(currentQuestion(c, noraId).explain));
      assert.ok(body(panel).textContent.includes('开放题未自动评分'));
    }
    assert.deepEqual(evidence(c), before);
  }
});

test('Each mapped example records only its declared originals before constructing content and survives reload', async () => {
  for (const index of [2, 3]) {
    const c = runtime(), before = evidence(c), panel = gate(c, index), wait = deferred(); let flushes = 0;
    assert.ok(panel); assert.equal(panel.querySelector('.worked-example'), null); assert.equal(body(panel).textContent, '');
    c.Store.flush = () => { flushes++; return wait.promise; };
    open(c, panel); open(c, panel); await tick();
    assert.deepEqual(exposed(c), flags(D.guide.example_review_question_ids[index])); assert.equal(flushes, 1);
    assert.equal(body(panel).hidden, true); assert.equal(body(panel).textContent, '');
    wait.resolve({ ok: true }); await tick(); assert.equal(body(panel).hidden, false);
    assert.ok(panel.textContent.includes(D.guide.examples[index].answer)); assert.deepEqual(evidence(c), before);
    const saved = clone(c.CourseContent.context(key).exposureQuestions);
    close(c, panel); open(c, panel); await tick(); assert.equal(flushes, 2);
    assert.deepEqual(clone(c.CourseContent.context(key).exposureQuestions), saved);
    c.Store.save(true); const n = runtime({ mem: c.mem });
    assert.deepEqual(exposed(n), flags(D.guide.example_review_question_ids[index]));
  }
});

test('First two examples remain unexposed while sequential complete examples accumulate exactly three originals', async () => {
  const c = runtime();
  for (const index of [0, 1]) {
    assert.equal(gate(c, index), null); assert.ok(c.document.querySelector('.worked-example'));
    assert.deepEqual(exposed(c), [false, false, false]);
  }
  open(c, gate(c, 2)); await tick(); assert.deepEqual(exposed(c), [true, true, false]);
  open(c, gate(c, 3)); await tick(); assert.deepEqual(exposed(c), [true, true, true]);
  assert.deepEqual(Object.keys(c.CourseContent.context(key).exposureQuestions).sort(), [...ids].sort());
  assert.equal(c.Store.get().question_attempts.length, 0);
});

test('Question aliases with the same prompt and material context cannot escape prior exposure', async () => {
  for (const index of [2, 3]) {
    const c = runtime(); open(c, gate(c, index)); await tick();
    for (const id of ids) {
      const alias = clone(currentQuestion(c, id)); alias.id = alias.question_id = 'COPY-' + id;
      alias.family_id = 'UNRELATED-FAMILY-' + id;
      assert.equal(c.LearningEvidence.seen(alias), D.guide.example_review_question_ids[index].includes(id), id);
      alias.prompt += ' A genuinely different requirement.';
      assert.equal(c.LearningEvidence.seen(alias), false);
    }
  }
});

test('Invalid example mappings fail closed for missing coverage, duplicate IDs, wrong owner and malformed rows', () => {
  const mutations = [
    (c, g) => g.review_question_ids.pop(),
    (c, g) => g.example_review_question_ids.pop(),
    (c, g) => { g.example_review_question_ids[2] = ['invalid']; },
    (c, g) => g.review_question_ids.push(shortId),
    (c, g) => { g.example_review_question_ids[2] = [shortId]; },
    (c, g) => g.example_review_question_ids[2].push(shortId),
    (c, g) => { g.example_review_question_ids[0] = null; },
    c => { currentQuestion(c, noraId).knowledge_id = 'WRITE-0027'; }
  ];
  for (const mutate of mutations) {
    const c = runtime(); mutate(c, guide(c)); assert.equal(gate(c), null);
    assert.equal(c.document.querySelector('.worked-example'), null); assert.deepEqual(exposed(c), [false, false, false]);
  }
});

test('Write, failed/pending/rejected/missing flush never construct mapped examples and valid retries recover', async () => {
  for (const index of [2, 3]) for (const mode of ['write', 'flush', 'pending', 'reject', 'missing']) {
    const c = runtime(), panel = gate(c, index), flush = c.Store.flush;
    if (mode === 'write') c.failWrites(true);
    else if (mode === 'missing') delete c.Store.flush;
    else c.Store.flush = () => mode === 'reject' ? Promise.reject(Error('blocked')) : Promise.resolve({ ok: mode === 'pending', pending: mode === 'pending' });
    open(c, panel); await tick(); assert.equal(panel.open, false); assert.equal(body(panel).hidden, true);
    assert.equal(panel.querySelector('.worked-example'), null);
    if (mode === 'write') assert.deepEqual(exposed(c), [false, false, false]);
    c.failWrites(false); c.Store.flush = flush; open(c, panel); await tick();
    assert.equal(body(panel).hidden, false); assert.deepEqual(exposed(c), flags(D.guide.example_review_question_ids[index]));
  }
});

test('Closing, navigation, changed guide/question and a new round prevent late example disclosure', async () => {
  for (const index of [2, 3]) for (const mode of ['close', 'detach', 'guide', 'question', 'round']) {
    const c = runtime(), panel = gate(c, index), wait = deferred(); c.Store.flush = () => wait.promise;
    open(c, panel); await tick();
    if (mode === 'close') close(c, panel);
    if (mode === 'detach') panel.remove();
    if (mode === 'guide') guide(c).examples[index].answer += 'changed';
    if (mode === 'question') currentQuestion(c, D.guide.example_review_question_ids[index][0]).explain += 'changed';
    if (mode === 'round') c.CourseContent.retry(key);
    wait.resolve({ ok: true }); await tick(); assert.equal(panel.querySelector('.worked-example'), null); assert.equal(body(panel).hidden, true);
    if (mode === 'detach') { c.document.getElementById('view').append(panel); open(c, panel); await tick(); assert.equal(body(panel).hidden, false); }
  }
});

test('Closing and reopening a pending example ignores the first flush until the newer request is saved', async () => {
  for (const index of [2, 3]) {
    const c = runtime(), panel = gate(c, index), first = deferred(), second = deferred(); let flushes = 0;
    c.Store.flush = () => (++flushes === 1 ? first.promise : second.promise);
    open(c, panel); await tick(); close(c, panel); open(c, panel); await tick(); assert.equal(flushes, 2);
    first.resolve({ ok: true }); await tick();
    assert.equal(body(panel).hidden, true); assert.equal(panel.querySelector('.worked-example'), null);
    second.resolve({ ok: true }); await tick(); assert.equal(body(panel).hidden, false);
    assert.ok(panel.querySelector('.worked-example'));
    assert.deepEqual(exposed(c), flags(D.guide.example_review_question_ids[index]));
  }
});

test('Only viewed mapped originals become REVIEW on later submission and remain review after retry', async () => {
  for (const index of [2, 3]) {
    const c = runtime(); open(c, gate(c, index)); await tick();
    for (const id of ids) {
      const result = c.CourseContent.submit(key, id, 'A different answer to review.'); assert.ok(result.ok);
      assert.equal(result.response.purpose, D.guide.example_review_question_ids[index].includes(id) ? 'REVIEW' : 'PRACTICE');
      assert.equal(result.response.correct, null); assert.equal(result.response.graded, false);
    }
    const before = evidence(c); assert.ok(c.CourseContent.retry(key).ok); assert.deepEqual(evidence(c), before);
    const result = c.CourseContent.submit(key, ids[0], 'Second-round evidence notes.');
    assert.ok(result.ok); assert.equal(result.response.purpose, 'REVIEW'); assert.equal(result.response.correct, null);
    assert.equal(Object.keys(c.Store.get().kbMastery).length, 0); assert.equal(Object.keys(c.Store.get().masteryEvidence).length, 0);
  }
});

test('Failure on the second Nora exposure never constructs content or flushes; retry retains the first evidence', async () => {
  const c = runtime(), panel = gate(c), before = evidence(c), record = c.CourseContent.exposeQuestion, flush = c.Store.flush;
  let calls = 0, flushes = 0;
  c.CourseContent.exposeQuestion = function (id, q) { calls++; return calls === 2 ? { ok: false, reason: 'Injected second exposure failure' } : record(id, q); };
  c.Store.flush = function () { flushes++; return flush(); };
  open(c, panel); await tick(); assert.equal(calls, 2); assert.equal(flushes, 0);
  assert.equal(panel.open, false); assert.equal(body(panel).hidden, true); assert.equal(panel.querySelector('.worked-example'), null);
  assert.deepEqual(exposed(c), [true, false, false]); assert.deepEqual(evidence(c), before);
  const first = clone(c.CourseContent.context(key).exposureQuestions[shortId]);
  open(c, panel); await tick(); assert.equal(calls, 4); assert.equal(flushes, 1); assert.equal(body(panel).hidden, false);
  assert.deepEqual(exposed(c), [true, true, false]); assert.deepEqual(clone(c.CourseContent.context(key).exposureQuestions[shortId]), first);
  assert.deepEqual(evidence(c), before);
});

test('Material maps expose precise subsets across course, material and daily locations before visibility', async () => {
  for (const mid of mids) for (const location of [key, 'M:' + mid, 'DAY:9']) {
    const c = runtime(), before = evidence(c), data = clone([c.COURSE_CONTENT.questions, c.COURSE_CONTENT.materials]);
    const { panel, calls } = materialPanel(c, mid, location), wait = deferred();
    c.Store.flush = () => wait.promise; assert.deepEqual(exposed(c), [false, false, false]);
    open(c, panel); await tick(); assert.equal(body(panel).hidden, true); assert.equal(calls(), 1);
    assert.deepEqual(exposed(c), flags(D.guide.material_review_question_ids[mid]));
    wait.resolve({ ok: true }); await tick(); assert.equal(body(panel).hidden, false);
    assert.ok(body(panel).textContent.includes(c.COURSE_CONTENT.materials[mid].model));
    assert.deepEqual(evidence(c), before); assert.deepEqual(clone([c.COURSE_CONTENT.questions, c.COURSE_CONTENT.materials]), data);
    close(c, panel); open(c, panel); await tick(); assert.equal(calls(), 2);
    assert.deepEqual(exposed(c), flags(D.guide.material_review_question_ids[mid]));
  }
});

test('Material write and durable-flush failures remain hidden and a failed daily callback adds no exposure', async () => {
  for (const mid of mids) for (const mode of ['write', 'flush', 'pending', 'reject', 'missing']) {
    const c = runtime(), { panel } = materialPanel(c, mid, 'DAY:9'), flush = c.Store.flush, before = evidence(c);
    if (mode === 'write') c.failWrites(true);
    else if (mode === 'missing') delete c.Store.flush;
    else c.Store.flush = () => mode === 'reject' ? Promise.reject(Error('blocked')) : Promise.resolve({ ok: mode === 'pending', pending: mode === 'pending' });
    open(c, panel); await tick(); assert.equal(body(panel).hidden, true); assert.equal(panel.open, false);
    if (mode === 'write') assert.deepEqual(exposed(c), [false, false, false]);
    assert.deepEqual(evidence(c), before); c.failWrites(false); c.Store.flush = flush; open(c, panel); await tick();
    assert.equal(body(panel).hidden, false); assert.deepEqual(exposed(c), flags(D.guide.material_review_question_ids[mid]));
  }
  for (const mid of mids) {
    const c = runtime(), { panel } = materialPanel(c, mid, 'DAY:9', false);
    open(c, panel); await tick(); assert.equal(body(panel).hidden, true); assert.deepEqual(exposed(c), [false, false, false]);
  }
});

test('Material mappings reject missing, duplicate, wrong-owner or incomplete original coverage', async () => {
  const mutations = [
    (c, mid) => { guide(c).material_review_question_ids[mid] = []; },
    (c, mid) => guide(c).material_review_question_ids[mid].push(guide(c).material_review_question_ids[mid][0]),
    (c, mid) => { guide(c).material_review_question_ids[mid] = ['CW-07-Q01']; },
    (c, mid) => { guide(c).material_review_question_ids[mid] = [mid === 'CN-01' ? shortId : noraId]; },
    (c, mid) => { currentQuestion(c, guide(c).material_review_question_ids[mid][0]).knowledge_id = 'WRITE-0027'; }
  ];
  for (const mid of mids) for (const mutate of mutations) {
    const c = runtime(); mutate(c, mid); const { panel } = materialPanel(c, mid, 'DAY:9');
    open(c, panel); await tick(); assert.equal(body(panel).hidden, true); assert.deepEqual(exposed(c), [false, false, false]);
  }
});

test('Explicit material subsets allow the blank-material Nora alias but reject cross-material originals', () => {
  const c = runtime();
  assert.equal(currentQuestion(c, shortId).material_id, '');
  for (const mid of mids) {
    const expected = D.guide.material_review_question_ids[mid], result = c.CourseContent.materialReview(mid);
    assert.equal(result.ok, true); assert.equal(result.mapped, true); assert.deepEqual(clone(result.ids), expected);
    const saved = clone(guide(c).material_review_question_ids[mid]);
    guide(c).material_review_question_ids[mid].push(mid === 'CN-01' ? carId : noraId);
    assert.equal(c.CourseContent.materialReview(mid).ok, false);
    guide(c).material_review_question_ids[mid] = saved;
  }
  assert.deepEqual(exposed(c), [false, false, false]);
});

test('Material alias contract rejects omitted Nora alias, a misplaced alias and deleted material mapping', async () => {
  const cases = [
    { mid: 'CN-01', mutate: g => { g.material_review_question_ids['CN-01'] = [noraId]; } },
    { mid: 'CN-02', mutate: g => { g.material_review_question_ids['CN-02'] = [carId, shortId]; } },
    { mid: 'CN-01', mutate: g => { delete g.material_review_question_ids['CN-01']; } }
  ];
  for (const { mid, mutate } of cases) {
    const c = runtime(); mutate(guide(c));
    assert.equal(c.CourseContent.materialReview(mid).ok, false);
    const before = evidence(c), { panel } = materialPanel(c, mid, 'DAY:9');
    open(c, panel); await tick(); assert.equal(body(panel).hidden, true);
    assert.deepEqual(exposed(c), [false, false, false]); assert.deepEqual(evidence(c), before);
  }
});

test('Existing speech material also fails closed when its declaration or reviewed alias is removed', async () => {
  for (const mode of ['missing', 'alias']) {
    const c = runtime(), speechGuide = c.TEACHING_GUIDES.guides['WRITE-0036'];
    const qids = clone(speechGuide.material_review_question_ids['CW-07']);
    assert.equal(c.CourseContent.materialReview('CW-07').ok, true);
    if (mode === 'missing') delete speechGuide.material_review_question_ids['CW-07'];
    else speechGuide.material_review_question_ids['CW-07'] = clone(c.COURSE_CONTENT.materials['CW-07'].question_ids);
    assert.equal(c.CourseContent.materialReview('CW-07').ok, false);
    const before = evidence(c), { panel } = materialPanel(c, 'CW-07', 'DAY:9');
    open(c, panel); await tick(); assert.equal(body(panel).hidden, true);
    assert.ok(qids.every(id => !c.LearningEvidence.seen(currentQuestion(c, id))));
    assert.deepEqual(evidence(c), before);
  }
});

test('Material identity, mapping, question changes and detachment prevent late disclosure', async () => {
  for (const mid of mids) for (const mode of ['mapping', 'question', 'material', 'detach', 'close']) {
    const c = runtime(), { panel } = materialPanel(c, mid, 'DAY:9'), wait = deferred(); c.Store.flush = () => wait.promise;
    open(c, panel); await tick();
    if (mode === 'mapping') guide(c).material_review_question_ids[mid].push(shortId);
    if (mode === 'question') currentQuestion(c, guide(c).material_review_question_ids[mid][0]).answer += 'changed';
    if (mode === 'material') c.COURSE_CONTENT.materials[mid].model += 'changed';
    if (mode === 'detach') panel.remove();
    if (mode === 'close') close(c, panel);
    wait.resolve({ ok: true }); await tick(); assert.equal(body(panel).hidden, true);
  }
});

test('Material exposure preserves earliest question snapshots and round history through export, import and retry', async () => {
  for (const mid of mids) {
    const c = runtime(), contextKey = 'M:' + mid, ctx = c.CourseContent.context(contextKey);
    const originalId = B.materials[mid].question_ids[0], old = clone(B.questions[originalId]);
    old.explain = 'Earlier explanation preserved'; ctx.exposures = { [originalId]: '2020-01-01' };
    ctx.exposureQuestions = { [originalId]: old }; ctx.history = [{ responses: { legacy: { value: 'old response' } } }];
    const history = clone(ctx.history), before = evidence(c), { panel } = materialPanel(c, mid, contextKey);
    open(c, panel); await tick(); assert.equal(body(panel).hidden, false);
    assert.equal(ctx.exposures[originalId], '2020-01-01'); assert.deepEqual(clone(ctx.exposureQuestions[originalId]), old);
    assert.equal(Object.keys(ctx.exposureQuestions).length, D.guide.material_review_question_ids[mid].length + 1);
    assert.deepEqual(clone(ctx.history), history); assert.deepEqual(evidence(c), before);
    const saved = clone(ctx); close(c, panel); open(c, panel); await tick(); assert.deepEqual(clone(ctx), saved);
    c.Store.save(true); const n = runtime(); assert.equal(n.Store.importJSON(c.Store.exportJSON(), 'replace'), true);
    assert.deepEqual(clone(n.CourseContent.context(contextKey)), saved);
    assert.deepEqual(exposed(n), flags(D.guide.material_review_question_ids[mid]));
    assert.ok(n.CourseContent.retry(contextKey).ok); assert.deepEqual(exposed(n), flags(D.guide.material_review_question_ids[mid]));
    assert.deepEqual(clone(n.CourseContent.context(contextKey).history[0]), history[0]);
  }
});

for (const savedId of [noraId, carId]) test('Saved version-one ' + savedId + ' answer and exposure remain exact while gated version-two reference is separately recorded', async () => {
  const c = runtime(), current = clone(currentQuestion(c, savedId)), old = clone(B.questions[savedId]);
  assert.notEqual(String(current.version), String(old.version)); assert.equal(current.prompt, old.prompt);
  const mid = old.material_id;
  assert.equal(c.COURSE_CONTENT.materials[mid].body, B.materials[mid].body);
  assert.equal(current.explain, D.question_revisions.find(r => r.id === savedId).after.explain);
  c.COURSE_CONTENT.questions[savedId] = old; const ctx = start(c);
  assert.ok(c.CourseContent.submit(key, savedId, 'My original saved continuation.').ok);
  assert.ok(c.CourseContent.exposeQuestion(key, savedId).ok);
  const original = clone(ctx.responses[savedId]), first = clone(ctx.exposureQuestions[savedId]), before = evidence(c);
  ctx.drafts[shortId] = 'A saved evidence-reading draft'; ctx.teaching.example = 1; ctx.teaching.selfCheck = 'uncertain';
  ctx.history = [{ round: 0, responses: { [savedId]: clone(original) }, exposureQuestions: { [savedId]: clone(first) } }];
  const history = clone(ctx.history); c.COURSE_CONTENT.questions[savedId] = current;
  assert.equal(c.CourseContent.submit(key, savedId, 'Replacement').already, true);
  const update = c.CourseContent.revisionInfo(old, ctx.responses[savedId]); assert.ok(update);
  assert.equal(String(update.version), String(current.version)); assert.equal(update.answer, current.answer);
  assert.equal(update.explain, current.explain); assert.equal(update.acceptsPreviousAnswer, false);
  const note = c.CourseUI.revisionNote(old, ctx.responses[savedId]), panel = note.querySelector('details'), wait = deferred();
  c.document.getElementById('view').replaceChildren(note); c.Store.flush = () => wait.promise;
  open(c, panel); await tick(); assert.equal(body(panel).hidden, true); wait.resolve({ ok: true }); await tick();
  assert.equal(body(panel).hidden, false); assert.ok(body(panel).textContent.includes(current.answer));
  assert.deepEqual(clone(ctx.responses[savedId]), original); assert.deepEqual(clone(ctx.exposureQuestions[savedId]), first);
  const revisions = Object.values(ctx.exposureQuestions).filter(q => q.id === savedId);
  assert.equal(revisions.length, 2); assert.ok(revisions.some(q => String(q.version) === String(current.version)));
  assert.deepEqual(clone(ctx.history), history); assert.deepEqual(evidence(c), before);
  c.Store.save(true); const saved = clone(ctx); c.Store.load(); assert.deepEqual(clone(c.CourseContent.context(key)), saved);
  const n = runtime(); assert.equal(n.Store.importJSON(c.Store.exportJSON(), 'replace'), true);
  assert.deepEqual(clone(n.CourseContent.context(key)), saved); assert.deepEqual(evidence(n), before);
  assert.ok(n.CourseContent.retry(key).ok);
  assert.deepEqual(clone(n.CourseContent.context(key).history.at(-1).responses[savedId]), original);
  assert.equal(n.Store.get().question_attempts[0].snapshot.answer, B.questions[savedId].answer);
  assert.equal(n.Store.get().question_attempts[0].snapshot.explain, B.questions[savedId].explain);
  assert.deepEqual(evidence(n), before);
});

for (const savedId of [noraId, carId]) test('Old daily ' + savedId + ' question, material model, draft and answer survive refresh, reload and import exactly', () => {
  const c = runtime(), { lesson, task, step } = daily(c, savedId), oldQ = clone(B.questions[savedId]);
  task.status = 'IN_PROGRESS'; task.content_revision = lesson.content_revision = 'before-writing-continuation-reading';
  step.questions = [oldQ]; step.content = c.CourseContent.materialContent(clone(B.materials[oldQ.material_id]));
  step.status = 'IN_PROGRESS'; step.drafts = { [savedId]: 'Historical unfinished continuation' };
  step.response = { [savedId]: { value: 'Historical submitted continuation', version: oldQ.version, correct: null, graded: false, at: '2026-09-30' } };
  const oldTask = clone(task), before = evidence(c);
  const result = c.CourseContent.refreshDay(9); assert.ok(result.ok, result.reason);
  assert.deepEqual(clone(c.Lesson.getTask(9, task.task_id)), oldTask); assert.deepEqual(evidence(c), before);
  c.Store.save(true); c.Store.load(); assert.deepEqual(clone(c.Lesson.getTask(9, task.task_id)), oldTask);
  const n = runtime(); assert.equal(n.Store.importJSON(c.Store.exportJSON(), 'replace'), true);
  assert.deepEqual(clone(n.Lesson.getTask(9, task.task_id)), oldTask);
  const update = n.CourseContent.revisionInfo(oldQ, step.response[savedId]); assert.ok(update);
  assert.equal(update.answer, currentQuestion(n, savedId).answer);
});

test('Daily primer and course hint routes use per-example mappings without modifying saved questions', async () => {
  for (const index of [2, 3]) {
    const c = runtime(); c.TeachingUI.state(kid).example = index;
    const view = c.document.getElementById('view'); view.replaceChildren(c.TeachingUI.primer(kid, () => {}));
    const panel = view.querySelector('.worked-reference'); assert.ok(panel); assert.equal(panel.querySelector('.worked-example'), null);
    open(c, panel); await tick(); assert.ok(panel.querySelector('.worked-example'));
    assert.deepEqual(exposed(c), flags(D.guide.example_review_question_ids[index]));
    const n = runtime(), ctx = start(n), hintId = index === 2 ? shortId : carId;
    ctx.teaching.practiceCount = 3; ctx.questionHints = { [hintId]: 2 }; ctx.hintExamples = { [hintId]: index };
    n.App.rerender(); const hintPanel = n.document.querySelector(`[data-question-id="${hintId}"] .practice-hints .worked-reference`);
    assert.ok(hintPanel); assert.equal(hintPanel.querySelector('.worked-example'), null);
    open(n, hintPanel); await tick(); assert.ok(hintPanel.querySelector('.worked-example'));
    assert.deepEqual(exposed(n), flags(D.guide.example_review_question_ids[index]));
    assert.equal(n.Store.get().question_attempts.length, 0);
  }
});

test('Real daily primer and hint keep historical question snapshots while exposing only their mapped reference', async () => {
  for (const index of [2, 3]) {
    const c = runtime(), id = index === 2 ? noraId : carId, { task, step } = daily(c, id);
    step.questions = [clone(B.questions[id])]; step.teachingReady = false;
    step.questionHints = { [id]: 2 }; step.hintExamples = { [id]: index };
    task.content_revision = 'historical-continuation'; const old = clone(step.questions);
    c.TeachingUI.state(kid).example = index; c.App.rerender();
    const primer = c.document.querySelector('.explain-first-daily .worked-reference'); assert.ok(primer);
    open(c, primer); await tick(); assert.ok(primer.querySelector('.worked-example'));
    click(c, '我准备好了，开始本步练习');
    const hint = c.document.querySelector('.practice-hints .worked-reference'); assert.ok(hint);
    open(c, hint); await tick(); assert.ok(hint.querySelector('.worked-example'));
    assert.deepEqual(exposed(c), flags(D.guide.example_review_question_ids[index]));
    assert.deepEqual(clone(step.questions), old); assert.equal(c.Store.get().question_attempts.length, 0);
  }
});

test('Real material, course practice and daily material pages use the same precise exposure gate', async () => {
  for (const mid of mids) for (const route of ['material', 'course', 'daily']) {
    const c = runtime(), model = c.COURSE_CONTENT.materials[mid].model;
    if (route === 'material') c.CourseUI.open('M:' + mid);
    else if (route === 'course') start(c);
    else {
      const { step } = daily(c, B.materials[mid].question_ids[0]);
      step.content = c.CourseContent.materialContent(c.COURSE_CONTENT.materials[mid]); step.teachingReady = true; c.App.rerender();
    }
    const panel = [...c.document.querySelectorAll('details')].find(p => p.textContent.includes(model)); assert.ok(panel, `${route}: ${mid}`);
    assert.equal(body(panel).hidden, true); assert.deepEqual(exposed(c), [false, false, false]);
    open(c, panel); await tick(); assert.equal(body(panel).hidden, false);
    assert.deepEqual(exposed(c), flags(D.guide.material_review_question_ids[mid])); assert.equal(c.Store.get().question_attempts.length, 0);
  }
});

test('Already drafted or submitted later questions stay expanded and saved without forcing all outputs', () => {
  const c = runtime(), ctx = c.CourseContent.context(key);
  ctx.drafts[carId] = 'We were ready to explain what we still did not know.';
  ctx.teaching = { stage: 'practice', example: 1, practiceCount: 1, selfCheck: 'uncertain', visited: { examples: '2026-09-30' } };
  c.renderLesson(kid); assert.equal(c.document.querySelectorAll('.course-question').length, 3);
  assert.equal(c.document.querySelector(`[data-question-id="${carId}"] textarea`).value, ctx.drafts[carId]);
  const saved = clone(ctx), before = evidence(c); c.Store.save(true); const n = runtime({ mem: c.mem });
  assert.deepEqual(clone(n.CourseContent.context(key)), saved); assert.deepEqual(evidence(n), before);
  assert.equal(n.CourseContent.finish(key).ok, false); assert.equal(n.Store.get().question_attempts.length, 0);
});

(async () => {
  let failed = 0;
  for (const { name, run } of tests) {
    try { await run(); console.log('PASS ' + name); }
    catch (error) { failed++; console.error('FAIL ' + name + '\n' + error.stack); }
  }
  console.log(JSON.stringify({ total: tests.length, passed: tests.length - failed, failed }));
  if (failed) process.exitCode = 1;
})();
