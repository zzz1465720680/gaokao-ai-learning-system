/* P2.5 任务 7b 验收：统一错题本三源聚合（docs/25 §7b）。
 * 自动错题 + 补习中 + 手动收录去重聚合；手动保留；语文隔离；间隔规则委托 Engine。
 * 运行：node tools/tests/wrongbook-unified.cjs */
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const { makeRuntime, root } = require('./runtime.cjs');
const results = [];
function runtime() {
  const c = makeRuntime().ctx; c.URL = URL;
  for (const name of ['data/physics', 'data/math', 'data/chemistry', 'data/biology', 'data/subjectConnections',
    'core/subjects', 'data/importedPapers', 'core/papers', 'data/physicsChecks', 'core/learning_checks',
    'core/remediation', 'core/study_flow', 'core/wrongbook'])
    vm.runInContext(fs.readFileSync(path.join(root, 'js', name + '.js'), 'utf8'), c, { filename: name });
  return c;
}
function test(name, run) { try { run(); results.push({ name, passed: true }); console.log('PASS', name); } catch (e) { results.push({ name, passed: false, error: e.stack }); console.error('FAIL', name, e.stack); } }

test('三源聚合：自动错题 + 补习中 + 手动收录，计数正确', () => {
  const c = runtime(); const S = c.Store.get();
  S.attempts.push({ questionId: 'Q-WB-1', knowledgeId: 'PHY-MECH-0013', subject: 'physics', answer: 'A', correct: false, at: '2026-11-10T10:00:00Z' });
  S.question_attempts.push({ question_id: 'ENG-WB-1', snapshot: { id: 'ENG-WB-1', knowledge_id: 'GRAM-0001' }, correct: false, at: '2026-11-11T10:00:00Z', hint_used: false });
  S.wrongQuestions.push({ id: 'W-MANUAL-1', kbId: 'GRAM-0002', date: '2026-11-09', questionText: '手动错题文本', module: 'A' });
  c.Remediation.ensure('Q-RM-1', 'physics', { id: 'Q-RM-1', knowledge_id: 'PHY-MECH-0012', stem: '补习中的题' }, { type: 'lesson' });
  const counts = c.Wrongbook.counts();
  assert.equal(counts.total, 4);
  assert.equal(counts.auto, 2);
  assert.equal(counts.remediation, 1);
  assert.equal(counts.manual, 1);
});

test('同题跨源去重：补习题又被自动作答命中，合并来源不重复计数', () => {
  const c = runtime(); const S = c.Store.get();
  c.Remediation.ensure('Q-RM-1', 'physics', { id: 'Q-RM-1', knowledge_id: 'PHY-MECH-0012', stem: '补习中的题' }, { type: 'lesson' });
  S.attempts.push({ questionId: 'Q-RM-1', knowledgeId: 'PHY-MECH-0012', subject: 'physics', correct: false, at: '2026-11-12T10:00:00Z' });
  const list = c.Wrongbook.collect();
  assert.equal(list.length, 1);
  assert.equal(JSON.stringify(list[0].sources.slice().sort()), JSON.stringify(['auto', 'remediation']));
  assert.equal(c.Wrongbook.counts().total, 1);
});

test('筛选与排序：学科/来源过滤，最近错误优先', () => {
  const c = runtime(); const S = c.Store.get();
  S.attempts.push({ questionId: 'Q-A', knowledgeId: 'PHY-MECH-0013', subject: 'physics', correct: false, at: '2026-11-10T10:00:00Z' });
  S.attempts.push({ questionId: 'Q-B', knowledgeId: 'MATH-LOGIC-0001', subject: 'math', correct: false, at: '2026-11-11T10:00:00Z' });
  S.wrongQuestions.push({ id: 'W-1', kbId: 'GRAM-0002', date: '2026-11-09', questionText: '手动', module: 'A' });
  assert.equal(c.Wrongbook.filter({ subject: 'physics' }).length, 1);
  assert.equal(c.Wrongbook.filter({ source: 'manual' }).length, 1);
  const list = c.Wrongbook.collect();
  assert.equal(list[0].questionId, 'Q-B'); // 11-11 最近
  assert.equal(list[list.length - 1].questionId, 'W-1'); // 11-09 最旧
});

test('手动条目完整保留，语文训练永不入视图（B1）', () => {
  const c = runtime(); const S = c.Store.get();
  S.wrongQuestions.push({ id: 'W-KEEP', kbId: 'GRAM-0002', date: '2026-11-09', questionText: '保留我', reason: '粗心', module: 'A' });
  S.chineseWorkbench = { version: 1, drafts: { slice1: { v1: '语文作文草稿' } }, sessions: {}, documents: {}, essays: {} };
  S.attempts.push({ questionId: 'Q-CN', knowledgeId: 'CHINESE-001', subject: 'chinese', correct: false, at: '2026-11-12T10:00:00Z' });
  const list = c.Wrongbook.collect();
  const manual = list.find(e => e.questionId === 'W-KEEP');
  assert.ok(manual && manual.manual.questionText === '保留我' && manual.manual.reason === '粗心');
  // 语文容器不被读取：视图里不出现语文草稿内容；chinese 不是五科注册学科，UI 不展示
  assert.ok(!list.some(e => e.stem && String(e.stem).includes('语文作文草稿')));
  assert.ok(c.Subjects.enabled().indexOf('chinese') < 0);
});

test('间隔复习委托 Engine 现有规则，不发明第二套算法', () => {
  const c = runtime();
  assert.equal(JSON.stringify(c.Wrongbook.intervals()), JSON.stringify([0, 1, 3, 7, 14, 30, 60]));
  assert.equal(JSON.stringify(c.Wrongbook.intervals()), JSON.stringify(c.COURSE.reviewIntervals));
  assert.ok(Array.isArray(c.Wrongbook.dueReviews()));
});

const failed = results.filter(r => !r.passed);
console.log(`\n[wrongbook-unified] ${results.length - failed.length}/${results.length} 通过`);
if (failed.length) process.exit(1);