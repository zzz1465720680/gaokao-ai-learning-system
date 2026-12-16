// 教学数据原文、题目顺序和按课加载生命周期的回归门禁。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const same = (a, b, label) => assert.equal(JSON.stringify(a), JSON.stringify(b), label);
const setup = exports => { const s = {...exports}; s.window = s; return vm.createContext(s); };
const run = (ctx,f) => vm.runInContext(read(f),ctx,{filename:f});

async function main() {
  const old = setup({});
  const boot = setup({Promise,setTimeout,clearTimeout});
  run(old,'js/data/unifiedLessons.js');
  run(old,'js/data/questionBank5.js');
  for (const f of ['scienceGuideSeed','scienceBaseModuleManifest','scienceModuleManifest']) run(old,'js/data/'+f+'.js');
  run(old,'js/core/science-guide-modules.js');
  for (const x of old.SCIENCE_BASE_MODULE_MANIFEST.modules.concat(old.SCIENCE_MODULE_MANIFEST.modules)) run(old,x.path);
  run(old,'js/core/science-guide-modules-finish.js');
  assert.equal(old.SCIENCE_GUIDE_MODULE_STATUS.state,'ready');

  run(boot,'js/data/studyCatalog.js');
  same(boot.UNIFIED_LESSONS.question_index,old.UNIFIED_LESSONS.question_index,'稳定题目 ID、解析及历史查询');
  same(boot.UNIFIED_LESSONS.routed_questions,old.UNIFIED_LESSONS.routed_questions,'跨课路由不变');
  same(boot.UNIFIED_LESSONS.curriculum,old.UNIFIED_LESSONS.curriculum,'课程顺序与先修关系不变');
  same(boot.SCIENCE_GUIDES.meta,old.SCIENCE_GUIDES.meta,'科学包汇总元数据不变');
  assert.equal(boot.QUESTION_BANK5,undefined,'启动不能加载整库');
  const newMeta = Object.keys(boot.UNIFIED_LESSONS.lessons);
  same(newMeta,Object.keys(old.UNIFIED_LESSONS.lessons),'保留全部新课的目录可见性');
  assert.ok(newMeta.every(id=>!boot.UNIFIED_LESSONS.lessons[id].sections),'首屏索引不能留全文');

  const index = boot.STUDY_PACK_INDEX.versions;
  const seen = new Set();
  let active;
  const scan = setup({StudyPacks:{register:(kid,v,packet)=>{
    assert.equal(kid,active);
    assert.equal(v,index[kid]);
    assert.ok(!seen.has(kid),'重复课程包');
    seen.add(kid);
    if (packet.lesson) same(packet.lesson,old.UNIFIED_LESSONS.lessons[kid],kid+' 正课原文');
    else assert.equal(old.UNIFIED_LESSONS.lessons[kid],undefined,kid+' 未漏分新课');
    if (packet.guide) same(packet.guide,old.SCIENCE_GUIDES.guides[kid],kid+' 旧课原文以及插件指纹');
    else assert.equal(old.SCIENCE_GUIDES.guides[kid],undefined,kid+' 未漏分旧课');
    const idx=old.QUESTION_BANK5.indexes;
    same(packet.linked,idx.by_knowledge[kid]||[],kid+' 直接范围的完整题序');
    same(packet.unlocked,idx.by_unlock[kid]||[],kid+' 跨知识点解锁题序');
    const expected=[...new Set([...packet.linked,...packet.unlocked])].map(qid=>old.QUESTION_BANK5.by_id[qid]);
    same(packet.bank,expected,kid+' 题库切片等于整库投影');
  }}});
  for (const kid of Object.keys(index)) { active=kid; run(scan,'js/data/study-packs/'+kid+'.js'); }
  const totalKeys=new Set([...Object.keys(old.UNIFIED_LESSONS.lessons),...Object.keys(old.SCIENCE_GUIDES.guides),
    ...Object.keys(old.QUESTION_BANK5.indexes.by_knowledge),...Object.keys(old.QUESTION_BANK5.indexes.by_unlock)]);
  assert.equal(seen.size,totalKeys.size,'不漏目录中的任何课程');
  assert.ok([...totalKeys].every(k=>seen.has(k)));
  console.log('PASS 目录、全文、旧课插件、完整题库切片逐项等值');

  const waits = [];
  const head = {
    appendChild: node => { node.parentNode=head; waits.push(node); },
    removeChild: node => { node.parentNode=null; }
  };
  boot.document={head,createElement:()=>({setAttribute(){}}),querySelectorAll:()=>[]};
  boot.location={protocol:'file:'};
  const ui={physicsLesson:'PHY-EXP-0001',contentContext:'K:GRAM-0001'};
  boot.Store={get:()=>({ui})};
  run(boot,'js/core/study_packs.js');
  run(boot,'js/core/qbank5.js');
  run(boot,'js/core/lazy_data.js');
  const pack=boot.StudyPacks;
  const lazy=boot.LazyData;
  const kid='PHY-EXP-0001', other='GRAM-0001';
  let n=0;
  function deliver(id, bad=false) {
    const w=waits[n++];
    assert.match(w.src,new RegExp('/'+id+'\\.js\\?v=[0-9a-f]{20}$'));
    const file='js/data/study-packs/'+id+'.js';
    if (!bad) run(boot,file);
    else vm.runInContext(read(file).replace(index[id],'bad-version'),boot);
    w.onload();
  }
  lazy.prepareForPage('physicsStudy');
  assert.ok(lazy.missingKeysForPage('physicsStudy').includes('lesson:'+kid));
  assert.ok(!lazy.missingKeysForPage('physicsStudy').includes('questionBank5'));
  assert.ok(lazy.missingKeysForPage('topicTest').includes('questionBank5'));
  const go=pack.ensure(kid);
  assert.equal(pack.ensure(kid),go,'同课并发请求必须合并');
  lazy.prepareForPage('courseStudy');
  const next=pack.ensure(other);
  deliver(kid);
  assert.equal((await go).ok,false,'旧路由的回包不得把正文放回内存');
  deliver(other,true);
  assert.equal((await next).ok,false,'混合版本不能渲染半套课程');
  const retry=pack.ensure(other);
  deliver(other);
  assert.equal((await retry).ok,true);
  assert.ok(boot.UNIFIED_LESSONS.lessons[other].sections.length);
  same(boot.QBank5.byKnowledge('english',other),
    (old.QUESTION_BANK5.indexes.by_knowledge[other]||[]).map(id=>old.QUESTION_BANK5.by_id[id]),'按课题库路由');
  lazy.prepareForPage('today');
  assert.equal(pack.loaded(other),false);
  assert.equal(boot.UNIFIED_LESSONS.lessons[other].sections,undefined);
  assert.equal(boot.UNIFIED_LESSONS.lessons[other].title,old.UNIFIED_LESSONS.lessons[other].title);
  assert.equal((await pack.ensure('../index')).skipped,true);
  console.log('PASS 路由过期、未加载失败处理、重试、指纹、释放与完整题库入口');
}
main().catch(err=>{console.error(err);process.exitCode=1});
