#!/usr/bin/env node
/**
 * tools/tests/handwriting-tablet.cjs
 *
 * 永久自动化回归测试（纯 Node VM 零外部依赖），覆盖数位板全套手写批改、内置随手写输入法与 H950P 8+2 快捷键：
 * 1. AI.gradeQuestion 多模态手写图组装、防注入指令、recognized_answer 提取与无视觉能力拦截；
 * 2. AI.recognizeHandwriting 低思考纯转写与多空 blanks[] 输出；
 * 3. HandwritingPad：手写优先模式、单空/多空分格标号/大题加长、右键临时擦除、独立图库与双留存原图预览；
 * 4. HandwritingIME：离线毫秒识别预览、停笔自动上屏、原地候选纠错、标点/换行分段与退格；
 * 5. TabletMode：绘王 H950P 8+2 全套快捷键（Ctrl+Z/Y 跨表面撤销重做、Alt+T/N/E/Enter、F9 英语查词与选项防误选）、
 *    笔在讲义上滑屏与上下键切换常驻画笔和橡皮、以及设置页 10 键实时自检仪；
 * 6. index.html / CSS 静态契约检查。
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');
const SAMPLE_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function createDomSandbox() {
  const lsData = Object.create(null);
  const localStorage = {
    getItem: k => (Object.prototype.hasOwnProperty.call(lsData, k) ? lsData[k] : null),
    setItem: (k, v) => { lsData[k] = String(v); },
    removeItem: k => { delete lsData[k]; }
  };

  function createStyle() {
    const map = Object.create(null);
    return new Proxy(map, {
      get(t, k) {
        if (k === 'setProperty') return (p, v) => { t[p] = String(v); };
        if (k === 'removeProperty') return p => { delete t[p]; };
        if (k === 'getPropertyValue') return p => t[p] || '';
        return t[k] || '';
      },
      set(t, k, v) { t[k] = String(v); return true; }
    });
  }

  let activeEl = null;
  let scrollY = 0;

  class NodeEl {
    constructor(tag) {
      this.nodeType = 1;
      this.tagName = String(tag || 'DIV').toUpperCase();
      this.attributes = Object.create(null);
      this.className = '';
      this._text = '';
      this._value = '';
      this.listeners = Object.create(null);
      this.hidden = false;
      this.disabled = false;
      this.checked = false;
      this.selectionStart = 0;
      this.selectionEnd = 0;
      // 与真实 DOM 一致：树指针与 style 设为不可枚举，防止 Node assert/strict 失败时递归爆内存
      Object.defineProperties(this, {
        ownerDocument: { value: null, writable: true, enumerable: false, configurable: true },
        children: { value: [], writable: true, enumerable: false, configurable: true },
        parentNode: { value: null, writable: true, enumerable: false, configurable: true },
        style: { value: createStyle(), writable: true, enumerable: false, configurable: true }
      });
      if (this.tagName === 'CANVAS') {
        this.width = 600;
        this.height = 240;
        const noop = () => {};
        const ctx = {
          save: noop, restore: noop, setTransform: noop, translate: noop, scale: noop, clearRect: noop, fillRect: noop,
          strokeRect: noop, fillText: noop, beginPath: noop, closePath: noop, clip: noop, drawImage: noop,
          setLineDash: noop, moveTo: noop, lineTo: noop, quadraticCurveTo: noop, arc: noop,
          rect: noop, ellipse: noop, fill: noop, stroke: noop
        };
        this.getContext = () => ctx;
        this.toDataURL = () => SAMPLE_PNG;
      }
    }
    get id() { return this.attributes.id || ''; }
    set id(v) { this.attributes.id = String(v); }
    get childNodes() { return this.children; }
    get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
    get isConnected() {
      let cur = this;
      while (cur) { if (cur === htmlEl) return true; cur = cur.parentNode; }
      return false;
    }
    get textContent() { return this.children.length ? this.children.map(c => c.textContent).join('') : this._text; }
    set textContent(v) { this._text = v == null ? '' : String(v); this.children = []; }
    get value() { return this._value; }
    set value(v) {
      this._value = v == null ? '' : String(v);
      this.selectionStart = this._value.length;
      this.selectionEnd = this._value.length;
    }
    setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; }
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
      if (typeof c === 'string') { const n = new NodeEl('#TEXT'); n._text = c; n.nodeType = 3; c = n; }
      if (c.parentNode) c.parentNode.removeChild(c);
      c.parentNode = this;
      this.children.push(c);
      return c;
    }
    insertBefore(c, ref) {
      if (!c) return null;
      if (c.parentNode) c.parentNode.removeChild(c);
      c.parentNode = this;
      const idx = ref ? this.children.indexOf(ref) : -1;
      if (idx >= 0) this.children.splice(idx, 0, c);
      else this.children.push(c);
      return c;
    }
    removeChild(c) {
      const i = this.children.indexOf(c);
      if (i >= 0) { this.children.splice(i, 1); c.parentNode = null; }
      return c;
    }
    remove() { if (this.parentNode) this.parentNode.removeChild(this); }
    contains(o) { let cur = o; while (cur) { if (cur === this) return true; cur = cur.parentNode; } return false; }
    cloneNode(deep) {
      const copy = new NodeEl(this.tagName);
      copy.nodeType = this.nodeType;
      copy.className = this.className;
      copy._text = this._text;
      copy._value = this._value;
      copy.attributes = Object.assign(Object.create(null), this.attributes);
      if (deep) {
        for (const c of this.children) copy.appendChild(c.cloneNode(true));
      }
      return copy;
    }
    focus() { activeEl = this; }
    blur() { if (activeEl === this) activeEl = null; }
    click() {
      if (this.disabled) return;
      if (typeof this.onclick === 'function') this.onclick({ target: this, preventDefault() {}, stopPropagation() {} });
      this.dispatchEvent({ type: 'click', target: this });
    }
    getBoundingClientRect() { return { left: 0, top: 100, right: 640, bottom: 360, width: 640, height: 260 }; }
    addEventListener(type, fn) { (this.listeners[type] || (this.listeners[type] = [])).push(fn); }
    removeEventListener(type, fn) { if (this.listeners[type]) this.listeners[type] = this.listeners[type].filter(f => f !== fn); }
    dispatchEvent(evt) {
      evt = evt || {};
      if (!evt.target) evt.target = this;
      let stopped = false;
      evt.preventDefault = evt.preventDefault || (() => { evt.defaultPrevented = true; });
      evt.stopPropagation = evt.stopPropagation || (() => {});
      evt.stopImmediatePropagation = () => { stopped = true; };
      const list = (this.listeners[evt.type] || []).slice();
      for (const fn of list) {
        if (stopped) break;
        fn.call(this, evt);
      }
      return !evt.defaultPrevented;
    }
    matches(sel) {
      const parts = String(sel || '').split(',').map(s => s.trim()).filter(Boolean);
      return parts.some(p => matchSimple(this, p));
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
    let rest = sel.trim();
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

  const htmlEl = new NodeEl('html');
  const bodyEl = new NodeEl('body');
  const viewEl = new NodeEl('main');
  viewEl.id = 'view';
  bodyEl.appendChild(viewEl);
  htmlEl.appendChild(bodyEl);

  const docListeners = Object.create(null);
  const document = {
    documentElement: htmlEl,
    body: bodyEl,
    get activeElement() { return activeEl; },
    createElement: tag => new NodeEl(tag),
    createElementNS: (_ns, tag) => new NodeEl(tag),
    createTextNode: t => { const n = new NodeEl('#TEXT'); n._text = String(t); n.nodeType = 3; return n; },
    getElementById: id => htmlEl.querySelector('#' + id),
    querySelector: sel => htmlEl.querySelector(sel),
    querySelectorAll: sel => htmlEl.querySelectorAll(sel),
    addEventListener(type, fn) { (docListeners[type] || (docListeners[type] = [])).push(fn); },
    removeEventListener(type, fn) { if (docListeners[type]) docListeners[type] = docListeners[type].filter(f => f !== fn); },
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
    const el = new NodeEl(tag);
    if (id) el.id = id;
    if (classes.length) el.className = classes.join(' ');
    Object.keys(attrs).forEach(k => {
      const v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'text') el.textContent = v;
      else if (k === 'value') el.value = v;
      else if (k === 'hidden') { el.hidden = !!v; if (v) el.setAttribute('hidden', ''); }
      else if (k === 'disabled') { el.disabled = !!v; if (v) el.setAttribute('disabled', ''); }
      else if (k === 'checked') el.checked = !!v;
      else if (k.startsWith('on') && typeof v === 'function') el[k] = v;
      else el.setAttribute(k, String(v));
    });
    const appendRec = item => {
      if (item == null || item === false) return;
      if (Array.isArray(item)) item.forEach(appendRec);
      else el.appendChild(item);
    };
    appendRec(children);
    return el;
  }

  const toasts = [];
  const UI = {
    h,
    clear: el => { if (el) el.children = []; },
    toast: msg => toasts.push(String(msg))
  };

  const winListeners = Object.create(null);
  let fetchHandler = async () => ({ ok: true, status: 200, text: async () => '{}' });
  const sandbox = {
    window: null,
    document,
    localStorage,
    UI,
    Event: function (t) { this.type = t; },
    addEventListener: (type, fn) => { (winListeners[type] || (winListeners[type] = [])).push(fn); },
    removeEventListener: (type, fn) => { if (winListeners[type]) winListeners[type] = winListeners[type].filter(f => f !== fn); },
    dispatchWindowEvent: (evt) => { for (const fn of (winListeners[evt.type] || []).slice()) fn.call(sandbox, evt); },
    location: { protocol: 'http:', hostname: '127.0.0.1', port: '8899' },
    innerHeight: 900,
    innerWidth: 1440,
    devicePixelRatio: 1,
    get scrollY() { return scrollY; },
    scrollBy: (_dx, dy) => { scrollY += dy; },
    setTimeout, clearTimeout,
    requestAnimationFrame: fn => fn(),
    cancelAnimationFrame: () => {},
    AbortController,
    Math, JSON, Date, Object, Array, Number, String, Boolean, RegExp, Error, Promise, WeakMap, Set, Map, parseInt, parseFloat, isFinite, isNaN,
    console,
    fetch: (...args) => fetchHandler(...args)
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);

  function loadJs(relPath) {
    const code = fs.readFileSync(path.join(root, relPath), 'utf8');
    vm.runInContext(code, sandbox, { filename: relPath });
  }

  return {
    sandbox, document, viewEl, toasts,
    setFetch(fn) { fetchHandler = fn; },
    getScrollY: () => scrollY,
    loadJs
  };
}

async function runTests() {
  const env = createDomSandbox();
  env.loadJs('js/core/ai.js');
  env.loadJs('js/ui/page-lifecycle.js');
  env.loadJs('js/ui/ink-session.js');
  env.loadJs('js/ui/ink-engine.js');
  env.loadJs('js/ui/handwriting-pad-dual.js');
  env.loadJs('js/ui/handwriting-pad.js');
  env.loadJs('js/ui/handwriting-ime.js');
  env.loadJs('js/ui/tablet-mode.js');
  const { AI, HandwritingPad, HandwritingIME, TabletMode } = env.sandbox;

  /* 1. AI.gradeQuestion 多模态手写图与 vision_unavailable 门禁 */
  let lastFetchBody = null;
  env.setFetch(async (url, init) => {
    if (url.endsWith('/api/ai/status')) {
      return {
        ok: true, status: 200,
        text: async () => JSON.stringify({
          ok: true,
          data: {
            service: true, configured: true, mode: 'ai', model: 'deepseek-flash',
            base_url: 'https://api.deepseek.com/v1', max_tokens: 8000, timeout_ms: 180000,
            capabilities: { image_input: false, image_source: 'disabled', image_reason: '未开启视觉能力' }
          }
        })
      };
    }
    return { ok: true, status: 200, text: async () => '{}' };
  });
  await AI.init();
  const blockedRes = await AI.gradeQuestion({
    subject: 'physics', questionType: 'open', stem: '求加速度', standardAnswer: '2 m/s^2',
    handwritingImage: SAMPLE_PNG
  });
  assert.equal(blockedRes.ok, false);
  assert.equal(blockedRes.error.kind, 'vision_unavailable');

  // 开启 verified 视觉能力
  env.setFetch(async (url, init) => {
    if (url.endsWith('/api/ai/status')) {
      return {
        ok: true, status: 200,
        text: async () => JSON.stringify({
          ok: true,
          data: {
            service: true, configured: true, mode: 'ai', model: 'deepseek-flash',
            base_url: 'https://api.deepseek.com/v1', max_tokens: 8000, timeout_ms: 180000,
            capabilities: { image_input: true, image_source: 'verified', image_reason: '' }
          }
        })
      };
    }
    if (url.endsWith('/api/ai/generate')) {
      lastFetchBody = JSON.parse(init.body);
      const isOcr = lastFetchBody.messages[0].content.includes('手写识别（OCR）转写助手');
      const replyObj = isOcr
        ? { text: '$v = 10\\text{ m/s}$；$a = 2\\text{ m/s}^2$', blanks: ['$10$', '$2$'] }
        : {
            correct: true,
            score: { earned: 6, total: 6 },
            rubric_results: [{ criterion: '牛顿第二定律列式', status: 'hit', earned: 6, total: 6, comment: '手写推导清晰完整', retry_prompt: '' }],
            thought: '受力分析图与牛顿第二定律列式完全正确。',
            solution: '由 $F - \\mu mg = ma$ 得 $a = 2\\text{ m/s}^2$。',
            standard_answer: '$a = 2\\text{ m/s}^2$',
            recognized_answer: '[受力图：重力与支持力] 由 $F - \\mu mg = ma$ 解得 $a = 2\\text{ m/s}^2$',
            error_attribution: ''
          };
      return {
        ok: true, status: 200,
        text: async () => JSON.stringify({ ok: true, data: { content: JSON.stringify(replyObj), finish_reason: 'stop', model: 'deepseek-flash' } })
      };
    }
    if (url.endsWith('/api/handwriting/status')) {
      return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true, data: { available: true, engine: 'windows-ink', recognizer: 'Microsoft 中文(简体)手写识别器' } }) };
    }
    if (url.endsWith('/api/handwriting/recognize')) {
      return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true, data: { text: '少年负壮气', candidates: ['少年负壮气', '少年复壮气', '少年负庄气'], engine: 'windows-ink', elapsed_ms: 35 } }) };
    }
    return { ok: true, status: 200, text: async () => '{}' };
  });
  await AI.refreshStatus();

  const hwGradeRes = await AI.gradeQuestion({
    subject: 'physics', questionType: 'open', stem: '求加速度', standardAnswer: '2 m/s^2',
    maxScore: 6, rubric: ['牛顿第二定律列式（6分）'], handwritingImage: SAMPLE_PNG
  });
  assert.equal(hwGradeRes.ok, true);
  assert.equal(hwGradeRes.data.correct, true);
  assert.match(hwGradeRes.data.recognized_answer, /F - \\mu mg = ma/);
  assert.ok(Array.isArray(lastFetchBody.messages[1].content), 'handwriting grading must send multimodal content array');
  assert.equal(lastFetchBody.messages[1].content[1].type, 'image_url');
  assert.equal(lastFetchBody.messages[1].content[1].image_url.url, SAMPLE_PNG);
  console.log('  PASS: AI.gradeQuestion 多模态手写阅卷与 recognized_answer 提取');

  /* 2. AI.recognizeHandwriting 纯转写与多空 blanks[] */
  const ocrRes = await AI.recognizeHandwriting({
    imageDataUrl: SAMPLE_PNG, subject: 'physics', questionType: 'fill', blankCount: 2
  });
  assert.equal(ocrRes.ok, true);
  assert.equal(ocrRes.data.blanks.length, 2);
  assert.equal(lastFetchBody.fast_thinking, true);
  console.log('  PASS: AI.recognizeHandwriting 低思考纯转写与多空 blanks[]');

  /* 3. HandwritingPad：手写优先、大题加长、导出与双留存预览、K7/K6/K3/K4/Ctrl+Z 快捷键联动 */
  let submittedCount = 0;
  const linkedTa = env.document.createElement('textarea');
  env.viewEl.appendChild(linkedTa);
  const pad = HandwritingPad.create({
    draftKey: 'test:phy:Q1',
    subject: 'physics',
    questionType: 'open',
    textControl: linkedTa,
    onSubmit: () => { submittedCount++; }
  });
  env.viewEl.appendChild(pad.el);
  assert.equal(pad.isHandwritingMode(), true, 'default mode must be handwriting-first');
  assert.equal(linkedTa.classList.contains('hw-linked-ctrl-hidden'), true);
  assert.equal(pad.el.querySelector('.hw-mode-switch'), null, '已移除手写/打字模式切换栏');
  pad.setMode('type');
  HandwritingPad.setGlobalMode('type');
  assert.equal(pad.isHandwritingMode(), true, '纯手写模式不可再切回打字模式');
  assert.equal(linkedTa.classList.contains('hw-linked-ctrl-hidden'), true, '关联打字文本框必须保持隐藏');

  pad._addStrokeForTest({ tool: 'pen', width: 2.5, points: [[10, 10], [40, 40], [80, 20]] });
  assert.equal(pad.hasInk(), true);
  const hBefore = pad.getState().height;
  assert.equal(hBefore, 320, 'default open question pad height must start at 320px');

  // K4 (Alt+N) 加长答题纸（大题步进 +260px）
  env.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyN', key: 'n' });
  assert.equal(pad.getState().height, 580, 'K4 Alt+N must extend open question pad by +260px to 580px');

  // K3 (Alt+T) 循环工具 pen -> line -> arrow
  env.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyT', key: 't' });
  assert.equal(pad.getState().tool, 'line');

  // 笔上侧键 (F7 / Alt+E) 短按橡皮擦往返 & 长按蓄力清屏 + K6 (Ctrl+Z) 撤销 + 键盘 Ctrl+Y 重做
  env.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyE', key: 'e' });
  env.document.dispatchEvent({ type: 'keyup', altKey: false, code: 'KeyE', key: 'e' });
  assert.equal(pad.getState().tool, 'eraser');
  env.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  env.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
  assert.equal(pad.getState().tool, 'pen', '按笔侧键从橡皮切回钢笔，不应回到先前的直线工具');

  // 长按笔上侧键 (F7 >= 580ms) 清空当前答题框 -> 按 K6 (Ctrl+Z) 一键撤回
  env.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  await new Promise(r => setTimeout(r, 640));
  assert.equal(pad.getState().strokeCount, 0, 'long press F7 must clear active HandwritingPad');
  env.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
  assert.equal(pad.getState().tool, 'pen', '长按清空松键后仍为钢笔');
  env.document.dispatchEvent({ type: 'keydown', ctrlKey: true, code: 'KeyZ', key: 'z' });
  assert.equal(pad.getState().strokeCount, 1, 'K6 Ctrl+Z must undo long-press clear');

  // K6 (Ctrl+Z) 撤销 & 键盘 Ctrl+Y 重做
  env.document.dispatchEvent({ type: 'keydown', ctrlKey: true, code: 'KeyZ', key: 'z' });
  assert.equal(pad.getState().strokeCount, 0);
  env.document.dispatchEvent({ type: 'keydown', ctrlKey: true, code: 'KeyY', key: 'y' });
  assert.equal(pad.getState().strokeCount, 1);

  // K1 (Alt+D / F6) 触发全学习页圈选疑惑批注
  let doubtToggleCount = 0;
  env.sandbox.DoubtAnnotator = {
    isActive: () => false,
    isCaptureMode: () => false,
    toggleCaptureMode: () => { doubtToggleCount++; return true; }
  };
  env.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyD', key: 'd' });
  env.document.dispatchEvent({ type: 'keydown', code: 'F6', key: 'F6' });
  assert.equal(doubtToggleCount, 2, 'K1 Alt+D and F6 must trigger DoubtAnnotator.toggleCaptureMode');
  env.sandbox.DoubtAnnotator = undefined;

  // K7 (Alt+Enter) 一键提交当前题
  env.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'Enter', key: 'Enter' });
  assert.equal(submittedCount, 1, 'K7 Alt+Enter must submit active question');

  // 导出与双留存原图预览
  const sub = pad.exportSubmission();
  assert.ok(sub && sub.handwritingId && sub.imageDataUrl === SAMPLE_PNG);
  let editTextClicked = false;
  const previewNode = HandwritingPad.renderSubmittedPreview(sub.handwritingId, {
    onEditTextRegrade: () => { editTextClicked = true; }
  });
  const thumb = previewNode.querySelector('.hw-submitted-thumb');
  assert.ok(thumb && thumb.getAttribute('src') === SAMPLE_PNG);
  const regradeBtn = previewNode.querySelector('.hw-regrade-btn');
  regradeBtn.click();
  assert.equal(editTextClicked, true);

  // 3b. 防 800ms 防抖窗口内提交邻题触发整页重绘导致未提交手写草稿丢失：flushAllDrafts(true) 立即同步落盘 + 离树防抖定时器自守卫
  const sibKey = 'BIO-CELL-0001::Q-SIBLING-3';
  const sibTa1 = env.document.createElement('textarea');
  const sibPad1 = HandwritingPad.create({
    draftKey: sibKey,
    subject: 'biology',
    type: 'open',
    textarea: sibTa1
  });
  env.viewEl.appendChild(sibPad1.el);
  sibPad1._addStrokeForTest({ tool: 'pen', width: 2.5, points: [[15, 25], [85, 35], [140, 28]] });
  assert.equal(HandwritingPad.getRecordSync('draft:' + sibKey), null, '800ms 防抖窗口内草稿尚未落盘');
  const flushedCount = HandwritingPad.flushAllDrafts(true);
  assert.ok(flushedCount >= 1, 'flushAllDrafts(true) 必须同步强刷未落盘手写草稿');
  const sibSaved = HandwritingPad.getRecordSync('draft:' + sibKey);
  assert.ok(sibSaved && sibSaved.blanks && sibSaved.blanks[0].strokes.length === 1, 'flushAllDrafts(true) 后草稿必须立即可同步读出');

  // 模拟整页重渲染：旧节点脱离 DOM，新挂载的同 draftKey 手写板立即可同步恢复原笔迹
  env.viewEl.removeChild(sibPad1.el);
  assert.equal(sibPad1.el.isConnected, false, '脱离 DOM 后旧手写板 isConnected 应为 false');
  const sibTa2 = env.document.createElement('textarea');
  const sibPad2 = HandwritingPad.create({
    draftKey: sibKey,
    subject: 'biology',
    type: 'open',
    textarea: sibTa2
  });
  env.viewEl.appendChild(sibPad2.el);
  assert.equal(sibPad2.getState().strokeCount, 1, '重渲染后同题手写板必须完整恢复未提交笔迹');
  const appSrc = fs.readFileSync(path.join(root, 'js/ui/app.js'), 'utf8');
  const dwSrc = fs.readFileSync(path.join(root, 'js/ui/desktop-window.js'), 'utf8');
  assert.ok(appSrc.includes('HandwritingPad.flushAllDrafts(true)'), 'app.js 必须在整页重绘与刷新前强刷手写草稿');
  assert.ok(dwSrc.includes('HandwritingPad.flushAllDrafts(true)') || dwSrc.includes('PageLifecycle.flushAllDrafts()'), 'desktop-window.js 必须在关闭窗口前强刷手写草稿');

  // 3c. S/M/L/XL 手写区系统规划：简答/标准/多问大题首屏收紧 + 单空/多空按题干与标答分档混排 + 全题型近底自动续高 + 旧草稿保护
  const openShortPad = HandwritingPad.create({
    draftKey: 'test:bio:openShort',
    subject: 'biology',
    questionType: 'open',
    stem: '简述线粒体内膜向内折叠形成嵴的生理意义。',
    standardAnswer: '大大增加内膜表面积，有利于有氧呼吸相关酶的附着。',
    rubric: ['增大膜面积', '利于酶附着']
  });
  env.viewEl.appendChild(openShortPad.el);
  assert.equal(openShortPad.getState().height, 240, 'short open question pad must start at 240px');

  const open2Pad = HandwritingPad.create({
    draftKey: 'test:math:open2',
    subject: 'math',
    questionType: 'open',
    subQuestionCount: 2
  });
  env.viewEl.appendChild(open2Pad.el);
  assert.equal(open2Pad.getState().height, 320, '2 sub-questions open pad must start at 320px');

  const open3Pad = HandwritingPad.create({
    draftKey: 'test:math:open3',
    subject: 'math',
    questionType: 'open',
    subQuestionCount: 3
  });
  env.viewEl.appendChild(open3Pad.el);
  assert.equal(open3Pad.getState().height, 360, '3+ sub-questions open pad must start at 360px');
  // 真实 pointer 写到距离底边 64px 内 -> 自动续高 +200px
  const open3Cv = open3Pad.el.querySelector('canvas');
  const open3Rect = open3Cv.getBoundingClientRect();
  open3Cv.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 301, pressure: 0.5, clientX: open3Rect.left + 40, clientY: open3Rect.top + 310 });
  open3Cv.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 301, pressure: 0.5, clientX: open3Rect.left + 120, clientY: open3Rect.top + 322 });
  open3Cv.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 301, pressure: 0, clientX: open3Rect.left + 120, clientY: open3Rect.top + 322 });
  assert.equal(open3Pad.getState().height, 560, 'writing within 64px of bottom on open pad must auto-extend by +200px');
  assert.equal(open3Cv.style.height, '560px', 'auto-extend must sync canvas CSS height immediately');
  // 继续拉满到上限 3200px 后不再增长
  for (let ei = 0; ei < 12; ei++) open3Pad.extendHeight();
  assert.equal(open3Pad.getState().height, 3200, 'open pad must cap at MAX_OPEN_HEIGHT=3200');
  assert.equal(open3Pad.extendHeight(), false, 'extendHeight at max height must return false');

  // 单空填空：按 S(108) / M(116) / L(148) 紧凑定高、支持近底边自动续高(+60)与手动加长(+80)
  const fillPad = HandwritingPad.create({
    draftKey: 'test:phy:fill1',
    subject: 'physics',
    questionType: 'fill'
  });
  env.viewEl.appendChild(fillPad.el);
  assert.equal(fillPad.getState().height, 116, 'default single fill pad height (M tier) must be 116px');
  fillPad._addStrokeForTest({ tool: 'pen', width: 2.5, points: [[10, 90], [90, 102]] });
  assert.equal(fillPad.getState().height, 176, 'single fill pad must auto-extend by +60px when writing near bottom');
  assert.equal(fillPad.extendHeight(), true);
  assert.equal(fillPad.getState().height, 256, 'single fill extendHeight must grow by +80px');
  fillPad.extendHeight();
  fillPad.extendHeight();
  assert.equal(fillPad.getState().height, 360, 'single fill pad must cap at 360px');
  assert.equal(fillPad.extendHeight(), false);

  const mathFillPad = HandwritingPad.create({
    draftKey: 'test:math:fill1',
    subject: 'math',
    questionType: 'fill',
    initialHeight: 220
  });
  assert.equal(mathFillPad.getState().height, 220, 'custom initialHeight=220 must be honored');

  // 多空混排网格：典型化学 3 空（①序号 S + ②概念 M + ③方程式 L）→ 第一行两空并排 span=[3,3] h=116，第三空独占整行 span=6 h=148
  const chem3Pad = HandwritingPad.create({
    draftKey: 'test:chem:multi3',
    subject: 'chemistry',
    questionType: 'fill',
    stem: '既不是电解质也不是非电解质的是____；SO3 属于____；写出 SO3 与水反应的化学方程式：____。',
    standardAnswer: '②③；非电解质；$SO_3 + H_2O = H_2SO_4$'
  });
  env.viewEl.appendChild(chem3Pad.el);
  assert.deepEqual(Array.from(chem3Pad.getState().tiers), ['S', 'M', 'L'], 'chem 3-blank tiers must be S, M, L');
  assert.deepEqual(Array.from(chem3Pad.getState().spans), [3, 3, 6], 'chem 3-blank grid spans must pack S+M on row 1 and L full-width on row 2');
  assert.deepEqual(Array.from(chem3Pad.getState().heights), [116, 116, 148], 'chem 3-blank heights must align row 1 to 116px and row 2 equation to 148px');
  // 连续 3 个短空 → 3 列并排一行 (span=[2,2,2], h=108)
  const short3Pad = HandwritingPad.create({
    draftKey: 'test:phy:short3',
    subject: 'physics',
    questionType: 'fill',
    stem: '加速度为____ m/s^2，速度为____ m/s，位移为____ m。',
    standardAnswer: '2；4；8'
  });
  assert.deepEqual(Array.from(short3Pad.getState().tiers), ['S', 'S', 'S']);
  assert.deepEqual(Array.from(short3Pad.getState().spans), [2, 2, 2], '3 consecutive S blanks must pack in a 3-column single row');
  assert.deepEqual(Array.from(short3Pad.getState().heights), [108, 108, 108]);

  // 多空近底自动轻度续高（仅扩展被写的那一空，不影响同行邻格）+ 手动「加长」按钮同步加长
  const multiPad = HandwritingPad.create({
    draftKey: 'test:chem:multi2',
    subject: 'chemistry',
    questionType: 'fill',
    blanks: [{ unit: 'mol/L' }, { unit: 'g' }]
  });
  env.viewEl.appendChild(multiPad.el);
  assert.deepEqual(Array.from(multiPad.getState().heights), [108, 108], 'two numeric blanks with units must start at S tier 108px');
  const multiExtBtn = multiPad.el.querySelectorAll('.hw-pill-btn').find(b => b.textContent.includes('加长'));
  assert.ok(multiExtBtn, 'multi-blank pad must also provide 「加长」 button');
  multiPad._addStrokeForTest({ tool: 'pen', width: 2.5, points: [[10, 80], [80, 96]] }, 0);
  assert.deepEqual(Array.from(multiPad.getState().heights), [164, 108], 'near-bottom stroke in slot 0 must auto-extend only slot 0 by +56px');
  multiExtBtn.click();
  assert.deepEqual(Array.from(multiPad.getState().heights), [220, 164], 'clicking 「加长」 on multi-blank pad must extend all slots by +56px');
  multiPad.extendHeight();
  multiPad.extendHeight();
  assert.deepEqual(Array.from(multiPad.getState().heights), [260, 260], 'S-tier multi-blank slots must cap at 260px');
  assert.equal(multiPad.extendHeight(), false);

  // 历史旧草稿高度下限保护：旧 270px 草稿恢复到新版大题时不得缩回 270px，保留 >=320px；高于默认值的已加长草稿保持原高度
  HandwritingPad.saveRecord({
    id: 'draft:test:legacy:short',
    blanks: [{ height: 270, strokes: [{ tool: 'pen', width: 2.5, points: [[10, 10], [40, 20]] }] }]
  });
  const restoredShort = HandwritingPad.create({
    draftKey: 'test:legacy:short',
    subject: 'math',
    questionType: 'open'
  });
  assert.equal(restoredShort.getState().height, 320, 'restored legacy short draft must floor to new 320px default');
  HandwritingPad.saveRecord({
    id: 'draft:test:legacy:tall',
    blanks: [{ height: 920, strokes: [{ tool: 'pen', width: 2.5, points: [[10, 10], [40, 20]] }] }]
  });
  const restoredTall = HandwritingPad.create({
    draftKey: 'test:legacy:tall',
    subject: 'math',
    questionType: 'open'
  });
  assert.equal(restoredTall.getState().height, 920, 'restored extended draft height must be preserved');
  console.log('  PASS: HandwritingPad 手写优先、S/M/L/XL 智能空间规划/混排网格/全题型近底续高、重渲染草稿强刷与 H950P 快捷键联动');

  /* 4. HandwritingIME：800 字作文内置离线手写输入法 + 原地候选替换 + 换行分段 */
  const essayTa = env.document.createElement('textarea');
  env.viewEl.appendChild(essayTa);
  let afterInsertCount = 0;
  const ime = HandwritingIME.create({
    variant: 'essay',
    target: essayTa,
    onAfterInsert: () => { afterInsertCount++; }
  });
  env.viewEl.appendChild(ime.el);
  await HandwritingIME.ensureEngineStatus();
  assert.equal(HandwritingIME.getEngineState().available, true);

  ime._addStrokeForTest([[20, 20], [80, 20], [80, 80]]);
  await ime.commitNow();
  assert.equal(essayTa.value, '少年负壮气');
  assert.equal(afterInsertCount, 1);
  assert.equal(ime._getStateForTest().strokeCount, 0, 'pad must clear after commit');

  // 点击候选词原地替换刚上屏内容
  const altBtn = ime.el.querySelectorAll('.hw-ime-cand-btn').find(b => b.textContent === '少年复壮气');
  assert.ok(altBtn, 'must show recent commit alternatives for one-tap correction');
  altBtn.click();
  assert.equal(essayTa.value, '少年复壮气');

  // K4 (Alt+N) 换行分段
  env.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyN', key: 'n' });
  await new Promise(r => setTimeout(r, 20));
  assert.equal(essayTa.value, '少年复壮气\n');
  console.log('  PASS: HandwritingIME 离线识别上屏、原地候选替换与分段');

  /* 5. TabletMode：笔滑屏、笔下键切画笔、F9 查词超级态与设置页 10 键自检仪 */
  const quickAnnotLog = [];
  env.sandbox.Scratchpad = {
    canQuickAnnotate: () => true,
    startQuickAnnotStroke: () => { quickAnnotLog.push('start'); return true; },
    moveQuickAnnotStroke: () => { quickAnnotLog.push('move'); return true; },
    endQuickAnnotStroke: () => { quickAnnotLog.push('end'); return true; }
  };
  const lectureP = env.document.createElement('p');
  const choiceLabel = env.document.createElement('label');
  choiceLabel.className = 'answer-option';
  const choiceSpan = env.document.createElement('span');
  choiceLabel.appendChild(choiceSpan);
  env.viewEl.appendChild(lectureP);
  env.viewEl.appendChild(choiceLabel);

  // 默认启用笔滑屏时 body 挂有 tablet-pen-scroll-ready（防止 Windows Ink 抢占与闪烁）
  assert.equal(env.document.body.classList.contains('tablet-pen-scroll-ready'), true);

  // 笔直接划讲义 -> 滑屏，并验证防闪烁护盾与 0 body.classList 重算
  const y0 = env.getScrollY();
  env.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 11, clientX: 200, clientY: 400, target: lectureP });
  assert.equal(env.document.body.classList.contains('tablet-pen-touching'), false, 'pen scroll must NOT mutate body.classList with tablet-pen-touching');
  env.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 11, clientX: 200, clientY: 320, target: lectureP });
  const shieldEl = env.document.getElementById('tabletScrollShield');
  assert.ok(shieldEl && shieldEl.hidden === false, 'scroll shield must mount & show during active pen drag');
  assert.equal(env.document.body.classList.contains('tablet-pen-scrolling'), false, 'pen scroll must NOT mutate body.classList with tablet-pen-scrolling');
  assert.equal(TabletMode.isPenScrolling(), true, 'TabletMode.isPenScrolling() must be true during pen drag');
  env.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 11, clientX: 200, clientY: 320, target: lectureP });
  assert.equal(shieldEl.hidden, true, 'scroll shield must hide immediately on pointerup');
  assert.ok(env.getScrollY() > y0, 'pen drag on lecture must smoothly scroll page');

  // 方案 A 核心：讲义区轻按一下 F8（马上松开）-> 切入原题批注态，右手放松连画多笔；点选项自动穿透；ESC 优先退出
  quickAnnotLog.length = 0;
  env.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: -1, buttons: 0, clientX: 200, clientY: 300, target: lectureP });
  env.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  env.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(TabletMode.isQuickAnnotToggleActive(), true, 'tap F8 on prose must toggle quick-annotate ON');
  assert.equal(env.document.body.classList.contains('tablet-quick-annot-toggle'), true);
  const annotBadge = env.document.getElementById('tabletAnnotBadge');
  const annotBadgeTxt = annotBadge && annotBadge.querySelector('.tablet-annot-badge-text');
  assert.ok(annotBadge && annotBadge.hidden === false && annotBadgeTxt && annotBadgeTxt.textContent.trim().startsWith('批注') && annotBadgeTxt.textContent.trim().length <= 8, 'annot badge must stay ultra-compact');
  // 普通落笔由常驻批注层接收，侧键模块不再创建临时单笔。
  env.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 30, clientX: 210, clientY: 260, target: lectureP });
  assert.equal(TabletMode.isQuickAnnotActive(), false);
  assert.equal(env.document.body.classList.contains('tablet-quick-annotating'), false, 'per-stroke annotating must NOT mutate body.classList');
  env.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 30, clientX: 280, clientY: 290, target: lectureP });
  env.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 30, clientX: 280, clientY: 290, target: lectureP });
  assert.equal(TabletMode.isQuickAnnotActive(), false);
  assert.deepEqual(quickAnnotLog, []);
  assert.equal(TabletMode.isQuickAnnotToggleActive(), true, '抬笔后常驻画笔仍开启');
  // 批注态下点击正文非交互元素（如表格单元格）必须拦截 mousedown/selectstart/click，防止触发选字、点击或表格滚动
  let mdBlocked = false;
  let selBlocked = false;
  let clickBlocked = false;
  const mdEvt = { type: 'mousedown', button: 0, target: lectureP, preventDefault() { mdBlocked = true; } };
  const selEvt = { type: 'selectstart', target: lectureP, preventDefault() { selBlocked = true; } };
  const clkEvt = { type: 'click', target: lectureP, preventDefault() { clickBlocked = true; }, stopPropagation() {}, stopImmediatePropagation() {} };
  env.document.dispatchEvent(mdEvt);
  env.document.dispatchEvent(selEvt);
  env.document.dispatchEvent(clkEvt);
  assert.equal(mdBlocked, true, 'quick-annot toggle must block mousedown on prose/table');
  assert.equal(selBlocked, true, 'quick-annot toggle must block selectstart on prose/table');
  assert.equal(clickBlocked, true, 'quick-annot toggle must block stray click on prose/table');

  // 批注态下点击 A/B/C/D 选项 (label.answer-option) 必须自动穿透不触发画笔
  quickAnnotLog.length = 0;
  env.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 31, clientX: 220, clientY: 340, target: choiceSpan });
  env.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 31, clientX: 220, clientY: 340, target: choiceSpan });
  assert.deepEqual(quickAnnotLog, [], 'clicking answer option in quick-annotate toggle mode must passthrough');
  // 按 ESC 优先退出批注态回到滑屏
  env.document.dispatchEvent({ type: 'keydown', key: 'Escape', keyCode: 27 });
  assert.equal(TabletMode.isQuickAnnotToggleActive(), false, 'ESC must exit quick-annotate toggle cleanly');

  // 笔下侧键保留「右键」映射时：数位笔原地轻按(<4px)也切换批注态，按住拖动(>=4px)仍兼容单笔临时批注
  quickAnnotLog.length = 0;
  env.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 2, pointerId: 32, clientX: 200, clientY: 300, target: lectureP });
  env.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 32, clientX: 201, clientY: 301, target: lectureP });
  assert.equal(TabletMode.isQuickAnnotToggleActive(), true, 'pen secondary button tap must toggle quick-annotate ON');
  TabletMode.onPageRendered();
  assert.equal(TabletMode.isQuickAnnotToggleActive(), false, 'page navigation must reset quick-annotate toggle');

  // 笔侧键拖动只能切换一次画笔，不触发临时笔迹。
  quickAnnotLog.length = 0;
  env.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 2, pointerId: 12, clientX: 200, clientY: 300, target: lectureP });
  env.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 2, pointerId: 12, clientX: 260, clientY: 310, target: lectureP });
  assert.equal(TabletMode.isQuickAnnotActive(), false);
  env.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 12, clientX: 260, clientY: 310, target: lectureP });
  assert.equal(TabletMode.isQuickAnnotActive(), false);
  assert.deepEqual(quickAnnotLog, []);
  assert.equal(TabletMode.isQuickAnnotToggleActive(), true);

  // 驱动把笔侧键模拟为鼠标右键时仍然只切换一次。
  quickAnnotLog.length = 0;
  env.document.dispatchEvent({ type: 'pointerdown', pointerType: 'mouse', button: 2, buttons: 2, pointerId: 13, clientX: 100, clientY: 200, target: lectureP });
  env.document.dispatchEvent({ type: 'pointermove', pointerType: 'mouse', button: 0, buttons: 2, pointerId: 13, clientX: 130, clientY: 215, target: lectureP });
  env.document.dispatchEvent({ type: 'pointerup', pointerType: 'mouse', button: 2, buttons: 0, pointerId: 13, clientX: 130, clientY: 215, target: lectureP });
  assert.deepEqual(quickAnnotLog, []);
  assert.equal(TabletMode.isQuickAnnotToggleActive(), false);

  // 已废除 1500ms 跨流幽灵窗口：悬空杂散 mouse button=2 后落笔尖(新 pointerId)不再被劫持成误批注，而是正常滑屏
  quickAnnotLog.length = 0;
  const yBeforeCross = env.getScrollY();
  TabletMode.setQuickAnnotToggle(true, true);
  env.document.dispatchEvent({ type: 'pointerdown', pointerType: 'mouse', button: 2, buttons: 2, pointerId: 20, clientX: 140, clientY: 220, target: lectureP });
  env.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 21, clientX: 142, clientY: 320, target: lectureP });
  env.document.dispatchEvent({ type: 'pointerup', pointerType: 'mouse', button: 2, buttons: 0, pointerId: 20, clientX: 140, clientY: 220, target: lectureP });
  env.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 21, clientX: 142, clientY: 240, target: lectureP });
  env.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 21, clientX: 142, clientY: 240, target: lectureP });
  assert.deepEqual(quickAnnotLog, [], 'must NOT hijack subsequent pen scroll via stale cross-stream ghost window');
  assert.ok(env.getScrollY() > yBeforeCross, 'subsequent pen drag must scroll normally');

  // 笔尖接触期间侧键从 1 到 3 只能切一次。
  quickAnnotLog.length = 0;
  env.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 22, clientX: 200, clientY: 300, target: lectureP });
  env.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 3, pointerId: 22, clientX: 210, clientY: 305, target: lectureP });
  env.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 3, pointerId: 22, clientX: 250, clientY: 320, target: lectureP });
  env.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 22, clientX: 250, clientY: 320, target: lectureP });
  assert.deepEqual(quickAnnotLog, []);
  assert.equal(TabletMode.isQuickAnnotToggleActive(), true);

  // 答题框和讲义共用侧键状态。
  env.sandbox.App = { current: () => 'physicsStudy' };
  const erPadTa = env.document.createElement('textarea');
  env.viewEl.appendChild(erPadTa);
  const erPad = HandwritingPad.create({ draftKey: 'test:f8:erase', subject: 'physics', questionType: 'open', textControl: erPadTa });
  env.viewEl.appendChild(erPad.el);
  assert.equal(erPad.getState().tool, 'pen', '新答题框沿用笔侧键切回的钢笔');
  erPad.setTool('pen');
  erPad._addStrokeForTest({ tool: 'pen', width: 2.5, points: [[30, 30], [90, 30]] });
  const erCv = erPad.el.querySelector('canvas');
  // 画笔重复按下键回到滑动，再按进入画笔。
  env.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: -1, buttons: 0, clientX: 60, clientY: 130, target: erCv });
  env.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  env.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(erPad.getState().tool, 'scroll', '下键再次按下时退出画笔');
  env.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  env.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(erPad.getState().tool, 'pen', 'second short tap F8 over canvas must toggle back to pen');
  // 先退出再长按，操作系统连发按键不能导致二次切换。
  env.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  env.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  env.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  env.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8', repeat: true });
  assert.equal(erPad.getState().tool, 'pen');
  env.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 24, clientX: 60, clientY: 130, target: erCv });
  erCv.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 24, clientX: 60, clientY: 130, target: erCv });
  erCv.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 24, clientX: 60, clientY: 130, target: erCv });
  assert.equal(erPad.getState().strokeCount, 2, '长按下键落笔只能写，不能擦');
  assert.equal(erPad.el.classList.contains('is-active'), true, 'active handwriting pad must expose .is-active highlight');
  env.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(erPad.getState().tool, 'pen', '松开下键后继续使用画笔');
  env.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  env.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });

  // K5 (F9) 按住进入查词/划词选字态，松开恢复；并验证笔划选字引擎（按住 F9 拖动 & 单手长按停顿拖动）+ .study-selection-menu 防穿透
  let penSelBase = null;
  let penSelExtent = null;
  let assistRefreshCount = 0;
  const selTextNode = { nodeType: 3, isConnected: true, textContent: 'Newton second law F=ma' };
  env.document.caretRangeFromPoint = (x, _y) => ({ startContainer: selTextNode, startOffset: Math.max(0, Math.min(20, Math.round((x - 100) / 10))) });
  env.sandbox.getSelection = () => ({
    setBaseAndExtent: (bn, bo, en, eo) => { penSelBase = { n: bn, o: bo }; penSelExtent = { n: en, o: eo }; },
    removeAllRanges: () => { penSelBase = null; penSelExtent = null; }
  });
  env.sandbox.StudyAssist = {
    refreshSelection: () => { assistRefreshCount++; }
  };

  env.document.dispatchEvent({ type: 'keydown', code: 'F9', key: 'F9' });
  assert.equal(TabletMode.isLookupHoldActive(), true);
  assert.equal(env.document.body.classList.contains('tablet-pen-scroll-ready'), false);
  // 按住 F9 用笔在讲义上拖动选字 -> 拉出 Selection 并在抬笔时唤起 StudyAssist
  env.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 41, clientX: 120, clientY: 220, target: lectureP });
  env.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 41, clientX: 240, clientY: 220, target: lectureP });
  assert.equal(TabletMode.isPenSelecting(), true, 'dragging pen while holding F9 must activate pen text selection');
  assert.ok(penSelBase && penSelExtent && penSelExtent.o > penSelBase.o, 'pen drag must update Selection range');
  env.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 41, clientX: 240, clientY: 220, target: lectureP });
  assert.equal(TabletMode.isPenSelecting(), false);
  assert.equal(assistRefreshCount, 1, 'pen lift after F9 drag-select must notify StudyAssist');
  env.document.dispatchEvent({ type: 'keyup', code: 'F9', key: 'F9' });
  assert.equal(TabletMode.isLookupHoldActive(), false);
  assert.equal(env.document.body.classList.contains('tablet-pen-scroll-ready'), true);
  assert.ok(penSelExtent && penSelExtent.o > 0, 'releasing F9 must keep existing selection so pen can tap Ask AI');

  // 已彻底废除 350ms 原地停顿静默转选字劫持：正文停顿再拖动应正常滑屏而非被劫持为选字
  penSelBase = null; penSelExtent = null;
  const yBeforeRest = env.getScrollY();
  env.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 42, clientX: 130, clientY: 300, target: lectureP });
  await new Promise(r => setTimeout(r, 390));
  assert.equal(TabletMode.isPenSelecting(), false, '350ms pause on prose must NEVER hijack into text selection');
  env.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 42, clientX: 130, clientY: 220, target: lectureP });
  env.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 42, clientX: 130, clientY: 220, target: lectureP });
  assert.equal(TabletMode.isPenSelecting(), false);
  assert.equal(assistRefreshCount, 1, 'normal pen drag after 390ms pause must NOT trigger StudyAssist selection');
  assert.ok(env.getScrollY() > yBeforeRest, 'pen drag after 390ms pause must still scroll normally');

  // 点击 .study-selection-menu 内的「问 AI」按钮不得触发笔滑屏或批注
  const selMenu = env.document.createElement('div');
  selMenu.className = 'study-selection-menu';
  const selAskBtn = env.document.createElement('button');
  selMenu.appendChild(selAskBtn);
  env.document.body.appendChild(selMenu);
  env.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 43, clientX: 160, clientY: 200, target: selAskBtn });
  env.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 43, clientX: 160, clientY: 140, target: selAskBtn });
  assert.equal(TabletMode.isPenScrolling(), false, '.study-selection-menu must be excluded from pen scroll');
  env.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 43, clientX: 160, clientY: 140, target: selAskBtn });
  env.sandbox.StudyAssist = undefined;
  delete env.document.caretRangeFromPoint;

  // 设置页 H950P 10 键自检仪（兼容 F8 / 右键，并实时回显底层信号）
  const sec = TabletMode.renderSettingsSection();
  env.viewEl.appendChild(sec);
  assert.equal(sec.id, 'set-sec-tablet');
  const startTestBtn = sec.querySelectorAll('button').find(b => b.textContent.includes('开始检测按键'));
  assert.ok(startTestBtn);
  startTestBtn.click();
  env.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyD', key: 'd' });
  env.document.dispatchEvent({ type: 'keydown', ctrlKey: true, code: 'KeyZ', key: 'z' });
  env.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  env.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyS', key: 's' });
  env.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'Enter', key: 'Enter' });
  env.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  assert.equal(sec.querySelector('[data-tablet-key="K1"]').classList.contains('is-passed'), true);
  assert.equal(sec.querySelector('[data-tablet-key="K6"]').classList.contains('is-passed'), true);
  assert.equal(sec.querySelector('[data-tablet-key="PEN_HIGH"]').classList.contains('is-passed'), true);
  assert.equal(sec.querySelector('[data-tablet-key="K8"]').classList.contains('is-passed'), true);
  assert.equal(sec.querySelector('[data-tablet-key="K7"]').classList.contains('is-passed'), true);
  assert.equal(sec.querySelector('[data-tablet-key="PEN_LOW"]').classList.contains('is-passed'), true);
  const sigEl = sec.querySelector('.tablet-tester-signal');
  assert.ok(sigEl && sigEl.textContent.includes('F8'), 'tester must display live raw signal');
  env.document.dispatchEvent({ type: 'keydown', key: 'Escape', keyCode: 27 });
  console.log('  PASS: TabletMode 自适应笔交互、F9 超级键与 H950P 实时自检仪');

  /* 6. 真实 Scratchpad + TabletMode 联调集成回归（彻底防状态机卡死与顶部标签遮挡） */
  const intEnv = createDomSandbox();
  intEnv.sandbox.App = { current: () => 'physicsStudy' };
  intEnv.sandbox.StudySupport = { current: () => ({ key: 'phy:L1', subject: 'physics', title: '受力分析' }) };
  intEnv.sandbox.Subjects = { registry: { physics: { name: '物理' } } };
  intEnv.loadJs('js/ui/page-lifecycle.js');
  intEnv.loadJs('js/ui/ink-session.js');
  intEnv.loadJs('js/ui/ink-engine.js');
  intEnv.loadJs('js/ui/handwriting-pad-dual.js');
  intEnv.loadJs('js/ui/handwriting-pad.js');
  intEnv.loadJs('js/ui/scratchpad-render.js');
  intEnv.loadJs('js/ui/scratchpad-anchors.js');
  intEnv.loadJs('js/ui/page-annotator.js');
  intEnv.loadJs('js/ui/scratchpad.js');
  intEnv.loadJs('js/ui/tablet-mode.js');
  const IntScratch = intEnv.sandbox.Scratchpad;
  const IntTablet = intEnv.sandbox.TabletMode;
  const IntHw = intEnv.sandbox.HandwritingPad;
  IntScratch.onPageRendered();

  const intP = intEnv.document.createElement('p');
  intEnv.viewEl.appendChild(intP);
  const intTa = intEnv.document.createElement('textarea');
  intEnv.viewEl.appendChild(intTa);
  const intPad = IntHw.create({ draftKey: 'int:phy:Q1', subject: 'physics', questionType: 'open', textControl: intTa });
  intEnv.viewEl.appendChild(intPad.el);
  intPad._addStrokeForTest({ tool: 'pen', width: 2.5, points: [[15, 15], [50, 20]] });

  // 场景 A：刚写过题内手写框 -> 按笔下键(F8)进批注 -> 画一笔(pointermove 命中真实 #scratchpadAnnotCanvas)
  //       -> 按 K3(Alt+T) 切笔形 -> 顶部微胶囊原地显示「批注 · 荧光/直线/箭头」且不叠出遮挡的 scratchpadHint
  //       -> 再按笔下键(F8) 必须立刻退回滑屏且能正常滑屏！
  intEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: -1, buttons: 0, clientX: 200, clientY: 220, target: intP });
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(IntTablet.isQuickAnnotToggleActive(), true);
  const intBadge = intEnv.document.getElementById('tabletAnnotBadge');
  assert.ok(intBadge && !intBadge.hidden);
  assert.equal(intBadge.querySelector('.tablet-annot-badge-text').textContent, '批注');

  // 落笔起画：统一由真实 #scratchpadAnnotCanvas 接收指针事件（is-drawing 已激活）
  const realAnnotCv = intEnv.document.getElementById('scratchpadAnnotCanvas');
  assert.ok(realAnnotCv && !realAnnotCv.hidden && realAnnotCv.classList.contains('is-drawing'), 'real annot canvas must exist and be drawing-ready');
  realAnnotCv.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 71, clientX: 220, clientY: 240, target: realAnnotCv });
  realAnnotCv.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 71, clientX: 300, clientY: 260, target: realAnnotCv });
  realAnnotCv.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 71, clientX: 300, clientY: 260, target: realAnnotCv });
  assert.equal(IntScratch.getState().annotStrokeCount, 1);

  // 按 K3(Alt+T) 切换荧光笔/直线/箭头：优先切批注工具(不抢旧 HandwritingPad)，原地更新顶部胶囊，不弹重叠 hint
  intEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyT', key: 't' });
  assert.equal(IntScratch.getState().tool, 'highlighter');
  assert.equal(intPad.getState().tool, 'pen', 'K3 in quick-annotate must not hijack old HandwritingPad');
  assert.equal(intBadge.querySelector('.tablet-annot-badge-text').textContent, '批注 · 荧光');
  const spHintEl = intEnv.document.getElementById('scratchpadHint');
  assert.ok(!spHintEl || spHintEl.hidden, 'must not show overlapping scratchpadHint behind tabletAnnotBadge');
  intEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyT', key: 't' });
  assert.equal(intBadge.querySelector('.tablet-annot-badge-text').textContent, '批注 · 直线');
  intEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyT', key: 't' });
  assert.equal(intBadge.querySelector('.tablet-annot-badge-text').textContent, '批注 · 箭头');

  // 关键防卡死断言：在刚命中过 realAnnotCv 且切完笔形后，立刻按笔下键(F8) 必须丝滑退回滑屏！
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(IntTablet.isQuickAnnotToggleActive(), false, 'F8 after drawing & switching tool must cleanly exit annotation');
  assert.equal(IntScratch.getState().annotMode, 'off', 'annotMode must return to off');
  assert.equal(IntScratch.getState().quickAnnotEraserMode, false, 'must never get trapped in quickAnnotEraserMode');
  const yInt0 = intEnv.getScrollY();
  intEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 72, clientX: 200, clientY: 400, target: intP });
  intEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 72, clientX: 200, clientY: 310, target: intP });
  intEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 72, clientX: 200, clientY: 310, target: intP });
  assert.ok(intEnv.getScrollY() > yInt0, 'pen scroll must work immediately after exiting annotation');

  // 场景 B：按 F8 进批注 -> 按 Alt+Shift+A 开完整批注条 -> 完整批注条下同样遵循「同键两次回鼠标、异键直切」
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(IntTablet.isQuickAnnotToggleActive(), true);
  intEnv.document.dispatchEvent({ type: 'keydown', altKey: true, shiftKey: true, code: 'KeyA', key: 'A' });
  assert.equal(IntTablet.isQuickAnnotToggleActive(), false, 'Alt+Shift+A must close lightweight badge');
  assert.equal(IntScratch.getState().annotBarOpen, true);
  assert.equal(IntScratch.getState().annotMode, 'draw');
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(IntScratch.getState().annotMode, 'passthrough', 'F8 under annot bar must toggle to passthrough scroll');
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(IntScratch.getState().annotMode, 'draw', 'second F8 under annot bar must toggle back to draw');
  // 完整批注条内：画笔 -> 上侧键(F7) 切批注橡皮(navMode='annot-eraser' 且不污染全局 brush.tool) -> 再按一次上侧键(F7) 返回鼠标(passthrough)
  const IntInk = intEnv.sandbox.InkSession;
  const brushBeforeF7 = IntScratch.getState().tool;
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
  assert.equal(IntScratch.getState().annotMode, 'draw');
  assert.equal(IntInk.getNavMode(), 'annot-eraser', 'F7 in annot bar must switch navMode to annot-eraser');
  assert.equal(IntScratch.getState().tool, brushBeforeF7, 'prose F7 must NOT pollute global brush.tool');
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
  assert.equal(IntScratch.getState().annotMode, 'passthrough', 'second F7 in annot bar must return to mouse (passthrough)');
  assert.equal(IntInk.getNavMode(), 'scroll');
  assert.equal(IntScratch.getState().tool, brushBeforeF7, 'returning to mouse from eraser must keep brush.tool untouched');
  // 完整批注条内：鼠标(passthrough) -> 上侧键(F7) 进橡皮 -> 下侧键(F8) 直切画笔 -> 再按 F8 回鼠标
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
  assert.equal(IntScratch.getState().annotMode, 'draw');
  assert.equal(IntInk.getNavMode(), 'annot-eraser');
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(IntScratch.getState().annotMode, 'draw', 'F8 from eraser in annot bar must switch directly to pen');
  assert.equal(IntInk.getNavMode(), 'annot-pen');
  intEnv.document.dispatchEvent({ type: 'keydown', altKey: true, shiftKey: true, code: 'KeyA', key: 'A' });
  assert.equal(IntScratch.getState().annotBarOpen, false);

  // 场景 C：轻按批注态三态直切（同键两次回鼠标，且严格正交绝不污染 brush.tool）：
  // 1) 鼠标 -> 下侧(F8)进笔 -> 上侧(Alt+E)切橡皮 -> 长按 F7 清空原题批注 + K6 撤回 -> 再按一次上侧(F7)必须返回鼠标（不再返回笔！）
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  intEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyE', key: 'e' });
  intEnv.document.dispatchEvent({ type: 'keyup', altKey: false, code: 'KeyE', key: 'e' });
  assert.equal(IntInk.getNavMode(), 'annot-eraser');
  assert.equal(IntScratch.getState().tool, brushBeforeF7, 'annot-eraser navMode must stay orthogonal to brush.tool');
  assert.equal(intBadge.querySelector('.tablet-annot-badge-text').textContent, '批注 · 橡皮');
  assert.equal(IntScratch.getState().annotStrokeCount, 1);
  // 长按笔上侧键 F7 清空原题批注 -> 按 K6 (Ctrl+Z) 恢复
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  await new Promise(r => setTimeout(r, 640));
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
  assert.equal(IntScratch.getState().annotStrokeCount, 0, 'long press F7 in quick-annot must clear page annotations');
  intEnv.document.dispatchEvent({ type: 'keydown', ctrlKey: true, code: 'KeyZ', key: 'z' });
  assert.equal(IntScratch.getState().annotStrokeCount, 1, 'K6 Ctrl+Z must undo cleared page annotations');
  // 核心规则验证：先下侧(F8) -> 再上侧(Alt+E) -> 再按一次上侧(F7) = 返回鼠标！
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
  assert.equal(IntTablet.isQuickAnnotToggleActive(), false, 'second upper-key press (F8 -> F7 -> F7) must return to mouse, NOT pen');
  assert.equal(IntInk.getNavMode(), 'scroll');
  assert.equal(IntScratch.getState().annotMode, 'off');
  assert.equal(IntScratch.getState().tool, brushBeforeF7, 'returning to mouse via upper-key must preserve brush.tool');

  // 2) 鼠标 -> 下侧(F8)进笔 -> 上侧(F7)切橡皮 -> 下侧(F8)直切回画笔 -> 再按下侧(F8)返回鼠标
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
  assert.equal(IntTablet.isQuickAnnotToggleActive(), true);
  assert.equal(IntInk.getNavMode(), 'annot-eraser');
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(IntTablet.isQuickAnnotToggleActive(), true, 'lower key from eraser must switch directly to pen');
  assert.equal(IntInk.getNavMode(), 'annot-pen');
  assert.notEqual(intBadge.querySelector('.tablet-annot-badge-text').textContent, '批注 · 橡皮');
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(IntTablet.isQuickAnnotToggleActive(), false, 'second lower key must return to mouse');

  // 3) 鼠标 -> 直接按上侧(F7)进批注橡皮 -> 笔右键轻点直切回画笔 -> 再按上侧(F7)切橡皮 -> 再按上侧(F7)回鼠标
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
  assert.equal(IntTablet.isQuickAnnotToggleActive(), true, 'F7 from mouse with strokes must enter lightweight eraser');
  assert.equal(IntInk.getNavMode(), 'annot-eraser');
  intEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 2, pointerId: 76, clientX: 200, clientY: 220, target: intP });
  intEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 76, clientX: 201, clientY: 221, target: intP });
  assert.equal(IntTablet.isQuickAnnotToggleActive(), true, 'pen right-click tap from eraser must switch directly to pen');
  assert.equal(IntInk.getNavMode(), 'annot-pen');
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
  assert.equal(IntInk.getNavMode(), 'annot-eraser');
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
  assert.equal(IntTablet.isQuickAnnotToggleActive(), false, 'pressing F7 twice must always return to mouse');
  assert.equal(IntInk.getNavMode(), 'scroll');
  assert.equal(IntScratch.getState().tool, brushBeforeF7);

  // 场景 C2：笔尾物理橡皮端 (button=5, buttons=32) 在讲义区直接擦除原题批注，擦完不切入批注锁且保持画笔
  assert.equal(IntScratch.getState().annotStrokeCount, 1);
  intEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 5, buttons: 32, pointerId: 79, clientX: 250, clientY: 220, target: intP });
  intEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 32, pointerId: 79, clientX: 270, clientY: 280, target: realAnnotCv });
  intEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 5, buttons: 0, pointerId: 79, clientX: 270, clientY: 280, target: realAnnotCv });
  assert.equal(IntScratch.getState().annotStrokeCount, 0, 'hardware pen tail eraser must directly erase page annotation');
  assert.equal(IntTablet.isQuickAnnotToggleActive(), false, 'hardware eraser must not accidentally toggle quick-annot');
  assert.notEqual(IntScratch.getState().tool, 'eraser', 'hardware eraser must not overwrite active pen tool');
  // 撤销恢复以便后续断言
  intEnv.document.dispatchEvent({ type: 'keydown', ctrlKey: true, code: 'KeyZ', key: 'z' });
  assert.equal(IntScratch.getState().annotStrokeCount, 1);

  // 场景 D：K4 (Alt+N) 一键进出「聚焦读」+ 笔上键(F7 短按)上一步 / 笔下键(F8 或笔右键)下一步 + 悬停手写框时 K4 仍保持加长
  let frActive = false;
  let frInView = true;
  let frStep = 0;
  intEnv.sandbox.LessonFocusReader = {
    isAvailable: () => true,
    isActive: () => frActive,
    isInViewport: () => frInView,
    toggle: () => { frActive = !frActive; return frActive; },
    step: (d) => { frStep = Math.max(0, Math.min(4, frStep + (d > 0 ? 1 : -1))); return { index: frStep, total: 5 }; }
  };
  intEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: -1, buttons: 0, clientX: 200, clientY: 220, target: intP });
  // K4 进入聚焦读
  intEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyN', key: 'n' });
  assert.equal(frActive, true, 'K4 Alt+N on lecture must turn focus reading ON');
  // 聚焦读按住 F8 前进一步，禁止连发或临时出墨。
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  assert.equal(frStep, 1, '聚焦读下键前进一步');
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8', repeat: true });
  intEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 76, clientX: 200, clientY: 220, target: intP });
  intEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: -1, buttons: 1, pointerId: 76, clientX: 280, clientY: 220, target: realAnnotCv });
  intEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 76, clientX: 280, clientY: 220, target: realAnnotCv });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(frStep, 1, '按住不连翻');
  assert.equal(IntScratch.getState().annotStrokeCount, 1, '聚焦读中按住下键不能画出临时笔迹');
  intEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: -1, buttons: 0, clientX: 200, clientY: 220, target: intP });
  assert.equal(frStep, 1, 'F8 during focus reading must step DOWN');
  assert.equal(IntTablet.isQuickAnnotToggleActive(), false, 'F8 step DOWN must not toggle annotation ON');
  intEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 2, pointerId: 75, clientX: 200, clientY: 220, target: intP });
  intEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 75, clientX: 200, clientY: 221, target: intP });
  assert.equal(frStep, 2, 'pen secondary tap during focus reading must step DOWN');
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
  assert.equal(frStep, 1, 'short tap F7 (pen upper key) during focus reading must step UP');
  // 悬停题内手写框时，K4 仍执行加长答题纸，不误退聚焦读
  const hPadBefore = intPad.getState().height;
  const intPadCv = intPad.el.querySelector('canvas');
  intEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: -1, buttons: 0, clientX: 60, clientY: 130, target: intPadCv });
  intEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyN', key: 'n' });
  assert.ok(intPad.getState().height > hPadBefore, 'K4 while hovering HandwritingPad must still extend pad height');
  assert.equal(frActive, true, 'K4 in HandwritingPad must not accidentally exit focus reading');
  // 回到讲义区按 K4 退出聚焦读后，笔下键立刻恢复切批注功能
  intEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: -1, buttons: 0, clientX: 200, clientY: 220, target: intP });
  intEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyN', key: 'n' });
  assert.equal(frActive, false, 'second K4 Alt+N on lecture must exit focus reading');
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(IntTablet.isQuickAnnotToggleActive(), true, 'after exiting focus reading, F8 must resume toggling annotation');
  intEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  intEnv.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  console.log('  PASS: 真实 Scratchpad + TabletMode 全链路联调（零卡死、零顶部胶囊遮挡、聚焦读 K4/笔上下键联动）');

  /* 6b. 零键盘闭环联调：问 AI 自动提交文字/疑惑/手绘笔记 + 面板内置紧凑手写板 + K7 (Alt+Enter) 全链路发送 */
  const askStoreState = {
    schema: 4,
    ui: {
      studySubject: 'physics',
      physicsLesson: 'PHY-MECH-0001',
      focusNotes: {
        text: '为什么斜面摩擦力有时候向上有时候向下？',
        items: [{ id: 'n1', text: '再核对静摩擦临界条件', done: false }]
      }
    },
    studySupport: { version: 1, courses: {}, questionChats: {}, mistakeAttributions: {} }
  };
  let aiPromptsLog = [];
  intEnv.sandbox.Store = {
    get: () => askStoreState,
    save: () => ({ ok: true }),
    flush: async () => ({ ok: true, pending: false }),
    saveStatus: () => ({ error: '' }),
    subscribe: () => {},
    transaction: fn => fn(),
    uid: p => `${p}_k7_${Date.now()}`
  };
  intEnv.sandbox.SubjectLearning = {
    get: () => ({
      lesson: id => ({ id, title: '受力分析' }),
      next: () => ({ id: 'PHY-MECH-0001' }),
      context: () => ({ round: 1, teaching: { stage: 'concepts', example: 0 } }),
      state: () => ({ contexts: { 'PHY-MECH-0001': { round: 1, teaching: { stage: 'concepts', example: 0 } } } })
    })
  };
  intEnv.sandbox.AI = {
    available: () => true,
    state: () => ({ status: { configured: true, capabilities: { image_input: true } } }),
    config: () => ({ maxTokens: 4000, temperature: 0.2, timeoutMs: 30000 }),
    handwritingStatus: async () => ({ ok: true, data: { available: true, recognizer: 'Mock Microsoft Ink' } }),
    recognizeOfflineInk: async () => ({ ok: true, data: { text: '这个摩擦力方向怎么判断', candidates: ['这个摩擦力方向怎么判断'] } }),
    generate: async prompt => {
      aiPromptsLog.push(prompt);
      return { ok: true, content: '先假设斜面光滑，看物体相对斜面的运动趋势。' };
    },
    explainError: e => (e && e.message) || 'err'
  };
  intEnv.sandbox.DesktopWindow = {
    isDesktop: () => true,
    captureViewportRect: async rect => ({ ok: true, dataUrl: SAMPLE_PNG, width: rect.width, height: rect.height })
  };
  intEnv.sandbox.addEventListener = () => {};
  intEnv.sandbox.removeEventListener = () => {};
  intEnv.loadJs('js/core/study_support.js');
  intEnv.loadJs('js/ui/handwriting-ime.js');
  intEnv.loadJs('js/ui/study-assist.js');
  const IntAssist = intEnv.sandbox.StudyAssist;
  const IntImeMod = intEnv.sandbox.HandwritingIME;
  const IntSupport = intEnv.sandbox.StudySupport;
  await IntImeMod.ensureEngineStatus();

  const readingSec = intEnv.document.createElement('section');
  readingSec.className = 'science-reading';
  readingSec.textContent = '斜面上物体的静摩擦力方向与相对运动趋势方向相反。';
  intEnv.viewEl.appendChild(readingSec);
  const phyC = IntSupport.current();
  IntSupport.addDoubt(phyC, { kind: 'region', text: '静摩擦力方向', note: '笔记上标了问号：斜面倾角变大怎么变？' });

  // 按 K2 (Alt+A) 一键打开问 AI（且绝不误开原题批注条），再按 K2 一键关闭
  assert.equal(IntAssist.isOpen(), false);
  intEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyA', key: 'a' });
  await new Promise(r => setTimeout(r, 30));
  assert.equal(IntAssist.isOpen(), true, 'K2 (Alt+A) must open StudyAssist panel');
  assert.equal(IntScratch.getState().annotBarOpen, false, 'K2 (Alt+A) must NOT open Scratchpad annot bar');
  intEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyA', key: 'a' });
  assert.equal(IntAssist.isOpen(), false, 'second K2 (Alt+A) must close StudyAssist panel');

  // 打开问 AI：自动附带本页手绘笔记截图 + 展示极简笔记胶囊 + 挂载多行连续手写板（不提前 0.9s 清屏、支持自动续高与宽写）
  IntAssist.open({
    key: IntAssist.identity(),
    node: readingSec,
    text: '静摩擦力方向与相对运动趋势方向相反',
    adjacent: readingSec.textContent,
    course: '受力分析',
    formula: null
  }, 'ask');
  await new Promise(r => setTimeout(r, 30));
  assert.equal(IntAssist.isOpen(), true);
  const askPanel = intEnv.document.querySelector('.study-assist-panel');
  assert.ok(askPanel && askPanel.querySelector('.study-assist-notes-bar'), 'StudyAssist must render compact student notes toggle');
  assert.ok(askPanel.querySelector('.hw-ime-root.is-compact.is-minimal'), 'StudyAssist must embed minimal multi-line HandwritingIME');
  assert.ok(askPanel.querySelector('.study-assist-attach'), 'StudyAssist must auto-attach page handwritten notes screenshot when vision enabled');
  assert.equal(askPanel.textContent.includes('K7'), false, 'Ask AI panel must stay clean without K7 shortcut clutter');

  // 验证多行手写板：默认不自动 0.9s 清屏、写到底行自动续高、支持宽写挂载到 body 且 ESC 优先收窄
  const askImeInst = IntImeMod.getActive();
  assert.ok(askImeInst && askImeInst.variant === 'compact');
  assert.equal(askImeInst._getStateForTest().pauseMs, 0, 'Ask AI handwriting pad must not auto-wipe mid-sentence');
  assert.equal(askImeInst._getStateForTest().canvasH, 198, 'Ask AI handwriting pad must start with spacious 3-row canvas');
  askImeInst._addStrokeForTest([[20, 175], [80, 180]]);
  assert.ok(askImeInst._getStateForTest().canvasH > 198, 'writing near bottom row must auto-grow canvas height');
  askImeInst.setWide(true);
  assert.equal(askImeInst.isWide(), true);
  assert.equal(askImeInst.el.parentNode, intEnv.document.body, 'wide handwriting pad must portal to document.body to avoid panel clipping');
  intEnv.document.dispatchEvent({ type: 'keydown', key: 'Escape', keyCode: 27 });
  assert.equal(askImeInst.isWide(), false, 'first ESC must collapse wide pad without closing StudyAssist');
  assert.equal(IntAssist.isOpen(), true);

  // 直接按 K7 (Alt+Enter) -> 自动识别上屏并立刻发给 AI（含便签+疑惑+手绘笔记附图！）
  intEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'Enter', key: 'Enter' });
  await new Promise(r => setTimeout(r, 50));
  assert.equal(aiPromptsLog.length, 1, 'K7 in StudyAssist must commit handwriting and send to AI immediately');
  const sentContext = String(aiPromptsLog[0][1].content || '');
  assert.ok(sentContext.includes('学生本课笔记与便签'), 'prompt must include student notes header');
  assert.ok(sentContext.includes('斜面摩擦力有时候向上有时候向下'), 'prompt must include focusNotes text');
  assert.ok(sentContext.includes('斜面倾角变大怎么变'), 'prompt must include course doubt notes');
  const lastUserMsg = aiPromptsLog[0][aiPromptsLog[0].length - 1];
  assert.ok(Array.isArray(lastUserMsg.content), 'prompt must include auto-captured page notes image');
  assert.equal(lastUserMsg.content[0].text, '这个摩擦力方向怎么判断', 'handwritten question must be committed and sent via K7');
  assert.equal(lastUserMsg.content[1].image_url.url, SAMPLE_PNG);
  IntAssist.close();

  // K7 优先命中 K1 框选疑惑确认气泡（即使 DoubtAnnotator.isActive() === true）
  let k1K7Triggered = 0;
  intEnv.sandbox.DoubtAnnotator = {
    isActive: () => true,
    isCapturePopoverOpen: () => true,
    triggerK7AskAi: () => { k1K7Triggered++; return true; }
  };
  intEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'Enter', key: 'Enter' });
  assert.equal(k1K7Triggered, 1, 'K7 while K1 capture popover is open must trigger 保存并问 AI');
  intEnv.sandbox.DoubtAnnotator = undefined;
  console.log('  PASS: 零键盘闭环联调（问 AI 自动提交便签/疑惑/手绘笔记 + 面板内嵌手写板 + K7 全链路发送）');

  /* 6c. 课程最后选择题（MCQ）K7 (Alt+Enter) 快速提交与多题/手写框优先级联调 */
  const mcqEnv = createDomSandbox();
  mcqEnv.loadJs('js/ui/page-lifecycle.js');
  mcqEnv.loadJs('js/ui/ink-session.js');
  mcqEnv.loadJs('js/ui/ink-engine.js');
  mcqEnv.loadJs('js/ui/handwriting-pad-dual.js');
  mcqEnv.loadJs('js/ui/handwriting-pad.js');
  mcqEnv.loadJs('js/ui/tablet-mode.js');
  const McqTablet = mcqEnv.sandbox.TabletMode;
  const McqHw = mcqEnv.sandbox.HandwritingPad;
  const mh = mcqEnv.sandbox.UI.h;

  function buildMcqSection(qid, initialCheckedOpt) {
    let submitHits = 0;
    const radios = {};
    const optLabels = ['A', 'B', 'C', 'D'].map(oid => {
      const radio = mh('input', {
        type: 'radio',
        name: 'mcq-' + qid,
        value: oid,
        checked: initialCheckedOpt === oid ? 'checked' : null
      });
      radios[oid] = radio;
      return mh('label.answer-option', [radio, mh('span', { text: oid + '. 选项 ' + oid })]);
    });
    const submitBtn = mh('button.btn.primary', {
      type: 'button',
      'data-k7-submit': 'mcq',
      text: '提交判分',
      onclick: () => {
        submitHits++;
        submitBtn.disabled = true;
      }
    });
    const sec = mh('section.physics-question', { 'data-question-id': qid }, [
      mh('div.option-list', optLabels),
      mh('div.btn-row', [submitBtn])
    ]);
    return {
      sec,
      radios,
      submitBtn,
      getHits: () => submitHits,
      pick(oid) {
        Object.keys(radios).forEach(k => { radios[k].checked = (k === oid); });
        radios[oid].focus();
        mcqEnv.document.dispatchEvent({ type: 'change', target: radios[oid] });
      }
    };
  }

  const q1 = buildMcqSection('Q-MCQ-1', '');
  const q2 = buildMcqSection('Q-MCQ-2', '');
  const q3 = buildMcqSection('Q-MCQ-3', '');
  mcqEnv.viewEl.appendChild(q1.sec);
  mcqEnv.viewEl.appendChild(q2.sec);
  mcqEnv.viewEl.appendChild(q3.sec);

  let mcqHwSubmits = 0;
  const mcqHwTa = mcqEnv.document.createElement('textarea');
  mcqEnv.viewEl.appendChild(mcqHwTa);
  const mcqHwPad = McqHw.create({
    draftKey: 'test:mcq:open',
    subject: 'physics',
    questionType: 'open',
    textControl: mcqHwTa,
    onSubmit: () => { mcqHwSubmits++; }
  });
  mcqEnv.viewEl.appendChild(mcqHwPad.el);

  // 1) 点选 Q1 选项 B -> 按 K7 -> 只提交 Q1，不误触下方空手写框或 Q2
  q1.pick('B');
  mcqEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'Enter', key: 'Enter' });
  assert.equal(q1.getHits(), 1, 'K7 after selecting Q1 MCQ option must submit Q1');
  assert.equal(q2.getHits(), 0);
  assert.equal(mcqHwSubmits, 0);

  // 2) 刚写过手写框 -> 再点选 Q2 选项 C -> 按 K7 -> 优先提交刚点选的 Q2 选择题
  mcqHwPad._addStrokeForTest({ tool: 'pen', width: 2.5, points: [[12, 12], [55, 25]] });
  q2.pick('C');
  mcqEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'Enter', key: 'Enter' });
  assert.equal(q2.getHits(), 1, 'K7 after switching from HandwritingPad to Q2 MCQ must submit Q2');
  assert.equal(mcqHwSubmits, 0);

  // 3) 点选 Q3 选项（radio 持有 activeElement）-> 再在手写框落笔 -> 按 K7 -> 提交手写框，不被陈旧 radio 焦点抢占
  q3.pick('A');
  mcqHwPad._addStrokeForTest({ tool: 'pen', width: 2.5, points: [[20, 30], [70, 40]] });
  mcqEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'Enter', key: 'Enter' });
  assert.equal(mcqHwSubmits, 1, 'K7 after drawing on HandwritingPad must submit HandwritingPad even if radio kept DOM focus');
  assert.equal(q3.getHits(), 0);

  // 4) 点选 Q3 后切到文本框打字（inEditable=true）-> 按 K7 -> 提交手写/打字答题框
  q3.pick('D');
  mcqHwTa.focus();
  mcqEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'Enter', key: 'Enter' });
  assert.equal(mcqHwSubmits, 2, 'K7 while typing in open question textarea must submit open question, not earlier MCQ');
  assert.equal(q3.getHits(), 0);
  mcqHwTa.blur();

  // 5) 重载恢复草稿场景（onPageRendered 清空交互态，Q3 已有预勾选草稿 D）-> 禁用手写框或空手写框时按 K7 自动命中视口内已选选择题
  McqTablet.onPageRendered();
  mcqHwPad.setDisabled(true);
  mcqEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'Enter', key: 'Enter' });
  assert.equal(q3.getHits(), 1, 'K7 must submit pre-checked draft MCQ in viewport even without fresh click');

  // 6) 未选任何选项的新选择题按 K7：绝不触发提交（防误弹保存报错），而是弹出轻量「请先选择选项」提示
  const q4 = buildMcqSection('Q-MCQ-4', '');
  mcqEnv.viewEl.appendChild(q4.sec);
  McqTablet.onPageRendered();
  mcqEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'Enter', key: 'Enter' });
  assert.equal(q4.getHits(), 0, 'K7 must not submit MCQ when no option is selected');
  const mcqHintEl = mcqEnv.document.getElementById('tabletModeHint');
  assert.ok(mcqHintEl && !mcqHintEl.hidden && mcqHintEl.textContent.includes('请先选择选项'), 'K7 on unchecked MCQ must show 请先选择选项 pill hint');
  console.log('  PASS: 课程最后选择题（MCQ）K7 快速提交、多题/手写框优先级与防空交守卫');

  /* 7. 静态契约：index.html 加载顺序 & CSS [hidden] 守卫 */
  const idxHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const mcqPage of ['js/ui/pages-physics.js', 'js/ui/pages-teaching.js', 'js/ui/pages-study-flow.js', 'js/ui/pages-topic-test.js']) {
    const src = fs.readFileSync(path.join(root, mcqPage), 'utf8');
    assert.ok(src.includes('data-k7-submit'), mcqPage + ' must expose data-k7-submit marker for MCQ K7 quick submit');
  }
  assert.ok(idxHtml.indexOf('css/handwriting-pad.css') > 0);
  assert.ok(idxHtml.indexOf('css/handwriting-ime.css') > 0);
  assert.ok(idxHtml.indexOf('css/tablet-mode.css') > 0);
  assert.ok(idxHtml.indexOf('js/ui/handwriting-pad.js') < idxHtml.indexOf('js/ui/pages-physics.js'));
  assert.ok(idxHtml.indexOf('js/ui/handwriting-ime.js') < idxHtml.indexOf('js/ui/pages-chinese-workbench.js'));
  assert.ok(idxHtml.indexOf('js/ui/scratchpad.js') < idxHtml.indexOf('js/ui/tablet-mode.js'));
  for (const cssFile of ['css/handwriting-pad.css', 'css/handwriting-ime.css', 'css/tablet-mode.css']) {
    const css = fs.readFileSync(path.join(root, cssFile), 'utf8');
    assert.match(css, /\[hidden\][\s\S]*display:\s*none\s*!important/);
  }
  // 性能防复发契约：剥离注释后严禁在全页正文/疑惑层上使用 * 通配符，禁止全屏批注画布挂 box-shadow 过渡
  const stripCssComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
  const tabletCss = stripCssComments(fs.readFileSync(path.join(root, 'css/tablet-mode.css'), 'utf8'));
  assert.doesNotMatch(tabletCss, /\.main\s+\*/, 'tablet-mode.css must not use .main * wildcard selector');
  const doubtCss = stripCssComments(fs.readFileSync(path.join(root, 'css/doubt-annotator.css'), 'utf8'));
  assert.doesNotMatch(doubtCss, /\.doubt-pins-layer\s+\*/, 'doubt-annotator.css must not use .doubt-pins-layer * wildcard selector');
  const spCss = stripCssComments(fs.readFileSync(path.join(root, 'css/scratchpad.css'), 'utf8'));
  assert.doesNotMatch(spCss, /\.scratchpad-annot-canvas\s*\{[^}]*transition\s*:/, 'scratchpad-annot-canvas must not animate box-shadow per stroke');
  const srCss = stripCssComments(fs.readFileSync(path.join(root, 'css/science-reading.css'), 'utf8'));
  assert.match(srCss, /\.unified-lesson-player\s*\{[^}]*max-width\s*:\s*1040px/, 'unified-lesson-player must widen to 1040px');
  assert.match(srCss, /\.has-split-question\s*\{[^}]*max-width\s*:\s*1380px/, 'has-split-question must widen to 1380px');
  assert.match(srCss, /focus-mode-active:not\(\.chinese-dual-active\)\s+\.view:has\(\.has-split-question\)\s*\{[^}]*max-width\s*:\s*1460px/, 'focus mode split container must widen to 1460px without overriding Chinese dual classroom');
  assert.match(srCss, /grid-template-columns\s*:\s*minmax\(300px\s*,\s*36%\)\s+minmax\(0\s*,\s*1fr\)/, 'split-compare columns must give ~2/3 width to right writing pane');
  const hwCss = stripCssComments(fs.readFileSync(path.join(root, 'css/handwriting-pad.css'), 'utf8'));
  assert.match(hwCss, /\.hw-pad-body\s*\{[^}]*padding\s*:\s*6px/, 'hw-pad-body padding must be compacted to 6px');
  const inkLayersCss = stripCssComments(fs.readFileSync(path.join(root, 'css/ink-layers.css'), 'utf8'));
  assert.match(inkLayersCss, /--z-ink-dual-desk\s*:\s*135/, 'ink-layers.css must anchor --z-ink-dual-desk at 135');
  assert.match(inkLayersCss, /--z-ink-annot-canvas-dual\s*:\s*150/, 'ink-layers.css must layer dual annot canvas (150) above dual desk (135)');
  assert.match(hwCss, /\.hw-dual-overlay\s*\{[^}]*z-index\s*:\s*var\(--z-ink-dual-desk\s*,\s*135\)/, 'hw-dual-overlay must use --z-ink-dual-desk (135) below dual annot canvas (150) and Scratchpad (178)');
  assert.match(hwCss, /\.hw-dual-overlay\[hidden\]\s*\{[^}]*display\s*:\s*none\s*!important/, 'hw-dual-overlay must guard [hidden]');
  console.log('  PASS: index.html 加载顺序、CSS [hidden]、手写空间放宽与防卡顿性能契约');

  /* 8. 大题双栏答题工作台（方案 2）与多图高清导出 / 无截断批改验证 */
  const dualEnv = createDomSandbox();
  dualEnv.loadJs('js/ui/dom.js');
  dualEnv.loadJs('js/ui/page-lifecycle.js');
  dualEnv.loadJs('js/ui/ink-session.js');
  dualEnv.loadJs('js/ui/ink-engine.js');
  dualEnv.loadJs('js/ui/handwriting-pad-dual.js');
  dualEnv.loadJs('js/ui/handwriting-pad.js');
  const DualHP = dualEnv.sandbox.HandwritingPad;
  const dualCard = dualEnv.document.createElement('div');
  dualCard.className = 'physics-question';
  const dualStemPane = dualEnv.document.createElement('div');
  dualStemPane.className = 'question-stem-pane';
  const dualHeadRow = dualEnv.document.createElement('div');
  dualHeadRow.className = 'question-head-row';
  const dualH3 = dualEnv.document.createElement('h3');
  dualH3.textContent = '第 3 题（解答题 · 满分 10 分）';
  const dualHeadActions = dualEnv.document.createElement('div');
  dualHeadActions.className = 'question-head-actions';
  const dualOriginPill = dualEnv.document.createElement('span');
  dualOriginPill.className = 'question-origin-pill';
  dualOriginPill.textContent = '全新重测题';
  const dualSplitBtn = dualEnv.document.createElement('button');
  dualSplitBtn.className = 'split-compare-toggle';
  dualSplitBtn.textContent = '左右对照';
  dualHeadActions.appendChild(dualOriginPill);
  dualHeadActions.appendChild(dualSplitBtn);
  dualHeadRow.appendChild(dualH3);
  dualHeadRow.appendChild(dualHeadActions);
  const dualStem = dualEnv.document.createElement('p');
  dualStem.className = 'course-prompt';
  dualStem.textContent = '已知集合 A，求（1）（2）（3）。';
  dualStemPane.appendChild(dualHeadRow);
  dualStemPane.appendChild(dualStem);
  dualCard.appendChild(dualStemPane);
  const dualWorkPane = dualEnv.document.createElement('div');
  dualWorkPane.className = 'question-work-pane';
  const dualTa = dualEnv.document.createElement('textarea');
  dualWorkPane.appendChild(dualTa);
  let dualSubmitCount = 0;
  const dualPad = DualHP.create({
    draftKey: 'test:dual:open',
    subject: 'math',
    questionType: 'open',
    subQuestionCount: 3,
    textControl: dualTa,
    onSubmit: () => { dualSubmitCount++; }
  });
  dualWorkPane.appendChild(dualPad.el);
  dualCard.appendChild(dualWorkPane);
  dualEnv.document.body.appendChild(dualCard);
  assert.equal(dualPad.getState().slotCount, 1, 'open pad starts lazily with 1 slot before opening dual desk');
  // 写入超宽笔迹（x=920 > 默认容器宽 640），切到双栏时绝不裁切右侧笔迹
  dualPad._addStrokeForTest({ tool: 'pen', width: 2.5, points: [[20, 20, 0.5], [920, 80, 0.5]] }, 0);
  assert.equal(dualPad.openDualDesk(), true, 'openDualDesk should open fullscreen dual-column overlay');
  assert.equal(dualPad.isDualDeskOpen(), true);
  assert.equal(dualPad.getState().slotCount, 2, 'opening dual desk lazily creates second answer column');
  const dualOverlayNode = dualEnv.document.body.querySelector('.hw-dual-overlay');
  assert.ok(dualOverlayNode, 'dual desk overlay must mount to body');
  const clonedStemEl = dualOverlayNode.querySelector('.hw-dual-stem');
  assert.ok(clonedStemEl && clonedStemEl.textContent.includes('已知集合 A'), 'dual desk must clone .question-stem-pane text cleanly');
  assert.ok(!clonedStemEl.textContent.includes('左右对照') && !clonedStemEl.textContent.includes('全新重测题'), 'dual desk stem must strip dead card action buttons and origin pills');
  const col1Cv = dualOverlayNode.querySelector('canvas');
  assert.equal(col1Cv.style.width, '944px', 'resizeSlotCanvas must expand canvas CSS width to preserve wide strokes without right-edge clipping');
  const lampCss = stripCssComments(fs.readFileSync(path.join(root, 'css/dark-lamp-paper.css'), 'utf8'));
  assert.match(lampCss, /\.hw-dual-overlay[\s\S]*#c5bcab/, 'dark-lamp-paper.css must theme .hw-dual-overlay with warm paper tokens');
  assert.match(lampCss, /\.hw-dual-stem[\s\S]*#ddd5c3/, 'dark-lamp-paper.css must theme .hw-dual-stem with warm paper surface');
  assert.match(lampCss, /\.hw-tool-btn\.is-active/, 'dark-lamp-paper.css must explicitly style .hw-tool-btn.is-active to preserve active highlight');
  assert.match(hwCss, /html\[data-theme="dark"\]\s+\.hw-tool-btn\.is-active/, 'handwriting-pad.css must explicitly style dark-theme .hw-tool-btn.is-active');
  dualPad._addStrokeForTest({ tool: 'pen', width: 2.5, points: [[30, 30, 0.5], [180, 90, 0.5]] }, 1);
  const dualSub = dualPad.exportSubmission();
  assert.ok(dualSub && dualSub.imageDataUrl.startsWith('data:image/'), 'dual submission exports combined preview image');
  assert.ok(Array.isArray(dualSub.images) && dualSub.images.length === 2, 'dual submission exports 2 ordered high-res column images');
  assert.equal(dualPad.closeDualDesk(), true, 'closeDualDesk cleanly closes overlay and restores inline columns');
  assert.equal(dualPad.isDualDeskOpen(), false);

  /* 8b. 双栏工作台 + TabletMode + Scratchpad 笔/橡皮擦切换全链路回归（含 F8/F7/Alt+E、防误开原题批注、草稿纸协作、工具栏防吞点击与中途切工具） */
  const dtEnv = createDomSandbox();
  dtEnv.sandbox.App = { current: () => 'physicsStudy' };
  dtEnv.sandbox.StudySupport = { current: () => ({ key: 'phy:L-dual', subject: 'physics', title: '电磁感应' }) };
  dtEnv.sandbox.Subjects = { registry: { physics: { name: '物理' } } };
  let dtFocusToggleHits = 0;
  dtEnv.sandbox.LessonFocusReader = {
    isAvailable: () => true,
    isActive: () => true,
    isInViewport: () => true,
    toggle: () => { dtFocusToggleHits++; return false; },
    step: () => { dtFocusToggleHits++; return { index: 0, total: 3 }; }
  };
  dtEnv.loadJs('js/ui/dom.js');
  dtEnv.loadJs('js/ui/page-lifecycle.js');
  dtEnv.loadJs('js/ui/ink-session.js');
  dtEnv.loadJs('js/ui/ink-engine.js');
  dtEnv.loadJs('js/ui/handwriting-pad-dual.js');
  dtEnv.loadJs('js/ui/handwriting-pad.js');
  dtEnv.loadJs('js/ui/scratchpad-render.js');
  dtEnv.loadJs('js/ui/scratchpad-anchors.js');
  dtEnv.loadJs('js/ui/page-annotator.js');
  dtEnv.loadJs('js/ui/scratchpad.js');
  dtEnv.loadJs('js/ui/tablet-mode.js');
  const DtHP = dtEnv.sandbox.HandwritingPad;
  const DtSP = dtEnv.sandbox.Scratchpad;
  const DtTM = dtEnv.sandbox.TabletMode;
  DtSP.onPageRendered();

  const dtCard = dtEnv.document.createElement('div');
  dtCard.className = 'physics-question';
  const dtStemP = dtEnv.document.createElement('p');
  dtStemP.textContent = '匀强磁场中导体棒运动分析。';
  dtCard.appendChild(dtStemP);
  const dtTa = dtEnv.document.createElement('textarea');
  dtCard.appendChild(dtTa);
  const dtPad = DtHP.create({ draftKey: 'test:dual:tablet', subject: 'physics', questionType: 'open', textControl: dtTa });
  dtCard.appendChild(dtPad.el);
  dtEnv.viewEl.appendChild(dtCard);

  // 打开双栏前先激活底层轻按原题批注态 -> 打开双栏绝不强杀批注态（可直接承接左栏题干批注）
  DtTM.setQuickAnnotToggle(true);
  assert.equal(DtTM.isQuickAnnotToggleActive(), true);
  assert.equal(dtPad.openDualDesk(), true);
  assert.equal(DtTM.isQuickAnnotToggleActive(), true, 'opening dual desk must preserve annotation state instead of force-killing it');
  DtTM.setQuickAnnotToggle(false);
  assert.equal(DtTM.isQuickAnnotToggleActive(), false);

  const dtOverlay = dtEnv.document.body.querySelector('.hw-dual-overlay');
  const dtCanvases = dtOverlay.querySelectorAll('canvas.hw-canvas');
  assert.equal(dtCanvases.length, 2, 'dual desk must render 2 canvases');
  const dtCol1Cv = dtCanvases[0];
  const dtCol2Cv = dtCanvases[1];
  const dtBar = dtOverlay.querySelector('.hw-dual-bar');
  const dtBarEraserBtn = dtBar && dtBar.querySelector('[data-hw-tool="eraser"]');
  const dtBarPenBtn = dtBar && dtBar.querySelector('[data-hw-tool="pen"]');
  const dtDualStem = dtOverlay.querySelector('.hw-dual-stem');
  assert.ok(dtBarEraserBtn && dtBarPenBtn && dtDualStem);

  // 双栏共享当前模式，不触发聚焦读。
  dtEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: -1, buttons: 0, clientX: 120, clientY: 220, target: dtCol1Cv });
  dtEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  dtEnv.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(dtPad.getState().tool, 'pen');
  assert.equal(DtTM.isQuickAnnotToggleActive(), true);
  assert.equal(dtBarPenBtn.classList.contains('is-active'), true);
  assert.equal(dtFocusToggleHits, 0, 'F8 in dual desk must NEVER trigger LessonFocusReader');

  // 同一状态在两栏中保持一致，按上键开关橡皮。
  dtEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: -1, buttons: 0, clientX: 600, clientY: 220, target: dtCol2Cv });
  dtEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  dtEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
  assert.equal(dtPad.getState().tool, 'eraser');
  assert.equal(dtBarEraserBtn.classList.contains('is-active'), true);
  assert.equal(dtCol1Cv.classList.contains('is-eraser'), true);
  assert.equal(dtCol2Cv.classList.contains('is-eraser'), true);
  dtEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyE', key: 'e' });
  dtEnv.document.dispatchEvent({ type: 'keyup', altKey: false, code: 'KeyE', key: 'e' });
  assert.equal(dtPad.getState().tool, 'scroll');
  dtBarPenBtn.click();
  assert.equal(dtPad.getState().tool, 'pen');

  // 已在画笔时长按下键，切到滑动且不会误擦。
  dtPad._addStrokeForTest({ tool: 'pen', width: 2.5, points: [[40, 40], [110, 40]] }, 1);
  assert.equal(dtPad.getState().strokeCount, 1);
  const col2Rect = dtCol2Cv.getBoundingClientRect();
  dtEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: -1, buttons: 0, clientX: col2Rect.left + 70, clientY: col2Rect.top + 40, target: dtCol2Cv });
  dtEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  assert.equal(dtPad.getState().tool, 'scroll');
  dtEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 91, clientX: col2Rect.left + 70, clientY: col2Rect.top + 40, target: dtCol2Cv });
  dtCol2Cv.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 91, clientX: col2Rect.left + 70, clientY: col2Rect.top + 40, target: dtCol2Cv });
  dtCol2Cv.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 91, clientX: col2Rect.left + 70, clientY: col2Rect.top + 40, target: dtCol2Cv });
  dtEnv.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(dtPad.getState().strokeCount, 1, '长按下键不会擦除已有笔迹');
  assert.equal(dtPad.getState().tool, 'scroll');

  // 草稿纸开着时笔的状态也同步到双栏。
  DtSP.open();
  const wbPanel = dtEnv.document.getElementById('scratchpadPanel');
  assert.ok(wbPanel && !wbPanel.hidden);
  dtEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: -1, buttons: 0, clientX: 900, clientY: 200, target: wbPanel });
  dtEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  dtEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
  assert.equal(DtSP.getState().navMode,'annot-eraser');
  assert.equal(dtPad.getState().tool, 'eraser', 'dual desk must share InkSession brush with scratchpad');
  DtSP.close();
  // 不移动笔（lastPointerTarget 仍停在已隐藏的 wbPanel 内），此时按 F8 必须立刻作用于双栏答题区（从橡皮切回钢笔）！
  dtEnv.document.dispatchEvent({ type: 'keydown', code: 'F8', key: 'F8' });
  dtEnv.document.dispatchEvent({ type: 'keyup', code: 'F8', key: 'F8' });
  assert.equal(dtPad.getState().tool, 'pen', 'after closing scratchpad, F8 must immediately control open dual desk');
  dtEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  dtEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
  assert.equal(dtPad.getState().tool, 'eraser');
  dtEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
  dtEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
  assert.equal(dtPad.getState().tool, 'scroll');

  // 5) 双栏内 K3 (Alt+T) 切笔形、K4 (Alt+N) 加长答题纸（绝不误触聚焦读）
  const hDualBefore = dtPad.getState().heights[1];
  dtEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyT', key: 't' });
  assert.equal(dtPad.getState().tool, 'line', 'K3 in dual desk must cycle tool to line');
  dtEnv.document.dispatchEvent({ type: 'keydown', altKey: true, code: 'KeyN', key: 'n' });
  assert.ok(dtPad.getState().heights[1] > hDualBefore, 'K4 in dual desk must extend active column height');
  assert.equal(dtFocusToggleHits, 0, 'K4 in dual desk must NEVER toggle underlying LessonFocusReader');

  // 6) K3 后画笔已开启，工具栏不触发滑屏，侧键在题干区先关闭、再开启同一支笔。
  assert.equal(DtTM.isQuickAnnotToggleActive(), true, 'K3 激活题干和答题框共用的画笔');
  dtEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 92, clientX: 80, clientY: 20, target: dtBarEraserBtn });
  dtEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 92, clientX: 80, clientY: 60, target: dtBarEraserBtn });
  assert.equal(DtTM.isPenScrolling(), false, 'pen tap on .hw-dual-bar must be excluded from pen scroll');
  dtEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 92, clientX: 80, clientY: 60, target: dtBarEraserBtn });
  dtEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 2, pointerId: 93, clientX: 120, clientY: 100, target: dtDualStem });
  dtEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 93, clientX: 120, clientY: 100, target: dtDualStem });
  assert.equal(DtTM.isQuickAnnotToggleActive(), false, '在双栏题干按下键退出已开启的画笔');
  assert.equal(dtPad.getState().tool, 'scroll');
  dtEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 2, pointerId: 930, clientX: 120, clientY: 100, target: dtDualStem });
  dtEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 930, clientX: 120, clientY: 100, target: dtDualStem });
  assert.equal(DtTM.isQuickAnnotToggleActive(), true, '双栏题干再次按下键进入画笔');
  assert.equal(dtPad.getState().tool, 'pen');

  // 7) 书写中途切橡皮擦再抬笔：不得泄漏 activeStroke；擦除中途切钢笔再抬笔：撤销栈必须完整可撤回
  dtPad.setTool('pen');
  assert.equal(dtPad.getState().strokeCount, 1, '第二栏的原笔迹应始终保留');
  const col1Rect = dtCol1Cv.getBoundingClientRect();
  dtCol1Cv.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 94, pressure: 0.5, clientX: col1Rect.left + 30, clientY: col1Rect.top + 30 });
  dtCol1Cv.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 94, pressure: 0.5, clientX: col1Rect.left + 90, clientY: col1Rect.top + 30 });
  dtPad.setTool('eraser');
  dtCol1Cv.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 94, pressure: 0, clientX: col1Rect.left + 90, clientY: col1Rect.top + 30 });
  assert.equal(dtPad.getState().strokeCount, 2, '写到一半切橡皮，保留本次笔迹和另一栏原笔迹');
  // 擦除中途切回钢笔
  dtCol1Cv.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 95, pressure: 0.5, clientX: col1Rect.left + 60, clientY: col1Rect.top + 30 });
  assert.equal(dtPad.getState().strokeCount, 1, '橡皮落笔只擦掉当前栏命中笔迹');
  dtPad.setTool('pen');
  dtCol1Cv.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 95, pressure: 0, clientX: col1Rect.left + 60, clientY: col1Rect.top + 30 });
  assert.equal(dtPad.undo(), true, 'switching back to pen mid-erase must still push erase snapshot to undoStack');
  assert.equal(dtPad.getState().strokeCount, 2, '擦除途中换笔，撤销后两栏应各有一笔');

  assert.equal(dtPad.closeDualDesk(), true);
  console.log('  PASS: 大题双栏答题工作台（题干洁净提取、暗夜暖纸适配、宽笔迹不裁切、多图高清导出、数位板笔/橡皮擦全链路联调）');

  /* 9. 精准判错展示（多空逐空标红+对空保持中性不涂绿、大题红/黄行内定位+漏写提示、停用前端错题归因） */
  const fbEnv = createDomSandbox();
  fbEnv.setFetch(async (url, init) => {
    const u = String(url);
    if (u.endsWith('/api/ai/status')) {
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          ok: true,
          data: { service: true, configured: true, mode: 'online', capabilities: { image_input: true, max_images: 4 } }
        })
      };
    }
    const body = JSON.parse(init.body || '{}');
    const sys = String(body.messages && body.messages[0] && body.messages[0].content || '');
    assert.ok(!sys.includes('"error_attribution"'), 'gradeQuestion prompt must NOT request error_attribution anymore');
    assert.ok(sys.includes('blank_results'), 'gradeQuestion prompt must describe blank_results');
    assert.ok(sys.includes('mistake_spans') && sys.includes('missing_steps'), 'gradeQuestion prompt must describe mistake_spans and missing_steps');
    const userTxt = Array.isArray(body.messages[1].content) ? body.messages[1].content[0].text : String(body.messages[1].content || '');
    if (userTxt.includes('填空题')) {
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          ok: true,
          data: {
            content: JSON.stringify({
              correct: false,
              score: { earned: 0, total: 1 },
              rubric_results: [],
              blank_results: [
                { index: 1, answer: '③', correct: false },
                { index: 2, answer: '非电解质', correct: true },
                { index: 3, answer: '$SO_3 + H_2O = H_2SO_4$', correct: true }
              ],
              thought: '第1空漏选了稀盐酸②。',
              solution: '混合物既不是电解质也不是非电解质。',
              standard_answer: '②③；非电解质；$SO_3 + H_2O = H_2SO_4$',
              recognized_answer: '第1空：③；第2空：非电解质；第3空：$SO_3 + H_2O = H_2SO_4$'
            })
          }
        })
      };
    }
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        ok: true,
        data: {
          content: JSON.stringify({
            correct: false,
            score: { earned: 4, total: 8 },
            rubric_results: [
              { criterion: '受力分析列牛顿第二定律', status: 'hit', earned: 4, total: 4, comment: '正确' },
              { criterion: '求解加速度与位移', status: 'miss', earned: 0, total: 4, comment: '摩擦力方向符号反了' }
            ],
            mistake_spans: [
              { quote: '$F + f = ma$', level: 'error', tag: '符号错' },
              { quote: '物体减速运动', level: 'partial', tag: '表述偏略' }
            ],
            missing_steps: ['未验证滑块是否已停下'],
            thought: '摩擦力方向列反且未验停。',
            solution: '应列 $F - f = ma$ 并验证停止时间。',
            standard_answer: '$a = 2\\,\\text{m/s}^2$'
          })
        }
      })
    };
  });
  fbEnv.sandbox.Pages = { kb: {}, courses: {} };
  fbEnv.loadJs('js/core/ai.js');
  fbEnv.loadJs('js/ui/pages-library.js');
  fbEnv.loadJs('js/ui/question-followup.js');
  await fbEnv.sandbox.AI.init();

  const fillGrade = await fbEnv.sandbox.AI.gradeQuestion({
    subject: 'chemistry',
    questionType: 'fill',
    stem: '既不是电解质也不是非电解质的是____；SO3 属于____；方程式：____。',
    standardAnswer: '②③；非电解质；$SO_3 + H_2O = H_2SO_4$',
    handwritingImage: SAMPLE_PNG
  });
  assert.equal(fillGrade.ok, true);
  assert.equal(fillGrade.data.error_attribution, undefined, 'new grading result must NOT emit error_attribution');
  assert.equal(fillGrade.data.blank_results.length, 3);
  assert.equal(fillGrade.data.blank_results[0].correct, false);
  assert.equal(fillGrade.data.blank_results[1].correct, true);
  assert.equal(fillGrade.data.blank_results[2].correct, true);

  const qFollowParts = fbEnv.sandbox.QuestionFollowup.createParts({
    key: 'test:chem:q1',
    subject: 'chemistry',
    kid: 'CHEM-BASE-0001',
    question: { id: 'Q1', type: 'fill', stem: '测试', answer: '②③；非电解质；$SO_3 + H_2O = H_2SO_4$' },
    studentAnswer: fillGrade.data.recognized_answer,
    correct: false,
    grading: fillGrade.data
  });
  assert.equal(qFollowParts.attrNode, null, 'QuestionFollowup must NOT render mistake attribution card anymore');

  const fillCard = fbEnv.sandbox.LearningUI.aiGradingCard(
    { id: 'Q1', type: 'fill', subject: 'chemistry', answer: '②③；非电解质；$SO_3 + H_2O = H_2SO_4$' },
    fillGrade.data,
    fillGrade.data.recognized_answer,
    false,
    [],
    { followupParts: qFollowParts }
  );
  const blankItems = fillCard.querySelectorAll('.fb-blank-item');
  assert.equal(blankItems.length, 3, 'multi-blank card must render 3 separate blank chips');
  assert.equal(blankItems[0].classList.contains('is-wrong'), true, 'blank 1 must be marked red (is-wrong)');
  assert.equal(blankItems[1].classList.contains('is-neutral'), true, 'blank 2 must stay neutral (NOT green)');
  assert.equal(blankItems[2].classList.contains('is-neutral'), true, 'blank 3 must stay neutral (NOT green)');
  assert.equal(fillCard.querySelectorAll('.q-attr-box').length, 0, 'grading card must NOT contain attribution box');

  // 旧历史多空错题（无 blank_results 字段）也必须自动按空比对，仅标红第 1 空
  const legacyFillCard = fbEnv.sandbox.LearningUI.aiGradingCard(
    { id: 'Q1-OLD', type: 'fill', subject: 'chemistry', answer: '②③；非电解质；$SO_3 + H_2O = H_2SO_4$' },
    { correct: false, solution: '旧解析', standard_answer: '②③；非电解质；$SO_3 + H_2O = H_2SO_4$' },
    '第1空：③；第2空：非电解质；第3空：$SO_3 + H_2O = H_2SO_4$',
    false,
    []
  );
  const legacyBlankItems = legacyFillCard.querySelectorAll('.fb-blank-item');
  assert.equal(legacyBlankItems.length, 3, 'legacy multi-blank record without blank_results must derive per-blank diff');
  assert.equal(legacyBlankItems[0].classList.contains('is-wrong'), true);
  assert.equal(legacyBlankItems[1].classList.contains('is-neutral'), true);
  assert.equal(legacyBlankItems[2].classList.contains('is-neutral'), true);

  // 大题红/黄行内精准定位 + 漏写提示
  const openGrade = await fbEnv.sandbox.AI.gradeQuestion({
    subject: 'physics',
    questionType: 'open',
    stem: '求滑块加速度与位移',
    standardAnswer: '$a = 2\\,\\text{m/s}^2$',
    rubric: ['列牛顿第二定律（4分）', '求加速度与位移（4分）'],
    studentAnswer: '物体减速运动，由牛顿第二定律得 $F + f = ma$，解得结果。'
  });
  assert.equal(openGrade.ok, true);
  assert.equal(openGrade.data.mistake_spans.length, 2);
  assert.deepEqual(Array.from(openGrade.data.missing_steps), ['未验证滑块是否已停下']);

  const openCard = fbEnv.sandbox.LearningUI.aiGradingCard(
    { id: 'Q2', type: 'open', subject: 'physics', answer: '$a = 2\\,\\text{m/s}^2$' },
    openGrade.data,
    '物体减速运动，由牛顿第二定律得 $F + f = ma$，解得结果。',
    false,
    []
  );
  const marks = openCard.querySelectorAll('mark.fb-mark');
  assert.equal(marks.length, 2, 'open card must render inline red/yellow marks');
  assert.equal(marks[0].classList.contains('is-partial'), true, 'first matched span must be yellow (is-partial)');
  assert.equal(marks[1].classList.contains('is-error'), true, 'second matched span must be red (is-error)');
  assert.ok(marks[1].textContent.includes('符号错'), 'error mark must display short 2-5 char tag inline');
  const missChips = openCard.querySelectorAll('.fb-missing-chip');
  assert.equal(missChips.length, 1);
  assert.ok(missChips[0].textContent.includes('未验证滑块是否已停下'));

  // 6b. 大题行内标注与数学定界符保护回归（切在 $...$ 内部、\frac/\left 不可拆结构、块级 $$...$$、同公式多处标注、公式内分号不误拆空）
  const qf = fbEnv.sandbox.QuestionFollowup;
  const fmtPack = {
    formatPreviewMath: fbEnv.sandbox.LearningUI.formatPreviewMath,
    formatMathText: fbEnv.sandbox.LearningUI.formatMathText
  };
  const countUnescapedDollars = (txt) => {
    let n = 0;
    for (let i = 0; i < txt.length; i++) {
      if (txt[i] === '$' && (i === 0 || txt[i - 1] !== '\\')) n++;
    }
    return n;
  };
  const assertAllTextNodesBalanced = (rootEl, label) => {
    const valNode = rootEl.querySelector('.fb-ans-value.is-annotated');
    assert.ok(valNode, label + ' must contain .fb-ans-value.is-annotated');
    for (const child of valNode.children) {
      if (child.tagName === 'MARK') {
        const markTextEl = child.querySelector('.fb-mark-text');
        const t = String((markTextEl && markTextEl.textContent) || '');
        assert.equal(countUnescapedDollars(t) % 2, 0, label + ' mark text must have balanced $: ' + t);
      } else {
        const t = String(child.textContent || '');
        assert.equal(countUnescapedDollars(t) % 2, 0, label + ' plain segment must have balanced $: ' + t);
      }
    }
  };

  // 场景1：截图原例 $\therefore C \in \{x \mid 1 < x \le 3\}$ 仅标错后半段 C \in \{x \mid 1 < x \le 3\}
  const ann1 = qf.renderAnnotatedAnswer(
    '， $\\therefore C \\in \\{x \\mid 1 < x \\le 3\\}$; 是充分不必要条件。',
    [{ quote: '$C \\in \\{x \\mid 1 < x \\le 3\\}$', level: 'partial', tag: '端点错' }],
    [],
    'math',
    fmtPack
  );
  assertAllTextNodesBalanced(ann1, 'split inline math');
  const ann1Marks = ann1.querySelectorAll('mark.fb-mark');
  assert.equal(ann1Marks.length, 1);
  assert.equal(ann1Marks[0].querySelector('.fb-mark-text').textContent, '$C \\in \\{x \\mid 1 < x \\le 3\\}$');
  assert.ok(ann1.querySelector('.fb-ans-value.is-annotated').textContent.includes('$\\therefore$ '), 'prefix outside mark must close its inline $');

  // 场景2：切在 \frac{a+1}{b-2} 分母内部或 \left\{...\right\} 内部 -> 自动安全扩展到完整公式
  const ann2 = qf.renderAnnotatedAnswer(
    '由 $x = \\frac{a+1}{b-2}$ 且 $C = \\left\\{x \\mid 1 < x \\le 3\\right\\}$ 得结论。',
    [
      { quote: 'b-2', level: 'error', tag: '分母错' },
      { quote: '1 < x \\le 3', level: 'partial', tag: '端点错' }
    ],
    [],
    'math',
    fmtPack
  );
  assertAllTextNodesBalanced(ann2, 'unsplit frac and left-right');
  const ann2Marks = ann2.querySelectorAll('mark.fb-mark');
  assert.equal(ann2Marks.length, 2);
  assert.equal(ann2Marks[0].querySelector('.fb-mark-text').textContent, '$x = \\frac{a+1}{b-2}$');
  assert.equal(ann2Marks[1].querySelector('.fb-mark-text').textContent, '$C = \\left\\{x \\mid 1 < x \\le 3\\right\\}$');

  // 场景3：块级公式 $$...$$ 内部命中 -> 扩展至整块并标记 .has-display-math
  const ann3 = qf.renderAnnotatedAnswer(
    '推导如下：$$a + b = c$$ 故成立。',
    [{ quote: 'b = c', level: 'error', tag: '移项错' }],
    [],
    'math',
    fmtPack
  );
  assertAllTextNodesBalanced(ann3, 'display math');
  const ann3Marks = ann3.querySelectorAll('mark.fb-mark');
  assert.equal(ann3Marks.length, 1);
  assert.equal(ann3Marks[0].classList.contains('has-display-math'), true);
  assert.equal(ann3Marks[0].querySelector('.fb-mark-text').textContent, '$$a + b = c$$');

  // 场景4：同一行内公式内有两个可拆分的错处
  const ann4 = qf.renderAnnotatedAnswer(
    '解得 $x = 1, y = 2, z = 3$ 完毕。',
    [
      { quote: 'x = 1', level: 'error', tag: '算错' },
      { quote: 'z = 3', level: 'partial', tag: '漏解' }
    ],
    [],
    'math',
    fmtPack
  );
  assertAllTextNodesBalanced(ann4, 'multi-mark same math');
  const ann4Marks = ann4.querySelectorAll('mark.fb-mark');
  assert.equal(ann4Marks.length, 2);
  assert.equal(ann4Marks[0].querySelector('.fb-mark-text').textContent, '$x = 1$');
  assert.equal(ann4Marks[1].querySelector('.fb-mark-text').textContent, '$z = 3$');

  // 场景5：多空填空兜底不切开公式内部的分号
  const blankMathRes = qf.deriveFallbackBlankResults(
    '$\\{x \\mid x > 1; x \\ne 2\\}$; $a = 4$',
    '$\\{x \\mid x > 1; x \\ne 2\\}$; $a = 3$',
    false
  );
  assert.ok(Array.isArray(blankMathRes) && blankMathRes.length === 2, 'must split into 2 blanks without breaking semicolon inside math');
  assert.equal(blankMathRes[0].correct, true);
  assert.equal(blankMathRes[1].correct, false);

  const scienceCss = fs.readFileSync(path.join(root, 'css/science-reading.css'), 'utf8');
  assert.ok(!/\.fb-ans-chip\.is-wrong\s*\{[^}]*line-through/.test(scienceCss), '.fb-ans-chip.is-wrong must NOT use line-through anymore');
  const hwGridCss = fs.readFileSync(path.join(root, 'css/handwriting-pad.css'), 'utf8');
  assert.ok(hwGridCss.includes('.hw-slots-wrap.is-multi-grid') && hwGridCss.includes('repeat(6, minmax(0, 1fr))'), 'handwriting-pad.css must define 6-col multi-blank grid');
  console.log('  PASS: 精准判错展示（多空逐空标红、旧记录兜底、大题红/黄行内定位+漏写提示、停用前端错题归因）');

  /* 7. 笔滑屏极限流畅专项回归（rAF 合帧防亚像素截断、起滑零突跳、不污染 html、停顿精准刹停、快甩 dt 归一化惯性） */
  {
    const pEnv = createDomSandbox();
    const rafQueue = [];
    let rafSeq = 0;
    let fakeNow = 1000;
    let scrollToCalls = [];
    let scrollYVal = 100;
    pEnv.sandbox.performance = { now: () => fakeNow };
    pEnv.sandbox.requestAnimationFrame = fn => {
      const id = ++rafSeq;
      rafQueue.push({ id, fn });
      return id;
    };
    pEnv.sandbox.cancelAnimationFrame = id => {
      const idx = rafQueue.findIndex(item => item.id === id);
      if (idx >= 0) rafQueue.splice(idx, 1);
    };
    Object.defineProperty(pEnv.sandbox, 'scrollY', {
      get: () => scrollYVal,
      configurable: true
    });
    pEnv.sandbox.scrollX = 0;
    pEnv.sandbox.scrollTo = (x, y) => {
      scrollToCalls.push({ x, y });
      scrollYVal = y;
    };
    pEnv.document.documentElement.scrollHeight = 5000;
    pEnv.loadJs('js/ui/page-lifecycle.js');
    pEnv.loadJs('js/ui/ink-session.js');
    pEnv.loadJs('js/ui/ink-engine.js');
    pEnv.loadJs('js/ui/handwriting-pad-dual.js');
    pEnv.loadJs('js/ui/handwriting-pad.js');
    pEnv.loadJs('js/ui/tablet-mode.js');

    const flushRafFrame = (stepMs) => {
      fakeNow += stepMs;
      const batch = rafQueue.splice(0, rafQueue.length);
      for (const item of batch) item.fn(fakeNow);
    };

    const pNode = pEnv.document.createElement('p');
    pEnv.viewEl.appendChild(pNode);

    // 7a. 1 帧内连发 10 次 266Hz 亚像素 pointermove -> 仅在 rAF 里调用 1 次 scrollTo，且首帧跨过 5px 零突跳
    pEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 91, clientX: 300, clientY: 500, target: pNode });
    assert.equal(pEnv.document.documentElement.classList.contains('tablet-pen-scrolling'), false, 'pen scroll must NOT mutate <html> classList');
    let curCy = 500;
    for (let s = 1; s <= 10; s++) {
      fakeNow += 1.5;
      curCy -= 0.6; // 总计上移 6.0px，仅超过 5px 阈值 1.0px
      pEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 91, clientX: 300, clientY: curCy, target: pNode });
    }
    assert.equal(scrollToCalls.length, 0, 'pointermove must coalesce into rAF without synchronous scroll calls');
    assert.equal(pEnv.document.documentElement.classList.contains('tablet-pen-scrolling'), false, 'dragging must NOT mutate <html> classList');
    assert.equal(pEnv.sandbox.TabletMode.isPenScrolling(), true, 'TabletMode.isPenScrolling() must be true while dragging');
    flushRafFrame(16.67);
    assert.equal(scrollToCalls.length, 1, '10 high-rate pointermove events in one frame must commit via exactly 1 scrollTo');
    assert.ok(Math.abs(scrollYVal - 101.0) < 0.05, 'smooth start must scroll ~1.0px past 5px threshold with zero jump, got ' + scrollYVal);

    // 7b. 连续快速拖动再停稳 100ms 后抬笔 -> 精准刹停，不触发误滑惯性
    for (let s = 1; s <= 6; s++) {
      fakeNow += 4;
      curCy -= 10;
      pEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 91, clientX: 300, clientY: curCy, target: pNode });
    }
    flushRafFrame(16.67);
    const yBeforeStopUp = scrollYVal;
    fakeNow += 100; // 抬笔前停顿 100ms
    pEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 91, clientX: 300, clientY: curCy, target: pNode });
    assert.equal(pEnv.sandbox.TabletMode.isPenScrolling(), false, 'lifting pen after pause must stop cleanly without inertia');
    assert.equal(scrollYVal, yBeforeStopUp);

    // 7c. 快速甩笔后立即抬笔 -> 启动 dt 归一化平滑惯性并持续推进
    scrollToCalls = [];
    curCy = 500;
    pEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 92, clientX: 300, clientY: curCy, target: pNode });
    for (let s = 1; s <= 6; s++) {
      fakeNow += 8;
      curCy -= 24;
      pEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 92, clientX: 300, clientY: curCy, target: pNode });
    }
    flushRafFrame(16.67);
    const yAtRelease = scrollYVal;
    fakeNow += 4;
    pEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 92, clientX: 300, clientY: curCy, target: pNode });
    assert.equal(pEnv.sandbox.TabletMode.isPenScrolling(), true, 'flick release must enter inertia scrolling');
    flushRafFrame(16.67);
    const yAfterInertia1 = scrollYVal;
    flushRafFrame(16.67);
    const yAfterInertia2 = scrollYVal;
    assert.ok(yAfterInertia1 > yAtRelease && yAfterInertia2 > yAfterInertia1, 'inertia must advance smoothly across frames');
    assert.ok((yAfterInertia2 - yAfterInertia1) < (yAfterInertia1 - yAtRelease), 'inertia velocity must decay monotonically');

    // 7d. 停顿 85ms（落在 75~110ms 窗口内）后抬笔：pointerup 同坐标不得覆写样本时间，必须精准刹停
    scrollYVal = 400;
    curCy = 500;
    pEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 93, clientX: 300, clientY: curCy, target: pNode });
    for (let s = 1; s <= 5; s++) {
      fakeNow += 8;
      curCy -= 24;
      pEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 93, clientX: 300, clientY: curCy, target: pNode });
    }
    flushRafFrame(16.67);
    const yBefore85Pause = scrollYVal;
    fakeNow += 85;
    pEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 93, clientX: 300, clientY: curCy, target: pNode });
    assert.equal(pEnv.sandbox.TabletMode.isPenScrolling(), false, 'lifting pen after 85ms pause must stop cleanly without inertia');
    assert.equal(scrollYVal, yBefore85Pause);

    // 7e. 斜向起滑（dx=6, dy=+0.5）：绝不反向倒跳（scrollY 不得增大）
    scrollYVal = 300;
    pEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 94, clientX: 300, clientY: 500, target: pNode });
    fakeNow += 8;
    pEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 94, clientX: 306, clientY: 500.5, target: pNode });
    flushRafFrame(16.67);
    assert.ok(scrollYVal <= 300, 'diagonal pen drag downward must NEVER jump backwards (got ' + scrollYVal + ')');
    pEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 94, clientX: 306, clientY: 500.5, target: pNode });

    // 7f. 顶/底越界拉过头零死区重锚 + 拖动中途页面增高（content-visibility: auto）不撞空气墙
    scrollYVal = 0;
    pEnv.document.documentElement.scrollHeight = 1400; // maxY = 500
    pEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 95, clientX: 300, clientY: 400, target: pNode });
    fakeNow += 8;
    pEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 95, clientX: 300, clientY: 580, target: pNode }); // 顶部往下拉 180px 越界
    flushRafFrame(16.67);
    assert.equal(scrollYVal, 0);
    fakeNow += 8;
    pEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 95, clientX: 300, clientY: 520, target: pNode }); // 立刻反向推 60px
    flushRafFrame(16.67);
    assert.ok(Math.abs(scrollYVal - 60) < 1, 'reversing after top boundary overshoot must scroll immediately with 0 deadzone, got ' + scrollYVal);
    // 页面动态增高后滑过旧底部（500 -> 1100）
    pEnv.document.documentElement.scrollHeight = 2000;
    fakeNow += 8;
    pEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 95, clientX: 300, clientY: -200, target: pNode });
    flushRafFrame(16.67);
    assert.ok(scrollYVal > 700, 'dynamic scrollHeight growth during drag must NOT be blocked by stale maxScrollY wall, got ' + scrollYVal);
    pEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 95, clientX: 300, clientY: -200, target: pNode });
    pEnv.document.documentElement.scrollHeight = 5000;

    // 7g. pointercancel 携带 clientY=0 绝不瞬移跳屏、绝不误启动惯性、护盾立刻收起
    scrollYVal = 600;
    pEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 96, clientX: 300, clientY: 500, target: pNode });
    fakeNow += 8;
    pEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 96, clientX: 300, clientY: 440, target: pNode });
    flushRafFrame(16.67);
    const yBeforeCancel = scrollYVal;
    pEnv.document.dispatchEvent({ type: 'pointercancel', pointerType: 'pen', button: 0, buttons: 0, pointerId: 96, clientX: 0, clientY: 0, target: pNode });
    assert.equal(scrollYVal, yBeforeCancel, 'pointercancel with clientY=0 must NEVER jump page');
    assert.equal(pEnv.sandbox.TabletMode.isPenScrolling(), false, 'pointercancel must NEVER start inertia');
    const pShield = pEnv.document.getElementById('tabletScrollShield');
    assert.equal(pShield.hidden, true, 'pointercancel must immediately hide scroll shield');

    // 7h. 非分栏 .question-stem-pane(overflowY:visible) 与纯横向公式/表格块绝不锁死课程主滚屏；宽表水平拖走横向 scrollLeft
    const styleMap = new WeakMap();
    pEnv.sandbox.getComputedStyle = el => styleMap.get(el) || { overflowY: 'visible', overflowX: 'visible', maxHeight: 'none' };
    const stemPane = pEnv.document.createElement('div');
    stemPane.className = 'question-stem-pane';
    stemPane.scrollHeight = 260; stemPane.clientHeight = 240; stemPane.scrollTop = 0;
    styleMap.set(stemPane, { overflowY: 'visible', overflowX: 'visible', maxHeight: 'none' });
    const stemInner = pEnv.document.createElement('p');
    stemPane.appendChild(stemInner);
    pEnv.viewEl.appendChild(stemPane);

    const formulaBox = pEnv.document.createElement('div');
    formulaBox.className = 'lesson-formula-block';
    formulaBox.scrollHeight = 96; formulaBox.clientHeight = 80; formulaBox.scrollTop = 0;
    formulaBox.scrollWidth = 900; formulaBox.clientWidth = 400; formulaBox.scrollLeft = 0;
    styleMap.set(formulaBox, { overflowY: 'auto', overflowX: 'auto', maxHeight: 'none' });
    const formulaSpan = pEnv.document.createElement('span');
    formulaBox.appendChild(formulaSpan);
    pEnv.viewEl.appendChild(formulaBox);

    scrollYVal = 500;
    pEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 97, clientX: 200, clientY: 400, target: stemInner });
    fakeNow += 8;
    pEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 97, clientX: 200, clientY: 320, target: stemInner });
    flushRafFrame(16.67);
    pEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 97, clientX: 200, clientY: 320, target: stemInner });
    assert.ok(scrollYVal > 550 && stemPane.scrollTop === 0, 'non-split question-stem-pane (overflow:visible) must NOT hijack course vertical scroll');

    scrollYVal = 500;
    pEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 98, clientX: 200, clientY: 400, target: formulaSpan });
    fakeNow += 8;
    pEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 98, clientX: 200, clientY: 310, target: formulaSpan });
    flushRafFrame(16.67);
    pEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 98, clientX: 200, clientY: 310, target: formulaSpan });
    assert.ok(scrollYVal > 560 && formulaBox.scrollTop === 0, 'horizontal-only lesson-formula-block must NOT trap vertical course scroll');

    // 在宽公式块上明显水平拖动 -> 平滑更新 scrollLeft，不竖向乱滚课程
    scrollYVal = 500;
    pEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 99, clientX: 300, clientY: 400, target: formulaSpan });
    fakeNow += 8;
    pEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 99, clientX: 220, clientY: 402, target: formulaSpan });
    flushRafFrame(16.67);
    pEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 99, clientX: 220, clientY: 402, target: formulaSpan });
    assert.ok(formulaBox.scrollLeft > 60 && scrollYVal === 500, 'horizontal drag on wide formula block must pan scrollLeft without scrolling page vertically');

    // 7i. 内滚容器触顶继续下拉 -> 自动滚屏链接力外层主页面
    const innerList = pEnv.document.createElement('div');
    innerList.className = 'nav-section-list';
    innerList.scrollHeight = 1200; innerList.clientHeight = 400; innerList.scrollTop = 0;
    styleMap.set(innerList, { overflowY: 'auto', overflowX: 'hidden', maxHeight: '400px' });
    const innerRow = pEnv.document.createElement('div');
    innerList.appendChild(innerRow);
    pEnv.viewEl.appendChild(innerList);
    scrollYVal = 300;
    pEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 100, clientX: 200, clientY: 300, target: innerRow });
    fakeNow += 8;
    pEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 100, clientX: 200, clientY: 380, target: innerRow });
    flushRafFrame(16.67);
    pEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 100, clientX: 200, clientY: 380, target: innerRow });
    assert.ok(scrollYVal < 250, 'pulling down on inner scroller already at top must chain scroll to outer page');

    // 7j. 窗口外松笔残留护盾 + penSelectState 残留自愈：换鼠标点击或新笔落点立即释放护盾并恢复滑屏
    scrollYVal = 400;
    pEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 101, clientX: 200, clientY: 400, target: pNode });
    fakeNow += 8;
    pEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 101, clientX: 200, clientY: 360, target: pNode });
    assert.equal(pShield.hidden, false, 'shield should be active before simulated lost pointerup');
    // 丢失 pointerup，用户改用鼠标点击界面 -> 护盾必须立刻清理，绝不锁死鼠标
    pEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'mouse', button: 0, buttons: 1, pointerId: 1, clientX: 120, clientY: 120, target: pShield });
    assert.equal(pShield.hidden, true, 'stale scroll shield must self-heal on subsequent mouse pointerdown');

    // 模拟 F9 划词丢 pointerup 残留 penSelectState，随后新 pointerId 笔滑屏必须自动清理并正常滑屏
    pEnv.sandbox.TabletMode.setLookupHold(true);
    pEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 102, clientX: 200, clientY: 300, target: pNode });
    pEnv.sandbox.TabletMode.setLookupHold(false); // 故意不发 pointerup，模拟残留 penSelectState
    scrollYVal = 400;
    pEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 103, clientX: 200, clientY: 400, target: pNode });
    fakeNow += 8;
    pEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 103, clientX: 200, clientY: 310, target: pNode });
    flushRafFrame(16.67);
    pEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 103, clientX: 200, clientY: 310, target: pNode });
    assert.ok(scrollYVal > 460, 'new pen scroll must clear stale penSelectState and scroll normally');

    // 7k. 落笔滑屏期间必须拦截 dragstart（防止 <img> / <a> 原生拖拽劫持）
    let dragPrevented = false;
    pEnv.document.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 104, clientX: 200, clientY: 400, target: pNode });
    pEnv.document.dispatchEvent({ type: 'dragstart', target: pNode, preventDefault() { dragPrevented = true; } });
    assert.equal(dragPrevented, true, 'dragstart must be prevented during pen scroll touch/drag');
    pEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 104, clientX: 200, clientY: 400, target: pNode });

    // 7l. 静态契约：pages-library bodyObserver 过滤布局类；阅读进度条 GPU scaleX；tablet-mode.css 内滚 touch-action 与防拖拽；公式/对比表 overflow-y:hidden
    const libSrc = fs.readFileSync(path.join(root, 'js/ui/pages-library.js'), 'utf8');
    const phySrc = fs.readFileSync(path.join(root, 'js/ui/pages-physics.js'), 'utf8');
    assert.ok(libSrc.includes('dockLayoutClasses'), 'pages-library bodyObserver must filter layout classes to prevent pen-scroll reflow storm');
    assert.ok(phySrc.includes('scaleX(') && !/\.lesson-read-progress-fill\s*\{[^}]*transition:\s*width/.test(scienceCss), 'reading progress bar must animate via GPU scaleX without width transition');
    assert.ok(tabletCss.includes('.nav-section-list') && tabletCss.includes('.question-stem-pane') && tabletCss.includes('-webkit-user-drag: none'), 'tablet-mode.css must cover inner scroll containers with touch-action:none and disable native img/a drag');
    assert.match(scienceCss, /\.lesson-formula-block\{[^}]*overflow-y\s*:\s*hidden/, 'lesson-formula-block must set overflow-y:hidden');
    assert.match(scienceCss, /\.lesson-comparison-table\{[^}]*overflow-y\s*:\s*hidden/, 'lesson-comparison-table must set overflow-y:hidden');
    console.log('  PASS: 笔滑屏极限流畅与防卡死专项（rAF 合帧、斜向零反跳、零死区重锚、动态高度、pointercancel 防瞬移、85ms 停顿刹停、公式/题干防锁死、横拖、滚屏链与护盾自愈）');
  }

  /* 10. Wave 1-3 全链路重写专项防复发回归（229 零吞键 / 三区承接 / 零 Blit 与零回流 / 严单表面边界） */
  {
    const rwEnv = createDomSandbox();
    let curPage = 'physicsStudy';
    rwEnv.sandbox.App = { current: () => curPage };
    rwEnv.sandbox.StudySupport = { current: () => ({ key: 'physics:PHY-RW-1', subject: 'physics', id: 'PHY-RW-1', title: '重写回归课', stage: 'concepts' }) };
    rwEnv.sandbox.Subjects = { registry: { physics: { name: '物理' } } };
    let k1Hits = 0, k2Hits = 0, k4FocusHits = 0, k7Hits = 0;
    rwEnv.sandbox.DoubtAnnotator = { isActive: () => false, isCaptureMode: () => false, toggleCaptureMode: () => { k1Hits++; return true; } };
    rwEnv.sandbox.StudyAssist = { isOpen: () => false, hasPopup: () => false, toggle: () => { k2Hits++; return true; }, close: () => {} };
    rwEnv.sandbox.LessonFocusReader = { isAvailable: () => true, isActive: () => false, isInViewport: () => true, toggle: () => { k4FocusHits++; return true; } };
    rwEnv.loadJs('js/ui/dom.js');
    rwEnv.loadJs('js/ui/page-lifecycle.js');
    rwEnv.loadJs('js/ui/ink-session.js');
    rwEnv.loadJs('js/ui/ink-engine.js');
    rwEnv.loadJs('js/ui/handwriting-pad-dual.js');
    rwEnv.loadJs('js/ui/handwriting-pad.js');
    rwEnv.loadJs('js/ui/handwriting-ime.js');
    rwEnv.loadJs('js/ui/scratchpad-render.js');
    rwEnv.loadJs('js/ui/scratchpad-anchors.js');
    rwEnv.loadJs('js/ui/page-annotator.js');
    rwEnv.loadJs('js/ui/scratchpad.js');
    rwEnv.loadJs('js/ui/tablet-mode.js');

    const IS = rwEnv.sandbox.InkSession;
    const PA = rwEnv.sandbox.PageAnnotator;
    const SP = rwEnv.sandbox.Scratchpad;
    const HP = rwEnv.sandbox.HandwritingPad;
    const HIME = rwEnv.sandbox.HandwritingIME;
    const TM = rwEnv.sandbox.TabletMode;
    PA.init();
    IS.onRouteRendered(curPage);

    const proseP = rwEnv.document.createElement('p');
    proseP.textContent = '讲义正文段落';
    rwEnv.viewEl.appendChild(proseP);
    const padTa = rwEnv.document.createElement('textarea');
    rwEnv.viewEl.appendChild(padTa);
    const rwPad = HP.create({ draftKey: 'rw:phy:Q1', subject: 'physics', questionType: 'open', textControl: padTa, onSubmit: () => { k7Hits++; } });
    rwEnv.viewEl.appendChild(rwPad.el);
    const imeTa = rwEnv.document.createElement('textarea');
    rwEnv.viewEl.appendChild(imeTa);
    const rwIme = HIME.create({ variant: 'essay', target: imeTa });
    rwEnv.viewEl.appendChild(rwIme.el);

    // 10a. 中文输入法 keyCode===229 + inEditable===false 下 K1-K8 + F7/F8/Alt+E 100% 命中；inEditable===true 安全拦截
    const fire229 = (extra) => {
      const ev = Object.assign({ type: 'keydown', key: 'Process', keyCode: 229, isComposing: false }, extra);
      rwEnv.document.dispatchEvent(ev);
      return ev;
    };
    const up229 = (extra) => rwEnv.document.dispatchEvent(Object.assign({ type: 'keyup', key: 'Process', keyCode: 229 }, extra));

    rwEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: -1, buttons: 0, clientX: 200, clientY: 220, target: proseP });
    fire229({ altKey: true, code: 'KeyD' }); // K1 Alt+D
    fire229({ code: 'F6' });                 // K1 F6
    assert.equal(k1Hits, 2, '229 + non-editable: K1 (Alt+D / F6) must 100% hit');
    fire229({ altKey: true, code: 'KeyA' }); // K2
    assert.equal(k2Hits, 1, '229 + non-editable: K2 (Alt+A) must 100% hit');
    const toolBeforeK3 = IS.getBrush().tool;
    fire229({ altKey: true, code: 'KeyT' }); // K3
    assert.notEqual(IS.getBrush().tool, toolBeforeK3, '229 + non-editable: K3 (Alt+T) must cycle brush tool');
    fire229({ altKey: true, code: 'KeyN' }); // K4
    assert.equal(k4FocusHits, 1, '229 + non-editable: K4 (Alt+N) must hit');
    fire229({ code: 'F9' });                 // K5 down
    assert.equal(TM.isLookupHoldActive(), true, '229 + non-editable: K5 (F9) must activate lookup hold');
    up229({ code: 'F9' });                   // K5 up
    assert.equal(TM.isLookupHoldActive(), false, '229 + non-editable: K5 release must exit lookup hold');
    PA._addStrokeForTest({ tool: 'pen', color: 'red', width: 3, points: [[20, 20], [80, 20]] });
    assert.equal(PA.getStrokeCount(), 1);
    fire229({ ctrlKey: true, code: 'KeyZ' }); // K6
    assert.equal(PA.getStrokeCount(), 0, '229 + non-editable: K6 (Ctrl+Z) must undo active surface');
    fire229({ altKey: true, code: 'Enter' }); // K7
    assert.equal(k7Hits, 1, '229 + non-editable: K7 (Alt+Enter) must trigger submit');
    fire229({ altKey: true, code: 'KeyS' }); // K8 open
    assert.equal(SP.isOpen(), true, '229 + non-editable: K8 (Alt+S) must open Scratchpad');
    fire229({ altKey: true, code: 'KeyS' }); // K8 close
    assert.equal(SP.isOpen(), false, '229 + non-editable: K8 (Alt+S) must close Scratchpad');
    fire229({ code: 'F8' }); up229({ code: 'F8' }); // F8 -> annot-pen
    assert.equal(IS.getNavMode(), 'annot-pen', '229 + non-editable: F8 must toggle annot-pen');
    fire229({ code: 'F7' }); up229({ code: 'F7' }); // F7 -> annot-eraser
    assert.equal(IS.getNavMode(), 'annot-eraser', '229 + non-editable: F7 must switch to annot-eraser');
    fire229({ altKey: true, code: 'KeyE' }); up229({ altKey: false, code: 'KeyE' }); // Alt+E -> scroll
    assert.equal(IS.getNavMode(), 'scroll', '229 + non-editable: Alt+E second press must return to scroll');

    // inEditable === true + keyCode === 229 安全拦截（绝不误触任何快捷键）
    const editInput = rwEnv.document.createElement('input');
    editInput.setAttribute('type', 'text');
    rwEnv.viewEl.appendChild(editInput);
    editInput.focus();
    const snapBeforeEd = { k1Hits, k2Hits, k4FocusHits, k7Hits, spOpen: SP.isOpen(), nav: IS.getNavMode(), tool: IS.getBrush().tool };
    for (const combo of [
      { altKey: true, code: 'KeyD' }, { code: 'F6' }, { altKey: true, code: 'KeyA' },
      { altKey: true, code: 'KeyT' }, { altKey: true, code: 'KeyN' }, { code: 'F9' },
      { ctrlKey: true, code: 'KeyZ' }, { altKey: true, code: 'Enter' }, { altKey: true, code: 'KeyS' },
      { code: 'F7' }, { code: 'F8' }, { altKey: true, code: 'KeyE' }
    ]) {
      const ev = fire229(Object.assign({ target: editInput }, combo));
      assert.equal(Boolean(ev.defaultPrevented), false, 'editable + 229 must NEVER preventDefault for ' + combo.code);
    }
    assert.deepEqual({ k1Hits, k2Hits, k4FocusHits, k7Hits, spOpen: SP.isOpen(), nav: IS.getNavMode(), tool: IS.getBrush().tool }, snapBeforeEd, 'editable + 229 must safely ignore all tablet keys');
    editInput.blur();

    // 10b. 三区共享笔具零污染投影 + 同页 App.rerender() 保活批注态 + 离页清态 + 开关草稿纸与双栏不强杀批注
    IS.setBrush({ tool: 'pen', color: 'blue', size: 2 });
    SP.open();
    assert.equal(rwPad.getState().tool, 'scroll', '默认可以在答题框上滑动');
    IS.setNavMode('annot-pen');
    IS.setTool('lasso');
    assert.equal(SP.getState().tool, 'lasso');
    assert.equal(rwPad.getState().tool, 'pen', 'HandwritingPad must project unsupported lasso to pen');
    assert.equal(rwPad.getState().color, 'blue', 'HandwritingPad must share brush color from InkSession');
    assert.equal(rwIme.getTool(), 'pen', 'HandwritingIME must project unsupported lasso to pen');
    assert.equal(IS.getBrush().tool, 'lasso', 'pure-read projection must NEVER overwrite global brush.tool');
    IS.setNavMode('scroll');
    assert.equal(IS.getBrush().tool, 'lasso', 'exiting annotation to scroll must NEVER mutate brush.tool');
    // 同页重渲染保活批注态
    IS.setNavMode('annot-pen');
    IS.onRouteRendered('physicsStudy');
    assert.equal(IS.getNavMode(), 'annot-pen', 'same-page App.rerender() must keep annotation alive');
    // 开关草稿纸不强杀批注
    SP.close();
    assert.equal(IS.getNavMode(), 'annot-pen', 'closing Scratchpad must preserve active PageAnnotator navMode');
    // 离开学习页必清态
    curPage = 'today';
    IS.onRouteRendered('today');
    assert.equal(IS.getNavMode(), 'scroll', 'leaving study page must reset navMode to scroll');
    assert.equal(IS.getDrawer(), 'none');
    curPage = 'physicsStudy';
    IS.onRouteRendered('physicsStudy');

    // 10c. 流畅度与指针安全：HandwritingPad 0 全画布 drawImage Blit、IME 0 offsetWidth 回流、悬停自愈、350ms 防掌压、侧键与尾橡皮分离
    rwPad.setTool('pen');
    const padCvs = rwPad.el.querySelectorAll('canvas');
    let padDrawImageCount = 0;
    padCvs.forEach(c => {
      const ctx = c.getContext('2d');
      const origDi = ctx.drawImage;
      ctx.drawImage = function () { padDrawImageCount++; return origDi && origDi.apply(this, arguments); };
    });
    const padLiveCv = padCvs[0];
    const padRect = padLiveCv.getBoundingClientRect();
    for (let s = 0; s < 3; s++) {
      const y = padRect.top + 30 + s * 25;
      padLiveCv.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 500 + s, pressure: 0.5, clientX: padRect.left + 20, clientY: y });
      padLiveCv.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 500 + s, pressure: 0.6, clientX: padRect.left + 120, clientY: y });
      padLiveCv.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 500 + s, pressure: 0, clientX: padRect.left + 120, clientY: y });
    }
    assert.equal(rwPad.getState().strokeCount, 3);
    assert.equal(padDrawImageCount, 0, 'HandwritingPad strokes must perform 0 full-canvas drawImage blits');

    // HandwritingPad 悬停 buttons===0 自愈
    padLiveCv.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 1, pointerId: 510, pressure: 0.5, clientX: padRect.left + 20, clientY: padRect.top + 115 });
    padLiveCv.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 510, pressure: 0.5, clientX: padRect.left + 110, clientY: padRect.top + 115 });
    padLiveCv.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 0, pointerId: 510, pressure: 0, clientX: padRect.left + 115, clientY: padRect.top + 115 });
    assert.equal(rwPad.getState().strokeCount, 4, 'HandwritingPad pen hover buttons===0 must auto-commit stroke');

    // HandwritingPad 350ms 掌压拒触控
    padLiveCv.dispatchEvent({ type: 'pointerdown', pointerType: 'touch', button: 0, buttons: 1, pointerId: 511, clientX: padRect.left + 30, clientY: padRect.top + 150 });
    padLiveCv.dispatchEvent({ type: 'pointermove', pointerType: 'touch', button: 0, buttons: 1, pointerId: 511, clientX: padRect.left + 130, clientY: padRect.top + 150 });
    padLiveCv.dispatchEvent({ type: 'pointerup', pointerType: 'touch', button: 0, buttons: 0, pointerId: 511, clientX: padRect.left + 130, clientY: padRect.top + 150 });
    assert.equal(rwPad.getState().strokeCount, 4, 'HandwritingPad must reject palm touch within 350ms of pen');

    // 侧键伴随笔尖落下只切一次模式，不能把原笔迹擦掉。
    padLiveCv.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 0, buttons: 3, pointerId: 513, clientX: padRect.left + 40, clientY: padRect.top + 115 });
    rwEnv.document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', buttons: 0, pointerId: 513, target: padLiveCv });
    assert.equal(rwPad.getState().tool, 'scroll');
    assert.equal(rwPad.getState().strokeCount, 4, '笔下键不会临时擦除');
    rwPad.setTool('pen');

    // 物理尾橡皮离开时恢复，跨过另一条笔迹不得误擦
    padLiveCv.dispatchEvent({ type: 'pointerdown', pointerType: 'pen', button: 5, buttons: 33, pointerId: 512, clientX: padRect.left + 15, clientY: padRect.top + 115 });
    padLiveCv.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 5, buttons: 33, pointerId: 512, clientX: padRect.left + 125, clientY: padRect.top + 115 });
    assert.equal(rwPad.getState().strokeCount, 3, '笔尾拖动应整划擦除');
    padLiveCv.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: 0, buttons: 1, pointerId: 512, clientX: padRect.left + 70, clientY: padRect.top + 30 });
    padLiveCv.dispatchEvent({ type: 'pointerup', pointerType: 'pen', button: 0, buttons: 0, pointerId: 512, clientX: padRect.left + 70, clientY: padRect.top + 30 });
    assert.equal(rwPad.getState().strokeCount, 3, '尾橡皮离开时不得继续擦除');

    // HandwritingIME 0 offsetWidth 回流检查
    let imeOffsetWidthReads = 0;
    const trapOffsetWidth = (node) => {
      if (!node) return;
      Object.defineProperty(node, 'offsetWidth', { get() { imeOffsetWidthReads++; return 200; }, configurable: true });
    };
    trapOffsetWidth(rwIme.el);
    const imeProg = rwIme.el.querySelector('.hw-ime-progress-fill') || rwIme.el.querySelector('.hw-ime-progress');
    trapOffsetWidth(imeProg);
    rwIme._addStrokeForTest([[20, 20], [80, 20], [80, 70]]);
    rwIme.clear();
    assert.equal(imeOffsetWidthReads, 0, 'HandwritingIME must NEVER read offsetWidth to force synchronous layout reflow');

    // 10d. 严单表面边界安全：K6 撤销与长按 F7 清屏绝不越界静默破坏其他表面
    PA._addStrokeForTest({ tool: 'pen', color: 'red', width: 3, points: [[40, 40], [100, 40]] });
    SP.open();
    SP._addStrokeForTest({ tool: 'pen', color: 'ink', width: 3, points: [[30, 30], [90, 30]] });
    // 清空 rwPad 以便测试「空表面按 K6 / 长按 F7 绝不越界破坏 PA 与 SP」
    rwPad.clear();
    // 把 rwPad 撤销栈清干净（新实例无历史）
    const emptyTa = rwEnv.document.createElement('textarea');
    rwEnv.viewEl.appendChild(emptyTa);
    const emptyPad = HP.create({ draftKey: 'rw:phy:EMPTY', subject: 'physics', questionType: 'open', textControl: emptyTa });
    rwEnv.viewEl.appendChild(emptyPad.el);
    const emptyCv = emptyPad.el.querySelector('canvas');
    rwEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: -1, buttons: 0, clientX: 60, clientY: 130, target: emptyCv });
    assert.equal(PA.getStrokeCount(), 1);
    assert.equal(SP.getState().strokeCount, 1);
    // 在空的 emptyPad 上按 K6 -> 严禁越界撤掉 PageAnnotator 或 Scratchpad
    rwEnv.document.dispatchEvent({ type: 'keydown', ctrlKey: true, code: 'KeyZ', key: 'z' });
    assert.equal(PA.getStrokeCount(), 1, 'K6 on empty HandwritingPad must NEVER undo PageAnnotator');
    assert.equal(SP.getState().strokeCount, 1, 'K6 on empty HandwritingPad must NEVER undo Scratchpad');
    // 在空的 emptyPad 上长按 F7 640ms -> 严禁越界清空 PageAnnotator 或 Scratchpad
    rwEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
    await new Promise(r => setTimeout(r, 640));
    rwEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
    assert.equal(PA.getStrokeCount(), 1, 'long press F7 on empty HandwritingPad must NEVER clear PageAnnotator');
    assert.equal(SP.getState().strokeCount, 1, 'long press F7 on empty HandwritingPad must NEVER clear Scratchpad');

    // 白板开着时悬停正文 proseP：短按 F7 切正文批注橡皮（不劫持白板），长按 F7 仅清 PageAnnotator（不破坏白板）
    IS.setTool('pen');
    rwEnv.document.dispatchEvent({ type: 'pointermove', pointerType: 'pen', button: -1, buttons: 0, clientX: 200, clientY: 220, target: proseP });
    rwEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
    rwEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
    assert.equal(IS.getNavMode(), 'annot-eraser', 'short F7 over prose with open Scratchpad must switch prose to annot-eraser');
    assert.equal(SP.getState().tool, 'pen', '切换模式不改变已选笔形');
    assert.equal(SP.getState().canvasTool, 'eraser', '草稿纸和讲义当前都是橡皮');
    rwEnv.document.dispatchEvent({ type: 'keydown', code: 'F7', key: 'F7' });
    await new Promise(r => setTimeout(r, 640));
    rwEnv.document.dispatchEvent({ type: 'keyup', code: 'F7', key: 'F7' });
    assert.equal(PA.getStrokeCount(), 0, 'long press F7 over prose must clear PageAnnotator');
    assert.equal(SP.getState().strokeCount, 1, 'long press F7 over prose must NEVER clear open Scratchpad');
    SP.close();
    console.log('  PASS: Wave 1-3 重写专项防复发回归（229 全键穿透与编辑拦截、三区零污染共享、同页保活、0 Blit/0 回流、指针自愈与严单表面边界）');
  }

  console.log('\nALL handwriting-tablet regression checks PASSED.');
}

runTests().catch(err => {
  console.error(err);
  process.exit(1);
});
