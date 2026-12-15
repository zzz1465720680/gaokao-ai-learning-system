/**
 * tools/tests/quality_gate_unified_lessons_stress.cjs
 *
 * Quality Gate Adversarial Verification 1:
 * - Scans js/data/unifiedLessons.js
 * - Strictly verifies exactly 146 questions indexed in question_index
 * - Strictly asserts ZERO placeholder questions (placeholder: true or "占位题（待替换）")
 * - Exhaustively verifies all 146 questions against the v3.1 schema and contracts
 * - Performance stress test: 100,000 lookups, serialization, memory footprint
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

function runQualityGate1() {
  console.log('='.repeat(80));
  console.log('QUALITY GATE 1: UNIFIED LESSONS 146 QUESTIONS & 0 PLACEHOLDER STRESS-TEST');
  console.log('='.repeat(80));

  // 1. File existence & basic loading
  assert(fs.existsSync(UNIFIED_LESSONS_PATH), 'File does not exist: ' + UNIFIED_LESSONS_PATH);
  const fileStat = fs.statSync(UNIFIED_LESSONS_PATH);
  console.log(`[1] File verified: ${(fileStat.size / 1024).toFixed(2)} KB (${fileStat.size} bytes)`);

  const sandbox = { window: {} };
  vm.createContext(sandbox);
  const content = fs.readFileSync(UNIFIED_LESSONS_PATH, 'utf8');

  const t0 = process.hrtime.bigint();
  vm.runInContext(content, sandbox, { filename: 'unifiedLessons.js' });
  const evalDurationMs = Number(process.hrtime.bigint() - t0) / 1e6;
  console.log(`[2] VM Execution succeeded in ${evalDurationMs.toFixed(2)} ms`);

  const ul = sandbox.window.UNIFIED_LESSONS;
  assert(ul && typeof ul === 'object', 'window.UNIFIED_LESSONS is missing or not an object');
  assert(ul.version, 'Missing ul.version');
  console.log(`[3] UNIFIED_LESSONS Version: ${ul.version}`);

  // 2. Lessons count
  const lessonKeys = Object.keys(ul.lessons || {});
  console.log(`[4] Total compiled lessons: ${lessonKeys.length} (Expected: 38)`);
  assert(lessonKeys.length === 38, `Expected exactly 38 lessons, got ${lessonKeys.length}`);

  // 3. Question Index and Question Order verification
  assert(ul.question_index && typeof ul.question_index === 'object', 'ul.question_index is missing');
  assert(ul.question_order && typeof ul.question_order === 'object', 'ul.question_order is missing');

  const questionIndexKeys = Object.keys(ul.question_index);
  console.log(`[5] Total indexed questions in question_index: ${questionIndexKeys.length} (Expected: 146)`);
  assert(questionIndexKeys.length === 146, `Expected exactly 146 questions in question_index, found ${questionIndexKeys.length}`);

  const questionOrderKeys = Object.keys(ul.question_order);
  assert(questionOrderKeys.length === 38, `Expected question_order to cover all 38 lessons, got ${questionOrderKeys.length}`);

  let totalQuestionsInOrder = 0;
  for (const [kid, qids] of Object.entries(ul.question_order)) {
    assert(Array.isArray(qids), `question_order[${kid}] must be an array`);
    totalQuestionsInOrder += qids.length;
    for (const qid of qids) {
      assert(ul.question_index[qid], `Question ${qid} in question_order[${kid}] not found in question_index`);
      assert(ul.question_index[qid].knowledge_id === kid, `Question ${qid} knowledge_id mismatch with order key ${kid}`);
    }
  }
  assert(totalQuestionsInOrder === 146, `Sum of question_order lengths ${totalQuestionsInOrder} != 146`);
  console.log(`    -> question_order integrity verified: 38 lessons, 146 question references`);

  // 4. Strict ZERO PLACEHOLDER Verification
  console.log('\n[6] Scanning for placeholder questions across entire dataset...');
  let placeholderCount = 0;
  const placeholderViolations = [];

  const forbiddenStrings = [
    '占位题',
    '待替换',
    'TODO',
    'FIXME',
    '【待替换',
    '【占位',
    'placeholder'
  ];

  for (const [qid, q] of Object.entries(ul.question_index)) {
    // Check placeholder boolean
    if (q.placeholder === true) {
      placeholderCount++;
      placeholderViolations.push({ qid, reason: 'q.placeholder === true' });
    }

    // Check textual fields
    const textsToCheck = [
      { field: 'stem', val: q.stem || '' },
      { field: 'source', val: q.source || '' },
      { field: 'origin', val: q.origin || '' },
      ...(Array.isArray(q.options) ? q.options.map((opt, i) => ({ field: `options[${i}]`, val: opt })) : []),
      ...(Array.isArray(q.analysis) ? q.analysis.map((step, i) => ({ field: `analysis[${i}]`, val: step })) : [])
    ];

    for (const { field, val } of textsToCheck) {
      for (const bad of forbiddenStrings) {
        if (typeof val === 'string' && val.includes(bad)) {
          placeholderCount++;
          placeholderViolations.push({ qid, reason: `Field ${field} contains forbidden placeholder text: "${bad}"` });
        }
      }
    }
  }

  // Also check ul.lessons questions[] and retest[]
  for (const [kid, lesson] of Object.entries(ul.lessons)) {
    for (const field of ['questions', 'retest']) {
      const arr = lesson[field] || [];
      for (let i = 0; i < arr.length; i++) {
        const q = arr[i];
        if (q.placeholder === true) {
          placeholderCount++;
          placeholderViolations.push({ qid: q.id || `${kid}.${field}[${i}]`, reason: 'q.placeholder === true in lesson' });
        }
        for (const bad of forbiddenStrings) {
          if (typeof q.stem === 'string' && q.stem.includes(bad)) {
            placeholderCount++;
            placeholderViolations.push({ qid: q.id, reason: `${field}[${i}].stem contains "${bad}"` });
          }
          if (typeof q.source === 'string' && q.source.includes(bad)) {
            placeholderCount++;
            placeholderViolations.push({ qid: q.id, reason: `${field}[${i}].source contains "${bad}"` });
          }
        }
      }
    }
  }

  console.log(`    -> Total placeholder violations detected: ${placeholderCount}`);
  if (placeholderCount > 0) {
    console.error('Placeholder violations:', placeholderViolations);
  }
  assert(placeholderCount === 0, `Detected ${placeholderCount} placeholder violations! Must be strictly 0.`);
  console.log('    -> [PASS] ZERO placeholder questions found! Exactly 0 placeholders across all 146 questions.');

  // 5. Exhaustive Question Quality & Schema Contracts Verification
  console.log('\n[7] Verifying contract schema for all 146 questions...');
  const subjectDistribution = {};
  const roleDistribution = { required: 0, retest: 0 };
  const originDistribution = { original: 0, sourced: 0 };
  const typeDistribution = { mcq: 0, subjective: 0 };
  const seenIds = new Set();

  for (const [qid, q] of Object.entries(ul.question_index)) {
    assert(!seenIds.has(qid), `Duplicate question ID detected: ${qid}`);
    seenIds.add(qid);

    // ID format: <KID>-P\d{2}
    const idRegex = new RegExp(`^${q.knowledge_id}-P\\d{2}$`);
    assert(idRegex.test(qid), `Question ID ${qid} does not match format ${q.knowledge_id}-P\\d{2}`);

    // Required fields
    assert(typeof q.stem === 'string' && q.stem.trim().length >= 10, `Question ${qid} stem is too short or not string`);
    assert(q.answer !== undefined && q.answer !== null && String(q.answer).trim() !== '', `Question ${qid} answer is missing or empty`);

    // Analysis steps
    assert(Array.isArray(q.analysis), `Question ${qid} analysis must be an array`);
    assert(q.analysis.length >= 2, `Question ${qid} analysis must have at least 2 steps, got ${q.analysis.length}`);
    for (let s = 0; s < q.analysis.length; s++) {
      assert(typeof q.analysis[s] === 'string' && q.analysis[s].trim().length > 0, `Question ${qid} analysis step ${s} is empty`);
    }

    // Role
    assert(q.role === 'required' || q.role === 'retest', `Question ${qid} role must be required or retest, got ${q.role}`);
    roleDistribution[q.role]++;

    // Origin & Source
    assert(q.origin === 'original' || q.origin === 'sourced', `Question ${qid} origin must be original or sourced, got ${q.origin}`);
    originDistribution[q.origin]++;
    assert(typeof q.source === 'string' && q.source.trim().length > 0, `Question ${qid} source is empty`);
    if (q.origin === 'original') {
      assert(q.source === 'AI 原创', `Question ${qid} origin is original but source is ${q.source} (must be 'AI 原创')`);
    } else {
      assert(q.source !== 'AI 原创', `Question ${qid} origin is sourced but source is 'AI 原创' (must be authentic cited source)`);
    }

    // Options (MCQ vs Subjective)
    if (Array.isArray(q.options) && q.options.length > 0) {
      typeDistribution.mcq++;
      assert(q.options.length >= 2 && q.options.length <= 8, `Question ${qid} options length ${q.options.length} not in 2..8`);
      for (let o = 0; o < q.options.length; o++) {
        const opt = q.options[o];
        assert(typeof opt === 'string' && opt.trim().length > 0, `Question ${qid} option ${o} is empty`);
        // Option should not have A. B. prefix
        assert(!/^[A-H][.、\s]/.test(opt), `Question ${qid} option ${o} contains redundant prefix: "${opt.slice(0, 5)}"`);
      }
      // Answer must be one of A-H corresponding to options
      assert(/^[A-H]$/.test(q.answer), `Question ${qid} MCQ answer must be single uppercase letter A-H, got ${q.answer}`);
      const ansIdx = q.answer.charCodeAt(0) - 65;
      assert(ansIdx < q.options.length, `Question ${qid} answer ${q.answer} out of range for options count ${q.options.length}`);
    } else {
      typeDistribution.subjective++;
    }

    // Subject tracking
    subjectDistribution[q.subject] = (subjectDistribution[q.subject] || 0) + 1;
  }

  console.log('    -> Subject distribution:');
  for (const [subj, count] of Object.entries(subjectDistribution)) {
    console.log(`       * ${subj.padEnd(12)}: ${count} questions`);
  }
  console.log(`    -> Role distribution: required = ${roleDistribution.required}, retest = ${roleDistribution.retest}`);
  console.log(`    -> Origin distribution: original = ${originDistribution.original}, sourced = ${originDistribution.sourced}`);
  console.log(`    -> Type distribution: MCQ = ${typeDistribution.mcq}, Subjective = ${typeDistribution.subjective}`);

  // 6. Performance & Stress Testing
  console.log('\n[8] High-throughput lookup stress test (100,000 iterations)...');
  const iterations = 100000;
  const qidList = Object.keys(ul.question_index);
  const tLookupStart = process.hrtime.bigint();
  for (let i = 0; i < iterations; i++) {
    const targetQid = qidList[i % qidList.length];
    const item = ul.question_index[targetQid];
    if (!item || item.id !== targetQid) {
      throw new Error(`Lookup failure for ${targetQid}`);
    }
  }
  const lookupDurationMs = Number(process.hrtime.bigint() - tLookupStart) / 1e6;
  const qOpsPerSec = ((iterations / lookupDurationMs) * 1000).toFixed(0);
  console.log(`    -> 100,000 lookups completed in ${lookupDurationMs.toFixed(2)} ms (${qOpsPerSec} ops/sec)`);

  // 7. JSON serialization test
  console.log('\n[9] Serialization stress test...');
  const tSer = process.hrtime.bigint();
  const serialized = JSON.stringify(ul.question_index);
  const serDurationMs = Number(process.hrtime.bigint() - tSer) / 1e6;
  console.log(`    -> JSON serialization of question_index (${(serialized.length / 1024).toFixed(2)} KB) in ${serDurationMs.toFixed(2)} ms`);

  console.log('\n' + '='.repeat(80));
  console.log('QUALITY GATE 1 VERDICT: ALL CHECKS PASSED EMPIRICALLY (146 Qs, 0 Placeholders)');
  console.log('='.repeat(80));
}

try {
  runQualityGate1();
  process.exit(0);
} catch (err) {
  console.error('\n[QUALITY GATE 1 FAILURE]:', err.stack);
  process.exit(1);
}
