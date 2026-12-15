'use strict';
// No real provider access. Each fetch is a deterministic in-memory response.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const source = fs.readFileSync(path.join(root, 'js/core/ai.js'), 'utf8');
const key = 'fake-client-test-key';
const plain = value => JSON.parse(JSON.stringify(value));
const saved = overrides => ({ service: true, configured: true, mode: 'ai', base_url: 'https://saved.invalid/v1', model: 'saved-model',
  timeout_ms: 180000, max_tokens: 8000, temperature: .3, batch_size: 1, has_key: true, remember: false, ...overrides });
const response = (data, status = 200) => ({ok: status < 400, status, text: async () => JSON.stringify(data)});
function fixture(local = {}) {
  const storage = { 'gkEnAi.aiConfig.v1': JSON.stringify(local) }, calls = [], pending = [], timers = new Map();
  let writes = 0, timerId = 0;
  const ctx = { console, AbortController, Promise, location: { protocol: 'http:', hostname: '127.0.0.1' },
    localStorage: { getItem: name => storage[name] || null, setItem: (name, val) => { storage[name] = val; writes++; } },
    fetch: (url, opts) => { calls.push({ url, opts, body: opts.body && JSON.parse(opts.body) }); const next = pending.shift();
      if (!next) throw Error('Unexpected mock fetch: ' + url); return typeof next === 'function' ? next(opts) : Promise.resolve(next); },
    setTimeout: (fn, delay) => { timers.set(++timerId, { fn, delay }); return timerId; }, clearTimeout: id => timers.delete(id) };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(source, ctx);
  ctx.AI.state().status = saved(); ctx.AI.state().available = true;
  return { ctx, AI: ctx.AI, storage, calls, pending, timers, writes: () => writes };
}
const tests = [];
function test(name, run) { tests.push({ name, run }); }
const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

test('Authentication errors keep one clear prefix', () => {
  const f=fixture(),message='鉴权失败（HTTP 401）：密钥无效或无权限。';
  assert.equal(f.AI.explainError({kind:'auth',message}),message);
  assert.equal((f.AI.explainError({kind:'auth',message}).match(/鉴权失败/g)||[]).length,1);
});

test('Server-confirmed configuration wins over stale cache and preserves batch/low budget', async () => {
  const f = fixture({ mode: 'local', model: 'stale-model', timeoutMs: 5000, batchSize: 2 });
  f.AI.state().status = saved({ max_tokens: 1024, batch_size: 3, timeout_ms: 60000 });
  assert.equal(f.AI.config().mode, 'ai'); assert.equal(f.AI.config().model, 'saved-model');
  assert.equal(f.AI.config().maxTokens, 1024); assert.equal(f.AI.config().timeoutMs, 60000); assert.equal(f.AI.config().batchSize, 3);
  assert.equal(f.AI.config().maxTokensRaised, false);
  assert.match(f.AI.configWarning(), /当前仍按所填值/);
  f.AI.state().status = null; assert.equal(f.AI.config().model, 'stale-model');
});
test('Rejected save never changes status/cache; HTTP-200 error is also failure', async () => {
  for (const status of [400, 200]) {
    const f = fixture({ model: 'cached' }), before = JSON.stringify(f.storage);
    f.pending.push(response({ok: false, error: {kind: 'config', message: 'invalid'}}, status));
    await assert.rejects(f.AI.saveConfig({ model: 'new', apiKey: key }), /invalid/);
    assert.equal(f.AI.config().model, 'saved-model'); assert.equal(JSON.stringify(f.storage), before); assert.equal(f.writes(), 0);
  }
});
test('Successful save caches only server-confirmed non-secret fields', async () => {
  const f = fixture();
  f.pending.push(response({ok: true, data: saved({ model: 'confirmed', batch_size: 3, timeout_ms: 240000 })}));
  await f.AI.saveConfig({ model: 'requested', apiKey: key, batchSize: 3, timeoutMs: 240000, temperature: 0 });
  assert.equal(f.calls[0].body.api_key, key); assert.equal(f.calls[0].body.batch_size, 3);
  assert.equal(f.AI.config().model, 'confirmed'); assert.equal(f.AI.config().batchSize, 3);
  const stored = f.storage[f.AI.LS_KEY]; assert.ok(!stored.includes(key)); assert.ok(!stored.includes('apiKey')); assert.ok(!stored.includes('api_key'));
  assert.equal(JSON.parse(stored).model, 'confirmed');
});
test('Cache write failure is reported truthfully while confirmed server config stays effective', async () => {
  const f = fixture(); f.ctx.localStorage.setItem = () => { throw Error('quota'); };
  f.pending.push(response({ok: true, data: saved({ model: 'confirmed' })}));
  const data = await f.AI.saveConfig({ model: 'confirmed' }); assert.match(data.note, /缓存写入失败/); assert.equal(f.AI.config().model, 'confirmed');
});
test('Clearing a key commits cache only after server success', async () => {
  const f = fixture({remember: true}), before = JSON.stringify(f.storage);
  f.pending.push(response({ok: false, error: {message: 'disk error'}}, 500));
  await assert.rejects(f.AI.clearKey()); assert.equal(JSON.stringify(f.storage), before);
  f.pending.push(response({ok: true, data: saved({remember: false, has_key: false, configured: false})}));
  await f.AI.clearKey(); assert.equal(JSON.parse(f.storage[f.AI.LS_KEY]).remember, false);
});
test('Current-form connection and models requests stay transient, preserve detailed errors', async () => {
  const f = fixture(), before = JSON.stringify(f.storage), form = {model: 'typed-model', baseUrl: 'https://typed.invalid/v1', apiKey: key, timeoutMs: 240000, maxTokens: 8000, temperature: 0, batchSize: 2};
  f.pending.push(response({ok: false, error: {kind: 'truncated', message: 'no full reply', detail: 'detail', hint: 'raise budget'}}));
  const testResult = await f.AI.testConnection(form);
  assert.equal(f.calls[0].body.model, 'typed-model'); assert.equal(f.calls[0].body.api_key, key); assert.equal(f.calls[0].body.timeout_ms, 240000);
  assert.equal(testResult.error.kind, 'truncated'); assert.equal(testResult.error.hint, 'raise budget');
  f.pending.push(response({ok: true, data: {models: ['actual-flash-model']}}));
  const list = await f.AI.listModels({...form, model: ''});
  assert.equal(f.calls[1].opts.method, 'POST'); assert.equal(f.calls[1].body.model, ''); assert.equal(list.models[0], 'actual-flash-model');
  assert.equal(JSON.stringify(f.storage), before); assert.equal(f.AI.config().model, 'saved-model'); assert.equal(f.timers.size, 0);
});
test('Generate honors per-call 4096/zero temperature/timeout, otherwise uses confirmed effective settings', async () => {
  const f = fixture();
  const success = () => response({ok: true, data: { content: 'answer', finish_reason: 'stop' }});
  f.pending.push(success()); await f.AI.generate([{role:'user', content:'explain'}], {maxTokens:4096, temperature:0, timeoutMs:250000});
  assert.deepEqual(f.calls[0].body, {messages:[{role:'user',content:'explain'}], max_tokens:4096, temperature:0, timeout_ms:250000});
  f.AI.state().status = saved({timeout_ms:60000, max_tokens:1024, temperature:.5});
  f.pending.push(success()); await f.AI.generate([{role:'user',content:'explain'}]);
  assert.equal(f.calls[1].body.timeout_ms,60000); assert.equal(f.calls[1].body.max_tokens,1024); assert.equal(f.calls[1].body.temperature,.5);
  f.pending.push(success()); await f.AI.generate([{role:'user',content:'unlimited'}], {maxTokens:null});
  assert.equal(f.calls[2].body.max_tokens, null);
  f.pending.push(success()); await f.AI.generate([{role:'user',content:'unlimited2'}], {noMaxTokens:true});
  assert.equal(f.calls[3].body.max_tokens, null);
});
test('Cancellation remains distinct from timeout and removes timers', async () => {
  const f = fixture(), controller = new AbortController();
  controller.abort(); const pre = await f.AI.generate([], {signal:controller.signal}); assert.equal(pre.error.kind,'cancelled'); assert.equal(f.calls.length,0);
  const active = new AbortController();
  const waiting = opts => new Promise((resolve,reject) => opts.signal.addEventListener('abort', () => reject(Object.assign(Error('abort'), {name:'AbortError'}))));
  f.pending.push(waiting); const request = f.AI.generate([], {signal:active.signal}); await flush(); active.abort();
  assert.equal((await request).error.kind,'cancelled'); assert.equal(f.timers.size,0);
  f.pending.push(waiting); const timeout = f.AI.generate([], {timeoutMs:5000}); await flush();
  assert.equal([...f.timers.values()][0].delay,10000); [...f.timers.values()][0].fn();
  assert.equal((await timeout).error.kind,'timeout'); assert.equal(f.timers.size,0);
});
test('Generate rejects empty provider content defensively', async () => {
  const f=fixture(); f.pending.push(response({ok:true,data:{content:'   '}})); assert.equal((await f.AI.generate([])).error.kind,'empty_response');
});
test('Provider HTTP code and actionable details survive the local HTTP-200 envelope', async () => {
  const f=fixture();f.pending.push(response({ok:false,error:{kind:'auth',http:401,message:'invalid key',detail:'provider detail',hint:'replace key'}}));
  const result=await f.AI.generate([{role:'user',content:'explain'}]);
  assert.equal(result.error.http,401);assert.equal(result.error.detail,'provider detail');assert.equal(result.error.hint,'replace key');
});
test('A slow status response cannot overwrite a later confirmed save or mark it offline', async () => {
  for(const fail of [false,true]){
    const f=fixture();let resolve,reject;
    f.pending.push(()=>new Promise((yes,no)=>{resolve=yes;reject=no;}));const old=f.AI.refreshStatus();await flush();
    f.pending.push(response({ok:true,data:saved({model:'newly-saved'})}));await f.AI.saveConfig({model:'newly-saved'});
    if(fail)reject(Error('old status request failed'));else resolve(response({ok:true,data:saved({model:'old-model',configured:false})}));
    await old;assert.equal(f.AI.config().model,'newly-saved');assert.equal(f.AI.available(),true);assert.equal(f.AI.state().checking,false);
  }
});

// Minimal DOM fixture exercises the actual settings IIFE, not a copied implementation.
function settingsFixture() {
  const all=[], fields={};
  class Node {
    constructor(tag,attrs={}) {this.tag=tag.split('.')[0]; this.children=[];this.value='';this.disabled=false;this.listeners={};Object.assign(this,attrs);all.push(this);}
    appendChild(child) {if(child!=null)this.children.push(child);return child;}
    addEventListener(event,fn) {this.listeners[event]=fn;}
    querySelectorAll(tag) {return this.children.flatMap(child=>child instanceof Node ? [...(child.tag===tag?[child]:[]),...child.querySelectorAll(tag)] : []);}
  }
  const h=(tag, attrs, children)=>{if(Array.isArray(attrs)||typeof attrs==='string'){children=attrs;attrs={};}const n=new Node(tag,attrs||{});for(const x of (Array.isArray(children)?children:[children]))n.appendChild(x);return n;};
  const state={available:true,status:saved()}, config={mode:'local',baseUrl:'https://saved.invalid/v1',model:'saved-model',timeoutMs:180000,maxTokens:8000,storedMaxTokens:8000,temperature:.3,batchSize:1};
  const calls=[], queue=[];
  const AI={state:()=>state,config:()=>config,RECOMMENDED:{maxTokens:8000,timeoutMs:180000},configWarning:()=>'',explainError:e=>e.message,
    testConnection:form=>{calls.push(['test',plain(form)]);return queue.shift()(form);},listModels:form=>{calls.push(['models',plain(form)]);return queue.shift()(form);},
    saveConfig:form=>{calls.push(['save',plain(form)]);return queue.shift()(form);},clearKey:()=>Promise.resolve(state.status),refreshStatus:()=>Promise.resolve(state.status)};
  const UI={h,clear:n=>{n.children=[];},badge:t=>h('span',{text:t}),toast:()=>{},card:(title,sub,content,action)=>h('div',{title},[content,action]),
    field:(label,input)=>{fields[label]=input;return h('label',{text:label},[input]);},input:(value,attrs)=>h('input',{...attrs,value:String(value??'')}),
    select:(values,selected)=>h('select',{value:selected,options:values})};
  const ctx={UI,AI,h,wrap:h('div'),Lesson:{LIVE:{}},Promise,Number,Math,isFinite,location:{protocol:'http:'}};ctx.global=ctx;
  vm.createContext(ctx);
  const text=fs.readFileSync(path.join(root,'js/ui/pages-settings.js'),'utf8'); const start=text.indexOf('(function aiSettings()');const end=text.indexOf('})();',start)+5;
  vm.runInContext(text.slice(start,end),ctx);
  return {all,fields,calls,queue,config,state,button:label=>all.find(n=>n.tag==='button'&&n.text&&n.text.startsWith(label)),field:label=>fields[Object.keys(fields).find(k=>k.startsWith(label))]};
}
test('Settings test/list use current form, never save, and repeated clicks are coalesced', async()=>{
  const f=settingsFixture();f.field('接口地址').value='https://typed.invalid/v1';f.field('API 密钥').value=key;f.field('模型').value='typed-model';
  let resolve;f.queue.push(()=>new Promise(r=>resolve=r));const b=f.button('测试连接');b.onclick();b.onclick();await flush();
  assert.equal(f.calls.length,1);assert.equal(f.calls[0][1].model,'typed-model');assert.equal(f.calls[0][1].apiKey,key);assert.equal(f.field('模型').disabled,true);
  resolve({ok:true,data:{model:'typed-model',message:'test succeeded',reply:'OK',elapsed_ms:1}});await flush();
  assert.equal(f.field('模型').disabled,false);assert.equal(f.field('API 密钥').value,key);assert.equal(f.config.model,'saved-model');
  f.field('模型').value='';f.queue.push(()=>Promise.resolve({ok:true,models:['deepseek-v4-flash','other-model']}));f.button('获取模型列表').onclick();await flush();
  assert.equal(f.calls[1][0],'models');assert.equal(f.calls[1][1].model,'');assert.equal(f.calls[1][1].apiKey,key);
  const flash=f.button('deepseek-v4-flash');assert.match(flash.text,/Flash/);flash.onclick();assert.equal(f.field('模型').value,'deepseek-v4-flash');
});
test('Settings preset fills only verified base and clears stale key/model; invalid inputs never request', async()=>{
  const f=settingsFixture();f.field('API 密钥').value=key;
  const preset=f.field('接口预设');preset.value='deepseek';preset.listeners.change();
  assert.equal(f.field('接口地址').value,'https://api.deepseek.com/v1');assert.equal(f.field('API 密钥').value,'');assert.equal(f.field('模型').value,'');
  f.field('模型').value='manual-model';f.field('请求超时').value='0';f.button('测试连接').onclick();await flush();assert.equal(f.calls.length,0);assert.equal(f.field('请求超时').disabled,false);
});
test('Settings failed save keeps password field and restores controls', async()=>{
  const f=settingsFixture();f.field('API 密钥').value=key;f.queue.push(()=>Promise.reject(Error('failed save')));f.button('保存配置').onclick();await flush();
  assert.equal(f.field('API 密钥').value,key);assert.equal(f.button('保存配置').disabled,false);assert.equal(f.calls[0][1].batchSize,1);
});
test('Local-course AskAI setup requires model and key before claiming it was saved',async()=>{
  const missingModel=settingsFixture();missingModel.field('模型').value='';missingModel.field('API 密钥').value=key;
  missingModel.button('保存配置').onclick();await flush();assert.equal(missingModel.calls.length,0);
  assert.ok(missingModel.all.some(n=>n.text&&n.text.includes('模型名')));
  const missingKey=settingsFixture();missingKey.state.status.has_key=false;
  missingKey.button('保存配置').onclick();await flush();assert.equal(missingKey.calls.length,0);
  assert.ok(missingKey.all.some(n=>n.text&&n.text.includes('密钥')));
  const offline=settingsFixture();offline.state.status.has_key=false;offline.field('接口地址').value='';offline.field('模型').value='';
  offline.queue.push(()=>Promise.resolve({service:true,configured:false,note:'local only'}));offline.button('保存配置').onclick();await flush();
  assert.equal(offline.calls.length,1);assert.equal(offline.calls[0][1].mode,'local');
});
(async()=>{let passed=0;for(const {name,run} of tests){try{await run();console.log('PASS',name);passed++;}catch(e){console.error('FAIL',name,e.stack);process.exitCode=1;}}
console.log(`${passed}/${tests.length} offline AI client/settings groups passed`);})();
