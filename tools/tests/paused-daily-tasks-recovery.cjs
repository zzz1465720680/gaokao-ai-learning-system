const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { makeRuntime, root } = require('./runtime.cjs');

function runtime() {
  const c = makeRuntime().ctx; c.URL = URL;
  for (const file of ['data/physics', 'core/subjects', 'core/papers', 'data/physicsChecks', 'core/learning_checks', 'core/remediation', 'core/study_flow']) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js', file + '.js'), 'utf8'), c, { filename: file });
  }
  c.Store.get().settings.todayOverride = '9';
  return c;
}
const json = value => JSON.stringify(value);
const rows = c => c.DAILY_PLANS.days.flatMap(d => d.blocks.flatMap(b => b.tasks.map(t => ({ day: d.day, block: b, task: t, contract: c.TASK_CONTRACTS[t.id] }))));
// Audit the authored task wording independently of the legacy contract labels.
const listeningTitles = new Set([
  '听力 1 组（20 题）限时', '错题句跟读 3 遍', '听力 1 组限时 + 场景词补录', '错题句跟读',
  '数字与计算类专练 + 换算词（half/twice/later/earlier）', '六类场景标志词听写 + 场景推断 20 题',
  '易错复盘（过度推断）', '独白读题策略 + 结尾补充信息考点', '独白组限时训练 + 归因',
  '转折定位（but/however 后是答案）专项', '整组限时 20 题', '听力 1 组限时（含真题）',
  '跟读与场景词补录', '真题听力 1 组限时 + 错题句跟读 + 场景词补录'
]);
function isListening(r) { return listeningTitles.has(r.task.text); }
function isVocabulary(r) { return r.contract.task_type === 'vocabulary' || ['d1-b1-t1', 'd5-b1-t0', 'd76-b1-t1', 'd24-b1-t1', 'd77-b1-t0'].includes(r.task.id); }
const results = [];
function test(name, run) {
  try { run(); results.push({ name, passed: true }); console.log('PASS', name); }
  catch (e) { results.push({ name, passed: false, error: e.stack }); console.error('FAIL', name, e.stack); process.exitCode = 1; }
}

test('All 269 days exclude 233 listening and 686 vocabulary tasks, retaining 1557 other tasks and stable IDs', () => {
  const c = runtime(), source = json(c.DAILY_PLANS), contracts = json(c.TASK_CONTRACTS), content = json(c.COURSE_CONTENT);
  const all = rows(c), listening = all.filter(isListening), vocabulary = all.filter(isVocabulary);
  assert.equal(c.DAILY_PLANS.days.length, 269); assert.equal(all.length, 2476);
  assert.equal(listening.length, 233); assert.equal(vocabulary.length, 686);
  assert.equal(listening.filter(r => r.contract.task_type !== 'listening').length, 214);
  const retainedTypes = new Set(); let retainedCount = 0;
  for (const day of c.DAILY_PLANS.days) {
    const original = all.filter(r => r.day === day.day), retained = original.filter(r => !isListening(r) && !isVocabulary(r));
    const expectedSources = Array.from(retained, r => r.task.id);
    const expectedIds = Array.from(original.flatMap((r, i) => isListening(r) || isVocabulary(r) ? [] : ['TASK-D' + String(day.day).padStart(3, '0') + '-' + String(i + 1).padStart(2, '0')]));
    original.forEach(r => assert.equal(c.Engine.dailyTaskEnabled(r.task), retained.includes(r), r.task.id));
    const prepared = c.Lesson.prepare(day.day); assert.ok(prepared.ok, 'Day ' + day.day + ': ' + prepared.reason);
    assert.deepEqual(Array.from(prepared.lesson.tasks, t => t.source_task_id), expectedSources);
    assert.deepEqual(Array.from(prepared.lesson.tasks, t => t.task_id), expectedIds);
    const snapshot = c.Lesson.buildDaySnapshot(day.day);
    assert.deepEqual(Array.from(snapshot.tasks, t => t.source_task_id), expectedSources);
    assert.deepEqual(Array.from(snapshot.tasks, t => t.task_id), expectedIds);
    const stats = c.Engine.dayStats(day.day);
    assert.equal(stats.total, retained.length); assert.equal(stats.minutes, retained.reduce((n, r) => n + r.task.minutes, 0));
    assert.equal(c.Lesson.progress(day.day).totalTasks, retained.length);
    retained.forEach(r => retainedTypes.add(r.contract.task_type)); retainedCount += retained.length;
    delete c.Store.get().lessons[String(day.day)];
  }
  assert.equal(retainedCount, 1557);
  assert.deepEqual([...retainedTypes].sort(), ['cloze', 'external', 'filling', 'grammar', 'reading', 'review', 'writing']);
  assert.equal(json(c.DAILY_PLANS), source); assert.equal(json(c.TASK_CONTRACTS), contracts); assert.equal(json(c.COURSE_CONTENT), content);
  // The mixed exam timetable and weekly standards remain intact.
  for (const id of ['d245-b1-t0', 'd155-b1-t0', 'd190-b1-t0', 'd269-b1-t0']) assert.ok(c.Engine.dailyTaskEnabled(all.find(r => r.task.id === id).task), id);
});

test('Vocabulary and listening opt-ins are independent, strict and reversible, including legacy mislabels', () => {
  const c = runtime(), all = rows(c), s = c.Store.get().settings;
  for (const vocabulary of [undefined, false, 'true', true]) for (const listening of [undefined, false, 'true', true]) {
    s.dailyVocabulary = vocabulary; s.dailyListening = listening;
    for (const r of all) assert.equal(c.Engine.dailyTaskEnabled(r.task), (!isVocabulary(r) || vocabulary === true) && (!isListening(r) || listening === true), r.task.id);
  }
  delete s.dailyVocabulary; delete s.dailyListening;
  const old = { source_task_id: 'd19-b2-t0', task_type: 'reading', title: '旧版已重命名任务', steps: [] };
  assert.equal(c.Engine.dailyTaskEnabled(old), false);
  assert.equal(c.Engine.dailyTaskEnabled({ task_type: 'listening' }), false);
  assert.equal(c.Engine.dailyTaskEnabled({ block_kind: 'listening' }), false);
  const contract = c.TASK_CONTRACTS['d19-b2-t0']; delete c.TASK_CONTRACTS['d19-b2-t0'];
  assert.equal(c.Engine.dailyTaskEnabled(old), false); c.TASK_CONTRACTS['d19-b2-t0'] = contract;
  s.dailyListening = true; assert.equal(c.Engine.dailyTaskEnabled(old), true);
  assert.equal(c.Engine.dailyTaskEnabled(all.find(isVocabulary).task), false);
});

test('Paused started and completed lessons disappear from agendas and completion totals without changing history', () => {
  const c = runtime(), s = c.Store.get(); s.settings.dailyVocabulary = true; s.settings.dailyListening = true;
  const l = c.Lesson.prepare(9).lesson;
  const paused = l.tasks.filter(t => ['listening', 'vocabulary'].includes(t.task_type)); assert.equal(paused.length, 5);
  paused.forEach((t, i) => {
    t.status = i % 2 ? 'COMPLETED' : 'IN_PROGRESS';
    if (i % 2) t.completedAt = new Date().toISOString();
    if (t.steps.length) t.steps[0].drafts = { old: '保留旧答案 ' + i };
    t.legacy_note = '保留旧笔记 ' + i; t.actual_seconds = 600;
    s.taskState['d9-' + t.source_task_id] = { done: i % 2 === 1, source: 'lesson', actual_seconds: 600, at: '2026-09-21T12:00:00Z' };
  });
  s.wordState['W-TEST'] = { word_id: 'W-TEST', last_answer: 'keep', due_date: '2020-01-01' };
  s.contentLearning.audio['DAY:9|LISTEN-OLD'] = { ended: true, lastTime: 123 };
  s.question_attempts.push({ question_id: 'retained-old-answer', answer: 'A', at: '2020-01-01T00:00:00Z', correct: true, hint_used: false });
  const generated = c.StudyFlow.generate(480, ['english'], 'normal'); assert.ok(generated.ok, generated.reason);
  const p = generated.plan;
  paused.forEach(t => { if (!p.items.some(x => x.task === t.task_id)) p.items.push({ id: 'old:' + t.task_id, kind: 'english', subject: 'english', day: 9, task: t.task_id, minutes: 27 }); });
  delete s.settings.dailyVocabulary; delete s.settings.dailyListening;
  const lessonBefore = json(l), planBefore = json(p), recordsBefore = json([s.wordState, s.contentLearning.audio, s.question_attempts, s.taskState]);
  const hasPaused = item => paused.some(t => t.task_id === item.task);
  const visible = c.StudyFlow.plan().items;
  assert.ok(visible.length); assert.ok(visible.every(x => !hasPaused(x)));
  assert.equal(c.StudyFlow.metrics().total, visible.length); assert.equal(c.StudyFlow.metrics().done, 0);
  assert.equal(c.Engine.dayStats(9).total, 7); assert.equal(c.Engine.dayStats(9).done, 0); assert.equal(c.Engine.dayStats(9).minutes, 180);
  assert.equal(c.Lesson.progress(9).totalTasks, 7); assert.equal(c.Lesson.progress(9).minutes, 0);
  assert.equal(json(l), lessonBefore); assert.equal(json(p), planBefore);
  assert.equal(json([s.wordState, s.contentLearning.audio, s.question_attempts, s.taskState]), recordsBefore);
  paused.forEach(t => assert.equal(c.Lesson.getTask(9, t.task_id), t));
  const next = c.StudyFlow.generate(60, ['english'], 'normal'); assert.ok(next.ok, next.reason);
  assert.ok(next.plan.items.every(x => !hasPaused(x))); assert.equal(json(next.plan.revisions.at(-1).items), json(p.items));
  assert.equal(json(c.Lesson.getLesson(9)), lessonBefore);
  c.StudyFlow.state().days['2000-01-01'] = p; delete c.StudyFlow.state().days[c.StudyFlow.today()];
  assert.ok(c.StudyFlow.generate(480, ['english'], 'normal').plan.items.every(x => !hasPaused(x)));
  const refreshed = c.CourseContent.refreshDay(9); assert.ok(refreshed.ok, refreshed.reason);
  assert.equal(json(refreshed.lesson.tasks.filter(t => paused.some(p => p.task_id === t.task_id))), json(paused));
  c.Store.save(true); c.Store.load();
  assert.equal(json([c.Store.get().wordState, c.Store.get().contentLearning.audio, c.Store.get().question_attempts, c.Store.get().taskState]), recordsBefore);
  const restored = runtime(); restored.Store.importJSON(c.Store.exportJSON(), 'replace');
  assert.ok(restored.StudyFlow.plan().items.every(x => !hasPaused(x)));
  assert.equal(json(restored.Lesson.getLesson(9).tasks.filter(t => paused.some(p => p.task_id === t.task_id))), json(paused));
  restored.Store.get().settings.dailyListening = true;
  assert.equal(restored.Lesson.dailyTasks(9).filter(t => t.task_type === 'listening').length, 2);
  assert.equal(restored.Lesson.dailyTasks(9).filter(t => t.task_type === 'vocabulary').length, 0);
});

test('Paused unfinished tasks cannot block completion or inflate required time and done counts', () => {
  const c = runtime(), s = c.Store.get(); s.settings.dailyVocabulary = true; s.settings.dailyListening = true;
  const l = c.Lesson.prepare(9).lesson; s.settings.dailyVocabulary = false; s.settings.dailyListening = false;
  const paused = l.tasks.filter(t => !c.Engine.dailyTaskEnabled(t)), before = json(paused);
  for (const t of c.Lesson.dailyTasks(9)) t.status = 'COMPLETED';
  assert.ok(c.Lesson.completeLesson(9).ok);
  assert.equal(c.Lesson.progress(9).totalTasks, 7); assert.equal(c.Lesson.progress(9).doneTasks, 7);
  assert.equal(c.Engine.dayStats(9).pct, 100); assert.equal(c.Engine.dayStats(9).done, 7);
  assert.equal(json(paused), before); assert.ok(paused.every(t => t.status === 'NOT_STARTED'));
});

fs.mkdirSync(path.join(root, 'docs/recovery'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs/recovery/paused-daily-tasks-tests.json'), JSON.stringify({
  scope: { days: 269, sourceTasks: 2476, pausedListening: 233, legacyMislabelledListening: 214, pausedVocabulary: 686, retained: 1557 },
  results, passed: results.filter(x => x.passed).length, total: results.length
}, null, 2) + '\n');
