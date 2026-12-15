/* Read actual served app assets; all test attempts use an isolated, disposable browser profile. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2] || 'http://127.0.0.1:8899',origin=new URL(base).origin;
if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw new Error('Only the local learning app is supported.');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'imports/E-TEST-2026-01');
const id='IMPORTED-e338234baa72f72dce4c72bb',report={checks:[],errors:[]};
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  await context.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!==origin)return route.abort();
   if(url.pathname.startsWith('/api/'))return route.fulfill({contentType:'application/json',body:JSON.stringify({ok:true,data:{configured:false,available:false,mode:'local'}})});
   return route.continue();
  });
  const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
  function check(name,pass){assert.ok(pass,name);report.checks.push(name);console.log('PASS',name);}
  await page.goto(origin+'/#papers');await page.waitForSelector('.paper-tile');
  const tile=page.locator('.paper-tile').filter({hasText:'E-TEST-2026-01'});
  check('Actual application lists the imported English paper',await tile.count()===1);
  check('Library tile reports 47 questions and 120 points',/120分.*47题/.test(await tile.innerText()));
  await page.screenshot({path:path.join(out,'试卷库收录验证.png'),fullPage:true});
  await tile.getByRole('button',{name:'查看试卷',exact:true}).click();
  await page.getByRole('button',{name:'开始作答',exact:true}).click();
  check('All 47 written questions render',await page.locator('.paper-question').count()===47);
  check('Answer and feedback stay hidden until submission',await page.locator('.paper-question .course-feedback').count()===0);
  const material=page.locator('.paper-question').first().locator('details');await material.locator('summary').click();
  check('Reading material is complete and readable',(await material.innerText()).includes('Final Application Deadline: May 30, 2026'));
  await page.locator('[data-question-id="ETEST2026-01-Q64"]').getByRole('textbox').fill('towards');
  await page.evaluate(()=>Store.flush());await page.reload();await page.waitForSelector('.paper-question');
  check('Draft survives reload',await page.locator('[data-question-id="ETEST2026-01-Q64"]').getByRole('textbox').inputValue()==='towards');
  await page.evaluate(()=>{
   const a=Papers.state().attempts[Store.get().ui.paperAttempt];
   a.snapshot.questions.forEach(q=>{a.drafts[q.id]=q.id.endsWith('Q64')?'towards':q.answer;});Store.save(true);
  });
  await page.getByRole('button',{name:'交卷并查看解析',exact:true}).click();
  check('Objective answers score 80/80 including accepted alternative',(await page.locator('#view').innerText()).includes('客观题：80 / 80分'));
  check('Two writing answers remain for self-review',await page.getByRole('combobox',{name:/自评/}).count()===2);
  await page.evaluate(()=>Store.flush());await page.reload();await page.waitForSelector('.paper-question');
  check('Submitted result persists after reload',(await page.locator('#view').innerText()).includes('客观题：80 / 80分'));
  const record=await page.evaluate(id=>{const p=Papers.get(id);return {id:p.id,title:p.title,subject:p.subject,questions:p.questions.length,total:p.total};},id);
  report.paper=record;report.origin=origin;report.profile='isolated test profile; no real study records changed';
  check('No application errors',report.errors.length===0);report.passed=true;
 }catch(e){report.passed=false;report.failure=e.stack;process.exitCode=1;console.error(e.stack);}
 finally{fs.writeFileSync(path.join(out,'browser-verification.json'),JSON.stringify(report,null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
