/**
 * chinese-workbench-verification.cjs
 * 专门针对高考语文高阶实训工作台 (Chinese Workbench) 的自动化架构与逻辑验证套件
 * 涵盖：真题切片数据完整性、公式脚手架、AI评估层JSON规整与降级、DOM结构与五科隔离守护
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');

function createSandbox() {
  const sandbox = {
    window: {},
    document: {
      readyState: 'complete',
      addEventListener: () => {},
      createElement: (tag) => {
        const el = {
          tagName: tag.toUpperCase(),
          children: [],
          style: {},
          className: '',
          textContent: '',
          innerHTML: '',
          attributes: {},
          setAttribute: (k, v) => { el.attributes[k] = v; },
          getAttribute: (k) => el.attributes[k] || null,
          appendChild: (c) => { el.children.push(c); return c; },
          addEventListener: () => {},
          remove: () => {},
          focus: () => {}
        };
        return el;
      },
      createTextNode: (t) => ({ nodeType: 3, textContent: String(t) }),
      getElementById: (id) => null
    },
    console: console,
    Date: Date,
    Math: Math,
    JSON: JSON,
    Promise: Promise,
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    Array: Array,
    Object: Object,
    String: String,
    Number: Number,
    Boolean: Boolean,
    RegExp: RegExp,
    Error: Error
  };
  sandbox.global = sandbox.window;
  sandbox.window.window = sandbox.window;
  sandbox.window.document = sandbox.document;
  return vm.createContext(sandbox);
}

const results = [];

async function test(name, fn) {
  try {
    await fn();
    results.push({ name, passed: true });
    console.log('[PASS] ' + name);
  } catch (err) {
    results.push({ name, passed: false, error: err.stack });
    console.error('[FAIL] ' + name + '\n' + err.stack);
  }
}

(async () => {
  console.log('================================================================');
  console.log('   EMPIRICAL VERIFICATION HARNESS: CHINESE WORKBENCH (M2/M3)');
  console.log('================================================================\n');

  // 1. 数据层验证
  await test('TEST-1: ChineseWorkbenchData 切片与公式脚手架结构完整性', () => {
    const ctx = createSandbox();
    const code = fs.readFileSync(path.join(root, 'js/data/chineseWorkbenchData.js'), 'utf8');
    vm.runInContext(code, ctx);

    const data = ctx.window.ChineseWorkbenchData;
    assert.ok(data, 'ChineseWorkbenchData 必须挂载在全局');

    const slices = data.getSlices();
    // (c) 与 js/data/chineseWorkbenchData.js 真实题库对齐：M1 全板块扩充后为 >= 6 套，
    //     不写死会随后续入库再次过期的总数；用下限守住 M1 门槛，用真实数量做内部一致性校验。
    assert.ok(slices.length >= 6, '全板块高考训练切片必须 >= 6 套（实际: ' + slices.length + '）');
    assert.equal(data.getSlices('all').length, slices.length, 'getSlices(all) 必须返回与 getSlices() 一致的全量切片');

    // 原 4 套核心切片必须全部保留：改为按 ID 定位，不再依赖会随新增切片漂移的位置/精确列表。
    const coreIds = ['slice-info-2024', 'slice-literature-2024', 'slice-classical-2024', 'slice-writing-2024'];
    const allIds = Array.from(slices, function (s) { return s.id; });
    assert.equal(new Set(allIds).size, allIds.length, '切片 ID 必须全局唯一');
    coreIds.forEach(function (id) {
      assert.ok(allIds.indexOf(id) >= 0, '核心切片 ' + id + ' 必须保留在题库中');
    });

    // M1 全板块契约：6 大考查类型必须全部覆盖（新增断言，强度只增不减）。
    const types = {};
    slices.forEach(function (s) { types[s.type] = true; });
    ['modern_info', 'modern_literature', 'classical', 'poetry', 'language_use', 'writing'].forEach(function (t) {
      assert.ok(types[t], '题库必须覆盖考查板块 ' + t);
    });

    // 原 6 项结构断言逐字保留，仍作用于 4 套核心切片（按 ID 取回，不受下标漂移影响）。
    coreIds.forEach(function (id) {
      const slice = data.getSlice(id);
      assert.ok(slice && slice.id === id, '核心切片 ' + id + ' 必须可按 ID 取回');
      assert.ok(slice.title && slice.title.length > 5, '切片标题必须详实');
      assert.ok(slice.source, '切片来源必须非空');
      assert.ok(Array.isArray(slice.materialParagraphs) && slice.materialParagraphs.length >= 2, '切片至少包含2段正文/要求');
      assert.ok(slice.question && slice.question.stem && slice.question.maxScore > 0, '切片设问必须完整');
      assert.ok(Array.isArray(slice.question.rubric) && slice.question.rubric.length >= 2, '题目必须具备至少2个采分维度');
      assert.ok(slice.question.defaultScaffoldTemplate, '必须具备默认思维支架模版');
    });

    // 全量切片基础契约（含新增切片）：题干/采分维度/支架模版逐套校验（新增断言，强度只增不减）。
    slices.forEach(function (slice) {
      assert.ok(slice.title && slice.title.length > 5, '每套切片标题必须详实（' + slice.id + '）');
      assert.ok(slice.source, '每套切片来源必须非空（' + slice.id + '）');
      assert.ok(Array.isArray(slice.materialParagraphs) && slice.materialParagraphs.length >= 1, '每套切片必须具备正文/要求（' + slice.id + '）');
      assert.ok(slice.question && slice.question.stem && slice.question.maxScore > 0, '每套切片设问必须完整（' + slice.id + '）');
      assert.ok(Array.isArray(slice.question.rubric) && slice.question.rubric.length >= 2, '每套切片必须具备至少2个采分维度（' + slice.id + '）');
      assert.ok(slice.question.defaultScaffoldTemplate, '每套切片必须具备默认思维支架模版（' + slice.id + '）');
    });

    // 验证长篇阅读字数 >= 1200：改为按 ID 取回，避免 9 套切片后 slices[1] 不再是文学类。
    const infoText = data.getSlice('slice-info-2024').materialParagraphs.map(p => p.text).join('');
    assert.ok(infoText.length >= 1200, '信息类文本真实篇幅必须达到 1200 字以上（实际: ' + infoText.length + '）');
    const litText = data.getSlice('slice-literature-2024').materialParagraphs.map(p => p.text).join('');
    assert.ok(litText.length >= 1200, '文学类文本真实篇幅必须达到 1200 字以上（实际: ' + litText.length + '）');

    // 验证作文切片规范：改为按 ID 取回（9 套切片后 slices[3] 已是文言文切片）。
    const writingSlice = data.getSlice('slice-writing-2024');
    assert.equal(writingSlice.type, 'writing');
    assert.equal(writingSlice.question.maxScore, 60, '高考作文满分必须为 60 分');
    assert.equal(writingSlice.question.rubric.length, 4, '高考作文必须包含 4 个采分维度');

    const scaffolds = data.getScaffolds();
    // (c) 支架随 M1 全板块扩充为 6 个：设下限而非写死总数，并要求 6 大板块支架齐备且 ID 唯一。
    assert.ok(scaffolds.length >= 6, '解题公式思维脚手架必须 >= 6 个（覆盖 6 大板块，实际: ' + scaffolds.length + '）');
    const allScaffoldIds = Array.from(scaffolds).map(s => s.id);
    ['scaffold-info', 'scaffold-lit', 'scaffold-cla', 'scaffold-poetry', 'scaffold-lang', 'scaffold-writing'].forEach(function (id) {
      assert.ok(allScaffoldIds.indexOf(id) >= 0, '思维支架 ' + id + ' 必须存在');
    });
    assert.equal(new Set(allScaffoldIds).size, allScaffoldIds.length, '支架 ID 必须全局唯一');

    scaffolds.forEach(sc => {
      assert.ok(sc.title && sc.category && sc.summary);
      assert.ok(Array.isArray(sc.steps) && sc.steps.length >= 4, '公式必须具备至少4个递进步骤');
      assert.ok(sc.formulaTemplate && sc.formulaTemplate.length > 20, '必须提供思维支架模版文本');
    });
  });

  // 2. AI 评估层 JSON 规整与降级验证
  await test('TEST-2: ChineseEvaluator 离线优雅降级（零异常零崩溃）', async () => {
    const ctx = createSandbox();
    vm.runInContext(fs.readFileSync(path.join(root, 'js/data/chineseWorkbenchData.js'), 'utf8'), ctx);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/core/chinese-evaluator.js'), 'utf8'), ctx);

    const evaluator = ctx.window.ChineseEvaluator;
    assert.ok(evaluator, 'ChineseEvaluator 必须挂载在全局');

    // 模拟无 AI 或断网环境
    ctx.window.AI = null;

    const slice = ctx.window.ChineseWorkbenchData.getSlice('slice-info-2024');
    const res = await evaluator.evaluate({
      slice: slice,
      studentAnswer: '中日战争敌强我弱，但中国大且得道多助，通过持久抗战实现消长转化。',
      version: 1
    });

    assert.ok(res.ok, '离线模式下必须返回 ok: true 降级结果');
    assert.equal(res.isDegraded, true, '必须标识 isDegraded: true');
    assert.ok(res.data.score && res.data.score.earned >= 0, '降级数据必须包含 score');
    assert.ok(Array.isArray(res.data.key_points) && res.data.key_points.length > 0, '降级数据必须包含采分点列表');
    assert.ok(Array.isArray(res.data.thinking_flaws), '降级数据必须包含思维漏洞提示');
    assert.ok(Array.isArray(res.data.socratic_guidance), '降级数据必须包含苏格拉底式启发');
  });

  await test('TEST-3: ChineseEvaluator 真实结构化输出解析与采意赋分规整', async () => {
    const ctx = createSandbox();
    vm.runInContext(fs.readFileSync(path.join(root, 'js/data/chineseWorkbenchData.js'), 'utf8'), ctx);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/core/chinese-evaluator.js'), 'utf8'), ctx);

    // 模拟真实的 AI.generate 返回
    ctx.window.AI = {
      generate: async (messages, opts) => {
        assert.equal(opts.response_format.type, 'json_object', '必须请求 json_object 格式');
        return {
          ok: true,
          content: JSON.stringify({
            score: { earned: 5, total: 6, percentage: 83 },
            key_points: [
              { point: '立论基石', standard_meaning: '中日四个基本特点', student_performance: 'hit', analysis: '准确阐述' },
              { point: '转化机理', standard_meaning: '时空消长转化', student_performance: 'hit', analysis: '论述清晰' },
              { point: '逻辑闭环', standard_meaning: '驳斥亡国论与速胜论', student_performance: 'partial', analysis: '略显简略' }
            ],
            thinking_flaws: [
              { flaw_type: '以偏概全', student_quote: '日本必败', text_evidence: '敌退步我进步', diagnosis: '论证略微绝对化' }
            ],
            socratic_guidance: [
              { trigger_word: '逻辑闭环', inquiry: '材料第4段中是如何通过战略三阶段反驳亡国论的？', exploration_hint: '思考防御、相持、反攻的因果联系' }
            ],
            rewrite_suggestions: '在二稿中详细补充战略三阶段的逻辑推导。'
          }),
          meta: { model: 'deepseek-flash', elapsed_ms: 1200 }
        };
      }
    };

    const evaluator = ctx.window.ChineseEvaluator;
    const slice = ctx.window.ChineseWorkbenchData.getSlice('slice-info-2024');
    const res = await evaluator.evaluate({
      slice: slice,
      studentAnswer: '中日战争中日本必败，因为时间和空间促使力量消长发生转化。',
      version: 1
    });

    assert.ok(res.ok);
    assert.equal(res.isDegraded, false);
    assert.equal(res.data.score.earned, 5);
    assert.equal(res.data.score.total, 6);
    assert.equal(res.data.key_points.length, 3);
    assert.equal(res.data.thinking_flaws[0].flaw_type, '以偏概全');
    assert.equal(res.data.socratic_guidance[0].trigger_word, '逻辑闭环');
  });

  // 3. UI 页面与挂载契约
  await test('TEST-4: Pages.chineseWorkbench 契约与原生 DOM 渲染', () => {
    const ctx = createSandbox();
    vm.runInContext(fs.readFileSync(path.join(root, 'js/data/chineseWorkbenchData.js'), 'utf8'), ctx);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/core/chinese-evaluator.js'), 'utf8'), ctx);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/ui/pages-chinese-workbench.js'), 'utf8'), ctx);

    const Pages = ctx.window.Pages;
    assert.ok(Pages.chineseWorkbench, '必须注册 Pages.chineseWorkbench');
    assert.equal(Pages.chineseWorkbench, Pages['chinese-workbench'], '必须同时兼容中划线命名');

    assert.equal(typeof Pages.chineseWorkbench.title, 'function');
    assert.equal(Pages.chineseWorkbench.title(), '语文训练');

    assert.equal(typeof Pages.chineseWorkbench.sub, 'function');
    assert.ok(!Pages.chineseWorkbench.sub().includes('精选真题切片'), '必须移除“精选真题切片”文案');
    assert.ok(!Pages.chineseWorkbench.sub().includes('在线智能诊断'), '必须移除“在线智能诊断”文案');
    assert.match(Pages.chineseWorkbench.sub(), /解题思维公式/);

    const node = Pages.chineseWorkbench.render();
    assert.ok(node && node.className.includes('cwb-container'), 'render 必须返回 .cwb-container 根节点');
  });

  // 4. index.html 入口与五科隔离守护测试
  await test('TEST-5: index.html 严格隔离铁律守护（#nav 强锁、Subjects 强锁、CSS/Script 加载序）', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

    // 1. 验证 CSS 引入
    assert.ok(html.includes('css/chinese-workbench.css?v='), 'head 必须引入 css/chinese-workbench.css');

    // 2. (b) M4 契约：顶栏常驻「语文训练」按钮彻底清理，断言其不存在（含旧类名一并移除）
    assert.ok(!html.includes('id="chineseWorkbenchTopBtn"'), 'M4：topbar 严禁再出现 #chineseWorkbenchTopBtn');
    assert.ok(!html.includes('btn-chinese-entry'), 'M4：topbar 严禁再出现 btn-chinese-entry 顶栏入口');

    // 3. 验证侧栏底链
    assert.ok(html.includes('id="sideChineseWorkbenchLink"'), 'sidebar-foot 必须包含 #sideChineseWorkbenchLink');
    assert.ok(html.includes('href="#chinese-workbench"'), '侧栏链接必须指向 #chinese-workbench');

    // 4. 验证脚本引入顺序
    const posTraining = html.indexOf('js/ui/pages-chinese-training.js');
    const posData = html.indexOf('js/data/chineseWorkbenchData.js');
    const posEval = html.indexOf('js/core/chinese-evaluator.js');
    const posUI = html.indexOf('js/ui/pages-chinese-workbench.js');
    const posApp = html.indexOf('js/ui/app.js');

    assert.ok(posTraining < posData, 'chineseWorkbenchData.js 必须位于 pages-chinese-training.js 之后');
    assert.ok(posData < posEval, 'chinese-evaluator.js 必须位于 chineseWorkbenchData.js 之后');
    assert.ok(posEval < posUI, 'pages-chinese-workbench.js 必须位于 chinese-evaluator.js 之后');
    assert.ok(posUI < posApp, '三份脚本必须位于 app.js 之前');

    // 5. (a) M4 铁律更新：#nav 主导航为 4 项（今天/课程库/学习记录/语文训练）平列
    const navMatch = html.match(/<nav class="nav" id="nav" aria-label="主导航">([\s\S]*?)<\/nav>/);
    assert.ok(navMatch, '必须保留 #nav');
    const navContent = navMatch[1];
    const navItems = navContent.match(/class="nav-item"/g) || [];
    assert.equal(navItems.length, 4, '【强锁铁律】#nav .nav-item 必须且恰好只有 4 项（今天/课程库/学习记录/语文训练）！');
    assert.ok(navContent.includes('data-page="today"') && navContent.includes('今天'), 'M4：#nav 首项必须为「今天」');
    assert.ok(navContent.includes('data-page="courses"') && navContent.includes('课程库'));
    assert.ok(navContent.includes('data-page="records"') && navContent.includes('学习记录'));
    assert.ok(navContent.includes('语文训练'), 'M4：语文训练必须作为第 4 项进入 #nav 主导航');
    assert.ok(navContent.includes('href="#chineseWorkbench"') || navContent.includes('href="#chinese-workbench"'), 'M4：#nav 语文训练项必须指向语文训练路由');
  });

  const total = results.length;
  const passed = results.filter(r => r.passed).length;
  console.log(`\n================================================================`);
  console.log(`   VERIFICATION COMPLETE: ${passed}/${total} TESTS PASSED`);
  console.log(`================================================================`);
  process.exitCode = passed === total ? 0 : 1;
})();
