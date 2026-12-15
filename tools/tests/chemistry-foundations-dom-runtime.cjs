/* Focused controlled DOM using unmodified production chemistry/course scripts.
 * Unrelated English datasets and old route pages are empty fixtures. No browser,
 * native IndexedDB, networking, pixel layout or broad English/other-subject QA.
 */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {parseHTML}=require('linkedom');
const root=path.resolve(__dirname,'../..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
function runtime(options={}){
 const dom=parseHTML(html).window,mem=options.mem||{};
 let now=Date.parse('2026-10-05T12:00:00Z'),failWrites=false;
 const c={console,Math,JSON,Map,Set,Promise,AbortController,URL,document:dom.document,Event:dom.Event,
 Date:class extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}},
 navigator:{},location:{protocol:'http:',hostname:'127.0.0.1',hash:''},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},scrollTo(){},
 localStorage:{getItem:k=>mem[k]||null,setItem:(k,v)=>{if(failWrites)throw new Error('Simulated quota failure');mem[k]=v;},removeItem:k=>delete mem[k]}};
 c.window=c;vm.createContext(c);
 vm.runInContext(`window.COURSE={system:{masterPlanVersion:'test'},studentProfile:{},modules:[],knowledgeMap:{},phases:[]};window.DAILY_PLANS={days:[]};window.KNOWLEDGE_BASE={entries:[],index:{}};window.QUESTION_BANK={questions:[],index:{},meta:{}};window.COURSE_CONTENT={lessons:[],questions:{},materials:{}};window.TEACHING_GUIDES={guides:{}};window.Pages={};for(const key of ['today','masterplan','records','settings','kb','lesson'])Pages[key]={render:()=>document.createElement('div'),openCard:()=>{}};`,c);
 const scripts=['js/core/store.js','js/core/engine.js','js/core/question_engine.js','js/core/lesson_contract.js','js/core/ai.js','js/core/course_content.js','js/data/chemistry.js','js/data/scienceGuides.js','js/core/subjects.js','js/core/learning_checks.js','js/ui/dom.js','js/ui/reference-panels.js','js/ui/pages-courses.js','js/ui/pages-library.js','js/ui/pages-physics.js','js/ui/teaching-diagrams.js','js/ui/pages-teaching.js','js/core/math_plot.js'];
 for(const file of scripts)vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),c,{filename:file});
 c.currentPage='subjectStudy';c.App={current:()=>c.currentPage,applyTheme(){},go:page=>{c.currentPage=page;c.App.rerender();},rerender:()=>{const view=c.document.getElementById('view');c.UI.clear(view);c.UI.append(view,c.Pages[c.currentPage].render());}};
 c.mem=mem;c.failWrites=value=>failWrites=value;c.advance=ms=>now+=ms;
 return c;
}
function click(c,label){const button=[...c.document.querySelectorAll('button')].find(x=>x.textContent===label);if(!button)throw new Error('Missing button: '+label);button.dispatchEvent(new c.Event('click'));return button;}
function open(c,panel){panel.open=true;panel.dispatchEvent(new c.Event('toggle'));}
function body(panel){return [...panel.children].find(x=>x.tagName!=='SUMMARY');}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
module.exports={runtime,click,open,body,tick,deferred,root,clone:x=>JSON.parse(JSON.stringify(x))};
