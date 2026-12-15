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
  var SCHEMA = 2;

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
        dailyMinutes: p.dailyMinutes || 300,
        dailyVocabulary: false, // Vocabulary is studied on another platform; retain historical data.
        examDate: (global.COURSE && global.COURSE.system.examDate) || '2027-06-08',
        dayOne: (global.COURSE && global.COURSE.system.dayOne) || '2026-09-13',
        theme: 'auto',
        weekStartsMonday: false,
        todayOverride: ''      // 手动指定"今天"= 第几天（空 = 用真实日期）
      },
      contentLearning: { contexts: {}, audio: {} },
      subjectLearning: {},     // Independent subject progress; legacy English records keep their IDs.
      paperLibrary: { custom: {}, attempts: {} },
      studyFlow: { days: {}, curriculumVersion: 5, preferences: { subjects: ['english', 'physics', 'math', 'chemistry', 'biology'], mode: 'normal' } },
      remediation: { items: {} },
      physicsChecks: { attempts: {}, exposures: {} },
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
  var saveStatus = { ok: true, pending: false, error: '' };
  var corruptRaw = null, pendingRecovery = null, transactionDepth = 0;
  function rawSet(str) {
    memFallback = str;
    if (corruptRaw !== null) {
      saveStatus = {ok:false,pending:true,error:'旧数据无法解析，已保护原值。请先导出原始数据并恢复备份。'};
      return saveStatus;
    }
    if (global.StorageDB && StorageDB.active()) {
      saveStatus={ok:true,pending:true,error:''};
      var version=str;
      StorageDB.save(str).then(function(){
        if(memFallback===version) saveStatus={ok:true,pending:false,error:''};
        listeners.forEach(function(fn){try{fn(state);}catch(e){console.warn(e);}});
      }).catch(function(e){
        saveStatus={ok:false,pending:true,error:'尚未保存：'+e.message+'。请导出待保存数据后重试。'};
        listeners.forEach(function(fn){try{fn(state);}catch(e){console.warn(e);}});
      });
      return saveStatus;
    }
    try {
      if (corruptRaw !== null) throw new Error('旧数据无法解析，请先导出原始数据并恢复备份');
      global.localStorage.setItem(KEY, str);
      storageOk = true;
      saveStatus = { ok: true, pending: false, error: '' };
      return saveStatus;
    } catch (e) {
      storageOk = false;
      saveStatus = { ok: false, pending: true, error: '尚未保存：' + e.message + '。请导出待保存数据。' };
      return saveStatus;
    }
  }

  /* ---------------- 迁移 ---------------- */
  function migrate(s) {
    if (!s || typeof s !== 'object') return defaultState();
    var d = defaultState();
    // 逐层补齐缺失字段（向后兼容）
    Object.keys(d).forEach(function (k) {
      if (s[k] === undefined || s[k] === null) s[k] = d[k];
    });
    Object.keys(d.settings).forEach(function (k) {
      if (s.settings[k] === undefined) s.settings[k] = d.settings[k];
    });
    Object.keys(d.meta).forEach(function (k) {
      if (s.meta[k] === undefined) s.meta[k] = d.meta[k];
    });
    if (!s.studyFlow.curriculumVersion) {
      s.studyFlow.preferences = s.studyFlow.preferences || d.studyFlow.preferences;
      s.studyFlow.preferences.subjects = Array.from(new Set((s.studyFlow.preferences.subjects || []).concat(['math', 'chemistry', 'biology'])));
      s.studyFlow.curriculumVersion = 5;
    }
    Object.keys(s.kbMastery || {}).forEach(function(k){
      var m=s.kbMastery[k]; if(!m.source)m.source='LEGACY_ALGORITHM';
    });
    s.schema = SCHEMA;
    return s;
  }

  /* ---------------- 读写 ---------------- */
  var state = null;
  var listeners = [];
  var saveTimer = null;

  function load() {
    var raw = rawGet();
    if (!raw) { state = defaultState(); persist(true); return state; }
    try { state = migrate(JSON.parse(raw)); }
    catch (e) { corruptRaw = raw; saveStatus = {ok:false, pending:true, error:'原始数据损坏，已保护原值。请在设置中导出原始数据并恢复备份。'}; state = defaultState(); }
    return state;
  }

  function get() { if (!state) load(); return state; }

  function persist(immediate) {
    if (transactionDepth) return {ok:true, pending:true};
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    function doIt() {
      state.meta.updatedAt = new Date().toISOString();
      var result;
      try { result = rawSet(JSON.stringify(state)); }
      catch(e) { result = saveStatus = {ok:false,pending:true,error:e.message}; }
      listeners.forEach(function(fn) { try { fn(state); } catch(e) { console.warn(e); } });
      return result;
    }
    if (immediate) return doIt();
    saveStatus.pending = true;
    saveTimer = setTimeout(doIt, 180);
    return {ok:true,pending:true};
  }
  function save(immediate) { if (!state) load(); return persist(immediate); }
  // Nested mutations commit as one state document. On failure retain an exportable candidate.
  function transaction(fn) {
    var before = JSON.parse(JSON.stringify(get()));
    transactionDepth++;
    var result;
    try { result = fn(); }
    catch(e) { state = before; transactionDepth--; throw e; }
    transactionDepth--;
    if (result && result.ok === false) return result;
    var saved = persist(true);
    if (!saved.ok) { pendingRecovery = JSON.parse(JSON.stringify(state)); state = before; return {ok:false,reason:saved.error}; }
    pendingRecovery = null;
    return result;
  }

  function subscribe(fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; }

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
      b.forEach(function(x) {
        var id = x && (x.id || x.attempt_id || x.settlement_key || x.task_id || x.step_id || x.question_id);
        var idx = out.findIndex(function(y) { return id ? y && (y.id || y.attempt_id || y.settlement_key || y.task_id || y.step_id || y.question_id) === id : JSON.stringify(x) === JSON.stringify(y); });
        if (idx < 0) out.push(x);
        else if (JSON.stringify(out[idx]) !== JSON.stringify(x)) conflicts.push(path + ':' + id);
      });
      return out;
    }
    if (typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      var out = Object.assign({}, a);
      Object.keys(b).forEach(function(k) {
        if (['__proto__','constructor','prototype'].indexOf(k) >= 0) return;
        if ((['.lessons','.taskState','.dayLogs','.kbMastery','.knowledgeState','.settlements','.contentLearning.contexts','.paperLibrary.custom','.paperLibrary.attempts','.studyFlow.days','.remediation.items','.physicsChecks.attempts','.physicsChecks.exposures'].indexOf(path)>=0 || /^\.subjectLearning\.[^.]+\.contexts$/.test(path)) && a[k] != null && JSON.stringify(a[k])!==JSON.stringify(b[k])) {
          conflicts.push(path+'.'+k);out[k]=a[k];
        } else out[k] = mergeEntities(a[k], b[k], path + '.' + k, conflicts);
      });
      return out;
    }
    if (a !== b && b !== '' && path.indexOf('meta.') < 0 && path !== 'schema') conflicts.push(path);
    return a;
  }
  function previewImport(text, mode) {
    var obj;
    try { obj = JSON.parse(text); } catch(e) { throw new Error('不是合法的 JSON 文件'); }
    var incoming = obj && obj.payload ? obj.payload : obj;
    if(obj._checksum && checksum(JSON.stringify(incoming))!==obj._checksum)throw new Error('备份校验和不一致，文件可能不完整；尚未写入');
    if(obj._schema && obj._schema>SCHEMA)throw new Error('备份来自更新版本，请先升级系统');
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming) || (!incoming.settings && !incoming.wrongQuestions && !incoming.lessons)) throw new Error('文件结构不正确');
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
    if (!result.ok) { pendingRecovery = state; state = before; corruptRaw = oldCorrupt; throw new Error(result.error); }
    return true;
  }

  function resetAll() { state = defaultState(); persist(true); }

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
      if(global.StorageDB){var r=await StorageDB.initialize(KEY);if(r.error)saveStatus={ok:false,pending:true,error:r.error};}
      return load();
    },
    flush: async function() {save(true);if(global.StorageDB && StorageDB.active()) {try{await StorageDB.flush();}catch(e){return {ok:false,error:e.message};}}return saveStatus;},
    load: load, get: get, save: save, subscribe: subscribe,
    defaultState: defaultState, exportJSON: exportJSON, importJSON: importJSON,
    transaction: transaction, previewImport: previewImport,
    saveStatus: function() { return saveStatus; },
    recoveryJSON: function() { return corruptRaw !== null ? corruptRaw : JSON.stringify({payload:pendingRecovery || get()}, null, 2); },
    resetAll: resetAll, uid: uid, storageAvailable: storageAvailable
  };
})(window);
