/**
 * tools/tests/boot-splash.cjs — 「山岚晨卷」全出血水彩开屏静态契约与 Node VM 生命周期回归测试
 * 覆盖：
 *   1. index.html / desktop_launcher.py / css 静态接线、双端画卷预加载、设计红线（零 transition:all、无 <13px 微字、无暗遮罩/装饰胶囊）与守卫
 *   2. 首次会话完整演出：脚本进度里程碑(含 defer) -> 顶部六科节拍依次点亮 -> 实心锚点切换倒计时 -> onBeforeReveal 先于退场 -> 幂等清理与监听器解绑
 *   3. 同会话刷新快速通道（sessionStorage 已标记 is-quick）
 *   4. prefers-reduced-motion 降级（零动画、直设天数、快速淡出）
 *   5. 点击主锚点/任意按键跳过（忽略 Shift / F11 等功能键并阻断冒泡）与 load 超时看门狗兜底
 *   6. app.js dismissBootSplash 集成：waitForAppStyles + 揭幕前就位入座仪式 + 无 BootSplash 安全降级
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const root = path.resolve(__dirname, '../..');
const splashJs = fs.readFileSync(path.join(root, 'js/ui/boot-splash.js'), 'utf8');
const splashCss = fs.readFileSync(path.join(root, 'css/boot-splash.css'), 'utf8');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(root, 'js/ui/app.js'), 'utf8');
const desktopLauncherPy = fs.readFileSync(path.join(root, 'desktop_launcher.py'), 'utf8');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('PASS ' + name);
  } catch (err) {
    console.error('FAIL ' + name + '\n' + (err && err.stack || err));
    process.exitCode = 1;
  }
}

function makeClassList(initial) {
  const set = new Set(initial || []);
  return {
    add: (...cls) => cls.forEach(c => set.add(c)),
    remove: (...cls) => cls.forEach(c => set.delete(c)),
    contains: (c) => set.has(c),
    toArray: () => Array.from(set)
  };
}

function makeEl(cls) {
  const attrs = {};
  const styleProps = {};
  return {
    classList: makeClassList(cls),
    style: {
      setProperty: (k, v) => { styleProps[k] = v; },
      getPropertyValue: (k) => styleProps[k] || '',
      transform: ''
    },
    _styleProps: styleProps,
    _attrs: attrs,
    textContent: '',
    hidden: false,
    parentNode: null,
    setAttribute: (k, v) => { attrs[k] = String(v); },
    getAttribute: (k) => attrs[k] || null
  };
}

function createSplashVM(opts) {
  opts = opts || {};
  let fakeNow = 100;
  let timerId = 1;
  const timers = new Map();
  const docListeners = {};
  const winListeners = {};
  const storage = Object.assign({}, opts.session || {});

  const subjectNodes = [0, 1, 2, 3, 4, 5].map(() => makeEl(['boot-subj']));
  const anchorEl = makeEl(['boot-anchor']);
  const children = {
    '.boot-fill': makeEl(['boot-fill']),
    '.boot-fill-edge': makeEl(['boot-fill-edge']),
    '.boot-pct': makeEl(['boot-pct']),
    '.boot-stage-text': makeEl(['boot-stage-text']),
    '.boot-days': makeEl(['boot-days']),
    '.boot-anchor': anchorEl
  };

  let removed = false;
  const splashEl = Object.assign(makeEl(['app-boot-splash']), {
    querySelector: (sel) => children[sel] || null,
    querySelectorAll: (sel) => sel === '.boot-subj' ? subjectNodes : [],
    parentNode: {
      removeChild: (node) => { if (node === splashEl) removed = true; }
    }
  });
  const docEl = Object.assign(makeEl(['boot-splash-on', 'boot-splash-waiting']), { clientWidth: 1440, clientHeight: 900 });
  const scripts = (opts.scripts || []).map(item => {
    if (typeof item === 'string') return { getAttribute: (k) => k === 'src' ? item : null };
    return {
      defer: !!item.defer,
      hasAttribute: (k) => k === 'defer' && !!item.defer,
      getAttribute: (k) => k === 'src' ? item.src : null
    };
  });

  const sandbox = {
    Math, Date, Number, String, Array, Object, Set, Map, isFinite,
    console: { log() {}, warn() {}, error() {} },
    innerWidth: 1440,
    innerHeight: 900,
    devicePixelRatio: 1,
    performance: { now: () => fakeNow },
    matchMedia: (q) => ({ matches: !!(opts.reduced && q.indexOf('reduced-motion') >= 0) }),
    sessionStorage: {
      getItem: (k) => Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null,
      setItem: (k, v) => { storage[k] = String(v); }
    },
    setTimeout: (fn, ms) => {
      const id = timerId++;
      timers.set(id, { at: fakeNow + Math.max(0, Number(ms) || 0), fn });
      return id;
    },
    clearTimeout: (id) => { timers.delete(id); },
    addEventListener: (ev, fn) => { (winListeners[ev] = winListeners[ev] || []).push(fn); },
    removeEventListener: (ev, fn) => {
      if (!winListeners[ev]) return;
      winListeners[ev] = winListeners[ev].filter(f => f !== fn);
    },
    document: {
      documentElement: docEl,
      scripts,
      getElementById: (id) => id === 'appBootSplash' ? splashEl : null,
      addEventListener: (ev, fn) => { (docListeners[ev] = docListeners[ev] || []).push(fn); },
      removeEventListener: (ev, fn) => {
        if (!docListeners[ev]) return;
        docListeners[ev] = docListeners[ev].filter(f => f !== fn);
      }
    }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(splashJs, sandbox, { filename: 'js/ui/boot-splash.js' });

  function advance(ms) {
    const target = fakeNow + ms;
    while (true) {
      let nextId = null;
      let nextAt = Infinity;
      for (const [id, t] of timers.entries()) {
        if (t.at <= target && t.at < nextAt) { nextAt = t.at; nextId = id; }
      }
      if (nextId === null) break;
      const item = timers.get(nextId);
      timers.delete(nextId);
      fakeNow = Math.max(fakeNow, item.at);
      item.fn();
    }
    fakeNow = target;
  }

  return {
    sandbox, splashEl, docEl, children, anchorEl, subjectNodes, storage, docListeners, winListeners,
    isRemoved: () => removed,
    advance,
    fireDoc: (ev, payload) => (docListeners[ev] || []).slice().forEach(fn => fn(payload)),
    fireWin: (ev, payload) => (winListeners[ev] || []).slice().forEach(fn => fn(payload))
  };
}

test('1. index.html / desktop_launcher.py / css 静态接线、双端画卷预加载与设计纪律守卫', () => {
  assert.ok(desktopLauncherPy.includes("background_color='#e2e9e7'"), '桌面端窗口必须设置与开屏晴空对齐的 #e2e9e7 底色防闪屏');
  assert.ok(indexHtml.includes('<html lang="zh-CN" class="boot-splash-on boot-splash-waiting">'), 'html 应默认带 boot-splash-on 与 boot-splash-waiting 类防首帧闪烁');
  assert.ok(indexHtml.includes('<style id="bootSplashCritical">') && indexHtml.includes('background:#e2e9e7'), 'head 必须内联与桌面底色一致的首帧晴空样式');
  const critBlock = (indexHtml.match(/<style id="bootSplashCritical">([\s\S]*?)<\/style>/) || [])[1] || '';
  assert.ok(critBlock.includes('html.boot-splash-on:not(.boot-leaving-bg),html.boot-splash-on:not(.boot-leaving-bg) body{background:#e2e9e7;overflow:hidden}'), '#bootSplashCritical 的首帧底色与 overflow:hidden 必须通过 :not(.boot-leaving-bg) 豁免，杜绝 F5 刷新揭幕期间浅蓝底色盖死页面 --bg');
  assert.ok(!/html\.boot-splash-on\s*(?:,\s*html\.boot-splash-on\s+body)?\s*\{[^}]*(?:background|overflow\s*:\s*hidden)/.test(critBlock), '#bootSplashCritical 不得对无 :not(.boot-leaving-bg) 豁免的 html/body 设置 background 或 overflow:hidden');
  assert.ok(fs.existsSync(path.join(root, 'assets/boot-splash-hero.webp')), '宽屏主画卷 assets/boot-splash-hero.webp 必须存在');
  assert.ok(fs.existsSync(path.join(root, 'assets/boot-splash-mobile.webp')), '移动端竖屏画卷 assets/boot-splash-mobile.webp 必须存在');
  assert.ok(fs.existsSync(path.join(root, 'assets/icon.svg')), 'assets/icon.svg 必须存在');
  assert.ok(fs.existsSync(path.join(root, 'assets/icon.png')), 'assets/icon.png 必须存在');
  assert.ok(fs.existsSync(path.join(root, 'assets/icon.ico')), 'assets/icon.ico 必须存在');

  // 预加载与 <picture> 响应式切换
  assert.ok(/<link rel="preload" as="image"[^>]+href="assets\/boot-splash-hero\.webp\?v=[\w.-]+"[^>]+media="\(min-width:\s*641px\)"/.test(indexHtml), '桌面端画卷必须配置互斥 preload');
  assert.ok(/<link rel="preload" as="image"[^>]+href="assets\/boot-splash-mobile\.webp\?v=[\w.-]+"[^>]+media="\(max-width:\s*640px\)"/.test(indexHtml), '移动端画卷必须配置互斥 preload');
  assert.ok(indexHtml.includes('<picture class="boot-picture">') && indexHtml.includes('boot-splash-mobile.webp') && indexHtml.includes('boot-splash-hero.webp'), '开屏 DOM 必须使用 <picture> 响应切换双端水彩画卷');

  const splashBlock = indexHtml.slice(indexHtml.indexOf('id="appBootSplash"'), indexHtml.indexOf('<script src="js/ui/boot-splash.js'));
  assert.ok(!/<br\b|<em\b/i.test(splashBlock), '主标题严禁使用 <br>/<em> 拆字破坏中文展示排版');
  assert.ok(!/<nav\b/i.test(splashBlock), '开屏区域不得插入 <nav> 标签以免干扰主导航结构与测试');

  const iCrit = indexHtml.indexOf('<style id="bootSplashCritical">');
  const iBootCss = indexHtml.indexOf('css/boot-splash.css?v=');
  const iStyleCss = indexHtml.indexOf('css/style.css?v=');
  assert.ok(iCrit > 0 && iBootCss > iCrit && iBootCss < iStyleCss, '内联首帧样式 -> boot-splash.css -> style.css 顺序必须正确');
  assert.ok(!indexHtml.includes('boot-splash.css?v=20261125-splash-3') && !indexHtml.includes('boot-splash.js?v=20261125-splash-3'), 'boot-splash.css / boot-splash.js 必须递增 ?v= 缓存串');
  assert.ok(splashCss.includes('text-wrap: balance;'), '副标题应启用 text-wrap: balance 防止窄屏单字寡行');

  const allStylesheets = indexHtml.match(/<link rel="stylesheet" href="[^"]+"[^>]*>/g) || [];
  const styleDeferCount = (indexHtml.match(/<link rel="stylesheet" href="[^"]+" media="print" onload="this\.media='all'" data-defer-css>/g) || []).length;
  assert.ok(allStylesheets.length >= 13, '应用样式表数量应不少于 13 份');
  assert.strictEqual(styleDeferCount, allStylesheets.length - 1, '除 boot-splash.css 外，全部应用样式表必须非阻塞加载，不能阻塞开屏首帧绘制');
  const iSplashDiv = indexHtml.indexOf('id="appBootSplash"');
  const iBootJs = indexHtml.indexOf('js/ui/boot-splash.js?v=');
  const iCourseJs = indexHtml.indexOf('js/data/course.js?v=');
  assert.ok(iSplashDiv > 0 && iBootJs > iSplashDiv && iBootJs < iCourseJs, 'boot-splash.js 必须紧跟 #appBootSplash 且早于数据层脚本');
  const allScripts = indexHtml.match(/<script src="[^"]+"[^>]*><\/script>/g) || [];
  const deferScriptCount = (indexHtml.match(/<script src="[^"]+" defer><\/script>/g) || []).length;
  assert.ok(allScripts.length >= 136, '脚本数量应不少于 136 份');
  assert.strictEqual(deferScriptCount, allScripts.length - 1, '除 boot-splash.js 外，全部数据层与核心/UI 脚本必须带 defer 以立刻绘出开屏动画');
  assert.ok(/js\/ui\/app\.js\?v=[\w.-]+/.test(indexHtml), 'app.js 应带有递增缓存串');
  assert.strictEqual((indexHtml.match(/<h1\b/g) || []).length, 1, '全页应仅保留一个 <h1>（顶栏 #pageTitle）');

  assert.ok(splashCss.includes('.app-boot-splash[hidden] { display: none !important; }'), '必须包含 [hidden] 守卫');
  assert.ok(splashCss.includes('html.boot-splash-on:not(.boot-leaving-bg) body { overflow: hidden; }'), 'boot-splash.css 的 overflow:hidden 必须豁免 .boot-leaving-bg，防止滚条在 cleanup 时延迟 460ms 弹出推挤正文');
  assert.ok(!/html\.boot-splash-on\s+body\s*\{\s*overflow\s*:\s*hidden/.test(splashCss), '不得存在无 .boot-leaving-bg 豁免的 html.boot-splash-on body { overflow: hidden }');
  assert.ok(splashCss.includes('.app-boot-splash.is-hidden'), '必须包含 app.js 降级路径 .is-hidden');
  assert.ok(splashCss.includes('html.boot-splash-on .focus-welcome-overlay,\n.focus-welcome-overlay.is-boot-revealed { animation: none !important; }'), '开屏退场及清理后欢迎屏不得重放 focusWelcomeIn 导致闪回今天页');
  assert.ok(splashCss.includes('.app-boot-splash.is-leaving { cursor: default; pointer-events: none; }'), '退场期间应释放指针穿透');
  assert.ok(splashCss.includes('@media (prefers-reduced-motion: reduce)'), '必须包含 reduced-motion 降级');
  assert.ok(splashCss.includes('@media (max-width: 640px)'), '必须包含 390px 窄屏/移动端响应式布局');
  const splashCssNoComments = splashCss.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/transition\s*:\s*all\b/.test(splashCssNoComments), 'CSS 过渡须显式声明属性，禁用 transition: all');
  assert.ok(!/border-radius\s*:\s*999px/.test(splashCssNoComments), '开屏禁止使用装饰性圆角胶囊');
  assert.ok(!/rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0?\.[2-9]/.test(splashCssNoComments), '严禁在晴空水彩画卷上叠加暗色脏灰遮罩');
  const pxFonts = splashCssNoComments.match(/font-size\s*:\s*(?:clamp\(\s*)?(\d+(?:\.\d+)?)px/g) || [];
  assert.ok(pxFonts.length >= 6, 'CSS 应包含明确的字号声明');
  pxFonts.forEach(decl => {
    const m = decl.match(/(\d+(?:\.\d+)?)px/);
    assert.ok(m && parseFloat(m[1]) >= 13, '首屏字号不得小于 13px：发现 ' + decl);
  });
});

test('2. 首次会话完整演出：里程碑(含 defer) -> 六科点亮 -> 实心锚点切倒计时 -> onBeforeReveal 先于退场 -> 幂等清理与解绑', () => {
  const env = createSplashVM({
    scripts: [
      { src: 'js/ui/boot-splash.js', defer: false },
      { src: 'js/data/course.js', defer: true },
      { src: 'js/data/unifiedLessons.js', defer: true }
    ]
  });
  const { sandbox, splashEl, docEl, children, subjectNodes, storage, docListeners } = env;
  assert.ok(splashEl.classList.contains('is-full'), '首次进入应标记 is-full');
  assert.strictEqual(storage['gaokao.bootSplash.seen.v1'], '1', '应写入会话标记');
  // defer 脚本未触发 load 前，不应仅因标签在 DOM 就提前跳到 52%
  assert.strictEqual(children['.boot-stage-text'].textContent, '准备今日学习空间');
  env.fireDoc('load', { target: { tagName: 'SCRIPT', getAttribute: (k) => k === 'src' ? 'js/data/unifiedLessons.js?v=1' : null } });
  assert.ok(children['.boot-stage-text'].textContent.includes('载入新课'), 'defer 脚本 load 后应更新里程碑文案');
  assert.strictEqual(sandbox.BootSplash.isActive(), true);

  const timeline = [];
  let beforeSawLeaving = null;
  let doneCount = 0;
  sandbox.BootSplash.finish({
    daysLeft: 194,
    onBeforeReveal: () => {
      beforeSawLeaving = splashEl.classList.contains('is-leaving');
      timeline.push('beforeReveal');
    },
    onDone: () => {
      doneCount++;
      timeline.push('done');
    }
  });
  // 再次调用（模拟 finally 兜底）不重复触发
  sandbox.BootSplash.finish({ daysLeft: 194, onDone: () => { doneCount++; } });

  // 刚调用 finish 时，文案为「书桌已就绪」的同时进度必须同步置满 100%，极速轻开屏立即展示就绪倒计时态
  assert.strictEqual(children['.boot-stage-text'].textContent, '书桌已就绪');
  assert.strictEqual(children['.boot-pct'].textContent, '100%', '显示书桌已就绪时百分比必须同步满格 100%');
  assert.strictEqual(children['.boot-fill'].style.transform, 'scaleX(1)', '显示书桌已就绪时实心锚点内部填充条必须同步走满');
  assert.strictEqual(children['.boot-fill-edge'].style.transform, 'scaleX(1)', '显示书桌已就绪时锚点底沿晨金微线必须同步走满');
  assert.ok(splashEl.classList.contains('is-ready'), '极速开屏就绪时应立即切入 is-ready');
  assert.ok(splashEl.classList.contains('has-days'), '传入有效天数应标记 has-days');
  assert.strictEqual(children['.boot-days'].textContent, '194', '就绪时应直接显示倒计时天数');
  assert.ok(subjectNodes.every(n => n.classList.contains('is-lit')), '就绪时顶部六科纯排印节拍应全部点亮');
  assert.strictEqual(timeline.length, 0, '短暂显影期尚未触发揭幕回调');
  assert.strictEqual(env.isRemoved(), false, '短暂显影期尚未移除');

  env.advance(10);
  assert.ok(splashEl.classList.contains('is-leaving'), '极速直进模式下就绪后应 0 延迟立即退场');
  assert.strictEqual(beforeSawLeaving, false, 'onBeforeReveal 必须在 is-leaving 揭幕之前先执行（先就位欢迎书桌再退场，防闪烁）');
  assert.strictEqual(env.isRemoved(), true, '极速直进退场完成后应立即移除 #appBootSplash');
  assert.strictEqual(docEl.classList.contains('boot-splash-on'), false, '应移除 html.boot-splash-on');
  assert.strictEqual(docEl.classList.contains('boot-splash-waiting'), false, '应移除 html.boot-splash-waiting');
  assert.strictEqual(sandbox.BootSplash.isActive(), false);
  assert.strictEqual((docListeners.load || []).length, 0, '清理后必须解绑 document.load');
  assert.strictEqual((docListeners.pointerdown || []).length, 0, '清理后必须解绑 pointerdown');
  assert.strictEqual((docListeners.keydown || []).length, 0, '清理后必须解绑 keydown');
  assert.strictEqual(doneCount, 2, '两个注册的 onDone 回调都应按序触发一次');
  assert.strictEqual(timeline[0], 'beforeReveal');
  assert.strictEqual(timeline[1], 'done');

  // 退场结束后再调用 finish 立即同步回调
  let lateCalled = 0;
  sandbox.BootSplash.finish({ onBeforeReveal: () => { lateCalled++; }, onDone: () => { lateCalled++; } });
  assert.strictEqual(lateCalled, 2);
});

test('3. 同会话刷新走快速通道（is-quick）：0 延迟直进并归还主题底色，无 boot-revealing 缩放微抖', () => {
  const env = createSplashVM({ session: { 'gaokao.bootSplash.seen.v1': '1' } });
  assert.ok(env.splashEl.classList.contains('is-quick'));
  let done = false;
  env.sandbox.BootSplash.finish({ daysLeft: 194, onDone: () => { done = true; } });
  env.advance(10);
  assert.strictEqual(env.splashEl.classList.contains('is-leaving'), true, 'is-quick 应立即进入退场');
  assert.strictEqual(env.docEl.classList.contains('boot-revealing'), false, 'is-quick F5 刷新不得给 #app 挂 boot-revealing 缩放动画以免微抖');
  assert.strictEqual(env.isRemoved(), true, '同会话刷新应 0 延迟完成退场移除');
  assert.strictEqual(done, true);
});

test('4. prefers-reduced-motion 降级：静帧构图、直设天数、快速淡出', () => {
  const env = createSplashVM({ reduced: true });
  assert.ok(env.splashEl.classList.contains('is-reduced'));
  let done = false;
  env.sandbox.BootSplash.finish({ daysLeft: 194, onDone: () => { done = true; } });
  assert.strictEqual(env.children['.boot-days'].textContent, '194', 'reduced-motion 下应直接设置倒计时天数');
  env.advance(750);
  assert.strictEqual(env.isRemoved(), true, 'reduced-motion 下应在 0.75s 内直接淡出完成');
  assert.strictEqual(env.docEl.classList.contains('boot-revealing'), false, 'reduced-motion 不加 boot-revealing');
  assert.strictEqual(done, true);
});

test('5. 跳过交互（点锚点/按键跳过、忽略功能键并阻断冒泡）与 load 看门狗兜底', () => {
  const env = createSplashVM();
  env.sandbox.BootSplash.finish({ daysLeft: 194 });
  // Shift / F11 / F5 / F12 不应触发提前退出
  env.fireDoc('keydown', { type: 'keydown', key: 'Shift' });
  env.fireDoc('keydown', { type: 'keydown', key: 'F11' });
  env.fireDoc('keydown', { type: 'keydown', key: 'F5' });
  assert.strictEqual(env.splashEl.classList.contains('is-leaving'), false, '修饰键/功能键不应跳过开屏');
  // 回车跳过应阻断冒泡避免穿透触发后续按钮
  let prevented = false, stopped = false;
  env.fireDoc('keydown', {
    type: 'keydown',
    key: 'Enter',
    preventDefault: () => { prevented = true; },
    stopImmediatePropagation: () => { stopped = true; }
  });
  assert.strictEqual(env.splashEl.classList.contains('is-leaving'), true, '按键应立即触发退场');
  assert.strictEqual(prevented, true);
  assert.strictEqual(stopped, true);

  // 点击实心行动锚点按钮即使刚就绪也立即进入并阻断冒泡
  const anchorEnv = createSplashVM();
  anchorEnv.sandbox.BootSplash.finish({ daysLeft: 194 });
  let anchorPrevented = false, anchorStopped = false;
  anchorEnv.fireDoc('pointerdown', {
    type: 'pointerdown',
    target: anchorEnv.anchorEl,
    preventDefault: () => { anchorPrevented = true; },
    stopImmediatePropagation: () => { anchorStopped = true; }
  });
  assert.strictEqual(anchorEnv.splashEl.classList.contains('is-leaving'), true, '点击主锚点按钮应立即进入书桌');
  assert.strictEqual(anchorPrevented, true);
  assert.strictEqual(anchorStopped, true);

  // 看门狗：未调用 finish 时 load 后 9s 自动揭幕
  const wd = createSplashVM();
  wd.fireWin('load');
  wd.advance(9500);
  assert.ok(wd.splashEl.classList.contains('is-ready') || wd.splashEl.classList.contains('is-leaving'), '看门狗应在超时后自动触发 finish');
});

test('6. app.js 集成：waitForAppStyles + 揭幕前就位入座仪式 + 无 BootSplash 安全降级', () => {
  assert.ok(appJs.includes('var stylesPromise = waitForAppStyles();\n      if (stylesPromise) await stylesPromise;'), 'app.js boot() 必须按需等待非阻塞样式表就位（零无谓微任务延迟）');
  assert.ok(appJs.includes('BootSplash.finish({ daysLeft: daysLeft, onBeforeReveal: beforeReveal, onDone: done })'), 'app.js 应通过 BootSplash.finish 传递 onBeforeReveal 与 onDone');
  const idxBefore = appJs.indexOf('onBeforeReveal: function ()');
  const idxLaunchGate = appJs.indexOf('FocusMode.maybeShowLaunchGate', idxBefore);
  const idxDone = appJs.indexOf('onDone: function ()');
  assert.ok(idxBefore > 0 && idxLaunchGate > idxBefore && idxDone > idxLaunchGate, 'FocusMode.maybeShowLaunchGate 必须在 onBeforeReveal 中挂载，避免揭幕后今天页闪烁');
  assert.ok(appJs.includes("fw.classList.add('is-boot-revealed')"), 'app.js 必须在揭幕前标记 is-boot-revealed 防止清理 boot-splash-on 时重放 focusWelcomeIn');
  assert.ok(appJs.includes("document.documentElement.classList.remove('boot-splash-on', 'boot-splash-waiting')"), '无 BootSplash 降级路径也必须清理 boot-splash-on 与 boot-splash-waiting');
});

console.log('\n==================================================');
console.log('[boot-splash] ' + passed + '/6 通过');
