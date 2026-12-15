/* Remediation ends like a course: explicit finish choice, separate result page, durable save. */
const assert = require('node:assert/strict');
const { runtime, click, tick, deferred, clone } = require('./recovery-dom-runtime.cjs');
const { returnToToday } = require('./course-page-checks.cjs');
const tests = []; const test = (name, run) => tests.push({ name, run });
const settle = async () => { for (let i = 0; i < 4; i++) await tick(); };
const view = c => c.document.getElementById('view');
function choose(c, value) {
  const radio = c.document.querySelector('.science-self-review input[value="' + value + '"]');
  assert.ok(radio, 'Self-assessment choice is shown'); radio.checked = true;
  radio.dispatchEvent(new c.Event('change'));
}
function seed(c, knowledge) {
  const q = { id: 'E-TEST-0001', knowledge_id: knowledge || '', type: 'mcq', prompt: 'What does the author suggest?',
    options: ['A. Take the bus', 'B. Walk'], option_ids: ['A', 'B'], answer_id: 'A', answer: 'A', explain: '证据在第一段。' };
  const id = 'paper:attempt-1:E-TEST-0001';
  c.Remediation.ensure(id, 'english', q, { kind: 'paper', attempt: 'attempt-1', paper: 'paper-1', title: '英语模拟卷' });
  return id;
}
function item(c, id) {
  const r = c.Remediation.state()[id];
  return { id: 'remedy:' + id + ':' + r.history.length, ref: id, kind: 'remediation', subject: 'english', baseline: r.history.length,
    title: '补习：' + r.source.title, objective: '找出原题卡点，完成一道不同的练习并核对依据。', minutes: 8, priority: 0, reason: '回看讲解' };
}
function setPlan(c, row) {
  c.StudyFlow.generate(60, ['english'], 'normal');
  c.StudyFlow.state().days[c.StudyFlow.today()].items = [row];
  c.Store.save(true);
}
function row(c, task) { return [...view(c).querySelectorAll('[data-task-id]')].find(el => el.getAttribute('data-task-id') === task.id); }
async function openFromToday(c, task) {
  c.App.go('today');
  const found = row(c, task); assert.ok(found, 'Today shows the remediation task');
  found.querySelector('button').dispatchEvent(new c.Event('click')); await settle();
}
test('English remediation without a knowledge link offers completion instead of a dead end', async () => {
  const c = runtime(), id = seed(c), task = item(c, id); setPlan(c, task);
  await openFromToday(c, task);
  assert.equal(c.currentPage, 'remediationStudy');
  const finish = [...view(c).querySelectorAll('button')].find(n => n.textContent === '完成这次补习');
  assert.ok(finish, 'Completion button is present'); assert.equal(finish.disabled, true);
  assert.equal([...view(c).querySelectorAll('button')].some(n => n.textContent === '看明白了，试一道变式'), false, 'No unusable variant action');
  assert.match(view(c).textContent, /本题尚未关联知识点/);
  choose(c, 'understood');
  assert.equal(c.Remediation.state()[id].history.length, 0, 'Choosing a feeling is not completion');
  click(c, '完成这次补习'); await settle();
  assert.equal(c.currentPage, 'remediationCompletion');
  assert.match(view(c).textContent, /本次补习已完成/);
  assert.match(view(c).textContent, /已记入今日完成任务/);
  assert.equal(c.StudyFlow.done(task), true);
  const r = c.Remediation.state()[id];
  assert.equal(r.history.length, 1); assert.equal(r.history[0].stage, 'study'); assert.equal(r.history[0].correct, null);
  assert.equal(r.status, 'retest'); assert.equal(r.dueDate, c.Engine.addDays(c.Physics.dayKey(), 1));
  assert.equal(c.StudyFlow.metrics().answers, 0, 'Reading completion never becomes an answer score');
  returnToToday(c); await settle();
  assert.match(row(c, task).textContent, /已完成/);
  assert.equal(row(c, task).querySelector('button').textContent, '回看');
  row(c, task).querySelector('button').dispatchEvent(new c.Event('click')); await settle();
  assert.equal(c.currentPage, 'remediationCompletion');
  const before = clone(c.Remediation.state()[id]);
  click(c, '回看这次补习'); await settle();
  assert.equal(c.currentPage, 'remediationStudy'); assert.deepEqual(clone(c.Remediation.state()[id]), before);
});
test('Doubtful remediation completion is marked and only schedules the retest', async () => {
  const c = runtime(), id = seed(c), task = item(c, id); setPlan(c, task);
  await openFromToday(c, task);
  choose(c, 'again'); click(c, '完成这次补习'); await settle();
  assert.equal(c.currentPage, 'remediationCompletion');
  assert.ok(view(c).querySelector('.completion-eyebrow-dot.needs-review') || view(c).querySelector('.completion-fact-pill.is-warn'));
  assert.match(view(c).textContent, /本次补习已完成 · 待巩固/);
  assert.match(view(c).textContent, /还有疑惑/);
  assert.match(view(c).textContent, /下次再测.*明天/);
  assert.equal(c.StudyFlow.done(task), true);
  returnToToday(c); await settle();
  assert.equal(row(c, task).querySelector('button').textContent, '回看');
});
test('An open variant must be submitted before the remediation can be completed', async () => {
  const c = runtime(), id = seed(c);
  const r = c.Remediation.state()[id];
  r.active = { question: { id: 'E-TEST-0002', type: 'open', prompt: '改写句子' }, stage: 'practice', independent: true, draft: '', startedAt: new Date().toISOString(), submittedAt: '' };
  const blocked = c.Remediation.completeStudy(id, 'understood');
  assert.equal(blocked.ok, false); assert.match(blocked.reason, /先提交/);
  r.active.submittedAt = new Date().toISOString(); r.active.correct = null; r.active.value = 'understood';
  r.history.push(clone(r.active)); r.dueDate = c.Engine.addDays(c.Physics.dayKey(), 1); r.status = 'retest';
  const again = c.Remediation.completeStudy(id, 'again');
  assert.equal(again.ok, false); assert.match(again.reason, /下一次再测/);
  assert.equal(r.history.length, 1);
});
test('Resolved remediation opens its result page and keeps the record', async () => {
  const c = runtime(), id = seed(c), r = c.Remediation.state()[id];
  r.history.push({ stage: 'study', question: clone(r.sourceQuestion), value: 'understood', correct: null, selfReported: true, independent: false, startedAt: '2026-09-30T01:00:00Z', submittedAt: '2026-09-30T01:05:00Z' });
  r.history.push({ stage: 'retest', question: clone(r.sourceQuestion), value: 'A', correct: true, selfReported: false, independent: true, startedAt: '2026-10-01T01:00:00Z', submittedAt: '2026-10-01T01:06:00Z' });
  r.status = 'resolved'; r.completedAt = '2026-10-01T01:06:00Z';
  c.App.go('remediation'); click(c, '查看记录'); await settle();
  assert.equal(c.currentPage, 'remediationCompletion');
  assert.match(view(c).textContent, /这项补习已完成/);
  assert.match(view(c).textContent, /变式答对/);
  assert.deepEqual(clone(c.Remediation.state()[id]), clone(r));
});
test('Failed completion save stays on the page and retries without duplicating the record', async () => {
  const c = runtime(), id = seed(c), task = item(c, id); setPlan(c, task);
  await openFromToday(c, task);
  choose(c, 'understood'); c.failWrites(true); click(c, '完成这次补习'); await settle();
  assert.equal(c.currentPage, 'remediationStudy');
  assert.match(view(c).textContent, /本次补习完成记录暂未保存/);
  assert.equal(c.Remediation.state()[id].history.length, 0);
  c.failWrites(false); click(c, '重试保存本次完成'); await settle();
  assert.equal(c.currentPage, 'remediationCompletion');
  assert.equal(c.Remediation.state()[id].history.length, 1);
  assert.equal(c.StudyFlow.done(task), true);
});
test('Pending completion, duplicate clicks and stale pages cannot double-submit', async () => {
  const c = runtime(), id = seed(c), task = item(c, id); setPlan(c, task);
  await openFromToday(c, task);
  choose(c, 'understood');
  const wait = deferred(), oldFlush = c.Store.flush; c.Store.flush = () => wait.promise;
  const button = click(c, '完成这次补习'); button.dispatchEvent(new c.Event('click')); await settle();
  assert.equal(c.currentPage, 'remediationStudy'); assert.equal(c.Remediation.state()[id].history.length, 1);
  c.App.go('courses'); wait.resolve({ ok: true }); await settle();
  assert.equal(c.currentPage, 'courses', 'A resolved save never redirects a page the learner already left');
  c.Store.flush = oldFlush; await c.Store.flush();
  const before = clone(c.Remediation.state()[id]);
  button.dispatchEvent(new c.Event('click')); await settle();
  assert.deepEqual(clone(c.Remediation.state()[id]), before);
});
test('Completion record survives a new runtime', async () => {
  const c = runtime(), id = seed(c), task = item(c, id); setPlan(c, task);
  await openFromToday(c, task);
  choose(c, 'understood'); click(c, '完成这次补习'); await settle(); await c.Store.flush();
  const restored = runtime({ mem: c.mem });
  restored.App.go('remediationCompletion');
  assert.match(view(restored).textContent, /本次补习已完成/);
  assert.equal(restored.StudyFlow.done(task), true);
  restored.Store.get().ui.remediationCompletion.id = 'paper:missing:1'; restored.App.rerender();
  assert.match(view(restored).textContent, /没有可显示的完成记录/);
});
(async () => { let passed = 0; for (const row of tests) { try { await row.run(); passed++; console.log('PASS ' + row.name); } catch (error) { console.error('FAIL ' + row.name + '\n' + error.stack); } } console.log(JSON.stringify({ passed, total: tests.length, scope: 'controlled DOM and isolated records; no native desktop or real AI request' })); if (passed !== tests.length) process.exitCode = 1; })();
