/* Actual app scripts with controlled DOM/localStorage/deferred flush. No browser or real IDB claim. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const {runtime, clone, click, open, body, tick, deferred, root} = require('./recovery-dom-runtime.cjs');
const tests = []; function test(name, run) { tests.push({name, run}); }
function ids(c) { return c.SpeechOutput.scenarios().map(s => s.id); }
function evidence(c) { const s = c.Store.get(); return clone({attempts:s.question_attempts, mastery:s.kbMastery, evidence:s.masteryEvidence, scores:s.skillScores, reviews:s.reviewQueue, lessons:s.lessons, contexts:s.contentLearning}); }
function enter(c, index = 0) { const id = ids(c)[index]; assert.equal(c.SpeechOutput.begin(id).ok, true); c.currentPage = 'speechOutput'; c.App.rerender(); return id; }
function panel(c, level = 3) { return c.document.querySelector('.speech-output-help[data-help-level="' + level + '"]'); }
function close(c, p) { p.open = false; p.dispatchEvent(new c.Event('toggle')); }
function answer(c, id, phase = 'micro') { return c.SpeechOutput.attempt(id).snapshot.stages[phase].reference.text; }
function dataEntry(c) { c.renderLesson('WRITE-0036'); click(c, '03 自己做'); click(c, '试写新情境（独立输出）'); }

test('Entry is optional, speech-only, and retains the original practice route', () => {
  const c = runtime(); c.renderLesson('WRITE-0036'); assert.equal(c.document.querySelector('textarea'), null);
  assert.equal(c.document.getElementById('view').textContent.includes('试写新情境（独立输出）'), false);
  click(c, '03 自己做'); assert.equal(c.document.querySelectorAll('.course-question').length, 1);
  assert.ok(c.document.getElementById('view').textContent.includes('原题巩固'));
  click(c, '试写新情境（独立输出）'); assert.equal(c.currentPage, 'speechOutput'); assert.equal(Object.keys(c.SpeechOutput.state().attempts).length, 0);
  assert.equal(c.document.querySelector('textarea'), null);
  for (const kid of ['WRITE-0028','WRITE-0038']) { c.renderLesson(kid); click(c, '03 自己做'); assert.equal(c.document.getElementById('view').textContent.includes('试写新情境（独立输出）'), false); }
});
test('Scenario one starts with micro; scenario two goes directly to full without self-check or original answers', () => {
  const c = runtime(), before = evidence(c), a = enter(c), b = enter(c, 1);
  assert.equal(c.SpeechOutput.attempt(a).phase, 'micro'); assert.equal(c.SpeechOutput.attempt(b).phase, 'full');
  assert.equal(c.document.querySelector('textarea').getAttribute('aria-label'), '完整发言稿初稿'); assert.deepEqual(evidence(c), before);
});
test('Typing persists a draft and reload resumes without creating another attempt', () => {
  const c = runtime(), id = enter(c), attemptId = c.SpeechOutput.attempt(id).id;
  const input = c.document.querySelector('textarea'); input.value = 'My own unfinished draft.'; input.dispatchEvent(new c.Event('input')); c.Store.save(true);
  const n = runtime({mem:c.mem}); n.currentPage = 'speechOutput'; n.App.rerender();
  assert.equal(n.document.querySelector('textarea').value, input.value); assert.equal(n.SpeechOutput.attempt(id).id, attemptId);
  n.SpeechOutput.begin(id); assert.equal(Object.keys(n.SpeechOutput.state().attempts).length, 1);
});
test('First submissions are immutable; revisions are separate and duplicate revision clicks are idempotent', () => {
  const c = runtime(), id = enter(c), t = c.SpeechOutput.token(id), before = evidence(c);
  assert.equal(c.SpeechOutput.submit(id, '', t).ok, false);
  assert.equal(c.SpeechOutput.submit(id, 'My first words.', t).ok, true); const original = clone(c.SpeechOutput.attempt(id).submissions.micro);
  assert.equal(c.SpeechOutput.submit(id, 'Do not replace.', t).already, true);
  assert.equal(c.SpeechOutput.draft(id, 'Cannot edit first.', false, t).ok, false);
  assert.equal(c.SpeechOutput.revise(id, 'My revised words.', t).ok, true);
  assert.equal(c.SpeechOutput.revise(id, 'My revised words.', t).already, true);
  assert.equal(c.SpeechOutput.attempt(id).revisions.micro.length, 1); assert.deepEqual(clone(c.SpeechOutput.attempt(id).submissions.micro), original); assert.deepEqual(evidence(c), before);
});
test('Micro and expansion remain one attempt and one submitted scenario', () => {
  const c = runtime(), id = enter(c); c.SpeechOutput.submit(id, 'Micro first.'); const aid = c.SpeechOutput.attempt(id).id, first = clone(c.SpeechOutput.attempt(id).firstSubmission);
  c.SpeechOutput.selectPhase(id, 'full'); c.SpeechOutput.submit(id, 'Full first.');
  assert.equal(c.SpeechOutput.attempt(id).id, aid); assert.deepEqual(clone(c.SpeechOutput.attempt(id).firstSubmission), first);
  assert.equal(c.SpeechOutput.summary().submitted, 1); assert.equal(c.SpeechOutput.summary().remaining, ids(c).length-1);
  assert.equal(Object.keys(c.SpeechOutput.attempt(id).submissions).length, 2);
});
test('Every help level carries into same-family expansion, without rewriting an earlier unassisted micro draft', () => {
  for (const n of [1,2,3]) { const c = runtime(), id = enter(c); c.SpeechOutput.submit(id, 'Before assistance.'); const old = clone(c.SpeechOutput.attempt(id).submissions.micro);
    c.SpeechOutput.recordHelp(id, n, c.SpeechOutput.token(id)); c.SpeechOutput.selectPhase(id, 'full'); c.SpeechOutput.submit(id, 'After assistance.');
    const s = c.SpeechOutput.attempt(id).submissions.full; assert.equal(s.help_level, n); assert.equal(s.hint_used, true); assert.equal(s.reference_seen, n === 3);
    assert.deepEqual(clone(c.SpeechOutput.attempt(id).submissions.micro), old); assert.equal(old.hint_used, false); }
});
test('Seeing scenario one does not falsely mark the distinct transfer scenario as exposed', () => {
  const c = runtime(), a = enter(c); c.SpeechOutput.recordHelp(a, 3); c.SpeechOutput.submit(a, 'Assisted.'); const b = enter(c, 1); c.SpeechOutput.submit(b, 'Independent transfer.');
  assert.equal(c.SpeechOutput.attempt(a).submissions.micro.hint_used, true); assert.equal(c.SpeechOutput.attempt(b).submissions.full.hint_used, false);
});
test('Repeated begins, entry changes and a new original-course round cannot reset help or first drafts', () => {
  const c = runtime(), id = enter(c); c.SpeechOutput.recordHelp(id, 3); c.SpeechOutput.submit(id, 'Keep me.'); const saved = clone(c.SpeechOutput.attempt(id));
  for (let i = 0; i < 3; i++) { dataEntry(c); c.SpeechOutput.begin(id); c.CourseContent.retry('K:WRITE-0036'); }
  assert.deepEqual(clone(c.SpeechOutput.attempt(id)), saved);
});
test('A family alias cannot create an extra first attempt', () => {
  const c = runtime(), id = enter(c), alias = clone(c.SpeechOutput.scenario(id)); alias.id = 'SO-ALIAS'; c.SPEECH_OUTPUT.scenarios.push(alias);
  assert.equal(c.SpeechOutput.begin(alias.id).ok, false); assert.equal(Object.keys(c.SpeechOutput.state().attempts).length, 1);
});
test('Self-check is optional, separately persisted, and cannot score or complete writing', () => {
  const c = runtime(), id = enter(c), before = evidence(c); c.SpeechOutput.selfAssess(id, 'I need a clearer reason.');
  assert.equal(Object.keys(c.SpeechOutput.state().selfAssessments).length, 1); assert.equal(c.SpeechOutput.attempt(id).firstSubmission, null);
  assert.equal(c.SpeechOutput.summary().submitted, 0); assert.deepEqual(evidence(c), before);
});
test('All submitted families show no new questions while revisions remain available', () => {
  const c = runtime(); for (const id of ids(c)) { c.SpeechOutput.begin(id); c.SpeechOutput.submit(id, 'My original answer.'); }
  c.currentPage = 'speechOutput'; c.App.rerender(); assert.ok(c.document.getElementById('view').textContent.includes('目前没有新题'));
  assert.ok(c.document.querySelector('textarea[aria-label="完整发言稿修订稿"]')); assert.equal(c.SpeechOutput.summary().submitted, ids(c).length);
});
test('All three help contents are absent from the DOM until their own transaction and durable flush succeed', async () => {
  const c = runtime(), id = enter(c), before = evidence(c);
  for (const level of [1,2,3]) { const d = deferred(), p = panel(c, level), help = c.SpeechOutput.attempt(id).snapshot.stages.micro.help[level - 1].text; c.Store.flush = () => d.promise;
    assert.equal(c.document.getElementById('view').textContent.includes(help), false); open(c, p); open(c, p); await tick();
    assert.equal(body(p).textContent, ''); assert.equal(body(p).hidden, true); assert.equal(c.SpeechOutput.attempt(id).help.micro.level, level);
    d.resolve({ok:true,pending:false}); await tick(); assert.equal(body(p).hidden, false); assert.ok(body(p).textContent.includes(help)); close(c, p); }
  assert.deepEqual(evidence(c), before);
});
test('Write failure prevents any hint DOM, preserves durable state, and safely retries', async () => {
  const c = runtime(), id = enter(c), old = clone(c.SpeechOutput.attempt(id)), p = panel(c); c.failWrites(true); open(c, p); await tick();
  assert.equal(p.open, false); assert.equal(body(p).textContent, ''); assert.deepEqual(clone(c.SpeechOutput.attempt(id)), old);
  c.failWrites(false); open(c, p); await tick(); assert.equal(body(p).hidden, false); assert.ok(body(p).textContent.includes(answer(c, id)));
});
test('Rejected, missing, failed and pending flushes never construct a reference', async () => {
  for (const mode of ['reject','missing','failed','pending']) { const c = runtime(); enter(c); const p = panel(c), original = c.Store.flush;
    if (mode === 'missing') delete c.Store.flush; else c.Store.flush = () => mode === 'reject' ? Promise.reject(Error('blocked')) : Promise.resolve({ok:mode === 'pending',pending:mode === 'pending',error:'blocked'});
    open(c, p); await tick(); assert.equal(p.open, false); assert.equal(body(p).hidden, true); assert.equal(body(p).textContent, '');
    c.Store.flush = original; open(c, p); await tick(); assert.equal(body(p).hidden, false); }
});
test('Repeated reference opens persist an idempotent request and never create writing evidence', async () => {
  const c = runtime(), id = enter(c), p = panel(c); open(c, p); await tick(); const old = clone(c.SpeechOutput.attempt(id).help);
  close(c, p); open(c, p); await tick(); assert.deepEqual(clone(c.SpeechOutput.attempt(id).help), old); assert.equal(c.SpeechOutput.summary().submitted, 0); assert.equal(c.Store.get().question_attempts.length, 0);
});
test('Close, detach, navigation, phase, source-answer, saved-answer and attempt races fail closed', async () => {
  for (const mode of ['close','detach','navigation','phase','source','snapshot','attempt','selection','phase-back']) {
    const c = runtime(), id = enter(c), p = panel(c), d = deferred(); c.Store.flush = () => d.promise; open(c, p); await tick();
    if (mode === 'close') close(c, p); if (mode === 'detach') p.remove(); if (mode === 'navigation') c.currentPage = 'courseStudy';
    if (mode === 'phase' || mode === 'phase-back') c.SpeechOutput.selectPhase(id, 'full'); if (mode === 'phase-back') c.SpeechOutput.selectPhase(id, 'micro');
    if (mode === 'source') c.SPEECH_OUTPUT.scenarios[0].stages.micro.reference.text += 'changed';
    if (mode === 'snapshot') c.SpeechOutput.attempt(id).snapshot.stages.micro.reference.text += 'changed';
    if (mode === 'attempt') c.SpeechOutput.attempt(id).id += '-changed'; if (mode === 'selection') c.SpeechOutput.begin(ids(c)[1]);
    d.resolve({ok:true,pending:false}); await tick(); assert.equal(body(p).textContent, '', mode); assert.equal(body(p).hidden, true, mode);
  }
});
test('Late save cannot overwrite newer input or submit on a different phase', () => {
  const c = runtime(), id = enter(c), old = c.SpeechOutput.token(id); c.SpeechOutput.selectPhase(id, 'full');
  assert.equal(c.SpeechOutput.submit(id, 'Stale micro.', old).ok, false); assert.equal(c.SpeechOutput.draft(id, 'Stale draft.', false, old).ok, false);
  assert.equal(Object.keys(c.SpeechOutput.attempt(id).submissions).length, 0);
});
test('Transfer micro support is voluntary, guarded before construction, and carries assistance into full', async () => {
  const c = runtime(), id = enter(c, 1); assert.equal(c.SpeechOutput.helpLevel(c.SpeechOutput.attempt(id)), 0);
  assert.equal(c.SpeechOutput.selectPhase(id, 'micro').ok, true); const d = deferred(); c.Store.flush = () => d.promise; c.App.rerender();
  const p = c.document.querySelector('.speech-support-stage'); assert.ok(p); await tick(); assert.equal(body(p).textContent, '');
  assert.equal(c.document.getElementById('view').textContent.includes(c.SpeechOutput.attempt(id).snapshot.stages.micro.instruction), false);
  d.resolve({ok:true,pending:false}); await tick(); assert.equal(body(p).hidden, false); assert.ok(body(p).querySelector('textarea'));
  c.SpeechOutput.selectPhase(id, 'full'); c.SpeechOutput.submit(id, 'Supported transfer.'); assert.equal(c.SpeechOutput.attempt(id).submissions.full.help_level, 2);
});
test('A failed transfer-support flush exposes no stage instruction or editor', async () => {
  const c = runtime(), id = enter(c, 1); c.SpeechOutput.selectPhase(id, 'micro'); c.Store.flush = () => Promise.resolve({ok:false,error:'blocked'}); c.App.rerender(); await tick();
  const p = c.document.querySelector('.speech-support-stage'); assert.equal(body(p).textContent, ''); assert.equal(body(p).querySelector('textarea'), null);
});
test('UI submit waits for durable save and double-click cannot duplicate first submission', async () => {
  const c = runtime(), id = enter(c), input = c.document.querySelector('textarea'), d = deferred(); input.value = 'My first UI draft.'; c.Store.flush = () => d.promise;
  click(c, '提交初稿（待评价）'); click(c, '提交初稿（待评价）'); await tick(); assert.equal(Object.keys(c.SpeechOutput.attempt(id).submissions).length, 1);
  assert.equal(c.document.querySelector('.speech-first-draft'), null); d.resolve({ok:true,pending:false}); await tick();
  assert.ok(c.document.querySelector('.speech-first-draft').textContent.includes(input.value));
});
test('Submission, revision, self-check and phase mutations roll back on synchronous write failures', () => {
  for (const mode of ['submit','revise','self','phase']) { const c = runtime(), id = enter(c); if (mode === 'revise') c.SpeechOutput.submit(id, 'Original.'); const old = clone(c.SpeechOutput.state()); c.failWrites(true);
    const result = mode === 'submit' ? c.SpeechOutput.submit(id, 'Unsaved.') : mode === 'draft' ? c.SpeechOutput.draft(id, 'Unsaved.', false) : mode === 'revise' ? c.SpeechOutput.revise(id, 'Unsaved.') : mode === 'self' ? c.SpeechOutput.selfAssess(id, 'Unsaved.') : c.SpeechOutput.selectPhase(id, 'full');
    assert.equal(result.ok, false); assert.deepEqual(clone(c.SpeechOutput.state()), old); assert.ok(c.Store.recoveryJSON().includes('speechOutput')); }
});
test('Old schema backups gain an empty independent area without rewriting existing answers or exposure snapshots', () => {
  const c = runtime(), s = c.Store.get(); s.schema = 2; delete s.speechOutput; s.question_attempts.push({attempt_id:'old',value:'Old text'}); s.contentLearning.contexts['K:WRITE-0036'] = {responses:{legacy:{value:'old'}},exposures:{old:'2000-01-01'}};
  const before = evidence(c), n = runtime(); assert.equal(n.Store.importJSON(JSON.stringify(s), 'replace'), true); assert.equal(n.Store.get().schema, 3);
  assert.deepEqual(clone(n.SpeechOutput.state()), {version:1,attempts:{},selfAssessments:{}}); assert.deepEqual(evidence(n), before);
});
test('Export/replace/reload preserve first drafts, revisions, phase, self-check and cross-stage exposure', () => {
  const c = runtime(), id = enter(c); c.SpeechOutput.submit(id, 'First micro.'); c.SpeechOutput.recordHelp(id, 3); c.SpeechOutput.revise(id, 'Revised micro.'); c.SpeechOutput.selfAssess(id, 'My check.'); c.SpeechOutput.selectPhase(id, 'full'); c.SpeechOutput.draft(id, 'Expanded unfinished.', false);
  const saved = clone(c.SpeechOutput.state()), exported = c.Store.exportJSON(), n = runtime(); n.Store.importJSON(exported, 'replace'); assert.deepEqual(clone(n.SpeechOutput.state()), saved); n.Store.load(); assert.deepEqual(clone(n.SpeechOutput.state()), saved);
  assert.equal(JSON.parse(exported)._schema, 3); assert.equal(n.SpeechOutput.submit(id, 'Expanded finished.').submission.reference_seen, true);
});
test('Merge conflicts keep a whole local attempt; separate remote families import without blending immutable drafts', () => {
  const c = runtime(), id = enter(c); c.SpeechOutput.submit(id, 'Local first.'); c.SpeechOutput.recordHelp(id, 3); const local = clone(c.SpeechOutput.attempt(id));
  const n = runtime(); n.SpeechOutput.begin(id); n.SpeechOutput.submit(id, 'Other first.'); n.SpeechOutput.begin(ids(n)[1]); n.SpeechOutput.submit(ids(n)[1], 'Other family.');
  assert.throws(() => c.Store.importJSON(n.Store.exportJSON(), 'merge'), /冲突/); const preview = c.Store.previewImport(n.Store.exportJSON(), 'merge'); assert.ok(preview.conflicts.some(x => x === '.speechOutput.attempts.' + id));
  c.Store.importJSON(n.Store.exportJSON(), 'merge', 'keep-local'); assert.deepEqual(clone(c.SpeechOutput.attempt(id)), local); assert.equal(c.SpeechOutput.summary().submitted, 2);
});
test('Damaged or future independent records fail closed without silently discarding first drafts', () => {
  for (const mutate of [s => s.version = 9, s => s.attempts = [], s => s.attempts.bad = null, s => s.attempts.bad = {submissions:{micro:{text:'KEEP THIS'}}}, s => s.selfAssessments = 'bad']) {
    const c = runtime(); mutate(c.Store.get().speechOutput); const before = JSON.stringify(c.Store.get().speechOutput); assert.equal(c.SpeechOutput.ready(), false);
    assert.equal(c.SpeechOutput.begin(ids(c)[0]).ok, false); c.currentPage = 'speechOutput'; assert.doesNotThrow(() => c.App.rerender()); assert.ok(c.document.getElementById('view').textContent.includes('原数据已保留'));
    assert.equal(JSON.stringify(c.Store.get().speechOutput), before); assert.ok(c.Store.exportJSON().includes('speechOutput'));
  }
});
test('Malformed source data fails closed without rebuilding or erasing saved work', () => {
  const c = runtime(), id = enter(c); c.SpeechOutput.submit(id, 'Keep saved work.'); const old = clone(c.SpeechOutput.state()); c.SPEECH_OUTPUT.scenarios[0].stages.micro.reference = null;
  assert.doesNotThrow(() => c.App.rerender()); assert.ok(c.document.getElementById('view').textContent.includes('内容暂不可用')); assert.deepEqual(clone(c.SpeechOutput.state()), old);
  c.SPEECH_OUTPUT.scenarios[0] = null; assert.doesNotThrow(() => c.App.rerender()); assert.ok(c.document.getElementById('view').textContent.includes('内容暂不可用')); assert.deepEqual(clone(c.SpeechOutput.state()), old);
});
test('Original three lessons, seven questions and original exposure contracts remain separate', async () => {
  const c = runtime(), kids = ['WRITE-0036','WRITE-0028','WRITE-0038']; const qids = c.SPEECH_OUTPUT.exposure_contract.legacy_question_ids;
  const snapshot = () => clone({questions:qids.map(id => c.COURSE_CONTENT.questions[id]),lessons:kids.map(id => c.CourseContent.lesson(id)),maps:kids.map(id => c.CourseContent.reviewedExampleReferences(id))});
  const old = snapshot(), before = evidence(c), id = enter(c), p = panel(c); open(c, p); await tick(); c.SpeechOutput.submit(id, 'New original text.'); c.SpeechOutput.selfAssess(id, 'Optional.');
  assert.equal(qids.length, 7); assert.deepEqual(snapshot(), old); assert.deepEqual(evidence(c), before); qids.forEach(id => assert.equal(c.LearningEvidence.seen(c.COURSE_CONTENT.questions[id]), false));
});

test('Explicitly damaged speech areas survive import and reload without being defaulted away', () => {
  for (const value of [null, [], 'damaged', {}, {version:1,attempts:null,selfAssessments:{}}, {version:1,attempts:{},selfAssessments:null}]) {
    const c = runtime(), incoming = clone(c.Store.get()); incoming.speechOutput = value; c.Store.importJSON(JSON.stringify(incoming), 'replace');
    assert.deepEqual(clone(c.Store.get().speechOutput), value); assert.equal(c.SpeechOutput.ready(), false); c.Store.load();
    assert.deepEqual(clone(c.Store.get().speechOutput), value); assert.equal(c.SpeechOutput.begin(ids(c)[0]).ok, false);
    c.currentPage = 'speechOutput'; assert.doesNotThrow(() => c.App.rerender()); assert.ok(c.document.getElementById('view').textContent.includes('原数据已保留'));
  }
});
test('Inconsistent first-submission and assistance metadata cannot masquerade as fresh independent evidence', () => {
  const mutations = [a => a.firstSubmission = null, a => a.firstSubmission.submission_id = 'not-the-first', a => delete a.firstSubmission,
    a => { a.help.micro.requests[3] = {level:3,at:'2026-10-03'}; a.help.micro.level = 0; }, a => a.help.micro.level = 3,
    a => { a.help.micro.requests[1] = {level:2,at:'2026-10-03'}; a.help.micro.level = 1; }, a => a.submissions.micro.hint_used = true];
  for (const mutate of mutations) { const c = runtime(), id = enter(c); c.SpeechOutput.submit(id, 'Preserve my first.'); mutate(c.SpeechOutput.attempt(id));
    const old = clone(c.SpeechOutput.state()); assert.equal(c.SpeechOutput.ready(), false); assert.equal(c.SpeechOutput.begin(id).ok, false);
    c.App.rerender(); assert.ok(c.document.getElementById('view').textContent.includes('原数据已保留')); assert.deepEqual(clone(c.SpeechOutput.state()), old);
  }
});
test('Rubric is absent before first submission, then opens lazily as level-one support for later work', async () => {
  const c = runtime(), id = enter(c), rubric = c.SpeechOutput.attempt(id).snapshot.stages.micro.rubric[0];
  assert.equal(c.document.querySelector('.speech-self-check'), null); assert.equal(c.document.getElementById('view').textContent.includes(rubric.revision_prompt), false);
  c.SpeechOutput.submit(id, 'My independent initial answer.'); const original = clone(c.SpeechOutput.attempt(id).submissions.micro); c.App.rerender();
  const p = c.document.querySelector('.speech-self-check'), d = deferred(); c.Store.flush = () => d.promise; assert.equal(body(p).textContent, ''); open(c, p); await tick();
  assert.equal(body(p).textContent, ''); d.resolve({ok:true,pending:false}); await tick(); assert.ok(body(p).textContent.includes(rubric.revision_prompt));
  assert.equal(c.SpeechOutput.helpLevel(c.SpeechOutput.attempt(id)), 1); assert.deepEqual(clone(c.SpeechOutput.attempt(id).submissions.micro), original);
  c.SpeechOutput.selectPhase(id, 'full'); c.SpeechOutput.submit(id, 'My expansion after self-check.'); assert.equal(c.SpeechOutput.attempt(id).submissions.full.help_level, 1);
});
test('Rubric write/flush failures and navigation races reveal none of its revision suggestions', async () => {
  for (const mode of ['write','flush','navigation','phase']) { const c = runtime(), id = enter(c); c.SpeechOutput.submit(id, 'Original.'); c.App.rerender();
    const p = c.document.querySelector('.speech-self-check'), d = deferred(); c.Store.flush = () => d.promise;
    if (mode === 'write') c.failWrites(true); open(c, p); await tick();
    if (mode === 'navigation') c.currentPage = 'courseStudy'; if (mode === 'phase') c.SpeechOutput.selectPhase(id, 'full');
    d.resolve({ok:mode !== 'flush',pending:false,error:'blocked'}); await tick(); assert.equal(body(p).textContent, '', mode); assert.equal(body(p).hidden, true, mode);
  }
});
test('Real app hash boot and later routing select English and highlight courses for independent output', async () => {
  const c = runtime(); c.Subjects.select('biology'); c.Store.save(true); c.location.hash = '#speechOutput';
  c.addEventListener = (...args) => c.document.defaultView.addEventListener(...args); c.fetch = async () => { throw Error('Offline test, no network'); }; c.matchMedia = () => ({matches:false,addEventListener(){}});
  const sample = c.document.getElementById('subjectSelect');
  if(sample){let proto = Object.getPrototypeOf(sample);
    while (proto && !Object.getOwnPropertyDescriptor(proto, 'value')) proto = Object.getPrototypeOf(proto);
    const descriptor = Object.getOwnPropertyDescriptor(proto, 'value'); if (!descriptor.set) Object.defineProperty(proto, 'value', {configurable:true,get:descriptor.get,set(value){for(const option of this.options) option.selected = option.value === String(value);}});
  }
  vm.runInContext(fs.readFileSync(path.join(root,'js/ui/app.js'),'utf8'), c, {filename:'js/ui/app.js'}); await tick(); await tick();
  assert.equal(c.App.current(), 'speechOutput'); assert.equal(c.Subjects.active(), 'english'); assert.equal(c.document.querySelector('.report'), null);
  assert.ok(c.document.querySelector('.nav-item[data-page="courses"]').classList.contains('active')); assert.ok(c.document.getElementById('brandVer').textContent.includes('英语'));
  c.Subjects.select('physics'); c.App.go('speechOutput'); assert.equal(c.Subjects.active(), 'english');
});
test('Store.flush waits for the storage adapter queue before any reference DOM is constructed', async () => {
  const c = runtime(), id = enter(c), p = panel(c), d = deferred(); let raw = c.mem[c.Store.KEY], writes = 0;
  c.StorageDB = {active:() => true,raw:() => raw,save:value => {raw = value; writes++; return d.promise;},flush:() => d.promise};
  open(c, p); await tick(); assert.ok(writes >= 2); assert.equal(body(p).textContent, ''); d.resolve(); await tick();
  assert.equal(body(p).hidden, false); assert.ok(body(p).textContent.includes(answer(c, id))); assert.equal(c.Store.saveStatus().pending, false);
});

test('Historical submission help cannot be cleared to make expansion look unassisted after import', () => {
  const c = runtime(), id = enter(c); c.SpeechOutput.recordHelp(id, 3); c.SpeechOutput.submit(id, 'An assisted first draft.');
  const incoming = clone(c.Store.get()); incoming.speechOutput.attempts[id].help = {micro:{level:0,requests:{}},full:{level:0,requests:{}}};
  const n = runtime(); n.Store.importJSON(JSON.stringify(incoming), 'replace');
  const before = clone(n.SpeechOutput.state()); assert.equal(n.SpeechOutput.ready(), false); assert.equal(n.SpeechOutput.begin(id).ok, false);
  assert.equal(n.SpeechOutput.selectPhase(id, 'full').ok, false); assert.equal(n.SpeechOutput.submit(id, 'Cannot wash assistance.').ok, false);
  n.Store.load(); assert.deepEqual(clone(n.SpeechOutput.state()), before); n.currentPage = 'speechOutput'; n.App.rerender(); assert.ok(n.document.getElementById('view').textContent.includes('原数据已保留'));
});
test('Historical revisions require their own stage original and cannot exceed stored family assistance', () => {
  for (const mode of ['orphan','lowered-help']) { const c = runtime(), id = enter(c); c.SpeechOutput.submit(id, 'First draft.'); c.SpeechOutput.recordHelp(id, 3); c.SpeechOutput.revise(id, 'Revised with reference.');
    const incoming = clone(c.Store.get()), a = incoming.speechOutput.attempts[id];
    if (mode === 'orphan') { delete a.submissions.micro; a.firstSubmission = null; } else a.help = {micro:{level:0,requests:{}},full:{level:0,requests:{}}};
    const n = runtime(); n.Store.importJSON(JSON.stringify(incoming), 'replace'); const before = clone(n.SpeechOutput.state());
    assert.equal(n.SpeechOutput.ready(), false, mode); assert.equal(n.SpeechOutput.begin(id).ok, false); n.Store.load(); assert.deepEqual(clone(n.SpeechOutput.state()), before);
  }
});
test('A later stage submission cannot be relabeled as the first submission', () => {
  const c = runtime(), id = enter(c); c.SpeechOutput.submit(id, 'Micro first.'); c.advance(1000); c.SpeechOutput.selectPhase(id, 'full'); c.SpeechOutput.submit(id, 'Full later.');
  const a = c.SpeechOutput.attempt(id); a.firstSubmission = {stage:'full',at:a.submissions.full.at,submission_id:a.submissions.full.id};
  const before = clone(c.SpeechOutput.state()); assert.equal(c.SpeechOutput.ready(), false); assert.equal(c.SpeechOutput.begin(id).ok, false); assert.deepEqual(clone(c.SpeechOutput.state()), before);
});
test('Only pre-schema-three data gets a missing speech area; current-schema omissions fail closed', () => {
  for (const schema of [1,2,3]) { const c = runtime(), incoming = clone(c.Store.get()); incoming.schema = schema; delete incoming.speechOutput; const n = runtime(); n.Store.importJSON(JSON.stringify(incoming), 'replace'); n.Store.load();
    if (schema === 1 || schema === 2) { assert.equal(n.SpeechOutput.ready(), true); assert.deepEqual(clone(n.SpeechOutput.state()), {version:1,attempts:{},selfAssessments:{}}); }
    else { assert.equal(Object.prototype.hasOwnProperty.call(n.Store.get(), 'speechOutput'), false); assert.equal(n.SpeechOutput.ready(), false); assert.equal(n.SpeechOutput.begin(ids(n)[0]).ok, false); n.currentPage = 'speechOutput'; assert.doesNotThrow(() => n.App.rerender()); }
  }
});

test('Ambiguous schema and explicit damaged-area matrix stays fail-closed across reload and export/import while preserving history', () => {
  const c = runtime(), id = enter(c); c.SpeechOutput.recordHelp(id, 3); c.SpeechOutput.submit(id, 'Keep this assisted speech.');
  c.Store.get().question_attempts.push({attempt_id:'legacy-attempt',value:'Keep legacy answer',snapshot:{prompt:'Original task'}});
  c.Store.get().contentLearning.contexts['K:WRITE-0036'] = {responses:{legacy:{value:'Keep old response'}},exposures:{legacy:'2020-01-01'},history:[{responses:{older:{value:'Keep historical response'}}}]};
  const base = clone(c.Store.get()), oldEvidence = evidence(c), completeArea = clone(c.SpeechOutput.state());
  const schemas = [undefined,null,0,4,'2'], damaged = [null,[],{}, {version:1,attempts:null,selfAssessments:{}}];
  const rows = schemas.map(schema => ({schema,area:'missing',ready:false})).concat(
    schemas.map(schema => ({schema,area:'complete',ready:true})),
    [1,2,3].concat(schemas).flatMap(schema => damaged.map(area => ({schema,area,ready:false})))
  );
  for (const row of rows) {
    const incoming = clone(base); if (row.schema === undefined) delete incoming.schema; else incoming.schema = row.schema;
    if (row.area === 'missing') delete incoming.speechOutput; else incoming.speechOutput = row.area === 'complete' ? clone(completeArea) : clone(row.area);
    const n = runtime();
    if(row.schema!==undefined && ![1,2,3].includes(row.schema)){
      const before=n.Store.exportJSON();assert.throws(()=>n.Store.importJSON(JSON.stringify(incoming),'replace'),/schema|更新版本/);assert.equal(n.Store.exportJSON(),before);continue;
    }
    n.Store.importJSON(JSON.stringify(incoming), 'replace');
    function verify(context) {
      assert.equal(context.SpeechOutput.ready(), row.ready, JSON.stringify(row)); assert.deepEqual(evidence(context), oldEvidence);
      if (row.area === 'missing') assert.equal(Object.prototype.hasOwnProperty.call(context.Store.get(), 'speechOutput'), false);
      else assert.deepEqual(clone(context.Store.get().speechOutput), row.area === 'complete' ? completeArea : row.area);
      if (!row.ready) { assert.equal(context.SpeechOutput.begin(id).ok, false); context.currentPage = 'speechOutput'; assert.doesNotThrow(() => context.App.rerender()); }
      else assert.equal(context.SpeechOutput.attempt(id).submissions.micro.reference_seen, true);
    }
    verify(n); n.Store.load(); verify(n); const again = runtime(); again.Store.importJSON(n.Store.exportJSON(), 'replace'); again.Store.load(); verify(again);
  }
});

test('Debounced draft failures keep the latest text exportable and retry flush restores it',async()=>{
 const c=runtime(),id=enter(c);c.failWrites(true);assert.equal(c.SpeechOutput.draft(id,'Latest unsaved words.').ok,true);
 assert.equal(c.SpeechOutput.attempt(id).drafts.micro,'Latest unsaved words.');assert.equal((await c.Store.flush()).ok,false);
 assert.ok(c.Store.exportJSON().includes('Latest unsaved words.'));c.failWrites(false);assert.equal((await c.Store.flush()).ok,true);
 const n=runtime({mem:c.mem});assert.equal(n.SpeechOutput.attempt(id).drafts.micro,'Latest unsaved words.');
});
function feedbackSetup(){
 const c=runtime(),id=enter(c);c.SpeechOutput.submit(id,'I suggest sharing speaking time.');c.App.rerender();const target=c.SpeechOutput.feedbackTarget(id);
 const requirement=c.SpeechOutput.attempt(id).snapshot.stages.micro.rubric[0].criterion;
 const feedback={strengths:[{quote:'I suggest sharing speaking time.',reason:'清楚提出安排'}],changes:[{quote:'',requirement,suggestion:'按这个要点补充具体事实与作用'}]};
 c.AI={available:()=>true,state:()=>({status:{configured:true}}),config:()=>({model:'fake',maxTokens:4000,timeoutMs:60000}),explainError:e=>e.message,generate:async()=>({ok:true,content:JSON.stringify(feedback),meta:{model:'fake'}})};
 return {c,id,target,feedback};
}
test('Explicit feedback preserves the initial draft, binds exact source and never writes scores',async()=>{
 const {c,id,target,feedback}=feedbackSetup(),before=evidence(c),original=clone(c.SpeechOutput.attempt(id).submissions.micro);let calls=0,messages;
 c.AI.generate=async m=>{calls++;messages=m;return {ok:true,content:JSON.stringify(feedback),meta:{model:'fake'}}};
 click(c,'AI 反馈当前稿（可选）');click(c,'AI 反馈当前稿（可选）');await tick();
 assert.equal(calls,1);const row=c.SpeechOutput.attempt(id).feedback.micro[0];assert.equal(row.source_id,target.id);assert.equal(row.source_text,target.text);
 assert.deepEqual(clone(c.SpeechOutput.attempt(id).submissions.micro),original);assert.deepEqual(evidence(c),before);
 assert.ok(!JSON.stringify(messages).includes(c.SpeechOutput.attempt(id).snapshot.stages.micro.reference.text));
 assert.equal(c.SpeechOutput.helpLevel(c.SpeechOutput.attempt(id)),1);
 const n=runtime({mem:c.mem});assert.deepEqual(clone(n.SpeechOutput.attempt(id).feedback.micro),clone(c.SpeechOutput.attempt(id).feedback.micro));
});
test('Feedback rejects invented quotes and stale revision targets',()=>{
 const {c,id,target,feedback}=feedbackSetup();feedback.strengths[0].quote='This sentence was never written.';
 assert.equal(c.SpeechOutput.recordFeedback(id,target.id,feedback,'fake',c.SpeechOutput.token(id)).ok,false);
 c.SpeechOutput.revise(id,'A newer revision.');assert.equal(c.SpeechOutput.recordFeedback(id,target.id,{strengths:[],changes:[]},'fake',c.SpeechOutput.token(id)).ok,false);
 assert.equal(c.SpeechOutput.attempt(id).feedback,undefined);
});
test('Feedback waits for help persistence, cancellation and navigation discard late model responses',async()=>{
 for(const mode of ['flush','cancel','navigation']){
  const {c,id,feedback}=feedbackSetup(),d=deferred();let calls=0,signal;
  c.AI.generate=(m,o)=>{calls++;signal=o.signal;return d.promise};if(mode==='flush')c.Store.flush=async()=>({ok:false});
  click(c,'AI 反馈当前稿（可选）');await tick();
  if(mode==='flush'){assert.equal(calls,0);continue;}
  assert.equal(calls,1);if(mode==='cancel')click(c,'取消反馈');else{c.App.go('courses');c.SpeechOutputUI.onPageRendered();}
  assert.equal(signal.aborted,true);d.resolve({ok:true,content:JSON.stringify(feedback),meta:{model:'fake'}});await tick();
  assert.equal(c.SpeechOutput.attempt(id).feedback,undefined);assert.equal(c.SpeechOutput.attempt(id).submissions.micro.text,'I suggest sharing speaking time.');
 }
});
(async () => {
  const results = [];
  for (const {name,run} of tests) { try { await run(); results.push({name,passed:true}); console.log('PASS ' + name); } catch (error) { results.push({name,passed:false,error:String(error.stack || error)}); console.error('FAIL ' + name + '\n' + error.stack); } }
  const report = {scope:'Independent speech runtime, Store backup compatibility, actual page scripts with controlled DOM/localStorage/deferred flush; no browser, device or real IndexedDB validation',passed:results.filter(x => x.passed).length,total:results.length,results};
  const out = path.join(root, 'docs/reviews/english-independent-output-20261003'); fs.mkdirSync(out, {recursive:true}); fs.writeFileSync(path.join(out, 'runtime.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({passed:report.passed,total:report.total})); if (report.passed !== report.total) process.exitCode = 1;
})();
