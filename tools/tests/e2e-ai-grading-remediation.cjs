/**
 * tools/tests/e2e-ai-grading-remediation.cjs
 *
 * 端到端全链路回归测试：
 * 1. 客观单选题判题与排程：答错自动触发 scheduleCourseRemediation，写入 Store.remediation.items 并设置 dueDate = 次日，status = 'retest'。
 * 2. 主观题 AI 判定错误排程：模拟填空/简答题 AI 批改返回 correct: false，自动排入次日错题复测队列，并完整保存 thought/solution 诊断。
 * 3. 主观题 AI 判定正确：AI 返回 correct: true 时正确记录掌握度证据，不触发错题排程。
 * 4. 次日学习安排最高优先级：模拟时间推移至次日，StudyFlow.generate 自动赋予错题补习项 priority: 0 顶格调度。
 * 5. 离线/无 Key 平滑降级自评：离线状态下展示标准答案与评分要点，自评选择「有疑惑」同样触发次日错题排程。
 * 6. 换题复测无冲突验证：Remediation.start 优先从课程 retest[] 池抽取全新的未做题，题号与原题互斥，作答后闭环进入 resolved。
 * 7. 跨学科隔离性：英数物化生五科错题独立隔离，互不干扰。
 *
 * 遵循仓库规范：纯 Node VM 零外部依赖，无 DOM 库依赖。
 */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { makeRuntime, root } = require('./runtime.cjs');

const results = [];

function test(name, fn) {
  return Promise.resolve()
    .then(() => fn())
    .then(() => {
      results.push({ name, passed: true });
      console.log('PASS', name);
    })
    .catch((err) => {
      results.push({ name, passed: false, error: err.stack });
      console.error('FAIL', name, err.stack);
    });
}

function createTestRuntime(initialDateStr = '2026-11-07T04:00:00Z') {
  const c = makeRuntime().ctx;
  c.URL = URL;
  let now = Date.parse(initialDateStr);

  c.Date = class extends Date {
    constructor(...args) {
      super(...(args.length ? args : [now]));
    }
    static now() {
      return now;
    }
  };
  c.advance = (days) => {
    now += days * 86400000;
  };

  const moduleFiles = [
    'js/data/physics.js',
    'js/data/math.js',
    'js/data/chemistry.js',
    'js/data/biology.js',
    'js/data/unifiedLessons.js',
    'js/data/subjectConnections.js',
    'js/core/ai.js',
    'js/core/subjects.js',
    'js/data/importedPapers.js',
    'js/core/papers.js',
    'js/data/physicsChecks.js',
    'js/core/learning_checks.js',
    'js/core/remediation.js',
    'js/core/study_flow.js',
    'js/core/mastery.js',
    'js/core/star_map.js'
  ];

  for (const relPath of moduleFiles) {
    const fullPath = path.join(root, relPath);
    if (fs.existsSync(fullPath)) {
      vm.runInContext(fs.readFileSync(fullPath, 'utf8'), c, { filename: relPath });
    }
  }

  c.Store.get().settings.todayOverride = '9';
  return c;
}

async function runAllTests() {
  console.log('=== 开始执行 AI 判题与错题排程端到端全链路测试 ===\n');

  // Test 1: 客观选择题判题与排程闭环（解法一：v3.1 错题并入次日巩固复习，不另建重复 course:* 补习卡）
  await test('1. 客观单选题答错写入次日合并复习记录 (Store.reviews mode=merged-review)，且不建重复 course:* 补习卡', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    const p = c.SubjectLearning.get('physics');
    const kid = 'PHY-BASE-0001';
    const qid = 'PHY-BASE-0001-P01'; // MCQ, 标准答案 A

    // 作答错误选项 B
    const res = await p.gradeWithAI(kid, qid, 'B', 1);
    assert.equal(res.ok, true);
    assert.equal(res.response.correct, false);
    assert.equal(res.response.review, 'again');

    // 解法一：v3.1 课程错题不再另建重复 course:* 补习项
    const remedyKey = 'course:physics:' + kid + ':1:' + qid;
    const remedyItem = c.Store.get().remediation.items[remedyKey];
    assert.equal(remedyItem, undefined, 'v3.1 新课错题已并入次日巩固复习，不得另建重复 course:* 补习卡');

    // 验证 Store.reviews 记录
    const reviews = c.Store.get().reviews || [];
    const rev = reviews.find((r) => r.knowledgeId === kid && r.triggerQuestionId === qid);
    assert.ok(rev, '错题必须在 Store.reviews 中产生待复习记录');
    assert.equal(rev.scheduledFor, '2026-11-08');
    assert.equal(rev.mode, 'merged-review');
  });

  // Test 2: 主观题 AI 批改判错与学情诊断排程
  await test('2. 主观题 AI 判定错误自动写入次日巩固复习记录，并完整保存 thought/solution 诊断', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    const p = c.SubjectLearning.get('physics');
    const kid = 'PHY-BASE-0001';
    const qid = 'PHY-BASE-0001-P04'; // fill/open 主观题

    // 配置 AI Mock
    c.AI.isAIReady = () => true;
    c.AI.gradeQuestion = (params) => {
      assert.equal(params.subject, 'physics');
      assert.equal(params.studentAnswer, 't = 17.5s, 列车可看作质点');
      return Promise.resolve({
        ok: true,
        data: {
          correct: false,
          thought: '诊断分析：学生误将列车全长忽略，直接使用桥长除以速度，混淆了质点模型的几何适用条件。',
          solution: '高考规范解答：有效位移 s = L桥 - L车 = 1200m，时间 t = s / v = 15s。',
          standard_answer: '列车全部在桥上的时间为 15s；不能将列车视为质点。'
        }
      });
    };

    const res = await p.gradeWithAI(kid, qid, 't = 17.5s, 列车可看作质点', 1);
    assert.equal(res.ok, true);
    assert.equal(res.ai, true);
    assert.equal(res.graded, true);
    assert.equal(res.data.correct, false);
    assert.ok(res.response.aiGrading, '作答记录中必须持久化 aiGrading 诊断对象');
    assert.equal(res.response.aiGrading.correct, false);
    assert.ok(res.response.aiGrading.thought.includes('混淆了质点模型的几何适用条件'));

    // 验证合并复习排程状态（不建重复 course:* 补习项）
    const remedyKey = 'course:physics:' + kid + ':1:' + qid;
    assert.equal(c.Store.get().remediation.items[remedyKey], undefined);
    const rev = (c.Store.get().reviews || []).find((r) => r.knowledgeId === kid && r.triggerQuestionId === qid);
    assert.ok(rev, 'AI 判错的主观题必须记入 Store.reviews 等待次日巩固复习');
    assert.equal(rev.scheduledFor, '2026-11-08');
    assert.equal(rev.mode, 'merged-review');
  });

  // Test 3: 主观题 AI 判定正确不触发错题排程
  await test('3. 主观题 AI 判定正确时计入掌握度证据，不进入错题排程队列', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    const p = c.SubjectLearning.get('physics');
    const kid = 'PHY-BASE-0001';
    const qid = 'PHY-BASE-0001-P04';

    c.AI.isAIReady = () => true;
    c.AI.gradeQuestion = () => {
      return Promise.resolve({
        ok: true,
        data: {
          correct: true,
          thought: '诊断分析：学生推导过程严密完整，明确有效位移为桥长减去车长，正确判定不能视为质点。',
          solution: '标准解答：t = 15s；不能视为质点。',
          standard_answer: '15s；不能视为质点。'
        }
      });
    };

    const res = await p.gradeWithAI(kid, qid, '有效位移 1200m，时间 15s，不能视为质点', 1);
    assert.equal(res.ok, true);
    assert.equal(res.data.correct, true);
    assert.equal(res.response.correct, true);
    assert.equal(res.response.review, 'understood');

    const remedyKey = 'course:physics:' + kid + ':1:' + qid;
    const remedyItem = c.Store.get().remediation.items[remedyKey];
    assert.equal(remedyItem, undefined, '正确作答绝对不能被错误写入错题补习表');
  });

  // Test 4: 次日学习流优先级调度（试卷补习 priority: 0；v3.1 错题巩固复习 priority: 0.5 且不重复造补习卡）
  await test('4. 次日系统生成每日学习任务时，v3.1 错题课排为巩固复习 (priority: 0.5, 8分钟)，试卷补习仍保持顶格 priority: 0', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    const p = c.SubjectLearning.get('physics');
    const kid = 'PHY-BASE-0001';
    c.AI.isAIReady = () => true;
    c.AI.gradeQuestion = (params) => Promise.resolve({
      ok: true,
      data: { correct: true, thought: '正确', solution: params.standardAnswer || '正解', standard_answer: params.standardAnswer || '' }
    });

    // 完成 PHY-BASE-0001 首学（含 1 道错题）并结课
    await p.gradeWithAI(kid, 'PHY-BASE-0001-P01', 'B', 1);
    await p.gradeWithAI(kid, 'PHY-BASE-0001-P02', 'B', 1);
    await p.gradeWithAI(kid, 'PHY-BASE-0001-P05', '80；5', 1);
    assert.equal(p.conceptReview(kid, 'again', 1).ok, true);
    assert.equal(p.context(kid).dueDate, '2026-11-08', '有错题的 v3.1 课次日到期巩固复习');

    // 同时构造一条试卷错题补习项（验证 Remediation 仍承担试卷错题且顶格 priority: 0）
    const paperQ = p.question(kid, 'PHY-BASE-0001-P02');
    const rem = c.Remediation.ensure('paper:physics:TEST1:Q1', 'physics', paperQ, { kind: 'paper', title: '测试卷' });
    rem.dueDate = '2026-11-08';
    rem.status = 'retest';

    // 推进系统时间到次日 (2026-11-08)
    c.advance(1);
    assert.equal(c.Physics.dayKey(), '2026-11-08');

    const genRes = c.StudyFlow.generate(90, ['physics'], 'normal');
    assert.equal(genRes.ok, true, genRes.reason);

    const plan = c.StudyFlow.plan();
    assert.ok(plan && Array.isArray(plan.items));

    const paperRem = plan.items.find((it) => it.kind === 'remediation' && it.ref === 'paper:physics:TEST1:Q1');
    assert.ok(paperRem && paperRem.priority === 0, '试卷错题补习项必须保持 priority: 0 顶格调度');
    assert.equal(plan.items[0].priority, 0, '首位任务必须是优先级 0 的试卷补习项');

    const consolidateRev = plan.items.find((it) => it.kind === 'physics' && it.kid === kid && it.round === 2);
    assert.ok(consolidateRev, '次日计划必须包含昨日有错 v3.1 课的第 2 轮巩固复习');
    assert.equal(consolidateRev.priority, 0.5, '有错 v3.1 课的巩固复习优先级应为 0.5（高于普通到期复习 1）');
    assert.equal(consolidateRev.reviewKind, 'consolidate');
    assert.equal(consolidateRev.minutes, 8);
    assert.ok(consolidateRev.title.includes('巩固复习'));
    assert.equal(plan.items.filter((it) => it.kind === 'remediation' && it.kid === kid && String(it.ref).startsWith('course:')).length, 0, '绝不得再重复生成 course:* 补习卡');
  });

  // Test 5: 强依赖在线 AI（离线拦截保留草稿 + 配置恢复后重试触发闭环与熟练度更新）
  await test('5. 离线/无 Key 绝不降级自评，保留草稿并提示配置；接入 AI 后重试可完成批改与合并复习排程', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    const p = c.SubjectLearning.get('physics');
    const kid = 'PHY-BASE-0001';
    const qid = 'PHY-BASE-0001-P05';

    // 模拟离线或无 Key
    c.AI.isAIReady = () => false;

    // 学生提交作答
    const res = await p.gradeWithAI(kid, qid, '60；5', 1);
    assert.equal(res.ok, false, '离线未配置时绝不能静默降级为 ok:true');
    assert.equal(res.needConfig, true);
    assert.equal(res.reason, 'ai_not_ready');
    assert.equal(p.context(kid).drafts[qid], '60；5', '草稿必须完好保存');
    assert.equal(p.context(kid).responses[qid], undefined, '未批改时绝不能锁定提交');

    // 配置并接入 AI 重试
    c.AI.isAIReady = () => true;
    c.AI.gradeQuestion = () => Promise.resolve({
      ok: true,
      data: {
        correct: false,
        score: { earned: 2, total: 4, percentage: 50 },
        rubric_results: [
          { criterion: '单位换算与相对速度', status: 'miss', earned: 0, total: 2, comment: '漏算相向速度叠加' },
          { criterion: '总位移与错车时间方法', status: 'hit', earned: 2, total: 2, comment: '时长计算方法对' }
        ],
        thought: '思路部分正确，但相对速度求差时未注意反向运动符号。',
        solution: '相对速度 80 m/s，总相对路程 400 m，时间 5 s。',
        standard_answer: '80；5'
      }
    });

    const retryRes = await p.gradeWithAI(kid, qid, p.context(kid).drafts[qid], 1);
    assert.equal(retryRes.ok, true);
    assert.equal(retryRes.ai, true);
    assert.equal(retryRes.data.correct, false);
    assert.equal(retryRes.response.aiGrading.score.earned, 2);

    // 验证写入次日合并复习记录
    const rev = (c.Store.get().reviews || []).find((r) => r.knowledgeId === kid && r.triggerQuestionId === qid);
    assert.ok(rev, 'AI 判错必须排入次日合并巩固复习');
    assert.equal(rev.scheduledFor, '2026-11-08');
    assert.equal(rev.mode, 'merged-review');
  });

  // Test 6: 换题复测无冲突与闭环结算（同时验证 v3.1 第 2 轮换题复习 + 试卷 Remediation 换题复测）
  await test('6. 次日 v3.1 第 2 轮复习与试卷补习均优先从 retest[] 抽取互斥新题并闭环收敛', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    const p = c.SubjectLearning.get('physics');
    const kid = 'PHY-BASE-0001';
    const originalQid = 'PHY-BASE-0001-P01';
    c.AI.isAIReady = () => true;
    c.AI.gradeQuestion = (params) => Promise.resolve({
      ok: true,
      data: { correct: true, thought: '正确', solution: params.standardAnswer || '正解', standard_answer: params.standardAnswer || '' }
    });

    // 1) v3.1 课程首学含错题结课 → 次日开启第 2 轮，自动从 retest[] 换题重测并收敛 Store.reviews
    await p.gradeWithAI(kid, originalQid, 'B', 1);
    await p.gradeWithAI(kid, 'PHY-BASE-0001-P02', 'B', 1);
    await p.gradeWithAI(kid, 'PHY-BASE-0001-P05', '80；5', 1);
    assert.equal(p.conceptReview(kid, 'again', 1).ok, true);

    c.advance(1);
    const retryRes = p.retry(kid);
    assert.equal(retryRes.ok, true);
    const r2Ids = Array.from(p.requiredQuestionIds(kid));
    assert.equal(r2Ids[0], originalQid, '第 2 轮巩固复习首位应为上轮原错题重做');
    const r2Qs = r2Ids.map((id) => p.question(kid, id));
    assert.equal(r2Qs[0] && r2Qs[0].reviewSource, 'wrong-retry', '上轮原错题应标记为 wrong-retry');
    const r2FreshIds = r2Ids.slice(1);
    const r2FreshQs = r2Qs.slice(1);
    assert.ok(r2FreshIds.length >= 2, '第 2 轮重做错题后必须抽出至少 2 道换题重测题');
    assert.ok(!r2FreshIds.includes(originalQid), '第 2 轮换题重测部分必须与第 1 轮原错题互斥');
    assert.ok(r2FreshQs.every((q) => q && q.role === 'retest'), '第 2 轮换题重测部分必须优先从 retest[] 抽题');

    c.AI.isAIReady = () => true;
    c.AI.gradeQuestion = (params) => Promise.resolve({
      ok: true,
      data: { correct: true, thought: 'ok', solution: 'ok', standard_answer: params.standardAnswer }
    });
    for (const q of r2Qs) {
      const ans = String(q.answer_id || q.answer);
      const sr = await p.gradeWithAI(kid, q.id, ans, 2);
      assert.equal(sr.ok, true, sr.reason || sr.message);
      assert.equal(sr.response.correct, true);
    }
    assert.equal(p.conceptReview(kid, 'understood', 2).ok, true);
    const pendingRevs = (c.Store.get().reviews || []).filter((r) => r.knowledgeId === kid && r.status === 'pending');
    assert.equal(pendingRevs.length, 0, '第 2 轮全对结课后必须收敛全部 pending reviews');

    // 2) 试卷错题走 Remediation 隔天换题复测闭环
    const kid2 = 'PHY-BASE-0002';
    const paperQ = p.question(kid2, 'PHY-BASE-0002-P01');
    const remId = 'paper:physics:TEST2:Q1';
    const rem = c.Remediation.ensure(remId, 'physics', paperQ, { kind: 'paper', title: '单元检测' });
    rem.dueDate = p.dayKey(1);
    rem.status = 'retest';
    c.advance(1);

    const startRes = c.Remediation.start(remId);
    assert.equal(startRes.ok, true, startRes.reason);
    const active = startRes.item.active;
    assert.ok(active && active.question, '必须成功激活一道复测题');
    assert.notEqual(active.question.id, paperQ.id, '换题复测题号必须与原错题互斥');
    assert.equal(active.question.role, 'retest', '复测题必须优先来自 retest[] 题池');

    const rightAnswer = String(active.question.answer_id || active.question.answer || 'A');
    const submitRes = c.Remediation.submit(remId, rightAnswer);
    assert.equal(submitRes.ok, true);
    const updatedItem = c.Store.get().remediation.items[remId];
    assert.equal(updatedItem.status, 'resolved', '答对复测题后错题任务状态必须转为 resolved');
    assert.equal(updatedItem.history.length, 1);
    assert.equal(updatedItem.history[0].correct, true);
  });

  // Test 7: 跨学科（物理/化学/生物/数学/英语）错题排程与隔离性验证
  await test('7. 跨学科错题排程与隔离性：化学、数学 v3.1 错题各自进入对应学科巩固复习，互不干扰', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    const chemApi = c.SubjectLearning.get('chemistry');
    const mathApi = c.SubjectLearning.get('math');
    c.AI.isAIReady = () => true;
    c.AI.gradeQuestion = (params) => Promise.resolve({
      ok: true,
      data: { correct: params.studentAnswer !== 'wrong', thought: '批改完成', solution: params.standardAnswer || '正解', standard_answer: params.standardAnswer || '' }
    });

    // 化学课完成首学（含错题）
    const chemReqs = Array.from(chemApi.requiredQuestionIds('CHEM-BASE-0001'));
    for (let i = 0; i < chemReqs.length; i++) {
      const q = chemApi.question('CHEM-BASE-0001', chemReqs[i]);
      const val = i === 0 ? (q.option_ids ? q.option_ids.find((o) => o !== (q.answer_id || q.answer)) : 'wrong') : String(q.answer_id || q.answer);
      await chemApi.gradeWithAI('CHEM-BASE-0001', q.id, val, 1);
    }
    assert.equal(chemApi.conceptReview('CHEM-BASE-0001', 'again', 1).ok, true);

    // 数学课完成首学（含错题）
    const mathReqs = Array.from(mathApi.requiredQuestionIds('MATH-LOGIC-0001'));
    for (let i = 0; i < mathReqs.length; i++) {
      const q = mathApi.question('MATH-LOGIC-0001', mathReqs[i]);
      const val = i === 0 ? (q.option_ids ? q.option_ids.find((o) => o !== (q.answer_id || q.answer)) : 'wrong') : String(q.answer_id || q.answer);
      await mathApi.gradeWithAI('MATH-LOGIC-0001', q.id, val, 1);
    }
    assert.equal(mathApi.conceptReview('MATH-LOGIC-0001', 'again', 1).ok, true);

    const reviews = c.Store.get().reviews || [];
    assert.ok(reviews.some((r) => r.subject === 'chemistry' && r.knowledgeId === 'CHEM-BASE-0001' && r.mode === 'merged-review'));
    assert.ok(reviews.some((r) => r.subject === 'math' && r.knowledgeId === 'MATH-LOGIC-0001' && r.mode === 'merged-review'));

    // 推进至次日
    c.advance(1);
    const planRes = c.StudyFlow.generate(120, ['chemistry', 'math'], 'normal');
    assert.equal(planRes.ok, true);

    const plan = c.StudyFlow.plan();
    const consolidateSubjects = plan.items.filter((it) => it.reviewKind === 'consolidate').map((it) => it.subject);
    assert.ok(consolidateSubjects.includes('chemistry'), '化学巩固复习必须按时排入');
    assert.ok(consolidateSubjects.includes('math'), '数学巩固复习必须按时排入');
  });

  // Test 8: 两节升级样板课（PHY-BASE-0001 简单 3 题 / PHY-MECH-0039 深入 4 题含 12 分 open 大题）与 Mastery / StarMap 点亮联动
  await test('8. 升级样板课（去旧简单题）+ 深入课 open 大题 AI 批改 + Mastery/StarMap 熟练度点亮', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    const p = c.SubjectLearning.get('physics');

    const baseReq = Array.from(p.requiredQuestionIds('PHY-BASE-0001'));
    assert.deepEqual(baseReq, ['PHY-BASE-0001-P01', 'PHY-BASE-0001-P02', 'PHY-BASE-0001-P05'], '简单课必须已替换为 2 选择 + 1 填空，不含旧 -practice/-check');
    const fillQ = p.question('PHY-BASE-0001', 'PHY-BASE-0001-P05');
    assert.equal(fillQ.type, 'fill');
    assert.ok(Array.isArray(fillQ.rubric) && fillQ.rubric.length >= 2);
    assert.ok(Array.isArray(fillQ.accepted) && fillQ.accepted.length >= 2);

    const deepReq = Array.from(p.requiredQuestionIds('PHY-MECH-0039'));
    assert.deepEqual(deepReq, ['PHY-MECH-0039-P01', 'PHY-MECH-0039-P02', 'PHY-MECH-0039-P03', 'PHY-MECH-0039-P06'], '深入课必须包含 3 选择 + 1 综合大题');
    const openQ = p.question('PHY-MECH-0039', 'PHY-MECH-0039-P06');
    assert.equal(openQ.type, 'open');
    assert.equal(openQ.max_score, 12);

    // 完成 PHY-BASE-0001：两道选择 + 一道 AI 批改填空题 -> 全部作答解锁并点亮星图
    c.AI.isAIReady = () => true;
    c.AI.gradeQuestion = (params) => Promise.resolve({
      ok: true,
      data: {
        correct: true,
        score: { earned: params.maxScore || 4, total: params.maxScore || 4, percentage: 100 },
        rubric_results: [{ criterion: '核心推导', status: 'hit', earned: params.maxScore || 4, total: params.maxScore || 4, comment: '步骤完备' }],
        thought: '推导清晰。',
        solution: '规范解答',
        standard_answer: params.standardAnswer
      }
    });

    await p.gradeWithAI('PHY-BASE-0001', 'PHY-BASE-0001-P01', 'A', 1);
    await p.gradeWithAI('PHY-BASE-0001', 'PHY-BASE-0001-P02', 'B', 1);
    const fillRes = await p.gradeWithAI('PHY-BASE-0001', 'PHY-BASE-0001-P05', '80；5', 1);
    assert.equal(fillRes.ok, true);
    assert.equal(p.unansweredRequiredIds('PHY-BASE-0001').length, 0);

    // 验证 PHY-MECH-0039 的 12 分 open 大题通过 AI 批改后正确解除必做门禁并记入 Mastery / StarMap
    await p.gradeWithAI('PHY-MECH-0039', 'PHY-MECH-0039-P01', 'C', 1);
    await p.gradeWithAI('PHY-MECH-0039', 'PHY-MECH-0039-P02', 'B', 1);
    await p.gradeWithAI('PHY-MECH-0039', 'PHY-MECH-0039-P03', 'B', 1);
    const openRes = await p.gradeWithAI('PHY-MECH-0039', 'PHY-MECH-0039-P06', 'v_B=4 m/s, E_p0=16 J, s=4 m, 停在距B点1.0m', 1);
    assert.equal(openRes.ok, true);
    assert.equal(openRes.data.score.earned, 12);
    assert.equal(p.unansweredRequiredIds('PHY-MECH-0039').length, 0, 'open 大题经 AI 批改后不得再卡必做门禁');

    const mBase = c.Mastery.byKnowledge('physics', 'PHY-BASE-0001');
    assert.equal(mBase.samples, 3);
    assert.equal(mBase.accuracy, 100);
    const starBase = c.StarMap.starInfo('physics', 'PHY-BASE-0001');
    assert.equal(starBase.state, 'lit', '完成 3 题首次独立作答且正确率达标必须点亮星图');
    const starDeep = c.StarMap.starInfo('physics', 'PHY-MECH-0039');
    assert.equal(starDeep.state, 'lit');
  });

  // Test 9: 英语学科 CourseContent.gradeWithAI + 离线严格拦截 + Mastery 闭环
  await test('9. 英语学科 CourseContent.gradeWithAI 对 fill / open 同样强依赖 AI 并写入掌握度与错题补习', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    const C = c.CourseContent;
    const engKid = 'GRAM-0001';
    const ctxId = 'K:' + engKid;
    const qs = C.questions(ctxId);
    const fillOrOpen = qs.find((q) => q.type === 'fill' || q.type === 'open') || qs[0];
    assert.ok(fillOrOpen, 'GRAM-0001 应存在随堂练习');
    const origType = fillOrOpen.type;
    fillOrOpen.type = 'fill';
    try {
      c.AI.isAIReady = () => false;
      const blocked = await C.gradeWithAI(ctxId, fillOrOpen.id, 'english test answer', 1);
      assert.equal(blocked.ok, false);
      assert.equal(blocked.needConfig, true);
      assert.equal(C.context(ctxId).drafts[fillOrOpen.id], 'english test answer');
      assert.equal(C.context(ctxId).responses[fillOrOpen.id], undefined);

      c.AI.isAIReady = () => true;
      c.AI.gradeQuestion = () => Promise.resolve({
        ok: true,
        data: {
          correct: false,
          score: { earned: 0, total: 2, percentage: 0 },
          rubric_results: [{ criterion: '语法结构', status: 'miss', earned: 0, total: 2, comment: '词性误用' }],
          thought: '时态与词性判定有误。',
          solution: '应当填标准词形。',
          standard_answer: String(fillOrOpen.answer || '')
        }
      });
      const okRes = await C.gradeWithAI(ctxId, fillOrOpen.id, C.context(ctxId).drafts[fillOrOpen.id], 1);
      assert.equal(okRes.ok, true);
      assert.equal(okRes.ai, true);
      assert.equal(okRes.response.correct, false);
      assert.equal(c.Store.get().remediation.items['course:english:' + engKid + ':1:' + fillOrOpen.id], undefined, '英语 v3.1 新课错题并入次日巩固复习，不建重复 course:english:* 补习卡');
      assert.ok((c.Store.get().reviews || []).some((r) => r.subject === 'english' && r.knowledgeId === engKid && r.triggerQuestionId === fillOrOpen.id && r.mode === 'merged-review'), '英语 AI 判错必须写入次日合并复习队列');
    } finally {
      fillOrOpen.type = origType;
    }
  });

  // Test 10: UI 渲染与交互全闭环（pages-library / pages-physics / pages-teaching / pages-study-flow）
  await test('10. UI 层渲染与严格在线 AI 按钮交互、草稿保留、完成页熟练度卡片全链路验证', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    function makeNode(tag) {
      const attrs = {};
      const listeners = {};
      const clsSet = new Set();
      const children = [];
      const node = {
        nodeType: 1,
        tagName: String(tag || 'DIV').toUpperCase(),
        dataset: {},
        isConnected: true,
        disabled: false,
        hidden: false,
        open: false,
        checked: false,
        value: '',
        _text: '',
        get className() { return Array.from(clsSet).join(' '); },
        set className(v) { clsSet.clear(); String(v || '').split(/\s+/).filter(Boolean).forEach((k) => clsSet.add(k)); },
        get textContent() { return node._text + children.map((ch) => (ch.nodeType === 3 ? ch.textContent : ch.textContent)).join(''); },
        set textContent(v) { node._text = String(v == null ? '' : v); children.length = 0; },
        classList: {
          add: (...xs) => xs.forEach((x) => { if (x) clsSet.add(x); }),
          remove: (...xs) => xs.forEach((x) => clsSet.delete(x)),
          toggle: (x, force) => { if (force === undefined) { if (clsSet.has(x)) clsSet.delete(x); else clsSet.add(x); } else if (force) clsSet.add(x); else clsSet.delete(x); },
          contains: (x) => clsSet.has(x)
        },
        setAttribute: (k, v) => {
          attrs[k] = String(v);
          if (k === 'disabled') node.disabled = true;
          if (k === 'hidden') node.hidden = true;
          if (k === 'value') node.value = String(v);
        },
        getAttribute: (k) => (Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null),
        removeAttribute: (k) => { delete attrs[k]; },
        addEventListener: (t, fn) => { (listeners[t] || (listeners[t] = [])).push(fn); },
        appendChild: (ch) => { if (ch) { ch.parentNode = node; children.push(ch); } return ch; },
        removeChild: (ch) => { const idx = children.indexOf(ch); if (idx >= 0) children.splice(idx, 1); return ch; },
        click: () => { if (typeof node.onclick === 'function') node.onclick(); for (const fn of (listeners.click || [])) fn.call(node, { type: 'click', target: node }); },
        querySelectorAll: (sel) => {
          const out = [];
          const parts = String(sel || '').split(',').map((s) => s.trim()).filter(Boolean);
          function walk(cur) {
            if (!cur || cur.nodeType !== 1) return;
            for (const p of parts) {
              if (p.startsWith('.') && cur.classList.contains(p.slice(1))) { out.push(cur); break; }
              if (p.startsWith('[') && p.endsWith(']')) {
                const k = p.slice(1, -1);
                if (cur.getAttribute(k) != null) { out.push(cur); break; }
              }
              if (cur.tagName.toLowerCase() === p.toLowerCase()) { out.push(cur); break; }
            }
            for (const ch of (cur.children || [])) walk(ch);
          }
          for (const ch of children) walk(ch);
          return out;
        },
        querySelector: (sel) => node.querySelectorAll(sel)[0] || null
      };
      Object.defineProperty(node, 'onclick', {
        get: () => attrs._onclick,
        set: (fn) => { attrs._onclick = fn; }
      });
      // 与真实 DOM 一致：树指针、循环 getter 与 style 设为不可枚举，防止 Node assert/strict 失败时递归爆内存
      Object.defineProperties(node, {
        ownerDocument: { value: null, writable: true, enumerable: false, configurable: true },
        children: { value: children, writable: true, enumerable: false, configurable: true },
        parentNode: { value: null, writable: true, enumerable: false, configurable: true },
        style: { value: {}, writable: true, enumerable: false, configurable: true },
        firstChild: { get() { return children[0] || null; }, enumerable: false, configurable: true }
      });
      return node;
    }

    const body = makeNode('BODY');
    const toastEl = makeNode('DIV');
    toastEl.id = 'toast';
    body.appendChild(toastEl);

    c.document = {
      nodeType: 9,
      body,
      createElement: (tag) => makeNode(tag),
      createDocumentFragment: () => Object.assign(makeNode('#FRAG'), { nodeType: 11 }),
      createTextNode: (t) => Object.defineProperties({ nodeType: 3, textContent: String(t == null ? '' : t) }, {
        ownerDocument: { value: null, writable: true, enumerable: false, configurable: true },
        parentNode: { value: null, writable: true, enumerable: false, configurable: true }
      }),
      getElementById: (id) => (id === 'toast' ? toastEl : null),
      querySelector: () => null,
      querySelectorAll: () => []
    };
    const navCalls = [];
    let rerenders = 0;
    c.Pages = { today: {}, masterplan: {}, kb: {}, courses: {}, records: {}, mastery: {}, settings: { render: () => makeNode('DIV') }, courseStudy: {} };
    c.App = { go: (pg) => navCalls.push(pg), rerender: () => { rerenders++; } };
    c.MathPlot = null;

    const uiFiles = [
      'js/ui/dom.js',
      'js/ui/reference-panels.js',
      'js/ui/pages-courses.js',
      'js/ui/pages-library.js',
      'js/ui/pages-physics.js',
      'js/ui/pages-study-flow.js',
      'js/ui/pages-teaching.js'
    ];
    for (const rel of uiFiles) {
      vm.runInContext(fs.readFileSync(path.join(root, rel), 'utf8'), c, { filename: rel });
    }

    // A. PHY-BASE-0001：未完成必做练习时，完成按钮 disabled=true（对应 CSS cursor: not-allowed 而非 wait），且 root 不带 is-busy
    c.LearningUI.openPhysics('PHY-BASE-0001');
    const phyPage = c.Pages.physicsStudy.render();
    assert.ok(!phyPage.classList.contains('is-busy'), '空闲状态页面不应包含 is-busy');
    assert.ok(!phyPage.textContent.includes('本题需连接本地 AI 进行批改'), '未提交前不应显示离线配置提示文案');
    const btns = phyPage.querySelectorAll('button');
    const finishBtn = btns.find((b) => String(b.textContent).includes('完成本课学习（还剩 3 题必做）'));
    assert.ok(finishBtn && finishBtn.disabled === true, '必做题未做完时应显示还剩 3 题必做并禁用');

    // 找到 P05 填空题：填写非精确等价表达草稿后在离线状态点击「提交 AI 批改」（精确答案走 local-exact 快车道）
    const p05Section = phyPage.querySelectorAll('section').find((s) => s.getAttribute('data-question-id') === 'PHY-BASE-0001-P05');
    assert.ok(p05Section, '必须渲染 P05 填空题');
    const p05Input = p05Section.querySelector('input');
    p05Input.value = '80 m/s 和 5 s';
    // 触发 input 事件写入草稿
    c.SubjectLearning.get('physics').setDraft('PHY-BASE-0001', 'PHY-BASE-0001-P05', '80 m/s 和 5 s', 1);
    const p05Submit = p05Section.querySelectorAll('button').find((b) => b.textContent === '提交 AI 批改');
    assert.ok(p05Submit, '填空题按钮应为「提交 AI 批改」');

    c.AI.isAIReady = () => false;
    p05Submit.click();
    await new Promise((r) => setTimeout(r, 15));
    const p05Err = p05Section.querySelector('.ai-grading-error');
    assert.equal(p05Err.hidden, false, '离线点击 AI 批改必须展示行内错误提示框');
    const errBtns = p05Err.querySelectorAll('button').map((b) => b.textContent);
    assert.ok(errBtns.includes('前往设置配置 AI'), '必须提供前往设置按钮');
    assert.ok(errBtns.includes('重试 AI 批改'), '必须提供重试 AI 批改按钮');
    assert.equal(c.SubjectLearning.get('physics').context('PHY-BASE-0001').responses['PHY-BASE-0001-P05'], undefined, '离线绝不锁定作答');

    // 点击前往设置验证路由跳转与草稿保存
    const settingsBtn = p05Err.querySelectorAll('button').find((b) => b.textContent === '前往设置配置 AI');
    settingsBtn.click();
    assert.ok(navCalls.includes('settings'), '点击前往设置必须跳转到 settings 页');

    // B. 接入 AI 重试 + 完成三题后查看 completionView 熟练度总结卡片
    c.AI.isAIReady = () => true;
    c.AI.gradeQuestion = (params) => Promise.resolve({
      ok: true,
      data: {
        correct: true,
        score: { earned: params.maxScore || 4, total: params.maxScore || 4, percentage: 100 },
        rubric_results: [{ criterion: '单位换算与相对速度', status: 'hit', earned: 2, total: 2, comment: '正确' }],
        thought: '计算无误。',
        solution: '解析过程',
        standard_answer: params.standardAnswer
      }
    });
    const retryBtn = p05Err.querySelectorAll('button').find((b) => b.textContent === '重试 AI 批改');
    retryBtn.click();
    await new Promise((r) => setTimeout(r, 20));
    assert.ok(c.SubjectLearning.get('physics').context('PHY-BASE-0001').responses['PHY-BASE-0001-P05'].aiGrading, '重试 AI 批改成功后必须落盘 aiGrading');
    assert.ok(rerenders >= 1, '批改成功后必须触发界面重绘');

    // 重绘后再渲染 PHY-BASE-0001：填空题不应显示分数徽章，只展示 AI 诊断与答案
    const phyPageAfter = c.Pages.physicsStudy.render();
    assert.ok(phyPageAfter.querySelector('.ai-grading-card'), '重绘后必须渲染 .ai-grading-card 卡片');
    assert.ok(!phyPageAfter.querySelector('.ai-grading-score'), '填空题不应展示得分徽章（仅大题展示分数）');

    // 完成前两题并结算，检查 completionView 熟练度卡片（纯选填课不显示大题得分）
    const phyApi = c.SubjectLearning.get('physics');
    phyApi.submit('PHY-BASE-0001', 'PHY-BASE-0001-P01', 'A', 1);
    phyApi.submit('PHY-BASE-0001', 'PHY-BASE-0001-P02', 'B', 1);
    phyApi.conceptReview('PHY-BASE-0001', 'understood', 1);
    c.PhysicsUI.openCompletion('physics', 'PHY-BASE-0001', 1);
    const compEl = c.Pages.scienceCompletion.render();
    assert.ok(compEl.querySelector('.lesson-completion-mastery'), '完成页必须渲染熟练度与星图状态卡片');
    assert.ok(compEl.textContent.includes('100%'), '完成页必须显示本轮练习正确率');
    assert.ok(!compEl.textContent.includes('本轮大题得分'), '不含大题的课程完成页不应显示大题得分');

    // C. PHY-MECH-0039 综合大题（展示满分 12 分 + AI 批改后展示实得分）+ 次日 Remediation open 题
    c.LearningUI.openPhysics('PHY-MECH-0039');
    const deepPage = c.Pages.physicsStudy.render();
    const p06Sec = deepPage.querySelectorAll('section').find((s) => s.getAttribute('data-question-id') === 'PHY-MECH-0039-P06');
    assert.ok(p06Sec && p06Sec.querySelector('textarea'), '深入课综合大题 P06 必须渲染多行 textarea');
    assert.ok(p06Sec.textContent.includes('满分 12 分'), '大题标题必须标明「满分 12 分」');
    p06Sec.querySelector('textarea').value = 'v_B=4 m/s, E_p0=16 J, s=4 m, 停在距B点1.0m';
    const p06Btn = p06Sec.querySelectorAll('button').find((b) => b.textContent === '提交 AI 批改');
    p06Btn.click();
    await new Promise((r) => setTimeout(r, 20));
    const deepPageAfter = c.Pages.physicsStudy.render();
    const p06After = deepPageAfter.querySelectorAll('section').find((s) => s.getAttribute('data-question-id') === 'PHY-MECH-0039-P06');
    assert.ok(p06After.querySelector('.ai-grading-score'), '大题 AI 批改后必须展示得分徽章');
    assert.ok(p06After.querySelector('.ai-grading-score').textContent.includes('12 / 12 分'), '大题必须展示实得分与满分');
    phyApi.submit('PHY-MECH-0039', 'PHY-MECH-0039-P01', 'C', 1);
    phyApi.submit('PHY-MECH-0039', 'PHY-MECH-0039-P02', 'B', 1);
    phyApi.submit('PHY-MECH-0039', 'PHY-MECH-0039-P03', 'B', 1);
    phyApi.conceptReview('PHY-MECH-0039', 'understood', 1);
    c.PhysicsUI.openCompletion('physics', 'PHY-MECH-0039', 1);
    const deepComp = c.Pages.scienceCompletion.render();
    assert.ok(deepComp.textContent.includes('本轮大题得分：12 / 12 分'), '含大题课程完成页必须汇总本轮大题得分');

    // 验证 RemediationStudy 对 open 题不泄露参考答案且走 AI 批改
    const remItemId = 'ui-rem-open-1';
    c.Store.get().remediation.items[remItemId] = {
      id: remItemId, subject: 'physics', knowledge_id: 'PHY-BASE-0001',
      source: { kind: 'paper', title: '测试卷' },
      sourceQuestion: { id: 'SQ1', prompt: '原题' },
      status: 'retest', dueDate: '2026-11-07', cause: 'unsure',
      active: {
        question: { id: 'RQ1', knowledge_id: 'PHY-BASE-0001', type: 'open', prompt: '变式大题题干', answer: '秘答案', rubric: ['得分点1'], max_score: 6 },
        stage: 'retest', fresh: true, independent: false, draft: '', startedAt: new Date().toISOString(), submittedAt: ''
      },
      exposures: [], history: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
    };
    c.Store.get().ui.remediationId = remItemId;
    const remEl = c.Pages.remediationStudy.render();
    assert.ok(remEl.querySelector('textarea'), '错题补习 open 题必须提供作答区');
    assert.ok(!remEl.textContent.includes('查看答案与讲解'), '补习大题提交 AI 批改前绝不得提前泄露参考答案');
    assert.ok(remEl.querySelectorAll('button').some((b) => b.textContent === '提交 AI 批改'), '补习页必须接入「提交 AI 批改」');

    // D. 英语 CourseStudy & Completion UI 不报错
    c.Store.get().ui.englishLesson = 'K:GRAM-0001';
    const engView = c.Pages.courseStudy.render();
    assert.ok(engView, '英语学习页渲染成功');
    c.Store.get().ui.englishCompletion = { id: 'GRAM-0001', round: 1 };
    const engComp = c.Pages.englishCompletion.render();
    assert.ok(engComp, '英语完成页渲染成功');
  });

  // Test 11: 填空本地精确快车道 + mode='local' 放行 AI 批改 + 三页「取消」按钮与 AbortController 恢复状态
  await test('11. 填空 local-exact 快车道、AI.isConfigured 解耦与 UI 取消按钮/草稿恢复闭环', async () => {
    // 11A. AI.isConfigured 在 mode='local' 下放行 AI 批改并记录 attempts.gradingSource
    {
      const c = createTestRuntime('2026-11-07T04:00:00Z');
      c.location = { protocol: 'http:', hostname: '127.0.0.1' };
      c.fetch = () => Promise.resolve({
        ok: true,
        status: 200,
        text: () => Promise.resolve(JSON.stringify({
          ok: true,
          data: {
            content: JSON.stringify({
              correct: true,
              score: { earned: 2, total: 2 },
              rubric_results: [],
              thought: '等价单位换算正确。',
              solution: '80 m/s 与 5 s。',
              standard_answer: '80；5'
            }),
            model: 'mock-ok',
            elapsed_ms: 12
          }
        }))
      });
      c.localStorage.setItem('gkEnAi.aiConfig.v1', JSON.stringify({ mode: 'local', maxTokens: 1500 }));
      c.AI.state().available = true;
      c.AI.state().status = { configured: true };
      assert.equal(c.AI.isConfigured(), true, 'mode=local 且已配置密钥时 AI.isConfigured 必须为 true');
      assert.equal(c.AI.isAIReady(), false, 'AI.isAIReady 应保持旧版 mode=ai 语义兼容');

      const phyApi = c.SubjectLearning.get('physics');
      const aiRes = await phyApi.gradeWithAI('PHY-BASE-0001', 'PHY-BASE-0001-P05', '80 m/s 和 5 s', 1);
      assert.equal(aiRes.ok, true, 'mode=local 下应可直接完成 AI 批改');
      assert.equal(aiRes.ai, true);
      assert.equal(aiRes.gradingSource, 'ai');
      const lastAttempt = c.Store.get().attempts[c.Store.get().attempts.length - 1];
      assert.equal(lastAttempt.gradingSource, 'ai', 'attempts 必须记录 gradingSource=ai');
    }

    // 11B & 11C. UI 节点环境：local-exact 离线直判 + 三大页面「取消」按钮与 AbortController
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    c.AbortController = AbortController;
    function makeUiNode(tag) {
      const attrs = {};
      const listeners = {};
      const clsSet = new Set();
      const children = [];
      const node = {
        nodeType: 1,
        tagName: String(tag || 'DIV').toUpperCase(),
        dataset: {},
        isConnected: true,
        disabled: false,
        hidden: false,
        open: false,
        checked: false,
        value: '',
        _text: '',
        get className() { return Array.from(clsSet).join(' '); },
        set className(v) { clsSet.clear(); String(v || '').split(/\s+/).filter(Boolean).forEach((k) => clsSet.add(k)); },
        get textContent() { return node._text + children.map((ch) => (ch.nodeType === 3 ? ch.textContent : ch.textContent)).join(''); },
        set textContent(v) { node._text = String(v == null ? '' : v); children.length = 0; },
        classList: {
          add: (...xs) => xs.forEach((x) => { if (x) clsSet.add(x); }),
          remove: (...xs) => xs.forEach((x) => clsSet.delete(x)),
          toggle: (x, force) => { if (force === undefined) { if (clsSet.has(x)) clsSet.delete(x); else clsSet.add(x); } else if (force) clsSet.add(x); else clsSet.delete(x); },
          contains: (x) => clsSet.has(x)
        },
        setAttribute: (k, v) => {
          attrs[k] = String(v);
          if (k === 'disabled') node.disabled = true;
          if (k === 'hidden') node.hidden = true;
          if (k === 'value') node.value = String(v);
        },
        getAttribute: (k) => (Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null),
        removeAttribute: (k) => {
          delete attrs[k];
          if (k === 'hidden') node.hidden = false;
          if (k === 'disabled') node.disabled = false;
        },
        addEventListener: (t, fn) => { (listeners[t] || (listeners[t] = [])).push(fn); },
        appendChild: (ch) => { if (ch) { ch.parentNode = node; children.push(ch); } return ch; },
        removeChild: (ch) => { const idx = children.indexOf(ch); if (idx >= 0) children.splice(idx, 1); return ch; },
        click: () => { if (typeof node.onclick === 'function') node.onclick(); for (const fn of (listeners.click || [])) fn.call(node, { type: 'click', target: node }); },
        querySelectorAll: (sel) => {
          const out = [];
          const parts = String(sel || '').split(',').map((s) => s.trim()).filter(Boolean);
          function walk(cur) {
            if (!cur || cur.nodeType !== 1) return;
            for (const p of parts) {
              if (p.startsWith('.') && cur.classList.contains(p.slice(1))) { out.push(cur); break; }
              if (p.startsWith('[') && p.endsWith(']')) {
                const k = p.slice(1, -1);
                if (cur.getAttribute(k) != null) { out.push(cur); break; }
              }
              if (cur.tagName.toLowerCase() === p.toLowerCase()) { out.push(cur); break; }
            }
            for (const ch of (cur.children || [])) walk(ch);
          }
          for (const ch of children) walk(ch);
          return out;
        },
        querySelector: (sel) => node.querySelectorAll(sel)[0] || null
      };
      Object.defineProperty(node, 'onclick', {
        get: () => attrs._onclick,
        set: (fn) => { attrs._onclick = fn; }
      });
      // 与真实 DOM 一致：树指针、循环 getter 与 style 设为不可枚举，防止 Node assert/strict 失败时递归爆内存
      Object.defineProperties(node, {
        ownerDocument: { value: null, writable: true, enumerable: false, configurable: true },
        children: { value: children, writable: true, enumerable: false, configurable: true },
        parentNode: { value: null, writable: true, enumerable: false, configurable: true },
        style: { value: {}, writable: true, enumerable: false, configurable: true },
        firstChild: { get() { return children[0] || null; }, enumerable: false, configurable: true }
      });
      return node;
    }

    const body = makeUiNode('BODY');
    const toastEl = makeUiNode('DIV');
    toastEl.id = 'toast';
    body.appendChild(toastEl);
    c.document = {
      nodeType: 9,
      body,
      createElement: (tag) => makeUiNode(tag),
      createDocumentFragment: () => Object.assign(makeUiNode('#FRAG'), { nodeType: 11 }),
      createTextNode: (t) => Object.defineProperties({ nodeType: 3, textContent: String(t == null ? '' : t) }, {
        ownerDocument: { value: null, writable: true, enumerable: false, configurable: true },
        parentNode: { value: null, writable: true, enumerable: false, configurable: true }
      }),
      getElementById: (id) => (id === 'toast' ? toastEl : null),
      querySelector: () => null,
      querySelectorAll: () => []
    };
    c.Pages = { today: {}, masterplan: {}, kb: {}, courses: {}, records: {}, mastery: {}, settings: { render: () => makeUiNode('DIV') }, courseStudy: {} };
    c.App = { go: () => {}, rerender: () => {} };
    c.MathPlot = null;

    const uiFiles = [
      'js/ui/dom.js',
      'js/ui/reference-panels.js',
      'js/ui/pages-courses.js',
      'js/ui/pages-library.js',
      'js/ui/pages-physics.js',
      'js/ui/pages-study-flow.js',
      'js/ui/pages-teaching.js'
    ];
    for (const rel of uiFiles) {
      vm.runInContext(fs.readFileSync(path.join(root, rel), 'utf8'), c, { filename: rel });
    }

    // 11B. 离线状态下填空题不再走 local-exact 快车道，而是提示需连接 AI 且保留草稿
    c.AI.isAIReady = () => false;
    c.AI.isConfigured = () => false;
    let gradeCallCount = 0;
    c.AI.gradeQuestion = () => {
      gradeCallCount++;
      return Promise.reject(new Error('离线拦截阶段不应发起真实 AI 请求'));
    };
    c.LearningUI.openPhysics('PHY-BASE-0001');
    const exactPage = c.Pages.physicsStudy.render();
    const p05Sec = exactPage.querySelectorAll('section').find((s) => s.getAttribute('data-question-id') === 'PHY-BASE-0001-P05');
    const p05Inputs = p05Sec.querySelectorAll('input');
    if (p05Inputs.length >= 2) {
      p05Inputs[0].value = '80';
      p05Inputs[1].value = '5';
    } else {
      p05Inputs[0].value = '80；5';
    }
    c.SubjectLearning.get('physics').setDraft('PHY-BASE-0001', 'PHY-BASE-0001-P05', '80；5', 1);
    p05Sec.querySelectorAll('button').find((b) => b.textContent === '提交 AI 批改').click();
    await new Promise((r) => setTimeout(r, 15));

    assert.equal(gradeCallCount, 0, '离线拦截时不得调用 AI.gradeQuestion');
    const p05Saved = c.SubjectLearning.get('physics').context('PHY-BASE-0001').responses['PHY-BASE-0001-P05'];
    assert.equal(p05Saved, undefined, '已禁用 local-exact：离线状态不得写入本地直判结果');

    // 11C. 三大页面「取消」按钮与 AbortController 状态恢复
    c.AI.isConfigured = () => true;
    c.AI.isAIReady = () => true;
    let pendingOpts = null;
    let resolvePending = null;
    c.AI.gradeQuestion = (_params, opts) => {
      pendingOpts = opts || {};
      return new Promise((resolve) => { resolvePending = resolve; });
    };

    // 1) pages-physics.js
    c.LearningUI.openPhysics('PHY-MECH-0039');
    const phyCancelPage = c.Pages.physicsStudy.render();
    const p06Sec = phyCancelPage.querySelectorAll('section').find((s) => s.getAttribute('data-question-id') === 'PHY-MECH-0039-P06');
    const p06Ta = p06Sec.querySelector('textarea');
    const p06Submit = p06Sec.querySelectorAll('button').find((b) => b.textContent === '提交 AI 批改');
    const p06Cancel = p06Sec.querySelectorAll('button').find((b) => b.textContent === '取消');
    assert.ok(p06Cancel && p06Cancel.hidden === true, '提交前取消按钮应隐藏');
    p06Ta.value = '物理草稿保留';
    c.SubjectLearning.get('physics').setDraft('PHY-MECH-0039', 'PHY-MECH-0039-P06', '物理草稿保留', 1);
    p06Submit.click();
    assert.equal(p06Submit.disabled, true);
    assert.equal(p06Ta.disabled, true);
    assert.equal(p06Cancel.hidden, false, '批改进行中取消按钮必须可见');
    await new Promise((r) => setTimeout(r, 0));
    assert.ok(pendingOpts && pendingOpts.signal && pendingOpts.requestId, 'physics 页必须透传 AbortSignal 与 requestId');
    p06Cancel.click();
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(pendingOpts.signal.aborted, true, '点击取消必须 abort signal');
    assert.equal(p06Submit.disabled, false, '取消后提交按钮必须恢复可用');
    assert.equal(p06Ta.disabled, false, '取消后输入框必须恢复可用');
    assert.equal(p06Ta.value, '物理草稿保留', '取消后输入框内容必须保留');
    assert.equal(p06Cancel.hidden, true, '取消后取消按钮必须重新隐藏');
    assert.equal(c.SubjectLearning.get('physics').context('PHY-MECH-0039').drafts['PHY-MECH-0039-P06'], '物理草稿保留');
    resolvePending({ ok: true, data: { correct: true, score: { earned: 12, total: 12 }, rubric_results: [], thought: 'late', solution: 'late', standard_answer: '' } });
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(c.SubjectLearning.get('physics').context('PHY-MECH-0039').responses['PHY-MECH-0039-P06'], undefined, '已取消的旧请求延迟返回不得写入落盘');

    // 2) pages-teaching.js
    const engCtxId = 'K:GRAM-0001';
    const engQs = c.CourseContent.questions(engCtxId);
    const qSub = engQs.find((q) => q.type === 'fill' || q.type === 'open') || engQs[0];
    const origType = qSub.type;
    if (origType !== 'fill' && origType !== 'open') qSub.type = 'open';
    try {
      pendingOpts = null;
      resolvePending = null;
      c.Store.get().ui.contentContext = engCtxId;
      c.CourseContent.context(engCtxId).teaching = { stage: 'practice' };
      const engPage = c.Pages.courseStudy.render();
      const engSec = engPage.querySelectorAll('section').find((s) => s.getAttribute('data-question-id') === qSub.id);
      const engField = engSec && (engSec.querySelector('textarea') || engSec.querySelector('input'));
      const engSubmit = engSec && engSec.querySelectorAll('button').find((b) => b.textContent === '提交 AI 批改');
      const engCancel = engSec && engSec.querySelectorAll('button').find((b) => b.textContent === '取消');
      assert.ok(engField && engSubmit && engCancel, '英语教学页主观题必须渲染取消按钮');
      engField.value = '非精确英语草稿保留_xyz';
      c.CourseContent.context(engCtxId).drafts[qSub.id] = '非精确英语草稿保留_xyz';
      engSubmit.click();
      assert.equal(engCancel.hidden, false);
      await new Promise((r) => setTimeout(r, 0));
      assert.ok(pendingOpts && pendingOpts.signal && pendingOpts.requestId, 'teaching 页必须透传 AbortSignal 与 requestId');
      engCancel.click();
      await new Promise((r) => setTimeout(r, 10));
      assert.equal(pendingOpts.signal.aborted, true);
      assert.equal(engSubmit.disabled, false);
      assert.equal(engField.disabled, false);
      assert.equal(engField.value, '非精确英语草稿保留_xyz');
      assert.equal(c.CourseContent.context(engCtxId).drafts[qSub.id], '非精确英语草稿保留_xyz');
      resolvePending({ ok: true, data: { correct: true, score: { earned: 2, total: 2 }, rubric_results: [], thought: 'late', solution: 'late', standard_answer: '' } });
      await new Promise((r) => setTimeout(r, 15));
      assert.equal(c.CourseContent.context(engCtxId).responses[qSub.id], undefined, 'teaching 页已取消请求延迟返回不得落盘');
    } finally {
      qSub.type = origType;
    }

    // 3) pages-study-flow.js (补习页取消)
    pendingOpts = null;
    resolvePending = null;
    const remCancelId = 'ui-rem-cancel-1';
    c.Store.get().remediation.items[remCancelId] = {
      id: remCancelId, subject: 'physics', knowledge_id: 'PHY-BASE-0001',
      source: { kind: 'paper', title: '测试卷' },
      sourceQuestion: { id: 'SQ2', prompt: '原题' },
      status: 'retest', dueDate: '2026-11-07', cause: 'unsure',
      active: {
        question: { id: 'RQ2', knowledge_id: 'PHY-BASE-0001', type: 'open', prompt: '补习大题题干', answer: '答案', rubric: ['要点'], max_score: 6 },
        stage: 'retest', fresh: true, independent: false, draft: '', startedAt: new Date().toISOString(), submittedAt: ''
      },
      exposures: [], history: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
    };
    c.Store.get().ui.remediationId = remCancelId;
    const remCancelPage = c.Pages.remediationStudy.render();
    const remTa = remCancelPage.querySelector('textarea');
    const remSubmit = remCancelPage.querySelectorAll('button').find((b) => b.textContent === '提交 AI 批改');
    const remCancel = remCancelPage.querySelectorAll('button').find((b) => b.textContent === '取消');
    assert.ok(remTa && remSubmit && remCancel, '补习页主观题必须渲染取消按钮');
    remTa.value = '补习草稿保留';
    c.Store.get().remediation.items[remCancelId].active.draft = '补习草稿保留';
    remSubmit.click();
    assert.equal(remCancel.hidden, false);
    await new Promise((r) => setTimeout(r, 0));
    assert.ok(pendingOpts && pendingOpts.signal && pendingOpts.requestId, 'study-flow 补习页必须透传 AbortSignal 与 requestId');
    remCancel.click();
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(pendingOpts.signal.aborted, true);
    assert.equal(remSubmit.disabled, false);
    assert.equal(remTa.disabled, false);
    assert.equal(remTa.value, '补习草稿保留');
    assert.equal(c.Store.get().remediation.items[remCancelId].active.draft, '补习草稿保留');
    resolvePending({ ok: true, data: { correct: true, score: { earned: 6, total: 6 }, rubric_results: [], thought: 'late', solution: 'late', standard_answer: '' } });
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(c.Store.get().remediation.items[remCancelId].status, 'retest', '补习页已取消请求延迟返回不得改写补习状态');
  });

  console.log('\n==================================================');
  const failedCount = results.filter((r) => !r.passed).length;
  if (failedCount === 0) {
    console.log(`[SUCCESS] 全部 ${results.length} 项端到端全链路测试全部通过！`);
    process.exit(0);
  } else {
    console.error(`[FAIL] 共有 ${failedCount} 项测试失败！`);
    process.exit(1);
  }
}

runAllTests().catch((err) => {
  console.error('全局未捕获异常:', err);
  process.exit(1);
});
