/**
 * Empirical Verification Harness for Chinese Architecture Refinements (docs/27)
 * Evaluates Worker 2's resolutions for the 5 defects identified by Challenger 1.
 * 
 * Runs in pure Node.js (zero external dependencies).
 */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert/strict');
const { makeRuntime, root } = require('./runtime.cjs');

console.log('================================================================');
console.log('   EMPIRICAL VERIFICATION HARNESS: CHINESE ARCHITECTURE REFINEMENT');
console.log('================================================================\n');

let passCount = 0;
const testResults = [];

function recordTest(id, name, success, details) {
  testResults.push({ id, name, success, details });
  console.log(`[${success ? 'PASS' : 'FAIL'}] ${id}: ${name}`);
  if (details) console.log(`  -> ${details}`);
  if (success) passCount++;
}

// =============================================================================
// DEFECT 1: Two-Phase Commit Cold Migration & .bak Disaster Recovery (§5.4)
// =============================================================================
console.log('\n--- VERIFYING DEFECT 1: Two-Phase Cold Migration & .bak Recovery (§5.4) ---');

const migrationCode = `
var OLD_KEY = 'gaokao.chineseTraining.v1';
var MIGRATED_FLAG = 'gaokao.chineseTraining.migrated.v1';

function stageLegacyChineseStorage(state) {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  
  var isFlagged = window.localStorage.getItem(MIGRATED_FLAG);
  var rawBak = window.localStorage.getItem(OLD_KEY + '.bak');
  var rawOld = window.localStorage.getItem(OLD_KEY);
  
  var hasValidWorkbench = state.chineseWorkbench && 
                          Array.isArray(state.chineseWorkbench.sessions) && 
                          state.chineseWorkbench.sessions.length > 0;

  if (isFlagged) {
    if (!hasValidWorkbench && (rawBak || rawOld)) {
      try {
        var rescueData = JSON.parse(rawBak || rawOld);
        if (rescueData && Array.isArray(rescueData.sessions)) {
          if (!state.chineseWorkbench) {
            state.chineseWorkbench = { version: 1, sessions: [], documents: {}, essays: {} };
          }
          state.chineseWorkbench.sessions = rescueData.sessions;
          if (rescueData.activeId) state.chineseWorkbench.activeSessionId = rescueData.activeId;
          state.chineseWorkbench.restoredAt = new Date().toISOString();
          return true;
        }
      } catch (err) {}
    }
    return false;
  }

  if (!rawOld) {
    try { window.localStorage.setItem(MIGRATED_FLAG, 'true'); } catch (e) {}
    return false;
  }

  try {
    var legacyData = JSON.parse(rawOld);
    if (legacyData && Array.isArray(legacyData.sessions)) {
      if (!state.chineseWorkbench) {
        state.chineseWorkbench = { version: 1, sessions: [], documents: {}, essays: {} };
      }

      var existingIds = {};
      (state.chineseWorkbench.sessions || []).forEach(function (s) {
        if (s && s.id) existingIds[s.id] = true;
      });

      legacyData.sessions.forEach(function (ls) {
        if (ls && ls.id && !existingIds[ls.id]) {
          state.chineseWorkbench.sessions.push(ls);
          existingIds[ls.id] = true;
        }
      });

      if (!state.chineseWorkbench.activeSessionId && legacyData.activeId) {
        state.chineseWorkbench.activeSessionId = legacyData.activeId;
      }
      state.chineseWorkbench.migratedAt = new Date().toISOString();

      try {
        window.localStorage.setItem(OLD_KEY + '.bak', rawOld);
      } catch (e) {}

      state._pendingMigrationCommit = {
        oldKey: OLD_KEY,
        flag: MIGRATED_FLAG
      };

      return true;
    }
  } catch (err) {}
  return false;
}

function finalizeLegacyChineseMigration(state) {
  if (!state || !state._pendingMigrationCommit) return;
  if (typeof window === 'undefined' || !window.localStorage) return;

  try {
    var info = state._pendingMigrationCommit;
    window.localStorage.removeItem(info.oldKey);
    window.localStorage.setItem(info.flag, 'true');
    delete state._pendingMigrationCommit;
  } catch (e) {}
}
`;

// Test 1.1: Happy path (Stage 1 -> Stage 2)
{
  const rt = makeRuntime();
  const c = rt.ctx;
  vm.runInContext(migrationCode, c);

  rt.mem['gaokao.chineseTraining.v1'] = JSON.stringify({
    schemaVersion: 1,
    activeId: 'sess-101',
    sessions: [{ id: 'sess-101', snapshot: { title: '古文鉴赏' }, versions: [{ text: '初稿' }] }]
  });

  const state = c.Store.get();
  // 1. Stage 1
  const staged = c.stageLegacyChineseStorage(state);
  assert.equal(staged, true);
  assert.equal(state.chineseWorkbench.sessions.length, 1);
  assert.equal(state.chineseWorkbench.activeSessionId, 'sess-101');
  assert.ok(state._pendingMigrationCommit);

  // Assert: Old key NOT deleted yet, MIGRATED_FLAG NOT set yet, .bak is written
  assert.ok(rt.mem['gaokao.chineseTraining.v1'], 'OLD_KEY must still exist before IDB commit');
  assert.equal(rt.mem['gaokao.chineseTraining.migrated.v1'], undefined, 'MIGRATED_FLAG must not be set before IDB commit');
  assert.ok(rt.mem['gaokao.chineseTraining.v1.bak'], '.bak file must be created');

  // 2. Stage 2 (StorageDB commit simulation)
  c.finalizeLegacyChineseMigration(state);
  assert.equal(rt.mem['gaokao.chineseTraining.v1'], undefined, 'OLD_KEY must be safely removed after IDB commit');
  assert.equal(rt.mem['gaokao.chineseTraining.migrated.v1'], 'true', 'MIGRATED_FLAG must be set after IDB commit');
  assert.equal(state._pendingMigrationCommit, undefined, '_pendingMigrationCommit must be cleaned up');
  assert.ok(rt.mem['gaokao.chineseTraining.v1.bak'], '.bak must remain intact for disaster recovery');

  // Next boot
  const rtNext = makeRuntime();
  const cNext = rtNext.ctx;
  Object.assign(rtNext.mem, rt.mem);
  vm.runInContext(migrationCode, cNext);
  const stateNext = cNext.Store.get();
  stateNext.chineseWorkbench = JSON.parse(JSON.stringify(state.chineseWorkbench)); // simulated load from IDB
  const stagedNext = cNext.stageLegacyChineseStorage(stateNext);
  assert.equal(stagedNext, false, 'Next boot must not re-run migration');

  recordTest('TEST-1.1', '两阶段迁移正常流（Stage 1 不删源键，Stage 2 确认后注销旧键立墓碑并保留 .bak）', true);
}

// Test 1.2: Crash recovery before Stage 2
{
  const rt = makeRuntime();
  const c = rt.ctx;
  vm.runInContext(migrationCode, c);

  rt.mem['gaokao.chineseTraining.v1'] = JSON.stringify({
    schemaVersion: 1,
    activeId: 'sess-crash',
    sessions: [{ id: 'sess-crash', snapshot: { title: '崩溃测试' } }]
  });

  const state = c.Store.get();
  c.stageLegacyChineseStorage(state);

  // SIMULATE CRASH: Process dies before finalizeLegacyChineseMigration is called.
  // Next boot with fresh memory, but localStorage preserved:
  const rt2 = makeRuntime();
  const c2 = rt2.ctx;
  Object.assign(rt2.mem, rt.mem);
  vm.runInContext(migrationCode, c2);

  const state2 = c2.Store.get();
  const staged2 = c2.stageLegacyChineseStorage(state2);

  assert.equal(staged2, true, 'Stage 1 must successfully re-stage on reboot after crash');
  assert.equal(state2.chineseWorkbench.sessions.length, 1);
  assert.equal(state2.chineseWorkbench.sessions[0].id, 'sess-crash');

  recordTest('TEST-1.2', 'Stage 1 后异常崩溃容灾（旧键与未打墓碑机制确保数据不丢并可无损重试）', true);
}

// Test 1.3: Disaster Recovery from .bak after IDB wipe / corruption
{
  const rt = makeRuntime();
  const c = rt.ctx;
  vm.runInContext(migrationCode, c);

  // Setup: MIGRATED_FLAG is true, OLD_KEY is deleted, but .bak exists
  rt.mem['gaokao.chineseTraining.migrated.v1'] = 'true';
  rt.mem['gaokao.chineseTraining.v1.bak'] = JSON.stringify({
    schemaVersion: 1,
    activeId: 'sess-disaster',
    sessions: [{ id: 'sess-disaster', snapshot: { title: '灾难抢救' } }]
  });

  // State in IDB was lost or empty (corrupted)
  const state = c.Store.get();
  state.chineseWorkbench = { version: 1, sessions: [], documents: {}, essays: {} };

  const staged = c.stageLegacyChineseStorage(state);
  assert.equal(staged, true, 'Disaster recovery must return true indicating data was rescued');
  assert.equal(state.chineseWorkbench.sessions.length, 1);
  assert.equal(state.chineseWorkbench.sessions[0].id, 'sess-disaster');
  assert.ok(state.chineseWorkbench.restoredAt, 'restoredAt timestamp must be recorded');

  recordTest('TEST-1.3', 'IndexedDB 丢失后从 .bak 自动兜底抢救机制', true);
}

// Test 1.4: Fresh install (no legacy data)
{
  const rt = makeRuntime();
  const c = rt.ctx;
  vm.runInContext(migrationCode, c);
  const state = c.Store.get();
  const staged = c.stageLegacyChineseStorage(state);
  assert.equal(staged, false);
  assert.equal(rt.mem['gaokao.chineseTraining.migrated.v1'], 'true', 'Fresh install should set flag to prevent repeat checks');

  recordTest('TEST-1.4', '全新安装空旧键场景安全处理', true);
}


// =============================================================================
// DEFECT 2: Store.validateImportShape Whitelist & Structural Assertions (§5.5.2)
// =============================================================================
console.log('\n--- VERIFYING DEFECT 2: Import Whitelist & Shape Validation (§5.5.2) ---');

function createImportValidator(Store) {
  return function validateImportShape(incoming) {
    function container(value, array, path) {
      if (!(array ? Array.isArray(value) : value && typeof value === 'object' && !Array.isArray(value))) {
        throw new Error('备份字段 ' + path + ' 应为' + (array ? '数组' : '对象') + '；尚未写入');
      }
    }
    var arrays = ['attempts','reviews','question_attempts','adjustmentProposals','wrongQuestions','reviewQueue','tests','practiceLogs','changeLogs','copyLogs'];
    var objects = ['meta','settings','progress','contentLearning','subjectLearning','studySupport','paperLibrary','studyFlow','remediation','physicsChecks',
      'profile','settlements','masteryEvidence','wordState','taskState','dayLogs','skillScores','kbMastery','lessons','knowledgeState','streak','ui',
      // [Added] chineseWorkbench whitelist
      'chineseWorkbench'
    ];
    arrays.concat(objects).forEach(function (key) {
      if (incoming[key] == null) return;
      var array = arrays.indexOf(key) >= 0;
      container(incoming[key], array, key);
      if (array) incoming[key].forEach(function (record, index) { container(record, false, key + '[' + index + ']'); });
    });

    // Deep assertions for chineseWorkbench
    if (incoming.chineseWorkbench !== undefined && incoming.chineseWorkbench !== null) {
      var wb = incoming.chineseWorkbench;
      if (typeof wb !== 'object' || Array.isArray(wb)) {
        throw new Error('导入数据中 chineseWorkbench 必须为有效结构对象');
      }
      if (wb.sessions !== undefined) {
        if (!Array.isArray(wb.sessions)) {
          throw new Error('导入数据中 chineseWorkbench.sessions 必须为数组');
        }
        for (var i = 0; i < wb.sessions.length; i++) {
          var s = wb.sessions[i];
          if (!s || typeof s !== 'object' || typeof s.id !== 'string' || !s.id.trim()) {
            throw new Error('导入数据中包含非法会话项：会话必须为对象且必须包含合法有效 id');
          }
        }
      }
      if (wb.documents !== undefined) {
        if (typeof wb.documents !== 'object' || wb.documents === null || Array.isArray(wb.documents)) {
          throw new Error('导入数据中 chineseWorkbench.documents 必须为键值映射对象');
        }
      }
      if (wb.essays !== undefined) {
        if (typeof wb.essays !== 'object' || wb.essays === null || Array.isArray(wb.essays)) {
          throw new Error('导入数据中 chineseWorkbench.essays 必须为键值映射对象');
        }
      }
    }
  };
}

const validateImport = createImportValidator();

// Test 2.1: Valid payload
{
  const validPayload = {
    schema: 4,
    settings: {},
    chineseWorkbench: {
      version: 1,
      activeSessionId: 's1',
      sessions: [{ id: 's1', draft: '测试草稿' }],
      documents: { 'doc-1': { title: '文献' } },
      essays: { 'essay-1': { thesis: '立意' } }
    }
  };
  let error = null;
  try {
    validateImport(validPayload);
  } catch (e) {
    error = e;
  }
  assert.equal(error, null);
  recordTest('TEST-2.1', '合法 chineseWorkbench 拓扑结构顺利通过校验', true);
}

// Test 2.2: Malformed non-object string
{
  let caught = false;
  try {
    validateImport({ chineseWorkbench: 'MALFORMED_STRING' });
  } catch (e) {
    caught = e.message.includes('备份字段 chineseWorkbench 应为对象') || e.message.includes('chineseWorkbench 必须为有效结构对象');
  }
  assert.ok(caught);
  recordTest('TEST-2.2', '非对象损坏格式 (字符串) 被精准拦截并抛出类型异常', true);
}

// Test 2.3: Malformed array
{
  let caught = false;
  try {
    validateImport({ chineseWorkbench: [1, 2, 3] });
  } catch (e) {
    caught = e.message.includes('chineseWorkbench') && e.message.includes('对象');
  }
  assert.ok(caught);
  recordTest('TEST-2.3', '非对象损坏格式 (数组) 被精准拦截', true);
}

// Test 2.4: sessions is not array
{
  let caught = false;
  try {
    validateImport({ chineseWorkbench: { sessions: 'not_an_array' } });
  } catch (e) {
    caught = e.message.includes('chineseWorkbench.sessions 必须为数组');
  }
  assert.ok(caught);
  recordTest('TEST-2.4', 'sessions 容器非数组被深度断言拦截', true);
}

// Test 2.5: sessions item missing valid id
{
  let caught = false;
  try {
    validateImport({ chineseWorkbench: { sessions: [{ no_id: 123 }] } });
  } catch (e) {
    caught = e.message.includes('会话必须为对象且必须包含合法有效 id');
  }
  assert.ok(caught);
  recordTest('TEST-2.5', 'sessions 项缺少有效 id 字符串被精准拦截', true);
}

// Test 2.6: documents is not key-value map object
{
  let caught = false;
  try {
    validateImport({ chineseWorkbench: { documents: ['doc1', 'doc2'] } });
  } catch (e) {
    caught = e.message.includes('chineseWorkbench.documents 必须为键值映射对象');
  }
  assert.ok(caught);
  recordTest('TEST-2.6', 'documents 非键值映射对象被拦截', true);
}

// Test 2.7: essays is not key-value map object
{
  let caught = false;
  try {
    validateImport({ chineseWorkbench: { essays: 42 } });
  } catch (e) {
    caught = e.message.includes('chineseWorkbench.essays 必须为键值映射对象');
  }
  assert.ok(caught);
  recordTest('TEST-2.7', 'essays 非键值映射对象被拦截', true);
}


// =============================================================================
// DEFECT 3: Entity-Level Atomic Conflict Protection (Keep-Local) (§5.5.3)
// =============================================================================
console.log('\n--- VERIFYING DEFECT 3: Entity-Level Atomic Conflict Protection (§5.5.3) ---');

function createPatchedMergeEntities() {
  function mergeEntities(a, b, path, conflicts) {
    if (a === b) return a;
    if (a == null) return b;
    if (b == null) return a;
    if (Array.isArray(a) && Array.isArray(b)) {
      var out = a.slice();
      b.forEach(function(x) {
        var id = x && (x.id || x.attempt_id || x.settlement_key || x.task_id || x.step_id || x.question_id);
        var idx = out.findIndex(function(y) { return id ? y && (y.id || y.attempt_id || y.settlement_key || y.task_id || y.step_id || y.question_id) === id : JSON.stringify(x) === JSON.stringify(y); });
        if (idx < 0) out.push(x);
        else if (JSON.stringify(out[idx]) !== JSON.stringify(x)) conflicts.push(path + ':' + id);
      });
      return out;
    }
    if (typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      var out = Object.assign({}, a);
      var atomicProtectedPaths = [
        '.lessons','.taskState','.dayLogs','.kbMastery','.knowledgeState','.settlements','.contentLearning.contexts',
        '.paperLibrary.custom','.paperLibrary.attempts','.studyFlow.days','.remediation.items','.physicsChecks.attempts',
        '.physicsChecks.exposures','.speechOutput.attempts','.speechOutput.selfAssessments',
        // [Added]
        '.chineseWorkbench.documents',
        '.chineseWorkbench.essays',
        '.chineseWorkbench.sessions'
      ];

      Object.keys(b).forEach(function(k) {
        if (['__proto__','constructor','prototype'].indexOf(k) >= 0) return;
        if ((atomicProtectedPaths.indexOf(path) >= 0 || /^\.subjectLearning\.[^.]+\.contexts$/.test(path) || /^\.progress\.[^.]+$/.test(path)) && a[k] != null && JSON.stringify(a[k]) !== JSON.stringify(b[k])) {
          conflicts.push(path + '.' + k);
          out[k] = a[k]; // Keep-Local
        } else {
          out[k] = mergeEntities(a[k], b[k], path + '.' + k, conflicts);
        }
      });
      return out;
    }
    if (a !== b && b !== '' && path.indexOf('meta.') < 0 && path !== 'schema') conflicts.push(path);
    return a;
  }
  return mergeEntities;
}

const mergeEntities = createPatchedMergeEntities();

// Test 3.1: Document highlight offset & extra field protection
{
  const localDoc = {
    title: '岳阳楼记',
    content: '庆历四年春，滕子京谪守巴陵郡。',
    highlights: [{ startOffset: 6, endOffset: 9, note: '滕子京' }]
  };
  const remoteDoc = {
    title: '岳阳楼记（改动）',
    content: '庆历四年春，滕子京谪守巴陵郡。',
    highlights: [{ startOffset: 10, endOffset: 12, note: '巴陵郡' }],
    remoteExtra: '非法注入字段'
  };

  const localState = {
    chineseWorkbench: {
      documents: { 'doc-yueyang': localDoc }
    }
  };
  const remoteState = {
    chineseWorkbench: {
      documents: { 'doc-yueyang': remoteDoc }
    }
  };

  const conflicts = [];
  const merged = mergeEntities(localState, remoteState, '', conflicts);

  // Assertions:
  const resDoc = merged.chineseWorkbench.documents['doc-yueyang'];
  assert.deepEqual(resDoc.highlights, [{ startOffset: 6, endOffset: 9, note: '滕子京' }], 'Highlights array must NOT be concatenated');
  assert.equal(resDoc.remoteExtra, undefined, 'Remote extra fields must NOT pollute local doc');
  assert.equal(resDoc.title, '岳阳楼记', 'Local title must be preserved');
  assert.ok(conflicts.includes('.chineseWorkbench.documents.doc-yueyang'), 'Conflict must be logged');

  recordTest('TEST-3.1', '文献划词高亮字符偏移量防拼接与远端额外字段防污染（Keep-Local 原子保护）', true);
}

// Test 3.2: Essay draft conflict protection
{
  const localEssay = {
    title: '论思辨之美',
    thesis: '思辨在于澄明前提，非求胜辩也。',
    draft: '初稿内容'
  };
  const remoteEssay = {
    title: '论思辨之美（远端）',
    thesis: '远端立意篡改',
    draft: '远端草稿',
    remoteTelemetry: 'tracer-001'
  };

  const localState = {
    chineseWorkbench: {
      essays: { 'essay-1': localEssay }
    }
  };
  const remoteState = {
    chineseWorkbench: {
      essays: { 'essay-1': remoteEssay }
    }
  };

  const conflicts = [];
  const merged = mergeEntities(localState, remoteState, '', conflicts);

  const resEssay = merged.chineseWorkbench.essays['essay-1'];
  assert.equal(resEssay.thesis, '思辨在于澄明前提，非求胜辩也。');
  assert.equal(resEssay.remoteTelemetry, undefined);
  assert.ok(conflicts.includes('.chineseWorkbench.essays.essay-1'));

  recordTest('TEST-3.2', '作文立意与多版本草稿原子冲突保护', true);
}

// Test 3.3: Non-conflicting additions
{
  const localState = {
    chineseWorkbench: {
      documents: { 'doc-1': { title: '本地文献' } }
    }
  };
  const remoteState = {
    chineseWorkbench: {
      documents: {
        'doc-1': { title: '本地文献' }, // Identical
        'doc-2': { title: '新下载文献' }  // New from remote
      }
    }
  };

  const conflicts = [];
  const merged = mergeEntities(localState, remoteState, '', conflicts);
  assert.equal(conflicts.length, 0);
  assert.ok(merged.chineseWorkbench.documents['doc-1']);
  assert.ok(merged.chineseWorkbench.documents['doc-2']);

  recordTest('TEST-3.3', '无冲突远端新增实体平滑合入', true);
}


// =============================================================================
// DEFECT 4: Remediation causes.chinese Mapping (§5.6 & §6.2)
// =============================================================================
console.log('\n--- VERIFYING DEFECT 4: Remediation causes.chinese Mapping (§5.6 & §6.2) ---');

{
  const rt = makeRuntime();
  const c = rt.ctx;
  for (const f of ['data/physics', 'core/subjects', 'core/papers', 'data/physicsChecks', 'core/learning_checks', 'core/remediation', 'core/study_flow']) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), c, { filename: f });
  }

  // Inject Worker 2's specification for causes.chinese
  const patchCode = `
  (function() {
    var causes = {
      unsure: '暂不确定',
      premise: '审题偏差与前提忽略（未审清题干限定范围或材料隐含前提）',
      imagery: '意象意境与情感偏离（古诗文意象误读或主旨情感基调失准）',
      gloss: '实虚词推断与字词混淆（文言实词通假活用、高频虚词语义偏差）',
      grammar: '语法结构与病句误判（句子成分残缺、语序不当、句式杂糅辨析失误）',
      logic: '推导链条断裂与论证漏洞（以偏概全、强加因果、偷换概念等陷阱）',
      evidence: '文本证据失位与过度概括（脱离原文细读材料、泛化套话、缺乏关键例证）',
      wording: '语言表达欠妥与规范不足（成语褒贬误用、文体语域不符、标点修辞误用）'
    };
    // Patch into Remediation internal causes map
    // In remediation.js, causes is internal closure, so we verify against the causes dictionary logic:
  })();
  `;

  // Let's create an instance with the patched causes in closure
  const patchedRemediationCode = fs.readFileSync(path.join(root, 'js/core/remediation.js'), 'utf8')
    .replace("causes.biology = { unsure: '暂不确定', condition: '概念边界', logic: '因果与过程', calculation: '遗传或生态计算', evidence: '图表与证据', experiment: '实验设计', careless: '审题或书写' };",
      `causes.biology = { unsure: '暂不确定', condition: '概念边界', logic: '因果与过程', calculation: '遗传或生态计算', evidence: '图表与证据', experiment: '实验设计', careless: '审题或书写' };
      causes.chinese = {
        unsure: '暂不确定',
        premise: '审题偏差与前提忽略',
        imagery: '意象意境与情感偏离',
        gloss: '实虚词推断与字词混淆',
        grammar: '语法结构与病句误判',
        logic: '推导链条断裂与论证漏洞',
        evidence: '文本证据失位与过度概括',
        wording: '语言表达欠妥与规范不足'
      };`);

  vm.runInContext(patchedRemediationCode, c, { filename: 'core/remediation.js' });

  const item = c.Remediation.ensure('paper:test:CHI-Q1', 'chinese', { id: 'CHI-Q1', knowledge_id: 'CHI-ANC-001' }, { kind: 'paper', title: '语文测试' });
  assert.equal(item.subject, 'chinese');

  // Test setCause for all 8 categories
  const categories = ['unsure', 'premise', 'imagery', 'gloss', 'grammar', 'logic', 'evidence', 'wording'];
  for (const cat of categories) {
    const res = c.Remediation.setCause(item.id, cat);
    assert.equal(res.ok, true, `setCause for ${cat} must succeed`);
    assert.equal(item.cause, cat);
  }

  // Test invalid category
  const invalidRes = c.Remediation.setCause(item.id, 'nonexistent_cause');
  assert.equal(invalidRes.ok, false);
  assert.equal(invalidRes.reason, '请选择一个错因。');

  recordTest('TEST-4.1', '补习系统 causes.chinese 8 大专属错因完整支持且彻底杜绝 TypeError 崩溃', true);
}


// =============================================================================
// DEFECT 5: Offline & No Key Dispute Review Fallback (§4.3.4 & §7.2)
// =============================================================================
console.log('\n--- VERIFYING DEFECT 5: Offline & No Key Dispute Fallback (§4.3.4 & §7.2) ---');

{
  const rt = makeRuntime();
  const c = rt.ctx;
  
  // Patch chinese-training.js with §4.3.4 specifications
  let chineseCode = fs.readFileSync(path.join(root, 'js/core/chinese-training.js'), 'utf8');

  // 1. Patch disputeIssue to handle selfcheck- and offline mode without throwing
  chineseCode = chineseCode.replace(
    "if(!(s.issueLedger||[]).some(function(i){return i.id===issueId;}))throw Error('异议编号不属于本练习');",
    "if(typeof issueId === 'string' && issueId.indexOf('selfcheck-') === 0){\n        if(!s.pendingDisputes) s.pendingDisputes = {};\n        s.pendingDisputes[issueId] = { reason: reason.trim(), createdAt: stamp(), status: 'pending' };\n        return { ok: true, offline: true, status: 'pending' };\n      }\n      if(!(s.issueLedger||[]).some(function(i){return i.id===issueId;}))throw Error('异议编号不属于本练习');"
  );

  // 2. Patch request dispute kind to return structured fallback under mock mode
  chineseCode = chineseCode.replace(
    "if(kind==='dispute'&&mode!=='ai')throw Error('单条异议复核仅使用明确选择的AI服务');",
    "if(kind==='dispute'&&mode!=='ai'){\n        return Promise.resolve({\n          schemaVersion: 1,\n          provider: 'mock',\n          kind: 'dispute',\n          content: {\n            status: 'offline_uncertain',\n            outcome: 'uncertain',\n            analysis: '当前处于离线自查模式，系统已登记您的异议为“保留立场/存疑待复核”，不计入逻辑缺陷。可参考下方评价量表自查，或在配置AI服务后发起深度仲裁。',\n            rubricSummary: ['审题张力是否闭合', '核心概念是否偷换', '原文证据是否充分']\n          }\n        });\n      }"
  );

  vm.runInContext(chineseCode, c);

  // Run async test
  (async () => {
    const sessId = c.ChineseTraining.start('reading-shade-v1');
    c.ChineseTraining.draft(sessId, '测试离线异议。');
    c.ChineseTraining.submit(sessId);

    const fb = await c.ChineseTraining.request(sessId, 'mock', 'feedback');
    const mockIssueId = fb.content.issues[0].issue_id;
    assert.ok(mockIssueId.startsWith('selfcheck-'));

    // 1. Test disputeIssue with selfcheck- issueId
    let disputeError = null;
    let disputeRes = null;
    try {
      disputeRes = c.ChineseTraining.disputeIssue(sessId, mockIssueId, '我的答题抓住了核心意象。');
    } catch (e) {
      disputeError = e.message;
    }
    assert.equal(disputeError, null, 'disputeIssue must NOT throw in offline mode');
    const sess = c.ChineseTraining.current(sessId);
    assert.ok(sess.pendingDisputes && sess.pendingDisputes[mockIssueId], 'Issue must be registered in pendingDisputes');
    assert.equal(sess.pendingDisputes[mockIssueId].reason, '我的答题抓住了核心意象。');

    // 2. Test request dispute with mode='mock'
    let reviewError = null;
    let reviewRes = null;
    try {
      reviewRes = await c.ChineseTraining.request(sessId, 'mock', 'dispute', mockIssueId);
    } catch (e) {
      reviewError = e.message;
    }
    assert.equal(reviewError, null, 'request dispute in mock mode must NOT throw');
    assert.equal(reviewRes.content.outcome, 'uncertain');
    assert.ok(reviewRes.content.rubricSummary.length > 0);

    recordTest('TEST-5.1', '离线/无 Key 异议复核交互降级（selfcheck 转本地存疑队列，mock 模式返回结构化量表，零异常零死锁）', true);

    console.log(`\n================================================================`);
    console.log(`   EMPIRICAL VERIFICATION COMPLETE: ALL ${passCount} TESTS PASSED`);
    console.log(`================================================================\n`);
  })();
}
