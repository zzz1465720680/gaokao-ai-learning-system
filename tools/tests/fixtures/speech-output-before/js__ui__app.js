/* ==========================================================================
   app.js — 应用入口：路由 / 导航 / 主题 / 全局刷新
   ========================================================================== */
(function (global) {
  'use strict';
  var Pages = global.Pages = global.Pages || {};
  var h = UI.h;

  var current = 'today';
  var view, pageTitle, pageSub, nav, sidebar;

  function known(page) { return !!Pages[page]; }

  function go(page, opts) {
    if (!known(page)) page = 'today';
    if (global.Subjects) {
      if (page === 'physicsStudy' || page === 'physicsCheck') Subjects.select('physics');
      else if (page === 'subjectStudy') Subjects.select(Store.get().ui.studySubject || Subjects.active());
      else if (page === 'remediationStudy' && global.Remediation) { var remedial = Remediation.state()[Store.get().ui.remediationId]; if (remedial) Subjects.select(remedial.subject); }
      else if (page === 'courseStudy' || page === 'lesson') Subjects.select('english');
      else if (page === 'paperStudy' && global.Papers) { var paper=Papers.get(Store.get().ui.paperId); if(paper) Subjects.select(paper.subject); }
    }
    current = page;
    var S = Store.get();
    S.ui.lastPage = page; Store.save();
    if (global.location.hash !== '#' + page) {
      try { global.location.hash = page; } catch (e) {}
    }
    render();
    if (!opts || opts.scroll !== false) global.scrollTo(0, 0);
  }

  function render() {
    var page = Pages[current];
    if (!page) { current = 'today'; page = Pages.today; }
    try {
      UI.clear(view);
      UI.append(view, page.render());
      if (global.LearningUI) LearningUI.math(view);
    } catch (e) {
      console.error(e);
      UI.clear(view);
      UI.append(view, UI.card('渲染出错', null, h('pre.report', { text: String(e && e.stack || e) })));
    }
    pageTitle.textContent = typeof page.title === 'function' ? page.title() : page.title;
    if (pageSub) pageSub.textContent = typeof page.sub === 'function' ? page.sub() : (page.sub || '');
    // 导航高亮
    Array.prototype.forEach.call(nav.querySelectorAll('.nav-item'), function (a) {
      var navPage = { physicsStudy: 'courses', subjectStudy: 'courses', physicsCheck: 'today', remediation: 'records', remediationStudy: 'records', subjectToday: 'today', courseStudy: 'courses', paperStudy: 'papers', lesson: 'today' }[current] || current;
      a.classList.toggle('active', a.getAttribute('data-page') === navPage);
    });
    refreshChrome();
  }

  /** 只刷新页头/侧栏（不重绘页面），避免闪烁 */
  function refreshChrome() {
    var S = Store.get();
    var o = Engine.overall();
    var st = Engine.studyStatus();
    var subject = global.Subjects ? Subjects.active() : 'english';
    document.getElementById('brandVer').textContent = Subjects.registry[subject].name + ' · ' + (subject === 'english' ? S.meta.planVersion : '系统学习');
    var subjectSelect = document.getElementById('subjectSelect');
    if (subjectSelect) subjectSelect.value = subject;
    document.getElementById('footVer').textContent = S.meta.planVersion;
    var sb = document.getElementById('statusBadge');
    var todayStats=Engine.dayStats(o.dayNum);
    sb.textContent = 'Day ' + String(o.dayNum).padStart(3, '0') + ' · 已完成 '+todayStats.done+' 项';
    sb.className = 'badge ' + ({ ON_TRACK: 'ok', AHEAD: 'accent', BEHIND: 'bad', AT_RISK: 'warn', RECOVERY: 'info' }[st.status] || '');
    document.getElementById('sideDayInfo').textContent =
      'Day ' + String(o.dayNum).padStart(3, '0') + ' / ' + o.total + '　' + o.dayObj.date + ' ' + o.dayObj.weekday;
    document.getElementById('sideCountdown').textContent =
      '距高考 ' + o.daysLeft + ' 天　完成率 ' + o.taskPct + '%　连续 ' + S.streak.current + ' 天';
    if (subject !== 'english' && global.PhysicsUI) {
      var ps = PhysicsUI.summary(subject), data = Subjects.data(subject), name = Subjects.registry[subject].name;
      sb.textContent = name + ' · 已完成学习 ' + ps.done + ' 课'; sb.className = 'badge info';
      document.getElementById('sideDayInfo').textContent = name + ' · ' + data.modules.length + ' 个模块';
      document.getElementById('sideCountdown').textContent = '已完成 ' + ps.done + ' / ' + data.lessons.length + ' 课 · 到期复习 ' + ps.due + ' 课';
    }
    if (current === 'today' && global.StudyFlow) {
      var agenda = StudyFlow.plan(), tasks = agenda ? agenda.items : [];
      sb.textContent = '今天 · ' + tasks.filter(function(x){return StudyFlow.done(x);}).length + ' / ' + tasks.length + ' 项';
      sb.className = 'badge info';
      document.getElementById('brandVer').textContent = '五科 · 今日安排';
      document.getElementById('sideDayInfo').textContent = StudyFlow.today() + ' · 各科合计';
      document.getElementById('sideCountdown').textContent = '已安排 ' + tasks.reduce(function(n,x){return n+x.minutes;},0) + ' 分钟 · 按实际完成记录';
    }
    var saveState=Store.saveStatus();
    var alert=document.getElementById('storageAlert');
    alert.hidden=!saveState.error;alert.textContent=saveState.error || '';
    document.getElementById('footSave').textContent = saveState.pending ? (saveState.error || '正在保存…') : Store.storageAvailable()
      ? '已在 ' + (S.meta.updatedAt || '').replace('T', ' ').slice(0, 19) + ' 自动保存'
      : '⚠ 本机 localStorage 不可用，数据仅在本次会话有效，请及时导出';
  }

  function applyTheme() {
    var S = Store.get();
    var t = S.settings.theme || 'auto';
    var dark = t === 'dark' || (t === 'auto' && global.matchMedia &&
      global.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-paper', S.ui.paperTexture === false ? 'false' : 'true');
  }

  async function boot() {
    view = document.getElementById('view');
    pageTitle = document.getElementById('pageTitle');
    pageSub = document.getElementById('pageSub');
    nav = document.getElementById('nav');
    sidebar = document.getElementById('sidebar');

    await Store.initialize();
    Store.subscribe(refreshChrome);
    applyTheme();
    Engine.updateStreak();
    document.getElementById('subjectSelect').addEventListener('change', function () {
      if (!Subjects.select(this.value)) return;
      go(['today', 'masterplan', 'courses', 'kb', 'papers', 'records', 'settings'].indexOf(current) >= 0 ? current : 'today');
    });

    // 导航
    nav.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('.nav-item') : null;
      if (!a) return;
      e.preventDefault();
      go(a.getAttribute('data-page'));
      sidebar.classList.remove('open');
    });

    // 移动端菜单
    document.getElementById('menuBtn').addEventListener('click', function () {
      sidebar.classList.toggle('open');
    });
    view.addEventListener('click', function () { sidebar.classList.remove('open'); });

    // 主题切换
    document.getElementById('themeBtn').addEventListener('click', function () {
      var S = Store.get();
      var order = ['auto', 'light', 'dark'];
      S.settings.theme = order[(order.indexOf(S.settings.theme || 'auto') + 1) % 3];
      Store.save();
      applyTheme();
      UI.toast('主题：' + ({ auto: '跟随系统', light: '浅色', dark: '深色' })[S.settings.theme]);
    });

    // hash 路由
    global.addEventListener('hashchange', function () {
      var p = (global.location.hash || '').replace('#', '');
      if (p && p !== current && known(p)) go(p, { scroll: false });
    });
    if (global.matchMedia) {
      try {
        global.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
          if ((Store.get().settings.theme || 'auto') === 'auto') applyTheme();
        });
      } catch (e) {}
    }

    // 定期刷新（跨天时自动切换到新的"今天"）
    var lastDay = Engine.todayNum();
    setInterval(function () {
      var n = Engine.todayNum();
      if (n !== lastDay) { lastDay = n; render(); UI.toast('已进入新的一天：Day ' + n); }
    }, 60000);

    var startHash = (global.location.hash || '').replace('#', '');
    go(known(startHash) ? startHash : 'today', { scroll: false });

    // 探测本地 AI 服务（非阻塞；不可用时保持离线可用）
    if (global.AI) {
      AI.init().then(function () {
        refreshChrome();
        if (['today', 'lesson', 'settings', 'dashboard'].indexOf(current) >= 0) render();
        if (AI.state().available) {
          var st = AI.state().status || {};
          console.log('[AI] 本地服务可用；模式=' + (st.mode || '') + ' 已配置=' + !!st.configured + ' 模型=' + (st.model || ''));
        }
      }).catch(function (e) { console.warn('[AI] 本地服务探测失败：' + (e && e.message)); });
    }
  }

  global.App = {
    go: go,
    rerender: render,
    applyTheme: applyTheme,
    current: function () { return current; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
