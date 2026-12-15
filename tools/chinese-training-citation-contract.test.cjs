/* Actual rejected W response regression. Offline captured/synthetic replies only. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root=__dirname+'/../',evidence=root+'docs/reviews/chinese-dispute-engineering-followup-20261007/';
const captured=JSON.parse(fs.readFileSync(evidence+'responses/call-01.json','utf8'));
const cases=JSON.parse(fs.readFileSync(evidence+'cases.json','utf8'));
const raw=JSON.parse(captured.api.choices[0].content),key='gaokao.chineseTraining.v1',copy=x=>JSON.parse(JSON.stringify(x));
function boot(memory,transport){
 const c={Date,Math,AbortController,AI:{isAIReady:()=>true},ChineseConnector:transport,
  localStorage:{getItem:k=>memory[k]||null,setItem:(k,v)=>memory[k]=v}};
 vm.createContext(c);
 for(const file of ['js/core/chinese-context.js','js/core/chinese-training.js'])vm.runInContext(fs.readFileSync(root+file,'utf8'),c);
 return c.ChineseTraining;
}
(async()=>{
 const session=copy(cases[0].initial_state);session.id='offline-citation-contract-W';
 const memory={[key]:JSON.stringify({schemaVersion:1,activeId:session.id,sessions:[session]})},sent=[];
 let output=copy(raw);
 const meta={model:captured.api.model,usage:copy(captured.api.usage),finish_reason:'stop',effective_parameters:{max_tokens:4096}};
 const transport={generate:async(messages,options)=>{sent.push({messages:copy(messages),options});return {ok:true,content:JSON.stringify(output),meta};}};
 const r=boot(memory,transport),id=session.id,issue=raw.issue_id;
 r.disputeIssue(id,issue,cases[0].user_objection);
 const before=r.current(),target=r.reviewTarget(before,issue);
 assert.equal(raw.quote,'两周后再核对数量');
 assert.ok(!before.snapshot.material.includes(raw.evidence),'the actual joined citation is absent from material');
 assert.throws(()=>r.validateReview(raw,before,target),/阅读证据无法定位/,'original real W error remains rejected');
 const material='试行两周后再核对暂存数量，现在还没有成效统计。';
 const good={...raw,evidence:material};
 assert.equal(r.validateReview(good,before,target).evidence,material,'material-only evidence can coexist with task-based reason');
 for(const evidence of ['允许合理压缩，不补写成效。',before.snapshot.material.slice(0,8)+material,material+' '+before.snapshot.task,raw.quote])
  assert.throws(()=>r.validateReview({...good,evidence},before,target),/阅读证据无法定位/,'task/current text/noncontinuous/combined evidence stays invalid');
 assert.throws(()=>r.validateReview({...good,quote:raw.quote+material},before,target),/当前引文无法定位/);
 assert.equal(r.validateReview({...good,decision:'uncertain',evidence:'',reason:'材料没有给出可确定本条原因的依据。'},before,target).decision,'uncertain');
 assert.throws(()=>r.validateReview({...good,evidence:''},before,target),/阅读证据无法定位/);
 await assert.rejects(r.reviewIssue(id,issue),/阅读证据无法定位/);
 let after=r.current();
 for(const field of ['versions','feedback','issueLedger'])assert.deepEqual(copy(after[field]),copy(before[field]),field+' unchanged on rejection');
 const failed=after.calls.at(-1);
 assert.equal(failed.status,'failed');assert.equal(failed.finish_reason,'stop');
 assert.deepEqual(copy(failed.usage),meta.usage);assert.equal(failed.model,meta.model);
 assert.equal(failed.effective_parameters.max_tokens,4096);assert.equal(failed.requestedMaxTokens,4096);
 assert.equal(sent.length,1,'offline response replay counted once; zero model API');
 const system=sent[0].messages[0].content,payload=JSON.parse(sent[0].messages[1].content);
 assert.ok(system.includes('chinese-dispute-v2-source-citation-20261007'));
 assert.ok(system.includes('task规定答题要求，不提供材料事实'));
 assert.equal(payload.material,before.snapshot.material);assert.equal(payload.task,before.snapshot.task);
 assert.equal(payload.targetIssue.id,issue);assert.equal(sent[0].options.maxTokens,4096);
 const reload=boot(memory,transport);assert.equal(reload.error(),'');
 assert.deepEqual(copy(reload.current().calls),copy(after.calls),'failed metadata survives reload');
 // A separately labelled offline valid reply uses a new local ID after explicit abandonment.
 r.allowNewRequest(id);output=good;const saved=await r.reviewIssue(id,issue);
 after=r.current();assert.equal(saved.content.decision,'withdraw');
 assert.equal(after.issueLedger.find(x=>x.id===issue).status,'withdrawn');
 assert.equal(after.issueLedger.find(x=>x.id!==issue).status,'open');
 assert.equal(after.versions.length,before.versions.length);assert.equal(sent.length,2);
 assert.notEqual(sent[0].options.requestId,sent[1].options.requestId);
 assert.equal(boot(memory,transport).current().feedback.at(-1).content.evidence,material);
 console.log('PASS actual W concatenated evidence rejected; independent material/current/task source checks; material-only citation with task reasoning accepted; rejection preserves versions/ledger/usage; reload and fresh offline-ID withdrawal. No model API calls.');
})().catch(e=>{console.error(e);process.exit(1);});
