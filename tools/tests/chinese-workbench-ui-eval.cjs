/**
 * chinese-workbench-ui-eval.cjs
 *
 * UI -> ChineseEvaluator 联调与重构回归测试：
 * 1. 全 5 处 ChineseEvaluator.evaluate 调用（费曼一/二稿、反诘、作文一/二稿）均携带完整 slice + 显式 version 并跑通真实评估器；
 * 2. deep_reading 费曼二稿 (feynmanDiag2) 与反诘诊断 (diag2) 物理分槽隔离，互不覆盖；
 * 3. renderDiagnosisCard 准确展示 hit/partial/miss、diagnosis、text_evidence、quote_unverified/evidence_unverified、
 *    trigger_word/exploration_hint、isDegraded、flaw_elimination、incremental_score、incremental_review_unavailable；
 * 4. 作文四步支架折叠开关 (state.scaffoldOpen)、二稿上轮漏洞速览、词表浮层无重渲染保焦点；
 * 5. 乱序术语/实虚词/潜台词匹配不再漏配 (renderInlineAnnotatedText)；
 * 6. 文言「点查」模式 (hover) 逐句点击显隐与 .cwb-kw-chip 防误触；
 * 7. 四大板块统一 .cwb-split-page、~38px 顶控带、#cwbDirPanel 分组浮动目录、右栏聚焦页签保活节点及 Esc 关闭。
 */

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.resolve(__dirname, '../..');

let passCount = 0;
let failCount = 0;

async function runTest(name, fn) {
  try {
    await fn();
    console.log('\x1b[32m[PASS]\x1b[0m ' + name);
    passCount++;
  } catch (err) {
    console.error('\x1b[31m[FAIL]\x1b[0m ' + name);
    console.error('       ' + (err.stack || err.message));
    failCount++;
  }
}

function matchesSimple(el, sel) {
  if (!el || !el.tagName) return false;
  sel = sel.trim();
  if (!sel) return false;
  var rest = sel;
  var tagMatch = rest.match(/^([a-zA-Z0-9_-]+)/);
  if (tagMatch && rest.charAt(0) !== '.' && rest.charAt(0) !== '#' && rest.charAt(0) !== '[') {
    var tagPrefix = tagMatch[1];
    rest = rest.slice(tagPrefix.length);
    if (el.tagName.toLowerCase() !== tagPrefix.toLowerCase()) return false;
  }
  while (rest.length > 0) {
    if (rest.charAt(0) === '#') {
      var idEnd = rest.slice(1).search(/[#.\[\]]/);
      var idVal = idEnd >= 0 ? rest.slice(1, idEnd + 1) : rest.slice(1);
      if (el.getAttribute('id') !== idVal) return false;
      rest = idEnd >= 0 ? rest.slice(idEnd + 1) : '';
    } else if (rest.charAt(0) === '.') {
      var clsEnd = rest.slice(1).search(/[#.\[\]]/);
      var clsName = clsEnd >= 0 ? rest.slice(1, clsEnd + 1) : rest.slice(1);
      if (!el.classList.contains(clsName)) return false;
      rest = clsEnd >= 0 ? rest.slice(clsEnd + 1) : '';
    } else if (rest.charAt(0) === '[') {
      var closeIdx = rest.indexOf(']');
      if (closeIdx < 0) return false;
      var expr = rest.slice(1, closeIdx);
      var eqIdx = expr.indexOf('=');
      if (eqIdx >= 0) {
        var aName = expr.slice(0, eqIdx).trim();
        var aVal = expr.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
        if (!el.hasAttribute(aName) || el.getAttribute(aName) !== aVal) return false;
      } else {
        if (!el.hasAttribute(expr.trim())) return false;
      }
      rest = rest.slice(closeIdx + 1);
    } else {
      return false;
    }
  }
  return true;
}

function matchesSelector(el, sel, rootBoundary) {
  if (!el || !el.tagName) return false;
  sel = sel.trim();
  if (sel.indexOf(',') >= 0) {
    return sel.split(',').some(function (sub) { return matchesSelector(el, sub, rootBoundary); });
  }
  var tokens = sel.replace(/\s*>\s*/g, ' > ').trim().split(/\s+/);
  if (tokens.length === 1) return matchesSimple(el, tokens[0]);
  if (!matchesSimple(el, tokens[tokens.length - 1])) return false;
  var cur = el;
  var i = tokens.length - 2;
  while (i >= 0) {
    if (tokens[i] === '>') {
      i--;
      cur = cur.parentNode;
      if (!cur || cur.nodeType !== 1 || !matchesSimple(cur, tokens[i])) return false;
      i--;
    } else {
      var target = tokens[i];
      var foundAncestor = false;
      var anc = cur.parentNode;
      while (anc && anc.nodeType === 1 && anc !== (rootBoundary && rootBoundary.parentNode)) {
        if (matchesSimple(anc, target)) {
          cur = anc;
          foundAncestor = true;
          break;
        }
        anc = anc.parentNode;
      }
      if (!foundAncestor) return false;
      i--;
    }
  }
  return true;
}

class MockDOMNode {
  constructor(tagName) {
    this.tagName = String(tagName || 'DIV').toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.attributes = Object.create(null);
    this.style = Object.create(null);
    this.className = '';
    this._textContent = '';
    this._value = '';
    this.eventListeners = Object.create(null);
    this.hidden = false;
    this.disabled = false;
    this.nodeType = 1;
    this.scrollTop = 0;
    this.scrollLeft = 0;
    this.offsetWidth = 360;
    this.offsetHeight = 200;
    this.clientWidth = 600;
    this.clientHeight = 700;
  }

  get firstChild() {
    return this.children.length > 0 ? this.children[0] : null;
  }

  get textContent() {
    if (this.children.length > 0) {
      return this.children.map(function (c) { return c.textContent; }).join('');
    }
    return this._textContent;
  }
  set textContent(v) {
    this._textContent = String(v == null ? '' : v);
    this.children = [];
  }

  get value() {
    if (this._value !== '') return this._value;
    if (this.tagName === 'TEXTAREA' || this.tagName === 'INPUT') return this._textContent;
    return '';
  }
  set value(v) {
    this._value = String(v == null ? '' : v);
  }

  get classList() {
    var self = this;
    return {
      contains: function (cls) {
        return self.className.split(/\s+/).filter(Boolean).indexOf(cls) >= 0;
      },
      add: function (cls) {
        var arr = self.className.split(/\s+/).filter(Boolean);
        if (arr.indexOf(cls) < 0) arr.push(cls);
        self.className = arr.join(' ');
      },
      remove: function (cls) {
        self.className = self.className.split(/\s+/).filter(function (x) { return x && x !== cls; }).join(' ');
      },
      toggle: function (cls, force) {
        var has = this.contains(cls);
        if (force === undefined ? !has : !!force) this.add(cls);
        else this.remove(cls);
      }
    };
  }

  setAttribute(k, v) {
    this.attributes[k] = String(v);
    if (k === 'hidden') this.hidden = true;
    if (k === 'disabled') this.disabled = true;
  }
  getAttribute(k) {
    return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null;
  }
  hasAttribute(k) {
    return Object.prototype.hasOwnProperty.call(this.attributes, k);
  }
  removeAttribute(k) {
    delete this.attributes[k];
    if (k === 'hidden') this.hidden = false;
    if (k === 'disabled') this.disabled = false;
  }

  appendChild(child) {
    if (!child) return child;
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  removeChild(child) {
    var idx = this.children.indexOf(child);
    if (idx >= 0) {
      this.children.splice(idx, 1);
      child.parentNode = null;
    }
    return child;
  }

  replaceChildren() {
    for (var i = 0; i < this.children.length; i++) this.children[i].parentNode = null;
    this.children = [];
    for (var j = 0; j < arguments.length; j++) {
      if (arguments[j]) this.appendChild(arguments[j]);
    }
  }

  addEventListener(type, handler) {
    if (!this.eventListeners[type]) this.eventListeners[type] = [];
    this.eventListeners[type].push(handler);
  }

  dispatchEvent(evt) {
    evt = evt || {};
    evt.target = evt.target || this;
    evt.currentTarget = this;
    if (!evt.stopPropagation) evt.stopPropagation = function () { evt._stopped = true; };
    if (!evt.preventDefault) evt.preventDefault = function () { evt.defaultPrevented = true; };
    var list = this.eventListeners[evt.type] || [];
    for (var i = 0; i < list.length; i++) {
      list[i].call(this, evt);
    }
    if (!evt._stopped && this.parentNode && typeof this.parentNode.dispatchEvent === 'function') {
      this.parentNode.dispatchEvent(evt);
    }
    return !evt.defaultPrevented;
  }

  click() {
    this.dispatchEvent({ type: 'click', target: this });
  }

  focus() {
    this._focused = true;
  }

  closest(sel) {
    var cur = this;
    while (cur && cur.nodeType === 1) {
      if (matchesSelector(cur, sel)) return cur;
      cur = cur.parentNode;
    }
    return null;
  }

  getBoundingClientRect() {
    return { left: 20, top: 100, right: 200, bottom: 130, width: 180, height: 30 };
  }

  querySelector(sel) {
    var all = this.querySelectorAll(sel);
    return all[0] || null;
  }

  querySelectorAll(sel) {
    var out = [];
    var self = this;
    function walk(node) {
      if (!node || node.nodeType !== 1) return;
      if (matchesSelector(node, sel, self)) out.push(node);
      for (var i = 0; i < (node.children || []).length; i++) {
        walk(node.children[i]);
      }
    }
    walk(this);
    return out;
  }
}

function createHarness() {
  var htmlEl = new MockDOMNode('HTML');
  var bodyEl = new MockDOMNode('BODY');
  var viewMount = new MockDOMNode('DIV');
  viewMount.setAttribute('id', 'view');
  var topbarSlot = new MockDOMNode('DIV');
  topbarSlot.setAttribute('id', 'topbarPageSlot');
  var pageTitle = new MockDOMNode('DIV');
  pageTitle.setAttribute('id', 'pageTitle');
  var pageSub = new MockDOMNode('DIV');
  pageSub.setAttribute('id', 'pageSub');
  bodyEl.appendChild(pageTitle);
  bodyEl.appendChild(pageSub);
  bodyEl.appendChild(topbarSlot);
  bodyEl.appendChild(viewMount);
  htmlEl.appendChild(bodyEl);

  var docListeners = Object.create(null);
  var documentObj = {
    documentElement: htmlEl,
    body: bodyEl,
    createElement: function (tag) { return new MockDOMNode(tag); },
    createTextNode: function (txt) {
      var n = new MockDOMNode('#TEXT');
      n.nodeType = 3;
      n.textContent = String(txt == null ? '' : txt);
      return n;
    },
    getElementById: function (id) { return htmlEl.querySelector('#' + id); },
    querySelector: function (sel) { return htmlEl.querySelector(sel); },
    querySelectorAll: function (sel) { return htmlEl.querySelectorAll(sel); },
    addEventListener: function (type, fn) {
      if (!docListeners[type]) docListeners[type] = [];
      docListeners[type].push(fn);
    },
    dispatchEvent: function (evt) {
      var list = docListeners[evt.type] || [];
      for (var i = 0; i < list.length; i++) list[i].call(documentObj, evt);
    }
  };

  var localStore = Object.create(null);
  var toasts = [];
  var aiCalls = [];
  var mockResponder = null;

  var sandbox = {
    console: console,
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    Date: Date,
    Math: Math,
    JSON: JSON,
    Array: Array,
    Object: Object,
    String: String,
    Number: Number,
    Boolean: Boolean,
    RegExp: RegExp,
    Error: Error,
    Promise: Promise,
    parseInt: parseInt,
    parseFloat: parseFloat,
    isNaN: isNaN,
    document: documentObj,
    localStorage: {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(localStore, k) ? localStore[k] : null; },
      setItem: function (k, v) { localStore[k] = String(v); },
      removeItem: function (k) { delete localStore[k]; }
    },
    UI: {
      toast: function (m) { toasts.push(String(m)); }
    },
    App: {
      rerender: function () {
        renderNow();
      }
    },
    AI: {
      generate: function (messages, opts) {
        aiCalls.push({ messages: messages, opts: opts });
        if (mockResponder) return mockResponder(messages, opts);
        return Promise.resolve({ ok: false, error: 'mock offline' });
      }
    },
    addEventListener: function () {}
  };
  sandbox.window = sandbox;
  sandbox.global = sandbox;
  sandbox.self = sandbox;

  var ctx = vm.createContext(sandbox);

  function loadScript(rel) {
    var code = fs.readFileSync(path.join(rootDir, rel), 'utf8');
    vm.runInContext(code, ctx, { filename: rel });
  }

  loadScript('js/data/chineseWorkbenchData.js');
  loadScript('js/core/store.js');
  ctx.Store.load();
  loadScript('js/core/chinese-evaluator.js');
  loadScript('js/ui/pages-chinese-workbench.js');

  function renderNow() {
    var page = sandbox.Pages.chineseWorkbench;
    var root = page.render();
    viewMount.replaceChildren(root);
    if (typeof page.topbar === 'function') {
      topbarSlot.replaceChildren(page.topbar());
    }
    return root;
  }

  renderNow();

  return {
    sandbox: sandbox,
    document: documentObj,
    view: viewMount,
    topbarSlot: topbarSlot,
    toasts: toasts,
    aiCalls: aiCalls,
    setResponder: function (fn) { mockResponder = fn; },
    setAIEnabled: function (enabled) {
      if (enabled) {
        sandbox.AI = {
          generate: function (messages, opts) {
            aiCalls.push({ messages: messages, opts: opts });
            if (mockResponder) return mockResponder(messages, opts);
            return Promise.resolve({ ok: false, error: 'mock offline' });
          }
        };
      } else {
        sandbox.AI = null;
      }
    },
    render: renderNow
  };
}

function setInputText(el, val) {
  el._value = val;
  el.textContent = val;
  el.dispatchEvent({ type: 'input', target: el });
}

(async function main() {
  console.log('====================================================================');
  console.log('   CHINESE WORKBENCH UI -> EVALUATOR INTEGRATION & REGRESSION       ');
  console.log('====================================================================\n');

  await runTest('1. 全 5 处评估调用携完整 slice + 显式 version 跑通真实 ChineseEvaluator，且 feynmanDiag2 与 diag2 物理隔离', async function () {
    const h = createHarness();

    h.setResponder(function (messages) {
      const userText = messages.map(m => m.content).join('\n');
      const isV2 = userText.indexOf('当前为第 2 稿') >= 0;
      const isEssay = userText.indexOf('思辨') >= 0 || userText.indexOf('人工智能') >= 0 || userText.indexOf('800') >= 0 || userText.indexOf('【自拟标题】') >= 0;
      return Promise.resolve({
        ok: true,
        content: JSON.stringify({
          score: { earned: isEssay ? (isV2 ? 52 : 46) : (isV2 ? 6 : 4), total: isEssay ? 60 : 6 },
          key_points: [
            { point: '核心机制', student_performance: isV2 ? 'hit' : 'partial', analysis: isV2 ? '因果闭环精准' : '仍有缺环' },
            { point: '边界约束', student_performance: 'miss', analysis: '未界定适用条件' }
          ],
          thinking_flaws: isV2 ? [] : [
            {
              flaw_type: '因果跃迁',
              student_quote: isEssay ? '一稿测试正文引用' : '费曼一稿测试作答内容',
              text_evidence: '真实片段未匹配示例',
              diagnosis: '缺少中间传导机理拆解'
            }
          ],
          socratic_guidance: [
            {
              trigger_word: '传导机理',
              inquiry: '从前提直跳结论时，中间哪个环节承担了制约作用？',
              exploration_hint: '回到材料第二段对照因果限定词'
            }
          ],
          rewrite_suggestions: '补充约束前提与关键推演步骤。'
        })
      });
    });

    // (1) 信息类阅读 - 费曼一稿 (version: 1)
    const v1Input = h.view.querySelector('#cwbInputV1');
    assert.ok(v1Input, '应渲染费曼一稿输入框 #cwbInputV1');
    setInputText(v1Input, '费曼一稿测试作答内容：通过力学结构分流实现空间解放。');
    h.view.querySelector('#cwbSubmitBtn').click();
    await new Promise(r => setTimeout(r, 20));

    assert.equal(h.aiCalls.length, 1, '费曼一稿应调用 1 次 AI.generate');
    assert.ok(h.aiCalls[0].messages[1].content.indexOf('当前为第 1 稿') >= 0, '费曼一稿应显式携带 version=1');
    const deepDraft = h.sandbox.Store.get().chineseWorkbench.drafts['CHI-DEEP-D01'];
    assert.ok(deepDraft.diag1 && deepDraft.diag1.score.earned === 4, '费曼一稿应写入 draft.diag1');

    // (2) 信息类阅读 - 开启二稿重写 & 提交费曼二稿 (version: 2 -> draft.feynmanDiag2)
    h.view.querySelector('.cwb-btn-start-v2').click();
    const v1SummaryBtn = h.view.querySelector('.cwb-v1-summary-toggle');
    assert.ok(v1SummaryBtn, '二稿编辑器顶部应出现上轮漏洞速览条');
    v1SummaryBtn.click();
    assert.equal(h.view.querySelector('.cwb-v1-summary-body').hidden, false, '点击后应展开上轮漏洞速览');

    const v2Input = h.view.querySelector('#cwbInputV2');
    setInputText(v2Input, '费曼二稿升格改写：飞扶壁通过外部斜撑将拱顶侧推力导引至墩柱，解放承重墙以嵌彩色花窗。');
    h.view.querySelector('#cwbSubmitBtnV2').click();
    await new Promise(r => setTimeout(r, 20));

    assert.equal(h.aiCalls.length, 2, '费曼二稿应触发第 2 次 AI.generate');
    assert.ok(h.aiCalls[1].messages[1].content.indexOf('当前为第 2 稿') >= 0, '费曼二稿应携带 version=2');
    assert.ok(h.aiCalls[1].messages[1].content.indexOf('一稿诊断（previousDiagnosis）') >= 0, '费曼二稿应注入一稿诊断');
    assert.ok(deepDraft.feynmanDiag2 && deepDraft.feynmanDiag2.score.earned === 6, '费曼二稿必须写入 draft.feynmanDiag2');
    assert.equal(deepDraft.diag2, null, '费曼二稿严禁覆盖反诘槽位 draft.diag2');
    assert.ok(deepDraft.feynmanDiag2.flaw_elimination && deepDraft.feynmanDiag2.flaw_elimination.status === 'all_eliminated', '真实评估器应附带 flaw_elimination');
    assert.ok(deepDraft.feynmanDiag2.incremental_score && deepDraft.feynmanDiag2.incremental_score.delta === 2, '真实评估器应附带 +2 分 incremental_score');

    // (3) 信息类阅读 - 反诘交锋提交 (version: 1 -> draft.diag2, 不覆写 feynmanDiag2)
    h.view.querySelector('#cwb-deep-right-tab-confrontation').click();
    const confInput = h.view.querySelector('#cwbConfrontationInput');
    assert.ok(confInput, '应渲染反诘交锋输入框 #cwbConfrontationInput');
    setInputText(confInput, '反诘立论反驳：材质轻量化并非取消力学冗余，而是转移受力路径。');
    h.view.querySelector('#cwbSubmitConfrontationBtn').click();
    await new Promise(r => setTimeout(r, 20));

    assert.equal(h.aiCalls.length, 3, '反诘交锋应触发第 3 次 AI.generate');
    assert.ok(h.aiCalls[2].messages[1].content.indexOf('当前为第 1 稿') >= 0, '反诘提交应明确携带 version=1');
    assert.ok(deepDraft.diag2 && deepDraft.diag2.score.earned === 4, '反诘诊断应写入 draft.diag2');
    assert.ok(deepDraft.feynmanDiag2 && deepDraft.feynmanDiag2.score.earned === 6, '反诘提交严禁覆盖 draft.feynmanDiag2');

    // (4) 思辨写作 - 800 字作文一稿 (version: 1) & 二稿 (version: 2)
    h.topbarSlot.querySelector('[data-section="writing"]').click();
    const essayTitle = h.view.querySelector('#cwbEssayTitle');
    assert.ok(essayTitle, '切换至思辨写作应默认呈现作文视图');
    setInputText(essayTitle, '问题何以不灭：算法时代的提问张力');
    const essayV1 = h.view.querySelector('#cwbInputV1');
    setInputText(essayV1, '一稿测试正文引用：当机器给出即时答案，真正的发问才刚刚开始。');
    h.view.querySelector('#cwbSubmitBtn').click();
    await new Promise(r => setTimeout(r, 20));

    assert.equal(h.aiCalls.length, 4, '作文一稿应触发第 4 次 AI.generate');
    assert.ok(h.aiCalls[3].messages[1].content.indexOf('当前为第 1 稿') >= 0, '作文一稿应显式携带 version=1');
    const essayDraft = h.sandbox.Store.get().chineseWorkbench.drafts['CHI-ESSAY-01'];
    assert.ok(essayDraft.diag1 && essayDraft.diag1.score.earned === 46, '作文一稿应写入 draft.diag1');

    h.view.querySelector('.cwb-btn-start-v2').click();
    const essayV2 = h.view.querySelector('#cwbInputV2');
    setInputText(essayV2, '二稿升格改写：工具理性解决效率问题，价值理性不断重构追问维度，由此构成动态共生张力。');
    h.view.querySelector('#cwbSubmitBtnV2').click();
    await new Promise(r => setTimeout(r, 20));

    assert.equal(h.aiCalls.length, 5, '作文二稿应触发第 5 次 AI.generate');
    assert.ok(h.aiCalls[4].messages[1].content.indexOf('当前为第 2 稿') >= 0, '作文二稿应携带 version=2');
    assert.ok(essayDraft.diag2 && essayDraft.diag2.score.earned === 52, '作文二稿应写入 draft.diag2');
    assert.ok(essayDraft.diag2.incremental_score && essayDraft.diag2.incremental_score.delta === 6, '作文二稿应计算 +6 分增量');
  });

  await runTest('2. renderDiagnosisCard 字段全量对齐 + 离线降级 isDegraded 与 incremental_review_unavailable 渲染', async function () {
    const h = createHarness();

    // 真实 AI 在线返回含 partial / miss / diagnosis / text_evidence / unverified / exploration_hint
    h.setResponder(function () {
      return Promise.resolve({
        ok: true,
        content: JSON.stringify({
          score: { earned: 3, total: 6 },
          key_points: [
            { point: '要点A', student_performance: 'hit', analysis: '精准命中' },
            { point: '要点B', student_performance: 'partial', analysis: '部分覆盖' },
            { point: '要点C', student_performance: 'miss', analysis: '遗漏边界条件' }
          ],
          thinking_flaws: [
            {
              flaw_type: '引据失实',
              student_quote: '捏造的引句片段',
              text_evidence: '材料中并不存在的原话',
              diagnosis: '这是来自 diagnosis 字段的真实漏洞分析'
            }
          ],
          socratic_guidance: [
            {
              trigger_word: '隐含前提',
              inquiry: '这一推断依赖哪项未说破的假设？',
              exploration_hint: '这是来自 exploration_hint 的探索提示'
            }
          ],
          rewrite_suggestions: '请补强边界推演'
        })
      });
    });

    setInputText(h.view.querySelector('#cwbInputV1'), '这是一段普通作答文本，不含捏造引句。');
    h.view.querySelector('#cwbSubmitBtn').click();
    await new Promise(r => setTimeout(r, 20));

    const diagCard = h.view.querySelector('.cwb-diag-card');
    assert.ok(diagCard, '提交后应渲染诊断卡片');
    const txt = diagCard.textContent;
    assert.ok(txt.indexOf('完整命中') >= 0, '应渲染 hit -> 完整命中');
    assert.ok(txt.indexOf('部分命中') >= 0, '应区别渲染 partial -> 部分命中');
    assert.ok(txt.indexOf('未命中') >= 0, '应区别渲染 miss -> 未命中');
    assert.ok(txt.indexOf('这是来自 diagnosis 字段的真实漏洞分析') >= 0, '应读取 fl.diagnosis 字段');
    assert.ok(txt.indexOf('材料中并不存在的原话') >= 0, '应读取 fl.text_evidence 字段');
    assert.ok(txt.indexOf('引文未核实') >= 0, '应标记 quote_unverified');
    assert.ok(txt.indexOf('依据未核实') >= 0, '应标记 evidence_unverified');
    assert.ok(txt.indexOf('隐含前提') >= 0, '应渲染 sg.trigger_word');
    assert.ok(txt.indexOf('这是来自 exploration_hint 的探索提示') >= 0, '应读取 sg.exploration_hint 字段');

    // 验证二稿离线降级：isDegraded + incremental_review_unavailable
    h.setAIEnabled(false);
    h.view.querySelector('.cwb-btn-start-v2').click();
    setInputText(h.view.querySelector('#cwbInputV2'), '离线降级时的二稿修改文本。');
    h.view.querySelector('#cwbSubmitBtnV2').click();
    await new Promise(r => setTimeout(r, 20));

    const degradedCard = h.view.querySelector('.cwb-diag-card');
    const dTxt = degradedCard.textContent;
    assert.ok(degradedCard.querySelector('.cwb-badge-degraded'), '离线降级必须渲染降级徽标而非绿标');
    assert.ok(dTxt.indexOf('二稿增量复评不可用') >= 0, '二稿降级必须显式展示 incremental_review_unavailable');
  });

  await runTest('3. 作文四步支架折叠开关 (state.scaffoldOpen) 真实收起与展开', function () {
    const h = createHarness();
    h.topbarSlot.querySelector('[data-section="writing"]').click();

    const toggleBtn = h.view.querySelector('.cwb-scaffold-toggle');
    const stepsEl = h.view.querySelector('.cwb-scaffold-steps');
    assert.ok(toggleBtn && stepsEl, '作文左栏应渲染四步支架切换按钮与步骤列表');
    assert.equal(stepsEl.hidden, false, '初始默认展开四步支架');
    assert.equal(toggleBtn.getAttribute('aria-expanded'), 'true');

    toggleBtn.click();
    const stepsAfterCollapse = h.view.querySelector('.cwb-scaffold-steps');
    const toggleAfterCollapse = h.view.querySelector('.cwb-scaffold-toggle');
    assert.equal(stepsAfterCollapse.hidden, true, '点击收起后 .cwb-scaffold-steps 必须设 hidden=true');
    assert.equal(toggleAfterCollapse.getAttribute('aria-expanded'), 'false');

    toggleAfterCollapse.click();
    assert.equal(h.view.querySelector('.cwb-scaffold-steps').hidden, false, '再次点击应重新展开');
  });

  await runTest('4. 乱序术语 / 重点词卡 / 潜台词在段落中全部完整高亮（不再因顺序错位漏配）', function () {
    const h = createHarness();
    const cwdApi = h.sandbox.ChineseWorkbenchData;

    // (a) 信息阅读：在 D01 首段造两个词，按“后出现词在前、先出现词在后”放入 jargon_glossary
    const d01 = cwdApi.getDeepReading('CHI-DEEP-D01');
    const p1 = d01.text_paragraphs[0];
    const origP1 = p1.text;
    const origJ = d01.jargon_glossary.slice();
    p1.text = '甲术语先出现在句首，而乙术语出现在句尾。';
    d01.jargon_glossary = [
      { id: 'TEST-J-2', term: '乙术语', context_paragraph: p1.id, plain_explanation: '后词', academic_definition: '后词学术' },
      { id: 'TEST-J-1', term: '甲术语', context_paragraph: p1.id, plain_explanation: '先词', academic_definition: '先词学术' }
    ];
    h.render();
    const jSpans = h.view.querySelectorAll('.cwb-jargon-inline');
    assert.equal(jSpans.length, 2, '乱序 jargon_glossary 两个术语都必须被高亮');
    assert.equal(jSpans[0].textContent, '甲术语', '应按原文先后顺序渲染甲术语');
    assert.equal(jSpans[1].textContent, '乙术语', '应按原文先后顺序渲染乙术语');
    p1.text = origP1;
    d01.jargon_glossary = origJ;

    // (b) 文言精读：同一句内乱序 keyword_cards
    h.topbarSlot.querySelector('[data-section="classical_poetry"]').click();
    const c01 = cwdApi.getClassicItem('CHI-CLASSIC-C01');
    const sp1 = c01.sentence_pairs[0];
    const origSent = sp1.original;
    const origCards = c01.keyword_cards.slice();
    sp1.original = '先词而后词至也。';
    c01.keyword_cards = [
      { card_id: 'TK-2', sentence_id: sp1.sentence_id, word: '后词', word_type: 'func', gaokao_frequency: 'high', in_sentence_meaning: '后', standard_gaokao_meanings: [] },
      { card_id: 'TK-1', sentence_id: sp1.sentence_id, word: '先词', word_type: 'real', gaokao_frequency: 'high', in_sentence_meaning: '先', standard_gaokao_meanings: [] }
    ];
    h.render();
    const kwChips = h.view.querySelectorAll('.cwb-sentence-pair .cwb-kw-chip');
    assert.equal(kwChips.length, 2, '乱序 keyword_cards 两个词都必须高亮');
    assert.equal(kwChips[0].textContent, '先词');
    assert.equal(kwChips[1].textContent, '后词');
    sp1.original = origSent;
    c01.keyword_cards = origCards;

    // (c) 文学细读：同一段内乱序 subtext_annotations
    h.topbarSlot.querySelector('[data-section="literature_subtext"]').click();
    const s01 = cwdApi.getSubtextItem('CHI-SUBTEXT-S01');
    const spP1 = s01.paragraphs[0];
    const origSubP1 = spP1.text;
    const origSubs = s01.subtext_annotations.slice();
    spP1.text = '他攥紧旧绳，转身望向灰雾河岸。';
    s01.subtext_annotations = [
      { id: 'TS-2', paragraph_id: spP1.id, quote: '灰雾河岸', surface_action: '看河岸', unspoken_subtext: '迷茫', narrative_device: '托物' },
      { id: 'TS-1', paragraph_id: spP1.id, quote: '攥紧旧绳', surface_action: '握绳', unspoken_subtext: '克制恐惧', narrative_device: '动作' }
    ];
    h.render();
    const subSpans = h.view.querySelectorAll('.cwb-subtext-quote');
    assert.equal(subSpans.length, 2, '乱序 subtext_annotations 两处都必须高亮');
    assert.ok(subSpans[0].textContent.indexOf('攥紧旧绳') >= 0);
    assert.ok(subSpans[1].textContent.indexOf('灰雾河岸') >= 0);
    spP1.text = origSubP1;
    s01.subtext_annotations = origSubs;
  });

  await runTest('5. 文言「点查」模式按句显隐、.cwb-kw-chip 不误触译文、词表输入保留焦点节点', function () {
    const h = createHarness();
    h.topbarSlot.querySelector('[data-section="classical_poetry"]').click();

    // 切换至「点查」hover 模式
    const modeBtns = h.view.querySelectorAll('.cwb-mode-btn');
    const hoverBtn = modeBtns.find(b => b.textContent === '点查');
    assert.ok(hoverBtn, '顶控带应提供精简「点查」译文切换按钮');
    hoverBtn.click();

    const pairs = h.view.querySelectorAll('.cwb-pair-hoverable');
    assert.ok(pairs.length >= 2, '点查模式下各句应带有 .cwb-pair-hoverable');
    assert.equal(pairs[0].classList.contains('trans-open'), false, '点查模式默认不得处于展开状态');
    const firstTrans = pairs[0].querySelector('.cwb-trans-hover');
    assert.ok(firstTrans && firstTrans.hidden === false, '点查译文节点不得设 HTML hidden，以便 CSS :hover/点击显隐');

    // 点击第一句的 .cwb-hover-trans-btn 展开第一句，不影响第二句
    const btn1 = pairs[0].querySelector('.cwb-hover-trans-btn');
    assert.ok(btn1, '每句应有 .cwb-hover-trans-btn 显式按钮');
    btn1.click();
    assert.equal(pairs[0].classList.contains('trans-open'), true, '点击后第 1 句应展开 .trans-open');
    assert.equal(btn1.getAttribute('aria-expanded'), 'true');
    assert.equal(pairs[1].classList.contains('trans-open'), false, '第 2 句不得被联动展开');

    // 点击重点词卡芯片只弹出词卡，不意外关闭/翻转句子译文
    const chipInFirst = pairs[0].querySelector('.cwb-kw-chip');
    if (chipInFirst) {
      chipInFirst.click();
      assert.equal(pairs[0].classList.contains('trans-open'), true, '点击 .cwb-kw-chip 不得意外触发句译收起');
      assert.ok(h.view.querySelector('.cwb-kw-popover'), '点击词卡应弹出 .cwb-kw-popover');
    }

    // 词表浮层搜索不销毁输入框节点（焦点保活）
    h.view.querySelector('#cwbVocabDrawerBtn').click();
    const searchInput = h.view.querySelector('.cwb-vocab-search-input');
    assert.ok(searchInput, '打开词表应渲染浮动搜索框');
    const beforeCount = h.view.querySelectorAll('.cwb-vocab-card').length;
    setInputText(searchInput, '族');
    assert.equal(h.view.querySelector('.cwb-vocab-search-input'), searchInput, '过滤词表时输入框节点必须是同一个实例（不失焦）');
    const afterCount = h.view.querySelectorAll('.cwb-vocab-card').length;
    assert.ok(afterCount > 0 && afterCount < beforeCount, '输入搜索字词应即时过滤词卡');
  });

  await runTest('6. 四大板块全双栏 .cwb-split-page、顶控带分组目录、折叠导读、右栏保活页签与 Esc 关闭', function () {
    const h = createHarness();
    const sections = ['deep_reading', 'writing', 'classical_poetry', 'literature_subtext'];

    for (const sec of sections) {
      h.topbarSlot.querySelector('[data-section="' + sec + '"]').click();
      assert.ok(h.view.querySelector('.cwb-split-page'), sec + ' 必须使用 .cwb-split-page 锁定视口');
      assert.ok(h.view.querySelector('.cwb-control-strip'), sec + ' 必须渲染 ~38px 顶控带');
      assert.ok(h.view.querySelector('.cwb-meta-line'), sec + ' 左栏顶部必须渲染极简单行元信息 .cwb-meta-line');

      const dirTrigger = h.view.querySelector('#cwbDirTrigger');
      const dirPanel = h.view.querySelector('#cwbDirPanel');
      assert.ok(dirTrigger && dirPanel, sec + ' 必须存在目录触发器与目录面板');
      assert.equal(dirPanel.hidden, true, sec + ' 目录面板默认应隐藏');

      dirTrigger.click();
      assert.equal(h.view.querySelector('#cwbDirPanel').hidden, false, sec + ' 点击触发器应打开目录面板');
      assert.ok(h.view.querySelectorAll('#cwbDirPanel .cwb-dir-group').length >= 1, sec + ' 目录应包含分组');

      // 按 Esc 收起目录
      h.document.dispatchEvent({ type: 'keydown', key: 'Escape' });
      assert.equal(h.view.querySelector('#cwbDirPanel').hidden, true, sec + ' 按 Escape 应关闭浮动目录');
    }

    // 导读折叠切换
    h.topbarSlot.querySelector('[data-section="deep_reading"]').click();
    const guideBtn = h.view.querySelector('.cwb-callout-toggle');
    assert.ok(guideBtn && h.view.querySelector('.cwb-callout-guide'), '左栏导读应复用 .teaching-callout 并可折叠');
    guideBtn.click();
    assert.equal(h.view.querySelector('.cwb-callout-body').hidden, true, '点击导读折叠应隐藏导读正文');

    // 逻辑微课、文言、文学细读右侧多题页签切换时，非激活面板用 hidden 保活且已写文本不丢
    h.topbarSlot.querySelector('[data-section="classical_poetry"]').click();
    const classicPanels = h.view.querySelectorAll('.cwb-right-tabpanels > [role="tabpanel"]');
    assert.ok(classicPanels.length >= 2, '文言右侧应以页签承载全部题目且隐藏面板保留 DOM');
    const q1Input = h.view.querySelector('textarea.cwb-textarea');
    setInputText(q1Input, '文言第一题已输入作答');
    const classicTabs = h.view.querySelectorAll('.cwb-right-tablist [role="tab"]');
    if (classicTabs.length >= 2) {
      classicTabs[1].click();
      const panelsAfter = h.view.querySelectorAll('.cwb-right-tabpanels > [role="tabpanel"]');
      assert.equal(panelsAfter[0].hidden, true, '切到第 2 题后第 1 题面板应通过 hidden=true 保活');
      assert.equal(panelsAfter[1].hidden, false, '第 2 题面板应激活显示');
      // 测试键盘 ArrowRight / Home 导航
      h.view.querySelectorAll('.cwb-right-tablist [role="tab"]')[1].dispatchEvent({ type: 'keydown', key: 'Home' });
      assert.equal(h.view.querySelectorAll('.cwb-right-tabpanels > [role="tabpanel"]')[0].hidden, false, '按 Home 键应切回第 1 题');
      assert.equal(h.view.querySelector('textarea.cwb-textarea').value, '文言第一题已输入作答', '切回第 1 题草稿完整保留');
    }

    // 文学细读：多题页签 + 紧凑避坑提醒条折叠切换
    h.topbarSlot.querySelector('[data-section="literature_subtext"]').click();
    const subPanels = h.view.querySelectorAll('.cwb-right-tabpanels > [role="tabpanel"]');
    assert.ok(subPanels.length >= 2, '文学细读右侧应以页签承载多问且保留 DOM');
    const trapsBtn = h.view.querySelector('.cwb-traps-toggle-btn');
    if (trapsBtn) {
      assert.equal(h.view.querySelector('.cwb-traps-drawer').hidden, true, '避坑提醒条默认收起');
      trapsBtn.click();
      assert.equal(h.view.querySelector('.cwb-traps-drawer').hidden, false, '点击后应展开避坑提醒抽屉');
    }

    // 思辨写作切入检查（无工作台逻辑微课、支持双粒度切换与跨轨跳转）+ 外点收起浮动目录
    h.topbarSlot.querySelector('[data-section="writing"]').click();
    h.view.querySelector('#cwbDirTrigger').click();
    assert.equal(Boolean(h.view.querySelector('#cwbDirPanel')), true);
    assert.equal(h.view.querySelector('[data-item-id="CHI-LOGIC-L01"]'), null, '方案 B 下工作台目录不得再含 CHI-LOGIC-L01 逻辑微课');
    h.document.dispatchEvent({ type: 'click', target: h.view.querySelector('.cwb-essay-shell') || h.view });
    assert.equal(h.view.querySelector('#cwbDirPanel'), null, '点击外部正文区应自动关闭作文浮动目录');

    h.view.querySelector('#cwbDirTrigger').click();
    h.view.querySelector('[data-item-id="CHI-ESSAY-02"]').click();
    assert.ok(h.view.querySelector('.cwb-granularity-switch'), '思辨写作应提供全篇/骨架双粒度切换');
    assert.ok(h.view.querySelector('.cwb-toolbar-cross-btn'), '思辨写作工具条应提供轨 1 微课跨轨跳转按钮');
  });

  await runTest('7. 回归防护：对象错误不渲染 [object Object]、readOnly 驼峰同步、内联重叠不跳字、点查防黏连与锚点容器', async function () {
    // (a) 对象型 res.error 在降级横幅不得出现 [object Object]
    const h = createHarness();
    h.setResponder(function () {
      return Promise.resolve({ ok: false, error: { kind: 'service', message: '本地代理服务返回 HTTP 502' } });
    });
    h.topbarSlot.querySelector('[data-section="writing"]').click();
    setInputText(h.view.querySelector('#cwbEssayTitle'), '逆境中的秩序重构');
    setInputText(h.view.querySelector('#cwbInputV1'), '这是一篇验证降级报错与一稿只读属性同步的作文草稿内容。');
    h.view.querySelector('#cwbSubmitBtn').click();
    await new Promise(r => setTimeout(r, 20));

    const degNote = h.view.querySelector('.cwb-diag-degraded-note');
    assert.ok(degNote, 'AI 服务对象报错应走降级横幅提示');
    assert.equal(degNote.textContent.includes('[object Object]'), false, '降级原因不得出现 [object Object]');
    assert.ok(degNote.textContent.includes('502'), '降级原因应保留可读 error.message');

    // (b) 切回编辑页签检查 textarea readOnly 驼峰属性与 readonly 特性双同步
    h.view.querySelector('#cwb-essay-right-tab-edit').click();
    const taV1 = h.view.querySelector('#cwbInputV1');
    assert.equal(taV1.readOnly, true, '提交一稿后 #cwbInputV1.readOnly 必须为 true');
    assert.equal(taV1.hasAttribute('readonly'), true, '提交一稿后 #cwbInputV1 必须具备 readonly 特性');

    // (c) 开启二稿并查看对照演进条
    h.view.querySelector('.cwb-btn-start-v2').click();
    h.view.querySelector('#cwb-essay-right-tab-compare').click();
    assert.ok(h.view.querySelector('.cwb-compare-evolution'), '一二稿对照页签应渲染演进对比摘要条');

    // (d) 锚点容器与文言点查收起抑制类 .trans-suppressed
    assert.ok(h.view.querySelector('.cwb-strip-anchor > .cwb-control-strip'), '控制带与浮层应共居 .cwb-strip-anchor');
    h.topbarSlot.querySelector('[data-section="classical_poetry"]').click();
    const hoverSeg = h.view.querySelectorAll('.cwb-seg-btn').find(function (b) { return b.textContent === '点查'; });
    hoverSeg.click();
    const firstPair = h.view.querySelector('.cwb-pair-hoverable');
    const firstHoverBtn = firstPair.querySelector('.cwb-hover-trans-btn');
    firstHoverBtn.click();
    assert.equal(firstPair.classList.contains('trans-open'), true, '点查展开应挂 .trans-open');
    firstHoverBtn.click();
    assert.equal(firstPair.classList.contains('trans-open'), false, '再次点击点查按钮应移除 .trans-open');
    assert.equal(firstPair.classList.contains('trans-suppressed'), true, '收起点查译文应挂 .trans-suppressed 防止悬浮黏连');
    firstPair.dispatchEvent({ type: 'mouseleave', target: firstPair });
    assert.equal(firstPair.classList.contains('trans-suppressed'), false, '鼠标离开句子后应清除 .trans-suppressed');

    // (e) 内联重叠与后段重现词不跳字（甲乙丙中也有乙，entries=[乙, 甲乙, 丙]）
    const c01 = h.sandbox.ChineseWorkbenchData.getClassicItem('CHI-CLASSIC-C01');
    const origPairs = c01.sentence_pairs.slice();
    const origKws = c01.keyword_cards.slice();
    try {
      c01.sentence_pairs = [{
        sentence_id: 999,
        original: '甲乙丙中也有乙',
        translation: '测试译文'
      }].concat(origPairs);
      c01.keyword_cards = origKws.concat([
        { card_id: 'KW-OV1', sentence_id: 999, word: '乙', word_type: 'real', gaokao_frequency: 'high', in_sentence_meaning: '乙', standard_gaokao_meanings: [] },
        { card_id: 'KW-OV2', sentence_id: 999, word: '甲乙', word_type: 'real', gaokao_frequency: 'high', in_sentence_meaning: '甲乙', standard_gaokao_meanings: [] },
        { card_id: 'KW-OV3', sentence_id: 999, word: '丙', word_type: 'func', gaokao_frequency: 'high', in_sentence_meaning: '丙', standard_gaokao_meanings: [] }
      ]);
      h.render();
      const pair999 = h.view.querySelector('[data-sentence-id="999"]');
      assert.ok(pair999, '测试句 999 应渲染');
      const chips999 = pair999.querySelectorAll('.cwb-kw-chip').map(function (c) { return c.textContent; });
      assert.deepEqual(chips999, ['甲乙', '丙', '乙'], '重叠短词重现不得跳越中间词条：应完整高亮 甲乙 / 丙 / 乙');
    } finally {
      c01.sentence_pairs = origPairs;
      c01.keyword_cards = origKws;
    }
  });

  console.log('\nSUMMARY: ' + passCount + ' passed, ' + failCount + ' failed');
  process.exit(failCount > 0 ? 1 : 0);
})();
