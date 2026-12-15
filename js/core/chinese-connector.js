/* Training-only journaled transport; shares the existing service/config, never keys. */
(function(g){'use strict';
  function responseMeta(data,result,opts){data=data||{};result=result||{};opts=opts||{};return {model:data.model||null,usage:data.usage||null,truncated:!!data.truncated||data.finish_reason==='length',finish_reason:data.finish_reason||null,elapsed_ms:data.elapsed_ms,effective_parameters:data.effective_parameters||null,serverRequestId:result.request_id||opts.requestId,cached:!!result.cached};}
  async function post(path,body,opts){
    opts=opts||{};var text=JSON.stringify(body);if(text.length>60000)throw Error('完整请求超过60000字符安全预算，未发送');
    var control=g.AbortController?new g.AbortController():null,timedOut=false,timer=null;
    var timeoutNum=Number(opts.timeoutMs);if(!isFinite(timeoutNum)||timeoutNum<=0)timeoutNum=180000;
    var abort=function(){if(control)control.abort();};
    if(opts.signal){if(opts.signal.aborted){var cancelErr=Error('已取消');cancelErr.name='AbortError';throw cancelErr;}if(control)opts.signal.addEventListener('abort',abort,{once:true});}
    if(control)timer=setTimeout(function(){timedOut=true;control.abort();},timeoutNum+5000);
    try{
      var base=(g.AI&&typeof g.AI.state==='function'&&g.AI.state().serviceBase)||'';
      var res=await fetch(base+'/api/ai/chinese/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:text,signal:control?control.signal:opts.signal});
      var rawText=await res.text(),data=null;
      try{data=JSON.parse(rawText);}catch(e){}
      if(data&&typeof data==='object'&&!Array.isArray(data)){
        if(!res.ok&&data.ok!==false){var httpErr=Error((data.error&&data.error.message)||('训练服务返回HTTP '+res.status));httpErr.kind=(data.error&&data.error.kind)||'service';httpErr.http=res.status;throw httpErr;}
        return data;
      }
      if(!res.ok){var statusErr=Error('训练服务返回HTTP '+res.status);statusErr.kind='service';statusErr.http=res.status;throw statusErr;}
      var parseErr=Error('训练服务返回了非 JSON 内容');parseErr.kind='protocol';throw parseErr;
    }catch(err){
      if(timedOut){var timeoutErr=Error('训练服务未在配置时限内完成请求');timeoutErr.kind='timeout';throw timeoutErr;}
      throw err;
    }finally{if(timer)clearTimeout(timer);if(opts.signal&&control)opts.signal.removeEventListener('abort',abort);}
  }
  async function generate(messages,opts){
    opts=opts||{};if(!opts.requestId||!opts.sessionId)throw Error('缺少稳定训练请求编号');
    var base={session_id:opts.sessionId,request_id:opts.requestId},result;
    if(opts.recoverOnly){result=await post('status',base,{signal:opts.signal,timeoutMs:10000});if(!result||typeof result!=='object')result={ok:false,error:{kind:'protocol',message:'训练服务响应格式错误'}};if(!result.ok&&result.error&&result.error.kind==='request_missing')result={ok:false,error:{kind:'request_unknown',message:'此旧请求在服务端没有可核对的记录。为避免重复计费，不会自动重发；如需新请求请明确重新生成。'}};}
    else {var config=(g.AI&&typeof g.AI.config==='function'&&g.AI.config())||{},timeout=Number(opts.timeoutMs)||Number(config.timeoutMs)||180000;result=await post('generate',Object.assign({},base,{operation:opts.operation||'',messages:messages,max_tokens:opts.maxTokens||3000,temperature:opts.temperature==null?0.3:opts.temperature,timeout_ms:timeout}),Object.assign({},opts,{timeoutMs:timeout}));if(!result||typeof result!=='object')result={ok:false,error:{kind:'protocol',message:'训练服务响应格式错误'}};}
    if(!result.ok)return {ok:false,error:result.error||{kind:'protocol',message:'训练服务响应格式错误'},meta:responseMeta(result.error||{},result,opts)};
    var d=result.data||{};if(typeof d.content!=='string'||!d.content.trim())return {ok:false,error:{kind:d.finish_reason==='length'?'truncated':'empty_response',message:'模型没有返回文本'},meta:responseMeta(d,result,opts)};
    return {ok:true,content:d.content,meta:responseMeta(d,result,opts)};
  }
  g.ChineseConnector={generate:generate,status:function(sid,rid){return post('status',{session_id:sid,request_id:rid},{timeoutMs:10000});},clear:function(sid){return post('clear',{session_id:sid},{timeoutMs:10000});}};
})(window);
