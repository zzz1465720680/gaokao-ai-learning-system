#!/usr/bin/env node
/**
 * tools/tests/question-followup.cjs
 *
 * 永久自动化回归测试（纯 Node VM，零外部依赖），覆盖「做完题展示解析后单题内嵌追问 AI」：
 * 1. Store（SCHEMA=4 不变、老存档自愈 studySupport.questionChats、导入导出与坏结构拦截、零手机快照膨胀）；
 * 2. StudySupport.questionChat / saveQuestionChat / clearQuestionChat / questionChatCount 与 40 条裁剪上限；
 * 3. AI.followUpQuestion（防注入隔离声明、客观复核口径、上下文打包、truncated 自动升档重试 -r1、AbortController 取消）；
 * 4. QuestionFollowup UI（默认收起、点开聚焦、极简纯文字无快捷标签/附图、Enter/Shift+Enter/IME、重绘保活、取消等待、未配置引导、二次内联确认清空）；
 * 5. index.html / CSS / 页面接入范围边界（覆盖六科主课与错题补习，不接入专题综合测与试卷库）。
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');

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
    get isConnected() {
      let cur = this;
      while (cur.parentNode) cur = cur.parentNode;
      return cur === doc.body || cur === doc.documentElement;
    }
  }

  class DomNode {
    constructor(tag) {
      this.nodeType = 1;
      this.tagName = String(tag || 'DIV').toUpperCase();
      this.attrs = Object.create(null);
      this.listeners = Object.create(null);
      this.value = '';
      this.disabled = false;
      this.hidden = false;
      this.scrollTop = 0;
      this.scrollHeight = 120;
      this._focused = false;
      this._classes = new Set();
      this.classList = {
        add: (...cls) => cls.forEach(c => c && this._classes.add(c)),
        remove: (...cls) => cls.forEach(c => this._classes.delete(c)),
        toggle: (c, force) => {
          if (force === undefined) {
            if (this._classes.has(c)) { this._classes.delete(c); return false; }
            this._classes.add(c); return true;
          }
          if (force) this._classes.add(c); else this._classes.delete(c);
          return !!force;
        },
        contains: c => this._classes.has(c)
      };
      const children = [];
      // 与真实 DOM 一致：树指针与 style 设为不可枚举，防止 Node assert/strict 失败时递归爆内存
      Object.defineProperties(this, {
        ownerDocument: { value: null, writable: true, enumerable: false, configurable: true },
        children: { value: children, writable: true, enumerable: false, configurable: true },
        childNodes: { value: children, writable: true, enumerable: false, configurable: true },
        parentNode: { value: null, writable: true, enumerable: false, configurable: true },
        style: { value: Object.create(null), writable: true, enumerable: false, configurable: true }
      });
    }
    get className() { return Array.from(this._classes).join(' '); }
    set className(v) {
      this._classes = new Set(String(v || '').split(/\s+/).filter(Boolean));
    }
    get id() { return this.attrs.id || ''; }
    set id(v) { this.attrs.id = String(v || ''); }
    get isConnected() {
      let cur = this;
      while (cur.parentNode) cur = cur.parentNode;
      return cur === doc.body || cur === doc.documentElement;
    }
    get textContent() {
      if (this._text !== undefined && !this.children.length) return this._text;
      return this.children.map(c => c.textContent).join('');
    }
    set textContent(v) {
      this.children.length = 0;
      this._text = String(v == null ? '' : v);
      if (this._text) {
        const tn = new TextNode(this._text);
        tn.parentNode = this;
        this.children.push(tn);
      }
    }
    setAttribute(k, v) {
      this.attrs[k] = String(v);
      if (k === 'class') this.className = v;
      if (k === 'hidden') this.hidden = true;
      if (k === 'disabled') this.disabled = true;
    }
    removeAttribute(k) {
      delete this.attrs[k];
      if (k === 'hidden') this.hidden = false;
      if (k === 'disabled') this.disabled = false;
    }
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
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
    addEventListener(type, fn) {
      (this.listeners[type] = this.listeners[type] || []).push(fn);
    }
    removeEventListener(type, fn) {
      const list = this.listeners[type];
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    }
    dispatchEvent(ev) {
      ev.target = ev.target || this;
      const list = (this.listeners[ev.type] || []).slice();
      list.forEach(fn => fn.call(this, ev));
      if (typeof this['on' + ev.type] === 'function') this['on' + ev.type](ev);
    }
    click() {
      let stopped = false;
      this.dispatchEvent({ type: 'click', stopPropagation: () => { stopped = true; }, preventDefault: () => {} });
      return stopped;
    }
    focus() { this._focused = true; doc.activeElement = this; }
    setSelectionRange() {}
    cloneNode(deep) {
      const copy = new DomNode(this.tagName);
      copy.className = this.className;
      copy.value = this.value;
      copy.disabled = this.disabled;
      copy.hidden = this.hidden;
      Object.keys(this.attrs).forEach(k => { copy.attrs[k] = this.attrs[k]; });
      if (deep) {
        for (const c of this.children) {
          if (c.nodeType === 3) copy.appendChild(new TextNode(c.textContent));
          else if (c.cloneNode) copy.appendChild(c.cloneNode(true));
        }
      }
      return copy;
    }
    closest(sel) {
      let cur = this;
      while (cur && cur.nodeType === 1) {
        if (cur.matches(sel)) return cur;
        cur = cur.parentNode;
      }
      return null;
    }
    matches(sel) {
      const list = String(sel || '').split(',').map(x => x.trim()).filter(Boolean);
      if (list.length > 1) return list.some(part => this.matches(part));
      const s = list[0] || '';
      if (!s) return false;
      if (s.includes(':not(')) return false;
      if (s.startsWith('.')) return this._classes.has(s.slice(1));
      if (s.startsWith('#')) return this.id === s.slice(1);
      if (s.startsWith('[')) {
        const m = /^\[([^=\]]+)(?:="([^"]*)")?\]$/.exec(s);
        if (!m) return false;
        const val = this.getAttribute(m[1]);
        return m[2] === undefined ? val != null : val === m[2];
      }
      return this.tagName === s.toUpperCase();
    }
    querySelectorAll(sel) {
      const out = [];
      const walk = n => {
        for (const c of n.children) {
          if (c.nodeType === 1) {
            if (c.matches(sel)) out.push(c);
            walk(c);
          }
        }
      };
      walk(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }

  const doc = {
    documentElement: new DomNode('HTML'),
    body: new DomNode('BODY'),
    activeElement: null,
    createElement: tag => new DomNode(tag),
    createTextNode: txt => new TextNode(txt),
    getElementById: id => doc.documentElement.querySelector('#' + id),
    querySelector: sel => doc.documentElement.querySelector(sel),
    querySelectorAll: sel => doc.documentElement.querySelectorAll(sel),
    addEventListener: () => {}
  };
  doc.documentElement.appendChild(doc.body);
  return { document: doc, DomNode };
}

function makeSandbox(fetchImpl) {
  const { document } = createDomEnv();
  const storage = Object.create(null);
  const localStorage = {
    getItem: k => (Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null),
    setItem: (k, v) => { storage[k] = String(v); },
    removeItem: k => { delete storage[k]; }
  };
  const navigated = [];
  const ctx = {
    window: null,
    self: null,
    globalThis: null,
    document,
    localStorage,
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
    Promise,
    Set,
    Map,
    AbortController,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    location: { protocol: 'http:', hostname: '127.0.0.1', port: '8899', href: 'http://127.0.0.1:8899/' },
    fetch: fetchImpl,
    App: {
      current: () => 'subjectStudy',
      go: (page, opts) => navigated.push({ page, opts })
    },
    UI: {
      h(spec, attrs, children) {
        if (Array.isArray(attrs) || (attrs && attrs.nodeType)) {
          children = attrs;
          attrs = null;
        }
        const parts = String(spec).split('.');
        const tagAndId = parts[0].split('#');
        const el = document.createElement(tagAndId[0] || 'div');
        if (tagAndId[1]) el.id = tagAndId[1];
        for (let i = 1; i < parts.length; i++) el.classList.add(parts[i]);
        if (attrs && typeof attrs === 'object') {
          Object.keys(attrs).forEach(k => {
            const v = attrs[k];
            if (v == null || v === false) return;
            if (k === 'text') el.textContent = v;
            else if (k === 'onclick') el.onclick = v;
            else if (k === 'hidden') { el.hidden = !!v; if (v) el.setAttribute('hidden', ''); }
            else if (k === 'disabled') { el.disabled = !!v; if (v) el.setAttribute('disabled', ''); }
            else el.setAttribute(k, v);
          });
        }
        const appendItem = item => {
          if (item == null || item === false) return;
          if (Array.isArray(item)) item.forEach(appendItem);
          else if (typeof item === 'string' || typeof item === 'number') el.appendChild(document.createTextNode(String(item)));
          else el.appendChild(item);
        };
        appendItem(children);
        return el;
      },
      clear(el) { el.children.length = 0; el._text = ''; }
    },
    ChatMarkdown: {
      render(text) {
        const d = document.createElement('div');
        d.classList.add('chat-md-mock');
        d.textContent = String(text || '');
        return d;
      }
    }
  };
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const rel of ['js/core/store.js', 'js/core/ai.js', 'js/core/study_support.js', 'js/ui/question-followup.js']) {
    const code = fs.readFileSync(path.join(root, rel), 'utf8');
    vm.runInContext(code, ctx, { filename: rel });
  }
  return { ctx, document, navigated };
}

function mockFetchOk(handler) {
  return async (url, init) => {
    const body = init && init.body ? JSON.parse(init.body) : null;
    if (url.endsWith('/api/ai/status')) {
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          ok: true,
          data: { available: true, configured: true, mode: 'local', base_url: 'https://api.example.com/v1', model: 'mock-model', max_tokens: 8000, timeout_ms: 60000 }
        })
      };
    }
    const res = await handler(url, body, init);
    return {
      ok: res.status ? res.status < 400 : true,
      status: res.status || 200,
      text: async () => JSON.stringify(res.payload),
      json: async () => res.payload
    };
  };
}

async function run() {
  let passed = 0;
  function ok(name) { passed++; console.log('  PASS:', name); }

  /* 1. Store 持久化、SCHEMA=4、老存档自愈、导出导入校验与手机快照隔离 */
  {
    const { ctx } = makeSandbox(mockFetchOk(async () => ({ payload: { ok: true, data: { content: 'ok' } } })));
    assert.equal(ctx.Store.SCHEMA, 4, 'SCHEMA 必须严格保持为 4');
    const st = ctx.Store.get();
    assert.ok(st.studySupport && typeof st.studySupport.questionChats === 'object', 'defaultState 包含 studySupport.questionChats');

    // 保存并校验截断与清空
    const key = 'lesson:physics:PHY-MECH-0001:r1:Q1';
    const manyTurns = [];
    for (let i = 0; i < 25; i++) {
      manyTurns.push({ role: 'user', content: 'Q' + i });
      manyTurns.push({ role: 'assistant', content: 'A' + i });
    }
    const saveRes = ctx.StudySupport.saveQuestionChat(key, { turns: manyTurns, draft: '草稿测试', interrupted: false }, true);
    assert.equal(saveRes.ok, true);
    const loaded = ctx.StudySupport.questionChat(key);
    assert.equal(loaded.turns.length, 40, '单题追问记录应裁剪至最多 40 条（20 轮）');
    assert.equal(loaded.turns[0].content, 'Q5', '裁剪应保留最新的 40 条');
    assert.equal(loaded.draft, '草稿测试');
    assert.equal(ctx.StudySupport.questionChatCount(key), 20);

    // 导出导入正常通过，且手机快照不包含 studySupport/questionChats，但包含精简 mistakeAttributions
    const attrKey = 'lesson:math:MATH-LOGIC-0002:r2:MATH-LOGIC-0002-P03';
    const attrSave = ctx.StudySupport.saveMistakeAttribution(attrKey, {
      note: '混淆了集族中集合作为元素的层级。次日重测建议：专练 {2}∈A 与 {2}⊆A 对比。',
      source: 'user',
      subject: 'math',
      kid: 'MATH-LOGIC-0002',
      round: 2,
      qid: 'MATH-LOGIC-0002-P03'
    }, true);
    assert.equal(attrSave.ok, true);
    const exported = ctx.Store.exportJSON();
    const snap = ctx.Store.exportMobileSnapshot();
    assert.equal(snap.payload.studySupport, undefined, '手机快照不导出 studySupport 全量容器，避免膨胀');
    assert.ok(snap.payload.mistakeAttributions && snap.payload.mistakeAttributions[attrKey], '手机快照应精简导出 mistakeAttributions');
    assert.equal(snap.payload.mistakeAttributions[attrKey].source, 'user');
    const preview = ctx.Store.previewImport(exported, 'replace');
    assert.equal(preview.next.studySupport.questionChats[key].turns.length, 40);
    assert.equal(preview.next.studySupport.mistakeAttributions[attrKey].qid, 'MATH-LOGIC-0002-P03');

    // 老存档缺少 questionChats / mistakeAttributions 时自愈
    const oldBackup = JSON.parse(exported);
    delete oldBackup._checksum;
    delete oldBackup.payload.studySupport.questionChats;
    delete oldBackup.payload.studySupport.mistakeAttributions;
    const oldPreview = ctx.Store.previewImport(JSON.stringify(oldBackup), 'replace');
    assert.deepEqual(JSON.parse(JSON.stringify(oldPreview.next.studySupport.questionChats)), {}, '老存档缺省 questionChats 应自动补齐为空对象');
    assert.deepEqual(JSON.parse(JSON.stringify(oldPreview.next.studySupport.mistakeAttributions)), {}, '老存档缺省 mistakeAttributions 应自动补齐为空对象');

    // 损坏结构（turns 非数组）应被 validateImportShape 拦截
    const badBackup = JSON.parse(exported);
    delete badBackup._checksum;
    badBackup.payload.studySupport.questionChats[key].turns = 'bad-string';
    assert.throws(() => ctx.Store.previewImport(JSON.stringify(badBackup), 'replace'), /应为数组/, '损坏的 questionChats.turns 必须拦截');

    // 清空与空记录自动回收
    const clr = ctx.StudySupport.clearQuestionChat(key);
    assert.equal(clr.ok, true);
    assert.equal(ctx.StudySupport.questionChat(key).turns.length, 0);
    assert.equal(ctx.Store.get().attempts.length, 0, '追问操作绝不写入 attempts[]');
    ok('Store SCHEMA=4 / 迁移自愈 / 导入校验 / 40条上限 / 零掌握度污染');
  }

  /* 2. AI.followUpQuestion Prompt 构造、防注入、客观复核、默认无输出上限与显式上限截断重试与取消控制 */
  {
    const seen = [];
    const longReply = '关键在于牛顿第二定律受力方向：$F = ma$。' + '推导补充。'.repeat(3000) + '【追问完整收尾】';
    assert.ok(longReply.length > 12000);
    const { ctx } = makeSandbox(mockFetchOk(async (url, body) => {
      seen.push(body);
      if (seen.length === 1) {
        return { payload: { ok: true, data: { content: longReply } } };
      }
      if (seen.length === 2) {
        return { status: 502, payload: { ok: false, error: { kind: 'truncated', message: '输出耗尽' } } };
      }
      return { payload: { ok: true, data: { content: '关键在于牛顿第二定律受力方向：$F = ma$。' } } };
    }));
    await ctx.AI.init();
    assert.equal(ctx.AI.isConfigured(), true);

    // 非法空追问拦截
    const invalid = await ctx.AI.followUpQuestion({ question: '   ' });
    assert.equal(invalid.ok, false);
    assert.equal(invalid.error.kind, 'validate');

    const baseParams = {
      subject: 'physics',
      questionType: 'mcq',
      courseTitle: '牛顿第二定律',
      stem: '质量为 2kg 的物体受力 6N，加速度为？',
      options: ['A. 1 m/s^2', 'B. 3 m/s^2'],
      standardAnswer: 'B · 3 m/s^2',
      analysis: ['由 $a=F/m=6/2=3$'],
      studentAnswer: 'A · 1 m/s^2',
      correct: false,
      question: '为什么不是用 2/6？'
    };

    // 默认调用不设置输出上限（max_tokens: null），且不截断超长回复
    const unlimitedRes = await ctx.AI.followUpQuestion(baseParams, { requestId: 'req_test_qfu_unlimited' });
    assert.equal(unlimitedRes.ok, true);
    assert.equal(unlimitedRes.escalated, false);
    assert.equal(seen[0].max_tokens, null, '默认追问 AI 应传 max_tokens: null（不设输出上限）');
    assert.ok(unlimitedRes.content.includes('【追问完整收尾】'), '追问 AI 超长回复不得被 12000 字截断');
    const sysMsg = seen[0].messages[0].content;
    const ctxMsg = seen[0].messages[1].content;
    assert.ok(sysMsg.includes('安全与隔离声明'), '系统提示词必须含防 Prompt 注入隔离声明');
    assert.ok(sysMsg.includes('客观复核') && sysMsg.includes('不会自动修改原判分记录'), '系统提示词必须含客观复核且不改分纪律');
    assert.ok(ctxMsg.includes('【题干】') && ctxMsg.includes('【选项】') && ctxMsg.includes('【学生本次作答（判错）】'), '上下文消息必须完整打包题面、选项与作答');

    // 显式传入正数 maxTokens 时仍支持首次 truncated 自动升档重试
    const retryLimits = [];
    const res = await ctx.AI.followUpQuestion(baseParams, {
      maxTokens: 8000,
      requestId: 'req_test_qfu',
      onRetry: lim => retryLimits.push(lim)
    });

    assert.equal(res.ok, true);
    assert.equal(res.escalated, true, '显式上限首次 truncated 应自动升档重试');
    assert.deepEqual(retryLimits, [16000]);
    assert.equal(seen.length, 3);
    assert.equal(seen[1].max_tokens, 8000);
    assert.equal(seen[1].request_id, 'req_test_qfu');
    assert.equal(seen[2].max_tokens, 16000);
    assert.equal(seen[2].request_id, 'req_test_qfu-r1');

    // 已取消信号不发请求也不重试
    const ac = new AbortController();
    ac.abort();
    const cancelledRes = await ctx.AI.followUpQuestion({ question: '你好' }, { signal: ac.signal });
    assert.equal(cancelledRes.ok, false);
    assert.equal(cancelledRes.error.kind, 'cancelled');
    assert.equal(seen.length, 3, '已取消的请求不得发往后端');
    ok('AI.followUpQuestion 默认无输出上限 / 上下文打包 / 防注入 / 显式上限截断重试(-r1) / 取消控制');
  }

  /* 3. QuestionFollowup UI 全链路（默认收起、点开聚焦、极简输入、Enter/Shift+Enter/IME、重绘保活、取消、未配置、二次清空） */
  {
    let pendingResolve = null;
    let callCount = 0;
    const { ctx, document, navigated } = makeSandbox(mockFetchOk(async (url, body, init) => {
      callCount++;
      if (callCount === 1) {
        return { payload: { ok: true, data: { content: '因为加速度 $a = F/m$，质量在分母。' } } };
      }
      return await new Promise((resolve, reject) => {
        if (init && init.signal) {
          init.signal.addEventListener('abort', () => {
            const e = new Error('aborted');
            e.name = 'AbortError';
            reject(e);
          });
        }
        pendingResolve = resolve;
      });
    }));

    const opts = {
      key: 'lesson:physics:PHY-MECH-0001:r1:Q2',
      subject: 'physics',
      courseTitle: '牛顿第二定律',
      question: {
        id: 'Q2',
        type: 'open',
        prompt: '求物体加速度',
        answer: '3 m/s^2',
        analysis: ['第一步：列牛顿第二定律']
      },
      studentAnswer: 'a = 1 m/s^2',
      correct: false,
      grading: {
        score: { earned: 1, total: 4 },
        rubric_results: [{ criterion: '写出 F=ma', status: 'hit', earned: 1, total: 1, comment: '公式正确' }],
        solution: 'a = F/m = 3 m/s^2'
      }
    };

    // 未配置前尝试发送：保留草稿并显示前往 AI 设置按钮
    const node0 = ctx.QuestionFollowup.create(opts);
    document.body.appendChild(node0);
    const toggle0 = node0.querySelector('.q-followup-toggle');
    assert.equal(toggle0.getAttribute('aria-expanded'), 'false', '默认必须收起');
    assert.equal(node0.querySelector('.q-followup-panel').hidden, true);

    toggle0.click();
    assert.equal(node0.querySelector('.q-followup-panel').hidden, false, '点击后展开');
    const ta0 = node0.querySelector('.q-followup-input');
    assert.ok(ta0 && ta0._focused, '展开后自动聚焦纯文字输入框');
    assert.equal(node0.querySelector('input[type="file"]'), null, '纯文字模式不得出现附图控件');

    ta0.value = '离线追问草稿';
    ta0.dispatchEvent({ type: 'input' });
    node0.querySelector('.q-followup-send-btn').click();
    await new Promise(r => setTimeout(r, 10));
    assert.ok(node0.querySelector('.q-followup-error'), '未就绪时展示错误提示');
    assert.equal(ctx.StudySupport.questionChat(opts.key).draft, '离线追问草稿', '未就绪时必须保留草稿');

    // 服务在线但未配置密钥时显示「前往 AI 设置」
    await ctx.AI.init();
    ctx.AI.state().status.configured = false;
    node0.querySelector('.q-followup-send-btn').click();
    await new Promise(r => setTimeout(r, 10));
    const setBtn = node0.querySelector('.q-followup-settings-btn');
    assert.ok(setBtn, '未配置密钥时应显示前往 AI 设置按钮');
    setBtn.click();
    assert.deepEqual(JSON.parse(JSON.stringify(navigated[0])), { page: 'settings', opts: { focus: 'ai' } });

    // 配置就绪后：验证 IME 拦截、Shift+Enter 换行不发送、Enter 发送
    ctx.AI.state().status.configured = true;
    const ta1 = node0.querySelector('.q-followup-input');
    ta1.value = '为什么这里质量在分母？';
    ta1.dispatchEvent({ type: 'input' });

    // IME 组合态按 Enter 不发送
    let prevented = false;
    ta1.dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: true, preventDefault: () => { prevented = true; } });
    assert.equal(prevented, false, 'IME 组合态 Enter 不应触发发送');
    assert.equal(callCount, 0);

    // Shift+Enter 不发送
    ta1.dispatchEvent({ type: 'keydown', key: 'Enter', shiftKey: true, preventDefault: () => { prevented = true; } });
    assert.equal(prevented, false, 'Shift+Enter 应换行不发送');
    assert.equal(callCount, 0);

    // 普通 Enter 发送
    ta1.dispatchEvent({ type: 'keydown', key: 'Enter', preventDefault: () => { prevented = true; }, stopPropagation: () => {} });
    assert.equal(prevented, true);
    await new Promise(r => setTimeout(r, 20));
    assert.equal(callCount, 1);
    assert.equal(ctx.StudySupport.questionChat(opts.key).turns.length, 2, '回复成功后应落盘 1 轮（2 条）记录');
    assert.equal(ctx.StudySupport.questionChat(opts.key).draft, '', '发送成功后清空草稿');

    // 模拟 App.rerender()：销毁旧节点并重建，应保持展开态和历史对话
    document.body.removeChild(node0);
    const node1 = ctx.QuestionFollowup.create(opts);
    document.body.appendChild(node1);
    assert.equal(node1.querySelector('.q-followup-panel').hidden, false, '重绘后保持展开态');
    assert.equal(node1.querySelectorAll('.q-followup-turn').length, 2, '重绘后完整展示已保存的问答记录');

    // 发起第 2 次追问并点击取消等待，保留草稿
    const ta2 = node1.querySelector('.q-followup-input');
    ta2.value = '再举个生活里的例子';
    ta2.dispatchEvent({ type: 'input' });
    node1.querySelector('.q-followup-send-btn').click();
    await new Promise(r => setTimeout(r, 10));
    const cancelBtn = node1.querySelector('.q-followup-cancel-btn');
    assert.ok(cancelBtn, '请求中应显示取消等待按钮');
    cancelBtn.click();
    await new Promise(r => setTimeout(r, 15));
    assert.equal(ctx.StudySupport.questionChat(opts.key).draft, '再举个生活里的例子', '取消等待后必须保留草稿');
    assert.equal(ctx.StudySupport.questionChat(opts.key).turns.length, 2, '取消后不得写入额外回复');

    // 收起后入口显示轮数
    node1.querySelector('.q-followup-toggle').click();
    assert.ok(node1.querySelector('.q-followup-toggle').textContent.includes('1 轮'), '收起后入口提示已有轮数');

    // 重新展开并二次确认清空（不用原生 confirm）
    node1.querySelector('.q-followup-toggle').click();
    node1.querySelector('.q-followup-clear').click();
    assert.ok(node1.querySelector('.q-followup-clear-confirm'), '点击清空后展示内联二次确认');
    node1.querySelector('.is-danger').click();
    assert.equal(ctx.StudySupport.questionChat(opts.key).turns.length, 0, '确认清空后删除本题追问记录');
    ctx.QuestionFollowup.abortAll();
    ok('QuestionFollowup UI 全链路（收起/展开/IME/Enter/重绘保活/取消/未配置/内联确认清空）');
  }

  /* 4. 静态契约：index.html 加载顺序、CSS 守卫与页面接入边界 */
  {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const cssIdx = html.indexOf('css/question-followup.css');
    const chatMdIdx = html.indexOf('js/ui/chat_markdown.js');
    const qfuIdx = html.indexOf('js/ui/question-followup.js');
    const appIdx = html.indexOf('js/ui/app.js');
    const seedIdx = html.indexOf('js/data/scienceGuideSeed.js');
    const finishIdx = html.indexOf('js/core/science-guide-modules-finish.js');
    assert.ok(cssIdx > 0, 'index.html 必须加载 css/question-followup.css');
    assert.ok(qfuIdx > chatMdIdx && qfuIdx < appIdx, 'question-followup.js 必须在 chat_markdown.js 之后、app.js 之前加载');
    assert.ok(!(qfuIdx > seedIdx && qfuIdx < finishIdx), 'question-followup.js 不得插入理科旧模块 seed..finish 区间内');

    const css = fs.readFileSync(path.join(root, 'css/question-followup.css'), 'utf8');
    assert.ok(css.includes('.q-followup-panel[hidden]') && css.includes('display: none !important'), 'CSS 必须带 [hidden] 守卫');
    assert.ok(css.includes('html[data-theme="dark"]'), 'CSS 必须适配暗色主题');
    assert.ok(css.includes('prefers-reduced-motion: reduce'), 'CSS 必须提供减弱动态效果降级');

    const physicsJs = fs.readFileSync(path.join(root, 'js/ui/pages-physics.js'), 'utf8');
    const teachingJs = fs.readFileSync(path.join(root, 'js/ui/pages-teaching.js'), 'utf8');
    const flowJs = fs.readFileSync(path.join(root, 'js/ui/pages-study-flow.js'), 'utf8');
    const topicJs = fs.readFileSync(path.join(root, 'js/ui/pages-topic-test.js'), 'utf8');
    const papersJs = fs.readFileSync(path.join(root, 'js/ui/pages-papers.js'), 'utf8');
    const wlJs = fs.readFileSync(path.join(root, 'js/ui/word-lookup.js'), 'utf8');

    assert.ok(physicsJs.includes('QuestionFollowup.create'), 'pages-physics.js 已接入 QuestionFollowup');
    assert.ok(teachingJs.includes('QuestionFollowup.create'), 'pages-teaching.js 已接入 QuestionFollowup');
    assert.ok(flowJs.includes('QuestionFollowup.create'), 'pages-study-flow.js 已接入 QuestionFollowup');
    assert.equal(topicJs.includes('QuestionFollowup'), false, 'pages-topic-test.js 按边界不接入');
    assert.equal(papersJs.includes('QuestionFollowup'), false, 'pages-papers.js 按边界不接入');
    assert.ok(wlJs.includes('.q-followup'), 'word-lookup.js 已排除 .q-followup 避免误触发点词');
    ok('index.html 加载顺序 / CSS 守卫 / 页面接入范围与点词隔离契约');
  }

  /* 5. 错题归因全链路（阅卷顺带归因 / 单选刚错自动异步归因 / 历史旧错题不偷跑 / 手改保存 / 结合追问重归 / 答对题不显示） */
  {
    const calls = [];
    const syncCalls = [];
    const { ctx, document } = makeSandbox(mockFetchOk(async (url, body) => {
      if (url.endsWith('/api/mobile/snapshot')) {
        syncCalls.push(body);
        return { payload: { ok: true } };
      }
      calls.push(body);
      const userText = (body.messages[1] && body.messages[1].content) || '';
      if (userText.includes('【学生追问对话')) {
        return { payload: { ok: true, data: { content: '把集族元素 {0} 误判为数字集合。次日重测建议：重点考 {2}∈A 与 {2}⊆A 包装层级。' } } };
      }
      if (body.response_format && body.response_format.type === 'json_object') {
        return {
          payload: {
            ok: true,
            data: {
              content: JSON.stringify({
                correct: false,
                score: { earned: 2, total: 6 },
                rubric_results: [{ criterion: '第(3)问层级辨析', status: 'miss', earned: 0, total: 2, comment: '层级混淆' }],
                thought: '第(3)问混淆了集合作为元素的层级。',
                solution: '应为 $\\{0\\} \\in M$。',
                standard_answer: '$\\{0\\} \\in M$',
                error_attribution: '混淆了集族元素与子集层级。次日重测建议：单独考查集合作为元素时的 $\\in$ 与 $\\subseteq$ 辨析。'
              })
            }
          }
        };
      }
      return { payload: { ok: true, data: { content: '遗漏空集分支 $A=\\varnothing$。次日重测建议：加练含参区间左端点大于右端点的空集边界。' } } };
    }));
    await ctx.AI.init();

    // 5a. AI.gradeQuestion 现行契约：不要求弱模型顺带产出 error_attribution，专注判分与错因定位
    const gRes = await ctx.AI.gradeQuestion({
      subject: 'math',
      questionType: 'open',
      maxScore: 6,
      stem: '判断 {0}∈M 与 {0}⊆M',
      standardAnswer: '{0}∈M',
      studentAnswer: '{0}⊆M'
    });
    assert.equal(gRes.ok, true);
    assert.equal(gRes.data.error_attribution, undefined, 'gradeQuestion 现行契约不再由前端弱模型透传 error_attribution');
    const gradeSys = (calls[calls.length - 1].messages[0] && calls[calls.length - 1].messages[0].content) || '';
    assert.ok(!gradeSys.includes('"error_attribution"'), 'gradeQuestion 系统提示词不得再要求前端弱模型输出 error_attribution');

    // 5b. 答对题与错题均不在前端渲染弱模型错题归因单框，也不偷跑 AI.attributeMistake
    const beforeCalls = calls.length;
    const okNode = ctx.QuestionFollowup.create({
      key: 'lesson:math:MATH-LOGIC-0002:r2:Q_OK',
      subject: 'math',
      kid: 'MATH-LOGIC-0002',
      round: 2,
      question: { id: 'Q_OK', type: 'mcq', prompt: '测试题', options: ['A', 'B'], answer: 'A' },
      studentAnswer: 'A',
      correct: true,
      submittedAt: new Date().toISOString()
    });
    document.body.appendChild(okNode);
    assert.equal(okNode.querySelector('.q-attr'), null, '答对题不得显示错题归因框');

    const mcqKey = 'lesson:math:MATH-LOGIC-0002:r2:MATH-LOGIC-0002-P02';
    const mcqNode = ctx.QuestionFollowup.create({
      key: mcqKey,
      subject: 'math',
      kid: 'MATH-LOGIC-0002',
      round: 2,
      question: { id: 'MATH-LOGIC-0002-P02', type: 'mcq', prompt: '若 A⊆B 求 m 范围', options: ['A1', 'B1', 'C1', 'D1'], answer: 'C' },
      studentAnswer: 'C',
      correct: false,
      markedWrongManually: true,
      submittedAt: new Date().toISOString()
    });
    document.body.appendChild(mcqNode);
    await new Promise(r => setTimeout(r, 25));
    assert.equal(mcqNode.querySelector('.q-attr'), null, '前端现行契约已停用弱模型错题归因单框，不渲染 .q-attr');
    assert.equal(calls.length, beforeCalls, '单选题刚判错不得自动偷跑弱模型 AI.attributeMistake');

    // 5c. 历史错题归因数据仍可在 StudySupport 中完整读写并保留兼容，且 AI.attributeMistake 接口仍可显式调用
    const histKey = 'lesson:math:MATH-LOGIC-0001:r1:OLD-Q';
    ctx.StudySupport.saveMistakeAttribution(histKey, {
      note: '历史归因记录：漏验互异性。',
      source: 'user',
      subject: 'math',
      kid: 'MATH-LOGIC-0001',
      round: 1,
      qid: 'OLD-Q'
    }, true);
    const savedHist = ctx.StudySupport.mistakeAttribution(histKey);
    assert.equal(savedHist.source, 'user');
    assert.equal(savedHist.note, '历史归因记录：漏验互异性。');
    assert.ok(syncCalls.length >= 1, '保存历史错题归因后应触发快照同步');

    const directAttr = await ctx.AI.attributeMistake({
      subject: 'math',
      questionType: 'mcq',
      stem: '若 A⊆B 求 m 范围',
      standardAnswer: 'C',
      studentAnswer: 'A',
      followupTurns: [
        { role: 'user', content: '我以为 {0} 是集合不能用 ∈' },
        { role: 'assistant', content: '在这里 M 是集族，{0} 是 M 的元素，所以用 ∈。' }
      ]
    });
    assert.equal(directAttr.ok, true);
    assert.ok(directAttr.note && directAttr.note.includes('包装层级'), '显式调用 AI.attributeMistake（兼容接口）仍正常工作');
    ctx.QuestionFollowup.abortAll();
    ok('错题归因现行契约（停用前端自动弱模型归因 / 历史数据可读写 / 追问与兼容接口正常）');
  }

  /* 6. 历史归因存在时前端保持不展示 .q-attr + 答题框公式实时预览与已交作答渲染 */
  {
    const mathRenderedNodes = [];
    const { ctx, document } = makeSandbox(mockFetchOk(async () => ({ payload: { ok: true } })));
    ctx.Pages = { kb: {}, courses: {} };
    ctx.Subjects = { registry: { math: { name: '数学' }, english: { name: '英语' } }, active: () => 'math' };
    ctx.renderMathInElement = (el) => {
      mathRenderedNodes.push({ el, text: el.textContent });
      el.setAttribute('data-katex-rendered', '1');
    };
    vm.runInContext(fs.readFileSync(path.join(root, 'js/ui/pages-library.js'), 'utf8'), ctx, { filename: 'js/ui/pages-library.js' });

    // 6a. 即使历史数据里存有 mistakeAttribution，前端批改卡仍按现行契约不渲染 .q-attr，数据本身保持无损可读
    const attrKey = 'lesson:math:MATH-LOGIC-0002:r3:MATH-LOGIC-0002-P03';
    ctx.StudySupport.saveMistakeAttribution(attrKey, {
      note: '本题卡点：只写 $-3\\notin S$，未说明 $\\{0\\}\\subseteq M$。',
      source: 'ai',
      subject: 'math',
      kid: 'MATH-LOGIC-0002',
      round: 3,
      qid: 'MATH-LOGIC-0002-P03'
    }, true);
    const attrNode = ctx.QuestionFollowup.create({
      key: attrKey,
      subject: 'math',
      kid: 'MATH-LOGIC-0002',
      round: 3,
      question: { id: 'MATH-LOGIC-0002-P03', type: 'open', prompt: '判断', answer: '$\\{0\\}\\in M$' },
      studentAnswer: '{0}⊆M',
      correct: false,
      submittedAt: '2026-11-20T08:00:00.000Z'
    });
    document.body.appendChild(attrNode);
    assert.equal(attrNode.querySelector('.q-attr'), null, '现行契约下前端不渲染旧版 .q-attr 卡片');
    assert.ok(ctx.StudySupport.mistakeAttribution(attrKey).note.includes('-3\\notin S'), '历史归因存储记录保持完整可读');

    // 6b. LearningUI.formatPreviewMath 规范化能力与防误触边界
    const r1 = ctx.LearningUI.formatPreviewMath('(∁ UA)∪(∁ U B)=U', { subject: 'math' });
    assert.equal(r1.hasMath, true);
    assert.ok(r1.text.includes('\\complement_{U} A') && r1.text.includes('\\complement_{U} B') && r1.text.includes('\\cup'), '应将 (∁ UA)∪(∁ U B)=U 转为标准补集与并集 LaTeX: ' + r1.text);

    const r2 = ctx.LearningUI.formatPreviewMath('（1）由德摩根律知 (∁ UA)∪(∁ U B) = ∁U(A∩B)，所以 B ⊆ ∁_U A。', { subject: 'math' });
    assert.equal(r2.hasMath, true);
    assert.ok(r2.text.includes('（1）由德摩根律知 ') && r2.text.includes('\\complement_{U} (A \\cap B)') && r2.text.includes('B \\subseteq \\complement_{U} A'), '中英混排公式段应精准转换: ' + r2.text);

    const r3 = ctx.LearningUI.formatPreviewMath('{0} ∈ M 且 a <= -2, 10^-3', { subject: 'math' });
    assert.equal(r3.hasMath, true);
    assert.ok(r3.text.includes('\\{0\\} \\in M') && r3.text.includes('\\le -2') && r3.text.includes('10^{-3}'), '集合花括号、不等号与负指数应规范转换: ' + r3.text);

    const r4 = ctx.LearningUI.formatPreviewMath('先分类讨论空集，再检验左右端点。', { subject: 'math' });
    assert.equal(r4.hasMath, false, '纯中文作答不得误触发公式预览');

    const r5 = ctx.LearningUI.formatPreviewMath('(1) 先写定义', { subject: 'math' });
    assert.equal(r5.hasMath, false, '题号 (1) 不得误判为公式');

    const r6 = ctx.LearningUI.formatPreviewMath('The quick brown fox jumps over a_b.', { subject: 'english' });
    assert.equal(r6.hasMath, false, '英语学科纯文本不得触发理科公式转换');

    const r7 = ctx.LearningUI.formatPreviewMath('已有公式 $(\\complement_U A) \\cup (\\complement_U B) = U$', { subject: 'math' });
    assert.equal(r7.hasMath, true);
    assert.equal(r7.text, '已有公式 $(\\complement_U A) \\cup (\\complement_U B) = U$', '已有 $...$ 包裹的公式必须原样保护');

    // 6c. createMathPreview 实时联动答题框（无公式自动隐藏，输入公式自动渲染）
    const ansTa = document.createElement('textarea');
    ansTa.value = '';
    const prevBox = ctx.LearningUI.createMathPreview(ansTa, { subject: 'math' });
    assert.equal(prevBox.hidden, true, '空答题框不得显示公式预览');
    ansTa.value = '(∁ UA)∪(∁ U B)=U';
    ansTa.dispatchEvent({ type: 'input' });
    await new Promise(r => setTimeout(r, 110));
    assert.equal(prevBox.hidden, false, '输入数学公式后应自动显示实时预览');
    const prevBody = prevBox.querySelector('.math-answer-preview-body');
    assert.equal(prevBody.getAttribute('data-katex-rendered'), '1', '实时预览内容必须调用 KaTeX 渲染');
    assert.ok(prevBody.textContent.includes('\\complement_{U} A'), '预览区应渲染规范化后的补集公式');

    // 6d. aiGradingCard「我的作答」自动规范化纯文本公式以便 KaTeX 渲染
    const card = ctx.LearningUI.aiGradingCard(
      { id: 'MATH-LOGIC-0003-P07', type: 'open', subject: 'math', answer: '$B \\subseteq \\complement_U A$' },
      { score: { earned: 6, total: 8, percentage: 75 }, rubric_results: [] },
      '(∁ UA)∪(∁ U B)=U',
      false,
      []
    );
    assert.ok(card.textContent.includes('\\complement_{U} A'), '已提交的「我的作答」应支持纯文本公式渲染');

    // 6e. 静态契约：页面接入与 CSS 守卫
    const libJs = fs.readFileSync(path.join(root, 'js/ui/pages-library.js'), 'utf8');
    const phyJs = fs.readFileSync(path.join(root, 'js/ui/pages-physics.js'), 'utf8');
    const sfJs = fs.readFileSync(path.join(root, 'js/ui/pages-study-flow.js'), 'utf8');
    const sciCss = fs.readFileSync(path.join(root, 'css/science-reading.css'), 'utf8');
    const qfCss = fs.readFileSync(path.join(root, 'css/question-followup.css'), 'utf8');
    assert.ok(libJs.includes('installKatexCopyHandler'), 'pages-library.js 必须注册 KaTeX 复制保真监听');
    assert.ok(phyJs.includes('U.createMathPreview'), 'pages-physics.js 必须接入答题框公式实时预览');
    assert.ok(sfJs.includes('U.createMathPreview'), 'pages-study-flow.js 必须接入补习答题框公式实时预览');
    assert.ok(sciCss.includes('.math-answer-preview[hidden]'), 'science-reading.css 必须提供 .math-answer-preview[hidden] 守卫');
    assert.ok(qfCss.includes('.q-attr-display[hidden]') && qfCss.includes('.q-attr-input[hidden]'), 'question-followup.css 必须提供展示/编辑态 [hidden] 守卫');
    ok('错题归因 KaTeX 渲染与点选编辑 + 答题框公式实时预览与复制保真全链路');
  }

  // ==================== 7. 已提交公式渲染展示 + 公式符号补强 + 大题吸顶对照与左右分栏 ====================
  {
    const { ctx, document } = makeSandbox(async () => ({ ok: true, json: async () => ({}) }));
    const winListeners = Object.create(null);
    ctx.innerWidth = 1360;
    ctx.innerHeight = 820;
    ctx.addEventListener = (t, fn) => { (winListeners[t] = winListeners[t] || []).push(fn); };
    ctx.removeEventListener = (t, fn) => {
      const list = winListeners[t];
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    };
    ctx.renderMathInElement = (el) => {
      el.setAttribute('data-katex-rendered', '1');
    };
    ctx.Pages = { kb: {}, courses: {} };
    vm.runInContext(fs.readFileSync(path.join(root, 'js/ui/pages-library.js'), 'utf8'), ctx, { filename: 'js/ui/pages-library.js' });

    // 7a. 截图同款公式、误带内侧空格的 $ ... $、Unicode ∵/∴/²/⁻¹ 与货币防误触
    const shotText = '(1) 假设 $3 \\in S$\n则有 $-3 \\in S$\n$\\because S \\subseteq A$\n推出 $3 \\in A$\n与 $3 \\notin A$ 矛盾\n$\\therefore 3 \\notin S$';
    const rs = ctx.LearningUI.formatPreviewMath(shotText, { subject: 'math' });
    assert.equal(rs.hasMath, true);
    assert.equal(rs.text, shotText, '标准行内 LaTeX（含 \\because / \\therefore / \\subseteq / \\notin）应完整原样保护');

    const rSpaced = ctx.LearningUI.formatPreviewMath('假设 $ 3 \\in S $ 且 $ \\because S \\subseteq A $', { subject: 'math' });
    assert.equal(rSpaced.hasMath, true);
    assert.equal(rSpaced.text, '假设 $3 \\in S$ 且 $\\because S \\subseteq A$', '误带内侧空格的行内公式应修剪为单 $，绝不二次包成 $$');

    const rMoney = ctx.LearningUI.formatPreviewMath('价格是 $ 50 和 $ 80 元', { subject: 'math' });
    assert.equal(rMoney.hasMath, false, '普通货币数字不得被误判为公式');

    const rUni = ctx.LearningUI.formatPreviewMath('∵ S ⊆ A，∴ x² + 10⁻¹ > 0', { subject: 'math' });
    assert.equal(rUni.hasMath, true);
    assert.ok(rUni.text.includes('\\because') && rUni.text.includes('\\therefore') && rUni.text.includes('x^2') && rUni.text.includes('10^{-1}'),
      'Unicode ∵/∴ 与上下标应转为标准 LaTeX: ' + rUni.text);

    // 7b. 已提交作答 KaTeX 渲染展示框：隐藏 disabled 原 textarea 但保留其 DOM 与 value
    const rawTa = document.createElement('textarea');
    rawTa.disabled = true;
    rawTa.value = shotText;
    const subView = ctx.LearningUI.attachSubmittedAnswerView(rawTa, shotText, { subject: 'math', label: '已提交作答' });
    assert.ok(subView, '应生成已提交作答渲染框');
    assert.equal(rawTa.classList.contains('answer-ctrl-rendered-hidden'), true, '应隐藏原始 disabled textarea 避免裸显 LaTeX 源码');
    assert.equal(rawTa.value, shotText, '原始 textarea DOM 与 value 必须保持完好');
    const subBody = subView.querySelector('.submitted-answer-body');
    assert.equal(subBody.getAttribute('data-katex-rendered'), '1', '已提交作答展示框必须调用 KaTeX 渲染');
    assert.ok(subView.querySelector('.submitted-answer-copy'), '非空已提交作答应提供复制原文按钮');

    // 7c. aiGradingCard hideMyAnswer 选项避免上下重复，默认调用仍保留「我的作答」
    const cardHidden = ctx.LearningUI.aiGradingCard(
      { id: 'MATH-LOGIC-0002-P03', type: 'open', subject: 'math', answer: '$3 \\notin S$' },
      { score: { earned: 4, total: 10, percentage: 40 }, rubric_results: [] },
      shotText,
      false,
      [],
      { hideMyAnswer: true }
    );
    assert.equal(cardHidden.textContent.includes('假设 $3 \\in S$'), false, 'hideMyAnswer=true 时批改卡不应重复输出我的作答');

    // 7d. 公式实时预览支持折叠/展开
    const editTa = document.createElement('textarea');
    editTa.value = '$3 \\in S$';
    const previewBox = ctx.LearningUI.createMathPreview(editTa, { subject: 'math' });
    const togglePrevBtn = previewBox.querySelector('.math-answer-preview-toggle');
    const previewBody = previewBox.querySelector('.math-answer-preview-body');
    assert.ok(togglePrevBtn && previewBody, '公式实时预览应提供收起/展开按钮');
    togglePrevBtn.click();
    assert.equal(previewBody.hidden, true, '点击收起后预览正文应隐藏');
    togglePrevBtn.click();
    assert.equal(previewBody.hidden, false, '再次点击应重新展开预览正文');

    // 7e. 大题顶部「题干对照吸顶条」+ 宽屏「左右对照」切换 + 窄屏自动回退 + 离页清理
    const viewEl = document.createElement('main');
    viewEl.id = 'view';
    viewEl.getBoundingClientRect = () => ({ left: 220, top: 60, width: ctx.innerWidth - 220, height: 1200, bottom: 1260 });
    const pageWrap = document.createElement('div');
    pageWrap.classList.add('science-study');
    const qSection = document.createElement('section');
    qSection.classList.add('physics-question');
    qSection.setAttribute('data-stem-dock-question', '1');
    const splitBtn = ctx.LearningUI.createSplitToggleBtn();
    const stemPane = document.createElement('div');
    stemPane.classList.add('question-stem-pane');
    const qH3 = document.createElement('h3');
    qH3.textContent = '第 3 题 · 集合与对称子集（满分 12 分）';
    const qPrompt = document.createElement('p');
    qPrompt.classList.add('course-prompt');
    qPrompt.textContent = '已知非空集合 $A$，判断 $\\{0\\} \\in M$ 是否成立。';
    stemPane.appendChild(qH3);
    stemPane.appendChild(splitBtn);
    stemPane.appendChild(qPrompt);
    const workPane = document.createElement('div');
    workPane.classList.add('question-work-pane');
    workPane.appendChild(editTa);
    qSection.appendChild(stemPane);
    qSection.appendChild(workPane);
    pageWrap.appendChild(qSection);
    viewEl.appendChild(pageWrap);
    document.body.appendChild(viewEl);

    // 模拟已向下滚过题干，正在下方书写大题
    stemPane.getBoundingClientRect = () => ({ left: 260, top: -180, width: 820, height: 160, bottom: -20 });
    workPane.getBoundingClientRect = () => ({ left: 260, top: 10, width: 820, height: 560, bottom: 570 });
    qSection.getBoundingClientRect = () => ({ left: 260, top: -180, width: 820, height: 750, bottom: 570 });

    ctx.LearningUI.attachQuestionStemDock(viewEl);
    const dock = document.getElementById('questionStemDock');
    assert.ok(dock, '长题页面应挂载 #questionStemDock');
    assert.equal(dock.hidden, false, '当原题干滚出顶部且答题区仍在视口内时，吸顶对照条应自动显现');
    assert.ok(dock.textContent.includes('已知非空集合'), '吸顶对照条应展示当前大题题干');

    // 收起与展开吸顶条
    const dockBtns = dock.querySelectorAll('.question-stem-dock-btn');
    const dockCollapse = dockBtns.find(b => b.textContent === '收起');
    assert.ok(dockCollapse, '吸顶条应提供收起按钮');
    dockCollapse.click();
    assert.equal(dock.classList.contains('is-collapsed'), true, '点击收起后应进入折叠态');
    dockCollapse.click();
    assert.equal(dock.classList.contains('is-collapsed'), false, '再次点击应展开吸顶条');

    // 宽屏点击「左右对照」切入分栏，吸顶条自动让位隐藏
    splitBtn.click();
    assert.equal(qSection.classList.contains('is-split-compare'), true, '宽屏点击左右对照应开启分栏布局');
    assert.equal(pageWrap.classList.contains('has-split-question'), true, '外层容器应放宽最大宽度以容纳双栏');
    assert.equal(dock.hidden, true, '处于有效左右对照分栏时，顶部吸顶条应自动隐藏');

    // 模拟右侧打开草稿纸/窄屏（view 宽 < 980px），自动优雅回退单列并恢复吸顶条
    ctx.innerWidth = 960;
    (winListeners.resize || []).forEach(fn => fn());
    assert.equal(qSection.classList.contains('is-split-compact'), true, '可用宽度不足时应标记 is-split-compact 自动回退单列');
    assert.equal(qSection.classList.contains('is-split-compare'), false, '窄屏下应暂停分栏避免挤压');
    assert.equal(dock.hidden, false, '回退单列后顶部吸顶条应自动接管护航');

    // 底部提交区上下滑动热路径验证：零逐帧 getBoundingClientRect、迟滞防抖、同题回滑零重复 cloneNode
    let rectCallsDuringScroll = 0;
    const origStemRect = stemPane.getBoundingClientRect;
    const origWorkRect = workPane.getBoundingClientRect;
    const origQRect = qSection.getBoundingClientRect;
    stemPane.getBoundingClientRect = () => { rectCallsDuringScroll++; return origStemRect(); };
    workPane.getBoundingClientRect = () => { rectCallsDuringScroll++; return origWorkRect(); };
    qSection.getBoundingClientRect = () => { rectCallsDuringScroll++; return origQRect(); };
    let cloneCallsDuringScroll = 0;
    const origPromptClone = qPrompt.cloneNode.bind(qPrompt);
    qPrompt.cloneNode = (deep) => { cloneCallsDuringScroll++; return origPromptClone(deep); };

    // 微滑 10px 跨过旧阈值 (570 - 462 = 108 < baseTop+110) 仍在迟滞带内 (> baseTop+88)，不闪烁隐藏
    ctx.scrollY = 462;
    (winListeners.scroll || []).forEach(fn => fn());
    assert.equal(dock.hidden, false, '底部提交区小幅微滑落在迟滞带内时吸顶条不得反复闪隐');

    // 滑到最底部彻底滚离本题 -> 隐藏吸顶条
    ctx.scrollY = 520;
    (winListeners.scroll || []).forEach(fn => fn());
    assert.equal(dock.hidden, true, '完全滚离答题区底部时吸顶条应隐藏');

    // 反向回滑回到同一道题 -> 复用已克隆题干 DOM，零重复 cloneNode、零同步 getBoundingClientRect
    ctx.scrollY = 0;
    (winListeners.scroll || []).forEach(fn => fn());
    assert.equal(dock.hidden, false, '反向回滑回到原题答题区时吸顶条应立即恢复显现');
    assert.equal(rectCallsDuringScroll, 0, '常规滚屏帧中大题吸顶条不得逐帧调用 getBoundingClientRect 触发同步回流');
    assert.equal(cloneCallsDuringScroll, 0, '同题滚出再回滑时必须复用已挂载题干，不得重复深拷贝克隆');

    // 离页清理：必须摘除 #questionStemDock 并解绑 scroll/resize 监听
    ctx.LearningUI.cleanupQuestionDock();
    assert.equal(document.getElementById('questionStemDock'), null, '离页清理后不得残留 #questionStemDock');
    assert.equal((winListeners.scroll || []).length, 0, '离页清理后必须移除 window scroll 监听');
    assert.equal((winListeners.resize || []).length, 0, '离页清理后必须移除 window resize 监听');

    // 7f. 静态接入契约检查
    const phyJs2 = fs.readFileSync(path.join(root, 'js/ui/pages-physics.js'), 'utf8');
    const teachJs2 = fs.readFileSync(path.join(root, 'js/ui/pages-teaching.js'), 'utf8');
    const sfJs2 = fs.readFileSync(path.join(root, 'js/ui/pages-study-flow.js'), 'utf8');
    const ttJs2 = fs.readFileSync(path.join(root, 'js/ui/pages-topic-test.js'), 'utf8');
    const papJs2 = fs.readFileSync(path.join(root, 'js/ui/pages-papers.js'), 'utf8');
    const appJs2 = fs.readFileSync(path.join(root, 'js/ui/app.js'), 'utf8');
    const css2 = fs.readFileSync(path.join(root, 'css/science-reading.css'), 'utf8');
    assert.ok(phyJs2.includes('attachSubmittedAnswerView') && phyJs2.includes('data-stem-dock-question'), 'pages-physics.js 必须接入已提交公式渲染与大题对照');
    assert.ok(teachJs2.includes('attachSubmittedAnswerView') && teachJs2.includes('data-stem-dock-question'), 'pages-teaching.js 必须接入已提交公式渲染与大题对照');
    assert.ok(sfJs2.includes('attachSubmittedAnswerView') && sfJs2.includes('data-stem-dock-question'), 'pages-study-flow.js 必须接入已提交公式渲染与大题对照');
    assert.ok(ttJs2.includes('createMathPreview') && ttJs2.includes('attachSubmittedAnswerView'), 'pages-topic-test.js 必须接入公式预览与已提交公式渲染');
    assert.ok(papJs2.includes('createMathPreview') && papJs2.includes('attachSubmittedAnswerView'), 'pages-papers.js 必须接入公式预览与已提交公式渲染');
    assert.ok(appJs2.includes('LearningUI.cleanupQuestionDock') && appJs2.includes('LearningUI.attachQuestionStemDock'), 'app.js 必须接管大题题干对照的离页清理与挂载');
    assert.ok(css2.includes('.question-stem-dock[hidden]') && css2.includes('.answer-ctrl-rendered-hidden'), 'science-reading.css 必须包含 [hidden] 守卫与隐藏类');
    ok('已提交公式渲染展示 + 公式符号补强 + 大题吸顶对照与左右分栏全链路');
  }

  console.log(`\nALL PASSED (${passed} groups)`);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
