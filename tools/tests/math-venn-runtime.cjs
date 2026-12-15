/* Actual scripts with synthetic local storage/DOM, not browser or native IndexedDB. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runtime,clone,open,body,tick,deferred}=require('./recovery-dom-runtime.cjs');
const D=JSON.parse(fs.readFileSync(path.join(__dirname,'../content/math_venn_revision.json'),'utf8')),kid=D.knowledge_id,qid='Q-MATH-LOGIC-0003-TE-02';
const tests=[],test=(name,run)=>tests.push({name,run});
function enter(c){c.LearningUI.openCourse('math',kid);return c.SubjectLearning.get('math');}
function guard(c){return c.document.querySelector('.science-reused-example>details');}
function support(c){return [...c.document.querySelectorAll('details')].find(n=>n.firstElementChild.textContent.startsWith('展开深讲要点与图解'));}
function select(c,api,index){assert.ok(api.setTeaching(kid,{example:index},api.context(kid).round).ok);c.App.rerender();}
function press(c,node,label){const button=[...node.querySelectorAll('button')].find(x=>x.textContent===label);assert.ok(button,label);button.dispatchEvent(new c.Event('click'));}
function noMastery(c,api){assert.equal(Object.keys(api.context(kid).responses).length,0);assert.equal(c.Store.get().question_attempts.length,0);assert.equal(Object.keys(c.Store.get().masteryEvidence).length,0);}
test('Original source examples retain exact objects and indices while the two added deep examples are reachable',()=>{
 const c=runtime(),g=c.SCIENCE_GUIDES.guides[kid],api=c.SubjectLearning.get('math');delete c.SCIENCE_GUIDES.guides[kid];const old=clone(api.examples(kid));c.SCIENCE_GUIDES.guides[kid]=g;
 assert.equal(old.length,2);assert.deepEqual(clone(api.examples(kid).slice(0,2)),old);assert.deepEqual(api.examples(kid).map(x=>x.key).join(','),'source:0,source:1,guide:0,guide:1');enter(c);
 const options=[...c.document.querySelector('select[aria-label="选择完整示范"]').options];assert.equal(options.length,4);
 select(c,api,2);assert.ok(guard(c));select(c,api,3);assert.equal(guard(c),null);assert.equal(c.document.querySelector('.worked-example h3').textContent,g.examples[1].title);noMastery(c,api);
});
test('A saved pre-extension source index survives reload with old notes, drafts, answers and complete history',async()=>{
 const old=runtime(),api=old.SubjectLearning.get('math');delete old.SCIENCE_GUIDES.guides[kid];const expected=clone(api.examples(kid)[1]);const ctx=api.context(kid),ids=api.questionIds(kid);
 ctx.history=[{round:0,reflection:'以前的复盘',responses:{old:{value:'原作答'}}}];ctx.reflection='集合笔记';ctx.drafts[ids[0]]='旧草稿';ctx.responses[ids[1]]={value:'原来提交的答案',review:'again',correct:null};assert.ok(api.setTeaching(kid,{example:1},ctx.round).ok);await old.Store.flush();const saved=clone(api.context(kid));
 const c=runtime({mem:old.mem}),next=enter(c);assert.equal(next.context(kid).teaching.example,1);assert.deepEqual(clone(next.examples(kid)[1]),expected);assert.deepEqual(clone(next.context(kid)),saved);assert.equal(c.document.querySelector('.worked-problem').textContent,expected.example.problem);
});
test('Per-example references expose only the symbolic-answer example and keep the new number case independent of old questions',async()=>{
 const c=runtime(),api=enter(c),items=api.examples(kid);assert.deepEqual(clone(items[2].questionIds),[qid]);assert.deepEqual(clone(items[3].questionIds),[]);assert.equal(items[3].reviewDeclared,false);
 select(c,api,3);assert.equal(guard(c),null);assert.equal(Object.keys(api.context(kid).exposures).length,0);assert.equal(api.context(kid).referenceViews.length,0);
 select(c,api,2);const panel=guard(c),d=deferred();c.Store.flush=()=>d.promise;open(c,panel);await tick();assert.equal(body(panel).hidden,true);d.resolve({ok:true});await tick();assert.equal(body(panel).hidden,false);assert.deepEqual(Object.keys(api.context(kid).exposures),[qid]);assert.deepEqual(clone(api.context(kid).referenceViews[0].questionIds),[qid]);noMastery(c,api);
});
test('The complete support graph waits for exact TE-02 exposure and retains its material snapshot',async()=>{
 const c=runtime(),api=enter(c),panel=support(c),d=deferred();assert.ok(panel);assert.equal(body(panel).hidden,true);c.Store.flush=()=>d.promise;open(c,panel);await tick();assert.equal(body(panel).hidden,true);d.resolve({ok:true});await tick();assert.equal(body(panel).hidden,false);assert.ok(body(panel).querySelector('[data-universe-boundary="U"]'));
 assert.deepEqual(Object.keys(api.context(kid).exposures),[qid]);const view=api.context(kid).referenceViews.find(v=>v.source==='guide-support:'+kid);assert.ok(view);assert.deepEqual(clone(view.materialSnapshot),clone(c.SCIENCE_GUIDES.guides[kid]));noMastery(c,api);
});
test('Failed async reference saves keep both example and diagram hidden and allow a later retry',async()=>{
 for(const kind of ['example','support']){const c=runtime(),api=enter(c);if(kind==='example')select(c,api,2);const panel=kind==='example'?guard(c):support(c);c.Store.flush=async()=>({ok:false,reason:'Injected failure'});open(c,panel);await tick();assert.equal(body(panel).hidden,true);assert.equal(panel.open,false);c.Store.flush=async()=>({ok:true});open(c,panel);await tick();assert.equal(body(panel).hidden,false);assert.deepEqual(Object.keys(api.context(kid).exposures),[qid]);noMastery(c,api);}
});
test('Leaving while exposure is pending never reveals a detached old example or diagram',async()=>{
 for(const kind of ['example','support']){const c=runtime(),api=enter(c);if(kind==='example')select(c,api,2);const panel=kind==='example'?guard(c):support(c),d=deferred();c.Store.flush=()=>d.promise;open(c,panel);await tick();c.LearningUI.openCourse('math','MATH-LOGIC-0002');d.resolve({ok:true});await tick();assert.equal(panel.isConnected,false);assert.equal(body(panel).hidden,true);}
});
test('Malformed or foreign per-example mappings fail closed even on the otherwise unguarded second example',async()=>{
 for(const bad of [null,[],[[],['foreign']],[[qid]],'bad',[[],{}]]){const c=runtime(),g=c.SCIENCE_GUIDES.guides[kid];g.example_review_question_ids=bad;const api=enter(c);select(c,api,3);const panel=guard(c);assert.ok(panel);open(c,panel);await tick();assert.equal(body(panel).hidden,true);assert.equal(panel.open,false);assert.equal(Object.keys(api.context(kid).exposures).length,0);assert.equal(api.context(kid).referenceViews.length,0);}
});
test('Guides without the new metadata retain global reference mapping and their original guide-first order',()=>{
 const c=runtime(),api=c.SubjectLearning.get('chemistry'),id='CHEM-ORGC-0033',g=c.SCIENCE_GUIDES.guides[id];assert.equal(g.example_review_question_ids,undefined);const rows=api.examples(id);assert.equal(rows[0].key,'guide:0');assert.equal(rows[1].key,'guide:1');for(const row of rows.slice(0,2))assert.deepEqual(clone(row.questionIds).sort(),clone(g.review_question_ids).sort());
});
test('A failed synchronous position save rolls back the old selection; a successful retry reaches the deep example',async()=>{
 const c=runtime(),api=enter(c);select(c,api,1);const before=clone(api.context(kid));c.failWrites(true);const result=api.setTeaching(kid,{example:2},api.context(kid).round);assert.equal(result.ok,false);assert.deepEqual(clone(api.context(kid)),before);c.App.rerender();assert.equal(guard(c),null);c.failWrites(false);select(c,api,2);assert.ok(guard(c));assert.equal(api.context(kid).teaching.example,2);
});
test('Async selection failure keeps the old displayed example with a retry control and does not reveal the guarded answer',async()=>{
 const c=runtime(),api=enter(c);select(c,api,1);const oldText=c.document.querySelector('.worked-example').textContent;let picker=c.document.querySelector('select[aria-label="选择完整示范"]');c.Store.flush=async()=>({ok:false,reason:'Injected flush failure'});[...picker.options].forEach(o=>{o.selected=false;});picker.options[2].selected=true;picker.dispatchEvent(new c.Event('change'));await tick();assert.equal(c.document.querySelector('.worked-example').textContent,oldText);assert.ok(c.document.querySelector('.science-save-status[role="alert"]').textContent.includes('未保存'));assert.equal(Object.keys(api.context(kid).exposures).length,0);
 c.Store.flush=async()=>({ok:true});press(c,c.document,'重试保存当前记录');await tick();assert.ok(guard(c));assert.equal(body(guard(c)).hidden,true);assert.equal(api.context(kid).teaching.example,2);noMastery(c,api);
});
test('All sixteen controls show correct regions, selected text and totals without writing learning state',()=>{
 const c=runtime(),node=c.TeachingDiagrams.render(D.guide.diagram.visual),v=D.guide.diagram.visual;assert.ok(node);c.document.getElementById('view').append(node);const before=clone(c.Store.get());
 for(const m of v.models){press(c,node,m.label);for(const op of v.operations){press(c,node,op.label);const svg=node.querySelector('svg'),regions=[...svg.querySelectorAll('[data-venn-region]')];assert.equal(svg.getAttribute('data-venn-model'),m.key);assert.equal(svg.getAttribute('data-venn-operation'),op.key);assert.equal(regions.length,4);assert.ok(svg.querySelector('[data-universe-boundary="U"]'));regions.forEach((r,i)=>{assert.equal(r.getAttribute('data-selected'),String(op.mask[i]));assert.equal(r.textContent.includes('✓'),op.mask[i]);assert.ok(r.textContent.includes(v.region_names[i]));});
 const picked=m.regions.filter((_,i)=>op.mask[i]),text=op.key==='all-regions'?'全集合计'+m.universe_size:m.mode==='counts'?'选中区域合计：'+picked.reduce((a,b)=>a+b,0)+'人':'选中元素：{'+picked.flat().sort((a,b)=>a-b).join(', ')+'}';assert.ok(svg.textContent.includes(text),text);assert.ok(svg.textContent.includes('图形面积不表示'));}}
 assert.deepEqual(clone(c.Store.get()),before);assert.equal(node.querySelectorAll('svg').length,1);
});
test('Invalid Venn visual inputs fall back rather than show a misleading empty diagram',()=>{
 const c=runtime();for(const bad of [{},{models:[]}, {...clone(D.guide.diagram.visual),operations:[{mask:[true]}]}, {...clone(D.guide.diagram.visual),models:[{mode:'counts',regions:[-1,2,3,4]}]}])assert.equal(c.TeachingDiagrams.render({...bad,kind:'set-venn-regions'}),null);
});
(async()=>{let failed=0;for(const{name,run}of tests){try{await run();console.log('PASS '+name);}catch(e){failed++;console.error('FAIL '+name+'\n'+e.stack);}}if(failed)process.exitCode=1;})();
