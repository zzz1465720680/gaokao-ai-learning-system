/* Mobile companion catalog, snapshot, status parity & daily history regression. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { makeRuntime, root } = require('./runtime.cjs');

const results = [];
const queue = [];
function test(name, fn) {
  queue.push({ name, fn });
}

function makePcRuntime() {
  const c = makeRuntime().ctx;
  c.URL = URL;
  const files = [
    'data/courseContent', 'core/course_content',
    'data/physics', 'data/math', 'data/chemistry', 'data/biology',
    'data/subjectConnections', 'data/unifiedLessons',
    'core/subjects', 'data/importedPapers', 'core/papers',
    'data/physicsChecks', 'core/learning_checks', 'core/remediation', 'core/study_flow'
  ];
  for (const name of files) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js', name + '.js'), 'utf8'), c, { filename: name });
  }
  return c;
}

function makeMobileVm() {
  const store = {};
  const ctx = vm.createContext({
    console, Date, Math, JSON, Object, Array, String, Number, Boolean, RegExp, Error, Set, Map,
    localStorage: {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; }
    }
  });
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.runInContext(fs.readFileSync(path.join(root, 'mobile', 'www', 'js', 'mobileCatalog.js'), 'utf8'), ctx, { filename: 'mobileCatalog.js' });
  vm.runInContext(fs.readFileSync(path.join(root, 'mobile', 'www', 'js', 'mobile-engine.js'), 'utf8'), ctx, { filename: 'mobile-engine.js' });
  return ctx;
}

test('mobileCatalog.js covers all 963 courses across 5 subjects without lesson body or stems', () => {
  const catPath = path.join(root, 'mobile', 'www', 'js', 'mobileCatalog.js');
  const raw = fs.readFileSync(catPath, 'utf8');
  assert.ok(Buffer.byteLength(raw, 'utf8') < 450 * 1024, 'Catalog should remain compact (< 450 KB)');
  const m = makeMobileVm();
  const cat = m.MOBILE_CATALOG;
  const pc = makePcRuntime();
  const u = pc.UNIFIED_LESSONS;

  assert.equal(Object.keys(cat.lessons).length, 963);
  for (const sid of ['english', 'math', 'physics', 'chemistry', 'biology']) {
    assert.deepEqual(
      JSON.parse(JSON.stringify(cat.curriculum[sid].order)),
      JSON.parse(JSON.stringify(u.curriculum[sid].order))
    );
    assert.equal(cat.curriculum[sid].chapters.length, u.curriculum[sid].chapters.length);
  }
  const sample = cat.lessons['GRAM-0001'];
  assert.ok(sample && sample.title && sample.isUnifiedV3 === true);
  assert.ok(Array.isArray(sample.requiredQuestionIds) && sample.requiredQuestionIds.length >= 4);
  for (const forbidden of ['sections', 'examples', 'pitfalls', 'summary', 'questions', 'retest', 'stem', 'analysis']) {
    assert.equal(Object.prototype.hasOwnProperty.call(sample, forbidden), false, 'Must not contain ' + forbidden);
  }
});

test('Store.exportMobileSnapshot strips secrets and bulky prose while preserving learning state', () => {
  const pc = makePcRuntime();
  const s = pc.Store.get();
  s.chineseWorkbench.drafts['slice-info-2024'] = { v1: '长篇语文草稿不应出现在手机状态快照中' };
  s.settings.api_key = 'should-never-appear';
  pc.Store.save(true);

  const snap = pc.Store.exportMobileSnapshot();
  assert.equal(snap._kind, 'mobile-snapshot');
  assert.ok(snap.payload && snap.payload.settings);
  assert.equal(Object.prototype.hasOwnProperty.call(snap.payload, 'chineseWorkbench'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(snap.payload, 'lessons'), false);
  assert.equal(JSON.stringify(snap).includes('should-never-appear'), false);
  assert.equal(JSON.stringify(snap).includes('长篇语文草稿'), false);
});

test('MobileEngine matches PC Subjects.progress across all 963 courses and both import formats', () => {
  const pc = makePcRuntime();
  // 1) English v3.1 lesson completed (answer all required questions + selfCheck)
  const enKid = 'GRAM-0001';
  const enQs = pc.CourseContent.questions('K:' + enKid);
  for (const q of enQs) {
    const val = q.type === 'mcq' ? (q.answer_id || 'A') : (q.answer || 'test');
    const r = pc.CourseContent.submit('K:' + enKid, q.id, val);
    assert.ok(r.ok);
    if (q.type === 'open') assert.ok(pc.CourseContent.reviewQuestion('K:' + enKid, q.id, 'understood').ok);
  }
  assert.ok(pc.CourseContent.selfCheck('K:' + enKid, 'understood', 1).ok);

  // 2) English another lesson started only
  const enStarted = 'GRAM-0002';
  const enStartQs = pc.CourseContent.questions('K:' + enStarted);
  assert.ok(pc.CourseContent.submit('K:' + enStarted, enStartQs[0].id, enStartQs[0].type === 'mcq' ? 'A' : 'ans').ok);

  // 3) Math lesson completed (new v3.1)
  const mathApi = pc.SubjectLearning.get('math');
  const mathKid = 'MATH-LOGIC-0001';
  for (const qid of mathApi.requiredQuestionIds(mathKid)) {
    const q = mathApi.question(mathKid, qid);
    assert.ok(mathApi.submit(mathKid, qid, q.type === 'mcq' ? (q.answer_id || 'A') : 'ans', 1).ok);
    if (q.type === 'open') assert.ok(mathApi.review(mathKid, qid, 'understood', 1).ok);
  }
  assert.ok(mathApi.conceptReview(mathKid, 'understood', 1).ok);

  // 4) Physics lesson marked weak
  const phyApi = pc.SubjectLearning.get('physics');
  const phyKid = 'PHY-BASE-0001';
  for (const qid of phyApi.requiredQuestionIds(phyKid)) {
    const q = phyApi.question(phyKid, qid);
    assert.ok(phyApi.submit(phyKid, qid, q.type === 'mcq' ? (q.answer_id || 'A') : 'ans', 1).ok);
    if (q.type === 'open') assert.ok(phyApi.review(phyKid, qid, 'again', 1).ok);
  }
  assert.ok(phyApi.conceptReview(phyKid, 'again', 1).ok);

  // Import via both slim LAN snapshot and full PC exportJSON
  for (const rawInput of [JSON.stringify({ ok: true, data: pc.Store.exportMobileSnapshot() }), pc.Store.exportJSON()]) {
    const m = makeMobileVm();
    m.MobileEngine.importData(rawInput);

    for (const sid of ['english', 'math', 'physics', 'chemistry', 'biology']) {
      for (const kid of m.MobileEngine.subjectLessonIds(sid)) {
        assert.equal(
          m.MobileEngine.courseStatus(sid, kid),
          pc.Subjects.progress(sid, kid, 'lessons'),
          'Status parity mismatch at ' + sid + ':' + kid
        );
      }
    }

    const enDetail = m.MobileEngine.courseDetail('english', enKid);
    assert.equal(enDetail.status, 'done');
    assert.equal(enDetail.requiredDone, enQs.length);
    assert.equal(enDetail.requiredTotal, enQs.length);
    assert.ok(enDetail.completedAt);

    const phyDetail = m.MobileEngine.courseDetail('physics', phyKid);
    assert.equal(phyDetail.status, 'weak');
    assert.equal(phyDetail.isDue, false); // due tomorrow
  }
});

test('MobileEngine.daySummary tracks planned tasks, unplanned self-study, and past-day history', () => {
  const pc = makePcRuntime();
  const today = pc.Physics.dayKey();
  const yesterday = pc.Physics.dayKey(-1);

  // Generate today's plan
  const gen = pc.StudyFlow.generate(120, ['math', 'chemistry'], 'normal');
  assert.ok(gen.ok);
  const firstPlanItem = gen.plan.items[0];
  assert.ok(firstPlanItem && firstPlanItem.kid);

  // Complete first planned course today
  const planApi = pc.SubjectLearning.get(firstPlanItem.subject);
  for (const qid of planApi.requiredQuestionIds(firstPlanItem.kid)) {
    const q = planApi.question(firstPlanItem.kid, qid);
    assert.ok(planApi.submit(firstPlanItem.kid, qid, q.type === 'mcq' ? (q.answer_id || 'A') : 'ans', 1).ok);
    if (q.type === 'open') assert.ok(planApi.review(firstPlanItem.kid, qid, 'understood', 1).ok);
  }
  assert.ok(planApi.conceptReview(firstPlanItem.kid, 'understood', 1).ok);

  // Also simulate an unplanned Biology lesson completed today and a Chemistry lesson completed yesterday
  const bioApi = pc.SubjectLearning.get('biology');
  const bioKid = bioApi.data.order[0];
  bioApi.context(bioKid).completedAt = today + 'T06:20:00.000Z';
  bioApi.context(bioKid).studyDates = [today];

  const chemApi = pc.SubjectLearning.get('chemistry');
  const chemKid = chemApi.data.order[chemApi.data.order.length - 1];
  chemApi.context(chemKid).completedAt = yesterday + 'T08:15:00.000Z';
  chemApi.context(chemKid).studyDates = [yesterday];
  pc.Store.save(true);

  const m = makeMobileVm();
  m.MobileEngine.importData(JSON.stringify(pc.Store.exportMobileSnapshot()));

  const todaySum = m.MobileEngine.daySummary(today);
  assert.equal(todaySum.isToday, true);
  assert.ok(todaySum.planTotal >= 1);
  assert.ok(todaySum.planDone >= 1);
  assert.ok(todaySum.actualCourses.some(c => c.kid === firstPlanItem.kid && c.completed && c.inPlan));
  assert.ok(todaySum.actualCourses.some(c => c.kid === bioKid && c.completed && !c.inPlan));

  const yestSum = m.MobileEngine.daySummary(yesterday);
  assert.equal(yestSum.isToday, false);
  assert.equal(yestSum.actualCompletedCount, 1);
  assert.equal(yestSum.actualCourses[0].kid, chemKid);
  assert.ok(m.MobileEngine.activeDates().includes(yesterday));
  assert.ok(m.MobileEngine.activeDates().includes(today));
});

test('Store.pushMobileSnapshot uses keepalive only under 60 KB and retries without keepalive on rejection', async () => {
  const pc = makePcRuntime();
  pc.Store.get();
  pc.location = { protocol: 'http:', hostname: '127.0.0.1' };
  const calls = [];
  pc.fetch = (url, opts) => {
    calls.push({ url, keepalive: !!opts.keepalive, bytes: Buffer.byteLength(opts.body || '', 'utf8') });
    return Promise.resolve({ json: () => Promise.resolve({ ok: true }) });
  };

  // 1) Small snapshot uses keepalive: true
  const r1 = await pc.Store.pushMobileSnapshot();
  assert.equal(r1.ok, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/api/mobile/snapshot');
  assert.equal(calls[0].keepalive, true);
  assert.ok(calls[0].bytes <= 60000);

  // 2) If keepalive fetch rejects (e.g., quota limit), automatically retries once without keepalive
  calls.length = 0;
  let attempt = 0;
  pc.fetch = (url, opts) => {
    attempt += 1;
    calls.push({ url, keepalive: !!opts.keepalive });
    if (opts.keepalive) return Promise.reject(new TypeError('keepalive limit exceeded'));
    return Promise.resolve({ json: () => Promise.resolve({ ok: true, retried: true }) });
  };
  const r2 = await pc.Store.pushMobileSnapshot();
  assert.equal(r2.ok, true);
  assert.equal(r2.retried, true);
  assert.deepEqual(calls.map(c => c.keepalive), [true, false]);

  // 3) Large snapshot (> 60 KB UTF-8, matching multi-week studyFlow history) skips keepalive up front
  calls.length = 0;
  const s = pc.Store.get();
  for (let d = 1; d <= 25; d++) {
    const dk = '2026-11-' + String(d).padStart(2, '0');
    s.studyFlow.days[dk] = {
      date: dk,
      budget: 360,
      minutes: 360,
      mode: 'normal',
      subjects: ['english', 'math', 'physics', 'chemistry', 'biology', 'chinese'],
      items: Array.from({ length: 16 }, (_, i) => ({
        id: 'math:MATH-LOGIC-0001:' + i,
        kind: 'subject',
        subject: 'math',
        kid: 'MATH-LOGIC-0001',
        round: 1,
        title: '集合与逻辑专题推进示例课程名称' + i,
        minutes: 25,
        priority: 4,
        reason: '按六科统一专题顺序持续推进一轮基础与变式训练'
      }))
    };
  }
  pc.fetch = (url, opts) => {
    calls.push({ url, keepalive: !!opts.keepalive, bytes: Buffer.byteLength(opts.body || '', 'utf8') });
    return Promise.resolve({ json: () => Promise.resolve({ ok: true }) });
  };
  const r3 = await pc.Store.pushMobileSnapshot();
  assert.equal(r3.ok, true);
  assert.equal(calls.length, 1);
  assert.ok(calls[0].bytes > 60000, 'Test payload must exceed 60 KB UTF-8');
  assert.equal(calls[0].keepalive, false, 'Large snapshots must omit keepalive to avoid WebView2 64 KiB rejection');
});

(async () => {
  for (const item of queue) {
    try {
      await item.fn();
      results.push({ name: item.name, passed: true });
      console.log('PASS', item.name);
    } catch (e) {
      results.push({ name: item.name, passed: false, error: e.stack });
      console.error('FAIL', item.name, e.stack);
    }
  }
  const failed = results.filter(r => !r.passed);
  if (failed.length) {
    console.error(`\n${failed.length} / ${results.length} mobile-companion tests failed.`);
    process.exit(1);
  }
  console.log(`\nAll ${results.length} mobile-companion tests passed.`);
})();
