#!/usr/bin/env node
/**
 * tools/tests/doubt-annotator.cjs
 *
 * 永久自动化回归测试（纯 Node VM 零外部依赖），覆盖全学习页框选疑惑批注与 Gemini 改课闭环：
 * 1. StudySupport.pageContext / lookup / addDoubt / updateDoubt / removeDoubt / resolveDoubt 全学习页支持与实时快照同步；
 * 2. Store.exportMobileSnapshot 导出 note / kind / sectionTitle / questionId / figureSrc / capturePath（零 Base64 膨胀）；
 * 3. DoubtAnnotator 框选蒙层、结构化定位（含 KaTeX TeX / data-question-id / 插图）、桌面截屏 + 弹窗手绘补笔、保存落盘；
 * 4. 页内原位标框渲染、显隐切换、详情气泡编辑/解决/删除、ESC 优先级（灯箱 -> 气泡 -> 框选）与一键复制 Markdown；
 * 5. index.html 加载顺序与 css/doubt-annotator.css [hidden] / reduced-motion 静态契约。
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');
const SAMPLE_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function createSandbox() {
  const ls = Object.create(null);
  const localStorage = {
    getItem: k => (Object.prototype.hasOwnProperty.call(ls, k) ? ls[k] : null),
    setItem: (k, v) => { ls[k] = String(v); },
    removeItem: k => { delete ls[k]; }
  };

  function createStyle() {
    const map = Object.create(null);
    return new Proxy(map, {
      get(t, k) {
        if (k === 'setProperty') return (p, v) => { t[p] = String(v); };
        if (k === 'removeProperty') return p => { delete t[p]; };
        return t[k] || '';
      },
      set(t, k, v) { t[k] = String(v); return true; }
    });
  }

  class El {
    constructor(tag) {
      this.nodeType = 1;
      this.tagName = String(tag || 'DIV').toUpperCase();
      this.attributes = Object.create(null);
      this.className = '';
      this._text = '';
      this._value = '';
      this.hidden = false;
      this.disabled = false;
      this.listeners = Object.create(null);
      this._rect = { left: 40, top: 120, right: 640, bottom: 320, width: 600, height: 200 };
      // 与真实 DOM 一致：树指针与 style 设为不可枚举，防止 Node assert/strict 失败时递归爆内存
      Object.defineProperties(this, {
        ownerDocument: { value: null, writable: true, enumerable: false, configurable: true },
        children: { value: [], writable: true, enumerable: false, configurable: true },
        parentNode: { value: null, writable: true, enumerable: false, configurable: true },
        style: { value: createStyle(), writable: true, enumerable: false, configurable: true }
      });
      if (this.tagName === 'CANVAS') {
        this.width = 400;
        this.height = 200;
        const noop = () => {};
        const ctx = {
          clearRect: noop, fillRect: noop, strokeRect: noop, fillText: noop,
          beginPath: noop, moveTo: noop, lineTo: noop, stroke: noop, drawImage: noop,
          measureText: s => ({ width: String(s || '').length * 12 })
        };
        this.getContext = () => ctx;
        this.toDataURL = () => SAMPLE_PNG;
      }
      if (this.tagName === 'IMG') {
        this.complete = true;
        this.naturalWidth = 320;
        this.naturalHeight = 160;
      }
    }
    get id() { return this.attributes.id || ''; }
    set id(v) { this.attributes.id = String(v); }
    get childNodes() { return this.children; }
    get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
    get previousElementSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.children.indexOf(this);
      for (let i = idx - 1; i >= 0; i--) {
        if (this.parentNode.children[i].nodeType === 1) return this.parentNode.children[i];
      }
      return null;
    }
    get firstElementChild() { return this.children.find(c => c.nodeType === 1) || null; }
    get isConnected() {
      let cur = this;
      while (cur) { if (cur === htmlEl) return true; cur = cur.parentNode; }
      return false;
    }
    get textContent() { return this.children.length ? this.children.map(c => c.textContent).join('') : this._text; }
    set textContent(v) { this._text = v == null ? '' : String(v); this.children = []; }
    get value() { return this._value; }
    set value(v) { this._value = v == null ? '' : String(v); }
    get classList() {
      const self = this;
      return {
        contains: c => self.className.split(/\s+/).filter(Boolean).includes(c),
        add: (...cs) => { const s = new Set(self.className.split(/\s+/).filter(Boolean)); cs.forEach(c => c && s.add(c)); self.className = Array.from(s).join(' '); },
        remove: (...cs) => { const s = new Set(self.className.split(/\s+/).filter(Boolean)); cs.forEach(c => s.delete(c)); self.className = Array.from(s).join(' '); },
        toggle: (c, f) => {
          const s = new Set(self.className.split(/\s+/).filter(Boolean));
          if (f === undefined) { if (s.has(c)) s.delete(c); else s.add(c); }
          else if (f) s.add(c); else s.delete(c);
          self.className = Array.from(s).join(' ');
        }
      };
    }
    setAttribute(k, v) {
      this.attributes[k] = String(v);
      if (k === 'hidden') this.hidden = true;
      if (k === 'disabled') this.disabled = true;
      if (k === 'class') this.className = String(v);
    }
    removeAttribute(k) {
      delete this.attributes[k];
      if (k === 'hidden') this.hidden = false;
      if (k === 'disabled') this.disabled = false;
    }
    getAttribute(k) {
      if (k === 'class') return this.className;
      return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null;
    }
    appendChild(c) {
      if (!c) return null;
      if (typeof c === 'string') { const n = new El('#TEXT'); n._text = c; n.nodeType = 3; c = n; }
      if (c.parentNode) c.parentNode.removeChild(c);
      c.parentNode = this;
      this.children.push(c);
      return c;
    }
    removeChild(c) {
      const i = this.children.indexOf(c);
      if (i >= 0) { this.children.splice(i, 1); c.parentNode = null; }
      return c;
    }
    contains(o) { let cur = o; while (cur) { if (cur === this) return true; cur = cur.parentNode; } return false; }
    focus() {}
    click() {
      if (this.disabled) return;
      const ev = { target: this, preventDefault() {}, stopPropagation() {} };
      if (typeof this.onclick === 'function') this.onclick(ev);
      this.dispatchEvent({ type: 'click', target: this });
    }
    getBoundingClientRect() { return Object.assign({}, this._rect); }
    addEventListener(t, fn) { (this.listeners[t] || (this.listeners[t] = [])).push(fn); }
    removeEventListener(t, fn) { if (this.listeners[t]) this.listeners[t] = this.listeners[t].filter(f => f !== fn); }
    dispatchEvent(evt) {
      evt = evt || {};
      if (!evt.target) evt.target = this;
      let stopped = false;
      evt.preventDefault = evt.preventDefault || (() => { evt.defaultPrevented = true; });
      evt.stopPropagation = evt.stopPropagation || (() => {});
      evt.stopImmediatePropagation = () => { stopped = true; };
      for (const fn of (this.listeners[evt.type] || []).slice()) {
        if (stopped) break;
        fn.call(this, evt);
      }
      return !evt.defaultPrevented;
    }
    closest(sel) {
      const parts = String(sel || '').split(',').map(s => s.trim()).filter(Boolean);
      let cur = this;
      while (cur && cur.nodeType === 1) {
        if (parts.some(p => matchSimple(cur, p))) return cur;
        cur = cur.parentNode;
      }
      return null;
    }
    querySelectorAll(sel) {
      const parts = String(sel || '').split(',').map(s => s.trim()).filter(Boolean);
      const out = [];
      const walk = n => {
        for (const c of n.children) {
          if (c.nodeType !== 1) continue;
          if (parts.some(p => matchSimple(c, p))) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }

  function matchSimple(node, sel) {
    let rest = sel.replace(/^:scope\s*>\s*/, '').trim();
    const tagM = /^([a-zA-Z0-9*-]+)/.exec(rest);
    if (tagM) {
      if (tagM[1] !== '*' && node.tagName !== tagM[1].toUpperCase()) return false;
      rest = rest.slice(tagM[1].length);
    }
    while (rest.length) {
      if (rest[0] === '#') {
        const m = /^#([a-zA-Z0-9_-]+)/.exec(rest);
        if (!m || node.id !== m[1]) return false;
        rest = rest.slice(m[0].length);
      } else if (rest[0] === '.') {
        const m = /^\.([a-zA-Z0-9_-]+)/.exec(rest);
        if (!m || !node.classList.contains(m[1])) return false;
        rest = rest.slice(m[0].length);
      } else if (rest[0] === '[') {
        const m = /^\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]/.exec(rest);
        if (!m) return false;
        const val = node.getAttribute(m[1]);
        if (m[2] !== undefined ? val !== m[2] : val === null) return false;
        rest = rest.slice(m[0].length);
      } else {
        return false;
      }
    }
    return true;
  }

  const htmlEl = new El('html');
  const bodyEl = new El('body');
  const topbarEl = new El('header');
  topbarEl.className = 'topbar';
  topbarEl._rect = { left: 0, top: 0, right: 1440, bottom: 52, width: 1440, height: 52 };
  const pageTitleEl = new El('h1');
  pageTitleEl.id = 'pageTitle';
  pageTitleEl.textContent = '牛顿第二定律';
  topbarEl.appendChild(pageTitleEl);
  const doubtBtn = new El('button');
  doubtBtn.id = 'doubtCaptureBtn';
  doubtBtn.hidden = true;
  topbarEl.appendChild(doubtBtn);
  const viewEl = new El('main');
  viewEl.id = 'view';
  bodyEl.appendChild(topbarEl);
  bodyEl.appendChild(viewEl);
  htmlEl.appendChild(bodyEl);

  const docListeners = Object.create(null);
  const document = {
    documentElement: htmlEl,
    body: bodyEl,
    createElement: t => new El(t),
    createElementNS: (_ns, t) => new El(t),
    createTextNode: s => { const n = new El('#TEXT'); n._text = String(s); n.nodeType = 3; return n; },
    getElementById: id => htmlEl.querySelector('#' + id),
    querySelector: sel => htmlEl.querySelector(sel),
    querySelectorAll: sel => htmlEl.querySelectorAll(sel),
    addEventListener(t, fn) { (docListeners[t] || (docListeners[t] = [])).push(fn); },
    removeEventListener(t, fn) { if (docListeners[t]) docListeners[t] = docListeners[t].filter(f => f !== fn); },
    dispatchEvent(evt) {
      evt = evt || {};
      let stopped = false;
      evt.preventDefault = evt.preventDefault || (() => { evt.defaultPrevented = true; });
      evt.stopPropagation = evt.stopPropagation || (() => {});
      evt.stopImmediatePropagation = () => { stopped = true; };
      for (const fn of (docListeners[evt.type] || []).slice()) {
        if (stopped) break;
        fn.call(document, evt);
      }
      return !evt.defaultPrevented;
    }
  };

  function h(spec, attrs, children) {
    if (Array.isArray(attrs)) { children = attrs; attrs = {}; }
    attrs = attrs || {};
    let tag = 'div', id = '', classes = [];
    const tokens = String(spec || 'div').match(/(^[a-zA-Z0-9-]+|[#.][a-zA-Z0-9_-]+)/g) || ['div'];
    for (const tok of tokens) {
      if (tok[0] === '#') id = tok.slice(1);
      else if (tok[0] === '.') classes.push(tok.slice(1));
      else tag = tok;
    }
    const el = new El(tag);
    if (id) el.id = id;
    if (classes.length) el.className = classes.join(' ');
    Object.keys(attrs).forEach(k => {
      const v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'text') el.textContent = v;
      else if (k === 'value') el.value = v;
      else if (k === 'hidden') { el.hidden = !!v; if (v) el.setAttribute('hidden', ''); }
      else if (k === 'disabled') { el.disabled = !!v; if (v) el.setAttribute('disabled', ''); }
      else if (k.startsWith('on') && typeof v === 'function') el[k] = v;
      else el.setAttribute(k, String(v));
    });
    const rec = x => {
      if (x == null || x === false) return;
      if (Array.isArray(x)) x.forEach(rec);
      else el.appendChild(x);
    };
    rec(children);
    return el;
  }

  const toasts = [];
  const fetchCalls = [];
  const state = {
    schema: 4,
    meta: { planVersion: 'v1.0', updatedAt: new Date().toISOString() },
    ui: { studySubject: 'physics', physicsLesson: 'PHY-MECH-0001' },
    studySupport: { version: 1, courses: {}, questionChats: {}, mistakeAttributions: {} },
    chineseWorkbench: { activeSliceId: 'CHI-DEEP-D01', drafts: {} }
  };
  let snapshotPushCount = 0;
  let uidSeq = 1;
  const Store = {
    get: () => state,
    save: () => ({ ok: true }),
    flush: async () => ({ ok: true, pending: false }),
    transaction: fn => fn(),
    uid: prefix => `${prefix}_${uidSeq++}`,
    pushMobileSnapshot: () => { snapshotPushCount++; return Promise.resolve({ ok: true }); }
  };

  let curPage = 'physicsStudy';
  const sandbox = {
    window: null,
    document,
    localStorage,
    UI: { h, clear: el => { if (el) el.children = []; }, toast: m => toasts.push(String(m)) },
    Store,
    App: { current: () => curPage },
    Subjects: { active: () => 'physics', registry: { physics: { name: '物理' }, chinese: { name: '语文' } } },
    SubjectLearning: {
      get: sid => sid === 'physics' ? ({
        lesson: id => id === 'PHY-MECH-0001' ? { id, title: '牛顿第二定律' } : null,
        next: () => ({ id: 'PHY-MECH-0001' }),
        state: () => ({ contexts: { 'PHY-MECH-0001': { round: 2, teaching: { stage: 'concepts', example: 0 } } } })
      }) : null
    },
    DesktopWindow: {
      isDesktop: () => true,
      captureViewportRect: async rect => ({ ok: true, dataUrl: SAMPLE_PNG, width: rect.width, height: rect.height })
    },
    location: { protocol: 'http:', hostname: '127.0.0.1', port: '8899' },
    innerWidth: 1440,
    innerHeight: 900,
    scrollY: 0,
    setTimeout, clearTimeout,
    requestAnimationFrame: fn => { fn(); return 1; },
    cancelAnimationFrame: () => {},
    Math, JSON, Date, Object, Array, Number, String, Boolean, RegExp, Error, Promise, parseInt, parseFloat, isFinite, isNaN,
    console,
    fetch: async (url, opts) => {
      fetchCalls.push({ url, opts });
      if (url === '/api/doubts/capture') {
        const parsed = JSON.parse(opts.body);
        return {
          ok: true,
          json: async () => ({
            ok: true,
            data: { id: parsed.id, url: `/api/doubts/capture/${parsed.id}.png`, path: `server/data/doubt_captures/${parsed.id}.png`, bytes: 88 }
          })
        };
      }
      if (url === '/api/doubts/capture/delete') {
        return { ok: true, json: async () => ({ ok: true, data: { deleted: true } }) };
      }
      return { ok: true, json: async () => ({ ok: true }) };
    }
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);

  function loadJs(relPath) {
    vm.runInContext(fs.readFileSync(path.join(root, relPath), 'utf8'), sandbox, { filename: relPath });
  }
  loadJs('js/core/study_support.js');
  loadJs('js/ui/doubt-annotator.js');

  return {
    sandbox, document, viewEl, doubtBtn, state, toasts, fetchCalls,
    setPage: p => { curPage = p; },
    getSnapshotPushCount: () => snapshotPushCount
  };
}

async function run() {
  console.log('Running doubt-annotator regression suite...');
  const env = createSandbox();
  const { StudySupport, DoubtAnnotator } = env.sandbox;

  /* 1. 全学习页 pageContext 识别：课程页 + 语文训练页 + 非学习页 */
  const phyCtx = StudySupport.pageContext();
  assert.ok(phyCtx && phyCtx.key === 'physics:PHY-MECH-0001' && phyCtx.round === 2);

  env.setPage('chineseWorkbench');
  const cwbCtx = StudySupport.pageContext();
  assert.ok(cwbCtx && cwbCtx.key === 'page:chineseWorkbench:CHI-DEEP-D01' && cwbCtx.isGenericPage === true);
  const cwbAdd = StudySupport.addDoubt(cwbCtx, { kind: 'region', text: '论述文论点拆解段', note: '希望补充反例说明' });
  assert.equal(cwbAdd.ok, true, 'must allow saving doubts on chineseWorkbench');
  const lookedCwb = StudySupport.lookup(cwbCtx.key);
  assert.ok(lookedCwb && lookedCwb.title.includes('语文训练'), 'lookup must restore generic page metadata');

  env.setPage('today');
  assert.equal(StudySupport.pageContext(), null, 'non-study page must return null context');
  env.setPage('physicsStudy');

  /* 2. 构造课程 DOM（含章节标题、KaTeX 公式、练习题 data-question-id）并走完整拉框 -> 截屏 -> 补画 -> 保存 */
  const sec = env.document.createElement('section');
  sec.className = 'lesson-part';
  sec._rect = { left: 100, top: 100, right: 700, bottom: 500, width: 600, height: 400 };
  const h3 = env.document.createElement('h3');
  h3.textContent = '二、牛顿第二定律瞬时性';
  h3._rect = { left: 100, top: 100, right: 700, bottom: 132, width: 600, height: 32 };
  const qCard = env.document.createElement('div');
  qCard.className = 'course-question';
  qCard.setAttribute('data-question-id', 'PHY-MECH-0001-P02');
  qCard._rect = { left: 100, top: 150, right: 700, bottom: 350, width: 600, height: 200 };
  const qP = env.document.createElement('p');
  qP._rect = { left: 110, top: 160, right: 680, bottom: 220, width: 570, height: 60 };
  const katexSpan = env.document.createElement('span');
  katexSpan.className = 'katex';
  const ann = env.document.createElement('annotation');
  ann.setAttribute('encoding', 'application/x-tex');
  ann.textContent = 'a = F / m';
  katexSpan.appendChild(ann);
  qP.appendChild(env.document.createTextNode('剪断细绳瞬间加速度满足 '));
  qP.appendChild(katexSpan);
  qCard.appendChild(qP);
  sec.appendChild(h3);
  sec.appendChild(qCard);
  env.viewEl.appendChild(sec);

  DoubtAnnotator.onPageRendered();
  assert.equal(env.doubtBtn.hidden, false, 'topbar doubt button must show on study page');

  // 开启框选态 -> 拖出矩形 -> 松手弹出确认气泡
  assert.equal(DoubtAnnotator.toggleCaptureMode(), true);
  assert.equal(DoubtAnnotator.isCaptureMode(), true);
  assert.equal(DoubtAnnotator.isActive(), true);
  const ov = env.document.getElementById('doubtRegionOverlay');
  assert.ok(ov && !ov.hidden);
  ov.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 1, clientX: 120, clientY: 165 });
  ov.dispatchEvent({ type: 'pointermove', button: 0, pointerId: 1, clientX: 520, clientY: 290 });
  ov.dispatchEvent({ type: 'pointerup', button: 0, pointerId: 1, clientX: 520, clientY: 290 });

  await new Promise(r => setTimeout(r, 30));
  assert.equal(DoubtAnnotator.isCaptureMode(), false, 'capture overlay must close after dragging box');
  const pop = env.document.getElementById('doubtCapturePopover');
  assert.ok(pop && !pop.hidden, 'confirmation popover must open after region drag');
  assert.equal(DoubtAnnotator.isActive(), true);

  // K1 框选直发浮卡极简契约：无补充说明文本框、无手写区、画面不出现 K7 字样，支持截图上直接补画 + 撤销 + 仅存疑惑
  assert.equal(pop.classList.contains('is-quick-region'), true, 'region capture popover must use streamlined quick-region layout');
  assert.equal(pop.querySelector('.doubt-note-input'), null, 'region capture popover must NOT show supplementary note textarea');
  assert.equal(pop.querySelector('.hw-ime-root'), null, 'region capture popover must NOT embed handwriting IME');
  assert.equal(pop.textContent.includes('K7'), false, 'region capture popover must NOT print K7 label on screen');
  const stageCv = pop.querySelector('.doubt-stage-canvas');
  assert.ok(stageCv, 'preview stage canvas must exist for extra ink annotations');
  stageCv.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 2, clientX: 60, clientY: 140 });
  stageCv.dispatchEvent({ type: 'pointermove', button: 0, pointerId: 2, clientX: 120, clientY: 160 });
  stageCv.dispatchEvent({ type: 'pointerup', button: 0, pointerId: 2, clientX: 120, clientY: 160 });
  assert.equal(DoubtAnnotator.undoCaptureInk(), true, 'undoCaptureInk must undo extra preview stroke');
  stageCv.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 3, clientX: 60, clientY: 140 });
  stageCv.dispatchEvent({ type: 'pointerup', button: 0, pointerId: 3, clientX: 120, clientY: 160 });

  const saveBtn = pop.querySelectorAll('button').find(b => b.textContent === '仅存疑惑');
  assert.ok(saveBtn, 'region capture popover must provide quiet 仅存疑惑 button');
  const pushBefore = env.getSnapshotPushCount();
  saveBtn.click();
  await new Promise(r => setTimeout(r, 40));

  assert.equal(pop.hidden, true, 'popover must close after saving');
  assert.ok(env.getSnapshotPushCount() > pushBefore, 'saving doubt must trigger mobile snapshot sync');
  assert.ok(env.fetchCalls.some(c => c.url === '/api/doubts/capture'), 'must upload composed PNG to local capture API');

  const phyDoubts = StudySupport.doubts(phyCtx, false);
  assert.equal(phyDoubts.length, 1);
  const savedDoubt = phyDoubts[0];
  assert.equal(savedDoubt.kind, 'region');
  assert.equal(savedDoubt.note, '');
  assert.ok(savedDoubt.quote.includes('a = F / m'), 'must extract KaTeX TeX into quote');
  assert.equal(savedDoubt.region.questionId, 'PHY-MECH-0001-P02');
  assert.ok(savedDoubt.capture && savedDoubt.capture.path.startsWith('server/data/doubt_captures/'));

  /* 3. 页内原位标框渲染、显隐切换、详情气泡编辑与删除、ESC 优先级 */
  const pinsLayer = env.document.getElementById('doubtPinsLayer');
  assert.ok(pinsLayer && !pinsLayer.hidden, 'in-page doubt pin layer must render saved region');
  const pinTag = pinsLayer.querySelector('.doubt-pin-tag');
  assert.ok(pinTag, 'pin tag button must exist');
  assert.equal(env.doubtBtn.textContent, '圈选疑惑 1');

  // 点击角标打开详情气泡 -> 按 ESC 优先关闭详情气泡
  pinTag.click();
  const detPop = env.document.getElementById('doubtDetailPopover');
  assert.ok(detPop && !detPop.hidden);
  env.document.dispatchEvent({ type: 'keydown', key: 'Escape', keyCode: 27 });
  assert.equal(detPop.hidden, true, 'ESC must close detail popover first');

  // 显隐开关
  assert.equal(DoubtAnnotator.togglePinsVisible(), false);
  assert.equal(pinsLayer.hidden, true);
  assert.equal(DoubtAnnotator.togglePinsVisible(), true);
  assert.equal(pinsLayer.hidden, false);

  // 更新批注并一键复制 Markdown 摘要给 Gemini
  const upd = StudySupport.updateDoubt(phyCtx, savedDoubt.id, { note: '已补充更具体的改课意见' });
  assert.equal(upd.ok, true);
  assert.equal(StudySupport.doubts(phyCtx, false)[0].note, '已补充更具体的改课意见');
  const md = DoubtAnnotator.buildGeminiMarkdown();
  assert.ok(md.includes('PHY-MECH-0001'));
  assert.ok(md.includes('PHY-MECH-0001-P02'));
  assert.ok(md.includes('已补充更具体的改课意见'));
  assert.ok(md.includes('server/data/doubt_captures/'));

  pinTag.click();
  const delBtn = env.document.getElementById('doubtDetailPopover').querySelectorAll('button').find(b => b.textContent === '删除');
  assert.ok(delBtn);
  delBtn.click();
  assert.equal(StudySupport.doubts(phyCtx, false).length, 0);
  assert.ok(env.fetchCalls.some(c => c.url === '/api/doubts/capture/delete'), 'deleting doubt must request capture PNG cleanup');

  /* 3b. K1 框选一键「发送」（无补充说明也直接 autoSend 问 AI）+ 当场问答记入疑惑 + 晚间 Gemini 三态复核 */
  let openedForDoubtOpts = null;
  env.sandbox.StudyAssist = {
    identity: () => 'physicsStudy:physics:PHY-MECH-0001:2:concepts:0',
    openForDoubt: opts => { openedForDoubtOpts = opts; return true; }
  };
  assert.equal(DoubtAnnotator.toggleCaptureMode(), true);
  const ov2 = env.document.getElementById('doubtRegionOverlay');
  ov2.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 9, clientX: 120, clientY: 165 });
  ov2.dispatchEvent({ type: 'pointermove', button: 0, pointerId: 9, clientX: 500, clientY: 270 });
  ov2.dispatchEvent({ type: 'pointerup', button: 0, pointerId: 9, clientX: 500, clientY: 270 });
  await new Promise(r => setTimeout(r, 30));
  const pop2 = env.document.getElementById('doubtCapturePopover');
  const askAiBtn = pop2.querySelectorAll('button').find(b => b.textContent === '发送');
  assert.ok(askAiBtn, 'capture popover must provide clean primary 发送 button without K7 text');
  assert.equal(DoubtAnnotator.triggerK7AskAi(), true, 'K7 trigger must immediately send region capture to AI');
  await new Promise(r => setTimeout(r, 40));
  assert.ok(openedForDoubtOpts && openedForDoubtOpts.doubtId, 'K1 发送 must open StudyAssist bound to saved doubtId');
  assert.equal(openedForDoubtOpts.autoSend, true, 'K1 screenshot 发送 must autoSend immediately even without supplementary text');
  assert.ok(openedForDoubtOpts.imageDataUrl && openedForDoubtOpts.imageDataUrl.startsWith('data:image/png'), 'must pass captured screenshot to StudyAssist');

  // 快捷提问只留在问答里。历史模板和含图后缀不当作学生的话，数学括号和用户补写内容照留。
  const template = StudySupport.doubtPrompts.region;
  const old = { kind: 'region', note: template, quote: '区间（不含端点）（含图：手写答卷）' };
  assert.equal(StudySupport.doubtContent(old).note, '');
  assert.equal(StudySupport.doubtContent(old).quote, '区间（不含端点）');
  assert.equal(old.note, template);
  assert.equal(StudySupport.doubtContent({note:template + ' 特别是取等号'}).note, template + ' 特别是取等号');
  for (const q of Object.values(StudySupport.doubtPrompts)) {
    const added = StudySupport.addDoubt(phyCtx, {kind:'ask', text:'临时提问', note:q});
    const qa = StudySupport.recordDoubtQa(phyCtx, added.id, {q, a:'解答'});
    assert.equal(qa.doubt.note, '');
    assert.equal(qa.doubt.qa[0].q, q);
    StudySupport.removeDoubt(phyCtx, added.id);
  }
  // 模拟当场问 AI 对话回写到疑惑 qa[]
  const qaRes1 = StudySupport.recordDoubtQa(phyCtx, openedForDoubtOpts.doubtId, { q: '这里为什么弹簧弹力不突变？', a: '', hadImage: true });
  assert.equal(qaRes1.ok, true);
  const qaRes2 = StudySupport.recordDoubtQa(phyCtx, openedForDoubtOpts.doubtId, { q: '这里为什么弹簧弹力不突变？', a: '弹簧形变量不能瞬间突变，因此剪断细绳瞬间弹簧弹力保持不变。', hadImage: true, updateLastAnswer: true });
  assert.equal(qaRes2.ok, true);
  const afterQa = StudySupport.getDoubt(phyCtx, openedForDoubtOpts.doubtId);
  assert.equal(afterQa.qa.length, 1, 'updating last answer must update in place without duplicating');
  assert.ok(afterQa.qa[0].a.includes('弹簧形变量'));

  // 模拟晚间 Gemini 复核：1) clarify 留言 -> 角标亮出「💬 有留言」、详情显示留言并可回复
  const clarifyRev = StudySupport.applyGeminiReviews({
    items: {
      [openedForDoubtOpts.doubtId]: {
        id: openedForDoubtOpts.doubtId,
        courseKey: phyCtx.key,
        status: 'clarify',
        message: '截图里圈了上下两段，没看清你想问哪一行的正负号？',
        reviewedAt: '2026-11-25T22:00:00+08:00'
      }
    }
  });
  assert.equal(clarifyRev.clarify, 1);
  DoubtAnnotator.renderPins();
  const msgPin = env.document.getElementById('doubtPinsLayer').querySelector('.doubt-pin-tag');
  assert.ok(msgPin && msgPin.classList.contains('has-gemini-msg') && msgPin.textContent.includes('待补充'), 'clarify message must highlight in-page pin tag');
  msgPin.click();
  const detPop2 = env.document.getElementById('doubtDetailPopover');
  assert.ok(detPop2.textContent.includes('没看清你想问哪一行的正负号'), 'detail popover must display Gemini clarify message');
  assert.ok(detPop2.textContent.includes('问答记录 · 1 轮'), 'detail popover must display recorded AI Q&A summary');
  // 学生回复批注后应打上 repliedAt
  StudySupport.updateDoubt(phyCtx, openedForDoubtOpts.doubtId, { note: '是第二行的 -mg 方向' });
  assert.ok(StudySupport.getDoubt(phyCtx, openedForDoubtOpts.doubtId).geminiReview.repliedAt, 'updating note must mark clarify message as replied');

  // 2) 备课回执保留在记录里，不在课堂角标或弹窗出现。
  const briefRev = StudySupport.applyGeminiReviews({
    items: {
      [openedForDoubtOpts.doubtId]: {
        id: openedForDoubtOpts.doubtId,
        courseKey: phyCtx.key,
        status: 'review_brief',
        targetRound: 3,
        message: '已把瞬时弹力突变判据写入第 3 轮定向复习课。',
        reviewedAt: '2026-11-26T22:00:00+08:00'
      }
    }
  });
  assert.equal(briefRev.review_brief, 1);
  DoubtAnnotator.renderPins();
  const briefPin = env.document.getElementById('doubtPinsLayer').querySelector('.doubt-pin-tag');
  assert.ok(briefPin && !briefPin.classList.contains('has-gemini-brief'));
  briefPin.click();
  const popText = env.document.getElementById('doubtDetailPopover').textContent;
  assert.doesNotMatch(popText, /Gemini|纳入|已把瞬时弹力|同步快照|PHY-MECH/);
  assert.match(popText, /第二行/);
  assert.equal(StudySupport.getDoubt(phyCtx, openedForDoubtOpts.doubtId).geminiReview.targetRound, 3);

  // 3) resolved 复核 -> 自动归档移除未解列表；且学生若事后点「仍有疑惑」不再被旧复核覆盖
  const resRev = StudySupport.applyGeminiReviews({
    items: {
      [openedForDoubtOpts.doubtId]: {
        id: openedForDoubtOpts.doubtId,
        courseKey: phyCtx.key,
        status: 'resolved',
        message: '结合当场问 AI 对话确认已掌握，自动归档。',
        reviewedAt: '2026-11-27T22:00:00+08:00'
      }
    }
  });
  assert.equal(resRev.resolved, 1);
  assert.equal(StudySupport.doubts(phyCtx, false).length, 0, 'Gemini resolved review must remove doubt from pending list');
  assert.equal(StudySupport.getDoubt(phyCtx, openedForDoubtOpts.doubtId).resolvedBy, 'gemini');
  // 模拟学生后续手动重新打开（时间晚于 reviewedAt）-> 再次应用旧 resolved 记录不能覆盖
  const reopenedIso = '2026-11-28T09:00:00+08:00';
  StudySupport.resolveDoubt(phyCtx, openedForDoubtOpts.doubtId, false);
  env.state.studySupport.courses[phyCtx.key].doubts[openedForDoubtOpts.doubtId].reopenedAt = reopenedIso;
  const replayOld = StudySupport.applyGeminiReviews({
    items: {
      [openedForDoubtOpts.doubtId]: {
        id: openedForDoubtOpts.doubtId,
        courseKey: phyCtx.key,
        status: 'resolved',
        message: '结合当场问 AI 对话确认已掌握，自动归档。',
        reviewedAt: '2026-11-27T22:00:00+08:00'
      }
    }
  });
  assert.equal(replayOld.resolved, 0, 'older Gemini resolve must not overwrite manual student reopen');
  assert.equal(StudySupport.doubts(phyCtx, false).length, 1);
  console.log('  PASS: 全学习页框选批注、K1 保存并问 AI、问 AI 问答沉淀与 Gemini 三态复核闭环');

  /* 3c. K1 区域疑惑标框在题卡提交弹出答案拉高后垂直零漂移零拉伸 + 旧记录兼容回退 */
  const qExpand = env.document.createElement('section');
  qExpand.className = 'physics-question';
  qExpand.setAttribute('data-question-id', 'PHY-EXPAND-Q1');
  qExpand._rect = { left: 100, top: 180, width: 620, height: 480, right: 720, bottom: 660 };
  const stemExpand = env.document.createElement('div');
  stemExpand.className = 'question-stem-pane';
  stemExpand._rect = { left: 100, top: 180, width: 620, height: 140, right: 720, bottom: 320 };
  const stemP = env.document.createElement('p');
  stemP.textContent = '某斜面倾角 30°，求加速度大小。';
  stemP._rect = { left: 112, top: 196, width: 580, height: 64, right: 692, bottom: 260 };
  stemExpand.appendChild(stemP);
  qExpand.appendChild(stemExpand);
  env.viewEl.appendChild(qExpand);

  // 1) 在带 .question-stem-pane 的题卡上框选并保存 -> 应锚定 question-stem 且记录 pxY / pxH
  env.document.dispatchEvent({ type: 'keydown', key: 'Escape', keyCode: 27 });
  assert.equal(DoubtAnnotator.toggleCaptureMode(), true);
  const ovExp = env.document.getElementById('doubtRegionOverlay');
  ovExp.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 19, clientX: 115, clientY: 205 });
  ovExp.dispatchEvent({ type: 'pointermove', button: 0, pointerId: 19, clientX: 520, clientY: 285 });
  ovExp.dispatchEvent({ type: 'pointerup', button: 0, pointerId: 19, clientX: 520, clientY: 285 });
  await new Promise(r => setTimeout(r, 30));
  const popExp = env.document.getElementById('doubtCapturePopover');
  const saveExpBtn = popExp.querySelectorAll('button').find(b => b.textContent === '仅存疑惑');
  assert.ok(saveExpBtn, 'capture popover must provide 仅存疑惑 button');
  saveExpBtn.click();
  await new Promise(r => setTimeout(r, 40));

  const expList = StudySupport.doubts(phyCtx, false);
  const expDoubt = expList.find(item => item.region && item.region.anchorKey === 'PHY-EXPAND-Q1');
  assert.ok(expDoubt, 'region doubt on expanding question must be saved');
  assert.equal(expDoubt.region.anchorKind, 'question-stem', 'region inside .question-stem-pane must anchor to question-stem');
  assert.equal(expDoubt.region.pxY, 25, 'pxY must store exact pixel offset from stem pane content top');
  assert.equal(expDoubt.region.pxH, 80, 'pxH must store exact pixel height');

  DoubtAnnotator.renderPins();
  const pinBefore = env.document.getElementById('doubtPinsLayer').querySelector('[data-doubt-pin-id="' + expDoubt.id + '"]');
  assert.ok(pinBefore);
  const topBefore = parseFloat(pinBefore.style.top);
  const heightBefore = parseFloat(pinBefore.style.height);

  // 模拟提交题目弹出长解析：外层题卡从 480px 拉长至 1120px，同时验证外层 question 锚定同样不漂移不拉伸
  qExpand._rect = { left: 100, top: 180, width: 620, height: 1120, right: 720, bottom: 1300 };
  DoubtAnnotator.renderPins();
  const pinAfterStem = env.document.getElementById('doubtPinsLayer').querySelector('[data-doubt-pin-id="' + expDoubt.id + '"]');
  assert.equal(parseFloat(pinAfterStem.style.top), topBefore, 'question-stem 标框在题卡弹出答案拉高后 top 必须零漂移');
  assert.equal(parseFloat(pinAfterStem.style.height), heightBefore, 'question-stem 标框在题卡弹出答案拉高后 height 必须零拉伸');

  // 2) 直接锚定外层 [data-question-id]（无 .question-stem-pane 的旧题卡）同样因 pxY/pxH 保持零漂移零拉伸
  const outerRes = StudySupport.addDoubt(phyCtx, {
    kind: 'region',
    quote: '外层题卡测试',
    region: { anchorKind: 'question', anchorKey: 'PHY-EXPAND-Q1', rx: 0.05, ry: 0.1, rw: 0.5, rh: 0.15, pxY: 42, pxH: 76 }
  });
  assert.equal(outerRes.ok, true);
  DoubtAnnotator.renderPins();
  const outerPin = env.document.getElementById('doubtPinsLayer').querySelector('[data-doubt-pin-id="' + outerRes.id + '"]');
  assert.ok(outerPin);
  const viewTopExp = env.viewEl.getBoundingClientRect().top;
  assert.equal(parseFloat(outerPin.style.top), Math.round(180 + 42 - viewTopExp), '外层 question 锚框应按 pxY 精确定位不受题卡总高度拉长影响');
  assert.equal(parseFloat(outerPin.style.height), 76, '外层 question 锚框应按 pxH 保持高度不拉伸');

  // 3) 旧版本无 pxY/pxH 的历史疑惑记录应继续兼容按 ry/rh 渲染
  const legacyRes = StudySupport.addDoubt(phyCtx, {
    kind: 'region',
    quote: '旧版疑惑兼容',
    region: { anchorKind: 'question', anchorKey: 'PHY-EXPAND-Q1', rx: 0.05, ry: 0.1, rw: 0.5, rh: 0.1 }
  });
  assert.equal(legacyRes.ok, true);
  DoubtAnnotator.renderPins();
  const legacyPin = env.document.getElementById('doubtPinsLayer').querySelector('[data-doubt-pin-id="' + legacyRes.id + '"]');
  assert.ok(legacyPin && parseFloat(legacyPin.style.height) === 112, '无 pxY/pxH 的旧记录应回退 ry/rh 渲染');
  console.log('  PASS: K1 疑惑标框在答题弹出答案后零漂移零拉伸 + 旧记录兼容回退');

  /* 4. 静态契约：index.html 加载顺序与 CSS [hidden] / reduced-motion 守卫 */
  const idxHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(idxHtml.indexOf('css/doubt-annotator.css') > 0);
  assert.ok(idxHtml.indexOf('id="doubtCaptureBtn"') > 0);
  assert.ok(idxHtml.indexOf('js/ui/study-experience.js') < idxHtml.indexOf('js/ui/doubt-annotator.js'));
  assert.ok(idxHtml.indexOf('js/ui/doubt-annotator.js') < idxHtml.indexOf('js/ui/app.js'));
  const css = fs.readFileSync(path.join(root, 'css/doubt-annotator.css'), 'utf8');
  assert.match(css, /\.doubt-region-overlay\[hidden\][\s\S]*display:\s*none\s*!important/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /body\.tablet-quick-annot-toggle\s+\.doubt-pins-layer[\s\S]*pointer-events:\s*none\s*!important/);
  assert.match(css, /\.doubt-pins-layer\s*\{[\s\S]*position:\s*absolute;[\s\S]*z-index:\s*25;/);
  assert.match(css, /\.doubt-pin-box\s*\{[\s\S]*position:\s*absolute;/);
  assert.equal(pinsLayer.parentNode, env.viewEl, '疑惑标框层应挂在 #view 文档流中以消除滚屏漂移');
  const tabletCss = fs.readFileSync(path.join(root, 'css/tablet-mode.css'), 'utf8');
  const annotBody = tabletCss.match(/body\.tablet-quick-annot-toggle:not\(\.tablet-lookup-hold\)\s+\.main\s*\{([^}]*)\}/);
  assert.ok(annotBody, '课堂批注态需要手势保护');
  assert.match(annotBody[1], /touch-action:\s*none\s*!important/);
  assert.doesNotMatch(annotBody[1], /user-select:\s*none/, '松开 K5 还原画笔时应保留已选文字，新选区由 selectstart 拦截');
  assert.match(tabletCss, /body\.tablet-quick-annot-toggle:not\(\.tablet-lookup-hold\)\s+\.main\s+input,[\s\S]*user-select:\s*text\s*!important/);
  console.log('  PASS: index.html 挂载顺序与文档流零漂移 / 防穿透 CSS 静态契约');
  console.log('\nALL doubt-annotator regression checks PASSED.');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
