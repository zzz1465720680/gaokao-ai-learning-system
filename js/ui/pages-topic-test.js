/* ==========================================================================
   pages-topic-test.js — 专题综合测 / 限时模拟 / 真题练习（P2.5 任务 7d）
   新页面一次定义（禁止覆盖式 Pages.*）；只做渲染与交互，业务全部在
   js/core/topic_test.js。入口：课程库专题目录每章末尾 + 试卷库页。
   限时倒计时为本地练习配置，非福建高考官方政策数字（docs/22 D15）。
   ========================================================================== */
(function (global) {
  'use strict';
  var h = UI.h, Pages = global.Pages, U = LearningUI, btn = U.btn, p = U.p, detail = U.detail;
  var tickTimer = null;

  function ui() {
    var s = Store.get();
    if (!s.ui.topicTest || typeof s.ui.topicTest !== 'object') {
      s.ui.topicTest = { subject: '', chapterId: '', kid: '', mode: 'topic', onlyLearned: false, runId: '' };
    }
    return s.ui.topicTest;
  }
  function stopTick() { if (tickTimer) { clearInterval(tickTimer); tickTimer = null; } }
  /* 供专题目录 / 试卷库入口调用：预选学科、专题与模式后跳转。 */
  function open(sid, chapterId, mode, kid) {
    var t = ui();
    t.subject = sid || Subjects.active();
    t.chapterId = chapterId || '';
    t.mode = mode || 'topic';
    t.kid = kid || '';
    t.runId = '';
    Subjects.select(t.subject);
    Store.save();
    App.go('topicTest');
  }
  global.TopicTestUI = { open: open };

  var MODES = [
    { value: 'topic', label: '专题综合测' },
    { value: 'unlocked', label: '已学动态解锁测' },
    { value: 'mock', label: '限时模拟' },
    { value: 'real', label: '真题练习' }
  ];
  function modeName(m) { return m === 'mock' ? '限时模拟' : m === 'real' ? '真题练习' : m === 'unlocked' ? '已学动态解锁测' : '专题综合测'; }
  function typeName(t) { return t === 'mcq' ? '单选' : '填空'; }
  function kidTitle(sid, kid) { return ((Subjects.card(sid, kid) || {}).nameCn) || kid; }
  function testedLabel(sid, q) {
    var tested = Array.isArray(q && q.tested_knowledge_ids) ? q.tested_knowledge_ids : [];
    if (tested.length <= 1 && !(q && q.routed)) return '';
    return '考察知识点：' + tested.map(function (k) { return kidTitle(sid, k); }).join(' + ');
  }
  function fmtClock(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  function coverageText(cov) {
    if (!cov) return '';
    return '覆盖 ' + cov.covered + '/' + cov.total + ' 知识点（' + Math.round(cov.ratio * 100) + '%，目标 ' + Math.round(cov.target * 100) + '%）';
  }
  /* 真题 / 原创标签如实分列（B5）：储备库 sourced 经来源审计；试卷库 past 为自行收录。 */
  function tagNodes(q) {
    var tags = [UI.badge(q.origin === 'sourced' ? '真题' : '原创', q.origin === 'sourced' ? 'ok' : '')];
    if (q.sourceTag) tags.push(UI.badge(q.sourceTag, q.sourceKind === 'routed' ? 'accent' : ''));
    if (Array.isArray(q.tested_knowledge_ids) && q.tested_knowledge_ids.length > 1) {
      tags.push(UI.badge(q.tested_knowledge_ids.length + ' 考点综合', 'ok'));
    }
    if (q.origin === 'sourced' && q.answer_source) tags.push(UI.badge(q.answer_source === 'official' ? '官方答案' : '非官方答案（已复核）'));
    return h('div.topic-tags', tags);
  }
  function unlockProgressPanel(sid, meta, currentMode, t) {
    if (!meta) return null;
    var near = Array.isArray(meta.nearLocked) ? meta.nearLocked : [];
    var rows = [
      p('本学科已完成 ' + meta.learnedCount + ' 门课程 · 当前已解锁 ' + meta.unlockedSynthesisCount + ' 道跨点综合/真题库题目（仅在全部考察知识点均已学完后解锁）。', 'hint')
    ];
    if (currentMode !== 'unlocked' && meta.learnedCount > 0) {
      rows.push(h('div.btn-row', [btn('切换到「已学动态解锁测」', function () {
        t.mode = 'unlocked'; t.kid = ''; Store.save(); App.rerender();
      })]));
    }
    if (near.length) {
      rows.push(h('div', near.map(function (item) {
        var firstMissing = item.missing[0] || '';
        var missingNames = item.missing.map(function (k) { return kidTitle(sid, k); }).join('、');
        return h('div.agenda-row', [
          h('div', [
            p(item.stem + (item.stem.length >= 64 ? '…' : '')),
            p('已学 ' + item.learnedCount + '/' + item.total + ' 考点 · 差 ' + item.missing.length + ' 课解锁：' + missingNames + (item.source ? ' · ' + item.source : ''), 'hint')
          ]),
          firstMissing ? btn('去学：' + kidTitle(sid, firstMissing), function () { U.openCourse(sid, firstMissing); }) : null
        ]);
      })));
    } else if (meta.learnedCount > 0) {
      rows.push(p('暂没有差 1–3 课即可解锁的待解锁综合题。继续推进课程，跨模块综合题会自动进入此处。', 'hint'));
    }
    return detail('动态解锁进度与待解锁综合题（已学 ' + meta.learnedCount + ' 课 · 已解锁综合/真题 ' + meta.unlockedSynthesisCount + ' 题）', rows);
  }
  function figureNodes(q) {
    if (!q.figures || !q.figures.length) return null;
    return h('div.topic-figures', q.figures.map(function (f) {
      return h('figure.topic-figure', [
        h('img', { src: f.asset, alt: f.title || '试题配图', loading: 'lazy' }),
        h('figcaption', [h('strong', { text: f.title || '配图' }), f.caption ? h('span', { text: ' · ' + f.caption }) : null])
      ]);
    }));
  }
  function gapList(gaps) {
    if (!gaps || !gaps.length) return null;
    return detail('缺口 ' + gaps.length + ' 个知识点（如实显示，不拿无关题凑数）', h('div', gaps.map(function (g) {
      return p(g.name + '（' + g.kid + '）：' + g.reason, 'hint');
    })));
  }

  /* ---------------- 设置与组卷预览 ---------------- */
  function setupView(t) {
    var sid = t.subject && Subjects.registry[t.subject] && Subjects.registry[t.subject].enabled ? t.subject : Subjects.active();
    t.subject = sid;
    var chapters = Subjects.chapters(sid) || [];
    var chapterId = t.chapterId || (chapters[0] && chapters[0].id) || '';
    t.chapterId = chapterId;
    var mode = t.mode || 'topic';
    var cfg = TopicTest.config();
    var wrap = h('div.library-page');
    wrap.appendChild(h('section.library-heading', [
      p(Subjects.registry[sid].name + ' / 专题综合测', 'catalog-eyebrow'),
      h('h2', { text: '学完一个专题，测一次再走' }),
      p('取题优先级：课程必做/重测 → 真题储备库 → 试卷库；只取可自动判分的客观题。错题自动进补习，首次独立作答计入掌握证据（与掌握度地图同口径）。', 'hint')
    ]));
    wrap.appendChild(h('div.btn-row', Subjects.enabled().map(function (s) {
      return btn(Subjects.registry[s].name + (s === sid ? ' ✓' : ''), function () {
        t.subject = s; t.chapterId = ''; t.kid = ''; t.runId = ''; Subjects.select(s); Store.save(); App.rerender();
      }, s === sid);
    })));

    var chapterOpts = chapters.map(function (c) { return { value: c.id, label: c.title }; });
    var chapterSel = UI.select(chapterOpts.length ? chapterOpts : [{ value: '', label: '本学科暂无专题目录' }], chapterId, { 'aria-label': '选择专题', onchange: function () { t.chapterId = this.value; t.kid = ''; Store.save(); App.rerender(); } });
    var modeSel = UI.select(MODES, mode, { 'aria-label': '测试模式', onchange: function () { t.mode = this.value; t.kid = ''; t.customCount = ''; t.customMinutes = ''; Store.save(); App.rerender(); } });
    var controls = mode === 'unlocked'
      ? [UI.field('模式', modeSel), UI.field('组卷范围', p('按本学科已完成课程动态解锁，优先编入已解锁的跨点综合题。', 'hint'))]
      : [UI.field('专题', chapterSel), UI.field('模式', modeSel)];
    var chapter = chapters.find(function (c) { return c.id === chapterId; });
    var kids = [];
    if (chapter) (chapter.sections || []).forEach(function (sec) { (sec.lessonIds || []).forEach(function (k) { if (kids.indexOf(k) < 0) kids.push(k); }); });
    if (mode === 'real') {
      var kidOpts = [{ value: '', label: '整个专题' }].concat(kids.map(function (k) { return { value: k, label: ((Subjects.card(sid, k) || {}).nameCn) || k }; }));
      controls.push(UI.field('知识点（可选）', UI.select(kidOpts, t.kid || '', { 'aria-label': '知识点', onchange: function () { t.kid = this.value; Store.save(); App.rerender(); } })));
    }
    var defaultCount = mode === 'mock' ? cfg.mockCount : cfg.count;
    var initCount = (Number(t.customCount) > 0) ? Number(t.customCount) : defaultCount;
    var countInput = UI.input(String(initCount), {
      type: 'number', min: mode === 'mock' ? 4 : 8, max: mode === 'mock' ? 30 : 12, 'aria-label': '题量',
      onchange: function () { t.customCount = Number(this.value) || ''; Store.save(); App.rerender(); }
    });
    controls.push(UI.field(mode === 'mock' ? '题量（4–30）' : '题量（8–12）', countInput));
    var minutesInput = null;
    if (mode === 'mock') {
      var initMinutes = (Number(t.customMinutes) > 0) ? Number(t.customMinutes) : cfg.mockMinutes;
      minutesInput = UI.input(String(initMinutes), {
        type: 'number', min: 5, max: 180, 'aria-label': '限时分钟',
        onchange: function () { t.customMinutes = Number(this.value) || ''; Store.save(); App.rerender(); }
      });
      controls.push(UI.field('限时（分钟，本地练习配置）', minutesInput));
    }
    var onlyLearnedChecked = mode === 'unlocked' ? true : !!t.onlyLearned;
    var onlyLearnedToggle = h('label.answer-option', [
      h('input', {
        type: 'checkbox',
        checked: onlyLearnedChecked ? 'checked' : null,
        disabled: mode === 'unlocked' ? 'disabled' : null,
        onchange: function () { t.onlyLearned = !!this.checked; Store.save(); App.rerender(); }
      }),
      h('span', { text: '仅出已学课程解锁题（按我的学习进度动态防超纲）' })
    ]);
    wrap.appendChild(UI.card('组卷设置', mode === 'mock'
      ? '时长与题量是本地练习配置，不是福建高考官方政策数字（官方时长未核验，不预设）。'
      : (mode === 'unlocked'
        ? '只选你已学完所有对应考点的题目，跨模块综合题会随进度自动解锁。'
        : '默认 8–12 题，目标覆盖专题 ≥80% 知识点；已启用专题防超纲过滤，不足时如实显示。'),
      [h('div.grid.g2', controls), onlyLearnedToggle]));

    var opts = { mode: mode, onlyLearned: onlyLearnedChecked, count: Number(countInput.value) || (mode === 'mock' ? cfg.mockCount : cfg.count), kid: mode === 'real' ? (t.kid || '') : '' };
    if (mode === 'mock') opts.minutes = Number(minutesInput.value) || cfg.mockMinutes;
    var preview = TopicTest.assemble(sid, chapterId, opts);
    var uMeta = preview.unlockMeta || null;
    var filteredNotice = uMeta && uMeta.filteredOut > 0
      ? p('防超纲过滤：已自动拦截 ' + uMeta.filteredOut + ' 道含未学考点的跨点/超纲候选，它们会在学完对应后续课后自动解锁。', 'hint')
      : null;
    if (!preview.ok) {
      wrap.appendChild(UI.card('组卷预览', null, [UI.empty('○', '暂时组不出卷', preview.reason), filteredNotice, gapList(preview.gaps), unlockProgressPanel(sid, uMeta, mode, t)]));
    } else {
      var cov = preview.coverage;
      var srcText = '来源：课程 ' + preview.sources.lesson +
        (preview.sources.routed ? ' · 跨点综合 ' + preview.sources.routed : '') +
        ' · 储备库 ' + preview.sources.qbank5 + ' · 试卷库 ' + preview.sources.paper;
      var body = [
        h('div.grid.g4', [
          UI.kpi('题量', preview.questions.length + ' 题', srcText),
          UI.kpi('知识点覆盖', Math.round(cov.ratio * 100) + '%', cov.covered + '/' + cov.total + ' · 目标 ' + Math.round(cov.target * 100) + '%', cov.met ? 'ok' : 'warn'),
          UI.kpi('可组卷知识点', cov.eligible + ' 个', '缺口 ' + preview.gaps.length + ' 个'),
          UI.kpi('模式', modeName(mode), mode === 'mock' ? '限时 ' + opts.minutes + ' 分钟' : '逐题即时判分')
        ]),
        filteredNotice,
        cov.met ? null : p('实际覆盖率 ' + Math.round(cov.ratio * 100) + '%，低于目标 ' + Math.round(cov.target * 100) + '%：专题知识点多于题量上限或存在缺口。如实显示，不拿无关题凑数。', 'hint'),
        gapList(preview.gaps),
        unlockProgressPanel(sid, uMeta, mode, t),
        detail('预览题目（' + preview.questions.length + ' 题）', h('div', preview.questions.map(function (q, i) {
          var card = Subjects.card(sid, q.knowledge_id) || {};
          var multiTxt = testedLabel(sid, q);
          return h('div.agenda-row', [h('div', [
            p((i + 1) + '. ' + String(q.prompt || q.stem).slice(0, 64), ''),
            p(typeName(q.type) + ' · ' + (card.nameCn || q.knowledge_id) + (multiTxt ? ' · ' + multiTxt : '') + (q.source ? ' · ' + q.source : ''), 'hint')
          ]), tagNodes(q)]);
        }))),
        h('div.btn-row', [btn('开始' + modeName(mode), function () {
          var liveOpts = Object.assign({}, opts, {
            count: Number(countInput.value) || (mode === 'mock' ? cfg.mockCount : cfg.count)
          });
          if (mode === 'mock' && minutesInput) {
            liveOpts.minutes = Number(minutesInput.value) || cfg.mockMinutes;
          }
          var r = TopicTest.start(sid, chapterId, liveOpts);
          if (U.notify(r)) { t.runId = r.run.id; Store.save(); App.rerender(); }
        }, true)])
      ];
      wrap.appendChild(UI.card('组卷预览', coverageText(cov), body));
    }

    /* 历史与继续 */
    var history = TopicTest.runs(sid);
    if (history.length) {
      wrap.appendChild(UI.card('本学科测试记录', history.length + ' 次', h('div', history.slice(0, 12).map(function (r) {
        var sum = TopicTest.summary(r);
        return h('div.agenda-row', [h('div', [
          p(r.title),
          p(String(r.startedAt).slice(0, 10) + ' · ' + (r.submittedAt ? '答对 ' + sum.correct + '/' + sum.graded + (sum.skipped ? ' · 跳过 ' + sum.skipped : '') + (r.autoSubmitted ? ' · 到时自动交卷' : '') : '作答中') + ' · ' + coverageText(r.coverage), 'hint')
        ]), h('div.btn-row', [
          btn(r.submittedAt ? '查看结算' : '继续作答', function () { t.runId = r.id; Store.save(); App.rerender(); }, !r.submittedAt),
          r.submittedAt ? null : btn('放弃本次', function () { if (U.notify(TopicTest.discard(r.id))) App.rerender(); })
        ])]);
      }))));
    }

    /* 默认配置（本地练习，非官方政策） */
    var cCount = UI.input(String(cfg.count), { type: 'number', min: 8, max: 12, 'aria-label': '默认题量' });
    var cMockCount = UI.input(String(cfg.mockCount), { type: 'number', min: 4, max: 30, 'aria-label': '模拟默认题量' });
    var cMinutes = UI.input(String(cfg.mockMinutes), { type: 'number', min: 5, max: 180, 'aria-label': '模拟默认时长' });
    var cTarget = UI.input(String(Math.round(cfg.coverageTarget * 100)), { type: 'number', min: 50, max: 100, 'aria-label': '覆盖率目标百分比' });
    wrap.appendChild(detail('默认配置（本地练习，非官方考试政策）', h('div', [
      h('div.grid.g4', [UI.field('综合测默认题量（8–12）', cCount), UI.field('模拟默认题量（4–30）', cMockCount), UI.field('模拟默认时长（分钟）', cMinutes), UI.field('覆盖率目标（%）', cTarget)]),
      h('div.btn-row', [btn('保存默认配置', function () {
        var p2 = { count: cCount.value, mockCount: cMockCount.value, mockMinutes: cMinutes.value, coverageTarget: Number(cTarget.value) / 100 };
        if (U.notify(TopicTest.saveConfig(p2))) { t.customCount = ''; t.customMinutes = ''; App.rerender(); }
      })]),
      p('福建高考各科官方时长与题量未核验，本系统不预设政策数字；这里的时长只用于本地限时练习。', 'hint')
    ])));
    return wrap;
  }

  /* ---------------- 单题渲染 ---------------- */
  function questionNode(run, q, index) {
    var graded = run.responses[q.id], submitted = !!run.submittedAt;
    var instant = run.kind !== 'mock';
    var locked = submitted || (instant && !!graded);
    var currentValue = graded ? graded.value : (run.drafts[q.id] || '');
    var input;
    if (q.type === 'mcq') {
      input = h('fieldset.course-options', [h('legend', { text: '第' + index + '题选项' })].concat(q.options.map(function (opt, i) {
        var value = q.option_ids[i];
        return h('label.answer-option', [h('input', { type: 'radio', name: run.id + ':' + q.id, value: value, checked: currentValue === value, disabled: locked,
          onchange: function () { TopicTest.draft(run.id, q.id, value); } }), h('span', { text: value + ' · ' + opt })]);
      })));
    } else {
      input = h('textarea', { rows: q.type === 'open' ? 5 : 2, 'aria-label': '第' + index + '题答案', disabled: locked, placeholder: q.type === 'open' ? '写出关键步骤、公式与结论' : '填写答案；多空题按题目顺序用逗号分隔。' });
      input.value = currentValue;
      input.addEventListener('input', function () { TopicTest.draft(run.id, q.id, input.value); });
      if (!locked && q.type === 'open' && U && typeof U.bindAutoGrowTextarea === 'function') U.bindAutoGrowTextarea(input);
    }
    var mathPreviewNode = (!locked && q.type !== 'mcq' && U && typeof U.createMathPreview === 'function')
      ? U.createMathPreview(input, { subject: run.subject || '' })
      : null;
    var submittedAnswerNode = (locked && q.type !== 'mcq' && U && typeof U.attachSubmittedAnswerView === 'function')
      ? U.attachSubmittedAnswerView(input, currentValue, { subject: run.subject || '', label: q.type === 'open' ? '已提交作答' : '已提交答案' })
      : null;
    var actions = [];
    if (instant && !graded && !submitted) {
      var topicSubmitBtn = btn('提交本题', function () {
        var v = run.drafts[q.id] || '';
        if (U.notify(TopicTest.answer(run.id, q.id, v))) App.rerender();
      }, true);
      if (q.type === 'mcq') {
        topicSubmitBtn.setAttribute('data-k7-submit', 'mcq');
        topicSubmitBtn.setAttribute('title', '提交本题（可按 K7 / Alt+Enter 快速提交）');
      }
      actions.push(topicSubmitBtn);
    }
    if (!instant && !submitted) {
      actions.push(btn(run.marked[q.id] ? '取消标记' : '标记复查', function () { if (U.notify(TopicTest.mark(run.id, q.id))) App.rerender(); }));
    }
    var feedback = null;
    if (graded) {
      var head = graded.correct === true ? '本题答对' : graded.correct === false ? '本题需巩固' : '未作答（跳过，不计分也不计证据）';
      var ref = q.type === 'mcq' ? q.answer + ' · ' + (q.options[q.option_ids.indexOf(q.answer)] || '') : q.answer;
      feedback = h('div.course-feedback', [
        h('strong', { text: head }),
        typeof graded.correct === 'boolean' ? p(graded.independent ? '首次独立作答 · 计入掌握证据' : '此前已曝光或作答 · 不计入首次独立证据', 'hint') : null,
        p('参考：' + ref + (q.accepted && q.accepted.length ? '（或：' + q.accepted.join('；') + '）' : '')),
        q.explanation ? p(q.explanation) : null,
        graded.correct === false && global.StudyUI ? btn('开始本题补习', function () { StudyUI.openRemedy('topic:' + run.id + ':' + q.id); }, true) : null,
        q.knowledge_id ? btn('复习关联知识：' + ((Subjects.card(run.subject, q.knowledge_id) || {}).nameCn || q.knowledge_id), function () { U.openCard(run.subject, q.knowledge_id); }) : null
      ]);
    }
    var multiInfo = testedLabel(run.subject, q);
    var enableStemDock = q.type === 'open';
    var stemChildren = [
      enableStemDock && U && typeof U.createSplitToggleBtn === 'function'
        ? h('div.question-head-row', [
            h('h3', { text: '第' + index + '题 · ' + typeName(q.type) }),
            U.createSplitToggleBtn()
          ])
        : h('h3', { text: '第' + index + '题 · ' + typeName(q.type) }),
      h('div.topic-tags', [tagNodes(q), run.marked[q.id] ? UI.badge('已标记复查', 'warn') : null]),
      multiInfo ? p(multiInfo, 'hint') : null,
      figureNodes(q),
      q.context ? detail('本题材料／情境', p(q.context)) : null,
      p(q.prompt, 'course-prompt')
    ];
    var workChildren = [
      input,
      submittedAnswerNode,
      mathPreviewNode,
      actions.length ? h('div.btn-row', actions) : null,
      feedback
    ];
    if (enableStemDock) {
      return h('section.paper-question', { id: 'topic-q-' + q.id, 'data-question-id': q.id, 'data-stem-dock-question': '1' }, [
        h('div.question-stem-pane', stemChildren),
        h('div.question-work-pane', workChildren)
      ]);
    }
    return h('section.paper-question', { id: 'topic-q-' + q.id, 'data-question-id': q.id }, stemChildren.concat(workChildren));
  }

  /* ---------------- 结算 ---------------- */
  function settlementNode(run, t) {
    var sum = TopicTest.summary(run);
    var wrap = h('div', [
      h('div.grid.g4', [
        UI.kpi('答对', sum.correct + ' / ' + sum.graded, sum.skipped ? '跳过 ' + sum.skipped + ' 题' : '全部判分', sum.wrong ? 'warn' : 'ok'),
        UI.kpi('正确率', sum.accuracy == null ? '—' : sum.accuracy + '%', '仅统计已判分客观题'),
        UI.kpi('用时', sum.elapsedMinutes + ' 分钟', run.autoSubmitted ? '时间到自动交卷' : (run.kind === 'mock' ? '限时 ' + run.minutes + ' 分钟' : '自主节奏')),
        UI.kpi('计入掌握证据', sum.evidence + ' 题', '首次独立作答；重测/曝光后不计')
      ]),
      p(coverageText(run.coverage) + (run.coverage && !run.coverage.met ? ' · 低于目标，如实显示' : ''), 'hint'),
      sum.skipped ? p('跳过的题不计分、不计证据、不进补习；想补测可再测一次。', 'hint') : null,
      h('div.btn-row', [
        btn('再测一次', function () { t.runId = ''; Store.save(); App.rerender(); }, true),
        btn('查看错题本', function () { App.go('wrong'); }),
        btn('掌握度星图', function () { App.go('mastery'); }),
        btn('返回专题目录', function () { App.go('courses'); })
      ])
    ]);
    var reflection = h('textarea', { rows: 3, 'aria-label': '测试复盘', placeholder: '写下失分原因、仍不确定的条件和下一步复习点。' });
    reflection.value = run.reflection || '';
    reflection.addEventListener('input', function () { TopicTest.reflection(run.id, reflection.value); });
    var reflectionCard = UI.card('复盘', '输入后自动保存', reflection);
    if (reflectionCard && reflectionCard.classList) reflectionCard.classList.add('topic-settlement-card');
    wrap.appendChild(reflectionCard);
    return wrap;
  }

  /* ---------------- 作答视图 ---------------- */
  function runView(run, t) {
    var submitted = !!run.submittedAt;
    var wrap = h('div.library-page.paper-study.physics-prose');
    wrap.appendChild(h('div.btn-row', [btn('← 返回组卷设置', function () { t.runId = ''; Store.save(); App.rerender(); })]));
    wrap.appendChild(h('section.library-heading', [
      p(Subjects.registry[run.subject].name + ' · ' + modeName(run.kind), 'catalog-eyebrow'),
      h('h2', { text: run.title }),
      p(coverageText(run.coverage) + ' · 共 ' + run.questions.length + ' 题' + (run.gaps && run.gaps.length ? ' · 缺口 ' + run.gaps.length + ' 个知识点' : ''), 'hint')
    ]));

    var statusBody = [];
    if (run.kind === 'mock' && !submitted) {
      var clock = h('span.topic-countdown', { id: 'topicCountdown', text: fmtClock(TopicTest.remainingMs(run)) });
      statusBody.push(p('限时模拟：交卷前统一判分，可标记复查；时间到自动交卷。', 'hint'));
      statusBody.push(h('p.topic-clock-row', [h('strong', { text: '剩余时间 ' }), clock]));
      tickTimer = setInterval(function () {
        var current = TopicTest.get(run.id);
        if (App.current() !== 'topicTest' || ui().runId !== run.id || !current || current.submittedAt) { stopTick(); return; }
        var ms = TopicTest.remainingMs(current);
        var node = document.getElementById('topicCountdown');
        if (node) { node.textContent = fmtClock(ms); node.classList.toggle('warn', ms < 5 * 60000); }
        if (ms <= 0) { stopTick(); TopicTest.submit(run.id, { auto: true }); App.rerender(); }
      }, 1000);
    } else if (!submitted) {
      var done = run.questions.filter(function (q) { return run.responses[q.id]; }).length;
      statusBody.push(p('逐题即时判分：先独立作答再提交，提交后显示解析；答错自动进补习。已完成 ' + done + '/' + run.questions.length + ' 题。', 'hint'));
    } else {
      statusBody.push(settlementNode(run, t));
    }
    wrap.appendChild(UI.card(submitted ? '本次结算' : '正在作答', run.kind === 'mock' && !submitted ? '草稿自动保存，离开页面仍计时。' : null, statusBody));

    /* 题号导航：已答 / 已标记 / 跳过状态一目了然 */
    wrap.appendChild(h('div.topic-navigator', run.questions.map(function (q, i) {
      var r = run.responses[q.id];
      var cls = '.topic-nav-btn' + (r ? (r.correct === true ? '.done' : r.correct === false ? '.wrong' : '.skipped') : '') + (run.marked[q.id] ? '.marked' : '');
      return h('button' + cls, { type: 'button', text: String(i + 1), 'aria-label': '跳到第' + (i + 1) + '题', onclick: function () {
        var node = document.getElementById('topic-q-' + q.id);
        if (node) node.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } });
    })));

    run.questions.forEach(function (q, i) { wrap.appendChild(questionNode(run, q, i + 1)); });

    if (!submitted) {
      if (run.kind === 'mock') {
        wrap.appendChild(h('div.btn-row', [btn('交卷结算', function () { if (U.notify(TopicTest.submit(run.id))) App.rerender(); }, true),
          btn('放弃本次', function () { if (U.notify(TopicTest.discard(run.id))) { t.runId = ''; App.rerender(); } })]));
        wrap.appendChild(p('未作答的题按跳过处理：不计分、不计证据、不进补习。', 'hint'));
      } else {
        var missing = run.questions.filter(function (q) { return !run.responses[q.id]; }).length;
        var settleBtn = btn('结算本次测试', function () { if (U.notify(TopicTest.submit(run.id))) App.rerender(); }, true);
        settleBtn.disabled = missing > 0;
        wrap.appendChild(h('div.btn-row', [settleBtn]));
        wrap.appendChild(p(missing ? '还有 ' + missing + ' 题未提交；全部作答后自动结算。' : '全部题目已作答，可结算查看汇总。', 'hint'));
      }
    }
    return wrap;
  }

  Pages.topicTest = {
    title: '专题综合测',
    sub: '专题末综合测 · 限时模拟 · 真题练习；客观题即时判分，错题进补习，首次独立作答计入掌握证据。',
    render: function () {
      stopTick();
      var t = ui();
      var run = t.runId ? TopicTest.get(t.runId) : null;
      if (run && run.kind === 'mock' && !run.submittedAt && TopicTest.remainingMs(run) <= 0) {
        TopicTest.submit(run.id, { auto: true });   // 刷新回来时已超时：立即自动交卷
        run = TopicTest.get(t.runId);
      }
      if (run) return runView(run, t);
      t.runId = '';
      return setupView(t);
    }
  };
})(window);
