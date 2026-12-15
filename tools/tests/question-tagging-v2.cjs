/* 题库多考点标注 v2 + 静态防超纲编排 + 基础课前置 + 动态解锁端到端回归测试。
 * 纯 Node VM，零外部依赖。
 * 运行：node tools/tests/question-tagging-v2.cjs */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '../..');
const results = [];

const LOAD_FILES = [
  'js/data/course.js',
  'js/data/dailyPlans.js',
  'js/data/knowledgeBase.js',
  'js/data/questionBank.js',
  'js/data/sources.js',
  'js/data/questionBank5.js',
  'js/core/store.js',
  'js/core/engine.js',
  'js/core/exam_methods.js', 'js/core/review_policy.js',
  'js/core/question_engine.js',
  'js/core/lesson_contract.js',
  'js/data/wordList.js',
  'js/data/wordList3500.js',
  'js/data/learningMaterials.js',
  'js/data/taskContracts.js',
  'js/core/curriculum_runtime.js',
  'js/data/courseContent.js',
  'js/core/course_content.js',
  'js/core/lesson.js',
  'js/data/physics.js',
  'js/data/math.js',
  'js/data/chemistry.js',
  'js/data/biology.js',
  'js/data/chinese.js',
  'js/data/subjectConnections.js',
  'js/data/unifiedLessons.js',
  'js/core/subjects.js',
  'js/core/review_selector.js',
  'js/core/qbank5.js',
  'js/data/importedPapers.js',
  'js/core/papers.js',
  'js/data/physicsChecks.js',
  'js/core/learning_checks.js',
  'js/core/remediation.js',
  'js/core/study_flow.js',
  'js/core/wrongbook.js',
  'js/core/mastery.js',
  'js/core/topic_test.js'
];

function makeRuntime() {
  const mem = {};
  const ctx = {
    console,
    setTimeout: () => 0,
    clearTimeout: () => {},
    Date,
    Math,
    JSON,
    Promise,
    Map,
    Set,
    URL,
    AbortController,
    localStorage: {
      getItem: k => (Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null),
      setItem: (k, v) => { mem[k] = String(v); },
      removeItem: k => { delete mem[k]; }
    },
    document: {},
    location: { protocol: 'http:', hostname: '127.0.0.1' },
    navigator: {}
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const rel of LOAD_FILES) {
    vm.runInContext(fs.readFileSync(path.join(root, rel), 'utf8'), ctx, { filename: rel });
  }
  return ctx;
}

function test(name, fn) {
  try {
    fn();
    results.push({ name, passed: true });
    console.log('PASS', name);
  } catch (e) {
    results.push({ name, passed: false, error: e.stack });
    console.error('FAIL', name, e.stack);
  }
}

function markCompleted(c, sid, kid) {
  const now = new Date().toISOString();
  if (sid === 'english') {
    const ctx = c.CourseContent.context('K:' + kid);
    ctx.completedAt = now;
    ctx.teaching = Object.assign({}, ctx.teaching || {}, { selfCheckedAt: now, selfCheck: 'understood' });
    c.Store.save(true);
    return;
  }
  const api = c.SubjectLearning.get(sid);
  const ctx = api.context(kid);
  ctx.completedAt = now;
  ctx.conceptReview = { value: 'understood', at: now };
  c.Store.save(true);
}

const PILOT_V2 = {
  biology: ['BIO-CELL-0001', 'BIO-CELL-0002', 'BIO-CELL-0003', 'BIO-CELL-0004', 'BIO-CELL-0005'],
  chemistry: ['CHEM-BASE-0001', 'CHEM-BASE-0002', 'CHEM-BASE-0003', 'CHEM-BASE-0004', 'CHEM-BASE-0005'],
  physics: ['PHY-BASE-0001', 'PHY-BASE-0002', 'PHY-BASE-0003', 'PHY-BASE-0004', 'PHY-BASE-0005'],
  math: ['MATH-LOGIC-0001', 'MATH-LOGIC-0002', 'MATH-LOGIC-0003', 'MATH-LOGIC-0004', 'MATH-LOGIC-0005'],
  english: ['GRAM-0001', 'GRAM-0002', 'GRAM-0003', 'GRAM-0004', 'GRAM-0005'],
  chinese: ['CHI-LOGIC-L01', 'CHI-LOGIC-L02', 'CHI-LOGIC-L03', 'CHI-LOGIC-L04', 'CHI-LOGIC-L05']
};

test('基础课前置课序调整生效（显微镜/氧化还原/测量误差）', () => {
  const c = makeRuntime();
  const bioOrder = c.Subjects.curriculumOrder('biology');
  assert.equal(bioOrder.indexOf('BIO-CELL-0001'), 0);
  assert.equal(bioOrder.indexOf('BIO-CELL-0002'), 1);
  assert.equal(bioOrder.indexOf('BIO-EXPT-0001'), 2, '高倍显微镜应前置至生物第 3 课');

  const chemOrder = c.Subjects.curriculumOrder('chemistry');
  assert.equal(chemOrder.indexOf('CHEM-BASE-0003'), 2);
  assert.equal(chemOrder.indexOf('CHEM-BASE-0004'), 3, '化合价与氧化还原基础应前置至化学第 4 课');

  const phyOrder = c.Subjects.curriculumOrder('physics');
  assert.equal(phyOrder.indexOf('PHY-BASE-0005'), 4);
  assert.equal(phyOrder.indexOf('PHY-EXP-0001'), 5, '长度测量与误差分析应前置至物理第 6 课');
});

test('六科 30 节试点课全部标记 v2 且每道随堂/重测题均零静态超纲', () => {
  const c = makeRuntime();
  let totalChecked = 0;
  for (const [sid, kids] of Object.entries(PILOT_V2)) {
    for (const kid of kids) {
      const pv = c.Subjects.practiceVersion(sid, kid);
      assert.ok(pv === 'v2' || pv === 'v4', `${sid}/${kid} 应为 practice_version='v2' 或 'v4'，实际 ${pv}`);
      const pos = c.Subjects.curriculumPosition(sid, kid);
      assert.ok(pos >= 0, `${sid}/${kid} 应在统一课表中`);
      const pool = c.Subjects.newQuestionPool(sid, kid);
      assert.ok(pool.length >= 4, `${sid}/${kid} 至少应有 4 道必做+重测题，实际 ${pool.length}`);
      const reqCount = pool.filter(q => q.role === 'required').length;
      const retCount = pool.filter(q => q.role === 'retest').length;
      assert.ok(reqCount >= 2 && reqCount <= 6, `${sid}/${kid} 必做题数应为 2–6，实际 ${reqCount}`);
      assert.ok(retCount >= 2, `${sid}/${kid} 重测题数应 >= 2，实际 ${retCount}`);
      for (const q of pool) {
        totalChecked += 1;
        assert.ok(q.role !== 'routed' && q.routed !== true, `${q.id} 为迁移题，不应滞留在原课池`);
        assert.ok(Array.isArray(q.tested_knowledge_ids) && q.tested_knowledge_ids.length >= 1, `${q.id} 缺少 tested_knowledge_ids`);
        assert.ok(q.tested_knowledge_ids.includes(kid), `${q.id} 的 tested_knowledge_ids 必须包含本课 ${kid}`);
        assert.ok(typeof q.unlock_order === 'number' && q.unlock_order <= pos,
          `${q.id} unlock_order=${q.unlock_order} 超过本课排位 ${pos}`);
        const info = c.Subjects.questionUnlockInfo(sid, q, { mode: 'curriculum', atKid: kid });
        assert.equal(info.unlocked, true, `${q.id} 在本课排位处应当已解锁`);
      }
    }
  }
  assert.ok(totalChecked >= 150, `应核验至少 150 道 v2 课内题，实际 ${totalChecked}`);
});

test('静态编排跨点综合池：原课清退、历史 ID 仍可查、按 unlock_kid 精准挂载', () => {
  const c = makeRuntime();
  const routedAll = Object.values(c.UNIFIED_LESSONS.routed_questions || {});
  assert.ok(routedAll.length >= 35, `期望至少 35 道跨点综合迁移题，实际 ${routedAll.length}`);

  // 1) 生物第 1 课的显微镜题 BIO-CELL-0001-P03 已移出第 1 课，挂载到第 3 课 BIO-EXPT-0001
  const bioApi = c.SubjectLearning.get('biology');
  assert.ok(!bioApi.requiredQuestionIds('BIO-CELL-0001').includes('BIO-CELL-0001-P03'), '显微镜题不应出现在生物第 1 课必做中');
  assert.ok(!c.Subjects.retestQuestionsForLesson('biology', 'BIO-CELL-0001').some(q => q.id === 'BIO-CELL-0001-P03'));
  const bioP03 = c.Subjects.newQuestionById('BIO-CELL-0001-P03');
  assert.ok(bioP03 && bioP03.routed === true, '历史题目 ID 仍可由 newQuestionById 查到');
  assert.equal(bioP03.unlock_kid, 'BIO-EXPT-0001');
  assert.ok(c.Subjects.routedQuestionsForUnlock('biology', 'BIO-EXPT-0001').some(q => q.id === 'BIO-CELL-0001-P03'));

  // 2) 化学第 1 课跨模块高考综合题 CHEM-BASE-0001-P01 已移出第 1 课
  const chemApi = c.SubjectLearning.get('chemistry');
  assert.ok(!chemApi.requiredQuestionIds('CHEM-BASE-0001').includes('CHEM-BASE-0001-P01'));
  const chemP01 = c.Subjects.newQuestionById('CHEM-BASE-0001-P01');
  assert.ok(chemP01 && chemP01.routed === true && chemP01.unlock_order > c.Subjects.curriculumPosition('chemistry', 'CHEM-BASE-0001'));

  // 3) 物理第 1 课锚点 ID（P01/P02/P05）保持不动，第 4 课超前动能定理题 PHY-BASE-0004-P02 已迁出
  const phyApi = c.SubjectLearning.get('physics');
  assert.deepEqual(Array.from(phyApi.requiredQuestionIds('PHY-BASE-0001')), ['PHY-BASE-0001-P01', 'PHY-BASE-0001-P02', 'PHY-BASE-0001-P05']);
  assert.ok(!phyApi.requiredQuestionIds('PHY-BASE-0004').includes('PHY-BASE-0004-P02'));
  assert.ok(c.Subjects.newQuestionById('PHY-BASE-0004-P02').routed === true);
  assert.ok(c.Subjects.newQuestionById('PHY-BASE-0002-P04').routed === true);

  // 4) 数学与英语超纲题迁出校验
  assert.ok(!c.SubjectLearning.get('math').requiredQuestionIds('MATH-LOGIC-0004').includes('MATH-LOGIC-0004-P04'));
  assert.ok(c.Subjects.newQuestionById('MATH-LOGIC-0004-P04').routed === true);
  assert.ok(!c.Subjects.newQuestionPool('english', 'GRAM-0002').some(q => q.id === 'GRAM-0002-P05'));
  assert.ok(c.Subjects.newQuestionById('GRAM-0002-P05').routed === true);
  assert.ok(c.Subjects.newQuestionById('GRAM-0004-P05').routed === true);
});

test('动态解锁引擎：QBank5 多考点进度判定与复习抽题防超纲', () => {
  const c = makeRuntime();
  assert.ok(c.QBank5.all().length >= 479, 'QBank5 题库总量不应回退低于基线 479');
  assert.equal(c.QBank5.all().length, c.QUESTION_BANK5.questions.length, 'QBank5.all() 应完整映射 QUESTION_BANK5.questions');
  const g2022 = c.QBank5.all().find(q => q.id === 'GAOKAO-CHEM-2022-01');
  const g2023 = c.QBank5.all().find(q => q.id === 'GAOKAO-CHEM-2023-01');
  assert.ok(g2022 && g2023);
  assert.ok(c.QBank5.testedKnowledgeIds(g2022).length > 1, 'GAOKAO-CHEM-2022-01 应具备多考点标注');
  assert.ok(g2022.unlock_order > c.Subjects.curriculumPosition('chemistry', 'CHEM-BASE-0001'));

  // 仅学完 CHEM-BASE-0001：单考点真题 GAOKAO-CHEM-2023-01 已解锁，跨模块 GAOKAO-CHEM-2022-01 未解锁
  const onlyBase1 = { 'CHEM-BASE-0001': true };
  const unlockedIds = c.QBank5.unlocked('chemistry', onlyBase1).map(q => q.id);
  assert.ok(unlockedIds.includes('GAOKAO-CHEM-2023-01'), '纯单考点真题应解锁');
  assert.ok(!unlockedIds.includes('GAOKAO-CHEM-2022-01'), '跨模块多考点真题不得提前解锁');

  const near = c.QBank5.lockedNear('chemistry', onlyBase1, 8);
  const near2022 = near.find(x => x.question.id === 'GAOKAO-CHEM-2022-01');
  assert.ok(near2022 && near2022.progress.missing.length >= 1, 'lockedNear 应准确报出缺少的后续课程');

  // 复习换题抽题：只学完 CHEM-BASE-0001 时，绝不抽出跨模块真题 GAOKAO-CHEM-2022-01
  markCompleted(c, 'chemistry', 'CHEM-BASE-0001');
  const chemCtx = c.SubjectLearning.get('chemistry').context('CHEM-BASE-0001');
  const revChem = c.Subjects.buildReviewQuestions('chemistry', 'CHEM-BASE-0001', chemCtx);
  assert.ok(revChem.length >= 2);
  assert.ok(!revChem.some(q => q.id === 'GAOKAO-CHEM-2022-01'), '复习抽题不得提前漏出未解锁跨模块真题');

  // 生物动态解锁：只学完 BIO-EXPT-0001（未学 BIO-CELL-0001）→ BIO-CELL-0001-P03 仍锁定；两课都学完 → 自动解锁
  const bioP03 = c.Subjects.newQuestionById('BIO-CELL-0001-P03');
  markCompleted(c, 'biology', 'BIO-EXPT-0001');
  const lockedInfo = c.Subjects.questionUnlockInfo('biology', bioP03, { mode: 'learned' });
  assert.equal(lockedInfo.unlocked, false);
  assert.deepEqual(Array.from(lockedInfo.missing), ['BIO-CELL-0001']);

  markCompleted(c, 'biology', 'BIO-CELL-0001');
  const unlockedInfo = c.Subjects.questionUnlockInfo('biology', bioP03, { mode: 'learned' });
  assert.equal(unlockedInfo.unlocked, true);
  assert.deepEqual(Array.from(unlockedInfo.missing), []);

  // BIO-EXPT-0001 复习抽题在两课均完成后可拉入已解锁跨点综合题 BIO-CELL-0001-P03
  const exptCtx = c.SubjectLearning.get('biology').context('BIO-EXPT-0001');
  // 先修解锁与本课稳固是两个条件。只标结课且无独立样本时先复核核心，再以真实首学样本验证综合迁移。
  assert.ok(!c.Subjects.buildReviewQuestions('biology', 'BIO-EXPT-0001', exptCtx).some(q => q.reviewSource === 'routed-synthesis'));
  for (const q of c.Subjects.newQuestionPool('biology', 'BIO-EXPT-0001').filter(x => x.role !== 'retest')) {
    exptCtx.responses[q.id] = { correct: true, graded: true, snapshot: q };
  }
  const revExpt = c.Subjects.buildReviewQuestions('biology', 'BIO-EXPT-0001', exptCtx);
  assert.ok(revExpt.some(q => q.id === 'BIO-CELL-0001-P03' && q.reviewSource === 'routed-synthesis'),
    '学完前置两课后，显微镜复习应动态解锁并纳入跨点综合题 BIO-CELL-0001-P03');
});

test('TopicTest：专题防超纲过滤、onlyLearned 开关与已学动态解锁测（unlocked）', () => {
  const c = makeRuntime();
  // 1) 化学 BASE 专题真题模式：应自动过滤跨模块真题 GAOKAO-CHEM-2022-01
  const chemReal = c.TopicTest.assemble('chemistry', 'BASE', { mode: 'real' });
  assert.ok(!chemReal.questions.some(q => q.id === 'GAOKAO-CHEM-2022-01'), '化学 BASE 专题真题测不得包含跨模块超纲真题');
  assert.ok(chemReal.unlockMeta && chemReal.unlockMeta.filteredOut > 0, 'unlockMeta 应如实记录被拦截的跨模块题数');

  // 2) 未学任何生物课时：onlyLearned=true 与 mode='unlocked' 均拒绝出未学题
  const bioLocked = c.TopicTest.assemble('biology', 'CELL', { mode: 'topic', onlyLearned: true });
  assert.equal(bioLocked.ok, false);
  const bioUnlockedEmpty = c.TopicTest.assemble('biology', '', { mode: 'unlocked' });
  assert.equal(bioUnlockedEmpty.ok, false);

  // 3) 学完 BIO-CELL-0001 + BIO-CELL-0002 + BIO-EXPT-0001 后开启「已学动态解锁测」
  markCompleted(c, 'biology', 'BIO-CELL-0001');
  markCompleted(c, 'biology', 'BIO-CELL-0002');
  markCompleted(c, 'biology', 'BIO-EXPT-0001');
  const bioUnlocked = c.TopicTest.assemble('biology', '', { mode: 'unlocked', count: 10 });
  assert.equal(bioUnlocked.ok, true);
  assert.ok(bioUnlocked.questions.length > 0);
  assert.ok(bioUnlocked.questions.some(q => q.id === 'BIO-CELL-0001-P03' && q.sourceKind === 'routed'),
    '已学动态解锁测应优先纳入已解锁跨点综合题 BIO-CELL-0001-P03');
  for (const q of bioUnlocked.questions) {
    const info = c.Subjects.questionUnlockInfo('biology', q, { mode: 'learned' });
    assert.equal(info.unlocked, true, `已学动态解锁测中每题均须已解锁，失败题: ${q.id}`);
  }
  assert.ok(bioUnlocked.unlockMeta.learnedCount === 3);
  assert.ok(bioUnlocked.unlockMeta.unlockedSynthesisCount >= 1);

  // 4) 端到端 start + answer
  const started = c.TopicTest.start('biology', '', { mode: 'unlocked', count: 8 });
  assert.equal(started.ok, true);
  assert.equal(started.run.kind, 'unlocked');
  assert.equal(started.run.onlyLearned, true);
  const q0 = started.run.questions[0];
  const ans = c.TopicTest.answer(started.run.id, q0.id, q0.answer);
  assert.equal(ans.ok, true);
  assert.equal(ans.response.correct, true);
});

test('UI 与 index.html 接线校验（含不破坏 questionBank.js 缓存串契约）', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('js/data/questionBank.js?v=20260920-2'), '必须保持 questionBank.js 原缓存串');
  for (const asset of ['js/data/questionBank5.js', 'js/data/unifiedLessons.js', 'js/core/subjects.js', 'js/core/qbank5.js', 'js/core/topic_test.js', 'js/ui/pages-library.js', 'js/ui/pages-physics.js', 'js/ui/pages-topic-test.js']) {
    const re = new RegExp(asset.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\?v=(\\d{8})[\\w.-]*');
    const m = html.match(re);
    assert.ok(m && Number(m[1]) >= 20261121, `${asset} 应已更新为 >= 20261121 的 ?v= 缓存串`);
  }
  const libSrc = fs.readFileSync(path.join(root, 'js/ui/pages-library.js'), 'utf8');
  assert.ok(libSrc.includes('function v2Badge') && libSrc.includes('题库 v2'), '课程库应渲染题库 v2 徽章');
  const phySrc = fs.readFileSync(path.join(root, 'js/ui/pages-physics.js'), 'utf8');
  assert.ok(phySrc.includes('routed-synthesis') && !phySrc.includes('题库 v2 ·'), '播放器保留跨点来源，编写版本只在目录显示');
  const ttSrc = fs.readFileSync(path.join(root, 'js/ui/pages-topic-test.js'), 'utf8');
  assert.ok(ttSrc.includes("value: 'unlocked'") && ttSrc.includes('onlyLearned') && ttSrc.includes('unlockProgressPanel'), '专题测页应提供已学动态解锁测与进度面板');
});

const failed = results.filter(r => !r.passed);
console.log(`\n[question-tagging-v2] ${results.length - failed.length}/${results.length} 通过`);
if (failed.length) process.exit(1);
