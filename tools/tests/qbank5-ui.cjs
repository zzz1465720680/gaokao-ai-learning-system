#!/usr/bin/env node
/* P2.5 任务 7a 验收：五科真题储备库前端接入（docs/25 §7a）。
 * Node VM 零依赖：两库全局名隔离、适配器查询与构建索引一致、
 * 副知识点 secondary_ids 索引回归（2026-11-13 修复）、origin 标签、index.html 接线。
 * 运行：node tools/tests/qbank5-ui.cjs */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const root = path.join(__dirname, '..', '..');
let passed = 0;
function ok(cond, msg) { assert.ok(cond, msg); passed += 1; console.log('  ✅ ' + msg); }

function loadInto(ctx, rel) {
  vm.runInContext(fs.readFileSync(path.join(root, rel), 'utf8'), ctx, { filename: rel });
}
function makeCtx() {
  const sandbox = {};
  sandbox.window = sandbox;
  return vm.createContext(sandbox);
}

console.log('== 7a-1 两库全局名隔离 ==');
const ctx = makeCtx();
loadInto(ctx, 'js/data/questionBank.js');
loadInto(ctx, 'js/data/questionBank5.js');
loadInto(ctx, 'js/core/qbank5.js');
const sb = ctx;
ok(sb.QUESTION_BANK && sb.QUESTION_BANK5, '英语 QUESTION_BANK 与五科 QUESTION_BANK5 同时存在');
ok(sb.QUESTION_BANK !== sb.QUESTION_BANK5, '两库是不同对象，未互相覆盖');
ok(sb.QUESTION_BANK.questions.length === 303, '英语旧题库 303 题未被触碰');
ok(sb.QBank5 && sb.QBank5.available(), 'QBank5 适配器可用');

console.log('== 7a-2 适配器计数与构建数据一致 ==');
const data = sb.QUESTION_BANK5;
ok(data.questions.every(q => q.id && q.origin), '生成物无旧格式混入（每题都有 id 与 origin，解耦红线）');
const diskCount = ['physics', 'chemistry', 'biology', 'math', 'english'].reduce((sum, sid) => {
  const dir = path.join(root, 'content', 'question_bank', sid);
  if (!fs.existsSync(dir)) return sum;
  return sum + fs.readdirSync(dir).filter(f => f.endsWith('.json')).reduce((s, f) => {
    const mod = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    return s + ((mod && Array.isArray(mod.questions)) ? mod.questions.length : 0);
  }, 0);
}, 0);
ok(data.questions.length === diskCount && diskCount >= 479,
  '五科库只含规范条目 ' + data.questions.length + ' 题（与 content/question_bank 磁盘源一致，不融合英语旧库）');
ok(sb.QBank5.count() === data.questions.length, 'count() 与数据层一致（' + data.questions.length + '）');
const stats = sb.QBank5.stats();
ok(stats.sourced === data.questions.filter(q => q.origin === 'sourced').length, 'sourced 计数一致（' + stats.sourced + '）');
ok(stats.original === data.questions.filter(q => q.origin === 'original').length, 'original 计数一致（' + stats.original + '）');
['physics', 'chemistry', 'biology', 'math', 'english'].forEach(sid => {
  const expect = data.questions.filter(q => q.subject === sid).length;
  ok(sb.QBank5.bySubject(sid).length === expect, 'bySubject(' + sid + ') = ' + expect);
});

console.log('== 7a-3 副知识点索引回归（secondary_ids 必须进索引） ==');
const withSec = data.questions.find(q => Array.isArray(q.secondary_ids) && q.secondary_ids.length);
ok(!!withSec, '数据层存在带 secondary_ids 的题');
const secKid = withSec.secondary_ids[0];
const viaIdx = sb.QBank5.byKnowledge(withSec.subject, secKid);
ok(viaIdx.some(q => q.id === withSec.id), 'byKnowledge 经倒排索引命中副知识点 ' + secKid + '（' + withSec.id + '）');
ok(data.indexes.by_knowledge[secKid] && data.indexes.by_knowledge[secKid].indexOf(withSec.id) >= 0,
  '构建索引本身包含该副知识点（构建器 bug 回归）');

console.log('== 7a-4 索引缺失时回退全扫描 ==');
const ctx2 = makeCtx();
loadInto(ctx2, 'js/data/questionBank5.js');
delete ctx2.QUESTION_BANK5.indexes;
loadInto(ctx2, 'js/core/qbank5.js');
const fallback = ctx2.QBank5.byKnowledge(withSec.subject, secKid);
ok(fallback.some(q => q.id === withSec.id), '无索引时回退扫描仍命中副知识点');

console.log('== 7a-5 byPaper 与 origin 标签 ==');
const paperId = '2024-fujian-gaokao-physics';
const expectPaper = data.questions.filter(q => q.raw_paper_id === paperId);
ok(sb.QBank5.byPaper(paperId).length === expectPaper.length, 'byPaper(' + paperId + ') = ' + expectPaper.length);
const sourced = data.questions.find(q => q.origin === 'sourced');
const original = data.questions.find(q => q.origin === 'original');
ok(sb.QBank5.originOf(sourced) === '真题', 'sourced → 真题标签');
ok(sb.QBank5.originOf(original) === '原创', 'original → 原创标签');
const official = data.questions.find(q => q.origin === 'sourced' && q.answer_source === 'official');
if (official) { ok(sb.QBank5.answerSourceOf(official) === '官方答案', 'official → 官方答案标签'); }

console.log('== 7a-6 index.html 接线 ==');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const iEng = html.indexOf('js/data/questionBank.js?');
const iFive = html.indexOf('js/data/questionBank5.js?');
const iAdapter = html.indexOf('js/core/qbank5.js?');
ok(iEng >= 0 && iFive > iEng, 'questionBank5.js 在英语库之后加载（数据段）');
ok(iAdapter > iFive, 'qbank5.js 适配器在数据之后加载');
ok(html.indexOf('js/data/questionBank.js?v=20260920-2') >= 0, '英语库缓存串未被改动');

console.log('\n[qbank5-ui] 全部通过：' + passed + ' 项断言。');
console.log('边界：浏览器 UI / 原生 IndexedDB / 真机未验；补习换题池默认未接入。');