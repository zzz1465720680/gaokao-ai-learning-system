/* Objective evidence is separate from a student's one-tap self-report. */
(function (global) {
  'use strict';
  var clone = function (x) { return JSON.parse(JSON.stringify(x)); };
  function dateOf(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  var SUB_SUP_MAP = {
    '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
    '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
    '⁺': '+', '⁻': '-', '−': '-'
  };
  function normalized(value) {
    var s = String(value || '').normalize('NFKC');
    s = s.replace(/_{2,}|＿{2,}/g, '___blank___');
    s = s.replace(/[₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻−]/g, function (ch) { return SUB_SUP_MAP[ch] || ch; });
    s = s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
    s = s.replace(/[（(]\s*[）)]\s*$/g, '');
    s = s.replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '$1/$2');
    s = s.replace(/\\(?:mathrm|text|textbf|textit|rm|bf)\b/g, '');
    s = s.replace(/\\(?:xlongequal|xrightarrow)\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/g, '=$1=');
    s = s.replace(/\\(?:rightleftharpoons|leftharpoons)/g, '⇌');
    s = s.replace(/\\uparrow/g, '↑').replace(/\\downarrow/g, '↓');
    s = s.replace(/\\cdot/g, '·').replace(/\\times/g, '×').replace(/\\sim/g, '~').replace(/\\mid/g, '|');
    s = s.replace(/\\cap/g, '∩').replace(/\\cup/g, '∪').replace(/\\in\b/g, '∈').replace(/\\sqrt/g, '√');
    s = s.replace(/\\(?:le|leqslant)\b/g, '≤').replace(/\\(?:ge|geqslant)\b/g, '≥');
    s = s.replace(/\\(?:to|rightarrow)\b/g, '→');
    s = s.replace(/\\alpha\b/g, 'α').replace(/\\beta\b/g, 'β').replace(/\\gamma\b/g, 'γ').replace(/\\Delta\b/g, 'Δ');
    s = s.replace(/\\[,;!{}]|\\q?quad\b/g, '');
    s = s.replace(/[\$\{\}\^_]/g, '');
    s = s.replace(/[。．]/g, '.');
    return s.replace(/\s/g, '').toLowerCase();
  }
  function contextText(q) {
    var material=global.COURSE_CONTENT && COURSE_CONTENT.materials[q.material_id];
    return q.context || (material && (material.body || material.transcript)) || (q.material_id?'material:'+q.material_id:'');
  }
  function signature(q) {
    var prompt=normalized(q.prompt || q.stem);if(!prompt)return '';
    var options=q.options || [],type=q.type || (q.question_type==='MCQ'?'mcq':q.question_type==='FILL'?'fill':q.question_type?'open':'');
    if(!Array.isArray(options))options=Object.keys(options).sort().map(function(k){return options[k];});
    return JSON.stringify([prompt,normalized(contextText(q)),type,options.map(function(x){return normalized(String(x).replace(/^[A-H]\s*[·.、:：]\s*/,''));}).sort()]);
  }
  function normSource(src) {
    return String(src || '').normalize('NFKC').replace(/Ⅰ/g, 'I').replace(/Ⅱ/g, 'II').replace(/Ⅲ/g, 'III').replace(/\s+/g, '').trim();
  }
  function sameSourcedVariant(a, b) {
    if (!a || !b || a.origin !== 'sourced' || b.origin !== 'sourced') return false;
    if (a.subject && b.subject && a.subject !== b.subject) return false;
    var ta = a.type || '', tb = b.type || '';
    if (ta && tb && ta !== tb) return false;
    var sa = normSource(a.source), sb = normSource(b.source);
    if (!sa || sa !== sb || !/第\d+题/.test(sa)) return false;
    var pa = normalized(a.prompt || a.stem).replace(/[^\u4e00-\u9fffa-z0-9]/g, '');
    var pb = normalized(b.prompt || b.stem).replace(/[^\u4e00-\u9fffa-z0-9]/g, '');
    if (pa.length < 8 || pb.length < 8) return false;
    var prefixLen = Math.min(10, pa.length, pb.length);
    return pa.slice(0, prefixLen) === pb.slice(0, prefixLen);
  }
  function same(a, b) {
    if (!a || !b) return false;
    if ([a.id, a.question_id].some(function (id) { return id && (id === b.id || id === b.question_id); })) return true;
    var refA = a.qbank_ref || '', refB = b.qbank_ref || '';
    if (refA && (refA === b.id || refA === b.question_id || refA === refB)) return true;
    if (refB && (refB === a.id || refB === a.question_id)) return true;
    var sigA = signature(a);
    if (sigA && sigA === signature(b)) return true;
    return sameSourcedVariant(a, b);
  }
  function exposureSnapshot(q,content) {
    var saved=clone(q),material=global.COURSE_CONTENT && COURSE_CONTENT.materials[q.material_id];
    // Daily lessons retain their own material version. The actual displayed
    // passage takes precedence over a subsequently edited course library.
    var shown=(content || []).find(function(item){return q.material_id && item.material_id===q.material_id && (item.type==='passage' || item.type==='audio');});
    if(shown)saved.context=shown.body || shown.transcript || '';
    else if(!saved.context && material)saved.context=material.body || material.transcript || '';
    return saved;
  }
  function dailySnapshot(q,task,step) {
    var steps=(task && task.steps) || [],index=steps.indexOf(step),material=global.COURSE_CONTENT && COURSE_CONTENT.materials[q.material_id];
    for(var i=index;i>=0;i--){
      var candidates=(steps[i].content || []).filter(function(item){return item.type==='passage' || item.type==='audio';});
      var matching=candidates.find(function(item){return q.material_id && item.material_id===q.material_id;});
      if(matching)return exposureSnapshot(q,[matching]);
      // Some original reading tasks have two successive, untagged passages
      // with one task-level material ID. Bind each question group to its nearest
      // preceding single passage, never the task's first or a later passage.
      if(q.material_id && !q.context && !material && candidates.length){
        if(candidates.length===1 && !candidates[0].material_id)return exposureSnapshot(q,[Object.assign({},candidates[0],{material_id:q.material_id})]);
        break;
      }
    }
    return exposureSnapshot(q,step && step.content);
  }
  function scienceQuestion(id) {
    var learners=global.SubjectLearning?SubjectLearning.all():[];
    for(var i=0;i<learners.length;i++){var question=learners[i].data.questions[id];if(question)return question;}
    return null;
  }
  function qbank5Question(id) {
    var b = global.QUESTION_BANK5;
    if (!b) return null;
    if (b.by_id && b.by_id[id]) return b.by_id[id];
    return Array.isArray(b.questions) ? (b.questions.find(function (q) { return q && q.id === id; }) || null) : null;
  }
  function physicsCheckQuestion(id) {
    var pc = global.PHYSICS_CHECKS;
    if (!pc || !Array.isArray(pc.questions)) return null;
    return pc.questions.find(function (q) { return q && q.id === id; }) || null;
  }
  // Saved snapshots keep exposure meaningful after a question bank changes or a
  // daily lesson is archived. Older records can still resolve their bank IDs.
  function exposureQuestion(record, id) {
    return (record.exposureQuestions || {})[id] ||
      (record.responses && record.responses[id] && record.responses[id].snapshot) ||
      (record.questions || []).find(function(q){return q && (q.id===id || q.question_id===id);}) ||
      (record.reviewQuestions || []).find(function(q){return q && (q.id===id || q.question_id===id);}) ||
      global.COURSE_CONTENT && COURSE_CONTENT.questions[id] ||
      (global.Subjects && Subjects.newQuestionById && Subjects.newQuestionById(id)) ||
      qbank5Question(id) ||
      physicsCheckQuestion(id) ||
      global.QuestionEngine && QuestionEngine.byId(id) ||
      scienceQuestion(id) ||
      {id:id};
  }
  function exposureRecords() {
    var s=Store.get(),records=[];
    function append(record){
      if (!record) return;
      records.push(record);
      (record.referenceViews || []).forEach(function(view){
        if (!view) return;
        var exposures={};Object.keys(view.snapshots || {}).forEach(function(id){exposures[id]=view.at;});
        records.push({exposures:exposures,exposureQuestions:view.snapshots || {}});
        // Accepted mother examples have no bank question. Their material-only
        // receipts retain the exact original fingerprint across later imports.
        var material = view.materialSnapshot || {}, example = material.example || {}, contracts = ['physics-energy-orbits-power-five-v1','physics-momentum-collisions-five-v1','physics-spring-electrostatics-five-v1','physics-potential-conductors-five-v1','physics-capacitors-deflection-four-v1','physics-content-plugin-v1'];
        var declared = contracts.indexOf(material.reference_examples_contract) >= 0 ? material : contracts.indexOf(example.reference_examples_contract) >= 0 ? example : null;
        var examples = declared && Array.isArray(declared.reference_examples) ? declared.reference_examples : [];
        examples.forEach(function(reference) {
          if (!reference || typeof reference !== 'object' || !reference.snapshot || typeof reference.snapshot !== 'object' || typeof reference.question_id !== 'string') return;
          var contacts = {}, snapshots = {}; contacts[reference.question_id] = view.at; snapshots[reference.question_id] = reference.snapshot;
          records.push({exposures:contacts,exposureQuestions:snapshots});
        });
      });
    }
    Object.values((s.contentLearning || {}).contexts || {}).forEach(function(c){if (c) [c].concat(c.history || []).forEach(append);});
    Object.values(s.subjectLearning || {}).forEach(function(subject){if (subject) Object.values(subject.contexts || {}).forEach(function(c){if (c) [c].concat(c.history || []).forEach(append);});});
    function daily(lesson) {
      if (!lesson) return;
      (lesson.tasks || []).forEach(function(t){if (t) records=records.concat(t.steps || []);});
      (lesson.history || []).forEach(function(h){if(h && h.snapshot)daily(h.snapshot);});
    }
    Object.values(s.lessons || {}).forEach(daily);
    return records;
  }
  var _seenCache = { state: null, stamp: '', index: null };
  function idKey(v) { return (typeof v) + ':' + v; }
  function hashKey(h, k) {
    var str = String(k || '');
    var n = str.length;
    if (!n) return h;
    return (((h * 31) ^ n ^ (str.charCodeAt(0) << 3) ^ (str.charCodeAt(n - 1) << 7) ^ str.charCodeAt(n >> 1)) | 0);
  }
  function seenStamp(s) {
    var rev = (global.Store && typeof global.Store.revision === 'function') ? global.Store.revision() : 0;
    var qa = Array.isArray(s.question_attempts) ? s.question_attempts : [];
    var qaLast = qa.length ? qa[qa.length - 1] : null;
    var pcExp = (s.physicsChecks && s.physicsChecks.exposures) || {};
    var pcKeys = Object.keys(pcExp);
    var papAtt = (s.paperLibrary && s.paperLibrary.attempts) || {};
    var papKeys = Object.keys(papAtt);
    var topicKeys = Object.keys((s.topicTests && s.topicTests.attempts) || {});
    var remItems = (s.remediation && s.remediation.items) || {};
    var remKeys = Object.keys(remItems);
    var h = 17, expCnt = 0, refCnt = 0, respCnt = 0, draftCnt = 0, papQ = 0, remExp = 0, lessonSteps = 0;
    for (var i = 0; i < pcKeys.length; i++) if (pcExp[pcKeys[i]]) h = hashKey(h, pcKeys[i]);
    for (var p = 0; p < papKeys.length; p++) {
      var pa = papAtt[papKeys[p]];
      if (pa && pa.snapshot && Array.isArray(pa.snapshot.questions)) papQ += pa.snapshot.questions.length;
    }
    for (var ri = 0; ri < remKeys.length; ri++) {
      var rm = remItems[remKeys[ri]];
      if (rm && Array.isArray(rm.exposures)) remExp += rm.exposures.length;
    }
    function countRec(v) {
      if (!v) return;
      if (v.exposures) {
        var ek = Object.keys(v.exposures);
        expCnt += ek.length;
        for (var j = 0; j < ek.length; j++) h = hashKey(h, ek[j]);
      }
      if (v.exposureQuestions) expCnt += Object.keys(v.exposureQuestions).length;
      if (Array.isArray(v.referenceViews)) refCnt += v.referenceViews.length;
    }
    function countCtx(c, withResp) {
      if (!c) return;
      var list = [c].concat(c.history || []);
      for (var ci = 0; ci < list.length; ci++) {
        var v = list[ci];
        if (!v) continue;
        countRec(v);
        if (withResp) {
          if (v.responses) {
            var rk = Object.keys(v.responses);
            respCnt += rk.length;
            for (var rj = 0; rj < rk.length; rj++) h = hashKey(h, rk[rj]);
          }
          if (v.drafts) {
            var dk = Object.keys(v.drafts);
            for (var dj = 0; dj < dk.length; dj++) if (v.drafts[dk[dj]]) { draftCnt++; h = hashKey(h, dk[dj]); }
          }
        }
      }
    }
    var enCtx = (s.contentLearning && s.contentLearning.contexts) || {};
    var enKeys = Object.keys(enCtx);
    for (var e = 0; e < enKeys.length; e++) countCtx(enCtx[enKeys[e]], true);
    var subL = s.subjectLearning || {};
    var subKeys = Object.keys(subL);
    for (var si = 0; si < subKeys.length; si++) {
      var sc = subL[subKeys[si]] && subL[subKeys[si]].contexts;
      if (!sc) continue;
      var cKeys = Object.keys(sc);
      for (var ck = 0; ck < cKeys.length; ck++) countCtx(sc[cKeys[ck]], true);
    }
    var lessons = s.lessons || {};
    var lKeys = Object.keys(lessons);
    function countLesson(l) {
      if (!l) return;
      var tasks = l.tasks || [];
      for (var ti = 0; ti < tasks.length; ti++) {
        var steps = (tasks[ti] && tasks[ti].steps) || [];
        lessonSteps += steps.length;
        for (var sti = 0; sti < steps.length; sti++) countRec(steps[sti]);
      }
      var hist = l.history || [];
      for (var hi = 0; hi < hist.length; hi++) if (hist[hi] && hist[hi].snapshot) countLesson(hist[hi].snapshot);
    }
    for (var li = 0; li < lKeys.length; li++) countLesson(lessons[lKeys[li]]);
    return rev + '|' + topicKeys.join(',') + '|' + (s.attempts || []).length + '|' + qa.length + ':' + (qaLast ? String(qaLast.question_id || '') : '') + '|' +
      pcKeys.length + '|' + papKeys.length + ':' + papQ + '|' + remKeys.length + ':' + remExp + '|' +
      expCnt + ':' + refCnt + ':' + respCnt + ':' + draftCnt + ':' + lessonSteps + '|' + h;
  }
  function buildSeenIndex(s) {
    var rawIds = Object.create(null);
    var sameIds = Object.create(null);
    var sigs = Object.create(null);
    var sourcedByKey = Object.create(null);
    function addRawId(val) {
      if (val !== undefined && val !== null && val !== '') rawIds[idKey(val)] = true;
    }
    function addQuestion(x) {
      if (!x || typeof x !== 'object') return;
      if (x.id) sameIds[idKey(x.id)] = true;
      if (x.question_id) sameIds[idKey(x.question_id)] = true;
      if (x.qbank_ref) sameIds[idKey(x.qbank_ref)] = true;
      var sig = signature(x);
      if (sig) sigs[sig] = true;
      if (x.origin === 'sourced') {
        var sa = normSource(x.source);
        if (sa && /第\d+题/.test(sa)) {
          (sourcedByKey[sa] = sourcedByKey[sa] || []).push(x);
        }
      }
    }
    (Array.isArray(s.attempts) ? s.attempts : []).forEach(function (a) {
      if (a) addRawId(a.questionId || a.question_id);
    });
    Object.values((s.topicTests && s.topicTests.attempts) || {}).forEach(function (run) {
      if (run && Array.isArray(run.questions)) run.questions.forEach(addQuestion);
    });
    (Array.isArray(s.question_attempts) ? s.question_attempts : []).forEach(function (a) {
      if (!a) return;
      addRawId(a.question_id);
      if (a.snapshot) addQuestion(a.snapshot);
    });
    exposureRecords().forEach(function (v) {
      if (!v) return;
      Object.keys(v.exposures || {}).forEach(function (k) {
        addRawId(k);
        addQuestion(exposureQuestion(v, k));
      });
    });
    var pcExp = (s.physicsChecks && s.physicsChecks.exposures) || {};
    Object.keys(pcExp).forEach(function (k) {
      if (pcExp[k] && pcExp[k].run !== undefined) addRawId(k);
    });
    Object.values((s.paperLibrary && s.paperLibrary.attempts) || {}).forEach(function (a) {
      if (!a || !a.snapshot) return;
      (a.snapshot.questions || []).forEach(addQuestion);
    });
    Object.values((s.remediation && s.remediation.items) || {}).forEach(function (r) {
      if (!r) return;
      (r.exposures || []).forEach(addQuestion);
    });
    Object.values(s.subjectLearning || {}).concat(s.contentLearning || {}).forEach(function (subject) {
      if (!subject) return;
      Object.values(subject.contexts || {}).forEach(function (c) {
        if (!c) return;
        [c].concat(c.history || []).forEach(function (v) {
          if (!v) return;
          var ids = Object.keys(v.responses || {}).concat(Object.keys(v.drafts || {}).filter(function (k) { return !!v.drafts[k]; }));
          ids.forEach(function (k) {
            addRawId(k);
            addQuestion(exposureQuestion(v, k));
          });
        });
      });
    });
    return { rawIds: rawIds, sameIds: sameIds, sigs: sigs, sourcedByKey: sourcedByKey };
  }
  function matchSeenIndex(idx, q) {
    var id = q.id || q.question_id;
    if (id && idx.rawIds[idKey(id)]) return true;
    if (q.id && idx.sameIds[idKey(q.id)]) return true;
    if (q.question_id && idx.sameIds[idKey(q.question_id)]) return true;
    if (q.qbank_ref && idx.sameIds[idKey(q.qbank_ref)]) return true;
    var sig = signature(q);
    if (sig && idx.sigs[sig]) return true;
    if (q.origin === 'sourced') {
      var sq = normSource(q.source);
      var bucket = sq ? idx.sourcedByKey[sq] : null;
      if (bucket && bucket.some(function (x) { return sameSourcedVariant(x, q); })) return true;
    }
    return false;
  }
  function seen(q, ignoreRun, submittingCtx) {
    if (!q || typeof q !== 'object') return false;
    var s = Store.get(), id = q.id || q.question_id;
    if (ignoreRun == null && !submittingCtx) {
      var stamp = seenStamp(s);
      if (_seenCache.state !== s || _seenCache.stamp !== stamp || !_seenCache.index) {
        _seenCache.state = s;
        _seenCache.stamp = stamp;
        _seenCache.index = buildSeenIndex(s);
      }
      return matchSeenIndex(_seenCache.index, q);
    }
    var qa = Array.isArray(s.question_attempts) ? s.question_attempts : [];
    if ((s.attempts || []).some(function (a) { return a && (a.questionId || a.question_id) === id; })) return true;
    if (Object.values((s.topicTests && s.topicTests.attempts) || {}).some(function (run) {
      return run && run.id !== ignoreRun && (run.questions || []).some(function (x) { return same(x, q); });
    })) return true;
    if (qa.some(function (a) { return a && (a.question_id === id || (a.snapshot && same(a.snapshot, q))); })) return true;
    if (exposureRecords().some(function(v) { return v && Object.keys(v.exposures || {}).some(function(k) {
      return k === id || same(exposureQuestion(v,k),q);
    }); })) return true;
    var pcExp = (s.physicsChecks && s.physicsChecks.exposures) || {};
    if (pcExp[id] && pcExp[id].run !== ignoreRun) return true;
    if (Object.values((s.paperLibrary && s.paperLibrary.attempts) || {}).some(function (a) {
      return a && a.id !== ignoreRun && a.snapshot && (a.snapshot.questions || []).some(function (x) { return same(x, q); });
    })) return true;
    if (Object.values((s.remediation && s.remediation.items) || {}).some(function (r) {
      return r && r.id !== ignoreRun && (r.exposures || []).some(function (x) { return same(x, q); });
    })) return true;
    if (Object.values(s.subjectLearning || {}).concat(s.contentLearning || {}).some(function (subject) {
      return subject && Object.values(subject.contexts || {}).some(function (c) {
        return c && [c].concat(c.history || []).some(function (v) {
          if (!v) return false;
          // 提交时本题正在输入的草稿不算上一次接触。其他轮次和其他入口的记录仍生效。
          var ids=Object.keys(v.responses || {}).concat(Object.keys(v.drafts || {}).filter(function(k){return !!v.drafts[k] && !(v === submittingCtx && k === id);}));
          return ids.some(function(k){return k===id || same(exposureQuestion(v,k),q);});
        });
      });
    })) return true;
    return false;
  }
  function grade(q, value) {
    var v = String(value == null ? '' : value).normalize('NFKC').trim();
    if (!v) return { ok: false, reason: '请先作答。' };
    if (q.type === 'mcq') {
      if (!(q.option_ids || []).includes(v)) return { ok: false, reason: '请选择一个有效选项。' };
      return { ok: true, correct: v === String(q.answer_id || q.answer) };
    }
    if (q.type === 'number') {
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v) || !Number.isFinite(Number(v))) return { ok: false, reason: '请填写数值，单位已在输入框旁标出。' };
      return { ok: true, correct: Math.abs(Number(v) - q.answer) <= 1e-6 };
    }
    if (q.type === 'open') return { ok: true, correct: null };
    return { ok: true, correct: [q.answer].concat(q.accepted || []).some(function (a) { return CourseContent.normalize(a) === CourseContent.normalize(v); }) };
  }
  function english(q) {
    var c = q.question_id ? CurriculumRuntime.fromBank(q) : q;
    var m = COURSE_CONTENT.materials[c.material_id];
    return { id: c.id || c.question_id, knowledge_id: c.knowledge_id || c.primary_knowledge_id, type: c.type, prompt: c.prompt,
      context: m ? m.body : '', options: c.options || [], option_ids: c.option_ids || [], answer: c.answer_id || c.answer,
      accepted: c.accepted || [], explanation: c.explain || '', rubric: c.rubric || [] };
  }
  function pool(sid, kid) {
    var extra = (global.Subjects && Subjects.newQuestionPool) ? Subjects.newQuestionPool(sid, kid).filter(Boolean) : [];
    var retests = extra.filter(function (q) { return q.role === 'retest'; });
    var reqs = extra.filter(function (q) { return q.role !== 'retest'; });
    if (sid === 'physics') return retests.concat(reqs, PHYSICS_CHECKS.questions.filter(function (q) { return q.knowledge_id === kid; }),
      Object.values(PHYSICS_CONTENT.questions).filter(function (q) { return q.knowledge_id === kid; }));
    if (sid !== 'english') return retests.concat(reqs, Subjects.data(sid) ? Object.values(Subjects.data(sid).questions).filter(function (q) { return q.knowledge_id === kid; }) : []);
    return retests.concat(reqs, Object.values(COURSE_CONTENT.questions).filter(function (q) { return q.knowledge_id === kid && !q.material_id; }).map(english),
      (QUESTION_BANK.questions || []).filter(function (q) { return q.primary_knowledge_id === kid && !q.material_id; }).map(english));
  }
  global.LearningEvidence = { seen: seen, same: same, signature: signature, exposureSnapshot: exposureSnapshot, dailySnapshot: dailySnapshot, exposureQuestion: exposureQuestion, exposureRecords: exposureRecords, grade: grade, pool: pool, dateOf: dateOf, clone: clone };

  function state() { return Store.get().physicsChecks; }
  function bank(kid) { return PHYSICS_CHECKS.questions.filter(function (q) { return q.knowledge_id === kid; }); }
  function history(kid) { return Object.values(state().attempts).filter(function (a) { return a.knowledge_id === kid; }).sort(function (a, b) { return a.startedAt.localeCompare(b.startedAt); }); }
  function summary(kid) {
    var list = history(kid), completed = list.filter(function (a) { return a.submittedAt; }), last = completed[completed.length - 1];
    return { available: bank(kid).length, attempts: completed.length, last: last || null,
      active: list.find(function (a) { return !a.submittedAt; }) || null,
      remaining: bank(kid).filter(function (q) { return !seen(q); }).length,
      due: last ? Engine.addDays(dateOf(last.submittedAt), 1) : '' };
  }
  function start(kid) {
    if (!Subjects.card('physics', kid)) return { ok: false, reason: '知识点不存在。' };
    var st = summary(kid);
    if (st.active) return { ok: true, attempt: st.active };
    if (!st.available) return { ok: false, reason: '本知识点尚未配备独立检测题。' };
    if (st.last && st.due > Physics.dayKey()) return { ok: false, reason: '下次换题检测安排在 ' + st.due + '，今天可先继续学习。' };
    var phase = st.last ? 'delayed' : 'initial';
    var qs = bank(kid).filter(function (q) { return q.stage === phase && !seen(q); }).slice(0, 2);
    if (!qs.length) qs = bank(kid).filter(function(q){return !seen(q);}).slice(0,2);
    if (!qs.length) return { ok: false, reason: '本轮没有未接触的检测题，已有题目可在补习中复习。' };
    return Store.transaction(function () {
      var id = Store.uid('PHYSICS-CHECK'), now = new Date().toISOString();
      var a = { id: id, knowledge_id: kid, phase: phase, startedAt: now, submittedAt: '', questions: clone(qs), drafts: {}, responses: {} };
      state().attempts[id] = a;
      qs.forEach(function (q) { state().exposures[q.id] = { run: id, at: now }; });
      return { ok: true, attempt: a };
    });
  }
  function submit(id) {
    var a = state().attempts[id];
    if (!a) return { ok: false, reason: '检测记录不存在。' };
    if (a.submittedAt) return { ok: true, already: true, attempt: a };
    var results = {};
    for (var q of a.questions) {
      var g = grade(q, a.drafts[q.id]);
      if (!g.ok) return { ok: false, reason: g.reason };
      results[q.id] = { value: String(a.drafts[q.id]).trim(), correct: g.correct, independent: !seen(q, id) };
    }
    return Store.transaction(function () {
      a.responses = results; a.submittedAt = new Date().toISOString();
      a.correct = Object.values(results).filter(function (r) { return r.correct; }).length;
      a.total = a.questions.length;
      if (global.Remediation) a.questions.forEach(function (q) {
        if (!results[q.id].correct) Remediation.ensure('check:' + id + ':' + q.id, 'physics', q, { kind: 'check', attempt: id, title: '物理独立检测' });
      });
      return { ok: true, attempt: a };
    });
  }
  function due() {
    return PHYSICS_CONTENT.order.filter(function (kid) {
      if (!Physics.completed(kid) || !bank(kid).length) return false;
      var s = summary(kid);
      return !!s.active || s.remaining > 0 && (!s.last || s.due <= Physics.dayKey());
    });
  }
  global.PhysicsChecks = { bank: bank, summary: summary, history: history, start: start, submit: submit, due: due, state: state };
})(window);
