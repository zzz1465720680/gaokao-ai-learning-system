
'use strict';
// 真实浏览器启动、读课、保存及关闭重开检查。只使用独立测试档案，不连接日用代理。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright-core');
const root = fs.realpathSync(path.resolve(__dirname, '../..'));
const origin = 'https://gaokao-offline-check.test';
const courseId = 'PHY-EXP-0001';
const note = '浏览器自检合成便签：复查量程后再判断。';
const temp = fs.realpathSync(os.tmpdir());
const profile = fs.mkdtempSync(path.join(temp, 'gaokao-startup-check-'));
const options = { headless: true, viewport: { width: 1360, height: 900 }, reducedMotion: 'reduce',
  serviceWorkers: 'block', args: ['--disable-background-networking'] };
if (process.env.GAOKAO_CHROMIUM) options.executablePath = process.env.GAOKAO_CHROMIUM;
else if (process.platform === 'win32') options.channel = 'msedge';

async function isolated() {
  const browser = await chromium.launchPersistentContext(profile, options);
  await browser.route('**/*', async function (route) {
    const url = new URL(route.request().url());
    let f;
    try { f = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html'; }
    catch (e) { return route.abort(); }
    if (url.origin !== origin || route.request().method() !== 'GET' || f.includes('\\') ||
        !/^(?:index\.html$|(?:assets|js|css)\/)/.test(f) || f.split('/').includes('..')) return route.abort();
    const filename = path.resolve(root, f);
    try {
      const actual = fs.realpathSync(filename);
      if (!actual.startsWith(root + path.sep) || !fs.statSync(actual).isFile()) return route.abort();
      return route.fulfill({ path: actual });
    } catch (e) { return route.abort(); }
  });
  await browser.addInitScript(function () {
    const values = [];
    window.__gaokaoBootStages = values;
    function record(s) { if (s && values[values.length - 1] !== s) values.push(s); }
    new MutationObserver(function (rows) {
      let last = null;
      for (const m of rows) {
        if (m.type === 'attributes' && m.target.id === 'appBootSplash') {
          record(m.oldValue);
          last = m.target;
        } else if (m.type === 'childList') {
          for (const child of m.addedNodes) if (child.id === 'appBootSplash') {
            record('starting');
            last = child;
          }
        }
      }
      if (last) record(last.getAttribute('data-stage'));
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ['data-stage'] });
  });
  return browser;
}

async function openToday(browser, checkStages) {
  const page = browser.pages()[0] || await browser.newPage();
  const uncaught = [];
  page.on('pageerror', err => uncaught.push(err.message));
  await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.App?.current() === 'today' && window.BootSplash && !BootSplash.isActive());
  const skip = page.getByRole('button', { name: '先看看今日安排', exact: true });
  if (await skip.isVisible()) await skip.click();
  await page.locator('#nav [data-page="courses"]').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !FocusMode.isWelcomeOpen());
  if (checkStages) {
    const stages = await page.evaluate(() => window.__gaokaoBootStages);
    for (const state of ['starting', 'records', 'desk', 'ready']) assert.ok(stages.includes(state), JSON.stringify(stages));
    assert.equal(await page.locator('#appBootSplash').count(), 0);
    assert.equal(await page.locator('.boot-pct').count(), 0);
    // 主题跟随当前时段；首页可能不显示主题开关，不固定假设为浅色。
    assert.match(await page.locator('html').getAttribute('data-theme') || '', /^(?:light|dark)$/);
  }
  return { page, uncaught };
}

async function openFormalPhysics(page) {
  await page.locator('#nav [data-page="courses"]').click();
  const name = await page.evaluate(id => Subjects.catalog('physics', 'lessons').find(x => x.id === id)?.title, courseId);
  assert.ok(name, '目录中缺少自检课程');
  await page.getByRole('searchbox', { name: '搜索课程库' }).fill(name);
  await page.locator('[data-course-id="physics:' + courseId + '"] button').click();
  await page.waitForFunction(() => App.current() === 'physicsStudy' && !!document.querySelector('.lesson-section p'));
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  assert.ok(await page.locator('#view .katex').count() > 1);
  assert.equal(await page.locator('#view .katex-error').count(), 0);
  assert.equal(await page.evaluate(() => !!window.QUESTION_BANK5), false);
}
async function markOneStroke(page) {
  await page.locator('#scratchpadBtn').click();
  const canvas = page.locator('#scratchpadCanvas');
  await canvas.waitFor({ state: 'visible' });
  const b = await canvas.boundingBox();
  assert.ok(b && b.width > 120 && b.height > 105);
  await page.mouse.move(b.x + 62, b.y + 55);
  await page.mouse.down();
  await page.mouse.move(b.x + 128, b.y + 83, { steps: 10 });
  await page.mouse.up();
  assert.equal(await page.evaluate(() => Scratchpad.getState().strokeCount), 1);
  await page.evaluate(() => Scratchpad.flushSave());
  await page.locator('#scratchpadBtn').click();
}
function savedInk(page) {
  return page.evaluate(() => {
    const state = Scratchpad.getState(), key = state.contextKey;
    const entry = JSON.parse(localStorage.getItem('gk.scratchpad.v1') || '{}').courses?.[key];
    return { count: state.strokeCount, geometry: entry?.pages?.[entry.pageIndex]?.strokes || [] };
  });
}
function reading(page) {
  return page.evaluate(() => ({
    y: Math.round(scrollY),
    heading: [...document.querySelectorAll('.lesson-section h3')]
      .filter(x => x.getBoundingClientRect().top < 320).pop()?.textContent || ''
  }));
}

(async function () {
  let first, second;
  try {
    first = await isolated();
    const a = await openToday(first, true);
    console.log('✅ 实际开屏与首页：真实阶段、可点击导航、主题初始化');
    await openFormalPhysics(a.page);
    await markOneStroke(a.page);
    await a.page.evaluate(value => FocusMode.saveNotes(value, []), note);
    await a.page.evaluate(() => {
      window.dispatchEvent(new WheelEvent('wheel', { deltaY: 1 }));
      window.scrollTo({ top: 1800, behavior: 'instant' });
    });
    await a.page.waitForFunction(() => Math.abs(scrollY - 1800) < 50);
    await a.page.evaluate(() => StudyExperience.captureNow());
    const position = await reading(a.page);
    assert.ok(position.heading);
    // 与应用的保存顺序相同：先收齐草稿，再等待主学习记录的 IndexedDB 确认。
    const result = await a.page.evaluate(async () => {
      const draft = await PageLifecycle.flushAllDraftsAsync();
      if (!draft.ok) return { ok: false, error: draft.error };
      return Store.flush({ reason: 'close', waitMobileSync: false });
    });
    assert.ok(result?.ok && !result.pending, result?.error || '未确认主学习记录落盘');
    const ink = await savedInk(a.page);
    assert.equal(ink.count, 1);
    assert.equal(ink.geometry.length, 1);
    assert.deepEqual(a.uncaught, []);
    console.log('✅ 实际正课：正文与公式、草稿纸、保存便签和阅读位置');
    await first.close();
    first = null;

    second = await isolated();
    const b = await openToday(second, false);
    assert.equal(await b.page.evaluate(() => FocusMode.readNotes().text), note);
    await b.page.getByRole('button', { name: '继续上次学习', exact: true }).first().click();
    await b.page.waitForFunction(() => App.current() === 'physicsStudy' && !!document.querySelector('.lesson-section p'));
    await b.page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await b.page.waitForFunction(y => Math.abs(scrollY - y) < 140, position.y);
    assert.equal((await reading(b.page)).heading, position.heading);
    assert.deepEqual(await savedInk(b.page), ink);
    await b.page.locator('#scratchpadBtn').click();
    assert.ok(await b.page.evaluate(() => Scratchpad._exportDataUrl().length > 500));
    assert.deepEqual(b.uncaught, []);
    console.log('✅ 关闭整个测试浏览器再重开：续读同一小节，便签及笔迹可读回');
  } finally {
    if (first) await first.close();
    if (second) await second.close();
    // 只删除本次在系统临时目录创建的唯一测试档案，绝不触及日用浏览器。
    const own = fs.realpathSync(profile);
    assert.equal(path.dirname(own), temp);
    assert.ok(path.basename(own).startsWith('gaokao-startup-check-'));
    fs.rmSync(own, { recursive: true, force: true, maxRetries: 3 });
  }
})().catch(error => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
