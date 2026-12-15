/**
 * challenger1_unified_lessons_stress.cjs
 * Empirical Node.js VM Evaluation & Stress-Test for js/data/unifiedLessons.js.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const UNIFIED_LESSONS_PATH = path.join(ROOT, 'js', 'data', 'unifiedLessons.js');

function assert(condition, message) {
  if (!condition) {
    throw new Error('ASSERTION FAILED: ' + message);
  }
}

function runStressTest() {
  console.log('='.repeat(80));
  console.log('CHALLENGER 1: UNIFIED_LESSONS.JS NODE EVALUATION & STRESS-TEST');
  console.log('='.repeat(80));

  // 1. File existence and size
  assert(fs.existsSync(UNIFIED_LESSONS_PATH), 'unifiedLessons.js does not exist at ' + UNIFIED_LESSONS_PATH);
  const fileStat = fs.statSync(UNIFIED_LESSONS_PATH);
  const fileSizeKB = (fileStat.size / 1024).toFixed(2);
  console.log(`[1] File verified: ${fileSizeKB} KB (${fileStat.size} bytes)`);

  // 2. Memory baseline
  if (global.gc) global.gc();
  const memBefore = process.memoryUsage();

  // 3. VM Context Execution
  const fileContent = fs.readFileSync(UNIFIED_LESSONS_PATH, 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);

  const startTime = process.hrtime.bigint();
  vm.runInContext(fileContent, sandbox, { filename: 'unifiedLessons.js' });
  const evalDurationMs = Number(process.hrtime.bigint() - startTime) / 1e6;

  const memAfter = process.memoryUsage();
  const heapDeltaMB = ((memAfter.heapUsed - memBefore.heapUsed) / (1024 * 1024)).toFixed(2);

  console.log(`[2] VM Execution succeeded in ${evalDurationMs.toFixed(2)} ms (Heap delta: ${heapDeltaMB} MB)`);

  const ul = sandbox.window.UNIFIED_LESSONS;
  assert(ul !== null && typeof ul === 'object', 'window.UNIFIED_LESSONS is missing or not an object');
  console.log(`[3] UNIFIED_LESSONS Version: ${ul.version}`);

  // 4. Lessons Object Integrity
  assert(ul.lessons && typeof ul.lessons === 'object', 'ul.lessons missing');
  const lessonKeys = Object.keys(ul.lessons);
  console.log(`[4] Total compiled lessons: ${lessonKeys.length} (Expected: 38)`);
  assert(lessonKeys.length === 38, `Expected exactly 38 lessons, found ${lessonKeys.length}`);

  const requiredFields = [
    'id', 'subject', 'chapter', 'section', 'title', 'prerequisites',
    'intro', 'positioning', 'sections', 'examples', 'pitfalls',
    'summary', 'practice', 'practice_guides'
  ];

  for (const kid of lessonKeys) {
    const lesson = ul.lessons[kid];
    assert(lesson.id === kid, `Lesson key ${kid} mismatch with lesson.id ${lesson.id}`);

    // Verify all 14 student-facing keys are present
    for (const f of requiredFields) {
      assert(lesson[f] !== undefined && lesson[f] !== null, `Lesson ${kid} missing field ${f}`);
    }

    // Spec compliance: 'meta' MUST BE STRIPPED from unifiedLessons.js
    assert(lesson.meta === undefined, `Lesson ${kid} illegally retained 'meta' internal field!`);

    // Verify practice & practice_guides 1:1 matching
    assert(Array.isArray(lesson.practice), `Lesson ${kid}.practice must be an array`);
    assert(Array.isArray(lesson.practice_guides), `Lesson ${kid}.practice_guides must be an array`);
    assert(
      lesson.practice.length === lesson.practice_guides.length,
      `Lesson ${kid} practice length (${lesson.practice.length}) != practice_guides length (${lesson.practice_guides.length})`
    );

    const pgIds = lesson.practice_guides.map(g => g.question_id);
    for (let i = 0; i < lesson.practice.length; i++) {
      assert(
        lesson.practice[i] === pgIds[i],
        `Lesson ${kid} practice[${i}] (${lesson.practice[i]}) != practice_guides[${i}] (${pgIds[i]})`
      );
    }
  }
  console.log('    -> All 38 lessons contain valid schema and stripped meta.');

  // 5. Curriculum & Topological Invariant Stress-Test
  assert(ul.curriculum && typeof ul.curriculum === 'object', 'ul.curriculum missing');
  const subjects = ['english', 'math', 'physics', 'chemistry', 'biology'];
  let totalOrderCount = 0;

  for (const subj of subjects) {
    const sc = ul.curriculum[subj];
    assert(sc, `Curriculum missing subject ${subj}`);
    assert(Array.isArray(sc.order), `${subj}.order must be an array`);
    assert(Array.isArray(sc.chapters), `${subj}.chapters must be an array`);

    totalOrderCount += sc.order.length;
    console.log(`    -> ${subj.padEnd(10)}: order count = ${sc.order.length}, chapters = ${sc.chapters.length}`);

    // Topological sorting check: all prereqs must appear before lesson in order
    const indexMap = new Map();
    sc.order.forEach((id, idx) => indexMap.set(id, idx));

    let prereqChecks = 0;
    for (const [kid, lesson] of Object.entries(ul.lessons)) {
      if (lesson.subject === subj) {
        const myIndex = indexMap.get(kid);
        assert(myIndex !== undefined, `Lesson ${kid} not found in ${subj}.order`);
        for (const p of lesson.prerequisites) {
          const pIndex = indexMap.get(p);
          if (pIndex !== undefined) {
            prereqChecks++;
            assert(
              pIndex < myIndex,
              `Topological violation in ${subj}: Prerequisite ${p} (index ${pIndex}) is not before ${kid} (index ${myIndex})`
            );
          }
        }
      }
    }
  }
  console.log(`[5] Curriculum verified across 5 subjects. Total curriculum order count: ${totalOrderCount}`);
  assert(totalOrderCount === 963, `Expected total curriculum count 963, got ${totalOrderCount}`);

  // 6. JSON Serialization & Circular Reference Check
  const serStart = process.hrtime.bigint();
  const serialized = JSON.stringify(ul);
  const serDurationMs = Number(process.hrtime.bigint() - serStart) / 1e6;
  console.log(`[6] JSON serialization: Success in ${serDurationMs.toFixed(2)} ms (Payload size: ${(serialized.length / 1024).toFixed(2)} KB)`);

  // 7. Lookup & Hash Performance Stress (100,000 iterations)
  const lookupStart = process.hrtime.bigint();
  const iterations = 100000;
  for (let i = 0; i < iterations; i++) {
    const targetKey = lessonKeys[i % lessonKeys.length];
    const item = ul.lessons[targetKey];
    if (!item) throw new Error('Lookup failure on ' + targetKey);
  }
  const lookupDurationMs = Number(process.hrtime.bigint() - lookupStart) / 1e6;
  const opsPerSec = ((iterations / lookupDurationMs) * 1000).toFixed(0);
  console.log(`[7] Hash table lookup stress: ${iterations} operations in ${lookupDurationMs.toFixed(2)} ms (${opsPerSec} ops/sec)`);

  console.log('='.repeat(80));
  console.log('VERDICT: ALL NODE EVALUATION & STRESS TESTS PASSED.');
  console.log('='.repeat(80));
}

try {
  runStressTest();
  process.exit(0);
} catch (err) {
  console.error('\nFAIL:', err.message);
  process.exit(1);
}
