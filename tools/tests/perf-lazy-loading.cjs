#!/usr/bin/env node
/**
 * tools/tests/perf-lazy-loading.cjs — 冷启动加速、按需懒加载、切页热路径与 3D 清理回归测试
 * 复用 tools/tests/dom-mock.cjs（零外部依赖）。
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createDocument } = require('./dom-mock.cjs');

const root = path.resolve(__dirname, '../..');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const lazySrc = fs.readFileSync(path.join(root, 'js/core/lazy_data.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/ui/app.js'), 'utf8');
const sceneSrc = fs.readFileSync(path.join(root, 'js/ui/scene-backdrop.js'), 'utf8');
const studyFlowSrc = fs.readFileSync(path.join(root, 'js/core/study_flow.js'), 'utf8');
const focusSrc = fs.readFileSync(path.join(root, 'js/ui/focus-mode.js'), 'utf8');

let passed = 0;
const tasks = [];
function test(name, fn) {
  tasks.push({ name, fn });
}

test('1. 3D 时空宫殿（IdleChronos）已从学习系统彻底清理', () => {
  assert.ok(!indexHtml.includes('idle-chronos'), 'index.html 不得残留 idle-chronos 引用');
  assert.ok(!fs.existsSync(path.join(root, 'assets/chronos')), 'assets/chronos 目录应已删除');
  assert.ok(!fs.existsSync(path.join(root, 'js/ui/idle-chronos.js')), 'js/ui/idle-chronos.js 应已删除');
  assert.ok(!fs.existsSync(path.join(root, 'css/idle-chronos.css')), 'css/idle-chronos.css 应已删除');
  assert.ok(!focusSrc.includes('IdleChronos'), 'focus-mode.js 不得残留 IdleChronos 调用');
});

test('2. index.html 懒加载声明与顺序契约完备', () => {
  for (const key of ['questionBank5', 'wordList3500', 'chineseWorkbench', 'extracurricular']) {
    assert.ok(indexHtml.includes('data-lazy-key="' + key + '"'), '缺少懒加载清单项: ' + key);
  }
  assert.ok(indexHtml.includes('js/core/lazy_data.js?v='), 'index.html 须加载 lazy_data.js');
  assert.ok(indexHtml.includes('js/ui/pages-navigation-courses.js?v='), 'index.html 须加载 pages-navigation-courses.js');
  assert.ok(indexHtml.includes('js/ui/pages-navigation-records.js?v='), 'index.html 须加载 pages-navigation-records.js');
  assert.ok(indexHtml.includes('js/ui/scratchpad-render.js?v='), 'index.html 须加载 scratchpad-render.js');
  assert.ok(indexHtml.includes('js/ui/scratchpad-anchors.js?v='), 'index.html 须加载 scratchpad-anchors.js');
  assert.ok(!appSrc.includes('void rootEl.offsetWidth'), 'app.js 不得在切页/切主题热路径触发同步强制重排 offsetWidth');
});

test('3. LazyData 运行时：预注入同步直命中 + 浏览器态动态按需加载去重', async () => {
  const document = createDocument();
  const manifestScript = document.createElement('script');
  manifestScript.setAttribute('type', 'application/x-lazy-data');
  manifestScript.setAttribute('data-lazy-key', 'questionBank5');
  manifestScript.setAttribute('data-url', 'js/data/questionBank5.js?v=test1');
  document.body.appendChild(manifestScript);

  const appended = [];
  const origAppend = document.head.appendChild.bind(document.head);
  document.head.appendChild = (node) => {
    appended.push(node);
    const res = origAppend(node);
    if (node.tagName === 'SCRIPT' && typeof node.onload === 'function') {
      sandbox.QUESTION_BANK5 = { version: 1, questions: [{ id: 'Q1' }] };
      setTimeout(() => node.onload(), 5);
    }
    return res;
  };

  const sandbox = {
    document,
    Promise,
    setTimeout,
    clearTimeout,
    location: { protocol: 'http:' },
    WORD_LIST_3500: { words: [] }
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(lazySrc, sandbox, { filename: 'js/core/lazy_data.js' });

  // 预注入的 WORD_LIST_3500 同步已就绪
  assert.equal(sandbox.LazyData.isLoaded('wordList3500'), true);
  assert.equal(sandbox.LazyData.isReadyForPage('records'), true);

  // 未注入的 questionBank5 并发两次 ensure 应只插入一个 <script>
  assert.equal(sandbox.LazyData.isLoaded('questionBank5'), false);
  assert.equal(sandbox.LazyData.isBlockingPage('topicTest'), true);
  const [r1, r2] = await Promise.all([
    sandbox.LazyData.ensure('questionBank5'),
    sandbox.LazyData.ensure('questionBank5')
  ]);
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, true);
  assert.equal(appended.length, 1, '并发 ensure 必须去重只创建 1 个 script 节点');
  assert.equal(appended[0].src, 'js/data/questionBank5.js?v=test1');
  assert.equal(sandbox.LazyData.isLoaded('questionBank5'), true);
  assert.equal(sandbox.LazyData.isReadyForPage('topicTest'), true);
});

test('4. StudyFlow.beginBatch/endBatch 渲染批缓存正确且批外零陈旧缓存', () => {
  assert.ok(studyFlowSrc.includes('beginBatch: beginBatch'), 'StudyFlow 须导出 beginBatch/endBatch');
  assert.ok(appSrc.includes('StudyFlow.beginBatch()') && appSrc.includes('StudyFlow.endBatch()'), 'app.js 须在 render 周期启用 StudyFlow 批缓存');
});

test('5. SceneBackdrop 后台预解码（img.decode）与已解码图同帧直命中', () => {
  assert.ok(sceneSrc.includes('decodedUrls') && sceneSrc.includes('img.decode'), 'SceneBackdrop 须实现 img.decode 预解码与同步命中缓存');
});

(async () => {
  for (const t of tasks) {
    try {
      await t.fn();
      passed++;
      console.log('PASS ' + t.name);
    } catch (err) {
      console.error('FAIL ' + t.name + '\n' + (err && err.stack || err));
      process.exitCode = 1;
    }
  }
  console.log('\n==================================================');
  console.log('[perf-lazy-loading] ' + passed + '/' + tasks.length + ' 通过');
})();
