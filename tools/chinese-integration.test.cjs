'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const sources=[...html.matchAll(/<script src="([^"?]+)(?:\?[^\"]*)?"/g)].map(m=>m[1]);
const required=['js/core/chinese-connector.js','js/core/chinese-context.js','js/core/chinese-training.js','js/ui/pages-chinese-training.js'];
for(const p of required){assert.equal(sources.filter(x=>x===p).length,1,p);assert.ok(sources.indexOf(p)<sources.indexOf('js/ui/app.js'));new vm.Script(fs.readFileSync(path.join(root,p),'utf8'),{filename:p});}
assert.ok(sources.indexOf('js/ui/pages-courses.js')<sources.indexOf('js/ui/pages-chinese-training.js'));
const science=sources.filter(p=>p.includes('science-modules/')||p.includes('science-guide-modules')||p.endsWith('scienceModuleManifest.js'));
assert.equal(science.length,11,'manifest, register, eight modules, finish preserved');
const app=fs.readFileSync(path.join(root,'js/ui/app.js'),'utf8');assert.ok(app.includes("chineseTraining: 'courses'"));assert.ok(app.includes("current === 'chineseTraining'"));new vm.Script(app);
console.log('PASS Chinese scripts once and before app; additive course wrapper after courses; syntax; all 11 science module entries retained.');
