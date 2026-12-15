  /* ======================================================================
     AI 备课：输入快照 / 异步分批生成 / 组装 / 校验 / 版本快照
     （V5 增量：本地 DEMO 生成器完全保留，AI 是并列的另一条路径）
     ====================================================================== */

  /* ---------------- 生成状态（会话级，不落盘） ---------------- */
  var GEN = { seq: 0, active: null };

  function newGeneration() {
    GEN.seq++;
    GEN.active = { id: 'gen-' + GEN.seq, aborted: false, cancelled: false, startedAt: Date.now() };
    return GEN.active;
  }
  function isActive(gen) { return gen && GEN.active === gen && !gen.aborted; }
  function cancelGeneration() {
    if (GEN.active) { GEN.active.aborted = true; GEN.active.cancelled = true; GEN.active = null; return true; }
    return false;
  }

  /* ---------------- 配额安全保存（§8 保存失败必须可见） ---------------- */
  function saveSafe(lesson) {
    var S = Store.get();
    try { Store.save(true); return { ok: true }; } catch (e) { /* 尝试释放空间 */ }
    try {
      if (lesson && lesson.history) {
        lesson.history = lesson.history.map(function (h, i, arr) {
          if (i < arr.length - 1 && h.snapshot) {
            var c = Object.assign({}, h); delete c.snapshot; c.snapshot_pruned = true; return c;
          }
          return h;
        });
      }
      Store.save(true);
      S.meta.storageNote = '存储空间接近上限：已自动清理较旧版本的完整快照（保留元数据）。';
      Store.save(true);
      return { ok: true, pruned: true };
    } catch (e2) {
      S.meta.storageError = '保存失败：' + ((e2 && e2.message) || '浏览器存储空间不足') +
        '。课程可能未写入，请先导出备份再清理浏览器数据。';
      try { Store.save(true); } catch (e3) { /* 只能留在内存 */ }
      return { ok: false, error: S.meta.storageError };
    }
  }

  /* ---------------- 输入快照（固定，各批次共用，§6） ---------------- */
  function brief() {
    var p = Object.assign({}, COURSE.studentProfile, Store.get().profile || {});
    var s = Store.get().settings;
    return [
      (p.grade || '高三') + '，' + (p.province || '') + ' ' + COURSE.system.paper,
      '现状 ' + (s.currentScore || p.currentScore || 95) + ' 分 → 目标 ' + (s.targetScore || p.targetScore || 120) + ' 分',
      '每日约 ' + (s.dailyMinutes || p.dailyMinutes || 300) + ' 分钟',
      '弱项：' + ((p.weakest || []).join('、') || '待测')
    ].join('；');
  }

  function kbBrief(e) {
    return {
      id: e.id, name: e.nameCn,
      what: (e.what || '').slice(0, 200),
      rules: (e.rules || []).slice(0, 3),
      formula: (e.formula || '').slice(0, 160),
      examples: (e.examples || []).slice(0, 2).map(function (x) {
        return { en: x.en, zh: x.zh, analysis: (x.analysis || '').slice(0, 160) };
      }),
      pitfalls: (e.pitfalls || []).slice(0, 2),
      typicalErrors: (e.typicalErrors || []).slice(0, 2),
      collocations: (e.collocations || []).slice(0, 4),
      examHow: (e.examHow || []).slice(0, 2),
      mastery: (e.mastery || '').slice(0, 140)
    };
  }

  /** 构造当天固定输入快照（只含备课所需的学习相关数据） */
  function buildDaySnapshot(dayNum) {
    var dayObj = Engine.day(dayNum);
    var S = Store.get();
    var tasks = [], idx = 0;
    (dayObj.blocks || []).forEach(function (b) {
      var bt = b.tasks || [];
      bt.forEach(function (t, bi) {
        var type = taskTypeOf(b, dayObj, t.text);
        var entries = knowledgeForTask(b, dayObj, type, type === 'vocabulary' ? 6 : 3, bi, bt.length, t.text);
        var budget = t.minutes || (b.minutes ? Math.round(b.minutes / Math.max(1, bt.length)) : 20);
        idx++;
        tasks.push({
          task_id: 'TASK-D' + String(dayNum).padStart(3, '0') + '-' + String(idx).padStart(2, '0'),
          source_task_id: t.id,
          block: b.name, block_kind: b.kind,
          task_type: type, task_type_cn: TEMPLATE_CN[type] || type,
          title: t.text,
          objective: (entries[0] && entries[0].what) || dayObj.objective,
          estimated_minutes: budget,
          allowed_knowledge_ids: entries.map(function (e) { return e.id; }),
          word_count: type === 'vocabulary' ? Math.max(entries.length, 4) : 0,
          knowledge_cards: entries.map(kbBrief)
        });
      });
    });

    var known = {};
    tasks.forEach(function (t) { (t.knowledge_cards || []).forEach(function (c) { known[c.id] = c; }); });
    var mastery = {};
    Object.keys(known).forEach(function (id) {
      var m = getMastery(id);
      mastery[id] = { score: m.score, confidence: m.confidence, band: masteryBand(m.score) };
    });
    var prereqIds = [];
    Object.keys(known).forEach(function (id) {
      var e = Engine.kbGet(id);
      (e && e.prereq || []).forEach(function (p) { if (prereqIds.indexOf(p) < 0) prereqIds.push(p); });
    });
    var prerequisites = prereqIds.slice(0, 12).map(function (pid) {
      var pe = Engine.kbGet(pid), m = getMastery(pid);
      return { kb_id: pid, name: pe ? pe.nameCn : pid, mastery: m.score, band: masteryBand(m.score) };
    });
    var kbIds = Object.keys(known);
    var recentWrong = (S.wrongQuestions || []).slice(0, 40).filter(function (w) {
      return !w.kbId || kbIds.indexOf(w.kbId) >= 0;
    }).slice(0, 10).map(function (w) {
      return { kb_id: w.kbId || '', knowledge_point: w.knowledgePoint || '',
               error_type: w.errorCode || w.errorType, date: w.date };
    });
    var due = Engine.dueReviews().slice(0, 10).map(function (r) {
      return { kb_id: r.kbId || '', title: r.title || '', due: r.dueDate };
    });
    var LC = global.LessonContract || {};

    var snapshot = {
      day_number: dayNum, date: dayObj.date, weekday: dayObj.weekday,
      plan_version: S.meta.planVersion,
      phase: dayObj.phase, phase_name: dayObj.phaseName,
      unit: { id: dayObj.unitId, name: dayObj.unitName, objective: dayObj.objective },
      daily_goal: dayObj.objective, week_theme: dayObj.weekTheme || '',
      is_review_day: !!dayObj.isReviewDay, is_stage_test: !!dayObj.isStageTest,
      student: { brief: brief(), target: S.settings.targetScore, current: S.settings.currentScore },
      prerequisites: prerequisites, mastery: mastery,
      recent_wrong: recentWrong, due_reviews: due,
      tasks: tasks,
      prompt_version: LC.PROMPT_VERSION || '', schema_version: LC.SCHEMA_VERSION || '',
      created_at: new Date().toISOString()
    };
    snapshot.hash = hashSnapshot(snapshot);
    return snapshot;
  }

  function hashSnapshot(snap) {
    var core = JSON.stringify({
      d: snap.day_number, p: snap.plan_version,
      t: snap.tasks.map(function (t) {
        return t.task_id + '|' + t.task_type + '|' + t.estimated_minutes + '|' + t.allowed_knowledge_ids.join(',');
      })
    });
    var h = 0;
    for (var i = 0; i < core.length; i++) { h = (h * 31 + core.charCodeAt(i)) | 0; }
    return 'S' + (h >>> 0).toString(36);
  }

  /* ---------------- 组装：AI 教学内容 + 程序管理的学习状态（§4） ---------------- */
  function assembleLesson(aiContent, snapshot, prev) {
    var byId = {};
    (aiContent.tasks || []).forEach(function (t) { byId[t.task_id] = t; });
    var tasks = [], order = 0;
    snapshot.tasks.forEach(function (spec) {
      var ai = byId[spec.task_id] || { steps: [] };
      order++;
      var steps = (ai.steps || []).map(function (s, si) {
        return {
          step_id: 'D' + String(snapshot.day_number).padStart(3, '0') + '-' +
                   String(order).padStart(2, '0') + '-S' + String(si + 1).padStart(2, '0'),
          step_type: s.step_type, title: s.title || '', instruction: s.instruction || '',
          content: (s.content || []).map(function (c) {
            var out = { type: c.type };
            ['title', 'body', 'text', 'items', 'kind', 'mode', 'source', 'cols', 'rows', 'en', 'zh', 'analysis']
              .forEach(function (k) { if (c[k] !== undefined) out[k] = c[k]; });
            return out;
          }),
          estimated_minutes: Math.max(1, Math.round(Number(s.estimated_minutes) || 3)),
          knowledge_ids: (s.knowledge_ids || []).filter(function (k) {
            return spec.allowed_knowledge_ids.indexOf(k) >= 0;
          }),
          completion_condition: s.completion_condition || 'read',
          tier: (s.tier || 'core') === 'core' ? 'core' : 'optional',
          questions: (s.questions || []).map(function (q, qi) {
            var qq = {
              id: 'D' + snapshot.day_number + '-' + order + '-S' + (si + 1) + '-Q' + (qi + 1),
              type: q.type, prompt: q.prompt || '',
              knowledge_id: (spec.allowed_knowledge_ids.indexOf(q.knowledge_id) >= 0
                ? q.knowledge_id : (spec.allowed_knowledge_ids[0] || '')),
              explain: q.explain || '', source: q.source || 'AI 原创模拟',
              error_code: (ERROR_CODES.indexOf(q.error_code) >= 0 ? q.error_code : 'KNOWLEDGE_GAP')
            };
            if (q.type === 'mcq') { qq.options = q.options || []; qq.answer = q.answer; }
            else if (q.type === 'fill') {
              qq.answer = q.answer;
              qq.accepted = (q.accepted && q.accepted.length ? q.accepted : [q.answer]);
            } else if (q.type === 'open') {
              qq.answer = q.answer; qq.rubric = q.rubric || []; qq.accepted = [];
            }
            return qq;
          }),
          response: null, status: STEP_STATUS.READY, result: null
        };
      });
      var cap = spec.estimated_minutes;
      function coreSum() {
        return steps.filter(function (s) { return s.tier === 'core'; })
                    .reduce(function (a, s) { return a + s.estimated_minutes; }, 0);
      }
      for (var i = steps.length - 1; i >= 0 && coreSum() > cap; i--) {
        if (steps[i].tier === 'core' &&
            ['quiz', 'practice', 'guided_practice', 'summary'].indexOf(steps[i].step_type) < 0) {
          steps[i].tier = 'optional';
        }
      }
      tasks.push({
        task_id: spec.task_id, source_task_id: spec.source_task_id,
        block: spec.block, block_kind: spec.block_kind,
        task_type: spec.task_type, task_type_cn: spec.task_type_cn,
        title: ai.title || spec.title, objective: ai.objective || spec.objective,
        knowledge_ids: spec.allowed_knowledge_ids,
        estimated_minutes: spec.estimated_minutes,
        core_minutes: coreSum(),
        status: TASK_STATUS.NOT_STARTED, result: null, steps: steps
      });
    });

    return {
      date: snapshot.date, day_number: snapshot.day_number,
      plan_version: snapshot.plan_version,
      lesson_version: (prev && prev.lesson_version) || LESSON_VERSION,
      generator: 'AI:' + (((global.AI && AI.state().status) || {}).model || 'unknown'),
      mode: 'AI',
      prompt_version: snapshot.prompt_version, schema_version: snapshot.schema_version,
      status: STATUS.READY, daily_goal: snapshot.daily_goal,
      total_estimated_minutes: tasks.reduce(function (a, t) { return a + (t.core_minutes || 0); }, 0),
      tasks: tasks, integrity: null,
      prerequisites: prerequisiteCheck(tasks.reduce(function (a, t) { return a.concat(kbOf(t.knowledge_ids)); }, [])),
      snapshot: snapshot, snapshot_hash: snapshot.hash,
      preparedAt: new Date().toISOString(), studiedAt: '', completedAt: '', failureReason: '',
      history: (prev && prev.history) || [], batches: []
    };
  }

  /* ---------------- 异步分批生成（§6） ---------------- */
  function prepareAsync(dayNum, opts) {
    opts = opts || {};
    var S = Store.get();
    var dayObj = Engine.day(dayNum);
    if (!dayObj) return Promise.resolve({ ok: false, reason: '找不到这一天' });
    if (!global.AI || !global.LessonContract) {
      return Promise.resolve({ ok: false, reason: 'AI 模块未加载：请通过本地服务（http://127.0.0.1:8899）打开网页' });
    }
    var conf = AI.config();
    if (conf.mode !== 'ai') {
      return Promise.resolve({ ok: false, reason: '当前是「本地课程」模式。请到 Settings → AI 课程生成设置 切换到「AI 课程」。' });
    }
    if (!AI.state().available) {
      return Promise.resolve({ ok: false, reason: '本地 AI 服务不可用：' + (AI.state().lastError || '未启动 server/ai_server.py') });
    }
    if (!AI.isAIReady()) {
      return Promise.resolve({ ok: false, reason: 'AI 配置不完整或未通过测试：请在 Settings 填写接口地址 / 密钥 / 模型，并点「测试连接」。' });
    }

    var prev = S.lessons[String(dayNum)];
    if (prev && prev.status === STATUS.READY && !opts.force && !opts.onlyTaskIds) {
      return Promise.resolve({ ok: true, lesson: prev, reused: true });
    }

    var snapshot = buildDaySnapshot(dayNum);
    var gen = newGeneration();
    var onAbort = function () { gen.aborted = true; };
    if (opts.signal) opts.signal.addEventListener('abort', onAbort);

    var allTasks = snapshot.tasks;
    var todo = opts.onlyTaskIds
      ? allTasks.filter(function (t) { return opts.onlyTaskIds.indexOf(t.task_id) >= 0; })
      : allTasks.slice();

    var assembled = {}, resumed = 0;
    if (prev && prev.snapshot_hash === snapshot.hash && prev.rawTasks) {
      prev.rawTasks.forEach(function (t) { assembled[t.task_id] = t; });
      resumed = Object.keys(assembled).length;
      todo = todo.filter(function (t) { return !assembled[t.task_id]; });
    }

    var draft = Object.assign({}, prev || {}, {
      date: snapshot.date, day_number: dayNum, plan_version: snapshot.plan_version,
      lesson_version: (prev && prev.lesson_version) || LESSON_VERSION,
      mode: 'AI', generator: 'AI:' + (((global.AI.state().status) || {}).model || ''),
      prompt_version: snapshot.prompt_version, schema_version: snapshot.schema_version,
      status: STATUS.PREPARING, daily_goal: snapshot.daily_goal,
      tasks: (prev && prev.tasks) ? prev.tasks : [], total_estimated_minutes: 0,
      snapshot: snapshot, snapshot_hash: snapshot.hash,
      preparingStartedAt: new Date().toISOString(),
      preparationProgress: { done: resumed, total: allTasks.length, label: resumed ? '续跑' : '开始' },
      rawTasks: Object.keys(assembled).map(function (k) { return assembled[k]; }),
      batches: [], failureReason: '', errors: [],
      history: (prev && prev.history) || []
    });
    S.lessons[String(dayNum)] = draft;
    var firstSave = saveSafe(draft);
    if (!firstSave.ok) return Promise.resolve({ ok: false, reason: firstSave.error, lesson: draft });

    function report(phase, label, errors) {
      if (!draft.preparationProgress) draft.preparationProgress = { done: 0, total: allTasks.length };
      draft.preparationProgress.label = label;
      draft.preparationProgress.errors = (errors || []).slice(0, 5);
      if (opts.onProgress) {
        try {
          opts.onProgress({ phase: phase, done: draft.preparationProgress.done, total: allTasks.length,
                            label: label, errors: (errors || []).slice(0, 5) });
        } catch (e) { /* UI 回调异常不影响生成 */ }
      }
    }
    report('start', '已固定当天输入快照，开始生成');

    var sys = LessonContract.systemPrompt();
    var maxRetries = 2;
    var fatal = null;

    function genBatch(batch) {
      var messages = [{ role: 'system', content: sys }, { role: 'user', content: LessonContract.userPrompt(snapshot, batch) }];
      var attempt = 0, lastErr = null;

      function once() {
        attempt++;
        if (gen.aborted) return Promise.resolve({ ok: false, error: { kind: 'cancelled', message: '已取消' } });
        var t0 = Date.now();
        return AI.generate(messages, { maxTokens: conf.maxTokens, temperature: conf.temperature, signal: opts.signal })
          .then(function (res) {
            if (!res.ok) {
              lastErr = res.error;
              var retryable = ['timeout', 'connection', 'rate_limit', 'provider', 'service'].indexOf(res.error.kind) >= 0;
              if (attempt <= maxRetries && retryable && !gen.aborted) {
                var wait = 800 * attempt;
                draft.batches.push({ at: new Date().toISOString(), tasks: batch.map(function (t) { return t.task_id; }),
                                     ok: false, kind: res.error.kind, retries: attempt, waited_ms: wait });
                return new Promise(function (r) { setTimeout(r, wait); }).then(once);
              }
              return { ok: false, error: res.error };
            }
            var ex = LessonContract.extractJson(res.content);
            if (!ex.ok) {
              if (attempt <= maxRetries && !gen.aborted) {
                messages = messages.concat([
                  { role: 'assistant', content: String(res.content || '').slice(0, 2000) },
                  { role: 'user', content: '上面的输出不是合法 JSON（' + ex.error + '）。请只输出严格 JSON，不要解释文字，不要代码块标记。' }
                ]);
                draft.batches.push({ at: new Date().toISOString(), tasks: batch.map(function (t) { return t.task_id; }),
                                     ok: false, kind: 'bad_json', retries: attempt, note: ex.error });
                return once();
              }
              return { ok: false, error: { kind: 'bad_json', message: '模型返回的 JSON 无法解析：' + ex.error } };
            }
            var v = LessonContract.validate(ex.value, batch, function (tid) {
              var t = batch.filter(function (x) { return x.task_id === tid; })[0];
              return t ? t.estimated_minutes : 30;
            });
            draft.batches.push({ at: new Date().toISOString(), tasks: batch.map(function (t) { return t.task_id; }),
                                 ok: v.ok, errors: v.errors.length, warnings: v.warnings.length,
                                 retries: attempt - 1, truncated: !!(res.meta && res.meta.truncated),
                                 usage: res.meta && res.meta.usage, ms: Date.now() - t0 });
            if (!v.ok) {
              if (attempt <= maxRetries && !gen.aborted) {
                var errLines = v.errors.slice(0, 12).map(function (e) {
                  return '- ' + e.task_id + ' ' + e.field + '：' + e.message;
                }).join('\n');
                messages = messages.concat([
                  { role: 'assistant', content: JSON.stringify(ex.value).slice(0, 3000) },
                  { role: 'user', content: '上面的 JSON 未通过校验。请修正后重新输出**完整** JSON（不要只给片段）。问题：\n' + errLines }
                ]);
                // 校验失败时把修正问题写入错误列表，便于前端展示
                draft.errors = v.errors.slice(0, 20);
                return once();
              }
              return { ok: false, error: { kind: 'validate', message: '内容校验未通过', errors: v.errors } };
            }
            return { ok: true, tasks: ex.value.tasks, warnings: v.warnings, meta: res.meta };
          });
      }
      return once();
    }

    var batches = [];
    var batchSize = Math.max(1, Math.min(3, opts.batchSize || conf.batchSize || 1));
    for (var i = 0; i < todo.length; i += batchSize) batches.push(todo.slice(i, i + batchSize));

    var chain = Promise.resolve();
    var doneCount = resumed;

    batches.forEach(function (batch) {
      chain = chain.then(function () {
        if (gen.aborted || fatal) return null;
        report('batch', '正在生成 ' + batch.length + ' 项任务…');
        return genBatch(batch).then(function (r) {
          if (!isActive(gen)) return null;                 // 迟到结果直接丢弃
          if (!r.ok) { fatal = r.error; return null; }
          r.tasks.forEach(function (t) { assembled[t.task_id] = t; });
          draft.rawTasks = Object.keys(assembled).map(function (k) { return assembled[k]; });
          doneCount += batch.length;
          draft.preparationProgress.done = doneCount;
          saveSafe(draft);                                 // 每批落盘，支持续跑
          report('batch', '已完成 ' + doneCount + '/' + allTasks.length + ' 项任务');
          return null;
        });
      });
    });

    return chain.then(function () {
      if (opts.signal) opts.signal.removeEventListener('abort', onAbort);

      if (gen.aborted) {
        var keep = (prev && prev.status === STATUS.READY) ? prev : draft;
        if (keep === draft) {
          draft.status = STATUS.PREPARATION_FAILED;
          draft.failureReason = '已取消生成。上游已产生的用量无法撤销。';
          S.lessons[String(dayNum)] = draft;
          saveSafe(draft);
        }
        return { ok: false, cancelled: true, reason: '已取消生成', lesson: keep };
      }

      if (fatal) {
        draft.status = STATUS.PREPARATION_FAILED;
        draft.failureReason = AI.explainError(fatal);
        draft.errors = (fatal.errors || []).slice(0, 20);
        draft.preparationProgress.label = '失败于 ' + doneCount + '/' + allTasks.length + ' 项';
        S.lessons[String(dayNum)] = draft;
        saveSafe(draft);
        return { ok: false, reason: draft.failureReason, error: fatal, lesson: draft,
                 canResume: doneCount > 0 && !!(prev && prev.snapshot_hash === snapshot.hash || doneCount > 0),
                 done: doneCount, total: allTasks.length };
      }

      var missing = allTasks.filter(function (t) { return !assembled[t.task_id]; });
      if (missing.length) {
        draft.status = STATUS.PREPARATION_FAILED;
        draft.failureReason = '缺少 ' + missing.length + ' 个任务：' + missing.map(function (t) { return t.task_id; }).join('、');
        S.lessons[String(dayNum)] = draft;
        saveSafe(draft);
        return { ok: false, reason: draft.failureReason, canResume: true, done: doneCount, total: allTasks.length, lesson: draft };
      }

      var fakeContent = {
        schema_version: snapshot.schema_version, prompt_version: snapshot.prompt_version,
        day_number: dayNum, plan_version: snapshot.plan_version,
        tasks: allTasks.map(function (t) { return assembled[t.task_id]; })
      };
      var lesson = assembleLesson(fakeContent, snapshot, prev);
      lesson.history = pushHistory(prev, lesson, opts.force ? (opts.reason || 'AI 重新准备') : 'AI 初次生成');
      var chk = integrity(lesson, dayObj, snapshot);
      lesson.integrity = chk;
      lesson.preparingStartedAt = '';
      lesson.batches = draft.batches;
      if (!chk.passed) {
        lesson.status = STATUS.PREPARATION_FAILED;
        lesson.failureReason = '完整性检查未通过：' + chk.failed.join('；');
        S.lessons[String(dayNum)] = lesson;
        saveSafe(lesson);
        return { ok: false, reason: lesson.failureReason, lesson: lesson,
                 error: { kind: 'validate', errors: chk.checks.filter(function (c) { return !c.pass; }) } };
      }
      delete lesson.rawTasks;
      S.lessons[String(dayNum)] = lesson;
      var sv = saveSafe(lesson);
      if (!sv.ok) {
        if (prev) { S.lessons[String(dayNum)] = prev; saveSafe(prev); }
        else { delete S.lessons[String(dayNum)]; saveSafe(null); }
        return { ok: false, reason: sv.error, lesson: prev || null };
      }
      report('done', '已完成 ' + allTasks.length + '/' + allTasks.length + ' 项任务');
      return { ok: true, lesson: lesson, batches: batches.length, warnings: chk.warnings };
    });
  }

  /* ---------------- 版本历史：保存旧课程完整快照（§8） ---------------- */
  function pushHistory(prev, next, reason) {
    var hist = (prev && prev.history) ? prev.history.slice() : [];
    if (prev && prev.tasks && prev.tasks.length) {
      hist.push({
        lesson_version: prev.lesson_version,
        at: new Date().toISOString(),
        reason: reason || '被新版本替换',
        replaced_by: next.lesson_version,
        prev_mode: prev.mode, prev_status: prev.status,
        snapshot: JSON.parse(JSON.stringify({
          date: prev.date, day_number: prev.day_number, lesson_version: prev.lesson_version,
          mode: prev.mode, generator: prev.generator, status: prev.status,
          total_estimated_minutes: prev.total_estimated_minutes, tasks: prev.tasks
        }))
      });
    }
    var withSnap = hist.filter(function (h) { return h.snapshot; });
    if (withSnap.length > 2) {
      withSnap.slice(0, withSnap.length - 2).forEach(function (h) { delete h.snapshot; h.snapshot_pruned = true; });
    }
    return hist.slice(-12);
  }

  function getHistoryVersion(dayNum, lessonVersion) {
    var l = getLesson(dayNum);
    if (!l || !l.history) return null;
    var h = l.history.filter(function (x) { return x.lesson_version === lessonVersion; })[0];
    return (h && h.snapshot) ? h.snapshot : null;
  }

  /** 过期 PREPARING 自愈（§6：避免永久卡在 PREPARING） */
  function healStalePreparation(dayNum) {
    var S = Store.get();
    var l = S.lessons[String(dayNum)];
    if (!l || l.status !== STATUS.PREPARING) return false;
    var started = Date.parse(l.preparingStartedAt || '');
    var stale = !started || (Date.now() - started > 5 * 60 * 1000);
    var inFlight = GEN.active && !GEN.active.aborted;
    if (inFlight && !stale) return false;
    l.status = STATUS.PREPARATION_FAILED;
    var done = (l.preparationProgress && l.preparationProgress.done) || 0;
    l.failureReason = '上次生成未正常结束（可能是刷新或关闭页面导致中断）。已完成 ' + done +
      ' 项，可点「继续生成」从中断处续跑。';
    if (!l.preparationProgress) l.preparationProgress = {};
    l.preparationProgress.label = '已中断';
    S.lessons[String(dayNum)] = l;
    saveSafe(l);
    return true;
  }

  function startLesson(dayNum) {
    var l = getLesson(dayNum);
    if (!l) return { ok: false };
    if (l.status === STATUS.READY) { l.status = STATUS.IN_PROGRESS; l.studiedAt = new Date().toISOString(); }
    Store.save(true);
    return { ok: true, lesson: l };
  }
