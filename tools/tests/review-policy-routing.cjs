'use strict';
/**
 * tools/tests/review-policy-routing.cjs
 * 专项回归：模块 1（间隔退避 + 防死循环熔断 + 2B 解耦 + 时长校准 + 幂等迁移）
 *        + 模块 2（跨考点错题归属分流 + B 课三态接盘 + 多题撤销竞态 + B2/错题本主考点归位）
 * 严格串行运行：node tools/tests/review-policy-routing.cjs
 */
const assert = require('node:assert/strict');
const { makeRuntime, runScriptCached } = require('./runtime.cjs');

function createEnv() {
  const { ctx } = makeRuntime();
  [
    'js/core/review_policy.js',
    'js/data/physics.js',
    'js/data/math.js',
    'js/data/chemistry.js',
    'js/data/biology.js',
    'js/data/chinese.js',
    'js/data/subjectConnections.js',
    'js/data/unifiedLessons.js',
    'js/core/subjects.js',
    'js/core/review_selector.js',
    'js/data/questionBank5.js',
    'js/core/qbank5.js',
    'js/core/papers.js',
    'js/data/physicsChecks.js',
    'js/core/learning_checks.js',
    'js/core/remediation.js',
    'js/core/study_flow.js',
    'js/core/wrongbook.js',
    'js/core/mastery.js'
  ].forEach((f) => runScriptCached(ctx, f));
  ctx.Store.resetAll();
  return ctx;
}

const tests = [];
function test(name, fn) { tests.push({ name, fn }); }

test('1. S0–S4 间隔退避矩阵与向后兼容契约', () => {
  const ctx = createEnv();
  const RP = ctx.ReviewPolicy;
  assert.ok(RP, 'ReviewPolicy 必须已加载');
  // S0 干净全对 + cleanStreak 保护
  assert.equal(RP.nextReviewInterval(1, false, true), 2);
  assert.equal(RP.nextReviewInterval(2, false, true), 5);
  assert.equal(RP.nextReviewInterval(3, false, true), 12);
  assert.equal(RP.nextReviewInterval(8, false, true, { cleanStreak: 1 }), 5);
  assert.equal(RP.nextReviewInterval(8, false, true, { cleanStreak: 2 }), 12);
  // S1 仅看提示答对：R1 +1 天，R2+ 退避 +2/+3 天
  assert.equal(RP.nextReviewInterval(1, false, true, { hasHintedCorrect: true }), 1);
  assert.equal(RP.nextReviewInterval(2, false, true, { hasHintedCorrect: true, prevCleanStreak: 0 }), 2);
  assert.equal(RP.nextReviewInterval(3, false, true, { hasHintedCorrect: true, prevCleanStreak: 1 }), 3);
  // S2 仅 2B 回炉错、新题全对 → +3 天
  assert.equal(RP.nextReviewInterval(3, true, true, { retryOnlyWrong: true }), 3);
  // S3 新实战题有错：failStreak=1 → +1 天，failStreak=2 → +2 天
  assert.equal(RP.nextReviewInterval(1, true, true, { failStreak: 1 }), 1);
  assert.equal(RP.nextReviewInterval(2, true, true, { failStreak: 2 }), 2);
  // S4 连续 3 轮未全对 → 熔断冷却 5 天；连续二次熔断 → 7 天
  assert.equal(RP.nextReviewInterval(3, true, true, { failStreak: 3 }), 5);
  assert.equal(RP.nextReviewInterval(6, true, true, { failStreak: 3, circuitBreaker: true, repeatCooldown: true }), 7);
  // 旧课保持原间隔
  assert.equal(RP.nextReviewInterval(1, false, false), 1);
  assert.equal(RP.nextReviewInterval(2, false, false), 3);
  assert.equal(RP.nextReviewInterval(3, true, false, { failStreak: 3 }), 1);
});

test('2. 单题连续 2 轮答错自动熔断退役（且后续答对清零）', () => {
  const ctx = createEnv();
  const RP = ctx.ReviewPolicy;
  const fakeCtx = {
    round: 3,
    history: [
      { round: 1, completedAt: '2026-12-01T10:00:00Z', responses: { 'Q-STUB': { correct: false }, 'Q-OK': { correct: false } } },
      { round: 2, completedAt: '2026-12-02T10:00:00Z', responses: { 'Q-STUB': { correct: false }, 'Q-OK': { correct: true } } }
    ],
    responses: {}
  };
  assert.equal(RP.isRetiredQuestion('math', 'MATH-LOGIC-0002', fakeCtx, 'Q-STUB'), true);
  assert.equal(RP.isRetiredQuestion('math', 'MATH-LOGIC-0002', fakeCtx, 'Q-OK'), false);
});

test('3. 五科连续 3 轮新题答错触发 5 天熔断冷却，回归轮清空 2B 且锁死 core', () => {
  const ctx = createEnv();
  const math = ctx.SubjectLearning.get('math');
  const kid = 'MATH-LOGIC-0002';
  const c = math.context(kid);
  // 构造 R1、R2 已完成且均有新题答错
  c.history = [
    {
      round: 1,
      completedAt: '2026-12-08T10:00:00Z',
      dueDate: '2026-12-09',
      responses: { 'MATH-LOGIC-0002-P01': { correct: false, review: 'again', snapshot: { id: 'MATH-LOGIC-0002-P01', knowledge_id: kid } } }
    },
    {
      round: 2,
      completedAt: '2026-12-09T10:00:00Z',
      dueDate: '2026-12-11',
      reviewQuestions: [{ id: 'MATH-LOGIC-0002-P02', knowledge_id: kid, reviewSource: 'retest' }],
      responses: { 'MATH-LOGIC-0002-P02': { correct: false, review: 'again', snapshot: { id: 'MATH-LOGIC-0002-P02', knowledge_id: kid, reviewSource: 'retest' } } }
    }
  ];
  c.round = 3;
  const realP06 = ctx.Subjects.newQuestionById('MATH-LOGIC-0002-P06');
  assert.ok(realP06 && realP06.type === 'mcq', '应能读取真实核心选择题 MATH-LOGIC-0002-P06');
  c.reviewQuestions = [Object.assign({}, realP06, { reviewSource: 'retest' })];
  const wrongAns = (realP06.answer_id || realP06.answer) === 'A' ? 'B' : 'A';
  const sub = math.submit(kid, 'MATH-LOGIC-0002-P06', wrongAns, 3);
  assert.equal(sub.ok, true);
  const doneRes = math.conceptReview(kid, 'again', 3);
  assert.equal(doneRes.ok, true);
  const after = math.context(kid);
  assert.equal(after.dueDate, math.dayKey(5), '连续第 3 轮未全对应触发 5 天熔断冷却');
  assert.ok(after.cooldownMeta && after.cooldownMeta.reason === 'consolidate-circuit-breaker');
  assert.equal(after.conceptReview.value, 'understood', '熔断冷却结课不再标为 again 强占巩固位');

  // 开启第 4 轮（冷却回归轮）：必须是 cooldown-reset，0 道 wrong-retry
  const retryRes = math.retry(kid, 3);
  assert.equal(retryRes.ok, true);
  const r4 = math.context(kid);
  const prof = ctx.ReviewPolicy.getReviewRoundProfile('math', kid, r4);
  assert.equal(prof.mode, 'cooldown-reset');
  assert.equal(prof.allowRetry, false);
  assert.equal(prof.lockCore, true);
  assert.equal((r4.reviewQuestions || []).some((q) => q && q.reviewSource === 'wrong-retry'), false, '冷却回归轮必须清空 2B 历史错题');
});

test('4. 跨考点错题归属分流：A 课零惩罚、B 课已结课温和拉近与消费、B2 证据归 B 课', () => {
  const ctx = createEnv();
  const math = ctx.SubjectLearning.get('math');
  const kidA = 'MATH-LOGIC-0002';
  const kidB = 'MATH-LOGIC-0004';
  const qCross = ctx.QUESTION_BANK5 && ctx.QUESTION_BANK5.by_id && ctx.QUESTION_BANK5.by_id['MOCK-FJQMATH-2025-03'];
  assert.ok(qCross && qCross.knowledge_id === kidB, 'MOCK-FJQMATH-2025-03 主考点应为 MATH-LOGIC-0004');

  // 预设 B 课已结课，原 dueDate 在 20 天后
  const ctxB = math.context(kidB);
  ctxB.completedAt = '2026-12-01T10:00:00Z';
  const origDueB = math.dayKey(20);
  ctxB.dueDate = origDueB;

  // 预设 A 课进入第 2 轮：1 道本课新题（答对）+ 1 道归属 B 课的跨考点题（答错）
  const ctxA = math.context(kidA);
  ctxA.history = [{ round: 1, completedAt: '2026-12-05T10:00:00Z', responses: { 'MATH-LOGIC-0002-P01': { correct: true } } }];
  ctxA.round = 2;
  const realP02 = ctx.Subjects.newQuestionById('MATH-LOGIC-0002-P02');
  assert.ok(realP02 && realP02.type === 'mcq', '应能读取真实核心选择题 MATH-LOGIC-0002-P02');
  const ownQ = Object.assign({}, realP02, { reviewSource: 'retest' });
  const rightChoice = ownQ.answer_id || ownQ.answer;
  const projCross = Object.assign({}, ctx.Subjects.projectQBank5Question(qCross, 'math', ''), { option_ids: ['A', 'B', 'C', 'D'] });
  const wrongChoice = projCross.answer_id === 'A' ? 'B' : 'A';
  ctxA.reviewQuestions = [ownQ, projCross];

  assert.equal(math.submit(kidA, ownQ.id, rightChoice, 2).ok, true);
  assert.equal(math.submit(kidA, projCross.id, wrongChoice, 2).ok, true);
  assert.equal(math.conceptReview(kidA, 'understood', 2).ok, true);

  // 断言 A 课零惩罚：按第 2 轮干净全对推进 +5 天！
  const afterA = math.context(kidA);
  assert.equal(afterA.dueDate, math.dayKey(5), '仅错跨考点题时 A 课应正常推进 +5 天，绝不打回 +1 天');
  assert.ok(afterA.responses[projCross.id].routedOut && afterA.responses[projCross.id].routedOut.ownerKid === kidB);

  // 断言 B 课收到 incomingWrongs 并拉近至 +1 天，且存下 prevDueDate
  const afterB = math.context(kidB);
  assert.equal((afterB.incomingWrongs || []).length, 1);
  assert.equal(afterB.incomingWrongs[0].qid, projCross.id);
  assert.equal(afterB.dueDate, math.dayKey(1), '已结课 B 课 dueDate 应温和拉近至 +1 天');
  assert.equal(afterB.routedDueRestore.prevDueDate, origDueB);

  // 断言 attempts[] 与 Mastery 证据归属 B 课而非 A 课
  const crossAtt = ctx.Store.get().attempts.find((a) => (a.questionId || a.question_id) === projCross.id);
  assert.ok(crossAtt, 'attempts 必须记录首答');
  assert.equal(crossAtt.knowledgeId, kidB, 'attempts.knowledgeId 必须写入真实主考点 B 课');
  assert.equal(crossAtt.contextLessonId, kidA, 'attempts 保留 contextLessonId 溯源');

  // 断言 B 课开新轮消费 incomingWrongs 进入 2B，且不会留在 A 课 2B
  assert.equal(math.retry(kidB, 1).ok, true);
  const r2B = math.context(kidB);
  assert.ok((r2B.reviewQuestions || []).some((q) => q && q.id === projCross.id && q.reviewSource === 'wrong-retry'), 'B 课第 2 轮 2B 必须包含转入的跨考点错题');
  assert.equal((r2B.incomingWrongs || []).length, 0, '消费后 B 课 incomingWrongs 必须清空');
});

test('5. 未学 B 课暂存至 studyFlow.pendingIncomingWrongs（不建 context、不污染 progress、快照透出）', () => {
  const ctx = createEnv();
  const qMock = { id: 'CROSS-UNLEARNED-01', knowledge_id: 'GRAM-0205', subject: 'english', type: 'mcq', stem: 'if clause', options: ['a', 'b'], answer: 'A' };
  const routeRes = ctx.ReviewPolicy.routeCrossLessonWrong('english', 'GRAM-0004', qMock, 2);
  assert.equal(routeRes.routed, true);
  assert.equal(routeRes.targetState, 'unlearned');
  assert.equal(ctx.Store.get().contentLearning.contexts['K:GRAM-0205'], undefined, '严禁为未学英语课创建 context');
  ctx.Store.save(true);
  assert.equal(ctx.Store.get().progress.english['GRAM-0205'], undefined, '严禁污染 progress.english 为 in_progress');
  const pending = ctx.Store.get().studyFlow.pendingIncomingWrongs['english:GRAM-0205'];
  assert.ok(Array.isArray(pending) && pending.length === 1 && pending[0].qid === 'CROSS-UNLEARNED-01');
  const snap = ctx.Store.exportMobileSnapshot();
  assert.equal(snap.payload.studyFlow.pendingIncomingWrongs['english:GRAM-0205'][0].qid, 'CROSS-UNLEARNED-01', 'mobile_snapshot 必须透出 pendingIncomingWrongs');
});

test('6. 多题同日转入 B 课的 routedDueRestore 撤销竞态防误回滚', () => {
  const ctx = createEnv();
  const math = ctx.SubjectLearning.get('math');
  const kidB = 'MATH-LOGIC-0004';
  const ctxB = math.context(kidB);
  ctxB.completedAt = '2026-12-01T10:00:00Z';
  const origDue = math.dayKey(25);
  ctxB.dueDate = origDue;

  const q1 = { id: 'CROSS-Q1', knowledge_id: kidB, subject: 'math', type: 'mcq', stem: 'q1', options: ['a', 'b'], answer: 'A' };
  const q2 = { id: 'CROSS-Q2', knowledge_id: kidB, subject: 'math', type: 'mcq', stem: 'q2', options: ['a', 'b'], answer: 'A' };
  ctx.ReviewPolicy.routeCrossLessonWrong('math', 'MATH-LOGIC-0002', q1, 2);
  ctx.ReviewPolicy.routeCrossLessonWrong('math', 'MATH-LOGIC-0002', q2, 2);
  assert.equal(ctxB.dueDate, math.dayKey(1));
  assert.equal(ctxB.routedDueRestore.pulledByQids.length, 2);

  // 仅撤销 q1：仍有 q2，绝对不能回滚 dueDate
  ctx.ReviewPolicy.revokeCrossLessonWrong('math', 'MATH-LOGIC-0002', q1);
  assert.equal(ctxB.dueDate, math.dayKey(1), '仍有第 2 题未撤销时，dueDate 必须保持拉近');
  assert.equal(ctxB.routedDueRestore.pulledByQids.length, 1);

  // 再撤销 q2：全部清空，精准还原 origDue
  ctx.ReviewPolicy.revokeCrossLessonWrong('math', 'MATH-LOGIC-0002', q2);
  assert.equal(ctxB.dueDate, origDue, '全部拉近项撤销后必须还原原 prevDueDate');
  assert.equal(ctxB.routedDueRestore, undefined);
});

test('7. 英语端双端对称：retry 归档补齐 + isRegrade 改对重算 dueDate 与撤销转入', () => {
  const ctx = createEnv();
  const C = ctx.CourseContent;
  const kid = 'GRAM-0001';
  const c = C.context('K:' + kid);
  c.round = 2;
  c.history = [{ round: 1, completedAt: '2026-12-01T10:00:00Z', teaching: { selfCheck: 'understood', selfCheckedAt: '2026-12-01T10:00:00Z' }, responses: { 'GRAM-0001-P01': { correct: true } } }];
  const realEnP04 = ctx.Subjects.newQuestionById('GRAM-0001-P04');
  assert.ok(realEnP04 && realEnP04.type === 'fill', '应能读取真实英语核心填空题 GRAM-0001-P04');
  c.reviewQuestions = [Object.assign({}, realEnP04, { reviewSource: 'retest' })];

  // 先答错并结课 → dueDate = +1 天
  assert.equal(C.submit('K:' + kid, 'GRAM-0001-P04', 'wrong', { aiResult: { correct: false }, gradingSource: 'ai' }).ok, true);
  assert.equal(C.selfCheck('K:' + kid, 'uncertain', 2).ok, true);
  assert.equal(c.dueDate, ctx.Physics.dayKey(1));

  // AI 重评改判正确 → 自动重算 dueDate 至 +5 天，teaching.selfCheck 改 understood
  const reg = C.submit('K:' + kid, 'GRAM-0001-P04', String(realEnP04.answer || 'are'), { regrade: true, aiResult: { correct: true }, gradingSource: 'ai' });
  assert.equal(reg.ok, true);
  assert.equal(c.dueDate, ctx.Physics.dayKey(5), '英语已结课重评改对后必须重算 dueDate 为 +5 天');
  assert.equal(c.teaching.selfCheck, 'understood');

  // retry() 归档必须包含 dueDate
  c.cooldownMeta = { reason: 'consolidate-circuit-breaker', failStreak: 3, days: 5, cooledAt: '2026-12-11T00:00:00Z' };
  assert.equal(C.retry('K:' + kid).ok, true);
  const lastHist = c.history[c.history.length - 1];
  assert.equal(lastHist.dueDate, ctx.Physics.dayKey(5), '英语 retry() 必须归档 dueDate');
  assert.ok(lastHist.cooldownMeta && lastHist.cooldownMeta.failStreak === 3, '英语 retry() 必须归档 cooldownMeta');
  assert.equal(c.cooldownMeta, undefined, '新轮必须清空当前 cooldownMeta');
});

test('8. Mastery 与 Wrongbook 共享历史 attempts 主考点只读归位（零改写原记录）', () => {
  const ctx = createEnv();
  const s = ctx.Store.get();
  // 模拟历史上被旧代码错写成 MATH-LOGIC-0002 的跨考点作答
  s.attempts.push({
    questionId: 'MOCK-FJQMATH-2025-03',
    knowledgeId: 'MATH-LOGIC-0002',
    subject: 'math',
    correct: false,
    at: '2026-12-09T09:06:42.448Z'
  });
  const ev = ctx.Mastery.evidence();
  const hit = ev.find((r) => r.q && r.q.id === 'MOCK-FJQMATH-2025-03');
  assert.ok(hit, 'Mastery 应收录该首答证据');
  assert.equal(hit.kid, 'MATH-LOGIC-0004', 'Mastery 必须只读归位到真实主考点 MATH-LOGIC-0004');
  assert.equal(s.attempts[0].knowledgeId, 'MATH-LOGIC-0002', '严禁修改历史原始 attempts 记录');

  const wb = ctx.Wrongbook.collect();
  const wbHit = wb.find((e) => e.questionId === 'MOCK-FJQMATH-2025-03');
  assert.ok(wbHit && wbHit.knowledgeId === 'MATH-LOGIC-0004', 'Wrongbook 必须同步归位到真实主考点 MATH-LOGIC-0004');
});

test('9. 复习时长动态校准 & StudyFlow.nextAgendaPreview({ excludeItemId })', () => {
  const ctx = createEnv();
  const RP = ctx.ReviewPolicy;
  assert.equal(RP.estimateReviewMinutes('english', 'GRAM-0001', null, { reviewKind: 'light' }), 6);
  assert.equal(RP.estimateReviewMinutes('math', 'MATH-LOGIC-0002', null, { reviewKind: 'light' }), 8);
  assert.equal(RP.estimateReviewMinutes('math', 'MATH-LOGIC-0002', null, { reviewKind: 'consolidate', wrongCount: 3 }), 15);
  assert.equal(RP.estimateReviewMinutes('english', 'GRAM-0001', null, { reviewKind: 'consolidate', wrongCount: 1 }), 8);

  // 测试 nextAgendaPreview({ excludeItemId })
  const day = ctx.StudyFlow.today();
  ctx.Store.get().studyFlow.days[day] = {
    date: day, budget: 120, minutes: 120, mode: 'normal', curriculumVersion: 7, scheduleVersion: 6,
    subjects: ['math', 'english'],
    items: [
      { id: 'math:MATH-LOGIC-0001:1', kind: 'subject', subject: 'math', kid: 'MATH-LOGIC-0001', round: 1, minutes: 20, focusBlock: { id: 'fb-1', index: 1, pos: 1, size: 2, minutes: 40, mode: 'new-only' } },
      { id: 'math:MATH-LOGIC-0002:1', kind: 'subject', subject: 'math', kid: 'MATH-LOGIC-0002', round: 1, minutes: 20, focusBlock: { id: 'fb-1', index: 1, pos: 2, size: 2, minutes: 40, mode: 'new-only' } }
    ]
  };
  const pAll = ctx.StudyFlow.nextAgendaPreview();
  assert.equal(pAll.nextItem.id, 'math:MATH-LOGIC-0001:1');
  const pEx = ctx.StudyFlow.nextAgendaPreview({ excludeItemId: 'math:MATH-LOGIC-0001:1' });
  assert.equal(pEx.nextItem.id, 'math:MATH-LOGIC-0002:1', 'excludeItemId 必须跳过暂放课程');
});

test('10. 存量积压幂等迁移仅平抑 3 连错死循环课，不改动已全对逾期轻量课', () => {
  const ctx = createEnv();
  const math = ctx.SubjectLearning.get('math');
  const today = math.dayKey(0);
  const yesterday = math.dayKey(-1);

  // 构造 1 门 3 连错死循环课
  const loopCtx = math.context('MATH-LOGIC-0002');
  loopCtx.round = 3;
  loopCtx.completedAt = '2026-12-10T10:00:00Z';
  loopCtx.dueDate = today;
  loopCtx.history = [
    { round: 1, completedAt: '2026-12-08T10:00:00Z', responses: { 'MATH-LOGIC-0002-P01': { correct: false } } },
    { round: 2, completedAt: '2026-12-09T10:00:00Z', responses: { 'MATH-LOGIC-0002-P02': { correct: false } } }
  ];
  loopCtx.responses = { 'MATH-LOGIC-0002-P03': { correct: false } };

  // 构造 1 门已全对逾期轻量课
  const lightCtx = math.context('MATH-LOGIC-0003');
  lightCtx.round = 2;
  lightCtx.completedAt = '2026-12-01T10:00:00Z';
  lightCtx.dueDate = yesterday;
  lightCtx.responses = { 'MATH-LOGIC-0003-P02': { correct: true } };

  const r1 = ctx.StudyFlow.ensurePolicyMigration();
  assert.equal(r1.ok, true);
  assert.equal(r1.migrated, 1, '仅应迁移 1 门死循环课');
  assert.equal(loopCtx.dueDate, math.dayKey(3), '首门死循环课应错峰至 +3 天');
  assert.ok(loopCtx.cooldownMeta && loopCtx.cooldownMeta.reason === 'migrated-circuit-breaker');
  assert.equal(lightCtx.dueDate, yesterday, '已全对逾期轻量课 dueDate 绝不篡改');

  // 二次调用必须幂等跳过
  const r2 = ctx.StudyFlow.ensurePolicyMigration();
  assert.equal(r2.already, true);
  assert.equal(r2.migrated, 0);
});

test('11. failStreakForContext 不受未来轮次 2B 退役反推截断，且已冷却课不得从前 7 天结转偷渡回今日计划', () => {
  const ctx = createEnv();
  const math = ctx.SubjectLearning.get('math');
  const today = math.dayKey(0);
  const yesterday = math.dayKey(-1);
  const kid = 'MATH-LOGIC-0002';

  // 模拟真实快照 MATH-LOGIC-0002：R2–R8 连错 7 轮，其中 R6 仅 2B 回炉题 P03 错且后续也累计退役
  const c = math.context(kid);
  c.round = 8;
  c.completedAt = '2026-12-10T10:00:00Z';
  c.dueDate = today;
  c.history = [
    { round: 1, completedAt: '2026-12-01T10:00:00Z', responses: { 'MATH-LOGIC-0002-P01': { correct: true } } },
    { round: 2, completedAt: '2026-12-02T10:00:00Z', responses: { 'MATH-LOGIC-0002-P03': { correct: false } } },
    { round: 3, completedAt: '2026-12-03T10:00:00Z', responses: { 'MATH-LOGIC-0002-P03': { correct: false } } },
    { round: 4, completedAt: '2026-12-04T10:00:00Z', responses: { 'MATH-LOGIC-0002-P03': { correct: false } } },
    { round: 5, completedAt: '2026-12-05T10:00:00Z', responses: { 'MATH-LOGIC-0002-P03': { correct: false } } },
    { round: 6, completedAt: '2026-12-06T10:00:00Z', responses: { 'MATH-LOGIC-0002-P03': { correct: false }, 'MATH-LOGIC-0002-P11': { correct: true } } },
    { round: 7, completedAt: '2026-12-07T10:00:00Z', responses: { 'MATH-LOGIC-0002-P14': { correct: false } } }
  ];
  c.responses = { 'MATH-LOGIC-0002-P15': { correct: false }, 'MATH-LOGIC-0002-P16': { correct: false } };

  const fInfo = ctx.ReviewPolicy.failStreakForContext('math', kid, c, { includeCurrent: true });
  assert.equal(fInfo.streak, 7, 'R2–R8 连错 7 轮不得在 R6 被未来退役态截断，实际=' + fInfo.streak);

  // 在昨天的日计划中放入未开始的该课复习项，验证迁移冷却后绝不能结转回今天
  ctx.Store.get().studyFlow.days[yesterday] = {
    date: yesterday,
    minutes: 120,
    items: [
      { id: 'math:' + kid + ':9', kind: 'subject', subject: 'math', kid: kid, round: 9, title: '巩固复习：集合', minutes: 12, priority: 0.5 }
    ]
  };
  const mig = ctx.StudyFlow.ensurePolicyMigration();
  assert.equal(mig.ok, true);
  assert.equal(mig.migrated, 1, 'MATH-LOGIC-0002 应被命中迁移冷却');
  assert.ok(c.dueDate > today, '冷却后 dueDate 应晚于今天');

  const gen = ctx.StudyFlow.generate(120, ['math'], 'normal');
  assert.equal(gen.ok, true);
  const leaked = gen.plan.items.filter((x) => x.kid === kid && x.round === 9);
  assert.equal(leaked.length, 0, '已被冷却推至未来的未开始复习不得从前 7 天结转偷渡回今日计划');
});

let passed = 0;
for (const t of tests) {
  try {
    t.fn();
    console.log('✓', t.name);
    passed += 1;
  } catch (err) {
    console.error('✗', t.name);
    console.error(err && err.stack ? err.stack : err);
    process.exit(1);
  }
}
console.log(`\n全部 ${passed}/${tests.length} 项 review-policy-routing 回归通过。`);
