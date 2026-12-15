/* Source-only regressions: no build, generated-file writes, network or real user storage. */
'use strict';
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '../..');
const clone = value => JSON.parse(JSON.stringify(value));
const materials = JSON.parse(execFileSync(process.env.PYTHON || 'python3', ['-c', `
import json, sys
sys.path.insert(0, 'tools')
from content.filling import MATERIALS
print(json.dumps(MATERIALS, ensure_ascii=False))
`], { cwd: root, encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } }));

const cases = {
  'CF-01-Q08': { answer: 'had been filled', added: ['were filled', 'had filled'], invalid: ['were fill', 'had been fillinged'] },
  'CF-02-Q01': { answer: 'invited', added: [], invalid: ['invite', 'has invited'] },
  'CF-02-Q08': { answer: 'after', added: ['following'], invalid: ['afterwards'] },
  'CF-03-Q02': { answer: 'explaining', added: ['to explain'], invalid: ['explain', 'explained'] },
  'CF-03-Q08': { answer: 'has respected', added: ['has been respecting'], invalid: ['have respected', 'has respecting'] },
  'CF-04-Q01': { answer: 'asked', added: ['had asked'], invalid: ['ask', 'had ask'] },
  'CF-04-Q06': { answer: 'on', added: ['upon'], invalid: ['at'] },
  'CF-04-Q09': { answer: 'but', added: ['and'], original: ['but', 'yet'], invalid: ['despite'] },
  'CF-05-Q06': { answer: 'on', added: ['in'], invalid: ['at'] },
  'CF-05-Q09': { answer: 'that', added: ['how', 'why'], invalid: ['which'] },
  'CF-05-Q10': { answer: 'benefits', added: ['benefit'], invalid: ['beneficial'] },
  'CF-06-Q03': { answer: 'it', added: ['one'], invalid: ['its'] },
  'CF-06-Q08': { answer: 'have kept', added: ['have been keeping'], invalid: ['has kept', 'have keep'] }
};
const expectedIds = Array.from({ length: 6 }, (_, m) =>
  Array.from({ length: 10 }, (_, q) => `CF-${String(m + 1).padStart(2, '0')}-Q${String(q + 1).padStart(2, '0')}`)).flat();
const questions = materials.flatMap(m => m.questions);
const byId = Object.fromEntries(questions.map(q => [q.id, q]));
assert.deepEqual(materials.map(m => m.id), ['CF-01', 'CF-02', 'CF-03', 'CF-04', 'CF-05', 'CF-06']);
assert.deepEqual(questions.map(q => q.id), expectedIds, 'Keep all 60 question IDs and their order');
assert.deepEqual(questions.filter(q => q.version === '2').map(q => q.id), Object.keys(cases));
for (const m of materials) {
  assert.deepEqual([...m.body.matchAll(/\[(\d+)\]/g)].map(x => Number(x[1])), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(m.source.human_reviewed, false);
  assert.equal(m.source.is_official_exam, false);
  for (const [index, q] of m.questions.entries()) {
    assert.equal(q.id, q.question_id);
    assert.equal(q.family_id, q.id);
    assert.equal(q.material_id, m.id);
    assert.equal(q.verification_status, 'STRUCTURE_OK');
    assert.equal(q.review, undefined, 'No teacher or owner review waiver');
    assert.equal(q.version, cases[q.id] ? '2' : '1');
    if (cases[q.id]) {
      const c = cases[q.id];
      assert.equal(q.answer, c.answer, q.id + ': keep the canonical answer');
      assert.deepEqual(q.accepted, [...(c.original || [c.answer]), ...c.added], q.id + ': preserve original alternatives');
      assert.equal(q.revised_at, '2026-09-30');
      assert.ok(q.correction_note.length > 10, q.id + ': explain the correction');
      for (const value of c.added) assert.ok(q.explain.includes(value), q.id + ': teach the accepted reading');
    } else {
      assert.equal(q.revised_at, undefined, q.id + ': do not relabel unaffected questions');
      assert.equal(q.correction_note, undefined);
    }
    const blank = `[${index + 1}]`;
    const hasPromptWord = /^\s*\([A-Za-z]+\)/.test(m.body.split(blank)[1]);
    if (!hasPromptWord) assert.ok(q.accepted.every(value => !/\s/.test(value)), q.id + ': unprompted blanks require one word');
  }
}
const recordedWalk = materials.find(m => m.id === 'CF-02');
assert.match(recordedWalk.body, /^Last month, our town museum \[1\] \(invite\)/);
assert.deepEqual(recordedWalk.context_revision, {
  version: '2', revised_at: '2026-09-30',
  correction_note: '第1句将recently改为last month，明确已结束的过去时间；材料ID和空格顺序不变。',
  previous_fragment: 'Our town museum recently [1] (invite)',
  replacement_fragment: 'Last month, our town museum [1] (invite)'
});
for (const m of materials.filter(m => m.id !== 'CF-02')) assert.equal(m.context_revision, undefined);
assert.deepEqual(byId['CF-02-Q09'].accepted, ['Listening', 'To listen']);
assert.deepEqual(byId['CF-03-Q07'].accepted, ['after', 'when', 'once']);
assert.deepEqual(byId['CF-04-Q07'].accepted, ['to offer', 'offering']);
assert.deepEqual(byId['CF-05-Q05'].accepted, ['to be tested', 'to test']);
assert.doesNotMatch(byId['CF-06-Q03'].explain, /不是另开一个one/);

function runtime() {
  const memory = {};
  const ctx = { console, Date, Math, JSON, Map, Set, Promise, AbortController,
    setTimeout: () => 0, clearTimeout: () => {}, document: {}, navigator: {},
    location: { protocol: 'http:', hostname: '127.0.0.1' },
    localStorage: { getItem: key => memory[key] || null, setItem: (key, value) => { memory[key] = value; }, removeItem: key => { delete memory[key]; } }
  };
  ctx.window = ctx;
  ctx.COURSE_CONTENT = { meta: { version: 'filling-source-regression' }, lessons: [],
    questions: clone(byId), materials: Object.fromEntries(materials.map(m => {
      const out = clone(m); out.question_ids = out.questions.map(q => q.id); delete out.questions;
      return [out.id, out];
    })), day_bindings: {} };
  vm.createContext(ctx);
  for (const file of ['js/data/course.js', 'js/data/dailyPlans.js', 'js/core/store.js', 'js/core/engine.js',
    'js/core/curriculum_runtime.js', 'js/core/course_content.js', 'js/core/lesson.js', 'js/core/learning_checks.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), ctx, { filename: file });
  }
  return ctx;
}
const ctx = runtime();
ctx.Store.get().settings.todayOverride = 18;

// A formerly rejected answer remains historical evidence; retry creates a new version-2 attempt.
const historicQuestion = { ...clone(byId['CF-06-Q03']), version: '1', accepted: ['it'],
  explain: '承接a conversation，close it；不是另开一个one。' };
delete historicQuestion.correction_note;
delete historicQuestion.revised_at;
const historicAttempt = { attempt_id: 'OLD:CF-06-Q03', question_id: historicQuestion.id,
  version: '1', value: 'one', answer: 'one', correct: false, submitted: true,
  snapshot: historicQuestion, at: '2026-09-29T12:00:00.000Z' };
ctx.Store.get().question_attempts.push(clone(historicAttempt));
const oldContext = ctx.CourseContent.context('M:CF-06');
oldContext.responses[historicQuestion.id] = { value: 'one', correct: false, graded: true, attempt_id: historicAttempt.attempt_id };
const historicResponse = JSON.stringify(oldContext.responses[historicQuestion.id]);
const preserved = JSON.stringify(historicAttempt);
const repeat = ctx.CourseContent.submit('M:CF-06', historicQuestion.id, 'one');
assert.equal(repeat.already, true, 'Never silently regrade an existing response');
assert.equal(repeat.response.correct, false);
assert.equal(ctx.CourseContent.retry('M:CF-06').ok, true);
assert.equal(JSON.stringify(ctx.CourseContent.context('M:CF-06').history[0].responses[historicQuestion.id]), historicResponse);
const retry = ctx.CourseContent.submit('M:CF-06', historicQuestion.id, 'one');
assert.equal(retry.response.correct, true, 'New submission uses corrected alternatives');
assert.equal(retry.response.purpose, 'REVIEW', 'Prior exposure remains prior exposure');
assert.equal(ctx.Store.get().question_attempts.at(-1).version, '2');
assert.equal(ctx.CourseContent.retry('M:CF-06').ok, true);

let submitted = 0;
for (const q of questions) {
  const variants = [...new Set([q.answer, ...q.accepted, '  ' + q.answer.toUpperCase().replace(/ /g, '   ') + '  '])];
  for (const value of variants) {
    for (const grade of [ctx.Lesson.gradeAnswer, ctx.LearningEvidence.grade]) {
      const result = grade(q, value);
      assert.equal(result.ok, true, q.id + ': valid answer');
      assert.equal(result.correct, true, q.id + ': ' + value);
    }
    const id = 'M:' + q.material_id;
    const result = ctx.CourseContent.submit(id, q.id, value);
    assert.equal(result.ok, true, q.id + ': real submission');
    assert.equal(result.response.correct, true, q.id + ': submitted ' + value);
    const attempt = ctx.Store.get().question_attempts.at(-1);
    assert.equal(attempt.version, q.version, q.id + ': recorded revision');
    const captured = JSON.parse(JSON.stringify(attempt.snapshot));
    assert.equal(captured.context, ctx.COURSE_CONTENT.materials[q.material_id].body, q.id + ': freeze the displayed passage');
    delete captured.context;
    assert.equal(JSON.stringify(captured), JSON.stringify(q), q.id + ': immutable authored question fields');
    assert.equal(attempt.assessment_trust, 'trial');
    assert.equal(attempt.source, 'STRUCTURE_OK');
    assert.equal(ctx.CourseContent.retry(id).ok, true);
    submitted++;
  }
  for (const grade of [ctx.Lesson.gradeAnswer, ctx.LearningEvidence.grade]) {
    assert.equal(grade(q, '').ok, false, q.id + ': require an answer');
    for (const invalid of (cases[q.id] || {}).invalid || []) {
      assert.equal(grade(q, invalid).correct, false, q.id + ': reject ' + invalid);
    }
  }
}
assert.equal(JSON.stringify(ctx.Store.get().question_attempts[0]), preserved, 'Keep original version-1 snapshot and false result');
ctx.Store.save(true);
ctx.Store.load();
assert.equal(JSON.stringify(ctx.Store.get().question_attempts[0]), preserved, 'Save/load must preserve historical evidence');
assert.equal(JSON.stringify(ctx.CourseContent.context('M:CF-06').history[0].responses[historicQuestion.id]), historicResponse);
assert.equal(ctx.Store.get().question_attempts.length, submitted + 2, 'No attempts lost or silently replaced');
assert.equal(Object.keys(ctx.Store.get().kbMastery).length, 0, 'Corrected practice does not award formal mastery');
console.log(`PASS filling source fixes: 60 stable IDs, 13 dated revisions, ${submitted} real submissions, both graders, one-word rules and unchanged historical snapshots`);

// Optional verification only after the main author runs the normal content build.
if (process.argv.includes('--generated')) {
  const generated = {}; generated.window = generated; vm.createContext(generated);
  vm.runInContext(fs.readFileSync(path.join(root, 'js/data/courseContent.js'), 'utf8'), generated);
  for (const q of questions) assert.equal(JSON.stringify(generated.COURSE_CONTENT.questions[q.id]), JSON.stringify(q), q.id + ': generated source agreement');
  for (const m of materials) {
    const actual = generated.COURSE_CONTENT.materials[m.id];
    for (const key of ['body', 'context_revision']) assert.equal(JSON.stringify(actual[key]), JSON.stringify(m[key]), m.id + ': ' + key);
    assert.deepEqual(Array.from(actual.question_ids), m.questions.map(q => q.id));
  }
  console.log('PASS generated filling answers and context revision match source');
}
