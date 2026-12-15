/* Focused content routes in the real application scripts and a controlled DOM.
   Synthetic storage only: not browser layout, IndexedDB, Windows, or teacher QA. */
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {runtime, click, root, clone} = require('./recovery-dom-runtime.cjs');
const ids = ['GRAM-0001', 'GRAM-0002', 'GRAM-0004'];
const tests = [], test = (name, run) => tests.push({name, run});
function noPractice(c) {
  assert.equal(c.document.querySelectorAll('.course-question,.question-single,input[type=radio]').length, 0);
  assert.equal(c.Store.get().question_attempts.length, 0);
  assert.equal(Object.keys(c.Store.get().masteryEvidence).length, 0);
}
function sheet(c) { return c.document.querySelector('article.teaching-sheet'); }

test('All three original topics open with the complete new concept sequence and no test controls', () => {
  const c = runtime();
  for (const id of ids) {
    c.renderLesson(id);
    const g = c.TeachingUI.guide(id), l = c.CourseContent.lesson(id);
    assert.equal(c.document.querySelector('[data-teaching-title]').textContent, l.title);
    assert.equal(sheet(c).querySelectorAll('.concept-block').length, g.concepts.length);
    for (const concept of g.concepts) assert.ok(sheet(c).textContent.includes(concept.body));
    assert.ok(sheet(c).textContent.includes(g.hook));
    assert.equal(c.CourseContent.context('K:' + id).readDone, false);
    noPractice(c);
  }
});

test('Each source-aligned example renders its full sentence map and glosses before the current reasoning', () => {
  const c = runtime();
  for (const id of ids) {
    c.renderLesson(id); click(c, '02 跟着例题');
    const g = c.TeachingUI.guide(id);
    assert.equal(g.examples.length, id==='GRAM-0001'?5:2);
    for (let i = 0; i < g.examples.length; i++) {
      const ex = g.examples[i], article = c.document.querySelector('.worked-example');
      assert.equal(article.querySelector('.worked-problem').textContent, ex.problem);
      assert.equal(article.querySelectorAll('.worked-steps li').length, ex.steps.length);
      assert.equal(article.querySelectorAll('.worked-sentence-map').length, ex.sentence_maps.length);
      assert.equal(article.querySelectorAll('.worked-word-help li').length, ex.glosses.length);
      for (const [j, map] of ex.sentence_maps.entries()) {
        const figure = article.querySelectorAll('.worked-sentence-map')[j];
        assert.equal(figure.querySelector('.sentence-map-source').textContent, map.sentence);
        assert.equal([...figure.querySelectorAll('.anatomy-part strong')].map(n => n.textContent).join(''), map.sentence);
        assert.equal(figure.querySelectorAll('.anatomy-part').length, map.parts.length);
        assert.ok(figure.textContent.includes(map.meaning));
      }
      const children = [...article.children];
      assert.ok(children.indexOf(article.querySelector('.worked-sentence-maps')) < children.indexOf(article.querySelector('.worked-steps')));
      for (const step of ex.steps) assert.ok(article.textContent.includes(step.title) && article.textContent.includes(step.body));
      assert.ok(article.textContent.includes(ex.answer));
      assert.ok(article.textContent.includes(ex.transfer));
      noPractice(c);
      click(c, '还没懂，换个例子');
    }
    assert.equal(c.document.querySelector('.worked-example h3').textContent, g.examples[0].title);
  }
});

test('Existing send and help practice structures are explained on the initial teaching page', () => {
  const c = runtime();
  c.renderLesson('GRAM-0001');
  let text = sheet(c).textContent;
  for (const bridge of ['send + 人 + 物', 'send + 物 + to + 人', '过去式是 sent', '不表示每个动词']) assert.ok(text.includes(bridge));
  assert.equal(c.CourseContent.questions('K:GRAM-0001')[1].id, 'CX-GRAM-0001-02');
  noPractice(c);
  c.renderLesson('GRAM-0002');
  text = sheet(c).textContent;
  for (const bridge of ['help + 宾语 + 动词原形', '不带 to 的不定式', '宾语补足语', 'students 是 help 的宾语，也是 find 的动作执行者', '不是另起一个独立谓语']) assert.ok(text.includes(bridge));
  assert.equal(c.CourseContent.questions('K:GRAM-0002')[1].id, 'CX-GRAM-0002-02');
  noPractice(c);
});

test('All contrasts, pitfalls, and recaps render without advancing to practice', () => {
  const c = runtime();
  for (const id of ids) {
    c.renderLesson(id); click(c, '03 对比与易错');
    const g = c.TeachingUI.guide(id), content = sheet(c).textContent;
    assert.equal(sheet(c).querySelectorAll('.contrast-card').length, g.contrasts.length);
    for (const x of g.contrasts) for (const text of [x.left, x.right, x.rule]) assert.ok(content.includes(text));
    for (const text of [...g.pitfalls, ...g.recap]) assert.ok(content.includes(text));
    noPractice(c);
  }
});

test('Repeated examples and return navigation retain the complete example cycle without attempts', () => {
  const c = runtime();
  for (const id of ids) {
    c.renderLesson(id); click(c, '看一个完整示范 →');
    const first = c.document.querySelector('.worked-example h3').textContent;
    click(c, '还没懂，换个例子');
    const second = c.document.querySelector('.worked-example h3').textContent;
    assert.notEqual(first, second);
    click(c, '看看容易混淆的地方 →'); click(c, '← 跟着例题');
    assert.equal(c.document.querySelector('.worked-example h3').textContent, second);
    for(let i=1;i<c.TeachingUI.guide(id).examples.length;i++)click(c, '还没懂，换个例子');
    assert.equal(c.document.querySelector('.worked-example h3').textContent, first);
    click(c, '← 先弄懂');
    assert.equal(c.document.querySelector('.worked-example'), null);
    assert.ok(sheet(c).querySelector('.concept-block'));
    noPractice(c);
  }
});

test('Daily primers receive the new concepts and recovered first example before the opt-in button', () => {
  const c = runtime();
  for (const id of ids) {
    let proceeded = false;
    const primer = c.TeachingUI.primer(id, () => { proceeded = true; });
    const g = c.TeachingUI.guide(id);
    assert.equal(primer.querySelectorAll('.concept-block').length, g.concepts.length);
    assert.equal(primer.querySelectorAll('.worked-example').length, 1);
    assert.ok(primer.textContent.includes(g.examples[0].problem));
    assert.ok(primer.querySelector('.worked-sentence-maps'));
    assert.equal(primer.querySelector('.course-question'), null);
    assert.equal(proceeded, false);
    assert.equal(c.Store.get().question_attempts.length, 0);
    const start = [...primer.querySelectorAll('button')].find(b => b.textContent === '我准备好了，开始本步练习');
    assert.ok(start);
    start.dispatchEvent(new c.Event('click'));
    assert.equal(proceeded, true);
  }
});

test('Study position and uncertainty persist while existing history, drafts, and scores remain intact', () => {
  const c = runtime();
  const id = 'K:GRAM-0002', ctx = c.CourseContent.context(id), questions = c.CourseContent.questions(id);
  ctx.drafts[questions[1].id] = '原来的草稿';
  ctx.history = [{round: 0, reflection: '之前的学习记录', responses: {old: {value: '原回答'}}}];
  const history = JSON.stringify(ctx.history);
  c.renderLesson('GRAM-0002'); click(c, '看一个完整示范 →'); click(c, '还没懂，换个例子'); click(c, '还有点疑惑');
  const restored = runtime({mem: c.mem}), saved = restored.CourseContent.context(id);
  assert.equal(saved.teaching.stage, 'examples');
  assert.equal(saved.teaching.example, 1);
  assert.equal(saved.teaching.selfCheck, 'uncertain');
  assert.equal(saved.drafts[questions[1].id], '原来的草稿');
  assert.equal(JSON.stringify(saved.history), history);
  assert.equal(Object.keys(saved.responses).length, 0);
  assert.equal(saved.completedAt, '');
  assert.equal(restored.Store.get().question_attempts.length, 0);
  assert.equal(Object.keys(restored.Store.get().masteryEvidence).length, 0);
});

test('Explicit optional practice uses the original question IDs and starts with one question', () => {
  const c = runtime();
  for (const id of ids) {
    c.renderLesson(id);
    const questions = clone(c.CourseContent.questions('K:' + id));
    assert.deepEqual(questions.map(q => q.id), [`CX-${id}-01`, `CX-${id}-02`]);
    click(c, '04 我想练一练');
    assert.equal(c.document.querySelectorAll('.course-question').length, 1);
    assert.equal(c.document.querySelector('.course-question').getAttribute('data-question-id'), questions[0].id);
    assert.equal(c.Store.get().question_attempts.length, 0);
    click(c, '回到讲解');
    noPractice(c);
  }
});

(async () => {
  const results = [];
  for (const {name, run} of tests) {
    try { await run(); results.push({name, passed: true}); console.log('PASS ' + name); }
    catch (error) { results.push({name, passed: false, error: error.stack}); console.error('FAIL ' + name + '\n' + error.stack); }
  }
  const report = {scope: 'Foundation content integrated into existing app in controlled DOM; synthetic storage. Not real browser/layout, native IndexedDB, or independent teacher review.', passed: results.filter(r => r.passed).length, total: results.length, results};
  fs.writeFileSync(path.join(root, 'docs/content/foundations-enrichment-dom-tests.json'), JSON.stringify(report, null, 2) + '\n');
  if (report.passed !== report.total) process.exitCode = 1;
})();
