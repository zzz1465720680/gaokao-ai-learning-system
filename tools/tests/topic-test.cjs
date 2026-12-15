/* P2.5 任务 7d 验收：专题综合测 + 限时模拟 + 真题练习（docs/25 §7d）。
 * 组卷覆盖率 / ≥2 不变量与缺口如实 / 判分结算 / 错题入队 / 首次独立证据 /
 * 限时配置驱动 / 跳过曝光 / SCHEMA4 无损迁移与导入保护 / UI 接线。
 * 运行：node tools/tests/topic-test.cjs */
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const { makeRuntime, root, runScriptCached } = require('./runtime.cjs');
const results = [];
const FILES = ['data/physics', 'data/math', 'data/chemistry', 'data/biology', 'data/subjectConnections',
  'data/unifiedLessons', 'core/subjects', 'data/questionBank5', 'core/qbank5', 'data/importedPapers', 'core/papers',
  'data/physicsChecks', 'core/learning_checks', 'core/remediation', 'core/study_flow', 'core/wrongbook', 'core/mastery', 'core/topic_test'];
function runtime() {
  const c = makeRuntime().ctx; c.URL = URL;
  for (const name of FILES) runScriptCached(c, 'js/' + name + '.js');
  return c;
}
function test(name, run) { try { run(); results.push({ name, passed: true }); console.log('PASS', name); } catch (e) { results.push({ name, passed: false, error: e.stack }); console.error('FAIL', name, e.stack); } }
function rightValue(q) { return q.type === 'mcq' ? q.answer : q.answer; }
function wrongValue(q) { return q.type === 'mcq' ? (q.option_ids.find(x => x !== q.answer) || 'A') : '错误答案'; }

test('组卷：来源优先级①课程必做，覆盖率与题量如实', () => {
  const c = runtime();
  const a = c.TopicTest.assemble('physics', 'BASE', { mode: 'topic', count: 10 });
  assert.equal(a.ok, true);
  assert.ok(a.questions.length <= 10 && a.questions.length > 0);
  a.questions.forEach(q => { assert.ok(q.knowledge_id, '每题绑定知识点'); assert.ok(q.type === 'mcq' || q.type === 'fill'); });
  assert.equal(a.coverage.total, 5); assert.equal(a.coverage.covered, 5);
  assert.equal(a.coverage.ratio, 1); assert.equal(a.coverage.met, true);
  assert.ok(a.sources.lesson > 0, '课程 question_index 优先');
  assert.equal(a.questions[0].sourceKind, 'lesson');
  // 题号不重复
  const ids = a.questions.map(q => q.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('≥2 不变量：缺口如实显示，不拿无关题凑数', () => {
  const c = runtime();
  const real = c.Subjects.chapters('physics');
  const fake = { id: 'FAKE', title: '合成缺口专题', sections: [{ title: 's', lessonIds: ['PHY-BASE-0001', 'PHY-NOEXIST-9999'] }] };
  c.Subjects.chapters = function (sid) { return sid === 'physics' ? [fake].concat(real) : real; };
  const a = c.TopicTest.assemble('physics', 'FAKE', { mode: 'topic', count: 10 });
  assert.equal(a.ok, true);
  assert.ok(a.gaps.some(g => g.kid === 'PHY-NOEXIST-9999' && g.reason), '不存在知识点报缺口');
  assert.ok(!a.questions.some(q => q.knowledge_id === 'PHY-NOEXIST-9999'), '不拿无关题凑数');
  // 每个入选知识点在课程题库确有第二道不同题（补习换题可行）
  a.questions.forEach(q => assert.ok(c.TopicTest.variantReady('physics', q.knowledge_id, q), q.knowledge_id + ' 缺变式'));
  // 大专题覆盖率不足时如实显示（MECH 知识点远多于题量上限）
  const mech = c.TopicTest.assemble('physics', 'MECH', { mode: 'topic', count: 8 });
  assert.ok(mech.coverage.total > mech.coverage.covered);
  assert.equal(mech.coverage.met, false);
  assert.equal(mech.coverage.ratio, Math.round(mech.coverage.covered / mech.coverage.total * 100) / 100);
});

test('即时判分：客观首答写入 attempts[]，掌握度地图按 7c 口径计入', () => {
  const c = runtime();
  const st = c.TopicTest.start('physics', 'BASE', { mode: 'topic', count: 10 });
  assert.equal(st.ok, true);
  const run = st.run, q0 = run.questions[0], q1 = run.questions[1];
  const r0 = c.TopicTest.answer(run.id, q0.id, rightValue(q0));
  assert.equal(r0.ok, true); assert.equal(r0.response.correct, true); assert.equal(r0.response.independent, true);
  const rows = c.Store.get().attempts.filter(a => a.questionId === q0.id);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].knowledgeId, q0.knowledge_id); assert.equal(rows[0].question_id, q0.id); // 新旧键双写
  const r1 = c.TopicTest.answer(run.id, q1.id, rightValue(q1));
  assert.equal(r1.response.correct, true);
  const ev = c.Mastery.byKnowledge('physics', q0.knowledge_id);
  assert.ok(ev.samples >= 1);
  // 已作答的题不会被自己的开卷曝光否掉（mastery 曝光扩展口径）
  assert.equal(c.Mastery.byKnowledge('physics', q1.knowledge_id).samples >= 1, true);
  // 重复提交同一题不再产生第二条证据
  c.TopicTest.answer(run.id, q0.id, rightValue(q0));
  assert.equal(c.Store.get().attempts.filter(a => a.questionId === q0.id).length, 1);
});

test('错题入队：答错进补习，统一错题本按原题 ID 合并 auto+remediation', () => {
  const c = runtime();
  const st = c.TopicTest.start('physics', 'BASE', { mode: 'topic', count: 10 });
  const run = st.run, q = run.questions[1];
  const r = c.TopicTest.answer(run.id, q.id, wrongValue(q));
  assert.equal(r.response.correct, false);
  const remedyId = 'topic:' + run.id + ':' + q.id;
  assert.ok(c.Remediation.state()[remedyId], '错题进补习');
  assert.equal(c.Remediation.state()[remedyId].knowledge_id, q.knowledge_id);
  const entry = c.Wrongbook.collect().find(e => e.questionId === q.id);
  assert.ok(entry, '错题本有该题');
  assert.equal(JSON.stringify(entry.sources.slice().sort()), JSON.stringify(['auto', 'remediation']));
  assert.equal(c.Wrongbook.collect().filter(e => e.questionId === q.id).length, 1, '同题不重复计数');
});

test('首次独立口径：曝光后作答不算首答，组卷优先未曝光题', () => {
  const c = runtime();
  const a = c.TopicTest.assemble('physics', 'BASE', { mode: 'topic', count: 10 });
  const q0 = a.questions[0], q1 = a.questions[1];
  // 开卷前曝光 q0 → 仍有新鲜替代题时组卷主动避开
  const ctx = c.SubjectLearning.get('physics').context(q0.knowledge_id);
  ctx.exposures = {}; ctx.exposures[q0.id] = '2026-11-01T08:00:00Z';
  assert.equal(c.TopicTest.priorExposure(q0), true);
  const st = c.TopicTest.start('physics', 'BASE', { mode: 'topic', count: 10 });
  const run = st.run;
  assert.ok(!run.questions.some(q => q.id === q0.id), '有新鲜替代题时不选已曝光题');
  // 开卷时新鲜、作答前被别处曝光 → 作答重查 priorExposure，不算独立首答
  const target = run.questions[0];
  assert.equal(run.fresh[target.id], true);
  const ctx2 = c.SubjectLearning.get('physics').context(target.knowledge_id);
  ctx2.exposures = ctx2.exposures || {}; ctx2.exposures[target.id] = new Date(Date.now() - 60000).toISOString();
  const r = c.TopicTest.answer(run.id, target.id, rightValue(target));
  assert.equal(r.response.independent, false);
  assert.equal(c.Mastery.byKnowledge('physics', target.knowledge_id).samples, 0);
  // 此前已有 attempts 首答 → priorExposure 命中，证据不重复计数（仅原首答 1 条）
  c.Store.get().attempts.push({ questionId: q1.id, knowledgeId: q1.knowledge_id, subject: 'physics', correct: true, at: '2026-11-02T08:00:00Z' });
  assert.equal(c.TopicTest.priorExposure(q1), true);
  assert.equal(c.Mastery.byKnowledge('physics', q1.knowledge_id).samples, 1);
});

test('限时模拟：交卷统一判分，跳过不计分不计证据不进补习', () => {
  const c = runtime();
  const st = c.TopicTest.start('physics', 'BASE', { mode: 'mock', count: 8, minutes: 30 });
  assert.equal(st.ok, true);
  const run = st.run;
  assert.equal(run.minutes, 30); assert.ok(run.deadline, '配置驱动倒计时');
  assert.ok(c.TopicTest.remainingMs(run) > 0);
  const q0 = run.questions[0], q1 = run.questions[1];
  c.TopicTest.draft(run.id, q0.id, rightValue(q0));
  c.TopicTest.draft(run.id, q1.id, wrongValue(q1));
  c.TopicTest.mark(run.id, q1.id);
  assert.equal(run.marked[q1.id], true);
  const sub = c.TopicTest.submit(run.id);
  assert.equal(sub.ok, true);
  const sum = c.TopicTest.summary(sub.run);
  assert.equal(sum.graded, 2); assert.equal(sum.correct, 1); assert.equal(sum.wrong, 1);
  assert.equal(sum.skipped, run.questions.length - 2);
  // 答对与答错都是独立客观作答，均计入证据样本（正确率另算）；跳过不计
  assert.equal(sum.evidence, 2);
  assert.equal(sub.run.responses[q1.id].independent, true);
  assert.ok(c.Remediation.state()['topic:' + run.id + ':' + q1.id], '答错进补习');
  const skipped = run.questions[2];
  assert.equal(sub.run.responses[skipped.id].correct, null);
  assert.ok(!c.Remediation.state()['topic:' + run.id + ':' + skipped.id], '跳过不进补习');
  assert.equal(c.Store.get().attempts.filter(a => a.questionId === skipped.id).length, 0, '跳过不产生证据');
  assert.equal(c.TopicTest.remainingMs(sub.run), 0);
  assert.equal(sub.run.autoSubmitted, false);
});

test('限时模拟：到时自动交卷标记与剩余时间归零', () => {
  const c = runtime();
  const st = c.TopicTest.start('physics', 'BASE', { mode: 'mock', count: 8, minutes: 5 });
  const run = st.run;
  run.deadline = new Date(Date.now() - 1000).toISOString(); // 模拟时间到
  assert.equal(c.TopicTest.remainingMs(run), 0);
  const sub = c.TopicTest.submit(run.id, { auto: true });
  assert.equal(sub.ok, true); assert.equal(sub.run.autoSubmitted, true);
  assert.ok(sub.run.submittedAt);
  // 已结算不能再交卷 / 作答
  assert.equal(c.TopicTest.submit(run.id).already, true);
  assert.equal(c.TopicTest.answer(run.id, run.questions[0].id, 'A').ok, false);
});

test('配置驱动：settings.topicTest 覆盖默认，越界钳制，不硬编码政策数字', () => {
  const c = runtime();
  const d = c.TopicTest.config();
  assert.equal(d.count, 10); assert.equal(d.mockMinutes, 45); // 本地练习默认值
  const sv = c.TopicTest.saveConfig({ count: 9, mockMinutes: 30, mockCount: 10, coverageTarget: 0.9 });
  assert.equal(sv.ok, true);
  const cfg = c.TopicTest.config();
  assert.equal(cfg.count, 9); assert.equal(cfg.mockMinutes, 30); assert.equal(cfg.mockCount, 10); assert.equal(cfg.coverageTarget, 0.9);
  assert.equal(c.Store.get().settings.topicTest.count, 9);
  const a = c.TopicTest.assemble('physics', 'BASE', { mode: 'topic' });
  assert.equal(a.questions.length, 9, '默认题量随配置');
  const m = c.TopicTest.start('physics', 'BASE', { mode: 'mock' });
  assert.equal(m.run.minutes, 30, '默认时长随配置');
  c.TopicTest.saveConfig({ count: 99, mockMinutes: 9999 });
  assert.equal(c.TopicTest.config().count, 12, '越界钳制到 8–12');
  assert.equal(c.TopicTest.config().mockMinutes, 180);
});

test('真题练习：只取储备库客观题，真题/原创标签如实', () => {
  const c = runtime();
  const a = c.TopicTest.assemble('physics', 'BASE', { mode: 'real' });
  assert.equal(a.ok, true);
  assert.ok(a.questions.every(q => q.sourceKind === 'qbank5'));
  assert.ok(a.questions.every(q => q.type === 'mcq' || q.type === 'fill'));
  a.questions.forEach(q => {
    const raw = c.QBank5.all().find(x => x.id === q.id);
    assert.equal(q.origin, raw.origin === 'sourced' ? 'sourced' : 'original');
    assert.equal(c.QBank5.originOf(raw), q.origin === 'sourced' ? '真题' : '原创');
  });
  // 单知识点范围
  const kid = a.questions[0].knowledge_id;
  const one = c.TopicTest.assemble('physics', 'BASE', { mode: 'real', kid: kid });
  assert.ok(one.ok && one.questions.every(q => q.knowledge_id === kid));
  assert.equal(one.coverage.total, 1);
});

test('跳过题保留开卷曝光：后续别处作答不再算首次独立证据', () => {
  const c = runtime();
  const st = c.TopicTest.start('physics', 'BASE', { mode: 'mock', count: 8, minutes: 30 });
  const run = st.run;
  c.TopicTest.submit(run.id); // 全部跳过
  const q0 = run.questions[0];
  // 之后在统一 attempts 里作答同题（模拟别处首答）→ 应被开卷曝光否掉
  c.Store.get().attempts.push({ questionId: q0.id, knowledgeId: q0.knowledge_id, subject: 'physics', correct: true, at: new Date(Date.now() + 60000).toISOString() });
  assert.equal(c.Mastery.byKnowledge('physics', q0.knowledge_id).samples, 0);
  const recs = c.TopicTest.exposureRecords();
  assert.ok(recs.some(r => r.exposures[q0.id]), '跳过题曝光被收集');
});

test('SCHEMA4 无损迁移：旧存档补齐 topicTests，进度与作答保留', () => {
  const c = runtime();
  const old = {
    schema: 4, meta: { createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z' },
    settings: { dailyMinutes: 360, studentName: '迁移测试' },
    progress: { english: {}, math: {}, physics: { 'PHY-BASE-0001': { id: 'PHY-BASE-0001', status: 'completed', round: 1, completedAt: '2026-11-01T00:00:00Z' } }, chemistry: {}, biology: {} },
    attempts: [{ questionId: 'Q-OLD', knowledgeId: 'PHY-BASE-0001', subject: 'physics', correct: true, at: '2026-11-01T00:00:00Z' }],
    reviews: [], wrongQuestions: [], reviewQueue: [], lessons: {},
    topicTests: [] // 损坏值：应自愈
  };
  c.localStorage.setItem('gkEnAiSystem.v1', JSON.stringify(old));
  const s = c.Store.load();
  assert.equal(s.schema, 4, 'SCHEMA 保持 4（不触发旧版清空授权）');
  assert.equal(s.attempts.length, 1); assert.equal(s.attempts[0].questionId, 'Q-OLD');
  assert.equal(s.settings.studentName, '迁移测试');
  assert.ok(s.progress.physics['PHY-BASE-0001'], '进度保留');
  assert.ok(s.topicTests && typeof s.topicTests === 'object' && !Array.isArray(s.topicTests));
  assert.deepEqual(Object.keys(s.topicTests.attempts), []);
  // 缺失容器（无 topicTests 键）也补齐
  const c2 = runtime();
  const old2 = JSON.parse(JSON.stringify(old)); delete old2.topicTests;
  c2.localStorage.setItem('gkEnAiSystem.v1', JSON.stringify(old2));
  const s2 = c2.Store.load();
  assert.ok(s2.topicTests && s2.topicTests.attempts);
  assert.equal(s2.attempts.length, 1);
});

test('导入保护：topicTests.attempts 原子合并，冲突 keep-local 保留本机', () => {
  const c = runtime();
  const st = c.TopicTest.start('physics', 'BASE', { mode: 'topic', count: 8 });
  const localRun = st.run;
  const incoming = c.Store.defaultState();
  incoming.topicTests.attempts[localRun.id] = Object.assign({}, JSON.parse(JSON.stringify(localRun)), { title: '外来篡改标题' });
  incoming.topicTests.attempts['TOPIC-other'] = { id: 'TOPIC-other', kind: 'topic', subject: 'physics', chapterId: 'BASE', startedAt: '2026-11-10T00:00:00Z', submittedAt: '', questions: [], drafts: {}, responses: {}, marked: {}, fresh: {} };
  const text = JSON.stringify({ _schema: 4, payload: incoming });
  const preview = c.Store.previewImport(text, 'merge');
  assert.ok(preview.conflicts.some(x => x.indexOf('.topicTests.attempts.' + localRun.id) === 0), '同 ID 冲突记入 conflicts');
  c.Store.importJSON(text, 'merge', 'keep-local');
  assert.equal(c.TopicTest.get(localRun.id).title, localRun.title, '本机记录保留');
  assert.ok(c.TopicTest.get('TOPIC-other'), '外来新记录并入');
});

test('UI 接线：脚本顺序、页面一次定义、路由与样式登记', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const iTT = html.indexOf('js/core/topic_test.js');
  const iMastery = html.indexOf('js/core/mastery.js');
  const iPage = html.indexOf('js/ui/pages-topic-test.js');
  const iNav = html.indexOf('js/ui/pages-navigation.js');
  const iApp = html.indexOf('js/ui/app.js');
  assert.ok(iTT > iMastery, 'topic_test 在 mastery 之后加载');
  assert.ok(iPage > iNav && iPage < iApp, '页面在 navigation 之后、app 之前');
  const pageSrc = fs.readFileSync(path.join(root, 'js/ui/pages-topic-test.js'), 'utf8');
  assert.equal((pageSrc.match(/Pages\.topicTest\s*=/g) || []).length, 1, '页面一次定义');
  for (const f of fs.readdirSync(path.join(root, 'js/ui'))) {
    if (f === 'pages-topic-test.js' || !f.endsWith('.js')) continue;
    const src = fs.readFileSync(path.join(root, 'js/ui', f), 'utf8');
    assert.ok(!/Pages\.topicTest\s*=/.test(src), f + ' 不得覆盖式定义 topicTest');
  }
  const appSrc = fs.readFileSync(path.join(root, 'js/ui/app.js'), 'utf8');
  assert.ok(/topicTest:\s*\['topicTest'\]/.test(appSrc), 'entryKeys 登记');
  assert.ok(/topicTest:\s*'courses'/.test(appSrc), '导航高亮映射');
  const css = fs.readFileSync(path.join(root, 'css/subjects.css'), 'utf8');
  assert.ok(css.includes('.topic-navigator') && css.includes('.topic-countdown'), '样式登记');
  const nav = fs.readFileSync(path.join(root, 'js/ui/pages-navigation-courses.js'), 'utf8');
  assert.ok(nav.includes('chapter-test-entry') && nav.includes('TopicTestUI.open'), '专题目录入口');
  const papers = fs.readFileSync(path.join(root, 'js/ui/pages-papers.js'), 'utf8');
  assert.ok(papers.includes('TopicTestUI.open'), '试卷库入口');
});

const failed = results.filter(r => !r.passed);
console.log(`\n[topic-test] ${results.length - failed.length}/${results.length} 通过`);
if (failed.length) process.exit(1);
