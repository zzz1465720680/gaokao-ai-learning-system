/* Controlled DOM + image-decoder mocks. Not native-browser/provider verification. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {parseHTML}=require('linkedom');
const dom=parseHTML('<html><body><main id="view"><div class="science-reading"><p>VISIBLE x &gt; 0</p><p hidden>SECRET_ANSWER</p><div class="course-question">HIDDEN_ANSWER</div></div></main></body></html>').window;
const c={console,Promise,Math,JSON,Date,AbortController,document:dom.document,Event:dom.Event,setInterval:()=>1,clearInterval(){},addEventListener(){}};
c.window=c;c.UI={h(selector,attrs,children){if(Array.isArray(attrs)){children=attrs;attrs={};}attrs=attrs||{}; const parts=selector.split('.'),n=c.document.createElement(parts.shift());n.className=parts.join(' ');Object.entries(attrs).forEach(([k,v])=>{if(k==='text')n.textContent=v;else if(k==='onclick')n.addEventListener('click',v);else if(k==='hidden')n.hidden=v;else n.setAttribute(k,v);});(children||[]).forEach(x=>n.appendChild(x));return n;},clear(n){n.replaceChildren();}};
c.lesson='L1';c.App={current:()=> 'subjectStudy'};c.Store={get:()=>({ui:{subjectLessons:{math:c.lesson}}})};c.Subjects={active:()=> 'math'};c.SubjectLearning={get:()=>({context:()=>({round:1,teaching:{stage:'concepts'}})})};c.MathPlot={candidate:()=>null};
c.requests=[];c.status={configured:true,model:'deepseek-flash',capabilities:{image_input:true}};c.AI={state:()=>({status:c.status}),available:()=>true,config:()=>({maxTokens:1000}),explainError:e=>e.message,generate:(messages,opts)=>new Promise(resolve=>c.requests.push({messages,opts,resolve}))};
c.FileReader=class{readAsDataURL(file){this.result=file.data;this.onload();}};c.Image=class{constructor(){this.width=1;this.height=1;}set src(v){this.onload();}};
vm.createContext(c);vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../../js/ui/study-assist.js'),'utf8'),c);
const q=s=>c.document.querySelector(s), tick=()=>new Promise(r=>setImmediate(r));
function click(label){const b=[...c.document.querySelectorAll('button')].find(n=>n.textContent===label);assert(b,label);b.dispatchEvent(new c.Event('click'));}
function open(){const root=q('.science-reading');c.StudyAssist.open({key:c.StudyAssist.identity(),node:root,text:'',adjacent:c.StudyAssist.visibleText(root),course:'测试课程'},'ask');}
function input(value){const el=q('textarea');el.value=value;el.dispatchEvent(new c.Event('input'));}
function send(){click(q('.study-assist-error')?'重试发送':'发送');return tick();}
async function answer(content='回答'){c.requests.at(-1).resolve({ok:true,content});await tick();}
function attach(file={name:'question.png',type:'image/png',size:32,data:'data:image/png;base64,iVBORw0KGgo='}){const el=q('input[type=file]');el.files=[file];el.dispatchEvent(new c.Event('change'));}
(async()=>{
 open();attach();assert(q('img'));assert.equal(c.requests.length,0);input('解释图里这一步');await send();
 const first=c.requests[0].messages;assert.equal(first.at(-1).content[1].type,'image_url');assert(!JSON.stringify(first).includes('SECRET_ANSWER'));assert(!JSON.stringify(first).includes('HIDDEN_ANSWER'));assert(first[0].content.includes('不是语文训练评分教练'));
 click('取消等待');await answer('STALE');assert(!q('.study-chat-log').textContent.includes('STALE'));assert(q('img'));assert.equal(q('textarea').value,'解释图里这一步');await send();await answer();assert(!q('img'));
 input('追问图片');await send();assert(c.requests.at(-1).messages.some(m=>typeof m.content==='string'&&m.content.includes('此前附图本轮未重传')));await answer();
 for(let i=0;i<5;i++){input('追问'+i);await send();await answer('回答'+i);}const last=c.requests.at(-1).messages;assert.equal(last.length,11);assert(last.every(m=>typeof m.content==='string'));
 attach({name:'bad.svg',type:'image/svg+xml',size:10});assert(q('.study-assist-error').textContent.includes('2 MiB'));attach({name:'large.png',type:'image/png',size:2*1024*1024+1});assert(q('.study-assist-error').textContent.includes('2 MiB'));
 c.status.capabilities={image_input:false,image_reason:'提供者未核验'};open();assert(q('input[type=file]').disabled);input('仅文字');await send();c.requests.at(-1).resolve({ok:false,error:{kind:'provider',message:'mock failure'}});await tick();assert.equal(q('textarea').value,'仅文字');await send();c.lesson='L2';c.StudyAssist.onPageRendered();await answer('WRONG_COURSE');assert(q('.study-assist-panel').hidden);open();assert.equal(c.document.querySelectorAll('.study-chat-turn').length,0);
 input('新请求');await send();click('清空 / 新对话');await answer('STALE_CLEAR');assert.equal(c.document.querySelectorAll('.study-chat-turn').length,0);
 c.AI.generate=()=>{throw Error('sync failure');};input('同步异常');await send();assert(q('.study-assist-error').textContent.includes('sync failure'));
 c.status.capabilities.image_input=true;open();attach();assert(q('img'));c.StudyAssist.close();assert(!q('img'));assert.equal(q('.study-assist-body').textContent,'');
 // Removing a preview discards it; a capability downgrade blocks any pending image.
 c.AI.generate=(messages,opts)=>new Promise(resolve=>c.requests.push({messages,opts,resolve}));open();attach();click('移除图片');assert(!q('img'));
 attach();c.status.capabilities.image_input=false;const count=c.requests.length;input('带图问题');await send();assert.equal(c.requests.length,count);assert(q('.study-assist-error').textContent.includes('未核验'));assert(q('img'));c.status.capabilities.image_input=true;
 // Oversized decoded images and decoding errors are rejected locally.
 c.Image=class{constructor(){this.width=8193;this.height=1;}set src(v){this.onload();}};open();attach();assert(!q('img'));assert(q('.study-assist-error').textContent.includes('尺寸过大'));
 c.Image=class{set src(v){this.onerror();}};attach();assert(!q('img'));assert(q('.study-assist-error').textContent.includes('解码失败'));
 c.Image=class{constructor(){this.width=1;this.height=1;}set src(v){this.onload();}};
 // File reader callbacks cannot resurrect an image after close/new dialogue.
 let reader;c.status.capabilities.image_input=true;c.FileReader=class{readAsDataURL(){reader=this;}};open();attach();click('清空 / 新对话');reader.result='data:image/png;base64,iVBORw0KGgo=';reader.onload();assert(!q('img'));
 console.log('PASS: controlled DOM selected-only image, hidden-context, cancel/retry, four-round, no image history, invalid files, unknown provider, navigation, clear, sync error, stale file-read.');
})().catch(e=>{console.error(e);process.exitCode=1;});
