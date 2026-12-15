(function (global) {
  'use strict';
  var h = UI.h, Pages = global.Pages, U = LearningUI, p = U.p, btn = U.btn, detail = U.detail;
  function doubts() { return SubjectLearning.all().reduce(function (out, api) { return out.concat(api.data.lessons.filter(function(l){return Subjects.progress(api.subject,l.id)==='weak';})); }, []); }
  function openCheck(kid) {
    var r = PhysicsChecks.start(kid);
    if (U.notify(r)) { Store.get().ui.physicsCheck = r.attempt.id; Store.save(); App.go('physicsCheck'); }
  }
  function checkCard(kid) {
    var s = PhysicsChecks.summary(kid), body = [];
    if (!s.available) return detail('独立检测', p('本知识点的独立检测题还在补充，可以先按自己的理解标记学习状态。', 'hint'));
    if (s.last) body.push(p('最近一次：' + s.last.correct + ' / ' + s.last.total + '题答对 · ' + LearningEvidence.dateOf(s.last.submittedAt)));
    else body.push(p('用另外的题目试一试，约5分钟。自评与检测结果分别记录。'));
    if (s.active || s.remaining && (!s.last || s.due <= Physics.dayKey())) body.push(btn(s.active ? '继续独立检测' : s.last ? '开始隔天换题检测' : '做一次独立检测', function () { openCheck(kid); }));
    else body.push(p(s.remaining ? '下次换题检测：' + s.due : '本组检测题已做过，后续可通过补习巩固。', 'hint'));
    if (s.last) body.push(btn('查看检测记录', function () { Store.get().ui.physicsCheck = s.last.id; Store.save(); App.go('physicsCheck'); }));
    if(PhysicsChecks.due().includes(kid))body.push(btn('自愿加入今天（约5分钟）',function(){if(U.notify(StudyFlow.addCheck(kid)))App.rerender();}));
    body.push(p('不主动加入时，不占今日任务与完成率。检测记录和独立作答证据单独保留。','hint'));
    return UI.card('独立检测（自愿）', null, body);
  }
  function openRemedy(id) { var r = Remediation.state()[id]; if (!r) return; Subjects.select(r.subject); Store.get().ui.remediationId = id; Store.save(); App.go('remediationStudy'); }
  function openRemedyCompletion(id, index) {
    var r = Remediation.state()[id]; if (!r) return;
    Subjects.select(r.subject);
    Store.get().ui.remediationId = id;
    Store.get().ui.remediationCompletion = { id: id, step: Number.isInteger(index) ? index : r.history.length - 1 };
    Store.save(); App.go('remediationCompletion');
  }
  function remedyStepText(step) {
    if (!step) return '';
    if (step.stage === 'study') return '回看讲解 · ' + (step.value === 'understood' ? '看懂了' : '还有疑惑');
    if (step.correct === null) return '变式自评 · ' + (step.value === 'understood' ? '学会' : '疑惑');
    return step.correct ? '变式答对' : '变式需巩固';
  }
  function run(item) {
    if (item && !StudyFlow.done(item) && typeof StudyFlow.trackActiveItem === 'function') {
      StudyFlow.trackActiveItem(item);
    }
    if (item.kind === 'english-material') { global.CourseUI.open('M:' + item.ref); return; }
    if(item.kind==='english-course'){
      if(StudyFlow.done(item)){Store.get().ui.englishCompletion={id:item.kid,round:item.round || 1};Store.save();App.go('englishCompletion');return;}
      U.openCourse('english',item.kid);return;
    }
    if (item.kind === 'physics' || item.kind === 'subject') {
      // All entry points resume the same round. A new review round is an explicit
      // course action, never a side effect of opening a due item.
      if (!U.notify(StudyFlow.noteCourseOpen(item))) return;
      U.openCourse(item.subject, item.kid);
    } else if (item.kind === 'check') openCheck(item.kid);
    else if (item.kind === 'remediation') { if (StudyFlow.done(item)) openRemedyCompletion(item.ref); else openRemedy(item.ref); }
    else {
      var t = StudyFlow.task(item); if (!t) { UI.toast('原任务不存在，请重新安排今天。'); return; }
      global.__lessonDay = item.day; global.__reviewTask = null; Store.get().ui.lessonDay = item.day;
      Store.get().ui.scheduledEnglishTask = item.task;
      Lesson.startLesson(item.day); Lesson.getLesson(item.day).cursor = { taskId: item.task, stepId: '' }; Store.save(); App.go('lesson');
    }
  }
  var openingReview = false;
  function startReview(item, opts) {
    if (openingReview) return;
    opts = opts || {};
    var wantFocus = !!(opts.enterFocus && global.FocusMode && typeof FocusMode.enter === 'function');
    if (StudyFlow.done(item)) { run(item); return; }
    if (item && typeof StudyFlow.trackActiveItem === 'function') {
      StudyFlow.trackActiveItem(item);
    }
    var view = document.getElementById('view'), root = view && view.firstElementChild;
    if (!root) return;
    var status = h('p.science-save-status', { role: 'status', 'aria-live': 'polite' });
    root.insertBefore(status, root.firstChild);
    function attempt(saveOnly) {
      if (openingReview || !root.isConnected) return;
      openingReview = true;
      status.textContent = '';
      status.setAttribute('role', 'status');
      /* 常规本地落盘在几十毫秒内完成，延迟 180ms 再显示保存提示条，避免「今天」页整体下跳 44px 闪烁一帧 */
      var slowTimer = typeof global.setTimeout === 'function'
        ? global.setTimeout(function () {
            slowTimer = null;
            if (openingReview && root.isConnected && !status.textContent) {
              status.textContent = '正在保存复习进度…';
            }
          }, 180)
        : null;
      function clearSlowTimer() {
        if (slowTimer && typeof global.clearTimeout === 'function') {
          global.clearTimeout(slowTimer);
        }
        slowTimer = null;
      }
      var controls = Array.from(root.querySelectorAll('button, select')).filter(function (node) { return !node.disabled; }), applied = !!saveOnly;
      controls.forEach(function (node) { node.disabled = true; });
      Promise.resolve().then(function () {
        if (!root.isConnected) throw new Error('学习位置已变化');
        var result = saveOnly ? { ok: true } : StudyFlow.beginReview(item);
        if (!result || !result.ok) throw new Error(result && result.reason || '未能开始复习');
        applied = true; return Store.flush();
      }).then(function (saved) {
        clearSlowTimer();
        if (!saved || !saved.ok || saved.pending) throw new Error(saved && (saved.reason || saved.error) || '保存尚未完成');
        if (root.isConnected) {
          /* 落盘完成后才在同一同步帧内切入专注态并打开复习正课，杜绝提前隐藏侧栏导致「今天」页居中闪一帧 */
          if (wantFocus && global.FocusMode && typeof FocusMode.enter === 'function') {
            FocusMode.enter({ deferBar: true });
          }
          run(item);
          if (wantFocus && global.FocusMode && typeof FocusMode.onPageRendered === 'function') {
            FocusMode.onPageRendered(global.App && App.current ? App.current() : '');
          }
        }
      }).catch(function (error) {
        clearSlowTimer();
        if (!root.isConnected) return;
        status.textContent = '复习进度暂未保存：' + error.message + '。'; status.setAttribute('role', 'alert');
        status.appendChild(btn('重试开始复习', function () { attempt(applied); }));
      }).then(function () { clearSlowTimer(); openingReview = false; controls.forEach(function (node) { if (node.isConnected !== false) node.disabled = false; }); });
    }
    attempt(false);
  }
  function metrics() {
    var s = StudyFlow.metrics();
    return h('div.today-metrics', [
      UI.kpi('近7天学习', s.studyDays + ' 天', '有实际作答或学习标记的天数'),
      UI.kpi('近7天安排完成率', s.taskRate == null ? '—' : s.taskRate + '%', s.total ? s.done + ' / ' + s.total + ' 项；仅统计已保存的每日安排' : '从启用每日安排后开始统计'),
      UI.kpi('首次独立答题', s.accuracy == null ? '—' : s.accuracy + '%', s.answers ? s.correct + ' / ' + s.answers + ' 道客观题；排除自评、提示和重复题' : '尚无可统计的独立客观作答')
    ]);
  }
  var oldToday = Pages.today;
  Pages.subjectToday = oldToday;
  Pages.today = { title: '今天', sub: '按可用时间安排各科，先处理疑惑与到期复习。', render: function () {
    var prefs = StudyFlow.state().preferences, plan = StudyFlow.plan(), error = '';
    if (StudyFlow.needsRepair ? StudyFlow.needsRepair(plan) : (!plan || plan.curriculumVersion !== 7 || plan.scheduleVersion !== 6)) { var r = StudyFlow.generate(plan ? plan.minutes : Store.get().settings.dailyMinutes || 360, (plan && plan.subjects) || prefs.subjects, (plan && plan.mode) || 'normal', (plan && plan.weights) || prefs.weights); if (r.ok) plan = r.plan; else error = r.reason; }
    var minutes = UI.input(String(plan ? plan.minutes : Store.get().settings.dailyMinutes || 360), { type: 'number', min: 5, max: 960, 'aria-label': '今天总学习时间' });
    var selected = plan ? plan.subjects.slice() : prefs.subjects.slice();
    var weights = Object.assign({ english: 1, math: 1, physics: 1, chemistry: 1, biology: 1 }, Store.get().settings.subjectWeights || {}, prefs.weights || {}, plan && plan.weights || {});
    var checks = Subjects.enabled().map(function (sid) { return h('label.answer-option', [
      h('input', { type: 'checkbox', checked: selected.includes(sid), onchange: function () { if (this.checked) selected.push(sid); else selected = selected.filter(function (s) { return s !== sid; }); } }),
      h('span', { text: Subjects.registry[sid].name })
    ]); });
    var weightControls = Subjects.enabled().map(function (sid) {
      var sel = UI.select([
        { value: '1', label: '权重 1（均衡）' },
        { value: '2', label: '权重 2（偏重）' },
        { value: '3', label: '权重 3（重点）' }
      ], String(weights[sid] || 1), { 'aria-label': Subjects.registry[sid].name + '时间比例', onchange: function () { weights[sid] = Number(this.value) || 1; } });
      return UI.field(Subjects.registry[sid].name + '比重', sel);
    });
    function arrange(mode) { if (U.notify(StudyFlow.generate(minutes.value, selected, mode, weights))) App.rerender(); }
    var items = plan ? plan.items : [], pending = items.filter(function (x) { return !StudyFlow.done(x); });
    var used = items.reduce(function (n, x) { return n + x.minutes; }, 0);
    var next = pending[0];
    var taskNodes = items.length ? items.map(function (item) {
      var finished = StudyFlow.done(item);
      return h('div.agenda-row', [h('div', [p(Subjects.registry[item.subject].name + ' · ' + item.minutes + '分钟', 'catalog-eyebrow'), h('strong', { text: item.title }), item.objective ? p('目标：' + item.objective, 'task-goal') : null, p(finished ? '已完成' : item.reason, 'hint')]),
        btn(finished ? '回看' : StudyFlow.started(item) ? '继续' : '开始', function () {
          if (finished && item.kind === 'check') { var a = PhysicsChecks.history(item.kid).filter(function(x){return x.submittedAt;})[item.baseline]; Store.get().ui.physicsCheck = a.id; Store.save(); App.go('physicsCheck'); }
          else run(item);
        })
      ]);
    }) : [p('当前预算内没有可安排的完整任务。可以增加时间，或从课程目录自由学习。')];
    return h('div.learning-home.subject-home', [
      h('section.today-focus', [p(StudyFlow.today() + ' · 五科每日安排', 'catalog-eyebrow'),
        h('h2', { text: next ? next.title : items.length ? '今天安排的任务已完成' : '按今天的时间，选几件事做好' }),
        p(next ? Subjects.registry[next.subject].name + ' · 约' + next.minutes + '分钟 · ' + next.reason : error || '可以调整时间和学科，也可以自由进入课程学习。'),
        next && next.objective ? p('本项目标：' + next.objective, 'task-goal') : null,
        next ? btn(StudyFlow.started(next) ? '继续这一项' : '开始这一项', function () { run(next); }, true) : btn('打开课程内容', function () { App.go('courses'); }, true)
      ]),
      detail('今天有多少时间？' + (plan ? ' 当前安排 ' + used + ' / ' + plan.budget + '分钟' : ''), [
        UI.field('各科合计可用时间（分钟，支持 5–960 分钟即最高 16 小时）', minutes),
        h('div.btn-row', [
          btn('6小时（360分）', function () { minutes.value = '360'; arrange('normal'); }),
          btn('8小时（480分）', function () { minutes.value = '480'; arrange('normal'); }),
          btn('10小时（600分）', function () { minutes.value = '600'; arrange('normal'); }),
          btn('12小时（720分）', function () { minutes.value = '720'; arrange('normal'); })
        ]),
        h('div.btn-row', checks),
        h('div.btn-row', weightControls),
        h('div.btn-row', [btn('按这个时间与比重安排', function () { arrange('normal'); }), btn('今天只做必做项', function () { arrange('minimum'); })]),
        p('优先安排隔天重测与到期复习，再按统一专题顺序与学科权重推进五科新课。', 'hint'),
        used > (plan ? plan.budget : 0) ? p('已保留或主动加入的任务超过当前上限，系统不再自动追加任务。', 'hint') : null
      ]),
      UI.card('今天的任务', items.length + ' 项 · 已完成 ' + (items.length - pending.length) + ' 项', taskNodes),
      detail('独立检测（自愿加入今天）',[p('先学讲解与练习即可。独立检测仅在你主动加入后计入今日安排。','hint')].concat(PhysicsChecks.due().map(function(kid){return checkCard(kid);}),PhysicsChecks.due().length?[]:[p('目前没有可加入的物理独立检测；已有记录仍可在对应课程中查看。','hint')])),
      UI.card('五科进度与下一步', '今天未安排的学科，可从这里查看路径；不额外计入今日任务。', h('div.subject-overview', Subjects.enabled().map(function (sid) {
        var api = SubjectLearning.get(sid), nextLesson = api && api.next(), cards = Subjects.cards(sid);
        var completed = api ? cards.filter(function (c) { return api.completed(c.id); }).length : Subjects.catalog('english', 'lessons').filter(function (l) { return !!CourseContent.learningCompletedAt('K:'+l.id); }).length;
        var enNext = sid === 'english' && StudyFlow.englishNext ? StudyFlow.englishNext() : null;
        var goal = api ? (nextLesson ? nextLesson.objectives[0] : '按到期复习巩固，再用专题卷检查薄弱点。') : (enNext && enNext.lesson ? '下一课：' + enNext.lesson.title : '按统一专题顺序推进英语一轮复习。');
        return h('article.subject-progress', [h('h3', { text: Subjects.registry[sid].name }), p('已学 ' + completed + ' / ' + cards.length + ' 课', 'hint'), p(goal), btn('查看' + Subjects.registry[sid].name + '路径', function () { Subjects.select(sid); App.go('masterplan'); })]);
      }))),
      metrics(),
      h('div.btn-row', [btn('疑惑与错题补习（' + (Remediation.list().filter(Remediation.pending).length + doubts().length) + '）', function () { App.go('remediation'); })])
    ]);
  } };
  function answerInput(q, value, change, disabled, label) {
    if (q.type === 'mcq') return h('fieldset.course-options', [h('legend', { text: label })].concat(q.options.map(function (opt, i) {
      return h('label.answer-option', [h('input', { type: 'radio', name: 'check-' + q.id, value: q.option_ids[i], checked: value === q.option_ids[i], disabled: disabled, onchange: function () { change(this.value); } }), h('span', { text: opt })]);
    })));
    var input = UI.input(value || '', { type: 'text', inputmode: q.type === 'number' ? 'decimal' : 'text', 'aria-label': label, disabled: disabled, placeholder: q.type === 'number' ? '填写数值，可带正负号' : '填写答案', oninput: function () { change(this.value); } });
    return h('div.check-number', [input, q.unit ? h('span', { text: q.unit }) : null]);
  }
  function reference(q) {
    return p('参考：' + (q.type === 'mcq' ? q.options[q.option_ids.indexOf(q.answer_id || q.answer)] : q.answer) + (q.unit ? ' ' + q.unit : '') + '\n' + (q.explanation || q.explain || ''));
  }
  function momentumRemedyReference(r, q, source, automatic) {
    var container = h('div'), signature = JSON.stringify(q), started = r.active && r.active.startedAt;
    function current() {
      var actual = Remediation.state()[r.id], item = source === 'original' ? actual && actual.sourceQuestion : actual && actual.active && actual.active.question;
      return App.current() === 'remediationStudy' && Store.get().ui.remediationId === r.id && JSON.stringify(item) === signature && (source === 'original' || actual.active.startedAt === started);
    }
    var panel = CourseUI.bindMaterialPanel(detail('查看答案与讲解', container), function () {
      if (!current()) return { ok: false, reason: '补习题目或学习位置已变化，请重新打开。' };
      return Store.transaction(function () {
        var actual = Remediation.state()[r.id], snapshot = LearningEvidence.exposureSnapshot(q), key = 'remediation-answer:' + source + ':' + q.id;
        if (actual.referenceViews && !Array.isArray(actual.referenceViews)) return { ok: false, reason: '原补习参考记录格式待恢复，已保留原值。' };
        actual.referenceViews = actual.referenceViews || [];
        if (!actual.referenceViews.some(function (view) { return view.source === key && JSON.stringify(view.snapshots[q.id]) === JSON.stringify(snapshot); })) {
          var receipt = { at: new Date().toISOString(), source: key, questionIds: [q.id], snapshots: {},
            sameQuestionExposures: [{question_id: q.id, knowledge_id: q.knowledge_id, scope: 'core-answer', detail: '本补习原题答案与讲解在保存后显示。'}] };
          receipt.snapshots[q.id] = snapshot; actual.referenceViews.push(receipt);
        }
        if (!actual.exposures.some(function (ex) { return LearningEvidence.same(ex, q); })) actual.exposures.push(LearningEvidence.clone(q));
        return { ok: true };
      });
    }, function () {
      if (!current()) return false;
      UI.clear(container); UI.append(container, reference(q)); U.math(container); return true;
    });
    if (automatic) panel.open = true;
    return panel;
  }
  Pages.physicsCheck = { title: '物理独立检测', sub: '先自己作答，提交后再看答案。', render: function () {
    var a = PhysicsChecks.state().attempts[Store.get().ui.physicsCheck];
    if (!a) return UI.card('尚未开始检测', null, btn('返回今天', function () { App.go('today'); }));
    var checkResultCard = a.submittedAt ? UI.card('本次检测结果', null, [p(a.correct + ' / ' + a.total + '题答对'), p('课程自评与本次答题结果分别保存。', 'hint')]) : null;
    if (checkResultCard && checkResultCard.classList) checkResultCard.classList.add('physics-check-result-card');
    return h('div.physics-prose.library-page', [
      btn('← 返回今天', function () { App.go('today'); }), h('h2', { text: Subjects.card('physics', a.knowledge_id).nameCn }),
      p((a.phase === 'delayed' ? '隔天换题检测' : '首次检测') + ' · ' + a.questions.length + '题 · 草稿自动保存', 'hint'),
      checkResultCard,
      a.questions.map(function (q, i) { return h('section.paper-question.check-question', { 'data-question-id': q.id }, [
        h('h3', { text: '第' + (i + 1) + '题' }), p(q.prompt),
        answerInput(q, a.drafts[q.id], function (v) { a.drafts[q.id] = v; Store.save(); }, !!a.submittedAt, '检测第' + (i + 1) + '题答案'),
        a.submittedAt ? h('div.course-feedback', [h('strong', { text: a.responses[q.id].correct ? '答对了' : '这题再巩固一下' }), reference(q),
          !a.responses[q.id].correct ? btn('进入本题补习', function () { openRemedy('check:' + a.id + ':' + q.id); }) : null
        ]) : null
      ]); }),
      a.submittedAt ? h('div.btn-row', [btn('继续今天的安排', function () { App.go('today'); }, true), btn('回看对应课程', function () { U.openPhysics(a.knowledge_id); })]) :
        btn('提交检测', function () { if (U.notify(PhysicsChecks.submit(a.id))) App.rerender(); }, true),
      detail('题目来源', [p('本组为原创检测题，已对照物理原理并核算数值，尚无独立教师审校。'),
        a.questions.map(function (q) { return h('a', { href: q.source, target: '_blank', rel: 'noopener', text: 'OpenStax 相关原理' }); })])
    ]);
  } };
  Pages.remediation = { title: '疑惑与错题补习', sub: '看懂原因，试一道变式，隔天再检查。', render: function () {
    var sync = Remediation.syncPapers();
    var list = Remediation.list(), stuck = Remediation.stuck();
    return h('div.library-page', [btn('← 返回今天', function () { App.go('today'); }), !sync.ok ? p(sync.reason) : null,
      UI.card('待处理 ' + (list.filter(Remediation.pending).length + doubts().length) + ' 项', null, [p('试卷错题与检测错题自动汇入。各科日常疑惑可在下方直接回看。'), p('每次补习只做一小步；错因标签和笔记不要求填写。', 'hint')]),
      stuck.length ? h('div.agenda-row', [h('div', [h('strong', { text: '有 ' + stuck.length + ' 项补习做不了换题复测' }),
        p('这些题没有关联知识点，或对应课程没有第二道可练习题，所以不会自己结束，也不会再排进每日任务。可以绑定知识点继续，或结束这些补习。', 'hint')]),
        btn('结束这些补习', function () { if (U.notify(Remediation.parkStuck())) App.rerender(); })]) : null,
      doubts().map(function (l) { return h('div.agenda-row', [h('div', [h('strong', { text: l.title }), p(Subjects.registry[l.subject].name + '日常学习 · 有疑惑', 'hint')]), btn('回看疑惑', function () { U.openCourse(l.subject, l.id); })]); }),
      list.length ? list.map(function (r) { return h('div.agenda-row', [h('div', [p(Subjects.registry[r.subject].name + ' · ' + r.source.title, 'catalog-eyebrow'), h('strong', { text: (Subjects.card(r.subject, r.knowledge_id) || {}).nameCn || r.sourceQuestion.prompt }),
        p(Remediation.labels[r.status] + (Remediation.pending(r) ? ' · ' + r.dueDate : '') + (Remediation.pending(r) && r.status === 'retest' && !Remediation.canRetest(r) ? ' · 暂无可用的变式题' : ''), 'hint')]), btn(Remediation.pending(r) || !r.history.length ? '去补习' : '查看记录', function () { if (Remediation.pending(r) || !r.history.length) openRemedy(r.id); else openRemedyCompletion(r.id); })]); }) : p('目前没有试卷或检测错题。', 'hint')
    ]);
  } };
  Pages.remediationStudy = { title: '错题补习', sub: '先看讲解，再做一题；不必写复盘。', render: function () {
    var r = Remediation.state()[Store.get().ui.remediationId];
    if (!r) return UI.card('任务不存在', null, btn('返回补习列表', function () { App.go('remediation'); }));
    var g = Remediation.guidance(r), a = r.active, q = a && a.question;
    var guide = global.SCIENCE_GUIDES && SCIENCE_GUIDES.guides[r.knowledge_id], momentum = r.subject === 'physics' && guide && ['physics-momentum-collisions-five-v1','physics-spring-electrostatics-five-v1','physics-potential-conductors-five-v1','physics-capacitors-deflection-four-v1','physics-content-plugin-v1'].indexOf(guide.reference_examples_contract) >= 0;
    var options = Object.keys(Remediation.causes[r.subject]).map(function (k) { return { value: k, label: Remediation.causes[r.subject][k] }; });
    var sourceFollowupParts = (global.QuestionFollowup && r.sourceQuestion)
      ? (function () {
          var srcOpts = {
            key: 'remediation:' + r.id + ':source:' + (r.sourceQuestion.id || 'src'),
            subject: r.subject || '',
            kid: r.knowledge_id || '',
            round: 1,
            courseTitle: (g.card ? g.card.nameCn : '') || (r.source && r.source.title) || '错题补习原题',
            question: r.sourceQuestion,
            studentAnswer: r.sourceAnswer != null ? r.sourceAnswer : '',
            correct: false,
            submittedAt: ''
          };
          if (typeof QuestionFollowup.createParts === 'function') return QuestionFollowup.createParts(srcOpts);
          if (typeof QuestionFollowup.create === 'function') {
            var legacySrc = QuestionFollowup.create(srcOpts);
            return legacySrc ? { attrNode: null, followupNode: legacySrc } : null;
          }
          return null;
        })()
      : null;
    var body = [
      h('div.btn-row', [btn('← 返回今天', function () { App.go('today'); }), btn('全部补习', function () { App.go('remediation'); })]),
      h('h2', { text: g.card ? g.card.nameCn : '这道题的补习' }), p(r.source.title + ' · ' + Remediation.labels[r.status], 'hint'),
      detail('原题与参考', [r.sourceQuestion.context ? p(r.sourceQuestion.context) : null, p(r.sourceQuestion.prompt), momentum && global.PhysicsKinematicsDiagrams ? PhysicsKinematicsDiagrams.question(r.sourceQuestion) : null, sourceFollowupParts ? sourceFollowupParts.attrNode : null, momentum ? momentumRemedyReference(r, r.sourceQuestion, 'original', false) : reference(r.sourceQuestion), sourceFollowupParts ? sourceFollowupParts.followupNode : null]),
      U.examMethodPicker ? U.examMethodPicker(r) : null,
      detail('错因（可选，点选即可）', UI.select(options, r.cause, { 'aria-label': '错因', onchange: function () { if (U.notify(Remediation.setCause(r.id, this.value))) App.rerender(); } })),
      UI.card('先把这一点看清楚', null, [p(g.tip), momentum ? null : g.card ? p(g.card.what) : p('本题尚未关联知识点。'), !momentum && g.card ? p(g.card.formula || g.card.rules.join('\n'), 'formula-box') : null, g.card ? U.cardLink(r.subject, g.card.id) : null])
    ];
    if (!g.card) body.push(UI.field('关联知识点后安排练习', UI.select([{value:'',label:'选择本题对应的知识点'}].concat(Subjects.cards(r.subject).map(function(c){return {value:c.id,label:c.nameCn};})), '', {'aria-label':'关联知识点',onchange:function(){if(U.notify(Remediation.setKnowledge(r.id,this.value)))App.rerender();}})));
    if (a) {
      var remCtrl = null;
      var remAction = null;
      var remHwPad = null;
      var remRegradeDrawer = null;
      var remPreviewNode = null;
      var remSubmittedView = null;
      var isAiRemType = q.type === 'fill' || q.type === 'open';
      if (!a.submittedAt) {
        if (isAiRemType) {
          var draftVal = a.draft || '';
          if (q.type === 'open') {
            var ta = h('textarea', { rows: 5, 'aria-label': '补习题答案', placeholder: '请写出关键公式、推导步骤与结论，提交后由 AI 依据标准答案与评分细则批改。' });
            ta.value = draftVal;
            ta.addEventListener('input', function () { draftVal = ta.value; Remediation.saveDraft(r.id, draftVal); });
            if (U && typeof U.bindAutoGrowTextarea === 'function') U.bindAutoGrowTextarea(ta);
            remCtrl = ta;
          } else {
            remCtrl = answerInput(q, draftVal, function (v) { draftVal = v; Remediation.saveDraft(r.id, v); }, false, '补习题答案');
          }
          function getRemField() {
            return q.type === 'open' ? remCtrl : (remCtrl && remCtrl.querySelector ? remCtrl.querySelector('input') : null);
          }
          var remInputForPreview = getRemField() || remCtrl;
          remPreviewNode = (remInputForPreview && U && typeof U.createMathPreview === 'function')
            ? U.createMathPreview(remInputForPreview, { subject: r.subject || '' })
            : null;
          var remErrBox = h('div.ai-grading-error', { hidden: 'hidden' });
          var remBusy = false;
          var remCtrlAbort = null;
          var remRunId = 0;
          var remAiBtn = btn('提交 AI 批改', null, true);
          var remCancelBtn = btn('取消', null, false);
          remCancelBtn.hidden = true;
          if (remCancelBtn.setAttribute) remCancelBtn.setAttribute('hidden', '');

          function restoreRemUi() {
            var field = getRemField();
            remBusy = false;
            remCtrlAbort = null;
            if (root) root.classList.remove('is-busy');
            if (field) field.disabled = false;
            if (remHwPad) remHwPad.setDisabled(false);
            remAiBtn.disabled = false;
            if (remAiBtn.removeAttribute) remAiBtn.removeAttribute('aria-busy');
            remAiBtn.textContent = '提交 AI 批改';
            remCancelBtn.hidden = true;
            if (remCancelBtn.setAttribute) remCancelBtn.setAttribute('hidden', '');
            remCancelBtn.disabled = false;
          }

          remCancelBtn.onclick = function () {
            if (!remBusy) return;
            remRunId++;
            if (remCtrlAbort) remCtrlAbort.abort();
            var field = getRemField();
            var cur = field && field.value != null ? String(field.value) : String(draftVal || '');
            if (cur) Remediation.saveDraft(r.id, cur);
            restoreRemUi();
            UI.toast('已取消 AI 批改，作答草稿已保留');
          };

          function runRemAi() {
            if (remBusy) return;
            var remField = getRemField();
            var domDraft = remField && remField.value != null ? String(remField.value) : '';
            var curDraft = String(domDraft || (Remediation.state()[r.id] && Remediation.state()[r.id].active && Remediation.state()[r.id].active.draft) || draftVal || '').trim();
            if (remHwPad && remHwPad.finishInput) remHwPad.finishInput();
            var useHw = !!(remHwPad && remHwPad.isHandwritingMode() && remHwPad.hasInk());
            if (!useHw && !curDraft && remHwPad && remHwPad.hasInk()) useHw = true;
            var hwSub = null;
            if (useHw) {
              hwSub = remHwPad.exportSubmission();
              if (!hwSub || !hwSub.imageDataUrl) {
                U.aiGradingError(remErrBox, { reason: '手写图片导出失败，请重试或切换打字提交。' }, runRemAi);
                return;
              }
            } else if (!curDraft) {
              U.aiGradingError(remErrBox, { reason: '请写下你的作答内容后再提交 AI 批改。' }, runRemAi);
              return;
            }
            var myRunId = ++remRunId;
            var AbortCtor = typeof AbortController === 'function' ? AbortController : global.AbortController;
            remCtrlAbort = typeof AbortCtor === 'function' ? new AbortCtor() : null;
            var reqId = ('rem_' + r.id + '_' + (q.id || 'q') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6)).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120);

            remBusy = true;
            remErrBox.hidden = true;
            if (remErrBox.setAttribute) remErrBox.setAttribute('hidden', '');
            UI.clear(remErrBox);
            if (root) root.classList.add('is-busy');
            if (remField) remField.disabled = true;
            if (remHwPad) remHwPad.setDisabled(true);
            remAiBtn.disabled = true;
            remAiBtn.setAttribute('aria-busy', 'true');
            remAiBtn.textContent = useHw ? 'AI 看图批改中…' : 'AI 批改中…';
            remCancelBtn.hidden = false;
            if (remCancelBtn.removeAttribute) remCancelBtn.removeAttribute('hidden');
            remCancelBtn.disabled = false;

            Promise.resolve()
              .then(function () {
                var gOpts = {
                  signal: remCtrlAbort ? remCtrlAbort.signal : undefined,
                  requestId: reqId
                };
                if (hwSub) {
                  gOpts.handwritingImage = hwSub.imageDataUrl;
                  if (Array.isArray(hwSub.images) && hwSub.images.length) gOpts.handwritingImages = hwSub.images;
                  gOpts.handwritingId = hwSub.handwritingId;
                }
                return Remediation.submitWithAI(r.id, useHw ? '' : curDraft, gOpts);
              })
              .then(function (res) {
                if (myRunId !== remRunId) return;
                if (res && res.ok) {
                  var hwWait = (hwSub && hwSub.savePromise) ? Promise.resolve(hwSub.savePromise).catch(function () { return false; }) : Promise.resolve(true);
                  return Promise.all([hwWait, Store.flush()]).then(function (pair) {
                    var hwOk = pair[0] !== false;
                    var saved = pair[1];
                    var storeOk = !!(saved && saved.ok && !saved.pending);
                    if (remHwPad && hwOk && storeOk) remHwPad.clearDraftAfterSubmit(hwSub ? hwSub.draftRev : undefined);
                    if (!hwOk || !storeOk) {
                      UI.toast('批改结果已生成，但本机落盘未完成，已保留你的手写草稿，请稍后重试保存。');
                      return;
                    }
                    if (myRunId === remRunId && root && root.isConnected) App.rerender();
                  });
                }
                if (res && (res.reason === 'cancelled' || (res.error && res.error.kind === 'cancelled'))) {
                  UI.toast('已取消 AI 批改，作答草稿已保留');
                  return;
                }
                U.aiGradingError(remErrBox, res, runRemAi, function () {
                  if (!useHw && curDraft) Remediation.saveDraft(r.id, curDraft);
                  Store.save();
                });
              })
              .catch(function (err) {
                if (myRunId !== remRunId) return;
                if (err && err.name === 'AbortError') {
                  UI.toast('已取消 AI 批改，作答草稿已保留');
                  return;
                }
                U.aiGradingError(remErrBox, { retryable: true, message: 'AI 批改调用异常：' + (err && err.message ? err.message : String(err || '未知错误')) }, runRemAi);
              })
              .then(function () {
                if (myRunId === remRunId) restoreRemUi();
              });
          }
          remAiBtn.onclick = runRemAi;
          if (global.HandwritingPad && typeof HandwritingPad.create === 'function') {
            var remFieldForPad = getRemField() || remCtrl;
            var remBlanks = (q.type !== 'open' && typeof HandwritingPad.parseBlanks === 'function')
              ? HandwritingPad.parseBlanks(q.prompt || q.stem, q.answer, r.subject || '')
              : null;
            remHwPad = HandwritingPad.create({
              draftKey: 'remediation:' + r.id + ':' + (a.stage || 'practice') + ':' + (q.id || 'q'),
              subject: r.subject || '',
              questionType: q.type || 'open',
              stem: q.prompt || q.stem || '',
              standardAnswer: q.answer || q.answer_id || '',
              rubric: Array.isArray(q.rubric) ? q.rubric : null,
              blanks: remBlanks,
              textControl: remFieldForPad,
              mathPreviewNode: remPreviewNode,
              onSubmit: runRemAi
            });
          }
          remAction = h('div', [
            h('div.btn-row', [remAiBtn, remCancelBtn]),
            remErrBox
          ]);
        } else {
          remCtrl = answerInput(q, a.draft, function (v) { Remediation.saveDraft(r.id, v); }, false, '补习题答案');
          remAction = btn('提交这一题', function () { if (U.notify(Remediation.submit(r.id, (Remediation.state()[r.id].active || {}).draft))) App.rerender(); }, true);
          if (q.type === 'mcq') {
            remAction.setAttribute('data-k7-submit', 'mcq');
            remAction.setAttribute('title', '提交这一题（可按 K7 / Alt+Enter 快速提交）');
          }
        }
      } else {
        if (q.type !== 'open') {
          remCtrl = answerInput(q, a.draft, function () {}, true, '补习题答案');
          if (a.handwritingId && remCtrl && remCtrl.classList) remCtrl.classList.add('hw-linked-ctrl-hidden');
          else if (!a.handwritingId && q.type !== 'mcq' && U && typeof U.attachSubmittedAnswerView === 'function') {
            remSubmittedView = U.attachSubmittedAnswerView(remCtrl, a.value != null ? a.value : a.draft, { subject: r.subject || '', label: '已提交答案' });
          }
        }
        var remGradingObj = a.aiGrading || a.localGrading;
        var remQfOpts = (global.QuestionFollowup)
          ? {
              key: 'remediation:' + r.id + ':active:' + (a.stage || 'practice') + ':' + (q.id || 'q'),
              subject: r.subject || '',
              kid: r.knowledge_id || '',
              round: 1,
              courseTitle: (g.card ? g.card.nameCn : '') || (r.source && r.source.title) || '错题补习',
              question: q,
              studentAnswer: a.value,
              correct: a.correct !== undefined ? a.correct : null,
              isDoubt: a.value === 'again' || a.value === 'uncertain',
              submittedAt: a.submittedAt || '',
              grading: a.aiGrading || a.localGrading || null
            }
          : null;
        var remFollowupParts = (remQfOpts && typeof QuestionFollowup.createParts === 'function')
          ? QuestionFollowup.createParts(remQfOpts)
          : null;
        if (remGradingObj && U.aiGradingCard) {
          if (a.handwritingId && typeof U.buildRegradeDrawer === 'function') {
            remRegradeDrawer = U.buildRegradeDrawer({
              subject: r.subject || '',
              question: q,
              currentAnswer: a.value || '',
              handwritingId: a.handwritingId,
              onSubmitRegrade: function (payload) {
                var reqId = ('regrade_rem_' + r.id + '_' + Date.now().toString(36)).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120);
                var gOpts = { requestId: reqId, regrade: true };
                if (payload.handwritingImage) gOpts.handwritingImage = payload.handwritingImage;
                if (Array.isArray(payload.handwritingImages) && payload.handwritingImages.length) gOpts.handwritingImages = payload.handwritingImages;
                if (payload.handwritingId) gOpts.handwritingId = payload.handwritingId;
                return Remediation.submitWithAI(r.id, payload.text || '', gOpts).then(function (res) {
                  if (res && res.ok) {
                    return Store.flush().then(function () {
                      if (root && root.isConnected) App.rerender();
                      return res;
                    });
                  }
                  return res;
                });
              }
            });
          }
          remAction = U.aiGradingCard(q, remGradingObj, a.value, a.correct, [momentum ? momentumRemedyReference(r, q, 'active', true) : reference(q)], {
            handwritingId: a.handwritingId || '',
            hideMyAnswer: !!remSubmittedView,
            onEditTextRegrade: remRegradeDrawer ? remRegradeDrawer.openTextRegrade : null,
            onEditInkRegrade: remRegradeDrawer ? remRegradeDrawer.openInkRegrade : null,
            followupParts: remFollowupParts,
            afterSolutionNode: remRegradeDrawer ? remRegradeDrawer.container : null
          });
        } else if (U && typeof U.feedbackFlow === 'function') {
          remAction = U.feedbackFlow({
            correct: a.correct,
            headTitle: a.correct === null ? (a.value === 'understood' ? '✓ 已自评学会' : '已记录疑惑') : (a.correct ? '✓ 回答正确' : '✗ 回答有误'),
            myAnswer: q.type === 'mcq' ? (a.value || '') : '',
            stdAnswer: q.type === 'mcq' ? (q.answer || '') : '',
            solutionNodes: [momentum ? momentumRemedyReference(r, q, 'active', true) : reference(q)],
            followupParts: remFollowupParts
          });
        } else {
          remAction = h('div.course-feedback', [
            p(a.correct === null ? (a.value === 'understood' ? '已自评学会' : '已记录疑惑') : (a.correct ? '答对了' : '这题还需巩固')),
            momentum ? momentumRemedyReference(r, q, 'active', true) : reference(q)
          ]);
        }
      }
      var remFollowupNode = (a.submittedAt && !remFollowupParts && global.QuestionFollowup && typeof QuestionFollowup.create === 'function')
        ? QuestionFollowup.create({
            key: 'remediation:' + r.id + ':active:' + (a.stage || 'practice') + ':' + (q.id || 'q'),
            subject: r.subject || '',
            kid: r.knowledge_id || '',
            round: 1,
            courseTitle: (g.card ? g.card.nameCn : '') || (r.source && r.source.title) || '错题补习',
            question: q,
            studentAnswer: a.value,
            correct: a.correct !== undefined ? a.correct : null,
            isDoubt: a.value === 'again' || a.value === 'uncertain',
            submittedAt: a.submittedAt || '',
            grading: a.aiGrading || a.localGrading || null
          })
        : null;
      var hasHwCap = !!(global.HandwritingPad && typeof HandwritingPad.create === 'function');
      var remEnableDock = q.type === 'open' || !!remHwPad || (isAiRemType && hasHwCap);
      var remStemChildren = [
        remEnableDock && U && typeof U.createSplitToggleBtn === 'function'
          ? h('div.question-head-row', [
              h('h3', { text: a.stage === 'retest' ? '隔天再测' : '补习变式题' }),
              U.createSplitToggleBtn()
            ])
          : null,
        q.context ? p(q.context, 'question-context') : null,
        p(q.prompt, 'course-prompt'),
        q.type === 'open' && q.max_score ? p('本题满分：' + q.max_score + ' 分', 'hint') : null,
        global.SolidGeometryDiagrams ? SolidGeometryDiagrams.question(q) : null,
        global.PhysicsKinematicsDiagrams ? PhysicsKinematicsDiagrams.question(q) : null
      ];
      var remWorkChildren = [
        remHwPad ? remHwPad.el : null,
        remCtrl,
        remSubmittedView,
        remPreviewNode,
        remAction,
        remFollowupNode
      ];
      var remCard = UI.card(a.stage === 'retest' ? '隔天再测' : '试一道不同的题', a.independent ? '本题尚未作答' : (isAiRemType ? '变式 AI 批改巩固' : '巩固练习／自评'),
        remEnableDock
          ? [h('div.remediation-dock-question', { 'data-stem-dock-question': '1' }, [
              h('div.question-stem-pane', remStemChildren),
              h('div.question-work-pane', remWorkChildren)
            ])]
          : remStemChildren.concat(remWorkChildren)
      );
      if (remCard && remCard.setAttribute && q && q.id) remCard.setAttribute('data-question-id', String(q.id));
      body.push(remCard);
    }
    var todayKey = Physics.dayKey(), recordedToday = r.history.filter(function (x) { return x.submittedAt && LearningEvidence.dateOf(x.submittedAt) === todayKey; });
    var canFinish = Remediation.pending(r) && r.dueDate <= todayKey && (!a || a.submittedAt);
    var finishValue = '', finishing = false, finishApplied = false, root = null;
    var finishStatus = h('p.science-save-status', { role: 'status', 'aria-live': 'polite' });
    function finishStudy(saveOnly) {
      var retrySave = saveOnly === true && finishApplied;
      if (finishing || (!retrySave && !finishValue)) return;
      finishing = true;
      var controls = root ? Array.from(root.querySelectorAll('button, input, select')).filter(function (node) { return !node.disabled; }) : [];
      controls.forEach(function (node) { node.disabled = true; });
      finishStatus.setAttribute('role', 'status'); finishStatus.textContent = '正在保存本次补习记录…';
      Promise.resolve().then(function () {
        if (retrySave) return { ok: true };
        var res = Remediation.completeStudy(r.id, finishValue);
        if (res && res.ok) finishApplied = true;
        return res;
      })
        .then(function (result) { if (!result || !result.ok) throw new Error(result && (result.reason || result.error) || '完成记录未保存'); return Store.flush(); })
        .then(function (saved) { if (!saved || !saved.ok || saved.pending) throw new Error(saved && (saved.error || saved.reason) || '保存尚未完成'); if (root && root.isConnected) openRemedyCompletion(r.id); })
        .catch(function (error) {
          finishStatus.setAttribute('role', 'alert');
          finishStatus.textContent = '本次补习完成记录暂未保存：' + error.message + '。';
          if (root && root.isConnected) finishStatus.appendChild(btn('重试保存本次完成', function () { finishStudy(finishApplied); }));
        })
        .then(function () { finishing = false; controls.forEach(function (node) { if (node.isConnected !== false) node.disabled = false; }); });
    }
    var finishButton = btn('完成这次补习', function () { finishStudy(finishApplied); }, r.status !== 'retest'); finishButton.disabled = true;
    var variantButton = g.card && (!r.examMethodId || Remediation.nextQuestion(r)) ? btn(r.status === 'retest' ? '开始隔天再测' : '先试一道变式（可选）', function () { if (U.notify(Remediation.start(r.id))) App.rerender(); }, r.status === 'retest') : null;
    if (r.examMethodId && Remediation.pending(r) && !(a && !a.submittedAt)) {
      if (!Remediation.canRetest(r)) body.push(p('缺少同考法未见题，留给备课补齐。回看和熟题练习不算通过。', 'hint'));
      else if (!variantButton) body.push(p('先回看错因，留一道同考法新题给隔天再测。', 'hint'));
    }
    var selfReview = h('fieldset.science-self-review', [h('legend', { text: '这次补习，你看懂了吗？' }),
      h('div.btn-row', [['understood', '看懂了'], ['again', '还有疑惑']].map(function (row) {
        return h('label.answer-option', [h('input', { type: 'radio', name: 'remediation-self-review', value: row[0], onchange: function () { finishValue = this.value; finishButton.disabled = false; } }), h('span', { text: row[1] })]);
      }))]);
    if (canFinish) body.push(h('section.course-recap.science-finish-form', [h('h3', { text: '结束这次补习' }), selfReview,
      p('两种选择都记入今天完成；隔天再测安排在明天。变式练习自愿。', 'hint'),
      h('div.btn-row', r.status === 'retest' ? [variantButton, finishButton] : [finishButton, variantButton]), finishStatus]));
    var noVariant = Remediation.pending(r) && r.status === 'retest' && !Remediation.canRetest(r);
    if (!g.card) body.push(p(noVariant
      ? '本题没有关联知识点，也没有可用的第二道练习题，做不了换题复测。可以现在就关联上面的知识点，或结束本轮，之后不再每天提醒。'
      : '本题尚未关联知识点；关联后才会生成变式题。', 'hint'));
    if (Remediation.pending(r)) {
      if (recordedToday.length) body.push(p('今天这一步已经记下了；下一次安排在 ' + r.dueDate + '。', 'hint'));
      else if (a && !a.submittedAt) body.push(p('先提交上面的变式练习，再结束这次补习。', 'hint'));
      body.push(h('div.btn-row', [recordedToday.length ? btn('查看本次完成记录', function () { openRemedyCompletion(r.id); }, true) : null,
        noVariant && !(a && !a.submittedAt) ? btn('结束本轮，不再提醒', function () { if (U.notify(Remediation.park(r.id))) App.go('remediation'); }) : null,
        btn('继续今天的安排', function () { App.go('today'); })]));
    } else {
      body.push(p(Remediation.labels[r.status], 'hint'), h('div.btn-row', [btn('查看本次完成记录', function () { openRemedyCompletion(r.id); }, true), btn('继续今天的安排', function () { App.go('today'); })]));
    }
    if (r.history.length) body.push(detail('历次练习与完成', r.history.map(function (x) { return p(LearningEvidence.dateOf(x.submittedAt) + ' · ' + remedyStepText(x) + (x.stage === 'study' ? '' : '\n' + (x.question.prompt || ''))); })));
    root = h('div.library-page.physics-prose', body);
    return root;
  } };
  Pages.remediationCompletion = { title: '本次补习结果', sub: '补习完成与隔天再测分开记录。', render: function () {
    var target = Store.get().ui.remediationCompletion || {}, r = Remediation.state()[target.id];
    if (!r) return UI.card('没有可显示的完成记录', '这次补习记录已变化，请从补习列表重新打开。', btn('返回今日任务', function () { App.go('today'); }, true));
    var parked = r.status === 'parked';
    var step = Remediation.studyStep(r, target.step), g = Remediation.guidance(r);
    if (!step) return parked
      ? UI.card('本轮补习已结束', '本轮由你结束，没有换题复测通过；已有的练习记录如实保留，不再每天提醒。', btn('返回今日任务', function () { App.go('today'); }, true))
      : UI.card('还没有完成记录', '这次补习还没有记下完成；可以先回看讲解，再结束这次补习。', h('div.btn-row', [btn('返回这次补习', function () { openRemedy(r.id); }, true), btn('返回今日任务', function () { App.go('today'); })]));
    var doubts = step.value === 'again', finished = !Remediation.pending(r);
    var plan = global.StudyFlow && StudyFlow.plan();
    var included = plan && plan.items.some(function (row) { return row.kind === 'remediation' && row.ref === r.id && StudyFlow.done(row); });
    var latestRec = (r.history || []).slice().reverse().find(function (x) { return x && x.submittedAt; });
    var resultLabel = latestRec && latestRec.stage !== 'study' ? remedyStepText(latestRec) : ('自评：' + remedyStepText(step));
    var nextShort = parked ? '不再安排' : finished ? '已结束' : r.dueDate === Physics.dayKey() ? '今天' : r.dueDate === Engine.addDays(Physics.dayKey(), 1) ? '明天' : r.dueDate;
    var titleText = (parked ? '这项补习已结束' : finished ? '这项补习已完成' : '本次补习已完成') + (doubts ? ' · 待巩固' : '');
    if (global.TransitionScenes && typeof TransitionScenes.renderRemediationCompletion === 'function') {
      return TransitionScenes.renderRemediationCompletion({
        subject: r.subject,
        subjectName: Subjects.registry[r.subject].name,
        sourceTitle: r.source.title,
        title: titleText,
        courseTitle: g.card ? g.card.nameCn : '这道题的补习',
        doubts: doubts,
        parked: parked,
        resultLabel: resultLabel,
        nextText: nextShort,
        included: included,
        onReview: function () { openRemedy(r.id); },
        reviewLabel: '回看这次补习'
      });
    }
    return h('div.science-completion', [h('article.science-completion-panel', [
      h('h2', { text: titleText }),
      p(g.card ? g.card.nameCn : '这道题的补习', 'science-completion-course'),
      U.completionActions(function () { openRemedy(r.id); }, '回看这次补习')
    ])]);
  } };
  var records = Pages.records;
  Pages.records = Object.assign({}, records, { render: function () { return h('div', [metrics(), h('div.btn-row', [btn('查看疑惑与错题补习', function () { App.go('remediation'); })]), records.render()]); } });
  global.StudyUI = { checkCard: checkCard, openCheck: openCheck, openRemedy: openRemedy, openRemedyCompletion: openRemedyCompletion, run: run, startReview: startReview, metrics: metrics };
})(window);
