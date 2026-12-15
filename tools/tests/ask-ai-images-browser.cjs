/* Isolated real-browser UI flow, with mock AI only. */
const { chromium } = require('playwright');
const path = require('path');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless:true, args:['--no-sandbox']});
  try {
    const page = await browser.newPage();
    await page.setContent('<main id="view"><h2>测试课程</h2><div class="science-reading"><p>可见条件 x &gt; 0</p><p hidden>SECRET_ANSWER</p><div class="course-question">HIDDEN_ANSWER</div></div></main>');
    await page.evaluate(() => {
      window.UI = { h(selector, attrs, children) {
        if(Array.isArray(attrs)) {children=attrs; attrs={};} attrs=attrs||{};
        const parts=selector.split('.'), node=document.createElement(parts.shift()); node.className=parts.join(' ');
        Object.entries(attrs).forEach(([key,value])=> { if(key==='text')node.textContent=value; else if(key==='onclick')node.onclick=value; else if(key==='hidden')node.hidden=value; else node.setAttribute(key,value); });
        (children||[]).forEach(child=>node.appendChild(child)); return node;
      }, clear(node){node.replaceChildren();} };
      window.lesson='L1'; window.App={current:()=> 'subjectStudy'}; window.Store={get:()=>({ui:{subjectLessons:{math:window.lesson}}})};
      window.Subjects={active:()=> 'math'}; window.SubjectLearning={get:()=>({context:()=>({round:1,teaching:{stage:'concepts'}})})};
      window.requests=[]; window.aiTestStatus={configured:true,model:'deepseek-flash',capabilities:{image_input:true}};
      window.AI={state:()=>({status:window.aiTestStatus}),available:()=>true,config:()=>({maxTokens:1000}),explainError:e=>e.message,
        generate:(messages,options)=>new Promise(resolve=>{window.requests.push({messages,options,resolve});})};
      window.MathPlot={candidate:()=>null};
    });
    await page.addScriptTag({path:path.resolve(__dirname,'../../js/ui/study-assist.js')});
    const open=()=>page.evaluate(()=>{const root=document.querySelector('.science-reading'); StudyAssist.open({key:StudyAssist.identity(),node:root,text:'',adjacent:StudyAssist.visibleText(root),course:'测试课程'},'ask');});
    const input=()=>page.getByLabel('向 AI 提问');
    const send=()=>page.getByRole('button',{name:/^(发送|重试发送)$/}).click();
    const answer=async(content='回答')=>{await page.evaluate(content=>requests[requests.length-1].resolve({ok:true,content}),content); await page.waitForTimeout(20);};
    const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j3ioAAAAASUVORK5CYII=','base64');
    await open();
    await page.getByLabel('选择题目图片').setInputFiles({name:'question.png',mimeType:'image/png',buffer:png});
    await page.getByAltText('本次待发送的题目图片').waitFor();
    assert.equal(await page.evaluate(()=>requests.length),0, 'selection must not upload');
    await input().fill('解释图里这一步'); await send();
    await page.waitForTimeout(20);
    const first=await page.evaluate(()=>requests[0].messages);
    assert.equal(first.at(-1).content[1].type,'image_url');
    assert(!JSON.stringify(first).includes('SECRET_ANSWER')); assert(!JSON.stringify(first).includes('HIDDEN_ANSWER'));
    assert(first[0].content.includes('不是语文训练评分教练'));
    await page.getByRole('button',{name:'取消等待'}).click();
    await answer('STALE_ANSWER'); assert(!(await page.locator('.study-chat-log').innerText()).includes('STALE_ANSWER'));
    assert.equal(await input().inputValue(),'解释图里这一步'); assert.equal(await page.getByAltText('本次待发送的题目图片').count(),1);
    await send(); await answer(); assert.equal(await page.getByAltText('本次待发送的题目图片').count(),0);
    for(let i=0;i<5;i++){await input().fill('追问'+i); await send(); await answer('回答'+i);}
    const last=await page.evaluate(()=>requests.at(-1).messages);
    assert.equal(last.length,11); assert(last.every(m=>typeof m.content==='string'),'images not resent');
    await page.getByLabel('选择题目图片').setInputFiles({name:'bad.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg/>')});
    assert((await page.locator('.study-assist-error').innerText()).includes('2 MiB'));
    await page.getByLabel('选择题目图片').setInputFiles({name:'large.png',mimeType:'image/png',buffer:Buffer.alloc(2*1024*1024+1)});
    assert((await page.locator('.study-assist-error').innerText()).includes('2 MiB'));
    await page.evaluate(()=>{aiTestStatus.capabilities={image_input:false,image_reason:'提供者未核验'};}); await open();
    assert(await page.getByLabel('选择题目图片').isDisabled());
    await input().fill('仅文字'); await send();
    await page.evaluate(()=>requests.at(-1).resolve({ok:false,error:{kind:'provider',message:'mock failure'}})); await page.waitForTimeout(20);
    assert.equal(await input().inputValue(),'仅文字'); await send();
    await page.evaluate(()=>{window.lesson='L2'; StudyAssist.onPageRendered();}); await answer('WRONG_COURSE');
    assert(await page.locator('.study-assist-panel').isHidden()); await open();
    assert.equal(await page.locator('.study-chat-turn').count(),0);
    await input().fill('新请求'); await send(); await page.getByRole('button',{name:'清空 / 新对话'}).click(); await answer('STALE_CLEAR');
    assert.equal(await page.locator('.study-chat-turn').count(),0);
    await page.evaluate(()=>{AI.generate=()=>{throw Error('sync failure');};});
    await input().fill('同步异常'); await send(); await page.waitForTimeout(20);
    assert((await page.locator('.study-assist-error').innerText()).includes('sync failure'));
    console.log('PASS: selected-only image flow, hidden-answer isolation, cancel/retry, no history reupload, four-round bound, invalid files, unknown provider, navigation, clear, synchronous error.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
