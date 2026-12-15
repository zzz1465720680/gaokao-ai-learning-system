/* ==========================================================================
   pages-navigation-queues.js — 导航队列子页模块（TD-04 垂直拆分）
   职责：待复习（Pages.reviewQueue）、待补习（Pages.remediation）与
   原文疑惑墙（Pages.studyDoubts）。依赖 pages-navigation.js 导出的 NavigationUI._shared。
   零外部依赖，严格 ES5 IIFE。
   ========================================================================== */
(function (global) {
  'use strict';

  var Pages = global.Pages = global.Pages || {};
  var shared = (global.NavigationUI && global.NavigationUI._shared) || {};
  var h = UI.h;
  var U = shared.U || global.LearningUI || {};
  var btn = shared.btn || U.btn;
  var p = shared.p || U.p;
  var name = shared.name;
  var subjectOrder = shared.subjectOrder;
  var dueCourses = shared.dueCourses;
  var formatShortDate = shared.formatShortDate;
  var hubUi = shared.hubUi || { remSubj: '', doubtSubj: '', doubtQuery: '', doubtKind: 'all', doubtView: 'open' };
  var reviewUi = shared.reviewUi || { subj: '', tab: 'due' };
  var library = shared.library;
  var paused = shared.paused;
  var progressBar = shared.progressBar;
  var statusIcon = shared.statusIcon;
  var subjPill = shared.subjPill;
  var withSubjColor = shared.withSubjColor;

  /* ---------------- 复用子页通用辅助（待复习 / 疑惑与错题） ---------------- */
  function buildSegControl(options, currentVal, onChange, extraClass) {
    return h('div.nav-seg' + (extraClass ? '.' + extraClass : ''), options.map(function (opt) {
      var act = currentVal === opt.value;
      return h('button.nav-seg-btn' + (act ? '.is-active' : ''), {
        type: 'button',
        'aria-pressed': act ? 'true' : 'false',
        text: opt.label,
        onclick: function () { onChange(opt.value); }
      });
    }));
  }

  function buildSubjChips(countsMap, totalCount, activeSid, onChange) {
    var chips = [
      h('button.nav-chip' + (!activeSid ? '.is-active' : ''), {
        type: 'button',
        'aria-pressed': !activeSid ? 'true' : 'false',
        text: '全部 (' + totalCount + ')',
        onclick: function () { onChange(''); }
      })
    ];
    subjectOrder().forEach(function (sid) {
      if (!Subjects.registry[sid]) return;
      var cnt = countsMap[sid] || 0;
      var act = activeSid === sid;
      chips.push(withSubjColor(h('button.nav-chip' + (act ? '.is-active' : ''), {
        type: 'button',
        'data-subject': sid,
        'aria-pressed': act ? 'true' : 'false',
        text: name(sid) + ' ' + cnt,
        onclick: function () { onChange(act ? '' : sid); }
      }), sid));
    });
    return h('div.nav-subj-filter-row', chips);
  }

  function subpageTopBar(badgeText, badgeCls, rightNote) {
    return h('div.nav-subpage-bar', [
      h('div.nav-subpage-back-group', [
        h('button.btn.nav-back-btn', {
          type: 'button',
          text: '‹ 返回今天',
          onclick: function () { App.go('today'); }
        }),
        h('button.btn.sm.nav-back-records-btn', {
          type: 'button',
          text: '‹ 学习记录',
          onclick: function () { App.go('records'); }
        })
      ]),
      rightNote ? h('span.nav-subpage-note', { text: rightNote }) : null,
      badgeText ? h('span.nav-subpage-pill' + (badgeCls ? '.' + badgeCls : ''), { text: badgeText }) : null
    ]);
  }

  function rawLessonContext(sid, kid) {
    if (!sid || !kid || !global.Store) return null;
    var s = Store.get();
    if (!s) return null;
    if (sid === 'english') {
      return (s.contentLearning && s.contentLearning.contexts && s.contentLearning.contexts['K:' + kid]) || null;
    }
    return (s.subjectLearning && s.subjectLearning[sid] && s.subjectLearning[sid].contexts && s.subjectLearning[sid].contexts[kid]) || null;
  }

  function reviewSourceDetails(d) {
    var out = { verifyLabel: '', methodNames: [], fromNames: [] };
    if (!d || !d.subject || !d.id) return out;
    var ctx = rawLessonContext(d.subject, d.id);
    if (!ctx) return out;
    var isDone = function (r) {
      if (!r) return false;
      if (global.ReviewPolicy && typeof ReviewPolicy.isRoundCompleted === 'function') return ReviewPolicy.isRoundCompleted(r);
      return !!(r.completedAt || (r.teaching && r.teaching.selfCheckedAt));
    };
    var prev = isDone(ctx) ? ctx : null;
    if (!prev && Array.isArray(ctx.history)) {
      for (var i = ctx.history.length - 1; i >= 0; i--) {
        if (ctx.history[i] && isDone(ctx.history[i])) { prev = ctx.history[i]; break; }
      }
    }
    if (prev && global.ReviewPolicy && typeof ReviewPolicy.evaluateRound === 'function') {
      var ev = ReviewPolicy.evaluateRound(d.subject, d.id, prev, ctx);
      if (ev && ev.verification === 'pending') out.verifyLabel = '本课待验证';
      else if (ev && ev.verification === 'retained') out.verifyLabel = '熟题待换题';
      else if (ev && ev.verification === 'assisted') out.verifyLabel = '待独立复核';
    }
    if (prev && global.ExamMethods && typeof ExamMethods.targets === 'function') {
      ExamMethods.targets(d.subject, d.id, prev).forEach(function (mid) {
        var m = ExamMethods.method(d.id, mid);
        if (m && m.name && out.methodNames.indexOf(m.name) < 0) out.methodNames.push(m.name);
      });
    }
    if (global.ReviewPolicy && typeof ReviewPolicy.getIncomingWrongs === 'function') {
      ReviewPolicy.getIncomingWrongs(d.subject, d.id, ctx).forEach(function (it) {
        if (!it || !it.fromLesson) return;
        var t = ReviewPolicy.lessonTitle ? ReviewPolicy.lessonTitle(d.subject, it.fromLesson) : it.fromLesson;
        if (t && out.fromNames.indexOf(t) < 0) out.fromNames.push(t);
      });
    }
    return out;
  }

  function remedyExamMethod(r) {
    if (!r || !r.knowledge_id || !r.examMethodId || !global.ExamMethods || typeof ExamMethods.method !== 'function') return null;
    return ExamMethods.method(r.knowledge_id, r.examMethodId) || null;
  }

  function daysBetweenIso(fromIso, toIso) {
    if (!fromIso || !toIso) return 0;
    var a = Date.parse(String(fromIso).slice(0, 10) + 'T00:00:00Z');
    var b = Date.parse(String(toIso).slice(0, 10) + 'T00:00:00Z');
    if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
    return Math.round((b - a) / 86400000);
  }

  function upcomingDueCourses(daysAhead) {
    var todayKey = (global.Physics && Physics.dayKey) ? Physics.dayKey() : Engine.today().date;
    var horizon = Engine.addDays(todayKey, daysAhead);
    var dayBuckets = {};
    var dayList = [];
    for (var i = 1; i <= daysAhead; i++) {
      var dt = Engine.addDays(todayKey, i);
      var row = { date: dt, label: i === 1 ? '明天' : dt.slice(5).replace('-', '/'), count: 0, items: [] };
      dayBuckets[dt] = row;
      dayList.push(row);
    }
    var items = [];

    function pushCourse(sid, id, title, dueDate, round) {
      if (!dueDate || dueDate <= todayKey || dueDate > horizon) return;
      var entry = { subject: sid, id: id, title: title || id, dueDate: dueDate, round: round || 2 };
      items.push(entry);
      if (dayBuckets[dueDate]) {
        dayBuckets[dueDate].count += 1;
        dayBuckets[dueDate].items.push(entry);
      }
    }

    (global.SubjectLearning ? SubjectLearning.all() : []).forEach(function (api) {
      if (!api || !api.state) return;
      var contexts = api.state().contexts || {};
      Object.keys(contexts).forEach(function (id) {
        var c = contexts[id];
        var l = c && api.lesson(id);
        if (!c || !l || !c.completedAt || !c.dueDate) return;
        pushCourse(api.subject, id, l.title, c.dueDate, (c.round || 1) + 1);
      });
    });

    var S = Store.get();
    var enContexts = (S.contentLearning && S.contentLearning.contexts) || {};
    Object.keys(enContexts).forEach(function (key) {
      if (key.indexOf('K:') !== 0) return;
      var rawId = key.slice(2);
      if (paused('english', { id: rawId })) return;
      var lesson = global.CourseContent && CourseContent.lesson ? CourseContent.lesson(rawId) : null;
      var c = enContexts[key];
      if (!lesson || !c || !(c.completedAt || (c.teaching && c.teaching.selfCheckedAt)) || !c.dueDate) return;
      pushCourse('english', rawId, lesson.title, c.dueDate, (c.round || 1) + 1);
    });

    var order = subjectOrder();
    items.sort(function (a, b) {
      return String(a.dueDate).localeCompare(String(b.dueDate)) ||
        order.indexOf(a.subject) - order.indexOf(b.subject);
    });
    return { todayKey: todayKey, days: dayList, items: items };
  }

  function weakCourses() {
    return (global.SubjectLearning ? SubjectLearning.all() : []).reduce(function (out, api) {
      if (!api || !api.data || !Array.isArray(api.data.lessons)) return out;
      return out.concat(api.data.lessons.filter(function (l) {
        return Subjects.progress(api.subject, l.id) === 'weak';
      }).map(function (l) {
        return { subject: api.subject, id: l.id, title: l.title || l.id };
      }));
    }, []);
  }

  function renderReviewQueuePage() {
    var todayKey = (global.Physics && Physics.dayKey) ? Physics.dayKey() : Engine.today().date;
    var rawDue = dueCourses();
    var due = (global.StudyFlow && typeof StudyFlow.sortDueCourses === 'function')
      ? StudyFlow.sortDueCourses(rawDue)
      : rawDue.slice().sort(function (a, b) {
        if (!!a.started !== !!b.started) return a.started ? -1 : 1;
        return String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999'));
      });
    var upcoming = upcomingDueCourses(7);

    function startCourseReview(d) {
      StudyUI.startReview({
        kind: d.subject === 'english' ? 'english-course' : d.subject === 'physics' ? 'physics' : 'subject',
        subject: d.subject,
        kid: d.id,
        title: d.title,
        round: d.round
      });
    }

    var activeCount = due.filter(function (d) { return !!d.started; }).length;
    var todoCount = due.length - activeCount;

    var heroCard;
    if (due.length) {
      var top = due[0];
      var topMeta = reviewSourceDetails(top);
      var overdueDays = daysBetweenIso(top.dueDate, todayKey);
      var dueText = overdueDays > 0
        ? ('原到期：' + top.dueDate + '（已逾期 ' + overdueDays + ' 天）')
        : (top.dueDate ? ('今日到期 · ' + top.dueDate) : '已到复习日期');

      var heroCta = btn(top.started ? '继续本次复习' : '开始本次复习', function () {
        startCourseReview(top);
      }, true);
      heroCta.classList.add('nav-hero-cta');
      heroCta.setAttribute('data-kbd', 'Enter');

      var heroReviewBtn = btn('回看原课程', function () { U.openCourse(top.subject, top.id); });
      heroReviewBtn.classList.add('nav-hero-secondary');

      var heroReasonExtra = [];
      if (topMeta.fromNames.length) heroReasonExtra.push('含来自「' + topMeta.fromNames.slice(0, 2).join('、') + '」跨课转入错题');
      if (topMeta.methodNames.length) heroReasonExtra.push('本轮待验考法：' + topMeta.methodNames.slice(0, 2).join('、'));
      var heroReasonBase = top.started
        ? '上次已开启本轮复习，进度已保留；继续完成巩固后自动推算下一轮间隔。'
        : '建议先快速过一遍易错推导，再核对练习巩固；回看原课不会新建轮次。';

      heroCard = h('section.today-focus.nav-hero-card.nav-review-hero', { 'data-subject': top.subject }, [
        h('div.nav-hero-top', [
          h('p.nav-hero-eyebrow', { text: '优先复习 · 第 1 / ' + due.length + ' 门到期课程' }),
          h('span.nav-review-due-txt' + (overdueDays > 0 ? '.is-overdue' : ''), { text: dueText })
        ]),
        h('div.nav-hero-meta', [
          subjPill(top.subject),
          h('span.nav-kind-pill', { text: '第 ' + (top.round || 2) + ' 轮复习' }),
          topMeta.verifyLabel ? h('span.nav-kind-pill.is-warn', { text: topMeta.verifyLabel }) : null,
          top.circuitBroken
            ? h('span.nav-kind-pill', { text: '冷却复核 · 核心重启' })
            : (top.consolidate
              ? h('span.nav-kind-pill.is-warn', { text: top.incomingWrongCount > 0 && top.wrongCount === top.incomingWrongCount ? ('跨考点转入 ' + top.incomingWrongCount + ' 题') : (top.wrongCount ? ('巩固 · 上轮错 ' + top.wrongCount + ' 题') : '巩固复习') })
              : null),
          top.started ? h('span.nav-kind-pill.is-warn', { text: '进度已保留' }) : null
        ]),
        h('h2', { text: top.title }),
        h('p.nav-hero-reason', {
          text: heroReasonExtra.length ? (heroReasonExtra.join('；') + '。' + heroReasonBase) : heroReasonBase
        }),
        h('div.nav-hero-bottom', [
          h('div.nav-goal-box', [
            h('span.nav-goal-label', { text: '复习口径' }),
            h('p.nav-goal-text', { text: '全对按 2 / 5 / 12 / 25 / 45 天推进；有错按 +1 / +2 天退避，连续 3 轮未全对自动冷却 5 天后核心重启。' })
          ]),
          h('div.nav-hero-actions', [heroReviewBtn, heroCta])
        ])
      ]);
    } else {
      heroCard = h('section.today-focus.nav-hero-card.nav-review-hero.is-empty', [
        h('div.nav-hero-top', [
          h('p.nav-hero-eyebrow', { text: '防遗忘日程 · 今日已清零' })
        ]),
        h('h2', { text: '当前没有到期的课程复习' }),
        h('p.nav-hero-reason', {
          text: upcoming.items.length
            ? ('未来 7 天内有 ' + upcoming.items.length + ' 门课即将到期，可在右侧查看排期预告。')
            : '学完新课并完成练习后，系统会自动按间隔周期在这里排入回顾日程。'
        }),
        h('div.nav-hero-bottom', [
          h('div.nav-hero-actions', [
            btn('返回今天安排', function () { App.go('today'); }, true),
            btn('去课程库看看', function () { App.go('courses'); })
          ])
        ])
      ]);
    }

    var subjCounts = {};
    subjectOrder().forEach(function (sid) { subjCounts[sid] = 0; });
    due.forEach(function (d) { if (subjCounts[d.subject] != null) subjCounts[d.subject] += 1; });

    var filteredDue = due.filter(function (d) {
      if (reviewUi.mode === 'active' && !d.started) return false;
      if (reviewUi.mode === 'todo' && d.started) return false;
      if (reviewUi.subject && d.subject !== reviewUi.subject) return false;
      return true;
    });

    var queueRows = filteredDue.map(function (d, idx) {
      var diff = daysBetweenIso(d.dueDate, todayKey);
      var meta = reviewSourceDetails(d);
      var subKindLabel = d.circuitBroken
        ? '冷却复核 · 核心重启'
        : (d.consolidate
          ? (d.incomingWrongCount > 0 && d.wrongCount === d.incomingWrongCount
            ? ('巩固复习 · 跨考点转入 ' + d.incomingWrongCount + ' 题')
            : (d.wrongCount ? ('巩固复习 · 上轮错 ' + d.wrongCount + ' 题') : '巩固复习'))
          : '轻量复习');
      var extraParts = [];
      if (meta.verifyLabel) extraParts.push(meta.verifyLabel);
      if (meta.fromNames.length) extraParts.push('来自「' + meta.fromNames.slice(0, 2).join('、') + '」');
      if (meta.methodNames.length) extraParts.push('待验考法：' + meta.methodNames.slice(0, 2).join('、'));
      var baseSub = d.started
        ? ('复习中 · 上次进度已保留' + (d.dueDate ? ' · 原到期 ' + d.dueDate : ''))
        : (subKindLabel + (d.dueDate ? ' · ' + d.dueDate : '') + (diff > 0 ? '（已逾期 ' + diff + ' 天）' : ''));
      var subLine = extraParts.length ? (baseSub + ' · ' + extraParts.join(' · ')) : baseSub;
      var isFirst = !!(due[0] && due[0].subject === d.subject && due[0].id === d.id);
      return h('article.agenda-row' + (isFirst ? '.is-current' : ''), [
        statusIcon(d.started ? 'started' : '', idx + 1),
        subjPill(d.subject),
        h('span.nav-round-tag', { text: '第 ' + (d.round || 2) + ' 轮' }),
        h('div.nav-row-main', [
          h('strong.nav-row-title', { text: d.title }),
          h('p.nav-row-sub', { text: subLine })
        ]),
        h('div.nav-row-actions', [
          h('button.btn.sm.nav-row-btn', {
            type: 'button',
            text: '回看原课',
            onclick: function () { U.openCourse(d.subject, d.id); }
          }),
          h('button.btn.sm.nav-row-btn' + (d.started || isFirst ? '.primary' : ''), {
            type: 'button',
            text: d.started ? '继续本次复习' : '开始本次复习',
            onclick: function () { startCourseReview(d); }
          })
        ])
      ]);
    });

    var queueBody = queueRows.length
      ? queueRows
      : [UI.empty(
        '✓',
        due.length ? '当前筛选条件下没有到期课程' : '暂无到期课程复习',
        due.length ? '可以切换上方状态分段或清空学科筛选。' : '完成新课后会自动按间隔排入复习日程。',
        due.length ? btn('显示全部到期课程', function () {
          reviewUi.mode = 'all';
          reviewUi.subject = '';
          App.rerender();
        }) : null
      )];

    var queueCard = h('section.nav-card.nav-review-queue-card', [
      h('div.nav-tasks-head', [
        h('div', [
          h('h2.nav-card-title', { text: '到期课程复习清单' }),
          h('p.nav-tasks-sub', { text: '与「今天」页同源排序：已开启优先 → 学科卡点与文理交替 → 科内巩固优先且按课号正序' })
        ]),
        buildSegControl([
          { value: 'all', label: '全部 ' + due.length },
          { value: 'active', label: '进行中 ' + activeCount },
          { value: 'todo', label: '待开始 ' + todoCount }
        ], reviewUi.mode, function (v) { reviewUi.mode = v; App.rerender(); })
      ]),
      buildSubjChips(subjCounts, due.length, reviewUi.subject, function (sid) {
        reviewUi.subject = sid;
        App.rerender();
      }),
      h('div#reviewQueueList.nav-scroll-pane', queueBody),
      h('div.nav-review-foot-note', [
        h('span', { text: '间隔推算：全对按 2 / 5 / 12 / 25 / 45 天推进；有错按 +1 / +2 天退避，连续 3 轮未全对冷却 5 天清爽复核。要做试卷补习或查读课标疑，请前往' }),
        h('button.nav-inline-link', {
          type: 'button',
          text: '疑惑与错题 ›',
          onclick: function () { App.go('remediation'); }
        })
      ])
    ]);

    var maxDayCount = upcoming.days.reduce(function (m, d) { return Math.max(m, d.count); }, 1);
    var forecastBars = h('div.nav-forecast-bars', upcoming.days.map(function (day, i) {
      var active = reviewUi.forecastDate === day.date;
      var pct = day.count ? Math.max(18, Math.round(day.count * 100 / maxDayCount)) : 8;
      return h('button.nav-forecast-col' + (active ? '.is-active' : '') + (i === 0 ? '.is-tomorrow' : '') + (!day.count ? '.is-zero' : ''), {
        type: 'button',
        'aria-pressed': active ? 'true' : 'false',
        onclick: function () {
          reviewUi.forecastDate = active ? '' : day.date;
          App.rerender();
        }
      }, [
        h('span.nav-fc-num', { text: String(day.count) }),
        h('span.nav-fc-track', [
          h('i.nav-fc-fill', { style: { height: pct + '%' } })
        ]),
        h('span.nav-fc-lbl', { text: day.label })
      ]);
    }));

    var forecastItems = reviewUi.forecastDate
      ? upcoming.items.filter(function (x) { return x.dueDate === reviewUi.forecastDate; })
      : upcoming.items;

    var forecastListEl = forecastItems.length
      ? h('div.nav-forecast-list.nav-scroll-pane', forecastItems.map(function (it) {
        var rel = it.dueDate === upcoming.days[0].date ? ('明天（' + it.dueDate + '）') : it.dueDate;
        return h('div.nav-forecast-item', {
          onclick: function () { U.openCourse(it.subject, it.id); },
          role: 'button',
          tabindex: '0',
          onkeydown: function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); U.openCourse(it.subject, it.id); } }
        }, [
          subjPill(it.subject),
          h('div.nav-fc-item-body', [
            h('strong.nav-fc-item-title', { text: it.title }),
            h('span.nav-fc-item-sub', { text: rel + ' 到期 · 第 ' + it.round + ' 轮' })
          ])
        ]);
      }))
      : h('p.hint.nav-fc-empty', {
        text: reviewUi.forecastDate ? (reviewUi.forecastDate + ' 当天暂无到期课程') : '未来 7 天内暂无新的课程到期复习。'
      });

    var forecastCard = h('section.nav-card.nav-forecast-card.is-flex-fill', [
      h('div.nav-card-head', [
        h('h3.nav-card-title', { text: '未来 7 天复习预告' }),
        h('span.nav-card-sub.is-info', { text: '共 ' + upcoming.items.length + ' 门即将到期' })
      ]),
      h('p.nav-tasks-sub', {
        style: { marginBottom: '12px' },
        text: '点击柱状日期可筛看当天排期 · 纯只读预告'
      }),
      forecastBars,
      h('div.nav-fc-list-head', [
        h('span', { text: reviewUi.forecastDate ? (reviewUi.forecastDate + ' 排期明细') : '近期排期明细' }),
        reviewUi.forecastDate ? h('button.nav-inline-link', {
          type: 'button',
          text: '查看全部 7 天',
          onclick: function () { reviewUi.forecastDate = ''; App.rerender(); }
        }) : null
      ]),
      forecastListEl
    ]);

    var totalRev = due.length;
    return h('div.library-page.nav-page-review', [
      subpageTopBar('今日到期 · ' + totalRev + ' 项', 'is-info', '课程周期回顾与未来 7 天日程预告'),
      h('div.nav-review-grid', [
        h('div.nav-review-main', [heroCard, queueCard]),
        h('aside.nav-review-side', [forecastCard])
      ])
    ]);
  }

  function renderHubHeader(activeTab, remCount, doubtCount) {
    var hasDoubtsApi = !!(global.StudySupport && StudySupport.allDoubts);
    var totalPending = remCount + doubtCount;
    return [
      subpageTopBar(
        totalPending ? ('待处理 · 共 ' + totalPending + ' 项') : '已全部清零',
        remCount > 0 ? 'is-warn' : 'is-info',
        '错题补习重测与读课原文标疑统一工作台'
      ),
      h('div.nav-hub-tab-bar', [
        h('div.nav-hub-tabs', { role: 'tablist', 'aria-label': '疑惑与错题视图切换' }, [
          h('button.nav-hub-tab' + (activeTab === 'remedy' ? '.is-active' : ''), {
            type: 'button',
            role: 'tab',
            'aria-selected': activeTab === 'remedy' ? 'true' : 'false',
            onclick: function () {
              if (App.current() !== 'remediation') App.go('remediation');
              else App.rerender();
            }
          }, [
            h('span.nav-hub-dot.is-warn', { 'aria-hidden': 'true' }),
            h('span', { text: '错题补习与隔天重测' }),
            h('span.nav-hub-cnt.is-warn', { text: String(remCount) })
          ]),
          hasDoubtsApi ? h('button.nav-hub-tab' + (activeTab === 'doubts' ? '.is-active' : ''), {
            type: 'button',
            role: 'tab',
            'aria-selected': activeTab === 'doubts' ? 'true' : 'false',
            onclick: function () {
              if (App.current() !== 'studyDoubts') App.go('studyDoubts');
              else App.rerender();
            }
          }, [
            h('span.nav-hub-dot.is-accent', { 'aria-hidden': 'true' }),
            h('span', { text: '读课原文疑惑笔记' }),
            h('span.nav-hub-cnt.is-accent', { text: String(doubtCount) })
          ]) : null
        ]),
        h('span.nav-hub-note', {
          text: activeTab === 'remedy'
            ? '补习与自评独立留档，不换算客观掌握分'
            : '保留阅读选中的原文片段与位置，标为已弄懂不影响任何成绩'
        })
      ])
    ];
  }

  function renderRemedyTitle(r) {
    var card = Subjects.card(r.subject, r.knowledge_id);
    if (card && (card.nameCn || card.title)) return card.nameCn || card.title;
    var sq = r.sourceQuestion || {};
    return String(sq.prompt || sq.stem || '这道题的补习').replace(/\s+/g, ' ').trim();
  }

  function remedyCauseLabel(r) {
    var table = Remediation.causes && Remediation.causes[r.subject];
    return (table && table[r.cause]) || r.cause || '暂不确定';
  }

  function renderRemediationTab() {
    var sync = Remediation.syncPapers();
    var list = Remediation.list();
    var stuck = Remediation.stuck();
    var weakList = weakCourses();
    var todayKey = (global.Physics && Physics.dayKey) ? Physics.dayKey() : Engine.today().date;
    var doubtsLen = (global.StudySupport && StudySupport.allDoubts) ? StudySupport.allDoubts().length : 0;

    var pendingAll = list.filter(Remediation.pending);
    var readyRetest = pendingAll.filter(function (r) {
      return r.status === 'retest' && r.dueDate <= todayKey && Remediation.canRetest(r);
    });
    var todoItems = pendingAll.filter(function (r) {
      return r.dueDate <= todayKey && !(r.status === 'retest' && Remediation.canRetest(r));
    });
    var coolingItems = pendingAll.filter(function (r) { return r.dueDate > todayKey; });
    var doneItems = list.filter(function (r) { return !Remediation.pending(r); });
    var remCount = pendingAll.length + weakList.length;

    var openRemedyFn = function (id) {
      if (global.StudyUI && StudyUI.openRemedy) StudyUI.openRemedy(id);
      else {
        var item = Remediation.state()[id];
        if (!item) return;
        Subjects.select(item.subject);
        Store.get().ui.remediationId = id;
        Store.save();
        App.go('remediationStudy');
      }
    };
    var openCompletionFn = function (id) {
      if (global.StudyUI && StudyUI.openRemedyCompletion) StudyUI.openRemedyCompletion(id);
    };

    var sprintSection = readyRetest.length ? h('section.nav-card.nav-sprint-card', [
      h('div.nav-sprint-head', [
        h('div.nav-sprint-title-wrap', [
          h('span.nav-subpage-pill.is-info', { text: '今日可隔天再测' }),
          h('h2.nav-card-title', { text: readyRetest.length + ' 题已过冷却期，做对一道新变式即结项移出' })
        ]),
        h('span.nav-sprint-hint', { text: '建议优先清零 ›' })
      ]),
      h('div.nav-sprint-grid.nav-scroll-pane', readyRetest.map(function (r) {
        var em = remedyExamMethod(r);
        return h('article.agenda-row.nav-sprint-item', { 'data-subject': r.subject }, [
          h('div.nav-sprint-item-top', [
            subjPill(r.subject),
            h('span.nav-kind-pill', { text: remedyCauseLabel(r) }),
            em ? h('span.nav-kind-pill.is-accent', { text: '考法：' + em.name }) : null
          ]),
          h('strong.nav-sprint-item-title', { text: renderRemedyTitle(r) }),
          h('p.nav-sprint-item-sub', {
            text: '来源：' + ((r.source && r.source.title) || '练习错题') + (em ? (' · 失分考法：' + em.name) : '') + ' · 隔天再测已就绪'
          }),
          h('div.nav-sprint-item-foot', [
            r.knowledge_id && Subjects.card(r.subject, r.knowledge_id) ? h('button.btn.sm', {
              type: 'button',
              text: '回对应课',
              onclick: function () { U.openCourse(r.subject, r.knowledge_id); }
            }) : null,
            h('button.btn.sm.nav-sprint-btn', {
              type: 'button',
              text: '立即开始再测 ›',
              onclick: function () { openRemedyFn(r.id); }
            })
          ])
        ]);
      }))
    ]) : null;

    var stuckBanner = stuck.length ? h('div.nav-stuck-banner', [
      h('span.nav-stuck-ico', { text: '!', 'aria-hidden': 'true' }),
      h('div.nav-stuck-body', [
        h('strong', { text: '有 ' + stuck.length + ' 项补习做不了换题复测（暂缺关联知识点或对应课程题库不足）' }),
        p('这些题不会自己结束，也不会再反复排进每天任务。可以进去关联知识点继续，或直接结束这些补习。', 'hint')
      ]),
      h('div.nav-stuck-actions', [
        btn('去关联知识点', function () { openRemedyFn(stuck[0].id); }),
        btn('结束这些补习', function () { if (U.notify(Remediation.parkStuck())) App.rerender(); }, true)
      ])
    ]) : null;

    var subjCounts = {};
    subjectOrder().forEach(function (sid) { subjCounts[sid] = 0; });
    pendingAll.forEach(function (r) { if (subjCounts[r.subject] != null) subjCounts[r.subject] += 1; });
    weakList.forEach(function (w) { if (subjCounts[w.subject] != null) subjCounts[w.subject] += 1; });

    function filterRemRows(rows) {
      return rows.filter(function (r) {
        if (hubUi.remedySubject && r.subject !== hubUi.remedySubject) return false;
        if (hubUi.remedyCause && r.cause !== hubUi.remedyCause) return false;
        return true;
      });
    }

    function renderRemRow(r) {
      var noKid = !r.knowledge_id || !Subjects.card(r.subject, r.knowledge_id);
      var isPending = Remediation.pending(r) || !r.history.length;
      var statusLabel = Remediation.labels[r.status] || r.status;
      var statusTagCls = noKid ? 'is-bad' : (r.status === 'retest' ? 'is-info' : (isPending ? 'is-warn' : 'is-ok'));
      var em = remedyExamMethod(r);
      var tagText = noKid && isPending
        ? '暂缺关联知识'
        : r.status === 'learn'
          ? '待看讲解'
          : r.status === 'practice'
            ? '待做变式'
            : r.status === 'retest'
              ? (r.dueDate > todayKey ? ('冷却至 ' + r.dueDate) : '可隔天再测')
              : '已结项';

      var subTxt = '来源：' + ((r.source && r.source.title) || '练习错题') +
        (em ? (' · 失分考法：' + em.name) : '') +
        ' · 错因：' + remedyCauseLabel(r) +
        (Remediation.pending(r) ? (' · ' + statusLabel + (r.dueDate ? '（' + r.dueDate + '）' : '')) : (' · ' + statusLabel));

      return h('article.agenda-row', [
        subjPill(r.subject),
        h('span.nav-kind-pill.' + statusTagCls, { text: tagText }),
        h('div.nav-row-main', [
          h('strong.nav-row-title', { text: renderRemedyTitle(r) }),
          h('p.nav-row-sub', { text: subTxt })
        ]),
        h('div.nav-row-actions', [
          !noKid ? h('button.btn.sm.nav-row-btn', {
            type: 'button',
            text: '回对应课',
            onclick: function () { U.openCourse(r.subject, r.knowledge_id); }
          }) : null,
          h('button.btn.sm.nav-row-btn' + (isPending ? '.primary' : ''), {
            type: 'button',
            text: isPending ? '去补习' : '查看记录',
            onclick: function () {
              if (isPending) openRemedyFn(r.id);
              else openCompletionFn(r.id);
            }
          })
        ])
      ]);
    }

    function renderWeakRow(w) {
      return h('article.agenda-row', [
        subjPill(w.subject),
        h('span.nav-kind-pill.is-accent', { text: '整课标疑' }),
        h('div.nav-row-main', [
          h('strong.nav-row-title', { text: w.title }),
          h('p.nav-row-sub', { text: name(w.subject) + '日常学习自评「有疑惑」· 若查划词原文请切到上方「读课原文疑惑笔记」' })
        ]),
        h('button.btn.sm.nav-row-btn', {
          type: 'button',
          text: '回看疑惑',
          onclick: function () { U.openCourse(w.subject, w.id); }
        })
      ]);
    }

    var filteredWeak = weakList.filter(function (w) {
      if (hubUi.remedySubject && w.subject !== hubUi.remedySubject) return false;
      if (hubUi.remedyCause) return false;
      return true;
    });

    var queueChildren = [];
    if (hubUi.remedyMode === 'todo') {
      var todoFiltered = filterRemRows(todoItems);
      todoFiltered.forEach(function (r) { queueChildren.push(renderRemRow(r)); });
      if (filteredWeak.length) {
        queueChildren.push(h('div.nav-remedy-subhead', [
          h('span.is-accent', { text: '课程日常学习 · 整课标疑' }),
          h('span', { text: filteredWeak.length + ' 门' })
        ]));
        filteredWeak.forEach(function (w) { queueChildren.push(renderWeakRow(w)); });
      }
      var doneFilteredInTodo = filterRemRows(doneItems);
      if (doneFilteredInTodo.length) {
        queueChildren.push(h('div.nav-remedy-subhead', [
          h('span', { text: '已完成与已结项记录' }),
          h('span', { text: doneFilteredInTodo.length + ' 项' })
        ]));
        doneFilteredInTodo.forEach(function (r) { queueChildren.push(renderRemRow(r)); });
      }
    } else if (hubUi.remedyMode === 'weak') {
      filteredWeak.forEach(function (w) { queueChildren.push(renderWeakRow(w)); });
    } else if (hubUi.remedyMode === 'cooling') {
      filterRemRows(coolingItems).forEach(function (r) { queueChildren.push(renderRemRow(r)); });
    } else {
      filterRemRows(doneItems).forEach(function (r) { queueChildren.push(renderRemRow(r)); });
    }

    if (!queueChildren.length) {
      var hasReadyAbove = hubUi.remedyMode === 'todo' && readyRetest.length > 0 && !hubUi.remedySubject && !hubUi.remedyCause;
      queueChildren.push(UI.empty(
        '✓',
        hasReadyAbove ? '其余补习项均已处理' : '当前筛选下没有补习记录',
        hasReadyAbove ? '今日到期的 ' + readyRetest.length + ' 项隔天再测已在上方冲刺区就绪。' : '试卷错题、检测错题和自评标疑的课程会自动汇入这里。',
        (hubUi.remedySubject || hubUi.remedyCause || hubUi.remedyMode !== 'todo')
          ? btn('重置筛选条件', function () {
            hubUi.remedyMode = 'todo';
            hubUi.remedySubject = '';
            hubUi.remedyCause = '';
            App.rerender();
          })
          : null
      ));
    }

    var activeCauseLabel = hubUi.remedyCause;
    if (hubUi.remedyCause && Remediation.causes) {
      Object.keys(Remediation.causes).some(function (sid) {
        if (Remediation.causes[sid] && Remediation.causes[sid][hubUi.remedyCause]) {
          activeCauseLabel = Remediation.causes[sid][hubUi.remedyCause];
          return true;
        }
        return false;
      });
    }
    var activeCausePill = hubUi.remedyCause ? h('button.nav-chip.is-active', {
      type: 'button',
      text: '错因筛选：' + activeCauseLabel + ' ×',
      onclick: function () { hubUi.remedyCause = ''; App.rerender(); }
    }) : null;

    var leftQueueCard = h('section.nav-card.nav-remedy-queue-card', [
      h('div.nav-tasks-head', [
        h('div', [
          h('h2.nav-card-title', { text: '待补习错题与需巩固课程' }),
          h('p.nav-tasks-sub', { text: '先看原题讲解与错因，再试一道变式；多项时可在列表内滚动' })
        ]),
        buildSegControl([
          { value: 'todo', label: '待补习 ' + (todoItems.length + weakList.length) },
          { value: 'weak', label: '课程标疑 ' + weakList.length },
          { value: 'cooling', label: '冷却中 ' + coolingItems.length },
          { value: 'done', label: '已结项 ' + doneItems.length }
        ], hubUi.remedyMode, function (v) { hubUi.remedyMode = v; App.rerender(); })
      ]),
      buildSubjChips(subjCounts, pendingAll.length + weakList.length, hubUi.remedySubject, function (sid) {
        hubUi.remedySubject = sid;
        App.rerender();
      }),
      activeCausePill ? h('div.nav-active-cause-bar', [activeCausePill]) : null,
      h('div#remedyQueueList.nav-scroll-pane', queueChildren)
    ]);

    var causeGroups = {};
    pendingAll.forEach(function (r) {
      var k = r.cause || 'unsure';
      if (!causeGroups[k]) causeGroups[k] = { key: k, label: remedyCauseLabel(r), count: 0 };
      causeGroups[k].count += 1;
    });
    var causeList = Object.keys(causeGroups).map(function (k) { return causeGroups[k]; })
      .sort(function (a, b) { return b.count - a.count; });
    var maxCause = causeList.reduce(function (m, c) { return Math.max(m, c.count); }, 1);

    var causeCard = h('section.nav-card.nav-cause-card', [
      h('div.nav-card-head', [
        h('h3.nav-card-title', { text: '错因归纳（点击可筛选）' }),
        hubUi.remedyCause ? h('button.nav-inline-link', {
          type: 'button',
          text: '清除筛选',
          onclick: function () { hubUi.remedyCause = ''; App.rerender(); }
        }) : null
      ]),
      h('p.nav-tasks-sub', { style: { marginBottom: '12px' }, text: '只统计当前未结项错题；错因标签可随时跳过' }),
      causeList.length
        ? h('div.nav-cause-bars', causeList.slice(0, 5).map(function (cg) {
          var act = hubUi.remedyCause === cg.key;
          var pct = Math.max(12, Math.round(cg.count * 100 / maxCause));
          return h('button.nav-cause-row' + (act ? '.is-active' : ''), {
            type: 'button',
            'aria-pressed': act ? 'true' : 'false',
            onclick: function () {
              hubUi.remedyCause = act ? '' : cg.key;
              App.rerender();
            }
          }, [
            h('div.nav-cause-row-top', [
              h('span', { text: cg.label }),
              h('strong', { text: cg.count + ' 项' })
            ]),
            progressBar(pct, 'sm', false)
          ]);
        }))
        : h('p.hint', { text: '当前没有未结项错题，做卷或检测后自动归纳错因。' })
    ]);

    var loopCard = h('section.nav-card.nav-loop-card', [
      h('h3.nav-card-title', { style: { marginBottom: '12px' }, text: '补习闭环与总错题档案' }),
      h('div.nav-loop-steps', [
        h('div.nav-loop-step', [h('span.nav-loop-num.is-warn', { text: '1' }), h('span', { text: '对照原题讲解，找到卡点所在' })]),
        h('div.nav-loop-step', [h('span.nav-loop-num.is-accent', { text: '2' }), h('span', { text: '试做一道新变式（或先标看懂）' })]),
        h('div.nav-loop-step', [h('span.nav-loop-num.is-info', { text: '3' }), h('span', { text: '隔天换题再测做对，自动结项' })])
      ]),
      h('button.nav-card-foot-link', {
        type: 'button',
        text: '打开统一错题本（查看全部历史错题） ›',
        onclick: function () { App.go('wrong'); }
      })
    ]);

    return h('div.library-page.nav-page-hub', [
      renderHubHeader('remedy', remCount, doubtsLen),
      !sync.ok ? h('p.storage-alert', { role: 'alert', text: sync.reason }) : null,
      sprintSection,
      stuckBanner,
      h('div.nav-remedy-grid', [
        leftQueueCard,
        h('aside.nav-remedy-side', [causeCard, loopCard])
      ])
    ]);
  }

  function doubtSearchText(row) {
    var content = StudySupport.doubtContent(row.doubt);
    return [row.course.title, content.note, content.clarify, content.quote, row.doubt.context].join('\n').toLowerCase();
  }
  function renderDoubtsWall(allRows, wallCache) {
    var q = String(hubUi.doubtQ || '').trim().toLowerCase();
    var targetResolved = hubUi.doubtStatus === 'resolved';
    var filtered = [];
    for (var ri = 0; ri < allRows.length; ri++) {
      var row = allRows[ri];
      var isRes = !!row.doubt.resolvedAt;
      if (isRes !== targetResolved) continue;
      if (hubUi.doubtSubject && row.course.subject !== hubUi.doubtSubject) continue;
      if (q) {
        var hay = wallCache && wallCache.hayList
          ? wallCache.hayList[ri]
          : doubtSearchText(row);
        if (hay.indexOf(q) < 0) continue;
      }
      filtered.push({ row: row, idx: ri });
    }

    if (!filtered.length) {
      var hasAny = allRows.length > 0;
      return UI.empty(
        '?',
        hasAny ? '当前筛选下没有原文疑惑' : '还没有标记过读课疑惑',
        hasAny
          ? '可以切换上方「待弄懂 / 已弄懂」或清空搜索词。'
          : '读课时选中不明白的原文或公式，点击“记入疑惑笔记”，就能收进这里随时回看或问 AI。',
        (hubUi.doubtQ || hubUi.doubtSubject) ? btn('清空筛选', function () {
          hubUi.doubtQ = '';
          hubUi.doubtSubject = '';
          App.rerender();
        }) : null
      );
    }

    function buildDoubtCard(row) {
      var course = row.course;
      var doubt = row.doubt;
      var cid = String((course && course.id) || '');
      var stageLabel = cid.indexOf('M:') === 0
        ? '篇目阅读'
        : doubt.stage === 'examples'
          ? ('例题 ' + ((Number(doubt.example) || 0) + 1))
          : '概念讲解';
      var metaParts = ['来自「' + stageLabel + '」', '第 ' + (doubt.round || 1) + ' 轮'];
      var dtStr = formatShortDate(doubt.createdAt);
      if (dtStr) metaParts.push(dtStr + ' 标疑');
      if (doubt.resolvedAt) metaParts.push('已于 ' + formatShortDate(doubt.resolvedAt) + ' 弄懂');

      var resolveBtn = h('button.btn.sm' + (doubt.resolvedAt ? '' : '.nav-doubt-done-btn'), {
        type: 'button',
        text: doubt.resolvedAt ? '恢复为仍有疑惑' : '✓ 已弄懂',
        onclick: function () {
          if (!global.StudySupport || !StudySupport.resolveDoubt) return;
          resolveBtn.disabled = true;
          var res = StudySupport.resolveDoubt(course, doubt.id, !doubt.resolvedAt);
          if (!res || !res.ok) {
            resolveBtn.disabled = false;
            UI.toast((res && res.reason) || '疑惑状态未保存');
            return;
          }
          Store.flush().then(function (saved) {
            if (!saved || !saved.ok || saved.pending) throw new Error((saved && saved.error) || '保存尚未完成');
            UI.toast(doubt.resolvedAt ? '已恢复到待弄懂列表' : '已标记为已弄懂');
            if (resolveBtn.isConnected !== false && global.App && typeof App.current === 'function' && App.current() === 'studyDoubts') {
              App.rerender();
            }
          }).catch(function (err) {
            if (resolveBtn.isConnected !== false) resolveBtn.disabled = false;
            UI.toast('疑惑状态暂未保存：' + (err && err.message ? err.message : String(err || '未知错误')));
          });
        }
      });

      var hasChatMd = !!(global.ChatMarkdown && typeof ChatMarkdown.render === 'function');
      var content = StudySupport.doubtContent(doubt);
      var quoteInner = hasChatMd && content.quote ? ChatMarkdown.render(content.quote) : h('span', { text: content.quote });
      var mdRendered = !!(hasChatMd && !(quoteInner && quoteInner.classList && quoteInner.classList.contains('study-chat-text') && !quoteInner.classList.contains('study-chat-markdown')));
      var quoteAttrs = mdRendered ? { 'data-chat-md': '1' } : null;

      return h('article.nav-doubt-card', { 'data-subject': course.subject }, [
        h('div.nav-doubt-head', [
          subjPill(course.subject),
          h('strong.nav-doubt-course', { text: course.title }),
          h('button.nav-inline-link', {
            type: 'button',
            text: '打开本课 ›',
            onclick: function () {
              if (course && course.isGenericPage) {
                if (global.StudyExperience && typeof StudyExperience.goDoubt === 'function') {
                  StudyExperience.goDoubt(course, doubt, false);
                  return;
                }
                if (course.pageKind && global.App && typeof App.go === 'function') {
                  App.go(course.pageKind);
                }
                return;
              }
              if (course && course.subject === 'extracurricular') {
                if (global.StudyExperience && typeof StudyExperience.goDoubt === 'function') {
                  StudyExperience.goDoubt(course, doubt, false);
                  return;
                }
                if (global.Pages && Pages.extracurricular && typeof Pages.extracurricular.openLesson === 'function') {
                  Pages.extracurricular.openLesson(course.id);
                } else if (global.App && typeof App.go === 'function') {
                  App.go('extracurricular');
                }
                return;
              }
              var openId = (course && course.subject === 'english' && /^(?:K:|M:)/.test(cid)) ? cid.slice(2) : cid;
              U.openCourse(course.subject, openId, cid.indexOf('M:') === 0 ? 'materials' : 'lessons');
            }
          })
        ]),
        h('p.nav-doubt-meta', { text: metaParts.join(' · ') }),
        content.clarify ? h('p.study-doubt-clarify', { text: content.clarify }) : null,
        content.note ? h('p.study-doubt-note', { text: content.note }) : null,
        content.quote ? h('blockquote.nav-doubt-quote', quoteAttrs, [quoteInner]) : null,
        h('div.nav-doubt-actions', [
          doubt.capture && doubt.capture.url && global.DoubtAnnotator ? h('button.btn.sm', {
            type: 'button', text: '查看截图',
            onclick: function () { DoubtAnnotator.openImageLightbox(doubt.capture.url, content.note || ''); }
          }) : null,
          h('button.btn.sm', {
            type: 'button',
            text: '回到原文',
            onclick: function () {
              if (global.StudyExperience && StudyExperience.goDoubt) StudyExperience.goDoubt(course, doubt, false);
            }
          }),
          h('button.btn.sm.primary', {
            type: 'button',
            text: '带着疑惑问 AI',
            onclick: function () {
              if (global.StudyExperience && StudyExperience.goDoubt) StudyExperience.goDoubt(course, doubt, true);
            }
          }),
          resolveBtn
        ])
      ]);
    }

    return h('div.nav-doubts-wall.nav-scroll-pane', filtered.map(function (entry) {
      if (wallCache && wallCache.cards) {
        if (!wallCache.cards[entry.idx]) {
          wallCache.cards[entry.idx] = buildDoubtCard(entry.row);
        }
        return wallCache.cards[entry.idx];
      }
      return buildDoubtCard(entry.row);
    }));
  }

  function renderStudyDoubtsTab() {
    var allRows = (global.StudySupport && StudySupport.allDoubts) ? StudySupport.allDoubts(true) : [];
    allRows.sort(function (a, b) {
      return String((b.doubt && b.doubt.createdAt) || '').localeCompare(String((a.doubt && a.doubt.createdAt) || ''));
    });
    var openRows = allRows.filter(function (x) { return x.doubt && !x.doubt.resolvedAt; });
    var resolvedRows = allRows.filter(function (x) { return x.doubt && !!x.doubt.resolvedAt; });
    var remCount = Remediation.list().filter(Remediation.pending).length + weakCourses().length;
    var wallCache = {
      hayList: allRows.map(doubtSearchText),
      cards: {}
    };

    var wallContainer = h('div#doubtsWallContainer');
    function refreshWall() {
      UI.clear(wallContainer);
      wallContainer.appendChild(renderDoubtsWall(allRows, wallCache));
      if (global.LearningUI && typeof LearningUI.math === 'function' && wallContainer.querySelectorAll) {
        var quotes = wallContainer.querySelectorAll('.nav-doubt-quote');
        for (var qi = 0; qi < quotes.length; qi++) {
          var qEl = quotes[qi];
          if (qEl.getAttribute && (qEl.getAttribute('data-chat-md') === '1' || qEl.getAttribute('data-math-done') === '1')) {
            continue;
          }
          LearningUI.math(qEl);
          if (qEl.setAttribute) qEl.setAttribute('data-math-done', '1');
        }
      }
    }
    refreshWall();

    var searchClearBtn = h('button.nav-search-clear', {
      type: 'button',
      'aria-label': '清除疑惑搜索词',
      text: '×',
      onclick: function () {
        hubUi.doubtQ = '';
        searchInput.value = '';
        searchClearBtn.hidden = true;
        refreshWall();
        searchInput.focus();
      }
    });
    searchClearBtn.hidden = !String(hubUi.doubtQ || '').trim();

    var searchInput = h('input', {
      type: 'search',
      'aria-label': '搜索批注与原文',
      placeholder: '搜索批注、原文、公式或课程标题…',
      value: hubUi.doubtQ || ''
    });
    searchInput.addEventListener('input', function () {
      hubUi.doubtQ = this.value;
      searchClearBtn.hidden = !String(hubUi.doubtQ || '').trim();
      refreshWall();
    });

    var activePool = hubUi.doubtStatus === 'resolved' ? resolvedRows : openRows;
    var subjCounts = {};
    subjectOrder().forEach(function (sid) { subjCounts[sid] = 0; });
    activePool.forEach(function (row) {
      if (subjCounts[row.course.subject] != null) subjCounts[row.course.subject] += 1;
    });

    var toolbar = h('section.nav-card.nav-doubts-toolbar', [
      h('div.nav-doubts-toolbar-top', [
        h('div.nav-search-box', [
          h('span.nav-search-ico', { text: '⌕', 'aria-hidden': 'true' }),
          searchInput,
          searchClearBtn
        ]),
        buildSegControl([
          { value: 'open', label: '待弄懂 (' + openRows.length + ')' },
          { value: 'resolved', label: '已弄懂 (' + resolvedRows.length + ')' }
        ], hubUi.doubtStatus, function (v) { hubUi.doubtStatus = v; App.rerender(); }, 'nav-status-seg')
      ]),
      buildSubjChips(subjCounts, activePool.length, hubUi.doubtSubject, function (sid) {
        hubUi.doubtSubject = sid;
        App.rerender();
      })
    ]);

    return h('div.library-page.nav-page-hub', [
      renderHubHeader('doubts', remCount, openRows.length),
      toolbar,
      wallContainer
    ]);
  }

  Pages.reviewQueue = {
    title: '待复习',
    sub: '专注已学课程的间隔回顾与未来 7 天日程预报。',
    render: renderReviewQueuePage
  };

  Pages.remediation = {
    title: '疑惑与错题',
    sub: '统一清零做错的题、薄弱课程，以及读课时标记的原文疑问。',
    render: renderRemediationTab
  };

  Pages.studyDoubts = {
    title: '疑惑与错题',
    sub: '统一清零做错的题、薄弱课程，以及读课时标记的原文疑问。',
    render: renderStudyDoubtsTab
  };

})(window);
