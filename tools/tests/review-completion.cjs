/* 复现迁移前的理科自评和复习存档，现行必做课另用完整数据验证。 */
const assert = require('node:assert/strict');
const { legacyRuntime: runtime, click, tick, deferred, clone } = require('./recovery-dom-runtime.cjs');
const { returnToToday } = require('./course-page-checks.cjs');
const tests = [];
const test = (name, run) => tests.push({ name, run });
const settle = async () => { for (let i = 0; i < 4; i++) await tick(); };
const view = c => c.document.getElementById('view');
function choose(c, value) {
  const radio = c.document.querySelector('.science-self-review input[value="' + value + '"]');
  assert.ok(radio, 'Self-assessment choice is shown'); radio.checked = true;
  radio.dispatchEvent(new c.Event('change'));
}
function task(api, id, round = 1) {
  return { id: api.subject + ':' + id + ':' + round, kind: api.subject === 'physics' ? 'physics' : 'subject', subject: api.subject,
    kid: id, round, title: api.lesson(id).title, minutes: round > 1 ? 8 : 25 };
}
function setPlan(c, items) {
  c.StudyFlow.generate(60, [items[0].subject], 'normal');
  c.StudyFlow.state().days[c.StudyFlow.today()].items = items;
  c.Store.save(true);
}
function row(c, item) { return [...view(c).querySelectorAll('[data-task-id]')].find(el => el.getAttribute('data-task-id') === item.id); }
async function openEnding(c, api, id) {
  c.LearningUI.openCourse(api.subject, id); await settle();
  click(c, '02 看怎么用'); await settle();
}
function evidence(c) { const s = c.Store.get(); return clone({ answers: s.question_attempts, mastery: s.masteryEvidence, checks: s.physicsChecks, settlements: s.settlements }); }
for (const sid of ['biology', 'math', 'physics', 'chemistry']) {
  test(sid + ': explicit completion, separate result page and clear Today status', async () => {
    const c = runtime(), api = c.SubjectLearning.get(sid), id = api.data.order[0], item = task(api, id);
    setPlan(c, [item]); const before = evidence(c);
    await openEnding(c, api, id);
    const button = [...view(c).querySelectorAll('button')].find(node => node.textContent === '完成本课学习');
    assert.equal(button.disabled, true);
    choose(c, 'understood'); assert.equal(api.context(id).completedAt, '', 'choosing a feeling is not completion');
    click(c, '完成本课学习'); await settle();
    assert.equal(c.currentPage, 'scienceCompletion');
    assert.equal(view(c).querySelector('.completion-stage-title').textContent, '本课完成');
    assert.equal(view(c).querySelector('.completion-next-title').textContent, '今天安排的 1 项课程已全部完成');
    assert.equal(c.StudyFlow.done(item), true); assert.deepEqual(evidence(c), before);
    returnToToday(c);
    assert.equal(view(c).querySelector('.nav-progress-card .nav-card-sub').textContent, '1 / 1 项'); assert.equal(row(c, item).querySelector('button').textContent, '回看');
    assert.equal(c.document.querySelector('.today-focus button').textContent, '回看上次课程');
    row(c, item).querySelector('button').dispatchEvent(new c.Event('click'));
    assert.equal(c.currentPage, 'scienceCompletion');
    const completedAt = api.context(id).completedAt, due = api.context(id).dueDate;
    click(c, '回看讲解'); await settle();
    assert.equal(api.context(id).round, 1); assert.equal(api.context(id).completedAt, completedAt); assert.equal(api.context(id).dueDate, due);
    assert.equal(view(c).querySelector('.science-self-review'), null, 'completed rounds cannot be mistaken for a new review');
  });
}
test('Due review starts exactly one new round, preserves old work, survives replan/reload, and completes that round', async () => {
  const c = runtime(), api = c.SubjectLearning.get('biology'), id = api.data.order[0];
  const old = api.context(id); old.reflection = 'preserved note'; old.drafts.saved = 'preserved draft'; old.responses.saved = { value: 'preserved answer', review: 'understood' };
  api.conceptReview(id, 'understood', 1); const archived = clone(api.context(id)); delete archived.history;
  c.advance(86400000); const item = c.StudyFlow.generate(60, ['biology'], 'normal').plan.items.find(x => x.kid === id && x.round === 2);
  assert.ok(item); c.App.go('today');
  row(c, item).querySelector('button').dispatchEvent(new c.Event('click')); await settle();
  assert.equal(api.context(id).round, 2); assert.equal(api.context(id).completedAt, '');
  assert.equal(api.context(id).history.length, 1); assert.deepEqual(clone(api.context(id).history[0]), archived);
  assert.equal(c.StudyFlow.started(item), true);
  const replanned = c.StudyFlow.generate(5, ['biology'], 'normal'); assert.ok(replanned.plan.items.some(x => x.id === item.id));
  await c.Store.flush(); const restored = runtime({ mem: c.mem });
  assert.deepEqual(clone(restored.SubjectLearning.get('biology').context(id)), clone(api.context(id)));
  click(c, '02 看怎么用'); await settle(); choose(c, 'understood'); click(c, '完成本次复习'); await settle();
  assert.equal(c.currentPage, 'scienceCompletion'); assert.equal(c.StudyFlow.done(item), true);
  assert.equal(api.context(id).dueDate, api.dayKey(3)); assert.deepEqual(clone(api.context(id).history[0]), archived);
  returnToToday(c); assert.match(row(c, item).textContent, /已完成复习/);
  assert.equal(row(c, item).querySelector('button').textContent, '回看'); assert.equal(c.StudyFlow.metrics().answers, 0);
});
test('Doubtful completion counts today and schedules tomorrow without inventing mastery', async () => {
  const c = runtime(), api = c.SubjectLearning.get('biology'), id = api.data.order[0], item = task(api, id);
  setPlan(c, [item]); const before = evidence(c);
  await openEnding(c, api, id); choose(c, 'again'); click(c, '完成本课学习'); await settle();
  assert.equal(view(c).querySelector('.completion-stage-title').textContent, '本课完成 · 待巩固');
  assert.match(view(c).querySelector('.completion-fact-pills').textContent, /下次复习明天/);
  assert.equal(c.StudyFlow.done(item), true); assert.equal(c.Subjects.progress('biology', id), 'weak'); assert.deepEqual(evidence(c), before);
  returnToToday(c); assert.match(row(c, item).textContent, /已完成学习 · 待巩固/);
});
test('Completed totals include every position, including a second item, and the hero advances', async () => {
  const c = runtime(), api = c.SubjectLearning.get('biology'), ids = api.data.order.slice(0, 3), items = ids.map(id => task(api, id));
  setPlan(c, items); api.conceptReview(ids[0], 'understood', 1); api.conceptReview(ids[1], 'understood', 1);
  c.Store.get().ui.navigationResume = { page: 'subjectStudy', subject: 'biology', title: api.lesson(ids[1]).title, params: { studySubject: 'biology', subjectLessons: { biology: ids[1] } } };
  c.App.go('today'); assert.equal(view(c).querySelector('.nav-progress-card .nav-card-sub').textContent, '2 / 3 项');
  assert.equal(c.document.querySelector('.today-focus button').textContent, '开始下一项');
  assert.match(c.document.querySelector('.today-focus').textContent, new RegExp(api.lesson(ids[2]).title));
});
test('Review queue keeps an active review visible and does not reset it when resumed', async () => {
  const c = runtime(), api = c.SubjectLearning.get('biology'), id = api.data.order[0];
  api.conceptReview(id, 'understood', 1); c.advance(86400000); c.App.go('reviewQueue');
  click(c, '开始本次复习'); await settle(); assert.equal(api.context(id).round, 2);
  api.context(id).reflection = 'current review note'; c.App.go('reviewQueue'); assert.match(view(c).textContent, /复习中/);
  click(c, '继续本次复习'); await settle(); assert.equal(api.context(id).round, 2); assert.equal(api.context(id).history.length, 1); assert.equal(api.context(id).reflection, 'current review note');
});
test('Review start waits for durable save and retries a failed flush without opening extra rounds', async () => {
  const c = runtime(), api = c.SubjectLearning.get('biology'), id = api.data.order[0];
  api.conceptReview(id, 'understood', 1); c.advance(86400000); const item = task(api, id, 2); setPlan(c, [item]); c.App.go('today');
  const originalFlush = c.Store.flush; const wait = deferred(); c.Store.flush = () => wait.promise;
  const button = row(c, item).querySelector('button'); button.dispatchEvent(new c.Event('click')); button.dispatchEvent(new c.Event('click')); await settle();
  assert.equal(api.context(id).round, 2); assert.equal(api.context(id).history.length, 1); assert.equal(c.currentPage, 'today');
  wait.resolve({ ok: false, error: 'fixture durable failure' }); await settle(); assert.match(view(c).textContent, /暂未保存/);
  c.Store.flush = originalFlush; click(c, '重试开始复习'); await settle();
  assert.equal(c.currentPage, 'subjectStudy'); assert.equal(api.context(id).round, 2); assert.equal(api.context(id).history.length, 1);
});
test('Failed initial writes roll back review creation and retry the operation', async () => {
  const c = runtime(), api = c.SubjectLearning.get('biology'), id = api.data.order[0];
  api.conceptReview(id, 'understood', 1); const before = clone(api.context(id)); c.advance(86400000); const item = task(api, id, 2); setPlan(c, [item]); c.App.go('today');
  c.failWrites(true); row(c, item).querySelector('button').dispatchEvent(new c.Event('click')); await settle();
  assert.deepEqual(clone(api.context(id)), before); assert.equal(c.currentPage, 'today');
  c.failWrites(false); click(c, '重试开始复习'); await settle(); assert.equal(api.context(id).round, 2); assert.equal(api.context(id).history.length, 1);
});
test('Failed completion never shows a success page; retry persists the selected self-assessment', async () => {
  const c = runtime(), api = c.SubjectLearning.get('biology'), id = api.data.order[0];
  await openEnding(c, api, id); choose(c, 'again'); c.failWrites(true); click(c, '完成本课学习'); await settle();
  assert.equal(api.context(id).completedAt, ''); assert.equal(c.currentPage, 'subjectStudy'); assert.match(view(c).textContent, /未保存完成/);
  c.failWrites(false); click(c, '重试保存当前记录'); await settle();
  assert.equal(c.currentPage, 'scienceCompletion'); assert.equal(api.context(id).conceptReview.value, 'again');
});
test('Pending completion, duplicate clicks and stale pages cannot redirect or double-submit', async () => {
  const c = runtime(), api = c.SubjectLearning.get('biology'), id = api.data.order[0];
  await openEnding(c, api, id); choose(c, 'understood'); const wait = deferred(); const oldFlush = c.Store.flush; c.Store.flush = () => wait.promise;
  const button = click(c, '完成本课学习'); button.dispatchEvent(new c.Event('click')); await settle();
  assert.equal(c.currentPage, 'subjectStudy'); assert.equal(api.context(id).conceptReview.history.length, 0);
  c.App.go('courses'); wait.resolve({ ok: true }); await settle(); assert.equal(c.currentPage, 'courses');
  c.Store.flush = oldFlush; await c.Store.flush();
  const before = clone(api.context(id)); button.dispatchEvent(new c.Event('click')); await settle(); assert.deepEqual(clone(api.context(id)), before);
});
test('Completion route survives a new runtime and rejects unfinished or stale target records', async () => {
  const c = runtime(), api = c.SubjectLearning.get('biology'), id = api.data.order[0];
  await openEnding(c, api, id); choose(c, 'understood'); click(c, '完成本课学习'); await settle(); await c.Store.flush();
  const restored = runtime({ mem: c.mem }); restored.App.go('scienceCompletion'); assert.equal(view(restored).querySelector('.completion-stage-title').textContent, '本课完成');
  assert.equal(restored.Store.get().ui.scienceCompletion.id, id);
  restored.Store.get().ui.scienceCompletion.round = 99; restored.App.rerender(); assert.match(view(restored).textContent, /没有可显示的完成记录/);
});
(async () => { let passed = 0; for (const item of tests) { try { await item.run(); passed++; console.log('PASS ' + item.name); } catch (error) { console.error('FAIL ' + item.name + '\n' + error.stack); } } console.log(JSON.stringify({ passed, total: tests.length, scope: 'controlled DOM and isolated records; no native desktop or real AI request' })); if (passed !== tests.length) process.exitCode = 1; })();
