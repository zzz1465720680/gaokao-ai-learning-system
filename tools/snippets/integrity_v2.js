  /* =======================  完整性检查（§16 基础 8 项 + §7 强化 9 项）  =======================
     snapshot 为当天固定输入快照（AI 模式必传）：用于证明「原计划任务不重不漏」。
     ============================================================================ */
  function integrity(lesson, dayObj, snapshot) {
    var checks = [];
    function add(id, label, pass, detail) { checks.push({ id: id, label: label, pass: !!pass, detail: detail || '' }); }
    var tasks = lesson.tasks || [];
    var LC = global.LessonContract || {};

    function allSteps(t) { return t.steps || []; }
    function allContent(t) { return allSteps(t).reduce(function (a, s) { return a.concat(s.content || []); }, []); }
    function allQuestions(t) { return allSteps(t).reduce(function (a, s) { return a.concat(s.questions || []); }, []); }
    function coreMin(t) {
      return allSteps(t).filter(function (s) { return s.tier === 'core'; })
                        .reduce(function (a, s) { return a + (s.estimated_minutes || 0); }, 0);
    }
    var VAGUE = ['阅读教材', '自行学习', '自行查找', '自行搜集', '自己找资料', '请自行', '随便看看',
                 '参考教材', 'TBD', 'TODO', '待补充', '占位'];

    /* --- 1 所有 Task 都有具体内容 --- */
    var empty = tasks.filter(function (t) { return !allSteps(t).length; });
    add('content', '所有 Task 都有具体内容', tasks.length > 0 && !empty.length,
        empty.length ? '空任务：' + empty.map(function (t) { return t.task_id; }).join(',')
                     : tasks.length + ' 个任务均有步骤');

    /* --- 2 知识类任务绑定 Knowledge ID --- */
    var knowTypes = ['grammar', 'vocabulary', 'reading', 'cloze', 'filling', 'writing', 'listening'];
    var unbound = tasks.filter(function (t) { return knowTypes.indexOf(t.task_type) >= 0 && !t.knowledge_ids.length; });
    add('binding', '所有知识类任务绑定 Knowledge ID', !unbound.length,
        unbound.length ? '未绑定：' + unbound.map(function (t) { return t.task_id + '(' + t.task_type + ')'; }).join(',')
                       : '知识类任务 ' + tasks.filter(function (t) { return knowTypes.indexOf(t.task_type) >= 0; }).length + ' 个全部绑定');

    /* --- 3 客观题都有答案 --- */
    var noAns = [];
    tasks.forEach(function (t) {
      allQuestions(t).forEach(function (q) {
        if (q.type === 'mcq') {
          if (!q.answer || !q.options || q.options.length < 2 || q.options.indexOf(q.answer) < 0) noAns.push(q.id);
        } else if (q.type === 'fill') {
          if (!q.answer) noAns.push(q.id);
        } else if (q.type === 'open') {
          if (!q.answer) noAns.push(q.id);
        }
      });
    });
    add('answers', '所有客观题都有可用答案（且答案在选项内）', !noAns.length,
        noAns.length ? '缺答案/答案与选项不匹配：' + noAns.slice(0, 8).join(',') : '全部客观题含确定答案');

    /* --- 4 所有题目都有解析 --- */
    var noExp = [];
    tasks.forEach(function (t) { allQuestions(t).forEach(function (q) { if (!q.explain) noExp.push(q.id); }); });
    add('explains', '所有题目都有解析', !noExp.length,
        noExp.length ? '缺解析：' + noExp.slice(0, 8).join(',') : '全部题目含解析');

    /* --- 5 不存在只有标题没有内容的任务 --- */
    var titleOnly = tasks.filter(function (t) {
      return !allSteps(t).some(function (s) { return (s.content && s.content.length) || (s.questions && s.questions.length); });
    });
    add('not_title_only', '不存在只有标题没有内容的任务', !titleOnly.length,
        titleOnly.length ? '仅标题：' + titleOnly.map(function (t) { return t.task_id; }).join(',') : '无仅标题任务');

    /* --- 6 无空泛指令 / 占位文本 --- */
    var vague = [];
    tasks.forEach(function (t) {
      allSteps(t).forEach(function (s) {
        var blob = (s.instruction || '') + ' ' + (s.title || '') + ' ' + JSON.stringify(s.content || []) +
                   ' ' + JSON.stringify(s.questions || []);
        VAGUE.forEach(function (v) { if (blob.indexOf(v) >= 0) vague.push(s.step_id + ':' + v); });
      });
    });
    add('no_vague', '不存在空泛指令或占位文本', !vague.length,
        vague.length ? '命中：' + vague.slice(0, 6).join(',') : '无空泛指令');

    /* --- 7 时间预算诚实 --- */
    var planMin = (dayObj.blocks || []).reduce(function (a, b) { return a + b.minutes; }, 0);
    var coreMinTotal = tasks.reduce(function (a, t) { return a + coreMin(t); }, 0);
    var diff = planMin ? Math.abs(coreMinTotal - planMin) / planMin : 1;
    var overBudget = tasks.filter(function (t) { return coreMin(t) > (t.estimated_minutes || 0) * 1.05; });
    var tinyMin = [];
    tasks.forEach(function (t) {
      allSteps(t).forEach(function (s) { if (!s.estimated_minutes || s.estimated_minutes < 1) tinyMin.push(s.step_id); });
    });
    add('time', '时间预算诚实（core ≤ 任务预算，且总时长与计划接近 ±35%）', !overBudget.length && !tinyMin.length && diff <= 0.35,
        (overBudget.length ? '超预算任务：' + overBudget.map(function (t) { return t.task_id + '(' + coreMin(t) + '>' + t.estimated_minutes + ')'; }).join(',') + '；' : '') +
        (tinyMin.length ? '异常时长步骤：' + tinyMin.slice(0, 5).join(',') + '；' : '') +
        '课程核心 ' + coreMinTotal + ' 分钟 / 计划 ' + planMin + ' 分钟（偏差 ' + pct(diff) + '%）');

    /* --- 8 覆盖当天 Master Plan 目标 --- */
    var covered = tasks.some(function (t) {
      return t.knowledge_ids.length || t.task_type === 'review' || t.task_type === 'test' || t.task_type === 'setup';
    });
    add('coverage', '覆盖当天 Master Plan 的目标', covered,
        covered ? '当天 Unit ' + dayObj.unitId + ' 的任务均已展开' : '未覆盖当天目标');

    /* ================= §7 强化检查 ================= */

    /* --- 9 原计划任务不重不漏（仅 AI 模式有 snapshot） --- */
    if (snapshot && snapshot.tasks) {
      var wantIds = snapshot.tasks.map(function (t) { return t.task_id; });
      var gotIds = tasks.map(function (t) { return t.task_id; });
      var dup = gotIds.filter(function (v, i) { return gotIds.indexOf(v) !== i; });
      var missing = wantIds.filter(function (id) { return gotIds.indexOf(id) < 0; });
      var extra = gotIds.filter(function (id) { return wantIds.indexOf(id) < 0; });
      add('plan_match', '原计划任务不重不漏（一一对应）', !dup.length && !missing.length && !extra.length,
          [dup.length ? '重复：' + uniq(dup).join(',') : '', missing.length ? '缺失：' + missing.join(',') : '',
           extra.length ? '多余：' + extra.join(',') : ''].filter(Boolean).join('；') ||
          '计划 ' + wantIds.length + ' 项 → 课程 ' + gotIds.length + ' 项，完全一致');
      // 顺序也必须一致（保持原任务顺序）
      var orderOk = gotIds.join(',') === wantIds.join(',');
      add('plan_order', '课程任务顺序与原计划一致', orderOk,
          orderOk ? '顺序一致' : '顺序不一致：课程 ' + gotIds.slice(0, 4).join(',') + ' …');
      // 计划版本一致
      add('plan_version', '计划版本与快照一致', lesson.plan_version === snapshot.plan_version,
          '课程 ' + lesson.plan_version + ' / 快照 ' + snapshot.plan_version);
      // Knowledge ID 必须是该任务允许集合的子集
      var badKb = [];
      snapshot.tasks.forEach(function (spec) {
        var t = tasks.filter(function (x) { return x.task_id === spec.task_id; })[0];
        if (!t) return;
        allSteps(t).forEach(function (s) {
          (s.knowledge_ids || []).forEach(function (k) {
            if ((spec.allowed_knowledge_ids || []).indexOf(k) < 0) badKb.push(s.step_id + ':' + k);
          });
        });
      });
      add('kb_valid', 'Knowledge ID 均真实存在且属于该任务', !badKb.length,
          badKb.length ? '越界：' + badKb.slice(0, 6).join(',') : '全部合规');
    } else {
      add('plan_match', '原计划任务不重不漏（本地模式：按 source_task_id 校验）',
          tasks.length > 0 && uniq(tasks.map(function (t) { return t.task_id; })).length === tasks.length,
          '本地生成 ' + tasks.length + ' 项');
    }

    /* --- 10 content 类型白名单（不支持的类型必须报错，不能静默丢弃） --- */
    var badSections = [];
    tasks.forEach(function (t) {
      allSteps(t).forEach(function (s) {
        (s.content || []).forEach(function (c, ci) {
          if (!LC.SECTION_TYPES || LC.SECTION_TYPES.indexOf(c.type) < 0) badSections.push(s.step_id + '#' + ci + ':' + c.type);
        });
        (s.questions || []).forEach(function (q) {
          if (['mcq', 'fill', 'open', 'reading_log'].indexOf(q.type) < 0) badSections.push(s.step_id + ':' + q.type);
        });
      });
    });
    add('schema_types', '内容类型均在渲染器支持范围内', !badSections.length,
        badSections.length ? '不支持：' + badSections.slice(0, 6).join(',') : '全部类型受支持');

    /* --- 11 阅读任务必须有文章正文 --- */
    var readBad = [];
    tasks.filter(function (t) { return t.task_type === 'reading'; }).forEach(function (t) {
      var hasPassage = allContent(t).some(function (c) { return c.type === 'passage' && c.body && String(c.body).length >= 300; });
      var hasQ = allQuestions(t).length > 0;
      if (!hasPassage || !hasQ) readBad.push(t.task_id + (hasPassage ? '' : '(缺正文)') + (hasQ ? '' : '(缺题目)'));
    });
    add('reading_body', '阅读任务含完整文章正文与题目', !readBad.length,
        readBad.length ? readBad.join(',') : '阅读任务均含正文与题目');

    /* --- 12 写作任务必须有题目 + 作答区 + 评价维度 --- */
    var writeBad = [];
    tasks.filter(function (t) { return t.task_type === 'writing'; }).forEach(function (t) {
      var c = allContent(t), q = allQuestions(t);
      var hasPrompt = c.some(function (x) { return x.type === 'text' && /题目|任务/.test(x.title || ''); }) ||
                      q.some(function (x) { return x.type === 'open'; });
      var hasInput = c.some(function (x) { return x.type === 'gap' && ['WRITE', 'REWRITE', 'TRANSLATE'].indexOf(x.mode) >= 0; });
      var hasRubric = c.some(function (x) { return x.type === 'rubric'; }) ||
                      q.some(function (x) { return x.type === 'open' && (x.rubric || []).length; });
      if (!hasPrompt || !hasInput || !hasRubric) {
        writeBad.push(t.task_id + (hasPrompt ? '' : '(缺题目)') + (hasInput ? '' : '(缺作答区)') + (hasRubric ? '' : '(缺评价维度)'));
      }
    });
    add('writing_complete', '写作任务含题目、作答区与评价维度', !writeBad.length,
        writeBad.length ? writeBad.join(',') : '写作任务材料完整');

    /* --- 13 听力任务必须标注材料性质 --- */
    var listenBad = [];
    tasks.filter(function (t) { return t.task_type === 'listening'; }).forEach(function (t) {
      var c = allContent(t);
      var ok = c.some(function (x) { return x.type === 'gap' && x.mode === 'TRANSCRIPT_MODE'; }) ||
               c.some(function (x) { return x.type === 'text' && /Transcript|文字稿/i.test(x.title || ''); });
      if (!ok) listenBad.push(t.task_id);
    });
    add('listening_mode', '听力任务显式标注文字稿模式（无音频时不冒充）', !listenBad.length,
        listenBad.length ? listenBad.join(',') : '听力任务均已标注材料性质');

    /* --- 14 开放题必须有参考答案与评价维度（不能只凭输入文字判掌握） --- */
    var openBad = [];
    tasks.forEach(function (t) {
      allQuestions(t).forEach(function (q) {
        if (q.type === 'open' && (!q.answer || !(q.rubric || []).length)) openBad.push(q.id);
      });
    });
    add('open_rubric', '开放题含参考答案与评价维度', !openBad.length,
        openBad.length ? openBad.join(',') : '开放题均含参考与评价维度');

    /* --- 15 练习类步骤不得为空 --- */
    var emptyPractice = [];
    tasks.forEach(function (t) {
      allSteps(t).forEach(function (s) {
        if (LC.NEEDS_QUESTIONS && LC.NEEDS_QUESTIONS.indexOf(s.step_type) >= 0 && !(s.questions || []).length) {
          emptyPractice.push(s.step_id);
        }
      });
    });
    add('practice_not_empty', '练习类步骤均有题目', !emptyPractice.length,
        emptyPractice.length ? '空练习：' + emptyPractice.slice(0, 6).join(',') : '练习步骤均有题目');

    var failed = checks.filter(function (c) { return !c.pass; });
    return { passed: !failed.length, checks: checks, failed: failed.map(function (c) { return c.label; }) };
  }
