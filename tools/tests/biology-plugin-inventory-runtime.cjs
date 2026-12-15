/* Synthetic identity/guard tests around actual core/renderer code. Not 632-course,
 * persisted-record, browser or native storage acceptance. Requires only Node. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),core=fs.readFileSync(path.join(root,'js/core/subjects.js'),'utf8');
const profiles=JSON.parse(core.match(/var biologyTrustedPackages = (.+);/)[1]);
const canonical=v=>Array.isArray(v)?'['+v.map(canonical).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':JSON.stringify(v);
function fingerprint(v){const raw=canonical(v);let h=2166136261;for(let i=0;i<raw.length;i++)h=Math.imul(h^raw.charCodeAt(i),16777619)>>>0;return raw.length+':'+h.toString(16).padStart(8,'0');}
function fixture(){const c={console,UI:{h:(...args)=>args},BIOLOGY_CONTENT:{cards:[],lessons:[],questions:{}},SCIENCE_GUIDES:{guides:{}},BIOLOGY_CONTENT_PLUGINS:{schema:'biology-content-runtime-v1',packages:{}}};c.window=c;c.global=c;
 for(const profile of profiles){const row={adapter:profile.adapter,contract:profile.contract,author_head:profile.author_head,knowledge_ids:[...profile.knowledge_ids],guide_fingerprints:{},source_fingerprints:{}};c.BIOLOGY_CONTENT_PLUGINS.packages[profile.id]=row;
  for(const kid of profile.knowledge_ids){const card={id:kid,what:'synthetic neutral card'},lesson={id:kid,title:'synthetic lesson'},qid=kid+'-fixture',question={id:qid,knowledge_id:kid,answer:'synthetic answer'};c.BIOLOGY_CONTENT.cards.push(card);c.BIOLOGY_CONTENT.lessons.push(lesson);c.BIOLOGY_CONTENT.questions[qid]=question;
   const slug=profile.id.replace(/-five$/,''),g={subject:'biology',knowledge_id:kid,review_question_ids:[qid],examples:[]};
   for(let i=0;i<2;i++){const e={};for(const stage of ['question','analysis','conclusion'])e['biology_'+stage+'_diagram']={kind:slug+'-stage',source:profile.contract,knowledge_id:kid,example_index:i,stage,asset:'assets/diagrams/'+slug+'-'+kid+'-e'+(i+1)+'-'+stage+'.svg',source_stage:'e'+(i+1)+'-'+stage,title:'synthetic '+stage,description:'synthetic neutral fixture',width:900};g.examples.push(e);}
   c.SCIENCE_GUIDES.guides[kid]=g;row.guide_fingerprints[kid]=fingerprint(g);row.source_fingerprints[kid]=fingerprint({card,lesson,questions:{[qid]:question}});
  }
 }
 vm.createContext(c);vm.runInContext(core.split('  var datasets =',1)[0]+'})(window);',c);
 const pages=fs.readFileSync(path.join(root,'js/ui/pages-physics.js'),'utf8'),start=pages.indexOf('  // BEGIN GENERATED BIOLOGY REQUIRED INVENTORY'),end=pages.indexOf('  function reading(',start);assert.ok(start>=0&&end>start);vm.runInContext(pages.slice(start,end)+'\nglobalThis.ready=biologyPackageReady;',c);
 vm.runInContext(fs.readFileSync(path.join(root,'js/ui/teaching-diagrams.js'),'utf8'),c);return c;
}
const ids=profiles.flatMap(p=>p.knowledge_ids),first=ids[0],second=profiles[profiles.length-1].knowledge_ids[0],secondName=profiles[profiles.length-1].id,tests=[];function test(name,run){tests.push({name,run});}
test('both package inventories and all descriptor stages validate',()=>{const c=fixture();for(const id of ids){assert.equal(c.ContentPackages.biologyRequired(id),true);assert.equal(c.ContentPackages.biologyValid(id),true);for(const e of c.SCIENCE_GUIDES.guides[id].examples)for(const stage of ['question','analysis','conclusion'])assert.ok(c.TeachingDiagrams.render(e['biology_'+stage+'_diagram']));}});
const corruptions={
 'missing complete registry':c=>c.BIOLOGY_CONTENT_PLUGINS=null,
 'missing old package':c=>delete c.BIOLOGY_CONTENT_PLUGINS.packages[profiles[0].id],
 'missing new package':c=>delete c.BIOLOGY_CONTENT_PLUGINS.packages[secondName],
 'unknown package':c=>c.BIOLOGY_CONTENT_PLUGINS.packages.unknown={},
 'unknown adapter':c=>c.BIOLOGY_CONTENT_PLUGINS.packages[secondName].adapter='import:evil',
 'wrong author head':c=>c.BIOLOGY_CONTENT_PLUGINS.packages[secondName].author_head='0'.repeat(40),
 'wrong contract':c=>c.BIOLOGY_CONTENT_PLUGINS.packages[secondName].contract='unknown',
 'duplicate cross-package identity':c=>c.BIOLOGY_CONTENT_PLUGINS.packages[secondName].knowledge_ids[0]=first,
 'reversed package order':c=>c.BIOLOGY_CONTENT_PLUGINS.packages=Object.fromEntries(Object.entries(c.BIOLOGY_CONTENT_PLUGINS.packages).reverse()),
 'missing fingerprint identity':c=>delete c.BIOLOGY_CONTENT_PLUGINS.packages[secondName].source_fingerprints[second]
};
for(const [label,mutate] of Object.entries(corruptions))test(label+' fails both identities closed',()=>{const c=fixture();mutate(c);for(const id of [first,second]){assert.equal(c.ContentPackages.biologyValid(id),false);assert.equal(c.ready('biology',id),false);assert.equal(c.TeachingDiagrams.render(c.SCIENCE_GUIDES.guides[id].examples[0].biology_question_diagram),null);}});
for(const id of [first,second])for(const [name,mutate]of Object.entries({guide:c=>c.SCIENCE_GUIDES.guides[id].examples[0].answer='changed',source:c=>c.BIOLOGY_CONTENT.questions[id+'-fixture'].answer='changed','missing guide':c=>delete c.SCIENCE_GUIDES.guides[id]}))test(id+' rejects '+name+' drift',()=>{const c=fixture();mutate(c);assert.equal(c.ContentPackages.biologyValid(id),false);assert.equal(c.ready('biology',id),false);});
test('missing and old API close both packages but preserve unrelated biology',()=>{for(const api of [null,{valid:()=>true}]){const c=fixture();c.ContentPackages=api;for(const id of [first,second]){assert.equal(c.ready('biology',id),false);assert.equal(c.TeachingDiagrams.render(c.SCIENCE_GUIDES.guides[id].examples[0].biology_question_diagram),null);}assert.equal(c.ready('biology','BIO-CELL-0001'),true);}});
test('direct modified diagram descriptor cannot use either package',()=>{const c=fixture();for(const id of [first,second]){const v={...c.SCIENCE_GUIDES.guides[id].examples[0].biology_question_diagram,description:'forged answer'};assert.equal(c.TeachingDiagrams.render(v),null);}});
for(const t of tests){t.run();console.log('PASS '+t.name);}console.log(tests.length+' synthetic inventory/guard tests passed; actual dataset and storage acceptance remain separate');
