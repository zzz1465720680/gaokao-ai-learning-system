(function (global) {
  'use strict';
  var h = UI.h, Pages = global.Pages, U = LearningUI, btn = U.btn, p = U.p, detail = U.detail;
  function open(id, aid) { Store.get().ui.paperId = id; Store.get().ui.paperAttempt = aid || ''; Store.save(); App.go('paperStudy'); }
  function showPreview(raw) {
    var paper;
    try { paper = Papers.validate(raw); } catch (e) { UI.toast(e.message, 6000); return; }
    var gaps = Papers.remediationGaps ? Papers.remediationGaps(paper) : null, note = [];
    if (gaps) {
      if (gaps.unbound) note.push(gaps.unbound + ' 题没有填知识点');
      if (gaps.noVariant) note.push(gaps.noVariant + ' 题的知识点在课程里没有第二道可练习题');
    }
    UI.modal('确认收录试卷', h('div', [h('h3', { text: paper.title }), p(Subjects.registry[paper.subject].name + ' · ' + paper.year + ' · ' + Papers.kindNames[paper.kind]),
      p(paper.questions.length ? paper.questions.length + '题 · ' + paper.total + '分 · 可在线作答' : '附件／链接试卷 · ' + paper.total + '分 · 支持成绩补录'),
      p('来源：' + paper.source),
      note.length ? p('提醒：' + note.join('，') + '。这些题答错后仍会进补习，但生不出换题复测，只能回看讲解或结束本轮。想走完整流程，就在 JSON 里补上该学科已有的 knowledge_id 再导入。', 'hint') : null,
      btn('收录到试卷库', function () { var r = Papers.import(paper); if (U.notify(r)) { UI.closeModal(); Subjects.select(paper.subject); open(r.paper.id); } }, true)
    ]));
  }
  function importForm() {
    var title = UI.input('', { placeholder: '例如：2026年某校物理模拟卷', maxlength: 120, 'aria-label': '试卷标题' });
    var year = UI.input('2026', { type: 'number', min: 2000, max: 2100 });
    var sid = UI.select(Subjects.enabled().map(function (id) { return { value: id, label: Subjects.registry[id].name }; }), Subjects.active(), { 'aria-label': '试卷学科' });
    var kind = UI.select(Object.keys(Papers.kindNames).map(function (k) { return { value: k, label: Papers.kindNames[k] }; }), 'mock');
    var region = UI.input('', { placeholder: '例如：福建' }), source = UI.input('', { placeholder: '学校、出版社或公开来源名称', 'aria-label': '试卷来源' });
    var url = UI.input('', { type: 'url', placeholder: 'https://…', 'aria-label': '试卷链接' });
    var minutes = UI.input('75', { type: 'number', min: 1, max: 300 }), total = UI.input('100', { type: 'number', min: 1, max: 1000 });
    var file = h('input', { type: 'file', accept: '.pdf,application/pdf', 'aria-label': '试卷PDF附件' }), status = p('可填写链接或选择PDF附件（不超过5MB）。', 'hint'), pdf = '', loading = false;
    file.addEventListener('change', function () {
      pdf = ''; var f = file.files[0]; if (!f) return;
      if (!/\.pdf$/i.test(f.name) || f.size > 5 * 1024 * 1024) { status.textContent = '请选择不超过5MB的PDF文件。'; file.value = ''; return; }
      loading = true; status.textContent = '正在读取附件…';
      var reader = new FileReader(); reader.onload = function () { pdf = String(reader.result).replace(/^data:[^;]*;/, 'data:application/pdf;'); loading = false; status.textContent = '已读取：' + f.name; }; reader.onerror = function () { loading = false; status.textContent = '读取失败，请重新选择。'; }; reader.readAsDataURL(f);
    });
    UI.modal('收录自己的试卷', h('div', [UI.field('试卷标题', title), h('div.grid.g2', [UI.field('学科', sid), UI.field('类型', kind), UI.field('年份', year), UI.field('地区', region), UI.field('建议时长（分钟）', minutes), UI.field('总分', total)]), UI.field('来源说明', source), UI.field('试卷链接', url), UI.field('PDF附件', file), status,
      btn('预览收录内容', function () { if (loading) { UI.toast('附件正在读取，请稍候。'); return; } showPreview({ title: title.value, subject: sid.value, kind: kind.value, year: year.value, region: region.value || '未注明', source: source.value, url: url.value, pdf: pdf, minutes: minutes.value, total: total.value, questions: [] }); }, true),
      detail('有结构化题目？', [p('导入JSON可在线作答。模板包含题干、答案、解析、分值及知识点绑定。'), btn('下载试卷模板', function () { UI.download('试卷导入模板.json', JSON.stringify(Papers.template(), null, 2)); }), btn('导入试卷JSON', importJSON)])
    ]));
  }
  function importJSON() { UI.pickFile(function (text) { if (text.length > 10000000) { UI.toast('文件过大，请控制在10MB内。'); return; } try { showPreview(JSON.parse(text)); } catch (e) { UI.toast('无法解析试卷：' + e.message, 6000); } }); }
  function status(paper) { var runs = Papers.attempts(paper.id); return runs.some(function (a) { return !a.submittedAt; }) ? 'started' : runs.length ? 'done' : 'new'; }
  Pages.papers = { title: '试卷库', sub: function () { return Subjects.registry[Subjects.active()].name + ' · 分类找卷，练习与复盘'; }, render: function () {
    var sid = Subjects.active(), s = Store.get(); s.ui.paperFilters = s.ui.paperFilters || {};
    var f = s.ui.paperFilters[sid] || (s.ui.paperFilters[sid] = { q: '', kind: '', year: '', state: '', page: 1 });
    var papers = Papers.all().filter(function (x) { return x.subject === sid; }), results = h('div');
    var search = UI.input(f.q, { type: 'search', placeholder: '搜索标题、来源或地区', 'aria-label': '搜索试卷' });
    var kind = UI.select([{ value: '', label: '全部类型' }].concat(Object.keys(Papers.kindNames).map(function (k) { return { value: k, label: Papers.kindNames[k] }; })), f.kind, { 'aria-label': '试卷类型' });
    var year = UI.select([{ value: '', label: '全部年份' }].concat(Array.from(new Set(papers.map(function (x) { return x.year; }))).sort().reverse().map(function (y) { return { value: String(y), label: String(y) }; })), f.year, { 'aria-label': '试卷年份' });
    var states = UI.select([{ value: '', label: '全部进度' }, { value: 'new', label: '未开始' }, { value: 'started', label: '作答中' }, { value: 'done', label: '已交卷／补录' }], f.state, { 'aria-label': '试卷进度' });
    function draw() {
      UI.clear(results);
      var list = papers.filter(function (x) { return (!f.kind || x.kind === f.kind) && (!f.year || String(x.year) === f.year) && (!f.state || status(x) === f.state) && (!f.q || [x.title, x.region, x.source].join(' ').toLowerCase().includes(f.q.trim().toLowerCase())); });
      var pages = Math.max(1, Math.ceil(list.length / 12)); f.page = Math.min(f.page, pages);
      UI.append(results, p(list.length + ' 份试卷 · 第' + f.page + ' / ' + pages + '页', 'hint'));
      if (!list.length) UI.append(results, UI.empty('▤', '还没有匹配的试卷', '调整筛选，或收录自己的试卷。'));
      UI.append(results, h('div.paper-grid', list.slice((f.page - 1) * 12, f.page * 12).map(function (paper) {
        var st = status(paper);
        return h('article.paper-tile', [p(paper.year + ' · ' + paper.region + ' · ' + Papers.kindNames[paper.kind], 'catalog-eyebrow'), h('h3', { text: paper.title }), p(paper.description),
          p(paper.minutes + '分钟 · ' + paper.total + '分' + (paper.questions.length ? ' · ' + paper.questions.length + '题' : ' · 附件／链接') + (paper.questions.some(function (q) { return q.audio; }) ? ' · 含听力音频' : ''), 'hint'),
          h('div.paper-tile-footer', [UI.badge({ new: '未开始', started: '作答中', done: '已有记录' }[st], st === 'done' ? 'ok' : ''), btn(st === 'started' ? '继续作答' : '查看试卷', function () { var a = Papers.attempts(paper.id).find(function (x) { return !x.submittedAt; }); open(paper.id, a && a.id); }, true)])
        ]);
      })));
      var prev = btn('上一页', function () { f.page--; draw(); Store.save(); }); prev.disabled = f.page <= 1;
      var next = btn('下一页', function () { f.page++; draw(); Store.save(); }); next.disabled = f.page >= pages;
      if (pages > 1) UI.append(results, h('div.pagination', [prev, p(f.page + ' / ' + pages, 'hint'), next]));
    }
    [[search, 'q', 'input'], [kind, 'kind', 'change'], [year, 'year', 'change'], [states, 'state', 'change']].forEach(function (x) { x[0].addEventListener(x[2], function () { f[x[1]] = x[0].value; f.page = 1; Store.save(); draw(); }); }); draw();
    return h('div.library-page', [h('section.library-heading', [p(Subjects.registry[sid].name + ' / 试卷库', 'catalog-eyebrow'), h('h2', { text: '做一份卷，找到下一步' }), p('内置卷来自原创课程练习；真题与校内试卷可自行收录。', 'hint'), h('div.btn-row', [btn('收录试卷', importForm, true), btn('导入试卷JSON', importJSON)])]),
      /* 7d：专题组卷入口（综合测 / 限时模拟 / 真题练习），与整卷练习并列。 */
      UI.card('专题综合测 · 限时模拟 · 真题练习', '按专题组卷：课程必做/重测 → 真题储备库 → 试卷库；客观题即时判分，错题自动进补习，首次独立作答计入掌握证据。', h('div.btn-row', [
        btn('专题综合测', function () { if (global.TopicTestUI) TopicTestUI.open(sid, '', 'topic'); }, true),
        btn('限时模拟', function () { if (global.TopicTestUI) TopicTestUI.open(sid, '', 'mock'); }),
        btn('真题练习', function () { if (global.TopicTestUI) TopicTestUI.open(sid, '', 'real'); })
      ])),
      h('div.library-toolbar', [search, kind, year, states]), results]);
  } };
  function openPDF(data) {
    try {
      var bytes = Uint8Array.from(atob(data.split(',')[1]), function (c) { return c.charCodeAt(0); });
      var url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      var link = h('a', { href: url, target: '_blank', rel: 'noopener', download: '试卷.pdf' }); document.body.appendChild(link); link.click(); link.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    } catch (_) { UI.toast('附件打开失败，请从备份重新收录。'); }
  }
  function momentumAnswer(a, q) {
    var container = h('div'), signature = JSON.stringify(q), source = 'paper-answer:' + q.id;
    function current() {
      var actual = Papers.state().attempts[a.id], item = actual && actual.snapshot.questions.find(function (item) { return item.id === q.id; });
      return App.current() === 'paperStudy' && Store.get().ui.paperAttempt === a.id && !!actual && !!actual.responses[q.id] && JSON.stringify(item) === signature;
    }
    var panel = CourseUI.bindMaterialPanel(detail('加载本题解析（保存后显示，失败可重试）', container), function () {
      if (!current()) return { ok: false, reason: '当前试卷或原题已变化，请重新打开。' };
      return Store.transaction(function () {
        var actual = Papers.state().attempts[a.id], snapshot = LearningEvidence.exposureSnapshot(q);
        if (actual.referenceViews && !Array.isArray(actual.referenceViews)) return { ok: false, reason: '原试卷参考记录格式待恢复，已保留原值。' };
        actual.referenceViews = actual.referenceViews || [];
        if (!actual.referenceViews.some(function (view) { return view.source === source && JSON.stringify(view.snapshots[q.id]) === JSON.stringify(snapshot); })) {
          var receipt = { at: new Date().toISOString(), source: source, questionIds: [q.id], snapshots: {},
            sameQuestionExposures: [{question_id: q.id, knowledge_id: q.knowledge_id, scope: 'core-answer', detail: '本试卷原题答案、解析与评价要点在保存后显示。'}] };
          receipt.snapshots[q.id] = snapshot; actual.referenceViews.push(receipt);
        }
        return { ok: true };
      });
    }, function () {
      if (!current()) return false;
      UI.clear(container); UI.append(container, [p('参考：' + (q.type === 'mcq' ? q.answer + ' · ' + q.options[q.option_ids.indexOf(q.answer)] : q.answer)), p(q.explanation || ''), q.rubric && q.rubric.length ? p(q.rubric.join('\n')) : null]);
      U.math(container); return true;
    });
    panel.open = true; return panel;
  }
  function audioPlayer(q, index) {
    var status = p('听力音频 · 可重复播放；交卷后才显示听力原文。', 'hint');
    var a = h('audio', { controls: true, preload: 'metadata', src: q.audio, 'aria-label': '第' + index + '题听力音频', style: { width: '100%', maxWidth: '640px' } });
    var speeds = h('select', { 'aria-label': '听力播放速度', onchange: function (e) { a.playbackRate = Number(e.target.value); } },
      [0.85, 1, 1.15].map(function (x) { return h('option', { value: String(x), selected: x === 1, text: x + ' 倍速' }); }));
    a.addEventListener('error', function () {
      status.textContent = '音频未能加载：请确认程序目录下存在 ' + q.audio + '；音频缺失时先读原文再作答。';
      status.setAttribute('role', 'alert');
    });
    return h('div.paper-audio', [a, h('label', [h('span', { text: '速度　' }), speeds]), status]);
  }
  function audioSections(questions) {
    var out = [];
    questions.forEach(function (q, i) {
      if (!q.audio) return;
      var hit = out.filter(function (x) { return x.audio === q.audio; })[0];
      if (hit) { hit.to = i + 1; if (!hit.transcript && q.transcript) hit.transcript = q.transcript; }
      else out.push({ audio: q.audio, from: i + 1, to: i + 1, transcript: q.transcript || '' });
    });
    return out;
  }
  function listeningCard(paperSnapshot) {
    var list = audioSections(paperSnapshot.questions);
    if (!list.length) return null;
    return UI.card('听力音频（本卷含 ' + list.length + ' 段）', '听力题组顶部也有对应播放器；交卷后显示原文。', list.map(function (s) {
      var a = h('audio', { controls: true, preload: 'none', src: s.audio, 'aria-label': '听力第' + s.from + '–' + s.to + '题音频', style: { width: '100%', maxWidth: '640px' } });
      return h('div.paper-audio-block', [p('第' + s.from + (s.to > s.from ? '–' + s.to : '') + ' 题', 'hint'), a]);
    }));
  }
  function question(a, q, index, showAudio) {
    var r = a.responses[q.id], input;
    var guide = global.SCIENCE_GUIDES && SCIENCE_GUIDES.guides[q.knowledge_id], momentum = a.subject === 'physics' && guide && ['physics-momentum-collisions-five-v1','physics-spring-electrostatics-five-v1','physics-potential-conductors-five-v1','physics-capacitors-deflection-four-v1','physics-content-plugin-v1'].indexOf(guide.reference_examples_contract) >= 0;
    if (q.type === 'mcq') input = h('fieldset.course-options', [h('legend', { text: '第' + index + '题选项' })].concat(q.options.map(function (opt, i) {
      var value = q.option_ids[i]; return h('label.answer-option', [h('input', { type: 'radio', name: a.id + ':' + q.id, value: value, checked: (r ? r.value : a.drafts[q.id]) === value, disabled: !!a.submittedAt,
        onchange: function () { a.drafts[q.id] = value; Store.save(); } }), h('span', { text: value + ' · ' + opt })]);
    })));
    else {
      input = h('textarea', { rows: q.type === 'open' ? 5 : 2, 'aria-label': '试卷第' + index + '题答案', disabled: !!a.submittedAt, placeholder: q.type === 'open' ? '写出答案与思路；不会时请写明卡点。' : '填写答案' }); input.value = r ? r.value : a.drafts[q.id] || '';
      input.addEventListener('input', function () { a.drafts[q.id] = input.value; Store.save(); });
      if (!a.submittedAt && q.type === 'open' && U && typeof U.bindAutoGrowTextarea === 'function') U.bindAutoGrowTextarea(input);
    }
    var paperPreviewNode = (!a.submittedAt && q.type !== 'mcq' && U && typeof U.createMathPreview === 'function')
      ? U.createMathPreview(input, { subject: a.subject || '' })
      : null;
    var paperSubmittedNode = (!!a.submittedAt && q.type !== 'mcq' && U && typeof U.attachSubmittedAnswerView === 'function')
      ? U.attachSubmittedAnswerView(input, r ? r.value : (a.drafts[q.id] || ''), { subject: a.subject || '', label: q.type === 'open' ? '已提交作答' : '已提交答案' })
      : null;
    var paperEnableDock = q.type === 'open';
    var paperStemChildren = [
      paperEnableDock && U && typeof U.createSplitToggleBtn === 'function'
        ? h('div.question-head-row', [
            h('h3', { text: '第' + index + '题 · ' + q.points + '分' }),
            U.createSplitToggleBtn()
          ])
        : h('h3', { text: '第' + index + '题 · ' + q.points + '分' }),
      showAudio && q.audio ? audioPlayer(q, index) : null,
      q.context ? detail('本题材料／原例题情境', p(q.context)) : null,
      p(q.prompt, 'course-prompt'),
      global.SolidGeometryDiagrams ? SolidGeometryDiagrams.question(q) : null,
      global.PhysicsKinematicsDiagrams ? PhysicsKinematicsDiagrams.question(q) : null
    ];
    var paperWorkChildren = [
      input,
      paperSubmittedNode,
      paperPreviewNode,
      r ? h('div.course-feedback', [h('strong', { text: r.correct === null ? '开放题 · 未自动评分，可自行对照参考' : r.correct ? '本题答对' : '本题需巩固' }),
        q.transcript ? detail('听力原文（对照用）', p(q.transcript)) : null,
        momentum ? momentumAnswer(a, q) : [p('参考：' + (q.type === 'mcq' ? q.answer + ' · ' + q.options[q.option_ids.indexOf(q.answer)] : q.answer)), p(q.explanation || ''), q.rubric && q.rubric.length ? p(q.rubric.join('\n')) : null],
        r.correct === null ? UI.field('对照自评', UI.select([{ value: '', label: '请选择' }, { value: 'understood', label: '学会了' }, { value: 'again', label: '有疑惑／需要订正' }, { value: 'teacher', label: '想请他人反馈（自愿）' }], a.reviews[q.id] || '', { 'aria-label': '试卷第' + index + '题自评', onchange: function () { if(U.notify(Papers.review(a.id,q.id,this.value))) App.rerender(); } })) : null,
        global.Remediation && U.examMethodPicker ? U.examMethodPicker(Remediation.state()['paper:' + a.id + ':' + q.id]) : null,
        global.Remediation && (r.correct === false || ['again','teacher'].includes(a.reviews[q.id])) ? btn('开始本题补习', function () { var sync=Remediation.syncPapers(); if(U.notify(sync)) StudyUI.openRemedy('paper:'+a.id+':'+q.id); }, true) : null,
        q.knowledge_id ? btn('复习关联知识：' + (Subjects.card(a.subject, q.knowledge_id) || {}).nameCn, function () { U.openCard(a.subject, q.knowledge_id); }) : null
      ]) : null
    ];
    if (paperEnableDock) {
      return h('section.paper-question', { 'data-question-id': q.id, 'data-stem-dock-question': '1' }, [
        h('div.question-stem-pane', paperStemChildren),
        h('div.question-work-pane', paperWorkChildren)
      ]);
    }
    return h('section.paper-question', { 'data-question-id': q.id }, paperStemChildren.concat(paperWorkChildren));
  }
  Pages.paperStudy = { title: '试卷学习', sub: '先独立作答，交卷后查看参考与关联知识。', render: function () {
    var s = Store.get(), paper = Papers.get(s.ui.paperId), a = Papers.state().attempts[s.ui.paperAttempt];
    if (!paper) return UI.card('试卷不存在', null, btn('返回试卷库', function () { App.go('papers'); }));
    if (a && a.paperId !== paper.id) a = null;
    var back = btn('← 返回试卷库', function () { Subjects.select(paper.subject); App.go('papers'); });
    var history = Papers.attempts(paper.id);
    var header = [back, h('section.library-heading', [p(Subjects.registry[paper.subject].name + ' · ' + paper.year + ' · ' + Papers.kindNames[paper.kind], 'catalog-eyebrow'), h('h2', { text: paper.title }), p(paper.description), p('来源：' + paper.source, 'hint')])];
    if (!a) {
      var body = [p('建议 ' + paper.minutes + '分钟 · 总分 ' + paper.total + '分。', 'hint')];
      if (paper.questions.length) {
        body.push(p('交卷前隐藏参考答案，草稿自动保存。内置卷复用了课程练习，做过的题请按巩固练习看待。', 'hint'), btn('开始作答', function () { var r = Papers.start(paper.id); if (U.notify(r)) open(paper.id, r.attempt.id); }, true));
        body.push(detail('涉及知识点', h('div.btn-row', Array.from(new Set(paper.questions.map(function (q) { return q.knowledge_id; }).filter(Boolean))).map(function (kid) { return U.cardLink(paper.subject, kid); }))));
      } else {
        var score = UI.input('', { type: 'number', min: 0, max: paper.total, step: '0.5', 'aria-label': '试卷得分' }), mins = UI.input('', { type: 'number', min: 1, max: 600, 'aria-label': '试卷用时' }), note = h('textarea', { rows: 3, 'aria-label': '试卷复盘', placeholder: '记录失分原因与下一步复习内容' });
        body.push(paper.pdf ? btn('下载PDF试卷', function () { openPDF(paper.pdf); }) : null, paper.url ? h('a.btn', { href: Papers.safeURL(paper.url), target: '_blank', rel: 'noopener', text: '打开试卷来源' }) : null,
          h('div.grid.g2', [UI.field('得分（自行录入）', score), UI.field('实际用时（分钟）', mins)]), UI.field('复盘', note), btn('保存成绩与复盘', function () { var r = Papers.externalResult(paper.id, score.value, mins.value, note.value); if (U.notify(r)) open(paper.id, r.attempt.id); }, true));
      }
      if (history.length) body.push(detail('历次作答与成绩', history.map(function (x) { return h('div.task-outline', [p(x.startedAt.slice(0, 10) + ' · ' + (x.submittedAt ? x.selfReported ? '自行录入 ' + x.score + '/' + x.snapshot.total : '客观题 ' + x.objectiveScore + '/' + x.objectiveTotal + '；开放题待评价' : '作答中')), btn(x.submittedAt ? '查看记录' : '继续作答', function () { open(paper.id, x.id); })]); })));
      return h('div.library-page', header.concat([UI.card('本卷练习', null, body)]));
    }
    var paperSnapshot = a.snapshot;
    var reflection = h('textarea', { rows: 3, 'aria-label': '交卷复盘', placeholder: '写下失分原因、仍不确定的条件和下一步复习点。' }); reflection.value = a.reflection;
    reflection.addEventListener('input', function () { a.reflection = reflection.value; Store.save(); });
    var elapsed = Math.max(0, Math.floor((Date.now() - Date.parse(a.startedAt)) / 60000));
    var openCount = paperSnapshot.questions.filter(function (q) { return q.type === 'open'; }).length;
    var summary = a.submittedAt ? a.selfReported ? '自行录入：' + a.score + ' / ' + paperSnapshot.total + '分 · 用时' + a.elapsedMinutes + '分钟' : (a.objectiveTotal ? '客观题：' + a.objectiveScore + ' / ' + a.objectiveTotal + '分 · ' : '') + (openCount ? '开放题' + openCount + '道待评价 · ' : '') + '用时' + a.elapsedMinutes + '分钟' : '作答已开始 · 自开始约' + elapsed + '分钟 · 建议' + paperSnapshot.minutes + '分钟（离开页面仍计时）';
    var lastAudio = '';
    return h('div.paper-study.physics-prose', header.concat([
      UI.card(a.submittedAt ? '本次记录' : '正在作答', null, [p(summary), a.submittedAt ? h('div.btn-row',[btn('返回试卷详情与历史', function () { open(paper.id); }), btn('查看错题补习',function(){App.go('remediation');})]) : p('完成全部题目再交卷。关闭后可继续本次作答。', 'hint')]),
      listeningCard(paperSnapshot),
      paperSnapshot.questions.map(function (q, i) {
        var showAudio = !!q.audio && q.audio !== lastAudio; if (q.audio) lastAudio = q.audio;
        return question(a, q, i + 1, showAudio);
      }),
      a.submittedAt ? UI.card('订正与复盘', '输入后自动保存', reflection) : btn('交卷并查看解析', function () { if (U.notify(Papers.submit(a.id))) App.rerender(); }, true)
    ]));
  } };
})(window);
