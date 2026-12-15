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
    this.focused = false;
    this.scrolledIntoView = false;
    const self = this;
    this.dataset = new Proxy({}, {
      get(_, prop) { return self.getAttribute('data-' + String(prop).replace(/[A-Z]/g, m => '-' + m.toLowerCase())); },
      set(_, prop, val) { self.setAttribute('data-' + String(prop).replace(/[A-Z]/g, m => '-' + m.toLowerCase()), val); return true; }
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
  get nextSibling() {
    if (!this.parentNode) return null;
    const idx = this.parentNode.children.indexOf(this);
    return idx >= 0 ? (this.parentNode.children[idx + 1] || null) : null;
  }
  get textContent() {
    if (this.children.length) return this.children.map(c => c.textContent).join('');
    return this._textContent;
  }
  set textContent(v) { this._textContent = v == null ? '' : String(v); this.children = []; }
  get value() {
    if (this._value !== '') return this._value;
    if (Object.prototype.hasOwnProperty.call(this.attributes, 'value')) return this.attributes.value;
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
    if (k === 'checked') this.checked = true;
    if (k === 'class') this.className = String(v);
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
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  insertBefore(child, ref) {
    if (!child) return child;
    const idx = ref ? this.children.indexOf(ref) : -1;
    child.parentNode = this;
    if (idx >= 0) this.children.splice(idx, 0, child);
    else this.children.push(child);
    return child;
  }
  replaceChild(nextChild, oldChild) {
    const idx = this.children.indexOf(oldChild);
    if (idx < 0) return oldChild;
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
  focus() { this.focused = true; }
  blur() { this.focused = false; if (typeof this.onblur === 'function') this.onblur({ target: this }); this.dispatchEvent({ type: 'blur', target: this }); }
  scrollIntoView() { this.scrolledIntoView = true; }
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

async function createRuntime() {
  const htmlEl = new DomNode('HTML');
  const bodyEl = new DomNode('BODY');
  htmlEl.appendChild(bodyEl);
  const mk = (tag, id, cls) => {
    const n = new DomNode(tag);
    if (id) n.id = id;
    if (cls) n.className = cls;
    return n;
  };

  const sidebar = mk('ASIDE', 'sidebar');
  const nav = mk('NAV', 'nav', 'nav');
  let settingsLink = null;
  for (const [pg, lbl] of [['today', '今天'], ['courses', '课程库'], ['records', '学习记录'], ['chineseWorkbench', '语文训练'], ['settings', '设置']]) {
    const a = mk('A', '', 'nav-item');
    a.setAttribute('href', '#' + pg);
    a.setAttribute('data-page', pg);
    a.textContent = lbl;
    nav.appendChild(a);
    if (pg === 'settings') settingsLink = a;
  }
  const sideFoot = mk('DIV', '', 'sidebar-foot');
  sidebar.appendChild(nav);
  sidebar.appendChild(sideFoot);
  bodyEl.appendChild(sidebar);

  for (const id of ['brandVer', 'footVer', 'statusBadge', 'sideDayInfo', 'sideCountdown', 'storageAlert', 'footSave',
    'pageTitle', 'pageSub', 'topbarPageSlot', 'view', 'menuBtn', 'reloadBtn', 'themeBtn', 'askAiBtn', 'toast']) {
    const el = mk(id === 'view' ? 'MAIN' : 'DIV', id);
    if (id === 'askAiBtn') el.hidden = true;
    bodyEl.appendChild(el);
  }

  const docListeners = Object.create(null);
  const winListeners = Object.create(null);
  const documentObj = {
    nodeType: 9,
    readyState: 'complete',
    documentElement: htmlEl,
    body: bodyEl,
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

  const mem = Object.create(null);
  const downloads = [];
  const copied = [];
  const scrollCalls = [];
  const sandbox = {
    console, URL, Date, Math, JSON, Promise, Map, Set, Array, Object, String, Number, Boolean, RegExp, Error,
    parseInt, parseFloat, isNaN, isFinite, AbortController, setTimeout, clearTimeout,
    setInterval: () => 0, clearInterval: () => {},
    innerWidth: 1360, innerHeight: 860,
    scrollTo: (x, y) => scrollCalls.push([x, y]),
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    getComputedStyle: () => ({ position: 'relative' }),
    fetch: url => {
      if (url === '/api/mobile/info') {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            ok: true,
            data: { lan_enabled: true, has_snapshot: false, urls: ['http://192.168.1.23:8899'], exported_at: '' }
          })
        });
      }
      return Promise.resolve({ ok: false, status: 503, text: async () => '{}' });
    },
    localStorage: {
      getItem: k => (Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null),
      setItem: (k, v) => { mem[k] = String(v); },
      removeItem: k => { delete mem[k]; },
      clear: () => { Object.keys(mem).forEach(k => delete mem[k]); }
    },
    sessionStorage: { getItem: () => null, setItem: () => {} },
    document: documentObj,
    location: { protocol: 'http:', hostname: '127.0.0.1', hash: '' },
    navigator: {},
    history: {
      state: null,
      pushState(s, _, url) { this.state = s; sandbox.location.hash = url; },
      replaceState(s, _, url) { this.state = s; sandbox.location.hash = url; }
    },
    addEventListener: (t, fn) => { (winListeners[t] || (winListeners[t] = [])).push(fn); },
    removeEventListener: () => {},
    dispatchWindowEvent: evt => { for (const fn of (winListeners[evt.type] || []).slice()) fn(evt); }
  };
  sandbox.window = sandbox;
  sandbox.global = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);

  const scripts = [
    'js/data/course.js', 'js/data/dailyPlans.js', 'js/data/knowledgeBase.js', 'js/data/questionBank.js',
    'js/data/sources.js', 'js/data/questionBank5.js', 'js/core/store.js', 'js/core/engine.js',
    'js/core/question_engine.js', 'js/core/lesson_contract.js', 'js/core/ai.js',
    'js/data/wordList.js', 'js/data/wordList3500.js', 'js/data/learningMaterials.js', 'js/data/taskContracts.js',
    'js/core/curriculum_runtime.js', 'js/data/courseContent.js', 'js/core/course_content.js', 'js/core/lesson.js',
    'js/data/physics.js', 'js/data/math.js', 'js/data/chemistry.js', 'js/data/biology.js', 'js/data/chinese.js',
    'js/data/subjectConnections.js', 'js/data/biologyContentPlugins.js', 'js/data/unifiedLessons.js',
    'js/core/subjects.js', 'js/core/qbank5.js', 'js/data/importedPapers.js', 'js/core/papers.js',
    'js/data/physicsChecks.js', 'js/core/learning_checks.js', 'js/core/remediation.js', 'js/core/study_flow.js',
    'js/core/wrongbook.js', 'js/core/mastery.js', 'js/core/topic_test.js', 'js/core/star_map.js', 'js/core/study_support.js',
    'js/ui/dom.js', 'js/ui/reference-panels.js', 'js/ui/pages-dashboard.js', 'js/ui/pages-plan.js',
    'js/ui/pages-kb.js', 'js/ui/pages-lesson.js', 'js/ui/pages-modules.js', 'js/ui/pages-records.js',
    'js/ui/pages-learning.js', 'js/ui/pages-courses.js', 'js/ui/pages-library.js', 'js/ui/pages-physics.js',
    'js/ui/pages-papers.js', 'js/ui/pages-study-flow.js', 'js/ui/pages-teaching.js', 'js/ui/pages-settings-roadmap.js', 'js/ui/pages-settings-modals.js', 'js/ui/pages-settings.js',
    'js/ui/pages-speech-output.js', 'js/ui/study-assist.js', 'js/ui/pages-navigation.js', 'js/ui/pages-navigation-courses.js', 'js/ui/pages-navigation-records.js', 'js/ui/pages-navigation-queues.js',
    'js/ui/pages-topic-test.js', 'js/ui/pages-star-map.js', 'js/ui/app.js'
  ];
  for (const rel of scripts) {
    vm.runInContext(fs.readFileSync(path.join(root, rel), 'utf8'), sandbox, { filename: rel });
  }
  await new Promise(r => setTimeout(r, 30));

  sandbox.UI.download = (name, text) => downloads.push({ name, text });
  sandbox.UI.copy = (text) => copied.push(text);
  return { ctx: sandbox, doc: documentObj, htmlEl, settingsLink, downloads, copied, scrollCalls };
}

const tests = [];
function test(name, fn) { tests.push({ name, fn }); }
const tick = (ms = 20) => new Promise(r => setTimeout(r, ms));

test('Settings page loads cleanly, renders 8 sections (incl. roadmap) and highlights sidebar link', async () => {
  const { ctx, doc, settingsLink } = await createRuntime();
  ctx.App.go('settings');
  await tick();
  assert.equal(ctx.App.current(), 'settings');
  assert.equal(settingsLink.classList.contains('active'), true);
  assert.ok(doc.getElementById('setTocNav'));
  for (const k of ['overview', 'appearance', 'preferences', 'ai', 'backup', 'mobile', 'roadmap', 'about']) {
    assert.ok(doc.getElementById('set-sec-' + k), 'missing section ' + k);
  }
  assert.match(doc.getElementById('set-sec-mobile').textContent, /192\.168\.1\.23:8899/);
});

test('设置分类只显示一个面板，宽窄屏同步选择，切换时保留草稿和直达入口', async () => {
  const { ctx, doc } = await createRuntime();
  ctx.App.go('settings');
  const picker = doc.querySelector('.set-toc-picker');
  const buttons = doc.querySelectorAll('.set-toc-btn');
  function check(key) {
    assert.deepEqual(doc.querySelectorAll('.set-anchor').filter(n => !n.hidden).map(n => n.id), ['set-sec-' + key]);
    assert.deepEqual(buttons.filter(b => b.getAttribute('aria-current') === 'true').map(b => b.getAttribute('data-sec')), [key]);
    assert.equal(picker.value, key);
  }
  check('preferences');
  const original = ctx.Store.get().settings.subjectWeights.english;
  doc.querySelector('.set-tpl-chip').click();
  assert.match(doc.querySelector('.set-tpl-status').textContent, /尚未保存/);
  buttons.find(b => b.getAttribute('data-sec') === 'ai').click();
  check('ai');
  doc.getElementById('setAiModel').value = '草稿';
  picker.value = 'preferences';
  picker.dispatchEvent({ type: 'change', target: picker });
  check('preferences');
  assert.match(doc.querySelector('.set-tpl-status').textContent, /尚未保存/);
  assert.equal(ctx.Store.get().settings.subjectWeights.english, original);
  buttons.find(b => b.getAttribute('data-sec') === 'overview').click();
  doc.querySelector('#set-sec-overview button').click();
  check('ai');
  assert.equal(doc.getElementById('setAiModel').value, '草稿');
  ctx.App.go('settings', { focus: 'backup' });
  await tick();
  assert.equal(doc.getElementById('set-sec-backup').hidden, false);
  ctx.App.go('settings', { focus: 'unknown' });
  assert.equal(doc.getElementById('set-sec-preferences').hidden, false);
});

test('Appearance controls save immediately, keep 轻纸纹 checkbox compatibility, and sync with #themeBtn', async () => {
  const { ctx, doc, htmlEl } = await createRuntime();
  ctx.App.go('settings');
  const darkBtn = doc.querySelectorAll('#set-sec-appearance button').find(b => b.textContent === '深色');
  assert.ok(darkBtn);
  darkBtn.click();
  assert.equal(ctx.Store.get().settings.theme, 'dark');
  assert.equal(htmlEl.getAttribute('data-theme'), 'dark');
  assert.equal(darkBtn.getAttribute('aria-pressed'), 'true');

  doc.getElementById('themeBtn').click();
  assert.equal(ctx.Store.get().settings.theme, 'auto');
  const autoBtn = doc.querySelectorAll('#set-sec-appearance button').find(b => b.textContent === '跟随系统');
  assert.equal(autoBtn.getAttribute('aria-pressed'), 'true');

  const paperCb = doc.querySelectorAll('input[type="checkbox"]').find(x => x.parentNode.textContent.includes('轻纸纹'));
  assert.ok(paperCb, 'must retain 轻纸纹 checkbox semantics');
  paperCb.checked = false;
  paperCb.dispatchEvent({ type: 'change', target: paperCb });
  assert.equal(ctx.Store.get().ui.paperTexture, false);
  assert.equal(htmlEl.getAttribute('data-paper'), 'false');
});

test('Daily minutes preset and target score stepper sync immediately with StudyFlow', async () => {
  const { ctx, doc } = await createRuntime();
  ctx.App.go('settings');
  const h7Btn = doc.querySelectorAll('#set-sec-preferences button').find(b => b.textContent === '7 小时');
  assert.ok(h7Btn);
  h7Btn.click();
  assert.equal(ctx.Store.get().settings.dailyMinutes, 420);
  assert.equal(ctx.StudyFlow.plan().minutes, 420);

  const customInput = doc.getElementById('setDailyCustomInput');
  customInput.value = '300';
  customInput.dispatchEvent({ type: 'change', target: customInput });
  assert.equal(ctx.Store.get().settings.dailyMinutes, 300);
  assert.equal(ctx.StudyFlow.plan().minutes, 300);

  const plusBtn = doc.querySelectorAll('#set-sec-preferences button').find(b => b.getAttribute('aria-label') === '增加 5 分');
  plusBtn.click();
  assert.equal(ctx.Store.get().settings.targetScore, 125);
});

test('Unified restore modal enforces keep-local on merge and exports backup before replace', async () => {
  const { ctx, doc, downloads } = await createRuntime();
  ctx.Store.get().wrongQuestions.push({ id: 'LOCAL-W1', questionText: '本机错题' });
  ctx.Store.get().progress.english['GRAM-0001'] = { id: 'GRAM-0001', status: 'done', round: 1, completedAt: '2026-11-18T10:00:00Z' };
  ctx.Store.save(true);
  const extObj = JSON.parse(ctx.Store.exportJSON());
  delete extObj._checksum;
  extObj.payload.progress.english['GRAM-0001'] = { id: 'GRAM-0001', status: 'in_progress', round: 2, completedAt: '' };
  if (extObj.payload.contentLearning && extObj.payload.contentLearning.contexts && extObj.payload.contentLearning.contexts['K:GRAM-0001']) {
    extObj.payload.contentLearning.contexts['K:GRAM-0001'].completedAt = '';
    extObj.payload.contentLearning.contexts['K:GRAM-0001'].round = 2;
    extObj.payload.contentLearning.contexts['K:GRAM-0001'].teaching.selfCheckedAt = '';
  }
  extObj.payload.settings.studentName = '远端学生';
  const backupText = JSON.stringify(extObj);

  let nextPickedText = backupText;
  ctx.UI.pickFile = cb => cb(nextPickedText, 'test-backup.json');
  ctx.App.go('settings');

  const restoreBtn = doc.querySelectorAll('#set-sec-backup button').find(b => b.textContent.includes('从备份恢复'));
  restoreBtn.click();
  const modal = doc.getElementById('modalBack');
  assert.ok(modal, 'restore modal should open');
  assert.match(modal.textContent, /与本机重复的记录/);
  const confirmMerge = modal.querySelectorAll('button').find(b => b.textContent === '确认合并');
  confirmMerge.click();
  assert.equal(ctx.Store.get().progress.english['GRAM-0001'].status, 'completed', 'merge must keep local version on conflict');

  restoreBtn.click();
  const modal2 = doc.getElementById('modalBack');
  const replaceRadio = modal2.querySelectorAll('input[type="radio"]').find(r => r.value === 'replace');
  replaceRadio.checked = true;
  replaceRadio.dispatchEvent({ type: 'change', target: replaceRadio });
  const confirmReplace = modal2.querySelectorAll('button').find(b => b.textContent === '导出当前并替换');
  assert.ok(confirmReplace);
  confirmReplace.click();
  assert.ok(downloads.some(d => d.name.startsWith('gk-before-replace-')), 'replace must auto-export current data first');
  assert.equal(ctx.Store.get().progress.english['GRAM-0001'].status, 'in_progress');
});

test('About modals (profile/sources/diagnostics/debug day) and App.go focus routing work cleanly', async () => {
  const { ctx, doc, scrollCalls } = await createRuntime();
  scrollCalls.length = 0;
  ctx.App.go('settings', { focus: 'ai' });
  await tick(90);
  assert.equal(ctx.App.current(), 'settings');
  assert.equal(scrollCalls.length, 0, 'focus navigation must not snap back via scrollTo(0, 0)');
  assert.equal(doc.getElementById('set-sec-ai').scrolledIntoView, true);
  assert.equal(doc.getElementById('setAiUrl').focused, true);

  const profileRow = doc.querySelectorAll('#set-sec-about button').find(b => b.textContent.includes('学生档案'));
  profileRow.click();
  const profModal = doc.getElementById('modalBack');
  assert.ok(profModal);
  const inputs = profModal.querySelectorAll('input');
  assert.equal(inputs.length, 14);
  inputs[0].value = '福建';
  profModal.querySelectorAll('button').find(b => b.textContent === '保存档案').click();
  assert.equal(ctx.Store.get().profile.province, '福建');

  const srcRow = doc.querySelectorAll('#set-sec-about button').find(b => b.textContent.includes('数据来源登记'));
  srcRow.click();
  const srcModal = doc.getElementById('modalBack');
  assert.ok(srcModal);
  assert.ok(srcModal.querySelector('th[scope="col"]'));

  const diagRow = doc.querySelectorAll('#set-sec-about button').find(b => b.textContent.includes('今日报告'));
  diagRow.click();
  const diagModal = doc.getElementById('modalBack');
  assert.ok(diagModal);
  diagModal.querySelectorAll('button').find(b => b.textContent === '计划校验').click();
  assert.match(diagModal.querySelector('pre').textContent, /"coverageOk"/);

  const debugRow = doc.querySelectorAll('#set-sec-about button').find(b => b.textContent.includes('调试'));
  debugRow.click();
  const dbgModal = doc.getElementById('modalBack');
  assert.ok(dbgModal);
  dbgModal.querySelector('input').value = '12';
  dbgModal.querySelectorAll('button').find(b => b.textContent === '应用').click();
  assert.equal(ctx.Store.get().settings.todayOverride, 12);
});

(async () => {
  let passed = 0;
  for (const t of tests) {
    try {
      await t.fn();
      console.log('PASS', t.name);
      passed++;
    } catch (e) {
      console.error('FAIL', t.name, e.stack);
      process.exitCode = 1;
    }
  }
  console.log(`${passed}/${tests.length} settings redesign tests passed`);
})();
