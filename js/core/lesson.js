/* ==========================================================================
   lesson.js — Daily Lesson Preparation System（每日课程展开 / AI 备课系统）
   ---------------------------------------------------------------------------
   三层职责严格分离（增量升级，不改动 Master Plan 与 Knowledge Base）：
     Level 1 Master Plan  → WHAT TO LEARN（决定今天学什么，不每天重新生成）
     Level 2 Knowledge Base → SOURCE（长期知识源，本文件只读取不修改）
     Level 3 Daily Lesson  → HOW TO LEARN TODAY（本文件负责生成、保存、追踪）

   ⚠ 运行模式（§22）：
     当前项目是纯静态 HTML/CSS/JS，没有任何网络请求、API Key 或后端。
     因此本文件实现的是 **DEMO MODE**：一个「确定性生成器」——它把 Knowledge Base
     里已经写好的真实教学内容（概念/规则/结构公式/例句与解析/反例/典型错误/
     对比辨析/高考考法）编排成一节可直接学习的课，并据其生成**有确定答案与解析**
     的练习。它不是一个 LLM，不假装能调用 AI。
     LIVE AI MODE 需要后端 + AI API，本文件预留了固定 Prompt 与接口位置，
     绝不在浏览器或 localStorage 中存放 API Key。

   生成器是幂等的：同一 day + 同一 plan version 只生成一次并持久化（§13）。
   ========================================================================== */
(function (global) {
  'use strict';

  var COURSE = global.COURSE;
  var PLANS = global.DAILY_PLANS;
  var DAYS = PLANS.days;

  /* =======================  常量与状态机（§2/§15）  ======================= */
  var STATUS = {
    NOT_PREPARED: 'NOT_PREPARED',
    PREPARING: 'PREPARING',
    READY: 'READY',
    IN_PROGRESS: 'IN_PROGRESS',
    COMPLETED: 'COMPLETED',
    PREPARATION_FAILED: 'PREPARATION_FAILED'
  };
  var STATUS_CN = {
    NOT_PREPARED: '未准备', PREPARING: '正在准备课程…', READY: '已就绪',
    IN_PROGRESS: '学习中', COMPLETED: '已完成', PREPARATION_FAILED: '课程准备失败'
  };
  var STEP_STATUS = { LOCKED: 'LOCKED', READY: 'READY', IN_PROGRESS: 'IN_PROGRESS', COMPLETED: 'COMPLETED' };
  var TASK_STATUS = { NOT_STARTED: 'NOT_STARTED', IN_PROGRESS: 'IN_PROGRESS', COMPLETED: 'COMPLETED' };

  var LESSON_VERSION = '2.0';
  var GENERATOR_ID = 'CONTRACT-SELECTOR-v2';
  var MODE = 'DEMO';          // 'DEMO' | 'LIVE'（LIVE 需后端，未实现）
  var MASTERY_WEIGHT = 0.65;  // 新掌握分 = 旧分×(1-w) + 正确率×100×w

  /* 错误类型：规范分类（§12） → 现有错题库分类的映射 */
  var ERROR_CODES = ['KNOWLEDGE_GAP', 'RULE_CONFUSION', 'CARELESSNESS',
                     'VOCABULARY_UNKNOWN', 'READING_LOGIC', 'TIME_PRESSURE'];
  var ERROR_CODE_TO_TYPE = {
    KNOWLEDGE_GAP: 'Grammar', RULE_CONFUSION: 'Logic', CARELESSNESS: 'Carelessness',
    VOCABULARY_UNKNOWN: 'Vocabulary', READING_LOGIC: 'Reading', TIME_PRESSURE: 'TimeManagement'
  };

  /* =======================  固定 Daily Lesson Generator 规格（§18）  =======================
     若将来接入 AI，直接使用这段固定 Prompt 与这套输出结构，不要临时自由发挥。
     输入：Student Profile / Master Plan / Today Plan / Knowledge Base / Mastery /
           Wrong Questions / Review Queue
     输出：符合 LESSON_SHAPE 的 Daily Lesson JSON
     ==================================================================================== */
  var GENERATOR_SPEC = {
    id: GENERATOR_ID,
    mode: MODE,
    role: '高考英语课程设计师 + 学习规划师',
    hardRules: [
      '只展开当天 Master Plan 已有的任务，不得新增、删除或重排课程单元。',
      '禁止修改 Master Plan 版本；禁止重新生成未来多天的课程。',
      '禁止输出「阅读教材」「自行学习」「自行查找资料」这类空泛指令。',
      '每个 step 必须有可执行 instruction 与可直接阅读的 content。',
      '每道练习题必须有确定答案与解析；无答案的题不得进入课程。',
      '缺少真实材料（听力音频、阅读原文）时必须显式标记 TRANSCRIPT_MODE / USER_PAPER，不得伪装。',
      '内容量必须服从时间预算：core 步骤合计 ≤ 任务预计分钟数，其余标为 optional。',
      '不得编造真题年份、题号、官方政策或词频数据。'
    ],
    outputShape: 'LESSON_SHAPE（见本文件 buildLesson 返回结构）',
    prompt: [
      '你是高考英语课程设计师。请把当天 Master Plan 中的每个任务展开成一节可以直接学习的课程。',
      '输入：学生档案、Master Plan、当天 Daily Plan、Knowledge Base 指定 Knowledge ID 的卡片、',
      '      当前掌握分、错题记录、复习队列。',
      '要求：①先讲概念与规则 ②给结构公式 ③逐句分析例句（原句/翻译/结构/为什么这样用）',
      '      ④给对比辨析 ⑤列常见错误 ⑥说明高考怎么考 ⑦生成有答案有解析的练习',
      '      ⑧课末小结与掌握判定。禁止空泛指令，禁止编造，控制时长。',
      '输出：严格 JSON，字段遵循 LESSON_SHAPE。'
    ].join('\n')
  };

  /* =======================  工具  ======================= */
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function round(n) { return Math.round(n); }
  function pct(n) { return Math.round(n * 100); }

  /** 确定性随机（同一天生成的课程内容稳定可复现） */
  function rng(seed) {
    var s = (seed || 1) % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; };
  }
  function shuffle(arr, rand) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function uniq(arr) { return arr.filter(function (v, i) { return v != null && arr.indexOf(v) === i; }); }
  function kbOf(list) { return (list || []).map(function (id) { return Engine.kbGet(id); }).filter(Boolean); }

  /* =======================  知识点掌握分（§11）  ======================= */
  function getMastery(kbId) {
    var S = Store.get();
    return S.kbMastery[kbId] || { score: 0, confidence: 0, attempts: 0, correct: 0, history: [], updatedAt: '' };
  }
  function masteryBand(score) {
    if (score >= 85) return 'MASTERED';
    if (score >= 70) return 'STABLE';
    if (score >= 50) return 'UNSTABLE';
    if (score > 0) return 'WEAK';
    return 'NOT_STARTED';
  }
  function recordMastery(kbId, correct, total, source) {
    var S = Store.get();
    var m = getMastery(kbId);
    var acc = total ? correct / total : 0;
    var before = m.score;
    var score = m.attempts === 0 ? round(acc * 100 * 0.7 + 30 * 0.3)
                                 : round(before * (1 - MASTERY_WEIGHT) + acc * 100 * MASTERY_WEIGHT);
    m.score = clamp(score, 0, 100);
    m.attempts += total;
    m.correct += correct;
    m.confidence = Math.round(Math.min(0.95, m.attempts / 12) * 100) / 100;
    m.history = (m.history || []).concat([{ date: Engine.today().date, acc: Math.round(acc * 100), score: m.score }]).slice(-20);
    m.updatedAt = new Date().toISOString();
    S.kbMastery[kbId] = m;
    Store.save(true);
    return { before: before, after: m.score, acc: acc, confidence: m.confidence };
  }

  /* =======================  题目生成（答案与解析全部取自 KB 原文）  ======================= */
  var qseq = 0;
  function Q(o) { qseq++; return Object.assign({ id: 'q' + qseq, source: '' }, o); }

  /** 正例 / 反例 二选一：KB 已明确标注哪一句是反例 */
  function qPosNeg(e, i, rand) {
    var pos = (e.positives || [])[i], neg = (e.negatives || [])[i];
    if (!pos || !neg || pos === neg) return null;
    var opts = shuffle([pos, neg], rand);
    return Q({
      type: 'mcq', knowledge_id: e.id, source: 'KB:' + e.id + '.positives/negatives',
      prompt: '下列两句中，哪一句是正确的？',
      options: opts, answer: pos,
      explain: '正确：' + pos + '\n错误：' + neg + '（' + (e.what || '') + '）\n规则：' + (e.rules || []).slice(0, 2).join('；'),
      error_code: 'RULE_CONFUSION'
    });
  }

  /** 典型错误「错误 → 改正」：KB 原文，答案唯一 */
  function qTypicalError(e, i) {
    var item = (e.typicalErrors || [])[i];
    if (!item) return null;
    if (item.indexOf('→') < 0) return null;
    var parts = item.split('→');
    var wrong = parts[0].replace(/[。\s]+$/, '').trim();
    var right = parts.slice(1).join('→').split('（')[0].replace(/[。\s]+$/, '').trim();
    if (!wrong || !right || wrong === right) return null;
    return Q({
      type: 'fill', knowledge_id: e.id, source: 'KB:' + e.id + '.typicalErrors',
      prompt: '改正下面这个句子（只填改正后的完整句子）：\n' + wrong,
      answer: right, accepted: [right],
      explain: '正确形式：' + right + '\n依据：' + (e.what || '') +
               ((e.rules || []).length ? '\n规则：' + e.rules.slice(0, 2).join('；') : ''),
      error_code: 'KNOWLEDGE_GAP'
    });
  }

  /** 与相似知识点的区别：正确项取自本卡片 vsSimilar，干扰项取自其他卡片的差异描述 */
  function qVsSimilar(e, all, rand) {
    var vs = (e.vsSimilar || [])[0];
    if (!vs || !vs.diff) return null;
    var pool = [];
    for (var i = 0; i < all.length && pool.length < 12; i++) {
      if (all[i].id === e.id) continue;
      var d = (all[i].vsSimilar || [])[0];
      if (d && d.diff && d.diff !== vs.diff) pool.push(d.diff);
    }
    if (pool.length < 2) return null;
    var opts = shuffle([vs.diff].concat(shuffle(pool, rand).slice(0, 3)), rand);
    return Q({
      type: 'mcq', knowledge_id: e.id, source: 'KB:' + e.id + '.vsSimilar',
      prompt: '关于「' + e.nameCn + '」与「' + vs.name + '」的区别，下列说法正确的是？',
      options: opts, answer: vs.diff,
      explain: vs.name + ' 与 ' + e.nameCn + '：' + vs.diff + '\n核心规则：' + (e.rules || []).slice(0, 2).join('；'),
      error_code: 'RULE_CONFUSION'
    });
  }

  /** 例句分析：正确项取自该例句自身 analysis，干扰项取自同卡片其他例句的分析 */
  function qExampleAnalysis(e, rand) {
    var exs = (e.examples || []).filter(function (x) { return x.en && x.analysis; });
    if (exs.length < 2) return null;
    var target = exs[0];
    var pool = exs.slice(1).map(function (x) { return x.analysis; });
    if (pool.length < 1) return null;
    var extra = [];
    var others = Engine.kbAll();
    for (var i = 0; i < others.length && extra.length < 3; i++) {
      var o = others[i];
      if (o.id === e.id) continue;
      var ox = (o.examples || []).filter(function (x) { return x.analysis && x.analysis !== target.analysis; })[0];
      if (ox) extra.push(ox.analysis);
    }
    var opts = shuffle([target.analysis].concat(pool, extra).slice(0, 4), rand);
    if (opts.length < 3) return null;
    var r = rng(3);
    return Q({
      type: 'mcq', knowledge_id: e.id, source: 'KB:' + e.id + '.examples',
      prompt: '读下面的句子，选出正确的分析：\n' + target.en,
      options: opts, answer: target.analysis,
      explain: '原句：' + target.en + '\n翻译：' + (target.zh || '') + '\n分析：' + target.analysis,
      error_code: 'RULE_CONFUSION'
    });
  }

  /** 词汇：语境辨词（把例句中的目标词挖空，选项为真实词条） */
  function qWordInContext(v, allVocab, rand) {
    var word = String(v.word || '').trim();
    if (!/^[a-zA-Z-]+$/.test(word)) return null;                 // 只处理单词型词条
    var ex = (v.examples || [])[0];
    if (!ex || !ex.en) return null;
    var re = new RegExp('\\b' + word.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + '\\w*\\b', 'i');
    if (!re.test(ex.en)) return null;
    var gapped = ex.en.replace(re, '____');
    var distract = shuffle(allVocab.filter(function (x) {
      return x.id !== v.id && /^[a-zA-Z-]+$/.test(String(x.word || '').trim()) &&
             String(x.word).toLowerCase() !== word.toLowerCase() && !re.test(String(x.examples && x.examples[0] && x.examples[0].en || ''));
    }), rand).slice(0, 3).map(function (x) { return x.word; });
    if (distract.length < 2) return null;
    return Q({
      type: 'mcq', knowledge_id: v.id, source: 'KB:' + v.id + '.examples',
      prompt: '选择最恰当的词填入空白：\n' + gapped,
      options: shuffle([word].concat(distract), rand), answer: word,
      explain: '答案：' + word + '（' + (v.pos || '') + ' ' + (v.meaningCn || '') + '）\n' +
               '完整例句：' + ex.en + '\n' + (ex.zh ? '翻译：' + ex.zh + '\n' : '') + '分析：' + (ex.analysis || ''),
      error_code: 'VOCABULARY_UNKNOWN'
    });
  }

  /** 词汇：释义识别 */
  function qMeaning(v, allVocab, rand) {
    if (!/^[a-zA-Z-]+$/.test(String(v.word || '').trim())) return null;
    var ans = v.examMeaning || v.meaningCn;
    if (!ans) return null;
    var others = allVocab.filter(function (x) { return x.id !== v.id; })
      .map(function (x) { return x.examMeaning || x.meaningCn; })
      .filter(function (m) { return m && m !== ans; });
    var opts = shuffle(uniq([ans].concat(shuffle(others, rand).slice(0, 3))), rand);
    if (opts.length < 3) return null;
    return Q({
      type: 'mcq', knowledge_id: v.id, source: 'KB:' + v.id + '.examMeaning',
      prompt: '「' + v.word + '」' + (v.phonetic ? ' ' + v.phonetic : '') + ' 在高考中的常见意思是？',
      options: opts, answer: ans,
      explain: v.word + '（' + (v.pos || '') + '）：' + (v.meaningCn || '') +
               (v.unfamiliarMeaning ? '\n熟词生义：' + v.unfamiliarMeaning : '') +
               ((v.collocations || []).length ? '\n常见搭配：' + v.collocations.slice(0, 3).join(' / ') : ''),
      error_code: 'VOCABULARY_UNKNOWN'
    });
  }

  /** 词汇：搭配辨析（干扰项为其他词条的真实搭配，不含本词） */
  function qCollocation(v, allVocab, rand) {
    var word = String(v.word || '').trim();
    if (!/^[a-zA-Z-]+$/.test(word)) return null;
    var cols = v.collocations || [];
    if (cols.length < 2) return null;
    var ans = cols[0];
    var pool = [];
    for (var i = 0; i < allVocab.length && pool.length < 10; i++) {
      var o = allVocab[i];
      if (o.id === v.id) continue;
      (o.collocations || []).forEach(function (c) {
        if (c && c.toLowerCase().indexOf(word.toLowerCase()) < 0 && c !== ans) pool.push(c);
      });
    }
    var opts = shuffle(uniq([ans]).concat(shuffle(uniq(pool), rand).slice(0, 3)), rand);
    if (opts.length < 3) return null;
    return Q({
      type: 'mcq', knowledge_id: v.id, source: 'KB:' + v.id + '.collocations',
      prompt: '下列哪个是「' + word + '」的常见搭配？',
      options: opts, answer: ans,
      explain: word + ' 的常见搭配：' + cols.join(' / ') +
               ((v.phrases || []).length ? '\n固定短语：' + v.phrases.join(' / ') : '') +
               '\n其他选项是别的词的搭配，注意不要混用。',
      error_code: 'VOCABULARY_UNKNOWN'
    });
  }

  /** 按任务类型与时间预算装配题目（§6 每题必有答案与解析） */
  function buildQuiz(e, type, all, allVocab, budget, rand) {
    var items = [];
    var want = clamp(Math.round(budget / 2.5), 3, 8);      // 约 2.5 分钟/题
    if (type === 'vocabulary') {
      items = uniq([qMeaning(e, allVocab, rand), qWordInContext(e, allVocab, rand),
                    qCollocation(e, allVocab, rand), qTypicalError(e, 0)]);
    } else {
      items = uniq([qPosNeg(e, 0, rand), qTypicalError(e, 0), qExampleAnalysis(e, rand),
                    qPosNeg(e, 1, rand), qVsSimilar(e, all, rand), qTypicalError(e, 1)]);
    }
    items = items.filter(Boolean).slice(0, want);
    return items;
  }

  /* =======================  content 片段构造器  ======================= */
  function txt(title, body) { return { type: 'text', title: title, body: body }; }
  function list(title, items) { return { type: 'list', title: title, items: items || [] }; }
  function formula(text) { return { type: 'formula', text: text }; }
  function example(x) { return { type: 'example', en: x.en, zh: x.zh, analysis: x.analysis }; }
  function contrast(rows) { return { type: 'contrast', rows: rows || [] }; }
  function table(cols, rows, title) { return { type: 'table', title: title, cols: cols, rows: rows }; }
  function note(text, kind) { return { type: 'note', text: text, kind: kind || 'info' }; }
  function gap(text, mode) { return { type: 'gap', text: text, mode: mode }; }

  function step(o) {
    return Object.assign({
      step_id: '', step_type: 'explanation', title: '', instruction: '', content: [],
      estimated_minutes: 3, knowledge_ids: [], completion_condition: 'read',
      tier: 'core', questions: [], response: null, status: STEP_STATUS.READY, result: null
    }, o);
  }

  /** 保证练习类步骤一定有题：为空时用该知识点生成兜底题（修复空练习缺陷） */
  function ensureQs(list, entry, rand, all) {
    var out = (list || []).filter(Boolean);
    if (out.length) return out;
    if (!entry) return out;
    return [qPosNeg(entry, 0, rand), qExampleAnalysis(entry, rand), qTypicalError(entry, 0)].filter(Boolean);
  }

  /* =======================  Lesson 模板（§5 每种任务类型不同模板）  ======================= */

  /** A. Grammar Lesson（§5A 十四个部分） */
  function tplGrammar(entry, ctx) {
    var steps = [], all = ctx.all, rand = ctx.rand;
    var prereqRows = (entry.prereq || []).map(function (p) {
      var pe = Engine.kbGet(p), m = getMastery(p);
      return (pe ? p + ' ' + pe.nameCn : p) + '（掌握分 ' + m.score + '，' + masteryBand(m.score) + '）';
    });
    if (!prereqRows.length) prereqRows = ['无前置知识，可直接开始'];
    steps.push(step({
      step_id: ctx.sid(1), step_type: 'goal', title: '今天学什么 · 目标与前置检查',
      instruction: '先花 1 分钟明确今天的目标，并检查前置知识是否够用。',
      estimated_minutes: 2, knowledge_ids: [entry.id], completion_condition: 'read',
      content: [
        txt('今日目标', entry.nameCn + '：' + (entry.what || '')),
        txt('为什么重要', entry.why || ''),
        list('前置知识', prereqRows),
        list('使用条件 / 识别条件', entry.conditions || [])
      ]
    }));
    steps.push(step({
      step_id: ctx.sid(2), step_type: 'explanation', title: '概念讲解',
      instruction: '读一遍概念，合上页面用自己的话说一遍。',
      estimated_minutes: ctx.min(6), knowledge_ids: [entry.id], completion_condition: 'read',
      content: [txt('核心概念', entry.what || ''), txt('为什么是高考重点', entry.why || '')]
    }));
    steps.push(step({
      step_id: ctx.sid(3), step_type: 'rule', title: '核心规则',
      instruction: '逐条读规则，每条在心里配一个例句。',
      estimated_minutes: ctx.min(6), knowledge_ids: [entry.id], completion_condition: 'read',
      content: [list('规则', entry.rules || []), list('使用条件', entry.conditions || [])]
    }));
    steps.push(step({
      step_id: ctx.sid(4), step_type: 'structure', title: '结构公式与正例',
      instruction: '记住结构公式，再用正例验证公式。',
      estimated_minutes: ctx.min(5), knowledge_ids: [entry.id], completion_condition: 'read',
      content: [formula(entry.formula || '（本知识点无固定公式，按规则判断）'),
                list('正例（正确用法）', entry.positives || []),
                list('反例（错误用法）', entry.negatives || [])]
    }));
    steps.push(step({
      step_id: ctx.sid(5), step_type: 'example', title: '例句逐句分析',
      instruction: '每句先自己分析一遍再看解析，对比差异。',
      estimated_minutes: ctx.min(8), knowledge_ids: [entry.id], completion_condition: 'read',
      content: (entry.examples || []).map(example)
    }));
    steps.push(step({
      step_id: ctx.sid(6), step_type: 'contrast', title: '对比辨析',
      instruction: '搞清容易混的两个知识点，用一个检验办法区分。', tier: 'optional',
      estimated_minutes: 4, knowledge_ids: [entry.id], completion_condition: 'read',
      content: [contrast((entry.vsSimilar || []).map(function (v) { return { name: v.name, diff: v.diff }; }))]
    }));
    steps.push(step({
      step_id: ctx.sid(7), step_type: 'errors', title: '常见错误',
      instruction: '这些是中国学生最常犯的错，读完立刻回想自己有没有犯过。',
      estimated_minutes: ctx.min(5), knowledge_ids: [entry.id], completion_condition: 'read',
      content: [list('典型错误（错误 → 改正）', entry.typicalErrors || []),
                list('易错点', entry.pitfalls || [])]
    }));
    steps.push(step({
      step_id: ctx.sid(8), step_type: 'exam', title: '高考怎么考',
      instruction: '明确这个知识点在卷面上的出现方式与命题陷阱。', tier: 'optional',
      estimated_minutes: 4, knowledge_ids: [entry.id], completion_condition: 'read',
      content: [list('高考常见考法', entry.examHow || []), list('高考常见陷阱', entry.examTraps || [])]
    }));

    /* 练习：导练 → 独立练 → 小测，全部有答案与解析 */
    var qs = ensureQs(buildQuiz(entry, 'grammar', all, ctx.allVocab, 18, rand), entry, rand, all);
    var qi = 0;
    // 按步骤均分，保证「引导练习 / 独立练习 / Mini Quiz」每一步都至少 1 题
    function take(n) {
      var out = [];
      for (var k = 0; k < n; k++) {
        if (!qs.length) break;
        out.push(qs[qi % qs.length]);      // 题量不足时循环复用，避免出现空练习
        qi++;
      }
      return out;
    }
    steps.push(step({
      step_id: ctx.sid(9), step_type: 'guided_practice', title: '引导练习',
      instruction: '前两题看着上面的规则做，做完立刻看解析。',
      estimated_minutes: ctx.min(5), knowledge_ids: [entry.id],
      completion_condition: 'all_questions_answered', questions: take(2)
    }));
    steps.push(step({
      step_id: ctx.sid(10), step_type: 'practice', title: '独立练习',
      instruction: '不看规则独立完成，错题会自动进入错题本与复习队列。',
      estimated_minutes: ctx.min(6), knowledge_ids: [entry.id],
      completion_condition: 'all_questions_answered', questions: take(2)
    }));
    steps.push(step({
      step_id: ctx.sid(11), step_type: 'quiz', title: 'Mini Quiz（课末小测）',
      instruction: '闭卷完成，正确率将用于更新本知识点的掌握分。',
      estimated_minutes: ctx.min(5), knowledge_ids: [entry.id],
      completion_condition: 'all_questions_answered', questions: take(6)
    }));
    steps.push(step({
      step_id: ctx.sid(12), step_type: 'summary', title: '小结与掌握判定',
      instruction: '读小结，核对掌握标准，再点完成。',
      estimated_minutes: 3, knowledge_ids: [entry.id], completion_condition: 'self_check',
      content: [list('今日核心', (entry.rules || []).slice(0, 3)),
                formula(entry.formula || ''),
                txt('掌握标准', entry.mastery || ''),
                txt('复习规则', entry.reviewRule || '')]
    }));
    return steps;
  }

  /** B. Vocabulary Lesson（§5B：必须给出具体单词与每个词的字段） */
  function tplVocabulary(entries, ctx) {
    var steps = [], allVocab = ctx.allVocab, rand = ctx.rand;
    var words = entries.filter(function (e) { return /^[a-zA-Z-]+$/.test(String(e.word || '').trim()); });
    var listed = entries.filter(function (e) { return words.indexOf(e) < 0; });
    steps.push(step({
      step_id: ctx.sid(1), step_type: 'goal', title: '今日词汇与范围',
      instruction: '先看清今天精讲哪些词，再开始记。',
      estimated_minutes: 2, knowledge_ids: entries.map(function (e) { return e.id; }),
      completion_condition: 'read',
      content: [
        txt('今日词汇课目标', '精讲 ' + words.length + ' 个词条（词义 + 搭配 + 语境 + 易错），并在语境中会用。'),
        table(['单词', '词性', '核心释义', '重要度'], words.map(function (e) {
          return [e.word, e.pos || '', e.meaningCn || '', e.importance === 'must' ? '★★★' : (e.importance === 'high' ? '★★' : '★')];
        }), '本次精讲词表'),
        listed.length ? gap('另有 ' + listed.length + ' 个「词块/短语类」知识点本次不作为单词精讲，可直接点开卡片查看：' +
          listed.map(function (e) { return e.id; }).join('、'), 'KB_CARD') : null,
        note('词汇量说明：Knowledge Base 已结构化的词条是有限的，本课只精讲其中「属于今天 Unit」的词条。' +
             '其余新词请按你的词表过一遍，并在下面的登记区记录，系统会一并计入今日数据。', 'info')
      ].filter(Boolean)
    }));
    steps.push(step({
      step_id: ctx.sid(2), step_type: 'explanation', title: '词表精讲（逐词）',
      instruction: '每个词按「读音 → 释义 → 搭配 → 例句 → 易错」顺序过一遍。',
      estimated_minutes: ctx.min(10), knowledge_ids: entries.map(function (e) { return e.id; }),
      completion_condition: 'read',
      content: words.map(function (e) {
        return txt(e.word + '  ' + (e.phonetic || '') + '  ' + (e.pos || ''),
          '核心释义：' + (e.meaningCn || '') +
          (e.examMeaning ? '\n高考常见释义：' + e.examMeaning : '') +
          (e.unfamiliarMeaning ? '\n熟词生义：' + e.unfamiliarMeaning : '') +
          ((e.collocations || []).length ? '\n常见搭配：' + e.collocations.join(' / ') : '') +
          ((e.derivatives || []).length ? '\n派生词：' + e.derivatives.join(' / ') : '') +
          ((e.synonyms || []).length ? '\n同义：' + e.synonyms.join(' / ') : '') +
          (e.forms ? '\n词形变化：' + e.forms : '') +
          ((e.examples || [])[0] ? '\n例句：' + e.examples[0].en + '\n翻译：' + (e.examples[0].zh || '') : '') +
          ((e.contexts || []).length ? '\n高考语境：' + e.contexts.join('；') : '') +
          ((e.confusables || []).length ? '\n易混：' + e.confusables.join('；') : ''));
      })
    }));
    var wq = [];
    words.forEach(function (e) { wq.push(qMeaning(e, allVocab, rand)); });
    var wk = [];
    words.forEach(function (e) { wk.push(qWordInContext(e, allVocab, rand)); });
    var wc = [];
    words.forEach(function (e) { wc.push(qCollocation(e, allVocab, rand)); });
    steps.push(step({
      step_id: ctx.sid(3), step_type: 'recognition', title: 'Recognize（认词）',
      instruction: '看到词选释义，检验是否认得。', estimated_minutes: ctx.min(4),
      knowledge_ids: entries.map(function (e) { return e.id; }),
      completion_condition: 'all_questions_answered',
      questions: ensureQs(wq.filter(Boolean).slice(0, 6), entries[0], rand)
    }));
    steps.push(step({
      step_id: ctx.sid(4), step_type: 'recall', title: 'Recall（语境中辨词）',
      instruction: '在句子里选出正确的词，这是高考真实考法。', estimated_minutes: ctx.min(5),
      knowledge_ids: entries.map(function (e) { return e.id; }),
      completion_condition: 'all_questions_answered',
      questions: ensureQs(wk.filter(Boolean).slice(0, 6), entries[0], rand)
    }));
    steps.push(step({
      step_id: ctx.sid(5), step_type: 'collocation', title: 'Collocation（搭配）',
      instruction: '搭配是完形与语法填空的得分点，必须记准。', estimated_minutes: ctx.min(4),
      knowledge_ids: entries.map(function (e) { return e.id; }),
      completion_condition: 'all_questions_answered',
      questions: ensureQs(wc.filter(Boolean).slice(0, 5), entries[0], rand)
    }));
    steps.push(step({
      step_id: ctx.sid(6), step_type: 'quiz', title: 'Mini Test（课末检测）',
      instruction: '闭卷完成，正确率用于更新掌握分。', estimated_minutes: ctx.min(4),
      knowledge_ids: entries.map(function (e) { return e.id; }),
      completion_condition: 'all_questions_answered',
      questions: ensureQs(words.map(function (e) { return qTypicalError(e, 0); }).filter(Boolean).slice(0, 4), entries[0], rand)
    }));
    steps.push(step({
      step_id: ctx.sid(7), step_type: 'summary', title: '小结与自测登记',
      instruction: '填写本次实际记忆的词数，作为今日数据记录下来。',
      estimated_minutes: 2, knowledge_ids: entries.map(function (e) { return e.id; }),
      completion_condition: 'self_check',
      content: [list('今日必须记住', words.map(function (e) { return e.word + ' — ' + (e.examMeaning || e.meaningCn || ''); })),
                gap('未收录进知识库的新词请在此登记（一行一个：单词 / 释义 / 是否记住）', 'WORD_LOG')]
    }));
    return steps;
  }

  /** C. Reading Lesson（§5C：技能讲解 → 示范 → 材料 → 题 → 解析 → 归因） */
  function tplReading(entries, ctx) {
    var e = entries[0] || null;
    if (!e) return [];
    var steps = [];
    steps.push(step({
      step_id: ctx.sid(1), step_type: 'skill', title: '今日阅读技能',
      instruction: '先明确今天练的是哪一种阅读能力，再带着它去读文章。',
      estimated_minutes: ctx.min(8), knowledge_ids: [e.id], completion_condition: 'read',
      content: [txt('技能：' + e.nameCn, e.what || ''), txt('为什么重要', e.why || ''),
                list('判断方法 / 识别条件', e.conditions || []),
                formula(e.formula || ''), list('解题步骤', e.rules || [])]
    }));
    steps.push(step({
      step_id: ctx.sid(2), step_type: 'worked_example', title: '示范例题（老师怎么做）',
      instruction: '看别人怎么做：先看题、再定位、最后比对，关注解题动作。',
      estimated_minutes: ctx.min(8), knowledge_ids: [e.id], completion_condition: 'read',
      content: (e.examples || []).map(example)
    }));
    steps.push(step({
      step_id: ctx.sid(3), step_type: 'practice', title: '篇章实践（用你自己的真题/试卷）',
      instruction: '用你手上的一份真题或试卷，按上面的方法限时做题，然后把结果逐题登记到下面。',
      estimated_minutes: ctx.min(15), knowledge_ids: [e.id], completion_condition: 'self_check',
      content: [
        gap('本系统不含真题原文（禁止编造），因此材料来自你自己的试卷。' +
            '请按「题号 / 我的答案 / 正确答案 / 是否做对 / 错因」逐题登记，系统会自动生成错题记录。',
            'USER_PAPER'),
        list('登记要求', ['题号与你实际做的答案必须如实填写', '错因从下拉里选，不要写「粗心」了事',
                          '做对的题也要登记，用于计算正确率'])
      ],
      questions: [Q({ type: 'reading_log', knowledge_id: e.id, source: 'USER_PAPER',
        prompt: '逐题登记（可直接填写多行）', answer: '', explain: '登记后系统会按错因写入错题本与复习队列。',
        error_code: 'READING_LOGIC' })]
    }));
    steps.push(step({
      step_id: ctx.sid(4), step_type: 'error_analysis', title: '错因归因与结论',
      instruction: '把今天的错误归到具体类型，写出结论句。',
      estimated_minutes: ctx.min(6), knowledge_ids: [e.id], completion_condition: 'self_check',
      content: [list('错误类型对照（§12）', [
                  'KNOWLEDGE_GAP 知识空白：考点没掌握',
                  'RULE_CONFUSION 规则混淆：会但用错方法',
                  'VOCABULARY_UNKNOWN 词汇不认识',
                  'READING_LOGIC 逻辑理解偏差（定位对但推错）',
                  'CARELESSNESS 粗心：看错/抄错',
                  'TIME_PRESSURE 时间压力：来不及']),
                gap('今天最大的问题是什么？下一篇文章要在哪一步改？', 'REFLECTION')]
    }));
    steps.push(step({
      step_id: ctx.sid(5), step_type: 'summary', title: '小结',
      instruction: '核对掌握标准。', estimated_minutes: 2, knowledge_ids: [e.id],
      completion_condition: 'self_check',
      content: [txt('掌握标准', e.mastery || ''), list('高考常见陷阱', e.examTraps || [])]
    }));
    return steps;
  }

  /** D. Cloze / Grammar Filling Lesson */
  function tplClozeLike(entries, ctx, kind) {
    var e = entries[0] || null;
    if (!e) return [];
    var steps = [];
    steps.push(step({
      step_id: ctx.sid(1), step_type: 'explanation', title: '考点讲解',
      instruction: '先读懂这个考点的判断流程，再动笔。',
      estimated_minutes: ctx.min(7), knowledge_ids: [e.id], completion_condition: 'read',
      content: [txt('考点', e.nameCn + '：' + (e.what || '')), formula(e.formula || ''),
                list('判断流程 / 规则', e.rules || []), list('识别条件', e.conditions || [])]
    }));
    steps.push(step({
      step_id: ctx.sid(2), step_type: 'example', title: '例句拆解（含正确答案）',
      instruction: '每句先自己判断该填什么，再看解析验证。',
      estimated_minutes: ctx.min(8), knowledge_ids: [e.id], completion_condition: 'read',
      content: (e.examples || []).map(example)
    }));
    var qs = [];
    var i;
    for (i = 0; i < (e.typicalErrors || []).length; i++) { var q1 = qTypicalError(e, i); if (q1) qs.push(q1); }
    qs.push(qPosNeg(e, 0, ctx.rand));
    qs.push(qExampleAnalysis(e, ctx.rand));
    qs = qs.filter(Boolean);
    steps.push(step({
      step_id: ctx.sid(3), step_type: 'practice', title: (kind === 'filling' ? '逐空判断练习' : '语境选词练习'),
      instruction: '按判断流程做题，每题做完立刻看解析。',
      estimated_minutes: ctx.min(8), knowledge_ids: [e.id],
      completion_condition: 'all_questions_answered', questions: ensureQs(qs.slice(0, 5), e, ctx.rand)
    }));
    steps.push(step({
      step_id: ctx.sid(4), step_type: 'errors', title: '常见陷阱与易错点',
      instruction: '记住命题人怎么设坑。', estimated_minutes: ctx.min(4), knowledge_ids: [e.id],
      completion_condition: 'read',
      content: [list('典型错误', e.typicalErrors || []), list('高考常见陷阱', e.examTraps || []),
                list('易错点', e.pitfalls || [])]
    }));
    steps.push(step({
      step_id: ctx.sid(5), step_type: 'summary', title: '小结与掌握判定',
      instruction: '核对掌握标准。', estimated_minutes: 2, knowledge_ids: [e.id],
      completion_condition: 'self_check',
      content: [formula(e.formula || ''), txt('掌握标准', e.mastery || '')]
    }));
    return steps;
  }

  /** E. Writing Lesson（§5E：明确能力点 + 三级进阶 + 改写/模仿/翻译/应用） */
  function tplWriting(entries, ctx) {
    var e = entries[0] || null;
    if (!e) return [];
    var tiers = e.tiers || { basic: [], qualified: [], excellent: [] };
    var steps = [];
    steps.push(step({
      step_id: ctx.sid(1), step_type: 'goal', title: '今日写作能力点',
      instruction: '先明确今天练的是哪一个具体能力，不是「写一篇作文」。',
      estimated_minutes: ctx.min(5), knowledge_ids: [e.id], completion_condition: 'read',
      content: [txt('能力点：' + e.nameCn, e.what || ''), txt('为什么重要', e.why || ''),
                list('规则', e.rules || [])]
    }));
    steps.push(step({
      step_id: ctx.sid(2), step_type: 'tiers', title: '三级进阶对照（基础 → 合格 → 优秀）',
      instruction: '看清同一句话的三档写法，找出升级差异在哪。',
      estimated_minutes: ctx.min(8), knowledge_ids: [e.id], completion_condition: 'read',
      content: [
        table(['档位', '写法'], [
          ['基础', (tiers.basic || []).join(' ｜ ')],
          ['合格', (tiers.qualified || []).join(' ｜ ')],
          ['优秀', (tiers.excellent || []).join(' ｜ ')]
        ], '同一意思的三档表达'),
        txt('升级要点', (e.rules || []).slice(0, 3).join('；'))
      ]
    }));
    steps.push(step({
      step_id: ctx.sid(3), step_type: 'rewrite', title: '改写训练（基础句 → 升级句）',
      instruction: '把下面的基础句改写成更高级的表达，然后对照参考答案自评。',
      estimated_minutes: ctx.min(10), knowledge_ids: [e.id], completion_condition: 'self_check',
      content: [
        list('待改写的基础句', (tiers.basic || []).length ? tiers.basic :
             (e.examples || []).slice(0, 2).map(function (x) { return x.en; })),
        gap('把改写后的句子写在这里', 'REWRITE'),
        list('参考答案（先写再看）', ['合格：' + (tiers.qualified || []).join('；'),
                                 '优秀：' + (tiers.excellent || []).join('；')]),
        { type: 'rubric', title: '自评标准（评价维度）',
          items: ['是否出现非谓语或从句', '是否使用了高级衔接', '用词是否更精确'] }
      ]
    }));
    steps.push(step({
      step_id: ctx.sid(4), step_type: 'imitation', title: '模仿与翻译训练',
      instruction: '照例句结构仿写，再把中文翻译成英文（用今天的句式）。',
      estimated_minutes: ctx.min(8), knowledge_ids: [e.id], completion_condition: 'self_check',
      content: (e.examples || []).map(example).concat([
        gap('中文句 → 用今天的句式写英文（写在下面）', 'TRANSLATE')
      ])
    }));
    steps.push(step({
      step_id: ctx.sid(5), step_type: 'mini_task', title: 'Mini Writing Task',
      instruction: '用今天的能力点写一小段（3–5 句），写完按自评清单检查。',
      estimated_minutes: ctx.min(10), knowledge_ids: [e.id], completion_condition: 'self_check',
      content: [
        txt('任务要求', (e.examHow || [])[0] || '运用今天的能力点完成一段表达。'),
        gap('你的写作（3–5 句）', 'WRITE'),
        { type: 'rubric', title: '交卷前自查清单 / 评价维度',
          items: ['时态统一', '主谓一致', '无中式英语', '今天的能力点确实用上了', '要点是否齐全'] },
        txt('掌握标准', e.mastery || '')
      ]
    }));
    steps.push(step({
      step_id: ctx.sid(6), step_type: 'quiz', title: '语言点小测',
      instruction: '语法/用词层面客观题，检验能力点是否真的掌握。',
      estimated_minutes: ctx.min(5), knowledge_ids: [e.id],
      completion_condition: 'all_questions_answered',
      questions: buildQuiz(e, 'writing', ctx.all, ctx.allVocab, 10, ctx.rand).slice(0, 3)
    }));
    steps.push(step({
      step_id: ctx.sid(7), step_type: 'summary', title: '小结',
      instruction: '把今天的能力点写进素材本。', estimated_minutes: 2,
      knowledge_ids: [e.id], completion_condition: 'self_check',
      content: [txt('今日必须掌握', e.mastery || ''), list('三级进阶', [
        '基础：' + (tiers.basic || []).join('；'),
        '合格：' + (tiers.qualified || []).join('；'),
        '优秀：' + (tiers.excellent || []).join('；')])]
    }));
    return steps;
  }

  /** F. Listening Lesson（§5F：无真实音频必须显式标记 TRANSCRIPT_MODE） */
  function tplListening(entries, ctx) {
    var e = entries[0] || null;
    if (!e) return [];
    var steps = [];
    steps.push(step({
      step_id: ctx.sid(1), step_type: 'skill', title: '今日听力技能',
      instruction: '先明确今天练的听力技能。', estimated_minutes: ctx.min(6),
      knowledge_ids: [e.id], completion_condition: 'read',
      content: [txt('技能：' + e.nameCn, e.what || ''), list('判断步骤', e.rules || []),
                formula(e.formula || '')]
    }));
    steps.push(step({
      step_id: ctx.sid(2), step_type: 'material', title: '听力材料（文字稿模式）',
      instruction: '本系统没有真实音频，下面是文字稿：请先自己朗读一遍，再遮住中文理解，最后看解析。',
      estimated_minutes: ctx.min(10), knowledge_ids: [e.id], completion_condition: 'read',
      content: [gap('TRANSCRIPT_MODE：当前没有音频文件，以下为文字稿练习。' +
                    '如需真实听力训练，请使用你自己的听力音频/真题录音。', 'TRANSCRIPT_MODE')]
        .concat((e.examples || []).map(function (x) {
          return txt('Transcript', x.en + (x.zh ? '\n（' + x.zh + '）' : '') + (x.analysis ? '\n解析：' + x.analysis : ''));
        }))
    }));
    steps.push(step({
      step_id: ctx.sid(3), step_type: 'quiz', title: '题目（基于文字稿）',
      instruction: '根据上面的文字稿答题，模拟考场的「听到即选」。', estimated_minutes: ctx.min(6),
      knowledge_ids: [e.id], completion_condition: 'all_questions_answered',
      questions: ensureQs(buildQuiz(e, 'listening', ctx.all, ctx.allVocab, 12, ctx.rand).slice(0, 4), e, ctx.rand)
    }));
    steps.push(step({
      step_id: ctx.sid(4), step_type: 'analysis', title: '答案、解析与干扰项分析',
      instruction: '对照解析，标出自己漏听的是哪类信息。', estimated_minutes: ctx.min(5),
      knowledge_ids: [e.id], completion_condition: 'read',
      content: [list('高考常见陷阱（干扰项怎么设）', e.examTraps || []),
                list('易错点', e.pitfalls || []),
                list('训练方法', e.trainItems || [])]
    }));
    steps.push(step({
      step_id: ctx.sid(5), step_type: 'summary', title: '小结',
      instruction: '核对掌握标准。', estimated_minutes: 2, knowledge_ids: [e.id],
      completion_condition: 'self_check',
      content: [txt('掌握标准', e.mastery || ''), txt('复习规则', e.reviewRule || '')]
    }));
    return steps;
  }

  /** 复习课（睡前回流 / 周回流日） */
  function tplReview(dayObj, ctx) {
    var due = Engine.dueReviews();
    var wrongToday = Store.get().wrongQuestions.filter(function (w) { return w.day === dayObj.day; });
    var kbp = Engine.kbForDay(dayObj.day);
    var steps = [];
    steps.push(step({
      step_id: ctx.sid(1), step_type: 'review_queue', title: '今日到期复习清单',
      instruction: '按顺序过一遍，每项做完就在复习队列里评分。',
      estimated_minutes: ctx.min(10), knowledge_ids: due.map(function (r) { return r.kbId; }).filter(Boolean),
      completion_condition: 'read',
      content: due.length ? [table(['知识点', '模块', '状态', '到期'], due.slice(0, 20).map(function (r) {
          return [r.title || r.kbId, r.module || '', r.state, r.dueDate];
        }), '复习队列到期项')] : [note('今天没有到期复习项。', 'ok')]
    }));
    steps.push(step({
      step_id: ctx.sid(2), step_type: 'wrong_questions', title: '错题重做',
      instruction: '把今天的错题重做一遍，连续两轮做对才划掉。',
      estimated_minutes: ctx.min(15),
      completion_condition: 'self_check',
      content: wrongToday.length ? [table(['知识点', '错误类型', '题干'], wrongToday.slice(0, 15).map(function (w) {
          return [w.knowledgePoint || w.kbId || '', w.errorType, (w.questionText || '').slice(0, 40)];
        }), '今日错题')] : [note('今天还没有错题记录。', 'info')]
    }));
    steps.push(step({
      step_id: ctx.sid(3), step_type: 'recite', title: '素材与考点回背',
      instruction: '回背今天的知识点与素材本。', estimated_minutes: ctx.min(10),
      knowledge_ids: kbp.map(function (e) { return e.id; }), completion_condition: 'read',
      content: [list('今天学过的知识点', kbp.map(function (e) {
        return e.id + ' ' + e.nameCn + '（掌握分 ' + getMastery(e.id).score + '）';
      })), list('每个知识点的掌握标准', kbp.slice(0, 8).map(function (e) { return e.nameCn + '：' + (e.mastery || ''); }))]
    }));
    steps.push(step({
      step_id: ctx.sid(4), step_type: 'record', title: '学习结果录入',
      instruction: '填写今日数据，用于生成 Daily Report。',
      estimated_minutes: ctx.min(5), completion_condition: 'self_check',
      content: [gap('今天的困难、感受与自我评价（会写入今日报告）', 'REFLECTION')]
    }));
    return steps;
  }

  /** 测试课（阶段测试 / 周自测 / 模考） */
  function tplTest(dayObj, ctx) {
    var ph = COURSE.phases.filter(function (p) { return p.id === dayObj.phase; })[0] || {};
    var steps = [];
    steps.push(step({
      step_id: ctx.sid(1), step_type: 'test_brief', title: '测试说明与通过标准',
      instruction: '先看清通过标准，再开始测试。',
      estimated_minutes: 3, completion_condition: 'read',
      content: [txt('检测内容', (dayObj.assessment && dayObj.assessment.type) || ph.assessment || ''),
                txt('通过标准', (dayObj.assessment && dayObj.assessment.criteria) || ph.passing || ''),
                txt('未达标的处理', ph.remediation || '进入 Remediation 局部调整，不推翻 Master Plan')]
    }));
    steps.push(step({
      step_id: ctx.sid(2), step_type: 'test_run', title: '执行测试',
      instruction: '按限时完成测试，然后在 Tests 页录入成绩（系统会自动判定是否达标）。',
      estimated_minutes: ctx.min(40), completion_condition: 'self_check',
      content: [gap('测试材料请使用你自己的真题/试卷（本系统不编造题目）。完成后到 Tests 页录入分项成绩。', 'USER_PAPER')]
    }));
    steps.push(step({
      step_id: ctx.sid(3), step_type: 'test_review', title: '归因与达标判定',
      instruction: '录入成绩后回来核对结论。',
      estimated_minutes: ctx.min(10), completion_condition: 'self_check',
      content: [list('归因要求', ['每道错题标注错误类型（§12 六类）', '统计最弱考点',
                                '未达标则登记为 Level 2 局部调整（Change Log）'])]
    }));
    return steps;
  }

  /* =======================  task → lesson 任务映射  ======================= */
  function taskTypeOf(block, dayObj, taskText) {
    // 任务文本优先：Daily Plan 的第二主块模块标记会随隔日轮换而变化，不能只看 block.module
    var tt = String(taskText || '');
    if (block.kind === 'second' || block.kind === 'main') {
      if (/听力|听写|跟读|复述|独白|对话/.test(tt)) return 'listening';
      if (/精读|阅读|长难句|七选五/.test(tt)) return 'reading';
    }
    if (block.kind === 'vocab') return 'vocabulary';
    if (block.kind === 'review') return 'review';
    if (block.kind === 'test') return 'test';
    if (block.kind === 'exam' || block.kind === 'setup') return 'setup';
    if (block.kind === 'evening') return 'review';
    if (block.kind === 'second') {
      var m = block.module;
      if (m === 'G') return 'listening';
      if (m === 'A') return 'vocabulary';
      return 'reading';
    }
    var mod = block.module || dayObj.module;
    if (mod === 'B') return 'grammar';
    if (mod === 'A') return 'vocabulary';
    if (mod === 'C') return 'reading';
    if (mod === 'D') return 'cloze';
    if (mod === 'E') return 'filling';
    if (mod === 'F') return 'writing';
    if (mod === 'G') return 'listening';
    return 'review';
  }

  var TEMPLATE_CN = {
    grammar: '语法课', vocabulary: '词汇课', reading: '阅读课', cloze: '完形课',
    filling: '语法填空课', writing: '写作课', listening: '听力课', review: '复习课',
    test: '测试课', setup: '准备任务'
  };

  /* 每个任务要绑定哪些 Knowledge ID（§16.2）
     关键：同一个 block 内的多个任务必须各自绑定**不同**的知识点，
     否则会出现「一个 block 里 4 个任务展开成同一节课」的重复。 */
  function knowledgeForTask(block, dayObj, type, limit, taskIdx) {
    var task=(block.tasks || [])[taskIdx || 0];
    var spec=task && (global.TASK_CONTRACTS || {})[task.id];
    return kbOf(spec ? spec.knowledge_ids : []);
  }

  /* =======================  前置知识检查（§3 Step 4）  ======================= */
  function prerequisiteCheck(entries) {
    var weak = [];
    var seen = {};
    (entries || []).forEach(function (e) {
      (e.prereq || []).forEach(function (pid) {
        if (seen[pid]) return;
        seen[pid] = 1;
        var pe = Engine.kbGet(pid);
        if (!pe) return;
        var m = getMastery(pid);
        if (m.score < 50) {
          weak.push({ kbId: pid, nameCn: pe.nameCn, mastery: m.score, band: masteryBand(m.score),
                      need: (pe.mastery || '').slice(0, 60) });
        }
      });
    });
    return {
      weak: weak,
      quickReview: weak.length ? {
        minutes: 5,
        items: weak.slice(0, 3).map(function (w) { return w.kbId + ' ' + w.nameCn; }),
        note: '检测到前置知识掌握较弱。已在本课前加入 5 分钟 Quick Review，' +
              '仅作提醒与补看，不会修改 Master Plan。'
      } : null
    };
  }

  /* =======================  生成一节课  ======================= */
  function buildTask(dayObj, block, task, idx, bi, blockTaskCount, usedQuestions, usedFamilies) {
    return CurriculumRuntime.buildTask(dayObj, block, task, idx, usedQuestions, usedFamilies);
  }
  /* Legacy templates retained only for historical source inspection. */
  function legacyBuildTask(dayObj, block, task, idx, bi, blockTaskCount) {
    var type = taskTypeOf(block, dayObj, task.text);
    var rand = rng(dayObj.day * 1000 + idx * 37 + 7);
    var ctx = {
      all: Engine.kbAll(), allVocab: Engine.kbByModule('A'), rand: rand,
      sid: function (n) { return 'D' + String(dayObj.day).padStart(3, '0') + '-' + String(idx + 1).padStart(2, '0') + '-S' + String(n).padStart(2, '0'); },
      min: function (n) { return n; }
    };
    var entries = knowledgeForTask(block, dayObj, type, type === 'vocabulary' ? 6 : 3,
                                    bi || 0, blockTaskCount || 1, task.text);
    var steps = [];
    if (type === 'grammar' && entries[0]) steps = tplGrammar(entries[0], ctx);
    else if (type === 'vocabulary') steps = tplVocabulary(entries, ctx);
    else if (type === 'reading') steps = tplReading(entries, ctx);
    else if (type === 'cloze' || type === 'filling') steps = tplClozeLike(entries, ctx, type);
    else if (type === 'writing') steps = tplWriting(entries, ctx);
    else if (type === 'listening') steps = tplListening(entries, ctx);
    else if (type === 'test') steps = tplTest(dayObj, ctx);
    else if (type === 'setup') {
      steps = [step({
        step_id: ctx.sid(1), step_type: 'setup', title: task.text,
        instruction: '按说明完成这一项。', estimated_minutes: task.minutes || 20,
        completion_condition: 'self_check',
        content: [txt('任务', task.text), gap('完成情况与备注', 'REFLECTION')]
      })];
    } else steps = tplReview(dayObj, ctx);

    /* §17 时间预算：core 步骤合计不得超过任务分钟数，超出部分降级为 optional */
    var budget = task.minutes || (block.minutes ? Math.round(block.minutes / Math.max(1, block.tasks.length)) : 20);
    var used = 0;
    steps.forEach(function (s) {
      if (s.tier === 'optional') return;
      used += s.estimated_minutes;
    });
    if (used > budget) {
      for (var i = steps.length - 1; i >= 0 && used > budget; i--) {
        if (steps[i].tier !== 'optional' && steps[i].step_type !== 'quiz' && steps[i].step_type !== 'summary') {
          steps[i].tier = 'optional';
          used -= steps[i].estimated_minutes;
        }
      }
    }
    var coreSteps = steps.filter(function (s) { return s.tier === 'core'; });
    var nominal = coreSteps.reduce(function (a, s) { return a + s.estimated_minutes; }, 0);
    if (coreSteps.length && nominal > 0 && nominal !== budget) {
      // 按名义比例把预算分配到 core 步骤，使课程时长与任务预计时间一致
      var acc = 0;
      coreSteps.forEach(function (s, i) {
        var v = (i === coreSteps.length - 1)
          ? Math.max(1, budget - acc)
          : Math.max(1, Math.round(s.estimated_minutes * budget / nominal));
        s.estimated_minutes = v;
        acc += v;
      });
    }
    var coreMin = steps.filter(function (s) { return s.tier === 'core'; })
                       .reduce(function (a, s) { return a + s.estimated_minutes; }, 0);

    /* §17 题目数量也受时间预算约束：每个步骤的题目数按该步分钟数封顶，
       避免出现「6 分钟的任务带 21 道题」这种超量生成。 */
    var totalQ = 0;
    steps.forEach(function (s) {
      if (!s.questions || !s.questions.length) return;
      var cap = clamp(Math.round(s.estimated_minutes / 2.5), 2, 8);
      if (s.questions.length > cap) s.questions = s.questions.slice(0, cap);
      totalQ += s.questions.length;
    });
    var qCap = clamp(Math.round(budget / 2), 3, 24);
    if (totalQ > qCap) {
      var drop = totalQ - qCap;
      for (var k = steps.length - 1; k >= 0 && drop > 0; k--) {
        var qs = steps[k].questions || [];
        if (qs.length <= 2) continue;
        var keep = Math.max(2, qs.length - drop);
        drop -= (qs.length - keep);
        steps[k].questions = qs.slice(0, keep);
      }
    }

    return {
      task_id: 'TASK-D' + String(dayObj.day).padStart(3, '0') + '-' + String(idx + 1).padStart(2, '0'),
      source_task_id: task.id,
      block: block.name,
      block_kind: block.kind,
      task_type: type,
      task_type_cn: TEMPLATE_CN[type] || type,
      title: task.text,
      objective: (entries[0] && entries[0].what) || dayObj.objective,
      knowledge_ids: entries.map(function (e) { return e.id; }),
      estimated_minutes: budget,
      core_minutes: coreMin,
      status: TASK_STATUS.NOT_STARTED,
      steps: steps
    };
  }

  /* =======================  完整性检查（§16 基础 8 项 + §7 强化 9 项）  =======================
     snapshot 为当天固定输入快照（AI 模式必传）：用于证明「原计划任务不重不漏」。
     ============================================================================ */
  function integrity(lesson, dayObj, snapshot) {
    if (global.CurriculumRuntime) return CurriculumRuntime.validate(lesson);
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
    var readBad = [], readGapDeclared = [];
    var isAIMode = lesson.mode === 'AI';
    tasks.filter(function (t) { return t.task_type === 'reading'; }).forEach(function (t) {
      var c = allContent(t);
      var hasPassage = c.some(function (x) { return x.type === 'passage' && x.body && String(x.body).length >= 300; });
      var declaresGap = c.some(function (x) { return x.type === 'gap' && x.mode === 'USER_PAPER'; });
      var hasQ = allQuestions(t).length > 0;
      // AI 模式：必须给出完整文章正文（AI 可原创，并标注来源）
      // 本地模式：不得编造真题，允许显式声明材料缺口（USER_PAPER），但不能既无正文也不声明
      if (!hasQ || !(hasPassage || (!isAIMode && declaresGap))) {
        readBad.push(t.task_id + (hasPassage ? '' : '(缺正文)') + (hasQ ? '' : '(缺题目)'));
      } else if (!hasPassage) {
        readGapDeclared.push(t.task_id);
      }
    });
    add('reading_body', isAIMode ? '阅读任务含完整文章正文与题目' : '阅读任务含正文或显式声明材料缺口',
        !readBad.length,
        readBad.length ? readBad.join(',')
          : (readGapDeclared.length
              ? '本地模式：' + readGapDeclared.join(',') + ' 已显式标注 USER_PAPER（不编造真题，由用户自有试卷提供材料）'
              : '阅读任务均含完整正文与题目'));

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

  /* =======================  生成入口（§3 八步）  ======================= */
  function prepare(dayNum, opts) {
    opts = opts || {};
    var dayObj = Engine.day(dayNum);
    if (!dayObj) return { ok: false, reason: '找不到这一天' };
    var S = Store.get();

    // §13 已生成且 plan version 未变 → 直接复用，不重新生成
    var existing = S.lessons[String(dayNum)];
    if (existing && (existing.studiedAt || existing.tasks.some(function(t){return t.status==='COMPLETED' || t.status==='IN_PROGRESS' || t.steps.some(function(st){return st.response && Object.keys(st.response).length;});}))) return {ok:true,lesson:existing,reused:true};
    if (existing && existing.plan_version === S.meta.planVersion &&
        existing.status !== STATUS.NOT_PREPARED && existing.status !== STATUS.PREPARATION_FAILED && !opts.force) {
      return { ok: true, lesson: existing, reused: true };
    }

    // 标记 PREPARING 并落盘（避免「生成了一半却显示 READY」）
    var draft = {
      date: dayObj.date, day_number: dayNum, plan_version: S.meta.planVersion,
      lesson_version: (existing && existing.lesson_version || LESSON_VERSION),
      generator: GENERATOR_ID, mode: MODE, status: STATUS.PREPARING,
      daily_goal: dayObj.objective, total_estimated_minutes: 0,
      tasks: [], integrity: null, prerequisites: null,
      preparedAt: '', studiedAt: '', completedAt: '', failureReason: '',
      history: (existing && existing.history) || []
    };
    S.lessons[String(dayNum)] = draft;
    Store.save(true);

    try {
      var blocks = dayObj.blocks || [];
      var tasks = [], idx = 0, usedQ = [], usedF = [];
      blocks.forEach(function (b) {
        var bt = b.tasks || [];
        bt.forEach(function (t, bi) {
          if (!Engine.dailyTaskEnabled(t)) { idx++; return; }
          var built=buildTask(dayObj, b, t, idx, bi, bt.length, usedQ.slice(), usedF.slice());
          if (built.question_ids && built.question_ids.length) usedQ = usedQ.concat(built.question_ids);
          (built.steps || []).forEach(function (st) {
            (st.questions || []).forEach(function (q) { if (q.family_id) usedF.push(q.family_id); });
          });
          var historical=S.taskState['d'+dayNum+'-'+t.id];
          if(historical && historical.done){built.status='COMPLETED';built.result={evaluation:'LEGACY_RECORDED',score_source:'legacy'};}
          tasks.push(built);
          idx++;
        });
      });
      var allEntries = [];
      tasks.forEach(function (t) { allEntries = allEntries.concat(kbOf(t.knowledge_ids)); });
      draft.tasks = tasks;
      draft.total_estimated_minutes = tasks.reduce(function (a, t) { return a + (t.core_minutes || 0); }, 0);
      draft.prerequisites = prerequisiteCheck(allEntries);

      // §16 完整性检查：不过关 → PREPARATION_FAILED，绝不标 READY
      var chk = integrity(draft, dayObj);
      draft.integrity = chk;
      if (!chk.passed) {
        draft.status = STATUS.PREPARATION_FAILED;
        draft.failureReason = '完整性检查未通过：' + chk.failed.join('；');
        S.lessons[String(dayNum)] = draft;
        Store.save(true);
        return { ok: false, lesson: draft, reason: draft.failureReason };
      }

      draft.status = draft.tasks.every(function(t){return t.readiness === 'READY';}) ? STATUS.READY : 'PARTIAL';
      draft.preparedAt = new Date().toISOString();
      if (!draft.history.length) draft.history.push({ lesson_version: draft.lesson_version, at: draft.preparedAt, reason: '初次生成' });
      S.lessons[String(dayNum)] = draft;
      var saved = saveSafe(draft);
      return { ok: saved.ok, lesson: draft, reason:saved.error };
    } catch (err) {
      draft.status = STATUS.PREPARATION_FAILED;
      draft.failureReason = String(err && err.message || err);
      S.lessons[String(dayNum)] = draft;
      Store.save(true);
      return { ok: false, lesson: draft, reason: draft.failureReason };
    }
  }

  /** §14 受控重新生成（本地模板路径）：升级版本号 + 保留**旧课程完整快照**（§8） */
  function regenerate(dayNum, reason) {
    var S = Store.get();
    var old = S.lessons[String(dayNum)];
    if (old && (old.studiedAt || old.status === 'COMPLETED' || old.tasks.some(function(t) { return t.status === 'IN_PROGRESS' || t.status === 'COMPLETED' || t.steps.some(function(st) {return st.response && Object.keys(st.response).length;}); }))) return {ok:false,reason:'已开始的课程已锁定，请保留原题与作答'};
    if (old && old.mode === 'AI' && global.AI && AI.config().mode === 'ai') {
      // AI 模式下不得把 AI 课程静默降级为本地模板；交由调用方走 prepareAsync
      return { ok: false, reason: '当前是 AI 课程模式：请用「用 AI 重新准备本课」（prepareAsync）以保留旧版本快照与作答。',
               needAsync: true };
    }
    var nextVer = '1.0';
    if (old) {
      var m = /(\d+)\.(\d+)/.exec(old.lesson_version || '1.0');
      nextVer = m ? m[1] + '.' + (parseInt(m[2], 10) + 1) : '1.1';
    }
    var res = prepare(dayNum, { force: true });
    var l = Store.get().lessons[String(dayNum)];
    if (l) {
      l.lesson_version = nextVer;
      // 完整快照：旧课程、旧题目、旧作答、旧进度与结算结果全部保留
      l.history = pushHistory(old, l, reason || '本地模板重新准备');
      Store.save(true);
    }
    return res;
  }

  /* =======================  作答与评分  ======================= */
  function norm(s, rules) {
    rules = rules || {};
    var v = String(s == null ? '' : s).normalize('NFKC').trim().replace(/[’‘]/g,"'").replace(/\s+/g, ' ');
    if (!rules.case_sensitive) v = v.toLowerCase();
    if (rules.ignore_terminal_punctuation) v = v.replace(/[.!?。！？]+$/, '');
    return v;
  }
  function gradeAnswer(q, value) {
    if (!String(value == null ? '' : value).trim()) return {ok:false,reason:'请先作答'};
    if (q.type !== 'mcq' && q.type !== 'fill') return {ok:true,correct:null};
    if (q.type === 'mcq') {
      var keys = q.option_ids || q.options || [];
      if (keys.indexOf(value) < 0) return {ok:false,reason:'请选择一个有效选项'};
      return {ok:true,correct:String(value) === String(q.answer_id || q.answer)};
    }
    if (!q.answer || (/完整句/.test(q.prompt || '') && !/\s/.test(q.answer))) return {ok:false,reason:'题目答案格式有误，已暂停判分，需修订题目'};
    var answers = [q.answer].concat(q.accepted || []);
    return {ok:true,correct:answers.some(function(a) { return norm(a,q.answer_rules) === norm(value,q.answer_rules); })};
  }

  /* 纯中文答案（用于放宽中文短答案的判分容错） */
  var CJK_RE = /^[\u4e00-\u9fa5]+$/;
  function getLesson(dayNum) { return Store.get().lessons[String(dayNum)] || null; }
  function dailyTasks(dayNum) { var l = getLesson(dayNum); return (l && l.tasks || []).filter(Engine.dailyTaskEnabled); }
  function getTask(dayNum, taskId) {
    var l = getLesson(dayNum);
    if (!l) return null;
    return (l.tasks || []).filter(function (t) { return t.task_id === taskId; })[0] || null;
  }
  function getStep(dayNum, taskId, stepId) {
    var t = getTask(dayNum, taskId);
    if (!t) return null;
    return (t.steps || []).filter(function (s) { return s.step_id === stepId; })[0] || null;
  }

  // Save the requested support and exposure together, before the UI reveals it.
  // Resolve the current step inside the transaction so a failed save can retry
  // without mutating a stale object retained by the rendered button.
  function hint(dayNum, taskId, stepId, qId, level, exampleIndex) {
    if (!Number.isInteger(level) || level<1 || level>3 ||
        exampleIndex!=null && (!Number.isInteger(exampleIndex) || exampleIndex<0)) return {ok:false,reason:'提示级别或示例位置无效。'};
    return Store.transaction(function() {
      var st=getStep(dayNum,taskId,stepId),t=getTask(dayNum,taskId);
      if (!st || !Engine.dailyTaskEnabled(t) || t.readiness==='BLOCKED') return {ok:false,reason:'当前任务暂不可练习。'};
      var q=(st.questions || []).find(function(x){return x.id===qId;});
      if (!q) return {ok:false,reason:'当前步骤没有这道题。'};
      if ((st.response || {})[qId]) return {ok:false,reason:'本题已经提交，可以查看已保存的参考与解析。'};
      st.questionHints=st.questionHints || {};
      st.questionHints[qId]=Math.max(st.questionHints[qId] || 0,level);
      if (exampleIndex!=null) {st.hintExamples=st.hintExamples || {};st.hintExamples[qId]=exampleIndex;}
      st.exposures=st.exposures || {};
      st.exposures[qId]=st.exposures[qId] || new Date().toISOString();
      st.exposureQuestions=st.exposureQuestions || {};
      st.exposureQuestions[qId]=st.exposureQuestions[qId] || (global.LearningEvidence?LearningEvidence.dailySnapshot(q,t,st):JSON.parse(JSON.stringify(q)));
      return {ok:true,level:st.questionHints[qId]};
    });
  }

  /** 提交一题：写回作答、判定对错、给出解析；错题即刻回流（§12） */
  function submitAnswer(dayNum, taskId, stepId, qId, value) {
    return Store.transaction(function() {
      var st = getStep(dayNum,taskId,stepId), t = getTask(dayNum,taskId), l = getLesson(dayNum);
      if (!st) return {ok:false,reason:'找不到该步骤'};
      if (t.readiness === 'BLOCKED') return {ok:false,reason:t.gap_reason};
      var q = (st.questions || []).find(function(x) { return x.id === qId; });
      if (!q) return {ok:false,reason:'找不到该题'};
      st.response = st.response || {};
      var old = st.response[qId];
      if (old && (old.submitted || old.graded || String(old.value || '').trim())) return {ok:true,already:true,correct:old.correct,answer:q.answer,explain:q.explain};
      var grade = gradeAnswer(q,value);
      if (!grade.ok) return grade;
      var hintLevel=(st.questionHints || {})[qId] || 0;
      var snapshot=global.LearningEvidence ? LearningEvidence.dailySnapshot(q,t,st) : JSON.parse(JSON.stringify(q));
      var seen=global.LearningEvidence ? LearningEvidence.seen(snapshot) : global.CourseContent ? CourseContent.exposed(snapshot) : false;
      var attemptId = [dayNum,l.lesson_version,taskId,stepId,qId].join(':');
      var record = {attempt_id:attemptId,question_id:q.question_id || ('LEGACY:' + attemptId),
        version:q.version || 'LEGACY',task_id:taskId,step_id:stepId,day:dayNum,
        knowledge_id:q.primary_knowledge_id || q.knowledge_id, value:value, answer:value,
        correct:grade.correct,graded:grade.correct !== null,submitted:true,
        at:new Date().toISOString(),date:Engine.today().date,planned_date:Engine.day(dayNum).date,
        purpose:seen?'REVIEW':q.purpose || st.step_type, source:q.verification_status || 'LEGACY',
        hint_used:!!(st.hintUsed || hintLevel),hint_level:hintLevel,snapshot:snapshot};
      st.response[qId] = record;
      var S = Store.get();
      if (!S.question_attempts.some(function(a) { return a.attempt_id === attemptId; })) S.question_attempts.push(record);
      if(q.word_id){
        record.word_id=q.word_id;
        S.wordState[q.word_id]={word_id:q.word_id,attempt_id:attemptId,last_answer:value,
          correct:grade.correct,hint_used:record.hint_used,source:'WORDLIST_TRIAL',
          at:record.at,due_date:Engine.addDays(record.date,grade.correct?3:1)};
      }
      if (grade.correct === false) registerWrong(dayNum,taskId,st,q,value);
      return {ok:true,correct:grade.correct,explain:q.explain || '',answer:q.answer};
    });
  }

  /** 错题回流：Question → Knowledge ID → Error Type → 错题库 → 掌握分 → 复习队列（§12） */
  function registerWrong(dayNum, taskId, st, q, myAnswer) {
    var S = Store.get();
    var e = Engine.kbGet(q.knowledge_id);
    var code = q.error_code || 'KNOWLEDGE_GAP';
    var w = Engine.addWrong({
      question_id:q.question_id || 'LEGACY:'+dayNum+':'+taskId+':'+q.id,
      questionId:q.question_id || 'LEGACY:'+dayNum+':'+taskId+':'+q.id,
      attempt_id:((st.response || {})[q.id] || {}).attempt_id,
      module: e ? e.module : q.word_id ? 'A' : '',
      word_id: q.word_id || '',
      errorType: ERROR_CODE_TO_TYPE[code] || 'Other',
      errorCode: code,
      kbId: q.knowledge_id || '',
      unitId: e && e.unitIds ? (e.unitIds[0] || '') : '',
      knowledgePoint: e ? e.nameCn : '',
      topic: e ? (e.skillIds || [])[0] || '' : '',
      questionText: q.prompt,
      myAnswer: String(myAnswer == null ? '' : myAnswer).slice(0, 200),
      correctAnswer: String(q.answer || '').slice(0, 200),
      reason: '课程答题错误（' + code + '）',
      correctThinking: q.explain,
      solution: (e && e.mastery) || '',
      source: 'Daily Lesson D' + dayNum + ' / ' + taskId
      , assessment_trust: q.review && ['CONTENT_REVIEWED','PILOT_APPROVED'].indexOf(q.verification_status)>=0 ? 'reviewed' : 'trial'
    });
    // 掌握分即时下调
    // 掌握证据只在唯一结算事务中汇总，不在错题登记时重复记分。
    return w;
  }

  /** 完成一个 step：判定 completion，并推进状态 */
  function missingOutputs(st) {
    var missing = [];
    (st.questions || []).forEach(function(q) {
      var r = st.response && st.response[q.id];
      if (q.required !== false && (!r || (q.type === 'mcq' || q.type === 'fill' ? !r.graded : !String(r.value || '').trim()))) missing.push('未提交：' + q.id);
    });
    (st.content || []).filter(function(c) { return c.type === 'gap'; }).forEach(function(c,i) {
      if (c.required === false || ['AUDIO','TRANSCRIPT_MODE','USER_PAPER'].indexOf(c.mode) >= 0) return;
      var r = st.response && st.response['__note' + i];
      if (!r || !String(r.value || '').trim()) missing.push('缺少' + (c.label || c.mode || '书面输出'));
      else if(c.min_length && String(r.value).trim().length<c.min_length)missing.push((c.label || '书面输出')+'：至少 '+c.min_length+' 字');
    });
    return missing;
  }
  function completeStep(dayNum,taskId,stepId) {
    return Store.transaction(function() {
      var t=getTask(dayNum,taskId), st=getStep(dayNum,taskId,stepId), l=getLesson(dayNum);
      if (!st) return {ok:false,reason:'找不到该步骤'};
      if (t.readiness === 'BLOCKED') return {ok:false,reason:t.gap_reason};
      if (t.task_type === 'listening' && !t.audio_verified) return {ok:false,reason:'缺少可播放音频，不能结算为听力训练'};
      if(t.content_revision && global.CourseContent){var audioItems=(st.content || []).filter(function(c){return c.type==='audio';});if(audioItems.some(function(c){return !(CourseContent.audioState('DAY:'+dayNum,c.material_id).ended);})){return {ok:false,reason:'请先播放本步音频到结束；只阅读文字稿不能结算听力训练。'};}}
      var missing=missingOutputs(st);
      if (missing.length) return {ok:false,reason:missing.join('；')};
      if (st.status === 'COMPLETED') return {ok:true,already:true};
      st.status='COMPLETED';st.completedAt=new Date().toISOString();
      t.status='IN_PROGRESS';l.status='IN_PROGRESS';
      var next=t.steps[t.steps.indexOf(st)+1];
      if (next && next.status === 'LOCKED') next.status='READY';
      l.cursor={taskId:taskId,stepId:next ? next.step_id : st.step_id};
      return {ok:true};
    });
  }
  function completeTask(dayNum,taskId) {
    return Store.transaction(function() {
      var S=Store.get(), t=getTask(dayNum,taskId), l=getLesson(dayNum);
      if (!t) return {ok:false,reason:'找不到任务'};
      var key=[dayNum,l.lesson_version,taskId].join(':');
      if (S.settlements[key]) return {ok:true,already:true,result:S.settlements[key].result,mastery:[]};
      if (t.status === 'COMPLETED' && t.result) return {ok:true,already:true,result:t.result,mastery:[]};
      if (t.readiness === 'BLOCKED') return {ok:false,reason:t.gap_reason};
      if (t.task_type === 'listening' && !t.audio_verified) return {ok:false,reason:'缺少音频，不能结算真实听力'};
      var required=(t.steps || []).filter(function(st) { return st.tier !== 'optional'; });
      if (!required.length) return {ok:false,reason:'没有可执行的必做步骤'};
      var missing=[];
      required.forEach(function(st) { if (st.status !== 'COMPLETED') missing.push(st.title || st.step_id); missing=missing.concat(missingOutputs(st)); });
      if (missing.length) return {ok:false,reason:'尚未完成必需输出：' + missing.join('；')};
      var total=0,correct=0,pending=0,evidence=[];
      required.forEach(function(st) { (st.questions || []).forEach(function(q) {
        var r=st.response && st.response[q.id];
        if (!r) return;
        if (r.graded) { total++;if(r.correct)correct++; } else pending++;
        var kid=q.primary_knowledge_id || q.knowledge_id;
        if (!kid || !r.graded) return;
        var trusted=['CONTENT_REVIEWED','PILOT_APPROVED'].indexOf(q.verification_status)>=0 && q.review && !r.hint_used && r.purpose!=='REVIEW';
        var ev={attempt_id:r.attempt_id || key+':'+q.id,correct:r.correct,at:r.at,
          kind:trusted ? 'independent' : 'trial_or_legacy', purpose:r.purpose || st.step_type,question_id:r.question_id};
        var list=S.masteryEvidence[kid] || (S.masteryEvidence[kid]=[]);
        if (!list.some(function(e) {return e.attempt_id===ev.attempt_id;})) list.push(ev);
        evidence.push(ev);
        if (trusted) Engine.addReview({kind:'knowledge',kbId:kid,title:(Engine.kbGet(kid)||{}).nameCn || kid,
          purpose:'retrieval',dueDate:Engine.addDays(Engine.day(dayNum).date,r.correct ? 3 : 1),state:'REVIEW'});
      }); });
      var hasWriting=t.task_type === 'writing' || required.some(function(st) { return (st.content || []).some(function(c) { return c.type==='gap' && ['WRITE','REWRITE','TRANSLATE'].indexOf(c.mode)>=0; }); });
      t.result={correct:correct,total:total,accuracy:total ? Math.round(correct/total*100) : null,
        evaluation:pending || hasWriting ? 'PENDING_REVIEW' : total ? (correct/total>=.8 ? 'PASSED' : 'CONSOLIDATE') : 'UNTESTED',
        evidence_count:evidence.length,score_source:'evidence-v2'};
      t.status='COMPLETED';t.completedAt=new Date().toISOString();
      S.settlements[key]={settlement_key:key,result:t.result,at:t.completedAt};
      S.taskState[('d'+dayNum+'-'+t.source_task_id)]={done:true,at:t.completedAt,source:'lesson',actual_seconds:t.actual_seconds || 0};
      l.status=dailyTasks(dayNum).every(function(x) {return x.status==='COMPLETED';}) ? 'COMPLETED' : 'IN_PROGRESS';
      if(l.status==='COMPLETED')l.completedAt=t.completedAt;
      Engine.refreshDayLog(dayNum);Engine.updateStreak();
      var all=l.tasks.reduce(function(a,x) {return a.concat(x.steps || []);},[]);
      var responses=all.reduce(function(a,st) {return a.concat(Object.values(st.response || {}).filter(function(r) {return r.graded;}));},[]);
      var log=S.dayLogs[String(dayNum)];
      log.accuracy=responses.length ? Math.round(100*responses.filter(function(r) {return r.correct;}).length/responses.length) : null;
      if(log.minutes && log.source!=='lesson' && log.legacy_minutes==null)log.legacy_minutes=log.minutes;
      log.minutes=l.tasks.reduce(function(n,x) {return n+(x.actual_seconds || 0);},0)/60;
      log.source='lesson';
      return {ok:true,result:t.result,mastery:[],evidence:evidence};
    });
  }
  function completeLesson(dayNum) {
    var l=getLesson(dayNum);
    if (!l || !dailyTasks(dayNum).length) return {ok:false,reason:'没有课程'};
    if(dailyTasks(dayNum).some(function(t) {return t.status!=='COMPLETED';}))return {ok:false,reason:'仍有任务未完成或材料未就绪'};
    l.status='COMPLETED';return Store.save(true);
  }
  function progress(dayNum) {
    var l=getLesson(dayNum),doneSteps=0,totalSteps=0,doneTasks=0,minutes=0;
    dailyTasks(dayNum).forEach(function(t) {
      if(t.status==='COMPLETED')doneTasks++;
      minutes+=(t.actual_seconds || 0)/60;
      (t.steps || []).filter(function(st) {return st.tier!=='optional';}).forEach(function(st) {totalSteps++;if(st.status==='COMPLETED')doneSteps++;});
    });
    return {pct:totalSteps?Math.round(doneSteps/totalSteps*100):0,doneSteps:doneSteps,totalSteps:totalSteps,
      doneTasks:doneTasks,totalTasks:dailyTasks(dayNum).length,minutes:minutes};
  }

  function exportLesson(dayNum) {
    var l = getLesson(dayNum);
    return l ? JSON.stringify(l, null, 2) : '';
  }

  function statusLabel(s) { return STATUS_CN[s] || s; }

  /** 某天按钮文案（§2） */
  function buttonOf(dayNum) {
    var l = getLesson(dayNum);
    var s = l ? l.status : STATUS.NOT_PREPARED;
    if (s === STATUS.NOT_PREPARED) return { action: 'prepare', label: '准备今日课程' };
    if (s === STATUS.PREPARING) return { action: 'none', label: '正在准备课程…' };
    if (s === STATUS.READY) return { action: 'open', label: '开始学习' };
    if (s === STATUS.IN_PROGRESS) return { action: 'open', label: '继续学习' };
    if (s === STATUS.COMPLETED) return { action: 'open', label: '复习本课' };
    if (s === STATUS.PREPARATION_FAILED) return { action: 'prepare', label: '重新尝试' };
    return { action: 'prepare', label: '准备今日课程' };
  }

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
    var r=Store.save(true);
    return r.ok ? r : {ok:false,error:r.error};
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
        if (!Engine.dailyTaskEnabled(t)) { idx++; return; }
        var contract=(global.TASK_CONTRACTS || {})[t.id] || {};
        var type=contract.task_type || 'external';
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
          word_count: (contract.word_ids || []).length,
          contract:contract,
          selected_questions:QuestionEngine.pick({knowledgeIds:entries.map(function(e){return e.id;}),count:4,allowTrial:true}).map(CurriculumRuntime.fromBank),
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
              knowledge_id: q.knowledge_id,
              family_id:q.family_id || ('AI:'+spec.task_id+':'+q.knowledge_id+':'+q.type),
              material_id:q.material_id || '',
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

    tasks.forEach(function(t) { t.readiness='TRIAL_READY'; (t.steps || []).forEach(function(st) {(st.questions || []).forEach(function(q) {q.verification_status='STRUCTURE_OK';q.review=null;q.question_id=q.question_id || ('AI:'+snapshot.hash+':'+t.task_id+':'+q.id);q.family_id=q.family_id || q.question_id;});});});
    return {
      date: snapshot.date, day_number: snapshot.day_number,
      plan_version: snapshot.plan_version,
      lesson_version: (prev && prev.lesson_version) || LESSON_VERSION,
      generator: 'AI:' + (((global.AI && AI.state().status) || {}).model || 'unknown'),
      mode: 'AI',
      prompt_version: snapshot.prompt_version, schema_version: snapshot.schema_version,
      status: 'PARTIAL', daily_goal: snapshot.daily_goal,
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
    if (prev && (prev.studiedAt || prev.status==='IN_PROGRESS' || prev.status==='COMPLETED')) return Promise.resolve({ok:true,lesson:prev,reused:true});
    if (prev && prev.status === STATUS.READY && !opts.force && !opts.onlyTaskIds) {
      return Promise.resolve({ ok: true, lesson: prev, reused: true });
    }

    var snapshot = buildDaySnapshot(dayNum);
    var unbound=snapshot.tasks.filter(function(t){return !(t.allowed_knowledge_ids || []).length;});
    if(unbound.length) return Promise.resolve({ok:false,reason:'AI 候选生成已暂停：'+unbound.length+' 项任务缺少精确目标或材料绑定。请先查看今日缺口。'});
    var gen = newGeneration();
    var onAbort = function () { gen.aborted = true; };
    if (opts.signal) opts.signal.addEventListener('abort', onAbort);
    var cleaned = false;
    function cleanup() {
      if (cleaned) return;
      cleaned = true;
      if (opts.signal) opts.signal.removeEventListener('abort', onAbort);
      if (GEN.active === gen) GEN.active = null;
    }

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

    var nextVer = (prev && (opts.force || opts.onlyTaskIds))
      ? bumpVersion(prev.lesson_version)
      : ((prev && prev.lesson_version) || LESSON_VERSION);
    var draft = Object.assign({}, prev || {}, {
      date: snapshot.date, day_number: dayNum, plan_version: snapshot.plan_version,
      lesson_version: nextVer,
      mode: 'AI', generator: 'AI:' + (((global.AI.state().status) || {}).model || ''),
      prompt_version: snapshot.prompt_version, schema_version: snapshot.schema_version,
      status: STATUS.PREPARING, daily_goal: snapshot.daily_goal,
      tasks: (prev && prev.tasks) ? prev.tasks : [], total_estimated_minutes: 0,
      snapshot: snapshot, snapshot_hash: snapshot.hash,
      preparingStartedAt: new Date().toISOString(),
      preparationProgress: { done: resumed, total: allTasks.length, label: resumed ? '续跑' : '开始' },
      rawTasks: Object.keys(assembled).map(function (k) { return assembled[k]; }),
      batches: [], failureReason: '', errors: [], aiWarnings: [], truncatedTaskIds: [], aiUsage: null,
      history: (prev && prev.history) || []
    });
    S.lessons[String(dayNum)] = draft;
    var firstSave = saveSafe(draft);
    if (!firstSave.ok) {
      cleanup();
      if (prev) S.lessons[String(dayNum)] = prev;
      else delete S.lessons[String(dayNum)];
      return Promise.resolve({ ok: false, reason: firstSave.error, lesson: draft });
    }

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

    /* 单次生成。stepGroup 空 = 整课一次生成；'content'/'practice' = 输出超限时的分组生成 */
    function genBatch(batch, stepGroup) {
      var messages = [
        { role: 'system', content: sys },
        { role: 'user', content: LessonContract.userPrompt(snapshot, batch, { stepGroup: stepGroup || '' }) }
      ];
      var attempt = 0;

      function once() {
        attempt++;
        if (gen.aborted) return Promise.resolve({ ok: false, error: { kind: 'cancelled', message: '已取消' } });
        var t0 = Date.now();
        return AI.generate(messages, { maxTokens: conf.maxTokens, temperature: conf.temperature, signal: opts.signal })
          .then(function (res) {
            if (!res.ok) {
              var kind = res.error && res.error.kind;
              var retryable = ['timeout', 'connection', 'rate_limit', 'provider', 'service'].indexOf(kind) >= 0;
              if (attempt <= maxRetries && retryable && !gen.aborted) {
                var wait = 800 * attempt;
                draft.batches.push({ at: new Date().toISOString(), tasks: batch.map(function (t) { return t.task_id; }),
                                     ok: false, kind: kind, retries: attempt, waited_ms: wait, group: stepGroup || '' });
                return new Promise(function (r) { setTimeout(r, wait); }).then(once);
              }
              return { ok: false, error: res.error };
            }

            var meta = res.meta || {};
            var ex = LessonContract.extractJson(res.content);
            if (!ex.ok) {
              /* 区分两类失败：
                 · truncated —— 被长度上限截断 / 推理耗尽预算导致正文为空（确定性失败，重试无意义）
                 · bad_json  —— 模型没按 JSON 输出（可通过回喂纠正） */
              var truncated = !!meta.truncated || !!ex.empty;
              if (meta.truncated) {
                draft.truncatedTaskIds = (draft.truncatedTaskIds || []).concat(batch.map(function (t) { return t.task_id; }));
              }
              draft.batches.push({ at: new Date().toISOString(), tasks: batch.map(function (t) { return t.task_id; }),
                                   ok: false, kind: truncated ? 'truncated' : 'bad_json',
                                   truncated: !!meta.truncated, finish_reason: meta.finish_reason || '',
                                   usage: meta.usage, note: ex.error, group: stepGroup || '' });
              if (truncated) {
                return { ok: false, error: { kind: 'truncated',
                  message: '模型输出被长度上限截断或为空，未返回完整 JSON' +
                           (meta.finish_reason ? '（finish_reason=' + meta.finish_reason + '）' : ''),
                  raw: String(res.content || '').slice(0, 400),
                  finish_reason: meta.finish_reason || '', usage: meta.usage } };
              }
              if (attempt <= maxRetries && !gen.aborted) {
                messages = messages.concat([
                  { role: 'assistant', content: String(res.content || '').slice(0, 2000) },
                  { role: 'user', content: '上面的输出不是合法 JSON（' + ex.error + '）。请只输出严格 JSON，不要解释文字，不要代码块标记。' }
                ]);
                return once();
              }
              return { ok: false, error: { kind: 'bad_json', message: ex.error, raw: ex.raw,
                                           finish_reason: meta.finish_reason || '', usage: meta.usage } };
            }

            var v = LessonContract.validate(ex.value, batch, function (tid) {
              var t = batch.filter(function (x) { return x.task_id === tid; })[0];
              return t ? t.estimated_minutes : 30;
            }, { relaxed: !!stepGroup });
            draft.batches.push({ at: new Date().toISOString(), tasks: batch.map(function (t) { return t.task_id; }),
                                 ok: v.ok, errors: v.errors.length, warnings: v.warnings.length,
                                 retries: attempt - 1, truncated: !!meta.truncated, group: stepGroup || '',
                                 usage: meta.usage, ms: Date.now() - t0 });
            if (meta.truncated) {
              draft.truncatedTaskIds = (draft.truncatedTaskIds || []).concat(batch.map(function (t) { return t.task_id; }));
            }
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
            return { ok: true, tasks: ex.value.tasks, warnings: v.warnings, meta: meta };
          });
      }
      return once();
    }

    /* 带自动降级恢复的生成：
       整课失败 → 多任务批次拆成单任务 → 单任务再拆分「讲解材料组 + 练习测试组」两次生成后合并。
       目的：在不更换模型的前提下，把单次请求的输出量压到上游上限之内。 */
    function genWithRecovery(batch) {
      return genBatch(batch, '').then(function (r) {
        if (r.ok) return r;
        var kind = r.error && r.error.kind;
        if ((kind !== 'truncated' && kind !== 'bad_json') || gen.aborted) return r;

        // ① 多任务批次 → 逐个任务生成（每个任务再走一次本恢复逻辑）
        if (batch.length > 1) {
          draft.batches.push({ at: new Date().toISOString(), tasks: batch.map(function (t) { return t.task_id; }),
                               ok: false, kind: 'split_batch', note: '批次输出超限，自动改为逐任务生成' });
          report('batch', '批次输出超限，改为逐任务生成…');
          return batch.reduce(function (p, t) {
            return p.then(function (acc) {
              if (!acc.ok) return acc;
              return genWithRecovery([t]).then(function (rr) {
                if (!rr.ok) return rr;
                return { ok: true, tasks: acc.tasks.concat(rr.tasks),
                         warnings: (acc.warnings || []).concat(rr.warnings || []), meta: rr.meta };
              });
            });
          }, Promise.resolve({ ok: true, tasks: [], warnings: [] }));
        }

        // ② 单任务仍超限 → 拆成「讲解组」「练习组」两次生成，按顺序合并
        var only = batch[0];
        draft.batches.push({ at: new Date().toISOString(), tasks: [only.task_id], ok: false, kind: 'split_task',
                             note: '单任务输出超限，自动拆分为「讲解组 + 练习组」两次生成' });
        report('batch', '任务 ' + only.task_id + ' 输出超限，正在拆分生成…');
        return genBatch(batch, 'content').then(function (ra) {
          if (!ra.ok) return ra;
          return genBatch(batch, 'practice').then(function (rb) {
            if (!rb.ok) return rb;
            var a = (ra.tasks && ra.tasks[0]) || {}, b = (rb.tasks && rb.tasks[0]) || {};
            var merged = {
              task_id: only.task_id,
              title: a.title || b.title || only.title,
              objective: a.objective || b.objective || only.objective,
              steps: (a.steps || []).concat(b.steps || [])
            };
            return { ok: true, tasks: [merged],
                     warnings: (ra.warnings || []).concat(rb.warnings || []),
                     meta: rb.meta || ra.meta, split: true };
          });
        });
      });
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
        return genWithRecovery(batch).then(function (r) {
          if (!isActive(gen)) return null;                 // 迟到结果直接丢弃
          if (!r.ok) { fatal = r.error; return null; }
          if (r.split) {
            draft.batches.push({ at: new Date().toISOString(), tasks: batch.map(function (t) { return t.task_id; }),
                                 ok: true, kind: 'split_merged', note: '讲解组 + 练习组已合并' });
          }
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
      cleanup();

      if (gen.aborted) {
        var keep = (prev && prev.status === STATUS.READY) ? prev : draft;
        if (keep === draft) {
          draft.status = STATUS.PREPARATION_FAILED;
          draft.failureReason = '已取消生成。上游已产生的用量无法撤销。';
          S.lessons[String(dayNum)] = draft;
          saveSafe(draft);
        } else {
          S.lessons[String(dayNum)] = prev;
          saveSafe(prev);
        }
        return { ok: false, cancelled: true, reason: '已取消生成', lesson: keep };
      }

      if (fatal) {
        draft.status = STATUS.PREPARATION_FAILED;
        draft.failureReason = AI.explainError(fatal);
        draft.errors = (fatal.errors || []).slice(0, 20);
        // 保留失败现场，供「查看错误详情」展示（尤其是模型到底返回了什么）
        draft.lastError = {
          kind: fatal.kind || '', message: fatal.message || '',
          raw: fatal.raw || '', finish_reason: fatal.finish_reason || '', usage: fatal.usage || null
        };
        if (fatal.kind === 'truncated') {
          draft.lastError.hint =
            '该任务的输出超过了「输出长度上限」，系统已自动尝试拆分生成仍未成功。' +
            '请到 Settings → AI 课程生成设置，把「输出长度上限」设为 8000；' +
            '若使用的是推理型模型，其上游网关约 52 秒会硬超时，设得更大也不会更快，' +
            '请保持「每批生成任务数」为 1 后重试。';
        }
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
      lesson.lesson_version = nextVer;
      lesson.history = pushHistory(prev, lesson, opts.force ? (opts.reason || 'AI 重新准备') : 'AI 初次生成');
      var chk = integrity(lesson, dayObj, snapshot);
      lesson.integrity = chk;
      lesson.preparingStartedAt = '';
      lesson.aiWarnings = [];
      if (draft.truncatedTaskIds && draft.truncatedTaskIds.length) {
        lesson.aiWarnings.push('以下批次的模型输出被截断（finish_reason=length）：' +
          uniq(draft.truncatedTaskIds).join('、') +
          '。内容虽通过校验，但建议把「每批生成任务数」设为 1 或提高「输出长度上限」。');
      }
      if (chk.warnings && chk.warnings.length) {
        chk.warnings.slice(0, 5).forEach(function (w) { lesson.aiWarnings.push('[' + w.task_id + '] ' + w.message); });
      }
      try { lesson.aiUsage = (draft.batches || []).reduce(function (a, b) {
        var u = b.usage || {}; return { prompt: a.prompt + (u.prompt_tokens || 0),
                                        completion: a.completion + (u.completion_tokens || 0),
                                        total: a.total + (u.total_tokens || 0), calls: a.calls + 1 };
      }, { prompt: 0, completion: 0, total: 0, calls: 0 }); } catch (e) { /* 忽略统计失败 */ }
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
    }).catch(function (err) {
      cleanup();
      throw err;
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

  function bumpVersion(v) {
    var m = /(\d+)\.(\d+)/.exec(String(v || '1.0'));
    return m ? m[1] + '.' + (parseInt(m[2], 10) + 1) : '1.1';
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
    if (l.status === STATUS.READY || l.status === 'PARTIAL') { l.status = STATUS.IN_PROGRESS; l.studiedAt = new Date().toISOString(); }
    Store.save(true);
    return { ok: true, lesson: l };
  }

  /* =======================  LIVE AI MODE（已实现，§22 更新）  =======================
     真实调用链：网页 → 本地服务(server/ai_server.py) → Chat Completions 兼容接口。
     密钥由本地服务保管；前端 localStorage 永不保存密钥。
     ============================================================================ */
  var LIVE = {
    available: true,
    service: 'server/ai_server.py',
    protocol: 'Chat Completions 兼容（POST {base}/chat/completions）',
    note: 'AI 模式需先启动本地服务，并通过 http://127.0.0.1:8899 打开网页；' +
          '本地服务负责保管密钥与转发请求，前端不接触完整密钥。',
    spec: GENERATOR_SPEC,
    contractVersion: { prompt: 'lesson-prompt-v2', schema: 'lesson-content-1' }
  };

  function proposeAdjustment(dayNum, feedback) {
    if(!String(feedback || '').trim())return {ok:false,reason:'请写下需要调整的地方'};
    return Store.transaction(function(){
      var S=Store.get(), future=Engine.allDays().filter(function(d){
        var l=S.lessons[String(d.day)];return d.day>dayNum && !(l && (l.studiedAt || l.status==='COMPLETED' || l.status==='IN_PROGRESS'));
      }).slice(0,7).map(function(d){return d.day;});
      var proposal={id:Store.uid('proposal'),source_day:dayNum,feedback:String(feedback).trim(),
        candidate_days:future,status:'PENDING_REVIEW',plan_version:S.meta.planVersion,
        at:new Date().toISOString(),action:'预览未来任务的难度或材料调整；不自动修改基线'};
      S.adjustmentProposals.push(proposal);return {ok:true,proposal:proposal};
    });
  }
global.Lesson = {
    proposeAdjustment:proposeAdjustment,
    STATUS: STATUS, STEP_STATUS: STEP_STATUS, TASK_STATUS: TASK_STATUS, STATUS_CN: STATUS_CN,
    MODE: MODE, GENERATOR_ID: GENERATOR_ID, GENERATOR_SPEC: GENERATOR_SPEC, LIVE: LIVE,
    ERROR_CODES: ERROR_CODES,
    prepare: prepare, regenerate: regenerate, getLesson: getLesson, dailyTasks: dailyTasks, getTask: getTask, getStep: getStep,
    // AI 备课（V5）
    buildDaySnapshot: buildDaySnapshot, prepareAsync: prepareAsync, assembleLesson: assembleLesson,
    cancelGeneration: cancelGeneration, generationActive: function () { return !!GEN.active; },
    getHistoryVersion: getHistoryVersion, healStalePreparation: healStalePreparation,
    startLesson: startLesson, pushHistory: pushHistory, saveSafe: saveSafe,
    dailyTemplates: function () { return Object.keys(TEMPLATE_CN); },
    buttonOf: buttonOf, statusLabel: statusLabel, progress: progress,
    gradeAnswer: gradeAnswer, missingOutputs: missingOutputs,
    hint: hint, submitAnswer: submitAnswer, completeStep: completeStep, completeTask: completeTask,
    completeLesson: completeLesson, integrity: integrity, exportLesson: exportLesson,
    getMastery: getMastery, masteryBand: masteryBand, prerequisiteCheck: prerequisiteCheck
  };
})(window);
