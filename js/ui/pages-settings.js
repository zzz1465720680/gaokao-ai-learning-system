/* ==========================================================================
   pages-settings.js — 设置与数据备份（外观 / 学习偏好 / AI 接口 / 备份 / 同步 / 诊断）
   ========================================================================== */
(function (global) {
  'use strict';

  var Pages = global.Pages = global.Pages || {};
  var h = UI.h;

  var PRESET_MINUTES = [360, 420, 480, 600, 720];
  var pendingFocusSection = '';
  var activeSectionKey = 'preferences';
  var cachedMobileState = null;
  var pendingPrefFlushers = [];
  var prefUnloadBound = false;
  var mobileReqSeq = 0;

  function registerPrefFlusher(fn) {
    if (typeof fn !== 'function') return;
    if (pendingPrefFlushers.indexOf(fn) < 0) pendingPrefFlushers.push(fn);
  }

  function unregisterPrefFlusher(fn) {
    var idx = pendingPrefFlushers.indexOf(fn);
    if (idx >= 0) pendingPrefFlushers.splice(idx, 1);
  }

  function flushPendingPrefs() {
    if (!pendingPrefFlushers.length) return;
    var list = pendingPrefFlushers.slice();
    pendingPrefFlushers.length = 0;
    for (var i = 0; i < list.length; i++) {
      try { list[i](); } catch (e) {}
    }
  }

  if (global.addEventListener && !prefUnloadBound) {
    prefUnloadBound = true;
    global.addEventListener('pagehide', flushPendingPrefs);
    global.addEventListener('beforeunload', flushPendingPrefs);
  }

  function clamp(v, lo, hi) {
    var n = Number(v);
    if (!Number.isFinite(n)) n = lo;
    return Math.min(hi, Math.max(lo, Math.round(n)));
  }

  function todayLocalDateStr() {
    var d = new Date();
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  function formatSavedTime(iso) {
    if (!iso) return '尚未保存';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).replace('T', ' ').slice(0, 16);
    var dateStr = d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
    var hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    return (dateStr === todayLocalDateStr() ? '今天 ' : dateStr + ' ') + hm;
  }

  function getTodayBudgetState() {
    if (global.StudyFlow && typeof StudyFlow.getTodayBudgetState === 'function') return StudyFlow.getTodayBudgetState();
    var S = Store.get(), plan = global.StudyFlow && typeof StudyFlow.plan === 'function' ? StudyFlow.plan() : null;
    var uMin = clamp((S.settings && S.settings.dailyMinutes) || 360, 5, 960);
    return {
      isTodayOverride: !!(plan && plan.mode === 'minimum'),
      effectiveMinutes: clamp((plan && (plan.minutes || plan.budget)) || uMin, 5, 960),
      effectiveMode: (plan && plan.mode) || 'normal',
      usualMinutes: uMin,
      usualSubjects: (global.Subjects && Subjects.enabled ? Subjects.enabled() : ['english', 'math', 'physics', 'chemistry', 'biology']).slice(),
      usualWeights: Object.assign({}, (S.settings && S.settings.subjectWeights) || {})
    };
  }

  function currentDailyMinutes(S) {
    var st = getTodayBudgetState();
    return clamp(st.usualMinutes || (S.settings && S.settings.dailyMinutes) || 360, 5, 960);
  }

  function applyUsualTemplate(mins, opts) {
    var next = clamp(mins, 5, 960), S = Store.get(), o = opts || {};
    if (global.StudyFlow && typeof StudyFlow.setUsualDailyMinutes === 'function') {
      var res = StudyFlow.setUsualDailyMinutes(next, Object.assign({ replan: true }, o));
      if (!res || !res.ok) { UI.toast((res && res.reason) || '常用模板保存失败', 5000); return null; }
      return res;
    }
    if (global.StudyFlow && typeof StudyFlow.generate === 'function') {
      var prefs = (StudyFlow.state && StudyFlow.state().preferences) || {};
      var subs = (Array.isArray(o.subjects) && o.subjects.length ? o.subjects : (Array.isArray(prefs.subjects) && prefs.subjects.length ? prefs.subjects : (global.Subjects && Subjects.enabled ? Subjects.enabled() : ['english', 'math', 'physics', 'chemistry', 'biology'])));
      var w = o.weights || prefs.weights || S.settings.subjectWeights;
      var g = StudyFlow.generate(next, subs.slice(), 'normal', w ? Object.assign({}, w) : undefined);
      if (!g || !g.ok) { UI.toast((g && g.reason) || '每日学习时长保存失败', 5000); return null; }
      return { ok: true, keptTodayOverride: false };
    }
    S.settings.dailyMinutes = next;
    var sr = Store.save(true);
    if (sr && sr.ok === false) { UI.toast(sr.error || '每日学习时长保存失败', 5000); return null; }
    return { ok: true, keptTodayOverride: false };
  }

  function storageLabel() {
    if (global.StorageDB && StorageDB.active()) return 'IndexedDB';
    if (Store.storageAvailable()) return '本地存储';
    return '尚未持久保存';
  }

  function makeSavedIndicator() {
    var el = h('span.set-saved-flag', { role: 'status', 'aria-live': 'polite' });
    var timer = null;
    return {
      el: el,
      flash: function (text) {
        el.textContent = text || '✓ 已保存';
        el.classList.add('is-visible');
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () {
          el.classList.remove('is-visible');
        }, 1600);
      }
    };
  }

  function setDotTone(el, tone) {
    if (!el) return;
    el.className = 'set-status-dot' + (tone ? ' is-' + tone : '');
  }

  function computeAiSummary() {
    var st = (global.AI && AI.state()) || { available: false, status: null, lastError: '' };
    var conf = global.AI ? AI.config() : { mode: 'local', baseUrl: '', model: '' };
    var svc = st.status || {};
    var ready = !!(st.available && svc.configured);
    if (!st.available) {
      var isFile = (global.location || {}).protocol === 'file:';
      return {
        tone: 'bad',
        ready: false,
        available: false,
        title: isFile ? '未连接（file:// 离线打开）' : '本地服务未连接',
        action: '查看连接方法 ›',
        missing: ['本地服务']
      };
    }
    if (ready) {
      return {
        tone: 'ok',
        ready: true,
        available: true,
        title: '已就绪 · ' + (svc.model || conf.model || '已配置'),
        action: '查看 AI 设置 ›',
        missing: []
      };
    }
    var missing = [];
    if (!(conf.baseUrl || svc.base_url)) missing.push('接口地址');
    if (!svc.has_key) missing.push('API 密钥');
    if (!(conf.model || svc.model)) missing.push('模型');
    return {
      tone: 'warn',
      ready: false,
      available: true,
      title: missing.length ? ('未就绪：还差 ' + missing.join('、')) : '未就绪：请点击保存配置',
      action: '去填写 ›',
      missing: missing
    };
  }

  function findFirstIncompleteAiInput() {
    var aiSec = document.getElementById('set-sec-ai');
    if (!aiSec) return null;
    var urlEl = document.getElementById('setAiUrl');
    var keyEl = document.getElementById('setAiKey');
    var modelEl = document.getElementById('setAiModel');
    var st = (global.AI && AI.state()) || { status: null };
    var hasKey = !!(st.status && st.status.has_key);
    if (urlEl && !urlEl.value.trim()) return urlEl;
    if (keyEl && !hasKey && !keyEl.value.trim()) return keyEl;
    if (modelEl && !modelEl.value.trim()) return modelEl;
    return keyEl || urlEl || null;
  }

  /* 弹窗子模块已垂直拆入 js/ui/pages-settings-modals.js（TD-04） */
  function openRestoreModal(fileText, fileName) {
    if (global.SettingsModals && typeof SettingsModals.openRestoreModal === 'function') {
      SettingsModals.openRestoreModal(fileText, fileName, { flushPending: flushPendingPrefs });
    }
  }
  function openClearDataModal() {
    if (global.SettingsModals && typeof SettingsModals.openClearDataModal === 'function') {
      SettingsModals.openClearDataModal({ flushPending: flushPendingPrefs });
    }
  }
  function openProfileModal() {
    if (global.SettingsModals && typeof SettingsModals.openProfileModal === 'function') SettingsModals.openProfileModal();
  }
  function openSourcesModal() {
    if (global.SettingsModals && typeof SettingsModals.openSourcesModal === 'function') SettingsModals.openSourcesModal();
  }
  function openDiagnosticsModal() {
    if (global.SettingsModals && typeof SettingsModals.openDiagnosticsModal === 'function') SettingsModals.openDiagnosticsModal();
  }
  function openDebugDayModal() {
    if (global.SettingsModals && typeof SettingsModals.openDebugDayModal === 'function') SettingsModals.openDebugDayModal();
  }

  function computeRoadmapMetrics() {
    if (global.SettingsRoadmap && typeof SettingsRoadmap.computeMetrics === 'function') {
      return SettingsRoadmap.computeMetrics();
    }
    return {
      subjects: [], totalLessons: 0, v3Total: 0, legacyTotal: 0, overallPct: 0, enV3Count: 0,
      lessonQTotal: 0, lessonQSourced: 0, lessonQOriginal: 0, lessonQSourcedPct: 0,
      qbTotal: 0, qbSourced: 0, qbOriginal: 0, qbSourcedPct: 0
    };
  }

  /* ======================================================================
     页面主定义：Pages.settings
     ====================================================================== */
  Pages.settings = {
    title: '设置',
    sub: function () { return '常用设置 · 连接与数据 · 系统信息'; },
    setFocus: function (key) { pendingFocusSection = key || 'preferences'; },
    flushPending: flushPendingPrefs,
    cleanup: flushPendingPrefs,
    render: function () {
      flushPendingPrefs();
      var S = Store.get();
      var pageRoot = h('div.set-page');
      var mainCol = h('div.set-main');

      /* 服务状态与目录共用 AI 和手机同步的最新状态 */
      var overviewAiDot, overviewAiText, overviewAiLink;
      var overviewMobileDot, overviewMobileText, overviewMobileLink;
      var navAiDot, navMobileDot;

      function syncAiOverview() {
        var info = computeAiSummary();
        setDotTone(overviewAiDot, info.tone);
        setDotTone(navAiDot, info.tone === 'ok' ? 'ok' : (info.tone === 'bad' ? 'bad' : 'warn'));
        if (overviewAiText) overviewAiText.textContent = info.title;
        if (overviewAiLink) overviewAiLink.textContent = info.action;
      }

      function syncMobileOverview(d, offlineMsg) {
        if (offlineMsg) {
          setDotTone(overviewMobileDot, 'muted');
          setDotTone(navMobileDot, 'muted');
          if (overviewMobileText) overviewMobileText.textContent = offlineMsg;
          if (overviewMobileLink) overviewMobileLink.textContent = '查看手机同步 ›';
          return;
        }
        if (!d) return;
        if (d.lan_enabled && d.has_snapshot) {
          setDotTone(overviewMobileDot, 'ok');
          setDotTone(navMobileDot, 'ok');
          if (overviewMobileText) overviewMobileText.textContent = '局域网已开启 · ' + formatSavedTime(d.exported_at);
        } else if (d.lan_enabled) {
          setDotTone(overviewMobileDot, 'warn');
          setDotTone(navMobileDot, 'warn');
          if (overviewMobileText) overviewMobileText.textContent = '局域网已开启 · 尚未生成快照';
        } else {
          setDotTone(overviewMobileDot, 'muted');
          setDotTone(navMobileDot, 'muted');
          if (overviewMobileText) overviewMobileText.textContent = '仅本机模式 · 需桌面端开启';
        }
        if (overviewMobileLink) overviewMobileLink.textContent = '上传快照 ›';
      }

      /* ---------------- 0. 服务状态 ---------------- */
      var aiInfo = computeAiSummary();
      overviewAiDot = h('span.set-status-dot.is-' + aiInfo.tone, { 'aria-hidden': 'true' });
      overviewAiText = h('div.set-ov-val', { text: aiInfo.title });
      overviewAiLink = h('button.set-link-btn', {
        type: 'button',
        text: aiInfo.action,
        onclick: function () { showSection('ai', findFirstIncompleteAiInput()); }
      });

      var storeOk = Store.storageAvailable();
      var overviewDataDot = h('span.set-status-dot.is-' + (storeOk ? 'ok' : 'bad'), { 'aria-hidden': 'true' });
      var overviewDataText = h('div.set-ov-val', {
        text: storageLabel() + ' · ' + formatSavedTime(S.meta && S.meta.updatedAt) + (storeOk ? ' 已保存' : '')
      });
      var overviewDataLink = h('button.set-link-btn', {
        type: 'button',
        text: '立即导出备份 ›',
        onclick: function () {
          UI.download('gk-five-subjects-backup-' + todayLocalDateStr() + '.json', Store.exportJSON());
          UI.toast('已导出备份');
        }
      });

      overviewMobileDot = h('span.set-status-dot.is-muted', { 'aria-hidden': 'true' });
      overviewMobileText = h('div.set-ov-val', { text: '正在检查同步状态…' });
      var pushMobileBusy = false;
      var doPushMobile = function () {
        if (pushMobileBusy) return;
        if (!Store.pushMobileSnapshot) { showSection('mobile'); return; }
        pushMobileBusy = true;
        if (mobilePushBtn && mobilePushBtn.isConnected !== false) mobilePushBtn.disabled = true;
        if (overviewMobileLink && overviewMobileLink.isConnected !== false) overviewMobileLink.disabled = true;
        Promise.resolve().then(function () {
          return Store.pushMobileSnapshot();
        }).then(function (res) {
          if (res && res.ok) {
            var d = res.data || {};
            if (d.saved === false) {
              var reasonMap = {
                empty_overwrite: '已拦截空白快照覆写（磁盘已有成熟学习记录）',
                shrink_overwrite: '已拦截学习记录大幅缩水覆写（磁盘保留原成熟快照）',
                stale_overwrite: '已忽略较旧快照（磁盘已有更新版本）',
                source_conflict: '检测到不同存储域来源冲突，已保护磁盘原快照'
              };
              var msg = reasonMap[d.blocked] || ('快照未覆写（' + (d.blocked || '受保护') + '）');
              if (d.existing_exported_at) msg += ' · 磁盘快照：' + String(d.existing_exported_at).slice(0, 19).replace('T', ' ');
              UI.toast(msg);
            } else {
              UI.toast('已更新电脑端手机同步快照');
            }
            if (pageRoot.isConnected !== false) refreshMobileInfo();
          } else {
            UI.toast('未能连接本地服务，可改为导出 JSON 文件');
            if (pageRoot.isConnected !== false) showSection('mobile');
          }
        }).catch(function () {
          UI.toast('未能连接本地服务，可改为导出 JSON 文件');
          if (pageRoot.isConnected !== false) showSection('mobile');
        }).then(function () {
          pushMobileBusy = false;
          if (mobilePushBtn && mobilePushBtn.isConnected !== false) mobilePushBtn.disabled = false;
          if (overviewMobileLink && overviewMobileLink.isConnected !== false) overviewMobileLink.disabled = false;
        });
      };
      overviewMobileLink = h('button.set-link-btn', {
        type: 'button',
        text: '查看手机同步 ›',
        onclick: function () {
          if (cachedMobileState && !cachedMobileState.offline && Store.pushMobileSnapshot) doPushMobile();
          else showSection('mobile');
        }
      });

      var roadmapMetrics = computeRoadmapMetrics();
      var secOverview = h('section#set-sec-overview.set-card.set-overview-card.set-anchor', [
        h('div.set-card-head', [h('h2.set-card-title', { text: '服务状态' })]),
        h('div.set-ov-grid', [
          h('div.set-ov-col', [
            h('div.set-ov-head', [overviewAiDot, h('span.set-ov-label', { text: 'AI 批改' })]),
            overviewAiText,
            overviewAiLink
          ]),
          h('div.set-ov-col', [
            h('div.set-ov-head', [overviewDataDot, h('span.set-ov-label', { text: '数据保存' })]),
            overviewDataText,
            overviewDataLink
          ]),
          h('div.set-ov-col', [
            h('div.set-ov-head', [overviewMobileDot, h('span.set-ov-label', { text: '手机同步' })]),
            overviewMobileText,
            overviewMobileLink
          ])
        ]),
        h('div.set-ov-roadmap-bar', [
          h('span.set-ov-roadmap-text', {
            text: '开发看板 · v3.1 新课 ' + roadmapMetrics.v3Total + ' / ' + roadmapMetrics.totalLessons + ' 课（' + roadmapMetrics.overallPct + '%）· 真题库真实来源 ' + roadmapMetrics.qbSourced + ' / ' + roadmapMetrics.qbTotal + ' 题'
          }),
          h('button.set-link-btn', {
            type: 'button',
            text: '查看待办与进度 ›',
            onclick: function () { showSection('roadmap'); }
          })
        ])
      ]);

      /* ---------------- 1. 外观与阅读 ---------------- */
      var appSaved = makeSavedIndicator();
      function makeSegButtons(options, curVal, dataAttr, onPick, disabled) {
        var pairs = [];
        options.forEach(function (opt) {
          var active = curVal === opt.value;
          var props = {
            type: 'button', 'aria-pressed': active ? 'true' : 'false', text: opt.label,
            onclick: function () {
              onPick(opt.value);
              pairs.forEach(function (pair) {
                var on = pair.value === opt.value;
                pair.el.classList.toggle('is-active', on);
                pair.el.setAttribute('aria-pressed', on ? 'true' : 'false');
              });
              appSaved.flash('✓ 已保存');
            }
          };
          props[dataAttr] = opt.value;
          if (disabled) props.disabled = true;
          pairs.push({ value: opt.value, el: h('button.nav-seg-btn' + (active ? '.is-active' : ''), props) });
        });
        return pairs;
      }

      var curTheme = S.settings.theme || 'auto';
      var sunInfo = (global.FuzhouSun && typeof FuzhouSun.getTimes === 'function') ? FuzhouSun.getTimes() : null;
      var themeOptions = sunInfo
        ? [{ value: 'auto', label: '自动（福州昼夜）' }, { value: 'light', label: '始终浅色' }, { value: 'dark', label: '始终深色' }]
        : [{ value: 'auto', label: '跟随系统' }, { value: 'light', label: '浅色' }, { value: 'dark', label: '深色' }];
      var themeBtns = makeSegButtons(themeOptions, curTheme, 'data-theme-opt', function (v) {
        var latestS = Store.get();
        if (latestS && latestS.settings) latestS.settings.theme = v;
        Store.save(true);
        global.App.applyTheme();
      }, false);

      var themeDescText = sunInfo
        ? ('今日福州日出 ' + sunInfo.sunriseStr + ' / 日落 ' + sunInfo.sunsetStr + '，自动模式按此切换。')
        : '「跟随系统」会随 Windows 深浅色自动切换';

      var curDarkPaper = (S.ui && S.ui.darkPaper === 'charcoal') ? 'charcoal' : 'lamp';
      var darkPaperBtns = makeSegButtons([{ value: 'lamp', label: '台灯暖纸' }, { value: 'charcoal', label: '深炭墨纸' }], curDarkPaper, 'data-dark-paper-opt', function (v) {
        var latestS = Store.get();
        if (latestS && latestS.ui) latestS.ui.darkPaper = v;
        Store.save(true);
        global.App.applyTheme();
      }, false);

      var curClarity = (S.ui && (S.ui.sceneClarity === 'clear' || S.ui.sceneClarity === 'calm')) ? S.ui.sceneClarity : 'balanced';
      var clarityRow = null;
      var clarityBtns = makeSegButtons([{ value: 'clear', label: '清透' }, { value: 'balanced', label: '均衡' }, { value: 'calm', label: '护眼' }], curClarity, 'data-scene-clarity-opt', function (v) {
        var latestS = Store.get();
        if (latestS && latestS.ui) latestS.ui.sceneClarity = v;
        Store.save(true);
        global.App.applyTheme();
      }, S.ui.sceneArtwork === false);
      function syncClarityAvailability(artEnabled) {
        clarityBtns.forEach(function (pair) { pair.el.disabled = !artEnabled; });
        if (clarityRow && clarityRow.classList) clarityRow.classList.toggle('is-disabled', !artEnabled);
      }

      var sceneArtworkSwitchInput = h('input#setSceneArtworkSwitch.set-switch-input', {
        type: 'checkbox',
        role: 'switch',
        checked: S.ui.sceneArtwork !== false,
        onchange: function (e) {
          var latestS = Store.get();
          var on = !!e.target.checked;
          if (latestS && latestS.ui) latestS.ui.sceneArtwork = on;
          syncClarityAvailability(on);
          Store.save(true);
          global.App.applyTheme();
          appSaved.flash('✓ 已保存');
        }
      });

      var paperSwitchInput = h('input#setPaperSwitch.set-switch-input', {
        type: 'checkbox',
        role: 'switch',
        checked: S.ui.paperTexture !== false,
        onchange: function (e) {
          var latestS = Store.get();
          if (latestS && latestS.ui) latestS.ui.paperTexture = !!e.target.checked;
          Store.save(true);
          global.App.applyTheme();
          appSaved.flash('✓ 已保存');
        }
      });

      var secAppearance = h('section#set-sec-appearance.set-card.set-anchor', [
        h('div.set-card-head', [
          h('div.set-card-head-left', [
            h('h2.set-card-title', { text: '外观与阅读' }),
            h('span.set-card-sub', { text: '点选即生效' })
          ]),
          appSaved.el
        ]),
        h('div.set-row-list', [
          h('div.set-row', [
            h('div.set-row-info', [
              h('div.set-row-label', { text: '主题' }),
              h('div.set-row-desc', { text: themeDescText })
            ]),
            h('div.set-row-ctrl', [
              h('div.nav-seg', { role: 'group', 'aria-label': '主题' }, themeBtns.map(function (p) { return p.el; }))
            ])
          ]),
          h('div.set-row', [
            h('div.set-row-info', [
              h('div.set-row-label', { text: '夜间书页材质' }),
              h('div.set-row-desc', { text: '深色主题下，选择阅读、做题和手写时的纸面颜色。' })
            ]),
            h('div.set-row-ctrl', [
              h('div.nav-seg', { role: 'group', 'aria-label': '夜间书页材质' }, darkPaperBtns.map(function (p) { return p.el; }))
            ])
          ]),
          h('div.set-row', [
            h('div.set-row-info', [
              h('label.set-row-label', { 'for': 'setSceneArtworkSwitch', text: '页面场景画卷与微动效' }),
              h('div.set-row-desc', { text: '在首页、课程库等页面显示插画。上课或专注时自动隐藏。' })
            ]),
            h('div.set-row-ctrl', [
              h('label.set-switch', [
                sceneArtworkSwitchInput,
                h('span.set-switch-track', { 'aria-hidden': 'true' }),
                h('span.nav-sr-only', { text: '页面场景画卷与微动效' })
              ])
            ])
          ]),
          (clarityRow = h('div.set-row' + (S.ui.sceneArtwork === false ? '.is-disabled' : ''), { id: 'setSceneClarityRow' }, [
            h('div.set-row-info', [
              h('div.set-row-label', { text: '画卷通透度' }),
              h('div.set-row-desc', { text: '越清透，卡片背后的插画越明显。' })
            ]),
            h('div.set-row-ctrl', [
              h('div.nav-seg', { role: 'group', 'aria-label': '画卷通透度' }, clarityBtns.map(function (p) { return p.el; }))
            ])
          ])),
          h('div.set-row', [
            h('div.set-row-info', [
              h('label.set-row-label', { 'for': 'setPaperSwitch', text: '纸纹背景' }),
              h('div.set-row-desc', { text: '只作用于页面背景，正文区域保持干净' })
            ]),
            h('div.set-row-ctrl', [
              h('label.set-switch', [
                paperSwitchInput,
                h('span.set-switch-track', { 'aria-hidden': 'true' }),
                h('span.nav-sr-only', { text: '轻纸纹背景' })
              ])
            ])
          ])
        ])
      ]);

      /* ---------------- 2. 学习偏好 ---------------- */
      var prefSaved = makeSavedIndicator();
      var nameIn = h('input#setStudentName.set-input-md', {
        type: 'text',
        value: S.settings.studentName || '',
        placeholder: '可留空',
        autocomplete: 'nickname'
      });
      var nameTimer = null;
      var lastSavedName = S.settings.studentName || '';
      function commitName(fromFlush) {
        if (nameTimer) { clearTimeout(nameTimer); nameTimer = null; }
        unregisterPrefFlusher(flushName);
        if (!fromFlush && nameIn.isConnected === false) return;
        var next = nameIn.value.trim();
        var latestStore = Store.get();
        if (!latestStore || !latestStore.settings) return;
        if (next === lastSavedName && latestStore.settings.studentName === next) return;
        latestStore.settings.studentName = next;
        lastSavedName = next;
        Store.save(true);
        if (nameIn.isConnected !== false) prefSaved.flash('✓ 已保存');
      }
      function flushName() {
        commitName(true);
      }
      nameIn.addEventListener('input', function () {
        if (nameTimer) clearTimeout(nameTimer);
        registerPrefFlusher(flushName);
        nameTimer = setTimeout(function () {
          nameTimer = null;
          commitName(false);
        }, 300);
      });
      nameIn.addEventListener('change', function () { commitName(false); });
      nameIn.addEventListener('blur', function () { commitName(false); });

      var budgetSt = getTodayBudgetState();
      var curDaily = clamp(budgetSt.usualMinutes || currentDailyMinutes(S), 5, 960);
      var isCustomDaily = PRESET_MINUTES.indexOf(curDaily) < 0;
      var customDailyWrap = h('div.set-daily-custom', { hidden: !isCustomDaily });
      var customDailyIn = h('input#setDailyCustomInput.set-input-sm', {
        type: 'number', min: 5, max: 960, step: 5, value: String(curDaily), 'aria-label': '自定义长期常用每日学习分钟数'
      });
      customDailyWrap.appendChild(customDailyIn);
      customDailyWrap.appendChild(h('span.set-unit', { text: '分钟（5–960）' }));

      var overrideBarEl = h('div.set-today-override-bar', { hidden: !budgetSt.isTodayOverride });
      function renderOverrideBar() {
        var st = getTodayBudgetState();
        UI.clear(overrideBarEl);
        overrideBarEl.hidden = !st.isTodayOverride;
        if (!st.isTodayOverride) return;
        var modeTxt = st.effectiveMode === 'minimum' ? '（仅必做）' : '';
        overrideBarEl.appendChild(h('span.set-override-text', {
          text: '今日临时调整生效中：' + st.effectiveMinutes + ' 分钟' + modeTxt + '，明日自动恢复常用模板（' + st.usualMinutes + ' 分钟）。'
        }));
        overrideBarEl.appendChild(h('button.btn.sm', {
          type: 'button',
          'data-action': 'restore-usual-template',
          text: '恢复为常用模板',
          onclick: function () {
            if (global.StudyFlow && typeof StudyFlow.clearTodayBudget === 'function') {
            var restored = StudyFlow.clearTodayBudget({ replan: true });
            if (!restored || !restored.ok) {
              UI.toast((restored && restored.reason) || '恢复常用模板失败，已保留今天的安排', 5000);
              return;
            }
              prefSaved.flash('✓ 今日已恢复常用模板');
              if (overrideBarEl.isConnected !== false) renderOverrideBar();
            }
          }
        }));
        if (st.effectiveMode === 'normal' && (st.effectiveSubjects.join() !== st.usualSubjects.join() ||
            st.effectiveSubjects.some(function (sid) { return st.effectiveWeights[sid] !== st.usualWeights[sid]; }))) {
          overrideBarEl.appendChild(h('button.btn.sm', {
            type: 'button', text: '将今日选科和比重设为常用',
            onclick: function () {
              var now = getTodayBudgetState();
              if (!now.isTodayOverride) { renderOverrideBar(); return; }
              if (applyUsualTemplate(now.usualMinutes, { subjects: now.effectiveSubjects, weights: now.effectiveWeights, replan: false })) {
                draftTplSubs = now.effectiveSubjects.slice();
                draftTplWeights = Object.assign({}, now.effectiveWeights);
                savedTemplate = templateKey();
                drawTplChips();
                prefSaved.flash('✓ 已保存常用选科和比重，常用时长不变');
                renderOverrideBar();
              }
            }
          }));
        }
      }
      renderOverrideBar();

      var dailySegBtns = [];
      function syncDailySeg(val, forceCustom) {
        var showCustom = !!forceCustom || PRESET_MINUTES.indexOf(val) < 0;
        customDailyWrap.hidden = !showCustom;
        dailySegBtns.forEach(function (pair) {
          var active = pair.val === 'custom' ? showCustom : (!showCustom && pair.val === val);
          pair.el.classList.toggle('is-active', active);
          pair.el.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      }
      function commitDaily(raw, forceCustom) {
        var next = clamp(raw, 5, 960);
        var res = applyUsualTemplate(next);
        if (!res) { customDailyIn.value = String(curDaily); syncDailySeg(curDaily, false); return; }
        curDaily = next;
        customDailyIn.value = String(next);
        syncDailySeg(next, forceCustom && PRESET_MINUTES.indexOf(next) < 0);
        prefSaved.flash(res.keptTodayOverride ? '✓ 常用模板已更新（保留今日临时值）' : '✓ 常用模板已保存');
        if (overrideBarEl.isConnected !== false) renderOverrideBar();
      }
      [{ val: 360, label: '6 小时' }, { val: 420, label: '7 小时' }, { val: 480, label: '8 小时' }, { val: 600, label: '10 小时' }, { val: 720, label: '12 小时' }, { val: 'custom', label: '自定义' }].forEach(function (opt) {
        var active = opt.val === 'custom' ? isCustomDaily : (!isCustomDaily && curDaily === opt.val);
        var b = h('button.nav-seg-btn' + (active ? '.is-active' : ''), {
          type: 'button', 'aria-pressed': active ? 'true' : 'false', text: opt.label,
          onclick: function () {
            if (opt.val === 'custom') {
              syncDailySeg(curDaily, true); customDailyIn.value = String(curDaily);
              if (customDailyIn.focus) customDailyIn.focus();
              if (customDailyIn.select) customDailyIn.select();
              return;
            }
            commitDaily(opt.val, false);
          }
        });
        dailySegBtns.push({ val: opt.val, el: b });
      });
      customDailyIn.addEventListener('change', function () { commitDaily(this.value || 360, true); });
      customDailyIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); commitDaily(this.value || 360, true); } });

      /* 常用科目与比重（显式点击“保存常用科目模板”才写入长期偏好） */
      var allTplSids = (global.Subjects && typeof Subjects.enabled === 'function' ? Subjects.enabled() : ['english', 'math', 'physics', 'chemistry', 'biology']).slice();
      var draftTplSubs = (Array.isArray(budgetSt.usualSubjects) && budgetSt.usualSubjects.length ? budgetSt.usualSubjects : allTplSids).slice();
      var draftTplWeights = Object.assign({}, budgetSt.usualWeights || (S.settings && S.settings.subjectWeights) || {});
      var tplChipsWrap = h('div.set-tpl-chips', { role: 'group', 'aria-label': '常用科目与比重' });
      var tplStatus = h('span.set-tpl-status', { role: 'status' });
      function templateKey() {
        return allTplSids.map(function (sid) {
          return draftTplSubs.indexOf(sid) < 0 ? 0 : (draftTplWeights[sid] || 1);
        }).join(',');
      }
      var savedTemplate = templateKey();
      var saveTplBtn = h('button.btn.sm.primary', {
        type: 'button', 'data-action': 'save-usual-template', text: '保存常用科目模板',
        onclick: function () {
          if (!draftTplSubs.length) { UI.toast('请至少保留一个常用学科'); return; }
          var res = applyUsualTemplate(curDaily, { subjects: draftTplSubs.slice(), weights: Object.assign({}, draftTplWeights) });
          if (res) {
            savedTemplate = templateKey();
            tplStatus.textContent = res.keptTodayOverride ? '已保存，今天仍按临时安排学习' : '科目比重已保存';
            if (overrideBarEl.isConnected !== false) renderOverrideBar();
          }
        }
      });
      function drawTplChips() {
        tplStatus.textContent = templateKey() === savedTemplate ? '' : '科目比重尚未保存';
        UI.clear(tplChipsWrap);
        allTplSids.forEach(function (sid) {
          var on = draftTplSubs.indexOf(sid) >= 0;
          var w = clamp(draftTplWeights[sid] || 1, 1, 3);
          var wTxt = !on ? '停排' : (w >= 3 ? '重点' : (w === 2 ? '偏重' : '均衡'));
          var sName = (global.Subjects && Subjects.registry && Subjects.registry[sid] && Subjects.registry[sid].name) || sid;
          tplChipsWrap.appendChild(h('button.set-tpl-chip' + (on ? '.is-on' : '.is-off'), {
            type: 'button', 'data-subject': sid, title: '点击切换：均衡 → 偏重 → 重点 → 停排',
            text: sName + ' · ' + wTxt, 'data-weight': on ? String(w) : '0',
            onclick: function () {
              if (!on) { draftTplSubs.push(sid); draftTplWeights[sid] = 1; }
              else if (w < 3) { draftTplWeights[sid] = w + 1; }
              else if (draftTplSubs.length > 1) { draftTplSubs = draftTplSubs.filter(function (x) { return x !== sid; }); }
              else { draftTplWeights[sid] = 1; UI.toast('至少保留一个常用学科'); }
              drawTplChips();
              var nextChip = tplChipsWrap.querySelector('[data-subject="' + sid + '"]');
              if (nextChip && nextChip.focus) nextChip.focus({ preventScroll: true });
            }
          }));
        });
      }
      drawTplChips();

      var curTarget = clamp(S.settings.targetScore != null ? S.settings.targetScore : 120, 0, 150);
      var targetIn = h('input#setTargetScore.set-stepper-input', {
        type: 'number',
        min: 0,
        max: 150,
        step: 1,
        value: String(curTarget),
        'aria-label': '英语目标分'
      });
      var targetTimer = null;
      function commitTarget(raw, fromFlush) {
        if (targetTimer) { clearTimeout(targetTimer); targetTimer = null; }
        unregisterPrefFlusher(flushTarget);
        if (!fromFlush && targetIn.isConnected === false) return;
        var str = String(raw == null ? '' : raw).trim();
        var next = str === '' ? curTarget : clamp(str, 0, 150);
        curTarget = next;
        if (targetIn.isConnected !== false) targetIn.value = String(next);
        var latestStore = Store.get();
        if (!latestStore || !latestStore.settings) return;
        if (latestStore.settings.targetScore === next) return;
        latestStore.settings.targetScore = next;
        Store.save(true);
        if (targetIn.isConnected !== false) prefSaved.flash('✓ 已保存');
      }
      function flushTarget() {
        commitTarget(targetIn.value, true);
      }
      targetIn.addEventListener('input', function () {
        if (targetTimer) clearTimeout(targetTimer);
        var raw = this.value;
        if (raw.trim() === '') {
          unregisterPrefFlusher(flushTarget);
          return;
        }
        registerPrefFlusher(flushTarget);
        targetTimer = setTimeout(function () {
          targetTimer = null;
          commitTarget(raw, false);
        }, 300);
      });
      targetIn.addEventListener('change', function () { commitTarget(this.value, false); });
      targetIn.addEventListener('blur', function () { commitTarget(this.value, false); });

      var targetStepper = h('div.set-stepper', [
        h('button.set-step-btn', {
          type: 'button',
          'aria-label': '减少 5 分',
          text: '−',
          onclick: function () { commitTarget(clamp(Number(targetIn.value || curTarget) - 5, 0, 150)); }
        }),
        targetIn,
        h('button.set-step-btn', {
          type: 'button',
          'aria-label': '增加 5 分',
          text: '＋',
          onclick: function () { commitTarget(clamp(Number(targetIn.value || curTarget) + 5, 0, 150)); }
        })
      ]);

      /* 启动时是否展示「入座自习」开场页开关（默认开启，可在设置中关闭直达首页） */
      var launchGateSwitchInput = h('input#setLaunchGateSwitch.set-switch-input', {
        type: 'checkbox',
        role: 'switch',
        checked: S.ui.launchGate !== false,
        onchange: function (e) {
          var latestS = Store.get();
          if (latestS && latestS.ui) { latestS.ui.launchGate = !!e.target.checked; Store.save(true); }
          prefSaved.flash('✓ 已保存');
        }
      });

      var secPrefs = h('section#set-sec-preferences.set-card.set-anchor', [
        h('div.set-card-head', [
          h('div.set-card-head-left', [
            h('h2.set-card-title', { text: '学习偏好' }),
            h('span.set-card-sub', { text: '本页除科目比重外，其他改动自动保存' })
          ]),
          prefSaved.el
        ]),
        h('div.set-row-list', [
          h('div.set-row.set-row-daily', [
            h('div.set-row-info', [
              h('div.set-row-label', { text: '每日学习时长' }),
              h('div.set-row-desc', { text: '修改后会重排今天的任务，但保留临时安排。只改当天时长，请去「今天」页。' })
            ]),
            h('div.set-row-ctrl.set-daily-ctrl', [
              h('div.nav-seg', { role: 'group', 'aria-label': '每日学习时长' }, dailySegBtns.map(function (p) { return p.el; })),
              customDailyWrap,
              overrideBarEl
            ])
          ]),
          h('div.set-row.set-row-tpl', [
            h('div.set-row-info', [
              h('div.set-row-label', { text: '常用科目与比重' }),
              h('div.set-row-desc', { text: '点击科目可依次切换均衡、偏重、重点和停排。至少保留一科。' })
            ]),
            h('div.set-row-ctrl.set-tpl-ctrl', [tplChipsWrap, h('div.set-tpl-actions', [tplStatus, saveTplBtn])])
          ]),
          h('div.set-row', [
            h('div.set-row-info', [
              h('label.set-row-label', { 'for': 'setStudentName', text: '昵称' })
            ]),
            h('div.set-row-ctrl', [nameIn])
          ]),
          h('div.set-row', [
            h('div.set-row-info', [
              h('label.set-row-label', { 'for': 'setTargetScore', text: '英语目标分' }),
              h('div.set-row-desc', { text: '满分 150 分，用于学习记录中的成绩趋势图。' })
            ]),
            h('div.set-row-ctrl', [targetStepper])
          ]),
          h('div.set-row', [
            h('div.set-row-info', [
              h('label.set-row-label', { 'for': 'setLaunchGateSwitch', text: '启动时显示「入座自习」' }),
              h('div.set-row-desc', { text: '关闭后直接进入「今天」页。' })
            ]),
            h('div.set-row-ctrl', [
              h('label.set-switch', [
                launchGateSwitchInput,
                h('span.set-switch-track', { 'aria-hidden': 'true' }),
                h('span.nav-sr-only', { text: '启动时显示入座自习开场页' })
              ])
            ])
          ])
        ])
      ]);

      /* ---------------- 2b. 数位板与快捷键（绘王 H950P） ---------------- */
      var secTablet = (global.TabletMode && typeof TabletMode.renderSettingsSection === 'function')
        ? TabletMode.renderSettingsSection()
        : null;

      /* ---------------- 3. AI 接口 ---------------- */
      var aiSlot = h('section#set-sec-ai.set-anchor', { 'data-ai-wrap': '1' });
      aiSlot._onAiUpdate = function () {
        if (pageRoot.isConnected !== false) syncAiOverview();
      };
      (function (wrap) {
        (function aiSettings() {
          var st = (global.AI && AI.state()) || { available: false, status: null, lastError: '' };
          var REC = (global.AI && AI.RECOMMENDED) || { maxTokens: 8000, timeoutMs: 180000 };
          var conf = global.AI ? AI.config() : { mode: 'local', baseUrl: '', model: '', timeoutMs: REC.timeoutMs, maxTokens: REC.maxTokens, temperature: 0.3, remember: false };
          var svc = st.status || {};

          var modeSel = UI.select([
            { value: 'local', label: '本地课程（默认；AI 批改与问 AI 照常可用）' },
            { value: 'ai', label: '旧版英语 AI 每日备课（仅影响旧版英语课程生成）' }
          ], conf.mode);
          var urlIn = UI.input(conf.baseUrl, {
            id: 'setAiUrl',
            inputmode: 'url',
            autocorrect: 'off',
            autocapitalize: 'none',
            spellcheck: 'false',
            placeholder: '例如 https://api.example.com/v1'
          });
          // 注：公开版已因隐私考虑剥离个人本地网关与私有中转站预设，保留标准自定义与官方接口预设。
          var providerSel = UI.select([
            { value: 'custom', label: '自定义（Chat Completions）' },
            { value: 'deepseek', label: 'DeepSeek 官方地址' }
          ], /^https:\/\/api\.deepseek\.com(\/v1)?\/?$/i.test(conf.baseUrl) ? 'deepseek' : 'custom');
          var keyIn = UI.h('input', {
            id: 'setAiKey',
            type: 'password',
            autocomplete: 'new-password',
            autocorrect: 'off',
            autocapitalize: 'none',
            spellcheck: 'false',
            placeholder: svc.has_key ? '已配置（留空表示不修改）' : '粘贴你的 API Key'
          });
          var modelIn = UI.input(conf.model, {
            id: 'setAiModel',
            autocorrect: 'off',
            autocapitalize: 'none',
            spellcheck: 'false',
            placeholder: '先获取模型列表，或手填账号实际可用的模型名'
          });
          var tmoIn = UI.input(conf.timeoutMs, { type: 'number', min: 5000, max: 300000, step: 1000 });
          var maxTokIn = UI.input(conf.storedMaxTokens || conf.maxTokens, { type: 'number', min: 256, max: 32000, step: 256 });
          var tempIn = UI.input(conf.temperature, { type: 'number', min: 0, max: 2, step: 0.1 });
          var batchIn = UI.input(conf.batchSize || 1, { type: 'number', min: 1, max: 3 });
          var rememberIn = UI.h('input', { type: 'checkbox' });
          if (conf.remember) rememberIn.checked = true;
          var visionIn = UI.h('input', { type: 'checkbox' });
          if (conf.allowUnverifiedVision) visionIn.checked = true;
          var fastModelIn = UI.input(conf.fastModel || '', { placeholder: '如 glm-5.3-flash（留空则用主模型）', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false' });
          var fastFallbackIn = UI.input(Array.isArray(conf.fastFallbackModels) ? conf.fastFallbackModels.join(', ') : '', { placeholder: '如 deepseek-v4.1-flash（逗号分隔）', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false' });
          var fallbackModelsIn = UI.input(Array.isArray(conf.fallbackModels) ? conf.fallbackModels.join(', ') : '', { placeholder: '如 kimi-k3.1-pro（逗号分隔）', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false' });
          var backupUrlIn = UI.input(conf.backupBaseUrl || '', { placeholder: '如 https://api.example.com/v1（留空不启用）', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false' });
          var backupKeyIn = UI.h('input', { type: 'password', autocomplete: 'new-password', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false', placeholder: svc.backup_has_key ? '已加密保存（留空不改）' : '备用接口 API Key' });
          var backupModelIn = UI.input(conf.backupModel || '', { placeholder: '如 glm-5.4', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false' });
          var backupFastIn = UI.input(conf.backupFastModel || '', { placeholder: '如 glm-5.3-flash', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false' });
          var clearBackupIn = UI.h('input', { type: 'checkbox' });
          var clearBackupLabel = h('label.set-adv-check', { style: { marginTop: '4px' }, hidden: !svc.backup_has_key }, [clearBackupIn, h('span', { text: '保存时清除已保存的备用接口密钥' })]);

          providerSel.addEventListener('change', function () {
            if (providerSel.value === 'deepseek') {
              urlIn.value = 'https://api.deepseek.com/v1';
              modelIn.value = '';
              keyIn.value = '';
              clearInvalid();
              drawStatus();
              UI.toast('已填官方基础地址；请在本机填写密钥并获取模型列表或手填模型名');
            }
          });

          var formFields = [providerSel, modeSel, urlIn, keyIn, modelIn, tmoIn, maxTokIn, tempIn, batchIn, rememberIn, visionIn,
            fastModelIn, fastFallbackIn, fallbackModelsIn, backupUrlIn, backupKeyIn, backupModelIn, backupFastIn, clearBackupIn];
          function clearInvalid(target) {
            var list = target ? [target] : formFields;
            list.forEach(function (f) {
              if (f && typeof f.removeAttribute === 'function') f.removeAttribute('aria-invalid');
            });
          }
          [urlIn, keyIn, modelIn, tmoIn, maxTokIn, tempIn, batchIn, fastModelIn, fastFallbackIn, fallbackModelsIn, backupUrlIn, backupKeyIn, backupModelIn, backupFastIn].forEach(function (inp) {
            inp.addEventListener('input', function () {
              clearInvalid(inp);
              drawStatus();
            });
          });

          var statusBox = h('div.set-ai-status-box');
          var keyBadge = h('span.set-key-meta');
          var advSummaryPreview = h('span.set-fold-preview');
          var missingHintEl = h('span.set-ai-missing-hint');

          function updateAdvPreview() {
            var secs = Math.round((Number(tmoIn.value) || REC.timeoutMs) / 1000);
            var tok = Number(maxTokIn.value) || REC.maxTokens;
            var vis = svc && svc.capabilities && svc.capabilities.image_source === 'verified'
              ? '已核验' : (visionIn.checked ? '已开启' : '未开启');
            advSummaryPreview.textContent = '超时 ' + secs + ' 秒 · 输出上限 ' + tok + ' · 识图' + vis;
          }
          [tmoIn, maxTokIn, visionIn].forEach(function (f) {
            f.addEventListener('change', updateAdvPreview);
            f.addEventListener('input', updateAdvPreview);
          });
          updateAdvPreview();

          function makeStepNode(num, label, stateCls) {
            return h('div.set-ai-step.' + stateCls, [
              h('span.set-ai-step-num', { text: stateCls === 'is-done' ? '✓' : String(num) }),
              h('span.set-ai-step-label', { text: label })
            ]);
          }

          function drawStatus() {
            UI.clear(statusBox);
            var aiConfigured = !!(st.available && svc.configured);
            keyBadge.textContent = svc.has_key
              ? ('已配置（长度 ' + svc.key_length + '）' + (svc.key_store ? ' · ' + svc.key_store : ''))
              : '未配置密钥';
            keyBadge.className = 'set-key-meta' + (svc.has_key ? ' is-ok' : '');
            keyIn.placeholder = svc.has_key ? '已配置（留空表示不修改）' : '粘贴你的 API Key';
            backupKeyIn.placeholder = svc.backup_has_key ? '已加密保存（留空不改）' : '备用接口 API Key';
            clearBackupLabel.hidden = !svc.backup_has_key;

            var curUrl = !!(urlIn.value.trim() || conf.baseUrl);
            var curKey = !!(keyIn.value.trim() || svc.has_key);
            var curModel = !!(modelIn.value.trim() || conf.model);
            var missingCount = (curUrl ? 0 : 1) + (curKey ? 0 : 1) + (curModel ? 0 : 1);
            missingHintEl.textContent = (!aiConfigured && st.available && missingCount > 0)
              ? ('还差 ' + missingCount + ' 项')
              : '';

            if (!st.available) {
              var isFile = (global.location || {}).protocol === 'file:';
              statusBox.appendChild(h('div.set-ai-banner.is-warn', [
                h('div.set-ai-banner-title', { text: '本地服务未连接' }),
                h('div.set-ai-banner-desc', {
                  text: isFile
                    ? '当前用 file:// 打开，无法调用本地服务（且与桌面端存储不互通）；请改用桌面客户端或运行「启动桌面程序.bat」打开。'
                    : ('请启动桌面客户端，再点击「刷新状态」。' +
                      (st.lastError && st.lastError !== 'Failed to fetch' ? '错误信息：' + st.lastError : ''))
                })
              ]));
              return;
            }

            if (!aiConfigured) {
              var step1 = curUrl ? 'is-done' : 'is-current';
              var step2 = curKey ? 'is-done' : (curUrl ? 'is-current' : 'is-todo');
              var step3 = curModel ? 'is-done' : (curUrl && curKey ? 'is-current' : 'is-todo');
              statusBox.appendChild(h('div.set-ai-stepper', [
                makeStepNode(1, '接口地址', step1),
                h('span.set-ai-step-line' + (curUrl ? '.is-done' : ''), { 'aria-hidden': 'true' }),
                makeStepNode(2, 'API 密钥', step2),
                h('span.set-ai-step-line' + (curUrl && curKey ? '.is-done' : ''), { 'aria-hidden': 'true' }),
                makeStepNode(3, '模型', step3)
              ]));
            }
          }
          drawStatus();

          var urlHint = h('div.set-ai-url-hint', [
            h('span.hint', { text: '填写基础地址即可，仅支持 Chat Completions 协议。' }),
            h('button.set-inline-link', {
              type: 'button',
              text: '查看示例',
              onclick: function () {
                if (typeof UI.modal === 'function') {
                  UI.modal('接口地址怎么填（Chat Completions 协议）', h('div', [
                    h('p', { text: '只需填写基础地址，以下三种写法均支持：' }),
                    h('ul.set-help-list', [
                      h('li', { text: 'https://api.example.com/v1 → 自动请求 /v1/chat/completions' }),
                      h('li', { text: 'https://api.example.com/v1/ → 同样正确，不会重复拼接' }),
                      h('li', { text: 'https://api.example.com/v1/chat/completions → 原样使用' }),
                      h('li', { text: '若服务使用自定义前缀（如 /openai/v1），照实填写即可' })
                    ]),
                    h('p.hint', { style: { marginTop: '10px' }, text: '仅支持 Chat Completions 协议；不兼容的接口会在「测试连接」时明确报错。' })
                  ]));
                }
              }
            })
          ]);

          var modelList = h('div.set-model-list');
          var warnBox = h('div.set-ai-warn');

          function splitModels(val) {
            return String(val || '').replace(/，/g, ',').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
          }

          function readForm() {
            return {
              mode: modeSel.value,
              baseUrl: urlIn.value.trim(),
              apiKey: keyIn.value.trim(),
              model: modelIn.value.trim(),
              timeoutMs: Number(tmoIn.value),
              maxTokens: Number(maxTokIn.value),
              temperature: Number(tempIn.value),
              batchSize: Number(batchIn.value),
              remember: !!rememberIn.checked,
              allowUnverifiedVision: !!visionIn.checked,
              fastModel: fastModelIn.value.trim(),
              fastFallbackModels: splitModels(fastFallbackIn.value),
              fallbackModels: splitModels(fallbackModelsIn.value),
              backupBaseUrl: backupUrlIn.value.trim(),
              backupApiKey: backupKeyIn.value.trim(),
              backupModel: backupModelIn.value.trim(),
              backupFastModel: backupFastIn.value.trim(),
              clearBackupKey: !!clearBackupIn.checked
            };
          }

          function drawWarn() {
            UI.clear(warnBox);
            var w = global.AI ? AI.configWarning(readForm()) : '';
            if (!w) return;
            warnBox.appendChild(h('div.set-ai-banner.is-warn', [
              h('div', [UI.badge('配置建议', 'warn'), ' ', w]),
              h('div.btn-row', { style: { marginTop: '8px' } }, [
                h('button.btn.sm.primary', {
                  type: 'button',
                  text: '使用推荐值（上限 ' + REC.maxTokens + ' / 超时 ' + REC.timeoutMs + '）',
                  onclick: function () {
                    maxTokIn.value = REC.maxTokens;
                    tmoIn.value = REC.timeoutMs;
                    updateAdvPreview();
                    drawWarn();
                    UI.toast('已填入推荐值，请点「保存配置」生效');
                  }
                })
              ])
            ]));
          }
          maxTokIn.addEventListener('input', drawWarn);
          drawWarn();

          var diagText = st.available
            ? ('服务版本 ' + (svc.service_version || '-') + ' · 协议 ' + ((global.Lesson && Lesson.LIVE && Lesson.LIVE.protocol) || '-') +
               ' · Prompt ' + (svc.prompt_version || '-') + ' · Schema ' + (svc.schema_version || '-'))
            : '本地服务未连接';

          var advanced = h('details.set-fold', [
            h('summary.set-fold-summary', [
              h('span.set-fold-title', { text: '高级选项' }),
              advSummaryPreview
            ]),
            h('div.set-fold-body', [
              h('div.grid.g3', [
                UI.field('请求超时（毫秒）', tmoIn),
                UI.field('输出长度上限（tokens）', maxTokIn),
                UI.field('温度 temperature', tempIn)
              ]),
              h('div.grid.g2', [
                UI.field('每批生成任务数（1 最稳，3 最省调用次数）', batchIn),
                UI.field('旧版英语备课模式', modeSel)
              ]),
              h('label.set-adv-check', [
                rememberIn,
                h('span', { text: '在本机加密保存密钥。关闭后，重启服务需要重新填写。' })
              ]),
              h('label.set-adv-check', { style: { marginTop: '6px' } }, [
                visionIn,
                h('span', { text: '允许向模型发送手写和题目图片。自选模型需支持识图。' })
              ]),
              h('div.hint', { style: { marginTop: '10px', fontWeight: '600' }, text: '备用模型与接口' }),
              h('div.grid.g3', { style: { marginTop: '6px' } }, [
                UI.field('翻译/查词专用快模型', fastModelIn),
                UI.field('翻译网关内替补', fastFallbackIn),
                UI.field('批改/问AI网关内替补', fallbackModelsIn)
              ]),
              h('div.grid.g2', { style: { marginTop: '6px' } }, [
                UI.field('最后兜底接口地址（仅网关全忙时启用）', backupUrlIn),
                UI.field('最后兜底接口密钥（DPAPI 加密）', backupKeyIn)
              ]),
              h('div.grid.g2', { style: { marginTop: '6px' } }, [
                UI.field('兜底批改主模型', backupModelIn),
                UI.field('兜底翻译快模型', backupFastIn)
              ]),
              clearBackupLabel,
              h('div.hint', { style: { marginTop: '6px' }, text: '遇到限流、断连、超时或上游服务错误时，先切换网关内的模型，再尝试备用接口。鉴权失败时不会切换。' }),
              h('div.hint', { style: { marginTop: '4px' }, text: '服务诊断：' + diagText })
            ])
          ]);

          var out = h('div#aiOut.set-ai-out');
          function say(node) { UI.clear(out); out.appendChild(node); }

          var busy = false;
          function failField(field, msg) {
            if (advanced && (field === tmoIn || field === maxTokIn || field === tempIn || field === batchIn)) {
              advanced.open = true;
            }
            if (field && typeof field.setAttribute === 'function') field.setAttribute('aria-invalid', 'true');
            if (field && typeof field.focus === 'function') field.focus();
            throw new Error(msg);
          }

          function validatedForm(needsModel) {
            clearInvalid();
            var f = readForm();
            if (!f.baseUrl && needsModel) failField(urlIn, '请填写接口地址');
            if (!f.model && needsModel) failField(modelIn, '请填写或选择模型名');
            if (f.mode === 'ai' && needsModel !== false && (!f.baseUrl || !f.model)) {
              failField(!f.baseUrl ? urlIn : modelIn, 'AI 模式需要接口地址与模型名');
            }
            [['超时', f.timeoutMs, 5000, 300000, true, tmoIn],
             ['长度上限', f.maxTokens, 256, 32000, true, maxTokIn],
             ['温度', f.temperature, 0, 2, false, tempIn],
             ['每批任务数', f.batchSize, 1, 3, true, batchIn]].forEach(function (v) {
              if (!isFinite(v[1]) || v[1] < v[2] || v[1] > v[3] || (v[4] && Math.floor(v[1]) !== v[1])) {
                failField(v[5], v[0] + '须在 ' + v[2] + '–' + v[3] + ' 范围内' + (v[4] ? '且为整数' : ''));
              }
            });
            return f;
          }

          var listBtn, saveBtn, testBtn, clearBtn, refreshBtn;
          function setBusy(value) {
            busy = value;
            formFields.forEach(function (field) { field.disabled = value; });
            [saveBtn, testBtn, listBtn, clearBtn, refreshBtn].forEach(function (b) {
              if (b) b.disabled = value;
            });
            [actions, warnBox, modelList].forEach(function (group) {
              if (group) Array.prototype.forEach.call(group.querySelectorAll('button'), function (button) { button.disabled = value; });
            });
          }

          function isAlive() {
            return out.isConnected !== false;
          }

          function run(action) {
            if (busy) return;
            if (!st.available) { UI.toast('本地服务不可用'); return; }
            setBusy(true);
            Promise.resolve().then(action).catch(function (e) {
              if (isAlive()) say(h('div.set-ai-err', { text: AI.explainError(e) }));
            }).then(function () {
              if (isAlive()) setBusy(false);
              else busy = false;
            });
          }

          function refreshConfirmed(data) {
            conf = AI.config(); st = AI.state(); svc = data || st.status || {};
            drawStatus(); drawWarn(); updateAdvPreview();
            if (typeof syncAiHeaderBadge === 'function') syncAiHeaderBadge();
            if (wrap && typeof wrap._onAiUpdate === 'function') wrap._onAiUpdate();
          }

          listBtn = h('button.btn', {
            type: 'button',
            text: '获取模型列表',
            onclick: function () {
              run(function () {
                var form = validatedForm(false);
                UI.clear(modelList);
                modelList.appendChild(h('div.hint', { text: '正在使用当前表单的地址与密钥获取模型列表（不保存配置）…' }));
                return AI.listModels(form).then(function (r) {
                  if (!isAlive()) return;
                  UI.clear(modelList);
                  if (r.ok && r.models.length) {
                    var models = r.models.slice().sort(function (a, b) {
                      var score = function (m) {
                        if (m === 'glm-5.4') return 3;
                        if (/deepseek.*flash|flash.*deepseek/i.test(m)) return 2;
                        return 0;
                      };
                      return score(b) - score(a);
                    });
                    modelList.appendChild(h('div', [
                      h('div.hint', { text: '点选即可填入模型名（共 ' + r.models.length + ' 个）：' }),
                      h('div.inline', { style: { gap: '6px', flexWrap: 'wrap', marginTop: '6px' } }, models.slice(0, 40).map(function (m) {
                        var tag = m === 'glm-5.4' ? '（推荐 · 强视觉）' : (/deepseek.*flash|flash.*deepseek/i.test(m) ? '（Flash）' : '');
                        return h('button.btn.sm', {
                          type: 'button',
                          text: m + tag,
                          onclick: function () {
                            if (!busy) {
                              modelIn.value = m;
                              clearInvalid(modelIn);
                              drawStatus();
                              UI.toast('已填入 ' + m);
                            }
                          }
                        });
                      }))
                    ]));
                  } else {
                    modelList.appendChild(h('div.hint', {
                      text: '无法获取模型列表：' + ((r.error && r.error.message) || '没有可选模型') + '（部分服务不提供该接口，可手动填写模型名）'
                    }));
                  }
                });
              });
            }
          });

          function doSave() {
            run(function () {
              var form = readForm();
              var forAi = !!(form.mode === 'ai' || form.baseUrl || form.apiKey || form.model);
              form = validatedForm(forAi);
              if (forAi && !form.apiKey && !svc.has_key) {
                failField(keyIn, '请填写 API 密钥；保存配置后可用于随堂填空/大题批改、问 AI 与语文训练');
              }
              return AI.saveConfig(form).then(function (data) {
                if (!isAlive()) return;
                keyIn.value = '';
                backupKeyIn.value = '';
                clearBackupIn.checked = false;
                clearInvalid();
                refreshConfirmed(data);
                say(h('div.set-ai-msg', [UI.badge('已保存', 'ok'), ' ' + (data.note || '')]));
                UI.toast('配置已保存（密钥未写入浏览器存储）');
              }).catch(function (err) {
                if (err && err.kind === 'timeout' && typeof AI.refreshStatus === 'function') {
                  AI.refreshStatus().then(function (st) { if (st && isAlive()) refreshConfirmed(st); });
                }
                throw err;
              });
            });
          }

          saveBtn = h('button.btn.primary', {
            type: 'submit',
            text: '保存配置',
            onclick: function (e) {
              if (!e || typeof formEl.requestSubmit !== 'function') doSave();
            }
          });

          testBtn = h('button.btn', {
            type: 'button',
            text: '测试连接',
            onclick: function () {
              run(function () {
                var form = validatedForm(true);
                say(h('div.hint', { text: '正在使用当前表单测试非空完整回复；按所填长度和超时请求，可能产生 API 费用，不会保存配置…' }));
                return AI.testConnection(form).then(function (r) {
                  if (!isAlive()) return;
                  if (r.ok) {
                    say(h('div.set-ai-msg', [
                      UI.badge('当前表单连接成功', 'ok'), ' ' + r.data.message,
                      h('div.hint', { text: '模型：' + r.data.model + ' · 耗时 ' + r.data.elapsed_ms + ' ms · 返回：' + r.data.reply }),
                      h('div.hint', { text: r.data.note }),
                      h('div.hint', { text: '确认后请点「保存配置」，保存后随堂填空/大题批改、问 AI 与语文训练均将使用这份配置。' })
                    ]));
                  } else {
                    var err = r.error || {};
                    say(h('div.set-ai-msg', [
                      UI.badge('测试失败', 'bad'), ' ' + AI.explainError(err),
                      err.detail ? h('div.hint', { style: { whiteSpace: 'pre-wrap' }, text: String(err.detail).slice(0, 300) }) : null,
                      err.hint ? h('div.hint', { style: { whiteSpace: 'pre-wrap', marginTop: '4px' }, text: err.hint }) : null
                    ]));
                  }
                });
              });
            }
          });

          function doClearKey() {
            run(function () {
              return AI.clearKey().then(function (data) {
                if (!isAlive()) return;
                keyIn.value = ''; backupKeyIn.value = ''; clearBackupIn.checked = false;
                rememberIn.checked = false; clearInvalid(); refreshConfirmed(data);
                say(h('div.set-ai-msg', [UI.badge('已清除', 'ok'), ' 主/备密钥已从服务与磁盘移除']));
              });
            });
          }

          clearBtn = h('button.btn.sm.danger.set-clear-key-btn', {
            type: 'button',
            text: '清除密钥',
            onclick: function () {
              if (typeof UI.modal === 'function') {
                var cancelClr = h('button.btn', { type: 'button', text: '取消', autofocus: true, onclick: UI.closeModal });
                var okClr = h('button.btn.danger', {
                  type: 'button',
                  text: '确认清除',
                  onclick: function () { UI.closeModal(); doClearKey(); }
                });
                UI.modal('清除已保存的 API 密钥？', h('div', [
                  h('p', { text: '将从本机服务内存与 DPAPI 加密文件中同时移除主接口与备用接口密钥，不会删除学习记录。' }),
                  h('div.btn-row.set-modal-actions', [cancelClr, okClr])
                ]), false);
                return;
              }
              doClearKey();
            }
          });

          var actions = h('div.set-ai-actions', [
            h('div.set-ai-actions-left', [
              saveBtn,
              missingHintEl,
              testBtn,
              h('span.hint', { text: '测试会发一次真实请求，可能产生少量费用' })
            ]),
            clearBtn
          ]);

          var usageSummaryPreview = h('span.set-fold-preview', { text: '展开查看本次服务调用次数与 Token 用量' });
          var usageOut = h('div', { style: { marginTop: '6px' } }, [
            h('div.hint', { text: '仅计数与 Token 用量，不含提问、作答或密钥。' })
          ]);
          var usageLoading = false;
          function renderUsageError(msg) {
            UI.clear(usageOut);
            usageOut.appendChild(h('div.hint', { text: msg }));
          }
          function renderUsageData(data) {
            UI.clear(usageOut);
            var summary = (data && data.summary) || {};
            var recent = (data && Array.isArray(data.recent)) ? data.recent : [];
            usageSummaryPreview.textContent = '本次服务：调用 ' + (summary.total_calls || 0) + ' 次 · 成功 ' +
              (summary.ok_calls || 0) + ' · 失败 ' + (summary.failed_calls || 0) +
              ' · 累计 ' + (summary.total_tokens || 0) + ' tokens';
            usageOut.appendChild(h('div.inline', { style: { marginBottom: '6px', flexWrap: 'wrap', gap: '6px' } }, [
              UI.badge('总调用 ' + (summary.total_calls || 0) + ' 次', ''),
              UI.badge('成功 ' + (summary.ok_calls || 0), 'ok'),
              UI.badge('失败 ' + (summary.failed_calls || 0), (summary.failed_calls || 0) > 0 ? 'warn' : ''),
              UI.badge('累计 Token ' + (summary.total_tokens || 0) + '（输入 ' + (summary.prompt_tokens || 0) + ' / 输出 ' + (summary.completion_tokens || 0) + '）', '')
            ]));
            if (!recent.length) {
              usageOut.appendChild(h('div.hint', { text: '本次服务启动以来暂无模型调用记录。' }));
              return;
            }
            usageOut.appendChild(h('div.hint', { text: '最近 ' + Math.min(10, recent.length) + ' 次调用（最新在前）：' }));
            recent.slice(0, 10).forEach(function (item) {
              var u = item && item.usage;
              var tokStr = u ? (u.total_tokens + ' tok（' + u.prompt_tokens + '+' + u.completion_tokens + '）') : '无 Token 明细';
              var statusStr = item && item.ok ? '成功' : ('失败：' + ((item && item.error_kind) || 'error'));
              var rowText = [
                String((item && item.ts) || '').replace('T', ' ').replace('Z', ''),
                (item && item.model) || '未记模型',
                statusStr,
                (item && item.finish_reason) || '-',
                ((item && item.elapsed_ms) != null ? item.elapsed_ms + ' ms' : '-'),
                tokStr
              ].join(' · ');
              usageOut.appendChild(h('div.hint', { style: { fontSize: '12px', lineHeight: '1.6' }, text: rowText }));
            });
          }
          function loadUsage() {
            if (usageLoading) return;
            if (!st.available) {
              renderUsageError('本地服务当前未连接，暂无法读取调用统计。');
              return;
            }
            usageLoading = true;
            renderUsageError('正在读取本机本次调用统计…');
            var reqPromise;
            if (global.AI && typeof AI.getUsage === 'function') {
              reqPromise = AI.getUsage();
            } else if (typeof global.fetch === 'function') {
              var base = (conf && conf.serviceBase) || '';
              reqPromise = global.fetch(base + '/api/ai/usage').then(function (r) {
                if (!r.ok) return { ok: false, error: { kind: 'service', http: r.status, message: 'HTTP ' + r.status } };
                return r.text().then(function (t) {
                  var parsed = JSON.parse(t);
                  return parsed && parsed.ok ? { ok: true, data: parsed.data || {} } : { ok: false, error: (parsed && parsed.error) || { kind: 'service', message: '接口返回异常' } };
                });
              }).catch(function (e) {
                return { ok: false, error: { kind: 'connection', message: (e && e.message) || '请求失败' } };
              });
            } else {
              usageLoading = false;
              renderUsageError('当前环境不支持读取调用统计。');
              return;
            }
            Promise.resolve(reqPromise).then(function (res) {
              usageLoading = false;
              if (!isAlive()) return;
              if (res && res.ok) { renderUsageData(res.data); return; }
              var err = (res && res.error) || {};
              if (err.http === 404 || /404/.test(String(err.message || ''))) {
                renderUsageError('当前本地服务暂未提供调用统计接口（不影响正常配置与批改）。');
              } else {
                renderUsageError('暂未获取到本次调用统计：' + (global.AI && AI.explainError ? AI.explainError(err) : (err.message || '接口未就绪')));
              }
            }).catch(function () {
              usageLoading = false;
              if (!isAlive()) return;
              renderUsageError('暂未获取到本次调用统计（不影响正常配置与使用）。');
            });
          }

          var usageBody = h('div.set-fold-body', [
            h('div.btn-row', [
              h('button.btn.sm', { type: 'button', text: '刷新本机调用统计', onclick: loadUsage })
            ]),
            usageOut
          ]);
          var usagePanel = h('details.set-fold', [
            h('summary.set-fold-summary', [
              h('span.set-fold-title', { text: '本机调用统计' }),
              usageSummaryPreview
            ]),
            usageBody
          ]);
          usagePanel.addEventListener('toggle', function () {
            if (usagePanel.open) loadUsage();
          });

          refreshBtn = h('button.btn.sm', {
            type: 'button',
            text: '↻ 刷新状态',
            onclick: function () {
              if (busy) return;
              setBusy(true);
              Promise.resolve().then(function () {
                return AI.refreshStatus();
              }).then(function () {
                if (!isAlive()) return;
                st = AI.state(); svc = st.status || {}; conf = AI.config();
                refreshConfirmed(svc);
                UI.toast(st.available ? '本地服务可用' : '本地服务不可用');
              }).catch(function (e) {
                if (!isAlive()) return;
                UI.toast('刷新状态失败：' + (global.AI && AI.explainError ? AI.explainError(e) : ((e && e.message) || '请重试')));
              }).then(function () {
                if (isAlive()) setBusy(false);
                else busy = false;
              });
            }
          });

          var urlField = UI.field('接口地址', urlIn);
          var presetField = UI.field('接口预设', providerSel);
          var keyField = UI.field('API 密钥', keyIn);
          var modelField = UI.field('模型', modelIn);

          // 注：公开版已因隐私考虑剥离个人本地网关状态栏及面板跳转交互。

          var urlRow = h('div.set-ai-row.set-ai-url-row', [urlField, presetField]);
          var keyRow = h('div.set-ai-row.set-ai-key-row', [keyField, keyBadge]);
          var modelRow = h('div.set-ai-row.set-ai-model-row', [modelField, listBtn]);

          var formEl = h('form.set-ai-form', {
            novalidate: true,
            onsubmit: function (e) {
              if (e && e.preventDefault) e.preventDefault();
              doSave();
            }
          }, [
            h('p.set-card-sub.set-ai-lead', {
              text: '点击「保存配置」后，批改、问 AI 和语文训练都会使用这份配置。'
            }),
            statusBox,
            warnBox,
            urlRow,
            urlHint,
            keyRow,
            modelRow,
            modelList,
            advanced,
            actions,
            out,
            h('div.hint.set-ai-security', {
              text: '密钥由本机服务管理，不写入浏览器存储、课程文件或学习备份。'
            }),
            usagePanel
          ]);

          var cardEl = UI.card(
            'AI 接口',
            null,
            formEl,
            refreshBtn
          );
          var headerBadge;
          function syncAiHeaderBadge() {
            var aiOk = !!(st.available && svc.configured);
            var txt = !st.available ? '未连接' : (aiOk ? '已就绪' : '未就绪');
            var cls = !st.available ? 'bad' : (aiOk ? 'ok' : 'warn');
            if (headerBadge && headerBadge.parentNode) {
              var nextBadge = UI.badge(txt, cls);
              headerBadge.parentNode.replaceChild(nextBadge, headerBadge);
              headerBadge = nextBadge;
            }
          }
          if (cardEl && cardEl.firstChild && cardEl.firstChild.firstChild && typeof cardEl.firstChild.insertBefore === 'function') {
            var aiOkInit = !!(st.available && svc.configured);
            headerBadge = UI.badge(!st.available ? '未连接' : (aiOkInit ? '已就绪' : '未就绪'), !st.available ? 'bad' : (aiOkInit ? 'ok' : 'warn'));
            cardEl.firstChild.insertBefore(headerBadge, cardEl.firstChild.firstChild.nextSibling);
          }

          wrap.appendChild(cardEl);
        })();
      })(aiSlot);

      /* ---------------- 4. 数据与备份 ---------------- */
      var attemptSum = (S.attempts || []).length + (S.question_attempts || []).length;
      var statsText = '当前记录：错题 ' + (S.wrongQuestions || []).length +
        ' · 测试 ' + (S.tests || []).length +
        ' · 复习 ' + (S.reviewQueue || []).length +
        (attemptSum ? ' · 作答 ' + attemptSum : '') +
        ' · 变更 ' + (S.changeLogs || []).length;

      var secBackup = h('section#set-sec-backup.set-card.set-anchor', [
        h('div.set-card-head', [
          h('div.set-card-head-left', [
            h('h2.set-card-title', { text: '数据与备份' }),
            h('span.set-card-sub', {
              text: '保存在本机 ' + storageLabel() + ' · 最后保存 ' + formatSavedTime(S.meta && S.meta.updatedAt)
            })
          ]),
          UI.badge(storageLabel(), storeOk ? 'ok' : 'bad')
        ]),
        h('div.set-backup-grid', [
          h('button.set-backup-tile.is-primary', {
            type: 'button',
            onclick: function () {
              UI.download('gk-five-subjects-backup-' + todayLocalDateStr() + '.json', Store.exportJSON());
              UI.toast('已导出备份');
            }
          }, [
            h('span.set-tile-icon', { text: '↓', 'aria-hidden': 'true' }),
            h('span.set-tile-body', [
              h('strong.set-tile-title', { text: '导出备份' }),
              h('span.set-tile-desc', { text: '备份学习进度、作答与复习记录（不含本机暂存的草稿纸与原题批注）' })
            ])
          ]),
          h('button.set-backup-tile', {
            type: 'button',
            onclick: function () {
              UI.pickFile(function (text, name) { openRestoreModal(text, name); });
            }
          }, [
            h('span.set-tile-icon', { text: '↑', 'aria-hidden': 'true' }),
            h('span.set-tile-body', [
              h('strong.set-tile-title', { text: '从备份恢复' }),
              h('span.set-tile-desc', { text: '选文件 → 预览 → 选择「合并（推荐）」或「替换」' })
            ])
          ])
        ]),
        h('div.set-backup-stats', { text: statsText }),
        h('details.set-fold', [
          h('summary.set-fold-summary', [
            h('span.set-fold-title', { text: '更多导出' }),
            h('span.set-fold-preview', { text: '待保存 / 原始数据 · 迁移前备份（排查问题时才需要）' })
          ]),
          h('div.set-fold-body.btn-row', [
            h('button.btn', {
              type: 'button',
              text: '导出待保存 / 原始数据',
              onclick: function () {
                UI.download('gk-recovery-' + todayLocalDateStr() + '.json', Store.recoveryJSON());
                UI.toast('已导出原始数据');
              }
            }),
            h('button.btn', {
              type: 'button',
              text: '导出迁移前备份',
              onclick: async function () {
                if (!global.StorageDB || typeof StorageDB.legacyBackup !== 'function') {
                  UI.toast('当前环境未启用迁移前备份读取');
                  return;
                }
                try {
                  var raw = await StorageDB.legacyBackup();
                  if (raw) UI.download('gk-before-migration-' + todayLocalDateStr() + '.json', raw);
                  else UI.toast('没有迁移前的旧数据；可使用上方「导出备份」。');
                } catch (e) { UI.toast(e.message, 6000); }
              }
            })
          ])
        ]),
        h('div.set-danger-zone', [
          h('div.set-danger-info', [
            h('div.set-danger-title', { text: '清空所有数据' }),
            h('div.set-danger-desc', { text: '删除全部学习记录且不可恢复；确认前会先引导导出备份' })
          ]),
          h('button.btn.danger', {
            type: 'button',
            text: '清空…',
            onclick: openClearDataModal
          })
        ])
      ]);

      /* ---------------- 5. 手机同步 ---------------- */
      var mobileStatusDot = h('span.set-status-dot.is-muted', { 'aria-hidden': 'true' });
      var mobileStatusText = h('span.set-mobile-status-text', { text: '正在检查电脑端同步服务状态…' });
      var mobileAddrWrap = h('div.set-mobile-addr-row', { hidden: true });
      var mobilePushBtn = h('button.btn.primary', {
        type: 'button',
        text: '上传快照',
        onclick: doPushMobile
      });
      var mobileExportBtn = h('button.btn', {
        type: 'button',
        text: '导出 JSON',
        onclick: function () {
          if (!Store.exportMobileSnapshot) return;
          UI.download('gk-mobile-status-' + todayLocalDateStr() + '.json',
            JSON.stringify(Store.exportMobileSnapshot(), null, 2));
          UI.toast('已导出手机端状态文件');
        }
      });

      function refreshMobileInfo() {
        var mySeq = ++mobileReqSeq;
        if (typeof global.fetch !== 'function' || !global.location || !/^https?:$/i.test(global.location.protocol || '')) {
          cachedMobileState = { offline: true };
          setDotTone(mobileStatusDot, 'muted');
          mobileStatusText.textContent = '当前为离线模式。可导出 JSON 文件，发送到手机后导入。';
          mobileAddrWrap.hidden = true;
          syncMobileOverview(null, '离线模式 · 可导出 JSON');
          return;
        }
        global.fetch('/api/mobile/info').then(function (r) { return r.json(); }).then(function (res) {
          if (mySeq !== mobileReqSeq || pageRoot.isConnected === false) return;
          if (!res || !res.ok || !res.data) {
            cachedMobileState = { offline: true };
            setDotTone(mobileStatusDot, 'muted');
            mobileStatusText.textContent = '暂未获取到同步服务信息。';
            mobileAddrWrap.hidden = true;
            syncMobileOverview(null, '暂未获取到同步信息');
            return;
          }
          var d = res.data;
          cachedMobileState = d;
          var urls = Array.isArray(d.urls) ? d.urls : [];
          var snapText = d.has_snapshot ? ('快照时间：' + formatSavedTime(d.exported_at)) : '尚未生成快照';
          if (d.lan_enabled) {
            setDotTone(mobileStatusDot, d.has_snapshot ? 'ok' : 'warn');
            mobileStatusText.textContent = '局域网同步已开启 · ' + snapText;
          } else {
            setDotTone(mobileStatusDot, 'muted');
            mobileStatusText.textContent = '当前为仅本机模式（桌面端或加 --lan 启动可开启局域网同步） · ' + snapText;
          }
          UI.clear(mobileAddrWrap);
          if (urls.length) {
            mobileAddrWrap.hidden = false;
            mobileAddrWrap.appendChild(h('span.hint', { text: '手机端填写地址：' }));
            urls.forEach(function (u) {
              mobileAddrWrap.appendChild(h('button.set-copy-pill', {
                type: 'button',
                title: '点击复制地址',
                text: u + ' · 复制',
                onclick: function () { UI.copy(u, '已复制地址：' + u); }
              }));
            });
          } else {
            mobileAddrWrap.hidden = true;
          }
          syncMobileOverview(d, null);
        }).catch(function () {
          if (mySeq !== mobileReqSeq || pageRoot.isConnected === false) return;
          cachedMobileState = { offline: true };
          setDotTone(mobileStatusDot, 'muted');
          mobileStatusText.textContent = '未检测到本地同步服务（可使用「导出 JSON」导入到手机）。';
          mobileAddrWrap.hidden = true;
          syncMobileOverview(null, '未连接 · 可导出 JSON');
        });
      }

      var secMobile = h('section#set-sec-mobile.set-card.set-anchor', [
        h('div.set-card-head', [
          h('div.set-card-head-left', [
            h('h2.set-card-title', { text: '手机同步' }),
            h('span.nav-pill', { text: '只读 APK' })
          ])
        ]),
        h('div.set-mobile-body', [
          h('div.set-mobile-info', [
            h('div.set-mobile-status', [mobileStatusDot, mobileStatusText]),
            mobileAddrWrap
          ]),
          h('div.btn-row.set-mobile-actions', [mobilePushBtn, mobileExportBtn])
        ])
      ]);

      /* ---------------- 5.5 开发看板（已拆入 js/ui/pages-settings-roadmap.js） ---------------- */
      var secRoadmap = (global.SettingsRoadmap && typeof SettingsRoadmap.renderSection === 'function')
        ? SettingsRoadmap.renderSection({ metrics: roadmapMetrics, makeSavedIndicator: makeSavedIndicator })
        : null;

      /* ---------------- 6. 关于与诊断 ---------------- */
      var srcCount = (global.COURSE && COURSE.sources && COURSE.sources.length) || 0;
      var logCount = (S.changeLogs || []).length;
      var debugText = S.settings.todayOverride ? ('模拟 Day ' + S.settings.todayOverride) : '使用真实日期';

      function aboutRow(title, rightNode, onclick) {
        return h('button.set-about-row', { type: 'button', onclick: onclick }, [
          h('span.set-about-title', { text: title }),
          h('span.set-about-right', Array.isArray(rightNode) ? rightNode : [rightNode, h('span.set-about-arrow', { text: '›', 'aria-hidden': 'true' })])
        ]);
      }

      var secAbout = h('section#set-sec-about.set-card.set-anchor', [
        h('div.set-card-head', [
          h('div.set-card-head-left', [
            h('h2.set-card-title', { text: '关于与诊断' })
          ])
        ]),
        h('div.set-about-list', [
          aboutRow('学生档案（旧版英语诊断）', h('span.hint', { text: '14 项' }), openProfileModal),
          aboutRow('数据来源登记', h('span.hint', { text: srcCount + ' 条' }), openSourcesModal),
          aboutRow('变更历史', h('span.hint', { text: logCount + ' 条' }), function () { App.go('changelog'); }),
          aboutRow('今日报告 · 计划校验', h('span.hint', { text: '查看' }), openDiagnosticsModal),
          aboutRow('调试：模拟「今天」日期', [
            h('span.nav-pill' + (S.settings.todayOverride ? '.is-warn' : ''), { text: debugText }),
            h('span.set-about-arrow', { text: '›', 'aria-hidden': 'true' })
          ], openDebugDayModal)
        ]),
        h('div.set-about-foot', {
          text: '纯静态前端 · 优先保存在本机 IndexedDB · 已完成课程与作答记录跨版本保留'
        })
      ]);

      /* 目录和窄屏下拉框共用分类。原位切换，保留未提交的表单和折叠状态。 */
      navAiDot = h('span.set-status-dot.is-' + aiInfo.tone, { 'aria-hidden': 'true' });
      navMobileDot = h('span.set-status-dot.is-muted', { 'aria-hidden': 'true' });
      var groups = [
        { title: '常用设置', items: [
          { section: secPrefs, label: '学习偏好' },
          { section: secAppearance, label: '外观与阅读' },
          { section: secTablet, label: '数位板快捷键' }
        ] },
        { title: '连接与数据', items: [
          { section: aiSlot, label: 'AI 接口', dot: navAiDot },
          { section: secMobile, label: '手机同步', dot: navMobileDot },
          { section: secBackup, label: '数据与备份' }
        ] },
        { title: '系统信息', items: [
          { section: secOverview, label: '服务状态' },
          { section: secAbout, label: '关于与诊断' },
          { section: secRoadmap, label: '开发看板' }
        ] }
      ];
      var sections = Object.create(null);
      var picker = h('select.set-toc-picker', {
        'aria-label': '选择设置分类',
        onchange: function () { showSection(picker.value); }
      });
      var nav = h('nav#setTocNav.set-toc-nav', { 'aria-label': '设置分类' }, [picker]);
      groups.forEach(function (group) {
        var list = h('ul.set-toc-list', { 'aria-label': group.title });
        var options = h('optgroup', { label: group.title });
        group.items.forEach(function (item) {
          if (!item.section) return;
          var key = item.section.id.slice('set-sec-'.length);
          sections[key] = item;
          item.section.setAttribute('aria-label', item.label);
          item.section.setAttribute('tabindex', '-1');
          mainCol.appendChild(item.section);
          item.button = h('button.set-toc-btn', {
            type: 'button', 'data-sec': key, 'aria-controls': item.section.id,
            onclick: function () { showSection(key); }
          }, [h('span.set-toc-label', { text: item.label }), item.dot]);
          list.appendChild(h('li.set-toc-item', [item.button]));
          options.appendChild(h('option', { value: key, text: item.label }));
        });
        picker.appendChild(options);
        nav.appendChild(h('div.set-toc-group', [h('div.set-toc-heading', { text: group.title }), list]));
      });
      pageRoot.appendChild(h('div.set-layout', [h('aside.set-toc-aside', [nav]), mainCol]));

      function selectSection(key) {
        if (activeSectionKey === 'tablet' && key !== 'tablet' && global.TabletMode && TabletMode.stopTester) {
          TabletMode.stopTester();
        }
        activeSectionKey = key;
        picker.value = key;
        Object.keys(sections).forEach(function (id) {
          var item = sections[id], selected = id === key;
          item.section.hidden = !selected;
          item.button.classList.toggle('is-active', selected);
          if (selected) item.button.setAttribute('aria-current', 'true');
          else item.button.removeAttribute('aria-current');
        });
      }

      function showSection(key, focusTarget) {
        if (pageRoot.isConnected === false || !sections[key]) return;
        selectSection(key);
        var section = sections[key].section;
        if (section.scrollIntoView) section.scrollIntoView({ block: 'start' });
        var target = focusTarget || section;
        if (target.focus) target.focus({ preventScroll: true });
      }

      var requested = pendingFocusSection;
      pendingFocusSection = '';
      var initial = requested || activeSectionKey;
      selectSection(sections[initial] ? initial : 'preferences');
      if (requested && requested !== 'preferences' && sections[requested]) {
        setTimeout(function () {
          if (activeSectionKey === requested && pageRoot.isConnected !== false) {
            showSection(requested, requested === 'ai' ? findFirstIncompleteAiInput() : null);
          }
        }, 0);
      }
      refreshMobileInfo();
      return pageRoot;
    }
  };
  if (global.PageLifecycle) {
    if (typeof PageLifecycle.registerDraftFlusher === 'function') {
      PageLifecycle.registerDraftFlusher('settings', flushPendingPrefs);
    }
    if (typeof PageLifecycle.registerPageCleanup === 'function') {
      PageLifecycle.registerPageCleanup('settings', 'settings', flushPendingPrefs);
    }
  }
})(window);
