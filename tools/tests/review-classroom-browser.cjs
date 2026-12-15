'use strict';
// 真实课堂入口与独立的 Edge 临时档案。只提供静态资源，所有记录均为本次测试构造。
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '../..');
const out = process.env.REVIEW_CLASSROOM_PREVIEW;
if (out) fs.mkdirSync(out, {recursive:true});
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1360, height: 970 }, serviceWorkers: 'block', reducedMotion:'reduce' });
    const errors = [];
    page.on('pageerror', e => {errors.push(e.message); console.error(e.stack)});
    await page.route('**/*', route => {
      const u = new URL(route.request().url());
      const name = decodeURIComponent(u.pathname.slice(1)) || 'index.html';
      if (u.hostname !== 'gaokao.test' || !/^(?:index\.html$|(?:assets|js|css)\/)/.test(name) ||
        name.includes('..') || name.includes('\\') || !fs.existsSync(path.join(root, name))) return route.abort();
      return route.fulfill({ path: path.join(root, name) });
    });
    await page.goto('http://gaokao.test/index.html', {waitUntil: 'load'});
    await page.waitForFunction(() => window.App && App.current() === 'today' && window.StudyExperience && StudyFlow.plan(),null,{timeout:12000});
    page.setDefaultTimeout(10000);
    if (await page.locator('.focus-welcome-skip').count()) await page.locator('.focus-welcome-skip').click();

    // 上一轮两道错题，一条截图提问，一条自己的批注。
    const info = await page.evaluate(() => {
      const kid = 'MATH-LOGIC-0005';
      LearningUI.openCourse('math', kid);
      const api = SubjectLearning.get('math');
      const c = api.context(kid);
      c.round=2;
      for (const no of ['P02', 'P03']) {
        const id = kid+'-'+no;
        c.responses[id]={value:'试答', correct:false, snapshot:UNIFIED_LESSONS.question_index[id]};
      }
      c.completedAt = new Date(Date.now() - 3 * 86400000).toISOString();
      c.dueDate=Physics.dayKey();
      const res = api.retry(kid,2);
      const r = api.context(kid);
      const retries = ['P02', 'P03'].map(x => ({...Subjects.newQuestionById(kid+'-'+x), reviewSource:'wrong-retry'}));
      r.reviewQuestions=retries.concat(r.reviewQuestions.filter(q => q.reviewSource!=='wrong-retry'));
      r.drafts[kid+'-P02']=' ';
      LearningUI.openCourse('math', kid);
      const cur = StudySupport.current();
      const a = StudySupport.addDoubt(cur,{
        kind:'region', text:'联立取交集（含图：我的手写答卷原图）', note:StudySupport.doubtPrompts.region,
        capture:{id:'demo-image', url:'assets/figures/math/MATH-LOGIC-0005-r3-stations.svg'},
        region:{questionId:kid+'-P02', sectionTitle:'第 1 题'},
        qa:[{q:StudySupport.doubtPrompts.region, a:'举个例子。'}]
      });
      StudySupport.applyGeminiReviews({items:{[a.id]:{
        id:a.id, courseKey:cur.key, status:'review_brief', message:'已将疑惑编入讲义。',
        targetRound:3, reviewedAt:'2026-12-11T22:00:00+08:00'
      }}});
      StudySupport.addDoubt(cur,{kind:'selection', text:'两个量词的顺序', note:'为什么这里不能交换顺序？'});
      StudyExperience.refreshDoubts(cur);
      window.scrollTo(0,0);
      return {ok:res.ok, round:api.context(kid).round, id:a.id};
    });
    assert.ok(info.ok && info.round === 3, '模拟错题进入第三轮复习');
    async function checkScreen(name) {
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      const layout = await page.evaluate(() => ({
        overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
        mathErrors:document.querySelectorAll('#view .katex-error').length
      }));
      assert.ok(layout.overflow <= 1, name + ' 出现页面横向溢出');
      assert.equal(layout.mathErrors,0, name+' 公式应能正常渲染');
      if (out) await page.screenshot({path:path.join(out, name+'.png')});
    }

    // 先看到课堂，主动展开才加载历史记录。
    const fold = page.locator('details.study-doubts');
    const header = fold.locator('summary').first();
    await header.waitFor();
    await page.waitForFunction(() => document.querySelector('.review-doubt-layout img')?.naturalWidth>0);
    assert.equal(await fold.evaluate(el => el.open), false);
    assert.equal(await fold.locator('.study-doubt-row').count(),0, '进课时不排版历史对话');
    assert.doesNotMatch(await page.locator('#view').innerText(), /Gemini|截图批注|doubt-|请结合截图|未掌握|练习自愿|第 2 轮 P0/);
    await checkScreen('top');
    await page.evaluate(() => {FocusMode.enter({fullscreen:false});window.scrollTo(0,0)});
    await checkScreen('study');
    await header.click();
    await fold.locator('.study-doubt-preview').waitFor();
    assert.equal(await fold.locator('.study-doubt-note').innerText(), '为什么这里不能交换顺序？');
    assert.doesNotMatch(await fold.innerText(),/已将疑惑|我的批注|请结合截图|含图：|MATH-LOGIC/);
    await checkScreen('open');
    await fold.locator('.study-doubt-preview').click();
    await page.locator('#doubtImageLightbox img').waitFor();
    await page.locator('#doubtImageLightbox button').click();
    await fold.locator('.doubt-qa-details summary').click();
    assert.match(await fold.innerText(),/举个例子/);
    await header.click();

    // 两个跳转入口都要先把隐藏的第一题切回来。
    const tabs = page.locator('.review-retry-capsule');
    const visible = page.locator('.review-retry-panel:not([hidden])');
    const startId = 'MATH-LOGIC-0005-P02';
    await tabs.nth(1).click();
    await page.locator('.review-practice-jump').click();
    assert.equal(await visible.getAttribute('data-retry-qid'),startId, '页首按钮激活第一道未完成题');
    await checkScreen('jump');
    await tabs.nth(1).click();
    await page.locator('.focus-jump-unanswered-btn').click();
    assert.equal(await visible.getAttribute('data-retry-qid'),startId, '页尾按钮激活第一道未完成题');
    assert.ok(await visible.evaluate(el => el.contains(document.activeElement)), '焦点跟随题面');
    for (const width of [360,420]) {
      await page.setViewportSize({width, height:900});
      await page.evaluate(() => window.scrollTo(0,0));
      const fits = await page.locator('#focusFloatingBar').evaluate(bar => {
        const buttons = Array.from(bar.querySelectorAll('button:not([hidden])'));
        const next = document.querySelector('#view .course-toolbar').getBoundingClientRect();
        return bar.scrollWidth <= bar.clientWidth && bar.getBoundingClientRect().bottom <= next.top &&
          buttons.length === 5 && buttons.every(button => button.getBoundingClientRect().right <= window.innerWidth);
      });
      assert.ok(fits,'窄屏专注工具应完整可见，不能遮挡课内导航 '+width);
    }
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-theme', 'dark');
      document.documentElement.removeAttribute('data-dark-paper');
      window.scrollTo(0,0);
    });
    await checkScreen('small');
    await page.evaluate(() => document.querySelector('.review-doubt-layout img').scrollIntoView({block:'center'}));
    await checkScreen('small-figure');
    await page.setViewportSize({width:1160, height:960});
    await page.evaluate(() => {document.documentElement.setAttribute('data-dark-paper', 'lamp');window.scrollTo(0,0)});
    await checkScreen('lamp');

    // 收到待补充留言时，直接编辑并保留学生自己的括号。
    await page.evaluate(id => {
      const cur = StudySupport.current();
      StudySupport.applyGeminiReviews({items:{[id]:{
        id, courseKey:cur.key, status:'clarify', message:'卡在取交集的哪一步？',
        reviewedAt:'2026-12-12T22:00:00+08:00'
      }}});
      StudyExperience.refreshDoubts(cur);
    }, info.id);
    await header.click();
    await fold.getByText('补充说明',{exact:true}).click();
    const edit = page.locator('#doubtDetailPopover textarea.doubt-note-input');
    await edit.waitFor();
    assert.equal(await edit.inputValue(), '');
    assert.match(await page.locator('#doubtDetailPopover').innerText(),/取交集的哪一步/);
    await edit.fill('想问（1）和（2）如何取交集');
    await edit.press('Enter');
    await page.locator('#doubtDetailPopover .doubt-pop-close').click();
    await fold.getByText('想问（1）和（2）如何取交集',{exact:true}).waitFor();
    assert.equal(await fold.locator('.study-doubts-pending').count(),0);

    const checked = await page.evaluate(() => {
      const issues = [];
      let rounds=0;
      for(const [kid, entry] of Object.entries(REVIEW_BRIEFS.by_lesson)){
        const lesson = UNIFIED_LESSONS.lessons[kid];
        for(const [n, brief] of Object.entries(entry.rounds)){
          const node = PhysicsUI.unifiedReviewRenderer(lesson.subject,lesson,{
            round:Number(n), questions:[], responses:{}, renderPractice:() => document.createElement('div')
          });
          if('diagnosis' in brief||/Gemini|doubt-|截图批注|疑问回应|尚未掌握|请结合截图|交卷前 3 秒/.test(node.textContent)||
              !node.querySelector('.review-pos-head h2')) issues.push(kid+'#'+n);
          rounds++;
        }
      }
      return {issues,rounds};
    });
    assert.deepEqual(checked.issues,[]);
    assert.ok(checked.rounds>0);
    // 在课外也能用自己的批注找到原始截图。
    await page.evaluate(() => App.go('studyDoubts'));
    const wall = page.locator('#doubtsWallContainer');
    await wall.waitFor();
    assert.doesNotMatch(await wall.innerText(), /已将疑惑|请结合截图|含图：|MATH-LOGIC/);
    await page.locator('#view .nav-search-box input[type="search"]').fill('如何取交集');
    assert.equal(await wall.locator('.nav-doubt-card').count(), 1);
    await wall.getByText('查看截图', {exact:true}).click();
    await page.locator('#doubtImageLightbox img').waitFor();
    assert.deepEqual(errors,[]);
    console.log('复习课堂验证通过。已检查 '+checked.rounds+' 轮讲义，桌面与窄屏、截图、批注、补充说明和两处跳题均通过。');
  } finally { await browser.close(); }
})().catch(e => {console.error(e);process.exitCode=1;});
