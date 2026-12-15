/* Focused current-reference rendering and historical-answer preservation. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {runtime, clone, open, body, tick, deferred} = require('./recovery-dom-runtime.cjs');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../content/chemistry_washing_answer_clarification_revision.json')));
const kid = D.knowledge_id, qid = D.question_id, tests = [];
function test(name, run) { tests.push({name, run}); }
function practice(c) {
  c.LearningUI.openCourse('chemistry', kid);
  const api = c.SubjectLearning.get('chemistry');
  assert.ok(api.setTeaching(kid, {stage: 'practice', practiceCount: 2}).ok);
  c.App.rerender();
  return api;
}
function panel(c) {
  return [...c.document.querySelector('[data-question-id="' + qid + '"]').querySelectorAll('details')]
    .find(d => d.firstElementChild.textContent === '查看答案与讲解');
}
function noMastery(c) {
  assert.equal(c.Store.get().question_attempts.length, 0);
  assert.equal(Object.keys(c.Store.get().masteryEvidence).length, 0);
}

test('Current answer and retained old explanation use the existing revision UI after durable exposure', async () => {
  const c = runtime(), api = practice(c), q = api.question(kid, qid);
  assert.equal(q.answer, D.answer);
  assert.equal(q.prompt, D.question_before.prompt);
  assert.equal(q.context, D.question_before.context);
  assert.equal(q.answer_revision.previous_answer, D.previous_answer);
  const p = panel(c), gate = deferred();
  c.Store.flush = () => gate.promise;
  open(c, p);
  await tick();
  assert.equal(body(p).hidden, true);
  gate.resolve({ok: true});
  await tick();
  assert.equal(body(p).hidden, false);
  for (const text of [D.answer, D.reason, D.previous_answer, '修订前的解析（仅供核对历史）']) {
    assert.ok(body(p).textContent.includes(text), 'Missing reference text: ' + text);
  }
  assert.equal(api.context(kid).exposureQuestions[qid].answer, D.answer);
  assert.equal(Object.keys(api.context(kid).responses).length, 0);
  noMastery(c);
});

test('Historical response and first reference snapshots stay exact across new exposure, reload and export/import', () => {
  const c = runtime(), api = c.SubjectLearning.get('chemistry');
  const corrected = api.data.questions[qid];
  api.data.questions[qid] = clone(D.question_before);
  assert.ok(api.submit(kid, qid, '按旧参考保留的作答').ok);
  assert.ok(api.review(kid, qid, 'again').ok);
  assert.ok(api.expose(kid, [qid], 'question:' + qid).ok);
  api.context(kid).drafts[kid + '-APPLY-2'] = '未提交的洗涤损失草稿';
  api.context(kid).reflection = '保留原学习笔记';
  api.context(kid).history = [{round: 0, reflection: '原历史轮次', responses: {old: {value: '历史作答'}}}];
  const response = clone(api.context(kid).responses[qid]);
  const first = clone(api.context(kid).exposureQuestions[qid]);
  const history = clone(api.context(kid).history);
  api.data.questions[qid] = corrected;
  assert.ok(api.submit(kid, qid, '不能覆盖原答').already);
  assert.ok(api.expose(kid, [qid], 'question:' + qid).ok);
  const count = api.context(kid).referenceViews.length;
  assert.ok(api.expose(kid, [qid], 'question:' + qid).ok);
  assert.equal(api.context(kid).referenceViews.length, count);
  assert.deepEqual(clone(api.context(kid).responses[qid]), response);
  assert.deepEqual(clone(api.context(kid).exposureQuestions[qid]), first);
  assert.deepEqual(clone(api.context(kid).history), history);
  assert.equal(first.answer, D.previous_answer);
  assert.equal(api.context(kid).responses[qid].correct, null);
  const saved = clone(api.context(kid));
  c.Store.save(true);
  const n = runtime({mem: c.mem});
  assert.deepEqual(clone(n.SubjectLearning.get('chemistry').context(kid)), saved);
  const imported = runtime();
  assert.equal(imported.Store.importJSON(c.Store.exportJSON(), 'replace'), true);
  assert.deepEqual(clone(imported.SubjectLearning.get('chemistry').context(kid)), saved);
  noMastery(c);
});

test('Failed durable exposure or navigation during a save never reveals the revised answer', async () => {
  for (const interrupted of [false, true]) {
    const c = runtime(), api = practice(c), p = panel(c), gate = deferred();
    c.Store.flush = () => gate.promise;
    open(c, p);
    await tick();
    assert.equal(body(p).hidden, true);
    if (interrupted) c.LearningUI.openCourse('chemistry', 'CHEM-EXPT-0014');
    gate.resolve({ok: interrupted});
    await tick();
    assert.equal(body(p).hidden, true);
    assert.equal(Object.keys(api.context(kid).responses).length, 0);
    noMastery(c);
  }
});

(async () => {
  let failed = 0;
  for (const {name, run} of tests) {
    try { await run(); console.log('PASS ' + name); }
    catch (error) { failed++; console.error('FAIL ' + name + '\n' + error.stack); }
  }
  if (failed) process.exitCode = 1;
})();
