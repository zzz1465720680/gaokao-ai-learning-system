/* Controlled DOM + numeric library mocks. Does not claim real browser layout/ranges. */
const assert=require('node:assert/strict');
const {runtime,tick,deferred}=require('./recovery-dom-runtime.cjs');
let count=0;
async function check(name,fn){await fn();count++;console.log('PASS '+name);}
function setup(){
  const c=runtime();c.addEventListener=()=>{};c.innerWidth=1440;c.innerHeight=900;
  c.renderLesson('GRAM-0001');c.StudyAssist.onPageRendered();
  const old=c.App.rerender;c.App.rerender=()=>{old();c.StudyAssist.onPageRendered();};
  c.calls=[];c.reply=()=>Promise.resolve({ok:true,content:'先看主干，再找修饰。',meta:{}});
  c.AI={available:()=>true,state:()=>({status:{configured:true,model:'synthetic-flash'}}),config:()=>({timeoutMs:180000,maxTokens:32000,temperature:0}),explainError:e=>e.message,generate:(m,o)=>{c.calls.push({m,o});return c.reply(m,o);}};
  c.created=[];c.freed=0;c.JXG={JSXGraph:{initBoard:(id,options)=>({create:(kind,args,opts)=>c.created.push({kind,args,opts}),getBoundingBox:()=>[-10,6,10,-6],zoomIn(){c.zoom='in';},zoomOut(){c.zoom='out';}}),freeBoard:()=>c.freed++}};
  return c;
}
function snap(c,value='This is a sentence.'){
 const root=c.document.querySelector('.teaching-sheet,.science-reading');
 return {key:c.StudyAssist.identity(),node:root,text:value,adjacent:'Visible paragraph only',course:'测试课程',formula:c.MathPlot.candidate(value),rect:{left:300,bottom:240}};
}
function click(c,label){const n=[...c.document.querySelectorAll('button')].find(n=>n.textContent===label);assert.ok(n,'button '+label);n.dispatchEvent(new c.Event('click',{bubbles:true}));return n;}
function input(c,label,value){const n=c.document.querySelector('[aria-label="'+label+'"]');assert.ok(n,label);n.value=value;n.dispatchEvent(new c.Event('input',{bubbles:true}));return n;}
function selection(c,node,chosen,full=true){
 const t=node.firstChild;
 return {isCollapsed:false,rangeCount:1,toString:()=>chosen,getRangeAt:()=>({startContainer:t,endContainer:t,commonAncestorContainer:node,
  intersectsNode:n=>n===node||n.contains(t)||node.contains(n),getBoundingClientRect:()=>({left:300,bottom:200}),compareBoundaryPoints:type=>full?(type===0?-1:1):(type===0?1:-1)})};
}
(async()=>{
await check('sidebar is mounted once outside the replaceable view',async()=>{
 const c=setup();c.StudyAssist.onPageRendered();assert.equal(c.document.querySelectorAll('.study-assist-panel').length,1);
 assert.equal(c.document.getElementById('view').contains(c.document.querySelector('.study-assist-panel')),false);
 assert.ok(c.document.getElementById('askAiBtn'));
 assert.equal(c.document.querySelectorAll('.study-assist-resizer').length,1);
});
await check('persistent AskAI opens without selecting text and excludes references/tools from course context',async()=>{
 const c=setup(),root=c.document.querySelector('.teaching-sheet');
 root.appendChild(c.UI.h('details',[c.UI.h('summary',{text:'reference'}),c.UI.h('p',{text:'HIDDEN_REFERENCE_SECRET'})]));
 const askBtn=c.document.getElementById('askAiBtn');assert.ok(askBtn);askBtn.dispatchEvent(new c.Event('click',{bubbles:true}));
 assert.equal(c.document.querySelector('.study-assist-panel').hidden,false);assert.equal(c.calls.length,0);
 assert.equal(c.document.querySelector('.study-chat-save-state').hidden,true);
 assert.ok(!c.document.querySelector('.study-assist-panel').textContent.includes('对话按课程保存在本机'));
 assert.equal(c.document.querySelector('.study-assist-resizer').getAttribute('aria-valuenow'),'440');
 input(c,'向 AI 提问','解释当前课程');click(c,'发送');await tick();
 assert.equal(c.calls.length,1);assert.ok(c.calls[0].m[1].content.includes('未选中文字'));
 assert.ok(!c.calls[0].m[1].content.includes('HIDDEN_REFERENCE_SECRET'));
 click(c,'关闭');c.CourseContent.context('K:GRAM-0001').teaching.stage='practice';c.App.rerender();
 assert.equal(c.document.getElementById('askAiBtn').hidden,true);
});
await check('chemistry colloid explanations allow selection after inline reference records commit',async()=>{
 const c=setup(),ui=c.Store.get().ui;c.Subjects.select('chemistry');
 ui.studySubject='chemistry';ui.subjectLessons={chemistry:'CHEM-BASE-0002'};c.currentPage='subjectStudy';
 c.SubjectLearning.get('chemistry').context('CHEM-BASE-0002').teaching.stage='concepts';
 c.App.rerender();await tick();
 const root=c.document.querySelector('.science-reading');assert.ok(root);
 // This DOM mock does not reflect the details.open property into its attribute.
 for(const panel of root.querySelectorAll('details'))if(panel.open)panel.setAttribute('open','');
 const p=root.querySelector('.course-reference-inline.course-reference-ready p');assert.ok(p);
 const chosen=selection(c,p,p.textContent);assert.ok(c.StudyAssist.capture(chosen));
 assert.ok(c.StudyAssist.visibleText(root).includes(p.textContent));
 c.getSelection=()=>chosen;p.dispatchEvent(new c.Event('mouseup',{bubbles:true}));
 assert.equal(c.document.querySelector('.study-selection-menu').hidden,false);
 assert.ok(c.document.querySelector('.study-selection-menu').textContent.includes('问 AI'));
 const panel=p.closest('details');panel.removeAttribute('open');assert.equal(c.StudyAssist.capture(chosen),null);
 panel.setAttribute('open','');panel.classList.remove('course-reference-ready');assert.equal(c.StudyAssist.capture(chosen),null);
 panel.classList.add('course-reference-ready');p.parentElement.hidden=true;assert.equal(c.StudyAssist.capture(chosen),null);
});
await check('reading materials have AskAI while material exercises remain excluded',async()=>{
 const c=setup();c.Store.get().ui.contentContext='M:CR-01';
 const context=c.CourseContent.context('M:CR-01');context.teaching={stage:'material',visited:{}};c.App.rerender();
 const root=c.document.querySelector('.teaching-sheet');assert.ok(root);
 assert.equal(c.document.getElementById('askAiBtn').hidden,false);
 const p=root.querySelector('p');assert.ok(p);
 assert.ok(c.StudyAssist.capture(selection(c,p,p.textContent.slice(0,100))));
 context.teaching.stage='practice';c.App.rerender();assert.equal(c.StudyAssist.identity(),'');assert.equal(c.document.getElementById('askAiBtn').hidden,true);
});
await check('visible English inline reference examples are quotable but pending or closed ones are excluded',async()=>{
 const c=setup(),root=c.document.querySelector('.teaching-sheet');
 const p=c.UI.h('p',{text:'Visible worked sentence explanation.'});
 const panel=c.UI.h('details.worked-reference.course-reference-inline.course-reference-ready',{open:''},[c.UI.h('summary',{text:'source reference'}),c.UI.h('div',[p])]);root.insertBefore(panel,root.firstChild);
 const range=selection(c,p,p.textContent);assert.ok(c.StudyAssist.capture(range));
 assert.ok(c.StudyAssist.visibleText(root).includes(p.textContent));
 panel.removeAttribute('open');assert.equal(c.StudyAssist.capture(range),null);
 panel.setAttribute('open','');panel.classList.remove('course-reference-ready');assert.equal(c.StudyAssist.capture(range),null);
});
await check('science stages and selected example identities cannot share a conversation key',async()=>{
 const c=setup(),ui=c.Store.get().ui;c.Subjects.select('chemistry');ui.studySubject='chemistry';ui.subjectLessons={chemistry:'CHEM-BASE-0002'};c.currentPage='subjectStudy';
 const teaching=c.SubjectLearning.get('chemistry').context('CHEM-BASE-0002').teaching;teaching.stage='concepts';
 const concepts=c.StudyAssist.identity();teaching.stage='examples';const first=c.StudyAssist.identity();assert.notEqual(concepts,first);
 teaching.exampleKey='guide:1';assert.notEqual(c.StudyAssist.identity(),first);
});
await check('direct explanation sends once without setting maxTokens limit',async()=>{
 const c=setup(),before=JSON.stringify(c.Store.get().question_attempts);
 c.AI.config=()=>({timeoutMs:60000,maxTokens:1024,temperature:.7});
 c.StudyAssist.open(snap(c),'ask');input(c,'向 AI 提问','请解释选中内容');click(c,'发送');await tick();
 assert.equal(c.calls.length,1);assert.equal(c.calls[0].o.maxTokens,null);assert.equal(c.calls[0].o.temperature,.7);
 assert.ok(c.document.querySelector('.study-chat-log').textContent.includes('先看主干'));
 assert.equal(JSON.stringify(c.Store.get().question_attempts),before);
});
await check('401 errors explain the required key update and preserve the unsent question across settings',async()=>{
 const c=setup();c.reply=()=>Promise.resolve({ok:false,error:{kind:'auth',http:401,message:'鉴权失败（HTTP 401）'}});
 c.StudyAssist.open(snap(c),'ask');input(c,'向 AI 提问','需要保留的问题');click(c,'发送');await tick();
 const message=c.document.querySelector('.study-assist-error').textContent;assert.match(message,/HTTP 401/);assert.match(message,/更换/);
 assert.equal((message.match(/鉴权失败/g)||[]).length,1);
 c.App.go=page=>{c.currentPage=page;c.StudyAssist.onPageRendered();};click(c,'打开 AI 设置');assert.equal(c.currentPage,'settings');
 c.renderLesson('GRAM-0001');c.document.getElementById('askAiBtn').dispatchEvent(new c.Event('click',{bubbles:true}));
 assert.equal(c.document.querySelector('[aria-label="向 AI 提问"]').value,'需要保留的问题');
 assert.equal(c.calls.length,1);
});
await check('waiting shows elapsed time and cancellation clears the timer and rejects late answers',async()=>{
 const c=setup(),d=deferred();let stopped=0;
 c.setInterval=fn=>{c.waitTick=fn;return 1;};c.clearInterval=()=>{stopped++;};c.reply=()=>d.promise;
 c.StudyAssist.open(snap(c),'ask');input(c,'向 AI 提问','待回答的问题');click(c,'发送');
 c.advance(21000);c.waitTick();assert.match(c.document.querySelector('.study-assist-status').textContent,/21 秒/);
 click(c,'取消等待');assert.equal(stopped,1);assert.equal(c.document.querySelector('[aria-label="向 AI 提问"]').value,'待回答的问题');
 d.resolve({ok:true,content:'LATE_NEVER_SHOW',meta:{}});await tick();
 assert.ok(!c.document.querySelector('.study-assist-panel').textContent.includes('LATE_NEVER_SHOW'));
});
await check('ordinary text only offers AskAI; complete formula adds direct local plot',async()=>{
 const c=setup(),root=c.document.querySelector('.teaching-sheet'),p=c.UI.h('p',{text:'ordinary English'});root.appendChild(p);
 c.getSelection=()=>selection(c,p,'ordinary English');p.dispatchEvent(new c.Event('mouseup',{bubbles:true}));
 let menu=c.document.querySelector('.study-selection-menu');assert.equal(menu.hidden,false);assert.equal(menu.textContent,'问 AI这里还没懂');
 p.textContent='y=x^2';c.getSelection=()=>selection(c,p,'y=x^2');p.dispatchEvent(new c.Event('mouseup',{bubbles:true}));assert.equal(menu.textContent,'问 AI绘图这里还没懂');
 click(c,'绘图');await tick();assert.equal(c.calls.length,0);assert.ok(c.created.some(x=>x.kind==='curve'));assert.equal(c.document.querySelector('.study-assist-panel').hidden,false);
});
await check('KaTeX full raw annotation is used, partial glyph selection never enables plot',async()=>{
 const c=setup(),root=c.document.querySelector('.teaching-sheet');
 const katex=c.UI.h('span.katex'),mathml=c.UI.h('span.katex-mathml'),annotation=c.UI.h('annotation',{encoding:'application/x-tex',text:'y=x^{2}'}),visual=c.UI.h('span.katex-html',{'aria-hidden':'true',text:'y=x2'});
 mathml.appendChild(annotation);katex.appendChild(mathml);katex.appendChild(visual);root.appendChild(katex);
 c.document.createRange=()=>({setStart(){},setEnd(){}});
 let result=c.StudyAssist.capture(selection(c,visual,'y=x2',true));assert.ok(result);assert.equal(result.text,'y=x^{2}');assert.ok(result.formula);
 result=c.StudyAssist.capture(selection(c,visual,'x2',false));assert.ok(result);assert.equal(result.formula,null);
});
await check('g and compact natural-log selections offer local plotting and preserve the positive domain',async()=>{
 const c=setup(),root=c.document.querySelector('.teaching-sheet'),p=c.UI.h('p',{text:'g=x−1−lnx'});root.appendChild(p);
 c.getSelection=()=>selection(c,p,p.textContent);p.dispatchEvent(new c.Event('mouseup',{bubbles:true}));
 assert.equal(c.document.querySelector('.study-selection-menu').textContent,'问 AI绘图这里还没懂');click(c,'绘图');await tick();
 assert.equal(c.document.querySelector('[aria-label="绘图公式"]').value,'g(x)=x-1-ln(x)');assert.equal(c.calls.length,0);
 assert.match(c.document.querySelector('.study-assist-status').textContent,/x>0/);
 assert.ok(c.created.some(x=>x.kind==='curve'));for(const item of c.created.filter(x=>x.kind==='curve'))assert.ok(item.args[0].every(x=>x>0));
});
await check('hidden references, source-question previews and practice stages cannot be captured',async()=>{
 const c=setup(),root=c.document.querySelector('.teaching-sheet');
 for(const cls of ['science-reused-example','worked-reference','course-question']){const p=c.UI.h('p.'+cls,{text:'hidden answer'});root.appendChild(p);assert.equal(c.StudyAssist.capture(selection(c,p,'hidden answer')),null);}
 const d=c.UI.h('details',[c.UI.h('summary',{text:'reference'}),c.UI.h('p',{text:'secret answer'})]);root.appendChild(d);assert.equal(c.StudyAssist.capture(selection(c,d.lastChild,'secret answer')),null);
 c.CourseContent.context('K:GRAM-0001').teaching.stage='practice';assert.equal(c.StudyAssist.identity(),'');
});
await check('visible context excludes hidden/reference/input data and is bounded',async()=>{
 const c=setup(),r=c.UI.h('div',[c.UI.h('p',{text:'visible'}),c.UI.h('p',{hidden:true,text:'HIDDEN_SECRET'}),c.UI.h('details',[c.UI.h('summary',{text:'ref'}),c.UI.h('p',{text:'ANSWER_SECRET'})]),c.UI.h('textarea',{text:'DRAFT_SECRET'}),c.UI.h('p',{text:'x'.repeat(2500)})]);c.document.body.appendChild(r);
 const text=c.StudyAssist.visibleText(r);assert.ok(text.startsWith('visible'));assert.ok(!/SECRET/.test(text));assert.ok(text.length<=1600);
});
await check('AskAI sends only on explicit send and never writes curriculum evidence',async()=>{
 const c=setup(),before=JSON.stringify({attempts:c.Store.get().question_attempts,mastery:c.Store.get().masteryEvidence,contexts:c.CourseContent.context('K:GRAM-0001').exposures});
 c.StudyAssist.open(snap(c),'ask');assert.equal(c.calls.length,0);input(c,'向 AI 提问','解释主干');click(c,'发送');await tick();
 assert.equal(c.calls.length,1);assert.equal(c.calls[0].m.at(-1).content,'解释主干');assert.ok(c.calls[0].m[0].content.includes('课程答疑助教'));
 assert.ok(!c.calls[0].m[0].content.includes('LessonContract'));assert.equal(c.calls[0].o.maxTokens,null);assert.equal(c.calls[0].o.temperature,0);assert.equal(c.calls[0].o.timeoutMs,180000);
 assert.equal(JSON.stringify({attempts:c.Store.get().question_attempts,mastery:c.Store.get().masteryEvidence,contexts:c.CourseContent.context('K:GRAM-0001').exposures}),before);
 assert.ok(c.document.querySelector('.study-chat-log').textContent.includes('先看主干'));assert.equal(c.document.querySelector('[aria-label="向 AI 提问"]').value,'');
});
await check('follow-ups reuse only bounded recent conversation and preserve draft edited in flight',async()=>{
 const c=setup();c.StudyAssist.open(snap(c),'ask');
 for(let i=0;i<7;i++){input(c,'向 AI 提问','question '+i);click(c,'发送');await tick();}
 assert.equal(c.calls.at(-1).m.length,11);assert.ok(!c.calls.at(-1).m.some(x=>x.content==='question 0'));
 const d=deferred();c.reply=()=>d.promise;input(c,'向 AI 提问','pending');click(c,'发送');input(c,'向 AI 提问','next draft');d.resolve({ok:true,content:'reply',meta:{}});await tick();assert.equal(c.document.querySelector('[aria-label="向 AI 提问"]').value,'next draft');
});
await check('cancel and retry preserve input, ignore late result and avoid duplicate requests',async()=>{
 const c=setup(),d=deferred();c.reply=()=>d.promise;c.StudyAssist.open(snap(c),'ask');input(c,'向 AI 提问','keep me');click(c,'发送');
 await tick();assert.equal(c.calls.length,1);click(c,'取消等待');assert.equal(c.calls[0].o.signal.aborted,true);d.resolve({ok:true,content:'STALE ANSWER',meta:{}});await tick();
 assert.ok(!c.document.querySelector('.study-chat-log').textContent.includes('STALE'));assert.equal(c.document.querySelector('[aria-label="向 AI 提问"]').value,'keep me');
 c.reply=()=>Promise.resolve({ok:true,content:'fresh answer',meta:{}});click(c,'重试发送');await tick();assert.equal(c.calls.length,2);assert.ok(c.document.querySelector('.study-chat-log').textContent.includes('fresh answer'));
});
await check('cancelling before request dispatch sends no provider request and keeps the draft',async()=>{
 const c=setup();c.StudyAssist.open(snap(c),'ask');input(c,'向 AI 提问','cancel before send');click(c,'发送');click(c,'取消等待');await tick();
 assert.equal(c.calls.length,0);assert.equal(c.document.querySelector('[aria-label="向 AI 提问"]').value,'cancel before send');
});
await check('close, navigation, rerender and new selection invalidate pending responses',async()=>{
 for(const action of ['close','navigate','rerender','selection']){
  const c=setup(),d=deferred();c.reply=()=>d.promise;c.StudyAssist.open(snap(c),'ask');input(c,'向 AI 提问','pending');click(c,'发送');await tick();
  if(action==='close')click(c,'关闭');if(action==='navigate')c.App.go('courses');if(action==='rerender')c.App.rerender();
  if(action==='selection')c.StudyAssist.open(snap(c,'different text'),'ask');
  d.resolve({ok:true,content:'NEVER_SHOW',meta:{}});await tick();assert.ok(!c.document.querySelector('.study-assist-panel').textContent.includes('NEVER_SHOW'));assert.equal(c.calls[0].o.signal.aborted,true);
 }
});
await check('clear/new dialogue drops prior turns; unavailable service preserves prompt',async()=>{
 const c=setup();c.StudyAssist.open(snap(c),'ask');input(c,'向 AI 提问','first');click(c,'发送');await tick();click(c,'清空 / 新对话');assert.equal(c.document.querySelector('.study-chat-log').textContent,'');
 c.AI.available=()=>false;input(c,'向 AI 提问','unsent');click(c,'发送');assert.equal(c.calls.length,1);assert.equal(c.document.querySelector('[aria-label="向 AI 提问"]').value,'unsent');
});
await check('untrusted model output is literal text, empty and failed responses are retryable',async()=>{
 const c=setup();c.reply=()=>Promise.resolve({ok:true,content:'<img src=x onerror=alert(1)><script>danger</script>',meta:{}});c.StudyAssist.open(snap(c),'ask');input(c,'向 AI 提问','safe');click(c,'发送');await tick();assert.equal(c.document.querySelector('.study-chat-log').querySelector('img,script'),null);
 for(const response of [{ok:false,error:{message:'offline'}},{ok:true,content:'',meta:{}}]){c.reply=()=>Promise.resolve(response);input(c,'向 AI 提问','retry me');click(c,'发送');await tick();assert.equal(c.document.querySelector('[aria-label="向 AI 提问"]').value,'retry me');assert.ok(c.document.querySelector('.study-assist-error'));click(c,'清空 / 新对话');}
});
await check('an empty length-truncated answer reports model self-limit without forcing a retry or settings redirect',async()=>{
 const c=setup();c.AI.config=()=>({timeoutMs:60000,maxTokens:8000,temperature:.3});
 c.reply=()=>Promise.resolve({ok:false,error:{kind:'truncated',message:'模型耗尽输出预算，未返回可读内容。'}});
 c.StudyAssist.open(snap(c),'ask');input(c,'向 AI 提问','讲清楚');click(c,'发送');await tick();
 assert.equal(c.calls.length,1);assert.equal(c.calls[0].o.maxTokens,null);
 const message=c.document.querySelector('.study-assist-error').textContent;
 assert.ok(message.includes('自身长度上限'));
 assert.ok(![...c.document.querySelectorAll('button')].some(b=>b.textContent==='打开 AI 设置'));
});
await check('structured AI proposals require confirmation and reject unsafe expressions',async()=>{
 const c=setup();assert.equal(c.StudyAssist.proposal('[PLOT]{"formula":"y=eval(x)","display_window":[-1,1]}[/PLOT]'),null);
 c.reply=()=>Promise.resolve({ok:true,content:'[PLOT]{"formula":"y=x^2","display_window":[-3,3],"parameters":{},"note":"先核对"}[/PLOT]\ng=x-1-lnx',meta:{}});
 c.StudyAssist.open(snap(c),'ask');input(c,'向 AI 提问','想看曲线');click(c,'发送');await tick();assert.equal(c.created.length,0);assert.equal(c.document.querySelectorAll('.study-plot-proposal').length,1);click(c,'确认这条公式并绘图');await tick();assert.ok(c.created.length>0);assert.equal(c.calls.length,1);
});
await check('ordinary AI formula replies offer explicit confirmation without requiring a structured tool tag',async()=>{
 const c=setup(),before=JSON.stringify({attempts:c.Store.get().question_attempts,mastery:c.Store.get().masteryEvidence});
 c.reply=()=>Promise.resolve({ok:true,content:'g=x-1-lnx',meta:{}});c.StudyAssist.open(snap(c),'ask');input(c,'向 AI 提问','画这个函数');click(c,'发送');await tick();
 assert.equal(c.created.length,0);assert.equal(c.document.querySelectorAll('.study-plot-proposal').length,1);
 assert.ok(c.document.querySelector('.study-plot-proposal').textContent.includes('g(x)=x-1-ln(x)'));
 click(c,'确认这条公式并绘图');await tick();assert.ok(c.created.some(x=>x.kind==='curve'));assert.equal(c.calls.length,1);
 assert.equal(JSON.stringify({attempts:c.Store.get().question_attempts,mastery:c.Store.get().masteryEvidence}),before);
});
await check('reply formula proposals deduplicate, stay bounded, reject unsafe text and expire on navigation',async()=>{
 const c=setup();c.reply=()=>Promise.resolve({ok:true,content:'g=x-1-lnx\ng(x)=x-1-ln(x)\nh(x)=x^2\ny=2*x\nf(x)=x+1\ng=window.alert(x)\nx+y=1\nlogx',meta:{}});
 c.StudyAssist.open(snap(c),'ask');input(c,'向 AI 提问','多条公式');click(c,'发送');await tick();
 assert.equal(c.document.querySelectorAll('.study-plot-proposal').length,3);assert.equal(c.created.length,0);
 const old=c.document.querySelector('.study-plot-proposal button');c.currentPage='today';c.StudyAssist.onPageRendered();old.dispatchEvent(new c.Event('click',{bubbles:true}));await tick();assert.equal(c.created.length,0);
});
await check('plot edits, slider, zoom, reset and close use numeric arrays and free boards',async()=>{
 const c=setup();c.StudyAssist.open(snap(c,'y=a*x^2+b'),'plot');await tick();assert.ok(c.created.length>0);
 const slider=input(c,'滑动参数 a','2');await tick();assert.ok(c.freed>=1);click(c,'放大');assert.equal(c.zoom,'in');click(c,'缩小');assert.equal(c.zoom,'out');click(c,'重置视图');await tick();
 input(c,'绘图公式','a_n=1/n');input(c,'横轴起点','1');input(c,'横轴终点','5');click(c,'更新绘图');await tick();assert.equal(c.created.filter(x=>x.kind==='point').length,5);
 for(const object of c.created){assert.ok(object.kind==='point'||object.kind==='curve');assert.ok(object.args.flat().every(Number.isFinite));}
 const n=c.freed;click(c,'关闭');assert.equal(c.freed,n+1);assert.equal(c.calls.length,0);
});
await check('removable exclusions draw fixed hollow circles, explain the excluded point and disappear on formula changes',async()=>{
 const c=setup(),before=JSON.stringify({attempts:c.Store.get().question_attempts,mastery:c.Store.get().masteryEvidence});
 c.StudyAssist.open(snap(c,'f(x)=(x^2-1)/(x-1)'),'plot');await tick();
 const hole=c.created.find(x=>x.kind==='point'&&x.opts.id==='study-plot-board-hole-0');assert.ok(hole);
 assert.deepEqual(Array.from(hole.args),[1,2]);assert.equal(hole.opts.face,'o');assert.equal(hole.opts.fillColor,'#fff');assert.equal(hole.opts.fillOpacity,1);assert.equal(hole.opts.fixed,true);
 assert.match(c.document.querySelector('.study-assist-status').textContent,/（1，2）/);assert.match(c.document.querySelector('.study-assist-status').textContent,/圆心不是函数取值/);
 const freed=c.freed;c.created=[];input(c,'绘图公式','y=x+1');click(c,'更新绘图');await tick();
 assert.ok(c.freed>freed);assert.ok(!c.created.some(x=>x.kind==='point'));assert.ok(!c.document.querySelector('.study-assist-status').textContent.includes('空心圆'));
 assert.equal(c.calls.length,0);assert.equal(JSON.stringify({attempts:c.Store.get().question_attempts,mastery:c.Store.get().masteryEvidence}),before);
});
await check('plot parse errors remove stale curves and remain recoverable',async()=>{
 const c=setup();c.StudyAssist.open(snap(c,'y=1/x'),'plot');await tick();input(c,'绘图公式','y=window.alert(1)');click(c,'更新绘图');assert.ok(c.document.querySelector('.study-assist-error'));assert.ok(c.freed>0);
 input(c,'绘图公式','y=sqrt(x)');click(c,'更新绘图');await tick();assert.ok(c.document.querySelector('.study-assist-status').textContent.includes('已本地绘制'));
});

await check('bare expressions and safe equations offer direct plotting while unsupported equations offer editing',async()=>{
 const c=setup(),root=c.document.querySelector('.teaching-sheet'),p=c.UI.h('p');root.appendChild(p);
 for(const value of ['x²+1','2x+3','x+2y=4','x²+y²=1']){p.textContent=value;c.getSelection=()=>selection(c,p,value);p.dispatchEvent(new c.Event('mouseup',{bubbles:true}));assert.equal(c.document.querySelector('.study-selection-menu').textContent,'问 AI绘图这里还没懂',value);}
 p.textContent='sin(y)=x';c.getSelection=()=>selection(c,p,p.textContent);p.dispatchEvent(new c.Event('mouseup',{bubbles:true}));assert.equal(c.document.querySelector('.study-selection-menu').textContent,'问 AI编辑绘图这里还没懂');
 click(c,'编辑绘图');await tick();assert.equal(c.created.length,0);assert.match(c.document.querySelector('.study-assist-error').textContent,/暂不能安全转换/);
 input(c,'绘图公式','x^2+y^2=1');click(c,'更新绘图');await tick();assert.equal(c.created.filter(v=>v.kind==='curve').length,2);assert.match(c.document.querySelector('.study-assist-status').textContent,/两条实数分支/);assert.equal(c.document.querySelector('.study-assist-error'),null);assert.equal(c.calls.length,0);
});
await check('real KaTeX markup plus controlled ranges handle doubled text, partial powers and surrounding prose',async()=>{
 const c=setup(),r=require('./selection-controlled-range.cjs').installRanges(c.document),katex=require('../../assets/vendor/katex/katex.min.js'),root=c.document.querySelector('.teaching-sheet');
 function formula(source){const p=c.UI.h('p');p.innerHTML=katex.renderToString(source);root.appendChild(p);return p;}
 const p=formula('y=x^2+1'),math=p.querySelector('.katex'),visual=p.querySelector('.katex-html');
 const full=c.StudyAssist.capture(r.all(p));assert.ok(full.formula);assert.equal(full.text,'y=x^2+1');assert.equal(full.quoteText,'\\(y=x^2+1\\)');
 const visibleOnly=c.StudyAssist.capture(r.all(visual));assert.equal(visibleOnly.quoteText,'\\(y=x^2+1\\)');
 const rhs=c.StudyAssist.capture(r.select(visual,2,visual.textContent.length));assert.ok(rhs.formula);assert.equal(c.MathPlot.value(rhs.formula.ast,3,{}),10);assert.match(rhs.text,/\^/);
 const cut=c.StudyAssist.capture(r.select(visual,3,visual.textContent.length));assert.equal(cut.formula,null);assert.equal(cut.plotInput,'');assert.match(cut.plotIssue,/局部选区/);
 p.insertBefore(c.document.createTextNode('证明：'),p.firstChild);const prose=c.StudyAssist.capture(r.all(p));assert.equal(prose.formula,null);assert.equal(prose.plotInput,null);
 const bracket=formula('y=(x+1)^2'),bv=bracket.querySelector('.katex-html'),bp=c.StudyAssist.capture(r.select(bv,2,bv.textContent.length));assert.ok(bp.formula);assert.equal(c.MathPlot.value(bp.formula.ast,2,{}),9);
 const phantom=formula('y=\\phantom{x}x+1'),phv=phantom.querySelector('.katex-html'),ph=c.StudyAssist.capture(r.select(phv,2,phv.textContent.length));assert.equal(ph.formula,null);assert.equal(ph.plotInput,'');
 const plain=formula('y=x+1'),pv=plain.querySelector('.katex-html'),partial=c.StudyAssist.capture(r.select(pv,2,pv.textContent.length));assert.ok(partial.formula);assert.equal(partial.formula.formula,'y=x+1');
});
await check('complex partial KaTeX never guesses numerator order, roots or subscripts; full fractions still work',async()=>{
 const c=setup(),r=require('./selection-controlled-range.cjs').installRanges(c.document),katex=require('../../assets/vendor/katex/katex.min.js'),root=c.document.querySelector('.teaching-sheet');
 for(const f of ['y=\\frac{x+1}{x-1}','y=\\sqrt{x+1}']){
  const p=c.UI.h('p');p.innerHTML=katex.renderToString(f);root.appendChild(p);const visual=p.querySelector('.katex-html');
  assert.ok(c.StudyAssist.capture(r.all(p)).formula,f);
  const partial=c.StudyAssist.capture(r.select(visual,2,visual.textContent.length));assert.equal(partial.formula,null);assert.equal(partial.plotInput,'');
 }
 const standalone=c.UI.h('p');standalone.innerHTML=katex.renderToString('\\sqrt{x+1}');root.appendChild(standalone);const inner=standalone.querySelector('.sqrt .svg-align .mord');const innerOnly=c.StudyAssist.capture(r.all(inner));assert.equal(innerOnly.formula,null);assert.equal(innerOnly.plotInput,'');
 const p=c.UI.h('p');p.innerHTML=katex.renderToString('a_n=1/n');root.appendChild(p);assert.ok(c.StudyAssist.capture(r.all(p)).formula);
 const blocked=c.UI.h('div.worked-reference');blocked.innerHTML=katex.renderToString('y=x^2');root.appendChild(blocked);assert.equal(c.StudyAssist.capture(r.all(blocked)),null);
});
await check('new draws supersede stale loader errors and closing never resurrects a board',async()=>{
 const c=setup(),JXG=c.JXG;c.JXG=null;c.StudyAssist.open(snap(c,'y=x^2'),'plot');
 const pending=c.document.head.querySelector('script[src="assets/vendor/jsxgraph/jsxgraphcore.js"]');assert.ok(pending);
 input(c,'绘图公式','y=eval(x)');click(c,'更新绘图');const message=c.document.querySelector('.study-assist-error').textContent;pending.onerror();await tick();assert.equal(c.document.querySelector('.study-assist-error').textContent,message);
 input(c,'绘图公式','x^2+y^2=1');click(c,'更新绘图');const next=c.document.head.querySelector('script[src="assets/vendor/jsxgraph/jsxgraphcore.js"]');click(c,'关闭');c.JXG=JXG;next.onload();await tick();assert.equal(c.created.length,0);assert.equal(c.document.querySelector('.study-assist-panel').hidden,true);
});
await check('a new selection in the same course keeps the open panel until AskAI switches the quote',async()=>{
 const c=setup(),root=c.document.querySelector('.teaching-sheet'),p=c.UI.h('p',{text:'another sentence'});root.appendChild(p);
 c.StudyAssist.open(snap(c,'first text'),'ask');
 c.getSelection=()=>selection(c,p,'another sentence');p.dispatchEvent(new c.Event('mouseup',{bubbles:true}));
 assert.equal(c.document.querySelector('.study-assist-panel').hidden,false);
 const menu=c.document.querySelector('.study-selection-menu');assert.equal(menu.hidden,false);assert.ok(menu.textContent.includes('问 AI'));
 const ask=[...menu.querySelectorAll('button')].find(b=>b.textContent==='问 AI');ask.dispatchEvent(new c.Event('click',{bubbles:true}));
 assert.equal(c.document.querySelector('.study-assist-panel').hidden,false);
 assert.ok(c.document.querySelector('.study-assist-excerpt').textContent.includes('another sentence'));
});
console.log(`${count}/${count} controlled DOM groups passed; real browser range/layout unverified.`);
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
