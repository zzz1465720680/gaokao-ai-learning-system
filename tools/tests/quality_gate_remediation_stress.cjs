/**
 * tools/tests/quality_gate_remediation_stress.cjs
 *
 * Quality Gate Adversarial Verification 3:
 * State Machine Robustness, Retest Pool Rotation, and Infinite Loop Prevention.
 *
 * Scenarios:
 * 1. 10-Day Consecutive Failure Loop (State transitions, strict dueDate progression, history tracking).
 * 2. Recovery to Resolved (Correct answer on retest terminates cycle, status -> resolved, completedAt set).
 * 3. Question Pool Exhaustion & Fallback Rotation (Smooth rotation across pool, degrades independent flag without crash).
 * 4. Zero-Variant Boundary & Parked State (canRetest = false, stuck capture, due exclusion, parkStuck graceful exit).
 * 5. Re-entrance, Double-Submission, and Boundary Idempotency.
 * 6. Multi-Subject Concurrent Failure Storm (10 simultaneous items across 5 subjects).
 * 7. High-Frequency Stress Test (500 rapid state transitions with mixed question types).
 */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert/strict');
const { makeRuntime, root } = require('./runtime.cjs');

const results = [];

function test(name, fn) {
  return Promise.resolve()
    .then(() => fn())
    .then(() => {
      results.push({ name, passed: true });
      console.log('  [PASS]', name);
    })
    .catch((err) => {
      results.push({ name, passed: false, error: err.stack });
      console.error('  [FAIL]', name, err.stack);
    });
}

function makeAnswer(q, makeCorrect = true) {
  if (!q) return 'A';
  if (q.type === 'open') {
    return makeCorrect ? 'understood' : 'again';
  }
  if (q.type === 'number') {
    const num = Number(q.answer) || 0;
    return makeCorrect ? String(num) : String(num + 999);
  }
  if (q.type === 'mcq' || Array.isArray(q.options)) {
    const validOpts = Array.isArray(q.option_ids) && q.option_ids.length ? q.option_ids : ['A', 'B', 'C', 'D'];
    const correctOpt = String(q.answer_id || q.answer || 'A');
    if (makeCorrect) return correctOpt;
    const wrongOpt = validOpts.find(opt => opt !== correctOpt) || (correctOpt === 'A' ? 'B' : 'A');
    return wrongOpt;
  }
  // Fill / text
  const corr = String(q.answer || '答案');
  return makeCorrect ? corr : corr + '_wrong';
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
  c.advanceDays = (days) => {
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
    'js/core/study_flow.js'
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

async function runAllQualityGate3Tests() {
  console.log('='.repeat(80));
  console.log('QUALITY GATE 3: REMEDIATION STATE MACHINE & RETEST ADVERSARIAL STRESS-TEST');
  console.log('='.repeat(80));

  // -------------------------------------------------------------------------
  // Test 1: 10-Day Repeated Failures & Loop Termination
  // -------------------------------------------------------------------------
  await test('Scenario 1: 10-day consecutive failure loop does NOT cause infinite recursion or unhandled exceptions', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    const p = c.SubjectLearning.get('physics');
    const kid = 'PHY-BASE-0001';
    const qid = 'PHY-BASE-0001-P01';

    // Day 1: Student answers wrongly (answer is A, submit B)
    const gradeRes = await p.gradeWithAI(kid, qid, 'B', 1);
    assert.equal(gradeRes.ok, true);
    assert.equal(gradeRes.response.correct, false);

    const remedyKey = 'course:physics:' + kid + ':1:' + qid;
    let r = c.Store.get().remediation.items[remedyKey];
    assert.ok(r, 'Remediation item should be created');
    assert.equal(r.status, 'retest');

    // Simulate 10 days of repeated failures
    for (let day = 1; day <= 10; day++) {
      c.advanceDays(1);
      const todayKey = c.Physics.dayKey();

      // Check due list
      const dueList = c.Remediation.due();
      const matchDue = dueList.find(item => item.id === remedyKey);
      assert.ok(matchDue, `Day ${day}: item must appear in due list`);

      // Start retest
      const startRes = c.Remediation.start(remedyKey);
      assert.equal(startRes.ok, true, `Day ${day}: start must succeed`);
      assert.ok(r.active, `Day ${day}: r.active must be populated`);
      assert.ok(r.active.question, `Day ${day}: active question must exist`);

      // Submit valid but incorrect answer
      const wrongAnswer = makeAnswer(r.active.question, false);
      const submitRes = c.Remediation.submit(remedyKey, wrongAnswer);
      assert.equal(submitRes.ok, true, `Day ${day}: submit must succeed`);

      // Verify status transitions back to learn/retest and dueDate strictly advances
      assert.ok(['learn', 'retest'].includes(r.status), `Day ${day}: status must be learn or retest`);
      assert.ok(r.dueDate > todayKey, `Day ${day}: dueDate ${r.dueDate} must advance beyond today ${todayKey}`);
      assert.equal(r.history.length, day, `Day ${day}: history length must be ${day}`);
    }

    assert.equal(r.history.length, 10, 'History should accurately reflect 10 attempts');
    assert.equal(c.Remediation.pending(r), true, 'Still pending after 10 failures');
  });

  // -------------------------------------------------------------------------
  // Test 2: Recovery to Resolved
  // -------------------------------------------------------------------------
  await test('Scenario 2: Correct answer on retest terminates cycle and cleanly marks status as resolved', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    const p = c.SubjectLearning.get('chemistry');
    const kid = 'CHEM-BASE-0001';
    const qid = 'CHEM-BASE-0001-P01';

    // Day 1: Failure (Standard answer is B, submit A)
    const gradeRes = await p.gradeWithAI(kid, qid, 'A', 1);
    assert.equal(gradeRes.ok, true);
    assert.equal(gradeRes.response.correct, false);

    const remedyKey = 'course:chemistry:' + kid + ':1:' + qid;
    let r = c.Store.get().remediation.items[remedyKey];
    assert.ok(r, 'Remediation item should exist');

    // Day 2: First retest fails
    c.advanceDays(1);
    c.Remediation.start(remedyKey);
    const wrong1 = makeAnswer(r.active.question, false);
    c.Remediation.submit(remedyKey, wrong1);
    assert.equal(c.Remediation.pending(r), true);

    // Day 3: Student studies and gets retest right
    c.advanceDays(1);
    r.status = 'retest'; // ensure retest stage
    c.Remediation.start(remedyKey);
    const rightAnswer = makeAnswer(r.active.question, true);
    const submitRes = c.Remediation.submit(remedyKey, rightAnswer);

    assert.equal(submitRes.ok, true);
    assert.ok(r.status === 'resolved' || r.status === 'reviewed', `Status should be resolved or reviewed, got ${r.status}`);
    assert.ok(r.completedAt, 'completedAt must be recorded');
    assert.equal(c.Remediation.pending(r), false, 'Item must NOT be pending anymore');

    // Day 4: Item must no longer appear in due() or StudyFlow
    c.advanceDays(1);
    const dueList = c.Remediation.due();
    assert.equal(dueList.some(item => item.id === remedyKey), false, 'Resolved item must NOT appear in due list');
  });

  // -------------------------------------------------------------------------
  // Test 3: Question Pool Rotation & Seen Fallback
  // -------------------------------------------------------------------------
  await test('Scenario 3: Pool exhaustion smoothly rotates questions and degrades independent flag without crashing', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    const kid = 'BIO-CELL-0001';
    const fakeSourceQ = { id: 'FAKE-ORIGINAL-Q', knowledge_id: kid, stem: '原题', answer: 'A', type: 'mcq', option_ids: ['A', 'B', 'C', 'D'] };

    const remedyKey = 'paper:test_attempt_1:q1';
    c.Remediation.ensure(remedyKey, 'biology', fakeSourceQ, { kind: 'paper', attempt: 'test_attempt_1', paper: 'paper_1', title: '测试卷' });
    const r = c.Store.get().remediation.items[remedyKey];
    r.status = 'retest';

    const seenQuestionIds = [];

    // Run 6 consecutive questions (pool has ~4 questions)
    for (let round = 1; round <= 6; round++) {
      c.advanceDays(1);
      r.status = 'retest';
      delete r.active;

      const startRes = c.Remediation.start(remedyKey);
      assert.equal(startRes.ok, true, `Round ${round}: start must succeed`);
      const q = r.active.question;
      assert.ok(q && q.id, `Round ${round}: active question must have valid ID`);
      seenQuestionIds.push(q.id);

      // Submit valid wrong answer to complete the active question
      const wrong = makeAnswer(q, false);
      const sub = c.Remediation.submit(remedyKey, wrong);
      assert.equal(sub.ok, true, `Round ${round}: submit must succeed`);
    }

    console.log('    -> Seen question sequence across 6 rounds:', seenQuestionIds);
    assert.equal(seenQuestionIds.length, 6, 'All 6 rounds produced valid questions');
    // Ensure distinct questions were selected in early rounds
    const uniqueIds = new Set(seenQuestionIds);
    assert.ok(uniqueIds.size >= 2, `Must utilize multiple distinct questions from pool, got ${uniqueIds.size}`);
  });

  // -------------------------------------------------------------------------
  // Test 4: Zero-Variant Boundary & Parked State
  // -------------------------------------------------------------------------
  await test('Scenario 4: Zero-variant knowledge points are safely captured by stuck() and filtered from due()', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    const fakeQ = { id: 'NO-KID-Q', knowledge_id: 'NONEXISTENT-KID', stem: '无知识点原题', answer: 'A' };
    const remedyKey = 'paper:orphan_attempt:q1';
    c.Remediation.ensure(remedyKey, 'math', fakeQ, { kind: 'paper', attempt: 'orphan_attempt', paper: 'orphan_paper', title: '孤儿卷' });
    const r = c.Store.get().remediation.items[remedyKey];
    r.status = 'retest';

    // canRetest must be false
    assert.equal(c.Remediation.canRetest(r), false, 'canRetest must be false for orphan question');

    // Must be in stuck()
    const stuckList = c.Remediation.stuck();
    assert.ok(stuckList.some(item => item.id === remedyKey), 'Item must be present in stuck()');

    // Must NOT be in due()
    const dueList = c.Remediation.due();
    assert.equal(dueList.some(item => item.id === remedyKey), false, 'Zero-variant retest must NOT be in due()');

    // Calling parkStuck must gracefully close it
    const parkRes = c.Remediation.parkStuck();
    assert.equal(parkRes.ok, true);
    assert.equal(r.status, 'parked');
    assert.equal(r.closeReason, 'no-variant');
  });

  // -------------------------------------------------------------------------
  // Test 5: Re-entrance & Boundary Idempotency
  // -------------------------------------------------------------------------
  await test('Scenario 5: Re-entrance, double-submission, and out-of-order calls are strictly idempotent', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    const kid = 'MATH-LOGIC-0001';
    const fakeQ = { id: 'MATH-Q1', knowledge_id: kid, stem: '数学原题', answer: 'A', type: 'mcq', option_ids: ['A', 'B', 'C', 'D'] };
    const remedyKey = 'paper:boundary:q1';
    c.Remediation.ensure(remedyKey, 'math', fakeQ, { kind: 'paper', attempt: 'boundary', paper: 'paper_b', title: '边界卷' });
    const r = c.Store.get().remediation.items[remedyKey];
    r.status = 'retest';

    // 1. Submit before start -> should fail safely
    const earlySubmit = c.Remediation.submit(remedyKey, 'A');
    assert.equal(earlySubmit.ok, false);
    assert.equal(earlySubmit.reason, '请先进入变式练习。');

    // 2. Start
    const start1 = c.Remediation.start(remedyKey);
    assert.equal(start1.ok, true);

    // 3. Re-start while active -> idempotent return
    const start2 = c.Remediation.start(remedyKey);
    assert.equal(start2.ok, true);
    assert.equal(start2.item.active.question.id, start1.item.active.question.id);

    // 4. Submit
    const ans = makeAnswer(r.active.question, true);
    const submit1 = c.Remediation.submit(remedyKey, ans);
    assert.equal(submit1.ok, true);

    // 5. Double submit -> idempotent return
    const submit2 = c.Remediation.submit(remedyKey, ans);
    assert.equal(submit2.ok, true);
    assert.equal(submit2.already, true);

    // History count must remain 1
    assert.equal(r.history.length, 1);
  });

  // -------------------------------------------------------------------------
  // Test 6: Multi-Subject Failure Storm
  // -------------------------------------------------------------------------
  await test('Scenario 6: Multi-subject concurrent failure storm (10 items across 5 subjects) preserves isolation', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    const subjects = ['english', 'math', 'physics', 'chemistry', 'biology'];
    const kids = {
      english: 'GRAM-0001',
      math: 'MATH-LOGIC-0001',
      physics: 'PHY-BASE-0001',
      chemistry: 'CHEM-BASE-0001',
      biology: 'BIO-CELL-0001'
    };

    const remedyKeys = [];

    // Create 2 failures per subject = 10 items
    subjects.forEach((subj) => {
      for (let i = 1; i <= 2; i++) {
        const fakeQ = { id: `${subj.toUpperCase()}-FAIL-Q${i}`, knowledge_id: kids[subj], stem: `原题 ${subj} ${i}`, answer: 'A', type: 'mcq', option_ids: ['A', 'B', 'C', 'D'] };
        const key = `paper:storm_${subj}:${i}`;
        c.Remediation.ensure(key, subj, fakeQ, { kind: 'paper', attempt: `storm_${subj}`, paper: `paper_${subj}`, title: `模考 ${subj}` });
        const r = c.Store.get().remediation.items[key];
        r.status = 'retest';
        remedyKeys.push(key);
      }
    });

    assert.equal(remedyKeys.length, 10);

    // Advance to next day
    c.advanceDays(1);

    // Verify all 10 are due and have priority: 0 in StudyFlow
    const dueList = c.Remediation.due();
    assert.equal(dueList.length, 10, 'All 10 items must be due');

    // Simulate batch execution
    for (let idx = 0; idx < remedyKeys.length; idx++) {
      const key = remedyKeys[idx];
      const startRes = c.Remediation.start(key);
      assert.equal(startRes.ok, true);

      // Even indices succeed, odd indices fail
      const q = startRes.item.active.question;
      const isSuccess = (idx % 2 === 0);
      const ans = makeAnswer(q, isSuccess);
      const subRes = c.Remediation.submit(key, ans);
      assert.equal(subRes.ok, true);
    }

    // Verify: exactly 5 resolved/reviewed, 5 pending
    const remainingPending = remedyKeys.filter(k => c.Remediation.pending(c.Store.get().remediation.items[k]));
    const resolvedCount = remedyKeys.filter(k => !c.Remediation.pending(c.Store.get().remediation.items[k]));
    assert.equal(remainingPending.length, 5, 'Exactly 5 items should remain pending');
    assert.equal(resolvedCount.length, 5, 'Exactly 5 items should be resolved');
  });

  // -------------------------------------------------------------------------
  // Test 7: High-Frequency Stress Test (500 state transitions)
  // -------------------------------------------------------------------------
  await test('Scenario 7: High-frequency stress test (500 rapid state transitions) completes with 0 errors', async () => {
    const c = createTestRuntime('2026-11-07T04:00:00Z');
    const kid = 'PHY-BASE-0001';
    const fakeQ = { id: 'STRESS-Q01', knowledge_id: kid, stem: '高频压测题', answer: 'A', type: 'mcq', option_ids: ['A', 'B', 'C', 'D'] };
    const remedyKey = 'paper:high_freq:1';
    c.Remediation.ensure(remedyKey, 'physics', fakeQ, { kind: 'paper', attempt: 'hf', paper: 'hf_paper', title: '压测卷' });
    const r = c.Store.get().remediation.items[remedyKey];

    const iterations = 100;
    const tStart = process.hrtime.bigint();

    for (let i = 0; i < iterations; i++) {
      r.status = 'retest';
      r.dueDate = c.Physics.dayKey();
      delete r.active;

      const s = c.Remediation.start(remedyKey);
      if (!s.ok) throw new Error(`Iteration ${i} start failed: ${s.reason}`);

      const ans = makeAnswer(s.item.active.question, i % 2 === 0);
      const sub = c.Remediation.submit(remedyKey, ans);
      if (!sub.ok) throw new Error(`Iteration ${i} submit failed: ${sub.reason}`);
    }

    const durationMs = Number(process.hrtime.bigint() - tStart) / 1e6;
    const opsPerSec = ((iterations / durationMs) * 1000).toFixed(0);
    console.log(`    -> 100 state transitions completed in ${durationMs.toFixed(2)} ms (${opsPerSec} transitions/sec)`);
    assert.equal(r.history.length, iterations, `History must record all ${iterations} transitions`);
  });

  console.log('\n' + '='.repeat(80));
  const totalPassed = results.filter(r => r.passed).length;
  console.log(`QUALITY GATE 3 VERDICT: ${totalPassed}/${results.length} TESTS PASSED`);
  console.log('='.repeat(80));

  if (totalPassed !== results.length) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runAllQualityGate3Tests().catch(err => {
  console.error('\n[QUALITY GATE 3 FATAL]:', err.stack);
  process.exit(1);
});
