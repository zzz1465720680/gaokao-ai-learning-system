const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../js/core/chinese-training.js','utf8');
function boot(mem={},AI){let fail=false;const c={localStorage:{getItem:k=>mem[k]||null,setItem:(k,v)=>{if(fail)throw Error('quota');mem[k]=v;}},AI,Date,Math};if(c.AI)c.ChineseConnector={generate:c.AI.generate};vm.createContext(c);vm.runInContext(source,c);return {r:c.ChineseTraining,mem,fail:x=>fail=x};}
(async()=>{
 let a=boot(),r=a.r,id=r.start('reading-shade-v1');assert.equal(r.samples.length,2);const material=r.current().snapshot.material;r.samples[0].material='changed';assert.equal(r.current().snapshot.material,material);
 r.draft(id,'长椅安排不适应居民的遮阴需要，因此先试移少量座位并观察。');r.submit(id);assert.equal(r.current().versions[0].support,'independent');
 await assert.rejects(r.request(id,'mock','example'),/先自行重写/);await r.request(id,'mock');assert.equal(r.current().feedback.length,1);await r.request(id,'mock');assert.equal(r.current().feedback.length,1);
 r.markUnhelpful(id,1,'提示太笼统');assert.equal(r.current().feedback[0].userReview.reason,'提示太笼统');
 r.draft(id,'居民需要遮阴，管理者先试移两张，保留广场座位并观察使用。');r.submit(id);assert.equal(r.current().versions[1].support,'hint');await r.request(id,'mock','example');
 r.draft(id,'考虑遮阴需要，先将少量长椅移到树下并观察，同时保留广场座位。');r.submit(id);assert.equal(r.current().versions[2].support,'example');
 const restored=boot(a.mem).r;assert.equal(restored.current().versions.length,3);assert.equal(restored.current().feedback[0].userReview.reason,'提示太笼统');assert.equal(restored.current().snapshot.material,material);
 a.fail(true);assert.throws(()=>r.draft(id,'不可保存'),/quota/);assert.notEqual(r.state().sessions.find(x=>x.id===id).draft,'不可保存');assert.equal(r.current().draft,'不可保存');assert.equal(r.current().unsavedDraft,true);a.fail(false);r.draft(id,r.current().draft);
 assert.throws(()=>r.validate({schemaVersion:1,strength:'好',issues:[{issue_id:'new',status:'open',quote:'不是用户原话',evidence:'不是证据',problem:'问题',hint:'提示'}],nextStep:'重写'},r.current()),/原文定位/);
 let resolve,calls=0,b=boot({}, {isAIReady:()=>true,generate:()=>{calls++;return new Promise(x=>resolve=x);}}),j=b.r.start('expression-proposal-v1');b.r.draft(j,'建议降低音量，因为有人休息。');b.r.submit(j);let req=b.r.request(j,'ai');await assert.rejects(b.r.request(j,'ai'),/勿重复/);assert.throws(()=>b.r.submit(j),/稍候/);assert.equal(calls,1);
 let reloaded=boot(b.mem);assert.equal(reloaded.r.current().request.status,'pending');assert.equal(reloaded.r.current().versions[0].text,'建议降低音量，因为有人休息。');resolve({ok:false,error:{message:'timeout'}});await assert.rejects(req,/timeout/);assert.equal(b.r.current().request.status,'error');b.r.allowNewRequest(j);await b.r.request(j,'mock');assert.equal(b.r.current().versions.length,1);
 const malformed=boot({[r.KEY]:'broken'});assert.ok(malformed.r.error());assert.throws(()=>malformed.r.start('reading-shade-v1'),/停止写入/);
 const validRaw=JSON.parse(a.mem[r.KEY]);for(const [field,value] of [['issueLedger',{bad:true}],['calls','bad'],['request',{status:'pending'}],['exposures',[null]]]){const bad=JSON.parse(JSON.stringify(validRaw));bad.sessions[0][field]=value;const raw=JSON.stringify(bad),mem={[r.KEY]:raw},broken=boot(mem);assert.ok(broken.r.error());assert.throws(()=>broken.r.start('reading-shade-v1'),/停止写入/);assert.equal(mem[r.KEY],raw);}
 for(const value of ['bad',{bad:true},[null]]){const bad=JSON.parse(JSON.stringify(validRaw));bad.sessions[0].feedback[0].content.issue_updates=value;const raw=JSON.stringify(bad),mem={[r.KEY]:raw},broken=boot(mem);assert.ok(broken.r.error());assert.throws(()=>broken.r.start('reading-shade-v1'),/停止写入/);assert.equal(mem[r.KEY],raw);}
 const own=r.start('expression-proposal-v1','我的讨论背景');r.draft(own,'观点A');r.submit(own);r.draft(own,'观点B');r.submit(own);await assert.rejects(r.request(own,'mock','example'),/没有预制/);
 console.log('PASS 2 modes; frozen material; first/rewrite/example support; refresh; failure/retry; duplicate request; strict citations; corrupt-storage protection; unhelpful reason; no science store dependency.');
})().catch(e=>{console.error(e);process.exit(1);});
