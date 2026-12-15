/* 五科一轮复习排课重排、零遗漏精简、新教材占位与高强度时长上限（up to 960m）回归验证。
 * 运行：node tools/tests/curriculum-round1-plan.cjs */
'use strict';
const assert = require('node:assert/strict');
const { makeRuntime, runScriptCached } = require('./runtime.cjs');

function createCtx() {
  const c = makeRuntime().ctx;
  c.URL = URL;
  for (const name of [
    'data/physics', 'data/math', 'data/chemistry', 'data/biology', 'data/chinese',
    'data/subjectConnections', 'data/unifiedLessons',
    'core/subjects', 'core/review_selector', 'data/importedPapers', 'core/papers',
    'data/physicsChecks', 'core/learning_checks',
    'core/remediation', 'core/study_flow', 'core/mastery', 'core/star_map'
  ]) {
    runScriptCached(c, 'js/' + name + '.js');
  }
  return c;
}

function planOrder(c, sid) {
  return c.Subjects.curriculumOrder(sid);
}

const FIVE_SUBJECTS = ['english', 'math', 'physics', 'chemistry', 'biology'];

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, passed: true });
    console.log('PASS', name);
  } catch (err) {
    results.push({ name, passed: false, error: err.stack });
    console.error('FAIL', name, err.stack);
  }
}

test('高强度每日时长（600 / 720 / 960 分钟）：Store 保留且 StudyFlow 动态扩容单科上限', () => {
  const c = createCtx();
  const s = c.Store.get();
  s.settings.dailyMinutes = 720;
  s.settings.dailyVocabulary = false;
  s.settings.dailyListening = false;
  c.Store.save(true);
  assert.equal(c.Store.get().settings.dailyMinutes, 720);

  const res720 = c.StudyFlow.generate(720, FIVE_SUBJECTS, 'normal', {
    english: 3, math: 3, physics: 3, chemistry: 2, biology: 2
  });
  assert.equal(res720.ok, true);
  const plan720 = res720.plan;
  assert.equal(plan720.budget, 720);
  assert.equal(plan720.minutes, 720);
  const used720 = plan720.items.reduce((sum, it) => sum + (it.minutes || 0), 0);
  assert.ok(plan720.items.length >= 16, '12 小时计划应排入充足新课（实际 ' + plan720.items.length + ' 节）');
  assert.ok(used720 >= 640, '12 小时计划总排课时长应接近目标（实际 ' + used720 + ' 分钟）');

  s.settings.todayOverride = '2026-11-27';
  const res960 = c.StudyFlow.generate(960, FIVE_SUBJECTS, 'normal', {
    english: 3, math: 3, physics: 3, chemistry: 2, biology: 2
  });
  assert.equal(res960.ok, true);
  const plan960 = res960.plan;
  assert.equal(plan960.budget, 960);
  const used960 = plan960.items.reduce((sum, it) => sum + (it.minutes || 0), 0);
  assert.ok(used960 >= 850, '16 小时极限计划不受旧 480/14 项上限卡死（实际 ' + used960 + ' 分钟）');
});

test('化学重排：基础气体实验前置、STRC 连续成块、反向软前置不阻塞原理与有机', () => {
  const c = createCtx();
  const order = planOrder(c, 'chemistry');
  assert.equal(order.length, 193);

  const elemLastIdx = Math.max(...order.map((id, i) => id.startsWith('CHEM-ELEM-') ? i : -1));
  const expt01Idx = order.indexOf('CHEM-EXPT-0001');
  const prin01Idx = order.indexOf('CHEM-PRIN-0001');
  assert.equal(expt01Idx, elemLastIdx + 1, 'CHEM-EXPT-0001 紧接元素化学之后');
  assert.ok(expt01Idx < prin01Idx, '基础实验在反应原理之前');

  let strcRuns = 0;
  let inStrc = false;
  for (const id of order) {
    const isStrc = id.startsWith('CHEM-STRC-');
    if (isStrc && !inStrc) { strcRuns += 1; inStrc = true; }
    else if (!isStrc) { inStrc = false; }
  }
  assert.equal(strcRuns, 1, '物质结构与性质 STRC 收拢为 1 个连续大专题，消除 4 段撕裂');

  // 软前置校验：CHEM-PRIN-0005 原先硬依赖 CHEM-STRC-0016，现只需本模块前置完成即可解锁
  const chem = c.SubjectLearning.get('chemistry');
  const missingBefore = chem.prerequisites('CHEM-PRIN-0005');
  assert.ok(!missingBefore.includes('CHEM-STRC-0016'), '软前置 CHEM-STRC-0016 不列入硬阻塞');
  for (const mid of missingBefore) {
    chem.context(mid).completedAt = '2026-11-25T10:00:00Z';
  }
  assert.equal(chem.prerequisites('CHEM-PRIN-0005').length, 0, 'CHEM-PRIN-0005 不被后置的 CHEM-STRC-0016 反向死锁');
});

test('零遗漏精简与防自环前置透传：CHEM-PRIN-0009 并入 0010 后 0010 正常解锁', () => {
  const c = createCtx();
  const sk = c.Subjects.skippedInfo('chemistry', 'CHEM-PRIN-0009');
  assert.ok(sk && sk.into === 'CHEM-PRIN-0010');
  const merged = c.Subjects.mergedInto('chemistry', 'CHEM-PRIN-0010');
  assert.ok(merged.some(m => m.id === 'CHEM-PRIN-0009'));

  const chem = c.SubjectLearning.get('chemistry');
  for (const mid of chem.prerequisites('CHEM-PRIN-0010')) {
    assert.notEqual(mid, 'CHEM-PRIN-0009', '已归并课 CHEM-PRIN-0009 不作为直接阻塞项暴露');
    assert.notEqual(mid, 'CHEM-PRIN-0010', '宿主课前置透传不产生自环');
    chem.context(mid).completedAt = '2026-11-25T10:00:00Z';
  }
  assert.equal(chem.prerequisites('CHEM-PRIN-0010').length, 0, '宿主课 CHEM-PRIN-0010 透传前置完成后直接解锁');
});

test('物理实验与压轴模型归位章节末 + 误点未作答课不劫持排程', () => {
  const c = createCtx();
  const order = planOrder(c, 'physics');
  assert.equal(order.length, 196);
  assert.equal(order.indexOf('PHY-EXP-0001'), order.indexOf('PHY-BASE-0005') + 1, '误差与有效数字实验紧跟物理基础末');
  const emStart = order.indexOf('PHY-EM-0001');
  for (const synId of ['PHY-MECH-0038', 'PHY-MECH-0039', 'PHY-MECH-0045', 'PHY-EXP-0007', 'PHY-SYN-0001']) {
    assert.ok(order.indexOf(synId) >= 0 && order.indexOf(synId) < emStart, synId + ' 归位到电磁学开启前的力学章节末');
  }

  // 模拟用户已学完 PHY-BASE-0001，但误点预览了第 100+ 课 PHY-THERM-0001（无实质作答）
  const phy = c.SubjectLearning.get('physics');
  phy.context('PHY-BASE-0001').completedAt = '2026-11-25T08:00:00Z';
  phy.context('PHY-THERM-0001'); // 初始化空 context，无实质学习动作
  phy.state().lastLesson = 'PHY-THERM-0001';

  const nextLesson = phy.next();
  assert.equal(nextLesson.id, 'PHY-BASE-0002', '误点预览的未作答远端课不劫持下一课排程');

  // 若确实有实质学习进度，则正常续学
  phy.context('PHY-BASE-0003').readDone = true;
  phy.state().lastLesson = 'PHY-BASE-0003';
  assert.equal(phy.next().id, 'PHY-BASE-0003', '有实质进度的在学课正常续学');
});

test('数学立几斜二测归位 & 英语四波交错排课、核心词块解锁与非重复 FILL-0007 保留', () => {
  const c = createCtx();
  const mathOrder = planOrder(c, 'math');
  assert.equal(mathOrder.indexOf('MATH-GEO-0018'), mathOrder.indexOf('MATH-GEO-0002') + 1, '斜二测直观图紧接表面积与体积');

  const s = c.Store.get();
  s.settings.dailyVocabulary = false;
  s.settings.dailyListening = false;

  for (const vid of ['VOC-0028', 'VOC-0026', 'VOC-0020', 'VOC-0025', 'VOC-0021', 'VOC-0022']) {
    assert.equal(c.Engine.dailyKnowledgeEnabled(vid), true, '关背词开关时仍保留高频词组/写作句块课 ' + vid);
  }
  assert.equal(c.Engine.dailyKnowledgeEnabled('VOC-0001'), false, '普通词表课仍受背词开关控制');

  assert.equal(c.Subjects.skippedInfo('english', 'FILL-0007'), null, 'FILL-0007 名词复数与所有格无独立语法课覆盖，严禁误删');
  assert.equal(c.Subjects.skippedInfo('english', 'FILL-0001'), null, 'FILL-0001 语填总纲策略保留为主课');
  assert.ok(c.Subjects.skippedInfo('english', 'FILL-0002'), '同源重复语法填空单考点课 FILL-0002 并入对应语法主课 GRAM-0010');

  const engActive = planOrder(c, 'english').filter(id => c.Engine.dailyKnowledgeEnabled(id) && !c.Subjects.skippedInfo('english', id));
  assert.equal(engActive.length, 124, '英语精简后主线活跃课为 124 节');
  const firstWriteIdx = engActive.findIndex(id => id.startsWith('WRITE-'));
  assert.ok(engActive.indexOf('READ-0001') > 0 && engActive.indexOf('READ-0001') < 20, '阅读理解提前至第 15 节左右介入');
  assert.ok(firstWriteIdx > 0 && firstWriteIdx <= 35, '写作基础句法提前至第 35 节内介入');
  assert.ok(engActive.indexOf('WRITE-0035') > 0 && engActive.indexOf('WRITE-0035') < 50, '应用文信函（WRITE-0035）提前至前 50 节内介入');
  assert.ok(engActive.indexOf('WRITE-0029') > 0 && engActive.indexOf('WRITE-0029') < 80, '读后续写（WRITE-0029）提前至中段介入，不再压底');
});

test('19 节新教材 / 新高考占位课完整性：锚点真实存在且 Subjects.chapters 保留 sec.planned', () => {
  const c = createCtx();
  let totalPlanned = 0;
  let totalInChapters = 0;
  for (const sid of FIVE_SUBJECTS) {
    const planned = c.Subjects.plannedLessons(sid);
    const idSet = new Set(planOrder(c, sid));
    for (const pl of planned) {
      totalPlanned += 1;
      assert.ok(idSet.has(pl.insert_after), sid + ' 占位课 ' + pl.id + ' 的锚点 ' + pl.insert_after + ' 必须存在于主课表');
      assert.ok(Array.isArray(pl.key_points) && pl.key_points.length >= 2, pl.id + ' 须含具体细分考点清单');
    }
    for (const ch of c.Subjects.chapters(sid)) {
      for (const sec of (ch.sections || [])) {
        if (Array.isArray(sec.planned)) totalInChapters += sec.planned.length;
      }
    }
  }
  assert.equal(totalPlanned, 19, '五科共排入 19 节新教材/新高考待补占位课');
  assert.equal(totalInChapters, 19, 'Subjects.chapters 完整透传全部 19 节占位课供课程库原位展示');
});

test('认知专注连堂块 (scheduleVersion 6 · 两梯队先已备后常规 + 单块4节封顶 + 以旧带新)', () => {
  const c = createCtx();
  const six = ['english', 'math', 'physics', 'chemistry', 'biology', 'chinese'];

  // 1) 同梯队下 480m 六科均衡：每块连堂 2 节、相邻块不同科且优先切换认知模态
  c.Subjects.isV4 = () => false;
  const modOf = { physics: 'quant', math: 'quant', english: 'language', chinese: 'language', chemistry: 'science', biology: 'science' };
  const p480 = c.StudyFlow.generate(480, six, 'normal').plan;
  assert.equal(p480.scheduleVersion, 6);
  const blocks = [];
  for (const it of p480.items) {
    assert.ok(it.focusBlock && it.focusBlock.id, '新课项必须携带 focusBlock 元数据');
    if (!blocks.length || blocks[blocks.length - 1].id !== it.focusBlock.id) {
      blocks.push({ id: it.focusBlock.id, subject: it.subject, modality: it.focusBlock.modality, items: [it] });
    } else {
      blocks[blocks.length - 1].items.push(it);
    }
  }
  assert.ok(blocks.length >= 6, '480m 六科应至少覆盖 6 个完整专注块（实际 ' + blocks.length + '）');
  assert.ok(blocks.slice(0, 6).every(b => b.items.length === 2), '前 6 个专注块须为 2 节同科连堂：' + JSON.stringify(blocks.slice(0, 6).map(b => b.subject + 'x' + b.items.length)));
  for (let i = 1; i < blocks.length; i++) {
    assert.notEqual(blocks[i].subject, blocks[i - 1].subject, '相邻专注块不得同科连撞');
  }
  // 前 4 个块严格实现 quant <-> language 交替（物理→英语→数学→语文）
  assert.notEqual(modOf[blocks[0].subject], modOf[blocks[1].subject], '第 1 与第 2 专注块须切换认知模态');
  assert.notEqual(modOf[blocks[1].subject], modOf[blocks[2].subject], '第 2 与第 3 专注块须切换认知模态');
  assert.notEqual(modOf[blocks[2].subject], modOf[blocks[3].subject], '第 3 与第 4 专注块须切换认知模态');

  // 2) 同梯队「以旧带新」：同科复习按课号正序紧接同科新课、重难点学科优先 + 文理交替、且与 sortDueCourses 双页排序一致
  const c2 = createCtx();
  c2.Subjects.isV4 = () => false;
  c2.REVIEW_BRIEFS = { by_lesson: {} };
  const mathApi = c2.SubjectLearning.get('math');
  const chemApi = c2.SubjectLearning.get('chemistry');
  const bioApi = c2.SubjectLearning.get('biology');
  // 故意乱序写入上下文，验证科内严格按课号正序
  for (const mk of ['MATH-LOGIC-0002', 'MATH-LOGIC-0001']) {
    const mc = mathApi.context(mk);
    mc.completedAt = '2026-11-24T08:00:00Z';
    mc.dueDate = mathApi.dayKey();
    mc.round = 1;
    mc.responses = { [mk + '-P01']: { correct: false } };
  }
  for (const ek of ['GRAM-0003', 'GRAM-0001', 'GRAM-0002']) {
    const ec = c2.CourseContent.context('K:' + ek);
    ec.completedAt = '2026-11-24T08:00:00Z';
    ec.dueDate = mathApi.dayKey();
    ec.round = 1;
    ec.responses = { [ek + '-P01']: { correct: false }, [ek + '-P02']: { correct: false } };
  }
  for (const ck of ['CHEM-BASE-0002', 'CHEM-BASE-0001']) {
    const cc = chemApi.context(ck);
    cc.completedAt = '2026-11-24T08:00:00Z';
    cc.dueDate = mathApi.dayKey();
    cc.round = 1;
    cc.responses = { [ck + '-P01']: { correct: false } };
  }
  {
    const bc = bioApi.context('BIO-CELL-0001');
    bc.completedAt = '2026-11-24T08:00:00Z';
    bc.dueDate = mathApi.dayKey();
    bc.round = 1;
  }
  const pRev = c2.StudyFlow.generate(480, six, 'normal').plan;
  const revItems = pRev.items.filter(x => c2.StudyFlow.isReview(x));
  assert.equal(revItems.length, 8, '默认无复习上限时应排入全部 8 节到期复习');
  // 英语（3 巩固 6 错）负担最重且为语言模态，须首块出战，且 3 节严格 GRAM-0001 -> 0002 -> 0003 正序并紧接英语新课
  assert.equal(pRev.items[0].subject, 'english');
  assert.deepEqual(
    Array.from(pRev.items.slice(0, 3), x => x.kid),
    ['GRAM-0001', 'GRAM-0002', 'GRAM-0003'],
    '同科复习必须严格按大纲课号正序排列'
  );
  assert.equal(pRev.items[3].subject, 'english', '英语复习后应紧接英语新课实现以旧带新');
  assert.equal(c2.StudyFlow.isReview(pRev.items[3]), false);
  assert.equal(pRev.items[0].focusBlock.id, pRev.items[3].focusBlock.id, '同科复习与衔接新课须同属一个 focusBlock');
  assert.equal(pRev.items[0].focusBlock.mode, 'review-to-new');
  // 相邻复习学科块须文理/认知模态交替（不会再出现 生物->物理->化学 连撞）
  const revBlocks = [];
  for (const it of pRev.items) {
    if (!it.focusBlock || !it.focusBlock.reviewCount) continue;
    if (!revBlocks.length || revBlocks[revBlocks.length - 1].id !== it.focusBlock.id) {
      revBlocks.push({ id: it.focusBlock.id, subject: it.subject, modality: it.focusBlock.modality });
    }
  }
  assert.equal(revBlocks.length, 4, '应形成 4 个含复习的学科块');
  for (let i = 1; i < revBlocks.length; i++) {
    assert.notEqual(revBlocks[i].modality, revBlocks[i - 1].modality, '相邻含复习学科块须切换认知模态: ' + JSON.stringify(revBlocks));
  }
  // sortDueCourses（待复习页）与 StudyFlow.generate（今天页）学科与课号顺序完全一致
  const dueFlat = Array.from(revItems, x => ({ subject: x.subject, id: x.kid, consolidate: x.reviewKind === 'consolidate', wrongCount: x.wrongCount, started: false }));
  const sortedDue = c2.StudyFlow.sortDueCourses(dueFlat.slice().reverse());
  assert.deepEqual(Array.from(sortedDue, x => x.id), Array.from(revItems, x => x.kid), '待复习页 sortDueCourses 必须与今天页复习顺序完全一致');

  const newItems = pRev.items.filter(x => !c2.StudyFlow.isReview(x));
  const mathNew = newItems.filter(x => x.subject === 'math').length;
  const engNew = newItems.filter(x => x.subject === 'english').length;
  assert.ok(mathNew >= 1 && engNew >= 1, '到期复习不得饿死数学/英语新课（mathNew=' + mathNew + ', engNew=' + engNew + '）');

  // 2b) 极短预算 / minimum 模式下：新课绝不挤占他科到期复习
  const pTight = c2.StudyFlow.generate(48, six, 'normal').plan;
  assert.ok(pTight.items.every(x => c2.StudyFlow.isReview(x)), '预算仅够容纳到期复习时，新课绝不得挤占他科到期复习');

  // 2c) 复习课已开始/已完成后触发重排：不得残留旧块时长，不得 ID 撞车或跨科混块
  const cRe = createCtx();
  const reMath = cRe.SubjectLearning.get('math');
  const reChem = cRe.SubjectLearning.get('chemistry');
  for (const ek of ['GRAM-0001', 'GRAM-0002', 'GRAM-0003']) {
    const ec = cRe.CourseContent.context('K:' + ek);
    ec.completedAt = '2026-11-24T08:00:00Z';
    ec.dueDate = reMath.dayKey();
    ec.round = 1;
    ec.responses = { [ek + '-P01']: { correct: false } };
  }
  for (const ck of ['CHEM-BASE-0001', 'CHEM-BASE-0002']) {
    const cc = reChem.context(ck);
    cc.completedAt = '2026-11-24T08:00:00Z';
    cc.dueDate = reMath.dayKey();
    cc.round = 1;
    cc.responses = { [ck + '-P01']: { correct: false } };
  }
  {
    const mc = reMath.context('MATH-LOGIC-0002');
    mc.completedAt = '2026-11-24T08:00:00Z';
    mc.dueDate = reMath.dayKey();
    mc.round = 1;
    mc.responses = { 'MATH-LOGIC-0002-P01': { correct: false } };
  }
  const initPlan = cRe.StudyFlow.generate(480, six, 'normal').plan;
  // 模拟：英语 GRAM-0003 复习已开始、数学 MATH-LOGIC-0002 复习已开始、化学 CHEM-BASE-0001 复习已完成
  const enRevItem = initPlan.items.find(x => x.kid === 'GRAM-0003' && cRe.StudyFlow.isReview(x));
  const mathRevItem = initPlan.items.find(x => x.kid === 'MATH-LOGIC-0002' && cRe.StudyFlow.isReview(x));
  const chemDoneItem = initPlan.items.find(x => x.kid === 'CHEM-BASE-0001' && cRe.StudyFlow.isReview(x));
  assert.ok(enRevItem && mathRevItem && chemDoneItem, '初始计划应包含英/数/化三科到期复习');
  assert.equal(cRe.StudyFlow.beginReview(enRevItem).ok, true);
  assert.equal(cRe.StudyFlow.beginReview(mathRevItem).ok, true);
  assert.equal(cRe.StudyFlow.beginReview(chemDoneItem).ok, true);
  reChem.context('CHEM-BASE-0001').completedAt = new Date().toISOString();
  reChem.context('CHEM-BASE-0001').dueDate = reMath.dayKey(3);
  const rePlan = cRe.StudyFlow.generate(480, six, 'normal').plan;
  assert.equal(cRe.StudyFlow.needsRepair(rePlan), false, '重排后的计划不应存在任何损坏的专注块');
  const seenBlocks = new Map();
  let prevFid = '';
  for (const it of rePlan.items) {
    if (!it.focusBlock) { prevFid = ''; continue; }
    const fid = it.focusBlock.id;
    if (fid !== prevFid) {
      assert.equal(seenBlocks.has(fid), false, '专注块 ID 不得重排撞车或被打断: ' + fid);
      seenBlocks.set(fid, { subject: it.subject, sum: 0, count: 0, declaredMins: it.focusBlock.minutes, declaredSize: it.focusBlock.size });
      prevFid = fid;
    }
    const rec = seenBlocks.get(fid);
    assert.equal(rec.subject, it.subject, '同一专注块绝不可混入不同学科: ' + fid + ' ' + rec.subject + ' vs ' + it.subject);
    rec.sum += it.minutes;
    rec.count += 1;
  }
  for (const [fid, rec] of seenBlocks.entries()) {
    assert.equal(rec.declaredMins, rec.sum, '专注块 ' + fid + ' 声明分钟数须严格等于实际课程之和');
    assert.equal(rec.declaredSize, rec.count, '专注块 ' + fid + ' 声明节数须严格等于实际课数');
  }
  // 校验 needsRepair 能精准识别旧版限流脏计划与跨科/错时长专注块
  assert.equal(cRe.StudyFlow.needsRepair(Object.assign({}, rePlan, { reviewCap: 6 })), true, '应识别旧版 reviewCap 限流计划');
  const brokenCross = JSON.parse(JSON.stringify(rePlan));
  if (brokenCross.items.length >= 2) {
    brokenCross.items[0].focusBlock = { id: 'fb-2', index: 2, size: 2, minutes: 66 };
    brokenCross.items[1].focusBlock = { id: 'fb-2', index: 2, size: 2, minutes: 66 };
    brokenCross.items[0].subject = 'chemistry';
    brokenCross.items[1].subject = 'math';
    assert.equal(cRe.StudyFlow.needsRepair(brokenCross), true, '应识别跨科混块或时长不匹配的损坏计划');
  }

  // 2d) 两梯队先已备后常规 + 单块最多 4 节封顶（防 6 节复习+新课爆成 7 节巨块）
  const cTier = createCtx();
  const tMath = cTier.SubjectLearning.get('math');
  const mathDueKids = ['MATH-LOGIC-0001', 'MATH-LOGIC-0002', 'MATH-LOGIC-0003', 'MATH-LOGIC-0004', 'MATH-LOGIC-0005', 'MATH-LOGIC-0006'];
  for (const mk of mathDueKids) {
    const mc = tMath.context(mk);
    mc.completedAt = '2026-11-24T08:00:00Z';
    mc.dueDate = tMath.dayKey();
    mc.round = 1;
    mc.responses = { [mk + '-P01']: { correct: false } };
  }
  cTier.REVIEW_BRIEFS = {
    by_lesson: {
      'MATH-LOGIC-0001': { rounds: { '2': { headline: 't1' } } },
      'MATH-LOGIC-0002': { rounds: { '2': { headline: 't2' } } },
      'MATH-LOGIC-0005': { rounds: { '2': { headline: 't5' } } },
      'MATH-LOGIC-0006': { rounds: { '2': { headline: 't6' } } }
    }
  };
  const pTier = cTier.StudyFlow.generate(480, six, 'normal').plan;
  const tierBlocks = cTier.StudyFlow.focusBlocks(pTier);
  assert.ok(tierBlocks.every(b => b.items.length <= 4), '任意专注块不得超过 4 节封顶: ' + JSON.stringify(tierBlocks.map(b => b.id + ':' + b.items.length)));
  const firstMathBlock = tierBlocks.find(b => b.subject === 'math');
  assert.ok(firstMathBlock && firstMathBlock.tier === 'prepared' && firstMathBlock.items.length === 4, '数学 4 节已备复习应独立成 4 节已备块，不再硬塞新课与常规复习');
  assert.ok(firstMathBlock.items.every(x => cTier.StudyFlow.isReview(x) && cTier.StudyFlow.isAiPrepared(x)), '首批数学专注块内须全为已备复习课');
  const firstRegularIdx = tierBlocks.findIndex(b => b.tier === 'regular');
  const lastPreparedIdx = tierBlocks.map(b => b.tier).lastIndexOf('prepared');
  assert.ok(firstRegularIdx > lastPreparedIdx, '所有已备/精讲专注块须严格排在常规专注块之前');

  // 3) 短预算自动降级为单节轮转防饿死（60m 双科必须两科都排入）
  const cShort = createCtx();
  const p60 = cShort.StudyFlow.generate(60, ['physics', 'english'], 'normal').plan;
  const shortSubjs = new Set(p60.items.map(x => x.subject));
  assert.equal(shortSubjs.size, 2, '60 分钟短预算下须自动降级单节块，同时覆盖两科不饿死');

  // 4) 中途已完成 1 节物理新课后触发重排，自动续上物理第 2 节构成连堂块
  const cMid = createCtx();
  const phyApi = cMid.SubjectLearning.get('physics');
  const firstPhy = phyApi.next();
  const firstPlan = cMid.StudyFlow.generate(360, six, 'normal').plan;
  // 模拟已完成第 1 节物理新课
  phyApi.context(firstPhy.id).completedAt = new Date().toISOString();
  phyApi.context(firstPhy.id).dueDate = phyApi.dayKey(2);
  const replanned = cMid.StudyFlow.generate(360, six, 'normal').plan;
  assert.equal(replanned.items[0].kid, firstPhy.id, '已完成第 1 节物理保留在首位');
  assert.equal(replanned.items[1].subject, 'physics', '重排后应紧接物理第 2 节构成完整连堂块');
  assert.equal(replanned.items[1].focusBlock.pos, 2);
  assert.equal(replanned.items[1].focusBlock.size, 2);
});

const failed = results.filter(r => !r.passed);
console.log('\n[curriculum-round1-plan] ' + (results.length - failed.length) + '/' + results.length + ' 通过');
if (failed.length) process.exit(1);
