/* Isolated end-to-end checks; never connects to the student's service or profile. */
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'docs/learning-flow');
fs.mkdirSync(out,{recursive:true});const report={checks:[],errors:[]};
const server=http.createServer((req,res)=>{
 let name;try{name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch(_){res.writeHead(400).end();return;}
 if(name.startsWith('/api/')){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:true,data:{configured:false,available:false,mode:'local'}}));return;}
 if(name==='/')name='/index.html';
 if(!/^\/(index\.html|js\/|css\/|assets\/)/.test(name)){res.writeHead(404).end();return;}
 const file=path.resolve(root,'.'+name);if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 fs.readFile(file,(e,b)=>{if(e){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html','.woff2':'font/woff2'})[path.extname(file)]||'application/octet-stream');res.end(b);});
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({channel:'msedge',headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  await context.route('**/*',route=>route.request().url().startsWith(base+'/')||route.request().url().startsWith('data:')?route.continue():route.abort());
  const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
  const check=(name,value)=>{assert.ok(value,name);report.checks.push(name);console.log('PASS',name);};
  await page.goto(base);await page.waitForSelector('.agenda-row');
  await page.getByText(/今天有多少时间/).click();
  // This regression exercises the original two-subject flow. Five-subject
  // budgeting is covered separately, so select the intended subjects explicitly.
  for(const name of ['数学','化学','生物'])await page.getByRole('checkbox',{name,exact:true}).uncheck();
  await page.getByRole('spinbutton',{name:'今天总学习时间'}).fill('60');
  await page.getByRole('button',{name:'按这个时间安排',exact:true}).click();
  check('60-minute agenda covers English and physics within the total cap',await page.evaluate(()=>{const p=StudyFlow.plan();return p.budget===60&&p.items.reduce((n,x)=>n+x.minutes,0)<=60&&new Set(p.items.map(x=>x.subject)).size===2;}));
  check('Daily agenda excludes standalone vocabulary',await page.evaluate(()=>StudyFlow.plan().items.filter(x=>x.kind==='english').every(x=>StudyFlow.task(x).task_type!=='vocabulary')));
  check('Agenda header shows all subjects rather than English-only progress',(await page.locator('#statusBadge').innerText()).startsWith('今天'));
  await page.evaluate(()=>Store.flush());await page.reload();await page.waitForSelector('.agenda-row');
  check('Agenda and budget survive actual IndexedDB reload',await page.evaluate(()=>StudyFlow.plan().minutes===60));
  await page.locator('.agenda-row').filter({hasText:'研究对象、参考系与质点模型'}).getByRole('button',{name:'开始',exact:true}).click();
  await page.locator('.physics-question').first().getByRole('button',{name:'有疑惑',exact:true}).click();
  check('Relative-velocity doubt shows the plain-language explanation',(await page.locator('.physics-question').first().innerText()).includes('坐在乙车里'));
  await page.locator('.physics-question').nth(1).getByRole('button',{name:'学会了',exact:true}).click();
  check('Course completes without writing or mandatory reading confirmation',await page.getByRole('button',{name:'下一课：标量、矢量与正交分解'}).count()===1&&await page.getByRole('textbox').count()===0);
  await page.getByRole('button',{name:'做一次独立检测',exact:true}).click();
  check('Independent check uses other questions and hides explanations',await page.locator('.check-question').count()===2&&await page.locator('.check-question .course-feedback').count()===0&&!(await page.locator('#view').innerText()).includes('甲车对地向东'));
  await page.locator('.check-question').first().getByRole('radio').nth(1).check(); // intentional mistake
  await page.getByRole('textbox',{name:'检测第2题答案'}).fill('6');await page.evaluate(()=>Store.flush());await page.reload();await page.waitForSelector('.check-question');
  check('Quiz choices and numeric drafts persist',await page.locator('.check-question').first().getByRole('radio').nth(1).isChecked()&&await page.getByRole('textbox',{name:'检测第2题答案'}).inputValue()==='6');
  await page.getByRole('button',{name:'提交检测',exact:true}).click();
  check('Submitting reveals reference and records 1 of 2 correct',(await page.locator('#view').innerText()).includes('1 / 2题答对')&&await page.locator('.check-question .course-feedback').count()===2);
  check('Self-report and quiz result stay separate',await page.evaluate(()=>StudyFlow.metrics().answers===2&&StudyFlow.metrics().accuracy===50&&Physics.context('PHY-BASE-0001').responses['PHY-BASE-0001-practice'].review==='again'));
  await page.screenshot({path:path.join(out,'physics-check.png'),fullPage:true});
  await page.getByRole('button',{name:'进入本题补习',exact:true}).click();
  await page.getByText('错因（可选，点选即可）',{exact:true}).click();await page.getByRole('combobox',{name:'错因',exact:true}).selectOption('model');
  check('Cause selection changes the teaching guidance',(await page.locator('#view').innerText()).includes('检查模型忽略了什么'));
  await page.getByRole('button',{name:'看明白了，试一道变式',exact:true}).click();
  let q=await page.evaluate(()=>Remediation.state()[Store.get().ui.remediationId].active.question);
  if(q.type==='mcq')await page.getByRole('radio').nth(q.option_ids.indexOf(q.answer)).check();else await page.getByRole('textbox',{name:'补习题答案'}).fill(String(q.answer));
  await page.getByRole('button',{name:'提交这一题',exact:true}).click();
  check('Remediation schedules tomorrow without a compulsory reflection',(await page.locator('#view').innerText()).includes('下一次安排在')&&await page.getByRole('button',{name:'开始隔天再测',exact:true}).count()===0&&await page.getByRole('textbox').count()===0);
  const rid=await page.evaluate(()=>Store.get().ui.remediationId);
  await page.evaluate(()=>Store.flush());await page.reload();await page.waitForSelector('.course-feedback');
  check('Remediation cause, answer and next date survive reload',await page.evaluate(()=>{const r=Remediation.state()[Store.get().ui.remediationId];return r.cause==='model'&&r.status==='retest'&&r.history.length===1;}));
  // Simulate a due record in the isolated profile, without changing the OS clock.
  await page.evaluate(()=>{Remediation.state()[Store.get().ui.remediationId].dueDate=Physics.dayKey();Store.save();App.rerender();});
  await page.getByRole('button',{name:'开始隔天再测',exact:true}).click();
  const second=await page.evaluate(()=>Remediation.state()[Store.get().ui.remediationId].active.question);
  check('Delayed retest has a different question',q.id!==second.id);
  if(second.type==='mcq')await page.getByRole('radio').nth(second.option_ids.indexOf(second.answer)).check();else await page.getByRole('textbox',{name:'补习题答案'}).fill(String(second.answer));
  await page.getByRole('button',{name:'提交这一题',exact:true}).click();
  check('Fresh objective retest resolves the task',(await page.locator('#view').innerText()).includes('换题复测通过'));
  await page.screenshot({path:path.join(out,'remediation.png'),fullPage:true});
  // Real paper submission automatically feeds the same flow.
  await page.evaluate(()=>{Subjects.select('english');App.go('papers');});
  await page.locator('.paper-tile').filter({hasText:'句法基础练习卷'}).getByRole('button',{name:'查看试卷',exact:true}).click();
  await page.getByRole('button',{name:'开始作答',exact:true}).click();
  const questions=await page.evaluate(()=>Papers.state().attempts[Store.get().ui.paperAttempt].snapshot.questions);
  for(let i=0;i<questions.length;i++){
    const question=questions[i],idx=question.option_ids.indexOf(question.answer),chosen=i===0?(idx+1)%question.option_ids.length:idx;
    if(question.type==='mcq')await page.locator('.paper-question').nth(i).getByRole('radio').nth(chosen).check();
    else await page.getByRole('textbox',{name:'试卷第'+(i+1)+'题答案',exact:true}).fill(String(question.answer));
  }
  await page.getByRole('button',{name:'交卷并查看解析',exact:true}).click();
  check('Wrong paper answer shows a direct remediation action',await page.getByRole('button',{name:'开始本题补习',exact:true}).count()===1);
  await page.getByRole('button',{name:'开始本题补习',exact:true}).click();
  check('Paper source and matching knowledge survive the handoff',(await page.locator('#view').innerText()).includes('句法基础练习卷')&&await page.evaluate(()=>Remediation.state()[Store.get().ui.remediationId].knowledge_id===Papers.get('BUILTIN-EN-GRAMMAR').questions[0].knowledge_id));
  await page.getByRole('button',{name:'← 返回今天',exact:true}).click();await page.getByText(/今天有多少时间/).click();
  await page.getByRole('button',{name:'今天只做必做项',exact:true}).click();
  check('Essential mode caps new work and retains already completed work',await page.evaluate(()=>{const p=StudyFlow.plan();return p.budget===30&&p.items.some(x=>x.kind==='physics'&&StudyFlow.done(x))&&p.items.reduce((n,x)=>n+x.minutes,0)<=30;}));
  await page.getByText(/今天有多少时间/).click();await page.getByRole('spinbutton',{name:'今天总学习时间'}).fill('90');await page.getByRole('button',{name:'按这个时间安排',exact:true}).click();
  check('New paper remediation is in the daily agenda',await page.evaluate(()=>StudyFlow.plan().items.some(x=>x.kind==='remediation'&&Remediation.state()[x.ref].subject==='english')));
  await page.screenshot({path:path.join(out,'today.png'),fullPage:true});
  // Starting a scheduled English task preserves its target.
  const englishTaskTitle = await page.evaluate(()=>StudyFlow.plan().items.find(x=>x.kind==='english'&&!StudyFlow.done(x)).title);
  await page.locator('.agenda-row').filter({hasText:englishTaskTitle}).getByRole('button',{name:'开始',exact:true}).click();
  check('Scheduled English entry opens its exact task',await page.evaluate(()=>App.current()==='lesson'&&Lesson.getLesson(Store.get().ui.lessonDay).cursor.taskId===Store.get().ui.scheduledEnglishTask));
  await page.evaluate(()=>{const l=Lesson.getLesson(Store.get().ui.lessonDay),t=l.tasks.find(x=>x.task_id===Store.get().ui.scheduledEnglishTask);t.status='COMPLETED';t.completedAt=new Date().toISOString();App.rerender();});
  check('Completing an agenda task offers return rather than starting extra English work',await page.getByRole('button',{name:'返回今天的安排',exact:true}).count()===1);
  await page.getByRole('button',{name:'返回今天的安排',exact:true}).click();
  await page.evaluate(()=>{Subjects.select('english');App.go('subjectToday');});
  check('English daily entry has no word-task reminders or rows',await page.evaluate(()=>{const text=document.querySelector('#view').innerText;return !/新词 40|复习 80 词|到期词条/.test(text)&&Engine.dayStats(9).minutes===240;}));
  await page.evaluate(()=>{window.__lessonDay=9;Store.get().ui.lessonDay=9;App.go('lesson');});
  check('Daily course outline excludes cancelled word tasks',await page.locator('.task-outline').filter({hasText:/新词 40|复习 80 词|滚动复现/}).count()===0);
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{Store.get().ui.remediationId=Object.keys(Remediation.state())[0];Store.get().ui.physicsCheck=Object.keys(PhysicsChecks.state().attempts)[0];});
  for(const route of ['today','physicsStudy','physicsCheck','remediation','remediationStudy','records']){
    await page.evaluate(r=>App.go(r),route);check('No mobile overflow or error: '+route,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&!document.querySelector('#view').innerText.includes('渲染出错')));
  }
  await page.evaluate(()=>{Store.get().settings.theme='dark';App.applyTheme();App.go('today');});
  await page.screenshot({path:path.join(out,'today-mobile-dark.png'),fullPage:true});
  check('No browser runtime errors',report.errors.length===0);report.passed=true;
 }catch(e){report.passed=false;report.failure=e.stack;console.error(e.stack);if(browser){const page=browser.contexts()[0]?.pages()[0];if(page)await page.screenshot({path:path.join(out,'failure.png'),fullPage:true}).catch(()=>{});}process.exitCode=1;}
 finally{fs.writeFileSync(path.join(out,'browser-tests.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({passed:report.passed,checks:report.checks.length,errors:report.errors},null,2));if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
