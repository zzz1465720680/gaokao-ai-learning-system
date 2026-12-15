/* ==========================================================================
   topic_test.js — 专题末综合测 + 限时模拟 + 真题练习（P2.5 任务 7d，docs/25 §7d）
   取题优先级：① UNIFIED_LESSONS.question_index（课程必做/重测）
               ② QUESTION_BANK5 真题储备库（7a 适配器）
               ③ 试卷库（内置 / 导入 / 自定义）。
   判分复用 LearningEvidence.grade；错题复用 Remediation.ensure；客观首答写入
   Schema 4 统一 attempts[]（与 7c 掌握度地图同口径），不另造评分容器。
   限时时长 / 题量是「本地练习配置」（settings.topicTest 可改），不是福建高考
   官方政策数字——官方时长未核验，绝不硬编码预设（docs/22 D15）。
   topicTests 容器只存运行状态（草稿 / 标记 / 计时 / 题目快照）；得分与证据
   仍派生自 attempts[] + remediation，语文训练一律不参与（B1）。
   ========================================================================== */
(function (global) {
  'use strict';
  var E = global.LearningEvidence;

  /* 本地练习默认配置（非官方考试政策）。count 默认 8–12 题区间内取 10；
     coverageTarget 目标覆盖专题 ≥80% 知识点，不足时如实显示实际覆盖率。 */
  var DEFAULTS = { count: 10, coverageTarget: 0.8, mockMinutes: 45, mockCount: 12 };
  var BOUNDS = { count: [8, 12], coverageTarget: [0.5, 1], mockMinutes: [5, 180], mockCount: [4, 30] };

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function num(v, fallback) { var n = Number(v); return Number.isFinite(n) ? n : fallback; }

  function state() {
    var s = Store.get();
    if (!s.topicTests || typeof s.topicTests !== 'object' || Array.isArray(s.topicTests)) s.topicTests = { attempts: {} };
    if (!s.topicTests.attempts || typeof s.topicTests.attempts !== 'object' || Array.isArray(s.topicTests.attempts)) s.topicTests.attempts = {};
    return s.topicTests;
  }

  function config() {
    var saved = (Store.get().settings || {}).topicTest || {};
    var out = {};
    Object.keys(DEFAULTS).forEach(function (k) {
      var b = BOUNDS[k];
      out[k] = clamp(num(saved[k], DEFAULTS[k]), b[0], b[1]);
    });
    out.count = Math.round(out.count);
    out.mockCount = Math.round(out.mockCount);
    out.mockMinutes = Math.round(out.mockMinutes);
    return out;
  }
  function saveConfig(patch) {
    patch = patch || {};
    var next = {};
    Object.keys(DEFAULTS).forEach(function (k) {
      if (patch[k] === undefined || patch[k] === '') return;
      var n = Number(patch[k]);
      if (!Number.isFinite(n)) return;
      var b = BOUNDS[k];
      next[k] = clamp(k === 'coverageTarget' ? n : Math.round(n), b[0], b[1]);
    });
    return Store.transaction(function () {
      var s = Store.get();
      s.settings.topicTest = Object.assign({}, s.settings.topicTest || {}, next);
      return { ok: true, config: config() };
    });
  }

  /* ---------------- 题目投影：四种来源统一成可判分对象 ---------------- */
  function tagLesson(q) {
    if (!q || q.placeholder || !q.answer || q.type === 'open') return null;
    q.points = 1;
    q.accepted = q.accepted || [];
    q.figures = q.figures || [];
    if (q.routed === true || q.role === 'routed') {
      q.sourceKind = 'routed';
      q.sourceTag = '跨点综合';
    } else {
      q.sourceKind = 'lesson';
      q.sourceTag = q.role === 'retest' ? '课程重测' : '课程必做';
    }
    return q;
  }
  /* 真题储备库：只取可自动判分的单选 / 填空。multi_mcq 若答案为单个字母
    （如英语七选五每空单选）按单选处理；多字母答案 / 开放 / 实验题不入综合测。 */
  function fromBank(q) {
    if (!q || !q.knowledge_id) return null;
    var opts = Array.isArray(q.options) ? q.options.slice() : [];
    var ans = q.answer != null ? String(q.answer).trim() : '';
    var optIds = opts.map(function (_, i) { return String.fromCharCode(65 + i); });
    var type = null;
    if ((q.type === 'mcq' || q.type === 'multi_mcq') && opts.length >= 2 && /^[A-H]$/.test(ans) && optIds.indexOf(ans) >= 0) type = 'mcq';
    else if (q.type === 'fill' && ans) type = 'fill';
    if (!type) return null;
    var analysis = Array.isArray(q.analysis) ? q.analysis.slice() : [];
    var explain = analysis.length ? analysis.join('\n') : (q.thinking || q.explanation || '');
    var tested = Array.isArray(q.tested_knowledge_ids) && q.tested_knowledge_ids.length
      ? q.tested_knowledge_ids.slice()
      : ((global.Subjects && typeof Subjects.questionKnowledgeIds === 'function')
        ? Subjects.questionKnowledgeIds(q, q.knowledge_id)
        : [q.knowledge_id]);
    return {
      id: q.id, question_id: q.id, knowledge_id: q.knowledge_id, subject: q.subject,
      secondary_ids: Array.isArray(q.secondary_ids) ? q.secondary_ids.slice() : [],
      tested_knowledge_ids: tested,
      unlock_kid: q.unlock_kid || q.knowledge_id,
      unlock_order: typeof q.unlock_order === 'number' ? q.unlock_order : -1,
      tag_version: q.tag_version || '',
      type: type, prompt: q.stem || '', stem: q.stem || '', context: q.context || '',
      options: type === 'mcq' ? opts : [], option_ids: type === 'mcq' ? optIds : [],
      answer: ans, answer_id: type === 'mcq' ? ans : undefined, accepted: q.accepted || [],
      explanation: explain, explain: explain, analysis: analysis, points: 1,
      origin: q.origin === 'sourced' ? 'sourced' : 'original', source: q.source || '',
      answer_source: q.answer_source || '', raw_paper_id: q.raw_paper_id || '',
      figures: Array.isArray(q.figures) ? q.figures : [],
      sourceKind: 'qbank5', sourceTag: '真题储备库'
    };
  }
  function fromPaper(q, paper) {
    if (!q || !q.knowledge_id || (q.type !== 'mcq' && q.type !== 'fill')) return null;
    return {
      id: q.id, question_id: q.id, knowledge_id: q.knowledge_id, subject: paper.subject,
      tested_knowledge_ids: [q.knowledge_id],
      unlock_kid: q.knowledge_id,
      type: q.type, prompt: q.prompt || '', stem: q.prompt || '', context: q.context || '',
      options: q.options || [], option_ids: q.option_ids || [],
      answer: q.answer, answer_id: q.type === 'mcq' ? q.answer : undefined, accepted: q.accepted || [],
      explanation: q.explanation || '', explain: q.explanation || '', analysis: [], points: 1,
      origin: paper.kind === 'past' ? 'sourced' : 'original',
      source: paper.title + '（' + (paper.source || '试卷库') + '）',
      answer_source: '', raw_paper_id: '', figures: [],
      sourceKind: 'paper', sourceTag: '试卷库 · ' + (((global.Papers && global.Papers.kindNames) || {})[paper.kind] || paper.kind)
    };
  }

  /* 按知识点聚合候选，来源优先级 ①课程必做/重测 → ②跨点综合解锁/真题储备库 → ③试卷库；
     支持按专题上限位置（chapterMaxOrder）与用户实际已学集合（onlyLearned）防超纲过滤。 */
  function candidates(sid, kid, opts) {
    opts = opts || {};
    var out = [], seenIds = {}, seenQbRefs = {};
    var stats = opts.stats || null;
    function passesUnlock(q) {
      if (!q) return false;
      if (opts.onlyLearned === true && global.Subjects && typeof Subjects.questionUnlockInfo === 'function') {
        var info = Subjects.questionUnlockInfo(sid, q, { mode: 'learned', learnedSet: opts.learnedSet, allowedSet: opts.allowedSet, posMap: opts.posMap });
        if (!info.unlocked) {
          if (stats) stats.filteredOut += 1;
          return false;
        }
        return true;
      }
      if (typeof opts.chapterMaxOrder === 'number' && opts.chapterMaxOrder >= 0 &&
          (q.sourceKind === 'qbank5' || q.sourceKind === 'routed')) {
        var uo = typeof q.unlock_order === 'number' ? q.unlock_order : -1;
        if (uo < 0 && global.Subjects && typeof Subjects.questionUnlockInfo === 'function') {
          uo = Subjects.questionUnlockInfo(sid, q, { mode: 'curriculum', maxOrder: opts.chapterMaxOrder, posMap: opts.posMap }).unlockOrder;
        }
        if (uo > opts.chapterMaxOrder) {
          if (stats) stats.filteredOut += 1;
          return false;
        }
      }
      return true;
    }
    function push(q) {
      if (!q || !q.id || !q.knowledge_id) return;
      if (seenIds[q.id]) return;
      if (q.qbank_ref && seenQbRefs[q.qbank_ref]) return;
      if (q.sourceKind === 'qbank5' && seenQbRefs[q.id]) return;
      if (!passesUnlock(q)) return;
      if (out.some(function (x) { return E.same(x, q); })) return;
      seenIds[q.id] = true;
      if (q.qbank_ref) seenQbRefs[q.qbank_ref] = true;
      if (q.sourceKind === 'qbank5') seenQbRefs[q.id] = true;
      out.push(q);
    }
    var idx = (global.Subjects.newQuestionPool && Subjects.newQuestionPool(sid, kid)) || [];
    idx.forEach(function (q) { if (q.role !== 'retest') push(tagLesson(q)); });
    idx.forEach(function (q) { if (q.role === 'retest') push(tagLesson(q)); });
    // 真题储备库：先取主知识点命中题；在非单知识点真题模式下，额外纳入以本课为最终解锁点的跨点综合真题
    if (global.QBank5) {
      QBank5.byKnowledge(sid, kid).forEach(function (q) { if (q.knowledge_id === kid) push(fromBank(q)); });
      if (opts.includeByUnlock && typeof QBank5.byUnlock === 'function') {
        QBank5.byUnlock(sid, kid).forEach(function (q) { push(fromBank(q)); });
      }
    }
    // 静态编排跨点综合池：以本知识点为 unlock_kid 的已迁移综合题（qbank_ref 已在真题库中推入时自动去重）
    if (global.Subjects && typeof Subjects.routedQuestionsForUnlock === 'function') {
      Subjects.routedQuestionsForUnlock(sid, kid).forEach(function (q) { push(tagLesson(q)); });
    }
    if (global.Papers && typeof global.Papers.all === 'function') {
      global.Papers.all().forEach(function (paper) {
        if (!paper || paper.subject !== sid) return;
        (paper.questions || []).forEach(function (q) { if (q && q.knowledge_id === kid) push(fromPaper(q, paper)); });
      });
    }
    return out;
  }

  /* 此前曝光判定：Legacy 容器（E.seen）+ Schema4 attempts[] + 其它综合测运行。
     与 7c 掌握度地图同口径——曝光 / 提示 / 重测后的作答不算首次独立证据。 */
  function priorExposure(q, ignoreRunId) {
    if (!q) return false;
    return E.seen(q, ignoreRunId);
  }

  /* 补习换题可行性：与 Remediation.canRetest 同口径（E.pool 里存在不同题）。
     真题储备库默认不接入 E.pool（7a 边界），故只在储备库有题、课程题库缺
     第二题的知识点如实报缺口，不拿无关题凑数。 */
  function variantReady(sid, kid, q, poolCache) {
    var pool;
    if (poolCache) {
      if (!Object.prototype.hasOwnProperty.call(poolCache, kid)) {
        poolCache[kid] = E.pool(sid, kid) || [];
      }
      pool = poolCache[kid];
    } else {
      pool = E.pool(sid, kid) || [];
    }
    return pool.some(function (x) { return !E.same(x, q); });
  }

  function sourceRank(q) {
    return q.sourceKind === 'lesson' ? 0 : q.sourceKind === 'routed' ? 1 : q.sourceKind === 'qbank5' ? 2 : 3;
  }
  function isMultiTag(q) {
    var tested = q && (q.tested_knowledge_ids || q.knowledge_ids);
    return !!(q && (q.sourceKind === 'routed' || (Array.isArray(tested) && tested.length > 1)));
  }
  function compareCandidates(a, b, priorOf) {
    var isPrior = priorOf || priorExposure;
    var fa = isPrior(a) ? 1 : 0, fb = isPrior(b) ? 1 : 0;
    if (fa !== fb) return fa - fb;                 // 未曝光优先（首答证据价值更高）
    if (sourceRank(a) !== sourceRank(b)) return sourceRank(a) - sourceRank(b);
    var ra = a.role === 'retest' ? 1 : 0, rb = b.role === 'retest' ? 1 : 0;
    if (ra !== rb) return ra - rb;                 // 必做在前，重测在后
    var oa = a.origin === 'sourced' ? 0 : 1, ob = b.origin === 'sourced' ? 0 : 1;
    if (oa !== ob) return oa - ob;                 // 同来源内真题优先
    return String(a.id).localeCompare(String(b.id));
  }
  function compareUnlockedCandidates(a, b, priorOf) {
    var isPrior = priorOf || priorExposure;
    var fa = isPrior(a) ? 1 : 0, fb = isPrior(b) ? 1 : 0;
    if (fa !== fb) return fa - fb;                 // 未曝光优先
    var ma = isMultiTag(a) ? 0 : 1, mb = isMultiTag(b) ? 0 : 1;
    if (ma !== mb) return ma - mb;                 // 已解锁跨点综合题优先
    var rankMap = { routed: 0, qbank5: 1, lesson: 2, paper: 3 };
    var sa = rankMap[a.sourceKind] != null ? rankMap[a.sourceKind] : 9;
    var sb = rankMap[b.sourceKind] != null ? rankMap[b.sourceKind] : 9;
    if (sa !== sb) return sa - sb;
    var oa = a.origin === 'sourced' ? 0 : 1, ob = b.origin === 'sourced' ? 0 : 1;
    if (oa !== ob) return oa - ob;
    return String(a.id).localeCompare(String(b.id));
  }

  /* ---------------- 组卷（纯函数，不写存储） ---------------- */
  function assemble(sid, chapterId, opts) {
    opts = opts || {};
    var cfg = config();
    var mode = opts.mode === 'mock' ? 'mock' : opts.mode === 'real' ? 'real' : opts.mode === 'unlocked' ? 'unlocked' : 'topic';
    var onlyLearned = mode === 'unlocked' ? true : !!opts.onlyLearned;
    var learnedSet = (global.Subjects && typeof Subjects.learnedKnowledgeSet === 'function')
      ? Subjects.learnedKnowledgeSet(sid)
      : {};
    var learnedCount = Object.keys(learnedSet).length;
    var order = (global.Subjects && typeof Subjects.curriculumOrder === 'function') ? Subjects.curriculumOrder(sid) : [];
    var posMap = Object.create(null);
    for (var oi = 0; oi < order.length; oi++) posMap[order[oi]] = oi;
    var allowedSet = Object.create(null);
    Object.keys(learnedSet).forEach(function (k) { if (learnedSet[k]) allowedSet[k] = true; });
    var synthInfo = (global.Subjects && typeof Subjects.unlockedSynthesisPool === 'function')
      ? Subjects.unlockedSynthesisPool(sid, { learnedSet: learnedSet, maxMissing: 3, posMap: posMap })
      : { unlocked: [], locked: [], nearLocked: [], learnedCount: learnedCount };
    var chapters = (global.Subjects.chapters && Subjects.chapters(sid)) || [];
    var ch = null;
    chapters.forEach(function (c) { if (String(c.id) === String(chapterId)) ch = c; });
    var kids = [], chapterTitle = '', chapterMaxOrder = -1;

    function buildUnlockMeta(filteredOut) {
      return {
        onlyLearned: onlyLearned,
        filteredOut: filteredOut || 0,
        chapterMaxOrder: chapterMaxOrder,
        learnedCount: learnedCount,
        unlockedSynthesisCount: (synthInfo.unlocked || []).length,
        nearLocked: (synthInfo.nearLocked || []).slice(0, 6).map(function (item) {
          return {
            id: item.question.id,
            stem: String(item.question.stem || item.question.prompt || '').slice(0, 64),
            sourceKind: item.sourceKind,
            source: item.question.source || '',
            tested: item.progress.tested.slice(),
            missing: item.progress.missing.slice(),
            learnedCount: item.progress.learnedCount,
            total: item.progress.total,
            unlockKid: item.progress.unlockKid
          };
        })
      };
    }

    if (mode === 'unlocked') {
      order.forEach(function (k) { if (learnedSet[k] && kids.indexOf(k) < 0) kids.push(k); });
      Object.keys(learnedSet).forEach(function (k) { if (learnedSet[k] && kids.indexOf(k) < 0) kids.push(k); });
      chapterTitle = '已学课程动态解锁（' + kids.length + ' 课）';
      if (!kids.length) {
        return {
          ok: false,
          reason: '本学科还没有已完成的课程；先完成至少 1 门课后，这里会自动按你的进度解锁对应题目与跨点综合题。',
          questions: [], gaps: [], coverage: null,
          sources: { lesson: 0, routed: 0, qbank5: 0, paper: 0 },
          mode: mode, chapterId: '', chapterTitle: chapterTitle, subject: sid,
          unlockMeta: buildUnlockMeta(0)
        };
      }
    } else if (mode === 'real' && opts.kid) {
      kids = [String(opts.kid)];
      chapterTitle = ((global.Subjects.card(sid, opts.kid) || {}).nameCn) || String(opts.kid);
      var scopeKids = [];
      if (ch) {
        (ch.sections || []).forEach(function (sec) {
          (sec.lessonIds || []).forEach(function (k) { if (scopeKids.indexOf(String(k)) < 0) scopeKids.push(String(k)); });
        });
      }
      if (!scopeKids.length) scopeKids = kids;
      scopeKids.forEach(function (k) {
        var pos = posMap[k] !== undefined ? posMap[k] : -1;
        if (pos > chapterMaxOrder) chapterMaxOrder = pos;
      });
    } else if (ch) {
      chapterTitle = ch.title;
      (ch.sections || []).forEach(function (sec) {
        (sec.lessonIds || []).forEach(function (k) { if (kids.indexOf(String(k)) < 0) kids.push(String(k)); });
      });
      kids.forEach(function (k) {
        var pos = posMap[k] !== undefined ? posMap[k] : -1;
        if (pos > chapterMaxOrder) chapterMaxOrder = pos;
      });
    } else {
      return { ok: false, reason: '请选择一个专题后再组卷。', questions: [], gaps: [], coverage: null, unlockMeta: buildUnlockMeta(0) };
    }

    var filterStats = { filteredOut: 0 };
    var cmp = mode === 'unlocked' ? compareUnlockedCandidates : compareCandidates;
    var poolCache = Object.create(null);
    var priorCache = Object.create(null);
    function getPrior(q) {
      if (!q) return false;
      var k = q.id || q.question_id;
      if (k && Object.prototype.hasOwnProperty.call(priorCache, k)) return priorCache[k];
      var res = priorExposure(q);
      if (k) priorCache[k] = res;
      return res;
    }
    function sortWithPrior(a, b) { return cmp(a, b, getPrior); }
    var candOpts = {
      mode: mode,
      kid: opts.kid ? String(opts.kid) : '',
      onlyLearned: onlyLearned,
      learnedSet: learnedSet,
      allowedSet: allowedSet,
      posMap: posMap,
      chapterMaxOrder: mode === 'unlocked' ? -1 : chapterMaxOrder,
      includeByUnlock: !(mode === 'real' && opts.kid),
      stats: filterStats
    };
    var eligible = [], gaps = [];
    kids.forEach(function (kid) {
      var name = ((global.Subjects.card(sid, kid) || {}).nameCn) || kid;
      var list = candidates(sid, kid, candOpts).filter(function (q) { return mode !== 'real' || q.sourceKind === 'qbank5'; });
      if (!list.length) {
        gaps.push({
          kid: kid,
          name: name,
          reason: onlyLearned
            ? '本知识点当前没有已解锁的可自动判分客观题'
            : (mode === 'real' ? '真题储备库暂无本专题范围内不超纲的单选/填空客观题' : '暂无可自动判分的客观题')
        });
        return;
      }
      var readyList = list.filter(function (q) { return variantReady(sid, q.knowledge_id || kid, q, poolCache); });
      if (!readyList.length) {
        gaps.push({ kid: kid, name: name, reason: '课程题库缺第二道不同的练习题，错题无法换题复测' });
        return;
      }
      readyList.forEach(function (q) { getPrior(q); });
      eligible.push({ kid: kid, name: name, list: readyList.sort(sortWithPrior) });
    });
    if (mode === 'unlocked') {
      eligible.sort(function (a, b) {
        var am = a.list.some(isMultiTag) ? 0 : 1, bm = b.list.some(isMultiTag) ? 0 : 1;
        return am - bm;
      });
    }
    var count = clamp(Math.round(num(opts.count, mode === 'mock' ? cfg.mockCount : cfg.count)),
      mode === 'mock' ? BOUNDS.mockCount[0] : BOUNDS.count[0],
      mode === 'mock' ? BOUNDS.mockCount[1] : BOUNDS.count[1]);
    /* 轮转取题：先每个知识点各取一道（覆盖率优先），再逐轮加深。全局按 ID 去重。 */
    var picked = [], pickedIds = {};
    while (picked.length < count) {
      var progressed = false;
      for (var i = 0; i < eligible.length && picked.length < count; i++) {
        var q = eligible[i].list.shift();
        if (!q || pickedIds[q.id]) continue;
        pickedIds[q.id] = true;
        picked.push(q);
        progressed = true;
      }
      if (!progressed) break;
    }
    var coveredKids = [];
    picked.forEach(function (q) {
      var ck = kids.indexOf(q.knowledge_id) >= 0 ? q.knowledge_id
        : (q.unlock_kid && kids.indexOf(q.unlock_kid) >= 0 ? q.unlock_kid : q.knowledge_id);
      if (ck && coveredKids.indexOf(ck) < 0) coveredKids.push(ck);
    });
    var ratio = kids.length ? coveredKids.length / kids.length : 0;
    var sources = { lesson: 0, routed: 0, qbank5: 0, paper: 0 };
    picked.forEach(function (q) { sources[q.sourceKind] = (sources[q.sourceKind] || 0) + 1; });
    var coverage = { total: kids.length, eligible: eligible.length, covered: coveredKids.length,
      ratio: Math.round(ratio * 100) / 100, target: cfg.coverageTarget, met: ratio >= cfg.coverageTarget };
    var unlockMeta = buildUnlockMeta(filterStats.filteredOut);
    if (!picked.length) {
      return { ok: false, reason: onlyLearned
          ? '当前范围内没有满足「已学解锁」且可自动判分、能换题复测的客观题；可以先学完相关课程或关闭「仅出已学课程解锁题」。'
          : '本专题没有可自动判分且能换题复测的客观题；缺口见下方列表，不拿无关题凑数。',
        questions: [], gaps: gaps, coverage: coverage, sources: sources, unlockMeta: unlockMeta,
        mode: mode, chapterId: mode === 'unlocked' ? '' : String(chapterId || ''), chapterTitle: chapterTitle, subject: sid };
    }
    return { ok: true, questions: picked, gaps: gaps, coverage: coverage, sources: sources, unlockMeta: unlockMeta,
      mode: mode, chapterId: mode === 'unlocked' ? '' : String(chapterId || ''), chapterTitle: chapterTitle, subject: sid, count: count };
  }

  /* ---------------- 运行生命周期 ---------------- */
  function get(id) { return state().attempts[id] || null; }
  function runs(sid) {
    return Object.values(state().attempts)
      .filter(function (r) { return !sid || r.subject === sid; })
      .sort(function (a, b) { return String(b.startedAt).localeCompare(String(a.startedAt)); });
  }
  function titleOf(sid, mode, chapterTitle) {
    var name = (global.Subjects.registry[sid] || {}).name || sid;
    var label = mode === 'mock' ? '限时模拟' : mode === 'real' ? '真题练习' : mode === 'unlocked' ? '已学动态解锁测' : '专题综合测';
    return name + ' · ' + label + ' · ' + chapterTitle;
  }
  function start(sid, chapterId, opts) {
    opts = opts || {};
    var a = assemble(sid, chapterId, opts);
    if (!a.ok) return a;
    var mode = a.mode, kid = opts.kid ? String(opts.kid) : '';
    var effChapter = mode === 'unlocked' ? '' : String(chapterId || '');
    var onlyLearnedFlag = mode === 'unlocked' ? true : !!opts.onlyLearned;
    var existing = Object.values(state().attempts).find(function (r) {
      return !r.submittedAt && r.subject === sid && r.kind === mode &&
        r.chapterId === effChapter && (r.kid || '') === kid && !!r.onlyLearned === onlyLearnedFlag;
    });
    if (existing) return { ok: true, run: existing, resumed: true };
    var cfg = config();
    var minutes = mode === 'mock' ? clamp(Math.round(num(opts.minutes, cfg.mockMinutes)), BOUNDS.mockMinutes[0], BOUNDS.mockMinutes[1]) : 0;
    return Store.transaction(function () {
      var now = new Date().toISOString();
      var run = {
        id: Store.uid('TOPIC'), kind: mode, subject: sid, chapterId: effChapter, kid: kid, onlyLearned: onlyLearnedFlag,
        title: titleOf(sid, mode, a.chapterTitle), startedAt: now, submittedAt: '',
        questions: E.clone(a.questions), drafts: {}, responses: {}, marked: {}, fresh: {},
        reflection: '', coverage: a.coverage, gaps: a.gaps, sources: a.sources,
        minutes: minutes, deadline: minutes ? new Date(Date.parse(now) + minutes * 60000).toISOString() : '',
        elapsedMinutes: 0, autoSubmitted: false
      };
      run.questions.forEach(function (q) { run.fresh[q.id] = !priorExposure(q); });
      state().attempts[run.id] = run;
      return { ok: true, run: run };
    });
  }
  function recordAttempt(run, q, r, now) {
    if (typeof r.correct !== 'boolean') return;   // 跳过 / 无效作答不产生客观证据（B2）
    var s = Store.get();
    if (!Array.isArray(s.attempts)) s.attempts = [];
    s.attempts.push({
      questionId: q.id, question_id: q.id, knowledgeId: q.knowledge_id, knowledge_id: q.knowledge_id,
      subject: run.subject, answer: r.value, correct: r.correct, independent: !!r.independent, at: now
    });
  }
  function ensureRemedy(run, q) {
    if (!global.Remediation) return;
    Remediation.ensure('topic:' + run.id + ':' + q.id, run.subject, q,
      { kind: 'topicTest', attempt: run.id, title: run.title });
  }
  function settle(run, now, auto) {
    var score = 0, total = 0;
    run.questions.forEach(function (q) {
      var r = run.responses[q.id];
      if (r && typeof r.correct === 'boolean') { total += 1; if (r.correct) score += 1; }
    });
    run.objectiveScore = score;
    run.objectiveTotal = total;
    run.submittedAt = now;
    run.elapsedMinutes = Math.max(1, Math.round((Date.parse(now) - Date.parse(run.startedAt)) / 60000));
    run.autoSubmitted = !!auto;
  }
  /* 草稿保存：综合测 / 真题练习用于跨刷新保留选择；限时模拟交卷前统一判分。 */
  function draft(runId, qid, value) {
    var run = get(runId);
    if (!run || run.submittedAt) return { ok: false, reason: '本次测试已结算或不存在。' };
    if (!run.questions.some(function (q) { return q.id === qid; })) return { ok: false, reason: '题目不在本次测试中。' };
    run.drafts[qid] = String(value == null ? '' : value);
    Store.save();
    return { ok: true };
  }
  function mark(runId, qid) {
    var run = get(runId);
    if (!run || run.submittedAt) return { ok: false, reason: '本次测试已结算或不存在。' };
    return Store.transaction(function () {
      if (run.marked[qid]) delete run.marked[qid]; else run.marked[qid] = true;
      return { ok: true, marked: !!run.marked[qid] };
    });
  }
  /* 逐题即时判分（专题综合测 / 真题练习）：先答后看解析，首答即独立证据。 */
  function answer(runId, qid, value) {
    var run = get(runId);
    if (!run) return { ok: false, reason: '测试记录不存在。' };
    if (run.submittedAt) return { ok: false, reason: '本次测试已结算。' };
    if (run.kind === 'mock') return { ok: false, reason: '限时模拟请在交卷时统一判分。' };
    var q = run.questions.find(function (x) { return x.id === qid; });
    if (!q) return { ok: false, reason: '题目不在本次测试中。' };
    if (run.responses[qid]) return { ok: true, already: true, response: run.responses[qid] };
    var g = E.grade(q, value);
    if (!g.ok) return { ok: false, reason: g.reason || '请先作答。' };
    return Store.transaction(function () {
      var now = new Date().toISOString();
      var independent = !!run.fresh[qid] && !priorExposure(q, runId);
      var r = { value: String(value).trim(), correct: g.correct, independent: independent, at: now };
      run.responses[qid] = r;
      delete run.drafts[qid];
      recordAttempt(run, q, r, now);
      if (g.correct === false) ensureRemedy(run, q);
      if (run.questions.every(function (x) { return run.responses[x.id]; })) settle(run, now, false);
      return { ok: true, response: r, run: run };
    });
  }
  /* 交卷结算：限时模拟统一判分（未作答按跳过，不计分也不计证据）；
     综合测 / 真题练习须全部逐题作答后再结算。 */
  function submit(runId, opts) {
    var run = get(runId);
    if (!run) return { ok: false, reason: '测试记录不存在。' };
    if (run.submittedAt) return { ok: true, already: true, run: run };
    if (run.kind === 'mock') {
      return Store.transaction(function () {
        var now = new Date().toISOString();
        run.questions.forEach(function (q) {
          var v = String(run.drafts[q.id] == null ? '' : run.drafts[q.id]).trim();
          var g = v ? E.grade(q, v) : { ok: false };
          if (!g.ok) {
            run.responses[q.id] = { value: v, correct: null, skipped: true, independent: false, at: now };
            return;
          }
          var independent = !!run.fresh[q.id] && !priorExposure(q, runId);
          var r = { value: v, correct: g.correct, independent: independent, at: now };
          run.responses[q.id] = r;
          recordAttempt(run, q, r, now);
          if (g.correct === false) ensureRemedy(run, q);
        });
        settle(run, now, !!(opts && opts.auto));
        return { ok: true, run: run };
      });
    }
    var missing = run.questions.filter(function (q) { return !run.responses[q.id]; });
    if (missing.length) return { ok: false, reason: '还有 ' + missing.length + ' 题未作答；请逐题提交后再结算。' };
    return Store.transaction(function () {
      settle(run, new Date().toISOString(), false);
      return { ok: true, run: run };
    });
  }
  function reflection(runId, text) {
    var run = get(runId);
    if (!run) return { ok: false, reason: '测试记录不存在。' };
    run.reflection = String(text == null ? '' : text);
    Store.save();
    return { ok: true };
  }
  function discard(runId) {
    var run = get(runId);
    if (!run) return { ok: false, reason: '测试记录不存在。' };
    if (run.submittedAt) return { ok: false, reason: '已结算的记录保留为学习历史，不能删除。' };
    return Store.transaction(function () { delete state().attempts[runId]; return { ok: true }; });
  }
  function remainingMs(run) {
    if (!run || run.kind !== 'mock' || !run.deadline || run.submittedAt) return 0;
    var end = Date.parse(run.deadline);
    return isFinite(end) ? Math.max(0, end - Date.now()) : 0;
  }
  function summary(run) {
    var qs = (run && run.questions) || [], rs = (run && run.responses) || {};
    var graded = 0, correct = 0, wrong = 0, skipped = 0, evidence = 0;
    qs.forEach(function (q) {
      var r = rs[q.id];
      if (!r || typeof r.correct !== 'boolean') { skipped += 1; return; }
      graded += 1;
      if (r.correct) correct += 1; else wrong += 1;
      if (r.independent) evidence += 1;
    });
    return { total: qs.length, graded: graded, correct: correct, wrong: wrong, skipped: skipped, evidence: evidence,
      score: correct, totalPoints: graded, accuracy: graded ? Math.round(correct / graded * 100) : null,
      elapsedMinutes: (run && run.elapsedMinutes) || 0, coverage: (run && run.coverage) || null,
      submittedAt: (run && run.submittedAt) || '' };
  }
  /* 供 7c 掌握度地图收集曝光事件：本卷已判分作答的题走 attempts[] 首答口径，
     跳过 / 未答的题保留开卷曝光，使后续别处作答不再算首次独立证据。 */
  function exposureRecords() {
    return Object.values(state().attempts).map(function (r) {
      var exposures = {}, snapshots = {};
      (r.questions || []).forEach(function (q) {
        var resp = r.responses && r.responses[q.id];
        if (resp && typeof resp.correct === 'boolean') return;
        exposures[q.id] = r.startedAt;
        snapshots[q.id] = q;
      });
      return { exposures: exposures, exposureQuestions: snapshots };
    });
  }

  global.TopicTest = {
    DEFAULTS: DEFAULTS, BOUNDS: BOUNDS,
    config: config, saveConfig: saveConfig,
    candidates: candidates, assemble: assemble, priorExposure: priorExposure, variantReady: variantReady,
    state: state, get: get, runs: runs, start: start,
    draft: draft, mark: mark, answer: answer, submit: submit, reflection: reflection, discard: discard,
    remainingMs: remainingMs, summary: summary, exposureRecords: exposureRecords
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = global.TopicTest; }
})(typeof window !== 'undefined' ? window : this);
