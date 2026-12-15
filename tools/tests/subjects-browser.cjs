/* Real-origin browser checks using a fresh profile and an allowlisted local server. */
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'docs/subjects');fs.mkdirSync(out,{recursive:true});
const report={checks:[],errors:[]};
const server=http.createServer((req,res)=>{
  let name;try{name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch(_){res.writeHead(400).end();return;}
  if(name==='/api/status'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({available:false,configured:false}));return;}
  if(name==='/')name='/index.html';
  if(!/^\/(index\.html|js\/|css\/|assets\/)/.test(name)){res.writeHead(404).end();return;}
  const file=path.resolve(root,'.'+name);if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html','.woff2':'font/woff2','.mp3':'audio/mpeg'})[path.extname(file)]||'application/octet-stream');res.end(b);});
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({channel:'msedge',headless:true});const context=await browser.newContext({viewport:{width:1440,height:1000}});
  // A local preview must never reach configured AI endpoints or the user's service.
  await context.route('**/*',route=>route.request().url().startsWith(base+'/')||route.request().url().startsWith('data:')?route.continue():route.abort());
  const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
  const check=(name,value)=>{assert.ok(value,name);report.checks.push(name);};
  await page.goto(base);await page.waitForFunction(()=>window.App&&window.Store&&Store.get().ui.lastPage==='today');
  await page.evaluate(()=>{Store.get().settings.todayOverride='9';Store.save(true);App.go('today');});
  check('Today has one main entry and no maintenance shortcuts',await page.locator('.today-focus button').count()===1&&!(await page.locator('#view').innerText()).includes('加载本地补齐内容'));
  await page.screenshot({path:path.join(out,'today-english.png')});
  await page.locator('[data-page="courses"]').click();check('Course landing groups English content into nine modules',await page.locator('.module-tile').count()===9);
  await page.getByRole('button',{name:'语法 · 43项',exact:true}).click();check('Module results use a twelve-item page',await page.locator('.catalog-row').count()===12);
  await page.getByRole('button',{name:'下一页',exact:true}).click();check('Second page is accessible',(await page.locator('.library-results').innerText()).includes('第 2 /'));
  await page.getByRole('button',{name:'清空筛选',exact:true}).click();
  await page.getByRole('searchbox',{name:'搜索课程'}).fill('定语从句');check('Search finds the actual English course',await page.locator('.catalog-row').count()>0);
  await page.locator('.catalog-row').first().getByRole('button',{name:'开始学习'}).click();check('English course still opens',await page.locator('.course-question').count()>0);
  await page.locator('[data-page="kb"]').click();const search=page.getByRole('searchbox',{name:'搜索知识库'});await search.fill('非');await search.pressSequentially('谓语');check('Search retains focus while typing',await search.inputValue()==='非谓语'&&await search.evaluate(x=>document.activeElement===x));
  await page.getByRole('button',{name:'清空筛选',exact:true}).click();await page.getByRole('button',{name:'按列表查看全部 242 项'}).click();
  let rows=0;for(let i=0;i<21;i++){rows+=await page.locator('.catalog-row').count();if(i<20)await page.getByRole('button',{name:'下一页',exact:true}).click();}check('All 242 English cards are reachable, including beyond the old 60-card limit',rows===242);
  await page.getByRole('combobox',{name:'切换学科'}).selectOption('physics');check('Subject switch updates knowledge catalog',await page.locator('.module-tile').count()===9);
  await page.screenshot({path:path.join(out,'knowledge-physics.png')});
  await page.locator('[data-page="masterplan"]').click();check('Physics path shows nine module goals',await page.locator('.library-page>.study-details').count()===9);
  await page.screenshot({path:path.join(out,'path-physics.png')});
  await page.locator('[data-page="today"]').click();await page.locator('.agenda-row').filter({hasText:'研究对象、参考系与质点模型'}).getByRole('button',{name:'开始',exact:true}).click();
  check('Physics formulas are rendered',await page.locator('.katex').count()>0);
  check('Daily physics needs no required answer, reading checkbox, or reflection',await page.getByRole('textbox').count()===0 && await page.getByRole('checkbox').count()===0 && await page.getByRole('button',{name:'学会了',exact:true}).count()===2);
  await page.locator('.physics-question').first().getByText('笔记（可选）',{exact:true}).click();
  await page.getByRole('textbox',{name:'第1题可选笔记'}).fill('可选笔记：甲对乙为4米每秒向东。');await page.evaluate(()=>Store.flush());await page.reload();await page.waitForSelector('.physics-question');
  await page.locator('.physics-question').first().getByText('笔记（可选）',{exact:true}).click();
  check('Optional physics note survives real IndexedDB reload',(await page.getByRole('textbox',{name:'第1题可选笔记'}).inputValue()).includes('4米每秒'));
  await page.locator('.physics-question').first().getByRole('button',{name:'学会了',exact:true}).click();
  await page.locator('.physics-question').nth(1).getByRole('button',{name:'有疑惑',exact:true}).click();
  check('Doubt reveals explanation without requiring text',await page.locator('.physics-question').nth(1).locator('details[open]').count()===1);
  check('Two choices automatically complete course and enable next lesson',await page.getByRole('button',{name:'下一课：标量、矢量与正交分解'}).count()===1);
  check('Self-report does not create an objective score',await page.evaluate(()=>StudyFlow.metrics().answers===0));
  await page.locator('.physics-question').first().scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,'lesson-physics.png'),fullPage:false});
  await page.evaluate(()=>Store.flush());await page.reload();await page.waitForSelector('.physics-question');
  check('Learned and doubt states survive refresh',await page.locator('.physics-question').first().getByRole('button',{name:'学会了',exact:true}).getAttribute('aria-pressed')==='true' && await page.locator('.physics-question').nth(1).getByRole('button',{name:'有疑惑',exact:true}).getAttribute('aria-pressed')==='true');
  await page.getByRole('button',{name:'下一课：标量、矢量与正交分解'}).click();await page.getByText('知识联系',{exact:true}).click();await page.locator('.physics-study>.study-details').first().getByRole('button',{name:'研究对象、参考系与质点模型',exact:true}).first().click();check('Prerequisite links open the corresponding card',await page.locator('.modal').innerText().then(x=>x.includes('研究对象、参考系与质点模型')));await page.getByRole('button',{name:'关闭',exact:true}).click();
  await page.locator('[data-page="papers"]').click();check('Physics paper library includes three original practice papers',await page.locator('.paper-tile').count()===3);await page.screenshot({path:path.join(out,'papers-physics.png')});
  await page.locator('.paper-tile').first().getByRole('button',{name:'查看试卷'}).click();await page.getByRole('button',{name:'开始作答',exact:true}).click();check('Paper answers remain hidden',await page.locator('.paper-question .course-feedback').count()===0);
  await page.getByRole('textbox',{name:'试卷第1题答案',exact:true}).fill('先看研究对象与空间结构的作用。');await page.evaluate(()=>Store.flush());await page.reload();await page.waitForSelector('.paper-question');check('Paper draft and active attempt survive reload',(await page.getByRole('textbox',{name:'试卷第1题答案',exact:true}).inputValue()).includes('研究对象'));
  for(let i=2;i<=6;i++)await page.getByRole('textbox',{name:'试卷第'+i+'题答案',exact:true}).fill('先明确对象和条件，列关系式，再检查单位与结论。');
  await page.getByRole('button',{name:'交卷并查看解析',exact:true}).click();check('Physics paper remains ungraded with visible review references',await page.locator('.paper-question .course-feedback').count()===6&&(await page.locator('#view').innerText()).includes('开放题6道待评价'));
  await page.getByRole('combobox',{name:'试卷第1题自评',exact:true}).selectOption('again');await page.getByRole('textbox',{name:'交卷复盘'}).fill('研究模型的适用条件还需要回看。');await page.evaluate(()=>Store.flush());await page.reload();await page.waitForSelector('.paper-question');check('Paper self-review persists',await page.getByRole('combobox',{name:'试卷第1题自评',exact:true}).inputValue()==='again');
  await page.locator('[data-page="papers"]').click();const beforeImport=await page.evaluate(()=>Papers.all().length);const chooserPromise=page.waitForEvent('filechooser');await page.getByRole('button',{name:'导入试卷JSON',exact:true}).click();const chooser=await chooserPromise;const template=await page.evaluate(()=>Papers.template());await chooser.setFiles({name:'paper.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(template))});await page.waitForSelector('.modal');check('JSON import previews without immediately writing',await page.evaluate(()=>Papers.all().length)===beforeImport);await page.getByRole('button',{name:'收录到试卷库',exact:true}).click();check('JSON paper import is available for online practice',await page.getByRole('button',{name:'开始作答',exact:true}).count()===1);
  await page.locator('[data-page="papers"]').click();await page.getByRole('button',{name:'收录试卷',exact:true}).click();await page.getByRole('textbox',{name:'试卷标题',exact:true}).fill('验收物理校内卷');await page.getByRole('textbox',{name:'试卷来源',exact:true}).fill('学校提供');await page.getByRole('textbox',{name:'试卷链接',exact:true}).fill('https://example.org/physics.pdf');await page.getByRole('button',{name:'预览收录内容',exact:true}).click();await page.getByRole('button',{name:'收录到试卷库',exact:true}).click();
  check('Custom paper source is safely available',await page.getByRole('link',{name:'打开试卷来源'}).getAttribute('href')==='https://example.org/physics.pdf');await page.getByRole('spinbutton',{name:'试卷得分',exact:true}).fill('82');await page.getByRole('spinbutton',{name:'试卷用时',exact:true}).fill('70');await page.getByRole('button',{name:'保存成绩与复盘',exact:true}).click();check('Custom external score is labelled self-reported',(await page.locator('#view').innerText()).includes('自行录入：82 / 100分'));
  const renderFailures=await page.evaluate(()=>{const failures=[];for(const id of PHYSICS_CONTENT.order){try{Store.get().ui.physicsLesson=id;const n=Pages.physicsStudy.render();if(n.querySelectorAll('.physics-question').length!==2)failures.push(id);}catch(e){failures.push(id+':'+e.message);}}return failures;});check('All 196 physics courses render with two contextual tasks',renderFailures.length===0);
  const mathErrors=await page.evaluate(()=>{const failures=[];function scan(x,id){if(typeof x==='string'){x.replace(/\$([^$]+)\$/g,(_,formula)=>{try{katex.renderToString(formula,{throwOnError:true,strict:'ignore'});}catch(e){failures.push(id+':'+formula);}return '';});}else if(x&&typeof x==='object')Object.values(x).forEach(v=>scan(v,id));}PHYSICS_CONTENT.cards.forEach(c=>scan(c,c.id));return failures;});report.mathErrors=mathErrors;check('All physics math expressions parse',mathErrors.length===0);
  await page.evaluate(()=>{Subjects.select('english');globalThis.__kbFilter.module='B';App.go('kb');});check('Legacy knowledge-map links keep their module filter',await page.locator('.catalog-breadcrumb').innerText().then(t=>t.includes('语法')));
  await page.evaluate(()=>App.go('physicsStudy'));check('Direct study routes select the correct subject',await page.getByRole('combobox',{name:'切换学科'}).inputValue()==='physics');
  await page.setViewportSize({width:390,height:844});
  for(const route of ['today','courses','kb','masterplan','papers','records','physicsStudy']){await page.evaluate(r=>App.go(r),route);check('No mobile horizontal overflow: '+route,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
  await page.evaluate(()=>App.go('courses'));await page.screenshot({path:path.join(out,'courses-mobile.png'),fullPage:false});
  await page.evaluate(()=>{Store.get().settings.theme='dark';App.applyTheme();App.go('kb');});await page.screenshot({path:path.join(out,'knowledge-dark-mobile.png'),fullPage:false});
  check('No page errors',report.errors.length===0);report.passed=true;
 }catch(e){report.passed=false;report.failure=e.stack;console.error(e.stack);if(browser){const pages=browser.contexts()[0]?.pages();if(pages?.[0])await pages[0].screenshot({path:path.join(out,'failure.png')}).catch(()=>{});}process.exitCode=1;}
 finally{fs.writeFileSync(path.join(out,'browser-tests.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
