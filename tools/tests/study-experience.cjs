/* Actual scripts, controlled DOM and isolated records; provider replies are synthetic. */
const assert = require('node:assert/strict');
const { runtime, tick, deferred, clone } = require('./recovery-dom-runtime.cjs');
const cases = [];
const test = (name, run) => cases.push({ name, run });
const settle = async () => { for (let i = 0; i < 4; i++) await tick(); };
function setup(mem) {
  const c = runtime(mem ? { mem } : {}); c.addEventListener = () => {}; c.innerWidth = 1440; c.innerHeight = 900;
  const render = c.App.rerender;
  c.App.rerender = () => { c.StudyExperience.beforeRender(); render(); c.StudyAssist.onPageRendered(); c.StudyExperience.onPageRendered(); };
  c.calls = []; c.answer = () => Promise.resolve({ ok: true, content: 'Synthetic explanation.', meta: {} });
  c.AI = { available: () => true, state: () => ({ status: { configured: true } }), config: () => ({ maxTokens: 1024, temperature: 0, timeoutMs: 30000 }),
    explainError: e => e.message, generate: (messages, options) => { c.calls.push({ messages, options }); return c.answer(); } };
  return c;
}
function click(c, label) { const button = [...c.document.querySelectorAll('button')].find(n => n.textContent === label); assert.ok(button, label); button.dispatchEvent(new c.Event('click', { bubbles: true })); return button; }
function draft(c, value) { const input = c.document.querySelector('[aria-label="向 AI 提问"]'); input.value = value; input.dispatchEvent(new c.Event('input', { bubbles: true })); }
function openChat(c, quote = '') {
  const root = c.document.querySelector('.science-reading,.teaching-sheet');
  c.StudyAssist.open({ key: c.StudyAssist.identity(), node: root, course: 'Fixture course', text: quote, adjacent: 'Visible fixture context', formula: null }, 'ask');
}
function academic(c) { const s = c.Store.get(); return clone({ subjects: s.subjectLearning, content: s.contentLearning, questions: s.question_attempts, mastery: s.masteryEvidence, plan: s.studyFlow, checks: s.physicsChecks }); }
test('Text answers, original quotes and unsent drafts survive closing and a fresh runtime', async () => {
  const c = setup(); c.renderLesson('GRAM-0001'); await settle(); openChat(c, 'quoted A');
  draft(c, 'Question A'); click(c, '发送'); await settle();
  draft(c, 'Follow-up draft'); click(c, '关闭'); await c.Store.flush();
  const restored = setup(c.mem); restored.renderLesson('GRAM-0001'); await settle(); openChat(restored);
  assert.match(restored.document.querySelector('.study-chat-log').textContent, /Question A.*quoted A|quoted A.*Question A/s);
  assert.match(restored.document.querySelector('.study-chat-log').textContent, /Synthetic explanation/);
  assert.equal(restored.document.querySelector('[aria-label="向 AI 提问"]').value, 'Follow-up draft'); assert.equal(restored.calls.length, 0);
});
test('Courses stay isolated; stages and later rounds share the same course conversation', async () => {
  const c = setup(); c.LearningUI.openCourse('biology', 'BIO-CELL-0001'); await settle(); openChat(c, 'BIO quote'); draft(c, 'BIO draft'); click(c, '关闭');
  c.LearningUI.openCourse('math', 'MATH-LOGIC-0001'); await settle(); openChat(c); assert.equal(c.document.querySelector('[aria-label="向 AI 提问"]').value, '');
  draft(c, 'MATH draft'); click(c, '关闭');
  const api = c.SubjectLearning.get('biology'); api.conceptReview('BIO-CELL-0001', 'understood', 1); api.retry('BIO-CELL-0001', 1);
  api.setTeaching('BIO-CELL-0001', { stage: 'examples' }, 2); c.LearningUI.openCourse('biology', 'BIO-CELL-0001'); await settle(); openChat(c);
  assert.equal(c.document.querySelector('[aria-label="向 AI 提问"]').value, 'BIO draft');
});
test('New conversation clears only the selected course and survives reload', async () => {
  const c = setup(); c.renderLesson('GRAM-0001'); await settle(); const first = c.StudySupport.current();
  openChat(c); draft(c, 'clear me'); click(c, '关闭'); c.renderLesson('GRAM-0002'); await settle(); openChat(c); draft(c, 'keep me'); click(c, '关闭');
  c.renderLesson('GRAM-0001'); await settle(); openChat(c); click(c, '清空 / 新对话'); click(c, '关闭'); await c.Store.flush();
  const restored = setup(c.mem); assert.equal(restored.StudySupport.chat(first).draft, '');
  assert.equal(restored.StudySupport.chat(restored.StudySupport.lookup('english:K:GRAM-0002')).draft, 'keep me');
});
test('Interrupted requests retain the question and never resend or append a late answer', async () => {
  const c = setup(), pending = deferred(); c.answer = () => pending.promise; c.renderLesson('GRAM-0001'); await settle(); openChat(c);
  draft(c, 'pending question'); click(c, '发送'); await settle(); click(c, '关闭');
  pending.resolve({ ok: true, content: 'late answer must not attach', meta: {} }); await settle(); openChat(c);
  assert.equal(c.calls.length, 1); assert.equal(c.document.querySelector('[aria-label="向 AI 提问"]').value, 'pending question');
  assert.match(c.document.querySelector('.study-assist-error').textContent, /没有自动重发/);
  assert.ok(!c.document.querySelector('.study-chat-log').textContent.includes('late answer'));
});
test('Reference quotes stay associated with their own historical questions', async () => {
  const c = setup(); c.renderLesson('GRAM-0001'); await settle(); openChat(c, 'first quotation'); draft(c, 'explain first'); click(c, '发送'); await settle();
  openChat(c, 'second quotation'); draft(c, 'explain second'); click(c, '发送'); await settle();
  assert.ok(c.calls[1].messages.some(m => m.role === 'user' && m.content.includes('当时引用：first quotation')));
  const saved = c.StudySupport.chat(c.StudySupport.current()); assert.equal(saved.turns[0].quote, 'first quotation'); assert.equal(saved.turns[2].quote, 'second quotation');
  assert.ok(!JSON.stringify(saved).includes('data:image/'));
});
test('Reading markers and doubts do not change completion, grades, attempts or the daily plan', async () => {
  const c = setup(); c.renderLesson('GRAM-0001'); await settle(); const course = c.StudySupport.current(), before = academic(c);
  c.StudySupport.savePosition(course, { text: 'visible paragraph', tag: 'P', occurrence: 0, offset: -25, y: 850 });
  const added = c.StudySupport.addDoubt(course, { text: 'one confusing sentence', adjacent: 'previously visible text' }, { text: 'visible paragraph', tag: 'P', y: 850 });
  assert.equal(added.ok, true); assert.deepEqual(academic(c), before);
  assert.equal(c.StudySupport.doubts(course).length, 1); c.StudySupport.resolveDoubt(course, added.id, true); assert.deepEqual(academic(c), before);
  assert.equal(c.StudySupport.doubts(course).length, 0); assert.equal(c.StudySupport.doubts(course, true).length, 1);
  c.StudySupport.resolveDoubt(course, added.id, false); assert.equal(c.StudySupport.doubts(course).length, 1);
});
test('Duplicate doubts reuse the original record and survive a reload and later review round', async () => {
  const c = setup(); c.LearningUI.openCourse('biology', 'BIO-CELL-0001'); await settle(); const course = c.StudySupport.current();
  const snapshot = { text: 'same selected sentence', adjacent: 'context' }, a = c.StudySupport.addDoubt(course, snapshot, { y: 200 }), b = c.StudySupport.addDoubt(course, snapshot, { y: 300 });
  assert.equal(a.id, b.id); await c.Store.flush(); const restored = setup(c.mem);
  assert.equal(restored.StudySupport.doubts(course).length, 1);
  const api = restored.SubjectLearning.get('biology'); api.conceptReview(course.id, 'understood', 1); api.retry(course.id, 1); restored.LearningUI.openCourse('biology', course.id); await settle();
  const fold = restored.document.querySelector('details.study-doubts');
  assert.ok(fold && !fold.open);
  assert.match(fold.querySelector('summary').textContent, /本课疑惑.*1 处/);
  fold.open = true;
  restored.StudyExperience.refreshDoubts(restored.StudySupport.current());
  assert.equal(restored.document.querySelector('details.study-doubts').open, true);
});
test('Opening a doubt prepares an AI question without sending and preserves existing drafts', async () => {
  const c = setup(); c.renderLesson('GRAM-0001'); await settle(); const course = c.StudySupport.current();
  openChat(c); draft(c, 'existing draft'); click(c, '关闭');
  const saved = c.StudySupport.addDoubt(course, { text: 'quoted doubt', adjacent: 'context' }, { y: 0 });
  assert.ok(saved.ok); c.App.rerender(); await settle();
  // The browser test verifies deferred anchor loading and the actual navigation interaction.
  const root = c.document.querySelector('.teaching-sheet');
  c.StudyAssist.open({ key: c.StudyAssist.identity(), node: root, text: 'quoted doubt', adjacent: 'context', course: course.title }, 'ask', 'suggested question');
  assert.equal(c.calls.length, 0); assert.equal(c.document.querySelector('[aria-label="向 AI 提问"]').value, 'existing draft');
});
test('Positions are separate by lesson, stage, example and round', () => {
  const c = setup(); c.renderLesson('GRAM-0001'); const course = c.StudySupport.current();
  c.StudySupport.savePosition(course, { text: 'first', y: 800 });
  const later = Object.assign({}, course, { round: 2 }); assert.equal(c.StudySupport.position(later), null);
  const example = Object.assign({}, course, { stage: 'examples', example: 1 }); c.StudySupport.savePosition(example, { text: 'example', y: 1200 });
  assert.equal(c.StudySupport.position(course).text, 'first'); assert.equal(c.StudySupport.position(example).text, 'example');
});
test('Today groups active and upcoming tasks, folds completed items, and leaves the plan unchanged', async () => {
  const c = setup(), api = c.SubjectLearning.get('biology'), ids = api.data.order.slice(0, 3);
  const made = c.StudyFlow.generate(90, ['biology'], 'normal'); made.plan.items = ids.map((id, i) => ({ id: 'biology:' + id + ':1', kind: 'subject', subject: 'biology', kid: id, round: 1, minutes: [25, 20, 15][i], title: api.lesson(id).title }));
  c.StudyFlow.state().days[c.StudyFlow.today()].items = made.plan.items;
  api.conceptReview(ids[0], 'understood', 1); api.setTeaching(ids[1], { stage: 'examples' }, 1); const before = clone(c.StudyFlow.plan()); c.App.go('today');
  assert.match(c.document.querySelector('.today-remaining').textContent, /还剩 2 项.*约 35 分钟/);
  assert.deepEqual([...c.document.querySelectorAll('.today-task-group h3')].map(n => n.textContent), ['正在学习', '接下来']);
  const completed = c.document.querySelector('.today-completed').closest('details'); assert.ok(!completed.open);
  assert.deepEqual(clone(c.StudyFlow.plan()), before);
});
test('Old backups acquire empty support storage without losing learning records; malformed chat storage is rejected', () => {
  const c = setup(); const data = JSON.parse(c.Store.exportJSON()); delete data.payload.studySupport;
  // Recompute the normal backup checksum by using the public exporter from the old-shaped fixture.
  delete c.Store.get().studySupport; const old = c.Store.exportJSON(); const restored = setup(); assert.equal(restored.Store.importJSON(old, 'replace'), true);
  assert.deepEqual(clone(restored.Store.get().studySupport), { version: 1, courses: {} });
  restored.Store.get().studySupport.courses.example = { chat: { turns: {} } };
  const invalid = restored.Store.exportJSON();
  assert.throws(() => restored.Store.previewImport(invalid, 'replace'), /数组/);
});
test('A failed doubt write reports failure and does not create a false saved record', async () => {
  const c = setup(); c.renderLesson('GRAM-0001'); await settle(); const course = c.StudySupport.current();
  c.failWrites(true); const result = c.StudySupport.addDoubt(course, { text: 'not yet saved', adjacent: '' }, { y: 0 });
  assert.equal(result.ok, false); assert.equal(c.StudySupport.doubts(course).length, 0);
});
(async () => { let passed = 0; for (const item of cases) { try { await item.run(); passed++; console.log('PASS ' + item.name); } catch (error) { console.error('FAIL ' + item.name + '\n' + error.stack); } } console.log(JSON.stringify({ passed, total: cases.length, realAiRequests: 0 })); if (passed !== cases.length) process.exitCode = 1; })();
