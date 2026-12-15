/* 旧课的示范与讲解恢复在迁移前课程环境中验证，现行首页复用真实排程。 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runtime: currentRuntime, legacyRuntime: runtime, clone, click, body, tick, deferred, root } = require('./recovery-dom-runtime.cjs');
const tests = [];
const test = (name, run) => tests.push({ name, run });
const kid = 'MATH-LOGIC-0001';
test('当前首页默认展开全日安排，调时后清除旧筛选，次日恢复常用选科和时长', () => {
  const c = currentRuntime(), F = c.StudyFlow;
  const get = selector => c.document.querySelector('#view ' + selector);
  const rows = () => [...c.document.querySelectorAll('#todayTasks [data-task-id]')];
  function assertAllVisible() {
    const plan = F.plan();
    assert.ok(plan.items.length);
    assert.deepEqual(rows().map(n => n.getAttribute('data-task-id')), Array.from(plan.items, item => item.id));
    assert.equal(get('.nav-progress-card .nav-card-sub').textContent, '0 / ' + plan.items.length + ' 项');
    assert.equal(get('.today-focus h2').textContent, F.nextAgendaItem().title);
    assert.ok(!get('.nav-group-head[aria-expanded="false"]'));
  }
  c.App.go('today');
  const usual = F.getTodayBudgetState();
  assertAllVisible();
  get('.nav-chip[data-subject="english"]').click();
  assert.ok(rows().length && rows().length < F.plan().items.length);
  get('.nav-group-head').click();
  assert.equal(rows().length, 0);
  get('.nav-weight-row[data-subject="math"] .nav-switch').click();
  get('.nav-minutes-input').value = '75';
  get('.nav-apply-btn').click();
  assertAllVisible();
  assert.equal(F.plan().budget, 75);
  assert.ok(!F.plan().subjects.includes('math'));
  assert.deepEqual(clone(F.getTodayBudgetState().usualSubjects), clone(usual.usualSubjects));
  assert.equal(F.getTodayBudgetState().usualMinutes, usual.usualMinutes);
  assert.ok(F.getTodayBudgetState().isTodayOverride);
  click(c, '7 小时');
  assert.equal(F.plan().budget, 420);
  assert.equal(F.getTodayBudgetState().usualMinutes, usual.usualMinutes);
  get('.nav-min-btn').click();
  assert.equal(F.plan().budget, 30);
  assert.equal(get('.nav-minutes-input').value, '30');
  get('.nav-group-head').click();
  c.advance(86400000);
  c.App.go('today');
  assertAllVisible();
  assert.equal(F.getTodayBudgetState().isTodayOverride, false);
  assert.equal(F.plan().budget, usual.usualMinutes);
  assert.deepEqual(clone(F.plan().subjects), clone(usual.usualSubjects));
});

test('临时安排恢复常用模板时，写入失败不丢当天计划', () => {
  const c = currentRuntime(), F = c.StudyFlow;
  assert.ok(F.setTodayBudget(75, { subjects: ['english'] }).ok);
  const before = clone(F.plan());
  c.failWrites(true);
  assert.equal(F.clearTodayBudget().ok, false);
  assert.deepEqual(clone(F.plan()), before);
  assert.equal(F.getTodayBudgetState().effectiveMinutes, 75);
  c.failWrites(false);
  assert.ok(F.clearTodayBudget().ok);
  assert.equal(F.plan().budget, F.getTodayBudgetState().usualMinutes);
  assert.equal(F.getTodayBudgetState().isTodayOverride, false);
});

function setup() {
  const c = runtime();
  const result = c.StudyFlow.generate(60, ['math'], 'normal');
  assert.equal(result.ok, true);
  const item = result.plan.items.find(item => item.kid === kid);
  assert.ok(item, '60-minute mathematics plan includes LOGIC0001');
  return { c, api: c.SubjectLearning.get('math'), item };
}
function courseItem(api, id, round = 1) {
  return { id: api.subject + ':' + id + ':' + round, kind: api.subject === 'physics' ? 'physics' : 'subject', subject: api.subject, kid: id, round, minutes: 25, title: api.lesson(id).title };
}
function assessment(c) {
  const s = c.Store.get();
  return clone({ attempts: s.question_attempts, mastery: s.masteryEvidence, kbMastery: s.kbMastery, checks: s.physicsChecks, papers: s.papers, settlements: s.settlements });
}
function assertReadingOnly(c, api, item, before) {
  const ctx = api.context(item.kid);
  assert.equal(ctx.readDone, false);
  assert.equal(ctx.completedAt, '');
  assert.equal(ctx.conceptReview, null);
  assert.deepEqual(clone(ctx.responses), {});
  assert.deepEqual(clone(ctx.drafts), {});
  assert.equal(c.StudyFlow.done(item), false);
  assert.deepEqual(assessment(c), before);
  assert.equal(c.StudyFlow.metrics().answers, 0);
}
function assertRetained(c, item, mode = 'normal', subjects = ['math']) {
  const original = clone(c.StudyFlow.plan());
  const result = c.StudyFlow.generate(5, subjects, mode);
  assert.equal(result.ok, true);
  assert.equal(result.plan.budget, 5);
  const retained = clone(item);
  // 已完成记录留在清单，重排后无需再占用专注块。
  if (c.StudyFlow.done(item)) delete retained.focusBlock;
  assert.deepEqual(clone(result.plan.items), [retained]);
  assert.deepEqual(clone(result.plan.revisions.at(-1).items), original.items);
}
function panel(c, prefix) {
  const found = [...c.document.querySelectorAll('#view details')].find(el => el.firstElementChild.textContent.startsWith(prefix));
  assert.ok(found, 'Missing reference panel: ' + prefix);
  return found;
}

test('Empty context and leaving the course shell before references display do not start a daily task', async () => {
  const { c, api, item } = setup();
  assert.equal(c.StudyFlow.started(item), false);
  api.context(kid);
  assert.equal(c.StudyFlow.started(item), false);
  c.StudyUI.run(item);
  assert.equal(api.context(kid).teaching.updatedAt, undefined);
  assert.equal(c.StudyFlow.started(item), false);
  c.App.go('today');
  await tick();
  assert.equal(c.StudyFlow.started(item), false, 'detached automatic references do not start the lesson');
  assert.ok([...c.document.querySelectorAll('#view button')].some(el => el.textContent === '开始'));
  assert.ok(c.StudyFlow.generate(5, ['math'], 'normal').plan.items.length === 0);
});

test('Switching a complete example changes Today to Continue and survives the 60-to-5-minute UI replan', async () => {
  const { c, api, item } = setup();
  const before = assessment(c);
  const prerequisites = clone(api.prerequisites('MATH-LOGIC-0002'));
  c.StudyUI.run(item);
  await tick();
  click(c, '02 看怎么用');
  await tick();
  const expectedExample = api.courseExamples(kid)[1];
  click(c, '看下一例的变化 →');
  await tick();
  assert.equal(api.context(kid).teaching.exampleKey, expectedExample.identity);
  assert.equal(api.selectedExample(kid).identity, expectedExample.identity);
  assert.equal(api.context(kid).teaching.example, expectedExample.legacyIndex, 'numeric compatibility preserves the original representative index');
  assert.ok(expectedExample.originals.some(entry => entry.key === api.examples(kid)[api.context(kid).teaching.example].key));
  assert.ok(api.context(kid).teaching.updatedAt);
  const expectedExposureIds = new Set([
    ...api.guideRegionQuestions(kid, 'concept'), ...api.guideRegionQuestions(kid, 'diagram'),
    ...api.courseExamples(kid).slice(0, 2).flatMap(entry => entry.originals.flatMap(original => original.questionIds))
  ]);
  const expectedReferenceSources = [
    'guide-concept:' + kid, 'guide-diagram:' + kid,
    ...api.courseExamples(kid).slice(0, 2).flatMap(entry => entry.originals.map(original => 'example:' + original.key))
  ];
  assert.deepEqual(Object.keys(api.context(kid).exposures).sort(), [...expectedExposureIds].sort(), 'every displayed reference is recorded, with no undeclared exposures');
  assert.deepEqual(clone(api.context(kid).referenceViews.map(view => view.source)).sort(), expectedReferenceSources.sort(), 'every retained source variant is recorded before display');
  assert.deepEqual(clone(runtime({ mem: c.mem }).SubjectLearning.get('math').context(kid)), clone(api.context(kid)), 'visible references and stable selection survive a fresh runtime');
  assert.equal(c.document.querySelectorAll('.worked-example').length, 1);
  assert.ok(c.document.querySelector('.worked-example').textContent.includes(expectedExample.example.answer));
  assert.equal(c.StudyFlow.started(item), true);
  assertReadingOnly(c, api, item, before);
  assert.deepEqual(clone(api.prerequisites('MATH-LOGIC-0002')), prerequisites);
  click(c, '← 今天的安排');
  assert.ok([...c.document.querySelectorAll('#view button')].some(el => el.textContent === '继续上次学习'));
  assert.equal(c.document.querySelector('.agenda-row button').textContent, '继续');
  c.document.querySelector('input[aria-label="今天总学习时间"]').value = '5';
  click(c, '按这个时间安排');
  assert.deepEqual(clone(c.StudyFlow.plan().items), [clone(item)]);
  assert.equal(c.StudyFlow.plan().budget, 5);
  const notice = c.document.querySelector('#view .nav-budget-notice');
  assert.ok(notice && notice.textContent.includes('超过预算 ' + (item.minutes - 5) + ' 分钟'));
  assert.equal(c.StudyFlow.getTodayBudgetState().usualMinutes, 60);
  assert.equal(c.StudyFlow.getTodayBudgetState().effectiveMinutes, 5);
  assertReadingOnly(c, api, item, before);
  click(c, '继续上次学习');
  assert.equal(api.context(kid).teaching.exampleKey, expectedExample.identity);
  assert.equal(api.selectedExample(kid).identity, expectedExample.identity);
  assert.equal(c.currentPage, 'subjectStudy');
});

for (const region of ['concept', 'diagram']) {
  test('Automatically displaying the ' + region + ' reference starts only the current lesson and retains it on replan', async () => {
    const { c, api, item } = setup();
    const before = assessment(c);
    const pending = deferred();
    c.Store.flush = () => pending.promise;
    c.StudyUI.run(item);
    const reference = panel(c, region === 'concept' ? '展开深入概念讲解' : '展开条件图解');
    assert.equal(body(reference).hidden, true);
    await tick();
    assert.equal(body(reference).hidden, true, 'automatic content remains hidden before durable save');
    assert.equal(body(reference).textContent, '', 'reference content is not inserted before durable save');
    pending.resolve({ ok: true });
    await tick();
    assert.equal(body(reference).hidden, false);
    const savedReference = api.context(kid).referenceViews.find(view => view.source === 'guide-' + region + ':' + kid);
    assert.ok(savedReference);
    assert.deepEqual(clone(savedReference.questionIds).sort(), clone(api.guideRegionQuestions(kid, region)).sort());
    assert.deepEqual(clone(runtime({ mem: c.mem }).SubjectLearning.get('math').context(kid)), clone(api.context(kid)));
    assert.ok(api.context(kid).teaching.updatedAt);
    assert.equal(c.StudyFlow.started(item), true);
    assertReadingOnly(c, api, item, before);
    assertRetained(c, item);
  });
}

test('A directly opened example with an empty question mapping still counts as teaching activity', () => {
  const { c, api, item } = setup();
  const before = assessment(c);
  assert.equal(api.exposeExample(kid, 'guide:1', item.round).ok, true);
  assert.deepEqual(clone(api.context(kid).exposures), {});
  assert.equal(api.context(kid).referenceViews.length, 1);
  assert.ok(api.context(kid).teaching.updatedAt);
  assert.equal(c.StudyFlow.started(item), true);
  assertRetained(c, item, 'minimum');
  assertReadingOnly(c, api, item, before);
});

for (const existing of [false, true]) {
  test('Cross-lesson exposure does not start a ' + (existing ? 'pre-existing empty' : 'reference-only') + ' target context', () => {
    const { c, api, item } = setup();
    const targetId = 'MATH-LOGIC-0004';
    if (existing) api.context(targetId);
    assert.equal(api.exposeGuideRegion(kid, 'diagram', item.round).ok, true);
    const target = api.state().contexts[targetId];
    assert.ok(target);
    assert.ok(Object.keys(target.exposures).length > 0);
    assert.ok(target.referenceViews.length > 0);
    assert.equal(target.teaching.updatedAt, undefined);
    if (!existing) assert.equal(target.referenceOnly, true);
    const targetItem = courseItem(api, targetId);
    assert.equal(c.StudyFlow.started(targetItem), false);
    c.StudyFlow.state().days[c.StudyFlow.today()].items.push(targetItem);
    assertRetained(c, item);
  });
}

test('A reference-only target becomes started after its own deliberate teaching action', () => {
  const { c, api, item } = setup();
  api.exposeGuideRegion(kid, 'diagram', item.round);
  const targetId = 'MATH-LOGIC-0004', targetItem = courseItem(api, targetId);
  assert.equal(c.StudyFlow.started(targetItem), false);
  assert.equal(api.setTeaching(targetId, { example: 1 }, targetItem.round).ok, true);
  assert.equal(api.context(targetId).referenceOnly, undefined);
  assert.equal(c.StudyFlow.started(targetItem), true);
  assert.equal(c.StudyFlow.done(targetItem), false);
});

test('Legacy read, response, and nonempty draft markers retain their existing meaning without teaching metadata', () => {
  for (const evidence of [{ readDone: true }, { responses: { old: { value: '保留原答复' } } }, { drafts: { old: '保留原草稿' } }]) {
    const { c, api, item } = setup();
    api.state().contexts[kid] = Object.assign({ id: kid, round: 1, history: [] }, evidence);
    const snapshot = clone(api.state().contexts[kid]);
    assert.equal(c.StudyFlow.started(item), true);
    assertRetained(c, item);
    assert.deepEqual(clone(api.state().contexts[kid]), snapshot);
  }
  const { c, api, item } = setup();
  api.state().contexts[kid] = { id: kid, round: 1, drafts: { empty: '' }, responses: {}, teaching: {} };
  assert.equal(c.StudyFlow.started(item), false);
});

test('Historical teaching timestamps never start a fresh round, and current activity does not leak into a stale item', () => {
  const { c, api, item } = setup();
  api.setTeaching(kid, { example: 1 }, item.round);
  api.conceptReview(kid, 'understood', item.round);
  const prior = clone(api.context(kid));
  assert.equal(api.retry(kid, item.round).ok, true);
  const second = courseItem(api, kid, 2);
  const history = clone(api.context(kid).history);
  assert.ok(history[0].teaching.updatedAt);
  assert.equal(c.StudyFlow.started(second), false);
  assert.equal(c.StudyFlow.started(item), false);
  assert.equal(c.StudyFlow.done(item), true, 'historical completion remains available');
  c.StudyFlow.state().days[c.StudyFlow.today()].items = [second];
  assert.deepEqual(clone(c.StudyFlow.generate(5, ['math'], 'normal').plan.items), []);
  assert.equal(api.setTeaching(kid, { example: 1 }, second.round).ok, true);
  assert.equal(c.StudyFlow.started(second), true);
  assert.equal(c.StudyFlow.started(item), false);
  assert.deepEqual(clone(api.context(kid).history), history);
  assert.equal(history[0].completedAt, prior.completedAt);
});

test('Invalid positions, stale callbacks, and failed writes never create a started marker', async () => {
  const { c, api, item } = setup();
  assert.equal(api.setTeaching(kid, { example: 999 }, item.round).ok, false);
  assert.equal(api.setTeaching(kid, { example: 1 }, item.round + 1).ok, false);
  assert.equal(c.StudyFlow.started(item), false);
  api.context(kid).teaching.stage = 'examples'; // Fixture: an unstarted legacy example position.
  const before = assessment(c);
  c.failWrites(true);
  c.StudyUI.run(item);
  click(c, '看下一例的变化 →');
  await tick();
  assert.equal(api.context(kid).teaching.example, 0);
  assert.equal(api.context(kid).teaching.updatedAt, undefined);
  assert.deepEqual(clone(api.context(kid).exposures), {});
  assert.equal((api.context(kid).referenceViews || []).length, 0);
  assert.equal(c.document.querySelectorAll('.worked-example,.worked-steps').length, 0);
  assert.equal(c.StudyFlow.started(item), false);
  assertReadingOnly(c, api, item, before);
  c.failWrites(false);
  click(c, '看下一例的变化 →');
  await tick();
  assert.equal(api.selectedExample(kid).identity, api.courseExamples(kid)[1].identity);
  assert.equal(c.StudyFlow.started(item), true);
  assertReadingOnly(c, api, item, before);
});

test('Saved teaching position and retention survive localStorage reload and backup import without history rewriting', () => {
  const { c, api, item } = setup();
  api.setTeaching(kid, { example: 1 }, item.round);
  api.context(kid).legacyCustom = { preserved: ['unchanged'] };
  assertRetained(c, item);
  const prior = clone(api.context(kid));
  assert.equal(c.Store.save(true).ok, true);
  c.Store.load();
  assert.deepEqual(clone(api.context(kid)), prior);
  assert.equal(c.StudyFlow.started(item), true);
  const loaded = runtime({ mem: c.mem });
  assert.equal(loaded.StudyFlow.started(item), true);
  assert.deepEqual(clone(loaded.SubjectLearning.get('math').context(kid)), prior);
  const imported = runtime();
  assert.equal(imported.Store.importJSON(c.Store.exportJSON(), 'replace'), true);
  assert.equal(imported.StudyFlow.started(item), true);
  assert.deepEqual(clone(imported.SubjectLearning.get('math').context(kid)), prior);
  assertRetained(imported, item);
});

test('Started teaching survives minimum mode and deselecting its subject without adding new over-budget work', () => {
  const { c, api, item } = setup();
  api.setTeaching(kid, { example: 1 }, item.round);
  assertRetained(c, item, 'minimum', ['english']);
  assertRetained(c, item, 'normal', ['physics']);
  assert.equal(c.StudyFlow.done(item), false);
});

test('The shared course branch recognizes teaching in mathematics, physics, chemistry, and biology', () => {
  for (const sid of ['math', 'physics', 'chemistry', 'biology']) {
    const c = runtime(), api = c.SubjectLearning.get(sid), id = api.data.order[0], item = courseItem(api, id);
    api.context(id);
    assert.equal(c.StudyFlow.started(item), false, sid + ' fresh');
    assert.equal(api.setTeaching(id, { stage: 'practice' }, 1).ok, true);
    assert.equal(c.StudyFlow.started(item), true, sid + ' teaching');
    assert.equal(c.StudyFlow.done(item), false, sid + ' not complete');
  }
});

test('Completed tasks still stay retained after teaching-only recognition changes', () => {
  const { c, api, item } = setup();
  assert.equal(api.conceptReview(kid, 'understood', 1).ok, true);
  const prior = clone(api.context(kid));
  assert.equal(c.StudyFlow.done(item), true);
  assertRetained(c, item);
  assert.deepEqual(clone(api.context(kid)), prior);
});

(async () => {
  const results = [];
  for (const { name, run } of tests) {
    try { await run(); results.push({ name, passed: true }); console.log('PASS ' + name); }
    catch (error) { results.push({ name, passed: false, error: String(error.stack || error) }); console.error('FAIL ' + name + '\n' + error.stack); }
  }
  const report = { scope: 'Actual application scripts in linkedom; in-memory localStorage and controlled save failures. No real browser, Windows/WebView2, native IndexedDB, full-suite, or deployment claim.', passed: results.filter(row => row.passed).length, total: results.length, results };
  const output = process.env.STUDY_FLOW_REPORT || path.join(root, 'tmp/test-reports/study-flow-teaching-resume.json');
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
  console.log(report.passed + '/' + report.total + ' passed');
  if (report.passed !== report.total) process.exitCode = 1;
})();
