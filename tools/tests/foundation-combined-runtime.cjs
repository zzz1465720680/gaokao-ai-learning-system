const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = process.argv[2] || path.resolve(__dirname, '../..');
const {runtime, click, open, body, tick, deferred, clone} = require(path.join(root, 'tools/tests/recovery-dom-runtime.cjs'));
const revisions = JSON.parse(fs.readFileSync(path.join(root, 'tools/content/english_foundation_recovered_revisions.json')));
const results=[];
async function test(name, run) {
  try { await run(); results.push({name,passed:true}); console.log('PASS '+name); }
  catch (error) { results.push({name,passed:false,error:error.stack}); console.error('FAIL '+name+'\n'+error.stack); }
}
function oldRecord(c) {
  const current=c.CurriculumRuntime.fromBank(c.QuestionEngine.byId('Q-GRAM-TENSE-000005'));
  const old=clone(current);old.version='QB v1.0';old.prompt='When I got to the station, the train ____.';
  old.explain='Historical explanation';delete old.correction_note;delete old.foundation_condition_revisions;delete old.foundation_condition_version;
  const response={version:'QB v1.0',value:'B',correct:false,graded:true,attempt_id:'old-train',at:'2026-09-19'};
  c.Store.get().question_attempts.push({question_id:old.id,...clone(response),snapshot:clone(old)});
  c.Store.get().kbMastery['GRAM-0004']={score:35,source:'old evidence'};
  const preserved=JSON.stringify({attempts:c.Store.get().question_attempts,mastery:c.Store.get().kbMastery});
  const note=c.CourseUI.revisionNote(old,response);c.document.getElementById('view').appendChild(note);
  return {note,panel:note.querySelector('details'),preserved};
}
function evidence(c){return JSON.stringify({attempts:c.Store.get().question_attempts,mastery:c.Store.get().kbMastery});}
(async()=>{
await test('Final generated and rendered cinema/quality steps contain only the corrected active wording',()=>{
  const c=runtime();
  for(const rev of revisions.revisions){
    c.renderLesson(rev.entity_id);click(c,'02 跟着例题');click(c,'还没懂，换个例子');
    const steps=c.document.querySelector('.worked-steps').textContent;
    for(const field of rev.fields){
      let value=c.TEACHING_GUIDES.guides[rev.entity_id];for(const k of field.path)value=value[k];
      assert.equal(value,field.after);assert.notEqual(value,field.before);
      assert.ok(steps.includes(field.after));assert.ok(!steps.includes(field.before));
    }
    assert.equal(c.document.querySelector('.course-question'),null);
  }
});
await test('Three target initial guides and sidebars agree on required complements, clause scope and tense meaning',()=>{
  const c=runtime();
  for(const kid of ['GRAM-0001','GRAM-0002','GRAM-0004']){
    c.renderLesson(kid);const side=c.document.querySelector('.teaching-sidebar').textContent;
    assert.ok(!side.includes('主干 = 主 + 谓 (+ 宾/表)；其余皆为修饰'));
    assert.ok(!side.includes('用括号括起所有从句，露出主干'));
    assert.ok(!side.includes('since / so far / over the past years → 现在完成时；by + 过去时间 → 过去完成时。'));
    if(kid==='GRAM-0001')assert.ok(side.includes('作主语、宾语或表语'));
    if(kid==='GRAM-0002')assert.ok(side.includes('宾补'));
    if(kid==='GRAM-0004')assert.ok(side.includes('间接问句')&&side.includes('不能只见 by'));
    assert.equal(c.document.querySelector('.course-question'),null);
  }
  const kb=c.Engine.kbGet('GRAM-0004');
  assert.ok(kb.negatives[1].includes('间接问句读法可成立'));
  const train=c.QuestionEngine.byId('Q-GRAM-TENSE-000005'),film=c.QuestionEngine.byId('Q-GRAM-TENSE-000006');
  assert.ok(train.stem.includes('离开早于到达'));
  assert.ok(train.option_explanations.B.includes('不能笼统判为语法错误'));
  assert.ok(film.stem.startsWith('用现在完成时'));
  assert.ok(film.explanation.includes('saw 也可成立'));
});
await test('Immutable foundation subset stays at sixteen presentations and thirty-two examples',()=>{
  const c=runtime(),g=c.TEACHING_GUIDES;
  const kept=['READ-0002','READ-0003','READ-0008','READ-0005','READ-0007','READ-0016','FILL-0005','FILL-0006','FILL-0007','CLOZE-0003','GRAM-0001','GRAM-0002','GRAM-0004'];
  const promoted=['FILL-0008','FILL-0009','FILL-0010'];
  assert.equal(kept.length,13);assert.equal(promoted.length,3);
  assert.equal(kept.reduce((n,k)=>n+(k==='GRAM-0001'?g.guides[k].examples.slice(0,2).length:g.guides[k].examples.length),0),26);
  assert.equal(promoted.reduce((n,k)=>n+g.guides[k].examples.length,0),6);
  assert.ok(Object.keys(g.guides).every(k=>!(k in g.example_supplements)));
});
await test('Current correction notes remain hidden until their exposure save succeeds and preserve earlier evidence',async()=>{
  const c=runtime(),r=oldRecord(c),d=deferred();c.Store.flush=()=>d.promise;
  assert.equal(body(r.panel).hidden,true);open(c,r.panel);await tick();
  assert.equal(body(r.panel).hidden,true);assert.equal(body(r.panel).getAttribute('aria-hidden'),'true');
  assert.equal(evidence(c),r.preserved);
  d.resolve({ok:true});await tick();assert.equal(body(r.panel).hidden,false);
  assert.ok(body(r.panel).textContent.includes('原题没有确定两个动作先后'));
  assert.ok(c.CourseContent.context('K:GRAM-0004').exposures['Q-GRAM-TENSE-000005']);
  assert.equal(evidence(c),r.preserved);
  c.Store.save(true);c.Store.load();assert.equal(evidence(c),r.preserved);
});
await test('A failed correction-note save closes and hides the note; retry reveals it without regrading',async()=>{
  const c=runtime(),r=oldRecord(c);c.Store.flush=async()=>({ok:false,reason:'review injected failure'});
  open(c,r.panel);await tick();assert.equal(r.panel.open,false);assert.equal(body(r.panel).hidden,true);
  assert.equal(evidence(c),r.preserved);
  c.Store.flush=async()=>({ok:true});open(c,r.panel);await tick();
  assert.equal(body(r.panel).hidden,false);assert.equal(evidence(c),r.preserved);
});
await test('Self-assessment across all three foundations preserves drafts, history and scores without attempts',()=>{
  const c=runtime();
  for(const kid of ['GRAM-0001','GRAM-0002','GRAM-0004']){
    const ctx=c.CourseContent.context('K:'+kid);ctx.history=[{round:0,note:'prior course history'}];ctx.drafts={'prior':'saved draft'};
    c.Store.get().kbMastery[kid]={score:23,source:'old evidence'};
    const prior=JSON.stringify({history:ctx.history,drafts:ctx.drafts});c.renderLesson(kid);click(c,'还有点疑惑');
    assert.equal(JSON.stringify({history:ctx.history,drafts:ctx.drafts}),prior);
    assert.equal(c.CourseContent.context('K:'+kid).teaching.selfCheck,'uncertain');
    assert.equal(c.Store.get().kbMastery[kid].score,23);
  }
  assert.equal(c.Store.get().question_attempts.length,0);assert.equal(Object.keys(c.Store.get().masteryEvidence).length,0);
});
console.log(JSON.stringify({passed:results.filter(x=>x.passed).length,total:results.length,results},null,2));
if(results.some(x=>!x.passed))process.exitCode=1;
})();
