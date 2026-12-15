'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root=__dirname+'/../',copy=x=>JSON.parse(JSON.stringify(x));
let response;const mem={},c={Date,Math,AbortController,localStorage:{getItem:k=>mem[k]||null,setItem:(k,v)=>mem[k]=v},AI:{isAIReady:()=>true},ChineseConnector:{generate:async()=>({ok:true,content:JSON.stringify(response),meta:{model:'offline-fixture',usage:{total_tokens:7}}})}};
vm.createContext(c);vm.runInContext(fs.readFileSync(root+'js/core/chinese-training.js','utf8'),c);
const r=c.ChineseTraining,empty={schemaVersion:1,strength:'',issues:[],issue_updates:[],nextStep:'可保留'};
const id=r.start('reading-shade-v1');r.draft(id,'夏日居民需要遮阴，先试移两张长椅，保留广场座位，之后再观察效果。');r.submit(id);
const s=r.current(),quote='先试移两张长椅',evidence='而是先试移两张，观察不同时间的使用情况。',claim='要求把未来观察补写成没有成效';
const issue={issue_id:'old-1',claim,status:'open',quote,evidence,problem:claim,hint:'核对'};
const ledger=status=>({...copy(s),issueLedger:[{id:'old-1',claim,status,history:[{version:1,status,quote,evidence,problem:claim}]}]});
const bad=[];
for(const status of ['resolved','withdrawn']){
 for(const target of ['old-1','new']){
  const f={...copy(empty),issues:[{...issue,issue_id:target}]};
  bad.push({label:status+' active '+target,s:ledger(status),f});
 }
 for(const update of ['open','resolved','withdrawn'])bad.push({label:status+' update '+update,s:ledger(status),f:{...copy(empty),issue_updates:[{issue_id:'old-1',claim,status:update,quote,evidence,reason:'重新评旧项'}]}});
}
bad.push({label:'open through update',s:ledger('open'),f:{...copy(empty),issue_updates:[{issue_id:'old-1',claim,status:'open',quote,evidence,reason:'继续改'}]}});
let rejected=0;for(const t of bad){try{r.validate(copy(t.f),t.s);}catch(e){rejected++;}}
if(process.argv.includes('--probe')){console.log(JSON.stringify({cases:bad.length,rejected,accepted:bad.length-rejected}));process.exit(0);}
assert.equal(rejected,bad.length,'closed identities and non-closing updates must be rejected');
for(const status of ['resolved','withdrawn','disputed'])assert.deepEqual(JSON.parse(JSON.stringify(r.validate(copy(empty),ledger(status)))),empty,'zero issues can leave protected items alone');
assert.throws(()=>r.validate({...copy(empty),issues:[{...issue,issue_id:'new'}]},ledger('disputed')),/争议/);
assert.equal(r.validate({...copy(empty),issues:[{...issue,claim:'当前错误地断言已经见效',issue_id:'new'}]},ledger('withdrawn')).issues.length,1,'a distinct evidenced current claim is not suppressed');
assert.equal(r.validate({...copy(empty),issues:[issue]},ledger('open')).issues.length,1,'an actual open issue can continue');
assert.equal(r.validate({...copy(empty),issue_updates:[{issue_id:'old-1',claim,status:'resolved',quote,evidence,reason:'已经补全范围'}]},ledger('open')).issue_updates[0].status,'resolved');
// Full request rejection preserves prior feedback/versions/ledger, while retaining billed usage.
(async()=>{
 const data=JSON.parse(mem[r.KEY]);data.sessions[0].issueLedger=ledger('withdrawn').issueLedger;mem[r.KEY]=JSON.stringify(data);
 const b={...c};vm.createContext(b);vm.runInContext(fs.readFileSync(root+'js/core/chinese-training.js','utf8'),b);const t=b.ChineseTraining,before=t.current();
 response={...copy(empty),issues:[issue]};await assert.rejects(t.request(id,'ai'),/关闭/);
 const after=t.current();for(const field of ['feedback','versions','issueLedger'])assert.equal(JSON.stringify(after[field]),JSON.stringify(before[field]));
 assert.equal(after.calls.at(-1).usage.total_tokens,7);
 console.log('PASS 11 resurrection/update bypasses rejected; zero issue acceptance; open continuation; distinct new claim; failure atomicity and usage. Offline only.');
})().catch(e=>{console.error(e);process.exit(1);});
