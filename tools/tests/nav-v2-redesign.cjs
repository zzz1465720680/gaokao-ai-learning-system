'use strict';
// docs/33 §2.1 页面与导航改版核心数据与调度层回归测试（纯内存 Node VM，不读桌面端真实存档）
const assert = require('node:assert/strict');
const { makeRuntime, runScriptCached } = require('./runtime.cjs');

function createEnv() {
  const { ctx } = makeRuntime();
  [
    'js/core/exam_methods.js',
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

const ctx = createEnv();
const F = ctx.StudyFlow;
const C = ctx.CourseContent;
const U = ctx.UNIFIED_LESSONS;
const RP = ctx.ReviewPolicy;
const EM = ctx.ExamMethods;
const six = ['chinese', 'math', 'english', 'physics', 'chemistry', 'biology'];
const sumMins = (items) => (items || []).reduce((n, x) => n + (x.minutes || 0), 0);

let passed = 0;
function scenario(name, fn) {
  ctx.Store.resetAll();
  fn();
  passed += 1;
  console.log('PASS', name);
}

function isoDaysAgo(n) {
  return new Date(Date.now() - n * 86400000).toISOString();
}

function completeItem(item) {
  const nowIso = new Date().toISOString();
  const futureDay = ctx.Physics.dayKey(7);
  if (item.kind === 'english-course') {
    const c = C.context('K:' + item.kid);
    c.round = item.round || 1;
    c.completedAt = nowIso;
    c.dueDate = futureDay;
    c.teaching = Object.assign({}, c.teaching, { selfCheckedAt: nowIso });
    return;
  }
  if (item.kind === 'english-material') {
    const mc = C.context('M:' + item.ref);
    mc.round = item.round || 1;
    mc.completedAt = nowIso;
    mc.teaching = Object.assign({}, mc.teaching, { selfCheckedAt: nowIso });
    return;
  }
  if (item.kind === 'physics' || item.kind === 'subject') {
    const api = ctx.SubjectLearning.get(item.subject);
    const sc = api.context(item.kid);
    sc.round = item.round || 1;
    sc.completedAt = nowIso;
    sc.dueDate = futureDay;
    return;
  }
  if (item.kind === 'remediation') {
    const r = ctx.Remediation.state()[item.ref];
    if (r) {
      r.history.push({ startedAt: nowIso, submittedAt: nowIso, correct: true, independent: true });
      r.status = 'resolved';
    }
  }
}

scenario('今日预算覆盖与长期常用模板彻底解耦，次日自动恢复常用模板', () => {
  assert.ok(F.generate(360, six, 'normal').ok);
  const s = ctx.Store.get();
  assert.equal(s.settings.dailyMinutes, 360);
  assert.equal(F.getTodayBudgetState().isTodayOverride, false);
  assert.equal(F.getTodayBudgetState().effectiveMinutes, 360);
  assert.equal(F.getTodayBudgetState().usualMinutes, 360);

  // 普通今日时间调小（非 minimum）：仅当日生效，绝不覆写长期常用分钟和选科
  const r90 = F.setTodayBudget(90, { subjects: ['english', 'physics'] });
  assert.ok(r90.ok);
  assert.ok(sumMins(r90.plan.items) <= 90);
  assert.equal(r90.plan.budget, 90);
  assert.equal(r90.plan.isTodayOverride, true);
  assert.equal(s.settings.dailyMinutes, 360);
  assert.deepEqual(Array.from(F.state().preferences.subjects), six);

  const bsToday = F.getTodayBudgetState();
  assert.equal(bsToday.isTodayOverride, true);
  assert.equal(bsToday.effectiveMinutes, 90);
  assert.equal(bsToday.usualMinutes, 360);
  assert.deepEqual(Array.from(bsToday.effectiveSubjects), ['english', 'physics']);
  assert.deepEqual(Array.from(bsToday.usualSubjects), six);
  assert.equal(bsToday.override.date, F.today());

  // 模拟跨日：把 override.date 改成昨天，验证今日预算覆盖自动失效并回归长期常用模板
  F.state().todayBudgetOverride.date = ctx.Physics.dayKey(-1);
  delete F.state().days[F.today()];
  F.invalidateBatch();

  const bsNextDay = F.getTodayBudgetState();
  assert.equal(bsNextDay.isTodayOverride, false);
  assert.equal(bsNextDay.effectiveMinutes, 360);
  assert.equal(bsNextDay.usualMinutes, 360);
  assert.deepEqual(Array.from(bsNextDay.effectiveSubjects), six);
  assert.equal(bsNextDay.override, null);

  const ensured = F.ensureTodayPlan();
  assert.ok(ensured.ok && ensured.repaired);
  assert.equal(ensured.plan.budget, 360);
  assert.equal(ensured.plan.isTodayOverride, false);
  assert.equal(F.state().todayBudgetOverride, null);
  assert.equal(s.settings.dailyMinutes, 360);
});

scenario('独立保存长期常用模板与清除今日覆盖互不干扰', () => {
  assert.ok(F.generate(360, six, 'normal').ok);
  assert.ok(F.setTodayBudget(60).ok);
  assert.equal(F.getTodayBudgetState().effectiveMinutes, 60);

  // 今日覆盖生效期间修改长期常用模板：更新常用值为 480，同时保留今日临时 60 分钟
  const uRes = F.setUsualDailyMinutes(480);
  assert.ok(uRes.ok);
  assert.equal(uRes.keptTodayOverride, true);
  assert.equal(ctx.Store.get().settings.dailyMinutes, 480);
  assert.equal(F.getTodayBudgetState().usualMinutes, 480);
  assert.equal(F.getTodayBudgetState().effectiveMinutes, 60);
  assert.equal(F.getTodayBudgetState().isTodayOverride, true);
  assert.equal(F.plan().budget, 60);

  // 点击“恢复为常用模板”后立即按 480 分钟重排今天
  const clr = F.clearTodayBudget();
  assert.ok(clr.ok);
  assert.equal(F.getTodayBudgetState().isTodayOverride, false);
  assert.equal(F.getTodayBudgetState().effectiveMinutes, 480);
  assert.equal(F.plan().budget, 480);

  // 显式传 clearTodayOverride: true 时可直接切换并重排今天
  assert.ok(F.setTodayBudget(45).ok);
  const uRes2 = F.setUsualDailyMinutes(420, { clearTodayOverride: true });
  assert.ok(uRes2.ok);
  assert.equal(F.getTodayBudgetState().isTodayOverride, false);
  assert.equal(F.getTodayBudgetState().usualMinutes, 420);
  assert.equal(F.plan().budget, 420);
});

scenario('兼容 mode=minimum（E5）与 addCheck 余量拦截（E4）及六科留首块（E6）', () => {
  const api = ctx.SubjectLearning.get('physics');
  api.context('PHY-BASE-0001').completedAt = isoDaysAgo(3);
  assert.ok(ctx.PhysicsChecks.due().includes('PHY-BASE-0001'));

  const p360 = F.generate(360, six, 'normal').plan;
  const per = six.map((sid) => sumMins(p360.items.filter((x) => x.subject === sid)));
  assert.ok(per.every((n) => n > 0), 'E6 六科均应有首块');

  const pMin = F.setTodayBudget(30, { mode: 'minimum', subjects: ['english'] });
  assert.ok(pMin.ok);
  assert.equal(pMin.plan.mode, 'minimum');
  assert.equal(sumMins(pMin.plan.items), 30);
  assert.equal(F.addCheck('PHY-BASE-0001').ok, false, 'E4 满额时不得静默超排');
  assert.equal(ctx.Store.get().settings.dailyMinutes, 360, 'E5 必做版不得覆盖常用分钟');
  assert.deepEqual(Array.from(F.state().preferences.subjects), six);
});

scenario('todaySummary 核心/额外分层、草稿/选块优先、剩余核心分钟与“今天可以收工”', () => {
  // 空计划边界：不得误判为已收工
  const emptySum = F.todaySummary({ items: [] });
  assert.equal(emptySum.coreCompleted, false);
  assert.equal(emptySum.coreTotalCount, 0);
  assert.equal(emptySum.remainingCoreMinutes, 0);
  assert.equal(emptySum.primaryBlock, null);

  // 构造含到期复习 + 常规六科新课的 360 分钟日计划
  const mathApi = ctx.SubjectLearning.get('math');
  const mathCtx = mathApi.context('MATH-LOGIC-0001');
  mathCtx.completedAt = isoDaysAgo(4);
  mathCtx.dueDate = ctx.Physics.dayKey(-2);

  const p = F.generate(360, six, 'normal').plan;
  const sum0 = F.todaySummary(p);
  assert.ok(sum0.coreBlocks.length >= 2, '应包含到期复习和关键首学核心块');
  assert.ok(sum0.extraBlocks.length >= 1, '其余次要新课应归入额外练习层');
  assert.ok(sum0.coreBlocks.some((b) => b.isReviewBlock && b.subject === 'math'), '到期复习必须归入核心层');
  assert.equal(sum0.coreTotalCount, sum0.coreBlocks.length);
  assert.equal(sum0.coreDoneCount, 0);
  assert.equal(sum0.coreCompleted, false);
  assert.equal(sum0.coreTotalMinutes, sum0.coreBlocks.reduce((n, b) => n + b.minutes, 0));
  assert.equal(sum0.remainingCoreMinutes, sum0.coreTotalMinutes);
  assert.equal(sum0.primaryBlock.id, sum0.coreBlocks[0].id);
  assert.equal(sum0.nextBlock.id, sum0.coreBlocks[1].id);

  // 未提交草稿优先成为 primaryBlock
  const secondCoreItem = sum0.coreBlocks[1].primaryItem;
  if (secondCoreItem.kind === 'english-course') {
    C.context('K:' + secondCoreItem.kid).drafts = { q1: '草稿内容' };
  } else {
    ctx.SubjectLearning.get(secondCoreItem.subject).context(secondCoreItem.kid).drafts = { q1: '草稿内容' };
  }
  const sumDraft = F.todaySummary();
  assert.equal(sumDraft.primaryBlock.id, sum0.coreBlocks[1].id);
  assert.equal(sumDraft.primaryBlock.hasDraft, true);

  // 手动选块优先（尊重学生主动选块权利）
  const extraFirst = sum0.extraBlocks[0];
  assert.ok(F.selectFocusBlock(extraFirst.id).ok);
  const sumSelected = F.todaySummary();
  assert.equal(sumSelected.primaryBlock.id, extraFirst.id);
  assert.equal(sumSelected.nextCoreBlock.id, sum0.coreBlocks[0].id);
  assert.ok(F.selectFocusBlock('').ok);

  // 完成第 1 个核心块：剩余核心分钟精确扣减，但尚未收工
  sum0.coreBlocks[0].items.forEach(completeItem);
  const sumHalf = F.todaySummary();
  assert.equal(sumHalf.coreDoneCount, 1);
  assert.equal(sumHalf.remainingCoreMinutes, sum0.coreTotalMinutes - sum0.coreBlocks[0].minutes);
  assert.equal(sumHalf.coreCompleted, false);

  // 完成全部核心块（保留额外块未做）：触发“今天可以收工”
  sum0.coreBlocks.slice(1).forEach((b) => b.items.forEach(completeItem));
  const sumDone = F.todaySummary();
  assert.equal(sumDone.coreDoneCount, sumDone.coreTotalCount);
  assert.equal(sumDone.remainingCoreMinutes, 0);
  assert.equal(sumDone.coreCompleted, true);
  assert.equal(sumDone.allCompleted, false);
  assert.equal(sumDone.primaryBlock, null);
  assert.equal(sumDone.nextBlock.id, sumDone.extraBlocks[0].id);
});

scenario('英语材料与主动加入物理检测归入额外练习层，独立补习归入核心层', () => {
  // 让英语已首学两课以触发英语材料，同时放 1 个到期补习和 1 个主动物理检测
  for (const kid of ['GRAM-0001', 'GRAM-0002']) {
    const ec = C.context('K:' + kid);
    ec.completedAt = isoDaysAgo(5);
    ec.dueDate = ctx.Physics.dayKey(5);
  }
  const phyApi = ctx.SubjectLearning.get('physics');
  phyApi.context('PHY-BASE-0001').completedAt = isoDaysAgo(3);
  const rem = ctx.Remediation.ensure('paper:demo:q1', 'english', U.question_index['GRAM-0001-P18'], { kind: 'paper', title: '模拟卷一' });
  rem.dueDate = F.today();

  assert.ok(F.generate(180, ['english', 'physics'], 'normal').ok);
  assert.ok(F.addCheck('PHY-BASE-0001').ok);

  const sum = F.todaySummary();
  assert.ok(sum.coreBlocks.some((b) => b.mode === 'remediation'), '独立补习必在核心层');
  assert.ok(sum.extraBlocks.some((b) => b.mode === 'material' || (b.primaryItem && b.primaryItem.kind === 'english-material')), '英语补充材料应在额外层');
  assert.ok(sum.extraBlocks.some((b) => b.mode === 'check'), '主动加入的物理独立检测应在额外层');
});

scenario('真实证据推荐理由：仅有课程级数据时严格输出“这节课已到复习日”，绝不编造错因', () => {
  const phyApi = ctx.SubjectLearning.get('physics');
  const pc = phyApi.context('PHY-BASE-0001');
  pc.completedAt = isoDaysAgo(3);
  pc.dueDate = F.today();
  pc.conceptReview = { value: 'again', at: isoDaysAgo(3) }; // 仅课程级自评，无具体题目错因

  const p = F.generate(90, ['physics'], 'normal').plan;
  const revItem = p.items.find((x) => x.kid === 'PHY-BASE-0001' && F.isReview(x));
  assert.ok(revItem);

  const r = F.explainBlockReason(revItem);
  assert.equal(r.text, '这节课已到复习日');
  assert.equal(r.sourceType, 'course_due');
  assert.equal(r.confidence, 'low');
  assert.equal(r.canCorrect, true);
  assert.equal(r.corrected, false);
  assert.equal(r.correction, null);
  assert.ok(r.correctionKey.includes('PHY-BASE-0001'));
});

scenario('真实证据推荐理由：失分考法、跨课转入、错题本、提示作答与学科断档均有高置信度真实依据', () => {
  // 1) 失分考法
  const k = 'GRAM-0001', qid = 'GRAM-0001-P18', mid = 'GRAM-0001-F04';
  const ec = C.context('K:' + k);
  ec.completedAt = isoDaysAgo(3);
  ec.dueDate = F.today();
  ec.responses[qid] = { correct: false, snapshot: U.question_index[qid] };
  const methodName = EM.method(k, mid).name;
  const rMethod = F.explainBlockReason({ id: 'english-course:' + k + ':2', kind: 'english-course', subject: 'english', kid: k, round: 2 });
  assert.equal(rMethod.sourceType, 'exam_method_wrong');
  assert.equal(rMethod.confidence, 'high');
  assert.equal(rMethod.canCorrect, false);
  assert.ok(rMethod.text.includes(methodName));

  // 2) 跨课错题转入
  const mathApi = ctx.SubjectLearning.get('math');
  const mc = mathApi.context('MATH-LOGIC-0004');
  mc.completedAt = isoDaysAgo(3);
  mc.dueDate = F.today();
  RP.routeCrossLessonWrong('math', 'MATH-LOGIC-0001', { id: 'MATH-LOGIC-0004-T1', knowledge_id: 'MATH-LOGIC-0004', type: 'mcq', stem: '测试跨课', options: ['A', 'B'], answer: 'A' }, 2);
  const rCross = F.explainBlockReason({ id: 'math:MATH-LOGIC-0004:2', kind: 'subject', subject: 'math', kid: 'MATH-LOGIC-0004', round: 2 });
  assert.equal(rCross.sourceType, 'cross_lesson_wrong');
  assert.equal(rCross.confidence, 'high');
  assert.ok(rCross.text.includes('1 道错题归属本考点'));

  // 3) 提示作答（无错题）
  const chemApi = ctx.SubjectLearning.get('chemistry');
  const cc = chemApi.context('CHEM-BASE-0001');
  cc.completedAt = isoDaysAgo(3);
  cc.dueDate = F.today();
  cc.responses['CHEM-BASE-0001-P01'] = { correct: true, hint_used: true };
  const rHint = F.explainBlockReason({ id: 'chemistry:CHEM-BASE-0001:2', kind: 'subject', subject: 'chemistry', kid: 'CHEM-BASE-0001', round: 2 });
  assert.equal(rHint.sourceType, 'hint_assisted');
  assert.equal(rHint.confidence, 'high');
  assert.ok(rHint.text.includes('借助提示'));

  // 4) 错题本记录
  const bioApi = ctx.SubjectLearning.get('biology');
  const bc = bioApi.context('BIO-CELL-0001');
  bc.completedAt = isoDaysAgo(3);
  bc.dueDate = F.today();
  ctx.Store.get().attempts.push({ questionId: 'BIO-CELL-0001-P01', knowledgeId: 'BIO-CELL-0001', subject: 'biology', correct: false, at: isoDaysAgo(2) });
  const rWb = F.explainBlockReason({ id: 'biology:BIO-CELL-0001:2', kind: 'subject', subject: 'biology', kid: 'BIO-CELL-0001', round: 2 });
  assert.equal(rWb.sourceType, 'wrongbook');
  assert.equal(rWb.confidence, 'high');
  assert.ok(rWb.text.includes('错题本'));

  // 5) 明确学科断档天数（其他科有近 3 个学习日记录，物理 0 记录）
  const cMath1 = mathApi.context('MATH-LOGIC-0001');
  cMath1.completedAt = isoDaysAgo(1);
  cMath1.history = [{ round: 1, completedAt: isoDaysAgo(3) }, { round: 2, completedAt: isoDaysAgo(2) }];
  const rGap = F.explainBlockReason({ id: 'physics:PHY-BASE-0001:1', kind: 'physics', subject: 'physics', kid: 'PHY-BASE-0001', round: 1 });
  assert.equal(rGap.sourceType, 'subject_gap');
  assert.equal(rGap.confidence, 'high');
  assert.ok(rGap.text.includes('3 个学习日未练这科'));
});

scenario('低置信度一键纠正归因持久化与恢复默认，且零污染 B2 掌握度证据', () => {
  const phyApi = ctx.SubjectLearning.get('physics');
  const pc = phyApi.context('PHY-BASE-0001');
  pc.completedAt = isoDaysAgo(3);
  pc.dueDate = F.today();
  ctx.Store.save(true);
  const revItem = { id: 'physics:PHY-BASE-0001:2', kind: 'physics', subject: 'physics', kid: 'PHY-BASE-0001', round: 2 };

  const beforeEv = JSON.stringify(ctx.Mastery.evidence());
  const beforeAttempts = JSON.stringify(ctx.Store.get().attempts);
  const beforeQa = JSON.stringify(ctx.Store.get().question_attempts);
  const beforeProg = JSON.stringify(ctx.Store.get().progress);
  const beforeRem = JSON.stringify(ctx.Store.get().remediation);

  const r0 = F.explainBlockReason(revItem);
  assert.equal(r0.text, '这节课已到复习日');
  assert.equal(r0.canCorrect, true);
  assert.equal(r0.corrected, false);

  // 一键选预设纠偏
  const setRes = F.setReasonCorrection(r0.correctionKey, 'careless');
  assert.ok(setRes.ok);
  assert.equal(ctx.Store.get().studyFlow.reasonCorrections[r0.correctionKey].code, 'careless');

  const r1 = F.explainBlockReason(revItem);
  assert.equal(r1.corrected, true);
  assert.equal(r1.canCorrect, true);
  assert.ok(r1.text.includes('粗心或看错题'));
  assert.equal(r1.originalText, '这节课已到复习日');
  assert.equal(r1.correction.code, 'careless');

  // 自定义纠偏说明
  const setCustom = F.setReasonCorrection(r0.correctionKey, { code: 'custom', label: '当时分神算错', note: '公式本身已会' });
  assert.ok(setCustom.ok);
  const r2 = F.explainBlockReason(revItem);
  assert.equal(r2.corrected, true);
  assert.ok(r2.text.includes('公式本身已会'));

  // 严格校验 B2 零污染
  assert.equal(JSON.stringify(ctx.Mastery.evidence()), beforeEv);
  assert.equal(JSON.stringify(ctx.Store.get().attempts), beforeAttempts);
  assert.equal(JSON.stringify(ctx.Store.get().question_attempts), beforeQa);
  assert.equal(JSON.stringify(ctx.Store.get().progress), beforeProg);
  assert.equal(JSON.stringify(ctx.Store.get().remediation), beforeRem);

  // 恢复默认
  const clrRes = F.clearReasonCorrection(r0.correctionKey);
  assert.ok(clrRes.ok);
  const r3 = F.explainBlockReason(revItem);
  assert.equal(r3.corrected, false);
  assert.equal(r3.correction, null);
  assert.equal(r3.text, '这节课已到复习日');
});

scenario('Store SCHEMA=4 无损迁移、脏数据自愈、导入 keep-local 保护与快照导出', () => {
  assert.equal(ctx.Store.SCHEMA, 4);

  // 1) 老 4 版存档缺少新字段，导入时无损补齐
  const legacyRaw = JSON.parse(ctx.Store.exportJSON());
  legacyRaw.payload.settings.dailyMinutes = 480;
  delete legacyRaw.payload.studyFlow.todayBudgetOverride;
  delete legacyRaw.payload.studyFlow.reasonCorrections;
  delete legacyRaw._checksum;
  const legacyImported = ctx.Store.previewImport(JSON.stringify(legacyRaw), 'replace');
  assert.equal(legacyImported.next.schema, 4);
  assert.equal(legacyImported.next.settings.dailyMinutes, 480);
  assert.equal(legacyImported.next.studyFlow.todayBudgetOverride, null);
  assert.deepEqual(Object.keys(legacyImported.next.studyFlow.reasonCorrections), []);

  // 2) 显式导入拦截损坏的 reasonCorrections 形状
  const badImport = JSON.parse(ctx.Store.exportJSON());
  badImport.payload.studyFlow.reasonCorrections = { badKey: 'not-an-object' };
  delete badImport._checksum;
  assert.throws(() => ctx.Store.previewImport(JSON.stringify(badImport), 'replace'), /reasonCorrections\.badKey/);

  // 3) 本机存档 load() 走 migrate() 自愈脏 todayBudgetOverride 与脏 reasonCorrections
  const localCorrupt = JSON.parse(ctx.Store.exportJSON()).payload;
  localCorrupt.studyFlow.todayBudgetOverride = { date: 'bad-date', minutes: 9999 };
  localCorrupt.studyFlow.reasonCorrections = { okKey: { code: 'careless', label: '粗心' }, badKey: 'not-an-object' };
  ctx.localStorage.setItem(ctx.Store.KEY, JSON.stringify(localCorrupt));
  const healed = ctx.Store.load();
  assert.equal(healed.studyFlow.todayBudgetOverride, null);
  assert.deepEqual(Object.keys(healed.studyFlow.reasonCorrections), ['okKey']);

  // 4) 导入 merge 冲突：reasonCorrections 原子 keep-local 保留本机
  assert.ok(F.setReasonCorrection('physics:PHY-BASE-0001:r2', 'careless').ok);
  const incoming = JSON.parse(ctx.Store.exportJSON());
  incoming.payload.studyFlow.reasonCorrections['physics:PHY-BASE-0001:r2'] = { code: 'mastered', label: '外部覆盖', text: '外部覆盖' };
  delete incoming._checksum;
  const merged = ctx.Store.previewImport(JSON.stringify(incoming), 'merge');
  assert.ok(merged.conflicts.some((c) => c.includes('.studyFlow.reasonCorrections.physics:PHY-BASE-0001:r2')));
  assert.equal(merged.next.studyFlow.reasonCorrections['physics:PHY-BASE-0001:r2'].code, 'careless');

  // 5) 手机快照包含精简后的 todayBudgetOverride 与 reasonCorrections
  assert.ok(F.setTodayBudget(75).ok);
  const snap = ctx.Store.exportMobileSnapshot().payload;
  assert.equal(snap.studyFlow.todayBudgetOverride.minutes, 75);
  assert.equal(snap.studyFlow.reasonCorrections['physics:PHY-BASE-0001:r2'].code, 'careless');
});

console.log(`\n[nav-v2-redesign] ${passed}/${passed} 通过`);
