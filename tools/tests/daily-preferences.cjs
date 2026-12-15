const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { makeRuntime, root } = require('./runtime.cjs');
const { loadPapers } = require('../validate_paper.cjs');
function runtime() {
  const c = makeRuntime().ctx; c.URL = URL;
  for (const file of ['data/physics', 'core/subjects', 'core/papers', 'data/physicsChecks', 'core/learning_checks', 'core/remediation', 'core/study_flow']) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js', file + '.js'), 'utf8'), c);
  }
  c.Store.get().settings.todayOverride = '9';
  return c;
}
function test(name, run) { try { run(); console.log('PASS', name); } catch (e) { console.error('FAIL', name, e.stack); process.exitCode = 1; } }

test('Daily lessons and AI snapshots skip word and listening work without changing retained task IDs', () => {
  const c = runtime(), raw = JSON.stringify(c.DAILY_PLANS);
  for (const day of [1, 5, 6, 9, 10, 76]) {
    const r = c.Lesson.prepare(day); assert.ok(r.ok, r.reason);
    const tasks = r.lesson.tasks, snap = c.Lesson.buildDaySnapshot(day);
    assert.ok(tasks.every(t => !['vocabulary', 'listening'].includes(t.task_type) && !t.word_ids.length));
    assert.deepEqual(Array.from(tasks, t => t.task_id), Array.from(snap.tasks, t => t.task_id));
  }
  const nine = c.Lesson.getLesson(9);
  assert.equal(nine.tasks.find(t => t.source_task_id === 'd9-b1-t0').task_id, 'TASK-D009-04');
  assert.equal(nine.tasks.find(t => t.source_task_id === 'd9-b3-t0').task_id, 'TASK-D009-10');
  assert.equal(c.Engine.dayStats(9).total, 7);
  assert.equal(c.Engine.dayStats(9).minutes, 180);
  assert.equal(c.Lesson.progress(9).totalTasks, 7);
  assert.equal(JSON.stringify(c.DAILY_PLANS), raw);
  c.CourseContent.refreshDay(9);
  assert.ok(c.Lesson.getLesson(9).tasks.every(t => t.task_type !== 'vocabulary'));
});

test('Existing started and completed vocabulary is excluded from agendas and rollover, with history intact', () => {
  const c = runtime(), s = c.Store.get(); s.settings.dailyVocabulary = true;
  const l = c.Lesson.prepare(9).lesson, vocab = l.tasks.filter(t => t.task_type === 'vocabulary');
  vocab[0].status = 'IN_PROGRESS'; vocab[0].steps[0].drafts = { old: 'kept answer' };
  vocab[1].status = 'COMPLETED'; vocab[1].completedAt = new Date().toISOString();
  s.wordState['W-TEST'] = { word_id: 'W-TEST', last_answer: 'keep', due_date: '2020-01-01' };
  const p = c.StudyFlow.generate(480, ['english'], 'normal').plan;
  p.items.push({ id: 'completed-word', kind: 'english', subject: 'english', day: 9, task: vocab[1].task_id, minutes: 27 });
  const legacy = JSON.stringify(l), words = JSON.stringify(s.wordState), savedPlan = JSON.stringify(p);
  delete s.settings.dailyVocabulary; // Old backups have no preference field.
  assert.ok(c.StudyFlow.plan().items.every(x => !vocab.some(t => t.task_id === x.task)));
  assert.equal(JSON.stringify(p), savedPlan);
  assert.equal(c.StudyFlow.metrics().total, c.StudyFlow.plan().items.length);
  assert.equal(c.Lesson.progress(9).totalTasks, 7);
  assert.equal(JSON.stringify(c.Lesson.getLesson(9)), legacy);
  assert.equal(JSON.stringify(s.wordState), words);
  const next = c.StudyFlow.generate(60, ['english'], 'normal').plan;
  assert.ok(next.items.every(x => !vocab.some(t => t.task_id === x.task)));
  assert.equal(JSON.stringify(next.revisions.at(-1).items), JSON.stringify(p.items));
  c.StudyFlow.state().days['2000-01-01'] = p;
  delete c.StudyFlow.state().days[c.StudyFlow.today()];
  assert.ok(c.StudyFlow.generate(480, ['english'], 'normal').plan.items.every(x => !vocab.some(t => t.task_id === x.task)));
  c.CourseContent.refreshDay(9);
  assert.equal(JSON.stringify(c.Lesson.getLesson(9).tasks.filter(t => t.task_type === 'vocabulary')), JSON.stringify(vocab));
  c.Store.save(true); c.Store.load();
  assert.equal(JSON.stringify(c.Store.get().wordState), words);
  const restored = runtime(); restored.Store.importJSON(c.Store.exportJSON(), 'replace');
  assert.ok(restored.StudyFlow.plan().items.every(x => !vocab.some(t => t.task_id === x.task)));
});

test('Cancelled word tasks cannot block completion of retained daily work', () => {
  const c = runtime(); c.Store.get().settings.dailyVocabulary = true;
  const l = c.Lesson.prepare(9).lesson;
  c.Store.get().settings.dailyVocabulary = false;
  for (const t of c.Lesson.dailyTasks(9)) t.status = 'COMPLETED';
  assert.ok(c.Lesson.completeLesson(9).ok);
  assert.equal(c.Lesson.progress(9).doneTasks, 7);
  assert.ok(l.tasks.filter(t => t.task_type === 'vocabulary').every(t => t.status === 'NOT_STARTED'));
});

test('Prompt example passes the production import validator and grading path', () => {
  const doc = fs.readFileSync(path.join(root, 'docs/prompts/试卷导入AI注意事项.md'), 'utf8');
  const raw = JSON.parse(doc.match(/```json\s*([\s\S]*?)```/)[1]);
  const check = loadPapers().validate(raw);
  assert.equal(check.total, 10);
  const c = runtime(), imported = c.Papers.import(raw); assert.ok(imported.ok, imported.reason);
  const a = c.Papers.start(imported.paper.id).attempt;
  for (const q of a.snapshot.questions) a.drafts[q.id] = q.answer;
  assert.ok(c.Papers.submit(a.id).ok);
  assert.equal(a.objectiveScore, 5); assert.equal(a.objectiveTotal, 5);
  assert.equal(a.responses.Q3.correct, null);
});
