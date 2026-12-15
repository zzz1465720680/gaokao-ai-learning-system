#!/usr/bin/env node
/**
 * tools/tests/word-lookup.cjs
 *
 * 永久自动化回归测试，覆盖英语练习区「只查单词、绝不泄题」点词气泡与轻量生词本：
 * 1. AI.lookupEnglishWord 单字严格校验、防注入与防泄题 Prompt、快通道参数、JSON 解析与取消控制；
 * 2. 真实 WORD_LIST_3500 + WORD_LIST + 补充词离线秒查、人名噪声清洗、词形还原、英美拼写与复合词拆分；
 * 3. DOM 增强与学科隔离（仅英语练习区激活、不包裹讲义区/非英语学科/限时考场未交卷、不破坏 StudyAssist BLOCKED）；
 * 4. 题干单击查词、选项默认双击/Alt+单击与「选项单击查词」模式防误触单选；
 * 5. 未收录词走在线单字 AI 速查 + localStorage 持久化缓存（二次 0 次网络请求）+ 离线词根线索降级；
 * 6. 练习生词本（Store.ui.vocabNotebook）增删查复制清空，严格遵守 B2 与 SCHEMA=4 零污染边界；
 * 7. ESC 分层优先级（WordLookup -> StudyAssist -> Scratchpad -> FocusMode）；
 * 8. index.html 加载顺序与 css/word-lookup.css（[hidden] 守卫、暗色主题、reduced-motion 降级）静态契约。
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

function matchSimple(node, sel) {
  if (!node || node.nodeType !== 1) return false;
  let rest = String(sel || '').trim();
  if (!rest) return false;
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
      const m = /^\[([a-zA-Z0-9_-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/.exec(rest);
      if (!m) return false;
      const attrVal = node.getAttribute(m[1]);
      if (attrVal == null) return false;
      const expected = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : m[4]);
      if (expected !== undefined && attrVal !== expected) return false;
      rest = rest.slice(m[0].length);
    } else if (rest.startsWith(':not(')) {
      const closeIdx = rest.indexOf(')');
      if (closeIdx < 0) return false;
      const inner = rest.slice(5, closeIdx);
      if (matchSimple(node, inner)) return false;
      rest = rest.slice(closeIdx + 1);
    } else {
      return false;
    }
  }
  return true;
}

function matchSelector(node, sel, boundary) {
  const parts = String(sel || '').split(',').map(s => s.trim()).filter(Boolean);
  return parts.some(part => {
    const tokens = part.split(/\s+/).filter(Boolean);
    if (!tokens.length) return false;
    let cur = node;
    let i = tokens.length - 1;
    if (!matchSimple(cur, tokens[i])) return false;
    i--;
    while (i >= 0) {
      if (tokens[i] === '>') {
        i--;
        cur = cur.parentNode;
        if (!cur || !matchSimple(cur, tokens[i])) return false;
        i--;
      } else {
        const target = tokens[i];
        let anc = cur.parentNode;
        let hit = false;
        while (anc && anc.nodeType === 1 && anc !== (boundary && boundary.parentNode)) {
          if (matchSimple(anc, target)) { cur = anc; hit = true; break; }
          anc = anc.parentNode;
        }
        if (!hit) return false;
        i--;
      }
    }
    return true;
  });
}

function createDomEnv() {
  class TextNode {
    constructor(text) {
      this.nodeType = 3;
      this.textContent = String(text == null ? '' : text);
      Object.defineProperties(this, {
        ownerDocument: { value: null, writable: true, enumerable: false, configurable: true },
        parentNode: { value: null, writable: true, enumerable: false, configurable: true }
      });
    }
    get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
  }

  class DomNode {
    constructor(tag) {
      this.nodeType = 1;
      this.tagName = String(tag || 'DIV').toUpperCase();
      this.attributes = Object.create(null);
      this.className = '';
      this._textContent = '';
      this._value = '';
      this.checked = false;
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
    }
    get id() { return this.attributes.id || ''; }
    set id(v) { this.attributes.id = String(v); }
    get title() { return this.attributes.title || ''; }
    set title(v) { this.attributes.title = String(v); }
    get childNodes() { return this.children; }
    get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
    get firstChild() { return this.children[0] || null; }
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
      if (k === 'class') this.className = String(v);
    }
    getAttribute(k) {
      if (k === 'class') return this.className;
      return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null;
    }
    hasAttribute(k) {
      if (k === 'class') return !!this.className;
      return Object.prototype.hasOwnProperty.call(this.attributes, k);
    }
    get isConnected() {
      let cur = this;
      while (cur) {
        if (cur === htmlEl) return true;
        cur = cur.parentNode;
      }
      return false;
    }
    removeAttribute(k) {
      delete this.attributes[k];
      if (k === 'hidden') this.hidden = false;
    }
    contains(other) {
      let cur = other;
      while (cur) {
        if (cur === this) return true;
        cur = cur.parentNode;
      }
      return false;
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
      const idx = ref ? this.children.indexOf(ref) : -1;
      if (child.nodeType === 11) {
        const items = child.children.slice();
        child.children = [];
        items.forEach((c, offset) => {
          c.parentNode = this;
          if (idx >= 0) this.children.splice(idx + offset, 0, c);
          else this.children.push(c);
        });
        return child;
      }
      child.parentNode = this;
      if (idx >= 0) this.children.splice(idx, 0, child);
      else this.children.push(child);
      return child;
    }
    replaceChild(nextChild, oldChild) {
      const idx = this.children.indexOf(oldChild);
      if (idx < 0) return oldChild;
      if (nextChild.nodeType === 11) {
        const items = nextChild.children.slice();
        nextChild.children = [];
        items.forEach(c => { c.parentNode = this; });
        this.children.splice(idx, 1, ...items);
        oldChild.parentNode = null;
        return oldChild;
      }
      nextChild.parentNode = this;
      this.children.splice(idx, 1, nextChild);
      oldChild.parentNode = null;
      return oldChild;
    }
    removeChild(child) {
      const idx = this.children.indexOf(child);
      if (idx >= 0) { this.children.splice(idx, 1); child.parentNode = null; }
      return child;
    }
    remove() { if (this.parentNode) this.parentNode.removeChild(this); }
    addEventListener(type, fn) { (this.listeners[type] || (this.listeners[type] = [])).push(fn); }
    removeEventListener(type, fn) { if (this.listeners[type]) this.listeners[type] = this.listeners[type].filter(h => h !== fn); }
    dispatchEvent(evt) {
      const e = evt || {};
      if (!e.target) e.target = this;
      e.currentTarget = this;
      if (!e.preventDefault) e.preventDefault = () => { e.defaultPrevented = true; };
      if (!e.stopPropagation) e.stopPropagation = () => { e._stopped = true; };
      if (!e.stopImmediatePropagation) e.stopImmediatePropagation = () => { e._stopped = true; e._immStopped = true; };
      for (const fn of (this.listeners[e.type] || []).slice()) {
        fn.call(this, e);
        if (e._immStopped) break;
      }
      if (!e._stopped && this.parentNode) this.parentNode.dispatchEvent(e);
      return !e.defaultPrevented;
    }
    click() {
      const e = { type: 'click', target: this, currentTarget: this, preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this._stopped = true; }, stopImmediatePropagation() { this._stopped = true; this._immStopped = true; } };
      if (typeof this.onclick === 'function') this.onclick(e);
      if (!e._immStopped) this.dispatchEvent(e);
      if (!e._stopped) documentObj.dispatchEvent(e);
      return e;
    }
    getBoundingClientRect() { return { left: 160, top: 140, right: 240, bottom: 164, width: 80, height: 24 }; }
    closest(sel) {
      let cur = this;
      while (cur && cur.nodeType === 1) { if (matchSelector(cur, sel)) return cur; cur = cur.parentNode; }
      return null;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    querySelectorAll(sel) {
      const out = [], self = this;
      (function walk(n) {
        if (!n || n.nodeType !== 1) return;
        if (n !== self && matchSelector(n, sel, self)) out.push(n);
        for (const c of (n.children || [])) walk(c);
      })(this);
      return out;
    }
  }

  const htmlEl = new DomNode('HTML');
  const bodyEl = new DomNode('BODY');
  htmlEl.appendChild(bodyEl);
  const viewEl = new DomNode('MAIN');
  viewEl.id = 'view';
  const toastEl = new DomNode('DIV');
  toastEl.id = 'toast';
  bodyEl.appendChild(viewEl);
  bodyEl.appendChild(toastEl);

  const docCaptureListeners = Object.create(null);
  const docListeners = Object.create(null);
  let caretPointHook = null;
  const isCaptureOpt = (opts) => (typeof opts === 'boolean' ? opts : !!(opts && opts.capture));
  const documentObj = {
    nodeType: 9,
    hidden: false,
    documentElement: htmlEl,
    body: bodyEl,
    activeElement: bodyEl,
    createElement: tag => new DomNode(tag),
    createDocumentFragment: () => { const f = new DomNode('#FRAG'); f.nodeType = 11; return f; },
    createTextNode: t => new TextNode(t),
    createRange: () => {
      const r = {
        startContainer: null,
        startOffset: 0,
        endContainer: null,
        endOffset: 0,
        commonAncestorContainer: null,
        setStart(n, o) { this.startContainer = n; this.startOffset = o; this.commonAncestorContainer = n; },
        setEnd(n, o) { this.endContainer = n; this.endOffset = o; },
        intersectsNode(n) { return n === this.startContainer || n === this.endContainer; },
        getClientRects() { return [{ left: 160, top: 140, right: 260, bottom: 164, width: 100, height: 24 }]; },
        getBoundingClientRect() { return { left: 160, top: 140, right: 260, bottom: 164, width: 100, height: 24 }; }
      };
      return r;
    },
    caretRangeFromPoint: (x, y) => (typeof caretPointHook === 'function' ? caretPointHook(x, y) : null),
    _setCaretPointHook: (fn) => { caretPointHook = fn; },
    getElementById: id => htmlEl.querySelector('#' + id),
    querySelector: sel => htmlEl.querySelector(sel),
    querySelectorAll: sel => htmlEl.querySelectorAll(sel),
    addEventListener: (t, fn, opts) => {
      const bucket = isCaptureOpt(opts) ? docCaptureListeners : docListeners;
      (bucket[t] || (bucket[t] = [])).push(fn);
    },
    removeEventListener: (t, fn, opts) => {
      const bucket = isCaptureOpt(opts) ? docCaptureListeners : docListeners;
      if (bucket[t]) bucket[t] = bucket[t].filter(h => h !== fn);
    },
    dispatchEvent: (e) => {
      const evt = e || {};
      if (!evt.preventDefault) evt.preventDefault = () => { evt.defaultPrevented = true; };
      if (!evt.stopPropagation) evt.stopPropagation = () => { evt._stopped = true; };
      if (!evt.stopImmediatePropagation) evt.stopImmediatePropagation = () => { evt._stopped = true; evt._immStopped = true; };
      for (const fn of (docCaptureListeners[evt.type] || []).slice()) {
        fn.call(documentObj, evt);
        if (evt._immStopped) return !evt.defaultPrevented;
      }
      if (evt._stopped) return !evt.defaultPrevented;
      for (const fn of (docListeners[evt.type] || []).slice()) {
        fn.call(documentObj, evt);
        if (evt._immStopped) break;
      }
      return !evt.defaultPrevented;
    }
  };

  return { documentObj, bodyEl, viewEl, DomNode, TextNode };
}

function createSandbox(fetchImpl) {
  const dom = createDomEnv();
  const lsData = Object.create(null);
  const ls = {
    getItem: k => (Object.prototype.hasOwnProperty.call(lsData, k) ? lsData[k] : null),
    setItem: (k, v) => { lsData[k] = String(v); },
    removeItem: k => { delete lsData[k]; }
  };

  const storeState = {
    schema: 4,
    question_attempts: [],
    masteryEvidence: {},
    progress: {},
    starMap: {},
    ui: { contentContext: 'K:GRAM-0005', lastPage: 'courseStudy' }
  };
  let saveCalls = [];
  let copiedText = '';
  let toasts = [];
  let curPage = 'courseStudy';
  let activeRem = { id: 'rem1', subject: 'english' };
  let activePaper = { id: 'p1', subject: 'english' };
  let activeRun = { id: 'r1', subject: 'english', kind: 'topic', submittedAt: null };
  let selectionStr = '';

  const win = {
    document: dom.documentObj,
    localStorage: ls,
    innerWidth: 1280,
    innerHeight: 800,
    scrollY: 0,
    location: { protocol: 'http:', hostname: '127.0.0.1', hash: '#courseStudy' },
    navigator: { clipboard: { writeText: (t) => { copiedText = t; return Promise.resolve(); } } },
    setTimeout, clearTimeout, AbortController, Promise, console,
    addEventListener: () => {},
    getSelection: () => ({ toString: () => selectionStr }),
    fetch: fetchImpl || (() => Promise.reject(new Error('offline'))),
    Store: {
      SCHEMA: 4,
      get: () => storeState,
      save: (immediate) => { saveCalls.push(!!immediate); return true; }
    },
    App: {
      current: () => curPage,
      go: (p) => { curPage = p; }
    },
    Remediation: { state: () => ({ rem1: activeRem, remMath: { id: 'remMath', subject: 'math' } }) },
    Papers: { get: (id) => (id === 'p1' ? activePaper : (id === 'pPhy' ? { id: 'pPhy', subject: 'physics' } : null)) },
    TopicTest: { get: (id) => (id === 'r1' ? activeRun : null) }
  };
  win.window = win;
  win.globalThis = win;

  const ctx = vm.createContext(win);
  for (const rel of [
    'js/ui/dom.js',
    'js/core/ai.js',
    'js/data/wordList.js',
    'js/data/wordList3500.js',
    'js/ui/text-selection-core.js',
    'js/ui/word-lookup-dict.js',
    'js/ui/word-lookup.js',
    'js/ui/word-lookup-sentence.js'
  ]) {
    vm.runInContext(fs.readFileSync(path.join(root, rel), 'utf8'), ctx, { filename: rel });
  }
  const origToast = win.UI.toast;
  win.UI.toast = (msg) => { toasts.push(msg); return origToast(msg); };

  return {
    win, dom, lsData, storeState, saveCalls, toasts,
    getCopied: () => copiedText,
    setPage: p => { curPage = p; },
    setSelection: s => { selectionStr = s; },
    setActiveRun: r => { activeRun = r; }
  };
}

function buildQuestionDom(dom, qid, stem, options, contextText) {
  const { documentObj: d } = dom;
  const sec = d.createElement('section');
  sec.className = 'course-question';
  sec.setAttribute('data-question-id', qid);

  if (contextText) {
    const ctxP = d.createElement('p');
    ctxP.className = 'question-context';
    ctxP.appendChild(d.createTextNode(contextText));
    sec.appendChild(ctxP);
  }

  const promptP = d.createElement('p');
  promptP.className = 'course-prompt';
  promptP.appendChild(d.createTextNode(stem));
  sec.appendChild(promptP);

  const fsEl = d.createElement('fieldset');
  fsEl.className = 'course-options';
  options.forEach((opt, i) => {
    const key = String.fromCharCode(65 + i);
    const label = d.createElement('label');
    label.className = 'answer-option';
    const inp = d.createElement('input');
    inp.setAttribute('type', 'radio');
    const sp = d.createElement('span');
    sp.appendChild(d.createTextNode(key + ' · ' + opt));
    label.appendChild(inp);
    label.appendChild(sp);
    fsEl.appendChild(label);
  });
  sec.appendChild(fsEl);

  const fb = d.createElement('div');
  fb.className = 'course-feedback';
  const fbP = d.createElement('p');
  fbP.appendChild(d.createTextNode('Explanation sentence should stay untouched.'));
  fb.appendChild(fbP);
  sec.appendChild(fb);

  return sec;
}

async function runTests() {
  let passed = 0;
  function check(name, fn) {
    return Promise.resolve().then(fn).then(() => {
      passed++;
      console.log('  PASS:', name);
    });
  }

  /* 1. AI.lookupEnglishWord 契约、单字防泄题校验与取消控制 */
  await check('AI.lookupEnglishWord 严格校验单字、不接受题干且透传快通道与防注入 Prompt', async () => {
    const reqs = [];
    const env = createSandbox((url, init) => {
      if (url.endsWith('/api/ai/status')) {
        return Promise.resolve({
          ok: true, status: 200,
          text: () => Promise.resolve(JSON.stringify({ ok: true, data: { service: true, configured: true, mode: 'local', model: 'mock-m' } }))
        });
      }
      const body = JSON.parse(init.body);
      reqs.push(body);
      return Promise.resolve({
        ok: true, status: 200,
        text: () => Promise.resolve(JSON.stringify({
          ok: true,
          data: {
            content: JSON.stringify({
              word: 'ephemeral',
              lemma: 'ephemeral',
              phonetic: 'ɪˈfemərəl',
              pos: 'adj.',
              meaning: '短暂的，瞬息的',
              family: 'ephemerally adv. 短暂地'
            })
          }
        }))
      });
    });

    await env.win.AI.init();

    // 拒绝整句、选项、空格与填空下划线
    const bad1 = await env.win.AI.lookupEnglishWord('Which sentence is correct?');
    assert.equal(bad1.ok, false);
    assert.equal(bad1.error.kind, 'validate');
    const bad2 = await env.win.AI.lookupEnglishWord('_____');
    assert.equal(bad2.ok, false);
    assert.equal(bad2.error.kind, 'validate');
    const bad3 = await env.win.AI.lookupEnglishWord('中文测试');
    assert.equal(bad3.ok, false);
    assert.equal(reqs.length, 0);

    // 合法单字请求
    const okRes = await env.win.AI.lookupEnglishWord('ephemeral');
    assert.equal(okRes.ok, true);
    assert.equal(okRes.data.word, 'ephemeral');
    assert.equal(okRes.data.meaning, '短暂的，瞬息的');
    assert.equal(okRes.data.pos, 'adj.');
    assert.equal(reqs.length, 1);
    assert.equal(reqs[0].fast_thinking, true);
    assert.equal(reqs[0].reasoning_effort, 'low');
    assert.deepEqual(reqs[0].response_format, { type: 'json_object' });
    assert.match(reqs[0].messages[0].content, /安全与隔离声明/);
    assert.match(reqs[0].messages[0].content, /严禁推测或讨论任何考题语境/);
    assert.equal(reqs[0].messages[1].content, '【待查单词】：ephemeral');

    // 已中止信号直接返回 cancelled
    const ctrl = new AbortController();
    ctrl.abort();
    const cancelRes = await env.win.AI.lookupEnglishWord('ephemeral', { signal: ctrl.signal });
    assert.equal(cancelRes.ok, false);
    assert.equal(cancelRes.error.kind, 'cancelled');
    assert.equal(reqs.length, 1);
  });

  /* 2. 真实 3500 + 700 + 补充词离线查询、人名噪声清洗与词形还原 */
  await check('离线词典引擎：真实 3500/700 词库、人名噪声清洗、词形还原、缩写与复合词', () => {
    const env = createSandbox();
    const WL = env.win.WordLookup;

    // 清洗有道人名噪声
    const cleaned = WL.cleanMeaning('v. 给予，提供；买得起 n. (Afford)人名；(英)阿福德');
    assert.equal(cleaned, 'v. 给予，提供；买得起');

    // 3500 直接命中
    const r1 = WL.lookupLocal('abandon');
    assert.equal(r1.hit, true);
    assert.equal(r1.source, '3500');
    assert.match(r1.entry.meaning, /放弃/);

    // 补充词（am 不应返回「调频调幅」，from/torrential/participle 离线 0ms 命中）
    const rAm = WL.lookupLocal('am');
    assert.equal(rAm.hit, true);
    assert.doesNotMatch(rAm.entry.meaning, /调频/);
    assert.match(rAm.entry.meaning, /是/);
    assert.equal(WL.lookupLocal('from').hit, true);
    assert.equal(WL.lookupLocal('torrential').hit, true);
    assert.match(WL.lookupLocal('torrential').entry.meaning, /倾盆/);
    assert.equal(WL.lookupLocal('participle').hit, true);

    // 屈折词形还原（三单、过去式、现在分词、副词、不规则、缩写、美式拼写）
    const rRev = WL.lookupLocal('revolves');
    assert.equal(rRev.hit, true);
    assert.equal(rRev.lemma.toLowerCase(), 'revolve');

    const rDil = WL.lookupLocal('diligently');
    assert.equal(rDil.hit, true);
    assert.equal(rDil.lemma.toLowerCase(), 'diligent');

    const rStop = WL.lookupLocal('stopped');
    assert.equal(rStop.hit, true);
    assert.equal(rStop.lemma.toLowerCase(), 'stop');

    const rWent = WL.lookupLocal('went');
    assert.equal(rWent.hit, true);
    assert.equal(rWent.lemma.toLowerCase(), 'go');

    const rDidnt = WL.lookupLocal("didn't");
    assert.equal(rDidnt.hit, true);
    assert.equal(rDidnt.lemma.toLowerCase(), 'do');

    const rHarbor = WL.lookupLocal('harbor');
    assert.equal(rHarbor.hit, true);
    assert.equal(rHarbor.lemma.toLowerCase(), 'harbour');

    // 连字符复合词拆分
    const rComp = WL.lookupLocal('long-term');
    assert.equal(rComp.hit, true);
    assert.equal(rComp.source, 'compound');
    assert.match(rComp.entry.meaning, /long.*term/);

    // 离线未收录词返回安全词根线索
    const rClue = WL.lookupLocal('unhelpful');
    assert.equal(rClue.hit, false);
    assert.match(rClue.clue, /un-/);
  });

  /* 3. 零 DOM 切碎与学科/页面隔离 + 幂等性 */
  await check('零 DOM 切碎：不生成 .wl-word span，仅英语练习区激活提示条，且非英语学科与限时模拟零干扰', () => {
    const env = createSandbox();
    const { dom, win } = env;
    const WL = win.WordLookup;

    // 模拟英语 v3.1 课程页：讲义段 + 练习题
    const lectureP = dom.documentObj.createElement('p');
    lectureP.className = 'lecture-body';
    lectureP.appendChild(dom.documentObj.createTextNode('Lecture word committee should not be wrapped here.'));
    dom.viewEl.appendChild(lectureP);

    const q1 = buildQuestionDom(
      dom, 'GRAM-0001-P01',
      'Which sentence fits SVOC pattern as soon as the torrential rain stops?',
      ['The committee considered the plan practical.', 'The team worked diligently.']
    );
    dom.viewEl.appendChild(q1);

    WL.onPageRendered('courseStudy');
    // 全页保持原生连续文本，彻底零 .wl-word 切碎
    assert.equal(dom.viewEl.querySelectorAll('.wl-word').length, 0);
    // 提示条出现且仅 1 条
    assert.equal(dom.viewEl.querySelectorAll('.wl-practice-bar').length, 1);
    // 坐标取词精准命中 torrential/stops，且跳过全大写句型代码 SVOC
    const promptTextNode = q1.querySelector('.course-prompt').firstChild;
    const pointAtWord = (word) => {
      const idx = promptTextNode.textContent.indexOf(word);
      assert.ok(idx >= 0, '测试词存在: ' + word);
      dom.documentObj._setCaretPointHook(() => ({ startContainer: promptTextNode, startOffset: idx + 1 }));
      return WL.extractWordAtClientPoint(180, 150);
    };
    assert.equal(pointAtWord('torrential'), 'torrential');
    assert.equal(pointAtWord('stops'), 'stops');
    assert.equal(pointAtWord('SVOC'), '');

    // 重复调用幂等，不重复插条
    WL.onPageRendered('courseStudy');
    assert.equal(dom.viewEl.querySelectorAll('.wl-practice-bar').length, 1);

    // 非英语学科（physics subjectStudy / english mock 未交卷）完全不激活
    dom.viewEl.children = [];
    const phyQ = buildQuestionDom(dom, 'PHY-1', 'Calculate force F on the block.', ['Newton law']);
    dom.viewEl.appendChild(phyQ);
    env.setPage('subjectStudy');
    WL.onPageRendered('subjectStudy');
    assert.equal(dom.viewEl.querySelectorAll('.wl-practice-bar').length, 0);

    env.setPage('topicTest');
    env.storeState.ui.topicTest = { runId: 'r1' };
    env.setActiveRun({ id: 'r1', subject: 'english', kind: 'mock', submittedAt: null });
    WL.onPageRendered('topicTest');
    assert.equal(dom.viewEl.querySelectorAll('.wl-practice-bar').length, 0);

    // 英语专题练习（非限时模拟）激活
    dom.viewEl.children = [];
    const tpQ = buildQuestionDom(dom, 'QB-1', 'Stay calm and systematically troubleshoot the glitch.', ['abandon']);
    tpQ.className = 'paper-question';
    dom.viewEl.appendChild(tpQ);
    env.setActiveRun({ id: 'r1', subject: 'english', kind: 'topic', submittedAt: null });
    WL.onPageRendered('topicTest');
    assert.equal(dom.viewEl.querySelectorAll('.wl-word').length, 0);
    assert.equal(dom.viewEl.querySelectorAll('.wl-practice-bar').length, 1);
  });

  /* 4. 零侵入坐标轻点查词 + 指针位移状态机防拖拽误触单选与气泡 */
  await check('交互：轻点(<5px)题干/选项查词、拖动(>=5px)绝不弹词气泡且拦截选项误勾，关闭后恢复选项双击查词', () => {
    const env = createSandbox();
    const { dom, win } = env;
    const WL = win.WordLookup;
    const TSC = win.TextSelectionCore;

    const q1 = buildQuestionDom(
      dom, 'GRAM-0005-P02',
      'As soon as the torrential rain stops.',
      ['The team worked diligently in the laboratory.']
    );
    dom.viewEl.appendChild(q1);
    WL.onPageRendered('courseStudy');

    assert.equal(WL.isOptionClickMode(), true, '默认应开启选项单击查词');
    assert.equal(dom.viewEl.classList.contains('wl-option-click-on'), true);

    const promptEl = q1.querySelector('.course-prompt');
    const promptText = promptEl.firstChild;
    const torIdx = promptText.textContent.indexOf('torrential');
    dom.documentObj._setCaretPointHook(() => ({ startContainer: promptText, startOffset: torIdx + 2 }));

    // 1) 轻点（位移 1px < 5px）-> 精准弹出单词气泡
    TSC._resetForTest();
    dom.documentObj.dispatchEvent({ type: 'pointerdown', button: 0, pointerType: 'mouse', clientX: 180, clientY: 150, target: promptEl });
    dom.documentObj.dispatchEvent({ type: 'pointerup', button: 0, pointerType: 'mouse', clientX: 181, clientY: 150, target: promptEl });
    dom.documentObj.dispatchEvent({ type: 'click', target: promptEl, clientX: 181, clientY: 150 });
    assert.equal(WL.isOpen(), true);
    const pop = dom.documentObj.getElementById('wordLookupPopover');
    assert.equal(pop.hidden, false);
    assert.match(pop.textContent, /倾盆/);

    // 点击空白关闭
    dom.documentObj._setCaretPointHook(() => null);
    dom.documentObj.dispatchEvent({ type: 'click', target: dom.viewEl, clientX: 10, clientY: 10 });
    assert.equal(WL.isOpen(), false);

    // 2) 拖动（位移 40px >= 5px）-> 绝对不触发单字气泡
    dom.documentObj._setCaretPointHook(() => ({ startContainer: promptText, startOffset: torIdx + 2 }));
    dom.documentObj.dispatchEvent({ type: 'pointerdown', button: 0, pointerType: 'mouse', clientX: 180, clientY: 150, target: promptEl });
    dom.documentObj.dispatchEvent({ type: 'pointermove', button: 0, pointerType: 'mouse', clientX: 220, clientY: 150, target: promptEl });
    dom.documentObj.dispatchEvent({ type: 'pointerup', button: 0, pointerType: 'mouse', clientX: 220, clientY: 150, target: promptEl });
    dom.documentObj.dispatchEvent({ type: 'click', target: promptEl, clientX: 220, clientY: 150 });
    assert.equal(WL.isOpen(), false, '拖动 >=5px 松手后的 click 不得触发单字查词气泡');

    // 3) 选项内拖动 -> 捕获阶段拦截 <label> preventDefault，绝不误选答案
    const optSpan = q1.querySelector('label.answer-option > span');
    const optText = optSpan.firstChild;
    const dilIdx = optText.textContent.indexOf('diligently');
    dom.documentObj._setCaretPointHook(() => ({ startContainer: optText, startOffset: dilIdx + 2 }));
    const dragClickOpt = { type: 'click', target: optSpan, clientX: 220, clientY: 150, altKey: false };
    dom.documentObj.dispatchEvent(dragClickOpt);
    assert.equal(dragClickOpt.defaultPrevented, true, '选项内拖动必须阻止 <label> 误选单选框');
    assert.equal(WL.isOpen(), false);

    // 4) 默认开启「选项单击查词」时，轻点选项词直接查词并 preventDefault 不误触单选框
    TSC._resetForTest();
    const clickEvtDefault = { type: 'click', target: optSpan, clientX: 185, clientY: 150, altKey: false };
    dom.documentObj.dispatchEvent(clickEvtDefault);
    assert.equal(WL.isOpen(), true);
    assert.equal(clickEvtDefault.defaultPrevented, true);
    WL.close();

    // 5) 手动关闭「选项单击查词」并持久化为 false 后，轻点选项词不拦截、放行选答案
    WL.setOptionClickMode(false);
    assert.equal(env.storeState.ui.wordLookupOptionClick, false);
    assert.equal(WL.isOptionClickMode(), false);
    assert.equal(dom.viewEl.classList.contains('wl-option-click-on'), false);
    const clickEvtOff = { type: 'click', target: optSpan, clientX: 185, clientY: 150, altKey: false };
    dom.documentObj.dispatchEvent(clickEvtOff);
    assert.equal(WL.isOpen(), false);
    assert.ok(!clickEvtOff.defaultPrevented);

    // 关闭模式下双击选项词依然可查
    const dblEvt = { type: 'dblclick', target: optSpan, clientX: 185, clientY: 150 };
    dom.documentObj.dispatchEvent(dblEvt);
    assert.equal(WL.isOpen(), true);
    assert.match(pop.textContent, /diligent/);
    WL.close();

    // 再次开启「选项单击查词」后恢复轻点即查
    WL.setOptionClickMode(true);
    assert.equal(env.storeState.ui.wordLookupOptionClick, true);
    assert.equal(dom.viewEl.classList.contains('wl-option-click-on'), true);
    const clickEvt2 = { type: 'click', target: optSpan, clientX: 185, clientY: 150, altKey: false };
    dom.documentObj.dispatchEvent(clickEvt2);
    assert.equal(WL.isOpen(), true);
    assert.equal(clickEvt2.defaultPrevented, true);
  });

  /* 5. 未收录词在线单字 AI 速查 + localStorage 缓存（二次 0 网络请求） */
  await check('未收录词：在线单字 AI 速查并持久化缓存，二次点击 0ms 命中零网络请求', async () => {
    let aiHits = 0;
    const env = createSandbox((url, init) => {
      if (url.endsWith('/api/ai/status')) {
        return Promise.resolve({
          ok: true, status: 200,
          text: () => Promise.resolve(JSON.stringify({ ok: true, data: { service: true, configured: true, mode: 'local', model: 'fast-m' } }))
        });
      }
      aiHits++;
      return Promise.resolve({
        ok: true, status: 200,
        text: () => Promise.resolve(JSON.stringify({
          ok: true,
          data: {
            content: JSON.stringify({
              word: 'ephemeral',
              lemma: 'ephemeral',
              phonetic: 'ɪˈfemərəl',
              pos: 'adj.',
              meaning: '短暂的，转瞬即逝的',
              family: ''
            })
          }
        }))
      });
    });

    await env.win.AI.init();
    const WL = env.win.WordLookup;
    const pop = env.dom.documentObj.getElementById('wordLookupPopover') || (WL.openWord('ephemeral'), env.dom.documentObj.getElementById('wordLookupPopover'));
    assert.equal(WL.isOpen(), true);
    await new Promise(r => setTimeout(r, 20));
    assert.equal(aiHits, 1);
    assert.match(pop.textContent, /短暂的/);
    assert.ok(env.lsData['gkEnAi.wordDictCache.v1']);

    // 第二次查询同一词：直接走本地持久化缓存，不触发 AI 请求
    WL.close();
    WL.openWord('ephemeral');
    assert.equal(aiHits, 1);
    assert.match(pop.textContent, /本地已缓存/);
    assert.match(pop.textContent, /短暂的/);
  });

  /* 6. 生词本持久化 + 复制导出 + B2/SCHEMA=4 零污染 */
  await check('练习生词本：增删查复制与严格 B2 / SCHEMA=4 零污染', () => {
    const env = createSandbox();
    const { dom, win, storeState } = env;
    const WL = win.WordLookup;

    const q1 = buildQuestionDom(dom, 'GRAM-0005-P02', 'Heavy torrential rain stopped.', ['revolves']);
    dom.viewEl.appendChild(q1);
    WL.onPageRendered('courseStudy');

    WL.openWord('torrential');
    const pop = dom.documentObj.getElementById('wordLookupPopover');
    const saveBtn = pop.querySelector('.wl-save-btn');
    assert.ok(saveBtn);
    saveBtn.click();

    assert.equal(WL.getNotebook().length, 1);
    assert.equal(storeState.ui.vocabNotebook[0].word, 'torrential');
    assert.equal(env.saveCalls[env.saveCalls.length - 1], true); // 立即落盘 Store.save(true)
    assert.match(dom.viewEl.querySelector('.wl-nb-btn').textContent, /生词本 \(1\)/);

    // 打开生词本弹窗并测试复制词表
    WL.openNotebook();
    assert.equal(WL.isOpen(), false);
    const modalBack = dom.documentObj.getElementById('modalBack');
    assert.ok(modalBack && modalBack.querySelector('.wl-nb-modal'));
    const copyBtn = modalBack.querySelectorAll('button').find(b => b.textContent === '复制词表');
    copyBtn.click();
    assert.match(env.getCopied(), /torrential/);

    // 按 Escape 关闭生词本模态框
    const escEvt = { type: 'keydown', key: 'Escape', keyCode: 27 };
    dom.documentObj.dispatchEvent(escEvt);
    assert.equal(dom.documentObj.getElementById('modalBack'), null);

    // 严格核验 B2 与 SCHEMA=4 零污染
    assert.equal(storeState.schema, 4);
    assert.equal(storeState.question_attempts.length, 0);
    assert.deepEqual(storeState.masteryEvidence, {});
    assert.deepEqual(storeState.progress, {});
    assert.deepEqual(storeState.starMap, {});
  });

  /* 7. ESC 分层优先级（WordLookup 优先于 StudyAssist / Scratchpad / FocusMode） */
  await check('ESC 分层优先级：WordLookup 优先消费 Escape，不误关 StudyAssist / Scratchpad 或触发暂停', () => {
    const env = createSandbox();
    const { dom, win } = env;
    const WL = win.WordLookup;

    let studyAssistClosed = false;
    let focusPaused = false;
    // 模拟后置监听器（类似 FocusMode）与前置让位监听器（类似 StudyAssist）
    dom.documentObj.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (win.WordLookup && win.WordLookup.isOpen()) return;
        focusPaused = true;
      }
    });

    WL.openWord('abandon');
    assert.equal(WL.isOpen(), true);

    const esc1 = { type: 'keydown', key: 'Escape', keyCode: 27 };
    dom.documentObj.dispatchEvent(esc1);
    assert.equal(WL.isOpen(), false);
    assert.equal(esc1.defaultPrevented, true);
    assert.equal(studyAssistClosed, false);
    assert.equal(focusPaused, false);

    // 第二次 Escape 才透传给后续监听器
    const esc2 = { type: 'keydown', key: 'Escape', keyCode: 27 };
    dom.documentObj.dispatchEvent(esc2);
    assert.equal(focusPaused, true);
  });

  /* 8. 静态契约检查：index.html 加载顺序、CSS [hidden]/暗色/reduced-motion、StudyAssist BLOCKED 不松口 */
  await check('静态契约：index.html、css/word-lookup.css、StudyAssist BLOCKED 守卫与 ESC 协作代码', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const css = fs.readFileSync(path.join(root, 'css/word-lookup.css'), 'utf8');
    const sa = fs.readFileSync(path.join(root, 'js/ui/study-assist.js'), 'utf8');
    const fm = fs.readFileSync(path.join(root, 'js/ui/focus-mode.js'), 'utf8');
    const sp = fs.readFileSync(path.join(root, 'js/ui/scratchpad.js'), 'utf8');

    assert.match(html, /css\/word-lookup\.css\?v=/);
    const idxTsc = html.indexOf('js/ui/text-selection-core.js');
    const idxSa = html.indexOf('js/ui/study-assist.js');
    const idxWl = html.indexOf('js/ui/word-lookup.js');
    const idxFm = html.indexOf('js/ui/focus-mode.js');
    const idxApp = html.indexOf('js/ui/app.js');
    const idxSeed = html.indexOf('js/data/scienceGuideSeed.js');
    const idxFinish = html.indexOf('js/core/science-guide-modules-finish.js');
    assert.ok(idxTsc > 0 && idxSa > idxTsc && idxWl > idxSa && idxWl < idxFm && idxFm < idxApp, 'text-selection-core.js / study-assist.js / word-lookup.js 加载顺序正确');
    assert.ok(idxWl > idxFinish || idxWl < idxSeed, 'word-lookup.js 位于理科旧模块区间之外');

    assert.match(css, /\.wl-popover\[hidden\]\s*\{[^}]*display:\s*none\s*!important/);
    assert.match(css, /html\[data-theme="dark"\]\s+\.wl-popover/);
    assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
    assert.doesNotMatch(css, /\.wl-word\s*\{[^}]*cursor:\s*pointer/, '正文词条不得再覆盖为小手光标');

    // StudyAssist 题目区按 .is-submitted 细粒度放行：未提交题（:not(.is-submitted)）严格屏蔽
    assert.match(sa, /BLOCKED\s*=\s*'[^']*\.course-question:not\(\.is-submitted\)[^']*\.physics-question:not\(\.is-submitted\)[^']*\[data-question-id\]:not\(\.is-submitted\)/);
    assert.match(sa, /WordLookup\.isOpen/);
    assert.match(fm, /WordLookup\.isOpen/);
    assert.match(sp, /WordLookup\.isOpen/);
    const saCss = fs.readFileSync(path.join(root, 'css/study-assist.css'), 'utf8');
    assert.match(saCss, /\.en-meaning-panel\[hidden\]/);
    assert.match(saCss, /\.q-hint-panel\[hidden\]/);
    assert.doesNotMatch(saCss, /transition:\s*all\b/);
  });

  /* 9. 实机走查精修项验证：词性胶囊统一、虚词静音、轻语条文案联动、模态框无障碍角色与全站质感契约 */
  await check('实机走查精修：统一词性胶囊、虚词 wl-fn、轻语条联动、无障碍弹窗及全站防竖排/去内部编号契约', () => {
    const env = createSandbox();
    const { dom, win } = env;
    const WL = win.WordLookup;

    const q1 = buildQuestionDom(dom, 'GRAM-0001-P01', 'Which of the sentences belongs to the pattern?', ['The committee considered the plan practical.']);
    dom.viewEl.appendChild(q1);
    WL.onPageRendered('courseStudy');

    // 零侵入：不切碎 .wl-word，belongs 来自 WORD_LIST_3500 仍应拆出独立 .wl-pos 词性胶囊
    assert.equal(q1.querySelectorAll('.wl-word').length, 0);
    WL.openWord('belongs', q1.querySelector('.course-prompt'));
    const pop = dom.documentObj.getElementById('wordLookupPopover');
    const posPill = pop.querySelector('.wl-pos');
    assert.ok(posPill && /^v\./.test(posPill.textContent), 'WORD_LIST_3500 词条应渲染统一词性胶囊');

    // 默认开启「选项单击查词」，关闭/重开时顶部轻语条文案同步联动
    const barText = dom.viewEl.querySelector('.wl-bar-text');
    assert.match(barText.textContent, /已开启选项查词/);
    WL.setOptionClickMode(false);
    assert.match(barText.textContent, /选项双击可查/);
    WL.setOptionClickMode(true);
    assert.match(barText.textContent, /已开启选项查词/);

    // 弹窗无障碍角色
    WL.openNotebook();
    const dlg = dom.documentObj.querySelector('#modalBack .modal');
    assert.equal(dlg.getAttribute('role'), 'dialog');
    assert.equal(dlg.getAttribute('aria-modal'), 'true');
    win.UI.closeModal();

    // 静态契约：顶栏防竖排、去除学生可见 docs/20、星图横幅移至右下角、例题遮盖与多空拆分
    const styleCss = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
    const sciCss = fs.readFileSync(path.join(root, 'css/science-reading.css'), 'utf8');
    const starCss = fs.readFileSync(path.join(root, 'css/star-map.css'), 'utf8');
    const phyJs = fs.readFileSync(path.join(root, 'js/ui/pages-physics.js'), 'utf8');
    const recJs = fs.readFileSync(path.join(root, 'js/ui/pages-records.js'), 'utf8');
    const starJs = fs.readFileSync(path.join(root, 'js/ui/pages-star-map.js'), 'utf8');

    assert.match(styleCss, /\.topbar-title h1\s*\{[^}]*text-overflow:\s*ellipsis/);
    assert.match(styleCss, /\.answer-option > span\s*\{\s*cursor:\s*text;\s*\}/, '全六科选项文字必须为原生 I 字光标');
    assert.match(sciCss, /\.lesson-part\.is-focus-reading \[data-read-block="1"\]\.is-focus-active\{cursor:auto\}/, '聚焦读激活块须恢复自然文本光标');
    assert.match(sciCss, /\.lesson-example-options\{[^}]*list-style:\s*none/);
    assert.match(sciCss, /\.lesson-read-progress-bar\{/);
    assert.match(sciCss, /\.multi-fill-grid\{/);
    assert.match(starCss, /\.star-banner\s*\{[^}]*bottom:\s*22px;[^}]*right:\s*22px/);
    assert.match(phyJs, /multi-fill-grid/);
    assert.match(phyJs, /lesson-example-mask-btn/);
    assert.match(phyJs, /attachReadingOutline/);
    assert.doesNotMatch(recJs, /docs\/20\)/);
    assert.doesNotMatch(starJs, /docs\/20\)/);
  });

  /* 10. StudyAssist 按题 .is-submitted 放行精译 + 兄弟未提交题严格屏蔽 + translateText 入口 */
  await check('StudyAssist：已提交题 .is-submitted 放行划词精译，同页未提交兄弟题与跨题选区严格拦截，translateText 一键唤起', async () => {
    const dom = createDomEnv();
    const lsData = Object.create(null);
    let translateCalls = 0;
    const storeState = {
      schema: 4,
      ui: { contentContext: 'K:GRAM-0001', lastPage: 'courseStudy' },
      contentLearning: { contexts: { 'K:GRAM-0001': { round: 1, teaching: { stage: 'concepts', example: 0 }, responses: {}, drafts: {} } } }
    };
    const win = {
      document: dom.documentObj,
      localStorage: {
        getItem: k => (k in lsData ? lsData[k] : null),
        setItem: (k, v) => { lsData[k] = String(v); },
        removeItem: k => { delete lsData[k]; }
      },
      innerWidth: 1280,
      innerHeight: 800,
      setTimeout, clearTimeout, setInterval, clearInterval, AbortController, Promise, console,
      addEventListener: () => {},
      removeEventListener: () => {},
      Store: {
        get: () => storeState,
        save: () => true,
        subscribe: () => {},
        saveStatus: () => ({ ok: true, error: '' })
      },
      App: { current: () => 'courseStudy', go: () => {} },
      Subjects: { isUnifiedV3: () => true, active: () => 'english' },
      CourseContent: { context: id => storeState.contentLearning.contexts[id] || { round: 1, teaching: {} } },
      MathPlot: { inspect: () => null },
      StudySupport: {
        current: () => ({ key: 'english:GRAM-0001', title: '五种基本句型' }),
        chat: () => ({ turns: [], draft: '' }),
        saveChat: () => ({ ok: true })
      },
      AI: {
        available: () => true,
        state: () => ({ status: { configured: true } }),
        config: () => ({ model: 'mock-fast', temperature: 0.2, timeoutMs: 30000 }),
        translateEnglish: async (params) => {
          translateCalls++;
          return {
            ok: true,
            data: { translation: '精译：' + params.sentence, words: [], structure: { pattern: 'SVO', backbone: 'S+V+O', clauses: [], tip: '' } },
            meta: { elapsedMs: 60 }
          };
        }
      }
    };
    win.window = win;
    win.globalThis = win;
    const ctx = vm.createContext(win);
    for (const rel of ['js/ui/dom.js', 'js/ui/study-assist.js']) {
      vm.runInContext(fs.readFileSync(path.join(root, rel), 'utf8'), ctx, { filename: rel });
    }

    const sheet = dom.documentObj.createElement('article');
    sheet.className = 'teaching-sheet';
    const qSubmitted = buildQuestionDom(dom, 'GRAM-0001-P01', 'The boy who won the prize is my friend.', ['A']);
    qSubmitted.classList.add('is-submitted');
    const qPending = buildQuestionDom(dom, 'GRAM-0001-P02', 'The girl who sang the song left early.', ['B']);
    sheet.appendChild(qSubmitted);
    sheet.appendChild(qPending);
    dom.viewEl.appendChild(sheet);
    win.StudyAssist.onPageRendered();

    const subPrompt = qSubmitted.querySelector('.course-prompt');
    const penPrompt = qPending.querySelector('.course-prompt');

    // 1) 未提交题严格屏蔽
    const selPending = {
      isCollapsed: false,
      rangeCount: 1,
      toString: () => 'The girl who sang the song left early.',
      getRangeAt: () => ({
        startContainer: penPrompt,
        endContainer: penPrompt,
        commonAncestorContainer: penPrompt,
        intersectsNode: n => n === qPending || n === penPrompt,
        getBoundingClientRect: () => ({ left: 100, top: 80, bottom: 110, width: 200, height: 30 })
      })
    };
    assert.equal(win.StudyAssist.capture(selPending), null, '未提交题必须严格屏蔽');

    // 2) 从已提交题跨选触及未提交兄弟题 -> 必须拒绝
    const selCross = {
      isCollapsed: false,
      rangeCount: 1,
      toString: () => 'The boy ... The girl',
      getRangeAt: () => ({
        startContainer: subPrompt,
        endContainer: subPrompt,
        commonAncestorContainer: sheet,
        intersectsNode: n => n === qSubmitted || n === qPending,
        getBoundingClientRect: () => ({ left: 100, top: 80, bottom: 160, width: 200, height: 80 })
      })
    };
    assert.equal(win.StudyAssist.capture(selCross), null, '跨题选区触及未提交兄弟题必须拒绝');

    // 3) 已提交题内划词 -> 放行并可呼出翻译工具条
    const selSubmitted = {
      isCollapsed: false,
      rangeCount: 1,
      toString: () => 'The boy who won the prize is my friend.',
      getRangeAt: () => ({
        startContainer: subPrompt,
        endContainer: subPrompt,
        commonAncestorContainer: subPrompt,
        intersectsNode: n => n === qSubmitted || n === subPrompt,
        getBoundingClientRect: () => ({ left: 100, top: 80, bottom: 110, width: 200, height: 30 })
      })
    };
    const snap = win.StudyAssist.capture(selSubmitted);
    assert.ok(snap && snap.text === 'The boy who won the prize is my friend.', '已提交题应放行划词');
    win.getSelection = () => selSubmitted;
    win.StudyAssist.refreshSelection();
    assert.equal(win.StudyAssist.hasPopup(), true);
    const popup = dom.documentObj.querySelector('.study-selection-menu');
    assert.ok(popup.querySelectorAll('button').some(b => b.textContent === '翻译句子'));

    // 4) StudyAssist.translateText 一键呼出精译面板
    const opened = win.StudyAssist.translateText('The boy who won the prize is my friend.', { course: '五种基本句型' });
    assert.equal(opened, true);
    for (let i = 0; i < 6; i++) await Promise.resolve();
    assert.equal(win.StudyAssist.isOpen(), true);
    assert.equal(translateCalls, 1);
    assert.match(dom.documentObj.querySelector('.study-assist-panel').textContent, /精译：The boy/);
  });

  /* 11. CourseContent 辅助闭环（recordQuestionHelp -> submit -> selfCheck 1天上限）与 pages-teaching V4 UI */
  await check('CourseContent 与 pages-teaching：辅助分级写入 attempts/responses、selfCheck 1天上限，看句意/词块/分步提示/稳固轮隐藏与 V4 字标', async () => {
    const dom = createDomEnv();
    const storeState = {
      schema: 4,
      settings: {},
      attempts: [],
      question_attempts: [],
      reviews: [],
      wrongBook: [],
      contentLearning: { contexts: {}, audio: {} },
      ui: { contentContext: 'K:GRAM-0001', lastPage: 'courseStudy' }
    };
    const q1 = {
      id: 'GRAM-0001-V4-01',
      knowledge_id: 'GRAM-0001',
      type: 'mcq',
      prompt: 'By the time we arrived, the train [ ___ ] already.',
      stem: 'By the time we arrived, the train [ ___ ] already.',
      zh_instruction: '请根据时间先后选出正确时态。',
      zh_chunks: [{ en: 'By the time', zh: '到……时候为止' }],
      hints: ['先看主句动作发生在 arrived 之前还是之后。', '过去的过去用 had + done。'],
      options: ['left', 'had left', 'leaves', 'will leave'],
      option_ids: ['A', 'B', 'C', 'D'],
      answer_id: 'B',
      answer: 'had left',
      explain: '过去的过去用过去完成时。'
    };
    const q2 = {
      id: 'GRAM-0001-V4-02',
      knowledge_id: 'GRAM-0001',
      type: 'mcq',
      prompt: 'She stayed calm during the storm.',
      stem: 'She stayed calm during the storm.',
      options: ['SV', 'SP', 'SVO', 'SVOC'],
      option_ids: ['A', 'B', 'C', 'D'],
      answer_id: 'B',
      answer: 'SP',
      explain: 'stay 为系动词，构成主系表。'
    };
    const meaningCalls = [];
    const transPanelCalls = [];
    const win = {
      document: dom.documentObj,
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      setTimeout, clearTimeout, AbortController, Promise, console,
      Store: {
        get: () => storeState,
        save: () => true,
        flush: () => Promise.resolve({ ok: true }),
        uid: p => p + '_1',
        transaction: fn => fn()
      },
      Engine: {
        todayNum: () => 10,
        today: () => ({ date: '2026-11-27' }),
        addDays: (dayStr, d) => {
          const dt = new Date(dayStr + 'T00:00:00Z');
          dt.setUTCDate(dt.getUTCDate() + d);
          return dt.toISOString().slice(0, 10);
        },
        addWrong: () => {},
        dailyKnowledgeEnabled: () => true,
        allDays: () => []
      },
      LearningEvidence: {
        exposureSnapshot: q => ({ id: q.id, prompt: q.prompt }),
        seen: () => false,
        dateOf: () => '2026-11-27'
      },
      COURSE_CONTENT: {
        meta: { version: 'v4-test' },
        lessons: [{ id: 'GRAM-0001', title: '基本句型与时态', what: '核心讲解', why: '打牢读句根基', rules: ['先找谓语'], conditions: [], question_ids: [q1.id, q2.id], material_ids: [] }],
        questions: { [q1.id]: q1, [q2.id]: q2 },
        materials: {},
        day_bindings: {}
      },
      UNIFIED_LESSONS: {
        lessons: {
          'GRAM-0001': { id: 'GRAM-0001', title: '基本句型与时态', isUnifiedV3: true, practice_version: 'v4', practice: [q1.id, q2.id] }
        }
      },
      Subjects: {
        getUnifiedLesson: (sid, id) => (sid === 'english' && id === 'GRAM-0001') ? win.UNIFIED_LESSONS.lessons['GRAM-0001'] : null,
        isUnifiedV3: (sid, id) => sid === 'english' && id === 'GRAM-0001',
        newQuestionById: k => ({ [q1.id]: q1, [q2.id]: q2 })[k] || null,
        requiredQuestionsForLesson: () => [],
        nextReviewInterval: (round, hasWrong, isUni, opts) => (hasWrong || (opts && opts.hasHintedCorrect)) ? 1 : (isUni ? 2 : 1),
        previousRoundSummary: (sid, kid, ctxObj) => {
          if (ctxObj.round === 3) return { allCorrect: true, usedHintCount: 0, wrongCount: 0 };
          return null;
        }
      },
      AI: {
        translateEnglish: async (params) => {
          meaningCalls.push(params);
          return {
            ok: true,
            data: { translation: '到我们到达时，火车 [ ___ ]。', words: [{ word: 'By the time', pos: 'conj.', meaning: '到……时' }], structure: null }
          };
        }
      },
      StudyAssist: {
        translateText: (sentence, opts) => { transPanelCalls.push({ sentence, opts }); return true; }
      },
      CourseUI: {
        bindMaterialPanel: () => {},
        revisionNote: () => null,
        open: () => {}
      },
      Pages: { courseStudy: { title: '英语课', render: () => dom.documentObj.createElement('div') } },
      App: { current: () => 'courseStudy', rerender: () => {}, go: () => {} }
    };
    win.window = win;
    win.globalThis = win;
    const ctx = vm.createContext(win);
    for (const rel of ['js/ui/dom.js', 'js/core/course_content.js', 'js/ui/pages-teaching.js']) {
      vm.runInContext(fs.readFileSync(path.join(root, rel), 'utf8'), ctx, { filename: rel });
    }

    // 1) 渲染第 1 轮：检查 V4 字标、zh_instruction、zh_chunks、未提交无 .is-submitted、看句意 + hints[]
    win.CourseContent.context('K:GRAM-0001').teaching = { stage: 'practice', example: 0, practiceCount: 2, visited: {} };
    const page1 = win.Pages.courseStudy.render();
    dom.viewEl.appendChild(page1);

    assert.equal(page1.querySelector('.v4-mark'), null, '课堂只展示学习内容，不显示版本');
    const q1Sec = page1.querySelector('section.course-question[data-question-id="GRAM-0001-V4-01"]');
    assert.ok(q1Sec && !q1Sec.classList.contains('is-submitted'), '未提交题不应带 .is-submitted');
    assert.match(q1Sec.querySelector('.en-zh-instruction').textContent, /时间先后/);
    assert.match(q1Sec.querySelector('.en-zh-chunks').textContent, /By the time/);

    // 2) 点分步思路 1/2 -> helpLevel=1，再点 2/2 -> helpLevel=2
    const hintBtn1 = q1Sec.querySelector('.q-hint-trigger');
    assert.ok(hintBtn1 && hintBtn1.textContent.includes('1/2'));
    hintBtn1.click();
    assert.equal(win.CourseContent.getQuestionHelp('K:GRAM-0001', q1.id), 1);
    const hintBtn2 = q1Sec.querySelector('.q-hint-trigger');
    assert.ok(hintBtn2 && hintBtn2.textContent.includes('2/2'));
    hintBtn2.click();
    assert.equal(win.CourseContent.getQuestionHelp('K:GRAM-0001', q1.id), 2);
    assert.match(q1Sec.querySelector('.q-hint-panel').textContent, /had \+ done/);

    // 3) 点「看句意」-> 调 meaning_only 并展示面板与去剧透译文
    const meaningBtn = q1Sec.querySelector('.question-head-actions .en-meaning-trigger');
    assert.ok(meaningBtn && meaningBtn.textContent === '看句意');
    meaningBtn.click();
    for (let i = 0; i < 6; i++) await Promise.resolve();
    assert.equal(meaningCalls.length, 1);
    assert.equal(meaningCalls[0].mode, 'meaning_only');
    const meaningPanel = q1Sec.querySelector('.en-meaning-panel');
    assert.equal(meaningPanel.hidden, false);
    assert.match(meaningPanel.textContent, /已记辅助，次轮换新题无中文复检/);

    // 4) 提交 q1（带辅助答对）与 q2（独立答对），验证 attempts/responses/questionHelp 清理与 selfCheck 1 天上限
    const sub1 = win.CourseContent.submit('K:GRAM-0001', q1.id, 'B');
    assert.equal(sub1.ok, true);
    assert.equal(sub1.response.correct, true);
    assert.equal(sub1.response.hint_used, true);
    assert.equal(sub1.response.help_level, 2);
    assert.equal(win.CourseContent.context('K:GRAM-0001').questionHelp[q1.id], undefined, '提交后应清理暂存 questionHelp');
    assert.equal(storeState.attempts[0].hint_used, true);
    assert.equal(storeState.attempts[0].help_level, 2);

    const sub2 = win.CourseContent.submit('K:GRAM-0001', q2.id, 'B');
    assert.equal(sub2.ok, true);
    assert.equal(sub2.response.hint_used, false);
    assert.equal(sub2.response.help_level, 0);
    assert.equal(storeState.attempts[1].hint_used, false);

    const checkRes = win.CourseContent.selfCheck('K:GRAM-0001', 'understood', 1);
    assert.equal(checkRes.ok, true);
    const cAfter = win.CourseContent.context('K:GRAM-0001');
    assert.equal(cAfter.usedHintCount, 1);
    assert.equal(cAfter.dueDate, '2026-11-28', '带提示答对时次日复习间隔必须压回 1 天');

    // 5) 重新渲染已提交态：应挂 .is-submitted，反馈区含「整句精译与主干拆解」按钮并能呼出 StudyAssist.translateText
    dom.viewEl.removeChild(page1);
    const page2 = win.Pages.courseStudy.render();
    dom.viewEl.appendChild(page2);
    const q1SubmittedSec = page2.querySelector('section.course-question[data-question-id="GRAM-0001-V4-01"]');
    assert.ok(q1SubmittedSec && q1SubmittedSec.classList.contains('is-submitted'), '已提交题应挂 .is-submitted');
    assert.equal(q1SubmittedSec.querySelector('.en-meaning-trigger'), null, '已提交题不显示做前看句意');
    assert.equal(q1SubmittedSec.querySelector('.q-hint-trigger'), null, '已提交题不显示做前分步提示');
    const fullTransBtn = q1SubmittedSec.querySelector('.en-full-translate-trigger');
    assert.ok(fullTransBtn && fullTransBtn.textContent === '整句精译与主干拆解');
    fullTransBtn.click();
    assert.equal(transPanelCalls.length, 1);
    assert.equal(transPanelCalls[0].sentence, q1.prompt);

    // 6) 第 3 轮稳固轮 (steady) 自动隐藏 hints[]
    cAfter.round = 3;
    cAfter.responses = {};
    cAfter.questionHelp = {};
    dom.viewEl.removeChild(page2);
    const page3 = win.Pages.courseStudy.render();
    dom.viewEl.appendChild(page3);
    const q1SteadySec = page3.querySelector('section.course-question[data-question-id="GRAM-0001-V4-01"]');
    assert.equal(q1SteadySec.querySelector('.q-hint-trigger'), null, '第 3 轮 steady 稳固轮必须自动隐藏分步提示');
  });

  /* 11. 答题区划词「仅译句意」轻量小弹窗（plain_meaning、浮条与小窗互斥、会话缓存、学科与考场隔离、ESC 与 CSS 守卫） */
  await check('答题区划词句意小弹窗：仅译句意不精翻、不弹右侧栏、缓存命中、多题页与隔离守卫', async () => {
    const reqs = [];
    const env = createSandbox((url, init) => {
      if (url.endsWith('/api/ai/status')) {
        return Promise.resolve({
          ok: true, status: 200,
          text: () => Promise.resolve(JSON.stringify({ ok: true, data: { service: true, configured: true, mode: 'local', model: 'fast-m' } }))
        });
      }
      const body = JSON.parse(init.body);
      reqs.push(body);
      return Promise.resolve({
        ok: true, status: 200,
        text: () => Promise.resolve(JSON.stringify({
          ok: true,
          data: {
            content: JSON.stringify({
              translation: '每当倾盆大雨停下来，队伍就继续前进。',
              words: [{ word: 'torrential', pos: 'adj.', meaning: '倾盆的' }],
              structure: { pattern: '状语从句', backbone: 'S+V', clauses: [], tip: 'tip' }
            })
          }
        }))
      });
    });

    await env.win.AI.init();

    // 1) AI.translateEnglish plain_meaning 契约：强制清空 words 与 structure，快通道 512 tokens
    const plainRes = await env.win.AI.translateEnglish({
      sentence: 'As soon as the torrential rain stops, the team moves on.',
      course: '状语从句',
      mode: 'plain_meaning'
    });
    assert.equal(plainRes.ok, true);
    assert.equal(plainRes.data.translation, '每当倾盆大雨停下来，队伍就继续前进。');
    assert.equal(Array.isArray(plainRes.data.words) && plainRes.data.words.length === 0, true);
    assert.equal(plainRes.data.structure, null);
    assert.equal(reqs.length, 1);
    assert.equal(reqs[0].fast_thinking, true);
    assert.equal(reqs[0].reasoning_effort, 'low');
    assert.equal(reqs[0].max_tokens, 512);
    assert.match(reqs[0].messages[0].content, /防剧透硬约束/);

    // 2) courseStudy 未提交题：拖选多词英文句弹出轻量「翻译句意」浮条 -> 点击弹出小窗仅显示句意
    const { dom, win } = env;
    const WL = win.WordLookup;
    const q1 = buildQuestionDom(
      dom, 'GRAM-0005-SENT-01',
      'As soon as the torrential rain stops, the team moves on.',
      ['The committee considered the plan practical.']
    );
    dom.viewEl.appendChild(q1);
    WL.onPageRendered('courseStudy');

    const promptEl = q1.querySelector('.course-prompt');
    const mockSelection = (textVal, startEl, endEl, collapsed) => {
      win.getSelection = () => ({
        isCollapsed: !!collapsed,
        rangeCount: collapsed ? 0 : 1,
        toString: () => textVal,
        getRangeAt: () => ({
          startContainer: startEl,
          endContainer: endEl || startEl,
          getBoundingClientRect: () => ({ left: 180, top: 200, right: 420, bottom: 224, width: 240, height: 24 })
        })
      });
    };

    // 单选单个英文词不弹句子浮条（留给离线点词秒查）
    mockSelection('torrential', promptEl, promptEl, false);
    dom.documentObj.dispatchEvent({ type: 'mouseup', button: 0, target: promptEl });
    assert.equal(WL.hasSelBar(), false, '单个英文词不得弹出句子翻译浮条');

    // 拖选英文句子 -> 弹出浮条「翻译句意」
    const pickedSentence = 'As soon as the torrential rain stops, the team moves on.';
    mockSelection(pickedSentence, promptEl, promptEl, false);
    dom.documentObj.dispatchEvent({ type: 'mouseup', button: 0, target: promptEl });
    assert.equal(WL.hasSelBar(), true, '英语未提交题选句后必须弹出句意浮条');
    const selBar = dom.documentObj.getElementById('wordLookupSelBar');
    assert.ok(selBar && !selBar.hidden);
    const transBtn = selBar.querySelector('.wl-sel-btn');
    assert.ok(transBtn && transBtn.textContent === '翻译句意');

    // 点击「翻译句意」-> 隐藏浮条、弹出小窗并仅显示句意（不写掌握度、不弹侧栏）
    transBtn.click();
    assert.equal(WL.hasSelBar(), false);
    assert.equal(WL.isOpen(), true);
    await new Promise(r => setTimeout(r, 20));
    assert.equal(reqs.length, 2);
    const pop = dom.documentObj.getElementById('wordLookupPopover');
    assert.equal(pop.hidden, false);
    assert.equal(pop.classList.contains('wl-popover-sentence'), true);
    assert.match(pop.querySelector('.wl-sent-meaning').textContent, /每当倾盆大雨停下来/);
    assert.equal(pop.querySelector('.wl-pos'), null, '句意小窗不得渲染精翻词性/词表');
    assert.equal(env.storeState.question_attempts.length, 0, '句意小窗严禁污染掌握度');

    // 二次同句打开 -> 命中会话缓存，不重发 AI 请求
    WL.close();
    assert.equal(WL.isOpen(), false);
    WL.openSentenceMeaning(pickedSentence, { rect: { left: 180, top: 200, width: 240, height: 24 } });
    assert.equal(reqs.length, 2, '同一句子二次查询必须命中会话缓存');
    assert.match(pop.textContent, /已缓存/);

    // ESC 优先关闭小窗
    const escEvt = { type: 'keydown', key: 'Escape', keyCode: 27 };
    dom.documentObj.dispatchEvent(escEvt);
    assert.equal(escEvt.defaultPrevented, true);
    assert.equal(WL.isOpen(), false);

    // 3) 限时模拟考场未交卷不得弹出句意浮条；专题练与试卷页正常弹出
    env.setPage('topicTest');
    env.storeState.ui.topicTest = { runId: 'r1' };
    env.setActiveRun({ id: 'r1', subject: 'english', kind: 'mock', submittedAt: null });
    dom.viewEl.children = [];
    const mockQ = buildQuestionDom(dom, 'MOCK-1', 'The team moves on after rain.', ['opt a']);
    mockQ.className = 'paper-question';
    dom.viewEl.appendChild(mockQ);
    WL.onPageRendered('topicTest');
    mockSelection('The team moves on', mockQ.querySelector('.course-prompt'), mockQ.querySelector('.course-prompt'), false);
    dom.documentObj.dispatchEvent({ type: 'mouseup', button: 0, target: mockQ.querySelector('.course-prompt') });
    assert.equal(WL.hasSelBar(), false, '限时模拟未交卷不得弹出句意浮条');

    env.setActiveRun({ id: 'r1', subject: 'english', kind: 'topic', submittedAt: null });
    WL.onPageRendered('topicTest');
    dom.documentObj.dispatchEvent({ type: 'mouseup', button: 0, target: mockQ.querySelector('.course-prompt') });
    assert.equal(WL.hasSelBar(), true, '英语专题练选句必须弹出句意浮条');
    WL.close();

    // 4) CSS 静态守卫检查
    const wlCss = fs.readFileSync(path.join(root, 'css/word-lookup.css'), 'utf8');
    assert.ok(wlCss.includes('.wl-sel-bar[hidden]'), 'css/word-lookup.css 必须包含 .wl-sel-bar[hidden] 守卫');
    assert.ok(wlCss.includes('.wl-popover.wl-popover-sentence'), 'css/word-lookup.css 必须包含句意小窗样式');
  });

  /* 12. 离线秒查全量审计修复专项回归：防去-e截胡、词库纠偏、双向英美拼写、连字符与前端防误切 */
  await check('离线秒查全面加固：词形还原零张冠李戴、词库纠偏清洗、双向英美拼写、连字符与取词防误切', () => {
    const env = createSandbox();
    const { dom, win } = env;
    const WL = win.WordLookup;

    // 1) 去 -e 屈折不再被短闭音节/非动词截胡
    const exactInflections = [
      ['uses', 'use'], ['using', 'use'],
      ['notes', 'note'], ['noted', 'note'], ['noting', 'note'],
      ['cares', 'care'], ['cared', 'care'], ['caring', 'care'],
      ['stares', 'stare'], ['stared', 'stare'], ['staring', 'stare'],
      ['scared', 'scare'], ['hated', 'hate'], ['rated', 'rate'],
      ['planes', 'plane'], ['planned', 'plan'], ['united', 'unite'],
      ['biting', 'bite'], ['saves', 'save'], ['believes', 'believe'],
      ['wolves', 'wolf'], ['cutest', 'cute'], ['barest', 'bare'],
      ['basically', 'basic'], ['scientifically', 'scientific'],
      ['specifically', 'specific'], ['fully', 'full'],
      ['tore', 'tear'], ['torn', 'tear'],
      ['traveling', 'travel'], ['travelling', 'travel']
    ];
    for (const [w, expectedLemma] of exactInflections) {
      const r = WL.lookupLocal(w);
      assert.equal(r.hit, true, `${w} 应离线命中`);
      assert.equal(r.lemma.toLowerCase(), expectedLemma, `${w} 原型应为 ${expectedLemma}，实得 ${r.lemma}`);
    }

    // 2) 非比较级/人名不再误拆为无关短词
    for (const w of ['Peter', 'banner', 'mister', 'sewer', 'sheer', 'charter', 'earnest', 'divest', 'pearly']) {
      const r = WL.lookupLocal(w);
      assert.equal(r.hit, false, `${w} 不得误还原为无关短词（实得 ${r.lemma}）`);
    }

    // 3) 大小写冲突、坏词条纠偏、双义合并、人名清洗与缺失音标兜底
    assert.match(WL.lookupLocal('may').entry.meaning, /可以.*五月/);
    assert.match(WL.lookupLocal('march').entry.meaning, /行军.*三月/);
    assert.match(WL.lookupLocal('miss').entry.meaning, /错过.*小姐/);
    assert.match(WL.lookupLocal('china').entry.meaning, /瓷器.*中国/);
    assert.match(WL.lookupLocal('pop').entry.meaning, /流行音乐/);
    assert.match(WL.lookupLocal('dr').entry.meaning, /医生|博士/);
    assert.match(WL.lookupLocal('found').entry.meaning, /建立.*find/);
    assert.match(WL.lookupLocal('leaves').entry.meaning, /leave.*leaf/);
    assert.match(WL.lookupLocal('lives').entry.meaning, /live.*life/);
    assert.doesNotMatch(WL.lookupLocal('her').entry.meaning, /人名/);
    assert.doesNotMatch(WL.lookupLocal('June').entry.meaning, /人名/);
    assert.doesNotMatch(WL.lookupLocal('handtruck').entry.meaning, /^\./);
    assert.ok(WL.lookupLocal('at').entry.phonetic.length > 0, 'at 应由英音兜底补齐音标');
    assert.ok(WL.lookupLocal('job').entry.phonetic.length > 0, 'job 应由英音兜底补齐音标');

    // 4) 双向英美拼写、弯引号与重音字母
    assert.equal(WL.lookupLocal('favorite').hit, true);
    assert.equal(WL.lookupLocal('realise').hit, true);
    assert.equal(WL.lookupLocal('practised').hit, true);
    assert.equal(WL.lookupLocal('liter').hit, true);
    assert.equal(WL.lookupLocal("o'clock").hit, true);
    assert.equal(WL.lookupLocal('café').hit, true);
    assert.equal(WL.lookupLocal('cafe').hit, true);

    // 5) 连字符前缀/多段复合词 & 词根线索不暴力乱拼
    assert.equal(WL.lookupLocal('re-read').hit, true);
    assert.equal(WL.lookupLocal('non-profit').hit, true);
    assert.equal(WL.lookupLocal('e-mail').hit, true);
    assert.equal(WL.lookupLocal('T-shirt').hit, true);
    assert.equal(WL.lookupLocal('state-of-the-art').hit, true);
    assert.equal(WL.lookupLocal('sea-turtle').hit, true);
    assert.doesNotMatch(WL.lookupLocal('best-rated').entry.meaning, /鼠|卑鄙/);
    assert.match(WL.lookupLocal('missing-predicate').entry.meaning, /错过|想念/);
    const rForget = WL.lookupLocal('forgettable');
    assert.equal(rForget.hit, false);
    assert.match(rForget.clue, /forget/);
    assert.doesNotMatch(rForget.clue, /table/);

    // 6) 坐标零侵入取词防 21st-century 切残片 & 跳过 WHO/SAT 全大写缩写 & 支持 café
    dom.viewEl.children = [];
    const qEdge = buildQuestionDom(
      dom, 'EDGE-WRAP-01',
      'In the 21st-century café, WHO and SAT officials met at 9 o\u2019clock.',
      ['The 19th-century novel remains popular.']
    );
    dom.viewEl.appendChild(qEdge);
    WL.onPageRendered('courseStudy');
    assert.equal(qEdge.querySelectorAll('.wl-word').length, 0, '零侵入模式不再生成 .wl-word span');
    const edgeText = qEdge.querySelector('.course-prompt').firstChild;
    const pickAt = (sub) => {
      const idx = edgeText.textContent.indexOf(sub);
      assert.ok(idx >= 0, '子串存在: ' + sub);
      dom.documentObj._setCaretPointHook(() => ({ startContainer: edgeText, startOffset: idx + 1 }));
      return WL.extractWordAtClientPoint(180, 150);
    };
    assert.equal(pickAt('st-century'), '', '不得把 21st-century 切出残片 st-century');
    assert.equal(pickAt('WHO'), '', '不得把 WHO 误提取为 who');
    assert.equal(pickAt('SAT'), '', '不得把 SAT 误提取为 sit 过去式');
    assert.equal(pickAt('café'), 'cafe', 'café 应规范提取为 cafe');

    // 7) LazyData 路由依赖静态契约：补齐 paperStudy / remediationStudy / topicTest 的 wordList3500
    const lazySrc = fs.readFileSync(path.join(root, 'js/core/lazy_data.js'), 'utf8');
    assert.match(lazySrc, /topicTest:\s*\{[^}]*wordList3500/);
    assert.match(lazySrc, /paperStudy:\s*\{[^}]*wordList3500/);
    assert.match(lazySrc, /remediationStudy:\s*\{[^}]*wordList3500/);
  });

  /* 13. 选句根治专项回归：智能断句/一键译整句/三击与Alt+单击/单字拖选兜底/轻微越界裁剪/数位笔隔离 */
  await check('选句根治专项：智能断句防缩写误断、一键译整句、三击/Alt+单击、单字拖选兜底、轻微越界裁剪与数位笔隔离', async () => {
    const reqs = [];
    const env = createSandbox((url, init) => {
      if (url.endsWith('/api/ai/status')) {
        return Promise.resolve({
          ok: true, status: 200,
          text: () => Promise.resolve(JSON.stringify({ ok: true, data: { service: true, configured: true, mode: 'local', model: 'fast-m' } }))
        });
      }
      const body = JSON.parse(init.body);
      reqs.push(body);
      return Promise.resolve({
        ok: true, status: 200,
        text: () => Promise.resolve(JSON.stringify({
          ok: true,
          data: { content: JSON.stringify({ translation: '整句译文示例。' }) }
        }))
      });
    });
    await env.win.AI.init();
    const { dom, win } = env;
    const WL = win.WordLookup;
    const TSC = win.TextSelectionCore;

    // 1) 智能断句：不误断 Mr. / U.S. / 3.14 / p.m.，正确在句末停顿
    const multiText = 'Dr. Smith visited the U.S. at 3.14 p.m. yesterday. He stayed calm!';
    const b1 = TSC.computeSentenceBounds(multiText, multiText.indexOf('visited'), multiText.indexOf('visited') + 7);
    assert.equal(b1.text, 'Dr. Smith visited the U.S. at 3.14 p.m. yesterday.');
    const b2 = TSC.computeSentenceBounds(multiText, multiText.indexOf('calm'), multiText.indexOf('calm') + 4);
    assert.equal(b2.text, 'He stayed calm!');

    // 2) 题干局部拖选 -> 浮条同时出现「翻译句意」与「译整句」，点击「译整句」以完整句子发起翻译
    const q1 = buildQuestionDom(
      dom, 'GRAM-SEL-01',
      'Dr. Smith visited the U.S. yesterday. He stayed calm during the storm.',
      ['The committee considered the plan practical.']
    );
    dom.viewEl.appendChild(q1);
    WL.onPageRendered('courseStudy');
    const promptEl = q1.querySelector('.course-prompt');
    const promptTn = promptEl.firstChild;
    const subStart = promptTn.textContent.indexOf('visited the U.S.');
    const subEnd = subStart + 'visited the U.S.'.length;
    win.getSelection = () => ({
      isCollapsed: false,
      rangeCount: 1,
      toString: () => 'visited the U.S.',
      removeAllRanges: () => {},
      addRange: () => {},
      getRangeAt: () => ({
        startContainer: promptTn,
        startOffset: subStart,
        endContainer: promptTn,
        endOffset: subEnd,
        commonAncestorContainer: promptEl,
        intersectsNode: n => n === promptTn,
        getBoundingClientRect: () => ({ left: 180, top: 200, right: 340, bottom: 224, width: 160, height: 24 })
      })
    });
    dom.documentObj.dispatchEvent({ type: 'mouseup', button: 0, target: promptEl });
    const selBar = dom.documentObj.getElementById('wordLookupSelBar');
    assert.equal(WL.hasSelBar(), true);
    const barBtns = selBar.querySelectorAll('button').map(b => b.textContent);
    assert.deepEqual(barBtns, ['翻译句意', '译整句'], '局部拖选应同时给出「翻译句意」和「译整句」');

    selBar.querySelectorAll('button').find(b => b.textContent === '译整句').click();
    await new Promise(r => setTimeout(r, 20));
    assert.equal(WL.isOpen(), true);
    assert.match(dom.documentObj.getElementById('wordLookupPopover').querySelector('.wl-sent-origin').textContent, /Dr\. Smith visited the U\.S\. yesterday\./);
    WL.close();

    // 3) 拖选单个英文词（>=5px 拖拽）-> 不弹句子浮条，但自动兜底弹出单字释义气泡
    const calmStart = promptTn.textContent.indexOf('calm');
    TSC._resetForTest();
    dom.documentObj.dispatchEvent({ type: 'pointerdown', button: 0, pointerType: 'mouse', clientX: 200, clientY: 150, target: promptEl });
    dom.documentObj.dispatchEvent({ type: 'pointermove', button: 0, pointerType: 'mouse', clientX: 230, clientY: 150, target: promptEl });
    dom.documentObj.dispatchEvent({ type: 'pointerup', button: 0, pointerType: 'mouse', clientX: 230, clientY: 150, target: promptEl });
    win.getSelection = () => ({
      isCollapsed: false,
      rangeCount: 1,
      toString: () => 'calm',
      getRangeAt: () => ({
        startContainer: promptTn,
        startOffset: calmStart,
        endContainer: promptTn,
        endOffset: calmStart + 4,
        commonAncestorContainer: promptEl,
        getBoundingClientRect: () => ({ left: 200, top: 140, right: 236, bottom: 164, width: 36, height: 24 })
      })
    });
    dom.documentObj.dispatchEvent({ type: 'mouseup', button: 0, target: promptEl });
    assert.equal(WL.hasSelBar(), false, '单字拖选不弹句子浮条');
    assert.equal(WL.isOpen(), true, '真实拖选单个英文词应兜底弹出单字释义气泡');
    WL.close();

    // 4) 三击 / Alt+单击 选整句（并阻止选项 <label> 误选）
    TSC._resetForTest();
    const optSpan = q1.querySelector('label.answer-option > span');
    const optTn = optSpan.firstChild;
    dom.documentObj._setCaretPointHook(() => ({ startContainer: optTn, startOffset: optTn.textContent.indexOf('committee') + 2 }));
    win.getSelection = () => ({ isCollapsed: true, rangeCount: 0, toString: () => '', removeAllRanges: () => {}, addRange: () => {} });
    const altClick = { type: 'click', target: optSpan, clientX: 190, clientY: 150, altKey: true };
    dom.documentObj.dispatchEvent(altClick);
    assert.equal(altClick.defaultPrevented, true, 'Alt+单击选项选整句必须阻止误选答案');
    assert.equal(WL.hasSelBar(), true, 'Alt+单击选项应弹出整句翻译浮条');
    WL.close();

    // 5) 轻微越界裁剪：起止点擦到按钮/题外节点，自动裁回有效题干文本不哑火
    const dummyBtn = dom.documentObj.createElement('button');
    dummyBtn.textContent = '提交';
    q1.appendChild(dummyBtn);
    win.getSelection = () => ({
      isCollapsed: false,
      rangeCount: 1,
      toString: () => 'He stayed calm during the storm. 提交',
      getRangeAt: () => ({
        startContainer: promptTn,
        startOffset: promptTn.textContent.indexOf('He stayed'),
        endContainer: dummyBtn,
        endOffset: 1,
        commonAncestorContainer: q1,
        intersectsNode: n => n === promptTn || n === dummyBtn,
        getBoundingClientRect: () => ({ left: 180, top: 200, right: 380, bottom: 224, width: 200, height: 24 })
      })
    });
    dom.documentObj.dispatchEvent({ type: 'mouseup', button: 0, target: promptEl });
    assert.equal(WL.hasSelBar(), true, '轻微擦到按钮边缘时应自动裁剪保留正文并弹出浮条');
    WL.close();

    // 6) 数位笔批注态隔离：处于原题批注态时，落笔点击绝不误弹单词气泡；按住 F9(tablet-lookup-hold) 时放行查词
    TSC._resetForTest();
    dom.bodyEl.classList.add('tablet-quick-annot-toggle');
    dom.documentObj._setCaretPointHook(() => ({ startContainer: promptTn, startOffset: calmStart + 1 }));
    win.getSelection = () => ({ isCollapsed: true, rangeCount: 0, toString: () => '' });
    dom.documentObj.dispatchEvent({ type: 'click', target: promptEl, clientX: 190, clientY: 150 });
    assert.equal(WL.isOpen(), false, '数位笔原题批注态不得误触查词气泡');
    dom.bodyEl.classList.add('tablet-lookup-hold');
    dom.documentObj.dispatchEvent({ type: 'click', target: promptEl, clientX: 190, clientY: 150 });
    assert.equal(WL.isOpen(), true, '原题批注态下按住 F9(tablet-lookup-hold) 必须放行查词');
    WL.close();
    dom.bodyEl.classList.remove('tablet-quick-annot-toggle', 'tablet-lookup-hold');
  });

  /* 14. 红队对抗审计全项联调回归：P0-1~P0-6 + P1-1~P1-7 + P2-1~P2-4 */
  await check('红队对抗回归：WebView2合成mouse隔离、失焦自愈、KaTeX防泄题、95ms不复活不重发、内联无缝拼接、已提交题零双浮条、旧课/补习/内滚', async () => {
    const dom = createDomEnv();
    const winListeners = Object.create(null);
    const lsData = Object.create(null);
    let aiLookupCalls = 0;
    let aiTranslateCalls = 0;
    let curPage = 'courseStudy';
    let curV3 = true;
    const storeState = {
      schema: 4,
      ui: { contentContext: 'K:GRAM-0001', lastPage: 'courseStudy', remediationId: 'rem1' },
      contentLearning: { contexts: { 'K:GRAM-0001': { round: 1, teaching: { stage: 'concepts', example: 0 }, responses: {}, drafts: {} } } }
    };
    function FakePointerEvent() {}
    const win = {
      document: dom.documentObj,
      PointerEvent: FakePointerEvent,
      localStorage: {
        getItem: k => (k in lsData ? lsData[k] : null),
        setItem: (k, v) => { lsData[k] = String(v); },
        removeItem: k => { delete lsData[k]; }
      },
      innerWidth: 1280,
      innerHeight: 800,
      scrollY: 0,
      setTimeout, clearTimeout, setInterval, clearInterval, AbortController, Promise, console,
      addEventListener: (t, fn) => { (winListeners[t] || (winListeners[t] = [])).push(fn); },
      removeEventListener: (t, fn) => { if (winListeners[t]) winListeners[t] = winListeners[t].filter(h => h !== fn); },
      dispatchWinEvent: (e) => { for (const fn of (winListeners[e.type] || []).slice()) fn.call(win, e); },
      getSelection: () => ({ isCollapsed: true, rangeCount: 0, toString: () => '', removeAllRanges: () => {}, addRange: () => {} }),
      Store: { get: () => storeState, save: () => true, subscribe: () => {}, saveStatus: () => ({ ok: true, error: '' }) },
      App: { current: () => curPage, go: (p) => { curPage = p; } },
      Subjects: { isUnifiedV3: () => curV3, active: () => 'english' },
      CourseContent: { context: id => storeState.contentLearning.contexts[id] || { round: 1, teaching: {} } },
      Remediation: { state: () => ({ rem1: { id: 'rem1', subject: 'english' } }) },
      MathPlot: { inspect: () => null },
      StudySupport: {
        current: () => ({ key: 'english:GRAM-0001', title: '五种基本句型' }),
        chat: () => ({ turns: [], draft: '' }),
        saveChat: () => ({ ok: true })
      },
      AI: {
        available: () => true,
        isConfigured: () => true,
        state: () => ({ status: { configured: true } }),
        config: () => ({ model: 'mock-fast', temperature: 0.2, timeoutMs: 30000 }),
        lookupEnglishWord: async (word) => {
          aiLookupCalls++;
          return { ok: true, data: { word, lemma: word, phonetic: 't', pos: 'adj.', meaning: '短暂的' } };
        },
        translateEnglish: async (params) => {
          aiTranslateCalls++;
          return {
            ok: true,
            data: { translation: '整句译文：' + params.sentence, words: [], structure: null },
            meta: { elapsedMs: 30 }
          };
        }
      }
    };
    win.window = win;
    win.globalThis = win;
    const ctx = vm.createContext(win);
    for (const rel of [
      'js/ui/dom.js',
      'js/data/wordList.js',
      'js/data/wordList3500.js',
      'js/ui/text-selection-core.js',
      'js/ui/study-assist.js',
      'js/ui/word-lookup-dict.js',
      'js/ui/word-lookup.js',
      'js/ui/word-lookup-sentence.js'
    ]) {
      vm.runInContext(fs.readFileSync(path.join(root, rel), 'utf8'), ctx, { filename: rel });
    }
    const TSC = win.TextSelectionCore;
    const SA = win.StudyAssist;
    const WL = win.WordLookup;

    // 1) P0-1: 有原生 PointerEvent 时，数位笔 pointerdown(pen) + 合成 mousedown 绝不污染 pointerDown 状态机
    TSC._resetForTest();
    dom.documentObj.dispatchEvent({ type: 'pointerdown', button: 0, pointerType: 'pen', clientX: 100, clientY: 100, target: dom.viewEl });
    dom.documentObj.dispatchEvent({ type: 'mousedown', button: 0, clientX: 100, clientY: 100, target: dom.viewEl });
    assert.equal(TSC.isPointerDownActive(), false, 'P0-1: 数位笔后紧跟的兼容 mousedown 不得写入 pointerDown');
    assert.equal(TSC.isRecentDrag(), false);

    // 2) P0-2: 拖选拖出窗口外松手（window.blur / pointermove buttons===0）自动复位不卡死
    dom.documentObj.dispatchEvent({ type: 'pointerdown', button: 0, pointerType: 'mouse', clientX: 100, clientY: 100, target: dom.viewEl });
    dom.documentObj.dispatchEvent({ type: 'pointermove', button: 0, buttons: 1, pointerType: 'mouse', clientX: 140, clientY: 100, target: dom.viewEl });
    assert.equal(TSC.isPointerDownActive(), true);
    win.dispatchWinEvent({ type: 'blur' });
    assert.equal(TSC.isPointerDownActive(), false, 'P0-2: window.blur 必须强制清空 pointerDown 防止状态机卡死');
    dom.documentObj.dispatchEvent({ type: 'pointerdown', button: 0, pointerType: 'mouse', clientX: 100, clientY: 100, target: dom.viewEl });
    dom.documentObj.dispatchEvent({ type: 'pointermove', button: 0, buttons: 0, pointerType: 'mouse', clientX: 130, clientY: 100, target: dom.viewEl });
    assert.equal(TSC.isPointerDownActive(), false, 'P0-2: buttons===0 的 pointermove 必须自愈收尾');

    // 3) P1-4: 新一轮 pointerdown 立刻清零上一轮拖拽抑制窗，不误杀下一次独立轻点
    TSC.markSyntheticDragSuppress(360);
    assert.equal(TSC.isRecentDrag(), true);
    dom.documentObj.dispatchEvent({ type: 'pointerdown', button: 0, pointerType: 'mouse', clientX: 180, clientY: 150, target: dom.viewEl });
    dom.documentObj.dispatchEvent({ type: 'pointerup', button: 0, pointerType: 'mouse', clientX: 180, clientY: 150, target: dom.viewEl });
    assert.equal(TSC.isRecentDrag(), false, 'P1-4: 新一轮轻点必须清零上一轮拖拽抑制窗');

    // 4) P0-5: trimRangeToValidText 保持内联标签无缝拼接不拆词 + ElementNode child index 精确裁剪
    const inlineWrap = dom.documentObj.createElement('div');
    const inlineP = dom.documentObj.createElement('p');
    const tUn = dom.documentObj.createTextNode('un');
    const strongEl = dom.documentObj.createElement('strong');
    const tBeliev = dom.documentObj.createTextNode('believ');
    strongEl.appendChild(tBeliev);
    const tAble = dom.documentObj.createTextNode('able ');
    const emEl = dom.documentObj.createElement('em');
    const tRain = dom.documentObj.createTextNode('rain');
    emEl.appendChild(tRain);
    const tDot = dom.documentObj.createTextNode('.');
    inlineP.appendChild(tUn);
    inlineP.appendChild(strongEl);
    inlineP.appendChild(tAble);
    inlineP.appendChild(emEl);
    inlineP.appendChild(tDot);
    const tailBtn = dom.documentObj.createElement('button');
    tailBtn.appendChild(dom.documentObj.createTextNode('提交'));
    inlineWrap.appendChild(inlineP);
    inlineWrap.appendChild(tailBtn);
    dom.viewEl.appendChild(inlineWrap);
    const inlineTrim = TSC.trimRangeToValidText({
      startContainer: tUn,
      startOffset: 0,
      endContainer: tailBtn,
      endOffset: 1,
      commonAncestorContainer: inlineWrap,
      intersectsNode: () => true,
      getBoundingClientRect: () => ({ left: 10, top: 10, width: 100, height: 20 })
    }, { root: inlineWrap, excludedSelector: 'button' });
    assert.equal(inlineTrim.text, 'unbelievable rain.', 'P0-5: 内联标签不得插入空格拆碎单词');

    // ElementNode 端点 [startOffset=1, endOffset=2) 仅取 strongEl("believ")
    const elemTrim = TSC.trimRangeToValidText({
      startContainer: inlineP,
      startOffset: 1,
      endContainer: inlineP,
      endOffset: 2,
      commonAncestorContainer: inlineP,
      intersectsNode: () => true,
      getBoundingClientRect: () => ({ left: 10, top: 10, width: 60, height: 20 })
    }, { root: inlineWrap, excludedSelector: 'button' });
    assert.equal(elemTrim.text, 'believ', 'P0-5: ElementNode 端点必须按 child index 精确裁剪');

    // 5) P0-6 & P2-3: 句末句号右侧回退不返回 null，七选五选项 E–G 前缀正确剥离
    const endBounds = TSC.computeSentenceBounds('He stayed calm.', 15, 15);
    assert.equal(endBounds && endBounds.text, 'He stayed calm.', 'P0-6: 光标落句末句号右侧不得返回 null');
    const g75Bounds = TSC.computeSentenceBounds('E · It works well.', 7, 7);
    assert.equal(g75Bounds && g75Bounds.text, 'It works well.', 'P2-3: 七选五 E-G 选项前缀应正确剥离');

    // 6) P0-3: StudyAssist KaTeX + BLOCKED 混选克隆后绝不泄露 BLOCKED 文本
    dom.viewEl.children = [];
    const sheet = dom.documentObj.createElement('article');
    sheet.className = 'teaching-sheet';
    const mixP = dom.documentObj.createElement('p');
    const katexEl = dom.documentObj.createElement('span');
    katexEl.className = 'katex';
    const kHtml = dom.documentObj.createElement('span');
    kHtml.className = 'katex-html';
    const kHtmlTxt = dom.documentObj.createTextNode('x^2');
    kHtml.appendChild(kHtmlTxt);
    const kAnn = dom.documentObj.createElement('annotation');
    kAnn.setAttribute('encoding', 'application/x-tex');
    kAnn.appendChild(dom.documentObj.createTextNode('x^2'));
    katexEl.appendChild(kHtml);
    katexEl.appendChild(kAnn);
    const safeTxt = dom.documentObj.createTextNode('Safe formula text ');
    mixP.appendChild(safeTxt);
    mixP.appendChild(katexEl);
    const blockedRef = dom.documentObj.createElement('div');
    blockedRef.className = 'worked-reference';
    blockedRef.appendChild(dom.documentObj.createTextNode('SECRET_REFERENCE_ANSWER'));
    sheet.appendChild(mixP);
    sheet.appendChild(blockedRef);
    dom.viewEl.appendChild(sheet);
    SA.onPageRendered();

    const katexLeakSel = {
      isCollapsed: false,
      rangeCount: 1,
      toString: () => 'Safe formula text x^2 SECRET_REFERENCE_ANSWER',
      getRangeAt: () => ({
        startContainer: safeTxt,
        startOffset: 0,
        endContainer: blockedRef.firstChild,
        endOffset: 23,
        commonAncestorContainer: sheet,
        intersectsNode: n => n === safeTxt || n === katexEl || n === kHtml || n === kHtmlTxt || n === blockedRef || n === blockedRef.firstChild,
        compareBoundaryPoints: () => 0,
        cloneContents: () => {
          const frag = dom.documentObj.createDocumentFragment();
          const pCopy = dom.documentObj.createElement('p');
          pCopy.appendChild(dom.documentObj.createTextNode('Safe formula text x^2'));
          const refCopy = dom.documentObj.createElement('div');
          refCopy.className = 'worked-reference';
          refCopy.appendChild(dom.documentObj.createTextNode('SECRET_REFERENCE_ANSWER'));
          frag.appendChild(pCopy);
          frag.appendChild(refCopy);
          return frag;
        },
        getBoundingClientRect: () => ({ left: 100, top: 100, width: 200, height: 24 })
      })
    };
    const safeSnap = SA.capture(katexLeakSel);
    assert.ok(safeSnap, '有效正文 + KaTeX 裁剪后应允许捕获');
    assert.doesNotMatch(safeSnap.text, /SECRET_REFERENCE_ANSWER/, 'P0-3: chosen 严禁泄露 BLOCKED 节点文本');
    assert.doesNotMatch(safeSnap.quoteText, /SECRET_REFERENCE_ANSWER/, 'P0-3: quoteText 严禁泄露 BLOCKED 节点文本');

    // 7) P1-1 & P0-4: 已提交英语题同沙箱零双浮条叠压 + 点「译整句」95ms后不幽灵弹回 + 拖选单字95ms不重发AI
    const qSub = buildQuestionDom(dom, 'GRAM-SUB-01', 'Dr. Smith visited the U.S. yesterday. He stayed calm.', ['Option A']);
    qSub.classList.add('is-submitted');
    const qPend = buildQuestionDom(dom, 'GRAM-PEN-01', 'An ephemeral cloud passed over the hills.', ['Option B']);
    sheet.appendChild(qSub);
    sheet.appendChild(qPend);
    SA.onPageRendered();
    WL.onPageRendered('courseStudy');

    const subPrompt = qSub.querySelector('.course-prompt');
    const subTn = subPrompt.firstChild;
    const partStart = subTn.textContent.indexOf('visited the U.S.');
    win.getSelection = () => ({
      isCollapsed: false,
      rangeCount: 1,
      toString: () => 'visited the U.S.',
      removeAllRanges: () => {},
      addRange: () => {},
      getRangeAt: () => ({
        startContainer: subTn,
        startOffset: partStart,
        endContainer: subTn,
        endOffset: partStart + 16,
        commonAncestorContainer: subPrompt,
        intersectsNode: n => n === subTn || n === subPrompt || n === qSub,
        getBoundingClientRect: () => ({ left: 180, top: 160, width: 150, height: 24 })
      })
    });
    dom.documentObj.dispatchEvent({ type: 'mouseup', button: 0, target: subPrompt });
    assert.equal(SA.hasPopup(), true, 'P1-1: 已提交题应由 StudyAssist 弹统一浮条');
    assert.equal(WL.hasSelBar(), false, 'P1-1: 已提交题 WordLookupSentence 必须静态让权，绝不双浮条叠压');

    // 点 StudyAssist 浮条中的「译整句」-> 打开句意小窗，随后触发 selectionchange 等 130ms，浮条绝不幽灵复活！
    const saPopup = dom.documentObj.querySelector('.study-selection-menu');
    const expandBtn = saPopup.querySelectorAll('button').find(b => b.textContent === '译整句');
    assert.ok(expandBtn, '局部英文选区应出现「译整句」按钮');
    expandBtn.click();
    assert.equal(WL.isOpen(), true);
    assert.equal(SA.hasPopup(), false);
    dom.documentObj.dispatchEvent({ type: 'selectionchange' });
    await new Promise(r => setTimeout(r, 130));
    assert.equal(SA.hasPopup(), false, 'P0-4: 点「译整句」后 95ms selectionchange 绝不得让 StudyAssist 浮条幽灵复活');
    assert.equal(WL.hasSelBar(), false, 'P0-4: 点「译整句」后 95ms selectionchange 绝不得让 WordLookupSelBar 复活');
    WL.close();

    // 拖选未收录单字 ephemeral -> mouseup 触发 1 次 AI 查词；95ms selectionchange 后仍只发起 1 次（绝不重发）
    const pendPrompt = qPend.querySelector('.course-prompt');
    const pendTn = pendPrompt.firstChild;
    const ephIdx = pendTn.textContent.indexOf('ephemeral');
    TSC._resetForTest();
    dom.documentObj.dispatchEvent({ type: 'pointerdown', button: 0, pointerType: 'mouse', clientX: 160, clientY: 150, target: pendPrompt });
    dom.documentObj.dispatchEvent({ type: 'pointermove', button: 0, buttons: 1, pointerType: 'mouse', clientX: 210, clientY: 150, target: pendPrompt });
    dom.documentObj.dispatchEvent({ type: 'pointerup', button: 0, pointerType: 'mouse', clientX: 210, clientY: 150, target: pendPrompt });
    win.getSelection = () => ({
      isCollapsed: false,
      rangeCount: 1,
      toString: () => 'ephemeral',
      getRangeAt: () => ({
        startContainer: pendTn,
        startOffset: ephIdx,
        endContainer: pendTn,
        endOffset: ephIdx + 9,
        commonAncestorContainer: pendPrompt,
        intersectsNode: n => n === pendTn || n === pendPrompt || n === qPend,
        getBoundingClientRect: () => ({ left: 160, top: 140, width: 70, height: 24 })
      })
    });
    dom.documentObj.dispatchEvent({ type: 'mouseup', button: 0, target: pendPrompt });
    dom.documentObj.dispatchEvent({ type: 'selectionchange' });
    await new Promise(r => setTimeout(r, 130));
    assert.equal(WL.isOpen(), true);
    assert.equal(aiLookupCalls, 1, 'P0-4: 拖选单字后 95ms selectionchange 不得重复 abort 重发 AI 查词请求');

    // P2-4: 内部滚动容器滚动时自动关闭悬空气泡
    const innerPane = dom.documentObj.createElement('div');
    innerPane.className = 'question-stem-pane';
    dom.viewEl.appendChild(innerPane);
    dom.documentObj.dispatchEvent({ type: 'scroll', target: innerPane });
    assert.equal(WL.isOpen(), false, 'P2-4: 内部滚动容器滚屏时应自动关闭悬空气泡');

    // 8) P1-3: 英语旧课练习阶段（StudyAssist 停用），阅读材料 .course-prose 拖选句子正常弹出句意浮条
    curV3 = false;
    storeState.contentLearning.contexts['K:GRAM-0001'].teaching.stage = 'practice';
    const proseCard = dom.documentObj.createElement('section');
    proseCard.className = 'course-prose';
    const proseP = dom.documentObj.createElement('p');
    const proseTn = dom.documentObj.createTextNode('Reading passage sentences should always be translatable.');
    proseP.appendChild(proseTn);
    proseCard.appendChild(proseP);
    dom.viewEl.appendChild(proseCard);
    win.getSelection = () => ({
      isCollapsed: false,
      rangeCount: 1,
      toString: () => 'Reading passage sentences should always be translatable.',
      getRangeAt: () => ({
        startContainer: proseTn,
        startOffset: 0,
        endContainer: proseTn,
        endOffset: 56,
        commonAncestorContainer: proseP,
        intersectsNode: n => n === proseTn || n === proseP,
        getBoundingClientRect: () => ({ left: 160, top: 180, width: 320, height: 24 })
      })
    });
    dom.documentObj.dispatchEvent({ type: 'mouseup', button: 0, target: proseP });
    assert.equal(WL.hasSelBar(), true, 'P1-3: 旧课练习阶段阅读材料区拖选应正常弹出句意浮条');
    WL.close();

    // 9) P1-5: 英语错题补习页（remediationStudy）折叠原题 details.study-details 点词查义有效
    curPage = 'remediationStudy';
    dom.viewEl.children = [];
    const remDet = dom.documentObj.createElement('details');
    remDet.className = 'study-details';
    const remP = dom.documentObj.createElement('p');
    const remTn = dom.documentObj.createTextNode('Heavy torrential rain delayed the flight.');
    remP.appendChild(remTn);
    remDet.appendChild(remP);
    dom.viewEl.appendChild(remDet);
    WL.onPageRendered('remediationStudy');
    TSC._resetForTest();
    win.getSelection = () => ({ isCollapsed: true, rangeCount: 0, toString: () => '' });
    dom.documentObj._setCaretPointHook(() => ({ startContainer: remTn, startOffset: remTn.textContent.indexOf('torrential') + 2 }));
    dom.documentObj.dispatchEvent({ type: 'click', target: remP, clientX: 185, clientY: 150 });
    assert.equal(WL.isOpen(), true, 'P1-5: 英语错题补习页 details.study-details 折叠原题应支持点词查义');
    WL.close();

    // 10) 三击选整句（第 1 击先弹出单字气泡 -> 第 3 击命中整句弹浮条/精译）：旧单字气泡必须立刻消失绝不残留
    curPage = 'courseStudy';
    curV3 = true;
    dom.viewEl.children = [];
    const sheet2 = dom.documentObj.createElement('article');
    sheet2.className = 'teaching-sheet';
    const lecP = dom.documentObj.createElement('p');
    const lecTn = dom.documentObj.createTextNode('Heavy torrential rain stopped before noon.');
    lecP.appendChild(lecTn);
    sheet2.appendChild(lecP);
    dom.viewEl.appendChild(sheet2);
    SA.onPageRendered();
    WL.onPageRendered('courseStudy');
    TSC._resetForTest();
    win.getSelection = () => ({ isCollapsed: true, rangeCount: 0, toString: () => '', removeAllRanges: () => {}, addRange: () => {} });
    dom.documentObj._setCaretPointHook(() => ({ startContainer: lecTn, startOffset: lecTn.textContent.indexOf('torrential') + 2 }));
    // 第 1 击弹出单字气泡
    dom.documentObj.dispatchEvent({ type: 'click', target: lecP, clientX: 185, clientY: 150, detail: 1 });
    assert.equal(WL.isOpen(), true, '三击第 1 击打开单字气泡');
    // 第 3 击选中整句：立刻收起单字气泡并弹出 StudyAssist 浮条
    win.getSelection = () => ({
      isCollapsed: false,
      rangeCount: 1,
      toString: () => 'Heavy torrential rain stopped before noon.',
      removeAllRanges: () => {},
      addRange: () => {},
      getRangeAt: () => ({
        startContainer: lecTn,
        startOffset: 0,
        endContainer: lecTn,
        endOffset: lecTn.textContent.length,
        commonAncestorContainer: lecP,
        intersectsNode: n => n === lecTn || n === lecP,
        getBoundingClientRect: () => ({ left: 160, top: 140, width: 260, height: 24 })
      })
    });
    dom.documentObj.dispatchEvent({ type: 'click', target: lecP, clientX: 185, clientY: 150, detail: 3 });
    assert.equal(WL.isOpen(), false, '三击选中整句后，先前单击弹出的单字气泡必须立即关闭绝不残留');
    assert.equal(SA.hasPopup(), true, '讲义区三击选整句应弹出 StudyAssist 统一浮条');
    WL.close();
  });

  console.log(`\nALL ${passed} word-lookup regression checks PASSED.`);
}

runTests().catch(err => {
  console.error('FAIL:', err && err.stack || err);
  process.exit(1);
});
