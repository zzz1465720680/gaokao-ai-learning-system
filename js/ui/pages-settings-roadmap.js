/* ==========================================================================
   pages-settings-roadmap.js — 设置页「开发看板」子模块（TD-04 垂直拆分）
   职责：全系统动态进度计算（computeMetrics）、自建提醒持久化读写（ui.devRoadmap）
   以及开发看板卡片区渲染（renderSection）。零外部依赖，严格 ES5 IIFE。
   ========================================================================== */
(function (global) {
  'use strict';

  function computeMetrics() {
    var order = ['english', 'math', 'physics', 'chemistry', 'biology'];
    if (global.Subjects && Subjects.registry && Subjects.registry.chinese && Subjects.registry.chinese.enabled) {
      order.push('chinese');
    }
    var uLessons = (global.UNIFIED_LESSONS && UNIFIED_LESSONS.lessons && typeof UNIFIED_LESSONS.lessons === 'object')
      ? UNIFIED_LESSONS.lessons : {};

    var subjectsList = [];
    var totalLessons = 0;
    var v3Total = 0;

    order.forEach(function (sid) {
      var list = (global.Subjects && typeof Subjects.catalog === 'function') ? Subjects.catalog(sid, 'lessons') : [];
      if (sid === 'english' && global.Engine && typeof Engine.dailyKnowledgeEnabled === 'function') {
        list = list.filter(function (x) { return Engine.dailyKnowledgeEnabled(x.id); });
      }
      var total = list.length;
      var v3 = 0;
      for (var i = 0; i < list.length; i++) {
        if (uLessons[list[i].id]) v3 += 1;
      }
      if (total === 0) {
        Object.keys(uLessons).forEach(function (kid) {
          if (uLessons[kid] && uLessons[kid].subject === sid) v3 += 1;
        });
        total = v3;
      }
      var legacy = Math.max(0, total - v3);
      var pct = total ? Math.round(v3 / total * 100) : 0;
      var label = (global.Subjects && Subjects.registry && Subjects.registry[sid] && Subjects.registry[sid].name) || sid;
      if (sid === 'chinese') label = '语文 · 轨1';
      subjectsList.push({
        id: sid,
        label: label,
        v3: v3,
        total: total,
        legacy: legacy,
        pct: pct
      });
      totalLessons += total;
      v3Total += v3;
    });

    var lessonQTotal = 0;
    var lessonQSourced = 0;
    var lessonQOriginal = 0;
    var enV3Count = 0;
    Object.keys(uLessons).forEach(function (kid) {
      var l = uLessons[kid];
      if (!l) return;
      if (l.subject === 'english') enV3Count += 1;
      var qs = (Array.isArray(l.questions) ? l.questions : []).concat(Array.isArray(l.retest) ? l.retest : []);
      for (var j = 0; j < qs.length; j++) {
        var q = qs[j];
        if (!q) continue;
        lessonQTotal += 1;
        if (q.origin === 'sourced') lessonQSourced += 1;
        else lessonQOriginal += 1;
      }
    });

    var qbTotal = 0;
    var qbSourced = 0;
    var qbOriginal = 0;
    if (global.QBank5 && typeof QBank5.stats === 'function') {
      var st = QBank5.stats();
      qbTotal = st.total || 0;
      qbSourced = st.sourced || 0;
      qbOriginal = st.original || 0;
    } else if (global.QUESTION_BANK5 && Array.isArray(QUESTION_BANK5.questions)) {
      var arr = QUESTION_BANK5.questions;
      qbTotal = arr.length;
      for (var k = 0; k < arr.length; k++) {
        if (arr[k] && arr[k].origin === 'sourced') qbSourced += 1;
        else qbOriginal += 1;
      }
    }

    return {
      subjects: subjectsList,
      totalLessons: totalLessons,
      v3Total: v3Total,
      legacyTotal: Math.max(0, totalLessons - v3Total),
      overallPct: totalLessons ? Math.round(v3Total / totalLessons * 100) : 0,
      enV3Count: enV3Count,
      lessonQTotal: lessonQTotal,
      lessonQSourced: lessonQSourced,
      lessonQOriginal: lessonQOriginal,
      lessonQSourcedPct: lessonQTotal ? Math.round(lessonQSourced / lessonQTotal * 100) : 0,
      qbTotal: qbTotal,
      qbSourced: qbSourced,
      qbOriginal: qbOriginal,
      qbSourcedPct: qbTotal ? Math.round(qbSourced / qbTotal * 100) : 0
    };
  }

  function readState() {
    var s = (global.Store && typeof Store.get === 'function') ? Store.get() : null;
    var ui = s && s.ui && typeof s.ui === 'object' ? s.ui : {};
    var rm = ui.devRoadmap && typeof ui.devRoadmap === 'object' ? ui.devRoadmap : {};
    var checked = rm.checked && typeof rm.checked === 'object' && !Array.isArray(rm.checked) ? rm.checked : {};
    var custom = Array.isArray(rm.custom)
      ? rm.custom.filter(function (it) { return !!it && typeof it === 'object' && !Array.isArray(it); })
      : [];
    return {
      checked: Object.assign({}, checked),
      custom: custom.slice()
    };
  }

  function writeState(nextState) {
    if (!global.Store || typeof Store.get !== 'function') return { ok: false };
    var s = Store.get();
    if (!s.ui || typeof s.ui !== 'object') s.ui = {};
    s.ui.devRoadmap = {
      checked: Object.assign({}, nextState.checked || {}),
      custom: Array.isArray(nextState.custom) ? nextState.custom.slice() : [],
      updatedAt: new Date().toISOString()
    };
    return Store.save(true);
  }

  function buildItems(m) {
    var remParts = [];
    var fullParts = [];
    m.subjects.forEach(function (s) {
      if (s.legacy > 0) remParts.push(s.label + '剩 ' + s.legacy + ' 课');
      else if (s.total > 0) fullParts.push(s.label);
    });
    var rewriteDesc = '当前已完成 ' + m.v3Total + ' / ' + m.totalLessons + ' 节 v3.1 新课（' + m.overallPct + '%）';
    if (remParts.length) rewriteDesc += '；待改写旧课：' + remParts.join(' · ') + '。';
    if (fullParts.length) rewriteDesc += (remParts.length ? ' ' : '；') + fullParts.join('、') + '已 100% 覆盖。';

    var qbankDesc = '五科独立真题库当前共 ' + m.qbTotal + ' 题（真实来源真题 ' + m.qbSourced + ' 题，占比 ' + m.qbSourcedPct + '%；原创 ' + m.qbOriginal + ' 题）。新课随堂与重测题共 ' + m.lessonQTotal + ' 题（真实来源 ' + m.lessonQSourced + ' 题，AI 原创 ' + m.lessonQOriginal + ' 题）；需持续采集福建质检卷与全国/新高考原卷拆题替换。';
    var reviewDesc = '当前已入库的 ' + m.v3Total + ' 节 v3.1 新课源 JSON 均保留 human_reviewed=false 未人工终审态；建议结合日常上课逐步抽检核验讲解推导与随堂解析并勘误。';
    var enDedupDesc = (m.enV3Count > 0 ? ('当前已重写 ' + m.enV3Count + ' 节英语新课中，') : '英语新课中，') + '有 23 课（含首课 GRAM-0001）的「典型例题」直接复用了第二节正文例句，待统一改写为全新高考语境例句。';

    return {
      doing: [
        {
          id: 'dev-lesson-rewrite',
          title: '五科与语文轨 1 新课持续改写（旧课 → 新课替换）',
          badge: m.v3Total + '/' + m.totalLessons + ' 课',
          desc: rewriteDesc
        },
        {
          id: 'dev-qbank-intake',
          title: '高考真题 / 质检原卷采集与入库（减少 AI 编题）',
          badge: '真题 ' + m.qbSourced + ' 题',
          desc: qbankDesc
        },
        {
          id: 'dev-human-review',
          title: '新课内容与随堂题人工逐字审校',
          badge: m.v3Total + ' 课待终审',
          desc: reviewDesc
        }
      ],
      todo: [
        {
          id: 'todo-tips-coverage',
          title: '全量 v3.1 课程「实用技巧与速查（tips[]）」持续补全',
          badge: '持续扩充',
          desc: '复习课程第 2 轮+ 轻量改版（先速览再换题测 + 错题并入次日巩固 + 全对奖励 +2 天）与 tips[] 技巧卡已落地；首批重点课已配置速算/速判技巧，其余课程将结合日常学习持续按需补齐。'
        },
        {
          id: 'todo-en-example-dedup',
          title: '英语新课「典型例题」与正文例句去重',
          badge: '23 课待改写',
          desc: enDedupDesc
        },
        {
          id: 'todo-qbank-remediation',
          title: '五科真题库接入错题补习换题池（7a 延伸）',
          badge: '待排期',
          desc: '目前五科真题库主要用于专题综合测与真题练习，尚未接入错题补习的隔天换题池，待决定接入策略与优先级。'
        },
        {
          id: 'todo-p4-unify',
          title: '新旧课程播放器统一与遗留代码收口（P4）',
          badge: 'P4 阶段',
          desc: '旧课仍走旧 UI 播放器，旧版 269 天英语计划、早期语文实验路由及旧理科模块门禁待 P3 全量改写后统一收口清理。'
        },
        {
          id: 'todo-l4-desktop-qa',
          title: '桌面端 WebView2 真机与真模型深度实测（L4）',
          badge: 'L4 验收',
          desc: '专题综合测（7a–7d）、语文双轨、划词翻译快通道与全屏专注模式待在真实桌面客户端中走查体验、真模型响应与持久化稳定性。'
        }
      ]
    };
  }

  function renderSection(opts) {
    opts = opts || {};
    var h = UI.h;
    var roadmapMetrics = opts.metrics || computeMetrics();
    var roadmapSaved = typeof opts.makeSavedIndicator === 'function'
      ? opts.makeSavedIndicator()
      : { el: h('span.set-saved-tag'), flash: function () {} };
    var roadmapBody = h('div.set-roadmap-body');
    var roadmapSummaryEl = h('span.set-roadmap-summary');

    function renderContent(cachedMetrics) {
      UI.clear(roadmapBody);
      var m = cachedMetrics || roadmapMetrics || computeMetrics();
      roadmapMetrics = m;
      var st = readState();
      var builtIn = buildItems(m);

      var doingDone = 0;
      builtIn.doing.forEach(function (it) { if (st.checked[it.id]) doingDone += 1; });
      var todoDone = 0;
      builtIn.todo.forEach(function (it) { if (st.checked[it.id]) todoDone += 1; });
      var customDone = 0;
      st.custom.forEach(function (it) { if (it && it.done) customDone += 1; });
      var totalFollowed = doingDone + todoDone + customDone;
      var activeDoing = builtIn.doing.length - doingDone;
      var activeTodo = builtIn.todo.length - todoDone + (st.custom.length - customDone);
      roadmapSummaryEl.textContent = '开发中 ' + activeDoing + ' · 待开发 ' + activeTodo + (totalFollowed ? (' · 已跟进 ' + totalFollowed) : '');

      var subjRows = m.subjects.map(function (s) {
        var rowEl = h('div.set-rm-subj-row', { 'data-subject': s.id }, [
          h('span.set-rm-subj-name', { text: s.label }),
          h('div.set-rm-bar-track', [
            h('i.set-rm-bar-fill' + (s.pct >= 100 ? '.is-full' : ''), { style: { width: s.pct + '%' } })
          ]),
          h('span.set-rm-subj-val', { text: s.v3 + '/' + s.total }),
          h('span.set-rm-subj-rem', { text: s.legacy > 0 ? ('剩 ' + s.legacy) : '已全覆盖' })
        ]);
        if (s.id === 'chinese' && rowEl.style && typeof rowEl.style.setProperty === 'function') {
          rowEl.style.setProperty('--sc', '#e11d48');
          rowEl.style.setProperty('--sc-soft', 'rgba(251, 113, 133, 0.14)');
        }
        return rowEl;
      });

      var lessonsMeterCard = h('div.set-rm-meter-card', [
        h('div.set-rm-meter-head', [
          h('div', [
            h('div.set-rm-meter-title', { text: 'v3.1 新课重写覆盖进度' }),
            h('div.set-rm-meter-sub', { text: '实时读取当前课程库与统一课程层' })
          ]),
          h('div.set-rm-meter-big', [
            h('strong', { text: m.overallPct + '%' }),
            h('span', { text: m.v3Total + ' / ' + m.totalLessons + ' 课' })
          ])
        ]),
        h('div.set-rm-subj-list', subjRows)
      ]);

      var qbankMeterCard = h('div.set-rm-meter-card', [
        h('div.set-rm-meter-head', [
          h('div', [
            h('div.set-rm-meter-title', { text: '真实来源题 vs AI 原创占比' }),
            h('div.set-rm-meter-sub', { text: '实时统计真题库与新课随堂/重测题' })
          ]),
          h('div.set-rm-meter-big', [
            h('strong', { text: m.qbSourcedPct + '%' }),
            h('span', { text: '真题库真实来源' })
          ])
        ]),
        h('div.set-rm-ratio-block', [
          h('div.set-rm-ratio-label', [
            h('span', { text: '五科独立真题库（QUESTION_BANK5）' }),
            h('span.set-rm-ratio-num', { text: '真题 ' + m.qbSourced + ' · 原创 ' + m.qbOriginal + '（共 ' + m.qbTotal + ' 题）' })
          ]),
          h('div.set-rm-split-bar', [
            h('i.is-sourced', { style: { width: m.qbSourcedPct + '%' } }),
            h('i.is-original', { style: { width: (100 - m.qbSourcedPct) + '%' } })
          ])
        ]),
        h('div.set-rm-ratio-block', [
          h('div.set-rm-ratio-label', [
            h('span', { text: 'v3.1 新课随堂与重测题' }),
            h('span.set-rm-ratio-num', { text: '真题 ' + m.lessonQSourced + '（' + m.lessonQSourcedPct + '%）· AI 原创 ' + m.lessonQOriginal + '（共 ' + m.lessonQTotal + ' 题）' })
          ]),
          h('div.set-rm-split-bar', [
            h('i.is-sourced', { style: { width: m.lessonQSourcedPct + '%' } }),
            h('i.is-original', { style: { width: (100 - m.lessonQSourcedPct) + '%' } })
          ])
        ]),
        h('div.set-rm-legend', [
          h('span.set-rm-legend-item', [h('i.is-sourced', { 'aria-hidden': 'true' }), '真实高考 / 质检真题']),
          h('span.set-rm-legend-item', [h('i.is-original', { 'aria-hidden': 'true' }), 'AI 原创题（待持续替换为真题）'])
        ])
      ]);

      roadmapBody.appendChild(h('div.set-rm-meters', [lessonsMeterCard, qbankMeterCard]));

      function renderBuiltInItem(it, toneCls) {
        var isDone = !!st.checked[it.id];
        var cb = h('input.set-rm-check', {
          type: 'checkbox',
          checked: isDone,
          'aria-label': '标记「' + it.title + '」已跟进',
          onchange: function () {
            var cur = readState();
            if (cb.checked) cur.checked[it.id] = true;
            else delete cur.checked[it.id];
            writeState(cur);
            roadmapSaved.flash(cb.checked ? '✓ 已标记跟进' : '✓ 已恢复待跟进');
            renderContent(m);
          }
        });
        return h('label.set-rm-item' + (isDone ? '.is-done' : ''), [
          cb,
          h('span.set-rm-item-body', [
            h('span.set-rm-item-top', [
              h('strong.set-rm-item-title', { text: it.title }),
              h('span.set-rm-pill.' + (isDone ? 'is-done' : toneCls), {
                text: isDone ? '已跟进' : it.badge
              })
            ]),
            h('span.set-rm-item-desc', { text: it.desc })
          ])
        ]);
      }

      roadmapBody.appendChild(h('div.set-rm-group', [
        h('div.set-rm-group-head', [
          h('span.set-rm-group-dot.is-doing', { 'aria-hidden': 'true' }),
          h('h3.set-rm-group-title', { text: '开发中' }),
          h('span.set-rm-group-sub', { text: '持续推进中的核心内容工程' })
        ]),
        h('div.set-rm-list', builtIn.doing.map(function (it) { return renderBuiltInItem(it, 'is-doing'); }))
      ]));

      roadmapBody.appendChild(h('div.set-rm-group', [
        h('div.set-rm-group-head', [
          h('span.set-rm-group-dot.is-todo', { 'aria-hidden': 'true' }),
          h('h3.set-rm-group-title', { text: '待开发' }),
          h('span.set-rm-group-sub', { text: '已明确规划、等待讨论或排期落地的事项' })
        ]),
        h('div.set-rm-list', builtIn.todo.map(function (it) { return renderBuiltInItem(it, 'is-todo'); }))
      ]));

      var customIn = h('input#setRoadmapCustomInput.set-rm-custom-input', {
        type: 'text',
        maxlength: 200,
        placeholder: '记下上课遇到的痛点、想要的新功能或待开发点子，按 Enter 添加…',
        'aria-label': '新增自建开发提醒'
      });
      var customGroupSel = h('select.set-rm-custom-select', { 'aria-label': '提醒分类' }, [
        h('option', { value: 'todo', text: '待开发' }),
        h('option', { value: 'doing', text: '开发中' })
      ]);

      function addCustomItem() {
        var txt = String(customIn.value || '').trim();
        if (!txt) {
          if (customIn.focus) customIn.focus();
          return;
        }
        var cur = readState();
        cur.custom.unshift({
          id: 'rm-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
          text: txt,
          group: customGroupSel.value === 'doing' ? 'doing' : 'todo',
          done: false,
          createdAt: new Date().toISOString()
        });
        writeState(cur);
        roadmapSaved.flash('✓ 已添加到看板');
        renderContent(m);
        var nextIn = document.getElementById('setRoadmapCustomInput');
        if (nextIn && nextIn.focus) nextIn.focus();
      }

      customIn.addEventListener('keydown', function (e) {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          addCustomItem();
        }
      });

      var customListEl;
      if (st.custom.length) {
        customListEl = h('div.set-rm-custom-list', st.custom.map(function (item) {
          var isDone = !!(item && item.done);
          var itemText = String((item && item.text) || '');
          var cb = h('input.set-rm-check', {
            type: 'checkbox',
            checked: isDone,
            'aria-label': '标记「' + itemText + '」已完成',
            onchange: function () {
              var cur = readState();
              cur.custom = cur.custom.map(function (row) {
                if (row && row.id === item.id) return Object.assign({}, row, { done: !!cb.checked });
                return row;
              });
              writeState(cur);
              roadmapSaved.flash(cb.checked ? '✓ 已标记完成' : '✓ 已恢复');
              renderContent(m);
            }
          });
          var delBtn = h('button.set-rm-del-btn', {
            type: 'button',
            title: '删除这条提醒',
            'aria-label': '删除提醒',
            text: '×',
            onclick: function (e) {
              if (e && e.preventDefault) e.preventDefault();
              if (e && e.stopPropagation) e.stopPropagation();
              var cur = readState();
              cur.custom = cur.custom.filter(function (row) { return row && row.id !== item.id; });
              writeState(cur);
              roadmapSaved.flash('✓ 已删除');
              renderContent(m);
            }
          });
          return h('div.set-rm-custom-row' + (isDone ? '.is-done' : ''), [
            h('label.set-rm-custom-label', [
              cb,
              h('span.set-rm-pill.' + (isDone ? 'is-done' : (item.group === 'doing' ? 'is-doing' : 'is-todo')), {
                text: isDone ? '已完成' : (item.group === 'doing' ? '开发中' : '待开发')
              }),
              h('span.set-rm-custom-text', { text: itemText })
            ]),
            delBtn
          ]);
        }));
      } else {
        customListEl = h('div.set-rm-custom-empty', {
          text: '还没有自建提醒。平时上课遇到体验不顺手的地方，随手记在这里，下次迭代一起收口。'
        });
      }

      roadmapBody.appendChild(h('div.set-rm-custom-box', [
        h('div.set-rm-group-head', [
          h('span.set-rm-group-dot.is-custom', { 'aria-hidden': 'true' }),
          h('h3.set-rm-group-title', { text: '我的自建提醒' }),
          h('span.set-rm-group-sub', { text: '实时保存到本机，刷新或重启不丢失' })
        ]),
        h('div.set-rm-custom-form', [
          customIn,
          customGroupSel,
          h('button.btn.primary.sm', {
            type: 'button',
            text: '添加提醒',
            onclick: addCustomItem
          })
        ]),
        customListEl
      ]));
    }

    renderContent(roadmapMetrics);

    return h('section#set-sec-roadmap.set-card.set-anchor', [
      h('div.set-card-head', [
        h('div.set-card-head-left', [
          h('h2.set-card-title', { text: '开发看板' }),
          roadmapSummaryEl
        ]),
        roadmapSaved.el
      ]),
      roadmapBody
    ]);
  }

  global.SettingsRoadmap = {
    computeMetrics: computeMetrics,
    readState: readState,
    writeState: writeState,
    renderSection: renderSection
  };
})(window);
