/* ==========================================================================
   pages-plan.js — Master Plan / Calendar / Knowledge Map / Change Log
   （Settings 已拆出至 js/ui/pages-settings.js）
   ========================================================================== */
(function (global) {
  'use strict';
  var Pages = global.Pages = global.Pages || {};
  var h = UI.h;

  /* ======================================================================
     Master Plan（§6/§7/§8/§42）
     ====================================================================== */
  Pages.masterplan = {
    title: '历史 Master Plan',
    sub: function () { return '历史参考 · ' + Store.get().meta.planVersion + ' · 原 Phase → Module → Unit → Day'; },
    render: function () {
      var S = Store.get();
      var pv = Engine.planVersion();
      var audit = Engine.planAudit();
      var wrap = h('div.grid');

      /* --- 头部 --- */
      wrap.appendChild(UI.card('历史 Master Plan ' + pv.version, '原计划建立于 ' + COURSE.system.masterPlanBuiltAt + ' · Level 4 重大调整 ' + pv.l4Count + ' 次',
        h('div', [
          h('div.grid.g3', [
            UI.kpi('试卷', COURSE.system.paper, COURSE.system.province),
            UI.kpi('总分 / 时长', COURSE.system.totalScore + ' 分', COURSE.system.durationMin + ' 分钟'),
            UI.kpi('周期', 'Day 001 → ' + COURSE.totalDays, COURSE.system.dayOne + ' ~ ' + COURSE.system.examDate)
          ]),
          h('div', { style: { marginTop: '12px', fontSize: '13px', color: 'var(--text-2)' } },
            '这里保留原阶段、单元与固定日程，供回看和核对历史。当前学习从上方推荐课程继续；原计划中的词汇轮次、听力和固定时长不代表今天的必做要求。' +
            '已完成的课程、原作答与变更记录继续保留。')
        ])));

      /* --- 考试结构（含来源） --- */
      var rows = COURSE.examStructure.map(function (e) {
        return [e.part, e.section, e.items, e.perItem, h('b', { text: e.score }),
                UI.moduleName(e.module), h('span.hint', { text: e.evidence })];
      });
      rows.push([h('b', { text: '合计' }), '', '', '', h('b', { text: '150' }), '', '']);
      wrap.appendChild(UI.card('考试结构（可核验）', '来源与年份见 Settings › 数据来源登记',
        UI.table(['部分', '小节', '题量', '每题分', '分值', '模块', '依据'], rows)));

      /* --- 阶段时间线 --- */
      var pp = Engine.phaseProgress();
      wrap.appendChild(UI.card('阶段（Phase）', '根据真实水平设计，非机械固定阶段',
        h('div.tl', pp.map(function (p) {
          var cls = p.status === 'done' ? 'done' : (p.status === 'current' ? 'current' : '');
          return h('div.tl-item.' + (cls || 'x'), [
            h('div.tl-head', [
              h('span.tl-title', { text: 'Phase ' + p.id + ' · ' + p.nameCn }),
              UI.badge(p.nameEn, ''),
              UI.badge(p.status === 'done' ? '已完成' : (p.status === 'current' ? '进行中' : '未开始'),
                       p.status === 'done' ? 'ok' : (p.status === 'current' ? 'accent' : '')),
              h('span.tl-meta', { text: p.weeks + ' · ' + p.days })
            ]),
            h('div.tl-desc', [h('b', { text: '目标：' }), p.goal]),
            h('div', { style: { maxWidth: '520px', margin: '6px 0' } }, UI.barRow(p.pct)),
            h('div.tl-desc', [
              h('div', [h('b', { text: '检测：' }), p.assessment]),
              h('div', [h('b', { text: '通过标准：' }), p.passing]),
              h('div', [h('b', { text: '补救机制：' }), p.remediation])
            ])
          ]);
        }))));

      /* --- Unit 表 --- */
      var byPhase = {};
      COURSE.units.forEach(function (u) { (byPhase[u.phase] = byPhase[u.phase] || []).push(u); });
      var unitBody = h('div');
      COURSE.phases.forEach(function (p) {
        var us = byPhase[p.id] || [];
        if (!us.length) return;
        unitBody.appendChild(h('details.tree-mod', {}, [
          h('summary', [h('span', { text: 'Phase ' + p.id + ' · ' + p.nameCn }), UI.badge(us.length + ' 个 Unit', '')]),
          h('div.tree-body', [
            UI.table(['Unit ID', '名称', '模块', '天数', '难度', '前置', '学习目标', '检测'],
              us.map(function (u) {
                return [h('b', { text: u.id }), u.nameCn, UI.moduleName(u.module), u.days + ' 天',
                        UI.badge(u.difficulty, u.difficulty === 'Advanced' ? 'warn' : (u.difficulty === 'Basic' ? '' : 'info')),
                        u.prereq.length ? u.prereq.join(', ') : '—',
                        h('span', { style: { fontSize: '12.5px' }, text: u.objective }),
                        e2s(u.assessment)];
              }))
          ])
        ]));
      });
      function e2s(a) { return a.type + '（' + a.criteria + '）'; }
      wrap.appendChild(UI.card('课程单元（Unit）与依赖关系', 'Unit ID / 前置 / 目标 / 难度 / 预计时间 / 检测', unitBody));

      /* --- 计划合理性检查 --- */
      wrap.appendChild(UI.card('计划合理性检查（STEP 7–9）', '每次打开自动校验',
        h('div', [
          h('div.grid.g4', [
            UI.kpi('时间合理性', audit.minutesOk ? '通过' : '异常', '教学日 = 300 分钟', audit.minutesOk ? 'ok' : 'bad'),
            UI.kpi('知识覆盖率', audit.coverageOk ? '通过' : '异常', audit.units + ' 个 Unit 全部映射', audit.coverageOk ? 'ok' : 'bad'),
            UI.kpi('前置依赖', audit.prereqOk ? '通过' : '异常', '无循环 / 无缺失', audit.prereqOk ? 'ok' : 'bad'),
            UI.kpi('计划总天数', audit.days + ' 天', '无缺漏，Day ' + audit.days + ' = 高考')
          ]),
          audit.notes.length ? h('div', { style: { marginTop: '10px' } },
            audit.notes.map(function (n) { return h('div.hint', { text: '· ' + n }); }))
            : h('div.hint', { style: { marginTop: '10px' }, text: '全部校验项通过：时间合理、知识覆盖完整、前置依赖成立、无重复无遗漏。' })
        ])));

      /* --- 词汇轮次 --- */
      wrap.appendChild(UI.card('词汇轮次（贯穿全程）', null,
        UI.table(['轮次', '周次', '安排'], COURSE.vocabRounds.map(function (v) {
          return ['第 ' + v.round + ' 轮', v.weeks, v.desc];
        }))));

      return wrap;
    }
  };

  /* ======================================================================
     Calendar（§26）
     ====================================================================== */
  Pages.calendar = {
    title: 'Calendar',
    sub: function () { return 'Day 001 → ' + COURSE.totalDays + ' · 点任意一天查看完整任务'; },
    render: function () {
      var t = Engine.todayNum();
      var wrap = h('div.grid');
      var filter = global.__calFilter || 'all';

      var legend = h('div.inline', { style: { marginBottom: '10px', fontSize: '12px', color: 'var(--text-2)' } }, [
        UI.badge('已完成', 'ok'), UI.badge('部分', 'warn'), UI.badge('未完成', 'bad'),
        UI.badge('阶段测试', 'warn'), UI.badge('高考', 'accent'),
        h('span', { style: { flex: '1' } }),
        UI.select([
          { value: 'all', label: '全部' }, { value: 'test', label: '只看测试日' },
          { value: 'miss', label: '只看未完成' }, { value: 'wrong', label: '只看有错题的日' }
        ], filter, { style: { width: '150px' }, onchange: function () { global.__calFilter = this.value; global.App.rerender(); } })
      ]);
      wrap.appendChild(UI.card('全部日程', null, legend));

      var grid = h('div.card');
      var head = h('div.cal-grid');
      ['周一', '周二', '周三', '周四', '周五', '周六', '周日'].forEach(function (w) {
        head.appendChild(h('div.cal-head', { text: w }));
      });
      grid.appendChild(head);

      var wrongDays = {};
      Store.get().wrongQuestions.forEach(function (w) { if (w.day) wrongDays[w.day] = 1; });

      var weeks = {};
      Engine.allDays().forEach(function (d) { (weeks[d.week] = weeks[d.week] || []).push(d); });
      Object.keys(weeks).map(Number).sort(function (a, b) { return a - b; }).forEach(function (wk) {
        var row = h('div.cal-grid', { style: { marginBottom: '2px' } });
        var days = weeks[wk];
        // 对齐到周一
        var first = days[0];
        var dow = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'].indexOf(first.weekday);
        for (var i = 0; i < dow; i++) row.appendChild(h('div.cal-cell.empty'));
        days.forEach(function (d) {
          var kind = Engine.dayKind(d.day);
          if (filter === 'test' && !d.isStageTest) { row.appendChild(h('div.cal-cell.empty')); return; }
          if (filter === 'miss' && kind !== 'miss') { row.appendChild(h('div.cal-cell.empty')); return; }
          if (filter === 'wrong' && !wrongDays[d.day]) { row.appendChild(h('div.cal-cell.empty')); return; }
          var cls = 'cal-cell';
          if (d.day === t) cls += ' today';
          else if (kind === 'done') cls += ' done';
          else if (kind === 'part') cls += ' part';
          else if (kind === 'miss') cls += ' miss';
          if (d.isStageTest) cls += ' test';
          var cell = h('div.' + cls.replace(/ /g, '.'), {
            onclick: function () { openDay(d.day); },
            title: d.date + ' ' + d.weekday + ' · ' + d.unitName
          }, [
            h('div.c-day', [h('span.c-date', { text: Engine.fmtDate(d.date) }), h('span', { text: 'D' + d.day })]),
            h('div.c-unit', { text: d.isExam ? '高考' : (d.isStageTest ? '阶段测试' : d.unitName) }),
            h('div.c-dot', { text: d.isExam ? '★' : (d.isReviewDay ? '↻' : (kind === 'done' ? '✓' : '')) })
          ]);
          row.appendChild(cell);
        });
        grid.appendChild(row);
      });
      wrap.appendChild(grid);
      return wrap;
    }
  };

  function openDay(n) {
    var d = Engine.day(n);
    var st = Engine.dayStats(n);
    var log = Store.get().dayLogs[String(n)] || {};
    var body = h('div', [
      h('div.inline', { style: { marginBottom: '10px' } }, [
        UI.badge('Day ' + String(d.day).padStart(3, '0'), 'accent'),
        UI.badge(d.date + ' ' + d.weekday, ''),
        UI.badge('Phase ' + d.phase + ' ' + d.phaseName, ''),
        UI.badge('W' + d.week, ''),
        d.isStageTest ? UI.badge('阶段测试', 'warn') : null,
        d.isExam ? UI.badge('高考', 'accent') : null
      ]),
      h('div', { style: { fontSize: '13.5px', marginBottom: '6px' } }, [h('b', { text: d.unitId + '　' + d.unitName })]),
      h('div', { style: { fontSize: '13px', color: 'var(--text-2)', marginBottom: '8px' } }, d.objective),
      h('div', { style: { marginBottom: '10px' } }, UI.barRow(st.pct, st.pct >= 80 ? 'ok' : (st.pct >= 50 ? 'warn' : 'bad'),
        st.done + '/' + st.total)),
      d.assessment && d.assessment.type ? h('div.hint', { text: '检测：' + d.assessment.type + '　' + d.assessment.criteria }) : null,
      log.minutes != null ? h('div.hint', { text: '当天记录：' + log.minutes + ' 分钟' + (log.accuracy != null ? ' · 正确率 ' + log.accuracy + '%' : '') + (log.note ? ' · ' + log.note : '') }) : null,
      h('div', { style: { marginTop: '12px' } }, Pages._shared.taskList(d, n))
    ]);
    UI.modal('Day ' + String(d.day).padStart(3, '0') + ' · ' + d.date + ' ' + d.weekday, body);
  }
  Pages.calendar.openDay = openDay;

  /* ======================================================================
     Knowledge Map（§5/§33）
     ====================================================================== */
  Pages.knowledgemap = {
    title: 'Knowledge Map',
    sub: function () { return 'Module → Category → Topic → Skill → Sub-skill'; },
    render: function () {
      var S = Store.get();
      var counts = Engine.knowledgeCounts();
      var wrap = h('div.grid');

      wrap.appendChild(UI.card('知识地图总览', '每个知识点带掌握状态，状态根据数据自动变化',
        h('div.grid.g4', COURSE.masteryStates.map(function (m) {
          var n = counts[m.id] || 0;
          return UI.kpi(m.nameCn, n + '', m.id, m.id === 'MASTERED' ? 'ok' : (m.id === 'WEAK' || m.id === 'REINFORCEMENT' ? 'bad' : ''));
        }))));

      var stateOpts = COURSE.masteryStates.map(function (m) { return { value: m.id, label: m.nameCn }; });

      COURSE.modules.forEach(function (mod) {
        var node = COURSE.knowledgeMap[mod.id];
        if (!node) return;
        var body = h('div');
        node.categories.forEach(function (cat) {
          var catBox = h('div.tree-cat', [h('div.tc-name', { text: cat.id + '　' + cat.nameCn })]);
          cat.topics.forEach(function (tp) {
            var tpBox = h('div.tree-topic', [h('div.tt-name', { text: tp.id + '　' + tp.nameCn })]);
            tp.skills.forEach(function (sk) {
              var ks = Engine.getKnowledgeState(sk.id);
              var sel = UI.select(stateOpts, ks.state, {
                style: { width: '104px', padding: '2px 4px', fontSize: '11.5px' },
                onchange: function () {
                  Engine.setKnowledgeState(sk.id, this.value, '手动设置 · ' + Engine.today().date, mod.id, '');
                  Store.save(); UI.toast('已更新 ' + sk.id);
                }
              });
              var row = h('div.tree-skill', [
                h('span.pill', { text: sk.id }),
                h('span', { text: sk.nameCn }),
                sel,
                h('span.st-' + ks.state, { style: { fontSize: '11px' }, text: ks.state })
              ]);
              var cards = Engine.kbBySkill(sk.id);
              if (cards.length) {
                row.appendChild(h('span.pill', {
                  style: { cursor: 'pointer', borderColor: 'var(--accent)', color: 'var(--accent)' },
                  text: '▣ ' + cards.length + ' 张知识卡片',
                  onclick: function () { global.__kbFilter.q = ''; global.__kbFilter.module = mod.id; global.App.go('kb'); }
                }));
              } else {
                row.appendChild(h('span.pill', { text: '尚无卡片' }));
              }
              tpBox.appendChild(row);
              if (sk.subskills && sk.subskills.length) {
                tpBox.appendChild(h('div.tree-sub', { text: '· ' + sk.subskills.join('　·　') }));
              }
            });
            catBox.appendChild(tpBox);
          });
          body.appendChild(catBox);
        });
        wrap.appendChild(h('details.tree-mod', {}, [
          h('summary', [
            h('span', { style: { color: mod.color }, text: '●' }),
            h('span', { text: mod.id + '　' + mod.nameCn }),
            h('span.hint', { text: mod.name }),
            UI.badge('权重 ' + Math.round(node.weight * 100) + '%', '')
          ]),
          h('div.tree-body', body)
        ]));
      });

      wrap.appendChild(UI.card('状态说明（§33）', null,
        UI.table(['状态', '含义', '触发依据'], [
          ['NOT_STARTED', '未开始', '尚未进入该知识点'],
          ['LEARNING', '学习中', '当天 Unit 涉及'],
          ['WEAK', '薄弱', '练习正确率偏低 / 复习评分 ≤2'],
          ['UNSTABLE', '不稳定', '时对时错 / 复习评分 =3'],
          ['MASTERED', '掌握', '连续多轮做对，复习间隔已延长'],
          ['REVIEW', '等待复习', '已掌握但进入间隔复习'],
          ['REINFORCEMENT', '强化训练', '连续错误 ≥2 次 → 进入强化']
        ])));
      return wrap;
    }
  };

  /* ======================================================================
     Change Log（§21/§22）
     ====================================================================== */
  Pages.changelog = {
    title: 'Change Log',
    sub: function () { return '每次调整都记录：时间 / 原因 / 证据 / 内容 / 影响 / 版本'; },
    render: function () {
      var S = Store.get();
      var levels = Engine.changeLevels();
      var wrap = h('div.grid');

      wrap.appendChild(UI.card('调整分级（§21）', 'AI 不能擅自改变课程体系',
        UI.table(['Level', '范围', '要求'], Object.keys(levels).map(function (k) {
          return [UI.badge('Level ' + k, k === '4' ? 'bad' : (k === '3' ? 'warn' : '')),
                  levels[k], k === '4' ? '必须明确告诉我为什么必须调整' : '记录原因'];
        }))));

      /* 新增 */
      var f = { level: 2, title: '', oldPlan: '', newPlan: '', reason: '', evidence: '', impact: '' };
      var sel = UI.select([1, 2, 3, 4].map(function (n) { return { value: n, label: 'Level ' + n + '　' + levels[n] }; }), 2);
      var inputs = {};
      ['title', 'oldPlan', 'newPlan', 'reason', 'evidence', 'impact'].forEach(function (k) {
        inputs[k] = h('textarea', { placeholder: {
          title: '一句话标题', oldPlan: '原计划（如：Day 31 阅读训练）',
          newPlan: '调整后（如：Day 31 阅读训练 + 15 分钟非谓语专项）',
          reason: '调整原因（如：最近三次语法测试非谓语正确率均低于 70%）',
          evidence: '证据（数据 / 测试 / 正确率）', impact: '对后续进度的影响'
        }[k] });
      });
      wrap.appendChild(UI.card('新增变更记录', null, h('div', [
        UI.field('级别', sel),
        UI.field('标题', inputs.title),
        h('div.grid.g2', [UI.field('原计划', inputs.oldPlan), UI.field('调整后', inputs.newPlan)]),
        UI.field('原因', inputs.reason),
        UI.field('证据', inputs.evidence),
        UI.field('影响', inputs.impact),
        h('div.btn-row', [
          h('button.btn.primary', { text: '保存变更记录', onclick: function () {
            if (!inputs.reason.value.trim()) { UI.toast('请填写调整原因'); return; }
            var lv = +sel.value;
            Engine.addChange({
              level: lv, title: inputs.title.value.trim(), oldPlan: inputs.oldPlan.value.trim(),
              newPlan: inputs.newPlan.value.trim(), reason: inputs.reason.value.trim(),
              evidence: inputs.evidence.value.trim(), impact: inputs.impact.value.trim()
            });
            Object.keys(inputs).forEach(function (k) { inputs[k].value = ''; });
            UI.toast(lv === 4 ? '已记录 Level 4 变更，Master Plan 版本已提升' : '已记录变更');
            global.App.rerender();
          } }),
          h('button.btn', { text: '当前版本：' + S.meta.planVersion, disabled: true })
        ])
      ])));

      /* 列表 */
      var logs = S.changeLogs.slice().reverse();
      wrap.appendChild(UI.card('变更历史', logs.length + ' 条',
        logs.length ? h('div.tl', logs.map(function (c) {
          return h('div.tl-item.' + (c.level === 4 ? 'current' : 'x'), [
            h('div.tl-head', [
              h('span.tl-title', { text: c.id + '　' + (c.title || '未命名变更') }),
              UI.badge('Level ' + c.level, c.level === 4 ? 'bad' : (c.level === 3 ? 'warn' : '')),
              UI.badge(c.planVersion, 'accent'),
              h('span.tl-meta', { text: c.date })
            ]),
            h('div.tl-desc', [
              c.oldPlan ? h('div', [h('b', { text: '原计划：' }), c.oldPlan]) : null,
              c.newPlan ? h('div', [h('b', { text: '调整后：' }), c.newPlan]) : null,
              h('div', [h('b', { text: '原因：' }), c.reason || '—']),
              c.evidence ? h('div', [h('b', { text: '证据：' }), c.evidence]) : null,
              c.impact ? h('div', [h('b', { text: '影响：' }), c.impact]) : null
            ]),
            h('div.btn-row', { style: { marginTop: '5px' } }, [
              h('button.btn.sm.danger', { text: '删除', onclick: function () {
                Engine.removeChange(c.id); UI.toast('已删除'); global.App.rerender();
              } })
            ])
          ]);
        })) : UI.empty('⚑', '还没有变更记录', '计划调整时在这里登记，保证「稳定迭代 > 每天推翻重来」。')));
      return wrap;
    }
  };

})(window);
