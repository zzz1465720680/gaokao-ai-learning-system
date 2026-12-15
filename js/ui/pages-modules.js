/* ==========================================================================
   pages-modules.js — Vocabulary / Grammar / Reading / Writing / Progress
   ========================================================================== */
(function (global) {
  'use strict';
  var Pages = global.Pages = global.Pages || {};
  var h = UI.h;

  /* ======================================================================
     通用：单个训练模块页
     ====================================================================== */
  function modulePage(modId, opts) {
    opts = opts || {};
    return {
      title: opts.title || UI.moduleName(modId),
      sub: function () { return opts.sub || '模块 ' + modId + ' · 知识点 / 课程单元 / 练习记录 / 错题'; },
      render: function () {
        var S = Store.get();
        var mod = UI.moduleById(modId);
        var node = COURSE.knowledgeMap[modId] || { categories: [], weight: 0 };
        var wrap = h('div.grid');

        /* --- 概览 --- */
        var skillId = opts.skillId || ({ A: 'Vocabulary', B: 'Grammar', C: 'Reading', D: 'Cloze', E: 'GrammarFilling', F: 'Writing', G: 'Listening' })[modId];
        var sk = S.skillScores[skillId] || { score: 55, confidence: 'Low', history: [], evidence: [] };
        var trend = Engine.accuracyTrend(modId);
        var wrongs = S.wrongQuestions.filter(function (w) { return w.module === modId; });
        var units = COURSE.units.filter(function (u) { return u.module === modId; });
        var plannedDays = 0;
        units.forEach(function (u) { plannedDays += u.days; });

        wrap.appendChild(h('div.grid.g4', [
          UI.kpi('能力评分', sk.score + '/100', 'Confidence ' + sk.confidence, sk.score >= 80 ? 'ok' : (sk.score >= 65 ? '' : 'warn')),
          UI.kpi('知识权重', Math.round((node.weight || 0) * 100) + '%', '占总分权重'),
          UI.kpi('课程单元', units.length + ' 个', '共 ' + plannedDays + ' 个教学日'),
          UI.kpi('本模块错题', wrongs.length + ' 道', '已分类归因', wrongs.length > 8 ? 'warn' : ''),
        ]));

        /* --- 能力曲线 --- */
        var series = [];
        if (trend.length) series.push({ name: '练习正确率', color: mod.color, points: trend.map(function (p) { return { value: p.value }; }) });
        if ((sk.history || []).length) series.push({ name: '能力评分', color: 'var(--ok)', points: sk.history.map(function (p) { return { value: p.score }; }) });
        wrap.appendChild(UI.card('能力变化曲线', opts.curveHint || '记录练习后会画出「到底有没有提高」',
          series.length ? UI.lineChart({ height: 180, min: 0, max: 100, series: series,
            xLabels: (trend.length ? trend.map(function (p) { return Engine.fmtDate(p.date); }) : (sk.history || []).map(function (p) { return Engine.fmtDate(p.date); })) })
            : UI.empty('↗', '还没有练习数据', '用下方「记录一次练习」录入正确率后，这里会显示能力变化。')));

        /* --- 记录一次练习 --- */
        var pTitle = UI.input('', { placeholder: opts.practicePlaceholder || '如：完形 1 篇（2023 真题风格）' });
        var pAcc = UI.input('', { type: 'number', min: 0, max: 100, placeholder: '正确率 %' });
        var pMin = UI.input('', { type: 'number', min: 0, placeholder: '用时（分钟）' });
        wrap.appendChild(UI.card('记录一次练习', '数据驱动的评分来源之一', h('div', [
          h('div.grid.g3', [
            UI.field('内容', pTitle),
            UI.field('正确率（%）', pAcc),
            UI.field('用时（分钟）', pMin)
          ]),
          h('div.btn-row', [
            h('button.btn.primary', { text: '保存练习记录', onclick: function () {
              if (!pTitle.value.trim()) { UI.toast('请填写练习内容'); return; }
              Engine.addPractice({ module: modId, title: pTitle.value.trim(),
                accuracy: pAcc.value === '' ? null : +pAcc.value, minutes: pMin.value === '' ? null : +pMin.value });
              Engine.recomputeSkills();
              UI.toast('已记录，能力评分已更新'); global.App.rerender();
            } }),
            h('button.btn', { text: '＋ 记录错题', onclick: function () { Pages.wrong.openForm(null, Engine.todayNum(), modId); } }),
            h('button.btn', { text: '去 Today 打卡', onclick: function () { global.App.go('today'); } })
          ]),
          h('div', { style: { marginTop: '10px' } }, (function () {
            var logs = Engine.practiceByModule(modId).slice().reverse().slice(0, 8);
            if (!logs.length) return h('div.hint', { text: '暂无练习记录' });
            return UI.table(['日期', '内容', '正确率', '用时', '操作'], logs.map(function (p) {
              return [p.date, p.title, p.accuracy == null ? '—' : p.accuracy + '%', p.minutes ? p.minutes + 'm' : '—',
                h('button.btn.sm.danger', { text: '删除', onclick: function () {
                  Engine.removePractice(p.id); UI.toast('已删除'); global.App.rerender();
                } })];
            }));
          })())
        ])));

        /* --- 知识点 --- */
        var kmBody = h('div');
        (node.categories || []).forEach(function (cat) {
          var box = h('div.tree-cat', [h('div.tc-name', { text: cat.id + '　' + cat.nameCn })]);
          cat.topics.forEach(function (tp) {
            var t = h('div.tree-topic', [h('div.tt-name', { text: tp.id + '　' + tp.nameCn })]);
            tp.skills.forEach(function (s) {
              var ks = Engine.getKnowledgeState(s.id);
              t.appendChild(h('div.tree-skill', [
                h('span.pill', { text: s.id }), h('span', { text: s.nameCn }),
                h('span.st-' + ks.state, { style: { fontSize: '11px' }, text: ks.state })
              ]));
              if (s.subskills && s.subskills.length) t.appendChild(h('div.tree-sub', { text: '· ' + s.subskills.join('　·　') }));
            });
            box.appendChild(t);
          });
          kmBody.appendChild(box);
        });
        wrap.appendChild(UI.card('本模块知识点', 'Module ' + modId + '　' + mod.name, kmBody));

        /* --- 知识卡片（Knowledge Base） --- */
        var cards = Engine.kbByModule(modId);
        var cardBody = h('div');
        if (!cards.length) {
          cardBody.appendChild(UI.empty('▣', '该模块尚无知识卡片'));
        } else {
          var mastered = 0;
          cards.forEach(function (e) { if (Engine.kbState(e.id).state === 'MASTERED') mastered++; });
          cardBody.appendChild(h('div.hint', { style: { marginBottom: '8px' },
            text: '共 ' + cards.length + ' 张卡片，已掌握 ' + mastered + ' 张。掌握状态由复习队列与错题记录自动更新。' }));
          cards.forEach(function (e) {
            var kst = Engine.kbState(e.id);
            cardBody.appendChild(h('div', {
              style: { borderBottom: '1px solid var(--border)', padding: '7px 0', cursor: 'pointer' },
              onclick: function () { Pages.kb.openCard(e.id); }
            }, [
              h('div.inline', [
                UI.badge(e.id, 'accent'),
                h('b', { style: { fontSize: '13px' }, text: e.nameCn }),
                UI.badge(e.importance === 'must' ? '★★★' : (e.importance === 'high' ? '★★' : '★'), ''),
                h('span.st-' + kst.state, { style: { fontSize: '11.5px' }, text: kst.state }),
                h('span', { style: { flex: '1' } }),
                h('span.hint', { text: 'unit ' + (e.unitIds || []).join(',') })
              ])
            ]));
          });
        }
        wrap.appendChild(UI.card('知识卡片（Knowledge Base）', '点击查看完整教学卡片',
          cardBody, h('button.btn.sm', { text: '打开知识库', onclick: function () {
            global.__kbFilter.module = modId; global.__kbFilter.q = ''; global.App.go('kb');
          } })));

        /* --- 课程单元 --- */
        wrap.appendChild(UI.card('本模块课程单元（Unit）', units.length + ' 个', units.length
          ? UI.table(['Unit', '名称', '所在 Phase', '天数', '难度', '前置', '检测'],
              units.map(function (u) {
                return [h('b', { text: u.id }), u.nameCn, 'Phase ' + u.phase, u.days + ' 天', u.difficulty,
                        u.prereq.length ? u.prereq.join(', ') : '—', u.assessment.type + ' · ' + u.assessment.criteria];
              }))
          : UI.empty('▦', '该模块暂无独立单元')));

        /* --- 错题 --- */
        wrap.appendChild(UI.card('本模块错题', wrongs.length + ' 道', wrongs.length
          ? UI.table(['日期', '错误类型', '知识点', '题目', '状态'], wrongs.slice(0, 15).map(function (w) {
              return [w.date, UI.badge(w.errorType, 'warn'), w.knowledgePoint || w.topic || '—',
                      h('span', { style: { fontSize: '12.5px' }, text: (w.questionText || '—').slice(0, 46) }),
                      w.mastered ? UI.badge('已掌握', 'ok') : UI.badge('待复习', '')];
            }))
          : UI.empty('✕', '本模块暂无错题', '遇到错误时按 §12 规范记录：错误类型、考点、错因、正确思路、解决方法。')));

        return wrap;
      }
    };
  }

  Pages.vocabulary = modulePage('A', {
    title: 'Vocabulary', sub: '词汇 · 每天 60 分钟打卡 + 辨析组 + 熟词生义',
    practicePlaceholder: '如：词义辨析组 E1–E6 抽测 / 700 基础词听写'
  });
  Pages.grammar = modulePage('B', {
    title: 'Grammar', sub: '语法 · 从句 / 时态语态 / 非谓语 / 特殊句式',
    practicePlaceholder: '如：非谓语专项 25 题 / 从句 20 题'
  });
  Pages.reading = modulePage('C', {
    title: 'Reading', sub: '阅读 · 六大题型 + 七选五 + 限时提速',
    practicePlaceholder: '如：阅读 4 篇限时（7 分钟/篇）'
  });
  Pages.writing = modulePage('F', {
    title: 'Writing', sub: '写作 · 应用文（15 分）+ 读后续写（25 分）',
    practicePlaceholder: '如：读后续写独立成文（限时 30 分钟）'
  });

  /* ======================================================================
     Progress（§27）——"我的英语能力到底有没有提高"
     ====================================================================== */
  Pages.progress = {
    title: 'Progress',
    sub: function () { return '能力变化曲线 · 阶段进度 · 里程碑 · 学习量'; },
    render: function () {
      var S = Store.get();
      var o = Engine.overall();
      var dims = Engine.skillRadar();
      var trend = Engine.testTrend();
      var wrap = h('div.grid');

      /* --- 能力变化（核心） --- */
      var series = [];
      var palette = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#ef4444', '#06b6d4'];
      var idx = 0, anyPoints = false;
      dims.forEach(function (d) {
        if ((d.history || []).length) {
          series.push({ name: d.nameCn, color: palette[idx % palette.length],
            points: d.history.map(function (p) { return { value: p.score }; }) });
          anyPoints = true;
        }
        idx++;
      });
      var tSeries = { name: '测试总分', color: 'var(--accent)',
        points: trend.map(function (x) { return { value: x.total }; }) };

      wrap.appendChild(UI.card('能力变化曲线（§27）', '不只是"完成了多少天"，而是"能力有没有提高"',
        anyPoints ? h('div', [
          UI.lineChart({ height: 220, min: 0, max: 100, series: series,
            xLabels: (dims.filter(function (d) { return (d.history || []).length; })[0].history || []).map(function (p) { return Engine.fmtDate(p.date); }) }),
          h('div.hint', { style: { marginTop: '8px' }, text: '曲线由测试成绩、练习正确率、重复错误、完成率、学习时间、阶段测试、真题表现共同驱动（§14），不凭空打分。' })
        ]) : UI.empty('↗', '还没有能力曲线', '记录练习（各模块页）或测试（Tests 页）后，能力评分会自动重算并画出曲线。')));

      /* --- 当前能力 + Confidence --- */
      wrap.appendChild(UI.card('当前能力评分与置信度（§14/§15）', '一次测试不能证明真实能力，数据越多 Confidence 越高',
        h('div', dims.map(function (d) {
          return h('div', { style: { marginBottom: '8px' } }, [
            h('div.inline', [
              h('b', { style: { fontSize: '13px', minWidth: '74px', display: 'inline-block' }, text: d.nameCn }),
              UI.badge(d.score + '/100', d.score >= 80 ? 'ok' : (d.score >= 65 ? '' : 'warn')),
              UI.badge('Confidence ' + d.confidence, d.confidence === 'High' ? 'ok' : (d.confidence === 'Medium' ? 'info' : ''))
            ]),
            h('div', { style: { maxWidth: '420px' } }, UI.bar(d.score, d.score >= 80 ? 'ok' : (d.score >= 65 ? '' : 'warn')))
          ]);
        }))));

      /* --- 测试趋势 + 里程碑 --- */
      wrap.appendChild(h('div.grid.g2', [
        UI.card('测试成绩趋势', '目标 ' + S.settings.targetScore + ' 分',
          trend.length ? UI.lineChart({ height: 190, min: 80, max: 140, target: S.settings.targetScore,
            xLabels: trend.map(function (x) { return Engine.fmtDate(x.date); }),
            series: [tSeries] }) : UI.empty('✓', '还没有测试成绩')),
        UI.card('里程碑对照', '阶段目标与达成情况',
          UI.table(['里程碑', '日期', '目标', '实际', '差值', '判定'],
            Engine.milestoneStatus().map(function (x) {
              return [x.m.id, x.m.date, x.m.total, x.achieved ? x.achieved.scores.total : '—',
                      x.diff == null ? '—' : (x.diff >= 0 ? '+' + x.diff : x.diff),
                      x.pass === null ? UI.badge('未测', '') : (x.pass ? UI.badge('达标', 'ok') : UI.badge('未达标', 'bad'))];
            })))
      ]));

      /* --- 阶段进度 --- */
      wrap.appendChild(UI.card('阶段完成情况', 'Master Plan ' + S.meta.planVersion,
        h('div', Engine.phaseProgress().map(function (p) {
          return h('div', { style: { marginBottom: '8px' } }, [
            h('div.inline', [
              UI.badge('Phase ' + p.id, p.status === 'done' ? 'ok' : (p.status === 'current' ? 'accent' : '')),
              h('span', { style: { fontSize: '13px' }, text: p.nameCn }),
              h('span.hint', { text: p.weeks }),
              h('span', { style: { flex: '1' } }),
              h('span.hint', { text: p.doneTasks + '/' + p.totalTasks + ' 项' })
            ]),
            UI.barRow(p.pct, p.status === 'done' ? 'ok' : '')
          ]);
        }))));

      /* --- 学习量统计 --- */
      var byModuleWrong = Engine.wrongByModule();
      var wrongTotal = S.wrongQuestions.length;
      wrap.appendChild(h('div.grid.g4', [
        UI.kpi('累计学习', (o.studyMinutes / 60).toFixed(1) + ' 小时', '来自每日填写的时长'),
        UI.kpi('任务完成', o.doneTasks + '/' + o.totalTasks, '完成率 ' + o.taskPct + '%', o.taskPct >= 80 ? 'ok' : 'warn'),
        UI.kpi('连续学习', S.streak.current + ' 天', '最长 ' + S.streak.best + ' 天'),
        UI.kpi('错题总数', wrongTotal + ' 道', '按模块分布如下')
      ]));
      wrap.appendChild(UI.card('错题分布（按模块 / 按错误类型）', '用于定位最需要加练的模块',
        h('div.grid.g2', [
          h('div', COURSE.modules.map(function (m) {
            var n = byModuleWrong[m.id] || 0;
            return UI.hbar(m.nameCn, wrongTotal ? Math.round(n / wrongTotal * 100) : 0, n + ' 道', n > 0 ? 'warn' : '');
          })),
          h('div', (function () {
            var et = Engine.wrongByErrorType();
            var keys = Object.keys(et);
            if (!keys.length) return UI.empty('○', '暂无错题数据');
            var max = Math.max.apply(null, keys.map(function (k) { return et[k]; }));
            return keys.sort(function (a, b) { return et[b] - et[a]; }).map(function (k) {
              var name = (COURSE.errorTypes.filter(function (e) { return e.id === k; })[0] || { nameCn: k }).nameCn;
              return UI.hbar(name, Math.round(et[k] / max * 100), et[k] + ' 道', 'bad');
            });
          })())
        ])));

      /* --- 每日完成率 --- */
      var last14 = [];
      for (var i = 13; i >= 0; i--) {
        var dn = o.dayNum - i; if (dn < 1) continue;
        var st = Engine.dayStats(dn);
        last14.push({ value: st.pct });
      }
      wrap.appendChild(UI.card('最近 14 天完成率', '稳定迭代 > 每天推翻重来',
        UI.lineChart({ height: 170, min: 0, max: 100,
          series: [{ name: '完成率 %', color: 'var(--ok)', points: last14 }],
          xLabels: last14.map(function () { return ''; }) })));

      return wrap;
    }
  };
})(window);
