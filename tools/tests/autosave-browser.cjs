const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=process.argv[2]||path.resolve(__dirname,'../..');
const stage=process.argv[3]||root;
const checks=[],errors=[];
const server=http.createServer((req,res)=>{
  let name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(name==='/api/status'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({available:false,configured:false}));return;}
  if(name==='/')name='/index.html';
  if(!/^\/(index\.html|js\/|css\/|assets\/)/.test(name)){res.writeHead(404).end();return;}
  const relative=name.slice(1),file=fs.existsSync(path.join(stage,relative))?path.join(stage,relative):path.join(root,relative);
  fs.readFile(file,(e,body)=>{if(e){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html'})[path.extname(file)]||'application/octet-stream');res.end(body);});
});
async function current(page){return page.evaluate(()=>new Promise((resolve,reject)=>{const req=indexedDB.open(GK_STORAGE_NAMESPACE+'.records.v2',1);req.onsuccess=()=>{const db=req.result,r=db.transaction('state','readonly').objectStore('state').get('current');r.onsuccess=()=>{db.close();resolve(r.result);};r.onerror=()=>reject(r.error);};req.onerror=()=>reject(req.error);}));}
function check(name,value){assert.ok(value,name);checks.push(name);console.log('PASS',name);}
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
  let browser,context;
  const profile=path.join(root,'tmp','autosave-browser-fixtures','profile-'+Date.now());fs.mkdirSync(profile,{recursive:true});
  const namespace='autosave-test-'+Date.now();
  const launch=async()=>{
    context=await chromium.launchPersistentContext(profile,{channel:'msedge',headless:true});
    await context.addInitScript(ns=>{window.GK_STORAGE_NAMESPACE=ns;},namespace);
    await context.route('**/*',r=>r.request().url().startsWith(base+'/')||r.request().url().startsWith('data:')?r.continue():r.abort());
    const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));return page;
  };
  const boot=async page=>{await page.goto(base);await page.waitForFunction(()=>window.App&&document.querySelector('.subject-overview'));};
  try{
    let page=await launch();await boot(page);
    await page.evaluate(()=>LearningUI.openCourse('math',SubjectLearning.get('math').next().id));
    await page.locator('.physics-question').first().getByText('笔记（可选）',{exact:true}).click();
    await page.getByRole('textbox',{name:'第1题可选笔记'}).fill('关闭后仍保留的学习笔记');
    await page.locator('.physics-question').first().getByRole('button',{name:'学会了',exact:true}).click();
    await page.locator('.physics-question').nth(1).getByRole('button',{name:'有疑惑',exact:true}).click();
    await page.waitForFunction(()=>!Store.saveStatus().pending&&Store.saveStatus().ok);
    const before=await current(page);
    check('Actual lesson notes and both learning choices auto-save without manual flush',before.includes('关闭后仍保留的学习笔记')&&before.includes('completedAt'));
    await context.close();context=null;
    page=await launch();await boot(page);
    check('A new browser process restores lesson progress and notes',await page.evaluate(()=>JSON.stringify(Store.get().subjectLearning.math).includes('关闭后仍保留的学习笔记')));

    await page.evaluate(()=>{const old=Store.defaultState();old.settings.studentName='older snapshot';localStorage.setItem(Store.KEY,JSON.stringify(old));localStorage.removeItem(GK_STORAGE_NAMESPACE+'.storage.v2');});
    await page.reload();await page.waitForFunction(()=>window.App&&document.querySelector('.subject-overview'));
    check('Missing migration marker cannot roll back newer IndexedDB progress',await page.evaluate(()=>Store.get().settings.studentName!=='older snapshot'&&JSON.stringify(Store.get().subjectLearning.math).includes('关闭后仍保留的学习笔记')));
    await context.addInitScript(()=>{Storage.prototype.getItem=function(){throw Error('localStorage unavailable');};Storage.prototype.setItem=function(){throw Error('localStorage unavailable');};});
    await page.reload();await page.waitForFunction(()=>window.App&&document.querySelector('.subject-overview'));
    check('IndexedDB restores records even when localStorage is unavailable',await page.evaluate(()=>StorageDB.active()&&Store.storageAvailable()&&JSON.stringify(Store.get().subjectLearning.math).includes('关闭后仍保留的学习笔记')));
    await page.evaluate(()=>{Store.get().settings.studentName='IDB still works';Store.save();});
    await page.waitForFunction(()=>!Store.saveStatus().pending);
    check('IndexedDB saves continue with localStorage disabled',JSON.parse(await current(page)).settings.studentName==='IDB still works');

    await page.evaluate(async()=>{await Store.flush();await new Promise((resolve,reject)=>{const req=indexedDB.open(GK_STORAGE_NAMESPACE+'.records.v2',1);req.onsuccess=()=>{const db=req.result,tx=db.transaction('state','readwrite');tx.objectStore('state').put('corrupt preserved raw','current');tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>reject(tx.error);};});});
    await page.reload();await page.waitForFunction(()=>window.App&&document.querySelector('.subject-overview'));await page.waitForTimeout(250);
    check('Corrupt IndexedDB document is protected instead of being overwritten at boot',await current(page)==='corrupt preserved raw');
    check('Corrupt record remains exportable and visible as an error',await page.evaluate(()=>Store.recoveryJSON()==='corrupt preserved raw'&&!Store.saveStatus().ok)&&await page.locator('#storageAlert').isVisible());

    browser=await chromium.launch({channel:'msedge',headless:true});const legacyContext=await browser.newContext();const legacyPage=await legacyContext.newPage();
    await legacyPage.addInitScript(()=>{window.GK_STORAGE_NAMESPACE='debounce-test';Object.defineProperty(window,'indexedDB',{value:undefined});});
    await boot(legacyPage);
    await legacyPage.evaluate(()=>{Store.get().settings.studentName='last keystroke';Store.save();window.dispatchEvent(new Event('pagehide'));});
    check('Page exit commits a draft before the debounce timer fires',await legacyPage.evaluate(()=>JSON.parse(localStorage.getItem(Store.KEY)).settings.studentName==='last keystroke'&&!Store.saveStatus().pending));
    check('No uncaught browser errors',errors.length===0);
    fs.writeFileSync(path.join(root,'docs','autosave-browser-tests.json'),JSON.stringify({passed:true,checks,errors},null,2));
  }finally{if(context)await context.close();if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
