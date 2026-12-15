/* A paper mistake can only end by passing a different question, or by ending the
 * round on purpose. A wrong question without a knowledge point used to be pushed
 * into every daily plan forever, with no way out. These checks pin the exit. */
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert/strict');
const { makeRuntime, root } = require('./runtime.cjs');
const results = [];
function test(name, fn) {
  try { fn(); results.push({ name, passed: true }); console.log('PASS', name); }
  catch (e) { results.push({ name, passed: false, error: e.stack }); console.error('FAIL', name, e.stack); }
}
function runtime() {
  const c = makeRuntime().ctx; c.URL = URL;
  let now = Date.parse('2026-10-20T04:00:00Z');
  c.Date = class extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } };
  c.advance = d => { now += d * 86400000; };
  for (const f of ['data/physics', 'core/subjects', 'core/papers', 'data/physicsChecks', 'core/learning_checks', 'core/remediation', 'core/study_flow'])
    vm.runInContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), c, { filename: f });
  c.Store.get().settings.todayOverride = '9';
  return c;
}
let seq = 0;
function paper(c, kid) {
  const q = (id, k) => ({ id, knowledge_id: k, type: 'mcq', points: 4, prompt: '题目 ' + id + '：下列正确的是？',
    options: ['A. 甲', 'B. 乙'], option_ids: ['A', 'B'], answer: 'A' });
  const r = c.Papers.import({ schema: 1, paper: { subject: 'physics', title: '错题卷 ' + (++seq), year: 2026, region: '通用', kind: 'school',
    source: '本人试卷', minutes: 20, total: 4, questions: [q('Q1', kid)] } });
  assert.ok(r.ok, r.reason);
  return r.paper;
}
function wrong(q) { const ids = (q.option_ids || []).slice(), right = String(q.answer_id || q.answer); return ids.find(x => x !== right) || 'B'; }
function right(q) { return String(q.answer_id || q.answer); }
function wrongPaper(c, kid) {
  const p = paper(c, kid), a = c.Papers.start(p.id).attempt;
  a.snapshot.questions.forEach(q => { a.drafts[q.id] = wrong(q); });
  assert.ok(c.Papers.submit(a.id).ok);
  return c.Remediation.list();
}
function planned(c, id) {
  const gen = c.StudyFlow.generate(90, ['physics'], 'normal');
  assert.ok(gen.ok, gen.reason);
  return c.StudyFlow.plan().items.filter(x => x.kind === 'remediation' && x.ref === id).length;
}

test('A wrong question without a knowledge point stops filling the daily plan', () => {
  const c = runtime(), items = wrongPaper(c, '');
  const item = items[0];
  assert.equal(c.Remediation.canRetest(item), false);
  assert.equal(c.Remediation.start(item.id).ok, false);
  // The explanation step still counts, but it must not be re-planned every day.
  assert.ok(c.Remediation.completeStudy(item.id, 'understood').ok);
  assert.equal(item.status, 'retest');
  assert.equal(planned(c, item.id), 0);
  assert.ok(!c.Remediation.due().some(r => r.id === item.id));
  assert.equal(c.Remediation.stuck().length, 1);
  c.advance(1);
  assert.equal(planned(c, item.id), 0);
  assert.equal(c.Remediation.due().length, 0);
});

test('Ending the round stops the reminders and keeps the record honest', () => {
  const c = runtime(), items = wrongPaper(c, '');
  const item = items[0], before = item.history.length;
  assert.equal(c.Remediation.park(item.id).ok, true);
  assert.equal(item.status, 'parked');
  assert.equal(c.Remediation.pending(item), false);
  assert.equal(item.history.length, before);
  assert.equal(c.Remediation.labels.parked, '已结束本轮（未做换题复测）');
  assert.equal(c.Remediation.park(item.id).ok, false, 'parking twice is refused');
  assert.equal(c.Remediation.list().length, 1, 'the record stays listed');
  assert.equal(c.Remediation.due().length, 0);
  assert.equal(planned(c, item.id), 0);
  c.advance(3);
  assert.equal(c.Remediation.due().length, 0);
});

test('An unfinished variant blocks ending the round and rebinding', () => {
  const c = runtime(), items = wrongPaper(c, 'PHY-MECH-0003');
  const item = items[0];
  assert.ok(c.Remediation.start(item.id).ok);
  assert.equal(c.Remediation.park(item.id).ok, false);
  assert.equal(c.Remediation.setKnowledge(item.id, 'PHY-MECH-0009').ok, false);
});

test('Study history no longer locks the knowledge point, so the item can be rescued', () => {
  const c = runtime(), items = wrongPaper(c, '');
  const item = items[0];
  assert.ok(c.Remediation.completeStudy(item.id, 'understood').ok);
  assert.equal(item.status, 'retest');
  assert.equal(c.Remediation.canRetest(item), false);
  assert.ok(c.Remediation.setKnowledge(item.id, 'PHY-MECH-0003').ok, 'binding after the study step is allowed');
  assert.equal(c.Remediation.canRetest(item), true);
  c.advance(1);
  assert.ok(c.Remediation.start(item.id).ok);
  assert.ok(c.Remediation.submit(item.id, right(item.active.question)).ok);
  assert.equal(item.status, 'resolved');
});

test('A bound paper mistake still runs practice, retest, resolved', () => {
  const c = runtime(), items = wrongPaper(c, 'PHY-MECH-0003');
  const item = items[0];
  assert.equal(planned(c, item.id), 1);
  const first = c.Remediation.start(item.id); assert.ok(first.ok);
  const practice = item.active.question;
  assert.ok(!c.LearningEvidence.same(practice, item.sourceQuestion));
  assert.ok(c.Remediation.submit(item.id, right(practice)).ok);
  assert.equal(item.status, 'retest');
  c.advance(1);
  assert.ok(c.Remediation.start(item.id).ok);
  assert.equal(item.active.stage, 'retest');
  assert.ok(c.Remediation.submit(item.id, right(item.active.question)).ok);
  assert.equal(item.status, 'resolved');
  assert.equal(c.Remediation.due().length, 0);
});

test('Import preview reports questions that cannot support a retest', () => {
  const c = runtime();
  const unbound = paper(c, ''), bound = paper(c, 'PHY-MECH-0003');
  const gapsA = c.Papers.remediationGaps(unbound), gapsB = c.Papers.remediationGaps(bound);
  assert.equal(gapsA.total, 1); assert.equal(gapsA.unbound, 1); assert.equal(gapsA.noVariant, 0);
  assert.equal(gapsB.total, 1); assert.equal(gapsB.unbound, 0); assert.equal(gapsB.noVariant, 0);
});

fs.mkdirSync(path.join(root, 'docs/reviews/remediation-cycle-20261027'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs/reviews/remediation-cycle-20261027/remediation-cycle-tests.json'),
  JSON.stringify({ passed: results.filter(x => x.passed).length, total: results.length, results }, null, 2) + '\n');
if (results.some(x => !x.passed)) process.exitCode = 1;
