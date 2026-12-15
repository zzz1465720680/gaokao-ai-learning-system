/* P2.5 任务 7c 验收：掌握度地图证据聚合（docs/25 §7c / docs/20 B2）。
 * 首次独立客观作答口径、样本阈值分级、曝光失效、跨源首答去重、学习状态分列。
 * 运行：node tools/tests/mastery-map.cjs */
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const { makeRuntime, root, runScriptCached } = require('./runtime.cjs');
const results = [];
function runtime() {
  const c = makeRuntime().ctx; c.URL = URL;
  for (const name of ['data/physics', 'data/math', 'data/chemistry', 'data/biology', 'data/subjectConnections',
    'data/unifiedLessons', 'core/subjects', 'data/importedPapers', 'core/papers', 'data/physicsChecks', 'core/learning_checks',
    'core/remediation', 'core/study_flow', 'core/mastery'])
    runScriptCached(c, 'js/' + name + '.js');
  return c;
}
function test(name, run) { try { run(); results.push({ name, passed: true }); console.log('PASS', name); } catch (e) { results.push({ name, passed: false, error: e.stack }); console.error('FAIL', name, e.stack); } }
function checkAttempt(c, id, kid, qs) {
  c.Store.get().physicsChecks.attempts[id] = {
    id, startedAt: '2026-11-10T09:00:00Z', submittedAt: '2026-11-10T09:10:00Z',
    questions: qs.map(q => ({ id: q[0], knowledge_id: kid })),
    responses: qs.reduce((m, q) => { m[q[0]] = { correct: q[1], independent: q[2] !== false }; return m; }, {})
  };
}

test('两道独立首答（一对一错）→ 样本 2、正确率 50%、tier=evidence', () => {
  const c = runtime();
  checkAttempt(c, 'C1', 'PHY-MECH-0013', [['Q-M-1', true], ['Q-M-2', false]]);
  const ev = c.Mastery.byKnowledge('physics', 'PHY-MECH-0013');
  assert.equal(ev.samples, 2); assert.equal(ev.correct, 1);
  assert.equal(ev.accuracy, 50); assert.equal(ev.tier, 'evidence');
});

test('单样本 → 证据不足；零样本 → 无证据（不伪造掌握等级）', () => {
  const c = runtime();
  checkAttempt(c, 'C1', 'PHY-BASE-0001', [['Q-S-1', true]]);
  assert.equal(c.Mastery.byKnowledge('physics', 'PHY-BASE-0001').tier, 'insufficient');
  const none = c.Mastery.byKnowledge('physics', 'PHY-MECH-0013');
  assert.equal(none.tier, 'none'); assert.equal(none.accuracy, null); assert.equal(none.samples, 0);
});

test('自评/非客观结果（correct=null）不计入证据（B2）', () => {
  const c = runtime();
  c.Store.get().attempts.push({ questionId: 'Q-SR', knowledgeId: 'PHY-MECH-0013', subject: 'physics', correct: null, at: '2026-11-10T10:00:00Z' });
  assert.equal(c.Mastery.byKnowledge('physics', 'PHY-MECH-0013').samples, 0);
});

test('非独立作答（independent=false）不计入证据', () => {
  const c = runtime();
  checkAttempt(c, 'C1', 'PHY-MECH-0013', [['Q-NI', true, false]]);
  assert.equal(c.Mastery.byKnowledge('physics', 'PHY-MECH-0013').samples, 0);
});

test('此前曝光过的题，后续作答不算首次独立证据', () => {
  const c = runtime();
  const api = c.SubjectLearning.get('physics');
  const ctx = api.context('PHY-MECH-0014');
  ctx.exposures = { 'Q-EXP': '2026-11-08T08:00:00Z' };
  checkAttempt(c, 'C1', 'PHY-MECH-0014', [['Q-EXP', true]]);
  assert.equal(c.Mastery.byKnowledge('physics', 'PHY-MECH-0014').samples, 0);
});

test('跨源同题去重保留最早首答（attempts 早于 check）', () => {
  const c = runtime();
  c.Store.get().attempts.push({ questionId: 'Q-DUP', knowledgeId: 'PHY-MECH-0013', subject: 'physics', correct: true, at: '2026-11-09T10:00:00Z' });
  checkAttempt(c, 'C1', 'PHY-MECH-0013', [['Q-DUP', false]]);
  const ev = c.Mastery.byKnowledge('physics', 'PHY-MECH-0013');
  assert.equal(ev.samples, 1); assert.equal(ev.correct, 1); // 首答 true 保留，check 的 false 被去重
});

test('专题聚合：chapterSummary 覆盖计数与正确率汇总', () => {
  const c = runtime();
  checkAttempt(c, 'C1', 'PHY-BASE-0001', [['Q-B1', true], ['Q-B2', true]]);
  const chapters = c.Mastery.chapterSummary('physics');
  assert.ok(Array.isArray(chapters) && chapters.length > 0);
  const base = chapters.find(ch => ch.id === 'BASE');
  assert.ok(base && base.kids > 0);
  assert.equal(base.samples, 2); assert.equal(base.correct, 2); assert.equal(base.accuracy, 100);
  assert.equal(base.covered, 1);
});

test('学习状态与客观证据分列：待复习来自复习队列，不冒充掌握', () => {
  const c = runtime();
  assert.equal(c.Mastery.learningState('physics', 'PHY-MECH-0013'), '未学');
  c.Store.get().reviewQueue.push({ id: 'rv1', kind: 'knowledge', kbId: 'PHY-MECH-0013', dueDate: '2000-01-01', intervalIdx: 0 });
  assert.equal(c.Mastery.learningState('physics', 'PHY-MECH-0013'), '待复习');
  assert.equal(c.Mastery.byKnowledge('physics', 'PHY-MECH-0013').tier, 'none'); // 复习队列不产生客观证据
});

test('B2 提示/句意隔离：S.attempts 带 hint_used 或 help_level 1/2 排除在首次独立掌握度之外', () => {
  const c = runtime();
  const atts = c.Store.get().attempts;
  atts.push(
    { questionId: 'Q-HINT-1', knowledgeId: 'PHY-MECH-0013', subject: 'physics', correct: true, hint_used: true, at: '2026-11-10T08:00:00Z' },
    { questionId: 'Q-HINT-2', knowledgeId: 'PHY-MECH-0013', subject: 'physics', correct: true, help_level: 1, at: '2026-11-10T08:05:00Z' },
    { questionId: 'Q-HINT-3', knowledgeId: 'PHY-MECH-0013', subject: 'physics', correct: true, help_level: 2, at: '2026-11-10T08:10:00Z' },
    { questionId: 'Q-HINT-4', knowledgeId: 'PHY-MECH-0013', subject: 'physics', correct: true, usedHint: true, at: '2026-11-10T08:15:00Z' }
  );
  assert.equal(c.Mastery.byKnowledge('physics', 'PHY-MECH-0013').samples, 0);
  assert.equal(c.Mastery.byKnowledge('physics', 'PHY-MECH-0013').tier, 'none');
  // 同一题看过提示后，后续无提示重做（无论是 attempts 还是独立检测）也不得冒充首次独立证据
  atts.push({ questionId: 'Q-HINT-1', knowledgeId: 'PHY-MECH-0013', subject: 'physics', correct: true, hint_used: false, help_level: 0, at: '2026-11-11T08:00:00Z' });
  checkAttempt(c, 'C-AFTER-HINT', 'PHY-MECH-0013', [['Q-HINT-2', true]]);
  c.Store.get().physicsChecks.attempts['C-AFTER-HINT'].startedAt = '2026-11-12T08:00:00Z';
  c.Store.get().physicsChecks.attempts['C-AFTER-HINT'].submittedAt = '2026-11-12T08:05:00Z';
  assert.equal(c.Mastery.byKnowledge('physics', 'PHY-MECH-0013').samples, 0);
});

test('B2 向后兼容：旧 S.attempts 无 hint_used/help_level 字段与 help_level=0 均保持计入首次独立证据', () => {
  const c = runtime();
  const atts = c.Store.get().attempts;
  atts.push(
    { questionId: 'Q-LEGACY-1', knowledgeId: 'PHY-MECH-0013', subject: 'physics', correct: true, at: '2026-11-09T08:00:00Z' },
    { questionId: 'Q-CLEAN-2', knowledgeId: 'PHY-MECH-0013', subject: 'physics', correct: false, hint_used: false, help_level: 0, at: '2026-11-09T09:00:00Z' }
  );
  const ev = c.Mastery.byKnowledge('physics', 'PHY-MECH-0013');
  assert.equal(ev.samples, 2);
  assert.equal(ev.correct, 1);
  assert.equal(ev.accuracy, 50);
  assert.equal(ev.tier, 'evidence');
});

const failed = results.filter(r => !r.passed);
console.log(`\n[mastery-map] ${results.length - failed.length}/${results.length} 通过`);
if (failed.length) process.exit(1);