/**
 * 高考语文高阶实训工作台 · 四大底层能力板块沉浸式 UI 与交互组件
 * 纯静态原生 JS（ES5 IIFE），遵循系统页面契约 Pages.chineseWorkbench
 *
 * 四大核心板块：
 * 1. 跨学科深度阅读与归纳 (deep_reading)
 * 2. 思辨写作与双粒度作文训练 (writing) —— 含「800 字考场全篇」与「骨架与核心段微练」
 * 3. 文言文与古诗沉浸伴读 (classical_poetry)
 * 4. 文学潜台词与细节细读 (literature_subtext)
 *
 * 核心持久化与交互铁律：
 * - 草稿以 Store.get().chineseWorkbench.drafts[itemId] 为唯一权威主存储
 * - 500ms 本地输入防抖到点后调用 Store.save(true) 立即落盘，杜绝层级防抖叠加
 * - 与五科客观掌握度 (progress) 严格物理隔离
 * - 彻底移除剧透填入输入框设计，保持独立思考纯洁性
 */
(function (global) {
  'use strict';

  var FONT_MIN = 14;
  var FONT_MAX = 22;
  var FONT_DEFAULT = 16;
  var WORK_MIN = 320;
  var WORK_MAX = 640;
  var WORK_DEFAULT = 420;
  var PREFS_STORAGE_KEY = 'gk.cwb.prefs.v1';

  function loadPrefs() {
    var out = { readFontSize: FONT_DEFAULT, workPaneWidth: WORK_DEFAULT };
    try {
      if (global.localStorage && typeof global.localStorage.getItem === 'function') {
        var raw = global.localStorage.getItem(PREFS_STORAGE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            var fs = Number(parsed.readFontSize);
            if (!isNaN(fs) && fs >= FONT_MIN && fs <= FONT_MAX) out.readFontSize = Math.round(fs);
            var ww = Number(parsed.workPaneWidth);
            if (!isNaN(ww) && ww >= WORK_MIN && ww <= WORK_MAX) out.workPaneWidth = Math.round(ww);
          }
        }
      }
    } catch (e) {}
    return out;
  }

  function savePrefs() {
    try {
      if (global.localStorage && typeof global.localStorage.setItem === 'function') {
        global.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({
          readFontSize: state.readFontSize,
          workPaneWidth: state.workPaneWidth
        }));
      }
    } catch (e) {}
  }

  function setStyleProp(el, prop, val) {
    if (!el || !el.style) return;
    if (String(prop).indexOf('--') === 0 && typeof el.style.setProperty === 'function') {
      el.style.setProperty(prop, String(val));
    } else {
      el.style[prop] = val;
    }
  }

  var initialPrefs = loadPrefs();

  var state = {
    currentSection: 'deep_reading',

    currentDeepId: 'CHI-DEEP-D01',
    currentEssayPromptId: 'CHI-ESSAY-01',
    currentClassicId: 'CHI-CLASSIC-C01',
    currentSubtextId: 'CHI-SUBTEXT-S01',
    microMode: false,
    microSourceLessonId: '',
    microModelOpen: false,

    essayGranularity: 'full',      // 'full' | 'skeleton'
    skeletonViewMode: 'plain',     // 'plain' | 'grid'

    translationMode: 'parallel',
    vocabDrawerOpen: false,
    vocabSearchQuery: '',
    activeKeywordCardId: null,
    activeHoverTrans: {},

    activeJargonId: null,
    deepModelOpen: false,
    activeSubtextId: null,
    subtextModelOpen: {},

    scaffoldOpen: true,
    essayModelOpen: false,

    dirOpen: false,
    metaPopoverOpen: false,
    guideCollapsed: {},

    deepRightTab: 'feynman',       // 'feynman' | 'confrontation' | 'model'
    deepFeynmanView: 'edit',       // 'edit' | 'diag' | 'compare'
    deepFeynmanDiagVer: 'v2',
    deepConfView: 'edit',          // 'edit' | 'diag' | 'compare'
    deepConfDiagVer: 'v2',
    essayRightView: 'edit',        // 'edit' | 'diag' | 'compare'
    essayDiagVer: 'v2',
    diagSubTab: 'points',
    activeQuestionIdx: {},
    questionViewMode: {},
    questionDiagVer: {},
    trapsOpen: {},
    v1SummaryOpen: {},

    // 会话级与持久化 UI 偏好状态
    railCollapsed: false,
    railFilter: 'all',             // 'all' | 'incomplete' | 'wait_v2'
    focusMode: false,
    readFontSize: initialPrefs.readFontSize,   // 14..22
    jargonHighlight: true,
    workPaneWidth: initialPrefs.workPaneWidth, // 320..640
    mobilePane: 'read',            // 'read' | 'work'

    cmdPaletteOpen: false,
    cmdPaletteQuery: '',
    cmdPaletteActiveIdx: 0,
    shortcutHelpOpen: false,

    // 高考作文答题卡状态
    essayDrawer: null,             // null | 'material' | 'scaffold' | 'model'
    essayViewMode: 'grid',         // 'grid' | 'plain'
    essayTimerRunning: false,
    essayTimerElapsed: 0,
    essayTimerStartedAt: 0,

    // 选区引用与活动编辑器
    selectionQuote: null,
    activeEditorId: 'cwbInputV1',
    highlightedParagraph: null,
    isComposing: false,

    evaluating: false,
    evaluatingV2: false,
    evaluatingKeys: {},

    fallbackDrafts: {},
    restoredFromStore: false,
    currentSliceId: 'slice-info-2024'
  };

  // 动态读取 AI.config()，不写死压低用户设置（至少 8000 tokens / 120s）
  function getEvalOpts(signal) {
    var conf = (global.AI && typeof global.AI.config === 'function') ? (global.AI.config() || {}) : {};
    var opts = {
      maxTokens: Math.max((conf && conf.maxTokens) || 8000, 8000),
      temperature: 0.1,
      timeoutMs: Math.max((conf && conf.timeoutMs) || 120000, 120000)
    };
    if (signal) opts.signal = signal;
    return opts;
  }

  var activeEvalControllers = {};

  function createEvalAbortController() {
    if (typeof global.AbortController === 'function') {
      return new global.AbortController();
    }
    var ctrl = {
      signal: { aborted: false },
      abort: function () { ctrl.signal.aborted = true; }
    };
    return ctrl;
  }

  function syncLegacyEvaluatingFlags() {
    var anyV1 = false;
    var anyV2 = false;
    var keys = Object.keys(state.evaluatingKeys || {});
    for (var i = 0; i < keys.length; i++) {
      if (!state.evaluatingKeys[keys[i]]) continue;
      if (keys[i].slice(-3) === ':v2') anyV2 = true;
      else anyV1 = true;
    }
    state.evaluating = anyV1;
    state.evaluatingV2 = anyV2;
  }

  function isEvalBusy(taskKey) {
    return !!(state.evaluatingKeys && state.evaluatingKeys[taskKey]);
  }

  function cancelEvalTask(taskKey, silent) {
    var ctrl = activeEvalControllers[taskKey];
    if (ctrl && typeof ctrl.abort === 'function') {
      try { ctrl.abort(); } catch (e) {}
    }
    delete activeEvalControllers[taskKey];
    if (state.evaluatingKeys) delete state.evaluatingKeys[taskKey];
    syncLegacyEvaluatingFlags();
    if (!silent) {
      toast('已取消 AI 诊断，草稿已保留');
      rerender();
    }
  }

  function cancelAllActiveEvals() {
    var keys = Object.keys(activeEvalControllers);
    for (var i = 0; i < keys.length; i++) {
      cancelEvalTask(keys[i], true);
    }
  }

  function isCurrentItemMatch(sectionKey, itemId) {
    var curSec = state.currentSection === 'logic_writing' ? 'writing' : state.currentSection;
    var tgtSec = sectionKey === 'logic_writing' ? 'writing' : sectionKey;
    if (curSec !== tgtSec) return false;
    if (tgtSec === 'deep_reading') {
      var d = getDeepReadingItem(state.currentDeepId);
      return !!(d && d.id === itemId);
    }
    if (tgtSec === 'writing') {
      var e = getEssayPromptItem(state.currentEssayPromptId);
      return !!(e && e.id === itemId);
    }
    if (tgtSec === 'classical_poetry') {
      var c = getClassicItem(state.currentClassicId);
      return !!(c && c.id === itemId);
    }
    if (tgtSec === 'literature_subtext') {
      var s = getSubtextItem(state.currentSubtextId);
      return !!(s && s.id === itemId);
    }
    return false;
  }

  function runWorkbenchEval(taskKey, evalParams, onDiag, errPrefix) {
    if (isEvalBusy(taskKey)) return;
    flushPendingDraftSave();
    var evaluator = global.ChineseEvaluator;
    if (!evaluator || typeof evaluator.evaluate !== 'function') {
      toast('ChineseEvaluator 未就绪');
      rerender();
      return;
    }
    var ctrl = createEvalAbortController();
    activeEvalControllers[taskKey] = ctrl;
    state.evaluatingKeys[taskKey] = true;
    syncLegacyEvaluatingFlags();
    rerender();

    evaluator.evaluate(evalParams, getEvalOpts(ctrl.signal)).then(function (res) {
      if (activeEvalControllers[taskKey] !== ctrl || (ctrl.signal && ctrl.signal.aborted) || (res && res.cancelled)) {
        return;
      }
      delete activeEvalControllers[taskKey];
      delete state.evaluatingKeys[taskKey];
      syncLegacyEvaluatingFlags();
      var diagData = extractDiagResult(res);
      if (diagData && typeof onDiag === 'function') {
        onDiag(diagData, res);
        flushDraftSave();
      }
      rerender();
    }).catch(function (err) {
      if (activeEvalControllers[taskKey] !== ctrl || (ctrl.signal && ctrl.signal.aborted)) {
        return;
      }
      delete activeEvalControllers[taskKey];
      delete state.evaluatingKeys[taskKey];
      syncLegacyEvaluatingFlags();
      toast((errPrefix || 'AI 诊断服务异常') + '：' + ((err && err.message) || '网络离线'));
      rerender();
    });
  }
  var DRAFT_SAVE_DEBOUNCE_MS = 500;
  var draftSaveTimer = null;
  var essayTimerHandle = null;
  var docOverlayBound = false;
  var PUNCT_KINSOKU = '，。、；：？！）》”’…—,.!?;:)]}';

  function getWorkPaneBounds(shellEl) {
    var minW = WORK_MIN;
    var maxCap = WORK_MAX;
    if (!shellEl || typeof shellEl.getBoundingClientRect !== 'function') {
      return { min: minW, max: maxCap };
    }
    var rect = shellEl.getBoundingClientRect();
    if (!rect || !rect.width || rect.width < 600) {
      return { min: minW, max: maxCap };
    }
    var railEl = typeof shellEl.querySelector === 'function' ? shellEl.querySelector('.cwb-rail') : null;
    var railW = 0;
    if (railEl && !railEl.hidden && !state.focusMode) {
      railW = (railEl.offsetWidth || (state.railCollapsed ? 56 : 210)) + 10;
    }
    var minReadW = 300;
    var resizerW = 10;
    var dynamicMax = Math.floor(rect.width - railW - resizerW - minReadW);
    var maxW = Math.max(minW, Math.min(maxCap, dynamicMax));
    return { min: minW, max: maxW };
  }

  function applyEffectiveWorkWidth(shellEl) {
    if (!shellEl) return;
    var bounds = getWorkPaneBounds(shellEl);
    var eff = Math.max(bounds.min, Math.min(bounds.max, state.workPaneWidth));
    setStyleProp(shellEl, '--cwb-work-w', eff + 'px');
    var sep = typeof shellEl.querySelector === 'function' ? shellEl.querySelector('.cwb-resizer') : null;
    if (sep) {
      sep.setAttribute('aria-valuemin', String(bounds.min));
      sep.setAttribute('aria-valuemax', String(bounds.max));
      sep.setAttribute('aria-valuenow', String(eff));
    }
  }

  function captureViewportSnapshot() {
    var doc = getDoc();
    if (!doc || typeof doc.querySelector !== 'function') return null;
    var snap = { readTop: 0, railTop: 0, paneTop: 0, focusId: null, selStart: null, selEnd: null };
    var rs = doc.querySelector('.cwb-read-scroll');
    if (rs) snap.readTop = rs.scrollTop || 0;
    var rl = doc.querySelector('.cwb-rail-scroll');
    if (rl) snap.railTop = rl.scrollTop || 0;
    var ps = doc.querySelector('.cwb-pane-scroll');
    if (ps) snap.paneTop = ps.scrollTop || 0;
    var act = doc.activeElement;
    if (act && act.id) {
      snap.focusId = act.id;
      try {
        if (typeof act.selectionStart === 'number') {
          snap.selStart = act.selectionStart;
          snap.selEnd = act.selectionEnd;
        }
      } catch (e) {}
    }
    return snap;
  }

  function restoreViewportSnapshot(snap, opts) {
    var doc = getDoc();
    if (!doc || typeof doc.querySelector !== 'function') return;
    var resetRead = !!(opts && opts.resetScroll);
    if (snap && !resetRead) {
      var rs = doc.querySelector('.cwb-read-scroll');
      if (rs && snap.readTop) rs.scrollTop = snap.readTop;
      var rl = doc.querySelector('.cwb-rail-scroll');
      if (rl && snap.railTop) rl.scrollTop = snap.railTop;
      var ps = doc.querySelector('.cwb-pane-scroll');
      if (ps && snap.paneTop) ps.scrollTop = snap.paneTop;
      if (snap.focusId && typeof doc.getElementById === 'function') {
        var el = doc.getElementById(snap.focusId);
        if (el && typeof el.focus === 'function' && !el.disabled) {
          try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
          if (snap.selStart != null && typeof el.setSelectionRange === 'function') {
            try { el.setSelectionRange(snap.selStart, snap.selEnd); } catch (e2) {}
          }
        }
      }
    }
    var shell = doc.querySelector('.cwb-shell');
    if (shell) applyEffectiveWorkWidth(shell);
    var rsNow = doc.querySelector('.cwb-read-scroll');
    if (rsNow) updateReadingScrollProgress(rsNow);
    if (global.Scratchpad && typeof Scratchpad.syncAnnotLayout === 'function') {
      try { Scratchpad.syncAnnotLayout(); } catch (e) {}
    }
    if (global.DoubtAnnotator && typeof DoubtAnnotator.scheduleRenderPins === 'function') {
      try { DoubtAnnotator.scheduleRenderPins(); } catch (e) {}
    }
  }

  function rerender(opts) {
    if (!isWorkbenchPageActive()) return;
    if (global.App && typeof global.App.rerender === 'function') {
      var snap = (opts && opts.resetScroll) ? null : captureViewportSnapshot();
      global.App.rerender();
      restoreViewportSnapshot(snap, opts);
      if (typeof global.requestAnimationFrame === 'function') {
        global.requestAnimationFrame(function () {
          if (isWorkbenchPageActive()) restoreViewportSnapshot(snap, opts);
        });
      }
    }
  }

  var lastRenderedRoot = null;
  var lastRootWasMounted = false;

  function isWorkbenchPageActive() {
    if (global.App && typeof global.App.current === 'function') {
      var cur = global.App.current();
      return cur === 'chineseWorkbench' || cur === 'chinese-workbench';
    }
    var doc = getDoc();
    if (!doc || !doc.body) return true;
    if (doc.body.classList && typeof doc.body.classList.contains === 'function') {
      if (doc.body.classList.contains('cwb-active-page')) return true;
    }
    if (typeof doc.querySelector === 'function' && doc.querySelector('.cwb-container')) {
      lastRootWasMounted = true;
      return true;
    }
    if (lastRenderedRoot) {
      if (lastRenderedRoot.parentNode) lastRootWasMounted = true;
      if (!lastRootWasMounted) return true;
    }
    return false;
  }

  function isEditableTarget(el) {
    if (!el || !el.tagName) return false;
    var tag = String(el.tagName).toUpperCase();
    if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return true;
    if (el.isContentEditable) return true;
    return false;
  }

  function toast(msg) {
    if (global.UI && typeof global.UI.toast === 'function') {
      global.UI.toast(msg);
    }
  }

  function getDoc() {
    return global.document || document;
  }

  /* ---------------- 数据层获取与降级兼容 ---------------- */

  function getRawData() {
    if (global.CHINESE_WORKBENCH_DATA) return global.CHINESE_WORKBENCH_DATA;
    if (global.ChineseWorkbenchData && global.ChineseWorkbenchData.DATA) return global.ChineseWorkbenchData.DATA;
    return null;
  }

  function getDeepReadingList() {
    var raw = getRawData();
    if (raw && raw.deep_reading && Array.isArray(raw.deep_reading.items) && raw.deep_reading.items.length > 0) {
      return raw.deep_reading.items;
    }
    if (global.ChineseWorkbenchData && typeof global.ChineseWorkbenchData.getDeepReadingList === 'function') {
      var list = global.ChineseWorkbenchData.getDeepReadingList();
      if (list && list.length > 0) return list;
    }
    return [
      {
        id: 'CHI-DEEP-D01',
        domain_code: 'D01',
        domain_name: '建筑与空间美学',
        title: '哥特式教堂的力学革命：飞扶壁如何重塑中世纪的光线与神圣空间',
        author: '学术精析组',
        source: '整编自中世纪建筑史经典学术推论',
        word_count: 2180,
        difficulty: 4,
        core_competencies: ['工程约束向美学体验的因果推演', '抽象结构秩序提炼', '技术机制与精神象征的辩证结合'],
        reading_guide: '阅读重点：关注作者如何通过拱顶侧推力的力学传递，推导出飞扶壁对墙体承重的解放，进而推导出大面积彩色玻璃花窗与神圣光线体验的诞生。',
        text_paragraphs: [
          { id: 1, text: '在西方建筑史上，中世纪早期的罗马风（Romanesque）教堂常常给后人留下沉重、封闭而昏暗的压抑印象。厚达数米的实心石墙、低矮笨拙的圆形拱顶，以及开在墙体上方宛如碉堡射击孔般的狭小窗洞，将自然光线隔绝在冰冷的石构建筑之外。在过去的艺术史叙事中，这种幽暗常被浪漫化地解释为中世纪神学对敬畏与神秘感的刻意营造，仿佛信徒唯有在不见天日的烛光晦暝中，方能体认造物主的威严与个人的渺小。然而，若以现代结构力学的理性目光重新审视，便会发现这种解释在因果逻辑上本末倒置：罗马风教堂的封闭与晦暗，绝非神学观念的自由选择，而是受制于石构建筑材料物理极限的无奈妥协。石材具备极高的抗压强度，却几乎无法承受抗拉应力；当工匠试图用石块搭建起覆盖整座中殿的半圆筒形拱顶时，巨大的自重沿着圆弧轨迹向两侧扩散，不可避免地产生了惊人的水平侧推力。这种侧推力像一双无形的巨手，时时刻刻企图将支撑拱顶的两侧墙体向外推倒。为了不让宏伟的石顶分崩离析，当时的建筑师唯一能采取的力学手段，就是以绝对的自重压制侧推力——将墙体砌筑得奇厚无比，并且极力避免在墙上开洞破坏受力连续性。沉重的石墙由此成了囚禁建筑师空间想象力的物理锁链。' },
          { id: 2, text: '摆脱这一力学困境的第一步技术突围，发生在拱券几何形态的革命性转变之中。十二世纪中叶，巴黎圣德尼修道院教堂的改建工程拉开了哥特式建筑的序幕。建筑师率先放弃了古罗马传承千年的正半圆形拱券，转而采用兼具结构效率与造型张力的尖拱（Pointed Arch）。从受力几何学来看，半圆拱顶的垂直荷载向外侧分流的角度极为平缓，因而产生庞大的水平横向推力；而尖拱由于拱顶曲率在顶点处交角变尖，重力矢量的传递方向被显著拉向垂直地面，从而大幅削减了沿水平方向撕裂墙体的分力。更具决定性意义的是，哥特建筑师将尖拱与交叉肋架拱（Ribbed Vault）精妙地熔于一炉。在传统的十字交叉拱顶中，全部石质曲面浑然一体，重量不加区分地均摊在整道墙体之上；而交叉肋架拱则如同一顶坚固雨伞的轻质骨架，先以坚硬规整的石质肋梁在空中搭出交叉骨网，再在肋梁之间填充较为轻薄的石板。这一发明在建筑力学上实现了质的跃迁：它成功将原本弥散在整面墙体上的连续面荷载，收敛、汇聚并重新分配为集中于少数几个支撑柱点上的集中荷载。从此，石顶不再像一整块沉重的大磨盘平压在墙头，整个建筑的受力脉络开始变得条理分明。' },
          { id: 3, text: '然而，即便交叉肋架拱将荷载集中化，在数万吨石料堆砌而成的数十米高空中，残余的侧推力依然足以摧毁任何纤细的立柱。真正的终极突破，在于哥特建筑师创造性发明了耸立于室外空间中的飞扶壁（Flying Buttress）。飞扶壁在形态上如同一道从主教堂高侧墙外沿斜向凌空飞跃的石拱手臂，它优雅地跨越了下方较低矮的侧廊屋顶，将主殿高耸拱顶所传递出的巨大横向推力，分毫不差地接引并传导给远离主殿外侧的独立沉重扶壁墩（Buttress Pier）。在传统的建筑范式中，所有的支撑构件与承重结构都必须包裹在建筑主体的室内轮廓之内；而飞扶壁的大胆构想，本质上是一场划时代的力学外挂与空间外挂革命。它通过在三维外部空间架设悬空传力桥梁，干净利落地完成了受力结构与围护界面的物理剥离。主教堂立面原本必须承担的抵抗倾覆力的生死包袱，被完全甩给了室外空旷处的厚实墩柱。' },
          { id: 4, text: '正是由于飞扶壁在外侧承担了所有致命的侧推力，中殿原本厚重的承重实墙在瞬间失去了存在的力学合法性。过去作为抵御崩塌主力军的连续石墙，现在退化为仅仅需要遮风挡雨的非承重围护构件。既然墙体不再挑起数万吨重担，建筑师便获得了前所未有的自由度：他们大刀阔斧地将原本厚实的石墙彻底掏空、凿除，将其骨架化为由束柱和纤细窗棂组成的通透框架体系。在沙特尔大教堂、亚眠大教堂以及巴黎圣礼拜堂中，人们惊讶地看到，耸立在数十米高空中的墙体几乎完全消融不见了，取而代之的是铺天盖地、纵贯数层的巨型彩色玻璃花窗（Stained Glass Windows）。原本以实墙为主导的封闭堡垒，彻底蜕变为一座由石质骨骼支撑起的巨大晶体温室。力学的精算不仅没有窒息审美，反而以惊人的穿透力彻底击碎了物质实体的桎梏。' },
          { id: 5, text: '这种由飞扶壁引发的力学分流所直接催生的光线剧场，瞬间与中世纪盛期托马斯·阿奎那的经院哲学以及伪狄奥尼修斯的新柏拉图主义神学发生了深刻共振。在圣德尼修道院院长叙热（Abbot Suger）的文字记载中，神圣的光线（Lux Nova）被赋予了最高阶的形而上学地位——光不是简单的物理照明，光本身就是上帝在被造物中流淌的至纯神性。当正午的太阳穿透高耸入云的玫瑰花窗，红、蓝、紫、金斑斓交错的光芒如同液态宝石倾泻在悬空的中殿石柱上，原本冰冷粗糙的石料似乎在一瞬间脱离了地球引力的束缚，变得轻盈、飘渺乃至纯粹精神化。信徒步入其中，视线被垂直向上的束柱线条无可阻挡地引向苍穹，耳畔回荡着回音缥缈的圣咏，周身沐浴在非尘世的神圣光辉中。这种前所未有的超验空间体验，彻底颠覆了罗马风时代的阴森与恐惧，将信徒带入由纯粹光线所构筑的微缩天国。然而这一切不可思议的宗教审美狂喜，追根溯源，全都发轫于数十米高墙外侧那几道默默抵抗着剪切与弯矩的石质斜撑。' },
          { id: 6, text: '回顾哥特式教堂的演化全景，我们可以清晰地提炼出一条从物理工程约束走向精神空间审美的严密推演逻辑。它向我们雄辩地证明：人类文明史上最动人心魄的美学飞跃，从来不是脱离物质现实的空中楼阁，亦非主观意志的孤立臆造，而是对技术约束进行极致理性破解之后所必然绽放的秩序之花。罗马风建筑师误以为唯有厚墙方能托起苍穹，哥特建筑师则通过尖拱、交叉肋骨与飞扶壁的三重接力，向自然界的重力法则做出了最高明的借力与分流。他们将毁灭性的破坏力化解为优美的传力几何，进而用工程的理性为人类的精神信仰开辟出前所未有的光之殿堂。建筑美学的本质，正是在这重力与光线的博弈与和解中获得了永恒的尊严。' }
        ],
        jargon_glossary: [
          { id: 'J01', term: '侧推力（Lateral Thrust）', context_paragraph: 1, plain_explanation: '石头拱顶在自身重力压迫下，像被压扁的面团一样不可避免地向两边倾倒挤压墙壁的巨大水平推力。', academic_definition: '拱券或拱顶在重力作用下产生沿水平方向向外推移支座的水平力分量，是石构建筑倾覆的主要物理原因。' },
          { id: 'J02', term: '交叉肋架拱（Ribbed Vault）', context_paragraph: 2, plain_explanation: '像坚固折叠伞的钢质骨架一样，将整个屋顶的重力汇聚到几个特定支撑点上的石质肋梁系统。', academic_definition: '由十字交叉布置的石质拱肋构成骨架、在其间填充较轻石材砌块的拱顶结构，可将面荷载集中为点荷载。' },
          { id: 'J03', term: '飞扶壁（Flying Buttress）', context_paragraph: 3, plain_explanation: '从教堂高墙斜向飞跃伸出的一道石拱“手臂”，把室内的倾倒力引流到室外远处的粗大石墩上。', academic_definition: '由主殿外墙顶部的斜向飞拱与室外独立扶壁墩组合构成的空间受力体系，用于承受拱顶水平侧推力。' }
        ],
        logic_chain: {
          target_to_overturn: '传统观点认为罗马风教堂的幽暗封闭纯属神学对敬畏感的刻意追求。',
          core_thesis: '哥特式空间革命是一场由飞扶壁力学分流驱动的工程解放，工程秩序直接创造了光线神学的美学奇迹。',
          logical_structure_type: '工程力学机制向精神美学空间因果递进链',
          reasoning_steps: [
            { step: 1, mechanism: '半圆拱产生巨大侧推力，迫使罗马风采用厚实实墙；尖拱与交叉肋架拱初步将面荷载转化为柱点集中荷载。', evidence: '第1-2段石材抗压不抗拉特性与巴黎圣德尼修道院改建。', deduction: '力学传递从盲目抗压转向几何分流。' },
            { step: 2, mechanism: '飞扶壁实现承重结构与建筑围护界面物理剥离，将侧推力跨越侧廊完全甩给室外扶壁墩。', evidence: '第3段飞扶壁如同斜向石拱手臂跨越侧廊屋顶。', deduction: '中殿墙体失去承重合法性，石墙得以全面掏空为彩色玻璃花窗。' },
            { step: 3, mechanism: '通透的骨架结构与彩色光线发生共振，将经院哲学的新柏拉图主义神圣光线体验推向顶峰。', evidence: '第4-5段圣德尼院长叙热对Lux Nova（神圣之光）的赞颂。', deduction: '工程精算与材料秩序最终升华为超验美学狂喜。' }
          ]
        },
        feynman_summary: {
          prompt: '请用通俗大白话，在 180 字左右向没有建筑力学背景的朋友讲清楚：为什么说“飞扶壁”是让教堂能够装上巨大彩色玻璃窗的真正幕后功臣？',
          target_word_limit: { min: 140, max: 220, ideal: 180 },
          key_logical_nodes: ['石拱顶产生外推墙体的巨大侧推力', '飞扶壁在室外像手臂一样把推力接走', '原本承重的实心厚墙彻底解放不用受力', '墙体得以掏空换成巨大彩色玻璃窗'],
          redundancy_traps: ['不要罗列圣德尼、沙特尔等具体教堂名字', '不要大段描写玻璃花窗的颜色好看', '严禁直接抄录原文学术定义'],
          model_summary: '以前教堂用石头砌拱顶，沉重的屋顶会像挤面团一样拼命把两边墙壁向外推倒，工匠只能把墙砌成数米厚的实心堡垒不敢开大窗。哥特建筑师发明了飞扶壁，相当于在室外架起一道凌空飞跃的石拱手臂，把屋顶向外的推力在空中直接接走、传给远处的石墩。这样一来，大殿的墙壁彻底卸下了抗倒塌的重担，建筑师就能大胆掏空石墙，换上铺天盖地的彩色玻璃花窗！',
          model_summary_word_count: 165
        },
        dialectical_confrontation: {
          question: '有人认为：“飞扶壁完全暴露在教堂建筑物外部，如同给原本神圣纯粹的建筑外立面打上了一堆杂乱笨拙的工程补丁，这证明哥特建筑在美学上是不成熟的。”请结合本文推导逻辑，反驳这一观点。',
          confrontation_type: 'counter_argument',
          model_response: '这一观点割裂了工程逻辑与形式美学的内在统一。首先，飞扶壁并非遮掩缺陷的被动补丁，而是人类首次将深奥隐蔽的力学受力路径完全外显化、雕塑化的主动创新，其凌空飞跃的弧线本身构成了极具动感与张力的外部空间韵律。其次，正是飞扶壁在外部空间的勇敢承担，才彻底消解了内部厚墙的沉重压迫，换来了室内剔透纯净的“光线奇迹”。建筑美学的成熟不在于将受力构件虚伪地包裹在内，而在于以极致理性的工程结构创造出前所未有的精神体验，飞扶壁正是结构真诚性与空间超越性的完美统一。',
          scoring_criteria: [
            { point: '指出飞扶壁是力学外显与空间雕塑化，具备独特的结构力学张力美', score: 3 },
            { point: '阐明外在承担与内在光线奇迹的因果辩证关系（外舍内得）', score: 3 }
          ]
        }
      }
    ];
  }

  function getDeepReadingItem(id) {
    var raw = getRawData();
    if (raw && raw.deep_reading && raw.deep_reading.by_id && raw.deep_reading.by_id[id]) {
      return raw.deep_reading.by_id[id];
    }
    var list = getDeepReadingList();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return list[0];
  }

  function getEssayPrompts() {
    var raw = getRawData();
    if (raw && raw.logic_writing && raw.logic_writing.prompts_800w && Array.isArray(raw.logic_writing.prompts_800w.prompts) && raw.logic_writing.prompts_800w.prompts.length > 0) {
      return raw.logic_writing.prompts_800w.prompts;
    }
    if (global.ChineseWorkbenchData && typeof global.ChineseWorkbenchData.getEssayPrompts === 'function') {
      var list = global.ChineseWorkbenchData.getEssayPrompts();
      if (list && list.length > 0) return list;
    }
    return [
      {
        id: 'CHI-ESSAY-01',
        title: '2024年全国新课标I卷 · 答案与问题',
        exam_source: '2024年高考全国新课标I卷作文真题',
        material: '随着互联网的普及、人工智能的应用，越来越多的问题能很快得到答案。那么，我们的问题会越来越少吗？\n以上材料引发了你怎样的联想和思考？请写一篇文章。',
        core_tension: '看似“技术能提供海量答案，问题将逐渐被解决”，实则“机器产出的确定性答案只是信息的重组收敛，它促使人类的提问从浅层知识检索跃升为对本质价值、伦理边界与未知荒野的深度追问”。',
        concept_framing: '清晰界定“解答性答案”（信息收敛）与“探询性问题”（认知发散）。问题的减少只发生在封闭式事实检索领域，在开放式价值探寻领域，问题反而因答案的丰沛而空前繁衍。',
        four_step_scaffold: {
          qi_introduction: '起（120-150字）：从现实技术图景切入，界定“确定性解答”与“开拓性发问”，确立核心立意——AI缩短了答案的物理距离，却拉长了人类提出好问题的智识地平线。',
          cheng_elaboration: '承（280-320字）：正向推导底层机理，阐明为什么答案的激增反而会催生更高维的问题：当工具性知识被算法秒级解答，人类得以从繁重记忆中解放，直面伦理抉择与意义追问。',
          zhuan_steelmanning: '转（240-280字）：立钢人论证，先承认在规则闭环领域人类浅层提问确实在减少；进而指出若人类放弃主体性发问，便会沦为算法数据流的附庸与思维囚徒。',
          he_resolution: '合（140-180字）：收束现实，青年当在这个被现成答案填满的时代，保持对未知的敬畏，以批判性发问守护人的主体性与智识尊严。'
        },
        model_essay: {
          title: '在确定性答案的尽头重新提问',
          word_count: 926,
          content: '当算法在数秒内吐出浩繁的参考答案，世界似乎正在被一种前所未有的确定性所填满。从事实检索到数理推演，技术以前所未有的效率抚平着求知者的困惑。然而，面对“我们的问题会越来越少吗”这一时代叩问，若将“问题”窄化为单纯的信息匮乏，便会得出技术终将终结人类好奇心的虚妄结论。答案的激增从未消解问题的生命力，它只是卸下了人类记忆常识的沉重包袱，在确定性答案的尽头，为高阶思考开拓了更为辽阔的追问疆域。\n\n答案的丰沛不仅不会扼杀问题，反而在更高维度上催生出更深刻的困惑。在知识获取的漫长历史中，人类的大量心智曾被耗费在“是什么”与“在哪里”的初级事实检索上。当智能终端将浩瀚知识库压缩于方寸之间，工具理性以极速解答了经验层面的收敛性问题，人类才真正获得了将目光投向深渊的从容。正如望远镜的发明从未缩减夜空的奥秘，反而以群星的显现揭示了更深邃的虚空；当既定路径上的阻碍被技术一一扫清，“我们该向何处去”、“何为值得度过的人生”等涉及伦理抉择与价值锚定的发散性元问题，才彻底摆脱了琐碎信息的遮蔽，以冰山般的磅礴姿态横亘在现代人面前。技术解答了事实，却把意义的荒原完整留给了人类。\n\n诚然，在规则明确、边界封闭的技能与计算领域，人类琐碎甚至重复的日常提问确实在急剧减少。依靠机械刷题与死记硬背建立起来的低阶知识壁垒，在生成式算法面前正加速瓦解。但这绝不意味着人类提问总量的萎缩，而是倒逼着提问质量的深刻跃迁。倘若因工具的便捷而沉溺于算法喂养的即时满足，将思维主动权完全让渡给机器的确定性输出，人类便极易在思维的舒适区中退化为缺乏怀疑精神的数据容器，丧失凝视复杂性与抵御信息茧房的自省耐力。正因标准答案唾手可得，对答案背后权力逻辑的审视、对算法固有偏见的质疑，才构成了当代最具锋芒的思想防线。\n\n真正的智识尊严，从来不取决于你的行囊中储存了多少现成答案，而取决于你在面对未知的暗夜时能否掷出照亮前路的问题火把。身处这个被秒级解答所包裹的时代，青年当拒绝沦为确定性结论的平庸附庸。以清醒的批判理性审视现成答案，以勇敢的探索意志向未被定义的复杂真实深情发问——因为在一切伟大文明的演进史上，唯有那些不肯在现成答案前止步的深沉追问，才能真正引领人类穿越历史的迷雾。'
        },
        scoring_rubric: {
          dimensions: [
            { name: '审题立意', score: 15, criteria: '抓住“答案越快，问题是否越少”的核心张力，准确界定“收敛解答”与“发散追问”能级差异。' },
            { name: '论证结构', score: 15, criteria: '严格遵循起承转合四步结构，有正向因果机理推演与钢人论证，逻辑咬合紧密。' },
            { name: '论据素材', score: 15, criteria: '以认知科学、技术哲学与时代情境为论据支撑，论证密度极高。' },
            { name: '语言表达', score: 15, criteria: '句式长短交错，动词驱动有力，消灭冗余套话，兼具学术严密性与文学张力。' }
          ]
        }
      }
    ];
  }

  function getEssayPromptItem(id) {
    var raw = getRawData();
    if (raw && raw.logic_writing && raw.logic_writing.prompts_by_id && raw.logic_writing.prompts_by_id[id]) {
      return raw.logic_writing.prompts_by_id[id];
    }
    var list = getEssayPrompts();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return list[0];
  }

  function getClassicList() {
    var raw = getRawData();
    if (raw && raw.classical_poetry && Array.isArray(raw.classical_poetry.items) && raw.classical_poetry.items.length > 0) {
      return raw.classical_poetry.items;
    }
    if (global.ChineseWorkbenchData && typeof global.ChineseWorkbenchData.getClassicList === 'function') {
      var list = global.ChineseWorkbenchData.getClassicList();
      if (list && list.length > 0) return list;
    }
    return [
      {
        id: 'CHI-CLASSIC-C01',
        code: 'C01',
        title: '李陵之祸与陇西名将之困',
        author: '班固 / 司马迁',
        source: '《汉书·李陵传》与《报任安书》选段',
        era: '西汉',
        intro: '天汉二年，李陵率步卒五千深入匈奴重围，孤军转战千里，杀敌过万，矢尽粮绝后受降。汉武帝震怒，群臣唾骂，唯太史公司马迁力陈李陵忠勇死节之志，触怒龙颜身受腐刑。本篇生动再现名将绝境求存与西汉帝王心术的剧烈冲突。',
        sentence_pairs: [
          { sentence_id: 1, original: '李陵既生降，武帝怒，族其家。', translation: '李陵活着投降了匈奴之后，汉武帝十分震怒，下令诛灭了他的全家。', grammar_note: '“既”连词，表……之后；“族”名词活用作动词，灭族。' },
          { sentence_id: 2, original: '司马迁以为陵事亲孝，与士信，常思奋不顾身以殉国家之急。', translation: '司马迁认为李陵侍奉父母孝顺，与士卒交往讲信义，常常想着奋不顾身来拯救国家的危难。', grammar_note: '“事”侍奉；“殉”为……献身；“急”危急之事。' },
          { sentence_id: 3, original: '陵提步卒不满五千，深践戎马之地，足历王庭，垂饵虎口，横挑强胡。', translation: '李陵率领不满五千的步兵，深入敌寇军马纵横的领地，涉足单于王庭，如同把肉悬在虎口，昂首挑战凶悍的胡人。', grammar_note: '“提”率领；“践”踩踏、涉足；“横”傲然。' },
          { sentence_id: 4, original: '陵转战千里，矢尽道穷，救兵不至，士卒死伤如积。', translation: '李陵率部转战千里，箭矢射尽，退路断绝，朝廷救兵迟迟不到，士卒死伤堆积如山。', grammar_note: '“穷”困窘、绝境；“如积”名词作状语，像堆积一样。' }
        ],
        keyword_cards: [
          { card_id: 'C01-KW01', sentence_id: 1, word: '族', word_type: 'real', gaokao_frequency: 'high', in_sentence_meaning: '灭族、诛灭家族（名词作动词）', standard_gaokao_meanings: [{ meaning: '灭族、诛灭（动词）', example: '《阿房宫赋》“族秦者秦也，非天下也”' }, { meaning: '家族、同姓亲属（名词）', example: '《师说》“士大夫之族，曰师曰弟子云者”' }, { meaning: '类、属（名词）', example: '《庖丁解牛》“每至于族，吾见其难为”' }] },
          { card_id: 'C01-KW02', sentence_id: 2, word: '殉', word_type: 'real', gaokao_frequency: 'medium', in_sentence_meaning: '为……献身、牺牲', standard_gaokao_meanings: [{ meaning: '为国家/事业献身（动词）', example: '“常思奋不顾身以殉国家之急”' }] }
        ],
        comprehension_checks: [
          {
            id: 'CHI-CLASSIC-C01-Q01',
            type: 'translation',
            stem: '把文中画横线的句子翻译成现代汉语：李陵既生降，武帝怒，族其家。',
            target_sentence_id: 1,
            score: 4,
            scoring_points: ['既：……之后（1分）', '生降：活着投降（1分）', '族：灭族、诛杀全家（1分）', '大意通顺（1分）'],
            model_translation: '李陵活着投降了匈奴之后，汉武帝十分震怒，下令诛灭了他的全家。'
          }
        ]
      }
    ];
  }

  function getClassicItem(id) {
    var raw = getRawData();
    if (raw && raw.classical_poetry && raw.classical_poetry.by_id && raw.classical_poetry.by_id[id]) {
      return raw.classical_poetry.by_id[id];
    }
    var list = getClassicList();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return list[0];
  }

  function getVocabularyIndex() {
    var raw = getRawData();
    if (raw && raw.classical_poetry && Array.isArray(raw.classical_poetry.vocabulary_index)) {
      return raw.classical_poetry.vocabulary_index;
    }
    return [
      { word: '族', type: 'real', total_occurrences: 4, occurrences: [{ item_id: 'CHI-CLASSIC-C01', sentence_id: 1, card_id: 'C01-KW01', meaning_in_context: '灭族、诛灭家族' }] },
      { word: '殉', type: 'real', total_occurrences: 2, occurrences: [{ item_id: 'CHI-CLASSIC-C01', sentence_id: 2, card_id: 'C01-KW02', meaning_in_context: '为……献身' }] },
      { word: '穷', type: 'real', total_occurrences: 5, occurrences: [{ item_id: 'CHI-CLASSIC-C01', sentence_id: 4, card_id: 'C01-KW03', meaning_in_context: '困窘、绝境' }] }
    ];
  }

  function getSubtextList() {
    var raw = getRawData();
    if (raw && raw.literature_subtext && Array.isArray(raw.literature_subtext.items) && raw.literature_subtext.items.length > 0) {
      return raw.literature_subtext.items;
    }
    if (global.ChineseWorkbenchData && typeof global.ChineseWorkbenchData.getSubtextList === 'function') {
      var list = global.ChineseWorkbenchData.getSubtextList();
      if (list && list.length > 0) return list;
    }
    return [
      {
        id: 'CHI-SUBTEXT-S01',
        code: 'S01',
        title: '徐则臣《放牛记》：沉默河流上的成人仪式',
        author: '徐则臣',
        source: '选自短篇散文《放牛记》（2024新课标I卷文学类阅读同源名篇）',
        theme: '成长中的隐秘恐惧、少年自尊与克制叙事',
        reading_guide: '细读重点：注意少年在险滩中反复甩牛鞭的动作、拒绝擦脸的微反应，以及作者对夜色水声的克制白描，品味人物未言之意的心理博弈。',
        paragraphs: [
          { id: 1, text: '我们把牛赶进水里。起初水只没过牛蹄子，走着走着，水就漫上了牛肚子。牛开始感到吃力，仰起脖子，鼻孔呼哧呼哧喷着白气。河面很宽，天边的暮色像浓墨一样化开，对岸的树林只剩下一团团青黑色的影子。' },
          { id: 2, text: '天彻底黑下来，水声变大，像一匹野兽在暗处喘气。他把鞭子在水里狠狠甩了一下，水花溅到脸上，他没擦。水流猛地撞击着大腿，冰凉刺骨，脚下的泥沙飞快地塌陷流走。' },
          { id: 3, text: '他回头看我一眼，眼神在暗夜里亮了一下，什么也没说，又转过头去盯住领头的芦花公牛。水已经漫到了胸口，牛群在旋涡边缘打转，骚动不安。他没有喊叫，只是把缰绳在手腕上死死缠了两圈，双脚像钉子一样扎进河床的碎石堆里。' },
          { id: 4, text: '上岸的时候，两头牛累得瘫在泥滩上直喘粗气。我们俩靠着一棵老槐树坐下，浑身湿透，牙齿不可遏制地打战。他从口袋里掏出一盒被水泡软的火柴，划了第一根，灭了；又划了第二根，还是灭了。他把火柴盒攥在手心里，捏成了一团烂纸浆，仰头看着头顶被树叶割碎的星空，忽然低声骂了一句，嘴角却微微扯起一点弧度。' }
        ],
        subtext_annotations: [
          {
            id: 'S01-SUB01',
            paragraph_id: 2,
            quote: '他把鞭子在水里狠狠甩了一下，水花溅到脸上，他没擦。',
            surface_action: '用力挥动皮鞭拍打水面，脸庞沾湿却任凭河水流淌。',
            unspoken_subtext: '表面上是驱赶牛群的粗粝动作，内心深处其实是对黑夜急流的极度恐慌；‘没擦’不仅是对恶劣环境的身体抵抗，更是在同伴面前竭力维护自尊、强装镇定的少年倔强——他绝不允许自己流露出一丝退缩。',
            narrative_device: '反常动作代心理与冰山留白'
          },
          {
            id: 'S01-SUB02',
            paragraph_id: 3,
            quote: '他回头看我一眼，眼神在暗夜里亮了一下，什么也没说，又转过头去盯住领头的芦花公牛。',
            surface_action: '在生死交界的漩涡旁无言回望同伴，随后迅速收回视线全神贯注盯紧头牛。',
            unspoken_subtext: '这一眼中包含着确认同伴生死的极度关切，但在男子汉成人仪式的严苛自尊约束下，他不能开口问‘你怕不怕’。迅速转头盯牛，是将恐慌强行转化为对生存局面的掌控。',
            narrative_device: '眼神特写与沉默留白'
          }
        ],
        contrastive_analyses: [
          {
            id: 'S01-CONTR01',
            paragraph_id: 2,
            master_original: '他把鞭子在水里狠狠甩了一下，水花溅到脸上，他没擦。',
            mediocre_rewrite: '他心里非常害怕，为了掩饰内心的恐惧，他只能用力地挥舞鞭子，任凭冰冷的河水溅在脸上也顾不上擦。',
            dimensional_comparison: {
              rhythm_and_syntax: '名家原句两个短句“狠狠甩了一下”、“他没擦”连缀，节奏短促冷峻；改写句滥用“非常”、“只能”等冗长副词与因果连词，句式拖沓散碎。',
              imagery_density: '原句纯以水花、皮鞭与脸庞三组冷触觉物态呈现；改写句被抽象的“恐惧”、“掩饰”等心理概念抽干了现场感。',
              rhetorical_efficacy: '原句留白深远，以“没擦”这一反常动作驱动读者自行破译心理冰山；改写句把潜台词直接说破嚼烂，毫无艺术回味。'
            },
            writing_takeaway: '写人物内心的强烈情绪，切忌直接罗列“恐惧”、“悲伤”等说明性词汇，用一组反常的物理动作和生理微反应进行物化定格，表现力高出数倍。'
          }
        ],
        reading_questions: [
          {
            id: 'CHI-SUBTEXT-S01-Q01',
            stem: '文中第 2 段写少年“他把鞭子在水里狠狠甩了一下，水花溅到脸上，他没擦”，请结合上下文深入分析这一细节蕴含的人物心理。（6分）',
            score: 6,
            thinking_flaws_to_avoid: ['严禁套用“表现了他热爱劳动/勤劳勇敢”等脸谱化政治套话', '严禁停留在“水流太急他来不及擦”等纯生理表层解释'],
            rubric: [
              '指出“狠狠甩鞭”是对黑夜急流凶险的本能恐惧与自我壮胆（2分）',
              '分析“没擦”是在同伴面前强装镇定、绝不认怂的少年自尊心与倔强（2分）',
              '提炼反常动作代心理与冰山原则的克制抒情技法（2分）'
            ],
            model_answer: '① 恐惧与壮胆：在天黑水深、水流如野兽喘息的险境中，狠狠甩鞭击水并非单纯赶牛，而是少年宣泄内心恐慌、试图借助声响压制恐惧的自我壮胆之举；\n② 倔强与自尊：“水花溅面而不擦”，体现了少年在成年考验面前不甘示弱的倔强心理，他在同伴面前竭力克制惊慌，维护男孩子的坚毅尊严；\n③ 技法效果：作者以极度克制的客观动作白描替代主观心理剖析，以微细节折射少年的成人仪式心理搏斗，具有冰山留白的动人力量。'
          }
        ]
      }
    ];
  }

  function getSubtextItem(id) {
    var raw = getRawData();
    if (raw && raw.literature_subtext && raw.literature_subtext.by_id && raw.literature_subtext.by_id[id]) {
      return raw.literature_subtext.by_id[id];
    }
    var list = getSubtextList();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return list[0];
  }

  /* ---------------- M3 独立容器读写与 500ms 原子落盘 ---------------- */

  function getWorkbenchContainer() {
    var store = global.Store;
    if (!store || typeof store.get !== 'function') return null;
    var root;
    try { root = store.get(); } catch (e) { return null; }
    if (!root || typeof root !== 'object') return null;
    var wb = root.chineseWorkbench;
    if (!wb || typeof wb !== 'object') {
      wb = {
        version: 1,
        activeSliceId: 'CHI-DEEP-D01',
        drafts: {},
        sessions: [],
        documents: {},
        essays: {},
        migratedAt: null
      };
      try { root.chineseWorkbench = wb; } catch (e) { return null; }
    }
    if (!wb.drafts || typeof wb.drafts !== 'object') wb.drafts = {};
    return wb;
  }

  function peekDraft(itemId) {
    var wb = getWorkbenchContainer();
    var bucket = wb ? wb.drafts : state.fallbackDrafts;
    return (bucket && bucket[itemId]) ? bucket[itemId] : null;
  }

  function getItemDraft(itemId) {
    var wb = getWorkbenchContainer();
    var bucket = wb ? wb.drafts : state.fallbackDrafts;
    if (!bucket[itemId] || typeof bucket[itemId] !== 'object') {
      bucket[itemId] = {
        title: '',
        v1: '',
        v2: '',
        feynman: '',
        confrontation: '',
        confV2: '',
        confShowV2: false,
        confDiag2: null,
        showV2: false,
        quizAnswers: {},
        transAnswers: {},
        checkAnswers: {},
        classicDiags: {},
        classicV2: {},
        classicShowV2: {},
        classicDiag2: {},
        subtextAnswers: {},
        subtextDiags: {},
        subtextV2: {},
        subtextShowV2: {},
        subtextDiag2: {},
        diag1: null,
        feynmanDiag2: null,
        diag2: null,
        updatedAt: null
      };
    }
    var d = bucket[itemId];
    if (typeof d.title !== 'string') d.title = '';
    if (typeof d.v1 !== 'string') d.v1 = '';
    if (typeof d.v2 !== 'string') d.v2 = '';
    if (typeof d.feynman !== 'string') d.feynman = d.v1 || '';
    if (typeof d.confrontation !== 'string') d.confrontation = '';
    if (typeof d.confV2 !== 'string') d.confV2 = '';
    if (typeof d.confShowV2 !== 'boolean') d.confShowV2 = false;
    if (typeof d.confDiag2 === 'undefined') d.confDiag2 = null;
    if (typeof d.showV2 !== 'boolean') d.showV2 = false;
    if (!d.quizAnswers || typeof d.quizAnswers !== 'object') d.quizAnswers = {};
    if (!d.transAnswers || typeof d.transAnswers !== 'object') d.transAnswers = {};
    if (!d.checkAnswers || typeof d.checkAnswers !== 'object') d.checkAnswers = {};
    if (!d.classicDiags || typeof d.classicDiags !== 'object') d.classicDiags = {};
    if (!d.classicV2 || typeof d.classicV2 !== 'object') d.classicV2 = {};
    if (!d.classicShowV2 || typeof d.classicShowV2 !== 'object') d.classicShowV2 = {};
    if (!d.classicDiag2 || typeof d.classicDiag2 !== 'object') d.classicDiag2 = {};
    if (!d.subtextAnswers || typeof d.subtextAnswers !== 'object') d.subtextAnswers = {};
    if (!d.subtextDiags || typeof d.subtextDiags !== 'object') d.subtextDiags = {};
    if (!d.subtextV2 || typeof d.subtextV2 !== 'object') d.subtextV2 = {};
    if (!d.subtextShowV2 || typeof d.subtextShowV2 !== 'object') d.subtextShowV2 = {};
    if (!d.subtextDiag2 || typeof d.subtextDiag2 !== 'object') d.subtextDiag2 = {};
    if (typeof d.feynmanDiag2 === 'undefined') d.feynmanDiag2 = null;
    return d;
  }

  function updateSaveStatusUi(statusText, kind) {
    var doc = getDoc();
    if (!doc || typeof doc.getElementById !== 'function') return;
    var pills = typeof doc.querySelectorAll === 'function' ? doc.querySelectorAll('.cwb-save-pill') : [];
    var topPill = doc.getElementById('cwbTopSavePill');
    var list = topPill ? [topPill] : [];
    for (var p = 0; p < pills.length; p++) if (list.indexOf(pills[p]) < 0) list.push(pills[p]);
    var cls = kind === 'error' ? 'is-error' : (kind === 'pending' ? 'is-pending' : 'is-ok');
    for (var j = 0; j < list.length; j++) {
      list[j].textContent = (kind === 'ok') ? '已自动保存' : statusText;
      if (list[j].classList) { list[j].classList.remove('is-pending', 'is-error', 'is-ok'); list[j].classList.add(cls); }
    }
    var workText = doc.getElementById('cwbWorkSaveText');
    if (workText) workText.textContent = statusText;
  }

  function applySaveResultToUi(res, okText) {
    if (res && res.ok === false) {
      updateSaveStatusUi('保存失败', 'error');
      return;
    }
    var store = global.Store;
    if (res && res.pending && store && typeof store.onWriteSettled === 'function') {
      updateSaveStatusUi('保存中…', 'pending');
      var wSeq = res.seq;
      store.onWriteSettled(wSeq, function (st) {
        if (typeof store.writeSeq === 'function' && store.writeSeq() !== wSeq) return;
        if (!st || !st.ok || st.pending) updateSaveStatusUi('保存失败', 'error');
        else updateSaveStatusUi(okText, 'ok');
      });
      return;
    }
    updateSaveStatusUi(okText, 'ok');
  }

  function scheduleDraftSave() {
    var store = global.Store;
    if (!store || typeof store.save !== 'function') return;
    updateSaveStatusUi('保存中…', 'pending');
    if (typeof global.setTimeout !== 'function') {
      try { applySaveResultToUi(store.save(true, { draftOnly: true }), '已保存'); } catch (e) { updateSaveStatusUi('保存失败', 'error'); }
      return;
    }
    if (draftSaveTimer && typeof global.clearTimeout === 'function') global.clearTimeout(draftSaveTimer);
    draftSaveTimer = global.setTimeout(function () {
      draftSaveTimer = null;
      try {
        var now = new Date();
        var ts = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2) + ':' + ('0' + now.getSeconds()).slice(-2);
        applySaveResultToUi(store.save(true, { draftOnly: true }), '已自动保存 · ' + ts);
      } catch (e) { updateSaveStatusUi('保存失败', 'error'); }
    }, DRAFT_SAVE_DEBOUNCE_MS);
  }

  function flushDraftSave() {
    if (draftSaveTimer && typeof global.clearTimeout === 'function') {
      global.clearTimeout(draftSaveTimer);
      draftSaveTimer = null;
    }
    var store = global.Store;
    if (!store || typeof store.save !== 'function') return;
    try { applySaveResultToUi(store.save(true, { draftOnly: true }), '已保存'); } catch (e) { updateSaveStatusUi('保存失败', 'error'); }
  }

  function flushPendingDraftSave() {
    if (draftSaveTimer) {
      flushDraftSave();
    }
  }

  function getEssayGranularity(draft) {
    if (draft && (draft.granularity === 'skeleton' || draft.granularity === 'full')) {
      return draft.granularity;
    }
    return state.essayGranularity === 'skeleton' ? 'skeleton' : 'full';
  }

  function navigateToChineseMicroLessons(chapterId) {
    flushPendingDraftSave();
    if (essayTimerHandle && typeof global.clearInterval === 'function') {
      global.clearInterval(essayTimerHandle);
      essayTimerHandle = null;
    }
    state.essayDrawer = null;
    if (typeof chapterId === 'string' && chapterId) {
      global.__chineseTargetChapter = chapterId;
    }
    if (global.Subjects && typeof global.Subjects.select === 'function' && global.Subjects.select('chinese')) {
      if (global.Store && typeof global.Store.save === 'function') global.Store.save();
      if (global.App && typeof global.App.go === 'function') global.App.go('courses');
      return;
    }
    toast('暂未启用语文基础微课模块');
  }

  function buildCrossTrackLessonBtn(extraCls) {
    return h('button', {
      type: 'button',
      class: 'btn sm cwb-cross-track-btn' + (extraCls ? (' ' + extraCls) : ''),
      title: '前往课程库学习轨 1「逻辑与语用」基础微课',
      text: '逻辑与语用微课 →',
      onclick: navigateToChineseMicroLessons
    });
  }

  /* ---------------- 篇目状态推导（纯函数，零数据迁移） ---------------- */

  function getItemStatus(sectionKey, item) {
    if (sectionKey === 'logic_writing') sectionKey = 'writing';
    if (!item || !item.id) return { code: 'todo', label: '未开始', subText: '未开始' };
    var d = peekDraft(item.id);
    if (!d) return { code: 'todo', label: '未开始', subText: '未开始' };

    if (sectionKey === 'deep_reading') {
      var fScore = (d.diag1 && d.diag1.score) ? (d.diag1.score.earned + '/' + (d.diag1.score.total || 6)) : '';
      var f2Score = (d.feynmanDiag2 && d.feynmanDiag2.score) ? (d.feynmanDiag2.score.earned + '/' + (d.feynmanDiag2.score.total || 6)) : '';
      if (d.feynmanDiag2 || (d.diag1 && d.diag2)) {
        return { code: 'done', label: '已完成', subText: '已完成' + (f2Score ? ' · ' + f2Score : (fScore ? ' · ' + fScore : '')) };
      }
      if (d.showV2) {
        return { code: 'v2', label: '二稿中', subText: '二稿中' + (fScore ? ' · 一稿 ' + fScore : '') };
      }
      if (d.diag1) {
        return { code: 'wait_v2', label: '待二稿', subText: '待二稿' + (fScore ? ' · 一稿 ' + fScore : '') };
      }
      var fLen = String(d.feynman || d.v1 || '').trim().length;
      var cLen = String(d.confrontation || '').trim().length;
      if (fLen > 0 || cLen > 0) {
        return { code: 'draft', label: '草稿', subText: '草稿 ' + (fLen || cLen) + ' 字' };
      }
      return { code: 'todo', label: '未开始', subText: '未开始' };
    }

    if (sectionKey === 'writing') {
      // 思辨写作 / 高考作文
      var e1 = (d.diag1 && d.diag1.score) ? (d.diag1.score.earned + '/' + (d.diag1.score.total || 60)) : '';
      var e2 = (d.diag2 && d.diag2.score) ? (d.diag2.score.earned + '/' + (d.diag2.score.total || 60)) : '';
      if (d.diag2) return { code: 'done', label: '已完成', subText: '已完成' + (e2 ? ' · ' + e2 : '') };
      if (d.showV2) return { code: 'v2', label: '二稿中', subText: '二稿中' + (e1 ? ' · 一稿 ' + e1 : '') };
      if (d.diag1) return { code: 'wait_v2', label: '待二稿', subText: '待二稿' + (e1 ? ' · 一稿 ' + e1 : '') };
      var bodyLen = String(d.v1 || '').trim().length;
      var titleLen = String(d.title || d.essayTitle || '').trim().length;
      if (bodyLen > 0 || titleLen > 0) {
        return { code: 'draft', label: '草稿', subText: '草稿 ' + bodyLen + ' 字' };
      }
      return { code: 'todo', label: '未开始', subText: '未开始' };
    }

    if (sectionKey === 'classical_poetry') {
      var checks = item.comprehension_checks || [];
      var cTotal = checks.length;
      var cAnswered = 0;
      var cChecked = 0;
      for (var ci = 0; ci < cTotal; ci++) {
        var cid = checks[ci].id;
        var cHasText = (d.transAnswers && d.transAnswers[cid] && String(d.transAnswers[cid]).trim())
          || (d.classicV2 && d.classicV2[cid] && String(d.classicV2[cid]).trim());
        if (cHasText) cAnswered++;
        if ((d.checkAnswers && d.checkAnswers[cid]) || (d.classicDiags && d.classicDiags[cid]) || (d.classicDiag2 && d.classicDiag2[cid])) cChecked++;
      }
      if (cTotal > 0 && cChecked >= cTotal) {
        return { code: 'done', label: '已完成', subText: '已完成 · ' + cChecked + '/' + cTotal };
      }
      if (cAnswered > 0 || cChecked > 0) {
        return { code: 'draft', label: '进行中', subText: '已答 ' + Math.max(cAnswered, cChecked) + '/' + cTotal };
      }
      return { code: 'todo', label: '未开始', subText: '未开始' };
    }

    if (sectionKey === 'literature_subtext') {
      var qs = item.reading_questions || [];
      var sTotal = qs.length;
      var sAnswered = 0;
      var sDiagnosed = 0;
      for (var si = 0; si < sTotal; si++) {
        var qid = qs[si].id;
        var sHasText = (d.subtextAnswers && d.subtextAnswers[qid] && String(d.subtextAnswers[qid]).trim())
          || (d.subtextV2 && d.subtextV2[qid] && String(d.subtextV2[qid]).trim());
        if (sHasText) sAnswered++;
        if ((d.subtextDiags && d.subtextDiags[qid]) || (d.subtextDiag2 && d.subtextDiag2[qid])) sDiagnosed++;
      }
      if (sTotal > 0 && (sDiagnosed >= sTotal || sAnswered >= sTotal)) {
        return { code: 'done', label: '已完成', subText: '已完成 · ' + Math.max(sDiagnosed, sAnswered) + '/' + sTotal };
      }
      if (sAnswered > 0 || sDiagnosed > 0) {
        return { code: 'draft', label: '进行中', subText: '已答 ' + Math.max(sAnswered, sDiagnosed) + '/' + sTotal };
      }
      return { code: 'todo', label: '未开始', subText: '未开始' };
    }

    return { code: 'todo', label: '未开始', subText: '未开始' };
  }

  function getSectionItems(sectionKey) {
    if (sectionKey === 'logic_writing') sectionKey = 'writing';
    if (sectionKey === 'deep_reading') return getDeepReadingList();
    if (sectionKey === 'writing') return getEssayPrompts();
    if (sectionKey === 'classical_poetry') return getClassicList();
    if (sectionKey === 'literature_subtext') return getSubtextList();
    return [];
  }

  function getSectionProgress(sectionKey) {
    if (sectionKey === 'logic_writing') sectionKey = 'writing';
    var list = getSectionItems(sectionKey);
    var done = 0;
    for (var i = 0; i < list.length; i++) {
      if (getItemStatus(sectionKey, list[i]).code === 'done') done++;
    }
    return { done: done, total: list.length };
  }

  /* ---------------- 字数统计体系 ---------------- */

  function wordCountText(len, isWriting) {
    if (isWriting) {
      if (len < 800) return '当前 ' + len + ' / 800 字（未达标 · 差 ' + (800 - len) + ' 字）';
      if (len < 1000) return '当前 ' + len + ' / 800 字（已达标 · 符合高考规范）';
      return '当前 ' + len + ' 字（篇幅充沛）';
    }
    return len + ' 字';
  }

  function wordCountClass(len, isWriting) {
    if (isWriting) {
      if (len < 800) return 'cwb-word-count cwb-count-warn';
      if (len < 1000) return 'cwb-word-count cwb-count-ok';
      return 'cwb-word-count cwb-count-rich';
    }
    return 'cwb-word-count';
  }

  function v2WordCountText(len, isWriting) {
    if (isWriting) {
      if (len < 800) return '二稿 ' + len + ' / 800 字（未达标 · 差 ' + (800 - len) + ' 字）';
      if (len < 1000) return '二稿 ' + len + ' / 800 字（已达标 · 符合高考规范）';
      return '二稿 ' + len + ' 字（篇幅充沛）';
    }
    return len + ' 字';
  }

  function skeletonWordCountText(len, isV2) {
    var prefix = isV2 ? '二稿微练 ' : '骨架微练 ';
    if (len < 200) return prefix + len + ' / 200–450 字（建议补足 · 差 ' + (200 - len) + ' 字）';
    if (len <= 450) return prefix + len + ' 字（200–450 字推荐区间）';
    return prefix + len + ' 字（篇幅充实，可切全篇扩写）';
  }

  function skeletonWordCountClass(len) {
    if (len < 200) return 'cwb-word-count cwb-count-warn';
    if (len <= 450) return 'cwb-word-count cwb-count-ok';
    return 'cwb-word-count cwb-count-rich';
  }

  function feynmanCountText(len) {
    if (len < 140) return len + ' / 180 字 · 差 ' + (140 - len) + ' 字';
    if (len <= 220) return len + ' / 180 字 · 达标黄金区间';
    return len + ' 字 · 建议精炼';
  }

  function feynmanCountClass(len) {
    if (len < 140) return 'cwb-word-counter cwb-stat-under';
    if (len <= 220) return 'cwb-word-counter cwb-stat-target';
    return 'cwb-word-counter cwb-stat-rich';
  }

  /* ---------------- 极简 DOM 构造器 (纯 textContent，杜绝危险 innerHTML) ---------------- */

  function h(tag, attrs, children) {
    var doc = getDoc();
    var el = doc.createElement(tag);
    if (attrs) {
      for (var key in attrs) {
        if (!attrs.hasOwnProperty(key)) continue;
        var val = attrs[key];
        if (key === 'className' || key === 'class') {
          el.className = val;
        } else if (key === 'style' && typeof val === 'object') {
          for (var s in val) {
            if (val.hasOwnProperty(s)) setStyleProp(el, s, val[s]);
          }
        } else if (key.indexOf('on') === 0 && typeof val === 'function') {
          el.addEventListener(key.slice(2).toLowerCase(), val);
        } else if (key === 'value') {
          el.value = val;
          el.setAttribute('value', val);
        } else if (key === 'text') {
          el.textContent = val;
        } else if (key === 'disabled' || key === 'hidden' || key === 'checked' || key === 'readonly' || key === 'readOnly') {
          var boolProp = (key === 'readonly' || key === 'readOnly') ? 'readOnly' : key;
          var boolAttr = key.toLowerCase();
          if (val) {
            el.setAttribute(boolAttr, '');
            el[boolProp] = true;
          } else {
            if (el.hasAttribute && el.hasAttribute(boolAttr)) el.removeAttribute(boolAttr);
            el[boolProp] = false;
          }
        } else if (val == null || val === false) {
          if (el.hasAttribute && el.hasAttribute(key)) el.removeAttribute(key);
        } else if (val === true) {
          el.setAttribute(key, '');
        } else {
          el.setAttribute(key, val);
        }
      }
    }
    if (children) {
      if (!Array.isArray(children)) children = [children];
      for (var i = 0; i < children.length; i++) {
        var child = children[i];
        if (child == null) continue;
        if (typeof child === 'string' || typeof child === 'number') {
          el.appendChild(doc.createTextNode(child));
        } else if (child.nodeType) {
          el.appendChild(child);
        }
      }
    }
    return el;
  }

  /* ---------------- 术语小窗：点击后就近展开 ---------------- */

  function getReadingNoteHost(doc) {
    if (!doc || typeof doc.querySelector !== 'function') return null;
    return doc.querySelector('.cwb-read-scroll') || doc.querySelector('.cwb-panel-left');
  }

  function clearReadingNoteDom() {
    var doc = getDoc();
    if (!doc || typeof doc.querySelector !== 'function') return;
    var panel = doc.querySelector('.cwb-panel-left');
    if (!panel || typeof panel.querySelector !== 'function') return;
    var old = panel.querySelector('.cwb-jargon-popover, .cwb-kw-popover, .cwb-subtext-card');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    if (typeof panel.querySelectorAll === 'function') {
      var actives = panel.querySelectorAll('.cwb-jargon-inline.active, .cwb-kw-chip.active, .cwb-subtext-quote.active');
      for (var i = 0; i < actives.length; i++) {
        if (actives[i].classList) actives[i].classList.remove('active');
      }
    }
  }

  function closeReadingNote(stateKey) {
    clearReadingNoteDom();
    if (stateKey) state[stateKey] = null;
  }

  function positionReadingNote() {
    var doc = getDoc();
    if (!doc || typeof doc.querySelector !== 'function') return;
    var host = getReadingNoteHost(doc);
    if (!host || typeof host.getBoundingClientRect !== 'function' || typeof host.querySelector !== 'function') return;
    var note = host.querySelector('.cwb-jargon-popover, .cwb-kw-popover, .cwb-subtext-card');
    if (!note) return;
    var chip = host.querySelector('.cwb-jargon-inline.active, .cwb-kw-chip.active, .cwb-subtext-quote.active');
    if (!chip || typeof chip.getBoundingClientRect !== 'function') return;
    var pr = host.getBoundingClientRect();
    var cr = chip.getBoundingClientRect();
    var noteW = note.offsetWidth || 360;
    var noteH = note.offsetHeight || 220;
    var left = cr.left - pr.left + (host.scrollLeft || 0);
    var chipTop = cr.top - pr.top + (host.scrollTop || 0);
    var chipBottom = chipTop + cr.height;
    var visibleTop = host.scrollTop || 0;
    var visibleBottom = visibleTop + (host.clientHeight || 600);
    var belowTop = chipBottom + 8;
    var aboveTop = chipTop - noteH - 8;
    var top;
    if (belowTop + noteH <= visibleBottom) {
      top = belowTop;
    } else if (aboveTop >= visibleTop) {
      top = aboveTop;
    } else {
      top = belowTop;
      var need = top + noteH - visibleBottom;
      if (need > 0 && host.scrollHeight) {
        host.scrollTop = Math.min(host.scrollHeight, visibleTop + need + 12);
      }
    }
    var maxLeft = Math.max(12, (host.clientWidth || 500) - noteW - 16);
    if (left > maxLeft) left = maxLeft;
    if (left < 12) left = 12;
    note.style.top = top + 'px';
    note.style.left = left + 'px';
  }

  function scheduleReadingNote() {
    if (typeof global.setTimeout === 'function') {
      global.setTimeout(positionReadingNote, 0);
    }
  }

  function toggleReadingNote(stateKey, id, anchor, build) {
    if (state[stateKey] === id) {
      closeReadingNote(stateKey);
      return;
    }
    closeReadingNote(stateKey);
    state[stateKey] = id;
    if (anchor && anchor.classList) anchor.classList.add('active');
    var doc = getDoc();
    var host = getReadingNoteHost(doc);
    if (!host) return;
    host.appendChild(build());
    positionReadingNote();
  }

  function buildJargonNote(jg) {
    var doc = getDoc();
    return h('div', { class: 'cwb-jargon-popover' }, [
      h('div', { class: 'cwb-jargon-popover-header' }, [
        h('span', { class: 'cwb-jargon-term-title', text: '关键术语通俗解读：' + jg.term }),
        h('span', { class: 'badge cwb-note-kind-pill', text: '术语卡' }),
        h('button', {
          type: 'button',
          class: 'icon-btn cwb-btn-close-sm',
          text: '关闭',
          onclick: function () { closeReadingNote('activeJargonId'); }
        })
      ]),
      h('div', { class: 'cwb-jargon-plain' }, [
        h('strong', { text: '大白话本质讲解：' }),
        doc.createTextNode(jg.plain_explanation)
      ]),
      h('div', { class: 'cwb-jargon-academic' }, [
        h('strong', { text: '严谨学术定义：' }),
        doc.createTextNode(jg.academic_definition)
      ])
    ]);
  }

  function buildKeywordNote(card) {
    var doc = getDoc();
    return h('div', { class: 'cwb-kw-popover' }, [
      h('div', { class: 'cwb-kw-popover-header' }, [
        h('span', { class: 'cwb-kw-word-title', text: '重点词卡：' + card.word }),
        h('span', { class: 'badge cwb-badge-purple', text: card.word_type === 'real' ? '高考核心实词' : '核心虚词' }),
        h('span', { class: 'badge cwb-badge', text: card.gaokao_frequency === 'high' ? '高频考点' : '常考义项' }),
        h('button', {
          type: 'button',
          class: 'icon-btn cwb-btn-close-sm',
          text: '关闭',
          onclick: function () { closeReadingNote('activeKeywordCardId'); }
        })
      ]),
      h('div', { class: 'cwb-kw-meaning' }, [
        h('strong', { text: '本句语境释义：' }),
        doc.createTextNode(card.in_sentence_meaning)
      ]),
      h('div', { class: 'cwb-kw-examples' }, [
        h('strong', { text: '高考标准常考义项与课内例句对照：' }),
        h('ul', {}, (card.standard_gaokao_meanings || []).map(function (sm) {
          return h('li', { text: sm.meaning + ' —— ' + sm.example });
        }))
      ])
    ]);
  }

  function buildSubtextNote(sub) {
    var doc = getDoc();
    return h('div', { class: 'cwb-subtext-card' }, [
      h('div', { class: 'cwb-subtext-card-header' }, [
        h('span', { class: 'cwb-subtext-card-title', text: '弦外之音深度破译：' + sub.quote }),
        h('button', {
          type: 'button',
          class: 'icon-btn cwb-btn-close-sm',
          text: '关闭',
          onclick: function () { closeReadingNote('activeSubtextId'); }
        })
      ]),
      h('div', { class: 'cwb-subtext-surface' }, [
        h('strong', { text: '表面动作 / 客观白描：' }),
        doc.createTextNode(sub.surface_action)
      ]),
      h('div', { class: 'cwb-subtext-unspoken' }, [
        h('strong', { text: '弦外之音 / 未言之意：' }),
        doc.createTextNode(sub.unspoken_subtext)
      ]),
      h('div', { class: 'cwb-subtext-device' }, [
        h('strong', { text: '叙事技巧 / 留白美学：' }),
        doc.createTextNode(sub.narrative_device)
      ])
    ]);
  }

  /* ---------------- 选区引用到作答 & 定位原文 ---------------- */

  function findActiveTextarea() {
    var doc = getDoc();
    if (!doc) return null;
    var candidates = [state.activeEditorId, 'cwbInputV2', 'cwbConfrontationInput', 'cwbInputV1'];
    for (var i = 0; i < candidates.length; i++) {
      if (!candidates[i]) continue;
      var el = typeof doc.getElementById === 'function' ? doc.getElementById(candidates[i]) : null;
      if (el && !el.readOnly && !el.disabled) {
        // Check if inside a hidden panel
        var cur = el;
        var isHidden = false;
        while (cur) {
          if (cur.hidden) { isHidden = true; break; }
          cur = cur.parentNode;
        }
        if (!isHidden) return el;
      }
    }
    if (typeof doc.querySelectorAll === 'function') {
      var areas = doc.querySelectorAll('textarea.cwb-textarea');
      for (var j = 0; j < areas.length; j++) {
        var ta = areas[j];
        if (ta.readOnly || ta.disabled) continue;
        var p = ta;
        var hid = false;
        while (p) { if (p.hidden) { hid = true; break; } p = p.parentNode; }
        if (!hid) return ta;
      }
    }
    return null;
  }

  function insertQuoteIntoEditor(quoteObj) {
    if (!quoteObj || !quoteObj.text) return false;
    var ta = findActiveTextarea();
    if (!ta) {
      toast('请先切换到可编辑的作答步骤再引用原文');
      return false;
    }
    var snippet = (quoteObj.pId ? ('P' + quoteObj.pId) : '') + '「' + quoteObj.text + '」';
    var curVal = ta.value || '';
    var start = (typeof ta.selectionStart === 'number') ? ta.selectionStart : curVal.length;
    var end = (typeof ta.selectionEnd === 'number') ? ta.selectionEnd : curVal.length;
    var nextVal = curVal.slice(0, start) + snippet + curVal.slice(end);
    ta.value = nextVal;
    if (typeof ta.focus === 'function') ta.focus();
    if (typeof ta.setSelectionRange === 'function') {
      var pos = start + snippet.length;
      ta.setSelectionRange(pos, pos);
    }
    // Manually dispatch input event in browser
    if (typeof global.Event === 'function' && typeof ta.dispatchEvent === 'function') {
      try { ta.dispatchEvent(new global.Event('input', { bubbles: true })); } catch (e) {}
    }
    state.selectionQuote = null;
    hideSelectionFloatDom();
    toast('已插入引文：' + snippet.slice(0, 24) + (snippet.length > 24 ? '…' : ''));
    return true;
  }

  function hideSelectionFloatDom() {
    var doc = getDoc();
    if (!doc || typeof doc.getElementById !== 'function') return;
    var fl = doc.getElementById('cwbSelFloat');
    if (fl) fl.hidden = true;
  }

  function updateReadingSelectionQuote() {
    if (typeof global.getSelection !== 'function') return;
    var sel = global.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) {
      state.selectionQuote = null;
      hideSelectionFloatDom();
      return;
    }
    var txt = String(sel.toString() || '').replace(/\s+/g, ' ').trim();
    if (txt.length < 4 || txt.length > 180) {
      state.selectionQuote = null;
      hideSelectionFloatDom();
      return;
    }
    var doc = getDoc();
    var host = getReadingNoteHost(doc);
    if (!host || typeof host.getBoundingClientRect !== 'function') return;
    var range = sel.getRangeAt(0);
    var anc = range.commonAncestorContainer;
    if (anc && anc.nodeType === 3) anc = anc.parentNode;
    if (!anc || typeof anc.closest !== 'function') return;
    var para = anc.closest('.cwb-paragraph, .cwb-sentence-pair');
    if (!para || !host.contains(para)) {
      state.selectionQuote = null;
      hideSelectionFloatDom();
      return;
    }
    var pId = para.getAttribute('data-paragraph-id') || para.getAttribute('data-sentence-id') || '';
    var rRect = range.getBoundingClientRect();
    var pRect = host.getBoundingClientRect();
    var scrollTop = host.scrollTop || 0;
    var top = (rRect.top - pRect.top) + scrollTop - 42;
    if (top < scrollTop + 6) top = (rRect.bottom - pRect.top) + scrollTop + 8;
    var left = (rRect.left - pRect.left) + (rRect.width / 2) - 80;
    var maxLeft = Math.max(12, (host.clientWidth || 480) - 180);
    if (left < 12) left = 12;
    if (left > maxLeft) left = maxLeft;

    state.selectionQuote = { text: txt, pId: pId };
    var fl = doc.getElementById('cwbSelFloat');
    if (fl) {
      fl.style.top = top + 'px';
      fl.style.left = left + 'px';
      fl.hidden = false;
    }
  }

  function flashAndScrollNode(node) {
    if (!node) return;
    if (typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (node.classList) {
      node.classList.add('cwb-locate-flash');
      if (typeof global.setTimeout === 'function') {
        global.setTimeout(function () {
          if (node.classList) node.classList.remove('cwb-locate-flash');
        }, 1600);
      }
    }
  }

  function locateSentenceInReading(sentenceId) {
    var doc = getDoc();
    if (!doc || typeof doc.querySelector !== 'function') return;
    var panel = doc.querySelector('.cwb-panel-left');
    if (!panel) return;
    var target = panel.querySelector('[data-sentence-id="' + String(sentenceId) + '"]');
    if (target) flashAndScrollNode(target);
  }

  function locateTextInReading(snippet) {
    if (!snippet) return;
    var doc = getDoc();
    if (!doc || typeof doc.querySelector !== 'function' || typeof doc.querySelectorAll !== 'function') return;
    var panel = doc.querySelector('.cwb-panel-left');
    if (!panel) return;
    var key = String(snippet).replace(/[“”"'《》]/g, '').trim().slice(0, 14);
    if (!key) return;
    var targets = panel.querySelectorAll('.cwb-paragraph, .cwb-sentence-pair');
    for (var i = 0; i < targets.length; i++) {
      var node = targets[i];
      if ((node.textContent || '').indexOf(key) >= 0) {
        flashAndScrollNode(node);
        return;
      }
    }
    toast('原文段落中未定位到精确匹配片段');
  }

  /* ---------------- 顶栏动态联动与全局快捷键 ---------------- */

  function getDynamicSubTitle() {
    if (state.microMode) {
      return '微练 · 对应本课' + (state.microSourceLessonId ? ('（' + state.microSourceLessonId + '）') : '');
    }
    if (state.currentSection === 'deep_reading') {
      var d = getDeepReadingItem(state.currentDeepId);
      return '信息类阅读 · ' + ((d && d.domain_code) || '跨学科深度阅读');
    }
    if (state.currentSection === 'writing' || state.currentSection === 'logic_writing') {
      var ep = getEssayPromptItem(state.currentEssayPromptId);
      var ed = ep ? peekDraft(ep.id) : null;
      return getEssayGranularity(ed) === 'skeleton' ? '思辨写作 · 骨架微练' : '思辨写作 · 高考作文答题卡';
    }
    if (state.currentSection === 'classical_poetry') {
      var c = getClassicItem(state.currentClassicId);
      return '文言与古诗 · ' + ((c && c.code) || '沉浸伴读');
    }
    if (state.currentSection === 'literature_subtext') {
      var s = getSubtextItem(state.currentSubtextId);
      return '文学细读 · ' + ((s && s.code) || '潜台词破译');
    }
    return '语文训练';
  }

  function updateTopbarTitles() {
    var doc = getDoc();
    if (!doc || typeof doc.getElementById !== 'function') return;
    var pt = doc.getElementById('pageTitle');
    if (pt) pt.textContent = '语文训练';
    var ps = doc.getElementById('pageSub');
    if (ps) ps.textContent = getDynamicSubTitle();
  }

  function switchSection(secKey) {
    if (secKey === 'logic_writing') secKey = 'writing';
    state.isComposing = false;
    var wasMicro = !!state.microMode;
    state.microMode = false;
    state.microSourceLessonId = '';
    state.microModelOpen = false;
    if (state.currentSection !== secKey || wasMicro) {
      flushPendingDraftSave();
      state.currentSection = secKey;
      state.dirOpen = false;
      state.metaPopoverOpen = false;
      state.vocabDrawerOpen = false;
      state.essayDrawer = null;
      state.selectionQuote = null;
      updateTopbarTitles();
      rerender({ resetScroll: true });
    }
  }

  function stepCurrentSectionItem(delta) {
    var sec = state.currentSection;
    if (sec === 'logic_writing') sec = 'writing';
    var list, curId, setFn;
    if (sec === 'deep_reading') {
      list = getDeepReadingList();
      curId = state.currentDeepId;
      setFn = function (it) { state.currentDeepId = it.id; };
    } else if (sec === 'writing') {
      list = getEssayPrompts();
      curId = state.currentEssayPromptId;
      setFn = function (it) { state.currentEssayPromptId = it.id; };
    } else if (sec === 'classical_poetry') {
      list = getClassicList();
      curId = state.currentClassicId;
      setFn = function (it) { state.currentClassicId = it.id; };
    } else {
      list = getSubtextList();
      curId = state.currentSubtextId;
      setFn = function (it) { state.currentSubtextId = it.id; };
    }
    if (!list || list.length <= 1) return;
    var idx = 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === curId) { idx = i; break; }
    }
    var nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= list.length) return;
    flushPendingDraftSave();
    setFn(list[nextIdx]);
    resetItemSwitchTransientState();
    updateTopbarTitles();
    rerender({ resetScroll: true });
  }

  function resetItemSwitchTransientState() {
    state.isComposing = false;
    state.activeJargonId = null;
    state.activeKeywordCardId = null;
    state.activeSubtextId = null;
    state.deepModelOpen = false;
    state.dirOpen = false;
    state.metaPopoverOpen = false;
    state.vocabDrawerOpen = false;
    state.essayDrawer = null;
    state.selectionQuote = null;
  }

  function handleCtrlEnterAction() {
    var doc = getDoc();
    if (!doc || typeof doc.getElementById !== 'function') return;
    // Check which active step button can proceed
    var curSec = state.currentSection;
    if (curSec === 'deep_reading' && state.deepRightTab === 'feynman') {
      var dItem = getDeepReadingItem(state.currentDeepId);
      var draft = getItemDraft(dItem.id);
      if (state.deepFeynmanView === 'diag' && !draft.showV2 && draft.diag1) {
        draft.showV2 = true;
        if (!draft.v2) draft.v2 = draft.feynman || draft.v1;
        state.deepFeynmanView = 'edit';
        scheduleDraftSave();
        rerender();
        return;
      }
    }
    if (curSec === 'writing' || curSec === 'logic_writing') {
      var ep = getEssayPromptItem(state.currentEssayPromptId);
      var edraft = getItemDraft(ep.id);
      if (state.essayRightView === 'diag' && !edraft.showV2 && edraft.diag1) {
        if (edraft.v1Title == null) {
          edraft.v1Title = (edraft.title != null && edraft.title !== '') ? edraft.title : (edraft.essayTitle || '');
        }
        edraft.showV2 = true;
        if (!edraft.v2) edraft.v2 = edraft.v1;
        state.essayRightView = 'edit';
        scheduleDraftSave();
        rerender();
        return;
      }
    }
    var submitIds = ['cwbSubmitBtnV2', 'cwbSubmitBtn', 'cwbSubmitConfrontationBtn'];
    for (var i = 0; i < submitIds.length; i++) {
      var btn = doc.getElementById(submitIds[i]);
      if (!btn || btn.disabled) continue;
      var cur = btn;
      var hid = false;
      while (cur) { if (cur.hidden) { hid = true; break; } cur = cur.parentNode; }
      if (!hid && typeof btn.click === 'function') {
        btn.click();
        return;
      }
    }
  }

  function ensureDocumentOverlayHandlers() {
    if (docOverlayBound) return;
    var doc = getDoc();
    if (!doc || typeof doc.addEventListener !== 'function') return;
    docOverlayBound = true;

    doc.addEventListener('keydown', function (e) {
      if (!e || e.defaultPrevented || !isWorkbenchPageActive()) return;
      var key = e.key;
      var ctrl = !!(e.ctrlKey || e.metaKey);
      var alt = !!e.altKey;
      var inInput = isEditableTarget(e.target);

      // Escape: close overlays sequentially
      if (key === 'Escape') {
        var changed = false;
        var wasDir = state.dirOpen;
        var wasCmd = state.cmdPaletteOpen;
        if (state.cmdPaletteOpen) { state.cmdPaletteOpen = false; changed = true; }
        if (state.shortcutHelpOpen) { state.shortcutHelpOpen = false; changed = true; }
        if (state.essayDrawer) { state.essayDrawer = null; changed = true; }
        if (state.dirOpen) { state.dirOpen = false; changed = true; }
        if (state.metaPopoverOpen) { state.metaPopoverOpen = false; changed = true; }
        if (state.vocabDrawerOpen) { state.vocabDrawerOpen = false; changed = true; }
        if (state.activeJargonId) { closeReadingNote('activeJargonId'); }
        if (state.activeKeywordCardId) { closeReadingNote('activeKeywordCardId'); }
        if (state.activeSubtextId) { closeReadingNote('activeSubtextId'); }
        if (state.selectionQuote) { state.selectionQuote = null; hideSelectionFloatDom(); }
        if (changed) {
          rerender();
          if (wasCmd && typeof doc.getElementById === 'function') {
            var qbtn = doc.getElementById('cwbQuickSearchBtn');
            if (qbtn && typeof qbtn.focus === 'function') qbtn.focus();
          } else if (wasDir && typeof doc.getElementById === 'function') {
            var trg = doc.getElementById('cwbDirTrigger');
            if (trg && typeof trg.focus === 'function') trg.focus();
          }
        }
        return;
      }

      // Ctrl+K: Command Palette
      if (ctrl && (key === 'k' || key === 'K')) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        state.cmdPaletteOpen = !state.cmdPaletteOpen;
        state.cmdPaletteQuery = '';
        state.cmdPaletteActiveIdx = 0;
        state.shortcutHelpOpen = false;
        rerender();
        if (state.cmdPaletteOpen && typeof global.setTimeout === 'function') {
          global.setTimeout(function () {
            var inp = doc.getElementById('cwbCmdInput');
            if (inp && typeof inp.focus === 'function') inp.focus();
          }, 0);
        }
        return;
      }

      // Ctrl+\: Focus Mode
      if (ctrl && key === '\\') {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        state.focusMode = !state.focusMode;
        rerender();
        return;
      }

      // Ctrl+Enter: Submit diagnosis / advance
      if (ctrl && key === 'Enter') {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        handleCtrlEnterAction();
        return;
      }

      // Alt+1..4: Switch Sections
      if (alt && (key === '1' || key === '2' || key === '3' || key === '4')) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        var secMap = { '1': 'deep_reading', '2': 'writing', '3': 'classical_poetry', '4': 'literature_subtext' };
        switchSection(secMap[key]);
        return;
      }

      // Alt+ArrowLeft / ArrowRight: Step between unlocked workflow steps
      if (alt && (key === 'ArrowLeft' || key === 'ArrowRight')) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        stepActiveWorkflow(key === 'ArrowRight' ? 1 : -1);
        return;
      }

      // Command palette keyboard nav when open
      if (state.cmdPaletteOpen) return;

      // Single-key shortcuts ONLY when not typing in input/textarea
      if (inInput) return;

      if (key === '?') {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        state.shortcutHelpOpen = !state.shortcutHelpOpen;
        rerender();
      } else if (key === '[') {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        stepCurrentSectionItem(-1);
      } else if (key === ']') {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        stepCurrentSectionItem(1);
      } else if (key === 'g' || key === 'G') {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        toggleCurrentGuide();
      } else if ((key === 'q' || key === 'Q') && state.selectionQuote) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        insertQuoteIntoEditor(state.selectionQuote);
      }
    });

    doc.addEventListener('click', function (e) {
      if (!state.dirOpen && !state.metaPopoverOpen && !state.vocabDrawerOpen && !state.essayDrawer) return;
      if (!isWorkbenchPageActive()) {
        state.dirOpen = false;
        state.metaPopoverOpen = false;
        state.vocabDrawerOpen = false;
        state.essayDrawer = null;
        return;
      }
      var tgt = e && e.target;
      if (!tgt || typeof tgt.closest !== 'function') return;
      var changed = false;
      if (state.dirOpen && !tgt.closest('#cwbDirPanel, #cwbDirTrigger')) {
        state.dirOpen = false;
        changed = true;
      }
      if (state.metaPopoverOpen && !tgt.closest('.cwb-meta-popover, .cwb-meta-popover-btn')) {
        state.metaPopoverOpen = false;
        changed = true;
      }
      if (state.vocabDrawerOpen && !tgt.closest('.cwb-vocab-drawer, #cwbVocabDrawerBtn')) {
        state.vocabDrawerOpen = false;
        changed = true;
      }
      if (state.essayDrawer && !tgt.closest('.cwb-essay-drawer-card, .cwb-essay-drawer-btn')) {
        state.essayDrawer = null;
        changed = true;
      }
      if (changed) rerender();
    });

    if (typeof global.addEventListener === 'function') {
      global.addEventListener('resize', function () {
        if (!isWorkbenchPageActive()) return;
        var shell = typeof doc.querySelector === 'function' ? doc.querySelector('.cwb-shell') : null;
        if (shell) applyEffectiveWorkWidth(shell);
      });
    }
  }

  function getActiveItemIdForGuide() {
    if (state.currentSection === 'deep_reading') return state.currentDeepId;
    if (state.currentSection === 'writing' || state.currentSection === 'logic_writing') {
      return state.currentEssayPromptId;
    }
    if (state.currentSection === 'classical_poetry') return state.currentClassicId;
    return state.currentSubtextId;
  }

  function toggleGuideInPlace(guideKey, rootEl) {
    var collapsed = !state.guideCollapsed[guideKey];
    state.guideCollapsed[guideKey] = collapsed;
    var doc = getDoc();
    var scope = rootEl || doc;
    var bodyId = 'cwbGuide-' + String(guideKey).replace(/[^a-zA-Z0-9_-]/g, '');
    var bodyEl = (doc && typeof doc.getElementById === 'function') ? doc.getElementById(bodyId) : null;
    if (!bodyEl) {
      rerender();
      return;
    }
    bodyEl.hidden = collapsed;
    var card = bodyEl.parentNode;
    if (card && typeof card.querySelector === 'function') {
      var lbl = card.querySelector('.keypoint-label');
      if (lbl && lbl.textContent) {
        lbl.textContent = (collapsed ? '▸ ' : '▾ ') + lbl.textContent.replace(/^[▸▾]\s*/, '');
      }
      var btn = card.querySelector('.cwb-callout-toggle');
      if (btn) {
        btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        var spanTxt = btn.querySelector('span');
        if (spanTxt) spanTxt.textContent = collapsed ? '展开' : '收起';
      }
    }
  }

  function toggleCurrentGuide() {
    toggleGuideInPlace(getActiveItemIdForGuide());
  }

  function stepActiveWorkflow(delta) {
    if (state.currentSection === 'deep_reading' && state.deepRightTab === 'feynman') {
      var dItem = getDeepReadingItem(state.currentDeepId);
      var d = getItemDraft(dItem.id);
      var unlocked = ['s1'];
      if (d.diag1) unlocked.push('s2');
      if (d.showV2) unlocked.push('s3');
      if (d.showV2 || d.feynmanDiag2) unlocked.push('s4');
      var curStep = d.showV2
        ? (state.deepFeynmanView === 'compare' ? 's4' : (state.deepFeynmanView === 'diag' ? 's2' : 's3'))
        : (state.deepFeynmanView === 'diag' ? 's2' : 's1');
      var idx = unlocked.indexOf(curStep);
      var nxt = unlocked[idx + delta];
      if (!nxt) return;
      if (nxt === 's1') { state.deepFeynmanView = d.showV2 ? 's1_peek' : 'edit'; }
      else if (nxt === 's2') { state.deepFeynmanView = 'diag'; state.deepFeynmanDiagVer = d.feynmanDiag2 ? 'v2' : 'v1'; }
      else if (nxt === 's3') { state.deepFeynmanView = 'edit'; }
      else if (nxt === 's4') { state.deepFeynmanView = 'compare'; }
      rerender();
    } else if (state.currentSection === 'writing' || state.currentSection === 'logic_writing') {
      var ep = getEssayPromptItem(state.currentEssayPromptId);
      var ed = getItemDraft(ep.id);
      var eUnlocked = ['s1'];
      if (ed.diag1) eUnlocked.push('s2');
      if (ed.showV2) eUnlocked.push('s3');
      if (ed.showV2 || ed.diag2) eUnlocked.push('s4');
      var eCur = ed.showV2
        ? (state.essayRightView === 'compare' ? 's4' : (state.essayRightView === 'diag' ? 's2' : 's3'))
        : (state.essayRightView === 'diag' ? 's2' : 's1');
      var ei = eUnlocked.indexOf(eCur);
      var enxt = eUnlocked[ei + delta];
      if (!enxt) return;
      if (enxt === 's1') state.essayRightView = ed.showV2 ? 's1_peek' : 'edit';
      else if (enxt === 's2') { state.essayRightView = 'diag'; state.essayDiagVer = ed.diag2 ? 'v2' : 'v1'; }
      else if (enxt === 's3') state.essayRightView = 'edit';
      else if (enxt === 's4') state.essayRightView = 'compare';
      rerender();
    }
  }

  /* ---------------- 四大板块顶栏分段导航 (.cwb-section-bar) ---------------- */

  var lastSectionProgSnapshot = null;

  function computeAllSectionProgress(forceFresh) {
    if (!forceFresh && lastSectionProgSnapshot) return lastSectionProgSnapshot;
    var map = {
      deep_reading: getSectionProgress('deep_reading'),
      writing: getSectionProgress('writing'),
      classical_poetry: getSectionProgress('classical_poetry'),
      literature_subtext: getSectionProgress('literature_subtext')
    };
    lastSectionProgSnapshot = map;
    if (typeof global.setTimeout === 'function') {
      global.setTimeout(function () { lastSectionProgSnapshot = null; }, 0);
    } else {
      lastSectionProgSnapshot = null;
    }
    return map;
  }

  function openCmdPalette() {
    state.cmdPaletteOpen = true;
    state.cmdPaletteQuery = '';
    state.cmdPaletteActiveIdx = 0;
    rerender();
    var doc = getDoc();
    if (typeof global.setTimeout === 'function' && doc) {
      global.setTimeout(function () {
        var inp = doc.getElementById('cwbCmdInput');
        if (inp && typeof inp.focus === 'function') inp.focus();
      }, 0);
    }
  }

  function renderSectionBar(includeTools, forTopbarSlot) {
    var wrap = h('div', { class: 'cwb-topbar-wrap' });
    var bar = h('div', { class: 'library-toolbar cwb-section-bar' });
    var sections = [
      { key: 'deep_reading', label: '信息类阅读' },
      { key: 'writing', label: '思辨写作' },
      { key: 'classical_poetry', label: '文言与古诗' },
      { key: 'literature_subtext', label: '文学细读' }
    ];
    var progMap = computeAllSectionProgress(!!forTopbarSlot || !includeTools);

    for (var i = 0; i < sections.length; i++) {
      (function (sec) {
        var prog = progMap[sec.key] || getSectionProgress(sec.key);
        var pct = prog.total > 0 ? Math.round((prog.done / prog.total) * 100) : 0;
        var isActive = state.currentSection === sec.key;
        var btn = h('button', {
          type: 'button',
          class: 'btn cwb-section-btn cwb-tab-btn' + (isActive ? ' active' : ''),
          'data-section': sec.key,
          'aria-pressed': isActive ? 'true' : 'false',
          onclick: function () { switchSection(sec.key); }
        }, [
          h('span', { class: 'cwb-section-main' }, [
            h('span', { class: 'cwb-section-label', text: sec.label }),
            h('span', { class: 'badge cwb-section-count', text: prog.done + '/' + prog.total })
          ]),
          h('span', { class: 'cwb-section-prog-track' }, [
            h('span', { class: 'cwb-section-prog-fill', style: { width: pct + '%' } })
          ])
        ]);
        bar.appendChild(btn);
      })(sections[i]);
    }
    wrap.appendChild(bar);

    if (includeTools) {
      var st0 = (global.Store && typeof Store.saveStatus === 'function') ? Store.saveStatus() : { ok: true, pending: false };
      var pillCls = !st0.ok ? 'is-error' : ((st0.pending || draftSaveTimer) ? 'is-pending' : 'is-ok');
      var pillTxt = !st0.ok ? '保存失败' : ((st0.pending || draftSaveTimer) ? '保存中…' : '已保存');
      var qAttrs = { type: 'button', class: 'btn sm cwb-quick-search-btn', title: '快速跳转篇目、术语或题目（Ctrl K）', onclick: openCmdPalette };
      var pAttrs = { class: 'cwb-save-pill ' + pillCls, text: pillTxt };
      if (!forTopbarSlot) { qAttrs.id = 'cwbQuickSearchBtn'; pAttrs.id = 'cwbTopSavePill'; }
      wrap.appendChild(h('div', { class: 'cwb-topbar-tools' }, [
        h('button', qAttrs, [h('span', { class: 'cwb-quick-search-icon', text: '⌕' }), h('span', { class: 'cwb-quick-search-text', text: '跳转' }), h('kbd', { class: 'cwb-kbd', text: 'Ctrl K' })]),
        h('span', pAttrs),
        h('button', { type: 'button', class: 'btn sm cwb-help-top-btn', 'aria-label': '键盘快捷键速查', title: '键盘快捷键速查（?）', text: '?', onclick: function () { state.shortcutHelpOpen = !state.shortcutHelpOpen; rerender(); } })
      ]));
    }

    return wrap;
  }

  /* ---------------- 通用辅助：有序内联匹配、页签、折叠导读、评估切片构造 ---------------- */

  function renderInlineAnnotatedText(containerEl, fullText, entries, getTermFn, renderChipFn) {
    var doc = getDoc();
    var textStr = String(fullText || '');
    var remaining = [];
    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      var term = getTermFn(entry);
      if (!term) continue;
      if (textStr.indexOf(term) >= 0) {
        remaining.push({ entry: entry, term: term, order: i, used: false });
      }
    }

    var cursor = 0;
    while (cursor < textStr.length) {
      var bestItem = null;
      var bestIdx = -1;
      for (var k = 0; k < remaining.length; k++) {
        var cand = remaining[k];
        if (cand.used) continue;
        var idx = textStr.indexOf(cand.term, cursor);
        if (idx < 0) continue;
        if (bestIdx < 0 ||
            idx < bestIdx ||
            (idx === bestIdx && cand.term.length > bestItem.term.length) ||
            (idx === bestIdx && cand.term.length === bestItem.term.length && cand.order < bestItem.order)) {
          bestIdx = idx;
          bestItem = cand;
        }
      }
      if (!bestItem) break;
      bestItem.used = true;
      if (bestIdx > cursor) {
        containerEl.appendChild(doc.createTextNode(textStr.substring(cursor, bestIdx)));
      }
      containerEl.appendChild(renderChipFn(bestItem.entry));
      cursor = bestIdx + bestItem.term.length;
    }
    if (cursor < textStr.length) {
      containerEl.appendChild(doc.createTextNode(textStr.substring(cursor)));
    }
  }

  function createHandwritingImeNode(opts) {
    var imeApi = global.HandwritingIME;
    if (!imeApi || typeof imeApi.create !== 'function') return null;
    if (typeof imeApi.getActive === 'function') {
      try { imeApi.getActive(); } catch (e) {}
    }
    var inst = imeApi.create(opts);
    return inst ? inst.el : null;
  }

  function buildTabSet(opts) {
    var wrap = h('div', { class: 'cwb-tabs-root ' + (opts.rootClass || '') });
    var tabButtons = [];
    var tabs = opts.tabs || [];
    var activeKey = opts.activeKey || (tabs[0] && tabs[0].key);
    var hasActive = false;
    for (var chk = 0; chk < tabs.length; chk++) {
      if (tabs[chk].key === activeKey) { hasActive = true; break; }
    }
    if (!hasActive && tabs[0]) activeKey = tabs[0].key;

    var tablist = h('div', {
      class: 'cwb-tablist ' + (opts.tablistClass || ''),
      role: 'tablist',
      'aria-label': opts.ariaLabel || '视图切换'
    });

    var panelsWrap = h('div', { class: 'cwb-tabpanels ' + (opts.panelsClass || '') });

    for (var i = 0; i < tabs.length; i++) {
      (function (tab, idx) {
        var isSelected = tab.key === activeKey;
        var tabId = opts.idPrefix + '-tab-' + tab.key;
        var panelId = opts.idPrefix + '-panel-' + tab.key;
        var children = [h('span', { class: 'cwb-tab-label', text: tab.label })];
        if (tab.badgeText != null && tab.badgeText !== '') {
          children.push(h('span', { class: 'cwb-tab-badge ' + (tab.badgeClass || ''), text: String(tab.badgeText) }));
        }
        var btn = h('button', {
          type: 'button',
          id: tabId,
          role: 'tab',
          class: 'btn sm cwb-tab-item' + (isSelected ? ' active' : '') + (tab.itemClass ? ' ' + tab.itemClass : ''),
          'aria-selected': isSelected ? 'true' : 'false',
          tabindex: isSelected ? '0' : '-1',
          disabled: !!tab.disabled,
          title: tab.title || tab.label,
          onclick: function () {
            if (tab.disabled) return;
            opts.onSelect(tab.key);
          },
          onkeydown: function (e) {
            if (!e || tabButtons.length <= 1) return;
            var nextIdx = -1;
            if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabButtons.length;
            else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabButtons.length) % tabButtons.length;
            else if (e.key === 'Home') nextIdx = 0;
            else if (e.key === 'End') nextIdx = tabButtons.length - 1;
            if (nextIdx >= 0 && tabs[nextIdx] && !tabs[nextIdx].disabled) {
              if (typeof e.preventDefault === 'function') e.preventDefault();
              opts.onSelect(tabs[nextIdx].key);
              if (tabButtons[nextIdx] && typeof tabButtons[nextIdx].focus === 'function') {
                tabButtons[nextIdx].focus();
              }
            }
          }
        }, children);
        tabButtons.push(btn);
        tablist.appendChild(btn);

        var panelBody = tab.panelBuilder ? tab.panelBuilder(isSelected) : null;
        var panelEl = h('div', {
          id: panelId,
          role: 'tabpanel',
          class: 'cwb-tabpanel ' + (tab.panelClass || ''),
          'aria-labelledby': tabId,
          hidden: !isSelected
        }, panelBody ? [panelBody] : []);
        panelsWrap.appendChild(panelEl);
      })(tabs[i], i);
    }

    wrap.appendChild(tablist);
    wrap.appendChild(panelsWrap);
    return wrap;
  }

  /* ---------------- 流程步进条 (.cwb-flow-stepper) ---------------- */

  function renderFlowStepper(steps, compact) {
    var cls = 'cwb-flow-stepper' + (compact ? ' is-compact' : '');
    var row = h('div', { class: cls, role: 'navigation', 'aria-label': '实训流程步骤' });
    for (var i = 0; i < steps.length; i++) {
      (function (st, idx) {
        if (idx > 0) {
          var prevDone = steps[idx - 1].state === 'done';
          row.appendChild(h('span', {
            class: 'cwb-step-line' + (prevDone ? ' is-done' : '')
          }));
        }
        var btn = h('button', {
          type: 'button',
          class: 'cwb-step-node is-' + st.state,
          disabled: !!st.disabled,
          'aria-disabled': st.disabled ? 'true' : null,
          'aria-current': st.state === 'active' ? 'step' : null,
          title: st.disabled ? '完成前置步骤后解锁' : st.label,
          onclick: function () {
            if (st.disabled || !st.onclick) return;
            st.onclick();
          }
        }, [
          h('span', {
            class: 'cwb-step-dot',
            text: st.state === 'done' ? '✓' : String(idx + 1)
          }),
          h('span', { class: 'cwb-step-text' }, [
            h('span', { class: 'cwb-step-label', text: st.label }),
            (!compact && st.sub) ? h('span', { class: 'cwb-step-sub', text: st.sub }) : null
          ])
        ]);
        row.appendChild(btn);
      })(steps[i], i);
    }
    return row;
  }

  function buildCollapsibleGuide(guideKey, labelText, bodyNodes, extraClass, metaTags) {
    var collapsed = !!state.guideCollapsed[guideKey];
    var bodyId = 'cwbGuide-' + String(guideKey).replace(/[^a-zA-Z0-9_-]/g, '');
    var children = Array.isArray(bodyNodes) ? bodyNodes.slice() : [];
    if (Array.isArray(metaTags) && metaTags.length > 0) {
      children.push(h('div', { class: 'cwb-guide-tags' }, metaTags.map(function (tg) {
        return h('span', { class: 'badge cwb-competency-pill', text: tg });
      })));
    }
    return h('div', { class: 'teaching-callout cwb-callout-guide' + (extraClass ? ' ' + extraClass : '') }, [
      h('div', { class: 'cwb-callout-head' }, [
        h('span', { class: 'keypoint-label', text: (collapsed ? '▸ ' : '▾ ') + labelText }),
        h('button', {
          type: 'button',
          class: 'btn sm cwb-callout-toggle',
          'aria-expanded': collapsed ? 'false' : 'true',
          'aria-controls': bodyId,
          onclick: function () { toggleGuideInPlace(guideKey); }
        }, [
          h('span', { text: collapsed ? '展开' : '收起' }),
          h('kbd', { class: 'cwb-kbd sm', text: 'G' })
        ])
      ]),
      h('div', {
        id: bodyId,
        class: 'cwb-callout-body',
        hidden: collapsed
      }, children)
    ]);
  }

  function toggleTrapsInPlace(trapKey, rootEl) {
    var nextOpen = !state.trapsOpen[trapKey];
    state.trapsOpen[trapKey] = nextOpen;
    if (!rootEl || typeof rootEl.querySelector !== 'function') {
      rerender();
      return;
    }
    var drawer = rootEl.querySelector('.cwb-traps-drawer');
    var btn = rootEl.querySelector('.cwb-traps-toggle-btn');
    if (drawer) drawer.hidden = !nextOpen;
    if (btn) {
      btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      btn.textContent = nextOpen ? '收起 ▴' : '支架 ▾';
    }
  }

  function buildCompactTrapsBar(trapKey, traps, nodes, quoteCount) {
    var tList = Array.isArray(traps) ? traps : [];
    var nList = Array.isArray(nodes) ? nodes : [];
    if (tList.length === 0 && nList.length === 0 && !quoteCount) return null;
    var isOpen = !!state.trapsOpen[trapKey];
    var wrap = h('div', { class: 'cwb-compact-traps' });

    wrap.appendChild(h('div', { class: 'cwb-scaffold-chips-row' }, [
      nList.length > 0 ? h('button', {
        type: 'button',
        class: 'cwb-chip-pill is-ok',
        onclick: function () { toggleTrapsInPlace(trapKey, wrap); }
      }, [h('span', { text: '要点 ' + nList.length })]) : null,
      tList.length > 0 ? h('button', {
        type: 'button',
        class: 'cwb-chip-pill is-warn',
        onclick: function () { toggleTrapsInPlace(trapKey, wrap); }
      }, [h('span', { text: '陷阱 ' + tList.length })]) : null,
      quoteCount > 0 ? h('span', {
        class: 'cwb-chip-pill is-info',
        text: '引用 ' + quoteCount
      }) : null,
      h('button', {
        type: 'button',
        class: 'btn sm cwb-traps-toggle-btn',
        'aria-expanded': isOpen ? 'true' : 'false',
        text: isOpen ? '收起 ▴' : '支架 ▾',
        onclick: function () { toggleTrapsInPlace(trapKey, wrap); }
      })
    ]));
    wrap.appendChild(h('div', { class: 'cwb-traps-drawer', hidden: !isOpen }, [
      tList.length > 0 ? h('div', { class: 'cwb-traps-box' }, [
        h('span', { class: 'cwb-traps-label', text: '必须避开的思维陷阱：' }),
        h('div', { class: 'cwb-trap-tags' }, tList.map(function (trap) {
          return h('span', { class: 'cwb-trap-tag', text: trap });
        }))
      ]) : null,
      nList.length > 0 ? h('div', { class: 'cwb-nodes-box' }, [
        h('span', { class: 'cwb-nodes-label', text: '靶向核心逻辑节点：' }),
        h('div', { class: 'cwb-node-pills' }, nList.map(function (node) {
          return h('span', { class: 'cwb-node-pill', text: node });
        }))
      ]) : null
    ]));
    return wrap;
  }

  function buildPrevV1SummaryBar(itemId, prevDiag, onOpenDiagStep) {
    if (!prevDiag) return null;
    var isOpen = !!state.v1SummaryOpen[itemId];
    var score = prevDiag.score || { earned: 0, total: 6 };
    var flaws = Array.isArray(prevDiag.thinking_flaws) ? prevDiag.thinking_flaws : [];
    var socs = Array.isArray(prevDiag.socratic_guidance) ? prevDiag.socratic_guidance : [];
    var firstFlaw = flaws[0] ? (flaws[0].diagnosis || flaws[0].reason || flaws[0].flaw_type || '') : '点击查看一稿诊断详情';

    return h('div', { class: 'cwb-v1-summary-bar' }, [
      h('div', { class: 'cwb-v1-summary-banner' }, [
        h('span', { class: 'cwb-v1-score-badge', text: (score.earned != null ? score.earned : 0) + '/' + (score.total || 6) }),
        h('button', {
          type: 'button',
          class: 'cwb-v1-summary-main-btn',
          'aria-expanded': isOpen ? 'true' : 'false',
          onclick: function () {
            state.v1SummaryOpen[itemId] = !state.v1SummaryOpen[itemId];
            rerender();
          }
        }, [
          h('span', { class: 'cwb-v1-summary-title', text: '一稿诊断 · ' + (flaws.length > 0 ? flaws.length + ' 项待修漏洞' : '点击展开') }),
          h('span', { class: 'cwb-v1-summary-sub', text: firstFlaw })
        ]),
        onOpenDiagStep ? h('button', {
          type: 'button',
          class: 'btn sm cwb-v1-detail-link',
          text: '详情 ›',
          onclick: onOpenDiagStep
        }) : null
      ]),
      h('div', { class: 'cwb-v1-summary-body', hidden: !isOpen }, [
        flaws.length > 0 ? h('div', { class: 'cwb-v1-flaw-mini-list' }, flaws.map(function (fl) {
          return h('div', { class: 'cwb-v1-flaw-mini' }, [
            h('strong', { text: (fl.flaw_type || '思维漏洞') + '：' }),
            getDoc().createTextNode(fl.diagnosis || fl.reason || '')
          ]);
        })) : h('div', { class: 'cwb-v1-flaw-mini', text: '一稿未报出明显思维漏洞，可着重深化表达精度与采意命中。' }),
        socs.length > 0 ? h('div', { class: 'cwb-v1-soc-mini' }, socs.slice(0, 2).map(function (sg) {
          return h('div', { text: '追问：' + (sg.inquiry || sg.question || '') });
        })) : null
      ])
    ]);
  }

  function buildEvalSlice(baseId, config) {
    var api = global.ChineseWorkbenchData;
    var base = (api && typeof api.getSlice === 'function') ? api.getSlice(baseId) : null;
    var rubricList = (config.rubric || []).map(function (r) {
      if (typeof r === 'string') return { point: r, standard: r, score: 2 };
      return {
        point: r.point || r.name || '采意得分点',
        standard: r.standard || r.desc || r.criteria || r.point || '',
        score: r.score || 2
      };
    });
    if (rubricList.length === 0 && base && base.question && Array.isArray(base.question.rubric)) {
      rubricList = base.question.rubric;
    }

    var paras = config.materialParagraphs;
    if (!paras || !paras.length) {
      if (base && Array.isArray(base.materialParagraphs) && base.materialParagraphs.length > 0) {
        paras = base.materialParagraphs;
      } else if (config.materialText) {
        paras = String(config.materialText).split(/\n+/).filter(Boolean).map(function (t, idx) {
          return { index: idx + 1, text: t };
        });
      } else {
        paras = [];
      }
    }

    var out = {
      id: (base && base.id) || config.id || baseId,
      type: config.type || (base && base.type) || 'modern_info',
      section: config.section || (base && (base.section || base.categoryKey)) || 'deep_reading',
      categoryKey: config.section || (base && base.categoryKey) || 'deep_reading',
      source: config.source || (base && base.source) || '高考语文综合实训',
      title: config.title || (base && base.title) || '',
      materialParagraphs: paras,
      question: {
        id: config.questionId || ((base && base.question && base.question.id) || ((config.id || baseId) + '-Q')),
        stem: config.stem || (base && base.question && base.question.stem) || '',
        maxScore: config.maxScore || (base && base.question && base.question.maxScore) || 6,
        rubric: rubricList
      }
    };
    if (config.writingGranularity) out.writingGranularity = config.writingGranularity;
    return out;
  }

  function extractDiagResult(res) {
    if (!res || !res.data || typeof res.data !== 'object') return null;
    if (res.isDegraded && res.data.isDegraded == null) {
      res.data.isDegraded = true;
    }
    if (!res.data.degradedReason) {
      if (res.error) {
        if (typeof res.error === 'string') {
          res.data.degradedReason = res.error;
        } else if (typeof res.error === 'object') {
          if (global.AI && typeof global.AI.explainError === 'function' && res.error.kind) {
            res.data.degradedReason = global.AI.explainError(res.error);
          } else {
            res.data.degradedReason = res.error.message || res.error.detail || res.error.kind || '';
          }
        } else {
          res.data.degradedReason = String(res.error);
        }
      } else if (res.warning) {
        res.data.degradedReason = String(res.warning);
      }
    }
    return res.data;
  }

  function buildCompareEvolutionBar(diag1, diag2) {
    if (!diag1 && !diag2) return null;
    var nodes = [];
    if (diag2 && diag2.incremental_review_unavailable) {
      nodes.push(h('span', { class: 'badge warn cwb-diag-delta-pill unavailable', text: '二稿离线未对比' }));
      nodes.push(h('span', {
        class: 'cwb-diag-v2-text',
        text: diag2.incremental_review_unavailable.reason || '本次二稿为离线自查，暂未生成在线模型提分与漏洞消除结论。'
      }));
    } else if (diag2 && (diag2.incremental_score || diag2.flaw_elimination)) {
      if (diag2.incremental_score) {
        var inc = diag2.incremental_score;
        var delta = inc.delta;
        var deltaCls = 'badge cwb-diag-delta-pill';
        var deltaText = '演进对比';
        if (typeof delta === 'number') {
          if (delta > 0) { deltaCls += ' ok is-up'; deltaText = '+' + delta + ' 分'; }
          else if (delta === 0) { deltaCls += ' is-flat'; deltaText = '持平 0 分'; }
          else { deltaCls += ' bad is-down'; deltaText = delta + ' 分'; }
        }
        nodes.push(h('span', { class: deltaCls, text: deltaText }));
        if (inc.judgment) nodes.push(h('span', { class: 'cwb-diag-v2-text', text: inc.judgment }));
      }
      if (diag2.flaw_elimination) {
        var fe = diag2.flaw_elimination;
        nodes.push(h('span', {
          class: 'cwb-diag-elim-pill',
          text: fe.judgment || ('漏洞消除 ' + (fe.eliminated_count || 0) + ' 项 · 留存 ' + (fe.retained_count || 0) + ' 项')
        }));
      }
    } else if (diag1) {
      var sc1 = diag1.score || {};
      var flawCnt1 = Array.isArray(diag1.thinking_flaws) ? diag1.thinking_flaws.length : 0;
      nodes.push(h('span', { class: 'badge', text: '一稿 ' + (sc1.earned != null ? sc1.earned : 0) + '/' + (sc1.total || 6) + ' 分' }));
      nodes.push(h('span', {
        class: 'cwb-diag-v2-text',
        text: flawCnt1 > 0 ? ('待在二稿重点修正 ' + flawCnt1 + ' 项思维漏洞；提交二稿后自动生成演进对比。') : '提交二稿复评后将在此显示得分差与漏洞消除对比。'
      }));
    }
    return h('div', { class: 'cwb-diag-v2-strip cwb-compare-evolution' }, nodes);
  }

  /* ---------------- ① 左侧篇目栏 (.cwb-rail，取代下拉目录) ---------------- */

  function renderItemRail(cfg) {
    var items = cfg.items || [];
    var groups = cfg.groups || [{ title: cfg.dirTitle || '全部篇目', items: items }];
    var sectionKey = cfg.sectionKey;
    var isCollapsed = state.railCollapsed && !state.focusMode;

    var doneCount = 0;
    var waitV2Count = 0;
    var incompleteCount = 0;
    var statusMap = {};
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var st = getItemStatus(sectionKey, it);
      statusMap[it.id] = st;
      if (st.code === 'done') doneCount++;
      else incompleteCount++;
      if (st.code === 'wait_v2' || st.code === 'v2') waitV2Count++;
    }

    if (state.focusMode) {
      return h('aside', { class: 'cwb-rail is-focus-hidden', hidden: true });
    }

    var rail = h('aside', {
      class: 'cwb-rail' + (isCollapsed ? ' is-collapsed' : ''),
      'aria-label': cfg.dirTitle || '篇目导航'
    });

    // Rail Header
    rail.appendChild(h('div', { class: 'cwb-rail-head' }, [
      !isCollapsed ? h('span', { class: 'cwb-rail-title', text: '篇目' }) : null,
      !isCollapsed ? h('span', { class: 'cwb-rail-total', text: items.length + ' 篇' }) : null,
      h('button', {
        id: 'cwbDirTrigger',
        type: 'button',
        class: 'btn sm cwb-rail-collapse-btn',
        title: isCollapsed ? '展开篇目栏' : '收起篇目栏',
        'aria-expanded': isCollapsed ? 'false' : 'true',
        text: isCollapsed ? '»' : '«',
        onclick: function () {
          state.railCollapsed = !state.railCollapsed;
          rerender();
        }
      })
    ]));

    if (!isCollapsed) {
      // Filter pills
      var filterRow = h('div', { class: 'cwb-rail-filters' }, [
        h('button', {
          type: 'button',
          class: 'cwb-filter-pill' + (state.railFilter === 'all' ? ' active' : ''),
          text: '全部 ' + items.length,
          onclick: function () { state.railFilter = 'all'; rerender(); }
        }),
        h('button', {
          type: 'button',
          class: 'cwb-filter-pill' + (state.railFilter === 'incomplete' ? ' active' : ''),
          text: '未完成 ' + incompleteCount,
          onclick: function () { state.railFilter = 'incomplete'; rerender(); }
        }),
        (sectionKey === 'deep_reading' || sectionKey === 'writing' || sectionKey === 'logic_writing') ? h('button', {
          type: 'button',
          class: 'cwb-filter-pill' + (state.railFilter === 'wait_v2' ? ' active' : ''),
          text: '待二稿 ' + waitV2Count,
          onclick: function () { state.railFilter = 'wait_v2'; rerender(); }
        }) : null
      ]);
      rail.appendChild(filterRow);

      // Section progress bar
      var pct = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;
      rail.appendChild(h('div', { class: 'cwb-rail-prog' }, [
        h('div', { class: 'cwb-rail-prog-text', text: '已完成 ' + doneCount + ' / ' + items.length }),
        h('div', { class: 'cwb-rail-prog-track' }, [
          h('div', { class: 'cwb-rail-prog-fill', style: { width: pct + '%' } })
        ])
      ]));
    }

    // Grouped items list
    var scrollArea = h('div', { class: 'cwb-rail-scroll' });
    for (var gIdx = 0; gIdx < groups.length; gIdx++) {
      var grp = groups[gIdx];
      var grpList = grp.items || [];
      var filtered = [];
      for (var fi = 0; fi < grpList.length; fi++) {
        var gIt = grpList[fi];
        var gSt = statusMap[gIt.id] || getItemStatus(sectionKey, gIt);
        if (state.railFilter === 'incomplete' && gSt.code === 'done') continue;
        if (state.railFilter === 'wait_v2' && gSt.code !== 'wait_v2' && gSt.code !== 'v2') continue;
        filtered.push(gIt);
      }
      if (filtered.length === 0) continue;

      if (!isCollapsed) {
        scrollArea.appendChild(h('div', { class: 'cwb-rail-group-head' }, [
          h('span', { class: 'cwb-rail-group-title', text: grp.title }),
          h('span', { class: 'cwb-rail-group-count', text: String(filtered.length) })
        ]));
      }

      var listEl = h('div', { class: 'cwb-rail-group-list' });
      for (var li = 0; li < filtered.length; li++) {
        (function (it, selectFn) {
          var isCur = cfg.isItemActive ? cfg.isItemActive(it) : (it.id === cfg.currentId);
          var st = statusMap[it.id] || getItemStatus(sectionKey, it);
          var code = it.domain_code || it.code || (it.exam_source ? '作文' : '');
          var shortTitle = it.title || '';
          var dot = h('span', {
            class: 'cwb-status-dot st-' + st.code,
            text: st.code === 'done' ? '✓' : ''
          });
          var itemBtn = h('button', {
            type: 'button',
            class: 'cwb-rail-item' + (isCur ? ' active' : ''),
            'data-item-id': it.id,
            'aria-current': isCur ? 'true' : null,
            title: (code ? code + ' ' : '') + shortTitle + '（' + st.subText + '）',
            onclick: function () { selectFn(it); }
          }, isCollapsed ? [
            dot,
            h('span', { class: 'cwb-rail-item-code', text: code || '●' })
          ] : [
            dot,
            h('span', { class: 'cwb-rail-item-body' }, [
              h('span', { class: 'cwb-rail-item-title', text: shortTitle }),
              h('span', { class: 'cwb-rail-item-sub st-' + st.code, text: (code ? code + ' · ' : '') + st.subText })
            ])
          ]);
          listEl.appendChild(itemBtn);
        })(filtered[li], grp.onSelectItem ? grp.onSelectItem : cfg.onSelect);
      }
      scrollArea.appendChild(listEl);
    }
    rail.appendChild(scrollArea);

    return rail;
  }

  /* ---------------- ② 阅读区工具条、底栏、选区浮条与可拖拽分隔条 ---------------- */

  function applyFontSizeInPlace() {
    var doc = getDoc();
    if (!doc || typeof doc.querySelector !== 'function') return;
    var panel = doc.querySelector('.cwb-panel-left');
    if (panel) setStyleProp(panel, '--cwb-read-size', state.readFontSize + 'px');
    var decBtn = typeof doc.getElementById === 'function' ? doc.getElementById('cwbFontDecBtn') : null;
    var incBtn = typeof doc.getElementById === 'function' ? doc.getElementById('cwbFontIncBtn') : null;
    if (decBtn) {
      decBtn.setAttribute('aria-disabled', state.readFontSize <= FONT_MIN ? 'true' : 'false');
      decBtn.title = '缩小阅读字号（当前 ' + state.readFontSize + 'px）';
    }
    if (incBtn) {
      incBtn.setAttribute('aria-disabled', state.readFontSize >= FONT_MAX ? 'true' : 'false');
      incBtn.title = '放大阅读字号（当前 ' + state.readFontSize + 'px）';
    }
    if (state.activeJargonId || state.activeKeywordCardId || state.activeSubtextId) {
      scheduleReadingNote();
    }
  }

  function renderReadingToolbar(opts) {
    var rightNodes = [];
    if (Array.isArray(opts.extraControls)) {
      for (var i = 0; i < opts.extraControls.length; i++) {
        if (opts.extraControls[i]) rightNodes.push(opts.extraControls[i]);
      }
    }

    rightNodes.push(h('div', { class: 'cwb-font-ctrl', role: 'group', 'aria-label': '阅读字号调整' }, [
      h('button', {
        id: 'cwbFontDecBtn',
        type: 'button',
        class: 'btn sm cwb-tool-btn',
        title: '缩小阅读字号（当前 ' + state.readFontSize + 'px）',
        'aria-label': '缩小阅读字号',
        'aria-disabled': state.readFontSize <= FONT_MIN ? 'true' : 'false',
        text: 'A−',
        onclick: function () {
          if (state.readFontSize > FONT_MIN) {
            state.readFontSize -= 1;
            savePrefs();
            applyFontSizeInPlace();
          }
        }
      }),
      h('button', {
        id: 'cwbFontIncBtn',
        type: 'button',
        class: 'btn sm cwb-tool-btn',
        title: '放大阅读字号（当前 ' + state.readFontSize + 'px）',
        'aria-label': '放大阅读字号',
        'aria-disabled': state.readFontSize >= FONT_MAX ? 'true' : 'false',
        text: 'A+',
        onclick: function () {
          if (state.readFontSize < FONT_MAX) {
            state.readFontSize += 1;
            savePrefs();
            applyFontSizeInPlace();
          }
        }
      })
    ]));

    if (opts.termCount > 0) {
      rightNodes.push(h('button', {
        type: 'button',
        class: 'btn sm cwb-tool-btn' + (state.jargonHighlight ? ' active' : ''),
        'aria-pressed': state.jargonHighlight ? 'true' : 'false',
        title: '开关正文内联标注高亮',
        text: (opts.termLabel || '术语') + ' ' + opts.termCount,
        onclick: function (e) {
          state.jargonHighlight = !state.jargonHighlight;
          var doc = getDoc();
          var panel = (doc && typeof doc.querySelector === 'function') ? doc.querySelector('.cwb-panel-left') : null;
          if (panel && panel.classList) {
            panel.classList.toggle('cwb-hide-annotations', !state.jargonHighlight);
            var btn = (e && (e.currentTarget || e.target)) || null;
            if (btn) {
              btn.setAttribute('aria-pressed', state.jargonHighlight ? 'true' : 'false');
              if (btn.classList) btn.classList.toggle('active', state.jargonHighlight);
            }
          } else {
            rerender();
          }
        }
      }));
    }

    rightNodes.push(h('button', {
      type: 'button',
      class: 'btn sm cwb-tool-btn cwb-focus-btn' + (state.focusMode ? ' active' : ''),
      'aria-pressed': state.focusMode ? 'true' : 'false',
      title: '专注模式：收起篇目栏（Ctrl \\）',
      text: '专注',
      onclick: function () {
        state.focusMode = !state.focusMode;
        rerender();
      }
    }));

    return h('div', { class: 'cwb-read-toolbar' }, [
      h('div', { class: 'cwb-read-meta', text: opts.metaLine || '', title: opts.metaLine || '' }),
      h('div', { class: 'cwb-read-actions', role: 'toolbar', 'aria-label': '阅读工具栏' }, rightNodes)
    ]);
  }

  function renderSelectionFloatBar() {
    // 语文轨 2 使用独立苏格拉底诊断，不混用课程答疑助教（正常工作台下 #askAiBtn 恒隐藏）。
    // 保留此 #askAiBtn 门控条件是因既有回归测试 cwb-ui-fixes.cjs T05 明确校验开关行为；实际工作台不会展示「问 AI」。
    var doc = getDoc();
    var askBtn = (doc && typeof doc.getElementById === 'function') ? doc.getElementById('askAiBtn') : null;
    var hasAskAi = !!(askBtn && !askBtn.hidden && global.StudyAssist);
    return h('div', {
      id: 'cwbSelFloat',
      class: 'cwb-sel-float',
      hidden: true,
      onmousedown: function (e) {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
      }
    }, [
      h('button', {
        type: 'button',
        class: 'cwb-sel-float-btn',
        onclick: function () {
          if (state.selectionQuote) insertQuoteIntoEditor(state.selectionQuote);
        }
      }, [
        h('span', { text: '❝ 引用到作答' }),
        h('kbd', { class: 'cwb-kbd dark', text: 'Q' })
      ]),
      hasAskAi ? h('span', { class: 'cwb-sel-float-sep' }) : null,
      hasAskAi ? h('button', {
        type: 'button',
        class: 'cwb-sel-float-btn is-secondary',
        text: '问 AI',
        onclick: function () {
          if (askBtn && typeof askBtn.click === 'function') askBtn.click();
          hideSelectionFloatDom();
        }
      }) : null
    ]);
  }

  function renderReadingFooter(items, curIdx, onSelect) {
    var hasPrev = items && items.length > 1 && curIdx > 0;
    var hasNext = items && items.length > 1 && curIdx < items.length - 1;
    return h('div', { class: 'cwb-read-footer' }, [
      h('div', { class: 'cwb-read-prog-wrap' }, [
        h('span', { id: 'cwbReadPctText', class: 'cwb-read-pct-text', text: '阅读进度 0%' }),
        h('span', { class: 'cwb-read-pct-track' }, [
          h('span', { id: 'cwbReadPctFill', class: 'cwb-read-pct-fill', style: { width: '100%', transformOrigin: 'left center', transform: 'scaleX(0)' } })
        ])
      ]),
      h('div', { class: 'cwb-read-nav-btns' }, [
        h('button', {
          type: 'button',
          class: 'btn sm',
          disabled: !hasPrev,
          text: '‹ 上一篇',
          onclick: function () { if (hasPrev) onSelect(items[curIdx - 1]); }
        }),
        h('button', {
          type: 'button',
          class: 'btn sm',
          disabled: !hasNext,
          text: '下一篇 ›',
          onclick: function () { if (hasNext) onSelect(items[curIdx + 1]); }
        })
      ])
    ]);
  }

  function updateReadingScrollProgress(scrollEl) {
    if (!scrollEl) return;
    var sh = scrollEl.scrollHeight || 0;
    var ch = scrollEl.clientHeight || 0;
    if (sh === 0 && ch === 0) return;
    var maxScroll = sh - ch;
    var pct = maxScroll > 20 ? Math.min(100, Math.max(0, Math.round((scrollEl.scrollTop / maxScroll) * 100))) : 100;
    var doc = getDoc();
    var txt = scrollEl._cwbReadPctText;
    var fill = scrollEl._cwbReadPctFill;
    if ((!txt || txt.isConnected === false) && doc && typeof doc.getElementById === 'function') {
      txt = doc.getElementById('cwbReadPctText');
      if (txt) scrollEl._cwbReadPctText = txt;
    }
    if ((!fill || fill.isConnected === false) && doc && typeof doc.getElementById === 'function') {
      fill = doc.getElementById('cwbReadPctFill');
      if (fill) scrollEl._cwbReadPctFill = fill;
    }
    if (txt || fill) {
      if (scrollEl._cwbLastReadPct === pct) return;
      scrollEl._cwbLastReadPct = pct;
      if (txt) txt.textContent = '阅读进度 ' + pct + '%';
      if (fill) { fill.style.transformOrigin = 'left center'; fill.style.transform = 'scaleX(' + (pct / 100) + ')'; }
    }
  }

  function bindReadingScrollProgress(readScroll) {
    if (!readScroll || typeof readScroll.addEventListener !== 'function') return;
    var scrollRafId = 0;
    readScroll.addEventListener('scroll', function () {
      if (typeof global.requestAnimationFrame !== 'function') {
        updateReadingScrollProgress(readScroll);
        return;
      }
      if (scrollRafId) return;
      scrollRafId = global.requestAnimationFrame(function () {
        scrollRafId = 0;
        if (readScroll.isConnected === false) return;
        updateReadingScrollProgress(readScroll);
      });
    }, { passive: true });
    readScroll.addEventListener('mouseup', function () {
      if (typeof global.setTimeout === 'function') global.setTimeout(updateReadingSelectionQuote, 10);
    });
    readScroll.addEventListener('keyup', function () {
      if (typeof global.setTimeout === 'function') global.setTimeout(updateReadingSelectionQuote, 10);
    });
    if (typeof global.setTimeout === 'function') {
      global.setTimeout(function () {
        if (readScroll.isConnected === false) return;
        updateReadingScrollProgress(readScroll);
      }, 0);
    }
  }

  function renderColumnResizer(shellEl) {
    return h('div', {
      class: 'cwb-resizer',
      role: 'separator',
      'aria-orientation': 'vertical',
      'aria-label': '拖拽调整阅读与作答区宽度',
      'aria-valuemin': String(WORK_MIN),
      'aria-valuemax': String(WORK_MAX),
      'aria-valuenow': String(state.workPaneWidth),
      tabindex: '0',
      onkeydown: function (e) {
        if (!e) return;
        var bounds = getWorkPaneBounds(shellEl);
        if (e.key === 'ArrowLeft') {
          if (typeof e.preventDefault === 'function') e.preventDefault();
          state.workPaneWidth = Math.min(bounds.max, Math.max(bounds.min, state.workPaneWidth + 20));
          setStyleProp(shellEl, '--cwb-work-w', state.workPaneWidth + 'px');
          if (e.target) e.target.setAttribute('aria-valuenow', String(state.workPaneWidth));
          savePrefs();
        } else if (e.key === 'ArrowRight') {
          if (typeof e.preventDefault === 'function') e.preventDefault();
          state.workPaneWidth = Math.max(bounds.min, Math.min(bounds.max, state.workPaneWidth - 20));
          setStyleProp(shellEl, '--cwb-work-w', state.workPaneWidth + 'px');
          if (e.target) e.target.setAttribute('aria-valuenow', String(state.workPaneWidth));
          savePrefs();
        }
      },
      onmousedown: function (e) {
        var doc = getDoc();
        if (!doc || typeof doc.addEventListener !== 'function') return;
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        var bounds = getWorkPaneBounds(shellEl);
        var startX = e.clientX;
        var startW = Math.max(bounds.min, Math.min(bounds.max, state.workPaneWidth));
        var sep = e.currentTarget || e.target;
        if (sep && sep.classList) sep.classList.add('is-dragging');
        if (doc.body && doc.body.classList) doc.body.classList.add('cwb-is-resizing');
        var finished = false;
        var onUp = function () {
          if (finished) return;
          finished = true;
          if (sep && sep.classList) sep.classList.remove('is-dragging');
          if (doc.body && doc.body.classList) doc.body.classList.remove('cwb-is-resizing');
          doc.removeEventListener('mousemove', onMove);
          doc.removeEventListener('mouseup', onUp);
          if (typeof global.removeEventListener === 'function') {
            global.removeEventListener('blur', onUp);
          }
          savePrefs();
        };
        var onMove = function (mv) {
          if (shellEl && shellEl.isConnected === false) {
            onUp();
            return;
          }
          var dx = startX - mv.clientX;
          var nextW = Math.max(bounds.min, Math.min(bounds.max, startW + dx));
          state.workPaneWidth = nextW;
          setStyleProp(shellEl, '--cwb-work-w', nextW + 'px');
          if (sep) sep.setAttribute('aria-valuenow', String(nextW));
        };
        doc.addEventListener('mousemove', onMove);
        doc.addEventListener('mouseup', onUp);
        if (typeof global.addEventListener === 'function') {
          global.addEventListener('blur', onUp);
        }
      }
    });
  }

  function renderMobilePaneToggle() {
    return h('div', { class: 'cwb-mobile-pane-bar' }, [
      h('button', {
        type: 'button',
        class: 'btn sm' + (state.mobilePane === 'read' ? ' active' : ''),
        text: '原文阅读',
        onclick: function () { state.mobilePane = 'read'; rerender(); }
      }),
      h('button', {
        type: 'button',
        class: 'btn sm' + (state.mobilePane === 'work' ? ' active' : ''),
        text: '作答与诊断',
        onclick: function () { state.mobilePane = 'work'; rerender(); }
      })
    ]);
  }

  /* ---------------- 板块 1 渲染：跨学科深度阅读与归纳 ---------------- */

  function groupDeepReadingItems(list) {
    var groups = [
      { title: '人文美学与文化遗产', codes: { D01: 1, D02: 1, D03: 1, D25: 1 }, items: [] },
      { title: '自然生态、气候与行星', codes: { D04: 1, D05: 1, D09: 1, D15: 1, D18: 1, D23: 1 }, items: [] },
      { title: '生命健康、农林与材料', codes: { D14: 1, D16: 1, D17: 1 }, items: [] },
      { title: '科学哲学、认知与传播', codes: { D06: 1, D08: 1, D10: 1, D19: 1, D20: 1, D21: 1 }, items: [] },
      { title: '计算智能、社会与政论', codes: { D07: 1, D11: 1, D12: 1, D13: 1, D22: 1, D24: 1 }, items: [] }
    ];
    var extra = { title: '拓展专题阅读', items: [] };
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      var placed = false;
      for (var g = 0; g < groups.length; g++) {
        if (groups[g].codes[it.domain_code]) {
          groups[g].items.push(it);
          placed = true;
          break;
        }
      }
      if (!placed) extra.items.push(it);
    }
    var out = [];
    for (var k = 0; k < groups.length; k++) {
      if (groups[k].items.length > 0) out.push({ title: groups[k].title, items: groups[k].items });
    }
    if (extra.items.length > 0) out.push(extra);
    return out;
  }

  function countInsertedQuotes(text) {
    if (!text) return 0;
    var m = String(text).match(/P\d+「[^」]+」/g);
    return m ? m.length : 0;
  }

  function renderDeepReadingView(dItem, draft) {
    var doc = getDoc();
    var view = h('div', { class: 'cwb-section-view cwb-deep-view' });
    var deepList = getDeepReadingList();
    var curIdx = 0;
    for (var di = 0; di < deepList.length; di++) {
      if (deepList[di].id === dItem.id) { curIdx = di; break; }
    }

    var handleSelectDeep = function (it) {
      if (state.currentDeepId !== it.id) {
        flushPendingDraftSave();
        state.currentDeepId = it.id;
        resetItemSwitchTransientState();
        updateTopbarTitles();
        rerender({ resetScroll: true });
      }
    };

    var shellCls = 'cwb-shell' +
      (state.railCollapsed ? ' is-rail-collapsed' : '') +
      (state.focusMode ? ' is-focus' : '') +
      ' mobile-pane-' + state.mobilePane;
    var shell = h('div', {
      class: shellCls,
      style: { '--cwb-work-w': state.workPaneWidth + 'px' }
    });

    // ① 篇目栏
    shell.appendChild(renderItemRail({
      sectionKey: 'deep_reading',
      items: deepList,
      currentId: dItem.id,
      dirTitle: '跨学科深度阅读目录',
      groups: groupDeepReadingItems(deepList),
      onSelect: handleSelectDeep
    }));

    // ② 阅读区
    var pList = dItem.text_paragraphs || [];
    var jGlossary = dItem.jargon_glossary || [];
    var leftCol = h('div', {
      class: 'cwb-col-reading cwb-panel-left' + (!state.jargonHighlight ? ' cwb-hide-annotations' : ''),
      style: { '--cwb-read-size': state.readFontSize + 'px' }
    });

    leftCol.appendChild(renderReadingToolbar({
      metaLine: (dItem.domain_code ? dItem.domain_code + ' · ' : '') + (dItem.domain_name || '学术通识') + ' · ' + (dItem.word_count || 2200) + ' 字',
      termCount: jGlossary.length,
      termLabel: '术语'
    }));

    var readScroll = h('div', { class: 'cwb-read-scroll' });
    var readingWrap = h('div', { class: 'cwb-reading-column' });
    readingWrap.appendChild(h('h2', { class: 'cwb-article-title', text: dItem.title }));
    readingWrap.appendChild(h('div', { class: 'cwb-article-author-source', text: (dItem.author || '') + (dItem.source ? ' · ' + dItem.source : '') }));

    if (dItem.reading_guide) {
      readingWrap.appendChild(buildCollapsibleGuide(
        dItem.id,
        '核心推演导读与阅读路标',
        [h('p', { class: 'cwb-guide-text', text: dItem.reading_guide })],
        '',
        dItem.core_competencies || []
      ));
    }

    var paragraphsContainer = h('div', { class: 'cwb-paragraphs' });
    for (var pIdx = 0; pIdx < pList.length; pIdx++) {
      var pObj = pList[pIdx];
      var pEl = h('div', { class: 'cwb-paragraph', 'data-paragraph-id': String(pObj.id) });
      pEl.appendChild(h('span', { class: 'cwb-p-num', text: 'P' + pObj.id }));

      var pText = pObj.text;
      var matchedJargons = [];
      for (var j = 0; j < jGlossary.length; j++) {
        var jg = jGlossary[j];
        if (jg.context_paragraph === pObj.id && pText.indexOf(jg.term) >= 0) {
          matchedJargons.push(jg);
        }
      }

      if (matchedJargons.length === 0) {
        pEl.appendChild(h('span', { class: 'cwb-p-text', text: pText }));
      } else {
        var contentSpan = h('span', { class: 'cwb-p-text' });
        renderInlineAnnotatedText(
          contentSpan,
          pText,
          matchedJargons,
          function (jgItem) { return jgItem.term; },
          function (jgItem) {
            return h('span', {
              class: 'cwb-jargon-inline' + (state.activeJargonId === jgItem.id ? ' active' : ''),
              'data-jargon-id': jgItem.id,
              title: '点击查看大白话通俗解释与学术定义',
              onclick: function (e) {
                var anchor = (e && (e.currentTarget || e.target)) || null;
                toggleReadingNote('activeJargonId', jgItem.id, anchor, function () {
                  return buildJargonNote(jgItem);
                });
              }
            }, [doc.createTextNode(jgItem.term)]);
          }
        );
        pEl.appendChild(contentSpan);
      }
      paragraphsContainer.appendChild(pEl);
    }
    readingWrap.appendChild(paragraphsContainer);
    readScroll.appendChild(readingWrap);
    readScroll.appendChild(renderSelectionFloatBar());
    if (state.activeJargonId) {
      var curJargon = null;
      for (var k = 0; k < jGlossary.length; k++) {
        if (jGlossary[k].id === state.activeJargonId) { curJargon = jGlossary[k]; break; }
      }
      if (curJargon) readScroll.appendChild(buildJargonNote(curJargon));
    }
    leftCol.appendChild(readScroll);
    leftCol.appendChild(renderReadingFooter(deepList, curIdx, handleSelectDeep));
    bindReadingScrollProgress(readScroll);

    shell.appendChild(leftCol);
    shell.appendChild(renderColumnResizer(shell));

    // ③ 作答区
    var rightCol = h('div', { class: 'cwb-col-challenge cwb-panel-right' });
    var fsObj = dItem.feynman_summary || {};
    var dcObj = dItem.dialectical_confrontation || {};
    var lcObj = dItem.logic_chain || {};
    var matParagraphs = pList.map(function (p, i) { return { index: p.id || (i + 1), text: p.text }; });
    var matFullText = pList.map(function (p) { return p.text; }).join('\n');

    var feynmanSlice = buildEvalSlice(dItem.id, {
      id: dItem.id,
      type: 'modern_info',
      section: 'deep_reading',
      source: dItem.source,
      title: dItem.title,
      materialParagraphs: matParagraphs,
      questionId: dItem.id + '-FEYNMAN',
      stem: fsObj.prompt || '请用大白话在180字左右复述核心推演机制。',
      maxScore: 6,
      rubric: (fsObj.key_logical_nodes || []).map(function (n) { return { point: n, standard: n, score: 2 }; })
    });

    var confMaxScore = 0;
    var confRubric = dcObj.scoring_criteria || [];
    for (var cr = 0; cr < confRubric.length; cr++) confMaxScore += (confRubric[cr].score || 2);
    var confSlice = buildEvalSlice(dItem.id, {
      id: dItem.id,
      type: 'modern_info',
      section: 'deep_reading',
      source: dItem.source,
      title: dItem.title,
      materialParagraphs: matParagraphs,
      questionId: dItem.id + '-Q',
      stem: dcObj.question || '请展开深度思辨交锋。',
      maxScore: confMaxScore || 6,
      rubric: confRubric
    });

    var buildFeynmanPanel = function (isActive) {
      var feynmanCard = h('div', { class: 'cwb-feynman-card cwb-pane-flex' });
      var feynmanText = draft.feynman || draft.v1 || '';
      var hasV1Diag = !!draft.diag1;
      var hasV2Diag = !!draft.feynmanDiag2;
      var fView = state.deepFeynmanView;
      if (fView === 'diag' && !hasV1Diag && !hasV2Diag) fView = 'edit';
      if (fView === 'compare' && !draft.showV2 && !hasV1Diag) fView = 'edit';

      // 4-step workflow stepper
      var activeStep = 's1';
      if (fView === 'diag') activeStep = 's2';
      else if (fView === 'compare') activeStep = 's4';
      else if (fView === 's1_peek') activeStep = 's1';
      else if (draft.showV2) activeStep = 's3';

      var v1ScoreStr = (draft.diag1 && draft.diag1.score) ? (draft.diag1.score.earned + ' / ' + (draft.diag1.score.total || 6) + ' 分') : '待提交';
      var v2ScoreStr = (draft.feynmanDiag2 && draft.feynmanDiag2.score) ? (draft.feynmanDiag2.score.earned + ' / ' + (draft.feynmanDiag2.score.total || 6) + ' 分') : (draft.showV2 ? '待提交' : '未开启');

      feynmanCard.appendChild(renderFlowStepper([
        {
          key: 's1',
          label: '一稿',
          sub: feynmanText.length + ' 字',
          state: activeStep === 's1' ? 'active' : ((hasV1Diag || draft.showV2) ? 'done' : 'todo'),
          disabled: false,
          onclick: function () {
            state.deepFeynmanView = draft.showV2 ? 's1_peek' : 'edit';
            state.activeEditorId = 'cwbInputV1';
            rerender();
          }
        },
        {
          key: 's2',
          label: 'AI诊断',
          sub: v1ScoreStr,
          state: activeStep === 's2' ? 'active' : (hasV1Diag ? (draft.showV2 ? 'done' : 'todo') : 'todo'),
          disabled: !hasV1Diag && !hasV2Diag,
          onclick: function () {
            state.deepFeynmanView = 'diag';
            state.deepFeynmanDiagVer = 'v1';
            rerender();
          }
        },
        {
          key: 's3',
          label: '二稿',
          sub: draft.showV2 ? (hasV2Diag ? '已复评' : '进行中') : '待开启',
          state: activeStep === 's3' ? 'active' : (hasV2Diag ? 'done' : 'todo'),
          disabled: !draft.showV2 && !hasV1Diag,
          onclick: function () {
            if (!draft.showV2 && hasV1Diag) {
              draft.showV2 = true;
              if (!draft.v2) draft.v2 = feynmanText;
              scheduleDraftSave();
            }
            state.deepFeynmanView = 'edit';
            state.activeEditorId = 'cwbInputV2';
            rerender();
          }
        },
        {
          key: 's4',
          label: '对照',
          sub: v2ScoreStr,
          state: activeStep === 's4' ? 'active' : (hasV2Diag ? 'done' : 'todo'),
          disabled: !(draft.showV2 || hasV1Diag),
          onclick: function () {
            state.deepFeynmanView = 'compare';
            rerender();
          }
        }
      ]));

      // Step 2: Inline Diagnosis View
      if (activeStep === 's2') {
        var diagWrap = h('div', { class: 'cwb-pane-flex' });
        var showWhich = state.deepFeynmanDiagVer;
        if (showWhich === 'v2' && !draft.feynmanDiag2) showWhich = 'v1';
        if (showWhich === 'v1' && !draft.diag1) showWhich = 'v2';
        var activeDiag = showWhich === 'v2' ? draft.feynmanDiag2 : draft.diag1;

        if (draft.diag1 && draft.feynmanDiag2) {
          diagWrap.appendChild(h('div', { class: 'cwb-diag-ver-bar' }, [
            h('button', {
              type: 'button',
              class: 'btn sm' + (showWhich === 'v1' ? ' active' : ''),
              text: '一稿诊断',
              onclick: function () { state.deepFeynmanDiagVer = 'v1'; rerender(); }
            }),
            h('button', {
              type: 'button',
              class: 'btn sm' + (showWhich === 'v2' ? ' active' : ''),
              text: '二稿复评',
              onclick: function () { state.deepFeynmanDiagVer = 'v2'; rerender(); }
            })
          ]));
        }

        var diagScroll = h('div', { class: 'cwb-pane-scroll', 'data-cwb-pane': 'deep:feynman:diag:' + showWhich });
        diagScroll.appendChild(renderDiagnosisCard(activeDiag));
        diagWrap.appendChild(diagScroll);

        diagWrap.appendChild(h('div', { class: 'cwb-pane-footer-actions cwb-step-footer' }, [
          !draft.showV2 ? h('button', {
            type: 'button',
            class: 'btn primary cwb-btn-start-v2 cwb-flex-grow-btn',
            onclick: function () {
              draft.showV2 = true;
              if (!draft.v2) draft.v2 = feynmanText;
              state.deepFeynmanView = 'edit';
              state.activeEditorId = 'cwbInputV2';
              scheduleDraftSave();
              rerender();
            }
          }, [
            h('span', { text: '开启二稿重写 →' }),
            h('kbd', { class: 'cwb-kbd dark', text: 'Ctrl ↵' })
          ]) : h('button', {
            type: 'button',
            class: 'btn primary cwb-flex-grow-btn',
            text: '回到二稿编辑 →',
            onclick: function () {
              state.deepFeynmanView = 'edit';
              state.activeEditorId = 'cwbInputV2';
              rerender();
            }
          }),
          h('button', {
            type: 'button',
            class: 'btn',
            text: '查看示范',
            onclick: function () {
              state.deepRightTab = 'model';
              state.deepModelOpen = true;
              rerender();
            }
          })
        ]));
        feynmanCard.appendChild(diagWrap);
        return feynmanCard;
      }

      // Step 4: Compare Evolution & V2 Diagnosis
      if (activeStep === 's4') {
        var cmp = h('div', { class: 'cwb-pane-scroll', 'data-cwb-pane': 'deep:feynman:compare' });
        var evoBar = buildCompareEvolutionBar(draft.diag1, draft.feynmanDiag2);
        if (evoBar) cmp.appendChild(evoBar);
        if (draft.feynmanDiag2) {
          cmp.appendChild(renderDiagnosisCard(draft.feynmanDiag2));
        }
        cmp.appendChild(h('div', { class: 'cwb-v1-archive cwb-history' }, [
          h('div', { class: 'cwb-v1-archive-title', text: '一稿底稿（只读归档 · ' + (draft.diag1 && draft.diag1.score ? draft.diag1.score.earned + '分' : '已提交') + '）' }),
          h('div', { class: 'cwb-archive-body', text: feynmanText || '（暂无一稿）' })
        ]));
        cmp.appendChild(h('div', { class: 'cwb-v2-compare-box' }, [
          h('div', { class: 'cwb-v1-archive-title', text: '二稿升格稿（' + (draft.feynmanDiag2 && draft.feynmanDiag2.score ? draft.feynmanDiag2.score.earned + '分' : '编辑中') + '）' }),
          h('div', { class: 'cwb-archive-body', text: draft.v2 || '（尚未开启二稿重写）' })
        ]));
        feynmanCard.appendChild(cmp);
        return feynmanCard;
      }

      // Step 1 peek when already in V2
      if (activeStep === 's1' && draft.showV2) {
        var peekBox = h('div', { class: 'cwb-pane-flex' }, [
          h('div', { class: 'cwb-v1-archive cwb-history cwb-pane-scroll', 'data-cwb-pane': 'deep:feynman:v1_peek' }, [
            h('div', { class: 'cwb-v1-archive-title', text: '一稿底稿（已锁定归档 · ' + feynmanText.length + ' 字）' }),
            h('div', { class: 'cwb-archive-body', text: feynmanText || '（空）' })
          ]),
          h('div', { class: 'cwb-pane-footer-actions' }, [
            h('button', {
              type: 'button',
              class: 'btn primary sm',
              text: '回到二稿编辑 →',
              onclick: function () { state.deepFeynmanView = 'edit'; rerender(); }
            })
          ])
        ]);
        feynmanCard.appendChild(peekBox);
        return feynmanCard;
      }

      // Step 1 or Step 3: Edit Pane
      var editBox = h('div', { class: 'cwb-pane-flex', 'data-cwb-pane': 'deep:feynman:' + (draft.showV2 ? 'edit_v2' : 'edit_v1') });
      var curText = draft.showV2 ? (draft.v2 || '') : feynmanText;
      var curLen = curText.length;

      editBox.appendChild(h('div', { class: 'cwb-task-prompt-card' }, [
        h('span', { class: 'cwb-task-badge', text: '任务' }),
        h('span', { class: 'cwb-task-prompt-text', text: fsObj.prompt || '请用大白话在180字左右复述核心推演机制。' })
      ]));

      var trapsNode = buildCompactTrapsBar('feynman-' + dItem.id, fsObj.redundancy_traps, fsObj.key_logical_nodes, countInsertedQuotes(curText));
      if (trapsNode) editBox.appendChild(trapsNode);

      if (draft.showV2 && draft.diag1) {
        editBox.appendChild(buildPrevV1SummaryBar(dItem.id + '-feynman', draft.diag1, function () {
          state.deepFeynmanView = 'diag';
          state.deepFeynmanDiagVer = 'v1';
          rerender();
        }));
      }

      var feynmanPct = Math.min(100, Math.round((curLen / 180) * 100));
      if (!draft.showV2) {
        var inputWrap = h('div', { class: 'cwb-textarea-wrapper cwb-textarea-flex' });
        var feynmanTa1 = h('textarea', {
          id: 'cwbInputV1',
          class: 'cwb-textarea cwb-textarea-feynman',
          placeholder: '请用通俗大白话在180字内讲清楚核心因果推演逻辑（选中原文按 Q 可直接引用）...',
          value: feynmanText,
          text: feynmanText,
          onfocus: function () { state.activeEditorId = 'cwbInputV1'; },
          oninput: function (e) {
            var val = (e && e.target && e.target.value != null) ? e.target.value : (e && e.target && typeof e.target.getAttribute === 'function' ? e.target.getAttribute('value') : '') || '';
            var liveD = getItemDraft(dItem.id);
            liveD.feynman = val;
            liveD.v1 = val;
            var len = val.length;
            var counter = doc.getElementById('cwbFeynmanCounter');
            if (counter) {
              counter.className = feynmanCountClass(len);
              counter.textContent = feynmanCountText(len);
            }
            var barFill = doc.getElementById('cwbFeynmanBarFill');
            if (barFill) barFill.style.width = Math.min(100, Math.round((len / 180) * 100)) + '%';
            scheduleDraftSave();
          }
        });
        inputWrap.appendChild(feynmanTa1);
        if (isActive !== false) {
          var fIme1 = createHandwritingImeNode({ variant: 'short', target: feynmanTa1 });
          if (fIme1) inputWrap.appendChild(fIme1);
        }

        var btnList1 = [];
        if (draft.diag1) {
          btnList1.push(h('button', {
            type: 'button',
            class: 'btn sm cwb-btn-start-v2',
            text: '开启二稿重写',
            onclick: function () {
              var liveD = getItemDraft(dItem.id);
              liveD.showV2 = true;
              if (!liveD.v2) liveD.v2 = liveD.feynman || liveD.v1;
              state.deepFeynmanView = 'edit';
              state.activeEditorId = 'cwbInputV2';
              scheduleDraftSave();
              rerender();
            }
          }));
        }
        var fTask1 = 'feynman:' + dItem.id;
        var fBusy1 = isEvalBusy(fTask1);
        if (fBusy1) {
          btnList1.push(h('button', {
            type: 'button',
            class: 'btn sm cwb-btn-cancel-eval',
            text: '取消诊断',
            onclick: function () { cancelEvalTask(fTask1); }
          }));
        }
        btnList1.push(h('button', {
          id: 'cwbSubmitBtn',
          type: 'button',
          class: 'btn primary sm cwb-btn-submit',
          text: fBusy1 ? 'AI 诊断中...' : '提交 AI 费曼诊断',
          disabled: fBusy1,
          onclick: function () {
            var fText = draft.feynman || draft.v1 || '';
            if (!fText || fText.trim().length === 0) {
              toast('请先输入作答内容（费曼复述）再提交 AI 诊断');
              return;
            }
            var fTargetId1 = dItem.id;
            runWorkbenchEval(fTask1, {
              slice: feynmanSlice,
              section: 'deep_reading',
              question: feynmanSlice.question,
              studentAnswer: fText,
              materialText: matFullText,
              version: 1
            }, function (diagData) {
              var latestDraft = getItemDraft(fTargetId1);
              latestDraft.diag1 = diagData;
              if (isCurrentItemMatch('deep_reading', fTargetId1)) {
                state.deepFeynmanView = 'diag';
                state.deepFeynmanDiagVer = 'v1';
              }
            }, 'AI 诊断服务异常');
          }
        }));

        inputWrap.appendChild(h('div', { class: 'cwb-input-inner-actions cwb-editor-bar' }, [
          h('div', { class: 'cwb-editor-meter' }, [
            h('span', { id: 'cwbFeynmanCounter', class: feynmanCountClass(curLen), text: feynmanCountText(curLen) }),
            h('span', { class: 'cwb-meter-track' }, [
              h('span', { id: 'cwbFeynmanBarFill', class: 'cwb-meter-fill', style: { width: feynmanPct + '%' } })
            ])
          ]),
          h('div', { class: 'cwb-editor-btns' }, btnList1)
        ]));
        editBox.appendChild(inputWrap);
      } else {
        var v2Wrap = h('div', { class: 'cwb-textarea-wrapper cwb-textarea-flex' });
        var feynmanTa2 = h('textarea', {
          id: 'cwbInputV2',
          class: 'cwb-textarea cwb-textarea-v2',
          placeholder: '针对一稿逻辑漏洞与 AI 建议展开二稿针对性修改...',
          value: draft.v2 || '',
          text: draft.v2 || '',
          onfocus: function () { state.activeEditorId = 'cwbInputV2'; },
          oninput: function (e) {
            var val = (e && e.target && e.target.value != null) ? e.target.value : (e && e.target && typeof e.target.getAttribute === 'function' ? e.target.getAttribute('value') : '') || '';
            getItemDraft(dItem.id).v2 = val;
            var counter = doc.getElementById('cwbFeynmanCounter');
            if (counter) {
              counter.className = feynmanCountClass(val.length);
              counter.textContent = feynmanCountText(val.length);
            }
            var barFill = doc.getElementById('cwbFeynmanBarFill');
            if (barFill) barFill.style.width = Math.min(100, Math.round((val.length / 180) * 100)) + '%';
            scheduleDraftSave();
          }
        });
        v2Wrap.appendChild(feynmanTa2);
        if (isActive !== false) {
          var fIme2 = createHandwritingImeNode({ variant: 'short', target: feynmanTa2 });
          if (fIme2) v2Wrap.appendChild(fIme2);
        }
        v2Wrap.appendChild(h('div', { class: 'cwb-input-inner-actions cwb-editor-bar' }, [
          h('div', { class: 'cwb-editor-meter' }, [
            h('span', { id: 'cwbFeynmanCounter', class: feynmanCountClass(curLen), text: feynmanCountText(curLen) }),
            h('span', { class: 'cwb-meter-track' }, [
              h('span', { id: 'cwbFeynmanBarFill', class: 'cwb-meter-fill', style: { width: feynmanPct + '%' } })
            ])
          ]),
          h('div', { class: 'cwb-editor-btns' }, (function () {
            var fTask2 = 'feynman:' + dItem.id + ':v2';
            var fBusy2 = isEvalBusy(fTask2);
            var list2 = [];
            if (fBusy2) {
              list2.push(h('button', {
                type: 'button',
                class: 'btn sm cwb-btn-cancel-eval',
                text: '取消诊断',
                onclick: function () { cancelEvalTask(fTask2); }
              }));
            }
            list2.push(h('button', {
              type: 'button',
              class: 'btn sm',
              text: '对照一稿',
              onclick: function () { state.deepFeynmanView = 'compare'; rerender(); }
            }));
            list2.push(h('button', {
              id: 'cwbSubmitBtnV2',
              type: 'button',
              class: 'btn primary sm cwb-btn-submit',
              text: fBusy2 ? '二稿对比复评中...' : '提交二稿对比复评',
              disabled: fBusy2,
              onclick: function () {
                if (!draft.v2 || draft.v2.trim().length === 0) {
                  toast('二稿内容不可为空');
                  return;
                }
                if ((draft.feynman || draft.v1 || '').trim() === draft.v2.trim()) {
                  toast('二稿内容未作修改，请参考 AI 诊断针对性修改后再提交复评');
                  return;
                }
                var fTargetId2 = dItem.id;
                runWorkbenchEval(fTask2, {
                  slice: feynmanSlice,
                  section: 'deep_reading',
                  question: feynmanSlice.question,
                  studentAnswer: draft.v2,
                  previousDraft: draft.feynman || draft.v1,
                  previousDiagnosis: draft.diag1,
                  materialText: matFullText,
                  version: 2
                }, function (diagData2) {
                  var latestDraft = getItemDraft(fTargetId2);
                  latestDraft.feynmanDiag2 = diagData2;
                  if (isCurrentItemMatch('deep_reading', fTargetId2)) {
                    state.deepFeynmanView = 'diag';
                    state.deepFeynmanDiagVer = 'v2';
                  }
                }, '二稿复评异常');
              }
            }));
            return list2;
          })())
        ]));
        editBox.appendChild(v2Wrap);
      }

      feynmanCard.appendChild(editBox);
      return feynmanCard;
    };

    var buildConfrontationPanel = function (isActive) {
      var confrontationCard = h('div', { class: 'cwb-confrontation-card cwb-pane-flex' });
      var hasCV1Diag = !!draft.diag2;
      var hasCV2Diag = !!draft.confDiag2;
      var cView = state.deepConfView;
      if (cView === 'diag' && !hasCV1Diag && !hasCV2Diag) cView = 'edit';
      if (cView === 'compare' && !draft.confShowV2 && !hasCV1Diag) cView = 'edit';

      var confActiveStep = 'c1';
      if (cView === 'diag') confActiveStep = 'c2';
      else if (cView === 'compare') confActiveStep = 'c4';
      else if (cView === 'c1_peek') confActiveStep = 'c1';
      else if (draft.confShowV2) confActiveStep = 'c3';

      var cv1ScoreStr = (draft.diag2 && draft.diag2.score) ? (draft.diag2.score.earned + '/' + (draft.diag2.score.total || 6) + ' 分') : '待提交';
      var cv2ScoreStr = (draft.confDiag2 && draft.confDiag2.score) ? (draft.confDiag2.score.earned + '/' + (draft.confDiag2.score.total || 6) + ' 分') : (draft.confShowV2 ? '待提交' : '未开启');

      confrontationCard.appendChild(renderFlowStepper([
        {
          key: 'c1',
          label: '一稿反诘',
          sub: (draft.confrontation || '').length + ' 字',
          state: confActiveStep === 'c1' ? 'active' : ((hasCV1Diag || draft.confShowV2) ? 'done' : 'todo'),
          disabled: false,
          onclick: function () {
            state.deepConfView = draft.confShowV2 ? 'c1_peek' : 'edit';
            state.activeEditorId = 'cwbConfrontationInput';
            rerender();
          }
        },
        {
          key: 'c2',
          label: 'AI 诊断',
          sub: cv1ScoreStr,
          state: confActiveStep === 'c2' ? 'active' : (hasCV1Diag ? (draft.confShowV2 ? 'done' : 'todo') : 'todo'),
          disabled: !hasCV1Diag && !hasCV2Diag,
          onclick: function () {
            state.deepConfView = 'diag';
            state.deepConfDiagVer = 'v1';
            rerender();
          }
        },
        {
          key: 'c3',
          label: '二稿',
          sub: draft.confShowV2 ? (hasCV2Diag ? '已复评' : '进行中') : '待开启',
          state: confActiveStep === 'c3' ? 'active' : (hasCV2Diag ? 'done' : 'todo'),
          disabled: !draft.confShowV2 && !hasCV1Diag,
          onclick: function () {
            if (!draft.confShowV2 && hasCV1Diag) {
              draft.confShowV2 = true;
              if (!draft.confV2) draft.confV2 = draft.confrontation || '';
              scheduleDraftSave();
            }
            state.deepConfView = 'edit';
            state.activeEditorId = 'cwbConfrontationInputV2';
            rerender();
          }
        },
        {
          key: 'c4',
          label: '对照',
          sub: cv2ScoreStr,
          state: confActiveStep === 'c4' ? 'active' : (hasCV2Diag ? 'done' : 'todo'),
          disabled: !(draft.confShowV2 || hasCV1Diag),
          onclick: function () { state.deepConfView = 'compare'; rerender(); }
        }
      ], true));

      var openConfV2 = function () {
        draft.confShowV2 = true;
        if (!draft.confV2) draft.confV2 = draft.confrontation || '';
        state.deepConfView = 'edit';
        state.activeEditorId = 'cwbConfrontationInputV2';
        scheduleDraftSave();
        rerender();
      };

      if (cView === 'diag' && (draft.diag2 || draft.confDiag2)) {
        var cShowVer = state.deepConfDiagVer || (draft.confDiag2 ? 'v2' : 'v1');
        if (cShowVer === 'v2' && !draft.confDiag2) cShowVer = 'v1';
        if (cShowVer === 'v1' && !draft.diag2) cShowVer = 'v2';
        var activeCDiag = cShowVer === 'v2' ? draft.confDiag2 : draft.diag2;
        var cDiag = h('div', { class: 'cwb-pane-flex' });
        if (draft.diag2 && draft.confDiag2) {
          cDiag.appendChild(h('div', { class: 'cwb-diag-ver-bar' }, [
            h('button', {
              type: 'button',
              class: 'btn sm' + (cShowVer === 'v1' ? ' active' : ''),
              text: '一稿诊断',
              onclick: function () { state.deepConfDiagVer = 'v1'; rerender(); }
            }),
            h('button', {
              type: 'button',
              class: 'btn sm' + (cShowVer === 'v2' ? ' active' : ''),
              text: '二稿复评',
              onclick: function () { state.deepConfDiagVer = 'v2'; rerender(); }
            })
          ]));
        }
        cDiag.appendChild(h('div', { class: 'cwb-pane-scroll', 'data-cwb-pane': 'deep:conf:diag:' + cShowVer }, [renderDiagnosisCard(activeCDiag)]));
        cDiag.appendChild(h('div', { class: 'cwb-pane-footer-actions cwb-step-footer' }, [
          !draft.confShowV2 ? h('button', {
            type: 'button',
            class: 'btn primary cwb-btn-start-v2 cwb-flex-grow-btn',
            text: '开启二稿重写 →',
            onclick: openConfV2
          }) : h('button', {
            type: 'button',
            class: 'btn primary cwb-flex-grow-btn',
            text: '回到二稿编辑 →',
            onclick: function () { state.deepConfView = 'edit'; state.activeEditorId = 'cwbConfrontationInputV2'; rerender(); }
          }),
          h('button', {
            type: 'button',
            class: 'btn sm',
            text: draft.confShowV2 ? '对照一稿' : '返回修改反诘作答',
            onclick: function () {
              state.deepConfView = draft.confShowV2 ? 'compare' : 'edit';
              rerender();
            }
          })
        ]));
        confrontationCard.appendChild(cDiag);
      } else if (cView === 'compare') {
        var cCmpScroll = h('div', { class: 'cwb-pane-scroll', 'data-cwb-pane': 'deep:conf:compare' });
        var cEvo = buildCompareEvolutionBar(draft.diag2, draft.confDiag2);
        if (cEvo) cCmpScroll.appendChild(cEvo);
        if (draft.confDiag2) cCmpScroll.appendChild(renderDiagnosisCard(draft.confDiag2));
        cCmpScroll.appendChild(h('div', { class: 'cwb-v1-archive cwb-history' }, [
          h('div', { class: 'cwb-v1-archive-title', text: '一稿反诘底稿（只读归档 · ' + (draft.diag2 && draft.diag2.score ? draft.diag2.score.earned + '分' : '已提交') + '）' }),
          h('div', { class: 'cwb-archive-body', text: draft.confrontation || '（暂无一稿）' })
        ]));
        cCmpScroll.appendChild(h('div', { class: 'cwb-v2-compare-box' }, [
          h('div', { class: 'cwb-v1-archive-title', text: '二稿升格稿（' + (draft.confDiag2 && draft.confDiag2.score ? draft.confDiag2.score.earned + '分' : '编辑中') + '）' }),
          h('div', { class: 'cwb-archive-body', text: draft.confV2 || '（尚未开启二稿重写）' })
        ]));
        confrontationCard.appendChild(h('div', { class: 'cwb-pane-flex' }, [
          cCmpScroll,
          h('div', { class: 'cwb-pane-footer-actions' }, [
            h('button', {
              type: 'button',
              class: 'btn primary sm',
              text: draft.confShowV2 ? '回到二稿编辑 →' : '开启二稿重写 →',
              onclick: openConfV2
            })
          ])
        ]));
      } else if (cView === 'c1_peek' && draft.confShowV2) {
        confrontationCard.appendChild(h('div', { class: 'cwb-pane-flex' }, [
          h('div', { class: 'cwb-v1-archive cwb-history cwb-pane-scroll', 'data-cwb-pane': 'deep:conf:v1_peek' }, [
            h('div', { class: 'cwb-v1-archive-title', text: '一稿反诘底稿（已锁定归档 · ' + (draft.confrontation || '').length + ' 字）' }),
            h('div', { class: 'cwb-archive-body', text: draft.confrontation || '（空）' })
          ]),
          h('div', { class: 'cwb-pane-footer-actions' }, [
            h('button', {
              type: 'button',
              class: 'btn primary sm',
              text: '回到二稿编辑 →',
              onclick: function () { state.deepConfView = 'edit'; state.activeEditorId = 'cwbConfrontationInputV2'; rerender(); }
            })
          ])
        ]));
      } else {
        var cEdit = h('div', { class: 'cwb-pane-flex', 'data-cwb-pane': 'deep:conf:' + (draft.confShowV2 ? 'edit_v2' : 'edit_v1') });
        cEdit.appendChild(h('div', { class: 'cwb-task-prompt cwb-task-prompt-compact', text: dcObj.question || '请展开深度思辨交锋。' }));

        if (draft.confShowV2 && draft.diag2) {
          cEdit.appendChild(buildPrevV1SummaryBar(dItem.id + '-conf', draft.diag2, function () {
            state.deepConfView = 'diag';
            state.deepConfDiagVer = 'v1';
            rerender();
          }));
        }

        var confWrap = h('div', { class: 'cwb-textarea-wrapper cwb-textarea-flex' });
        if (!draft.confShowV2) {
          var cTask1 = 'conf:' + dItem.id;
          var cBusy1 = isEvalBusy(cTask1);
          var confTa1 = h('textarea', {
            id: 'cwbConfrontationInput',
            class: 'cwb-textarea cwb-textarea-confrontation',
            placeholder: '请从因果逻辑与结构辩证关系出发，撰写严密的反驳或分析...',
            value: draft.confrontation || '',
            text: draft.confrontation || '',
            onfocus: function () { state.activeEditorId = 'cwbConfrontationInput'; },
            oninput: function (e) {
              getItemDraft(dItem.id).confrontation = e.target.value;
              scheduleDraftSave();
            }
          });
          confWrap.appendChild(confTa1);
          if (isActive !== false) {
            var cIme1 = createHandwritingImeNode({ variant: 'short', target: confTa1 });
            if (cIme1) confWrap.appendChild(cIme1);
          }
          var cBtns1 = [];
          if (cBusy1) {
            cBtns1.push(h('button', {
              type: 'button',
              class: 'btn sm cwb-btn-cancel-eval',
              text: '取消诊断',
              onclick: function () { cancelEvalTask(cTask1); }
            }));
          }
          if (draft.diag2) {
            cBtns1.push(h('button', {
              type: 'button',
              class: 'btn sm cwb-btn-start-v2',
              text: '开启二稿重写',
              onclick: openConfV2
            }));
          }
          cBtns1.push(h('button', {
            id: 'cwbSubmitConfrontationBtn',
            type: 'button',
            class: 'btn primary sm cwb-btn-submit',
            text: cBusy1 ? 'AI 诊断中...' : '提交 AI 辩证反诘诊断',
            disabled: cBusy1,
            onclick: function () {
              if (!draft.confrontation || draft.confrontation.trim().length === 0) {
                toast('请先输入您的反驳分析再提交诊断');
                return;
              }
              var cTargetId1 = dItem.id;
              runWorkbenchEval(cTask1, {
                slice: confSlice,
                section: 'deep_reading',
                question: confSlice.question,
                studentAnswer: draft.confrontation,
                materialText: matFullText,
                version: 1
              }, function (confDiag) {
                var latestDraft = getItemDraft(cTargetId1);
                latestDraft.diag2 = confDiag;
                if (isCurrentItemMatch('deep_reading', cTargetId1)) {
                  state.deepConfView = 'diag';
                  state.deepConfDiagVer = 'v1';
                }
              }, 'AI 诊断服务异常');
            }
          }));
          confWrap.appendChild(h('div', { class: 'cwb-input-inner-actions' }, [
            h('div', { class: 'cwb-editor-btns' }, cBtns1)
          ]));
        } else {
          var cTask2 = 'conf:' + dItem.id + ':v2';
          var cBusy2 = isEvalBusy(cTask2);
          var confTa2 = h('textarea', {
            id: 'cwbConfrontationInputV2',
            class: 'cwb-textarea cwb-textarea-confrontation cwb-textarea-v2',
            placeholder: '针对一稿逻辑漏洞，重写二稿深化因果辨析与边界防御...',
            value: draft.confV2 || '',
            text: draft.confV2 || '',
            onfocus: function () { state.activeEditorId = 'cwbConfrontationInputV2'; },
            oninput: function (e) {
              getItemDraft(dItem.id).confV2 = e.target.value;
              scheduleDraftSave();
            }
          });
          confWrap.appendChild(confTa2);
          if (isActive !== false) {
            var cIme2 = createHandwritingImeNode({ variant: 'short', target: confTa2 });
            if (cIme2) confWrap.appendChild(cIme2);
          }
          var cBtns2 = [];
          if (cBusy2) {
            cBtns2.push(h('button', {
              type: 'button',
              class: 'btn sm cwb-btn-cancel-eval',
              text: '取消诊断',
              onclick: function () { cancelEvalTask(cTask2); }
            }));
          }
          cBtns2.push(h('button', {
            type: 'button',
            class: 'btn sm',
            text: '对照一稿',
            onclick: function () { state.deepConfView = 'compare'; rerender(); }
          }));
          cBtns2.push(h('button', {
            id: 'cwbSubmitConfrontationBtnV2',
            type: 'button',
            class: 'btn primary sm cwb-btn-submit',
            text: cBusy2 ? '二稿对比复评中...' : '提交二稿对比复评',
            disabled: cBusy2,
            onclick: function () {
              if (!draft.confV2 || draft.confV2.trim().length === 0) {
                toast('二稿内容不可为空');
                return;
              }
              if ((draft.confrontation || '').trim() === draft.confV2.trim()) {
                toast('二稿内容未作修改，请参考 AI 诊断针对性修改后再提交复评');
                return;
              }
              var cTargetId2 = dItem.id;
              runWorkbenchEval(cTask2, {
                slice: confSlice,
                section: 'deep_reading',
                question: confSlice.question,
                studentAnswer: draft.confV2,
                previousDraft: draft.confrontation,
                previousDiagnosis: draft.diag2,
                materialText: matFullText,
                version: 2
              }, function (confDiag2) {
                var latestDraft = getItemDraft(cTargetId2);
                latestDraft.confDiag2 = confDiag2;
                if (isCurrentItemMatch('deep_reading', cTargetId2)) {
                  state.deepConfView = 'diag';
                  state.deepConfDiagVer = 'v2';
                }
              }, '二稿复评异常');
            }
          }));
          confWrap.appendChild(h('div', { class: 'cwb-input-inner-actions' }, [
            h('div', { class: 'cwb-editor-btns' }, cBtns2)
          ]));
        }
        cEdit.appendChild(confWrap);
        confrontationCard.appendChild(cEdit);
      }

      return confrontationCard;
    };

    var buildModelPanel = function () {
      var modelDrawer = h('div', { class: 'cwb-model-drawer cwb-pane-flex' });
      modelDrawer.appendChild(h('button', {
        type: 'button',
        class: 'btn sm cwb-drawer-toggle',
        text: (state.deepModelOpen ? '收起' : '展开') + '标准推演脉络树与满分示范对照（自主对照反思，无剧透灌入）',
        onclick: function () {
          state.deepModelOpen = !state.deepModelOpen;
          rerender();
        }
      }));

      if (state.deepModelOpen) {
        var drawerContent = h('div', { class: 'cwb-drawer-content cwb-pane-scroll', 'data-cwb-pane': 'deep:model' });
        var treeBox = h('div', { class: 'cwb-logic-tree' }, [
          h('h4', { class: 'cwb-tree-title', text: '文章论证核心拓扑脉络树：' + (lcObj.logical_structure_type || '') }),
          h('div', { class: 'cwb-target-box' }, [
            h('span', { class: 'cwb-target-tag', text: '待推翻常识误区：' }),
            doc.createTextNode(lcObj.target_to_overturn || '—')
          ]),
          h('div', { class: 'cwb-thesis-box' }, [
            h('span', { class: 'cwb-thesis-tag', text: '核心破局论点：' }),
            doc.createTextNode(lcObj.core_thesis || '—')
          ]),
          h('div', { class: 'cwb-steps-list' }, (lcObj.reasoning_steps || []).map(function (step) {
            return h('div', { class: 'cwb-logic-step' }, [
              h('div', { class: 'cwb-step-num', text: '第 ' + step.step + ' 步' }),
              h('div', { class: 'cwb-step-body' }, [
                h('div', { text: '核心机制：' + step.mechanism }),
                h('div', { text: '原文依据：' + step.evidence }),
                h('div', { text: '逻辑推论：' + step.deduction })
              ])
            ]);
          }))
        ]);
        drawerContent.appendChild(treeBox);

        var modelDeck = h('div', { class: 'cwb-model-deck' }, [
          h('div', { class: 'cwb-model-box' }, [
            h('h4', { class: 'cwb-model-head', text: '180字高水平费曼概括示范（' + (fsObj.model_summary_word_count || 180) + '字）：' }),
            h('div', { class: 'cwb-model-text', text: fsObj.model_summary || '—' })
          ]),
          h('div', { class: 'cwb-model-box' }, [
            h('h4', { class: 'cwb-model-head', text: '辩证反驳交锋高水平解答示范：' }),
            h('div', { class: 'cwb-model-text', text: dcObj.model_response || '—' }),
            h('div', { class: 'cwb-rubric-mini' }, [
              h('strong', { text: '官方采分要义：' }),
              h('ul', {}, (dcObj.scoring_criteria || []).map(function (c) {
                return h('li', { text: c.point + ' (' + c.score + '分)' });
              }))
            ])
          ])
        ]);
        drawerContent.appendChild(modelDeck);
        modelDrawer.appendChild(drawerContent);
      } else {
        modelDrawer.appendChild(h('div', { class: 'teaching-callout cwb-anti-spoiler-tip' }, [
          h('p', { text: '为保护考场独立推导能力，建议先在「费曼压缩」与「反诘交锋」完成独立作答，再点击上方按钮展开推演脉络树与参考示范。' })
        ]));
      }
      return modelDrawer;
    };

    var feynmanBadge = draft.feynmanDiag2 ? '已复评' : (draft.showV2 ? '二稿' : (draft.diag1 ? '已诊断' : ''));
    var confBadge = draft.diag2 ? '已诊断' : ((draft.confrontation && draft.confrontation.trim()) ? '草稿' : '○');

    rightCol.appendChild(buildTabSet({
      idPrefix: 'cwb-deep-right',
      ariaLabel: '深度阅读右侧任务页签',
      rootClass: 'cwb-right-tabs-root',
      tablistClass: 'cwb-right-tablist cwb-seg-tablist',
      panelsClass: 'cwb-right-tabpanels',
      activeKey: state.deepRightTab,
      onSelect: function (k) { state.deepRightTab = k; rerender(); },
      tabs: [
        { key: 'feynman', label: '费曼压缩', badgeText: feynmanBadge, panelBuilder: buildFeynmanPanel },
        { key: 'confrontation', label: '反诘交锋', badgeText: confBadge, panelBuilder: buildConfrontationPanel },
        { key: 'model', label: '脉络与示范', panelBuilder: buildModelPanel }
      ]
    }));

    shell.appendChild(rightCol);
    view.appendChild(renderMobilePaneToggle());
    view.appendChild(shell);
    return view;
  }

  /* ---------------- 板块 2：高考作文三栏方格答题卡引擎 ---------------- */

  var ESSAY_COLS_PER_ROW = 15;
  var ESSAY_ROWS_PER_COL = 25;

  function layoutEssayGrid(titleStr, bodyStr) {
    // 标准三栏高考作文答题卡：题目横线在方格区上方，方格第 1 行第 1 格起即正文
    // 每栏 25 行 × 每行 15 格（三栏共 75 行 = 1125 格，第 800 格落在第 3 栏第 4 行第 5 格）
    var actualBody = (arguments.length === 1) ? titleStr : bodyStr;
    var COLS_PER_ROW = ESSAY_COLS_PER_ROW;
    var ROWS_PER_COL = ESSAY_ROWS_PER_COL;
    var MIN_ROWS = ROWS_PER_COL * 3;
    var rows = [];

    // 正文排格（从第 1 行开始，段落首行自动空两格 + 标点避头尾）
    var text = String(actualBody || '').replace(/\r\n/g, '\n');
    var paraStarts = [];
    var pos = 0;
    var parts = text.split('\n');
    for (var pi = 0; pi < parts.length; pi++) {
      paraStarts.push({ text: parts[pi], start: pos, end: pos + parts[pi].length });
      pos += parts[pi].length + 1;
    }

    for (var p = 0; p < paraStarts.length; p++) {
      var pInfo = paraStarts[p];
      var pStr = pInfo.text;
      var curRowCells = [];

      // 段首空两格（若用户输入已有两个全角/半角空格则不再重复补）
      var hasIndent = /^(\u3000\u3000|  )/.test(pStr);
      if (!hasIndent) {
        curRowCells.push({ ch: '', isIndent: true, charIdx: pInfo.start, charEnd: pInfo.start });
        curRowCells.push({ ch: '', isIndent: true, charIdx: pInfo.start, charEnd: pInfo.start });
      }

      if (pStr.length === 0) {
        while (curRowCells.length < COLS_PER_ROW) {
          curRowCells.push({ ch: '', charIdx: pInfo.start, charEnd: pInfo.start, trailing: true });
        }
        rows.push({ rowNum: rows.length + 1, cells: curRowCells, paraIndex: p });
        continue;
      }

      for (var ci = 0; ci < pStr.length; ci++) {
        var ch = pStr.charAt(ci);
        var absIdx = pInfo.start + ci;
        var isKinsoku = PUNCT_KINSOKU.indexOf(ch) >= 0;

        if (curRowCells.length === 0 && isKinsoku && rows.length > 0) {
          var prevRow = rows[rows.length - 1];
          if (prevRow.paraIndex === p && prevRow.cells.length === COLS_PER_ROW) {
            var lastCell = prevRow.cells[COLS_PER_ROW - 1];
            lastCell.kinsoku = (lastCell.kinsoku || '') + ch;
            lastCell.charEnd = absIdx + 1;
            continue;
          }
        }

        curRowCells.push({
          ch: ch === '　' ? '' : ch,
          charIdx: absIdx,
          charEnd: absIdx + 1
        });

        if (curRowCells.length === COLS_PER_ROW) {
          rows.push({ rowNum: rows.length + 1, cells: curRowCells, paraIndex: p });
          curRowCells = [];
        }
      }

      if (curRowCells.length > 0) {
        while (curRowCells.length < COLS_PER_ROW) {
          curRowCells.push({ ch: '', charIdx: pInfo.end, charEnd: pInfo.end, trailing: true });
        }
        rows.push({ rowNum: rows.length + 1, cells: curRowCells, paraIndex: p });
      }
    }

    // 至少铺满 3 栏 × 25 行 = 75 行（1125 格），超出后按 25 行（一栏）扩展
    var totalRows = Math.max(MIN_ROWS, Math.ceil(rows.length / ROWS_PER_COL) * ROWS_PER_COL);
    var endLen = text.length;
    while (rows.length < totalRows) {
      var emptyRow = [];
      for (var ec = 0; ec < COLS_PER_ROW; ec++) {
        emptyRow.push({ ch: '', charIdx: endLen, charEnd: endLen, trailing: true });
      }
      rows.push({ rowNum: rows.length + 1, cells: emptyRow });
    }

    return rows;
  }

  function formatTimer(sec) {
    var s = Math.max(0, Math.floor(sec || 0));
    var mm = ('0' + Math.floor(s / 60)).slice(-2);
    var ss = ('0' + (s % 60)).slice(-2);
    return mm + ':' + ss;
  }

  function getEssayTimerSeconds() {
    if (!state.essayTimerRunning || !state.essayTimerStartedAt) return state.essayTimerElapsed;
    return state.essayTimerElapsed + Math.floor((Date.now() - state.essayTimerStartedAt) / 1000);
  }

  function syncEssayTimerLoop() {
    var doc = getDoc();
    if (essayTimerHandle && typeof global.clearInterval === 'function') {
      global.clearInterval(essayTimerHandle);
      essayTimerHandle = null;
    }
    if (state.currentSection !== 'writing' && state.currentSection !== 'logic_writing') return;
    if (!state.essayTimerRunning) return;
    if (!isWorkbenchPageActive()) return;
    if (!doc || typeof doc.getElementById !== 'function' || typeof global.setInterval !== 'function') return;
    if (!doc.getElementById('cwbEssayTimerText')) return;
    essayTimerHandle = global.setInterval(function () {
      if (!isWorkbenchPageActive() || (state.currentSection !== 'writing' && state.currentSection !== 'logic_writing')) {
        if (typeof global.clearInterval === 'function') global.clearInterval(essayTimerHandle);
        essayTimerHandle = null;
        return;
      }
      var el = doc.getElementById('cwbEssayTimerText');
      if (!el) {
        if (typeof global.clearInterval === 'function') global.clearInterval(essayTimerHandle);
        essayTimerHandle = null;
        return;
      }
      el.textContent = '计时 ' + formatTimer(getEssayTimerSeconds());
    }, 1000);
  }

  function findActiveGridPos(rows, cursorIdx) {
    var bestRow = 0;
    var bestCol = 2;
    var foundExact = false;
    for (var r = 0; r < rows.length; r++) {
      var cells = rows[r].cells;
      for (var c = 0; c < cells.length; c++) {
        var cell = cells[c];
        if (cell.charIdx == null) continue;
        if (!cell.trailing && cursorIdx >= cell.charIdx && cursorIdx < cell.charEnd) {
          return { rowIdx: r, colIdx: c, rowNum: rows[r].rowNum };
        }
        if (cell.trailing && cursorIdx === cell.charIdx && !foundExact) {
          bestRow = r;
          bestCol = c;
          foundExact = true;
        }
      }
    }
    return { rowIdx: bestRow, colIdx: bestCol, rowNum: rows[bestRow] ? rows[bestRow].rowNum : 1 };
  }

  function renderEssayGridInto(containerEl, titleStr, bodyStr, cursorIdx, isReadonly, textareaEl) {
    var doc = getDoc();
    if (!containerEl) return;
    var bodyVal = String(bodyStr || '');
    var titleVal = String(titleStr || '');
    var bodyLen = bodyVal.length;
    var sig = bodyVal + '\u0000' + String(cursorIdx) + '\u0000' + titleVal + '\u0000' + (isReadonly ? '1' : '0');
    containerEl._cwbGridState = {
      titleStr: titleVal,
      bodyStr: bodyVal,
      bodyLen: bodyLen,
      isReadonly: !!isReadonly,
      textareaEl: textareaEl
    };
    if (!containerEl._cwbClickBound && typeof containerEl.addEventListener === 'function') {
      containerEl._cwbClickBound = true;
      containerEl.addEventListener('click', function (ev) {
        var st = containerEl._cwbGridState;
        if (!st || st.isReadonly || !st.textareaEl) return;
        var tgt = ev && ev.target;
        var cellEl = null;
        if (tgt) {
          if (typeof tgt.closest === 'function') {
            cellEl = tgt.closest('.cwb-sheet-cell');
          } else {
            var cur = tgt;
            while (cur && cur !== containerEl) {
              if (cur.classList && typeof cur.classList.contains === 'function' && cur.classList.contains('cwb-sheet-cell')) {
                cellEl = cur;
                break;
              }
              cur = cur.parentNode;
            }
          }
        }
        if (!cellEl) return;
        var rawIdx = typeof cellEl.getAttribute === 'function' ? cellEl.getAttribute('data-char-idx') : null;
        var parsedIdx = (rawIdx != null && rawIdx !== '') ? parseInt(rawIdx, 10) : NaN;
        var targetIdx = !isNaN(parsedIdx) ? parsedIdx : st.bodyLen;
        var ta = st.textareaEl;
        if (typeof ta.focus === 'function') ta.focus();
        if (typeof ta.setSelectionRange === 'function') {
          ta.setSelectionRange(targetIdx, targetIdx);
        }
        renderEssayGridInto(containerEl, st.titleStr, st.bodyStr, targetIdx, st.isReadonly, ta);
      });
    }
    if (containerEl._cwbGridSig === sig && containerEl.firstChild) {
      return;
    }
    containerEl._cwbGridSig = sig;
    var prevScrollTop = containerEl.scrollTop || 0;
    var prevScrollLeft = containerEl.scrollLeft || 0;
    while (containerEl.firstChild) containerEl.removeChild(containerEl.firstChild);

    var COLS_PER_ROW = ESSAY_COLS_PER_ROW;
    var ROWS_PER_COL = ESSAY_ROWS_PER_COL;
    var rows = layoutEssayGrid(bodyVal);
    var activePos = isReadonly ? { rowIdx: -1, colIdx: -1, rowNum: 0 } : findActiveGridPos(rows, cursorIdx);
    var row800 = Math.ceil(800 / COLS_PER_ROW); // 54 (第 3 栏第 4 行第 5 格为第 800 格)

    // 标准三栏排版：每栏 25 行 × 15 格（第 1 栏 1–375 格，第 2 栏 376–750 格，第 3 栏 751–1125+ 格）
    var colSlices = [
      { title: '第一栏（1—375 格）', rows: rows.slice(0, ROWS_PER_COL) },
      { title: '第二栏（376—750 格）', rows: rows.slice(ROWS_PER_COL, ROWS_PER_COL * 2) },
      { title: '第三栏（751—' + (rows.length * COLS_PER_ROW) + ' 格）', rows: rows.slice(ROWS_PER_COL * 2), isThird: true }
    ];

    for (var ci = 0; ci < colSlices.length; ci++) {
      var colMeta = colSlices[ci];
      var colEl = h('div', { class: 'cwb-sheet-col' + (colMeta.isThird ? ' is-third' : '') });
      colEl.appendChild(h('div', { class: 'cwb-sheet-col-head' }, [
        h('span', { class: 'cwb-sheet-col-title', text: colMeta.title }),
        colMeta.isThird ? h('span', { class: 'cwb-sheet-target-note', text: '▲ 800 字线在第 4 行' }) : null
      ]));

      var gridBody = h('div', { class: 'cwb-sheet-col-rows' });
      for (var ri = 0; ri < colMeta.rows.length; ri++) {
        var rObj = colMeta.rows[ri];
        var globalRowIdx = rObj.rowNum - 1;
        var isRowActive = !isReadonly && globalRowIdx === activePos.rowIdx;
        var isRow800 = rObj.rowNum === row800;
        var rowStartCell = (rObj.rowNum - 1) * COLS_PER_ROW + 1;
        var rowEndCell = rObj.rowNum * COLS_PER_ROW;
        var rowHasMark = false;
        for (var mc = rowStartCell; mc <= rowEndCell; mc++) {
          if (mc % 200 === 0) { rowHasMark = true; break; }
        }

        var rowWrap = h('div', {
          class: 'cwb-sheet-row-wrap' + (isRowActive ? ' is-active-row' : '') + (isRow800 ? ' is-row-800' : '') + (rowHasMark ? ' has-mark' : '')
        });
        var rowGrid = h('div', { class: 'cwb-sheet-row' });

        for (var k = 0; k < rObj.cells.length; k++) {
          var cell = rObj.cells[k];
          var globalCellNum = (rObj.rowNum - 1) * COLS_PER_ROW + k + 1;
          var isActCell = isRowActive && k === activePos.colIdx;
          var isCell800 = globalCellNum === 800;
          var cellCls = 'cwb-sheet-cell' +
            (isActCell ? ' is-cursor' : '') +
            (isCell800 ? ' is-cell-800' : '');
          var cellChildren = [];
          if (cell.ch) cellChildren.push(h('span', { class: 'cwb-cell-ch', text: cell.ch }));
          if (cell.kinsoku) cellChildren.push(h('span', { class: 'cwb-cell-kinsoku', text: cell.kinsoku }));
          if (isActCell) cellChildren.push(h('span', { class: 'cwb-cell-caret' }));

          // 真实高考答题卡风格：在对应第 200/400/600/800/1000 格正下方印小字角标
          if (globalCellNum % 200 === 0) {
            var markText = isCell800 ? '▲800字' : ('▲' + globalCellNum + '字');
            var reachedMark = bodyLen >= globalCellNum;
            cellChildren.push(h('span', {
              class: 'cwb-cell-mark' +
                (isCell800 ? ' is-800' : ' is-major') +
                (reachedMark ? ' is-pass' : ''),
              text: markText
            }));
          }

          var cellEl = h('div', {
            class: cellCls,
            'data-char-idx': cell.charIdx != null ? String(cell.charIdx) : null
          }, cellChildren);
          rowGrid.appendChild(cellEl);
        }
        rowWrap.appendChild(rowGrid);
        gridBody.appendChild(rowWrap);
      }

      colEl.appendChild(gridBody);
      containerEl.appendChild(colEl);
    }

    // Update live row distance pill if present
    if (doc && typeof doc.getElementById === 'function') {
      var distEl = doc.getElementById('cwbSheetDistBadge');
      if (distEl && activePos.rowNum > 0) {
        var diffRows = row800 - activePos.rowNum;
        if (bodyLen >= 800) distEl.textContent = '第 ' + activePos.rowNum + ' 行 · 已达 800 字';
        else if (diffRows > 0) distEl.textContent = '第 ' + activePos.rowNum + ' 行 · 距 800 字线（第 ' + row800 + ' 行）还差 ' + diffRows + ' 行';
        else distEl.textContent = '第 ' + activePos.rowNum + ' 行（800 字标线所在行）';
      }
    }
    containerEl.scrollTop = prevScrollTop;
    containerEl.scrollLeft = prevScrollLeft;

    // 让同步隐藏输入框紧贴当前激活方格，使中文 IME 候选窗就近弹出
    if (textareaEl && textareaEl.classList && textareaEl.classList.contains('cwb-sheet-sync-ta')) {
      var positionSyncTa = function () {
        if (textareaEl.isConnected === false || containerEl.isConnected === false) return;
        var host = textareaEl.parentNode;
        var curCell = typeof containerEl.querySelector === 'function' ? containerEl.querySelector('.cwb-sheet-cell.is-cursor') : null;
        if (!host || !curCell || typeof curCell.getBoundingClientRect !== 'function' || typeof host.getBoundingClientRect !== 'function') return;
        var hr = host.getBoundingClientRect();
        var cr = curCell.getBoundingClientRect();
        if (!hr || !cr || (cr.width === 0 && cr.height === 0)) return;
        var topPos = Math.max(0, Math.round(cr.bottom - hr.top));
        var leftPos = Math.max(0, Math.round(cr.left - hr.left));
        textareaEl.style.top = topPos + 'px';
        textareaEl.style.left = leftPos + 'px';
        textareaEl.style.bottom = 'auto';
      };
      if (typeof global.requestAnimationFrame === 'function') global.requestAnimationFrame(positionSyncTa);
      else if (typeof global.setTimeout === 'function') global.setTimeout(positionSyncTa, 0);
    }
  }

  function renderEssayDrawerOverlay(curPrompt) {
    if (!state.essayDrawer) return null;
    var sc = curPrompt.four_step_scaffold || {};
    var modelEssayObj = curPrompt.model_essay || {};
    var bodyNodes = [];
    var titleText = '';

    if (state.essayDrawer === 'material') {
      titleText = curPrompt.title + ' · 审题材料与核心张力';
      bodyNodes.push(h('blockquote', { class: 'cwb-essay-material-text', text: curPrompt.material }));
      if (curPrompt.task_instruction) {
        bodyNodes.push(h('div', { class: 'cwb-essay-instruction', text: curPrompt.task_instruction }));
      }
      bodyNodes.push(h('div', { class: 'cwb-essay-tension' }, [
        h('strong', { text: '核心思维张力：' }),
        getDoc().createTextNode(curPrompt.core_tension || '—')
      ]));
      bodyNodes.push(h('div', { class: 'cwb-essay-framing' }, [
        h('strong', { text: '概念精准框定：' }),
        getDoc().createTextNode(curPrompt.concept_framing || '—')
      ]));
    } else if (state.essayDrawer === 'scaffold') {
      titleText = '起承转合四步结构支架与思辨视角';
      var angles = curPrompt.dialectic_angles || [];
      if (angles.length > 0) {
        bodyNodes.push(h('div', { class: 'cwb-meta-popover-tags' }, angles.map(function (ag) {
          return h('span', { class: 'badge cwb-competency-pill', text: ag });
        })));
      }
      bodyNodes.push(h('div', { class: 'cwb-four-step-scaffold' }, [
        h('div', { class: 'cwb-scaffold-head' }, [
          h('h3', { class: 'cwb-deck-title', text: '起承转合四步结构支架（字数与立意指引）' }),
          h('button', {
            type: 'button',
            class: 'btn sm cwb-scaffold-toggle',
            'aria-expanded': state.scaffoldOpen ? 'true' : 'false',
            text: state.scaffoldOpen ? '收起四步支架' : '展开四步支架',
            onclick: function () { state.scaffoldOpen = !state.scaffoldOpen; rerender(); }
          })
        ]),
        h('div', { class: 'cwb-scaffold-steps', hidden: !state.scaffoldOpen }, [
          h('div', { class: 'cwb-scaffold-step' }, [h('strong', { text: '【起】破题立意：' }), getDoc().createTextNode(sc.qi_introduction || '—')]),
          h('div', { class: 'cwb-scaffold-step' }, [h('strong', { text: '【承】机理深挖：' }), getDoc().createTextNode(sc.cheng_elaboration || '—')]),
          h('div', { class: 'cwb-scaffold-step' }, [h('strong', { text: '【转】钢人论证：' }), getDoc().createTextNode(sc.zhuan_steelmanning || '—')]),
          h('div', { class: 'cwb-scaffold-step' }, [h('strong', { text: '【合】收束现实：' }), getDoc().createTextNode(sc.he_resolution || '—')])
        ]),
        h('div', { class: 'cwb-scaffold-cross-track' }, [
          h('span', { class: 'cwb-scaffold-cross-hint', text: '想系统补强概念界定、因果链、病句与篇章衔接基础规则？' }),
          buildCrossTrackLessonBtn('cwb-drawer-cross-btn')
        ])
      ]));
    } else if (state.essayDrawer === 'model') {
      titleText = '满分思辨范文对照与高考 60 分四维量表';
      bodyNodes.push(h('button', {
        type: 'button',
        class: 'btn sm cwb-drawer-toggle',
        text: (state.essayModelOpen ? '收起' : '展开') + '900 字准学术范文对照与 60 分四维量表',
        onclick: function () { state.essayModelOpen = !state.essayModelOpen; rerender(); }
      }));
      if (state.essayModelOpen) {
        bodyNodes.push(h('div', { class: 'cwb-model-essay-box' }, [
          h('h4', { class: 'cwb-model-essay-title', text: '示范全文：《' + (modelEssayObj.title || '满分思辨范文') + '》（' + (modelEssayObj.word_count || 900) + '字）' }),
          h('div', { class: 'cwb-model-essay-body', text: modelEssayObj.content || '' })
        ]));
      }
      bodyNodes.push(h('div', { class: 'cwb-rubric-table-box' }, [
        h('h4', { class: 'cwb-deck-title', text: '高考 60 分四维评价量表细则' }),
        h('table', { class: 'cwb-matrix-table' }, [
          h('thead', {}, [
            h('tr', {}, [h('th', { text: '维度' }), h('th', { text: '分值' }), h('th', { text: '采分与扣分细则' })])
          ]),
          h('tbody', {}, (curPrompt.scoring_rubric ? curPrompt.scoring_rubric.dimensions : []).map(function (d) {
            return h('tr', {}, [h('td', { text: d.name }), h('td', { text: d.score + '分' }), h('td', { text: d.criteria })]);
          }))
        ])
      ]));
    }

    return h('div', {
      class: 'cwb-essay-drawer-card card',
      role: 'dialog',
      'aria-label': titleText
    }, [
      h('div', { class: 'cwb-popover-head' }, [
        h('strong', { class: 'cwb-popover-title', text: titleText }),
        h('button', {
          type: 'button',
          class: 'btn sm cwb-btn-close-sm',
          text: '关闭 (Esc)',
          onclick: function () { state.essayDrawer = null; rerender(); }
        })
      ]),
      h('div', { class: 'cwb-essay-drawer-scroll' }, bodyNodes)
    ]);
  }

  function renderEssaySheetView(curPrompt, draft, essayPrompts, selectEssay) {
    var doc = getDoc();
    var curIdx = 0;
    for (var i = 0; i < essayPrompts.length; i++) {
      if (essayPrompts[i].id === curPrompt.id) { curIdx = i; break; }
    }
    var hasPrev = essayPrompts.length > 1 && curIdx > 0;
    var hasNext = essayPrompts.length > 1 && curIdx < essayPrompts.length - 1;

    var granularity = getEssayGranularity(draft);
    var isSkeleton = granularity === 'skeleton';
    var essayText = draft.v1 || '';
    var essayLen = essayText.length;
    var v2Len = (draft.v2 || '').length;
    var wTask1 = 'writing:' + curPrompt.id;
    var wTask2 = 'writing:' + curPrompt.id + ':v2';
    var v1Locked = !!(draft.diag1 && !isEvalBusy(wTask1));
    var titleDisabled = !!(v1Locked && !draft.showV2);
    var essayTitleVal = (draft.title != null && draft.title !== '') ? draft.title : (draft.essayTitle != null ? draft.essayTitle : '');

    var openEssayV2 = function () {
      var liveD = getItemDraft(curPrompt.id);
      var liveT = (liveD.title != null && liveD.title !== '') ? liveD.title : (liveD.essayTitle != null ? liveD.essayTitle : '');
      if (liveD.v1Title == null) liveD.v1Title = liveT;
      liveD.showV2 = true;
      if (!liveD.v2) liveD.v2 = liveD.v1;
      state.essayRightView = 'edit';
      scheduleDraftSave();
      rerender();
    };

    var rubricDims = (curPrompt.scoring_rubric && Array.isArray(curPrompt.scoring_rubric.dimensions))
      ? curPrompt.scoring_rubric.dimensions : [];
    var essaySlice = buildEvalSlice(curPrompt.id, {
      id: curPrompt.id,
      type: 'writing',
      section: 'writing',
      writingGranularity: granularity,
      source: curPrompt.exam_source || '高考思辨大作文',
      title: curPrompt.title,
      materialParagraphs: [{ index: 1, text: curPrompt.material || '' }],
      questionId: curPrompt.id + '-Q',
      stem: curPrompt.material || curPrompt.title,
      maxScore: 60,
      rubric: rubricDims.map(function (d) {
        return { point: d.name + '（' + (d.score || 15) + '分）', standard: d.criteria || d.name, score: d.score || 15 };
      })
    });
    essaySlice.writingGranularity = granularity;

    var hasEDiag = !!(draft.diag1 || draft.diag2);
    var eView = state.essayRightView;
    if (eView === 'diag' && !hasEDiag) eView = 'edit';
    if (eView === 'compare' && !(draft.showV2 || draft.diag1)) eView = 'edit';

    var activeStep = 's1';
    if (eView === 'diag') activeStep = 's2';
    else if (eView === 'compare') activeStep = 's4';
    else if (eView === 's1_peek') activeStep = 's1';
    else if (draft.showV2) activeStep = 's3';

    var shell = h('div', { class: 'cwb-essay-shell' + (isSkeleton ? ' is-skeleton-granularity' : '') });

    // 1. 作文顶栏控制条：双粒度写作切换（800 字考场全篇 | 骨架与核心段微练）+ 题目切换 + 抽屉 + 跨轨深链
    var modeSwitch = h('div', { class: 'cwb-segmented-switch cwb-granularity-switch', role: 'group', 'aria-label': '写作训练粒度切换' }, [
      h('button', {
        type: 'button',
        class: 'btn sm cwb-granularity-btn' + (!isSkeleton ? ' active' : ''),
        'data-granularity': 'full',
        'aria-pressed': !isSkeleton ? 'true' : 'false',
        text: '800 字考场全篇',
        onclick: function () {
          if (!isSkeleton) return;
          draft.granularity = 'full';
          state.essayGranularity = 'full';
          scheduleDraftSave();
          updateTopbarTitles();
          rerender();
        }
      }),
      h('button', {
        type: 'button',
        class: 'btn sm cwb-granularity-btn' + (isSkeleton ? ' active' : ''),
        'data-granularity': 'skeleton',
        'aria-pressed': isSkeleton ? 'true' : 'false',
        text: '骨架与核心段微练',
        onclick: function () {
          if (isSkeleton) return;
          draft.granularity = 'skeleton';
          state.essayGranularity = 'skeleton';
          scheduleDraftSave();
          updateTopbarTitles();
          rerender();
        }
      })
    ]);

    var promptNav = h('div', { class: 'cwb-essay-prompt-nav' }, [
      h('button', {
        type: 'button',
        class: 'btn sm',
        disabled: !hasPrev,
        text: '‹',
        title: '上一道作文题',
        onclick: function () { if (hasPrev) selectEssay(essayPrompts[curIdx - 1]); }
      }),
      h('button', {
        id: 'cwbDirTrigger',
        type: 'button',
        class: 'btn sm cwb-dir-trigger' + (state.dirOpen ? ' active' : ''),
        'aria-expanded': state.dirOpen ? 'true' : 'false',
        onclick: function () { state.dirOpen = !state.dirOpen; rerender(); }
      }, [
        h('span', { class: 'cwb-dir-trigger-text', text: curPrompt.title }),
        h('span', { class: 'cwb-dir-counter', text: (curIdx + 1) + '/' + essayPrompts.length }),
        h('span', { class: 'cwb-dir-chevron', text: state.dirOpen ? '▴' : '▾' })
      ]),
      h('button', {
        type: 'button',
        class: 'btn sm',
        disabled: !hasNext,
        text: '›',
        title: '下一道作文题',
        onclick: function () { if (hasNext) selectEssay(essayPrompts[curIdx + 1]); }
      })
    ]);

    var drawerBtns = h('div', { class: 'cwb-essay-drawer-btns' }, [
      h('button', {
        type: 'button',
        class: 'btn sm cwb-essay-drawer-btn is-material' + (state.essayDrawer === 'material' ? ' active' : ''),
        text: '审题材料 ▾',
        onclick: function () {
          state.essayDrawer = (state.essayDrawer === 'material' ? null : 'material');
          rerender();
        }
      }),
      h('button', {
        type: 'button',
        class: 'btn sm cwb-essay-drawer-btn' + (state.essayDrawer === 'scaffold' ? ' active' : ''),
        text: '思辨支架 ' + ((curPrompt.dialectic_angles || []).length || 4),
        onclick: function () {
          state.essayDrawer = (state.essayDrawer === 'scaffold' ? null : 'scaffold');
          rerender();
        }
      }),
      h('button', {
        type: 'button',
        class: 'btn sm cwb-essay-drawer-btn' + (state.essayDrawer === 'model' ? ' active' : ''),
        text: '范文与量表',
        onclick: function () {
          state.essayDrawer = (state.essayDrawer === 'model' ? null : 'model');
          rerender();
        }
      })
    ]);

    var compactStepper = renderFlowStepper([
      {
        key: 's1',
        label: '一稿答题卡',
        state: activeStep === 's1' ? 'active' : ((draft.diag1 || draft.showV2) ? 'done' : 'todo'),
        disabled: false,
        onclick: function () { state.essayRightView = draft.showV2 ? 's1_peek' : 'edit'; rerender(); }
      },
      {
        key: 's2',
        label: 'AI 批改',
        state: activeStep === 's2' ? 'active' : (draft.diag1 ? (draft.showV2 ? 'done' : 'todo') : 'todo'),
        disabled: !hasEDiag,
        onclick: function () { state.essayRightView = 'diag'; state.essayDiagVer = 'v1'; rerender(); }
      },
      {
        key: 's3',
        label: '二稿升格',
        state: activeStep === 's3' ? 'active' : (draft.diag2 ? 'done' : 'todo'),
        disabled: !draft.showV2 && !draft.diag1,
        onclick: function () {
          if (!draft.showV2 && draft.diag1) {
            openEssayV2();
            return;
          }
          state.essayRightView = 'edit';
          rerender();
        }
      },
      {
        key: 's4',
        label: '对照',
        state: activeStep === 's4' ? 'active' : (draft.diag2 ? 'done' : 'todo'),
        disabled: !(draft.showV2 || draft.diag1),
        onclick: function () { state.essayRightView = 'compare'; rerender(); }
      }
    ], true);

    var submitEssayV1 = function () {
      var curD = getItemDraft(curPrompt.id);
      var snapV1 = curD.v1 || '';
      if (!snapV1 || snapV1.trim().length === 0) {
        toast('请先输入作答内容（作文正文）再提交诊断');
        return;
      }
      var snapTitle = (curD.title != null && curD.title !== '') ? curD.title : (curD.essayTitle || '');
      var snapGran = getEssayGranularity(curD);
      var snapRev = curD.v1Rev || 0;
      var targetEssayId1 = curPrompt.id;
      runWorkbenchEval(wTask1, {
        slice: essaySlice,
        section: 'writing',
        writingGranularity: snapGran,
        question: essaySlice.question,
        studentAnswer: (snapTitle ? '【自拟标题】：' + snapTitle + '\n\n' : '') + snapV1,
        materialText: curPrompt.material || '',
        version: 1
      }, function (eDiag1) {
        var latestDraft = getItemDraft(targetEssayId1);
        var curTitle = (latestDraft.title != null && latestDraft.title !== '') ? latestDraft.title : (latestDraft.essayTitle || '');
        if ((latestDraft.v1Rev || 0) !== snapRev || (latestDraft.v1 || '') !== snapV1 || curTitle !== snapTitle || getEssayGranularity(latestDraft) !== snapGran) {
          latestDraft.staleDiag1 = { rev: snapRev, diag: eDiag1, at: new Date().toISOString() };
          toast('作文在诊断期间已修改，旧版诊断未锁定新稿，请重新提交诊断');
          return;
        }
        latestDraft.diag1 = eDiag1;
        latestDraft.diag1Rev = snapRev;
        latestDraft.v1Title = snapTitle;
        if (isCurrentItemMatch('writing', targetEssayId1)) {
          state.essayRightView = 'diag';
          state.essayDiagVer = 'v1';
        }
      }, 'AI 批改服务异常');
    };

    var submitEssayV2 = function () {
      var curD = getItemDraft(curPrompt.id);
      var snapV2 = curD.v2 || '';
      var snapV1 = curD.v1 || '';
      if (!snapV2 || snapV2.trim().length === 0) {
        toast('二稿内容不可为空');
        return;
      }
      if (snapV1.trim() === snapV2.trim()) {
        toast('二稿内容未作修改，请参考 AI 诊断针对性修改后再提交复评');
        return;
      }
      var snapTitle = (curD.title != null && curD.title !== '') ? curD.title : (curD.essayTitle || '');
      var prevTitle = (curD.v1Title != null) ? curD.v1Title : snapTitle;
      var snapGran = getEssayGranularity(curD);
      var snapV2Rev = curD.v2Rev || 0;
      var snapV1Rev = curD.v1Rev || 0;
      var targetEssayId2 = curPrompt.id;
      runWorkbenchEval(wTask2, {
        slice: essaySlice,
        section: 'writing',
        writingGranularity: snapGran,
        question: essaySlice.question,
        studentAnswer: (snapTitle ? '【自拟标题】：' + snapTitle + '\n\n' : '') + snapV2,
        previousDraft: (prevTitle ? '【自拟标题】：' + prevTitle + '\n\n' : '') + snapV1,
        previousDiagnosis: curD.diag1,
        materialText: curPrompt.material || '',
        version: 2
      }, function (eDiag2) {
        var latestDraft = getItemDraft(targetEssayId2);
        var curTitle = (latestDraft.title != null && latestDraft.title !== '') ? latestDraft.title : (latestDraft.essayTitle || '');
        if ((latestDraft.v2Rev || 0) !== snapV2Rev || (latestDraft.v2 || '') !== snapV2 || (latestDraft.v1Rev || 0) !== snapV1Rev || curTitle !== snapTitle) {
          latestDraft.staleDiag2 = { rev: snapV2Rev, diag: eDiag2, at: new Date().toISOString() };
          toast('二稿在复评期间已修改，旧版复评未覆盖新稿，请重新提交复评');
          return;
        }
        latestDraft.diag2 = eDiag2;
        latestDraft.diag2Rev = snapV2Rev;
        if (isCurrentItemMatch('writing', targetEssayId2)) {
          state.essayRightView = 'diag';
          state.essayDiagVer = 'v2';
        }
      }, '二稿复评异常');
    };

    var toolbar = h('div', { class: 'cwb-essay-toolbar' }, [
      h('div', { class: 'cwb-essay-toolbar-left' }, [modeSwitch, promptNav, drawerBtns]),
      h('div', { class: 'cwb-essay-toolbar-right' }, [
        compactStepper,
        (activeStep === 's2' && !draft.showV2 && draft.diag1) ? h('button', {
          type: 'button',
          class: 'btn primary sm cwb-btn-start-v2',
          text: '开启二稿升格 →',
          onclick: openEssayV2
        }) : null,
        buildCrossTrackLessonBtn('cwb-toolbar-cross-btn')
      ])
    ]);

    // Prompt popover when dirOpen
    if (state.dirOpen) {
      toolbar.appendChild(h('div', {
        id: 'cwbDirPanel',
        role: 'dialog',
        'aria-label': '作文题目切换目录',
        class: 'cwb-dir-popover card'
      }, [
        h('div', { class: 'cwb-popover-head' }, [
          h('strong', { class: 'cwb-popover-title', text: '高考思辨作文命题' }),
          h('button', {
            type: 'button',
            class: 'btn sm cwb-btn-close-sm',
            text: '关闭',
            onclick: function () { state.dirOpen = false; rerender(); }
          })
        ]),
        h('div', { class: 'cwb-dir-scroll' }, [
          h('div', { class: 'cwb-dir-group' }, [
            h('div', { class: 'cwb-dir-group-title', text: '高考思辨作文题（' + essayPrompts.length + '）' }),
            h('div', { class: 'cwb-dir-group-list' }, essayPrompts.map(function (ep) {
              var est = getItemStatus('writing', ep);
              return h('button', {
                type: 'button',
                class: 'btn cwb-dir-item-btn' + (ep.id === curPrompt.id ? ' active' : ''),
                'data-item-id': ep.id,
                onclick: function () { selectEssay(ep); }
              }, [
                h('span', { class: 'cwb-dir-item-main', text: ep.title }),
                h('span', { class: 'cwb-dir-item-sub', text: (ep.exam_source || '高考思辨大作文') + ' · ' + est.subText })
              ]);
            }))
          ])
        ])
      ]));
    }

    var drawerCard = renderEssayDrawerOverlay(curPrompt);
    if (drawerCard) toolbar.appendChild(drawerCard);
    shell.appendChild(toolbar);

    // 2. 主体答题卡容器
    var sheetCard = h('div', { class: 'cwb-exam-sheet' });
    var sheetFrame = h('div', { class: 'cwb-sheet-frame' });

    // 答题卡题头（四、写作 + 题目横线 #cwbEssayTitle + 字数 + 考场计时）
    var curBodyLen = draft.showV2 ? v2Len : essayLen;
    var sheetHeader = h('div', { class: 'cwb-sheet-header' }, [
      h('div', { class: 'cwb-sheet-title-mark' }, [
        h('span', { class: 'cwb-sheet-red-bar' }),
        h('span', { class: 'cwb-sheet-q-label', text: isSkeleton ? '四、写作 · 骨架微练' : '四、写作（60 分）' })
      ]),
      h('div', { class: 'cwb-sheet-title-bar' }, [
        h('span', { class: 'cwb-sheet-title-label', text: '题目：' }),
        h('input', {
          id: 'cwbEssayTitle',
          class: 'cwb-input-title cwb-essay-title-input',
          placeholder: isSkeleton ? '输入自拟标题（骨架微练必写）...' : '输入自拟标题（空标题扣 2 分）...',
          value: essayTitleVal,
          disabled: titleDisabled,
          oninput: function (e) {
            var val = (e && e.target && e.target.value != null) ? e.target.value : (e && e.target && typeof e.target.getAttribute === 'function' ? e.target.getAttribute('value') : '') || '';
            var liveD = getItemDraft(curPrompt.id);
            liveD.title = val;
            liveD.essayTitle = val;
            if (liveD.showV2) liveD.v2Rev = (liveD.v2Rev || 0) + 1;
            else liveD.v1Rev = (liveD.v1Rev || 0) + 1;
            if (e && e.target && typeof e.target.setAttribute === 'function') {
              e.target.setAttribute('value', val);
            }
            scheduleDraftSave();
          }
        })
      ]),
      h('div', { class: 'cwb-sheet-header-right' }, [
        !draft.showV2 ? h('span', {
          id: 'cwbWordCountV1',
          class: isSkeleton ? skeletonWordCountClass(essayLen) : wordCountClass(essayLen, true),
          text: isSkeleton ? skeletonWordCountText(essayLen, false) : wordCountText(essayLen, true)
        }) : h('span', {
          id: 'cwbWordCountV2',
          class: isSkeleton ? skeletonWordCountClass(v2Len) : wordCountClass(v2Len, true),
          text: isSkeleton ? skeletonWordCountText(v2Len, true) : v2WordCountText(v2Len, true)
        }),
        h('button', {
          type: 'button',
          class: 'btn sm cwb-timer-pill' + (state.essayTimerRunning ? ' is-running' : ''),
          title: '点击开始/暂停考场计时；右键或双击清零',
          onclick: function () {
            if (state.essayTimerRunning) {
              state.essayTimerElapsed = getEssayTimerSeconds();
              state.essayTimerRunning = false;
              state.essayTimerStartedAt = 0;
            } else {
              state.essayTimerStartedAt = Date.now();
              state.essayTimerRunning = true;
            }
            rerender();
          },
          ondblclick: function () {
            state.essayTimerElapsed = 0;
            state.essayTimerStartedAt = state.essayTimerRunning ? Date.now() : 0;
            rerender();
          }
        }, [
          h('span', { class: 'cwb-timer-dot' }),
          h('span', { id: 'cwbEssayTimerText', text: '计时 ' + formatTimer(getEssayTimerSeconds()) })
        ])
      ])
    ]);
    sheetFrame.appendChild(sheetHeader);

    // Step 2: AI 批改结果
    if (activeStep === 's2') {
      var showVer = state.essayDiagVer;
      if (showVer === 'v2' && !draft.diag2) showVer = 'v1';
      if (showVer === 'v1' && !draft.diag1) showVer = 'v2';
      var curEDiag = showVer === 'v2' ? draft.diag2 : draft.diag1;

      var diagPane = h('div', { class: 'cwb-sheet-subpage', 'data-cwb-pane': 'essay:' + (isSkeleton ? 'skel:' : 'full:') + 'diag:' + showVer });
      if (draft.diag1 && draft.diag2) {
        diagPane.appendChild(h('div', { class: 'cwb-diag-ver-bar' }, [
          h('button', { type: 'button', class: 'btn sm' + (showVer === 'v1' ? ' active' : ''), text: '一稿诊断', onclick: function () { state.essayDiagVer = 'v1'; rerender(); } }),
          h('button', { type: 'button', class: 'btn sm' + (showVer === 'v2' ? ' active' : ''), text: '二稿复评', onclick: function () { state.essayDiagVer = 'v2'; rerender(); } })
        ]));
      }
      diagPane.appendChild(renderDiagnosisCard(curEDiag));
      diagPane.appendChild(h('div', { class: 'cwb-pane-footer-actions' }, [
        h('button', {
          type: 'button',
          class: 'btn sm',
          text: '查看答题卡',
          onclick: function () { state.essayRightView = draft.showV2 ? 'edit' : 's1_peek'; rerender(); }
        }),
        !draft.showV2 ? h('button', {
          type: 'button',
          class: 'btn primary sm cwb-btn-start-v2',
          text: '开启二稿针对性重写',
          onclick: openEssayV2
        }) : null
      ]));
      sheetFrame.appendChild(diagPane);
    } else if (activeStep === 's4') {
      // Step 4: 一二稿对照
      var cmpPane = h('div', { class: 'cwb-sheet-subpage', 'data-cwb-pane': 'essay:' + (isSkeleton ? 'skel:' : 'full:') + 'compare' });
      var evoBar = buildCompareEvolutionBar(draft.diag1, draft.diag2);
      if (evoBar) cmpPane.appendChild(evoBar);
      if (draft.diag2) cmpPane.appendChild(renderDiagnosisCard(draft.diag2));
      var v1DispTitle = (draft.v1Title != null && draft.v1Title !== '') ? draft.v1Title : (draft.title || '（未自拟标题）');
      cmpPane.appendChild(h('div', { class: 'cwb-comparison-grid' }, [
        h('div', { class: 'cwb-v1-archive cwb-history' }, [
          h('div', { class: 'cwb-v1-archive-title', text: '一稿历史底稿（只读归档 · ' + (draft.diag1 && draft.diag1.score ? draft.diag1.score.earned + '分' : '已评') + '）' }),
          h('div', { class: 'cwb-archive-title-text', text: '标题：' + v1DispTitle }),
          h('div', { class: 'cwb-archive-body', text: draft.v1 || '（暂无一稿内容）' })
        ]),
        h('div', { class: 'cwb-v2-compare-box' }, [
          h('div', { class: 'cwb-v1-archive-title', text: '二稿演进文稿（' + (draft.diag2 && draft.diag2.score ? draft.diag2.score.earned + '分' : '当前 ' + v2Len + ' 字') + '）' }),
          h('div', { class: 'cwb-archive-title-text', text: '标题：' + (draft.title || '（未自拟标题）') }),
          h('div', { class: 'cwb-archive-body', text: draft.v2 || '（尚未开启二稿重写）' })
        ])
      ]));
      sheetFrame.appendChild(cmpPane);
    } else {
      // Step 1 or Step 3: 三栏方格答题卡 / 骨架微练编辑态
      if (isSkeleton) {
        sheetFrame.appendChild(h('div', { class: 'cwb-skeleton-guide-bar' }, [
          h('strong', { text: '骨架与核心段微练（建议 200–450 字）：' }),
          doc.createTextNode('自拟标题 ＋ 靶心立意（核心概念界定）＋ 四步起承转合提纲 ＋ 1 段核心说理段（可先提交 AI 把关立意与因果链，成熟后再切全篇扩写）。')
        ]));
      }
      if (draft.showV2 && draft.diag1) {
        sheetFrame.appendChild(buildPrevV1SummaryBar(curPrompt.id + '-essay', draft.diag1, function () {
          state.essayRightView = 'diag';
          state.essayDiagVer = 'v1';
          rerender();
        }));
      }

      var isGrid = isSkeleton ? (state.skeletonViewMode === 'grid') : (state.essayViewMode === 'grid');
      var isV2 = !!draft.showV2 && activeStep === 's3';
      var isReadOnlySheet = (v1Locked && !draft.showV2) || (activeStep === 's1' && draft.showV2);

      var essayEditPaneKey = 'essay:' + (isSkeleton ? 'skel:' : 'full:') + (isV2 ? 'edit_v2' : (isReadOnlySheet ? 'v1_peek' : 'edit_v1'));
      var gridContainer = h('div', {
        id: 'cwbSheetGridBox',
        class: 'cwb-sheet-columns',
        'data-cwb-pane': essayEditPaneKey + ':grid',
        hidden: !isGrid
      });

      var editorHost = h('div', {
        class: 'cwb-sheet-editor-host' + (isGrid ? ' is-grid-mode' : ' is-plain-mode') + (isSkeleton ? ' is-skeleton-mode' : ''),
        'data-cwb-pane': essayEditPaneKey
      });

      var gridRafId = 0;
      var runGridUpdate = function (ta) {
        if (!ta || !isGrid) return;
        if (gridContainer && gridContainer.isConnected === false) return;
        var curD = getItemDraft(curPrompt.id);
        var liveTitle = (curD.title != null && curD.title !== '') ? curD.title : (curD.essayTitle || '');
        var pos = (typeof ta.selectionStart === 'number') ? ta.selectionStart : (ta.value || '').length;
        renderEssayGridInto(gridContainer, liveTitle, ta.value || '', pos, isReadOnlySheet, ta);
      };
      var updateGridFromTextarea = function (ta, sync) {
        if (!ta || !isGrid) return;
        if (sync || typeof global.requestAnimationFrame !== 'function') {
          if (gridRafId && typeof global.cancelAnimationFrame === 'function') {
            global.cancelAnimationFrame(gridRafId);
            gridRafId = 0;
          }
          runGridUpdate(ta);
          return;
        }
        if (gridRafId) return;
        gridRafId = global.requestAnimationFrame(function () {
          gridRafId = 0;
          runGridUpdate(ta);
        });
      };

      var rulerTarget = isSkeleton ? 450 : 900;
      var activeTextarea;
      if (!isV2) {
        activeTextarea = h('textarea', {
          id: 'cwbInputV1',
          class: 'cwb-textarea cwb-textarea-essay' + (isReadOnlySheet ? ' readonly cwb-history' : '') + (isGrid ? ' cwb-sheet-sync-ta' : ''),
          placeholder: isSkeleton
            ? '骨架微练（建议 200–450 字）：\n1. 靶心立意与核心概念界定\n2. 四步起承转合提纲（起/承/转/合）\n3. 一段核心说理段（500ms 自动落盘）...'
            : '在此撰写 800 字思辨正文（方格答题卡实时同步，支持中文输入法与 500ms 自动落盘）...',
          value: essayText,
          text: essayText,
          readonly: isReadOnlySheet,
          onfocus: function () { state.activeEditorId = 'cwbInputV1'; },
          oninput: function (e) {
            var val = (e && e.target && e.target.value != null) ? e.target.value : (e && e.target && typeof e.target.getAttribute === 'function' ? e.target.getAttribute('value') : '') || '';
            var liveD = getItemDraft(curPrompt.id);
            liveD.v1 = val;
            liveD.v1Rev = (liveD.v1Rev || 0) + 1;
            var len = val.length;
            var counter = doc.getElementById('cwbWordCountV1');
            if (counter) {
              counter.className = isSkeleton ? skeletonWordCountClass(len) : wordCountClass(len, true);
              counter.textContent = isSkeleton ? skeletonWordCountText(len, false) : wordCountText(len, true);
            }
            var rulerFill = doc.getElementById('cwbSheetRulerFill');
            if (rulerFill) rulerFill.style.width = Math.min(100, Math.round((len / rulerTarget) * 100)) + '%';
            if (state.isComposing && isGrid) return;
            updateGridFromTextarea(e.target);
            scheduleDraftSave();
          },
          oncompositionstart: function () { state.isComposing = true; },
          oncompositionend: function (e) {
            state.isComposing = false;
            var val = (e && e.target && e.target.value != null) ? e.target.value : '';
            var liveD = getItemDraft(curPrompt.id);
            liveD.v1 = val;
            liveD.v1Rev = (liveD.v1Rev || 0) + 1;
            updateGridFromTextarea(e.target, true);
            scheduleDraftSave();
          },
          onkeyup: function (e) { if (!state.isComposing) updateGridFromTextarea(e.target); },
          onclick: function (e) { updateGridFromTextarea(e.target); },
          onblur: function (e) {
            var wasComposing = state.isComposing;
            state.isComposing = false;
            var ta = (e && e.target) || activeTextarea;
            var val = (ta && ta.value != null) ? ta.value : '';
            var liveD = getItemDraft(curPrompt.id);
            var changed = val !== liveD.v1;
            if (changed) { liveD.v1 = val; liveD.v1Rev = (liveD.v1Rev || 0) + 1; }
            if (isGrid) updateGridFromTextarea(ta, true);
            if (draftSaveTimer || changed || wasComposing) scheduleDraftSave();
          }
        });
      } else {
        activeTextarea = h('textarea', {
          id: 'cwbInputV2',
          class: 'cwb-textarea cwb-textarea-v2 cwb-textarea-essay' + (isGrid ? ' cwb-sheet-sync-ta' : ''),
          placeholder: isSkeleton
            ? '针对一稿立意与核心段漏洞，精修骨架提纲与核心说理段...'
            : '针对一稿逻辑漏洞与 AI 建议展开二稿升格修改...',
          value: draft.v2 || '',
          text: draft.v2 || '',
          onfocus: function () { state.activeEditorId = 'cwbInputV2'; },
          oninput: function (e) {
            var val = (e && e.target && e.target.value != null) ? e.target.value : '';
            var liveD = getItemDraft(curPrompt.id);
            liveD.v2 = val;
            liveD.v2Rev = (liveD.v2Rev || 0) + 1;
            var len = val.length;
            var counter = doc.getElementById('cwbWordCountV2');
            if (counter) {
              counter.className = isSkeleton ? skeletonWordCountClass(len) : wordCountClass(len, true);
              counter.textContent = isSkeleton ? skeletonWordCountText(len, true) : v2WordCountText(len, true);
            }
            var rulerFill = doc.getElementById('cwbSheetRulerFill');
            if (rulerFill) rulerFill.style.width = Math.min(100, Math.round((len / rulerTarget) * 100)) + '%';
            if (state.isComposing && isGrid) return;
            updateGridFromTextarea(e.target);
            scheduleDraftSave();
          },
          oncompositionstart: function () { state.isComposing = true; },
          oncompositionend: function (e) {
            state.isComposing = false;
            var val = (e && e.target && e.target.value != null) ? e.target.value : '';
            var liveD = getItemDraft(curPrompt.id);
            liveD.v2 = val;
            liveD.v2Rev = (liveD.v2Rev || 0) + 1;
            updateGridFromTextarea(e.target, true);
            scheduleDraftSave();
          },
          onkeyup: function (e) { if (!state.isComposing) updateGridFromTextarea(e.target); },
          onclick: function (e) { updateGridFromTextarea(e.target); },
          onblur: function (e) {
            var wasComposing = state.isComposing;
            state.isComposing = false;
            var ta = (e && e.target) || activeTextarea;
            var val = (ta && ta.value != null) ? ta.value : '';
            var liveD = getItemDraft(curPrompt.id);
            var changed = val !== liveD.v2;
            if (changed) { liveD.v2 = val; liveD.v2Rev = (liveD.v2Rev || 0) + 1; }
            if (isGrid) updateGridFromTextarea(ta, true);
            if (draftSaveTimer || changed || wasComposing) scheduleDraftSave();
          }
        });
      }

      renderEssayGridInto(gridContainer, essayTitleVal, isV2 ? (draft.v2 || '') : essayText, isV2 ? v2Len : essayLen, isReadOnlySheet, activeTextarea);
      editorHost.appendChild(gridContainer);
      editorHost.appendChild(activeTextarea);
      if (!isReadOnlySheet) {
        var essayImeEl = createHandwritingImeNode({
          variant: 'essay',
          getTarget: function () { return activeTextarea; },
          onAfterInsert: function () { updateGridFromTextarea(activeTextarea, true); }
        });
        if (essayImeEl) editorHost.appendChild(essayImeEl);
      }

      // 答题卡底部栏：刻度尺 + 方格/纯文本切换 + .cwb-input-inner-actions
      var rulerPct = Math.min(100, Math.round((curBodyLen / rulerTarget) * 100));
      var actionBtns = [];
      if (isReadOnlySheet && !draft.showV2 && v1Locked) {
        actionBtns.push(h('button', {
          type: 'button',
          class: 'btn sm cwb-btn-start-v2',
          text: '开启二稿升格',
          onclick: openEssayV2
        }));
      }
      if (!isV2) {
        var wBusy1 = isEvalBusy(wTask1);
        if (wBusy1) {
          actionBtns.push(h('button', {
            type: 'button',
            class: 'btn sm cwb-btn-cancel-eval',
            text: '取消诊断',
            onclick: function () { cancelEvalTask(wTask1); }
          }));
        }
        actionBtns.push(h('button', {
          id: 'cwbSubmitBtn',
          type: 'button',
          class: 'btn primary sm cwb-btn-submit',
          text: wBusy1 ? 'AI 诊断中...' : (isSkeleton ? '提交骨架与核心段诊断' : '提交 AI 作文深度诊断'),
          disabled: wBusy1 || v1Locked,
          onclick: submitEssayV1
        }));
      } else {
        var wBusy2 = isEvalBusy(wTask2);
        if (wBusy2) {
          actionBtns.push(h('button', {
            type: 'button',
            class: 'btn sm cwb-btn-cancel-eval',
            text: '取消诊断',
            onclick: function () { cancelEvalTask(wTask2); }
          }));
        }
        actionBtns.push(h('button', {
          type: 'button',
          class: 'btn sm',
          text: '对照一稿',
          onclick: function () { state.essayRightView = 'compare'; rerender(); }
        }));
        actionBtns.push(h('button', {
          id: 'cwbSubmitBtnV2',
          type: 'button',
          class: 'btn primary sm cwb-btn-submit',
          text: wBusy2 ? '二稿对比复评中...' : (isSkeleton ? '提交骨架二稿复评' : '提交二稿对比复评'),
          disabled: wBusy2,
          onclick: submitEssayV2
        }));
      }

      var rulerTicks = isSkeleton ? [
        h('span', { class: 'cwb-ruler-tick ts100', title: '100字' }),
        h('span', { class: 'cwb-ruler-tick ts200', title: '200字建议下限' }),
        h('span', { class: 'cwb-ruler-tick ts350', title: '350字' }),
        h('span', { class: 'cwb-ruler-tick ts450', title: '450字建议上限' })
      ] : [
        h('span', { class: 'cwb-ruler-tick t200', title: '200字' }),
        h('span', { class: 'cwb-ruler-tick t400', title: '400字' }),
        h('span', { class: 'cwb-ruler-tick t600', title: '600字' }),
        h('span', { class: 'cwb-ruler-tick t800', title: '800字高考达标线' })
      ];
      var rulerNums = isSkeleton ? [
        h('span', { class: 'cwb-ruler-n' + (curBodyLen >= 100 ? ' hit' : ''), text: '100' }),
        h('span', { class: 'cwb-ruler-n' + (curBodyLen >= 200 ? ' hit' : ''), text: '200' }),
        h('span', { class: 'cwb-ruler-n' + (curBodyLen >= 350 ? ' hit' : ''), text: '350' }),
        h('span', { class: 'cwb-ruler-n n800' + (curBodyLen >= 450 ? ' hit' : ''), text: '450' })
      ] : [
        h('span', { class: 'cwb-ruler-n n200' + (curBodyLen >= 200 ? ' hit' : ''), text: '200' }),
        h('span', { class: 'cwb-ruler-n n400' + (curBodyLen >= 400 ? ' hit' : ''), text: '400' }),
        h('span', { class: 'cwb-ruler-n n600' + (curBodyLen >= 600 ? ' hit' : ''), text: '600' }),
        h('span', { class: 'cwb-ruler-n n800' + (curBodyLen >= 800 ? ' hit' : ''), text: '▲800' })
      ];

      var sheetFooter = h('div', { class: 'cwb-sheet-footer' }, [
        h('div', { class: 'cwb-sheet-foot-left' }, [
          h('span', { class: 'cwb-save-dot' }),
          h('span', {
            id: 'cwbSheetDistBadge',
            class: 'cwb-sheet-dist-pill',
            text: isSkeleton
              ? (curBodyLen >= 200 ? '已达骨架微练建议字数 · 500ms 自动落盘' : '骨架微练建议 200–450 字 · 500ms 自动落盘')
              : (curBodyLen >= 800 ? '已达 800 字达标线' : '点击任意方格即可输入 · 500ms 自动落盘')
          })
        ]),
        h('div', { class: 'cwb-sheet-ruler' + (isSkeleton ? ' is-skeleton' : '') }, [
          h('span', { class: 'cwb-ruler-label', text: isSkeleton ? '微练进度' : '稿纸进度' }),
          h('div', { class: 'cwb-ruler-track' }, [
            h('div', { id: 'cwbSheetRulerFill', class: 'cwb-ruler-fill', style: { width: rulerPct + '%' } })
          ].concat(rulerTicks)),
          h('div', { class: 'cwb-ruler-nums' }, rulerNums)
        ]),
        h('div', { class: 'cwb-sheet-foot-right' }, [
          h('div', { class: 'cwb-segmented-switch', role: 'group', 'aria-label': '作文视图切换' }, [
            h('button', {
              type: 'button',
              class: 'btn sm cwb-seg-btn' + (isGrid ? ' active' : ''),
              text: '方格答题卡',
              onclick: function () {
                if (isSkeleton) state.skeletonViewMode = 'grid';
                else state.essayViewMode = 'grid';
                rerender();
              }
            }),
            h('button', {
              type: 'button',
              class: 'btn sm cwb-seg-btn' + (!isGrid ? ' active' : ''),
              text: '纯文本速改',
              onclick: function () {
                if (isSkeleton) state.skeletonViewMode = 'plain';
                else state.essayViewMode = 'plain';
                rerender();
              }
            })
          ]),
          h('div', { class: 'cwb-input-inner-actions cwb-sheet-actions' }, actionBtns)
        ])
      ]);

      editorHost.appendChild(sheetFooter);
      sheetFrame.appendChild(editorHost);
    }

    sheetCard.appendChild(sheetFrame);
    shell.appendChild(sheetCard);
    syncEssayTimerLoop();
    return shell;
  }

  /* ---------------- 板块 2：思辨写作视图 ---------------- */

  function renderWritingView(draft) {
    var view = h('div', { class: 'cwb-section-view cwb-writing-view' });
    var essayPrompts = getEssayPrompts();
    var curPrompt = getEssayPromptItem(state.currentEssayPromptId);

    var selectEssay = function (ep) {
      flushPendingDraftSave();
      state.currentEssayPromptId = ep.id;
      resetItemSwitchTransientState();
      updateTopbarTitles();
      rerender({ resetScroll: true });
    };

    view.appendChild(renderEssaySheetView(curPrompt, draft, essayPrompts, selectEssay));
    return view;
  }

  /* ---------------- 板块 3 渲染：文言文与古诗沉浸伴读 ---------------- */

  function groupClassicItems(list) {
    var strategyCodes = { C02: 1, C04: 1, C07: 1, C08: 1, C10: 1 };
    var g1 = { title: '谋略游说与大义抉择', items: [] };
    var g2 = { title: '君臣交锋与名将出处', items: [] };
    var g3 = { title: '古代科技与专题考论', items: [] };
    var gPoetry = { title: '古代诗歌鉴赏真题', items: [] };
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (it.series === 'series_poetry') gPoetry.items.push(it);
      else if (strategyCodes[it.code]) g1.items.push(it);
      else if (it.code === 'C11' || it.code === 'C12') g3.items.push(it);
      else g2.items.push(it);
    }
    var out = [];
    if (g1.items.length > 0) out.push(g1);
    if (g2.items.length > 0) out.push(g2);
    if (g3.items.length > 0) out.push(g3);
    if (gPoetry.items.length > 0) out.push(gPoetry);
    return out;
  }

  function renderVocabCardNodes(listEl, vocabIndex, query) {
    while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    var qTrim = (query || '').trim();
    var matched = vocabIndex.filter(function (v) {
      if (!qTrim) return true;
      return String(v.word || '').indexOf(qTrim) >= 0;
    });
    if (matched.length === 0) {
      listEl.appendChild(h('div', { class: 'cwb-empty-state sm' }, [global.TransitionScenes && TransitionScenes.buildEmptyBadge ? TransitionScenes.buildEmptyBadge('search', { compact: true }) : null, h('span', { text: '未找到匹配的实虚词：“' + qTrim + '”' })]));
      return;
    }
    for (var i = 0; i < matched.length; i++) {
      var w = matched[i];
      listEl.appendChild(h('div', { class: 'cwb-vocab-card' }, [
        h('span', { class: 'cwb-kw-chip ' + (w.type === 'real' ? 'kw-real' : 'kw-func'), text: w.word }),
        h('span', { class: 'cwb-vocab-count', text: '出处频次：' + w.total_occurrences }),
        h('div', { class: 'cwb-vocab-occs' }, (w.occurrences || []).map(function (occ) {
          var targetItem = occ.item_id ? getClassicItem(occ.item_id) : null;
          var itemTag = (targetItem && targetItem.code) ? (targetItem.code + ' ') : '';
          return h('button', {
            type: 'button',
            class: 'btn sm cwb-occ-tag cwb-occ-btn',
            title: '跳转到对应篇目与例句' + (occ.sentence_id != null ? '（第 ' + occ.sentence_id + ' 句）' : ''),
            text: itemTag + (occ.meaning_in_context || '') + ' ↗',
            onclick: function () {
              var switching = !!(occ.item_id && state.currentClassicId !== occ.item_id);
              if (switching) flushPendingDraftSave();
              if (occ.item_id) state.currentClassicId = occ.item_id;
              if (switching) resetItemSwitchTransientState();
              state.vocabDrawerOpen = false;
              state.activeKeywordCardId = null;
              updateTopbarTitles();
              rerender(switching ? { resetScroll: true } : undefined);
              if (occ.sentence_id != null && typeof global.setTimeout === 'function') {
                global.setTimeout(function () {
                  locateSentenceInReading(occ.sentence_id);
                }, 20);
              }
            }
          });
        }))
      ]));
    }
  }

  /* 通用单题 AI 诊断 + 二稿对比复评面板（供文言与古诗、文学细读共用） */
  function buildQuestionAiPane(cfg) {
    var qKey = cfg.qKey;
    var v1Map = cfg.v1Map;
    var v2Map = cfg.v2Map;
    var showV2Map = cfg.showV2Map;
    var diag1Map = cfg.diag1Map;
    var diag2Map = cfg.diag2Map;
    var modelViewedMap = cfg.modelViewedMap;

    var v1Text = v1Map[qKey] || '';
    var v2Text = v2Map[qKey] || '';
    var showV2 = !!showV2Map[qKey];
    var diag1 = diag1Map[qKey] || null;
    var diag2 = diag2Map[qKey] || null;

    var defaultMode = modelViewedMap[qKey] ? 'model' : (((diag1 && !showV2) || diag2) ? 'diag' : 'edit');
    var curMode = state.questionViewMode[qKey] || defaultMode;
    if (curMode === 'diag' && !diag1 && !diag2) curMode = 'edit';
    if (curMode === 'compare' && !showV2 && !diag1) curMode = 'edit';

    var v1TaskKey = cfg.section + ':' + cfg.itemId + ':' + qKey;
    var v2TaskKey = v1TaskKey + ':v2';
    var busyV1 = isEvalBusy(v1TaskKey);
    var busyV2 = isEvalBusy(v2TaskKey);

    var card = h('div', { class: cfg.cardClass + ' cwb-pane-flex' }, [
      h('div', { class: 'cwb-check-head' }, [
        h('span', { class: 'badge cwb-badge-purple', text: cfg.badgeText }),
        h('div', { class: 'cwb-segmented-switch', role: 'group', 'aria-label': '作答与标答切换' }, [
          h('button', {
            type: 'button',
            class: 'btn sm cwb-seg-btn' + (curMode !== 'model' ? ' active' : ''),
            text: '作答编辑',
            onclick: function () {
              state.questionViewMode[qKey] = 'edit';
              modelViewedMap[qKey] = false;
              if (cfg.persistModelViewed) scheduleDraftSave();
              rerender();
            }
          }),
          h('button', {
            type: 'button',
            class: 'btn sm cwb-seg-btn' + (curMode === 'model' ? ' active' : ''),
            text: '标答解析',
            onclick: function () {
              state.questionViewMode[qKey] = 'model';
              modelViewedMap[qKey] = true;
              if (cfg.persistModelViewed) scheduleDraftSave();
              rerender();
            }
          })
        ])
      ]),
      h('div', { class: 'cwb-task-prompt cwb-task-prompt-compact', 'data-cwb-pane': 'q:' + qKey + ':prompt', text: cfg.stem || '' }),
      cfg.extraTop || null
    ]);

    var v1Field = cfg.section === 'literature_subtext' ? 'subtextAnswers' : 'transAnswers';
    var v2Field = cfg.section === 'literature_subtext' ? 'subtextV2' : 'classicV2';
    var showV2Field = cfg.section === 'literature_subtext' ? 'subtextShowV2' : 'classicShowV2';
    var liveMap = function (field, fallback) {
      if (!cfg.itemId) return fallback;
      var d = getItemDraft(cfg.itemId);
      if (!d[field] || typeof d[field] !== 'object') d[field] = {};
      return d[field];
    };
    var openV2Rewrite = function () {
      var sm = liveMap(showV2Field, showV2Map);
      var m2 = liveMap(v2Field, v2Map);
      var m1 = liveMap(v1Field, v1Map);
      sm[qKey] = true;
      if (!m2[qKey]) m2[qKey] = m1[qKey] || v1Text;
      state.questionViewMode[qKey] = 'edit';
      scheduleDraftSave();
      rerender();
    };

    if (curMode !== 'model' && (diag1 || diag2 || showV2)) {
      var activeStep = 'q1';
      if (curMode === 'diag') activeStep = 'q2';
      else if (curMode === 'compare') activeStep = 'q4';
      else if (curMode === 'v1_peek') activeStep = 'q1';
      else if (showV2) activeStep = 'q3';

      var maxS = cfg.maxScore || 6;
      var s1Str = (diag1 && diag1.score) ? (diag1.score.earned + '/' + (diag1.score.total || maxS) + ' 分') : '待诊断';
      var s2Str = (diag2 && diag2.score) ? (diag2.score.earned + '/' + (diag2.score.total || maxS) + ' 分') : (showV2 ? '待复评' : '未开启');

      card.appendChild(renderFlowStepper([
        {
          key: 'q1',
          label: '一稿',
          sub: v1Text.length + ' 字',
          state: activeStep === 'q1' ? 'active' : ((diag1 || showV2) ? 'done' : 'todo'),
          disabled: false,
          onclick: function () {
            state.questionViewMode[qKey] = showV2 ? 'v1_peek' : 'edit';
            rerender();
          }
        },
        {
          key: 'q2',
          label: 'AI 诊断',
          sub: s1Str,
          state: activeStep === 'q2' ? 'active' : (diag1 ? (showV2 ? 'done' : 'todo') : 'todo'),
          disabled: !diag1 && !diag2,
          onclick: function () {
            state.questionViewMode[qKey] = 'diag';
            state.questionDiagVer[qKey] = 'v1';
            rerender();
          }
        },
        {
          key: 'q3',
          label: '二稿',
          sub: showV2 ? (diag2 ? '已复评' : '进行中') : '待开启',
          state: activeStep === 'q3' ? 'active' : (diag2 ? 'done' : 'todo'),
          disabled: !showV2 && !diag1,
          onclick: function () {
            if (!showV2 && diag1) { openV2Rewrite(); return; }
            state.questionViewMode[qKey] = 'edit';
            rerender();
          }
        },
        {
          key: 'q4',
          label: '对照',
          sub: s2Str,
          state: activeStep === 'q4' ? 'active' : (diag2 ? 'done' : 'todo'),
          disabled: !(showV2 || diag1),
          onclick: function () {
            state.questionViewMode[qKey] = 'compare';
            rerender();
          }
        }
      ], true));
    }

    if (curMode === 'model') {
      var modelFooterBtns = [
        h('button', {
          type: 'button',
          class: 'btn sm',
          text: '返回作答编辑',
          onclick: function () {
            state.questionViewMode[qKey] = 'edit';
            modelViewedMap[qKey] = false;
            if (cfg.persistModelViewed) scheduleDraftSave();
            rerender();
          }
        })
      ];
      if (diag1 || diag2) {
        modelFooterBtns.push(h('button', {
          type: 'button',
          class: 'btn sm primary',
          text: '查看 AI 诊断',
          onclick: function () {
            state.questionViewMode[qKey] = 'diag';
            modelViewedMap[qKey] = false;
            if (cfg.persistModelViewed) scheduleDraftSave();
            rerender();
          }
        }));
      }
      card.appendChild(h('div', { class: 'cwb-pane-flex' }, [
        h('div', { class: 'cwb-pane-scroll', 'data-cwb-pane': 'q:' + qKey + ':model' }, [cfg.renderModelBox()]),
        h('div', { class: 'cwb-pane-footer-actions' }, modelFooterBtns)
      ]));
      return card;
    }

    if (curMode === 'diag' && (diag1 || diag2)) {
      var showVer = state.questionDiagVer[qKey] || (diag2 ? 'v2' : 'v1');
      if (showVer === 'v2' && !diag2) showVer = 'v1';
      if (showVer === 'v1' && !diag1) showVer = 'v2';
      var activeDiag = showVer === 'v2' ? diag2 : diag1;

      var diagWrap = h('div', { class: 'cwb-pane-flex' });
      if (diag1 && diag2) {
        diagWrap.appendChild(h('div', { class: 'cwb-diag-ver-bar' }, [
          h('button', {
            type: 'button',
            class: 'btn sm' + (showVer === 'v1' ? ' active' : ''),
            text: '一稿诊断',
            onclick: function () { state.questionDiagVer[qKey] = 'v1'; rerender(); }
          }),
          h('button', {
            type: 'button',
            class: 'btn sm' + (showVer === 'v2' ? ' active' : ''),
            text: '二稿复评',
            onclick: function () { state.questionDiagVer[qKey] = 'v2'; rerender(); }
          })
        ]));
      }
      diagWrap.appendChild(h('div', { class: 'cwb-pane-scroll', 'data-cwb-pane': 'q:' + qKey + ':diag:' + showVer }, [renderDiagnosisCard(activeDiag)]));
      diagWrap.appendChild(h('div', { class: 'cwb-pane-footer-actions cwb-step-footer' }, [
        !showV2 ? h('button', {
          type: 'button',
          class: 'btn primary cwb-btn-start-v2 cwb-flex-grow-btn',
          text: '开启二稿重写 →',
          onclick: openV2Rewrite
        }) : h('button', {
          type: 'button',
          class: 'btn primary cwb-flex-grow-btn',
          text: '回到二稿编辑 →',
          onclick: function () { state.questionViewMode[qKey] = 'edit'; rerender(); }
        }),
        h('button', {
          type: 'button',
          class: 'btn sm',
          text: '查看标答解析',
          onclick: function () {
            state.questionViewMode[qKey] = 'model';
            modelViewedMap[qKey] = true;
            if (cfg.persistModelViewed) scheduleDraftSave();
            rerender();
          }
        })
      ]));
      card.appendChild(diagWrap);
      return card;
    }

    if (curMode === 'compare') {
      var cmpScroll = h('div', { class: 'cwb-pane-scroll', 'data-cwb-pane': 'q:' + qKey + ':compare' });
      var evoBar = buildCompareEvolutionBar(diag1, diag2);
      if (evoBar) cmpScroll.appendChild(evoBar);
      if (diag2) cmpScroll.appendChild(renderDiagnosisCard(diag2));
      cmpScroll.appendChild(h('div', { class: 'cwb-v1-archive cwb-history' }, [
        h('div', { class: 'cwb-v1-archive-title', text: '一稿底稿（只读归档 · ' + (diag1 && diag1.score ? diag1.score.earned + '分' : '已提交') + '）' }),
        h('div', { class: 'cwb-archive-body', text: v1Text || '（暂无一稿）' })
      ]));
      cmpScroll.appendChild(h('div', { class: 'cwb-v2-compare-box' }, [
        h('div', { class: 'cwb-v1-archive-title', text: '二稿升格稿（' + (diag2 && diag2.score ? diag2.score.earned + '分' : '编辑中') + '）' }),
        h('div', { class: 'cwb-archive-body', text: v2Text || '（尚未开启二稿重写）' })
      ]));
      card.appendChild(h('div', { class: 'cwb-pane-flex' }, [
        cmpScroll,
        h('div', { class: 'cwb-pane-footer-actions' }, [
          h('button', {
            type: 'button',
            class: 'btn primary sm',
            text: showV2 ? '回到二稿编辑 →' : '开启二稿重写 →',
            onclick: function () {
              if (!showV2) { openV2Rewrite(); return; }
              state.questionViewMode[qKey] = 'edit';
              rerender();
            }
          })
        ])
      ]));
      return card;
    }

    if (curMode === 'v1_peek' && showV2) {
      card.appendChild(h('div', { class: 'cwb-pane-flex' }, [
        h('div', { class: 'cwb-v1-archive cwb-history cwb-pane-scroll', 'data-cwb-pane': 'q:' + qKey + ':v1_peek' }, [
          h('div', { class: 'cwb-v1-archive-title', text: '一稿底稿（已锁定归档 · ' + v1Text.length + ' 字）' }),
          h('div', { class: 'cwb-archive-body', text: v1Text || '（空）' })
        ]),
        h('div', { class: 'cwb-pane-footer-actions' }, [
          h('button', {
            type: 'button',
            class: 'btn primary sm',
            text: '回到二稿编辑 →',
            onclick: function () { state.questionViewMode[qKey] = 'edit'; rerender(); }
          })
        ])
      ]));
      return card;
    }

    if (showV2 && diag1) {
      card.appendChild(buildPrevV1SummaryBar(cfg.itemId + '-' + qKey, diag1, function () {
        state.questionViewMode[qKey] = 'diag';
        state.questionDiagVer[qKey] = 'v1';
        rerender();
      }));
    }

    var editWrap = h('div', { class: 'cwb-textarea-wrapper cwb-textarea-flex', 'data-cwb-pane': 'q:' + qKey + ':' + (showV2 ? 'edit_v2' : 'edit_v1') });
    if (!showV2) {
      var qTa1 = h('textarea', {
        class: 'cwb-textarea',
        'data-cwb-question-input': qKey,
        placeholder: cfg.placeholderV1,
        value: v1Text,
        text: v1Text,
        oninput: function (e) {
          liveMap(v1Field, v1Map)[qKey] = e.target.value;
          scheduleDraftSave();
        }
      });
      editWrap.appendChild(qTa1);
      if (cfg.isActive !== false) {
        var qIme1 = createHandwritingImeNode({ variant: 'short', target: qTa1 });
        if (qIme1) editWrap.appendChild(qIme1);
      }
      var btns1 = [];
      if (busyV1) {
        btns1.push(h('button', {
          type: 'button',
          class: 'btn sm cwb-btn-cancel-eval',
          text: '取消诊断',
          onclick: function () { cancelEvalTask(v1TaskKey); }
        }));
      }
      btns1.push(h('button', {
        type: 'button',
        class: 'btn sm',
        text: cfg.modelBtnText,
        onclick: function () {
          state.questionViewMode[qKey] = 'model';
          modelViewedMap[qKey] = true;
          if (cfg.persistModelViewed) scheduleDraftSave();
          rerender();
        }
      }));
      btns1.push(h('button', {
        type: 'button',
        class: 'btn primary sm cwb-btn-submit',
        'data-cwb-eval-btn': qKey,
        text: busyV1 ? 'AI 诊断中...' : cfg.submitV1Text,
        disabled: busyV1,
        onclick: function () {
          var ans = liveMap(v1Field, v1Map)[qKey] || '';
          if (!ans || !ans.trim()) {
            toast('请先输入作答内容再提交 AI 诊断');
            return;
          }
          runWorkbenchEval(v1TaskKey, {
            slice: cfg.slice,
            section: cfg.section,
            question: cfg.slice.question,
            studentAnswer: ans,
            materialText: cfg.materialText,
            version: 1
          }, function (diagData) {
            var latestDraft = getItemDraft(cfg.itemId);
            var targetDiag1Map = cfg.section === 'classical_poetry'
              ? latestDraft.classicDiags
              : (cfg.section === 'literature_subtext' ? latestDraft.subtextDiags : diag1Map);
            targetDiag1Map[qKey] = diagData;
            if (isCurrentItemMatch(cfg.section, cfg.itemId)) {
              state.questionViewMode[qKey] = 'diag';
              state.questionDiagVer[qKey] = 'v1';
            }
          }, 'AI 诊断服务异常');
        }
      }));
      editWrap.appendChild(h('div', { class: 'cwb-input-inner-actions' }, [
        h('div', { class: 'cwb-editor-btns' }, btns1)
      ]));
    } else {
      var qTa2 = h('textarea', {
        class: 'cwb-textarea cwb-textarea-v2',
        'data-cwb-question-v2-input': qKey,
        placeholder: '针对一稿 AI 诊断漏洞与提示进行二稿针对性修改重写...',
        value: v2Text,
        text: v2Text,
        oninput: function (e) {
          liveMap(v2Field, v2Map)[qKey] = e.target.value;
          scheduleDraftSave();
        }
      });
      editWrap.appendChild(qTa2);
      if (cfg.isActive !== false) {
        var qIme2 = createHandwritingImeNode({ variant: 'short', target: qTa2 });
        if (qIme2) editWrap.appendChild(qIme2);
      }
      var btns2 = [];
      if (busyV2) {
        btns2.push(h('button', {
          type: 'button',
          class: 'btn sm cwb-btn-cancel-eval',
          text: '取消诊断',
          onclick: function () { cancelEvalTask(v2TaskKey); }
        }));
      }
      btns2.push(h('button', {
        type: 'button',
        class: 'btn sm',
        text: '对照一稿',
        onclick: function () { state.questionViewMode[qKey] = 'compare'; rerender(); }
      }));
      btns2.push(h('button', {
        type: 'button',
        class: 'btn primary sm cwb-btn-submit',
        'data-cwb-eval-v2-btn': qKey,
        text: busyV2 ? '二稿对比复评中...' : '提交二稿对比复评',
        disabled: busyV2,
        onclick: function () {
          var v2Ans = liveMap(v2Field, v2Map)[qKey] || '';
          if (!v2Ans || !v2Ans.trim()) {
            toast('二稿内容不可为空');
            return;
          }
          if (v1Text.trim() === v2Ans.trim()) {
            toast('二稿内容未作修改，请参考 AI 诊断针对性修改后再提交复评');
            return;
          }
          runWorkbenchEval(v2TaskKey, {
            slice: cfg.slice,
            section: cfg.section,
            question: cfg.slice.question,
            studentAnswer: v2Ans,
            previousDraft: v1Text,
            previousDiagnosis: diag1,
            materialText: cfg.materialText,
            version: 2
          }, function (diagData2) {
            var latestDraft2 = getItemDraft(cfg.itemId);
            var targetDiag2Map = cfg.section === 'classical_poetry'
              ? latestDraft2.classicDiag2
              : (cfg.section === 'literature_subtext' ? latestDraft2.subtextDiag2 : diag2Map);
            targetDiag2Map[qKey] = diagData2;
            if (isCurrentItemMatch(cfg.section, cfg.itemId)) {
              state.questionViewMode[qKey] = 'diag';
              state.questionDiagVer[qKey] = 'v2';
            }
          }, '二稿复评异常');
        }
      }));
      editWrap.appendChild(h('div', { class: 'cwb-input-inner-actions' }, [
        h('div', { class: 'cwb-editor-btns' }, btns2)
      ]));
    }
    card.appendChild(editWrap);
    return card;
  }

  function renderClassicalPoetryView(cItem, draft) {
    var doc = getDoc();
    var view = h('div', { class: 'cwb-section-view cwb-classic-view' });
    var classicList = getClassicList();
    var curIdx = 0;
    for (var ci = 0; ci < classicList.length; ci++) {
      if (classicList[ci].id === cItem.id) { curIdx = ci; break; }
    }

    var handleSelectClassic = function (it) {
      if (state.currentClassicId !== it.id) {
        flushPendingDraftSave();
        state.currentClassicId = it.id;
        resetItemSwitchTransientState();
        updateTopbarTitles();
        rerender({ resetScroll: true });
      }
    };

    var transModes = [
      { key: 'parallel', label: '对照', title: '逐句文白对照' },
      { key: 'pure', label: '纯文', title: '沉浸纯文言' },
      { key: 'hover', label: '点查', title: '点击或悬浮逐句查译' }
    ];
    var transSwitch = h('div', {
      class: 'cwb-segmented-switch',
      role: 'group',
      'aria-label': '译文显示模式'
    }, transModes.map(function (m) {
      var active = state.translationMode === m.key;
      return h('button', {
        type: 'button',
        class: 'btn sm cwb-seg-btn cwb-mode-btn' + (active ? ' active' : ''),
        'aria-pressed': active ? 'true' : 'false',
        title: m.title,
        text: m.label,
        onclick: function () {
          if (state.translationMode !== m.key) { state.translationMode = m.key; rerender(); }
        }
      });
    }));

    var vocabBtn = h('button', {
      id: 'cwbVocabDrawerBtn',
      type: 'button',
      class: 'btn sm cwb-tool-btn cwb-btn-vocab' + (state.vocabDrawerOpen ? ' active' : ''),
      'aria-expanded': state.vocabDrawerOpen ? 'true' : 'false',
      text: state.vocabDrawerOpen ? '关闭词表' : '词表',
      onclick: function () {
        state.vocabDrawerOpen = !state.vocabDrawerOpen;
        if (state.vocabDrawerOpen) state.metaPopoverOpen = false;
        rerender();
      }
    });

    var sPairs = cItem.sentence_pairs || [];
    var kwCards = cItem.keyword_cards || [];

    var shell = h('div', {
      class: 'cwb-shell' + (state.railCollapsed ? ' is-rail-collapsed' : '') + (state.focusMode ? ' is-focus' : '') + ' mobile-pane-' + state.mobilePane,
      style: { '--cwb-work-w': state.workPaneWidth + 'px' }
    });

    shell.appendChild(renderItemRail({
      sectionKey: 'classical_poetry',
      items: classicList,
      currentId: cItem.id,
      dirTitle: '文言与古诗精读目录',
      groups: groupClassicItems(classicList),
      onSelect: handleSelectClassic
    }));

    var leftCol = h('div', {
      class: 'cwb-classic-left cwb-panel-left' + (!state.jargonHighlight ? ' cwb-hide-annotations' : ''),
      style: { '--cwb-read-size': state.readFontSize + 'px' }
    });

    var toolbarEl = renderReadingToolbar({
      metaLine: (cItem.series_name || '文言精读') + ' · ' + sPairs.length + ' 句',
      termCount: kwCards.length,
      termLabel: '词卡',
      extraControls: [transSwitch, vocabBtn]
    });

    if (state.vocabDrawerOpen) {
      var vocabIndex = getVocabularyIndex();
      var vocabListEl = h('div', { class: 'cwb-vocab-list' });
      renderVocabCardNodes(vocabListEl, vocabIndex, state.vocabSearchQuery || '');
      toolbarEl.appendChild(h('div', {
        class: 'cwb-vocab-drawer cwb-vocab-floating card',
        role: 'dialog',
        'aria-label': '高考高频实虚词全篇跨篇索引检索'
      }, [
        h('div', { class: 'cwb-popover-head' }, [
          h('strong', { class: 'cwb-popover-title', text: '高考高频实虚词跨篇速查' }),
          h('button', {
            type: 'button',
            class: 'btn sm cwb-btn-close-sm',
            text: '关闭',
            onclick: function () { state.vocabDrawerOpen = false; rerender(); }
          })
        ]),
        h('div', { class: 'cwb-vocab-drawer-header' }, [
          h('input', {
            class: 'cwb-vocab-search-input',
            placeholder: '输入字词实时筛选（如：族、殉、兵、穷）...',
            value: state.vocabSearchQuery || '',
            oninput: function (e) {
              var val = (e && e.target && e.target.value != null) ? e.target.value : '';
              state.vocabSearchQuery = val;
              renderVocabCardNodes(vocabListEl, vocabIndex, val);
            }
          })
        ]),
        vocabListEl
      ]));
    }

    leftCol.appendChild(toolbarEl);

    var readScroll = h('div', { class: 'cwb-read-scroll' });
    var classicRead = h('div', { class: 'cwb-reading-column' });
    classicRead.appendChild(h('h2', { class: 'cwb-article-title', text: cItem.title }));
    classicRead.appendChild(h('div', { class: 'cwb-article-author-source', text: (cItem.author || '') + (cItem.source ? ' · ' + cItem.source : '') }));
    if (cItem.intro) {
      classicRead.appendChild(buildCollapsibleGuide(
        cItem.id,
        '背景导读与实虚词提要',
        [h('p', { class: 'cwb-guide-text', text: cItem.intro })],
        '',
        [cItem.series_name, cItem.author, cItem.source].filter(Boolean)
      ));
    }

    var sentenceList = h('div', { class: 'cwb-sentence-list' });
    var isHoverMode = state.translationMode === 'hover';

    function isNodeInsideToken(targetNode, boundaryEl, token) {
      var cur = targetNode;
      while (cur && cur !== boundaryEl) {
        if (cur.className && typeof cur.className === 'string' && cur.className.indexOf(token) >= 0) return true;
        cur = cur.parentNode;
      }
      return false;
    }

    for (var sI = 0; sI < sPairs.length; sI++) {
      (function (sp) {
        var sentKey = cItem.id + '::' + sp.sentence_id;
        var isHoverOpen = isHoverMode && !!state.activeHoverTrans[sentKey];
        var pairEl = h('div', {
          class: 'cwb-sentence-pair' + (isHoverMode ? ' cwb-pair-hoverable' : '') + (isHoverOpen ? ' trans-open' : ''),
          'data-sentence-id': sp.sentence_id
        });
        var origEl = h('div', { class: 'cwb-sentence-orig' });
        origEl.appendChild(h('span', { class: 'cwb-sent-num', text: sp.sentence_id + '.' }));

        var origText = sp.original;
        var curCards = kwCards.filter(function (kc) { return kc.sentence_id === sp.sentence_id; });
        var content = h('span', { class: 'cwb-sent-content' });
        content.appendChild(doc.createTextNode(' '));

        if (curCards.length === 0) {
          content.appendChild(doc.createTextNode(origText));
        } else {
          renderInlineAnnotatedText(
            content,
            origText,
            curCards,
            function (cd) { return cd.word; },
            function (targetCard) {
              return h('span', {
                class: 'cwb-kw-chip ' + (targetCard.word_type === 'real' ? 'kw-real' : 'kw-func') + (state.activeKeywordCardId === targetCard.card_id ? ' active' : ''),
                'data-card-id': targetCard.card_id,
                title: '点击查看考查义项与课内例句对照',
                onclick: function (e) {
                  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
                  var anchor = (e && (e.currentTarget || e.target)) || null;
                  toggleReadingNote('activeKeywordCardId', targetCard.card_id, anchor, function () {
                    return buildKeywordNote(targetCard);
                  });
                }
              }, [doc.createTextNode(targetCard.word)]);
            }
          );
        }
        origEl.appendChild(content);

        var hoverBtn = null;
        var toggleSentenceHover = function () {
          var nextOpen = !state.activeHoverTrans[sentKey];
          state.activeHoverTrans[sentKey] = nextOpen;
          if (pairEl.classList) {
            if (nextOpen) { pairEl.classList.add('trans-open'); pairEl.classList.remove('trans-suppressed'); }
            else { pairEl.classList.remove('trans-open'); pairEl.classList.add('trans-suppressed'); }
          }
          if (hoverBtn) {
            hoverBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
            hoverBtn.textContent = nextOpen ? '收起译文' : '译';
          }
        };

        if (isHoverMode) {
          hoverBtn = h('button', {
            type: 'button',
            class: 'btn sm cwb-hover-trans-btn',
            'aria-expanded': isHoverOpen ? 'true' : 'false',
            title: '点击展开/收起本句白话译文',
            text: isHoverOpen ? '收起译文' : '译',
            onclick: function (e) {
              if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
              toggleSentenceHover();
            }
          });
          origEl.appendChild(hoverBtn);
          pairEl.addEventListener('click', function (e) {
            var tgt = e && e.target;
            if (tgt && (isNodeInsideToken(tgt, pairEl, 'cwb-kw-chip') || isNodeInsideToken(tgt, pairEl, 'cwb-hover-trans-btn') || isNodeInsideToken(tgt, pairEl, 'cwb-sentence-trans'))) return;
            toggleSentenceHover();
          });
          pairEl.addEventListener('mouseleave', function () {
            if (pairEl.classList) pairEl.classList.remove('trans-suppressed');
          });
        }

        pairEl.appendChild(origEl);
        if (state.translationMode === 'parallel') {
          pairEl.appendChild(h('div', { class: 'cwb-sentence-trans', text: sp.translation }));
        } else if (state.translationMode === 'hover') {
          pairEl.appendChild(h('div', { class: 'cwb-sentence-trans cwb-trans-hover', text: sp.translation }));
        }
        if (sp.grammar_note) {
          pairEl.appendChild(h('div', { class: 'cwb-grammar-note', text: sp.grammar_note }));
        }
        sentenceList.appendChild(pairEl);
      })(sPairs[sI]);
    }
    classicRead.appendChild(sentenceList);
    readScroll.appendChild(classicRead);
    readScroll.appendChild(renderSelectionFloatBar());
    if (state.activeKeywordCardId) {
      var curCard = null;
      for (var cardIdx = 0; cardIdx < kwCards.length; cardIdx++) {
        if (kwCards[cardIdx].card_id === state.activeKeywordCardId) { curCard = kwCards[cardIdx]; break; }
      }
      if (curCard) readScroll.appendChild(buildKeywordNote(curCard));
    }
    leftCol.appendChild(readScroll);
    leftCol.appendChild(renderReadingFooter(classicList, curIdx, handleSelectClassic));
    bindReadingScrollProgress(readScroll);

    shell.appendChild(leftCol);
    shell.appendChild(renderColumnResizer(shell));

    // 右栏：题号圆点导航 + 作答/AI采意诊断/二稿复评/标答解析
    var rightCol = h('div', { class: 'cwb-classic-right cwb-panel-right' });
    var checks = cItem.comprehension_checks || [];
    var classicParas = sPairs.map(function (sp, idx) {
      return { index: sp.sentence_id || (idx + 1), text: sp.original || '' };
    });
    var classicMatText = sPairs.map(function (sp) { return sp.original || ''; }).join('\n');

    if (checks.length === 0) {
      rightCol.appendChild(h('div', { class: 'cwb-empty-state' }, [global.TransitionScenes && TransitionScenes.buildEmptyBadge ? TransitionScenes.buildEmptyBadge('empty', { compact: true }) : null, h('span', { text: '本篇暂无读懂检验主观题。' })]));
    } else {
      var activeCheckIdx = state.activeQuestionIdx[cItem.id] || 0;
      if (activeCheckIdx >= checks.length) activeCheckIdx = 0;

      var checkTabs = checks.map(function (chk, idx) {
        var ansKey = chk.id;
        var hasWritten = !!(draft.transAnswers[ansKey] && draft.transAnswers[ansKey].trim())
          || !!(draft.classicV2[ansKey] && draft.classicV2[ansKey].trim());
        var hasChecked = !!(draft.checkAnswers[ansKey] || draft.classicDiags[ansKey] || draft.classicDiag2[ansKey]);
        return {
          key: 'q-' + idx,
          label: String(idx + 1),
          title: '第 ' + (idx + 1) + ' 题（' + (chk.score || 0) + '分）',
          itemClass: 'cwb-qdot-tab ' + (hasChecked ? 'is-ok' : (hasWritten ? 'is-draft' : '')),
          panelBuilder: function (isActive) {
            var cSlice = buildEvalSlice(cItem.id, {
              id: cItem.id,
              type: 'classical_poetry',
              section: 'classical_poetry',
              source: cItem.source || '文言与古诗精读',
              title: cItem.title || '',
              materialParagraphs: classicParas,
              questionId: chk.id,
              stem: chk.stem || '',
              maxScore: chk.score || 4,
              rubric: chk.scoring_points || []
            });
            return buildQuestionAiPane({
              isActive: isActive,
              section: 'classical_poetry',
              itemId: cItem.id,
              qKey: ansKey,
              cardClass: 'cwb-check-card',
              badgeText: chk.type === 'translation' ? '画线句直译 (' + chk.score + '分)' : '深度理解 (' + chk.score + '分)',
              stem: chk.stem || '',
              maxScore: chk.score || 4,
              slice: cSlice,
              materialText: classicMatText,
              v1Map: draft.transAnswers,
              v2Map: draft.classicV2,
              showV2Map: draft.classicShowV2,
              diag1Map: draft.classicDiags,
              diag2Map: draft.classicDiag2,
              modelViewedMap: draft.checkAnswers,
              persistModelViewed: true,
              placeholderV1: '请在此输入您的规范翻译或理解作答（输入自动实时保存）...',
              submitV1Text: '提交 AI 采意诊断',
              modelBtnText: '对照高考标答与采分点',
              renderModelBox: function () {
                return h('div', { class: 'cwb-model-box' }, [
                  chk.model_translation ? h('div', { class: 'cwb-model-trans' }, [
                    h('strong', { text: '标准规范直译：' }),
                    doc.createTextNode(chk.model_translation)
                  ]) : null,
                  chk.model_answer ? h('div', { class: 'cwb-model-text' }, [
                    h('strong', { text: '参考深度解析：' }),
                    doc.createTextNode(chk.model_answer)
                  ]) : null,
                  h('div', { class: 'cwb-rubric-mini' }, [
                    h('strong', { text: '高考得分点精准拆解：' }),
                    h('ul', {}, (chk.scoring_points || []).map(function (spItem) {
                      return h('li', { text: spItem });
                    }))
                  ])
                ]);
              }
            });
          }
        };
      });

      rightCol.appendChild(buildTabSet({
        idPrefix: 'cwb-classic-q-' + cItem.id,
        ariaLabel: '文言读懂检验题目页签',
        rootClass: 'cwb-right-tabs-root',
        tablistClass: 'cwb-right-tablist cwb-qdot-tablist',
        panelsClass: 'cwb-right-tabpanels',
        activeKey: 'q-' + activeCheckIdx,
        onSelect: function (k) {
          state.activeQuestionIdx[cItem.id] = parseInt(k.split('-')[1], 10) || 0;
          rerender();
        },
        tabs: checkTabs
      }));
    }

    shell.appendChild(rightCol);
    view.appendChild(renderMobilePaneToggle());
    view.appendChild(shell);
    return view;
  }

  /* ---------------- 板块 4 渲染：文学潜台词与细节细读 ---------------- */

  function groupSubtextItems(list) {
    var foreignAuthors = { '契诃夫': 1 };
    var cnGroup = { title: '中国现当代散文与小说', items: [] };
    var foreignGroup = { title: '外国文学经典', items: [] };
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (foreignAuthors[it.author]) foreignGroup.items.push(it);
      else cnGroup.items.push(it);
    }
    var out = [];
    if (cnGroup.items.length > 0) out.push(cnGroup);
    if (foreignGroup.items.length > 0) out.push(foreignGroup);
    return out;
  }

  function renderLiteratureSubtextView(sItem, draft) {
    var doc = getDoc();
    var view = h('div', { class: 'cwb-section-view cwb-subtext-view' });
    var subtextList = getSubtextList();
    var curIdx = 0;
    for (var si = 0; si < subtextList.length; si++) {
      if (subtextList[si].id === sItem.id) { curIdx = si; break; }
    }

    var handleSelectSubtext = function (it) {
      if (state.currentSubtextId !== it.id) {
        flushPendingDraftSave();
        state.currentSubtextId = it.id;
        resetItemSwitchTransientState();
        updateTopbarTitles();
        rerender({ resetScroll: true });
      }
    };

    var pList = sItem.paragraphs || [];
    var subtexts = sItem.subtext_annotations || [];
    var themeTags = sItem.theme ? String(sItem.theme).split(/[、，]/).map(function (t) { return t.trim(); }).filter(Boolean) : [];

    var shell = h('div', {
      class: 'cwb-shell' + (state.railCollapsed ? ' is-rail-collapsed' : '') + (state.focusMode ? ' is-focus' : '') + ' mobile-pane-' + state.mobilePane,
      style: { '--cwb-work-w': state.workPaneWidth + 'px' }
    });

    shell.appendChild(renderItemRail({
      sectionKey: 'literature_subtext',
      items: subtextList,
      currentId: sItem.id,
      dirTitle: '文学潜台词与细节细读目录',
      groups: groupSubtextItems(subtextList),
      onSelect: handleSelectSubtext
    }));

    var leftCol = h('div', {
      class: 'cwb-subtext-left cwb-panel-left' + (!state.jargonHighlight ? ' cwb-hide-annotations' : ''),
      style: { '--cwb-read-size': state.readFontSize + 'px' }
    });

    leftCol.appendChild(renderReadingToolbar({
      metaLine: (sItem.author || '名家经典') + ' · ' + pList.length + ' 段',
      termCount: subtexts.length,
      termLabel: '潜台词'
    }));

    var readScroll = h('div', { class: 'cwb-read-scroll' });
    var subtextRead = h('div', { class: 'cwb-reading-column' });
    subtextRead.appendChild(h('h2', { class: 'cwb-article-title', text: sItem.title }));
    subtextRead.appendChild(h('div', { class: 'cwb-article-author-source', text: (sItem.author || '') + (sItem.source ? ' · ' + sItem.source : '') }));

    if (sItem.reading_guide) {
      subtextRead.appendChild(buildCollapsibleGuide(
        sItem.id,
        '细读切入路标',
        [h('p', { class: 'cwb-guide-text', text: sItem.reading_guide })],
        '',
        themeTags
      ));
    }

    var paragraphsContainer = h('div', { class: 'cwb-paragraphs' });
    for (var pI = 0; pI < pList.length; pI++) {
      var pObj = pList[pI];
      var pEl = h('div', { class: 'cwb-paragraph', 'data-paragraph-id': String(pObj.id) });
      pEl.appendChild(h('span', { class: 'cwb-p-num', text: 'P' + pObj.id }));

      var pText = pObj.text;
      var curSubs = subtexts.filter(function (st) { return st.paragraph_id === pObj.id; });

      if (curSubs.length === 0) {
        pEl.appendChild(h('span', { class: 'cwb-p-text', text: pText }));
      } else {
        var content = h('span', { class: 'cwb-p-text' });
        renderInlineAnnotatedText(
          content,
          pText,
          curSubs,
          function (st) { return st.quote; },
          function (sub) {
            return h('span', {
              class: 'cwb-subtext-quote' + (state.activeSubtextId === sub.id ? ' active' : ''),
              'data-subtext-id': sub.id,
              title: '点击破译未言之意的弦外之音',
              onclick: function (e) {
                var anchor = (e && (e.currentTarget || e.target)) || null;
                toggleReadingNote('activeSubtextId', sub.id, anchor, function () {
                  return buildSubtextNote(sub);
                });
              }
            }, [
              doc.createTextNode(sub.quote)
            ]);
          }
        );
        pEl.appendChild(content);
      }
      paragraphsContainer.appendChild(pEl);
    }
    subtextRead.appendChild(paragraphsContainer);

    var contrasts = sItem.contrastive_analyses || [];
    if (contrasts.length > 0) {
      var deck = h('div', { class: 'cwb-contrast-deck' }, [
        h('h3', { class: 'cwb-deck-title', text: '“名家原句 vs 平庸改写句”多维对比展台（融 30% 语用鉴赏）' })
      ]);
      for (var cI = 0; cI < contrasts.length; cI++) {
        var ct = contrasts[cI];
        var dComp = ct.dimensional_comparison || {};
        deck.appendChild(h('div', { class: 'cwb-contrast-card card' }, [
          h('div', { class: 'cwb-contrast-side-by-side' }, [
            h('div', { class: 'cwb-master-side' }, [
              h('div', { class: 'cwb-side-head', text: '名家原句（动词驱动 · 物态通感 · 克制冷峻）' }),
              h('div', { class: 'cwb-side-quote', text: ct.master_original })
            ]),
            h('div', { class: 'cwb-mediocre-side' }, [
              h('div', { class: 'cwb-side-head', text: '平庸改写句（心理直白说明 · 滥用副词 · 连词堆砌）' }),
              h('div', { class: 'cwb-side-quote', text: ct.mediocre_rewrite })
            ])
          ]),
          h('table', { class: 'cwb-matrix-table' }, [
            h('tbody', {}, [
              h('tr', {}, [h('td', { class: 'cwb-td-dim', text: '节奏与句式张力' }), h('td', { text: dComp.rhythm_and_syntax || '—' })]),
              h('tr', {}, [h('td', { class: 'cwb-td-dim', text: '意象密度与感官通感' }), h('td', { text: dComp.imagery_density || '—' })]),
              h('tr', {}, [h('td', { class: 'cwb-td-dim', text: '语用修辞表现力' }), h('td', { text: dComp.rhetorical_efficacy || '—' })])
            ])
          ]),
          h('div', { class: 'cwb-takeaway-box' }, [
            h('strong', { text: '写作迁移启示：' }),
            doc.createTextNode(ct.writing_takeaway || '—')
          ])
        ]));
      }
      subtextRead.appendChild(deck);
    }

    readScroll.appendChild(subtextRead);
    readScroll.appendChild(renderSelectionFloatBar());
    if (state.activeSubtextId) {
      var activeSub = null;
      for (var subIdx = 0; subIdx < subtexts.length; subIdx++) {
        if (subtexts[subIdx].id === state.activeSubtextId) { activeSub = subtexts[subIdx]; break; }
      }
      if (activeSub) readScroll.appendChild(buildSubtextNote(activeSub));
    }
    leftCol.appendChild(readScroll);
    leftCol.appendChild(renderReadingFooter(subtextList, curIdx, handleSelectSubtext));
    bindReadingScrollProgress(readScroll);

    shell.appendChild(leftCol);
    shell.appendChild(renderColumnResizer(shell));

    var rightCol = h('div', { class: 'cwb-subtext-right cwb-panel-right' });
    var questions = sItem.reading_questions || [];
    var subtextParas = pList.map(function (p, idx) {
      return { index: p.id || (idx + 1), text: p.text || '' };
    });
    var subtextMatText = pList.map(function (p) { return p.text || ''; }).join('\n');

    if (questions.length === 0) {
      rightCol.appendChild(h('div', { class: 'cwb-empty-state' }, [global.TransitionScenes && TransitionScenes.buildEmptyBadge ? TransitionScenes.buildEmptyBadge('empty', { compact: true }) : null, h('span', { text: '本篇暂无细读思考题。' })]));
    } else {
      var activeQIdx = state.activeQuestionIdx[sItem.id] || 0;
      if (activeQIdx >= questions.length) activeQIdx = 0;

      var qTabs = questions.map(function (ques, qIdx) {
        var qKey = ques.id;
        var hasWritten = !!(draft.subtextAnswers[qKey] && draft.subtextAnswers[qKey].trim())
          || !!(draft.subtextV2[qKey] && draft.subtextV2[qKey].trim());
        var viewedModel = !!(state.subtextModelOpen[qKey] || draft.subtextDiags[qKey] || draft.subtextDiag2[qKey]);
        return {
          key: 'q-' + qIdx,
          label: String(qIdx + 1),
          title: '第 ' + (qIdx + 1) + ' 题（' + (ques.score || 0) + '分）',
          itemClass: 'cwb-qdot-tab ' + (viewedModel ? 'is-ok' : (hasWritten ? 'is-draft' : '')),
          panelBuilder: function (isActive) {
            var sAnswer = draft.subtextAnswers[qKey] || '';
            var sSlice = buildEvalSlice(sItem.id, {
              id: sItem.id,
              type: 'literature_subtext',
              section: 'literature_subtext',
              source: sItem.source || '文学细读经典',
              title: sItem.title || '',
              materialParagraphs: subtextParas,
              questionId: ques.id,
              stem: ques.stem || '',
              maxScore: ques.score || 6,
              rubric: ques.rubric || []
            });
            return buildQuestionAiPane({
              isActive: isActive,
              section: 'literature_subtext',
              itemId: sItem.id,
              qKey: qKey,
              cardClass: 'cwb-question-card',
              badgeText: '细读思考题 (' + ques.score + '分)',
              stem: ques.stem || '',
              extraTop: buildCompactTrapsBar('subtext-' + qKey, ques.thinking_flaws_to_avoid, [], countInsertedQuotes(sAnswer)),
              maxScore: ques.score || 6,
              slice: sSlice,
              materialText: subtextMatText,
              v1Map: draft.subtextAnswers,
              v2Map: draft.subtextV2,
              showV2Map: draft.subtextShowV2,
              diag1Map: draft.subtextDiags,
              diag2Map: draft.subtextDiag2,
              modelViewedMap: state.subtextModelOpen,
              persistModelViewed: false,
              placeholderV1: '请结合反常动作、物态化细节与语境展开细读深度分析（选中原文按 Q 可引用）...',
              submitV1Text: '提交 AI 细读诊断',
              modelBtnText: '查看名家深度解析标答',
              renderModelBox: function () {
                return h('div', { class: 'cwb-model-box' }, [
                  h('div', { class: 'cwb-model-head', text: '官方满分深度解析标答：' }),
                  h('div', { class: 'cwb-model-text', text: ques.model_answer || '' }),
                  h('div', { class: 'cwb-rubric-mini' }, [
                    h('strong', { text: '采分量表要点：' }),
                    h('ul', {}, (ques.rubric || []).map(function (rb) { return h('li', { text: rb }); }))
                  ])
                ]);
              }
            });
          }
        };
      });

      rightCol.appendChild(buildTabSet({
        idPrefix: 'cwb-subtext-q-' + sItem.id,
        ariaLabel: '文学细读思考题目页签',
        rootClass: 'cwb-right-tabs-root',
        tablistClass: 'cwb-right-tablist cwb-qdot-tablist',
        panelsClass: 'cwb-right-tabpanels',
        activeKey: 'q-' + activeQIdx,
        onSelect: function (k) {
          state.activeQuestionIdx[sItem.id] = parseInt(k.split('-')[1], 10) || 0;
          rerender();
        },
        tabs: qTabs
      }));
    }

    shell.appendChild(rightCol);
    view.appendChild(renderMobilePaneToggle());
    view.appendChild(shell);
    return view;
  }

  /* ---------------- AI 诊断纵向直铺卡片（消除三层子页签） ---------------- */

  function renderDiagnosisCard(diag) {
    var card = h('div', { class: 'cwb-diag-card' });
    var score = (diag && diag.score) || { earned: 0, total: 6, percentage: 0 };
    var totalScore = score.total || 6;
    var earned = score.earned != null ? score.earned : 0;
    var pct = score.percentage != null ? score.percentage : Math.round((earned / totalScore) * 100);
    var isDegraded = !!(diag && diag.isDegraded);

    var kpList = (diag && Array.isArray(diag.key_points)) ? diag.key_points : [];
    var flawsList = (diag && Array.isArray(diag.thinking_flaws)) ? diag.thinking_flaws : [];
    var socList = (diag && Array.isArray(diag.socratic_guidance)) ? diag.socratic_guidance : [];
    var hasRewrite = !!(diag && diag.rewrite_suggestions);

    // 统计引文核验情况
    var unverifiedCnt = 0;
    for (var fi = 0; fi < flawsList.length; fi++) {
      if (flawsList[fi].quote_unverified || flawsList[fi].evidence_unverified) unverifiedCnt++;
    }

    var verdictText = isDegraded ? '离线自查已完成（待在线复评）'
      : (pct >= 85 ? '逻辑闭环严密，采意精准' : (pct >= 60 ? '抓住了主干，仍有可补环节' : '建议先补齐核心因果链再重写'));

    // 1. 得分英雄卡（保留 'X / Y 分' 文本兼容 M14 测试）
    var ringPct = Math.max(4, Math.min(100, pct));
    card.appendChild(h('div', { class: 'cwb-diag-hero' }, [
      h('div', {
        class: 'cwb-diag-ring',
        style: { '--cwb-pct': String(ringPct) }
      }, [
        h('span', { class: 'cwb-diag-ring-val', text: String(earned) })
      ]),
      h('div', { class: 'cwb-diag-hero-body' }, [
        h('div', { class: 'cwb-diag-hero-meta' }, [
          h('span', { class: 'cwb-diag-score-text', text: '采意得分 · ' + earned + ' / ' + totalScore + ' 分 · ' + pct + '%' }),
          h('span', {
            class: isDegraded ? 'badge warn cwb-badge-degraded' : 'badge ok cwb-badge-green',
            text: isDegraded ? '离线降级自查' : 'AI 深度诊断已完成'
          })
        ]),
        h('div', { class: 'cwb-diag-verdict', text: verdictText }),
        h('div', { class: 'cwb-diag-pills' }, [
          unverifiedCnt === 0
            ? h('span', { class: 'cwb-chip-pill is-ok', text: '引文核验通过 ✓' })
            : h('span', { class: 'cwb-chip-pill is-warn', text: '引文待核实 ' + unverifiedCnt + ' 处' }),
          flawsList.length > 0
            ? h('span', { class: 'cwb-chip-pill is-warn', text: '思维漏洞 ' + flawsList.length + ' 项' })
            : h('span', { class: 'cwb-chip-pill is-ok', text: '零思维漏洞' })
        ])
      ])
    ]));

    if (isDegraded || (diag && diag.score_is_offline_placeholder)) {
      card.appendChild(h('div', {
        class: 'cwb-diag-degraded-note',
        text: (diag.degradedReason ? '离线降级提示（' + diag.degradedReason + '）：' : '离线降级提示：') + '离线自查占位提示，非在线 AI 真实评分；以下为格式与字数自检结果，恢复在线后可重评。'
      }));
    }

    // 二稿增量复评条
    if (diag && (diag.incremental_review_unavailable || diag.incremental_score || diag.flaw_elimination)) {
      var v2Strip = h('div', { class: 'cwb-diag-v2-strip' });
      if (diag.incremental_review_unavailable) {
        v2Strip.appendChild(h('span', { class: 'badge warn cwb-diag-delta-pill unavailable', text: '二稿增量复评不可用' }));
        v2Strip.appendChild(h('span', {
          class: 'cwb-diag-v2-text',
          text: diag.incremental_review_unavailable.reason || '本次未取得在线模型复评，暂不作提分或漏洞消除判定。'
        }));
      } else {
        if (diag.incremental_score) {
          var inc = diag.incremental_score;
          var delta = inc.delta;
          var deltaCls = 'badge cwb-diag-delta-pill';
          var deltaText = '复评对比';
          if (typeof delta === 'number') {
            if (delta > 0) { deltaCls += ' ok is-up'; deltaText = '+' + delta + ' 分'; }
            else if (delta === 0) { deltaCls += ' is-flat'; deltaText = '持平 0 分'; }
            else { deltaCls += ' bad is-down'; deltaText = delta + ' 分'; }
          }
          v2Strip.appendChild(h('span', { class: deltaCls, text: deltaText }));
          if (inc.judgment) v2Strip.appendChild(h('span', { class: 'cwb-diag-v2-text', text: inc.judgment }));
        }
        if (diag.flaw_elimination) {
          var fe = diag.flaw_elimination;
          v2Strip.appendChild(h('span', {
            class: 'cwb-diag-elim-pill',
            text: fe.judgment || ('漏洞消除 ' + (fe.eliminated_count || 0) + ' 项 · 留存 ' + (fe.retained_count || 0) + ' 项')
          }));
        }
      }
      card.appendChild(v2Strip);
    }

    var perfLabel = function (perf) {
      if (perf === 'hit') return { text: '完整命中', cls: 'status-hit', pct: 100 };
      if (perf === 'partial') return { text: '部分命中', cls: 'status-partial', pct: 55 };
      if (perf === 'miss') return { text: '未命中', cls: 'status-miss', pct: 8 };
      return { text: perf || '待完善', cls: 'status-partial', pct: 50 };
    };

    // 2. 采意得分维度条（纵向直接展开）
    if (kpList.length > 0) {
      card.appendChild(h('div', { class: 'cwb-diag-section' }, [
        h('div', { class: 'cwb-diag-sec-head' }, [
          h('span', { class: 'cwb-diag-sec-title', text: '采意得分维度' }),
          h('span', { class: 'cwb-diag-sec-count', text: String(kpList.length) })
        ]),
        h('div', { class: 'cwb-points-list' }, kpList.map(function (kp) {
          var stInfo = perfLabel(kp.student_performance);
          return h('div', { class: 'cwb-point-item ' + stInfo.cls }, [
            h('div', { class: 'cwb-point-head' }, [
              h('span', { class: 'cwb-point-name', text: '【' + (kp.point || '采意点') + '】' }),
              h('span', { class: 'cwb-point-status ' + stInfo.cls, text: stInfo.text })
            ]),
            h('div', { class: 'cwb-point-bar-track' }, [
              h('div', { class: 'cwb-point-bar-fill ' + stInfo.cls, style: { width: stInfo.pct + '%' } })
            ]),
            (kp.analysis || kp.standard_meaning) ? h('p', { class: 'cwb-point-analysis', text: kp.analysis || kp.standard_meaning || '' }) : null
          ]);
        }))
      ]));
    }

    // 3. 思维漏洞（支持定位原文）
    card.appendChild(h('div', { class: 'cwb-diag-section' }, [
      h('div', { class: 'cwb-diag-sec-head' }, [
        h('span', { class: 'cwb-diag-sec-title', text: '思维漏洞' }),
        h('span', { class: 'cwb-diag-sec-count is-warn', text: String(flawsList.length) })
      ]),
      flawsList.length === 0
        ? h('div', { class: 'cwb-empty-state sm' }, [global.TransitionScenes && TransitionScenes.buildEmptyBadge ? TransitionScenes.buildEmptyBadge('done', { compact: true }) : null, h('span', { text: '未检出明显思维漏洞，论证链条较为完整。' })])
        : h('div', { class: 'cwb-flaws-list' }, flawsList.map(function (fl) {
            var diagText = fl.diagnosis || fl.reason || '';
            var evText = fl.text_evidence || fl.evidence || '';
            return h('div', { class: 'cwb-flaw-alert' }, [
              h('div', { class: 'cwb-flaw-top' }, [
                h('div', { class: 'cwb-flaw-type', text: fl.flaw_type || fl.type || '思维漏洞' }),
                evText ? h('button', {
                  type: 'button',
                  class: 'cwb-locate-btn',
                  text: '定位原文 ↗',
                  onclick: function () { locateTextInReading(evText); }
                }) : null
              ]),
              fl.student_quote ? h('div', { class: 'cwb-flaw-quote' }, [
                getDoc().createTextNode('原文定格：“' + fl.student_quote + '” '),
                fl.quote_unverified ? h('span', { class: 'badge warn cwb-unverified-tag', text: '引文未核实' }) : null
              ]) : null,
              evText ? h('div', { class: 'cwb-flaw-evidence' }, [
                getDoc().createTextNode('文本依据：“' + evText + '” '),
                fl.evidence_unverified ? h('span', { class: 'badge warn cwb-unverified-tag', text: '依据未核实' }) : null
              ]) : null,
              diagText ? h('div', { class: 'cwb-flaw-reason', text: diagText }) : null
            ]);
          }))
    ]));

    // 4. 启发与建议
    if (socList.length > 0 || hasRewrite) {
      card.appendChild(h('div', { class: 'cwb-diag-section' }, [
        h('div', { class: 'cwb-diag-sec-head' }, [
          h('span', { class: 'cwb-diag-sec-title', text: '启发与建议' }),
          socList.length > 0 ? h('span', { class: 'cwb-diag-sec-count is-info', text: String(socList.length) }) : null
        ]),
        socList.length > 0 ? h('div', { class: 'cwb-socratic-list' }, socList.map(function (sg, idx) {
          var sgObj = (typeof sg === 'string') ? { inquiry: sg } : (sg || {});
          var hintText = sgObj.exploration_hint || sgObj.hint || '';
          return h('div', { class: 'cwb-socratic-item' }, [
            h('span', { class: 'cwb-socratic-idx', text: String(idx + 1) }),
            h('div', { class: 'cwb-socratic-body' }, [
              sgObj.trigger_word ? h('span', { class: 'badge cwb-trigger-tag', text: '触发词：' + sgObj.trigger_word }) : null,
              h('p', { class: 'cwb-socratic-inquiry', text: sgObj.inquiry || sgObj.question || '' }),
              hintText ? h('p', { class: 'cwb-socratic-hint', text: '提示：' + hintText }) : null
            ])
          ]);
        })) : null,
        hasRewrite ? h('div', { class: 'cwb-rewrite-guide-box' }, [
          h('div', { class: 'cwb-guide-title', text: '针对性升格重写建议：' }),
          h('div', { class: 'cwb-rewrite-guide-text', text: diag.rewrite_suggestions })
        ]) : null
      ]));
    }

    // 5. 证据边界提示
    card.appendChild(h('div', {
      class: 'cwb-diag-boundary-note',
      text: 'ⓘ AI 采意批改仅作训练反馈，不计入五科客观掌握度'
    }));

    return card;
  }

  /* ---------------- Ctrl K 快速跳转命令面板 & 快捷键速查 ---------------- */

  function collectCommandEntries(query) {
    var q = String(query || '').trim().toLowerCase();
    var out = [];

    var pushItem = function (group, title, sub, action) {
      var hay = (title + ' ' + sub).toLowerCase();
      if (q && hay.indexOf(q) < 0) return;
      out.push({ group: group, title: title, sub: sub, action: action });
    };

    var deepList = getDeepReadingList();
    for (var i = 0; i < deepList.length; i++) {
      (function (it) {
        var st = getItemStatus('deep_reading', it);
        pushItem('篇目', (it.domain_code || '') + ' ' + it.title, '信息类阅读 · ' + st.subText, function () {
          flushPendingDraftSave();
          state.currentSection = 'deep_reading';
          state.currentDeepId = it.id;
          resetItemSwitchTransientState();
          state.cmdPaletteOpen = false;
          updateTopbarTitles();
          rerender();
        });
        var jgs = it.jargon_glossary || [];
        for (var j = 0; j < jgs.length; j++) {
          (function (jg) {
            pushItem('术语', jg.term, (it.domain_code || '') + ' · P' + (jg.context_paragraph || 1) + ' · ' + (jg.plain_explanation || '').slice(0, 24), function () {
              flushPendingDraftSave();
              state.currentSection = 'deep_reading';
              state.currentDeepId = it.id;
              resetItemSwitchTransientState();
              state.activeJargonId = jg.id;
              state.cmdPaletteOpen = false;
              updateTopbarTitles();
              rerender();
            });
          })(jgs[j]);
        }
      })(deepList[i]);
    }

    var essayPrompts = getEssayPrompts();
    for (var ei = 0; ei < essayPrompts.length; ei++) {
      (function (ep) {
        var est = getItemStatus('writing', ep);
        pushItem('思辨写作', ep.title, '高考作文答题卡 · ' + est.subText, function () {
          flushPendingDraftSave();
          state.currentSection = 'writing';
          state.currentEssayPromptId = ep.id;
          resetItemSwitchTransientState();
          state.cmdPaletteOpen = false;
          updateTopbarTitles();
          rerender();
        });
      })(essayPrompts[ei]);
    }

    var classics = getClassicList();
    for (var ci = 0; ci < classics.length; ci++) {
      (function (c) {
        pushItem('篇目', (c.code || '') + ' ' + c.title, '文言与古诗 · ' + (c.author || ''), function () {
          flushPendingDraftSave();
          state.currentSection = 'classical_poetry';
          state.currentClassicId = c.id;
          resetItemSwitchTransientState();
          state.cmdPaletteOpen = false;
          updateTopbarTitles();
          rerender();
        });
      })(classics[ci]);
    }

    var subtexts = getSubtextList();
    for (var si = 0; si < subtexts.length; si++) {
      (function (s) {
        pushItem('篇目', (s.code || '') + ' ' + s.title, '文学细读 · ' + (s.author || ''), function () {
          flushPendingDraftSave();
          state.currentSection = 'literature_subtext';
          state.currentSubtextId = s.id;
          resetItemSwitchTransientState();
          state.cmdPaletteOpen = false;
          updateTopbarTitles();
          rerender();
        });
      })(subtexts[si]);
    }

    pushItem('命令', '切换到 信息类阅读', 'Alt+1', function () { state.cmdPaletteOpen = false; switchSection('deep_reading'); });
    pushItem('命令', '切换到 思辨写作（高考作文）', 'Alt+2', function () { state.cmdPaletteOpen = false; switchSection('writing'); });
    pushItem('命令', '切换到 文言与古诗', 'Alt+3', function () { state.cmdPaletteOpen = false; switchSection('classical_poetry'); });
    pushItem('命令', '切换到 文学细读', 'Alt+4', function () { state.cmdPaletteOpen = false; switchSection('literature_subtext'); });
    pushItem('命令', '只看待二稿篇目', '筛选待修改二稿的篇目', function () {
      state.cmdPaletteOpen = false;
      state.railFilter = 'wait_v2';
      state.railCollapsed = false;
      state.focusMode = false;
      rerender();
    });
    pushItem('命令', '切换专注模式', 'Ctrl+\\', function () { state.cmdPaletteOpen = false; state.focusMode = !state.focusMode; rerender(); });

    return out.slice(0, 14);
  }

  function renderCommandPalette() {
    if (!state.cmdPaletteOpen) return null;
    var results = collectCommandEntries(state.cmdPaletteQuery);
    if (state.cmdPaletteActiveIdx >= results.length) state.cmdPaletteActiveIdx = 0;

    var listBox = h('div', { class: 'cwb-cmd-list' });
    var renderCmdList = function (items) {
      while (listBox.firstChild) listBox.removeChild(listBox.firstChild);
      if (items.length === 0) {
        listBox.appendChild(h('div', { class: 'cwb-empty-state sm' }, [global.TransitionScenes && TransitionScenes.buildEmptyBadge ? TransitionScenes.buildEmptyBadge('search', { compact: true }) : null, h('span', { text: '没有匹配的篇目、术语或命令' })]));
        return;
      }
      var lastGroup = '';
      for (var i = 0; i < items.length; i++) {
        (function (it, idx) {
          if (it.group !== lastGroup) {
            lastGroup = it.group;
            listBox.appendChild(h('div', { class: 'cwb-cmd-group', text: it.group }));
          }
          listBox.appendChild(h('button', {
            type: 'button',
            class: 'cwb-cmd-item' + (idx === state.cmdPaletteActiveIdx ? ' active' : ''),
            onclick: function () { it.action(); }
          }, [
            h('span', { class: 'cwb-cmd-item-title', text: it.title }),
            h('span', { class: 'cwb-cmd-item-sub', text: it.sub })
          ]));
        })(items[i], i);
      }
    };
    renderCmdList(results);

    return h('div', {
      class: 'cwb-modal-backdrop',
      onclick: function (e) {
        if (e && e.target === e.currentTarget) { state.cmdPaletteOpen = false; rerender(); }
      }
    }, [
      h('div', {
        class: 'cwb-command card',
        role: 'dialog',
        'aria-label': '快速跳转篇目、术语或命令'
      }, [
        h('div', { class: 'cwb-cmd-input-row' }, [
          h('span', { class: 'cwb-cmd-icon', text: '⌕' }),
          h('input', {
            id: 'cwbCmdInput',
            class: 'cwb-cmd-input',
            placeholder: '搜索篇目、术语、作文题或命令...',
            value: state.cmdPaletteQuery || '',
            oninput: function (e) {
              state.cmdPaletteQuery = e.target.value || '';
              state.cmdPaletteActiveIdx = 0;
              results = collectCommandEntries(state.cmdPaletteQuery);
              renderCmdList(results);
            },
            onkeydown: function (e) {
              if (!e) return;
              if (e.key === 'ArrowDown') {
                if (typeof e.preventDefault === 'function') e.preventDefault();
                if (results.length > 0) {
                  state.cmdPaletteActiveIdx = (state.cmdPaletteActiveIdx + 1) % results.length;
                  renderCmdList(results);
                }
              } else if (e.key === 'ArrowUp') {
                if (typeof e.preventDefault === 'function') e.preventDefault();
                if (results.length > 0) {
                  state.cmdPaletteActiveIdx = (state.cmdPaletteActiveIdx - 1 + results.length) % results.length;
                  renderCmdList(results);
                }
              } else if (e.key === 'Enter') {
                if (typeof e.preventDefault === 'function') e.preventDefault();
                if (results[state.cmdPaletteActiveIdx]) results[state.cmdPaletteActiveIdx].action();
              }
            }
          }),
          h('kbd', { class: 'cwb-kbd', text: 'Esc' })
        ]),
        listBox,
        h('div', { class: 'cwb-cmd-foot', text: '↑↓ 选择 · ↵ 打开 · Esc 关闭' })
      ])
    ]);
  }

  function renderShortcutHelpModal() {
    if (!state.shortcutHelpOpen) return null;
    var rows = [
      ['Alt 1–4', '切换四大板块'],
      ['[ / ]', '上一篇 / 下一篇'],
      ['Ctrl K', '快速跳转篇目、术语、题目'],
      ['Q', '选中原文后带段落号引用到作答'],
      ['Ctrl ↵', '提交 AI 诊断 / 进入下一步'],
      ['Ctrl \\', '专注模式（收起左侧篇目栏）'],
      ['G', '展开 / 收起导读'],
      ['Alt ← →', '在作答步骤间前后切换'],
      ['Esc', '关闭浮窗 / 命令面板']
    ];
    return h('div', {
      class: 'cwb-modal-backdrop',
      onclick: function (e) {
        if (e && e.target === e.currentTarget) { state.shortcutHelpOpen = false; rerender(); }
      }
    }, [
      h('div', {
        class: 'cwb-shortcut-modal card',
        role: 'dialog',
        'aria-label': '快捷键速查'
      }, [
        h('div', { class: 'cwb-popover-head' }, [
          h('strong', { class: 'cwb-popover-title', text: '键盘快捷键' }),
          h('button', {
            type: 'button',
            class: 'btn sm cwb-btn-close-sm',
            text: '关闭 (Esc)',
            onclick: function () { state.shortcutHelpOpen = false; rerender(); }
          })
        ]),
        h('div', { class: 'cwb-shortcut-grid' }, rows.map(function (r) {
          return h('div', { class: 'cwb-shortcut-row' }, [
            h('kbd', { class: 'cwb-kbd', text: r[0] }),
            h('span', { class: 'cwb-shortcut-desc', text: r[1] })
          ]);
        })),
        h('div', { class: 'cwb-shortcut-note', text: '单字母快捷键仅在焦点不在输入框内时触发；Ctrl / Alt 组合键随时可用。' })
      ])
    ]);
  }

  /* ---------------- 极简聚焦微练单屏（mode: 'micro'） ---------------- */

  function renderMicroWorkbenchView() {
    var sec = state.currentSection || 'deep_reading';
    var item = null;
    if (sec === 'classical_poetry') item = getClassicItem(state.currentClassicId);
    else if (sec === 'deep_reading') item = getDeepReadingItem(state.currentDeepId);
    else if (sec === 'literature_subtext') item = getSubtextItem(state.currentSubtextId);
    else item = getEssayPromptItem(state.currentEssayPromptId);
    if (!item) return h('div', { class: 'cwb-micro-view' }, [h('p', { text: '未找到对应微练篇目。' })]);

    var draft = getItemDraft(item.id);
    var materialNodes = [];
    var materialMeta = [item.author, item.source].filter(Boolean).join(' · ');
    var promptText = '';
    var answerVal = '';
    var onAnswerChange = null;
    var activeDiag = null;
    var evalTaskKey = '';
    var onSubmitMicro = null;
    var modelAnswerText = '';

    if (sec === 'classical_poetry') {
      var sPairs = item.sentence_pairs || [];
      var checks = item.comprehension_checks || [];
      var chk = checks[0] || null;
      var targetSentId = chk && chk.target_sentence_id ? Number(chk.target_sentence_id) : 0;
      var chosenPairs = [];
      if (targetSentId > 0) {
        for (var si = 0; si < sPairs.length; si++) {
          var sidNum = Number(sPairs[si].sentence_id || 0);
          if (sidNum >= targetSentId - 1 && sidNum <= targetSentId + 1) chosenPairs.push(sPairs[si]);
        }
      } else if (sPairs.length <= 6) {
        chosenPairs = sPairs.slice();
      } else {
        chosenPairs = sPairs.slice(0, 3);
      }
      for (var ci = 0; ci < chosenPairs.length; ci++) {
        var sp = chosenPairs[ci];
        var isTargetSent = targetSentId > 0 && Number(sp.sentence_id) === targetSentId;
        var sentCls = 'cwb-micro-sent' + (isTargetSent ? ' is-target' : (targetSentId > 0 ? ' is-context' : ''));
        materialNodes.push(h('p', { class: sentCls, text: sp.original || '' }));
      }
      if (chk) {
        promptText = chk.stem || '';
        draft.transAnswers = draft.transAnswers || {};
        draft.classicDiags = draft.classicDiags || {};
        answerVal = draft.transAnswers[chk.id] || '';
        onAnswerChange = function (val) {
          var liveD = getItemDraft(item.id);
          liveD.transAnswers = liveD.transAnswers || {};
          liveD.transAnswers[chk.id] = val;
          scheduleDraftSave();
        };
        activeDiag = draft.classicDiags[chk.id] || null;
        evalTaskKey = 'micro:classic:' + item.id + ':' + chk.id;
        var classicParas = chosenPairs.map(function (pRow, idx) {
          return { index: pRow.sentence_id || (idx + 1), text: pRow.original || '' };
        });
        var classicMatText = chosenPairs.map(function (pRow) { return pRow.original || ''; }).join('\n');
        var cSlice = buildEvalSlice(item.id, {
          id: item.id,
          type: 'classical_poetry',
          section: 'classical_poetry',
          source: item.source || '文言与古诗微练',
          title: item.title || '',
          materialParagraphs: classicParas,
          questionId: chk.id,
          stem: chk.stem || '',
          maxScore: chk.score || 4,
          rubric: chk.scoring_points || []
        });
        onSubmitMicro = function () {
          var txt = String(draft.transAnswers[chk.id] || '').trim();
          if (!txt) { toast('请先写下你的作答再提交 AI 诊改'); return; }
          var tid = item.id;
          var qid = chk.id;
          runWorkbenchEval(evalTaskKey, {
            slice: cSlice,
            section: 'classical_poetry',
            question: cSlice.question,
            studentAnswer: txt,
            materialText: classicMatText,
            version: 1
          }, function (diag) {
            var latest = getItemDraft(tid);
            latest.classicDiags = latest.classicDiags || {};
            latest.classicDiags[qid] = diag;
          }, 'AI 诊改服务异常');
        };
        var mParts = [];
        if (chk.model_translation) mParts.push('标准规范直译：\n' + chk.model_translation);
        if (chk.model_answer) mParts.push('参考解析：\n' + chk.model_answer);
        if (Array.isArray(chk.scoring_points) && chk.scoring_points.length) {
          mParts.push('采分点：\n' + chk.scoring_points.join('\n'));
        }
        modelAnswerText = mParts.join('\n\n');
      }
    } else if (sec === 'deep_reading') {
      var pList = item.text_paragraphs || [];
      var focusParas = pList.slice(0, Math.min(3, pList.length));
      for (var pi = 0; pi < focusParas.length; pi++) {
        materialNodes.push(h('p', { class: 'cwb-micro-sent', text: focusParas[pi].text || '' }));
      }
      var dcObj = item.dialectical_confrontation || {};
      var fsObj = item.feynman_summary || {};
      promptText = dcObj.question || fsObj.prompt || '请结合选段作答并说明核心论证思路。';
      answerVal = draft.confrontation || '';
      onAnswerChange = function (val) {
        draft.confrontation = val;
        scheduleDraftSave();
      };
      activeDiag = draft.diag2 || null;
      evalTaskKey = 'micro:deep:' + item.id;
      var confRubric = dcObj.scoring_criteria || [];
      var confMax = 0;
      for (var cr = 0; cr < confRubric.length; cr++) confMax += (confRubric[cr].score || 2);
      var matParas = focusParas.map(function (pRow, idx) { return { index: pRow.id || (idx + 1), text: pRow.text || '' }; });
      var matText = focusParas.map(function (pRow) { return pRow.text || ''; }).join('\n');
      var dSlice = buildEvalSlice(item.id, {
        id: item.id,
        type: 'modern_info',
        section: 'deep_reading',
        source: item.source || '信息类阅读微练',
        title: item.title || '',
        materialParagraphs: matParas,
        questionId: item.id + '-Q',
        stem: promptText,
        maxScore: confMax || 6,
        rubric: confRubric
      });
      onSubmitMicro = function () {
        var txt = String(draft.confrontation || '').trim();
        if (!txt) { toast('请先写下你的作答再提交 AI 诊改'); return; }
        var tid = item.id;
        runWorkbenchEval(evalTaskKey, {
          slice: dSlice,
          section: 'deep_reading',
          question: dSlice.question,
          studentAnswer: txt,
          materialText: matText,
          version: 1
        }, function (diag) {
          var latest = getItemDraft(tid);
          latest.diag2 = diag;
        }, 'AI 诊改服务异常');
      };
      modelAnswerText = dcObj.model_response || fsObj.model_summary || '';
    } else if (sec === 'literature_subtext') {
      var sList = item.text_paragraphs || [];
      var sFocus = sList.slice(0, Math.min(3, sList.length));
      for (var li = 0; li < sFocus.length; li++) {
        materialNodes.push(h('p', { class: 'cwb-micro-sent', text: sFocus[li].text || '' }));
      }
      var rq = (item.reading_questions || [])[0] || null;
      if (rq) {
        promptText = rq.stem || '';
        draft.subtextAnswers = draft.subtextAnswers || {};
        draft.subtextDiags = draft.subtextDiags || {};
        answerVal = draft.subtextAnswers[rq.id] || '';
        onAnswerChange = function (val) {
          draft.subtextAnswers[rq.id] = val;
          scheduleDraftSave();
        };
        activeDiag = draft.subtextDiags[rq.id] || null;
        evalTaskKey = 'micro:subtext:' + item.id + ':' + rq.id;
        var sSlice = buildEvalSlice(item.id, {
          id: item.id,
          type: 'literature',
          section: 'literature_subtext',
          source: item.source || '文学细读微练',
          title: item.title || '',
          materialParagraphs: sFocus.map(function (pRow, idx) { return { index: pRow.id || (idx + 1), text: pRow.text || '' }; }),
          questionId: rq.id,
          stem: promptText,
          maxScore: rq.score || 6,
          rubric: rq.scoring_points || []
        });
        onSubmitMicro = function () {
          var txt = String(draft.subtextAnswers[rq.id] || '').trim();
          if (!txt) { toast('请先写下你的作答再提交 AI 诊改'); return; }
          var tid = item.id;
          var qid = rq.id;
          runWorkbenchEval(evalTaskKey, {
            slice: sSlice,
            section: 'literature_subtext',
            question: sSlice.question,
            studentAnswer: txt,
            materialText: sFocus.map(function (pRow) { return pRow.text || ''; }).join('\n'),
            version: 1
          }, function (diag) {
            var latest = getItemDraft(tid);
            latest.subtextDiags = latest.subtextDiags || {};
            latest.subtextDiags[qid] = diag;
          }, 'AI 诊改服务异常');
        };
        modelAnswerText = rq.model_answer || '';
      }
    } else {
      materialNodes.push(h('p', { class: 'cwb-micro-sent', text: item.material || item.prompt || '' }));
      promptText = '请围绕材料写出你的审题立意与核心论证段（约 250 字）。';
      answerVal = draft.v1 || '';
      onAnswerChange = function (val) {
        draft.v1 = val;
        scheduleDraftSave();
      };
      activeDiag = draft.diag1 || null;
      evalTaskKey = 'micro:writing:' + item.id;
      var wSlice = buildEvalSlice(item.id, {
        id: item.id,
        type: 'writing',
        section: 'writing',
        writingGranularity: 'skeleton',
        source: item.source || '思辨写作微练',
        title: item.title || '',
        materialParagraphs: [{ index: 1, text: item.material || '' }],
        questionId: item.id + '-MICRO',
        stem: promptText,
        maxScore: 60,
        rubric: []
      });
      onSubmitMicro = function () {
        var txt = String(draft.v1 || '').trim();
        if (!txt) { toast('请先写下你的作答再提交 AI 诊改'); return; }
        var tid = item.id;
        runWorkbenchEval(evalTaskKey, {
          slice: wSlice,
          section: 'writing',
          writingGranularity: 'skeleton',
          question: wSlice.question,
          studentAnswer: txt,
          materialText: item.material || '',
          version: 1
        }, function (diag) {
          var latest = getItemDraft(tid);
          latest.diag1 = diag;
        }, 'AI 诊改服务异常');
      };
    }

    var isBusy = evalTaskKey ? isEvalBusy(evalTaskKey) : false;
    var wordCountEl = h('span', { class: 'cwb-micro-wordcount', text: '已写 ' + String(answerVal || '').trim().length + ' 字' });
    var taEl = h('textarea', {
      id: 'cwbMicroInput',
      class: 'cwb-micro-textarea',
      placeholder: '在此直接写出你的精炼作答（自动防抖保存）…',
      value: answerVal,
      text: answerVal,
      oninput: function (e) {
        var v = (e && e.target && e.target.value != null) ? e.target.value : '';
        wordCountEl.textContent = '已写 ' + v.trim().length + ' 字';
        if (onAnswerChange) onAnswerChange(v);
      }
    });

    var actionsRight = [];
    if (isBusy) {
      actionsRight.push(h('button', {
        type: 'button',
        class: 'cwb-micro-link-btn',
        text: '取消诊断',
        onclick: function () { cancelEvalTask(evalTaskKey); }
      }));
    }
    actionsRight.push(h('button', {
      id: 'cwbMicroSubmitBtn',
      type: 'button',
      class: 'btn primary',
      disabled: isBusy,
      text: isBusy ? 'AI 诊改中…' : '提交 AI 诊改',
      onclick: function () { if (onSubmitMicro) onSubmitMicro(); }
    }));

    var subActions = [wordCountEl];
    if (modelAnswerText) {
      subActions.push(h('button', {
        type: 'button',
        class: 'cwb-micro-link-btn',
        text: state.microModelOpen ? '收起参考标答' : '对照参考标答',
        onclick: function () {
          state.microModelOpen = !state.microModelOpen;
          rerender();
        }
      }));
    }

    var microView = h('section', {
      class: 'cwb-micro-view',
      'data-micro-section': sec,
      'data-micro-item-id': item.id,
      'data-micro-source-lesson': state.microSourceLessonId || ''
    }, [
      h('header', { class: 'cwb-micro-topbar' }, [
        h('div', { class: 'cwb-micro-topbar-main' }, [
          h('span', { class: 'cwb-micro-kicker', text: '微练 · 对应本课' + (state.microSourceLessonId ? ('（' + state.microSourceLessonId + '）') : '') }),
          h('h2', { class: 'cwb-micro-title', text: item.title || item.id })
        ]),
        h('div', { class: 'cwb-micro-topbar-actions' }, [
          h('button', {
            type: 'button',
            class: 'cwb-micro-link-btn',
            'data-micro-action': 'expand-full',
            text: '展开完整篇目',
            onclick: function () {
              flushPendingDraftSave();
              state.microMode = false;
              state.microSourceLessonId = '';
              state.microModelOpen = false;
              updateTopbarTitles();
              rerender({ resetScroll: true });
            }
          }),
          h('button', {
            type: 'button',
            class: 'cwb-micro-link-btn',
            'data-micro-action': 'back-today',
            text: '返回今日学习流',
            onclick: function () {
              flushPendingDraftSave();
              state.microMode = false;
              state.microSourceLessonId = '';
              state.microModelOpen = false;
              if (global.App && typeof global.App.go === 'function') global.App.go('today');
            }
          })
        ])
      ]),
      h('div', { class: 'cwb-micro-stage' }, [
        h('div', { class: 'cwb-micro-material' }, [
          materialMeta ? h('div', { class: 'cwb-micro-material-meta', text: materialMeta }) : null
        ].concat(materialNodes)),
        h('div', { class: 'cwb-micro-work' }, [
          promptText ? h('p', { class: 'cwb-micro-prompt', text: promptText }) : null,
          taEl,
          h('div', { class: 'cwb-micro-actions' }, [
            h('div', { class: 'cwb-micro-actions-sub' }, subActions),
            h('div', { class: 'cwb-micro-actions-sub' }, actionsRight)
          ]),
          state.microModelOpen && modelAnswerText ? h('div', { class: 'cwb-micro-model-box', text: modelAnswerText }) : null,
          activeDiag ? h('div', { class: 'cwb-micro-diag-wrap' }, [renderDiagnosisCard(activeDiag)]) : null
        ])
      ])
    ]);
    return microView;
  }

  /* ---------------- 页面主入口渲染函数 ---------------- */

  function renderWorkbench() {
    ensureDocumentOverlayHandlers();
    state.isComposing = false;
    if (state.currentSection === 'logic_writing') {
      state.currentSection = 'writing';
    }
    if (state.currentSection !== 'writing' && essayTimerHandle && typeof global.clearInterval === 'function') {
      global.clearInterval(essayTimerHandle);
      essayTimerHandle = null;
    }

    var root = h('div', { class: 'library-page cwb-container cwb-split-page' + (state.microMode ? ' is-micro-mode' : '') });
    if (state.microMode) {
      root.appendChild(renderMicroWorkbenchView());
    } else {
      root.appendChild(renderSectionBar(true, false));

      if (state.currentSection === 'deep_reading') {
        var dItem = getDeepReadingItem(state.currentDeepId);
        var draft1 = getItemDraft(dItem.id);
        root.appendChild(renderDeepReadingView(dItem, draft1));
      } else if (state.currentSection === 'writing') {
        var ep = getEssayPromptItem(state.currentEssayPromptId);
        var draft2 = getItemDraft(ep.id);
        root.appendChild(renderWritingView(draft2));
      } else if (state.currentSection === 'classical_poetry') {
        var cItem = getClassicItem(state.currentClassicId);
        var draft3 = getItemDraft(cItem.id);
        root.appendChild(renderClassicalPoetryView(cItem, draft3));
      } else if (state.currentSection === 'literature_subtext') {
        var sItem = getSubtextItem(state.currentSubtextId);
        var draft4 = getItemDraft(sItem.id);
        root.appendChild(renderLiteratureSubtextView(sItem, draft4));
      }
    }

    var cmdOverlay = renderCommandPalette();
    if (cmdOverlay) root.appendChild(cmdOverlay);
    var helpOverlay = renderShortcutHelpModal();
    if (helpOverlay) root.appendChild(helpOverlay);

    updateTopbarTitles();
    scheduleReadingNote();
    lastRenderedRoot = root;
    lastRootWasMounted = false;
    if (typeof global.setTimeout === 'function') {
      global.setTimeout(function () {
        if (root && root.parentNode) lastRootWasMounted = true;
        if (!isWorkbenchPageActive()) return;
        var doc = getDoc();
        var sh = (root && typeof root.querySelector === 'function')
          ? root.querySelector('.cwb-shell:not(.cwb-essay-shell)')
          : (doc && typeof doc.querySelector === 'function' ? doc.querySelector('.cwb-shell:not(.cwb-essay-shell)') : null);
        if (sh) applyEffectiveWorkWidth(sh);
        var rs = (root && typeof root.querySelector === 'function')
          ? root.querySelector('.cwb-read-scroll')
          : (doc && typeof doc.querySelector === 'function' ? doc.querySelector('.cwb-read-scroll') : null);
        if (rs) updateReadingScrollProgress(rs);
        syncEssayTimerLoop();
      }, 0);
    }
    return root;
  }

  function openWorkbenchTarget(opts) {
    opts = opts || {};
    flushPendingDraftSave();
    var secAlias = {
      logic_writing: 'writing',
      reading: 'deep_reading',
      classical: 'classical_poetry',
      poetry: 'classical_poetry',
      subtext: 'literature_subtext'
    };
    var rawSec = opts.section || state.currentSection || 'deep_reading';
    var sec = secAlias[rawSec] || rawSec;
    if (['deep_reading', 'writing', 'classical_poetry', 'literature_subtext'].indexOf(sec) < 0) {
      sec = 'deep_reading';
    }
    state.currentSection = sec;
    state.microMode = opts.mode === 'micro';
    state.microSourceLessonId = state.microMode ? String(opts.sourceLessonId || '') : '';
    state.microModelOpen = false;
    if (sec === 'writing' && (opts.granularity === 'skeleton' || opts.granularity === 'full')) {
      state.essayGranularity = opts.granularity;
    }

    var list = getSectionItems(sec) || [];
    var byId = {};
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id) byId[list[i].id] = list[i];
    }

    var reqItemId = opts.itemId || '';
    if (reqItemId && !byId[reqItemId] && /^CHI-DR-/.test(reqItemId)) {
      var mappedDeepId = reqItemId.replace(/^CHI-DR-/, 'CHI-DEEP-');
      if (byId[mappedDeepId]) reqItemId = mappedDeepId;
    }

    var chosenId = '';
    if (reqItemId && byId[reqItemId]) {
      chosenId = reqItemId;
    } else if (Array.isArray(opts.itemIds) && opts.itemIds.length) {
      var firstValid = '';
      for (var j = 0; j < opts.itemIds.length; j++) {
        var cand = byId[opts.itemIds[j]];
        if (!cand) continue;
        if (!firstValid) firstValid = cand.id;
        var st = getItemStatus(sec, cand);
        if (!st || st.code !== 'done') {
          chosenId = cand.id;
          break;
        }
      }
      if (!chosenId) chosenId = firstValid;
    }

    if (chosenId) {
      if (sec === 'deep_reading') state.currentDeepId = chosenId;
      else if (sec === 'writing') state.currentEssayPromptId = chosenId;
      else if (sec === 'classical_poetry') state.currentClassicId = chosenId;
      else if (sec === 'literature_subtext') state.currentSubtextId = chosenId;
      if (opts.preferV2) {
        var vd = peekDraft(chosenId);
        if (vd && sec === 'deep_reading' && (vd.showV2 || vd.diag1) && !vd.feynmanDiag2) {
          vd.showV2 = true; if (!vd.v2) vd.v2 = vd.feynman || vd.v1 || ''; state.deepRightTab = 'feynman'; state.deepFeynmanView = 'edit';
        } else if (vd && sec === 'writing' && (vd.showV2 || vd.diag1) && !vd.diag2) {
          vd.showV2 = true; if (!vd.v2) vd.v2 = vd.v1 || ''; state.essayRightView = 'edit';
        } else if (vd && (sec === 'classical_poetry' || sec === 'literature_subtext')) {
          var dm = sec === 'classical_poetry' ? vd.classicDiags : vd.subtextDiags, d2 = sec === 'classical_poetry' ? vd.classicDiag2 : vd.subtextDiag2, sm = sec === 'classical_poetry' ? vd.classicShowV2 : vd.subtextShowV2;
          if (dm && sm) Object.keys(dm).some(function (k) { if (dm[k] && !(d2 && d2[k])) { sm[k] = true; return true; } return false; });
        }
      }
    }
    resetItemSwitchTransientState();
    if (global.App && typeof global.App.go === 'function') global.App.go('chineseWorkbench');
    else rerender({ resetScroll: true });
    return { ok: true, section: sec, itemId: chosenId || getActiveItemIdForGuide(), mode: state.microMode ? 'micro' : 'full', preferV2: !!opts.preferV2 };
  }

  global.Pages = global.Pages || {};
  global.Pages.chineseWorkbench = global.Pages['chinese-workbench'] = {
    title: function () { return '语文训练'; },
    sub: function () { return getDynamicSubTitle(); },
    topbar: function () { return renderSectionBar(true, true); },
    render: renderWorkbench,
    openTarget: openWorkbenchTarget,
    getContextInfo: function () {
      return {
        section: state.currentSection || 'deep_reading',
        itemId: getActiveItemIdForGuide() || '',
        title: getDynamicSubTitle() || '语文训练'
      };
    },
    flushDraft: flushPendingDraftSave,
    cleanup: function () {
      flushPendingDraftSave();
      state.isComposing = false;
      lastRenderedRoot = null;
      lastRootWasMounted = false;
      if (essayTimerHandle && typeof global.clearInterval === 'function') {
        global.clearInterval(essayTimerHandle);
        essayTimerHandle = null;
      }
    }
  };

  if (typeof global.addEventListener === 'function') {
    global.addEventListener('beforeunload', flushDraftSave);
    global.addEventListener('pagehide', flushPendingDraftSave);
  }
  var initDoc = (global && global.document) || (typeof document !== 'undefined' ? document : null);
  if (initDoc && typeof initDoc.addEventListener === 'function') {
    initDoc.addEventListener('visibilitychange', function () {
      if (initDoc.visibilityState === 'hidden') {
        flushPendingDraftSave();
      }
    });
  }

  if (global.PageLifecycle) {
    if (typeof PageLifecycle.registerDraftFlusher === 'function') {
      PageLifecycle.registerDraftFlusher('chinese-workbench', flushPendingDraftSave);
    }
    if (typeof PageLifecycle.registerPageCleanup === 'function') {
      PageLifecycle.registerPageCleanup('chinese-workbench', ['chineseWorkbench', 'chinese-workbench'], function () {
        global.Pages.chineseWorkbench.cleanup();
      });
    }
  }

})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));
