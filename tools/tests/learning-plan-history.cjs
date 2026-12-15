const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname,'../..');
const {runtime, click, open} = require(path.join(root, 'tools/tests/recovery-dom-runtime.cjs'));
const fs=require('node:fs');
let passed = 0;const results=[];
function test(name, fn) { try { fn(); passed++; results.push({name,passed:true});console.log('PASS',name); } catch(e) { results.push({name,passed:false,error:e.stack});console.error('FAIL', name, e.stack); process.exitCode=1; } }
function view(c){return c.document.getElementById('view');}
function paused(c){return [...view(c).querySelectorAll('details')].find(d=>d.querySelector('summary').textContent.startsWith('已暂停内容'));}
function clickInside(c, el, label){const b=[...el.querySelectorAll('button')].find(b=>b.textContent===label);assert.ok(b,label);b.dispatchEvent(new c.Event('click'));return b;}
function search(c,q){const el=view(c).querySelector('input[type=search]');el.value=q;el.dispatchEvent(new c.Event('input'));}
function protectedData(c){const s=c.Store.get();return JSON.stringify([c.COURSE_CONTENT,c.COURSE,c.DAILY_PLANS,s.lessons,s.question_attempts,s.wordState,s.masteryEvidence,s.taskState,s.settlements]);}

test('English current path opens its selected teaching lesson, not an old daily task',()=>{
 const c=runtime(),l=c.CourseContent.lesson('GRAM-0001');c.StudyFlow.englishNext=()=>({lesson:l,prerequisites:[],remaining:1});
 c.App.go('masterplan');assert.equal(view(c).querySelectorAll('h3').length,1);assert.ok(view(c).textContent.includes(l.title));assert.equal(view(c).querySelector('.tl'),null);
 click(c,'开始或继续本课');assert.equal(c.currentPage,'courseStudy');assert.equal(c.Store.get().ui.contentContext,'K:'+l.id);assert.ok(view(c).querySelector('.teaching-sheet'));assert.equal(view(c).querySelector('.question-single'),null);
});
test('Master Plan is collapsed and lazy; repeated open/close retains a single intact original plan',()=>{
 const c=runtime(),before=protectedData(c);c.App.go('masterplan');
 const p=[...view(c).querySelectorAll('details')].find(d=>d.querySelector('summary').textContent.includes('历史计划与日历'));
 assert.ok(p);assert.ok(!p.open);assert.equal(p.querySelector('.tl'),null);open(c,p);assert.equal(p.querySelectorAll('.tl').length,1);assert.ok(p.textContent.includes('词汇轮次'));assert.ok(p.textContent.includes('原计划中的词汇轮次、听力和固定时长不代表今天的必做要求'));
 p.open=false;p.dispatchEvent(new c.Event('toggle'));open(c,p);assert.equal(p.querySelectorAll('.tl').length,1);assert.equal(protectedData(c),before);
 clickInside(c,p,'日历');assert.equal(c.currentPage,'calendar');c.App.go('masterplan');assert.equal(view(c).querySelector('.tl'),null);
});
test('English lesson and knowledge catalogs exclude paused content from default modules and all-list results',()=>{
 for(const page of ['courses','kb']){const c=runtime();c.App.go(page);const panel=paused(c);assert.ok(panel);assert.ok(!panel.open);
 const active=c.Subjects.catalog('english',page==='kb'?'kb':'lessons').filter(x=>c.Engine.dailyKnowledgeEnabled(x.id));
 assert.ok([...view(c).querySelectorAll('.library-results .module-tile h3')].every(x=>!['词汇','听力'].includes(x.textContent)));
 click(c,'按列表查看全部 '+active.length+' 项');const cards=[...view(c).querySelectorAll('.library-results .catalog-row h3')];assert.ok(cards.length);assert.ok(cards.every(x=>active.some(l=>l.title===x.textContent)));assert.ok(!panel.open);
 }
});
test('Paused catalog remains searchable and manually opens an intact vocabulary lesson',()=>{
 const c=runtime();c.Store.get().wordState['old-word']={correct:true,hint_used:true,due_date:'2026-10-08',note:'保留词汇记录'};const before=protectedData(c);c.App.go('courses');
 const l=c.Subjects.catalog('english','lessons').find(x=>!c.Engine.dailyKnowledgeEnabled(x.id)&&x.id.startsWith('VOC-'));search(c,l.id);const panel=paused(c);assert.ok(panel.querySelector('summary').textContent.includes('1 项'));assert.equal(view(c).querySelectorAll('.library-results .catalog-row').length,0);assert.ok(!panel.open);
 open(c,panel);assert.equal(panel.querySelectorAll('.catalog-row').length,1);clickInside(c,panel,'开始学习');assert.equal(c.currentPage,'courseStudy');assert.equal(c.Store.get().ui.contentContext,'K:'+l.id);assert.equal(c.Store.get().settings.dailyVocabulary,false);assert.equal(protectedData(c),before);
});
test('Paused pagination preserves its open state and clamps correctly when searching',()=>{
 const c=runtime();c.App.go('courses');const p=paused(c);open(c,p);assert.equal(p.querySelectorAll('.catalog-row').length,12);const first=p.querySelector('.catalog-row h3').textContent;
 clickInside(c,p,'暂停内容下一页');assert.ok(p.open);assert.notEqual(p.querySelector('.catalog-row h3').textContent,first);clickInside(c,p,'暂停内容上一页');assert.equal(p.querySelector('.catalog-row h3').textContent,first);assert.ok([...p.querySelectorAll('button')].find(b=>b.textContent==='暂停内容上一页').disabled);
 search(c,'VOC-0001');assert.equal(c.Store.get().ui.libraryFilters['english:lessons'].pausedPage,1);assert.ok(p.open);assert.equal(p.querySelectorAll('.catalog-row').length,1);
});
test('Listening materials are in the collapsed archive and can still be opened manually',()=>{
 const c=runtime();c.Store.get().ui.libraryKind='materials';c.App.go('courses');const panel=paused(c),l=c.Subjects.catalog('english','materials').find(x=>x.source.type==='listening');assert.ok(panel);assert.ok(!panel.open);assert.ok(![...view(c).querySelectorAll('.library-results .module-tile h3')].some(x=>x.textContent==='听力'));
 search(c,l.id);open(c,panel);clickInside(c,panel,'开始学习');assert.equal(c.Store.get().ui.contentContext,'M:'+l.id);assert.notEqual(c.Store.get().settings.dailyListening,true);assert.equal(c.Store.get().question_attempts.length,0);assert.ok(view(c).querySelector('audio'));
});
test('Re-enabling a category brings content back into the main catalog without data deletion',()=>{
 const c=runtime(),before=protectedData(c);c.Store.get().settings.dailyVocabulary=true;c.App.go('courses');let panel=paused(c);assert.ok(panel);assert.ok([...panel.querySelectorAll('.catalog-row h3')].every(x=>c.Subjects.catalog('english','lessons').some(l=>l.title===x.textContent&&l.id.startsWith('LISTEN-'))));
 c.Store.get().settings.dailyListening=true;c.App.rerender();assert.equal(paused(c),undefined);assert.ok([...view(c).querySelectorAll('.module-tile h3')].some(x=>x.textContent==='词汇'));assert.ok([...view(c).querySelectorAll('.module-tile h3')].some(x=>x.textContent==='听力'));assert.equal(protectedData(c),before);
});
test('Stale saved paused module filters are no longer the default view',()=>{
 const c=runtime();c.Store.get().ui.libraryFilters={'english:lessons':{module:'A',topic:'old topic',q:'',state:'',page:5,all:true}};c.App.go('courses');assert.equal(c.Store.get().ui.libraryFilters['english:lessons'].module,'');assert.equal(c.Store.get().ui.libraryFilters['english:lessons'].topic,'');assert.ok(view(c).querySelector('.module-grid'));assert.ok(!paused(c).open);
});
test('Record page keeps both old word libraries and original word answers under one closed entry',()=>{
 const c=runtime();const id=c.WORD_LIST.words[0].word_id;c.Store.get().wordState[id]={correct:true,hint_used:true,due_date:'2026-10-08'};const before=protectedData(c);c.App.go('records');const panel=paused(c);assert.ok(panel);assert.ok(!panel.open);assert.ok(panel.textContent.includes('700 基础词表'));assert.ok(panel.textContent.includes('3500 核心词库'));assert.ok(panel.textContent.includes('2026-10-08'));assert.equal(panel.querySelector('a').getAttribute('href'),'assets/materials/basic700-source.pdf');open(c,panel);assert.equal(protectedData(c),before);
});
test('Four other subject path and catalog routes keep their existing lessons without a paused section',()=>{
 const c=runtime();for(const sid of ['physics','math','chemistry','biology']){c.Subjects.select(sid);c.App.go('masterplan');assert.ok(view(c).textContent.includes('下一步'));assert.ok(view(c).textContent.includes(c.SubjectLearning.get(sid).next().title));c.App.go('courses');assert.equal(paused(c),undefined);assert.ok(view(c).querySelector('.module-grid'));assert.ok(!view(c).textContent.includes('已暂停内容'));}
});
test('Vocabulary history is still reviewable even though daily participation stays paused',()=>{
 const c=runtime();c.Store.get().settings.todayOverride='1';c.Lesson.prepare(1);const l=c.Lesson.getLesson(1),source=JSON.parse(JSON.stringify(l.tasks[0]));source.task_id='history-vocab';source.title='旧词汇记录';source.task_type='vocabulary';source.knowledge_ids=['VOC-0001'];source.status='IN_PROGRESS';source.steps=[{step_id:'old-step',title:'旧学习步骤',content:[],questions:[{id:'old-q',prompt:'原题内容',answer:'旧参考'}],response:{'old-q':{value:'保留原答案'}},drafts:{'old-q':'保留原草稿'}}];l.tasks.push(source);const before=JSON.stringify(source);c.__lessonDay=1;c.__reviewTask=source.task_id;c.App.go('lesson');assert.ok(view(c).textContent.includes('保留原答案'));assert.ok(view(c).textContent.includes('保留原草稿'));assert.equal(JSON.stringify(source),before);assert.equal(c.Engine.dailyTaskEnabled(source),false);
});
test('Actual englishNext integration advances after self-report and preserves optional-practice separation',()=>{
 const c=runtime(),expected=c.StudyFlow.englishNext();assert.ok(expected && c.Engine.dailyKnowledgeEnabled(expected.lesson.id));const legacy=JSON.stringify([c.Store.get().lessons,c.Store.get().taskState,c.Store.get().settlements]);
 c.App.go('masterplan');assert.ok(view(c).textContent.includes(expected.lesson.title));click(c,'开始或继续本课');assert.equal(c.Store.get().ui.contentContext,'K:'+expected.lesson.id);assert.equal(c.currentPage,'courseStudy');
 click(c,'我理解了');assert.ok(c.CourseContent.context('K:'+expected.lesson.id).teaching.selfCheckedAt);c.App.go('masterplan');const next=c.StudyFlow.englishNext();assert.ok(next);assert.notEqual(next.lesson.id,expected.lesson.id);assert.ok(view(c).textContent.includes(next.lesson.title));assert.equal(c.Store.get().question_attempts.length,0);assert.equal(Object.keys(c.Store.get().masteryEvidence).length,0);assert.equal(JSON.stringify([c.Store.get().lessons,c.Store.get().taskState,c.Store.get().settlements]),legacy);assert.ok(![...view(c).querySelectorAll('details')].find(d=>d.querySelector('summary').textContent.includes('历史计划与日历')).open);
});
console.log(JSON.stringify({passed,failed:process.exitCode?1:0,scope:'controlled DOM only; no browser/layout/IndexedDB/full-suite verification'}));

const out=path.join(root,'docs/reviews/learning-simplification-20261004');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'history-ui-tests.json'),JSON.stringify({passed,total:results.length,scope:'controlled DOM; browser and device not run',results},null,2)+'\n');
