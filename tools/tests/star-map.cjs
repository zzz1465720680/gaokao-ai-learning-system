/* P2.5 任务 7e 验收：掌握度星图（docs/25 §7e）。
 * 点亮口径（>=2 条首次独立客观证据且正确率 >=50%）、成就棘轮、活跃星/休眠占位、
 * 确定性布局、watcher 幂等收敛、启动补录、待回放庆祝、迁移自愈与导入 keep-local。
 * 运行：node tools/tests/star-map.cjs */
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const { makeRuntime, root, runScriptCached } = require('./runtime.cjs');
const results = [];
function runtime() {
  const c = makeRuntime().ctx; c.URL = URL;
  for (const name of ['data/physics', 'data/math', 'data/chemistry', 'data/biology', 'data/subjectConnections',
    'data/unifiedLessons', 'core/subjects', 'data/importedPapers', 'core/papers', 'data/physicsChecks', 'core/learning_checks',
    'core/remediation', 'core/study_flow', 'core/mastery', 'core/star_map'])
    runScriptCached(c, 'js/' + name + '.js');
  return c;
}
function test(name, run) { try { run(); results.push({ name, passed: true }); console.log('PASS', name); } catch (e) { results.push({ name, passed: false, error: e.stack }); console.error('FAIL', name, e.stack); } }
/* 统一 attempts 首答即独立（mastery.js Schema4 口径）；每题唯一 qid */
function attempt(c, sid, kid, qid, correct, at) {
  c.Store.get().attempts.push({ questionId: qid, knowledgeId: kid, subject: sid, correct, at: at || '2026-11-14T10:00:00Z' });
}
function lightUp(c, sid, kid) {
  attempt(c, sid, kid, kid + '-T1', true, '2026-11-14T10:00:00Z');
  attempt(c, sid, kid, kid + '-T2', true, '2026-11-14T10:01:00Z');
}
function activeKids(c, sid) {
  const lessons = c.UNIFIED_LESSONS.lessons;
  return Object.keys(lessons).filter(kid => lessons[kid].subject === sid);
}
function dormantKid(c, sid) {
  for (const ch of c.Subjects.chapters(sid))
    for (const sec of ch.sections || [])
      for (const kid of sec.lessonIds || [])
        if (!c.StarMap.isActive(sid, kid)) return kid;
  return null;
}

test('活跃星判定：新课全 active、旧课 dormant、UNIFIED_LESSONS 缺失 null-safe', () => {
  const c = runtime();
  assert.equal(c.StarMap.isActive('physics', 'PHY-MECH-0013'), true);
  assert.equal(c.StarMap.isActive('english', 'GRAM-0004'), true);
  assert.equal(c.StarMap.isActive('english', 'GRAM-0016'), true);
  const dk = dormantKid(c, 'math');
  assert.ok(dk, '数学骨架内存在未重写旧课');
  assert.equal(c.StarMap.isActive('math', dk), false);
  assert.equal(c.StarMap.isActive('physics', 'NO-SUCH-KID'), false);
  const saved = c.UNIFIED_LESSONS; c.UNIFIED_LESSONS = null;
  assert.equal(c.StarMap.isActive('physics', 'PHY-MECH-0013'), false);
  c.UNIFIED_LESSONS = saved;
  const five = ['english', 'math', 'physics', 'chemistry', 'biology'];
  const expectedActive = five.reduce((n, sid) => {
    const lessonMap = (c.UNIFIED_LESSONS && c.UNIFIED_LESSONS.lessons) || {};
    const ids = new Set();
    for (const ch of c.Subjects.chapters(sid)) for (const sec of ch.sections || []) for (const kid of sec.lessonIds || []) ids.add(kid);
    for (const kid of ids) if (lessonMap[kid]) n += 1;
    return n;
  }, 0);
  const total = five.reduce((n, sid) => n + activeKids(c, sid).length, 0);
  assert.ok(expectedActive >= 291, '五科活跃新课数不得低于基线 291');
  assert.equal(total, expectedActive, '活跃星总数必须与 UNIFIED_LESSONS 五科目录严格一致');
});

test('四态：dormant / dark / glimmer / lit', () => {
  const c = runtime();
  const dk = dormantKid(c, 'math');
  assert.equal(c.StarMap.state('math', dk), 'dormant');
  assert.equal(c.StarMap.state('physics', 'PHY-MECH-0013'), 'dark');
  attempt(c, 'physics', 'PHY-MECH-0013', 'Q-1', true);
  assert.equal(c.StarMap.state('physics', 'PHY-MECH-0013'), 'glimmer');
  attempt(c, 'physics', 'PHY-MECH-0013', 'Q-2', true);
  assert.equal(c.StarMap.state('physics', 'PHY-MECH-0013'), 'lit');
});

test('点亮阈值边界：2题1对=lit；2题0对/1题/3题1对=glimmer', () => {
  const c = runtime();
  attempt(c, 'physics', 'PHY-BASE-0001', 'A1', true); attempt(c, 'physics', 'PHY-BASE-0001', 'A2', false);
  assert.equal(c.StarMap.state('physics', 'PHY-BASE-0001'), 'lit', '50% 恰好达标');
  attempt(c, 'physics', 'PHY-BASE-0002', 'B1', false); attempt(c, 'physics', 'PHY-BASE-0002', 'B2', false);
  assert.equal(c.StarMap.state('physics', 'PHY-BASE-0002'), 'glimmer', '0% 有证据未达标');
  attempt(c, 'physics', 'PHY-BASE-0003', 'C1', true);
  assert.equal(c.StarMap.state('physics', 'PHY-BASE-0003'), 'glimmer', '单样本');
  attempt(c, 'physics', 'PHY-BASE-0004', 'D1', true); attempt(c, 'physics', 'PHY-BASE-0004', 'D2', false); attempt(c, 'physics', 'PHY-BASE-0004', 'D3', false);
  assert.equal(c.StarMap.state('physics', 'PHY-BASE-0004'), 'glimmer', '33% 未达标');
});

test('成就棘轮：点亮后正确率被稀释仍 lit，台账不删', () => {
  const c = runtime();
  lightUp(c, 'physics', 'PHY-MECH-0013');
  c.Store.save(true);
  assert.ok(c.Store.get().starMap.celebrated['PHY-MECH-0013'], '台账已记录');
  attempt(c, 'physics', 'PHY-MECH-0013', 'X1', false); attempt(c, 'physics', 'PHY-MECH-0013', 'X2', false); attempt(c, 'physics', 'PHY-MECH-0013', 'X3', false);
  c.Store.save(true);
  assert.equal(c.Mastery.byKnowledge('physics', 'PHY-MECH-0013').accuracy, 40, '实时正确率已稀释');
  assert.equal(c.StarMap.state('physics', 'PHY-MECH-0013'), 'lit', '棘轮不熄星');
  assert.ok(c.Store.get().starMap.celebrated['PHY-MECH-0013']);
});

test('计数分母只算活跃星：物理 196 全活跃，英语活跃 + 休眠之和等于骨架总数', () => {
  const c = runtime();
  const phy = c.StarMap.counts('physics');
  assert.equal(phy.active, 196); assert.equal(phy.dormant, 0);
  assert.equal(phy.lit + phy.glimmer + phy.dark, phy.active);
  const eng = c.StarMap.counts('english');
  const engActive = activeKids(c, 'english').length;
  assert.ok(engActive >= 45, '英语活跃星数不得低于基线 45');
  assert.equal(eng.active, engActive); assert.equal(eng.active + eng.dormant, 244);
  lightUp(c, 'physics', 'PHY-MECH-0013');
  const phy2 = c.StarMap.counts('physics');
  assert.equal(phy2.lit, 1); assert.equal(phy2.dark, 195);
});

test('布局确定性：两次构建逐字一致，963 kid 各出现一次，active 标志与 lessons 一致', () => {
  const c = runtime();
  let total = 0;
  for (const sid of c.StarMap.SUBJECTS) {
    const a = c.StarMap.layout(sid);
    const b = c.StarMap.layout(sid, true);
    assert.deepEqual(a, b, sid + ' 布局确定性');
    const kids = [];
    for (const ch of c.Subjects.chapters(sid)) for (const sec of ch.sections || []) kids.push(...(sec.lessonIds || []));
    assert.equal(Object.keys(a.stars).length, kids.length, sid + ' 星数 = 骨架课数');
    assert.equal(new Set(kids).size, kids.length, sid + ' 骨架无重复 kid');
    for (const kid of kids) {
      assert.ok(a.stars[kid], kid + ' 已布局');
      assert.ok(Number.isFinite(a.stars[kid].x) && Number.isFinite(a.stars[kid].y));
      assert.equal(a.stars[kid].active, c.StarMap.isActive(sid, kid));
    }
    total += kids.length;
  }
  assert.equal(total, 963, '全量骨架 963 课');
});

test('布局不重叠：簇包围盒两两不相交，星间距 >= 0.6 倍最小间距', () => {
  const c = runtime();
  for (const sid of c.StarMap.SUBJECTS) {
    const lay = c.StarMap.layout(sid);
    for (let i = 0; i < lay.clusters.length; i++) for (let j = i + 1; j < lay.clusters.length; j++) {
      const A = lay.clusters[i], B = lay.clusters[j];
      const overlapX = Math.abs(A.cx - B.cx) < A.r + B.r, overlapY = Math.abs(A.cy - B.cy) < A.r + B.r;
      assert.ok(!(overlapX && overlapY), sid + ' 簇 ' + A.id + ' 与 ' + B.id + ' 包围盒相交');
    }
    const pts = Object.values(lay.stars);
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
      assert.ok(d >= 12, sid + ' 星 ' + pts[i].kid + ' 与 ' + pts[j].kid + ' 间距 ' + d.toFixed(1) + ' < 12');
    }
  }
});

test('watcher：新证据落台账 + pending + lit 事件；无关保存与重复保存不重复触发（幂等收敛）', () => {
  const c = runtime();
  const events = [];
  c.StarMap.onEvent(e => events.push(e));
  lightUp(c, 'physics', 'PHY-MECH-0013');
  c.Store.save(true);
  assert.ok(c.Store.get().starMap.celebrated['PHY-MECH-0013'], '台账写入');
  assert.ok(c.Store.get().starMap.pending['PHY-MECH-0013'], 'pending 入队');
  assert.equal(events.filter(e => e.type === 'lit').length, 1, 'lit 事件恰一次');
  assert.equal(events[0].title, c.Subjects.card('physics', 'PHY-MECH-0013').nameCn);
  c.Store.save(true); // 指纹不变（IndexedDB 双触发同态）
  c.Store.get().settings.studentName = '无关变更';
  c.Store.save(true); // 无关保存
  assert.equal(events.filter(e => e.type === 'lit').length, 1, '不重复 emit');
});

test('watcher：休眠旧课有达标证据也不点亮、不入台账（课程重写后才激活）', () => {
  const c = runtime();
  const dk = dormantKid(c, 'math');
  const events = [];
  c.StarMap.onEvent(e => events.push(e));
  lightUp(c, 'math', dk);
  c.Store.save(true);
  assert.equal(c.StarMap.state('math', dk), 'dormant');
  assert.equal(c.Store.get().starMap.celebrated[dk], undefined);
  assert.equal(events.length, 0);
});

test('章/学科完成事件：英语全部活跃课点亮 → chapter B + subject english 触发', () => {
  const c = runtime();
  const events = [];
  c.StarMap.onEvent(e => events.push(e));
  const engKids = activeKids(c, 'english');
  for (const kid of engKids) lightUp(c, 'english', kid);
  c.Store.save(true);
  assert.equal(events.filter(e => e.type === 'lit').length, engKids.length);
  const chapters = events.filter(e => e.type === 'chapter');
  assert.ok(chapters.some(ch => ch.chapterId === 'B'), '必须触发 chapter B 完成事件');
  const subjects = events.filter(e => e.type === 'subject');
  assert.equal(subjects.length, 1); assert.equal(subjects[0].subject, 'english');
});

test('bootstrap 补录：已有达标证据静默入台账，consumePending 回放上限 12 颗并清空', () => {
  const c = runtime();
  const kids = activeKids(c, 'english');
  for (const kid of kids) lightUp(c, 'english', kid);
  const r = c.StarMap.bootstrap();
  assert.equal(r.added, kids.length);
  assert.equal(c.StarMap.pendingCount('english'), kids.length);
  const consumed = c.StarMap.consumePending('english');
  assert.equal(consumed.total, kids.length);
  assert.equal(consumed.items.length, 12, '回放上限 12');
  assert.ok(consumed.items.every(it => it.title && it.subject === 'english'));
  assert.equal(c.StarMap.pendingCount('english'), 0, '取走即清空');
  assert.equal(c.StarMap.consumePending('english').total, 0);
});

test('consumePending 学科过滤：只取本学科，其它学科 pending 保留', () => {
  const c = runtime();
  lightUp(c, 'physics', 'PHY-MECH-0013');
  lightUp(c, 'english', 'GRAM-0004');
  c.Store.save(true);
  const got = c.StarMap.consumePending('physics');
  assert.equal(got.total, 1); assert.equal(got.items[0].kid, 'PHY-MECH-0013');
  assert.equal(c.StarMap.pendingCount('english'), 1);
  assert.equal(c.StarMap.pendingCount(), 1);
});

test('SCHEMA4 无损迁移：旧存档补齐 starMap；损坏值自愈；合法成就保留；SCHEMA 恒 4', () => {
  const c = runtime();
  const old = {
    schema: 4, meta: { createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z' },
    settings: { dailyMinutes: 360, studentName: '迁移测试' },
    progress: { english: {}, math: {}, physics: {}, chemistry: {}, biology: {} },
    attempts: [{ questionId: 'Q-OLD', knowledgeId: 'PHY-BASE-0001', subject: 'physics', correct: true, at: '2026-11-01T00:00:00Z' }],
    reviews: [], wrongQuestions: [], reviewQueue: [], lessons: {},
    starMap: [] // 损坏值：应自愈
  };
  c.localStorage.setItem('gkEnAiSystem.v1', JSON.stringify(old));
  const s = c.Store.load();
  assert.equal(s.schema, 4); assert.equal(c.Store.SCHEMA, 4);
  assert.equal(s.attempts.length, 1);
  assert.ok(s.starMap && typeof s.starMap === 'object' && !Array.isArray(s.starMap));
  assert.deepEqual(Object.keys(s.starMap.celebrated), []);
  assert.equal(s.starMap.prefs.sound, true);
  // 缺失容器也补齐；合法台账保留
  const c2 = runtime();
  const old2 = JSON.parse(JSON.stringify(old));
  old2.starMap = { version: 1, celebrated: { 'PHY-MECH-0013': { at: '2026-11-13T00:00:00Z', subject: 'physics', samples: 2, accuracy: 100 } }, pending: {}, prefs: { sound: false } };
  c2.localStorage.setItem('gkEnAiSystem.v1', JSON.stringify(old2));
  const s2 = c2.Store.load();
  assert.ok(s2.starMap.celebrated['PHY-MECH-0013'], '合法成就保留');
  assert.equal(s2.starMap.prefs.sound, false, '静音偏好保留');
  const c3 = runtime();
  const old3 = JSON.parse(JSON.stringify(old)); delete old3.starMap;
  c3.localStorage.setItem('gkEnAiSystem.v1', JSON.stringify(old3));
  const s3 = c3.Store.load();
  assert.ok(s3.starMap && s3.starMap.celebrated && s3.starMap.pending && s3.starMap.prefs);
});

test('导入保护：starMap.celebrated 原子合并，冲突 keep-local 保留本机', () => {
  const c = runtime();
  lightUp(c, 'physics', 'PHY-MECH-0013');
  c.Store.save(true);
  const local = c.Store.get().starMap.celebrated['PHY-MECH-0013'];
  const incoming = c.Store.defaultState();
  incoming.starMap.celebrated['PHY-MECH-0013'] = { at: '2099-01-01T00:00:00Z', subject: 'physics', samples: 99, accuracy: 100 };
  incoming.starMap.celebrated['PHY-BASE-0001'] = { at: '2026-11-13T00:00:00Z', subject: 'physics', samples: 2, accuracy: 100 };
  const text = JSON.stringify({ _schema: 4, payload: incoming });
  const preview = c.Store.previewImport(text, 'merge');
  assert.ok(preview.conflicts.some(x => x.indexOf('.starMap.celebrated.PHY-MECH-0013') === 0), '同 kid 冲突记入 conflicts');
  c.Store.importJSON(text, 'merge', 'keep-local');
  assert.equal(JSON.stringify(c.Store.get().starMap.celebrated['PHY-MECH-0013']), JSON.stringify(local), '本机成就保留');
  assert.ok(c.Store.get().starMap.celebrated['PHY-BASE-0001'], '外来新成就并入');
});

test('resetAll 清空台账与 pending', () => {
  const c = runtime();
  lightUp(c, 'physics', 'PHY-MECH-0013');
  c.Store.save(true);
  assert.ok(c.Store.get().starMap.celebrated['PHY-MECH-0013']);
  c.Store.resetAll();
  assert.equal(Object.keys(c.Store.get().starMap.celebrated).length, 0, '台账清空');
  assert.equal(Object.keys(c.Store.get().starMap.pending).length, 0, 'pending 清空');
});

test('汇总口径一致：StarMap.summaryMap 与 Mastery.byKnowledge 逐 kid 相等', () => {
  const c = runtime();
  lightUp(c, 'physics', 'PHY-MECH-0013');
  attempt(c, 'physics', 'PHY-BASE-0002', 'Z1', false);
  attempt(c, 'english', 'GRAM-0004', 'Z2', true);
  const map = c.StarMap.summaryMap();
  for (const sid of Object.keys(map)) for (const kid of Object.keys(map[sid]))
    assert.deepEqual(map[sid][kid], c.Mastery.byKnowledge(sid, kid), sid + '/' + kid);
});

test('英语 fill 首答 boolean 证据可点亮（GRAM 新课）', () => {
  const c = runtime();
  // course_content.submit 对 fill 返回 boolean correct 并双写 attempts（已核实）；此处直写统一 attempts 模拟
  attempt(c, 'english', 'GRAM-0011', 'GRAM-0011-P01', true);
  attempt(c, 'english', 'GRAM-0011', 'GRAM-0011-P02', true);
  c.Store.save(true);
  assert.equal(c.StarMap.state('english', 'GRAM-0011'), 'lit');
  assert.ok(c.Store.get().starMap.celebrated['GRAM-0011']);
});

test('音效偏好：默认开启，setSound 持久化', () => {
  const c = runtime();
  assert.equal(c.StarMap.prefs().sound, true);
  c.StarMap.setSound(false);
  assert.equal(c.StarMap.prefs().sound, false);
  assert.equal(c.Store.get().starMap.prefs.sound, false);
  c.StarMap.setSound(true);
  assert.equal(c.StarMap.prefs().sound, true);
});

test('markSeen：实时播放后清除指定 kid 的 pending，避免重复庆祝', () => {
  const c = runtime();
  lightUp(c, 'physics', 'PHY-MECH-0013');
  lightUp(c, 'physics', 'PHY-BASE-0001');
  c.Store.save(true);
  assert.equal(c.StarMap.pendingCount('physics'), 2);
  c.StarMap.markSeen(['PHY-MECH-0013']);
  assert.equal(c.StarMap.pendingCount('physics'), 1);
  assert.equal(c.Store.get().starMap.pending['PHY-MECH-0013'], undefined);
  assert.ok(c.Store.get().starMap.pending['PHY-BASE-0001']);
});

test('UI 接线：脚本顺序、双视图一次定义、导航映射、样式与入口登记', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const iCore = html.indexOf('js/core/star_map.js');
  const iMastery = html.indexOf('js/core/mastery.js');
  const iPage = html.indexOf('js/ui/pages-star-map.js');
  const iRecords = html.indexOf('js/ui/pages-records.js');
  const iApp = html.indexOf('js/ui/app.js');
  assert.ok(iCore > iMastery, 'star_map 在 mastery 之后加载');
  assert.ok(iPage > iRecords && iPage < iApp, '星图页面在 records 之后、app 之前');
  assert.ok(html.includes('css/star-map.css?v='), '星图样式登记');
  // Pages.mastery 全 ui 目录一次定义（禁止覆盖式）
  let masteryDefs = 0;
  for (const f of fs.readdirSync(path.join(root, 'js/ui'))) {
    if (!f.endsWith('.js')) continue;
    const src = fs.readFileSync(path.join(root, 'js/ui', f), 'utf8');
    const n = (src.match(/Pages\.mastery\s*=/g) || []).length;
    masteryDefs += n;
    if (f !== 'pages-star-map.js') assert.ok(!/StarMapView\s*=\s*\{/.test(src) || f === 'pages-star-map.js', f + ' 不得重复定义 StarMapView');
  }
  assert.equal(masteryDefs, 1, 'Pages.mastery 一次定义');
  const pageSrc = fs.readFileSync(path.join(root, 'js/ui/pages-star-map.js'), 'utf8');
  assert.equal((pageSrc.match(/global\.StarMapView\s*=/g) || []).length, 1, 'StarMapView 一次定义');
  assert.ok(pageSrc.includes('requestAnimationFrame') && pageSrc.includes('prefers-reduced-motion'), 'rAF 与降级');
  const records = fs.readFileSync(path.join(root, 'js/ui/pages-records.js'), 'utf8');
  assert.ok(records.includes('masteryView') && records.includes('StarMapView.render()'), '双视图包装');
  const appSrc = fs.readFileSync(path.join(root, 'js/ui/app.js'), 'utf8');
  assert.ok(/mastery:\s*'records'/.test(appSrc), '导航高亮映射');
  assert.ok(appSrc.includes('StarMap.bootstrap()'), '启动补录接线');
  const css = fs.readFileSync(path.join(root, 'css/star-map.css'), 'utf8');
  assert.ok(css.includes('.star-stage') && css.includes('.star-banner') && css.includes('.star-detail'), '样式登记');
  assert.ok(css.includes('prefers-reduced-motion'), '样式降级');
  const nav = fs.readFileSync(path.join(root, 'js/ui/pages-navigation-records.js'), 'utf8');
  assert.ok(nav.includes('掌握度星图'), '学习记录入口');
  const tt = fs.readFileSync(path.join(root, 'js/ui/pages-topic-test.js'), 'utf8');
  assert.ok(tt.includes('掌握度星图'), '综合测结算入口');
  // 主导航 5 项（今天 / 课程库 / 学习记录 / 语文训练 / 设置）
  const navBlock = html.slice(html.indexOf('<nav'), html.indexOf('</nav>'));
  const items = (navBlock.match(/class="nav-item"/g) || []).length;
  assert.equal(items, 5, '主导航 5 项（含设置）');
});

const failed = results.filter(r => !r.passed);
console.log(`\n[star-map] ${results.length - failed.length}/${results.length} 通过`);
if (failed.length) process.exit(1);