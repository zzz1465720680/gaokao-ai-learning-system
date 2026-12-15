/* Offline paper registry. User imports are validated before any state mutation. */
(function (global) {
  'use strict';
  var builtin = {}, catalog = {}, clone = function (v) { return JSON.parse(JSON.stringify(v)); };
  function state() {
    var s = Store.get(); s.paperLibrary = s.paperLibrary || { custom: {}, attempts: {} };
    return s.paperLibrary;
  }
  function englishQuestion(q) {
    return { id: q.id, knowledge_id: q.knowledge_id, type: q.type, prompt: q.prompt,
      context: q.material_id && COURSE_CONTENT.materials[q.material_id] ? COURSE_CONTENT.materials[q.material_id].body : '',
      options: q.options || [], option_ids: q.option_ids || [], answer: q.type === 'mcq' ? q.answer_id : q.answer,
      accepted: q.accepted || [], explanation: q.explain, rubric: q.rubric || [], points: 1 };
  }
  function add(p) { p.year = 2026; p.region = '通用'; p.kind = 'original'; p.source = '本地原创课程选题组卷 · 非高考真题'; p.total = p.questions.reduce(function (n, q) { return n + q.points; }, 0); builtin[p.id] = p; }
  var eq = Object.values(COURSE_CONTENT.questions);
  add({ id: 'BUILTIN-EN-GRAMMAR', subject: 'english', title: '英语 · 句法基础练习卷', minutes: 20,
    description: '围绕句子结构、时态与从句核对基础；得分仅为本卷练习分。',
    questions: ['GRAM-0001', 'GRAM-0002', 'GRAM-0003', 'GRAM-0004', 'GRAM-0005', 'GRAM-0006'].map(function (id) { return eq.find(function (q) { return q.knowledge_id === id && q.type !== 'open'; }); }).filter(Boolean).map(englishQuestion) });
  var rm = Object.values(COURSE_CONTENT.materials).filter(function (m) { return m.type === 'reading'; }).slice(0, 2);
  add({ id: 'BUILTIN-EN-READING', subject: 'english', title: '英语 · 阅读理解练习卷', minutes: 25,
    description: '两篇完整原创阅读材料；作答后显示答案与解释。',
    questions: rm.reduce(function (a, m) { return a.concat(m.question_ids.map(function (id) { return englishQuestion(COURSE_CONTENT.questions[id]); })); }, []) });
  [
    ['BASE', '基础建模与运动描述', ['PHY-BASE-0001', 'PHY-BASE-0002', 'PHY-BASE-0003', 'PHY-MECH-0001', 'PHY-MECH-0002', 'PHY-MECH-0003']],
    ['MECH', '受力、能量与动量', ['PHY-MECH-0007', 'PHY-MECH-0009', 'PHY-MECH-0013', 'PHY-MECH-0034', 'PHY-MECH-0037', 'PHY-MECH-0042']],
    ['EM', '电场与电路', ['PHY-EM-0002', 'PHY-EM-0003', 'PHY-EM-0006', 'PHY-EM-0018', 'PHY-EM-0020', 'PHY-EM-0021']]
  ].forEach(function (group) {
    add({ id: 'BUILTIN-PHY-' + group[0], subject: 'physics', title: '物理 · ' + group[1] + '练习卷', minutes: 35,
      description: '6道概念与建模开放题。提交后对照参考自评，完成订正；不自动给分。',
      questions: group[2].map(function (kid) { var q = PHYSICS_CONTENT.questions[kid + '-check']; return { id: q.id, knowledge_id: kid, type: 'open', prompt: q.prompt, context: q.context, answer: q.answer, explanation: '', rubric: q.rubric, points: 4 }; }) });
  });
  function identity(p) { return JSON.stringify([p.subject, p.title, p.year]); }
  [['math', ['LOGIC', 'FUNC', 'GEO']], ['chemistry', ['BASE', 'PRIN', 'EXPT']], ['biology', ['CELL', 'GENE', 'ECO']]].forEach(function (entry) {
    var sid = entry[0], data = Subjects.data(sid); if (!data) return;
    entry[1].forEach(function (mid) {
      var lessons = data.order.map(function (kid) { return data.lessons.find(function (l) { return l.id === kid; }); }).filter(function (l) { return l.module === mid; }).slice(0, 6);
      add({ id: 'BUILTIN-' + sid.toUpperCase() + '-' + mid, subject: sid, title: Subjects.registry[sid].name + ' · ' + Subjects.moduleName(sid, mid) + '练习卷', minutes: 30,
        description: '6道原创开放题，选自本地知识库；作答后对照解析自评，不自动判分。已学过的题目用于巩固。',
        questions: lessons.map(function (l) { var q = data.questions[l.question_ids[1]]; return { id: q.id, knowledge_id: l.id, type: 'open', prompt: q.prompt, context: q.context, answer: q.answer, explanation: '', rubric: q.rubric, points: 4 }; }) });
    });
  });
  var importedRegistered = false;
  function ensureImportedLoaded() {
    if (importedRegistered || !Array.isArray(global.IMPORTED_PAPERS)) return;
    importedRegistered = true;
    global.IMPORTED_PAPERS.forEach(function (raw) {
      var p = validate(raw);
      if (!/^IMPORTED-[a-f0-9]{24}$/.test(raw.id) || catalog[raw.id] ||
          Object.values(builtin).concat(Object.values(catalog)).some(function (x) { return identity(x) === identity(p); })) {
        throw new Error('本地试卷目录存在无效或重复标识。');
      }
      p.id = raw.id;
      catalog[p.id] = p;
    });
  }
  function all() {
    ensureImportedLoaded();
    var custom = Object.values(state().custom), existing = new Set(custom.map(identity));
    return Object.values(builtin).concat(Object.values(catalog).filter(function(p){return !existing.has(identity(p));}), custom);
  }
  function get(id) {
    ensureImportedLoaded();
    return builtin[id] || state().custom[id] || catalog[id];
  }
  function safeURL(value) {
    if (!value) return '';
    try { var u = new URL(value); return ['http:', 'https:'].indexOf(u.protocol) >= 0 && !u.username && !u.password ? u.href : ''; } catch (_) { return ''; }
  }
  function validate(input) {
    var p = input && input.paper ? input.paper : input;
    if (!p || typeof p !== 'object' || Array.isArray(p)) throw new Error('试卷必须是一个对象。');
    function str(v, name, max, required) { if (typeof v !== 'string' || (required && !v.trim()) || v.length > max) throw new Error(name + '不能为空或超出长度限制。'); return v.trim(); }
    var sid = str(p.subject, '学科', 30, true);
    if (!Subjects.registry[sid] || !Subjects.registry[sid].enabled) throw new Error('请选择已接入的学科：英语、物理、数学、化学或生物。');
    var title = str(p.title, '标题', 120, true), year = Number(p.year);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new Error('年份应在2000至2100之间。');
    if (!['original', 'past', 'mock', 'school'].includes(p.kind)) throw new Error('请选择试卷类型。');
    var minutes = Number(p.minutes), total = Number(p.total);
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 300) throw new Error('建议时长应为1至300分钟。');
    var source = str(p.source || '', '来源', 500, true), url = safeURL(p.url || '');
    if (p.url && !url) throw new Error('来源链接必须是有效的 http 或 https 地址。');
    if (!Array.isArray(p.questions || []) || (p.questions || []).length > 150) throw new Error('题目列表格式不正确，最多150题。');
    var seen = new Set(), questions = (p.questions || []).map(function (q, i) {
      if (!q || !['mcq', 'fill', 'open'].includes(q.type)) throw new Error('第' + (i + 1) + '题题型应为mcq、fill或open。');
      var id = str(q.id, '题号', 100, true);
      if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(id) || ['constructor', 'prototype'].includes(id)) throw new Error('题号仅支持字母、数字、短横线和下划线，且不能使用保留名称。');
      if (seen.has(id)) throw new Error('存在重复题号：' + id); seen.add(id);
      var points = Number(q.points);
      if (!Number.isFinite(points) || points <= 0 || points > 150) throw new Error(id + '分值不正确。');
      var kid = q.knowledge_id || '';
      if (kid && !Subjects.card(sid, kid)) throw new Error(id + '绑定了不存在或其他学科的知识点。');
      var out = { id: id, knowledge_id: kid, type: q.type, points: points, prompt: str(q.prompt, '题干', 20000, true),
        context: str(q.context || '', '材料', 40000, false), answer: str(q.answer, '参考答案', 20000, true),
        explanation: str(q.explanation || '', '解析', 20000, false), accepted: [], options: [], option_ids: [], rubric: [] };
      if (q.type === 'mcq') {
        if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 8) throw new Error(id + '应有2至8个选项。');
        out.options = q.options.map(function (v) { return str(v, '选项', 5000, true); });
        out.option_ids = q.option_ids || q.options.map(function (_, n) { return String.fromCharCode(65 + n); });
        if (!Array.isArray(out.option_ids) || out.option_ids.length !== out.options.length || new Set(out.option_ids).size !== out.option_ids.length || out.option_ids.some(function (k) { return typeof k !== 'string' || !/^[A-H]$/.test(k); }) || !out.option_ids.includes(out.answer)) throw new Error(id + '选项编号与答案不匹配。');
      }
      if (q.audio) {
        // Listening audio must be a local asset shipped with the program, never a remote URL.
        if (typeof q.audio !== 'string' || !/^assets\/audio\/[A-Za-z0-9][A-Za-z0-9._-]{0,90}\.(mp3|m4a|wav|ogg)$/.test(q.audio)) throw new Error(id + '听力音频必须是 assets/audio/ 目录下的本地音频文件。');
        out.audio = q.audio;
      }
      if (q.transcript) out.transcript = str(q.transcript, '听力原文', 20000, false);
      if (q.accepted) { if (!Array.isArray(q.accepted) || q.accepted.length > 30) throw new Error(id + '可接受答案格式不正确。'); out.accepted = q.accepted.map(function (x) { return str(x, '可接受答案', 1000, true); }); }
      if (q.rubric) { if (!Array.isArray(q.rubric) || q.rubric.length > 20) throw new Error(id + '评价要点格式不正确。'); out.rubric = q.rubric.map(function (x) { return str(x, '评价要点', 2000, true); }); }
      return out;
    });
    var pdf = '';
    if (p.pdf) {
      if (typeof p.pdf !== 'string' || p.pdf.length > 8000000 || !/^data:application\/pdf;base64,JVBERi0[A-Za-z0-9+/=\r\n]*$/.test(p.pdf)) throw new Error('附件必须是有效PDF，最大约5MB。');
      pdf = p.pdf;
    }
    if (!questions.length && !url && !pdf) throw new Error('请提供试题、PDF附件或可访问的试卷链接。');
    if (!Number.isFinite(total) || total <= 0 || total > 1000) throw new Error('总分应大于0且不超过1000。');
    if (questions.length && Math.abs(questions.reduce(function (n, q) { return n + q.points; }, 0) - total) > 0.001) throw new Error('题目分值之和与总分不一致。');
    return { subject: sid, title: title, year: year, region: str(p.region || '未注明', '地区', 80, false), kind: p.kind,
      source: source, url: url, pdf: pdf, minutes: minutes, total: total, questions: questions,
      description: str(p.description || '自行收录的试卷，来源信息由收录者提供。', '说明', 1500, false) };
  }
  function importPaper(input) {
    var p; try { p = validate(input); } catch (e) { return { ok: false, reason: e.message }; }
    if (all().some(function (x) { return x.subject === p.subject && x.title === p.title && x.year === p.year; })) return { ok: false, reason: '相同学科、标题、年份的试卷已收录。' };
    return Store.transaction(function () { p.id = Store.uid('PAPER'); state().custom[p.id] = p; return { ok: true, paper: p }; });
  }
  function attempts(id) { return Object.values(state().attempts).filter(function (a) { return a && (!id || a.paperId === id); }).sort(function (a, b) { return String(b.startedAt || '').localeCompare(String(a.startedAt || '')); }); }
  function start(id) {
    var p = get(id); if (!p) return { ok: false, reason: '试卷不存在。' };
    var old = attempts(id).find(function (a) { return !a.submittedAt; });
    if (old) return { ok: true, attempt: old };
    return Store.transaction(function () {
      var snapshot = clone(p); delete snapshot.pdf;
      var fresh = {}; if (global.LearningEvidence) snapshot.questions.forEach(function(q) { fresh[q.id] = !LearningEvidence.seen(q); });
      var a = { id: Store.uid('PAPER-RUN'), paperId: id, subject: p.subject, startedAt: new Date().toISOString(), submittedAt: '', drafts: {}, responses: {}, reviews: {}, reflection: '', snapshot: snapshot, fresh: fresh };
      state().attempts[a.id] = a; return { ok: true, attempt: a };
    });
  }
  function submit(aid) {
    var a = state().attempts[aid];
    if (!a) return { ok: false, reason: '作答记录不存在。' };
    if (a.submittedAt) return { ok: true, already: true };
    var qs = a.snapshot.questions;
    if (!qs.length) return { ok: false, reason: '附件试卷请使用成绩补录。' };
    if (qs.some(function (q) { return !String(a.drafts[q.id] || '').trim() || (q.type === 'mcq' && !q.option_ids.includes(a.drafts[q.id])); })) return { ok: false, reason: '请完成全部题目再交卷；不会作答时可写明思路或卡点。' };
    return Store.transaction(function () {
      var norm = CourseContent.normalize, score = 0, max = 0;
      qs.forEach(function (q) {
        var v = a.drafts[q.id], correct = q.type === 'open' ? null : q.type === 'mcq' ? v === q.answer : [q.answer].concat(q.accepted || []).some(function (x) { return norm(x) === norm(v); });
        a.responses[q.id] = { value: v, correct: correct, independent: !!(a.fresh || {})[q.id] && (!global.LearningEvidence || !LearningEvidence.seen(q, a.id)) };
        if (correct !== null) { max += q.points; if (correct) score += q.points; }
      });
      a.objectiveScore = score; a.objectiveTotal = max;
      var startedMs = Date.parse(a.startedAt);
      a.submittedAt = new Date().toISOString(); a.elapsedMinutes = Math.max(1, isFinite(startedMs) ? Math.round((Date.now() - startedMs) / 60000) : 1);
      if (global.Remediation) Remediation.syncAttempt(a);
      return { ok: true, attempt: a };
    });
  }
  function externalResult(id, score, minutes, note) {
    var p = get(id), n = Number(score), m = Number(minutes);
    if (!p || p.questions.length) return { ok: false, reason: '当前试卷请通过在线作答提交。' };
    if (String(score).trim() === '' || !Number.isFinite(n) || n < 0 || n > p.total || String(minutes).trim() === '' || !Number.isFinite(m) || m <= 0 || m > 600) return { ok: false, reason: '请填写0至总分范围内的成绩，以及1至600分钟的用时。' };
    return Store.transaction(function () {
      var now = new Date().toISOString(), aid = Store.uid('PAPER-EXTERNAL');
      var snapshot = clone(p); delete snapshot.pdf;
      state().attempts[aid] = { id: aid, paperId: id, subject: p.subject, startedAt: now, submittedAt: now, selfReported: true, score: n, elapsedMinutes: m, reflection: String(note || ''), responses: {}, reviews: {}, snapshot: snapshot };
      return { ok: true, attempt: state().attempts[aid] };
    });
  }
  function review(aid, qid, value) {
    var a = state().attempts[aid], q = a && a.snapshot.questions.find(function(x) { return x.id === qid; });
    if (!q || !a.submittedAt || q.type !== 'open' || !['understood','again','teacher'].includes(value)) return {ok:false,reason:'请先提交本题，再选择自评状态。'};
    return Store.transaction(function() { a.reviews[qid] = value; if(global.Remediation) Remediation.syncAttempt(a); return {ok:true}; });
  }
  // Locally installed papers are validated like manual imports; personal attempts still live in Store.
  ensureImportedLoaded();
  // A paper mistake is retested with a *different* question from the same
  // knowledge point. Report, before the paper is stored, which questions cannot
  // support that, so the import preview can say so instead of failing later.
  function remediationGaps(p) {
    var rows = (p && p.questions) || [], out = { total: rows.length, unbound: 0, noVariant: 0 };
    rows.forEach(function (q) {
      if (!q.knowledge_id) { out.unbound++; return; }
      if (!global.LearningEvidence) return;
      var pool = LearningEvidence.pool(p.subject, q.knowledge_id) || [];
      if (!pool.some(function (x) { return !LearningEvidence.same(x, q); })) out.noVariant++;
    });
    return out;
  }
  global.Papers = { all: all, get: get, state: state, validate: validate, import: importPaper, safeURL: safeURL, review: review,
    remediationGaps: remediationGaps,
    attempts: attempts, start: start, submit: submit, externalResult: externalResult,
    kindNames: { original: '原创练习', past: '历年真题（自行收录）', mock: '模拟卷', school: '校内试卷' },
    template: function () { return { schema: 1, paper: { subject: 'physics', title: '我的物理专项练习', year: 2026, region: '通用', kind: 'original', source: '本人原创', minutes: 10, total: 4,
      questions: [{ id: 'Q1', knowledge_id: 'PHY-MECH-0003', type: 'open', points: 4, prompt: '物体从静止以2 m/s²做匀加速直线运动，3秒后的速度和位移各是多少？写出依据。', context: '', answer: 'v=at=6 m/s；x=at²/2=9 m。', explanation: '选取运动方向为正方向，加速度保持不变。', rubric: ['公式及适用条件正确', '计算、单位正确'] }] } }; } };
})(window);
