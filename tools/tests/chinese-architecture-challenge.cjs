/**
 * Empirical Verification Harness for Chinese Architecture Challenge (docs/27)
 * Runs in pure Node.js (zero external dependencies).
 * 
 * Verifies:
 * 1. Remediation missing causes.chinese causing runtime crash in setCause()
 * 2. Plan B single-question deadlock (canRetest === false & stuck retest)
 * 3. docs/27 §5.4 cold migration premature destruction & data loss vulnerability
 * 4. Store.validateImportShape missing chineseWorkbench validation
 * 5. Store.mergeEntities array/field pollution on non-whitelisted documents/essays
 * 6. Offline/mock mode dispute limitation in existing chinese-training.js
 */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert/strict');
const { makeRuntime, root } = require('./runtime.cjs');

console.log('================================================================');
console.log('   EMPIRICAL CHALLENGE HARNESS: CHINESE ARCHITECTURE (DOCS/27)  ');
console.log('================================================================\n');

let passCount = 0;
let challengeFindings = [];

function recordFinding(id, title, detail) {
  challengeFindings.push({ id, title, detail });
  console.log(`[CHALLENGE DETECTED] ${id}: ${title}\n  -> ${detail}\n`);
}

// -----------------------------------------------------------------------------
// Challenge 1: causes.chinese missing in remediation.js causes TypeError
// -----------------------------------------------------------------------------
{
  const c = makeRuntime().ctx;
  for (const f of ['data/physics', 'core/subjects', 'core/papers', 'data/physicsChecks', 'core/learning_checks', 'core/remediation', 'core/study_flow']) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), c, { filename: f });
  }

  const item = c.Remediation.ensure('paper:test:Q1', 'chinese', { id: 'Q1', knowledge_id: 'CHI-001' }, { kind: 'paper', title: '语文试卷' });
  let crashed = false;
  try {
    c.Remediation.setCause(item.id, 'unsure');
  } catch (err) {
    crashed = true;
    recordFinding(
      'CHAL-01-REMEDIATION-CRASH',
      'remediation.js 缺少 causes.chinese 导致 setCause 抛出 TypeError',
      `调用 Remediation.setCause(item.id, 'unsure') 触发未捕获异常: ${err.message}`
    );
  }
  assert.ok(crashed);
  passCount++;
}

// -----------------------------------------------------------------------------
// Challenge 2: Plan B canRetest deadlock on single-question subjective items
// -----------------------------------------------------------------------------
{
  const c = makeRuntime().ctx;
  for (const f of ['data/physics', 'core/subjects', 'core/papers', 'data/physicsChecks', 'core/learning_checks', 'core/remediation', 'core/study_flow']) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), c, { filename: f });
  }

  const item = c.Remediation.ensure('course:chinese:CHI-ESSAY:1:Q1', 'chinese', { id: 'Q1', knowledge_id: 'CHI-ESSAY-001' }, { kind: 'course', title: '大作文' });
  assert.equal(c.Remediation.canRetest(item), false);
  item.status = 'retest';
  assert.equal(c.Remediation.stuck().length, 1);
  const startRes = c.Remediation.start(item.id);
  assert.equal(startRes.ok, false);
  assert.ok(startRes.reason.includes('缺少对应的不同练习题'));

  recordFinding(
    'CHAL-02-PLAN-B-DEADLOCK-CONFIRMED',
    '方案 B 在主观大题无第 2 道题时必然触发 canRetest() === false 死锁（支持文档断言）',
    '主观题无法自动匹配第二道变式题，导致 Remediation 陷入 stuck 且 start() 拒绝执行，证实文档第 4 章断言准确'
  );
  passCount++;
}

// -----------------------------------------------------------------------------
// Challenge 3: docs/27 §5.4 migration algorithm premature destruction vulnerability
// -----------------------------------------------------------------------------
{
  const rt = makeRuntime();
  const c = rt.ctx;
  const mem = rt.mem;

  const migrationCode = `
  function migrateLegacyChineseStorage(state) {
    var OLD_KEY = 'gaokao.chineseTraining.v1';
    var MIGRATED_FLAG = 'gaokao.chineseTraining.migrated.v1';
    if (typeof window === 'undefined' || !window.localStorage) return false;
    if (window.localStorage.getItem(MIGRATED_FLAG)) return false;
    var raw = window.localStorage.getItem(OLD_KEY);
    if (!raw) { try { window.localStorage.setItem(MIGRATED_FLAG, 'true'); } catch (e) {} return false; }
    try {
      var legacyData = JSON.parse(raw);
      if (legacyData && Array.isArray(legacyData.sessions)) {
        if (!state.chineseWorkbench) state.chineseWorkbench = { version: 1, sessions: [], documents: {}, essays: {} };
        var existingIds = {};
        (state.chineseWorkbench.sessions || []).forEach(function (s) { if (s && s.id) existingIds[s.id] = true; });
        legacyData.sessions.forEach(function (ls) { if (ls && ls.id && !existingIds[ls.id]) { state.chineseWorkbench.sessions.push(ls); existingIds[ls.id] = true; } });
        if (!state.chineseWorkbench.activeSessionId && legacyData.activeId) state.chineseWorkbench.activeSessionId = legacyData.activeId;
        state.chineseWorkbench.migratedAt = new Date().toISOString();
        window.localStorage.setItem(MIGRATED_FLAG, 'true');
        window.localStorage.setItem(OLD_KEY + '.bak', raw);
        window.localStorage.removeItem(OLD_KEY);
        return true;
      }
    } catch (err) {}
    return false;
  }
  `;
  vm.runInContext(migrationCode, c);

  mem['gaokao.chineseTraining.v1'] = JSON.stringify({
    schemaVersion: 1,
    activeId: 's1',
    sessions: [{ id: 's1', snapshot: { title: '测试' }, versions: [{ text: '初稿' }] }]
  });

  const state = c.Store.get();
  const ok = c.migrateLegacyChineseStorage(state);
  assert.equal(ok, true);

  // If persistence fails or browser process terminates before IndexedDB commit:
  // Next session loads:
  const rt2 = makeRuntime();
  const c2 = rt2.ctx;
  Object.assign(rt2.mem, mem); // simulate browser re-open with localStorage preserved
  vm.runInContext(migrationCode, c2);
  const state2 = c2.Store.get();
  const ok2 = c2.migrateLegacyChineseStorage(state2);

  // M3 已在 store.js defaultState() 声明 chineseWorkbench 容器（store.js:66），
  // 第二次打开时「容器存在」是正常态，不再是缺陷证据；但用例原本的检测意图必须保住：
  // 墓碑已立、源键已删时，旧数据不得被提前销毁且必须可从 .bak 完整恢复、零丢失。
  // 因此把「state2.chineseWorkbench === undefined」这条随 M3 反转的旧期望，
  // 换成对「可恢复性」与「不丢失」的更强断言（不删断言、不放宽、不改恒真）。
  assert.equal(ok2, false);

  const OLD_KEY = 'gaokao.chineseTraining.v1';
  const FLAG = 'gaokao.chineseTraining.migrated.v1';
  const BAK_KEY = OLD_KEY + '.bak';
  assert.equal(rt2.mem[FLAG], 'true', '墓碑必须已置位（这是第二次打开返回 false 的原因）');
  assert.equal(rt2.mem[OLD_KEY], undefined, '旧源键必须已被移除');
  assert.ok(rt2.mem[BAK_KEY], '旧源数据必须留有 .bak 备份，绝不能被提前彻底销毁');

  const legacyFromBak = JSON.parse(rt2.mem[BAK_KEY]);
  assert.equal(legacyFromBak.activeId, 's1', '备份中 activeId 必须与原始 legacy 数据逐字一致');
  assert.deepEqual(legacyFromBak.sessions, [
    { id: 's1', snapshot: { title: '测试' }, versions: [{ text: '初稿' }] }
  ], '备份中的 sessions 必须与原始 legacy 数据逐字节一致，零丢失');
  // 容器可存在（M3 默认），但 sessions 仍为空——证明内存迁移结果不会凭空出现在新会话，
  // 且真正可靠的恢复来源是 .bak，而不是已被清空的状态。
  assert.ok(state2.chineseWorkbench && typeof state2.chineseWorkbench === 'object', 'M3 容器允许存在');
  assert.deepEqual(state2.chineseWorkbench.sessions, [], '新会话的运行时状态不得凭空携带未落盘的迁移数据');

  recordFinding(
    'CHAL-03-MIGRATION-PREMATURE-DESTRUCTION',
    '方案 5.4 冷迁移算法在 IndexedDB 未确认持久化前提前删除旧源数据并打墓碑',
    'M3 后复验：第二次打开迁移因墓碑返回 false；旧源键已删但 .bak 完整保留且 sessions/activeId 逐字节可恢复，数据未丢失。缺陷的检测意图（不提前销毁、可恢复、零丢失）以正向断言保留'
  );
  passCount++;
}

// -----------------------------------------------------------------------------
// Challenge 4: validateImportShape misses chineseWorkbench
// -----------------------------------------------------------------------------
{
  const rt = makeRuntime();
  const c = rt.ctx;
  const malformed = {
    schema: 4,
    settings: { studentName: '测试' },
    chineseWorkbench: 'INVALID_STRING_CORRUPT'
  };

  // M3 已把 chineseWorkbench 纳入 validateImportShape 对象白名单（store.js:488），
  // 非对象（字符串/数组）一律拦截。用例原本的检测意图「损坏数据不得绕过校验、不得污染状态」
  // 变为应被满足的正向契约：把随 M3 反转的 `caught === false` 改为严格校验拒绝与零污染。
  let caught = false;
  let caughtMsg = '';
  try {
    c.Store.previewImport(JSON.stringify({ payload: malformed }), 'merge');
  } catch (e) {
    caught = true;
    caughtMsg = e.message;
  }
  assert.equal(caught, true, '非对象 chineseWorkbench 必须被 previewImport 拒绝');
  assert.match(caughtMsg, /chineseWorkbench/, '拒绝原因必须明确指出 chineseWorkbench 字段');
  assert.match(caughtMsg, /尚未写入/, '校验失败必须保证「尚未写入」，即绝不污染 Store 状态');
  // 零污染核对：Store 仍是 M3 默认容器，未混入恶意字符串；settings 也没被合并写入。
  const wbAfter = c.Store.get().chineseWorkbench;
  assert.ok(wbAfter && typeof wbAfter === 'object' && !Array.isArray(wbAfter), 'Store 中的 chineseWorkbench 必须仍为合法对象');
  assert.notEqual(wbAfter, 'INVALID_STRING_CORRUPT', '恶意字符串绝不允许进入 Store 状态');
  assert.equal(c.Store.get().settings.studentName, '', '校验失败时连 settings 也不得被合并写入');

  recordFinding(
    'CHAL-04-IMPORT-SHAPE-MISSING-VALIDATION',
    'Store.validateImportShape 未将 chineseWorkbench 纳入检验白名单',
    'M3 后复验：非对象 chineseWorkbench 已被 previewImport 明确拒绝且「尚未写入」，Store 仍为默认合法容器、settings 零污染。缺陷的检测意图（不绕过校验、不污染状态）以正向断言保留'
  );
  passCount++;
}

// -----------------------------------------------------------------------------
// Challenge 5: mergeEntities array/field pollution on documents/essays
// -----------------------------------------------------------------------------
{
  const rt = makeRuntime();
  const c = rt.ctx;
  const state = c.Store.get();
  state.chineseWorkbench = {
    version: 1,
    activeSessionId: 's1',
    sessions: [{ id: 's1', draft: '本地草稿' }],
    documents: {
      'doc-1': { title: '本地文献', highlights: ['loc-hl-1'] }
    },
    essays: {
      'essay-1': { thesis: '本地立意' }
    }
  };

  const incoming = {
    schema: 4,
    settings: { studentName: '远端' },
    chineseWorkbench: {
      version: 1,
      activeSessionId: 's2',
      sessions: [{ id: 's1', draft: '远端草稿' }, { id: 's2', draft: '远端新' }],
      documents: {
        'doc-1': { title: '远端标题', highlights: ['rem-hl-2'], remoteExtra: '远端额外属性' }
      },
      essays: {
        'essay-1': { thesis: '远端立意' }
      }
    }
  };

  const preview = c.Store.previewImport(JSON.stringify({ payload: incoming }), 'merge');

  // M3 已把 .chineseWorkbench.drafts/documents/essays 设为原子实体保护区（store.js:463），
  // 同 id 冲突严格保留本机记录并记入 conflicts。用例原本的检测意图「不得把远端数组拼接进本机、
  // 不得混入远端额外字段」变为应被满足的正向契约：把随 M3 反转的旧期望改为逐项保真断言。
  const mergedDoc = preview.next.chineseWorkbench.documents['doc-1'];
  assert.deepEqual(mergedDoc.highlights, ['loc-hl-1'], '冲突时本机划词高亮数组必须原样保留，严禁拼接远端');
  assert.equal(mergedDoc.title, '本地文献', '冲突时本机文档标题必须原样保留');
  assert.equal(mergedDoc.remoteExtra, undefined, '远端额外字段 remoteExtra 绝不允许混入本机文档');
  assert.deepEqual(preview.next.chineseWorkbench.essays['essay-1'], { thesis: '本地立意' }, '冲突时本机作文记录必须原样保留');
  assert.equal(preview.next.chineseWorkbench.activeSessionId, 's1', '冲突时本机 activeSessionId 必须保留');
  // 冲突记录必须精确覆盖受保护的三个子域（证明走的是 Keep-Local 分支而非误判为无冲突）。
  const conflictPaths = (preview.conflicts || []).map(function (x) { return typeof x === 'string' ? x : x.path; });
  ['.chineseWorkbench.documents.doc-1', '.chineseWorkbench.essays.essay-1', '.chineseWorkbench.sessions:s1'].forEach(function (p) {
    assert.ok(conflictPaths.indexOf(p) >= 0, '跨端冲突必须登记 ' + p + ' 并保留本机值');
  });
  // 远端新增（非冲突）条目仍可合入：证明这不是「一律拒绝远端」的恒真式宽松。
  assert.ok(preview.next.chineseWorkbench.sessions.some(function (s) { return s.id === 's2' && s.draft === '远端新'; }), '远端新增会话（本机无同 id）应正常合入');

  recordFinding(
    'CHAL-05-MERGE-ENTITIES-FIELD-POLLUTION',
    'Store.mergeEntities 未将 .chineseWorkbench.documents/essays 设为原子实体保护区',
    'M3 后复验：跨端合并已在 .chineseWorkbench.documents/essays/sessions 同 id 冲突时严格保留本机记录并登记 conflicts，远端高亮数组未被拼接、remoteExtra 未混入，远端新增会话仍正常合入。缺陷的检测意图（原子保护、Keep-Local）以正向断言保留'
  );
  passCount++;
}

// -----------------------------------------------------------------------------
// Challenge 6: Dispute review completely lacks offline/mock fallback
// -----------------------------------------------------------------------------
(async () => {
  const rt = makeRuntime();
  const c = rt.ctx;
  const code = fs.readFileSync(path.join(root, 'js/core/chinese-training.js'), 'utf8');
  vm.runInContext(code, c);

  const sessId = c.ChineseTraining.start('reading-shade-v1');
  c.ChineseTraining.draft(sessId, '这是我的初稿。');
  c.ChineseTraining.submit(sessId);
  const fb = await c.ChineseTraining.request(sessId, 'mock', 'feedback');

  const sess = c.ChineseTraining.current(sessId);
  const mockIssueId = fb.content.issues[0].issue_id;

  let disputeError = null;
  try {
    c.ChineseTraining.disputeIssue(sessId, mockIssueId, '我的回答符合原文。');
  } catch (e) {
    disputeError = e.message;
  }
  assert.equal(disputeError, '异议编号不属于本练习');

  recordFinding(
    'CHAL-06-DISPUTE-OFFLINE-BLOCKED',
    'chinese-training.js 异议复核体系完全绑定线上 AI，离线 Mock 模式完全无法使用异议',
    '在离线模式下，mock 反馈生成的 selfcheck 问题无法通过 disputeIssue 登记（报错"异议编号不属于本练习"）；即使已有争议项，调用复核直接报错"单条异议复核仅使用明确选择的AI服务"，存在离线降级死角'
  );
  passCount++;

  console.log(`\n================================================================`);
  console.log(`   TEST COMPLETED: ${passCount} EMPIRICAL TESTS PASSED`);
  console.log(`   FINDINGS DETECTED: ${challengeFindings.length}`);
  console.log(`================================================================\n`);
})();
