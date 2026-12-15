/* ==========================================================================
   mobile-app.js — 手机端只读状态伴侣界面渲染与交互（原生 ES5 IIFE）
   包含两大核心板块：
     1. 今日完成情况（支持左右切换历史日期、兼顾计划内与计划外自学汇总）
     2. 五科课程目录总览（专题章节折叠树、搜索/筛选、单课学习状态抽屉）
   外加顶部同步栏（局域网一键拉取 + JSON 备份文件导入）。
   ========================================================================== */
(function (global) {
  'use strict';

  var E = global.MobileEngine;
  var doc = global.document;

  var ui = {
    tab: 'today',          // 'today' | 'courses'
    date: E.todayKey(),
    subject: 'english',
    search: '',
    statusFilter: 'all',   // 'all' | 'new' | 'started' | 'weak' | 'done' | 'deep'
    openChapters: {},      // { 'english:A': true }
    syncBusy: false
  };
  var syncSeq = 0;

  function h(tag, props, children) {
    var parts = tag.split('.');
    var el = doc.createElement(parts[0] || 'div');
    if (parts.length > 1) el.className = parts.slice(1).join(' ');
    if (props && typeof props === 'object' && !Array.isArray(props) && !(props instanceof global.Node)) {
      Object.keys(props).forEach(function (k) {
        var v = props[k];
        if (v == null) return;
        if (k === 'text') el.textContent = String(v);
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === 'disabled' || k === 'hidden') el[k] = !!v;
        else el.setAttribute(k, String(v));
      });
    } else {
      children = props;
    }
    if (children != null) {
      (Array.isArray(children) ? children : [children]).forEach(function (c) {
        if (c == null || c === false) return;
        el.appendChild(typeof c === 'string' || typeof c === 'number' ? doc.createTextNode(String(c)) : c);
      });
    }
    return el;
  }

  var toastTimer = null;
  function toast(msg, ms) {
    var el = doc.getElementById('toast');
    if (!el) return;
    el.textContent = String(msg || '');
    el.classList.add('is-show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, ms || 2600);
  }

  function statusMark(status) {
    var map = { done: '✓', started: '◐', weak: '!', new: '' };
    return h('span.status-mark.' + status, { text: map[status] || '' });
  }

  function subjPill(sid) {
    return h('span.subj-pill', { 'data-subject': sid, text: E.SUBJECT_NAMES[sid] || sid });
  }

  /* ---------------- 底部抽屉（单课状态 & 同步面板） ---------------- */
  function openSheet(contentEl) {
    var back = doc.getElementById('sheetBackdrop');
    var body = doc.getElementById('sheetBody');
    if (!back || !body) return;
    body.innerHTML = '';
    body.appendChild(contentEl);
    back.hidden = false;
  }

  function closeSheet() {
    var back = doc.getElementById('sheetBackdrop');
    if (back) back.hidden = true;
  }

  function openCourseSheet(sid, kid) {
    var d = E.courseDetail(sid, kid);
    if (!d) return;
    var l = d.lesson;
    var statusBadgeClass = d.status === 'done' ? 'ok' : d.status === 'weak' ? 'bad' : d.status === 'started' ? 'info' : '';
    var doneTime = d.completedAt ? E.formatDateTime(d.completedAt) : '尚未学完';
    var dueText = d.dueDate ? (d.isDue ? d.dueDate + '（已到期）' : d.dueDate) : '暂无安排';
    var reqText = d.requiredTotal ? (d.requiredDone + ' / ' + d.requiredTotal + ' 题') : '本课无必做题';
    var accText = d.objectiveTotal ? (d.objectiveCorrect + ' / ' + d.objectiveTotal + ' 题 (' + Math.round(d.objectiveCorrect / d.objectiveTotal * 100) + '%)') : '暂无客观作答';
    var selfCheckMap = { understood: '已理解', again: '还有疑惑', uncertain: '还有疑惑' };

    var historyNode = d.historyRounds.length > 1 ? h('div', { style: { marginTop: '10px' } }, [
      h('div.hint', { text: '历史轮次记录：', style: { marginBottom: '6px' } }),
      h('div.item-list', d.historyRounds.map(function (hr) {
        return h('div.item-row', [
          h('div.item-body', [
            h('div.item-title', { text: '第 ' + hr.round + ' 轮 · ' + (hr.completedAt ? '已完成' : '进行中') }),
            h('div.item-meta', [
              hr.completedAt ? h('span', { text: '完成：' + E.formatDateTime(hr.completedAt) }) : null,
              h('span', { text: '作答 ' + hr.answeredCount + ' 题' })
            ])
          ])
        ]);
      }))
    ]) : null;

    openSheet(h('div', [
      h('div.sheet-handle'),
      h('div.sheet-head', [
        h('div', [
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', flexWrap: 'wrap' } }, [
            subjPill(sid),
            h('span.badge.' + statusBadgeClass, { text: d.statusLabel }),
            l.isUnifiedV3 ? h('span.badge.accent', { text: '★ 深度精讲' }) : h('span.badge', { text: '旧版精讲' }),
            d.isDue ? h('span.badge.warn', { text: '待复习到期' }) : null
          ]),
          h('h3', { text: l.title, style: { margin: '0 0 2px', fontSize: '17px' } }),
          h('div.hint', { text: [l.moduleName, l.topic, l.id].filter(Boolean).join(' · ') })
        ]),
        h('button.sheet-close', { type: 'button', text: '×', 'aria-label': '关闭', onclick: closeSheet })
      ]),
      h('div.detail-grid', [
        h('div.detail-cell', [
          h('div.detail-cell-label', { text: '学习轮次' }),
          h('div.detail-cell-val', { text: '第 ' + d.round + ' 轮' + (d.selfCheck ? ' · ' + (selfCheckMap[d.selfCheck] || '') : '') })
        ]),
        h('div.detail-cell', [
          h('div.detail-cell-label', { text: '完成时间' }),
          h('div.detail-cell-val', { text: doneTime })
        ]),
        h('div.detail-cell', [
          h('div.detail-cell-label', { text: '必做练习进度' }),
          h('div.detail-cell-val', { text: reqText })
        ]),
        h('div.detail-cell', [
          h('div.detail-cell-label', { text: '下次复习日' }),
          h('div.detail-cell-val', { text: dueText, style: d.isDue ? { color: 'var(--warn)' } : null })
        ]),
        h('div.detail-cell', [
          h('div.detail-cell-label', { text: '本轮客观题正确' }),
          h('div.detail-cell-val', { text: accText })
        ]),
        h('div.detail-cell', [
          h('div.detail-cell-label', { text: '预计学习时长' }),
          h('div.detail-cell-val', { text: (l.estimatedMinutes || (sid === 'english' ? 15 : 20)) + ' 分钟' })
        ])
      ]),
      historyNode,
      h('p.hint', { text: '手机端为只读状态伴侣；查看讲义、推导和做题请使用电脑端。', style: { marginTop: '12px', marginBottom: '0' } })
    ]));
  }

  /* ---------------- 局域网与文件同步 ---------------- */
  function normalizeLanUrl(rawInput) {
    var s = String(rawInput || '').trim();
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
    s = s.replace(/\/+$/, '');
    // 如果只填了 IP 没有填端口，默认补 :8899
    if (/^http:\/\/[^/:]+$/i.test(s)) s += ':8899';
    return s;
  }

  function runLanSync(hostInput, statusNode, btnEl) {
    if (ui.syncBusy) return;
    var base = normalizeLanUrl(hostInput);
    if (!base) {
      statusNode.textContent = '请输入电脑端显示的局域网地址（例如 192.168.1.5:8899）';
      return;
    }
    E.setSavedLanHost(hostInput);
    var syncUrl = base + '/api/mobile/sync';
    var mySeq = ++syncSeq;
    var timeoutId = null;
    var ctrl = null;
    ui.syncBusy = true;
    if (btnEl) btnEl.disabled = true;
    statusNode.textContent = '正在连接 ' + base + ' 同步数据…';

    function clearSyncTimer() {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    }

    var settled = false;
    function handleSuccess(rawText) {
      if (settled || mySeq !== syncSeq) return;
      settled = true;
      clearSyncTimer();
      ui.syncBusy = false;
      if (btnEl) btnEl.disabled = false;
      var parsed;
      try { parsed = JSON.parse(rawText); }
      catch (e) { statusNode.textContent = '返回数据不是合法 JSON'; return; }
      if (parsed && parsed.ok === false) {
        statusNode.textContent = (parsed.error && parsed.error.message) || '电脑端暂未生成学习状态快照';
        return;
      }
      try {
        E.importData(parsed, 'lan');
        if (statusNode && statusNode.isConnected !== false) closeSheet();
        renderAll();
        var persisted = typeof E.lastSavePersisted === 'function' ? E.lastSavePersisted() : true;
        toast(persisted ? '已从电脑同步最新学习状态' : '已同步最新学习状态（本地缓存空间不足，刷新后需重新同步）', persisted ? 2600 : 4200);
      } catch (e) {
        statusNode.textContent = '导入失败：' + e.message;
      }
    }

    function handleFail(msg, invalidateSeq) {
      if (settled || mySeq !== syncSeq) return;
      settled = true;
      if (invalidateSeq) syncSeq += 1;
      clearSyncTimer();
      ui.syncBusy = false;
      if (btnEl) btnEl.disabled = false;
      statusNode.textContent = '连接失败：' + msg + '。请确认手机和电脑在同一 Wi-Fi，且电脑已打开桌面客户端。';
    }

    if (global.AndroidBridge && typeof global.AndroidBridge.fetchLanSync === 'function') {
      var reqId = 'lan-' + mySeq;
      if (!global.__androidLanSyncHandlers) global.__androidLanSyncHandlers = Object.create(null);
      global.__androidLanSyncHandlers[reqId] = { ok: handleSuccess, fail: handleFail, seq: mySeq };
      global.__androidLanSyncActiveId = reqId;
      global.__onAndroidLanSyncResult = function (ok, payloadOrErr, respReqId) {
        var targetId = (respReqId != null && String(respReqId) !== '') ? String(respReqId) : '';
        var entry = targetId ? global.__androidLanSyncHandlers[targetId] : null;
        if (!targetId) {
          // 兼容旧版 2 参 Android 壳：仅当当前活跃请求未被超时失效且没有并发旧请求残留时才接受
          var activeId = global.__androidLanSyncActiveId;
          entry = activeId ? global.__androidLanSyncHandlers[activeId] : null;
          if (!entry || entry.seq !== syncSeq || global.__androidLanSyncInFlightCount > 1) return;
          targetId = activeId;
        }
        if (!entry) return;
        delete global.__androidLanSyncHandlers[targetId];
        if (global.__androidLanSyncActiveId === targetId) global.__androidLanSyncActiveId = '';
        if (global.__androidLanSyncInFlightCount > 0) global.__androidLanSyncInFlightCount -= 1;
        if (ok) entry.ok(payloadOrErr);
        else entry.fail(payloadOrErr || '网络不可达', false);
      };
      global.__androidLanSyncInFlightCount = (global.__androidLanSyncInFlightCount || 0) + 1;
      timeoutId = setTimeout(function () {
        delete global.__androidLanSyncHandlers[reqId];
        if (global.__androidLanSyncActiveId === reqId) global.__androidLanSyncActiveId = '';
        handleFail('连接超时（20秒）', true);
      }, 20000);
      try {
        if (global.AndroidBridge.fetchLanSync.length >= 2) {
          global.AndroidBridge.fetchLanSync(syncUrl, reqId);
        } else {
          try { global.AndroidBridge.fetchLanSync(syncUrl, reqId); }
          catch (argErr) { global.AndroidBridge.fetchLanSync(syncUrl); }
        }
      } catch (e) {
        delete global.__androidLanSyncHandlers[reqId];
        if (global.__androidLanSyncActiveId === reqId) global.__androidLanSyncActiveId = '';
        if (global.__androidLanSyncInFlightCount > 0) global.__androidLanSyncInFlightCount -= 1;
        handleFail(e.message || '调用原生同步失败', true);
      }
      return;
    }

    if (typeof global.fetch === 'function') {
      var AbortCtor = typeof AbortController === 'function' ? AbortController : global.AbortController;
      if (typeof AbortCtor === 'function') ctrl = new AbortCtor();
      timeoutId = setTimeout(function () {
        if (ctrl) { try { ctrl.abort(); } catch (err) {} }
        handleFail('连接超时（15秒）', true);
      }, 15000);
      var fetchOpts = { cache: 'no-store' };
      if (ctrl) fetchOpts.signal = ctrl.signal;
      global.fetch(syncUrl, fetchOpts)
        .then(function (r) {
          return r.text().then(function (txt) {
            if (!r.ok && (!txt || txt.trim().charAt(0) !== '{')) {
              throw new Error('HTTP ' + r.status);
            }
            return txt;
          });
        })
        .then(handleSuccess)
        .catch(function (e) {
          if (e && e.name === 'AbortError') return;
          handleFail(e && e.message || '请求被拦截或超时');
        });
    } else {
      handleFail('当前环境不支持网络请求');
    }
  }

  function openSyncSheet() {
    var m = E.meta();
    var hostInput = h('input.search-input', {
      type: 'text',
      placeholder: '输入电脑局域网 IP，如 192.168.1.5:8899',
      value: E.getSavedLanHost(),
      style: { marginBottom: '8px' }
    });
    var statusText = h('div.hint', { text: '电脑端打开「设置与数据备份」可看到局域网 IP。', style: { marginTop: '6px' } });
    var lanBtn = h('button.btn.primary.block', {
      type: 'button',
      text: '立即从电脑同步（同一 Wi-Fi）',
      onclick: function () { runLanSync(hostInput.value, statusText, lanBtn); }
    });

    var fileInput = h('input', {
      type: 'file',
      accept: '.json,application/json',
      style: { display: 'none' },
      onchange: function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            E.importData(String(reader.result || ''), 'file');
            closeSheet();
            renderAll();
            var persisted = typeof E.lastSavePersisted === 'function' ? E.lastSavePersisted() : true;
            toast(persisted ? '已从文件恢复全部学习状态' : '已导入学习状态（本地缓存空间不足，刷新后需重新导入）', persisted ? 2600 : 4200);
          } catch (err) {
            toast('导入失败：' + err.message, 4000);
          }
        };
        reader.onerror = function () { toast('读取文件失败'); };
        reader.readAsText(file, 'utf-8');
      }
    });

    var fileBtn = h('button.btn.block', {
      type: 'button',
      text: '选择 JSON 备份 / 状态文件导入',
      onclick: function () { fileInput.click(); }
    });

    var clearBtn = m.hasSynced ? h('button.btn.block', {
      type: 'button',
      text: '清空手机本地缓存记录',
      style: { color: 'var(--bad)' },
      onclick: function () {
        E.clearData();
        closeSheet();
        renderAll();
        toast('已清空手机本地缓存');
      }
    }) : null;

    openSheet(h('div', [
      h('div.sheet-handle'),
      h('div.sheet-head', [
        h('div', [
          h('h3', { text: '同步电脑端学习状态', style: { margin: '0 0 2px', fontSize: '17px' } }),
          h('div.hint', {
            text: m.hasSynced
              ? ('上次同步：' + E.formatDateTime(m.syncedAt) + '（' + (m.source === 'lan' ? '局域网' : '文件导入') + '）')
              : '手机端暂无电脑同步记录'
          })
        ]),
        h('button.sheet-close', { type: 'button', text: '×', 'aria-label': '关闭', onclick: closeSheet })
      ]),
      h('div.form-block', [
        h('h4', { text: '方式一：同一 Wi-Fi 局域网一键同步' }),
        hostInput,
        lanBtn,
        statusText
      ]),
      h('div.form-block', [
        h('h4', { text: '方式二：导入 JSON 备份文件（出门离线可用）' }),
        h('p.hint', { text: '支持电脑端「Export Data（导出 JSON）」完整备份或「导出手机轻量状态 JSON」。', style: { marginTop: '0', marginBottom: '8px' } }),
        fileInput,
        fileBtn
      ]),
      clearBtn
    ]));
  }

  /* ---------------- 板块 1：今日完成情况（含历史按日回看） ---------------- */
  function renderTodayPage() {
    var today = E.todayKey();
    var sum = E.daySummary(ui.date);
    var activeDates = E.activeDates();
    var m = E.meta();

    var wrap = h('div');

    if (!m.hasSynced) {
      var overallCount = E.overallStats().total;
      wrap.appendChild(h('div.sync-banner', [
        h('div.sync-banner-text', [
          h('strong', { text: '尚未同步电脑进度' }),
          h('div', { text: '可先浏览五科 ' + overallCount + ' 门课程目录，或同步电脑记录查看每天学了什么。' })
        ]),
        h('button.btn.primary', { type: 'button', text: '去同步', onclick: openSyncSheet })
      ]));
    }

    // 日期切换条 + 隐藏原生 date input
    var dateInput = h('input', {
      type: 'date',
      value: ui.date,
      max: today,
      style: { position: 'absolute', opacity: '0', pointerEvents: 'none', width: '1px', height: '1px' },
      onchange: function () {
        if (this.value) { ui.date = this.value; renderView(); }
      }
    });

    wrap.appendChild(h('div.date-bar', [
      h('button.date-nav-btn', {
        type: 'button',
        text: '‹ 前一天',
        onclick: function () { ui.date = E.addDays(ui.date, -1); renderView(); }
      }),
      h('div.date-center', [
        dateInput,
        h('button.date-picker-btn', {
          type: 'button',
          text: ui.date + (sum.isToday ? '（今天）' : '') + ' ▾',
          onclick: function () {
            if (typeof dateInput.showPicker === 'function') {
              try { dateInput.showPicker(); return; } catch (e) {}
            }
            dateInput.click();
          }
        }),
        !sum.isToday ? h('button.today-jump-btn', {
          type: 'button',
          text: '回今天',
          onclick: function () { ui.date = today; renderView(); }
        }) : null
      ]),
      h('button.date-nav-btn', {
        type: 'button',
        text: '后一天 ›',
        disabled: ui.date >= today,
        onclick: function () {
          var next = E.addDays(ui.date, 1);
          if (next <= today) { ui.date = next; renderView(); }
        }
      })
    ]));

    // 最近有学习记录的日期快速跳转条
    if (activeDates.length) {
      var recent = activeDates.slice(-10).reverse();
      wrap.appendChild(h('div.active-dates-strip', recent.map(function (d) {
        var label = d === today ? '今天' : d.slice(5);
        return h('button.date-pill' + (d === ui.date ? '.is-active' : ''), {
          type: 'button',
          text: label,
          onclick: function () { ui.date = d; renderView(); }
        });
      })));
    }

    // 4 格 KPI 概览
    wrap.appendChild(h('div.kpi-grid', [
      h('div.kpi-box', [
        h('div.kpi-label', { text: '当日计划完成' }),
        h('div.kpi-val', { text: sum.planTotal ? (sum.planDone + ' / ' + sum.planTotal + ' 项') : '无计划' }),
        h('div.kpi-sub', { text: sum.planRate != null ? ('完成率 ' + sum.planRate + '%') : '当天未生成排程' })
      ]),
      h('div.kpi-box', [
        h('div.kpi-label', { text: '计划学习时长' }),
        h('div.kpi-val', { text: sum.planTotal ? (sum.planMinutesDone + ' / ' + sum.planMinutesTotal + 'm') : '—' }),
        h('div.kpi-sub', { text: sum.planBudgetMinutes ? ('当日预算 ' + sum.planBudgetMinutes + ' 分钟') : '按任务分钟估算' })
      ]),
      h('div.kpi-box', [
        h('div.kpi-label', { text: '当天实际学完' }),
        h('div.kpi-val', { text: sum.actualCompletedCount + ' 课', style: { color: sum.actualCompletedCount ? 'var(--ok)' : null } }),
        h('div.kpi-sub', { text: '五科累计新学与复习完课' })
      ]),
      h('div.kpi-box', [
        h('div.kpi-label', { text: '当天学习与推进' }),
        h('div.kpi-val', { text: sum.actualProgressedCount + ' 课' }),
        h('div.kpi-sub', { text: '含学完与做过练习的课程' })
      ])
    ]));

    // 分组 1：当天实际学完与推进课程汇总（回答「完成了什么内容」）
    wrap.appendChild(h('div.card', [
      h('div.card-head', [
        h('h2.card-title', { text: (sum.isToday ? '今天' : ui.date) + ' 实际完成与推进' }),
        h('span.card-sub', { text: sum.actualCourses.length + ' 门课程' })
      ]),
      sum.actualCourses.length ? h('div.item-list', sum.actualCourses.map(function (c) {
        return h('div.item-row.is-clickable', {
          onclick: function () { openCourseSheet(c.subject, c.kid); }
        }, [
          statusMark(c.completed ? 'done' : 'started'),
          h('div.item-body', [
            h('div.item-title', { text: c.title }),
            h('div.item-meta', [
              subjPill(c.subject),
              h('span.badge.' + (c.completed ? 'ok' : 'info'), {
                text: c.completed ? (c.round > 1 ? '完成第' + c.round + '轮复习' : '学完本课') : '推进学习'
              }),
              !c.inPlan ? h('span.badge.accent', { text: '计划外自学' }) : null,
              c.answeredCount ? h('span', { text: '做题 ' + c.answeredCount + ' 道' + (c.correctCount ? '（对 ' + c.correctCount + '）' : '') }) : null,
              c.completedAt ? h('span', { text: E.formatDateTime(c.completedAt).slice(11) }) : null
            ])
          ])
        ]);
      })) : h('div.empty-box', { text: '这一天暂无课程学习或做题记录。可点击上方日期查看其他学习日。' })
    ]));

    // 分组 2：当日计划清单
    wrap.appendChild(h('div.card', [
      h('div.card-head', [
        h('h2.card-title', { text: (sum.isToday ? '今日' : ui.date) + ' 计划清单' }),
        h('span.card-sub', { text: sum.planTotal ? (sum.planDone + ' / ' + sum.planTotal + ' 项完成') : '未生成计划' })
      ]),
      sum.planItems.length ? h('div.item-list', sum.planItems.map(function (it) {
        var clickable = !!it.kid && !!E.lesson(it.kid);
        var stateLabel = it.done ? '已完成' : it.completedLater ? ('已于 ' + it.completedDate + ' 完成') : '未完成';
        var stateCls = it.done ? 'ok' : it.completedLater ? 'info' : '';
        return h('div.item-row' + (clickable ? '.is-clickable' : ''), {
          onclick: clickable ? function () { openCourseSheet(it.subject, it.kid); } : null
        }, [
          statusMark(it.done ? 'done' : 'new'),
          h('div.item-body', [
            h('div.item-title', { text: it.title }),
            h('div.item-meta', [
              it.subject ? subjPill(it.subject) : null,
              h('span.badge.' + stateCls, { text: stateLabel }),
              it.isReview ? h('span.badge.warn', { text: '第' + it.round + '轮复习' }) : null,
              it.kind === 'remediation' ? h('span.badge.bad', { text: '错题补习' }) : null,
              it.kind === 'check' ? h('span.badge.info', { text: '独立检测' }) : null,
              it.minutes ? h('span', { text: it.minutes + ' 分钟' }) : null
            ])
          ])
        ]);
      })) : h('div.empty-box', { text: '当天电脑端没有保存的每日安排清单。' })
    ]));

    // 分组 3：当天测验/补习/试卷附加动态
    if (sum.extraEvents.length) {
      wrap.appendChild(h('div.card', [
        h('div.card-head', [
          h('h2.card-title', { text: '检测 / 补习 / 试卷动态' }),
          h('span.card-sub', { text: sum.extraEvents.length + ' 条' })
        ]),
        h('div.item-list', sum.extraEvents.map(function (ev) {
          return h('div.item-row', [
            statusMark('done'),
            h('div.item-body', [
              h('div.item-title', { text: ev.title }),
              h('div.item-meta', [
                ev.subject ? subjPill(ev.subject) : null,
                h('span.badge.ok', { text: ev.detail }),
                ev.at ? h('span', { text: E.formatDateTime(ev.at).slice(11) }) : null
              ])
            ])
          ]);
        }))
      ]));
    }

    return wrap;
  }

  /* ---------------- 板块 2：五科课程目录总览 ---------------- */
  function matchesFilter(sid, kid, query) {
    var l = E.lesson(kid);
    if (!l || (sid === 'english' && !E.dailyKnowledgeEnabled(kid))) return false;
    var st = E.courseStatus(sid, kid);
    if (ui.statusFilter === 'deep' && !l.isUnifiedV3) return false;
    if (['new', 'started', 'weak', 'done'].indexOf(ui.statusFilter) >= 0 && st !== ui.statusFilter) return false;
    if (query) {
      var hay = [l.id, l.title, l.moduleName, l.topic].join(' ').toLowerCase();
      if (hay.indexOf(query) < 0) return false;
    }
    return true;
  }

  function renderCoursesPage() {
    var overall = E.overallStats();
    var sid = ui.subject;
    var subStat = overall.bySubject[sid];
    var chapters = E.chaptersForSubject(sid);
    var query = String(ui.search || '').trim().toLowerCase();
    var hasFilter = !!query || ui.statusFilter !== 'all';

    var wrap = h('div');

    // 五科切换 Tabs
    wrap.appendChild(h('div.subj-tabs', E.SUBJECT_ORDER.map(function (s) {
      var st = overall.bySubject[s];
      return h('button.subj-tab' + (s === sid ? '.is-active' : ''), {
        type: 'button',
        onclick: function () { ui.subject = s; renderView(); }
      }, [
        h('span.subj-tab-name', { text: E.SUBJECT_NAMES[s] }),
        h('span.subj-tab-pct', { text: st.done + '/' + st.total })
      ]);
    })));

    // 当前学科进度汇总卡片
    var pctDone = subStat.total ? (subStat.done / subStat.total * 100) : 0;
    var pctWeak = subStat.total ? (subStat.weak / subStat.total * 100) : 0;
    var pctStarted = subStat.total ? (subStat.started / subStat.total * 100) : 0;
    wrap.appendChild(h('div.card', [
      h('div.card-head', [
        h('h2.card-title', { text: E.SUBJECT_NAMES[sid] + ' · 共 ' + subStat.total + ' 课' }),
        h('span.badge.accent', { text: '已完成 ' + subStat.pct + '%' })
      ]),
      h('div.seg-bar', [
        h('div.seg-done', { style: { width: pctDone + '%' } }),
        h('div.seg-weak', { style: { width: pctWeak + '%' } }),
        h('div.seg-started', { style: { width: pctStarted + '%' } })
      ]),
      h('div.stat-legend', [
        h('span', { text: '✓ 已完成 ' + subStat.done }),
        h('span', { text: '◐ 学习中 ' + subStat.started }),
        h('span', { text: '! 待巩固 ' + subStat.weak }),
        h('span', { text: '○ 未开始 ' + subStat.new }),
        subStat.due ? h('span', { text: '↻ 到期复习 ' + subStat.due, style: { color: 'var(--warn)', fontWeight: '600' } }) : null
      ])
    ]));

    // 搜索框（保持输入焦点：只重绘下方 treeBox）
    var treeBox = h('div');
    function drawTree() {
      treeBox.innerHTML = '';
      var q = String(ui.search || '').trim().toLowerCase();
      var filtering = !!q || ui.statusFilter !== 'all';
      var matchedCount = 0;
      var visibleChapterIdx = 0;

      chapters.forEach(function (ch) {
        var chAllIds = [];
        var chDone = 0;
        var visibleSections = [];

        (ch.sections || []).forEach(function (sec) {
          var secAll = (sec.lessonIds || []).filter(function (kid) {
            return !!E.lesson(kid) && (sid !== 'english' || E.dailyKnowledgeEnabled(kid));
          });
          secAll.forEach(function (kid) {
            chAllIds.push(kid);
            if (E.courseStatus(sid, kid) === 'done') chDone += 1;
          });
          var matchedIds = secAll.filter(function (kid) { return matchesFilter(sid, kid, q); });
          if (matchedIds.length) {
            matchedCount += matchedIds.length;
            visibleSections.push({ title: sec.title, ids: matchedIds });
          }
        });

        if (!visibleSections.length) return;
        var key = sid + ':' + ch.id;
        var isOpen = filtering || (ui.openChapters[key] !== undefined ? !!ui.openChapters[key] : visibleChapterIdx === 0);
        visibleChapterIdx += 1;

        var card = h('div.chapter-card' + (isOpen ? '.is-open' : ''));
        card.appendChild(h('button.chapter-head', {
          type: 'button',
          onclick: function () {
            ui.openChapters[key] = !isOpen;
            drawTree();
          }
        }, [
          h('div', [
            h('div.chapter-title', { text: ch.title }),
            h('div.chapter-prog', { text: '已学 ' + chDone + ' / ' + chAllIds.length + ' 课' })
          ]),
          h('span.chapter-arrow', { text: '›' })
        ]));

        if (isOpen) {
          var body = h('div.chapter-body');
          visibleSections.forEach(function (sec) {
            var group = h('div.section-group');
            if (sec.title) group.appendChild(h('div.section-label', { text: sec.title + '（' + sec.ids.length + '）' }));
            sec.ids.forEach(function (kid) {
              var l = E.lesson(kid);
              var d = E.courseDetail(sid, kid);
              var st = d.status;
              group.appendChild(h('div.course-row', {
                onclick: function () { openCourseSheet(sid, kid); }
              }, [
                statusMark(st),
                h('div.item-body', [
                  h('div.item-title', { text: l.title }),
                  h('div.item-meta', [
                    l.isUnifiedV3 ? h('span.badge.accent', { text: '★ 深度精讲' }) : null,
                    d.round > 1 ? h('span.badge', { text: '第' + d.round + '轮' }) : null,
                    d.isDue ? h('span.badge.warn', { text: '到期复习' }) : null,
                    d.requiredTotal ? h('span', { text: '练习 ' + d.requiredDone + '/' + d.requiredTotal }) : null,
                    d.completedAt ? h('span', { text: E.dateOf(d.completedAt) }) : null
                  ])
                ]),
                h('span', { text: '›', style: { color: 'var(--text-3)', fontSize: '16px' } })
              ]));
            });
            body.appendChild(group);
          });
          card.appendChild(body);
        }
        treeBox.appendChild(card);
      });

      if (!matchedCount) {
        treeBox.appendChild(h('div.card', [
          h('div.empty-box', { text: filtering ? '没有符合当前搜索或筛选条件的课程。' : '当前学科暂无课程。' })
        ]));
      }
    }

    var searchTimer = null;
    var searchBox = h('input.search-input', {
      type: 'search',
      placeholder: '搜索' + E.SUBJECT_NAMES[sid] + '课程名、专题或知识点 ID…',
      value: ui.search,
      oninput: function () {
        ui.search = this.value;
        if (searchTimer) clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
          searchTimer = null;
          if (treeBox.isConnected !== false) drawTree();
        }, 120);
      }
    });

    var filterRow = h('div.filter-chips', [
      { k: 'all', label: '全部 ' + subStat.total },
      { k: 'done', label: '已完成 ' + subStat.done },
      { k: 'started', label: '学习中 ' + subStat.started },
      { k: 'weak', label: '待巩固 ' + subStat.weak },
      { k: 'new', label: '未开始 ' + subStat.new },
      { k: 'deep', label: '★ 深度精讲 ' + subStat.deepTotal }
    ].map(function (f) {
      return h('button.chip' + (ui.statusFilter === f.k ? '.is-active' : ''), {
        type: 'button',
        text: f.label,
        onclick: function () { ui.statusFilter = f.k; renderView(); }
      });
    }));

    wrap.appendChild(searchBox);
    wrap.appendChild(filterRow);
    drawTree();
    wrap.appendChild(treeBox);
    return wrap;
  }

  /* ---------------- 顶部 & 底部壳层渲染 ---------------- */
  function renderTopbar() {
    var overall = E.overallStats();
    var m = E.meta();
    var subEl = doc.getElementById('topSub');
    var btnEl = doc.getElementById('syncBtn');
    var dotLabel = doc.getElementById('syncLabel');
    if (subEl) {
      subEl.textContent = '距高考 ' + overall.daysLeft + ' 天 · 五科已学 ' + overall.done + '/' + overall.total + ' 课' +
        (m.hasSynced ? (' · 同步于 ' + E.formatDateTime(m.syncedAt).slice(5)) : ' · 未同步');
    }
    if (btnEl) {
      btnEl.classList.toggle('is-empty', !m.hasSynced);
    }
    if (dotLabel) {
      dotLabel.textContent = m.hasSynced ? '同步' : '连接电脑';
    }
  }

  function renderNav() {
    var tabs = doc.querySelectorAll('.nav-tab');
    for (var i = 0; i < tabs.length; i++) {
      var t = tabs[i].getAttribute('data-tab');
      tabs[i].classList.toggle('is-active', t === ui.tab);
    }
  }

  function renderView() {
    var main = doc.getElementById('viewMain');
    if (!main) return;
    main.innerHTML = '';
    main.appendChild(ui.tab === 'today' ? renderTodayPage() : renderCoursesPage());
    renderNav();
  }

  function renderAll() {
    renderTopbar();
    renderView();
  }

  function boot() {
    E.loadBundle();
    var syncBtn = doc.getElementById('syncBtn');
    if (syncBtn) syncBtn.addEventListener('click', openSyncSheet);

    var back = doc.getElementById('sheetBackdrop');
    if (back) {
      back.addEventListener('click', function (e) {
        if (e.target === back) closeSheet();
      });
    }

    var tabs = doc.querySelectorAll('.nav-tab');
    for (var i = 0; i < tabs.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          ui.tab = btn.getAttribute('data-tab') || 'today';
          renderView();
          global.scrollTo(0, 0);
        });
      })(tabs[i]);
    }

    global.__mobileHandleBack = function () {
      var sheet = doc.getElementById('sheetBackdrop');
      if (sheet && !sheet.hidden) { closeSheet(); return true; }
      if (ui.tab !== 'today') { ui.tab = 'today'; renderView(); return true; }
      return false;
    };

    renderAll();
  }

  if (doc && doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else if (doc) boot();
})(typeof window !== 'undefined' ? window : globalThis);
