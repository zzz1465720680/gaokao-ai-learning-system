/**
 * tools/tests/review-v2-tips.cjs
 *
 * 复习课程（第 2 轮+）轻量化改版 & 实用技巧（tips[]）& 持续学习体验回归测试（纯 Node VM 零外部依赖）：
 * 1. v3.1 间隔奖励与解法一：第 1 轮全对 → +2 天；有错 → +1 天写 Store.reviews，不建重复 course:* 补习卡；旧课保持 [1,3,7,14,30]。
 * 2. 第 2 轮换题重测（理科 + 英语 + 语文）：自动从 retest[] 抽取与第 1 轮互斥新题，答对写入首次独立 Mastery 证据、推进至 +5 天并收敛 reviews 与历史遗留 course:*。
 * 3. 第 3 轮+ 优先抽自包含 QBank5 真题：严格过滤 multi_mcq 与缺 context 英语阅读篇章题；题池耗尽时按历史错题/轮换兜底。
 * 4. StudyFlow 调度区分 consolidate（priority 0.5, 8min）与 light（priority 1, 6min），屏蔽历史遗留 course:* 撞车卡。
 * 5. UI 全链路渲染：
 *    - 首学渲染 tips[]「实用技巧与速查」卡与实时进度条；
 *    - 第 2 轮+ 极简三段式复习页：一、本轮复习定位 → 二、回炉补短板（按需重讲 + 单步聚焦错题回炉，做一题讲一题）→ 三、间隔实战检验（无旧横幅/闪回/速补/英语速查卡/底部原课抽屉）；
 *    - 英语第 2 轮巩固复习页复用统一三段式复习播放器，物理拆分错题回炉与间隔实战；
 *    - 疑惑笔记阅读定位恢复在新版三段式复习页正常生效；
 *    - 完成页激励反馈卡、掌握度迷你进度条、非专注模式「继续下一节」续读条与开发看板更新。
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const util = require('node:util');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '../..');

function createStyleProxy() {
  const store = Object.create(null);
  return new Proxy({
    setProperty(k, v) { store[k] = String(v == null ? '' : v); },
    getPropertyValue(k) { return store[k] || ''; },
    removeProperty(k) { delete store[k]; }
  }, {
    get(t, p) {
      if (typeof p === 'symbol') return t[p];
      return p in t ? t[p] : (store[p] || '');
    },
    set(t, p, v) { store[p] = String(v == null ? '' : v); return true; }
  });
}

function makeNode(tag, docRef) {
  const attrs = Object.create(null);
  const listeners = Object.create(null);
  const clsSet = new Set();
  const children = [];
  let textVal = '';
  const node = {
    nodeType: 1,
    tagName: String(tag || 'DIV').toUpperCase(),
    isConnected: true,
    dataset: {},
    hidden: false,
    disabled: false,
    open: false,
    checked: false,
    value: '',
    scrollTop: 0,
    get id() { return attrs.id || ''; },
    set id(v) { attrs.id = String(v || ''); },
    get className() { return Array.from(clsSet).join(' '); },
    set className(v) { clsSet.clear(); String(v || '').split(/\s+/).filter(Boolean).forEach(k => clsSet.add(k)); },
    get textContent() {
      if (children.length) return textVal + children.map(c => c.textContent || '').join('');
      return textVal;
    },
    set textContent(v) { textVal = String(v == null ? '' : v); children.length = 0; },
    set innerHTML(v) { textVal = String(v == null ? '' : v); children.length = 0; },
    get innerHTML() { return node.textContent; },
    classList: {
      add: (...xs) => xs.forEach(x => x && clsSet.add(x)),
      remove: (...xs) => xs.forEach(x => clsSet.delete(x)),
      toggle: (x, f) => { if (f === undefined) { if (clsSet.has(x)) clsSet.delete(x); else clsSet.add(x); } else if (f) clsSet.add(x); else clsSet.delete(x); },
      contains: x => clsSet.has(x)
    },
    setAttribute(k, v) {
      attrs[k] = String(v);
      if (k === 'hidden') node.hidden = true;
      if (k === 'disabled') node.disabled = true;
      if (k === 'open') node.open = true;
      if (k === 'value') node.value = String(v);
      if (k === 'id') attrs.id = String(v);
    },
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null; },
    hasAttribute(k) { return Object.prototype.hasOwnProperty.call(attrs, k); },
    removeAttribute(k) {
      delete attrs[k];
      if (k === 'hidden') node.hidden = false;
      if (k === 'disabled') node.disabled = false;
      if (k === 'open') node.open = false;
    },
    appendChild(ch) {
      if (!ch) return ch;
      if (ch.nodeType === 11) {
        for (const c of ch.children.slice()) node.appendChild(c);
        ch.children.length = 0;
        return ch;
      }
      ch.parentNode = node;
      children.push(ch);
      return ch;
    },
    insertBefore(ch, ref) {
      if (!ch) return ch;
      const idx = ref ? children.indexOf(ref) : -1;
      ch.parentNode = node;
      if (idx >= 0) children.splice(idx, 0, ch);
      else children.push(ch);
      return ch;
    },
    removeChild(ch) {
      const idx = children.indexOf(ch);
      if (idx >= 0) { children.splice(idx, 1); ch.parentNode = null; }
      return ch;
    },
    remove() { if (node.parentNode) node.parentNode.removeChild(node); },
    addEventListener(t, fn) { (listeners[t] || (listeners[t] = [])).push(fn); },
    removeEventListener(t, fn) { if (listeners[t]) listeners[t] = listeners[t].filter(x => x !== fn); },
    dispatchEvent(evt) {
      const e = evt || {};
      if (!e.target) e.target = node;
      e.currentTarget = node;
      if (!e.preventDefault) e.preventDefault = () => {};
      if (!e.stopPropagation) e.stopPropagation = () => {};
      for (const fn of (listeners[e.type] || []).slice()) fn.call(node, e);
    },
    click() {
      if (typeof node.onclick === 'function') node.onclick();
      node.dispatchEvent({ type: 'click', target: node });
    },
    focus() {},
    scrollIntoView() {},
    getBoundingClientRect() { return { top: 120, bottom: 160, left: 0, right: 600, width: 600, height: 40 }; },
    closest(sel) {
      let cur = node;
      while (cur && cur.nodeType === 1) {
        if (matches(cur, sel)) return cur;
        cur = cur.parentNode;
      }
      return null;
    },
    querySelectorAll(sel) {
      const out = [];
      function walk(cur) {
        if (!cur || cur.nodeType !== 1) return;
        if (matches(cur, sel)) out.push(cur);
        for (const ch of cur.children) walk(ch);
      }
      for (const ch of children) walk(ch);
      return out;
    },
    querySelector(sel) { return node.querySelectorAll(sel)[0] || null; },
    [util.inspect.custom]() {
      const id = attrs.id ? '#' + attrs.id : '';
      const cls = clsSet.size ? '.' + Array.from(clsSet).join('.') : '';
      return `<${node.tagName.toLowerCase()}${id}${cls}>`;
    }
  };
  // 与真实 DOM 一致：树指针与 style 设为不可枚举，防止 Node assert/strict (customInspect: false) 失败时递归展开整棵 DOM 树导致 OOM
  Object.defineProperties(node, {
    ownerDocument: { value: docRef, writable: true, enumerable: false, configurable: true },
    children: { value: children, writable: true, enumerable: false, configurable: true },
    parentNode: { value: null, writable: true, enumerable: false, configurable: true },
    style: { value: createStyleProxy(), writable: true, enumerable: false, configurable: true },
    parentElement: { get() { return node.parentNode && node.parentNode.nodeType === 1 ? node.parentNode : null; }, enumerable: false, configurable: true },
    firstChild: { get() { return children[0] || null; }, enumerable: false, configurable: true },
    firstElementChild: { get() { return children.find(c => c && c.nodeType === 1) || null; }, enumerable: false, configurable: true }
  });
  return node;
}

function matchSingle(el, token) {
  let rest = token.trim();
  if (!rest) return false;
  const attrRe = /\[([^\]=]+)(?:=["']?([^\]"']+)["']?)?\]/g;
  let m;
  while ((m = attrRe.exec(rest))) {
    const k = m[1].trim(), v = m[2];
    if (v === undefined) {
      if (k === 'hidden' ? !el.hidden : !el.hasAttribute(k)) return false;
    } else if (String(el.getAttribute(k)) !== v) return false;
  }
  rest = rest.replace(attrRe, '');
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

function matches(el, sel) {
  return String(sel || '').split(',').map(s => s.trim()).filter(Boolean).some(group => {
    const parts = group.split(/\s+/).filter(Boolean);
    if (!matchSingle(el, parts[parts.length - 1])) return false;
    let cur = el.parentNode;
    for (let i = parts.length - 2; i >= 0; i--) {
      let ok = false;
      while (cur && cur.nodeType === 1) {
        if (matchSingle(cur, parts[i])) { ok = true; cur = cur.parentNode; break; }
        cur = cur.parentNode;
      }
      if (!ok) return false;
    }
    return true;
  });
}

function createSandbox(opts) {
  opts = opts || {};
  const includeUnified = opts.includeUnified !== false;
  let now = Date.parse(opts.startIso || '2026-11-19T04:00:00Z');
  const mem = Object.create(null);
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }

  const doc = { nodeType: 9, [util.inspect.custom]() { return '[MockDocument]'; } };
  const htmlEl = makeNode('HTML', doc);
  const bodyEl = makeNode('BODY', doc);
  htmlEl.appendChild(bodyEl);
  const viewEl = makeNode('MAIN', doc); viewEl.id = 'view'; bodyEl.appendChild(viewEl);
  const toastEl = makeNode('DIV', doc); toastEl.id = 'toast'; bodyEl.appendChild(toastEl);
  const pageTitle = makeNode('H1', doc); pageTitle.id = 'pageTitle'; bodyEl.appendChild(pageTitle);
  const pageSub = makeNode('DIV', doc); pageSub.id = 'pageSub'; bodyEl.appendChild(pageSub);
  const statusBadge = makeNode('SPAN', doc); statusBadge.id = 'statusBadge'; bodyEl.appendChild(statusBadge);
  const navEl = makeNode('NAV', doc); navEl.id = 'nav'; bodyEl.appendChild(navEl);
  const footSave = makeNode('SPAN', doc); footSave.id = 'footSave'; bodyEl.appendChild(footSave);
  const footVer = makeNode('B', doc); footVer.id = 'footVer'; bodyEl.appendChild(footVer);
  const brandVer = makeNode('DIV', doc); brandVer.id = 'brandVer'; bodyEl.appendChild(brandVer);
  const sideCountdown = makeNode('DIV', doc); sideCountdown.id = 'sideCountdown'; bodyEl.appendChild(sideCountdown);
  const sideDayInfo = makeNode('DIV', doc); sideDayInfo.id = 'sideDayInfo'; bodyEl.appendChild(sideDayInfo);
  const topbarSlot = makeNode('DIV', doc); topbarSlot.id = 'topbarPageSlot'; bodyEl.appendChild(topbarSlot);
  const storageAlert = makeNode('DIV', doc); storageAlert.id = 'storageAlert'; storageAlert.hidden = true; bodyEl.appendChild(storageAlert);
  const askAiBtn = makeNode('BUTTON', doc); askAiBtn.id = 'askAiBtn'; askAiBtn.hidden = true; bodyEl.appendChild(askAiBtn);
  const reloadBtn = makeNode('BUTTON', doc); reloadBtn.id = 'reloadBtn'; bodyEl.appendChild(reloadBtn);
  const themeBtn = makeNode('BUTTON', doc); themeBtn.id = 'themeBtn'; bodyEl.appendChild(themeBtn);
  const menuBtn = makeNode('BUTTON', doc); menuBtn.id = 'menuBtn'; bodyEl.appendChild(menuBtn);
  const sidebar = makeNode('ASIDE', doc); sidebar.id = 'sidebar'; bodyEl.appendChild(sidebar);

  const byId = {
    view: viewEl, toast: toastEl, pageTitle, pageSub, statusBadge, nav: navEl,
    footSave, footVer, brandVer, sideCountdown, sideDayInfo, topbarPageSlot: topbarSlot,
    storageAlert, askAiBtn, reloadBtn, themeBtn, menuBtn, sidebar
  };

  Object.assign(doc, {
    documentElement: htmlEl,
    body: bodyEl,
    visibilityState: 'visible',
    createElement: tag => makeNode(tag, doc),
    createElementNS: (_ns, tag) => makeNode(tag, doc),
    createDocumentFragment: () => Object.assign(makeNode('#FRAG', doc), { nodeType: 11 }),
    createTextNode: t => ({ nodeType: 3, textContent: String(t == null ? '' : t) }),
    getElementById: id => byId[id] || bodyEl.querySelector('#' + id),
    querySelector: sel => bodyEl.querySelector(sel),
    querySelectorAll: sel => bodyEl.querySelectorAll(sel),
    addEventListener() {},
    removeEventListener() {}
  });

  const scrolls = [];
  const ctx = {
    console, URL, Date: FakeDate, Math, JSON, Promise, Map, Set, Array, Object, String, Number, Boolean, RegExp, Error,
    parseInt, parseFloat, isNaN, AbortController,
    setTimeout: (fn, ms) => { const id = setTimeout(() => { activeTimers.delete(id); fn(); }, ms); activeTimers.add(id); return id; },
    clearTimeout: id => { activeTimers.delete(id); clearTimeout(id); },
    setInterval: () => 0, clearInterval: () => {},
    requestAnimationFrame: fn => { const id = setTimeout(() => { activeTimers.delete(id); fn(); }, 0); activeTimers.add(id); return id; },
    cancelAnimationFrame: id => { activeTimers.delete(id); clearTimeout(id); },
    scrollY: 0,
    innerHeight: 900,
    innerWidth: 1280,
    scrollTo: (_x, y) => { ctx.scrollY = y; scrolls.push(y); },
    getComputedStyle: () => ({ display: 'block', visibility: 'visible' }),
    document: doc,
    location: { protocol: 'http:', hostname: '127.0.0.1', hash: '#today' },
    navigator: {},
    localStorage: {
      getItem: k => (Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null),
      setItem: (k, v) => { mem[k] = String(v); },
      removeItem: k => { delete mem[k]; },
      clear: () => { Object.keys(mem).forEach(k => delete mem[k]); }
    },
    __DISABLE_FOCUS_WELCOME__: true,
    addEventListener() {},
    removeEventListener() {},
    advance(days) { now += days * 86400000; }
  };
  ctx.window = ctx;
  ctx.global = ctx;
  ctx.self = ctx;
  vm.createContext(ctx);

  const files = [
    'js/data/course.js', 'js/data/dailyPlans.js', 'js/data/knowledgeBase.js', 'js/data/sources.js',
    'js/data/questionBank.js', 'js/data/questionBank5.js',
    'js/core/store.js', 'js/core/engine.js', 'js/core/exam_methods.js', 'js/core/review_policy.js', 'js/core/question_engine.js', 'js/core/lesson_contract.js',
    'js/core/ai.js',
    'js/data/wordList.js', 'js/data/wordList3500.js', 'js/data/learningMaterials.js', 'js/data/taskContracts.js',
    'js/core/curriculum_runtime.js', 'js/data/courseContent.js', 'js/core/course_content.js', 'js/core/lesson.js',
    'js/data/physics.js', 'js/data/math.js', 'js/data/chemistry.js', 'js/data/biology.js', 'js/data/chinese.js',
    'js/data/subjectConnections.js', 'js/data/biologyContentPlugins.js'
  ];
  if (includeUnified) {
    files.push('js/data/unifiedLessons.js');
    files.push('js/data/reviewBriefs.js');
  }
  files.push(
    'js/core/subjects.js', 'js/core/review_selector.js', 'js/core/qbank5.js', 'js/data/importedPapers.js', 'js/core/papers.js',
    'js/data/physicsChecks.js', 'js/core/learning_checks.js', 'js/core/remediation.js',
    'js/core/study_flow.js', 'js/core/wrongbook.js', 'js/core/mastery.js', 'js/core/topic_test.js',
    'js/core/star_map.js', 'js/core/study_support.js',
    'js/ui/dom.js', 'js/ui/reference-panels.js', 'js/data/teachingGuides.js',
    'js/ui/pages-dashboard.js', 'js/ui/pages-plan.js', 'js/ui/pages-kb.js', 'js/ui/pages-lesson.js',
    'js/ui/pages-modules.js', 'js/ui/pages-records.js', 'js/ui/pages-learning.js',
    'js/ui/pages-courses.js', 'js/ui/transition-scenes.js', 'js/ui/pages-library.js', 'js/ui/pages-physics.js',
    'js/ui/pages-papers.js', 'js/ui/pages-study-flow.js', 'js/ui/pages-teaching.js',
    'js/ui/pages-settings-roadmap.js', 'js/ui/pages-settings-modals.js', 'js/ui/pages-settings.js', 'js/ui/pages-speech-output.js',
    'js/ui/study-experience.js', 'js/ui/focus-mode.js', 'js/ui/pages-navigation.js', 'js/ui/pages-navigation-courses.js', 'js/ui/pages-navigation-records.js', 'js/ui/pages-navigation-queues.js',
    'js/ui/app.js'
  );

  for (const rel of files) {
    if (rel.startsWith('js/data/')) {
      const dataEntries = loadStaticData(rel);
      if (dataEntries) Object.assign(ctx, dataEntries);
      continue;
    }
    let script = scriptCache.get(rel);
    if (script === undefined) {
      const full = path.join(root, rel);
      script = fs.existsSync(full) ? new vm.Script(fs.readFileSync(full, 'utf8'), { filename: rel }) : null;
      scriptCache.set(rel, script);
    }
    if (script) script.runInContext(ctx);
  }
  return { ctx, doc, viewEl, scrolls };
}
const scriptCache = new Map();
const staticDataCache = new Map();
const activeTimers = new Set();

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
  // 静态 js/data/*.js 走 JSON.parse 快速通道，仅解析一次并在沙箱间只读共享，避免 V8 反复编译 40+ MB 大对象字面量导致虚拟内存暴涨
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

const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push({ name, passed: true });
    console.log('PASS', name);
  } catch (err) {
    results.push({ name, passed: false, error: err });
    console.error('FAIL', name, '\n', err && err.stack || err);
  } finally {
    for (const tid of activeTimers) clearTimeout(tid);
    activeTimers.clear();
    if (typeof global.gc === 'function') global.gc();
  }
}

(async function main() {
  await test('1. 间隔序列与解法一：v3.1 全对 +2 天、有错 +1 天不生重复 course:*；旧课保持 [1,3,7,14,30]', async () => {
    // 1a. v3.1 新课间隔与解法一
    const { ctx } = createSandbox({ includeUnified: true, startIso: '2026-11-19T04:00:00Z' });
    assert.equal(ctx.Subjects.nextReviewInterval(1, false, true), 2);
    assert.equal(ctx.Subjects.nextReviewInterval(2, false, true), 5);
    assert.equal(ctx.Subjects.nextReviewInterval(3, false, true), 12);
    assert.equal(ctx.Subjects.nextReviewInterval(4, false, true), 25);
    assert.equal(ctx.Subjects.nextReviewInterval(5, false, true), 45);
    assert.equal(ctx.Subjects.nextReviewInterval(8, false, true, { cleanStreak: 1 }), 5, '高轮次反复出错后首次全对按 cleanStreak 给 +5 天，不直接甩 45 天');
    assert.equal(ctx.Subjects.nextReviewInterval(8, false, true, { cleanStreak: 2 }), 12, '连续 2 轮全对稳步推进至 +12 天');
    assert.equal(ctx.Subjects.nextReviewInterval(5, false, true, { cleanStreak: 5 }), 45, '一路顺风全对仍保持 +45 天');
    assert.equal(ctx.Subjects.nextReviewInterval(1, true, true), 1);
    assert.equal(ctx.Subjects.nextReviewInterval(1, false, false), 1);
    assert.equal(ctx.Subjects.nextReviewInterval(2, false, false), 3);

    const phy = ctx.SubjectLearning.get('physics');
    // 全对结课 PHY-BASE-0001 → 后天 (+2)
    await phy.gradeWithAI('PHY-BASE-0001', 'PHY-BASE-0001-P01', 'A', 1);
    await phy.gradeWithAI('PHY-BASE-0001', 'PHY-BASE-0001-P02', 'B', 1);
    await phy.gradeWithAI('PHY-BASE-0001', 'PHY-BASE-0001-P05', '80；5', 1);
    assert.equal(phy.conceptReview('PHY-BASE-0001', 'understood', 1).ok, true);
    assert.equal(phy.context('PHY-BASE-0001').dueDate, phy.dayKey(2), 'v3.1 第 1 轮全对应奖励推进至 +2 天');

    // 有错结课 PHY-BASE-0002 → 明天 (+1) 且不生成 course:physics:* Remediation 项
    const reqs2 = Array.from(phy.requiredQuestionIds('PHY-BASE-0002'));
    for (let i = 0; i < reqs2.length; i++) {
      const q = phy.question('PHY-BASE-0002', reqs2[i]);
      const ans = i === 0
        ? (q.option_ids ? q.option_ids.find(o => o !== (q.answer_id || q.answer)) : 'wrong')
        : String(q.answer_id || q.answer);
      if (q.type === 'mcq' || q.type === 'fill') {
        ctx.AI.isAIReady = () => true;
        ctx.AI.gradeQuestion = () => Promise.resolve({
          ok: true,
          data: { correct: i !== 0, thought: 't', solution: 's', standard_answer: String(q.answer || '') }
        });
        await phy.gradeWithAI('PHY-BASE-0002', q.id, ans, 1);
      }
    }
    assert.equal(phy.conceptReview('PHY-BASE-0002', 'again', 1).ok, true);
    assert.equal(phy.context('PHY-BASE-0002').dueDate, phy.dayKey(1), 'v3.1 有错结课应安排次日 +1 天巩固复习');
    assert.equal(Object.keys(ctx.Store.get().remediation.items || {}).filter(k => k.startsWith('course:physics:PHY-BASE-0002:')).length, 0);

    // 1b. 非 v3.1 旧课（未加载 unifiedLessons.js）保持 [1,3,7,14,30]
    const legacy = createSandbox({ includeUnified: false, startIso: '2026-11-19T04:00:00Z' }).ctx;
    const lp = legacy.SubjectLearning.get('physics');
    assert.equal(lp.conceptReview('PHY-BASE-0001', 'understood', 1).ok, true);
    assert.equal(lp.context('PHY-BASE-0001').dueDate, lp.dayKey(1), '旧课第 1 轮全对保持 +1 天');
  });

  await test('2. 第 2 轮错题重做 + 换题重测（物理 + 英语）：错题置顶重做、互斥取 retest[]、仅新题入 Mastery、推进 +5 天并收敛旧补习', async () => {
    const { ctx } = createSandbox({ includeUnified: true, startIso: '2026-11-19T04:00:00Z' });
    const phy = ctx.SubjectLearning.get('physics');
    const kid = 'PHY-BASE-0001';

    // 预埋一条历史遗留 course:* 补习项，验证第 2 轮全对时一并收敛
    const legacyRemId = 'course:physics:' + kid + ':1:PHY-BASE-0001-P01';
    ctx.Store.get().remediation.items[legacyRemId] = {
      id: legacyRemId, subject: 'physics', knowledge_id: kid,
      status: 'retest', dueDate: '2026-11-20', history: [], exposures: []
    };

    // 第 1 轮做错 P01 后结课
    await phy.gradeWithAI(kid, 'PHY-BASE-0001-P01', 'B', 1);
    await phy.gradeWithAI(kid, 'PHY-BASE-0001-P02', 'B', 1);
    await phy.gradeWithAI(kid, 'PHY-BASE-0001-P05', '80；5', 1);
    assert.equal(phy.conceptReview(kid, 'again', 1).ok, true);

    // 次日进入第 2 轮
    ctx.advance(1);
    assert.equal(phy.retry(kid).ok, true);
    const r2Ids = Array.from(phy.requiredQuestionIds(kid));
    const r1Ids = ['PHY-BASE-0001-P01', 'PHY-BASE-0001-P02', 'PHY-BASE-0001-P05'];
    assert.equal(r2Ids[0], 'PHY-BASE-0001-P01', '第 2 轮首位必须是上轮做错的题目');
    assert.equal(phy.question(kid, r2Ids[0]).reviewSource, 'wrong-retry', '上轮错题必须标为 wrong-retry');
    const r2FreshIds = r2Ids.slice(1);
    assert.ok(r2FreshIds.length >= 2, '第 2 轮重做错题后至少抽出 2 道 retest 新题');
    r2FreshIds.forEach(id => {
      assert.ok(!r1Ids.includes(id), '第 2 轮新题必须与第 1 轮完全互斥: ' + id);
      assert.equal(phy.question(kid, id).reviewSource, 'retest');
    });

    const prevSum = phy.previousRoundSummary(kid);
    assert.ok(prevSum && prevSum.wrongCount === 1 && prevSum.wrongItems[0].qid === 'PHY-BASE-0001-P01', 'previousRoundSummary 必须准确摘要上轮错题');

    // 全部答对第 2 轮（重做原错题 + 未见复测题）
    ctx.AI.isAIReady = () => true;
    ctx.AI.gradeQuestion = (p) => Promise.resolve({ ok: true, data: { correct: true, thought: 'ok', solution: 'ok', standard_answer: p.standardAnswer } });
    for (const qid of r2Ids) {
      const q = phy.question(kid, qid);
      const ans = String(q.answer_id || q.answer);
      const sr = await phy.gradeWithAI(kid, qid, ans, 2);
      assert.equal(sr.ok, true);
      assert.equal(sr.response.correct, true);
    }
    assert.equal(phy.conceptReview(kid, 'understood', 2).ok, true);
    assert.equal(phy.context(kid).dueDate, phy.dayKey(5), '第 2 轮全对应推进间隔至 +5 天');
    assert.equal(ctx.Store.get().remediation.items[legacyRemId].status, 'resolved', '历史遗留 course:* 补习卡应被自动收敛');
    assert.equal((ctx.Store.get().reviews || []).filter(r => r.knowledgeId === kid && r.status === 'pending').length, 0);

    // 验证第 2 轮重做原错题不重复计入 Mastery，仅第 1 轮 3 题 + 第 2 轮新题计入首次独立证据
    const m = ctx.Mastery.byKnowledge('physics', kid);
    assert.equal(m.samples, 5, '第 1 轮 3 题 + 第 2 轮 2 道新重测题应计入 Mastery，重做原错题不重复计数，实际=' + m.samples);

    // 英语 GRAM-0001 全对对称验证（无 wrong-retry，全部取 retest[]）
    const C = ctx.CourseContent;
    const engId = 'K:GRAM-0001';
    const engR1 = C.questions(engId);
    for (const q of engR1) {
      const ans = String(q.answer_id || q.answer);
      const sr = await C.gradeWithAI(engId, q.id, ans, 1);
      assert.equal(sr.ok, true);
    }
    assert.equal(C.selfCheck(engId, 'understood', 1).ok, true);
    assert.equal(C.context(engId).dueDate, phy.dayKey(2), '英语 v3.1 第 1 轮全对同样推进至 +2 天');

    ctx.advance(2);
    assert.equal(C.retry(engId).ok, true);
    const engR2 = C.questions(engId);
    const engR1Ids = new Set(engR1.map(q => q.id));
    assert.ok(engR2.length >= 2 && engR2.every(q => !engR1Ids.has(q.id) && q.reviewSource === 'retest'), '英语全对进第 2 轮必须全部从 retest[] 换新题');
  });

  await test('3. 第 3 轮+ 优先抽自包含 QBank5 真题并严格过滤 multi_mcq / 无 context 英语阅读题', async () => {
    const { ctx } = createSandbox({ includeUnified: true, startIso: '2026-11-19T04:00:00Z' });
    // 3a. 守卫函数单测
    assert.equal(ctx.Subjects.projectQBank5Question({ id: 'Q-M', subject: 'physics', knowledge_id: 'PHY-BASE-0001', type: 'multi_mcq', stem: '多选', options: ['A', 'B'], answer: 'AB' }, 'physics', 'PHY-BASE-0001'), null, '必须过滤 multi_mcq');
    assert.equal(ctx.Subjects.projectQBank5Question({ id: 'Q-R', subject: 'english', knowledge_id: 'READ-0001', type: 'mcq', stem: 'What does the author say in paragraph 2?', options: ['A', 'B', 'C', 'D'], answer: 'A', context: '' }, 'english', 'READ-0001'), null, '必须过滤无 context 的英语篇章题');
    const validEng = ctx.Subjects.projectQBank5Question({ id: 'Q-R2', subject: 'english', knowledge_id: 'READ-0001', type: 'mcq', stem: 'What is the main idea of the text?', options: ['A', 'B', 'C', 'D'], answer: 'A', context: 'A'.repeat(80) }, 'english', 'READ-0001');
    assert.ok(validEng && validEng.reviewSource === 'qbank5', '携带完整 context 的英语真题应正常投影');

    // 3b. 找一门在 QBank5 有自包含真题的 v3.1 课程，验证第 3 轮优先抽到 qbank5 题
    const origByK = ctx.QBank5.byKnowledge;
    ctx.QBank5.byKnowledge = (sid, kid) => {
      if (sid === 'physics' && kid === 'PHY-BASE-0001') {
        return [
          { id: 'GAOKAO-PHY-MOCK-01', subject: 'physics', knowledge_id: 'PHY-BASE-0001', type: 'mcq', stem: '2025 福建质检模拟自包含题干', options: ['甲', '乙', '丙', '丁'], answer: 'A', origin: 'sourced', source: '2025福建质检' },
          { id: 'GAOKAO-PHY-MOCK-MULTI', subject: 'physics', knowledge_id: 'PHY-BASE-0001', type: 'multi_mcq', stem: '多选题应被过滤', options: ['甲', '乙', '丙', '丁'], answer: 'AB', origin: 'sourced', source: '2025福建质检' }
        ];
      }
      return origByK(sid, kid);
    };
    const fakeCtx = {
      round: 3,
      history: [
        { round: 1, responses: { 'PHY-BASE-0001-P01': { correct: true }, 'PHY-BASE-0001-P02': { correct: true }, 'PHY-BASE-0001-P05': { correct: true } } },
        { round: 2, responses: { 'PHY-BASE-0001-R01': { correct: true }, 'PHY-BASE-0001-R02': { correct: true } } }
      ]
    };
    const unknown = ctx.ReviewPolicy.getReviewRoundProfile('physics', 'PHY-BASE-0001', fakeCtx);
    assert.equal(unknown.lockCore, true, '旧记录不清楚是否做过时不能推断稳固');
    for (const [id, response] of Object.entries(fakeCtx.history[1].responses)) {
      Object.assign(response, { reviewExposure: 'unseen', graded: true, snapshot: { id, knowledge_id: 'PHY-BASE-0001' } });
    }
    const r3 = ctx.Subjects.buildReviewQuestions('physics', 'PHY-BASE-0001', fakeCtx);
    assert.ok(r3.length === 2, '第 3 轮应抽取 2 题');
    assert.equal(r3[0].id, 'GAOKAO-PHY-MOCK-01', '第 3 轮首位应优先命中未曝光的自包含 QBank5 真题');
    assert.equal(r3[0].reviewSource, 'qbank5');
    assert.ok(!r3.some(q => q.id === 'GAOKAO-PHY-MOCK-MULTI'), 'multi_mcq 绝不得混入复习题池');
    ctx.QBank5.byKnowledge = origByK;

    // 3c. 显式标为 difficulty:"easy" 的主考点热身真题不得压过本课高思维 retest[]（如 MATH-LOGIC-0003 第 3 轮优先抽 P08/P09）
    const m3Ctx = {
      round: 3,
      history: [
        { round: 1, responses: { 'MATH-LOGIC-0003-P01': { correct: true }, 'MATH-LOGIC-0003-P04': { correct: true }, 'MATH-LOGIC-0003-P05': { correct: true } } },
        { round: 2, responses: { 'MATH-LOGIC-0003-P02': { correct: true }, 'MATH-LOGIC-0003-P07': { correct: true } } }
      ]
    };
    const m3R3 = ctx.Subjects.buildReviewQuestions('math', 'MATH-LOGIC-0003', m3Ctx);
    assert.ok(m3R3.length === 2, 'MATH-LOGIC-0003 第 3 轮稳固应抽取 2 题');
    assert.ok(m3R3.every(q => q.reviewSource === 'retest' && /^MATH-LOGIC-0003-P(08|09|10|11)$/.test(q.id)), '显式 easy 热身真题应让位于本课高思维 retest[]，实际=' + m3R3.map(q => q.id).join(','));
  });

  await test('4. StudyFlow 调度区分 consolidate (0.5/12min) 与 light (1/6min)，并屏蔽历史 course:* 撞车补习卡', async () => {
    const { ctx } = createSandbox({ includeUnified: true, startIso: '2026-11-19T04:00:00Z' });
    // 令 PHY-BASE-0001 与 PHY-BASE-0002 同处 prepared 梯队（不修改共享静态缓存），同时验证 4a priority(0.5 vs 1) 排序与 4c 首位以旧带新专注块
    ctx.REVIEW_BRIEFS = Object.assign({}, ctx.REVIEW_BRIEFS || {}, {
      by_lesson: Object.assign({}, (ctx.REVIEW_BRIEFS && ctx.REVIEW_BRIEFS.by_lesson) || {}, {
        'PHY-BASE-0001': { rounds: { '2': { headline: 'test-consolidate' } } }
      })
    });
    const phy = ctx.SubjectLearning.get('physics');

    // 课 1：有错结课（次日 consolidate）
    await phy.gradeWithAI('PHY-BASE-0001', 'PHY-BASE-0001-P01', 'B', 1);
    await phy.gradeWithAI('PHY-BASE-0001', 'PHY-BASE-0001-P02', 'B', 1);
    await phy.gradeWithAI('PHY-BASE-0001', 'PHY-BASE-0001-P05', '80；5', 1);
    phy.conceptReview('PHY-BASE-0001', 'again', 1);

    // 人为塞入一条旧版遗留 course:* 补习卡（同课次日到期），验证自动去重屏蔽
    ctx.Store.get().remediation.items['course:physics:PHY-BASE-0001:1:PHY-BASE-0001-P01'] = {
      id: 'course:physics:PHY-BASE-0001:1:PHY-BASE-0001-P01',
      subject: 'physics', knowledge_id: 'PHY-BASE-0001',
      source: { kind: 'course', title: '遗留' },
      sourceQuestion: { id: 'PHY-BASE-0001-P01', prompt: 'p' },
      status: 'retest', dueDate: phy.dayKey(1), history: [], exposures: []
    };

    // 课 2：全对结课（后天 light）
    ctx.AI.isAIReady = () => true;
    ctx.AI.gradeQuestion = p => Promise.resolve({ ok: true, data: { correct: true, thought: 't', solution: 's', standard_answer: p.standardAnswer } });
    for (const qid of Array.from(phy.requiredQuestionIds('PHY-BASE-0002'))) {
      const q = phy.question('PHY-BASE-0002', qid);
      await phy.gradeWithAI('PHY-BASE-0002', qid, String(q.answer_id || q.answer), 1);
    }
    phy.conceptReview('PHY-BASE-0002', 'understood', 1);

    // 推进 2 天，两课同时到期
    ctx.advance(2);
    const gen = ctx.StudyFlow.generate(120, ['physics'], 'normal');
    assert.equal(gen.ok, true);
    const cands = gen.plan.items;
    const c1 = cands.find(x => x.kind === 'physics' && x.kid === 'PHY-BASE-0001');
    const c2 = cands.find(x => x.kind === 'physics' && x.kid === 'PHY-BASE-0002');
    assert.ok(c1 && c1.reviewKind === 'consolidate' && c1.priority === 0.5 && c1.minutes >= 9 && c1.minutes <= 18 && c1.title.startsWith('巩固复习：'));
    assert.ok(c2 && c2.reviewKind === 'light' && c2.priority === 1 && c2.minutes === 8 && c2.title.startsWith('复习：'));
    assert.ok(c1.minutes > c2.minutes, '物理巩固复习校准耗时应大于同科轻量复习');
    assert.ok(cands.indexOf(c1) < cands.indexOf(c2), '巩固复习(priority 0.5)应排在轻量复习(priority 1)之前');
    assert.equal(cands.filter(x => x.kind === 'remediation' && x.ref === 'course:physics:PHY-BASE-0001:1:PHY-BASE-0001-P01').length, 0, '撞车的历史遗留 course:* 补习卡必须被过滤');
    // 4b. 验证非英语第 2 轮巩固自动纳入主考点中高档 QBank5 真题（不被早期 retest 压到第 3 轮）
    const origChemByK = ctx.QBank5.byKnowledge;
    ctx.QBank5.byKnowledge = (sid, kid) => {
      if (sid === 'chemistry' && kid === 'CHEM-BASE-0004') {
        return [{ id: 'GAOKAO-CHEM-MOCK-MED', subject: 'chemistry', knowledge_id: 'CHEM-BASE-0004', difficulty: 'medium', type: 'mcq', stem: '2025 高考中档氧化还原真题校验', options: ['甲', '乙', '丙', '丁'], answer: 'B', origin: 'sourced', source: '2025福建高考模拟' }];
      }
      return origChemByK(sid, kid);
    };
    const chem4Ctx = { round: 2, history: [{ round: 1, completedAt: '2026-11-19T08:00:00Z', responses: { 'CHEM-BASE-0004-P07': { correct: false } } }] };
    const chem4Picked = ctx.Subjects.buildReviewQuestions('chemistry', 'CHEM-BASE-0004', chem4Ctx);
    ctx.QBank5.byKnowledge = origChemByK;
    assert.equal(chem4Picked[0].id, 'CHEM-BASE-0004-P07', '上轮错题仍居首位');
    assert.ok(chem4Picked.some(q => q.id === 'GAOKAO-CHEM-MOCK-MED' && q.reviewSource === 'qbank5'), '非英语第 2 轮巩固应混入已解锁主考点中高档真题');
    // 4c. 验证「今天」页按学科「以旧带新」整块渲染
    const todayNode = ctx.Pages.today.render();
    const blockBars = todayNode.querySelectorAll('.nav-focus-block-bar');
    assert.ok(blockBars.length >= 1 && /以旧带新|复习/.test(blockBars[0].textContent), '今天页必须渲染以旧带新学科专注块标题栏');
  });

  await test('5. UI 全链路：tips[] 渲染、第 2 轮轻量复习布局、疑惑自动展开折叠正文、完成页续读与开发看板', async () => {
    const { ctx, viewEl, scrolls } = createSandbox({ includeUnified: true, startIso: '2026-11-19T04:00:00Z' });
    // 注入一条 tips[] 到内存里的 PHY-BASE-0001（验证播放器渲染，不受磁盘批量补写进度影响），结束时还原以免污染只读共享数据
    const phyLesson0001 = ctx.UNIFIED_LESSONS.lessons['PHY-BASE-0001'];
    const origTips = phyLesson0001.tips;
    phyLesson0001.tips = [
      { title: '速度单位快速换算', body: '将 $\\mathrm{km/h}$ 换算为 $\\mathrm{m/s}$ 直接除以 $3.6$，例如 $72\\,\\mathrm{km/h} = 20\\,\\mathrm{m/s}$；反向换算乘以 $3.6$。' }
    ];
    try {

    // 5a. 首学页渲染 tips[] 卡 + 实时进度条
    ctx.LearningUI.openPhysics('PHY-BASE-0001');
    const r1Page = ctx.Pages.physicsStudy.render();
    const tipsCard = r1Page.querySelector('.lesson-tips-card');
    assert.ok(tipsCard && tipsCard.textContent.includes('实用技巧与速查') && tipsCard.textContent.includes('除以 $3.6$'), '首学页必须渲染实用技巧与速查卡');
    assert.ok(r1Page.querySelector('.lesson-practice-progress'), '首学页必须渲染随堂练习进度条');

    // 5b. 第 1 轮答错 1 题后结课 → 次日开启第 2 轮 → 验证轻量复习播放器
    const phy = ctx.SubjectLearning.get('physics');
    await phy.gradeWithAI('PHY-BASE-0001', 'PHY-BASE-0001-P01', 'B', 1);
    await phy.gradeWithAI('PHY-BASE-0001', 'PHY-BASE-0001-P02', 'B', 1);
    await phy.gradeWithAI('PHY-BASE-0001', 'PHY-BASE-0001-P05', '80；5', 1);
    phy.conceptReview('PHY-BASE-0001', 'again', 1);
    ctx.advance(1);
    phy.retry('PHY-BASE-0001');

    const r2Page = ctx.Pages.physicsStudy.render();
    assert.ok(r2Page.querySelector('.unified-review-player'), '第 2 轮必须渲染极简三段式复习播放器');
    assert.equal(r2Page.querySelector('.lesson-review-banner'), null, '已彻底移除顶部大横幅 .lesson-review-banner');
    assert.equal(r2Page.querySelector('.review-active-recall'), null, '已彻底移除前置闪回卡');
    assert.equal(r2Page.querySelector('.review-brief-bridge'), null, '已彻底移除底层积木速补卡');
    assert.equal(r2Page.querySelector('.review-brief-checklist'), null, '已彻底移除做题前自检卡');
    assert.equal(r2Page.querySelector('.english-review-aid'), null, '已彻底移除英语硬编码速查卡');
    assert.equal(r2Page.querySelector('.review-brief-ref-drawer'), null, '已彻底移除原课速查抽屉');
    assert.equal(r2Page.querySelector('details.lesson-review-fulltext'), null, '已彻底移除底部原正课全文抽屉');
    assert.equal(r2Page.querySelector('.lesson-review-digest'), null, '已彻底移除旧 digestPart');
    assert.equal(r2Page.querySelector('.lesson-review-prev-wrong'), null, '已编入本轮重做的错题不应展示兜底回望卡');
    const phyPos = r2Page.querySelector('.lesson-review-positioning');
    assert.ok(phyPos && phyPos.querySelector('.review-head-progress') && phyPos.querySelector('.review-practice-jump'), '本轮应能查看进度并直接进入练习');
    assert.equal(phyPos.querySelector('.review-positioning-card'), null, '未编写讲义时不再重复描述练习顺序');
    const phyRem = r2Page.querySelector('.lesson-review-remediate');
    assert.ok(phyRem && phyRem.textContent.includes('二、错题重做'), '错题区保留实际题目');
    assert.equal(phyRem.querySelector('.review-retry-stepper'), null, '只有一题时无需题目切换栏');
    assert.ok(phyRem.querySelector('[data-question-id="PHY-BASE-0001-P01"]'), 'PHY-BASE-0001-P01 必须物理拆出到错题回炉区');
    const phyWrongPill = phyRem.querySelector('.question-origin-pill.is-wrong-retry');
    assert.ok(phyWrongPill && phyWrongPill.textContent.includes('上轮错题重做'), '重做错题必须标出「上轮错题重做」微章');
    assert.equal(phyRem.querySelector('.review-wrong-walkthrough'), null, '未提交错题前不得提前剧透本题靶向精讲');
    const phyFresh = r2Page.querySelector('.lesson-review-fresh');
    assert.ok(phyFresh && phyFresh.textContent.includes('三、间隔实战检验'), '有第二段时第三段标题应为「三、间隔实战检验」');
    assert.equal(phyFresh.querySelector('[data-question-id="PHY-BASE-0001-P01"]'), null, '重做错题不得残留于间隔实战区');
    assert.ok(phyFresh.querySelector('.review-fresh-soft-tip'), '错题未清关前应在间隔实战区顶部给柔和提醒（不硬锁）');
    assert.ok(phyFresh.querySelector('.question-origin-pill.is-retest'), '间隔实战区必须标出「未见复测题」微章');

    // 5c. 阅读位置恢复在新版极简三段式复习页正常定位
    viewEl.innerHTML = '';
    viewEl.appendChild(r2Page);
    const targetHeading = phyFresh.querySelector('h2');
    assert.ok(targetHeading);
    const curCourse = ctx.StudySupport.current();
    ctx.StudySupport.savePosition(curCourse, {
      tag: targetHeading.tagName,
      text: targetHeading.textContent.trim(),
      occurrence: 0,
      offset: 0,
      y: 300
    });
    ctx.StudyExperience.onPageRendered();
    await new Promise(r => setTimeout(r, 30));
    assert.ok(scrolls.length > 0, '三段式复习页阅读位置恢复应触发正常滚动');

    // 5d. 英语第 2 轮巩固复习（答错不入旧 reviewQueue，次日自动物理拆分错题回炉 + 间隔实战检验，无硬编码速查卡与底部全文抽屉）
    const C = ctx.CourseContent;
    const engId = 'K:GRAM-0001';
    for (const q of C.questions(engId)) {
      let ans = String(q.answer_id || q.answer);
      if (q.id === 'GRAM-0001-P01') {
        ans = q.option_ids.find(k => k !== String(q.answer_id || q.answer)) || 'A';
      }
      await C.gradeWithAI(engId, q.id, ans, 1);
    }
    assert.equal(ctx.Store.get().reviewQueue.length, 0, '英语 v3.1 新课错题不再写入旧 reviewQueue');
    assert.equal(ctx.Store.get().wrongQuestions.length, 0, '英语 v3.1 新课错题不再写入旧 wrongQuestions');
    C.selfCheck(engId, 'uncertain', 1);
    ctx.advance(1);
    C.retry(engId);
    ctx.CourseUI.open(engId);
    const engR2Page = ctx.Pages.courseStudy.render();
    assert.ok(engR2Page.querySelector('.unified-review-player') && engR2Page.querySelector('.lesson-review-positioning'), '英语第 2 轮有错后应渲染三段式复习播放器');
    assert.equal(engR2Page.querySelector('.lesson-review-banner'), null);
    assert.equal(engR2Page.querySelector('.english-review-aid'), null, '英语复习页不得再渲染硬编码 30 秒速查卡');
    assert.equal(engR2Page.querySelector('details.lesson-review-fulltext'), null, '英语复习页不得再渲染底部原正课全文抽屉');
    assert.equal(engR2Page.querySelector('.lesson-review-prev-wrong'), null, '英语已编入本轮重做的错题不应渲染顶部剧透答案卡');
    const engR2Rem = engR2Page.querySelector('.lesson-review-remediate');
    assert.ok(engR2Rem && engR2Rem.textContent.includes('二、错题重做'), '英语有错题时保留重做区');
    const engRetryQ = engR2Rem && engR2Rem.querySelector('.course-question');
    assert.ok(engRetryQ && engRetryQ.getAttribute('data-question-id') === 'GRAM-0001-P01', '英语第 2 轮错题 GRAM-0001-P01 必须拆分到回炉区');
    assert.ok(engRetryQ && engRetryQ.querySelector('.question-origin-pill.is-wrong-retry') && engRetryQ.querySelector('.question-origin-pill.is-wrong-retry').textContent.includes('上轮错题重做'), '英语重做题必须标出「上轮错题重做」');
    const engR2Fresh = engR2Page.querySelector('.lesson-review-fresh');
    assert.ok(engR2Fresh && engR2Fresh.textContent.includes('三、间隔实战检验'), '英语新题区标题应为「三、间隔实战检验」');
    assert.equal(engR2Fresh.querySelector('[data-question-id="GRAM-0001-P01"]'), null, '英语错题不得残留于间隔实战区');
    assert.ok(engR2Fresh && engR2Fresh.querySelector('.question-origin-pill.is-retest'), '英语第 2 轮间隔实战区必须保留未见复测题');
    assert.ok(engR2Fresh && engR2Fresh.querySelectorAll('fieldset.course-options .answer-option').length >= 4, '英语第 2 轮换题实战选择题必须渲染可勾选选项');

    // 5e. 极简三段式完成页（微立体书卷玉印插画 + 事实胶囊 + 下一节焦点卡，去长段废话）
    ctx.StudyFlow.generate(120, ['physics', 'english'], 'normal');
    ctx.PhysicsUI.openCompletion('physics', 'PHY-BASE-0001', 1);
    const compEl = ctx.Pages.scienceCompletion.render();
    assert.ok(compEl.querySelector('.science-completion-panel.is-minimal-stage'), '完成页应采用极简三段式居中舞台');
    assert.ok(compEl.querySelector('.completion-fact-pill.is-warn'), '有待巩固错题时事实胶囊应清晰标示待巩固态');
    assert.equal(compEl.querySelector('.completion-motivation-note'), null, '极简完成页不得再堆叠冗长激励废话卡');
    assert.ok(compEl.querySelector('.completion-next-strip'), '非专注模式下仍有待做任务时必须渲染下一节焦点卡');
    assert.ok(compEl.querySelectorAll('button').some(b => b.textContent.includes('继续下一节')), '非专注模式完成页必须提供「继续下一节」主按钮');

    // 5f. 设置页开发看板更新检查
    ctx.App.go('settings');
    const rmText = viewEl.textContent;
    assert.ok(!rmText.includes('待定方案') && rmText.includes('实用技巧与速查'), '开发看板应更新为已落地并追踪 tips 覆盖');

    // 5g. 「今天」与「待复习」页彻底去除手动自评卡片与历史 reviewQueue 混入
    const beforeDueCnt = ctx.NavigationUI.dueCourseCount();
    ctx.Engine.addReview({ kind: 'wrongQuestion', title: '历史手动条目', intervalIdx: 0 });
    assert.ok(ctx.Engine.dueReviews().length >= 1);
    assert.equal(ctx.NavigationUI.dueCourseCount(), beforeDueCnt, '历史 reviewQueue 条目不得计入 dueCourseCount');
    const todayEl = ctx.Pages.today.render();
    const todayQuickTile = Array.from(todayEl.querySelectorAll('.nav-quick-tile')).find(el => el.textContent.includes('待复习'));
    assert.ok(todayQuickTile && !todayQuickTile.textContent.includes('词表') && !todayQuickTile.textContent.includes('自评复习'), '今天页待复习磁贴不得显示词表或自评复习');
    const rqEl = ctx.Pages.reviewQueue.render();
    assert.equal(rqEl.querySelector('.nav-old-review-card'), null, '待复习页不得再渲染「原有英语词表复习」手动自评卡');
    assert.ok(!rqEl.textContent.includes('打开完整原复习队列与新增条目'), '待复习页不得再展示手动复习队列入口');
    } finally {
      if (origTips === undefined) delete phyLesson0001.tips;
      else phyLesson0001.tips = origTips;
    }
  });

  await test('6. 化学复习跨源同题去重（lesson/retest vs QBank5）与已缓存未完成复习课自愈', async () => {
    const { ctx } = createSandbox({ includeUnified: true, startIso: '2026-11-19T04:00:00Z' });
    const p05 = ctx.Subjects.newQuestionById('CHEM-BASE-0001-P05');
    const qb23 = ctx.QUESTION_BANK5.by_id['GAOKAO-CHEM-2023-01'];
    assert.ok(p05 && qb23, '应能加载 CHEM-BASE-0001-P05 与 GAOKAO-CHEM-2023-01');
    assert.equal(ctx.LearningEvidence.same(p05, qb23), true, '引号与尾部括号差异不得破坏同题识别');

    const p14 = ctx.Subjects.newQuestionById('CHEM-BASE-0014-P01');
    const qb22 = ctx.QUESTION_BANK5.by_id['GAOKAO-CHEM-2022-04'];
    assert.equal(ctx.LearningEvidence.same(p14, qb22), true, 'LaTeX 与 Unicode 化学式差异不得破坏同题识别');

    const phyT08 = ctx.Subjects.newQuestionById('PHY-THERM-0008-P06');
    const qbPhy09 = ctx.QUESTION_BANK5.by_id['GAOKAO-PHY-2025-09'];
    assert.equal(ctx.LearningEvidence.same(phyT08, qbPhy09), true, '同源真题微调表述应被识别为同题');

    const phyB01 = ctx.Subjects.newQuestionById('PHY-BASE-0001-P01');
    const phyM10 = ctx.Subjects.newQuestionById('PHY-MOD-0010-P05');
    assert.equal(ctx.LearningEvidence.same(phyB01, phyM10), false, '不同题干即使共享来源标注也绝不得误判为同题');

    // 模拟 CHEM-BASE-0001：第 1 轮完成 → 第 2 轮答错 P05 与 P06 → 第 3 轮复习绝不同时出现 P05 与 GAOKAO-CHEM-2023-01
    const chem = ctx.SubjectLearning.get('chemistry');
    ctx.AI.isAIReady = () => true;
    ctx.AI.gradeQuestion = p => Promise.resolve({ ok: true, data: { correct: true, thought: 'ok', solution: 'ok', standard_answer: p.standardAnswer } });
    for (const qid of Array.from(chem.requiredQuestionIds('CHEM-BASE-0001'))) {
      const q = chem.question('CHEM-BASE-0001', qid);
      await chem.gradeWithAI('CHEM-BASE-0001', qid, String(q.answer_id || q.answer), 1);
    }
    assert.equal(chem.conceptReview('CHEM-BASE-0001', 'understood', 1).ok, true);

    ctx.advance(2);
    assert.equal(chem.retry('CHEM-BASE-0001').ok, true);
    const r2Ids = Array.from(chem.requiredQuestionIds('CHEM-BASE-0001'));
    assert.equal(r2Ids.length, 3, '非英语第 2 轮 steady 全对目标抽 3 题');
    assert.ok(r2Ids.every(id => chem.question('CHEM-BASE-0001', id).reviewSource === 'retest'), '已解锁真题均为 easy 热身题时，第 2 轮 steady 应优先抽本课高思维 retest[]，实际=' + r2Ids.join(','));
    assert.ok(new Set(r2Ids.map(id => chem.question('CHEM-BASE-0001', id).type)).size >= 2, '非英语第 2 轮 steady 应保持题型多样化，实际=' + r2Ids.map(id => id + ':' + chem.question('CHEM-BASE-0001', id).type).join(','));
    // 若存在已解锁的主考点 medium/hard 真题，steady 第 2 轮应优先纳入该中高档真题
    const origChemByK6 = ctx.QBank5.byKnowledge;
    ctx.QBank5.byKnowledge = (sid, kid) => {
      if (sid === 'chemistry' && kid === 'CHEM-BASE-0001') {
        return [{ id: 'GAOKAO-CHEM-MOCK-C1-MED', subject: 'chemistry', knowledge_id: 'CHEM-BASE-0001', difficulty: 'medium', type: 'mcq', stem: '模拟已解锁主考点中档物质分类真题', options: ['甲', '乙', '丙', '丁'], answer: 'A', origin: 'sourced', source: '2026福建模拟' }];
      }
      return origChemByK6(sid, kid);
    };
    const c1MedPicked = ctx.Subjects.buildReviewQuestions('chemistry', 'CHEM-BASE-0001', { round: 2, history: [{ round: 1, responses: { 'CHEM-BASE-0001-P03': { correct: true } } }] });
    ctx.QBank5.byKnowledge = origChemByK6;
    assert.ok(c1MedPicked.some(q => q.id === 'GAOKAO-CHEM-MOCK-C1-MED' && q.reviewSource === 'qbank5'), '存在已解锁主考点中高档真题时，第 2 轮 steady 应优先纳入');
    // 构造第 2 轮包含同源真题 P05 与 P06 且答错，验证第 3 轮重做 P05 时绝不重复抽出 GAOKAO-CHEM-2023-01
    const r2Ctx = chem.context('CHEM-BASE-0001');
    r2Ctx.reviewQuestions = [
      Object.assign({}, p05, { reviewSource: 'retest' }),
      Object.assign({}, ctx.Subjects.newQuestionById('CHEM-BASE-0001-P06'), { reviewSource: 'retest' })
    ];
    for (const qid of ['CHEM-BASE-0001-P05', 'CHEM-BASE-0001-P06']) {
      const q = chem.question('CHEM-BASE-0001', qid);
      ctx.AI.gradeQuestion = p => Promise.resolve({ ok: true, data: { correct: false, thought: 't', solution: 's', standard_answer: p.standardAnswer } });
      const ans = q.type === 'mcq' ? 'A' : 'wrong';
      await chem.gradeWithAI('CHEM-BASE-0001', qid, ans, 2);
    }
    assert.equal(chem.conceptReview('CHEM-BASE-0001', 'again', 2).ok, true);

    ctx.advance(1);
    assert.equal(chem.retry('CHEM-BASE-0001').ok, true);
    const r3Ids = Array.from(chem.requiredQuestionIds('CHEM-BASE-0001'));
    assert.ok(r3Ids.includes('CHEM-BASE-0001-P05'), '第 3 轮应保留上轮错题 P05 重做');
    assert.ok(!r3Ids.includes('GAOKAO-CHEM-2023-01'), '第 3 轮绝不得再抽出与 P05 重复的 GAOKAO-CHEM-2023-01');
    for (let i = 0; i < r3Ids.length; i++) {
      for (let j = i + 1; j < r3Ids.length; j++) {
        const qa = chem.question('CHEM-BASE-0001', r3Ids[i]);
        const qb = chem.question('CHEM-BASE-0001', r3Ids[j]);
        assert.equal(ctx.LearningEvidence.same(qa, qb), false, `第 3 轮内出现重复题: ${r3Ids[i]} vs ${r3Ids[j]}`);
      }
    }

    // 模拟旧版已落盘的脏缓存 c.reviewQuestions（含 P05 + P06 + 重复的 GAOKAO-CHEM-2023-01）
    const curCtx = chem.context('CHEM-BASE-0001');
    const qb23Proj = ctx.Subjects.projectQBank5Question(qb23, 'chemistry', 'CHEM-BASE-0001');
    curCtx.reviewQuestions = [
      Object.assign({}, p05, { reviewSource: 'wrong-retry' }),
      Object.assign({}, ctx.Subjects.newQuestionById('CHEM-BASE-0001-P06'), { reviewSource: 'wrong-retry' }),
      qb23Proj
    ];
    const healedIds = Array.from(chem.requiredQuestionIds('CHEM-BASE-0001'));
    assert.ok(healedIds.includes('CHEM-BASE-0001-P05') && healedIds.includes('CHEM-BASE-0001-P06'), '自愈去重应保留原错题重做');
    assert.ok(!healedIds.includes('GAOKAO-CHEM-2023-01'), '自愈去重必须剔除已缓存中的同源重复真题 GAOKAO-CHEM-2023-01');
  });

  await test('7. 化学式与方程式多空填空框自适应加宽、随输入自动撑宽与单位防误判', async () => {
    const { ctx } = createSandbox({ includeUnified: true, startIso: '2026-11-19T04:00:00Z' });
    const chem = ctx.SubjectLearning.get('chemistry');
    // 打开 CHEM-BASE-0001 第 2 轮（含 CHEM-BASE-0001-P06 写过氧化钠与稀盐酸反应方程式）
    const c1 = chem.context('CHEM-BASE-0001');
    c1.round = 2;
    c1.reviewQuestions = [
      Object.assign({}, ctx.Subjects.newQuestionById('CHEM-BASE-0001-P06'), { reviewSource: 'retest' })
    ];
    ctx.LearningUI.openCourse('chemistry', 'CHEM-BASE-0001');
    const page1 = ctx.Pages.subjectStudy.render();
    const p06Sec = page1.querySelector('[data-question-id="CHEM-BASE-0001-P06"]');
    assert.ok(p06Sec, '应渲染 CHEM-BASE-0001-P06');
    const p06Slots = p06Sec.querySelectorAll('.multi-fill-slot');
    assert.equal(p06Slots.length, 2, 'CHEM-BASE-0001-P06 应拆为 2 个空');
    assert.ok(p06Slots[0].classList.contains('is-wide'), '化学方程式空必须使用宽槽位 .is-wide');
    const eqInput = p06Slots[0].querySelector('input.multi-fill-input');
    assert.equal(eqInput.style.width, '100%', '方程式输入框必须占满整行宽');
    assert.ok(p06Slots[1].classList.contains('is-medium'), '第二空（氧化物分类）应使用中宽槽位 .is-medium');

    // 验证化学式多空（CHEM-BASE-0004-P09）输入较长化学式时自动撑宽并升级为 .is-expanded
    const c4 = chem.context('CHEM-BASE-0004');
    c4.round = 2;
    c4.reviewQuestions = [
      Object.assign({}, ctx.Subjects.newQuestionById('CHEM-BASE-0004-P09'), { reviewSource: 'retest' })
    ];
    ctx.LearningUI.openCourse('chemistry', 'CHEM-BASE-0004');
    const page4 = ctx.Pages.subjectStudy.render();
    const p09Sec = page4.querySelector('[data-question-id="CHEM-BASE-0004-P09"]');
    const p09Slots = p09Sec.querySelectorAll('.multi-fill-slot');
    assert.equal(p09Slots.length, 3);
    const fInput = p09Slots[1].querySelector('input.multi-fill-input');
    const initCh = parseInt(fInput.style.width, 10);
    assert.ok(initCh >= 20, '化学式空初始宽度至少 20ch，实际=' + fInput.style.width);
    fInput.value = 'Al3+ + 3H2O = Al(OH)3(胶体) + 3H+';
    fInput.dispatchEvent({ type: 'input', target: fInput });
    assert.ok(p09Slots[1].classList.contains('is-expanded'), '输入较长化学式/方程式时槽位应自动升级为 .is-expanded 整行宽');
    assert.equal(fInput.style.width, '100%');

    // 验证 CHEM-BASE-0010-P03 的 "$20\\%$" 与 BIO-CELL-0013-P03 的 "$\\to$" 不被误判为单位
    ctx.LearningUI.openCourse('chemistry', 'CHEM-BASE-0010');
    const page10 = ctx.Pages.subjectStudy.render();
    const p10Sec = page10.querySelector('[data-question-id="CHEM-BASE-0010-P03"]');
    assert.ok(p10Sec, '应渲染 CHEM-BASE-0010-P03');
    assert.equal(p10Sec.querySelectorAll('.multi-fill-unit').length, 0, '比较数值 $20\\%$ 不得被误渲染为单位标签');

    const bioQ = ctx.Subjects.newQuestionById('BIO-CELL-0013-P03');
    assert.ok(bioQ && bioQ.stem.includes('\\to'), '应加载含 $\\to$ 的 BIO-CELL-0013-P03');
    c1.reviewQuestions = [Object.assign({}, bioQ, { reviewSource: 'retest' })];
    ctx.LearningUI.openCourse('chemistry', 'CHEM-BASE-0001');
    const pageArrow = ctx.Pages.subjectStudy.render();
    const arrowSec = pageArrow.querySelector('[data-question-id="BIO-CELL-0013-P03"]');
    assert.ok(arrowSec, '应渲染 BIO-CELL-0013-P03');
    assert.equal(arrowSec.querySelectorAll('.multi-fill-unit').length, 0, '流程箭头 $\\to$ 不得被误渲染为单位标签');
  });

  await test('8. 物理复习屏蔽基础 PHYSICS_CHECKS、优先高思维 retest[]、旧题热升级、同 ID 换题同步与学情快照诊断字段', async () => {
    const { ctx } = createSandbox({ includeUnified: true, startIso: '2026-11-19T04:00:00Z' });
    const phy = ctx.SubjectLearning.get('physics');
    const kid = 'PHY-BASE-0001';
    ctx.AI.isAIReady = () => true;
    ctx.AI.gradeQuestion = p => Promise.resolve({ ok: true, data: { correct: true, thought: 'ok', solution: 'ok', standard_answer: p.standardAnswer } });

    // 第 1 轮全对结课 → 第 2 轮优先抽取 retest[]，绝不抽基础口算 PHYSICS_CHECKS（PC-PHY-*）
    for (const qid of Array.from(phy.requiredQuestionIds(kid))) {
      const q = phy.question(kid, qid);
      await phy.gradeWithAI(kid, qid, String(q.answer_id || q.answer), 1);
    }
    assert.equal(phy.conceptReview(kid, 'understood', 1).ok, true);

    ctx.advance(2);
    assert.equal(phy.retry(kid).ok, true);
    const r2Ids = Array.from(phy.requiredQuestionIds(kid));
    assert.ok(r2Ids.length >= 2 && r2Ids.every(id => phy.question(kid, id).reviewSource === 'retest'), '第 2 轮必须优先抽取 retest[] 而非基础独立检测题');
    assert.ok(r2Ids.every(id => !id.startsWith('PC-PHY-')), '第 2 轮不得抽出基础 PHYSICS_CHECKS');
    for (const qid of r2Ids) {
      const q = phy.question(kid, qid);
      await phy.gradeWithAI(kid, qid, String(q.answer_id || q.answer), 2);
    }
    // 耗尽全部 retest 后进入第 3 轮：依然不得落入基础口算 PHYSICS_CHECKS（PC-PHY-*）
    const curR2Ctx = phy.context(kid);
    for (const rq of ctx.Subjects.retestQuestionsForLesson('physics', kid)) {
      if (!curR2Ctx.responses[rq.id]) {
        curR2Ctx.responses[rq.id] = { correct: true, graded: true, review: 'understood', at: new Date().toISOString() };
      }
    }
    assert.equal(phy.conceptReview(kid, 'understood', 2).ok, true);

    ctx.advance(5);
    assert.equal(phy.retry(kid).ok, true);
    const r3Ids = Array.from(phy.requiredQuestionIds(kid));
    assert.equal(r3Ids.length, 2, '第 3 轮应抽取 2 道题');
    assert.ok(r3Ids.every(id => !id.startsWith('PC-PHY-')), '第 3 轮不得抽出已屏蔽的基础口算 PHYSICS_CHECKS，实际=' + r3Ids.join(','));
    // 历史已完成轮次中的 PC-PHY-* 题目仍可通过 question(kid, qid) 只读回看，不破坏旧存档
    const histPc = phy.question(kid, 'PC-PHY-BASE-0001-1');
    assert.ok(histPc && histPc.id === 'PC-PHY-BASE-0001-1', '历史已做过的 PC-PHY 题目仍须支持只读回看');

    // 模拟未作答的 physics-check 在更高优先级 retest 出现时自动热升级为新 retest
    const { ctx: ctxUp } = createSandbox({ includeUnified: true, startIso: '2026-11-23T04:00:00Z' });
    const phyUp = ctxUp.SubjectLearning.get('physics');
    const cUp = phyUp.context(kid);
    cUp.round = 5;
    cUp.completedAt = '';
    cUp.history = [{ round: 1, completedAt: '2026-11-20T04:00:00Z', responses: { 'PHY-BASE-0001-P01': { correct: true }, 'PHY-BASE-0001-P02': { correct: true }, 'PHY-BASE-0001-P03': { correct: true }, 'PHY-BASE-0001-P04': { correct: true }, 'PHY-BASE-0001-P05': { correct: true } } }];
    cUp.reviewQuestions = [
      { id: 'PC-PHY-BASE-0001-1', question_id: 'PC-PHY-BASE-0001-1', knowledge_id: kid, subject: 'physics', type: 'mcq', prompt: '研究客机飞行时间', options: ['合理', '不合理'], option_ids: ['A', 'B'], answer: 'A', answer_id: 'A', reviewSource: 'physics-check' },
      { id: 'PC-PHY-BASE-0001-2', question_id: 'PC-PHY-BASE-0001-2', knowledge_id: kid, subject: 'physics', type: 'fill', prompt: '骑手相对速度', answer: '6 m/s', accepted: ['6'], reviewSource: 'physics-check' }
    ];
    const upToRetest = Array.from(phyUp.requiredQuestionIds(kid));
    assert.ok(upToRetest.includes('PHY-BASE-0001-P06') && (upToRetest.includes('PHY-BASE-0001-P08') || upToRetest.includes('PHY-BASE-0001-P07')), '未作答的基础独立检测应自动热升级为新扩充的高思维 retest[]，实际=' + upToRetest.join(','));

    // 模拟进行中且未作答的第 2 轮已缓存旧版同 ID 题目（如 MATH-LOGIC-0002-P02/P03 原位替换升级），刷新后自动同步最新题干与答案
    const mathUp = ctxUp.SubjectLearning.get('math');
    const mKid = 'MATH-LOGIC-0002';
    const mCtx = mathUp.context(mKid);
    mCtx.round = 2;
    mCtx.completedAt = '';
    mCtx.responses = {};
    mCtx.drafts = {};
    mCtx.reviewQuestions = [
      { id: 'MATH-LOGIC-0002-P02', question_id: 'MATH-LOGIC-0002-P02', knowledge_id: mKid, subject: 'math', type: 'mcq', prompt: '旧版简单题干 1<=x<=3', stem: '旧版简单题干 1<=x<=3', options: ['a>3', 'a>=3'], answer: 'B', reviewSource: 'retest' },
      { id: 'MATH-LOGIC-0002-P03', question_id: 'MATH-LOGIC-0002-P03', knowledge_id: mKid, subject: 'math', type: 'open', prompt: '旧版幂集简单题', stem: '旧版幂集简单题', answer: '旧答案', reviewSource: 'retest' }
    ];
    const syncedMathQs = mathUp.reviewQuestions(mKid);
    assert.equal(syncedMathQs.length, 2);
    assert.ok(syncedMathQs[0].prompt.includes('2m - 1'), '未作答同 ID 缓存题应热同步为新版含参空集+开闭区间题干');
    assert.equal(syncedMathQs[0].answer, 'C', '未作答同 ID 缓存题答案应同步为 C');
    assert.ok(syncedMathQs[1].prompt.includes('对称子集'), '未作答同 ID 简答题应热同步为新版对称子集题干');

    // 已作答或有草稿后整轮冻结。上一组已验证无作答时才同步新题面。
    mCtx.reviewQuestions = [
      { id: 'MATH-LOGIC-0002-P02', question_id: 'MATH-LOGIC-0002-P02', knowledge_id: mKid, subject: 'math', type: 'mcq', prompt: '旧版简单题干 1<=x<=3', stem: '旧版简单题干 1<=x<=3', options: ['a>3', 'a>=3'], answer: 'B', reviewSource: 'retest' },
      { id: 'MATH-LOGIC-0002-P03', question_id: 'MATH-LOGIC-0002-P03', knowledge_id: mKid, subject: 'math', type: 'open', prompt: '旧版幂集简单题', stem: '旧版幂集简单题', answer: '旧答案', reviewSource: 'retest' }
    ];
    mCtx.responses = { 'MATH-LOGIC-0002-P02': { correct: true, graded: true, value: 'B', snapshot: { prompt: '旧版简单题干 1<=x<=3' } } };
    mCtx.drafts = { 'MATH-LOGIC-0002-P03': '旧题草稿' };
    const replacedQs = mathUp.reviewQuestions(mKid);
    assert.ok(replacedQs[0].prompt.includes('旧版简单题干') && replacedQs[1].prompt.includes('旧版幂集'), '有进度时保留本轮实际题面');
    assert.equal(mCtx.responses['MATH-LOGIC-0002-P02'].value, 'B', '保留已提交答案');
    assert.equal(mCtx.drafts['MATH-LOGIC-0002-P03'], '旧题草稿', '保留未提交内容');
    assert.deepEqual(Array.from(mathUp.unansweredRequiredIds(mKid)), ['MATH-LOGIC-0002-P03'], '只剩草稿题待提交');

    // 已在新题面上作答的记录（快照题干 = 新题干）不得被误清
    const newP02 = ctxUp.Subjects.newQuestionById('MATH-LOGIC-0002-P02');
    mCtx.reviewQuestions[0] = Object.assign({}, mCtx.reviewQuestions[0], { prompt: '再次模拟缓存旧题干', stem: '再次模拟缓存旧题干' });
    mCtx.responses = { 'MATH-LOGIC-0002-P02': { correct: true, graded: true, value: 'C', at: '2026-11-23T09:57:49.045Z', submittedAt: '2026-11-23T09:57:49.045Z', snapshot: { prompt: newP02.prompt } } };
    mathUp.reviewQuestions(mKid);
    assert.ok(mCtx.responses['MATH-LOGIC-0002-P02'], '在新题面上的作答必须保留');

    // 验证「误触 / 蒙对？改记为错题」markWrong：把判对的 mcq 改为错题，同步更新 attempts[]、Wrongbook 并安排明日巩固复习
    const mwRes = mathUp.markWrong(mKid, 'MATH-LOGIC-0002-P02', 2, 'accidental');
    assert.equal(mwRes.ok, true, 'markWrong 应返回 ok');
    assert.equal(mCtx.responses['MATH-LOGIC-0002-P02'].correct, false, 'markWrong 后应记为错题');
    assert.equal(mCtx.responses['MATH-LOGIC-0002-P02'].review, 'again', 'markWrong 后应进入再巩固状态');
    assert.equal(mCtx.responses['MATH-LOGIC-0002-P02'].markedWrongManually, true);
    const mwAttempts = ctxUp.Store.get().attempts.filter(a => (a.questionId || a.question_id) === 'MATH-LOGIC-0002-P02');
    assert.ok(mwAttempts.length > 0 && mwAttempts[mwAttempts.length - 1].correct === false, 'attempts[] 应同步修正为答错');
    assert.ok(ctxUp.Wrongbook.collect().some(w => w.questionId === 'MATH-LOGIC-0002-P02'), '统一错题本应自动收录改记的错题');

    // 已完成但未到期的 v3.1 课程（如刚结课间隔 +45 天）应提供「用新题加练一轮」主动开启新一轮
    const { ctx: uiCtx } = createSandbox({ includeUnified: true, withUi: true, startIso: '2026-11-23T04:00:00Z' });
    const uiPhy = uiCtx.SubjectLearning.get('physics');
    const doneCtx = uiPhy.context(kid);
    doneCtx.round = 5;
    doneCtx.completedAt = '2026-11-23T03:48:51.028Z';
    doneCtx.dueDate = '2027-01-07';
    doneCtx.responses = { 'PHY-BASE-0001-P04': { correct: true }, 'PC-PHY-BASE-0001-1': { correct: true }, 'PC-PHY-BASE-0001-2': { correct: true } };
    doneCtx.history = [{ round: 1, completedAt: '2026-11-20T04:00:00Z', responses: { 'PHY-BASE-0001-P01': { correct: true }, 'PHY-BASE-0001-P02': { correct: true }, 'PHY-BASE-0001-P03': { correct: true }, 'PHY-BASE-0001-P04': { correct: true }, 'PHY-BASE-0001-P05': { correct: true } } }];
    uiCtx.LearningUI.openPhysics(kid);
    const doneEl = uiCtx.Pages.physicsStudy.render();
    const extraBtn = doneEl.querySelectorAll('button').find(b => b.textContent === '用新题加练一轮');
    assert.ok(extraBtn, '已完成且未到期的 v3.1 物理课必须渲染「用新题加练一轮」按钮');
    assert.equal(uiPhy.context(kid).round, 5, '仅回看不得自动开启新一轮');
    extraBtn.click();
    await new Promise(r => setTimeout(r, 30));
    assert.equal(uiPhy.context(kid).round, 6, '点击「用新题加练一轮」后应进入第 6 轮');
    const r6Ids = Array.from(uiPhy.requiredQuestionIds(kid));
    assert.ok(r6Ids.includes('PHY-BASE-0001-P06') && (r6Ids.includes('PHY-BASE-0001-P08') || r6Ids.includes('PHY-BASE-0001-P07')), '第 6 轮应立即抽出刚入库的新核心 retest 题，实际=' + r6Ids.join(','));

    // 验证化学第 2 轮错 2+ 题且无额外真题/跨点扩展池时省着抽（临时锁定 question_order 内仅 2 道 retest 与空扩展池，避免随前沿课扩题漂移）
    const chem = ctx.SubjectLearning.get('chemistry');
    const cKid = (ctx.UNIFIED_LESSONS.curriculum.chemistry.order || []).find(id => {
      const reqIds = chem.requiredQuestionIds(id) || [];
      const retIds = (ctx.Subjects.retestQuestionsForLesson('chemistry', id) || []);
      return retIds.length >= 2 && reqIds.length >= 2 && reqIds.some(qid => chem.question(id, qid).type !== 'mcq');
    }) || 'CHEM-BASE-0007';
    const qOrderMap = ctx.UNIFIED_LESSONS.question_order || {};
    const qIdxMap = ctx.UNIFIED_LESSONS.question_index || {};
    const origQOrder = qOrderMap[cKid];
    const origQbByK = ctx.QBank5 && ctx.QBank5.byKnowledge;
    const origQbByU = ctx.QBank5 && ctx.QBank5.byUnlock;
    const routedByUnlockMap = ctx.UNIFIED_LESSONS.routed_by_unlock || null;
    const origRoutedByUnlock = routedByUnlockMap ? routedByUnlockMap[cKid] : undefined;
    try {
      if (Array.isArray(origQOrder)) {
        let keptRetest = 0;
        qOrderMap[cKid] = origQOrder.filter(qid => {
          const rawQ = qIdxMap[qid];
          if (rawQ && rawQ.role === 'retest') {
            keptRetest++;
            return keptRetest <= 2;
          }
          return true;
        });
      }
      if (ctx.QBank5 && typeof origQbByK === 'function') {
        ctx.QBank5.byKnowledge = (s, k) => (s === 'chemistry' && k === cKid) ? [] : origQbByK(s, k);
      }
      if (ctx.QBank5 && typeof origQbByU === 'function') {
        ctx.QBank5.byUnlock = (s, k) => (s === 'chemistry' && k === cKid) ? [] : origQbByU(s, k);
      }
      if (routedByUnlockMap && origRoutedByUnlock !== undefined) {
        routedByUnlockMap[cKid] = [];
      }
      ctx.AI.isAIReady = () => true;
      ctx.AI.gradeQuestion = p => Promise.resolve({ ok: true, data: { correct: false, thought: '强弱电解质判据混淆', solution: 's', standard_answer: p.standardAnswer } });
      const cReqs = Array.from(chem.requiredQuestionIds(cKid));
      for (const qid of cReqs) {
        const qObj = chem.question(cKid, qid);
        const wrongVal = qObj.type === 'mcq' ? (qObj.answer_id === 'A' ? 'B' : 'A') : '错误答案';
        await chem.gradeWithAI(cKid, qid, wrongVal, 1);
      }
      assert.equal(chem.conceptReview(cKid, 'again', 1).ok, true);
      // 验证 exportMobileSnapshot 包含精简错因摘要且无密钥
      const snap = ctx.Store.exportMobileSnapshot();
      const chemSnapResps = snap.payload.subjectLearning.chemistry.contexts[cKid].responses;
      const fillOrOpenId = cReqs.find(id => chem.question(cKid, id).type !== 'mcq') || cReqs[cReqs.length - 1];
      assert.equal(chemSnapResps[fillOrOpenId].wrongValue, '错误答案', '学情快照应保留错题错误作答');
      assert.equal(chemSnapResps[fillOrOpenId].wrongNote, '强弱电解质判据混淆', '学情快照应保留精简 AI 错因摘要');

      ctx.advance(1);
      assert.equal(chem.retry(cKid).ok, true);
      const chemR2 = Array.from(chem.requiredQuestionIds(cKid));
      const chemR2RetestCount = chemR2.filter(id => chem.question(cKid, id).reviewSource === 'retest').length;
      assert.equal(chemR2RetestCount, 1, '第 2 轮已重做 2+ 错题且无额外扩展池时应只配 1 道 retest 留 1 道给第 3 轮');
    } finally {
      if (origQOrder !== undefined) qOrderMap[cKid] = origQOrder;
      if (ctx.QBank5 && origQbByK) ctx.QBank5.byKnowledge = origQbByK;
      if (ctx.QBank5 && origQbByU) ctx.QBank5.byUnlock = origQbByU;
      if (routedByUnlockMap && origRoutedByUnlock !== undefined) {
        routedByUnlockMap[cKid] = origRoutedByUnlock;
      }
    }
  });

  await test('9. 靶向复习正文（reviewBriefs.js）按轮次精准渲染与回退 + 快照精简导出疑惑与追问原文', async () => {
    const { ctx } = createSandbox({ includeUnified: true, withUi: true, startIso: '2026-11-24T02:30:00Z' });
    assert.ok(ctx.REVIEW_BRIEFS && ctx.REVIEW_BRIEFS.by_lesson, 'REVIEW_BRIEFS 应正确加载');
    // 公开版 reviewBriefs.js 为空桩（已脱敏移除真实学生复习讲义），此处注入合成教学夹具验证渲染与回退逻辑
    ctx.REVIEW_BRIEFS.by_lesson['GRAM-0002'] = {
      rounds: {
        '4': {
          level: 'mastery_gap',
          headline: '系动词与宾语补足语的区分',
          lead: '先分辨主干谓语性质，再判断后面的形容词或名词短语修饰对象。',
          doubts_addressed: [
            { question: 'looks bright 为什么是系表结构？', answer: 'look 在此表示感官状态，bright 说明主语特征。' }
          ],
          sections: [
            { title: '主系表与主谓宾补对照', body: '去掉修饰成分后，先确认动词是实义动作还是感官/状态系动词。' }
          ],
          checklist: ['旧字段应被前端忽略']
        }
      }
    };
    ctx.REVIEW_BRIEFS.by_lesson['MATH-LOGIC-0005'] = {
      rounds: {
        '3': {
          level: 'mastery_gap',
          headline: '全称量词与存在量词的否定',
          lead: '先改量词再否结论，对照区间范围检验边界。',
          doubts_addressed: [
            {
              question: '任意与存在交换顺序后有什么区别？',
              answer: '量词顺序决定变量依赖关系：前者取定后后者随之确定。',
              figures: [{ asset: 'assets/figures/math/math-logic-0005-fig1.svg', caption: '双量词半径对照示意' }]
            }
          ],
          sections: [{ title: '量词顺序辨析', body: '逐层展开逻辑含义，对照区间包含关系验证。' }]
        }
      }
    };
    ctx.REVIEW_BRIEFS.by_lesson['MATH-LOGIC-0002'] = {
      rounds: {
        '4': {
          level: 'slip_or_omission',
          headline: '集合端点与空集边界复查',
          lead: '概念已清楚，本轮只核对边界取等与空集情形。',
          reminders: ['列出不等式后逐一检验端点能否取等，并单独核对空集情形。'],
          sections: [{ title: '不应渲染的重讲节', body: 'slip_or_omission 必须屏蔽长重讲。' }]
        }
      }
    };
    ctx.REVIEW_BRIEFS.by_lesson['CHEM-BASE-0002'] = {
      rounds: {
        '2': {
          level: 'mastery_gap',
          headline: '氢氧化铁胶体制备条件辨析',
          lead: '核对饱和氯化铁溶液滴入沸水的制备条件与丁达尔效应本质。',
          doubts_addressed: [
            { question: '制备氢氧化铁胶体为什么必须用沸水？', answer: '加热至沸水可促进铁离子水解生成胶体微粒，且不可长时间持续煮沸以免聚沉。' }
          ],
          sections: [{ title: '胶体制备与稳定条件', body: '向沸水中逐滴加入饱和氯化铁溶液，继续煮沸至溶液呈红褐色即停止加热。' }]
        }
      }
    };
    const enLesson = ctx.UNIFIED_LESSONS.lessons['GRAM-0002'];
    assert.ok(enLesson, 'GRAM-0002 存在');

    // 9a. GRAM-0002 第 4 轮命中 mastery_gap 定制讲义：渲染定位+2A重讲+疑问回应，屏蔽已废除 checklist/drawer
    const r4Node = ctx.PhysicsUI.unifiedReviewRenderer('english', enLesson, {
      round: 4,
      prevSummary: { wrongCount: 1, wrongItems: [] },
      questions: [],
      unansweredCount: 0,
      renderPractice: () => ctx.document.createElement('div')
    });
    assert.ok(r4Node.querySelector('.lesson-review-positioning'), '第 4 轮应渲染一、本轮复习定位');
    assert.equal(r4Node.querySelector('.lesson-review-digest'), null, '不再渲染旧版通用速览 digest');
    assert.ok(r4Node.querySelector('.review-pos-head h2').textContent.includes(ctx.REVIEW_BRIEFS.by_lesson['GRAM-0002'].rounds['4'].headline), '直接用知识问题作标题');
    assert.equal(r4Node.querySelector('.review-diag-pill'), null, '不在课堂公布分型标签');
    assert.equal(r4Node.querySelector('.review-diag-evidence'), null, '不在课堂公布备课证据');
    assert.equal(r4Node.querySelector('.review-reteach-headline'), null, '正文不重复标题');
    const math3 = ctx.PhysicsUI.unifiedReviewRenderer('math', ctx.UNIFIED_LESSONS.lessons['MATH-LOGIC-0005'], {
      round: 3, questions: [], renderPractice: () => ctx.document.createElement('div')
    });
    assert.doesNotMatch(math3.textContent, /doubt-|截图|P0[23]|未掌握|疑问回应|手写附言|Gemini/);
    assert.match(math3.querySelector('.review-doubt-q').textContent, /有什么区别/);
    assert.ok(math3.querySelector('.review-doubt-layout .lesson-figure'), '双量词答疑要能看到半径对照图');
    assert.ok(r4Node.querySelector('.lesson-review-remediate') && r4Node.querySelectorAll('.review-brief-section').length >= 1, 'mastery_gap 应在第二段包含重写正文小节');
    assert.ok(r4Node.querySelector('.review-brief-doubts'), '应渲染针对疑问回应区');
    assert.equal(r4Node.querySelector('.review-brief-checklist'), null, '旧 checklist 字段必须被前端忽略不渲染');
    assert.equal(r4Node.querySelector('.review-brief-ref-drawer'), null, '原课速查抽屉必须已移除');

    // 9b. GRAM-0002 未配置定制讲义且上轮全对的轮次（steady）：跳过第二段，自动顺延为「二、间隔实战检验」
    const gramBriefRounds = Object.keys((ctx.REVIEW_BRIEFS.by_lesson['GRAM-0002'] || {}).rounds || {}).map(Number).filter(Number.isFinite);
    const unmappedRound = (gramBriefRounds.length ? Math.max(...gramBriefRounds) : 4) + 1;
    const rUnmappedNode = ctx.PhysicsUI.unifiedReviewRenderer('english', enLesson, {
      round: unmappedRound,
      prevSummary: { wrongCount: 0, wrongItems: [] },
      questions: [],
      unansweredCount: 0,
      renderPractice: () => ctx.document.createElement('div')
    });
    assert.equal(rUnmappedNode.querySelector('.lesson-review-remediate'), null, `第 ${unmappedRound} 轮 steady 无错题且无重讲时应跳过第二段`);
    assert.match(rUnmappedNode.querySelector('.review-pos-head h2').textContent, /独立练习/);
    assert.ok(rUnmappedNode.querySelector('.lesson-review-fresh h2').textContent === '二、间隔实战检验', '跳过第二段后新题区标题应自动顺延为「二、间隔实战检验」');

    // 9c. MATH-LOGIC-0002 第 4 轮命中 slip_or_omission 精准纠偏：绝不渲染长重讲 sections
    const mathLesson = ctx.UNIFIED_LESSONS.lessons['MATH-LOGIC-0002'];
    const m4Node = ctx.PhysicsUI.unifiedReviewRenderer('math', mathLesson, {
      round: 4,
      prevSummary: { wrongCount: 2, wrongItems: [] },
      questions: [],
      unansweredCount: 0,
      renderPractice: () => ctx.document.createElement('div')
    });
    assert.ok(m4Node.querySelector('.review-reminder-item'), '纯失误轮次给出具体检查动作');
    assert.equal(m4Node.querySelector('.review-reteach-block'), null, 'slip_or_omission 绝不得渲染知识点长重讲');
    assert.equal(m4Node.querySelector('.review-brief-section'), null, 'slip_or_omission 绝不得渲染重写小节');

    // 9d. Store.exportMobileSnapshot 精简导出 studyDoubts 与 questionPrompts（仅用户提问，不导出 AI 长回复，且 studySupport 仍为 undefined）
    const st = ctx.Store.get();
    st.studySupport.courses['english:K:GRAM-0002'] = {
      positions: {},
      doubts: {
        d1: { id: 'd1', quote: 'looks bright 为什么不是状语？', context: 'The study room looks bright.', round: 3, createdAt: '2026-11-24T01:00:00Z', resolvedAt: '' }
      }
    };
    st.studySupport.questionChats['lesson:english:K:GRAM-0002:r3:GRAM-0002-P10'] = {
      at: '2026-11-24T01:05:00Z',
      turns: [
        { role: 'user', content: '这里 on the second floor 为什么不是主语？' },
        { role: 'assistant', content: '绝不应导出到手机快照的超长AI回复内容XYZ123' }
      ]
    };
    ctx.Store.save(true);
    const snap = ctx.Store.exportMobileSnapshot();
    assert.equal(snap.payload.studySupport, undefined, 'studySupport 全量容器仍不得进入手机快照');
    assert.ok(Array.isArray(snap.payload.studyDoubts) && snap.payload.studyDoubts.length === 1, '应精简导出 studyDoubts');
    assert.equal(snap.payload.studyDoubts[0].kid, 'GRAM-0002');
    assert.ok(snap.payload.questionPrompts && snap.payload.questionPrompts['lesson:english:K:GRAM-0002:r3:GRAM-0002-P10'], '应精简导出学生追问原文');
    assert.deepEqual(snap.payload.questionPrompts['lesson:english:K:GRAM-0002:r3:GRAM-0002-P10'].prompts, ['这里 on the second floor 为什么不是主语？']);
    assert.equal(JSON.stringify(snap).includes('绝不应导出到手机快照的超长AI回复内容XYZ123'), false, 'AI 长回复严禁进入手机快照');

    // 9e. 验证 MATH-LOGIC-0003-P02 已升级为德摩根律+端点反转题（非 8-3=5 送分题），且进行中第 2 轮缓存旧题面会自动热替换
    const m3Api = ctx.SubjectLearning.get('math');
    const m3New = ctx.Subjects.newQuestionById('MATH-LOGIC-0003-P02');
    assert.ok(m3New && m3New.origin === 'original' && /\\complement_U A/.test(m3New.prompt || m3New.stem) && /\\complement_U B/.test(m3New.prompt || m3New.stem), 'MATH-LOGIC-0003-P02 应已升级为德摩根律+端点反转新题');
    const m3Ctx = m3Api.context('MATH-LOGIC-0003');
    m3Ctx.round = 2;
    m3Ctx.completedAt = '';
    m3Ctx.responses = {};
    m3Ctx.reviewQuestions = [
      { id: 'MATH-LOGIC-0003-P02', type: 'mcq', prompt: '设全集 $U = \\{1, 2, 3, 4, 5, 6, 7, 8\\}$，集合 $A = \\{1, 3, 5\\}$，则 $\\complement_U A$ 中元素个数为（　　）', options: ['0', '3', '5', '8'], answer: 'C', reviewSource: 'retest' }
    ];
    const m3Hot = m3Api.reviewQuestions('MATH-LOGIC-0003');
    assert.equal(m3Hot[0].id, 'MATH-LOGIC-0003-P02');
    assert.equal(m3Hot[0].answer, 'B', '进行中第 2 轮未答旧热身题应热升级为新题');

    // 9f. 验证 MATH-LOGIC-0003-P07 去掉末尾剧透提示括号属同题微调：保留已有作答、同步最新 rubric，且支持 regrade 原地更新 attempts[] 与清 AI 归因
    const p07Latest = ctx.Subjects.newQuestionById('MATH-LOGIC-0003-P07');
    assert.ok(p07Latest && !/须说明空集情形/.test(p07Latest.prompt || p07Latest.stem), 'MATH-LOGIC-0003-P07 题干不得剧透空集与端点提示');
    m3Ctx.reviewQuestions = [
      Object.assign({}, p07Latest, {
        prompt: (p07Latest.prompt || p07Latest.stem).replace(/。$/, '（须说明空集情形及左右端点的取等依据）。'),
        stem: (p07Latest.prompt || p07Latest.stem).replace(/。$/, '（须说明空集情形及左右端点的取等依据）。'),
        rubric: ['旧细则']
      })
    ];
    const p07At = '2026-11-24T03:30:26.334Z';
    m3Ctx.responses = {
      'MATH-LOGIC-0003-P07': {
        type: 'open', value: 'B=∅得a<=-2; B≠∅得0<=a<=1', at: p07At, submittedAt: p07At,
        correct: false, graded: true, review: 'again', gradingSource: 'ai', reviewExposure: 'unseen',
        aiGrading: { correct: false, score: { earned: 5, total: 8 } }
      }
    };
    ctx.Store.get().attempts.push({
      questionId: 'MATH-LOGIC-0003-P07', question_id: 'MATH-LOGIC-0003-P07',
      knowledgeId: 'MATH-LOGIC-0003', knowledge_id: 'MATH-LOGIC-0003',
      subject: 'math', answer: 'B=∅得a<=-2; B≠∅得0<=a<=1', correct: false, at: p07At, gradingSource: 'ai'
    });
    ctx.Store.get().studySupport.mistakeAttributions['lesson:math:MATH-LOGIC-0003:r2:MATH-LOGIC-0003-P07'] = {
      note: '旧AI归因', source: 'ai', updatedAt: p07At, subject: 'math', kid: 'MATH-LOGIC-0003', round: 2, qid: 'MATH-LOGIC-0003-P07'
    };
    const p07Synced = m3Api.reviewQuestions('MATH-LOGIC-0003');
    assert.ok(m3Ctx.responses['MATH-LOGIC-0003-P07'], '仅删末尾剧透括号不得清除已有作答');
    assert.ok(!/须说明空集情形/.test(p07Synced[0].prompt || p07Synced[0].stem), '应同步为去剧透后的最新题干');
    assert.ok(p07Synced[0].rubric.length === 3, '应同步最新高考评分细则');

    const beforeAttemptCount = ctx.Store.get().attempts.filter(a => (a.questionId || a.question_id) === 'MATH-LOGIC-0003-P07').length;
    ctx.AI.isAIReady = () => true;
    ctx.AI.gradeQuestion = () => Promise.resolve({
      ok: true,
      data: { correct: true, score: { earned: 7, total: 8 }, rubric_results: [], thought: '按高考口径通过', solution: 'ok', standard_answer: 'a<=-2或0<=a<=1', error_attribution: '' }
    });
    const rgRes = await m3Api.gradeWithAI('MATH-LOGIC-0003', 'MATH-LOGIC-0003-P07', m3Ctx.responses['MATH-LOGIC-0003-P07'].value, 2, { regrade: true, forceFullRetry: true });
    assert.equal(rgRes.ok, true);
    assert.equal(m3Ctx.responses['MATH-LOGIC-0003-P07'].correct, true, '重新批改通过后应翻转为正确');
    assert.equal(m3Ctx.responses['MATH-LOGIC-0003-P07'].review, 'understood');
    const afterAttempts = ctx.Store.get().attempts.filter(a => (a.questionId || a.question_id) === 'MATH-LOGIC-0003-P07');
    assert.equal(afterAttempts.length, beforeAttemptCount, 'regrade 应原地更新 attempt，不重复追加');
    assert.equal(afterAttempts[afterAttempts.length - 1].correct, true, 'attempts[] 应同步翻转为正确');
    assert.equal(ctx.Store.get().studySupport.mistakeAttributions['lesson:math:MATH-LOGIC-0003:r2:MATH-LOGIC-0003-P07'], undefined, '重新批改通过后应清理旧的 AI 初归错因');

    // 9g. 已结课轮次（completedAt 非空）同样允许点击「重新批改」，并用最新 rubric 复评通过后自动把 +1 天巩固推进至 +5 天
    m3Ctx.completedAt = '2026-11-24T03:37:47.628Z';
    m3Ctx.dueDate = m3Api.dayKey(1);
    m3Ctx.conceptReview = { value: 'again', at: '2026-11-24T03:37:47.628Z' };
    m3Ctx.responses['MATH-LOGIC-0003-P07'].correct = false;
    m3Ctx.responses['MATH-LOGIC-0003-P07'].review = 'again';
    m3Ctx.responses['MATH-LOGIC-0003-P02'] = { type: 'mcq', value: 'B', correct: true, graded: true, review: 'understood', at: p07At, reviewExposure: 'unseen' };
    let seenRubricInRegrade = null;
    ctx.AI.gradeQuestion = (gp) => {
      seenRubricInRegrade = gp.rubric;
      return Promise.resolve({
        ok: true,
        data: { correct: true, score: { earned: 8, total: 8 }, rubric_results: [], thought: '通过', solution: 'ok', standard_answer: 'ok', error_attribution: '' }
      });
    };
    const rgDoneRes = await m3Api.gradeWithAI('MATH-LOGIC-0003', 'MATH-LOGIC-0003-P07', m3Ctx.responses['MATH-LOGIC-0003-P07'].value, 2, { regrade: true, forceFullRetry: true });
    assert.equal(rgDoneRes.ok, true);
    assert.ok(Array.isArray(seenRubricInRegrade) && seenRubricInRegrade.some(x => /不要求额外文字说明/.test(x)), '已结课轮次重新批改必须使用最新题库 rubric');
    assert.equal(m3Ctx.completedAt, '2026-11-24T03:37:47.628Z', '已结课轮次重新批改不得撤销已完成状态');
    assert.equal(m3Ctx.conceptReview.value, 'understood', '全部改判通过后应同步为 understood');
    assert.equal(m3Ctx.dueDate, m3Api.dayKey(5), '第 2 轮全部通过后应自动把下次复习从 +1 天推进至 +5 天');

    // 9h. MATH-LOGIC-0001 第 3 轮：仅挂靠副知识点的 easy 热身真题让位于本课高思维 retest（P07/P08）；CHEM-BASE-0002 第 2 轮讲义回应“沸水”追问
    const m1Api = ctx.SubjectLearning.get('math');
    const m1Ctx = m1Api.context('MATH-LOGIC-0001');
    m1Ctx.round = 2;
    m1Ctx.completedAt = '2026-11-20T02:14:16.247Z';
    m1Ctx.responses = { 'MATH-LOGIC-0001-P02': { correct: true }, 'MATH-LOGIC-0001-P03': { correct: true } };
    m1Ctx.history = [{ round: 1, completedAt: '2026-11-19T02:00:00Z', responses: { 'MATH-LOGIC-0001-P01': { correct: true }, 'MATH-LOGIC-0001-P05': { correct: true }, 'MATH-LOGIC-0001-P06': { correct: true } } }];
    assert.equal(m1Api.retry('MATH-LOGIC-0001').ok, true);
    const m1R3 = Array.from(m1Api.requiredQuestionIds('MATH-LOGIC-0001'));
    assert.ok(m1R3.includes('MATH-LOGIC-0001-P07') && m1R3.includes('MATH-LOGIC-0001-P08'), 'MATH-LOGIC-0001 第 3 轮应优先抽取本课高思维 P07/P08，实际=' + m1R3.join(','));
    const chem2Lesson = ctx.UNIFIED_LESSONS.lessons['CHEM-BASE-0002'];
    const c2Node = ctx.PhysicsUI.unifiedReviewRenderer('chemistry', chem2Lesson, {
      round: 2, prevSummary: { wrongCount: 1, wrongItems: [] }, questions: [], unansweredCount: 0,
      renderPractice: () => ctx.document.createElement('div')
    });
    assert.ok(c2Node.querySelector('.review-brief-doubts') && /沸水/.test(c2Node.querySelector('.review-brief-doubts').textContent), 'CHEM-BASE-0002 第 2 轮讲义应回应学生追问“为什么是沸水”');
  });

  await test('10. 易混概念辨析矩阵（distinctions[]）：首学二段收口、大纲收录、聚焦读接入、二轮速览联动与无辨析课留白', async () => {
    const { ctx, doc } = createSandbox({ includeUnified: true, startIso: '2026-11-25T04:30:00Z' });
    const chem3 = ctx.UNIFIED_LESSONS.lessons['CHEM-BASE-0003'];
    assert.ok(chem3 && Array.isArray(chem3.distinctions) && chem3.distinctions.length === 2, 'CHEM-BASE-0003 应包含 2 组整课易混概念辨析');

    // 10a. 首学页：part2 末尾渲染 .lesson-distinctions，每张卡片带 data-read-block="1"，不再渲染旧 .lesson-comparison-table
    ctx.LearningUI.openCourse('chemistry', 'CHEM-BASE-0003');
    const r1Page = ctx.Pages.subjectStudy.render();
    const part2 = r1Page.querySelector('.lesson-part-derivation');
    assert.ok(part2, '首学页必须包含第二部分核心原理区');
    const distSec = part2.querySelector('.lesson-distinctions');
    assert.ok(distSec && distSec.textContent.includes('易混概念辨析'), '第二部分末尾必须渲染易混概念辨析区');
    const cards = distSec.querySelectorAll('.lesson-distinction-card');
    assert.equal(cards.length, 2, 'CHEM-BASE-0003 应渲染 2 张辨析矩阵卡');
    cards.forEach(card => {
      assert.equal(card.getAttribute('data-read-block'), '1', '每张辨析卡必须接入聚焦读步进块');
      assert.ok(card.querySelector('table.lesson-distinction-table thead') && card.querySelectorAll('tbody tr').length >= 4, '辨析卡必须渲染多维表头与维度行');
      assert.ok(card.querySelector('.lesson-distinction-takeaway'), '带 takeaway 的辨析卡必须渲染核心判据栏');
    });
    assert.equal(part2.querySelector('.lesson-comparison-table'), null, '已升级为 distinctions[] 的新课样板不应残留旧两列表');
    const outlineNav = doc.getElementById('lessonOutlineNav');
    assert.ok(outlineNav && outlineNav.textContent.includes('易混概念辨析'), '阅读大纲浮标必须收录易混概念辨析路标');

    // 10b. 无定向复习正文且上轮全对的 steady 轻量复习轮次：极简两段式直入间隔实战，不再堆叠旧 digest
    const chem3BriefRounds = (ctx.REVIEW_BRIEFS && ctx.REVIEW_BRIEFS.by_lesson && ctx.REVIEW_BRIEFS.by_lesson['CHEM-BASE-0003'] && ctx.REVIEW_BRIEFS.by_lesson['CHEM-BASE-0003'].rounds) || {};
    let lightRound = 2;
    while (chem3BriefRounds[String(lightRound)]) lightRound++;
    const rLightNode = ctx.PhysicsUI.unifiedReviewRenderer('chemistry', chem3, {
      round: lightRound, prevSummary: { wrongCount: 0, wrongItems: [] }, questions: [], unansweredCount: 0,
      renderPractice: () => doc.createElement('div')
    });
    assert.equal(rLightNode.querySelector('.lesson-review-digest'), null, '极简三段式不再渲染旧版核心要点速览');
    assert.equal(rLightNode.querySelector('.lesson-review-remediate'), null, 'steady 全对无重讲轮次跳过第二段');
    assert.equal(rLightNode.querySelector('.lesson-review-fresh h2').textContent, '二、间隔实战检验');

    // 10c. 未配置 distinctions[] 的课完全不渲染 .lesson-distinctions
    const chem1 = ctx.UNIFIED_LESSONS.lessons['CHEM-BASE-0001'];
    assert.equal(chem1.distinctions, undefined, '未升级课不应强加 distinctions');
    ctx.LearningUI.openCourse('chemistry', 'CHEM-BASE-0001');
    const r1Plain = ctx.Pages.subjectStudy.render();
    assert.equal(r1Plain.querySelector('.lesson-distinctions'), null, '无 distinctions 的课不得渲染辨析板块');
  });

  await test('11. 英语复习护航与温和爬坡：彻底去除硬编码速查卡、巩固期多题型温和爬坡 + 全对稳固期高档真题优先', async () => {
    const { ctx, doc } = createSandbox({ includeUnified: true, startIso: '2026-11-25T05:00:00Z' });
    const g1 = ctx.UNIFIED_LESSONS.lessons['GRAM-0001'];
    const g2 = ctx.UNIFIED_LESSONS.lessons['GRAM-0002'];
    assert.ok(g1 && g2, 'GRAM-0001 与 GRAM-0002 存在');

    // 11a. 英语巩固与轻量复习均不再渲染硬编码 30 秒速查卡与底层积木速补卡
    const g1R4 = ctx.PhysicsUI.unifiedReviewRenderer('english', g1, {
      round: 4, prevSummary: { wrongCount: 2, wrongItems: [] }, questions: [], unansweredCount: 0,
      renderPractice: () => doc.createElement('div')
    });
    assert.equal(g1R4.querySelector('details.english-review-aid'), null, '已彻底移除硬编码英语 30 秒速查卡');
    assert.equal(g1R4.querySelector('.review-brief-bridge'), null, '已彻底移除底层积木速补卡');
    assert.equal(g1R4.querySelector('details.lesson-review-fulltext'), null, '已彻底移除底部原正课全文抽屉');

    const g1Light = ctx.PhysicsUI.unifiedReviewRenderer('english', g1, {
      round: 2, prevSummary: { wrongCount: 0, wrongItems: [] }, questions: [], unansweredCount: 0,
      renderPractice: () => doc.createElement('div')
    });
    assert.equal(g1Light.querySelector('details.english-review-aid'), null);
    assert.equal(g1Light.querySelector('.lesson-review-remediate'), null, '英语上轮全对且无重讲应跳过第二段');
    assert.equal(g1Light.querySelector('.lesson-review-fresh h2').textContent, '二、间隔实战检验');

    // 11b. 英语巩固轮次（上轮错 2 道 mcq）：优先 unseenRetest 熟词变式 + 题型多样加权（纳入非 mcq） + mcq -> fill -> open 温和爬坡
    const engCtx = {
      round: 4,
      history: [
        { round: 1, completedAt: '2026-11-19T10:00:00Z', responses: { 'GRAM-0001-P01': { correct: true }, 'GRAM-0001-P02': { correct: true }, 'GRAM-0001-P05': { correct: true }, 'GRAM-0001-P06': { correct: true } } },
        { round: 2, completedAt: '2026-11-20T02:00:00Z', responses: { 'GRAM-0001-P03': { correct: true }, 'GRAM-0001-P04': { correct: true } } },
        { round: 3, completedAt: '2026-11-25T04:04:55Z', responses: { 'GRAM-0001-P07': { correct: false, review: 'again' }, 'GRAM-0001-P08': { correct: false, review: 'again' } } }
      ]
    };
    const picked = ctx.Subjects.buildReviewQuestions('english', 'GRAM-0001', engCtx);
    assert.equal(picked[0].id, 'GRAM-0001-P07');
    assert.equal(picked[1].id, 'GRAM-0001-P08');
    const freshPicked = picked.slice(2);
    assert.ok(freshPicked.length >= 2 && freshPicked.every(q => q.reviewSource === 'retest'), '英语巩固期应优先抽取本课 unseenRetest');
    const freshTypeSet = new Set(freshPicked.map(q => q.type));
    assert.ok(freshTypeSet.size >= 2, '英语巩固期题池含多种题型时应避免全同题型连发，实际=' + freshPicked.map(q => q.id + ':' + q.type).join(','));
    for (let i = 1; i < freshPicked.length; i++) {
      const w = t => (t === 'mcq' ? 1 : (t === 'fill' ? 2 : 3));
      assert.ok(w(freshPicked[i - 1].type) <= w(freshPicked[i].type), '新增英语重测题应按 mcq -> fill -> open 温和爬坡排列');
    }

    // 11c. 英语全对稳固期（上轮无错）：优先抽已解锁中高档真题，再补 unseenRetest，且题型多样化
    const origByK = ctx.QBank5.byKnowledge;
    ctx.QBank5.byKnowledge = (sid, kid) => {
      if (sid === 'english' && kid === 'GRAM-0001') {
        return [
          { id: 'GAOKAO-ENG-MOCK-MED', subject: 'english', knowledge_id: 'GRAM-0001', difficulty: 'medium', type: 'fill', stem: 'The library on the hill ____ (remain) quiet all afternoon.', answer: 'remains', origin: 'sourced', source: '2025模拟' }
        ];
      }
      return origByK(sid, kid);
    };
    const engSteadyCtx = {
      round: 3,
      history: [
        { round: 1, completedAt: '2026-11-19T10:00:00Z', responses: { 'GRAM-0001-P01': { correct: true }, 'GRAM-0001-P02': { correct: true } } },
        { round: 2, completedAt: '2026-11-21T10:00:00Z', responses: { 'GRAM-0001-P03': { correct: true, graded: true, reviewExposure: 'unseen' }, 'GRAM-0001-P04': { correct: true, graded: true, reviewExposure: 'unseen' } } }
      ]
    };
    const engSteady = ctx.Subjects.buildReviewQuestions('english', 'GRAM-0001', engSteadyCtx);
    ctx.QBank5.byKnowledge = origByK;
    assert.equal(engSteady.length, 2, '英语第 3 轮全对应抽 2 题');
    assert.ok(engSteady.some(q => q.id === 'GAOKAO-ENG-MOCK-MED' && q.reviewSource === 'qbank5'), '英语全对稳固期应优先纳入已解锁中高档真题');
    assert.ok(new Set(engSteady.map(q => q.type)).size >= 2, '英语全对稳固期应保持题型多样化');
  });

  await test('12. 复习课 v3 全面改造：极简三段式、单步聚焦错题回炉（做一题讲一题）、双轨抽题与语文双栏精简', async () => {
    const { ctx, doc } = createSandbox({ includeUnified: true, startIso: '2026-11-26T05:00:00Z' });
    const chem3 = ctx.UNIFIED_LESSONS.lessons['CHEM-BASE-0003'];
    assert.ok(chem3);
    // 浅拷贝 REVIEW_BRIEFS，避免污染共享缓存
    ctx.REVIEW_BRIEFS = Object.assign({}, ctx.REVIEW_BRIEFS, {
      by_lesson: Object.assign({}, ctx.REVIEW_BRIEFS.by_lesson)
    });

    // 12a. mastery_gap / mixed：验证三段式、2.1 重讲、屏蔽旧字段、单步聚焦回炉与提交后当场展开靶向精讲
    const qRetry1 = { id: 'CHEM-BASE-0003-P01', type: 'mcq', stem: '错题一题干', reviewSource: 'wrong-retry' };
    const qRetry2 = { id: 'CHEM-BASE-0003-P05', type: 'open', stem: '错题二题干', reviewSource: 'wrong-retry' };
    const qFresh1 = { id: 'CHEM-BASE-0003-P08', type: 'fill', stem: '新题一题干', reviewSource: 'retest' };
    ctx.REVIEW_BRIEFS.by_lesson['CHEM-BASE-0003'] = {
      id: 'CHEM-BASE-0003',
      subject: 'chemistry',
      rounds: {
        '3': {
          target_round: 3,
          created_at: '2026-11-26',
          level: 'mixed',
          headline: '电解质电离边界与导电条件局部重讲',
          lead: '先理清化合物身份与熔融导电差异，再逐题回炉上轮错题。',
          diagnosis: [
            { kind: 'gap', point: '将金属单质与水溶液误判为电解质', evidence: '上轮错选铜丝与食盐水' }
          ],
          // 刻意塞入旧字段验证前端一律忽略不渲染
          prerequisite_bridge: [{ title: '已废除速补卡', body: '不应渲染' }],
          recall_prompts: [{ question: '已废除闪回', answer: '不应渲染' }],
          checklist: ['已废除自检清单'],
          sections: [
            {
              title: '两步拆清“身份”与“当前状态”',
              body: '#### 第一步看化合物纯度\n先排除单质与溶液混合物，再看**自身能否电离**。',
              figures: [
                {
                  svg: '<svg viewBox="0 0 120 40" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="4" width="112" height="32" rx="6" fill="#eef6f2"/></svg>',
                  title: '电解质双层判定图',
                  caption: '先看纯净化合物身份，再看自由移动离子条件'
                }
              ]
            }
          ],
          wrong_walkthroughs: [
            {
              question_id: 'CHEM-BASE-0003-P01',
              last_mistake: '把**食盐水溶液**当成了纯净化合物。',
              key_move: '电解质对象只能是纯净化合物，溶液属于混合物直接排除。',
              takeaway: '做题先划掉一切单质与混合物。'
            }
          ],
          doubts_addressed: [
            { question: '液态 HCl 为什么不导电？', answer: '共价化合物液态只有分子，**溶于水才电离**出自由离子。' }
          ]
        },
        '4': {
          target_round: 4,
          created_at: '2026-11-26',
          level: 'slip_or_omission',
          headline: '防错纠偏',
          lead: '主干已掌握，仅需纠正漏写电荷符号。',
          diagnosis: [{ kind: 'slip', point: '电离方程式漏写离子电荷', evidence: '上轮少写了 2+' }],
          reminders: ['写完电离方程式必核左右**电荷守恒**。', '弱电解质一律用可逆号。'],
          // 刻意注入非法 sections 验证前端绝对不渲染长重讲
          sections: [{ title: '不应出现的长重讲', body: 'slip_or_omission 绝不得渲染本节内容。' }],
          wrong_walkthroughs: []
        }
      }
    };

    function makeMockQ(q) {
      const s = doc.createElement('section');
      s.className = 'physics-question';
      s.setAttribute('data-question-id', q.id);
      s.textContent = q.stem;
      return s;
    }

    // 12a-1: 两道错题均未作答 → 聚焦第 1 题（hidden=false）、第 2 题隐藏（hidden=true），无靶向精讲剧透
    const r3Before = ctx.PhysicsUI.unifiedReviewRenderer('chemistry', chem3, {
      round: 3,
      prevSummary: { wrongCount: 2, wrongItems: [{ qid: 'CHEM-BASE-0003-P01', myAnswer: 'A', standardAnswer: 'C' }, { qid: 'CHEM-BASE-0003-P05', myAnswer: '旧答', standardAnswer: '参考' }] },
      questions: [qRetry1, qRetry2, qFresh1],
      responses: {},
      unansweredCount: 3,
      renderQuestion: q => makeMockQ(q)
    });
    assert.equal(r3Before.querySelector('.lesson-review-banner'), null);
    assert.equal(r3Before.querySelector('.review-active-recall'), null, '前端必须忽略旧 recall_prompts');
    assert.equal(r3Before.querySelector('.review-brief-bridge'), null, '前端必须忽略旧 prerequisite_bridge');
    assert.equal(r3Before.querySelector('.review-brief-checklist'), null, '前端必须忽略旧 checklist');
    assert.equal(r3Before.querySelector('.review-brief-ref-drawer'), null);
    assert.equal(r3Before.querySelector('details.lesson-review-fulltext'), null);
    assert.match(r3Before.querySelector('.review-pos-head h2').textContent, /电解质电离边界/);
    assert.doesNotMatch(r3Before.textContent, /上轮错选铜丝与食盐水|将金属单质与水溶液误判为电解质/, '旧数据带诊断也不能在课堂展示');
    assert.ok(r3Before.querySelector('.review-brief-doubts'), '应渲染 doubts_addressed');
    const secH3 = r3Before.querySelector('.review-brief-section h3');
    assert.ok(secH3 && secH3.textContent.startsWith('2.1 '), '2A 重讲小节应从 2.1 编号');
    assert.ok(r3Before.querySelector('.review-brief-section .lesson-figure') && r3Before.querySelector('.review-brief-section strong'));
    const panelsBefore = r3Before.querySelectorAll('.review-retry-panel');
    assert.equal(panelsBefore.length, 2, '所有错题面板必须挂载于 DOM 容器内');
    assert.equal(panelsBefore[0].hidden, false, '初始聚焦第 1 道错题');
    assert.equal(panelsBefore[1].hidden, true, '第 2 道错题初始用 hidden 隐藏');
    assert.equal(r3Before.querySelector('.review-wrong-walkthrough'), null, '提交前不得展示靶向精讲');
    assert.equal(r3Before.querySelector('.lesson-review-fresh').querySelector('[data-question-id="CHEM-BASE-0003-P01"]'), null, '错题不得出现在间隔实战区');
    assert.ok(r3Before.querySelector('.lesson-review-fresh').querySelector('[data-question-id="CHEM-BASE-0003-P08"]'), '新题应在间隔实战区');

    // 点击「进入下一道错题 →」切换至第 2 道，且再次重绘保持聚焦索引不重置
    const nextBtn = panelsBefore[0].querySelector('.review-retry-next-btn');
    assert.ok(nextBtn && nextBtn.textContent.includes('下一道错题'));
    nextBtn.click();
    assert.equal(panelsBefore[0].hidden, true, '点击下一道错题后第 1 题应隐藏');
    assert.equal(panelsBefore[1].hidden, false, '点击下一道错题后第 2 题应显现');
    assert.ok(r3Before.querySelector('.review-retry-stepper-title').textContent.includes('第 2 / 2 题'));

    r3Before.querySelector('.review-practice-jump').click();
    assert.equal(panelsBefore[0].hidden, false, '页首入口激活第一道未完成的错题');
    assert.equal(panelsBefore[1].hidden, true, '另一个面板保持隐藏');
    nextBtn.click();
    // 12a-2: 模拟两道错题均已提交后 App.rerender() → 保持停留在第 2 题，两道题下方均已展开靶向精讲（P01 命中定制、P05 走兜底回望），末题出现「回炉已完成 · 进入间隔实战 ↓」
    const r3After = ctx.PhysicsUI.unifiedReviewRenderer('chemistry', chem3, {
      round: 3,
      prevSummary: { wrongCount: 2, wrongItems: [{ qid: 'CHEM-BASE-0003-P01', myAnswer: 'A', standardAnswer: 'C' }, { qid: 'CHEM-BASE-0003-P05', myAnswer: '旧答', standardAnswer: '参考' }] },
      questions: [qRetry1, qRetry2, qFresh1],
      responses: {
        'CHEM-BASE-0003-P01': { value: 'C', correct: true, graded: true },
        'CHEM-BASE-0003-P05': { value: '新答', correct: false, graded: true }
      },
      unansweredCount: 1,
      renderQuestion: q => makeMockQ(q)
    });
    const panelsAfter = r3After.querySelectorAll('.review-retry-panel');
    assert.equal(panelsAfter[1].hidden, false, '重绘后必须保持缓存的聚焦索引（第 2 题）不被重置');
    const wt1 = panelsAfter[0].querySelector('.review-wrong-walkthrough');
    assert.ok(wt1 && wt1.textContent.includes('易错处') && wt1.textContent.includes('破题关键') && wt1.textContent.includes('下次检查') && wt1.querySelector('strong'), 'P01 提交后应展示定制 wrong_walkthroughs 且支持短加粗');
    const wt2 = panelsAfter[1].querySelector('.review-wrong-walkthrough.is-fallback');
    assert.ok(wt2 && wt2.textContent.includes('上轮作答：旧答') && wt2.textContent.includes('本轮作答：新答'), '无定制 walkthrough 时应展示上轮错答回望摘要');
    const doneBtn = panelsAfter[1].querySelector('.review-retry-done-btn');
    assert.ok(doneBtn && doneBtn.textContent.includes('进入间隔实战'), '全部错题完成后末题应显示进入间隔实战按钮');
    assert.equal(r3After.querySelector('.review-fresh-soft-tip'), null, '错题全部清关后应撤掉未完成柔和提示');

    // 12b. slip_or_omission：定位卡内嵌 reminders[]，绝不渲染长重讲 sections
    const r4Slip = ctx.PhysicsUI.unifiedReviewRenderer('chemistry', chem3, {
      round: 4,
      prevSummary: { wrongCount: 1, wrongItems: [] },
      questions: [qRetry1, qFresh1],
      responses: {},
      unansweredCount: 2,
      renderQuestion: q => makeMockQ(q)
    });
    assert.match(r4Slip.querySelector('.review-pos-head h2').textContent, /防错纠偏/);
    const remItems = r4Slip.querySelectorAll('.lesson-review-positioning .review-reminder-item');
    assert.equal(remItems.length, 2, 'slip_or_omission 应在定位卡内紧凑渲染 reminders[]');
    assert.equal(r4Slip.querySelector('.review-reteach-block'), null, 'slip_or_omission 绝不得渲染 2A 知识点长重讲');
    assert.equal(r4Slip.querySelector('.review-brief-section'), null);

    // 12c. 非英语有错题轮次双轨混搭 + 题型去重（槽位 1 避开上轮错题主体题型，槽位 2 优先跨点综合/中高档真题且避开槽位 1 题型）
    const origMathByK = ctx.QBank5.byKnowledge;
    ctx.QBank5.byKnowledge = (sid, kid) => {
      if (sid === 'math' && kid === 'MATH-LOGIC-0001') {
        return [
          { id: 'GAOKAO-MATH-MOCK-OPEN', subject: 'math', knowledge_id: 'MATH-LOGIC-0001', difficulty: 'medium', type: 'open', stem: '2025 集合综合证明模拟真题', answer: '参考解答', origin: 'sourced', source: '2025福建模考' },
          { id: 'GAOKAO-MATH-MOCK-MCQ', subject: 'math', knowledge_id: 'MATH-LOGIC-0001', difficulty: 'hard', type: 'mcq', stem: '2025 集合高档单选真题', options: ['A', 'B', 'C', 'D'], answer: 'B', origin: 'sourced', source: '2025福建模考' }
        ];
      }
      return origMathByK(sid, kid);
    };
    const mathWrongCtx = {
      round: 3,
      history: [
        { round: 1, completedAt: '2026-11-19T02:00:00Z', responses: { 'MATH-LOGIC-0001-P01': { correct: true }, 'MATH-LOGIC-0001-P05': { correct: true }, 'MATH-LOGIC-0001-P06': { correct: true } } },
        { round: 2, completedAt: '2026-11-20T02:00:00Z', responses: { 'MATH-LOGIC-0001-P02': { correct: false, review: 'again' } } } // P02 为 mcq
      ]
    };
    const dualPicked = ctx.Subjects.buildReviewQuestions('math', 'MATH-LOGIC-0001', mathWrongCtx);
    ctx.QBank5.byKnowledge = origMathByK;
    assert.equal(dualPicked[0].id, 'MATH-LOGIC-0001-P02', '首位保留上轮错题重做');
    assert.equal(dualPicked.length, 3, '1 道错题 + 2 道双轨新题');
    const slot1 = dualPicked[1], slot2 = dualPicked[2];
    assert.equal(slot1.reviewSource, 'retest', '槽位 1 应来自 unseenRetest 同点换角度再考');
    assert.notEqual(slot1.type, 'mcq', '上轮错题为 mcq，槽位 1 应优先选非 mcq 避重，实际=' + slot1.id + ':' + slot1.type);
    assert.equal(slot2.reviewSource, 'qbank5', '槽位 2 应优先挑已解锁中高档真题/跨点综合');
    assert.notEqual(slot2.type, slot1.type, '槽位 2 应优先选与槽位 1 不同题型的真题，实际 slot1=' + slot1.type + ' slot2=' + slot2.type);

    // 12d. 语文轨 1 双栏复习模式同步精简（左栏定位 + 选段，右栏错题单步回炉 + 间隔实战，无横幅/闪回/底部原课抽屉）
    const chiLesson = ctx.UNIFIED_LESSONS.lessons['CHI-ANC-001'];
    assert.ok(chiLesson && chiLesson.reading_material);
    const chiRetryQ = { id: 'CHI-ANC-001-P01', type: 'mcq', stem: '语文错题1', reviewSource: 'wrong-retry' };
    const chiRetryQ2 = { id: 'CHI-ANC-001-P02', type: 'mcq', stem: '语文错题2', reviewSource: 'wrong-retry' };
    const chiFreshQ = { id: 'CHI-ANC-001-P05', type: 'fill', stem: '语文新题1', reviewSource: 'retest' };
    const chiNode = ctx.PhysicsUI.unifiedReviewRenderer('chinese', chiLesson, {
      round: 2,
      prevSummary: { wrongCount: 2, wrongItems: [] },
      questions: [chiRetryQ, chiRetryQ2, chiFreshQ],
      responses: {},
      unansweredCount: 3,
      doneCount: 0,
      totalCount: 3,
      questionStatuses: [
        { id: 'CHI-ANC-001-P01', state: '' },
        { id: 'CHI-ANC-001-P02', state: '' },
        { id: 'CHI-ANC-001-P05', state: '' }
      ],
      renderQuestion: q => makeMockQ(q)
    });
    assert.ok(chiNode.classList.contains('chinese-dual-classroom'), '语文复习应保持左右分栏双栏课堂');
    assert.equal(chiNode.querySelector('.lesson-review-banner'), null);
    assert.equal(chiNode.querySelector('.review-active-recall'), null);
    assert.equal(chiNode.querySelector('details.lesson-review-fulltext'), null);
    assert.equal(chiNode.querySelector('.review-brief-ref-drawer'), null);
    assert.ok(chiNode.querySelector('.chinese-dual-left .lesson-review-positioning'), '左栏应渲染一、本轮复习定位');
    assert.ok(chiNode.querySelector('.chinese-dual-left .chinese-rm-card'), '左栏应直接保留本课实战选段材料');
    assert.ok(chiNode.querySelector('.chinese-dual-right .review-retry-stage'), '右栏应渲染单步聚焦错题回炉');
    assert.ok(chiNode.querySelector('.chinese-dual-right .lesson-review-fresh'), '右栏应渲染间隔实战检验');
    const chiPanels = chiNode.querySelectorAll('.review-retry-panel');
    assert.equal(chiPanels[0].hidden, false);
    assert.equal(chiPanels[1].hidden, true);
    // 点击右栏顶部第 2 题跳转点应自动切换错题回炉步进条显示第 2 题，并触发 HandwritingPad.redrawAllMounted 重算隐藏面板画布宽度
    let redrawMountedCalls = 0;
    const hwCreateLogs = [];
    const origHwPad = ctx.HandwritingPad;
    ctx.HandwritingPad = {
      create(opts) {
        hwCreateLogs.push(opts);
        const root = doc.createElement('div');
        root.className = 'hw-pad-root';
        return {
          el: root,
          isHandwritingMode: () => true,
          hasInk: () => false,
          setDisabled: () => {},
          clearDraftAfterSubmit: () => {}
        };
      },
      redrawAllMounted() {
        redrawMountedCalls++;
      }
    };
    try {
      const chiDots = chiNode.querySelectorAll('.chinese-q-dot');
      assert.equal(chiDots.length, 3);
      chiDots[1].click();
      await new Promise(r => setTimeout(r, 25));
      assert.equal(chiPanels[0].hidden, true);
      assert.equal(chiPanels[1].hidden, false, '点击语文右栏题号点应自动切步展开对应错题面板');
      assert.ok(redrawMountedCalls >= 1, '错题回炉切步必须调用 HandwritingPad.redrawAllMounted() 重算原 hidden 面板的画布尺寸');

      // 12e. 验证 pages-physics.js 传给 HandwritingPad.create 的按题型/小问数智能高度参数
      const mathApi = ctx.SubjectLearning.get('math');
      const mathCtx = mathApi.context('MATH-LOGIC-0001');
      mathCtx.round = 2;
      mathCtx.reviewQuestions = [
        { id: 'MOCK-OPEN-2', type: 'open', stem: '已知集合 A，完成：（1）求集合 A；（2）由（1）求实数 a 的取值范围。', answer: '参考答案', reviewSource: 'retest' },
        { id: 'MOCK-OPEN-3', type: 'open', stem: '已知函数 f(x)，求：（1）定义域；（2）单调区间；（3）最值。', answer: '参考答案', reviewSource: 'retest' },
        { id: 'MOCK-FILL-1', type: 'fill', stem: '若集合 A 满足条件，则实数 a 的取值范围是 ____。', answer: 'a>1', reviewSource: 'retest' },
        { id: 'MOCK-FILL-2', type: 'fill', stem: '第一空为 ____，第二空为 ____。', answer: '1；2', reviewSource: 'retest' }
      ];
      ctx.LearningUI.openCourse('math', 'MATH-LOGIC-0001');
      ctx.Pages.subjectStudy.render();
      const logOpen2 = hwCreateLogs.find(o => o.draftKey.endsWith(':MOCK-OPEN-2'));
      const logOpen3 = hwCreateLogs.find(o => o.draftKey.endsWith(':MOCK-OPEN-3'));
      const logFill1 = hwCreateLogs.find(o => o.draftKey.endsWith(':MOCK-FILL-1'));
      const logFill2 = hwCreateLogs.find(o => o.draftKey.endsWith(':MOCK-FILL-2'));
      assert.ok(logOpen2 && logOpen2.subQuestionCount === 2, '2 小问且含重复引用（1）的大题应准确识别 subQuestionCount=2，实际=' + (logOpen2 && logOpen2.subQuestionCount));
      assert.ok(logOpen3 && logOpen3.subQuestionCount === 3, '3 小问大题应识别 subQuestionCount=3，实际=' + (logOpen3 && logOpen3.subQuestionCount));
      assert.ok(logFill1 && logFill1.initialHeight === 220, '数学单空填空应传入 initialHeight=220');
      assert.ok(logFill2 && logFill2.initialHeight === undefined && Array.isArray(logFill2.blanks) && logFill2.blanks.length === 2, '多空填空应走多空默认高度而非覆盖 initialHeight=220');
    } finally {
      ctx.HandwritingPad = origHwPad;
    }
  });

  await test('13. Wave B2：按需分步提示 hints[] 展开与第3轮+撤梯、例题轻目录、V4标识与语文3课零重复结课微练', async () => {
    const { ctx } = createSandbox({ includeUnified: true, startIso: '2026-11-27T04:00:00Z' });
    const mathApi = ctx.SubjectLearning.get('math');
    const kid = 'MATH-LOGIC-0001';
    const mathLesson = ctx.UNIFIED_LESSONS.lessons[kid];
    const origPv = mathLesson.practice_version;
    const origExs = mathLesson.examples;
    try {
      // 13a. V4 标识 + >=3 道例题的纯文字轻目录 .lesson-ex-toc
      mathLesson.practice_version = 'v4';
      mathLesson.examples = [
        { title: '正向识别集合关系', problem: '例1题干', answer: '解1' },
        { title: '含参空集边界反推', problem: '例2题干', answer: '解2' },
        { title: '新定义和集综合辨析', problem: '例3题干', answer: '解3' }
      ];
      ctx.LearningUI.openCourse('math', kid);
      const r1Page = ctx.Pages.subjectStudy.render();
      const v4Marks = r1Page.querySelectorAll('.v4-mark');
      assert.equal(v4Marks.length, 0, '课堂不显示编写版本，课程目录单独保留');
      const exToc = r1Page.querySelector('.lesson-ex-toc');
      assert.ok(exToc && exToc.querySelectorAll('.lesson-ex-toc-link').length === 3 && exToc.querySelectorAll('.lesson-ex-toc-sep').length === 2, '例题数>=3 时必须渲染单行纯文字轻目录 .lesson-ex-toc 与 · 分隔符');

      // 课程库目录行同样渲染克制 V4 字标
      ctx.Subjects.select('math');
      const libPage = ctx.Pages.courses.render();
      assert.ok(libPage.querySelector('.v4-mark'), '课程目录中 V4 课程必须展示克制 .v4-mark');

      // 13b. 按需分步提示 hints[]（1/2 → 2/2 持久化 + .is-submitted 隔离 + 提示后答对反馈）
      const mCtx = mathApi.context(kid);
      mCtx.round = 2;
      const qWithHints = {
        id: 'MOCK-HINT-MCQ',
        type: 'mcq',
        stem: '已知集合满足特殊条件，求参数取值范围。',
        options: ['a>0', 'a>=1', 'a<0', 'a<=1'],
        option_ids: ['A', 'B', 'C', 'D'],
        answer: 'B',
        answer_id: 'B',
        reviewSource: 'retest',
        hints: ['先判断区间是否满足 $a > b$ 从而退化为空集。', '再分别列出端点不等式并单独检验取等号。']
      };
      mCtx.reviewQuestions = [qWithHints];
      const mathHintCalls = [];
      const origLearningMath = ctx.LearningUI.math;
      ctx.LearningUI.math = function (root) {
        if (root && root.textContent && root.textContent.includes('$a > b$')) mathHintCalls.push(root.textContent);
        return origLearningMath ? origLearningMath.apply(this, arguments) : undefined;
      };
      try {
      const r2Page = ctx.Pages.subjectStudy.render();
      const qSec = r2Page.querySelector('[data-question-id="MOCK-HINT-MCQ"]');
      assert.ok(qSec && !qSec.classList.contains('is-submitted'), '未提交题不得挂 .is-submitted');
      const trig1 = qSec.querySelector('.q-hint-trigger');
      const panel1 = qSec.querySelector('.q-hint-panel');
      assert.ok(trig1 && trig1.textContent.includes('卡住了？看思路（1/2）'), '初始应渲染单行极轻提示按钮 1/2');
      assert.equal(panel1.hidden, true, '提示面板初始必须收起');

      // 点击第 1 级 → 展开 hints[0]，记录 helpLevel=1，按钮切为 2/2，并实时调用 LearningUI.math 渲染 $a > b$
      trig1.click();
      assert.equal(panel1.hidden, false);
      assert.ok(panel1.textContent.includes('退化为空集'));
      assert.ok(mathHintCalls.length >= 1, '点击动态展开含 $a > b$ 的 hint 必须触发 LearningUI.math 渲染 KaTeX');
      assert.equal(mathApi.getQuestionHelp(kid, 'MOCK-HINT-MCQ'), 1, '点击第 1 级提示必须持久化 helpLevel=1');
      assert.ok(trig1.textContent.includes('再看关键一步（2/2）'));

      // 模拟 App.rerender() 后自动恢复已展开的第 1 级并再次经 LearningUI.math 渲染公式
      const mathCallsBeforeRerender = mathHintCalls.length;
      const r2Rerendered = ctx.Pages.subjectStudy.render();
      const qSec2 = r2Rerendered.querySelector('[data-question-id="MOCK-HINT-MCQ"]');
      assert.equal(qSec2.querySelector('.q-hint-panel').hidden, false, '重绘后必须保持已展开的提示级别');
      assert.ok(mathHintCalls.length > mathCallsBeforeRerender, '重绘恢复已展开的含公式 hint 也必须触发 LearningUI.math');
      const trig2 = qSec2.querySelector('.q-hint-trigger');
      trig2.click();
      assert.equal(mathApi.getQuestionHelp(kid, 'MOCK-HINT-MCQ'), 2, '点击第 2 级提示必须持久化 helpLevel=2');
      assert.ok(qSec2.querySelector('.q-hint-panel').textContent.includes('单独检验取等号'));
      assert.equal(trig2.hidden, true, '2/2 全部展开后应隐藏提示按钮');
      } finally {
        ctx.LearningUI.math = origLearningMath;
      }

      // 提交答对 → 挂 .is-submitted、隐藏提示按钮、显示「提示后答对 · 次日无提示复检」
      const subRes = mathApi.submit(kid, 'MOCK-HINT-MCQ', 'B', 2);
      assert.equal(subRes.ok, true);
      assert.equal(subRes.response.correct, true);
      assert.equal(subRes.response.hint_used, true);
      const r2Submitted = ctx.Pages.subjectStudy.render();
      const qSub = r2Submitted.querySelector('[data-question-id="MOCK-HINT-MCQ"]');
      assert.ok(qSub.classList.contains('is-submitted'), '已提交题必须挂 .is-submitted');
      assert.equal(qSub.querySelector('.q-hint-wrap'), null, '已提交后不再渲染未答提示按钮');
      assert.ok(qSub.querySelector('.q-hint-post-note') && qSub.querySelector('.q-hint-post-note').textContent.includes('提示后答对 · 次日无提示复检'));

      // 13c. 第 3 轮+ steady 稳固轮自动隐藏分步提示（渐隐撤梯）
      mCtx.history = [
        { round: 1, completedAt: '2026-11-25T04:00:00Z', responses: { 'MATH-LOGIC-0001-P01': { correct: true } } },
        { round: 2, completedAt: '2026-11-26T04:00:00Z', responses: { 'MATH-LOGIC-0001-P02': { correct: true } } }
      ];
      mCtx.round = 3;
      mCtx.responses = {};
      mCtx.questionHelp = {};
      mCtx.reviewQuestions = [Object.assign({}, qWithHints, { id: 'MOCK-HINT-R3' })];
      const r3SteadyPage = ctx.Pages.subjectStudy.render();
      const qR3 = r3SteadyPage.querySelector('[data-question-id="MOCK-HINT-R3"]');
      assert.ok(qR3, '第 3 轮 steady 题应正常渲染');
      assert.equal(qR3.querySelector('.q-hint-wrap'), null, '第 3 轮+ steady 稳固轮必须自动隐藏分步提示');

      // 13d. 语文 3 课零重复结课轻入口（CHI-ANC-002 / CHI-READ-001 / CHI-POE-001），file:// 离线自动隐藏，CHI-LOGIC-L01 绝不挂旧 ILA，且状态检测覆盖 classicDiags/classicDiag2/feynmanDiag2/confDiag2
      const chiApi = ctx.SubjectLearning.get('chinese');
      const wbOpenLogs = [];
      const origWbPage = ctx.Pages.chineseWorkbench;
      ctx.Pages.chineseWorkbench = { openTarget: cfg => wbOpenLogs.push(cfg) };
      const origLoc = ctx.location;
      try {
        ctx.location = { protocol: 'http:', hostname: '127.0.0.1' };
        function seedChineseCompleted(ckid) {
          const cc = chiApi.context(ckid);
          cc.round = 1;
          cc.completedAt = '2026-11-27T04:00:00Z';
          cc.dueDate = chiApi.dayKey(2);
          ctx.Store.get().ui.scienceCompletion = { subject: 'chinese', id: ckid, round: 1 };
        }
        // CHI-ANC-002 -> CHI-CLASSIC-C11，验证 classicDiags（一稿）与 classicDiag2（二稿）状态检测修复
        seedChineseCompleted('CHI-ANC-002');
        ctx.Store.get().chineseWorkbench.drafts['CHI-CLASSIC-C11'] = { classicDiags: { 'CHI-CLASSIC-C11-Q01': { score: { earned: 3, total: 4 } } } };
        const compAnc2 = ctx.Pages.scienceCompletion.render();
        const microAnc2 = compAnc2.querySelector('.chinese-micro-entry');
        assert.ok(microAnc2 && microAnc2.textContent.includes('天工开物') && microAnc2.textContent.includes('一稿已存'), 'CHI-ANC-002 结课应渲染《天工开物》微练入口并准确识别 classicDiags 一稿态');
        microAnc2.querySelector('button').click();
        assert.deepEqual(Object.assign({}, wbOpenLogs[wbOpenLogs.length - 1]), { section: 'classical_poetry', itemId: 'CHI-CLASSIC-C11', mode: 'micro', sourceLessonId: 'CHI-ANC-002' });

        ctx.Store.get().chineseWorkbench.drafts['CHI-CLASSIC-C11'].classicDiag2 = { 'CHI-CLASSIC-C11-Q01': { score: { earned: 4, total: 4 } } };
        const compAnc2Done = ctx.Pages.scienceCompletion.render();
        assert.ok(compAnc2Done.querySelector('.chinese-micro-entry').textContent.includes('本微练已完成'), 'classicDiag2 存在时必须识别为已完成');

        // CHI-READ-001 -> CHI-DEEP-D26，验证 confDiag2 状态检测
        seedChineseCompleted('CHI-READ-001');
        ctx.Store.get().chineseWorkbench.drafts['CHI-DEEP-D26'] = { confDiag2: { score: { earned: 8, total: 10 } } };
        const compRead1 = ctx.Pages.scienceCompletion.render();
        const microRead1 = compRead1.querySelector('.chinese-micro-entry');
        assert.ok(microRead1 && microRead1.textContent.includes('新质生产力') && microRead1.textContent.includes('本微练已完成'), 'CHI-READ-001 结课应渲染《新质生产力》微练入口并识别 confDiag2');

        // CHI-POE-001 -> CHI-CLASSIC-C13
        seedChineseCompleted('CHI-POE-001');
        const compPoe1 = ctx.Pages.scienceCompletion.render();
        assert.ok(compPoe1.querySelector('.chinese-micro-entry') && compPoe1.querySelector('.chinese-micro-entry').textContent.includes('燕堂春夜'), 'CHI-POE-001 结课应渲染《燕堂春夜》微练入口');

        // file:// 纯离线态自动隐藏
        ctx.location = { protocol: 'file:', hostname: '' };
        const compOffline = ctx.Pages.scienceCompletion.render();
        assert.equal(compOffline.querySelector('.chinese-micro-entry'), null, 'file:// 纯离线态必须自动隐藏轨 2 微练入口');

        // CHI-LOGIC-L01 绝不挂接逐字重合旧 ILA
        ctx.location = { protocol: 'http:', hostname: '127.0.0.1' };
        seedChineseCompleted('CHI-LOGIC-L01');
        const compLogic1 = ctx.Pages.scienceCompletion.render();
        assert.equal(compLogic1.querySelector('.chinese-micro-entry'), null, 'CHI-LOGIC-L01 绝不得挂微练入口');
        assert.equal(compLogic1.querySelector('.chinese-pair-cta-card'), null, 'CHI-LOGIC-L01 绝不得挂旧 ILA 入口');
      } finally {
        ctx.Pages.chineseWorkbench = origWbPage;
        ctx.location = origLoc;
      }
    } finally {
      if (origPv === undefined) delete mathLesson.practice_version;
      else mathLesson.practice_version = origPv;
      mathLesson.examples = origExs;
    }
  });

  console.log('\n==================================================');
  const failed = results.filter(r => !r.passed);
  console.log(`[review-v2-tips] ${results.length - failed.length}/${results.length} 通过`);
  if (failed.length) process.exit(1);
})();
