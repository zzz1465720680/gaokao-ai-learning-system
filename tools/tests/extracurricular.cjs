/* ==========================================================================
   extracurricular.cjs — 课外拓展微课书架与深度电子书专项回归测试
   覆盖：
   1. 数据层完整性（4 篇 10 课、每课 ≥3000 汉字、SVG 原理图、数理小窗、3 句话、术语卡、零选择题）
   2. Store SCHEMA=4 兼容性、extracurricular 独立容器自愈、导入冲突 keep-local 与物理隔离（B1/B2）
   3. 页面渲染（书架视图 → 单课深度阅读器 → 标记已读 → 隐藏 #statusBadge → StudyAssist / StudySupport 联动）
   ========================================================================== */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function makeMiniDom() {
  function createEl(tag) {
    const el = {
      tagName: String(tag || 'DIV').toUpperCase(),
      nodeType: 1,
      id: '',
      className: '',
      textContent: '',
      _innerHTML: '',
      get innerHTML() { return this._innerHTML; },
      set innerHTML(v) {
        this._innerHTML = String(v == null ? '' : v);
        if (this._innerHTML === '') {
          this.children.length = 0;
          this.childNodes.length = 0;
        }
      },
      get firstChild() { return this.childNodes[0] || null; },
      hidden: false,
      value: '',
      selected: false,
      attributes: {},
      listeners: {},
      isConnected: true,
      classList: {
        _set: new Set(),
        _sync() { el.className = Array.from(this._set).join(' '); },
        add(...names) { names.forEach(n => n && this._set.add(n)); this._sync(); },
        remove(...names) { names.forEach(n => this._set.delete(n)); this._sync(); },
        toggle(n, force) {
          const on = force !== undefined ? !!force : !this._set.has(n);
          if (on) this._set.add(n); else this._set.delete(n);
          this._sync();
          return on;
        },
        contains(n) { return this._set.has(n); }
      },
      setAttribute(k, v) {
        this.attributes[k] = String(v);
        if (k === 'id') this.id = String(v);
        if (k === 'class') {
          this.className = String(v);
          this.classList._set = new Set(String(v).split(/\s+/).filter(Boolean));
        }
      },
      getAttribute(k) {
        if (k === 'id') return this.id || this.attributes.id || null;
        if (k === 'class') return this.className || null;
        return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null;
      },
      appendChild(child) {
        if (!child) return child;
        child.parentNode = this;
        child.parentElement = this;
        this.children.push(child);
        this.childNodes.push(child);
        return child;
      },
      removeChild(child) {
        this.children = this.children.filter(c => c !== child);
        this.childNodes = this.childNodes.filter(c => c !== child);
        if (child) { child.parentNode = null; child.parentElement = null; }
        return child;
      },
      insertBefore(node, ref) {
        return this.appendChild(node);
      },
      remove() {
        if (this.parentNode) this.parentNode.removeChild(this);
      },
      addEventListener(type, fn) {
        (this.listeners[type] = this.listeners[type] || []).push(fn);
      },
      removeEventListener() {},
      getBoundingClientRect() {
        return { top: 0, left: 0, right: 800, bottom: 600, width: 800, height: 600 };
      },
      scrollIntoView() {},
      querySelector(sel) {
        return this.querySelectorAll(sel)[0] || null;
      },
      querySelectorAll(sel) {
        const out = [];
        const parts = String(sel).split(',').map(s => s.trim()).filter(Boolean);
        function matchSingle(node, s) {
          if (!node || node.nodeType !== 1) return false;
          if (s.startsWith('#')) return node.id === s.slice(1);
          if (s.startsWith('.')) {
            const req = s.split('.').filter(Boolean);
            const cls = new Set(String(node.className || '').split(/\s+/).filter(Boolean));
            return req.every(c => cls.has(c));
          }
          if (s.includes(' ')) {
            const segs = s.split(/\s+/);
            return matchSingle(node, segs[segs.length - 1]);
          }
          return node.tagName === s.toUpperCase();
        }
        function walk(n) {
          (n.children || []).forEach(c => {
            if (parts.some(p => matchSingle(c, p))) out.push(c);
            walk(c);
          });
        }
        walk(this);
        return out;
      }
    };
    // 与真实 DOM 一致：树指针与 style 设为不可枚举，防止 Node assert 失败时递归展开整棵 DOM 树导致 OOM
    Object.defineProperties(el, {
      ownerDocument: { value: null, writable: true, enumerable: false, configurable: true },
      children: { value: [], writable: true, enumerable: false, configurable: true },
      childNodes: { value: [], writable: true, enumerable: false, configurable: true },
      parentNode: { value: null, writable: true, enumerable: false, configurable: true },
      parentElement: { value: null, writable: true, enumerable: false, configurable: true },
      style: {
        value: {
          setProperty(k, v) { this[k] = v; },
          getPropertyValue(k) { return this[k] || ''; }
        },
        writable: true,
        enumerable: false,
        configurable: true
      }
    });
    return el;
  }

  const byId = {};
  const body = createEl('BODY');
  const docEl = createEl('HTML');
  docEl.clientWidth = 1280;
  docEl.clientHeight = 800;

  function reg(id, tag) {
    const el = createEl(tag || 'DIV');
    el.id = id;
    byId[id] = el;
    body.appendChild(el);
    return el;
  }

  ['view', 'pageTitle', 'pageSub', 'topbarPageSlot', 'statusBadge', 'brandVer', 'footVer', 'footSave',
   'storageAlert', 'sideCountdown', 'sideDayInfo', 'askAiBtn', 'fullscreenBtn', 'reloadBtn', 'themeBtn', 'menuBtn'].forEach(id => reg(id));

  const sidebar = reg('sidebar', 'ASIDE');
  sidebar.className = 'sidebar';
  const nav = reg('nav', 'NAV');
  nav.className = 'nav';
  [
    ['today', '今天', 'nav-item'],
    ['courses', '课程库', 'nav-item'],
    ['records', '学习记录', 'nav-item'],
    ['chineseWorkbench', '语文训练', 'nav-item'],
    ['extracurricular', '课外拓展', 'nav-extra-item'],
    ['settings', '设置', 'nav-item']
  ].forEach(([pg, label, cls]) => {
    const a = createEl('A');
    a.className = cls;
    a.setAttribute('href', '#' + pg);
    a.setAttribute('data-page', pg);
    a.textContent = label;
    nav.appendChild(a);
  });
  sidebar.appendChild(nav);

  const topbar = createEl('HEADER');
  topbar.className = 'topbar';
  const topbarRight = createEl('DIV');
  topbarRight.className = 'topbar-right';
  topbarRight.appendChild(byId.statusBadge);
  topbarRight.appendChild(byId.askAiBtn);
  topbarRight.appendChild(byId.fullscreenBtn);
  topbar.appendChild(topbarRight);
  body.appendChild(topbar);

  const document = {
    body,
    documentElement: docEl,
    createElement: createEl,
    createTextNode(t) {
      return Object.defineProperties({ nodeType: 3, textContent: String(t) }, {
        ownerDocument: { value: null, writable: true, enumerable: false, configurable: true },
        parentNode: { value: null, writable: true, enumerable: false, configurable: true },
        parentElement: { value: null, writable: true, enumerable: false, configurable: true }
      });
    },
    getElementById(id) {
      if (byId[id]) return byId[id];
      const found = body.querySelector('#' + id);
      return found || null;
    },
    querySelector(sel) { return body.querySelector(sel); },
    querySelectorAll(sel) { return body.querySelectorAll(sel); },
    addEventListener() {},
    removeEventListener() {}
  };

  return { document, byId };
}

function collectText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.nodeType === 3) return node.textContent || '';
  let s = node.textContent || '';
  (node.children || []).forEach(c => { s += ' ' + collectText(c); });
  return s;
}

function run() {
  console.log('=== 运行 extracurricular.cjs 课外拓展微课专项回归 ===');

  // 1. 验证 index.html 导航与脚本挂载
  const html = read('index.html');
  assert.ok(html.includes('css/extracurricular.css'), 'index.html 须加载 css/extracurricular.css');
  assert.ok(html.includes('js/data/extracurricularData.js'), 'index.html 须加载 js/data/extracurricularData.js');
  assert.ok(html.includes('js/ui/pages-extracurricular.js'), 'index.html 须加载 js/ui/pages-extracurricular.js');
  assert.ok(html.includes('data-page="extracurricular"'), 'index.html 侧栏须包含课外拓展导航入口');

  const navMatch = html.match(/<nav[^>]*id="nav"[^>]*>([\s\S]*?)<\/nav>/);
  assert.ok(navMatch, 'index.html 须保留 #nav');
  const mainNavItems = [...navMatch[1].matchAll(/<a[^>]*class="nav-item[^"]*"[^>]*>([^<]+)<\/a>/g)].map(m => m[1].trim());
  assert.deepStrictEqual(mainNavItems, ['今天', '课程库', '学习记录', '语文训练', '设置'], '保留既有 5 项 .nav-item 主导航契约');

  // 2. 构建沙盒环境并加载模块
  const { document, byId } = makeMiniDom();
  const storage = {};
  const sandbox = {
    console,
    setTimeout: (fn) => { return 1; },
    clearTimeout: () => {},
    setInterval: () => 1,
    clearInterval: () => {},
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
    Set,
    Map,
    Promise,
    innerWidth: 1280,
    innerHeight: 800,
    pageYOffset: 0,
    location: { hash: '#today', protocol: 'file:', hostname: '' },
    history: { pushState() {}, replaceState() {}, state: null },
    localStorage: {
      getItem(k) { return Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null; },
      setItem(k, v) { storage[k] = String(v); },
      removeItem(k) { delete storage[k]; }
    },
    addEventListener() {},
    removeEventListener() {},
    scrollTo() {},
    getSelection() { return { isCollapsed: true, rangeCount: 0 }; },
    document
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  sandbox.SubjectLearning = { get: () => null };
  sandbox.Subjects = {
    active: () => 'english',
    select: () => {},
    registry: { english: { name: '英语', enabled: true } },
    catalog: () => []
  };

  const scripts = [
    'js/data/course.js',
    'js/data/dailyPlans.js',
    'js/core/store.js',
    'js/core/engine.js',
    'js/core/study_support.js',
    'js/ui/dom.js',
    'js/ui/study-assist.js',
    'js/data/extracurricularData.js',
    'js/ui/pages-extracurricular.js',
    'js/ui/app.js'
  ];
  scripts.forEach(rel => {
    vm.runInContext(read(rel), sandbox, { filename: rel });
  });

  // 3. 校验数据层 EXTRACURRICULAR_DATA（大模型 13 课含番外篇 3 课 + 密码学 10 课）
  const ecData = sandbox.EXTRACURRICULAR_DATA;
  assert.ok(ecData && typeof ecData === 'object', 'EXTRACURRICULAR_DATA 必须已挂载');
  assert.strictEqual(ecData.total_courses, 2, '必须包含 2 门课外拓展专题');
  assert.strictEqual(ecData.total_lessons, 23, '必须包含完整 23 课深度微课（大模型 13 课 + 密码学 10 课）');
  assert.ok(ecData.total_words >= 120000, '全课程总汉字数应不少于 120,000 字，当前：' + ecData.total_words);

  const llmCourse = ecData.courses.find(c => c.id === 'llm-from-scratch');
  assert.ok(llmCourse, '必须包含 llm-from-scratch 专题');
  assert.strictEqual(llmCourse.parts.length, 5, '大模型专题必须包含 4 篇主线 + 1 篇番外（共 5 篇）');
  assert.strictEqual(llmCourse.total_lessons, 13, '大模型专题必须包含 13 课');

  const cryptoCourse = ecData.courses.find(c => c.id === 'cryptography-and-pqc');
  assert.ok(cryptoCourse, '必须包含 cryptography-and-pqc 专题');
  assert.strictEqual(cryptoCourse.parts.length, 4, '密码学专题必须包含 4 大篇章');
  assert.strictEqual(cryptoCourse.total_lessons, 10, '密码学专题必须包含 10 课');
  assert.ok(cryptoCourse.total_words >= 50000, '密码学 10 课总汉字数应不少于 50,000 字，当前：' + cryptoCourse.total_words);

  function assertCourseLessons(prefix, count) {
    for (let i = 1; i <= count; i++) {
      const lid = prefix + (i < 10 ? '0' + i : i);
      const lesson = ecData.lessons[lid];
      assert.ok(lesson, '必须存在课程 ' + lid);
      assert.strictEqual(lesson.order, i, lid + ' order 应为 ' + i);
      assert.ok(lesson.word_count >= 3000, lid + ' 汉字数应 >= 3000，当前：' + lesson.word_count);
      assert.ok(Array.isArray(lesson.sections) && lesson.sections.length >= 3, lid + ' sections 应 >= 3');
      assert.ok(lesson.sections.some(s => s.diagram && String(s.diagram.svg).includes('<svg')), lid + ' 须含 SVG 原理图');
      assert.ok(lesson.sections.some(s => s.math_window && Array.isArray(s.math_window.paragraphs)), lid + ' 须含数理小窗');
      assert.strictEqual((lesson.takeaways || []).length, 3, lid + ' 须含 3 条带走的话');
      assert.ok((lesson.glossary || []).length >= 4, lid + ' 须含术语速查卡');
      assert.strictEqual(lesson.questions, undefined, lid + ' 严禁包含选择题 questions');
    }
  }
  assertCourseLessons('LLM-L', 13);
  assertCourseLessons('CRYPTO-L', 10);

  // 校验密码学 v2 全 10 课均配备双 SVG 原理图与高深度篇幅
  for (let i = 1; i <= 10; i++) {
    const lid = 'CRYPTO-L' + (i < 10 ? '0' + i : i);
    const lesson = ecData.lessons[lid];
    const svgCount = lesson.sections.filter(s => s.diagram && String(s.diagram.svg).includes('<svg')).length;
    assert.ok(svgCount >= 2, lid + ' 须含不少于 2 张 SVG 原理图，当前：' + svgCount);
    assert.ok(lesson.word_count >= 4500, lid + ' 深度电子书汉字数应 >= 4500，当前：' + lesson.word_count);
  }

  // 校验番外篇 3 课（LLM-L11..L13）实证配图文件真实存在且总数达标
  let glmFigCount = 0;
  ['LLM-L11', 'LLM-L12', 'LLM-L13'].forEach(lid => {
    const lesson = ecData.lessons[lid];
    assert.ok(lesson.part_title.includes('番外篇'), lid + ' 须归属番外篇');
    assert.ok(lesson.source_credit && lesson.source_credit.text, lid + ' 须含资料溯源说明');
    lesson.sections.forEach(sec => {
      (sec.figures || []).forEach(fig => {
        glmFigCount += 1;
        assert.ok(fs.existsSync(path.join(ROOT, fig.src)), lid + ' 配图文件不存在：' + fig.src);
      });
    });
  });
  assert.strictEqual(glmFigCount, 16, '番外篇三课应精准挂载 16 张汉化实证配图，当前：' + glmFigCount);

  // 4. 校验 Store SCHEMA=4 与隔离性、迁移自愈、导入冲突保护
  assert.strictEqual(sandbox.Store.SCHEMA, 4, 'Store.SCHEMA 必须保持 4');
  const state = sandbox.Store.get();
  assert.ok(state.extracurricular && typeof state.extracurricular === 'object', 'defaultState 须含 extracurricular 容器');

  const progressBefore = JSON.stringify(state.progress);
  const attemptsBefore = state.attempts.length;
  const reviewsBefore = state.reviews.length;

  // 5. 测试页面渲染与阅读交互
  sandbox.Pages.today = { title: '今天', sub: '', render: () => document.createElement('DIV') };
  sandbox.App.go('extracurricular');
  assert.strictEqual(byId.statusBadge.style.display, 'none', '进入课外拓展时必须隐藏 #statusBadge');
  assert.strictEqual(sandbox.StudyAssist.identity(), '', '书架目录态 StudyAssist.identity() 应为空');

  const shelfText = collectText(byId.view);
  assert.ok(shelfText.includes('从随机数到会思考的大模型'), '书架视图应渲染专题标题');
  assert.ok(shelfText.includes('第一篇') && shelfText.includes('第四篇') && shelfText.includes('番外篇'), '书架视图应渲染 4 大篇章与番外篇');

  // 打开第 13 课（番外篇：思维黑箱大考），验证插图、实录块、溯源卡与点击放大灯箱生命周期
  sandbox.Pages.extracurricular.openLesson('LLM-L13', 'llm-from-scratch');
  assert.strictEqual(sandbox.Pages.extracurricular.activeLessonId(), 'LLM-L13', 'activeLessonId 应为 LLM-L13');
  assert.strictEqual(sandbox.StudyAssist.identity(), 'extracurricular:llm-from-scratch:LLM-L13', '阅读态 StudyAssist.identity() 应返回番外课程标识');
  assert.ok(byId.view.querySelectorAll('.ec-figure-card').length === 5, 'LLM-L13 应渲染 5 张实证配图卡片');
  assert.ok(byId.view.querySelectorAll('.ec-quote-block').length === 1, 'LLM-L13 应渲染思维链实录块');
  assert.ok(byId.view.querySelectorAll('.ec-source-credit').length === 1, 'LLM-L13 应渲染资料溯源卡');

  const firstTrigger = byId.view.querySelector('.ec-figure-trigger');
  assert.ok(firstTrigger && Array.isArray(firstTrigger.listeners.click) && firstTrigger.listeners.click.length > 0, '配图卡片须绑定 click 监听打开灯箱');
  firstTrigger.listeners.click[0]();
  assert.ok(document.body.querySelector('.ec-lightbox-backdrop'), '点击配图后应挂载放大灯箱');
  const closeBtn = document.body.querySelector('.ec-lightbox-close');
  assert.ok(closeBtn && Array.isArray(closeBtn.listeners.click) && closeBtn.listeners.click.length > 0, '灯箱须含关闭按钮');
  closeBtn.listeners.click[0]();
  assert.strictEqual(document.body.querySelector('.ec-lightbox-backdrop'), null, '点击关闭按钮应销毁灯箱');

  // 再次打开灯箱，验证离页 cleanup() 自动销毁
  firstTrigger.listeners.click[0]();
  assert.ok(document.body.querySelector('.ec-lightbox-backdrop'), '二次点击应重新挂载放大灯箱');
  sandbox.Pages.extracurricular.cleanup();
  assert.strictEqual(document.body.querySelector('.ec-lightbox-backdrop'), null, '离页 cleanup() 必须彻底销毁放大灯箱');

  // 打开第 4 课（预训练与梯度下降）
  sandbox.Pages.extracurricular.openLesson('LLM-L04', 'llm-from-scratch');
  assert.strictEqual(sandbox.Pages.extracurricular.activeLessonId(), 'LLM-L04', 'activeLessonId 应为 LLM-L04');
  assert.strictEqual(sandbox.StudyAssist.identity(), 'extracurricular:llm-from-scratch:LLM-L04', '阅读态 StudyAssist.identity() 应返回课程标识');
  const supportCourse = sandbox.StudySupport.current();
  assert.ok(supportCourse && supportCourse.key === 'extracurricular:LLM-L04', 'StudySupport.current() 应识别当前课外微课');

  const readerText = collectText(byId.view);
  assert.ok(readerText.includes('本课带走 3 句话'), '阅读器必须渲染「本课带走 3 句话」');
  assert.ok(readerText.includes('本课核心术语速查卡'), '阅读器必须渲染「本课核心术语速查卡」');

  // 标记已读并验证物理隔离
  sandbox.Pages.extracurricular.markLessonRead('LLM-L04', true);
  assert.strictEqual(sandbox.Pages.extracurricular.isLessonRead('LLM-L04'), true, 'LLM-L04 应已标记为已读');
  assert.strictEqual(JSON.stringify(sandbox.Store.get().progress), progressBefore, '标记课外已读严禁改动六科客观 progress');
  assert.strictEqual(sandbox.Store.get().attempts.length, attemptsBefore, '标记课外已读严禁新增客观 attempts');
  assert.strictEqual(sandbox.Store.get().reviews.length, reviewsBefore, '标记课外已读严禁新增客观 reviews');

  // 测试多专题切换与跨专题续读隔离
  sandbox.Pages.extracurricular.openShelf('cryptography-and-pqc');
  const cryptoShelfText = collectText(byId.view);
  assert.ok(cryptoShelfText.includes('密码学大厦与后量子时代'), '切至密码学专题后书架应渲染该专题标题');
  assert.ok(cryptoShelfText.includes('2026 年 12 月的风暴'), '密码学专题书架应渲染第 1 课');
  assert.ok(!cryptoShelfText.includes('继续阅读：第 4 课 · '), '切至密码学专题时续读按钮不得串用大模型第 4 课');
  assert.strictEqual(sandbox.Store.get().extracurricular.lastCourseId, 'cryptography-and-pqc', 'openShelf 须持久化 lastCourseId');

  sandbox.Pages.extracurricular.openLesson('CRYPTO-L10', 'cryptography-and-pqc');
  assert.strictEqual(sandbox.Pages.extracurricular.activeLessonId(), 'CRYPTO-L10', 'activeLessonId 应为 CRYPTO-L10');
  assert.strictEqual(sandbox.StudyAssist.identity(), 'extracurricular:cryptography-and-pqc:CRYPTO-L10', '阅读态 StudyAssist.identity() 应返回密码学第 10 课标识');
  assert.strictEqual(byId.view.querySelectorAll('.ec-diagram-card').length, 2, 'CRYPTO-L10 应渲染 2 张 SVG 原理图卡片');
  assert.strictEqual(byId.view.querySelectorAll('.ec-quote-block').length, 1, 'CRYPTO-L10 应渲染收官引文块');

  // 测试导入冲突 keep-local 保护
  const exported = JSON.parse(sandbox.Store.exportJSON());
  exported.payload.extracurricular.readLessons['LLM-L04'] = { readAt: '2026-01-01T00:00:00.000Z', courseId: 'llm-from-scratch' };
  delete exported._checksum;
  const preview = sandbox.Store.previewImport(JSON.stringify(exported), 'merge');
  assert.ok(preview.conflicts.includes('.extracurricular.readLessons.LLM-L04'), '同课不同阅读时间戳合并应记入 conflicts 并保护本机记录');

  console.log('✓ extracurricular.cjs 全部断言通过！（2 门专题 / ' + ecData.total_lessons + ' 课 / ' + ecData.total_words + ' 汉字）');
}

run();
