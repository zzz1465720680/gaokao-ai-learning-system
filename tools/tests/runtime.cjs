const fs = require('fs');
const vm = require('vm');
const path = require('path');
const crypto=require('crypto');
const root=path.resolve(__dirname,'../..');
const out=path.join(require('os').tmpdir(),'gaokao-audit-remediation');fs.mkdirSync(out,{recursive:true});

const scriptCache = new Map();
const staticDataCache = new Map();
// 部分回归测试会临时删除/改写 TASK_CONTRACTS 顶层键，按沙箱浅拷贝防止失败路径污染后续用例
const SHALLOW_COPY_KEYS = new Set(['TASK_CONTRACTS']);

function loadStaticData(rel) {
  let cached = staticDataCache.get(rel);
  if (cached !== undefined) return cached;
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    staticDataCache.set(rel, null);
    return null;
  }
  const raw = fs.readFileSync(full, 'utf8');
  let entries = null;
  // 静态 js/data/*.js 走 JSON.parse 快速通道，仅解析一次并在沙箱间只读共享，避免 V8 反复编译大对象字面量导致内存膨胀
  const head = raw.slice(0, 512);
  const mWin = head.match(/^(?:\s|\/\*[\s\S]*?\*\/|\/\/[^\n]*\n)*window\.([A-Z0-9_]+)\s*=\s*/);
  if (mWin) {
    const body = raw.slice(mWin[0].length).trim().replace(/;\s*$/, '');
    try {
      entries = { [mWin[1]]: JSON.parse(body) };
    } catch (_) {}
  }
  if (!entries) {
    const mVar = head.match(/var\s+([A-Z0-9_]+)\s*=\s*/);
    if (mVar) {
      const start = mVar.index + mVar[0].length;
      const tailMarker = raw.lastIndexOf('if (typeof module');
      if (tailMarker > start) {
        const body = raw.slice(start, tailMarker).trim().replace(/;\s*$/, '');
        try {
          entries = { [mVar[1]]: JSON.parse(body) };
        } catch (_) {}
      }
    }
  }
  if (!entries) {
    const tmp = {};
    tmp.window = tmp;
    tmp.global = tmp;
    tmp.self = tmp;
    vm.runInNewContext(raw, tmp, { filename: rel });
    entries = {};
    for (const k of Object.keys(tmp)) {
      if (k !== 'window' && k !== 'global' && k !== 'self') entries[k] = tmp[k];
    }
  }
  staticDataCache.set(rel, entries);
  return entries;
}

function runScriptCached(ctx, rel) {
  if (rel.startsWith('js/data/')) {
    const dataEntries = loadStaticData(rel);
    if (dataEntries) {
      for (const k of Object.keys(dataEntries)) {
        const v = dataEntries[k];
        ctx[k] = (SHALLOW_COPY_KEYS.has(k) && v && typeof v === 'object' && !Array.isArray(v))
          ? Object.assign({}, v)
          : v;
      }
    }
    return;
  }
  let script = scriptCache.get(rel);
  if (script === undefined) {
    const full = path.join(root, rel);
    script = fs.existsSync(full) ? new vm.Script(fs.readFileSync(full, 'utf8'), { filename: rel }) : null;
    scriptCache.set(rel, script);
  }
  if (script) script.runInContext(ctx);
}

function makeRuntime(sourceMap) {
  const mem={};
  const ctx={console,setTimeout:()=>0,clearTimeout:()=>{},Date,Math,JSON,Promise,Map,Set,AbortController,
    localStorage:{getItem:k=>mem[k]||null,setItem:(k,v)=>{mem[k]=v},removeItem:k=>delete mem[k]},
    document:{}, location:{protocol:'http:',hostname:'127.0.0.1'},navigator:{}};
  ctx.window=ctx;vm.createContext(ctx);
  ['js/data/course.js','js/data/dailyPlans.js','js/data/knowledgeBase.js','js/data/questionBank.js','js/data/sources.js',
   'js/core/store.js','js/core/engine.js','js/core/review_policy.js','js/core/question_engine.js','js/core/lesson_contract.js','js/data/wordList.js','js/data/wordList3500.js','js/data/learningMaterials.js','js/data/taskContracts.js','js/core/curriculum_runtime.js','js/data/courseContent.js','js/core/course_content.js','js/core/lesson.js'].forEach(f=>{
    if (sourceMap) {
      if (!(f in sourceMap)) return;
      vm.runInContext(sourceMap[f], ctx, { filename: f });
      return;
    }
    runScriptCached(ctx, f);
  });
  return {ctx,mem};
}

module.exports={makeRuntime,root,out,loadStaticData,runScriptCached};

