const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const { makeRuntime, root } = require('./runtime.cjs');
const { loadPapers } = require('../validate_paper.cjs');
const { run } = require('../import_paper.cjs');
const file = path.join(root, 'imports/E-TEST-2026-01/英语笔试-120分.json');
const catalog = path.join(root, 'js/data/importedPapers.js');
const id = 'IMPORTED-e338234baa72f72dce4c72bb';
function test(name, fn) { try { fn(); console.log('PASS',name); } catch(e) {console.error('FAIL',name,e.stack);process.exitCode=1;} }
// Scratch files live under the git-ignored tmp/ directory; a fresh checkout has none.
fs.mkdirSync(path.join(root, 'tmp'), { recursive: true });

test('Imported paper retains all written questions, source materials and accepted variants',()=>{
  const p=loadPapers().get(id);assert.ok(p);assert.equal(p.questions.length,47);assert.equal(p.total,120);
  assert.equal(p.questions.filter(q=>q.type==='mcq').length,35);assert.equal(p.questions.filter(q=>q.type==='fill').length,10);
  assert.equal(p.questions.filter(q=>q.type==='open').length,2);
  assert.deepEqual(Array.from(p.questions.slice(0,45),q=>q.id),Array.from({length:45},(_,i)=>'ETEST2026-01-Q'+(i+21)));
  assert.ok(p.questions.slice(0,45).every(q=>q.context.length>1000&&q.explanation.length>10));
  assert.deepEqual(Array.from(p.questions.find(q=>q.id.endsWith('Q64')).accepted),['towards']);
  assert.ok(p.questions.filter(q=>q.type==='open').every(q=>q.rubric.length===5&&q.answer.length>100));
  assert.equal(p.questions.reduce((n,q)=>n+q.points,0),120);
});

test('Repeated install is idempotent and conflicts cannot change the catalog',()=>{
  const before=fs.readFileSync(catalog,'utf8'),r=run([file],'install');
  assert.equal(r.results[0].status,'already-present');assert.equal(fs.readFileSync(catalog,'utf8'),before);
  const bad=path.join(root,'tmp/paper-conflict-'+process.pid+'.json');
  try {
    const payload=JSON.parse(fs.readFileSync(file,'utf8'));payload.paper.questions[0].answer='A';fs.writeFileSync(bad,JSON.stringify(payload));
    assert.throws(()=>run([bad],'install'),/内容不同/);assert.equal(fs.readFileSync(catalog,'utf8'),before);
    payload.paper.title='Should never be installed';payload.paper.total=1;fs.writeFileSync(bad,JSON.stringify(payload));
    assert.throws(()=>run([file,bad],'install'),/分值之和/);assert.equal(fs.readFileSync(catalog,'utf8'),before);
  } finally {if(fs.existsSync(bad))fs.unlinkSync(bad);}
});

test('Catalog and personal imports keep stable IDs and existing attempts usable',()=>{
  const c=makeRuntime().ctx;c.URL=URL;
  for(const f of ['data/physics','core/subjects','data/importedPapers','core/papers'])vm.runInContext(fs.readFileSync(path.join(root,'js',f+'.js'),'utf8'),c);
  const p=c.Papers.get(id),a=c.Papers.start(id).attempt;
  for(const q of a.snapshot.questions)a.drafts[q.id]=q.id.endsWith('Q64')?'towards':q.answer;
  assert.ok(c.Papers.submit(a.id).ok);assert.equal(a.objectiveScore,80);assert.equal(a.objectiveTotal,80);
  assert.equal(a.responses['ETEST2026-01-W1'].correct,null);
  assert.equal(c.Papers.import(JSON.parse(fs.readFileSync(file,'utf8'))).ok,false);
  const personal=JSON.parse(JSON.stringify(p));personal.id='PAPER-existing';c.Papers.state().custom[personal.id]=personal;
  const matches=c.Papers.all().filter(x=>x.title===p.title);assert.equal(matches.length,1);assert.equal(matches[0].id,personal.id);
  c.Store.save(true);c.Store.load();assert.equal(c.Papers.attempts(id)[0].objectiveScore,80);assert.equal(c.Papers.get(id).id,id);
});
