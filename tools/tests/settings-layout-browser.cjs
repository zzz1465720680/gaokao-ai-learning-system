'use strict';

// 通过真实入口验证布局。独立浏览器上下文只加载本仓库静态资源，不接触本机学习档案。
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '../..');

async function run() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({ serviceWorkers: 'block', reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      const name = decodeURIComponent(url.pathname.slice(1));
      const file = path.join(root, name);
      if (url.hostname !== 'gaokao.test' || !/^(?:index\.html$|(?:js|assets|css)\/)/.test(name) ||
          name.includes('..') || name.includes('\\') || !fs.existsSync(file)) return route.abort();
      return route.fulfill({ path: file });
    });
    await page.goto('http://gaokao.test/index.html');
    await page.getByText('先看看今日安排', { exact: true }).click();
    await page.locator('.nav-item[data-page="settings"]').click();
    await page.locator('#set-sec-preferences').waitFor();
    const keys = await page.locator('.set-toc-btn').evaluateAll(nodes => nodes.map(n => n.dataset.sec));
    for (const width of [1440, 1024, 961, 860, 390, 320]) {
      await page.setViewportSize({ width, height: 800 });
      const picker = page.locator('.set-toc-picker');
      for (const key of keys) {
        if (await picker.isVisible()) await picker.selectOption(key);
        else await page.locator('[data-sec="' + key + '"]').click();
        const visible = page.locator('.set-main > .set-anchor:visible');
        assert.equal(await visible.count(), 1);
        assert.equal(await visible.getAttribute('id'), 'set-sec-' + key);
        const defects = await visible.evaluate(section => {
          const issues = [];
          const menu = document.querySelector('.set-toc-picker').getBoundingClientRect();
          const bar = document.querySelector('.topbar').getBoundingClientRect();
          if (menu.height && menu.top < bar.bottom - 1) issues.push('分类选择器被顶栏遮挡');
          if (section.scrollWidth > section.clientWidth + 1) issues.push('面板溢出');
          for (const el of section.querySelectorAll('.set-row-info, .tablet-key-info')) {
            if (el.clientWidth && el.clientWidth < 110) issues.push('文字列过窄 ' + el.innerText.slice(0, 10));
          }
          for (const el of section.querySelectorAll('.set-row, .set-rm-subj-row, .tablet-key-row')) {
            if (el.scrollWidth > el.clientWidth + 1) issues.push('行溢出 ' + el.innerText.slice(0, 10));
          }
          return issues;
        });
        assert.deepEqual(defects, [], width + ' 像素窗口，分类 ' + key);
      }
    }
    assert.deepEqual(errors, []);
    console.log('设置页各分类宽窄屏布局检查通过');
  } finally {
    await browser.close();
  }
}

run().catch(e => { console.error(e); process.exitCode = 1; });
