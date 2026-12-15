#!/usr/bin/env node
/**
 * tools/tests/fuzhou-scene.cjs
 *
 * 福州离线天文昼夜自动切换 + 6 景全窗口水彩画卷 + 正课护眼退隐与静止绿竹回归测试（纯 Node VM 零依赖）：
 *   1. FuzhouSun 四季（春分/夏至/秋分/冬至）日出日落精度与跨晨昏翻转（独立于宿主时区）；
 *   2. App.applyTheme() + 60s 巡检跨日出/日落自动切换主题与画卷、手动覆盖不反切、编辑态不打断；
 *   3. 6 大展示页 (full) vs 正课/语文训练台/专注态 (calm) 严格分治、11 幅画卷映射、6 景微动效与绿竹 DOM 契约、
 *      document.hidden 自动暂停、空闲预载与异步切图乱序防覆写；
 *   4. 设置页福州日出/日落展示、三态主题按钮、「页面场景画卷与微动效」总开关 (ui.sceneArtwork) 与 SCHEMA=4 无损导入导出。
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
  let activeEl = null;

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
      this.open = false;
      const self = this;
      this.dataset = new Proxy({}, {
        get(_, prop) { return self.getAttribute('data-' + String(prop).replace(/[A-Z]/g, m => '-' + m.toLowerCase())); },
        set(_, prop, val) { self.setAttribute('data-' + String(prop).replace(/[A-Z]/g, m => '-' + m.toLowerCase()), val); return true; }
      });
      // 遵循 docs/32 契约：树指针与 style 设为不可枚举，防止 Node assert/strict 失败时递归爆内存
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
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.children.indexOf(this);
      return idx >= 0 ? (this.parentNode.children[idx + 1] || null) : null;
    }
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
    get value() {
      if (this._value !== '') return this._value;
      if (Object.prototype.hasOwnProperty.call(this.attributes, 'value')) return this.attributes.value;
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
      if (k === 'class') this.className = String(v);
      if (k === 'hidden') this.hidden = true;
      if (k === 'disabled') this.disabled = true;
      if (k === 'checked') this.checked = true;
    }
    getAttribute(k) {
      if (k === 'class') return this.className;
      return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null;
    }
    hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k); }
    removeAttribute(k) {
      delete this.attributes[k];
      if (k === 'hidden') this.hidden = false;
      if (k === 'disabled') this.disabled = false;
    }
    appendChild(child) {
      if (!child) return child;
      if (child.nodeType === 11) {
        for (const c of child.children.slice()) this.appendChild(c);
        child.children = [];
        return child;
      }
      if (child.parentNode) child.parentNode.removeChild(child);
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    insertBefore(child, ref) {
      if (!child) return child;
      if (child.parentNode) child.parentNode.removeChild(child);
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
    remove() { if (this.parentNode) this.parentNode.removeChild(this); }
    contains(target) {
      let cur = target;
      while (cur) { if (cur === this) return true; cur = cur.parentNode; }
      return false;
    }
    addEventListener(type, fn) { (this.listeners[type] || (this.listeners[type] = [])).push(fn); }
    removeEventListener(type, fn) { if (this.listeners[type]) this.listeners[type] = this.listeners[type].filter(h => h !== fn); }
    dispatchEvent(evt) {
      const e = evt || {};
      if (!e.target) e.target = this;
      e.currentTarget = this;
      if (!e.preventDefault) e.preventDefault = () => { e.defaultPrevented = true; };
      if (!e.stopPropagation) e.stopPropagation = () => { e._stopped = true; };
      for (const fn of (this.listeners[e.type] || []).slice()) fn.call(this, e);
      if (!e._stopped && this.parentNode) this.parentNode.dispatchEvent(e);
      return !e.defaultPrevented;
    }
    click() {
      if (this.disabled) return;
      if (typeof this.onclick === 'function') {
        this.onclick({ target: this, currentTarget: this, preventDefault() {}, stopPropagation() {} });
      }
      this.dispatchEvent({ type: 'click', target: this });
    }
    focus() { activeEl = this; }
    blur() { if (activeEl === this) activeEl = null; }
    closest(sel) {
      let cur = this;
      while (cur && cur.nodeType === 1) { if (matchSimple(cur, sel)) return cur; cur = cur.parentNode; }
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
  const appEl = new DomNode('DIV');
  appEl.id = 'app';
  bodyEl.appendChild(appEl);

  const mk = (tag, id, cls) => {
    const n = new DomNode(tag);
    if (id) n.id = id;
    if (cls) n.className = cls;
    return n;
  };

  const sidebar = mk('ASIDE', 'sidebar', 'sidebar');
  const nav = mk('NAV', 'nav', 'nav');
  for (const [pg, lbl] of [['today', '今天'], ['courses', '课程库'], ['records', '学习记录'], ['chineseWorkbench', '语文训练'], ['settings', '设置']]) {
    const a = mk('A', '', 'nav-item');
    a.setAttribute('href', '#' + pg);
    a.setAttribute('data-page', pg);
    a.textContent = lbl;
    nav.appendChild(a);
  }
  sidebar.appendChild(nav);
  appEl.appendChild(sidebar);

  for (const id of ['brandVer', 'footVer', 'statusBadge', 'sideDayInfo', 'sideCountdown', 'storageAlert', 'footSave',
    'pageTitle', 'pageSub', 'topbarPageSlot', 'view', 'menuBtn', 'reloadBtn', 'themeBtn', 'toast']) {
    const el = mk(id === 'view' ? 'MAIN' : 'DIV', id);
    appEl.appendChild(el);
  }

  const docListeners = Object.create(null);
  let docHidden = false;
  const documentObj = {
    nodeType: 9,
    readyState: 'complete',
    documentElement: htmlEl,
    body: bodyEl,
    get hidden() { return docHidden; },
    set hidden(v) { docHidden = !!v; },
    get visibilityState() { return docHidden ? 'hidden' : 'visible'; },
    get activeElement() { return activeEl || bodyEl; },
    createElement: tag => new DomNode(tag),
    createElementNS: (_, tag) => new DomNode(tag),
    createDocumentFragment: () => { const f = new DomNode('#FRAG'); f.nodeType = 11; return f; },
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
      for (const fn of (docListeners[e.type] || []).slice()) fn.call(documentObj, e);
    }
  };

  return { htmlEl, bodyEl, appEl, documentObj };
}

function createRuntime(opts) {
  opts = opts || {};
  const { htmlEl, bodyEl, appEl, documentObj } = createDomEnv();
  const localMem = Object.create(null);
  const sessionMem = Object.create(null);
  let nowMs = Date.parse(opts.initialIso || '2027-06-21T10:00:00+08:00');
  let nextTimerId = 1;
  const timers = new Map();
  const loadedImages = [];

  class FakeDate extends Date {
    constructor(...args) { super(...(args.length ? args : [nowMs])); }
    static now() { return nowMs; }
  }

  class MockImage {
    constructor() {
      this._src = '';
      this.complete = false;
      this.onload = null;
      this.onerror = null;
      loadedImages.push(this);
    }
    get src() { return this._src; }
    set src(v) {
      this._src = String(v);
      if (opts.manualImages) return;
      this.complete = true;
      if (typeof this.onload === 'function') this.onload();
    }
    triggerLoad() {
      this.complete = true;
      if (typeof this.onload === 'function') this.onload();
    }
  }

  const fakeSetTimeout = (fn, ms) => {
    const id = nextTimerId++;
    timers.set(id, { fn, runAt: nowMs + Math.max(0, ms || 0), interval: null });
    return id;
  };
  const fakeClearTimeout = id => { timers.delete(id); };
  const fakeSetInterval = (fn, ms) => {
    const id = nextTimerId++;
    timers.set(id, { fn, runAt: nowMs + Math.max(1, ms || 1000), interval: Math.max(1, ms || 1000) });
    return id;
  };
  const fakeClearInterval = id => { timers.delete(id); };

  const advanceTime = ms => {
    const target = nowMs + ms;
    while (true) {
      let nextItem = null;
      let nextId = null;
      for (const [id, t] of timers.entries()) {
        if (t.runAt <= target && (!nextItem || t.runAt < nextItem.runAt)) {
          nextItem = t;
          nextId = id;
        }
      }
      if (!nextItem) break;
      nowMs = nextItem.runAt;
      if (nextItem.interval != null) nextItem.runAt += nextItem.interval;
      else timers.delete(nextId);
      nextItem.fn();
    }
    nowMs = target;
  };

  const sandbox = {
    console, Math, JSON, Promise, Map, Set, Object, Array, Number, String, Boolean, RegExp, Error,
    parseInt, parseFloat, isNaN, isFinite, URL, AbortController,
    Date: FakeDate,
    Image: MockImage,
    setTimeout: fakeSetTimeout,
    clearTimeout: fakeClearTimeout,
    setInterval: fakeSetInterval,
    clearInterval: fakeClearInterval,
    innerWidth: 1440,
    innerHeight: 900,
    document: documentObj,
    localStorage: {
      getItem: k => (k in localMem ? localMem[k] : null),
      setItem: (k, v) => { localMem[k] = String(v); },
      removeItem: k => { delete localMem[k]; }
    },
    sessionStorage: {
      getItem: k => (k in sessionMem ? sessionMem[k] : null),
      setItem: (k, v) => { sessionMem[k] = String(v); },
      removeItem: k => { delete sessionMem[k]; }
    },
    location: { protocol: 'http:', hostname: '127.0.0.1', origin: 'http://127.0.0.1:8899', hash: '' },
    history: {
      state: null,
      pushState(s, _, url) { this.state = s; sandbox.location.hash = url; },
      replaceState(s, _, url) { this.state = s; sandbox.location.hash = url; }
    },
    navigator: { userAgent: 'MockTest' },
    matchMedia: () => ({ matches: false, addEventListener: () => {} }),
    addEventListener: () => {},
    removeEventListener: () => {},
    scrollTo: () => {},
    fetch: async () => ({ ok: false, status: 503, text: async () => '{}', json: async () => ({ ok: false }) })
  };
  sandbox.window = sandbox;
  sandbox.global = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);

  const loadFiles = [
    'js/data/course.js', 'js/data/dailyPlans.js', 'js/data/knowledgeBase.js', 'js/data/sources.js',
    'js/core/store.js', 'js/core/fuzhou_sun.js', 'js/core/engine.js',
    'js/ui/dom.js',
    'js/ui/scene-backdrop.js',
    'js/ui/pages-settings.js',
    'js/ui/app.js'
  ];

  // 预注册极简页面桩与轻量 Subjects 桩，完整覆盖 6 展示页 + 全部护眼正课与语文工作台路由，零依赖重型题库加载（省内存、秒跑）
  sandbox.Subjects = {
    _active: 'english',
    active: () => sandbox.Subjects._active,
    select: sid => { if (sandbox.Subjects.registry[sid]) sandbox.Subjects._active = sid; },
    enabled: () => ['english', 'math', 'physics', 'chemistry', 'biology', 'chinese'],
    catalog: () => [],
    registry: {
      english: { name: '英语', enabled: true },
      math: { name: '数学', enabled: true },
      physics: { name: '物理', enabled: true },
      chemistry: { name: '化学', enabled: true },
      biology: { name: '生物', enabled: true },
      chinese: { name: '语文', enabled: true }
    }
  };
  sandbox.Pages = {};
  const stubPages = [
    'today', 'courses', 'records', 'mastery', 'extracurricular',
    'physicsStudy', 'subjectStudy', 'courseStudy', 'lesson', 'remediationStudy',
    'paperStudy', 'topicTest', 'physicsCheck', 'speechOutput',
    'chineseWorkbench', 'chinese-workbench'
  ];
  for (const p of stubPages) {
    sandbox.Pages[p] = {
      title: p,
      sub: p,
      render: () => sandbox.UI.h('div.stub-' + p, { text: p })
    };
  }
  sandbox.SubjectLearning = { get: () => null, all: () => [] };
  sandbox.StudyFlow = { plan: () => ({ items: [] }), done: () => false, state: () => ({ preferences: {} }) };
  sandbox.Lesson = { getLesson: () => null };
  sandbox.Remediation = { state: () => ({}), list: () => [], pending: () => false };
  sandbox.Papers = { get: () => null };
  sandbox.FocusMode = {
    _active: false,
    isActive: () => sandbox.FocusMode._active,
    onPageRendered: () => {},
    maybeShowLaunchGate: () => false,
    isWelcomeOpen: () => false
  };

  for (const rel of loadFiles) {
    const full = path.join(root, rel);
    vm.runInContext(fs.readFileSync(full, 'utf8'), sandbox, { filename: rel });
  }

  return {
    sandbox, doc: documentObj, htmlEl, bodyEl, appEl,
    loadedImages,
    advanceTime,
    setNowIso: iso => { nowMs = Date.parse(iso); }
  };
}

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

(async function main() {
  // 1. 福州离线天文日出/日落精度（春分/夏至/秋分/冬至 + 跨晨昏翻转）
  await test('1. FuzhouSun 离线 NOAA 算法四季精度与跨日出/日落昼夜判定（锁定 26.0745°N, 119.2965°E UTC+8）', () => {
    const ctx = {};
    ctx.window = ctx;
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/core/fuzhou_sun.js'), 'utf8'), ctx, { filename: 'js/core/fuzhou_sun.js' });
    const FS = ctx.FuzhouSun;
    assert.ok(FS && typeof FS.getTimes === 'function' && typeof FS.isNightNow === 'function');
    assert.equal(FS.LAT, 26.0745);
    assert.equal(FS.LON, 119.2965);
    assert.equal(FS.TZ_OFFSET_HOURS, 8);

    const seasons = [
      { label: '春分 2027-03-21', iso: '2027-03-21T12:00:00+08:00', sr: [360, 375], ss: [1085, 1102] }, // 06:00-06:15 / 18:05-18:22
      { label: '夏至 2027-06-21', iso: '2027-06-21T12:00:00+08:00', sr: [308, 320], ss: [1130, 1144] }, // 05:08-05:20 / 18:50-19:04
      { label: '秋分 2027-09-23', iso: '2027-09-23T12:00:00+08:00', sr: [345, 360], ss: [1072, 1086] }, // 05:45-06:00 / 17:52-18:06
      { label: '冬至 2027-12-22', iso: '2027-12-22T12:00:00+08:00', sr: [402, 414], ss: [1028, 1042] }  // 06:42-06:54 / 17:08-17:22
    ];
    const daylights = {};
    for (const s of seasons) {
      const t = FS.getTimes(new Date(s.iso));
      assert.ok(t.sunriseMinutes >= s.sr[0] && t.sunriseMinutes <= s.sr[1],
        `${s.label} 日出 ${t.sunriseStr} (${t.sunriseMinutes.toFixed(1)}m) 超出预期区间 ${s.sr}`);
      assert.ok(t.sunsetMinutes >= s.ss[0] && t.sunsetMinutes <= s.ss[1],
        `${s.label} 日落 ${t.sunsetStr} (${t.sunsetMinutes.toFixed(1)}m) 超出预期区间 ${s.ss}`);
      assert.match(t.sunriseStr, /^\d{2}:\d{2}$/);
      assert.match(t.sunsetStr, /^\d{2}:\d{2}$/);
      assert.equal(t.isNight, false, `${s.label} 正午应为白昼`);
      daylights[s.label] = t.daylightMinutes;

      // 跨日出前后 5 分钟与跨日落前后 5 分钟精确翻转
      assert.equal(FS.isNightNow(new Date(t.sunrise.getTime() - 5 * 60000)), true, `${s.label} 日出前 5 分应为夜色`);
      assert.equal(FS.isNightNow(new Date(t.sunrise.getTime() + 5 * 60000)), false, `${s.label} 日出后 5 分应为白昼`);
      assert.equal(FS.isNightNow(new Date(t.sunset.getTime() - 5 * 60000)), false, `${s.label} 日落前 5 分应为白昼`);
      assert.equal(FS.isNightNow(new Date(t.sunset.getTime() + 5 * 60000)), true, `${s.label} 日落后 5 分应为夜色`);
    }
    assert.ok(daylights['夏至 2027-06-21'] > daylights['春分 2027-03-21'] + 80, '夏至昼长应明显长于春分');
    assert.ok(daylights['春分 2027-03-21'] > daylights['冬至 2027-12-22'] + 80, '春分昼长应明显长于冬至');
  });

  // 2. 自动跟随福州昼夜切换 + 60s 静默巡检 + 手动覆盖 + 编辑态不打断
  await test('2. App.applyTheme 与 60s 巡检自动跨越福州日落/日出切换主题与画卷，且编辑态不打断重绘', async () => {
    const rt = createRuntime({ initialIso: '2027-06-21T18:50:00+08:00' }); // 夏至日落(~18:57)前 7 分钟
    await Promise.resolve();
    await Promise.resolve();
    const { sandbox, doc, htmlEl, bodyEl, advanceTime } = rt;

    assert.equal(sandbox.Store.get().settings.theme, 'auto');
    assert.equal(htmlEl.getAttribute('data-theme'), 'light', '夏至 18:50 福州尚未日落，应为浅色白昼');
    assert.equal(bodyEl.getAttribute('data-scene-mode'), 'full');
    assert.equal(bodyEl.getAttribute('data-scene-page'), 'today');
    assert.ok(sandbox.SceneBackdrop.state().url.includes('today-day.webp'), '白昼首页应加载 today-day.webp');

    // 前往设置页并聚焦输入框模拟正在编辑
    sandbox.App.go('settings');
    const nameInput = doc.getElementById('setStudentName');
    assert.ok(nameInput);
    nameInput.focus();
    let rerenderCount = 0;
    const origSettingsRender = sandbox.Pages.settings.render;
    sandbox.Pages.settings.render = function () { rerenderCount++; return origSettingsRender.apply(this, arguments); };

    // 推进 15 分钟越过夏至日落(~18:57 -> 19:05)，60s 巡检应自动切入暗夜且不打断输入框重绘
    advanceTime(15 * 60 * 1000);
    // 模拟时钟只推进定时器，背景图解码后还要等微任务提交新图层。
    await Promise.resolve();
    assert.equal(htmlEl.getAttribute('data-theme'), 'dark', '跨过福州日落后应静默切换为 dark');
    assert.ok(sandbox.SceneBackdrop.state().url.includes('settings-night.webp'), '夜色设置页应自动切换 settings-night.webp');
    assert.equal(rerenderCount, 0, '编辑输入框期间跨日落巡检不得整页重绘打断输入');
    sandbox.Pages.settings.render = origSettingsRender;

    // 手动点右上角 ◐ 覆盖为浅色后，巡检不得强切回深色
    doc.getElementById('themeBtn').click();
    assert.equal(sandbox.Store.get().settings.theme, 'light');
    assert.equal(htmlEl.getAttribute('data-theme'), 'light');
    advanceTime(2 * 60 * 1000);
    assert.equal(htmlEl.getAttribute('data-theme'), 'light', '手动覆盖为浅色后巡检必须尊重手动设置');

    // 再点一次 ◐：回到与当前夜色一致的 auto
    doc.getElementById('themeBtn').click();
    assert.equal(sandbox.Store.get().settings.theme, 'auto');
    assert.equal(htmlEl.getAttribute('data-theme'), 'dark');
  });

  // 3. 6 大展示页 (full) vs 正课/语文训练台/专注态 (calm) 分治 + DOM/SVG 契约 + 后台暂停 + 异步竞态
  await test('3. 6 景全窗口画卷与护眼区严格分治、11 幅画卷映射、#sceneBackdrop/#lessonBambooAccent 契约与异步防竞态', async () => {
    const rt = createRuntime({ initialIso: '2027-06-21T10:00:00+08:00', manualImages: true });
    await Promise.resolve();
    await Promise.resolve();
    const { sandbox, doc, htmlEl, bodyEl, loadedImages, advanceTime } = rt;

    const backdrop = doc.getElementById('sceneBackdrop');
    const bamboo = doc.getElementById('lessonBambooAccent');
    assert.ok(backdrop && backdrop.getAttribute('aria-hidden') === 'true', '必须挂载 #sceneBackdrop 且 aria-hidden=true');
    assert.ok(bamboo && bamboo.getAttribute('aria-hidden') === 'true', '必须挂载 #lessonBambooAccent 且 aria-hidden=true');
    assert.ok(bamboo.querySelector('.lesson-bamboo-svg'), '绿竹角饰必须包含 .lesson-bamboo-svg');
    assert.equal(bodyEl.firstChild, backdrop, '#sceneBackdrop 应位于 body 最前（#app 之前）');
    assert.ok(backdrop.querySelector('.scene-layer-a') && backdrop.querySelector('.scene-layer-b') && backdrop.querySelector('.scene-wash'));

    // 校验 7 景微动效节点完整齐备（含第 7 景语文训练文房书斋）
    assert.ok(backdrop.querySelector('.scene-fx[data-fx="today"] .scene-today-glow'));
    assert.ok(backdrop.querySelector('.scene-fx[data-fx="today"] .scene-bamboo-shadow'));
    assert.ok(backdrop.querySelector('.scene-fx[data-fx="courses"] .scene-courses-beam'));
    assert.ok(backdrop.querySelector('.scene-fx[data-fx="records"] .scene-records-beam'));
    assert.ok(backdrop.querySelector('.scene-fx[data-fx="mastery"] .scene-zodiac-ring'));
    assert.ok(backdrop.querySelectorAll('.scene-fx[data-fx="mastery"] .scene-star-twinkle').length >= 5);
    assert.ok(backdrop.querySelector('.scene-fx[data-fx="extracurricular"] .scene-lighthouse-beam'));
    assert.ok(backdrop.querySelector('.scene-fx[data-fx="extracurricular"] .scene-mist-drift'));
    assert.ok(backdrop.querySelector('.scene-fx[data-fx="chinese"] .scene-chinese-glow'));
    assert.ok(backdrop.querySelector('.scene-fx[data-fx="chinese"] .scene-chinese-incense'));
    assert.ok(backdrop.querySelector('.scene-fx[data-fx="settings"] .scene-gears-cluster .scene-gear-lg'));
    assert.ok(backdrop.querySelector('.scene-fx[data-fx="settings"] .scene-gears-cluster .scene-gear-sm'));
    assert.ok(backdrop.querySelector('.scene-fx[data-fx="settings"] .scene-gears-cluster .scene-gear-ring'));

    // 切主题时可能已开始加载目标图，后续导航会复用该请求。按路径完成对应的解码。
    async function finishScene(file) {
      const pending = loadedImages.find(img => !img.complete && img.src.includes('assets/scenes/' + file));
      if (pending) pending.triggerLoad();
      await Promise.resolve();
    }

    // 在白昼遍历前验证，避免命中已解码缓存而跳过异步加载。
    // 异步切图乱序竞态：切 courses (慢图 A) 后立即切 records (快图 B)，慢图 A 后到不得覆写 records!
    sandbox.App.go('courses');
    const slowImgCourses = loadedImages[loadedImages.length - 1];
    sandbox.App.go('records');
    const fastImgRecords = loadedImages[loadedImages.length - 1];
    assert.notEqual(slowImgCourses, fastImgRecords);
    fastImgRecords.triggerLoad();
    await Promise.resolve();
    assert.ok(sandbox.SceneBackdrop.state().url.includes('records-day.webp'));
    slowImgCourses.triggerLoad();
    await Promise.resolve();
    assert.ok(sandbox.SceneBackdrop.state().url.includes('records-day.webp'), '过期慢图不得覆写当前页面画卷');

    // 白昼验证全部 7 大全画卷界面（含语文训练台）
    const expectedDay = {
      today: { scene: 'today', file: 'today-day.webp' },
      courses: { scene: 'courses', file: 'courses-day.webp' },
      records: { scene: 'records', file: 'records-day.webp' },
      mastery: { scene: 'mastery', file: 'starmap-night.webp' },
      extracurricular: { scene: 'extracurricular', file: 'extracurricular-day.webp' },
      chineseWorkbench: { scene: 'chinese', file: 'chinese-day.webp' },
      settings: { scene: 'settings', file: 'settings-day.webp' }
    };
    for (const [pg, exp] of Object.entries(expectedDay)) {
      sandbox.App.go(pg);
      await finishScene(exp.file);
      assert.equal(bodyEl.getAttribute('data-page'), pg);
      assert.equal(bodyEl.getAttribute('data-scene-mode'), 'full', `${pg} 应为 full 模式`);
      assert.equal(bodyEl.getAttribute('data-scene-page'), exp.scene);
      assert.ok(sandbox.SceneBackdrop.state().url.includes('assets/scenes/' + exp.file), `${pg} 白昼应加载 ${exp.file}`);
      const activeFx = backdrop.querySelectorAll('.scene-fx.is-active');
      assert.equal(activeFx.length, 1);
      assert.equal(activeFx[0].getAttribute('data-fx'), exp.scene);
    }

    // 夜色验证全部 7 大全画卷界面（mastery 仍为 starmap-night.webp）
    sandbox.Store.get().settings.theme = 'dark';
    sandbox.App.applyTheme();
    const expectedNight = {
      today: 'today-night.webp',
      courses: 'courses-night.webp',
      records: 'records-night.webp',
      mastery: 'starmap-night.webp',
      extracurricular: 'extracurricular-night.webp',
      chineseWorkbench: 'chinese-night.webp',
      settings: 'settings-night.webp'
    };
    for (const [pg, file] of Object.entries(expectedNight)) {
      sandbox.App.go(pg);
      await finishScene(file);
      assert.ok(sandbox.SceneBackdrop.state().url.includes('assets/scenes/' + file), `${pg} 夜色应加载 ${file}`);
    }

    // 语文训练路由别名同样映射至第 7 景 chinese
    sandbox.App.go('chinese-workbench');
    assert.equal(bodyEl.getAttribute('data-scene-mode'), 'full');
    assert.equal(bodyEl.getAttribute('data-scene-page'), 'chinese');

    // 所有正课、做题、补习与试卷一律退回 calm 纯净护眼模式
    const calmRoutes = [
      'physicsStudy', 'subjectStudy', 'courseStudy', 'lesson',
      'remediationStudy', 'paperStudy', 'topicTest'
    ];
    for (const pg of calmRoutes) {
      sandbox.App.go(pg);
      assert.equal(bodyEl.getAttribute('data-page'), pg);
      assert.equal(bodyEl.getAttribute('data-scene-mode'), 'calm', `${pg} 必须进入 calm 纯净护眼模式`);
      assert.equal(bodyEl.getAttribute('data-scene-page'), '');
      assert.equal(backdrop.querySelectorAll('.scene-fx.is-active').length, 0, `${pg} 不得激活任何全屏微动效`);
    }

    // 专注模式期间强制 calm
    sandbox.FocusMode._active = true;
    sandbox.App.go('today');
    assert.equal(bodyEl.getAttribute('data-scene-mode'), 'calm', '专注态下任何页面强制 calm');
    sandbox.FocusMode._active = false;
    sandbox.App.go('today');
    assert.equal(bodyEl.getAttribute('data-scene-mode'), 'full');

    // 页面切后台时挂 body.scene-paused 暂停动效，切回前台自动恢复
    doc.hidden = true;
    doc.dispatchEvent({ type: 'visibilitychange' });
    assert.equal(bodyEl.classList.contains('scene-paused'), true);
    doc.hidden = false;
    doc.dispatchEvent({ type: 'visibilitychange' });
    assert.equal(bodyEl.classList.contains('scene-paused'), false);

    // 开屏后空闲预载（用全新运行时验证未访问画卷会被后台预载，已解码画卷不重复拉取）
    const rtPre = createRuntime({ initialIso: '2027-11-27T10:00:00+08:00' });
    await Promise.resolve();
    await Promise.resolve();
    const beforePreload = rtPre.loadedImages.length;
    rtPre.sandbox.SceneBackdrop.schedulePreload();
    rtPre.advanceTime(1300);
    assert.ok(rtPre.loadedImages.length > beforePreload, 'schedulePreload 应在空闲后预载当前昼夜其余画卷');
    assert.equal(htmlEl.getAttribute('data-scene-art'), 'true');
  });

  // 4. 设置页福州日出/日落展示 + 三态主题 + ui.sceneArtwork 总开关 + SCHEMA=4 无损导入导出
  await test('4. 设置页展示福州日出/日落、三态主题与页面场景画卷总开关，关闭即退纯纸面且不升 SCHEMA=4', async () => {
    const rt = createRuntime({ initialIso: '2027-11-27T10:00:00+08:00' });
    await Promise.resolve();
    await Promise.resolve();
    const { sandbox, doc, htmlEl } = rt;

    sandbox.App.go('settings');
    const sec = doc.getElementById('set-sec-appearance');
    assert.ok(sec);
    const sun = sandbox.FuzhouSun.getTimes();
    assert.ok(sec.textContent.includes('今日福州日出 ' + sun.sunriseStr) && sec.textContent.includes('日落 ' + sun.sunsetStr),
      '设置页外观区必须展示福州今日真实日出/日落时刻');

    const btns = sec.querySelectorAll('button.nav-seg-btn[data-theme-opt]');
    const labels = btns.map(b => b.textContent);
    assert.deepEqual(labels, ['自动（福州昼夜）', '始终浅色', '始终深色']);

    // 切「始终深色」立即生效
    btns[2].click();
    assert.equal(sandbox.Store.get().settings.theme, 'dark');
    assert.equal(htmlEl.getAttribute('data-theme'), 'dark');

    // 画卷通透度三档（清透 / 均衡 / 护眼，默认 balanced）
    const clarityBtns = sec.querySelectorAll('button.nav-seg-btn[data-scene-clarity-opt]');
    assert.deepEqual(clarityBtns.map(b => b.textContent), ['清透', '均衡', '护眼']);
    assert.equal(htmlEl.getAttribute('data-scene-clarity'), 'balanced', '默认通透度应为 balanced');
    assert.equal(sandbox.SceneBackdrop.state().clarity, 'balanced');
    assert.equal(clarityBtns[1].getAttribute('aria-pressed'), 'true');

    // 切「清透」与「护眼」均实时同步 html[data-scene-clarity] 与 SceneBackdrop.state().clarity
    clarityBtns[0].click();
    assert.equal(sandbox.Store.get().ui.sceneClarity, 'clear');
    assert.equal(htmlEl.getAttribute('data-scene-clarity'), 'clear');
    assert.equal(sandbox.SceneBackdrop.state().clarity, 'clear');
    assert.equal(clarityBtns[0].getAttribute('aria-pressed'), 'true');
    assert.equal(clarityBtns[1].getAttribute('aria-pressed'), 'false');

    clarityBtns[2].click();
    assert.equal(sandbox.Store.get().ui.sceneClarity, 'calm');
    assert.equal(htmlEl.getAttribute('data-scene-clarity'), 'calm');
    assert.equal(sandbox.SceneBackdrop.state().clarity, 'calm');

    // 关闭「页面场景画卷与微动效」总开关：通透度按钮联动禁用，重开后恢复
    const artSwitch = doc.getElementById('setSceneArtworkSwitch');
    assert.ok(artSwitch && artSwitch.checked === true, '页面场景画卷开关默认应开启');
    artSwitch.checked = false;
    artSwitch.dispatchEvent({ type: 'change', target: artSwitch });
    assert.equal(sandbox.Store.get().ui.sceneArtwork, false);
    assert.equal(htmlEl.getAttribute('data-scene-art'), 'false', '关闭开关后 html[data-scene-art] 必须立即为 false');
    assert.equal(doc.getElementById('sceneBackdrop').querySelectorAll('.scene-fx.is-active').length, 0, '关闭后全部微动效必须停止激活');
    assert.ok(clarityBtns.every(b => b.disabled === true), '关闭画卷总开关后应联动禁用通透度按钮');
    assert.equal(doc.getElementById('setSceneClarityRow').classList.contains('is-disabled'), true);

    // SCHEMA=4 不变且导出/导入保留 ui.sceneArtwork 与 ui.sceneClarity
    assert.equal(sandbox.Store.get().schema, 4, '严禁擅自升级 SCHEMA');
    const exported = sandbox.Store.exportJSON();
    artSwitch.checked = true;
    artSwitch.dispatchEvent({ type: 'change', target: artSwitch });
    assert.equal(htmlEl.getAttribute('data-scene-art'), 'true');
    assert.ok(clarityBtns.every(b => b.disabled === false), '重新开启画卷总开关后通透度按钮应恢复可用');
    clarityBtns[0].click();
    assert.equal(sandbox.Store.get().ui.sceneClarity, 'clear');
    assert.equal(sandbox.Store.importJSON(exported, 'replace'), true);
    assert.equal(sandbox.Store.get().ui.sceneArtwork, false, '备份替换导入后应完整恢复 ui.sceneArtwork');
    assert.equal(sandbox.Store.get().ui.sceneClarity, 'calm', '备份替换导入后应完整恢复 ui.sceneClarity');
  });

  // 5. 侧栏浮岛清透、三档通透度令牌、主区留白与零 transition: all 静态契约
  await test('5. scene-backdrop.css 侧栏宽屏清透浮岛、三档通透度、悬停微凝与零 transition: all 契约', () => {
    const css = fs.readFileSync(path.join(root, 'css/scene-backdrop.css'), 'utf8');
    const cssNoComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!/transition\s*:\s*all\b/i.test(cssNoComments), '禁止使用 transition: all');
    assert.ok(css.includes('html[data-scene-clarity="clear"]'), '必须包含 clear 通透档位令牌');
    assert.ok(css.includes('html[data-scene-clarity="calm"]'), '必须包含 calm 护眼档位令牌');
    assert.ok(css.includes('--glass-island:'), '必须定义侧栏浮岛变量 --glass-island');
    assert.ok(css.includes('--glass-surface-hover:'), '必须定义悬停微凝变量 --glass-surface-hover');
    assert.ok(/body\[data-scene-mode="full"\]\s+\.sidebar\s*\{[^}]*background:\s*transparent/s.test(css),
      '宽屏全画卷模式下 .sidebar 容器本身必须透明让出中间空白');
    assert.ok(/body\[data-scene-mode="full"\]\s+\.sidebar\s+\.nav\s*\{[^}]*flex:\s*0\s+0\s+auto/s.test(css),
      '全画卷模式下 .sidebar .nav 必须收缩为上部浮岛而非撑满中间空间');
    assert.ok(/body\[data-scene-mode="full"\]\s+\.sidebar\s+\.sidebar-foot\s*\{[^}]*margin-top:\s*auto/s.test(css),
      '全画卷模式下 .sidebar-foot 必须沉底，留出中间完整背景透视窗');
    assert.ok(css.includes('.cwb-panel-left') && css.includes('.cwb-panel-right') && css.includes('.cwb-rail'),
      '必须包含语文训练台三栏通透护眼玻璃样式');
    assert.ok(fs.existsSync(path.join(root, 'assets/scenes/chinese-day.webp')), '必须存在语文训练白昼画卷 chinese-day.webp');
    assert.ok(fs.existsSync(path.join(root, 'assets/scenes/chinese-night.webp')), '必须存在语文训练暗夜画卷 chinese-night.webp');
  });

  console.log('\n==================================================');
  const failed = results.filter(r => !r.passed);
  console.log(`[fuzhou-scene] ${results.length - failed.length}/${results.length} 通过`);
  if (failed.length) process.exit(1);
})();
