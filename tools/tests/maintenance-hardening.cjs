#!/usr/bin/env node
/**
 * tools/tests/maintenance-hardening.cjs
 *
 * 系统长期维护加固回归测试（纯 Node VM 零外部依赖）：
 * 1. 全局 CSS z-index 层阶不变量：模态框不被浮标/伴读/暂停遮罩遮挡，Toast 永远高于弹窗与开场仪式，划词菜单不压住暂停遮罩；
 * 2. 通用 UI.modal ESC 关闭与分层不误关（hidden #modalBack 与 IME 组合态放行）；
 * 3. DesktopWindow.closeApp() 关闭前按序先刷 FocusMode.flushNotes() 与 Scratchpad.flushSave() 再 Store.flush()；
 * 4. pages-physics.js 推导阅读键盘监听与目录滚动监听切课主动清理 + hidden #modalBack 不误拦 ArrowDown/ArrowUp；
 * 5. word-lookup.js 生词本「清空」二次确认态在搜索或单项删除后自动复位；
 * 6. pages-teaching.js 保持 ES5 兼容（无剩余 spread 语法）且 index.html 核心资源缓存串有效。
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createDocument } = require('./dom-mock.cjs');

const root = path.resolve(__dirname, '../..');
const results = [];

async function test(name, fn) {
  try {
    await fn();
    results.push({ name, passed: true });
    console.log('PASS', name);
  } catch (err) {
    results.push({ name, passed: false, error: err });
    console.error('FAIL', name, '\n', err && err.stack || err);
  }
}

function readZIndex(relCss, selector) {
  const txt = fs.readFileSync(path.join(root, relCss), 'utf8');
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = txt.match(new RegExp(escaped + '\\s*\\{([^}]*)\\}'));
  assert.ok(m, `未在 ${relCss} 中找到选择器 ${selector}`);
  const zm = m[1].match(/z-index\s*:\s*(\d+)/);
  assert.ok(zm, `${relCss} 中 ${selector} 缺少整数 z-index`);
  return Number(zm[1]);
}

(async function main() {
  await test('1. 全局 CSS z-index 层阶不变量（模态框 / Toast / 浮标 / 伴读 / 专注遮罩）', () => {
    const zStemDock = readZIndex('css/science-reading.css', '.question-stem-dock');
    const zOutline = readZIndex('css/science-reading.css', '.lesson-outline-nav');
    const zFloatBar = readZIndex('css/focus-mode.css', '.focus-floating-bar');
    const zScratch = readZIndex('css/scratchpad.css', '.scratchpad-panel');
    const zAssist = readZIndex('css/study-assist.css', '.study-assist-panel');
    const zStarBanner = readZIndex('css/star-map.css', '.star-banner');
    const zWordPop = readZIndex('css/word-lookup.css', '.wl-popover');
    const zSelMenu = readZIndex('css/study-assist.css', '.study-selection-menu');
    const zPause = readZIndex('css/focus-mode.css', '.focus-pause-overlay');
    const zModal = readZIndex('css/style.css', '.modal-back');
    const zWelcome = readZIndex('css/focus-mode.css', '.focus-welcome-overlay');
    const zToast = readZIndex('css/style.css', '.toast');
    const zSplash = readZIndex('css/boot-splash.css', '.app-boot-splash');

    assert.ok(zStemDock < zOutline && zStemDock < zFloatBar && zStemDock < zModal,
      `大题题干吸顶条 (${zStemDock}) 必须低于目录浮标 (${zOutline})、专注微条 (${zFloatBar}) 与全局模态框 (${zModal})`);

    assert.ok(zSelMenu < zPause, `划词浮条 (${zSelMenu}) 必须低于专注暂停遮罩 (${zPause})`);
    assert.ok(zModal > zOutline && zModal > zFloatBar && zModal > zScratch && zModal > zAssist && zModal > zStarBanner && zModal > zWordPop && zModal > zPause,
      `全局模态框 (${zModal}) 必须高于浮标/伴读/生词气泡/暂停遮罩`);
    assert.ok(zToast > zModal && zToast > zWelcome && zToast > zPause,
      `全局 Toast (${zToast}) 必须高于模态框 (${zModal}) 与开场仪式 (${zWelcome})`);
    assert.ok(zSplash > zToast, `开屏动画 (${zSplash}) 必须高于 Toast (${zToast})`);
  });

  await test('2. 通用 UI.modal ESC 关闭与分层协作（复用共享 dom-mock，放行 hidden #modalBack 与 IME）', () => {
    const doc = createDocument();
    // 验证 dom-mock 树指针与循环引用属性默认不可枚举（防 Node assert/strict 爆内存）
    const probe = doc.createElement('div');
    const enumKeys = Object.keys(probe);
    for (const forbidden of ['ownerDocument', 'parentNode', 'parentElement', 'children', 'childNodes', 'style', 'firstChild', '_listeners']) {
      assert.ok(!enumKeys.includes(forbidden), `dom-mock 节点属性 ${forbidden} 必须不可枚举`);
    }

    const ctx = { console, document: doc, setTimeout, clearTimeout, Object, Array, String, Number, Boolean, Math, RegExp, Date };
    ctx.window = ctx;
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/ui/dom.js'), 'utf8'), ctx, { filename: 'js/ui/dom.js' });

    let downstreamCalled = 0;
    doc.addEventListener('keydown', () => { downstreamCalled++; });

    function fireEsc(extra) {
      const ev = Object.assign({
        type: 'keydown',
        key: 'Escape',
        keyCode: 27
      }, extra || {});
      doc.dispatchEvent(ev);
      return ev;
    }

    // 1) 无弹窗时放行给下游
    fireEsc();
    assert.equal(downstreamCalled, 1, '无弹窗时 ESC 应放行给后续监听器');

    // 2) hidden 的 #modalBack 应放行
    const hiddenModal = doc.createElement('DIV');
    hiddenModal.id = 'modalBack';
    hiddenModal.hidden = true;
    doc.body.appendChild(hiddenModal);
    fireEsc();
    assert.equal(downstreamCalled, 2, 'hidden 的 #modalBack 不应拦截 ESC');
    assert.ok(doc.getElementById('modalBack'), 'hidden 的 #modalBack 不应被误删');
    hiddenModal.remove();

    // 3) 正常 UI.modal 打开后：IME 组合态不关闭；普通 ESC 关闭并阻断冒泡
    ctx.UI.modal('测试弹窗', ctx.UI.h('p', { text: '内容' }));
    assert.ok(doc.getElementById('modalBack'), '弹窗应已挂载');
    fireEsc({ isComposing: true });
    assert.ok(doc.getElementById('modalBack'), 'IME 组合态 ESC 不应关闭弹窗');
    const beforeNormalEsc = downstreamCalled;
    const ev = fireEsc();
    assert.equal(ev.defaultPrevented, true);
    assert.equal(doc.getElementById('modalBack'), null, '按 ESC 后通用弹窗应已关闭');
    assert.equal(downstreamCalled, beforeNormalEsc, '弹窗消费 ESC 后下游监听器不应触发');
  });

  await test('3. DesktopWindow.closeApp() 关闭前按序刷新挂起便签与草稿，再 Store.flush()', async () => {
    const callOrder = [];
    const ctx = {
      console, Promise, Object, String, Boolean, Error,
      document: { getElementById: () => null, addEventListener: () => {} },
      addEventListener: () => {},
      FocusMode: { flushNotes: () => { callOrder.push('FocusMode.flushNotes'); } },
      Scratchpad: { flushSave: () => { callOrder.push('Scratchpad.flushSave'); } },
      Store: {
        flush: () => {
          callOrder.push('Store.flush');
          return Promise.resolve({ ok: true, pending: false });
        }
      },
      pywebview: {
        api: {
          toggle_fullscreen: () => Promise.resolve({ ok: true, fullscreen: true }),
          close_app: () => {
            callOrder.push('bridge.close_app');
            return Promise.resolve({ ok: true });
          }
        }
      }
    };
    ctx.window = ctx;
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/ui/desktop-window.js'), 'utf8'), ctx, { filename: 'js/ui/desktop-window.js' });

    const res = await ctx.DesktopWindow.closeApp();
    assert.equal(res.ok, true);
    assert.deepEqual(callOrder, [
      'FocusMode.flushNotes',
      'Scratchpad.flushSave',
      'Store.flush',
      'bridge.close_app'
    ]);
  });

  await test('3b. DesktopWindow.closeApp() 保存挂起超时后恢复按钮、忽略迟到回执，并允许重试关闭', async () => {
    let releaseHungDraft = null;
    let storeFlushCalls = 0;
    let closeCalls = 0;
    const toasts = [];
    const closeBtnEl = { disabled: false, hidden: true, addEventListener: () => {} };
    const ctx = {
      console, Promise, Object, String, Boolean, Error, Math, isFinite,
      setTimeout, clearTimeout,
      document: {
        getElementById: (id) => (id === 'closeAppBtn' ? closeBtnEl : null),
        addEventListener: () => {}
      },
      addEventListener: () => {},
      UI: { toast: (msg) => { toasts.push(msg); } },
      PageLifecycle: {
        flushAllDraftsAsync: () => new Promise((resolve) => {
          if (!releaseHungDraft) {
            releaseHungDraft = resolve;
          } else {
            resolve({ ok: true });
          }
        })
      },
      Store: {
        flush: () => {
          storeFlushCalls += 1;
          return Promise.resolve({ ok: true, pending: false });
        }
      },
      pywebview: {
        api: {
          toggle_fullscreen: () => Promise.resolve({ ok: true, fullscreen: true }),
          close_app: () => {
            closeCalls += 1;
            return Promise.resolve({ ok: true });
          }
        }
      }
    };
    ctx.window = ctx;
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/ui/desktop-window.js'), 'utf8'), ctx, { filename: 'js/ui/desktop-window.js' });

    const timedOut = await ctx.DesktopWindow.closeApp({ timeoutMs: 25 });
    assert.equal(timedOut.ok, false, '挂起超过超时阈值必须返回失败');
    assert.equal(closeBtnEl.disabled, false, '超时后必须恢复关闭按钮可用');
    assert.equal(storeFlushCalls, 0, '草稿阶段超时不应继续触发 Store.flush');
    assert.equal(closeCalls, 0, '超时后绝不能调用 close_app');
    assert.ok(toasts.some(t => t.includes('超时')), '超时应给出明确提示');

    // 释放挂起的旧请求：迟到完成不得触发 Store.flush 或意外关窗
    releaseHungDraft({ ok: true });
    await new Promise(r => setTimeout(r, 20));
    assert.equal(storeFlushCalls, 0, '迟到回执不得继续推进旧的 Store.flush');
    assert.equal(closeCalls, 0, '迟到回执不得意外关闭窗口');

    // 重新点击关闭：应正常保存并关窗
    const retryRes = await ctx.DesktopWindow.closeApp({ timeoutMs: 200 });
    assert.equal(retryRes.ok, true, '超时恢复后再次点击关闭应成功');
    assert.equal(storeFlushCalls, 1);
    assert.equal(closeCalls, 1);
  });

  await test('4. pages-physics.js 切课主动释放阅读监听器，且 hidden #modalBack 不拦截推导翻段', () => {
    const phySrc = fs.readFileSync(path.join(root, 'js/ui/pages-physics.js'), 'utf8');
    assert.ok(phySrc.includes('var activeOutlineCleanup = null;'), '应维护 activeOutlineCleanup');
    assert.ok(phySrc.includes('var activeFocusKeyCleanup = null;'), '应维护 activeFocusKeyCleanup');
    assert.ok(phySrc.includes('cleanupReadingChrome: cleanupReadingChrome'), 'PhysicsUI 应导出 cleanupReadingChrome');
    assert.ok(phySrc.includes("var mb = document.getElementById && document.getElementById('modalBack');") && phySrc.includes('if (mb && !mb.hidden) return;'),
      '推导键盘监听必须检查 !mb.hidden 而非仅检查节点存在');

    const appSrc = fs.readFileSync(path.join(root, 'js/ui/app.js'), 'utf8');
    assert.ok(appSrc.includes('PageLifecycle.runCleanups(current)'), 'app.js 切页时应经 PageLifecycle.runCleanups(current) 统一释放监听器');
    assert.ok(phySrc.includes("PageLifecycle.registerPageCleanup('physics-reading-chrome'"), 'pages-physics.js 应向 PageLifecycle 注册 cleanupReadingChrome');

    const focusSrc = fs.readFileSync(path.join(root, 'js/ui/focus-mode.js'), 'utf8');
    assert.ok(focusSrc.includes('flushNotes: flushPendingNotes'), 'FocusMode 应导出 flushNotes');
    assert.ok(focusSrc.includes("PageLifecycle.registerDraftFlusher('focus-mode'"), 'FocusMode 应向 PageLifecycle 注册草稿强刷');
  });

  await test('6. PageLifecycle 统一注册表（草稿强刷去重/异常隔离/切页 stayOn 过滤/DesktopWindow 委托）', async () => {
    const order = [];
    const ctx = { console, Promise, Object, Array, String, Boolean, Error };
    ctx.window = ctx;
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/ui/page-lifecycle.js'), 'utf8'), ctx, { filename: 'js/ui/page-lifecycle.js' });

    const PL = ctx.PageLifecycle;
    PL.registerDraftFlusher('a', () => order.push('a-old'));
    PL.registerDraftFlusher('a', () => order.push('a'));
    PL.registerDraftFlusher('bad', () => { order.push('bad'); throw new Error('boom'); });
    PL.registerDraftFlusher('b', () => order.push('b'));
    assert.deepEqual(Array.from(PL.listDraftFlushers()), ['a', 'bad', 'b']);

    const flushRes = PL.flushAllDrafts();
    assert.equal(flushRes.ok, false);
    assert.equal(flushRes.count, 3);
    assert.equal(flushRes.errors.length, 1);
    assert.deepEqual(order, ['a', 'bad', 'b'], '单个 flusher 抛错不得阻断后续草稿落盘');

    const cleaned = [];
    PL.registerPageCleanup('always', null, (p) => cleaned.push('always:' + p));
    PL.registerPageCleanup('settings', 'settings', (p) => cleaned.push('settings:' + p));
    PL.registerPageCleanup('cwb', ['chineseWorkbench', 'chinese-workbench'], (p) => cleaned.push('cwb:' + p));

    PL.runCleanups('settings');
    assert.deepEqual(cleaned, ['always:settings', 'cwb:settings']);
    cleaned.length = 0;
    PL.runCleanups('chinese-workbench');
    assert.deepEqual(cleaned, ['always:chinese-workbench', 'settings:chinese-workbench']);

    // 验证 DesktopWindow.closeApp() 优先委托 PageLifecycle.flushAllDrafts()
    const dwOrder = [];
    const dwCtx = {
      console, Promise, Object, Array, String, Boolean, Error,
      document: { getElementById: () => null, addEventListener: () => {} },
      addEventListener: () => {},
      PageLifecycle: { flushAllDrafts: () => { dwOrder.push('PageLifecycle.flushAllDrafts'); } },
      Store: { flush: () => { dwOrder.push('Store.flush'); return Promise.resolve({ ok: true, pending: false }); } },
      pywebview: { api: { toggle_fullscreen: () => Promise.resolve({ ok: true, fullscreen: true }), close_app: () => { dwOrder.push('bridge.close_app'); return Promise.resolve({ ok: true }); } } }
    };
    dwCtx.window = dwCtx;
    vm.createContext(dwCtx);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/ui/desktop-window.js'), 'utf8'), dwCtx, { filename: 'js/ui/desktop-window.js' });
    const dwRes = await dwCtx.DesktopWindow.closeApp();
    assert.equal(dwRes.ok, true);
    assert.deepEqual(dwOrder, ['PageLifecycle.flushAllDrafts', 'Store.flush', 'bridge.close_app']);

    // 验证 QuestionFollowup 已导出并自注册 flushPendingAttributions
    const qfSrc = fs.readFileSync(path.join(root, 'js/ui/question-followup.js'), 'utf8');
    assert.ok(qfSrc.includes('flushPendingAttributions: flushPendingAttributions'), 'QuestionFollowup 应导出 flushPendingAttributions');
    assert.ok(qfSrc.includes("PageLifecycle.registerDraftFlusher('question-followup'"), 'QuestionFollowup 应向 PageLifecycle 注册草稿强刷');
  });

  await test('7. AsyncUtils 公共异步原语（createDebouncer / createSeqGuard / createExclusiveLock）', async () => {
    const timers = new Map();
    let nextTimerId = 1;
    const ctx = {
      console, Promise, Object, Array, String, Number, Boolean, Error,
      setTimeout: (fn) => { const id = nextTimerId++; timers.set(id, fn); return id; },
      clearTimeout: (id) => { timers.delete(id); }
    };
    ctx.window = ctx;
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/core/async_utils.js'), 'utf8'), ctx, { filename: 'js/core/async_utils.js' });

    const AU = ctx.AsyncUtils;
    // 1) createDebouncer: 合并高频触发 + flush 同步落盘 + 幂等
    const seen = [];
    const deb = AU.createDebouncer((v) => seen.push(v), 200);
    assert.equal(deb.pending(), false);
    assert.equal(deb.flush(), false);
    deb.schedule('first');
    deb.schedule('second');
    assert.equal(deb.pending(), true);
    assert.equal(timers.size, 1, '连续 schedule 应合并为单个定时器');
    assert.equal(deb.flush(), true);
    assert.deepEqual(seen, ['second']);
    assert.equal(deb.pending(), false);
    assert.equal(deb.flush(), false, '二次 flush 必须幂等不重跑');
    deb.schedule('dropped');
    deb.cancel();
    assert.equal(deb.pending(), false);
    assert.equal(timers.size, 0);

    // 2) createSeqGuard: 代数递增与失效
    const guard = AU.createSeqGuard();
    const t1 = guard.next();
    assert.equal(guard.isCurrent(t1), true);
    const t2 = guard.next();
    assert.equal(guard.isCurrent(t1), false);
    assert.equal(guard.isCurrent(t2), true);
    guard.invalidate();
    assert.equal(guard.isCurrent(t2), false);

    // 3) createExclusiveLock: 并发防重入 + 异常后自动释放
    const lock = AU.createExclusiveLock();
    let releaseFirst;
    const p1 = lock.run(() => new Promise((r) => { releaseFirst = r; }));
    assert.equal(lock.isBusy(), true);
    const p2 = await lock.run(() => 'should-not-run');
    assert.equal(p2.busy, true);
    releaseFirst('done');
    assert.equal(await p1, 'done');
    assert.equal(lock.isBusy(), false);
    let threw = false;
    try { await lock.run(() => Promise.reject(new Error('fail'))); } catch (_) { threw = true; }
    assert.equal(threw, true);
    assert.equal(lock.isBusy(), false, '异常退出后互斥锁必须释放');
  });

  await test('5. word-lookup.js 生词本清空确认态复位 + pages-teaching.js ES5 风格校验 + index.html 契约', () => {
    const wlSrc = fs.readFileSync(path.join(root, 'js/ui/word-lookup.js'), 'utf8');
    assert.ok(wlSrc.includes('function resetClearArm()'), '生词本弹窗应包含 resetClearArm 复位逻辑');
    assert.ok((wlSrc.match(/resetClearArm\(\)/g) || []).length >= 3, '搜索与单项删除均应调用 resetClearArm()');

    const teachSrc = fs.readFileSync(path.join(root, 'js/ui/pages-teaching.js'), 'utf8');
    assert.ok(!teachSrc.includes('...pts.map'), 'pages-teaching.js 不应保留 ES6 spread 语法');

    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    assert.ok(html.includes('js/data/questionBank.js?v=20260920-2'), '不得改动 questionBank.js 缓存串');
    for (const asset of [
      'css/style.css', 'css/study-assist.css',
      'js/ui/dom.js', 'js/ui/pages-physics.js', 'js/ui/pages-teaching.js',
      'js/ui/word-lookup.js', 'js/ui/desktop-window.js', 'js/ui/focus-mode.js', 'js/ui/app.js'
    ]) {
      const re = new RegExp(asset.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\?v=(\\d{8})[\\w.-]*');
      const m = html.match(re);
      assert.ok(m && Number(m[1]) >= 20261122, `本次维护改动的 ${asset} 必须已递增缓存串至 >= 20261122`);
    }
  });

  const failed = results.filter(r => !r.passed);
  console.log(`\n[maintenance-hardening] ${results.length - failed.length}/${results.length} 通过`);
  if (failed.length) process.exit(1);
})();
