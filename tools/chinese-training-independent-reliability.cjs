const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(process.argv[2]||(__dirname+'/../js/core/chinese-training.js'),'utf8');
function boot(mem={},AI){let fail=false;const c={Date,Math,AbortController,AI,localStorage:{getItem:k=>mem[k]||null,setItem:(k,v)=>{if(fail)throw Error('quota');mem[k]=v}}};if(c.AI)c.ChineseConnector={generate:c.AI.generate};vm.createContext(c);vm.runInContext(source,c);return {r:c.ChineseTraining,fail:v=>fail=v};}
function seed(r){const id=r.start('expression-proposal-v1');r.draft(id,'我建议轻声交流，因为有人午休。');r.submit(id);return id;}
const good=()=>({ok:true,content:JSON.stringify({schemaVersion:1,strength:'理由明确',issues:[],nextStep:'保留本版'}),meta:{model:'fixture-model',usage:{total_tokens:33}}});
(async()=>{
 let resolve,calls=0;const mem={},a=boot(mem,{isAIReady:()=>true,generate:()=>{calls++;return new Promise(r=>resolve=r)}}),id=seed(a.r);
 let p=a.r.request(id,'ai');const refreshed=boot(mem);refreshed.r.draft(id,'刷新后修改');assert.throws(()=>refreshed.r.submit(id),/上次请求/);
 // Fresh separate scenario: controller cancellation must reject even when provider ignores abort and later returns success.
 const b=boot({}, {isAIReady:()=>true,generate:()=>new Promise(r=>resolve=r)}),bid=seed(b.r);p=b.r.request(bid,'ai');b.r.cancel(bid);resolve(good());await assert.rejects(p,/取消/);assert.equal(b.r.current().feedback.length,0);assert.equal(b.r.current().calls[0].status,'cancelled');assert.equal(b.r.current().calls[0].usage.total_tokens,33);
 const c=boot({}, {isAIReady:()=>true,generate:async()=>({...good(),meta:{model:'truncated-model',truncated:true,usage:{total_tokens:77}}})}),cid=seed(c.r);await assert.rejects(c.r.request(cid,'ai'),/截断/);assert.equal(c.r.current().calls[0].model,'truncated-model');assert.equal(c.r.current().calls[0].usage.total_tokens,77);
 let replay=0;const d=boot({}, {isAIReady:()=>true,generate:()=>{replay++;return new Promise(r=>resolve=r)}}),did=seed(d.r);p=d.r.request(did,'ai');d.fail(true);resolve(good());await assert.rejects(p,/尚未保存/);assert.equal(d.r.recovery().pendingResults.length,1);await assert.rejects(d.r.request(did,'ai'),/quota/);assert.equal(replay,1);d.fail(false);await d.r.request(did,'ai');await d.r.request(did,'ai');assert.equal(replay,1);assert.equal(d.r.current().feedback.length,1);assert.equal(d.r.current().calls.length,1);
 console.log('PASS independent refresh-pending block; ignored-abort late response rejected with usage; truncated usage retained; repeated persistence failure recovery and idempotent result save. All providers are controlled fixtures, not real-model acceptance.');
})().catch(e=>{console.error(e);process.exit(1)});
