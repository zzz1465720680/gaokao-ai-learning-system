/* Deterministic, traceable context packing. Never mutates or deletes stored history. */
(function(g){'use strict';
  var SOFT=42000,HARD=60000;
  function copy(v){return JSON.parse(JSON.stringify(v));}
  function ref(s,n){return 'session:'+s.id+':version:'+n;}
  function retrieve(s,r){var match=/^session:([^:]+):version:([1-9][0-9]*)$/.exec(r);if(!match||match[1]!==s.id)throw Error('版本引用不属于本练习');var v=s.versions.find(function(x){return x.number===Number(match[2]);});if(!v)throw Error('版本引用不存在');return copy(v);}
  function evidence(s,h){var out=copy(h);out.version_ref=ref(s,h.version);var v=retrieve(s,out.version_ref);if(h.quote&&!v.text.includes(h.quote))throw Error('旧问题原句不能回链，请检查记录');if(h.evidence&&!s.snapshot.material.includes(h.evidence))throw Error('旧问题材料证据不能回链，请检查记录');return out;}
  function prior(s){return s.feedback.map(function(f){return {version:f.version,version_ref:ref(s,f.version),provider:f.provider,kind:f.kind,content:f.content,userReview:f.userReview||null,userReviews:f.userReviews||(f.userReview?[f.userReview]:[])};});}
  function build(s,kind,system,criteria){
    var own=s.snapshot.id==='own-expression';
    var payload={mode:s.snapshot.mode,material:s.snapshot.material,material_ref:'session:'+s.id+':material',task:s.snapshot.task,currentVersion:copy(s.versions[s.versions.length-1]||null),teacherCriteria:copy(criteria||{goal:own?s.snapshot.task:s.snapshot.goal||'',propositions:own?[]:s.snapshot.propositions||[],acceptable:own?['符合自带背景的合理表达和不同立场']:s.snapshot.acceptable||[],omissions:own?[]:s.snapshot.omissions||[],rubric:s.snapshot.teacherRubric||null}),versions:copy(s.versions),issueLedger:copy(s.issueLedger||[]).map(function(i){i.claim=i.claim||(i.history.find(function(h){return h.problem;})||{}).problem||'';return i;}),priorFeedback:prior(s)},messages=[{role:'system',content:system},{role:'user',content:JSON.stringify(payload)}];
    if(JSON.stringify(messages).length<=SOFT)return {messages:messages,mode:'full',chars:JSON.stringify(messages).length,fullVersionRefs:s.versions.map(function(v){return ref(s,v.number);}),summarizedVersionRefs:[]};
    var numbers=[1,Math.max(1,s.versions.length-1),s.versions.length],full=s.versions.filter(function(v){return numbers.includes(v.number);}),old=s.versions.filter(function(v){return !numbers.includes(v.number);});
    payload.versions=copy(full);payload.versionIndex=old.map(function(v){return {version_ref:ref(s,v.number),number:v.number,support:v.support,charCount:v.text.length,original_quote:v.text.slice(0,80),issue_ids:(s.issueLedger||[]).filter(function(i){return i.history.some(function(h){return h.version===v.number;});}).map(function(i){return i.id;})};});
    payload.issueLedger=(s.issueLedger||[]).map(function(i){var active=i.status==='open'||i.status==='disputed',hist=active?i.history:i.history.slice(-1);return {id:i.id,claim:i.claim||(i.history.find(function(h){return h.problem;})||{}).problem||'',status:i.status,origin_ref:ref(s,i.history[0].version),history:hist.map(function(h){return evidence(s,h);})};});
    payload.priorFeedback=prior(s).filter(function(f){return f.version>=s.versions.length-1;});
    payload.disagreementHistory=s.feedback.reduce(function(all,f){return all.concat((f.userReviews||(f.userReview?[f.userReview]:[])).map(function(r){return {version_ref:ref(s,r.version||f.version),provider:f.provider,issue_ids:r.issue_ids||[],reason:r.reason};}));},[]);
    payload.context_policy={mode:'deterministic-extract-v1',full_version_refs:full.map(function(v){return ref(s,v.number);}),summarized_version_refs:old.map(function(v){return ref(s,v.number);}),originals_retained:true,note:'旧版索引及精确短引文不是完整原文或语义摘要。只基于所给全文与可回链证据判断；不能臆测省略部分。所有原文仍可在本地按version_ref查阅。只评价当前版本，不把旧版索引作为已解决证据。'};
    messages[1].content=JSON.stringify(payload);var chars=JSON.stringify(messages).length;if(chars>HARD)throw Error('完整请求在可回链结构提取后仍超过60000字符安全预算，未发送。材料、目标、原文和问题证据均未被删除；请导出记录或缩小评阅范围后再试');
    return {messages:messages,mode:'deterministic-extract-v1',chars:chars,fullVersionRefs:payload.context_policy.full_version_refs,summarizedVersionRefs:payload.context_policy.summarized_version_refs};
  }
  g.ChineseContext={SOFT_LIMIT:SOFT,HARD_LIMIT:HARD,versionRef:ref,retrieve:retrieve,build:build};
})(typeof window==='undefined'?globalThis:window);
