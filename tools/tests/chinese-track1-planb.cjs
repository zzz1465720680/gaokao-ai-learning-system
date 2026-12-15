/* 方案 B（语文双轨拆分 + 轨 1 语文 12 节微课并入主课系统）全面验收测试。
 * 运行：node tools/tests/chinese-track1-planb.cjs */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '../..');
const results = [];
const scriptCache = new Map();
const staticDataCache = new Map();

function loadStaticData(rel) {
  let cached = staticDataCache.get(rel);
  if (cached !== undefined) return cached;
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    staticDataCache.set(rel, null);
    return null;
  }
  const raw = fs.readFileSync(full, 'utf8');
  let entries = null;
  // 静态 js/data/*.js 走 JSON.parse 快速通道，仅解析一次并在沙箱间只读共享，避免 V8 反复编译大对象字面量膨胀堆内存
  const head = raw.slice(0, 512);
  const mWin = head.match(/^(?:\s|\/\*[\s\S]*?\*\/|\/\/[^\n]*\n)*window\.([A-Z0-9_]+)\s*=\s*/);
  if (mWin) {
    const body = raw.slice(mWin[0].length).trim().replace(/;\s*$/, '');
    try {
      entries = { [mWin[1]]: JSON.parse(body) };
    } catch (_) {}
  }
  if (!entries) {
    const mVar = head.match(/var\s+([A-Z0-9_]+)\s*=\s*/);
    if (mVar) {
      const start = mVar.index + mVar[0].length;
      const tailMarker = raw.lastIndexOf('if (typeof module');
      if (tailMarker > start) {
        const body = raw.slice(start, tailMarker).trim().replace(/;\s*$/, '');
        try {
          entries = { [mVar[1]]: JSON.parse(body) };
        } catch (_) {}
      }
    }
  }
  if (!entries) {
    const tmp = {};
    tmp.window = tmp;
    tmp.global = tmp;
    tmp.self = tmp;
    vm.runInNewContext(raw, tmp, { filename: rel });
    entries = {};
    for (const k of Object.keys(tmp)) {
      if (k !== 'window' && k !== 'global' && k !== 'self') entries[k] = tmp[k];
    }
  }
  staticDataCache.set(rel, entries);
  return entries;
}

function runCached(ctx, rel) {
  if (rel.startsWith('js/data/')) {
    const dataEntries = loadStaticData(rel);
    if (dataEntries) Object.assign(ctx, dataEntries);
    return;
  }
  let script = scriptCache.get(rel);
  if (script === undefined) {
    const full = path.join(root, rel);
    script = fs.existsSync(full) ? new vm.Script(fs.readFileSync(full, 'utf8'), { filename: rel }) : null;
    scriptCache.set(rel, script);
  }
  if (script) script.runInContext(ctx);
}

async function test(name, fn) {
  try {
    await fn();
    results.push({ name, passed: true });
    console.log('[PASS] ' + name);
  } catch (e) {
    results.push({ name, passed: false, error: e && (e.stack || e.message) });
    console.error('[FAIL] ' + name + '\n' + (e && (e.stack || e.message)));
  }
}

/* ---------------- 通用可控核心运行时（支持控制日期、含/不含 chinese.js） ---------------- */

function createCoreRuntime(opts) {
  opts = opts || {};
  const includeChinese = opts.includeChinese !== false;
  const mem = Object.create(null);
  let now = Date.parse(opts.startIso || '2026-11-17T04:00:00Z');
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...args) {
      super(...(args.length ? args : [now]));
    }
    static now() { return now; }
  }

  const ctx = {
    console,
    URL,
    Date: FakeDate,
    Math,
    JSON,
    Promise,
    Map,
    Set,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    parseInt,
    parseFloat,
    isNaN,
    AbortController,
    setTimeout,
    clearTimeout,
    setInterval: () => 0,
    clearInterval: () => {},
    localStorage: {
      getItem: k => (Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null),
      setItem: (k, v) => { mem[k] = String(v); },
      removeItem: k => { delete mem[k]; },
      clear: () => { Object.keys(mem).forEach(k => delete mem[k]); }
    },
    document: {},
    location: { protocol: 'http:', hostname: '127.0.0.1', hash: '' },
    navigator: {}
  };
  ctx.window = ctx;
  ctx.global = ctx;
  ctx.self = ctx;
  ctx.advance = days => { now += days * 86400000; };

  vm.createContext(ctx);

  const scripts = [
    'js/data/course.js',
    'js/data/dailyPlans.js',
    'js/data/knowledgeBase.js',
    'js/data/questionBank.js',
    'js/data/sources.js',
    'js/data/questionBank5.js',
    'js/core/store.js',
    'js/core/engine.js',
    'js/core/review_policy.js',
    'js/core/question_engine.js',
    'js/core/lesson_contract.js',
    'js/data/wordList.js',
    'js/data/wordList3500.js',
    'js/data/learningMaterials.js',
    'js/data/taskContracts.js',
    'js/core/curriculum_runtime.js',
    'js/data/courseContent.js',
    'js/core/course_content.js',
    'js/core/lesson.js',
    'js/data/physics.js',
    'js/data/math.js',
    'js/data/chemistry.js',
    'js/data/biology.js'
  ];
  if (includeChinese) scripts.push('js/data/chinese.js');
  scripts.push(
    'js/data/subjectConnections.js',
    'js/data/biologyContentPlugins.js',
    'js/data/unifiedLessons.js',
    'js/core/subjects.js',
    'js/core/review_selector.js',
    'js/core/qbank5.js',
    'js/data/importedPapers.js',
    'js/core/papers.js',
    'js/data/physicsChecks.js',
    'js/core/learning_checks.js',
    'js/core/remediation.js',
    'js/core/study_flow.js',
    'js/core/wrongbook.js',
    'js/core/mastery.js',
    'js/core/topic_test.js',
    'js/core/star_map.js',
    'js/core/chinese-evaluator.js'
  );

  for (const rel of scripts) {
    runCached(ctx, rel);
  }
  return { ctx, mem };
}

/* ---------------- 带真实 DOM + UI 页面联调运行时 ---------------- */

function createStyleProxy() {
  const custom = Object.create(null);
  const direct = Object.create(null);
  const proxy = new Proxy({
    setProperty(k, v) {
      const s = v == null ? '' : String(v);
      if (String(k).startsWith('--')) custom[k] = s;
      else direct[k] = s;
    },
    getPropertyValue(k) {
      return String(k).startsWith('--') ? (custom[k] || '') : (direct[k] || '');
    },
    removeProperty(k) {
      delete custom[k];
      delete direct[k];
    }
  }, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (typeof prop === 'string' && prop.startsWith('--')) return custom[prop] || '';
      return direct[prop] || '';
    },
    set(target, prop, val) {
      if (typeof prop === 'string' && prop.startsWith('--')) custom[prop] = String(val);
      else direct[prop] = val;
      return true;
    }
  });
  return proxy;
}

function makeCanvas2DStub() {
  const grad = { addColorStop() {} };
  return {
    save() {}, restore() {}, clearRect() {}, translate() {}, scale() {}, rotate() {},
    setTransform() {}, resetTransform() {},
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, arcTo() {},
    quadraticCurveTo() {}, bezierCurveTo() {}, rect() {}, roundRect() {}, ellipse() {},
    clip() {}, fill() {}, stroke() {}, drawImage() {},
    fillRect() {}, strokeRect() {}, fillText() {}, strokeText() {}, setLineDash() {},
    measureText: s => ({ width: String(s || '').length * 8 }),
    createRadialGradient: () => grad,
    createLinearGradient: () => grad
  };
}

function matchSimple(el, part) {
  if (!el || el.nodeType !== 1) return false;
  let rest = part.trim();
  if (!rest) return false;
  const notMatches = [];
  rest = rest.replace(/:not\(([^)]+)\)/g, (_, inner) => {
    notMatches.push(inner.trim());
    return '';
  });
  for (const nm of notMatches) {
    if (matchSimple(el, nm)) return false;
  }
  const attrMatches = [];
  rest = rest.replace(/\[([^\]]+)\]/g, (_, inner) => {
    attrMatches.push(inner.trim());
    return '';
  });
  for (const am of attrMatches) {
    const eq = am.indexOf('=');
    if (eq < 0) {
      if (!el.hasAttribute(am) && !el[am]) return false;
    } else {
      const k = am.slice(0, eq).trim();
      const v = am.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (String(el.getAttribute(k)) !== v) return false;
    }
  }
  const idM = rest.match(/#([a-zA-Z0-9_-]+)/);
  if (idM && el.id !== idM[1]) return false;
  rest = rest.replace(/#[a-zA-Z0-9_-]+/g, '');
  const classes = rest.match(/\.[a-zA-Z0-9_-]+/g) || [];
  for (const c of classes) {
    if (!el.classList.contains(c.slice(1))) return false;
  }
  rest = rest.replace(/\.[a-zA-Z0-9_-]+/g, '').trim();
  if (rest && el.tagName !== rest.toUpperCase()) return false;
  return true;
}

function matchSelector(el, sel, boundary) {
  if (!el || el.nodeType !== 1) return false;
  return sel.split(',').map(s => s.trim()).filter(Boolean).some(group => {
    const tokens = group.replace(/\s*>\s*/g, ' > ').trim().split(/\s+/);
    if (tokens.length === 1) return matchSimple(el, tokens[0]);
    if (!matchSimple(el, tokens[tokens.length - 1])) return false;
    let cur = el;
    let i = tokens.length - 2;
    while (i >= 0) {
      if (tokens[i] === '>') {
        i--;
        cur = cur.parentNode;
        if (!cur || cur.nodeType !== 1 || !matchSimple(cur, tokens[i])) return false;
        i--;
      } else {
        const target = tokens[i];
        let anc = cur.parentNode;
        let hit = false;
        while (anc && anc.nodeType === 1 && anc !== (boundary && boundary.parentNode)) {
          if (matchSimple(anc, target)) {
            cur = anc;
            hit = true;
            break;
          }
          anc = anc.parentNode;
        }
        if (!hit) return false;
        i--;
      }
    }
    return true;
  });
}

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
    this.readOnly = false;
    this.scrollTop = 0;
    this.scrollLeft = 0;
    this.scrollHeight = 400;
    this.clientWidth = 800;
    this.clientHeight = 600;
    this.offsetWidth = 220;
    this.offsetHeight = 32;
    this.offsetTop = 20;
    this.offsetLeft = 10;
    const self = this;
    this.dataset = new Proxy({}, {
      get(_, prop) {
        const attr = 'data-' + String(prop).replace(/[A-Z]/g, m => '-' + m.toLowerCase());
        return self.getAttribute(attr);
      },
      set(_, prop, val) {
        const attr = 'data-' + String(prop).replace(/[A-Z]/g, m => '-' + m.toLowerCase());
        self.setAttribute(attr, val);
        return true;
      }
    });
    // 与真实 DOM 一致：树指针与 style 设为不可枚举，防止 Node assert/strict 失败时递归爆内存
    Object.defineProperties(this, {
      ownerDocument: { value: null, writable: true, enumerable: false, configurable: true },
      children: { value: [], writable: true, enumerable: false, configurable: true },
      parentNode: { value: null, writable: true, enumerable: false, configurable: true },
      style: { value: createStyleProxy(), writable: true, enumerable: false, configurable: true }
    });
  }
  get id() { return this.attributes.id || ''; }
  set id(v) { this.attributes.id = String(v); }
  get firstChild() { return this.children[0] || null; }
  get textContent() {
    if (this.children.length) return this.children.map(c => c.textContent).join('');
    return this._textContent;
  }
  set textContent(v) {
    this._textContent = v == null ? '' : String(v);
    this.children = [];
  }
  get innerHTML() {
    if (this.children.length) return this.children.map(c => c.innerHTML || c.textContent).join('');
    return this._textContent;
  }
  set innerHTML(v) {
    this._textContent = v == null ? '' : String(v);
    this.children = [];
  }
  get value() {
    if (this._value !== '') return this._value;
    if (this.tagName === 'TEXTAREA' || this.tagName === 'INPUT' || this.tagName === 'SELECT') return this._textContent;
    return '';
  }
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
    if (k === 'readonly') this.readOnly = true;
  }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k); }
  removeAttribute(k) {
    delete this.attributes[k];
    if (k === 'hidden') this.hidden = false;
    if (k === 'disabled') this.disabled = false;
    if (k === 'readonly') this.readOnly = false;
  }
  appendChild(child) {
    if (!child) return child;
    if (child.nodeType === 11) {
      for (const c of child.children.slice()) this.appendChild(c);
      child.children = [];
      return child;
    }
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  insertBefore(child, ref) {
    if (!child) return child;
    if (child.nodeType === 11) {
      for (const c of child.children.slice()) this.insertBefore(c, ref);
      child.children = [];
      return child;
    }
    const idx = ref ? this.children.indexOf(ref) : -1;
    child.parentNode = this;
    if (idx >= 0) this.children.splice(idx, 0, child);
    else this.children.push(child);
    return child;
  }
  removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx >= 0) { this.children.splice(idx, 1); child.parentNode = null; }
    return child;
  }
  replaceChildren(...nodes) {
    this.children.forEach(c => { c.parentNode = null; });
    this.children = [];
    nodes.forEach(n => { if (n) this.appendChild(n); });
  }
  addEventListener(type, fn) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(fn);
  }
  removeEventListener(type, fn) {
    if (!this.listeners[type]) return;
    this.listeners[type] = this.listeners[type].filter(h => h !== fn);
  }
  dispatchEvent(evt) {
    const e = evt || {};
    if (!e.target) e.target = this;
    e.currentTarget = this;
    if (!e.preventDefault) e.preventDefault = () => { e.defaultPrevented = true; };
    if (!e.stopPropagation) e.stopPropagation = () => { e._stopped = true; };
    for (const fn of (this.listeners[e.type] || []).slice()) fn.call(this, e);
    if (!e._stopped && this.parentNode && typeof this.parentNode.dispatchEvent === 'function') {
      this.parentNode.dispatchEvent(e);
    }
    return !e.defaultPrevented;
  }
  click() {
    if (this.disabled) return;
    if (typeof this.onclick === 'function') {
      this.onclick({ target: this, currentTarget: this, preventDefault() {}, stopPropagation() {} });
    }
    this.dispatchEvent({ type: 'click', target: this });
  }
  closest(sel) {
    let cur = this;
    while (cur && cur.nodeType === 1) {
      if (matchSimple(cur, sel)) return cur;
      cur = cur.parentNode;
    }
    return null;
  }
  contains(node) {
    let cur = node;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentNode;
    }
    return false;
  }
  focus() {}
  blur() {}
  scrollIntoView() {}
  getBoundingClientRect() { return { left: 0, top: 0, right: 800, bottom: 600, width: 800, height: 600 }; }
  getContext() { return makeCanvas2DStub(); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) {
    const out = [];
    const self = this;
    function walk(node) {
      if (!node || node.nodeType !== 1) return;
      if (node !== self && matchSelector(node, sel, self)) out.push(node);
      for (const c of (node.children || [])) walk(c);
    }
    walk(this);
    return out;
  }
}

async function createFullUiRuntime(opts) {
  opts = opts || {};
  const htmlEl = new DomNode('HTML');
  const bodyEl = new DomNode('BODY');
  htmlEl.appendChild(bodyEl);

  function mk(tag, id, cls) {
    const n = new DomNode(tag);
    if (id) n.id = id;
    if (cls) n.className = cls;
    return n;
  }

  const sidebar = mk('ASIDE', 'sidebar');
  const nav = mk('NAV', 'nav', 'nav');
  for (const [pg, lbl] of [['today', '今天'], ['courses', '课程库'], ['records', '学习记录'], ['chineseWorkbench', '语文训练']]) {
    const a = mk('A', '', 'nav-item');
    a.setAttribute('href', '#' + pg);
    a.setAttribute('data-page', pg);
    a.textContent = lbl;
    nav.appendChild(a);
  }
  sidebar.appendChild(nav);
  bodyEl.appendChild(sidebar);

  for (const id of ['brandVer', 'footVer', 'statusBadge', 'sideDayInfo', 'sideCountdown', 'storageAlert', 'footSave',
    'pageTitle', 'pageSub', 'topbarPageSlot', 'view', 'menuBtn', 'reloadBtn', 'themeBtn', 'askAiBtn']) {
    const el = mk(id === 'view' ? 'MAIN' : 'DIV', id);
    if (id === 'askAiBtn') el.hidden = true;
    bodyEl.appendChild(el);
  }
  const subjSel = mk('SELECT', 'subjectSelect');
  bodyEl.appendChild(subjSel);

  const docListeners = Object.create(null);
  const winListeners = Object.create(null);
  const documentObj = {
    nodeType: 9,
    readyState: 'complete',
    documentElement: htmlEl,
    body: bodyEl,
    createElement: tag => new DomNode(tag),
    createElementNS: (_, tag) => new DomNode(tag),
    createDocumentFragment: () => {
      const f = new DomNode('#FRAG');
      f.nodeType = 11;
      return f;
    },
    createTextNode: t => Object.defineProperties({ nodeType: 3, textContent: String(t == null ? '' : t) }, {
      ownerDocument: { value: null, writable: true, enumerable: false, configurable: true },
      parentNode: { value: null, writable: true, enumerable: false, configurable: true }
    }),
    getElementById: id => htmlEl.querySelector('#' + id),
    querySelector: sel => htmlEl.querySelector(sel),
    querySelectorAll: sel => htmlEl.querySelectorAll(sel),
    addEventListener: (t, fn) => { (docListeners[t] || (docListeners[t] = [])).push(fn); },
    removeEventListener: (t, fn) => { if (docListeners[t]) docListeners[t] = docListeners[t].filter(x => x !== fn); },
    dispatchEvent: evt => {
      const e = evt || {};
      e.preventDefault = e.preventDefault || (() => {});
      e.stopPropagation = e.stopPropagation || (() => {});
      for (const fn of (docListeners[e.type] || []).slice()) fn.call(documentObj, e);
    },
    getSelection: () => ({ toString: () => '' })
  };

  const mem = Object.create(null);
  const toasts = [];
  const sandbox = {
    console, URL, Date, Math, JSON, Promise, Map, Set, Array, Object, String, Number, Boolean, RegExp, Error,
    parseInt, parseFloat, isNaN, AbortController, setTimeout, clearTimeout,
    setInterval: () => 0,
    clearInterval: () => {},
    requestAnimationFrame: fn => { if (typeof fn === 'function') setTimeout(() => fn(0), 0); return 1; },
    cancelAnimationFrame: () => {},
    innerWidth: 1360,
    innerHeight: 860,
    scrollTo: () => {},
    matchMedia: () => ({ matches: true, addEventListener() {} }),
    getComputedStyle: () => ({ position: 'relative' }),
    fetch: () => Promise.resolve({ ok: false, status: 503, json: async () => ({}) }),
    localStorage: {
      getItem: k => (Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null),
      setItem: (k, v) => { mem[k] = String(v); },
      removeItem: k => { delete mem[k]; },
      clear: () => { Object.keys(mem).forEach(k => delete mem[k]); }
    },
    sessionStorage: {
      getItem: k => (Object.prototype.hasOwnProperty.call(mem, 'ss:' + k) ? mem['ss:' + k] : null),
      setItem: (k, v) => { mem['ss:' + k] = String(v); }
    },
    document: documentObj,
    location: { protocol: 'http:', hostname: '127.0.0.1', hash: '' },
    navigator: {},
    addEventListener: (t, fn) => { (winListeners[t] || (winListeners[t] = [])).push(fn); },
    removeEventListener: (t, fn) => { if (winListeners[t]) winListeners[t] = winListeners[t].filter(x => x !== fn); },
    dispatchWindowEvent: evt => { for (const fn of (winListeners[evt.type] || []).slice()) fn(evt); }
  };
  sandbox.window = sandbox;
  sandbox.global = sandbox;
  sandbox.self = sandbox;
  sandbox.document = documentObj;

  vm.createContext(sandbox);

  const uiScripts = [
    'js/data/course.js', 'js/data/dailyPlans.js', 'js/data/knowledgeBase.js', 'js/data/questionBank.js',
    'js/data/sources.js', 'js/data/questionBank5.js', 'js/core/store.js', 'js/core/engine.js', 'js/core/review_policy.js',
    'js/core/question_engine.js', 'js/core/lesson_contract.js', 'js/core/ai.js',
    'js/data/wordList.js', 'js/data/wordList3500.js', 'js/data/learningMaterials.js', 'js/data/taskContracts.js',
    'js/core/curriculum_runtime.js', 'js/data/courseContent.js', 'js/core/course_content.js', 'js/core/lesson.js',
    'js/data/physics.js', 'js/data/math.js', 'js/data/chemistry.js', 'js/data/biology.js', 'js/data/chinese.js',
    'js/data/subjectConnections.js', 'js/data/biologyContentPlugins.js', 'js/data/unifiedLessons.js',
    'js/core/subjects.js', 'js/core/review_selector.js', 'js/core/qbank5.js', 'js/data/importedPapers.js', 'js/core/papers.js',
    'js/data/physicsChecks.js', 'js/core/learning_checks.js', 'js/core/remediation.js', 'js/core/study_flow.js',
    'js/core/wrongbook.js', 'js/core/mastery.js', 'js/core/topic_test.js', 'js/core/star_map.js', 'js/core/study_support.js',
    'js/ui/dom.js', 'js/ui/reference-panels.js', 'js/ui/pages-dashboard.js', 'js/ui/pages-plan.js',
    'js/ui/pages-kb.js', 'js/ui/pages-lesson.js', 'js/ui/pages-modules.js', 'js/ui/pages-records.js',
    'js/ui/pages-learning.js', 'js/ui/pages-courses.js', 'js/ui/pages-library.js', 'js/ui/pages-physics.js',
    'js/ui/pages-papers.js', 'js/ui/pages-study-flow.js', 'js/ui/pages-teaching.js', 'js/ui/pages-settings-roadmap.js', 'js/ui/pages-settings-modals.js', 'js/ui/pages-settings.js',
    'js/ui/pages-navigation.js', 'js/ui/pages-navigation-courses.js', 'js/ui/pages-navigation-records.js', 'js/ui/pages-navigation-queues.js', 'js/ui/pages-topic-test.js', 'js/ui/pages-star-map.js',
    'js/data/chineseWorkbenchData.js', 'js/core/chinese-evaluator.js', 'js/ui/pages-chinese-workbench.js', 'js/ui/app.js'
  ];

  for (const rel of uiScripts) {
    runCached(sandbox, rel);
  }
  await new Promise(r => setTimeout(r, 25));

  const origToast = sandbox.UI.toast;
  sandbox.UI.toast = msg => {
    toasts.push(String(msg));
    if (origToast) origToast(msg);
  };
  return { ctx: sandbox, doc: documentObj, toasts };
}

/* ============================================================================
 * 测试用例执行
 * ============================================================================ */

(async function main() {
  console.log('======================================================================');
  console.log('   PLAN B VERIFICATION: CHINESE TRACK 1 + WORKBENCH DECOUPLING');
  console.log('======================================================================\n');

  await test('PlanB-1: index.html 脚本顺序与 5 项主导航守卫', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const iBio = html.indexOf('js/data/biology.js');
    const iChi = html.indexOf('js/data/chinese.js');
    const iUni = html.indexOf('js/data/unifiedLessons.js');
    const iSub = html.indexOf('js/core/subjects.js');
    assert.ok(iBio > 0 && iChi > iBio, 'chinese.js 必须在 biology.js 之后加载');
    assert.ok(iUni > iChi && iSub > iUni, 'chinese.js 必须在 unifiedLessons.js 与 subjects.js 之前加载');

    const navBlock = html.slice(html.indexOf('<nav'), html.indexOf('</nav>'));
    const navItems = navBlock.match(/class="nav-item[^"]*"/g) || [];
    assert.equal(navItems.length, 5, '#nav 必须保持严格 5 项主导航（含设置）');
    assert.ok(navBlock.includes('data-page="chineseWorkbench"'));
    assert.ok(navBlock.includes('data-page="settings"'));
  });

  await test('PlanB-2: 未加载 chinese.js 时向后兼容（保持 5 科，不破坏旧回归）', () => {
    const { ctx } = createCoreRuntime({ includeChinese: false });
    assert.deepEqual(Array.from(ctx.Subjects.enabled()), ['english', 'physics', 'math', 'chemistry', 'biology']);
    assert.equal(ctx.Subjects.registry.chinese, undefined, '未加载 chinese.js 时 registry.chinese 必须为 undefined');
    assert.equal(ctx.StarMap.SUBJECTS.indexOf('chinese'), -1, '未加载 chinese.js 时 StarMap.SUBJECTS 不含 chinese');
    assert.equal(ctx.Store.defaultState().studyFlow.preferences.subjects.indexOf('chinese'), -1);
  });

  await test('PlanB-3: 加载 chinese.js + unifiedLessons.js 后 6 科启用与 6 专题 19 节语文微课结构完备', () => {
    const { ctx } = createCoreRuntime({ includeChinese: true });
    const enabled = Array.from(ctx.Subjects.enabled());
    assert.equal(enabled.length, 6, 'Subjects.enabled() 必须包含 6 科');
    assert.ok(enabled.includes('chinese'), 'Subjects.enabled() 必须包含 chinese');
    assert.equal(ctx.Subjects.registry.chinese.name, '语文');
    assert.equal(ctx.Subjects.registry.chinese.enabled, true);

    const chapters = ctx.Subjects.chapters('chinese');
    assert.equal(chapters.length, 6, '语文应包含 6 个高考一轮专题章');
    assert.deepEqual(
      Array.from(chapters, c => c.title),
      [
        '非形式逻辑与思辨论证',
        '现代文阅读解题方法',
        '语用规律与篇章架构',
        '文言实虚词与句式通法',
        '古代诗歌鉴赏与情境默写',
        '高考思辨写作审题与升格'
      ]
    );

    const catalog = ctx.Subjects.catalog('chinese', 'lessons');
    assert.ok(catalog.length >= 19, '语文目录至少应有 19 节微课（Batch 1 扩编后）');

    const requiredCoreKids = [
      'CHI-LOGIC-L01', 'CHI-LOGIC-L02', 'CHI-LOGIC-L03', 'CHI-LOGIC-L04',
      'CHI-LOGIC-L05', 'CHI-LOGIC-L06', 'CHI-LOGIC-L07', 'CHI-LOGIC-L08',
      'CHI-ANC-001', 'CHI-ANC-002', 'CHI-ANC-003', 'CHI-ANC-004', 'CHI-ANC-006',
      'CHI-READ-001', 'CHI-READ-002', 'CHI-USE-001', 'CHI-USE-002',
      'CHI-POE-001', 'CHI-WRITE-001'
    ];
    const catalogIds = new Set(catalog.map(x => x.id));
    for (const kid of requiredCoreKids) {
      assert.ok(catalogIds.has(kid), `${kid} 必须已编入语文目录`);
    }

    const roadmap = ctx.CHINESE_CONTENT && ctx.CHINESE_CONTENT.roadmap;
    assert.ok(roadmap && Array.isArray(roadmap.stages) && roadmap.stages.length === 4, 'CHINESE_CONTENT.roadmap 必须包含 4 个备考阶段');
    for (const ch of chapters) {
      assert.ok(roadmap.by_module && roadmap.by_module[ch.id] && roadmap.by_module[ch.id].pair, `专题 ${ch.id} 必须配置轨 2 配对实战`);
    }

    const api = ctx.SubjectLearning.get('chinese');
    assert.ok(api, 'SubjectLearning.get("chinese") 必须存在');

    for (const item of catalog) {
      const kid = item.id;
      const u = ctx.Subjects.getUnifiedLesson('chinese', kid);
      assert.ok(u && u.isUnifiedV3 === true, `${kid} 必须加载为 isUnifiedV3 === true`);
      assert.equal(u.meta, undefined, `${kid} 在前端产物中必须已剥离 meta`);
      const reqs = ctx.Subjects.requiredQuestionsForLesson('chinese', kid);
      const retests = ctx.Subjects.retestQuestionsForLesson('chinese', kid);
      assert.ok(reqs.length >= 4, `${kid} 至少应配齐 4 道正式必做题（当前 ${reqs.length}）`);
      assert.ok(retests.length >= 2, `${kid} 至少应配齐 2 道重测题`);
      assert.ok(reqs.every(q => !q.placeholder) && retests.every(q => !q.placeholder), `${kid} 不得含占位题`);
    }
  });

  await test('PlanB-4: 全部 isUnifiedV3 语文微课必做练习门禁生效', () => {
    const { ctx } = createCoreRuntime({ includeChinese: true });
    const api = ctx.SubjectLearning.get('chinese');
    const allKids = ctx.Subjects.catalog('chinese', 'lessons').map(x => x.id);
    assert.ok(allKids.length >= 19);

    // 全部语文微课初始必做 >=4 题且未答齐前均被拦截（动态适配 V4 扩至 5 题的课程）
    for (const kid of allKids) {
      const expected = ctx.Subjects.requiredQuestionsForLesson('chinese', kid).length;
      assert.ok(expected >= 4, `${kid} 正式必做题数应 >= 4`);
      assert.equal(api.requiredQuestionIds(kid).length, expected, `${kid} requiredQuestionIds 应为 ${expected}`);
      assert.equal(api.unansweredRequiredIds(kid).length, expected, `${kid} 初始未答必做题应为 ${expected}`);
      const gateFinish = api.finish(kid);
      assert.equal(gateFinish.ok, false, `${kid} 未做完必做题时 finish() 必须拦截`);
      assert.ok(gateFinish.reason.includes(expected + ' 题未完成'), `${kid} 拦截提示应包含 "${expected} 题未完成"，实际=${gateFinish.reason}`);
      const gateReview = api.conceptReview(kid, 'understood');
      assert.equal(gateReview.ok, false, `${kid} 未做完必做题时 conceptReview() 必须拦截`);
    }

    // 在 CHI-LOGIC-L01 依次完成全部必做题后门禁解锁并可学完落盘
    const kid = 'CHI-LOGIC-L01';
    const reqs = ctx.Subjects.requiredQuestionsForLesson('chinese', kid);
    for (let i = 0; i < reqs.length - 1; i++) {
      const q = reqs[i];
      assert.ok(api.submit(kid, q.id, q.answer_id || q.answer).ok);
      assert.equal(api.unansweredRequiredIds(kid).length, reqs.length - 1 - i);
      assert.equal(api.finish(kid).ok, false, '仍剩必做题时 finish() 必须继续拦截');
    }
    const qLast = reqs[reqs.length - 1];
    assert.ok(api.submit(kid, qLast.id, qLast.answer_id || qLast.answer).ok);
    assert.equal(api.unansweredRequiredIds(kid).length, 0);
    assert.equal(api.finish(kid).ok, true, '答完全部必做题后 finish() 必须放行');
    assert.equal(api.completed(kid), true);

    // 持久化与 progress.chinese 双向同步
    ctx.Store.save(true);
    ctx.Store.load();
    assert.ok(ctx.Store.get().progress.chinese[kid].completedAt, 'progress.chinese 应记录完成时间');
    assert.equal(ctx.SubjectLearning.get('chinese').completed(kid), true);
  });

  await test('PlanB-5: 语文微课错题并入次日巩固复习并从 retest[] 换题重测（支持 mcq + fill/open AI 批改）；外源错题仍支持 Remediation causes.chinese', async () => {
    const { ctx } = createCoreRuntime({ includeChinese: true });
    ctx.AI = {
      isAIReady: () => true,
      gradeQuestion: (params) => {
        assert.equal(params.subject, 'chinese');
        return Promise.resolve({
          ok: true,
          data: {
            correct: true,
            score: 5,
            max_score: 5,
            thought: '采分点全部准确命中',
            solution: params.standardAnswer || '规范参考作答'
          }
        });
      }
    };
    const api = ctx.SubjectLearning.get('chinese');
    const kid = 'CHI-ANC-001';
    const reqs = ctx.Subjects.requiredQuestionsForLesson('chinese', kid);
    const retests = ctx.Subjects.retestQuestionsForLesson('chinese', kid);
    const retestIds = new Set(retests.map(q => q.id));
    assert.ok(reqs.some(q => q.type === 'fill') && reqs.some(q => q.type === 'open'), 'CHI-ANC-001 升级为 v2 后必须含 fill 与 open 动笔实战题');

    async function submitCorrectly(targetKid, q, roundNum) {
      if (q.type === 'fill' || q.type === 'open') {
        const res = await api.submitWithAI(targetKid, q.id, q.answer, roundNum);
        assert.equal(res.ok, true, `${q.id} (${q.type}) submitWithAI 应成功: ${res && res.reason}`);
        if (q.type === 'fill') assert.equal(res.localExact, true, `${q.id} 精准填空应命中 local-exact 快车道`);
        if (q.type === 'open') assert.equal(res.ai, true, `${q.id} 主观简答/翻译应走 AI 批改`);
        return res;
      }
      const res = api.submit(targetKid, q.id, q.option_ids && q.option_ids.length ? (q.answer_id || q.answer) : q.answer, roundNum);
      assert.equal(res.ok, true);
      return res;
    }

    // (1) v3.1 语文微课随堂答错：走解法一并入次日巩固复习，不另建重复 course:chinese:* 补习卡
    const q0 = reqs[0];
    const wrongOpt = q0.option_ids.find(o => o !== (q0.answer_id || q0.answer));
    const subRes = api.submit(kid, q0.id, wrongOpt);
    assert.equal(subRes.ok, true);
    assert.equal(subRes.response.correct, false);

    assert.equal(ctx.Remediation.state()['course:chinese:' + kid + ':1:' + q0.id], undefined, 'v3.1 微课错题不建重复 course:chinese:* 补习卡');
    const revRow = (ctx.Store.get().reviews || []).find(r => r.subject === 'chinese' && r.knowledgeId === kid && r.triggerQuestionId === q0.id);
    assert.ok(revRow && revRow.mode === 'merged-review' && revRow.scheduledFor === api.dayKey(1), '应写入次日 merged-review 队列');

    // 完成首学剩余题（含 fill 本地精准判与 open 在线 AI 判）并结课 → 次日排为巩固复习
    for (let i = 1; i < reqs.length; i++) {
      await submitCorrectly(kid, reqs[i], 1);
    }
    assert.equal(api.conceptReview(kid, 'again', 1).ok, true);
    assert.equal(api.context(kid).dueDate, api.dayKey(1));

    ctx.advance(1);
    assert.equal(api.retry(kid).ok, true);
    const r2Ids = Array.from(api.requiredQuestionIds(kid));
    assert.equal(r2Ids[0], q0.id, '第 2 轮巩固复习首位应为上轮错题重做');
    assert.equal(api.question(kid, r2Ids[0]).reviewSource, 'wrong-retry', '上轮错题应标为 wrong-retry');
    const r2FreshIds = r2Ids.slice(1);
    assert.ok(r2FreshIds.length >= 2 && r2FreshIds.every(id => retestIds.has(id) && id !== q0.id), '第 2 轮重做错题后必须从 retest[] 抽取与原题互斥的新题');
    for (const qid of r2Ids) {
      const rq = api.question(kid, qid);
      await submitCorrectly(kid, rq, 2);
    }
    assert.equal(api.conceptReview(kid, 'understood', 2).ok, true);
    assert.equal(api.context(kid).dueDate, api.dayKey(5), '第 2 轮全对后复习间隔推进至 +5 天');
    assert.equal((ctx.Store.get().reviews || []).filter(r => r.knowledgeId === kid && r.status === 'pending').length, 0);

    // (2) 外源/试卷语文错题仍完整走 Remediation + causes.chinese（gloss / reading / poetry / logic）
    const kid2 = 'CHI-ANC-002';
    const qPaper = ctx.Subjects.requiredQuestionsForLesson('chinese', kid2)[0];
    const retest2Ids = new Set(ctx.Subjects.retestQuestionsForLesson('chinese', kid2).map(q => q.id));
    const remId = 'paper:chinese:CHI-PAPER-1:Q1';
    const rem = ctx.Remediation.ensure(remId, 'chinese', qPaper, { kind: 'paper', title: '语文阶段检测' });
    rem.dueDate = api.dayKey(1);
    rem.status = 'retest';

    assert.equal(ctx.Remediation.setCause(remId, 'gloss').ok, true);
    const g = ctx.Remediation.guidance(rem);
    assert.ok(g && g.tip && g.tip.length > 0, 'causes.chinese 必须能生成语文指导提示');
    assert.equal(ctx.Remediation.setCause(remId, 'reading').ok, true);
    assert.ok(ctx.Remediation.guidance(rem).tip.includes('原文'));
    assert.equal(ctx.Remediation.setCause(remId, 'poetry').ok, true);
    assert.ok(ctx.Remediation.guidance(rem).tip.includes('意象'));
    assert.equal(ctx.Remediation.setCause(remId, 'logic').ok, true);

    assert.equal(ctx.Remediation.start(remId).ok, false);
    ctx.advance(1);
    const startRes = ctx.Remediation.start(remId);
    assert.equal(startRes.ok, true);
    const chosen = rem.active.question;
    assert.ok(chosen && chosen.id !== qPaper.id && retest2Ids.has(chosen.id), '试卷补习必须优先从 retest[] 换题复测');
    assert.equal(ctx.Remediation.submit(remId, chosen.answer_id || chosen.answer).ok, true);
    assert.equal(rem.status, 'resolved');
    assert.equal(ctx.Remediation.pending(rem), false);
  });

  await test('PlanB-6: Mastery & StarMap 仅计客观首答、防曝光且与 chineseWorkbench 物理隔离 (B1/B2)', async () => {
    const { ctx } = createCoreRuntime({ includeChinese: true });
    ctx.AI = {
      isAIReady: () => true,
      gradeQuestion: () => Promise.resolve({
        ok: true,
        data: { correct: false, score: 1, max_score: 5, thought: '漏译关键字', solution: '规范译文参考' }
      })
    };
    assert.ok(ctx.StarMap.SUBJECTS.includes('chinese'), 'StarMap.SUBJECTS 必须包含 chinese');
    const chiTotal = ctx.Subjects.catalog('chinese', 'lessons').length;
    assert.equal(ctx.StarMap.counts('chinese').active, chiTotal, `语文星图活跃星必须与目录数一致 (${chiTotal})`);
    assert.equal(ctx.StarMap.state('chinese', 'CHI-ANC-001'), 'dark');

    // (a) B1 物理隔离：写入大量工作台作文/深读草稿与会话，绝不污染 Mastery / Wrongbook / StarMap
    const S = ctx.Store.get();
    S.chineseWorkbench.drafts['CHI-ESSAY-01'] = { title: '思辨', v1: '这是很长的作文草稿'.repeat(30), diag1: { score: { earned: 50, total: 60 } } };
    S.chineseWorkbench.drafts['CHI-DEEP-D01'] = { v1: '费曼概括', diag1: { score: { earned: 5, total: 6 } } };
    S.chineseWorkbench.sessions.push({ id: 'wb-s1', sliceId: 'CHI-ESSAY-01', score: 50 });

    assert.equal(ctx.Mastery.evidence().filter(r => r.subject === 'chinese').length, 0, '工作台主观草稿不得进入 Mastery');
    assert.equal(ctx.Wrongbook.collect().filter(w => w.subject === 'chinese').length, 0, '工作台主观训练不得进入 Wrongbook');
    assert.equal(ctx.StarMap.counts('chinese').lit, 0);

    // (b) B2 曝光排除与自评隔离：先在答前曝光 CHI-ANC-002-P01，推进时间后再作答不得算作独立首答证据
    const api = ctx.SubjectLearning.get('chinese');
    const anc2Reqs = ctx.Subjects.requiredQuestionsForLesson('chinese', 'CHI-ANC-002');
    assert.equal(api.expose('CHI-ANC-002', [anc2Reqs[0].id], 'preview').ok, true);
    ctx.advance(1);
    assert.equal(api.submit('CHI-ANC-002', anc2Reqs[0].id, anc2Reqs[0].answer_id || anc2Reqs[0].answer).ok, true);
    assert.equal(ctx.Mastery.byKnowledge('chinese', 'CHI-ANC-002').samples, 0, '先曝光后作答不得计入独立首答');
    assert.equal(ctx.StarMap.state('chinese', 'CHI-ANC-002'), 'dark');

    // 自评/非客观结果（correct: null）不计入 Mastery 或点亮 StarMap
    S.attempts.push({ questionId: 'CHI-ANC-003-SR', knowledgeId: 'CHI-ANC-003', subject: 'chinese', correct: null, at: '2026-11-18T04:00:00Z' });
    assert.equal(ctx.Mastery.byKnowledge('chinese', 'CHI-ANC-003').samples, 0, '非客观结果不得计入 Mastery');
    assert.equal(ctx.StarMap.state('chinese', 'CHI-ANC-003'), 'dark');

    // (c) 未曝光客观首答累计 >=2 且正确率 >=50% 点亮星图，并触发成就棘轮（含 fill 与 AI 判分 open）
    const anc1Reqs = ctx.Subjects.requiredQuestionsForLesson('chinese', 'CHI-ANC-001');
    assert.equal(api.submit('CHI-ANC-001', anc1Reqs[0].id, anc1Reqs[0].answer_id || anc1Reqs[0].answer).ok, true);
    assert.equal(ctx.Mastery.byKnowledge('chinese', 'CHI-ANC-001').samples, 1);
    assert.equal(ctx.StarMap.state('chinese', 'CHI-ANC-001'), 'glimmer');

    assert.equal(api.submit('CHI-ANC-001', anc1Reqs[1].id, anc1Reqs[1].answer_id || anc1Reqs[1].answer).ok, true);
    const sumLit = ctx.Mastery.byKnowledge('chinese', 'CHI-ANC-001');
    assert.equal(sumLit.samples, 2);
    assert.equal(sumLit.accuracy, 100);
    assert.equal(ctx.StarMap.state('chinese', 'CHI-ANC-001'), 'lit');

    // 后续 fill / open 答错导致实时正确率降到 50% 以下，已点亮星图因棘轮不熄灭
    const wrongFill = await api.submitWithAI('CHI-ANC-001', anc1Reqs[2].id, '完全错误答案');
    assert.equal(wrongFill.ok, true);
    assert.equal(wrongFill.response.correct, false);
    const wrongOpen = await api.submitWithAI('CHI-ANC-001', anc1Reqs[3].id, '错误译文');
    assert.equal(wrongOpen.ok, true);
    assert.equal(wrongOpen.response.correct, false);
    assert.equal(ctx.Mastery.byKnowledge('chinese', 'CHI-ANC-001').samples, 4, 'fill/open AI 批改首次独立作答须计入掌握度样本 (B2)');
    assert.equal(ctx.StarMap.state('chinese', 'CHI-ANC-001'), 'lit', '成就棘轮：已点亮星图不因后续答错熄灭');
  });

  await test('PlanB-7: StudyFlow 排程调度 chinese 微课，且老存档迁移只引入一次', () => {
    const { ctx } = createCoreRuntime({ includeChinese: true });
    assert.ok(ctx.Store.defaultState().studyFlow.preferences.subjects.includes('chinese'));

    // 生成默认 6 科每日排程
    const res = ctx.StudyFlow.generate(360, ctx.Subjects.enabled(), 'normal');
    assert.equal(res.ok, true);
    const chineseTasks = res.plan.items.filter(x => x.subject === 'chinese');
    assert.ok(chineseTasks.length >= 1, 'StudyFlow.generate(360) 必须调度 chinese 微课');
    assert.ok(chineseTasks.every(x => x.kind === 'subject'));
    assert.ok(
      chineseTasks.some(x => x.kid === 'CHI-LOGIC-L01' || x.kid === 'CHI-ANC-001'),
      '应从无先修起点课（v4 已备起点 CHI-ANC-001 或常规起点 CHI-LOGIC-L01）开始排程，实际=' + chineseTasks.map(x => x.kid).join(',')
    );
    assert.equal(ctx.SubjectLearning.get('chinese').prerequisites(chineseTasks[0].kid).length, 0, '首节排入的语文课必须无未满足前置');

    // 老存档迁移：未带 chineseAdded 时自动并入一次；之后用户显式取消则保留取消
    const backup = JSON.parse(ctx.Store.exportJSON());
    delete backup._checksum;
    delete backup.payload.studyFlow.chineseAdded;
    backup.payload.studyFlow.preferences.subjects = ['english', 'physics'];
    ctx.Store.importJSON(JSON.stringify(backup), 'replace');
    assert.ok(ctx.StudyFlow.state().preferences.subjects.includes('chinese'), '老存档首次升级应自动并入 chinese');
    assert.equal(ctx.StudyFlow.state().studyFlow ? undefined : ctx.StudyFlow.state().chineseAdded, true);

    ctx.StudyFlow.state().preferences.subjects = ['english', 'physics'];
    ctx.Store.save(true);
    ctx.Store.load();
    assert.deepEqual(Array.from(ctx.StudyFlow.state().preferences.subjects), ['english', 'physics'], '用户取消语文后重载必须尊重用户选择');
  });

  await test('PlanB-8: ChineseEvaluator 彻底分离 writing / logic 提示词并支持双粒度评测', async () => {
    const { ctx } = createCoreRuntime({ includeChinese: true });
    const ev = ctx.ChineseEvaluator;
    assert.ok(ev && ev.PROMPTS);
    assert.notEqual(ev.PROMPTS.writing, ev.PROMPTS.logic, 'writing 与 logic 系统提示词必须分离');
    assert.equal(ev.PROMPTS.language_use, ev.PROMPTS.logic, 'language_use 必须指向 logic 短题引擎');
    assert.equal(ev.PROMPTS.logic_writing, ev.PROMPTS.writing, 'logic_writing 兼容别名应落到 writing');

    assert.equal(ev.choosePrompt('writing', 'writing'), ev.PROMPTS.writing);
    assert.equal(ev.choosePrompt('writing', 'logic_writing'), ev.PROMPTS.writing);
    assert.equal(ev.choosePrompt('language_use', 'logic_writing'), ev.PROMPTS.logic);
    assert.equal(ev.choosePrompt('logic', ''), ev.PROMPTS.logic);

    // 校验在线请求传参（骨架模式 vs 逻辑语用短题）
    const captured = [];
    ctx.AI = {
      generate: (msgs) => {
        captured.push(msgs);
        return Promise.resolve({
          ok: true,
          content: JSON.stringify({ score: { earned: 45, total: 60 }, key_points: [], thinking_flaws: [], socratic_guidance: [], rewrite_suggestions: 'ok' })
        });
      }
    };

    const writingSlice = {
      id: 'CHI-ESSAY-01',
      type: 'writing',
      section: 'writing',
      writingGranularity: 'skeleton',
      source: '2024 高考',
      title: '答案与疑问',
      materialParagraphs: [{ index: 1, text: '问题会越来越少吗？' }],
      question: { stem: '写提纲与核心段', maxScore: 60, rubric: [{ point: '立意', standard: '思辨' }] }
    };
    await ev.evaluate({ slice: writingSlice, writingGranularity: 'skeleton', studentAnswer: '自拟标题：靶心与追问\n一、靶心界定...' });
    assert.equal(captured[0][0].content, ev.PROMPTS.writing, '骨架作文必须使用 PROMPTS.writing');
    assert.ok(captured[0][1].content.includes('骨架与核心段微练') && captured[0][1].content.includes('granularity=skeleton'));

    const logicSlice = {
      id: 'lu-1',
      type: 'language_use',
      section: 'logic_writing',
      source: '语用',
      title: '病句',
      materialParagraphs: [{ index: 1, text: '通过这次活动，使我明白了道理。' }],
      question: { stem: '修改病句', maxScore: 4, rubric: [{ point: '主语残缺', standard: '删去通过或使' }] }
    };
    await ev.evaluate({ slice: logicSlice, studentAnswer: '删去“通过”或“使”。' });
    assert.equal(captured[1][0].content, ev.PROMPTS.logic, '语用/逻辑题即使带旧 section=logic_writing 也必须使用 PROMPTS.logic');

    // 校验离线降级：骨架模式不按 800 字机械报缺，全篇模式保持 32 / 42 / 48 阶梯
    const skFb = ev.generateLocalFallback(writingSlice, '骨架与核心段测试文本'.repeat(20), 1, { writingGranularity: 'skeleton' });
    assert.ok(!skFb.thinking_flaws[0].diagnosis.includes('未达高考 800 字'), '骨架微练离线提示不得报错未达 800 字');
    assert.ok(skFb.thinking_flaws[0].diagnosis.includes('200–450 字'));

    const fullSlice = Object.assign({}, writingSlice, { writingGranularity: 'full' });
    assert.equal(ev.generateLocalFallback(fullSlice, '短'.repeat(100), 1, { writingGranularity: 'full' }).score.earned, 32);
    assert.equal(ev.generateLocalFallback(fullSlice, '中'.repeat(500), 1, { writingGranularity: 'full' }).score.earned, 42);
    assert.equal(ev.generateLocalFallback(fullSlice, '长'.repeat(820), 1, { writingGranularity: 'full' }).score.earned, 48);
  });

  await test('PlanB-9: UI 联调（思辨写作双模式、logic_writing 重定向、跨轨双向跳转、6 科课程库与星图）', async () => {
    const { ctx, doc } = await createFullUiRuntime();

    // 1. 进入语文训练，验证纯 4 板块 + 无工作台逻辑微课 + chrome 副文案 + statusBadge 隐藏
    ctx.App.go('chineseWorkbench');
    assert.equal(doc.getElementById('statusBadge').style.display, 'none', '进入语文训练时必须隐藏 statusBadge');
    assert.equal(doc.getElementById('brandVer').textContent, '语文 · 训练');
    assert.match(doc.getElementById('sideCountdown').textContent, /距高考 \d+ 天/);

    const secBtns = doc.getElementById('topbarPageSlot').querySelectorAll('.cwb-section-btn');
    assert.deepEqual(secBtns.map(b => b.getAttribute('data-section')), ['deep_reading', 'writing', 'classical_poetry', 'literature_subtext']);
    const writingBtn = secBtns.find(b => b.getAttribute('data-section') === 'writing');
    const essayCount = ctx.ChineseWorkbenchData.getEssayPrompts().length;
    assert.ok(essayCount >= 4 && writingBtn.textContent.includes('思辨写作') && writingBtn.textContent.includes('0/' + essayCount), `思辨写作应只统计 ${essayCount} 篇作文进度 (0/${essayCount})，不得混入逻辑微课`);

    // 2. 点击「思辨写作」：验证双粒度切换、subtitle 与 evaluate 传参
    writingBtn.click();
    assert.equal(doc.getElementById('view').querySelector('.cwb-logic-lesson-card'), null);
    assert.equal(doc.getElementById('view').querySelector('.cwb-quiz-box'), null);
    assert.equal(ctx.Pages.chineseWorkbench.sub(), '思辨写作 · 高考作文答题卡');

    const skBtn = doc.getElementById('view').querySelectorAll('.cwb-granularity-btn').find(b => b.getAttribute('data-granularity') === 'skeleton');
    assert.ok(skBtn, '必须渲染骨架与核心段微练按钮');
    skBtn.click();
    assert.ok(doc.getElementById('view').querySelector('.cwb-essay-shell.is-skeleton-granularity'));
    assert.equal(ctx.Pages.chineseWorkbench.sub(), '思辨写作 · 骨架微练');
    assert.ok(doc.getElementById('cwbWordCountV1').textContent.includes('骨架微练'));

    // 在骨架模式下提交，检查传给 ChineseEvaluator.evaluate 的 writingGranularity
    let evalCallArgs = null;
    const origEval = ctx.ChineseEvaluator.evaluate;
    ctx.ChineseEvaluator.evaluate = (params, opts) => {
      evalCallArgs = { params, opts };
      return origEval.call(ctx.ChineseEvaluator, params, opts);
    };
    const ta = doc.getElementById('cwbInputV1');
    ta.value = '标题：立意靶心\n起承转合提纲与核心说理段演示文本。'.repeat(6);
    ta.dispatchEvent({ type: 'input', target: ta });
    doc.getElementById('cwbSubmitBtn').click();
    await new Promise(r => setTimeout(r, 20));
    assert.ok(evalCallArgs && evalCallArgs.params.writingGranularity === 'skeleton', '骨架微练提交必须传递 writingGranularity="skeleton"');
    assert.equal(evalCallArgs.params.section, 'writing');

    // 3. Alt+2 快捷键从古诗文直切 'writing'
    secBtns[2].click(); // classical_poetry
    assert.ok(doc.getElementById('view').querySelector('.cwb-classic-view'));
    doc.dispatchEvent({ type: 'keydown', altKey: true, key: '2' });
    assert.ok(doc.getElementById('view').querySelector('.cwb-essay-shell'), 'Alt+2 必须切到思辨写作');

    // 4. 跨轨深链跳转：工作台「逻辑与语用微课 →」 -> 课程库 (chinese) -> 「前往语文训练 →」
    const crossBtn = doc.getElementById('view').querySelector('.cwb-toolbar-cross-btn');
    assert.ok(crossBtn && crossBtn.textContent.includes('逻辑与语用微课'));
    crossBtn.click();
    assert.equal(ctx.App.current(), 'courses', '点击跨轨按钮必须跳转到课程库');
    assert.equal(ctx.Subjects.active(), 'chinese', '点击跨轨按钮必须选中 chinese 学科');

    const coursesText = doc.getElementById('view').textContent;
    assert.ok(
      coursesText.includes('语文') &&
      coursesText.includes('非形式逻辑与思辨论证') &&
      coursesText.includes('现代文阅读解题方法') &&
      coursesText.includes('文言实虚词与句式通法') &&
      coursesText.includes('古代诗歌鉴赏与情境默写') &&
      coursesText.includes('高考思辨写作审题与升格'),
      '课程库应展示 6 科中的语文 6 大专题与全部微课'
    );
    const notice = doc.getElementById('view').querySelector('.nav-chinese-track1-notice');
    assert.ok(notice && notice.textContent.includes('语文基础微课'), '语文课程库顶部应渲染轨 1 引导横幅');
    const roadmapCard = doc.getElementById('view').querySelector('.nav-chinese-roadmap-card');
    assert.ok(roadmapCard && roadmapCard.textContent.includes('2027 福建新高考语文双轨总路线'), '语文课程库顶部应渲染可折叠双轨总路线图');
    const pairBar = doc.getElementById('view').querySelector('.nav-ch-pair-bar');
    assert.ok(pairBar && pairBar.textContent.includes('配套「语文训练」'), '语文专题头卡下方应渲染轨 2 配套实战条');

    // 验证专题配套实战条点击可直达工作台指定板块并保留 B1 隔离
    const pairBtn = pairBar.querySelector('button');
    assert.ok(pairBtn);
    pairBtn.click();
    assert.equal(ctx.App.current(), 'chineseWorkbench', '点击专题配套实战条必须直达语文训练工作台');
    assert.equal(ctx.Mastery.evidence().filter(r => r.subject === 'chinese').length, 0, '双轨路线图与跳转不得污染客观 Mastery');

    // 切回课程库并验证原引导横幅「前往语文训练」主按钮
    ctx.Subjects.select('chinese');
    ctx.App.go('courses');
    const backBtn = doc.getElementById('view').querySelector('.nav-chinese-track1-notice button');
    assert.ok(backBtn && backBtn.textContent.includes('前往语文训练'));
    backBtn.click();
    assert.equal(ctx.App.current(), 'chineseWorkbench', '点击引导横幅按钮必须跳回语文训练工作台');

    // 验证 openTarget 切至写作骨架微练与精准篇目
    const openRes = ctx.Pages.chineseWorkbench.openTarget({ section: 'writing', itemIds: ['CHI-ESSAY-02'], granularity: 'skeleton' });
    assert.equal(openRes.ok, true);
    assert.equal(openRes.section, 'writing');
    assert.equal(openRes.itemId, 'CHI-ESSAY-02');
    assert.ok(doc.getElementById('view').querySelector('.cwb-essay-shell.is-skeleton-granularity'), 'openTarget(skeleton) 必须直达写作骨架微练模式');

    // 验证解绑错配轨 2 卡片 + 语文正课专属「左阅右写」双栏课堂（CHI-ANC-001 标杆课）
    ctx.App.go('today');
    assert.equal(doc.getElementById('view').querySelector('.nav-chinese-drill-card'), null, '今日页侧栏不再硬塞易错配的轨 2 推荐卡');

    ctx.LearningUI.openCourse('chinese', 'CHI-ANC-001');
    const dualShell = doc.getElementById('view').querySelector('.chinese-dual-classroom');
    assert.ok(dualShell, '语文正课必须渲染专属左阅右写双栏课堂 .chinese-dual-classroom');
    assert.ok(dualShell.querySelector('.chinese-dual-left'), '必须包含左侧阅读栏');
    assert.ok(dualShell.querySelector('.chinese-dual-resizer'), '必须包含可拖拽中缝分隔条');
    assert.ok(dualShell.querySelector('.chinese-dual-right'), '必须包含右侧动笔实战栏');
    assert.equal(doc.getElementById('view').querySelector('.chinese-pair-cta-card'), null, '单点语文正课内不再挂载错配的轨 2 跳转卡');

    const matTab = dualShell.querySelectorAll('.chinese-dual-tab').find(b => b.getAttribute('data-dual-tab') === 'material');
    assert.ok(matTab, '配有 reading_material 的标杆课须渲染「本课实战选段」页签');
    matTab.click();
    const rmCard = dualShell.querySelector('.chinese-rm-card');
    assert.ok(rmCard && rmCard.textContent.includes('范仲淹传') && rmCard.textContent.includes('董宣传'), '点击选段页签后左栏应展示本课专属文言选段');

    // 验证 AI 批改主观题时自动注入本课 reading_material 上下文
    let capturedGradeParams = null;
    ctx.AI.isAIReady = () => true;
    ctx.AI.gradeQuestion = (params) => {
      capturedGradeParams = params;
      return Promise.resolve({
        ok: true,
        data: { correct: true, score: 5, max_score: 5, thought: '采分点准确', solution: '规范译文' }
      });
    };
    const aiGradeRes = await ctx.SubjectLearning.get('chinese').submitWithAI('CHI-ANC-001', 'CHI-ANC-001-P04', '董宣拦停马车拉住马缰，大声数落公主过失，喝令家奴下车后当场击杀。', 1);
    assert.equal(aiGradeRes.ok, true);
    assert.ok(capturedGradeParams && capturedGradeParams.context.includes('董宣字少平'), 'AI 批改须自动携带本课 reading_material 原文与注释上下文');

    // 5. 星图视图支持语文筛选（并等待 Canvas attach 挂载一帧确保零异常）
    ctx.App.go('mastery');
    await new Promise(r => setTimeout(r, 35));
    const starText = doc.getElementById('view').textContent;
    assert.ok(starText.includes('语文'), '掌握度星图应渲染语文筛选入口');

    // 6. logic_writing 兼容重定向代码守护（不改源码前提下确认入口重映射存在）
    const uiSrc = fs.readFileSync(path.join(root, 'js/ui/pages-chinese-workbench.js'), 'utf8');
    assert.ok(/if\s*\(secKey\s*===\s*'logic_writing'\)\s*secKey\s*=\s*'writing'/.test(uiSrc));
    assert.ok(/if\s*\(state\.currentSection\s*===\s*'logic_writing'\)\s*\{\s*state\.currentSection\s*=\s*'writing'/.test(uiSrc));
  });

  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;
  console.log('\n[chinese-track1-planb] ' + passed + '/' + results.length + ' passed, ' + failed + ' failed');
  if (failed > 0) process.exit(1);
})();
