/**
 * cwb-ui-challenger-stress.cjs
 *
 * EMPIRICAL ADVERSARIAL STRESS-TEST & VERIFICATION HARNESS
 * Target: Chinese Workbench UI Components (Category Switching, Compact Selector, Status Reactivity)
 * Role: critic, specialist (Empirical Challenger 1)
 */

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');
const htmlSource = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// ============================================================================
// 1. Cycle-Safe Minimal In-Memory DOM for Pure Node Environment
// ============================================================================

class DOMNode {
  constructor(nodeType) {
    this.nodeType = nodeType;
    this.parentNode = null;
    this.children = [];
  }
  appendChild(child) {
    if (!child) return child;
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx >= 0) {
      this.children.splice(idx, 1);
      child.parentNode = null;
    }
    return child;
  }
  replaceChildren(...newChildren) {
    while (this.children.length > 0) {
      this.removeChild(this.children[0]);
    }
    for (const c of newChildren) {
      if (c) this.appendChild(c);
    }
  }
}

class DOMTextNode extends DOMNode {
  constructor(text) {
    super(3);
    this._text = String(text != null ? text : '');
  }
  get textContent() { return this._text; }
  set textContent(v) { this._text = String(v != null ? v : ''); }
}

class DOMElement extends DOMNode {
  constructor(tagName, doc) {
    super(1);
    this.tagName = tagName.toUpperCase();
    this.ownerDocument = doc;
    this.attributes = Object.create(null);
    this.style = {};
    this.listeners = Object.create(null);
    this._value = '';
    this._disabled = false;
    this._hidden = false;
  }

  get id() { return this.getAttribute('id') || ''; }
  set id(v) { this.setAttribute('id', v); }

  get className() { return this.getAttribute('class') || ''; }
  set className(v) { this.setAttribute('class', v); }

  get classList() {
    const self = this;
    return {
      contains(cls) {
        return (self.className || '').split(/\s+/).filter(Boolean).includes(cls);
      },
      add(cls) {
        const set = new Set((self.className || '').split(/\s+/).filter(Boolean));
        set.add(cls);
        self.className = Array.from(set).join(' ');
      },
      remove(cls) {
        const set = new Set((self.className || '').split(/\s+/).filter(Boolean));
        set.delete(cls);
        self.className = Array.from(set).join(' ');
      },
      toggle(cls, force) {
        const has = this.contains(cls);
        const shouldHave = force !== undefined ? !!force : !has;
        if (shouldHave) this.add(cls);
        else this.remove(cls);
        return shouldHave;
      }
    };
  }

  get value() { return this._value; }
  set value(v) { this._value = String(v != null ? v : ''); }

  get disabled() { return this._disabled; }
  set disabled(v) { this._disabled = !!v; }

  get hidden() { return this._hidden; }
  set hidden(v) { this._hidden = !!v; }

  setAttribute(k, v) {
    this.attributes[k] = String(v != null ? v : '');
    if (k === 'id' && this.ownerDocument) this.ownerDocument._registerId(this, v);
    if (k === 'value') this._value = String(v);
    if (k === 'disabled') this._disabled = true;
    if (k === 'hidden') this._hidden = true;
  }
  getAttribute(k) {
    return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null;
  }
  hasAttribute(k) {
    return Object.prototype.hasOwnProperty.call(this.attributes, k);
  }
  removeAttribute(k) {
    delete this.attributes[k];
    if (k === 'disabled') this._disabled = false;
    if (k === 'hidden') this._hidden = false;
  }

  addEventListener(type, fn) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(fn);
  }
  removeEventListener(type, fn) {
    if (!this.listeners[type]) return;
    this.listeners[type] = this.listeners[type].filter(f => f !== fn);
  }
  dispatchEvent(event) {
    event.target = this;
    event.currentTarget = this;
    const fns = this.listeners[event.type] || [];
    for (const fn of fns) fn.call(this, event);
    if (typeof this['on' + event.type] === 'function') {
      this['on' + event.type].call(this, event);
    }
    return !event.defaultPrevented;
  }

  click() {
    if (this._disabled || this.hasAttribute('disabled')) return false;
    const event = {
      type: 'click',
      target: this,
      currentTarget: this,
      defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; }
    };
    return this.dispatchEvent(event);
  }

  get textContent() {
    let text = '';
    for (const child of this.children) {
      if (child.nodeType === 3) text += child.textContent;
      else if (child.nodeType === 1) text += child.textContent;
    }
    return text;
  }
  set textContent(v) {
    this.replaceChildren(new DOMTextNode(v));
  }

  querySelector(sel) {
    const list = this.querySelectorAll(sel);
    return list.length ? list[0] : null;
  }

  querySelectorAll(sel) {
    const parts = sel.trim().split(/\s+/);
    if (parts.length === 1) {
      const results = [];
      collectMatches(this, parts[0], results, false);
      return results;
    }
    let currentPool = [this];
    for (const p of parts) {
      const nextPool = [];
      for (const el of currentPool) {
        collectMatches(el, p, nextPool, false);
      }
      currentPool = nextPool;
    }
    return currentPool;
  }
}

function matchesSingle(el, sel) {
  if (!el || el.nodeType !== 1) return false;
  if (sel.startsWith('.')) {
    const classes = sel.slice(1).split('.');
    return classes.every(c => el.classList.contains(c));
  }
  if (sel.startsWith('#')) return el.id === sel.slice(1);
  if (sel.startsWith('[') && sel.endsWith(']')) {
    const inner = sel.slice(1, -1);
    const eqIdx = inner.indexOf('=');
    if (eqIdx >= 0) {
      const k = inner.slice(0, eqIdx).trim();
      let v = inner.slice(eqIdx + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      return el.getAttribute(k) === v;
    }
    return el.hasAttribute(inner.trim());
  }
  if (sel.includes('.') || sel.includes('#') || sel.includes('[')) {
    const tagMatch = sel.match(/^([a-zA-Z0-9]+)/);
    if (tagMatch) {
      if (el.tagName.toLowerCase() !== tagMatch[1].toLowerCase()) return false;
      const rest = sel.slice(tagMatch[1].length);
      return matchesSingle(el, rest);
    }
  }
  return el.tagName.toLowerCase() === sel.toLowerCase();
}

function collectMatches(root, sel, results, includeSelf = true) {
  if (includeSelf && matchesSingle(root, sel)) {
    results.push(root);
  }
  for (const child of root.children) {
    if (child.nodeType === 1) {
      collectMatches(child, sel, results, true);
    }
  }
}

class DOMDocument extends DOMNode {
  constructor() {
    super(9);
    this.ownerDocument = this;
    this.idMap = new Map();
    this.documentElement = new DOMElement('HTML', this);
    this.body = new DOMElement('BODY', this);
    this.documentElement.appendChild(this.body);
    this.appendChild(this.documentElement);
  }
  _registerId(el, id) {
    if (id) this.idMap.set(id, el);
  }
  createElement(tag) { return new DOMElement(tag, this); }
  createTextNode(text) { return new DOMTextNode(text); }
  getElementById(id) { return this.idMap.get(id) || null; }
  querySelector(sel) { return this.documentElement.querySelector(sel); }
  querySelectorAll(sel) { return this.documentElement.querySelectorAll(sel); }
}

const VOID_ELEMENTS = new Set([
  'AREA', 'BASE', 'BR', 'COL', 'EMBED', 'HR', 'IMG', 'INPUT',
  'LINK', 'META', 'PARAM', 'SOURCE', 'TRACK', 'WBR'
]);

function parseHTML(htmlStr) {
  const doc = new DOMDocument();
  let current = doc.body;
  const stack = [current];

  const tokenRegex = /<!--[\s\S]*?-->|<(\/)?([a-zA-Z0-9-]+)((?:\s+[a-zA-Z0-9_:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/)?>|([^<]+)/g;
  let match;
  while ((match = tokenRegex.exec(htmlStr)) !== null) {
    if (match[0].startsWith('<!--')) continue;
    const isClosing = !!match[1];
    const tagName = match[2];
    const rawAttrs = match[3];
    const isSelfClosing = !!match[4];
    const textContent = match[5];

    if (textContent) {
      current.appendChild(doc.createTextNode(textContent));
    } else if (isClosing) {
      if (stack.length > 1) {
        const top = stack[stack.length - 1];
        if (top.tagName.toLowerCase() === tagName.toLowerCase()) {
          stack.pop();
          current = stack[stack.length - 1];
        }
      }
    } else if (tagName) {
      const el = doc.createElement(tagName);
      if (rawAttrs) {
        const attrRegex = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
        let attrMatch;
        while ((attrMatch = attrRegex.exec(rawAttrs)) !== null) {
          const k = attrMatch[1];
          const v = attrMatch[2] !== undefined ? attrMatch[2] : (attrMatch[3] !== undefined ? attrMatch[3] : (attrMatch[4] !== undefined ? attrMatch[4] : ''));
          el.setAttribute(k, v);
        }
      }
      current.appendChild(el);
      const isVoid = VOID_ELEMENTS.has(tagName.toUpperCase()) || isSelfClosing;
      if (!isVoid) {
        stack.push(el);
        current = el;
      }
    }
  }
  return doc;
}

// ============================================================================
// 2. Application Runtime Sandbox Setup
// ============================================================================

async function createTestRuntime(options = {}) {
  const doc = parseHTML(htmlSource);
  const mem = options.mem || {};
  const toasts = [];
  const eventListeners = {};

  const sandbox = {
    document: doc,
    console: console,
    Date: Date,
    Math: Math,
    JSON: JSON,
    Promise: Promise,
    setTimeout: (fn, ms) => setTimeout(fn, ms || 0),
    clearTimeout: (id) => clearTimeout(id),
    setInterval: () => 1,
    clearInterval: () => {},
    scrollTo: () => {},
    toasts: toasts,
    localStorage: {
      getItem: (k) => mem[k] || null,
      setItem: (k, v) => { mem[k] = String(v); },
      removeItem: (k) => delete mem[k]
    },
    location: {
      hash: options.startHash || '#today',
      protocol: 'http:',
      hostname: '127.0.0.1',
      reload: () => {}
    },
    history: {
      state: null,
      pushState: (st, _, url) => {
        sandbox.history.state = st;
        if (url) sandbox.location.hash = url;
      },
      replaceState: (st, _, url) => {
        sandbox.history.state = st;
        if (url) sandbox.location.hash = url;
      }
    },
    addEventListener: (type, fn) => {
      if (!eventListeners[type]) eventListeners[type] = [];
      eventListeners[type].push(fn);
    },
    removeEventListener: (type, fn) => {
      if (!eventListeners[type]) return;
      eventListeners[type] = eventListeners[type].filter(f => f !== fn);
    },
    emit: (type, ev = {}) => {
      ev.type = type;
      (eventListeners[type] || []).forEach(fn => fn(ev));
    },
    AI: {
      init: () => Promise.resolve(),
      state: () => ({ available: true, status: { mode: 'online', configured: true } }),
      generate: options.generate || null
    },
    UI: {
      h(selector, attrs, children) {
        attrs = attrs || {};
        const parts = selector.split('.');
        const tagName = parts.shift() || 'div';
        const el = doc.createElement(tagName);
        if (parts.length) el.className = parts.join(' ');
        Object.keys(attrs).forEach(k => {
          if (k === 'text') el.textContent = attrs[k];
          else if (k === 'html') el.innerHTML = attrs[k];
          else if (k.startsWith('on') && typeof attrs[k] === 'function') el.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
          else if (k === 'hidden') el.hidden = !!attrs[k];
          else el.setAttribute(k, attrs[k]);
        });
        (children || []).forEach(c => {
          if (c == null) return;
          if (typeof c === 'string' || typeof c === 'number') el.appendChild(doc.createTextNode(c));
          else el.appendChild(c);
        });
        return el;
      },
      clear(el) {
        if (el) el.replaceChildren();
      },
      append(el, child) {
        if (el && child) el.appendChild(child);
      },
      card(title, sub, body) {
        const c = doc.createElement('div');
        c.className = 'card';
        if (title) {
          const h = doc.createElement('h3');
          h.textContent = title;
          c.appendChild(h);
        }
        if (sub) {
          const s = doc.createElement('div');
          s.className = 'sub';
          s.textContent = sub;
          c.appendChild(s);
        }
        if (body) c.appendChild(body);
        return c;
      },
      closeModal() {},
      toast(msg) { toasts.push(msg); }
    }
  };

  sandbox.Pages = {
    today: { title: () => '今日', sub: () => '', render: () => doc.createElement('div') },
    courses: { title: () => '课程库', sub: () => '', render: () => doc.createElement('div') },
    records: { title: () => '学习记录', sub: () => '', render: () => doc.createElement('div') }
  };

  sandbox.window = sandbox;
  sandbox.global = sandbox;
  const ctx = vm.createContext(sandbox);

  const prereqScripts = [
    'js/data/course.js',
    'js/data/dailyPlans.js',
    'js/data/knowledgeBase.js',
    'js/data/questionBank.js',
    'js/data/sources.js',
    'js/core/store.js',
    'js/core/engine.js',
    'js/data/courseContent.js',
    'js/data/physics.js',
    'js/data/math.js',
    'js/data/chemistry.js',
    'js/data/biology.js',
    'js/core/course_content.js',
    'js/core/lesson.js',
    'js/core/subjects.js',
    'js/data/chineseWorkbenchData.js',
    'js/core/chinese-evaluator.js',
    'js/ui/pages-chinese-workbench.js',
    'js/ui/app.js'
  ];

  for (const s of prereqScripts) {
    const fullPath = path.join(root, s);
    if (fs.existsSync(fullPath)) {
      vm.runInContext(fs.readFileSync(fullPath, 'utf8'), ctx, { filename: s });
    }
  }

  await new Promise(r => setTimeout(r, 30));
  return { ctx, doc, toasts, sandbox };
}

// ============================================================================
// 3. Test Runner & Assertion Harness
// ============================================================================

const suiteResults = [];

async function test(title, fn) {
  try {
    await fn();
    suiteResults.push({ title, passed: true });
    console.log(`[PASS] ${title}`);
  } catch (err) {
    suiteResults.push({ title, passed: false, error: err.stack || String(err) });
    console.error(`[FAIL] ${title}\n       ${err.message}`);
  }
}

// ============================================================================
// 4. Test Execution
// ============================================================================

(async function runStressTests() {
  console.log('========================================================================');
  console.log('   EMPIRICAL ADVERSARIAL CHALLENGER STRESS HARNESS: CWB UI COMPONENTS   ');
  console.log('========================================================================\n');

  // --------------------------------------------------------------------------
  // SUITE 1: Category Tab State Switching & Data Filter Integrity
  // --------------------------------------------------------------------------
  console.log('--- SUITE 1: Category Tab State Switching & Data Filter Integrity ---');

  const cwbData = require(path.join(root, 'js/data/chineseWorkbenchData.js'));

  await test('TEST 1.1: cwbData.getSlices(catKey) returns exact subsets across all 7 canonical keys', () => {
    const all = cwbData.getSlices('all');
    assert.equal(all.length, 9, 'All slices count must be exactly 9');

    const expected = {
      modern_info: ['slice-info-2024', 'slice-info-2023'],
      modern_literature: ['slice-literature-2024'],
      classical: ['slice-classical-2024'],
      poetry: ['slice-poetry-2024'],
      language_use: ['slice-language-2024'],
      writing: ['slice-writing-2024', 'slice-writing-2025', 'slice-writing-fuzhou-2024']
    };

    for (const [catKey, expectedIds] of Object.entries(expected)) {
      const slices = cwbData.getSlices(catKey);
      const actualIds = slices.map(s => s.id);
      assert.deepEqual(actualIds, expectedIds, `Category "${catKey}" slice IDs mismatch`);
      assert.equal(slices.length, expectedIds.length, `Category "${catKey}" count mismatch`);
    }
  });

  await test('TEST 1.2: Disjoint partition verification (Zero overlap across 6 categories, exact union = 9)', () => {
    const cats = ['modern_info', 'modern_literature', 'classical', 'poetry', 'language_use', 'writing'];
    const seenIds = new Set();
    let totalCount = 0;

    for (const cat of cats) {
      const slices = cwbData.getSlices(cat);
      totalCount += slices.length;
      for (const s of slices) {
        assert.ok(!seenIds.has(s.id), `Slice "${s.id}" appeared in multiple categories (collision)`);
        seenIds.add(s.id);
      }
    }

    assert.equal(totalCount, 9, 'Sum of slices across 6 categories must be exactly 9');
    assert.equal(seenIds.size, 9, 'Union of slices across 6 categories must have exactly 9 unique IDs');
  });

  await test('TEST 1.3: String collision challenge: Roman numeral substring collision in Chinese labels vs canonical keys', () => {
    // Demonstrating the exact substring collision hazard:
    // "现代文阅读 II".indexOf("现代文阅读 I") is 0 because "II" contains "I"!
    const collisionResults = cwbData.getSlices('现代文阅读 I');
    // Substring search with Roman numeral 'I' collides with 'II' (3 slices returned instead of 2)
    assert.equal(collisionResults.length, 3, 'Substring search with Roman numeral "I" falsely matches "II"');
    assert.ok(collisionResults.some(s => s.id === 'slice-literature-2024'), 'Collision includes literature slice');

    // Canonical key 'modern_info' eliminates this collision completely:
    const safeResults = cwbData.getSlices('modern_info');
    assert.equal(safeResults.length, 2, 'Canonical key "modern_info" returns strictly 2 slices');
    assert.ok(!safeResults.some(s => s.id === 'slice-literature-2024'), 'Zero collision with literature slice');

    const litResults = cwbData.getSlices('modern_literature');
    assert.equal(litResults.length, 1, 'Canonical key "modern_literature" returns strictly 1 slice');
    assert.equal(litResults[0].id, 'slice-literature-2024');
  });

  await test('TEST 1.4: UI Category Tab buttons rendered with accurate counts and active state', async () => {
    const { ctx, doc } = await createTestRuntime();
    ctx.App.go('chineseWorkbench');

    const tabContainer = doc.getElementById('cwbCategoryTabs');
    assert.ok(tabContainer, 'cwbCategoryTabs container exists in DOM');

    const tabs = tabContainer.querySelectorAll('.cwb-category-tab');
    assert.equal(tabs.length, 7, 'Must render 7 category tab buttons (all + 6 categories)');

    const expectedLabels = [
      '全部 (9)',
      '现代文 I (2)',
      '现代文 II (1)',
      '文言文 (1)',
      '古代诗歌 (1)',
      '语言文字运用 (1)',
      '高考作文 (3)'
    ];

    tabs.forEach((tab, i) => {
      assert.equal(tab.textContent.trim(), expectedLabels[i], `Tab ${i} label and count mismatch`);
    });

    // Default active tab should be 'all'
    assert.ok(tabs[0].classList.contains('active'), 'Default active tab is "all"');
    assert.equal(tabs[0].getAttribute('data-category'), 'all');
  });

  await test('TEST 1.5: UI auto-selection of first slice when switching categories across all 6 categories', async () => {
    const { ctx, doc } = await createTestRuntime();
    ctx.App.go('chineseWorkbench');

    const tabContainer = doc.getElementById('cwbCategoryTabs');
    const getTab = (catKey) => {
      const tc = doc.getElementById('cwbCategoryTabs');
      const tabs = tc ? tc.querySelectorAll('.cwb-category-tab') : [];
      return tabs.find(t => t.getAttribute('data-category') === catKey);
    };

    // 1. Switch to 'modern_literature': must auto-select 'slice-literature-2024'
    getTab('modern_literature').click();
    assert.ok(getTab('modern_literature').classList.contains('active'), 'modern_literature tab is active');
    let trigger = doc.getElementById('cwbSelectorTrigger');
    assert.ok(trigger.textContent.includes('放牛记'), 'Auto-selected first slice of modern_literature: 放牛记');
    assert.equal(ctx.Store.get().chineseWorkbench.activeSliceId, 'slice-literature-2024', 'Store activeSliceId synced');

    // 2. Switch to 'writing': must auto-select 'slice-writing-2024'
    getTab('writing').click();
    assert.ok(getTab('writing').classList.contains('active'), 'writing tab is active');
    trigger = doc.getElementById('cwbSelectorTrigger');
    assert.ok(trigger.textContent.includes('答案与疑问'), 'Auto-selected first slice of writing: 答案与疑问');
    assert.equal(ctx.Store.get().chineseWorkbench.activeSliceId, 'slice-writing-2024', 'Store activeSliceId synced to writing-2024');

    // 3. Select 2nd writing slice ('slice-writing-2025')
    const triggerBtn = doc.getElementById('cwbSelectorTrigger');
    triggerBtn.click(); // open selector
    const listItems = doc.querySelectorAll('.cwb-slice-item');
    const writing2025Btn = listItems.find(it => it.getAttribute('title').includes('2025年全国新课标I卷'));
    assert.ok(writing2025Btn, 'slice-writing-2025 button found');
    writing2025Btn.click();
    assert.equal(ctx.Store.get().chineseWorkbench.activeSliceId, 'slice-writing-2025', 'Active slice changed to writing-2025');

    // 4. Switch category to 'all': active slice MUST REMAIN 'slice-writing-2025' because 'all' contains it!
    getTab('all').click();
    assert.ok(getTab('all').classList.contains('active'), 'all tab is active');
    assert.equal(ctx.Store.get().chineseWorkbench.activeSliceId, 'slice-writing-2025', 'Selection preserved when switching to containing category');

    // 5. Switch category to 'classical': must auto-select 'slice-classical-2024'
    getTab('classical').click();
    assert.ok(getTab('classical').classList.contains('active'), 'classical tab is active');
    trigger = doc.getElementById('cwbSelectorTrigger');
    assert.ok(trigger.textContent.includes('李陵事迹'), 'Auto-selected first slice of classical');
    assert.equal(ctx.Store.get().chineseWorkbench.activeSliceId, 'slice-classical-2024', 'Store activeSliceId synced');

    // 6. Switch category to 'poetry': must auto-select 'slice-poetry-2024'
    getTab('poetry').click();
    assert.ok(getTab('poetry').classList.contains('active'), 'poetry tab is active');
    trigger = doc.getElementById('cwbSelectorTrigger');
    assert.ok(trigger.textContent.includes('宿千岁庵听泉'), 'Auto-selected first slice of poetry');
    assert.equal(ctx.Store.get().chineseWorkbench.activeSliceId, 'slice-poetry-2024', 'Store activeSliceId synced');

    // 7. Switch category to 'language_use': must auto-select 'slice-language-2024'
    getTab('language_use').click();
    assert.ok(getTab('language_use').classList.contains('active'), 'language_use tab is active');
    trigger = doc.getElementById('cwbSelectorTrigger');
    assert.ok(trigger.textContent.includes('睡眠负债'), 'Auto-selected first slice of language_use');
    assert.equal(ctx.Store.get().chineseWorkbench.activeSliceId, 'slice-language-2024', 'Store activeSliceId synced');

    // 8. Switch category to 'modern_info': must auto-select 'slice-info-2024'
    getTab('modern_info').click();
    assert.ok(getTab('modern_info').classList.contains('active'), 'modern_info tab is active');
    trigger = doc.getElementById('cwbSelectorTrigger');
    assert.ok(trigger.textContent.includes('论持久战'), 'Auto-selected first slice of modern_info');
    assert.equal(ctx.Store.get().chineseWorkbench.activeSliceId, 'slice-info-2024', 'Store activeSliceId synced');
  });

  // --------------------------------------------------------------------------
  // SUITE 2: Compact Selector Dropdown & Multi-Filter Stress
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 2: Compact Selector Dropdown & Multi-Filter Stress ---');

  await test('TEST 2.1: Open/close toggles via trigger, arrow icon, and close button', async () => {
    const { ctx, doc } = await createTestRuntime();
    ctx.App.go('chineseWorkbench');

    let trigger = doc.getElementById('cwbSelectorTrigger');
    let panel = doc.getElementById('cwbSelectorPanel');
    assert.ok(panel.classList.contains('cwb-panel-hidden'), 'Panel starts closed');
    assert.ok(trigger.querySelector('.cwb-trigger-arrow').textContent.includes('▾'), 'Arrow points down initially');

    // Click trigger to open
    trigger.click();
    panel = doc.getElementById('cwbSelectorPanel');
    trigger = doc.getElementById('cwbSelectorTrigger');
    assert.ok(panel.classList.contains('open'), 'Panel has open class');
    assert.ok(!panel.classList.contains('cwb-panel-hidden'), 'Panel is not hidden');
    assert.ok(trigger.querySelector('.cwb-trigger-arrow').textContent.includes('▴'), 'Arrow points up when open');

    // Click trigger to close
    trigger.click();
    panel = doc.getElementById('cwbSelectorPanel');
    trigger = doc.getElementById('cwbSelectorTrigger');
    assert.ok(panel.classList.contains('cwb-panel-hidden'), 'Panel closes on second trigger click');
    assert.ok(trigger.querySelector('.cwb-trigger-arrow').textContent.includes('▾'), 'Arrow points down when closed');

    // Click trigger to open, then click close button
    trigger.click();
    panel = doc.getElementById('cwbSelectorPanel');
    const closeBtn = panel.querySelector('.cwb-btn-close-panel');
    assert.ok(closeBtn, 'Close button exists in panel footer');
    closeBtn.click();
    panel = doc.getElementById('cwbSelectorPanel');
    assert.ok(panel.classList.contains('cwb-panel-hidden'), 'Panel closed via close button');
  });

  await test('TEST 2.2: Year filtering chips reactive visibility control', async () => {
    const { ctx, doc } = await createTestRuntime();
    ctx.App.go('chineseWorkbench');

    const trigger = doc.getElementById('cwbSelectorTrigger');
    trigger.click(); // open panel

    const getYearChip = (yearKey) => {
      const chips = doc.querySelectorAll('.cwb-panel-filter-bar .cwb-chip');
      const yearMap = { 'all': '全部年份', '2025': '2025年', '2024': '2024年', '2023': '2023年' };
      return chips.find(c => c.textContent.trim() === yearMap[yearKey]);
    };

    const getVisibleSlices = () => {
      return doc.querySelectorAll('.cwb-slice-item').filter(el => !el.classList.contains('cwb-slice-hidden') && !el.hidden);
    };

    // Filter by 2025: exactly 1 slice
    const chip2025 = getYearChip('2025');
    assert.ok(chip2025, '2025 chip found');
    chip2025.click();
    let visible = getVisibleSlices();
    assert.equal(visible.length, 1, 'Only 1 slice for year 2025');
    assert.ok(visible[0].getAttribute('title').includes('2025'), 'Visible slice is 2025');

    // Filter by 2023: exactly 1 slice
    const chip2023 = getYearChip('2023');
    chip2023.click();
    visible = getVisibleSlices();
    assert.equal(visible.length, 1, 'Only 1 slice for year 2023');
    assert.ok(visible[0].getAttribute('title').includes('2023'), 'Visible slice is 2023');

    // Filter by 2024: exactly 7 slices
    const chip2024 = getYearChip('2024');
    chip2024.click();
    visible = getVisibleSlices();
    assert.equal(visible.length, 7, '7 slices for year 2024');

    // Reset to all years
    const chipAll = getYearChip('all');
    chipAll.click();
    visible = getVisibleSlices();
    assert.equal(visible.length, 9, 'All 9 slices visible when year is all');
  });

  await test('TEST 2.3: Paper filtering chips reactive visibility control', async () => {
    const { ctx, doc } = await createTestRuntime();
    ctx.App.go('chineseWorkbench');

    const trigger = doc.getElementById('cwbSelectorTrigger');
    trigger.click();

    const getPaperChip = (paperKey) => {
      const chips = doc.querySelectorAll('.cwb-panel-filter-bar .cwb-chip');
      const paperMap = { 'all': '全部卷别', '新课标': '全国新课标卷', '质检': '福建质检' };
      return chips.find(c => c.textContent.trim() === paperMap[paperKey]);
    };

    const getVisibleSlices = () => {
      return doc.querySelectorAll('.cwb-slice-item').filter(el => !el.classList.contains('cwb-slice-hidden') && !el.hidden);
    };

    // Filter by '质检': exactly 1 slice (Fuzhou quality check)
    const chipZhijian = getPaperChip('质检');
    assert.ok(chipZhijian, '质检 chip found');
    chipZhijian.click();
    let visible = getVisibleSlices();
    assert.equal(visible.length, 1, 'Only 1 slice for 福建质检');
    assert.ok(visible[0].getAttribute('title').includes('福建省福州市高三质量检测'), 'Visible slice is Fuzhou');

    // Filter by '新课标': exactly 8 slices
    const chipXkb = getPaperChip('新课标');
    chipXkb.click();
    visible = getVisibleSlices();
    assert.equal(visible.length, 8, '8 slices for 全国新课标卷');

    // Reset to all papers
    const chipAll = getPaperChip('all');
    chipAll.click();
    visible = getVisibleSlices();
    assert.equal(visible.length, 9, 'All 9 slices visible when paper is all');
  });

  await test('TEST 2.4: Multi-filter combined edge cases (Category + Year + Paper)', async () => {
    const { ctx, doc } = await createTestRuntime();
    ctx.App.go('chineseWorkbench');

    // Set Category = writing
    const writingTab = doc.querySelectorAll('.cwb-category-tab').find(t => t.getAttribute('data-category') === 'writing');
    writingTab.click();

    const trigger = doc.getElementById('cwbSelectorTrigger');
    trigger.click();

    const getChip = (label) => doc.querySelectorAll('.cwb-panel-filter-bar .cwb-chip').find(c => c.textContent.trim() === label);
    const getVisibleSlices = () => doc.querySelectorAll('.cwb-slice-item').filter(el => !el.classList.contains('cwb-slice-hidden') && !el.hidden);

    // Combination 1: writing + 2024 + 质检 -> 1 slice (slice-writing-fuzhou-2024)
    getChip('2024年').click();
    getChip('福建质检').click();
    let visible = getVisibleSlices();
    assert.equal(visible.length, 1, 'writing + 2024 + 福建质检 yields exactly 1 slice');
    assert.equal(visible[0].getAttribute('title').includes('福州'), true);

    // Combination 2: writing + 2024 + 新课标 -> 1 slice (slice-writing-2024)
    getChip('全国新课标卷').click();
    visible = getVisibleSlices();
    assert.equal(visible.length, 1, 'writing + 2024 + 新课标 yields exactly 1 slice');
    assert.equal(visible[0].getAttribute('title').includes('2024年全国新课标I卷'), true);

    // Combination 3: writing + 2025 + 质检 -> 0 slices (Empty set edge case)
    getChip('2025年').click();
    getChip('福建质检').click();
    visible = getVisibleSlices();
    assert.equal(visible.length, 0, 'writing + 2025 + 福建质检 yields 0 slices');
    // Ensure DOM did not crash or corrupt
    assert.equal(doc.querySelectorAll('.cwb-tab-btn').length, 9, 'All 9 buttons still present in DOM');

    // Combination 4: modern_info + 2023 + 新课标 -> 1 slice (slice-info-2023)
    const infoTab = doc.querySelectorAll('.cwb-category-tab').find(t => t.getAttribute('data-category') === 'modern_info');
    infoTab.click();
    getChip('2023年').click();
    getChip('全国新课标卷').click();
    visible = getVisibleSlices();
    assert.equal(visible.length, 1, 'modern_info + 2023 + 新课标 yields exactly 1 slice');
    assert.equal(visible[0].getAttribute('title').includes('2023年全国新课标I卷'), true);
  });

  await test('TEST 2.5: Selecting slice from dropdown closes panel and updates active slice', async () => {
    const { ctx, doc } = await createTestRuntime();
    ctx.App.go('chineseWorkbench');

    const trigger = doc.getElementById('cwbSelectorTrigger');
    trigger.click(); // open
    assert.ok(doc.getElementById('cwbSelectorPanel').classList.contains('open'));

    const items = doc.querySelectorAll('.cwb-slice-item');
    const classicalItem = items.find(it => it.getAttribute('title').includes('李陵事迹'));
    assert.ok(classicalItem, 'Classical item found');

    classicalItem.click(); // select

    // Panel should now be closed
    const panel = doc.getElementById('cwbSelectorPanel');
    assert.ok(panel.classList.contains('cwb-panel-hidden'), 'Panel automatically closed on selection');
    assert.equal(ctx.Store.get().chineseWorkbench.activeSliceId, 'slice-classical-2024', 'Active slice updated');
  });

  await test('TEST 2.6: Header collapse/folding toggle mechanism and compact selector availability', async () => {
    const { ctx, doc } = await createTestRuntime();
    ctx.App.go('chineseWorkbench');

    let header = doc.querySelector('.cwb-header');
    assert.ok(!header.classList.contains('cwb-header-collapsed'), 'Header starts expanded (~82px)');
    assert.ok(doc.getElementById('cwbCategoryTabs'), 'Category tabs rendered in expanded header');

    let toggleBtn = doc.getElementById('cwbHeaderToggle');
    assert.ok(toggleBtn.textContent.includes('收起顶栏 ▲'), 'Toggle button shows collapse prompt');

    // Click collapse
    toggleBtn.click();
    header = doc.querySelector('.cwb-header');
    assert.ok(header.classList.contains('cwb-header-collapsed'), 'Header has .cwb-header-collapsed class');

    const collapsedBar = doc.querySelector('.cwb-collapsed-bar');
    assert.ok(collapsedBar, 'Compact collapsed bar (~38px) is rendered');
    assert.ok(collapsedBar.querySelector('.cwb-collapsed-title'), 'Breadcrumb title rendered');
    assert.ok(collapsedBar.querySelector('.cwb-status-tag'), 'Status tag rendered in collapsed bar');

    // Selector trigger must remain accessible in collapsed mode
    const collapsedTrigger = collapsedBar.querySelector('#cwbSelectorTrigger');
    assert.ok(collapsedTrigger, 'Compact selector trigger present in collapsed bar');

    // Expand header back
    toggleBtn = doc.getElementById('cwbHeaderToggle');
    assert.ok(toggleBtn.textContent.includes('展开顶栏 ▼'), 'Toggle button shows expand prompt');
    toggleBtn.click();

    header = doc.querySelector('.cwb-header');
    assert.ok(!header.classList.contains('cwb-header-collapsed'), 'Header expanded back');
    assert.ok(doc.getElementById('cwbCategoryTabs'), 'Category tabs restored');
  });

  // --------------------------------------------------------------------------
  // SUITE 3: Slice Accessibility & Practice Status Tag Reactivity
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 3: Slice Accessibility & Practice Status Tag Reactivity ---');

  await test('TEST 3.1: Strict DOM accessibility invariant: exactly 9 .cwb-tab-btn buttons present across all states', async () => {
    const { ctx, doc } = await createTestRuntime();
    ctx.App.go('chineseWorkbench');

    // Check in default state
    let tabBtns = doc.querySelectorAll('.cwb-tab-btn');
    assert.equal(tabBtns.length, 9, 'Exactly 9 .cwb-tab-btn buttons in DOM initially');

    // Check after category filtering
    const litTab = doc.querySelectorAll('.cwb-category-tab').find(t => t.getAttribute('data-category') === 'modern_literature');
    litTab.click();
    tabBtns = doc.querySelectorAll('.cwb-tab-btn');
    assert.equal(tabBtns.length, 9, 'Still exactly 9 .cwb-tab-btn buttons in DOM when category is filtered');

    // Check in collapsed header mode
    doc.getElementById('cwbHeaderToggle').click();
    tabBtns = doc.querySelectorAll('.cwb-tab-btn');
    assert.equal(tabBtns.length, 9, 'Still exactly 9 .cwb-tab-btn buttons in DOM in collapsed header mode');
  });

  await test('TEST 3.2: Status badge transitions across 5 lifecycle states on active slice and selector item', async () => {
    const { ctx, doc } = await createTestRuntime();
    ctx.App.go('chineseWorkbench');

    const sliceId = 'slice-info-2024';

    // State 1: 未练 (unattempted)
    let trigger = doc.getElementById('cwbSelectorTrigger');
    let triggerTag = trigger.querySelector('.cwb-status-tag');
    assert.equal(triggerTag.textContent.trim(), '未练', 'State 1 label is 未练');
    assert.ok(triggerTag.classList.contains('cwb-status-unattempted'), 'State 1 class is cwb-status-unattempted');

    // State 2: 有草稿 · {len}字 (drafting)
    const store = ctx.Store;
    const wb = store.get().chineseWorkbench;
    wb.drafts[sliceId] = { title: '', v1: '这是学生的作答草稿内容。', v2: '', showV2: false };
    ctx.App.rerender();

    trigger = doc.getElementById('cwbSelectorTrigger');
    triggerTag = trigger.querySelector('.cwb-status-tag');
    assert.equal(triggerTag.textContent.trim(), '有草稿 · 12字', 'State 2 label is 有草稿 · 12字');
    assert.ok(triggerTag.classList.contains('cwb-status-drafting'), 'State 2 class is cwb-status-drafting');

    // State 3: 一稿已评 · {score}分 (evaluated_v1)
    wb.drafts[sliceId].diag1 = { score: { earned: 8, total: 10 } };
    ctx.App.rerender();

    trigger = doc.getElementById('cwbSelectorTrigger');
    triggerTag = trigger.querySelector('.cwb-status-tag');
    assert.equal(triggerTag.textContent.trim(), '一稿已评 · 8分', 'State 3 label is 一稿已评 · 8分');
    assert.ok(triggerTag.classList.contains('cwb-status-v1-done'), 'State 3 class is cwb-status-v1-done');

    // State 4: 二稿草稿中 (draft_v2)
    wb.drafts[sliceId].showV2 = true;
    wb.drafts[sliceId].v2 = '这是二稿升格草稿。';
    ctx.App.rerender();

    trigger = doc.getElementById('cwbSelectorTrigger');
    triggerTag = trigger.querySelector('.cwb-status-tag');
    assert.equal(triggerTag.textContent.trim(), '二稿草稿中', 'State 4 label is 二稿草稿中');
    assert.ok(triggerTag.classList.contains('cwb-status-v2-draft'), 'State 4 class is cwb-status-v2-draft');

    // State 5: 二稿已评 · {score}分 (evaluated_v2)
    wb.drafts[sliceId].diag2 = { score: { earned: 10, total: 10 } };
    ctx.App.rerender();

    trigger = doc.getElementById('cwbSelectorTrigger');
    triggerTag = trigger.querySelector('.cwb-status-tag');
    assert.equal(triggerTag.textContent.trim(), '二稿已评 · 10分', 'State 5 label is 二稿已评 · 10分');
    assert.ok(triggerTag.classList.contains('cwb-status-v2-done'), 'State 5 class is cwb-status-v2-done');

    // Check selector list item badge matches
    trigger.click(); // open
    const itemBtn = doc.querySelectorAll('.cwb-slice-item').find(it => it.getAttribute('title').includes('论持久战'));
    const itemTag = itemBtn.querySelector('.cwb-status-tag');
    assert.equal(itemTag.textContent.trim(), '二稿已评 · 10分', 'List item tag matches State 5');
    assert.ok(itemTag.classList.contains('cwb-status-v2-done'), 'List item class matches State 5');
  });

  await test('TEST 3.3: Slice draft isolation: draft on Slice A does NOT alter status badge of Slice B', async () => {
    const { ctx, doc } = await createTestRuntime();
    ctx.App.go('chineseWorkbench');

    const store = ctx.Store;
    const wb = store.get().chineseWorkbench;

    // Mutate slice-info-2024
    wb.drafts['slice-info-2024'] = {
      title: '',
      v1: '作答一',
      v2: '作答二',
      showV2: true,
      diag1: { score: { earned: 7, total: 10 } },
      diag2: { score: { earned: 9, total: 10 } }
    };

    // Switch to slice-literature-2024
    const litTab = doc.querySelectorAll('.cwb-category-tab').find(t => t.getAttribute('data-category') === 'modern_literature');
    litTab.click();

    const trigger = doc.getElementById('cwbSelectorTrigger');
    const triggerTag = trigger.querySelector('.cwb-status-tag');
    assert.equal(triggerTag.textContent.trim(), '未练', 'Slice B status remains 未练');
    assert.ok(triggerTag.classList.contains('cwb-status-unattempted'), 'Slice B class is unattempted');

    // Open selector list to inspect both
    trigger.click();
    const items = doc.querySelectorAll('.cwb-slice-item');
    const itemA = items.find(it => it.getAttribute('title').includes('论持久战'));
    const itemB = items.find(it => it.getAttribute('title').includes('放牛记'));

    assert.equal(itemA.querySelector('.cwb-status-tag').textContent.trim(), '二稿已评 · 9分', 'Slice A retains 二稿已评 · 9分');
    assert.equal(itemB.querySelector('.cwb-status-tag').textContent.trim(), '未练', 'Slice B retains 未练');
  });

  // --------------------------------------------------------------------------
  // SUITE 4: Milestone Ledger Inspection in PROJECT.md
  // --------------------------------------------------------------------------
  console.log('\n--- SUITE 4: Milestone Ledger Inspection in PROJECT.md ---');

  await test('TEST 4: PROJECT.md milestone statuses for M1, M2, M3, M4, M5, E2E-M1 are DONE', () => {
    const projectPath = path.join(root, 'docs/teamwork/orchestrator_1/PROJECT.md');
    const content = fs.readFileSync(projectPath, 'utf8');

    const expectedMilestones = ['M1', 'M2', 'M3', 'M4', 'E2E-M1', 'M5'];
    for (const m of expectedMilestones) {
      const regex = new RegExp(`\\|\\s*${m}\\s*\\|[^|]+\\|[^|]+\\|[^|]+\\|[^|]+\\|\\s*(DONE)\\s*\\|`);
      const match = content.match(regex);
      assert.ok(match, `Milestone ${m} must have status DONE in PROJECT.md`);
    }
  });

  // --------------------------------------------------------------------------
  // Summary & Exit Code
  // --------------------------------------------------------------------------
  const total = suiteResults.length;
  const passed = suiteResults.filter(r => r.passed).length;
  const failed = suiteResults.filter(r => !r.passed);

  console.log('\n========================================================================');
  console.log(`   STRESS HARNESS EXECUTION SUMMARY: ${passed}/${total} ASSERTIONS PASSED`);
  console.log('========================================================================');

  if (failed.length > 0) {
    console.error(`\nFAILED ASSERTIONS (${failed.length}):`);
    failed.forEach(f => console.error(` - ${f.title}\n   ${f.error}`));
    process.exitCode = 1;
  } else {
    console.log('\nALL ' + passed + ' EMPIRICAL ADVERSARIAL CHALLENGES PASSED WITH ZERO ERRORS.\n');
    process.exitCode = 0;
  }
})();
