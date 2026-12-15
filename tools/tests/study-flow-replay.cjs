'use strict';

/*
 * 六科日计划容量实验。只操作 runtime.cjs 的内存状态，串行运行。
 * 每个完成轮次用一道合成题代表独立作答，既不读真实作答，也不测判分和迁移。
 * 几种选取方式都只使用当日计划已有任务，不改 StudyFlow 的排程实现。
 */
const assert = require('node:assert/strict');
const { makeRuntime, runScriptCached } = require('./runtime.cjs');
const { ctx } = makeRuntime();
for (const file of [
  'data/physics', 'data/math', 'data/chemistry', 'data/biology', 'data/chinese',
  'data/subjectConnections', 'data/unifiedLessons', 'data/reviewBriefs',
  'core/exam_methods', 'core/subjects', 'core/review_selector', 'data/questionBank5', 'core/qbank5',
  'core/papers', 'data/physicsChecks', 'core/learning_checks', 'core/remediation', 'core/study_flow'
]) runScriptCached(ctx, 'js/' + file + '.js');

const subjects = ['chinese', 'math', 'english', 'physics', 'chemistry', 'biology'];
const flow = ctx.StudyFlow;
const policy = ctx.ReviewPolicy;
const period = 28;
const weekly = [60, 60, 30, 60, 60, 90, 30];
const start = new Date(2026, 11, 12, 12);
let clock = start.getTime();
ctx.Date = class extends Date {
  constructor(...args) { super(...(args.length ? args : [clock])); }
  static now() { return clock; }
};
assert.ok(ctx.UNIFIED_LESSONS && ctx.REVIEW_BRIEFS && flow && policy, '缺少课程或调度模块');
const sum = rows => rows.reduce((a, item) => a + item.minutes, 0);
const dateValue = day => Date.parse(day + 'T00:00:00Z');

// 按知识点与轮次生成固定结果。相同情景中同课同轮的假定结果不随策略改变。
function finish(item, seed) {
  if (item.kind === 'english-material') {
    assert.ok(ctx.CourseContent.selfCheck('M:' + item.ref, 'read', item.round).ok);
    assert.ok(flow.done(item), '篇章阅读没有计入当天完成');
    return;
  }
  const { kid, round, subject } = item;
  const english = subject === 'english';
  const api = english ? null : ctx.SubjectLearning.get(subject);
  const contexts = english ? ctx.Store.get().contentLearning.contexts : api.state().contexts;
  const key = english ? 'K:' + kid : kid;
  const before = contexts[key];
  assert.equal(round, (before ? before.round : 0) + 1, '轮次不连续 ' + kid);
  if (round === 1 && api) assert.equal(api.prerequisites(kid).length, 0, '先修缺失 ' + kid);
  const hash = Array.from(kid + '-' + round).reduce(
    (n, ch) => (Math.imul(n, 31) + ch.charCodeAt(0)) >>> 0, seed);
  const q = { id: kid + '-probe-' + round, knowledge_id: kid };
  const current = {
    id: kid, round, readDone: true, completedAt: new ctx.Date().toISOString(),
    history: before ? before.history.concat({ ...before, history: undefined }) : [],
    reviewQuestions: round === 1 ? [] : [q],
    responses: { [q.id]: { correct: seed === null || hash % 5 !== 0, snapshot: q, graded: true, reviewExposure: 'unseen' } }
  };
  const schedule = policy.computeNextSchedule(subject, kid, current, {
    baseDay: flow.today(), isUnified: !!ctx.UNIFIED_LESSONS.lessons[kid]
  });
  current.dueDate = schedule.dueDate;
  if (schedule.cooldownMeta) current.cooldownMeta = schedule.cooldownMeta;
  contexts[key] = current;
  assert.ok(flow.done(item, flow.today()), '无法回读完成状态 ' + kid);
}

// 保持同科新课先后关系。独立复习已学过的课时，可越过同科未开始的新课。
function pick(rows, remaining, mode, day, last) {
  if (mode === '顺序') return rows[0].minutes <= remaining ? 0 : -1;
  const protect = mode === '保复习再轮转';
  const reserve = protect ? sum(rows.filter(flow.isReview)) : 0;
  const seen = new Set();
  const pool = [];
  rows.forEach((x, index) => {
    const first = !seen.has(x.subject);
    seen.add(x.subject);
    const review = flow.isReview(x);
    if (!first && !(protect && review)) return;
    if (x.minutes + (review ? 0 : reserve) > remaining) return;
    const gap = day - last[subjects.indexOf(x.subject)];
    const lag = x.overdueDays || 0;
    let rank = [index];
    if (mode === '按科轮转') {
      rank = [lag >= 3 ? 0 : 1, gap >= 3 ? 0 : 1, review ? 0 : 1, -gap, index];
    }
    if (protect) {
      rank = [lag >= 2 ? 0 : 1, lag >= 2 ? -lag : 0,
        gap >= 4 ? 0 : 1, gap >= 4 ? -gap : 0, review ? 0 : 1, -lag, -gap, index];
    }
    pool.push({ index, rank });
  });
  pool.sort((a, b) => {
    for (let i = 0; i < a.rank.length; i++) {
      if (a.rank[i] !== b.rank[i]) return a.rank[i] - b.rank[i];
    }
    return 0;
  });
  return pool.length ? pool[0].index : -1;
}

function replay(mode, seed, fixed) {
  clock = start.getTime();
  ctx.Store.resetAll();
  const enabled = Array.from(flow.state().preferences.subjects);
  assert.deepEqual(enabled.slice().sort(), subjects.slice().sort(), '实验要求启用六科');
  const last = subjects.map(() => -1);
  const counts = subjects.map(() => 0);
  let longest = 0, fresh = 0, worst = 0, total = 0, lateDays = 0;
  for (let day = 0; day < period; day++) {
    const today = new Date(start);
    today.setDate(start.getDate() + day);
    clock = today.getTime();
    const cap = fixed || weekly[day % weekly.length];
    const result = flow.generate(360, enabled, 'normal');
    assert.ok(result.ok, result.reason);
    const rows = Array.from(result.plan.items);
    assert.ok(rows.every(x => x.round && x.minutes > 0 && (x.kind === 'english-material' ? x.ref :
      x.kid && ['english-course', 'subject', 'physics'].includes(x.kind))), '出现未知任务，需更新实验模型');
    assert.ok(sum(rows) <= result.plan.budget, '计划超出预算');
    let spent = 0;
    while (rows.length) {
      const index = pick(rows, cap - spent, mode, day, last);
      if (index < 0) break;
      const item = rows.splice(index, 1)[0];
      const si = subjects.indexOf(item.subject);
      assert.ok(si >= 0);
      finish(item, seed);
      if (item.kind !== 'english-material' && item.round === 1) fresh++;
      spent += item.minutes;
      longest = Math.max(longest, day - last[si] - 1);
      last[si] = day;
      counts[si]++;
    }
    assert.ok(spent <= cap, '超出当天可用分钟');
    total += spent;
    const due = flow.englishDue().map(x => x.context).concat(
      ctx.SubjectLearning.all().flatMap(api => api.due()));
    for (const x of due) {
      const delay = (dateValue(flow.today()) - dateValue(x.dueDate)) / 86400000;
      worst = Math.max(worst, delay);
      if (delay >= 3) lateDays++;
    }
  }
  longest = Math.max(longest, ...last.map(d => period - 1 - d));
  return [fixed || '变动', seed ?? '全对', mode, counts.join('/'), fresh,
    counts.reduce((a, b) => a + b, 0), longest, total, lateDays, worst];
}

console.log('容量\t种子\t执行方式\t语/数/英/物/化/生\t首学\t总完成\t最长断科天数\t累计预计分钟\t逾期至少三天的课日\t最久逾期天数');
for (const [fixed, seeds] of [[60, [null]], [90, [null]], [0, [0, 1, 2, 3, 4]]]) {
  for (const seed of seeds) {
    for (const mode of ['顺序', '可跳过', '按科轮转', '保复习再轮转']) {
      console.log(replay(mode, seed, fixed).join('\t'));
    }
  }
}
