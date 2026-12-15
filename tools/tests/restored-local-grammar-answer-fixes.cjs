/* Source-only regressions: no build, generated writes, network or real user storage. */
'use strict';
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '../..');
const clone = value => JSON.parse(JSON.stringify(value));
const payload = JSON.parse(execFileSync(process.env.PYTHON || 'python3', ['-c', `
import ast, json, pathlib, sys
sys.path.insert(0, 'tools')
from content.grammar import QUESTIONS
source = pathlib.Path('tools/content/grammar.py').read_text(encoding='utf-8')
tree = ast.parse(source)
cut = next(i for i, node in enumerate(tree.body)
    if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == '_GRAMMAR_REVISIONS' for t in node.targets))
original = {'__name__': 'content.grammar_before_revisions', '__package__': 'content'}
exec(compile(ast.Module(body=tree.body[:cut], type_ignores=[]), 'grammar_before_revisions', 'exec'), original)
print(json.dumps({'questions': QUESTIONS, 'original': original['QUESTIONS']}, ensure_ascii=False))
`], { cwd: root, encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } }));
const questions = payload.questions;
const byId = Object.fromEntries(questions.map(q => [q.id, q]));
const originalById = Object.fromEntries(payload.original.map(q => [q.id, q]));

// Accepted additions preserve the original alternatives and their order.
const additions = {
  'CX-GRAM-0006-02': ['took'],
  'CX-GRAM-0008-01': ['sent'],
  'CX-GRAM-0107-01': ['having locked'],
  'CX-GRAM-0110-01': ['Having realised', 'Having realized'],
  'CX-GRAM-0111-01': ['Having been encouraged'],
  'CX-GRAM-0205-02': ['have reached'],
  'CX-GRAM-0206-01': ['While', 'Even though', 'Whilst']
};
// These alternatives are grammatical in other readings but outside the explicit task.
const targets = {
  'CX-GRAM-0005-02': { cue: /一般过去时/, outside: ['were meeting'] },
  'CX-GRAM-0011-01': { cue: /一般过去时的被动语态.*已经完成/, outside: ['were being repaired', 'got repaired'] },
  'CX-GRAM-0011-02': { cue: /一般现在时/, outside: ['felt'] },
  'CX-GRAM-0012-02': { cue: /现在完成时的被动语态/, outside: ['have sold'] },
  'CX-GRAM-0013-01': { cue: /一般现在时/, outside: ['had'] },
  'CX-GRAM-0015-01': { cue: /would.*确定/, outside: ['might not have missed', 'could not have missed'] },
  'CX-GRAM-0109-01': { cue: /过去分词作后置定语/, outside: ['to be collected'] },
  'CX-GRAM-0204-01': { cue: /表示“是否”/, outside: ['how', 'when'] },
  'CX-GRAM-0204-02': { cue: /表示“是否”/, outside: ['when'] },
  'CX-GRAM-0301-02': { cue: /填冠词/, outside: ['This'] },
  'CX-GRAM-0401-01': { cue: /过去发生的事.*一般过去时/, outside: ['will'] },
  'CX-GRAM-0403-01': { cue: /省略结构.*一个单词/, outside: ['I am invited'] }
};
const malformed = {
  'CX-GRAM-0006-02': ['was took'],
  'CX-GRAM-0008-01': ['had send'],
  'CX-GRAM-0107-01': ['to lock', 'having lock'],
  'CX-GRAM-0110-01': ['Having realise', 'Realised'],
  'CX-GRAM-0111-01': ['Encouraging', 'Having encouraged'],
  'CX-GRAM-0205-02': ['will reach', 'have reach'],
  'CX-GRAM-0206-01': ['Despite'],
  'CX-GRAM-0011-01': ['were repair'],
  'CX-GRAM-0012-02': ['have been sell'],
  'CX-GRAM-0013-01': ['have'],
  'CX-GRAM-0015-01': ['would not missed'],
  'CX-GRAM-0204-01': ['if'],
  'CX-GRAM-0204-02': ['if'],
  'CX-GRAM-0403-01': ['inviting']
};
const revisedIds = [...Object.keys(additions), ...Object.keys(targets)].sort();
const range = (start, end) => Array.from({ length: end - start + 1 }, (_, i) => start + i);
const expectedKids = [...range(1, 15), ...range(101, 114), ...range(201, 206),
  ...range(301, 304), ...range(401, 403), 501].map(n => `GRAM-${String(n).padStart(4, '0')}`);
const expectedIds = expectedKids.flatMap(kid => [1, 2].map(n => `CX-${kid}-0${n}`));
assert.equal(questions.length, 86);
assert.deepEqual(questions.map(q => q.id), expectedIds, 'Keep all 86 IDs and their authored order');
assert.deepEqual(payload.original.map(q => q.id), expectedIds);
assert.equal(Object.keys(additions).length, 7);
assert.equal(Object.keys(targets).length, 12);
assert.deepEqual(questions.filter(q => q.version === '2').map(q => q.id).sort(), revisedIds);
const changedFields = new Set(['prompt', 'explain', 'accepted', 'version', 'revised_at', 'correction_note']);
for (const q of questions) {
  const old = originalById[q.id];
  assert.equal(q.id, q.question_id);
  assert.equal(q.family_id, q.id);
  assert.equal(q.verification_status, 'STRUCTURE_OK');
  assert.equal(q.review, undefined, 'No teacher or owner review waiver');
  assert.equal(q.human_reviewed, undefined, 'Do not claim human review');
  assert.equal(q.source, 'AI_ORIGINAL:2026-09-20');
  if (!revisedIds.includes(q.id)) {
    assert.deepEqual(q, old, q.id + ': unaffected questions stay byte-for-byte equivalent');
    continue;
  }
  assert.equal(q.version, '2');
  assert.equal(q.revised_at, '2026-09-30');
  assert.ok(q.correction_note.length > 10, q.id + ': explain the dated revision');
  assert.deepEqual(q.accepted, [...old.accepted, ...(additions[q.id] || [])], q.id + ': retain all old accepted forms');
  for (const key of new Set([...Object.keys(q), ...Object.keys(old)])) {
    if (!changedFields.has(key)) assert.deepEqual(q[key], old[key], q.id + ': preserve ' + key);
  }
  for (const value of additions[q.id] || []) assert.ok(q.explain.includes(value), q.id + ': explain ' + value);
  if (targets[q.id]) assert.match(q.prompt, targets[q.id].cue, q.id + ': task disambiguates the rejected reading');
}
assert.match(byId['CX-GRAM-0206-01'].prompt, /词或连接短语/);
assert.equal(byId['CX-GRAM-0109-01'].prompt.split('（')[0], originalById['CX-GRAM-0109-01'].prompt, 'Clarify the task without rewriting the survey story');

function runtime() {
  const memory = {};
  const ctx = { console, Date, Math, JSON, Map, Set, Promise, AbortController,
    setTimeout: () => 0, clearTimeout: () => {}, document: {}, navigator: {},
    location: { protocol: 'http:', hostname: '127.0.0.1' },
    localStorage: { getItem: key => memory[key] || null, setItem: (key, value) => { memory[key] = value; }, removeItem: key => { delete memory[key]; } }
  };
  ctx.window = ctx;
  ctx.COURSE_CONTENT = { meta: { version: 'local-grammar-source-regression' },
    lessons: expectedKids.map(id => ({ id, module: 'E', material_ids: [],
      question_ids: questions.filter(q => q.knowledge_id === id).map(q => q.id) })),
    questions: clone(byId), materials: {}, day_bindings: {} };
  vm.createContext(ctx);
  for (const file of ['js/data/course.js', 'js/data/dailyPlans.js', 'js/core/store.js', 'js/core/engine.js',
    'js/core/curriculum_runtime.js', 'js/core/course_content.js', 'js/core/lesson.js', 'js/core/learning_checks.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), ctx, { filename: file });
  }
  return ctx;
}
const ctx = runtime();
ctx.Store.get().settings.todayOverride = 18;

// Preserve both an expanded-answer correction and a clarified-target historical stem.
const historical = [['CX-GRAM-0006-02', 'took'], ['CX-GRAM-0011-01', 'were being repaired']].map(([id, value]) => ({
  attempt_id: 'OLD:' + id, question_id: id, version: '1', value, answer: value,
  correct: false, submitted: true, graded: true, snapshot: clone(originalById[id]), at: '2026-09-29T12:00:00.000Z'
}));
ctx.Store.get().question_attempts.push(...clone(historical));
const historicJson = JSON.stringify(historical);
const oldId = 'K:GRAM-0006', oldQid = historical[0].question_id;
ctx.CourseContent.context(oldId).responses[oldQid] = clone(historical[0]);
const historicResponse = JSON.stringify(ctx.CourseContent.context(oldId).responses[oldQid]);
const repeat = ctx.CourseContent.submit(oldId, oldQid, 'took');
assert.equal(repeat.already, true, 'Never silently regrade an old response');
assert.equal(repeat.response.correct, false);
assert.equal(ctx.CourseContent.revisionInfo(originalById[oldQid], historical[0]).acceptsPreviousAnswer, true);
assert.equal(ctx.CourseContent.revisionInfo(originalById[historical[1].question_id], historical[1]).acceptsPreviousAnswer, false);
assert.equal(ctx.CourseContent.retry(oldId).ok, true);
assert.equal(JSON.stringify(ctx.CourseContent.context(oldId).history[0].responses[oldQid]), historicResponse);
const corrected = ctx.CourseContent.submit(oldId, oldQid, 'took');
assert.equal(corrected.response.correct, true);
assert.equal(corrected.response.purpose, 'REVIEW');
assert.equal(corrected.response.version, '2');
assert.equal(ctx.CourseContent.retry(oldId).ok, true);

let localSubmissions = 0, dailySubmissions = 0;
const day = 18, taskId = 'GRAMMAR-SOURCE-REVISION';
ctx.Store.get().lessons[String(day)] = { lesson_version: '2.0', tasks: [{ task_id: taskId,
  readiness: 'TRIAL_READY', steps: [] }] };
function submitLocal(q, value, correct) {
  const id = 'K:' + q.knowledge_id;
  const result = ctx.CourseContent.submit(id, q.id, value);
  assert.equal(result.ok, true, q.id + ': real local submission');
  assert.equal(result.response.correct, correct, q.id + ': submitted ' + value);
  const attempt = ctx.Store.get().question_attempts.at(-1);
  assert.equal(attempt.version, q.version);
  assert.equal(JSON.stringify(attempt.snapshot), JSON.stringify(q), q.id + ': authored snapshot');
  assert.equal(attempt.source, 'STRUCTURE_OK');
  assert.equal(attempt.assessment_trust, 'trial');
  assert.equal(ctx.CourseContent.retry(id).ok, true);
  localSubmissions++;
}
for (const q of questions) {
  const valid = q.type === 'mcq' ? [q.answer_id] : q.type === 'open' ? [q.answer]
    : [...new Set([q.answer, ...q.accepted, '  ' + q.answer.toUpperCase().replace(/ /g, '   ') + '  '])];
  for (const value of valid) {
    const expected = q.type === 'open' ? null : true;
    for (const grade of [ctx.Lesson.gradeAnswer, ctx.LearningEvidence.grade]) {
      const result = grade(q, value);
      assert.equal(result.ok, true, q.id + ': nonempty valid answer');
      assert.equal(result.correct, expected, q.id + ': grade ' + value);
    }
    submitLocal(q, value, expected);
    if (!revisedIds.includes(q.id)) continue;
    const stepId = 'STEP-' + dailySubmissions;
    ctx.Lesson.getTask(day, taskId).steps.push({ step_id: stepId, step_type: 'PRACTICE',
      questions: [clone(q)], response: {}, status: 'READY' });
    const before = ctx.Store.get().question_attempts.length;
    assert.equal(ctx.Lesson.submitAnswer(day, taskId, stepId, q.id, value).correct, true, q.id + ': daily submission');
    const attempt = ctx.Store.get().question_attempts.at(-1);
    assert.equal(attempt.version, '2');
    assert.equal(attempt.source, 'STRUCTURE_OK');
    assert.equal(JSON.stringify(attempt.snapshot), JSON.stringify(q));
    assert.equal(ctx.Lesson.submitAnswer(day, taskId, stepId, q.id, value).already, true, 'Daily repeats are idempotent');
    assert.equal(ctx.Store.get().question_attempts.length, before + 1);
    dailySubmissions++;
  }
  for (const grade of [ctx.Lesson.gradeAnswer, ctx.LearningEvidence.grade]) assert.equal(grade(q, '').ok, false);
  const invalid = [...(malformed[q.id] || []), ...((targets[q.id] || {}).outside || [])];
  for (const value of invalid) {
    for (const grade of [ctx.Lesson.gradeAnswer, ctx.LearningEvidence.grade]) {
      assert.equal(grade(q, value).correct, false, q.id + ': outside answer set: ' + value);
    }
    submitLocal(q, value, false);
  }
}
assert.equal(JSON.stringify(ctx.Store.get().question_attempts.slice(0, 2)), historicJson, 'Keep both original version-1 snapshots and results');
ctx.Store.save(true);
ctx.Store.load();
assert.equal(JSON.stringify(ctx.Store.get().question_attempts.slice(0, 2)), historicJson, 'Save/load preserves historical stems, answers and results');
assert.equal(JSON.stringify(ctx.CourseContent.context(oldId).history[0].responses[oldQid]), historicResponse);
assert.equal(ctx.Store.get().question_attempts.length, localSubmissions + dailySubmissions + 3, 'No attempts lost or silently replaced');
assert.equal(Object.keys(ctx.Store.get().kbMastery).length, 0, 'Practice does not award formal mastery');
console.log(`PASS local grammar source fixes: 86 stable IDs, 19 dated revisions, 7 expanded answer sets, 12 explicit targets, ${localSubmissions} local and ${dailySubmissions} daily submissions, both graders and unchanged history`);

// The main author can opt in after the ordinary course-content build.
if (process.argv.includes('--generated')) {
  const generated = {}; generated.window = generated; vm.createContext(generated);
  vm.runInContext(fs.readFileSync(path.join(root, 'js/data/courseContent.js'), 'utf8'), generated);
  const actual = generated.COURSE_CONTENT.questions;
  // Validate the complete two later, separately reviewed open-output records
  // before checking the untouched historical 86-question slice.
  const added=JSON.parse(fs.readFileSync(path.join(root,'tools/content/english_basic_questions_revision.json'),'utf8')).questions;
  assert.deepEqual(Object.keys(added),['CX-GRAM-0017-01','CX-GRAM-0017-02']);
  for(const id of Object.keys(added))assert.equal(JSON.stringify(actual[id]),JSON.stringify(added[id]),id+': later output drift');
  assert.deepEqual(Object.keys(actual).filter(id => id.startsWith('CX-GRAM-') && !Object.hasOwn(added,id)), expectedIds);
  for (const q of questions) assert.equal(JSON.stringify(actual[q.id]), JSON.stringify(q), q.id + ': generated source agreement');
  console.log('PASS all 86 generated local grammar questions match source');
}
