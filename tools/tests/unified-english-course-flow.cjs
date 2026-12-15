/* Actual-script controlled DOM. No browser, layout, native IndexedDB or device claim. */
const assert = require('node:assert/strict');
const { runtime, legacyRuntime, clone, click, open, body, tick, deferred } = require('./recovery-dom-runtime.cjs');
const { returnToToday, assertFirstLesson } = require('./course-page-checks.cjs');
const tests = [];
const test = (name, run) => tests.push({ name, run });
const kid = 'WRITE-0005', key = 'K:' + kid, qid = 'CX-WRITE-0005-01';
const view = c => c.document.getElementById('view');
const settle = async () => { for (let i = 0; i < 4; i++) await tick(); };
const reference = c => view(c).querySelector('.worked-reference');
const stage = c => view(c).querySelector('nav.teaching-stages [aria-current="step"]').textContent;
function close(c, panel) { panel.open = false; panel.dispatchEvent(new c.Event('toggle')); }
function evidence(c) {
  const s = c.Store.get();
  return clone({ attempts: s.question_attempts, mastery: s.kbMastery, masteryEvidence: s.masteryEvidence, reviews: s.reviewQueue, wrong: s.wrongQuestions, lessons: s.lessons, tasks: s.taskState, settlements: s.settlements });
}
function selectReference(c) {
  Object.assign(c.TeachingUI.state(kid), { stage: 'examples', example: 2 });
  c.renderLesson(kid);
  const panel = reference(c);
  assert.ok(panel);
  return panel;
}
function untouchedReference(panel) {
  assert.equal(body(panel).hidden, true);
  assert.equal(body(panel).textContent, '');
  assert.equal(panel.querySelector('.worked-example'), null);
}

test('English lesson has exactly three stages, one header goal and one inline wrap-up', () => {
  const c = runtime(); c.renderLesson(kid);
  assert.deepEqual([...view(c).querySelectorAll('nav.teaching-stages button')].map(b => b.textContent), ['01 讲明白', '02 看怎么用', '03 自己做']);
  assert.equal(view(c).querySelectorAll('.teaching-goal').length, 1);
  assert.equal(view(c).querySelectorAll('.teaching-goal')[0].textContent, '本课目标：' + c.CourseContent.lesson(kid).objectives[0].split('。')[0] + '。');
  assert.equal(view(c).querySelectorAll('.teaching-sidebar').length, 0);
  assert.equal(view(c).querySelectorAll('.teaching-wrap-up').length, 1);
  assert.equal(view(c).querySelectorAll('.teaching-recap').length, 1);
  assert.equal(view(c).querySelectorAll('.self-check-actions').length, 1);
  assert.equal(view(c).querySelector('.teaching-wrap-up').parentElement.className, 'teaching-sheet');
  assert.equal(view(c).querySelectorAll('.course-question,textarea').length, 0);
});

test('What/why/conditions, contrasts and pitfalls are together; source remains secondary', () => {
  const c = runtime(); c.renderLesson(kid);
  const g = c.TeachingUI.guide(kid), l = c.CourseContent.lesson(kid), sheet = view(c).querySelector('.teaching-sheet');
  for (const text of [g.hook, l.why, ...l.conditions, ...g.concepts.map(x => x.body), ...g.pitfalls, ...g.contrasts.flatMap(x => [x.left, x.right, x.rule]).filter(Boolean)]) {
    assert.ok(sheet.textContent.includes(text), text);
  }
  assert.equal(sheet.querySelector('.concept-conditions').closest('details'), null);
  assert.equal(sheet.querySelector('.concept-contrasts').closest('details'), null);
  const source = [...sheet.querySelectorAll('details')].find(d => d.firstElementChild.textContent === '原课程与来源说明');
  assert.equal(source, undefined);
});

test('Legacy stages, including compare, map on read without changing stored positions or history', async () => {
  const expected = { concepts: '01 讲明白', examples: '02 看怎么用', compare: '01 讲明白', practice: '03 自己做', reading: '01 讲明白' };
  for (const [savedStage, current] of Object.entries(expected)) {
    const c = legacyRuntime(), id = 'GRAM-0001', ctx = c.CourseContent.context('K:' + id);
    Object.assign(ctx, { round: 3, readDone: true, reflection: '旧复盘保持原样', completedAt: '2026-09-20T08:00:00Z', notes: '旧笔记', due: '2026-10-03', history: [{ round: 2, teaching: { stage: 'compare', selfCheck: 'uncertain' }, responses: { old: { value: '旧答案' } } }] });
    ctx.drafts = { old: '旧草稿' };
    ctx.responses = { old: { value: '旧答案', at: '2026-09-20T08:00:00Z' } };
    ctx.teaching = { stage: savedStage, example: 1, practiceCount: 2, selfCheck: 'uncertain', selfCheckedAt: '2026-09-20T08:00:00Z', visited: { compare: '2026-09-20' }, notes: '教学笔记', custom: { retained: true } };
    const before = clone(ctx), priorEvidence = evidence(c);
    c.renderLesson(id); await tick();
    assert.equal(stage(c), current, savedStage);
    assert.deepEqual(clone(c.CourseContent.context('K:' + id)), before, savedStage);
    assert.deepEqual(evidence(c), priorEvidence, savedStage);
  }
});

test('Legacy compare can continue through the new flow without rewriting prior fields', () => {
  const c = runtime(), ctx = c.CourseContent.context(key);
  ctx.teaching = { stage: 'compare', example: 1, practiceCount: 4, selfCheck: 'uncertain', selfCheckedAt: '2026-09-20', visited: { compare: '2026-09-20' }, note: 'keep' };
  ctx.history = [{ round: 0, teaching: { stage: 'compare' } }]; ctx.drafts = { old: 'keep draft' }; ctx.notes = ['keep note'];
  const before = clone(ctx), priorEvidence = evidence(c);
  c.renderLesson(kid); click(c, '看怎么用 →');
  assert.equal(stage(c), '02 看怎么用'); assert.equal(ctx.teaching.stage, 'examples');
  for (const name of ['example', 'practiceCount', 'selfCheck', 'selfCheckedAt', 'note']) assert.deepEqual(ctx.teaching[name], before.teaching[name]);
  assert.equal(ctx.teaching.visited.compare, before.teaching.visited.compare);
  for (const name of ['round', 'history', 'drafts', 'responses', 'notes', 'completedAt']) assert.deepEqual(clone(ctx[name]), before[name]);
  click(c, '自己做（自愿） →'); assert.equal(stage(c), '03 自己做');
  assert.deepEqual(evidence(c), priorEvidence);
});

test('完整英语目录按课型检查三段旧课、统一课必做门禁和阅读证据', () => {
  const c = runtime(), ids = new Set([...Object.keys(c.TEACHING_GUIDES.guides), ...c.UNIFIED_LESSONS.curriculum.english.order]), before = evidence(c);
  let legacy = 0, unified = 0;
  for (const id of ids) {
    c.renderLesson(id);
    if (c.Subjects.isUnifiedV3('english', id)) {
      assertFirstLesson(c, 'english', id);
      unified++;
      continue;
    }
    legacy++;
    c.renderLesson(id);
    assert.equal(view(c).querySelectorAll('nav.teaching-stages button').length, 3, id);
    assert.equal(view(c).querySelectorAll('.teaching-goal').length, 1, id);
    assert.equal(view(c).querySelectorAll('.teaching-wrap-up').length, 1, id);
    assert.equal([...view(c).querySelectorAll('summary')].some(s => s.textContent === '原课程与来源说明'), false, id);
    assert.equal(view(c).textContent.includes('[object Object]'), false, id);
    assert.equal(view(c).querySelector('.course-question'), null, id);
  }
  assert.ok(legacy && unified);
  assert.deepEqual(evidence(c), before);
});

test('Unmapped complete examples appear naturally and retain every step without exposure', async () => {
  const c = runtime(), before = evidence(c); c.renderLesson(kid); click(c, '02 看怎么用'); await tick();
  const ex = c.TeachingUI.examples(kid)[0], article = view(c).querySelector('.worked-example');
  assert.ok(article); assert.equal(article.closest('details'), null);
  assert.equal(article.querySelectorAll('.worked-steps > li').length, ex.steps.length);
  for (const text of [ex.problem, ex.answer, ...ex.steps.map(s => s.body)]) assert.ok(article.textContent.includes(text));
  assert.equal(reference(c), null); assert.deepEqual(Object.keys(c.CourseContent.context(key).exposureQuestions || {}), []);
  click(c, '还没懂，换个例子'); assert.equal(c.TeachingUI.state(kid).example, 1);
  assert.deepEqual(evidence(c), before);
});

test('Mapped example auto-opens, but saves and flushes before creating any reference DOM', async () => {
  const c = runtime(), wait = deferred(), before = evidence(c); let flushes = 0;
  c.Store.flush = () => { flushes++; untouchedReference(reference(c)); return wait.promise; };
  const panel = selectReference(c); assert.equal(panel.open, true); untouchedReference(panel);
  await tick(); untouchedReference(panel); assert.equal(flushes, 1);
  assert.deepEqual(Object.keys(c.CourseContent.context(key).exposureQuestions), [qid]);
  wait.resolve({ ok: true, pending: false }); await tick();
  assert.equal(body(panel).hidden, false);
  const ex = c.TeachingUI.examples(kid)[2], article = panel.querySelector('.worked-example'); assert.ok(article);
  for (const text of [ex.title, ex.problem, ex.answer, ...ex.steps.map(s => s.body)]) assert.ok(article.textContent.includes(text));
  assert.deepEqual(evidence(c), before);
});

test('Every registered English example keeps exact per-example exposure and deferred DOM', async () => {
  const c = runtime(), before = evidence(c); let lessons = 0, panels = 0;
  for (const [id, g] of Object.entries(c.TEACHING_GUIDES.guides)) {
    if (!Object.hasOwn(g, 'example_review_question_ids')) continue;
    lessons++; const expected = new Set();
    for (const [index, ids] of g.example_review_question_ids.entries()) {
      if (!ids.length) continue;
      const wait = deferred(); c.Store.flush = () => wait.promise;
      Object.assign(c.TeachingUI.state(id), { stage: 'examples', example: index }); c.renderLesson(id);
      const panel = reference(c); assert.ok(panel, id); untouchedReference(panel);
      await tick(); untouchedReference(panel); ids.forEach(q => expected.add(q));
      assert.deepEqual(Object.keys(c.CourseContent.context('K:' + id).exposureQuestions).sort(), [...expected].sort(), id);
      wait.resolve({ ok: true }); await tick(); assert.equal(body(panel).hidden, false, id);
      assert.ok(panel.querySelector('.worked-example').textContent.includes(g.examples[index].problem), id);
      panels++;
    }
  }
  assert.equal(lessons, 30); assert.equal(panels, 31); assert.deepEqual(evidence(c), before);
});

test('Auto-show fails closed for write/flush/rejection/pending/missing-flush and offers the same retry gate', async () => {
  for (const mode of ['write', 'flush', 'reject', 'pending', 'missing']) {
    const c = runtime(), flush = c.Store.flush, before = evidence(c);
    if (mode === 'write') c.failWrites(true);
    else if (mode === 'missing') delete c.Store.flush;
    else c.Store.flush = () => mode === 'reject' ? Promise.reject(Error('blocked')) : Promise.resolve(mode === 'pending' ? { ok: true, pending: true } : { ok: false, reason: 'blocked' });
    const panel = selectReference(c); await tick(); untouchedReference(panel); assert.equal(panel.open, false, mode);
    assert.match(panel.firstElementChild.textContent, /暂未展开/); assert.deepEqual(evidence(c), before);
    c.failWrites(false); c.Store.flush = flush; open(c, panel); await tick(); assert.equal(body(panel).hidden, false, mode);
  }
});

test('Navigation, changed content, and changed rounds invalidate pending auto-show', async () => {
  for (const mode of ['lesson', 'stage', 'example', 'close', 'mapping', 'question', 'round']) {
    const c = runtime(), wait = deferred(); c.Store.flush = () => wait.promise;
    const panel = selectReference(c); await tick(); untouchedReference(panel);
    if (mode === 'lesson') c.renderLesson('WRITE-0038');
    if (mode === 'stage') click(c, '01 讲明白');
    if (mode === 'example') click(c, '还没懂，换个例子');
    if (mode === 'close') close(c, panel);
    if (mode === 'mapping') delete c.TeachingUI.guide(kid).example_review_question_ids;
    if (mode === 'question') c.COURSE_CONTENT.questions[qid].explain += ' changed';
    if (mode === 'round') c.CourseContent.retry(key);
    wait.resolve({ ok: true }); await tick(); untouchedReference(panel);
  }
});

test('Immediate departure saves nothing; repeated pending openings never duplicate exposure', async () => {
  const c = runtime(); let flushes = 0;
  c.Store.flush = async () => { flushes++; return { ok: true }; };
  const panel = selectReference(c); click(c, '01 讲明白'); await tick();
  untouchedReference(panel); assert.equal(flushes, 0); assert.equal(c.LearningEvidence.seen(c.COURSE_CONTENT.questions[qid]), false);
  const first = deferred(), second = deferred();
  c.Store.flush = () => ++flushes === 1 ? first.promise : second.promise;
  const fresh = selectReference(c); open(c, fresh); open(c, fresh); await tick(); assert.equal(flushes, 1);
  const recorded = clone(c.CourseContent.context(key).exposureQuestions);
  close(c, fresh); open(c, fresh); open(c, fresh); await tick(); assert.equal(flushes, 2);
  first.resolve({ ok: true }); await tick(); untouchedReference(fresh);
  second.resolve({ ok: true }); await tick(); assert.equal(body(fresh).hidden, false);
  assert.deepEqual(clone(c.CourseContent.context(key).exposureQuestions), recorded);
});

test('Invalid reference mappings fail closed before auto-opening or inserting any answer', async () => {
  for (const mutate of [g => { delete g.example_review_question_ids; }, g => { g.example_review_question_ids = [[], [], []]; }, g => { g.review_question_ids = []; }, g => { g.example_review_question_ids[2].push('CX-WRITE-0038-01'); }]) {
    const c = runtime(), g = c.TeachingUI.guide(kid), problem = g.examples[2].problem;
    mutate(g); Object.assign(c.TeachingUI.state(kid), { stage: 'examples', example: 2 }); c.renderLesson(kid); await tick();
    assert.equal(reference(c), null); assert.equal(view(c).querySelector('.worked-example'), null);
    assert.equal(view(c).textContent.includes(problem), false);
    assert.equal(c.LearningEvidence.seen(c.COURSE_CONTENT.questions[qid]), false);
  }
});

test('英语完整示范和预习材料的原题参考默认关闭，展开才记录接触', async () => {
  for (const route of ['primitive', 'primer']) {
    const c = runtime(); c.TeachingUI.state(kid).example = 2;
    if (route === 'primitive') view(c).replaceChildren(c.TeachingUI.reviewedWorked(kid, c.TeachingUI.examples(kid)[2], 2, 3));
    if (route === 'primer') view(c).replaceChildren(c.TeachingUI.primer(kid, () => {}));
    const panel = reference(c); assert.ok(panel, route); assert.ok(!panel.open); await tick(); untouchedReference(panel);
    assert.equal(c.LearningEvidence.seen(c.COURSE_CONTENT.questions[qid]), false);
    open(c, panel); await settle(); assert.equal(body(panel).hidden, false);
    assert.ok(c.LearningEvidence.seen(c.COURSE_CONTENT.questions[qid]));
  }
});
test('英语逐级提示不展示答案，也不登记为独立作答', () => {
  const c = runtime(), id = 'GRAM-0001', key = 'K:' + id;
  c.renderLesson(id);
  const q = c.CourseContent.questions(key).find(x => x.hints && x.hints.length === 2);
  assert.ok(q);
  const card = view(c).querySelector('[data-question-id="' + q.id + '"]');
  const before = evidence(c);
  assert.equal(card.querySelectorAll('.q-hint-panel').length, 0);
  for (const step of [1, 2]) {
    card.querySelector('.q-hint-trigger').click();
    assert.equal(card.querySelectorAll('.q-hint-item').length, step);
    assert.equal(c.CourseContent.getQuestionHelp(key, q.id), step);
    assert.equal(card.querySelectorAll('.worked-reference,.worked-steps,.is-submitted').length, 0);
    assert.equal(c.CourseContent.context(key).responses[q.id], undefined);
    assert.deepEqual(evidence(c), before);
  }
});

test('Practice restores saved drafts, submitted answers and optional output without rewriting history', async () => {
  const c = runtime(), id = 'GRAM-0001', k = 'K:' + id, ctx = c.CourseContent.context(k), qs = c.CourseContent.questions(k);
  assert.ok(qs.length > 1); assert.ok(c.CourseContent.submit(k, qs[0].id, qs[0].type === 'mcq' ? qs[0].answer_id : qs[0].answer).ok);
  ctx.drafts[qs[1].id] = qs[1].type === 'mcq' ? qs[1].option_ids[0] : '旧草稿';
  ctx.teaching = { stage: 'practice', example: 1, practiceCount: 1, selfCheck: 'uncertain', visited: { compare: '2026-09-20' } };
  ctx.history = [{ round: 0, completedAt: '2026-09-19', teaching: { stage: 'compare' }, responses: { old: { value: '旧答案' } } }];
  const before = clone(ctx), priorEvidence = evidence(c);
  c.renderLesson(id); await tick(); assert.equal(view(c).querySelectorAll('.course-question').length, qs.length);
  for (const name of ['round', 'history', 'responses', 'drafts', 'teaching', 'completedAt', 'reflection']) assert.deepEqual(clone(c.CourseContent.context(k)[name]), before[name]);
  assert.equal([...view(c).querySelectorAll('summary')].some(s => s.textContent === '完整练习输出与旧记录'), false);
  assert.deepEqual(evidence(c), priorEvidence);
});

test('旧课自评可切换，点完成之前不记结课、不排复习、不产生掌握度', () => {
  const c = runtime(), before = evidence(c); c.renderLesson(kid); click(c, '我理解了');
  assert.equal(c.CourseContent.context(key).teaching.selfCheck, 'understood');
  assert.equal(c.CourseContent.learningCompletedAt(key), '');
  assert.ok(!c.CourseContent.context(key).dueDate);
  assert.equal(c.CourseContent.context(key).completedAt, '');
  assert.deepEqual(evidence(c), before); click(c, '还有点疑惑'); assert.equal(c.CourseContent.context(key).teaching.selfCheck, 'uncertain');
  assert.deepEqual(evidence(c), before);
  const restored = runtime({ mem: c.mem });
  assert.equal(restored.CourseContent.context(key).teaching.selfCheck, 'uncertain');
  assert.equal(restored.CourseContent.learningCompletedAt(key), '');
  assert.ok(!restored.CourseContent.context(key).dueDate);
  assert.equal(restored.StudyFlow.done({ kind: 'english-course', subject: 'english', kid, round: 1 }), false);
  assert.deepEqual(evidence(restored), before);
});

test('Failed teaching writes and stale stage/example callbacks never mutate a new round', async () => {
  const c = runtime(); c.renderLesson(kid); const saved = clone(c.CourseContent.context(key)); c.failWrites(true);
  click(c, '02 看怎么用'); click(c, '我理解了'); assert.deepEqual(clone(c.CourseContent.context(key)), saved);
  c.failWrites(false); click(c, '02 看怎么用');
  const oldNext = [...view(c).querySelectorAll('button')].find(b => b.textContent === '还没懂，换个例子');
  const oldPractice = [...view(c).querySelectorAll('nav button')].find(b => b.textContent === '03 自己做');
  assert.ok(c.CourseContent.retry(key).ok); const fresh = clone(c.CourseContent.context(key));
  oldNext.dispatchEvent(new c.Event('click')); oldPractice.dispatchEvent(new c.Event('click')); await tick();
  assert.deepEqual(clone(c.CourseContent.context(key)), fresh);
});

test('Saved compare position, source snapshots and review data survive reload and backup import', () => {
  const c = runtime(), ctx = c.CourseContent.context(key); ctx.teaching = { stage: 'compare', example: 1, selfCheck: 'uncertain', selfCheckedAt: '2026-09-20', visited: { compare: '2026-09-20' } };
  ctx.history = [{ round: 0, teaching: { stage: 'compare' }, responses: { old: { value: '原作答', snapshot: { version: '1' } } } }];
  ctx.notes = '旧笔记'; ctx.drafts = { [qid]: '旧草稿' }; ctx.due = '2026-10-08';
  c.renderLesson(kid); const before = clone(ctx), priorEvidence = evidence(c); assert.ok(c.Store.save(true).ok);
  const reload = runtime({ mem: clone(c.mem) }); reload.renderLesson(kid);
  assert.equal(stage(reload), '01 讲明白'); assert.deepEqual(clone(reload.CourseContent.context(key)), before); assert.deepEqual(evidence(reload), priorEvidence);
  const imported = runtime(); assert.equal(imported.Store.importJSON(c.Store.exportJSON(), 'replace'), true); imported.renderLesson(kid);
  assert.equal(stage(imported), '01 讲明白'); assert.deepEqual(clone(imported.CourseContent.context(key)), before); assert.deepEqual(evidence(imported), priorEvidence);
});

test('English lesson ends with an explicit completion action and a separate result page', async () => {
  const c = runtime(), before = evidence(c);
  c.renderLesson(kid);
  const finish = () => [...view(c).querySelectorAll('button')].find(node => node.textContent === '完成本课学习');
  assert.ok(finish()); assert.equal(finish().disabled, true, 'A feeling must be recorded first');
  click(c, '我理解了');
  assert.equal(c.CourseContent.context(key).teaching.selfCheck, 'understood');
  assert.equal(finish().disabled, false);
  finish().dispatchEvent(new c.Event('click')); await settle();
  assert.equal(c.currentPage, 'englishCompletion');
  assert.equal(view(c).querySelector('.completion-stage-title').textContent, '本课完成');
  assert.match(view(c).textContent, /自评：已理解/);
  const saved = runtime({ mem: c.mem });
  assert.ok(saved.CourseContent.learningCompletedAt(key, 1));
  assert.equal(saved.CourseContent.context(key).teaching.selfCheck, 'understood');
  assert.deepEqual(evidence(c), before);
  returnToToday(c, false);
});

test('English completion keeps doubts separate from practice and supports a review round', async () => {
  const c = runtime(), before = evidence(c);
  c.renderLesson(kid); click(c, '还有点疑惑');
  click(c, '完成本课学习'); await settle();
  assert.equal(c.currentPage, 'englishCompletion');
  assert.match(view(c).textContent, /待巩固/);
  assert.match(view(c).textContent, /自评：还有疑惑/);
  assert.deepEqual(evidence(c), before);
  const review = runtime(); assert.ok(review.CourseContent.retry(key).ok);
  review.renderLesson(kid);
  const finish = () => [...view(review).querySelectorAll('button')].find(node => node.textContent === '完成本次复习');
  assert.ok(finish()); assert.equal(finish().disabled, true);
  click(review, '我理解了'); finish().dispatchEvent(new review.Event('click')); await settle();
  assert.equal(review.currentPage, 'englishCompletion');
  assert.equal(view(review).querySelector('.completion-stage-title').textContent, '复习完成');
  assert.equal(review.CourseContent.context(key).round, 2);
});

test('Failed completion saves stay on the lesson without a false result page', async () => {
  const c = runtime(); c.renderLesson(kid); click(c, '我理解了');
  c.failWrites(true); click(c, '完成本课学习'); await settle();
  assert.equal(c.currentPage, 'courseStudy');
  assert.match(view(c).textContent, /本次完成记录暂未保存/);
  assert.equal(c.Store.get().ui.englishCompletion, undefined);
  assert.equal(c.CourseContent.learningCompletedAt(key), '');
  c.failWrites(false);
  click(c, '重试完成本课'); await settle();
  assert.equal(c.currentPage, 'englishCompletion');
  assert.equal(c.CourseContent.context(key).round, 1);
  assert.ok(c.CourseContent.learningCompletedAt(key, 1));
});

test('今天进入统一英语课，未答完不能结课，答完回到今天可回看', async () => {
  const c = runtime(), item = c.StudyFlow.generate(60, ['english'], 'normal').plan.items[0];
  assert.equal(item.kind, 'english-course');
  const lessonKey = 'K:' + item.kid;
  c.App.go('today');
  view(c).querySelector('[data-task-id="' + item.id + '"] button').click(); await settle();
  assertFirstLesson(c, 'english', item.kid);
  assert.equal(c.CourseContent.selfCheck(lessonKey, 'understood', item.round).ok, false);
  for (const q of c.CourseContent.questions(lessonKey)) {
    assert.equal(c.StudyFlow.done(item), false);
    assert.ok(c.CourseContent.submit(lessonKey, q.id, q.answer_id || q.answer).ok);
  }
  c.App.rerender();
  assert.equal(c.StudyFlow.done(item), false);
  assert.ok(!view(c).querySelector('.science-finish-form button').disabled);
  click(c, '完成本课学习'); await settle();
  assert.equal(c.currentPage, 'englishCompletion');
  assert.equal(c.StudyFlow.done(item), true);
  c.App.go('today');
  const row = [...view(c).querySelectorAll('[data-task-id]')].find(node => node.getAttribute('data-task-id') === item.id);
  assert.ok(row); assert.equal(row.querySelector('button').textContent, '回看');
  row.querySelector('button').dispatchEvent(new c.Event('click'));
  assert.equal(c.currentPage, 'englishCompletion');
  assert.equal(view(c).querySelector('.completion-stage-title').textContent, '本课完成');
});

(async () => {
  let passed = 0;
  for (const { name, run } of tests) {
    try { await run(); passed++; console.log('PASS ' + name); }
    catch (error) { console.error('FAIL ' + name + '\n' + error.stack); }
  }
  console.log(JSON.stringify({ passed, total: tests.length, scope: 'actual scripts in controlled DOM; no browser/layout/native IndexedDB/device verification' }));
  process.exitCode = passed === tests.length ? 0 : 1;
})();
