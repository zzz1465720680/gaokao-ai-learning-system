/**
 * cwb-ui-fixes.cjs
 *
 * 针对语文训练工作台（pages-chinese-workbench.js）UI 精简与 Bug 修复的定向回归测试：
 * 1. 字号 A−/A+（14..22px）、--cwb-read-size 通过 setProperty 生效、原地更新不重建 DOM、localStorage 持久化
 * 2. 中栏拖拽条 --cwb-work-w 通过 setProperty 生效、cwb-is-resizing 状态类、容器窄屏动态上限夹紧、localStorage 持久化
 * 3. 诊断得分圆环 --cwb-pct 通过 setProperty 生效（修复恒定 50% 问题）
 * 4. 划词浮条 #cwbSelFloat 在 #askAiBtn.hidden=true 时隐藏「问 AI」按钮；挂载在 .cwb-read-scroll 内随正文滚动
 * 5. UI 精简验证（移除顶栏重复专注、阅读栏导读/能力标签、目录底栏、工作区底栏）
 * 6. 潜台词段落 textContent 无「弦外之音」字面污染
 * 7. 文言实虚词表出现条可点击并触发跨篇跳句定位
 * 8. 作文二稿解锁后 #cwbEssayTitle 可编辑且保留 v1Title 对照
 * 9. 短文本首屏阅读进度自动初始化为 100%
 */

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { defineNonEnumerable } = require('./dom-mock.cjs');

const rootDir = path.resolve(__dirname, '../..');

function createStyleProxy(owner) {
  const customProps = Object.create(null);
  const direct = Object.create(null);
  const setPropCalls = [];
  const target = {
    setProperty(name, value) {
      const valStr = value == null ? '' : String(value);
      setPropCalls.push({ name: String(name), value: valStr });
      if (String(name).startsWith('--')) customProps[name] = valStr;
      else direct[name] = valStr;
    },
    getPropertyValue(name) {
      if (String(name).startsWith('--')) return customProps[name] || '';
      return direct[name] || '';
    },
    removeProperty(name) {
      delete customProps[name];
      delete direct[name];
    },
    _calls: setPropCalls,
    _customProps: customProps
  };
  return new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop];
      if (typeof prop === 'string' && prop.startsWith('--')) return customProps[prop];
      return direct[prop] || '';
    },
    set(obj, prop, val) {
      if (typeof prop === 'string' && prop.startsWith('--')) {
        // Guard: code should use setProperty for --*, not bracket assignment
        customProps[prop] = String(val);
        return true;
      }
      direct[prop] = val;
      return true;
    }
  });
}

class MockNode {
  constructor(tagName) {
    this.tagName = String(tagName || 'DIV').toUpperCase();
    defineNonEnumerable(this, {
      children: [],
      parentNode: null,
      style: createStyleProxy(this),
      listeners: Object.create(null)
    });
    this.attributes = Object.create(null);
    this.className = '';
    this._textContent = '';
    this._value = '';
    this.hidden = false;
    this.disabled = false;
    this.readOnly = false;
    this.nodeType = 1;
    this.scrollTop = 0;
    this.scrollLeft = 0;
    this.scrollHeight = 400;
    this.clientHeight = 600;
    this.offsetWidth = 210;
    this.offsetTop = 24;
    this.offsetLeft = 16;
    this.offsetHeight = 32;
    this._rectWidth = null;
  }

  get id() { return this.attributes.id || ''; }
  set id(v) { this.attributes.id = String(v); }

  get textContent() {
    if (this.children.length > 0) return this.children.map(c => c.textContent).join('');
    return this._textContent;
  }
  set textContent(v) {
    this._textContent = v == null ? '' : String(v);
    this.children = [];
  }

  get value() {
    if (this._value !== '') return this._value;
    if (this.tagName === 'TEXTAREA') return this.textContent;
    return '';
  }
  set value(v) { this._value = v == null ? '' : String(v); }

  get classList() {
    const self = this;
    return {
      contains: (c) => self.className.split(/\s+/).filter(Boolean).includes(c),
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

  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k); }
  removeAttribute(k) { delete this.attributes[k]; }

  appendChild(child) {
    if (!child) return child;
    child.parentNode = this;
    this.children.push(child);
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
    if (!e.currentTarget) e.currentTarget = this;
    if (typeof e.preventDefault !== 'function') e.preventDefault = () => {};
    if (typeof e.stopPropagation !== 'function') e.stopPropagation = () => {};
    const list = (this.listeners[e.type] || []).slice();
    for (const h of list) h.call(this, e);
    return true;
  }
  click() {
    if (this.disabled) return;
    if (typeof this.onclick === 'function') this.onclick({ target: this, currentTarget: this, stopPropagation() {}, preventDefault() {} });
    this.dispatchEvent({ type: 'click', target: this, currentTarget: this });
  }
  focus() {
    if (this._doc) this._doc.activeElement = this;
  }
  blur() {}
  scrollIntoView() { this._scrolledIntoView = true; }
  getBoundingClientRect() {
    const w = this._rectWidth != null ? this._rectWidth : (parseFloat(this.style.width) || 440);
    return { width: w, height: 600, top: 0, left: 0, right: w, bottom: 600 };
  }
  querySelector(sel) {
    return queryFirst(this, sel);
  }
  querySelectorAll(sel) {
    const out = [];
    queryAll(this, sel, out);
    return out;
  }
}

function matchSimple(el, part) {
  if (!el || el.nodeType !== 1) return false;
  let rest = part.trim();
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
    const eqIdx = am.indexOf('=');
    if (eqIdx < 0) {
      if (!el.hasAttribute(am) && !el[am]) return false;
    } else {
      const k = am.slice(0, eqIdx).trim();
      const v = am.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      if (String(el.getAttribute(k)) !== v) return false;
    }
  }
  const idMatch = rest.match(/#([a-zA-Z0-9_-]+)/);
  if (idMatch && el.id !== idMatch[1]) return false;
  rest = rest.replace(/#[a-zA-Z0-9_-]+/g, '');
  const classes = rest.match(/\.[a-zA-Z0-9_-]+/g) || [];
  for (const c of classes) {
    if (!el.classList.contains(c.slice(1))) return false;
  }
  rest = rest.replace(/\.[a-zA-Z0-9_-]+/g, '').trim();
  if (rest && el.tagName !== rest.toUpperCase()) return false;
  return true;
}

function matchSelector(el, sel) {
  const groups = sel.split(',').map(s => s.trim()).filter(Boolean);
  return groups.some(g => {
    const parts = g.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return matchSimple(el, parts[0]);
    // Simple trailing match with ancestor chain
    if (!matchSimple(el, parts[parts.length - 1])) return false;
    let cur = el.parentNode;
    let idx = parts.length - 2;
    while (cur && idx >= 0) {
      if (matchSimple(cur, parts[idx])) idx--;
      cur = cur.parentNode;
    }
    return idx < 0;
  });
}

function queryAll(node, sel, out) {
  for (const c of (node.children || [])) {
    if (matchSelector(c, sel)) out.push(c);
    queryAll(c, sel, out);
  }
}

function queryFirst(node, sel) {
  for (const c of (node.children || [])) {
    if (matchSelector(c, sel)) return c;
    const hit = queryFirst(c, sel);
    if (hit) return hit;
  }
  return null;
}

function createHarness(sharedStorage) {
  const html = new MockNode('HTML');
  const body = new MockNode('BODY');
  const view = new MockNode('DIV');
  view.id = 'view';
  const topbarSlot = new MockNode('DIV');
  topbarSlot.id = 'topbarPageSlot';
  const askAiBtn = new MockNode('BUTTON');
  askAiBtn.id = 'askAiBtn';
  askAiBtn.hidden = true;
  body.appendChild(topbarSlot);
  body.appendChild(askAiBtn);
  body.appendChild(view);
  html.appendChild(body);

  const docListeners = Object.create(null);
  const winListeners = Object.create(null);

  const documentMock = {
    nodeType: 9,
    documentElement: html,
    body,
    activeElement: null,
    createElement(tag) {
      const el = new MockNode(tag);
      el._doc = documentMock;
      return el;
    },
    createTextNode(txt) {
      return { nodeType: 3, textContent: String(txt) };
    },
    getElementById(id) { return queryFirst(html, '#' + id); },
    querySelector(sel) { return queryFirst(html, sel); },
    querySelectorAll(sel) {
      const out = [];
      queryAll(html, sel, out);
      return out;
    },
    addEventListener(type, fn) {
      if (!docListeners[type]) docListeners[type] = [];
      docListeners[type].push(fn);
    },
    removeEventListener(type, fn) {
      if (!docListeners[type]) return;
      docListeners[type] = docListeners[type].filter(h => h !== fn);
    },
    dispatchEvent(evt) {
      for (const fn of (docListeners[evt.type] || []).slice()) fn(evt);
    },
    getSelection() { return { toString: () => '' }; }
  };

  const storageMap = sharedStorage || Object.create(null);
  const localStorageMock = {
    getItem: (k) => Object.prototype.hasOwnProperty.call(storageMap, k) ? storageMap[k] : null,
    setItem: (k, v) => { storageMap[k] = String(v); },
    removeItem: (k) => { delete storageMap[k]; },
    clear: () => { Object.keys(storageMap).forEach(k => delete storageMap[k]); }
  };

  const sandbox = {
    window: null,
    global: null,
    document: documentMock,
    localStorage: localStorageMock,
    sessionStorage: localStorageMock,
    console,
    Date,
    Math,
    JSON,
    Promise,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    parseInt,
    parseFloat,
    innerWidth: 1320,
    innerHeight: 880,
    getComputedStyle: () => ({ position: 'relative' }),
    addEventListener(type, fn) {
      if (!winListeners[type]) winListeners[type] = [];
      winListeners[type].push(fn);
    },
    removeEventListener(type, fn) {
      if (!winListeners[type]) return;
      winListeners[type] = winListeners[type].filter(h => h !== fn);
    },
    dispatchWindowEvent(evt) {
      for (const fn of (winListeners[evt.type] || []).slice()) fn(evt);
    }
  };
  sandbox.window = sandbox;
  sandbox.global = sandbox;

  const ctx = vm.createContext(sandbox);
  for (const rel of [
    'js/data/chineseWorkbenchData.js',
    'js/core/store.js',
    'js/core/chinese-evaluator.js',
    'js/ui/pages-chinese-workbench.js'
  ]) {
    vm.runInContext(fs.readFileSync(path.join(rootDir, rel), 'utf8'), ctx, { filename: rel });
  }
  ctx.Store.load();

  function mount() {
    const rendered = ctx.Pages.chineseWorkbench.render();
    view.replaceChildren(rendered);
    const tb = ctx.Pages.chineseWorkbench.topbar();
    topbarSlot.replaceChildren(tb);
    return rendered;
  }

  sandbox.App = {
    rerender: () => mount(),
    renderHeader: () => {}
  };

  return { ctx, html, body, view, topbarSlot, askAiBtn, documentMock, storageMap, mount, dispatchWindowEvent: sandbox.dispatchWindowEvent };
}

function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

(async function main() {
  let pass = 0;
  let fail = 0;
  const sharedStorage = Object.create(null);

  async function test(name, fn) {
    try {
      await fn();
      console.log('[PASS] ' + name);
      pass++;
    } catch (e) {
      console.error('[FAIL] ' + name + ': ' + (e && e.stack ? e.stack : e));
      fail++;
    }
  }

  const h1 = createHarness(sharedStorage);
  h1.mount();

  await test('T01: A−/A+ 字号调节调用 style.setProperty、原地更新 DOM、支持 14..22px 并持久化', async () => {
    const panelLeft = h1.view.querySelector('.cwb-panel-left');
    const titleBefore = h1.view.querySelector('.cwb-article-title');
    const incBtn = h1.view.querySelector('#cwbFontIncBtn');
    const decBtn = h1.view.querySelector('#cwbFontDecBtn');
    assert.ok(panelLeft && titleBefore && incBtn && decBtn);

    incBtn.click();
    assert.equal(panelLeft.style.getPropertyValue('--cwb-read-size'), '17px');
    assert.ok(panelLeft.style._calls.some(c => c.name === '--cwb-read-size' && c.value === '17px'), '必须使用 setProperty 更新 --cwb-read-size');
    assert.equal(h1.view.querySelector('.cwb-article-title'), titleBefore, '字号调节必须原地更新，不能销毁重建 DOM');

    for (let i = 0; i < 10; i++) incBtn.click();
    assert.equal(panelLeft.style.getPropertyValue('--cwb-read-size'), '22px');
    assert.equal(incBtn.getAttribute('aria-disabled'), 'true');

    for (let i = 0; i < 15; i++) decBtn.click();
    assert.equal(panelLeft.style.getPropertyValue('--cwb-read-size'), '14px');
    assert.equal(decBtn.getAttribute('aria-disabled'), 'true');

    const prefs = JSON.parse(sharedStorage['gk.cwb.prefs.v1']);
    assert.equal(prefs.readFontSize, 14);
  });

  await test('T02: 重建实例后能从 localStorage 恢复字号偏好（与 Store 隔离）', async () => {
    const h2 = createHarness(sharedStorage);
    h2.mount();
    const panelLeft = h2.view.querySelector('.cwb-panel-left');
    assert.equal(panelLeft.style.getPropertyValue('--cwb-read-size'), '14px');
    const decBtn = h2.view.querySelector('#cwbFontDecBtn');
    const incBtn = h2.view.querySelector('#cwbFontIncBtn');
    incBtn.click();
    incBtn.click();
    assert.equal(panelLeft.style.getPropertyValue('--cwb-read-size'), '16px');
  });

  await test('T03: 拖拽条使用 setProperty 更新 --cwb-work-w、管理 cwb-is-resizing 类、窄窗夹紧并持久化', async () => {
    const shell = h1.view.querySelector('.cwb-shell');
    const rail = h1.view.querySelector('.cwb-rail');
    const resizer = h1.view.querySelector('.cwb-resizer');
    assert.ok(shell && resizer);
    shell._rectWidth = 1320;
    rail.offsetWidth = 210;

    resizer.dispatchEvent({ type: 'mousedown', button: 0, clientX: 900, preventDefault() {} });
    assert.ok(h1.body.classList.contains('cwb-is-resizing'), '拖拽中 body 应带 cwb-is-resizing');
    h1.documentMock.dispatchEvent({ type: 'mousemove', clientX: 800 });
    h1.documentMock.dispatchEvent({ type: 'mouseup', clientX: 800 });
    assert.ok(!h1.body.classList.contains('cwb-is-resizing'), '释放后应移除 cwb-is-resizing');
    assert.equal(shell.style.getPropertyValue('--cwb-work-w'), '520px');
    assert.ok(shell.style._calls.some(c => c.name === '--cwb-work-w' && c.value === '520px'));

    const prefs = JSON.parse(sharedStorage['gk.cwb.prefs.v1']);
    assert.equal(prefs.workPaneWidth, 520);

    // Narrow container clamping at 1024px: 1024 - 220 (rail+10) - 10 (resizer) - 300 (minRead) = 494
    shell._rectWidth = 1024;
    h1.dispatchWindowEvent({ type: 'resize' });
    const clamped = parseInt(shell.style.getPropertyValue('--cwb-work-w'), 10);
    assert.ok(clamped <= 494 && clamped >= 320, '窄窗下应自动夹紧右栏宽度，避免横向溢出，实测=' + clamped);
  });

  await test('T04: UI 精简契约（无顶栏重复专注、无导读/能力标签按钮、无目录与工作区底栏）', async () => {
    assert.equal(h1.topbarSlot.querySelector('.cwb-focus-top-btn'), null, '顶栏不应再放重复的专注按钮');
    assert.equal(h1.view.querySelector('.cwb-rail-foot'), null, '篇目栏底部不应再有重复翻篇按钮');
    assert.equal(h1.view.querySelector('.cwb-work-footer'), null, '右栏底部不应再有冗余工作区底栏');
    const toolBtns = h1.view.querySelectorAll('.cwb-read-toolbar button').map(b => b.textContent);
    assert.ok(!toolBtns.includes('导读'), '阅读工具条不应保留单独导读按钮');
    assert.ok(!toolBtns.some(t => t.includes('能力标签')), '阅读工具条不应保留能力标签弹窗按钮');
    assert.ok(h1.view.querySelector('.cwb-callout-guide .cwb-guide-tags'), '能力标签应融入折叠导读内部');
  });

  await test('T05: 浮层与划词浮条挂载在 .cwb-read-scroll 内，且 askAiBtn 隐藏时不显示「问 AI」', async () => {
    const readScroll = h1.view.querySelector('.cwb-read-scroll');
    const selFloat = readScroll.querySelector('#cwbSelFloat');
    assert.ok(selFloat, '#cwbSelFloat 必须位于 .cwb-read-scroll 内以随正文滚动');
    h1.ctx.window.StudyAssist = { openAsk() {} };
    h1.askAiBtn.hidden = true;
    h1.mount();
    const btnsHidden = h1.view.querySelectorAll('#cwbSelFloat button').map(b => b.textContent);
    assert.ok(!btnsHidden.some(t => t.includes('问 AI')), '#askAiBtn 隐藏时不应显示无效的问 AI 按钮');

    h1.askAiBtn.hidden = false;
    h1.mount();
    const btnsShown = h1.view.querySelectorAll('#cwbSelFloat button').map(b => b.textContent);
    assert.ok(btnsShown.some(t => t.includes('问 AI')), '#askAiBtn 可用时应显示问 AI 按钮');
    h1.askAiBtn.hidden = true;
  });

  await test('T06: 短文本首屏阅读进度自动初始化为 100%', async () => {
    await wait(30);
    const pctText = h1.view.querySelector('#cwbReadPctText');
    assert.equal(pctText && pctText.textContent, '阅读进度 100%');
  });

  await test('T07: AI 诊断环形图 --cwb-pct 使用 setProperty 输出真实分值而非恒定 50%', async () => {
    const item = h1.ctx.ChineseWorkbenchData.getDeepReadingList()[0];
    const drafts = h1.ctx.Store.get().chineseWorkbench.drafts;
    drafts[item.id] = drafts[item.id] || {};
    drafts[item.id].v1 = '测试一稿作答内容，覆盖核心机理并尝试分析逻辑。';
    drafts[item.id].diag1 = {
      score: { earned: 5, total: 6, percentage: 83 },
      key_points: [],
      thinking_flaws: [],
      socratic_question: '为什么会有瓶颈？'
    };
    const diagBtn = h1.view.querySelectorAll('.cwb-step-node').find(n => (n.textContent || '').includes('AI诊断'));
    assert.ok(diagBtn);
    diagBtn.click();
    await wait(25);
    const rootAfter = h1.view.firstChild || h1.view.querySelector('.cwb-container');
    // Re-grab via Pages render if rerender wrapped inside #view or state updated
    const hDiag = createHarness(sharedStorage);
    hDiag.ctx.Store.get().chineseWorkbench.drafts[item.id] = drafts[item.id];
    hDiag.mount();
    const step2 = hDiag.view.querySelectorAll('.cwb-step-node')[1];
    step2.click();
    // Click triggers rerender which uses #view in browser; inspect direct render with state preserved in same harness via DOM rerender:
    const curView = hDiag.documentMock.getElementById('view');
    const ring = curView.querySelector('.cwb-diag-ring');
    assert.ok(ring, '切到 AI 诊断步骤后应渲染得分圆环');
    assert.equal(ring.style.getPropertyValue('--cwb-pct'), '83');
    assert.ok(ring.style._calls.some(c => c.name === '--cwb-pct' && c.value === '83'));
  });

  await test('T08: 文学潜台词段落 textContent 不含字面「弦外之音」污染', async () => {
    const subBtn = h1.topbarSlot.querySelectorAll('.cwb-section-btn').find(b => b.getAttribute('data-section') === 'literature_subtext');
    assert.ok(subBtn);
    subBtn.click();
    await wait(20);
    const quotes = h1.view.querySelectorAll('.cwb-subtext-quote');
    assert.ok(quotes.length > 0, '文学细读页应渲染潜台词引文节点');
    for (const q of quotes) {
      assert.ok(!q.textContent.includes('弦外之音'), '不应把“弦外之音”作为真实文本节点拼入原文段落');
    }
  });

  await test('T09: 文言实虚词表出现条可点击并触发跨篇跳句', async () => {
    const clsBtn = h1.topbarSlot.querySelectorAll('.cwb-section-btn').find(b => b.getAttribute('data-section') === 'classical_poetry');
    assert.ok(clsBtn);
    clsBtn.click();
    await wait(20);
    const vocabBtn = h1.view.querySelector('#cwbVocabDrawerBtn');
    assert.equal(vocabBtn.textContent, '词表');
    vocabBtn.click();
    const occBtns = h1.view.querySelectorAll('.cwb-occ-btn');
    assert.ok(occBtns.length > 0, '实虚词表应渲染可点击的出处跳转按钮');
    assert.equal(occBtns[0].tagName, 'BUTTON');
    occBtns[0].click();
    await wait(35);
    assert.equal(h1.view.querySelector('.cwb-vocab-drawer'), null, '点击出处跳转按钮后应自动收起词表');
  });

  await test('T10: 作文二稿解锁后 #cwbEssayTitle 可编辑且保留 v1Title 对照（含写作双模式切换）', async () => {
    const wrBtn = h1.topbarSlot.querySelectorAll('.cwb-section-btn').find(b => b.getAttribute('data-section') === 'writing');
    assert.ok(wrBtn, '顶栏应渲染 data-section="writing" 思辨写作按钮');
    wrBtn.click();
    await wait(20);
    const fullBtn = h1.view.querySelectorAll('.cwb-granularity-btn').find(b => b.getAttribute('data-granularity') === 'full');
    const skeletonBtn = h1.view.querySelectorAll('.cwb-granularity-btn').find(b => b.getAttribute('data-granularity') === 'skeleton');
    assert.ok(fullBtn && (fullBtn.textContent || '').includes('800 字考场全篇'), '应渲染 800 字考场全篇模式按钮');
    assert.ok(skeletonBtn && (skeletonBtn.textContent || '').includes('骨架与核心段微练'), '应渲染 骨架与核心段微练 模式按钮');

    skeletonBtn.click();
    await wait(15);
    assert.ok(h1.view.querySelector('.cwb-essay-shell.is-skeleton-granularity'), '切至骨架微练后应挂 is-skeleton-granularity 类');
    const fullBtnBack = h1.view.querySelectorAll('.cwb-granularity-btn').find(b => b.getAttribute('data-granularity') === 'full');
    fullBtnBack.click();
    await wait(15);

    const prompts = h1.ctx.ChineseWorkbenchData.getEssayPrompts();
    const draft = h1.ctx.Store.get().chineseWorkbench.drafts[prompts[0].id];
    draft.title = '一稿自拟题目';
    draft.v1Title = undefined;
    draft.v1 = '一稿正文内容'.repeat(20);
    draft.diag1 = { score: { earned: 46, total: 60, percentage: 77 }, key_points: [], thinking_flaws: [] };
    draft.showV2 = false;
    h1.mount();

    const stepDiag = h1.view.querySelectorAll('.cwb-step-node')[1];
    assert.equal(stepDiag.disabled, false, '有了一稿诊断后 S2 步骤应解锁');
    stepDiag.click();
    await wait(20);

    const lockedTitle = h1.view.querySelector('#cwbEssayTitle');
    assert.equal(lockedTitle.disabled, true, '一稿只读诊断页未开启二稿时标题锁定');

    const unlockBtn = h1.view.querySelector('.cwb-btn-start-v2');
    assert.ok(unlockBtn);
    unlockBtn.click();
    await wait(20);

    assert.equal(draft.v1Title, '一稿自拟题目', '开启二稿时应快照保存一稿标题 v1Title');
    const unlockedTitle = h1.view.querySelector('#cwbEssayTitle');
    assert.equal(unlockedTitle.disabled, false, '进入二稿后 #cwbEssayTitle 必须允许学生优化标题');
  });

  console.log('\nTotal: ' + (pass + fail) + ', Passed: ' + pass + ', Failed: ' + fail);
  process.exit(fail > 0 ? 1 : 0);
})();
