/* WRITE-0038: actual UI scripts in a controlled DOM, no browser or network. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runtime, clone, click, open, body, tick, deferred } = require('./recovery-dom-runtime.cjs');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../content/writing_chart_materials_revision.json')));
const B = JSON.parse(fs.readFileSync(path.join(__dirname, '../content/writing_chart_materials_baseline.json')));
const kid = 'WRITE-0038', key = 'K:' + kid, mid = 'CW-09';
const ids = ['CX-WRITE-0038-01', 'CW-09-Q01'], [shortId, fullId] = ids;
const oldMaterial = B.materials ? B.materials[mid] : B.material;
const mappedIndex = 2, tests = [];
function test(name, run) { tests.push({ name, run }); }
function evidence(c) {
  const s = c.Store.get();
  return clone({ attempts: s.question_attempts, mastery: s.kbMastery, evidence: s.masteryEvidence, review: s.reviewQueue, wrong: s.wrongQuestions });
}
function exposed(c) { return ids.map(id => c.LearningEvidence.seen(question(c, id))); }
function guide(c) { return c.TEACHING_GUIDES.guides[kid]; }
function question(c, id) { return c.COURSE_CONTENT.questions[id]; }
function start(c) { c.renderLesson(kid); click(c, '04 我想练一练'); return c.CourseContent.context(key); }
function gate(c, index = mappedIndex) {
  const s = c.TeachingUI.state(kid); s.stage = 'examples'; s.example = index;
  c.renderLesson(kid); return c.document.querySelector('.worked-reference');
}
function close(c, panel) { panel.open = false; panel.dispatchEvent(new c.Event('toggle')); }
function visibleText(node) {
  if (node.nodeType === 3) return node.textContent;
  if (node.nodeType !== 1 || node.hidden || node.hasAttribute('hidden') || node.style.display === 'none' ||
      ['SCRIPT', 'STYLE'].includes(node.tagName)) return '';
  const children = node.tagName === 'DETAILS' && !node.open
    ? [...node.children].filter(child => child.tagName === 'SUMMARY') : [...node.childNodes];
  return children.map(visibleText).join('\n');
}
function findMaterialReference(node) {
  return [...node.querySelectorAll('details')].find(panel => {
    const summary = [...panel.children].find(child => child.tagName === 'SUMMARY');
    return summary && summary.textContent.includes('参考范文');
  });
}
function assertUnbuiltMaterial(panel) {
  assert.equal(body(panel).hidden, true); assert.equal(body(panel).textContent, '');
  assert.equal(body(panel).querySelector('p'), null);
}
function assertNoMappedContent(node, example = D.guide.examples[mappedIndex]) {
  assert.equal(node.querySelector('.worked-example'), null);
  for (const text of [example.title, example.problem, example.answer, example.transfer,
    ...example.steps.flatMap(step => [step.title, step.body])].filter(Boolean)) {
    assert.equal(node.textContent.includes(text), false, 'Premature mapped content: ' + text.slice(0, 100));
  }
}
function assertArticle(article, example) {
  assert.ok(article);
  for (const field of ['title', 'problem', 'answer', 'transfer']) if (example[field]) {
    assert.ok(article.textContent.includes(example[field]), field);
  }
  const rows = [...article.querySelectorAll('.worked-steps > li')];
  assert.equal(rows.length, example.steps.length);
  rows.forEach((row, i) => {
    assert.ok(row.textContent.includes(example.steps[i].title));
    assert.ok(row.textContent.includes(example.steps[i].body));
  });
  const maps = [...article.querySelectorAll('.worked-sentence-map')];
  assert.equal(maps.length, (example.sentence_maps || []).length);
  maps.forEach((node, i) => {
    const map = example.sentence_maps[i], parts = [...node.querySelectorAll('.anatomy-part')];
    assert.equal(node.querySelector('.sentence-map-source').textContent, map.sentence);
    assert.equal(parts.map(part => part.querySelector('strong').textContent).join(''), map.sentence);
    parts.forEach((part, j) => {
      assert.equal(part.querySelector('.anatomy-role').textContent, map.parts[j].role);
      assert.equal(part.querySelector('small').textContent, map.parts[j].note);
    });
  });
  assert.equal(article.textContent.includes('[object Object]'), false);
  return rows.length;
}
function materialPanel(c, location, hintResult = true, materialId = mid) {
  const ref = c.CourseContent.materialContent(c.COURSE_CONTENT.materials[materialId]).find(x => x.type === 'reference');
  assert.ok(ref); let calls = 0;
  const hint = () => { calls++; return hintResult; }; hint.current = () => true;
  const panel = c.CourseUI.content(ref, location, hint);
  c.document.getElementById('view').replaceChildren(panel);
  return { panel, hint, calls: () => calls };
}
function daily(c, id = fullId) {
  const lesson = c.Lesson.prepare(124).lesson;
  const task = lesson.tasks.find(t => t.source_task_id === 'd124-b1-t0');
  assert.ok(task); const step = task.steps.find(s => s.questions.length); assert.ok(step);
  task.steps.filter(s => !s.questions.length).forEach(s => s.status = 'COMPLETED');
  if (!task.knowledge_ids.includes(kid)) task.knowledge_ids.push(kid);
  step.questions = [clone(question(c, id))];
  lesson.cursor = { taskId: task.task_id, stepId: step.step_id };
  c.__lessonDay = 124; c.Store.get().ui.lessonDay = 124; c.currentPage = 'lesson';
  return { lesson, task, step };
}

// Counts of pedagogical content are derived from the revision. These identities are the reviewed contract.
test('Reviewed chart contract has three examples and exactly two version-two open originals', () => {
  const c = runtime(); assert.equal(D.knowledge_id, kid); assert.equal(D.guide.examples.length, 3);
  assert.deepEqual(D.guide.review_question_ids, ids);
  assert.deepEqual(D.guide.example_review_question_ids, [[], [], ids]);
  assert.deepEqual(D.guide.material_review_question_ids, { [mid]: ids });
  assert.deepEqual(clone(guide(c)), D.guide);
  assert.equal(question(c, shortId).material_id, '');
  assert.equal(question(c, fullId).material_id, mid);
  for (const id of ids) {
    assert.equal(String(question(c, id).version), '2');
    assert.equal(question(c, id).type, 'open');
    assert.equal(question(c, id).grading, 'PENDING_REVIEW');
    assert.equal(question(c, id).prompt, B.questions[id].prompt);
  }
  assert.equal(c.COURSE_CONTENT.materials[mid].body, oldMaterial.body);
  assert.deepEqual(exposed(c), [false, false]);
});

test('Catalog entry explains first with no reference, forced output or mastery', () => {
  const c = runtime(), before = evidence(c); c.LearningUI.openCourse('english', kid);
  const view = c.document.getElementById('view');
  assert.ok(view.textContent.includes(D.guide.hook));
  for (const item of D.guide.concepts) {
    assert.ok(view.textContent.includes(item.title)); assert.ok(view.textContent.includes(item.body));
  }
  assert.ok(view.textContent.includes(D.guide.examples.length + ' 个完整示例'));
  assert.ok(view.textContent.includes(D.guide.source));
  assert.equal(view.querySelectorAll('textarea,.course-question').length, 0);
  assertNoMappedContent(view); assert.equal(view.textContent.includes('[object Object]'), false);
  assert.deepEqual(exposed(c), [false, false]); assert.deepEqual(evidence(c), before);
});

test('Source-card and course pitfalls do not leak CW-09 numerical conclusions before the reference gate', () => {
  const c = runtime(), source = c.KNOWLEDGE_BASE.entries.find(item => item.id === kid);
  assert.ok(source); const lesson = c.CourseContent.lesson(kid);
  const expected = D.fields.find(field => field.field === 'pitfalls').after;
  assert.deepEqual(clone(source.pitfalls), expected); assert.deepEqual(clone(lesson.pitfalls), expected);
  // Independent examples may legitimately contain numbers; reject only the original survey's conclusions.
  const originalInference = /45\s*[%％]|15\s*(?:个)?百分点|15\s*percentage\s*points|(?:教室|classroom)[^\n。;]{0,30}45|45[^\n。;]{0,30}(?:教室|classroom)/i;
  for (const values of [source.pitfalls, lesson.pitfalls]) assert.doesNotMatch(values.join('\n'), originalInference);
  c.renderLesson(kid); assert.doesNotMatch(c.document.getElementById('view').textContent, originalInference);
  click(c, '03 对比与易错'); assert.doesNotMatch(c.document.getElementById('view').textContent, originalInference);
  for (const index of [0, 1]) {
    assert.equal(gate(c, index), null);
    assert.doesNotMatch(c.document.querySelector('.worked-example').textContent, originalInference);
    assert.deepEqual(exposed(c), [false, false]);
  }
  assert.equal(c.Store.get().question_attempts.length, 0);
});

test('All examples render complete text, explanation steps and sentence maps in both themes', async () => {
  for (const theme of ['light', 'dark']) {
    const c = runtime(), before = evidence(c); c.Store.get().ui.theme = theme;
    c.renderLesson(kid); click(c, '02 跟着例题'); let steps = 0;
    for (let i = 0; i < D.guide.examples.length; i++) {
      const panel = c.document.querySelector('.worked-reference');
      if (i < mappedIndex) { assert.equal(panel, null); assert.deepEqual(exposed(c), [false, false]); }
      else { assert.ok(panel); assertNoMappedContent(panel); open(c, panel); await tick(); }
      steps += assertArticle(c.document.querySelector('.worked-example'), D.guide.examples[i]);
      click(c, '还没懂，换个例子');
    }
    assert.equal(steps, D.guide.examples.reduce((total, example) => total + example.steps.length, 0));
    assert.equal(c.TeachingUI.state(kid).example, 0); assert.deepEqual(evidence(c), before);
  }
});

test('Both old example positions retain their English and Chinese anchors and saved self-assessment', () => {
  for (const index of [0, 1]) {
    const c = runtime(), ctx = c.CourseContent.context(key);
    ctx.teaching = { stage: 'examples', example: index, practiceCount: 1, selfCheck: 'uncertain', visited: { examples: '2026-09-30' } };
    const before = clone(ctx.teaching); c.renderLesson(kid);
    const article = c.document.querySelector('.worked-example'); assert.ok(article);
    assert.ok(article.textContent.includes(B.source_before.examples[index].en));
    assert.ok(article.textContent.includes(B.source_before.examples[index].zh));
    assert.equal(c.document.querySelector('.worked-reference'), null);
    assert.deepEqual(clone(c.TeachingUI.state(kid)), before); assert.deepEqual(exposed(c), [false, false]);
  }
});

test('Comparison stage renders every contrast and boundary before optional practice', () => {
  const c = runtime(), before = evidence(c); c.renderLesson(kid); click(c, '03 对比与易错');
  const view = c.document.getElementById('view'), contrasts = [...view.querySelectorAll('.contrast-card')];
  assert.equal(contrasts.length, D.guide.contrasts.length);
  contrasts.forEach((node, i) => Object.values(D.guide.contrasts[i]).forEach(value => assert.ok(node.textContent.includes(value))));
  [...D.guide.pitfalls, ...D.guide.recap].forEach(text => assert.ok(view.textContent.includes(text)));
  for (const id of ids) assert.equal(view.textContent.includes(question(c, id).answer), false);
  assert.equal(view.querySelector('.worked-example'), null); assert.deepEqual(exposed(c), [false, false]);
  click(c, '我想练一练（自愿）'); assert.equal(c.document.querySelectorAll('.course-question').length, 1);
  assert.equal(c.document.querySelectorAll('input[type=radio]').length, 0);
  assert.ok(c.document.querySelector('.course-question').textContent.includes(B.questions[shortId].prompt));
  click(c, '回到讲解'); assert.equal(c.TeachingUI.state(kid).stage, 'concepts'); assert.deepEqual(evidence(c), before);
});

test('Alternative or incomplete chart answers stay pending, without template scoring or duplicate overwrite', () => {
  for (const answer of ['Forty-five respondents chose the classroom; thirty chose home. They were first-year students.',
    'The classroom may be convenient, but this survey cannot establish the cause.', 'I still need to check the sample.']) {
    const c = runtime(); start(c);
    for (const id of ids) {
      const result = c.CourseContent.submit(key, id, answer); assert.ok(result.ok);
      assert.equal(result.response.correct, null); assert.equal(result.response.graded, false);
      assert.equal(result.response.purpose, 'PRACTICE');
      assert.equal(c.CourseContent.submit(key, id, 'replacement').already, true);
      assert.equal(c.CourseContent.context(key).responses[id].value, answer);
      const attempt = c.Store.get().question_attempts.find(a => a.question_id === id);
      assert.equal(attempt.snapshot.answer, question(c, id).answer); assert.equal(attempt.snapshot.explain, question(c, id).explain);
    }
    assert.equal(c.Store.get().question_attempts.length, ids.length);
    assert.equal(Object.keys(c.Store.get().kbMastery).length, 0); assert.equal(Object.keys(c.Store.get().masteryEvidence).length, 0);
  }
});

test('Self-assessment and completed open outputs do not establish formal mastery', () => {
  const c = runtime(); c.renderLesson(kid); click(c, '我理解了');
  assert.equal(c.TeachingUI.state(kid).selfCheck, 'understood'); assert.equal(c.Store.get().question_attempts.length, 0);
  const ctx = start(c); assert.equal(c.CourseContent.finish(key).ok, false);
  assert.equal(c.CourseContent.submit(key, shortId, '').ok, false);
  for (const id of ids) assert.ok(c.CourseContent.submit(key, id, question(c, id).answer).ok);
  ctx.reflection = '我会先核对样本范围与数据，再区分调查结果、可能解释和不能推出的结论。';
  assert.ok(c.CourseContent.finish(key).ok); assert.equal(ctx.evaluation, 'SUBMITTED_PENDING_REVIEW');
  assert.equal(Object.keys(c.Store.get().kbMastery).length, 0); assert.equal(Object.keys(c.Store.get().masteryEvidence).length, 0);
  assert.ok(c.Store.get().question_attempts.every(a => a.correct === null && a.graded === false));
});

test('Failed writes preserve lesson position, self-assessment, answers and evidence', () => {
  const c = runtime(); c.renderLesson(kid); const before = clone(c.TeachingUI.state(kid));
  c.failWrites(true); click(c, '02 跟着例题'); assert.deepEqual(clone(c.TeachingUI.state(kid)), before);
  click(c, '我理解了'); assert.deepEqual(clone(c.TeachingUI.state(kid)), before);
  c.failWrites(false); start(c); const old = evidence(c); c.failWrites(true);
  assert.equal(c.CourseContent.submit(key, fullId, 'Unsaved draft.').ok, false);
  assert.equal(c.CourseContent.context(key).responses[fullId], undefined); assert.deepEqual(evidence(c), old);
});

test('Practice references stay hidden through pending save, failed save and detachment', async () => {
  for (const mode of ['success', 'flush', 'detach']) {
    const c = runtime(); const ctx = start(c); ctx.teaching.practiceCount = ids.length;
    c.CourseContent.submit(key, fullId, 'My independent chart paragraph.');
    const before = evidence(c), wait = deferred(); c.Store.flush = () => wait.promise; c.App.rerender();
    const panel = c.document.querySelector(`[data-question-id="${fullId}"] details`); assert.ok(panel);
    open(c, panel); await tick(); assert.equal(body(panel).hidden, true);
    if (mode === 'detach') panel.remove(); wait.resolve({ ok: mode !== 'flush' }); await tick();
    assert.equal(body(panel).hidden, mode !== 'success');
    if (mode === 'success') {
      assert.ok(body(panel).textContent.includes(question(c, fullId).answer));
      assert.ok(body(panel).textContent.includes(question(c, fullId).explain));
      assert.ok(body(panel).textContent.includes('开放题未自动评分'));
    }
    assert.deepEqual(evidence(c), before);
  }
});

test('Third-example title, problem, data inference, answer and steps are absent until both exposures flush', async () => {
  const c = runtime(), before = evidence(c), panel = gate(c), wait = deferred(); let flushes = 0;
  assert.ok(panel); assertNoMappedContent(c.document.getElementById('view')); assert.equal(body(panel).textContent, '');
  c.Store.flush = () => { flushes++; return wait.promise; };
  open(c, panel); open(c, panel); await tick(); assert.equal(flushes, 1);
  assert.deepEqual(exposed(c), [true, true]); assert.equal(body(panel).hidden, true);
  assertNoMappedContent(c.document.getElementById('view')); assert.equal(body(panel).textContent, '');
  assert.deepEqual(Object.keys(c.CourseContent.context(key).exposureQuestions).sort(), [...ids].sort());
  wait.resolve({ ok: true }); await tick(); assert.equal(body(panel).hidden, false);
  assertArticle(panel.querySelector('.worked-example'), D.guide.examples[mappedIndex]); assert.deepEqual(evidence(c), before);
  const saved = clone(c.CourseContent.context(key).exposureQuestions);
  close(c, panel); open(c, panel); await tick(); assert.equal(flushes, 2);
  assert.deepEqual(clone(c.CourseContent.context(key).exposureQuestions), saved);
  c.Store.save(true); const n = runtime({ mem: c.mem }); assert.deepEqual(exposed(n), [true, true]);
});

test('Exact reviewed originals and semantic aliases become review-only; unrelated writing stays unexposed', async () => {
  const c = runtime(); open(c, gate(c)); await tick();
  for (const id of ids) {
    const alias = clone(question(c, id)); alias.id = alias.question_id = 'COPY-' + id; alias.family_id = 'UNRELATED-' + id;
    assert.equal(c.LearningEvidence.seen(alias), true); alias.prompt += ' A genuinely different requirement.';
    assert.equal(c.LearningEvidence.seen(alias), false);
    const result = c.CourseContent.submit(key, id, 'A different chart description.'); assert.ok(result.ok);
    assert.equal(result.response.purpose, 'REVIEW'); assert.equal(result.response.correct, null); assert.equal(result.response.graded, false);
  }
  for (const id of ['CW-07-Q01', 'CN-01-Q01', 'CN-02-Q01']) assert.equal(c.LearningEvidence.seen(question(c, id)), false);
  const before = evidence(c); assert.ok(c.CourseContent.retry(key).ok); assert.deepEqual(evidence(c), before);
  assert.deepEqual(exposed(c), [true, true]); const result = c.CourseContent.submit(key, shortId, 'Second-round notes.');
  assert.equal(result.response.purpose, 'REVIEW'); assert.equal(result.response.correct, null);
  assert.equal(Object.keys(c.Store.get().kbMastery).length, 0); assert.equal(Object.keys(c.Store.get().masteryEvidence).length, 0);
});

test('Invalid example mappings fail closed for missing rows, coverage, aliases, duplicates and wrong owners', () => {
  const mutations = [
    (c, g) => { delete g.example_review_question_ids; },
    (c, g) => g.review_question_ids.pop(), (c, g) => g.example_review_question_ids.pop(),
    (c, g) => { g.example_review_question_ids[mappedIndex] = ['invalid']; },
    (c, g) => g.review_question_ids.push(shortId), (c, g) => { g.example_review_question_ids[mappedIndex] = [fullId]; },
    (c, g) => g.example_review_question_ids[mappedIndex].push(shortId), (c, g) => { g.example_review_question_ids[0] = null; },
    c => { question(c, fullId).knowledge_id = 'WRITE-0027'; },
    c => { question(c, shortId).id = 'WRONG-ID'; }
  ];
  for (const mutate of mutations) {
    const c = runtime(); mutate(c, guide(c)); assert.equal(gate(c), null);
    assertNoMappedContent(c.document.getElementById('view')); assert.deepEqual(exposed(c), [false, false]);
  }
});

test('Write and failed, pending, rejected or missing flush never construct the example; valid retry recovers', async () => {
  for (const mode of ['write', 'flush', 'pending', 'reject', 'missing']) {
    const c = runtime(), panel = gate(c), flush = c.Store.flush;
    if (mode === 'write') c.failWrites(true); else if (mode === 'missing') delete c.Store.flush;
    else c.Store.flush = () => mode === 'reject' ? Promise.reject(Error('blocked')) : Promise.resolve({ ok: mode === 'pending', pending: mode === 'pending' });
    open(c, panel); await tick(); assert.equal(panel.open, false); assert.equal(body(panel).hidden, true); assertNoMappedContent(panel);
    if (mode === 'write') assert.deepEqual(exposed(c), [false, false]);
    c.failWrites(false); c.Store.flush = flush; open(c, panel); await tick();
    assert.equal(body(panel).hidden, false); assert.deepEqual(exposed(c), [true, true]);
  }
});

test('Close, navigation, switching examples, changed guide or question and new rounds prevent late disclosure', async () => {
  for (const mode of ['close', 'detach', 'navigate', 'switch', 'guide', 'question', 'round']) {
    const c = runtime(), panel = gate(c), wait = deferred(); c.Store.flush = () => wait.promise;
    open(c, panel); await tick();
    if (mode === 'close') close(c, panel); if (mode === 'detach') panel.remove();
    if (mode === 'navigate') click(c, '03 对比与易错'); if (mode === 'switch') click(c, '还没懂，换个例子');
    if (mode === 'guide') guide(c).examples[mappedIndex].answer += 'changed';
    if (mode === 'question') question(c, fullId).explain += 'changed'; if (mode === 'round') c.CourseContent.retry(key);
    wait.resolve({ ok: true }); await tick(); assertNoMappedContent(panel); assert.equal(body(panel).hidden, true);
    if (mode === 'detach') { c.document.getElementById('view').append(panel); open(c, panel); await tick(); assert.equal(body(panel).hidden, false); }
  }
});

test('Closing then reopening an in-flight example ignores the stale flush until the latest save succeeds', async () => {
  const c = runtime(), panel = gate(c), first = deferred(), second = deferred(); let flushes = 0;
  c.Store.flush = () => (++flushes === 1 ? first.promise : second.promise);
  open(c, panel); await tick(); close(c, panel); open(c, panel); open(c, panel); await tick(); assert.equal(flushes, 2);
  first.resolve({ ok: true }); await tick(); assert.equal(body(panel).hidden, true); assertNoMappedContent(panel);
  second.resolve({ ok: true }); await tick(); assert.equal(body(panel).hidden, false);
  assertArticle(panel.querySelector('.worked-example'), D.guide.examples[mappedIndex]); assert.deepEqual(exposed(c), [true, true]);
});

test('Immediate cancellation before recording adds no exposure and never builds the reference', async () => {
  for (const mode of ['close', 'switch', 'navigate']) {
    const c = runtime(), before = evidence(c), panel = gate(c); let flushes = 0;
    c.Store.flush = async () => { flushes++; return { ok: true }; };
    open(c, panel);
    if (mode === 'close') close(c, panel);
    if (mode === 'switch') click(c, '还没懂，换个例子');
    if (mode === 'navigate') click(c, '03 对比与易错');
    await tick(); assert.equal(flushes, 0); assert.equal(body(panel).hidden, true); assertNoMappedContent(panel);
    assert.deepEqual(exposed(c), [false, false]); assert.deepEqual(evidence(c), before);
  }
});

test('Failure on the second exposure keeps all reference content absent and retry preserves first evidence', async () => {
  const c = runtime(), panel = gate(c), before = evidence(c), record = c.CourseContent.exposeQuestion, flush = c.Store.flush;
  let calls = 0, flushes = 0;
  c.CourseContent.exposeQuestion = function (context, id) { calls++; return calls === 2 ? { ok: false, reason: 'Injected second exposure failure' } : record(context, id); };
  c.Store.flush = function () { flushes++; return flush(); };
  open(c, panel); await tick(); assert.equal(calls, 2); assert.equal(flushes, 0);
  assert.equal(panel.open, false); assert.equal(body(panel).hidden, true); assertNoMappedContent(panel);
  assert.deepEqual(exposed(c), [true, false]); assert.deepEqual(evidence(c), before);
  const first = clone(c.CourseContent.context(key).exposureQuestions[shortId]);
  open(c, panel); await tick(); assert.equal(calls, 4); assert.equal(flushes, 1); assert.equal(body(panel).hidden, false);
  assert.deepEqual(exposed(c), [true, true]); assert.deepEqual(clone(c.CourseContent.context(key).exposureQuestions[shortId]), first);
  assert.deepEqual(evidence(c), before);
});

test('Material reference maps exactly both originals in course, material and daily contexts', async () => {
  for (const location of [key, 'M:' + mid, 'DAY:124']) {
    const c = runtime(), before = evidence(c), data = clone([c.COURSE_CONTENT.questions, c.COURSE_CONTENT.materials]);
    const { panel, calls } = materialPanel(c, location), wait = deferred(); c.Store.flush = () => wait.promise;
    assertUnbuiltMaterial(panel); assert.deepEqual(exposed(c), [false, false]);
    open(c, panel); open(c, panel); await tick(); assertUnbuiltMaterial(panel); assert.equal(calls(), 1);
    assert.deepEqual(exposed(c), [true, true]); wait.resolve({ ok: true }); await tick(); assert.equal(body(panel).hidden, false);
    assert.ok(body(panel).textContent.includes(c.COURSE_CONTENT.materials[mid].model));
    assert.deepEqual(evidence(c), before); assert.deepEqual(clone([c.COURSE_CONTENT.questions, c.COURSE_CONTENT.materials]), data);
    const ctx = c.CourseContent.context(location.startsWith('DAY:') ? 'M:' + mid : location);
    assert.deepEqual(Object.keys(ctx.exposureQuestions).sort(), [...ids].sort());
    close(c, panel); open(c, panel); await tick(); assert.equal(calls(), 2); assert.deepEqual(exposed(c), [true, true]);
  }
});

test('Material save failures remain hidden and recover; failed daily callbacks add no exposure', async () => {
  for (const location of [key, 'M:' + mid, 'DAY:124']) for (const mode of ['write', 'flush', 'pending', 'reject', 'missing']) {
    const c = runtime(), { panel } = materialPanel(c, location), flush = c.Store.flush, before = evidence(c);
    if (mode === 'write') c.failWrites(true); else if (mode === 'missing') delete c.Store.flush;
    else c.Store.flush = () => mode === 'reject' ? Promise.reject(Error('blocked')) : Promise.resolve({ ok: mode === 'pending', pending: mode === 'pending' });
    open(c, panel); await tick(); assertUnbuiltMaterial(panel); assert.equal(panel.open, false);
    if (mode === 'write') assert.deepEqual(exposed(c), [false, false]);
    assert.deepEqual(evidence(c), before); c.failWrites(false); c.Store.flush = flush; open(c, panel); await tick();
    assert.equal(body(panel).hidden, false); assert.deepEqual(exposed(c), [true, true]);
  }
  const c = runtime(), { panel } = materialPanel(c, 'DAY:124', false);
  open(c, panel); await tick(); assertUnbuiltMaterial(panel); assert.deepEqual(exposed(c), [false, false]);
});

test('Material declarations fail closed for missing aliases, cross-material originals and malformed coverage', async () => {
  const mutations = [
    (c, g) => { delete g.material_review_question_ids[mid]; },
    (c, g) => { g.material_review_question_ids[mid] = []; },
    (c, g) => { g.material_review_question_ids[mid] = [fullId]; },
    (c, g) => { g.material_review_question_ids[mid] = [shortId]; },
    (c, g) => g.material_review_question_ids[mid].push(shortId),
    (c, g) => { g.material_review_question_ids[mid] = ['CW-07-Q01', fullId]; },
    c => { question(c, shortId).knowledge_id = 'WRITE-0027'; },
    c => { question(c, shortId).material_id = 'CW-07'; },
    c => { c.TEACHING_GUIDES.guides['WRITE-0036'].material_review_question_ids[mid] = ids.slice(); }
  ];
  for (const mutate of mutations) {
    const c = runtime(); mutate(c, guide(c)); assert.equal(c.CourseContent.materialReview(mid).ok, false);
    const before = evidence(c), { panel } = materialPanel(c, 'DAY:124');
    open(c, panel); await tick(); assertUnbuiltMaterial(panel);
    assert.deepEqual(exposed(c), [false, false]); assert.deepEqual(evidence(c), before);
  }
});

test('Material, mapping, original-question and daily-position changes cancel pending disclosure', async () => {
  for (const mode of ['mapping', 'question', 'material', 'detach', 'close', 'position']) {
    const c = runtime(), { panel, hint } = materialPanel(c, 'DAY:124'), wait = deferred(); c.Store.flush = () => wait.promise;
    open(c, panel); await tick();
    if (mode === 'mapping') guide(c).material_review_question_ids[mid].reverse();
    if (mode === 'question') question(c, shortId).answer += 'changed';
    if (mode === 'material') c.COURSE_CONTENT.materials[mid].model += 'changed';
    if (mode === 'detach') panel.remove(); if (mode === 'close') close(c, panel); if (mode === 'position') hint.current = () => false;
    wait.resolve({ ok: true }); await tick(); assertUnbuiltMaterial(panel);
  }
});

test('Material close and rapid reopen wait for the newest durable result', async () => {
  const c = runtime(), { panel } = materialPanel(c, 'DAY:124'), first = deferred(), second = deferred(); let flushes = 0;
  c.Store.flush = () => (++flushes === 1 ? first.promise : second.promise);
  open(c, panel); open(c, panel); await tick(); assert.equal(flushes, 1);
  close(c, panel); open(c, panel); await tick(); assert.equal(flushes, 2);
  first.resolve({ ok: true }); await tick(); assertUnbuiltMaterial(panel);
  second.resolve({ ok: true }); await tick(); assert.equal(body(panel).hidden, false); assert.deepEqual(exposed(c), [true, true]);
});

test('Material exposure keeps earliest snapshots and historical rounds through export, import and retry', async () => {
  const c = runtime(), contextKey = 'M:' + mid, ctx = c.CourseContent.context(contextKey), old = clone(B.questions[fullId]);
  ctx.exposures = { [fullId]: '2020-01-01' }; ctx.exposureQuestions = { [fullId]: old };
  ctx.history = [{ responses: { legacy: { value: 'old response' } } }];
  const history = clone(ctx.history), before = evidence(c), { panel } = materialPanel(c, contextKey);
  open(c, panel); await tick(); assert.equal(body(panel).hidden, false);
  assert.equal(ctx.exposures[fullId], '2020-01-01'); assert.deepEqual(clone(ctx.exposureQuestions[fullId]), old);
  assert.equal(Object.keys(ctx.exposureQuestions).length, ids.length + 1);
  assert.deepEqual(clone(ctx.history), history); assert.deepEqual(evidence(c), before);
  const saved = clone(ctx); close(c, panel); open(c, panel); await tick(); assert.deepEqual(clone(ctx), saved);
  c.Store.save(true); const n = runtime(); assert.equal(n.Store.importJSON(c.Store.exportJSON(), 'replace'), true);
  assert.deepEqual(clone(n.CourseContent.context(contextKey)), saved); assert.deepEqual(exposed(n), [true, true]);
  assert.ok(n.CourseContent.retry(contextKey).ok); assert.deepEqual(exposed(n), [true, true]);
  assert.deepEqual(clone(n.CourseContent.context(contextKey).history[0]), history[0]);
});

for (const savedId of ids) test('Saved version-one ' + savedId + ' is never rescored or overwritten by version-two references', async () => {
  const c = runtime(), current = clone(question(c, savedId)), old = clone(B.questions[savedId]);
  assert.equal(String(old.version), '1'); assert.equal(String(current.version), '2'); assert.equal(current.prompt, old.prompt);
  c.COURSE_CONTENT.questions[savedId] = old; const ctx = start(c);
  assert.ok(c.CourseContent.submit(key, savedId, 'My original chart answer.').ok); assert.ok(c.CourseContent.exposeQuestion(key, savedId).ok);
  const original = clone(ctx.responses[savedId]), first = clone(ctx.exposureQuestions[savedId]), before = evidence(c);
  const draftId = ids.find(id => id !== savedId); ctx.drafts[draftId] = 'Saved unfinished comparison';
  ctx.teaching.example = 1; ctx.teaching.selfCheck = 'uncertain';
  ctx.history = [{ round: 0, responses: { [savedId]: clone(original) }, exposureQuestions: { [savedId]: clone(first) } }];
  const history = clone(ctx.history), drafts = clone(ctx.drafts); c.COURSE_CONTENT.questions[savedId] = current;
  assert.equal(c.CourseContent.submit(key, savedId, 'Replacement').already, true);
  const update = c.CourseContent.revisionInfo(old, ctx.responses[savedId]); assert.ok(update);
  assert.equal(String(update.version), '2'); assert.equal(update.answer, current.answer); assert.equal(update.explain, current.explain);
  assert.equal(update.acceptsPreviousAnswer, false);
  const note = c.CourseUI.revisionNote(old, ctx.responses[savedId]), panel = note.querySelector('details'), wait = deferred();
  c.document.getElementById('view').replaceChildren(note); c.Store.flush = () => wait.promise;
  open(c, panel); await tick(); assert.equal(body(panel).hidden, true); wait.resolve({ ok: true }); await tick();
  assert.equal(body(panel).hidden, false); assert.ok(body(panel).textContent.includes(current.answer));
  assert.deepEqual(clone(ctx.responses[savedId]), original); assert.deepEqual(clone(ctx.exposureQuestions[savedId]), first);
  const revisions = Object.values(ctx.exposureQuestions).filter(q => q.id === savedId);
  assert.equal(revisions.length, 2); assert.ok(revisions.some(q => String(q.version) === '2'));
  assert.deepEqual(clone(ctx.history), history); assert.deepEqual(clone(ctx.drafts), drafts); assert.deepEqual(evidence(c), before);
  c.Store.save(true); const saved = clone(ctx); c.Store.load(); assert.deepEqual(clone(c.CourseContent.context(key)), saved);
  const n = runtime(); assert.equal(n.Store.importJSON(c.Store.exportJSON(), 'replace'), true);
  assert.deepEqual(clone(n.CourseContent.context(key)), saved); assert.deepEqual(evidence(n), before);
  assert.ok(n.CourseContent.retry(key).ok); assert.deepEqual(clone(n.CourseContent.context(key).history.at(-1).responses[savedId]), original);
  assert.equal(n.Store.get().question_attempts[0].snapshot.answer, old.answer);
  assert.equal(n.Store.get().question_attempts[0].snapshot.explain, old.explain); assert.deepEqual(evidence(n), before);
});

for (const savedId of ids) test('Historical daily ' + savedId + ' questions, drafts, responses and material survive refresh and import', () => {
  const c = runtime(), { lesson, task, step } = daily(c, savedId), old = clone(B.questions[savedId]);
  task.status = 'IN_PROGRESS'; task.content_revision = lesson.content_revision = 'before-writing-chart-materials';
  step.questions = [old]; step.content = c.CourseContent.materialContent(clone(oldMaterial)); step.status = 'IN_PROGRESS';
  step.drafts = { [savedId]: 'Historical unfinished chart paragraph' };
  step.response = { [savedId]: { value: 'Historical submitted paragraph', version: old.version, correct: null, graded: false, at: '2026-09-30' } };
  const oldTask = clone(task), before = evidence(c); const result = c.CourseContent.refreshDay(124); assert.ok(result.ok, result.reason);
  assert.deepEqual(clone(c.Lesson.getTask(124, task.task_id)), oldTask); assert.deepEqual(evidence(c), before);
  c.Store.save(true); c.Store.load(); assert.deepEqual(clone(c.Lesson.getTask(124, task.task_id)), oldTask);
  const n = runtime(); assert.equal(n.Store.importJSON(c.Store.exportJSON(), 'replace'), true);
  assert.deepEqual(clone(n.Lesson.getTask(124, task.task_id)), oldTask);
  const update = n.CourseContent.revisionInfo(old, step.response[savedId]); assert.ok(update); assert.equal(update.answer, question(n, savedId).answer);
});

test('Daily primer and course hint use the same lazy example gate with no output attempts', async () => {
  const c = runtime(); c.TeachingUI.state(kid).example = mappedIndex;
  const view = c.document.getElementById('view'); view.replaceChildren(c.TeachingUI.primer(kid, () => {}));
  const panel = view.querySelector('.worked-reference'); assert.ok(panel); assertNoMappedContent(panel);
  open(c, panel); await tick(); assertArticle(panel.querySelector('.worked-example'), D.guide.examples[mappedIndex]);
  assert.deepEqual(exposed(c), [true, true]);
  for (const hintId of ids) {
    const n = runtime(), ctx = start(n); ctx.teaching.practiceCount = ids.length;
    ctx.questionHints = { [hintId]: 2 }; ctx.hintExamples = { [hintId]: mappedIndex }; n.App.rerender();
    const hintPanel = n.document.querySelector(`[data-question-id="${hintId}"] .practice-hints .worked-reference`);
    assert.ok(hintPanel); assertNoMappedContent(hintPanel); open(n, hintPanel); await tick();
    assertArticle(hintPanel.querySelector('.worked-example'), D.guide.examples[mappedIndex]);
    assert.deepEqual(exposed(n), [true, true]); assert.equal(n.Store.get().question_attempts.length, 0);
  }
});

test('Real daily primer and hint expose current references while keeping the frozen old question', async () => {
  const c = runtime(), { task, step } = daily(c); step.questions = [clone(B.questions[fullId])]; step.teachingReady = false;
  step.questionHints = { [fullId]: 2 }; step.hintExamples = { [fullId]: mappedIndex };
  task.content_revision = 'historical-chart'; const old = clone(step.questions);
  c.TeachingUI.state(kid).example = mappedIndex; c.App.rerender();
  const primer = c.document.querySelector('.explain-first-daily .worked-reference'); assert.ok(primer); assertNoMappedContent(primer);
  open(c, primer); await tick(); assert.ok(primer.querySelector('.worked-example')); click(c, '我准备好了，开始本步练习');
  const hint = c.document.querySelector('.practice-hints .worked-reference'); assert.ok(hint); assertNoMappedContent(hint);
  open(c, hint); await tick(); assert.ok(hint.querySelector('.worked-example'));
  assert.deepEqual(exposed(c), [true, true]); assert.deepEqual(clone(step.questions), old); assert.equal(c.Store.get().question_attempts.length, 0);
});

test('Real material, course practice and daily material routes use the same exact exposure gate', async () => {
  for (const route of ['material', 'course', 'daily']) {
    const c = runtime();
    if (route === 'material') c.CourseUI.open('M:' + mid); else if (route === 'course') start(c);
    else { const { step } = daily(c); step.content = c.CourseContent.materialContent(c.COURSE_CONTENT.materials[mid]); step.teachingReady = true; c.App.rerender(); }
    const panel = findMaterialReference(c.document); assert.ok(panel, route);
    assertUnbuiltMaterial(panel); assert.deepEqual(exposed(c), [false, false]);
    open(c, panel); await tick(); assert.equal(body(panel).hidden, false); assert.deepEqual(exposed(c), [true, true]);
    assert.equal(c.Store.get().question_attempts.length, 0);
  }
});

test('Material and actual daily pages contain no reference-answer DOM until saving succeeds', async () => {
  for (const route of ['material', 'daily']) for (const mode of ['write', 'flush', 'pending']) {
    const c = runtime(), material = c.COURSE_CONTENT.materials[mid], before = evidence(c);
    if (route === 'material') c.CourseUI.open('M:' + mid);
    else {
      const { step } = daily(c); step.content = c.CourseContent.materialContent(material);
      step.teachingReady = true; c.App.rerender();
    }
    const view = c.document.getElementById('view');
    const panel = findMaterialReference(view); assert.ok(panel);
    function noPublicAnswer() {
      const text = visibleText(view);
      assert.ok(text.includes(material.body), route + ' should show the original task and raw data');
      assert.doesNotMatch(text, /45\s*[%％]|15\s*(?:个)?百分点|45\s*人最多|15\s*percentage\s*points/i);
      for (const id of ids) {
        assert.equal(text.includes(question(c, id).answer), false, route + ': original reference answer');
        assert.equal(text.includes(question(c, id).explain), false, route + ': reference explanation');
        assert.equal(view.textContent.includes(question(c, id).answer), false, route + ': hidden original-answer DOM');
        assert.equal(view.textContent.includes(question(c, id).explain), false, route + ': hidden explanation DOM');
      }
      for (const paragraph of material.model.split('\n').filter(Boolean)) {
        assert.equal(text.includes(paragraph), false, route + ': reference paragraph');
        assert.equal(view.textContent.includes(paragraph), false, route + ': hidden paragraph DOM');
      }
      assertUnbuiltMaterial(panel);
    }
    noPublicAnswer(); assert.deepEqual(exposed(c), [false, false]);
    const flush = c.Store.flush, wait = deferred();
    if (mode === 'write') c.failWrites(true);
    else c.Store.flush = () => mode === 'pending' ? wait.promise : Promise.resolve({ ok: false });
    open(c, panel); await tick(); noPublicAnswer(); assert.deepEqual(evidence(c), before);
    if (mode === 'pending') { wait.resolve({ ok: false }); await tick(); noPublicAnswer(); }
    assert.equal(panel.open, false); c.failWrites(false); c.Store.flush = flush;
    open(c, panel); await tick(); assert.equal(body(panel).hidden, false);
    assert.ok(visibleText(view).includes(material.model)); assert.deepEqual(exposed(c), [true, true]);
    assert.deepEqual(evidence(c), before);
  }
});

test('Supplemental-course button routes to the chart explanation without changing actual daily bindings', () => {
  const c = runtime(), before = evidence(c), bindings = clone([c.DAILY_PLANS, c.TASK_CONTRACTS]);
  const unplanned = clone(c.CourseContent.unplannedLessons().map(lesson => lesson.id));
  assert.equal(unplanned.includes(kid), false, 'Existing daily chart lesson must not become a supplemental duplicate');
  // Exercise the shared UI route with a synthetic eligible recommendation, not a production plan mutation.
  c.StudyFlow.englishSupplement = () => ({ lesson: c.CourseContent.lesson(kid), prerequisites: [], remaining: 1 });
  c.Store.get().settings.todayOverride = '25'; c.currentPage = 'today'; c.App.rerender(); click(c, '打开补充讲解');
  assert.equal(c.currentPage, 'courseStudy'); assert.equal(c.Store.get().ui.contentContext, key);
  assert.ok(c.document.getElementById('view').textContent.includes(D.guide.hook));
  assert.equal(c.document.querySelectorAll('.course-question,textarea').length, 0); assertNoMappedContent(c.document.getElementById('view'));
  assert.deepEqual(exposed(c), [false, false]); assert.deepEqual(evidence(c), before);
  assert.deepEqual(clone([c.DAILY_PLANS, c.TASK_CONTRACTS]), bindings);
  assert.deepEqual(clone(c.CourseContent.unplannedLessons().map(lesson => lesson.id)), unplanned);
});

test('Saved later-question drafts remain expanded after reload without forcing all outputs', () => {
  const c = runtime(), ctx = c.CourseContent.context(key); ctx.drafts[fullId] = 'A possible explanation needs a clear uncertainty marker.';
  ctx.teaching = { stage: 'practice', example: 1, practiceCount: 1, selfCheck: 'uncertain', visited: { examples: '2026-09-30' } };
  c.renderLesson(kid); assert.equal(c.document.querySelectorAll('.course-question').length, ids.length);
  assert.equal(c.document.querySelector(`[data-question-id="${fullId}"] textarea`).value, ctx.drafts[fullId]);
  const saved = clone(ctx), before = evidence(c); c.Store.save(true); const n = runtime({ mem: c.mem });
  assert.deepEqual(clone(n.CourseContent.context(key)), saved); assert.deepEqual(evidence(n), before);
  assert.equal(n.CourseContent.finish(key).ok, false); assert.equal(n.Store.get().question_attempts.length, 0);
});

test('Canceling a requested new round preserves submitted answers, drafts, history and mastery evidence', () => {
  const c = runtime(), ctx = start(c); for (const id of ids) c.CourseContent.submit(key, id, 'A saved chart answer.');
  ctx.reflection = '先区分统计事实与可能解释，不把横截面差异写成上升下降。'; assert.ok(c.CourseContent.finish(key).ok);
  c.App.rerender(); const saved = clone(ctx), before = evidence(c); click(c, '新开一轮复习（保留历史）');
  assert.ok([...c.document.querySelectorAll('button')].some(button => button.textContent === '确认开始复习'));
  c.UI.closeModal(); assert.deepEqual(clone(c.CourseContent.context(key)), saved); assert.deepEqual(evidence(c), before);
});

test('Speech and continuation contracts retain precise exposure, alias rejection and old example gates', async () => {
  const legacy = [
    ['WRITE-0036', 'CW-07', ['CX-WRITE-0036-01', 'CW-07-Q01'], 2],
    ['WRITE-0028', 'CN-01', ['CX-WRITE-0028-01', 'CN-01-Q01'], 2],
    ['WRITE-0028', 'CN-02', ['CN-02-Q01'], 3]
  ];
  for (const [legacyKid, legacyMid, expected, exampleIndex] of legacy) {
    const c = runtime(), before = evidence(c), legacyGuide = c.TEACHING_GUIDES.guides[legacyKid];
    assert.deepEqual(clone(legacyGuide.material_review_question_ids[legacyMid]), expected);
    const review = c.CourseContent.materialReview(legacyMid); assert.equal(review.ok, true); assert.equal(review.mapped, true);
    assert.deepEqual(clone(review.ids), expected);
    const { panel } = materialPanel(c, 'M:' + legacyMid, true, legacyMid); open(c, panel); await tick(); assert.equal(body(panel).hidden, false);
    assert.deepEqual(exposed(c), [false, false]); assert.ok(expected.every(id => c.LearningEvidence.seen(question(c, id))));
    assert.deepEqual(evidence(c), before);
    const n = runtime(); n.TeachingUI.state(legacyKid).stage = 'examples'; n.TeachingUI.state(legacyKid).example = exampleIndex; n.renderLesson(legacyKid);
    const oldGate = n.document.querySelector('.worked-reference'); assert.ok(oldGate); assert.equal(oldGate.querySelector('.worked-example'), null);
    open(n, oldGate); await tick(); assert.ok(oldGate.querySelector('.worked-example')); assert.deepEqual(exposed(n), [false, false]);
    for (const mode of ['delete', 'cross', 'duplicate']) {
      const b = runtime(), g = b.TEACHING_GUIDES.guides[legacyKid];
      if (mode === 'delete') delete g.material_review_question_ids[legacyMid];
      if (mode === 'cross') g.material_review_question_ids[legacyMid] = [shortId];
      if (mode === 'duplicate') g.material_review_question_ids[legacyMid].push(expected[0]);
      assert.equal(b.CourseContent.materialReview(legacyMid).ok, false);
      const broken = materialPanel(b, 'DAY:124', true, legacyMid).panel; open(b, broken); await tick(); assert.equal(body(broken).hidden, true);
      assert.ok(expected.every(id => !b.LearningEvidence.seen(question(b, id)))); assert.deepEqual(exposed(b), [false, false]);
    }
  }
});

test('Every registered guide fails closed when its full mapping is deleted, misplaced or replaced', () => {
  const registered = ['WRITE-0036', 'WRITE-0028', kid];
  const mutations = [
    (c, id, g) => { delete g.example_review_question_ids; },
    (c, id, g) => { g.example_review_question_ids = {}; },
    (c, id, g) => { g.example_review_question_ids.splice(2, 1); },
    (c, id, g) => { g.example_review_question_ids[0] = g.example_review_question_ids[2]; g.example_review_question_ids[2] = []; },
    (c, id) => { c.TEACHING_GUIDES.guides[id] = {}; },
    (c, id) => { c.TEACHING_GUIDES.guides[id] = clone(c.TEACHING_GUIDES.guides[id === kid ? 'WRITE-0036' : kid]); },
    (c, id) => { delete c.TEACHING_GUIDES.guides[id]; }
  ];
  for (const id of registered) for (const mutate of mutations) {
    const c = runtime(), original = clone(c.TEACHING_GUIDES.guides[id]), before = evidence(c);
    mutate(c, id, c.TEACHING_GUIDES.guides[id]);
    // An invalid declaration must not move an original into the first, normally unexposed position.
    for (const index of [0, 2]) {
      c.TeachingUI.state(id).stage = 'examples'; c.TeachingUI.state(id).example = index; c.renderLesson(id);
      const view = c.document.getElementById('view'); assert.equal(view.querySelector('.worked-reference'), null);
      assertNoMappedContent(view, original.examples[2]);
    }
    assert.ok(original.review_question_ids.every(qid => !c.LearningEvidence.seen(question(c, qid))));
    assert.deepEqual(evidence(c), before);
  }
});

test('All registered guides recheck fixed mappings after an in-flight durable save', async () => {
  for (const id of ['WRITE-0036', 'WRITE-0028', kid]) for (const mode of ['delete', 'move']) {
    const c = runtime(), g = c.TEACHING_GUIDES.guides[id], original = clone(g.examples[2]);
    c.TeachingUI.state(id).stage = 'examples'; c.TeachingUI.state(id).example = 2; c.renderLesson(id);
    const panel = c.document.querySelector('.worked-reference'), wait = deferred(); assert.ok(panel); c.Store.flush = () => wait.promise;
    open(c, panel); await tick();
    if (mode === 'delete') delete g.example_review_question_ids;
    else { g.example_review_question_ids[0] = g.example_review_question_ids[2]; g.example_review_question_ids[2] = []; }
    wait.resolve({ ok: true }); await tick(); assert.equal(body(panel).hidden, true); assertNoMappedContent(panel, original);
  }
});

test('Reviewed mapping accessors return independent arrays and cannot mutate fixed material contracts', () => {
  const c = runtime();
  for (const id of ['WRITE-0036', 'WRITE-0028', kid]) {
    const original = clone(c.TEACHING_GUIDES.guides[id].example_review_question_ids);
    assert.deepEqual(clone(c.CourseContent.reviewedExampleReferences(id)), original);
    const first = c.CourseContent.reviewedExampleReferences(id), second = c.CourseContent.reviewedExampleReferences(id);
    assert.notEqual(first, second); first.forEach((row, i) => assert.notEqual(row, second[i]));
    first[0].push('invalid'); first[2].pop(); first.push(['another-invalid']);
    assert.deepEqual(clone(c.CourseContent.reviewedExampleReferences(id)), original);
    assert.deepEqual(clone(c.TEACHING_GUIDES.guides[id].example_review_question_ids), original);
    for (const materialId of Object.keys(c.TEACHING_GUIDES.guides[id].material_review_question_ids)) {
      assert.equal(c.CourseContent.materialReview(materialId).ok, true);
    }
  }
});

test('Unregistered guides retain their existing direct-rendering behavior', () => {
  const c = runtime(); let count = 0;
  for (const [id] of Object.entries(c.TEACHING_GUIDES.guides)) {
    if (['WRITE-0015','WRITE-0016','WRITE-0017','WRITE-0019','WRITE-0026','WRITE-0023','WRITE-0027','WRITE-0038','WRITE-0036','WRITE-0028'].includes(id)) continue;
    assert.equal(c.CourseContent.reviewedExampleReferences(id), null);
    const examples = c.TeachingUI.examples(id); if (!examples.length) continue;
    assert.equal(c.TeachingUI.reviewedWorked(id, examples[0], 0, examples.length).outerHTML,
      c.TeachingUI.worked(examples[0], 0, examples.length).outerHTML, id);
    count++;
  }
  assert.ok(count > 0); assert.deepEqual(exposed(c), [false, false]); assert.equal(c.Store.get().question_attempts.length, 0);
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
