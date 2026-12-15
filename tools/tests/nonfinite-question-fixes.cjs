/* Source-level regression: no rebuild, generated-file writes or stored-attempt migration. */
'use strict';
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '../..');
const payload = JSON.parse(execFileSync(process.env.PYTHON || 'python3', ['-c', `
import copy, json, sys
sys.path.insert(0, 'tools')
sys.path.insert(0, 'tools/qbdata')
import build_qb
from grammar_nonfinite import QUESTIONS
lock = json.load(open('tools/qb/id_lock.json', encoding='utf-8'))
before = copy.deepcopy(lock)
topics = json.load(open('tools/qb/topics.json', encoding='utf-8'))['knowledge_to_topic']
all_questions, _, _ = build_qb.load_questions()
questions = build_qb.assign_ids(all_questions, topics, lock)
kb = build_qb.load_js_object('js/data/knowledgeBase.js', 'KNOWLEDGE_BASE')
sources = json.load(open('tools/kb/sources.json', encoding='utf-8'))['sources']
errors, warnings = build_qb.validate(questions, {e['id']:e for e in kb['entries']}, {s['source_id'] for s in sources})
assert not errors, errors
assert lock == before, 'Source correction changed locked IDs'
print(json.dumps({'questions': questions, 'lengths': {k:len(v) for k,v in QUESTIONS.items()}}))
`], { cwd: root, encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } }));

const expected = ['Q-GRAM-PART-000006', 'Q-GRAM-NFIN-000017', ...Array.from({length: 6}, (_, i) => 'Q-GRAM-GER-' + String(i + 13).padStart(6, '0'))];
const byId = Object.fromEntries(payload.questions.map(q => [q.question_id, q]));
assert.equal(payload.lengths['GRAM-0113'], 8);
assert.equal(payload.lengths['GRAM-0114'], 6);
assert.deepEqual(payload.questions.filter(q => q.version === 'QB v1.1-explain-first').map(q => q.question_id).sort(), [...expected].sort());
for (const id of expected) {
  assert.equal(byId[id].verification_status, 'NEEDS_REVIEW', id);
  assert.equal(byId[id].review, undefined, id + ': revised content must not inherit the old owner waiver');
}
const connection = byId['Q-GRAM-NFIN-000017'];
const negativeHaving = byId['Q-GRAM-PART-000006'];
assert.equal(payload.lengths['GRAM-0110'], 8);
assert.equal(negativeHaving.correct_answer, 'Not having');
assert.match(negativeHaving.explanation, /现在分词一般式/);
assert.equal(negativeHaving.tags.includes('完成式'), false);
assert.equal(negativeHaving.tags.includes('现在分词一般式'), true);
assert.equal(connection.options.B, 'He sat there he read a book.');
assert.equal(connection.correct_answer, 'B');
assert.match(connection.option_explanations.D, /共用主语/);
const possessive = byId['Q-GRAM-GER-000013'];
assert.match(possessive.stem, /形容词性物主代词/);
assert.equal(possessive.correct_answer, 'C');
const perfectFill = byId['Q-GRAM-GER-000015'];
const perfectChoice = byId['Q-GRAM-GER-000016'];
for (const q of [perfectFill, perfectChoice]) assert.match(q.stem, /现在分词的完成式/);
assert.doesNotMatch(perfectFill.explanation, /动名词完成式/);
assert.equal(perfectChoice.correct_answer, 'A');
const caseChoice = byId['Q-GRAM-GER-000017'];
assert.equal(caseChoice.options.D, 'The delay was caused by he being ill.');
assert.equal(caseChoice.correct_answer, 'D');
assert.match(caseChoice.explanation, /by him being ill/);

// Exercise the real adapter and both public grading paths with new source data.
const historic = { question_id: 'Q-GRAM-GER-000014', version: 'QB v1.0', value: 'me', correct: false,
  snapshot: { answer: 'my', accepted: [], version: 'QB v1.0' } };
const state = { question_attempts: [historic] };
const beforeHistory = JSON.stringify(state);
const ctx = { console, COURSE: {}, DAILY_PLANS: { days: [] },
  COURSE_CONTENT: { lessons: [], questions: {}, materials: {}, meta: { version: 'test' } },
  Store: { get: () => state } };
ctx.window = ctx;
vm.createContext(ctx);
for (const file of ['js/core/curriculum_runtime.js', 'js/core/course_content.js', 'js/core/lesson.js', 'js/core/learning_checks.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), ctx, { filename: file });
}
for (const [id, valid, invalid] of [
  ['Q-GRAM-GER-000014', ['my', 'me', ' ME '], ['I', 'mine']],
  ['Q-GRAM-GER-000018', ['their', 'them', ' THEM '], ['they', 'theirs']],
  ['Q-GRAM-PART-000006', ['Not having', 'not having'], ['Not had']],
  ['Q-GRAM-GER-000015', ['Having finished', 'having finished'], ['Finished', 'Finishing']]
]) {
  const q = ctx.CurriculumRuntime.fromBank(byId[id]);
  assert.equal(q.version, 'QB v1.1-explain-first');
  assert.equal(q.verification_status, 'NEEDS_REVIEW');
  for (const grade of [ctx.Lesson.gradeAnswer, ctx.LearningEvidence.grade]) {
    for (const value of valid) assert.equal(grade(q, value).correct, true, id + ': ' + value);
    for (const value of invalid) assert.equal(grade(q, value).correct, false, id + ': ' + value);
    assert.equal(grade(q, '').ok, false, id + ': empty answer');
  }
}
for (const id of [connection.question_id, possessive.question_id, perfectChoice.question_id, caseChoice.question_id]) {
  const bank = byId[id], q = ctx.CurriculumRuntime.fromBank(bank);
  for (const grade of [ctx.Lesson.gradeAnswer, ctx.LearningEvidence.grade]) {
    for (const letter of Object.keys(bank.options)) assert.equal(grade(q, letter).correct, letter === bank.correct_answer, id + ': ' + letter);
  }
}
assert.equal(JSON.stringify(state), beforeHistory, 'Source revisions must not rewrite prior attempts');
console.log('PASS nonfinite question fixes: eight stable IDs, explicit targets, valid alternatives, review status, both graders and historical attempts');

if (process.argv.includes('--generated')) {
  const built = {}; built.window = built; vm.createContext(built);
  vm.runInContext(fs.readFileSync(path.join(root, 'js/data/questionBank.js'), 'utf8'), built);
  const actual = Object.fromEntries(built.QUESTION_BANK.questions.map(q => [q.question_id, q]));
  for (const id of expected) assert.equal(JSON.stringify(actual[id]), JSON.stringify(byId[id]), id + ': generated bank differs from authored source');
  const originalCount=Number(execFileSync(process.env.PYTHON || 'python3',['-c',"import sys;sys.path[:0]=['tools','tools/tests'];import build_qb;from natural_candidates_scope import baseline_bank;print(len(baseline_bank(build_qb.load_js_object('js/data/questionBank.js','QUESTION_BANK'))['questions']))"],{cwd:root,encoding:'utf8'}).trim());
  assert.equal(originalCount, 301);
  console.log('PASS all eight revised generated questions match their source and preserve the 301-question inventory');
}

// Optional rendered flow: use the same linkedom dependency as the UI review suite.
// Run with --dom (and NODE_PATH pointing to the shared test install when needed).
if (process.argv.includes('--dom')) {
  (async () => {
  const tick = () => new Promise(resolve => setImmediate(resolve));
  const { parseHTML } = require('linkedom');
  function renderedRuntime() {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const { window: dom } = parseHTML(html), memory = {};
    const c = { console, Date, Math, JSON, Map, Set, Promise, AbortController,
      document: dom.document, Event: dom.Event, navigator: {},
      location: { protocol: 'http:', hostname: '127.0.0.1', hash: '' },
      setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
      localStorage: { getItem: k => memory[k] || null, setItem: (k, v) => { memory[k] = v; }, removeItem: k => { delete memory[k]; } },
      scrollTo: () => {} };
    c.window = c;
    vm.createContext(c);
    const files = [...html.matchAll(/<script src="([^"?]+)/g)].map(x => x[1])
      .filter(x => !x.includes('storage_db') && !x.includes('assets/vendor') && !x.endsWith('app.js'));
    for (const file of files) vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), c, { filename: file });
    c.App = { current: () => 'lesson', applyTheme: () => {}, rerender: () => {
      const view = c.document.getElementById('view');
      c.UI.clear(view); c.UI.append(view, c.Pages.lesson.render());
    } };
    return c;
  }
  for (const [id, value] of [['Q-GRAM-GER-000014', 'my'], ['Q-GRAM-GER-000014', 'me'],
    ['Q-GRAM-GER-000018', 'their'], ['Q-GRAM-GER-000018', 'them']]) {
    const c = renderedRuntime(), lesson = c.Lesson.prepare(9).lesson;
    const task = lesson.tasks.find(t => t.readiness !== 'BLOCKED' && t.steps.some(s => s.questions.length));
    assert.ok(task, 'A real daily task must exist for the rendered input test');
    const step = task.steps.find(s => s.questions.length);
    const q = c.CurriculumRuntime.fromBank(byId[id]);
    // Inject the revised source snapshot into an isolated in-memory practice step.
    // Do not rebuild questionBank.js, change the live app, or migrate any history.
    step.questions = [q]; step.response = {}; step.drafts = {}; step.teachingReady = true;
    step.status = 'READY'; step.tier = 'core'; task.steps = [step]; task.readiness = 'TRIAL_READY';
    task.question_ids = [id]; task.knowledge_ids = [q.knowledge_id];
    lesson.cursor = { taskId: task.task_id, stepId: step.step_id };
    c.__lessonDay = 9; c.Store.get().ui.lessonDay = 9;
    const prior = JSON.parse(JSON.stringify(historic));
    c.Store.get().question_attempts.push(prior);
    c.App.rerender();
    const input = c.document.querySelector('#view .question-single textarea');
    assert.ok(input, id + ': visible fill-answer input');
    input.value = value; input.dispatchEvent(new c.Event('input'));
    assert.equal(c.Lesson.getStep(9, task.task_id, step.step_id).drafts[id], value);
    const button = [...c.document.querySelectorAll('#view button')].find(x => x.textContent === '提交答案');
    assert.ok(button, id + ': visible submit button');
    button.dispatchEvent(new c.Event('click'));
    const pendingFeedback = [...c.document.querySelectorAll('#view .question-single details')]
      .find(panel => panel.querySelector('summary').textContent === '作答结果与参考');
    assert.ok(pendingFeedback, id + ': current guarded result disclosure');
    assert.equal(pendingFeedback.lastElementChild.hidden, true, id + ': entire result stays hidden before durable flush');
    await tick();
    const response = c.Lesson.getStep(9, task.task_id, step.step_id).response[id];
    assert.equal(response.correct, true, id + ': rendered submission accepts ' + value);
    assert.equal(response.version, 'QB v1.1-explain-first');
    assert.equal(response.source, 'NEEDS_REVIEW');
    const feedback = [...c.document.querySelectorAll('#view .question-single details')]
      .find(panel => panel.querySelector('summary').textContent === '作答结果与参考');
    assert.ok(feedback, id + ': current guarded result disclosure');
    assert.equal(feedback.lastElementChild.hidden, false, id + ': feedback waits for saved exposure');
    assert.match(feedback.textContent, /本题答对/);
    assert.equal(c.document.querySelector('#view .question-single textarea').disabled, true);
    assert.equal(JSON.stringify(c.Store.get().question_attempts[0]), JSON.stringify(prior));
    c.Store.save(true); c.Store.load();
    assert.equal(c.Lesson.getStep(9, task.task_id, step.step_id).response[id].correct, true, 'Accepted answer survives storage reload');
    assert.equal(JSON.stringify(c.Store.get().question_attempts[0]), JSON.stringify(prior), 'History survives storage reload unchanged');
  }
  console.log('PASS rendered daily inputs: my/me/their/them, saved drafts, submit feedback, review status, reload and preserved history');
  })().catch(error => { console.error(error); process.exitCode = 1; });
}
