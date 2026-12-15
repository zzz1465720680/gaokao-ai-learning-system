/* Subject catalog and independent progress. English stable IDs and data stay intact. */
(function (global) {
  'use strict';
  // Content registration is static data. This checksum detects accidental mixed
  // build artifacts; it is not an authentication boundary for hostile same-origin JS.
  function contentCanonical(value) {
    if (Array.isArray(value)) return '[' + value.map(contentCanonical).join(',') + ']';
    if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map(function (k) { return JSON.stringify(k) + ':' + contentCanonical(value[k]); }).join(',') + '}';
    return JSON.stringify(value);
  }
  function contentFingerprint(value) {
    var hash = 2166136261, len = 0;
    function feedStr(s) {
      var n = s.length;
      len += n;
      for (var i = 0; i < n; i++) hash = Math.imul(hash ^ s.charCodeAt(i), 16777619) >>> 0;
    }
    function feedChar(code) {
      len += 1;
      hash = Math.imul(hash ^ code, 16777619) >>> 0;
    }
    function walk(val, inArray) {
      if (Array.isArray(val)) {
        feedChar(91);
        for (var i = 0; i < val.length; i++) {
          if (i > 0) feedChar(44);
          walk(val[i], true);
        }
        feedChar(93);
        return;
      }
      if (val && typeof val === 'object') {
        feedChar(123);
        var ks = Object.keys(val).sort();
        for (var j = 0; j < ks.length; j++) {
          if (j > 0) feedChar(44);
          feedStr(JSON.stringify(ks[j]));
          feedChar(58);
          walk(val[ks[j]], false);
        }
        feedChar(125);
        return;
      }
      var prim = JSON.stringify(val);
      if (prim === undefined) {
        if (!inArray) feedStr('undefined');
      } else {
        feedStr(prim);
      }
    }
    walk(value, false);
    return len + ':' + ('00000000' + hash.toString(16)).slice(-8);
  }
  function contentPackageValid(id) {
    try {
      var data = global.SCIENCE_GUIDES, g = data && data.guides[id], registry = data && data.content_plugins;
      var row = registry && registry.schema === 'gaokao-content-runtime-1' && registry.packages && g && registry.packages[g.content_package];
      if (!row || g.subject !== 'physics' || row.adapter !== 'physics-v2-original-pair' || row.contract !== 'physics-content-plugin-v1' ||
          !Array.isArray(row.knowledge_ids) || row.knowledge_ids.indexOf(id) < 0 || g.reference_examples_contract !== row.contract ||
          !g.author_provenance || g.author_provenance.head !== row.author_head || g.author_provenance.task !== g.content_package ||
          !row.guide_fingerprints || row.guide_fingerprints[id] !== contentFingerprint(g)) return false;
      var figures = global.PHYSICS_KINEMATICS_FIGURES;
      var examples = figures.examples.filter(function (r) { return r.knowledge_id === id; });
      var questions = figures.questions.filter(function (r) { return r.question_id.slice(0, r.question_id.lastIndexOf('-')) === id; });
      var keys = Array.from(new Set([].concat.apply([], examples.map(function (r) { return [r.given, r.solution]; })).concat(questions.map(function (r) { return r.given; })))).sort(), selected = {};
      keys.forEach(function (k) { if (!figures.figures[k]) throw Error('Missing registered figure'); selected[k] = figures.figures[k]; });
      return !!row.figure_fingerprints && row.figure_fingerprints[id] === contentFingerprint({ examples: examples, questions: questions, figures: selected });
    } catch (_) { return false; }
  }
  // Fixed migration inventory cannot disappear when a registry or guide is
  // omitted from a mixed deployment. It grants no scoring/storage capability.
  // BEGIN GENERATED BIOLOGY TRUSTED INVENTORY
  var biologyTrustedPackages = [{"id":"biology-organelles-transport-five","adapter":"biology-organelles-legacy-v1","contract":"biology-organelles-transport-five-v1","author_head":"9a91ed0912c0617a2eccdcf70188081d8d0d9a42","knowledge_ids":["BIO-CELL-0012","BIO-CELL-0013","BIO-CELL-0014","BIO-CELL-0015","BIO-CELL-0017"]},{"id":"biology-enzymes-atp-respiration-five","adapter":"biology-enzymes-legacy-v1","contract":"biology-enzymes-atp-respiration-five-v1","author_head":"736021f9cd2d7fdd72374bb259ef83db452cd6d5","knowledge_ids":["BIO-CELL-0018","BIO-CELL-0019","BIO-CELL-0020","BIO-CELL-0016","BIO-CELL-0021"]},{"id":"biology-succession-energy-five","adapter":"biology-succession-preserved-v1","contract":"biology-succession-energy-five-v1","author_head":"9c592309f1df696fccefaa81cbe1eba22f85cb97","knowledge_ids":["BIO-ECO-0009","BIO-ECO-0010","BIO-ECO-0011","BIO-ECO-0013","BIO-ECO-0014"]},{"id":"biology-cycles-stability-five","adapter":"biology-cycles-preserved-v1","contract":"biology-cycles-stability-five-v1","author_head":"461567e5cfacce2d541eeb7d69fe3aa4a08d98fd","knowledge_ids":["BIO-ECO-0015","BIO-ECO-0016","BIO-ECO-0017","BIO-ECO-0018","BIO-ECO-0019"]},{"id":"biology-conservation-fermentation-five","adapter":"biology-conservation-preserved-v1","contract":"biology-conservation-fermentation-five-v1","author_head":"a231993a2e4d2dcc4245a90491937bf12e1cb888","knowledge_ids":["BIO-ECO-0020","BIO-ECO-0021","BIO-ECO-0022","BIO-TECH-0001","BIO-TECH-0002"]},{"id":"biology-microbiology-evidence-five","adapter":"biology-microbiology-preserved-v1","contract":"biology-microbiology-evidence-five-v1","author_head":"7a9131aa870d529a68fb357b2098d9b60987a15d","knowledge_ids":["BIO-TECH-0003","BIO-TECH-0004","BIO-TECH-0005","BIO-TECH-0006","BIO-TECH-0008"]},{"id":"biology-cell-engineering-five","adapter":"biology-cell-engineering-preserved-v1","contract":"biology-cell-engineering-five-v1","author_head":"f3a42eea4101102554d5b06ee7a42d11d1099e8a","knowledge_ids":["BIO-TECH-0009","BIO-TECH-0010","BIO-TECH-0011","BIO-TECH-0012","BIO-TECH-0013"]},{"id":"biology-embryos-dna-tools-five","adapter":"biology-embryos-preserved-v1","contract":"biology-embryos-dna-tools-five-v1","author_head":"9dfb743d2cf3def056872e9fd2303a3e308d5853","knowledge_ids":["BIO-TECH-0014","BIO-TECH-0015","BIO-TECH-0016","BIO-TECH-0017","BIO-TECH-0018"]},{"id":"biology-expression-verification-five","adapter":"biology-expression-preserved-v1","contract":"biology-expression-verification-five-v1","author_head":"5a7235e637df2fe32df9c3ee1fa604497ade5a54","knowledge_ids":["BIO-TECH-0019","BIO-TECH-0021","BIO-TECH-0022","BIO-TECH-0023","BIO-TECH-0024"]},{"id":"biology-biosafety-microscopy-five","adapter":"biology-biosafety-preserved-v1","contract":"biology-biosafety-microscopy-five-v1","author_head":"b259be6f57a77785629403fbf4f54fb7bbc4fa4e","knowledge_ids":["BIO-TECH-0025","BIO-TECH-0026","BIO-TECH-0027","BIO-TECH-0028","BIO-EXPT-0001"]},{"id":"biology-observation-controls-five","adapter":"biology-observation-preserved-v1","contract":"biology-observation-controls-five-v1","author_head":"8c9938245cf5735917b2e19ff4c1605188ed83ca","knowledge_ids":["BIO-EXPT-0002","BIO-EXPT-0003","BIO-EXPT-0004","BIO-EXPT-0005","BIO-EXPT-0006"]},{"id":"biology-quantitative-experiments-five","adapter":"biology-quantitative-preserved-v1","contract":"biology-quantitative-experiments-five-v1","author_head":"ad7fa4a68e3521b9329456262d3c8de1f9dbfe08","knowledge_ids":["BIO-EXPT-0008","BIO-EXPT-0009","BIO-EXPT-0010","BIO-EXPT-0011","BIO-EXPT-0012"]},{"id":"biology-calibration-evidence-four","adapter":"biology-calibration-preserved-v1","contract":"biology-calibration-evidence-four-v1","author_head":"cb5b247c4077162978c2e242f2106033451ca582","knowledge_ids":["BIO-EXPT-0013","BIO-EXPT-0014","BIO-EXPT-0015","BIO-EXPT-0016"]}];
  // END GENERATED BIOLOGY TRUSTED INVENTORY
  function biologyPluginRequired(id) {
    return biologyTrustedPackages.some(function (p) { return p.knowledge_ids.indexOf(id) >= 0; });
  }
  function biologyPackageValid(id) {
    try {
      var registry = global.BIOLOGY_CONTENT_PLUGINS, data = global.SCIENCE_GUIDES;
      var g = data && data.guides && data.guides[id], biology = global.BIOLOGY_CONTENT;
      if (!biologyPluginRequired(id) || !g || g.subject !== 'biology' || !registry ||
          registry.schema !== 'biology-content-runtime-v1' || Object.keys(registry).sort().join(',') !== 'packages,schema' ||
          !registry.packages || JSON.stringify(Object.keys(registry.packages)) !== JSON.stringify(biologyTrustedPackages.map(function (p) { return p.id; }))) return false;
      var owners = Object.create(null), names = Object.create(null), selected = null;
      // Validate the whole trusted identity inventory before selecting a row.
      // Removed packages, unknown adapters and cross-package ID conflicts close.
      for (var i = 0; i < biologyTrustedPackages.length; i++) {
        var profile = biologyTrustedPackages[i], row = registry.packages[profile.id];
        if (names[profile.id] || !row || Object.keys(row).sort().join(',') !== 'adapter,author_head,contract,guide_fingerprints,knowledge_ids,source_fingerprints' ||
            row.adapter !== profile.adapter || row.contract !== profile.contract || row.author_head !== profile.author_head ||
            JSON.stringify(row.knowledge_ids) !== JSON.stringify(profile.knowledge_ids) ||
            !row.guide_fingerprints || !row.source_fingerprints ||
            JSON.stringify(Object.keys(row.guide_fingerprints).sort()) !== JSON.stringify(profile.knowledge_ids.slice().sort()) ||
            JSON.stringify(Object.keys(row.source_fingerprints).sort()) !== JSON.stringify(profile.knowledge_ids.slice().sort())) return false;
        names[profile.id] = true;
        for (var j = 0; j < profile.knowledge_ids.length; j++) {
          var kid = profile.knowledge_ids[j];
          if (owners[kid]) return false;
          owners[kid] = profile.id;
          if (kid === id) selected = row;
        }
      }
      if (!selected || selected.guide_fingerprints[id] !== contentFingerprint(g)) return false;
      var questions = {};
      g.review_question_ids.forEach(function (qid) { if (!biology.questions[qid]) throw Error('Missing biology reference'); questions[qid] = biology.questions[qid]; });
      var source = { card: biology.cards.find(function (c) { return c.id === id; }),
        lesson: biology.lessons.find(function (l) { return l.id === id; }), questions: questions };
      return selected.source_fingerprints[id] === contentFingerprint(source);
    } catch (_) { return false; }
  }
  function biologyVisualValid(v) {
    if (!v || !biologyPackageValid(v.knowledge_id)) return false;
    var g = global.SCIENCE_GUIDES.guides[v.knowledge_id], e = g.examples[v.example_index];
    return !!e && ['question','analysis','conclusion'].indexOf(v.stage) >= 0 &&
      contentCanonical(v) === contentCanonical(e['biology_' + v.stage + '_diagram']);
  }
  global.ContentPackages = { valid: contentPackageValid, biologyRequired: biologyPluginRequired,
    biologyValid: biologyPackageValid, biologyVisualValid: biologyVisualValid };
  var datasets = { physics: global.PHYSICS_CONTENT, math: global.MATH_CONTENT, chemistry: global.CHEMISTRY_CONTENT, biology: global.BIOLOGY_CONTENT };
  if (global.CHINESE_CONTENT) datasets.chinese = global.CHINESE_CONTENT;
  var registry = {
    english: { id: 'english', name: '英语', enabled: true },
    physics: { id: 'physics', name: '物理', enabled: !!datasets.physics },
    math: { id: 'math', name: '数学', enabled: !!datasets.math },
    chemistry: { id: 'chemistry', name: '化学', enabled: !!datasets.chemistry },
    biology: { id: 'biology', name: '生物', enabled: !!datasets.biology }
  };
  if (datasets.chinese) registry.chinese = { id: 'chinese', name: '语文', enabled: true };
  var skillTopics = {}, englishModules = {};
  COURSE.modules.forEach(function (m) { englishModules[m.id] = { id: m.id, name: m.nameCn, goal: '' }; });
  Object.keys(COURSE.knowledgeMap).forEach(function (mid) {
    COURSE.knowledgeMap[mid].categories.forEach(function (c) {
      c.topics.forEach(function (t) { t.skills.forEach(function (s) { skillTopics[s.id] = t.nameCn; }); });
    });
  });
  var cards = { english: KNOWLEDGE_BASE.entries };
  Object.keys(datasets).forEach(function (sid) { if (datasets[sid]) cards[sid] = datasets[sid].cards; });
  var byId = {}, lessons = {};
  Object.keys(cards).forEach(function (sid) {
    byId[sid] = {}; cards[sid].forEach(function (x) { byId[sid][x.id] = x; });
    lessons[sid] = sid === 'english' ? COURSE_CONTENT.lessons : datasets[sid].lessons;
  });
  function active() { var id = Store.get().ui.activeSubject; return registry[id] && registry[id].enabled ? id : 'english'; }
  function select(id) { if (!registry[id] || !registry[id].enabled) return false; Store.get().ui.activeSubject = id; Store.save(); return true; }
  function topic(card) { return card.topic || (card.skillIds || []).map(function (id) { return skillTopics[id]; }).find(Boolean) || '综合应用'; }
  function modules(sid) { return sid === 'english' ? COURSE.modules.map(function (m) { return englishModules[m.id]; }) : datasets[sid] ? datasets[sid].modules : []; }
  function moduleName(sid, mid) { var m = modules(sid).find(function (x) { return x.id === mid; }); return m ? m.name : mid; }
  function catalog(sid, kind) {
    if (kind === 'materials') {
      if (sid !== 'english') return [];
      var map = { listening: 'G', reading: 'C', gapfill: 'C', cloze: 'D', filling: 'E', writing: 'F', continuation: 'F' };
      var topics = { listening: '听力音频', reading: '阅读篇章', gapfill: '七选五', cloze: '完形篇章', filling: '语法填空篇章', writing: '应用文', continuation: '读后续写' };
      return Object.values(COURSE_CONTENT.materials).map(function (x) {
        return { id: x.id, title: x.title, module: map[x.type] || 'I', topic: topics[x.type] || x.type, description: x.type === 'listening' ? '音频、题目与隐藏文字稿' : '完整材料、练习与解析', source: x, kind: kind };
      });
    }
    return ((kind === 'kb' ? cards[sid] : lessons[sid]) || []).map(function (x) {
      var c = byId[sid][x.id];
      return { id: x.id, title: c.nameCn, module: c.module, topic: topic(c), level: c.level, description: c.what, source: x, card: c, kind: kind };
    });
  }
  function progress(sid, id, kind) {
    if (sid !== 'english') {
      var p = (Store.get().subjectLearning || {})[sid] || {}, c = (p.contexts || {})[id];
      if (!c || c.referenceOnly === true) return 'new';
      if (c.conceptReview && c.conceptReview.value === 'again' || Object.values(c.responses || {}).some(function (r) { return r.review === 'again' || r.review === 'teacher'; })) return 'weak';
      return c.completedAt ? 'done' : 'started';
    }
    var state = Engine.kbState(id).state;
    if (kind === 'kb' && ['WEAK', 'REINFORCEMENT'].indexOf(state) >= 0) return 'weak';
    var ctx = ((Store.get().contentLearning || {}).contexts || {})[(kind === 'materials' ? 'M:' : 'K:') + id];
    if (ctx && ctx.teaching && ctx.teaching.selfCheckedAt) return ctx.teaching.selfCheck === 'uncertain' ? 'weak' : 'done';
    if (ctx && ctx.completedAt) return 'done';
    return ctx && (ctx.readDone || ctx.teaching && ctx.teaching.updatedAt || Object.keys(ctx.responses || {}).length || Object.values(ctx.drafts || {}).some(Boolean)) ? 'started' : 'new';
  }
  function enabled() { return Object.keys(registry).filter(function (sid) { return registry[sid].enabled; }); }
  function connections(sid, id) {
    return (global.SUBJECT_CONNECTIONS || []).filter(function (x) {
      return x.from.subject === sid && (!id || x.from.id === id) || x.to.subject === sid && (!id || x.to.id === id);
    }).map(function (x) {
      var target = x.from.subject === sid ? x.to : x.from;
      return { subject: target.subject, id: target.id, title: x.title, reason: x.reason };
    });
  }
  global.Subjects = { registry: registry, active: active, select: select, enabled: enabled, data: function (sid) { return datasets[sid]; }, connections: connections, cards: function (sid) { return cards[sid] || []; },
    card: function (sid, id) { return (byId[sid] || {})[id]; }, modules: modules, moduleName: moduleName, topic: topic, catalog: catalog, progress: progress };

  /* ------------------------------------------------------------------ *
   * P2 统一课程模型（docs/25 模块 2）。
   * window.UNIFIED_LESSONS 由 js/data/unifiedLessons.js 提供；Node VM 回归
   * 测试不加载该文件，因此下面所有读取都做 null-safe 判空，缺失时一律
   * 走等价降级，行为与接入前完全一致，绝不抛错。
   * 只做「顺序/目录重排 + 统一读取接口」，不触碰任何 knowledge_id、题目
   * ID、题干、选项、题目顺序，也不碰 Store 的任何字段。
   * ------------------------------------------------------------------ */
  function unifiedData() {
    var u = global.UNIFIED_LESSONS;
    return u && typeof u === 'object' ? u : null;
  }
  function unifiedCurriculum(sid) {
    var u = unifiedData(), c = u && u.curriculum;
    return c && c[sid] && typeof c[sid] === 'object' ? c[sid] : null;
  }
  function unifiedLesson(id) {
    var u = unifiedData(), lessons = u && u.lessons;
    return lessons && lessons[id] && typeof lessons[id] === 'object' ? lessons[id] : null;
  }
  /* P2.5 任务 2：UNIFIED_LESSONS 新增题索引（由 tools/build_unified_lessons.py
     生成）。Node VM 回归测试不加载该文件，以下读取全部 null-safe 判空，缺失时
     返回空结果、绝不抛错、行为与接入前一致。只做「按题目 ID 可查」，不改任何
     基线题库、practice[]、学习字段或页面。 */
  function unifiedQuestionIndex() {
    var u = unifiedData(), idx = u && u.question_index;
    return idx && typeof idx === 'object' ? idx : null;
  }
  function unifiedQuestionOrder() {
    var u = unifiedData(), o = u && u.question_order;
    return o && typeof o === 'object' ? o : null;
  }
  function asArray(v) { return Array.isArray(v) ? v : (v == null || v === '' ? [] : [v]); }
  function legacyText(v) {
    if (v == null || v === '') return '';
    if (typeof v === 'string') return v;
    if (Array.isArray(v)) return v.map(legacyText).filter(Boolean).join('\n');
    if (typeof v === 'object') return legacyText(v.text || v.body || v.title || v.name || '');
    return String(v);
  }
  function uniqueStrings(list) {
    var out = [], seen = {};
    asArray(list).forEach(function (v) {
      var s = legacyText(v).trim();
      if (!s || seen[s]) return;
      seen[s] = true; out.push(s);
    });
    return out;
  }
  function clonePlain(value) {
    try { return JSON.parse(JSON.stringify(value)); } catch (_) { return null; }
  }
  function legacySteps(list) {
    return asArray(list).filter(Boolean).map(function (row) {
      if (typeof row === 'string') return { title: '', body: row };
      if (row && typeof row === 'object') return { title: legacyText(row.title || row.name || ''), body: legacyText(row.body || row.text || row.detail || row.diff || '') };
      return { title: '', body: legacyText(row) };
    }).filter(function (row) { return row.body; });
  }
  function legacyPracticeQuestion(sid, id, qid) {
    if (sid === 'english') {
      var cc = global.COURSE_CONTENT, q = cc && cc.questions && cc.questions[qid];
      if (q) return { prompt: q.prompt || '', options: asArray(q.options), answer: q.answer || q.answer_id || '', explain: q.explain || '', source: q.source || '' };
      var bank = global.QUESTION_BANK, rows = bank && bank.questions, found = null;
      asArray(rows).some(function (r) { if (r && (r.question_id === qid || r.id === qid)) { found = r; return true; } return false; });
      if (found) return { prompt: found.stem || found.prompt || '', options: found.options || [], answer: found.correct_answer || found.answer || '', explain: found.explanation || found.explain || '', source: found.source_type || '' };
      return null;
    }
    var data = datasets[sid], row = data && data.questions && data.questions[qid];
    if (row) return { prompt: row.prompt || '', options: asArray(row.options), answer: row.answer || '', explain: row.plain_explanation || '', rubric: asArray(row.rubric), source: row.source || '' };
    return null;
  }
  /* 旧课 card + guide + lesson -> 与 v3.1 相同的五段式字段。只做展示投影，
     返回的都是新对象，绝不改基线数据；题目 ID / 题干 / 答案原样引用。 */
  function adaptLegacyLesson(sid, id) {
    var card = (byId[sid] || {})[id] || {}, lessonsForSid = lessons[sid] || [];
    var lessonRow = null;
    for (var i = 0; i < lessonsForSid.length; i++) if (lessonsForSid[i] && lessonsForSid[i].id === id) { lessonRow = lessonsForSid[i]; break; }
    lessonRow = lessonRow || {};
    var guides = global.SCIENCE_GUIDES, gs = guides && guides.guides, guide = gs && gs[id] && gs[id].subject === sid ? gs[id] : null;
    var englishGuides = global.TEACHING_GUIDES, egMap = englishGuides && englishGuides.guides;
    var englishGuide = sid === 'english' && egMap ? (egMap[id] || null) : null;
    var subjectName = (registry[sid] && registry[sid].name) || sid;
    var moduleLabel = moduleName(sid, card.module || lessonRow.module || '');
    var topicLabel = topic(card) || lessonRow.topic || '';

    var intro = legacyText(card.why || lessonRow.why || card.what || '');
    var positioning = (subjectName + (moduleLabel ? ' · ' + moduleLabel : '') + (topicLabel ? ' · ' + topicLabel : '') + '：' +
      legacyText(lessonRow.title || card.nameCn || id));
    function section(title, parts) {
      var body = asArray(parts).map(legacyText).filter(function (x) { return x && x.trim(); }).join('\n\n');
      if (!body) return null;
      return { title: title, body: body };
    }
    var sections = [
      section('概念与适用条件', [card.what || lessonRow.what, card.conditions || lessonRow.conditions]),
      section('规则与公式', [card.rules || lessonRow.rules, card.formula || lessonRow.formula, card.positives, card.negatives]),
      section('考试中的用法', [card.examHow, card.examTraps, card.trainItems]),
      section('学习目标与记忆线索', [lessonRow.objectives, card.learning_objectives, card.memory_tips])
    ].filter(Boolean);
    // 深讲 guide 的小节材料若存在，追加为"深讲推导"一节（只读投影）。
    if (guide) sections.push(section('深讲推导', [guide.scope, guide.recap, guide.concept_review && guide.concept_review.body]));
    if (englishGuide) sections.push(section('精讲补充', [englishGuide.intro, englishGuide.explain, englishGuide.summary]));
    if (!sections.length) sections.push({ title: '本课要点', body: legacyText(card.what || card.nameCn || id) });

    var examples = asArray(card.examples || lessonRow.examples).filter(Boolean).map(function (e, idx) {
      var ex = { title: e.title || ('原课程例题 ' + (idx + 1)), problem: [e.en, e.zh || e.problem].filter(Boolean).join('\n'),
        think: legacyText(e.think || e.question), answer: legacyText(e.analysis || e.answer), takeaway: legacyText(e.transfer || e.takeaway) };
      if (e.options) ex.options = asArray(e.options);
      if (e.steps) ex.steps = legacySteps(e.steps);
      return ex;
    });
    if (!examples.length && lessonRow.worked_examples) {
      examples = asArray(lessonRow.worked_examples).filter(Boolean).map(function (e, idx) {
        return { title: e.title || ('原课程例题 ' + (idx + 1)), problem: [e.en, e.zh || e.problem].filter(Boolean).join('\n'),
          answer: legacyText(e.analysis || e.answer), steps: legacySteps(e.steps) };
      });
    }
    var pitfalls = uniqueStrings([].concat(asArray(card.pitfalls || lessonRow.pitfalls), asArray(card.typicalErrors),
      asArray(card.examTraps), guide && asArray(guide.pitfalls), englishGuide && asArray(englishGuide.pitfalls)));
    var summary = uniqueStrings([].concat(asArray(card.rules || lessonRow.rules), asArray(card.memory_tips),
      guide && asArray(guide.recap), englishGuide && asArray(englishGuide.summary),
      asArray((lessonRow.objectives || []).map(legacyText))));
    if (!summary.length) summary = [legacyText(card.what || card.nameCn || id)].filter(Boolean);

    // 原题 ID 与顺序是学习记录锚点：沿用 lesson.question_ids / extension_ids，
    // 不去重、不改顺序；缺这些字段时才回退到 card 的题库 ID。
    var practiceIds = asArray(lessonRow.question_ids).concat(asArray(lessonRow.extension_ids));
    if (!practiceIds.length) practiceIds = asArray(card.question_ids);
    practiceIds = practiceIds.filter(function (qid) { return qid != null && qid !== ''; });
    var practice = practiceIds.slice();
    var practice_guides = [];
    practiceIds.forEach(function (qid) {
      var q = legacyPracticeQuestion(sid, id, qid), row = { question_id: qid, steps: [], mistake: '' };
      if (q) {
        row.steps = legacySteps([{ title: '审题', body: q.prompt }, { title: '参考答案', body: q.answer }, { title: '解析', body: q.explain }]);
        if (q.rubric && q.rubric.length) row.steps.push({ title: '评分要点', body: legacyText(q.rubric) });
        row.mistake = uniqueStrings([].concat(asArray(card.pitfalls), asArray(card.typicalErrors))).slice(0, 1).join('');
      }
      practice_guides.push(row);
    });

    return {
      id: id, subject: sid, chapter: moduleLabel || subjectName, section: topicLabel,
      title: lessonRow.title || card.nameCn || id, prerequisites: asArray(lessonRow.prerequisites || card.prereq),
      intro: intro, positioning: positioning, sections: sections, examples: examples,
      pitfalls: pitfalls, summary: summary, practice: practice, practice_guides: practice_guides,
      isUnifiedV3: false
    };
  }
  function isUnifiedV3(sid, id) {
    var v3 = unifiedLesson(id);
    return !!(v3 && (!sid || !v3.subject || v3.subject === sid));
  }
  function getUnifiedLesson(sid, id) {
    var v3 = unifiedLesson(id);
    if (!v3) {
      if (!(byId[sid] || {})[id]) return null;
      return adaptLegacyLesson(sid, id);
    }
    var out = clonePlain(v3);
    if (!out || typeof out !== 'object') return adaptLegacyLesson(sid, id);
    out.isUnifiedV3 = true;
    return out;
  }
  function estimatedMinutes(sid, id) {
    var u = unifiedLesson(id);
    if (u && (!sid || !u.subject || u.subject === sid) &&
        typeof u.estimated_minutes === 'number' && isFinite(u.estimated_minutes) && u.estimated_minutes > 0) {
      return u.estimated_minutes;
    }
    if (sid && sid !== 'english') {
      var list = lessons[sid] || [];
      for (var i = 0; i < list.length; i++) {
        var l = list[i];
        if (l && (l.id === id || l.knowledge_id === id)) {
          if (typeof l.minutes === 'number' && isFinite(l.minutes) && l.minutes > 0) return l.minutes;
          break;
        }
      }
    }
    return null;
  }
  /* P2.5 任务 2：新增题「按题目 ID 可查」的只读查找函数。数据来源仅为
     UNIFIED_LESSONS.question_index / question_order（构建器生成）。全是纯查询：
     不改基线题库、不改 createLearner 的 questionIds/question、不碰 Store、
     不碰任何页面与补习调度。Node VM 回归测试不加载 unifiedLessons.js，上述
     unifiedQuestionIndex/Order 已做 null-safe 判空，缺失时一律返回空结果。 */
  function projectNewQuestion(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var opts = Array.isArray(raw.options) ? raw.options.slice() : [];
    var isMcq = opts.length > 0;
    var qType = raw.type === 'mcq' || raw.type === 'fill' || raw.type === 'open' ? raw.type : (isMcq ? 'mcq' : 'fill');
    var optIds = isMcq ? opts.map(function (_, i) { return String.fromCharCode(65 + i); }) : [];
    var ans = raw.answer != null ? String(raw.answer).trim() : '';
    var analysis = Array.isArray(raw.analysis) ? raw.analysis.slice() : [];
    var accepted = Array.isArray(raw.accepted) ? raw.accepted.slice() : [];
    var rubric = Array.isArray(raw.rubric) ? raw.rubric.slice() : (raw.rubric ? [String(raw.rubric)] : []);
    var maxScore = (typeof raw.max_score === 'number' && isFinite(raw.max_score) && raw.max_score > 0)
      ? raw.max_score
      : ((typeof raw.maxScore === 'number' && isFinite(raw.maxScore) && raw.maxScore > 0) ? raw.maxScore : undefined);
    var explain = analysis.length ? analysis.join('\n') : (raw.explain || raw.explanation || '');
    var out = {
      id: raw.id,
      question_id: raw.id,
      knowledge_id: raw.knowledge_id || '',
      subject: raw.subject || '',
      role: raw.role || 'required',
      stage: raw.role === 'retest' ? 'delayed' : 'initial',
      placeholder: !!raw.placeholder,
      type: qType,
      prompt: raw.stem || raw.prompt || '',
      stem: raw.stem || raw.prompt || '',
      context: raw.context || '',
      options: opts,
      option_ids: optIds,
      answer: ans,
      answer_id: isMcq ? (ans || 'A') : undefined,
      accepted: accepted,
      rubric: rubric,
      max_score: maxScore,
      explain: explain,
      explanation: explain,
      plain_explanation: explain,
      analysis: analysis,
      origin: raw.origin || 'original',
      source: raw.source || ''
    };
    if (Array.isArray(raw.knowledge_ids) && raw.knowledge_ids.length) {
      out.knowledge_ids = raw.knowledge_ids.slice();
    }
    if (Array.isArray(raw.tested_knowledge_ids) && raw.tested_knowledge_ids.length) {
      out.tested_knowledge_ids = raw.tested_knowledge_ids.slice();
    } else if (Array.isArray(raw.knowledge_ids) && raw.knowledge_ids.length) {
      out.tested_knowledge_ids = raw.knowledge_ids.slice();
    } else {
      var fallbackKids = [];
      if (raw.knowledge_id) fallbackKids.push(raw.knowledge_id);
      if (Array.isArray(raw.secondary_ids)) fallbackKids = fallbackKids.concat(raw.secondary_ids);
      if (Array.isArray(raw.secondary_knowledge_ids)) fallbackKids = fallbackKids.concat(raw.secondary_knowledge_ids);
      if (fallbackKids.length) out.tested_knowledge_ids = uniqueStrings(fallbackKids);
    }
    if (raw.unlock_kid) out.unlock_kid = raw.unlock_kid;
    if (typeof raw.unlock_order === 'number') out.unlock_order = raw.unlock_order;
    if (raw.origin_lesson_id) out.origin_lesson_id = raw.origin_lesson_id;
    if (raw.qbank_ref) out.qbank_ref = raw.qbank_ref;
    if (raw.route_reason) out.route_reason = raw.route_reason;
    if (raw.routed === true || raw.role === 'routed') out.routed = true;
    if (Array.isArray(raw.figures) && raw.figures.length) {
      out.figures = clonePlain(raw.figures) || raw.figures.slice();
    }
    if (Array.isArray(raw.hints) && raw.hints.length) {
      out.hints = raw.hints.slice();
    }
    if (typeof raw.zh_instruction === 'string' && raw.zh_instruction.trim()) {
      out.zh_instruction = raw.zh_instruction;
    }
    if (Array.isArray(raw.zh_chunks) && raw.zh_chunks.length) {
      out.zh_chunks = clonePlain(raw.zh_chunks) || raw.zh_chunks.slice();
    }
    if (typeof raw.retire_retry_to === 'string' && raw.retire_retry_to.trim()) {
      out.retire_retry_to = raw.retire_retry_to.trim();
    }
    if (typeof raw.tier === 'string' && raw.tier.trim()) {
      out.tier = raw.tier.trim();
    }
    if (typeof raw.difficulty === 'string' && raw.difficulty.trim()) {
      out.difficulty = raw.difficulty.trim();
    }
    return out;
  }
  function practiceVersion(sid, id) {
    var v3 = unifiedLesson(id);
    if (!v3 || (sid && v3.subject && v3.subject !== sid)) return '';
    return typeof v3.practice_version === 'string' ? v3.practice_version : '';
  }
  function getPracticeVersion(sid, id) {
    return practiceVersion(sid, id);
  }
  function isV4(sid, id) {
    return practiceVersion(sid, id) === 'v4';
  }
  function curriculumOrder(sid) {
    var cur = unifiedCurriculum(sid);
    if (cur && Array.isArray(cur.order)) return cur.order.slice();
    if (sid !== 'english' && datasets[sid] && Array.isArray(datasets[sid].order)) return datasets[sid].order.slice();
    return (cards[sid] || []).map(function (c) { return c.id; });
  }
  function curriculumPosition(sid, kid) {
    if (!kid) return -1;
    return curriculumOrder(sid).indexOf(kid);
  }
  function skippedInfo(sid, id) {
    var cur = unifiedCurriculum(sid);
    var sk = cur && cur.skipped;
    return (sk && id && Object.prototype.hasOwnProperty.call(sk, id)) ? sk[id] : null;
  }
  function mergedInto(sid, id) {
    var cur = unifiedCurriculum(sid);
    var m = cur && cur.merged_into;
    return (m && id && Array.isArray(m[id])) ? m[id].slice() : [];
  }
  function plannedLessons(sid) {
    var cur = unifiedCurriculum(sid);
    return (cur && Array.isArray(cur.planned)) ? cur.planned.slice() : [];
  }
  function isSoftPrereq(sid, id, prereqId) {
    var cur = unifiedCurriculum(sid);
    var sp = cur && cur.soft_prereqs && cur.soft_prereqs[id];
    return !!(Array.isArray(sp) && sp.indexOf(prereqId) >= 0);
  }
  function learnedKnowledgeSet(sid) {
    var out = {}, s = global.Store && Store.get ? Store.get() : null;
    if (!s || !sid) return out;
    if (sid === 'english') {
      var eCtx = (s.contentLearning && s.contentLearning.contexts) || {};
      Object.keys(eCtx).forEach(function (key) {
        if (key.indexOf('K:') !== 0) return;
        var c = eCtx[key];
        if (!c) return;
        var done = !!(c.completedAt || (c.teaching && c.teaching.selfCheckedAt) ||
          (Array.isArray(c.history) && c.history.some(function (r) { return r && (r.completedAt || (r.teaching && r.teaching.selfCheckedAt)); })));
        if (done) out[key.slice(2)] = true;
      });
      return out;
    }
    var sub = (s.subjectLearning && s.subjectLearning[sid]) || {};
    var ctxs = sub.contexts || {};
    Object.keys(ctxs).forEach(function (kid) {
      var c = ctxs[kid];
      if (!c) return;
      var done = !!(c.completedAt || (Array.isArray(c.history) && c.history.some(function (r) { return r && r.completedAt; })));
      if (done) out[kid] = true;
    });
    return out;
  }
  function questionKnowledgeIds(q, fallbackKid) {
    if (!q || typeof q !== 'object') return fallbackKid ? [fallbackKid] : [];
    var raw = [];
    if (Array.isArray(q.tested_knowledge_ids) && q.tested_knowledge_ids.length) {
      raw = q.tested_knowledge_ids;
    } else if (Array.isArray(q.knowledge_ids) && q.knowledge_ids.length) {
      raw = q.knowledge_ids;
    } else {
      if (q.knowledge_id) raw.push(q.knowledge_id);
      if (Array.isArray(q.secondary_ids)) raw = raw.concat(q.secondary_ids);
      if (Array.isArray(q.secondary_knowledge_ids)) raw = raw.concat(q.secondary_knowledge_ids);
    }
    if (!raw.length && fallbackKid) raw = [fallbackKid];
    return uniqueStrings(raw);
  }
  function questionUnlockInfo(sid, q, opts) {
    if (global.ReviewSelector && typeof global.ReviewSelector.questionUnlockInfo === 'function') {
      return global.ReviewSelector.questionUnlockInfo(sid, q, opts);
    }
    var tested = questionKnowledgeIds(q, (opts && opts.fallbackKid) || '');
    return { unlocked: true, tested: tested, missing: [], total: tested.length, learnedCount: tested.length, unlockKid: (q && q.unlock_kid) || tested[tested.length - 1] || '', unlockOrder: -1, mode: (opts && opts.mode) || 'learned' };
  }
  function routedQuestionMap() {
    var u = unifiedData(), m = u && u.routed_questions;
    return m && typeof m === 'object' ? m : null;
  }
  function routedByUnlockMap() {
    var u = unifiedData(), m = u && u.routed_by_unlock;
    return m && typeof m === 'object' ? m : null;
  }
  function routedQuestionsForUnlock(sid, unlockKid) {
    var map = routedQuestionMap(), byU = routedByUnlockMap();
    if (!map || !byU || !Array.isArray(byU[unlockKid])) return [];
    var out = [];
    byU[unlockKid].forEach(function (qid) {
      var raw = map[qid];
      if (raw && (!sid || raw.subject === sid)) {
        var proj = projectNewQuestion(clonePlain(raw));
        if (proj) out.push(proj);
      }
    });
    return out;
  }
  function routedQuestionsBySubject(sid) {
    var map = routedQuestionMap();
    if (!map) return [];
    var out = [];
    Object.keys(map).forEach(function (qid) {
      var raw = map[qid];
      if (raw && (!sid || raw.subject === sid)) {
        var proj = projectNewQuestion(clonePlain(raw));
        if (proj) out.push(proj);
      }
    });
    return out;
  }
  function unlockedSynthesisPool(sid, opts) {
    if (global.ReviewSelector && typeof global.ReviewSelector.unlockedSynthesisPool === 'function') {
      return global.ReviewSelector.unlockedSynthesisPool(sid, opts);
    }
    return { unlocked: [], locked: [], nearLocked: [], learnedCount: 0 };
  }
  function newQuestionById(qid) {
    var idx = unifiedQuestionIndex(), q = idx && idx[qid];
    return q && typeof q === 'object' ? projectNewQuestion(clonePlain(q)) : null;
  }
  function newQuestionsForLesson(id) {
    var idx = unifiedQuestionIndex(), ord = unifiedQuestionOrder(), ids = ord && ord[id];
    if (!idx || !Array.isArray(ids)) return [];
    var out = [];
    ids.forEach(function (qid) {
      var q = idx[qid];
      if (q && typeof q === 'object') out.push(projectNewQuestion(clonePlain(q)));
    });
    return out;
  }
  var _newQPoolCache = { idx: null, count: -1, byKey: null, byKid: null };
  function getNewQuestionPoolIndex(idx) {
    var keys = Object.keys(idx);
    if (_newQPoolCache.idx === idx && _newQPoolCache.count === keys.length && _newQPoolCache.byKey) {
      return _newQPoolCache;
    }
    var byKey = Object.create(null);
    var byKid = Object.create(null);
    for (var i = 0; i < keys.length; i++) {
      var q = idx[keys[i]];
      if (!q || typeof q !== 'object' || q.role === 'routed' || !q.knowledge_id) continue;
      var qKid = q.knowledge_id;
      (byKid[qKid] = byKid[qKid] || []).push(q);
      if (q.subject) {
        var sk = q.subject + ':' + qKid;
        (byKey[sk] = byKey[sk] || []).push(q);
      }
    }
    _newQPoolCache.idx = idx;
    _newQPoolCache.count = keys.length;
    _newQPoolCache.byKey = byKey;
    _newQPoolCache.byKid = byKid;
    return _newQPoolCache;
  }
  function newQuestionPool(sid, kid) {
    var idx = unifiedQuestionIndex();
    if (!idx || !kid) return [];
    var cache = getNewQuestionPoolIndex(idx);
    var list = sid ? cache.byKey[sid + ':' + kid] : cache.byKid[kid];
    if (!list || !list.length) return [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      out.push(projectNewQuestion(clonePlain(list[i])));
    }
    return out;
  }
  function requiredQuestionsForLesson(sid, id) {
    return newQuestionsForLesson(id).filter(function (q) {
      return q && (!sid || !q.subject || q.subject === sid) && q.role !== 'retest';
    });
  }
  function retestQuestionsForLesson(sid, id) {
    return newQuestionsForLesson(id).filter(function (q) {
      return q && (!sid || !q.subject || q.subject === sid) && q.role === 'retest';
    });
  }
  var UNIFIED_REVIEW_INTERVALS = [2, 5, 12, 25, 45];
  var LEGACY_REVIEW_INTERVALS = [1, 3, 7, 14, 30];
  function cleanStreakForContext(c, sid, kid) {
    if (global.ReviewPolicy && typeof global.ReviewPolicy.cleanStreakForContext === 'function') {
      return global.ReviewPolicy.cleanStreakForContext(c, sid, kid);
    }
    if (!c) return 0;
    var resps = c.responses || {}, ks = Object.keys(resps);
    if (!ks.length) return 0;
    for (var i = 0; i < ks.length; i++) {
      var rv = resps[ks[i]];
      if (rv && (rv.correct === false || rv.review === 'again' || rv.review === 'teacher' || rv.review === 'uncertain' || isResponseHintUsed(rv))) return 0;
    }
    return 1;
  }
  function nextReviewInterval(round, hasWrongOrDoubt, isUnified, opts) {
    if (global.ReviewPolicy && typeof global.ReviewPolicy.nextReviewInterval === 'function') {
      return global.ReviewPolicy.nextReviewInterval(round, hasWrongOrDoubt, isUnified, opts);
    }
    if (hasWrongOrDoubt || (opts && opts.hasHintedCorrect)) return 1;
    var r = Math.max(1, Number(round) || 1), table = isUnified ? UNIFIED_REVIEW_INTERVALS : LEGACY_REVIEW_INTERVALS;
    if (isUnified && opts && typeof opts.cleanStreak === 'number' && opts.cleanStreak >= 1 && r >= 3 && opts.cleanStreak < r) r = Math.min(r, opts.cleanStreak + 1);
    return table[Math.min(r - 1, table.length - 1)];
  }
  function normalizeHelpLevel(level) { var n = Math.floor(Number(level)); return (!isFinite(n) || n <= 0) ? 0 : (n >= 2 ? 2 : 1); }
  function isResponseHintUsed(r) { return !!(r && (r.hint_used === true || r.usedHint === true || Number(r.help_level) > 0 || Number(r.hint_level) > 0)); }
  function countHintUsedResponses(c) {
    var resps = (c && c.responses) || {}, n = 0;
    Object.keys(resps).forEach(function (k) { if (isResponseHintUsed(resps[k])) n += 1; });
    return n;
  }
  function hasHintedCorrectResponse(c) {
    var resps = (c && c.responses) || {};
    return Object.keys(resps).some(function (k) { var r = resps[k]; return r && r.correct === true && isResponseHintUsed(r); });
  }
  /* 复习抽题与防超纲解锁已垂直迁出至 js/core/review_selector.js（严守 A5 单文件棘轮），此处保留 null-safe 转发壳兼容未载入新文件的旧测试 */
  function projectQBank5Question(raw, sid, kid) {
    if (global.ReviewSelector && typeof global.ReviewSelector.projectQBank5Question === 'function') {
      return global.ReviewSelector.projectQBank5Question(raw, sid, kid);
    }
    return null;
  }
  function resolveQuestionInHistory(ctx, qid) {
    if (global.ReviewSelector && typeof global.ReviewSelector.resolveQuestionInHistory === 'function') {
      return global.ReviewSelector.resolveQuestionInHistory(ctx, qid);
    }
    if (!ctx || !qid) return null;
    var rounds = [ctx].concat(Array.isArray(ctx.history) ? ctx.history : []);
    for (var i = 0; i < rounds.length; i++) {
      var r = rounds[i];
      if (r && r.responses && r.responses[qid] && r.responses[qid].snapshot) return r.responses[qid].snapshot;
    }
    return null;
  }
  function physicsCheckQuestionById(qid) {
    if (global.ReviewSelector && typeof global.ReviewSelector.physicsCheckQuestionById === 'function') {
      return global.ReviewSelector.physicsCheckQuestionById(qid);
    }
    return null;
  }
  function resolveAnyQuestionById(sid, qid, ctx) {
    if (global.ReviewSelector && typeof global.ReviewSelector.resolveAnyQuestionById === 'function') {
      return global.ReviewSelector.resolveAnyQuestionById(sid, qid, ctx);
    }
    return newQuestionById(qid) || resolveQuestionInHistory(ctx, qid) || null;
  }
  function buildReviewQuestions(sid, kid, ctx) {
    if (global.ReviewSelector && typeof global.ReviewSelector.buildReviewQuestions === 'function') {
      return global.ReviewSelector.buildReviewQuestions(sid, kid, ctx);
    }
    return [];
  }
  function sanitizeReviewQuestions(sid, kid, ctx) {
    if (global.ReviewSelector && typeof global.ReviewSelector.sanitizeReviewQuestions === 'function') {
      return global.ReviewSelector.sanitizeReviewQuestions(sid, kid, ctx);
    }
    return ctx && ctx.reviewQuestions ? ctx.reviewQuestions : null;
  }
  function previousRoundSummary(sid, kid, ctx, resolveFn) {
    if (!ctx || !Array.isArray(ctx.history) || !ctx.history.length) return null;
    var prev = null;
    for (var i = ctx.history.length - 1; i >= 0; i--) {
      var row = ctx.history[i];
      if (row && (row.completedAt || (row.teaching && row.teaching.selfCheckedAt) || Object.keys(row.responses || {}).length)) {
        prev = row;
        break;
      }
    }
    if (!prev) return null;
    var responses = prev.responses || {};
    var qids = Object.keys(responses);
    var total = 0, correct = 0, wrongItems = [], routedWrongItems = [];
    qids.forEach(function (qid) {
      var r = responses[qid];
      if (!r) return;
      total += 1;
      if (r.correct === true) correct += 1;
      var isWrong = r.correct === false || r.review === 'again' || r.review === 'teacher' || r.review === 'uncertain';
      if (isWrong) {
        var fallbackObj = (typeof resolveFn === 'function' ? resolveFn(qid) : null) || resolveQuestionInHistory(ctx, qid) || newQuestionById(qid) || {};
        var qObj = r.snapshot || fallbackObj;
        var isCross = !!(global.ReviewPolicy && typeof global.ReviewPolicy.isCrossLessonQuestion === 'function' && global.ReviewPolicy.isCrossLessonQuestion(sid, kid, qObj));
        var rawOpts = Array.isArray(qObj.options) && qObj.options.length ? qObj.options
          : (Array.isArray(fallbackObj.options) && fallbackObj.options.length ? fallbackObj.options
            : (qObj.options && typeof qObj.options === 'object' ? qObj.options
              : (fallbackObj.options && typeof fallbackObj.options === 'object' ? fallbackObj.options : [])));
        var rawOptIds = Array.isArray(qObj.option_ids) && qObj.option_ids.length ? qObj.option_ids
          : (Array.isArray(fallbackObj.option_ids) && fallbackObj.option_ids.length ? fallbackObj.option_ids : []);
        var normOpts = [];
        var normOptIds = [];
        if (Array.isArray(rawOpts)) {
          normOpts = rawOpts.slice();
          normOptIds = rawOpts.map(function (_, idx) { return rawOptIds[idx] || String.fromCharCode(65 + idx); });
        } else if (rawOpts && typeof rawOpts === 'object') {
          var optKeys = Object.keys(rawOpts).sort();
          normOptIds = optKeys.slice();
          normOpts = optKeys.map(function (k) { return rawOpts[k]; });
        }
        var qType = qObj.type || fallbackObj.type || r.type || '';
        var stdAns = (r.aiGrading && r.aiGrading.standard_answer) ||
          (qType === 'mcq' ? (qObj.answer_id || fallbackObj.answer_id || qObj.answer || fallbackObj.answer || '') : (qObj.answer || fallbackObj.answer || ''));
        var analysis = Array.isArray(qObj.analysis) && qObj.analysis.length
          ? qObj.analysis.slice()
          : (Array.isArray(fallbackObj.analysis) && fallbackObj.analysis.length
            ? fallbackObj.analysis.slice()
            : (qObj.explain ? [qObj.explain] : (qObj.plain_explanation ? [qObj.plain_explanation] : (fallbackObj.explain ? [fallbackObj.explain] : []))));
        var itemRow = {
          qid: qid,
          type: qType,
          stem: qObj.prompt || qObj.stem || fallbackObj.prompt || fallbackObj.stem || qid,
          options: normOpts,
          optionIds: normOptIds,
          myAnswer: r.value || '',
          standardAnswer: stdAns,
          analysis: analysis,
          solution: (r.aiGrading && r.aiGrading.solution) || '',
          review: r.review || ''
        };
        if (isCross) {
          itemRow.ownerKid = global.ReviewPolicy.resolveOwnerKid(sid, kid, qObj);
          routedWrongItems.push(itemRow);
        } else {
          wrongItems.push(itemRow);
        }
      }
    });
    return {
      round: Number(prev.round) || 1,
      completedAt: prev.completedAt || (prev.teaching && prev.teaching.selfCheckedAt) || '',
      total: total,
      correct: correct,
      wrongCount: wrongItems.length,
      routedWrongItems: routedWrongItems,
      usedHintCount: countHintUsedResponses(prev),
      wrongItems: wrongItems,
      allCorrect: total > 0 && wrongItems.length === 0
    };
  }
  function parseRubricPoints(text) {
    var s = String(text || '');
    var m = /[（(]\s*(\d+(?:\.\d+)?)\s*分\s*[）)]/.exec(s) || /(\d+(?:\.\d+)?)\s*分\s*$/.exec(s);
    if (!m) return null;
    var n = Number(m[1]);
    return (isFinite(n) && n > 0) ? n : null;
  }
  function normalizeRubricKey(text) {
    return String(text || '')
      .normalize('NFKC')
      .replace(/[（(]\s*\d+(?:\.\d+)?\s*分\s*[）)]/g, '')
      .replace(/^\s*(?:第\s*[（(]?[1-9一二三四五六七八九十]+[）)]?\s*[问点条步]|[（(]?[1-9一二三四五六七八九十]+[）)]?[、.．:：\s])\s*/g, '')
      .replace(/[\s，,。；;：:、！？!?“”"'`（）()\[\]{}·\-—]+/g, '')
      .toLowerCase();
  }
  function rubricSimilarity(a, b) {
    var ka = normalizeRubricKey(a), kb = normalizeRubricKey(b);
    if (!ka || !kb) return 0;
    if (ka === kb) return 1;
    if (ka.indexOf(kb) >= 0 || kb.indexOf(ka) >= 0) {
      return Math.min(ka.length, kb.length) / Math.max(ka.length, kb.length) + 0.35;
    }
    if (ka.length < 2 || kb.length < 2) return 0;
    var setA = {}, countA = 0, inter = 0;
    for (var i = 0; i < ka.length - 1; i++) {
      var bg = ka.slice(i, i + 2);
      if (!setA[bg]) { setA[bg] = 1; countA++; }
    }
    var seenB = {}, countB = 0;
    for (var j = 0; j < kb.length - 1; j++) {
      var bg2 = kb.slice(j, j + 2);
      if (!seenB[bg2]) {
        seenB[bg2] = 1;
        countB++;
        if (setA[bg2]) inter++;
      }
    }
    var union = countA + countB - inter;
    return union > 0 ? (inter / union) : 0;
  }
  function alignRubricResults(qRubric, rubricResults) {
    var map = {};
    if (!Array.isArray(qRubric) || !qRubric.length || !Array.isArray(rubricResults) || !rubricResults.length) return map;
    var n = qRubric.length;
    var usedIdx = {};
    var unmatchedItems = [];
    rubricResults.forEach(function (item) {
      if (!item || typeof item !== 'object') return;
      if (typeof item.rubricIndex === 'number' && isFinite(item.rubricIndex)) {
        var idx = Math.floor(item.rubricIndex);
        if (idx >= 0 && idx < n && !usedIdx[idx]) {
          map[idx] = item;
          usedIdx[idx] = true;
          return;
        }
      }
      unmatchedItems.push(item);
    });
    if (!unmatchedItems.length) return map;
    // 若全部未带 rubricIndex 且条数与题干 rubric 完全一致，按 1-to-1 顺序对齐（AI 批改严格按编号序返回）
    if (Object.keys(map).length === 0 && unmatchedItems.length === n) {
      for (var k = 0; k < n; k++) {
        map[k] = unmatchedItems[k];
      }
      return map;
    }
    // 否则按文本相似度贪心对齐，避免错位误锁
    unmatchedItems.forEach(function (item) {
      var bestIdx = -1, bestScore = 0.25;
      for (var i = 0; i < n; i++) {
        if (usedIdx[i]) continue;
        var sc = rubricSimilarity(qRubric[i], item.criterion || '');
        if (sc > bestScore) {
          bestScore = sc;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0) {
        map[bestIdx] = item;
        usedIdx[bestIdx] = true;
      }
    });
    return map;
  }
  function round1(n) {
    return Math.round((Number(n) || 0) * 10) / 10;
  }
  function getPartialRetryPlan(sid, kid, ctx, q) {
    var noPlan = { eligible: false };
    if (!q || q.type !== 'open' || q.reviewSource !== 'wrong-retry') return noPlan;
    var qRubric = Array.isArray(q.rubric) ? q.rubric.filter(function (x) { return String(x || '').trim(); }) : [];
    if (qRubric.length < 2) return noPlan;
    if (!ctx || !Array.isArray(ctx.history) || !ctx.history.length) return noPlan;
    var qid = q.id || q.question_id || '';
    if (!qid) return noPlan;

    var n = qRubric.length;
    var slots = qRubric.map(function (text, idx) {
      return {
        index: idx,
        criterion: String(text).trim(),
        total: parseRubricPoints(text),
        status: 'ungraded',
        earned: 0,
        comment: '',
        retryPrompt: '',
        lockedRound: null
      };
    });

    var lastAnswer = '';
    var lastRound = null;
    var hasAnyAligned = false;

    for (var hi = 0; hi < ctx.history.length; hi++) {
      var hr = ctx.history[hi];
      if (!hr || !hr.responses) continue;
      var resp = hr.responses[qid] || (q.question_id && hr.responses[q.question_id]) || null;
      if (!resp) continue;
      var roundNo = Number(hr.round) || (hi + 1);
      if (resp.value != null && String(resp.value).trim()) {
        lastAnswer = String(resp.value).trim();
        lastRound = roundNo;
      }
      var g = resp.aiGrading;
      if (!g || !Array.isArray(g.rubric_results) || !g.rubric_results.length) continue;
      var aligned = alignRubricResults(qRubric, g.rubric_results);
      var alignedKeys = Object.keys(aligned);
      if (!alignedKeys.length) continue;
      hasAnyAligned = true;
      var isPartialHist = !!(g.partialRetry && g.partialRetry.mode === 'partial');
      alignedKeys.forEach(function (kStr) {
        var idx = Number(kStr);
        var item = aligned[kStr];
        var slot = slots[idx];
        if (!slot || !item) return;
        if (slot.total == null && typeof item.total === 'number' && isFinite(item.total) && item.total > 0) {
          slot.total = item.total;
        }
        if (isPartialHist && item.carriedOver === true) {
          if (slot.status !== 'hit') {
            slot.status = 'hit';
            slot.earned = slot.total != null ? slot.total : (typeof item.earned === 'number' ? item.earned : 1);
            slot.lockedRound = item.lockedRound || slot.lockedRound || roundNo;
          }
          return;
        }
        var st = item.status === 'hit' || item.status === 'partial' || item.status === 'miss' ? item.status : 'miss';
        var refT = slot.total != null ? slot.total : ((typeof item.total === 'number' && isFinite(item.total) && item.total > 0) ? item.total : null);
        if (refT !== null && typeof item.earned === 'number' && isFinite(item.earned) && item.earned >= 0) {
          st = (item.earned + 1e-6 >= refT) ? 'hit' : (item.earned > 0 ? 'partial' : 'miss');
        }
        if (st === 'hit') {
          slot.status = 'hit';
          slot.earned = (typeof item.earned === 'number' && isFinite(item.earned) && item.earned > 0) ? item.earned : (slot.total != null ? slot.total : 1);
          slot.comment = String(item.comment || '').trim();
          slot.retryPrompt = '';
          slot.lockedRound = roundNo;
        } else {
          // 单调锁定守卫：历史上已拿满(hit)的得分点，若在后续非显式整题重做轮次仅因未重写/缺答被判 0 分 miss，保留锁定不回退
          if (slot.status === 'hit' && !g.forceFullRetry && st === 'miss' && !(typeof item.earned === 'number' && item.earned > 0) &&
              /未作答|未写|缺答|漏答|未涉及|空白|未给出|未答/.test(String(item.comment || ''))) {
            return;
          }
          slot.status = st;
          slot.earned = (typeof item.earned === 'number' && isFinite(item.earned) && item.earned >= 0) ? item.earned : 0;
          slot.comment = String(item.comment || '').trim();
          slot.retryPrompt = String(item.retry_prompt || item.retryPrompt || '').trim();
          slot.lockedRound = null;
        }
      });
    }

    if (!hasAnyAligned) return noPlan;

    // 补齐缺失分值，保证总分与各条分值协调
    var rawMax = Number(q.max_score || q.maxScore);
    var fullMax = (isFinite(rawMax) && rawMax > 0) ? rawMax : 0;
    var knownSum = 0, missingCount = 0;
    slots.forEach(function (s) {
      if (s.total != null && s.total > 0) knownSum += s.total;
      else missingCount += 1;
    });
    if (missingCount > 0) {
      var perMissing = (fullMax > knownSum) ? round1((fullMax - knownSum) / missingCount) : 1;
      if (perMissing <= 0) perMissing = 1;
      slots.forEach(function (s) {
        if (s.total == null || s.total <= 0) s.total = perMissing;
      });
    }
    var sumAll = 0;
    slots.forEach(function (s) {
      sumAll = round1(sumAll + s.total);
      if (s.status === 'hit') s.earned = s.total;
    });
    if (fullMax <= 0) fullMax = sumAll;

    var lockedItems = [];
    var pendingItems = [];
    slots.forEach(function (s) {
      if (s.status === 'hit') lockedItems.push(s);
      else pendingItems.push(s);
    });
    if (!lockedItems.length || !pendingItems.length) return noPlan;

    var lockedScore = round1(lockedItems.reduce(function (acc, s) { return acc + s.total; }, 0));
    var pendingScore = round1(pendingItems.reduce(function (acc, s) { return acc + s.total; }, 0));
    var hasAnyRetryPrompt = pendingItems.some(function (s) { return !!s.retryPrompt; });

    return {
      eligible: true,
      subject: sid,
      knowledgeId: kid,
      qid: qid,
      totalCount: n,
      fullMaxScore: fullMax,
      lockedScore: lockedScore,
      pendingScore: pendingScore,
      lockedItems: lockedItems,
      pendingItems: pendingItems,
      hasRetryPrompts: hasAnyRetryPrompt,
      lastAnswer: lastAnswer,
      lastRound: lastRound
    };
  }
  function mergePartialRetryGrading(q, plan, aiData) {
    if (!plan || !plan.eligible || !aiData) return aiData;
    var pendingRubrics = plan.pendingItems.map(function (x) { return x.criterion; });
    var rawPendingResults = Array.isArray(aiData.rubric_results) ? aiData.rubric_results : [];
    var pendingAligned = alignRubricResults(pendingRubrics, rawPendingResults);

    var evaluatedBySlot = {};
    var pendingEarned = 0;
    var pendingTotal = 0;
    var allPendingHit = true;
    var hasPendingMiss = false;

    plan.pendingItems.forEach(function (pSlot, pIdx) {
      var resItem = pendingAligned[pIdx] || rawPendingResults[pIdx] || null;
      var itemTotal = pSlot.total > 0 ? pSlot.total : (resItem && typeof resItem.total === 'number' && resItem.total > 0 ? resItem.total : 1);
      var itemStatus = resItem && (resItem.status === 'hit' || resItem.status === 'partial' || resItem.status === 'miss')
        ? resItem.status : (aiData.correct ? 'hit' : 'miss');
      var hasNumE = !!(resItem && typeof resItem.earned === 'number' && isFinite(resItem.earned) && resItem.earned >= 0);
      var itemEarned = hasNumE ? Math.min(itemTotal, resItem.earned) : (itemStatus === 'hit' ? itemTotal : 0);
      if (hasNumE) {
        itemStatus = (itemEarned + 1e-6 >= itemTotal) ? 'hit' : (itemEarned > 0 ? 'partial' : 'miss');
      }
      if (itemStatus !== 'hit') allPendingHit = false;
      if (itemStatus === 'miss') hasPendingMiss = true;
      pendingEarned = round1(pendingEarned + itemEarned);
      pendingTotal = round1(pendingTotal + itemTotal);
      var nextRetryPrompt = itemStatus === 'hit'
        ? ''
        : String((resItem && (resItem.retry_prompt || resItem.retryPrompt)) || pSlot.retryPrompt || '').trim();
      var mergedEntry = {
        criterion: pSlot.criterion,
        status: itemStatus,
        earned: round1(itemEarned),
        total: round1(itemTotal),
        comment: String((resItem && resItem.comment) || '').trim(),
        carriedOver: false,
        rubricIndex: pSlot.index
      };
      if (nextRetryPrompt) mergedEntry.retry_prompt = nextRetryPrompt;
      evaluatedBySlot[pSlot.index] = mergedEntry;
    });

    // 不吃老本：只按本次待补答要点独立判定是否通关
    var passed = !!aiData.correct;
    var hasErrSpan = Array.isArray(aiData.mistake_spans) && aiData.mistake_spans.some(function (sp) { return sp && sp.level === 'error'; });
    if (hasPendingMiss || hasErrSpan) passed = false;
    else if (plan.pendingItems.length === 1) {
      if (!allPendingHit) passed = false;
    } else if (pendingTotal > 0) {
      if ((pendingEarned * 5 + 1e-9) < (pendingTotal * 4)) passed = false;
    }

    var lockedBySlot = {};
    plan.lockedItems.forEach(function (lSlot) {
      lockedBySlot[lSlot.index] = {
        criterion: lSlot.criterion,
        status: 'hit',
        earned: round1(lSlot.total),
        total: round1(lSlot.total),
        comment: lSlot.comment || '上轮已满分通过，本轮免重写',
        carriedOver: true,
        lockedRound: lSlot.lockedRound,
        rubricIndex: lSlot.index
      };
    });

    var mergedRubric = [];
    for (var i = 0; i < plan.totalCount; i++) {
      if (lockedBySlot[i]) mergedRubric.push(lockedBySlot[i]);
      else if (evaluatedBySlot[i]) mergedRubric.push(evaluatedBySlot[i]);
    }

    var fullTotal = plan.fullMaxScore > 0 ? round1(plan.fullMaxScore) : round1(plan.lockedScore + pendingTotal);
    var fullEarned = Math.min(fullTotal, round1(plan.lockedScore + pendingEarned));
    var fullPct = fullTotal > 0 ? Math.round((fullEarned / fullTotal) * 100) : (passed ? 100 : 0);
    var pendingPct = pendingTotal > 0 ? Math.round((pendingEarned / pendingTotal) * 100) : (passed ? 100 : 0);

    var out = {
      correct: passed,
      score: { earned: fullEarned, total: fullTotal, percentage: fullPct },
      rubric_results: mergedRubric,
      thought: aiData.thought || '',
      solution: aiData.solution || '',
      standard_answer: aiData.standard_answer || (q && q.answer) || '',
      partialRetry: {
        mode: 'partial',
        lockedCount: plan.lockedItems.length,
        pendingCount: plan.pendingItems.length,
        lockedIndices: plan.lockedItems.map(function (x) { return x.index; }),
        pendingIndices: plan.pendingItems.map(function (x) { return x.index; }),
        lockedScore: round1(plan.lockedScore),
        pendingScore: { earned: round1(pendingEarned), total: round1(pendingTotal), percentage: pendingPct }
      }
    };
    if (aiData.correctAdjusted || (aiData.correct === true && !passed)) {
      out.correctAdjusted = true;
    }
    if (typeof aiData.recognized_answer === 'string' && aiData.recognized_answer) {
      out.recognized_answer = aiData.recognized_answer;
    }
    if (Array.isArray(aiData.mistake_spans) && aiData.mistake_spans.length) {
      out.mistake_spans = aiData.mistake_spans.slice();
    }
    if (Array.isArray(aiData.missing_steps) && aiData.missing_steps.length) {
      out.missing_steps = aiData.missing_steps.slice();
    }
    return out;
  }
  function resolveCourseReviewsAndLegacyRemediation(sid, kid, now, retestQid, ctx, evaluation) {
    var S = global.Store && Store.get ? Store.get() : null;
    if (!S) return;
    function verified(trigger) {
      if (!ctx || !evaluation) return retestQid;
      var ids = evaluation.freshCorrectIds || [];
      if (!ids.length) return '';
      var answered = (ctx.responses || {})[trigger];
      var methods = global.ExamMethods;
      var links = methods ? methods.matching(kid, { id: trigger }) : [];
      if (!links.length && answered && answered.correct === true && !isResponseHintUsed(answered)) return trigger;
      if (links.length !== 1) return '';
      return ids.find(function (id) { return methods.matchesTarget(kid, { id: id }, links[0].id); }) || '';
    }
    if (Array.isArray(S.reviews)) {
      S.reviews.forEach(function (rev) {
        if (rev && rev.subject === sid && rev.knowledgeId === kid && rev.status === 'pending') {
          var matched = verified(rev.triggerQuestionId);
          if (!matched || (rev.mode === 'cross-routed' && !(ctx && (ctx.assignedIncomingWrongs || []).some(function (it) {
            var r = (ctx.responses || {})[it.assignedQid];
            return it.qid === rev.triggerQuestionId && r && r.correct === true && !isResponseHintUsed(r);
          })))) return;
          rev.status = 'completed';
          rev.completedAt = now;
          if (!rev.retestQuestionId) rev.retestQuestionId = matched;
        }
      });
    }
    var remItems = S.remediation && S.remediation.items;
    if (remItems && typeof remItems === 'object') {
      var prefix = 'course:' + sid + ':' + kid + ':';
      Object.keys(remItems).forEach(function (rid) {
        var r = remItems[rid];
        if (!r || rid.indexOf(prefix) !== 0) return;
        // 早期补习记录没有题目快照，原触发题号仍保存在 course:学科:课程:轮次:题号 中。
        var trigger = (r.sourceQuestion || {}).id || rid.slice(prefix.length).replace(/^\d+:/, '');
        if (ctx && !verified(trigger)) return;
        if (['resolved', 'reviewed', 'parked'].indexOf(r.status) < 0) {
          r.status = 'resolved';
          r.completedAt = now;
          r.updatedAt = now;
          r.closeReason = 'merged-review';
        }
      });
    }
  }
  function chapters(sid) {
    var cur = unifiedCurriculum(sid);
    if (!cur || !Array.isArray(cur.chapters)) return [];
    var out = [];
    cur.chapters.forEach(function (ch, i) {
      if (!ch || typeof ch !== 'object') return;
      var sections = [];
      asArray(ch.sections).forEach(function (sec) {
        if (!sec || typeof sec !== 'object') return;
        var lessonIds = [];
        asArray(sec.lessonIds).forEach(function (x) { lessonIds.push(String(x)); });
        var secOut = { title: legacyText(sec.title), lessonIds: lessonIds };
        if (Array.isArray(sec.planned) && sec.planned.length) {
          secOut.planned = clonePlain(sec.planned) || [];
        }
        sections.push(secOut);
      });
      out.push({ id: ch.id == null ? String(i) : String(ch.id), title: legacyText(ch.title), sections: sections });
    });
    return out;
  }
  // 在指纹门禁（contentPackageValid / biologyPackageValid 及其调用链）之外,
  // 仅当统一数据层存在时替换四科 order 并挂载 subject.chapters；英语无
  // data.order，只挂 chapters。缺失时本段完全空操作。
  // 「subject」既可能是 registry[sid] 描述符，也可能是 datasets[sid] 数据集，
  // 两处都挂以满足不同消费方；只新增只读展示字段，不改任何基线身份字段。
  function applyUnifiedCurriculum() {
    var u = unifiedData();
    if (!u || !u.curriculum || typeof u.curriculum !== 'object') return;
    ['english', 'physics', 'math', 'chemistry', 'biology', 'chinese'].forEach(function (sid) {
      var cur = u.curriculum[sid];
      if (!cur || typeof cur !== 'object') return;
      if (sid !== 'english' && datasets[sid] && Array.isArray(cur.order)) {
        // 不就地替换 datasets[sid].order：内置试卷（js/core/papers.js）与物理独立
        // 检测（js/core/learning_checks.js）都以基线 order 为稳定锚点挑选题目，
        // 就地重排会让 BUILTIN 卷的题目 ID / 题干在升级后静默改变。统一后的学习
        // 顺序改由 createLearner 的 orderList() 惰性读取 unifiedCurriculum(sid).order，
        // 基线 order 原样保留，身份字段一个不动。
        datasets[sid].unifiedOrder = cur.order.slice();
      }
      var tree = Array.isArray(cur.chapters) ? (clonePlain(cur.chapters) || []) : [];
      if (datasets[sid]) datasets[sid].chapters = tree;
      if (registry[sid] && registry[sid].enabled) registry[sid].chapters = tree;
    });
  }
  applyUnifiedCurriculum();

  global.Subjects.getUnifiedLesson = getUnifiedLesson;
  global.Subjects.isUnifiedV3 = isUnifiedV3;
  global.Subjects.practiceVersion = practiceVersion;
  global.Subjects.getPracticeVersion = getPracticeVersion;
  global.Subjects.isV4 = isV4;
  global.Subjects.curriculumOrder = curriculumOrder;
  global.Subjects.curriculumPosition = curriculumPosition;
  global.Subjects.learnedKnowledgeSet = learnedKnowledgeSet;
  global.Subjects.questionKnowledgeIds = questionKnowledgeIds;
  global.Subjects.questionUnlockInfo = questionUnlockInfo;
  global.Subjects.routedQuestionsForUnlock = routedQuestionsForUnlock;
  global.Subjects.routedQuestionsBySubject = routedQuestionsBySubject;
  global.Subjects.unlockedSynthesisPool = unlockedSynthesisPool;
  global.Subjects.estimatedMinutes = estimatedMinutes;
  global.Subjects.adaptLegacyLesson = adaptLegacyLesson;
  global.Subjects.chapters = chapters;
  // P2.5 任务 2 / 任务 6：新增题查找与标准判分对象投影入口。
  global.Subjects.projectNewQuestion = projectNewQuestion;
  global.Subjects.newQuestionById = newQuestionById;
  global.Subjects.newQuestionsForLesson = newQuestionsForLesson;
  global.Subjects.newQuestionPool = newQuestionPool;
  global.Subjects.requiredQuestionsForLesson = requiredQuestionsForLesson;
  global.Subjects.retestQuestionsForLesson = retestQuestionsForLesson;
  global.Subjects.nextReviewInterval = nextReviewInterval;
  global.Subjects.cleanStreakForContext = cleanStreakForContext;
  global.Subjects.projectQBank5Question = projectQBank5Question;
  global.Subjects.resolveQuestionInHistory = resolveQuestionInHistory;
  global.Subjects.physicsCheckQuestionById = physicsCheckQuestionById;
  global.Subjects.resolveAnyQuestionById = resolveAnyQuestionById;
  global.Subjects.buildReviewQuestions = buildReviewQuestions;
  global.Subjects.sanitizeReviewQuestions = sanitizeReviewQuestions;
  global.Subjects.previousRoundSummary = previousRoundSummary;
  global.Subjects.resolveCourseReviewsAndLegacyRemediation = resolveCourseReviewsAndLegacyRemediation;

  function isGradingAIReady() {
    var ai = global.AI;
    if (!ai) return false;
    // 若测试手动覆写了 AI.isAIReady（非 ai.js 原生 mode 绑定实现），优先尊重测试覆写
    if (typeof ai.isAIReady === 'function' && !ai.isAIReady._legacyModeReady) {
      return !!ai.isAIReady();
    }
    if (typeof ai.isConfigured === 'function') {
      return !!ai.isConfigured();
    }
    return typeof ai.isAIReady === 'function' && !!ai.isAIReady();
  }

  function extractFigureNotes(q) {
    if (!q || typeof q !== 'object') return '';
    var figs = Array.isArray(q.figures) ? q.figures : (q.figure ? [q.figure] : []);
    var lines = [];
    figs.forEach(function (fig) {
      if (!fig) return;
      if (typeof fig === 'string') {
        if (fig.trim()) lines.push(fig.trim());
        return;
      }
      if (typeof fig === 'object') {
        var title = String(fig.title || '').trim();
        var cap = String(fig.caption || fig.description || fig.alt || '').trim();
        var row = [title, cap].filter(Boolean).join('：');
        if (row) lines.push(row);
      }
    });
    return lines.join('\n');
  }

  function normalizeFillExact(val, caseSensitive) {
    var s = String(val == null ? '' : val).normalize('NFKC').trim();
    if (!s) return '';
    if (!caseSensitive) s = s.toLowerCase();
    return s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').replace(/\s*([;,])\s*/g, '$1');
  }

  function isExactFillMatch(q, value) {
    if (!q || q.type !== 'fill') return false;
    var caseSensitive = !!(q.answer_rules && q.answer_rules.case_sensitive);
    var vNorm = normalizeFillExact(value, caseSensitive);
    if (!vNorm) return false;
    var rawCands = [];
    if (q.answer != null && String(q.answer).trim()) rawCands.push(q.answer);
    if (Array.isArray(q.accepted)) {
      q.accepted.forEach(function (a) {
        if (a != null && String(a).trim()) rawCands.push(a);
      });
    }
    return rawCands.some(function (cand) {
      return normalizeFillExact(cand, caseSensitive) === vNorm;
    });
  }

  function buildLocalExactGrading(stdAnswer, analysisData) {
    var solText = Array.isArray(analysisData) ? analysisData.join('\n') : String(analysisData || '作答与标准/等效答案一致。');
    return {
      correct: true,
      gradingSource: 'local-exact',
      localExact: true,
      thought: '作答与标准答案或等效答案精确匹配，本地已直接判对。',
      solution: solText || '作答与标准答案一致。',
      standard_answer: stdAnswer,
      rubric_results: []
    };
  }

  function createLearner(sid) {
    var data = datasets[sid], lessonMap = {};
    var clone = function (value) { return JSON.parse(JSON.stringify(value)); };
    data.lessons.forEach(function (l) { lessonMap[l.id] = l; });
    function state() {
      var s = Store.get(); s.subjectLearning = s.subjectLearning || {};
      var subject = s.subjectLearning[sid] || (s.subjectLearning[sid] = { contexts: {}, lastLesson: '' });
      subject.contexts = subject.contexts || {};
      return subject;
    }
    function fresh(id, round, history) {
      return { id: id, round: round || 1, readDone: false, drafts: {}, questionHelp: {}, responses: {}, reflection: '', completedAt: '', dueDate: '', incomingWrongs: [], history: history || [],
        teaching: { stage: 'reading', example: 0, practiceCount: 1, visited: {}, studyDates: [] }, conceptReview: null, studyDates: [], exposures: {}, exposureQuestions: {}, referenceViews: [] };
    }
    function context(id) {
      if (!byId[sid][id]) throw new Error(registry[sid].name + '课程不存在');
      var s = state(), c = s.contexts[id] || (s.contexts[id] = fresh(id));
      // Add missing fields only. Old answers, rounds and any unknown fields survive.
      var defaults = fresh(id);
      Object.keys(defaults).forEach(function (key) { if (c[key] == null) c[key] = defaults[key]; });
      if (!c.questionHelp || typeof c.questionHelp !== 'object' || Array.isArray(c.questionHelp)) c.questionHelp = {};
      if (!Number.isInteger(c.round) || c.round < 1) c.round = 1;
      if (!Array.isArray(c.history)) c.history = [];
      if (!Array.isArray(c.studyDates)) c.studyDates = [];
      if (!Array.isArray(c.referenceViews)) c.referenceViews = [];
      c.teaching = c.teaching || defaults.teaching;
      Object.keys(defaults.teaching).forEach(function (key) { if (c.teaching[key] == null) c.teaching[key] = defaults.teaching[key]; });
      var savedDates = c.studyDates.concat(Array.isArray(c.teaching.studyDates) ? c.teaching.studyDates : [], c.conceptReview && Array.isArray(c.conceptReview.studyDates) ? c.conceptReview.studyDates : []);
      c.studyDates = Array.from(new Set(savedDates)).filter(function (day) { return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day); }).sort();
      return c;
    }
    function lesson(id) { return lessonMap[id]; }
    function baselineQuestionIds(id) { var l = lesson(id); return l ? (l.question_ids || []).concat(l.extension_ids || []) : []; }
    function ensureReviewQuestions(id) {
      if (!unifiedLesson(id)) return null;
      var c = context(id);
      if (!(c.round > 1)) return null;
      if (Array.isArray(c.reviewQuestions) && c.reviewQuestions.length) {
        return sanitizeReviewQuestions(sid, id, c) || c.reviewQuestions;
      }
      var picked = buildReviewQuestions(sid, id, c);
      c.reviewQuestions = picked;
      return picked;
    }
    function requiredQuestionIds(id) {
      var u = unifiedLesson(id);
      if (!u) return lesson(id) ? (lesson(id).question_ids || []).slice() : [];
      var c = state().contexts[id];
      if (c && c.round > 1) {
        var rqs = ensureReviewQuestions(id) || [];
        if (rqs.length) return rqs.map(function (q) { return q.id; });
      }
      var baseIds = Array.isArray(u.practice) ? u.practice.slice() : (lesson(id) ? (lesson(id).question_ids || []).slice() : []);
      var extraIds = requiredQuestionsForLesson(sid, id).map(function (q) { return q.id; });
      return baseIds.concat(extraIds.filter(function (qid) { return baseIds.indexOf(qid) < 0; }));
    }
    function questionIds(id) {
      var base = baselineQuestionIds(id);
      if (!unifiedLesson(id)) return base;
      var req = requiredQuestionIds(id);
      return base.concat(req.filter(function (qid) { return base.indexOf(qid) < 0; }));
    }
    function question(id, qid) {
      if (unifiedLesson(id)) {
        var curCtx = state().contexts[id];
        if (curCtx && curCtx.round > 1 && Array.isArray(curCtx.reviewQuestions)) {
          for (var ri = 0; ri < curCtx.reviewQuestions.length; ri++) {
            var rq = curCtx.reviewQuestions[ri];
            if (rq && (rq.id === qid || rq.question_id === qid)) return rq;
          }
        }
      }
      var q = data.questions[qid];
      if (baselineQuestionIds(id).indexOf(qid) >= 0 && q && q.id === qid && q.knowledge_id === id && (sid !== 'chemistry' || q.subject === sid)) return q;
      if (unifiedLesson(id)) {
        var c = state().contexts[id];
        if (c) {
          var fromReview = resolveQuestionInHistory(c, qid);
          if (fromReview && (fromReview.id === qid || fromReview.question_id === qid)) return fromReview;
        }
        var nq = newQuestionById(qid);
        if (nq && nq.id === qid && (!nq.subject || nq.subject === sid) &&
            (nq.knowledge_id === id || (nq.role === 'routed' && nq.unlock_kid === id))) return nq;
        if (global.QBank5 && typeof QBank5.byKnowledge === 'function') {
          var qbList = (QBank5.byKnowledge(sid, id) || []).concat(typeof QBank5.byUnlock === 'function' ? (QBank5.byUnlock(sid, id) || []) : []);
          for (var i = 0; i < qbList.length; i++) {
            if (qbList[i] && qbList[i].id === qid) {
              var pq = projectQBank5Question(qbList[i], sid, '');
              if (pq) return pq;
            }
          }
        }
        if (sid === 'physics') {
          var pcq = physicsCheckQuestionById(qid);
          if (pcq && pcq.knowledge_id === id) return pcq;
        }
      }
      return null;
    }
    function unansweredRequiredIds(id) {
      var c = context(id), reqIds = requiredQuestionIds(id);
      return reqIds.filter(function (qid) {
        var q = question(id, qid), r = c.responses[qid];
        if (!q || !r) return true;
        if (typeof r.correct === 'boolean') return false;
        if (q.type === 'mcq' || q.type === 'fill' || q.type === 'number') return true;
        return !String(r.value || '').trim() || !r.review;
      });
    }
    function validRound(id, round) { return !!lesson(id) && (round == null || context(id).round === round); }
    function stale() { return { ok: false, reason: '学习轮次已变化，请重新打开当前课程。' }; }
    function dayKey(offset) {
      var date = new Date(); date.setDate(date.getDate() + (offset || 0));
      return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
    }
    function remember(c) {
      var today = dayKey(), now = new Date().toISOString();
      if (c.referenceOnly === true) delete c.referenceOnly;
      if (c.studyDates.indexOf(today) < 0) c.studyDates.push(today);
      c.teaching.studyDates = c.studyDates.slice(); c.teaching.updatedAt = now;
      state().lastLesson = c.id;
      return now;
    }
    function completed(id) { var c = state().contexts[id]; return !!(c && (c.completedAt || (c.history || []).some(function (r) { return r.completedAt; }))); }
    function hasSubstantialWork(c) {
      if (!c) return false;
      return !!(c.readDone || c.conceptReview || (c.reflection && String(c.reflection).trim()) ||
        Object.keys(c.responses || {}).length > 0 ||
        Object.keys(c.drafts || {}).some(function (k) { return !!String(c.drafts[k] || '').trim(); }));
    }
    function isSkippedCourse(id) {
      return !!(skippedInfo(sid, id) && !completed(id) && !hasSubstantialWork(state().contexts[id]));
    }
    function collectMissingPrereqs(forId, pk, depth, out, seen) {
      if (isSoftPrereq(sid, forId, pk) || completed(pk)) return;
      if ((depth || 0) >= 4) {
        if (!seen[pk]) { seen[pk] = true; out.push(pk); }
        return;
      }
      var sk = skippedInfo(sid, pk);
      if (!sk) {
        if (!seen[pk]) { seen[pk] = true; out.push(pk); }
        return;
      }
      if (sk.into && sk.into !== forId) {
        collectMissingPrereqs(forId, sk.into, (depth || 0) + 1, out, seen);
        return;
      }
      var pl = lesson(pk);
      ((pl && pl.prerequisites) || []).forEach(function (pp) {
        collectMissingPrereqs(pk, pp, (depth || 0) + 1, out, seen);
      });
    }
    function prerequisites(id) {
      var l = lesson(id);
      if (!l) return [];
      var out = [], seen = {};
      (l.prerequisites || []).forEach(function (k) { collectMissingPrereqs(id, k, 0, out, seen); });
      return out;
    }
    function orderList() {
      var cur = unifiedCurriculum(sid);
      return cur && Array.isArray(cur.order) ? cur.order : data.order;
    }
    function next() {
      var s = state(), ongoing = s.lastLesson && s.contexts[s.lastLesson];
      var canResumeLast = ongoing && !ongoing.completedAt && lesson(s.lastLesson) && prerequisites(s.lastLesson).length === 0 &&
        (!unifiedCurriculum(sid) || hasSubstantialWork(ongoing));
      if (canResumeLast) return lesson(s.lastLesson);
      var id = orderList().find(function (k) { return !completed(k) && !isSkippedCourse(k) && prerequisites(k).length === 0; });
      return id ? lesson(id) : null;
    }
    function setTeaching(id, patch, round) {
      if (!validRound(id, round)) return stale();
      var keys = Object.keys(patch || {});
      if (!keys.length || keys.some(function (k) { return ['stage', 'example', 'exampleKey', 'practiceCount'].indexOf(k) < 0; }) ||
        patch.stage != null && ['reading', 'concepts', 'examples', 'practice'].indexOf(patch.stage) < 0 ||
        patch.exampleKey != null && !courseExamples(id).some(function (entry) { return entry.identity === patch.exampleKey; }) ||
        patch.example != null && (!Number.isInteger(patch.example) || patch.example < 0 || patch.example >= examples(id).length) ||
        patch.practiceCount != null && (!Number.isInteger(patch.practiceCount) || patch.practiceCount < 1 || patch.practiceCount > questionIds(id).length)) return { ok: false, reason: '无效的学习位置。' };
      return Store.transaction(function () {
        var c = context(id), now = remember(c);
        keys.forEach(function (k) { c.teaching[k] = patch[k]; });
        // Retain the old numeric field for older clients; new navigation uses a
        // problem identity, independent of the display order and source dedupe.
        if (patch.exampleKey != null) c.teaching.example = courseExamples(id).find(function (entry) { return entry.identity === patch.exampleKey; }).legacyIndex;
        else if (patch.example != null) {
          var original = examples(id)[patch.example];
          c.teaching.exampleKey = exampleIdentity(original);
        }
        c.teaching.visited = c.teaching.visited || {}; c.teaching.visited[c.teaching.stage || 'reading'] = now;
        return { ok: true };
      });
    }
    function scheduleCourseRemediation(id, qid, q, roundNum) {
      var dueTomorrow = dayKey(1);
      // 解法一：v3.1 新课答错直接并入次日巩固复习，不再向 Remediation 写入重复 course:* 补习卡；
      // 若本题主考点归属他课（跨考点），由 ReviewPolicy 直接分流至主考点课，不记到当前课名下。
      if (unifiedLesson(id)) {
        if (global.ReviewPolicy && typeof global.ReviewPolicy.routeCrossLessonWrong === 'function') {
          var routed = global.ReviewPolicy.routeCrossLessonWrong(sid, id, q, roundNum);
          if (routed && routed.routed) return routed;
        }
        if (Array.isArray(Store.get().reviews)) {
          var exists = Store.get().reviews.some(function (rev) {
            return rev && rev.subject === sid && rev.knowledgeId === id &&
              rev.triggerQuestionId === qid && rev.status === 'pending' && rev.scheduledFor === dueTomorrow;
          });
          if (!exists) {
            Store.get().reviews.push({
              knowledgeId: id, subject: sid, status: 'pending', triggerQuestionId: qid,
              scheduledFor: dueTomorrow, retestQuestionId: null, completedAt: null, mode: 'merged-review'
            });
          }
        }
        return { routed: false, ownerKid: id };
      }
      if (!global.Remediation || !Remediation.ensure) return { routed: false, ownerKid: id };
      var rem = Remediation.ensure('course:' + sid + ':' + id + ':' + (roundNum || 1) + ':' + qid, sid, q, { kind: 'course', lesson: id, title: (lesson(id) && lesson(id).title) || id });
      rem.dueDate = dueTomorrow;
      rem.status = 'retest';
      if (Array.isArray(Store.get().reviews)) {
        Store.get().reviews.push({ knowledgeId: id, subject: sid, status: 'pending', triggerQuestionId: qid, scheduledFor: rem.dueDate, retestQuestionId: null, completedAt: null });
      }
      return { routed: false, ownerKid: id };
    }
    function applyNextSchedule(id, c, isUni, now, explicitConceptVal, resolveQid) {
      c.usedHintCount = countHintUsedResponses(c);
      if (global.ReviewPolicy && typeof global.ReviewPolicy.computeNextSchedule === 'function') {
        var sched = global.ReviewPolicy.computeNextSchedule(sid, id, c, {
          isUnified: isUni,
          now: now,
          baseDay: dayKey(0),
          explicitConceptValue: explicitConceptVal
        });
        c.dueDate = sched.dueDate;
        if (sched.cooldownMeta) c.cooldownMeta = sched.cooldownMeta;
        else delete c.cooldownMeta;
        if (isUni && c.conceptReview && typeof c.conceptReview === 'object') {
          c.conceptReview.value = sched.autoConceptValue;
        }
        if (sched.shouldResolveReviews) {
          var rq = resolveQid || Object.keys(c.responses || {})[0] || null;
          resolveCourseReviewsAndLegacyRemediation(sid, id, now, rq, c, sched.evaluation);
        }
        return sched;
      }
      var hasHintedCorrect = hasHintedCorrectResponse(c);
      var hasWrongOrDoubt = (explicitConceptVal === 'again') || (c.conceptReview && c.conceptReview.value === 'again') ||
        Object.values(c.responses || {}).some(function (r) { return r && (r.correct === false || r.review === 'again' || r.review === 'teacher'); });
      c.dueDate = dayKey(nextReviewInterval(c.round, hasWrongOrDoubt, isUni, { hasHintedCorrect: hasHintedCorrect, cleanStreak: hasWrongOrDoubt ? 0 : cleanStreakForContext(c, sid, id) }));
      if (isUni && c.round > 1 && !hasWrongOrDoubt && !hasHintedCorrect) {
        resolveCourseReviewsAndLegacyRemediation(sid, id, now, resolveQid || Object.keys(c.responses || {})[0] || null);
      }
      return null;
    }
    function conceptReview(id, value, round) {
      if (!validRound(id, round)) return stale();
      if (['understood', 'again'].indexOf(value) < 0) return { ok: false, reason: '请选择理解或疑惑。' };
      var isUni = !!unifiedLesson(id);
      if (isUni) {
        var missing = unansweredRequiredIds(id);
        if (missing.length) return { ok: false, reason: '请先完成本课全部必做练习（还剩 ' + missing.length + ' 题未完成），再标记本课学完。' };
      }
      return Store.transaction(function () {
        var c = context(id), old = c.conceptReview, now = remember(c), changes = old && Array.isArray(old.history) ? clone(old.history) : [];
        if (old && old.value !== value) { var previous = clone(old); delete previous.history; changes.push(previous); }
        c.readDone = true;
        c.conceptReview = { value: value, at: old && old.value === value && old.at ? old.at : now, source: 'CONCEPT_SELF_REPORT', studyDates: c.studyDates.slice(), history: changes };
        if (!c.completedAt) { c.completedAt = now; c.completionSource = 'CONCEPT_SELF_REPORT'; }
        applyNextSchedule(id, c, isUni, now, value, null);
        return { ok: true, completed: true };
      });
    }
    function setDraft(id, qid, value, round) {
      if (!validRound(id, round)) return stale();
      if (!question(id, qid)) return { ok: false, reason: '题目不属于当前课程。' };
      var c = context(id); c.drafts[qid] = String(value == null ? '' : value); remember(c);
      // Drafts share the existing debounce; submit, navigation and close flush it.
      Store.save(); return { ok: true, pending: true };
    }
    function setReflection(id, value, round) {
      if (!validRound(id, round)) return stale();
      var c = context(id); c.reflection = String(value == null ? '' : value); remember(c);
      Store.save(); return { ok: true, pending: true };
    }
    function getQuestionHelp(id, qid) {
      if (!id || !qid) return 0;
      var c = state().contexts[id];
      if (!c) return 0;
      var pending = normalizeHelpLevel(c.questionHelp && c.questionHelp[qid]);
      var resp = c.responses && c.responses[qid];
      var recorded = resp ? normalizeHelpLevel(resp.help_level != null ? resp.help_level : (resp.hint_used ? 1 : 0)) : 0;
      return Math.max(pending, recorded);
    }
    function recordQuestionHelp(id, qid, level, round) {
      if (!validRound(id, round)) return stale();
      if (!question(id, qid)) return { ok: false, reason: '题目不属于当前课程。' };
      var lvl = normalizeHelpLevel(level);
      var cur = state().contexts[id];
      var resp = cur && cur.responses && cur.responses[qid];
      if (resp && (resp.graded || String(resp.value || '').trim())) {
        var doneLvl = getQuestionHelp(id, qid);
        return { ok: true, already: true, help_level: doneLvl, hint_used: doneLvl > 0 };
      }
      var prev = normalizeHelpLevel(cur && cur.questionHelp && cur.questionHelp[qid]);
      var next = Math.max(prev, lvl);
      if (next === prev) {
        return { ok: true, help_level: prev, hint_used: prev > 0 };
      }
      return Store.transaction(function () {
        var c = context(id);
        c.questionHelp = c.questionHelp || {};
        c.questionHelp[qid] = next;
        remember(c);
        return { ok: true, help_level: next, hint_used: next > 0 };
      });
    }
    function submit(id, qid, value, round, opts) {
      if (!validRound(id, round)) return stale();
      var q = question(id, qid), v = String(value || '').trim();
      if (!q) return { ok: false, reason: '题目不属于当前课程。' };
      if (!v) return { ok: false, reason: q.type === 'mcq' ? '请先选择一个选项。' : '请写下答案、思路，或具体卡住的地方。' };
      if (q.type === 'mcq' && Array.isArray(q.option_ids) && q.option_ids.length && q.option_ids.indexOf(v) < 0) return { ok: false, reason: '请选择一个有效选项。' };
      opts = opts || {};
      var isRegrade = opts.regrade === true;
      var existing = context(id).responses[qid];
      if (!isRegrade && existing && (existing.graded || String(existing.value || '').trim())) return { ok: true, already: true, response: existing };

      var hasAiResult = !!(opts.aiResult && typeof opts.aiResult.correct === 'boolean');
      var hasLocalResult = !!(opts.localResult && typeof opts.localResult.correct === 'boolean');
      var isObjective = q.type === 'mcq' || q.type === 'fill' || q.type === 'number';
      var graded = !hasAiResult && !hasLocalResult && isObjective && global.LearningEvidence && LearningEvidence.grade ? LearningEvidence.grade(q, v) : null;
      if (graded && !graded.ok) return graded;

      return Store.transaction(function () {
        var c = context(id), now = remember(c), prevReview = existing && existing.review ? existing.review : '';
        var correct;
        var isGraded;
        if (hasAiResult) {
          correct = opts.aiResult.correct;
          isGraded = true;
        } else if (hasLocalResult) {
          correct = opts.localResult.correct;
          isGraded = true;
        } else if (isObjective) {
          correct = graded ? graded.correct : (q.type === 'mcq' ? v === String(q.answer_id || q.answer) : v.toLowerCase() === String(q.answer || '').trim().toLowerCase());
          isGraded = true;
        } else {
          correct = null;
          isGraded = false;
        }

        var reviewVal;
        if (hasAiResult || hasLocalResult || isObjective) {
          reviewVal = correct ? 'understood' : 'again';
        } else {
          reviewVal = prevReview;
        }

        var gradingSource = opts.gradingSource || (hasAiResult ? 'ai' : (hasLocalResult ? 'local-exact' : 'local'));

        var origAt = (isRegrade && existing) ? (existing.submittedAt || existing.at || now) : now;
        var prevHelp = (isRegrade && existing)
          ? normalizeHelpLevel(existing.help_level != null ? existing.help_level : (existing.hint_used ? 1 : 0))
          : 0;
        var storedHelp = normalizeHelpLevel((c.questionHelp || {})[qid]);
        var optHelp = normalizeHelpLevel(
          opts.helpLevel != null ? opts.helpLevel
            : (opts.help_level != null ? opts.help_level : (opts.hint_used ? 1 : 0))
        );
        var helpLevel = Math.max(optHelp, storedHelp, prevHelp);
        var hintUsed = helpLevel > 0;
        c.responses[qid] = {
          reviewExposure: c.round > 1 && global.ReviewPolicy && global.ReviewPolicy.captureExposure ?
            global.ReviewPolicy.captureExposure(q, existing, c) : '',
          type: q.type,
          value: v,
          at: origAt,
          submittedAt: origAt,
          review: reviewVal,
          correct: correct,
          graded: isGraded,
          gradingSource: gradingSource,
          hint_used: hintUsed,
          help_level: helpLevel,
          snapshot: clone(q)
        };
        if (isRegrade) c.responses[qid].regradedAt = now;
        if (opts.handwritingId) {
          c.responses[qid].handwritingId = String(opts.handwritingId);
        } else if (isRegrade && existing && existing.handwritingId) {
          c.responses[qid].handwritingId = existing.handwritingId;
        }

        if (hasAiResult) {
          c.responses[qid].aiGrading = opts.aiResult;
        } else if (hasLocalResult) {
          c.responses[qid].localGrading = opts.localResult;
        }
        if (opts.fallback) {
          c.responses[qid].selfReported = true;
          c.responses[qid].fallback = true;
          c.responses[qid].fallbackReason = opts.reason || 'ai_offline';
        }
        if (existing && existing.selfReported) {
          c.responses[qid].selfReported = true;
          c.responses[qid].markedAt = existing.markedAt || now;
        }
        delete c.drafts[qid];
        if (c.questionHelp && Object.prototype.hasOwnProperty.call(c.questionHelp, qid)) {
          delete c.questionHelp[qid];
        }
        var evidenceKid = (global.ReviewPolicy && typeof global.ReviewPolicy.resolveOwnerKid === 'function')
          ? global.ReviewPolicy.resolveOwnerKid(sid, id, q)
          : (q.knowledge_id || id);
        if (Array.isArray(Store.get().attempts)) {
          var attempts = Store.get().attempts;
          var updatedAttempt = false;
          if (isRegrade) {
            for (var ai = attempts.length - 1; ai >= 0; ai--) {
              var a = attempts[ai];
              if (!a) continue;
              var aQid = a.questionId || a.question_id;
              var aKid = a.knowledgeId || a.knowledge_id;
              if (aQid === qid && (aKid === evidenceKid || aKid === id) && (!origAt || a.at === origAt)) {
                a.answer = v;
                a.correct = correct;
                a.knowledgeId = evidenceKid;
                a.knowledge_id = evidenceKid;
                a.gradingSource = gradingSource;
                a.hint_used = hintUsed;
                a.help_level = helpLevel;
                a.regraded = true;
                updatedAttempt = true;
                break;
              }
            }
          }
          if (!updatedAttempt) {
            var attRow = {
              questionId: qid, question_id: qid, knowledgeId: evidenceKid, knowledge_id: evidenceKid, subject: sid,
              reviewExposure: c.responses[qid].reviewExposure,
              answer: v, correct: correct, at: origAt, gradingSource: gradingSource,
              hint_used: hintUsed, help_level: helpLevel
            };
            if (evidenceKid && evidenceKid !== id) attRow.contextLessonId = id;
            attempts.push(attRow);
          }
        }
        if ((isObjective || hasAiResult || hasLocalResult) && correct === false) {
          var routeRes = scheduleCourseRemediation(id, qid, q, c.round);
          if (routeRes && routeRes.routed) {
            c.responses[qid].routedOut = { ownerKid: routeRes.ownerKid, ownerTitle: routeRes.ownerTitle, targetState: routeRes.targetState };
          }
        } else if (isRegrade && correct === true) {
          var sAttrs = Store.get().studySupport && Store.get().studySupport.mistakeAttributions;
          var attrKey = 'lesson:' + sid + ':' + id + ':r' + c.round + ':' + qid;
          if (sAttrs && sAttrs[attrKey] && sAttrs[attrKey].source === 'ai') {
            delete sAttrs[attrKey];
          }
          delete c.responses[qid].routedOut;
          if (global.ReviewPolicy && typeof global.ReviewPolicy.revokeCrossLessonWrong === 'function') {
            global.ReviewPolicy.revokeCrossLessonWrong(sid, id, q, { now: now });
          }
          if (c.completedAt) {
            applyNextSchedule(id, c, !!unifiedLesson(id), now, null, qid);
          }
        }
        // An optional exercise does not undo an already recorded reading self-review.
        if (!isRegrade && c.completionSource !== 'CONCEPT_SELF_REPORT') c.completedAt = '';
        return { ok: true, response: c.responses[qid] };
      });
    }
    function gradeWithAI(id, qid, value, round, opts) {
      if (!validRound(id, round)) return Promise.resolve(stale());
      opts = opts || {};
      var q = question(id, qid), v = String(value || '').trim();
      var hwImg = String(opts.handwritingImage || '').trim();
      var hwImgs = Array.isArray(opts.handwritingImages) ? opts.handwritingImages.filter(Boolean) : [];
      var hasHw = !!(hwImg || hwImgs.length);
      if (!q) return Promise.resolve({ ok: false, reason: '题目不属于当前课程。' });
      if (!v && !hasHw) return Promise.resolve({ ok: false, reason: q.type === 'mcq' ? '请先选择一个选项。' : '请写下你的作答内容后再提交 AI 批改。' });
      if (q.type === 'mcq' && Array.isArray(q.option_ids) && q.option_ids.length && q.option_ids.indexOf(v) < 0) return Promise.resolve({ ok: false, reason: '请选择一个有效选项。' });

      // 选择题直接由前端即时判分
      if (q.type === 'mcq') {
        var res = submit(id, qid, v, round, opts);
        return Promise.resolve(res);
      }

      // 填空题与简答/计算题：先保存文字草稿（纯手写提交时不覆盖已有文字草稿）
      if (v) setDraft(id, qid, v, round);
      var isRegrade = opts.regrade === true;
      var existing = context(id).responses[qid];
      if (!isRegrade && existing && (existing.graded || String(existing.value || '').trim())) {
        return Promise.resolve({ ok: true, already: true, response: existing });
      }

      if (opts.signal && opts.signal.aborted) {
        return Promise.resolve({ ok: false, retryable: true, reason: 'cancelled', error: { kind: 'cancelled', message: '已取消' }, draft: v, message: '已取消' });
      }

      var gradeQ = q;
      if (isRegrade) {
        var latestQ = newQuestionById(qid);
        if (latestQ) {
          gradeQ = Object.assign({}, q, {
            stem: latestQ.stem || latestQ.prompt || q.stem,
            prompt: latestQ.prompt || latestQ.stem || q.prompt,
            answer: latestQ.answer != null ? latestQ.answer : q.answer,
            accepted: Array.isArray(latestQ.accepted) ? latestQ.accepted.slice() : q.accepted,
            rubric: Array.isArray(latestQ.rubric) && latestQ.rubric.length ? latestQ.rubric.slice() : q.rubric,
            analysis: Array.isArray(latestQ.analysis) && latestQ.analysis.length ? latestQ.analysis.slice() : q.analysis,
            max_score: latestQ.max_score != null ? latestQ.max_score : q.max_score
          });
        }
      }
      var stdAnswer = gradeQ.type === 'mcq'
        ? String(gradeQ.answer_id != null ? gradeQ.answer_id : (gradeQ.answer != null ? gradeQ.answer : ''))
        : String(gradeQ.answer != null ? gradeQ.answer : (gradeQ.answer_id != null ? gradeQ.answer_id : ''));
      var rubricData = gradeQ.rubric && gradeQ.rubric.length ? gradeQ.rubric : (Array.isArray(gradeQ.analysis) ? gradeQ.analysis : []);
      var analysisData = gradeQ.analysis || gradeQ.explain || [];

      // 填空题本地精确命中快车道：仅纯文本且明确精确命中时本地判对；手写图或未命中交在线 AI 评判
      var passedHelp = Math.max(
        normalizeHelpLevel(opts.helpLevel != null ? opts.helpLevel : (opts.help_level != null ? opts.help_level : (opts.hint_used ? 1 : 0))),
        normalizeHelpLevel((context(id).questionHelp || {})[qid])
      );
      if (!hasHw && gradeQ.type === 'fill' && isExactFillMatch(gradeQ, v)) {
        var localRes = buildLocalExactGrading(stdAnswer, analysisData);
        var exactSub = submit(id, qid, v, round, { localResult: localRes, gradingSource: 'local-exact', regrade: isRegrade, handwritingId: opts.handwritingId, helpLevel: passedHelp });
        if (!exactSub || !exactSub.ok) {
          return Promise.resolve(exactSub || { ok: false, retryable: true, reason: 'save_failed', draft: v, message: '作答记录保存失败，请重试。' });
        }
        return Promise.resolve({
          ok: true,
          graded: true,
          ai: false,
          localExact: true,
          gradingSource: 'local-exact',
          data: localRes,
          response: exactSub.response
        });
      }

      var aiReady = isGradingAIReady();
      if (!aiReady) {
        return Promise.resolve({
          ok: false,
          needConfig: true,
          reason: 'ai_not_ready',
          draft: v,
          message: '填空题与简答/计算题需要连接本地 AI 进行专业批改。当前尚未连接本地 AI 服务或未配置密钥，你的作答草稿已自动保存，请先配置 AI 后再点击批改。'
        });
      }

      var partialPlan = (!opts.forceFullRetry && gradeQ.type === 'open')
        ? getPartialRetryPlan(sid, id, context(id), gradeQ)
        : null;
      var activePartialPlan = (partialPlan && partialPlan.eligible) ? partialPlan : null;

      var lessonContextText = gradeQ.context || '';
      if (!lessonContextText && global.Subjects && typeof global.Subjects.getUnifiedLesson === 'function') {
        var uniLessonForCtx = global.Subjects.getUnifiedLesson(sid, id);
        var rmCtx = uniLessonForCtx && uniLessonForCtx.reading_material;
        if (rmCtx && Array.isArray(rmCtx.paragraphs) && rmCtx.paragraphs.length) {
          var ctxLines = [];
          if (rmCtx.title) ctxLines.push('本课材料标题：' + rmCtx.title);
          ctxLines.push(rmCtx.paragraphs.join('\n'));
          if (Array.isArray(rmCtx.notes) && rmCtx.notes.length) {
            ctxLines.push('字词注释：' + rmCtx.notes.join(' '));
          }
          lessonContextText = ctxLines.join('\n');
        }
      }

      var gradeParams = {
        subject: sid,
        questionType: gradeQ.type || 'open',
        context: lessonContextText,
        figureNotes: extractFigureNotes(gradeQ),
        stem: gradeQ.prompt || gradeQ.stem || (gradeQ.snapshot && gradeQ.snapshot.prompt) || '',
        standardAnswer: stdAnswer,
        accepted: Array.isArray(gradeQ.accepted) ? gradeQ.accepted.slice() : [],
        rubric: rubricData,
        maxScore: gradeQ.max_score || gradeQ.maxScore,
        analysis: analysisData,
        studentAnswer: v
      };
      if (hwImg) gradeParams.handwritingImage = hwImg;
      if (hwImgs.length) gradeParams.handwritingImages = hwImgs;
      if (activePartialPlan) {
        gradeParams.partialRetry = {
          lockedRubrics: activePartialPlan.lockedItems.map(function (x) { return x.criterion; }),
          pendingRubrics: activePartialPlan.pendingItems.map(function (x) { return x.criterion; }),
          pendingMaxScore: activePartialPlan.pendingScore,
          fullMaxScore: activePartialPlan.fullMaxScore
        };
      }

      return AI.gradeQuestion(gradeParams, opts).then(function (aiRes) {
        if (opts.signal && opts.signal.aborted) {
          if (v) setDraft(id, qid, v, round);
          return { ok: false, retryable: true, reason: 'cancelled', error: { kind: 'cancelled', message: '已取消' }, draft: v, message: '已取消' };
        }
        if (aiRes && aiRes.ok && aiRes.data && typeof aiRes.data.correct === 'boolean') {
          var finalAiData = activePartialPlan ? mergePartialRetryGrading(gradeQ, activePartialPlan, aiRes.data) : aiRes.data;
          if (opts.forceFullRetry && finalAiData && typeof finalAiData === 'object') finalAiData.forceFullRetry = true;
          var finalVal = hasHw
            ? String((finalAiData && finalAiData.recognized_answer) || v || '（手写图片作答）').trim()
            : v;
          var subRes = submit(id, qid, finalVal, round, {
            aiResult: finalAiData,
            gradingSource: 'ai',
            regrade: isRegrade,
            handwritingId: opts.handwritingId,
            helpLevel: passedHelp
          });
          if (!subRes || !subRes.ok) {
            return subRes || { ok: false, retryable: true, reason: 'save_failed', draft: v, message: 'AI 批改结果保存失败，作答草稿已保留，请重试。' };
          }
          return {
            ok: true,
            graded: true,
            ai: true,
            gradingSource: 'ai',
            data: finalAiData,
            response: subRes.response
          };
        }
        if (v) setDraft(id, qid, v, round);
        var errObj = aiRes && aiRes.error ? aiRes.error : null;
        return {
          ok: false,
          retryable: true,
          reason: (errObj && errObj.kind) || 'ai_error',
          error: errObj,
          draft: v,
          message: (errObj && errObj.message) || 'AI 批改服务返回异常，作答草稿已保留，请点击重试。'
        };
      }).catch(function (err) {
        if (v) setDraft(id, qid, v, round);
        var isCancelled = (opts.signal && opts.signal.aborted) || (err && err.name === 'AbortError');
        return {
          ok: false,
          retryable: true,
          reason: isCancelled ? 'cancelled' : 'exception',
          error: isCancelled ? { kind: 'cancelled', message: '已取消' } : err,
          draft: v,
          message: isCancelled ? '已取消' : ('AI 批改调用异常：' + (err && err.message ? err.message : String(err || '未知错误')) + '（作答草稿已保留，可稍后重试）。')
        };
      });
    }
    var submitWithAI = gradeWithAI;
    function markWrong(id, qid, round, reason) {
      if (!validRound(id, round)) return stale();
      var q = question(id, qid);
      var cur = context(id).responses[qid];
      if (!q || !cur || !(cur.submittedAt || cur.at || cur.graded)) return { ok: false, reason: '请先提交作答后再改记错题。' };
      if (cur.correct === false) return { ok: true, already: true, response: cur };
      return Store.transaction(function () {
        var c = context(id), r = c.responses[qid], now = remember(c);
        var origAt = r.submittedAt || r.at || '';
        r.correct = false;
        r.review = 'again';
        r.markedWrongManually = true;
        r.markedWrongReason = reason || 'accidental';
        r.markedWrongAt = now;
        var evidenceKidMw = (global.ReviewPolicy && typeof global.ReviewPolicy.resolveOwnerKid === 'function')
          ? global.ReviewPolicy.resolveOwnerKid(sid, id, q)
          : (q.knowledge_id || id);
        if (Array.isArray(Store.get().attempts)) {
          var attempts = Store.get().attempts;
          var matched = false;
          for (var ai = attempts.length - 1; ai >= 0; ai--) {
            var a = attempts[ai];
            if (!a) continue;
            var aQid = a.questionId || a.question_id;
            var aKid = a.knowledgeId || a.knowledge_id;
            if (aQid === qid && (aKid === evidenceKidMw || aKid === id) && (!origAt || a.at === origAt)) {
              a.correct = false;
              a.knowledgeId = evidenceKidMw;
              a.knowledge_id = evidenceKidMw;
              a.markedWrongManually = true;
              matched = true;
              break;
            }
          }
          if (!matched) {
            var mwRow = {
              questionId: qid, question_id: qid, knowledgeId: evidenceKidMw, knowledge_id: evidenceKidMw, subject: sid,
              answer: r.value || '', correct: false, at: origAt || now,
              gradingSource: r.gradingSource || 'local', markedWrongManually: true
            };
            if (evidenceKidMw && evidenceKidMw !== id) mwRow.contextLessonId = id;
            attempts.push(mwRow);
          }
        }
        var mwRoute = scheduleCourseRemediation(id, qid, q, c.round);
        if (mwRoute && mwRoute.routed) {
          r.routedOut = { ownerKid: mwRoute.ownerKid, ownerTitle: mwRoute.ownerTitle, targetState: mwRoute.targetState };
        }
        if (c.completedAt) {
          applyNextSchedule(id, c, !!unifiedLesson(id), now, null, qid);
        }
        return { ok: true, response: r };
      });
    }
    function review(id, qid, value, round) {
      if (!validRound(id, round)) return stale();
      var q = question(id, qid);
      if (!q || ['understood', 'again', 'teacher'].indexOf(value) < 0 || !context(id).responses[qid]) return { ok: false, reason: '先提交答案，再对照参考自评。' };
      return Store.transaction(function () {
        var c = context(id), now = remember(c); c.responses[qid].review = value;
        if (value !== 'understood' && (unifiedLesson(id) || q.type === 'fill' || q.type === 'open' || q.role === 'retest')) {
          var revRoute = scheduleCourseRemediation(id, qid, q, c.round);
          if (revRoute && revRoute.routed) {
            c.responses[qid].routedOut = { ownerKid: revRoute.ownerKid, ownerTitle: revRoute.ownerTitle, targetState: revRoute.targetState };
          }
        }
        if (c.completedAt && value !== 'understood') {
          applyNextSchedule(id, c, !!unifiedLesson(id), now, null, qid);
        }
        return { ok: true };
      });
    }
    function completeIfMarked(id) {
      var c = context(id);
      var isUni = !!unifiedLesson(id);
      if (isUni) {
        if (unansweredRequiredIds(id).length > 0) return false;
      } else {
        if ((lesson(id).question_ids || []).some(function (k) { return !c.responses[k] || !c.responses[k].review; })) return false;
      }
      var now = new Date().toISOString();
      if (!c.completedAt) { c.completedAt = now; c.completionSource = 'SELF_REPORT'; }
      applyNextSchedule(id, c, isUni, now, null, null);
      return true;
    }
    function mark(id, qid, value, round) {
      if (!validRound(id, round)) return stale();
      var q = question(id, qid);
      if (!q || ['understood', 'again'].indexOf(value) < 0) return { ok: false, reason: '请选择本题的学习状态。' };
      var old = context(id).responses[qid];
      var isObj = q.type === 'mcq' || q.type === 'fill' || q.type === 'number';
      if (unifiedLesson(id) && !isObj && (!old || !String(old.value || '').trim())) {
        return { ok: false, reason: '请先写下本题的解题思路或答案并保存，再选择「学会了」或「有疑惑」。' };
      }
      if (old && old.selfReported && old.review === value) return { ok: true, already: true, completed: !!context(id).completedAt };
      return Store.transaction(function () {
        var c = context(id), r = c.responses[qid] || { value: '', correct: null };
        r.review = value; r.selfReported = true; r.markedAt = remember(c);
        c.responses[qid] = r;
        if (value === 'again' && (unifiedLesson(id) || q.type === 'fill' || q.type === 'open' || q.role === 'retest')) {
          scheduleCourseRemediation(id, qid, q, c.round);
        }
        return { ok: true, completed: unifiedLesson(id) ? !!c.completedAt : completeIfMarked(id) };
      });
    }
    function finish(id) {
      if (!lesson(id)) return stale();
      if (context(id).completedAt) return { ok: true, already: true };
      if (unifiedLesson(id)) {
        var missing = unansweredRequiredIds(id);
        if (missing.length) return { ok: false, reason: '请先完成本课全部必做练习（还剩 ' + missing.length + ' 题未完成），再标记本课学完。' };
      } else if (lesson(id).question_ids.some(function (k) { return !context(id).responses[k] || !context(id).responses[k].review; })) {
        return { ok: false, reason: '可以记录概念自评，或为每道核心题选择学习状态。' };
      }
      return Store.transaction(function () { completeIfMarked(id); return { ok: true }; });
    }
    function clean(value) { return String(value || '').replace(/^【[^】]*】\s*/, '').normalize('NFKC').replace(/\s+/g, ''); }
    function exampleQuestions(id, ex) {
      var prompt = clean(ex.problem || ex.zh), explicit = ex.question_id || ex.questionId;
      return baselineQuestionIds(id).filter(function (qid) {
        var q = question(id, qid); if (!q) return false;
        if (explicit) return explicit === qid;
        return !!prompt && (prompt === clean(q.prompt) || q.content_revision && prompt === clean(q.content_revision.previous_prompt));
      });
    }
    function guide(id) { var g = global.SCIENCE_GUIDES && SCIENCE_GUIDES.guides[id]; return g && g.subject === sid ? g : null; }
    // Cross-lesson references are explicit declarations for chemistry and the
    // accepted math/physics scopes, never inferred from a shared concept.
    function mathLogicScoped(id) { return sid === 'math' && ['MATH-LOGIC-0001','MATH-LOGIC-0002','MATH-LOGIC-0004','MATH-LOGIC-0005','MATH-LOGIC-0006','MATH-LOGIC-0007','MATH-LOGIC-0008','MATH-ALG-0001','MATH-ALG-0002','MATH-ALG-0003','MATH-ALG-0005','MATH-ALG-0006','MATH-ALG-0008','MATH-ALG-0009','MATH-ALG-0010','MATH-CPLX-0001','MATH-CPLX-0002','MATH-CPLX-0003','MATH-FUNC-0001','MATH-FUNC-0002','MATH-FUNC-0004','MATH-FUNC-0005','MATH-FUNC-0006','MATH-FUNC-0007','MATH-FUNC-0008','MATH-FUNC-0009','MATH-FUNC-0010','MATH-FUNC-0011','MATH-FUNC-0012','MATH-FUNC-0013','MATH-FUNC-0014','MATH-FUNC-0015','MATH-FUNC-0016','MATH-FUNC-0017','MATH-FUNC-0019','MATH-FUNC-0020','MATH-DER-0001','MATH-DER-0002','MATH-DER-0003','MATH-DER-0004','MATH-DER-0005','MATH-DER-0006','MATH-DER-0007','MATH-DER-0009','MATH-DER-0011','MATH-DER-0012','MATH-DER-0013','MATH-DER-0014','MATH-SEQ-0002','MATH-SEQ-0003','MATH-SEQ-0004','MATH-SEQ-0006','MATH-SEQ-0007','MATH-SEQ-0008','MATH-SEQ-0009','MATH-SEQ-0010','MATH-SEQ-0012','MATH-TRIG-0001','MATH-TRIG-0002','MATH-TRIG-0003','MATH-TRIG-0004','MATH-TRIG-0005','MATH-TRIG-0006','MATH-TRIG-0007','MATH-TRIG-0008','MATH-TRIG-0009','MATH-TRIG-0010','MATH-TRIG-0011','MATH-TRIG-0012','MATH-TRIG-0013','MATH-TRIG-0014','MATH-VEC-0001','MATH-VEC-0002','MATH-VEC-0003','MATH-VEC-0004','MATH-VEC-0005','MATH-VEC-0006','MATH-VEC-0007','MATH-VEC-0008','MATH-GEO-0001','MATH-GEO-0002','MATH-GEO-0003','MATH-GEO-0004','MATH-GEO-0005','MATH-GEO-0006','MATH-GEO-0007','MATH-GEO-0008','MATH-GEO-0009','MATH-GEO-0010','MATH-GEO-0011','MATH-GEO-0012','MATH-GEO-0013','MATH-GEO-0014','MATH-GEO-0015','MATH-GEO-0016','MATH-GEO-0017','MATH-GEO-0018','MATH-AG-0001','MATH-AG-0002','MATH-AG-0003','MATH-AG-0004','MATH-AG-0005','MATH-AG-0006','MATH-AG-0007','MATH-AG-0008','MATH-AG-0009','MATH-AG-0010','MATH-AG-0011','MATH-AG-0012','MATH-AG-0015','MATH-AG-0013','MATH-AG-0016','MATH-AG-0017','MATH-AG-0018','MATH-AG-0019','MATH-AG-0020','MATH-COUNT-0001','MATH-COUNT-0002','MATH-COUNT-0003','MATH-COUNT-0004','MATH-COUNT-0005','MATH-COUNT-0006','MATH-COUNT-0007','MATH-PROB-0001','MATH-PROB-0002','MATH-PROB-0003','MATH-PROB-0004','MATH-PROB-0005','MATH-PROB-0006','MATH-PROB-0008','MATH-PROB-0009','MATH-PROB-0011','MATH-PROB-0012','MATH-PROB-0013','MATH-PROB-0014','MATH-STAT-0001','MATH-STAT-0002','MATH-STAT-0003','MATH-STAT-0004','MATH-STAT-0005','MATH-STAT-0006','MATH-STAT-0007','MATH-STAT-0008','MATH-STAT-0009','MATH-STAT-0010','MATH-MODEL-0001','MATH-MODEL-0002','MATH-MODEL-0003','MATH-MODEL-0004'].indexOf(id) >= 0; }
    function biologyFoundationsScoped(id) { return sid === 'biology' && (/^BIO-CELL-000[1-5]$/.test(id) || ['BIO-CELL-0006','BIO-CELL-0007','BIO-CELL-0009','BIO-CELL-0010','BIO-CELL-0011'].indexOf(id) >= 0 || ["BIO-CELL-0012","BIO-CELL-0013","BIO-CELL-0014","BIO-CELL-0015","BIO-CELL-0017"].indexOf(id) >= 0 || ["BIO-CELL-0018","BIO-CELL-0019","BIO-CELL-0020","BIO-CELL-0016","BIO-CELL-0021"].indexOf(id) >= 0 || ["BIO-CELL-0022","BIO-CELL-0023","BIO-CELL-0024","BIO-CELL-0025","BIO-CELL-0026"].indexOf(id) >= 0 || ["BIO-CELL-0027","BIO-CELL-0029","BIO-CELL-0030","BIO-CELL-0031","BIO-CELL-0032"].indexOf(id) >= 0 || ["BIO-CELL-0033","BIO-CELL-0034","BIO-CELL-0035","BIO-CELL-0036"].indexOf(id) >= 0 || ["BIO-GENE-0001","BIO-GENE-0003","BIO-GENE-0004","BIO-GENE-0005","BIO-GENE-0007"].indexOf(id) >= 0 || ["BIO-GENE-0008","BIO-GENE-0009","BIO-GENE-0010","BIO-GENE-0012","BIO-GENE-0013"].indexOf(id) >= 0 || ["BIO-GENE-0014","BIO-GENE-0015","BIO-GENE-0016","BIO-GENE-0017","BIO-GENE-0018"].indexOf(id) >= 0 || ["BIO-GENE-0019","BIO-GENE-0020","BIO-GENE-0021","BIO-GENE-0022","BIO-GENE-0023"].indexOf(id) >= 0 || ["BIO-GENE-0024","BIO-GENE-0025","BIO-GENE-0026","BIO-GENE-0027","BIO-GENE-0028"].indexOf(id) >= 0 || ["BIO-GENE-0029","BIO-GENE-0030","BIO-GENE-0031","BIO-GENE-0032","BIO-GENE-0033"].indexOf(id) >= 0 || ["BIO-GENE-0034","BIO-GENE-0035","BIO-GENE-0036","BIO-GENE-0037","BIO-GENE-0038"].indexOf(id) >= 0 || ["BIO-HOME-0001","BIO-HOME-0002","BIO-HOME-0003","BIO-HOME-0004","BIO-HOME-0005"].indexOf(id) >= 0 || ["BIO-HOME-0006","BIO-HOME-0007","BIO-HOME-0008","BIO-HOME-0009","BIO-HOME-0010"].indexOf(id) >= 0 || ["BIO-HOME-0011","BIO-HOME-0012","BIO-HOME-0013","BIO-HOME-0014","BIO-HOME-0015"].indexOf(id) >= 0 || ["BIO-HOME-0016","BIO-HOME-0017","BIO-HOME-0018","BIO-HOME-0019","BIO-HOME-0020"].indexOf(id) >= 0 || ["BIO-HOME-0021","BIO-HOME-0022","BIO-HOME-0023","BIO-HOME-0024","BIO-HOME-0025"].indexOf(id) >= 0 || ["BIO-HOME-0026","BIO-HOME-0027","BIO-HOME-0028","BIO-ECO-0001","BIO-ECO-0002"].indexOf(id) >= 0 || ["BIO-ECO-0003","BIO-ECO-0004","BIO-ECO-0006","BIO-ECO-0007","BIO-ECO-0008"].indexOf(id) >= 0 || ["BIO-ECO-0009","BIO-ECO-0010","BIO-ECO-0011","BIO-ECO-0013","BIO-ECO-0014"].indexOf(id) >= 0 || ["BIO-ECO-0015","BIO-ECO-0016","BIO-ECO-0017","BIO-ECO-0018","BIO-ECO-0019"].indexOf(id) >= 0 || ["BIO-ECO-0020","BIO-ECO-0021","BIO-ECO-0022","BIO-TECH-0001","BIO-TECH-0002"].indexOf(id) >= 0 || ["BIO-TECH-0003","BIO-TECH-0004","BIO-TECH-0005","BIO-TECH-0006","BIO-TECH-0008"].indexOf(id) >= 0 || ["BIO-TECH-0009","BIO-TECH-0010","BIO-TECH-0011","BIO-TECH-0012","BIO-TECH-0013"].indexOf(id) >= 0 || ["BIO-TECH-0014","BIO-TECH-0015","BIO-TECH-0016","BIO-TECH-0017","BIO-TECH-0018"].indexOf(id) >= 0 || ["BIO-TECH-0019","BIO-TECH-0021","BIO-TECH-0022","BIO-TECH-0023","BIO-TECH-0024"].indexOf(id) >= 0 || ["BIO-TECH-0025","BIO-TECH-0026","BIO-TECH-0027","BIO-TECH-0028","BIO-EXPT-0001"].indexOf(id) >= 0 || ["BIO-EXPT-0002","BIO-EXPT-0003","BIO-EXPT-0004","BIO-EXPT-0005","BIO-EXPT-0006"].indexOf(id) >= 0 || ["BIO-EXPT-0008","BIO-EXPT-0009","BIO-EXPT-0010","BIO-EXPT-0011","BIO-EXPT-0012"].indexOf(id) >= 0 || ["BIO-EXPT-0013","BIO-EXPT-0014","BIO-EXPT-0015","BIO-EXPT-0016"].indexOf(id) >= 0); }
    // Fixed context receipts extend displayed material only; source guides stay immutable.
    var chemistryOriginalContextRegistry = {"CHEM-PRIN-0029":{"question_id":"CHEM-PRIN-0029-APPLY-2","context":"同课基础情境：某缓冲溶液中弱酸$0.10$摩尔、共轭碱$0.10$摩尔，加入$0.010$摩尔强酸，$pK_a=5.00$，忽略体积和活度影响，估算酸碱度。","cross_question_exposures":[],"finite_question_pool":["CHEM-BASE-0011-APPLY-1","CHEM-BASE-0011-APPLY-2","CHEM-BASE-0013-APPLY-1","CHEM-BASE-0013-APPLY-2","CHEM-BASE-0018-APPLY-1","CHEM-BASE-0018-APPLY-2","CHEM-EXPT-0014-APPLY-1","CHEM-EXPT-0014-APPLY-2","CHEM-FLOW-0004-APPLY-1","CHEM-FLOW-0004-APPLY-2","CHEM-PRIN-0012-APPLY-1","CHEM-PRIN-0012-APPLY-2","CHEM-PRIN-0019-APPLY-1","CHEM-PRIN-0019-APPLY-2","CHEM-PRIN-0021-APPLY-1","CHEM-PRIN-0021-APPLY-2","CHEM-PRIN-0022-APPLY-1","CHEM-PRIN-0022-APPLY-2","CHEM-PRIN-0023-APPLY-1","CHEM-PRIN-0023-APPLY-2","CHEM-PRIN-0024-APPLY-1","CHEM-PRIN-0024-APPLY-2","CHEM-PRIN-0025-APPLY-1","CHEM-PRIN-0025-APPLY-2","CHEM-PRIN-0026-APPLY-1","CHEM-PRIN-0026-APPLY-2","CHEM-PRIN-0027-APPLY-1","CHEM-PRIN-0027-APPLY-2","CHEM-PRIN-0028-APPLY-1","CHEM-PRIN-0028-APPLY-2","CHEM-PRIN-0029-APPLY-1","CHEM-PRIN-0029-APPLY-2","CHEM-PRIN-0030-APPLY-1","CHEM-PRIN-0030-APPLY-2","CHEM-PRIN-0031-APPLY-1","CHEM-PRIN-0031-APPLY-2","CHEM-PRIN-0032-APPLY-1","CHEM-PRIN-0032-APPLY-2","CHEM-PRIN-0033-APPLY-1","CHEM-PRIN-0033-APPLY-2","CHEM-PRIN-0034-APPLY-1","CHEM-PRIN-0034-APPLY-2","CHEM-PRIN-0035-APPLY-1","CHEM-PRIN-0035-APPLY-2","CHEM-PRIN-0036-APPLY-1","CHEM-PRIN-0036-APPLY-2","CHEM-PRIN-0037-APPLY-1","CHEM-PRIN-0037-APPLY-2","CHEM-PRIN-0038-APPLY-1","CHEM-PRIN-0038-APPLY-2","CHEM-PRIN-0039-APPLY-1","CHEM-PRIN-0039-APPLY-2","CHEM-PRIN-0040-APPLY-1","CHEM-PRIN-0040-APPLY-2","CHEM-STRC-0018-APPLY-1","CHEM-STRC-0018-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-PRIN-0030":{"question_id":"CHEM-PRIN-0030-APPLY-2","context":"同课基础情境：假定某$\\mathrm{AB_2}$盐纯水中$K_{sp}=4.0\\times10^{-12}$且仅简单溶解，求摩尔溶解度。","cross_question_exposures":[],"finite_question_pool":["CHEM-BASE-0011-APPLY-1","CHEM-BASE-0011-APPLY-2","CHEM-BASE-0013-APPLY-1","CHEM-BASE-0013-APPLY-2","CHEM-BASE-0018-APPLY-1","CHEM-BASE-0018-APPLY-2","CHEM-EXPT-0014-APPLY-1","CHEM-EXPT-0014-APPLY-2","CHEM-FLOW-0004-APPLY-1","CHEM-FLOW-0004-APPLY-2","CHEM-PRIN-0012-APPLY-1","CHEM-PRIN-0012-APPLY-2","CHEM-PRIN-0019-APPLY-1","CHEM-PRIN-0019-APPLY-2","CHEM-PRIN-0021-APPLY-1","CHEM-PRIN-0021-APPLY-2","CHEM-PRIN-0022-APPLY-1","CHEM-PRIN-0022-APPLY-2","CHEM-PRIN-0023-APPLY-1","CHEM-PRIN-0023-APPLY-2","CHEM-PRIN-0024-APPLY-1","CHEM-PRIN-0024-APPLY-2","CHEM-PRIN-0025-APPLY-1","CHEM-PRIN-0025-APPLY-2","CHEM-PRIN-0026-APPLY-1","CHEM-PRIN-0026-APPLY-2","CHEM-PRIN-0027-APPLY-1","CHEM-PRIN-0027-APPLY-2","CHEM-PRIN-0028-APPLY-1","CHEM-PRIN-0028-APPLY-2","CHEM-PRIN-0029-APPLY-1","CHEM-PRIN-0029-APPLY-2","CHEM-PRIN-0030-APPLY-1","CHEM-PRIN-0030-APPLY-2","CHEM-PRIN-0031-APPLY-1","CHEM-PRIN-0031-APPLY-2","CHEM-PRIN-0032-APPLY-1","CHEM-PRIN-0032-APPLY-2","CHEM-PRIN-0033-APPLY-1","CHEM-PRIN-0033-APPLY-2","CHEM-PRIN-0034-APPLY-1","CHEM-PRIN-0034-APPLY-2","CHEM-PRIN-0035-APPLY-1","CHEM-PRIN-0035-APPLY-2","CHEM-PRIN-0036-APPLY-1","CHEM-PRIN-0036-APPLY-2","CHEM-PRIN-0037-APPLY-1","CHEM-PRIN-0037-APPLY-2","CHEM-PRIN-0038-APPLY-1","CHEM-PRIN-0038-APPLY-2","CHEM-PRIN-0039-APPLY-1","CHEM-PRIN-0039-APPLY-2","CHEM-PRIN-0040-APPLY-1","CHEM-PRIN-0040-APPLY-2","CHEM-STRC-0018-APPLY-1","CHEM-STRC-0018-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-PRIN-0032":{"question_id":"CHEM-PRIN-0032-APPLY-2","context":"同课基础情境：题给氯化银$K_{sp}=1.8\\times10^{-10}$。在氯离子浓度近似固定为$0.010\\,\\mathrm{mol\\,L^{-1}}$且可忽略络合与活度修正的介质中，加入足量$\\mathrm{AgCl(s)}$，达到溶解平衡时仍有固体存在，求游离银离子浓度。","cross_question_exposures":[],"finite_question_pool":["CHEM-BASE-0011-APPLY-1","CHEM-BASE-0011-APPLY-2","CHEM-BASE-0013-APPLY-1","CHEM-BASE-0013-APPLY-2","CHEM-BASE-0018-APPLY-1","CHEM-BASE-0018-APPLY-2","CHEM-EXPT-0014-APPLY-1","CHEM-EXPT-0014-APPLY-2","CHEM-FLOW-0004-APPLY-1","CHEM-FLOW-0004-APPLY-2","CHEM-PRIN-0012-APPLY-1","CHEM-PRIN-0012-APPLY-2","CHEM-PRIN-0019-APPLY-1","CHEM-PRIN-0019-APPLY-2","CHEM-PRIN-0021-APPLY-1","CHEM-PRIN-0021-APPLY-2","CHEM-PRIN-0022-APPLY-1","CHEM-PRIN-0022-APPLY-2","CHEM-PRIN-0023-APPLY-1","CHEM-PRIN-0023-APPLY-2","CHEM-PRIN-0024-APPLY-1","CHEM-PRIN-0024-APPLY-2","CHEM-PRIN-0025-APPLY-1","CHEM-PRIN-0025-APPLY-2","CHEM-PRIN-0026-APPLY-1","CHEM-PRIN-0026-APPLY-2","CHEM-PRIN-0027-APPLY-1","CHEM-PRIN-0027-APPLY-2","CHEM-PRIN-0028-APPLY-1","CHEM-PRIN-0028-APPLY-2","CHEM-PRIN-0029-APPLY-1","CHEM-PRIN-0029-APPLY-2","CHEM-PRIN-0030-APPLY-1","CHEM-PRIN-0030-APPLY-2","CHEM-PRIN-0031-APPLY-1","CHEM-PRIN-0031-APPLY-2","CHEM-PRIN-0032-APPLY-1","CHEM-PRIN-0032-APPLY-2","CHEM-PRIN-0033-APPLY-1","CHEM-PRIN-0033-APPLY-2","CHEM-PRIN-0034-APPLY-1","CHEM-PRIN-0034-APPLY-2","CHEM-PRIN-0035-APPLY-1","CHEM-PRIN-0035-APPLY-2","CHEM-PRIN-0036-APPLY-1","CHEM-PRIN-0036-APPLY-2","CHEM-PRIN-0037-APPLY-1","CHEM-PRIN-0037-APPLY-2","CHEM-PRIN-0038-APPLY-1","CHEM-PRIN-0038-APPLY-2","CHEM-PRIN-0039-APPLY-1","CHEM-PRIN-0039-APPLY-2","CHEM-PRIN-0040-APPLY-1","CHEM-PRIN-0040-APPLY-2","CHEM-STRC-0018-APPLY-1","CHEM-STRC-0018-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-PRIN-0033":{"question_id":"CHEM-PRIN-0033-APPLY-2","context":"同课基础情境：锌铜电池中有$0.10\\,\\mathrm{mol}$锌氧化且电流效率为百分之百，电子与析出铜各多少？","cross_question_exposures":[],"finite_question_pool":["CHEM-BASE-0011-APPLY-1","CHEM-BASE-0011-APPLY-2","CHEM-BASE-0013-APPLY-1","CHEM-BASE-0013-APPLY-2","CHEM-BASE-0018-APPLY-1","CHEM-BASE-0018-APPLY-2","CHEM-EXPT-0014-APPLY-1","CHEM-EXPT-0014-APPLY-2","CHEM-FLOW-0004-APPLY-1","CHEM-FLOW-0004-APPLY-2","CHEM-PRIN-0012-APPLY-1","CHEM-PRIN-0012-APPLY-2","CHEM-PRIN-0019-APPLY-1","CHEM-PRIN-0019-APPLY-2","CHEM-PRIN-0021-APPLY-1","CHEM-PRIN-0021-APPLY-2","CHEM-PRIN-0022-APPLY-1","CHEM-PRIN-0022-APPLY-2","CHEM-PRIN-0023-APPLY-1","CHEM-PRIN-0023-APPLY-2","CHEM-PRIN-0024-APPLY-1","CHEM-PRIN-0024-APPLY-2","CHEM-PRIN-0025-APPLY-1","CHEM-PRIN-0025-APPLY-2","CHEM-PRIN-0026-APPLY-1","CHEM-PRIN-0026-APPLY-2","CHEM-PRIN-0027-APPLY-1","CHEM-PRIN-0027-APPLY-2","CHEM-PRIN-0028-APPLY-1","CHEM-PRIN-0028-APPLY-2","CHEM-PRIN-0029-APPLY-1","CHEM-PRIN-0029-APPLY-2","CHEM-PRIN-0030-APPLY-1","CHEM-PRIN-0030-APPLY-2","CHEM-PRIN-0031-APPLY-1","CHEM-PRIN-0031-APPLY-2","CHEM-PRIN-0032-APPLY-1","CHEM-PRIN-0032-APPLY-2","CHEM-PRIN-0033-APPLY-1","CHEM-PRIN-0033-APPLY-2","CHEM-PRIN-0034-APPLY-1","CHEM-PRIN-0034-APPLY-2","CHEM-PRIN-0035-APPLY-1","CHEM-PRIN-0035-APPLY-2","CHEM-PRIN-0036-APPLY-1","CHEM-PRIN-0036-APPLY-2","CHEM-PRIN-0037-APPLY-1","CHEM-PRIN-0037-APPLY-2","CHEM-PRIN-0038-APPLY-1","CHEM-PRIN-0038-APPLY-2","CHEM-PRIN-0039-APPLY-1","CHEM-PRIN-0039-APPLY-2","CHEM-PRIN-0040-APPLY-1","CHEM-PRIN-0040-APPLY-2","CHEM-STRC-0018-APPLY-1","CHEM-STRC-0018-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-PRIN-0034":{"question_id":"CHEM-PRIN-0034-APPLY-2","context":"同课基础情境：配平碱性介质中氢气氧化的半反应。","cross_question_exposures":[],"finite_question_pool":["CHEM-BASE-0011-APPLY-1","CHEM-BASE-0011-APPLY-2","CHEM-BASE-0013-APPLY-1","CHEM-BASE-0013-APPLY-2","CHEM-BASE-0018-APPLY-1","CHEM-BASE-0018-APPLY-2","CHEM-EXPT-0014-APPLY-1","CHEM-EXPT-0014-APPLY-2","CHEM-FLOW-0004-APPLY-1","CHEM-FLOW-0004-APPLY-2","CHEM-PRIN-0012-APPLY-1","CHEM-PRIN-0012-APPLY-2","CHEM-PRIN-0019-APPLY-1","CHEM-PRIN-0019-APPLY-2","CHEM-PRIN-0021-APPLY-1","CHEM-PRIN-0021-APPLY-2","CHEM-PRIN-0022-APPLY-1","CHEM-PRIN-0022-APPLY-2","CHEM-PRIN-0023-APPLY-1","CHEM-PRIN-0023-APPLY-2","CHEM-PRIN-0024-APPLY-1","CHEM-PRIN-0024-APPLY-2","CHEM-PRIN-0025-APPLY-1","CHEM-PRIN-0025-APPLY-2","CHEM-PRIN-0026-APPLY-1","CHEM-PRIN-0026-APPLY-2","CHEM-PRIN-0027-APPLY-1","CHEM-PRIN-0027-APPLY-2","CHEM-PRIN-0028-APPLY-1","CHEM-PRIN-0028-APPLY-2","CHEM-PRIN-0029-APPLY-1","CHEM-PRIN-0029-APPLY-2","CHEM-PRIN-0030-APPLY-1","CHEM-PRIN-0030-APPLY-2","CHEM-PRIN-0031-APPLY-1","CHEM-PRIN-0031-APPLY-2","CHEM-PRIN-0032-APPLY-1","CHEM-PRIN-0032-APPLY-2","CHEM-PRIN-0033-APPLY-1","CHEM-PRIN-0033-APPLY-2","CHEM-PRIN-0034-APPLY-1","CHEM-PRIN-0034-APPLY-2","CHEM-PRIN-0035-APPLY-1","CHEM-PRIN-0035-APPLY-2","CHEM-PRIN-0036-APPLY-1","CHEM-PRIN-0036-APPLY-2","CHEM-PRIN-0037-APPLY-1","CHEM-PRIN-0037-APPLY-2","CHEM-PRIN-0038-APPLY-1","CHEM-PRIN-0038-APPLY-2","CHEM-PRIN-0039-APPLY-1","CHEM-PRIN-0039-APPLY-2","CHEM-PRIN-0040-APPLY-1","CHEM-PRIN-0040-APPLY-2","CHEM-STRC-0018-APPLY-1","CHEM-STRC-0018-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-PRIN-0035":{"question_id":"CHEM-PRIN-0035-APPLY-2","context":"同课基础情境：理想甲醇燃料电池消耗$0.10\\,\\mathrm{mol}$甲醇完全转化为二氧化碳，需氧气多少？","cross_question_exposures":[],"finite_question_pool":["CHEM-BASE-0005-APPLY-1","CHEM-BASE-0005-APPLY-2","CHEM-BASE-0013-APPLY-1","CHEM-BASE-0013-APPLY-2","CHEM-BASE-0022-APPLY-1","CHEM-BASE-0022-APPLY-2","CHEM-ELEM-0008-APPLY-1","CHEM-ELEM-0008-APPLY-2","CHEM-PRIN-0033-APPLY-1","CHEM-PRIN-0033-APPLY-2","CHEM-PRIN-0034-APPLY-1","CHEM-PRIN-0034-APPLY-2","CHEM-PRIN-0035-APPLY-1","CHEM-PRIN-0035-APPLY-2","CHEM-PRIN-0036-APPLY-1","CHEM-PRIN-0036-APPLY-2","CHEM-PRIN-0037-APPLY-1","CHEM-PRIN-0037-APPLY-2","CHEM-PRIN-0038-APPLY-1","CHEM-PRIN-0038-APPLY-2","CHEM-PRIN-0039-APPLY-1","CHEM-PRIN-0039-APPLY-2","CHEM-PRIN-0040-APPLY-1","CHEM-PRIN-0040-APPLY-2","CHEM-STRC-0001-APPLY-1","CHEM-STRC-0001-APPLY-2","CHEM-STRC-0002-APPLY-1","CHEM-STRC-0002-APPLY-2","CHEM-STRC-0003-APPLY-1","CHEM-STRC-0003-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0005-APPLY-1","CHEM-STRC-0005-APPLY-2","CHEM-STRC-0006-APPLY-1","CHEM-STRC-0006-APPLY-2","CHEM-STRC-0007-APPLY-1","CHEM-STRC-0007-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0023-APPLY-1","CHEM-STRC-0023-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-PRIN-0038":{"question_id":"CHEM-PRIN-0038-APPLY-2","context":"同课基础情境：某活性材料每摩尔可逆接受一摩尔电子，摩尔质量$100\\,\\mathrm{g\\,mol^{-1}}$，取$F=96500\\,\\mathrm{C\\,mol^{-1}}$，理论比容量多少？","cross_question_exposures":[{"question_id":"CHEM-PRIN-0037-APPLY-1","knowledge_id":"CHEM-PRIN-0037","scope":"partial-answer","detail":"原情境明确F=96500 C/mol，提供电子物质的量与电荷换算所需常数；未给该目标Q=It、80%效率或0.0400mol析铜结论。"}],"finite_question_pool":["CHEM-BASE-0005-APPLY-1","CHEM-BASE-0005-APPLY-2","CHEM-BASE-0013-APPLY-1","CHEM-BASE-0013-APPLY-2","CHEM-BASE-0022-APPLY-1","CHEM-BASE-0022-APPLY-2","CHEM-ELEM-0008-APPLY-1","CHEM-ELEM-0008-APPLY-2","CHEM-PRIN-0033-APPLY-1","CHEM-PRIN-0033-APPLY-2","CHEM-PRIN-0034-APPLY-1","CHEM-PRIN-0034-APPLY-2","CHEM-PRIN-0035-APPLY-1","CHEM-PRIN-0035-APPLY-2","CHEM-PRIN-0036-APPLY-1","CHEM-PRIN-0036-APPLY-2","CHEM-PRIN-0037-APPLY-1","CHEM-PRIN-0037-APPLY-2","CHEM-PRIN-0038-APPLY-1","CHEM-PRIN-0038-APPLY-2","CHEM-PRIN-0039-APPLY-1","CHEM-PRIN-0039-APPLY-2","CHEM-PRIN-0040-APPLY-1","CHEM-PRIN-0040-APPLY-2","CHEM-STRC-0001-APPLY-1","CHEM-STRC-0001-APPLY-2","CHEM-STRC-0002-APPLY-1","CHEM-STRC-0002-APPLY-2","CHEM-STRC-0003-APPLY-1","CHEM-STRC-0003-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0005-APPLY-1","CHEM-STRC-0005-APPLY-2","CHEM-STRC-0006-APPLY-1","CHEM-STRC-0006-APPLY-2","CHEM-STRC-0007-APPLY-1","CHEM-STRC-0007-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0023-APPLY-1","CHEM-STRC-0023-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-PRIN-0039":{"question_id":"CHEM-PRIN-0039-APPLY-2","context":"同课基础情境：在题设电解质环境中，锌与铁接触且锌优先氧化，哪个金属被保护，电子流向如何？","cross_question_exposures":[],"finite_question_pool":["CHEM-BASE-0005-APPLY-1","CHEM-BASE-0005-APPLY-2","CHEM-BASE-0013-APPLY-1","CHEM-BASE-0013-APPLY-2","CHEM-BASE-0022-APPLY-1","CHEM-BASE-0022-APPLY-2","CHEM-ELEM-0008-APPLY-1","CHEM-ELEM-0008-APPLY-2","CHEM-PRIN-0033-APPLY-1","CHEM-PRIN-0033-APPLY-2","CHEM-PRIN-0034-APPLY-1","CHEM-PRIN-0034-APPLY-2","CHEM-PRIN-0035-APPLY-1","CHEM-PRIN-0035-APPLY-2","CHEM-PRIN-0036-APPLY-1","CHEM-PRIN-0036-APPLY-2","CHEM-PRIN-0037-APPLY-1","CHEM-PRIN-0037-APPLY-2","CHEM-PRIN-0038-APPLY-1","CHEM-PRIN-0038-APPLY-2","CHEM-PRIN-0039-APPLY-1","CHEM-PRIN-0039-APPLY-2","CHEM-PRIN-0040-APPLY-1","CHEM-PRIN-0040-APPLY-2","CHEM-STRC-0001-APPLY-1","CHEM-STRC-0001-APPLY-2","CHEM-STRC-0002-APPLY-1","CHEM-STRC-0002-APPLY-2","CHEM-STRC-0003-APPLY-1","CHEM-STRC-0003-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0005-APPLY-1","CHEM-STRC-0005-APPLY-2","CHEM-STRC-0006-APPLY-1","CHEM-STRC-0006-APPLY-2","CHEM-STRC-0007-APPLY-1","CHEM-STRC-0007-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0023-APPLY-1","CHEM-STRC-0023-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0001":{"question_id":"CHEM-STRC-0001-APPLY-2","context":"同课基础情境：求$^{56}_{26}\\mathrm{Fe}^{3+}$中的质子、中子和电子数。","cross_question_exposures":[],"finite_question_pool":["CHEM-BASE-0005-APPLY-1","CHEM-BASE-0005-APPLY-2","CHEM-BASE-0013-APPLY-1","CHEM-BASE-0013-APPLY-2","CHEM-BASE-0022-APPLY-1","CHEM-BASE-0022-APPLY-2","CHEM-ELEM-0008-APPLY-1","CHEM-ELEM-0008-APPLY-2","CHEM-PRIN-0033-APPLY-1","CHEM-PRIN-0033-APPLY-2","CHEM-PRIN-0034-APPLY-1","CHEM-PRIN-0034-APPLY-2","CHEM-PRIN-0035-APPLY-1","CHEM-PRIN-0035-APPLY-2","CHEM-PRIN-0036-APPLY-1","CHEM-PRIN-0036-APPLY-2","CHEM-PRIN-0037-APPLY-1","CHEM-PRIN-0037-APPLY-2","CHEM-PRIN-0038-APPLY-1","CHEM-PRIN-0038-APPLY-2","CHEM-PRIN-0039-APPLY-1","CHEM-PRIN-0039-APPLY-2","CHEM-PRIN-0040-APPLY-1","CHEM-PRIN-0040-APPLY-2","CHEM-STRC-0001-APPLY-1","CHEM-STRC-0001-APPLY-2","CHEM-STRC-0002-APPLY-1","CHEM-STRC-0002-APPLY-2","CHEM-STRC-0003-APPLY-1","CHEM-STRC-0003-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0005-APPLY-1","CHEM-STRC-0005-APPLY-2","CHEM-STRC-0006-APPLY-1","CHEM-STRC-0006-APPLY-2","CHEM-STRC-0007-APPLY-1","CHEM-STRC-0007-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0023-APPLY-1","CHEM-STRC-0023-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0002":{"question_id":"CHEM-STRC-0002-APPLY-2","context":"同课基础情境：某元素仅有质量近似35和37的两种同位素，原子数分数分别为75%和25%，平均相对原子质量多少？","cross_question_exposures":[],"finite_question_pool":["CHEM-BASE-0005-APPLY-1","CHEM-BASE-0005-APPLY-2","CHEM-BASE-0013-APPLY-1","CHEM-BASE-0013-APPLY-2","CHEM-BASE-0022-APPLY-1","CHEM-BASE-0022-APPLY-2","CHEM-ELEM-0008-APPLY-1","CHEM-ELEM-0008-APPLY-2","CHEM-PRIN-0033-APPLY-1","CHEM-PRIN-0033-APPLY-2","CHEM-PRIN-0034-APPLY-1","CHEM-PRIN-0034-APPLY-2","CHEM-PRIN-0035-APPLY-1","CHEM-PRIN-0035-APPLY-2","CHEM-PRIN-0036-APPLY-1","CHEM-PRIN-0036-APPLY-2","CHEM-PRIN-0037-APPLY-1","CHEM-PRIN-0037-APPLY-2","CHEM-PRIN-0038-APPLY-1","CHEM-PRIN-0038-APPLY-2","CHEM-PRIN-0039-APPLY-1","CHEM-PRIN-0039-APPLY-2","CHEM-PRIN-0040-APPLY-1","CHEM-PRIN-0040-APPLY-2","CHEM-STRC-0001-APPLY-1","CHEM-STRC-0001-APPLY-2","CHEM-STRC-0002-APPLY-1","CHEM-STRC-0002-APPLY-2","CHEM-STRC-0003-APPLY-1","CHEM-STRC-0003-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0005-APPLY-1","CHEM-STRC-0005-APPLY-2","CHEM-STRC-0006-APPLY-1","CHEM-STRC-0006-APPLY-2","CHEM-STRC-0007-APPLY-1","CHEM-STRC-0007-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0023-APPLY-1","CHEM-STRC-0023-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0003":{"question_id":"CHEM-STRC-0003-APPLY-2","context":"同课基础情境：一个$p$亚层有几个轨道，最多容纳几个电子？","cross_question_exposures":[],"finite_question_pool":["CHEM-STRC-0001-APPLY-1","CHEM-STRC-0001-APPLY-2","CHEM-STRC-0002-APPLY-1","CHEM-STRC-0002-APPLY-2","CHEM-STRC-0003-APPLY-1","CHEM-STRC-0003-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0005-APPLY-1","CHEM-STRC-0005-APPLY-2","CHEM-STRC-0006-APPLY-1","CHEM-STRC-0006-APPLY-2","CHEM-STRC-0007-APPLY-1","CHEM-STRC-0007-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0009-APPLY-1","CHEM-STRC-0009-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0012-APPLY-1","CHEM-STRC-0012-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0004":{"question_id":"CHEM-STRC-0004-APPLY-2","context":"同课基础情境：基态$2p^4$中有几个未成对电子？","cross_question_exposures":[],"finite_question_pool":["CHEM-STRC-0001-APPLY-1","CHEM-STRC-0001-APPLY-2","CHEM-STRC-0002-APPLY-1","CHEM-STRC-0002-APPLY-2","CHEM-STRC-0003-APPLY-1","CHEM-STRC-0003-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0005-APPLY-1","CHEM-STRC-0005-APPLY-2","CHEM-STRC-0006-APPLY-1","CHEM-STRC-0006-APPLY-2","CHEM-STRC-0007-APPLY-1","CHEM-STRC-0007-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0009-APPLY-1","CHEM-STRC-0009-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0012-APPLY-1","CHEM-STRC-0012-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0005":{"question_id":"CHEM-STRC-0005-APPLY-2","context":"同课基础情境：铁原子$Z=26$，基态为$[Ar]3d^64s^2$，写三价铁排布并核对电子数。","cross_question_exposures":[],"finite_question_pool":["CHEM-STRC-0001-APPLY-1","CHEM-STRC-0001-APPLY-2","CHEM-STRC-0002-APPLY-1","CHEM-STRC-0002-APPLY-2","CHEM-STRC-0003-APPLY-1","CHEM-STRC-0003-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0005-APPLY-1","CHEM-STRC-0005-APPLY-2","CHEM-STRC-0006-APPLY-1","CHEM-STRC-0006-APPLY-2","CHEM-STRC-0007-APPLY-1","CHEM-STRC-0007-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0009-APPLY-1","CHEM-STRC-0009-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0012-APPLY-1","CHEM-STRC-0012-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0006":{"question_id":"CHEM-STRC-0006-APPLY-2","context":"同课基础情境：取$h=6.63\\times10^{-34}\\,\\mathrm{J\\,s}$、$c=3.00\\times10^8\\,\\mathrm{m\\,s^{-1}}$，波长$500\\,\\mathrm{nm}$的光子能量约多少？","cross_question_exposures":[],"finite_question_pool":["CHEM-STRC-0001-APPLY-1","CHEM-STRC-0001-APPLY-2","CHEM-STRC-0002-APPLY-1","CHEM-STRC-0002-APPLY-2","CHEM-STRC-0003-APPLY-1","CHEM-STRC-0003-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0005-APPLY-1","CHEM-STRC-0005-APPLY-2","CHEM-STRC-0006-APPLY-1","CHEM-STRC-0006-APPLY-2","CHEM-STRC-0007-APPLY-1","CHEM-STRC-0007-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0009-APPLY-1","CHEM-STRC-0009-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0012-APPLY-1","CHEM-STRC-0012-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0007":{"question_id":"CHEM-STRC-0007-APPLY-2","context":"同课基础情境：某中性基态原子排布为$1s^22s^22p^63s^23p^5$，确定原子序数和常见周期族位置。","cross_question_exposures":[],"finite_question_pool":["CHEM-STRC-0001-APPLY-1","CHEM-STRC-0001-APPLY-2","CHEM-STRC-0002-APPLY-1","CHEM-STRC-0002-APPLY-2","CHEM-STRC-0003-APPLY-1","CHEM-STRC-0003-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0005-APPLY-1","CHEM-STRC-0005-APPLY-2","CHEM-STRC-0006-APPLY-1","CHEM-STRC-0006-APPLY-2","CHEM-STRC-0007-APPLY-1","CHEM-STRC-0007-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0009-APPLY-1","CHEM-STRC-0009-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0012-APPLY-1","CHEM-STRC-0012-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0008":{"question_id":"CHEM-STRC-0008-APPLY-2","context":"同课基础情境：比较$\\mathrm{Na^+}$与$\\mathrm{Mg^{2+}}$半径并说明理由。","cross_question_exposures":[],"finite_question_pool":["CHEM-BASE-0004-APPLY-1","CHEM-BASE-0004-APPLY-2","CHEM-ORGC-0001-APPLY-1","CHEM-ORGC-0001-APPLY-2","CHEM-STRC-0001-APPLY-1","CHEM-STRC-0001-APPLY-2","CHEM-STRC-0002-APPLY-1","CHEM-STRC-0002-APPLY-2","CHEM-STRC-0003-APPLY-1","CHEM-STRC-0003-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0005-APPLY-1","CHEM-STRC-0005-APPLY-2","CHEM-STRC-0006-APPLY-1","CHEM-STRC-0006-APPLY-2","CHEM-STRC-0007-APPLY-1","CHEM-STRC-0007-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0009-APPLY-1","CHEM-STRC-0009-APPLY-2","CHEM-STRC-0010-APPLY-1","CHEM-STRC-0010-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0012-APPLY-1","CHEM-STRC-0012-APPLY-2","CHEM-STRC-0013-APPLY-1","CHEM-STRC-0013-APPLY-2","CHEM-STRC-0014-APPLY-1","CHEM-STRC-0014-APPLY-2","CHEM-STRC-0015-APPLY-1","CHEM-STRC-0015-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0020-APPLY-1","CHEM-STRC-0020-APPLY-2","CHEM-STRC-0022-APPLY-1","CHEM-STRC-0022-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0009":{"question_id":"CHEM-STRC-0009-APPLY-2","context":"同课基础情境：主族假想元素逐级电离能相对值为$500,4600,6900$，最大相邻跳跃在何处，提示什么？","cross_question_exposures":[],"finite_question_pool":["CHEM-BASE-0004-APPLY-1","CHEM-BASE-0004-APPLY-2","CHEM-ORGC-0001-APPLY-1","CHEM-ORGC-0001-APPLY-2","CHEM-STRC-0001-APPLY-1","CHEM-STRC-0001-APPLY-2","CHEM-STRC-0002-APPLY-1","CHEM-STRC-0002-APPLY-2","CHEM-STRC-0003-APPLY-1","CHEM-STRC-0003-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0005-APPLY-1","CHEM-STRC-0005-APPLY-2","CHEM-STRC-0006-APPLY-1","CHEM-STRC-0006-APPLY-2","CHEM-STRC-0007-APPLY-1","CHEM-STRC-0007-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0009-APPLY-1","CHEM-STRC-0009-APPLY-2","CHEM-STRC-0010-APPLY-1","CHEM-STRC-0010-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0012-APPLY-1","CHEM-STRC-0012-APPLY-2","CHEM-STRC-0013-APPLY-1","CHEM-STRC-0013-APPLY-2","CHEM-STRC-0014-APPLY-1","CHEM-STRC-0014-APPLY-2","CHEM-STRC-0015-APPLY-1","CHEM-STRC-0015-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0020-APPLY-1","CHEM-STRC-0020-APPLY-2","CHEM-STRC-0022-APPLY-1","CHEM-STRC-0022-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0010":{"question_id":"CHEM-STRC-0010-APPLY-2","context":"同课基础情境：比较氢氢键与氢氯键的极性，说明为什么。","cross_question_exposures":[],"finite_question_pool":["CHEM-BASE-0004-APPLY-1","CHEM-BASE-0004-APPLY-2","CHEM-ORGC-0001-APPLY-1","CHEM-ORGC-0001-APPLY-2","CHEM-STRC-0001-APPLY-1","CHEM-STRC-0001-APPLY-2","CHEM-STRC-0002-APPLY-1","CHEM-STRC-0002-APPLY-2","CHEM-STRC-0003-APPLY-1","CHEM-STRC-0003-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0005-APPLY-1","CHEM-STRC-0005-APPLY-2","CHEM-STRC-0006-APPLY-1","CHEM-STRC-0006-APPLY-2","CHEM-STRC-0007-APPLY-1","CHEM-STRC-0007-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0009-APPLY-1","CHEM-STRC-0009-APPLY-2","CHEM-STRC-0010-APPLY-1","CHEM-STRC-0010-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0012-APPLY-1","CHEM-STRC-0012-APPLY-2","CHEM-STRC-0013-APPLY-1","CHEM-STRC-0013-APPLY-2","CHEM-STRC-0014-APPLY-1","CHEM-STRC-0014-APPLY-2","CHEM-STRC-0015-APPLY-1","CHEM-STRC-0015-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0020-APPLY-1","CHEM-STRC-0020-APPLY-2","CHEM-STRC-0022-APPLY-1","CHEM-STRC-0022-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0011":{"question_id":"CHEM-STRC-0011-APPLY-2","context":"同课基础情境：求乙炔$\\mathrm{HC≡CH}$中σ键和π键数。","cross_question_exposures":[],"finite_question_pool":["CHEM-BASE-0004-APPLY-1","CHEM-BASE-0004-APPLY-2","CHEM-ORGC-0001-APPLY-1","CHEM-ORGC-0001-APPLY-2","CHEM-STRC-0001-APPLY-1","CHEM-STRC-0001-APPLY-2","CHEM-STRC-0002-APPLY-1","CHEM-STRC-0002-APPLY-2","CHEM-STRC-0003-APPLY-1","CHEM-STRC-0003-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0005-APPLY-1","CHEM-STRC-0005-APPLY-2","CHEM-STRC-0006-APPLY-1","CHEM-STRC-0006-APPLY-2","CHEM-STRC-0007-APPLY-1","CHEM-STRC-0007-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0009-APPLY-1","CHEM-STRC-0009-APPLY-2","CHEM-STRC-0010-APPLY-1","CHEM-STRC-0010-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0012-APPLY-1","CHEM-STRC-0012-APPLY-2","CHEM-STRC-0013-APPLY-1","CHEM-STRC-0013-APPLY-2","CHEM-STRC-0014-APPLY-1","CHEM-STRC-0014-APPLY-2","CHEM-STRC-0015-APPLY-1","CHEM-STRC-0015-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0020-APPLY-1","CHEM-STRC-0020-APPLY-2","CHEM-STRC-0022-APPLY-1","CHEM-STRC-0022-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0013":{"question_id":"CHEM-STRC-0013-APPLY-2","context":"同课基础情境：对$\\mathrm{CH_3CHO}$分别判断甲基碳与羰基碳的常见杂化。","cross_question_exposures":[],"finite_question_pool":["CHEM-BASE-0004-APPLY-1","CHEM-BASE-0004-APPLY-2","CHEM-ORGC-0001-APPLY-1","CHEM-ORGC-0001-APPLY-2","CHEM-STRC-0001-APPLY-1","CHEM-STRC-0001-APPLY-2","CHEM-STRC-0002-APPLY-1","CHEM-STRC-0002-APPLY-2","CHEM-STRC-0003-APPLY-1","CHEM-STRC-0003-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0005-APPLY-1","CHEM-STRC-0005-APPLY-2","CHEM-STRC-0006-APPLY-1","CHEM-STRC-0006-APPLY-2","CHEM-STRC-0007-APPLY-1","CHEM-STRC-0007-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0009-APPLY-1","CHEM-STRC-0009-APPLY-2","CHEM-STRC-0010-APPLY-1","CHEM-STRC-0010-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0012-APPLY-1","CHEM-STRC-0012-APPLY-2","CHEM-STRC-0013-APPLY-1","CHEM-STRC-0013-APPLY-2","CHEM-STRC-0014-APPLY-1","CHEM-STRC-0014-APPLY-2","CHEM-STRC-0015-APPLY-1","CHEM-STRC-0015-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0020-APPLY-1","CHEM-STRC-0020-APPLY-2","CHEM-STRC-0022-APPLY-1","CHEM-STRC-0022-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0014":{"question_id":"CHEM-STRC-0014-APPLY-2","context":"同课基础情境：比较二氧化碳和二氧化硫的常见分子极性。","cross_question_exposures":[],"finite_question_pool":["CHEM-EXPT-0017-APPLY-1","CHEM-EXPT-0017-APPLY-2","CHEM-EXPT-0018-APPLY-1","CHEM-EXPT-0018-APPLY-2","CHEM-ORGC-0014-APPLY-1","CHEM-ORGC-0014-APPLY-2","CHEM-PRIN-0005-APPLY-1","CHEM-PRIN-0005-APPLY-2","CHEM-PRIN-0032-APPLY-1","CHEM-PRIN-0032-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0010-APPLY-1","CHEM-STRC-0010-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0012-APPLY-1","CHEM-STRC-0012-APPLY-2","CHEM-STRC-0013-APPLY-1","CHEM-STRC-0013-APPLY-2","CHEM-STRC-0014-APPLY-1","CHEM-STRC-0014-APPLY-2","CHEM-STRC-0015-APPLY-1","CHEM-STRC-0015-APPLY-2","CHEM-STRC-0016-APPLY-1","CHEM-STRC-0016-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2","CHEM-STRC-0018-APPLY-1","CHEM-STRC-0018-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0021-APPLY-1","CHEM-STRC-0021-APPLY-2","CHEM-STRC-0027-APPLY-1","CHEM-STRC-0027-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0015":{"question_id":"CHEM-STRC-0015-APPLY-2","context":"同课基础情境：比较乙醇与二甲醚形成纯物质分子间氢键网络的能力。","cross_question_exposures":[],"finite_question_pool":["CHEM-EXPT-0017-APPLY-1","CHEM-EXPT-0017-APPLY-2","CHEM-EXPT-0018-APPLY-1","CHEM-EXPT-0018-APPLY-2","CHEM-ORGC-0014-APPLY-1","CHEM-ORGC-0014-APPLY-2","CHEM-PRIN-0005-APPLY-1","CHEM-PRIN-0005-APPLY-2","CHEM-PRIN-0032-APPLY-1","CHEM-PRIN-0032-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0010-APPLY-1","CHEM-STRC-0010-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0012-APPLY-1","CHEM-STRC-0012-APPLY-2","CHEM-STRC-0013-APPLY-1","CHEM-STRC-0013-APPLY-2","CHEM-STRC-0014-APPLY-1","CHEM-STRC-0014-APPLY-2","CHEM-STRC-0015-APPLY-1","CHEM-STRC-0015-APPLY-2","CHEM-STRC-0016-APPLY-1","CHEM-STRC-0016-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2","CHEM-STRC-0018-APPLY-1","CHEM-STRC-0018-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0021-APPLY-1","CHEM-STRC-0021-APPLY-2","CHEM-STRC-0027-APPLY-1","CHEM-STRC-0027-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0016":{"question_id":"CHEM-STRC-0016-APPLY-2","context":"同课基础情境：为什么不能只因乙醇相对分子质量小于某种烃，就断言乙醇沸点必更低？","cross_question_exposures":[],"finite_question_pool":["CHEM-EXPT-0017-APPLY-1","CHEM-EXPT-0017-APPLY-2","CHEM-EXPT-0018-APPLY-1","CHEM-EXPT-0018-APPLY-2","CHEM-ORGC-0014-APPLY-1","CHEM-ORGC-0014-APPLY-2","CHEM-PRIN-0005-APPLY-1","CHEM-PRIN-0005-APPLY-2","CHEM-PRIN-0032-APPLY-1","CHEM-PRIN-0032-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0010-APPLY-1","CHEM-STRC-0010-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0012-APPLY-1","CHEM-STRC-0012-APPLY-2","CHEM-STRC-0013-APPLY-1","CHEM-STRC-0013-APPLY-2","CHEM-STRC-0014-APPLY-1","CHEM-STRC-0014-APPLY-2","CHEM-STRC-0015-APPLY-1","CHEM-STRC-0015-APPLY-2","CHEM-STRC-0016-APPLY-1","CHEM-STRC-0016-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2","CHEM-STRC-0018-APPLY-1","CHEM-STRC-0018-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0021-APPLY-1","CHEM-STRC-0021-APPLY-2","CHEM-STRC-0027-APPLY-1","CHEM-STRC-0027-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0017":{"question_id":"CHEM-STRC-0017-APPLY-2","context":"同课基础情境：题给乙二胺每分子以两个氮配位，$\\mathrm{[M(en)_3]^{2+}}$中配位数和金属氧化数各多少？其中配体中性。","cross_question_exposures":[],"finite_question_pool":["CHEM-EXPT-0017-APPLY-1","CHEM-EXPT-0017-APPLY-2","CHEM-EXPT-0018-APPLY-1","CHEM-EXPT-0018-APPLY-2","CHEM-ORGC-0014-APPLY-1","CHEM-ORGC-0014-APPLY-2","CHEM-PRIN-0005-APPLY-1","CHEM-PRIN-0005-APPLY-2","CHEM-PRIN-0032-APPLY-1","CHEM-PRIN-0032-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0010-APPLY-1","CHEM-STRC-0010-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0012-APPLY-1","CHEM-STRC-0012-APPLY-2","CHEM-STRC-0013-APPLY-1","CHEM-STRC-0013-APPLY-2","CHEM-STRC-0014-APPLY-1","CHEM-STRC-0014-APPLY-2","CHEM-STRC-0015-APPLY-1","CHEM-STRC-0015-APPLY-2","CHEM-STRC-0016-APPLY-1","CHEM-STRC-0016-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2","CHEM-STRC-0018-APPLY-1","CHEM-STRC-0018-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0021-APPLY-1","CHEM-STRC-0021-APPLY-2","CHEM-STRC-0027-APPLY-1","CHEM-STRC-0027-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0018":{"question_id":"CHEM-STRC-0018-APPLY-2","context":"同课基础情境：题给银氨配合物形成每摩尔需两摩尔氨，形成$0.010\\,\\mathrm{mol}$该配合物至少结合氨多少？","cross_question_exposures":[],"finite_question_pool":["CHEM-EXPT-0017-APPLY-1","CHEM-EXPT-0017-APPLY-2","CHEM-EXPT-0018-APPLY-1","CHEM-EXPT-0018-APPLY-2","CHEM-ORGC-0014-APPLY-1","CHEM-ORGC-0014-APPLY-2","CHEM-PRIN-0005-APPLY-1","CHEM-PRIN-0005-APPLY-2","CHEM-PRIN-0032-APPLY-1","CHEM-PRIN-0032-APPLY-2","CHEM-STRC-0004-APPLY-1","CHEM-STRC-0004-APPLY-2","CHEM-STRC-0010-APPLY-1","CHEM-STRC-0010-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0012-APPLY-1","CHEM-STRC-0012-APPLY-2","CHEM-STRC-0013-APPLY-1","CHEM-STRC-0013-APPLY-2","CHEM-STRC-0014-APPLY-1","CHEM-STRC-0014-APPLY-2","CHEM-STRC-0015-APPLY-1","CHEM-STRC-0015-APPLY-2","CHEM-STRC-0016-APPLY-1","CHEM-STRC-0016-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2","CHEM-STRC-0018-APPLY-1","CHEM-STRC-0018-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0021-APPLY-1","CHEM-STRC-0021-APPLY-2","CHEM-STRC-0027-APPLY-1","CHEM-STRC-0027-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0019":{"question_id":"CHEM-STRC-0019-APPLY-2","context":"同课基础情境：某固体由分立分子排列组成，熔化主要克服分子间作用而保留分子内连接，最符合哪类模型？","cross_question_exposures":[{"question_id":"CHEM-STRC-0021-APPLY-2","knowledge_id":"CHEM-STRC-0021","scope":"core-answer","detail":"原情境明确熔化主要克服分子间作用而保留分子内连接，已给目标题“不能只由更强分子内键推出更高熔点”的核心否定依据；不以参考答案是否逐字出现为界。"}],"finite_question_pool":["CHEM-ELEM-0028-APPLY-1","CHEM-ELEM-0028-APPLY-2","CHEM-EXPT-0020-APPLY-1","CHEM-EXPT-0020-APPLY-2","CHEM-PRIN-0039-APPLY-1","CHEM-PRIN-0039-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0016-APPLY-1","CHEM-STRC-0016-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0020-APPLY-1","CHEM-STRC-0020-APPLY-2","CHEM-STRC-0021-APPLY-1","CHEM-STRC-0021-APPLY-2","CHEM-STRC-0022-APPLY-1","CHEM-STRC-0022-APPLY-2","CHEM-STRC-0023-APPLY-1","CHEM-STRC-0023-APPLY-2","CHEM-STRC-0024-APPLY-1","CHEM-STRC-0024-APPLY-2","CHEM-STRC-0025-APPLY-1","CHEM-STRC-0025-APPLY-2","CHEM-STRC-0026-APPLY-1","CHEM-STRC-0026-APPLY-2","CHEM-STRC-0028-APPLY-1","CHEM-STRC-0028-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0020":{"question_id":"CHEM-STRC-0020-APPLY-2","context":"同课基础情境：为什么固体氯化钠通常不导电而熔融氯化钠能导电？","cross_question_exposures":[],"finite_question_pool":["CHEM-ELEM-0028-APPLY-1","CHEM-ELEM-0028-APPLY-2","CHEM-EXPT-0020-APPLY-1","CHEM-EXPT-0020-APPLY-2","CHEM-PRIN-0039-APPLY-1","CHEM-PRIN-0039-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0016-APPLY-1","CHEM-STRC-0016-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0020-APPLY-1","CHEM-STRC-0020-APPLY-2","CHEM-STRC-0021-APPLY-1","CHEM-STRC-0021-APPLY-2","CHEM-STRC-0022-APPLY-1","CHEM-STRC-0022-APPLY-2","CHEM-STRC-0023-APPLY-1","CHEM-STRC-0023-APPLY-2","CHEM-STRC-0024-APPLY-1","CHEM-STRC-0024-APPLY-2","CHEM-STRC-0025-APPLY-1","CHEM-STRC-0025-APPLY-2","CHEM-STRC-0026-APPLY-1","CHEM-STRC-0026-APPLY-2","CHEM-STRC-0028-APPLY-1","CHEM-STRC-0028-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0021":{"question_id":"CHEM-STRC-0021-APPLY-2","context":"同课基础情境：一摩尔干冰单纯升华为二氧化碳气体，分子数是否改变，是否需要按两摩尔氧气计算？","cross_question_exposures":[],"finite_question_pool":["CHEM-ELEM-0028-APPLY-1","CHEM-ELEM-0028-APPLY-2","CHEM-EXPT-0020-APPLY-1","CHEM-EXPT-0020-APPLY-2","CHEM-PRIN-0039-APPLY-1","CHEM-PRIN-0039-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0016-APPLY-1","CHEM-STRC-0016-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0020-APPLY-1","CHEM-STRC-0020-APPLY-2","CHEM-STRC-0021-APPLY-1","CHEM-STRC-0021-APPLY-2","CHEM-STRC-0022-APPLY-1","CHEM-STRC-0022-APPLY-2","CHEM-STRC-0023-APPLY-1","CHEM-STRC-0023-APPLY-2","CHEM-STRC-0024-APPLY-1","CHEM-STRC-0024-APPLY-2","CHEM-STRC-0025-APPLY-1","CHEM-STRC-0025-APPLY-2","CHEM-STRC-0026-APPLY-1","CHEM-STRC-0026-APPLY-2","CHEM-STRC-0028-APPLY-1","CHEM-STRC-0028-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0022":{"question_id":"CHEM-STRC-0022-APPLY-2","context":"同课基础情境：理想金刚石中$0.10\\,\\mathrm{mol}$碳原子对应多少摩尔独立碳碳键？","cross_question_exposures":[],"finite_question_pool":["CHEM-ELEM-0028-APPLY-1","CHEM-ELEM-0028-APPLY-2","CHEM-EXPT-0020-APPLY-1","CHEM-EXPT-0020-APPLY-2","CHEM-PRIN-0039-APPLY-1","CHEM-PRIN-0039-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0016-APPLY-1","CHEM-STRC-0016-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0020-APPLY-1","CHEM-STRC-0020-APPLY-2","CHEM-STRC-0021-APPLY-1","CHEM-STRC-0021-APPLY-2","CHEM-STRC-0022-APPLY-1","CHEM-STRC-0022-APPLY-2","CHEM-STRC-0023-APPLY-1","CHEM-STRC-0023-APPLY-2","CHEM-STRC-0024-APPLY-1","CHEM-STRC-0024-APPLY-2","CHEM-STRC-0025-APPLY-1","CHEM-STRC-0025-APPLY-2","CHEM-STRC-0026-APPLY-1","CHEM-STRC-0026-APPLY-2","CHEM-STRC-0028-APPLY-1","CHEM-STRC-0028-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0023":{"question_id":"CHEM-STRC-0023-APPLY-2","context":"同课基础情境：为什么不能用“金属熔化后才产生自由电子”解释铜的导电？","cross_question_exposures":[],"finite_question_pool":["CHEM-ELEM-0028-APPLY-1","CHEM-ELEM-0028-APPLY-2","CHEM-EXPT-0020-APPLY-1","CHEM-EXPT-0020-APPLY-2","CHEM-PRIN-0039-APPLY-1","CHEM-PRIN-0039-APPLY-2","CHEM-STRC-0008-APPLY-1","CHEM-STRC-0008-APPLY-2","CHEM-STRC-0011-APPLY-1","CHEM-STRC-0011-APPLY-2","CHEM-STRC-0016-APPLY-1","CHEM-STRC-0016-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0020-APPLY-1","CHEM-STRC-0020-APPLY-2","CHEM-STRC-0021-APPLY-1","CHEM-STRC-0021-APPLY-2","CHEM-STRC-0022-APPLY-1","CHEM-STRC-0022-APPLY-2","CHEM-STRC-0023-APPLY-1","CHEM-STRC-0023-APPLY-2","CHEM-STRC-0024-APPLY-1","CHEM-STRC-0024-APPLY-2","CHEM-STRC-0025-APPLY-1","CHEM-STRC-0025-APPLY-2","CHEM-STRC-0026-APPLY-1","CHEM-STRC-0026-APPLY-2","CHEM-STRC-0028-APPLY-1","CHEM-STRC-0028-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0024":{"question_id":"CHEM-STRC-0024-APPLY-2","context":"同课基础情境：某立方晶胞中，甲粒子占八个顶点，乙粒子只占体心。求晶胞内甲、乙粒子的数目比，并写出最简组成式。","cross_question_exposures":[],"finite_question_pool":["CHEM-BASE-0020-APPLY-1","CHEM-BASE-0020-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0020-APPLY-1","CHEM-STRC-0020-APPLY-2","CHEM-STRC-0021-APPLY-1","CHEM-STRC-0021-APPLY-2","CHEM-STRC-0022-APPLY-1","CHEM-STRC-0022-APPLY-2","CHEM-STRC-0023-APPLY-1","CHEM-STRC-0023-APPLY-2","CHEM-STRC-0024-APPLY-1","CHEM-STRC-0024-APPLY-2","CHEM-STRC-0025-APPLY-1","CHEM-STRC-0025-APPLY-2","CHEM-STRC-0026-APPLY-1","CHEM-STRC-0026-APPLY-2","CHEM-STRC-0027-APPLY-1","CHEM-STRC-0027-APPLY-2","CHEM-STRC-0028-APPLY-1","CHEM-STRC-0028-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0025":{"question_id":"CHEM-STRC-0025-APPLY-2","context":"同课基础情境：面心立方同径球模型的半径为$r$，写边长并推堆积率。","cross_question_exposures":[],"finite_question_pool":["CHEM-BASE-0020-APPLY-1","CHEM-BASE-0020-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0020-APPLY-1","CHEM-STRC-0020-APPLY-2","CHEM-STRC-0021-APPLY-1","CHEM-STRC-0021-APPLY-2","CHEM-STRC-0022-APPLY-1","CHEM-STRC-0022-APPLY-2","CHEM-STRC-0023-APPLY-1","CHEM-STRC-0023-APPLY-2","CHEM-STRC-0024-APPLY-1","CHEM-STRC-0024-APPLY-2","CHEM-STRC-0025-APPLY-1","CHEM-STRC-0025-APPLY-2","CHEM-STRC-0026-APPLY-1","CHEM-STRC-0026-APPLY-2","CHEM-STRC-0027-APPLY-1","CHEM-STRC-0027-APPLY-2","CHEM-STRC-0028-APPLY-1","CHEM-STRC-0028-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0027":{"question_id":"CHEM-STRC-0027-APPLY-2","context":"同课基础情境：某面心立方阴离子骨架晶胞含四个阴离子，阳离子占一半四面体空隙，求阳离子数与组成比。","cross_question_exposures":[{"question_id":"CHEM-STRC-0025-APPLY-1","knowledge_id":"CHEM-STRC-0025","scope":"partial-answer","detail":"原情境直接给FCC常规晶胞四个骨架阴离子，接触同一面心立方计数子结果；未给接触方向、a=2√2r或堆积率。"},{"question_id":"CHEM-STRC-0026-APPLY-1","knowledge_id":"CHEM-STRC-0026","scope":"partial-answer","detail":"原情境直接给FCC常规晶胞四个骨架粒子，为FCC密度题的计数子结果提供线索；未给目标金属质量、体积换算或密度结论。"}],"finite_question_pool":["CHEM-BASE-0020-APPLY-1","CHEM-BASE-0020-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0020-APPLY-1","CHEM-STRC-0020-APPLY-2","CHEM-STRC-0021-APPLY-1","CHEM-STRC-0021-APPLY-2","CHEM-STRC-0022-APPLY-1","CHEM-STRC-0022-APPLY-2","CHEM-STRC-0023-APPLY-1","CHEM-STRC-0023-APPLY-2","CHEM-STRC-0024-APPLY-1","CHEM-STRC-0024-APPLY-2","CHEM-STRC-0025-APPLY-1","CHEM-STRC-0025-APPLY-2","CHEM-STRC-0026-APPLY-1","CHEM-STRC-0026-APPLY-2","CHEM-STRC-0027-APPLY-1","CHEM-STRC-0027-APPLY-2","CHEM-STRC-0028-APPLY-1","CHEM-STRC-0028-APPLY-2"],"same_question_answer_contact_added":false},"CHEM-STRC-0028":{"question_id":"CHEM-STRC-0028-APPLY-2","context":"同课基础情境：某材料层内强共价连接、层间作用较弱且有可移动的离域电子，这些信息分别支持哪些性质线索？","cross_question_exposures":[{"question_id":"CHEM-STRC-0023-APPLY-1","knowledge_id":"CHEM-STRC-0023","scope":"partial-answer","detail":"原情境明确层状材料有可移动的离域电子，局部接触载流机制；对象未指定为铜，未完整解释固态铜无需熔化即导电。"}],"finite_question_pool":["CHEM-BASE-0020-APPLY-1","CHEM-BASE-0020-APPLY-2","CHEM-STRC-0017-APPLY-1","CHEM-STRC-0017-APPLY-2","CHEM-STRC-0019-APPLY-1","CHEM-STRC-0019-APPLY-2","CHEM-STRC-0020-APPLY-1","CHEM-STRC-0020-APPLY-2","CHEM-STRC-0021-APPLY-1","CHEM-STRC-0021-APPLY-2","CHEM-STRC-0022-APPLY-1","CHEM-STRC-0022-APPLY-2","CHEM-STRC-0023-APPLY-1","CHEM-STRC-0023-APPLY-2","CHEM-STRC-0024-APPLY-1","CHEM-STRC-0024-APPLY-2","CHEM-STRC-0025-APPLY-1","CHEM-STRC-0025-APPLY-2","CHEM-STRC-0026-APPLY-1","CHEM-STRC-0026-APPLY-2","CHEM-STRC-0027-APPLY-1","CHEM-STRC-0027-APPLY-2","CHEM-STRC-0028-APPLY-1","CHEM-STRC-0028-APPLY-2"],"same_question_answer_contact_added":false}};
    function chemistryOriginalContext(id, index) {
      return sid === 'chemistry' && index === 1 && Object.prototype.hasOwnProperty.call(chemistryOriginalContextRegistry, id) ? chemistryOriginalContextRegistry[id] : null;
    }
    function chemistryOriginalContextRows(id, index) {
      var spec = chemistryOriginalContext(id, index); if (!spec) return [];
      var q = question(id, spec.question_id);
      return q && q.context === spec.context ? clone(spec.cross_question_exposures) : null;
    }
    function mergeContextCross(base, added) {
      if (!Array.isArray(base) || !Array.isArray(added)) return null;
      var rows = clone(base);
      added.forEach(function (edge) { var previous = rows.find(function (r) { return r.question_id === edge.question_id; });
        if (!previous) rows.push(clone(edge));
        else if (previous.scope === 'partial-answer' && edge.scope === 'core-answer') Object.assign(previous, clone(edge));
      });
      return rows;
    }
    function crossDeclarations(id) {
      var g = guide(id), rows = g && g.cross_question_exposures;
      if (rows == null) return [];
      if ((sid !== 'chemistry' && !mathLogicScoped(id) && !physicsFoundationsScoped(id) && !biologyFoundationsScoped(id)) || !Array.isArray(rows)) return null;
      var seen = {};
      if (rows.some(function (r) {
        if (!r || typeof r.question_id !== 'string' || typeof r.knowledge_id !== 'string' || r.knowledge_id === id ||
            ['core-answer', 'partial-answer'].indexOf(r.scope) < 0 || typeof r.detail !== 'string' || !r.detail.trim() ||
            seen[r.question_id] || !question(r.knowledge_id, r.question_id)) return true;
        seen[r.question_id] = true; return false;
      })) return null;
      return rows;
    }
    function referenceQuestion(id, qid) {
      var own = question(id, qid); if (own) return own;
      var rows = crossDeclarations(id);
      var row = rows && rows.find(function (r) { return r.question_id === qid; });
      if (row) return question(row.knowledge_id, qid);
      var contextual = rows && chemistryOriginalContextRows(id, 1);
      var contextRow = contextual && contextual.find(function (r) { return r.question_id === qid; });
      return contextRow ? question(contextRow.knowledge_id, qid) : null;
    }
    function guideQuestions(id) { var g = guide(id); return g && Array.isArray(g.review_question_ids) ? g.review_question_ids.slice() : []; }
    function experimentElevenScoped(id) { return sid === 'chemistry' && ['CHEM-EXPT-0009','CHEM-EXPT-0010','CHEM-EXPT-0011','CHEM-EXPT-0012','CHEM-EXPT-0013','CHEM-EXPT-0014','CHEM-EXPT-0020','CHEM-EXPT-0021','CHEM-EXPT-0022','CHEM-EXPT-0023','CHEM-EXPT-0024'].indexOf(id) >= 0; }
    function chemistryTenScoped(id) { return sid === 'chemistry' && ['CHEM-EXPT-0001','CHEM-EXPT-0002','CHEM-EXPT-0003','CHEM-EXPT-0004','CHEM-EXPT-0005','CHEM-EXPT-0006','CHEM-EXPT-0007','CHEM-EXPT-0015','CHEM-EXPT-0016','CHEM-FLOW-0005'].indexOf(id) >= 0; }
    function chemistryProcessScoped(id) { return sid === 'chemistry' && ["CHEM-FLOW-0001","CHEM-FLOW-0002","CHEM-FLOW-0003","CHEM-FLOW-0004","CHEM-FLOW-0007","CHEM-FLOW-0006","CHEM-FLOW-0008","CHEM-FLOW-0009","CHEM-FLOW-0010","CHEM-FLOW-0011","CHEM-FLOW-0012","CHEM-PRIN-0036","CHEM-PRIN-0040"].indexOf(id) >= 0; }
    function chemistryMatterParticlesScoped(id) { return sid === 'chemistry' && ["CHEM-BASE-0001", "CHEM-BASE-0002", "CHEM-BASE-0003", "CHEM-BASE-0004", "CHEM-BASE-0005"].indexOf(id) >= 0; }
    function chemistryMolarConcentrationScoped(id) { return sid === 'chemistry' && ["CHEM-BASE-0006", "CHEM-BASE-0007", "CHEM-BASE-0008", "CHEM-BASE-0009", "CHEM-BASE-0010"].indexOf(id) >= 0; }
    function chemistrySolutionIonicScoped(id) { return sid === 'chemistry' && ["CHEM-BASE-0011", "CHEM-BASE-0014", "CHEM-BASE-0015", "CHEM-BASE-0016", "CHEM-BASE-0017"].indexOf(id) >= 0; }
    function chemistryConservationRedoxScoped(id) { return sid === 'chemistry' && ["CHEM-BASE-0018", "CHEM-BASE-0019", "CHEM-BASE-0020", "CHEM-BASE-0021"].indexOf(id) >= 0; }
    function chemistryCompositionSodiumScoped(id) { return sid === 'chemistry' && ["CHEM-BASE-0022", "CHEM-BASE-0023", "CHEM-BASE-0024", "CHEM-ELEM-0001", "CHEM-ELEM-0002"].indexOf(id) >= 0; }
    function chemistryCarbonateAluminiumScoped(id) { return sid === 'chemistry' && ["CHEM-ELEM-0003", "CHEM-ELEM-0004", "CHEM-ELEM-0005", "CHEM-ELEM-0006", "CHEM-ELEM-0007"].indexOf(id) >= 0; }
    function chemistryIronCopperScoped(id) { return sid === 'chemistry' && ["CHEM-ELEM-0008", "CHEM-ELEM-0009", "CHEM-ELEM-0010", "CHEM-ELEM-0011", "CHEM-ELEM-0012"].indexOf(id) >= 0; }
    function chemistryHalogensSulfurScoped(id) { return sid === 'chemistry' && ["CHEM-ELEM-0013", "CHEM-ELEM-0014", "CHEM-ELEM-0015", "CHEM-ELEM-0016", "CHEM-ELEM-0017"].indexOf(id) >= 0; }
    function chemistrySulfurNitrogenScoped(id) { return sid === 'chemistry' && ["CHEM-ELEM-0018", "CHEM-ELEM-0019", "CHEM-ELEM-0020", "CHEM-ELEM-0021", "CHEM-ELEM-0022"].indexOf(id) >= 0; }
    function chemistryAmmoniaNitricSiliconScoped(id) { return sid === 'chemistry' && ["CHEM-ELEM-0023", "CHEM-ELEM-0024", "CHEM-ELEM-0025", "CHEM-ELEM-0026", "CHEM-ELEM-0027"].indexOf(id) >= 0; }
    function chemistrySilicaCarbonMetallurgyScoped(id) { return sid === 'chemistry' && ["CHEM-ELEM-0028", "CHEM-ELEM-0029", "CHEM-ELEM-0030", "CHEM-ELEM-0031", "CHEM-ELEM-0032"].indexOf(id) >= 0; }
    function chemistryReactionEnergyScoped(id) { return sid === 'chemistry' && ["CHEM-PRIN-0001", "CHEM-PRIN-0002", "CHEM-PRIN-0003", "CHEM-PRIN-0004", "CHEM-PRIN-0005"].indexOf(id) >= 0; }
    function chemistryReactionRatesScoped(id) { return sid === 'chemistry' && ["CHEM-PRIN-0006", "CHEM-PRIN-0007", "CHEM-PRIN-0008", "CHEM-PRIN-0009", "CHEM-PRIN-0010"].indexOf(id) >= 0; }
    function chemistryEquilibriumFoundationsScoped(id) { return sid === 'chemistry' && ["CHEM-PRIN-0011", "CHEM-PRIN-0012", "CHEM-PRIN-0013", "CHEM-PRIN-0014", "CHEM-PRIN-0015"].indexOf(id) >= 0; }
    function chemistryEquilibriumMeasuresScoped(id) { return sid === 'chemistry' && ["CHEM-PRIN-0018", "CHEM-PRIN-0019", "CHEM-PRIN-0020", "CHEM-PRIN-0021", "CHEM-PRIN-0022"].indexOf(id) >= 0; }
    function chemistryAcidHydrolysisScoped(id) { return sid === 'chemistry' && ["CHEM-PRIN-0023", "CHEM-PRIN-0025", "CHEM-PRIN-0026", "CHEM-PRIN-0027", "CHEM-PRIN-0028"].indexOf(id) >= 0; }
    function chemistryBatch17Scoped(id) { return sid === 'chemistry' && ["CHEM-PRIN-0029", "CHEM-PRIN-0030", "CHEM-PRIN-0032", "CHEM-PRIN-0033", "CHEM-PRIN-0034"].indexOf(id) >= 0; }
    function chemistryBatch18Scoped(id) { return sid === 'chemistry' && ["CHEM-PRIN-0035", "CHEM-PRIN-0038", "CHEM-PRIN-0039", "CHEM-STRC-0001", "CHEM-STRC-0002"].indexOf(id) >= 0; }
    function chemistryBatch19Scoped(id) { return sid === 'chemistry' && ["CHEM-STRC-0003", "CHEM-STRC-0004", "CHEM-STRC-0005", "CHEM-STRC-0006", "CHEM-STRC-0007"].indexOf(id) >= 0; }
    function chemistryBatch20Scoped(id) { return sid === 'chemistry' && ["CHEM-STRC-0008", "CHEM-STRC-0009", "CHEM-STRC-0010", "CHEM-STRC-0011", "CHEM-STRC-0013"].indexOf(id) >= 0; }
    function chemistryBatch21Scoped(id) { return sid === 'chemistry' && ["CHEM-STRC-0014", "CHEM-STRC-0015", "CHEM-STRC-0016", "CHEM-STRC-0017", "CHEM-STRC-0018"].indexOf(id) >= 0; }
    function chemistryBatch22Scoped(id) { return sid === 'chemistry' && ["CHEM-STRC-0019", "CHEM-STRC-0020", "CHEM-STRC-0021", "CHEM-STRC-0022", "CHEM-STRC-0023"].indexOf(id) >= 0; }
    function chemistryBatch23Scoped(id) { return sid === 'chemistry' && ["CHEM-STRC-0024", "CHEM-STRC-0025", "CHEM-STRC-0027", "CHEM-STRC-0028"].indexOf(id) >= 0; }
    function chemistryFullyScoped(id) { return chemistryTenScoped(id) || chemistryProcessScoped(id) || chemistryMatterParticlesScoped(id) || chemistryMolarConcentrationScoped(id) || chemistrySolutionIonicScoped(id) || chemistryConservationRedoxScoped(id) || chemistryCompositionSodiumScoped(id) || chemistryCarbonateAluminiumScoped(id) || chemistryIronCopperScoped(id) || chemistryHalogensSulfurScoped(id) || chemistrySulfurNitrogenScoped(id) || chemistryAmmoniaNitricSiliconScoped(id) || chemistrySilicaCarbonMetallurgyScoped(id) || chemistryReactionEnergyScoped(id) || chemistryReactionRatesScoped(id) || chemistryEquilibriumFoundationsScoped(id) || chemistryEquilibriumMeasuresScoped(id) || chemistryAcidHydrolysisScoped(id) || chemistryBatch17Scoped(id) || chemistryBatch18Scoped(id) || chemistryBatch19Scoped(id) || chemistryBatch20Scoped(id) || chemistryBatch21Scoped(id) || chemistryBatch22Scoped(id) || chemistryBatch23Scoped(id); }
    function physicsEnergyOrbitsScoped(id) { return sid === 'physics' && ['PHY-MECH-0039','PHY-MECH-0029','PHY-MECH-0030','PHY-MECH-0032','PHY-MECH-0033'].indexOf(id) >= 0; }
    function physicsMomentumScoped(id) { return sid === 'physics' && ['PHY-MECH-0040','PHY-MECH-0041','PHY-MECH-0042','PHY-MECH-0043','PHY-MECH-0045'].indexOf(id) >= 0; }
    function physicsSpringElectrostaticsScoped(id) { return sid === 'physics' && ['PHY-MECH-0046','PHY-EM-0001','PHY-EM-0002','PHY-EM-0003','PHY-EM-0004'].indexOf(id) >= 0; }
    function physicsPotentialConductorsScoped(id) { return sid === 'physics' && ['PHY-EM-0005','PHY-EM-0006','PHY-EM-0007','PHY-EM-0008','PHY-EM-0009'].indexOf(id) >= 0; }
    function physicsCapacitorsDeflectionScoped(id) { return sid === 'physics' && ['PHY-EM-0010','PHY-EM-0012','PHY-EM-0013','PHY-EM-0014'].indexOf(id) >= 0; }
    // Build-time data plugins use the existing authoritative learning services.
    // Capability is fixed here, never provided by package code or callbacks.
    function physicsContentPluginDeclared(id) {
      var g = global.SCIENCE_GUIDES && SCIENCE_GUIDES.guides[id];
      return sid === 'physics' && !!g && (g.content_package !== undefined || g.reference_examples_contract === 'physics-content-plugin-v1');
    }
    function physicsContentPluginValid(id) { return contentPackageValid(id); }

    function physicsDurableSourceScoped(id) { return physicsContentPluginDeclared(id) || physicsMomentumScoped(id) || physicsSpringElectrostaticsScoped(id) || physicsPotentialConductorsScoped(id) || physicsCapacitorsDeflectionScoped(id); }
    function physicsOriginalExampleContract(id) { return physicsContentPluginDeclared(id) ? 'physics-content-plugin-v1' : physicsCapacitorsDeflectionScoped(id) ? 'physics-capacitors-deflection-four-v1' : physicsPotentialConductorsScoped(id) ? 'physics-potential-conductors-five-v1' : physicsSpringElectrostaticsScoped(id) ? 'physics-spring-electrostatics-five-v1' : physicsMomentumScoped(id) ? 'physics-momentum-collisions-five-v1' : physicsEnergyOrbitsScoped(id) ? 'physics-energy-orbits-power-five-v1' : ''; }
    function physicsFoundationsScoped(id) { return physicsDurableSourceScoped(id) || sid === 'physics' && ['PHY-BASE-0001','PHY-BASE-0002','PHY-BASE-0003','PHY-BASE-0004','PHY-BASE-0005','PHY-MECH-0001','PHY-MECH-0002','PHY-MECH-0003','PHY-MECH-0005','PHY-MECH-0006','PHY-MECH-0007','PHY-MECH-0008','PHY-MECH-0009','PHY-MECH-0010','PHY-MECH-0011','PHY-MECH-0012','PHY-MECH-0013','PHY-MECH-0015','PHY-MECH-0016','PHY-MECH-0017','PHY-MECH-0018','PHY-MECH-0019','PHY-MECH-0020','PHY-MECH-0021','PHY-MECH-0022','PHY-MECH-0023','PHY-MECH-0031','PHY-MECH-0034','PHY-MECH-0035','PHY-MECH-0036','PHY-MECH-0037','PHY-MECH-0025','PHY-MECH-0026','PHY-MECH-0027','PHY-MECH-0028','PHY-MECH-0038','PHY-MECH-0039','PHY-MECH-0029','PHY-MECH-0030','PHY-MECH-0032','PHY-MECH-0033'].indexOf(id) >= 0; }
    function guideUsesScopedReferences(id) { return (biologyFoundationsScoped(id) || physicsFoundationsScoped(id) || mathLogicScoped(id) || experimentElevenScoped(id) || chemistryFullyScoped(id) || sid === 'chemistry' && (/^CHEM-ORGC-00(?:1[3-9]|20)$/.test(id) || ['CHEM-ORGC-0002','CHEM-ORGC-0006','CHEM-ORGC-0007','CHEM-ORGC-0008','CHEM-ORGC-0009','CHEM-ORGC-0010','CHEM-ORGC-0011','CHEM-ORGC-0012','CHEM-ORGC-0023','CHEM-ORGC-0024','CHEM-ORGC-0025','CHEM-ORGC-0026','CHEM-ORGC-0021','CHEM-ORGC-0027','CHEM-ORGC-0028','CHEM-ORGC-0031','CHEM-ORGC-0032','CHEM-EXPT-0017','CHEM-EXPT-0018','CHEM-EXPT-0019'].indexOf(id) >= 0)) && !!guide(id); }
    // Only the accepted eleven experiment lessons distinguish cross-contact
    // strength per rendered example. Older guides keep their original records.
    function experimentExampleCrossValid(id, g, cross) {
      if (!experimentElevenScoped(id)) return true;
      var rows = g.example_cross_question_exposures;
      if (!Array.isArray(rows) || !Array.isArray(g.examples) || rows.length !== g.examples.length || !Array.isArray(g.example_review_question_ids)) return false;
      return rows.every(function (row, index) {
        var qids = g.example_review_question_ids[index], seen = {};
        if (!Array.isArray(row) || !Array.isArray(qids)) return false;
        var expected = cross.filter(function (r) { return qids.indexOf(r.question_id) >= 0; });
        return row.length === expected.length && row.every(function (r) {
          if (!r || seen[r.question_id] || ['core-answer', 'partial-answer'].indexOf(r.scope) < 0 || typeof r.detail !== 'string' || !r.detail.trim()) return false;
          seen[r.question_id] = true;
          return expected.some(function (base) { return base.question_id === r.question_id && base.knowledge_id === r.knowledge_id; });
        });
      });
    }
    // These accepted fixed-SVG packets declare strength separately for every displayed
    // region. Validate the complete packet before any region can save contacts.
    function chemistryTenCrossValid(id, g, cross) {
      if (!chemistryFullyScoped(id) && !physicsOriginalExampleContract(id) && !biologyFoundationsScoped(id)) return true;
      if (!Array.isArray(g.concept_review_question_ids) || !g.diagram || !Array.isArray(g.diagram.review_question_ids) ||
          !Array.isArray(g.examples) || !Array.isArray(g.example_review_question_ids) || g.example_review_question_ids.length !== g.examples.length ||
          !Array.isArray(g.example_cross_question_exposures) || g.example_cross_question_exposures.length !== g.examples.length) return false;
      var maps = [g.concept_review_question_ids, g.diagram.review_question_ids].concat(g.example_review_question_ids);
      var regions = [g.concept_cross_question_exposures, g.diagram_cross_question_exposures].concat(g.example_cross_question_exposures);
      if (biologyFoundationsScoped(id)) Object.keys(g.source_review_question_ids || {}).forEach(function (i) { maps.push(g.source_review_question_ids[i]); regions.push((g.source_cross_question_exposures || {})[i]); });
      if (!Array.from(regions).every(function (row, index) {
        var qids = maps[index], seen = {};
        if (!Array.isArray(row) || !Array.isArray(qids) || Array.from(qids).some(function (qid) { return typeof qid !== 'string'; }) || new Set(qids).size !== qids.length) return false;
        var expected = cross.filter(function (r) { return qids.indexOf(r.question_id) >= 0; });
        return row.length === expected.length && Array.from(row).every(function (r) {
          if (!r || seen[r.question_id] || ['core-answer', 'partial-answer'].indexOf(r.scope) < 0 || typeof r.detail !== 'string' || !r.detail.trim()) return false;
          seen[r.question_id] = true;
          return expected.some(function (base) { return base.question_id === r.question_id && base.knowledge_id === r.knowledge_id; });
        });
      })) return false;
      // The aggregate records the strongest declared region, never upgrades a
      // partial region merely because another region exposes the core answer.
      return cross.every(function (base) {
        var actual = [];
        regions.forEach(function (row) { actual = actual.concat(row.filter(function (r) { return r.question_id === base.question_id; })); });
        return actual.length > 0 && base.scope === (actual.some(function (r) { return r.scope === 'core-answer'; }) ? 'core-answer' : 'partial-answer');
      });
    }
    function renderedCrossDeclarations(id, source) {
      var g = guide(id), match = /^example:guide:(\d+)$/.exec(source || '');
      if (biologyFoundationsScoped(id)) { var sourceIndex = /^example:source:(\d+)$/.exec(source || ''); if (sourceIndex) return g.source_cross_question_exposures[sourceIndex[1]]; }
      if (chemistryFullyScoped(id) || physicsOriginalExampleContract(id) || biologyFoundationsScoped(id)) {
        if (match) return mergeContextCross(g.example_cross_question_exposures[Number(match[1])], chemistryOriginalContextRows(id, Number(match[1])));
        if (source === 'guide-concept:' + id) return g.concept_cross_question_exposures;
        if (source === 'guide-diagram:' + id) return g.diagram_cross_question_exposures;
      }
      return experimentElevenScoped(id) && match ? g.example_cross_question_exposures[Number(match[1])] : crossDeclarations(id);
    }
    // This batch also records strength for bank questions in the same lesson.
    // A partial own contact must never inherit another region's core strength.
    function momentumSameReferencesValid(id, g) {
      if (!biologyFoundationsScoped(id) && !physicsDurableSourceScoped(id) && !chemistryEquilibriumFoundationsScoped(id) && !chemistryEquilibriumMeasuresScoped(id) && !chemistryAcidHydrolysisScoped(id) && !chemistryBatch23Scoped(id) && !chemistryBatch22Scoped(id) && !chemistryBatch21Scoped(id) && !chemistryBatch20Scoped(id) && !chemistryBatch19Scoped(id) && !chemistryBatch18Scoped(id) && !chemistryBatch17Scoped(id)) return true;
      if (!Array.isArray(g.same_question_exposures) || !Array.isArray(g.example_same_question_exposures) || g.example_same_question_exposures.length !== g.examples.length) return false;
      var maps = [g.concept_review_question_ids, g.diagram.review_question_ids].concat(g.example_review_question_ids);
      var rows = [g.concept_same_question_exposures, g.diagram_same_question_exposures].concat(g.example_same_question_exposures);
      if (biologyFoundationsScoped(id)) Object.keys(g.source_review_question_ids || {}).forEach(function (i) { maps.push(g.source_review_question_ids[i]); rows.push((g.source_same_question_exposures || {})[i]); });
      function rowValid(row, qids) {
        if (!Array.isArray(row)) return false;
        var expected = qids.filter(function (qid) { return !!question(id, qid); }), seen = {};
        return row.length === expected.length && Array.from(row).every(function (r) {
          if (!r || seen[r.question_id] || r.knowledge_id !== id || expected.indexOf(r.question_id) < 0 || ['partial-answer','core-answer'].indexOf(r.scope) < 0 || typeof r.detail !== 'string' || !r.detail.trim()) return false;
          seen[r.question_id] = true; return true;
        });
      }
      if (!Array.from(rows).every(function (row, i) { return rowValid(row, maps[i]); }) || !rowValid(g.same_question_exposures, g.review_question_ids)) return false;
      if (!g.examples.every(function (e, i) { return JSON.stringify(e.same_question_exposures) === JSON.stringify(g.example_same_question_exposures[i]); })) return false;
      return g.same_question_exposures.every(function (base) {
        var actual = [].concat.apply([], rows).filter(function (r) { return r.question_id === base.question_id; });
        return actual.length > 0 && base.scope === (actual.some(function (r) { return r.scope === 'core-answer'; }) ? 'core-answer' : 'partial-answer');
      });
    }
    function renderedSameDeclarations(id, source) {
      if (!biologyFoundationsScoped(id) && !physicsDurableSourceScoped(id) && !chemistryEquilibriumFoundationsScoped(id) && !chemistryEquilibriumMeasuresScoped(id) && !chemistryAcidHydrolysisScoped(id) && !chemistryBatch23Scoped(id) && !chemistryBatch22Scoped(id) && !chemistryBatch21Scoped(id) && !chemistryBatch20Scoped(id) && !chemistryBatch19Scoped(id) && !chemistryBatch18Scoped(id) && !chemistryBatch17Scoped(id)) return [];
      var g = guide(id), match = /^example:guide:(\d+)$/.exec(source || '');
      if (biologyFoundationsScoped(id)) { var sourceIndex = /^example:source:(\d+)$/.exec(source || ''); if (sourceIndex) return g.source_same_question_exposures[sourceIndex[1]]; }
      if (match) return g.example_same_question_exposures[Number(match[1])];
      if (source === 'guide-concept:' + id) return g.concept_same_question_exposures;
      if (source === 'guide-diagram:' + id) return g.diagram_same_question_exposures;
      return [];
    }
    // Accepted scoped physics lessons have complete, explicitly scoped declarations.
    // Reject holes, duplicates and missing auto-matched question IDs before saving.
    function physicsReferencesValid(id, g) {
      if (!physicsFoundationsScoped(id) && !biologyFoundationsScoped(id)) return true;
      function rowValid(row) { return Array.isArray(row) && new Set(row).size === row.length && Array.from(row).every(function (qid) { return typeof qid === 'string' && !!referenceQuestion(id, qid); }); }
      if (!rowValid(g.review_question_ids) || !g.diagram || !Array.isArray(g.examples) || !Array.isArray(g.example_review_question_ids) || g.example_review_question_ids.length !== g.examples.length) return false;
      var maps = [g.concept_review_question_ids, g.diagram.review_question_ids].concat(Array.from(g.example_review_question_ids));
      if (biologyFoundationsScoped(id)) {
        if (!g.source_review_question_ids || !g.source_example_snapshots || JSON.stringify(Object.keys(g.source_review_question_ids)) !== JSON.stringify(['0','2'])) return false;
        var raw = (lesson(id).worked_examples || []).concat(byId[sid][id].examples || []);
        if (raw.length !== 3 || JSON.stringify(raw[0]) !== JSON.stringify(raw[1]) || JSON.stringify(Object.keys(g.source_example_snapshots)) !== JSON.stringify(['0','2'])) return false;
        if (!Object.keys(g.source_example_snapshots).every(function (i) { return JSON.stringify(raw[Number(i)]) === JSON.stringify(g.source_example_snapshots[i]); })) return false;
        Object.keys(g.source_review_question_ids).forEach(function (i) { maps.push(g.source_review_question_ids[i]); });
      }
      if (!maps.every(rowValid)) return false;
      var declared = Array.from(new Set([].concat.apply([], maps)));
      return declared.length === g.review_question_ids.length && declared.every(function (qid) { return g.review_question_ids.indexOf(qid) >= 0; }) &&
        g.examples.every(function (example, index) { return example && exampleQuestions(id, example).every(function (qid) { return g.example_review_question_ids[index].indexOf(qid) >= 0; }); });
    }
    // New mother-example IDs are packet locators, absent from the question bank.
    // Keep their source fingerprints in the saved material receipt only.
    function originalExampleReferencesValid(id, g) {
      var contract = physicsOriginalExampleContract(id);
      if (!contract) return true;
      if (!Array.isArray(g.examples) || g.reference_examples_contract !== contract ||
          !Array.from(g.examples).every(function (e) { return e && e.reference_examples_contract === contract; })) return false;
      var rows = [g.reference_examples, g.concept_reference_examples, g.diagram_reference_examples].concat(g.examples.map(function (e) { return e.reference_examples; }));
      var valid = Array.from(rows).every(function (row) {
        if (!Array.isArray(row)) return false;
        var seen = {};
        return Array.from(row).every(function (r) {
          var c = r && byId[sid][r.knowledge_id], ex = c && c.examples && c.examples[0], q = r && r.snapshot;
          if (!ex || !q || r.question_id !== r.knowledge_id + '-mother' || seen[r.question_id] ||
              ['core-answer','partial-answer'].indexOf(r.scope) < 0 || typeof r.detail !== 'string' || !r.detail.trim() ||
              q.id !== r.question_id || q.subject !== sid || q.knowledge_id !== r.knowledge_id || q.type !== 'open' || q.context !== '' ||
              q.prompt !== ex.zh || q.answer !== ex.analysis) return false;
          seen[r.question_id] = true; return true;
        });
      });
      return valid && [g.reference_examples, g.examples[0].reference_examples].every(function (row) {
        return row.some(function (r) { return r.question_id === id + '-mother' && r.scope === 'core-answer'; });
      });
    }
    function validGuideReferences(id) {
      if (sid === 'biology' && biologyPluginRequired(id) && !biologyPackageValid(id)) return false;
      if (physicsContentPluginDeclared(id) && !physicsContentPluginValid(id)) return false;
      var g = guide(id); if (!g) return true;
      var cross = crossDeclarations(id); if (!cross || !physicsReferencesValid(id, g) || !experimentExampleCrossValid(id, g, cross) || !chemistryTenCrossValid(id, g, cross) || !originalExampleReferencesValid(id, g) || !momentumSameReferencesValid(id, g)) return false;
      if (guideUsesScopedReferences(id) && (!Object.prototype.hasOwnProperty.call(g, 'concept_review_question_ids') || !Object.prototype.hasOwnProperty.call(g, 'example_review_question_ids') || !g.diagram || !Object.prototype.hasOwnProperty.call(g.diagram, 'review_question_ids'))) return false;
      function rowValid(row) { return Array.isArray(row) && row.every(function (qid) { return typeof qid === 'string' && !!referenceQuestion(id, qid); }); }
      if (Object.prototype.hasOwnProperty.call(g, 'review_question_ids') && !rowValid(g.review_question_ids)) return false;
      if (g.diagram && Object.prototype.hasOwnProperty.call(g.diagram, 'review_question_ids') && (!rowValid(g.diagram.review_question_ids) || g.diagram.review_question_ids.some(function (qid) { return guideQuestions(id).indexOf(qid) < 0; }))) return false;
      if (cross.some(function (r) { return guideQuestions(id).indexOf(r.question_id) < 0; })) return false;
      if (Object.prototype.hasOwnProperty.call(g, 'concept_review_question_ids') && (!g.diagram || !Object.prototype.hasOwnProperty.call(g.diagram, 'review_question_ids'))) return false;
      if (Object.prototype.hasOwnProperty.call(g, 'concept_review_question_ids') && (!rowValid(g.concept_review_question_ids) || g.concept_review_question_ids.some(function (qid) { return guideQuestions(id).indexOf(qid) < 0; }))) return false;
      if (!Object.prototype.hasOwnProperty.call(g, 'example_review_question_ids')) return !cross.length;
      if (cross.some(function (r) {
        var inExample = Array.isArray(g.example_review_question_ids) && g.example_review_question_ids.some(function (row) { return Array.isArray(row) && row.indexOf(r.question_id) >= 0; });
        return !inExample && !((biologyFoundationsScoped(id) || physicsFoundationsScoped(id) || mathLogicScoped(id) || experimentElevenScoped(id) || chemistryFullyScoped(id)) && (g.concept_review_question_ids.indexOf(r.question_id) >= 0 || g.diagram.review_question_ids.indexOf(r.question_id) >= 0));
      })) return false;
      return Array.isArray(g.examples) && Array.isArray(g.example_review_question_ids) && g.example_review_question_ids.length === g.examples.length && g.example_review_question_ids.every(function (row) { return rowValid(row) && row.every(function (qid) { return guideQuestions(id).indexOf(qid) >= 0; }); });
    }
    function exampleGuideQuestions(id, g, index) {
      if (!Object.prototype.hasOwnProperty.call(g, 'example_review_question_ids')) return guideQuestions(id);
      var row = Array.isArray(g.example_review_question_ids) && g.example_review_question_ids[index];
      return Array.isArray(row) ? row.slice() : [];
    }
    function examples(id) {
      var l = lesson(id); if (!l) return [];
      var card = byId[sid][id], g = guide(id), seen = {};
      var out = (g ? g.examples || [] : []).map(function (e, i) {
        var declared = exampleGuideQuestions(id, g, i), projected = clone(e), contextSpec = chemistryOriginalContext(id, i), contextRows = chemistryOriginalContextRows(id, i);
        // Bounded display projection: preserve the exact original context without
        // changing stored guides, questions, evidence keys or answer-contact scopes.
        // pages-physics renders this field only inside the persisted example gate.
        if (sid === 'chemistry' && ["CHEM-PRIN-0029", "CHEM-PRIN-0030", "CHEM-PRIN-0032", "CHEM-PRIN-0033", "CHEM-PRIN-0034", "CHEM-PRIN-0035", "CHEM-PRIN-0038", "CHEM-PRIN-0039", "CHEM-STRC-0001", "CHEM-STRC-0002", "CHEM-STRC-0003", "CHEM-STRC-0004", "CHEM-STRC-0005", "CHEM-STRC-0006", "CHEM-STRC-0007", "CHEM-STRC-0008", "CHEM-STRC-0009", "CHEM-STRC-0010", "CHEM-STRC-0011", "CHEM-STRC-0013", "CHEM-STRC-0014", "CHEM-STRC-0015", "CHEM-STRC-0016", "CHEM-STRC-0017", "CHEM-STRC-0018", "CHEM-STRC-0019", "CHEM-STRC-0020", "CHEM-STRC-0021", "CHEM-STRC-0022", "CHEM-STRC-0023", "CHEM-STRC-0024", "CHEM-STRC-0025", "CHEM-STRC-0027", "CHEM-STRC-0028"].indexOf(id) >= 0 && e.question_id) {
          var original = question(id, e.question_id);
          if (original && typeof original.context === 'string') projected.original_question_context = original.context;
          if (contextSpec) { projected.original_context_verified = !!contextRows; projected.context_cross_question_exposures = contextRows; }
        }
        return { key: 'guide:' + i, kind: 'guide', example: projected, reviewDeclared: !validGuideReferences(id) || declared.length > 0 || physicsFoundationsScoped(id) || mathLogicScoped(id) || chemistryFullyScoped(id), questionIds: Array.from(new Set(exampleQuestions(id, e).concat(declared, (contextRows || []).map(function (r) { return r.question_id; })))) };
      });
      // Empty worked_examples never hides source examples; keep all originals once.
      (l.worked_examples || []).concat(card.examples || []).forEach(function (e, i) {
        var key = JSON.stringify([e.zh || e.problem || '', e.analysis || e.answer || '']); if (seen[key]) return; seen[key] = true;
        out.push({ key: 'source:' + i, kind: 'source', example: Object.assign(clone(e), { title: e.title || '原课程完整例题', problem: [e.en || '', e.zh || e.problem || ''].filter(Boolean).join('\n'), steps: e.steps || [], answer: e.analysis || e.answer || '', transfer: e.transfer || '' }), questionIds: exampleQuestions(id, e) });
      });
      if (g && biologyFoundationsScoped(id)) out.forEach(function (entry) {
        if (entry.kind !== 'source') return;
        var index = entry.key.split(':')[1], refs = g.source_review_question_ids && g.source_review_question_ids[index];
        entry.reviewDeclared = true; entry.questionIds = Array.isArray(refs) ? refs.slice() : [];
        entry.example.same_question_exposures = clone((g.source_same_question_exposures || {})[index] || []);
        entry.example.source_boundary_proposals = clone((g.source_boundary_proposals || []).filter(function (row) { return index === '0' && row.target === 'source_object.card.examples[0].analysis'; }));
      });
      if (g && physicsOriginalExampleContract(id)) out.forEach(function (entry) {
        var mother = g.examples && g.examples[0];
        if (entry.kind !== 'source' || !mother || entry.example.problem !== mother.problem || entry.example.answer !== mother.answer) return;
        entry.example.reference_examples_contract = physicsOriginalExampleContract(id);
        var contacts = Array.isArray(mother.reference_examples) ? mother.reference_examples : [];
        entry.example.reference_examples = clone(contacts.filter(function (r) { return r && typeof r === 'object' && r.knowledge_id === id; }));
      });
      if (g && g.source_examples_first === true) return out.filter(function (e) { return e.kind === 'source'; }).concat(out.filter(function (e) { return e.kind !== 'source'; }));
      return out;
    }
    // Display projection only: raw examples and their evidence keys remain unchanged.
    // Full normalized problem text avoids hash collisions and never merges different conditions.
    function exampleIdentity(entry) { return entry ? 'problem:' + clean(entry.example.problem) : ''; }
    function courseExamples(id) {
      var raw = examples(id), result = [], byProblem = {};
      raw.forEach(function (entry, index) {
        var identity = exampleIdentity(entry), displayIdentity = biologyFoundationsScoped(id) ? 'problem:' + clean(entry.example.zh || entry.example.problem) : identity, existing = byProblem[displayIdentity];
        if (!existing) {
          existing = Object.assign({}, entry, { identity: identity, legacyIndex: index, originals: [] });
          byProblem[displayIdentity] = existing; result.push(existing);
        }
        existing.originals.push(entry);
        if (entry.kind === 'guide' && existing.kind !== 'guide') {
          existing.key = entry.key; existing.kind = entry.kind; existing.example = entry.example;
          existing.reviewDeclared = entry.reviewDeclared; existing.questionIds = entry.questionIds;
          existing.legacyIndex = index;
        }
      });
      return result;
    }
    function selectedExample(id) {
      var saved = context(id).teaching, raw = examples(id), rows = courseExamples(id);
      var identity = saved.exampleKey || exampleIdentity(raw[Math.min(Math.max(0, saved.example || 0), Math.max(0, raw.length - 1))]);
      return rows.find(function (entry) { return entry.identity === identity || biologyFoundationsScoped(id) && entry.originals.some(function (original) { return exampleIdentity(original) === identity; }); }) || rows[0] || null;
    }
    function recordReference(id, qids, source, round, material, allowCross) {
      if (sid === 'biology' && biologyPluginRequired(id) && !biologyPackageValid(id)) return { ok: false, reason: '课程包版本不一致，请重新加载后再试。' };
      // Validate the whole set before creating or updating any target context.
      if (!Array.isArray(qids) || !qids.length && !material || (allowCross && !validGuideReferences(id)) || qids.some(function (qid) { return !(allowCross ? referenceQuestion(id, qid) : question(id, qid)); })) return { ok: false, reason: '参考题目的课程归属或跨课声明无效。' };
      if (!validRound(id, round)) return stale();
      return Store.transaction(function () {
        var c = context(id), now = remember(c), snapshots = {}, contacts = [], sameContacts = [];
        var cross = allowCross ? renderedCrossDeclarations(id, source) : [];
        var own = allowCross ? renderedSameDeclarations(id, source) : [];
        if (!allowCross && (physicsDurableSourceScoped(id) || biologyFoundationsScoped(id)) && /^(question|hint):/.test(source || '')) own = qids.map(function (qid) {
          return { question_id: qid, knowledge_id: id, scope: /^question:/.test(source) ? 'core-answer' : 'partial-answer',
            detail: /^question:/.test(source) ? '原题答案与讲解在保存后显示。' : '只显示读条件与本课适用条件的提示，未展开原题答案。' };
        });
        Array.from(new Set(qids)).forEach(function (qid) {
          var q = allowCross ? referenceQuestion(id, qid) : question(id, qid), snapshot = global.LearningEvidence ? LearningEvidence.exposureSnapshot(q) : clone(q);
          c.exposures[qid] = c.exposures[qid] || now;
          c.exposureQuestions[qid] = c.exposureQuestions[qid] || snapshot;
          snapshots[qid] = snapshot;
          var ownDeclaration = own.find(function (r) { return r.question_id === qid; });
          if (ownDeclaration) sameContacts.push(Object.assign(clone(ownDeclaration), { sourceLesson: id, sourceRound: c.round, source: source }));
          var declaration = cross.find(function (r) { return r.question_id === qid; });
          if (declaration) {
            var contact = Object.assign(clone(declaration), { sourceLesson: id, sourceRound: c.round, source: source });
            contacts.push(contact);
            var target = state().contexts[declaration.knowledge_id];
            if (!target) { target = fresh(declaration.knowledge_id); target.referenceOnly = true; state().contexts[declaration.knowledge_id] = target; }
            target.exposures = target.exposures || {}; target.exposureQuestions = target.exposureQuestions || {}; target.referenceViews = target.referenceViews || [];
            // Reference contact never starts, completes or resets the target course.
            target.exposures[qid] = target.exposures[qid] || now;
            target.exposureQuestions[qid] = target.exposureQuestions[qid] || snapshot;
            var targetView = { source: 'cross-lesson:' + id + ':' + source, sourceLesson: id, sourceRound: c.round,
              questionIds: [qid], scope: declaration.scope, detail: declaration.detail, snapshots: {}, materialSnapshot: clone(material) };
            targetView.snapshots[qid] = snapshot;
            if (!target.referenceViews.some(function (v) { var previous = clone(v); delete previous.at; return JSON.stringify(previous) === JSON.stringify(targetView); })) {
              targetView.at = now; target.referenceViews.push(targetView);
            }
          }
        });
        // Retain the first snapshot as well as every later displayed revision.
        var viewSource = source || 'reference', savedMaterial = material ? clone(material) : null, identity = JSON.stringify([snapshots, savedMaterial, contacts, sameContacts]);
        if (!c.referenceViews.some(function (v) { return v.source === viewSource && JSON.stringify([v.snapshots, v.materialSnapshot || null, v.crossQuestionExposures || [], v.sameQuestionExposures || []]) === identity; })) {
          var view = { at: now, source: viewSource, questionIds: Object.keys(snapshots), snapshots: snapshots };
          if (savedMaterial) view.materialSnapshot = savedMaterial;
          if (contacts.length) view.crossQuestionExposures = contacts;
          if (sameContacts.length) view.sameQuestionExposures = sameContacts;
          c.referenceViews.push(view);
        }
        return { ok: true };
      });
    }
    function expose(id, qids, source, round) { return recordReference(id, qids, source, round, null); }
    function exposeExample(id, key, round) {
      var entry = examples(id).find(function (item) { return item.key === key; });
      var originalContextSpec = chemistryOriginalContext(id, 1);
      if (entry && originalContextSpec && entry.questionIds.indexOf(originalContextSpec.question_id) >= 0 && !chemistryOriginalContextRows(id, 1)) return { ok: false, reason: '原题情境已变化，须重新核对当前情境的接触范围。' };
      if ((physicsDurableSourceScoped(id) || biologyFoundationsScoped(id)) && !validGuideReferences(id)) return { ok: false, reason: '示范的同题或跨题接触声明无效。' };
      if (!entry || (entry.kind === 'guide' || chemistryMatterParticlesScoped(id) || chemistryMolarConcentrationScoped(id) || chemistrySolutionIonicScoped(id) || chemistryConservationRedoxScoped(id) || chemistryCompositionSodiumScoped(id) || chemistryCarbonateAluminiumScoped(id) || chemistryIronCopperScoped(id) || chemistryHalogensSulfurScoped(id) || chemistrySulfurNitrogenScoped(id) || chemistryAmmoniaNitricSiliconScoped(id) || chemistrySilicaCarbonMetallurgyScoped(id) || physicsEnergyOrbitsScoped(id) || chemistryReactionEnergyScoped(id) || chemistryReactionRatesScoped(id) || chemistryEquilibriumFoundationsScoped(id) || chemistryEquilibriumMeasuresScoped(id) || chemistryAcidHydrolysisScoped(id) || chemistryBatch23Scoped(id) || chemistryBatch22Scoped(id) || chemistryBatch21Scoped(id) || chemistryBatch20Scoped(id) || chemistryBatch19Scoped(id) || chemistryBatch18Scoped(id) || chemistryBatch17Scoped(id)) && !validGuideReferences(id)) return { ok: false, reason: '示范的原题关联无效，请检查课程内容。' };
      if (entry.kind === 'guide' && chemistryOriginalContext(id, Number(key.split(':')[1])) && entry.example.original_context_verified !== true) return { ok: false, reason: '原题情境已变化，须重新核对当前情境的接触范围。' };
      return recordReference(id, entry.questionIds, 'example:' + key, round, entry, entry.kind === 'guide' || biologyFoundationsScoped(id));
    }
    function exposeGuide(id, round) {
      var g = guide(id);
      if (!g || !validGuideReferences(id)) return { ok: false, reason: '深讲的原题关联无效，请检查课程内容。' };
      return recordReference(id, guideQuestions(id), 'guide-support:' + id, round, g, true);
    }
    function guideRegionQuestions(id, region) {
      var g = guide(id);
      if (!g || ['concept', 'diagram'].indexOf(region) < 0) return [];
      var row = region === 'concept' ? g.concept_review_question_ids : g.diagram && g.diagram.review_question_ids;
      return Array.isArray(row) ? row.slice() : [];
    }
    function exposeGuideRegion(id, region, round) {
      var g = guide(id);
      if (!g || !guideUsesScopedReferences(id) || !validGuideReferences(id) || ['concept', 'diagram'].indexOf(region) < 0) return { ok: false, reason: '展示区域的原题关联无效。' };
      var material = region === 'concept' ? {scope: g.scope, recap: g.recap, pitfalls: g.pitfalls, concept_review: g.concept_review} : g.diagram;
      var snapshot = {region: region, material: material};
      if ((physicsDurableSourceScoped(id) || biologyFoundationsScoped(id)) && region === 'concept') {
        var card = byId[sid][id];
        snapshot.material = Object.assign({}, material, { original_concepts: { what: card.what, why: card.why, rules: card.rules, formula: card.formula, conditions: card.conditions, negatives: card.negatives, typicalErrors: card.typicalErrors } });
      }
      if (physicsOriginalExampleContract(id)) {
        snapshot.reference_examples_contract = physicsOriginalExampleContract(id);
        snapshot.reference_examples = clone(region === 'concept' ? g.concept_reference_examples : g.diagram_reference_examples);
      }
      return recordReference(id, guideRegionQuestions(id, region), 'guide-' + region + ':' + id, round, snapshot, true);
    }
    function retry(id, round) {
      if (!validRound(id, round)) return stale();
      if (!context(id).completedAt) return { ok: false, reason: '先完成当前轮次，再开启复习。' };
      return Store.transaction(function () {
        var c = context(id), history = c.history.slice(), previous = clone(c); delete previous.history;
        previous.completionSource = previous.completionSource || 'LEGACY'; history.push(previous);
        var nextCtx = fresh(id, c.round + 1, history);
        if (unifiedLesson(id)) {
          var RP = global.ReviewPolicy;
          var prof = (RP && typeof RP.getReviewRoundProfile === 'function') ? RP.getReviewRoundProfile(sid, id, nextCtx) : null;
          if (RP && typeof RP.getIncomingWrongs === 'function' && (!prof || prof.mode !== 'cooldown-reset')) {
            nextCtx.incomingWrongs = RP.getIncomingWrongs(sid, id, nextCtx);
          }
          nextCtx.reviewQuestions = buildReviewQuestions(sid, id, nextCtx);
          if (RP && typeof RP.consumeIncomingWrongs === 'function') {
            RP.consumeIncomingWrongs(sid, id, nextCtx);
          }
        }
        state().contexts[id] = nextCtx;
        state().lastLesson = id; return { ok: true };
      });
    }
    function prevSummary(id) {
      return previousRoundSummary(sid, id, context(id), function (qid) { return question(id, qid); });
    }
    return { subject: sid, data: data, state: state, context: context, lesson: lesson, question: question, referenceQuestion: referenceQuestion, questionIds: questionIds, requiredQuestionIds: requiredQuestionIds, unansweredRequiredIds: unansweredRequiredIds, reviewQuestions: function (id) { return ensureReviewQuestions(id) || []; }, previousRoundSummary: prevSummary, prerequisites: prerequisites, next: next,
      submit: submit, submitWithAI: submitWithAI, gradeWithAI: gradeWithAI, scheduleCourseRemediation: scheduleCourseRemediation, review: review, mark: mark, markWrong: markWrong, finish: finish, retry: retry, dayKey: dayKey, completed: completed, setTeaching: setTeaching, conceptReview: conceptReview,
      setDraft: setDraft, setReflection: setReflection, recordQuestionHelp: recordQuestionHelp, getQuestionHelp: getQuestionHelp, examples: examples, courseExamples: courseExamples, selectedExample: selectedExample, exampleQuestions: exampleQuestions, guideQuestions: guideQuestions, guideNeedsReference: function (id) { return !!guide(id) && (!validGuideReferences(id) || guideQuestions(id).length > 0); }, expose: expose, exposeExample: exposeExample, exposeGuide: exposeGuide, guideUsesScopedReferences: guideUsesScopedReferences, guideRegionQuestions: guideRegionQuestions, exposeGuideRegion: exposeGuideRegion,
      due: function () { return Object.values(state().contexts).filter(function (c) { return lesson(c.id) && c.completedAt && c.dueDate && c.dueDate <= dayKey(); }).sort(function (a, b) { return a.dueDate.localeCompare(b.dueDate); }); } };
  }
  var learners = {};
  Object.keys(datasets).forEach(function (sid) { if (datasets[sid]) learners[sid] = createLearner(sid); });
  global.SubjectLearning = { get: function (sid) { return learners[sid]; }, all: function () { return Object.values(learners); } };
  global.Physics = learners.physics; // Stable facade for saved routes and existing physics checks.
  global.Subjects.submitWithAI = function (sid, id, qid, value, round, opts) {
    var l = learners[sid];
    return l ? l.submitWithAI(id, qid, value, round, opts) : Promise.resolve({ ok: false, reason: '学科不存在' });
  };
  global.Subjects.gradeWithAI = function (sid, id, qid, value, round, opts) {
    var l = learners[sid];
    return l ? l.gradeWithAI(id, qid, value, round, opts) : Promise.resolve({ ok: false, reason: '学科不存在' });
  };
  global.Subjects.recordQuestionHelp = function (sid, id, qid, level, round) {
    var l = learners[sid];
    return l ? l.recordQuestionHelp(id, qid, level, round) : { ok: false, reason: '学科不存在' };
  };
  global.Subjects.getQuestionHelp = function (sid, id, qid) {
    var l = learners[sid];
    return l ? l.getQuestionHelp(id, qid) : 0;
  };
  global.Subjects.scheduleCourseRemediation = function (sid, id, qid, q, roundNum) {
    var l = learners[sid];
    if (l && l.scheduleCourseRemediation) l.scheduleCourseRemediation(id, qid, q, roundNum);
  };
  global.Subjects.getPartialRetryPlan = getPartialRetryPlan;
  global.Subjects.mergePartialRetryGrading = mergePartialRetryGrading;
  global.Subjects.skippedInfo = skippedInfo;
  global.Subjects.mergedInto = mergedInto;
  global.Subjects.plannedLessons = plannedLessons;
  global.Subjects.isSoftPrereq = isSoftPrereq;
  if (global.ReviewSelector && typeof global.ReviewSelector.attach === 'function') {
    global.ReviewSelector.attach(global.Subjects, { datasets: datasets });
  }
})(typeof window !== 'undefined' ? window : this);
