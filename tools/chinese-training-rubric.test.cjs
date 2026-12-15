'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function boot(context = true, raw) {
  let stored = raw || null;
  const g = {localStorage: {getItem: () => stored, setItem: (_, value) => {stored = value;}}};
  const ctx = vm.createContext({window: g});
  for (const file of (context ? ['js/core/chinese-context.js', 'js/core/chinese-training.js'] : ['js/core/chinese-training.js'])) {
    vm.runInContext(fs.readFileSync(file, 'utf8'), ctx);
  }
  return {g, api: g.ChineseTraining, raw: () => stored};
}

for (const context of [true, false]) {
  const {g, api, raw} = boot(context);
  const id = api.start('reading-shade-v1');
  const original = api.current(id);
  for (const sample of api.samples) {
    for (const fact of sample.teacherRubric.materialFacts) assert.ok(sample.material.includes(fact.evidence));
  }
  const firstExport = api.exportRecord();
  const snap = firstExport.saved.sessions[0].snapshot;
  assert.equal(snap.example, null);
  for (const key of ['teacherRubric', 'propositions', 'acceptable', 'omissions']) assert.ok(!(key in snap));
  assert.equal(JSON.stringify(api.current(id)), JSON.stringify(original));
  assert.equal(api.current(id).snapshot.teacherRubric.version, 'teacher-rubric-v1');
  api.draft(id, '广场座位未满足遮阴需要，先试移两张并保留其他座位。');
  api.submit(id);
  let body = JSON.parse(api.messages(api.current(id), 'feedback')[1].content);
  assert.equal(body.currentVersion.text, api.current(id).versions[0].text);
  assert.equal(body.teacherCriteria.rubric.materialFacts[1].id, 'trigger');
  assert.deepEqual(body.teacherCriteria.propositions, JSON.parse(JSON.stringify(api.current(id).snapshot.propositions)));
  assert.ok(!JSON.stringify(body).includes(api.current(id).snapshot.example));
  api.draft(id, '遮阴需要与原安排不匹配，先试移两张并观察，保留广场座位。');
  api.submit(id);
  body = JSON.parse(api.messages(api.current(id), 'feedback')[1].content);
  assert.equal(body.currentVersion.number, 2);
  assert.equal(body.currentVersion.text, body.versions[body.versions.length - 1].text);
  const studentExport = api.exportRecord();
  assert.deepEqual(JSON.parse(JSON.stringify(studentExport.saved.sessions[0].versions)), JSON.parse(JSON.stringify(api.current(id).versions)));
  assert.deepEqual(JSON.parse(JSON.stringify(studentExport.saved.sessions[0].feedback)), JSON.parse(JSON.stringify(api.current(id).feedback)));
  assert.deepEqual(JSON.parse(JSON.stringify(studentExport.saved.sessions[0].issueLedger)), JSON.parse(JSON.stringify(api.current(id).issueLedger)));
  const restored = boot(context, raw()).api;
  assert.equal(restored.current(id).snapshot.teacherRubric.materialFacts[1].id, 'trigger');
  const exportedRestore = boot(context, JSON.stringify(studentExport.saved)).api;
  assert.equal(exportedRestore.error(), '');
  assert.equal(exportedRestore.current(id).versions[1].text, api.current(id).versions[1].text);

  const legacy = JSON.parse(raw());
  delete legacy.sessions[0].snapshot.teacherRubric;
  const old = boot(context, JSON.stringify(legacy)).api;
  assert.equal(old.error(), '');
  const legacyBody = JSON.parse(old.messages(old.current(id), 'feedback')[1].content);
  assert.equal(legacyBody.teacherCriteria.rubric, null);
  assert.deepEqual(legacyBody.teacherCriteria.propositions, legacy.sessions[0].snapshot.propositions);
  assert.equal(old.current(id).snapshot.teacherRubric, undefined); // no retroactive rubric installation

  const own = api.start('expression-proposal-v1', '给朋友写一条祝福，不提出建议。');
  api.draft(own, '祝你生日快乐，今天玩得开心。');
  api.submit(own);
  const ownBody = JSON.parse(api.messages(api.current(own), 'feedback')[1].content);
  assert.equal(ownBody.teacherCriteria.propositions.length, 0);
  assert.equal(ownBody.teacherCriteria.omissions.length, 0);
  assert.ok(!JSON.stringify(ownBody.teacherCriteria).includes('午休时的走廊'));
  assert.equal(ownBody.teacherCriteria.rubric.materialFacts.length, 0);

  const oldOwn = JSON.parse(raw());
  const prior = oldOwn.sessions.find(s => s.id === own).snapshot;
  delete prior.teacherRubric;
  prior.goal = '预制午休题旧目标';
  prior.propositions = ['原题旧要点'];
  prior.omissions = ['未说明预制方案理由'];
  prior.acceptable = ['原题旧要求'];
  const oldOwnApi = boot(context, JSON.stringify(oldOwn)).api;
  const oldOwnBody = JSON.parse(oldOwnApi.messages(oldOwnApi.current(own), 'feedback')[1].content);
  assert.equal(oldOwnBody.teacherCriteria.goal, prior.task);
  assert.equal(oldOwnBody.teacherCriteria.propositions.length, 0);
  assert.equal(oldOwnBody.teacherCriteria.omissions.length, 0);
  assert.ok(!JSON.stringify(oldOwnBody.teacherCriteria).includes('原题旧'));
  assert.equal(oldOwnApi.current(own).snapshot.goal, '预制午休题旧目标');

  if (g.ChineseContext) {
    const long = api.current(id);
    long.versions = Array.from({length: 25}, (_, i) => ({number: i + 1, text: '第' + (i + 1) + '版。' + '原文'.repeat(1600), support: 'hint'}));
    const plan = api.contextPlan(long, 'feedback');
    const packed = JSON.parse(plan.messages[1].content);
    assert.equal(plan.mode, 'deterministic-extract-v1');
    assert.equal(packed.currentVersion.number, 25);
    assert.equal(packed.currentVersion.text, long.versions[24].text);
    assert.equal(packed.teacherCriteria.rubric.materialFacts[1].id, 'trigger');
    assert.ok(plan.chars < api.MAX_CONTEXT_CHARS);
  }
}
console.log('PASS current-version and teacher facts reach full/fallback/packed context; anchors belong to material; example omitted; legacy snapshots not rewritten; own task not inherited; student export keeps history without unshown teaching references. Semantic grading remains unautomated.');
