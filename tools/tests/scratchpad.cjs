#!/usr/bin/env node
/**
 * tools/tests/scratchpad.cjs
 *
 * 永久自动化回归测试，覆盖上课手绘草稿纸（js/ui/scratchpad.js + css/scratchpad.css）核心能力与跨模块协同：
 * 1. Alt+S 快捷键开关（含输入框内直呼、IME/repeat 拦截、暂停遮罩/模态框打开时保护）；
 * 2. ESC 分层优先级（StudyAssist -> Scratchpad -> FocusMode 暂停遮罩）；
 * 3. 右侧分屏让位 + 底部抽屉切换（零遮挡正文 class 与 CSS 变量）；
 * 4. 与 StudyAssist 右侧面板互斥切换；
 * 5. 手绘工具快切（P/H/L/A/R/O/E、[ / ]）、撤销/重做、清空可撤回、多页增删；
 * 6. 按当前课程自动暂存（切课隔离、回课还原、模拟刷新恢复、空白不留垃圾、不污染 Store SCHEMA=4）；
 * 7. 一键「发给 AI」导出 PNG 并联动 StudyAssist.openWithImageDataUrl；
 * 8. index.html / CSS 静态契约（加载顺序、[hidden] 守卫、专注浮条让位、reduced-motion 降级）。
 *
 * 纯 Node VM 零外部依赖。
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');

function createStyleProxy() {
  const store = Object.create(null);
  return new Proxy(store, {
    get(t, k) {
      if (k === 'setProperty') return (prop, val) => { t[prop] = String(val); };
      if (k === 'removeProperty') return prop => { delete t[prop]; };
      if (k === 'getPropertyValue') return prop => t[prop] || '';
      return t[k] || '';
    },
    set(t, k, v) { t[k] = String(v); return true; }
  });
}

function createCanvasMock(node) {
  const ops = [];
  const draws = [];
  const ctx = {
    ops,
    draws,
    save() { ops.push('save'); },
    restore() { ops.push('restore'); },
    setTransform() {},
    translate() {},
    scale() {},
    drawImage() { ops.push('drawImage'); },
    clearRect() { ops.push('clearRect'); draws.length = 0; },
    fillRect() { ops.push('fillRect'); },
    beginPath() { ops.push('beginPath'); },
    closePath() { ops.push('closePath'); },
    setLineDash() {},
    moveTo(x, y) { draws.push(['moveTo', x, y]); },
    lineTo(x, y) { draws.push(['lineTo', x, y]); },
    quadraticCurveTo(cx, cy, x, y) { draws.push(['quad', cx, cy, x, y]); },
    arc(x, y, r) { draws.push(['arc', x, y, r]); },
    rect(x, y, w, h) { draws.push(['rect', x, y, w, h]); },
    ellipse(x, y, rx, ry) { draws.push(['ellipse', x, y, rx, ry]); },
    clip() { ops.push('clip'); },
    fill() { ops.push('fill'); },
    stroke() { ops.push('stroke'); }
  };
  node.width = 460;
  node.height = 520;
  node.getContext = () => ctx;
  node.toDataURL = (mime) => 'data:' + (mime || 'image/png') + ';base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  return ctx;
}

function createDomEnv(sharedLocalStorage, opts) {
  const options = opts || {};
  let activeEl = null;
  let timerSeq = 1;
  const pendingTimers = new Map();
  const sandboxSetTimeout = options.manualTimers
    ? (fn, ms) => {
        const id = timerSeq++;
        pendingTimers.set(id, { fn, ms: Number(ms || 0) });
        return id;
      }
    : (fn, ms) => {
        const t = setTimeout(fn, ms);
        if (t && typeof t.unref === 'function') t.unref();
        return t;
      };
  const sandboxClearTimeout = options.manualTimers
    ? (id) => { pendingTimers.delete(id); }
    : clearTimeout;

  class DomNode {
    constructor(tag) {
      this.nodeType = 1;
      this.tagName = String(tag || 'DIV').toUpperCase();
      this.attributes = Object.create(null);
      this.className = '';
      this._textContent = '';
      this._value = '';
      this.listeners = Object.create(null);
      this.hidden = false;
      this.disabled = false;
      // 与真实 DOM 一致：树指针与 style 设为不可枚举，防止 Node assert/strict 失败时递归爆内存
      Object.defineProperties(this, {
        ownerDocument: { value: null, writable: true, enumerable: false, configurable: true },
        children: { value: [], writable: true, enumerable: false, configurable: true },
        parentNode: { value: null, writable: true, enumerable: false, configurable: true },
        style: { value: createStyleProxy(), writable: true, enumerable: false, configurable: true }
      });
      if (this.tagName === 'CANVAS') {
        createCanvasMock(this);
      }
    }
    get id() { return this.attributes.id || ''; }
    set id(v) { this.attributes.id = String(v); }
    get title() { return this.attributes.title || ''; }
    set title(v) { this.attributes.title = String(v); }
    get childNodes() { return this.children; }
    get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
    get isConnected() {
      let cur = this;
      while (cur) {
        if (cur === htmlEl) return true;
        cur = cur.parentNode;
      }
      return false;
    }
    get textContent() {
      if (this.children.length) return this.children.map(c => c.textContent).join('');
      return this._textContent;
    }
    set textContent(v) { this._textContent = v == null ? '' : String(v); this.children = []; }
    get value() { return this._value; }
    set value(v) { this._value = v == null ? '' : String(v); }
    get classList() {
      const self = this;
      return {
        contains: c => self.className.split(/\s+/).filter(Boolean).includes(c),
        add: (...cs) => {
          const s = new Set(self.className.split(/\s+/).filter(Boolean));
          cs.forEach(c => c && s.add(c));
          self.className = Array.from(s).join(' ');
        },
        remove: (...cs) => {
          const s = new Set(self.className.split(/\s+/).filter(Boolean));
          cs.forEach(c => s.delete(c));
          self.className = Array.from(s).join(' ');
        },
        toggle: (c, force) => {
          const s = new Set(self.className.split(/\s+/).filter(Boolean));
          if (force === undefined) { if (s.has(c)) s.delete(c); else s.add(c); }
          else if (force) s.add(c);
          else s.delete(c);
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
    getAttribute(k) {
      if (k === 'class') return this.className;
      return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null;
    }
    removeAttribute(k) {
      delete this.attributes[k];
      if (k === 'hidden') this.hidden = false;
      if (k === 'disabled') this.disabled = false;
    }
    matches(sel) {
      const parts = String(sel || '').split(',').map(s => s.trim()).filter(Boolean);
      return parts.some(p => matchSimple(this, p));
    }
    closest(sel) {
      let cur = this;
      while (cur && cur.nodeType === 1) {
        if (cur.matches(sel)) return cur;
        cur = cur.parentNode;
      }
      return null;
    }
    appendChild(child) {
      if (!child) return null;
      if (typeof child === 'string') child = createTextNode(child);
      if (child.parentNode) child.parentNode.removeChild(child);
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    insertBefore(child, ref) {
      if (!ref) return this.appendChild(child);
      if (child.parentNode) child.parentNode.removeChild(child);
      const idx = this.children.indexOf(ref);
      child.parentNode = this;
      if (idx < 0) this.children.push(child);
      else this.children.splice(idx, 0, child);
      return child;
    }
    removeChild(child) {
      const idx = this.children.indexOf(child);
      if (idx >= 0) { this.children.splice(idx, 1); child.parentNode = null; }
      return child;
    }
    remove() { if (this.parentNode) this.parentNode.removeChild(this); }
    contains(other) {
      let cur = other;
      while (cur) { if (cur === this) return true; cur = cur.parentNode; }
      return false;
    }
    focus() { activeEl = this; }
    blur() { if (activeEl === this) activeEl = null; }
    getBoundingClientRect() {
      if (this._customRect) return Object.assign({}, this._customRect);
      if (this.classList.contains('sidebar')) return { left: 0, right: 220, top: 0, bottom: 900, width: 220, height: 900 };
      if (this.classList.contains('topbar')) return { left: 220, right: 1440, top: 0, bottom: 56, width: 1220, height: 56 };
      if (this.id === 'view') return { left: 220, right: 1440, top: 56, bottom: 2000, width: 1220, height: 1944 };
      if (this.id === 'scratchpadPanel' || this.classList.contains('scratchpad-panel')) {
        return { left: 980, right: 1440, top: 56, bottom: 900, width: 460, height: 844 };
      }
      if (this.classList.contains('scratchpad-stage') || this.classList.contains('scratchpad-canvas') || this.classList.contains('scratchpad-live-canvas') || this.classList.contains('scratchpad-viewport')) {
        return { left: 980, right: 1440, top: 96, bottom: 860, width: 460, height: 764 };
      }
      return { left: 0, right: 460, top: 0, bottom: 600, width: 460, height: 600 };
    }
    addEventListener(type, fn) {
      (this.listeners[type] || (this.listeners[type] = [])).push(fn);
    }
    removeEventListener(type, fn) {
      if (!this.listeners[type]) return;
      this.listeners[type] = this.listeners[type].filter(f => f !== fn);
    }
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
    querySelectorAll(sel) {
      const parts = String(sel || '').split(',').map(s => s.trim()).filter(Boolean);
      const out = [];
      const walk = (n) => {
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
    const tokens = sel.split(/\s+/).filter(Boolean);
    const leaf = tokens[tokens.length - 1];
    let rest = leaf;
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
        if (val == null) return false;
        if (m[2] !== undefined && val !== m[2]) return false;
        rest = rest.slice(m[0].length);
      } else {
        return false;
      }
    }
    return true;
  }

  function createTextNode(text) {
    return Object.defineProperties({ nodeType: 3, textContent: String(text == null ? '' : text) }, {
      ownerDocument: { value: null, writable: true, enumerable: false, configurable: true },
      parentNode: { value: null, writable: true, enumerable: false, configurable: true }
    });
  }

  const htmlEl = new DomNode('html');
  htmlEl.setAttribute('data-theme', 'light');
  htmlEl.clientWidth = 1440;
  htmlEl.clientHeight = 900;
  const bodyEl = new DomNode('body');
  htmlEl.appendChild(bodyEl);

  const appEl = new DomNode('div'); appEl.id = 'app';
  const sidebarEl = new DomNode('aside'); sidebarEl.className = 'sidebar';
  const topbarEl = new DomNode('header'); topbarEl.className = 'topbar';
  const annotBtn = new DomNode('button'); annotBtn.id = 'annotateBtn'; annotBtn.hidden = true;
  const scratchBtn = new DomNode('button'); scratchBtn.id = 'scratchpadBtn'; scratchBtn.hidden = true;
  const askAiBtn = new DomNode('button'); askAiBtn.id = 'askAiBtn'; askAiBtn.hidden = true;
  topbarEl.appendChild(annotBtn);
  topbarEl.appendChild(scratchBtn);
  topbarEl.appendChild(askAiBtn);
  const viewEl = new DomNode('main'); viewEl.id = 'view';
  const readingRoot = new DomNode('div'); readingRoot.className = 'science-reading';
  const qCard = new DomNode('section');
  qCard.className = 'physics-question';
  qCard.setAttribute('data-question-id', 'Q-PHY-01');
  qCard._customRect = { left: 260, top: 180, right: 980, bottom: 520, width: 720, height: 340 };
  const figBox = new DomNode('figure');
  figBox.className = 'question-figure';
  figBox._customRect = { left: 300, top: 240, right: 700, bottom: 440, width: 400, height: 200 };
  const figImg = new DomNode('img');
  figImg._customRect = { left: 300, top: 240, right: 700, bottom: 440, width: 400, height: 200 };
  figBox.appendChild(figImg);
  qCard.appendChild(figBox);
  readingRoot.appendChild(qCard);
  viewEl.appendChild(readingRoot);
  appEl.appendChild(sidebarEl);
  appEl.appendChild(topbarEl);
  appEl.appendChild(viewEl);
  bodyEl.appendChild(appEl);

  let hitTarget = qCard;
  const scrollCalls = [];

  const docListeners = Object.create(null);
  const document = {
    documentElement: htmlEl,
    body: bodyEl,
    get activeElement() { return activeEl; },
    createElement: (tag) => new DomNode(tag),
    createElementNS: (_ns, tag) => new DomNode(tag),
    createTextNode,
    getElementById: (id) => htmlEl.querySelector('#' + id),
    querySelector: (sel) => htmlEl.querySelector(sel),
    querySelectorAll: (sel) => htmlEl.querySelectorAll(sel),
    elementFromPoint: () => hitTarget,
    addEventListener: (type, fn) => { (docListeners[type] || (docListeners[type] = [])).push(fn); },
    removeEventListener: (type, fn) => {
      if (!docListeners[type]) return;
      docListeners[type] = docListeners[type].filter(f => f !== fn);
    },
    dispatchEvent: (evt) => {
      let stopped = false;
      evt.preventDefault = evt.preventDefault || (() => { evt.defaultPrevented = true; });
      evt.stopPropagation = evt.stopPropagation || (() => {});
      evt.stopImmediatePropagation = () => { stopped = true; };
      const list = (docListeners[evt.type] || []).slice();
      for (const fn of list) {
        if (stopped) break;
        fn.call(document, evt);
      }
      return !evt.defaultPrevented;
    }
  };

  const lsBacking = sharedLocalStorage || Object.create(null);
  const localStorage = {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(lsBacking, k) ? lsBacking[k] : null),
    setItem: (k, v) => { lsBacking[k] = String(v); },
    removeItem: (k) => { delete lsBacking[k]; },
    _raw: lsBacking
  };

  const toasts = [];
  const UI = {
    h(spec, attrs, children) {
      if (Array.isArray(attrs) || attrs instanceof DomNode || typeof attrs === 'string') {
        children = attrs; attrs = null;
      }
      const m = /^([a-zA-Z0-9-]+)?(.*)$/.exec(spec || 'div');
      const el = document.createElement(m[1] || 'div');
      const rest = m[2] || '';
      const idM = /#([a-zA-Z0-9_-]+)/.exec(rest);
      if (idM) el.id = idM[1];
      const cls = rest.replace(/#[a-zA-Z0-9_-]+/g, '').split('.').filter(Boolean);
      if (cls.length) el.className = cls.join(' ');
      if (attrs) {
        Object.keys(attrs).forEach(k => {
          const v = attrs[k];
          if (v == null || v === false) return;
          if (k === 'text') el.textContent = String(v);
          else if (k === 'hidden') el.hidden = !!v;
          else if (k === 'disabled') el.disabled = !!v;
          else if (k.startsWith('on') && typeof v === 'function') {
            el[k] = v;
            el.addEventListener(k.slice(2).toLowerCase(), v);
          } else {
            el.setAttribute(k, v === true ? '' : String(v));
          }
        });
      }
      if (children != null) {
        (Array.isArray(children) ? children : [children]).forEach(c => {
          if (c == null || c === false) return;
          el.appendChild(typeof c === 'string' ? createTextNode(c) : c);
        });
      }
      return el;
    },
    clear(el) { if (el) { el.children = []; el._textContent = ''; } },
    append(el, nodes) { (Array.isArray(nodes) ? nodes : [nodes]).forEach(n => n && el.appendChild(n)); },
    toast(msg) { toasts.push(String(msg)); }
  };

  const storeState = { ui: {}, settings: { theme: 'light' }, progress: {} };
  const Store = {
    get: () => storeState,
    save: () => ({ ok: true }),
    flush: () => Promise.resolve({ ok: true, pending: false }),
    subscribe: () => {}
  };

  let curPage = 'subjectStudy';
  let curCourse = { key: 'math:MATH-ALG-0001', subject: 'math', id: 'MATH-ALG-0001', title: '集合的概念与表示' };
  let assistOpen = false;
  let assistOpenedWith = null;

  const StudySupport = {
    current: () => curCourse,
    doubts: () => [],
    allDoubts: () => []
  };

  const StudyAssist = {
    identity: () => (curCourse ? 'subjectStudy:' + curCourse.key : ''),
    isOpen: () => assistOpen,
    hasPopup: () => false,
    open: () => {
      if (sandbox.Scratchpad && sandbox.Scratchpad.isOpen()) sandbox.Scratchpad.close();
      if (sandbox.Scratchpad && typeof sandbox.Scratchpad.pauseAnnotate === 'function') sandbox.Scratchpad.pauseAnnotate();
      assistOpen = true;
    },
    close: () => { assistOpen = false; },
    openWithImageDataUrl: (dataUrl, name, prompt) => {
      assistOpen = true;
      assistOpenedWith = { dataUrl, name, prompt };
      return true;
    }
  };

  const winListeners = Object.create(null);
  const sandbox = {
    window: null,
    document,
    localStorage,
    UI,
    Store,
    StudySupport,
    StudyAssist,
    addEventListener: (type, fn) => { (winListeners[type] || (winListeners[type] = [])).push(fn); },
    removeEventListener: (type, fn) => {
      if (!winListeners[type]) return;
      winListeners[type] = winListeners[type].filter(f => f !== fn);
    },
    dispatchWindowEvent: (evt) => {
      const list = (winListeners[evt.type] || []).slice();
      for (const fn of list) fn.call(sandbox, evt);
    },
    Subjects: {
      registry: {
        math: { name: '数学' },
        physics: { name: '物理' },
        english: { name: '英语' }
      },
      active: () => (curCourse ? curCourse.subject : 'math')
    },
    App: {
      current: () => curPage,
      go: (p) => { curPage = p; }
    },
    StudyFlow: { plan: () => ({ items: [] }), done: () => false },
    innerWidth: 1440,
    innerHeight: 900,
    devicePixelRatio: 2,
    scrollBy: (dx, dy) => { scrollCalls.push({ dx, dy }); },
    setTimeout: sandboxSetTimeout,
    clearTimeout: sandboxClearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    requestAnimationFrame: (fn) => { fn(Date.now()); return 1; },
    cancelAnimationFrame: () => {},
    console,
    Date,
    Math,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    WeakMap,
    Set,
    Map,
    Promise,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    __DISABLE_FOCUS_WELCOME__: true
  };
  sandbox.window = sandbox;

  // 按 index.html 顺序模拟注册 StudyAssist ESC -> Scratchpad -> FocusMode
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && assistOpen) {
      e.preventDefault();
      e.stopImmediatePropagation();
      StudyAssist.close();
    }
  });

  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/ui/page-lifecycle.js'), 'utf8'), sandbox, { filename: 'page-lifecycle.js' });
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/ui/ink-session.js'), 'utf8'), sandbox, { filename: 'ink-session.js' });
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/ui/ink-engine.js'), 'utf8'), sandbox, { filename: 'ink-engine.js' });
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/ui/scratchpad-render.js'), 'utf8'), sandbox, { filename: 'scratchpad-render.js' });
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/ui/scratchpad-anchors.js'), 'utf8'), sandbox, { filename: 'scratchpad-anchors.js' });
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/ui/page-annotator.js'), 'utf8'), sandbox, { filename: 'page-annotator.js' });
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/ui/scratchpad.js'), 'utf8'), sandbox, { filename: 'scratchpad.js' });
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/ui/focus-mode.js'), 'utf8'), sandbox, { filename: 'focus-mode.js' });

  return {
    sandbox,
    document,
    localStorage,
    toasts,
    storeState,
    setPage(p) { curPage = p; },
    setCourse(c) { curCourse = c; },
    getAssistOpen: () => assistOpen,
    getAssistOpenedWith: () => assistOpenedWith,
    setFocus(el) { activeEl = el; },
    setHitTarget(el) { hitTarget = el; },
    qCard,
    figBox,
    figImg,
    scrollCalls,
    runTimers(minMs) {
      const entries = Array.from(pendingTimers.entries());
      for (const [id, item] of entries) {
        if (minMs != null && item.ms < minMs) continue;
        pendingTimers.delete(id);
        item.fn();
      }
    }
  };
}

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('PASS:', name);
}

test('1. Alt+S 快捷键一键开关（含输入框内直呼 + IME/repeat 拦截 + 暂停遮罩保护）', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  sandbox.Scratchpad.onPageRendered();

  // 初始关闭；上课页顶栏入口显示
  assert.equal(sandbox.Scratchpad.isOpen(), false);
  assert.equal(document.getElementById('scratchpadBtn').hidden, false);

  // 光标在输入框里按 Alt+S 依然可以秒呼出
  const input = document.createElement('input');
  document.body.appendChild(input);
  env.setFocus(input);
  document.dispatchEvent({ type: 'keydown', key: 's', code: 'KeyS', altKey: true });
  assert.equal(sandbox.Scratchpad.isOpen(), true);

  // repeat 按键不反复闪切
  document.dispatchEvent({ type: 'keydown', key: 's', code: 'KeyS', altKey: true, repeat: true });
  assert.equal(sandbox.Scratchpad.isOpen(), true);

  // IME 组合态拦截
  document.dispatchEvent({ type: 'keydown', key: 's', code: 'KeyS', altKey: true, isComposing: true });
  assert.equal(sandbox.Scratchpad.isOpen(), true);

  // 再按 Alt+S 收起
  document.dispatchEvent({ type: 'keydown', key: 's', code: 'KeyS', altKey: true });
  assert.equal(sandbox.Scratchpad.isOpen(), false);

  // 专注暂停遮罩打开时按 Alt+S 不打断暂停界面
  sandbox.FocusMode.enter({ fullscreen: false });
  sandbox.FocusMode.openPause();
  assert.equal(sandbox.FocusMode.isPaused(), true);
  document.dispatchEvent({ type: 'keydown', key: 's', code: 'KeyS', altKey: true });
  assert.equal(sandbox.Scratchpad.isOpen(), false);
  sandbox.FocusMode.closePause();
  sandbox.FocusMode.exit();
});

test('2. ESC 分层优先级：StudyAssist -> Scratchpad -> FocusMode 暂停遮罩', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  sandbox.Scratchpad.onPageRendered();
  sandbox.FocusMode.enter({ fullscreen: false });
  assert.equal(sandbox.FocusMode.isActive(), true);
  assert.equal(sandbox.FocusMode.isPaused(), false);

  // 悬浮专注微条已包含草稿纸按钮
  const focusScratchBtn = document.getElementById('focusScratchBtn');
  assert.ok(focusScratchBtn, '专注悬浮微条应渲染草稿纸按钮');

  // 1) 打开草稿纸后按 ESC：优先关闭草稿纸，绝不进入专注暂停
  sandbox.Scratchpad.open();
  assert.equal(sandbox.Scratchpad.isOpen(), true);
  document.dispatchEvent({ type: 'keydown', key: 'Escape', keyCode: 27 });
  assert.equal(sandbox.Scratchpad.isOpen(), false);
  assert.equal(sandbox.FocusMode.isPaused(), false);

  // 2) 草稿纸与问 AI 都关着时再按 ESC：进入专注暂停
  document.dispatchEvent({ type: 'keydown', key: 'Escape', keyCode: 27 });
  assert.equal(sandbox.FocusMode.isPaused(), true);
  sandbox.FocusMode.closePause();
  sandbox.FocusMode.exit();
});

test('3. 右侧分屏让位 + 底部抽屉切换 + 与问 AI 面板互斥', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  sandbox.Scratchpad.onPageRendered();

  // 先打开问 AI，再打开草稿纸 -> 自动互斥关闭问 AI
  sandbox.StudyAssist.open();
  assert.equal(env.getAssistOpen(), true);
  sandbox.Scratchpad.open();
  assert.equal(env.getAssistOpen(), false);
  assert.equal(sandbox.Scratchpad.isOpen(), true);

  // 默认右侧分屏且正文同步让位
  assert.equal(document.body.classList.contains('scratchpad-open'), true);
  assert.equal(document.body.classList.contains('scratchpad-dock-right'), true);
  assert.equal(document.body.classList.contains('scratchpad-shift'), true);
  assert.equal(document.documentElement.style.getPropertyValue('--scratchpad-width'), '460px');

  // 一键切到底部抽屉分屏
  sandbox.Scratchpad.toggleDock();
  assert.equal(sandbox.Scratchpad.getState().dock, 'bottom');
  assert.equal(document.body.classList.contains('scratchpad-dock-bottom'), true);
  assert.equal(document.body.classList.contains('scratchpad-shift'), false);
  assert.equal(document.documentElement.style.getPropertyValue('--scratchpad-height'), '320px');

  // 打开问 AI -> 自动关闭草稿纸并清理 body 让位 class
  sandbox.StudyAssist.open();
  assert.equal(sandbox.Scratchpad.isOpen(), false);
  assert.equal(document.body.classList.contains('scratchpad-open'), false);
});

test('4. 画布工具快切、撤销/重做、清空可撤回与多页翻页', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.open();

  // 单键工具切换（焦点不在输入框时）
  env.setFocus(null);
  document.dispatchEvent({ type: 'keydown', key: 'a' });
  assert.equal(sandbox.Scratchpad.getState().tool, 'arrow');
  document.dispatchEvent({ type: 'keydown', key: 'e' });
  assert.equal(sandbox.Scratchpad.getState().tool, 'eraser');
  document.dispatchEvent({ type: 'keydown', key: ']' });
  assert.equal(sandbox.Scratchpad.getState().size, 2);
  document.dispatchEvent({ type: 'keydown', key: '[' });
  assert.equal(sandbox.Scratchpad.getState().size, 1);

  // 光标在输入框中时单键不误切工具
  const ta = document.createElement('textarea');
  document.body.appendChild(ta);
  env.setFocus(ta);
  document.dispatchEvent({ type: 'keydown', key: 'p' });
  assert.equal(sandbox.Scratchpad.getState().tool, 'eraser');
  env.setFocus(null);

  // 绘制、撤销、重做、清空可撤回
  sandbox.Scratchpad._addStrokeForTest({ tool: 'pen', color: 'ink', width: 3, points: [[10, 10], [50, 50]] });
  sandbox.Scratchpad._addStrokeForTest({ tool: 'arrow', color: 'red', width: 3, x1: 20, y1: 20, x2: 120, y2: 20 });
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 2);

  document.dispatchEvent({ type: 'keydown', key: 'z', ctrlKey: true });
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 1);
  document.dispatchEvent({ type: 'keydown', key: 'y', ctrlKey: true });
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 2);

  // 清空后按 Ctrl+Z 立即恢复
  sandbox.Scratchpad.clearPage();
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 0);
  sandbox.Scratchpad.undo();
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 2);

  // 多页管理
  sandbox.Scratchpad.addPage();
  assert.equal(sandbox.Scratchpad.getState().pageCount, 2);
  assert.equal(sandbox.Scratchpad.getState().pageIndex, 1);
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 0);
  sandbox.Scratchpad.goPage(0);
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 2);
  sandbox.Scratchpad.goPage(1);
  sandbox.Scratchpad.deleteCurrentPage();
  assert.equal(sandbox.Scratchpad.getState().pageCount, 1);
});

test('5. 按当前课程自动暂存（切课隔离、回旧课还原、模拟刷新恢复、不污染 Store）', () => {
  const sharedLs = Object.create(null);
  const env = createDomEnv(sharedLs);
  const { sandbox } = env;

  // 课程 A（数学）
  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.open();
  sandbox.Scratchpad._addStrokeForTest({ tool: 'pen', color: 'ink', width: 3, points: [[1, 1], [20, 20]] });
  sandbox.Scratchpad._addStrokeForTest({ tool: 'line', color: 'blue', width: 3, x1: 0, y1: 10, x2: 80, y2: 10 });
  sandbox.Scratchpad.flushSave();
  assert.equal(sandbox.Scratchpad.getState().contextKey, 'math:MATH-ALG-0001');
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 2);

  // 切到课程 B（物理）-> 自动给干净新纸
  env.setCourse({ key: 'physics:PHY-MECH-0001', subject: 'physics', id: 'PHY-MECH-0001', title: '匀变速直线运动' });
  sandbox.Scratchpad.onPageRendered();
  assert.equal(sandbox.Scratchpad.getState().contextKey, 'physics:PHY-MECH-0001');
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 0);

  // 课程 B 画 1 笔并立即暂存
  sandbox.Scratchpad._addStrokeForTest({ tool: 'arrow', color: 'red', width: 3, x1: 10, y1: 10, x2: 90, y2: 10 });
  sandbox.Scratchpad.flushSave();

  // 切回课程 A -> 准确恢复 2 笔
  env.setCourse({ key: 'math:MATH-ALG-0001', subject: 'math', id: 'MATH-ALG-0001', title: '集合的概念与表示' });
  sandbox.Scratchpad.onPageRendered();
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 2);

  // 模拟刷新页面（全新 VM，同一份 localStorage）
  const env2 = createDomEnv(sharedLs);
  env2.sandbox.Scratchpad.onPageRendered();
  env2.sandbox.Scratchpad.open();
  assert.equal(env2.sandbox.Scratchpad.getState().contextKey, 'math:MATH-ALG-0001');
  assert.equal(env2.sandbox.Scratchpad.getState().strokeCount, 2);

  // 清空课程 A 后从存储中移除空桶，不留垃圾
  env2.sandbox.Scratchpad.clearPage();
  env2.sandbox.Scratchpad.flushSave();
  const stored = JSON.parse(sharedLs['gk.scratchpad.v1']);
  assert.equal(Object.prototype.hasOwnProperty.call(stored.courses, 'math:MATH-ALG-0001'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(stored.courses, 'physics:PHY-MECH-0001'), true);

  // 确认完全不污染 Store 主库（SCHEMA=4 隔离）
  assert.deepEqual(env.storeState.progress, {});
  assert.equal(Object.prototype.hasOwnProperty.call(env.storeState, 'scratchpad'), false);
});

test('6. 一键「发给 AI」导出高亮宣纸 PNG 并联动 StudyAssist.openWithImageDataUrl', () => {
  const env = createDomEnv();
  const { sandbox } = env;
  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.open();

  // 空白时发给 AI 拦截并提示
  assert.equal(sandbox.Scratchpad.sendToAi(), false);

  // 写一笔后发给 AI -> 关闭草稿纸、拉起问 AI 并附带 PNG DataURL
  sandbox.Scratchpad._addStrokeForTest({ tool: 'pen', color: 'ink', width: 3, points: [[15, 20], [85, 60]] });
  assert.equal(sandbox.Scratchpad.sendToAi(), true);
  assert.equal(sandbox.Scratchpad.isOpen(), false);
  assert.equal(env.getAssistOpen(), true);
  const payload = env.getAssistOpenedWith();
  assert.ok(payload && payload.dataUrl.startsWith('data:image/png;base64,'));
  assert.ok(payload.name.includes('草稿纸-第1页.png'));
  assert.ok(payload.prompt.includes('草稿纸'));
});

test('7. index.html 与 CSS 静态契约（顺序、[hidden] 守卫、专注浮条让位、reduced-motion）', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const spCss = fs.readFileSync(path.join(root, 'css/scratchpad.css'), 'utf8');
  const fmCss = fs.readFileSync(path.join(root, 'css/focus-mode.css'), 'utf8');

  assert.ok(html.includes('css/scratchpad.css?v='), 'index.html 应加载 css/scratchpad.css');
  assert.ok(html.includes('id="scratchpadBtn"'), 'index.html 顶栏应包含 #scratchpadBtn');
  const idxAssist = html.indexOf('js/ui/study-assist.js');
  const idxScratch = html.indexOf('js/ui/scratchpad.js');
  const idxFocus = html.indexOf('js/ui/focus-mode.js');
  assert.ok(idxAssist > 0 && idxScratch > idxAssist && idxFocus > idxScratch, 'script 顺序应满足 study-assist -> scratchpad -> focus-mode（保证 ESC 分层消费顺序）');

  assert.ok(/\.scratchpad-panel\[hidden\][\s\S]*display:\s*none\s*!important/.test(spCss), 'scratchpad.css 必须具备 [hidden] !important 守卫');
  assert.ok(/\.scratchpad-annot-bar\[hidden\][\s\S]*display:\s*none\s*!important/.test(spCss), 'scratchpad.css 必须具备原题悬浮条 [hidden] !important 守卫');
  assert.ok(/\.scratchpad-compact-btn\[hidden\][\s\S]*display:\s*none\s*!important/.test(spCss), 'scratchpad.css 必须具备折叠胶囊 [hidden] !important 守卫');
  assert.ok(/\.scratchpad-hint\[hidden\][\s\S]*display:\s*none\s*!important/.test(spCss), 'scratchpad.css 必须具备快捷键轻提示 [hidden] !important 守卫');
  assert.ok(/\.scratchpad-annot-canvas\[hidden\][\s\S]*display:\s*none\s*!important/.test(spCss), 'scratchpad.css 必须具备原题画布 [hidden] !important 守卫');
  assert.ok(html.includes('id="annotateBtn"'), 'index.html 顶栏应包含 #annotateBtn');
  assert.ok(spCss.includes('@media (prefers-reduced-motion: reduce)'), 'scratchpad.css 必须具备减弱动态降级');
  assert.ok(fmCss.includes('body.focus-mode-active.scratchpad-open.scratchpad-shift.scratchpad-dock-right .focus-floating-bar'), 'focus-mode.css 必须包含草稿纸展开时专注浮条同频让位规则');
});

test('8. Alt+Shift+A 原题透明批注、V 键常驻切换、ESC 一步收起与收起后笔迹只读保留 + 显隐开关', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  sandbox.Scratchpad.onPageRendered();
  sandbox.FocusMode.enter({ fullscreen: false });

  // 顶栏与专注浮条均出现原题批注入口
  assert.equal(document.getElementById('annotateBtn').hidden, false);
  const focusAnnotBtn = document.getElementById('focusAnnotateBtn');
  assert.ok(focusAnnotBtn, '专注悬浮微条应渲染原题批注按钮');

  // Alt+A 已让位给 K2 开关问 AI，不应误触原题批注条
  document.dispatchEvent({ type: 'keydown', key: 'a', code: 'KeyA', altKey: true });
  assert.equal(sandbox.Scratchpad.getState().annotBarOpen, false);

  // Alt+Shift+A 一键打开原题批注悬浮条并进入画笔态
  document.dispatchEvent({ type: 'keydown', key: 'A', code: 'KeyA', altKey: true, shiftKey: true });
  assert.equal(sandbox.Scratchpad.getState().annotBarOpen, true);
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'draw');
  const annotCanvas = document.getElementById('scratchpadAnnotCanvas');
  const annotBar = document.getElementById('scratchpadAnnotBar');
  assert.equal(annotCanvas.hidden, false);
  assert.equal(annotCanvas.classList.contains('is-drawing'), true);
  assert.equal(annotBar.hidden, false);
  assert.ok(annotBar.textContent.includes('V'), '答题按钮上应直接印出 V 快捷键字样');

  // 画一笔原题批注
  sandbox.Scratchpad._addAnnotStrokeForTest({
    tool: 'arrow', color: 'red', width: 3,
    anchor: { kind: 'question', key: 'Q-PHY-01', norm: false },
    x1: 20, y1: 30, x2: 120, y2: 30
  });
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 1);

  // V 键常驻切到答题穿透态，再按 V 或 P 键切回画笔态
  document.dispatchEvent({ type: 'keydown', key: 'v' });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'passthrough');
  assert.equal(annotCanvas.classList.contains('is-drawing'), false);
  document.dispatchEvent({ type: 'keydown', key: 'v' });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'draw');
  document.dispatchEvent({ type: 'keydown', key: 'v' });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'passthrough');
  document.dispatchEvent({ type: 'keydown', key: 'p' });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'draw');

  // 一次 ESC 直接收起原题批注层（不再两段式），笔迹保持只读穿透显示，且不触发专注暂停
  document.dispatchEvent({ type: 'keydown', key: 'Escape', keyCode: 27 });
  assert.equal(sandbox.Scratchpad.getState().annotBarOpen, false);
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'off');
  assert.equal(annotBar.hidden, true);
  assert.equal(annotCanvas.hidden, false);
  assert.equal(annotCanvas.classList.contains('is-drawing'), false);
  assert.equal(sandbox.FocusMode.isPaused(), false);

  // 小眼睛显隐开关：隐藏后画布隐去，再次开启立刻复现（数据不丢）
  assert.equal(sandbox.Scratchpad.toggleAnnotVisible(), false);
  assert.equal(annotCanvas.hidden, true);
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 1);
  assert.equal(sandbox.Scratchpad.toggleAnnotVisible(), true);
  assert.equal(annotCanvas.hidden, false);

  // 再按一次 ESC（所有图层已收起）：正常进入专注暂停
  document.dispatchEvent({ type: 'keydown', key: 'Escape', keyCode: 27 });
  assert.equal(sandbox.FocusMode.isPaused(), true);
  sandbox.FocusMode.closePause();
  sandbox.FocusMode.exit();
});

test('9. 两个独立图层共存（Alt+S 不吞并批注条、批注条约束在左侧题区、独立撤销重做、问 AI 暂停批注保留只读）', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  sandbox.Scratchpad.onPageRendered();

  // 先开右侧草稿纸 -> 原题批注未开（独立图层）
  sandbox.Scratchpad.open();
  assert.equal(sandbox.Scratchpad.isOpen(), true);
  assert.equal(sandbox.Scratchpad.getState().annotBarOpen, false);
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'off');

  // 再按 Alt+Shift+A 开启原题批注 -> 批注条正常显示（不被吞并），并约束在草稿纸左侧题目区内
  document.dispatchEvent({ type: 'keydown', key: 'A', code: 'KeyA', altKey: true, shiftKey: true });
  assert.equal(sandbox.Scratchpad.isOpen(), true);
  assert.equal(sandbox.Scratchpad.getState().annotBarOpen, true);
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'draw');
  const annotBar = document.getElementById('scratchpadAnnotBar');
  assert.equal(annotBar.hidden, false);
  assert.equal(document.getElementById('scratchpadAnnotCanvas').classList.contains('is-drawing'), true);
  // 视口 1440，侧栏 220，右侧草稿纸 460 -> 左侧题区宽 760，中心 x = 220 + 380 = 600
  assert.equal(annotBar.style.left, '600px');

  // Alt+S 关掉草稿纸 -> 原题批注不受影响，仍保持开启
  document.dispatchEvent({ type: 'keydown', key: 's', code: 'KeyS', altKey: true });
  assert.equal(sandbox.Scratchpad.isOpen(), false);
  assert.equal(sandbox.Scratchpad.getState().annotBarOpen, true);
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'draw');

  // 再按 Alt+S 打开草稿纸 -> 依然不吞并批注条
  document.dispatchEvent({ type: 'keydown', key: 's', code: 'KeyS', altKey: true });
  assert.equal(sandbox.Scratchpad.isOpen(), true);
  assert.equal(sandbox.Scratchpad.getState().annotBarOpen, true);
  assert.equal(annotBar.hidden, false);

  // 分别在白板和原题各写 1 笔，Ctrl+Z 优先撤回最后编辑的画布（原题）
  sandbox.Scratchpad._addStrokeForTest({ tool: 'pen', color: 'ink', width: 3, points: [[10, 10], [50, 50]] });
  sandbox.Scratchpad._addAnnotStrokeForTest({ tool: 'line', color: 'blue', width: 3, x1: 10, y1: 20, x2: 90, y2: 20 });
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 1);
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 1);
  assert.equal(sandbox.Scratchpad.getState().lastEditedSurface, 'page');

  document.dispatchEvent({ type: 'keydown', key: 'z', ctrlKey: true });
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 0);
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 1);
  document.dispatchEvent({ type: 'keydown', key: 'y', ctrlKey: true });
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 1);

  // 打开「问 AI」-> 自动关闭白板并暂停原题画笔，但原题笔迹保持只读显示
  sandbox.StudyAssist.open();
  assert.equal(sandbox.Scratchpad.isOpen(), false);
  assert.equal(sandbox.Scratchpad.getState().annotBarOpen, false);
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'off');
  assert.equal(document.getElementById('scratchpadAnnotCanvas').hidden, false);
  assert.equal(document.getElementById('scratchpadAnnotCanvas').classList.contains('is-drawing'), false);
});

test('10. 区块锚定与滚动投影（题卡/配图归一化锚定 + 展开解析位移同步 + 画笔态滚轮透传）', () => {
  const env = createDomEnv();
  const { sandbox, document, qCard, figImg, scrollCalls } = env;
  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.openAnnotate('draw');
  sandbox.Scratchpad.setTool('line');

  const annotCanvas = document.getElementById('scratchpadAnnotCanvas');
  const ctx = annotCanvas.getContext('2d');

  // 1) 在配图上画一条直线（figImg 位于 left:300, top:240, width:400, height:200）
  env.setHitTarget(figImg);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 1, clientX: 400, clientY: 290 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 1, clientX: 600, clientY: 390 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 1 });
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 1);
  sandbox.Scratchpad.flushSave();

  const stored = JSON.parse(env.localStorage.getItem('gk.scratchpad.annot.v1'));
  const stFig = stored.courses['math:MATH-ALG-0001'].strokes[0];
  assert.equal(stFig.anchor.kind, 'figure');
  assert.equal(stFig.anchor.key, 'q:Q-PHY-01:fig:0');
  assert.equal(stFig.anchor.norm, true);
  assert.equal(stFig.x1, 0.25); // (400-300)/400
  assert.equal(stFig.y1, 0.25); // (290-240)/200

  // 2) 模拟配图因侧栏缩放/滚动向下移动并缩小宽度 -> 文档流矢量层 #scratchpadAnnotSvg 坐标自动贴合新尺寸与新位置
  figImg._customRect = { left: 300, top: 340, right: 500, bottom: 440, width: 200, height: 100 };
  sandbox.Scratchpad.onPageRendered();
  // view left=220, top=56 -> 新起点相对 #view 应为 x=(300 + 0.25*200) - 220 = 130, y=(340 + 0.25*100) - 56 = 309
  const annotSvg = document.getElementById('scratchpadAnnotSvg');
  assert.ok(annotSvg && annotSvg.parentNode && annotSvg.parentNode.id === 'view', '原题批注矢量层应挂在 #view 文档流中');
  const lineEl = annotSvg.querySelector('line');
  assert.ok(lineEl, '重绘应在文档流 SVG 输出投影直线');
  assert.equal(Math.round(Number(lineEl.getAttribute('x1'))), 130);
  assert.equal(Math.round(Number(lineEl.getAttribute('y1'))), 309);

  // 3) 在题卡文字区画一笔 -> 自动锚定到 [data-question-id="Q-PHY-01"] 且非归一化像素偏移
  env.setHitTarget(qCard);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 2, clientX: 280, clientY: 200 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 2, clientX: 340, clientY: 220 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 2 });
  sandbox.Scratchpad.flushSave();
  const stored2 = JSON.parse(env.localStorage.getItem('gk.scratchpad.annot.v1'));
  const stQ = stored2.courses['math:MATH-ALG-0001'].strokes[1];
  assert.equal(stQ.anchor.kind, 'question');
  assert.equal(stQ.anchor.key, 'Q-PHY-01');
  assert.equal(stQ.anchor.norm, false);
  assert.equal(stQ.x1, 20); // 280 - 260
  assert.equal(stQ.y1, 20); // 200 - 180

  // 4) 画笔态滚动鼠标滚轮 -> 透传给 window.scrollBy 不锁死页面
  annotCanvas.dispatchEvent({ type: 'wheel', deltaX: 0, deltaY: 120, deltaMode: 0, clientX: 400, clientY: 300 });
  assert.equal(scrollCalls.length, 1);
  assert.equal(scrollCalls[0].dy, 120);
});

test('11. 绘王 H950P 数位板基础适配（高频 getCoalescedEvents、压感笔锋、硬件橡皮侧键、防右键弹窗）', () => {
  const env = createDomEnv();
  const { sandbox, document, qCard } = env;
  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.openAnnotate('draw');
  sandbox.Scratchpad.setTool('pen');
  env.setHitTarget(qCard);

  const annotCanvas = document.getElementById('scratchpadAnnotCanvas');

  // 1) 数位笔高频采样 + 压感点列采集
  annotCanvas.dispatchEvent({
    type: 'pointerdown', button: 0, pointerId: 10, pointerType: 'pen', pressure: 0.25, clientX: 300, clientY: 220
  });
  annotCanvas.dispatchEvent({
    type: 'pointermove', pointerId: 10, pointerType: 'pen', pressure: 0.85, clientX: 330, clientY: 230,
    getCoalescedEvents: () => [
      { pointerId: 10, pointerType: 'pen', pressure: 0.45, clientX: 310, clientY: 223 },
      { pointerId: 10, pointerType: 'pen', pressure: 0.65, clientX: 320, clientY: 226 },
      { pointerId: 10, pointerType: 'pen', pressure: 0.85, clientX: 330, clientY: 230 }
    ]
  });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 10, pointerType: 'pen' });
  sandbox.Scratchpad.flushSave();

  const stored = JSON.parse(env.localStorage.getItem('gk.scratchpad.annot.v1'));
  const penStroke = stored.courses['math:MATH-ALG-0001'].strokes[0];
  assert.equal(penStroke.points.length, 4, '应完整采集 getCoalescedEvents 中的全部高频采样点');
  assert.equal(penStroke.points[0].length, 3, '数位笔压感点应保留第 3 维压感系数');

  // 2) 数位笔硬件橡皮侧键（button=5 / buttons=32）直接整划擦除，且不篡改当前钢笔工具
  annotCanvas.dispatchEvent({
    type: 'pointerdown', button: 5, buttons: 32, pointerId: 11, pointerType: 'pen', clientX: 315, clientY: 225
  });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 11, pointerType: 'pen' });
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 0);
  assert.equal(sandbox.Scratchpad.getState().tool, 'pen', '硬件橡皮擦除后仍保持原钢笔工具');

  // 3) 画布右键菜单被拦截防误触
  const ctxEvt = { type: 'contextmenu' };
  annotCanvas.dispatchEvent(ctxEvt);
  assert.equal(ctxEvt.defaultPrevented, true);
});

test('12. 原题批注独立分桶持久化（切课隔离、刷新恢复、清空可撤回、不污染白板与 Store）', () => {
  const sharedLs = Object.create(null);
  const env = createDomEnv(sharedLs);
  const { sandbox } = env;

  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.openAnnotate('draw');
  sandbox.Scratchpad._addAnnotStrokeForTest({ tool: 'pen', color: 'teal', width: 3, points: [[10, 10], [40, 40]] });
  sandbox.Scratchpad.flushSave();
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 1);
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 0, '原题批注不得串入白板草稿');

  // 切课 -> 自动切到新课程干净原题
  env.setCourse({ key: 'physics:PHY-MECH-0001', subject: 'physics', id: 'PHY-MECH-0001', title: '匀变速直线运动' });
  sandbox.Scratchpad.onPageRendered();
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 0);

  // 切回原课 -> 精准恢复原题批注
  env.setCourse({ key: 'math:MATH-ALG-0001', subject: 'math', id: 'MATH-ALG-0001', title: '集合的概念与表示' });
  sandbox.Scratchpad.onPageRendered();
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 1);

  // 模拟刷新页面 -> 自动在只读穿透层还原批注
  const env2 = createDomEnv(sharedLs);
  env2.sandbox.Scratchpad.onPageRendered();
  assert.equal(env2.sandbox.Scratchpad.getState().annotStrokeCount, 1);
  assert.equal(env2.document.getElementById('scratchpadAnnotCanvas').hidden, false);

  // 清空后支持 Ctrl+Z 撤销；彻底清空并落盘后不留空桶垃圾
  env2.sandbox.Scratchpad.clearAnnotPage();
  assert.equal(env2.sandbox.Scratchpad.getState().annotStrokeCount, 0);
  env2.sandbox.Scratchpad.undoAnnot();
  assert.equal(env2.sandbox.Scratchpad.getState().annotStrokeCount, 1);
  env2.sandbox.Scratchpad.clearAnnotPage();
  env2.sandbox.Scratchpad.flushSave();
  const storedAnnot = JSON.parse(sharedLs['gk.scratchpad.annot.v1']);
  assert.equal(Object.prototype.hasOwnProperty.call(storedAnnot.courses, 'math:MATH-ALG-0001'), false);

  // 确认完全不污染 Store SCHEMA=4
  assert.deepEqual(env.storeState.progress, {});
  assert.equal(Object.prototype.hasOwnProperty.call(env.storeState, 'scratchpad'), false);
});

test('13. 跨画布连续橡皮擦（左题 ↔ 右纸不断笔擦除、双边各自可撤回、防快划漏擦、单开白板不误擦左题）', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  sandbox.Scratchpad.onPageRendered();

  // 开启「左题右纸」同开，并分别在左边原题与右边草稿纸各画一条竖线
  sandbox.Scratchpad.open();
  sandbox.Scratchpad.openAnnotate('draw');
  // 左题锚定在 qCard (left:260, top:180)，竖线局部 x=100, y=20..120 -> 视口 x=360, y=200..300
  sandbox.Scratchpad._addAnnotStrokeForTest({
    tool: 'line', color: 'red', width: 3,
    anchor: { kind: 'question', key: 'Q-PHY-01', norm: false },
    x1: 100, y1: 20, x2: 100, y2: 120
  });
  // 右纸画布 (left:980, top:96)，竖线局部 x=120, y=100..220 -> 视口 x=1100, y=196..316
  sandbox.Scratchpad._addStrokeForTest({
    tool: 'line', color: 'ink', width: 3,
    x1: 120, y1: 100, x2: 120, y2: 220
  });
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 1);
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 1);

  const annotCanvas = document.getElementById('scratchpadAnnotCanvas');
  const wbCanvas = document.querySelector('.scratchpad-canvas');
  const ring = document.getElementById('scratchpadEraserRing');

  // 1) 左题按下橡皮擦保持长按，直接横穿到右边草稿纸（且用大跨度快划检验线段插值不漏擦）
  sandbox.Scratchpad.setTool('eraser');
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 21, pointerType: 'mouse', clientX: 300, clientY: 250 });
  assert.equal(ring.hidden, false);
  // 一步从 300 划过 360（左题竖线）再一举跨到 1200（跳过右纸 1100 竖线），不松手
  annotCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 21, pointerType: 'mouse', clientX: 500, clientY: 250 });
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 0, '左题竖线应被快划插值准确擦除');
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 1);
  annotCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 21, pointerType: 'mouse', clientX: 1200, clientY: 250 });
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 0, '不松手拖到右边草稿纸时，右边竖线应同步擦除');
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 21, pointerType: 'mouse' });

  // 双边各自独立进入撤销栈：第一次 Ctrl+Z 恢复后擦的右边草稿，再一次恢复左边原题
  document.dispatchEvent({ type: 'keydown', key: 'z', ctrlKey: true });
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 1);
  sandbox.Scratchpad.undoAnnot();
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 1);

  // 2) 反向验证：从右边草稿纸按下橡皮保持长按，向左横穿回左题 -> 双边同样无缝擦除
  wbCanvas.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 22, pointerType: 'mouse', clientX: 1180, clientY: 250 });
  wbCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 22, pointerType: 'mouse', clientX: 300, clientY: 250 });
  wbCanvas.dispatchEvent({ type: 'pointerup', pointerId: 22, pointerType: 'mouse' });
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 0);
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 0);

  // 3) 保护校验：单开白板（未开左题可画）时，右纸擦除跨过边界不得误擦左题只读笔迹
  sandbox.Scratchpad.undo();
  sandbox.Scratchpad.undoAnnot();
  sandbox.Scratchpad.setAnnotMode('off');
  wbCanvas.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 23, pointerType: 'mouse', clientX: 1180, clientY: 250 });
  wbCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 23, pointerType: 'mouse', clientX: 300, clientY: 250 });
  wbCanvas.dispatchEvent({ type: 'pointerup', pointerId: 23, pointerType: 'mouse' });
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 0);
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 1, '左题未开启可画时不得被白板橡皮误擦');
});

test('14. 快捷手感增强（右键拖动临时跨屏擦除、E 键橡皮/原笔往返、选色回原笔、失焦防卡死）', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.open();
  sandbox.Scratchpad.openAnnotate('draw');

  // 1) 切荧光笔 -> 按 E 切橡皮 -> 再按 E 自动回到荧光笔
  document.dispatchEvent({ type: 'keydown', key: 'h' });
  assert.equal(sandbox.Scratchpad.getState().tool, 'highlighter');
  document.dispatchEvent({ type: 'keydown', key: 'e' });
  assert.equal(sandbox.Scratchpad.getState().tool, 'eraser');
  document.dispatchEvent({ type: 'keydown', key: 'e' });
  assert.equal(sandbox.Scratchpad.getState().tool, 'highlighter', '再按 E 应切回橡皮前的荧光笔');

  // 切橡皮后点击颜色 -> 也自动切回上一支绘图工具（荧光笔）
  document.dispatchEvent({ type: 'keydown', key: 'e' });
  sandbox.Scratchpad.setColor('red');
  assert.equal(sandbox.Scratchpad.getState().tool, 'highlighter');

  // 2) 保持荧光笔工具不变，直接在画布按住鼠标右键拖动即可临时跨屏擦除，松手仍是荧光笔
  sandbox.Scratchpad._addAnnotStrokeForTest({
    tool: 'line', color: 'red', width: 3,
    anchor: { kind: 'question', key: 'Q-PHY-01', norm: false },
    x1: 100, y1: 20, x2: 100, y2: 120
  });
  sandbox.Scratchpad._addStrokeForTest({
    tool: 'line', color: 'ink', width: 3,
    x1: 120, y1: 100, x2: 120, y2: 220
  });
  const annotCanvas = document.getElementById('scratchpadAnnotCanvas');
  const ring = document.getElementById('scratchpadEraserRing');
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 2, buttons: 2, pointerId: 30, pointerType: 'mouse', clientX: 300, clientY: 250 });
  assert.equal(ring.hidden, false);
  annotCanvas.dispatchEvent({ type: 'pointermove', buttons: 2, pointerId: 30, pointerType: 'mouse', clientX: 1180, clientY: 250 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 30, pointerType: 'mouse' });
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 0);
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 0);
  assert.equal(sandbox.Scratchpad.getState().tool, 'highlighter', '右键临时擦除松手后应保持原荧光笔');
  assert.equal(ring.hidden, true, '临时橡皮松手后应隐藏橡皮光圈');

  // 3) 窗口失焦自动结束未松手的指针并隐藏橡皮光圈，防止卡死
  sandbox.Scratchpad.setTool('eraser');
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 31, pointerType: 'mouse', clientX: 300, clientY: 250 });
  assert.equal(ring.hidden, false);
  sandbox.dispatchWindowEvent({ type: 'blur' });
  assert.equal(ring.hidden, true);
});

test('15. 按住空格临时答题、松开回到画笔（repeat 拦滚屏、失焦恢复、输入框放行）', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  sandbox.Scratchpad.onPageRendered();

  // 开启原题批注（画笔态）
  document.dispatchEvent({ type: 'keydown', key: 'A', code: 'KeyA', altKey: true, shiftKey: true });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'draw');

  // 按下空格 -> 临时进入答题态并拦截默认滚屏
  const spDown = { type: 'keydown', key: ' ', code: 'Space', keyCode: 32 };
  document.dispatchEvent(spDown);
  assert.equal(spDown.defaultPrevented, true);
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'passthrough');
  assert.equal(sandbox.Scratchpad.getState().spaceHoldActive, true);
  assert.equal(document.getElementById('scratchpadAnnotBar').classList.contains('is-space-hold'), true);

  // 长按 repeat 期间持续拦截默认滚屏
  const spRepeat = { type: 'keydown', key: ' ', code: 'Space', keyCode: 32, repeat: true };
  document.dispatchEvent(spRepeat);
  assert.equal(spRepeat.defaultPrevented, true);
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'passthrough');

  // 松开空格 -> 立刻回到画笔态
  const spUp = { type: 'keyup', key: ' ', code: 'Space', keyCode: 32 };
  document.dispatchEvent(spUp);
  assert.equal(spUp.defaultPrevented, true);
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'draw');
  assert.equal(sandbox.Scratchpad.getState().spaceHoldActive, false);

  // 窗口失焦时自动解除空格临时态并恢复画笔，防止切窗卡死
  document.dispatchEvent({ type: 'keydown', key: ' ', code: 'Space', keyCode: 32 });
  assert.equal(sandbox.Scratchpad.getState().spaceHoldActive, true);
  sandbox.dispatchWindowEvent({ type: 'blur' });
  assert.equal(sandbox.Scratchpad.getState().spaceHoldActive, false);
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'draw');

  // 焦点在输入框中按空格 -> 放行正常打字，不劫持
  const input = document.createElement('input');
  document.body.appendChild(input);
  env.setFocus(input);
  const spInInput = { type: 'keydown', key: ' ', code: 'Space', keyCode: 32 };
  document.dispatchEvent(spInInput);
  assert.equal(Boolean(spInInput.defaultPrevented), false);
  assert.equal(sandbox.Scratchpad.getState().spaceHoldActive, false);
  env.setFocus(null);
});

test('16. ESC 后开先关顺序 + 暂停遮罩/非学习页轻提示（零静默失败）', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  sandbox.Scratchpad.onPageRendered();
  sandbox.FocusMode.enter({ fullscreen: false });

  // 场景 A：先 Alt+Shift+A（批注），再 Alt+S（草稿纸） -> 第一次 ESC 关草稿纸，第二次 ESC 关批注，第三次才暂停
  document.dispatchEvent({ type: 'keydown', key: 'A', code: 'KeyA', altKey: true, shiftKey: true });
  document.dispatchEvent({ type: 'keydown', key: 's', code: 'KeyS', altKey: true });
  assert.equal(sandbox.Scratchpad.getState().annotBarOpen, true);
  assert.equal(sandbox.Scratchpad.isOpen(), true);

  document.dispatchEvent({ type: 'keydown', key: 'Escape', keyCode: 27 });
  assert.equal(sandbox.Scratchpad.isOpen(), false, '后开的草稿纸应先被 ESC 关闭');
  assert.equal(sandbox.Scratchpad.getState().annotBarOpen, true, '先开的原题批注应继续保留');
  assert.equal(sandbox.FocusMode.isPaused(), false);

  document.dispatchEvent({ type: 'keydown', key: 'Escape', keyCode: 27 });
  assert.equal(sandbox.Scratchpad.getState().annotBarOpen, false);
  assert.equal(sandbox.FocusMode.isPaused(), false);

  // 场景 B：先 Alt+S（草稿纸），再 Alt+Shift+A（批注） -> 第一次 ESC 关批注，第二次 ESC 关草稿纸
  document.dispatchEvent({ type: 'keydown', key: 's', code: 'KeyS', altKey: true });
  document.dispatchEvent({ type: 'keydown', key: 'A', code: 'KeyA', altKey: true, shiftKey: true });
  document.dispatchEvent({ type: 'keydown', key: 'Escape', keyCode: 27 });
  assert.equal(sandbox.Scratchpad.getState().annotBarOpen, false, '后开的原题批注应先被 ESC 关闭');
  assert.equal(sandbox.Scratchpad.isOpen(), true, '先开的草稿纸应继续保留');
  document.dispatchEvent({ type: 'keydown', key: 'Escape', keyCode: 27 });
  assert.equal(sandbox.Scratchpad.isOpen(), false);

  // 全部关完后按 ESC 进入暂停遮罩
  document.dispatchEvent({ type: 'keydown', key: 'Escape', keyCode: 27 });
  assert.equal(sandbox.FocusMode.isPaused(), true);

  // 暂停遮罩下按 Alt+Shift+A / Alt+S：不打开工具，但给出「先按 ESC 继续专注」轻提示
  document.dispatchEvent({ type: 'keydown', key: 'A', code: 'KeyA', altKey: true, shiftKey: true });
  assert.equal(sandbox.Scratchpad.getState().annotBarOpen, false);
  const hint = document.getElementById('scratchpadHint');
  assert.ok(hint && !hint.hidden && hint.textContent.includes('先按 ESC 继续专注'));

  document.dispatchEvent({ type: 'keydown', key: 's', code: 'KeyS', altKey: true });
  assert.equal(sandbox.Scratchpad.isOpen(), false);
  assert.ok(hint && !hint.hidden && hint.textContent.includes('先按 ESC 继续专注'));

  sandbox.FocusMode.closePause();
  sandbox.FocusMode.exit();

  // 非学习页按 Alt+Shift+A：不静默失败，给出「此页不支持原题批注」轻提示
  env.setPage('today');
  env.setCourse(null);
  sandbox.Scratchpad.onPageRendered();
  document.dispatchEvent({ type: 'keydown', key: 'A', code: 'KeyA', altKey: true, shiftKey: true });
  assert.equal(sandbox.Scratchpad.getState().annotBarOpen, false);
  assert.ok(hint && !hint.hidden && hint.textContent.includes('此页不支持原题批注'));
});

test('17. 底部批注工具条折叠为小胶囊（状态持久化）+ 闲置淡出与鼠标靠近恢复', () => {
  const sharedLs = Object.create(null);
  const env = createDomEnv(sharedLs, { manualTimers: true });
  const { sandbox, document } = env;
  sandbox.Scratchpad.onPageRendered();

  document.dispatchEvent({ type: 'keydown', key: 'A', code: 'KeyA', altKey: true, shiftKey: true });
  const annotBar = document.getElementById('scratchpadAnnotBar');
  const compactBtn = annotBar.querySelector('.scratchpad-compact-btn');
  assert.ok(compactBtn, '应渲染折叠态小胶囊按钮');
  assert.equal(sandbox.Scratchpad.getState().annotBarCollapsed, false);
  assert.equal(compactBtn.hidden, true);

  // 手动折叠 -> 缩成小胶囊并持久化
  sandbox.Scratchpad.setAnnotBarCollapsed(true);
  assert.equal(sandbox.Scratchpad.getState().annotBarCollapsed, true);
  assert.equal(annotBar.classList.contains('is-collapsed'), true);
  assert.equal(compactBtn.hidden, false);
  assert.ok(compactBtn.textContent.includes('画笔'));

  // 切到答题态，小胶囊同步显示「答题」
  document.dispatchEvent({ type: 'keydown', key: 'v' });
  assert.ok(compactBtn.textContent.includes('答题'));

  // 模拟刷新后折叠状态保持记忆
  const env2 = createDomEnv(sharedLs, { manualTimers: true });
  env2.sandbox.Scratchpad.onPageRendered();
  env2.document.dispatchEvent({ type: 'keydown', key: 'A', code: 'KeyA', altKey: true, shiftKey: true });
  assert.equal(env2.sandbox.Scratchpad.getState().annotBarCollapsed, true);
  assert.equal(env2.document.getElementById('scratchpadAnnotBar').classList.contains('is-collapsed'), true);

  // 闲置计时触发后自动变淡 (.is-idle)
  const bar2 = env2.document.getElementById('scratchpadAnnotBar');
  bar2._customRect = { left: 500, right: 640, top: 840, bottom: 882, width: 140, height: 42 };
  assert.equal(bar2.classList.contains('is-idle'), false);
  env2.runTimers(2000);
  assert.equal(bar2.classList.contains('is-idle'), true, '闲置后工具条应自动进入淡出态');

  // 鼠标靠近工具条周围 56px 范围内 -> 自动唤醒恢复清晰
  env2.document.dispatchEvent({ type: 'pointermove', buttons: 0, clientX: 520, clientY: 810 });
  assert.equal(bar2.classList.contains('is-idle'), false, '鼠标靠近工具条时应自动唤醒');

  // 悬停在工具条上时，即使计时器运行也不淡出
  bar2.dispatchEvent({ type: 'pointerenter' });
  env2.runTimers(2000);
  assert.equal(bar2.classList.contains('is-idle'), false);
  bar2.dispatchEvent({ type: 'pointerleave' });
  env2.runTimers(2000);
  assert.equal(bar2.classList.contains('is-idle'), true);

  // 点击展开恢复完整工具条
  env2.sandbox.Scratchpad.setAnnotBarCollapsed(false);
  assert.equal(env2.sandbox.Scratchpad.getState().annotBarCollapsed, false);
  assert.equal(bar2.classList.contains('is-collapsed'), false);
});

test('18. 选中单选题 radio 与填空光标后不卡死 V/空格（防焦点粘连、画布落笔 blur、IME 与 keyup 丢失自愈）', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  sandbox.Scratchpad.onPageRendered();

  // 打开原题批注（画笔态）
  document.dispatchEvent({ type: 'keydown', key: 'A', code: 'KeyA', altKey: true, shiftKey: true });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'draw');

  // 1) 聚焦单选题 <input type="radio">：不被误判为文本输入框，V 和空格都能正常切换
  const radio = document.createElement('input');
  radio.setAttribute('type', 'radio');
  document.body.appendChild(radio);
  env.setFocus(radio);
  document.dispatchEvent({ type: 'keydown', key: ' ', code: 'Space', keyCode: 32 });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'passthrough', '聚焦 radio 时按住空格应正常进入临时答题');
  document.dispatchEvent({ type: 'keyup', key: ' ', code: 'Space', keyCode: 32 });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'draw', '松开空格应回到画笔');
  assert.equal(document.activeElement, null, '回到画笔时应主动清理 radio 残留焦点');

  // 即使再次手动聚焦到 radio 上，按 V 依然可以自由切换画笔/答题
  env.setFocus(radio);
  document.dispatchEvent({ type: 'keydown', key: 'v', code: 'KeyV' });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'passthrough');
  env.setFocus(radio);
  document.dispatchEvent({ type: 'keydown', key: 'v', code: 'KeyV' });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'draw');

  // 2) 按住空格临时答题期间点中了填空输入框 <input type="text">，松开空格回画笔自动失焦，不再卡死 V 和空格
  const textIn = document.createElement('input');
  textIn.setAttribute('type', 'text');
  document.body.appendChild(textIn);
  document.dispatchEvent({ type: 'keydown', key: ' ', code: 'Space', keyCode: 32 });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'passthrough');
  env.setFocus(textIn);
  document.dispatchEvent({ type: 'keyup', key: ' ', code: 'Space', keyCode: 32 });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'draw');
  assert.equal(document.activeElement, null, '松开空格回到画笔后应清理输入框残留光标');

  // 紧接着按 V 和再次按住空格，全部立刻恢复可用
  document.dispatchEvent({ type: 'keydown', key: 'v', code: 'KeyV' });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'passthrough');
  document.dispatchEvent({ type: 'keydown', key: 'v', code: 'KeyV' });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'draw');
  document.dispatchEvent({ type: 'keydown', key: ' ', code: 'Space', keyCode: 32 });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'passthrough');
  document.dispatchEvent({ type: 'keyup', key: ' ', code: 'Space', keyCode: 32 });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'draw');

  // 3) 画布落笔自动 blur 残留输入光标（避免 pointerdown preventDefault 导致焦点粘连）
  const ta = document.createElement('textarea');
  document.body.appendChild(ta);
  sandbox.Scratchpad.open();
  env.setFocus(ta);
  const wbCanvas = document.querySelector('.scratchpad-canvas');
  wbCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 40, clientX: 1050, clientY: 200 });
  wbCanvas.dispatchEvent({ type: 'pointerup', pointerId: 40 });
  assert.equal(document.activeElement, null, '白板落笔应自动清除文本框残留焦点');

  // 4) 非文本框场景下中文输入法把 e.key 报成 Process(229) 时，物理键 KeyV 仍可正常切换
  document.dispatchEvent({ type: 'keydown', key: 'Process', code: 'KeyV', keyCode: 229 });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'passthrough');
  document.dispatchEvent({ type: 'keydown', key: 'Process', code: 'KeyV', keyCode: 229 });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'draw');

  // 5) keyup 意外丢失后，下次新按空格（非 repeat）能自动复位不卡死
  document.dispatchEvent({ type: 'keydown', key: ' ', code: 'Space', keyCode: 32 });
  assert.equal(sandbox.Scratchpad.getState().spaceHoldActive, true);
  // 模拟点工具条回画笔以外的极端态：假设没收到 keyup 且通过外部切回 draw，或者直接再按一次新空格
  document.dispatchEvent({ type: 'keydown', key: 'v', code: 'KeyV' });
  assert.equal(sandbox.Scratchpad.getState().annotMode, 'draw');
  assert.equal(sandbox.Scratchpad.getState().spaceHoldActive, false);
});

function plain(v) { return JSON.parse(JSON.stringify(v)); }

test('19. 四向无限画板（滚轮/Shift横移/Ctrl缩放/中键/抓手G/空格临时平移、多页独立视图记忆与回到笔迹胶囊）', () => {
  const sharedLs = Object.create(null);
  const env = createDomEnv(sharedLs);
  const { sandbox, document } = env;
  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.open();

  const wbCanvas = document.querySelector('.scratchpad-canvas');
  const locateBtn = document.getElementById('scratchpadLocateBtn');
  assert.ok(locateBtn && locateBtn.hidden === true, '空画布时「回到笔迹」胶囊应隐藏');

  // 先在原点区域写一笔
  sandbox.Scratchpad._addStrokeForTest({ tool: 'line', color: 'ink', width: 3, x1: 40, y1: 40, x2: 120, y2: 80 });
  assert.deepEqual(plain(sandbox.Scratchpad.getView()), { x: 0, y: 0, zoom: 1 });

  // 1) 滚轮向下滚 + Shift 滚轮向右滚
  wbCanvas.dispatchEvent({ type: 'wheel', deltaX: 0, deltaY: 150, deltaMode: 0, clientX: 1100, clientY: 200 });
  assert.equal(sandbox.Scratchpad.getView().y, 150);
  wbCanvas.dispatchEvent({ type: 'wheel', deltaX: 0, deltaY: 100, shiftKey: true, deltaMode: 0, clientX: 1100, clientY: 200 });
  assert.equal(sandbox.Scratchpad.getView().x, 100);

  // 2) Ctrl+滚轮以光标为中心放大，并保持光标下世界坐标不变
  const beforeV = sandbox.Scratchpad.getView();
  const cursorScreenX = 200; // 1180 - 980
  const cursorScreenY = 104; // 200 - 96
  const worldBeforeX = beforeV.x + cursorScreenX / beforeV.zoom;
  const worldBeforeY = beforeV.y + cursorScreenY / beforeV.zoom;
  wbCanvas.dispatchEvent({ type: 'wheel', deltaX: 0, deltaY: -120, ctrlKey: true, deltaMode: 0, clientX: 1180, clientY: 200 });
  const afterV = sandbox.Scratchpad.getView();
  assert.ok(afterV.zoom > 1.1, 'Ctrl+向上滚轮应放大画布');
  const worldAfterX = afterV.x + cursorScreenX / afterV.zoom;
  const worldAfterY = afterV.y + cursorScreenY / afterV.zoom;
  assert.ok(Math.abs(worldAfterX - worldBeforeX) < 0.5 && Math.abs(worldAfterY - worldBeforeY) < 0.5, '缩放应以光标所在世界坐标为锚点');

  // 3) 抓手工具（G）与未开原题批注时按住空格临时平移（不影响右键橡皮）
  document.dispatchEvent({ type: 'keydown', key: 'g' });
  assert.equal(sandbox.Scratchpad.getState().tool, 'pan');
  const panBefore = sandbox.Scratchpad.getView();
  wbCanvas.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 51, pointerType: 'mouse', clientX: 1100, clientY: 300 });
  wbCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 51, pointerType: 'mouse', clientX: 1000, clientY: 200 });
  wbCanvas.dispatchEvent({ type: 'pointerup', pointerId: 51, pointerType: 'mouse' });
  assert.ok(sandbox.Scratchpad.getView().x > panBefore.x && sandbox.Scratchpad.getView().y > panBefore.y, '抓手向左上方拖动应把视野推向右下方');

  // 切回钢笔后按住空格临时抓手拖动
  document.dispatchEvent({ type: 'keydown', key: 'p' });
  assert.equal(sandbox.Scratchpad.getState().tool, 'pen');
  document.dispatchEvent({ type: 'keydown', key: ' ', code: 'Space', keyCode: 32 });
  assert.equal(sandbox.Scratchpad.getState().wbSpacePanActive, true);
  const spBefore = sandbox.Scratchpad.getView();
  wbCanvas.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 52, pointerType: 'mouse', clientX: 1200, clientY: 400 });
  wbCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 52, pointerType: 'mouse', clientX: 1120, clientY: 340 });
  wbCanvas.dispatchEvent({ type: 'pointerup', pointerId: 52, pointerType: 'mouse' });
  assert.ok(sandbox.Scratchpad.getView().x > spBefore.x, '按住空格拖动应平移画布而不落笔');
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 1, '按住空格平移不应产生新笔迹');
  document.dispatchEvent({ type: 'keyup', key: ' ', code: 'Space', keyCode: 32 });
  assert.equal(sandbox.Scratchpad.getState().wbSpacePanActive, false);

  // 4) 滚远超出笔迹范围 -> 自动浮出「回到笔迹」小胶囊；点击总览后自动聚焦并隐藏胶囊
  sandbox.Scratchpad.setView(3000, 3000, 1);
  assert.equal(locateBtn.hidden, false, '笔迹全部滚出视口时应浮出「回到笔迹」按钮');
  sandbox.Scratchpad.fitContent();
  assert.equal(locateBtn.hidden, true, '点击回到笔迹/总览后应聚焦回内容并隐藏按钮');

  // 5) 多页独立视图记忆 + 刷新后持久恢复
  sandbox.Scratchpad.setView(120, 240, 1.5);
  sandbox.Scratchpad.addPage();
  assert.deepEqual(plain(sandbox.Scratchpad.getView()), { x: 0, y: 0, zoom: 1 }, '新建第 2 页视图应从原点 100% 开始');
  sandbox.Scratchpad._addStrokeForTest({ tool: 'line', color: 'blue', width: 3, x1: 10, y1: 10, x2: 90, y2: 10 });
  sandbox.Scratchpad.setView(-80, 50, 0.75);
  sandbox.Scratchpad.goPage(0);
  assert.deepEqual(plain(sandbox.Scratchpad.getView()), { x: 120, y: 240, zoom: 1.5 }, '切回第 1 页应还原第 1 页独立视图');
  sandbox.Scratchpad.flushSave();

  const env2 = createDomEnv(sharedLs);
  env2.sandbox.Scratchpad.onPageRendered();
  env2.sandbox.Scratchpad.open();
  assert.deepEqual(plain(env2.sandbox.Scratchpad.getView()), { x: 120, y: 240, zoom: 1.5 }, '刷新后应恢复第 1 页视图位置与缩放');
  env2.sandbox.Scratchpad.goPage(1);
  assert.deepEqual(plain(env2.sandbox.Scratchpad.getView()), { x: -80, y: 50, zoom: 0.75 }, '刷新后应恢复第 2 页视图位置与缩放');
});

test('20. 套索选择与选区变换（S 切套索、自由圈选/单选、拖动移动、四角等比缩放含线宽、Delete 删除、Undo/ESC 优先清选区）', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.open();

  const wbCanvas = document.querySelector('.scratchpad-canvas');
  const selActions = document.getElementById('scratchpadSelActions');
  // 画两条线：第 0 笔在 (50,50)-(150,100)，第 1 笔在远处 (320,320)-(380,360)
  sandbox.Scratchpad._addStrokeForTest({ tool: 'line', color: 'ink', width: 3, x1: 50, y1: 50, x2: 150, y2: 100 });
  sandbox.Scratchpad._addStrokeForTest({ tool: 'line', color: 'red', width: 3, x1: 320, y1: 320, x2: 380, y2: 360 });

  // 按 S 切套索工具（画布 rect left:980, top:96）
  document.dispatchEvent({ type: 'keydown', key: 's' });
  assert.equal(sandbox.Scratchpad.getState().tool, 'lasso');

  // 1) 自由画圈包住第 0 笔 (30,30) -> (180,30) -> (180,130) -> (30,130)
  wbCanvas.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 60, pointerType: 'mouse', clientX: 980 + 30, clientY: 96 + 30 });
  wbCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 60, pointerType: 'mouse', clientX: 980 + 180, clientY: 96 + 30 });
  wbCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 60, pointerType: 'mouse', clientX: 980 + 180, clientY: 96 + 130 });
  wbCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 60, pointerType: 'mouse', clientX: 980 + 30, clientY: 96 + 130 });
  wbCanvas.dispatchEvent({ type: 'pointerup', pointerId: 60, pointerType: 'mouse' });
  assert.deepEqual(plain(sandbox.Scratchpad.getSelection()), [0], '套索应仅圈中第 0 笔，不误圈远处的第 1 笔');
  assert.equal(selActions.hidden, false, '选中后应显示选区悬浮删除条');

  // 2) 在选区框内部拖动向右移 +40、向下移 +30
  wbCanvas.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 61, pointerType: 'mouse', clientX: 980 + 100, clientY: 96 + 75 });
  wbCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 61, pointerType: 'mouse', clientX: 980 + 140, clientY: 96 + 105 });
  wbCanvas.dispatchEvent({ type: 'pointerup', pointerId: 61, pointerType: 'mouse' });
  sandbox.Scratchpad.flushSave();
  let stored = JSON.parse(env.localStorage.getItem('gk.scratchpad.v1'));
  let st0 = stored.courses['math:MATH-ALG-0001'].pages[0].strokes[0];
  assert.equal(st0.x1, 90);
  assert.equal(st0.y1, 80);
  assert.equal(st0.x2, 190);
  assert.equal(st0.y2, 130);

  // 3) 拖动右下角手柄等比放大到约 2 倍（当前 bbox ~ [88.2, 78.2]..[191.8, 131.8]，右下角手柄屏幕约 (199.8, 139.8)）
  wbCanvas.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 62, pointerType: 'mouse', clientX: 980 + 200, clientY: 96 + 140 });
  wbCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 62, pointerType: 'mouse', clientX: 980 + 295, clientY: 96 + 185 });
  wbCanvas.dispatchEvent({ type: 'pointerup', pointerId: 62, pointerType: 'mouse' });
  sandbox.Scratchpad.flushSave();
  stored = JSON.parse(env.localStorage.getItem('gk.scratchpad.v1'));
  st0 = stored.courses['math:MATH-ALG-0001'].pages[0].strokes[0];
  assert.ok((st0.x2 - st0.x1) > 150, '拖动四角手柄应等比放大笔迹尺寸');
  assert.ok(st0.width > 4, '缩放笔迹时线宽应同步等比缩放');

  // Ctrl+Z 撤销缩放，恢复宽度 3
  document.dispatchEvent({ type: 'keydown', key: 'z', ctrlKey: true });
  sandbox.Scratchpad.flushSave();
  stored = JSON.parse(env.localStorage.getItem('gk.scratchpad.v1'));
  st0 = stored.courses['math:MATH-ALG-0001'].pages[0].strokes[0];
  assert.equal(st0.width, 3);
  assert.equal(st0.x1, 90);

  // 4) 单击点选第 1 笔 -> Delete 删除 -> Ctrl+Z 撤销恢复
  wbCanvas.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 63, pointerType: 'mouse', clientX: 980 + 350, clientY: 96 + 340 });
  wbCanvas.dispatchEvent({ type: 'pointerup', pointerId: 63, pointerType: 'mouse' });
  assert.deepEqual(plain(sandbox.Scratchpad.getSelection()), [1], '单击第 1 笔应直接选中');
  document.dispatchEvent({ type: 'keydown', key: 'Delete', keyCode: 46 });
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 1);
  assert.deepEqual(plain(sandbox.Scratchpad.getSelection()), []);
  document.dispatchEvent({ type: 'keydown', key: 'z', ctrlKey: true });
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 2);

  // 5) 有选区时按 ESC 先取消选区（不关闭草稿纸），再按一次 ESC 才关闭草稿纸
  wbCanvas.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 64, pointerType: 'mouse', clientX: 980 + 350, clientY: 96 + 340 });
  wbCanvas.dispatchEvent({ type: 'pointerup', pointerId: 64, pointerType: 'mouse' });
  assert.equal(sandbox.Scratchpad.getState().selectionCount, 1);
  document.dispatchEvent({ type: 'keydown', key: 'Escape', keyCode: 27 });
  assert.equal(sandbox.Scratchpad.getState().selectionCount, 0, '第一次 ESC 应先取消选区');
  assert.equal(sandbox.Scratchpad.isOpen(), true, '取消选区时不应关闭草稿纸');
  document.dispatchEvent({ type: 'keydown', key: 'Escape', keyCode: 27 });
  assert.equal(sandbox.Scratchpad.isOpen(), false, '无选区时再按 ESC 正常收起草稿纸');
});

test('21. 智能「发给 AI」选区优先与视野防呆 + 无限画板 CSS 契约 + 切套索不破坏原题批注画笔', () => {
  const env = createDomEnv();
  const { sandbox, document, qCard } = env;
  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.open();

  const wbCanvas = document.querySelector('.scratchpad-canvas');
  sandbox.Scratchpad._addStrokeForTest({ tool: 'line', color: 'ink', width: 3, x1: 50, y1: 50, x2: 150, y2: 100 });

  // 1) 滚出视野空白处点发给 AI -> 拦截并提示「回到笔迹」，防止误发白图
  sandbox.Scratchpad.setView(2500, 2500, 1);
  assert.equal(sandbox.Scratchpad.sendToAi(), false);
  assert.ok(env.toasts.some(t => t.includes('回到笔迹')), '视野无笔迹时应提示先回到笔迹');

  // 2) 回到内容并选中第 0 笔 -> 发给 AI 优先只发选中区域（文件名带 -选区.png）
  sandbox.Scratchpad.fitContent();
  sandbox.Scratchpad.setTool('lasso');
  const v = sandbox.Scratchpad.getView();
  const sx = Math.round((100 - v.x) * v.zoom);
  const sy = Math.round((75 - v.y) * v.zoom);
  wbCanvas.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 70, pointerType: 'mouse', clientX: 980 + sx, clientY: 96 + sy });
  wbCanvas.dispatchEvent({ type: 'pointerup', pointerId: 70, pointerType: 'mouse' });
  assert.deepEqual(plain(sandbox.Scratchpad.getSelection()), [0]);
  assert.equal(sandbox.Scratchpad.sendToAi(), true);
  const payload = env.getAssistOpenedWith();
  assert.ok(payload && payload.name.includes('草稿纸-第1页-选区.png'), '有套索选区时应导出选区图');

  // 3) 白板工具为套索/抓手时，在左侧原题批注层下笔自动沿用上一支画笔，且原题悬浮条不含套索/抓手
  sandbox.Scratchpad.open();
  sandbox.Scratchpad.openAnnotate('draw');
  const annotBar = document.getElementById('scratchpadAnnotBar');
  assert.equal(annotBar.querySelector('[data-sp-tool="lasso"]'), null, '原题批注条不应挂载白板专用套索按钮');
  assert.equal(annotBar.querySelector('[data-sp-tool="pan"]'), null, '原题批注条不应挂载白板专用抓手按钮');
  sandbox.Scratchpad.setTool('lasso');
  env.setHitTarget(qCard);
  const annotCanvas = document.getElementById('scratchpadAnnotCanvas');
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 71, clientX: 300, clientY: 220 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 71, clientX: 350, clientY: 240 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 71 });
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 1, '白板切套索时左侧原题仍应能正常用上一支画笔批注');

  // 4) CSS 静态契约校验：新增浮条与回到笔迹胶囊必须具备 [hidden] !important 守卫
  const spCss = fs.readFileSync(path.join(root, 'css/scratchpad.css'), 'utf8');
  assert.ok(/\.scratchpad-sel-actions\[hidden\][\s\S]*display:\s*none\s*!important/.test(spCss), 'scratchpad.css 必须具备选区操作条 [hidden] 守卫');
  assert.ok(/\.scratchpad-locate-btn\[hidden\][\s\S]*display:\s*none\s*!important/.test(spCss), 'scratchpad.css 必须具备回到笔迹按钮 [hidden] 守卫');
});

test('22. 锚点防漂移：顶部动态插入 .study-doubts 不错位 + 右侧留白落笔锚定同行正文小节', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  const viewEl = document.getElementById('view');

  const lessonSec = document.createElement('section');
  lessonSec.className = 'lesson-section';
  lessonSec._customRect = { left: 260, top: 200, right: 900, bottom: 520, width: 640, height: 320 };
  viewEl.appendChild(lessonSec);

  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.openAnnotate('draw');
  const annotCanvas = document.getElementById('scratchpadAnnotCanvas');

  // 在白卡片右侧留白区落笔（hitTarget 落在 viewEl 空白处）-> 应就近锚定到同行 lessonSec（sec:0），而非 view
  env.setHitTarget(viewEl);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 80, clientX: 960, clientY: 260 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 80, clientX: 1020, clientY: 290 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 80 });
  sandbox.Scratchpad.flushSave();

  const savedRaw = JSON.parse(sandbox.localStorage.getItem('gk.scratchpad.annot.v1'));
  const entry = Object.values(savedRaw.courses)[0];
  assert.ok(entry && entry.strokes && entry.strokes.length === 1);
  assert.equal(entry.strokes[0].anchor.kind, 'section', '右侧留白落笔应就近锚定同行正文 section 而非 view');
  const expectedKey = entry.strokes[0].anchor.key;

  // 顶部动态插入 <section class="study-doubts"> 后，在原正文小节再次画笔，索引必须完全一致不发生 +1 偏移
  const doubtsSec = document.createElement('section');
  doubtsSec.className = 'study-doubts';
  doubtsSec._customRect = { left: 260, top: 60, right: 900, bottom: 180, width: 640, height: 120 };
  viewEl.children.unshift(doubtsSec);
  doubtsSec.parentNode = viewEl;

  env.setHitTarget(lessonSec);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 81, clientX: 400, clientY: 320 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 81, clientX: 460, clientY: 340 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 81 });
  sandbox.Scratchpad.flushSave();

  const savedRaw2 = JSON.parse(sandbox.localStorage.getItem('gk.scratchpad.annot.v1'));
  const entry2 = Object.values(savedRaw2.courses)[0];
  assert.equal(entry2.strokes.length, 2);
  assert.equal(entry2.strokes[1].anchor.key, expectedKey, '动态插入 .study-doubts 后正文小节 sec 索引绝不能漂移');

  // 确认静态笔迹已渲染到 #view 内部文档流 SVG（与文字同层随 GPU 同步滚动，零漂移）
  const svgEl = document.getElementById('scratchpadAnnotSvg');
  assert.ok(svgEl && svgEl.parentNode === viewEl && !svgEl.hidden, '原题静态笔迹应由 #view 内的文档流 SVG 渲染');
  assert.ok(svgEl.querySelectorAll('path, line, rect, ellipse, circle').length >= 2, 'SVG 应包含全部已提交笔迹');
  const spCss2 = fs.readFileSync(path.join(root, 'css/scratchpad.css'), 'utf8');
  assert.match(spCss2, /\.scratchpad-annot-svg\s*\{[\s\S]*position:\s*absolute;[\s\S]*z-index:\s*26;/);
  const styleCss = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  assert.match(styleCss, /\.view\s*\{[^}]*position:\s*relative/);
});

test('23. 提交出解析页面拉长零错位：练习外框留白/题间隙/页边均锚定题卡 + 增量 SVG 追加 + 异步图片载入重对齐', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  const viewEl = document.getElementById('view');
  viewEl.children.length = 0;

  // 构造统一课五段式练习外框：.lesson-part 包裹 Q-1 与 Q-2，且两题之间有 24px 间隙、两侧有内边距留白
  const practiceSec = document.createElement('section');
  practiceSec.className = 'lesson-part';
  practiceSec._customRect = { left: 220, top: 120, right: 1020, bottom: 860, width: 800, height: 740 };

  const q1 = document.createElement('section');
  q1.className = 'physics-question';
  q1.setAttribute('data-question-id', 'Q-SUBMIT-1');
  q1._customRect = { left: 260, top: 160, right: 980, bottom: 440, width: 720, height: 280 };

  const q2 = document.createElement('section');
  q2.className = 'physics-question';
  q2.setAttribute('data-question-id', 'Q-SUBMIT-2');
  q2._customRect = { left: 260, top: 464, right: 980, bottom: 764, width: 720, height: 300 };

  practiceSec.appendChild(q1);
  practiceSec.appendChild(q2);
  viewEl.appendChild(practiceSec);

  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.openAnnotate('draw');
  const annotCanvas = document.getElementById('scratchpadAnnotCanvas');

  // 1) 在练习外框 .lesson-part 的左侧留白处落笔（同行紧挨 Q-2，hitTarget 落在 practiceSec 而非 q2）
  env.setHitTarget(practiceSec);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 90, clientX: 235, clientY: 520 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 90, clientX: 252, clientY: 540 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 90 });

  // 2) 在 Q-1 与 Q-2 之间的 24px 间隙偏近 Q-2 处落笔
  env.setHitTarget(practiceSec);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 91, clientX: 400, clientY: 458 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 91, clientX: 430, clientY: 462 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 91 });

  // 3) 在 #view 最右侧页边留白处落笔（同行紧挨 Q-2）
  env.setHitTarget(viewEl);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 92, clientX: 1080, clientY: 560 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 92, clientX: 1120, clientY: 580 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 92 });

  sandbox.Scratchpad.flushSave();
  const saved = JSON.parse(sandbox.localStorage.getItem('gk.scratchpad.annot.v1'));
  const entry = Object.values(saved.courses)[0];
  assert.equal(entry.strokes.length, 3);
  for (let i = 0; i < 3; i++) {
    assert.equal(entry.strokes[i].anchor.kind, 'question', '第 ' + (i + 1) + ' 笔应精确锚定为 question 而非外层 .lesson-part / sec');
    assert.equal(entry.strokes[i].anchor.key, 'Q-SUBMIT-2', '第 ' + (i + 1) + ' 笔应锚定到 Q-SUBMIT-2');
  }

  // 记录提交前 SVG 第一条路径的起始 Y（相对于 #view 顶边）
  const svgEl = document.getElementById('scratchpadAnnotSvg');
  assert.ok(svgEl && !svgEl.hidden);
  const pathsBefore = svgEl.querySelectorAll('path');
  assert.equal(pathsBefore.length, 3, '增量追加后 SVG 应恰好保留 3 条路径');
  const firstNodeBefore = pathsBefore[0];
  const parseStartY = (dStr) => {
    const m = /^M\s*([-\d.]+)\s+([-\d.]+)/.exec(String(dStr || ''));
    return m ? Number(m[2]) : NaN;
  };
  const yBefore = parseStartY(firstNodeBefore.getAttribute('d'));
  assert.ok(Number.isFinite(yBefore), 'SVG path d 应包含有效起始 Y 坐标');

  // 4) 关闭批注后，旧的单笔接口不能写字。重新打开画笔，增量追加应保留原 SVG 节点。
  sandbox.Scratchpad.closeAnnotate();
  env.setHitTarget(q2);
  const tip = { type: 'pointerdown', button: 0, buttons: 1, pointerId: 93, pointerType: 'pen', clientX: 350, clientY: 540, pressure: 0.5 };
  assert.equal(sandbox.Scratchpad.startQuickAnnotStroke(tip), false);
  assert.equal(sandbox.Scratchpad.beginTempAnnotStroke(tip, 'pen'), false);
  assert.equal(svgEl.querySelectorAll('path').length, 3);
  sandbox.Scratchpad.openAnnotate('draw');
  annotCanvas.dispatchEvent(tip);
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 93, pointerType: 'pen', buttons: 1, clientX: 410, clientY: 560, pressure: 0.5 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 93, pointerType: 'pen', buttons: 0 });
  const pathsAfterQuick = svgEl.querySelectorAll('path');
  assert.equal(pathsAfterQuick.length, 4, '常驻画笔落笔后 SVG 应增量增加为 4 条路径');
  assert.equal(pathsAfterQuick[0], firstNodeBefore, '布局未变时再次落笔不应整树清空重建已有 SVG 路径');

  // 5) 模拟 Q-1 点击提交给出长解析（拉长 +420px）+ 内部插入解析子 <section>，并同步触发异步缩略图 load / syncAnnotLayout
  q1._customRect = { left: 260, top: 160, right: 980, bottom: 860, width: 720, height: 700 };
  const nestedExplainSec = document.createElement('section');
  nestedExplainSec.className = 'worked-construction';
  nestedExplainSec._customRect = { left: 280, top: 520, right: 940, bottom: 720, width: 660, height: 200 };
  q1.appendChild(nestedExplainSec);
  q2._customRect = { left: 260, top: 884, right: 980, bottom: 1184, width: 720, height: 300 };
  practiceSec._customRect = { left: 220, top: 120, right: 1020, bottom: 1280, width: 800, height: 1160 };

  const thumbImg = document.createElement('img');
  q1.appendChild(thumbImg);
  // 模拟页面重渲染后 syncAnnotLayout 统一重对齐
  sandbox.Scratchpad.syncAnnotLayout();
  const yAfter = parseStartY(svgEl.querySelectorAll('path')[0].getAttribute('d'));
  assert.equal(Math.round(yAfter - yBefore), 420, 'Q-1 提交解析拉长 420px 后，Q-2 关联笔迹必须精确同步下移 420px 零错位');
});

test('O(1) 节点级原位擦除（零 SVG 整树重建）+ 硬件笔尾橡皮直通快速批注擦除', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.openAnnotate('draw');
  sandbox.Scratchpad.setTool('pen');
  const annotCanvas = document.getElementById('scratchpadAnnotCanvas');

  // 画出 3 条互不相交的水平线（y=200, y=300, y=400）
  const ys = [200, 300, 400];
  ys.forEach((y, idx) => {
    annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 110 + idx, pointerType: 'pen', clientX: 320, clientY: y, pressure: 0.5 });
    annotCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 110 + idx, pointerType: 'pen', clientX: 460, clientY: y, pressure: 0.5 });
    annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 110 + idx, pointerType: 'pen' });
  });
  const svgEl = document.getElementById('scratchpadAnnotSvg');
  assert.ok(svgEl, '画笔提交后应挂载 #scratchpadAnnotSvg');
  const pathsBefore = svgEl.querySelectorAll('path');
  assert.equal(pathsBefore.length, 3);
  const node0 = pathsBefore[0];
  const node2 = pathsBefore[2];

  // 用橡皮擦单步快速横穿中间第 1 笔（y=300）：命中删除第 1 笔，其余第 0/2 笔 SVG DOM 节点必须原地保留不重建
  sandbox.Scratchpad.setTool('eraser');
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 120, pointerType: 'pen', clientX: 390, clientY: 260 });
  annotCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 120, pointerType: 'pen', clientX: 390, clientY: 340 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 120, pointerType: 'pen' });
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 2);
  const pathsAfterErase = svgEl.querySelectorAll('path');
  assert.equal(pathsAfterErase.length, 2);
  assert.equal(pathsAfterErase[0], node0, '擦除中间笔迹不应重建第 0 笔 SVG 节点');
  assert.equal(pathsAfterErase[1], node2, '擦除中间笔迹不应重建第 2 笔 SVG 节点');

  // 收起工具条并切回钢笔后，用硬件笔尾橡皮端（button=5, buttons=32）调用 startQuickAnnotStroke 直接擦掉 y=400，且工具保持钢笔
  sandbox.Scratchpad.setTool('pen');
  sandbox.Scratchpad.closeAnnotate();
  assert.equal(sandbox.Scratchpad.startQuickAnnotStroke({ pointerId: 121, pointerType: 'pen', button: 5, buttons: 32, clientX: 380, clientY: 380 }), true);
  sandbox.Scratchpad.moveQuickAnnotStroke({ pointerId: 121, pointerType: 'pen', buttons: 32, clientX: 380, clientY: 420 });
  sandbox.Scratchpad.endQuickAnnotStroke();
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 1, '硬件笔尾橡皮应直接擦除第 2 笔');
  assert.equal(sandbox.Scratchpad.getState().tool, 'pen', '硬件笔尾临时擦除后必须保持钢笔工具');
  assert.equal(svgEl.querySelectorAll('path')[0], node0, '硬件笔尾擦除同样应保持未命中节点原地不动');
});

test('24. 左右对照吸顶题干栏（question-stem）与栏内题图裁剪、内滚/吸顶同步及答题弹解析零错位', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  const viewEl = document.getElementById('view');
  viewEl.children.length = 0;

  const q1 = document.createElement('section');
  q1.className = 'physics-question is-split-compare';
  q1.setAttribute('data-question-id', 'Q-SPLIT-1');
  q1.setAttribute('data-stem-dock-question', '1');
  q1._customRect = { left: 260, top: 160, right: 1300, bottom: 640, width: 1040, height: 480 };

  const stemPane = document.createElement('div');
  stemPane.className = 'question-stem-pane';
  stemPane.scrollLeft = 0;
  stemPane.scrollTop = 0;
  stemPane._customRect = { left: 260, top: 160, right: 700, bottom: 560, width: 440, height: 400 };

  const promptP = document.createElement('p');
  promptP.className = 'course-prompt';
  promptP._customRect = { left: 278, top: 200, right: 682, bottom: 260, width: 404, height: 60 };
  stemPane.appendChild(promptP);

  const fig = document.createElement('figure');
  fig.className = 'question-figure';
  fig._customRect = { left: 280, top: 280, right: 640, bottom: 460, width: 360, height: 180 };
  const figImg = document.createElement('img');
  figImg._customRect = { left: 280, top: 280, right: 640, bottom: 460, width: 360, height: 180 };
  fig.appendChild(figImg);
  stemPane.appendChild(fig);

  const workPane = document.createElement('div');
  workPane.className = 'question-work-pane';
  workPane._customRect = { left: 726, top: 160, right: 1300, bottom: 640, width: 574, height: 480 };

  q1.appendChild(stemPane);
  q1.appendChild(workPane);

  const q2 = document.createElement('section');
  q2.className = 'physics-question';
  q2.setAttribute('data-question-id', 'Q-SPLIT-2');
  q2._customRect = { left: 260, top: 670, right: 1300, bottom: 920, width: 1040, height: 250 };

  viewEl.appendChild(q1);
  viewEl.appendChild(q2);

  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.openAnnotate('draw');
  sandbox.Scratchpad.setTool('line');
  const annotCanvas = document.getElementById('scratchpadAnnotCanvas');

  // 1) 在左侧吸顶题干文字处画线 -> 锚定 question-stem
  env.setHitTarget(promptP);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 130, clientX: 310, clientY: 220 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 130, clientX: 410, clientY: 220 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 130 });

  // 2) 在左侧吸顶题干栏内的题图上画线 -> 锚定 figure（带归一化与裁剪）
  env.setHitTarget(figImg);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 131, clientX: 370, clientY: 325 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 131, clientX: 460, clientY: 370 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 131 });

  // 3) 在下方 Q2 上画线 -> 锚定 question
  env.setHitTarget(q2);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 132, clientX: 320, clientY: 710 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 132, clientX: 420, clientY: 710 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 132 });

  sandbox.Scratchpad.flushSave();
  const saved = JSON.parse(sandbox.localStorage.getItem('gk.scratchpad.annot.v1'));
  const strokes = Object.values(saved.courses)[0].strokes;
  assert.equal(strokes.length, 3);
  assert.equal(strokes[0].anchor.kind, 'question-stem');
  assert.equal(strokes[0].anchor.key, 'Q-SPLIT-1');
  assert.equal(strokes[1].anchor.kind, 'figure');
  assert.equal(strokes[1].anchor.key, 'q:Q-SPLIT-1:fig:0');
  assert.equal(strokes[2].anchor.kind, 'question');
  assert.equal(strokes[2].anchor.key, 'Q-SPLIT-2');

  const svgEl = document.getElementById('scratchpadAnnotSvg');
  assert.ok(svgEl.querySelector('clipPath'), '左右对照吸顶题干栏内的笔迹应受 clipPath 裁剪');
  const lines0 = svgEl.querySelectorAll('line');
  assert.equal(lines0.length, 3);
  const stemY0 = Number(lines0[0].getAttribute('y1')); // 220 - 56 = 164
  const q2Y0 = Number(lines0[2].getAttribute('y1'));   // 710 - 56 = 654
  assert.equal(Math.round(stemY0), 164);
  assert.equal(Math.round(q2Y0), 654);

  // 4) 模拟题干栏内部向下滚动 60px -> 派发内部 scroll，笔迹通过分组 transform 上移 60px 贴住题干原文，且不重建 SVG 路径节点
  stemPane.scrollTop = 60;
  document.dispatchEvent({ type: 'scroll', target: stemPane });
  const linesAfterInnerScroll = svgEl.querySelectorAll('line');
  const effLineY = (ln) => {
    let y = Number(ln.getAttribute('y1'));
    const tf = ln && ln.parentNode && ln.parentNode.getAttribute ? String(ln.parentNode.getAttribute('transform') || '') : '';
    const m = /translate\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/.exec(tf);
    if (m) y += Number(m[2]);
    return y;
  };
  assert.equal(linesAfterInnerScroll[0], lines0[0], '内栏纯滚动应复用题干栏 SVG 节点而不整树重建');
  assert.equal(linesAfterInnerScroll[2], lines0[2], '左栏滚动不得重建右栏/下方 Q2 SVG 节点');
  assert.equal(Math.round(effLineY(linesAfterInnerScroll[0])), stemY0 - 60);

  // 5) 模拟 Q1 提交弹出长解析拉长 +400px（右侧变高、Q2 下移 +400px，左侧题干栏复位 scrollTop=0 且吸顶 top=74）
  stemPane.scrollTop = 0;
  stemPane._customRect = { left: 260, top: 74, right: 700, bottom: 474, width: 440, height: 400 };
  q1._customRect = { left: 260, top: 160, right: 1300, bottom: 1040, width: 1040, height: 880 };
  q2._customRect = { left: 260, top: 1070, right: 1300, bottom: 1320, width: 1040, height: 250 };
  sandbox.Scratchpad.syncAnnotLayout();
  const linesAfterSubmit = svgEl.querySelectorAll('line');
  // stemPane top 从 160 变为 74（-86px）-> 题干笔迹同步移动 -86px；Q2 下移 +400px -> Q2 笔迹同步下移 +400px
  assert.equal(Math.round(Number(linesAfterSubmit[0].getAttribute('y1'))), stemY0 - 86);
  assert.equal(Math.round(Number(linesAfterSubmit[2].getAttribute('y1'))), q2Y0 + 400);

  // 6) 模拟主窗口滚动带动粘性吸顶位移 -> window scroll 触发吸顶快路径平移（零 SVG 节点重建）
  stemPane._customRect = { left: 260, top: 110, right: 700, bottom: 510, width: 440, height: 400 };
  sandbox.dispatchWindowEvent({ type: 'scroll' });
  const linesAfterSticky = svgEl.querySelectorAll('line');
  assert.equal(linesAfterSticky[0], linesAfterSubmit[0], '粘性吸顶滚动必须复用 SVG 节点（0 重建）');
  assert.equal(Math.round(effLineY(linesAfterSticky[0])), stemY0 - 50);
});

test('25. 动态辅助区块零索引漂移 + 典型例题遮盖展开零错位 + 每日英语 div.question-single 页边留白锚定', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  const viewEl = document.getElementById('view');
  viewEl.children.length = 0;

  const exPart = document.createElement('section');
  exPart.className = 'lesson-part lesson-part-examples';
  exPart._customRect = { left: 240, top: 120, right: 980, bottom: 720, width: 740, height: 600 };

  const ex1 = document.createElement('article');
  ex1.className = 'worked-example lesson-example';
  ex1._customRect = { left: 260, top: 160, right: 960, bottom: 380, width: 700, height: 220 };
  const ex2 = document.createElement('article');
  ex2.className = 'worked-example lesson-example';
  ex2._customRect = { left: 260, top: 410, right: 960, bottom: 650, width: 700, height: 240 };
  exPart.appendChild(ex1);
  exPart.appendChild(ex2);

  const summarySec = document.createElement('section');
  summarySec.className = 'lesson-part';
  summarySec._customRect = { left: 240, top: 760, right: 980, bottom: 960, width: 740, height: 200 };

  viewEl.appendChild(exPart);
  viewEl.appendChild(summarySec);

  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.openAnnotate('draw');
  sandbox.Scratchpad.setTool('line');
  const annotCanvas = document.getElementById('scratchpadAnnotCanvas');

  // 1) 在例题 2 右侧页边留白落笔 -> 锚定 example ex:1
  env.setHitTarget(viewEl);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 140, clientX: 1030, clientY: 470 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 140, clientX: 1080, clientY: 470 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 140 });

  // 2) 在下方常规小节落笔 -> 记录 sec:N
  env.setHitTarget(summarySec);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 141, clientX: 300, clientY: 820 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 141, clientX: 380, clientY: 820 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 141 });

  sandbox.Scratchpad.flushSave();
  let saved = JSON.parse(sandbox.localStorage.getItem('gk.scratchpad.annot.v1'));
  let strokes = Object.values(saved.courses)[0].strokes;
  assert.equal(strokes[0].anchor.kind, 'example');
  assert.equal(strokes[0].anchor.key, 'ex:1');
  assert.equal(strokes[1].anchor.kind, 'section');
  const expectedSecKey = strokes[1].anchor.key;

  const svgEl = document.getElementById('scratchpadAnnotSvg');
  const ex2YBefore = Number(svgEl.querySelectorAll('line')[0].getAttribute('y1'));

  // 3) 动态插入全部五类辅助区块（round-state / check-result / topic-settlement / finish-form / worked-construction），且例题 1 展开拉长 +300px
  const dynClasses = ['science-round-state', 'physics-check-result-card', 'topic-settlement-card', 'science-finish-form', 'worked-construction'];
  dynClasses.forEach((cls) => {
    const node = document.createElement('section');
    node.className = cls;
    node._customRect = { left: 240, top: 60, right: 980, bottom: 110, width: 740, height: 50 };
    viewEl.insertBefore(node, exPart);
  });
  ex1._customRect = { left: 260, top: 160, right: 960, bottom: 680, width: 700, height: 520 };
  ex2._customRect = { left: 260, top: 710, right: 960, bottom: 950, width: 700, height: 240 };
  summarySec._customRect = { left: 240, top: 1060, right: 980, bottom: 1260, width: 740, height: 200 };
  sandbox.Scratchpad.syncAnnotLayout();

  const ex2YAfter = Number(svgEl.querySelectorAll('line')[0].getAttribute('y1'));
  assert.equal(Math.round(ex2YAfter - ex2YBefore), 300, '例题 1 展开拉长 300px 后，例题 2 笔迹应精确同步下移 300px');

  // 再次在下方常规小节落笔，sec:N 索引绝不能因上方 5 个动态辅助区块而漂移
  env.setHitTarget(summarySec);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 142, clientX: 320, clientY: 1120 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 142, clientX: 390, clientY: 1120 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 142 });
  sandbox.Scratchpad.flushSave();
  saved = JSON.parse(sandbox.localStorage.getItem('gk.scratchpad.annot.v1'));
  strokes = Object.values(saved.courses)[0].strokes;
  assert.equal(strokes[2].anchor.key, expectedSecKey, '插入动态辅助区块后常规小节 sec 索引必须保持完全不变');

  // 4) 每日英语页 div.learning-focus > div.question-single[data-question-id]（非 <section>）页边留白落笔应锚定 question 而非 view
  env.setPage('lesson');
  env.setCourse(null);
  viewEl.children.length = 0;
  const focusWrap = document.createElement('div');
  focusWrap.className = 'learning-focus';
  focusWrap._customRect = { left: 240, top: 80, right: 980, bottom: 600, width: 740, height: 520 };
  const dailyQ = document.createElement('div');
  dailyQ.className = 'question-single';
  dailyQ.setAttribute('data-question-id', 'Q-DAILY-1');
  dailyQ._customRect = { left: 260, top: 200, right: 960, bottom: 480, width: 700, height: 280 };
  focusWrap.appendChild(dailyQ);
  viewEl.appendChild(focusWrap);

  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.openAnnotate('draw');
  sandbox.Scratchpad.setTool('line');
  env.setHitTarget(viewEl);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 143, clientX: 1030, clientY: 260 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 143, clientX: 1090, clientY: 260 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 143 });
  sandbox.Scratchpad.flushSave();
  const dailySaved = JSON.parse(sandbox.localStorage.getItem('gk.scratchpad.annot.v1'));
  const dailyEntry = dailySaved.courses['english:lesson:1'];
  assert.ok(dailyEntry && dailyEntry.strokes.length === 1);
  assert.equal(dailyEntry.strokes[0].anchor.kind, 'question', '每日英语页非 <section> 题卡的页边留白应锚定 question');
  assert.equal(dailyEntry.strokes[0].anchor.key, 'Q-DAILY-1');

  const dailyY0 = Number(svgEl.querySelectorAll('line')[0].getAttribute('y1'));
  dailyQ._customRect = { left: 260, top: 460, right: 960, bottom: 740, width: 700, height: 280 };
  sandbox.Scratchpad.syncAnnotLayout();
  const dailyY1 = Number(svgEl.querySelectorAll('line')[0].getAttribute('y1'));
  assert.equal(Math.round(dailyY1 - dailyY0), 260, '每日英语页题卡下移 260px 后页边留白笔迹应精确同步下移 260px');
});

test('26. 语文双栏课堂：左栏 dualpanel 切 Tab 笔迹隔离 + 右栏留白下钻题卡与弹出解析零错位', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  const viewEl = document.getElementById('view');
  viewEl.children.length = 0;

  const leftBody = document.createElement('div');
  leftBody.className = 'chinese-dual-left-body';
  leftBody._customRect = { left: 240, top: 100, right: 760, bottom: 820, width: 520, height: 720 };
  const lecturePanel = document.createElement('div');
  lecturePanel.className = 'chinese-dual-panel';
  lecturePanel.setAttribute('data-dual-panel', 'lecture');
  lecturePanel._customRect = { left: 256, top: 120, right: 744, bottom: 760, width: 488, height: 640 };
  const materialPanel = document.createElement('div');
  materialPanel.className = 'chinese-dual-panel';
  materialPanel.setAttribute('data-dual-panel', 'material');
  materialPanel.hidden = true;
  materialPanel._customRect = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
  leftBody.appendChild(lecturePanel);
  leftBody.appendChild(materialPanel);

  const rightBody = document.createElement('div');
  rightBody.className = 'chinese-dual-right-body';
  rightBody._customRect = { left: 780, top: 100, right: 1380, bottom: 820, width: 600, height: 720 };
  const qChi1 = document.createElement('section');
  qChi1.className = 'physics-question';
  qChi1.setAttribute('data-question-id', 'Q-CHI-1');
  qChi1._customRect = { left: 800, top: 120, right: 1350, bottom: 380, width: 550, height: 260 };
  const qChi2 = document.createElement('section');
  qChi2.className = 'physics-question';
  qChi2.setAttribute('data-question-id', 'Q-CHI-2');
  qChi2._customRect = { left: 800, top: 410, right: 1350, bottom: 670, width: 550, height: 260 };
  rightBody.appendChild(qChi1);
  rightBody.appendChild(qChi2);

  viewEl.appendChild(leftBody);
  viewEl.appendChild(rightBody);

  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.openAnnotate('draw');
  sandbox.Scratchpad.setTool('line');
  const annotCanvas = document.getElementById('scratchpadAnnotCanvas');

  // 1) 左栏精讲 Tab 落笔 -> dualpanel:lecture
  env.setHitTarget(lecturePanel);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 150, clientX: 300, clientY: 200 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 150, clientX: 420, clientY: 200 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 150 });

  // 2) 右栏题间留白落笔（hitTarget 为 rightBody，靠近 Q-CHI-2）-> 下钻 question:Q-CHI-2
  env.setHitTarget(rightBody);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 151, clientX: 790, clientY: 460 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 151, clientX: 840, clientY: 460 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 151 });

  sandbox.Scratchpad.flushSave();
  const saved = JSON.parse(sandbox.localStorage.getItem('gk.scratchpad.annot.v1'));
  const strokes = Object.values(saved.courses)[0].strokes;
  assert.equal(strokes[0].anchor.kind, 'dualpanel');
  assert.equal(strokes[0].anchor.key, 'lecture');
  assert.equal(strokes[1].anchor.kind, 'question');
  assert.equal(strokes[1].anchor.key, 'Q-CHI-2');

  const svgEl = document.getElementById('scratchpadAnnotSvg');
  assert.ok(svgEl, '提交批注后应挂载 #scratchpadAnnotSvg');
  const q2Y0 = Number(svgEl.querySelectorAll('line')[1].getAttribute('y1'));

  // 3) 切到实战选段 Tab（lecture 隐藏 rect=0）+ Q-CHI-1 弹出解析把 Q-CHI-2 下推 +350px
  lecturePanel.hidden = true;
  lecturePanel._customRect = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
  materialPanel.hidden = false;
  materialPanel._customRect = { left: 256, top: 120, right: 744, bottom: 760, width: 488, height: 640 };
  qChi1._customRect = { left: 800, top: 120, right: 1350, bottom: 730, width: 550, height: 610 };
  qChi2._customRect = { left: 800, top: 760, right: 1350, bottom: 1020, width: 550, height: 260 };
  sandbox.Scratchpad.syncAnnotLayout();

  const linesAfterTab = svgEl.querySelectorAll('line');
  assert.equal(linesAfterTab.length, 1, '切到实战选段 Tab 后，精讲 Tab 笔迹应隐去不串屏，仅保留右栏题卡笔迹');
  assert.equal(Math.round(Number(linesAfterTab[0].getAttribute('y1')) - q2Y0), 350, '右栏 Q-CHI-1 弹解析后 Q-CHI-2 笔迹应精确下移 350px');
});

test('27. StudyExperience 同页答题重渲染静默保位 + 跨页回访安全外置横幅并同步批注 + 跨文件防错位契约', () => {
  // 真实加载 study-experience.js 验证「提交答题重渲染不插横幅顶歪题干」与「跨页回访把横幅插在题卡外并触发 syncAnnotLayout」
  const env = createDomEnv();
  const { sandbox, document } = env;
  const { UI, Store } = sandbox;
  const viewEl = document.getElementById('view');
  viewEl.children.length = 0;

  let syncAnnotCalls = 0;
  let pinRenderCalls = 0;
  let savedPos = { text: '求物体的加速度 a。', tag: 'P', occurrence: 0, offset: 40, y: 680 };
  const scrollTos = [];

  function mountLessonDom() {
    viewEl.children.length = 0;
    const rootArticle = document.createElement('article');
    rootArticle.className = 'unified-lesson-player science-reading';
    const part = document.createElement('section');
    part.className = 'lesson-part';
    const qBox = document.createElement('section');
    qBox.className = 'physics-question';
    qBox.setAttribute('data-question-id', 'Q-SE-1');
    qBox._customRect = { left: 260, top: 300, right: 980, bottom: 600, width: 720, height: 300 };
    const pPrompt = document.createElement('p');
    pPrompt.className = 'course-prompt';
    pPrompt.textContent = '求物体的加速度 a。';
    pPrompt._customRect = { left: 280, top: 350, right: 960, bottom: 390, width: 680, height: 40 };
    qBox.appendChild(pPrompt);
    part.appendChild(qBox);
    rootArticle.appendChild(part);
    viewEl.appendChild(rootArticle);
    return { rootArticle, part, qBox, pPrompt };
  }

  const seSandbox = {
    window: null,
    document,
    UI,
    Store,
    Pages: {},
    StudySupport: {
      current: () => ({ key: 'physics:PHY-1', subject: 'physics', id: 'PHY-1', round: 1, stage: 'concepts', title: '测试课' }),
      doubts: () => [],
      allDoubts: () => [],
      position: () => savedPos,
      savePosition: (_c, v) => { savedPos = v; }
    },
    Scratchpad: { syncAnnotLayout: () => { syncAnnotCalls++; } },
    DoubtAnnotator: { scheduleRenderPins: () => { pinRenderCalls++; } },
    scrollY: 680,
    innerHeight: 900,
    scrollTo: (x, y) => { scrollTos.push({ x, y }); seSandbox.scrollY = y; },
    setTimeout: (fn) => { const t = setTimeout(fn, 0); if (t && t.unref) t.unref(); return t; },
    clearTimeout,
    Date, Math, JSON, Object, Array, String, Number, Promise, WeakMap, console
  };
  seSandbox.window = seSandbox;
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/ui/study-experience.js'), 'utf8'), seSandbox, { filename: 'study-experience.js' });

  // 首次进课建立 active 上下文
  mountLessonDom();
  seSandbox.StudyExperience.onPageRendered({ routeSwitch: true });
  const marker1 = document.querySelector('.reading-resume-marker');
  assert.ok(marker1, '跨页首次回到已读课程时应渲染阅读定位标记');
  assert.equal(marker1.closest('[data-question-id]'), null, '阅读定位标记绝不得插进 [data-question-id] 题卡内部顶歪题干');
  assert.ok(syncAnnotCalls >= 1 && pinRenderCalls >= 1, '插入阅读定位标记后应同步重对齐原题批注与疑惑标框');

  // 模拟同页答题提交触发 App.rerender() -> beforeRender() -> 重新挂载 DOM -> onPageRendered({ routeSwitch: false })
  syncAnnotCalls = 0;
  seSandbox.StudyExperience.beforeRender();
  mountLessonDom();
  seSandbox.StudyExperience.onPageRendered({ routeSwitch: false });
  assert.equal(document.querySelector('.reading-resume-marker'), null, '同页答题重渲染必须静默保位，绝不插入「上次读到这里」横幅顶偏笔迹');

  // 静态跨文件契约校验：确保关键协同挂点与版本戳完整
  const appJs = fs.readFileSync(path.join(root, 'js/ui/app.js'), 'utf8');
  const idxDock = appJs.indexOf('LearningUI.attachQuestionStemDock(view)');
  const idxSync = appJs.lastIndexOf('Scratchpad.syncAnnotLayout()');
  assert.ok(idxDock > 0 && idxSync > idxDock, 'app.js 必须在 attachQuestionStemDock 之后调用 Scratchpad.syncAnnotLayout()');

  const phyJs = fs.readFileSync(path.join(root, 'js/ui/pages-physics.js'), 'utf8');
  assert.ok(phyJs.includes('isSubmittedAi && hasHwCap'), 'pages-physics.js 应保持提交前后 enableStemDock 骨架一致');
  assert.ok(phyJs.includes('notifyUnifiedOverlaySync()'), 'pages-physics.js 例题展开与错题回炉切换应即时同步批注层');

  const teachJs = fs.readFileSync(path.join(root, 'js/ui/pages-teaching.js'), 'utf8');
  assert.ok(teachJs.includes("q.type !== 'mcq' && (q.type === 'open' || !!hwPad || hasHwCap)"), 'pages-teaching.js 应保持提交前后 enableStemDock 骨架一致');

  const flowJs = fs.readFileSync(path.join(root, 'js/ui/pages-study-flow.js'), 'utf8');
  assert.ok(flowJs.includes('isAiRemType && hasHwCap'), 'pages-study-flow.js 应保持错题补习提交前后 remEnableDock 骨架一致');
  assert.ok(flowJs.includes("checkResultCard.classList.add('physics-check-result-card')"), 'pages-study-flow.js 独立检测结果卡应标 physics-check-result-card 防索引漂移');

  const topicJs = fs.readFileSync(path.join(root, 'js/ui/pages-topic-test.js'), 'utf8');
  assert.ok(topicJs.includes("reflectionCard.classList.add('topic-settlement-card')"), 'pages-topic-test.js 交卷复盘卡应标 topic-settlement-card 防索引漂移');

  const learnJs = fs.readFileSync(path.join(root, 'js/ui/pages-learning.js'), 'utf8');
  assert.ok(learnJs.includes("h('div.question-single', { 'data-question-id': q.id }"), 'pages-learning.js 题卡应带 data-question-id 稳定锚点');
});

test('28. 左右对照右栏作答/解析区（question-work）在切换单列/紧凑模式时零横向/纵向错位', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  const viewEl = document.getElementById('view');
  viewEl.children.length = 0;

  const q1 = document.createElement('section');
  q1.className = 'physics-question is-split-compare';
  q1.setAttribute('data-question-id', 'Q-WORK-1');
  q1.setAttribute('data-stem-dock-question', '1');
  q1._customRect = { left: 260, top: 160, right: 1300, bottom: 640, width: 1040, height: 480 };

  const stemPane = document.createElement('div');
  stemPane.className = 'question-stem-pane';
  stemPane._customRect = { left: 260, top: 160, right: 700, bottom: 380, width: 440, height: 220 };

  const workPane = document.createElement('div');
  workPane.className = 'question-work-pane';
  workPane._customRect = { left: 726, top: 160, right: 1300, bottom: 640, width: 574, height: 480 };

  const aiCard = document.createElement('div');
  aiCard.className = 'ai-grading-card';
  aiCard._customRect = { left: 726, top: 200, right: 1300, bottom: 620, width: 574, height: 420 };
  workPane.appendChild(aiCard);

  q1.appendChild(stemPane);
  q1.appendChild(workPane);
  viewEl.appendChild(q1);

  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.openAnnotate('draw');
  sandbox.Scratchpad.setTool('line');
  const annotCanvas = document.getElementById('scratchpadAnnotCanvas');

  // 在左右对照右栏 AI 批改卡片内画线 -> 必须锚定 question-work 而非外层 question
  env.setHitTarget(aiCard);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 160, clientX: 760, clientY: 240 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 160, clientX: 860, clientY: 240 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 160 });

  sandbox.Scratchpad.flushSave();
  const saved = JSON.parse(sandbox.localStorage.getItem('gk.scratchpad.annot.v1'));
  const strokes = Object.values(saved.courses)[0].strokes;
  assert.equal(strokes.length, 1);
  assert.equal(strokes[0].anchor.kind, 'question-work');
  assert.equal(strokes[0].anchor.key, 'Q-WORK-1');

  const svgEl = document.getElementById('scratchpadAnnotSvg');
  const line0 = svgEl.querySelectorAll('line')[0];
  const x0 = Number(line0.getAttribute('x1'));
  const y0 = Number(line0.getAttribute('y1'));

  // 切换紧凑单列（打开右侧草稿纸或点「退出对照」）：workPane 从 (726, 160) 移到题干下方 (260, 400)
  q1.classList.add('is-split-compact');
  workPane._customRect = { left: 260, top: 400, right: 1080, bottom: 880, width: 820, height: 480 };
  q1._customRect = { left: 260, top: 160, right: 1080, bottom: 880, width: 820, height: 720 };
  sandbox.Scratchpad.syncAnnotLayout();

  const lineCompact = svgEl.querySelectorAll('line')[0];
  assert.equal(Math.round(Number(lineCompact.getAttribute('x1')) - x0), 260 - 726, '切换单列后解析区笔迹 X 坐标必须精确随 .question-work-pane 左移 -466px');
  assert.equal(Math.round(Number(lineCompact.getAttribute('y1')) - y0), 400 - 160, '切换单列后解析区笔迹 Y 坐标必须精确随 .question-work-pane 下移 +240px');

  // 关闭草稿纸回到左右对照：workPane 恢复 (726, 160)
  q1.classList.remove('is-split-compact');
  workPane._customRect = { left: 726, top: 160, right: 1300, bottom: 640, width: 574, height: 480 };
  q1._customRect = { left: 260, top: 160, right: 1300, bottom: 640, width: 1040, height: 480 };
  sandbox.Scratchpad.syncAnnotLayout();

  const lineBack = svgEl.querySelectorAll('line')[0];
  assert.equal(Math.round(Number(lineBack.getAttribute('x1')) - x0), 0, '切回左右对照后 X 坐标应完全归位');
  assert.equal(Math.round(Number(lineBack.getAttribute('y1')) - y0), 0, '切回左右对照后 Y 坐标应完全归位');
});

test('29. 落笔中途异步弹答案重排（annotActiveFrame 失效重解析）：跨重绘笔迹不撕裂不错位', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  const viewEl = document.getElementById('view');
  viewEl.children.length = 0;

  function buildQuestions(q4Top) {
    while (viewEl.children.length) {
      viewEl.removeChild(viewEl.children[0]);
    }
    const q3 = document.createElement('section');
    q3.className = 'physics-question';
    q3.setAttribute('data-question-id', 'Q-ASYNC-3');
    q3._customRect = { left: 260, top: 160, right: 980, bottom: q4Top - 20, width: 720, height: q4Top - 180 };

    const q4 = document.createElement('section');
    q4.className = 'physics-question';
    q4.setAttribute('data-question-id', 'Q-ASYNC-4');
    q4._customRect = { left: 260, top: q4Top, right: 980, bottom: q4Top + 220, width: 720, height: 220 };
    const stem4 = document.createElement('div');
    stem4.className = 'question-stem-pane';
    stem4._customRect = { left: 260, top: q4Top, right: 980, bottom: q4Top + 90, width: 720, height: 90 };
    q4.appendChild(stem4);

    viewEl.appendChild(q3);
    viewEl.appendChild(q4);
    return { q3, q4, stem4 };
  }

  const firstDom = buildQuestions(500);
  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.openAnnotate('draw');
  sandbox.Scratchpad.setTool('pen');
  const annotCanvas = document.getElementById('scratchpadAnnotCanvas');

  // 1) 在 Q4 题干 y=512（距 stem4.top 偏移 +12px）落笔向右画
  env.setHitTarget(firstDom.stem4);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 170, pointerType: 'pen', clientX: 300, clientY: 512, pressure: 0.5 });
  annotCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 170, pointerType: 'pen', clientX: 380, clientY: 512, pressure: 0.5 });

  // 2) 落笔中途 Q3 异步 AI 批改返回并触发整页重渲染：旧 DOM 节点脱离，Q4 下移 +160px 至 top=660
  const nextDom = buildQuestions(660);
  assert.equal(firstDom.stem4.isConnected, false, '重渲染清空 #view 后旧题干节点 isConnected 必须为 false');
  env.setHitTarget(nextDom.stem4);
  sandbox.Scratchpad.onPageRendered();

  // 3) 用户跟随 Q4 新位置在 y=672（距新 stem4.top 仍为 +12px）继续向右画完并抬笔
  annotCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 170, pointerType: 'pen', clientX: 460, clientY: 672, pressure: 0.5 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 170, pointerType: 'pen' });

  sandbox.Scratchpad.flushSave();
  const saved = JSON.parse(sandbox.localStorage.getItem('gk.scratchpad.annot.v1'));
  const strokes = Object.values(saved.courses)[0].strokes;
  assert.equal(strokes.length, 1);
  assert.equal(strokes[0].anchor.kind, 'question-stem');
  assert.equal(strokes[0].anchor.key, 'Q-ASYNC-4');
  const ys = strokes[0].points.map(p => p[1]);
  const spanY = Math.max.apply(null, ys) - Math.min.apply(null, ys);
  assert.ok(spanY <= 1, '落笔中途 Q4 下移 160px 后，锚点相对 Y 必须保持平直不撕裂，实得 spanY=' + spanY);

  const svgEl = document.getElementById('scratchpadAnnotSvg');
  const path0 = svgEl.querySelectorAll('path')[0];
  assert.ok(path0, '提交后 SVG 应包含该笔迹');
  const m = /^M\s*([-\d.]+)\s+([-\d.]+)/.exec(String(path0.getAttribute('d') || ''));
  assert.ok(m, 'SVG path d 应合法');
  const viewTop = viewEl.getBoundingClientRect().top;
  assert.equal(Math.round(Number(m[2]) - (672 - viewTop)), 0, '提交后 SVG 起始 Y 必须落在 Q4 新位置 672 处');
});

test('30. 语文训练工作台（轨 2）按篇目分桶 + 右栏 [data-cwb-pane] 切态隔离与内部滚动裁剪', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  const viewEl = document.getElementById('view');
  let activeItemId = 'DEEP-A';
  sandbox.StudySupport = { current: () => null };
  sandbox.App = {
    current: () => 'chineseWorkbench'
  };
  sandbox.Pages = {
    chineseWorkbench: {
      getContextInfo: () => ({ section: 'deep_reading', itemId: activeItemId, title: '篇目 ' + activeItemId })
    }
  };

  // 1) 篇目 A 编辑态（edit_v1）右栏画笔迹
  viewEl.children.length = 0;
  const editPane = document.createElement('div');
  editPane.className = 'cwb-pane-flex';
  editPane.setAttribute('data-cwb-pane', 'deep:feynman:edit_v1');
  editPane._customRect = { left: 760, top: 180, right: 1320, bottom: 620, width: 560, height: 440 };
  viewEl.appendChild(editPane);

  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.openAnnotate('draw');
  sandbox.Scratchpad.setTool('line');
  const annotCanvas = document.getElementById('scratchpadAnnotCanvas');

  env.setHitTarget(editPane);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 180, clientX: 800, clientY: 220 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 180, clientX: 900, clientY: 220 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 180 });
  sandbox.Scratchpad.flushSave();

  const savedA = JSON.parse(sandbox.localStorage.getItem('gk.scratchpad.annot.v1'));
  assert.ok(savedA.courses['chineseWorkbench:deep_reading:DEEP-A'], '语文训练批注必须按 section+itemId 独立分桶');
  assert.equal(savedA.courses['chineseWorkbench:deep_reading:DEEP-A'].strokes[0].anchor.kind, 'cwbpane');
  assert.equal(savedA.courses['chineseWorkbench:deep_reading:DEEP-A'].strokes[0].anchor.key, 'deep:feynman:edit_v1');

  const svgEl = document.getElementById('scratchpadAnnotSvg');
  assert.equal(svgEl.querySelectorAll('line').length, 1);

  // 2) 提交 AI 诊断后右栏切换为 diag:v1（可滚动 .cwb-pane-scroll）：edit_v1 笔迹必须隐藏不串屏
  viewEl.children.length = 0;
  const diagPane = document.createElement('div');
  diagPane.className = 'cwb-pane-scroll';
  diagPane.setAttribute('data-cwb-pane', 'deep:feynman:diag:v1');
  diagPane.scrollLeft = 0;
  diagPane.scrollTop = 0;
  diagPane._customRect = { left: 760, top: 180, right: 1320, bottom: 560, width: 560, height: 380 };
  viewEl.appendChild(diagPane);
  sandbox.Scratchpad.syncAnnotLayout();
  assert.equal(svgEl.querySelectorAll('line').length, 0, '切至 AI 诊断态后 edit_v1 笔迹不得串屏残留');

  // 在 AI 诊断滚动框内画线并下滚 90px：笔迹随内容上移 -90px 并带 clip-path 裁剪
  env.setHitTarget(diagPane);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 181, clientX: 810, clientY: 260 });
  annotCanvas.dispatchEvent({ type: 'pointermove', pointerId: 181, clientX: 910, clientY: 260 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 181 });
  const diagLine0 = svgEl.querySelectorAll('line')[0];
  assert.ok(diagLine0, '诊断态新画笔迹应渲染');
  const diagY0 = Number(diagLine0.getAttribute('y1'));

  diagPane.scrollTop = 90;
  document.dispatchEvent({ type: 'scroll', target: diagPane });
  sandbox.Scratchpad.syncAnnotLayout();
  const diagLineScrolled = svgEl.querySelectorAll('line')[0];
  assert.equal(Math.round(Number(diagLineScrolled.getAttribute('y1')) - diagY0), -90, '诊断区滚动框下滚 90px 后笔迹必须同步上移 -90px');
  assert.ok(svgEl.querySelectorAll('clipPath').length >= 1, '内部滚动诊断区笔迹必须挂载 clipPath 防溢出');

  // 3) 切换至篇目 B：篇目 A 笔迹完全隔离不可见；切回篇目 A 则恢复
  activeItemId = 'DEEP-B';
  sandbox.Scratchpad.onPageRendered();
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 0, '切换到篇目 B 后不得带入篇目 A 笔迹');
  activeItemId = 'DEEP-A';
  sandbox.Scratchpad.onPageRendered();
  assert.equal(sandbox.Scratchpad.getState().annotStrokeCount, 2, '切回篇目 A 后应完整恢复 2 条笔迹');
});

test('31. 吸顶锚点连续 20 帧滚屏 0 <path>/<line> 重建（同步 rAF 零锁死 + 快路径平移）', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  const viewEl = document.getElementById('view');
  viewEl.children.length = 0;

  const q1 = document.createElement('section');
  q1.className = 'physics-question is-split-compare';
  q1.setAttribute('data-question-id', 'Q-STICKY-20');
  q1.setAttribute('data-stem-dock-question', '1');
  q1._customRect = { left: 260, top: 160, right: 1300, bottom: 840, width: 1040, height: 680 };

  const stemPane = document.createElement('div');
  stemPane.className = 'question-stem-pane';
  stemPane.scrollLeft = 0;
  stemPane.scrollTop = 0;
  stemPane._customRect = { left: 260, top: 160, right: 700, bottom: 560, width: 440, height: 400 };
  const promptP = document.createElement('p');
  promptP.className = 'course-prompt';
  promptP._customRect = { left: 278, top: 200, right: 682, bottom: 260, width: 404, height: 60 };
  stemPane.appendChild(promptP);
  q1.appendChild(stemPane);
  viewEl.appendChild(q1);

  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.openAnnotate('draw');
  sandbox.Scratchpad.setTool('pen');
  const annotCanvas = document.getElementById('scratchpadAnnotCanvas');
  env.setHitTarget(promptP);
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 201, pointerType: 'pen', pressure: 0.5, clientX: 300, clientY: 220 });
  annotCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 201, pointerType: 'pen', pressure: 0.6, clientX: 380, clientY: 230 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 201, pointerType: 'pen', clientX: 380, clientY: 230 });

  sandbox.Scratchpad.setTool('line');
  annotCanvas.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 202, pointerType: 'pen', clientX: 310, clientY: 260 });
  annotCanvas.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 202, pointerType: 'pen', clientX: 420, clientY: 260 });
  annotCanvas.dispatchEvent({ type: 'pointerup', pointerId: 202, pointerType: 'pen', clientX: 420, clientY: 260 });

  const svgEl = document.getElementById('scratchpadAnnotSvg');
  assert.ok(svgEl);
  const pathNode0 = svgEl.querySelectorAll('path')[0];
  const lineNode0 = svgEl.querySelectorAll('line')[0];
  assert.ok(pathNode0 && lineNode0, '吸顶题干栏应渲染 path 与 line 节点');
  const effY = (ln) => {
    let y = Number(ln.getAttribute('y1'));
    const tf = ln.parentNode && ln.parentNode.getAttribute ? String(ln.parentNode.getAttribute('transform') || '') : '';
    const m = /translate\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/.exec(tf);
    if (m) y += Number(m[2]);
    return y;
  };
  const yStart = effY(lineNode0);

  // 连续 20 帧混合主窗口吸顶位移与题干内滚：严格 0 次 <path>/<line> DOM 重建
  for (let f = 1; f <= 20; f++) {
    const topNow = 160 - f * 3;
    stemPane._customRect = { left: 260, top: topNow, right: 700, bottom: topNow + 400, width: 440, height: 400 };
    stemPane.scrollTop = f * 4;
    sandbox.dispatchWindowEvent({ type: 'scroll' });
    document.dispatchEvent({ type: 'scroll', target: stemPane });
    assert.equal(svgEl.querySelectorAll('path')[0], pathNode0, '第 ' + f + ' 帧吸顶滚动不得重建 <path>');
    assert.equal(svgEl.querySelectorAll('line')[0], lineNode0, '第 ' + f + ' 帧吸顶滚动不得重建 <line>');
  }
  const expectedDelta = (-20 * 3) + (-20 * 4); // top -60px, scrollTop +80px => -140px
  assert.equal(Math.round(effY(lineNode0) - yStart), expectedDelta, '20 帧连续吸顶+内滚后位移必须精确贴合 -140px');
});

test('32. 白板指针安全与防污染（悬停 buttons===0 自愈、350ms 防掌压、桶键 3->1 收尾、笔画中途切工具零损撤销栈、关白板零锁页）', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  sandbox.Scratchpad.onPageRendered();
  sandbox.Scratchpad.open();

  const liveCv = document.querySelector('.scratchpad-canvas');
  assert.ok(liveCv, '白板画布必须存在');

  // 1) 笔悬停 buttons===0 自动收尾不卡死
  sandbox.Scratchpad.setTool('pen');
  liveCv.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 301, pointerType: 'pen', pressure: 0.5, clientX: 1020, clientY: 160 });
  liveCv.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 301, pointerType: 'pen', pressure: 0.5, clientX: 1120, clientY: 160 });
  // 模拟 Windows Ink 漏 pointerup，直接发悬停 buttons=0
  liveCv.dispatchEvent({ type: 'pointermove', buttons: 0, pointerId: 301, pointerType: 'pen', pressure: 0, clientX: 1130, clientY: 160 });
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 1, '笔悬停 buttons===0 必须自动收尾并提交当前笔迹');

  // 2) 350ms 掌压拒触控：刚用完数位笔，立即落 touch 必须被拒入
  liveCv.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 302, pointerType: 'touch', clientX: 1030, clientY: 200 });
  liveCv.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 302, pointerType: 'touch', clientX: 1130, clientY: 200 });
  liveCv.dispatchEvent({ type: 'pointerup', pointerId: 302, pointerType: 'touch', clientX: 1130, clientY: 200 });
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 1, '笔激活后 350ms 内的 touch 掌压必须被拒入');

  // 3) 笔画中途切工具零损撤销栈
  liveCv.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 303, pointerType: 'pen', pressure: 0.5, clientX: 1020, clientY: 240 });
  liveCv.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 303, pointerType: 'pen', pressure: 0.5, clientX: 1140, clientY: 240 });
  sandbox.Scratchpad.setTool('eraser');
  liveCv.dispatchEvent({ type: 'pointerup', pointerId: 303, pointerType: 'pen', clientX: 1140, clientY: 240 });
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 2, '笔画中途切橡皮必须无损提交当前笔迹');
  sandbox.Scratchpad.undo();
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 1, '中途切工具后撤销栈必须保持完整');
  sandbox.Scratchpad.redo();
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 2);

  // 4) 桶键 3->1 半途松键收尾临时橡皮（松开侧键但笔尖未离板）
  sandbox.Scratchpad.setTool('pen');
  liveCv.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 3, pointerId: 304, pointerType: 'pen', clientX: 1010, clientY: 160 });
  liveCv.dispatchEvent({ type: 'pointermove', buttons: 3, pointerId: 304, pointerType: 'pen', clientX: 1150, clientY: 160 });
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 1, '桶键按住(buttons=3)拖动应临时擦除命中的第 1 笔');
  // 半途松开桶键 (3 -> 1) 但笔尖未离板 -> 临时擦除立即收尾，不再继续擦除下方第 2 笔 (y=240)
  liveCv.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 304, pointerType: 'pen', clientX: 1080, clientY: 240 });
  liveCv.dispatchEvent({ type: 'pointerup', pointerId: 304, pointerType: 'pen', clientX: 1080, clientY: 240 });
  assert.equal(sandbox.Scratchpad.getState().strokeCount, 1, '桶键 3->1 松键必须立即结束临时橡皮，不误擦下方笔迹');
  assert.equal(sandbox.Scratchpad.getState().tool, 'pen', '桶键临时擦除后必须保持原钢笔工具');

  // 5) 关掉草稿纸绝不锁死批注画布或强开全屏绘制态
  sandbox.Scratchpad.close();
  const annotCv = document.getElementById('scratchpadAnnotCanvas');
  assert.equal(annotCv && annotCv.classList.contains('is-drawing'), false, '关闭草稿纸时不得强开原题批注画布锁死页面');
  assert.equal(sandbox.InkSession.getNavMode(), 'scroll');
});

test('33. 页边留白与旧阶段批注擦除闭环（左右留白、专注模式 .main 落笔、跨答题工具栏笔尾擦、旧 baseKey 擦空不复活）', () => {
  const env = createDomEnv();
  const { sandbox, document } = env;
  const view = document.getElementById('view');
  const mainEl = document.createElement('div');
  mainEl.className = 'main';
  mainEl._customRect = { left: 0, top: 0, right: 1560, bottom: 920, width: 1560, height: 920 };
  document.body.appendChild(mainEl);
  document.body.classList.add('focus-mode-active');

  // 居中窄内容区 + 题卡，模拟专注模式左右留白
  view._customRect = { left: 260, top: 0, right: 1260, bottom: 920, width: 1000, height: 920 };
  const qCard = document.createElement('div');
  qCard.className = 'question-card';
  qCard.setAttribute('data-question-id', 'MATH-LOGIC-0005-P09');
  qCard._customRect = { left: 315, top: 240, right: 1200, bottom: 620, width: 885, height: 380 };
  const hwRoot = document.createElement('div');
  hwRoot.className = 'hw-pad-root';
  hwRoot._customRect = { left: 340, top: 500, right: 1160, bottom: 610, width: 820, height: 110 };
  const hwBar = document.createElement('div');
  hwBar.className = 'hw-head-bar';
  hwBar._customRect = { left: 340, top: 500, right: 1160, bottom: 536, width: 820, height: 36 };
  hwRoot.appendChild(hwBar);
  qCard.appendChild(hwRoot);
  view.appendChild(qCard);

  // 预埋旧版 baseKey（不带 :stage:concepts）的 3 条历史笔迹：右侧留白、左侧留白、跨答题工具栏
  sandbox.StudySupport.current = () => ({ key: 'math:MATH-LOGIC-0005', id: 'MATH-LOGIC-0005', subject: 'math', stage: 'concepts', title: '逻辑·量词' });
  const legacyBucket = {
    version: 1,
    courses: {
      'math:MATH-LOGIC-0005': {
        title: '逻辑·量词',
        updatedAt: '2026-12-13T10:00:00.000Z',
        strokes: [
          { tool: 'pen', color: 'ink', width: 3, anchor: { kind: 'question', key: 'MATH-LOGIC-0005-P09', norm: false }, points: [[955, 110], [1025, 110]] },
          { tool: 'pen', color: 'ink', width: 3, anchor: { kind: 'question', key: 'MATH-LOGIC-0005-P09', norm: false }, points: [[-185, 150], [-125, 150]] },
          { tool: 'pen', color: 'ink', width: 3, anchor: { kind: 'question', key: 'MATH-LOGIC-0005-P09', norm: false }, points: [[420, 250], [420, 286]] }
        ]
      }
    }
  };
  sandbox.localStorage.setItem('gk.scratchpad.annot.v1', JSON.stringify(legacyBucket));
  sandbox.innerWidth = 1560;
  sandbox.innerHeight = 920;

  sandbox.PageAnnotator.onPageRendered('subjectStudy');
  assert.equal(sandbox.PageAnnotator.getContextKey(), 'math:MATH-LOGIC-0005:stage:concepts');
  assert.equal(sandbox.PageAnnotator.getStrokeCount(), 3, '首次进入阶段应继承旧 baseKey 3 条笔迹');

  const annotCv = document.getElementById('scratchpadAnnotCanvas');
  document.elementsFromPoint = (cx, cy) => {
    if (cx >= 340 && cx <= 1160 && cy >= 500 && cy <= 536) return [annotCv, hwBar, hwRoot, qCard, view, mainEl, document.body];
    if (cx < 260 || cx > 1260) return [annotCv, mainEl, document.body];
    return [annotCv, qCard, view, mainEl, document.body];
  };

  // 1) 右侧留白（x=1305 > qCard.right=1200, 且在 #view 之外属于 .main）用橡皮直接擦掉
  sandbox.InkSession.setNavMode('annot-eraser');
  annotCv.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 401, pointerType: 'pen', clientX: 1305, clientY: 320 });
  annotCv.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 401, pointerType: 'pen', clientX: 1305, clientY: 380 });
  annotCv.dispatchEvent({ type: 'pointerup', pointerId: 401, pointerType: 'pen', clientX: 1305, clientY: 380 });
  assert.equal(sandbox.PageAnnotator.getStrokeCount(), 2, '右侧页边留白笔迹必须可正常擦除');

  // 2) 专注模式下直接落在 .main（#view 外的左侧留白 x=160 < qCard.left=315）也能触发擦除
  annotCv.style.pointerEvents = 'none';
  document.dispatchEvent({ type: 'pointerdown', target: mainEl, button: 0, buttons: 1, pointerId: 402, pointerType: 'pen', isPrimary: true, clientX: 160, clientY: 360 });
  annotCv.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 402, pointerType: 'pen', isPrimary: true, clientX: 160, clientY: 420 });
  annotCv.dispatchEvent({ type: 'pointerup', pointerId: 402, pointerType: 'pen', isPrimary: true, clientX: 160, clientY: 420 });
  assert.equal(sandbox.PageAnnotator.getStrokeCount(), 1, '左侧页边留白（target 为 .main）必须可正常擦除');

  // 3) 跨过 .hw-head-bar 的原题批注用物理笔尾也能直接擦除
  sandbox.InkSession.setNavMode('scroll');
  assert.equal(sandbox.PageAnnotator.beginTempStroke({ type: 'pointerdown', pointerType: 'pen', pointerId: 403, button: 5, buttons: 32, clientX: 735, clientY: 518 }, 'eraser'), true, '物理笔尾压在跨工具栏的批注上必须允许接管擦除');
  document.dispatchEvent({ type: 'pointerup', pointerType: 'pen', pointerId: 403, button: 5, buttons: 0, clientX: 735, clientY: 518 });
  assert.equal(sandbox.PageAnnotator.getStrokeCount(), 0, '跨过 .hw-head-bar 的旧批注必须被擦除');

  // 4) 擦空后强刷落盘并重新打开同一阶段，旧 baseKey 笔迹绝不能复活
  sandbox.PageAnnotator.flushSave();
  sandbox.PageAnnotator.onPageRendered('today');
  sandbox.PageAnnotator.onPageRendered('subjectStudy');
  assert.equal(sandbox.PageAnnotator.getStrokeCount(), 0, '从旧 baseKey 继承的笔迹全部擦空后，重新打开不得复活');
});

test('34. 收起草稿纸自动还原答题态（不误关主动批注）与写入失败保留未存态', () => {
  const env = createDomEnv();
  const { sandbox } = env;
  sandbox.TabletMode = { syncAnnotBadge: () => {} };
  assert.equal(sandbox.InkSession.getNavMode(), 'scroll');

  // 场景 A（A04）：普通答题态 -> 打开草稿纸 -> 白板内选钢笔 -> 收起草稿纸 -> 必须自动回到 scroll 答题态
  sandbox.Scratchpad.open();
  sandbox.Scratchpad.setTool('pen', false);
  assert.equal(sandbox.InkSession.getNavMode(), 'annot-pen');
  sandbox.Scratchpad.close();
  assert.equal(sandbox.InkSession.getNavMode(), 'scroll', '白板内选笔后收起草稿纸必须还原为 scroll，不得遗留透明批注层拦住答题');

  // 场景 B：原本主动处于页面批注态 -> 打开草稿纸 -> 换橡皮 -> 收起草稿纸 -> 保留批注态（不破坏平板连续批注）
  sandbox.InkSession.setNavMode('annot-pen', { source: 'tablet-mode' });
  sandbox.Scratchpad.open();
  sandbox.Scratchpad.setTool('eraser', false);
  sandbox.Scratchpad.close();
  assert.equal(sandbox.InkSession.getNavMode(), 'annot-eraser', '打开草稿纸前已主动批注时，收起后应保留当前批注态');

  // 场景 C（B01）：本机存储配额满导致 setItem 抛错时，flushSave 返回 false 且不误清未存标记
  const origSetItem = sandbox.localStorage.setItem;
  sandbox.Scratchpad.open();
  sandbox.Scratchpad.setTool('pen', false);
  const cv = env.document.getElementById('scratchpadCanvas');
  cv.dispatchEvent({ type: 'pointerdown', button: 0, buttons: 1, pointerId: 501, pointerType: 'pen', isPrimary: true, clientX: 80, clientY: 80 });
  cv.dispatchEvent({ type: 'pointermove', buttons: 1, pointerId: 501, pointerType: 'pen', isPrimary: true, clientX: 120, clientY: 120 });
  cv.dispatchEvent({ type: 'pointerup', pointerId: 501, pointerType: 'pen', isPrimary: true, clientX: 120, clientY: 120 });
  sandbox.localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
  assert.equal(sandbox.Scratchpad.flushSave(), false, 'localStorage 写满失败时 flushSave 必须返回 false');
  sandbox.localStorage.setItem = origSetItem;
  assert.equal(sandbox.Scratchpad.flushSave(), true, '恢复可写后再次 flushSave 必须仍能把未存草稿落盘成功');
});

console.log('\nAll ' + passed + ' scratchpad tests passed.');
