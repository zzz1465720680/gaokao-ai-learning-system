/* ==========================================================================
   store.js — 数据层（唯一持久化入口）
   职责：状态结构定义 / localStorage 读写 / 导入导出 / 数据结构升级
   不做任何计算（计算在 engine.js），不碰 DOM（渲染在 ui/*）。

   数据结构（§29）：
     studentProfile  masterPlan(COURSE)  phases  modules  units  dailyPlans
     tasks  reviewQueue  wrongQuestions  tests  skillScores  studyLogs
     changeLogs  settings
   ========================================================================== */
(function (global) {
  'use strict';

  var KEY = (global.GK_STORAGE_NAMESPACE || 'gkEnAiSystem')+'.v1';
  // P2.5 任务 7d 新增 topicTests 容器时保持 SCHEMA=4：下方 shouldResetLegacy 的
  // 「旧 schema 启动即清空进度」授权仅针对 3→4 升级（用户 2026-11-06 授权），
  // 若为新增容器把 SCHEMA 升到 5，会把全部既有 4 版存档误判为旧版并清空进度。
  // 新容器走 defaultState 补齐 + migrate 自愈 + 导入白名单/原子保护，迁移回归
  // 见 tools/tests/topic-test.cjs（旧 4 版存档无损补齐、导入冲突 keep-local）。
  var SCHEMA = 4;
  // 历史一次性重置（2026-11-06 用户授权）仅锁定在 4 版以前的旧存档，
  // 绝不与未来升级后的 SCHEMA 耦合，防止日后升至 5+ 时误清空既有 4 版学习进度。
  var LEGACY_RESET_BELOW_SCHEMA = 4;

  /* ---------------- 默认状态 ---------------- */
  function defaultState() {
    var p = (global.COURSE && global.COURSE.studentProfile) || {};
    var now = new Date().toISOString();
    var state = {
      schema: SCHEMA,
      meta: {
        createdAt: now,
        updatedAt: now,
        planVersion: (global.COURSE && global.COURSE.system.masterPlanVersion) || 'v1.0',
        dataVersion: 1
      },
      settings: {
        studentName: '',
        targetScore: p.targetScore || 120,
        currentScore: p.currentScore || 95,
        dailyMinutes: 360,
        subjectWeights: { english: 1, math: 1, physics: 1, chemistry: 1, biology: 1, chinese: 1 },
        dailyVocabulary: false, // Vocabulary is studied on another platform; retain historical data.
        examDate: '2027-06-07',
        dayOne: (global.COURSE && global.COURSE.system.dayOne) || '2026-09-13',
        theme: 'auto',
        weekStartsMonday: false,
        todayOverride: ''      // 手动指定"今天"= 第几天（空 = 用真实日期）
      },
      // Schema 4 统一学习记录结构（docs/22 第四节 §3）。
      // 每个学科用 Object.create(Object.prototype) 而非字面量 {}：在纯 Node VM 沙盒中，
      // 字面量继承沙盒内的内建原型，跨 realm 做 assert.deepEqual(sub, {}) 会因原型引用不等而误判；
      // 用全局 Object.prototype 显式创建对象既与主 realm 一致，又与浏览器里 {} 完全等价。
      progress: (function () {
        var p = Object.create(Object.prototype);
        ['english', 'math', 'physics', 'chemistry', 'biology', 'chinese'].forEach(function (sid) { p[sid] = Object.create(Object.prototype); });
        return p;
      }()),
      attempts: [],
      reviews: [],
      // 保留旧顶层容器以兼容现有纯 Node VM 回归测试
      contentLearning: { contexts: {}, audio: {} },
      subjectLearning: {},     // Independent subject progress; legacy English records keep their IDs.
      studySupport: { version: 1, courses: {}, questionChats: {}, mistakeAttributions: {} }, // Personal reading positions, conversations, doubts, question follow-ups and mistake attributions.
      paperLibrary: { custom: {}, attempts: {} },
      studyFlow: {
        days: {},
        curriculumVersion: 7,
        reviewPolicyVersion: 0,
        pendingIncomingWrongs: {},
        todayBudgetOverride: null,
        reasonCorrections: {},
        chineseAdded: !!global.CHINESE_CONTENT,
        preferences: {
          subjects: global.CHINESE_CONTENT ? ['english', 'physics', 'math', 'chemistry', 'biology', 'chinese'] : ['english', 'physics', 'math', 'chemistry', 'biology'],
          mode: 'normal',
          weights: { english: 1, math: 1, physics: 1, chemistry: 1, biology: 1, chinese: 1 }
        }
      },
      remediation: { items: {} },
      physicsChecks: { attempts: {}, exposures: {} },
      // P2.5 任务 7d：专题综合测 / 限时模拟 / 真题练习的运行状态（草稿/标记/计时/题目快照）。
      // 得分与掌握证据不在此容器：客观首答仍写统一 attempts[]，错题仍走 remediation（docs/25 §7d）。
      topicTests: { attempts: {} },
      // P2.5 任务 7e：掌握度星图成就台账与庆祝队列（docs/25 §7e）。
      // celebrated 是「点亮」棘轮台账（一旦点亮永不熄灭）；pending 是待回放庆祝；prefs.sound 是庆祝音效偏好。
      // 点亮判定与证据聚合在 js/core/star_map.js（复用 Mastery.evidence，docs/20 B2 口径不变）。
      starMap: { version: 1, celebrated: {}, pending: {}, prefs: { sound: true } },
      // 课外拓展微课书架与深度电子书阅读状态：与高考六科客观掌握度 progress/attempts/reviews/Mastery/StarMap 物理隔离。
      extracurricular: {
        version: 1,
        lastCourseId: 'llm-from-scratch',
        lastLessonId: '',
        readLessons: {},
        positions: {}
      },
      speechOutput: { version: 1, attempts: {}, selfAssessments: {} }, // Open writing, never objective/mastery evidence.
      // 轨 2「语文训练」深度读写容器（docs/27 §6.1）：独立顶层对象，与 progress 下五科客观掌握度物理隔离。
      // 页面按 sliceId 读写 drafts。草稿落盘按 TEST_INFRA.md R4.2「文本输入防抖 500ms 存盘」：
      // 页面自承担 500ms 防抖（连续输入不断重置），到点调用 Store.save(true) 立即落盘；
      // 切勿在页面定时器到点后调 Store.save()，否则会与本文件 persist 的 180ms 防抖串联成 680ms。
      // 写入路径：state → JSON.stringify(state) → rawSet → StorageDB.save（IndexedDB 权威，单文档 current）；
      //           仅当 StorageDB 未激活时才降级写 localStorage（迁移来源 / 兜底），不另建 localStorage 孤岛。
      chineseWorkbench: {
        version: 1,
        activeSliceId: 'slice-info-2024', // 当前切片；与页面初始切片一致
        drafts: {},          // { [sliceId]: { title, v1, v2, showV2, updatedAt } } 按切片 ID 隔离的未交草稿
        sessions: [],        // 各切片一稿/二稿与在线 AI 批改记录（含合法字符串 id 的对象数组）
        documents: {},       // 长文划词标记与阅读批注（普通键值对象）
        essays: {},          // 作文标题、提纲与升格版本（普通键值对象）
        migratedAt: null     // 历史孤岛冷迁移完成时间；未迁移为 null
      },
      profile: {},             // 覆盖 COURSE.studentProfile 的字段
      question_attempts: [], settlements: {}, masteryEvidence: {}, adjustmentProposals: [], wordState: {},
      taskState: {},           // { 'd9-b1-t0': { done:true, at:'ISO' } }
      dayLogs: {},             // { '9': { minutes, accuracy, completedTasks, totalTasks, difficulty, feeling, note, at } }
      wrongQuestions: [],      // §12
      reviewQueue: [],         // §11
      tests: [],               // §16
      practiceLogs: [],        // 单题型/模块练习记录（驱动模块页曲线）
      skillScores: {},         // §14/§15  { Vocabulary: {score, confidence, history:[], evidence:[]} }
      kbMastery: {},           // 知识点掌握分 { 'GRAM-0001': {score, confidence, attempts, correct, history:[], updatedAt} }
      lessons: {},             // 每日课程（Daily Lesson）{ '9': lessonObject }，按 day 号索引
      knowledgeState: {},      // §33  { 'B3.4.1': { state, updatedAt, evidence:[] } }
      changeLogs: [],          // §22
      copyLogs: [],            // 复制给 AI 的记录
      streak: { current: 0, best: 0, lastStudyDate: '' },
      ui: { lastPage: 'dashboard' }
    };
    // 初始化能力评分（默认起点 → 低置信度）
    var dims = (global.COURSE && global.COURSE.skillDimensions) || [];
    var base = { Vocabulary: 58, Grammar: 52, Reading: 60, Cloze: 50, GrammarFilling: 55,
                 Writing: 52, Listening: 66, Speed: 55, Accuracy: 58, TestStrategy: 55 };
    dims.forEach(function (d) {
      state.skillScores[d.id] = {
        score: base[d.id] != null ? base[d.id] : 55,
        confidence: 'Low',
        history: [],
        evidence: ['初始基线：默认起点 · Confidence=Low']
      };
    });
    return state;
  }

  /* ---------------- localStorage 适配（含 file:// 不可用时的降级） ---------------- */
  var memFallback = null;
  var storageOk = (function () {
    try {
      var k = '__probe__';
      global.localStorage.setItem(k, '1');
      global.localStorage.removeItem(k);
      return true;
    } catch (e) { return false; }
  })();

  function rawGet() {
    if (global.StorageDB && StorageDB.active()) return StorageDB.raw();
    if (!storageOk) return memFallback;
    try { return global.localStorage.getItem(KEY); } catch (e) { return memFallback; }
  }
  var saveStatus = { ok: true, pending: false, error: '', seq: 0 };
  var corruptRaw = null, pendingRecovery = null, transactionDepth = 0;
  var writeSeq = 0;
  var settledWriteSeq = 0;
  var writeSettledWaiters = {};
  var saveStatusListeners = [];
  var stateReplacedListeners = [];

  function notifySaveStatus(st, seq) {
    var snap = { ok: !!(st && st.ok), pending: !!(st && st.pending), error: (st && st.error) || '', seq: seq != null ? seq : (st && st.seq) || writeSeq };
    var list = saveStatusListeners.slice();
    for (var i = 0; i < list.length; i++) {
      try { list[i](snap); } catch (e) { console.warn(e); }
    }
  }

  function resolveWriteWaiters(seq, st) {
    var snap = { ok: !!(st && st.ok), pending: !!(st && st.pending), error: (st && st.error) || '', seq: seq };
    var keys = Object.keys(writeSettledWaiters);
    for (var i = 0; i < keys.length; i++) {
      var k = Number(keys[i]);
      if (k <= seq) {
        var cbs = writeSettledWaiters[keys[i]];
        delete writeSettledWaiters[keys[i]];
        for (var j = 0; j < cbs.length; j++) {
          try { cbs[j](snap); } catch (e) { console.warn(e); }
        }
      }
    }
  }

  function onWriteSettled(seq, cb) {
    if (typeof cb !== 'function') return function () {};
    var target = Number(seq) || 0;
    if (!target || target <= settledWriteSeq || (!saveStatus.pending && target <= writeSeq)) {
      try { cb({ ok: !!saveStatus.ok, pending: !!saveStatus.pending, error: saveStatus.error || '', seq: target }); } catch (e) { console.warn(e); }
      return function () {};
    }
    var key = String(target);
    if (!writeSettledWaiters[key]) writeSettledWaiters[key] = [];
    writeSettledWaiters[key].push(cb);
    return function () {
      var arr = writeSettledWaiters[key];
      if (!arr) return;
      var idx = arr.indexOf(cb);
      if (idx >= 0) arr.splice(idx, 1);
      if (!arr.length) delete writeSettledWaiters[key];
    };
  }

  function notifyListeners(meta) {
    var list = listeners.slice();
    for (var i = 0; i < list.length; i++) {
      try { list[i](state, meta); } catch (e) { console.warn(e); }
    }
  }

  function notifyStateReplaced(reason) {
    var list = stateReplacedListeners.slice();
    for (var i = 0; i < list.length; i++) {
      try { list[i](state, reason || 'replace'); } catch (e) { console.warn(e); }
    }
    notifyListeners({ kind: reason || 'replace', stateReplaced: true });
  }

  function rawSet(str, targetRev) {
    memFallback = str;
    var seq = ++writeSeq;
    if (corruptRaw !== null) {
      saveStatus = { ok: false, pending: true, error: '旧数据无法解析，已保护原值。请先导出原始数据并恢复备份。', seq: seq };
      notifySaveStatus(saveStatus, seq);
      resolveWriteWaiters(seq, saveStatus);
      return saveStatus;
    }
    if (global.StorageDB && StorageDB.active()) {
      saveStatus = { ok: true, pending: true, error: '', seq: seq };
      var version = str;
      var writeRev = targetRev != null ? targetRev : rev;
      notifySaveStatus(saveStatus, seq);
      StorageDB.save(str).then(function () {
        if (seq > settledWriteSeq) settledWriteSeq = seq;
        if (memFallback === version && seq === writeSeq) {
          saveStatus = { ok: true, pending: false, error: '', seq: seq };
          lastPersistedRev = writeRev;
          lastPersistedAt = Date.now();
          scheduleMobileSync();
        }
        notifySaveStatus(saveStatus, seq);
        resolveWriteWaiters(seq, saveStatus);
        notifyListeners({ kind: 'save-status', seq: seq, saveStatus: saveStatus });
      }).catch(function (e) {
        if (seq > settledWriteSeq) settledWriteSeq = seq;
        var errMsg = '尚未保存：' + ((e && e.message) || String(e || '存储写入失败')) + '。请导出待保存数据后重试。';
        var failSnap = { ok: false, pending: true, error: errMsg, seq: seq };
        if (seq === writeSeq) saveStatus = failSnap;
        notifySaveStatus(failSnap, seq);
        resolveWriteWaiters(seq, failSnap);
        notifyListeners({ kind: 'save-status', seq: seq, saveStatus: saveStatus });
      });
      return saveStatus;
    }
    try {
      if (corruptRaw !== null) throw new Error('旧数据无法解析，请先导出原始数据并恢复备份');
      global.localStorage.setItem(KEY, str);
      storageOk = true;
      if (seq > settledWriteSeq) settledWriteSeq = seq;
      saveStatus = { ok: true, pending: false, error: '', seq: seq };
      notifySaveStatus(saveStatus, seq);
      resolveWriteWaiters(seq, saveStatus);
      return saveStatus;
    } catch (e) {
      storageOk = false;
      if (seq > settledWriteSeq) settledWriteSeq = seq;
      saveStatus = { ok: false, pending: true, error: '尚未保存：' + e.message + '。请导出待保存数据。', seq: seq };
      notifySaveStatus(saveStatus, seq);
      resolveWriteWaiters(seq, saveStatus);
      return saveStatus;
    }
  }

  /* ---------------- 迁移 ---------------- */
  function syncUnifiedProgress(s) {
    if (!s || typeof s !== 'object') return;
    // 与 defaultState() 一致：显式用全局 Object.prototype，避免 VM 沙盒里字面量原型跨 realm 不等。
    function emptyProgress() {
      var p = Object.create(Object.prototype);
      ['english', 'math', 'physics', 'chemistry', 'biology', 'chinese'].forEach(function (sid) { p[sid] = Object.create(Object.prototype); });
      return p;
    }
    s.progress = s.progress && typeof s.progress === 'object' ? s.progress : emptyProgress();
    ['english', 'math', 'physics', 'chemistry', 'biology', 'chinese'].forEach(function (sid) {
      if (!s.progress[sid] || typeof s.progress[sid] !== 'object') s.progress[sid] = Object.create(Object.prototype);
    });
    if (!Array.isArray(s.attempts)) s.attempts = [];
    if (!Array.isArray(s.reviews)) s.reviews = [];
    // 反向同步：若直接写入了 progress.english[kid] 而 contentLearning.contexts 尚无对应项，补齐旧容器
    if (s.contentLearning && s.contentLearning.contexts && typeof s.contentLearning.contexts === 'object') {
      var enContexts = s.contentLearning.contexts;
      Object.keys(s.progress.english || {}).forEach(function (kid) {
        var pRow = s.progress.english[kid];
        if (!pRow || typeof pRow !== 'object') return;
        var key = 'K:' + kid;
        if (!enContexts[key]) {
          enContexts[key] = {
            round: pRow.round || 1,
            responses: pRow.responses || {},
            drafts: pRow.drafts || {},
            readDone: pRow.status === 'completed',
            reflection: '',
            completedAt: pRow.completedAt || '',
            dueDate: pRow.dueDate || '',
            teaching: { stage: 'concepts', selfCheck: pRow.selfCheck || '', selfCheckedAt: pRow.completedAt || '', visited: {} },
            history: []
          };
        }
      });
      // 正向同步：英语课程学习进度 → progress.english
      Object.keys(enContexts).forEach(function (key) {
        if (key.indexOf('K:') !== 0) return;
        var kid = key.slice(2), c = enContexts[key];
        if (!c || typeof c !== 'object') return;
        var t = c.teaching || {};
        var doneAt = c.completedAt || t.selfCheckedAt || '';
        s.progress.english[kid] = {
          id: kid,
          status: doneAt ? 'completed' : 'in_progress',
          round: c.round || 1,
          completedAt: doneAt,
          dueDate: c.dueDate || '',
          selfCheck: t.selfCheck || '',
          responses: c.responses || {},
          drafts: c.drafts || {}
        };
      });
    }
    // 双向同步理科四科与语文轨 1 学习进度 ⇄ progress.<sid>
    if (s.subjectLearning && typeof s.subjectLearning === 'object') {
      ['math', 'physics', 'chemistry', 'biology', 'chinese'].forEach(function (sid) {
        var subState = s.subjectLearning[sid];
        if (Object.keys(s.progress[sid] || {}).length > 0 && (!subState || typeof subState !== 'object')) {
          subState = s.subjectLearning[sid] = { contexts: {}, lastLesson: '' };
        }
        var sub = subState && subState.contexts && typeof subState.contexts === 'object' ? subState.contexts : null;
        if (!sub) return;
        Object.keys(s.progress[sid] || {}).forEach(function (kid) {
          var pRow = s.progress[sid][kid];
          if (!pRow || typeof pRow !== 'object' || sub[kid]) return;
          sub[kid] = {
            id: kid,
            round: pRow.round || 1,
            readDone: pRow.status === 'completed',
            drafts: pRow.drafts || {},
            responses: pRow.responses || {},
            reflection: '',
            completedAt: pRow.completedAt || '',
            dueDate: pRow.dueDate || '',
            history: [],
            teaching: { stage: 'reading', example: 0, practiceCount: 1, visited: {}, studyDates: [] },
            conceptReview: pRow.selfCheck ? { value: pRow.selfCheck, at: pRow.completedAt || '', source: 'CONCEPT_SELF_REPORT', studyDates: [], history: [] } : null,
            studyDates: [],
            exposures: {},
            exposureQuestions: {},
            referenceViews: []
          };
        });
        Object.keys(sub).forEach(function (kid) {
          var c = sub[kid];
          if (!c || typeof c !== 'object' || c.referenceOnly === true) return;
          s.progress[sid][kid] = {
            id: kid,
            status: c.completedAt ? 'completed' : 'in_progress',
            round: c.round || 1,
            completedAt: c.completedAt || '',
            dueDate: c.dueDate || '',
            selfCheck: c.conceptReview ? c.conceptReview.value : '',
            responses: c.responses || {},
            drafts: c.drafts || {}
          };
        });
      });
    }
  }

  function resetLegacyState(s) {
    var fresh = defaultState();
    if (s && s.settings && typeof s.settings === 'object') {
      ['studentName', 'targetScore', 'currentScore', 'examDate', 'theme', 'weekStartsMonday'].forEach(function (k) {
        if (s.settings[k] !== undefined) fresh.settings[k] = s.settings[k];
      });
      if (Number.isInteger(s.settings.dailyMinutes) && s.settings.dailyMinutes >= 360 && s.settings.dailyMinutes <= 960) {
        fresh.settings.dailyMinutes = s.settings.dailyMinutes;
      }
      if (s.settings.subjectWeights && typeof s.settings.subjectWeights === 'object') {
        fresh.settings.subjectWeights = Object.assign({}, fresh.settings.subjectWeights, s.settings.subjectWeights);
      }
    }
    if (s && s.paperLibrary && s.paperLibrary.custom && typeof s.paperLibrary.custom === 'object' && !Array.isArray(s.paperLibrary.custom)) {
      fresh.paperLibrary.custom = JSON.parse(JSON.stringify(s.paperLibrary.custom));
    }
    if (s && s.ui && typeof s.ui === 'object' && s.ui.paperTexture !== undefined) {
      fresh.ui.paperTexture = s.ui.paperTexture;
    }
    return fresh;
  }

  function migrate(s, options) {
    if (!s || typeof s !== 'object') return defaultState();
    var sourceSchema = s.schema, d = defaultState();
    var isStartupLoad = !!(options && options.fromLoad);
    // 真实客户端启动加载旧 schema (< 4) 数据（或显式标记 _resetOnSchema4Upgrade）时，
    // 按用户授权清空旧学习进度（含 269 天计划、旧作答、复习队列等）以重新开始上课，
    // 仅保留个人基础设置与自定义试卷目录。显式备份导入（previewImport）与隔离测试命名空间保持兼容。
    var shouldResetLegacy = (sourceSchema !== undefined && sourceSchema < LEGACY_RESET_BELOW_SCHEMA && s._preserveLegacyForTest !== true) &&
      (s._resetOnSchema4Upgrade === true || (isStartupLoad && !!global.document && !global.GK_STORAGE_NAMESPACE));
    if (shouldResetLegacy) {
      return resetLegacyState(s);
    }
    // 逐层补齐缺失字段（向后兼容）
    Object.keys(d).forEach(function (k) {
      if (k === 'speechOutput') {
        // Only genuinely old backups get the new area. Preserve malformed present data for recovery.
        if ((sourceSchema === 1 || sourceSchema === 2) && !Object.prototype.hasOwnProperty.call(s, k)) s[k] = d[k];
      } else if (s[k] === undefined || s[k] === null) s[k] = d[k];
    });
    Object.keys(d.settings).forEach(function (k) {
      if (s.settings[k] === undefined) s.settings[k] = d.settings[k];
    });
    if (s.settings && s.settings.examDate === '2027-06-08') {
      s.settings.examDate = '2027-06-07';
    }
    Object.keys(d.meta).forEach(function (k) {
      if (s.meta[k] === undefined) s.meta[k] = d.meta[k];
    });
    if (!s.studyFlow.curriculumVersion) {
      s.studyFlow.preferences = s.studyFlow.preferences || d.studyFlow.preferences;
      s.studyFlow.preferences.subjects = Array.from(new Set((s.studyFlow.preferences.subjects || []).concat(['math', 'chemistry', 'biology'])));
      s.studyFlow.curriculumVersion = 5;
    }
    if (!s.studyFlow.preferences) s.studyFlow.preferences = d.studyFlow.preferences;
    if (!s.studyFlow.preferences.weights || typeof s.studyFlow.preferences.weights !== 'object') {
      s.studyFlow.preferences.weights = { english: 1, math: 1, physics: 1, chemistry: 1, biology: 1, chinese: 1 };
    } else if (s.studyFlow.preferences.weights.chinese === undefined) {
      s.studyFlow.preferences.weights.chinese = 1;
    }
    if (s.settings && s.settings.subjectWeights && typeof s.settings.subjectWeights === 'object' && s.settings.subjectWeights.chinese === undefined) {
      s.settings.subjectWeights.chinese = 1;
    }
    if (global.CHINESE_CONTENT && !s.studyFlow.chineseAdded) {
      var curSubjects = Array.isArray(s.studyFlow.preferences.subjects) ? s.studyFlow.preferences.subjects : [];
      if (curSubjects.indexOf('chinese') < 0) {
        s.studyFlow.preferences.subjects = curSubjects.concat(['chinese']);
      }
      s.studyFlow.chineseAdded = true;
    }
    Object.keys(s.kbMastery || {}).forEach(function(k){
      var m=s.kbMastery[k];
      if (!m || typeof m !== 'object' || Array.isArray(m)) { delete s.kbMastery[k]; return; }
      if(!m.source)m.source='LEGACY_ALGORITHM';
    });
    // 轨 2 容器兼容（docs/27 §6.1）：load() 也走这里，而 load 不经过 validateImportShape，
    // 所以本地存档里的 chineseWorkbench 必须在此自愈，保证页面按 sliceId 读写 drafts 时结构始终可用。
    // 判定与 validateImportShape 一致：普通对象 = 非 null、typeof object、非数组。
    // 顶层损坏（数组/字符串/数字等）整段重置；普通对象则逐字段校验类型，
    // 类型非法的字段按默认拓扑重置（不静默保留，避免 save(true) 后 JSON.stringify 丢掉草稿），
    // 已有合法值一律不覆盖。
    function plainObject(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
    var wbDefault = d.chineseWorkbench;
    if (!plainObject(s.chineseWorkbench)) {
      s.chineseWorkbench = wbDefault;
    } else {
      var wb = s.chineseWorkbench;
      ['drafts', 'documents', 'essays'].forEach(function (field) {
        if (!plainObject(wb[field])) { wb[field] = wbDefault[field]; return; }
        // 本地存档不经 validateImportShape，内层单条记录也要自愈：
        // 页面 getSliceState 只判断 typeof === 'object'，数组值不会被重建，
        // 落到数组上的 v1/v2 会被 JSON.stringify 静默丢弃，故非普通对象记录一律重建。
        Object.keys(wb[field]).forEach(function (key) {
          if (!plainObject(wb[field][key])) wb[field][key] = {};
        });
      });
      if (!Array.isArray(wb.sessions)) {
        wb.sessions = wbDefault.sessions;
      } else {
        // 批改档案的坏元素（字符串/数字/null/数组）不是可用会话，剔除以免后续写入报错。
        wb.sessions = wb.sessions.filter(function (session) { return plainObject(session); });
      }
      if (!Number.isInteger(wb.version)) wb.version = wbDefault.version;
      if (typeof wb.activeSliceId !== 'string') wb.activeSliceId = wbDefault.activeSliceId;
      // migratedAt 合法值：null（未迁移）或字符串（迁移时间）；其余按未迁移处理
      if (wb.migratedAt !== null && typeof wb.migratedAt !== 'string') wb.migratedAt = wbDefault.migratedAt;
    }
    // 7d topicTests 容器自愈：顶层损坏整段重置；attempts 非普通对象重置；已有合法运行记录一律保留。
    if (!plainObject(s.topicTests)) {
      s.topicTests = d.topicTests;
    } else if (!plainObject(s.topicTests.attempts)) {
      s.topicTests.attempts = {};
    }
    // 7e starMap 容器自愈：顶层损坏整段重置；celebrated/pending/prefs 非普通对象各自重置；合法成就记录一律保留。
    if (!plainObject(s.starMap)) {
      s.starMap = d.starMap;
    } else {
      if (!plainObject(s.starMap.celebrated)) s.starMap.celebrated = {};
      if (!plainObject(s.starMap.pending)) s.starMap.pending = {};
      if (!plainObject(s.starMap.prefs)) s.starMap.prefs = { sound: true };
      if (typeof s.starMap.prefs.sound !== 'boolean') s.starMap.prefs.sound = true;
    }
    // 课外拓展容器自愈：顶层损坏整段重置；readLessons/positions 非普通对象各自重置；已有合法阅读进度一律保留。
    if (!plainObject(s.extracurricular)) {
      s.extracurricular = d.extracurricular;
    } else {
      if (!Number.isInteger(s.extracurricular.version)) s.extracurricular.version = d.extracurricular.version;
      if (typeof s.extracurricular.lastCourseId !== 'string') s.extracurricular.lastCourseId = d.extracurricular.lastCourseId;
      if (typeof s.extracurricular.lastLessonId !== 'string') s.extracurricular.lastLessonId = '';
      if (!plainObject(s.extracurricular.readLessons)) s.extracurricular.readLessons = {};
      if (!plainObject(s.extracurricular.positions)) s.extracurricular.positions = {};
    }
    // studySupport 自愈：兼容老存档缺省 questionChats / mistakeAttributions，保证内嵌题目追问与错题归因读写始终可用。
    if (!plainObject(s.studySupport)) {
      s.studySupport = d.studySupport;
    } else {
      if (!Number.isInteger(s.studySupport.version)) s.studySupport.version = d.studySupport.version;
      if (!plainObject(s.studySupport.courses)) s.studySupport.courses = {};
      if (!plainObject(s.studySupport.questionChats)) s.studySupport.questionChats = {};
      if (!plainObject(s.studySupport.mistakeAttributions)) s.studySupport.mistakeAttributions = {};
    }
    // studyFlow.pendingIncomingWrongs 自愈：跨考点错题指向未学 B 课时的双端统一暂存池
    if (!plainObject(s.studyFlow.pendingIncomingWrongs)) {
      s.studyFlow.pendingIncomingWrongs = {};
    } else {
      Object.keys(s.studyFlow.pendingIncomingWrongs).forEach(function (pk) {
        var row = s.studyFlow.pendingIncomingWrongs[pk];
        if (!Array.isArray(row)) {
          delete s.studyFlow.pendingIncomingWrongs[pk];
        } else {
          s.studyFlow.pendingIncomingWrongs[pk] = row.filter(function (it) { return plainObject(it) && typeof it.qid === 'string' && it.qid; });
        }
      });
    }
    if (!Number.isInteger(s.studyFlow.reviewPolicyVersion)) {
      s.studyFlow.reviewPolicyVersion = 0;
    }
    // studyFlow.todayBudgetOverride 自愈：仅当日作用域的临时预算覆盖（不改变 SCHEMA = 4）
    var tbo = s.studyFlow.todayBudgetOverride;
    if (tbo !== null && tbo !== undefined) {
      var tboMins = plainObject(tbo) ? Number(tbo.minutes) : NaN;
      if (!plainObject(tbo) || typeof tbo.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(tbo.date) ||
          !Number.isInteger(tboMins) || tboMins < 5 || tboMins > 960) {
        s.studyFlow.todayBudgetOverride = null;
      } else {
        tbo.minutes = tboMins;
        if (tbo.mode !== 'minimum' && tbo.mode !== 'normal') tbo.mode = 'normal';
        if (tbo.subjects !== undefined && !Array.isArray(tbo.subjects)) delete tbo.subjects;
        if (tbo.weights !== undefined && !plainObject(tbo.weights)) delete tbo.weights;
      }
    } else {
      s.studyFlow.todayBudgetOverride = null;
    }
    // studyFlow.reasonCorrections 自愈：低置信度推荐理由一键纠偏持久化（严禁混入 B2 掌握度）
    if (!plainObject(s.studyFlow.reasonCorrections)) {
      s.studyFlow.reasonCorrections = {};
    } else {
      Object.keys(s.studyFlow.reasonCorrections).forEach(function (ck) {
        var entry = s.studyFlow.reasonCorrections[ck];
        if (!plainObject(entry)) {
          delete s.studyFlow.reasonCorrections[ck];
        }
      });
    }
    syncUnifiedProgress(s);
    s.schema = SCHEMA;
    return s;
  }

  /* ---------------- 读写 ---------------- */
  var state = null;
  var listeners = [];
  var saveTimer = null;
  var rev = 0;
  var lastQueuedRev = -1;
  var lastPersistedRev = -1;
  var lastPersistedAt = 0;
  var lastSyncedMobileRev = -1;

  function load() {
    rev += 1;
    var raw = rawGet();
    if (!raw) { state = defaultState(); persist(true); notifyStateReplaced('load'); return state; }
    try {
      var parsed = JSON.parse(raw);
      var wasLegacyReset = parsed && typeof parsed === 'object' && parsed.schema !== undefined && parsed.schema < LEGACY_RESET_BELOW_SCHEMA &&
        (parsed._resetOnSchema4Upgrade === true || (!!global.document && !global.GK_STORAGE_NAMESPACE));
      state = migrate(parsed, { fromLoad: true });
      if (wasLegacyReset) persist(true);
    }
    catch (e) { corruptRaw = raw; saveStatus = {ok:false, pending:true, error:'原始数据损坏，已保护原值。请在设置中导出原始数据并恢复备份。', seq: writeSeq}; state = defaultState(); }
    notifyStateReplaced('load');
    return state;
  }

  function get() { if (!state) load(); return state; }

  function persist(immediate, opts) {
    var draftOnly = !!(opts && opts.draftOnly);
    rev += 1;
    var targetRev = rev;
    if (state && (transactionDepth || !immediate)) syncUnifiedProgress(state);
    if (transactionDepth) return { ok: true, pending: true, seq: writeSeq };
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    function doIt() {
      syncUnifiedProgress(state);
      state.meta.updatedAt = new Date().toISOString();
      var writeRev = rev;
      var result;
      try { result = rawSet(JSON.stringify(state), writeRev); }
      catch (e) {
        var failSeq = ++writeSeq;
        if (failSeq > settledWriteSeq) settledWriteSeq = failSeq;
        result = saveStatus = { ok: false, pending: true, error: e.message, seq: failSeq };
        notifySaveStatus(saveStatus, failSeq);
        resolveWriteWaiters(failSeq, saveStatus);
      }
      if (result && result.ok) {
        lastQueuedRev = writeRev;
        if (!result.pending) {
          lastPersistedRev = writeRev;
          lastPersistedAt = Date.now();
          scheduleMobileSync();
        }
      }
      notifyListeners({ kind: draftOnly ? 'save-status' : 'persist', draftOnly: draftOnly, seq: result && result.seq || writeSeq, saveStatus: saveStatus });
      return result;
    }
    if (immediate) return doIt();
    saveStatus = { ok: saveStatus.ok, pending: true, error: saveStatus.error || '', seq: writeSeq };
    notifySaveStatus(saveStatus, writeSeq);
    saveTimer = setTimeout(doIt, 180);
    return { ok: true, pending: true, seq: writeSeq, rev: targetRev };
  }
  /* Store.save(immediate) —— 唯一的落盘入口（页面轨道调用，勿直接写 localStorage）。
   *   Store.save()       防抖落盘：180ms 后合并一次写入，供应用其它模块的常规状态变更使用；
   *                      返回 {ok:true,pending:true}，pagehide/beforeunload/visibilitychange 会自动 save(true) 补写。
   *   Store.save(true)   强制立即落盘：取消未触发的防抖定时器，同步序列化整份 state 并 rawSet，
   *                      适合提交批改、切换切片、关闭页面前等关键节点；返回 rawSet 的结果对象。
   *   chineseWorkbench 草稿的写入路径（TEST_INFRA.md R4.2：文本输入防抖 500ms 存盘）：
   *   页面用 500ms 定时器承担防抖，到点调 Store.save(true) 同步立即落盘，累计恰好 500ms；
   *   若到点改调 Store.save()，会再叠加这里的 180ms 变成 680ms，不符规格，也不符合「立即落盘」语义。
   *   两条路径写入的是同一个 state 文档：rawSet 优先 StorageDB.save（IndexedDB，单文档 key current，权威），
   *   StorageDB 未激活时才降级 localStorage（仅作迁移来源/兜底）。chineseWorkbench 随整份 state 一起落盘，
   *   不单独建 localStorage 孤岛。返回 {ok:false,pending:true,error} 时旧数据仍在内存，可导出待保存数据。
   */
  function save(immediate, opts) { if (!state) load(); return persist(immediate, opts); }
  // Nested mutations commit as one state document. On failure retain an exportable candidate.
  function transaction(fn) {
    var beforeJson = JSON.stringify(get());
    transactionDepth++;
    var result;
    try { result = fn(); }
    catch(e) { state = JSON.parse(beforeJson); rev += 1; transactionDepth--; notifyStateReplaced('rollback'); throw e; }
    transactionDepth--;
    if (result && result.ok === false) {
      if (JSON.stringify(state) !== beforeJson) { state = JSON.parse(beforeJson); rev += 1; notifyStateReplaced('rollback'); }
      return result;
    }
    var saved = persist(true);
    if (!saved.ok) { pendingRecovery = JSON.parse(JSON.stringify(state)); state = JSON.parse(beforeJson); rev += 1; notifyStateReplaced('rollback'); return {ok:false,reason:saved.error}; }
    pendingRecovery = null;
    return result;
  }

  function subscribe(fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; }
  function subscribeSaveStatus(fn) { saveStatusListeners.push(fn); return function () { saveStatusListeners = saveStatusListeners.filter(function (f) { return f !== fn; }); }; }
  function subscribeStateReplaced(fn) { stateReplacedListeners.push(fn); return function () { stateReplacedListeners = stateReplacedListeners.filter(function (f) { return f !== fn; }); }; }

  function slimResponses(responses) {
    var out = {};
    Object.keys(responses || {}).forEach(function (qid) {
      var r = responses[qid];
      if (!r || typeof r !== 'object') return;
      var row = {
        correct: r.correct !== undefined ? r.correct : null,
        graded: !!r.graded,
        review: r.review || '',
        at: r.at || '',
        submittedAt: r.submittedAt || '',
        reviewedAt: r.reviewedAt || '',
        markedAt: r.markedAt || ''
      };
      if (r.reviewExposure) row.reviewExposure = r.reviewExposure;
      if (r.hint_used === true || r.usedHint === true || Number(r.help_level) > 0 || Number(r.hint_level) > 0) {
        row.hintUsed = true;
        row.helpLevel = Number(r.help_level || r.hint_level) || 1;
      }
      if (r.markedWrongManually) {
        row.markedWrongManually = true;
      }
      if (r.aiGrading && Array.isArray(r.aiGrading.rubric_results) && r.aiGrading.rubric_results.length) {
        row.rubricStatuses = r.aiGrading.rubric_results.slice(0, 12).map(function (it) {
          return (it && (it.status === 'hit' || it.status === 'partial' || it.status === 'miss')) ? it.status : 'miss';
        });
        if (r.aiGrading.partialRetry && r.aiGrading.partialRetry.mode === 'partial') {
          row.partialRetry = true;
        }
      }
      var isWrongOrDoubt = r.correct === false || r.review === 'again' || r.review === 'teacher' || r.review === 'uncertain';
      if (isWrongOrDoubt) {
        var valStr = String(r.value || '').trim();
        if (valStr) row.wrongValue = valStr.slice(0, 260);
        var thoughtStr = r.aiGrading && typeof r.aiGrading.thought === 'string' ? r.aiGrading.thought.trim() : '';
        if (thoughtStr) row.wrongNote = thoughtStr.slice(0, 160);
        if (r.aiGrading && Array.isArray(r.aiGrading.blank_results) && r.aiGrading.blank_results.length) {
          var wb = r.aiGrading.blank_results.filter(function (b) { return b && b.correct === false; }).map(function (b) {
            return { index: b.index, answer: String(b.answer || '').slice(0, 80) };
          });
          if (wb.length) row.wrongBlanks = wb;
        }
        if (r.aiGrading && Array.isArray(r.aiGrading.mistake_spans) && r.aiGrading.mistake_spans.length) {
          row.mistakeSpans = r.aiGrading.mistake_spans.slice(0, 6).map(function (sp) {
            return {
              quote: String((sp && sp.quote) || '').slice(0, 120),
              level: sp && sp.level === 'partial' ? 'partial' : 'error',
              tag: String((sp && sp.tag) || '').slice(0, 16)
            };
          });
        }
        if (r.aiGrading && Array.isArray(r.aiGrading.missing_steps) && r.aiGrading.missing_steps.length) {
          row.missingSteps = r.aiGrading.missing_steps.slice(0, 4).map(function (ms) {
            return String(ms || '').slice(0, 80);
          }).filter(Boolean);
        }
        var attrStr = r.aiGrading && typeof r.aiGrading.error_attribution === 'string' ? r.aiGrading.error_attribution.trim() : '';
        if (attrStr) row.errorAttribution = attrStr.slice(0, 600);
      }
      out[qid] = row;
    });
    return out;
  }

  function slimTransfers(out, r) {
    ['incomingWrongs', 'assignedIncomingWrongs'].forEach(function (key) {
      if (!Array.isArray(r[key]) || !r[key].length) return;
      out[key] = r[key].filter(function (it) { return it && it.qid; }).map(function (it) {
        return { qid: String(it.qid), fromLesson: String(it.fromLesson || ''), fromRound: Number(it.fromRound || 1), at: String(it.at || '') };
      });
    });
  }

  function slimEnglishRound(r) {
    if (!r || typeof r !== 'object') return null;
    var t = r.teaching || {};
    var out = {
      round: r.round || 1,
      readDone: !!r.readDone,
      completedAt: r.completedAt || '',
      learningCompletedAt: r.learningCompletedAt || '',
      dueDate: r.dueDate || '',
      studyDates: Array.isArray(r.studyDates) ? r.studyDates.slice() : [],
      teaching: {
        stage: t.stage || '',
        selfCheck: t.selfCheck || '',
        selfCheckedAt: t.selfCheckedAt || '',
        selfCheckUpdatedAt: t.selfCheckUpdatedAt || '',
        updatedAt: t.updatedAt || '',
        studyDates: Array.isArray(t.studyDates) ? t.studyDates.slice() : []
      },
      responses: slimResponses(r.responses)
    };
    if (Array.isArray(r.reviewQuestions) && r.reviewQuestions.length) {
      out.reviewQuestionIds = r.reviewQuestions.map(function (q) { return q && (q.id || q.question_id) || ''; }).filter(Boolean);
    }
    if (r.cooldownMeta && typeof r.cooldownMeta === 'object') {
      out.cooldownMeta = {
        reason: String(r.cooldownMeta.reason || ''),
        failStreak: Number(r.cooldownMeta.failStreak || 0),
        days: Number(r.cooldownMeta.days || 0),
        cooledAt: String(r.cooldownMeta.cooledAt || '')
      };
    }
    slimTransfers(out, r);
    return out;
  }

  function slimScienceRound(r) {
    if (!r || typeof r !== 'object') return null;
    var t = r.teaching || {}, cr = r.conceptReview;
    var out = {
      id: r.id || '',
      round: r.round || 1,
      readDone: !!r.readDone,
      completedAt: r.completedAt || '',
      dueDate: r.dueDate || '',
      completionSource: r.completionSource || '',
      studyDates: Array.isArray(r.studyDates) ? r.studyDates.slice() : [],
      teaching: {
        stage: t.stage || '',
        updatedAt: t.updatedAt || '',
        studyDates: Array.isArray(t.studyDates) ? t.studyDates.slice() : []
      },
      conceptReview: cr && typeof cr === 'object' ? {
        value: cr.value || '',
        at: cr.at || '',
        source: cr.source || '',
        studyDates: Array.isArray(cr.studyDates) ? cr.studyDates.slice() : []
      } : null,
      responses: slimResponses(r.responses)
    };
    if (Array.isArray(r.reviewQuestions) && r.reviewQuestions.length) {
      out.reviewQuestionIds = r.reviewQuestions.map(function (q) { return q && (q.id || q.question_id) || ''; }).filter(Boolean);
    }
    if (r.cooldownMeta && typeof r.cooldownMeta === 'object') {
      out.cooldownMeta = {
        reason: String(r.cooldownMeta.reason || ''),
        failStreak: Number(r.cooldownMeta.failStreak || 0),
        days: Number(r.cooldownMeta.days || 0),
        cooledAt: String(r.cooldownMeta.cooledAt || '')
      };
    }
    slimTransfers(out, r);
    return out;
  }

  function exportMobileSnapshot() {
    var s = get();
    var settings = s.settings || {};
    var slimProgress = {};
    ['english', 'math', 'physics', 'chemistry', 'biology', 'chinese'].forEach(function (sid) {
      slimProgress[sid] = {};
      var src = (s.progress && s.progress[sid]) || {};
      Object.keys(src).forEach(function (kid) {
        var row = src[kid];
        if (!row || typeof row !== 'object') return;
        slimProgress[sid][kid] = {
          id: row.id || kid,
          status: row.status || 'in_progress',
          round: row.round || 1,
          completedAt: row.completedAt || '',
          dueDate: row.dueDate || '',
          selfCheck: row.selfCheck || '',
          responses: slimResponses(row.responses)
        };
      });
    });

    var slimEnCtx = {};
    Object.keys((s.contentLearning && s.contentLearning.contexts) || {}).forEach(function (k) {
      var c = s.contentLearning.contexts[k];
      if (!c || typeof c !== 'object') return;
      var base = slimEnglishRound(c);
      base.history = Array.isArray(c.history) ? c.history.map(slimEnglishRound).filter(Boolean) : [];
      slimEnCtx[k] = base;
    });

    var slimSci = {};
    ['math', 'physics', 'chemistry', 'biology', 'chinese'].forEach(function (sid) {
      var sub = s.subjectLearning && s.subjectLearning[sid];
      if (!sub || typeof sub !== 'object') return;
      var ctxs = {};
      Object.keys(sub.contexts || {}).forEach(function (kid) {
        var c = sub.contexts[kid];
        if (!c || typeof c !== 'object' || c.referenceOnly === true) return;
        var base = slimScienceRound(c);
        base.history = Array.isArray(c.history) ? c.history.map(slimScienceRound).filter(Boolean) : [];
        ctxs[kid] = base;
      });
      slimSci[sid] = { lastLesson: sub.lastLesson || '', contexts: ctxs };
    });

    var slimDays = {};
    Object.keys((s.studyFlow && s.studyFlow.days) || {}).forEach(function (dk) {
      var d = s.studyFlow.days[dk];
      if (!d || typeof d !== 'object') return;
      slimDays[dk] = {
        date: d.date || dk,
        budget: d.budget,
        minutes: d.minutes,
        mode: d.mode || 'normal',
        scheduleVersion: d.scheduleVersion || null,
        subjects: Array.isArray(d.subjects) ? d.subjects.slice() : [],
        updatedAt: d.updatedAt || '',
        items: Array.isArray(d.items) ? d.items.filter(function (it) { return it && typeof it === 'object'; }).map(function (it) {
          return {
            id: it.id, kind: it.kind, subject: it.subject, kid: it.kid,
            day: it.day, task: it.task, ref: it.ref, baseline: it.baseline,
            round: it.round, selected: it.selected, title: it.title,
            minutes: it.minutes, priority: it.priority, reason: it.reason,
            openedAt: it.openedAt || ''
          };
        }) : []
      };
    });

    var slimChecks = {};
    Object.keys((s.physicsChecks && s.physicsChecks.attempts) || {}).forEach(function (aid) {
      var a = s.physicsChecks.attempts[aid];
      if (!a || typeof a !== 'object') return;
      slimChecks[aid] = {
        id: a.id || aid, knowledge_id: a.knowledge_id || '',
        startedAt: a.startedAt || '', submittedAt: a.submittedAt || '',
        correct: a.correct, total: a.total
      };
    });

    // 备课只需知道这些题已接触，专题卷、试卷和补习的作答原文不随题号导出。
    var otherExposureIds = new Set();
    function collectExposureIds(questions) {
      if (Array.isArray(questions)) questions.forEach(function (q) {
        if (q && (q.id || q.question_id)) otherExposureIds.add(q.id || q.question_id);
      });
    }
    Object.values((s.topicTests && s.topicTests.attempts) || {}).forEach(function (a) { if (a) collectExposureIds(a.questions); });
    Object.keys((s.physicsChecks && s.physicsChecks.exposures) || {}).forEach(function (id) {
      if (s.physicsChecks.exposures[id]) otherExposureIds.add(id);
    });
    var slimRem = {};
    Object.keys((s.remediation && s.remediation.items) || {}).forEach(function (rid) {
      var r = s.remediation.items[rid];
      if (!r || typeof r !== 'object') return;
      collectExposureIds(r.exposures);
      slimRem[rid] = {
        id: r.id || rid, subject: r.subject || '', knowledge_id: r.knowledge_id || '',
        examMethodId: r.examMethodId || '', cause: r.cause || '',
        status: r.status || '', dueDate: r.dueDate || '',
        history: Array.isArray(r.history) ? r.history.filter(function (h) { return h && typeof h === 'object'; }).map(function (h) {
          return { startedAt: h.startedAt || '', submittedAt: h.submittedAt || '', correct: h.correct, independent: !!h.independent };
        }) : [],
        active: r.active ? { startedAt: r.active.startedAt || '', submittedAt: r.active.submittedAt || '' } : null
      };
    });

    var slimPapers = {};
    Object.keys((s.paperLibrary && s.paperLibrary.attempts) || {}).forEach(function (aid) {
      var a = s.paperLibrary.attempts[aid];
      if (!a || typeof a !== 'object') return;
      collectExposureIds((a.snapshot || {}).questions);
      slimPapers[aid] = {
        id: a.id || aid, paperId: a.paperId || '', subject: a.subject || '',
        title: a.title || '', startedAt: a.startedAt || '', submittedAt: a.submittedAt || ''
      };
    });

    var slimAttr = {};
    var rawAttrs = (s.studySupport && s.studySupport.mistakeAttributions) || {};
    Object.keys(rawAttrs).sort(function (a, b) {
      var ta = (rawAttrs[a] && rawAttrs[a].updatedAt) || '';
      var tb = (rawAttrs[b] && rawAttrs[b].updatedAt) || '';
      return tb.localeCompare(ta);
    }).slice(0, 200).forEach(function (k) {
      var item = rawAttrs[k];
      if (!item || typeof item !== 'object') return;
      var note = typeof item.note === 'string' ? item.note.trim() : '';
      if (!note) return;
      slimAttr[k] = {
        note: note.slice(0, 600),
        source: typeof item.source === 'string' ? item.source : 'user',
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : '',
        subject: typeof item.subject === 'string' ? item.subject : '',
        kid: typeof item.kid === 'string' ? item.kid : '',
        round: Number(item.round) || 1,
        qid: typeof item.qid === 'string' ? item.qid : ''
      };
    });

    // 精简导出课程疑惑笔记与圈选批注（不导出 AI 聊天全文与图片 Base64），供次日复习与 Gemini 改课读取
    var slimDoubts = [];
    var rawCoursesSupport = (s.studySupport && s.studySupport.courses) || {};
    Object.keys(rawCoursesSupport).forEach(function (courseKey) {
      var row = rawCoursesSupport[courseKey];
      var dmap = row && row.doubts && typeof row.doubts === 'object' ? row.doubts : null;
      if (!dmap) return;
      var cut = courseKey.indexOf(':');
      var dSubj = cut > 0 ? courseKey.slice(0, cut) : '';
      var dKid = cut > 0 ? courseKey.slice(cut + 1).replace(/^K:/, '') : courseKey;
      var pageTitle = '';
      var pageKind = '';
      if (dSubj === 'page') {
        var meta = row && row.meta && typeof row.meta === 'object' ? row.meta : null;
        var cut2 = dKid.indexOf(':');
        pageKind = (meta && typeof meta.pageKind === 'string' && meta.pageKind) || (cut2 > 0 ? dKid.slice(0, cut2) : dKid);
        dSubj = (meta && typeof meta.subject === 'string' && meta.subject) || 'general';
        dKid = (meta && typeof meta.id === 'string' && meta.id) || (cut2 > 0 ? dKid.slice(cut2 + 1) : dKid);
        pageTitle = (meta && typeof meta.title === 'string') ? meta.title.slice(0, 120) : '';
      }
      Object.keys(dmap).forEach(function (did) {
        var d = dmap[did];
        if (!d || typeof d !== 'object') return;
        var quote = typeof d.quote === 'string' ? d.quote.trim() : '';
        var note = typeof d.note === 'string' ? d.note.trim() : '';
        if (!quote && !note) return;
        var reg = d.region && typeof d.region === 'object' ? d.region : null;
        var cap = d.capture && typeof d.capture === 'object' ? d.capture : null;
        var outItem = {
          id: typeof d.id === 'string' ? d.id : did,
          courseKey: courseKey,
          subject: dSubj,
          kid: dKid,
          round: Number(d.round) || 1,
          kind: d.kind === 'region' ? 'region' : (d.kind === 'ask' ? 'ask' : 'selection'),
          quote: (quote || '[框选区域]').slice(0, 280),
          note: note.slice(0, 600),
          context: typeof d.context === 'string' ? d.context.trim().slice(0, 200) : '',
          createdAt: typeof d.createdAt === 'string' ? d.createdAt : '',
          updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : '',
          resolvedAt: typeof d.resolvedAt === 'string' ? d.resolvedAt : ''
        };
        if (typeof d.resolvedBy === 'string' && d.resolvedBy) outItem.resolvedBy = d.resolvedBy.slice(0, 24);
        if (typeof d.reopenedAt === 'string' && d.reopenedAt) outItem.reopenedAt = d.reopenedAt.slice(0, 40);
        if (pageTitle) outItem.pageTitle = pageTitle;
        if (pageKind) outItem.pageKind = pageKind;
        if (reg && typeof reg.sectionTitle === 'string' && reg.sectionTitle) outItem.sectionTitle = reg.sectionTitle.slice(0, 120);
        if (reg && typeof reg.questionId === 'string' && reg.questionId) outItem.questionId = reg.questionId.slice(0, 100);
        if (reg && typeof reg.figureSrc === 'string' && reg.figureSrc) outItem.figureSrc = reg.figureSrc.slice(0, 220);
        if (cap && typeof cap.path === 'string' && cap.path) outItem.capturePath = cap.path.slice(0, 200);
        if (Array.isArray(d.qa) && d.qa.length) {
          outItem.qa = d.qa.slice(-4).map(function (t) {
            return {
              q: typeof t.q === 'string' ? t.q.trim().slice(0, 260) : '',
              a: typeof t.a === 'string' ? t.a.trim().slice(0, 360) : '',
              at: typeof t.at === 'string' ? t.at.slice(0, 40) : '',
              hadImage: !!t.hadImage
            };
          }).filter(function (t) { return t.q || t.a; });
        }
        if (d.geminiReview && typeof d.geminiReview === 'object' && d.geminiReview.status) {
          outItem.geminiReview = {
            status: String(d.geminiReview.status).slice(0, 24),
            message: typeof d.geminiReview.message === 'string' ? d.geminiReview.message.slice(0, 320) : '',
            reviewedAt: typeof d.geminiReview.reviewedAt === 'string' ? d.geminiReview.reviewedAt.slice(0, 40) : ''
          };
          if (d.geminiReview.targetRound) outItem.geminiReview.targetRound = Number(d.geminiReview.targetRound) || 0;
          if (d.geminiReview.repliedAt) outItem.geminiReview.repliedAt = String(d.geminiReview.repliedAt).slice(0, 40);
        }
        slimDoubts.push(outItem);
      });
    });
    slimDoubts.sort(function (a, b) {
      var ua = a.resolvedAt ? 1 : 0, ub = b.resolvedAt ? 1 : 0;
      if (ua !== ub) return ua - ub;
      return (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '');
    });
    slimDoubts = slimDoubts.slice(0, 120);

    // 精简导出学生在单题「追问 AI」中的提问原文（绝不导出冗长 AI 回复，零快照膨胀）
    var slimQuestionPrompts = {};
    var rawQChats = (s.studySupport && s.studySupport.questionChats) || {};
    Object.keys(rawQChats).sort(function (a, b) {
      var ta = (rawQChats[a] && rawQChats[a].at) || '';
      var tb = (rawQChats[b] && rawQChats[b].at) || '';
      return tb.localeCompare(ta);
    }).slice(0, 80).forEach(function (k) {
      var chatRow = rawQChats[k];
      if (!chatRow || !Array.isArray(chatRow.turns)) return;
      var prompts = chatRow.turns.filter(function (t) {
        return t && t.role === 'user' && typeof t.content === 'string' && t.content.trim();
      }).slice(-3).map(function (t) { return t.content.trim().slice(0, 180); });
      if (!prompts.length) return;
      slimQuestionPrompts[k] = {
        at: typeof chatRow.at === 'string' ? chatRow.at : '',
        prompts: prompts
      };
    });

    var payload = {
      schema: s.schema || SCHEMA,
      meta: {
        createdAt: s.meta && s.meta.createdAt || '',
        updatedAt: s.meta && s.meta.updatedAt || '',
        planVersion: s.meta && s.meta.planVersion || 'v1.0',
        dataVersion: s.meta && s.meta.dataVersion || 1
      },
      settings: {
        studentName: settings.studentName || '',
        targetScore: settings.targetScore,
        currentScore: settings.currentScore,
        dailyMinutes: settings.dailyMinutes || 360,
        subjectWeights: settings.subjectWeights || { english: 1, math: 1, physics: 1, chemistry: 1, biology: 1, chinese: 1 },
        dailyVocabulary: settings.dailyVocabulary === true,
        dailyListening: settings.dailyListening === true,
        examDate: (settings.examDate && settings.examDate !== '2027-06-08') ? settings.examDate : '2027-06-07',
        dayOne: settings.dayOne || '2026-09-13',
        theme: settings.theme || 'auto',
        todayOverride: settings.todayOverride || ''
      },
      progress: slimProgress,
      contentLearning: { contexts: slimEnCtx },
      subjectLearning: slimSci,
      studyFlow: {
        curriculumVersion: s.studyFlow && s.studyFlow.curriculumVersion || 7,
        reviewPolicyVersion: (s.studyFlow && Number(s.studyFlow.reviewPolicyVersion)) || 0,
        pendingIncomingWrongs: (function () {
          var outP = {}, rawP = (s.studyFlow && s.studyFlow.pendingIncomingWrongs) || {};
          Object.keys(rawP).forEach(function (pk) {
            if (!Array.isArray(rawP[pk]) || !rawP[pk].length) return;
            outP[pk] = rawP[pk].filter(function (it) { return it && it.qid; }).map(function (it) {
              return { qid: String(it.qid), fromLesson: String(it.fromLesson || ''), fromRound: Number(it.fromRound || 1), at: String(it.at || '') };
            });
          });
          return outP;
        }()),
        preferences: s.studyFlow && s.studyFlow.preferences || {},
        todayBudgetOverride: (s.studyFlow && s.studyFlow.todayBudgetOverride && typeof s.studyFlow.todayBudgetOverride === 'object')
          ? {
            date: String(s.studyFlow.todayBudgetOverride.date || ''),
            minutes: Number(s.studyFlow.todayBudgetOverride.minutes) || 0,
            mode: s.studyFlow.todayBudgetOverride.mode === 'minimum' ? 'minimum' : 'normal',
            updatedAt: String(s.studyFlow.todayBudgetOverride.updatedAt || '')
          } : null,
        reasonCorrections: (function () {
          var outC = {}, rawC = (s.studyFlow && s.studyFlow.reasonCorrections) || {};
          Object.keys(rawC).slice(0, 120).forEach(function (ck) {
            var it = rawC[ck];
            if (!it || typeof it !== 'object') return;
            outC[ck] = {
              code: String(it.code || ''),
              label: String(it.label || '').slice(0, 120),
              note: String(it.note || '').slice(0, 240),
              updatedAt: String(it.updatedAt || '')
            };
          });
          return outC;
        }()),
        days: slimDays
      },
      attempts: (Array.isArray(s.attempts) ? s.attempts : []).filter(function (a) { return a && typeof a === 'object'; }).map(function (a) {
        return {
          questionId: a.questionId || a.question_id || '',
          knowledgeId: a.knowledgeId || a.knowledge_id || '',
          subject: a.subject || '',
          correct: a.correct !== undefined ? a.correct : null,
          at: a.at || ''
        };
      }),
      question_attempts: (Array.isArray(s.question_attempts) ? s.question_attempts : []).filter(function (a) { return a && typeof a === 'object'; }).map(function (a) {
        return {
          question_id: a.question_id || '',
          knowledge_id: a.knowledge_id || '',
          correct: a.correct !== undefined ? a.correct : null,
          hint_used: !!a.hint_used,
          purpose: a.purpose || '',
          at: a.at || '',
          date: a.date || ''
        };
      }),
      physicsChecks: { attempts: slimChecks },
      otherExposureIds: Array.from(otherExposureIds),
      remediation: { items: slimRem },
      paperLibrary: { attempts: slimPapers },
      dayLogs: s.dayLogs || {},
      streak: s.streak || { current: 0, best: 0, lastStudyDate: '' },
      reviews: Array.isArray(s.reviews) ? s.reviews.slice(-500) : [],
      mistakeAttributions: slimAttr,
      studyDoubts: slimDoubts,
      questionPrompts: slimQuestionPrompts
    };

    return {
      _app: '高考AI备考系统',
      _kind: 'mobile-snapshot',
      _schema: SCHEMA,
      _exportedAt: new Date().toISOString(),
      payload: payload
    };
  }

  var mobileSyncTimer = null;
  var mobilePushInFlight = null;
  var mobilePushQueued = false;
  var mobilePushWaiters = [];
  var mobileSyncSeq = 0;
  var SNAPSHOT_KEEPALIVE_LIMIT = 60000;
  function mobileSourceId() {
    var origin = '';
    try { origin = (global.location && global.location.origin) || ''; } catch (e) {}
    return origin + '|' + KEY;
  }
  function utf8ByteLength(str) {
    try {
      if (typeof global.TextEncoder === 'function') return new global.TextEncoder().encode(str).length;
    } catch (e) {}
    try {
      return unescape(encodeURIComponent(str)).length;
    } catch (e) {
      return str.length * 3;
    }
  }
  function canPushMobileSnapshot() {
    if (global.GK_STORAGE_NAMESPACE || typeof global.fetch !== 'function' || !global.location) return false;
    if (!/^https?:$/i.test(global.location.protocol || '')) return false;
    var host = (global.location.hostname || '').toLowerCase();
    return host === '127.0.0.1' || host === 'localhost';
  }
  function sendOneMobileSnapshot(opts) {
    if (!canPushMobileSnapshot() || !state) return Promise.resolve({ ok: false, skipped: true });
    var targetRev = lastPersistedRev >= 0 ? lastPersistedRev : rev;
    var seq = ++mobileSyncSeq;
    try {
      var snap = exportMobileSnapshot();
      snap._syncMeta = {
        source: mobileSourceId(),
        seq: seq,
        rev: targetRev,
        forceSource: !!(opts && opts.forceSource)
      };
      var body = JSON.stringify(snap);
      // Chromium/WebView2 enforces a 64 KiB cap on fetch(..., { keepalive: true }).
      // Omit keepalive once the UTF-8 snapshot exceeds 60 KB so large study histories still sync.
      var useKeepalive = utf8ByteLength(body) <= SNAPSHOT_KEEPALIVE_LIMIT;
      var send = function (ka) {
        var fOpts = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: body
        };
        if (ka) fOpts.keepalive = true;
        return global.fetch('/api/mobile/snapshot', fOpts).then(function (r) { return r.json(); });
      };
      var applyRes = function (res) {
        if (res && res.ok && (!res.data || res.data.saved !== false) && targetRev > lastSyncedMobileRev) {
          lastSyncedMobileRev = targetRev;
        }
        return res;
      };
      return send(useKeepalive).then(applyRes).catch(function () {
        if (useKeepalive && !mobilePushQueued) {
          return send(false).then(applyRes).catch(function () { return { ok: false }; });
        }
        return { ok: false };
      });
    } catch (e) {
      return Promise.resolve({ ok: false });
    }
  }
  function pushMobileSnapshotNow(opts) {
    if (mobileSyncTimer) { clearTimeout(mobileSyncTimer); mobileSyncTimer = null; }
    if (!canPushMobileSnapshot() || !state) return Promise.resolve({ ok: false, skipped: true });
    if (mobilePushInFlight) {
      mobilePushQueued = true;
      var queuedOpts = opts || null;
      return new Promise(function (resolve) {
        mobilePushWaiters.push({ resolve: resolve, opts: queuedOpts });
      });
    }
    var run = function (curOpts) {
      mobilePushInFlight = sendOneMobileSnapshot(curOpts).then(function (res) {
        mobilePushInFlight = null;
        if (mobilePushQueued) {
          mobilePushQueued = false;
          var waiters = mobilePushWaiters.slice();
          mobilePushWaiters = [];
          var nextOpts = null;
          for (var i = 0; i < waiters.length; i++) {
            if (waiters[i].opts) nextOpts = waiters[i].opts;
          }
          run(nextOpts).then(function (nextRes) {
            for (var j = 0; j < waiters.length; j++) {
              try { waiters[j].resolve(nextRes); } catch (e) {}
            }
          });
        }
        return res;
      });
      return mobilePushInFlight;
    };
    return run(opts || null);
  }
  function scheduleMobileSync() {
    if (!canPushMobileSnapshot()) return;
    if (mobileSyncTimer) clearTimeout(mobileSyncTimer);
    mobileSyncTimer = setTimeout(function () {
      mobileSyncTimer = null;
      pushMobileSnapshotNow();
    }, 600);
  }

  /* ---------------- 导入 / 导出（§39） ---------------- */
  function checksum(text) {
    var n=2166136261;
    for(var i=0;i<text.length;i++){n^=text.charCodeAt(i);n=Math.imul(n,16777619);}
    return 'fnv1a32:'+ (n>>>0).toString(16);
  }
  function exportJSON() {
    var s = JSON.parse(JSON.stringify(get(),function(key,value){
      return /^(api_?key|authorization|access_?token|refresh_?token|secret)$/i.test(key)?undefined:value;
    }));
    return JSON.stringify({
      _app: '高考英语AI学习系统',
      _exportedAt: new Date().toISOString(),
      _schema: SCHEMA,
      _plan_version:s.meta.planVersion,
      _content_version:(global.COURSE_CONTENT ? COURSE_CONTENT.meta.version : 'contracts-2.0'),
      _checksum:checksum(JSON.stringify(s)),
      payload: s
    }, null, 2);
  }

  function mergeEntities(a, b, path, conflicts) {
    if (b == null) return a;
    if (a == null) return b;
    if (Array.isArray(a) && Array.isArray(b)) {
      var out = a.slice();
      function itemKey(item) {
        if (!item || typeof item !== 'object') return '';
        var explicit = item.id || item.attempt_id || item.settlement_key || item.task_id || item.step_id;
        if (explicit) return String(explicit);
        var qid = item.questionId || item.question_id;
        if (qid) {
          if (path === '.attempts' || item.at) return String(qid) + '@' + String(item.at || '');
          return String(qid);
        }
        return '';
      }
      b.forEach(function(x) {
        var id = itemKey(x);
        var idx = out.findIndex(function(y) { return id ? itemKey(y) === id : JSON.stringify(x) === JSON.stringify(y); });
        if (idx < 0) out.push(x);
        else if (JSON.stringify(out[idx]) !== JSON.stringify(x)) conflicts.push(path + ':' + id);
      });
      return out;
    }
    if (typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      var out = Object.assign({}, a);
      // 原子保护路径（docs/27 §6.3 Keep-Local）：这些路径下按实体 id/键逐条比较，
      // 同 id 内容不一致只记入 conflicts 并严格保留本机值，绝不逐字段拼接文本或数组。
      // 轨 2 语文训练的 drafts/documents/essays 是键值对象，在此与五科既有实体同等保护；
      // sessions 是数组，走本函数上方的 Array 分支（同 id 差异记 conflicts、保留本机项），
      // 不会到达本对象分支，故不列入本表。
      var atomicPaths = ['.lessons','.taskState','.dayLogs','.kbMastery','.knowledgeState','.settlements','.contentLearning.contexts','.paperLibrary.custom','.paperLibrary.attempts','.studyFlow.days','.studyFlow.pendingIncomingWrongs','.studyFlow.reasonCorrections','.remediation.items','.physicsChecks.attempts','.physicsChecks.exposures','.speechOutput.attempts','.speechOutput.selfAssessments',
        '.chineseWorkbench.drafts','.chineseWorkbench.documents','.chineseWorkbench.essays','.topicTests.attempts',
        '.starMap.celebrated','.starMap.pending','.extracurricular.readLessons','.extracurricular.positions'];
      Object.keys(b).forEach(function(k) {
        if (['__proto__','constructor','prototype'].indexOf(k) >= 0) return;
        var hasLocal = Object.prototype.hasOwnProperty.call(a, k);
        var localVal = hasLocal ? a[k] : undefined;
        if ((atomicPaths.indexOf(path)>=0 || /^\.subjectLearning\.[^.]+\.contexts$/.test(path) || /^\.progress\.[^.]+$/.test(path)) && hasLocal && localVal != null && JSON.stringify(localVal)!==JSON.stringify(b[k])) {
          conflicts.push(path+'.'+k);out[k]=localVal;
        } else out[k] = mergeEntities(localVal, b[k], path + '.' + k, conflicts);
      });
      return out;
    }
    var ignorePaths = ['.ui.focusGoalPreset', '.studyFlow.reviewPolicyVersion'];
    if (a !== b && b !== '' && path.indexOf('meta.') < 0 && path !== 'schema' && path !== '.schema' && ignorePaths.indexOf(path) < 0) conflicts.push(path);
    return a;
  }
  // Validate collection boundaries before merging or migrating an import. Missing
  // legacy fields still use the existing migration; unknown extensions survive.
  // Feature-owned quarantined data (speechOutput) keeps its own compatibility check.
  function validateImportShape(incoming) {
    function container(value, array, path) {
      if (!(array ? Array.isArray(value) : value && typeof value === 'object' && !Array.isArray(value))) {
        throw new Error('备份字段 ' + path + ' 应为' + (array ? '数组' : '对象') + '；尚未写入');
      }
    }
    var arrays = ['attempts','reviews','question_attempts','adjustmentProposals','wrongQuestions','reviewQueue','tests','practiceLogs','changeLogs','copyLogs'];
    // chineseWorkbench 为轨 2 独立顶层对象白名单（docs/27 §6.3）：非对象（字符串/数组）一律拦截。
    // 其余既有字段清单保持原样，不改动任何既有字段的校验与合并语义。
    var objects = ['meta','settings','progress','contentLearning','subjectLearning','studySupport','paperLibrary','studyFlow','remediation','physicsChecks',
      'profile','settlements','masteryEvidence','wordState','taskState','dayLogs','skillScores','kbMastery','lessons','knowledgeState','streak','ui','chineseWorkbench','topicTests','starMap','extracurricular'];
    arrays.concat(objects).forEach(function (key) {
      // Root nulls were historically treated as missing by migrate().
      if (incoming[key] == null) return;
      var array = arrays.indexOf(key) >= 0;
      container(incoming[key], array, key);
      if (array) incoming[key].forEach(function (record, index) { container(record, false, key + '[' + index + ']'); });
    });
    // These maps hold records, not scalar values. Do not require new fields or
    // IDs on historical records; only reject values their readers cannot use.
    ['settlements','wordState','taskState','dayLogs','skillScores','kbMastery','lessons','knowledgeState'].forEach(function (key) {
      Object.keys(incoming[key] || {}).forEach(function (id) { container(incoming[key][id], false, key + '.' + id); });
    });
    Object.keys(incoming.masteryEvidence || {}).forEach(function (id) {
      var list = incoming.masteryEvidence[id], path = 'masteryEvidence.' + id;
      container(list, true, path);
      list.forEach(function (record, index) { container(record, false, path + '[' + index + ']'); });
    });
    var nested = {
      contentLearning: ['contexts','audio'], studySupport: ['courses','questionChats','mistakeAttributions'], paperLibrary: ['custom','attempts'],
      studyFlow: ['days','preferences'], remediation: ['items'], physicsChecks: ['attempts','exposures'],
      topicTests: ['attempts'], starMap: ['celebrated','pending','prefs'], extracurricular: ['readLessons','positions']
    };
    Object.keys(nested).forEach(function (key) {
      if (!incoming[key]) return;
      nested[key].forEach(function (field) {
        if (!Object.prototype.hasOwnProperty.call(incoming[key], field)) return;
        var value = incoming[key][field];
        // CourseContent initializes these empty namespaces lazily; old StudyFlow
        // preferences are filled by the existing curriculum-version migration.
        if (value === null && (key === 'contentLearning' || key === 'studyFlow' && field === 'preferences' && !incoming.studyFlow.curriculumVersion)) return;
        container(value, false, key + '.' + field);
      });
    });
    var preferences = incoming.studyFlow && incoming.studyFlow.preferences;
    Object.keys(incoming.studySupport && incoming.studySupport.courses || {}).forEach(function (key) {
      var row = incoming.studySupport.courses[key], path = 'studySupport.courses.' + key;
      container(row, false, path);
      ['positions','doubts','chat'].forEach(function (name) { if (row[name] != null) container(row[name], false, path + '.' + name); });
      if (row.chat && row.chat.turns != null) {
        container(row.chat.turns, true, path + '.chat.turns');
        row.chat.turns.forEach(function (turn, index) { container(turn, false, path + '.chat.turns[' + index + ']'); });
      }
    });
    Object.keys(incoming.studySupport && incoming.studySupport.questionChats || {}).forEach(function (key) {
      var row = incoming.studySupport.questionChats[key], path = 'studySupport.questionChats.' + key;
      container(row, false, path);
      if (row.turns != null) {
        container(row.turns, true, path + '.turns');
        row.turns.forEach(function (turn, index) { container(turn, false, path + '.turns[' + index + ']'); });
      }
    });
    Object.keys(incoming.studySupport && incoming.studySupport.mistakeAttributions || {}).forEach(function (key) {
      var row = incoming.studySupport.mistakeAttributions[key], path = 'studySupport.mistakeAttributions.' + key;
      container(row, false, path);
    });
    if (preferences && Object.prototype.hasOwnProperty.call(preferences, 'subjects')) container(preferences.subjects, true, 'studyFlow.preferences.subjects');
    if (incoming.studyFlow && incoming.studyFlow.todayBudgetOverride != null) {
      container(incoming.studyFlow.todayBudgetOverride, false, 'studyFlow.todayBudgetOverride');
    }
    if (incoming.studyFlow && incoming.studyFlow.reasonCorrections != null) {
      container(incoming.studyFlow.reasonCorrections, false, 'studyFlow.reasonCorrections');
      Object.keys(incoming.studyFlow.reasonCorrections).forEach(function (ck) {
        container(incoming.studyFlow.reasonCorrections[ck], false, 'studyFlow.reasonCorrections.' + ck);
      });
    }
    // 轨 2 语文训练（docs/27 §6.1/§6.3）：顶层 chineseWorkbench 已在 objects 白名单按普通对象校验，
    // 这里再逐字段拦截损坏导入。sessions 必须是「含合法字符串 id 的对象」数组，
    // drafts / documents / essays 必须是普通键值对象，且每条内层记录也必须是普通对象
    // （与既有 lessons 的逐记录校验 :487-489 同强度；避免数组值被页面当成 object 直接写入而静默丢稿）。
    // 缺省字段留给 migrate() 补齐。
    var wb = incoming.chineseWorkbench;
    if (wb) {
      if (wb.sessions !== undefined) {
        container(wb.sessions, true, 'chineseWorkbench.sessions');
        wb.sessions.forEach(function (session, index) {
          container(session, false, 'chineseWorkbench.sessions[' + index + ']');
          if (typeof session.id !== 'string' || !session.id.trim()) {
            throw new Error('备份字段 chineseWorkbench.sessions[' + index + '] 的会话必须为含合法字符串 id 的对象；尚未写入');
          }
        });
      }
      ['drafts','documents','essays'].forEach(function (field) {
        if (wb[field] === undefined) return;
        container(wb[field], false, 'chineseWorkbench.' + field);
        Object.keys(wb[field]).forEach(function (key) {
          container(wb[field][key], false, 'chineseWorkbench.' + field + '.' + key);
        });
      });
    }
    ['physics','math','chemistry','biology','chinese'].forEach(function (sid) {
      var subject = incoming.subjectLearning && incoming.subjectLearning[sid];
      if (subject == null) return; // Existing learner lazily initializes an absent subject.
      container(subject, false, 'subjectLearning.' + sid);
      if (subject.contexts != null) container(subject.contexts, false, 'subjectLearning.' + sid + '.contexts');
    });
  }
  function validateImportSchema(value, path) {
    if (value === undefined) return; // Unversioned historical exports are still supported.
    if (!Number.isInteger(value) || value < 1) throw new Error('备份字段 ' + path + ' 版本不合法；尚未写入');
    if (value > SCHEMA) throw new Error('备份来自更新版本，请先升级系统');
  }
  function previewImport(text, mode) {
    var obj;
    try { obj = JSON.parse(text); } catch(e) { throw new Error('不是合法的 JSON 文件'); }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('文件结构不正确');
    var incoming = Object.prototype.hasOwnProperty.call(obj, 'payload') ? obj.payload : obj;
    if(obj._checksum && checksum(JSON.stringify(incoming))!==obj._checksum)throw new Error('备份校验和不一致，文件可能不完整；尚未写入');
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming) || (!incoming.settings && !incoming.wrongQuestions && !incoming.lessons)) throw new Error('文件结构不正确');
    validateImportSchema(obj._schema, '_schema');
    validateImportSchema(incoming.schema, 'schema');
    validateImportShape(incoming);
    var conflicts = [];
    var next = mode === 'merge' ? mergeEntities(get(), incoming, '', conflicts) : incoming;
    return {next:migrate(JSON.parse(JSON.stringify(next))), conflicts:conflicts};
  }
  function importJSON(text, mode, resolution) {
    var preview = previewImport(text, mode);
    if (preview.conflicts.length && resolution !== 'keep-local') throw new Error('导入冲突（尚未写入）：' + preview.conflicts.slice(0,20).join('、') + '。请预览并选择保留本机版本。');
    var before = get(), oldCorrupt = corruptRaw;
    state = preview.next;
    corruptRaw = null;
    var result = persist(true);
    if (!result.ok) { pendingRecovery = state; state = before; corruptRaw = oldCorrupt; notifyStateReplaced('rollback'); throw new Error(result.error); }
    notifyStateReplaced('import');
    return true;
  }

  function resetAll() { state = defaultState(); persist(true); notifyStateReplaced('reset'); }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function storageAvailable() { return !!(global.StorageDB && StorageDB.active()) || storageOk; }

  // Commit the debounce before navigation/backgrounding. Desktop shutdown also
  // awaits flush() while the WebView and IndexedDB are still alive.
  if (global.addEventListener) {
    global.addEventListener('pagehide', function() { if (state && saveStatus.pending) save(true); });
    global.addEventListener('beforeunload', function() { if (state && saveStatus.pending) save(true); });
    if (global.document && global.document.addEventListener) {
      global.document.addEventListener('visibilitychange', function() {
        if (global.document.visibilityState === 'hidden' && state && saveStatus.pending) save(true);
      });
    }
  }

  global.Store = {
    KEY: KEY, SCHEMA: SCHEMA,
    initialize: async function() {
      var initError = '';
      if(global.StorageDB){var r=await StorageDB.initialize(KEY);if(r && r.error){initError=r.error;saveStatus={ok:false,pending:true,error:r.error};}}
      var loaded = load();
      if(initError && saveStatus.ok) saveStatus={ok:false,pending:true,error:initError};
      scheduleMobileSync();
      return loaded;
    },
    flush: async function(opts) {
      var waitMobile = !!(opts && opts.waitMobileSync);
      var isClose = !!(opts && opts.reason === 'close');
      if (global.StudyExperience) StudyExperience.captureNow();
      var recentlyPersisted = !saveTimer && saveStatus.ok && !saveStatus.pending && rev === lastPersistedRev && (Date.now() - lastPersistedAt < 50);
      var cleanOnClose = isClose && !saveTimer && saveStatus.ok && !saveStatus.pending && rev === lastPersistedRev;
      var alreadyQueuedIdb = !!(global.StorageDB && StorageDB.active() && !saveTimer && saveStatus.ok && saveStatus.pending && rev === lastQueuedRev);
      if (!recentlyPersisted && !cleanOnClose && !alreadyQueuedIdb) {
        save(true);
      }
      if (global.StorageDB && StorageDB.active()) {
        try {
          // Another reference may enqueue a save while this barrier settles.
          // Await that existing queue too; do not start another save in the loop.
          var barrier;
          do { barrier = StorageDB.flush(); await barrier; } while (barrier !== StorageDB.flush());
        } catch (e) {
          var errMsg = (e && e.message) || String(e || '存储写入失败');
          saveStatus = { ok: false, pending: true, error: '尚未保存：' + errMsg + '。请导出待保存数据后重试。', seq: writeSeq };
          notifySaveStatus(saveStatus, writeSeq);
          return saveStatus;
        }
      }
      if (saveStatus.ok && !saveStatus.pending && canPushMobileSnapshot() && lastSyncedMobileRev !== lastPersistedRev) {
        if (waitMobile) {
          try {
            await Promise.race([
              pushMobileSnapshotNow(),
              new Promise(function (resolve) { setTimeout(resolve, 1200); })
            ]);
          } catch (e) {}
        } else {
          // 常规答题保存不阻塞等待手机快照 HTTP 回包，放到后台悄悄同步，答题按钮毫秒级解锁
          scheduleMobileSync();
        }
      }
      return saveStatus;
    },
    load: load, get: get, save: save, subscribe: subscribe,
    subscribeSaveStatus: subscribeSaveStatus,
    subscribeStateReplaced: subscribeStateReplaced,
    onWriteSettled: onWriteSettled,
    revision: function() { return rev; },
    lastPersistedRevision: function() { return lastPersistedRev; },
    writeSeq: function() { return writeSeq; },
    defaultState: defaultState, exportJSON: exportJSON, exportMobileSnapshot: exportMobileSnapshot,
    pushMobileSnapshot: pushMobileSnapshotNow, importJSON: importJSON,
    transaction: transaction, previewImport: previewImport,
    saveStatus: function() { return saveStatus; },
    recoveryJSON: function() { return corruptRaw !== null ? corruptRaw : JSON.stringify({payload:pendingRecovery || get()}, null, 2); },
    resetAll: resetAll, uid: uid, storageAvailable: storageAvailable
  };
})(window);
