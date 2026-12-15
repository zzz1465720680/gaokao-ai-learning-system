'use strict';
// 在全新无头 Edge 上走真实入口。只响应本仓库静态资源，禁止触达个人档案和本机接口。
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '../..');

async function run() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
      const u = new URL(route.request().url());
      const name = decodeURIComponent(u.pathname.slice(1)) || 'index.html';
      if (u.hostname !== 'gaokao.test' || !/^(?:index\.html$|(?:assets|js|css)\/)/.test(name) ||
          name.includes('..') || name.includes('\\') || !fs.existsSync(path.join(root, name))) return route.abort();
      return route.fulfill({ path: path.join(root, name) });
    });
    await page.goto('http://gaokao.test/index.html', { waitUntil: 'load' });
    await page.waitForFunction(() => window.App && App.current() === 'today' && window.ExamMethods && StudyFlow.plan());
    const tests = await page.evaluate(() => {
      const k = 'GRAM-0001', id = k + '-P18', day = Physics.dayKey(), log = [];
      const view = () => document.getElementById('view').innerText;
      function check(name, ok) {
        if (!ok) throw Error('验证失败，' + name);
        log.push(name);
      }
      CourseUI.open('K:' + k);
      check('首学可展开已整理的考法', document.querySelector('#view summary') && document.getElementById('view').textContent.includes('这节课有哪些考法'));
      const c = CourseContent.context('K:' + k);
      c.responses[id] = { correct: false, snapshot: UNIFIED_LESSONS.question_index[id] };
      c.completedAt = new Date(Date.now() - 3 * 86400000).toISOString();
      c.dueDate = day;
      Store.get().ui.englishCompletion = { id: k, round: 1 };
      App.go('englishCompletion');
      check('交卷后给出错题涉及的判断依据', document.getElementById('view').textContent.includes(ExamMethods.method(k, k + '-F04').first));
      const second = CourseContent.context('K:GRAM-0002');
      second.completedAt = c.completedAt;
      second.dueDate = Engine.addDays(day, 2);
      const plan = StudyFlow.generate(240, ['english', 'math'], 'normal').plan;
      const mat = plan.items.find(x => x.kind === 'english-material');
      App.go('today');
      check('今天页材料入口', mat && view().includes(mat.title) && !StudyFlow.needsRepair(plan));
      StudyUI.run(mat);
      check('打开独立材料', view().includes(mat.title.split(' · ')[1]));
      CourseContent.selfCheck('M:' + mat.ref, 'read', mat.round);
      check('只读材料不伪造答题', StudyFlow.done(mat) && !Store.get().attempts.length);
      App.go('today');
      const result = CourseContent.retry('K:' + k);
      CourseUI.open('K:' + k);
      check('复习页区分回炉和未见题', result.ok && view().includes('间隔实战') && view().includes('未见 2 道'));
      const questions = CourseContent.questions('K:' + k);
      check('存在同考法变式', questions.some(q => q.id === k + '-P19'));
      for (const q of questions) {
        const r = CourseContent.submit('K:' + k, q.id, q.answer);
        check('提交 ' + q.id, r.ok && c.responses[q.id].reviewExposure === (q.id === id ? 'retry' : 'unseen'));
      }
      check('完成本轮', CourseContent.selfCheck('K:' + k, 'understood', 2).ok);
      Store.get().ui.englishCompletion = { id: k, round: 2 };
      App.go('englishCompletion');
      check('结课按实际样本展示', view().includes('未见题独立通过') && view().includes('熟题 1 道'));
      const r = Remediation.ensure('paper:demo:id', 'english',
        { id: 'demo', knowledge_id: k, type: 'mcq', prompt: '试卷示例', answer: 'A', option_ids: ['A', 'B'], options: ['甲', '乙'] },
        { kind: 'paper', title: '试卷' });
      StudyUI.openRemedy(r.id);
      const pick = document.querySelector('select[aria-label="失分考法"]');
      check('补习页能选考法', pick);
      pick.value = k + '-F04';
      pick.dispatchEvent(new Event('change'));
      check('同考法复测题用尽不虚报通过', r.examMethodId === k + '-F04' && !Remediation.canRetest(r) && view().includes('缺少同考法未见题'));
      App.go('today');
      return log;
    });
    assert.deepEqual(errors, []);
    console.log('受控 Edge 页面检查通过 ' + tests.length + ' 项');
  } finally {
    await browser.close();
  }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
