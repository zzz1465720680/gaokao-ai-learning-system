/* Real UI and IndexedDB acceptance, isolated from the learner's desktop profile. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'docs/subjects');
const report={checks:[],errors:[]};
const server=http.createServer((req,res)=>{
  let name;try{name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400).end();return;}
  if(name==='/api/status'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({available:false,configured:false}));return;}
  if(name==='/')name='/index.html';
  if(!/^\/(index\.html|js\/|css\/|assets\/)/.test(name)){res.writeHead(404).end();return;}
  const file=path.resolve(root,'.'+name);if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(error,body)=>{if(error){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html','.woff2':'font/woff2','.mp3':'audio/mpeg'})[path.extname(file)]||'application/octet-stream');res.end(body);});
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
  let browser,page;
  const check=(name,value)=>{assert.ok(value,name);report.checks.push(name);console.log('PASS',name);};
  try{
    browser=await chromium.launch({channel:'msedge',headless:true});const context=await browser.newContext({viewport:{width:1440,height:1000}});
    await context.route('**/*',route=>route.request().url().startsWith(base+'/')||route.request().url().startsWith('data:')?route.continue():route.abort());
    page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
    await page.goto(base);await page.waitForFunction(()=>window.App&&window.StudyFlow&&document.querySelector('.subject-overview'));
    check('All five subjects are enabled in the real sidebar',await page.locator('#subjectSelect option:enabled').count()===5);
    check('Today displays five progress summaries',await page.locator('.subject-progress').count()===5);
    await page.getByText(/^今天有多少时间？/).click();
    check('Today offers five subject preferences',await page.locator('.subject-home input[type=checkbox]').count()===5);
    await page.getByRole('spinbutton',{name:'今天总学习时间'}).fill('240');await page.getByRole('button',{name:'按这个时间安排',exact:true}).click();
    check('Five subjects have real tasks with goals inside the shared budget',await page.evaluate(()=>{const p=StudyFlow.plan();return new Set(p.items.map(x=>x.subject)).size===5&&p.items.reduce((n,x)=>n+x.minutes,0)<=240&&p.items.filter(x=>x.kind==='subject').every(x=>x.objective);}));
    await page.screenshot({path:path.join(out,'five-subject-today.png')});
    for(const [sid,name,count,modules] of [['math','数学',162,14],['chemistry','化学',192,7],['biology','生物',168,6]]){
      await page.getByRole('combobox',{name:'切换学科'}).selectOption(sid);
      await page.locator('[data-page=kb]').click();check(name+' knowledge modules are visible',await page.locator('.module-tile').count()===modules);
      await page.getByRole('button',{name:'按列表查看全部 '+count+' 项',exact:true}).click();
      let rows=0;for(let i=0;i<Math.ceil(count/12);i++){rows+=await page.locator('.catalog-row').count();if(i<Math.ceil(count/12)-1)await page.getByRole('button',{name:'下一页',exact:true}).click();}
      check(name+' every knowledge card is reachable',rows===count);
      await page.getByRole('searchbox',{name:'搜索知识库'}).fill(sid==='math'?'MATH-DER-0001':sid==='chemistry'?'CHEM-PRIN-0033':'BIO-GENE-0006');
      await page.getByRole('button',{name:'查看知识卡',exact:true}).click();
      check(name+' card exposes prerequisites and subsequent applications',(await page.locator('.modal').innerText()).includes('它会用在哪里'));
      await page.getByRole('button',{name:'关闭',exact:true}).click();
      await page.locator('[data-page=masterplan]').click();check(name+' path contains module goals and a next lesson',await page.locator('.library-page>.study-details').count()===modules&&await page.getByRole('button',{name:'进入推荐课程'}).count()===1);
      if(sid==='math')await page.screenshot({path:path.join(out,'five-subject-math-path.png')});
      await page.getByRole('button',{name:'进入推荐课程',exact:true}).click();
      check(name+' study route selects its own subject',await page.locator('#subjectSelect').inputValue()===sid);
      check(name+' lesson contains three timed tasks and two required choices',await page.locator('.lesson-task-list li').count()===3&&await page.getByRole('button',{name:'学会了',exact:true}).count()===2);
      check(name+' formulas render without error',await page.locator('.katex').count()>0&&await page.locator('.katex-error').count()===0);
      check(name+' answer references start collapsed',await page.locator('.physics-question details[open]').count()===0);
      await page.locator('.physics-question').first().getByText('笔记（可选）',{exact:true}).click();await page.getByRole('textbox',{name:'第1题可选笔记'}).fill(name+'验收笔记');
      await page.evaluate(()=>Store.flush());await page.reload();await page.waitForSelector('.lesson-task-list');
      await page.locator('.physics-question').first().getByText('笔记（可选）',{exact:true}).click();check(name+' notes survive IndexedDB reload',await page.getByRole('textbox',{name:'第1题可选笔记'}).inputValue()===name+'验收笔记');
      await page.locator('.physics-question').first().getByRole('button',{name:'学会了',exact:true}).click();await page.locator('.physics-question').nth(1).getByRole('button',{name:'有疑惑',exact:true}).click();
      check(name+' two choices complete the lesson and offer its successor',await page.getByRole('button',{name:/^下一课：/}).count()===1);
      await page.evaluate(()=>Store.flush());await page.reload();await page.waitForSelector('.lesson-task-list');
      check(name+' doubt and completion survive reload',await page.locator('.physics-question').nth(1).getByRole('button',{name:'有疑惑',exact:true}).getAttribute('aria-pressed')==='true');
      if(sid==='chemistry'){await page.locator('.physics-question').first().scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,'five-subject-chemistry-lesson.png')});}
      await page.locator('[data-page=records]').click();check(name+' records show two core tasks',await page.locator('#view').innerText().then(s=>s.includes('核心题已标记 2 / 2题')));
      await page.locator('[data-page=papers]').click();check(name+' paper library provides three usable practice papers',await page.locator('.paper-tile').count()===3);
      await page.locator('.paper-tile').first().getByRole('button',{name:'查看试卷'}).click();await page.getByRole('button',{name:'开始作答',exact:true}).click();
      for(let n=1;n<=6;n++)await page.getByRole('textbox',{name:'试卷第'+n+'题答案',exact:true}).fill(name+'：先分析条件再作答。');
      await page.getByRole('button',{name:'交卷并查看解析'}).click();check(name+' paper keeps open responses ungraded',(await page.locator('#view').innerText()).includes('开放题6道待评价'));
      await page.getByRole('combobox',{name:'试卷第1题自评',exact:true}).selectOption('again');
      await page.locator('[data-page=records]').click();await page.getByRole('button',{name:'查看疑惑与错题补习',exact:true}).click();
      await page.locator('.agenda-row').filter({has:page.getByRole('button',{name:'去补习',exact:true})}).filter({hasText:name}).first().getByRole('button',{name:'去补习',exact:true}).click();
      check(name+' wrong-paper feedback opens same-subject remediation',await page.locator('#subjectSelect').inputValue()===sid&&!(await page.locator('#view').innerText()).includes('渲染出错'));
      await page.getByRole('button',{name:'看明白了，试一道变式',exact:true}).click();await page.getByRole('button',{name:'学会了',exact:true}).click();
      check(name+' remediation schedules a later retest',(await page.locator('#view').innerText()).includes('下一次安排在'));
      await page.locator('[data-page=papers]').click();await page.getByRole('button',{name:'收录试卷',exact:true}).click();check(name+' import can select all five subjects',await page.locator('[aria-label=试卷学科] option').count()===5);await page.getByRole('button',{name:'关闭',exact:true}).click();
    }
    await page.locator('[data-page=today]').click();check('Completed science tasks feed the common agenda and self-report never creates objective accuracy',await page.evaluate(()=>StudyFlow.plan().items.filter(x=>x.kind==='subject'&&StudyFlow.done(x)).length===3&&StudyFlow.metrics().answers===0));
    await page.evaluate(()=>{Subjects.select('math');App.go('kb');LearningUI.openCard('math','MATH-DER-0001');});
    await page.getByText('跨学科联系 · 理解同一方法的不同用途',{exact:true}).click();await page.getByRole('button',{name:'物理 · 瞬时速度、加速度与变速方向',exact:true}).click();
    check('Cross-subject relationship navigates to the actual linked card',(await page.locator('.modal-head').innerText()).includes('瞬时速度'));
    await page.getByRole('button',{name:'学习这一课',exact:true}).click();check('Following a cross-subject course updates sidebar and study route',await page.locator('#subjectSelect').inputValue()==='physics');
    const rendered=await page.evaluate(()=>{const failures=[];for(const sid of ['math','chemistry','biology']){Subjects.select(sid);Store.get().ui.subjectLessons=Store.get().ui.subjectLessons||{};for(const l of Subjects.data(sid).lessons){try{Store.get().ui.subjectLessons[sid]=l.id;const node=Pages.subjectStudy.render();if(node.querySelectorAll('.physics-question').length!==2+l.extension_ids.length)failures.push(l.id);}catch(e){failures.push(l.id+':'+e.message);}}}return failures;});
    report.renderFailures=rendered;check('All 522 new lessons render with their actual questions',rendered.length===0);
    const mathErrors=await page.evaluate(()=>{const errors=[];const seen=new Set();function scan(x,id){if(typeof x==='string'){x.replace(/\$([^$]+)\$/g,(_,formula)=>{if(seen.has(formula))return '';seen.add(formula);try{katex.renderToString(formula,{throwOnError:true,strict:'ignore'});}catch(e){errors.push({id,formula,error:e.message});}return '';});}else if(x&&typeof x==='object')Object.values(x).forEach(v=>scan(v,id));}for(const sid of ['math','chemistry','biology']){const d=Subjects.data(sid);d.cards.forEach(c=>scan(c,c.id));Object.values(d.questions).forEach(q=>scan(q,q.id));}return errors;});
    report.mathErrors=mathErrors;check('Every new math expression parses in offline KaTeX',mathErrors.length===0);
    await page.setViewportSize({width:390,height:844});
    for(const sid of ['math','chemistry','biology'])for(const route of ['today','courses','kb','masterplan','papers','records','subjectStudy']){
      await page.evaluate(({sid,route})=>{Subjects.select(sid);Store.get().ui.studySubject=sid;App.go(route);},{sid,route});
      check('Mobile width and rendering: '+sid+'/'+route,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&!document.querySelector('#view').innerText.includes('渲染出错')));
    }
    await page.evaluate(()=>{Subjects.select('biology');App.go('courses');});await page.screenshot({path:path.join(out,'five-subject-biology-mobile.png')});
    await page.evaluate(()=>{Store.get().settings.theme='dark';App.applyTheme();Subjects.select('math');App.go('courses');});await page.screenshot({path:path.join(out,'five-subject-math-dark.png')});
    check('No uncaught browser errors',report.errors.length===0);report.passed=true;
  }catch(e){report.passed=false;report.failure=e.stack;console.error(e.stack);process.exitCode=1;if(page)await page.screenshot({path:path.join(out,'five-subject-failure.png')}).catch(()=>{});}
  finally{fs.writeFileSync(path.join(out,'five-subject-browser-tests.json'),JSON.stringify(report,null,2)+'\n');if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
