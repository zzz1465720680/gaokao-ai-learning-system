/* ==========================================================================
   pages-records.js — Wrong Questions / Review Queue / Tests
   ========================================================================== */
(function (global) {
  'use strict';
  var Pages = global.Pages = global.Pages || {};
  var h = UI.h;

  /* ======================================================================
     Wrong Questions（§12/§13）
     ====================================================================== */
  var wqFilter = { module: '', errorType: '', mastered: '', q: '' };
  var wbFilter = { subject: '', source: '' };

  Pages.wrong = {
    title: 'Wrong Questions',
    sub: function () { return '自评用于安排复习；独立作答与考试成绩分别记录。'; },
    render: function () {
      var S = Store.get();
      var wrap = h('div.grid');

      /* --- 五科统一错题本（P2.5 任务 7b）：自动 + 补习中 + 手动三源聚合；
             下方保留英语手动错题工具（错误模式/CSV/新增表单）不动 --- */
      var wbCounts = Wrongbook.counts();
      var wbRows = Wrongbook.filter(wbFilter).slice(0, 50);
      var wbSubjectOpts = [{ value: '', label: '全部学科' }].concat(Subjects.enabled().map(function (sid) {
        return { value: sid, label: Subjects.registry[sid].name };
      }));
      var wbSourceOpts = [{ value: '', label: '全部来源' }, { value: 'auto', label: '自动错题' },
        { value: 'remediation', label: '补习中' }, { value: 'manual', label: '手动收录' }];
      var wbSrcLabel = { auto: '自动', remediation: '补习中', manual: '手动' };
      wrap.appendChild(UI.card('五科统一错题本',
        wbCounts.total + ' 道（自动 ' + wbCounts.auto + ' · 补习中 ' + wbCounts.remediation + ' · 手动 ' + wbCounts.manual + '）',
        h('div', [
          h('div.grid.g4', [
            UI.field('学科', UI.select(wbSubjectOpts, wbFilter.subject, { onchange: function () { wbFilter.subject = this.value; global.App.rerender(); } })),
            UI.field('来源', UI.select(wbSourceOpts, wbFilter.source, { onchange: function () { wbFilter.source = this.value; global.App.rerender(); } }))
          ]),
          wbRows.length ? h('div', wbRows.map(function (e) {
            var stem = e.stem || (e.manual && e.manual.questionText) || '';
            var sid = e.subject;
            return h('div.agenda-row', [
              h('div', [
                h('p.hint', { text: (Subjects.registry[sid] ? Subjects.registry[sid].name : sid) + ' · ' + (e.knowledgeId || '未绑知识点') + ' · ' + e.sources.map(function (s) { return wbSrcLabel[s] || s; }).join('+') + (e.status ? ' · ' + e.status : '') }),
                h('p', { text: stem ? String(stem).slice(0, 60) : String(e.questionId), style: { whiteSpace: 'pre-wrap' } })
              ]),
              e.knowledgeId ? h('div.btn-row', [
                h('button.btn', { type: 'button', text: '学习路径', onclick: function () { Subjects.select(sid); App.go('masterplan'); } })
              ]) : null
            ]);
          })) : h('p.hint', { text: '暂无符合条件的错题。' }),
          h('p.hint', { text: '间隔复习沿用现有规则：' + Wrongbook.intervals().join(' / ') + ' 天；当前到期 ' + Wrongbook.dueReviews().length + ' 项。自评不计客观掌握证据；语文训练不入本视图。' })
        ])));

      var modOpts = [{ value: '', label: '全部模块' }].concat(COURSE.modules.map(function (m) {
        return { value: m.id, label: m.id + ' ' + m.nameCn };
      }));
      var etOpts = [{ value: '', label: '全部错误类型' }].concat(COURSE.errorTypes.map(function (e) {
        return { value: e.id, label: e.nameCn };
      }));

      /* --- 筛选 + 操作 --- */
      var wrongListSlot = h('div');
      function drawWrongList() {
        UI.clear(wrongListSlot);
        var list = S.wrongQuestions.filter(function (w) {
          if (wqFilter.module && w.module !== wqFilter.module) return false;
          if (wqFilter.errorType && w.errorType !== wqFilter.errorType) return false;
          if (wqFilter.mastered === '1' && !w.mastered) return false;
          if (wqFilter.mastered === '0' && w.mastered) return false;
          if (wqFilter.q) {
            var s = (w.questionText + ' ' + w.knowledgePoint + ' ' + w.topic + ' ' + w.reason).toLowerCase();
            if (s.indexOf(wqFilter.q.toLowerCase()) < 0) return false;
          }
          return true;
        });

        wrongListSlot.appendChild(UI.card('错题清单', list.length + ' / ' + S.wrongQuestions.length,
          list.length ? h('div', list.map(function (w) {
            var etName = (COURSE.errorTypes.filter(function (e) { return e.id === w.errorType; })[0] || {}).nameCn || w.errorType;
            return h('div', { style: { borderBottom: '1px solid var(--border)', padding: '10px 0' } }, [
              h('div.inline', [
                UI.badge(w.module, 'accent'),
                UI.badge(etName, 'warn'),
                w.kbId && Engine.kbGet(w.kbId)
                  ? h('span.pill', { style: { cursor: 'pointer' }, text: 'KB ' + w.kbId,
                      onclick: function () { Pages.kb.openCard(w.kbId); } })
                  : null,
                w.knowledgePoint ? UI.badge(w.knowledgePoint, '') : null,
                h('span.hint', { text: w.date + ' · Day ' + w.day }),
                h('span', { style: { flex: '1' } }),
                w.mastered ? UI.badge('自评已理解', 'ok') : UI.badge('自评复习 ' + (w.reviewTimes || []).length + ' 次', '')
              ]),
              h('div', { style: { fontSize: '13px', margin: '5px 0' } }, w.questionText || '(未填写题目)'),
              h('div', { style: { fontSize: '12.5px', color: 'var(--text-2)' } }, [
                h('div', [h('b', { text: '我的答案：' }), w.myAnswer || '—', '　', h('b', { text: '正确答案：' }), w.correctAnswer || '—']),
                w.reason ? h('div', [h('b', { text: '错误原因：' }), w.reason]) : null,
                w.correctThinking ? h('div', [h('b', { text: '正确思路：' }), w.correctThinking]) : null,
                w.solution ? h('div', [h('b', { text: '解决方法：' }), w.solution]) : null,
                w.similar ? h('div', [h('b', { text: '相似题：' }), w.similar]) : null
              ]),
              h('div.btn-row', { style: { marginTop: '6px' } }, [
                { value: 5, label: '自评已理解（延长间隔）', cls: 'primary' },
                { value: 3, label: '不稳定（保持间隔）', cls: '' },
                { value: 1, label: '又错了（缩短间隔）', cls: 'danger' }
              ].map(function (g) {
                return h('button.btn.sm' + (g.cls ? '.' + g.cls : ''), { text: g.label, onclick: function () {
                  var rv = Store.get().reviewQueue.filter(function (r) { return r.wrongId === w.id; })[0];
                  if (!rv) rv = Engine.addReview({kind:'wrongQuestion',title:(w.questionText || '错题').slice(0,40),module:w.module,unitId:w.unitId,wrongId:w.id,intervalIdx:0,state:'WEAK'});
                  Engine.gradeReview(rv.id, g.value);
                  UI.toast(g.value >= 5 ? '已记录自评理解' : '已记录自评复习结果');
                  global.App.rerender();
                } });
              }).concat([
                h('button.btn.sm', { text: '编辑', onclick: function () { Pages.wrong.openForm(w.id); } }),
                h('button.btn.sm.danger', { text: '删除', onclick: function () {
                  Engine.removeWrong(w.id); UI.toast('已删除'); global.App.rerender();
                } })
              ]))
            ]);
          })) : UI.empty('✕', '没有符合条件的错题', '调整筛选条件，或点「新增错题」开始记录。')));
      }

      wrap.appendChild(UI.card('筛选与操作', S.wrongQuestions.length + ' 道错题', h('div', [
        h('div.grid.g4', [
          UI.field('模块', UI.select(modOpts, wqFilter.module, { onchange: function () { wqFilter.module = this.value; drawWrongList(); } })),
          UI.field('错误类型', UI.select(etOpts, wqFilter.errorType, { onchange: function () { wqFilter.errorType = this.value; drawWrongList(); } })),
          UI.field('自评状态', UI.select([{ value: '', label: '全部' }, { value: '0', label: '待复习' }, { value: '1', label: '自评已理解' }],
            wqFilter.mastered, { onchange: function () { wqFilter.mastered = this.value; drawWrongList(); } })),
          UI.field('搜索', UI.input(wqFilter.q, { placeholder: '题目 / 知识点关键词', oninput: function () { wqFilter.q = this.value; drawWrongList(); } }))
        ]),
        h('div.btn-row', [
          h('button.btn.primary', { text: '＋ 新增错题', onclick: function () { Pages.wrong.openForm(null, Engine.todayNum()); } }),
          h('button.btn', { text: '⬇ 导出错题本 CSV', onclick: function () {
            var rows = [['ID', '日期', '模块', '错误类型', '考点', '知识点', '题目', '我的答案', '正确答案', '错误原因', '正确思路', '解决方法', '相似题', '复习次数', '是否自评已理解']];
            S.wrongQuestions.forEach(function (w) {
              rows.push([w.id, w.date, w.module, w.errorType, w.topic, w.knowledgePoint, w.questionText,
                w.myAnswer, w.correctAnswer, w.reason, w.correctThinking, w.solution, w.similar,
                (w.reviewTimes || []).length, w.mastered ? '是' : '否']);
            });
            var csv = '\ufeff' + rows.map(function (r) {
              return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(',');
            }).join('\n');
            UI.download('wrong-questions-' + Engine.today().date + '.csv', csv, 'text/csv');
          } })
        ])
      ])));

      /* --- 错误模式识别 --- */
      var pat = Engine.errorPatterns({ minCount: 3 });
      wrap.appendChild(UI.card('错误模式识别（§13）', '最近 ' + pat.poolSize + ' 道错题中寻找「我为什么总是错」',
        pat.patterns.length ? h('div', [
          (function () {
            var box = h('div');
            if (!pat.stable.length) box.appendChild(h('div.hint', { style: { marginBottom: '8px' },
              text: '暂未发现稳定薄弱点（同一知识点需在最近 30 道错题中出现 ≥3 次）。' }));
            pat.patterns.slice(0, 8).forEach(function (g) {
              box.appendChild(h('div', { style: { marginBottom: '10px', paddingBottom: '8px', borderBottom: '1px solid var(--border)' } }, [
                h('div.inline', [
                  h('b', { style: { fontSize: '13.5px' }, text: g.key }),
                  UI.badge(g.count + ' 次', g.stable ? 'bad' : ''),
                  g.stable ? UI.badge('稳定薄弱点', 'bad') : UI.badge('观察中', ''),
                  h('span.hint', { text: UI.moduleName(g.module) + ' · 主要错因 ' + (COURSE.errorTypes.filter(function (e) { return e.id === g.topError; })[0] || {}).nameCn })
                ]),
                h('div.hint', { style: { marginTop: '3px' }, text: g.judgement }),
                g.stable ? h('div.hint', { style: { marginTop: '3px', color: 'var(--warn)' },
                  text: 'AI 建议：提高该知识点权重 · 增加相关训练 · 缩短复习周期 · 调整未来课程（Level 2）' }) : null
              ]));
            });
            return box;
          })(),
          pat.stable.length ? h('div.btn-row', [
            h('button.btn.primary', { text: '为该薄弱点创建强化复习项', onclick: function () {
              pat.stable.slice(0, 3).forEach(function (g) {
                Engine.addReview({ kind: 'knowledge', title: '强化：' + g.key, module: g.module,
                  unitId: g.unitId, intervalIdx: 0, state: 'REINFORCEMENT' });
              });
              UI.toast('已加入复习队列（强化状态）'); global.App.rerender();
            } }),
            h('button.btn', { text: '复制错误模式报告给 AI', onclick: function () {
              var lines = ['# 错误模式识别报告（' + Engine.today().date + '）', '',
                '分析范围：最近 ' + pat.poolSize + ' 道错题', ''];
              pat.patterns.forEach(function (g) {
                lines.push('- ' + g.key + '：' + g.count + ' 次 · ' + UI.moduleName(g.module) +
                  ' · 主要错因 ' + g.topError + ' → ' + g.judgement);
              });
              UI.copy(lines.join('\n'), '已复制');
            } })
          ]) : null
        ]) : UI.empty('◈', '还没有错题数据', '记录错题后，系统会自动统计知识点出现频次并判定是否为稳定薄弱点。')));

      /* --- 列表 --- */
      drawWrongList();
      wrap.appendChild(wrongListSlot);
      return wrap;
    },

    /* ---- 错题表单（支持从知识库带入预设） ---- */
    openForm: function (id, dayNum, presetModule, presetKbId) {
      var S = Store.get();
      var w = id ? S.wrongQuestions.filter(function (x) { return x.id === id; })[0] : null;
      var isNew = !w;
      w = w || { module: presetModule || 'D', errorType: 'Other', day: dayNum || Engine.todayNum() };

      var f = {};
      function t(key, label, ph) {
        var node = UI.h('textarea', { placeholder: ph || '' }); node.value = w[key] || '';
        f[key] = node; return UI.field(label, node);
      }
      function i(key, label, ph, type) {
        var node = UI.input(w[key] == null ? '' : w[key], { placeholder: ph || '', type: type || 'text' });
        f[key] = node; return UI.field(label, node);
      }
      var modSel = UI.select(COURSE.modules.map(function (m) { return { value: m.id, label: m.id + ' ' + m.nameCn }; }), w.module);
      var etSel = UI.select(COURSE.errorTypes.map(function (e) { return { value: e.id, label: e.nameCn + '（' + e.id + '）' }; }), w.errorType);
      f.module = modSel; f.errorType = etSel;

      // Knowledge ID 关联（绑定 Knowledge Base）
      var presetKb = presetKbId ? Engine.kbGet(presetKbId) : null;
      var kbSel = UI.select([{ value: '', label: '（不关联知识点）' }].concat(
        Engine.kbAll().map(function (e) { return { value: e.id, label: e.id + ' ' + e.nameCn }; })),
        w.kbId || (presetKb ? presetKb.id : ''));
      f.kbId = kbSel;
      var kbInfo = h('div.hint', { style: { marginTop: '4px' } });
      function refreshKbInfo() {
        var e = Engine.kbGet(kbSel.value);
        if (!e) { kbInfo.textContent = '选择知识点后，错题会与该 Knowledge ID 绑定（用于错误模式识别与复习排程）。'; return; }
        kbInfo.textContent = '已绑定：' + e.id + '　' + e.nameCn + '　｜ 掌握标准：' + e.mastery;
        if (!f.knowledgePoint.value) f.knowledgePoint.value = e.nameCn;
        if (!f.topic.value) f.topic.value = (e.skillIds || [])[0] || '';
      }
      kbSel.addEventListener('change', refreshKbInfo);

      var body = h('div', [
        id ? h('div.hint', { style: { marginBottom: '8px' }, text: 'Question ID：' + id }) : null,
        h('div.grid.g2', [UI.field('模块', modSel), UI.field('错误类型', etSel)]),
        UI.field('关联知识点（Knowledge ID）', h('div', [kbSel, kbInfo])),
        t('questionText', '题目', '粘贴题目或概要'),
        h('div.grid.g2', [i('myAnswer', '我的答案'), i('correctAnswer', '正确答案')]),
        h('div.grid.g2', [i('topic', '考点', '如：非谓语动词'), i('knowledgePoint', '知识点', '如：分词作状语')]),
        t('reason', '错误原因', '为什么错？不知道 / 用错方法 / 粗心 / 理解偏差'),
        t('correctThinking', '正确思路', '正确解法路径'),
        t('solution', '解决方法', '下次如何避免'),
        i('similar', '相似题', '题号 / 出处'),
        h('div.btn-row', [
          h('button.btn.primary', { text: isNew ? '保存并加入复习队列' : '保存修改', onclick: function () {
            var data = {};
            Object.keys(f).forEach(function (k) { data[k] = f[k].value; });
            if (!data.questionText.trim() && !data.knowledgePoint.trim()) { UI.toast('请至少填写题目或知识点'); return; }
            if (isNew) Engine.addWrong(Object.assign(data, { day: dayNum || Engine.todayNum() }));
            else Engine.updateWrong(id, data);
            var kbe = Engine.kbGet(data.kbId);
            if (kbe) {
              Engine.setKbState(kbe.id, 'WEAK', '错题记录 · ' + Engine.today().date);
              Engine.kbToReview(kbe.id, 'WEAK');
            } else if (data.knowledgePoint) {
              Engine.setKnowledgeState(data.knowledgePoint, 'WEAK', '错题记录 · ' + Engine.today().date, data.module, '');
            }
            UI.closeModal(); UI.toast(isNew ? '已保存错题并加入复习队列' : '已保存');
            global.App.rerender();
          } }),
          h('button.btn', { text: '取消', onclick: UI.closeModal })
        ])
      ]);
      refreshKbInfo();
      UI.modal(isNew ? '新增错题' : '编辑错题', body);
    }
  };

  /* ======================================================================
     掌握度星图 / 掌握度地图（P2.5 任务 7c → 7e，docs/25 §7c / §7e）
     7e 升级为双视图：星图（默认，Canvas 点亮庆祝）/ 列表（7c 原视图保留）。
     客观证据与学习状态分列；证据不足不显示掌握等级（docs/20 B2）。
     ====================================================================== */
  var masterySubject = 'physics';
  var masteryListFilter = 'all';
  var masteryListSearch = '';
  var masteryListCollapsed = {};

  function masteryView() {
    var ui = Store.get().ui;
    if (ui.masteryView !== 'star' && ui.masteryView !== 'list') ui.masteryView = 'star';
    return ui.masteryView;
  }

  Pages.mastery = {
    title: '掌握度星图',
    sub: '≥2 题首次独立客观作答且正确率 ≥50% 才点亮；自评、阅读与提示后作答不产生掌握度。',
    render: function () {
      var LB = LearningUI.btn, LP = LearningUI.p;
      var view = masteryView();
      if (view === 'star' && global.StarMapView) {
        return StarMapView.render();
      }
      if (global.StarMapView) {
        if (StarMapView.detach) StarMapView.detach();
        if (StarMapView.getSubject) masterySubject = StarMapView.getSubject();
      }

      var wrap = h('div.star-map.star-list-mode');
      var listBody = h('div');

      function listSubjData(sid) {
        if (global.StarMap && StarMap.subjectView) {
          return StarMap.subjectView(sid);
        }
        var map = Mastery.subjectMap(sid);
        var chapters = (Subjects.chapters(sid) || []).map(function (ch) {
          var lit = 0, active = 0;
          var secs = (ch.sections || []).map(function (sec) {
            var stars = (sec.lessonIds || []).map(function (kid) {
              var card = Subjects.card(sid, kid) || {};
              var ev = map[kid] || { samples: 0, correct: 0, accuracy: null, tier: 'none' };
              var st = (ev.samples >= 2 && ev.accuracy >= 50) ? 'lit' : (ev.samples > 0 ? 'glimmer' : 'dark');
              active += 1;
              if (st === 'lit') lit += 1;
              return {
                kid: kid, subject: sid, title: card.nameCn || card.title || kid,
                state: st, active: true, samples: ev.samples || 0, correct: ev.correct || 0,
                accuracy: ev.accuracy, need: ''
              };
            });
            return { title: sec.title, stars: stars };
          });
          return {
            id: ch.id, title: ch.title, sections: secs,
            counts: { active: active, lit: lit, complete: active > 0 && lit === active }
          };
        });
        return { subject: sid, counts: { active: 0, lit: 0, glimmer: 0, dark: 0, dormant: 0 }, chapters: chapters };
      }

      function renderListBody() {
        UI.clear(listBody);
        var data = listSubjData(masterySubject);
        var counts = data.counts || { active: 0, lit: 0, glimmer: 0, dark: 0, dormant: 0 };
        var q = String(masteryListSearch || '').trim().toLowerCase();

        /* 统计各态数量 */
        var totalAll = 0, cntLit = 0, cntGlim = 0, cntDark = 0, cntDorm = 0;
        (data.chapters || []).forEach(function (ch) {
          (ch.sections || []).forEach(function (sec) {
            (sec.stars || []).forEach(function (s) {
              totalAll += 1;
              if (s.state === 'lit') cntLit += 1;
              else if (s.state === 'glimmer') cntGlim += 1;
              else if (s.state === 'dormant') cntDorm += 1;
              else cntDark += 1;
            });
          });
        });

        if (masteryListFilter === 'dormant' && cntDorm === 0) masteryListFilter = 'all';

        var filters = h('div.star-list-filters');
        var chipDefs = [
          { key: 'all', label: '全部', count: totalAll },
          { key: 'lit', label: '已点亮', count: cntLit },
          { key: 'glimmer', label: '微光', count: cntGlim },
          { key: 'dark', label: '未点亮', count: cntDark }
        ];
        if (cntDorm > 0) chipDefs.push({ key: 'dormant', label: '待建设', count: cntDorm });

        chipDefs.forEach(function (cd) {
          var isAct = masteryListFilter === cd.key;
          var kids = [];
          if (cd.key !== 'all') kids.push(h('span.star-dot.' + cd.key));
          kids.push(document.createTextNode(cd.label + ' ' + cd.count));
          filters.appendChild(h('button.star-list-chip' + (isAct ? '.active' : ''), {
            type: 'button',
            onClick: function () {
              masteryListFilter = cd.key;
              renderListBody();
            }
          }, kids));
        });

        var actDen = counts.active || (cntLit + cntGlim + cntDark);
        var pct = actDen > 0 ? Math.round(cntLit * 100 / actDen) : 0;
        filters.appendChild(h('span', '已点亮 ' + cntLit + ' / ' + actDen + '（' + pct + '%）'));
        listBody.appendChild(filters);

        var chaptersBox = h('div.star-list-chapters');
        var matchedTotal = 0;

        (data.chapters || []).forEach(function (ch) {
          var chMatch = q && String(ch.title || '').toLowerCase().indexOf(q) >= 0;
          var chRows = [];
          var chGlim = 0;
          (ch.sections || []).forEach(function (sec) {
            (sec.stars || []).forEach(function (s) {
              if (s.state === 'glimmer') chGlim += 1;
              if (masteryListFilter !== 'all' && s.state !== masteryListFilter) return;
              if (q && !chMatch) {
                var hitTitle = String(s.title || '').toLowerCase().indexOf(q) >= 0;
                var hitKid = String(s.kid || '').toLowerCase().indexOf(q) >= 0;
                var hitSec = String(sec.title || '').toLowerCase().indexOf(q) >= 0;
                if (!hitTitle && !hitKid && !hitSec) return;
              }
              chRows.push({ star: s, secTitle: sec.title });
            });
          });
          if ((q || masteryListFilter !== 'all') && !chRows.length) return;
          matchedTotal += chRows.length;

          var colKey = masterySubject + ':' + ch.id;
          var isCollapsed = !q && !!masteryListCollapsed[colKey];
          var card = h('div.star-list-card' + (isCollapsed ? '.collapsed' : ''));

          var chAct = ch.counts.active || 0;
          var chLit = ch.counts.lit || 0;
          var litPct = chAct > 0 ? (chLit * 100 / chAct) : 0;
          var glimPct = chAct > 0 ? (chGlim * 100 / chAct) : 0;

          var arrowEl = h('span', { style: 'font-size:11px;color:var(--text-3);margin-right:6px' }, isCollapsed ? '▸' : '▾');
          var headBtn = h('button.star-list-card-head', {
            type: 'button',
            'aria-expanded': isCollapsed ? 'false' : 'true',
            onClick: function () {
              masteryListCollapsed[colKey] = !masteryListCollapsed[colKey];
              var nowCol = !!masteryListCollapsed[colKey];
              if (nowCol) card.classList.add('collapsed');
              else card.classList.remove('collapsed');
              arrowEl.textContent = nowCol ? '▸' : '▾';
              headBtn.setAttribute('aria-expanded', nowCol ? 'false' : 'true');
            }
          }, [
            h('span', { style: 'display:flex;align-items:center;min-width:0' }, [
              arrowEl,
              h('span', { style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap' },
                (ch.counts.complete ? '✦ ' : '') + ch.title)
            ]),
            h('div.star-list-progress', [
              h('span', chAct > 0 ? (chLit + '/' + chAct) : '待建设'),
              h('div.star-ch-bar', [
                h('div.star-ch-bar-lit', { style: 'width:' + litPct.toFixed(1) + '%' }),
                h('div.star-ch-bar-glim', { style: 'width:' + glimPct.toFixed(1) + '%' })
              ])
            ])
          ]);
          card.appendChild(headBtn);

          var rowsWrap = h('div.star-list-rows');
          if (!chRows.length) {
            rowsWrap.appendChild(h('div.star-list-row', [LP('本专题暂无匹配课程。', 'hint')]));
          } else {
            chRows.forEach(function (entry) {
              var s = entry.star;
              var lState = Mastery.learningState(masterySubject, s.kid);
              var badgeText = '未点亮';
              var badgeCls = '';
              if (s.state === 'lit') {
                badgeText = (s.accuracy != null ? s.accuracy + '% · ' : '') + '已点亮';
                badgeCls = '.lit';
              } else if (s.state === 'glimmer') {
                badgeText = s.accuracy != null ? ('微光 · ' + s.accuracy + '%') : '微光';
                badgeCls = '.glimmer';
              } else if (s.state === 'dormant') {
                badgeText = '待建设';
              }

              var evNode = s.active
                ? h('div.star-list-ev', [
                    h('div.star-seg-bar', [
                      h('span.star-seg' + (s.samples >= 1 ? '.filled' : '')),
                      h('span.star-seg' + (s.samples >= 2 ? '.filled' : ''))
                    ]),
                    h('span', s.samples + '/2')
                  ])
                : h('div.star-list-ev', [h('span', '待建设')]);

              var actLabel = s.state === 'lit' ? '去巩固' : (s.active ? '去点亮' : '查看');
              var actCls = 'button.star-list-action' + ((s.state === 'glimmer' || s.state === 'dark') ? '.gold' : '');

              rowsWrap.appendChild(h('div.star-list-row', [
                h('span.star-dot.' + s.state),
                h('div', [
                  h('div', { style: 'font-size:13.5px;font-weight:600;color:var(--text)' }, s.title),
                  h('div', { style: 'font-size:11.5px;color:var(--text-3);margin-top:2px' },
                    s.kid + (entry.secTitle ? ' · ' + entry.secTitle : '') + ' · 学习状态：' + lState)
                ]),
                evNode,
                h('span.star-list-badge' + badgeCls, badgeText),
                h(actCls, {
                  type: 'button',
                  onClick: function () { LearningUI.openCourse(masterySubject, s.kid); }
                }, actLabel)
              ]));
            });
          }
          card.appendChild(rowsWrap);
          chaptersBox.appendChild(card);
        });

        if (!matchedTotal && (q || masteryListFilter !== 'all')) {
          chaptersBox.appendChild(UI.card('没有匹配的知识点', null, LP('可清除搜索词或切换状态筛选。', 'hint')));
        }
        listBody.appendChild(chaptersBox);
        listBody.appendChild(LP('「学习状态」来自进度与复习队列，「客观证据」来自首次独立作答，两者分开看；证据不足不显示掌握等级。', 'hint'));
      }

      if (global.StarMapView && StarMapView.renderCommandBar) {
        wrap.appendChild(StarMapView.renderCommandBar({
          view: 'list',
          subject: masterySubject,
          searchText: masteryListSearch,
          showSearchPop: false,
          onSubject: function (sid) {
            masterySubject = sid;
            if (StarMapView.setSubject) StarMapView.setSubject(sid);
            App.rerender();
          },
          onSearch: function (text) {
            masteryListSearch = text;
            renderListBody();
          },
          onToggleView: function () {
            var ui = Store.get().ui;
            ui.masteryView = 'star';
            if (StarMapView.setSubject) StarMapView.setSubject(masterySubject);
            Store.save();
            App.rerender();
          }
        }));
      } else {
        wrap.appendChild(h('div.btn-row', [LB('返回学习记录', function () { App.go('records'); })]));
      }

      renderListBody();
      wrap.appendChild(listBody);
      return wrap;
    }
  };

  /* ======================================================================
     Review Queue（§11）
     ====================================================================== */
  Pages.review = {
    title: 'Review Queue',
    sub: function () { return '自评间隔复习：0 / 1 / 3 / 7 / 14 / 30 / 60 天；用于安排复习，不计入独立答题正确率。'; },
    render: function () {
      var S = Store.get();
      var stats = Engine.reviewStats();
      var iv = Engine.intervals();
      var wrap = h('div.grid');

      wrap.appendChild(h('div.grid.g4', [
        UI.kpi('队列总数', stats.total + ' 项', '知识点 + 错题'),
        UI.kpi('今日到期', stats.due + ' 项', '优先完成', stats.due > 0 ? 'warn' : 'ok'),
        UI.kpi('自评稳定', stats.mastered + ' 项', '复习间隔已延长'),
        UI.kpi('强化训练', stats.reinforcement + ' 项', '连续错误触发', stats.reinforcement > 0 ? 'bad' : '')
      ]));

      wrap.appendChild(UI.card('间隔规则（§11）', '按自评安排：已理解延长、不稳定保持、错误缩短、连续错误进入强化',
        h('div', [
          h('div.inline', iv.map(function (n, i) {
            return h('span', [
              UI.badge('第 ' + i + ' 档：' + n + ' 天', i === 0 ? 'accent' : ''),
              i < iv.length - 1 ? h('span.hint', { text: ' → ' }) : null
            ]);
          })),
          h('div.hint', { style: { marginTop: '8px' },
            text: '自评规则：已理解（q≥4）延长间隔；不稳定（q=3）保持；错误（q≤2）缩短；连续错误 ≥2 次 → 状态变为 REINFORCEMENT 强化训练。' })
        ])));

      /* 手动添加 */
      var tNew = UI.input('', { placeholder: '如：非谓语动词——分词作状语 / book 熟词生义' });
      var mNew = UI.select([{ value: '', label: '选择模块' }].concat(COURSE.modules.map(function (m) { return { value: m.id, label: m.id + ' ' + m.nameCn }; })), '');
      wrap.appendChild(UI.card('手动加入复习队列', null, h('div', [
        h('div.grid.g2', [UI.field('知识点 / 内容', tNew), UI.field('模块', mNew)]),
        h('div.btn-row', [h('button.btn.primary', { text: '加入队列（今天复习）', onclick: function () {
          if (!tNew.value.trim()) { UI.toast('请填写内容'); return; }
          Engine.addReview({ kind: 'knowledge', title: tNew.value.trim(), module: mNew.value, intervalIdx: 0, state: 'LEARNING' });
          tNew.value = ''; UI.toast('已加入复习队列'); global.App.rerender();
        } })])
      ])));

      /* 今日到期 */
      var due = Engine.dueReviews();
      wrap.appendChild(UI.card('今日到期（' + due.length + '）', '按「自评已理解 / 不稳定 / 又错了」记录，系统自动排下一次',
        due.length ? h('div', due.map(function (r) {
          var ivDay = iv[r.intervalIdx] || 1;
          return h('div', { style: { borderBottom: '1px solid var(--border)', padding: '9px 0' } }, [
            h('div.inline', [
              r.module ? UI.badge(r.module, 'accent') : null,
              UI.badge(r.state, r.state === 'REINFORCEMENT' ? 'bad' : (r.state === 'MASTERED' ? 'ok' : 'warn')),
              h('b', { style: { fontSize: '13px' }, text: r.title || '(未命名)' }),
              h('span', { style: { flex: '1' } }),
              h('span.hint', { text: '第 ' + r.intervalIdx + ' 档 · ' + ivDay + ' 天 · 到期 ' + r.dueDate })
            ]),
            h('div.btn-row', { style: { marginTop: '6px' } }, [
              h('button.btn.sm.primary', { text: '自评已理解', onclick: function () { Engine.gradeReview(r.id, 5); UI.toast('已记录自评理解，间隔延长'); global.App.rerender(); } }),
              h('button.btn.sm', { text: '不稳定', onclick: function () { Engine.gradeReview(r.id, 3); UI.toast('保持间隔'); global.App.rerender(); } }),
              h('button.btn.sm.danger', { text: '又错了', onclick: function () { Engine.gradeReview(r.id, 1); UI.toast('间隔缩短'); global.App.rerender(); } })
            ])
          ]);
        })) : UI.empty('✓', '今日没有到期复习项', '踏实学新内容，或提前复习下面「即将到期」的项目。')));

      /* 即将到期 + 全部 */
      var up = Engine.upcomingReviews(14);
      wrap.appendChild(UI.card('即将到期（14 天内）', up.length + ' 项', up.length
        ? UI.table(['内容', '模块', '到期', '档位', '自评状态'], up.map(function (r) {
            return [r.title || '—', r.module || '—', r.dueDate, '第 ' + r.intervalIdx + ' 档',
                    UI.badge(r.state, r.state === 'REINFORCEMENT' ? 'bad' : '')];
          }))
        : UI.empty('○', '14 天内无到期项')));

      var allQ = S.reviewQueue.slice().sort(function (a, b) { return a.dueDate < b.dueDate ? -1 : 1; });
      wrap.appendChild(UI.card('全部复习项', allQ.length + ' 项', allQ.length
        ? UI.table(['内容', '模块', '加入', '到期', '档位', '自评状态', '操作'], allQ.map(function (r) {
            return [r.title || '—', r.module || '—', r.addedDate, r.dueDate, '第 ' + r.intervalIdx + ' 档',
                    UI.badge(r.state, r.state === 'REINFORCEMENT' ? 'bad' : (r.state === 'MASTERED' ? 'ok' : '')),
                    h('div.inline', [
                      h('button.btn.sm', { text: '自评已理解（延长间隔）', onclick: function () { Engine.gradeReview(r.id, 5); global.App.rerender(); } }),
                      h('button.btn.sm.danger', { text: '删除', onclick: function () {
                        var SS = Store.get(); SS.reviewQueue = SS.reviewQueue.filter(function (x) { return x.id !== r.id; });
                        Store.save(); UI.toast('已删除'); global.App.rerender();
                      } })
                    ])];
          }))
        : UI.empty('↻', '复习队列为空', '学习新知识点、记录错题时会自动入队。')));
      return wrap;
    }
  };

  /* ======================================================================
     Tests（§16）
     ====================================================================== */
  Pages.tests = {
    title: 'Tests',
    sub: function () { return '阶段测试 / 模考 / 周自测 · 通过标准提前定义，未达标进入补救'; },
    render: function () {
      var S = Store.get();
      var wrap = h('div.grid');

      /* --- 录入 --- */
      var typeSel = UI.select([
        { value: 'weekly', label: '周自测' }, { value: 'stage', label: '阶段测试' },
        { value: 'mock', label: '全真模考' }, { value: 'practice', label: '单题型 / 练习卷' }
      ], 'weekly');
      var nameIn = UI.input('', { placeholder: '如：W8 周自测 / Phase 1 阶段测试 / 模考第 3 次' });
      var dateIn = UI.input(Engine.today().date, { type: 'date' });
      var f = {};
      [['listening', '听力 /30'], ['reading', '阅读（含七选五）/50'], ['cloze', '完形 /15'],
       ['filling', '语法填空 /15'], ['writing', '写作 /40']].forEach(function (x) {
        f[x[0]] = UI.input('', { type: 'number', step: '0.5', placeholder: '' });
      });
      var tObj = UI.input('', { type: 'number', placeholder: '各项齐全时自动算' });
      var passIn = UI.select([{ value: '', label: '自动判定' }, { value: '1', label: '手动：达标' }, { value: '0', label: '手动：未达标' }], '');
      var noteIn = UI.h('textarea', { placeholder: '备注：失分点、时间分配、状态' });

      wrap.appendChild(UI.card('录入测试成绩', '客观题 = 听力 + 阅读 + 完形 + 语法填空（满分 110）；总分 = 客观题 + 写作。未录入项留空，不计为 0；四项客观题齐全才合计，客观题和写作齐全才算总分。', h('div', [
        h('div.grid.g2', [
          UI.field('类型', typeSel), UI.field('名称', nameIn), UI.field('日期', dateIn)
        ]),
        h('div.grid.g4', Object.keys(f).map(function (k) {
          var label = { listening: '听力 /30', reading: '阅读 /50', cloze: '完形 /15', filling: '语法填空 /15', writing: '写作 /40' }[k];
          return UI.field(label, f[k]);
        })),
        h('div.grid.g2', [
          UI.field('总分 /150（可选）', tObj), UI.field('达标判定', passIn)
        ]),
        UI.field('备注', noteIn),
        h('div.btn-row', [
          h('button.btn.primary', { text: '保存测试记录', onclick: function () {
            var sc = {};
            Object.keys(f).forEach(function (k) { sc[k] = f[k].value === '' ? null : +f[k].value; });
            if (tObj.value !== '') sc.total = +tObj.value;
            var rec = Engine.addTest({
              type: typeSel.value, name: nameIn.value.trim() || typeSel.value, date: dateIn.value,
              scores: sc, note: noteIn.value.trim(),
              pass: passIn.value === '' ? null : passIn.value === '1'
            });
            Engine.recomputeSkills();
            UI.toast('已保存：总分 ' + (rec.scores.total != null ? rec.scores.total : '—') + ' /150');
            global.App.rerender();
          } }),
          h('button.btn', { text: '一键填入 Phase 1 阶段测试', onclick: function () {
            typeSel.value = 'stage'; nameIn.value = 'Phase 1 阶段测试（语法填空 + 应用文）';
            UI.toast('已填入阶段测试模板，请补成绩');
          } })
        ])
      ])));

      /* --- 阶段通过标准 --- */
      wrap.appendChild(UI.card('阶段通过标准（§16）', '测试必须检查：知识掌握 / 实际应用 / 迁移能力 / 速度 / 稳定性',
        UI.table(['Phase', '阶段', '检测', '通过标准', '补救'], COURSE.phases.map(function (p) {
          return [p.id, p.nameCn, p.assessment, p.passing, h('span.hint', { style: { fontSize: '12px' }, text: p.remediation })];
        }))));

      /* --- 趋势 --- */
      var tr = Engine.testTrend();
      wrap.appendChild(UI.card('成绩趋势', tr.length ? tr.length + ' 次记录' : '',
        tr.length ? UI.lineChart({ height: 200, min: 70, max: 140, target: Store.get().settings.targetScore,
          xLabels: tr.map(function (x) { return Engine.fmtDate(x.date); }),
          series: [
            { name: '总分', color: 'var(--accent)', points: tr.map(function (x) { return { value: x.total }; }) },
            { name: '客观题', color: 'var(--ok)', points: tr.map(function (x) { return { value: x.objective }; }) },
            { name: '写作', color: 'var(--warn)', points: tr.map(function (x) { return { value: x.writing }; }) }
          ] }) : UI.empty('✓', '还没有测试记录', '录入后这里显示总分 / 客观题 / 写作三条曲线。')));

      /* --- 列表 --- */
      wrap.appendChild(UI.card('测试记录', S.tests.length + ' 条', S.tests.length
        ? UI.table(['日期', '类型', '名称', '听力', '阅读', '完形', '语法', '客观', '写作', '总分', '判定', '操作'],
            S.tests.slice().reverse().map(function (t) {
              var s = t.scores || {};
              var typeName = { weekly: '周自测', stage: '阶段测试', mock: '全真模考', practice: '练习' }[t.type] || t.type;
              return [t.date, UI.badge(typeName, t.type === 'mock' ? 'accent' : (t.type === 'stage' ? 'warn' : '')),
                      t.name || '—', s.listening, s.reading, s.cloze, s.filling, s.objective, s.writing,
                      h('b', { text: s.total == null ? '—' : s.total }),
                      t.pass === null ? UI.badge('未判定', '') : (t.pass ? UI.badge('达标', 'ok') : UI.badge('未达标', 'bad')),
                      h('button.btn.sm.danger', { text: '删除', onclick: function () {
                        Engine.removeTest(t.id); UI.toast('已删除'); global.App.rerender();
                      } })];
            }))
        : UI.empty('○', '暂无测试记录')));

      /* --- 补救 --- */
      var fails = S.tests.filter(function (t) { return t.pass === false; });
      if (fails.length) {
        wrap.appendChild(UI.card('Remediation Mode（§17）', '未达标不宣布失败、也不推翻计划，只做局部调整',
          h('div', fails.map(function (t) {
            return h('div', { style: { marginBottom: '9px' } }, [
              h('div.inline', [UI.badge('未达标', 'bad'), h('b', { text: t.date + ' ' + (t.name || t.type) }),
                h('span.hint', { text: '总分 ' + t.scores.total + (t.target && t.target.total ? ' / 目标 ' + t.target.total : '') })]),
              h('div.hint', { text: t.remediation || '仅针对问题进行局部调整：对应 Unit 加练 + 缩短复习周期，不重新生成整个学习计划。' }),
              h('div.btn-row', { style: { marginTop: '5px' } }, [
                h('button.btn.sm.primary', { text: '登记为 Level 2 局部调整', onclick: function () {
                  Engine.addChange({ level: 2, title: '测试未达标的局部补救', reason: (t.name || t.type) + ' 总分 ' + t.scores.total + ' 未达标',
                    newPlan: '未来 7 天为对应弱项增加 15–20 分钟专项 + 缩短复习周期',
                    evidence: '测试记录 ' + t.id + '（' + t.date + '）', impact: '后方单元顺延 ≤1 天' });
                  UI.toast('已登记到 Change Log'); global.App.go('changelog');
                } })
              ])
            ]);
          }))));
      }
      return wrap;
    }
  };
})(window);
