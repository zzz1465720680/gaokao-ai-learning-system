/* Controlled DOM around actual application scripts; StorageDB intentionally omitted. */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {parseHTML}=require('linkedom');
const root=path.resolve(__dirname,'../..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
function runtime(options={}){
 const dom=parseHTML(html).window,mem=options.mem||{};
 let now=Date.parse('2026-10-01T12:00:00Z'),failWrites=false;
 const c={console,Math,JSON,Map,Set,Promise,AbortController,URL,document:dom.document,Event:dom.Event,
 Date:class extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}},
 navigator:{},location:{protocol:'http:',hostname:'127.0.0.1',hash:''},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},scrollTo(){},
 localStorage:{getItem:k=>mem[k]||null,setItem:(k,v)=>{if(failWrites)throw new Error('Simulated quota failure');mem[k]=v;},removeItem:k=>delete mem[k]}};
 c.window=c;vm.createContext(c);
 for(const file of [...html.matchAll(/<script src="([^"?]+)/g)].map(x=>x[1]).filter(x=>!x.includes('storage_db')&&!x.includes('assets/vendor')&&!x.endsWith('app.js')))vm.runInContext(options.scriptTransform ? options.scriptTransform(file,fs.readFileSync(path.join(root,file),'utf8')) : fs.readFileSync(path.join(root,file),'utf8'),c,{filename:file});
 c.currentPage='courseStudy';c.App={current:()=>c.currentPage,applyTheme(){},go:page=>{c.currentPage=page;c.App.rerender();},rerender:()=>{const view=c.document.getElementById('view');c.UI.clear(view);c.UI.append(view,c.Pages[c.currentPage].render());}};
 c.mem=mem;c.failWrites=value=>failWrites=value;c.advance=ms=>now+=ms;
 c.renderLesson=kid=>{c.Store.get().ui.contentContext='K:'+kid;c.currentPage='courseStudy';c.App.rerender();};
 return c;
}
function click(c,label){const button=[...c.document.querySelectorAll('button')].find(x=>x.textContent===label);if(!button)throw new Error('Missing button: '+label);button.dispatchEvent(new c.Event('click'));return button;}
function open(c,panel){panel.open=true;panel.dispatchEvent(new c.Event('toggle'));}
function body(panel){return [...panel.children].find(x=>x.tagName!=='SUMMARY');}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
module.exports={runtime,click,open,body,tick,deferred,root,clone:x=>JSON.parse(JSON.stringify(x))};
