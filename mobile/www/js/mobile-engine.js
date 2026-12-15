/* ==========================================================================
   mobile-engine.js — 手机端只读状态伴侣核心计算引擎（原生 ES5 IIFE）
   职责：
     1. 兼容解析电脑端局域网快照（mobile-snapshot）与完整备份 JSON（Store.exportJSON）
     2. 计算与电脑端 Subjects / StudyFlow 完全一致的课程状态、轮次、到期日与每日完成汇总
     3. 纯计算 + 本地持久化，绝不包含课程讲义正文或修改电脑端数据
   ========================================================================== */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'gkMobileCompanion.state.v1';
  var HOST_KEY = 'gkMobileCompanion.lanHost.v1';

  var SUBJECT_ORDER = ['english', 'math', 'physics', 'chemistry', 'biology'];
  var SUBJECT_NAMES = {
    english: '英语',
    math: '数学',
    physics: '物理',
    chemistry: '化学',
    biology: '生物'
  };
  var STATUS_LABELS = {
    new: '未开始',
    started: '学习中',
    weak: '待巩固',
    done: '已完成'
  };

  var currentBundle = null; // { syncedAt, source, exportedAt, state }

  function catalog() {
    return global.MOBILE_CATALOG || { subjects: [], curriculum: {}, lessons: {} };
  }

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function dateOf(iso) {
    if (!iso) return '';
    var s = String(iso).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    var d = new Date(s);
    if (Number.isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function todayKey(offsetDays) {
    var d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function addDays(dateStr, delta) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''))) return '';
    var parts = dateStr.split('-');
    var d = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + (delta || 0)));
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
  }

  function formatDateTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso).slice(0, 16).replace('T', ' ');
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') +
      ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function emptyState() {
    return {
      schema: 4,
      meta: { updatedAt: '' },
      settings: {
        studentName: '',
        examDate: '2027-06-07',
        dailyMinutes: 360,
        dailyVocabulary: false,
        dailyListening: false
      },
      progress: { english: {}, math: {}, physics: {}, chemistry: {}, biology: {} },
      contentLearning: { contexts: {} },
      subjectLearning: {},
      studyFlow: { days: {}, preferences: {} },
      attempts: [],
      question_attempts: [],
      physicsChecks: { attempts: {} },
      remediation: { items: {} },
      paperLibrary: { attempts: {} },
      dayLogs: {},
      streak: { current: 0, best: 0, lastStudyDate: '' }
    };
  }

  function slimResponses(responses) {
    var out = {};
    if (!isPlainObject(responses)) return out;
    Object.keys(responses).forEach(function (qid) {
      var r = responses[qid];
      if (!isPlainObject(r)) return;
      out[qid] = {
        correct: r.correct !== undefined ? r.correct : null,
        graded: !!r.graded,
        review: r.review || '',
        at: r.at || '',
        submittedAt: r.submittedAt || '',
        reviewedAt: r.reviewedAt || '',
        markedAt: r.markedAt || ''
      };
    });
    return out;
  }

  function slimEnglishRound(r) {
    if (!isPlainObject(r)) return null;
    var t = isPlainObject(r.teaching) ? r.teaching : {};
    return {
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
  }

  function slimScienceRound(r) {
    if (!isPlainObject(r)) return null;
    var t = isPlainObject(r.teaching) ? r.teaching : {};
    var cr = isPlainObject(r.conceptReview) ? r.conceptReview : null;
    return {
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
      conceptReview: cr ? {
        value: cr.value || '',
        at: cr.at || '',
        source: cr.source || '',
        studyDates: Array.isArray(cr.studyDates) ? cr.studyDates.slice() : []
      } : null,
      responses: slimResponses(r.responses)
    };
  }

  function normalizeState(raw) {
    var base = emptyState();
    if (!isPlainObject(raw)) return base;
    if (isPlainObject(raw.meta)) base.meta = Object.assign({}, base.meta, raw.meta);
    if (isPlainObject(raw.settings)) base.settings = Object.assign({}, base.settings, raw.settings);
    if (isPlainObject(raw.streak)) base.streak = Object.assign({}, base.streak, raw.streak);
    if (isPlainObject(raw.dayLogs)) base.dayLogs = raw.dayLogs;

    if (isPlainObject(raw.progress)) {
      SUBJECT_ORDER.forEach(function (sid) {
        if (isPlainObject(raw.progress[sid])) {
          Object.keys(raw.progress[sid]).forEach(function (kid) {
            var row = raw.progress[sid][kid];
            if (!isPlainObject(row)) return;
            base.progress[sid][kid] = {
              id: row.id || kid,
              status: row.status || 'in_progress',
              round: row.round || 1,
              completedAt: row.completedAt || '',
              dueDate: row.dueDate || '',
              selfCheck: row.selfCheck || '',
              responses: slimResponses(row.responses)
            };
          });
        }
      });
    }

    if (isPlainObject(raw.contentLearning) && isPlainObject(raw.contentLearning.contexts)) {
      Object.keys(raw.contentLearning.contexts).forEach(function (k) {
        var c = raw.contentLearning.contexts[k];
        if (!isPlainObject(c)) return;
        var row = slimEnglishRound(c);
        row.history = Array.isArray(c.history) ? c.history.map(slimEnglishRound).filter(Boolean) : [];
        base.contentLearning.contexts[k] = row;
      });
    }

    if (isPlainObject(raw.subjectLearning)) {
      ['math', 'physics', 'chemistry', 'biology'].forEach(function (sid) {
        var sub = raw.subjectLearning[sid];
        if (!isPlainObject(sub)) return;
        var ctxs = {};
        if (isPlainObject(sub.contexts)) {
          Object.keys(sub.contexts).forEach(function (kid) {
            var c = sub.contexts[kid];
            if (!isPlainObject(c) || c.referenceOnly === true) return;
            var row = slimScienceRound(c);
            row.history = Array.isArray(c.history) ? c.history.map(slimScienceRound).filter(Boolean) : [];
            ctxs[kid] = row;
          });
        }
        base.subjectLearning[sid] = { lastLesson: sub.lastLesson || '', contexts: ctxs };
      });
    }

    if (isPlainObject(raw.studyFlow)) {
      base.studyFlow.preferences = isPlainObject(raw.studyFlow.preferences) ? raw.studyFlow.preferences : {};
      if (isPlainObject(raw.studyFlow.days)) {
        Object.keys(raw.studyFlow.days).forEach(function (dk) {
          var d = raw.studyFlow.days[dk];
          if (!isPlainObject(d)) return;
          base.studyFlow.days[dk] = {
            date: d.date || dk,
            budget: d.budget,
            minutes: d.minutes,
            mode: d.mode || 'normal',
            subjects: Array.isArray(d.subjects) ? d.subjects.slice() : [],
            updatedAt: d.updatedAt || '',
            items: Array.isArray(d.items) ? d.items.map(function (it) {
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
      }
    }

    if (Array.isArray(raw.attempts)) {
      base.attempts = raw.attempts.map(function (a) {
        return {
          questionId: (a && (a.questionId || a.question_id)) || '',
          knowledgeId: (a && (a.knowledgeId || a.knowledge_id)) || '',
          subject: (a && a.subject) || '',
          correct: a && a.correct !== undefined ? a.correct : null,
          at: (a && a.at) || ''
        };
      });
    }
    if (Array.isArray(raw.question_attempts)) {
      base.question_attempts = raw.question_attempts.map(function (a) {
        return {
          question_id: (a && a.question_id) || '',
          knowledge_id: (a && a.knowledge_id) || '',
          correct: a && a.correct !== undefined ? a.correct : null,
          hint_used: !!(a && a.hint_used),
          purpose: (a && a.purpose) || '',
          at: (a && a.at) || '',
          date: (a && a.date) || ''
        };
      });
    }
    if (isPlainObject(raw.physicsChecks) && isPlainObject(raw.physicsChecks.attempts)) {
      Object.keys(raw.physicsChecks.attempts).forEach(function (aid) {
        var a = raw.physicsChecks.attempts[aid];
        if (!isPlainObject(a)) return;
        base.physicsChecks.attempts[aid] = {
          id: a.id || aid, knowledge_id: a.knowledge_id || '',
          startedAt: a.startedAt || '', submittedAt: a.submittedAt || '',
          correct: a.correct, total: a.total
        };
      });
    }
    if (isPlainObject(raw.remediation) && isPlainObject(raw.remediation.items)) {
      Object.keys(raw.remediation.items).forEach(function (rid) {
        var r = raw.remediation.items[rid];
        if (!isPlainObject(r)) return;
        base.remediation.items[rid] = {
          id: r.id || rid, subject: r.subject || '', knowledge_id: r.knowledge_id || '',
          status: r.status || '', dueDate: r.dueDate || '',
          history: Array.isArray(r.history) ? r.history.map(function (h) {
            return { startedAt: h.startedAt || '', submittedAt: h.submittedAt || '', correct: h.correct, independent: !!h.independent };
          }) : [],
          active: isPlainObject(r.active) ? { startedAt: r.active.startedAt || '', submittedAt: r.active.submittedAt || '' } : null
        };
      });
    }
    if (isPlainObject(raw.paperLibrary) && isPlainObject(raw.paperLibrary.attempts)) {
      Object.keys(raw.paperLibrary.attempts).forEach(function (aid) {
        var a = raw.paperLibrary.attempts[aid];
        if (!isPlainObject(a)) return;
        base.paperLibrary.attempts[aid] = {
          id: a.id || aid, paperId: a.paperId || '', subject: a.subject || '',
          title: a.title || '', startedAt: a.startedAt || '', submittedAt: a.submittedAt || ''
        };
      });
    }
    return base;
  }

  function parsePayload(input, sourceLabel) {
    var obj = input;
    if (typeof input === 'string') {
      try { obj = JSON.parse(input); }
      catch (e) { throw new Error('JSON 解析失败，请确认选择的是有效的备份或状态文件'); }
    }
    if (!isPlainObject(obj)) throw new Error('文件格式不正确（应为 JSON 对象）');
    // Unwrap /api/mobile/sync envelope { ok: true, data: { payload: ... } } if needed
    if (obj.ok === true && isPlainObject(obj.data) && (isPlainObject(obj.data.payload) || isPlainObject(obj.data.settings))) {
      obj = obj.data;
    }
    var exportedAt = obj._exportedAt || '';
    var payload = isPlainObject(obj.payload) ? obj.payload : obj;
    if (!isPlainObject(payload) || (!isPlainObject(payload.settings) && !isPlainObject(payload.progress) && !isPlainObject(payload.contentLearning) && !isPlainObject(payload.subjectLearning) && !isPlainObject(payload.studyFlow))) {
      throw new Error('未识别到高考学习系统的学习状态数据结构');
    }
    return {
      syncedAt: new Date().toISOString(),
      source: sourceLabel || (obj._kind === 'mobile-snapshot' ? 'lan' : 'file'),
      exportedAt: exportedAt || (payload.meta && payload.meta.updatedAt) || '',
      state: normalizeState(payload)
    };
  }

  var lastPersisted = true;

  function saveBundle(bundle) {
    var text = JSON.stringify(bundle);
    var persisted = false;
    if (global.AndroidBridge && typeof global.AndroidBridge.saveState === 'function') {
      try {
        global.AndroidBridge.saveState(text);
        persisted = true;
      } catch (e) {}
    }
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, text);
        persisted = true;
      }
    } catch (e) {}
    lastPersisted = persisted;
    return persisted;
  }

  function loadBundle() {
    if (currentBundle) return currentBundle;
    var raw = '';
    if (global.AndroidBridge && typeof global.AndroidBridge.loadState === 'function') {
      try { raw = global.AndroidBridge.loadState() || ''; } catch (e) {}
    }
    if (!raw) {
      try { raw = (global.localStorage && global.localStorage.getItem(STORAGE_KEY)) || ''; } catch (e) {}
    }
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (isPlainObject(parsed) && isPlainObject(parsed.state)) {
          currentBundle = {
            syncedAt: parsed.syncedAt || '',
            source: parsed.source || 'cache',
            exportedAt: parsed.exportedAt || '',
            state: normalizeState(parsed.state)
          };
          return currentBundle;
        }
      } catch (e) {}
    }
    currentBundle = {
      syncedAt: '',
      source: 'empty',
      exportedAt: '',
      state: emptyState()
    };
    return currentBundle;
  }

  function importData(input, sourceLabel) {
    var bundle = parsePayload(input, sourceLabel);
    currentBundle = bundle;
    saveBundle(bundle);
    return bundle;
  }

  function clearData() {
    currentBundle = { syncedAt: '', source: 'empty', exportedAt: '', state: emptyState() };
    saveBundle(currentBundle);
    return currentBundle;
  }

  function state() {
    return loadBundle().state;
  }

  function meta() {
    var b = loadBundle();
    return {
      hasSynced: b.source !== 'empty' && !!b.syncedAt,
      syncedAt: b.syncedAt,
      source: b.source,
      exportedAt: b.exportedAt,
      updatedAt: (b.state.meta && b.state.meta.updatedAt) || ''
    };
  }

  function getSavedLanHost() {
    try { return (global.localStorage && global.localStorage.getItem(HOST_KEY)) || ''; }
    catch (e) { return ''; }
  }

  function setSavedLanHost(host) {
    try { if (global.localStorage) global.localStorage.setItem(HOST_KEY, String(host || '').trim()); }
    catch (e) {}
  }

  function dailyKnowledgeEnabled(kid) {
    var s = state().settings || {};
    return (!/^VOC-/.test(kid) || s.dailyVocabulary === true) && (!/^LISTEN-/.test(kid) || s.dailyListening === true);
  }

  function subjectLessonIds(sid) {
    var cur = catalog().curriculum && catalog().curriculum[sid];
    var order = (cur && Array.isArray(cur.order)) ? cur.order : [];
    if (sid !== 'english') return order.slice();
    return order.filter(dailyKnowledgeEnabled);
  }

  function lesson(kid) {
    return (catalog().lessons && catalog().lessons[kid]) || null;
  }

  function getContext(sid, kid) {
    var s = state();
    if (sid === 'english') {
      var en = (s.contentLearning && s.contentLearning.contexts && s.contentLearning.contexts['K:' + kid]) || null;
      if (en) return en;
      var pEn = s.progress && s.progress.english && s.progress.english[kid];
      if (!pEn) return null;
      return {
        round: pEn.round || 1,
        completedAt: pEn.completedAt || '',
        dueDate: pEn.dueDate || '',
        readDone: pEn.status === 'completed',
        teaching: { selfCheck: pEn.selfCheck || '', selfCheckedAt: pEn.completedAt || '' },
        responses: pEn.responses || {},
        history: []
      };
    }
    var sub = s.subjectLearning && s.subjectLearning[sid];
    var sci = sub && sub.contexts && sub.contexts[kid];
    if (sci && sci.referenceOnly !== true) return sci;
    var pSci = s.progress && s.progress[sid] && s.progress[sid][kid];
    if (!pSci) return null;
    return {
      id: kid,
      round: pSci.round || 1,
      completedAt: pSci.completedAt || '',
      dueDate: pSci.dueDate || '',
      readDone: pSci.status === 'completed',
      conceptReview: pSci.selfCheck ? { value: pSci.selfCheck, at: pSci.completedAt || '' } : null,
      responses: pSci.responses || {},
      history: []
    };
  }

  function englishCompletedAt(c, round) {
    if (!c) return '';
    var rows = [c].concat(Array.isArray(c.history) ? c.history : []);
    if (round != null) rows = rows.filter(function (r) { return (r.round || 1) === round; });
    var times = [];
    rows.forEach(function (r) {
      if (r.completedAt) times.push(r.completedAt);
      if (r.teaching && r.teaching.selfCheckedAt) times.push(r.teaching.selfCheckedAt);
    });
    times = times.filter(function (at) { return typeof at === 'string' && Number.isFinite(Date.parse(at)); })
      .sort(function (a, b) { return Date.parse(a) - Date.parse(b); });
    return times[0] || '';
  }

  function courseStatus(sid, kid) {
    var c = getContext(sid, kid);
    if (sid !== 'english') {
      if (!c || c.referenceOnly === true) return 'new';
      var hasAgain = (c.conceptReview && c.conceptReview.value === 'again') ||
        Object.keys(c.responses || {}).some(function (qid) {
          var r = c.responses[qid];
          return r && (r.review === 'again' || r.review === 'teacher');
        });
      if (hasAgain) return 'weak';
      return c.completedAt ? 'done' : 'started';
    }
    if (c && c.teaching && c.teaching.selfCheckedAt) {
      return c.teaching.selfCheck === 'uncertain' ? 'weak' : 'done';
    }
    if (c && c.completedAt) return 'done';
    if (c && (c.readDone || (c.teaching && c.teaching.updatedAt) || Object.keys(c.responses || {}).length)) {
      return 'started';
    }
    return 'new';
  }

  function courseDetail(sid, kid) {
    var l = lesson(kid);
    if (!l) return null;
    var c = getContext(sid, kid);
    var status = courseStatus(sid, kid);
    var reqIds = Array.isArray(l.requiredQuestionIds) ? l.requiredQuestionIds : [];
    var responses = (c && c.responses) || {};
    var reqDone = reqIds.filter(function (qid) { return !!responses[qid]; }).length;
    var objTotal = 0, objCorrect = 0;
    Object.keys(responses).forEach(function (qid) {
      var r = responses[qid];
      if (r && typeof r.correct === 'boolean') {
        objTotal += 1;
        if (r.correct) objCorrect += 1;
      }
    });

    var completedAt = '';
    if (c) {
      if (sid === 'english') {
        completedAt = c.completedAt || (c.teaching && c.teaching.selfCheckedAt) || englishCompletedAt(c);
      } else {
        completedAt = c.completedAt || '';
        if (!completedAt && Array.isArray(c.history)) {
          for (var i = c.history.length - 1; i >= 0; i--) {
            if (c.history[i] && c.history[i].completedAt) { completedAt = c.history[i].completedAt; break; }
          }
        }
      }
    }

    var historyRounds = [];
    if (c) {
      var allRounds = (Array.isArray(c.history) ? c.history : []).concat([c]);
      allRounds.forEach(function (r) {
        if (!r) return;
        var doneAt = sid === 'english' ? (r.completedAt || (r.teaching && r.teaching.selfCheckedAt) || '') : (r.completedAt || '');
        var rKeys = Object.keys(r.responses || {});
        if (doneAt || rKeys.length) {
          historyRounds.push({
            round: r.round || 1,
            completedAt: doneAt,
            answeredCount: rKeys.length
          });
        }
      });
    }

    var today = todayKey();
    var dueDate = (c && c.dueDate) || '';
    var selfCheck = '';
    if (c) {
      selfCheck = sid === 'english' ? ((c.teaching && c.teaching.selfCheck) || '') : ((c.conceptReview && c.conceptReview.value) || '');
    }

    return {
      lesson: l,
      subjectName: SUBJECT_NAMES[sid] || sid,
      status: status,
      statusLabel: STATUS_LABELS[status] || status,
      round: (c && c.round) || 1,
      completedAt: completedAt,
      everCompleted: !!(completedAt || (c && Array.isArray(c.history) && c.history.some(function (r) {
        return r && (r.completedAt || (r.teaching && r.teaching.selfCheckedAt));
      }))),
      dueDate: dueDate,
      isDue: !!(completedAt && dueDate && dueDate <= today),
      selfCheck: selfCheck,
      requiredTotal: reqIds.length,
      requiredDone: reqDone,
      objectiveTotal: objTotal,
      objectiveCorrect: objCorrect,
      historyRounds: historyRounds
    };
  }

  function subjectStats(sid) {
    var ids = subjectLessonIds(sid);
    var counts = { total: ids.length, new: 0, started: 0, weak: 0, done: 0, deepTotal: 0, deepDone: 0, due: 0 };
    var today = todayKey();
    ids.forEach(function (kid) {
      var st = courseStatus(sid, kid);
      counts[st] = (counts[st] || 0) + 1;
      var l = lesson(kid);
      if (l && l.isUnifiedV3) {
        counts.deepTotal += 1;
        if (st === 'done') counts.deepDone += 1;
      }
      var c = getContext(sid, kid);
      var doneAt = c && (c.completedAt || (c.teaching && c.teaching.selfCheckedAt));
      if (doneAt && c.dueDate && c.dueDate <= today) counts.due += 1;
    });
    counts.pct = counts.total ? Math.round(counts.done / counts.total * 100) : 0;
    return counts;
  }

  function overallStats() {
    var total = 0, done = 0, started = 0, weak = 0, due = 0;
    var bySubject = {};
    SUBJECT_ORDER.forEach(function (sid) {
      var st = subjectStats(sid);
      bySubject[sid] = st;
      total += st.total;
      done += st.done;
      started += st.started;
      weak += st.weak;
      due += st.due;
    });
    var rawExamDate = (state().settings && state().settings.examDate) || '2027-06-07';
    var examDate = rawExamDate === '2027-06-08' ? '2027-06-07' : rawExamDate;
    var daysLeft = Math.max(0, Math.round((Date.parse(examDate + 'T00:00:00Z') - Date.parse(todayKey() + 'T00:00:00Z')) / 86400000));
    return {
      total: total,
      done: done,
      started: started,
      weak: weak,
      due: due,
      pct: total ? Math.round(done / total * 100) : 0,
      daysLeft: Number.isFinite(daysLeft) ? daysLeft : 0,
      examDate: examDate,
      bySubject: bySubject
    };
  }

  function planItemCompletionAt(item) {
    if (!item) return '';
    var s = state();
    if (item.kind === 'english-course') {
      var ec = s.contentLearning && s.contentLearning.contexts && s.contentLearning.contexts['K:' + item.kid];
      return englishCompletedAt(ec, item.round);
    }
    if (item.kind === 'physics' || item.kind === 'subject') {
      var sid = item.subject || item.kind;
      var c = s.subjectLearning && s.subjectLearning[sid] && s.subjectLearning[sid].contexts && s.subjectLearning[sid].contexts[item.kid];
      if (!c) return '';
      var rows = [c].concat(Array.isArray(c.history) ? c.history : []);
      var found = rows.find(function (r) { return r && r.round === item.round && r.completedAt; });
      return found ? found.completedAt : '';
    }
    if (item.kind === 'check') {
      var checks = Object.values((s.physicsChecks && s.physicsChecks.attempts) || {})
        .filter(function (a) { return a && a.knowledge_id === item.kid && a.submittedAt; })
        .sort(function (a, b) { return String(a.startedAt || '').localeCompare(String(b.startedAt || '')); });
      return checks[item.baseline] ? checks[item.baseline].submittedAt : '';
    }
    if (item.kind === 'remediation') {
      var rem = s.remediation && s.remediation.items && s.remediation.items[item.ref];
      return rem && Array.isArray(rem.history) && rem.history[item.baseline] ? (rem.history[item.baseline].submittedAt || '') : '';
    }
    return '';
  }

  function planItemVisible(item) {
    if (!item) return false;
    if (item.kind === 'check') return item.selected === true;
    if (item.kind === 'english-course') return !!lesson(item.kid) && dailyKnowledgeEnabled(item.kid);
    return item.kind !== 'english';
  }

  function daySummary(dateStr) {
    var targetDate = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || '')) ? dateStr : todayKey();
    var s = state();
    var dayPlan = s.studyFlow && s.studyFlow.days && s.studyFlow.days[targetDate];
    var rawItems = dayPlan && Array.isArray(dayPlan.items) ? dayPlan.items.filter(planItemVisible) : [];

    var planMap = {};
    var planItems = rawItems.map(function (item) {
      var compAt = planItemCompletionAt(item);
      var compDate = dateOf(compAt);
      var doneByDate = !!compDate && compDate <= targetDate;
      var doneOnDate = compDate === targetDate;
      if (item.kid) planMap[item.subject + ':' + item.kid] = true;
      return {
        id: item.id,
        kind: item.kind,
        subject: item.subject || '',
        subjectName: SUBJECT_NAMES[item.subject] || item.subject || '',
        kid: item.kid || '',
        round: item.round || 1,
        isReview: (item.kind === 'physics' || item.kind === 'subject' || item.kind === 'english-course') && Number.isInteger(item.round) && item.round > 1,
        title: item.title || (lesson(item.kid) && lesson(item.kid).title) || item.kid || '学习任务',
        minutes: Number(item.minutes) || 0,
        reason: item.reason || '',
        completedAt: compAt,
        completedDate: compDate,
        done: doneByDate,
        doneOnDate: doneOnDate,
        completedLater: !!compDate && compDate > targetDate
      };
    });

    var planDoneCount = planItems.filter(function (x) { return x.done; }).length;
    var planMinutesTotal = planItems.reduce(function (n, x) { return n + x.minutes; }, 0);
    var planMinutesDone = planItems.filter(function (x) { return x.done; }).reduce(function (n, x) { return n + x.minutes; }, 0);

    // 汇总 targetDate 当天实际学完或推进过的所有课程（含计划外自学）
    var actualCourses = [];
    var seenCourseOnDay = {};

    function inspectCourseRounds(sid, kid, c) {
      if (!c) return;
      var l = lesson(kid);
      if (!l || (sid === 'english' && !dailyKnowledgeEnabled(kid))) return;
      var rounds = [c].concat(Array.isArray(c.history) ? c.history : []);
      var completedRound = null;
      var completedAtOnDay = '';
      var activityTimes = [];
      var answeredOnDay = 0;
      var correctOnDay = 0;

      rounds.forEach(function (r) {
        if (!r) return;
        var doneAt = sid === 'english'
          ? (r.completedAt || (r.teaching && r.teaching.selfCheckedAt) || '')
          : (r.completedAt || '');
        if (doneAt && dateOf(doneAt) === targetDate) {
          if (!completedAtOnDay || doneAt > completedAtOnDay) {
            completedAtOnDay = doneAt;
            completedRound = r.round || 1;
          }
        }
        if (r.teaching && r.teaching.updatedAt && dateOf(r.teaching.updatedAt) === targetDate) {
          activityTimes.push(r.teaching.updatedAt);
        }
        if (r.conceptReview && r.conceptReview.at && dateOf(r.conceptReview.at) === targetDate) {
          activityTimes.push(r.conceptReview.at);
        }
        Object.keys(r.responses || {}).forEach(function (qid) {
          var resp = r.responses[qid];
          if (!resp) return;
          var rat = resp.at || resp.submittedAt || resp.markedAt || '';
          if (rat && dateOf(rat) === targetDate) {
            answeredOnDay += 1;
            if (resp.correct === true) correctOnDay += 1;
            activityTimes.push(rat);
          }
        });
      });

      var studyDateMatch = (Array.isArray(c.studyDates) && c.studyDates.indexOf(targetDate) >= 0) ||
        (c.teaching && Array.isArray(c.teaching.studyDates) && c.teaching.studyDates.indexOf(targetDate) >= 0);

      if (!completedAtOnDay && !answeredOnDay && !activityTimes.length && !studyDateMatch) return;
      var key = sid + ':' + kid;
      if (seenCourseOnDay[key]) return;
      seenCourseOnDay[key] = true;

      var latestAt = completedAtOnDay || activityTimes.sort().slice(-1)[0] || (targetDate + 'T00:00:00');
      actualCourses.push({
        subject: sid,
        subjectName: SUBJECT_NAMES[sid] || sid,
        kid: kid,
        title: l.title,
        topic: l.topic,
        isUnifiedV3: !!l.isUnifiedV3,
        completed: !!completedAtOnDay,
        round: completedRound || c.round || 1,
        completedAt: completedAtOnDay,
        latestAt: latestAt,
        answeredCount: answeredOnDay,
        correctCount: correctOnDay,
        inPlan: !!planMap[key]
      });
    }

    // 英语课程上下文
    var enContexts = (s.contentLearning && s.contentLearning.contexts) || {};
    Object.keys(enContexts).forEach(function (k) {
      if (k.indexOf('K:') === 0) inspectCourseRounds('english', k.slice(2), enContexts[k]);
    });
    // 理科四科上下文
    ['math', 'physics', 'chemistry', 'biology'].forEach(function (sid) {
      var contexts = (s.subjectLearning && s.subjectLearning[sid] && s.subjectLearning[sid].contexts) || {};
      Object.keys(contexts).forEach(function (kid) {
        if (contexts[kid] && contexts[kid].referenceOnly !== true) {
          inspectCourseRounds(sid, kid, contexts[kid]);
        }
      });
    });

    actualCourses.sort(function (a, b) {
      if (a.completed !== b.completed) return a.completed ? -1 : 1;
      return String(b.latestAt || '').localeCompare(String(a.latestAt || ''));
    });

    // 当日额外记录：独立检测 / 错题补习 / 试卷练习
    var extraEvents = [];
    Object.values((s.physicsChecks && s.physicsChecks.attempts) || {}).forEach(function (a) {
      if (a && a.submittedAt && dateOf(a.submittedAt) === targetDate) {
        var l = lesson(a.knowledge_id);
        extraEvents.push({
          kind: 'check',
          subject: 'physics',
          subjectName: '物理',
          title: '独立检测 · ' + ((l && l.title) || a.knowledge_id),
          detail: (a.correct != null && a.total) ? ('答对 ' + a.correct + ' / ' + a.total + ' 题') : '已提交',
          at: a.submittedAt
        });
      }
    });
    Object.values((s.remediation && s.remediation.items) || {}).forEach(function (r) {
      if (!r || !Array.isArray(r.history)) return;
      r.history.forEach(function (h) {
        if (h && h.submittedAt && dateOf(h.submittedAt) === targetDate) {
          var l = lesson(r.knowledge_id);
          extraEvents.push({
            kind: 'remediation',
            subject: r.subject || '',
            subjectName: SUBJECT_NAMES[r.subject] || r.subject || '',
            title: '错题补习 · ' + ((l && l.title) || r.knowledge_id || '错题重测'),
            detail: h.correct === true ? '变式答对' : (h.correct === false ? '待继续巩固' : '已完成复盘'),
            at: h.submittedAt
          });
        }
      });
    });
    Object.values((s.paperLibrary && s.paperLibrary.attempts) || {}).forEach(function (a) {
      if (a && a.submittedAt && dateOf(a.submittedAt) === targetDate) {
        extraEvents.push({
          kind: 'paper',
          subject: a.subject || '',
          subjectName: SUBJECT_NAMES[a.subject] || a.subject || '',
          title: '试卷练习 · ' + (a.title || a.paperId || '试卷'),
          detail: '已提交',
          at: a.submittedAt
        });
      }
    });

    return {
      date: targetDate,
      isToday: targetDate === todayKey(),
      hasPlan: !!dayPlan,
      planBudgetMinutes: dayPlan ? (dayPlan.budget || dayPlan.minutes || 0) : 0,
      planItems: planItems,
      planDone: planDoneCount,
      planTotal: planItems.length,
      planRate: planItems.length ? Math.round(planDoneCount / planItems.length * 100) : null,
      planMinutesTotal: planMinutesTotal,
      planMinutesDone: planMinutesDone,
      actualCourses: actualCourses,
      actualCompletedCount: actualCourses.filter(function (c) { return c.completed; }).length,
      actualProgressedCount: actualCourses.length,
      extraEvents: extraEvents
    };
  }

  function activeDates() {
    var dates = {};
    var s = state();
    function add(d) {
      var k = dateOf(d);
      if (/^\d{4}-\d{2}-\d{2}$/.test(k)) dates[k] = true;
    }
    Object.keys((s.studyFlow && s.studyFlow.days) || {}).forEach(add);
    Object.values((s.contentLearning && s.contentLearning.contexts) || {}).forEach(function (c) {
      if (!c) return;
      [c].concat(c.history || []).forEach(function (r) {
        if (!r) return;
        add(r.completedAt);
        if (r.teaching) {
          add(r.teaching.selfCheckedAt);
          add(r.teaching.updatedAt);
          (r.teaching.studyDates || []).forEach(add);
        }
        Object.values(r.responses || {}).forEach(function (resp) { if (resp) add(resp.at || resp.submittedAt); });
      });
    });
    ['math', 'physics', 'chemistry', 'biology'].forEach(function (sid) {
      Object.values((s.subjectLearning && s.subjectLearning[sid] && s.subjectLearning[sid].contexts) || {}).forEach(function (c) {
        if (!c || c.referenceOnly === true) return;
        [c].concat(c.history || []).forEach(function (r) {
          if (!r) return;
          add(r.completedAt);
          (r.studyDates || []).forEach(add);
          if (r.conceptReview) add(r.conceptReview.at);
          Object.values(r.responses || {}).forEach(function (resp) { if (resp) add(resp.at || resp.submittedAt || resp.markedAt); });
        });
      });
    });
    Object.values((s.physicsChecks && s.physicsChecks.attempts) || {}).forEach(function (a) { if (a) add(a.submittedAt); });
    Object.values((s.paperLibrary && s.paperLibrary.attempts) || {}).forEach(function (a) { if (a) add(a.submittedAt); });
    Object.values((s.remediation && s.remediation.items) || {}).forEach(function (r) {
      if (r && Array.isArray(r.history)) r.history.forEach(function (h) { if (h) add(h.submittedAt); });
    });
    return Object.keys(dates).sort();
  }

  function chaptersForSubject(sid) {
    var cur = catalog().curriculum && catalog().curriculum[sid];
    return (cur && Array.isArray(cur.chapters)) ? cur.chapters : [];
  }

  global.MobileEngine = {
    SUBJECT_ORDER: SUBJECT_ORDER,
    SUBJECT_NAMES: SUBJECT_NAMES,
    STATUS_LABELS: STATUS_LABELS,
    todayKey: todayKey,
    addDays: addDays,
    dateOf: dateOf,
    formatDateTime: formatDateTime,
    parsePayload: parsePayload,
    importData: importData,
    clearData: clearData,
    lastSavePersisted: function () { return lastPersisted; },
    loadBundle: loadBundle,
    state: state,
    meta: meta,
    getSavedLanHost: getSavedLanHost,
    setSavedLanHost: setSavedLanHost,
    dailyKnowledgeEnabled: dailyKnowledgeEnabled,
    subjectLessonIds: subjectLessonIds,
    chaptersForSubject: chaptersForSubject,
    lesson: lesson,
    courseStatus: courseStatus,
    courseDetail: courseDetail,
    subjectStats: subjectStats,
    overallStats: overallStats,
    daySummary: daySummary,
    activeDates: activeDates
  };
})(typeof window !== 'undefined' ? window : globalThis);
