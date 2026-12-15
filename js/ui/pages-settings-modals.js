/* ==========================================================================
   pages-settings-modals.js — 设置页弹窗子模块（TD-04 垂直拆分）
   职责：备份恢复弹窗（合并/替换）、清空确认弹窗、学生档案、数据来源登记、
   今日报告与计划校验、模拟日期调试弹窗。零外部依赖，严格 ES5 IIFE。
   ========================================================================== */
(function (global) {
  'use strict';

  function todayLocalDateStr() {
    var d = new Date();
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  function flushBeforeDestructive(opts) {
    if (opts && typeof opts.flushPending === 'function') {
      try { opts.flushPending(); } catch (e) {}
    } else if (global.PageLifecycle && typeof PageLifecycle.flushAllDrafts === 'function') {
      PageLifecycle.flushAllDrafts();
    }
  }

  function openRestoreModal(fileText, fileName, opts) {
    var h = UI.h;
    var mergePrev, replacePrev;
    try {
      mergePrev = Store.previewImport(fileText, 'merge');
      replacePrev = Store.previewImport(fileText, 'replace');
    } catch (e) {
      UI.toast('无法读取备份：' + (e && e.message || '格式错误'), 6000);
      return;
    }

    var mode = 'merge';
    var nextData = replacePrev.next || {};
    var lessonCount = Object.keys(nextData.lessons || {}).length;
    var progressCount = 0;
    Object.keys(nextData.progress || {}).forEach(function (sid) {
      progressCount += Object.keys(nextData.progress[sid] || {}).length;
    });
    var attemptCount = (nextData.attempts || []).length + (nextData.question_attempts || []).length;
    var wrongCount = (nextData.wrongQuestions || []).length;
    var conflicts = mergePrev.conflicts || [];

    var filePill = h('div.set-restore-file', [
      h('span.set-mono.set-restore-filename', { text: fileName || 'backup.json' }),
      h('button.btn.sm', {
        type: 'button',
        text: '更换文件',
        onclick: function () {
          UI.pickFile(function (nextText, nextName) {
            openRestoreModal(nextText, nextName, opts);
          });
        }
      })
    ]);

    var summaryLines = [
      h('div.set-restore-meta', {
        text: '备份内容：' + (progressCount || lessonCount) + ' 节课程记录 · ' + attemptCount + ' 次作答 · ' + wrongCount + ' 道错题'
      }),
      conflicts.length ? h('div.set-restore-conflict', {
        text: '与本机重复的记录 ' + conflicts.length + ' 条（合并时自动保留本机版本）'
      }) : h('div.hint', { text: '未发现记录冲突，可直接合入本机数据。' })
    ];

    var restoreBusy = false;
    var confirmBtn = h('button.btn.primary', {
      type: 'button',
      text: '确认合并',
      onclick: function () {
        if (restoreBusy) return;
        flushBeforeDestructive(opts);
        try {
          var doneMsg;
          if (mode === 'merge') {
            Store.importJSON(fileText, 'merge', 'keep-local');
            doneMsg = '合并完成：' + (fileName || '备份');
          } else {
            var today = todayLocalDateStr();
            UI.download('gk-before-replace-' + today + '.json', Store.exportJSON());
            Store.importJSON(fileText, 'replace');
            doneMsg = '已导出当前数据并替换为：' + (fileName || '备份');
          }
          var st = typeof Store.saveStatus === 'function' ? Store.saveStatus() : { ok: true, pending: false };
          if (st && st.ok === false) {
            UI.toast('恢复失败：' + (st.error || '数据尚未保存到本机存储'), 6000);
            return;
          }
          if (st && st.pending && typeof Store.flush === 'function') {
            restoreBusy = true;
            confirmBtn.disabled = true;
            if (cancelBtn) cancelBtn.disabled = true;
            confirmBtn.textContent = '正在保存…';
            Store.flush().then(function (saved) {
              restoreBusy = false;
              if (!saved || !saved.ok || saved.pending) {
                if (confirmBtn.isConnected !== false) {
                  confirmBtn.disabled = false;
                  if (cancelBtn) cancelBtn.disabled = false;
                  syncChoices();
                }
                UI.toast('恢复暂未落盘：' + ((saved && saved.error) || '请重试'), 6000);
                return;
              }
              if (confirmBtn.isConnected !== false) {
                UI.closeModal();
                UI.toast(doneMsg);
                global.App.rerender();
              }
            }).catch(function (err) {
              restoreBusy = false;
              if (confirmBtn.isConnected !== false) {
                confirmBtn.disabled = false;
                if (cancelBtn) cancelBtn.disabled = false;
                syncChoices();
              }
              UI.toast('恢复失败：' + (err && err.message || err), 6000);
            });
            return;
          }
          UI.closeModal();
          UI.toast(doneMsg);
          global.App.rerender();
        } catch (err) {
          restoreBusy = false;
          if (confirmBtn.isConnected !== false) {
            confirmBtn.disabled = false;
            if (cancelBtn) cancelBtn.disabled = false;
            syncChoices();
          }
          UI.toast('恢复失败：' + (err && err.message || err), 6000);
        }
      }
    });

    var cancelBtn = h('button.btn', {
      type: 'button',
      text: '取消',
      onclick: UI.closeModal
    });

    function makeChoice(val, title, desc, subDesc, checked) {
      var radio = h('input', {
        type: 'radio',
        name: 'setRestoreMode',
        value: val,
        checked: checked,
        onchange: function () {
          if (!this.checked) return;
          mode = val;
          syncChoices();
        }
      });
      var card = h('label.set-choice-card' + (checked ? '.is-selected' : ''), [
        radio,
        h('span.set-choice-body', [
          h('strong.set-choice-title', { text: title }),
          h('span.set-choice-desc', { text: desc }),
          h('span.set-choice-sub' + (val === 'replace' ? '.is-warn' : ''), { text: subDesc })
        ])
      ]);
      return { val: val, card: card, radio: radio };
    }

    var optMerge = makeChoice(
      'merge',
      '合并（推荐）',
      '保留本机全部记录，补入备份中的新记录',
      conflicts.length ? ('重复的 ' + conflicts.length + ' 条保留本机版本') : '不会覆盖本机已有学习记录',
      true
    );
    var optReplace = makeChoice(
      'replace',
      '替换',
      '用备份覆盖本机全部学习记录',
      '执行前自动导出一份当前数据，可随时找回',
      false
    );

    function syncChoices() {
      optMerge.card.classList.toggle('is-selected', mode === 'merge');
      optReplace.card.classList.toggle('is-selected', mode === 'replace');
      confirmBtn.textContent = mode === 'merge' ? '确认合并' : '导出当前并替换';
      confirmBtn.className = 'btn ' + (mode === 'merge' ? 'primary' : 'danger');
    }

    var body = h('div.set-restore-modal', [
      filePill,
      h('div.set-restore-summary', summaryLines),
      h('fieldset.set-choice-group', [
        h('legend.nav-sr-only', { text: '选择恢复方式' }),
        optMerge.card,
        optReplace.card
      ]),
      h('div.btn-row.set-modal-actions', [cancelBtn, confirmBtn])
    ]);

    UI.modal('从备份恢复', body);
    setTimeout(function () { if (optMerge.radio.focus) optMerge.radio.focus(); }, 0);
  }

  function openClearDataModal(opts) {
    var h = UI.h;
    var clearBusy = false;
    var cancelBtn = h('button.btn', { type: 'button', text: '取消', autofocus: true, onclick: UI.closeModal });
    var exportBtn = h('button.btn.primary', {
      type: 'button',
      text: '先导出备份',
      onclick: function () {
        UI.download('gk-five-subjects-backup-' + todayLocalDateStr() + '.json', Store.exportJSON());
        UI.toast('已导出当前备份');
      }
    });
    var clearBtn = h('button.btn.danger', {
      type: 'button',
      text: '确认清空',
      onclick: function () {
        if (clearBusy) return;
        flushBeforeDestructive(opts);
        try {
          Store.resetAll();
          var st = typeof Store.saveStatus === 'function' ? Store.saveStatus() : { ok: true, pending: false };
          if (st && st.ok === false) {
            UI.toast('清空失败：' + (st.error || '数据尚未保存到本机存储'), 6000);
            return;
          }
          if (st && st.pending && typeof Store.flush === 'function') {
            clearBusy = true;
            clearBtn.disabled = true;
            cancelBtn.disabled = true;
            exportBtn.disabled = true;
            clearBtn.textContent = '正在清空…';
            Store.flush().then(function (saved) {
              clearBusy = false;
              if (!saved || !saved.ok || saved.pending) {
                if (clearBtn.isConnected !== false) {
                  clearBtn.disabled = false;
                  cancelBtn.disabled = false;
                  exportBtn.disabled = false;
                  clearBtn.textContent = '确认清空';
                }
                UI.toast('清空暂未落盘：' + ((saved && saved.error) || '请重试'), 6000);
                return;
              }
              if (clearBtn.isConnected !== false) {
                UI.closeModal();
                UI.toast('已清空全部学习记录');
                global.App.rerender();
              }
            }).catch(function (err) {
              clearBusy = false;
              if (clearBtn.isConnected !== false) {
                clearBtn.disabled = false;
                cancelBtn.disabled = false;
                exportBtn.disabled = false;
                clearBtn.textContent = '确认清空';
              }
              UI.toast('清空失败：' + (err && err.message || err), 6000);
            });
            return;
          }
          UI.closeModal();
          UI.toast('已清空全部学习记录');
          global.App.rerender();
        } catch (err) {
          clearBusy = false;
          if (clearBtn.isConnected !== false) {
            clearBtn.disabled = false;
            cancelBtn.disabled = false;
            exportBtn.disabled = false;
            clearBtn.textContent = '确认清空';
          }
          UI.toast('清空失败：' + (err && err.message || err), 6000);
        }
      }
    });
    UI.modal('确认清空所有数据', h('div.set-clear-modal', [
      h('p', { text: '将删除全部学习记录（错题、测试、打卡、进度、语文训练与变更记录），且不可恢复。' }),
      h('p.hint', { text: '建议先点「先导出备份」保存一份 JSON 到电脑。' }),
      h('div.btn-row.set-modal-actions', [exportBtn, cancelBtn, clearBtn])
    ]), false);
    setTimeout(function () { if (cancelBtn.focus) cancelBtn.focus(); }, 0);
  }

  function openProfileModal() {
    var h = UI.h;
    var S = Store.get();
    var P = Object.assign({}, (global.COURSE && COURSE.studentProfile) || {}, S.profile || {});
    var defaults = (global.COURSE && COURSE.studentProfile && COURSE.studentProfile.defaults) || [];
    var fieldsDef = [
      ['省份', 'province'], ['城市', 'city'],
      ['高考模式', 'examMode'], ['年级', 'grade'],
      ['最近一次考试', 'lastExamNote'], ['教材', 'textbook'],
      ['单词书 / 词汇来源', 'vocabSource'], ['当前词汇量', 'vocabSize'],
      ['阅读水平', 'readingLevel'], ['语法水平', 'grammarLevel'],
      ['写作水平', 'writingLevel'], ['听力情况', 'listeningLevel'],
      ['第一轮复习完成', 'firstRoundDone'], ['最大学习困难', 'biggestDifficulty']
    ];
    var pf = {};
    var grid = h('div.grid.g2', fieldsDef.map(function (pair) {
      var label = pair[0], key = pair[1];
      pf[key] = UI.input(P[key]);
      var suffix = defaults.indexOf(key) >= 0 ? '（[DEFAULT] 待修正）' : '';
      return UI.field(label + suffix, pf[key]);
    }));
    UI.modal('学生档案（旧版英语诊断）', h('div', [
      h('p.hint', { style: { marginBottom: '12px' }, text: '本版保留的旧版英语档案字段；考试日期和卷型待官方信息核验。' }),
      grid,
      h('div.btn-row.set-modal-actions', [
        h('button.btn', { type: 'button', text: '取消', onclick: UI.closeModal }),
        h('button.btn.primary', {
          type: 'button',
          text: '保存档案',
          onclick: function () {
            var o = {};
            Object.keys(pf).forEach(function (k) { o[k] = pf[k].value; });
            S.profile = Object.assign(S.profile || {}, o);
            Store.save(true);
            UI.closeModal();
            UI.toast('档案已保存');
          }
        })
      ])
    ]));
  }

  function openSourcesModal() {
    var h = UI.h;
    var sources = (global.COURSE && COURSE.sources) || [];
    var thead = h('thead', [
      h('tr', ['ID', '标题', '日期', '地区', '主题', '适用', '备注'].map(function (c) {
        return h('th', { scope: 'col', text: c });
      }))
    ]);
    var tbody = h('tbody', sources.map(function (s) {
      return h('tr', [
        h('td', h('b', { text: s.id })),
        h('td', s.title || '—'),
        h('td', s.date || '—'),
        h('td', s.region || '—'),
        h('td', s.topic || '—'),
        h('td', s.applicable ? UI.badge('适用', 'ok') : UI.badge('UNVERIFIED', 'bad')),
        h('td', h('span.hint', { text: s.note || '—' }))
      ]);
    }));
    UI.modal('数据来源登记（§35）', h('div', [
      h('p.hint', { style: { marginBottom: '10px' }, text: '重要考试信息注明来源和年份；无法确认的标 UNVERIFIED。' }),
      h('div.table-wrap', [h('table', [thead, tbody])])
    ]));
  }

  function openDiagnosticsModal() {
    var h = UI.h;
    var pre = h('pre.report', { text: Engine.dailyReport(Engine.todayNum()) });
    var tabDaily = h('button.nav-seg-btn.is-active', { type: 'button', 'aria-pressed': 'true', text: '今日报告' });
    var tabAudit = h('button.nav-seg-btn', { type: 'button', 'aria-pressed': 'false', text: '计划校验' });

    function switchTab(next) {
      tabDaily.classList.toggle('is-active', next === 'daily');
      tabDaily.setAttribute('aria-pressed', next === 'daily' ? 'true' : 'false');
      tabAudit.classList.toggle('is-active', next === 'audit');
      tabAudit.setAttribute('aria-pressed', next === 'audit' ? 'true' : 'false');
      pre.textContent = next === 'daily'
        ? Engine.dailyReport(Engine.todayNum())
        : JSON.stringify(Engine.planAudit(), null, 2);
    }
    tabDaily.onclick = function () { switchTab('daily'); };
    tabAudit.onclick = function () { switchTab('audit'); };

    UI.modal('今日报告与计划校验', h('div', [
      h('div.nav-seg', { style: { marginBottom: '12px' } }, [tabDaily, tabAudit]),
      pre
    ]));
  }

  function openDebugDayModal() {
    var h = UI.h;
    var S = Store.get();
    var ovIn = UI.input(S.settings.todayOverride, {
      type: 'number',
      min: 1,
      placeholder: '留空 = 使用真实日期'
    });
    UI.modal('调试：模拟「今天」日期', h('div', [
      h('p.hint', { style: { marginBottom: '12px' }, text: '仅用于调试旧版英语每日课程视角；平时请保持留空以使用真实日期。' }),
      UI.field('模拟第几天（留空 = 使用真实日期）', ovIn),
      h('div.btn-row.set-modal-actions', [
        h('button.btn', {
          type: 'button',
          text: '回到真实日期',
          onclick: function () {
            S.settings.todayOverride = '';
            Store.save(true);
            UI.closeModal();
            UI.toast('已回到真实日期');
            global.App.rerender();
          }
        }),
        h('button.btn.primary', {
          type: 'button',
          text: '应用',
          onclick: function () {
            var val = ovIn.value.trim();
            S.settings.todayOverride = val ? Number(val) : '';
            Store.save(true);
            UI.closeModal();
            UI.toast(S.settings.todayOverride ? ('已模拟为 Day ' + S.settings.todayOverride) : '已回到真实日期');
            global.App.rerender();
          }
        })
      ])
    ]));
    setTimeout(function () { if (ovIn.focus) ovIn.focus(); }, 0);
  }

  global.SettingsModals = {
    openRestoreModal: openRestoreModal,
    openClearDataModal: openClearDataModal,
    openProfileModal: openProfileModal,
    openSourcesModal: openSourcesModal,
    openDiagnosticsModal: openDiagnosticsModal,
    openDebugDayModal: openDebugDayModal
  };
})(window);
