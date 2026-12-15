const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const{runtime,clone,open,body,tick,deferred}=require('./recovery-dom-runtime.cjs');const D=JSON.parse(fs.readFileSync(path.join(__dirname,'../content/math_bisection_revision.json'))),kid=D.knowledge_id,qids=D.guide.review_question_ids,tests=[];function test(name,run){tests.push({name,run});}
function enter(c){c.LearningUI.openCourse('math',kid);return c.SubjectLearning.get('math');}
function select(c,api,index){assert.ok(api.setTeaching(kid,{example:index},api.context(kid).round).ok);c.App.rerender();}
function example(c){return c.document.querySelector('.science-reused-example>details');}
function support(c){return [...c.document.querySelectorAll('details')].find(n=>n.firstElementChild.textContent.startsWith('展开深讲要点与图解'));}
function press(c,node,label){const b=[...node.querySelectorAll('button')].find(n=>n.textContent===label);assert.ok(b,label);b.dispatchEvent(new c.Event('click'));}
function noAnswers(c,api){assert.equal(Object.keys(api.context(kid).responses).length,0);assert.equal(c.Store.get().question_attempts.length,0);assert.equal(Object.keys(c.Store.get().masteryEvidence).length,0);}
test('Original bisection examples keep indices 0 and 1 and both complete deep explanations are accessible',async()=>{
 const c=runtime(),api=c.SubjectLearning.get('math'),g=c.SCIENCE_GUIDES.guides[kid];delete c.SCIENCE_GUIDES.guides[kid];const old=clone(api.examples(kid));c.SCIENCE_GUIDES.guides[kid]=g;assert.equal(old.length,2);assert.deepEqual(clone(api.examples(kid).slice(0,2)),old);enter(c);assert.equal(c.document.querySelector('.physics-question'),null);
 for(let i=0;i<2;i++){select(c,api,i+2);const p=example(c);if(p){open(c,p);await tick();assert.equal(body(p).hidden,false);}const article=c.document.querySelector('.worked-example');assert.equal(article.querySelector('h3').textContent,g.examples[i].title);assert.equal(article.querySelectorAll('.worked-steps li').length,g.examples[i].steps.length);for(const s of g.examples[i].steps)assert.ok(article.textContent.includes(s.body));}noAnswers(c,api);
});
test('The error-count example alone exposes no original question while the process example waits for TR-03 save',async()=>{
 const c=runtime(),api=enter(c);select(c,api,3);assert.equal(example(c),null);assert.equal(Object.keys(api.context(kid).exposures).length,0);select(c,api,2);const p=example(c),d=deferred();c.Store.flush=()=>d.promise;open(c,p);await tick();assert.equal(body(p).hidden,true);d.resolve({ok:true});await tick();assert.equal(body(p).hidden,false);assert.deepEqual(Object.keys(api.context(kid).exposures),[qids[0]]);noAnswers(c,api);
});
test('Support and all its boundaries wait for both declared original-question exposures and preserve the full guide snapshot',async()=>{
 const c=runtime(),api=enter(c),p=support(c),d=deferred();assert.equal(body(p).hidden,true);c.Store.flush=()=>d.promise;open(c,p);await tick();assert.equal(body(p).hidden,true);d.resolve({ok:true});await tick();assert.equal(body(p).hidden,false);assert.deepEqual(Object.keys(api.context(kid).exposures).sort(),qids.slice().sort());assert.ok(body(p).querySelector('[data-bisection-panel="flow"]'));const ref=api.context(kid).referenceViews.find(v=>v.source==='guide-support:'+kid);assert.deepEqual(clone(ref.materialSnapshot),clone(c.SCIENCE_GUIDES.guides[kid]));noAnswers(c,api);
});
test('Save failure, retry and leaving during pending saves do not reveal stale bisection reference panels',async()=>{
 for(const type of ['example','support']){const c=runtime(),api=enter(c);if(type==='example')select(c,api,2);const p=type==='example'?example(c):support(c);c.Store.flush=async()=>({ok:false,reason:'Injected failure'});open(c,p);await tick();assert.equal(p.open,false);assert.equal(body(p).hidden,true);c.Store.flush=async()=>({ok:true});open(c,p);await tick();assert.equal(body(p).hidden,false);
 const next=runtime(),other=enter(next);if(type==='example')select(next,other,2);const stale=type==='example'?example(next):support(next),d=deferred();next.Store.flush=()=>d.promise;open(next,stale);await tick();next.LearningUI.openCourse('math','MATH-FUNC-0017');d.resolve({ok:true});await tick();assert.equal(stale.isConnected,false);assert.equal(body(stale).hidden,true);}
});
test('An old saved example position, answers, drafts and history retain their meaning when the guide appears after reload',async()=>{
 const old=runtime(),api=old.SubjectLearning.get('math');delete old.SCIENCE_GUIDES.guides[kid];const ctx=api.context(kid),ids=api.questionIds(kid);ctx.history=[{round:0,reflection:'旧轮次',responses:{old:{value:'以前的答案'}}}];ctx.reflection='二分法笔记';assert.ok(api.setDraft(kid,ids[1],'未完成草稿',ctx.round).ok);assert.ok(api.submit(kid,ids[0],'旧答案',ctx.round).ok);assert.ok(api.setTeaching(kid,{example:1},ctx.round).ok);const oldExample=clone(api.examples(kid)[1]),saved=clone(api.context(kid));await old.Store.flush();const c=runtime({mem:old.mem}),now=enter(c);assert.deepEqual(clone(now.context(kid)),saved);assert.deepEqual(clone(now.examples(kid)[1]),oldExample);assert.equal(c.document.querySelector('.worked-example .worked-problem').textContent,oldExample.example.problem);
});
test('The native flow has three separate successful exits, two premise exits and a loop back to the midpoint step',()=>{
 const c=runtime(),node=c.TeachingDiagrams.render(D.guide.diagram.visual),svg=node.querySelector('svg');for(const id of ['return-endpoint','return-exact','return-approximate','continuity-unconfirmed','initialization-failed','midpoint','update-a','update-b'])assert.ok(svg.querySelector('[data-flow-node="'+id+'"]'),id);
 for(const id of ['endpoint-yes','midpoint-yes','width-yes','continuous-no','sign-no','loop-left','loop-right'])assert.ok(svg.querySelector('[data-flow-edge="'+id+'"]'),id);
 assert.ok(svg.textContent.includes('前提未满足不等于方程无根'));assert.ok(svg.textContent.includes('精确根'));assert.ok(svg.textContent.includes('近似根'));assert.ok(svg.textContent.includes('误差≤(b−a)/2≤ε'));assert.equal(svg.querySelector('[data-flow-edge="loop-left"]').getAttribute('d'),'M210 930 V965 H55 V470 H250');
});
test('Five exact states show correct signs, chosen halves, finite error and explicit color meaning without storing attempts',()=>{
 const c=runtime(),node=c.TeachingDiagrams.render(D.guide.diagram.visual);c.document.getElementById('view').append(node);const before=clone(c.Store.get());press(c,node,'再看逐步折半');const rows=[[1,2,1.5,.25,'left'],[1,1.5,1.25,-.4375,'right'],[1.25,1.5,1.375,-.109375,'right'],[1.375,1.5,1.4375,.06640625,'left'],[1.375,1.4375,1.40625,-.0224609375,'output-current']];
 rows.forEach(([a,b,m,fc,side],i)=>{press(c,node,i+' 次折半');const svg=node.querySelector('svg');assert.equal(svg.getAttribute('data-bisection-step'),String(i));assert.equal(svg.getAttribute('data-bisection-stop'),i===4?'width':'continue');assert.equal(svg.querySelector('[data-retained-side]').getAttribute('data-retained-side'),side);for(const text of ['a='+a,'b='+b,'c='+m,'f='+(fc>0?'+':'')+fc,'区间宽度 '+(b-a),'误差界 '+((b-a)/2),'着色为下一轮保留区间；达到误差目标时为最终区间'])assert.ok(svg.textContent.includes(text),text);});
 assert.ok(node.textContent.includes('0.03125≤1/32'));press(c,node,'先看程序框图');assert.ok(node.querySelector('[data-bisection-panel="flow"]'));assert.deepEqual(clone(c.Store.get()),before);assert.equal(node.querySelectorAll('svg').length,1);
});
test('The renderer rejects altered functions, bounds, tolerance or iteration scope instead of posing as a general solver',()=>{
 const c=runtime();for(const patch of [{function:'1/x'},{a:-1},{b:3},{epsilon:0},{epsilon:.01},{max_halvings:99}])assert.equal(c.TeachingDiagrams.render({...D.guide.diagram.visual,...patch}),null);
});
test('Editing the guide while its save is pending prevents the outdated diagram from opening',async()=>{
 const c=runtime(),api=enter(c),p=support(c),d=deferred();c.Store.flush=()=>d.promise;open(c,p);await tick();c.SCIENCE_GUIDES.guides[kid].diagram.description+=' changed';d.resolve({ok:true});await tick();assert.equal(body(p).hidden,true);noAnswers(c,api);
});
(async()=>{let failed=0;for(const{name,run}of tests){try{await run();console.log('PASS '+name);}catch(e){failed++;console.error('FAIL '+name+'\n'+e.stack);}}if(failed)process.exitCode=1;})();
