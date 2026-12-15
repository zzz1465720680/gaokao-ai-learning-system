/* Every active course entry, using actual routing and synthetic storage only. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runtime,root}=require('./recovery-dom-runtime.cjs');
const results=[];
for(const sid of ['english','math','physics','chemistry','biology']){
 const name=sid+' active catalog entries expose substantive concept and example routes before practice';
 try{
  const c=runtime();const cards=sid==='english'?c.KNOWLEDGE_BASE.entries:c.SubjectLearning.get(sid).data.cards;
  let count=0;
  for(const card of cards){
   if(sid==='english'&&/^(VOC|LISTEN)-/.test(card.id))continue;
   c.LearningUI.openCourse(sid,card.id);
   const view=c.document.getElementById('view');
   assert.ok(view.textContent.includes(card.nameCn),card.id+' title');
   assert.equal(view.querySelectorAll('.course-question,.physics-question').length,0,card.id+' premature practice');
   if(sid==='english'){
    const lesson=c.CourseContent.lesson(card.id),g=c.TeachingUI.guide(card.id),sheet=view.querySelector('.teaching-sheet');
    assert.ok(lesson&&sheet,card.id+' course route');
    assert.ok(sheet.textContent.includes(g?g.hook:lesson.what),card.id+' visible explanation');
    assert.ok((g?g.examples:lesson.examples).length,card.id+' example source');
   }else{
    assert.ok(view.querySelector('.science-reading'),card.id+' science reading route');
    assert.ok(view.textContent.includes(card.what),card.id+' concept');
    for(const rule of card.rules)assert.ok(view.textContent.includes(rule),card.id+' rule');
    for(const condition of card.conditions)assert.ok(view.textContent.includes(condition),card.id+' condition');
    assert.ok(view.querySelector('.worked-example'),card.id+' complete source or deep example');
   }
   assert.equal(c.Store.get().question_attempts.length,0);count++;
  }
  assert.equal(count,{english:141,math:162,physics:196,chemistry:193,biology:168}[sid]);
  assert.equal(Object.keys(c.Store.get().masteryEvidence).length,0);
  results.push({subject:sid,name,passed:true,courses:count});console.log('PASS '+name);
 }catch(error){results.push({subject:sid,name,passed:false,error:error.stack});console.error('FAIL '+name+'\n'+error.stack);}
}
fs.writeFileSync(path.join(root,'docs/recovery/catalog-route-checks.json'),JSON.stringify({scope:'860 active course routes; controlled DOM only, not browser layout or substantive correctness certification. 103 paused vocabulary/listening knowledge points excluded from development gaps.',results},null,2)+'\n');if(results.some(r=>!r.passed))process.exitCode=1;
