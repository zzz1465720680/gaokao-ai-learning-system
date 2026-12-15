/* Full 859b291 snapshots remain immutable through current-source views and storage. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {runtime, clone} = require('./recovery-dom-runtime.cjs');
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/nonfinite_recovery_baseline.json'), 'utf8'));
const c = runtime(), lesson = c.Lesson.prepare(9).lesson;
const task = lesson.tasks.find(t => t.source_task_id === 'd9-b1-t1');
assert.ok(task);
const step = task.steps.find(s => s.questions.length);
const oldQuestions = fixture.records.map(record => c.CurriculumRuntime.fromBank(clone(record.before)));
step.questions = oldQuestions;
task.knowledge_ids = [...new Set(task.knowledge_ids.concat(oldQuestions.map(q => q.knowledge_id)))];
task.question_ids = task.steps.flatMap(s => s.questions.map(q => q.question_id || q.id));
step.response = {};
step.drafts = {saved_unsubmitted: 'old draft remains'};
step.status = 'IN_PROGRESS';
task.status = 'IN_PROGRESS';
task.startedAt = '2026-09-19T12:00:00Z';
task.content_revision = lesson.content_revision = 'content-20260920-v1';
const state = c.Store.get();
for (const q of oldQuestions) {
  const value = q.id === 'Q-GRAM-GER-000014' ? 'me' : q.id === 'Q-GRAM-GER-000018' ? 'them' : q.answer;
  const r = {attempt_id: 'before-nonfinite-' + q.id, version: q.version, value, correct: false,
    graded: true, submitted: true, at: '2026-09-19T12:00:00Z', snapshot: clone(q)};
  step.response[q.id] = clone(r);
  state.question_attempts.push({...clone(r), question_id: q.id, knowledge_id: q.knowledge_id});
}
state.kbMastery['GRAM-0114'] = {score: 27, source: 'historical evidence'};
state.masteryEvidence['GRAM-0114'] = [{attempt_id: 'historical-mastery', score: 27}];
state.wrongQuestions.push({id: 'preserved-nonfinite-wrong', question_id: oldQuestions[3].id, myAnswer: 'me', correctAnswer: 'my'});
state.reviewQueue.push({id: 'preserved-nonfinite-review', question_id: oldQuestions[3].id, due_date: '2026-09-21'});
function preserved(ctx) {
  const s = ctx.Store.get();
  return JSON.stringify({attempts: s.question_attempts, mastery: s.kbMastery, evidence: s.masteryEvidence,
    wrong: s.wrongQuestions, review: s.reviewQueue,
    task: ctx.Lesson.getLesson(9).tasks.find(t => t.task_id === task.task_id)});
}
const before = preserved(c);
for (const q of oldQuestions) {
  const response = step.response[q.id], info = c.CourseContent.revisionInfo(q, response);
  assert.ok(info, q.id + ': current-source revision is visible');
  assert.equal(info.version, 'QB v1.1-explain-first');
  assert.equal(info.question.verification_status, 'NEEDS_REVIEW');
  const expected = fixture.records.find(r => r.question_id === q.id).after;
  assert.equal(info.question.prompt, expected.stem);
  assert.ok(info.explain.includes(expected.explanation));
  assert.equal(info.acceptsPreviousAnswer, ['Q-GRAM-GER-000014', 'Q-GRAM-GER-000018', 'Q-GRAM-PART-000006', 'Q-GRAM-GER-000015'].includes(q.id));
  assert.equal(response.correct, false, q.id + ': old verdict remains false');
}
assert.equal(preserved(c), before, 'Viewing current revisions must not regrade or rewrite saved evidence');
const refreshed = c.CourseContent.refreshDay(9);
assert.ok(refreshed.ok, JSON.stringify(refreshed));
assert.equal(preserved(c), before, 'Refreshing daily content must preserve the entire started task');
c.Store.save(true); c.Store.load();
assert.equal(preserved(c), before, 'All old snapshots, drafts, scores and review entries survive reload');
const imported = runtime();
const result = imported.Store.importJSON(c.Store.exportJSON(), 'replace');
assert.equal(result, true);
assert.equal(preserved(imported), before, 'Export/import preserves the same complete historical evidence');
console.log('PASS nonfinite recovery history: all eight old snapshots, original verdicts, started tasks, drafts, mastery, review entries and export/import remain unchanged');
