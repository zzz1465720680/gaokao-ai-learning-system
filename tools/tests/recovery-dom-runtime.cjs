/* 受控 DOM 用窗口事件和内存存档运行真实页面。桌面存储与应用启动由独立套件验证。 */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {parseHTML}=require('linkedom');
const root=path.resolve(__dirname,'../..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
// 按入口顺序模拟资源就绪后的页面。本组覆盖业务与界面，不使用网络。
// 使用完整的权威夹具替代按课传输；真实包与该夹具的逐课等值、路由过期、重试由 study-pack-delivery.cjs 验证。
const scripts = new Map();
const parts = rel => JSON.parse(fs.readFileSync(path.join(root,rel),'utf8').split(' = ')[1].trim().replace(/;$/, '')).modules.map(x=>x.path);
const scienceFixture = ['js/data/scienceGuideSeed.js','js/data/scienceBaseModuleManifest.js','js/data/scienceModuleManifest.js',
  'js/core/science-guide-modules.js',...parts('js/data/scienceBaseModuleManifest.js'),
  ...parts('js/data/scienceModuleManifest.js'),'js/core/science-guide-modules-finish.js'];
const files = Array.from(parseHTML(html).document.querySelectorAll('script[src],script[type="application/x-lazy-data"]'),
  node => (node.getAttribute('src') || node.getAttribute('data-url')).split('?')[0])
  .filter(file => file.startsWith('js/') && file !== 'js/core/storage_db.js' && file !== 'js/ui/app.js')
  .flatMap(file => {
    if (file === 'js/data/studyCatalog.js') return ['js/data/unifiedLessons.js'];
    if (file === 'js/core/study_packs.js') return [];
    if (file === 'js/ui/pages-dashboard.js') return [...scienceFixture,file];
    return [file];
  });
function prepareDOM(dom) {
  // linkedom 的单选下拉框只提供读取，补齐浏览器赋值行为。
  const proto = dom.HTMLSelectElement.prototype;
  const value = Object.getOwnPropertyDescriptor(proto, 'value');
  if (value && !value.set) Object.defineProperty(proto, 'value', {
    configurable: true, get: value.get,
    set(next) {
      const options = Array.from(this.options);
      const selected = options.find(option => option.value === String(next));
      for (const option of options) option.removeAttribute('selected');
      if (selected) selected.selected = true;
    }
  });
}
function runtime(options={}){
 const dom=parseHTML(html).window,mem=options.mem||{};
 prepareDOM(dom);
 let now=Date.parse('2026-10-01T12:00:00Z'),failWrites=false;
 const c={console,Math,JSON,Map,Set,Promise,AbortController,URL,document:dom.document,Event:dom.Event,
 CustomEvent:dom.CustomEvent,Element:dom.Element,HTMLElement:dom.HTMLElement,MutationObserver:dom.MutationObserver,
 addEventListener:dom.addEventListener.bind(dom),removeEventListener:dom.removeEventListener.bind(dom),dispatchEvent:dom.dispatchEvent.bind(dom),
 Date:class extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}},
 navigator:{},location:{protocol:'http:',hostname:'127.0.0.1',hash:''},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},scrollTo(){},
 localStorage:{getItem:k=>mem[k]||null,setItem:(k,v)=>{if(failWrites)throw new Error('Simulated quota failure');mem[k]=v;},removeItem:k=>delete mem[k]}};
 c.window=c;vm.createContext(c);
 for(const file of files){
   // 只有明确要求复现迁移前存档的用例才走旧课回退路径。默认使用当前完整课程。
   if (options.legacyCourses && file === 'js/data/unifiedLessons.js') continue;
   if (!scripts.has(file)) scripts.set(file,new vm.Script(fs.readFileSync(path.join(root,file),'utf8'),{filename:file}));
   scripts.get(file).runInContext(c);
 }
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
const legacyRuntime = options => runtime({ ...options, legacyCourses: true });
module.exports={runtime,legacyRuntime,click,open,body,tick,deferred,root,clone:x=>JSON.parse(JSON.stringify(x))};
