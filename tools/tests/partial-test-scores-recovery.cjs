/* Actual addTest and rendered score form in controlled DOM; no browser/IndexedDB claim. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRuntime, root } = require('./runtime.cjs');
const { runtime: domRuntime, click, clone } = require('./recovery-dom-runtime.cjs');
const objectiveKeys = ['listening', 'reading', 'cloze', 'filling'];
const scoreKeys = [...objectiveKeys, 'writing', 'objective', 'total'];
const complete = { listening: 24, reading: 42.5, cloze: 12, filling: 11.5 };
const results = [];

function test(name, run) {
  try { run(); results.push({ name, passed: true }); console.log('PASS', name); }
  catch (error) { results.push({ name, passed: false, error: error.stack }); console.error('FAIL', name, error.stack); process.exitCode = 1; }
}
function runtime() { return makeRuntime().ctx; }
function field(c, label) {
  const node = [...c.document.querySelectorAll('label.field')].find(x => x.firstElementChild.textContent.startsWith(label));
  assert.ok(node, 'Missing field: ' + label);
  return node.querySelector('input,select,textarea');
}
function form(c, values) {
  c.App.go('tests');
  Object.entries(values).forEach(([label, value]) => { field(c, label).value = String(value); });
  click(c, '保存测试记录');
  return c.Store.get().tests.at(-1);
}
function recordsCard(c) {
  return [...c.document.querySelectorAll('.card')].find(x => x.querySelector('h2').textContent === '测试记录');
}

test('Missing score objects and blank fields remain null, without creating a trend or skill evidence', () => {
  const c = runtime(), before = clone(c.Store.get().skillScores);
  for (const input of [{}, { scores: null }, { scores: {} }, { scores: { reading: null, writing: undefined, total: '' } }]) {
    const record = c.Engine.addTest(input);
    scoreKeys.forEach(key => assert.equal(record.scores[key], null, key));
    assert.equal(record.pass, null);
  }
  assert.equal(c.Engine.testTrend().length, 0);
  assert.deepEqual(clone(c.Store.get().skillScores), before);
});

test('Every incomplete objective combination stays incomplete, even when writing is supplied', () => {
  const c = runtime();
  // All 15 proper subsets include the common single-section and missing-listening cases.
  for (let mask = 0; mask < 15; mask++) {
    const scores = { writing: 32 };
    objectiveKeys.forEach((key, i) => { if (mask & (1 << i)) scores[key] = complete[key]; });
    const record = c.Engine.addTest({ scores, target: { total: 120 } });
    objectiveKeys.forEach((key, i) => assert.equal(record.scores[key], mask & (1 << i) ? complete[key] : null));
    assert.equal(record.scores.objective, null, 'Objective subset ' + mask);
    assert.equal(record.scores.total, null, 'Total subset ' + mask);
    assert.equal(record.pass, null);
    assert.equal(record.remediation, '');
  }
  assert.equal(c.Engine.testTrend().length, 0);
});

test('Complete objective sections yield 90; writing must be supplied before deriving a total', () => {
  const c = runtime(), strategyBefore = clone(c.Store.get().skillScores.TestStrategy);
  const objectiveOnly = c.Engine.addTest({ scores: complete });
  assert.equal(objectiveOnly.scores.objective, 90);
  assert.equal(objectiveOnly.scores.writing, null);
  assert.equal(objectiveOnly.scores.total, null);
  assert.deepEqual(clone(c.Store.get().skillScores.TestStrategy), strategyBefore);
  const full = c.Engine.addTest({ scores: { ...complete, writing: 32 }, target: { total: 120 } });
  assert.equal(full.scores.objective, 90);
  assert.equal(full.scores.total, 122);
  assert.equal(full.pass, true);
  assert.equal(c.Engine.testTrend().length, 1);
});

test('Explicit zero scores participate in sums, totals, trends and target comparison', () => {
  const c = runtime();
  const record = c.Engine.addTest({ scores: { listening: 0, reading: 0, cloze: 0, filling: 0, writing: 0 }, target: { total: 1 } });
  scoreKeys.forEach(key => assert.equal(record.scores[key], 0, key));
  assert.equal(record.pass, false);
  assert.equal(c.Engine.testTrend()[0].total, 0);
  const zeroWriting = c.Engine.addTest({ scores: { ...complete, writing: 0 } });
  assert.equal(zeroWriting.scores.total, 90);
});

test('Manual objective scores override component sums and require writing to derive total', () => {
  const c = runtime();
  assert.equal(c.Engine.addTest({ scores: { objective: 80 } }).scores.total, null);
  const supplied = c.Engine.addTest({ scores: { listening: 24, objective: 80, writing: 32 } });
  assert.equal(supplied.scores.objective, 80);
  assert.equal(supplied.scores.total, 112);
  const zero = c.Engine.addTest({ scores: { ...complete, objective: 0, writing: 0 } });
  assert.equal(zero.scores.objective, 0);
  assert.equal(zero.scores.total, 0);
});

test('Manual totals including zero stay authoritative with partial or conflicting component scores', () => {
  const c = runtime();
  for (const total of [0, 101.5]) {
    const partial = c.Engine.addTest({ scores: { reading: 42.5, total } });
    assert.equal(partial.scores.total, total);
    assert.equal(partial.scores.objective, null);
    const full = c.Engine.addTest({ scores: { ...complete, writing: 32, total } });
    assert.equal(full.scores.total, total);
    assert.equal(full.scores.objective, 90);
  }
});

test('Explicit pass decisions and record metadata remain unchanged; input scores are not mutated', () => {
  const c = runtime();
  const input = Object.freeze({ id: 'manual-original-id', day: 7, date: '2026-09-19', type: 'stage', name: '局部检测',
    scores: Object.freeze({ reading: 40, accuracy: 0.8, legacyMetric: 'keep' }),
    target: Object.freeze({ objective: 70, writing: 30, total: 120, rubric: 'keep' }),
    pass: true, note: '旧备注', remediation: '人工安排', legacyField: { source: 'keep' } });
  const record = c.Engine.addTest(input);
  for (const key of ['id', 'day', 'date', 'type', 'name', 'target', 'pass', 'note', 'remediation', 'legacyField']) assert.deepEqual(clone(record[key]), clone(input[key]));
  assert.equal(record.scores.accuracy, 0.8);
  assert.equal(record.scores.legacyMetric, 'keep');
  assert.equal(record.scores.total, null);
  assert.deepEqual(Object.keys(input.scores), ['reading', 'accuracy', 'legacyMetric']);
  assert.equal(c.Engine.addTest({ scores: { writing: 20 }, pass: false }).pass, false);
});

test('Adding partial records preserves old history, stable IDs and custom fields through save and reload', () => {
  const c = runtime(), state = c.Store.get();
  const old = { id: 'legacy-score-001', date: '2026-09-01', day: 1, name: '旧记录', scores: { reading: 40, total: 95, custom: 7 },
    note: '原笔记', pass: true, unknownField: { version: 1 } };
  state.tests.push(old);
  const oldBefore = clone(old);
  const newer = c.Engine.addTest({ scores: { writing: 30 }, name: '局部写作' });
  assert.ok(newer.id && newer.id !== old.id);
  assert.equal(state.tests[0], old);
  assert.deepEqual(clone(old), oldBefore);
  const allBefore = clone(state.tests);
  c.Store.save(true); c.Store.load();
  assert.deepEqual(clone(c.Store.get().tests), allBefore);
  const restored = runtime();
  restored.Store.importJSON(c.Store.exportJSON(), 'replace');
  assert.deepEqual(clone(restored.Store.get().tests), allBefore);
});

test('Rendered form explains partial scores and stores blank components as null with no false total', () => {
  const c = domRuntime(); c.App.go('tests');
  assert.match(c.document.getElementById('view').textContent, /未录入项留空，不计为 0/);
  assert.match(field(c, '总分').getAttribute('placeholder'), /齐全/);
  const record = form(c, { '名称': '只练阅读', '阅读 /50': 42.5 });
  assert.equal(record.scores.reading, 42.5);
  scoreKeys.filter(key => key !== 'reading').forEach(key => assert.equal(record.scores[key], null, key));
  assert.equal(record.pass, null);
  const cells = [...recordsCard(c).querySelectorAll('tbody tr:first-child td')].map(x => x.textContent);
  assert.deepEqual(cells.slice(3, 10), ['—', '42.5', '—', '—', '—', '—', '—']);
  assert.equal(cells[10], '未判定');
  assert.equal(c.Engine.testTrend().length, 0);
  const reloaded = domRuntime({ mem: c.mem }); reloaded.App.go('tests');
  assert.deepEqual(clone(reloaded.Store.get().tests), clone(c.Store.get().tests));
});

test('Rendered form calculates full scores while preserving numeric zero and a blank writing score', () => {
  const c = domRuntime();
  const objectiveOnly = form(c, { '听力 /30': 24, '阅读 /50': 42.5, '完形 /15': 12, '语法填空 /15': 11.5 });
  assert.equal(objectiveOnly.scores.objective, 90); assert.equal(objectiveOnly.scores.total, null);
  const full = form(c, { '听力 /30': 24, '阅读 /50': 42.5, '完形 /15': 12, '语法填空 /15': 11.5, '写作 /40': 0 });
  assert.equal(full.scores.total, 90); assert.equal(full.scores.writing, 0);
  const zero = form(c, { '听力 /30': 0, '阅读 /50': 0, '完形 /15': 0, '语法填空 /15': 0, '写作 /40': 0 });
  scoreKeys.forEach(key => assert.equal(zero.scores[key], 0, key));
  const cells = [...recordsCard(c).querySelectorAll('tbody tr:first-child td')].map(x => x.textContent);
  assert.deepEqual(cells.slice(3, 10), ['0', '0', '0', '0', '0', '0', '0']);
});

test('Rendered form keeps manual totals and prior partial records across repeated saves and rerenders', () => {
  const c = domRuntime();
  const partial = clone(form(c, { '名称': '首条局部', '写作 /40': 30, '备注': '保留备注' }));
  const supplied = form(c, { '名称': '手动总分', '阅读 /50': 40, '总分 /150': 100 });
  assert.equal(supplied.scores.total, 100); assert.equal(supplied.scores.objective, null);
  const zero = form(c, { '名称': '明确零分', '总分 /150': 0 });
  assert.equal(zero.scores.total, 0); assert.equal(zero.scores.objective, null);
  assert.equal(c.Store.get().tests.length, 3);
  assert.equal(new Set(c.Store.get().tests.map(x => x.id)).size, 3);
  assert.deepEqual(clone(c.Store.get().tests[0]), partial);
  assert.equal(recordsCard(c).querySelectorAll('tbody tr').length, 3);
});

const report = { scope: 'Actual addTest, Store save/reload/export/import and score form in controlled linkedom DOM; no real browser, desktop or IndexedDB validation',
  passed: results.filter(x => x.passed).length, total: results.length, results };
fs.mkdirSync(path.join(root, 'docs/recovery'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs/recovery/partial-test-scores-tests.json'), JSON.stringify(report, null, 2) + '\n');
