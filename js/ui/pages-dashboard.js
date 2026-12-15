/* ==========================================================================
   pages-dashboard.js — Dashboard / Today
   ========================================================================== */
(function (global) {
  'use strict';
  var Pages = global.Pages = global.Pages || {};
  var h = UI.h, esc = UI.esc;

  /* ================= 公共：任务清单 ================= */
  function taskList(dayObj, dayNum, opts) {
    opts = opts || {};
    var wrap = h('div');
    dayObj.blocks.forEach(function (b, bi) {
      var tasks = b.tasks.filter(Engine.dailyTaskEnabled);
      if (!tasks.length) return;
      var st = tasks.map(function (t) { return Engine.isDone(dayNum, t.id); });
      var doneN = st.filter(Boolean).length;
      var block = h('div.block', [
        h('div.block-head', [
          b.module ? h('span.mod-tag', { text: b.module }) : null,
          h('span.b-name', { text: b.name }),
          h('span.b-min', { text: tasks.reduce(function(n,t){return n+(t.minutes || 0);},0) + ' 分钟' }),
          h('span.b-spacer'),
          h('span.b-min', { text: doneN + '/' + tasks.length })
        ])
      ]);
      tasks.forEach(function (t) {
        var done = Engine.isDone(dayNum, t.id);
        var row = h('div.task' + (done ? '.done' : ''), [
          h('input', { type: 'checkbox', checked: done, onchange: function () {
            Engine.toggleTask(dayNum, t.id);
            global.App.rerender();
          } }),
          h('span.t-text', { text: t.text }),
          h('span.t-min', { text: t.minutes + 'm' })
        ]);
        block.appendChild(row);
      });
      wrap.appendChild(block);
    });
    return wrap;
  }

  /* ================= 公共：能力概览条 ================= */
  function skillBars(dims) {
    var wrap = h('div');
    dims.forEach(function (d) {
      var cls = d.score >= 80 ? 'ok' : (d.score >= 65 ? '' : (d.score >= 50 ? 'warn' : 'bad'));
      var row = UI.hbar(d.nameCn, d.score, d.score + ' · ' + d.confidence, cls);
      row.title = (d.history && d.history.length) ? '最近记录 ' + d.history.length + ' 次' : '依据不足（Confidence=Low）';
      wrap.appendChild(row);
    });
    return wrap;
  }

  /* ================= 公共：报告按钮组 ================= */
  function reportButtons(getText, filename, label) {
    return h('div.btn-row', [
      h('button.btn.primary', { text: '📋 ' + (label || '复制学习数据给 AI'), onclick: function () {
        var t = getText(); UI.copy(t, '已复制，可直接粘贴给 AI');
        var S = Store.get(); S.copyLogs.push({ at: new Date().toISOString(), kind: label || 'data' }); Store.save();
      } }),
      h('button.btn', { text: '⬇ 下载', onclick: function () { UI.download(filename, getText()); UI.toast('已下载 ' + filename); } }),
      h('button.btn', { text: '🖨 打印', onclick: function () { global.print(); } })
    ]);
  }

  /* ======================================================================
     Today（§25）
     ====================================================================== */
  Pages.today = {
    title: 'Today',
    sub: function () { var d = Engine.today(); return 'Day ' + String(d.day).padStart(3, '0') + ' · ' + d.date + ' ' + d.weekday; },
    render: function () {
      var t = Engine.todayNum();
      var d = Engine.day(t);
      var st = Engine.dayStats(t);
      var log = Store.get().dayLogs[String(t)] || {};
      var wrap = h('div.grid');

      /* --- 头部：目标与完成度 --- */
      var head = UI.card(
        'DAY ' + String(d.day).padStart(3, '0') + '　' + d.unitName,
        'Phase ' + d.phase + ' ' + d.phaseName + ' · W' + d.week + ' · ' + d.date + ' ' + d.weekday,
        h('div', [
          h('div', { style: { fontSize: '13.5px', marginBottom: '10px' } }, [
            h('b', { text: '今天目标：' }), d.objective
          ]),
          h('div.grid.g3', [
            UI.kpi('今日完成率', st.pct + '%', st.done + '/' + st.total + ' 项', st.pct >= 80 ? 'ok' : (st.pct >= 50 ? 'warn' : 'bad')),
            UI.kpi('计划时长', st.minutes + ' 分', '已完成 ' + st.doneMinutes + ' 分'),
            UI.kpi('学习状态', Engine.studyStatus().nameCn, '近 7 天 ' + Engine.studyStatus().recent7 + '%')
          ]),
          h('div', { style: { marginTop: '10px' } }, UI.barRow(st.pct, st.pct >= 80 ? 'ok' : (st.pct >= 50 ? 'warn' : 'bad'))),
          h('div.btn-row', { style: { marginTop: '12px' } }, [
            h('button.btn.sm', { text: '全部勾选', onclick: function () {
              d.blocks.forEach(function (b) { b.tasks.forEach(function (tk) { Engine.toggleTask(t, tk.id, true); }); });
              global.App.rerender(); UI.toast('已全部勾选');
            } }),
            h('button.btn.sm', { text: '全部取消', onclick: function () {
              d.blocks.forEach(function (b) { b.tasks.forEach(function (tk) { Engine.toggleTask(t, tk.id, false); }); });
              global.App.rerender(); UI.toast('已取消全部勾选');
            } }),
            h('button.btn.sm', { text: '跳到 Calendar', onclick: function () { global.App.go('calendar'); } })
          ])
        ])
      );
      wrap.appendChild(head);

      /* --- 评估与依赖 --- */
      wrap.appendChild(h('div.grid.g2', [
        UI.card('本日达标与完成标准', null, h('div', [
          h('div', { style: { fontSize: '13px', marginBottom: '6px' } }, [
            h('b', { text: '检测：' }),
            (d.assessment && d.assessment.type ? d.assessment.type + '　' + d.assessment.criteria : '—')
          ]),
          h('div', { style: { fontSize: '13px', marginBottom: '6px' } }, [h('b', { text: '完成标准：' }), d.completionCriteria || '—']),
          h('div', { style: { fontSize: '13px' } }, [h('b', { text: '次日依赖：' }), d.nextDayDependency || '—'])
        ])),
        UI.card('今日待复习', 'Review Queue 到期项', (function () {
          var due = Engine.dueReviews();
          if (!due.length) return UI.empty('↻', '今日没有到期复习项', '学习新知识点后会自动排入复习队列（0/1/3/7/14/30/60 天）。');
          var list = h('div');
          due.slice(0, 8).forEach(function (r) {
            list.appendChild(h('div.task', [
              h('span.t-text', { text: r.title || r.module }),
              UI.badge(r.state, r.state === 'REINFORCEMENT' ? 'bad' : (r.state === 'MASTERED' ? 'ok' : 'warn'))
            ]));
          });
          if (due.length > 8) list.appendChild(h('div.hint', { style: { marginTop: '6px' }, text: '…共 ' + due.length + ' 项' }));
          list.appendChild(h('div.btn-row', { style: { marginTop: '10px' } }, [
            h('button.btn.sm', { text: '去复习', onclick: function () { global.App.go('review'); } })
          ]));
          return list;
        })())
      ]));

      /* --- 任务 --- */
      wrap.appendChild(UI.card('今日任务', '勾选即自动保存到本机', taskList(d, t)));

      /* --- 学习结果录入（§31） --- */
      var acc = UI.input(log.accuracy == null ? '' : log.accuracy, { type: 'number', min: 0, max: 100, placeholder: '如 85' });
      var mins = UI.input(log.minutes == null ? '' : log.minutes, { type: 'number', min: 0, max: 900, placeholder: '如 300' });
      var diff = UI.h('textarea', { placeholder: '今天遇到的具体困难（哪一题、哪个考点卡住）' });
      diff.value = log.difficulty || '';
      var feel = UI.h('textarea', { placeholder: '主观感受：状态、专注度、情绪' });
      feel.value = log.feeling || '';
      var note = UI.h('textarea', { placeholder: '其他备注' });
      note.value = log.note || '';

      var form = h('div', [
        h('div.grid.g2', [
          UI.field('今日正确率（%）', acc),
          UI.field('今日学习时长（分钟）', mins)
        ]),
        UI.field('困难', diff),
        UI.field('主观感受', feel),
        UI.field('备注', note),
        h('div.btn-row', [
          h('button.btn.primary', { text: '保存今日结果', onclick: function () {
            Engine.logDay(t, {
              accuracy: acc.value === '' ? null : +acc.value,
              minutes: mins.value === '' ? (Engine.dayStats(t).doneMinutes || null) : +mins.value,
              difficulty: diff.value.trim(), feeling: feel.value.trim(), note: note.value.trim()
            });
            UI.toast('已保存今日学习结果');
            global.App.rerender();
          } }),
          h('button.btn', { text: '＋ 记录一道错题', onclick: function () { Pages.wrong.openForm(null, t); } })
        ])
      ]);
      wrap.appendChild(UI.card('填写学习结果', '学习结束后填写，用于生成 Daily Report 与 AI 分析', form));

      /* --- 课程准备状态与今日课程（Daily Lesson，§8） --- */
      Lesson.healStalePreparation(t);
      var lesson = Lesson.getLesson(t);
      var btn = Lesson.buttonOf(t);
      var dAiSt = (global.AI && AI.state()) || { available: false, status: null };
      var dAiConf = global.AI ? AI.config() : { mode: 'local' };
      var dIsAI = dAiConf.mode === 'ai';
      var lp = lesson ? Lesson.progress(t) : null;
      var lessonBody = h('div');
      lessonBody.appendChild(h('div.inline', { style: { marginBottom: '8px' } }, [
        UI.badge(dIsAI ? 'AI 课程模式' : '本地课程模式', dIsAI ? 'accent' : ''),
        UI.badge('本地服务 ' + (dAiSt.available ? '可用' : '不可用'), dAiSt.available ? 'ok' : 'bad'),
        dIsAI && dAiSt.status && dAiSt.status.configured ? UI.badge('已配置 ' + (dAiSt.status.model || ''), 'ok')
                                                         : (dIsAI ? UI.badge('未配置', 'warn') : null),
        h('button.btn.sm', { text: '配置 AI', onclick: function () { global.App.go('settings', { focus: 'ai' }); } })
      ]));
      /* 输出上限偏低会直接导致「模型返回空内容 / JSON 被截断」，在生成入口处就明确提示 */
      var cfgWarn = (global.AI && dIsAI) ? AI.configWarning(AI.config()) : '';
      if (cfgWarn) {
        lessonBody.appendChild(h('div', { style: { padding: '9px 11px', background: 'var(--warn-soft)',
          border: '1px solid var(--warn)', borderRadius: '7px', fontSize: '12.5px',
          lineHeight: '1.8', marginBottom: '10px' } }, [
          h('div', [UI.badge('配置建议', 'warn'), ' ', cfgWarn]),
          h('div.btn-row', { style: { marginTop: '6px' } }, [
            h('button.btn.sm.primary', { text: '去 Settings 使用推荐值', onclick: function () { global.App.go('settings', { focus: 'ai' }); } })
          ])
        ]));
      }
      lessonBody.appendChild(h('div.inline', { style: { marginBottom: '10px' } }, [
        UI.badge('课程状态：' + Lesson.statusLabel(lesson ? lesson.status : Lesson.STATUS.NOT_PREPARED),
          !lesson ? '' : (lesson.status === 'COMPLETED' ? 'ok' : (lesson.status === 'PREPARATION_FAILED' ? 'bad' : 'accent'))),
        lesson ? UI.badge('课程版本 ' + lesson.lesson_version, '') : null,
        lesson && lp ? UI.badge('进度 ' + lp.pct + '%（' + lp.doneSteps + '/' + lp.totalSteps + ' 步）', '') : null,
        lesson ? UI.badge('核心 ' + lesson.total_estimated_minutes + ' 分钟', '') : null
      ]));
      lessonBody.appendChild(h('div.hint', { style: { marginBottom: '10px' },
        text: '「准备今日课程」只展开当天已有的计划，不会重新制定计划、不会修改 Master Plan。' +
              '生成后再次打开会直接读取已保存的课程，不会重复生成。' }));
      lessonBody.appendChild(h('div.btn-row', [
        h('button.btn.primary', { text: btn.label + (dIsAI && btn.action === 'prepare' ? '(调用 AI)' : ''),
          disabled: btn.action === 'none', onclick: function () {
          if (btn.action === 'prepare') {
            if (dIsAI && dAiSt.available && AI.isAIReady()) Pages.lesson.runPrepare(t, {});
            else if (dIsAI) {
              UI.toast('AI 未就绪：请先在 Settings 配置并测试连接');
              global.App.go('settings', { focus: 'ai' });
            } else Pages.lesson.runLocal(t);
          } else { global.__lessonDay = t; global.App.go('lesson'); }
        } }),
        h('button.btn', { text: '打开 Lesson View', onclick: function () { global.__lessonDay = t; global.App.go('lesson'); } })
      ]));
      if (lesson && lesson.status === 'PREPARING') {
        lessonBody.appendChild(h('div', { style: { marginTop: '8px', fontSize: '12.5px', color: 'var(--info)' },
          text: '正在准备：' + ((lesson.preparationProgress && lesson.preparationProgress.label) || '') +
               '（已完成 ' + ((lesson.preparationProgress && lesson.preparationProgress.done) || 0) + ' 项）' }));
      }
      if (lesson && lesson.status === 'PREPARATION_FAILED') {
        lessonBody.appendChild(h('div', { style: { marginTop: '8px', fontSize: '12.5px', color: 'var(--bad)' },
          text: '准备失败：' + lesson.failureReason }));
        if (lesson.preparationProgress && lesson.preparationProgress.done) {
          lessonBody.appendChild(h('div', { style: { marginTop: '6px' } },
            h('button.btn.sm.primary', { text: '从 ' + lesson.preparationProgress.done + ' 项处继续生成', onclick: function () {
              Pages.lesson.runPrepare(t, {});
            } })));
        }
      }
      if (Store.get().meta.storageError) {
        lessonBody.appendChild(h('div', { style: { marginTop: '8px', fontSize: '12.5px', color: 'var(--bad)' },
          text: Store.get().meta.storageError }));
      }
      if (lesson && lesson.tasks) {
        lessonBody.appendChild(h('div', { style: { marginTop: '12px' } }, [
          h('div', { style: { fontWeight: '600', fontSize: '13px', marginBottom: '6px' }, text: '今日课程（可展开学习）' }),
          h('div', Lesson.dailyTasks(t).map(function (tk, i) {
            var done = tk.steps.filter(function (s) { return s.status === 'COMPLETED'; }).length;
            return h('div', {
              style: { display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 0', borderBottom: '1px solid var(--border)' }
            }, [
              h('span', { style: { fontSize: '12px', color: 'var(--text-3)', width: '16px' }, text: String(i + 1) }),
              h('span', { style: { flex: '1', fontSize: '13px' }, text: tk.title }),
              UI.badge(tk.task_type_cn, ''),
              h('span', { style: { fontSize: '11.5px', color: 'var(--text-3)', minWidth: '140px' },
                text: 'Knowledge: ' + (tk.knowledge_ids.join(', ') || '—') }),
              h('span', { style: { fontSize: '11.5px', color: 'var(--text-3)', width: '52px' }, text: tk.estimated_minutes + ' min' }),
              tk.status === 'COMPLETED' ? UI.badge('已完成', 'ok') : (done ? UI.badge(done + '/' + tk.steps.length, 'warn') : UI.badge('未开始', '')),
              h('button.btn.sm', { text: tk.status === 'COMPLETED' ? '复习' : (done ? '继续' : '开始'), onclick: function () {
                Pages.lesson.focus(t, tk.task_id, (tk.steps[0] || {}).step_id || '');
                global.App.go('lesson');
              } })
            ]);
          }))
        ]));
      }
      wrap.appendChild(UI.card('课程准备（Daily Lesson）', 'Level 3：决定 HOW TO LEARN TODAY',
        lessonBody,
        h('button.btn.sm', { text: '更多操作', onclick: function () {
          UI.modal('更多操作', h('div', [
            h('div.hint', { style: { marginBottom: '8px' },
              text: '重新准备会替换当前课程内容；已有的答题记录与历史版本会保留（课程版本 +0.1）。' }),
            h('div.btn-row', [
              h('button.btn.danger', { text: dIsAI ? '用 AI 重新准备本课' : '重新准备本课（本地）', onclick: function () {
                if (!Lesson.getLesson(t)) { UI.toast('本日课程还未准备'); return; }
                UI.closeModal();
                if (dIsAI) Pages.lesson.runPrepare(t, { force: true, reason: 'Today 页手动重新准备' });
                else { var r = Lesson.regenerate(t, 'Today 页手动重新准备'); UI.toast(r.ok ? '已重新生成（版本 +0.1）' : ('失败：' + r.reason)); global.App.rerender(); }
              } }),
            h('button.btn', { text: '查看版本历史（含旧课程快照）', disabled: !Lesson.getLesson(t), onclick: function () {
                var l2 = Lesson.getLesson(t);
                if (!l2) { UI.toast('本日课程还未准备'); return; }
                var hist = (l2.history || []).slice().reverse();
                UI.closeModal();
                UI.modal('版本历史 · Day ' + t, hist.length ? h('div', hist.map(function (hh) {
                  return h('div', { style: { borderBottom: '1px solid var(--border)', padding: '8px 0' } }, [
                    h('div.inline', [UI.badge('v' + hh.lesson_version, 'accent'),
                      h('span', { style: { fontSize: '12.5px' } }, [h('b', { text: hh.reason || '' })]),
                      h('span.hint', { text: String(hh.at || '').replace('T', ' ').slice(0, 16) })])
                  ]);
                })) : h('div.hint', { text: '还没有历史版本。' }));
              } }),
              h('button.btn', { text: '导出课程 JSON', disabled: !Lesson.getLesson(t), onclick: function () {
                if (!Lesson.getLesson(t)) { UI.toast('本日课程还未准备'); return; }
                UI.download('daily-lesson-D' + t + '.json', Lesson.exportLesson(t)); UI.toast('已导出');
              } }),
              h('button.btn', { text: '关闭', onclick: UI.closeModal })
            ])
          ]), false);
        } })));

      /* --- 今日知识点（Knowledge Base 绑定：回答「今天具体学哪些知识点」） --- */
      var kbp = Engine.kbForDay(t);
      wrap.appendChild(UI.card('今日要学的知识点', kbp.length
        ? kbp.length + ' 个（由 Unit ' + d.unitId + ' 绑定）'
        : '当天 Unit 尚未绑定知识卡片',
        kbp.length ? h('div', kbp.map(function (e) {
          var kst = Engine.kbState(e.id);
          return h('div', {
            style: { borderBottom: '1px solid var(--border)', padding: '9px 0', cursor: 'pointer' },
            onclick: function () { Pages.kb.openCard(e.id); }
          }, [
            h('div.inline', [
              UI.badge(e.id, 'accent'),
              h('b', { style: { fontSize: '13.5px' }, text: e.nameCn }),
              UI.badge(e.importance === 'must' ? '★★★' : (e.importance === 'high' ? '★★' : '★'), ''),
              h('span.st-' + kst.state, { style: { fontSize: '11.5px' }, text: kst.state }),
              h('span', { style: { flex: '1' } }),
              h('span.hint', { text: '掌握标准：' + (e.mastery || '').slice(0, 24) + '…' })
            ]),
            h('div', { style: { fontSize: '12.5px', color: 'var(--text-2)', marginTop: '3px' }, text: e.what }),
            h('div.inline', { style: { marginTop: '5px', gap: '6px' } }, [
              h('button.btn.sm', { text: '看完整卡片', onclick: function (ev) { ev.stopPropagation(); Pages.kb.openCard(e.id); } }),
              h('button.btn.sm', { text: '加入复习队列', onclick: function (ev) {
                ev.stopPropagation();
                Engine.kbToReview(e.id); UI.toast('已加入复习队列'); global.App.rerender();
              } }),
              h('button.btn.sm', { text: '记录错题', onclick: function (ev) {
                ev.stopPropagation(); Pages.wrong.openForm(null, t, e.module, e.id);
              } })
            ])
          ]);
        })) : UI.empty('▣', '当天没有绑定的知识点', '可在 Knowledge Base 页按 Unit 筛选查看该 Unit 的全部知识点。'),
        h('button.btn.sm', { text: '打开知识库', onclick: function () { global.App.go('kb'); } })));

      /* --- 今日报告 --- */
      wrap.appendChild(UI.card('今日学习报告（Daily Report）', '复制给 AI 即可获得分析、诊断与调整建议',
        h('div', [
          h('div.btn-row', { style: { marginBottom: '10px' } }, [
            h('button.btn.primary', { text: '📋 复制今日学习报告', onclick: function () {
              UI.copy(Engine.dailyReport(t), '今日报告已复制，可直接粘贴给 AI');
            } }),
            h('button.btn', { text: '👁 预览报告', onclick: function () {
              UI.modal('Daily Report · Day ' + String(d.day).padStart(3, '0'),
                h('pre.report', { text: Engine.dailyReport(t) }));
            } })
          ]),
          h('pre.report', { text: Engine.dailyReport(t) })
        ]))
      );

      return wrap;
    }
  };

  /* ======================================================================
     Dashboard（§23 / §37）
     ====================================================================== */
  Pages.dashboard = {
    title: 'Dashboard',
    sub: function () { return '一打开就知道：我在哪个阶段 · 今天干什么 · 完成多少 · 弱点是什么 · 下一步'; },
    render: function () {
      var o = Engine.overall();
      var d = o.dayObj;
      var st = Engine.dayStats(o.dayNum);
      var S = Store.get();
      var status = Engine.studyStatus();
      var dims = Engine.skillRadar();
      var pat = Engine.errorPatterns({ minCount: 3 });
      var rv = Engine.reviewStats();
      var wrap = h('div.grid');

      /* --- Hero KPIs --- */
      wrap.appendChild(h('div.grid.g4', [
        UI.kpi('总学习进度', o.planPct + '%', 'Day ' + String(o.dayNum).padStart(3, '0') + ' / ' + o.total, ''),
        UI.kpi('今日完成率', st.pct + '%', st.done + '/' + st.total + ' 项', st.pct >= 80 ? 'ok' : (st.pct >= 50 ? 'warn' : 'bad')),
        UI.kpi('连续学习天数', S.streak.current + ' 天', '最长 ' + S.streak.best + ' 天', S.streak.current >= 3 ? 'ok' : ''),
        UI.kpi('距高考', o.daysLeft + ' 天', ((S && S.settings && S.settings.examDate) || '2027-06-07') + ' 09:00', o.daysLeft < 30 ? 'warn' : '')
      ]));

      /* --- 状态 + 下一步 --- */
      var advice = Engine.paceAdvice();
      wrap.appendChild(UI.card('学习状态与下一步', null, h('div', [
        h('div.inline', { style: { marginBottom: '8px' } }, [
          UI.statusBadge(status.status),
          h('span.hint', { text: status.nameCn + ' · ' + status.reasons.join('；') })
        ]),
        advice.length
          ? h('div', advice.map(function (a) {
              return h('div', { style: { fontSize: '12.5px', color: 'var(--text-2)', marginTop: '4px' } },
                [UI.badge(a.type, a.type === 'behind' ? 'bad' : (a.type === 'ahead' ? 'ok' : 'warn')), ' ' + a.text]);
            }))
          : h('div.hint', { text: '节奏正常。保持 Master Plan ' + S.meta.planVersion + ' 继续执行。' })
      ]), UI.badge('Master Plan ' + S.meta.planVersion, 'accent')));

      /* --- 今天 --- */
      wrap.appendChild(UI.card('今天该干什么　Day ' + String(d.day).padStart(3, '0'), d.date + ' ' + d.weekday + ' · Phase ' + d.phase + ' ' + d.phaseName,
        h('div', [
          h('div', { style: { fontSize: '13.5px', marginBottom: '8px' } }, [h('b', { text: d.unitId + ' ' + d.unitName }), h('br'), d.objective]),
          h('div', { style: { marginBottom: '10px' } }, d.blocks.map(function (b) {
            var tasks = b.tasks.filter(Engine.dailyTaskEnabled);
            if (!tasks.length) return null;
            var done = tasks.filter(function (t) { return Engine.isDone(o.dayNum, t.id); }).length;
            return UI.hbar(b.name, Math.round(done / tasks.length * 100),
              done + '/' + tasks.length, done === tasks.length ? 'ok' : '');
          })),
          h('div.btn-row', [
            h('button.btn.primary', { text: '▶ 去 Today 打卡', onclick: function () { global.App.go('today'); } }),
            h('button.btn', { text: '查看 Master Plan', onclick: function () { global.App.go('masterplan'); } })
          ])
        ])));

      /* --- 能力 + 弱点 --- */
      wrap.appendChild(h('div.grid.g2', [
        UI.card('能力概览（0–100）', '数据驱动，含 Confidence', skillBars(dims)),
        UI.card('我的弱点（错误模式识别）', '最近 ' + pat.poolSize + ' 道错题',
          (function () {
            if (!pat.patterns.length) return UI.empty('◈', '还没有错题数据', '在 Today 或 Wrong Questions 页记录错题后，系统会自动寻找「为什么总是错」。');
            var box = h('div');
            pat.patterns.slice(0, 6).forEach(function (g) {
              box.appendChild(h('div', { style: { marginBottom: '9px' } }, [
                h('div.inline', [
                  UI.badge(g.key, g.stable ? 'bad' : ''),
                  h('span.hint', { text: g.count + ' 次 · 主要错因 ' + g.topError + ' · ' + UI.moduleName(g.module) })
                ]),
                h('div.hint', { style: { marginTop: '2px' }, text: g.judgement })
              ]));
            });
            if (!pat.stable.length) box.appendChild(h('div.hint', { style: { marginTop: '4px' },
              text: '尚无稳定薄弱点（同知识点需出现 ≥3 次）。' }));
            return box;
          })()) ,
      ]));

      /* --- 最近测试 + 里程碑 --- */
      var trend = Engine.testTrend();
      var ms = Engine.milestoneStatus();
      wrap.appendChild(h('div.grid.g2', [
        UI.card('最近测试', trend.length ? '共 ' + trend.length + ' 次' : '',
          trend.length ? h('div', [
            UI.lineChart({
              height: 170, min: 80, max: 135, target: 120,
              xLabels: trend.map(function (x) { return Engine.fmtDate(x.date); }),
              series: [{ name: '总分 /150', color: 'var(--accent)', points: trend.map(function (x) { return { value: x.total }; }) }]
            })
          ]) : UI.empty('✓', '还没有测试记录', '在 Tests 页录入阶段测试或模考成绩后，这里显示趋势与里程碑对照。')),
        UI.card('里程碑对照', '允许 ±3 分浮动', UI.table(['里程碑', '日期', '目标', '实际', '判定'],
          ms.map(function (x) {
            return [x.m.id, x.m.date, x.m.total,
                    x.achieved ? x.achieved.scores.total : '—',
                    x.pass === null ? UI.badge('未测', '') : (x.pass ? UI.badge('达标', 'ok') : UI.badge('差 ' + Math.abs(x.diff), 'bad'))];
          })))
      ]));

      /* --- 错题 / 复习 / 学习量 --- */
      wrap.appendChild(h('div.grid.g4', [
        UI.kpi('错题总数', S.wrongQuestions.length + ' 道', '全部已分类归因'),
        UI.kpi('待复习', rv.due + ' 项', '队列共 ' + rv.total + ' 项', rv.due > 0 ? 'warn' : 'ok'),
        UI.kpi('累计学习', (o.studyMinutes / 60).toFixed(1) + ' h', '已填时长汇总'),
        UI.kpi('目标分数', S.settings.targetScore + '', '当前基线 ' + S.settings.currentScore)
      ]));

      /* --- 阶段进度 --- */
      wrap.appendChild(UI.card('阶段进度', 'Master Plan ' + S.meta.planVersion,
        h('div', Engine.phaseProgress().map(function (p) {
          return h('div', { style: { marginBottom: '9px' } }, [
            h('div.inline', [
              UI.badge('Phase ' + p.id, p.status === 'done' ? 'ok' : (p.status === 'current' ? 'accent' : '')),
              h('b', { style: { fontSize: '13px' }, text: p.nameCn }),
              h('span.hint', { text: p.weeks + '（' + p.days + '）' })
            ]),
            h('div', { style: { marginTop: '4px' } }, UI.barRow(p.pct, p.status === 'done' ? 'ok' : (p.status === 'future' ? '' : ''))),
            h('div.hint', { text: '通过标准：' + p.passing })
          ]);
        })), h('button.btn.sm', { text: '全部阶段', onclick: function () { global.App.go('masterplan'); } })));

      /* --- 快速操作 --- */
      wrap.appendChild(UI.card('与 AI 协作（§30）', '网页负责记录/展示/计算/打卡/保存/统计；AI 负责分析/诊断/建议/调整',
        h('div', [
          h('div.hint', { style: { marginBottom: '10px' },
            text: '网页无法直接连接 AI，所以提供「复制」按钮：把数据复制给 AI，由 AI 给出分析、诊断与调整建议。' }),
          reportButtons(function () { return Engine.aiDump(); }, 'gk-english-data-' + d.date + '.json', '📋 复制学习数据给 AI'),
          h('div.btn-row', { style: { marginTop: '8px' } }, [
            h('button.btn', { text: '📋 复制今日学习报告', onclick: function () { UI.copy(Engine.dailyReport(o.dayNum), '今日报告已复制'); } }),
            h('button.btn', { text: '📋 复制本周周报', onclick: function () { UI.copy(Engine.weeklyReport(d.week), '周报已复制'); } })
          ])
        ])));
      return wrap;
    }
  };

  /* 供其他页面复用 */
  Pages._shared = { taskList: taskList, skillBars: skillBars, reportButtons: reportButtons };
})(window);
