#!/usr/bin/env node
/**
 * tools/tests/derivation-readability.cjs
 *
 * 长推导排版可读性升级 + 「聚焦读」步进交互 + KaTeX 标点防孤行回归测试（纯 Node VM 零外部依赖）：
 * 1. MATH-LOGIC-0002 显式结构化排布（#### / - / 1. / > / $$...$$ / **重点** / 本地 SVG 决策树）；
 * 2. 旧版纯散文长推导无损启发式拆轨（多情形递推 / 设问领起 / 第 1-n 步 / 注意批注 / 一是二是 + 结语 / 连续编号段）；
 * 3. LearningUI.math 行内公式与后续中文标点防孤行粘连（.math-punct-glue 幂等性）；
 * 4. 「全览 / 聚焦读」交互（按钮切换、步进条、点选区块、↑/↓ 键盘守卫、不污染 Part 3/5）；
 * 5. 全仓全部 v3.1 统一课程全量渲染冒烟（零异常、零嵌套 .lesson-read-block、英语例句块回归正常）。
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');

function createStyleProxy() {
  const store = Object.create(null);
  return new Proxy({
    setProperty(k, v) { store[k] = String(v == null ? '' : v); },
    getPropertyValue(k) { return store[k] || ''; },
    removeProperty(k) { delete store[k]; }
  }, {
    get(t, p) { return p in t ? t[p] : (store[p] || ''); },
    set(t, p, v) { store[p] = String(v == null ? '' : v); return true; }
  });
}

function matchSimple(el, sel) {
  if (!el || el.nodeType !== 1) return false;
  let rest = String(sel || '').trim();
  if (!rest) return false;
  const tagM = /^([a-zA-Z0-9*-]+)/.exec(rest);
  if (tagM) {
    if (tagM[1] !== '*' && el.tagName !== tagM[1].toUpperCase()) return false;
    rest = rest.slice(tagM[1].length);
  }
  while (rest.length) {
    if (rest[0] === '#') {
      const m = /^#([a-zA-Z0-9_-]+)/.exec(rest);
      if (!m || el.id !== m[1]) return false;
      rest = rest.slice(m[0].length);
    } else if (rest[0] === '.') {
      const m = /^\.([a-zA-Z0-9_-]+)/.exec(rest);
      if (!m || !el.classList.contains(m[1])) return false;
      rest = rest.slice(m[0].length);
    } else if (rest.startsWith(':not(')) {
      const end = rest.indexOf(')');
      if (end < 0) return false;
      const inner = rest.slice(5, end);
      if (matchSimple(el, inner)) return false;
      rest = rest.slice(end + 1);
    } else if (rest[0] === '[') {
      const m = /^\[([a-zA-Z0-9_-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/.exec(rest);
      if (!m) return false;
      const val = el.getAttribute(m[1]);
      if (val == null) return false;
      const exp = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : m[4]);
      if (exp !== undefined && val !== exp) return false;
      rest = rest.slice(m[0].length);
    } else {
      return false;
    }
  }
  return true;
}

function matchSel(el, sel) {
  return String(sel || '').split(',').map(s => s.trim()).filter(Boolean).some(part => {
    const tokens = part.split(/\s+/).filter(Boolean);
    let cur = el, i = tokens.length - 1;
    if (!matchSimple(cur, tokens[i])) return false;
    i--;
    while (i >= 0) {
      if (tokens[i] === '>') {
        i--;
        cur = cur.parentNode;
        if (!cur || !matchSimple(cur, tokens[i])) return false;
        i--;
      } else {
        let anc = cur.parentNode, hit = false;
        while (anc && anc.nodeType === 1) {
          if (matchSimple(anc, tokens[i])) { cur = anc; hit = true; break; }
          anc = anc.parentNode;
        }
        if (!hit) return false;
        i--;
      }
    }
    return true;
  });
}

function createEnv() {
  const docListeners = Object.create(null);
  let activeEl = null;

  function makeText(val) {
    const t = {
      nodeType: 3,
      nodeValue: String(val == null ? '' : val),
      get textContent() { return t.nodeValue; },
      set textContent(v) { t.nodeValue = String(v == null ? '' : v); }
    };
    Object.defineProperties(t, {
      ownerDocument: { value: null, writable: true, enumerable: false, configurable: true },
      parentNode: { value: null, writable: true, enumerable: false, configurable: true },
      nextSibling: {
        get() {
          if (!t.parentNode) return null;
          const idx = t.parentNode.childNodes.indexOf(t);
          return idx >= 0 ? (t.parentNode.childNodes[idx + 1] || null) : null;
        },
        enumerable: false,
        configurable: true
      }
    });
    return t;
  }

  function makeEl(tag) {
    const attrs = Object.create(null);
    const listeners = Object.create(null);
    const clsSet = new Set();
    const childNodes = [];
    const el = {
      nodeType: 1,
      tagName: String(tag || 'DIV').toUpperCase(),
      dataset: {},
      hidden: false,
      disabled: false,
      open: false,
      scrolled: 0,
      get id() { return attrs.id || ''; },
      set id(v) { attrs.id = String(v || ''); },
      get isConnected() {
        let cur = el;
        while (cur) {
          if (cur === bodyEl) return true;
          cur = cur.parentNode;
        }
        return false;
      },
      get className() { return Array.from(clsSet).join(' '); },
      set className(v) {
        clsSet.clear();
        String(v || '').split(/\s+/).filter(Boolean).forEach(k => clsSet.add(k));
      },
      classList: {
        add(...xs) {
          xs.forEach(x => {
            if (!x) return;
            if (/\s/.test(x)) throw new Error('InvalidCharacterError: class token contains whitespace: ' + x);
            clsSet.add(x);
          });
        },
        remove(...xs) { xs.forEach(x => clsSet.delete(x)); },
        toggle(x, force) {
          if (force === undefined) { if (clsSet.has(x)) clsSet.delete(x); else clsSet.add(x); }
          else if (force) clsSet.add(x);
          else clsSet.delete(x);
        },
        contains(x) { return clsSet.has(x); }
      },
      get textContent() { return childNodes.map(c => c.textContent || '').join(''); },
      set textContent(v) {
        childNodes.length = 0;
        if (v != null && v !== '') el.appendChild(makeText(v));
      },
      set innerHTML(v) { el.textContent = v; },
      get innerHTML() { return el.textContent; },
      setAttribute(k, v) {
        attrs[k] = String(v);
        if (k === 'hidden') el.hidden = true;
        if (k === 'disabled') el.disabled = true;
        if (k === 'id') attrs.id = String(v);
      },
      getAttribute(k) { return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null; },
      removeAttribute(k) {
        delete attrs[k];
        if (k === 'hidden') el.hidden = false;
        if (k === 'disabled') el.disabled = false;
      },
      appendChild(ch) {
        if (!ch) return ch;
        if (ch.parentNode) ch.parentNode.removeChild(ch);
        ch.parentNode = el;
        childNodes.push(ch);
        return ch;
      },
      insertBefore(ch, ref) {
        if (!ch) return ch;
        if (ch.parentNode) ch.parentNode.removeChild(ch);
        const idx = ref ? childNodes.indexOf(ref) : -1;
        ch.parentNode = el;
        if (idx >= 0) childNodes.splice(idx, 0, ch);
        else childNodes.push(ch);
        return ch;
      },
      removeChild(ch) {
        const idx = childNodes.indexOf(ch);
        if (idx >= 0) { childNodes.splice(idx, 1); ch.parentNode = null; }
        return ch;
      },
      remove() { if (el.parentNode) el.parentNode.removeChild(el); },
      addEventListener(type, fn) { (listeners[type] || (listeners[type] = [])).push(fn); },
      removeEventListener(type, fn) { if (listeners[type]) listeners[type] = listeners[type].filter(x => x !== fn); },
      dispatchEvent(ev) {
        const e = ev || {};
        if (!e.target) e.target = el;
        e.currentTarget = el;
        if (!e.preventDefault) e.preventDefault = () => { e.defaultPrevented = true; };
        for (const fn of (listeners[e.type] || []).slice()) fn.call(el, e);
      },
      click() {
        if (typeof el.onclick === 'function') el.onclick();
        el.dispatchEvent({ type: 'click', target: el });
      },
      scrollIntoView() { el.scrolled += 1; },
      getBoundingClientRect() { return { top: 120, bottom: 520, left: 0, right: 640, width: 640, height: 400 }; },
      closest(sel) {
        let cur = el;
        while (cur && cur.nodeType === 1) {
          if (matchSel(cur, sel)) return cur;
          cur = cur.parentNode;
        }
        return null;
      },
      querySelectorAll(sel) {
        const out = [];
        function walk(cur) {
          for (const ch of cur.childNodes) {
            if (ch.nodeType !== 1) continue;
            if (matchSel(ch, sel)) out.push(ch);
            walk(ch);
          }
        }
        walk(el);
        return out;
      },
      querySelector(sel) { return el.querySelectorAll(sel)[0] || null; }
    };
    // 与真实 DOM 一致：树指针、循环 getter 与 style 设为不可枚举，防止 Node assert/strict 失败时递归爆内存
    Object.defineProperties(el, {
      ownerDocument: { value: null, writable: true, enumerable: false, configurable: true },
      childNodes: { value: childNodes, writable: true, enumerable: false, configurable: true },
      children: { get() { return childNodes.filter(c => c.nodeType === 1); }, enumerable: false, configurable: true },
      parentNode: { value: null, writable: true, enumerable: false, configurable: true },
      parentElement: { get() { return el.parentNode && el.parentNode.nodeType === 1 ? el.parentNode : null; }, enumerable: false, configurable: true },
      nextSibling: {
        get() {
          if (!el.parentNode) return null;
          const idx = el.parentNode.childNodes.indexOf(el);
          return idx >= 0 ? (el.parentNode.childNodes[idx + 1] || null) : null;
        },
        enumerable: false,
        configurable: true
      },
      firstChild: { get() { return childNodes[0] || null; }, enumerable: false, configurable: true },
      style: { value: createStyleProxy(), writable: true, enumerable: false, configurable: true }
    });
    return el;
  }

  const bodyEl = makeEl('body');
  const ss = Object.create(null);
  const document = {
    body: bodyEl,
    createElement: makeEl,
    createTextNode: makeText,
    createDocumentFragment() { return makeEl('#frag'); },
    get activeElement() { return activeEl; },
    set activeElement(v) { activeEl = v; },
    getElementById(id) { return bodyEl.querySelector('#' + id); },
    querySelector(sel) { return bodyEl.querySelector(sel); },
    querySelectorAll(sel) { return bodyEl.querySelectorAll(sel); },
    addEventListener(type, fn) { (docListeners[type] || (docListeners[type] = [])).push(fn); },
    removeEventListener(type, fn) { if (docListeners[type]) docListeners[type] = docListeners[type].filter(x => x !== fn); },
    dispatchKey(key, extra) {
      const e = Object.assign({ type: 'keydown', key, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } }, extra || {});
      for (const fn of (docListeners.keydown || []).slice()) fn(e);
      return e;
    }
  };

  const sandbox = {
    console, setTimeout, clearTimeout, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Promise,
    document,
    innerHeight: 900,
    getSelection: () => '',
    sessionStorage: {
      getItem: k => (Object.prototype.hasOwnProperty.call(ss, k) ? ss[k] : null),
      setItem: (k, v) => { ss[k] = String(v); },
      removeItem: k => { delete ss[k]; }
    },
    Pages: {
      today: { render: () => makeEl('div') },
      masterplan: { render: () => makeEl('div') },
      records: { render: () => makeEl('div') },
      courses: { render: () => makeEl('div') },
      kb: { openCard: () => {} }
    },
    COURSE: { modules: [] },
    Subjects: { active: () => 'math', registry: { math: { name: '数学' } } },
    SubjectLearning: { get: () => null },
    Store: { get: () => ({ ui: {} }), save() {} }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);

  function load(rel) {
    const full = path.join(root, rel);
    vm.runInContext(fs.readFileSync(full, 'utf8'), ctx, { filename: rel });
  }
  load('js/ui/dom.js');
  load('js/ui/pages-library.js');
  load('js/ui/pages-physics.js');
  load('js/data/unifiedLessons.js');
  return { sandbox, document, bodyEl };
}

function visibleTextWithoutDecorative(node) {
  if (!node) return '';
  if (node.nodeType === 3) return node.nodeValue || '';
  if (node.nodeType === 1 && node.getAttribute('aria-hidden') === 'true') return '';
  return node.childNodes.map(visibleTextWithoutDecorative).join('');
}

const { sandbox, document, bodyEl } = createEnv();
const renderer = sandbox.PhysicsUI.unifiedRenderer;
const lessons = sandbox.UNIFIED_LESSONS.lessons;

// =========================================================================
// 1. 标杆试点课 MATH-LOGIC-0002 显式结构化排布校验
// =========================================================================
{
  const lesson = lessons['MATH-LOGIC-0002'];
  assert.ok(lesson, 'UNIFIED_LESSONS 中必须存在 MATH-LOGIC-0002');
  const player = renderer('math', lesson, () => document.createElement('div'));
  bodyEl.appendChild(player);

  const subheads = player.querySelectorAll('h4.lesson-subheading');
  assert.ok(subheads.length >= 3, 'MATH-LOGIC-0002 应渲染至少 3 个节内小路标 h4.lesson-subheading');
  assert.ok(subheads.some(h => h.textContent.includes('为什么每多一个元素')), '应包含核心设问小路标');

  const keys = player.querySelectorAll('strong.lesson-key');
  assert.ok(keys.length >= 10, 'MATH-LOGIC-0002 应保留并渲染 **关键词** 为 strong.lesson-key');
  assert.ok(keys.some(k => k.textContent.includes('$2^n$')), 'strong.lesson-key 内应完整保留 $2^n$ 公式待 KaTeX 渲染');

  const bullets = player.querySelectorAll('ul.lesson-bullet-list > li.lesson-bullet-item');
  assert.ok(bullets.length >= 8, 'MATH-LOGIC-0002 应将 - 列表渲染为结构化 bullet 卡片');

  const olItems = player.querySelectorAll('ol.lesson-numbered-list > li.lesson-numbered-item');
  assert.equal(olItems.length, 4, 'MATH-LOGIC-0002 四类子集计数结论应渲染为 4 条编号卡片');
  assert.equal(olItems[0].querySelector('.lesson-item-num').textContent, '1');
  assert.equal(olItems[3].querySelector('.lesson-item-num').textContent, '4');

  const formulas = player.querySelectorAll('.lesson-formula-block');
  assert.equal(formulas.length, 1, '独立 $$...$$ 公式应包裹在 .lesson-formula-block 锚点卡中');

  const quotes = player.querySelectorAll('aside.lesson-note-aside.is-quote');
  assert.equal(quotes.length, 2, '两条 > 批注应渲染为 aside.lesson-note-aside.is-quote');

  const branchRails = player.querySelectorAll('.lesson-derivation-rail.is-branches');
  assert.equal(branchRails.length, 1, '“一是……；二是……”极端分支应自动拆轨渲染');

  const figImg = player.querySelector('figure.lesson-figure img');
  assert.ok(figImg && figImg.getAttribute('src') === 'assets/figures/math/MATH-LOGIC-0002-subset-tree.svg', '应嵌入子集翻倍决策树本地 SVG 图');

  player.remove();
}

// =========================================================================
// 2. 无损启发式引擎：还原截图原版纯散文长段，验证零改 JSON 也能自动结构化
// =========================================================================
{
  const rawProseLesson = {
    id: 'TEST-HEURISTIC-0001',
    title: '启发式无损排布测试课',
    intro: '测试引入。',
    positioning: '测试定位。',
    sections: [
      {
        title: '长推理自动拆轨测试',
        body: [
          '要弄清一个有限集合到底能构成多少个子集，不妨先从元素最少的集合开始逐个列举，看子集数量是怎么一步步长出来的：',
          '当集合只有 $1$ 个元素，比如 $A_1=\\{1\\}$ 时，它的子集只有“什么都不装”的 $\\varnothing$ 和“装入 $1$”的 $\\{1\\}$，共 $2 = 2^1$ 个。当加入第 $2$ 个元素变成 $A_2=\\{1, 2\\}$ 时，原本 $A_1$ 的那 $2$ 个子集各自都会面临一次分叉：如果不放进新元素 $2$，就保持原来的 $\\varnothing, \\{1\\}$；如果放进新元素 $2$，就生成 $\\{2\\}, \\{1, 2\\}$。保留原有的一批、添上新元素又生出同样多的一批，子集总数恰好翻了一倍，变成 $2 \\times 2 = 4 = 2^2$ 个。当再加入第 $3$ 个元素变成 $A_3=\\{1, 2, 3\\}$ 时，刚才的 $4$ 个子集同样各自裂变成“不放 $3$”和“放进 $3$”两份，子集总数再次翻倍，变成 $4 \\times 2 = 8 = 2^3$ 个。',
          '为什么每多一个元素，子集总数就会乘以 $2$？我们把这一现象放回一般情形来拆解底层机制：假设有限集 $S=\\{a_1, a_2, \\dots, a_n\\}$ 共含有 $n$ 个互异元素，构造一个子集 $T$ 的全过程，就等同于按顺序对这 $n$ 个元素逐一拍板“放不放进大括号”：第 $1$ 步考察 $a_1$，有“选入 $T$”或“不选入 $T$”这 $2$ 种选法；第 $2$ 步考察 $a_2$，无论前面 $a_1$ 选没选，$a_2$ 同样有“选入”或“不选入”这 $2$ 种独立选法，前两步搭配起来就有 $2 \\times 2 = 4$ 种可能；以此类推，直到第 $n$ 步考察 $a_n$，依然有“选入”或“不选入”这 $2$ 种选法。',
          '注意，只有把这 $n$ 个元素从头到尾全部决定完，一个子集 $T$ 才算真正构造完毕。每一种完整的决策序列都唯一对应 $S$ 的一个子集，既不重复也不遗漏。',
          '$$\\underbrace{2 \\times 2 \\times \\dots \\times 2}_{n\\text{ 个 }2\\text{ 相乘}} = 2^n$$',
          '在这 $2^n$ 种决策方案中，包含两条最特殊的极端分支：一是 $n$ 步全部选择“不选入”，大括号里空无一物，对应的正是空集 $\\varnothing$；二是 $n$ 步全部选择“选入”，所有成员悉数到齐，对应的正是集合 $S$ 本身。把这两条极端分支与“部分元素被提前锁定”的情形单拎出来，就能顺理成章地推出高考最常考的四类子集计数结论：',
          '1. 含 $n$ 个元素的集合，其全部子集总数为 $2^n$ 个。',
          '2. 其真子集总数为 $2^n - 1$ 个：剔除集合本身。',
          '3. 当 $n\\ge 1$ 时，其非空真子集总数为 $2^n - 2$ 个：同时剔除空集与自身。'
        ].join('\n\n')
      }
    ],
    examples: [],
    summary: [],
    pitfalls: []
  };

  const player = renderer('math', rawProseLesson, () => document.createElement('div'));
  const sec = player.querySelector('section.lesson-section');

  const caseRail = sec.querySelector('.lesson-derivation-rail.is-cases');
  assert.ok(caseRail, '三阶“当…时”递推长段应自动拆为 .is-cases 垂直推导轨');
  assert.equal(caseRail.querySelectorAll('li.lesson-rail-item').length, 3, '应准确拆成 3 个递推节点');

  const leadQ = sec.querySelector('p.lesson-lead-question');
  assert.ok(leadQ && leadQ.textContent === '为什么每多一个元素，子集总数就会乘以 $2$？', '段首设问应自动抬升为路标行');

  const stepRail = sec.querySelector('.lesson-derivation-rail.is-steps');
  assert.ok(stepRail, '“第 1 步 / 第 2 步 / 直到第 n 步”应自动拆为 .is-steps 步骤轨');
  assert.equal(stepRail.querySelectorAll('li.lesson-rail-item').length, 3);
  assert.ok(stepRail.querySelector('.lesson-rail-lead'), '步骤轨前导建模句应保留为 .lesson-rail-lead');

  const aside = sec.querySelector('aside.lesson-note-aside');
  assert.ok(aside && aside.querySelector('.lesson-aside-badge'), '“注意，”开头段应降噪为侧边批注框');

  const branchRail = sec.querySelector('.lesson-derivation-rail.is-branches');
  assert.ok(branchRail, '“一是……；二是……”应拆为 .is-branches 分支轨');
  assert.equal(branchRail.querySelectorAll('li.lesson-rail-item').length, 2);
  assert.ok(branchRail.querySelector('.lesson-rail-outro'), '分支后的承上启下句应拆出为 .lesson-rail-outro');

  const numList = sec.querySelector('ol.lesson-numbered-list');
  assert.ok(numList && numList.querySelectorAll('li.lesson-numbered-item').length === 3, '连续 1. / 2. / 3. 段应聚合成编号卡片列');
  assert.ok(numList.querySelectorAll('strong.lesson-item-lead').length >= 2, '冒号前结论头应自动加粗');

  // 文本无损校验：去除装饰徽标与空白后关键句完整保留
  const renderedTxt = visibleTextWithoutDecorative(sec);
  ['保留原有的一批', '逐一拍板', '既不重复也不遗漏', '把这两条极端分支', '剔除集合本身'].forEach(frag => {
    assert.ok(renderedTxt.includes(frag), '无损排布不得丢字，缺失片段: ' + frag);
  });
}

// =========================================================================
// 3. KaTeX 行内公式后中文标点防孤行粘连（.math-punct-glue）
// =========================================================================
{
  const host = document.createElement('div');
  const pInline = document.createElement('p');
  pInline.textContent = '空集 $\\varnothing$；二是集合 $S$ 本身。';
  const pDisp = document.createElement('div');
  pDisp.textContent = '$$2^n$$';
  host.appendChild(pInline);
  host.appendChild(pDisp);

  sandbox.renderMathInElement = function (root) {
    // 模拟 KaTeX 替换：保留与真实 auto-render 一致的 DOM 结构
    pInline.childNodes.length = 0;
    pInline.appendChild(document.createTextNode('空集 '));
    const k1 = document.createElement('span'); k1.className = 'katex'; k1.textContent = '∅';
    pInline.appendChild(k1);
    pInline.appendChild(document.createTextNode('；二是集合 '));
    const k2 = document.createElement('span'); k2.className = 'katex'; k2.textContent = 'S';
    pInline.appendChild(k2);
    pInline.appendChild(document.createTextNode(' 本身。'));

    pDisp.childNodes.length = 0;
    const kd = document.createElement('span'); kd.className = 'katex-display';
    const k3 = document.createElement('span'); k3.className = 'katex'; k3.textContent = '2^n';
    kd.appendChild(k3);
    pDisp.appendChild(kd);
    pDisp.appendChild(document.createTextNode('。'));
  };

  sandbox.LearningUI.math(host);
  const glues = pInline.querySelectorAll('span.math-punct-glue');
  assert.equal(glues.length, 1, '仅有紧随中文标点的行内公式（∅；）应被粘连包裹');
  assert.equal(glues[0].textContent, '∅；', '公式与紧随分号应粘连在同一个 nowrap 容器内');
  assert.equal(pInline.textContent, '空集 ∅；二是集合 S 本身。', '标点粘连后总 textContent 必须完全不变');
  assert.equal(pDisp.querySelectorAll('.math-punct-glue').length, 0, '块级公式 .katex-display 不应被粘连');

  // 幂等性校验：二次调用不会嵌套双层 .math-punct-glue
  sandbox.renderMathInElement = function () {};
  sandbox.LearningUI.math(host);
  assert.equal(pInline.querySelectorAll('span.math-punct-glue').length, 1, '重复调用 LearningUI.math 必须幂等');
}

// =========================================================================
// 4. 「全览 / 聚焦读」步进交互与键盘边界守卫
// =========================================================================
{
  const lesson = lessons['MATH-LOGIC-0002'];
  const player = renderer('math', lesson, () => document.createElement('div'));
  bodyEl.appendChild(player);

  const part2 = player.querySelector('.lesson-part-derivation');
  const modeBtns = part2.querySelectorAll('.lesson-read-mode-btn');
  assert.equal(modeBtns.length, 2, 'Part 2 头部应渲染「全览 / 聚焦读」双态切换按钮');
  const [btnAll, btnFocus] = modeBtns;
  const focusBar = part2.querySelector('.lesson-focus-bar');
  const blocks = part2.querySelectorAll('[data-read-block="1"]');
  assert.ok(blocks.length >= 10, 'MATH-LOGIC-0002 Part 2 应拆出多个可聚焦推导块');
  assert.equal(part2.classList.contains('is-focus-reading'), false, '默认应为全览模式');
  assert.equal(focusBar.hidden, true, '全览模式下步进条应隐藏');

  // 进入聚焦读
  btnFocus.click();
  assert.equal(part2.classList.contains('is-focus-reading'), true, '点击聚焦读后 Part 2 应进入聚焦态');
  assert.equal(focusBar.hidden, false, '聚焦读下步进条应显示');
  assert.equal(blocks[0].classList.contains('is-focus-active'), true, '默认聚焦第 1 块');

  // 按钮下一步
  const [btnPrev, btnNext] = focusBar.querySelectorAll('.lesson-focus-step-btn');
  btnNext.click();
  assert.equal(blocks[1].classList.contains('is-focus-active'), true, '点击下一步应推进至第 2 块');
  assert.equal(blocks[0].classList.contains('is-focus-active'), false);
  assert.ok(focusBar.querySelector('.lesson-focus-counter').textContent.includes('2 / ' + blocks.length));

  // 键盘 ArrowDown / ArrowUp
  const eDown = document.dispatchKey('ArrowDown');
  assert.equal(eDown.defaultPrevented, true, '聚焦模式下 ArrowDown 应推进并阻止默认滚动');
  assert.equal(blocks[2].classList.contains('is-focus-active'), true);

  const eUp = document.dispatchKey('ArrowUp');
  assert.equal(eUp.defaultPrevented, true);
  assert.equal(blocks[1].classList.contains('is-focus-active'), true);

  // 键盘守卫：输入框聚焦或弹窗打开时绝不抢占按键
  const inp = document.createElement('input');
  document.activeElement = inp;
  const eInInput = document.dispatchKey('ArrowDown');
  assert.equal(eInInput.defaultPrevented, false, '输入框聚焦时不得拦截 ArrowDown');
  assert.equal(blocks[1].classList.contains('is-focus-active'), true);
  document.activeElement = null;

  const modal = document.createElement('div');
  modal.id = 'modalBack';
  bodyEl.appendChild(modal);
  const eInModal = document.dispatchKey('ArrowDown');
  assert.equal(eInModal.defaultPrevented, false, '弹窗打开时不得拦截 ArrowDown');
  modal.remove();

  // 点击任意块跳转聚焦
  blocks[5].click();
  assert.equal(blocks[5].classList.contains('is-focus-active'), true, '点击第 6 块应直接切换焦点');

  // 退出聚焦
  btnAll.click();
  assert.equal(part2.classList.contains('is-focus-reading'), false);
  assert.equal(focusBar.hidden, true);
  assert.equal(part2.querySelectorAll('.is-focus-active').length, 0);

  player.remove();
}

// =========================================================================
// 5. 全仓全部 v3.1 统一课程全量渲染冒烟 + CSS 关键规则断言
// =========================================================================
{
  const ids = Object.keys(lessons);
  assert.ok(ids.length >= 300, '期望全仓至少 300 节 v3.1 课，实际 ' + ids.length);
  let totalBlocks = 0, totalRails = 0, totalOl = 0, enSentenceBlocks = 0;
  for (const id of ids) {
    const l = lessons[id];
    const p = renderer(l.subject, l, () => document.createElement('div'));
    const part2 = p.querySelector('.lesson-part-derivation');
    const rbs = part2 ? part2.querySelectorAll('[data-read-block="1"]') : [];
    totalBlocks += rbs.length;
    totalRails += p.querySelectorAll('.lesson-derivation-rail').length;
    totalOl += p.querySelectorAll('ol.lesson-numbered-list').length;
    enSentenceBlocks += p.querySelectorAll('.lesson-sentence-block').length;
    for (const rb of rbs) {
      const parentRb = rb.parentElement && rb.parentElement.closest('[data-read-block="1"]');
      assert.equal(parentRb, null, id + ' 存在嵌套 data-read-block="1"，会导致聚焦读透明度叠乘错误');
    }
  }
  assert.ok(totalRails >= 150, '全仓应自动触发大量无损推导拆轨，实际 ' + totalRails);
  assert.ok(totalOl >= 60, '全仓应自动升格大量编号列表，实际 ' + totalOl);
  assert.ok(enSentenceBlocks >= 50, '英语例句块提升渲染必须保持零回归，实际 ' + enSentenceBlocks);

  const css = fs.readFileSync(path.join(root, 'css/science-reading.css'), 'utf8');
  assert.ok(css.includes('max-width:42em'), 'science-reading.css 应限制正文舒适栏宽 42em');
  assert.ok(css.includes('line-break:strict'), 'science-reading.css 应启用中文标点避头尾禁则');
  assert.ok(css.includes('.math-punct-glue{white-space:nowrap'), 'science-reading.css 应定义 .math-punct-glue');
  assert.ok(css.includes('.lesson-focus-bar[hidden]{display:none!important}'), 'focus-bar 必须带 [hidden] 守卫');

  console.log(`PASS: derivation-readability（覆盖 ${ids.length} 课，共 ${totalBlocks} 推导块 / ${totalRails} 垂直推导轨 / ${totalOl} 编号结论卡 / ${enSentenceBlocks} 英语例句块）`);
}
