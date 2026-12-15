/* Fixed-loader assembly/failure checks. VM, not real-browser acceptance. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const { createDocument } = require('./dom-mock.cjs');
const root=path.resolve(__dirname,'../..'),raw=p=>fs.readFileSync(path.join(root,p),'utf8');
const paths=[...raw('index.html').matchAll(/<script src="([^"?]+)/g)].map(x=>x[1]);
const start=paths.indexOf('js/data/scienceGuideSeed.js'),end=paths.indexOf('js/core/science-guide-modules-finish.js');
assert(end>start);assert(paths.indexOf('js/ui/pages-physics.js')>end);
const scripts=paths.slice(start,end+1),modulePaths=scripts.filter(p=>p.startsWith('js/data/science-modules/') && !p.includes('/legacy-science-'));
const payload=text=>JSON.parse(text.slice(text.indexOf('register(')+9,-3));
const encode=p=>'window.ScienceGuideModules.register('+JSON.stringify(p)+');';
function load(change=()=>{}){
 const c={console,Math,JSON};c.window=c;c.document=createDocument();vm.createContext(c);
 let files=scripts.map(p=>({path:p,code:raw(p)}));change(files);let errors=[];
 for(const f of files){try{vm.runInContext(f.code,c,{filename:f.path});}catch(e){errors.push(e.message);}}
 return {c,errors};
}
let result=load();assert.deepEqual(result.errors,[]);assert.equal(result.c.SCIENCE_GUIDE_MODULE_STATUS.state,'ready');
// Compare to the archived baseline plus the byte-identical accepted increments.
const old={console,Math,JSON};old.window=old;vm.createContext(old);vm.runInContext(raw('js/data/scienceGuides.js'),old);
// Active legacy modules may contain later accepted supplements; the archive is historical.
const seed={window:{}};vm.createContext(seed);vm.runInContext(raw('js/data/scienceGuideSeed.js'),seed);
const expected=JSON.parse(JSON.stringify(seed.window.SCIENCE_GUIDES));
for(const p of scripts.filter(p=>p.includes('/legacy-science-'))){const text=raw(p),v=JSON.parse(text.slice(text.indexOf('registerBase(')+13).trim().replace(/\);$/,''));Object.assign(expected.guides,v.guides);}
for(const p of modulePaths){const v=payload(raw(p));Object.assign(expected.guides,v.guides);Object.assign(expected.meta,v.meta);expected.sources.push(...v.sources);expected.version=v.version;expected[v.extension]=v.extension_value;}
assert.equal(JSON.stringify(result.c.SCIENCE_GUIDES),JSON.stringify(expected));
for(const name of ['missing','duplicate','reordered']){
 const r=load(files=>{const i=files.findIndex(x=>x.path.includes('/legacy-science-'));if(name==='missing')files.splice(i,1);else if(name==='duplicate')files.splice(i,0,files[i]);else [files[i],files[i+1]]=[files[i+1],files[i]];});
 assert(r.errors.length,name);assert.equal(r.c.SCIENCE_GUIDE_MODULE_STATUS.state,'failed');assert.equal(Object.keys(r.c.SCIENCE_GUIDES.guides).length,0);
 assert.equal(r.c.SCIENCE_GUIDE_MODULE_STATUS.firstError.path,scripts.filter(p=>p.includes('/legacy-science-'))[name==='duplicate'?1:0]);
 assert.equal(r.c.SCIENCE_GUIDE_MODULE_STATUS.firstError.phase,'base');
 assert.equal(r.c.SCIENCE_GUIDE_MODULE_STATUS.error,r.c.SCIENCE_GUIDE_MODULE_STATUS.firstError.message);
}
const cases={
 missing:files=>files.splice(files.findIndex(x=>x.path===modulePaths[3]),1),
 reversed:files=>{const a=files.findIndex(x=>x.path===modulePaths[0]),b=files.findIndex(x=>x.path===modulePaths[1]);[files[a],files[b]]=[files[b],files[a]];},
 duplicate:files=>files.splice(files.findIndex(x=>x.path===modulePaths[1]),0,{path:'duplicate',code:raw(modulePaths[0])}),
 identity:files=>{const f=files.find(x=>x.path===modulePaths[0]),p=payload(f.code);p.id='unknown';f.code=encode(p);},
 tampered_guide:files=>{const f=files.find(x=>x.path===modulePaths[0]),p=payload(f.code);p.guides[p.knowledge_ids[0]].title='CHANGED';f.code=encode(p);},
 overwrite_old:files=>{const f=files.find(x=>x.path===modulePaths[0]),p=payload(f.code);p.guides['BIO-CELL-0012']=p.guides[p.knowledge_ids[0]];f.code=encode(p);},
 metadata_capability:files=>{const f=files.find(x=>x.path===modulePaths[0]),p=payload(f.code);p.meta.human_reviewed=true;f.code=encode(p);},
 baseline_identity:files=>{files[0].code+='\nwindow.SCIENCE_GUIDES.version+="-wrong";';}
};
for(const [name,change] of Object.entries(cases)){
 const r=load(change);assert(r.errors.length,name);assert.equal(r.c.SCIENCE_GUIDE_MODULE_STATUS.state,'failed',name);assert.equal(Object.keys(r.c.SCIENCE_GUIDES.guides).length,name==='baseline_identity'?0:680,name+' leaves complete baseline only');assert(!r.c.SCIENCE_GUIDES.guides['BIO-TECH-0003'],name+' exposes no partially assembled new lessons');
}
const missingLast=load(files=>files.splice(files.findIndex(x=>x.path===modulePaths.at(-1)),1));
assert.equal(missingLast.c.SCIENCE_GUIDE_MODULE_STATUS.firstError.path,modulePaths.at(-1));
assert.equal(missingLast.c.SCIENCE_GUIDE_MODULE_STATUS.firstError.phase,'finish');
console.log('PASS exact 719 object + 8 bounded loader failure cases; baseline stays 680 on failure');
