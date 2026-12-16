'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');

function make(bridge) {
  const timers = new Map(), toasts = [], events = [], handlers = {};
  const attrs = {};
  let seq = 0;
  const closeBtn = {
    hidden: true, disabled: false,
    addEventListener: (name, fn) => { handlers[name] = fn; },
    setAttribute: (name, value) => { attrs[name] = value; }
  };
  const ctx = {
    console,
    document: { getElementById: id => id === 'closeAppBtn' ? closeBtn : null, addEventListener() {} },
    setTimeout: fn => { timers.set(++seq, fn); return seq; },
    clearTimeout: id => timers.delete(id),
    Store: { flush(opts) { events.push(['store', opts.reason, opts.waitMobileSync]); return Promise.resolve({ ok: true, pending: false }); } },
    UI: { toast: message => toasts.push(message) }
  };
  if (bridge) ctx.pywebview = { api: { toggle_fullscreen() {}, request_close_app: bridge } };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of ['js/ui/page-lifecycle.js', 'js/ui/desktop-window.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
  }
  return { closeBtn, attrs, handlers, ctx, toasts, events, timers, api: ctx.DesktopWindow, lifecycle: ctx.PageLifecycle };
}
const turn = () => new Promise(resolve => setImmediate(resolve));

(async () => {
  // Click asks the native guard to start. It is not an extra save or a close acknowledgement.
  let bridgeCalls = 0;
  const f = make(() => { bridgeCalls++; return { ok: true, pending: true }; });
  let finishDraft;
  f.lifecycle.registerDraftFlusher('pen', () => {
    f.events.push('pen');
    return new Promise(resolve => { finishDraft = resolve; });
  });
  assert.equal(f.closeBtn.hidden, false);
  f.handlers.click();
  await turn();
  assert.equal(bridgeCalls, 1);
  assert.equal(f.closeBtn.disabled, true);
  assert.equal(f.attrs['aria-busy'], 'true');
  assert.deepEqual(f.events, []);
  assert.equal((await f.api.closeApp()).busy, true);
  const save = f.api.flushForClose(1);
  await turn();
  assert.deepEqual(f.events, ['pen']);
  finishDraft({ ok: true });
  assert.equal((await save).ok, true);
  assert.deepEqual(f.events, ['pen', ['store', 'close', true]]);

  // Boolean false from a local scratchpad/annotation write must block Store flush and closing.
  f.lifecycle.registerDraftFlusher('pen', () => false);
  assert.equal((await f.api.flushForClose(2)).ok, false);
  assert.deepEqual(f.events, ['pen', ['store', 'close', true]]);
  f.api.showCloseFailure(1, '过期消息');
  assert.equal(f.closeBtn.disabled, true);
  assert.deepEqual(f.toasts, []);
  f.api.showCloseFailure(2, '草稿未能落盘');
  assert.equal(f.closeBtn.disabled, false);
  assert.deepEqual(f.toasts, ['草稿未能落盘']);

  // A draft that finishes after the native attempt timed out must not run an old Store flush.
  const sleepy = make(() => ({ ok: true, pending: true }));
  let awake;
  sleepy.lifecycle.registerDraftFlusher('slow', () => new Promise(resolve => { awake = resolve; }));
  const old = sleepy.api.flushForClose(3);
  await turn();
  sleepy.api.showCloseFailure(3, '超时');
  awake({ ok: true });
  assert.equal((await old).aborted, true);
  assert.deepEqual(sleepy.events, []);

  // A missing bridge response can't lock the on-page X forever.
  const dead = make(() => new Promise(() => {}));
  void dead.api.closeApp();
  await turn();
  assert.equal(dead.timers.size, 1);
  [...dead.timers.values()][0]();
  assert.equal(dead.closeBtn.disabled, false);
  assert.match(dead.toasts[0], /未收到退出确认/);

  const refused = make(() => ({ ok: false, error: '未就绪' }));
  assert.equal((await refused.api.closeApp()).ok, false);
  assert.equal(refused.closeBtn.disabled, false);
  assert.deepEqual(refused.toasts, ['未就绪']);
  const plain = make();
  assert.equal(plain.closeBtn.hidden, true);
  assert.equal((await plain.api.closeApp()).ok, false);
  console.log('PASS: desktop close request, durable single save, failed write, stale notice, lost bridge reply, retry and browser visibility');
})().catch(e => { console.error(e); process.exitCode = 1; });
