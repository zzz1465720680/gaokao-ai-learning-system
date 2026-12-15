/* Optional Chinese workspace. Uses text nodes only; no model HTML rendering. */
(function(g){
  'use strict';
  var R=g.ChineseTraining,h=UI.h,provider='mock',providerChosen=false,choosing=false;
  function p(t){return h('p',{text:t,style:{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}});}
  function btn(t,fn,primary){return h('button.btn'+(primary?'.primary':''),{type:'button',text:t,onclick:fn});}
  function issueLabel(status){return {open:'待解决',resolved:'本题已解决',disputed:'待复核',withdrawn:'已撤回'}[status]||'待检查';}
  function refresh(){if(App.current()==='chineseTraining')App.rerender();}
  function safe(fn){return function(){try{fn();refresh();}catch(e){UI.toast(e.message,6000);}};}
  function callLog(c){var cap=c.effective_parameters&&c.effective_parameters.max_tokens||c.requestedMaxTokens;return c.startedAt+' · 第'+c.version+'版 · '+c.provider+' · '+c.status+' · '+(c.model||'模型未返回')+(cap?' · 输出上限 '+cap:'')+(c.finish_reason?' · 结束原因 '+c.finish_reason:'')+' · 用量 '+(c.usage?JSON.stringify(c.usage):'未返回')+' · 费用未知'+(c.cached?' · 命中已有结果':'')+(c.context?' · 上下文 '+c.context.mode+' / '+c.context.chars+'字符':'');}
  function versions(s){return h('details.study-details',[h('summary',{text:'版本对比与记录（'+s.versions.length+'版）'}),p('同题修改只表示本次练习进展，不代表长期掌握。独立、提示后、示范后三类记录分开保留。'),s.versions.map(function(v){return h('section',[h('h3',{text:'第'+v.number+'版 · '+({independent:'独立作答',hint:'提示后',example:'示范后'}[v.support])}),p(v.text),p(v.at),g.ChineseContext?p('版本引用：'+g.ChineseContext.versionRef(s,v.number)):null,s.feedback.filter(function(f){return f.version===v.number;}).map(function(f){return h('details',[h('summary',{text:(f.kind==='dispute'?'单条异议复核':f.kind==='example'?'示范':'反馈')+' · '+(f.provider==='mock'?'本地自查':'AI')+' · '+(f.meta.promptVersion||'')}),f.kind==='dispute'?reviewFeedback(f.content):f.kind==='example'?p(f.content.example):h('div',[feedback(f.content),(f.userReviews||(f.userReview?[f.userReview]:[])).map(function(r){return p('你不同意的原因：'+r.reason);})])]);})]);})]);}
  function feedback(f,s){
    function status(i){var item=s&&(s.issueLedger||[]).find(function(x){return x.id===i.issue_id;});return item?item.status:i.status;}
    var suspended=s&&f.issues.concat(f.issue_updates||[]).some(function(i){return status(i)!=='open';});
    return h('div',[p(f.strength),f.issues.map(function(i){var state=status(i);return h('section',[p((i.issue_id||'')+' · '+issueLabel(state)),p('你的原句：'+i.quote),i.evidence?p('材料证据：'+i.evidence):null,p((state==='open'?'':'旧批评：')+i.problem),state==='open'?p('轻提示：'+i.hint):p('此条退出当前修改建议，状态与复核结果见问题跟踪。')]);}),(f.issue_updates||[]).map(function(u){return p(u.issue_id+' · '+issueLabel(status(u))+'：'+u.reason+'\n当前依据：'+u.quote+(u.evidence?'\n材料依据：'+u.evidence:''));}),p(suspended?'有建议已关闭或待复核；可继续处理其他问题，不要求按旧建议修改。':f.nextStep)]);
  }
  function reviewFeedback(f){return h('div',[p('单条复核：'+({uphold:'维持争议前状态',withdraw:'撤回旧批评',uncertain:'无法确定'}[f.decision])),p(f.reason),p('当前引文：'+f.quote),f.evidence?p('材料证据：'+f.evidence):null,f.decision==='uncertain'?p('这条建议仍待复核，不要求据此修改，也不计为改对或掌握。可保留自己的文本并补充反证。'):p('复核结果也可能有误，可继续提出有依据的异议。')]);}
  function ledger(s,ask){return h('details',[h('summary',{text:'问题跟踪（不代表能力掌握）'}),(s.issueLedger||[]).map(function(i){
    var input=h('textarea',{rows:2,maxlength:500,'aria-label':'补充异议反证 '+i.id,placeholder:'说明这条具体批评与材料或你的原意哪里不符'});
    var last=s.feedback.slice().reverse().find(function(f){return f.kind==='dispute'&&f.issueId===i.id&&(!i.dispute||f.disputeRevision===i.dispute.revision);});
    return h('section',[p(i.id+' · '+issueLabel(i.status)),p('具体主张：'+(i.claim||(i.history.find(function(v){return v.problem;})||{}).problem||'')),
      i.status==='disputed'?h('div',[p('用户异议已保留。普通反馈不能替这条作结论；可主动单独复核，也可继续其他练习。'),btn('AI复核这条异议',ask('dispute',i.id))]):null,last?reviewFeedback(last.content):null,input,btn('保存这条反证',safe(function(){R.disputeIssue(s.id,i.id,input.value);UI.toast('已追加保存反证，原异议仍保留。',4000);})),
      i.history.map(function(v){return p('第'+v.version+'版 · '+issueLabel(v.status)+(v.decision?' · '+({uphold:'维持',withdraw:'撤回',uncertain:'无法确定'}[v.decision]):'')+' · '+(v.problem||v.reason||'')+(v.quote?'\n原句：'+v.quote:''));})]);
  })]);}
  function choose(){var own=h('textarea',{rows:4,maxlength:6000,'aria-label':'自带表达背景',placeholder:'可选：贴入你自己的表达背景、用途或原文。请不要输入隐私信息。'});return UI.card('一次只练一题','首日材料：任选一个入口练习，可持续多轮修改。',[
    R.samples.map(function(x){return h('section',[h('h3',{text:x.title+' · '+(x.mode==='reading'?'阅读概括':'表达修改')}),p(x.goal),btn('开始这一题',safe(function(){R.start(x.id);choosing=false;}),true)]);}),
    h('h3',{text:'自带表达'}),own,btn('用自己的材料开始',safe(function(){if(!own.value.trim())throw Error('请先输入表达背景或原文');R.start('expression-proposal-v1',own.value);choosing=false;})),
    R.current()?btn('返回当前练习',function(){choosing=false;refresh();}):null]);}
  function unhelpful(s,f){var input=h('textarea',{rows:2,maxlength:500,'aria-label':'反馈没有帮助的原因',placeholder:'例如：太笼统、误解我的意思、证据不对'}),rows=f.content.issues.concat(f.content.issue_updates||[]),scope=UI.select([{value:'',label:'本轮整体意见'}].concat(rows.map(function(i,n){return {value:i.issue_id,label:'第'+(n+1)+'条：'+(i.problem||i.reason).slice(0,60)};})),rows.length===1?rows[0].issue_id:'',{'aria-label':'异议针对的问题'});return h('details',[h('summary',{text:'本轮建议没有帮助 / 我不同意（关联本轮问题）'}),scope,input,btn('记录原因',safe(function(){R.markUnhelpful(s.id,s.versions.length,input.value,provider,scope.value||undefined);UI.toast('已保存异议。可在问题跟踪中逐条复核，普通反馈不会重开争议。',5000);} ))]);}
  function render(){
    var s=R.current(),root=h('div.library-page.chinese-training'),status=p('');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.setAttribute('data-chinese-request-status','');
    root.appendChild(btn('返回课程库',function(){App.go('courses');}));
    root.appendChild(p('语文训练 · 首日材料版。先回答，再看1–2处提示，自己重写，最后按需看参考。'));
    if(R.error()){root.appendChild(p(R.error()));return root;}
    if(!providerChosen)provider=s&&s.request&&s.request.mode || (R.aiReady()?'ai':'mock');
    if(!s||choosing)root.appendChild(choose());
    else {
      var id=s.id,last=s.versions[s.versions.length-1],latest=s.feedback.slice().reverse().find(function(f){return f.version===s.versions.length&&f.kind==='feedback'&&f.provider===provider;}),example=s.feedback.slice().reverse().find(function(f){return f.version===s.versions.length&&f.kind==='example'&&f.provider===provider;});
      var input=h('textarea',{rows:7,maxlength:6000,'aria-label':last?'重写版本':'独立初稿',placeholder:'先用自己的话回答。初稿会保留，重写不会覆盖它。',style:{width:'100%',boxSizing:'border-box'}});input.value=s.draft;if(s.unsavedDraft)status.textContent='当前显示未保存草稿，请重试保存或先导出，勿刷新浏览器。';if(s.pendingResult)status.textContent+=' 已生成的反馈待保存，点击重试只保存，不再次请求模型。';
      if(last&&!latest&&!s.request&&!s.unsavedDraft&&!s.pendingResult)status.textContent='答案已保存，尚未请求本轮反馈。需要回复时点“获取本轮反馈”。';
      input.addEventListener('input',function(){try{R.draft(id,input.value);status.textContent='草稿已保存在当前浏览器。';}catch(e){status.textContent='尚未保存：'+e.message+'。请先复制文字，勿刷新。';}});
      var mode=UI.select([{value:'mock',label:'本地自查（规则提示，非模型评价）'},{value:'ai',label:'AI反馈（使用当前后端配置）'}],provider,{'aria-label':'反馈方式',onchange:function(){if(R.busy(id))return;provider=this.value;providerChosen=true;refresh();}});
      function ask(kind,issueId,reqMode){return async function(){if(R.busy(id))return;status.textContent='正在生成并保存，请稍候…';var obsTarget=root.parentNode||(g.document&&g.document.getElementById&&g.document.getElementById('view'))||document.body;var observer=g.MutationObserver&&obsTarget?new g.MutationObserver(function(){if(!root.isConnected)R.cancel(id);}):null;if(observer)observer.observe(obsTarget,{childList:true});try{await R.request(id,kind==='dispute'?'ai':(reqMode||provider),kind,issueId);if(root.isConnected)refresh();}catch(e){if(root.isConnected){refresh();var liveStatus=g.document.querySelector('[data-chinese-request-status]');if(liveStatus)liveStatus.textContent=e.message+'。当前初稿和版本仍保留，可查看调用记录。';}}finally{if(observer)observer.disconnect();}};}
      var submitting=false;
      async function submitAndAsk(){
        if(submitting||R.busy(id))return;submitting=true;input.disabled=true;mode.disabled=true;
        try{R.draft(id,input.value);R.submit(id);await ask('feedback')();}
        catch(e){status.textContent=e.message+'。当前草稿与已提交版本保留。';}
        finally{submitting=false;input.disabled=false;mode.disabled=false;}
      }
      UI.append(root,[btn('选择另一题',function(){choosing=true;refresh();}),UI.card(s.snapshot.title,s.snapshot.source,[p(s.snapshot.material),p(s.snapshot.task)]),
        p('阶段：'+((s.issueLedger||[]).some(function(i){return i.status==='disputed';})?'部分建议待复核，可继续练习':{draft:'独立初稿',submitted:'已提交，待反馈',rewrite:'按提示重写',example:'参考后练习'}[s.phase]||s.phase)),
        last?h('section',[h('h3',{text:'最新提交 · 第'+last.number+'版'}),p(last.text)]):null,
        latest?UI.card(latest.provider==='mock'?'本地自查提示 · 非个性化诊断':'本轮反馈',null,feedback(latest.content,s)):null,
        example?UI.card('可选参考 · 一种表达，不是唯一答案',null,p(example.content.example)):null,
        mode,p(provider==='ai'?'已选择 AI 反馈。点“提交并获取 AI 反馈”才会发送到你配置的接口；也可以只保存答案。':'已选择本地自查，只提供规则提示。需要模型回复时，请把反馈方式改为 AI。'),
        h('label',{text:last?'修改后提交下一版':'你的独立初稿'}),input,status,
        btn(provider==='ai'?'提交并获取 AI 反馈':'提交并获取本地自查',submitAndAsk,true),
        btn(last?'仅保存重写版本':'仅保存独立初稿',safe(function(){R.draft(id,input.value);R.submit(id);status.textContent='答案已保存；尚未请求反馈。需要时点“获取本轮反馈”。';})),
        last?h('section',[p('AI模式将本题材料与历次表达发往你已配置的后端。本机训练日志不保存请求原文或密钥；返回文本缓存在本机用户应用数据目录，逻辑有效期7天，过期后在下次访问缓存时清内容；服务停用时磁盘内容可能保留更久，亦可在历史区主动清除。去重指纹记录继续保留。当前实际模型由后端返回，不把未核验模型标作DeepSeek Flash。'),
          btn(s.request&&s.request.kind==='dispute'?'重试这条异议复核':s.request?'重试本轮反馈':'获取本轮反馈',ask(s.request?s.request.kind:'feedback',s.request&&s.request.issueId,s.request&&s.request.mode)),btn('取消正在进行的请求',function(){R.cancel(id);status.textContent='已请求取消；服务端可能仍产生已用额度。';}),
          s.request?btn('明确放弃旧请求，允许继续（可能额外计费）',safe(function(){if(g.confirm('这会放弃旧请求的自动结果恢复，允许提交新版或另发请求。旧请求可能仍在处理或已计费，即使失败或取消也不能保证免费。确定放弃吗？'))R.allowNewRequest(id);})):null,
          s.request?p('上次请求'+(s.request.status==='pending'?'未完成或被中断，可重试。':'失败：'+s.request.error)):null,
          s.versions.length>=2?btn('可选：看一种参考表达（记录示范接触）',ask('example')):p('先自己重写一版，之后才提供可选示范。')]):null,
        latest?unhelpful(s,latest):null,ledger(s,ask),versions(s),h('details',[h('summary',{text:'请求与用量日志'}),p('取消或失败也可能产生费用。未返回用量或计价时不估算金额。'),(s.calls||[]).map(function(c){return p(callLog(c));})])]);
    }
    var sessions=R.state().sessions;
    var clearing=false;
    if(sessions.length)UI.append(root,h('details.study-details',[h('summary',{text:'历史练习与恢复（'+sessions.length+'题）'}),sessions.map(function(x){return btn(x.snapshot.title+' · '+x.versions.length+'版',safe(function(){R.select(x.id);choosing=false;}));}),g.ChineseConnector&&s?btn('清除本题服务端返回文本缓存',async function(){if(clearing)return;if(!g.confirm('只清除服务端缓存的返回文本，不删除本地初稿与历史。去重记录仍保留，旧请求不会自动重发。继续吗？'))return;clearing=true;try{var result=await g.ChineseConnector.clear(s.id);if(root.isConnected!==false)UI.toast(result&&result.ok?'服务端文本缓存已清除':((result&&result.error&&result.error.message)||'清除失败'),5000);}catch(e){if(root.isConnected!==false)UI.toast((e&&e.message)||'清除失败',5000);}finally{clearing=false;}}):null,p('初稿、版本与练习历史保存在当前浏览器，与理科学习记录分开；清理浏览器数据前请导出。'),btn('导出语文记录',function(){var blob=new Blob([JSON.stringify(R.exportRecord(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=h('a',{href:url,download:'chinese-training-records.json'});a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);})]));
    return root;
  }
  g.Pages.chineseTraining={title:'语文训练',sub:'表达修改 / 阅读概括 · 初稿、提示与重写分开保存',render:render};
})(window);
